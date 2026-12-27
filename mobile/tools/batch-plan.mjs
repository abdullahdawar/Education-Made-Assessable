// Read-only independent recomputation. Never emits a signer, payload or key.
import { readPractice, attachPractice } from "./batch-practice.mjs";
import { readFileSync, realpathSync } from "node:fs";
import { resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { build } from "esbuild";
import { candidates, evidence, holes, checkEntry } from "../src/batch.ts";
import { courseHash } from "../src/founder.ts";
import { speech, pixels, completePages } from "../src/preview.ts";
const sha = (b) => createHash("sha256").update(b).digest("hex"),
  bytes = (o) => Buffer.from(JSON.stringify(o));
const gray = "application/vnd.ema.gray-gzip";
export function project(book, plan, review) {
  assert.equal(book.course, plan.course);
  assert.deepEqual(
    book.units.map((u) => u.id),
    plan.orderedParts.flat(),
  );
  if (book.course === "g2-science") {
    assert.equal(sha(bytes(book)), courseHash);
    return;
  }
  for (const u of book.units) {
    if (!Object.keys(u.label).length) u.label = { en: u.id };
    for (const p of u.pages)
      if (!Object.keys(p.label).length) p.label = { en: p.id };
    assert(!u.practice && !u.study && !u.programs.length);
    const rows = plan.media.filter((a) => a.unit === u.id);
    if (holes(book.course, u.id).length) {
      assert.equal(rows.length, 0);
      continue;
    }
    const pic = rows.find((a) => a.binding === "activity");
    u.study = {
      illustration: {
        id: pic.resourceId,
        original: pic.original,
        alt: pic.alt,
      },
      worksheets: rows
        .filter((a) => a.binding === "homework" && a.number === 1)
        .map((a) => ({
          id: "homework-" + a.resourceId.slice(-1),
          locale: a.locale,
          page: "",
          original: a.original,
          count: a.count,
        })),
    };
  }
  attachPractice(book, review);
}
export function describe(
  book,
  plan,
  planHash,
  { device, until, attestation, rightsExpiry },
) {
  const course = book.course,
    revision = book.revision,
    body = bytes(book),
    source = sha(body);
  const assets = plan.media.map((a) => {
    const { unit, locale, number, count, original } = a;
    const u = book.units.find((u) => u.id === unit);
    const shared = {
      unit,
      bytes: a.bytes,
      sha256: a.derivative,
      rightsExpiry,
      clearance: "founder-device",
    };
    switch (a.binding) {
      case "activity":
        return {
          ...shared,
          source,
          original,
          resourceId: a.resourceId,
          binding: "activity",
          mime: "application/vnd.ema.rgb-gzip",
          path: "pictures/" + unit + "/" + a.resourceId + ".rgbz",
        };
      case "homework": {
        const resourceId = "homework-" + a.resourceId.slice(-1);
        return {
          ...shared,
          source,
          original,
          resourceId,
          locale,
          number,
          count,
          page: "",
          binding: "worksheet",
          mime: gray,
          path: [
            "worksheets",
            unit,
            locale,
            resourceId,
            number + ".grayz",
          ].join("/"),
        };
      }
      case "notes":
        return {
          ...shared,
          source: sha(bytes(u.pages.map((p) => [p.id, p.hashes[locale]]))),
          original,
          locale,
          number,
          count,
          page: "",
          binding: "unit",
          mime: gray,
          path: ["notes", unit, locale, number + ".grayz"].join("/"),
        };
      case "lesson":
        return {
          ...shared,
          source: a.source,
          page: a.page,
          locale,
          voiceId: a.voiceId,
          binding: "lesson",
          mime: "audio/mpeg",
          path: ["speech", unit, a.page, locale, a.voiceId + ".mp3"].join("/"),
        };
      default:
        throw Error("Unknown media");
    }
  });
  const scope = ["founder-batch-v1", device, until, attestation].join("/");
  const raw = bytes({
    schema: 1,
    minimumReader: 1,
    keyId: "founder-batch-v1",
    scope,
    course,
    revision,
    locale: "mul",
    units: book.units.map((u) => ({ id: u.id, forms: [] })),
    files: [
      {
        path: "course.json",
        mime: "application/json",
        bytes: body.length,
        sha256: source,
        rightsExpiry,
      },
      ...assets,
    ],
  });
  const ev = evidence(book, assets);
  assert.deepEqual(
    ev.gaps.filter((r) => r[3] !== "text").sort(),
    [...plan.missing].sort(),
  );
  assert.deepEqual(
    ev.gaps
      .filter((r) => r[3] === "text")
      .map(([id, n]) => [id, +n])
      .sort(),
    plan.held
      .filter((r) => r[2] === "missing-or-ambiguous-lesson")
      .map((r) => r.slice(0, 2))
      .sort(),
  );
  const entry = {
    course,
    revision,
    manifest: sha(raw),
    book: source,
    source: sha(bytes(ev.source)),
    assets: sha(bytes(assets)),
    voices: sha(bytes(ev.voices)),
    gaps: sha(bytes(ev.gaps)),
    plan: planHash,
    units: book.units.length,
    count: assets.length,
  };
  const header =
    8 +
    bytes({
      manifest: raw.toString("base64url"),
      signature: "x".repeat(86),
      course: body.toString("base64url"),
    }).length;
  const media = assets.reduce((n, a) => n + a.bytes, 0);
  assert(
    new Set(assets.map((a) => a.path)).size === assets.length &&
      assets.length <= 384 &&
      body.length <= 4194304 &&
      raw.toString("base64url").length <= 393216 &&
      header <= 6291456 &&
      media + body.length <= 67108864 &&
      header + media <= 69206016,
  );
  return {
    entry,
    body,
    raw,
    assets,
    scope,
    sizes: {
      manifest: raw.toString("base64url").length,
      header,
      frame: header + media,
      raw: body.length + media,
    },
  };
}
export async function inspect(dir, session) {
  const result = await build({
    stdin: {
      contents:
        'export {checkStudy} from "./src/study.ts"; export {checkBook} from "./src/reader.ts";export {previewBinding} from "./src/preview.ts";export {checkCoverage} from "./src/founder.ts";',
      resolveDir: process.cwd(),
    },
    define: {
      "import.meta.env": JSON.stringify({
        MODE: "founder-batch",
        VITE_FOUNDER_DEVICE: session.device,
        VITE_FOUNDER_UNTIL: String(session.until),
        VITE_FOUNDER_ATTESTATION: session.attestation,
      }),
    },
    bundle: true,
    platform: "node",
    format: "esm",
    write: false,
  });
  const checks = await import(
    "data:text/javascript;base64," +
      Buffer.from(result.outputFiles[0].contents).toString("base64")
  );
  const entries = [];
  const review = readPractice(dir);
  assert.deepEqual(
    Object.keys(JSON.parse(readFileSync(resolve(dir, "verified.json")))).sort(),
    candidates,
  );
  for (const course of candidates) {
    const folder = realpathSync(resolve(dir, course));
    const planRaw = readFileSync(resolve(folder, "plan.json")),
      plan = JSON.parse(planRaw);
    const book =
      course === "g2-science"
        ? JSON.parse(
            readFileSync(resolve(dir, "../ema5-g2-science/draft.json")),
          ).book
        : JSON.parse(readFileSync(resolve(folder, "reading.json")));
    assert.equal(book.course, course);
    project(book, plan, review);
    const { entry, assets, scope, sizes } = describe(
      book,
      plan,
      sha(planRaw),
      session,
    );
    await checkEntry(entry, book, assets, entry.manifest, entry.book);
    await checks.checkBook(book, scope);
    checks.checkStudy(book, assets, entry.book);
    completePages(assets);
    if (course === "g2-science") checks.checkCoverage(book, assets);
    const voices = new Map();
    for (const [i, a] of assets.entries()) {
      const path = realpathSync(resolve(folder, plan.media[i].file));
      assert(path.startsWith(folder + sep));
      const b = readFileSync(path);
      assert(
        b.length === a.bytes && b.length <= 2097152 && sha(b) === a.sha256,
      );
      if (a.binding === "lesson" || a.binding === "unit")
        await checks.previewBinding(book, a, true);
      if (a.binding === "lesson") {
        speech(b);
        assert(!voices.has(a.sha256) || voices.get(a.sha256) === a.voiceId);
        voices.set(a.sha256, a.voiceId);
      } else await pixels(new Blob([b]), a.binding === "activity");
    }
    entries.push(entry);
    console.log(
      course,
      entry.units,
      entry.count,
      sizes.manifest,
      sizes.header,
      sizes.frame,
      sizes.raw,
    );
  }
  return entries;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  // Width-only sizing inputs. No authorization or output materialization.
  await inspect(process.argv[2], {
    device: "0".repeat(64),
    attestation: "0".repeat(64),
    until: Math.floor(Date.now() / 1000) + 3600,
    rightsExpiry: Math.floor(Date.now() / 1000) + 3600,
  });
}

// Recompute independently of the supplied package index. Caller compares exact
// bytes before pinning. Only a public verification key enters this process.
export async function recompute(dir, session) {
  const { device, until, pin, attestation, rightsExpiry } = session;
  const now = Date.now() / 1000;
  assert(
    [device, attestation].every(
      (v) =>
        typeof v === "string" &&
        /^[0-9a-f]{64}$/.test(v) &&
        v !== "0".repeat(64),
    ),
  );
  assert(typeof pin === "string" && /^[A-Za-z0-9_-]{43}$/.test(pin));
  assert(Number.isSafeInteger(until) && until > now && until <= now + 604800);
  assert(Number.isSafeInteger(rightsExpiry) && rightsExpiry >= until);
  const entries = await inspect(dir, session);
  const raw = bytes({ version: 1, device, until, pin, attestation, entries });
  assert(raw.length <= 32768);
  return { raw, digest: sha(raw) };
}
