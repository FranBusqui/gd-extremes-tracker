// Une las rutas de todos los bloques.
import cookie from "@fastify/cookie";
import Fastify from "fastify";
import type { Accounts } from "./account/application/accounts.ts";
import { accountRoutes, type AccountOptions } from "./account/presentation/routes.ts";
import { createSession } from "./account/presentation/session.ts";
import type { Lists } from "./list/application/lists.ts";
import { listRoutes } from "./list/presentation/routes.ts";
import type { Profiles } from "./profile/application/profiles.ts";
import { profileRoutes } from "./profile/presentation/routes.ts";
import type { CompletedLevels, SubmissionStore } from "./records/application/ports.ts";
import { recordRoutes } from "./records/presentation/routes.ts";

interface Blocks {
  accounts: Accounts;
  lists: Lists;
  completed: CompletedLevels;
  submissions: SubmissionStore;
  profiles: Profiles;
}

export function buildApp({ accounts, lists, completed, submissions, profiles }: Blocks, { logger = false, ...options }: AccountOptions & { logger?: boolean }) {
  // Sin coerceTypes: un null tiene que llegar como null, no como 0.
  const app = Fastify({ logger, bodyLimit: 2 * 1024 * 1024, ajv: { customOptions: { coerceTypes: false } } });
  app.register(cookie);

  const { requireUser } = createSession(accounts);
  accountRoutes(app, accounts, options);
  listRoutes(app, lists, requireUser);
  recordRoutes(app, completed, submissions, requireUser);
  profileRoutes(app, profiles);
  return app;
}
