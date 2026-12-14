import { z } from "zod";
import { createHash } from "node:crypto";
import { parse } from "csv-parse/sync";
import { type PracticeAnswer, subjects } from "../mockExam";
export const hash = (data: string | Buffer) =>
  createHash("sha256").update(data).digest("hex");
const text = z.string().trim().max(30000);
const image = text.nullable().default(null);
const content = z.object({
  text: text.nullable(),
  img_url: image,
  figures: z.record(text).optional(),
});
const choice = z.union([text, content]);
const basic = z.union([
  z.object({ kind: z.literal("number"), value: z.number().finite() }),
  z.object({
    kind: z.literal("option"),
    value: z.array(z.string()).nonempty(),
  }),
  z
    .object({
      kind: z.literal("range"),
      min: z.number().finite(),
      max: z.number().finite(),
    })
    .refine((a) => a.min <= a.max),
]);
const answer: z.ZodType<PracticeAnswer> = z.union([
  basic,
  z.object({ kind: z.literal("any_of"), value: z.array(basic).nonempty() }),
  z.object({ kind: z.literal("bonus"), note: text.optional() }),
]);
export const record = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_.:-]{1,180}$/),
  exam: z.enum(["JEE Main", "JEE Advanced"]),
  year: z.coerce.number().int().min(1960).max(2100),
  paper: text.min(1),
  subject: z.enum(subjects).nullable(),
  chapter: text.default(""),
  topic: text.default(""),
  difficulty: z.enum(["", "Easy", "Medium", "Hard"]).default(""),
  source: text.min(1),
  rights: text.default(""),
  solution: text.default(""),
  verified: z.boolean().default(false),
  solutionVerified: z.boolean().default(false),
  question_number: z.coerce.number().int().positive(),
  qid: text.min(1),
  question_value: content,
  options: z.record(z.string().regex(/^[A-Za-z0-9]{1,8}$/), choice).nullish(),
  multiple: z.boolean().default(false),
  practice_answer: answer.nullish(),
  correct: z.number().positive().max(100).default(4),
  wrong: z.number().max(0).min(-100).default(-1),
});
export type Item = z.infer<typeof record>;
export function fingerprint(q: Item) {
  const norm = (s: string) => s.normalize("NFC").replace(/\s+/g, " ").trim();
  const key = (c: z.infer<typeof choice>) =>
    typeof c === "string"
      ? norm(c)
      : JSON.stringify([
          norm(c.text || ""),
          c.img_url,
          Object.values(c.figures || {}),
        ]);
  return hash(
    JSON.stringify([
      key(q.question_value),
      Object.values(q.options || {})
        .map(key)
        .sort(),
    ]),
  );
}
export function issues(q: Item) {
  const missing = [
    "subject",
    "chapter",
    "topic",
    "difficulty",
    "rights",
    "verified",
    "practice_answer",
  ].filter((k) => !q[k as keyof Item]);
  const opts = Object.keys(q.options || {});
  if (opts.length === 1) missing.push("options");
  if (q.solution && !q.solutionVerified) missing.push("solution review");
  for (const c of [q.question_value, ...Object.values(q.options || {})]) {
    if (typeof c === "string") {
      if (!c) missing.push("empty option");
      continue;
    }
    if (!c.text && !c.img_url) missing.push("empty content");
    for (const m of Array.from(
      (c.text || "").matchAll(/\[(P?FIG_[A-Z0-9]+)\]/g),
    ))
      if (!c.figures?.[m[1]]) missing.push("missing figure");
    for (const src of [c.img_url, ...Object.values(c.figures || {})])
      if (
        src !== null &&
        !/^\/api\/bank\?asset=[a-f0-9]{64}$/.test(src) &&
        !/^\/jee-advanced\/[\w/-]+\.png$/.test(src)
      )
        missing.push("external or invalid asset");
  }
  const a = q.practice_answer;
  for (const v of a?.kind === "any_of" ? a.value : [a]) {
    if (!v || v.kind === "bonus") continue;
    if (v.kind === "option") {
      if (
        v.value.some((k) => !opts.includes(k)) ||
        (!q.multiple && v.value.length > 1) ||
        new Set(v.value).size !== v.value.length
      )
        missing.push("invalid options");
    } else if (opts.length) missing.push("expected option key");
  }
  return Array.from(new Set(missing));
}
export function decode(raw: string, csv = false): Item[] {
  const rows = csv
    ? (
        parse(raw, {
          bom: true,
          columns: true,
          skip_empty_lines: true,
        }) as Record<string, string>[]
      ).map((row: Record<string, string>) => {
        for (const k of [
          "question_value",
          "options",
          "practice_answer",
          "multiple",
          "correct",
          "wrong",
        ])
          if (row[k]) row[k] = JSON.parse(row[k]);
          else delete row[k];
        return row;
      })
    : JSON.parse(raw);
  if (!Array.isArray(rows) || !rows.length || rows.length > 25000)
    throw Error("Expected 1–25000 rows");
  return rows.map((r, i) => {
    const a = record.safeParse({
      ...r,
      verified: false,
      solutionVerified: false,
    });
    if (!a.success)
      throw Error(
        "Row " +
          (i + 1) +
          " • " +
          a.error.issues[0].path.join(".") +
          " • " +
          a.error.issues[0].message,
      );
    return a.data;
  });
}
