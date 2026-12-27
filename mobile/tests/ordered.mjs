import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { vault } from "../src/vault.ts";
import { importPractice } from "../src/localPractice.ts";
import { checkBook } from "../src/reader.ts";
import { checkReaderRound, checkRound, response } from "../src/rounds.ts";
import { signer } from "./practice-fixture.js";
import { orderedFixture } from "./study-fixture.js";

test("only signed local EMA5 Animal Features slot accepts the ordered five-tile case", async () => {
  const key = signer(),
    pass = "synthetic ordered example",
    v = await vault("ordered", pass, "practice");
  const make = (fn = () => {}) =>
    orderedFixture(
      key,
      { worksheets: 0, original: "unused", pages: [] },
      (b, a, f, m) => fn(b.units[0].practice[4], b.units[0], b, a, m),
    );
  const add = (item, bytes = item.bytes) =>
    importPractice(v, new Blob([bytes]), {
      pin: key.pin,
      manifests: [item.digest],
    });
  const good = make();
  const book = JSON.parse(Buffer.from(good.pack.course, "base64url")),
    r = book.units[0].practice[4];
  assert.throws(() => checkRound(r));
  assert.throws(() =>
    checkReaderRound(r, "en", "g2-science", "animal-features"),
  );
  await assert.rejects(checkBook(book));
  for (const scope of [
    "public-practice-v1",
    "public-practice-media-v2",
    "public-practice-media-v3",
    "public-practice-media-v4",
  ])
    await assert.rejects(checkBook(book, scope));
  for (const change of [
    (r) => r.tiles.push({ en: "sixth" }),
    (r) => r.tiles.push({ en: "sixth" }, { en: "seventh" }),
    (r) => {
      r.take = 5;
      r.solution.push(2);
    },
    (r) => r.solution.pop(),
    (r) => (r.solution[0] = 5),
    (r) => (r.solution[0] = 1.5),
    (r) => (r.id = "other"),
    (r) => (r.resourceId = "unknown"),
    (_, u) => u.practice.reverse(),
    (_, u) => u.practice.pop(),
    (_, u, b, a, m) => {
      u.id = m.units[0].id = "another";
      a[0].unit = u.id;
      a[0].path = "pictures/another/review-illustration.rgbz";
    },
    (_, u, b, a, m) => (b.course = m.course = "g3-science"),
    (_, u, b, a, m) => (m.scope = "public-practice-media-v4"),
    (_, u, b, a, m) => m.units[0].forms.push({ id: "official" }),
    (_, u, b, a) => {
      u.study.illustration.id = a[0].resourceId = "different";
      a[0].path = "pictures/animal-features/different.rgbz";
      for (const row of u.practice) row.resourceId = "different";
    },
  ])
    await assert.rejects(add(make(change)));
  const damaged = Buffer.from(good.bytes);
  damaged[damaged.length - 1] ^= 1;
  await assert.rejects(add(good, damaged));
  assert.deepEqual(v.state.books, {});
  await add(good);
  const reopened = await vault("ordered", pass);
  const saved = reopened.state.books["g2-science"].data.units[0].practice[4];
  assert.deepEqual(saved, r);
  assert.notEqual(
    response(saved, [4, 3, 1, 0]),
    response(saved, saved.solution),
  );
  assert.equal(response(saved, [3, 4, 1, 0]), response(saved, saved.solution));
  assert.deepEqual(reopened.state.history, []);
});
