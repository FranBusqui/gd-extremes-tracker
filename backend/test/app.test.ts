// Prueba la API completa contra PostgreSQL (docker compose up -d), con Discord y la AREDL simulados.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { Pool } from "pg";
import { createAccounts } from "../src/account/application/accounts.ts";
import { createPostgresAccounts } from "../src/account/infrastructure/postgresAccounts.ts";
import { buildApp } from "../src/app.ts";
import { createLists } from "../src/list/application/lists.ts";
import { createPostgresLists } from "../src/list/infrastructure/postgresLists.ts";
import { createProfiles } from "../src/profile/application/profiles.ts";
import { createPostgresSubmissions } from "../src/records/infrastructure/postgresSubmissions.ts";
import { migrate } from "../src/shared/infrastructure/postgres.ts";

const connectionString = process.env.DATABASE_URL ?? "postgres://tracker:tracker@localhost:5432/tracker";
// Esquema propio: nunca toca los datos reales, que están en "public".
const pool = new Pool({ connectionString, options: "-c search_path=api_test" });

const completed = [{ name: "Bloodbath", levelId: 10565740, achievedAt: "2026-02-05T20:00:00Z" }];
const accountStore = createPostgresAccounts(pool);
const listStore = createPostgresLists(pool);
const submissionStore = createPostgresSubmissions(pool);
const completedLevels = { of: async (id: string) => (id === "sin-perfil" ? null : completed) };
const app = buildApp({
  accounts: createAccounts(accountStore, {
    loginUrl: state => `https://discord.test/?state=${state}`,
    async identify(code) {
      if (code === "malo") throw new Error("código inválido");
      return { discordId: code, name: `Usuario ${code}`, avatarUrl: null };
    },
  }),
  lists: createLists(listStore),
  completed: completedLevels,
  submissions: submissionStore,
  profiles: createProfiles(accountStore, listStore, submissionStore, completedLevels),
}, { appUrl: "http://app.test", loginAvailable: true });

before(async () => {
  await pool.query("drop schema if exists api_test cascade; create schema api_test");
  await migrate(pool);
  await migrate(pool); // la segunda vez no hace nada
});
after(async () => {
  await app.close();
  await pool.query("drop schema api_test cascade");
  await pool.end();
});

async function login(code: string) {
  const start = await app.inject("/api/auth/discord");
  const state = start.cookies[0]!.value;
  const res = await app.inject({ url: `/api/auth/discord/callback?code=${code}&state=${state}`, cookies: { oauth_state: state } });
  return { res, cookies: { session: res.cookies.find(c => c.name === "session")?.value ?? "" } };
}

const entry = (name: string, rest = {}) =>
  ({ name, levelId: null, attempts: null, enjoyment: null, date: null, topThen: null, worstFail: null, video: null, notes: null, gameplay: null, decoration: null, song: null, ...rest });

const goal = (name: string, rest = {}) => ({ name, levelId: null, attempts: null, progress: null, ...rest });

const submission = (level: string, rest = {}) => ({ level, status: "pending", note: null, video: null, date: null, ...rest });

test("sin sesión no hay acceso a la lista", async () => {
  assert.deepEqual((await app.inject("/api/me")).json(), { loginAvailable: true, user: null });
  for (const [method, url] of [["GET", "/api/list"], ["GET", "/api/me/completed"], ["GET", "/api/me/submissions"]] as const)
    assert.equal((await app.inject({ method, url })).statusCode, 401);
  const put = await app.inject({ method: "PUT", url: "/api/list", payload: { version: 0, entries: [] } });
  assert.equal(put.statusCode, 401);
  assert.equal((await app.inject({ url: "/api/list", cookies: { session: "inventada" } })).statusCode, 401);
});

test("el inicio de sesión exige el state de este navegador", async () => {
  for (const [url, cookies] of [
    ["?code=1&state=x", {}], ["?code=1&state=x", { oauth_state: "y" }], ["?error=access_denied&state=x", { oauth_state: "x" }], ["?code=1", {}],
  ] as [string, Record<string, string>][]) {
    const res = await app.inject({ url: `/api/auth/discord/callback${url}`, cookies });
    assert.equal(res.headers.location, "http://app.test/?login=error");
    assert.ok(!res.cookies.some(c => c.name === "session"));
  }
  assert.equal((await login("malo")).res.headers.location, "http://app.test/?login=error");
});

