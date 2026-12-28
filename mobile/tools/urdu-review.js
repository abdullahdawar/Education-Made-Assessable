// Only copied into an isolated founder-urdu simulator build. No public importer.
import { ensure, dec, hash } from "../src/vault.ts";
export async function review(raw, policy, target) {
  ensure(raw.length < 2000000 && (await hash(raw)) === policy.hash);
  const key = await crypto.subtle.importKey(
    "raw",
    dec(policy.pin),
    "Ed25519",
    false,
    ["verify"],
  );
  ensure(
    await crypto.subtle.verify("Ed25519", key, dec(policy.signature), raw),
  );
  const p = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(raw));
  const fields = (v, list) => ensure(Object.keys(v).sort().join(" ") === list);
  fields(p, "course digest files locale pages scope target unit until");
  ensure(
    p.scope === "founder-written-ur-v1" &&
      p.locale === "ur" &&
      p.course === "g4-mathematics" &&
      p.unit === "numbers-above-and-below-zero" &&
      p.digest ===
        "4b200b94fd0940876ec73f5789dd8edf22ad7ad9b26e1eecebfcb52e01d7d533",
  );
  const now = Date.now() / 1000;
  ensure(
    /^[0-9a-f]{64}$/.test(target) &&
      target === p.target &&
      Number.isInteger(p.until) &&
      p.until > now &&
      p.until <= now + 3600,
  );
  ensure(p.pages.length === 3 && p.files.length === 8);
  for (const [i, page] of p.pages.entries()) {
    fields(page, "body hashes id label");
    ensure(
      page.id ===
        ["numbers-in-context", "bundle-exchanges", "step-across-zero"][i],
    );
    for (const f of [page.body, page.label, page.hashes]) fields(f, "en ps ur");
    for (const lang of ["en", "ps", "ur"])
      ensure(
        page.body[lang].trim() &&
          page.label[lang].trim() &&
          (await hash(page.body[lang])) === page.hashes[lang],
      );
  }
  for (const [i, f] of p.files.entries()) {
    fields(f, "id images original");
    ensure(
      f.id === (i ? "homework-" + i : "notes") &&
        f.original === policy.originals[i] &&
        f.images.length === (i ? 1 : 6),
    );
    for (const image of f.images) {
      fields(image, "data sha256");
      const bytes = dec(image.data);
      ensure(
        (await hash(bytes)) === image.sha256 &&
          bytes.slice(0, 8).join() === "137,80,78,71,13,10,26,10",
      );
      const view = new DataView(bytes.buffer);
      for (const offset of [16, 20])
        ensure(view.getUint32(offset) > 0 && view.getUint32(offset) <= 1500);
    }
  }
  return p;
}
