import {
  canonical,
  reviewable,
  maxCourses,
  maxTransport,
  maxCatalogBytes,
} from "./courseRegistry.ts";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex } from "@noble/hashes/utils.js";
import { openDB } from "idb";
import {
  approved,
  importPractice,
  type PracticePolicy,
} from "./localPractice.ts";
import { json } from "./packages.ts";
import { deadline, limit, retryAfter } from "./retry.ts";
import { dec, enc, ensure, random, utf, type Vault } from "./vault.ts";

export type Offer = {
  course: string;
  revision: number;
  expires: number;
  sha256: string;
  manifestSha256: string;
  bytes: number;
};
type Report = (message: string) => void;
const MiB = 1048576,
  chunk = MiB,
  hex = /^[a-f0-9]{64}$/;
export function originOK(origin: string) {
  try {
    return origin.startsWith("https://") && new URL(origin).origin === origin;
  } catch {
    return false;
  }
}
function valid(a: Offer) {
  ensure(
    Object.keys(a).sort().join(" ") ===
      "bytes course expires manifestSha256 revision sha256" &&
      canonical(a.course) &&
      typeof a.sha256 === "string" &&
      hex.test(a.sha256) &&
      typeof a.manifestSha256 === "string" &&
      hex.test(a.manifestSha256) &&
      Number.isSafeInteger(a.revision) &&
      a.revision > 0 &&
      Number.isSafeInteger(a.expires) &&
      Number.isSafeInteger(a.bytes) &&
      a.bytes >= 8 &&
      a.bytes <= maxTransport,
  );
}
export function eligible(v: Vault, p: PracticePolicy, a: Offer) {
  const removed = v.state.removed?.[a.course];
  return (
    v.state.localOnly &&
    reviewable(a.course) &&
    approved(p, a.manifestSha256) &&
    a.expires > Date.now() / 1000 + 180 * 86400 &&
    a.revision > (v.state.books[a.course]?.data.revision ?? 0) &&
    (!removed ||
      a.revision > removed.revision ||
      (a.revision === removed.revision && removed.digest === a.manifestSha256))
  );
}
class Invalid extends Error {}
function requireValid(ok: unknown): asserts ok {
  if (!ok) throw new Invalid();
}
const waitKey = "ema.practice.cooldown";
let after = 0;
async function wait(signal: AbortSignal, report: Report) {
  try {
    after = Math.max(after, Number(localStorage.getItem(waitKey)) || 0);
  } catch {
    /* memory only */
  }
  const ms = after - Date.now();
  if (ms <= 0) return;
  report(
    "Service busy. Retry after " + new Date(after).toLocaleTimeString() + ".",
  );
  if (ms > 120000) throw new Error("Later");
  signal.throwIfAborted();
  await new Promise<void>((resolve, reject) => {
    const id = setTimeout(() => {
      signal.removeEventListener("abort", cancel);
      resolve();
    }, ms);
    function cancel() {
      clearTimeout(id);
      reject(signal.reason);
    }
    signal.addEventListener("abort", cancel, { once: true });
  });
}
function transport(origin: string, signal: AbortSignal, report: Report) {
  ensure(originOK(origin));
  let attempts = 0;
  return async (
    path: string,
    method: string,
    headers: Record<string, string>,
    inspect: (r: Response) => number,
  ) => {
    for (;;) {
      await wait(signal, report);
      signal.throwIfAborted();
      const timeout = AbortSignal.timeout(30000);
      const combined = AbortSignal.any([signal, timeout]);
      let r: Response | undefined;
      try {
        r = await fetch(origin + "/practice/v1/" + path, {
          method,
          headers,
          signal: combined,
          credentials: "omit",
          redirect: "error",
          cache: "no-store",
          referrerPolicy: "no-referrer",
        });
        if (r.status !== 429 && r.status !== 503) {
          const length = inspect(r);
          if (!length) return new Uint8Array(0);
          const reader = r.body?.getReader();
          requireValid(reader);
          const b = new Uint8Array(length);
          let offset = 0;
          try {
            for (;;) {
              const { done, value } = await reader.read();
              if (done) break;
              requireValid(offset + value.length <= length);
              b.set(value, offset);
              offset += value.length;
            }
          } finally {
            reader.releaseLock();
          }
          if (offset === length) return b;
        }
      } catch (e) {
        // Browser fetch cannot distinguish certificate denial from a connection failure.
        // Never automatically retry a failed handshake. A received body can be retried.
        if (signal.aborted || e instanceof Invalid || (!r && !timeout.aborted))
          throw e;
      } finally {
        if (r?.body) await r.body.cancel().catch(() => {});
      }
      after = deadline(retryAfter(r?.headers), attempts++);
      try {
        localStorage.setItem(waitKey, String(after));
      } catch {
        /* memory only */
      }
      if (attempts > limit) throw Error("Retry later");
    }
  };
}
export async function catalog(
  v: Vault,
  p: PracticePolicy,
  origin: string,
  signal: AbortSignal,
  report: Report,
) {
  ensure(v.state.localOnly);
  const data = await transport(origin, signal, report)(
    "catalog",
    "GET",
    {},
    (r) => {
      const n = Number(r.headers.get("Content-Length"));
      requireValid(
        r.status === 200 &&
          r.headers.get("Content-Type") === "application/json" &&
          Number.isSafeInteger(n) &&
          n > 0 &&
          n <= 65536,
      );
      return n;
    },
  );
  const obj = json(data);
  const list: Offer[] = obj.courses;
  ensure(
    Object.keys(obj).join("") === "courses" &&
      Array.isArray(list) &&
      list.length <= maxCourses,
  );
  for (const a of list) valid(a);
  ensure(
    new Set(list.map((a) => a.course)).size === list.length &&
      list.reduce((s, a) => s + a.bytes, 0) <= maxCatalogBytes,
  );
  return list.filter((a) => eligible(v, p, a));
}

