import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { openDB } from "idb";
import { vault, enc, random } from "../src/vault.ts";
import { client } from "../src/client.ts";
import { response, checkForm, checkRound, position } from "../src/rounds.ts";
import { pack } from "../src/course.ts";

test("ordered practice retains repeated selections and rejects incomplete or oversized responses", () => {
  const t = { en: "Test" };
  const r = {
    id: "example",
    prompt: t,
    hint: t,
    explain: t,
    tiles: [t, t],
    take: 2,
    solution: [1, 1],
  };
  checkRound(r);
  checkForm(r, ["0.0", "0.1", "1.0", "1.1"], "1.1");
  assert.equal(response(r, [1, 0]), "1.0");
  assert.throws(() => response(r, [1]));
  assert.throws(() => checkForm(r, ["1.1"], "1.1"));
  assert.throws(() => checkRound({ ...r, take: 50 }));
  assert.equal(
    position({ start: 2, blocked: 0, moves: ["up", "right"] }, [0, 1]),
    3,
  );
});
const pass = "temporary local test profile";
test("library ciphertext stays fixed on progress edits and tampering fails closed", async () => {
  const v = await vault("library", pass, async () => ({ learnerId: "test" }));
  await v.edit((d) => {
    d.courses[pack.course] = [{ data: pack, digest: "fixture", files: {} }];
  });
  const db = await openDB("ema-integrated", 1);
  const library = (await db.getAll("profiles")).find((r) =>
    r.id.endsWith(".library"),
  );
  await v.edit((d) => {
    d.language = "ps";
  });
  assert.deepEqual(await db.get("profiles", library.id), library);
  assert.equal((await vault("library", pass)).state.language, "ps");
  await db.put("profiles", { ...library, seq: library.seq + 1 });
  await assert.rejects(vault("library", pass));
});
test("restart after lost committed rotation uses the saved device binding", async (t) => {
  const pair = await crypto.subtle.generateKey("Ed25519", true, [
    "sign",
    "verify",
  ]);
  const key = enc(
    new Uint8Array(await crypto.subtle.exportKey("pkcs8", pair.privateKey)),
  );
  const session = {
    key,
    learnerId: "fixture",
    deviceId: "device",
    accessToken: enc(random(32)),
    refreshToken: enc(random(32)),
  };
  const v = await vault("rotation", pass, async () => session);
  const prev = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = prev;
    delete globalThis.location;
  });
  globalThis.location = { protocol: "https:" };
  const denied = () => new Response(null, { status: 401 });
  let calls = 0;
  globalThis.fetch = async (path, opts) => {
    if (path.endsWith("/changes"))
      return calls === 3 ? Response.json({}) : denied();
    const body = JSON.parse(opts.body);
    calls++;
    if (calls === 1) {
      assert.equal((await vault("rotation", pass)).state.rotating, true);
      return new Response(null, { status: 503 });
    }
    if (calls === 2) {
      assert.ok(body.proof && !body.recoveryProof);
      return denied();
    }
    assert.ok(body.recoveryProof && !body.proof);
    return Response.json({
      ...session,
      accessToken: "new",
      refreshToken: "rotated",
    });
  };
  await assert.rejects(client(v).api("changes"));
  const reopened = await vault("rotation", pass);
  await client(reopened).api("changes");
  assert.equal(reopened.state.rotating, undefined);
  assert.equal(
    (await vault("rotation", pass)).state.session.refreshToken,
    "rotated",
  );
});

test("profile encoding remains unpadded base64url across block boundaries", () => {
  for (const size of [0, 1, 2, 3, 4, 255, 256, 8191, 8192, 8193, 1048577]) {
    const bytes = Uint8Array.from({ length: size }, (_, i) => i % 256);
    assert.equal(enc(bytes), Buffer.from(bytes).toString("base64url"));
  }
});
