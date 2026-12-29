import { openDB } from "idb";
import { ensure, enc, dec, utf, hash, random, type Vault } from "./vault.ts";
import type { Book } from "./reader.ts";
import { batch, privatePolicy, device, until, loadIndex } from "./founder.ts";
import { writtenBuild } from "./written.ts";
import { json } from "./packages.ts";
type Pic = { bytes: number; sha: string };
type Sheet = { id: string; original: string; images: Pic[] };
type Unit = {
  id: string;
  title: string;
  manifest: string;
  lessons: { id: string; en: string; body: string; label: string }[];
  files: Sheet[];
};
type Header = {
  book?: Book;
  scope: string;
  device: string;
  until: number;
  course: string;
  base: string;
  revision: number;
  locale: string;
  units: Unit[];
};
export type Pair = {
  pin?: string;
  base: string;
  target: string;
  course: string;
  bytes: number;
};
export type Extra = { id: string; key: string; target: string; header: Header };
export const enabled =
  batch && !writtenBuild && !!import.meta.env.VITE_FOUNDER_SIDECARS;
const hex = (s: string) => typeof s === "string" && /^[a-f0-9]{64}$/.test(s);
const exact = (o: object, s: string) =>
  ensure(Object.keys(o).sort().join(" ") === s);
const urduOnly =
  enabled && import.meta.env.VITE_FOUNDER_WRITTEN_SET === "urdu-base-v2";
const ten =
  enabled && import.meta.env.VITE_FOUNDER_WRITTEN_SET === "private-ten-v1";
const expanded =
  ten ||
  (enabled && import.meta.env.VITE_FOUNDER_WRITTEN_SET === "private-eight-v1");
const combined =
  expanded ||
  (enabled && import.meta.env.VITE_FOUNDER_WRITTEN_SET === "private-five-v1");
const pairCount = ten ? 10 : expanded ? 8 : combined ? 5 : urduOnly ? 1 : 2;
const allowed = (c: string) =>
  combined
    ? [
        "g1-science",
        "g1-pakistan-studies",
        "g1-urdu",
        "g2-science",
        "g4-mathematics",
        ...(ten ? ["g5-mathematics", "g6-mathematics"] : []),
        ...(expanded ? ["g2-mathematics", "g3-mathematics", "g3-science"] : []),
      ].includes(c)
    : urduOnly
      ? c === "g1-urdu"
      : (enabled &&
        import.meta.env.VITE_FOUNDER_WRITTEN_SET === "grade1-review-v2"
          ? ["g1-science", "g1-pakistan-studies"]
          : ["g2-science", "g4-mathematics"]
        ).includes(c);
function policy() {
  ensure(enabled);
  const p: { pin: string; pairs: Pair[]; version?: number } = json(
    utf(import.meta.env.VITE_FOUNDER_SIDECARS),
  );
  ensure(
    (combined
      ? p.version === 1 &&
        !Object.hasOwn(p, "pin") &&
        new Set(p.pairs.map((a) => a.pin)).size === pairCount &&
        new Set(p.pairs.map((a) => a.base)).size === pairCount &&
        new Set(p.pairs.map((a) => a.target)).size === pairCount
      : p.pin !== privatePolicy?.pin && /^[\w-]{43}$/.test(p.pin)) &&
      p.pairs.length === pairCount &&
      new Set(p.pairs.map((x) => x.course)).size === pairCount,
  );
  for (const a of p.pairs)
    ensure(
      (!combined ||
        (typeof a.pin === "string" &&
          a.pin !== privatePolicy?.pin &&
          /^[\w-]{43}$/.test(a.pin) &&
          enc(dec(a.pin)) === a.pin)) &&
        allowed(a.course) &&
        hex(a.base) &&
        hex(a.target) &&
        Number.isSafeInteger(a.bytes) &&
        a.bytes > 0 &&
        a.bytes <= 32 * 1048576,
    );
  return p;
}
export function validate(
  h: Header,
  b: Book,
  p: Pair,
  target: string,
  expires: number,
) {
  const baseUpdate = h.course === "g1-urdu";
  exact(
    h,
    baseUpdate
      ? "base book course device locale revision scope units until"
      : "base course device locale revision scope units until",
  );
  ensure(
    h.scope ===
      (baseUpdate ? "founder-urdu-base-v2" : "founder-urdu-pages-v1") &&
      h.locale === "ur" &&
      h.revision === (baseUpdate ? 2 : 1) &&
      hex(target) &&
      h.device === target &&
      h.until === expires &&
      expires > Date.now() / 1000 &&
      h.course === b.course &&
      allowed(b.course) &&
      h.course === p.course &&
      h.base === p.base &&
      hex(p.base) &&
      Array.isArray(h.units) &&
      h.units.length === b.units.length &&
      h.units.length <= 13,
  );
  const images: Pic[] = [];
  for (const [i, u] of h.units.entries()) {
    const base = b.units[i];
    exact(u, "files id lessons manifest title");
    ensure(
      base.id === u.id &&
        hex(u.manifest) &&
        u.title.trim() &&
        u.lessons.length === (baseUpdate ? 0 : base.pages.length) &&
        u.files.length === 8,
    );
    for (const [j, l] of u.lessons.entries()) {
      exact(l, "body en id label");
      ensure(
        l.id === base.pages[j].id &&
          l.en === base.pages[j].hashes.en &&
          l.label.trim() &&
          l.body.trim() &&
          !base.pages[j].body.ur,
      );
    }
    let size = 0;
    for (const [j, f] of u.files.entries()) {
      exact(f, "id images original");
      ensure(
        f.id === (j ? "homework-" + j : "notes") &&
          hex(f.original) &&
          Array.isArray(f.images) &&
          f.images.length >= 1 &&
          f.images.length <= (j ? 1 : 8),
      );
      for (const pic of f.images) {
        exact(pic, "bytes sha");
        ensure(
          hex(pic.sha) &&
            Number.isInteger(pic.bytes) &&
            pic.bytes > 32 &&
            pic.bytes <= 2097152,
        );
        size += pic.bytes;
        images.push(pic);
      }
    }
    ensure(size <= 8388608);
  }
  return images;
}
const db = () =>
  openDB("ema-practice-media", 1, {
    upgrade(d) {
      d.createObjectStore("assets");
    },
  });
