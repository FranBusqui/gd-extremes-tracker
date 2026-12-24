import type { Pool } from "pg";
import { queryOne, transaction } from "../../shared/infrastructure/postgres.ts";
import type { ListStore } from "../application/ports.ts";
import type { List } from "../domain/list.ts";

export function createPostgresLists(pool: Pool): ListStore {
  return {
    // Una sola consulta: la versión y los niveles son siempre del mismo momento.
    getList: async userId => (await queryOne<List>(
      pool,
      `select list_version as version, coalesce((
         select json_agg(json_build_object(
           'name', name, 'levelId', level_id, 'attempts', attempts,
           'enjoyment', enjoyment, 'date', date, 'topThen', top_then,
           'worstFail', worst_fail, 'video', video, 'notes', notes,
           'gameplay', gameplay, 'decoration', decoration, 'song', song) order by place)
         from entries where user_id = users.id), '[]') as entries,
       coalesce((
         select json_agg(json_build_object(
           'name', name, 'levelId', level_id, 'attempts', attempts, 'progress', progress) order by place)
         from goals where user_id = users.id), '[]') as goals
       from users where id = $1`,
      [userId],
    ))!,

    saveList: (userId, expectedVersion, entries, goals) => transaction(pool, async client => {
      const { rows } = await client.query<{ version: number }>(
        `update users set list_version = list_version + 1
         where id = $1 and list_version = $2 returning list_version as version`,
        [userId, expectedVersion],
      );
      if (!rows[0]) return null;
      await client.query("delete from entries where user_id = $1", [userId]);
      await client.query(
        `insert into entries (user_id, place, name, level_id, attempts, enjoyment, date, top_then, worst_fail, video, notes, gameplay, decoration, song)
         select $1, place, name, "levelId", attempts, enjoyment, date, "topThen", "worstFail", video, notes, gameplay, decoration, song
         from jsonb_to_recordset($2) as e(place int, name text, "levelId" int, attempts int,
           enjoyment float8, date date, "topThen" int, "worstFail" float8, video text, notes text,
           gameplay float8, decoration float8, song float8)`,
        [userId, JSON.stringify(entries.map((e, place) => ({ ...e, place })))],
      );
      if (goals) {
        await client.query("delete from goals where user_id = $1", [userId]);
        await client.query(
          `insert into goals (user_id, place, name, level_id, attempts, progress)
           select $1, place, name, "levelId", attempts, progress
           from jsonb_to_recordset($2) as g(place int, name text, "levelId" int, attempts int, progress float8)`,
          [userId, JSON.stringify(goals.map((g, place) => ({ ...g, place })))],
        );
      }
      return rows[0].version;
    }),
  };
}
