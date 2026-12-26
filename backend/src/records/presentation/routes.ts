import type { FastifyInstance } from "fastify";
import type { RequireUser } from "../../account/presentation/session.ts";
import type { CompletedLevels, Submission, SubmissionStore } from "../application/ports.ts";

const text = { type: ["string", "null"], maxLength: 2000 };
const submissionsSchema = {
  type: "object",
  required: ["submissions"],
  properties: {
    submissions: {
      type: "array",
      maxItems: 5000,
      items: {
        type: "object",
        required: ["level", "status", "note", "video", "date"],
        additionalProperties: false, // se guarda tal cual: lo que sobra se descarta
        properties: {
          level: { type: "string", pattern: "\\S", maxLength: 100 },
          status: { enum: ["approved", "considered", "review", "pending", "denied"] },
          note: text,
          // Solo http(s): la página lo copia a la lista, que lo muestra como enlace.
          video: { ...text, pattern: "^https?://\\S+$" },
          date: { type: ["string", "null"], format: "date" },
        },
      },
    },
  },
};

export function recordRoutes(app: FastifyInstance, completed: CompletedLevels, submissions: SubmissionStore, requireUser: RequireUser) {
  app.get("/api/me/completed", async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    const levels = await completed.of(user.discordId);
    return levels ?? reply.code(404).send({ error: "no-profile" });
  });

  app.get("/api/me/submissions", async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    return (await submissions.get(user.id)) ?? reply.code(404).send({ error: "never-checked" });
  });

  app.put<{ Body: { submissions: Submission[] } }>("/api/me/submissions", { schema: { body: submissionsSchema } }, async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    await submissions.save(user.id, req.body.submissions);
    return reply.code(204).send();
  });
}
