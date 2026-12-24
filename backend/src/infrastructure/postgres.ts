import { readdir, readFile } from "node:fs/promises";
import { Pool, type PoolClient } from "pg";
import type { Store } from "../application/ports.ts";
import type { List, User } from "../domain/list.ts";

const MIGRATIONS = new URL("../../migrations/", import.meta.url);

async function transaction<T>(pool: Pool, work: (client: PoolClient) => Promise<T>) {
  const client = await pool.connect();
  try {
    await client.query("begin");
    const result = await work(client);
    await client.query("commit");
    return result;
  } catch (err) {
    await client.query("rollback");
    throw err;
  } finally {
    client.release();
  }
}

/** Aplica en orden los archivos de migrations/ que falten. Los ya aplicados no se editan: se agrega otro. */
export async function migrate(pool: Pool) {
  await pool.query("create table if not exists migrations (name text primary key)");
  const { rows } = await pool.query<{ name: string }>("select name from migrations");
  const applied = new Set(rows.map(r => r.name));
  for (const name of (await readdir(MIGRATIONS)).sort()) {
    if (applied.has(name)) continue;
    const sql = await readFile(new URL(name, MIGRATIONS), "utf8");
    await transaction(pool, async client => {
      await client.query(sql);
      await client.query("insert into migrations values ($1)", [name]);
    });
  }
}

const USER = `users.id, discord_id as "discordId", name, avatar_url as "avatarUrl", is_public as "isPublic"`;

export function createPostgresStore(pool: Pool): Store {
  const one = async <T extends object>(sql: string, values: unknown[]) => (await pool.query<T>(sql, values)).rows[0];

  return {
    async saveUser({ discordId, name, avatarUrl }) {
      return (await one<User>(
        `insert into users (discord_id, name, avatar_url) values ($1, $2, $3)
         on conflict (discord_id) do update set name = excluded.name, avatar_url = excluded.avatar_url
         returning ${USER}`,
        [discordId, name, avatarUrl],
      ))!;
    },
    findUser: async id => (await one<User>(`select ${USER} from users where id = $1`, [id])) ?? null,
    async setPublic(userId, isPublic) {
      await pool.query("update users set is_public = $2 where id = $1", [userId, isPublic]);
    },
    // La lista y las sesiones se van con el usuario ("on delete cascade").
    async deleteUser(id) {
      await pool.query("delete from users where id = $1", [id]);
    },

    async createSession(tokenHash, userId, expiresAt) {
      await pool.query("delete from sessions where expires_at < now()");
      await pool.query("insert into sessions values ($1, $2, $3)", [tokenHash, userId, expiresAt]);
    },
    findSessionUser: async tokenHash => (await one<User>(
      `select ${USER} from sessions join users on users.id = user_id where token_hash = $1 and expires_at > now()`,
      [tokenHash],
    )) ?? null,
    async deleteSession(tokenHash) {
      await pool.query("delete from sessions where token_hash = $1", [tokenHash]);
    },

    // Una sola consulta: la versión y los niveles son siempre del mismo momento.
    getList: async userId => (await one<List>(
      `select list_version as version, coalesce((
         select json_agg(json_build_object(
           'name', name, 'levelId', level_id, 'attempts', attempts,
           'enjoyment', enjoyment, 'date', date, 'topThen', top_then,
           'worstFail', worst_fail, 'video', video, 'notes', notes) order by place)
         from entries where user_id = users.id), '[]') as entries,
       coalesce((
         select json_agg(json_build_object(
           'name', name, 'levelId', level_id, 'attempts', attempts, 'progress', progress) order by place)
         from goals where user_id = users.id), '[]') as goals
       from users where id = $1`,
      [userId],
    ))!,

    saveList: (userId, expectedVersion, entries, goals) => transaction(pool, async client => {
      const { rows } = await client.query<{ version: number }>(
        `update users set list_version = list_version + 1
         where id = $1 and list_version = $2 returning list_version as version`,
        [userId, expectedVersion],
      );
      if (!rows[0]) return null;
      await client.query("delete from entries where user_id = $1", [userId]);
      await client.query(
        `insert into entries (user_id, place, name, level_id, attempts, enjoyment, date, top_then, worst_fail, video, notes)
         select $1, place, name, "levelId", attempts, enjoyment, date, "topThen", "worstFail", video, notes
         from jsonb_to_recordset($2) as e(place int, name text, "levelId" int, attempts int,
           enjoyment float8, date date, "topThen" int, "worstFail" float8, video text, notes text)`,
        [userId, JSON.stringify(entries.map((e, place) => ({ ...e, place })))],
      );
      if (goals) {
        await client.query("delete from goals where user_id = $1", [userId]);
        await client.query(
          `insert into goals (user_id, place, name, level_id, attempts, progress)
           select $1, place, name, "levelId", attempts, progress
           from jsonb_to_recordset($2) as g(place int, name text, "levelId" int, attempts int, progress float8)`,
          [userId, JSON.stringify(goals.map((g, place) => ({ ...g, place })))],
        );
      }
      return rows[0].version;
    }),
  };
}
