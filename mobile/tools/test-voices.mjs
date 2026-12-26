import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { signer } from "../tests/practice-fixture.js";
import { voiceFixture } from "../tests/voice-fixture.js";
const dir = resolve(process.argv[2]),
  out = mkdtempSync(resolve("../output/local/voices-"));
const key = signer(),
  tracks = ["one.mp3", "two.mp3"].map((f) => readFileSync(resolve(dir, f)));
const make = (fn) => voiceFixture(key, tracks, fn);
const good = make();
const cases = [
  good,
  make((m) => delete m.files[1].voiceId),
  make((m) => (m.files[1].voiceId = "unknown")),
  make((m) => (m.files[1].locale = "ps")),
  make((m) => (m.files[1].rightsExpiry = 1)),
  make((m) => (m.files[1].path = "speech/seeds/read/en/qa-two.mp3")),
  make((m) => {
    m.files[1].path = m.files[2].path;
    m.files[1].voiceId = m.files[2].voiceId;
  }),
  make((m) => (m.files[1].path = "speech/seeds/read/en.mp3")),
  voiceFixture(key, [tracks[0], tracks[0]]),
  make((m) => (m.scope = "public-practice-media-v3")),
];
const broken = Buffer.from(good.bytes);
broken[broken.length - 1] ^= 1;
const wrong = Buffer.from(good.bytes);
wrong[3] = 51;
const inputs = [...cases.map((i) => i.bytes), broken, wrong].map((bytes, i) => {
  const path = resolve(out, i + ".ema");
  writeFileSync(path, bytes);
  return path;
});
const env = {
  ...process.env,
  VITE_EMA_PRACTICE_PIN: key.pin,
  VITE_EMA_PRACTICE_MANIFESTS: cases.map((i) => i.digest).join(","),
  EMA_QA_VOICES: JSON.stringify(inputs),
};
const run = (cmd, ...args) =>
  execFileSync(cmd, args, { stdio: "inherit", env });
run("npm", "run", "build", "--", "--mode", "voice-qa");
run(
  "node_modules/.bin/playwright",
  "test",
  "tests/voices.spec.js",
  "--workers=1",
);