// An estimate is advisory. Request no persistent storage permission and
// retain the existing atomic failure path when a WebView has no estimate.
async function checkHeadroom(remaining: number) {
  const store = globalThis.navigator?.storage;
  if (!store?.estimate) return;
  const estimate = await store.estimate().catch(() => undefined);
  if (
    estimate?.quota &&
    estimate.usage !== undefined &&
    estimate.quota - estimate.usage < remaining
  )
    throw new DOMException(
      "Insufficient storage for remaining ranges",
      "QuotaExceededError",
    );
}

export async function download(
  v: Vault,
  p: PracticePolicy,
  origin: string,
  a: Offer,
  signal: AbortSignal,
  report: Report,
) {
  valid(a);
  ensure(eligible(v, p, a));
  const request = transport(origin, signal, report),
    tag = '"' + a.sha256 + '"',
    path = a.course + ".ema";
  if (!v.state.transfer)
    await v.edit((d) => {
      ensure(d.localOnly);
      d.transfer ??= { slot: enc(random(24)), secret: enc(random(32)) };
    });
  const { slot, secret } = v.state.transfer!;
  const key = await crypto.subtle.importKey(
    "raw",
    dec(secret),
    "AES-GCM",
    false,
    ["encrypt", "decrypt"],
  );
  const db = await openDB("ema-partials", 1, {
    upgrade(db) {
      db.createObjectStore("parts");
    },
  });
  const prefix = slot + "/",
    base = prefix + a.sha256 + "/";
  const clear = () =>
    db.delete("parts", IDBKeyRange.bound(prefix, prefix + "~"));
  const metadata = (r: Response, status: number, n: number) => {
    requireValid(
      r.status === status &&
        r.headers.get("ETag") === tag &&
        r.headers.get("Content-Length") === String(n) &&
        r.headers.get("Content-Type") === "application/octet-stream" &&
        r.headers.get("Accept-Ranges") === "bytes",
    );
  };
  async function read(start: number) {
    const id = base + start,
      row = await db.get("parts", id);
    if (!row) return;
    requireValid(
      row.cipher.byteLength === Math.min(chunk, a.bytes - start) + 16,
    );
    try {
      return new Uint8Array(
        await crypto.subtle.decrypt(
          { name: "AES-GCM", iv: row.iv, additionalData: utf(id) },
          key,
          row.cipher,
        ),
      );
    } catch {
      throw new Invalid();
    }
  }
  // Blob-compatible windows over authenticated staging. Never concatenate the course.
  function windowOf(
    start: number,
    stop: number,
  ): import("./practiceMedia.ts").ByteSource {
    return {
      size: stop - start,
      slice: (lo, hi = stop - start) => windowOf(start + lo, start + hi),
      async arrayBuffer() {
        requireValid(
          start >= 0 &&
            stop <= a.bytes &&
            stop >= start &&
            stop - start <= 6 * MiB,
        );
        const result = new Uint8Array(stop - start);
        for (let at = start; at < stop;) {
          const pos = at - (at % chunk),
            part = await read(pos);
          requireValid(part);
          const end = Math.min(stop, pos + part.length);
          result.set(part.subarray(at - pos, end - pos), at - start);
          at = end;
        }
        return result.buffer;
      },
    };
  }
  let remove = false;
  try {
    await request(path, "HEAD", {}, (r) => {
      metadata(r, 200, a.bytes);
      return 0;
    });
    // Only one active staging digest per profile.
    if ((await db.get("parts", prefix)) !== a.sha256) {
      await clear();
      await db.put("parts", a.sha256, prefix);
    }
    const digest = sha256.create();
    let checked = false;
    for (let start = 0; start < a.bytes; start += chunk) {
      signal.throwIfAborted();
      const end = Math.min(a.bytes, start + chunk);
      let bytes = await read(start);
      if (!bytes) {
        if (!checked) {
          await checkHeadroom(a.bytes - start);
          checked = true;
        }
        report("Downloading " + start + " of " + a.bytes + " bytes");
        bytes = await request(
          path,
          "GET",
          { Range: "bytes=" + start + "-" + (end - 1), "If-Range": tag },
          (r) => {
            metadata(r, 206, end - start);
            requireValid(
              r.headers.get("Content-Range") ===
                "bytes " + start + "-" + (end - 1) + "/" + a.bytes,
            );
            return end - start;
          },
        );
        signal.throwIfAborted();
        const id = base + start,
          iv = random(12);
        const cipher = await crypto.subtle.encrypt(
          { name: "AES-GCM", iv, additionalData: utf(id) },
          key,
          bytes,
        );
        await db.put("parts", { cipher, iv }, id);
      }
      digest.update(bytes);
      report(end + " of " + a.bytes + " bytes saved");
    }
    signal.throwIfAborted();
    remove = true;
    requireValid(bytesToHex(digest.digest()) === a.sha256 && eligible(v, p, a));
    report("Checking the signed course…");
    return await importPractice(
      v,
      windowOf(0, a.bytes),
      p,
      (n) => report(n + " media bytes verified"),
      { offer: a, signal },
    );
  } catch (e) {
    if (e instanceof Invalid) remove = true;
    if (signal.aborted) remove = false;
    throw e;
  } finally {
    if (remove) await clear().catch(() => {});
    db.close();
  }
}
