import { test } from "node:test";
import assert from "node:assert/strict";
import { writtenRevision, writtenShape } from "../src/written.ts";
test("written Grade 4 revision stays private and requires complete locale and page bindings", () => {
  const assets = [],
    book = { course: "g4-mathematics", revision: 2, units: [] };
  assert.equal(writtenRevision(book), false);
  for (let i = 0; i < 10; i++) {
    const unit = "unit-" + i;
    book.units.push({
      id: unit,
      label: { ur: "متن" },
      pages: Array.from({ length: i === 7 ? 4 : 3 }, () => ({
        body: { en: "test", ps: "متن", ur: "متن" },
        label: { ur: "متن" },
      })),
    });
    const count = i === 7 ? 7 : 6;
    for (let j = 0; j < count; j++)
      assets.push({ unit, locale: "ur", binding: "unit", count });
    for (let j = 1; j <= 7; j++)
      assets.push({
        unit,
        locale: "ur",
        binding: "worksheet",
        resourceId: "review-homework-" + j,
        page: "",
        count: 1,
      });
  }
  assets.push(...Array.from({ length: 272 }, () => ({ locale: "en" })));
  writtenShape(book, assets);
  for (const edit of [
    (b, a) => a.pop(),
    (b, a) => (a[0].binding = "lesson"),
    (b, a) => (a[0].locale = "ps"),
    (b, a) => (a[6].resourceId = "review-homework-2"),
    (b, a) => (a[7].unit = "unit-1"),
    (b) => delete b.units[0].pages[0].body.ps,
    (b) => (b.units[0].practice = [{}]),
  ]) {
    const pair = structuredClone([book, assets]);
    edit(...pair);
    assert.throws(() => writtenShape(...pair));
  }
});
