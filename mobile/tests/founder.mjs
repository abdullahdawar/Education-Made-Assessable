import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { signer } from "./practice-fixture.js";
import { checkCoverage, checkTarget } from "../src/founder.ts";
import { verifyPreview } from "../src/packages.ts";
import { importPractice } from "../src/localPractice.ts";
import { frame, frameFounder } from "../tools/frame-media.mjs";

const device = "a".repeat(64),
  until = Math.floor(Date.now() / 1000) + 3600;
const scope = "founder-ios-g2-science-v5/" + device + "/" + until;
test("founder device commitment and test deadline fail closed", () => {
  checkTarget(device, device, until);
  for (const args of [
    [device, "b".repeat(64), until],
    ["", "", until],
    [device, device, 0],
    [device, device, until + 604800],
    [device, device, NaN],
  ])
    assert.throws(() => checkTarget(...args));
});
test("only the exact 89 slots and one source-specific absence", () => {
  // Metadata counts only. No speech or real course bytes.
  const assets = [];
  const units = Array.from({ length: 10 }, (_, i) => {
    const id = i ? "garden-" + i : "animal-features";
    const pages = ["observe", "compare", "investigate"].map((page) => {
      for (const [locale, voiceId] of [
        ["en", "adam"],
        ["en", "bella"],
        ["ps", "omnivoice-peshawari"],
      ]) {
        if (!i && page === "investigate" && locale === "ps") continue;
        assets.push({
          unit: id,
          page,
          locale,
          voiceId,
          mime: "audio/mpeg",
          binding: "lesson",
          clearance: "founder-device",
        });
      }
      return {
        id: page,
        body: { en: "Test", ps: "ازموینه" },
        hashes: {
          ps: "e1b5d848b705d69c93d1d1a9fda8776f30dfc1441a1295de90303afaaebac9fa",
        },
      };
    });
    return { id, pages, practice: Array(7).fill({}) };
  });
  for (const [binding, count] of [
    ["activity", 10],
    ["unit", 22],
    ["worksheet", 140],
  ])
    for (let i = 0; i < count; i++)
      assets.push({ binding, clearance: "founder-device" });
  const book = { course: "g2-science", units };
  checkCoverage(book, assets);
  for (const patch of [
    { voiceId: "generic" },
    { clearance: "public-practice" },
    assets[1],
    { ...assets[2], page: "investigate" },
  ])
    assert.throws(() =>
      checkCoverage(book, [{ ...assets[0], ...patch }, ...assets.slice(1)]),
    );
  assert.throws(() => checkCoverage(book, assets.slice(1)));
  assert.throws(() => checkCoverage({ ...book, course: "g1-science" }, assets));
  units[0].pages[2].hashes.ps = device;
  assert.throws(() => checkCoverage(book, assets));
});
test("private verifier accepts only its signed scope, standard importer rejects even with matching pins", async () => {
  const k = signer();
  function sample(s = scope, keyId = "founder-ios-v1") {
    return k.make(1, (_, m) => {
      m.scope = s;
      m.keyId = keyId;
      m.files.push({
        path: "pictures/test/plant.rgbz",
        mime: "application/vnd.ema.rgb-gzip",
        clearance: "founder-device",
        rightsExpiry: m.files[0].rightsExpiry,
        bytes: 1,
        sha256:
          "6e340b9cffb37a989ca544e6bb780a2c78901d3fb33738768511a30617afa01d",
      });
    });
  }
  const f = sample();
  const env = {
    MODE: "founder-ios",
    VITE_FOUNDER_DEVICE: device,
    VITE_FOUNDER_UNTIL: String(until),
    VITE_FOUNDER_PIN: k.pin,
    VITE_FOUNDER_MANIFEST: f.digest,
  };
  // Bundle production functions in memory with synthetic public settings only.
  const result = await build({
    stdin: {
      contents:
        'export {verifyPreview} from "./src/packages.ts"; export {privatePolicy} from "./src/founder.ts";',
      resolveDir: process.cwd(),
    },
    define: { "import.meta.env": JSON.stringify(env) },
    bundle: true,
    platform: "node",
    format: "esm",
    write: false,
  });
  const qa = await import(
    "data:text/javascript;base64," +
      Buffer.from(result.outputFiles[0].contents).toString("base64")
  );
  assert.deepEqual(qa.privatePolicy, { pin: k.pin, manifests: [f.digest] });
  const verify = (fn, file, pin = k.pin) =>
    fn(
      Buffer.from(file.pack.manifest, "base64url"),
      file.pack.signature,
      pin,
      "g2-science",
      true,
      true,
    );
  await verify(qa.verifyPreview, f);
  await assert.rejects(verify(qa.verifyPreview, f, signer().pin));
  for (const bad of [
    sample(scope + "x"),
    sample(scope, "pilot"),
    sample("public-practice-media-v5", "pilot"),
  ])
    await assert.rejects(verify(qa.verifyPreview, bad));
  await assert.rejects(verify(verifyPreview, f));
  assert.throws(() => frame(f.pack, [Buffer.alloc(1)]));
  assert.throws(() => frameFounder(f.pack, [Buffer.from([1])]));
  await assert.rejects(
    importPractice(
      { state: { localOnly: true } },
      new Blob([frameFounder(f.pack, [Buffer.alloc(1)])]),
      qa.privatePolicy,
    ),
  );
});
