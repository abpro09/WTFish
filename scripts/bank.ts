import { readFileSync } from "node:fs";
import { inventory } from "./inventory";
import { stage, query } from "../lib/bank/store";
import { issues, fingerprint } from "../lib/bank/model";
async function run() {
  const items = inventory();
  console.log({
    rows: items.length,
    ids: new Set(items.map((i) => i.id)).size,
    distinctFingerprints: new Set(items.map(fingerprint)).size,
    external: items.filter((i) => issues(i).some((k) => k.includes("asset")))
      .length,
    missingKey: items.filter((i) => !i.practice_answer).length,
  });
  if (process.argv.includes("--init"))
    await query(readFileSync("scripts/bank.sql", "utf8"));
  if (process.argv.includes("--stage"))
    console.log(await stage(query, items, true));
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
