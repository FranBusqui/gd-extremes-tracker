import type { FastifyInstance } from "fastify";
import type { RequireUser } from "../../account/presentation/session.ts";
import type { Lists } from "../application/lists.ts";
import type { Entry, Goal } from "../domain/list.ts";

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
        required: ["name", "levelId", "attempts", "enjoyment", "date", "topThen", "worstFail", "video", "notes", "gameplay", "decoration", "song"],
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
          gameplay: percent,
          decoration: percent,
          song: percent,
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

export function listRoutes(app: FastifyInstance, lists: Lists, requireUser: RequireUser) {
  app.get("/api/list", async (req, reply) => {
    const user = await requireUser(req, reply);
    return user ? lists.get(user.id) : reply;
  });

  app.put<{ Body: { version: number; entries: Entry[]; goals?: Goal[] } }>("/api/list", { schema: { body: listSchema } }, async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    const saved = await lists.save(user.id, req.body.version, req.body.entries, req.body.goals);
    if (saved === "duplicates") return reply.code(400).send({ error: saved });
    if (saved === "conflict") return reply.code(409).send({ error: saved });
    return { version: saved };
  });
}
