import type { FastifyInstance } from "fastify";
import type { RequireUser } from "../../account/presentation/session.ts";
import type { CompletedLevels } from "../application/ports.ts";

export function recordRoutes(app: FastifyInstance, completed: CompletedLevels, requireUser: RequireUser) {
  app.get("/api/me/completed", async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    const levels = await completed.of(user.discordId);
    return levels ?? reply.code(404).send({ error: "no-profile" });
  });
}
