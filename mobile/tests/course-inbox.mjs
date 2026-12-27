import { test } from "node:test";
import assert from "node:assert/strict";
import { courseFile } from "../src/courseInbox.ts";
import { maxTransport } from "../src/courseRegistry.ts";
test("USB slices use validated canonical names, bounded offsets and exact native reads", async () => {
  const calls = [];
  const bridge = {
    async postMessage({ course, offset, count }) {
      calls.push([course, offset, count]);
      if (count === undefined) return maxTransport;
      return Buffer.alloc(count, offset % 251).toString("base64");
    },
  };
  for (const id of [
    "g3-islamiyat",
    "g2-computer-science",
    "g1-english/../db",
    "g1-english.ema",
  ])
    await assert.rejects(courseFile(bridge, id));
  assert.equal(calls.length, 0);
  const f = await courseFile(bridge, "g2-science");
  assert.equal(f.expectedCourse, "g2-science");
  assert.throws(() => f.slice(-1));
  assert.throws(() => f.slice(8, 9).slice(0, 2));
  await assert.rejects(f.arrayBuffer());
  const offset = maxTransport - 1048580;
  const data = new Uint8Array(
    await f
      .slice(offset - 8)
      .slice(8)
      .arrayBuffer(),
  );
  assert.equal(data.length, 1048580);
  assert.equal(data[0], offset % 251);
  assert.equal(data.at(-1), (offset + 1048576) % 251);
  assert.deepEqual(
    calls.slice(1).map((r) => r[2]),
    [1048576, 4],
  );
});
test("USB missing, oversized and truncated input fail closed", async () => {
  const source = (n) =>
    courseFile({ postMessage: async () => n }, "g6-science");
  assert.equal(await source(0), undefined);
  for (const size of [1, -1, NaN, 1.2, maxTransport + 1, "100"])
    await assert.rejects(source(size));
  for (const reply of ["AQ==", "????", "AQI="]) {
    const f = await courseFile(
      { postMessage: async ({ count }) => (count ? reply : 16) },
      "g1-science",
    );
    await assert.rejects(f.slice(0, 3).arrayBuffer());
  }
});
