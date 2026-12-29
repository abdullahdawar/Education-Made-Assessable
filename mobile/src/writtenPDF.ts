import { openDB } from "idb";
import { batch, device, until, privatePolicy } from "./founder.ts";
import { hash, dec, random, utf, ensure, type Vault } from "./vault.ts";
import { overlay, type Extra } from "./sidecar.ts";
import { privateWrittenSet } from "./privateWrittenSet.ts";

type Bridge = {
  postMessage(data: {
    bytes: string;
    page: number;
    count: number;
  }): Promise<unknown>;
};
export const writtenPDF =
  batch &&
  import.meta.env.VITE_FOUNDER_WRITTEN_SET === "private-seventeen-v1" &&
  import.meta.env.VITE_FOUNDER_WRITTEN_PDF === "written-originals-v1"
    ? (
        window as Window & {
          webkit?: { messageHandlers?: { emaWrittenOriginalV1?: Bridge } };
        }
      ).webkit?.messageHandlers?.emaWrittenOriginalV1
    : undefined;
export const writtenPin =
  "9c8b3081bcef23b445f2fcc654678e5fa2cef0224a6d4adcf6f869f7aec192a1";
type Doc = Extra["header"]["units"][number]["files"][number];
type Entry = { e: Extra; unit: string; doc: Doc };
const max = 98817;
const db = () =>
  openDB("ema-practice-media", 1, {
    upgrade(d) {
      d.createObjectStore("assets");
    },
  });
const key = (e: Extra) =>
  crypto.subtle.importKey("raw", dec(e.key), "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
// The 0/ subdirectory sorts inside discardExtra's existing [0, :) range.
// It cannot collide with a decimal preview page number.
function binding({ e, unit, doc }: Entry, size: number) {
  const h = e.header;
  ensure(
    h.until > Date.now() / 1000 &&
      h.locale === "ur" &&
      size >= 8 &&
      size <= max &&
      doc.images.length > 0 &&
      doc.images.length <= 8 &&
      h.units.find((u) => u.id === unit)?.files.includes(doc),
  );
  const id =
    "ur/" + e.id + "/" + e.target + "/0/written-original-v1/" + doc.original;
  return {
    id,
    aad: utf(
      JSON.stringify([
        id,
        h.course,
        h.base,
        h.device,
        h.until,
        h.revision,
        unit,
        doc.id,
        size,
        doc.images.length,
      ]),
    ),
  };
}
function active(v: Vault, e: Extra) {
  const b = v.state.books[e.header.course];
  ensure(
    v.state.localOnly &&
      b?.digest === e.header.base &&
      b.extra?.id === e.id &&
      b.extra.target === e.target &&
      b.extra.key === e.key &&
      b.practicePin === privatePolicy?.pin &&
      b.expires! > Date.now() / 1000 &&
      e.header.device === device &&
      e.header.until === until &&
      e.header.until > Date.now() / 1000 &&
      v.state.writtenFloor?.[e.header.course] === e.header.revision,
  );
}
export async function saveWrittenFile(
  file: File,
  entries: Map<string, Entry>,
  sizes: Map<string, number>,
  guard: (e: Extra) => void,
) {
  ensure(
    file.type === "application/pdf" &&
      /\.pdf$/i.test(file.name) &&
      file.size >= 8 &&
      file.size <= max,
  );
  const raw = new Uint8Array(await file.arrayBuffer()),
    digest = await hash(raw),
    entry = entries.get(digest);
  ensure(
    entry &&
      entry.doc.original === digest &&
      raw.length === file.size &&
      raw.length === sizes.get(digest) &&
      new TextDecoder().decode(raw.subarray(0, 5)) === "%PDF-",
  );
  guard(entry.e);
  const { id, aad } = binding(entry, raw.length),
    iv = random(12);
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: aad },
    await key(entry.e),
    raw,
  );
  const store = await db();
  try {
    guard(entry.e);
    await store.put("assets", { iv, cipher }, id);
    entries.delete(digest);
  } finally {
    store.close();
  }
}
export async function importWrittenFiles(
  v: Vault,
  files: File[],
  signal: AbortSignal,
  progress: (n: number) => void,
) {
  ensure(writtenPDF && files.length > 0 && files.length <= 1264);
  await (await import("./founderDevice.ts")).authorizeDevice(false);
  const entries = new Map<string, Entry>();
  for (const c of privateWrittenSet("private-seventeen-v1")!) {
    const b = v.state.books[c];
    ensure(b?.extra && b.data.course === c && overlay(b));
    active(v, b.extra);
    for (const u of b.extra.header.units)
      for (const doc of u.files) {
        ensure(!entries.has(doc.original));
        entries.set(doc.original, { e: b.extra, unit: u.id, doc });
      }
  }
  const lengths = import.meta.env.VITE_FOUNDER_WRITTEN_LENGTHS.split(",").map(
    Number,
  );
  const sizes = new Map<string, number>();
  const lines = [...entries.keys()].sort().map((digest, i) => {
    const n = lengths[i];
    ensure(Number.isSafeInteger(n) && n >= 8 && n <= max);
    sizes.set(digest, n);
    return [digest, n, entries.get(digest)!.doc.images.length].join(" ");
  });
  ensure(
    entries.size === 1264 &&
      lengths.length === 1264 &&
      (await hash(lines.join("\n"))) === writtenPin,
  );
  let n = 0;
  for (const file of files) {
    signal.throwIfAborted();
    await saveWrittenFile(file, entries, sizes, (e) => {
      signal.throwIfAborted();
      active(v, e);
    });
    progress(++n);
  }
}
export async function readWrittenFile(entry: Entry) {
  const { doc, e } = entry;
  const store = await db();
  try {
    const row = await store.get("assets", binding(entry, 8).id);
    ensure(row && row.cipher.byteLength <= max + 16);
    const { aad } = binding(entry, row.cipher.byteLength - 16);
    const raw = new Uint8Array(
      await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: row.iv, additionalData: aad },
        await key(e),
        row.cipher,
      ),
    );
    ensure((await hash(raw)) === doc.original);
    return raw;
  } finally {
    store.close();
  }
}
export async function renderWrittenFile(v: Vault, entry: Entry, page: number) {
  ensure(
    writtenPDF &&
      Number.isInteger(page) &&
      page >= 1 &&
      page <= entry.doc.images.length,
  );
  active(v, entry.e);
  const raw = await readWrittenFile(entry);
  let binary = "";
  for (let i = 0; i < raw.length; i += 8192)
    binary += String.fromCharCode(...raw.subarray(i, i + 8192));
  const result = await writtenPDF.postMessage({
    bytes: btoa(binary),
    page,
    count: entry.doc.images.length,
  });
  active(v, entry.e);
  ensure(
    typeof result === "string" &&
      result.startsWith("iVBORw0KGgo") &&
      result.length <= 2796204,
  );
  return "data:image/png;base64," + result;
}
