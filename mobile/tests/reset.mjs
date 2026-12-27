import { test } from "node:test";
import assert from "node:assert/strict";
import { profileKeys, checkTargetBundle } from "../src/resetChecks.ts";
const device = "ema.founder.ios.v1",
  salt = "a".repeat(21) + "A",
  second = "b".repeat(21) + "g";
test("maintenance accepts only exact debug bundle and native launch", () => {
  const target = "org.ema.founder.test",
    launch = "12345678-1234-1234-1234-123456789ABC";
  checkTargetBundle(target, target, launch);
  for (const args of [
    [target, target + "2", launch],
    ["org.ema", "org.ema", launch],
    [target, target, ""],
    [undefined, undefined, launch],
  ])
    assert.throws(() => checkTargetBundle(...args));
});
test("select only salt-derived profile names and retain unrelated and commitment entries", () => {
  const remove = ["ema." + salt, "ema." + second],
    keep = [
      device,
      "ema.other",
      "ema." + "Z".repeat(21) + "A",
      "different-service",
    ].sort();
  const keys = [...remove, ...keep];
  assert.deepEqual(profileKeys([{ salt }, { salt: second }], keys), {
    remove,
    keep,
  });
  for (const rows of [
    [],
    [{ salt: null }],
    [{ salt: "founder.ios.v1" }],
    [{ salt: salt + "!" }],
    [{ salt }, { salt }],
    [{ salt: "a".repeat(22) }],
  ])
    assert.throws(() => profileKeys(rows, keys));
  assert.throws(() => profileKeys([{ salt }], keep));
  assert.throws(() => profileKeys([{ salt }], remove));
});
