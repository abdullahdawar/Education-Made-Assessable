// Generate a single paired TEST-only app payload and file outside normal dist.
// Never supply a private signing key. The disposable package key stays in memory.
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { signer } from "../tests/practice-fixture.js";
import { orderedFixture } from "../tests/study-fixture.js";
process.umask(0o077);
const root = resolve("../output/local/ordered5");
mkdirSync(root, { recursive: true });
const dir = mkdtempSync(root + "/pair-");
const key = signer();
const f = orderedFixture(key, { worksheets: 0, pages: [], original: "unused" });
writeFileSync(dir + "/synthetic-garden.ema", f.bytes);
writeFileSync(
  dir + "/qa-public.json",
  JSON.stringify({ pin: key.pin, digest: f.digest }),
);
console.log(dir);
execFileSync(
  "node_modules/.bin/vite",
  ["build", "--mode", "files-qa", "--outDir", dir + "/dist"],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      VITE_EMA_PRACTICE_PIN: key.pin,
      VITE_EMA_PRACTICE_MANIFESTS: f.digest,
      VITE_EMA_PRACTICE_ORIGIN: "",
      VITE_EMA_PIN: "",
      VITE_EMA_ORIGIN: "",
    },
  },
);
