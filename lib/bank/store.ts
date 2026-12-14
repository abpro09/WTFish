import postgres from "postgres";
import { randomUUID } from "node:crypto";
import { type Item, fingerprint } from "./model";
export type Query = (sql: string, args?: any[]) => Promise<any[]>;
let pool: ReturnType<typeof postgres> | undefined;
export const query: Query = async (sql, args = []) => {
  if (!process.env.WTFISH_DATABASE_URL) throw Error("Database unavailable");
  pool ??= postgres(process.env.WTFISH_DATABASE_URL, {
    max: process.env.WTFISH_SINGLE_CONNECTION === "1" ? 1 : 3,
    prepare: false,
    idle_timeout: 10,
  });
  return pool.unsafe(sql, args);
};
export async function stage(db: Query, items: Item[], commit = false) {
  const rows = items.map((body) => ({
    id: body.id,
    body,
    fingerprint: fingerprint(body),
  }));
  const batch = randomUUID();
  const input = JSON.stringify(rows);
  const [report] = await db(
    `with data as (select * from jsonb_to_recordset($1::text::jsonb) as d(id text,fingerprint text))
 select count(*)::int as total, (count(*)-count(distinct id))::int as repeated,
 (count(*)-count(distinct fingerprint))::int as similar,
 (select count(*)::int from data join fish.questions using(id)) as existing,
 (select count(*)::int from data where exists(select 1 from fish.questions q where q.fingerprint=data.fingerprint)) as matches from data`,
    [input],
  );
  if (commit && !report.repeated) {
    const inserted = await db(
      `insert into fish.questions(id,body,fingerprint,batch)
 select id,body,fingerprint,$2 from jsonb_to_recordset($1::text::jsonb) as d(id text,body jsonb,fingerprint text)
 on conflict(id) do nothing returning id`,
      [input, batch],
    );
    return { ...report, batch, inserted: inserted.length };
  }
  return report;
}
