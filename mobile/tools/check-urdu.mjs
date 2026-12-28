import { review } from "./urdu-review.js";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generateKeyPairSync, sign, createHash } from "node:crypto";
const { raw, ...policy } = JSON.parse(readFileSync(process.argv[2]));
const data = Buffer.from(raw, "base64url");
const target = JSON.parse(data).target;
policy.originals = JSON.parse(data).files.map((f) => f.original);
await review(data, policy, target);
await assert.rejects(review(data, policy, "0".repeat(64)));
await assert.rejects(review(data, { ...policy, signature: "" }, target));
const { privateKey, publicKey } = generateKeyPairSync("ed25519");
for (const change of [
  (p) => (p.locale = "ps"),
  (p) => (p.course = "g4-islamiyat"),
  (p) => (p.scope = "public-practice-media-v6"),
  (p) => (p.until = 0),
  (p) => (p.unit = "other"),
  (p) => (p.audio = []),
  (p) => (p.pages[0].body.ur += "!"),
  (p) => p.files.reverse(),
  (p) => (p.files[1].original = p.files[2].original),
  (p) => (p.files[0].images[0].data = "AA"),
]) {
  const p = JSON.parse(data);
  change(p);
  const b = Buffer.from(JSON.stringify(p));
  await assert.rejects(
    review(
      b,
      {
        ...policy,
        pin: publicKey.export({ format: "jwk" }).x,
        signature: sign(null, b, privateKey).toString("base64url"),
        hash: createHash("sha256").update(b).digest("hex"),
      },
      target,
    ),
  );
}
console.log("PASS signed pilot and 12 rejections");
