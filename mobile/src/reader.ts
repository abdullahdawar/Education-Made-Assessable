import { batch, studyScope } from "./founder.ts";
import {
  checkAnimalOrder,
  checkReaderRound,
  checkPlainWithoutExplanation,
  type ReaderRound as Round,
} from "./rounds.ts";
import { ensure, hash, type Locale } from "./vault.ts";
import type { ProgramGrid } from "./programGrid.ts";
type Local = Partial<Record<Locale, string>>;
export type Exercise = { id: string; prompt: Local; grid: ProgramGrid };
export type Book = {
  mode: "reader";
  course: string;
  title: string;
  revision: number;
  units: {
    id: string;
    label: Local;
    pages: { id: string; label: Local; body: Local; hashes: Local }[];
    programs: Exercise[];
    practice?: (Round & {
      resourceId?: string;
      activity?: string;
      source?: string;
    })[];
    study?: import("./study.ts").Study;
  }[];
};
export function language(values: Local, preferred: Locale): Locale {
  return values[preferred]
    ? preferred
    : values.en
      ? "en"
      : values.ur
        ? "ur"
        : "ps";
}
export function translate(values: Local, preferred: Locale) {
  return values[language(values, preferred)];
}
function local(obj: Local) {
  ensure(
    Object.keys(obj).length &&
      Object.entries(obj).every(
        ([k, v]) =>
          ["en", "ps", "ur"].includes(k) && typeof v === "string" && v.trim(),
      ),
  );
}
function ids(rows: { id: string }[]) {
  ensure(
    new Set(rows.map((row) => row.id)).size === rows.length &&
      rows.every(
        (row) =>
          typeof row.id === "string" && row.id.length && row.id.length <= 120,
      ),
  );
}
export function bounds(g: ProgramGrid) {
  const square = (n: number) =>
    Number.isInteger(n) && n >= 0 && n < g.columns * g.rows;
  const cap = (n: number) => Number.isInteger(n) && n >= 1 && n <= 16;
  ensure(
    cap(g.columns) &&
      cap(g.rows) &&
      cap(g.maxBlocks) &&
      square(g.start) &&
      square(g.goal) &&
      (g.blocked ?? []).every(square) &&
      cap(g.commands.length) &&
      g.commands.every(
        (c) =>
          cap(c.repeat) &&
          ["left", "right", "up", "down"].includes(c.direction),
      ),
  );
}
export async function checkBook(book: Book, scope?: string) {
  ensure(
    book.mode === "reader" &&
      book.units.length &&
      typeof book.title === "string",
  );
  ids(book.units);
  for (const u of book.units) {
    local(u.label);
    ids(u.pages);
    ids(u.programs);
    if (u.practice) {
      ensure(u.practice.length <= 7);
      ids(u.practice);
      for (const round of u.practice) {
        ensure(!round.grid);
        local(round.prompt);
        const ordered =
          (scope === studyScope ||
            (!batch && scope === "public-practice-media-v6")) &&
          book.course === "g2-science" &&
          u.id === "animal-features" &&
          round.id === "round-5";
        if (ordered) {
          ensure(
            u.practice.length === 7 &&
              u.practice.every((row, i) => row.id === "round-" + (i + 1)) &&
              u.study?.illustration.id === "review-illustration" &&
              round.resourceId === u.study.illustration.id,
          );
        }
        for (const lang of Object.keys(u.practice[0].prompt) as Locale[]) {
          if (ordered) checkAnimalOrder(round, lang);
          else if (
            batch &&
            scope === studyScope &&
            book.course !== "g2-science" &&
            !("resourceId" in round) &&
            !("explain" in round)
          ) {
            checkPlainWithoutExplanation(round, lang);
          } else checkReaderRound(round, lang, book.course, u.id);
        }
      }
    }
    ensure(u.pages.length || (batch && book.course === "g1-urdu" && !u.study));
    for (const p of u.pages) {
      local(p.body);
      local(p.label);
      for (const k of Object.keys(p.body) as Locale[])
        ensure(p.hashes[k] === (await hash(p.body[k]!)));
    }
    for (const r of u.programs) {
      local(r.prompt);
      bounds(r.grid);
    }
  }
}
