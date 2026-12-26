import { previewFixture } from "../tests/preview-fixture.js";
import { mediaFixture } from "../tests/media-fixture.js";
import { readFileSync } from "node:fs";
// Run from an isolated mobile checkout. Creates ephemeral public test inputs only.
import { signer } from "../tests/practice-fixture.js";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const root = resolve("../output/local");
mkdirSync(root, { recursive: true });
const path = mkdtempSync(root + "/practice-");
const key = signer(),
  items = [key.make(), key.make(2)];
const dir = process.env.EMA_QA_PREVIEW;
const mediaPath = dir || process.env.EMA_QA_WAV;
if (mediaPath) {
  const get = (name) => readFileSync(resolve(dir, name));
  const media = dir
    ? previewFixture(
        key,
        get("original.pdf"),
        [get("1.gray"), get("2.gray")],
        get("spoken.mp3"),
      )
    : mediaFixture(key, readFileSync(mediaPath));
  items.push(media);
  writeFileSync(path + "/garden.ema", media.bytes);
  console.log(path);
}
const env = {
  ...(mediaPath ? { EMA_QA_MEDIA: path + "/garden.ema" } : {}),
  ...process.env,
  VITE_EMA_PRACTICE_PIN: key.pin,
  VITE_EMA_PRACTICE_MANIFESTS: items.map((i) => i.digest).join(","),
  EMA_PRACTICE_FIXTURE: path + "/synthetic.json",
};
writeFileSync(
  env.EMA_PRACTICE_FIXTURE,
  JSON.stringify(items.map((i) => i.pack)),
  { mode: 0o600 },
);
const run = (cmd, ...args) =>
  execFileSync(cmd, args, { stdio: "inherit", env });
run("npm", "run", "build");
run(
  "node_modules/.bin/playwright",
  "test",
  "tests/practice.spec.js",
  "tests/offline.spec.js",
  "--workers=1",
);
