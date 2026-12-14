import { z } from "zod";
import { randomUUID } from "node:crypto";
import type { Query } from "./store";
import { issues } from "./model";

const key = z.string().regex(/^[a-zA-Z0-9_.:-]{1,180}$/);
export const manifest = z
  .object({
    exam: z.enum(["JEE Main", "JEE Advanced"]),
    date: z.string().date(),
    session: z.enum([
      "Shift 1",
      "Shift 2",
      "Paper 1",
      "Paper 2",
      "Single session",
    ]),
    minutes: z.number().int().min(1).max(360),
    expected: z.number().int().min(1).max(200),
    officialSource: z.string().trim().min(8).max(500),
    permissionReference: z.string().trim().min(8).max(500),
    originalChecked: z.literal(true),
    ids: z.array(key).min(1).max(200),
  })
  .superRefine((m, ctx) => {
    const issue = (message: string) =>
      ctx.addIssue({ code: "custom", message });
    if (m.ids.length !== m.expected || new Set(m.ids).size !== m.expected)
      issue(
        "Supply the exact official count of distinct question IDs in exam order",
      );
    if (
      m.date.slice(0, 4) < "2013" ||
      m.date > new Date().toISOString().slice(0, 10)
    )
      issue("Check the actual exam date");
    if ((m.exam === "JEE Advanced") !== m.session.startsWith("Paper"))
      issue("Check the exam and session");
  });
export async function registerPaper(db: Query, raw: string, actor: string) {
  const m = manifest.parse(JSON.parse(raw));
  const id = [m.exam, m.date, m.session].join("-").replaceAll(" ", "-");
  const rows = await db(
    "select id,body,version,published from fish.questions where id in (select jsonb_array_elements_text($1::text::jsonb))",
    [JSON.stringify(m.ids)],
  );
  const byId = new Map(rows.map((x) => [x.id, x]));
  const entries = m.ids.map((k) => {
    const q = byId.get(k);
    if (
      !q?.published ||
      issues(q.body).length ||
      q.body.exam !== m.exam ||
      q.body.year !== Number(m.date.slice(0, 4))
    )
      throw Error("Missing, unpublished or incompatible question " + k);
    return { id: k, version: q.version };
  });
  if (new Set(rows.map((q) => q.body.subject)).size !== 3)
    throw Error("All three subjects are required");
  const saved = await db(
    `insert into fish.papers(id,exam,exam_date,session,minutes,expected,source,permission,items,reviewer)
 values($1,$2,$3,$4,$5,$6,$7,$8,$9::text::jsonb,$10)
 on conflict(id) do update set minutes=excluded.minutes,expected=excluded.expected,source=excluded.source,permission=excluded.permission,items=excluded.items,reviewer=excluded.reviewer,reviewed=now(),enabled=true where not fish.papers.enabled returning id`,
    [
      id,
      m.exam,
      m.date,
      m.session,
      m.minutes,
      m.expected,
      m.officialSource,
      m.permissionReference,
      JSON.stringify(entries),
      actor,
    ],
  );
  if (!saved.length)
    throw Error("This session already exists. Review its existing record.");
  return { id };
}
export async function openPaper(db: Query, owner: string, paper: string) {
  const id = randomUUID();
  const inserted = await db(
    `insert into fish.attempts(id,owner,items,deadline)
 select $1,$2,jsonb_agg(q.body || jsonb_build_object('paper',p.exam_date::text || ' · ' || p.session,'question_number',i.pos,'source',p.source || ' • ' || (q.body->>'source')) order by i.pos),now()+p.minutes*interval '1 minute'
 from fish.papers p cross join lateral jsonb_array_elements(p.items) with ordinality i(item,pos)
 join fish.questions q on q.id=i.item->>'id' and q.version=(i.item->>'version')::int and q.published
 where p.id=$3 and p.enabled group by p.id having count(*)=p.expected returning id`,
    [id, owner, key.parse(paper)],
  );
  if (!inserted.length)
    throw Error("Paper unavailable. Refresh the dashboard.");
  return { id };
}