test("la sesión sirve hasta cerrarla y su token no queda en la base", async () => {
  const { res, cookies } = await login("ana");
  assert.equal(res.headers.location, "http://app.test/");
  const cookie = res.cookies.find(c => c.name === "session")!;
  assert.equal(cookie.httpOnly, true);
  assert.equal(cookie.sameSite, "Lax");
  assert.equal((await app.inject({ url: "/api/me", cookies })).json().user.name, "Usuario ana");
  const { rows } = await pool.query("select encode(token_hash, 'escape') as h from sessions");
  assert.ok(rows.every(r => !r.h.includes(cookies.session)));

  await app.inject({ method: "POST", url: "/api/auth/logout", cookies });
  assert.equal((await app.inject({ url: "/api/me", cookies })).json().user, null);
});

test("una sesión vencida no sirve", async () => {
  const { cookies } = await login("vencida");
  await pool.query("update sessions set expires_at = now() - interval '1 second'");
  assert.equal((await app.inject({ url: "/api/list", cookies })).statusCode, 401);
});

test("guarda la lista en orden, y volver a entrar la conserva", async () => {
  const { cookies } = await login("beto");
  const entries = [
    entry("Tartarus", { levelId: 59075347, attempts: 0, enjoyment: 71.5, date: "2026-02-05", topThen: 113, worstFail: 97.5, video: "https://youtu.be/x", notes: "Primer top 150", gameplay: 90, decoration: 72.5, song: 0 }),
    entry("Bloodbath"),
  ];
  assert.deepEqual((await app.inject({ url: "/api/list", cookies })).json(), { version: 0, entries: [], goals: [] });
  const saved = await app.inject({ method: "PUT", url: "/api/list", cookies, payload: { version: 0, entries } });
  assert.deepEqual(saved.json(), { version: 1 });
  const again = await login("beto");
  assert.deepEqual((await app.inject({ url: "/api/list", cookies: again.cookies })).json(), { version: 1, entries, goals: [] });
});

test("guarda los pendientes, y no los borra quien no los manda", async () => {
  const { cookies } = await login("juli");
  const goals = [goal("Zodiac", { levelId: 52374843, attempts: 12000, progress: 87.5 }), goal("Acheron")];
  const put = (payload: object) => app.inject({ method: "PUT", url: "/api/list", cookies, payload });
  assert.equal((await put({ version: 0, entries: [], goals })).statusCode, 200);
  assert.equal((await put({ version: 1, entries: [entry("A")] })).statusCode, 200);
  assert.deepEqual((await app.inject({ url: "/api/list", cookies })).json(), { version: 2, entries: [entry("A")], goals });
  for (const bad of [[goal("A"), goal("a ")], [goal(" ")], [goal("A", { progress: 101 })], [goal("A", { attempts: 1.5 })], [{ name: "A" }]])
    assert.equal((await put({ version: 2, entries: [], goals: bad })).statusCode, 400, JSON.stringify(bad));
  assert.equal((await put({ version: 2, entries: [], goals: [] })).statusCode, 200);
  assert.deepEqual((await app.inject({ url: "/api/list", cookies })).json(), { version: 3, entries: [], goals: [] });
});

test("dos dispositivos no se pisan, y cada usuario ve solo lo suyo", async () => {
  const [a, b, other] = [await login("caro"), await login("caro"), await login("dani")];
  const put = (cookies: Record<string, string>, version: number, name: string) =>
    app.inject({ method: "PUT", url: "/api/list", cookies, payload: { version, entries: [entry(name)] } });
  const results = await Promise.all([put(a.cookies, 0, "Uno"), put(b.cookies, 0, "Dos")]);
  assert.deepEqual(results.map(r => r.statusCode).sort(), [200, 409]);
  const list = (await app.inject({ url: "/api/list", cookies: a.cookies })).json();
  assert.equal(list.version, 1);
  assert.equal(list.entries.length, 1);
  assert.deepEqual((await app.inject({ url: "/api/list", cookies: other.cookies })).json().entries, []);
});

test("rechaza listas inválidas sin tocar la guardada", async () => {
  const { cookies } = await login("eva");
  await app.inject({ method: "PUT", url: "/api/list", cookies, payload: { version: 0, entries: [entry("A")] } });
  for (const bad of [
    [entry(" ")], [entry("A"), entry("a ")], [entry("A", { attempts: "5" })], [entry("A", { attempts: 1.5 })],
    [entry("A", { enjoyment: 101 })], [entry("A", { date: "2026-13-01" })], [{ name: "A" }], [entry("A", { attempts: 3e9 })],
    [entry("A", { worstFail: 101 })], [entry("A", { gameplay: 101 })], [entry("A", { song: "9" })], [entry("A", { video: "javascript:alert(1)" })], [entry("A", { notes: "x".repeat(501) })],
  ]) {
    const res = await app.inject({ method: "PUT", url: "/api/list", cookies, payload: { version: 1, entries: bad } });
    assert.equal(res.statusCode, 400, JSON.stringify(bad));
  }
  assert.deepEqual((await app.inject({ url: "/api/list", cookies })).json(), { version: 1, entries: [entry("A")], goals: [] });
});

