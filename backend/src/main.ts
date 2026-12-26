// Único lugar que conoce todos los bloques y sus capas: lee la configuración y arranca el servidor.
import { Pool } from "pg";
import { createAccounts } from "./account/application/accounts.ts";
import { createDiscord } from "./account/infrastructure/discord.ts";
import { createPostgresAccounts } from "./account/infrastructure/postgresAccounts.ts";
import { buildApp } from "./app.ts";
import { createLists } from "./list/application/lists.ts";
import { createPostgresLists } from "./list/infrastructure/postgresLists.ts";
import { createProfiles } from "./profile/application/profiles.ts";
import { aredlCompletedLevels } from "./records/infrastructure/aredl.ts";
import { createPostgresSubmissions } from "./records/infrastructure/postgresSubmissions.ts";
import { migrate } from "./shared/infrastructure/postgres.ts";

const {
  DATABASE_URL = "postgres://tracker:tracker@localhost:5432/tracker",
  DISCORD_CLIENT_ID = "",
  DISCORD_CLIENT_SECRET = "",
  APP_URL = "http://localhost:5173",
  PORT = "3000",
  HOST = "127.0.0.1",
} = process.env;

const pool = new Pool({ connectionString: DATABASE_URL });
// Sin esto, una conexión inactiva que se corta tira abajo el servidor.
pool.on("error", err => console.error("Se cortó una conexión con PostgreSQL:", err.message));
await migrate(pool);

const discord = createDiscord(DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET, `${APP_URL}/api/auth/discord/callback`);
const loginAvailable = Boolean(DISCORD_CLIENT_ID && DISCORD_CLIENT_SECRET);
if (!loginAvailable) console.warn("Sin inicio de sesión: faltan las credenciales de Discord en backend/.env");

const accountStore = createPostgresAccounts(pool);
const listStore = createPostgresLists(pool);
const submissionStore = createPostgresSubmissions(pool);
const app = buildApp({
  accounts: createAccounts(accountStore, discord),
  lists: createLists(listStore),
  completed: aredlCompletedLevels,
  submissions: submissionStore,
  profiles: createProfiles(accountStore, listStore, submissionStore, aredlCompletedLevels),
}, { appUrl: APP_URL, loginAvailable, logger: true });
await app.listen({ port: Number(PORT), host: HOST });
