// Run from mobile after an ordinary production build and cap sync android.
// This checks staging only. Repeat on the final merged APK/AAB before release.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";

const root = "android/app/src/main/assets";
const read = (name) => readFileSync(join(root, name));
const config = JSON.parse(read("capacitor.config.json"));
assert(!config.server?.url && !config.server?.cleartext);
assert.deepEqual(
  JSON.parse(read("capacitor.plugins.json"))
    .map((p) => p.pkg)
    .sort(),
  ["@aparajita/capacitor-secure-storage", "@capacitor-community/sqlite"],
);
function files(dir, prefix = "") {
  return readdirSync(join(dir, prefix), { withFileTypes: true })
    .flatMap((f) => {
      const path = join(prefix, f.name);
      assert(!f.isSymbolicLink());
      if (f.isDirectory()) return files(dir, path);
      assert(f.isFile());
      return [path];
    })
    .sort();
}
const bundle = files("dist");
assert(bundle.includes("index.html"));
assert.deepEqual(
  files(root),
  [
    "capacitor.config.json",
    "capacitor.plugins.json",
    "public/cordova.js",
    "public/cordova_plugins.js",
    ...bundle.map((p) => "public/" + p),
  ].sort(),
);
for (const file of ["cordova.js", "cordova_plugins.js"])
  assert.equal(read("public/" + file).length, 0);
const hash = createHash("sha256");
let js = "",
  bytes = 0;
for (const path of bundle) {
  assert(
    /^(index\.html|sw\.js|workbox-[\w-]+\.js|assets\/[\w-]+\.(js|css))$/.test(
      path,
    ),
    "Unexpected asset type",
  );
  const data = read("public/" + path);
  assert(data.equals(readFileSync(join("dist", path))), "Stale Android assets");
  hash
    .update(path)
    .update("\0")
    .update(createHash("sha256").update(data).digest());
  bytes += data.length;
  if (path.endsWith(".js")) js += data.toString();
}
for (const marker of [
  "New practice profile · no invitation",
  "Ed25519",
  "Bella",
  "Adam",
  "OmniVoice Peshawari",
])
  assert(js.includes(marker), "Missing learner path or verifier");
for (const marker of [
  "emaCourseInbox",
  "Import USB courses",
  "founder-reset-target",
  "Erase all Founder QA data",
  "ema.founder.ios.v1",
  "founder-batch-v1",
  "founder-device",
  "Synthetic test 1",
  "qa-one",
  "BEGIN PRIVATE KEY",
  "window.samples",
])
  assert(!js.includes(marker), "Unexpected private or test marker");
console.log(
  "Android production web payload",
  bundle.length,
  bytes,
  hash.digest("hex"),
);
