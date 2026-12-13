import { createHash } from "node:crypto";
import {
  closeSync, constants, copyFileSync, existsSync, mkdirSync, openSync,
  readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const publicDir = join(root, "public");
const papersDir = join(publicDir, "sqp");
const catalogPath = join(root, "lib", "importedPapers.json");
const validSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const validImage = /^\/(?!\/)(?:[a-z0-9_-]+\/)*[a-z0-9._-]+\.(?:png|jpe?g|webp|gif)$/i;
const subjects = new Set(["Physics", "Chemistry", "Mathematics"]);
const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));

function requireValue(valid, message) {
  if (!valid) throw new Error(message);
}

function nonempty(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function answerValid(answer, optionKeys, multiple) {
  if (!answer || Array.isArray(answer)) return false;
  switch (answer.kind) {
    case "number": return optionKeys.length === 0 && Number.isFinite(answer.value);
    case "range": return optionKeys.length === 0 && Number.isFinite(answer.min) &&
      Number.isFinite(answer.max) && answer.min <= answer.max;
    case "option": return Array.isArray(answer.value) && answer.value.length > 0 &&
      (multiple || answer.value.length === 1) && new Set(answer.value).size === answer.value.length &&
      answer.value.every((key) => optionKeys.includes(key));
    case "any_of": return Array.isArray(answer.value) && answer.value.length > 0 &&
      answer.value.every((option) => option?.kind !== "bonus" && answerValid(option, optionKeys, multiple));
    case "bonus": return answer.note === undefined || nonempty(answer.note);
    default: return false;
  }
}

function validLegacyAnswer(question, keyCount) {
  const answer = question.correct_answer;
  return Number.isFinite(answer) && (keyCount === 0 || (Number.isInteger(answer) && answer >= 0 && answer < keyCount));
}

function paperFingerprint(questions) {
  const clean = (text) => (text ?? "").replace(/\s+/g, " ").trim().toLowerCase();
  const material = (content) => typeof content === "string" ? clean(content) : [
    clean(content?.text), content?.img_url ?? "", Object.values(content?.figures ?? {}).sort(),
  ];
  const questionsInOrder = questions.map((question) => JSON.stringify([
    material(question.question_value),
    Object.values(question.options ?? {}).map(material).map((value) => JSON.stringify(value)).sort(),
  ])).sort();
  return createHash("sha256").update(JSON.stringify(questionsInOrder)).digest("hex");
}

function makeImport(packDir, dryRun) {
  const batch = readJson(join(packDir, "papers.json"));
  requireValue(Array.isArray(batch) && batch.length, "papers.json must list at least one paper.");
  const catalog = readJson(catalogPath);
  const alreadyCataloged = new Set(catalog.map(({ slug }) => slug));
  const copy = new Map();
  const oldFingerprints = new Map();
  for (const name of readdirSync(papersDir)) {
    if (!name.endsWith(".json")) continue;
    const previous = readJson(join(papersDir, name));
    if (Array.isArray(previous) && previous.length) oldFingerprints.set(paperFingerprint(previous), name);
  }

  function checkContent(content, label) {
    if (typeof content === "string") {
      requireValue(nonempty(content), `${label} is empty.`);
      return;
    }
    requireValue(content && !Array.isArray(content), `${label} must contain question text or a local image.`);
    requireValue(content.text == null || typeof content.text === "string", `${label} text must be a string.`);
    requireValue(content.figures === undefined || (content.figures && typeof content.figures === "object" &&
      !Array.isArray(content.figures)), `${label} figures must be an object.`);
    const figures = Object.values(content.figures ?? {});
    const images = content.img_url == null ? figures : [content.img_url, ...figures];
    requireValue(nonempty(content.text) || images.length, `${label} is empty.`);
    for (const path of images) {
      requireValue(typeof path === "string" && validImage.test(path), `${label} must use a local image path.`);
      const dest = join(publicDir, path.slice(1));
      if (existsSync(dest)) {
        requireValue(statSync(dest).isFile(), `${label} image path points to a directory.`);
        continue;
      }
      const src = join(packDir, "public", path.slice(1));
      requireValue(existsSync(src) && statSync(src).isFile(), `${label} is missing image ${path}.`);
      copy.set(dest, src);
    }
  }

  const papers = batch.map((paper) => {
    const { slug, exam, year, label, mode, count, edition, source } = paper ?? {};
    requireValue(typeof slug === "string" && validSlug.test(slug), "Each paper needs a kebab-case slug.");
    const target = join(papersDir, `${slug}.json`);
    requireValue(!existsSync(target) && !alreadyCataloged.has(slug), `${slug} already exists or appears twice.`);
    alreadyCataloged.add(slug);
    requireValue(nonempty(exam) && Number.isInteger(year) && nonempty(label) && nonempty(source),
      `${slug} needs an exam, year, label and source.`);
    requireValue(["full", "partial", "practice-set"].includes(edition), `${slug} needs a valid edition.`);
    requireValue(mode === "practice" || (mode === "mock" && exam === "JEE Main"),
      `${slug} must use practice mode, or JEE Main mock mode.`);
    const src = join(packDir, `${slug}.json`);
    const questions = readJson(src);
    requireValue(Number.isInteger(count) && count > 0 && Array.isArray(questions) && questions.length === count,
      `${slug} question count does not match its manifest.`);
    const numbers = new Set();
    const ids = new Set();
    for (const question of questions) {
      const number = question?.question_number;
      const prefix = `${slug}, question ${number}`;
      requireValue(Number.isInteger(number) && number > 0 && !numbers.has(number) &&
        nonempty(question.qid) && !ids.has(question.qid), `${prefix} needs a unique number and ID.`);
      numbers.add(number);
      ids.add(question.qid);
      const options = question.options ?? {};
      requireValue(typeof options === "object" && !Array.isArray(options) && typeof question.question_value === "object",
        `${prefix} must use the question bank format.`);
      requireValue(question.multiple === undefined || typeof question.multiple === "boolean", `${prefix} has an invalid multiple-choice flag.`);
      if (question.subject !== undefined) requireValue(subjects.has(question.subject), `${prefix} has an invalid CBT subject.`);
      checkContent(question.question_value, prefix);
      const optionKeys = Object.keys(options);
      requireValue(optionKeys.length !== 1 && optionKeys.every((key) => /^[A-Za-z0-9]$/.test(key)),
        `${prefix} has invalid option labels.`);
      optionKeys.forEach((key) => checkContent(options[key], `${prefix} option ${key}`));
      if (mode === "mock") {
        requireValue(subjects.has(question.subject) && !question.multiple && !question.practice_answer &&
          validLegacyAnswer(question, optionKeys.length), `${prefix} needs a CBT subject and a single valid key.`);
      } else {
        requireValue(question.practice_answer ? answerValid(question.practice_answer, optionKeys, question.multiple) :
          validLegacyAnswer(question, optionKeys.length), `${prefix} has an invalid answer key.`);
      }
    }
    const signature = paperFingerprint(questions);
    requireValue(!oldFingerprints.has(signature), `${slug} has the same questions as ${oldFingerprints.get(signature)}.`);
    oldFingerprints.set(signature, slug);
    copy.set(target, src);
    return { slug, exam, year, label, mode, count, edition, source };
  });

  if (dryRun) {
    console.log(`Validated ${papers.length} new papers. No files written.`);
    return;
  }
  const created = [];
  const tempCatalog = `${catalogPath}.${process.pid}.tmp`;
  try {
    for (const [dest, src] of copy) {
      mkdirSync(dirname(dest), { recursive: true });
      copyFileSync(src, dest, constants.COPYFILE_EXCL);
      created.push(dest);
    }
    writeFileSync(tempCatalog, JSON.stringify([...catalog, ...papers], null, 2) + "\n", { flag: "wx" });
    renameSync(tempCatalog, catalogPath);
  } catch (error) {
    for (const file of created.reverse()) rmSync(file, { force: true });
    throw error;
  } finally {
    rmSync(tempCatalog, { force: true });
  }
  console.log(`Imported ${papers.length} papers with ${papers.reduce((total, paper) => total + paper.count, 0)} questions.`);
}

const args = process.argv.slice(2);
const dryRun = args.includes("--check");
const packs = args.filter((arg) => arg !== "--check");
if (packs.length !== 1) {
  console.error("Usage: node scripts/import-papers.mjs <pack-folder> [--check]");
  process.exitCode = 1;
} else {
  const lock = `${catalogPath}.lock`;
  let descriptor;
  try {
    descriptor = openSync(lock, "wx");
    makeImport(resolve(packs[0]), dryRun);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    if (descriptor !== undefined) {
      closeSync(descriptor);
      rmSync(lock);
    }
  }
}
