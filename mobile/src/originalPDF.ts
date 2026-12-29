import { batch, until } from "./founder.ts";
import { ensure, hash } from "./vault.ts";
import {
  writeOriginal,
  readOriginal,
  type Asset,
  type Media,
} from "./practiceMedia.ts";

type Bridge = {
  postMessage(data: {
    bytes: string;
    page: number;
    count: number;
  }): Promise<unknown>;
};
export const originalBridge =
  batch && import.meta.env.VITE_FOUNDER_PDF === "legacy-ur-v1"
    ? (
        window as Window & {
          webkit?: { messageHandlers?: { emaOriginalPage?: Bridge } };
        }
      ).webkit?.messageHandlers?.emaOriginalPage
    : undefined;
export const originalDigest =
  "fbd595c544042851653e8dfafc16ebc7363318072a7bea944aa56884258b2880";
type Entry = { media: Media; asset: Asset };
export function eligiblePDF(course: string, a: Asset) {
  return (
    /^g[2-6]-urdu$/.test(course) &&
    a.locale === "ur" &&
    a.clearance === "founder-device" &&
    (a.binding === "unit" || a.binding === "worksheet") &&
    a.number === 1 &&
    !!a.original &&
    /^[a-f0-9]{64}$/.test(a.original)
  );
}
export async function acceptOriginal(
  file: File,
  entries: Map<string, Entry>,
  deadline: number,
) {
  ensure(
    file.type === "application/pdf" &&
      /\.pdf$/i.test(file.name) &&
      file.size > 8 &&
      file.size <= 98304 &&
      Date.now() / 1000 < deadline,
  );
  const bytes = new Uint8Array(await file.arrayBuffer());
  ensure(
    bytes.length === file.size &&
      new TextDecoder().decode(bytes.subarray(0, 5)) === "%PDF-",
  );
  const digest = await hash(bytes),
    entry = entries.get(digest);
  ensure(
    entry &&
      entry.asset.original === digest &&
      entry.asset.rightsExpiry >= deadline,
  );
  return { entry, bytes, digest };
}
export async function importOriginals(
  books: { data: { course: string }; media?: Media }[],
  files: File[],
  progress: (n: number) => void,
) {
  ensure(originalBridge && files.length > 0 && files.length <= 368);
  await (await import("./founderDevice.ts")).authorizeDevice(false);
  const entries = new Map<string, Entry>();
  for (const { data, media } of books) {
    if (!media) continue;
    for (const asset of media.assets)
      if (eligiblePDF(data.course, asset)) {
        ensure(!entries.has(asset.original!));
        entries.set(asset.original!, { media, asset });
      }
  }
  ensure(
    entries.size === 368 &&
      (await hash([...entries.keys()].sort().join("\n"))) === originalDigest,
  );
  let n = 0;
  for (const file of files) {
    const { entry, bytes, digest } = await acceptOriginal(file, entries, until);
    await writeOriginal(entry.media, entry.asset, bytes);
    entries.delete(digest);
    progress(++n);
  }
}
export async function renderOriginal(media: Media, a: Asset, page: number) {
  ensure(
    originalBridge &&
      until > Date.now() / 1000 &&
      a.count &&
      page >= 1 &&
      page <= a.count,
  );
  const bytes = await readOriginal(media, a);
  let raw = "";
  for (let offset = 0; offset < bytes.length; offset += 8192)
    raw += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  const result = await originalBridge.postMessage({
    bytes: btoa(raw),
    page,
    count: a.count,
  });
  ensure(
    typeof result === "string" &&
      result.startsWith("iVBORw0KGgo") &&
      result.length <= 2796204 &&
      until > Date.now() / 1000,
  );
  return "data:image/png;base64," + result;
}
