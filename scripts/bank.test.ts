import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { inventory } from "./inventory";
import { stage, type Query } from "../lib/bank/store";
import { action } from "../lib/bank/actions";
import { issues, decode } from "../lib/bank/model";
test("Stage repository, review, publish, attempt and revise", async () => {
  const pg = new PGlite();
  const db: Query = async (sql, args) => (await pg.query(sql, args)).rows;
  try {
    await pg.exec(readFileSync("scripts/bank.sql", "utf8"));
    await db(
      "insert into fish.users values ('one','student','x',false),('two','second','x',false),('admin','admin','x',true)",
    );
    const admin = (op: string, opt = {}) =>
      action(db, { id: "admin", admin: true }, { op, ...opt });
    const call = (op: string, opt = {}, uid = "one") =>
      action(db, { id: uid, admin: false }, { op, ...opt });
    const items = inventory();
    assert.equal(items.length, 1843);
    assert.equal((await stage(db, items, true)).inserted, 1843);
    assert.equal((await stage(db, items, true)).inserted, 0);
    assert.equal((await admin("review", { offset: 0 })).live, 0);
    await assert.rejects(call("review", { offset: 0 }));
    const base = items.find(
      (i) =>
        !issues(i).includes("external or invalid asset") &&
        i.practice_answer?.kind === "option",
    )!;
    const body = {
      ...base,
      verified: true,
      rights: "test only",
      chapter: "Test",
      topic: "Example",
      difficulty: "Easy",
    };
    assert.equal(decode(JSON.stringify([body]))[0].verified, false);
    await assert.rejects(admin("edit", { version: 1, body: base, live: true }));
    await admin("edit", { version: 1, body, live: true });
    await assert.rejects(admin("edit", { version: 1, body, live: true }));
    assert.equal((await call("count", { filter: {} })).count, 1);
    await call("save", { id: body.id, save: true });
    const { id } = await call("start", {
      filter: { group: "Bookmarks" },
      n: 1,
      minutes: 1,
    });
    await assert.rejects(call("resume", { id }, "two"));
    const a = await call("resume", { id });
    assert.equal(a.items[0].practice_answer, undefined);
    await call("sync", { id, updated: 0, responses: { [body.id]: "Z" } });
    await assert.rejects(call("sync", { id, updated: 0, responses: {} }));
    const done = await call("finish", {
      id,
      updated: 1,
      responses: { [body.id]: "Z" },
    });
    assert.equal(done.items[0].points, -1);
    assert.equal(
      (await call("count", { filter: { group: "Mistakes" } })).count,
      1,
    );
    assert.equal((await call("home")).history.length, 1);
    await admin("edit", { version: 2, body, live: false });
    assert.equal((await call("count", { filter: {} })).count, 0);
    assert.equal((await call("resume", { id })).items[0].points, -1);
  } finally {
    await pg.close();
  }
});

test("CSV import strips verification and validates option and image references", () => {
  const header =
    "id,qid,exam,year,paper,subject,source,question_number,question_value,practice_answer";
  const [q] = decode(
    header +
      '\nqa,qa,JEE Main,2024,Shift 1,Physics,fixture,1,"{""text"":""test""}","{""kind"":""number"",""value"":1}"',
    true,
  );
  assert.equal(q.practice_answer?.kind, "number");
  assert.equal(q.verified, false);
  assert.ok(
    issues({
      ...q,
      question_value: { text: null, img_url: "https://example.org/figure.png" },
    }).includes("external or invalid asset"),
  );
  assert.ok(
    issues({
      ...q,
      options: { A: "a", B: "b" },
      practice_answer: { kind: "option", value: ["C"] },
    }).includes("invalid options"),
  );
});
test("20,000 synthetic rows in an isolated database remain drafts", async () => {
  const pg = new PGlite();
  try {
    await pg.exec(readFileSync("scripts/bank.sql", "utf8"));
    const db: Query = async (sql, args) => (await pg.query(sql, args)).rows;
    const template = inventory()[0];
    for (let j = 0; j < 20; j++) {
      const rows = Array.from({ length: 1000 }, (_, i) => ({
        ...template,
        id: "fixture-" + j + "-" + i,
        question_value: { text: "fixture " + j + " " + i, img_url: null },
        options: null,
        practice_answer: null,
      }));
      assert.equal((await stage(db, rows, true)).inserted, 1000);
    }
    assert.deepEqual(
      (
        await db(
          "select count(*)::int as total,count(*) filter(where published)::int as live from fish.questions",
        )
      )[0],
      { total: 20000, live: 0 },
    );
  } finally {
    await pg.close();
  }
});
