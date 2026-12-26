import { json, verify } from "./packages.ts";
import { checkBook, type Book } from "./reader.ts";
import { dec, enc, ensure, hash, type Vault } from "./vault.ts";

// Only complete, explicitly approved public readers. No API or school signer.
export type PracticePolicy = { pin: string; manifests: string[] };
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
  file: Blob,
  policy: PracticePolicy,
) {
  ensure(v.state.localOnly && file.size > 0 && file.size <= maxImport);
  const pack = json(new Uint8Array(await file.arrayBuffer()));
  fields(pack, "manifest signature course");
  ensure(typeof pack.manifest === "string" && pack.manifest.length <= 90000);
  const raw = unpack(pack.manifest),
    digest = await hash(raw);
  ensure(
    approved(policy, digest) && /^[A-Za-z0-9_-]{86}$/.test(pack.signature),
  );
  ensure(unpack(pack.signature).length === 64);
  const { course, scope } = json(raw);
  ensure(
    scope === "public-practice-v1" &&
      /^g[1-6]-(english|mathematics|science|urdu|pakistan-studies|computer-science)$/.test(
        course,
      ),
  );
  const m = await verify(raw, pack.signature, policy.pin, course);
  fields(
    m,
    "schema keyId locale revision course minimumReader files units scope",
  );
  const f = m.files[0];
  fields(f, "path sha256 mime bytes rightsExpiry");
  ensure(
    m.files.length === 1 &&
      f.path === "course.json" &&
      f.mime === "application/json",
  );
  const bytes = unpack(pack.course);
  ensure(bytes.length === f.bytes && (await hash(bytes)) === f.sha256);
  const book: Book = json(bytes);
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
    fields(u, "id label pages programs practice");
    ensure(
      Array.isArray(u.programs) &&
        !u.programs.length &&
        (!("practice" in u) || Array.isArray(u.practice)),
    );
    for (const p of u.pages) {
      fields(p, "id label body hashes");
      ensure(Object.keys(p.hashes).length === Object.keys(p.body).length);
    }
    for (const r of u.practice ?? []) {
      fields(r, "id prompt tiles take solution hint explain");
      ensure(
        Array.isArray(r.tiles) &&
          Array.isArray(r.solution) &&
          Object.keys(r.prompt).length > 0,
      );
    }
  }
  await checkBook(book);
  await v.edit((d) => {
    ensure(d.localOnly && m.revision > (d.books[course]?.data.revision ?? 0));
    d.books[course] = {
      practicePin: policy.pin,
      data: book,
      digest,
      expires: f.rightsExpiry,
      files: {},
    };
  });
  return course;
}