const aes = (e: Extra) =>
  crypto.subtle.importKey("raw", dec(e.key), "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
type Address = Pick<Extra, "id" | "target">;
function id(e: Address, i: number) {
  return "ur/" + e.id + "/" + e.target + "/" + i;
}
export async function discardExtra(e?: Address) {
  if (!e) return;
  ensure(/^[A-Za-z0-9_-]{32}$/.test(e.id) && hex(e.target));
  const d = await db();
  try {
    const t = d.transaction("assets", "readwrite");
    await t.store.delete(
      IDBKeyRange.bound(id(e, 0), id(e, 0).slice(0, -1) + ":"),
    );
    await t.done;
  } finally {
    d.close();
  }
}
async function check(pic: Pic, data: ArrayBuffer) {
  const v = new DataView(data);
  ensure(
    data.byteLength === pic.bytes &&
      (await hash(new Uint8Array(data))) === pic.sha &&
      v.getUint32(0) === 0x89504e47 &&
      v.getUint32(4) === 0x0d0a1a0a &&
      v.getUint32(12) === 0x49484452 &&
      v.getUint32(16) === 1024 &&
      v.getUint32(20) === 1448,
  );
}
export async function stagePages(
  e: Extra,
  file: Blob,
  offset: number,
  images: Pic[],
  signal: AbortSignal,
  progress: (n: number) => void,
) {
  ensure(offset + images.reduce((n, p) => n + p.bytes, 0) === file.size);
  const available = await globalThis.navigator?.storage?.estimate?.();
  if (available?.quota)
    ensure(
      available.quota - (available.usage ?? 0) > file.size * 1.25 + 2097152,
    );
  const d = await db();
  try {
    const key = await aes(e);
    for (const [i, pic] of images.entries()) {
      signal.throwIfAborted();
      const data = await file.slice(offset, offset + pic.bytes).arrayBuffer();
      await check(pic, data);
      const iv = random(12),
        address = id(e, i);
      const cipher = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv, additionalData: utf(address) },
        key,
        data,
      );
      await d.put("assets", { iv, cipher }, address);
      offset += pic.bytes;
      progress(offset);
    }
    signal.throwIfAborted();
  } catch (error) {
    await discardExtra(e);
    throw error;
  } finally {
    d.close();
  }
}
export async function pageBlob(e: Extra, pic: Pic) {
  const i = e.header.units
    .flatMap((u) => u.files.flatMap((f) => f.images))
    .indexOf(pic);
  ensure(i >= 0 && e.header.until > Date.now() / 1000);
  const d = await db(),
    address = id(e, i);
  try {
    const row = await d.get("assets", address);
    const data = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: row.iv, additionalData: utf(address) },
      await aes(e),
      row.cipher,
    );
    await check(pic, data);
    return new Blob([data], { type: "image/png" });
  } finally {
    d.close();
  }
}
export async function installExtra(
  v: Vault,
  file: File,
  signal: AbortSignal,
  progress: (n: number) => void,
) {
  const p = policy();
  ensure(v.state.localOnly && file.size <= 33554432);
  await (await import("./founderDevice.ts")).authorizeDevice(false);
  const prefix = new DataView(await file.slice(0, 8).arrayBuffer()),
    end = 8 + prefix.getUint32(4);
  ensure(
    prefix.getUint32(0) === 0x55525031 && end <= 262144 && end < file.size,
  );
  const raw = new Uint8Array(await file.slice(8, end).arrayBuffer()),
    target = await hash(raw);
  const pair = p.pairs.find((a) => a.target === target);
  ensure(pair && pair.bytes === file.size);
  const body = raw.slice(64),
    key = await crypto.subtle.importKey(
      "raw",
      dec(combined ? pair.pin! : p.pin),
      "Ed25519",
      false,
      ["verify"],
    );
  ensure(await crypto.subtle.verify("Ed25519", key, raw.slice(0, 64), body));
  const h: Header = json(body),
    old = v.state.books[pair.course];
  const index = await loadIndex();
  ensure(
    old?.digest === pair.base &&
      !old.extra &&
      old.practicePin === privatePolicy?.pin &&
      index.entries.some(
        (x) => x.course === pair.course && x.manifest === pair.base,
      ),
  );
  if (pair.course === "g1-urdu")
    await verifyUrduBase(old.data, h.book, h.units);
  const images = validate(h, old.data, pair, device, until);
  const e = { header: h, target, key: enc(random(32)), id: enc(random(24)) };
  return writePages(v, e, file, end, images, signal, progress);
}

