import type { Pool } from "pg";
import { queryOne } from "../../shared/infrastructure/postgres.ts";
import type { AccountStore } from "../application/ports.ts";
import type { User } from "../domain/user.ts";

const USER = `users.id, discord_id as "discordId", name, avatar_url as "avatarUrl", is_public as "isPublic"`;

export function createPostgresAccounts(pool: Pool): AccountStore {
  return {
    async saveUser({ discordId, name, avatarUrl }) {
      return (await queryOne<User>(
        pool,
        `insert into users (discord_id, name, avatar_url) values ($1, $2, $3)
         on conflict (discord_id) do update set name = excluded.name, avatar_url = excluded.avatar_url
         returning ${USER}`,
        [discordId, name, avatarUrl],
      ))!;
    },
    findUser: async id => (await queryOne<User>(pool, `select ${USER} from users where id = $1`, [id])) ?? null,
    async setPublic(userId, isPublic) {
      await pool.query("update users set is_public = $2 where id = $1", [userId, isPublic]);
    },
    // La lista y las sesiones se van con el usuario ("on delete cascade").
    async deleteUser(id) {
      await pool.query("delete from users where id = $1", [id]);
    },

    async createSession(tokenHash, userId, expiresAt) {
      await pool.query("delete from sessions where expires_at < now()");
      await pool.query("insert into sessions values ($1, $2, $3)", [tokenHash, userId, expiresAt]);
    },
    findSessionUser: async tokenHash => (await queryOne<User>(
      pool,
      `select ${USER} from sessions join users on users.id = user_id where token_hash = $1 and expires_at > now()`,
      [tokenHash],
    )) ?? null,
    async deleteSession(tokenHash) {
      await pool.query("delete from sessions where token_hash = $1", [tokenHash]);
    },
  };
}
