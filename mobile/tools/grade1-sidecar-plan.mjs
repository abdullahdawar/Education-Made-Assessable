// Read-only source/derivative join. No signer, session or runtime allowlist.
import assert from "node:assert/strict";
import { readFileSync as read } from "node:fs";
import { createHash } from "node:crypto";
import { dirname } from "node:path";
export function grade1Plans(a, ledger, urduOnly = false) {
  const plans = new Map();
  const base = a + "/output/local/",
    sha = (x) => createHash("sha256").update(x).digest("hex");
  const projection = read(base + "g1-urdu-review-v2.json"),
    pages = read(ledger + "/pages");
  assert.equal(
    sha(projection),
    "bc1d387340486439c6584c510c250639732eb315cf9af6acc70efdc9f7114fac",
  );
  assert.equal(
    sha(pages),
    "2fe3d3f59850dec1b0953e5911a116c21be3581fa756d38a8539772187889a2c",
  );
  const rows = JSON.parse(read(ledger + "/rows"));
  const images = new Map();
  for (const line of pages.toString().trim().split("\n")) {
    const [src, n, size, h] = line.split(" ");
    if (!images.has(src)) images.set(src, []);
    const list = images.get(src);
    assert.equal(+n, list.length + 1);
    list.push({ bytes: +size, sha: h });
  }
  for (const c of JSON.parse(projection).courses) {
    const path = base + "ema-templates/" + c.course + "/",
      raw = read(path + "course.json"),
      book = JSON.parse(raw);
    assert.equal(c.book, sha(raw));
    assert.equal(c.manifest, sha(read(path + "manifest.invalid.json")));
    assert.equal(book.units.length, c.units.length);
    const units = c.units.map((u, i) => {
      const b = book.units[i];
      assert.equal(u.id, b.id);
      const entries = rows.filter(
        (r) => r.course === c.course && r.unit === u.id && r.kind === "draft",
      );
      assert.equal(entries.length, 8);
      const dir = dirname(entries[0].path) + "/";
      assert(dir.startsWith(base + "urdu-"));
      assert.equal(sha(read(dir + "manifest.json")), u.sourceManifest);
      const written = read(dir + "written.json");
      assert.equal(sha(written), u.hashes.written);
      const files = entries.map((r, j) => {
        const id = j ? "homework-" + j : "notes";
        assert.equal(r.manifest, u.sourceManifest);
        assert.equal(r.sha, u.hashes[id]);
        assert.equal(r.sha, sha(read(dir + id + ".pdf")));
        const list = images.get(r.sha);
        assert(list.length > 0 && list.length <= (j ? 1 : 8));
        return { id, original: r.sha, images: list };
      });
      if (c.course !== "g1-urdu") {
        assert.equal(b.pages.length, u.lessons.length);
        for (const [j, l] of u.lessons.entries()) {
          const p = b.pages[j];
          assert.equal(l.id, p.id);
          assert.equal(l.en, p.hashes.en);
          assert.equal(l.en, sha(p.body.en));
          assert(l.body.trim() && l.label.trim() && !p.body.ur);
        }
      }
      return {
        id: b.id,
        title: JSON.parse(written).title,
        manifest: u.sourceManifest,
        lessons: u.lessons,
        files,
      };
    });
    const pics = units.flatMap((u) => u.files.flatMap((f) => f.images));
    if (c.course === "g1-urdu") {
      assert.equal(
        sha(JSON.stringify(c.reviewRevision)),
        "a11cfb5203d74301a18bb2c7b4972d64d404e6e1854b44cab138571ffde610f2",
      );
      let originals = 0,
        total = 0;
      for (const [i, b] of book.units.entries()) {
        const u = c.reviewRevision.units[i];
        assert.equal(u.id, b.id);
        for (const p of b.pages) {
          assert.deepEqual(
            u.pages.find((q) => q.id === p.id),
            p,
          );
          originals++;
        }
        for (const p of u.pages) {
          assert.deepEqual(Object.keys(p.body), ["ur"]);
          assert.equal(p.hashes.ur, sha(p.body.ur));
          total++;
        }
      }
      assert.deepEqual([originals, total], [8, 27]);
      if (urduOnly)
        plans.set(
          c.course,
          units.map((u) => ({ ...u, lessons: [] })),
        );
      console.log(
        c.course,
        "base revision held",
        originals,
        total,
        pics.length,
      );
      continue;
    }
    const bytes = Buffer.from(JSON.stringify(units));
    if (!urduOnly) plans.set(c.course, units);
    console.log(
      c.course,
      units.length,
      units.flatMap((u) => u.lessons).length,
      pics.length,
      pics.reduce((n, p) => n + p.bytes, 0),
      bytes.length,
      sha(bytes),
    );
  }

  return plans;
}
if (process.argv[1] === new URL(import.meta.url).pathname)
  grade1Plans(...process.argv.slice(2));
