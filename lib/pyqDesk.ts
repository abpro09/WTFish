import chapters from "./chapterLinks.json";
import sessions from "./paperLinks.json";
export const root = "https://pyqbox.com/jee/main/";
export const custom = "https://pyqbox.com/jee/custom-mock/";
export type Destination = {
  name: string;
  path: string;
  count: number;
  group: string;
};
export const papers: Destination[] = sessions.map(({ year, label, count }) => ({
  name:
    (year < 2013 ? "AIEEE " : "JEE Main ") +
    year +
    (label ? " · " + label : ""),
  path:
    "paper/jee-main-" +
    year +
    (label ? "-" + label.toLowerCase().replace(/ +/g, "-") : ""),
  count,
  group: String(year),
}));
export const topics: Destination[] = chapters.map((r) => ({
  ...r,
  group: (
    { maths: "Maths", physics: "Physics", chemistry: "Chemistry" } as Record<
      string,
      string
    >
  )[r.path.split("/")[0]],
}));
export const total = (rows: Destination[]) =>
  rows.reduce((s, r) => s + r.count, 0);
export const destinations = [...papers, ...topics];
export const findRow = (path: string) =>
  destinations.find((r) => r.path === path);
export function link(path: string) {
  return path === "custom" ? custom : findRow(path) ? root + path + "/" : root;
}
export type RecordLine = {
  path: string;
  name: string;
  at: number;
  correct: number;
  wrong: number;
  skipped: number;
};
export type Desk = { pins: string[]; last?: string; log: RecordLine[] };
export function readDesk(raw: string | null): Desk {
  if (!raw) return { pins: [], log: [] };
  const d = JSON.parse(raw);
  if (
    !Array.isArray(d?.pins) ||
    !Array.isArray(d.log) ||
    d.log.some(
      (r: RecordLine) =>
        !r ||
        typeof r.name !== "string" ||
        ![r.at, r.correct, r.wrong, r.skipped].every(
          (n) => Number.isSafeInteger(n) && n >= 0,
        ),
    )
  )
    throw Error("Invalid scores");
  return d;
}
export function summary(rows: RecordLine[]) {
  const correct = rows.reduce((s, r) => s + r.correct, 0);
  const tried = correct + rows.reduce((s, r) => s + r.wrong, 0);
  return {
    tried,
    accuracy: tried ? Math.round((100 * correct) / tried) + "%" : "—",
  };
}
