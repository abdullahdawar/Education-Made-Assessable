import "fake-indexeddb/auto";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { submit } from "../src/sync.ts";
import { vault } from "../src/vault.ts";
import { openDB } from "idb";
import assert from "node:assert/strict";
const pass = "synthetic benchmark only";
const alias = "bench";
const v = await vault(alias, pass, async () => ({ learnerId: "fixture" }));
const event = (i) => ({
  event: {
    id: crypto.randomUUID(),
    course: "g1-mathematics",
    unit: "maths-3",
    form: i % 2 ? "a" : "b",
    revision: 1,
    version: 1,
    choice: "1.2",
  },
  score: 1,
  status: "pending",
});
const reference = process.env.EMA_BENCH_REFERENCE;
const load = (dir, name) => readFileSync(resolve(dir, name));
function append(d, i) {
  if (!reference) return d.history.push(event(i));
  const data = d.courses["g1-mathematics"][0].data;
  const index = Math.floor(i / 2) % data.units.length;
  const f = data.units[index].forms[i % 2];
  submit(
    d,
    data,
    index,
    f.id,
    i % 5 === 0 ? f.choices.find((c) => c !== f.correct) : f.correct,
  );
}
await v.edit((d) => {
  if (reference) {
    const data = JSON.parse(load(reference, "course.json"));
    const files = Object.fromEntries(
      readdirSync(reference)
        .filter((name) => /\.(pdf|svg|json)$/.test(name))
        .map((name) => [name, load(reference, name).toString("base64url")]),
    );
    d.courses[data.course] = [{ data, files, digest: "fixture" }];
    for (const id of [
      "g1-english",
      "g2-urdu",
      "g3-mathematics",
      "g4-computer-science",
    ]) {
      const raw = load("../output/local/int/candidates", id + ".json");
      d.books[id] = {
        data: JSON.parse(raw),
        files: { "course.json": raw.toString("base64url") },
        digest: "fixture",
      };
    }
    for (let i = 0; i < 3600; i++) append(d, i);
    return;
  }
  d.history = Array.from({ length: 3600 }, (_, i) => event(i));
  for (let n = 1; n <= 5; n++)
    d.courses["g" + n + "-mathematics"] = [
      {
        data: { revision: 1, units: [] },
        digest: "fixture",
        files: { "asset.txt": "x".repeat(1024 * 1024) },
      },
    ];
});
const times = [];
for (let i = 0; i < 20; i++) {
  const t = performance.now();
  await v.edit((d) => {
    append(d, i + 3600);
  });
  times.push(performance.now() - t);
}
times.sort((a, b) => a - b);
const rows = await (await openDB("ema-integrated")).getAll("profiles");
const reopened = await vault(alias, pass);
assert.equal(reopened.state.history.length, 3620);
assert.equal(
  Object.keys(reopened.state.courses).length +
    Object.keys(reopened.state.books).length,
  5,
);
console.log({
  median: times[9],
  p95: times[18],
  peakRSSKiB: process.resourceUsage().maxRSS,
  heap: process.memoryUsage().heapUsed,
  bytes: JSON.stringify(rows).length,
  rows: rows.length,
});
