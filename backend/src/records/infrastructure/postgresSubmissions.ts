import type { Pool } from "pg";
import { queryOne } from "../../shared/infrastructure/postgres.ts";
import type { SavedSubmissions, SubmissionStore } from "../application/ports.ts";

export function createPostgresSubmissions(pool: Pool): SubmissionStore {
  return {
    get: async userId => (await queryOne<SavedSubmissions>(
      pool, `select data as submissions, updated_at as "updatedAt" from submissions where user_id = $1`, [userId],
    )) ?? null,
    async save(userId, submissions) {
      await pool.query(
        `insert into submissions (user_id, data) values ($1, $2)
         on conflict (user_id) do update set data = excluded.data, updated_at = now()`,
        [userId, JSON.stringify(submissions)],
      );
    },
  };
}
