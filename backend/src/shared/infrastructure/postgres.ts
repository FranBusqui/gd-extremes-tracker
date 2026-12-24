import { readdir, readFile } from "node:fs/promises";
import type { Pool, PoolClient } from "pg";

const MIGRATIONS = new URL("../../../migrations/", import.meta.url);

export async function transaction<T>(pool: Pool, work: (client: PoolClient) => Promise<T>) {
  const client = await pool.connect();
  try {
    await client.query("begin");
    const result = await work(client);
    await client.query("commit");
    return result;
  } catch (err) {
    await client.query("rollback");
    throw err;
  } finally {
    client.release();
  }
}

/** Aplica en orden los archivos de migrations/ que falten. Los ya aplicados no se editan: se agrega otro. */
export async function migrate(pool: Pool) {
  await pool.query("create table if not exists migrations (name text primary key)");
  const { rows } = await pool.query<{ name: string }>("select name from migrations");
  const applied = new Set(rows.map(r => r.name));
  for (const name of (await readdir(MIGRATIONS)).sort()) {
    if (applied.has(name)) continue;
    const sql = await readFile(new URL(name, MIGRATIONS), "utf8");
    await transaction(pool, async client => {
      await client.query(sql);
      await client.query("insert into migrations values ($1)", [name]);
    });
  }
}

/** La primera fila, o undefined si no hay ninguna. */
export const queryOne = async <T extends object>(pool: Pool, sql: string, values: unknown[]) =>
  (await pool.query<T>(sql, values)).rows[0];
