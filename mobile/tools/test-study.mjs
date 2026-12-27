import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { resolve } from "node:path";
import { signer } from "../tests/practice-fixture.js";
import { studyFixture } from "../tests/study-fixture.js";
const input = resolve(process.argv[2]),
  output = mkdtempSync(input + "/run-");
const get = (f) => readFileSync(resolve(input, f)),
  key = signer();
const settings = {
  original: get("original.pdf"),
  pages: [1, 2, 3].map((n) => get(n + ".gray")),
};
const full = studyFixture(key, { ...settings, units: 10, worksheets: 7 });
const small = studyFixture(key, { ...settings, worksheets: 2 });
console.log(output);
writeFileSync(output + "/full.ema", full.bytes);
writeFileSync(output + "/small.ema", small.bytes);
const env = {
  ...process.env,
  VITE_EMA_PRACTICE_PIN: key.pin,
  VITE_EMA_PRACTICE_MANIFESTS: [full.digest, small.digest].join(","),
  EMA_QA_STUDY: output + "/full.ema",
};
const run = (cmd, ...args) =>
  execFileSync(cmd, args, { stdio: "inherit", env });
run("npm", "run", "build");
run(
  "node_modules/.bin/playwright",
  "test",
  "tests/study.spec.js",
  "--workers=1",
);
