import { registerPaper, openPaper } from "./papers";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { stage, type Query } from "./store";
import { issues, record, decode, hash, fingerprint, type Item } from "./model";
import { grade, publicItem } from "./exam";
const id = z.string().min(1).max(180);
const str = z.string().max(180).default("");
const filters = z.object({
  exam: str,
  subject: str,
  chapter: str,
  topic: str,
  difficulty: str,
  year: str,
  paper: str,
  group: str,
});
export async function action(
  db: Query,
  user: { id: string; admin: boolean },
  b: any,
) {
  const uid = user.id;
  if (b.op === "paper") return openPaper(db, uid, b.id);
  if (user.admin) {
    if (b.op === "registerPaper") return registerPaper(db, b.raw, uid);
    if (b.op === "disablePaper") {
      await db("update fish.papers set enabled=false where id=$1", [
        id.parse(b.id),
      ]);
      return {};
    }

    if (b.op === "upload") {
      const data = Buffer.from(z.string().max(3000000).parse(b.data), "base64");
      if (
        data.length < 24 ||
        data.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a" ||
        data.readUInt32BE(16) > 8000 ||
        data.readUInt32BE(20) > 8000
      )
        throw Error("Use PNG up to 2 MB");
      await db(
        "insert into fish.assets values($1,decode($2,'base64')) on conflict do nothing",
        [hash(data), data.toString("base64")],
      );
      return { path: "/api/bank?asset=" + hash(data) };
    }
    if (b.op === "import")
      return stage(db, decode(b.raw, b.csv), b.commit === true);
    if (b.op === "review") {
      const rows = await db(
        `select q.*,count(*) over()::int as found,exists(select 1 from fish.questions x where x.fingerprint=q.fingerprint and x.id<>q.id) as duplicate from fish.questions q where
 ($1='' or q.body::text ilike '%'||$1||'%' or q.id=$1 or q.batch=$1) and
 ($2='' or ($2='Draft' and not published) or ($2='Published' and published) or ($2='Duplicates' and exists(select 1 from fish.questions x where x.fingerprint=q.fingerprint and x.id<>q.id)))
 order by id limit 25 offset $3`,
        [
          str.parse(b.search),
          str.parse(b.state),
          z.number().int().nonnegative().parse(b.offset),
        ],
      );
      const [counts] = await db(
        "select count(*)::int as total,count(*) filter(where published)::int as live,(select count(*)::int from fish.available_papers) as papers from fish.questions",
      );
      return {
        ...counts,
        found: rows[0]?.found || 0,
        rows: rows.map((r) => ({ ...r, issues: issues(r.body) })),
      };
    }
    if (b.op === "edit") {
      const q = record.parse(b.body),
        live = b.live === true;
      if (live) {
        const errors = issues(q);
        if (errors.length) throw Error(errors.join(", "));
        for (const c of [q.question_value, ...Object.values(q.options || {})])
          if (typeof c !== "string")
            for (const src of [c.img_url, ...Object.values(c.figures || {})]) {
              if (!src) continue;
              if (src.startsWith("/api/")) {
                if (
                  !(
                    await db("select 1 from fish.assets where hash=$1", [
                      src.split("=")[1],
                    ])
                  ).length
                )
                  throw Error("Unknown image");
              } else if (!require("node:fs").existsSync("public" + src))
                throw Error("Missing image");
            }
      }
      const changed = await db(
        `with old as (select * from fish.questions where id=$1 and version=$2 for update),
 saved as (insert into fish.revisions(id,version,body,published,actor) select id,version,body,published,$3 from old returning id)
 update fish.questions set version=version+1,body=$4::text::jsonb,published=$5,fingerprint=$6 where id in(select id from saved) returning version`,
        [
          q.id,
          z.number().int().parse(b.version),
          uid,
          JSON.stringify(q),
          live,
          fingerprint(q),
        ],
      );
      if (!changed.length)
        throw Error("Record changed. Reload before editing.");
      return changed[0];
    }
  }
  if (b.op === "save") {
    const key = id.parse(b.id);
    if (b.save)
      await db(
        "insert into fish.saved select $1,id from fish.questions where id=$2 and published on conflict do nothing",
        [uid, key],
      );
    else
      await db("delete from fish.saved where owner=$1 and id=$2", [uid, key]);
    return {};
  }
  if (b.op === "home") {
    const history = await db(
      `select id,started,deadline,jsonb_array_length(items) as size,
 (select jsonb_agg(jsonb_build_object('status',r->>'status','subject',r->>'subject','points',r->'points','chapter',r->>'chapter')) from jsonb_array_elements(result) r) as summary
 from fish.attempts where owner=$1 order by started desc limit 100`,
      [uid],
    );
    const saved = (
      await db("select id from fish.saved where owner=$1", [uid])
    ).map((x) => x.id);
    const facets = await db(
      `select distinct body->>'exam' exam,body->>'year' as year,body->>'paper' paper,body->>'subject' subject,body->>'chapter' chapter,body->>'topic' topic,body->>'difficulty' difficulty from fish.questions where published`,
    );
    const papers = await db(
      "select * from fish.available_papers order by day desc,session",
    );
    const [counts] = await db(
      "select count(*)::int as questions from fish.questions where published",
    );
    return { history, saved, facets, papers, ...counts };
  }
  if (b.op === "count" || b.op === "start" || b.op === "browse") {
    const f = filters.parse(b.filter);
    const params = [
      f.exam,
      f.year,
      f.paper,
      f.subject,
      f.chapter,
      f.topic,
      f.difficulty,
      uid,
      f.group,
    ];
    const where = `from fish.questions where published and ${["exam", "year", "paper", "subject", "chapter", "topic", "difficulty"].map((k, i) => "($" + (i + 1) + "='' or body->>'" + k + "'=$" + (i + 1) + ")").join(" and ")}
 and ($9='' or ($9='Bookmarks' and id in(select id from fish.saved where owner=$8)) or ($9='Mistakes' and id in(select r->>'id' from fish.attempts a cross join lateral jsonb_array_elements(a.result) r where a.owner=$8 and r->>'status' in ('Incorrect','Skipped'))))`;
    if (b.op === "browse") {
      const offset = z.number().int().nonnegative().parse(b.offset);
      const rows = await db(
        "select body " + where + " order by id limit 10 offset $10",
        [...params, offset],
      );
      return { rows: rows.map((r) => publicItem(r.body)) };
    }
    if (b.op === "count")
      return (await db("select count(*)::int as count " + where, params))[0];
    const n = z.number().int().min(1).max(200).parse(b.n),
      minutes = z.number().int().min(1).max(360).parse(b.minutes);
    const single = b.questionId ? id.parse(b.questionId) : null;
    const rows = single
      ? await db("select body from fish.questions where published and id=$1", [
          single,
        ])
      : await db(
          "select body " +
            where +
            (f.paper && f.exam && f.year
              ? " order by (body->>'question_number')::int,id"
              : " order by random()") +
            " limit $10",
          [...params, n],
        );
    if (rows.length !== n) throw Error("Insufficient published questions");
    const key = randomUUID();
    await db(
      "insert into fish.attempts(id,owner,items,deadline) values($1,$2,$3::text::jsonb,now()+$4::int*interval '1 minute')",
      [key, uid, JSON.stringify(rows.map((r) => r.body)), minutes],
    );
    return { id: key };
  }
  if (["resume", "sync", "finish"].includes(b.op)) {
    const key = id.parse(b.id);
    const [a] = await db(
      "select *,now()>=deadline as expired from fish.attempts where id=$1 and owner=$2",
      [key, uid],
    );
    if (!a) throw Error("Attempt unavailable");
    if (!a.result && !a.expired && b.op !== "resume") {
      const responses = z.record(id, z.string().max(100)).parse(b.responses);
      const saved = await db(
        "update fish.attempts set responses=$3::text::jsonb,updated=updated+1 where id=$1 and owner=$2 and updated=$4 and deadline>now() and result is null returning updated",
        [
          key,
          uid,
          JSON.stringify(responses),
          z.number().int().parse(b.updated),
        ],
      );
      if (!saved.length)
        throw Error("Reload this attempt to retrieve its saved state");
      a.updated = saved[0].updated;
      a.responses = responses;
    }
    if (!a.result && (a.expired || b.op === "finish")) {
      const [done] = await db(
        "update fish.attempts set result=$3::text::jsonb where id=$1 and owner=$2 and updated=$4 and result is null returning result",
        [key, uid, JSON.stringify(grade(a.items, a.responses)), a.updated],
      );
      if (!done) throw Error("Reload to see the latest result");
      a.result = done.result;
    }
    return {
      id: key,
      updated: a.updated,
      deadline: a.deadline,
      responses: a.responses,
      items: a.result || a.items.map(publicItem),
      finished: !!a.result,
    };
  }
  throw Error("Access denied");
}
