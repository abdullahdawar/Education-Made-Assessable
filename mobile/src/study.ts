import { writtenRevision, writtenShape } from "./written.ts";
import { holes } from "./batch.ts";
import { reviewable } from "./courseRegistry.ts";
import { batch, clearance } from "./founder.ts";
import type { Book } from "./reader.ts";
import type { Asset } from "./practiceMedia.ts";
import { gray } from "./preview.ts";
import { ensure, type Locale } from "./vault.ts";

export const rgb = "application/vnd.ema.rgb-gzip";
export type Study = {
  illustration: {
    id: string;
    original: string;
    alt: Partial<Record<Locale, string>>;
  };
  worksheets: {
    id: string;
    locale: Locale;
    original: string;
    page: string;
    count: number;
  }[];
};
const slug = (s: unknown) =>
  typeof s === "string" && /^[a-z0-9_-]{1,80}$/.test(s);
const digest = (s: unknown) =>
  typeof s === "string" && /^[a-f0-9]{64}$/.test(s);
function keys(obj: object, names: string) {
  ensure(obj && Object.keys(obj).sort().join(" ") === names);
}
export function checkStudy(
  book: Book,
  assets: Asset[],
  source: string,
  public6 = false,
) {
  if (writtenRevision(book)) writtenShape(book, assets);
  const reading = batch && book.course !== "g2-science";
  ensure(
    public6
      ? !batch &&
          reviewable(book.course) &&
          book.course !== "g1-mathematics" &&
          book.units.length >= 1 &&
          book.units.length <= 13
      : reading
        ? reviewable(book.course) && book.units.length <= 13
        : book.course === "g2-science" && book.units.length <= 10,
  );
  const expected = new Set<string>();
  for (const u of book.units) {
    ensure(slug(u.id));
    if (public6)
      ensure(
        u.pages.length &&
          u.pages.every((p) => slug(p.id)) &&
          u.practice?.length &&
          u.practice.length <= 7,
      );
    if (reading && holes(book.course, u.id).length) {
      ensure(!u.study && !u.practice);
      continue;
    }
    ensure(u.study && (reading || u.practice?.length));
    keys(u.study, "illustration worksheets");
    const { illustration: pic, worksheets } = u.study;
    keys(pic, "alt id original");
    ensure(
      slug(pic.id) &&
        digest(pic.original) &&
        Array.isArray(worksheets) &&
        worksheets.length <= (writtenRevision(book) ? 21 : 14),
    );
    const langs = Object.keys(pic.alt).sort().join(" ");
    ensure(langs === "en" || langs === "en ps" || (reading && langs === "ur"));
    for (const alt of Object.values(pic.alt))
      ensure(typeof alt === "string" && alt.trim() && alt.length <= 512);
    for (const r of u.practice ?? []) {
      const fields = [r.prompt, ...r.tiles, r.hint];
      if (r.explain) fields.push(r.explain);
      if (reading) {
        ensure(slug(r.activity) && digest(r.source));
        const pictured = "resourceId" in r;
        ensure(pictured === "resourceId" in u.practice![0]);
        if (pictured)
          ensure(
            book.course === "g2-pakistan-studies" &&
              r.resourceId === pic.id &&
              r.explain,
          );
        const expected = book.course.endsWith("-english")
          ? "en"
          : book.course.endsWith("-urdu")
            ? "ur"
            : "en ps";
        ensure(
          u.pages.length &&
            u.pages.every(
              (p) => Object.keys(p.body).sort().join(" ") === expected,
            ),
        );
        for (const field of fields)
          ensure(Object.keys(field).sort().join(" ") === expected);
        if (pictured) ensure(langs === expected);
      } else {
        ensure(r.resourceId === pic.id && r.explain);
        for (const field of fields)
          ensure(Object.keys(field).sort().join(" ") === langs);
      }
    }
    expected.add("pictures/" + u.id + "/" + pic.id + ".rgbz");
    const seen = new Set<string>();
    for (const w of worksheets) {
      keys(w, "count id locale original page");
      ensure(
        (writtenRevision(book) && w.locale === "ur"
          ? /^review-homework-[1-7]$/
          : /^homework-[1-7]$/
        ).test(w.id) &&
          typeof w.id === "string" &&
          (w.locale === "en" ||
            w.locale === "ps" ||
            (reading && w.locale === "ur")) &&
          digest(w.original) &&
          Number.isInteger(w.count) &&
          w.count >= 1 &&
          w.count <= 5,
      );
      ensure(
        w.page === ""
          ? u.pages.every((p) => p.body[w.locale])
          : slug(w.page) &&
              u.pages.some((p) => p.id === w.page && p.body[w.locale]),
      );
      const prefix = ["worksheets", u.id, w.locale, w.id].join("/");
      ensure(!seen.has(prefix));
      seen.add(prefix);
      for (let n = 1; n <= w.count; n++)
        expected.add(prefix + "/" + n + ".grayz");
    }
  }
  for (const a of assets) {
    if (a.binding !== "activity" && a.binding !== "worksheet") continue;
    checkStudyFile(book, a, source);
    ensure(expected.delete(a.path));
  }
  ensure(!expected.size);
}
export function checkStudyFile(book: Book, a: Asset, source: string) {
  const u = book.units.find((u) => u.id === a.unit);
  ensure(
    u?.study &&
      a.clearance === clearance &&
      a.source === source &&
      digest(source) &&
      a.rightsExpiry > Date.now() / 1000 &&
      a.bytes <= 2097152,
  );
  if (a.binding === "activity") {
    keys(
      a,
      "binding bytes clearance mime original path resourceId rightsExpiry sha256 source unit",
    );
    const pic = u.study.illustration;
    ensure(
      a.mime === rgb &&
        a.resourceId === pic.id &&
        a.original === pic.original &&
        a.path === "pictures/" + u.id + "/" + pic.id + ".rgbz",
    );
  } else {
    keys(
      a,
      "binding bytes clearance count locale mime number original page path resourceId rightsExpiry sha256 source unit",
    );
    const w = u.study.worksheets.find(
      (w) => w.id === a.resourceId && w.locale === a.locale,
    );
    ensure(
      a.binding === "worksheet" &&
        a.mime === gray &&
        w &&
        a.page === w.page &&
        a.count === w.count &&
        a.original === w.original &&
        Number.isInteger(a.number) &&
        a.number! >= 1 &&
        a.number! <= w.count &&
        a.path ===
          ["worksheets", u.id, w.locale, w.id, a.number + ".grayz"].join("/"),
    );
  }
}
