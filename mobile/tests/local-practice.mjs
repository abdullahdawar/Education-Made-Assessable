import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { vault } from "../src/vault.ts";
import { importPractice, maxImport } from "../src/localPractice.ts";
import { client } from "../src/client.ts";
import { engine, submit } from "../src/sync.ts";
import { update } from "../src/packages.ts";
import { signer } from "./practice-fixture.js";
const pass = "isolated test phrase";
const blob = (p) => new Blob([JSON.stringify(p)]);
test("local practice is isolated from institutional operations and alias takeover", async () => {
  const a = await vault("local", pass, "practice");
  assert.equal(a.state.localOnly, true);
  assert.ok(Object.values(a.state.session).every((v) => v === ""));
  assert.throws(() => client(a));
  assert.throws(() => engine(a, () => {}));
  assert.throws(() => submit(a.state, {}));
  await assert.rejects(a.backup(pass));
  await assert.rejects(a.restore(pass, "{}"));
  let contacted = false;
  await assert.rejects(
    update(
      a,
      async () => {
        contacted = true;
      },
      "g2-science",
      "",
    ),
  );
  await assert.rejects(
    vault("local", pass, async () => {
      contacted = true;
    }),
  );
  assert.equal(contacted, false);
  await assert.rejects(vault("local", pass + "x"));
  const school = await vault("school", pass, async () => ({
    learnerId: "fake",
  }));
  await assert.rejects(vault("school", pass, "practice"));
  const s = signer(),
    a1 = s.make();
  await assert.rejects(
    importPractice(school, blob(a1.pack), {
      pin: s.pin,
      manifests: [a1.digest],
    }),
  );
});
test("only digest-approved, signed, bounded reader files advance the encrypted revision", async () => {
  const v = await vault("public", pass, "practice"),
    s = signer(),
    one = s.make(),
    two = s.make(2);
  const policy = { pin: s.pin, manifests: [one.digest, two.digest] };
  const install = (p) => importPractice(v, blob(p), policy);
  await assert.rejects(importPractice(v, { size: maxImport + 1 }, policy));
  await assert.rejects(
    importPractice(v, blob(one.pack), { ...policy, manifests: [] }),
  );
  await assert.rejects(
    importPractice(v, blob(one.pack), { ...policy, pin: signer().pin }),
  );
  await assert.rejects(install({ ...one.pack, course: two.pack.course }));
  await assert.rejects(install({ ...one.pack, signature: two.pack.signature }));
  await assert.rejects(install({ ...one.pack, unexpected: true }));
  for (const mutate of [
    (_, m) => m.units[0].forms.push({ id: "forbidden" }),
    (_, m) => delete m.scope,
    (_, m) => (m.files[0].rightsExpiry = 1),
    (_, m) => (m.files[0].path = "../course.json"),
    (_, m) => (m.files[0].mime = "application/pdf"),
    (b, m) => (b.course = m.course = "g2-islamiyat"),
    (b) => (b.units[0].pages[0].body.en = "changed"),
    (b) => (b.units[0].forms = []),
    (b) => (b.units[0].practice[0].credit = true),
    (b) => (b.units[0].recordings = []),
  ]) {
    const bad = s.make(1, mutate);
    policy.manifests.push(bad.digest);
    await assert.rejects(install(bad.pack));
  }
  assert.deepEqual(v.state.books, {});
  await install(one.pack);
  const result = await Promise.allSettled([
    install(two.pack),
    install(two.pack),
  ]);
  assert.equal(result.filter((r) => r.status === "fulfilled").length, 1);
  await assert.rejects(install(one.pack));
  const again = await vault("public", pass);
  assert.equal(again.state.books["g2-science"].data.revision, 2);
  assert.deepEqual(again.state.history, []);
});