test("el perfil de cualquiera se ve sin sesión, y no expone el ID de Discord", async () => {
  const { cookies } = await login("fede");
  await app.inject({ method: "PUT", url: "/api/list", cookies, payload: { version: 0, entries: [entry("A")], goals: [goal("B")] } });
  const { id } = (await app.inject({ url: "/api/me", cookies })).json().user;
  assert.deepEqual((await app.inject(`/api/profiles/${id}`)).json(), { name: "Usuario fede", avatarUrl: null, entries: [entry("A")], goals: [goal("B")], submissions: null });
  await app.inject({ method: "PUT", url: "/api/me/submissions", cookies, payload: { submissions: [submission("a", { status: "denied" })] } });
  assert.deepEqual((await app.inject(`/api/profiles/${id}`)).json().submissions.submissions, [submission("a", { status: "denied" })]);
  assert.deepEqual((await app.inject(`/api/profiles/${id}/completed`)).json(), completed);
  assert.equal((await app.inject(`/api/profiles/${id.replace(/^./, id[0] === "0" ? "1" : "0")}/completed`)).statusCode, 404);
  assert.equal((await app.inject("/api/profiles/no-es-un-id")).statusCode, 400);
});

test("entrega los niveles completados en la AREDL", async () => {
  const { cookies } = await login("gabi");
  assert.deepEqual((await app.inject({ url: "/api/me/completed", cookies })).json(), completed);
  const none = await login("sin-perfil");
  assert.equal((await app.inject({ url: "/api/me/completed", cookies: none.cookies })).statusCode, 404);
});

test("guarda los envíos a la AREDL en la cuenta, y cada consulta reemplaza a la anterior", async () => {
  const [{ cookies }, other] = [await login("leo"), await login("mara")];
  const put = (submissions: object[]) => app.inject({ method: "PUT", url: "/api/me/submissions", cookies, payload: { submissions } });
  const get = (of = cookies) => app.inject({ url: "/api/me/submissions", cookies: of });
  assert.equal((await get()).statusCode, 404);
  assert.equal((await put([submission("a"), submission("b")])).statusCode, 204);
  const last = [submission("a", { status: "denied", note: "Sin clics", video: "https://youtu.be/a", date: "2026-03-01" })];
  assert.equal((await put([{ ...last[0], extra: 1 }])).statusCode, 204);
  const saved = (await get()).json();
  assert.deepEqual(saved.submissions, last);
  assert.ok(Math.abs(Date.now() - Date.parse(saved.updatedAt)) < 60_000);
  for (const bad of [{ level: " " }, { status: "otro" }, { video: "javascript:alert(1)" }, { date: "ayer" }, { note: "x".repeat(2001) }])
    assert.equal((await put([submission("a", bad)])).statusCode, 400, JSON.stringify(bad));
  assert.deepEqual((await get()).json(), saved);
  assert.equal((await get(other.cookies)).statusCode, 404);
});

test("eliminar la cuenta borra todo lo suyo, y nada de los demás", async () => {
  const [phone, laptop, other] = [await login("hugo"), await login("hugo"), await login("ines")];
  const payload = { version: 0, entries: [entry("A")], goals: [goal("B")] };
  for (const { cookies } of [phone, other]) await app.inject({ method: "PUT", url: "/api/list", cookies, payload });
  await app.inject({ method: "PUT", url: "/api/me/submissions", cookies: phone.cookies, payload: { submissions: [submission("a")] } });
  const { id } = (await app.inject({ url: "/api/me", cookies: phone.cookies })).json().user;
  assert.equal((await app.inject(`/api/profiles/${id}`)).statusCode, 200);

  assert.equal((await app.inject({ method: "DELETE", url: "/api/me" })).statusCode, 401);
  assert.equal((await app.inject({ method: "DELETE", url: "/api/me", cookies: phone.cookies })).statusCode, 204);
  for (const { cookies } of [phone, laptop]) assert.equal((await app.inject({ url: "/api/list", cookies })).statusCode, 401);
  assert.equal((await app.inject(`/api/profiles/${id}`)).statusCode, 404);
  for (const table of ["entries", "goals", "sessions", "submissions"])
    assert.equal((await pool.query(`select from ${table} where user_id = $1`, [id])).rowCount, 0);

  assert.equal((await app.inject({ url: "/api/list", cookies: other.cookies })).json().entries.length, 1);
  const again = await login("hugo");
  assert.deepEqual((await app.inject({ url: "/api/list", cookies: again.cookies })).json(), { version: 0, entries: [], goals: [] });
});
