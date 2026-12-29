import { discardExtra } from "./sidecar.ts";
import { writtenBuild } from "./written.ts";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex } from "@noble/hashes/utils.js";
import { matches, type Public6 } from "./public6.ts";
import { checkEntry } from "./batch.ts";
import {
  batch,
  loadIndex,
  studyScope,
  founder,
  courseHash,
  checkCoverage,
  privatePolicy,
  until,
} from "./founder.ts";
import { maxTransport, reviewable } from "./courseRegistry.ts";
import { stage, discard, type Asset, type Media } from "./practiceMedia.ts";
import { json, verify, verifyPreview } from "./packages.ts";
import { checkBook, type Book } from "./reader.ts";
import { dec, enc, ensure, hash, type Vault } from "./vault.ts";

// Only complete, explicitly approved public readers. No API or school signer.
export type PracticePolicy = {
  pin: string;
  manifests: string[];
  public6?: Public6;
};
export const maxImport = 6 * 1024 * 1024;
export function approved(policy: PracticePolicy, digest: string) {
  return (
    /^[A-Za-z0-9_-]{43}$/.test(policy.pin) && policy.manifests.includes(digest)
  );
}
function fields(obj: object, keys: string) {
  ensure(Object.keys(obj).every((k) => keys.split(" ").includes(k)));
}
function unpack(s: string) {
  ensure(typeof s === "string");
  const b = dec(s);
  ensure(enc(b) === s);
  return b;
}
export async function importPractice(
  v: Vault,
  file: import("./practiceMedia.ts").ByteSource & { expectedCourse?: string },
  policy: PracticePolicy,
  progress?: (bytes: number) => void,
  transfer?: { offer: import("./download.ts").Offer; signal: AbortSignal },
) {
  ensure(v.state.localOnly && file.size > 0 && file.size <= maxTransport);
  const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const magic = String.fromCharCode(...head.slice(0, 4)),
    public6 = magic === "EMA6",
    study = public6 || magic === "EMA5",
    voices = study || magic === "EMA4",
    preview = voices || magic === "EMA3",
    framed = preview || magic === "EMA2";
  ensure(public6 === !!policy.public6);
  if (policy.public6) {
    ensure(
      !founder &&
        transfer &&
        matches(policy.public6, transfer.offer) &&
        transfer.offer.bytes === file.size &&
        transfer.offer.expires > Date.now() / 1000 + 180 * 86400,
    );
    // Recheck the staged source at admission, even for non-network callers.
    const digest = sha256.create();
    for (let start = 0; start < file.size; start += 1048576) {
      transfer.signal.throwIfAborted();
      const part = file.slice(start, Math.min(file.size, start + 1048576));
      digest.update(new Uint8Array(await part.arrayBuffer()));
    }
    ensure(bytesToHex(digest.digest()) === transfer.offer.sha256);
  }
  if (founder) {
    ensure(
      policy === privatePolicy &&
        study &&
        !transfer &&
        until > Date.now() / 1000,
    );
    await (await import("./founderDevice.ts")).authorizeDevice(false);
  }
  ensure(preview || file.size <= 10 * 1024 * 1024);
  const end = framed ? 8 + new DataView(head.buffer).getUint32(4) : file.size;
  ensure(end <= maxImport && end <= file.size);
  const pack = json(
    new Uint8Array(await file.slice(framed ? 8 : 0, end).arrayBuffer()),
  );
  fields(pack, "manifest signature course");
  ensure(
    typeof pack.manifest === "string" &&
      pack.manifest.length <= (study ? 393216 : preview ? 262144 : 90000),
  );
  const raw = unpack(pack.manifest),
    digest = await hash(raw);
  ensure(
    approved(policy, digest) && /^[A-Za-z0-9_-]{86}$/.test(pack.signature),
  );
  ensure(unpack(pack.signature).length === 64);
  const { course, scope } = json(raw);
  if (file.expectedCourse !== undefined)
    ensure(batch && course === file.expectedCourse);
  ensure(
    scope ===
      (public6
        ? "public-practice-media-v6"
        : study
          ? studyScope
          : voices
            ? "public-practice-media-v4"
            : preview
              ? "public-practice-media-v3"
              : framed
                ? "public-practice-media-v2"
                : "public-practice-v1") && reviewable(course),
  );
  const m = preview
    ? await verifyPreview(
        raw,
        pack.signature,
        policy.pin,
        course,
        voices,
        study,
        public6,
      )
    : await verify(raw, pack.signature, policy.pin, course);
  fields(
    m,
    "schema keyId locale revision course minimumReader files units scope",
  );
  if (transfer) {
    const a = transfer.offer;
    ensure(
      preview &&
        digest === a.manifestSha256 &&
        course === a.course &&
        m.revision === a.revision &&
        m.files.every((f) => f.rightsExpiry >= a.expires),
    );
  }
  const f = m.files[0];
  fields(f, "path sha256 mime bytes rightsExpiry");
  ensure(
    (framed ? m.files.length > 1 : m.files.length === 1) &&
      f.path === "course.json" &&
      f.mime === "application/json",
  );
  const bytes = unpack(pack.course);
  ensure(bytes.length === f.bytes && (await hash(bytes)) === f.sha256);
  const book: Book = json(bytes);
  if (public6)
    ensure(
      Array.isArray(book.units) &&
        Array.isArray(m.units) &&
        Array.isArray(m.files) &&
        typeof book.title === "string" &&
        book.title.length > 0,
    );
  fields(book, "mode course title revision units");
  ensure(
    book.course === course &&
      book.revision === m.revision &&
      m.units.length === book.units.length,
  );
  for (const [i, u] of book.units.entries()) {
    const unit = m.units[i];
    fields(unit, "id forms");
    ensure(unit.id === u.id && Array.isArray(unit.forms) && !unit.forms.length);
    fields(u, "id label pages programs practice" + (study ? " study" : ""));
    ensure(
      (!public6 || (Array.isArray(u.pages) && Array.isArray(u.practice))) &&
        Array.isArray(u.programs) &&
        !u.programs.length &&
        (!("practice" in u) || Array.isArray(u.practice)),
    );
    for (const p of u.pages) {
      fields(p, "id label body hashes");
      ensure(Object.keys(p.hashes).length === Object.keys(p.body).length);
    }
    for (const r of u.practice ?? []) {
      fields(
        r,
        "id prompt tiles take solution hint explain" +
          (study ? " resourceId" : "") +
          (batch && course !== "g2-science" ? " activity source" : ""),
      );
      ensure(
        Array.isArray(r.tiles) &&
          Array.isArray(r.solution) &&
          Object.keys(r.prompt).length > 0,
      );
    }
  }
  await checkBook(book, scope);
  const assets = m.files.slice(1) as Asset[];
  if (batch) {
    const index = await loadIndex();
    await checkEntry(
      index.entries.find((e) => e.course === course && e.manifest === digest),
      book,
      assets,
      digest,
      f.sha256,
    );
  }
  if (founder && (!batch || course === "g2-science")) {
    ensure(f.sha256 === courseHash);
    checkCoverage(book, assets);
  }
  const baseManifest =
    writtenBuild && m.revision === 2
      ? (await loadIndex()).entries[0].manifest
      : undefined;
  if (baseManifest) ensure(v.state.books[course]?.digest === baseManifest);
  const media = framed
    ? await stage(
        book,
        assets,
        file.slice(end),
        progress,
        preview,
        transfer?.signal,
        voices,
        study ? f.sha256 : undefined,
        public6,
      )
    : undefined;
  let previous: Media | undefined;
  let extra: import("./sidecar.ts").Extra | undefined;
  try {
    await v.edit((d) => {
      transfer?.signal.throwIfAborted();
      if (transfer)
        ensure(transfer.offer.expires > Date.now() / 1000 + 180 * 86400);
      const old = d.books[course],
        removed = d.removed?.[course];
      ensure(
        until > Date.now() / 1000 &&
          d.localOnly &&
          (!baseManifest ||
            (old?.data.revision === 1 && old.digest === baseManifest)) &&
          m.revision > (old?.data.revision ?? 0) &&
          (!removed ||
            m.revision > removed.revision ||
            (!public6 &&
              m.revision === removed.revision &&
              digest === removed.digest)),
      );
      previous = old?.media;
      extra = old?.extra;
      if (extra) {
        ensure(!d.pendingPages);
        d.pendingPages = { id: extra.id, target: extra.target };
      }
      delete d.removed?.[course];
      d.books[course] = {
        practicePin: policy.pin,
        data: book,
        digest,
        expires: Math.min(
          until,
          public6 ? transfer!.offer.expires : Infinity,
          ...m.files.map((item) => item.rightsExpiry),
        ),
        files: {},
        ...(media ? { media } : {}),
      };
    });
  } catch (error) {
    await discard(media).catch(() => {});
    throw error;
  }
  // The encrypted vault pointer commits last. Old ciphertext has no usable key.
  await retireWritten(v, extra);
  await discard(previous).catch(() => {});
  return course;
}

export async function removePractice(v: Vault, course: string, digest: string) {
  let old: Media | undefined;
  let extra: import("./sidecar.ts").Extra | undefined;
  await v.edit((d) => {
    const item = d.books[course];
    ensure(d.localOnly && item?.digest === digest);
    old = item.media;
    extra = item.extra;
    if (extra) {
      ensure(!d.pendingPages);
      d.pendingPages = { id: extra.id, target: extra.target };
    }
    (d.removed ??= {})[course] = { revision: item.data.revision, digest };
    delete d.books[course];
    delete d.bookmarks?.[course];
  });
  await retireWritten(v, extra);
  await discard(old).catch(() => {});
}

// If cleanup fails after the vault commit, unlock recovery retries this exact
// retired sequence. Its encryption key is no longer in the active library.
async function retireWritten(v: Vault, extra?: import("./sidecar.ts").Extra) {
  if (!extra) return;
  try {
    await discardExtra(extra);
    await v.edit((d) => {
      ensure(
        d.pendingPages?.id === extra.id &&
          d.pendingPages.target === extra.target,
      );
      delete d.pendingPages;
    });
  } catch {
    // Keep the committed journal for the next unlock.
  }
}
