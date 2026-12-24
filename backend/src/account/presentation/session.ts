import type { FastifyReply, FastifyRequest } from "fastify";
import type { Accounts } from "../application/accounts.ts";

export const SESSION = "session";

/** Averigua quién hace el pedido, por su cookie de sesión. */
export function createSession(accounts: Accounts) {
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

  return { findUser, requireUser };
}

export type RequireUser = ReturnType<typeof createSession>["requireUser"];
