import { test } from "node:test";
import assert from "node:assert/strict";
import { privateWrittenSet } from "../src/privateWrittenSet.ts";

test("private written cohorts retain exact membership and specialist exclusions", () => {
  const courses = [];
  for (const [version, added] of [
    [
      "five",
      "g1-science g1-pakistan-studies g1-urdu g2-science g4-mathematics",
    ],
    ["eight", "g2-mathematics g3-mathematics g3-science"],
    ["ten", "g5-mathematics g6-mathematics"],
    [
      "seventeen",
      "g4-computer-science g4-pakistan-studies g4-science g5-computer-science g5-pakistan-studies g5-science g6-computer-science",
    ],
  ]) {
    courses.push(...added.split(" "));
    const selected = privateWrittenSet("private-" + version + "-v1");
    assert.deepEqual(selected, courses);
    assert.equal(new Set(selected).size, selected.length);
    for (const held of [
      "g1-mathematics",
      "g2-pakistan-studies",
      "g3-pakistan-studies",
      "g6-pakistan-studies",
      "g6-science",
    ])
      assert(!selected.includes(held));
    assert(!selected.some((c) => c.endsWith("-islamiyat")));
  }
  for (const unknown of [
    undefined,
    "",
    "production",
    "private-seventeen-v2",
    "private-seventeen-v1 ",
  ])
    assert.equal(privateWrittenSet(unknown), undefined);
});
