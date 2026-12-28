import { writtenRevision } from "./written.ts";
import { batch, studyScope, founder, until } from "./founder.ts";
import { checkRound, checkForm } from "./rounds.ts";
import { checkBook, type Book } from "./reader.ts";
import { dec, enc, ensure, hash, type Course, type Vault } from "./vault.ts";
import type { API } from "./client.ts";
type File = {
  path: string;
  sha256: string;
  mime: string;
  bytes: number;
  rightsExpiry: number;
};
type Manifest = {
  schema: number;
  keyId: string;
  locale: string;
  revision: number;
  course: string;
  minimumReader: number;
  baseDigest?: string;
  files: File[];
  units: { id: string; forms: { id: string; version: number }[] }[];
};
const digest = /^[a-f0-9]{64}$/;
const slug = /^[a-z0-9][a-z0-9_-]{0,79}$/;
const text = (value: unknown) => typeof value === "string" && value.length > 0;
const natural = (v: number) => Number.isSafeInteger(v) && v > 0;
export function json(bytes: Uint8Array) {
  const raw = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  // The pilot packer emits compact JSON. Parse twice to catch duplicate keys
  // without treating escaped text or punctuation inside strings as structure.
  const keys: Set<string>[] = [];
  for (const m of raw.matchAll(/"(?:[^"\\]|\\.)*"\s*:?|[{}]/g)) {
    if (m[0] === "{") keys.push(new Set());
    else if (m[0] === "}") keys.pop();
    else if (m[0].endsWith(":")) {
      const key = JSON.parse(m[0].slice(0, -1));
      const obj = keys.at(-1)!;
      ensure(
        !obj.has(key) &&
          !["__proto__", "prototype", "constructor"].includes(key),
      );
      obj.add(key);
    }
  }
  return JSON.parse(raw);
}
export async function verify(
  bytes: Uint8Array<ArrayBuffer>,
  sig: string,
  pin: string,
  course: string,
  base?: string,
): Promise<Manifest> {
  return verifyManifest(bytes, sig, pin, course, base, false);
}
export function verifyPreview(
  bytes: Uint8Array<ArrayBuffer>,
  sig: string,
  pin: string,
  course: string,
  voices = false,
  study = false,
  public6 = false,
) {
  return verifyManifest(
    bytes,
    sig,
    pin,
    course,
    undefined,
    true,
    voices,
    study,
    public6,
  );
}
async function verifyManifest(
  bytes: Uint8Array<ArrayBuffer>,
  sig: string,
  pin: string,
  course: string,
  base: string | undefined,
  preview: boolean,
  voices = false,
  study = false,
  public6 = false,
): Promise<Manifest> {
  ensure(!public6 || (!founder && preview && voices && study));
  const key = await crypto.subtle.importKey("raw", dec(pin), "Ed25519", false, [
    "verify",
  ]);
  ensure(
    bytes.length <= 4 * 1024 * 1024 &&
      (await crypto.subtle.verify("Ed25519", key, dec(sig), bytes)),
  );
  const m: Manifest = json(bytes);
  ensure(
    m.course === course &&
      m.schema === 1 &&
      m.minimumReader === 1 &&
      m.keyId ===
        (public6
          ? "public-practice-v6"
          : batch
            ? "founder-batch-v1"
            : founder
              ? "founder-ios-v1"
              : "pilot") &&
      text(m.locale) &&
      natural(m.revision) &&
      (!("baseDigest" in m) || (base && m.baseDigest === base)),
  );
  ensure(
    m.units.length &&
      m.files.length &&
      new Set(m.files.map((f) => f.path)).size === m.files.length,
  );
  if (preview)
    ensure(
      json(bytes).scope ===
        (public6
          ? "public-practice-media-v6"
          : study
            ? studyScope
            : voices
              ? "public-practice-media-v4"
              : "public-practice-media-v3") &&
        m.files.length <= (study ? (writtenRevision(m) ? 404 : 385) : 193),
    );
  let size = 0;
  for (const f of m.files) {
    ensure(
      ((study && /^pictures\/[a-z0-9_-]+\/[a-z0-9_-]+\.rgbz$/.test(f.path)) ||
        (preview &&
          /^(?:[a-z0-9_-]+\/)+[a-z0-9_-]+\.(mp3|grayz)$/.test(f.path)) ||
        /^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\.(json|png|jpg|txt|wav|pdf|svg)$/.test(
          f.path,
        )) &&
        digest.test(f.sha256) &&
        natural(f.bytes) &&
        natural(f.rightsExpiry) &&
        (founder && preview && study
          ? until > Date.now() / 1000 &&
            until <= Date.now() / 1000 + 604800 &&
            f.rightsExpiry >= until
          : f.rightsExpiry >= Date.now() / 1000 + 180 * 86400),
    );
    ensure(
      [
        "application/json",
        "image/png",
        "image/svg+xml",
        "application/pdf",
        "image/jpeg",
        "text/plain",
        "audio/wav",
        ...(study ? ["application/vnd.ema.rgb-gzip"] : []),
        ...(preview ? ["audio/mpeg", "application/vnd.ema.gray-gzip"] : []),
      ].includes(f.mime),
    );
    const types: Record<string, string> = {
      json: "application/json",
      png: "image/png",
      pdf: "application/pdf",
      svg: "image/svg+xml",
      jpg: "image/jpeg",
      txt: "text/plain",
      wav: "audio/wav",
      ...(study ? { rgbz: "application/vnd.ema.rgb-gzip" } : {}),
      ...(preview
        ? { mp3: "audio/mpeg", grayz: "application/vnd.ema.gray-gzip" }
        : {}),
    };
    ensure(
      f.mime === types[f.path.split(".").at(-1)!] &&
        (f.mime !== "application/json" || f.bytes <= 4194304),
    );
    size += f.bytes;
  }
  ensure(size <= (preview ? 64 : 8) * 1024 * 1024);
  return m;
}
export function validate(c: Course, m: Manifest) {
  ensure(
    c.course === m.course &&
      c.revision === m.revision &&
      text(c.title) &&
      c.units.length === m.units.length &&
      new Set(c.units.map((u) => u.id)).size === c.units.length,
  );
  c.units.forEach((u, i) => {
    const ref = m.units[i];
    ensure(
      slug.test(u.id) &&
        u.id === ref.id &&
        text(u.lesson) &&
        text(u.title) &&
        (u.rounds
          ? u.rounds.length > 0 &&
            u.rounds.length <= 100 &&
            new Set(u.rounds.map((r) => r.id)).size === u.rounds.length
          : text(u.challenge) &&
            u.target !== undefined &&
            natural(u.target) &&
            u.target <= 20),
    );
    ensure(
      u.forms.length >= 2 &&
        u.forms.length === ref.forms.length &&
        new Set(u.forms.map((f) => f.id)).size === u.forms.length,
    );
    if (u.checks !== undefined)
      ensure(
        Array.isArray(u.checks) &&
          u.checks.length > 0 &&
          u.checks.length <= 50 &&
          u.checks.every(
            (q) =>
              text(q.en) &&
              Object.entries(q).every(
                ([lang, s]) =>
                  ["en", "ur", "ps"].includes(lang) &&
                  text(s) &&
                  s.length <= 4096,
              ),
          ),
      );
    u.forms.forEach((f, j) => {
      const spec = ref.forms[j];
      if (f.task !== undefined) {
        const t = u.tasks?.[f.task];
        ensure(
          Number.isInteger(f.task) &&
            t &&
            t.mode === "tray" &&
            f.round === undefined &&
            f.correct === String(t.count) &&
            JSON.stringify(f.choices) === JSON.stringify(t.choices.map(String)),
        );
      }
      if (f.round !== undefined) {
        const round = u.rounds?.find((r) => r.id === f.round);
        ensure(round);
        checkRound(round);
        checkForm(round, f.choices, f.correct);
      }
      ensure(
        spec.id === f.id &&
          slug.test(f.id) &&
          natural(spec.version) &&
          spec.version === (f.version ?? 1) &&
          text(f.question) &&
          f.choices.length >= 2 &&
          f.choices.every(text) &&
          new Set(f.choices).size === f.choices.length &&
          f.choices.includes(f.correct),
      );
    });
    u.rounds?.forEach((r) => checkRound(r));
    for (const [lang, docs] of Object.entries(u.documents ?? {})) {
      ensure(["en", "ps", "ur"].includes(lang));
      for (const path of [docs.notes, docs.homework])
        ensure(
          m.files.some((f) => f.path === path && f.mime === "application/pdf"),
        );
    }
    if (u.tasks) {
      ensure(u.tasks.length > 0 && u.tasks.length <= 100);
      for (const t of u.tasks) {
        const bounded = (v: number) => Number.isInteger(v) && v >= 0 && v <= 20;
        ensure(
          ["tray", "rearrange", "names", "order", "quick", "estimate"].includes(
            t.mode,
          ) &&
            bounded(t.count) &&
            t.choices.length >= 2 &&
            t.choices.length <= 10 &&
            new Set(t.choices).size === t.choices.length &&
            t.choices.every(bounded) &&
            t.choices.includes(t.count),
        );
        if (t.mode === "quick") ensure(t.count >= 1 && t.count <= 10);
        if (t.mode === "names")
          for (const lang of [
            "en",
            ...Object.keys(u.translations ?? {}),
          ] as import("./vault.ts").Locale[])
            ensure(t.choices.every((c) => text(u.numberNames?.[lang]?.[c])));
      }
    }
    if (u.models) {
      ensure(u.models.length <= 10);
      for (const m of u.models)
        ensure(
          natural(m.columns) &&
            m.columns <= 10 &&
            natural(m.cells) &&
            m.cells <= 100 &&
            new Set(m.filled).size === m.filled.length &&
            m.filled.every((i) => Number.isInteger(i) && i >= 0 && i < m.cells),
        );
    }
    if (u.numberNames)
      for (const names of Object.values(u.numberNames))
        ensure(
          Array.isArray(names) && names.length <= 100 && names.every(text),
        );
    if (u.illustration)
      ensure(
        m.files.some(
          (f) => f.path === u.illustration && f.mime.startsWith("image/"),
        ),
      );
    if (u.notes)
      ensure(
        m.files.some((f) => f.path === u.notes && f.mime === "text/plain"),
      );
    for (const item of Object.values(u.translations ?? {}))
      ensure(text(item.lesson) && text(item.title));
    if (u.activity)
      ensure(
        u.activity.type === "sequence" &&
          u.activity.items.length <= 30 &&
          u.activity.items.every(text),
      );
  });
}
export function pcm(bytes: Uint8Array) {
  const b = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const tag = (i: number, n: number) =>
    new TextDecoder().decode(bytes.subarray(i, i + n));
  const u32 = (i: number) => b.getUint32(i, true),
    u16 = (i: number) => b.getUint16(i, true);
  ensure(
    bytes.length > 44 &&
      bytes.length % 2 === 0 &&
      tag(0, 4) === "RIFF" &&
      u32(4) === bytes.length - 8 &&
      tag(8, 8) === "WAVEfmt " &&
      u32(16) === 16 &&
      u16(20) === 1 &&
      u16(22) === 1 &&
      [16000, 24000, 48000].includes(u32(24)) &&
      u32(28) === u32(24) * 2 &&
      u16(32) === 2 &&
      u16(34) === 16 &&
      tag(36, 4) === "data" &&
      u32(40) === bytes.length - 44,
  );
}
export async function update(v: Vault, api: API, course: string, pin: string) {
  ensure(!v.state.localOnly);
  ensure(/^g[1-6]-[a-z-]+$/.test(course));
  const practice = v.state.courses[course]?.at(-1),
    book = v.state.books[course];
  const old =
    book && (!practice || book.data.revision > practice.data.revision)
      ? book
      : practice;
  const path = "courses/" + course + "/manifest";
  const res = await api(path + (old ? "?base=" + old.digest : ""));
  const raw = new Uint8Array(await res.arrayBuffer());
  const m = await verify(
    raw,
    res.headers.get("X-Manifest-Signature") ?? "",
    pin,
    course,
    old?.digest,
  );
  const expires = Math.min(...m.files.map((f) => f.rightsExpiry));
  const full = res.headers.get("X-Full-Digest") ?? "";
  ensure(digest.test(full) && (m.baseDigest || full === (await hash(raw))));
  if (old && m.revision === old.data.revision) {
    ensure(old.digest === full);
    return;
  }
  ensure(!old || m.revision > old.data.revision);
  const files: Record<string, string> = {};
  for (const f of m.files) {
    let bytes = dec(v.state.chunks[f.sha256] ?? "");
    if (old?.files[f.path] && (await hash(dec(old.files[f.path]))) === f.sha256)
      bytes = dec(old.files[f.path]);
    while (bytes.length < f.bytes) {
      const start = bytes.length,
        end =
          Math.min(
            start + (f.mime === "application/pdf" ? 262144 : 65536),
            f.bytes,
          ) - 1;
      const r = await api("blobs/" + f.sha256, undefined, {
        Range: "bytes=" + start + "-" + end,
      });
      ensure(
        r.status === 206 &&
          r.headers.get("Content-Range") ===
            "bytes " + start + "-" + end + "/" + f.bytes,
      );
      const part = new Uint8Array(await r.arrayBuffer());
      ensure(part.length === end - start + 1);
      const combined = new Uint8Array(end + 1);
      combined.set(bytes);
      combined.set(part, start);
      bytes = combined;
      if (bytes.length < f.bytes)
        await v.edit((d) => {
          d.chunks[f.sha256] = enc(bytes);
        });
    }
    if (bytes.length !== f.bytes || (await hash(bytes)) !== f.sha256) {
      await v.edit((d) => {
        delete d.chunks[f.sha256];
      });
      throw Error("Integrity failure");
    }
    if (f.mime === "audio/wav") pcm(bytes);
    if (f.mime === "application/pdf") {
      ensure(
        f.bytes <= 4 * 1024 * 1024 &&
          new TextDecoder().decode(bytes.slice(0, 5)) === "%PDF-" &&
          new TextDecoder()
            .decode(bytes.slice(-32))
            .trimEnd()
            .endsWith("%%EOF"),
      );
    }
    if (f.mime === "image/svg+xml") {
      ensure(f.bytes <= 65536);
      const svg = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      ensure(!/[<!][!?]|url\s*\(/i.test(svg));
      const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
      ensure(
        doc.documentElement.localName === "svg" &&
          doc.documentElement.namespaceURI === "http://www.w3.org/2000/svg",
      );
      for (const el of Array.from(doc.querySelectorAll("*"))) {
        ensure(
          ["svg", "g", "text", "circle", "rect", "path"].includes(el.localName),
        );
        for (const a of Array.from(el.attributes))
          ensure(
            /^(xmlns|viewBox|width|height|r|x|y|rx|cx|cy|stroke|stroke-linecap|stroke-width|fill|fill-opacity|font-family|font-size|text-anchor|d)$/.test(
              a.name,
            ),
          );
      }
    }
    files[f.path] = enc(bytes);
  }
  ensure(
    m.files.some(
      (f) => f.path === "course.json" && f.mime === "application/json",
    ),
  );
  const candidate = json(dec(files["course.json"]));
  if (candidate.mode === "reader") {
    const book: Book = candidate;
    ensure(
      book.course === m.course &&
        book.revision === m.revision &&
        m.files.length === 1 &&
        m.units.length === book.units.length &&
        m.units.every(
          (u, i) =>
            slug.test(u.id) &&
            book.units[i].id === u.id &&
            Array.isArray(u.forms) &&
            u.forms.length === 0,
        ),
    );
    await checkBook(book);
    await v.edit((d) => {
      ensure(
        m.revision >
          Math.max(
            d.books[course]?.data.revision ?? 0,
            d.courses[course]?.at(-1)?.data.revision ?? 0,
          ),
      );
      d.books[course] = { data: book, digest: full, files, expires };
      delete d.chunks[m.files[0].sha256];
    });
    return;
  }
  ensure(candidate.mode === undefined);
  const data: Course = candidate;
  validate(data, m);
  const used = new Set<string>();
  for (const u of data.units)
    for (const track of u.recordings ?? []) {
      const source =
        track.lang === "en" ? u.lesson : u.translations?.[track.lang]?.lesson;
      ensure(
        source &&
          text(track.name) &&
          track.source === (await hash(source)) &&
          m.files.some(
            (f) =>
              f.mime === "audio/wav" &&
              f.path === track.path &&
              f.sha256 === track.digest,
          ),
      );
      used.add(track.path);
    }
  ensure(m.files.every((f) => f.mime !== "audio/wav" || used.has(f.path)));
  await v.edit((d) => {
    const previous = (d.courses[course] ??= []);
    ensure(
      Math.max(
        previous.at(-1)?.data.revision ?? 0,
        d.books[course]?.data.revision ?? 0,
      ) < m.revision,
    );
    const prior = previous.at(-1)?.data;
    if (prior && d.activities)
      for (const u of data.units) {
        const oldUnit = prior.units.find((x) => x.id === u.id);
        const done = d.activities[[course, prior.revision, u.id].join(":")];
        if (
          done &&
          oldUnit &&
          JSON.stringify(oldUnit.tasks ?? oldUnit.rounds) ===
            JSON.stringify(u.tasks ?? u.rounds)
        )
          d.activities[[course, data.revision, u.id].join(":")] = [...done];
      }
    previous.push({ data, digest: full, files, expires });
    for (const f of m.files) delete d.chunks[f.sha256];
  });
}
