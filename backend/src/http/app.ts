import { randomBytes } from "node:crypto";
import cookie from "@fastify/cookie";
import Fastify, { type FastifyReply, type FastifyRequest } from "fastify";
import { SESSION_DAYS, type Accounts } from "../application/accounts.ts";
import type { Entry, Goal } from "../domain/list.ts";

interface Options {
  appUrl: string;
  /** false si faltan las credenciales de Discord. */
  loginAvailable: boolean;
  logger?: boolean;
}

const SESSION = "session";
const STATE = "oauth_state";
const INT_MAX = 2_147_483_647; // integer de PostgreSQL

const count = { type: ["integer", "null"], minimum: 0, maximum: INT_MAX };
const percent = { type: ["number", "null"], minimum: 0, maximum: 100 };
const levelName = { type: "string", pattern: "\\S", maxLength: 200 };
const listSchema = {
  type: "object",
  required: ["version", "entries"],
  properties: {
    version: { type: "integer" },
    entries: {
      type: "array",
      maxItems: 5000,
      items: {
        type: "object",
        required: ["name", "levelId", "attempts", "enjoyment", "date", "topThen", "worstFail", "video", "notes"],
        properties: {
          name: levelName,
          levelId: count,
          attempts: count,
          enjoyment: percent,
          date: { type: ["string", "null"], format: "date" },
          topThen: count,
          worstFail: percent,
          // Solo http(s): el perfil público lo muestra como enlace.
          video: { type: ["string", "null"], pattern: "^https?://\\S+$", maxLength: 500 },
          notes: { type: ["string", "null"], maxLength: 500 },
        },
      },
    },
    // Opcional: una pestaña abierta con una versión anterior de la página no los manda, y no debe borrarlos.
    goals: {
      type: "array",
      maxItems: 5000,
      items: {
        type: "object",
        required: ["name", "levelId", "attempts", "progress"],
        properties: {
          name: levelName,
          levelId: count,
          attempts: count,
          progress: percent,
        },
      },
    },
  },
};

export function buildApp(accounts: Accounts, { appUrl, loginAvailable, logger = false }: Options) {
  // Sin coerceTypes: un null tiene que llegar como null, no como 0.
  const app = Fastify({ logger, bodyLimit: 2 * 1024 * 1024, ajv: { customOptions: { coerceTypes: false } } });
  app.register(cookie);

  // sameSite "lax": otra página no puede enviar cambios con la sesión del usuario.
  const cookieOptions = { path: "/api", httpOnly: true, sameSite: "lax", secure: appUrl.startsWith("https:") } as const;

  async function findUser(req: FastifyRequest) {
    const token = req.cookies[SESSION];
    return token ? accounts.userOf(token) : null;
  }

  /** El usuario de la sesión; si no hay, responde 401 y devuelve null. */
  async function requireUser(req: FastifyRequest, reply: FastifyReply) {
    const user = await findUser(req);
    if (!user) reply.code(401).send({ error: "login" });
    return user;
  }

  app.get("/api/me", async req => {
    const user = await findUser(req);
    return { loginAvailable, user: user && { id: user.id, name: user.name, avatarUrl: user.avatarUrl, isPublic: user.isPublic } };
  });

  app.patch<{ Body: { isPublic: boolean } }>("/api/me", {
    schema: { body: { type: "object", required: ["isPublic"], properties: { isPublic: { type: "boolean" } } } },
  }, async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    await accounts.setPublic(user.id, req.body.isPublic);
    return reply.code(204).send();
  });

  app.delete("/api/me", async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    await accounts.deleteAccount(user.id);
    return reply.clearCookie(SESSION, cookieOptions).code(204).send();
  });

  app.get("/api/me/completed", async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    const levels = await accounts.completedLevels(user.discordId);
    return levels ?? reply.code(404).send({ error: "no-profile" });
  });

  app.get("/api/list", async (req, reply) => {
    const user = await requireUser(req, reply);
    return user ? accounts.getList(user.id) : reply;
  });

  app.put<{ Body: { version: number; entries: Entry[]; goals?: Goal[] } }>("/api/list", { schema: { body: listSchema } }, async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    const saved = await accounts.saveList(user.id, req.body.version, req.body.entries, req.body.goals);
    if (saved === "duplicates") return reply.code(400).send({ error: saved });
    if (saved === "conflict") return reply.code(409).send({ error: saved });
    return { version: saved };
  });

  app.get<{ Params: { id: string } }>("/api/profiles/:id", {
    schema: { params: { type: "object", properties: { id: { type: "string", format: "uuid" } } } },
  }, async (req, reply) => (await accounts.publicProfile(req.params.id)) ?? reply.code(404).send({ error: "not-found" }));

  app.get("/api/auth/discord", async (_req, reply) => {
    if (!loginAvailable) return reply.code(503).send({ error: "Faltan DISCORD_CLIENT_ID y DISCORD_CLIENT_SECRET en backend/.env" });
    const state = randomBytes(16).toString("base64url");
    return reply.setCookie(STATE, state, { ...cookieOptions, maxAge: 600 }).redirect(accounts.loginUrl(state));
  });

  app.get<{ Querystring: { code?: string; state?: string } }>("/api/auth/discord/callback", async (req, reply) => {
    const { code, state } = req.query;
    reply.clearCookie(STATE, cookieOptions);
    // El state demuestra que este navegador empezó el inicio de sesión.
    if (!code || !state || state !== req.cookies[STATE]) return reply.redirect(`${appUrl}/?login=error`);
    try {
      const token = await accounts.login(code);
      return reply.setCookie(SESSION, token, { ...cookieOptions, maxAge: SESSION_DAYS * 24 * 60 * 60 }).redirect(`${appUrl}/`);
    } catch (err) {
      req.log.error(err);
      return reply.redirect(`${appUrl}/?login=error`);
    }
  });

  app.post("/api/auth/logout", async (req, reply) => {
    const token = req.cookies[SESSION];
    if (token) await accounts.logout(token);
    return reply.clearCookie(SESSION, cookieOptions).code(204).send();
  });

  return app;
}