// Called only after signed admission. Staging never mutates the active book.
async function writePages(
  v: Vault,
  e: Extra,
  file: Blob,
  end: number,
  images: Pic[],
  signal: AbortSignal,
  progress: (n: number) => void,
) {
  const h = e.header;
  function check(s: Vault["state"]) {
    signal.throwIfAborted();
    const current = s.books[h.course];
    ensure(
      s.localOnly &&
        current?.digest === h.base &&
        !current.extra &&
        h.revision > (s.writtenFloor?.[h.course] ?? 0) &&
        h.until > Date.now() / 1000,
    );
    return current;
  }
  await v.edit((s) => {
    check(s);
    ensure(!s.pendingPages);
    s.pendingPages = { id: e.id, target: e.target };
  });
  try {
    await stagePages(e, file, end, images, signal, progress);
    await v.edit((s) => {
      const current = check(s);
      ensure(s.pendingPages?.id === e.id && s.pendingPages.target === e.target);
      current.extra = e;
      (s.writtenFloor ??= {})[h.course] = h.revision;
      delete s.pendingPages;
    });
  } catch (error) {
    // If activation returned an ambiguous storage error, first claim the
    // pending sequence. A failed claim leaves recovery to a fresh unlock.
    await v.edit((s) => {
      ensure(s.pendingPages?.id === e.id);
    });
    await discardExtra(e);
    await v.edit((s) => {
      ensure(s.pendingPages?.id === e.id);
      delete s.pendingPages;
    });
    throw error;
  }
}
export function overlay(b: Vault["state"]["books"][string]) {
  const e = b.extra;
  if (!e || !enabled) return;
  const p = policy().pairs.find(
    (a) =>
      a.course === b.data.course &&
      a.base === b.digest &&
      a.target === e.target,
  );
  if (!p) return;
  validate(e.header, b.data, p, device, until);
  if (b.data.course === "g1-urdu") {
    const book = e.header.book!;
    return {
      ...book,
      units: book.units.map((u, i) => ({
        ...u,
        label: { ur: e.header.units[i].title },
        pages: u.pages.map((page, j) => ({
          ...page,
          label: { ur: page.label.ur || "سبق " + (j + 1) },
        })),
      })),
    };
  }
  return {
    ...b.data,
    units: b.data.units.map((u, i) => {
      const t = e.header.units[i];
      return {
        ...u,
        label: { ...u.label, ur: t.title },
        pages: u.pages.map((l, j) => ({
          ...l,
          body: { ...l.body, ur: t.lessons[j].body },
          label: { ...l.label, ur: t.lessons[j].label },
        })),
      };
    }),
  };
}

// A new book signed against an immutable legacy base. Keep the old pointer
// for legacy media verification and activate the new reader atomically.
export async function verifyUrduBase(
  base: Book,
  book: Book | undefined,
  units: Unit[],
) {
  ensure(
    book &&
      book.course === "g1-urdu" &&
      book.revision === 2 &&
      base.revision === 1 &&
      (await hash(JSON.stringify(base))) ===
        "1c8f6437bd0c4a5e050bbbaa245b8d0c1ddb4be2bb795b4faf178ac3c6559a5c" &&
      (await hash(JSON.stringify(book))) ===
        "a11cfb5203d74301a18bb2c7b4972d64d404e6e1854b44cab138571ffde610f2" &&
      (await hash(JSON.stringify(units))) ===
        "3ccb24afebf3a7a7dacbc6d220c76070e9a51ff3d54a474c330dbdf1a0c82907" &&
      book.units.length === 12 &&
      units.length === 12,
  );
  let kept = 0,
    total = 0;
  for (const [i, u] of book.units.entries()) {
    const old = base.units[i];
    ensure(
      u.id === old.id &&
        u.id === units[i].id &&
        u.pages.length === (i < 9 ? 2 : 3),
    );
    for (const p of old.pages) {
      ensure(
        JSON.stringify(u.pages.find((x) => x.id === p.id)) ===
          JSON.stringify(p),
      );
      kept++;
    }
    for (const p of u.pages) {
      ensure(
        Object.keys(p.body).join() === "ur" &&
          p.body.ur &&
          p.hashes.ur === (await hash(p.body.ur)),
      );
      total++;
    }
  }
  ensure(kept === 8 && total === 27);
}
