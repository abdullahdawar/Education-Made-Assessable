import "fake-indexeddb/auto";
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
await v.edit((d) => {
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
    d.history.push(event(i));
  });
  times.push(performance.now() - t);
}
times.sort((a, b) => a - b);
const rows = await (await openDB("ema-integrated")).getAll("profiles");
const reopened = await vault(alias, pass);
assert.equal(reopened.state.history.length, 3620);
assert.equal(Object.keys(reopened.state.courses).length, 5);
console.log({
  median: times[9],
  p95: times[18],
  heap: process.memoryUsage().heapUsed,
  bytes: JSON.stringify(rows).length,
  rows: rows.length,
});
