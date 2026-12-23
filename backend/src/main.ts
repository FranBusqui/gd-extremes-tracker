// Único lugar que conoce todas las capas: lee la configuración y arranca el servidor.
import { Pool } from "pg";
import { createAccounts } from "./application/accounts.ts";
import { buildApp } from "./http/app.ts";
import { aredlCompletedLevels } from "./infrastructure/aredl.ts";
import { createDiscord } from "./infrastructure/discord.ts";
import { createPostgresStore, migrate } from "./infrastructure/postgres.ts";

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

const app = buildApp(createAccounts(createPostgresStore(pool), discord, aredlCompletedLevels), {
  appUrl: APP_URL, loginAvailable, logger: true,
});
await app.listen({ port: Number(PORT), host: HOST });
