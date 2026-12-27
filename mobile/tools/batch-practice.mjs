// Only extract public practice slots selected by A's exact retained review.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
const sha = (b) => createHash("sha256").update(b).digest("hex");
const id = (...parts) => JSON.stringify(parts);
export function original(record, r) {
  assert.equal(sha(JSON.stringify(r)), record.source);
  assert.equal(r.id, record.id);
  const optional = !!record.reasons;
  if (optional) {
    assert.deepEqual(record.reasons, ["missing-explanation"]);
    assert(!("explanation" in r) && !("resourceId" in r));
  } else assert(r.explanation);
  const keys = r.choices.map((c) => c.id);
  const answer = Array.isArray(r.answer) ? r.answer : [r.answer];
  assert(
    new Set(keys).size === keys.length && answer.every((x) => keys.includes(x)),
  );
  const row = {
    id: r.id,
    prompt: r.prompt,
    hint: r.hint,
    ...(optional ? {} : { explain: r.explanation }),
    tiles: r.choices.map((c) => c.label),
    take: answer.length,
    solution: answer.map((x) => keys.indexOf(x)),
  };
  if (record.resourceId) {
    assert.equal(r.resourceId, record.resourceId);
    row.resourceId = r.resourceId;
  } else assert(!r.resourceId);
  if (!optional) assert.deepEqual(row, record.row);
  return { ...row, activity: record.activity, source: record.source };
}
export function readPractice(dir) {
  const raw = readFileSync(resolve(dir, "practice-review.json"));
  assert.equal(
    sha(raw),
    "0cd18e20bca390da2142712b53bc944c636dfa33432779e6d0eea9436b47a7eb",
  );
  const selected = new Map();
  for (const [course, v] of Object.entries(JSON.parse(raw).courses)) {
    for (const rec of [
      ...v.plain,
      ...v.pictured,
      ...v.holds.filter(
        (x) => id(...x.reasons) === id("missing-explanation") && !x.resourceId,
      ),
    ]) {
      const key = id(course, rec.unit, rec.activity, rec.id);
      assert(!selected.has(key));
      selected.set(key, rec);
    }
  }
  assert.equal(selected.size, 1792);
  // Pass only the allowlist via stdin. Never export unrelated fields or forms.
  const rows = JSON.parse(
    execFileSync(
      "jq",
      [
        "-cn",
        `
 (input|map({key:.,value:true})|from_entries) as $allowed |
 [input.units[]|("g"+(.grade|tostring)+"-"+.subject) as $c|.slug as $u|
 .activities[]?|.id as $a|.rounds[]?|
 ([$c,$u,$a,.id]|tojson) as $k|select($allowed[$k])|[$k,.]]`,
        "-",
        resolve(dir, "../unified-classroom/import.json"),
      ],
      {
        input: JSON.stringify([...selected.keys()]),
        maxBuffer: 12 * 1024 * 1024,
      },
    ),
  );
  const result = new Map();
  for (const [key, r] of rows) {
    const rec = selected.get(key);
    assert(rec);
    const [course, unit] = JSON.parse(key);
    const k = id(course, unit);
    if (!result.has(k)) result.set(k, []);
    result.get(k).push({ row: original(rec, r), original: rec.original });
    selected.delete(key);
  }
  assert.equal(selected.size, 0);
  return result;
}
export function attachPractice(book, review) {
  for (const u of book.units) {
    const rows = review.get(id(book.course, u.id));
    if (!rows) continue;
    assert(u.study && !u.practice);
    u.practice = rows.map(({ row, original }) => {
      if (row.resourceId) {
        assert.equal(book.course, "g2-pakistan-studies");
        assert.equal(u.study.illustration.id, row.resourceId);
        assert.equal(u.study.illustration.original, original);
      }
      return row;
    });
  }
}
