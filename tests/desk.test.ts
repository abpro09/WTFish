import assert from "node:assert/strict";
import {
  destinations,
  papers,
  topics,
  total,
  readDesk,
  summary,
  link,
} from "../lib/pyqDesk";
assert.equal(new Set(destinations.map((x) => x.path)).size, 286);
assert.equal(total(papers), 14436);
assert.equal(total(topics), 14436);
assert.equal(total(papers.filter((x) => +x.group >= 2013)), 13903);
assert.equal(papers.length, 193);
assert.equal(
  link(papers[0].path),
  "https://pyqbox.com/jee/main/paper/jee-main-2026-02-april-shift-1/",
);
assert.equal(link("custom"), "https://pyqbox.com/jee/custom-mock/");
assert(
  destinations.every((r) =>
    /^https:\/\/pyqbox\.com\/jee\/main\/[a-z0-9/-]+\/$/.test(link(r.path)),
  ),
);
const d = {
  pins: [papers[1].path],
  last: topics[0].path,
  log: [
    {
      name: "temporary",
      path: "custom",
      at: 10,
      correct: 3,
      wrong: 1,
      skipped: 2,
    },
  ],
};
assert.deepEqual(readDesk(JSON.stringify(d)), d);
assert.deepEqual(summary(d.log), { accuracy: "75%", tried: 4 });
assert.throws(() => readDesk('{"log":[null],"pins":[]}'));
console.log(
  "Collection totals, destinations, save/restore and accuracy passed",
);
