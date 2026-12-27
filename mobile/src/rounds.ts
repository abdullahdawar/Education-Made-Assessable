import { ensure, type Locale } from "./vault.ts";
type Text = Partial<Record<Locale, string>>;
export type ReaderRound = {
  id: string;
  prompt: Text;
  tiles: Text[];
  take: number;
  solution: number[];
  hint: Text;
  explain?: Text;
  grid?: { start: number; goal: number; blocked: number; moves: string[] };
};
export type Round = ReaderRound & { explain: Text };
export function position(g: NonNullable<Round["grid"]>, picked: number[]) {
  let cell = g.start;
  for (const i of picked) {
    const direction = g.moves[i];
    const x =
      (cell % 2) + Number(direction === "right") - Number(direction === "left");
    const y =
      Math.floor(cell / 2) +
      Number(direction === "down") -
      Number(direction === "up");
    if (x >= 0 && x < 2 && y >= 0 && y < 2 && y * 2 + x !== g.blocked)
      cell = y * 2 + x;
  }
  return cell;
}
export function response(r: ReaderRound, picks: number[]) {
  ensure(
    picks.length === r.take &&
      picks.every((i) => Number.isInteger(i) && i >= 0 && i < r.tiles.length),
  );
  return picks.join(".");
}
export function checkRound(r: Round, required: Locale = "en") {
  checkTiles(r, required);
  ensure(r.tiles.length ** r.take <= 256);
}

// Local reader tiles compare one sequence directly. Never enumerate or submit it.
export function checkReaderRound(
  r: ReaderRound,
  required: Locale,
  course?: string,
  unit?: string,
) {
  ensure(!r.grid);
  if (r.take === 5) {
    const six = unit === "urdu2-joining" && r.id === "round-5";
    const seven =
      (unit === "urdu2-joining" && r.id === "round-7") ||
      (unit === "urdu2-punctuation" && r.id === "round-5");
    ensure(course === "g2-urdu" && required === "ur" && (six || seven));
    ensure(r.tiles.length === (six ? 6 : 7));
    checkTiles(r, required, 5, 7);
    return;
  }
  checkTiles(r, required);
  ensure(
    r.tiles.length ** r.take <= 256 || (r.tiles.length === 6 && r.take === 4),
  );
}

// EMA5 alone can call this after establishing the exact signed study slot.
// This compares four indices in Tiles and never builds a graded choice set.
export function checkAnimalOrder(r: ReaderRound, lang: Locale) {
  ensure(
    !r.grid &&
      (lang === "en" || lang === "ps") &&
      r.id === "round-5" &&
      r.take === 4 &&
      r.tiles.length === 5,
  );
  checkTiles(r, lang);
}

// Called only from the device-bound batch reader. Never used by checkRound.
export function checkPlainWithoutExplanation(r: ReaderRound, lang: Locale) {
  ensure(!r.grid && !("explain" in r) && !("resourceId" in r));
  checkTiles(r, lang, 4, 6, true);
  ensure(
    r.tiles.length ** r.take <= 256 || (r.tiles.length === 6 && r.take === 4),
  );
}
function checkTiles(
  r: ReaderRound,
  required: Locale,
  maxPicks = 4,
  maxTiles = 6,
  plain = false,
) {
  ensure(
    /^[a-z0-9_-]{1,80}$/.test(r.id) &&
      Number.isInteger(r.take) &&
      r.take >= 1 &&
      r.take <= maxPicks &&
      r.tiles.length >= 2 &&
      r.tiles.length <= maxTiles,
  );
  for (const field of [
    r.prompt,
    ...(plain ? [] : [r.explain]),
    r.hint,
    ...r.tiles,
  ]) {
    ensure(
      field &&
        field[required] &&
        Object.entries(field).every(
          ([k, s]) =>
            ["en", "ps", "ur"].includes(k) &&
            typeof s === "string" &&
            s.trim() &&
            s.length < 4096,
        ),
    );
  }
  response(r, r.solution);
  const g = r.grid;
  if (g) {
    const cells = [g.start, g.goal, g.blocked];
    ensure(
      new Set(cells).size === 3 &&
        cells.every((n) => Number.isInteger(n) && n >= 0 && n < 4) &&
        g.moves.length === r.tiles.length &&
        g.moves.every((m) => ["up", "down", "right", "left"].includes(m)) &&
        position(g, r.solution) === g.goal,
    );
  }
}
export function checkForm(r: Round, choices: string[], correct: string) {
  ensure(
    choices.length === r.tiles.length ** r.take &&
      new Set(choices).size === choices.length &&
      correct === response(r, r.solution),
  );
  for (const value of choices)
    ensure(response(r, value.split(".").map(Number)) === value);
}
