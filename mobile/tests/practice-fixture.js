import { generateKeyPairSync, sign, createHash } from "node:crypto";
const encode = (b) => Buffer.from(b).toString("base64url");
const hash = (b) => createHash("sha256").update(b).digest("hex");
export function signer() {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const pin = publicKey.export({ format: "jwk" }).x;
  const locale = (en) => ({ en });
  function make(revision = 1, change = () => {}) {
    const course = "g2-science";
    const book = {
      mode: "reader",
      title: "Garden lab",
      course,
      revision,
      units: ["seeds", "leaves"].map((id) => {
        const body = { en: "Look at the " + id + ".", ur: "پودا" };
        return {
          id,
          label: locale(id),
          programs: [],
          pages: [
            {
              id: "read",
              label: locale("Garden " + id),
              body,
              hashes: { en: hash(body.en), ur: hash(body.ur) },
            },
          ],
          practice: [
            {
              id: "pick",
              prompt: locale("Pick green."),
              tiles: [locale("Green"), locale("Blue")],
              take: 1,
              solution: [0],
              hint: locale("Think of a leaf."),
              explain: locale("Leaves can be green."),
            },
          ],
        };
      }),
    };
    const manifest = {
      schema: 1,
      scope: "public-practice-v1",
      minimumReader: 1,
      keyId: "pilot",
      locale: "mul",
      course,
      revision,
      units: book.units.map((u) => ({ id: u.id, forms: [] })),
      files: [
        {
          path: "course.json",
          mime: "application/json",
          rightsExpiry: Math.floor(Date.now() / 1000) + 365 * 86400,
        },
      ],
    };
    change(book, manifest);
    const bytes = Buffer.from(JSON.stringify(book));
    Object.assign(manifest.files[0], {
      sha256: hash(bytes),
      bytes: bytes.length,
    });
    const raw = Buffer.from(JSON.stringify(manifest));
    return {
      digest: hash(raw),
      pack: {
        manifest: encode(raw),
        signature: encode(sign(null, raw, privateKey)),
        course: encode(bytes),
      },
    };
  }
  return { pin, make };
}
