import "fake-indexeddb/auto";
import { readFileSync, writeFileSync } from "node:fs";
import { randomBytes, createHash } from "node:crypto";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";
import assert from "node:assert/strict";
import { signer } from "../tests/practice-fixture.js";
import { previewFixture } from "../tests/preview-fixture.js";
import { catalog, download } from "../src/download.ts";
import { vault } from "../src/vault.ts";
import { readAsset } from "../src/practiceMedia.ts";

const d = process.argv[2],
  key = signer(),
  dir = process.env.EMA_QA_PREVIEW;
const file = (name) => readFileSync(dir + "/" + name);
const fixture = previewFixture(
  key,
  file("original.pdf"),
  [file("1.gray"), file("2.gray"), randomBytes(1024 * 1448)],
  file("spoken.mp3"),
);
const { bytes, pack, digest } = fixture,
  m = JSON.parse(Buffer.from(pack.manifest, "base64url"));
const sha256 = createHash("sha256").update(bytes).digest("hex");
const offer = {
  course: m.course,
  revision: m.revision,
  manifestSha256: digest,
  expires: m.files[0].rightsExpiry,
  sha256,
  bytes: bytes.length,
};
const store = d + "/store";
writeFileSync(store + "/" + sha256 + ".ema", bytes);
writeFileSync(
  store + "/policy.json",
  JSON.stringify({
    origins: ["capacitor://localhost"],
    packages: [{ ...offer, review: "synthetic-only" }],
  }),
);
const origin = "https://127.0.0.1:8494";
const server = spawn(d + "/serve", [], {
  stdio: "inherit",
  env: {
    TMPDIR: d,
    EMA_PRACTICE_DIR: store,
    EMA_PRACTICE_PIN: key.pin,
    EMA_PRACTICE_CERT: d + "/cert",
    EMA_PRACTICE_TLS_KEY: d + "/key",
  },
});
try {
  await sleep(500);
  assert.equal(server.exitCode, null);
  const pass = "disposable test phrase",
    policy = { pin: key.pin, manifests: [digest] };
  let v = await vault("download-test", pass, "practice");
  const c = new AbortController();
  for (let i = 0; ; i++) {
    try {
      assert.deepEqual(await catalog(v, policy, origin, c.signal, () => {}), [
        offer,
      ]);
      break;
    } catch (e) {
      if (
        e.cause?.code !== "ECONNREFUSED" ||
        i >= 50 ||
        server.exitCode !== null
      )
        throw e;
      await sleep(150);
    }
  }
  const ranges = [],
    real = globalThis.fetch;
  globalThis.fetch = async (url, o) => {
    assert.equal(o.credentials, "omit");
    assert.equal(o.redirect, "error");
    if (o.headers.Range) ranges.push(o.headers.Range);
    return real(url, o);
  };
  await assert.rejects(
    download(v, policy, origin, offer, c.signal, (t) => {
      if (t.endsWith("bytes saved")) c.abort();
    }),
    { name: "AbortError" },
  );
  assert.deepEqual(v.state.books, {});
  v = await vault("download-test", pass);
  await download(
    v,
    policy,
    origin,
    offer,
    new AbortController().signal,
    console.log,
  );
  assert.deepEqual(ranges, [
    "bytes=0-1048575",
    "bytes=1048576-" + (bytes.length - 1),
  ]);
  globalThis.fetch = () => {
    throw Error("Offline");
  };
  v = await vault("download-test", pass);
  const b = v.state.books[m.course];
  assert.equal(b.digest, digest);
  assert.deepEqual(v.state.history, []);
  assert.equal(
    (await readAsset(b.data, b.media, b.media.assets.at(-1))).size,
    file("spoken.mp3").length,
  );
  console.log(
    "PASS C TLS catalog, HEAD, cancel, profile reopen, exact ranges, signed activation, offline MP3",
    ranges,
  );
  globalThis.fetch = real;
} finally {
  if (server.exitCode === null) {
    server.kill();
    await once(server, "exit");
  }
}
const env = {
  ...process.env,
  VITE_EMA_PRACTICE_PIN: key.pin,
  VITE_EMA_PRACTICE_MANIFESTS: digest,
  VITE_EMA_PRACTICE_ORIGIN: "https://practice.invalid",
  EMA_DOWNLOAD_STORE: store,
};
delete env.NODE_EXTRA_CA_CERTS;
execFileSync("npm", ["run", "build"], { stdio: "inherit", env });
execFileSync(
  "node_modules/.bin/playwright",
  ["test", "tests/download.spec.js", "--workers=1"],
  { stdio: "inherit", env },
);
