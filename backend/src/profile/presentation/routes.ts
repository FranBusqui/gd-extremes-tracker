import type { FastifyInstance } from "fastify";
import type { Profiles } from "../application/profiles.ts";

const schema = { params: { type: "object", properties: { id: { type: "string", format: "uuid" } } } };

export function profileRoutes(app: FastifyInstance, profiles: Profiles) {
  app.get<{ Params: { id: string } }>("/api/profiles/:id", { schema }, async (req, reply) =>
    (await profiles.publicProfile(req.params.id)) ?? reply.code(404).send({ error: "not-found" }));

  app.get<{ Params: { id: string } }>("/api/profiles/:id/completed", { schema }, async (req, reply) =>
    (await profiles.completed(req.params.id)) ?? reply.code(404).send({ error: "not-found" }));
}
