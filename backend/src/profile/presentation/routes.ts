import type { FastifyInstance } from "fastify";
import type { Profiles } from "../application/profiles.ts";

export function profileRoutes(app: FastifyInstance, profiles: Profiles) {
  app.get<{ Params: { id: string } }>("/api/profiles/:id", {
    schema: { params: { type: "object", properties: { id: { type: "string", format: "uuid" } } } },
  }, async (req, reply) => (await profiles.publicProfile(req.params.id)) ?? reply.code(404).send({ error: "not-found" }));
}
