import type { Book } from "./reader.ts";
import type { Asset } from "./practiceMedia.ts";
import { ensure } from "./vault.ts";
export const writtenBuild =
  import.meta.env?.MODE === "founder-batch" &&
  import.meta.env.VITE_FOUNDER_WRITTEN === "g4-mathematics-v2";
export const writtenRevision = (book: Pick<Book, "course" | "revision">) =>
  writtenBuild && book.course === "g4-mathematics" && book.revision === 2;
export function writtenShape(book: Book, assets: Asset[]) {
  ensure(
    book.units.length === 10 &&
      assets.length === 403 &&
      book.units.flatMap((u) => u.pages).length === 31,
  );
  for (const [i, u] of book.units.entries()) {
    ensure(
      !u.practice &&
        u.label.ur?.trim() &&
        u.pages.every(
          (p) =>
            Object.keys(p.body).sort().join(" ") === "en ps ur" &&
            p.label.ur?.trim(),
        ),
    );
    const ur = assets.filter((a) => a.unit === u.id && a.locale === "ur");
    const notes = i === 7 ? 7 : 6;
    ensure(
      ur.length === notes + 7 &&
        ur.filter((a) => a.binding === "unit" && a.count === notes).length ===
          notes,
    );
    for (let j = 1; j <= 7; j++)
      ensure(
        ur.some(
          (a) =>
            a.binding === "worksheet" &&
            a.resourceId === "review-homework-" + j &&
            a.page === "" &&
            a.count === 1,
        ),
      );
  }
}
