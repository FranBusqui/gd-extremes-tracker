import { randomBytes } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { SESSION_DAYS, type Accounts } from "../application/accounts.ts";
import { createSession, SESSION } from "./session.ts";

export interface AccountOptions {
  appUrl: string;
  /** false si faltan las credenciales de Discord. */
  loginAvailable: boolean;
}

const STATE = "oauth_state";

export function accountRoutes(app: FastifyInstance, accounts: Accounts, { appUrl, loginAvailable }: AccountOptions) {
  const { findUser, requireUser } = createSession(accounts);
  // sameSite "lax": otra página no puede enviar cambios con la sesión del usuario.
  const cookieOptions = { path: "/api", httpOnly: true, sameSite: "lax", secure: appUrl.startsWith("https:") } as const;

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
}
