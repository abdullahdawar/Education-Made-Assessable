import { createHash } from "node:crypto";
import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { client, enroll, HTTPError } from "../src/client.ts";
import { Busy, retryAfter, deadline, limit } from "../src/retry.ts";
import { engine } from "../src/sync.ts";
import { vault, enc } from "../src/vault.ts";

test("Retry-After respects server dates, minimum delays and malformed headers", () => {
  const date = "Wed, 21 Oct 2015 07:28:00 GMT";
  const parse = (value) =>
    retryAfter(new Headers({ Date: date, "Retry-After": value }));
  assert.equal(parse("Wed, 21 Oct 2015 07:29:00 GMT"), 60000);
  assert.equal(parse("9001"), 9001000);
  for (const x of ["NaN", "-1", "1e3", "Infinity", "bad"])
    assert.equal(parse(x), 0);
  const before = Date.now();
  assert.ok(deadline(70000, 0) >= before + 71000);
});
test("encrypted pending outbox survives cooldown, coalesces retries and signs fresh requests", async (t) => {
  globalThis.location = { protocol: "https:" };
  const { privateKey, publicKey } = await crypto.subtle.generateKey(
    "Ed25519",
    true,
    ["sign", "verify"],
  );
  const key = enc(
    new Uint8Array(await crypto.subtle.exportKey("pkcs8", privateKey)),
  );
  const password = "disposable test phrase";
  let v = await vault("cooldown", password, async () => ({
    key,
    deviceId: "synthetic",
    learnerId: "local",
    accessToken: "test",
    refreshToken: "fake",
  }));
  const event = {
    id: crypto.randomUUID(),
    course: "synthetic",
    unit: "u",
    form: "f",
    choice: "x",
    version: 1,
    revision: 1,
  };
  await v.edit((d) => d.history.push({ event, status: "pending", score: 0 }));
  let now = Date.now();
  t.mock.method(Date, "now", () => now);
  const messages = [];
  t.mock.method(globalThis, "fetch", async (path, o) => {
    const nonce = o.headers.get("X-Nonce");
    const hash = (value) => createHash("sha256").update(value).digest("hex");
    const msg = [
      "ema-v3",
      o.method,
      path,
      await hash("test"),
      nonce,
      await hash(o.body ?? ""),
    ].join("\n");
    assert.ok(
      await crypto.subtle.verify(
        "Ed25519",
        publicKey,
        Buffer.from(o.headers.get("X-Proof"), "base64url"),
        new TextEncoder().encode(msg),
      ),
    );
    if (path.endsWith("changes"))
      return Response.json({ next: "ok", changes: [] });
    messages.push(nonce);
    assert.deepEqual(JSON.parse(o.body).events, [event]);
    if (messages.length === 1)
      return new Response(null, {
        status: 429,
        headers: { "Retry-After": "60" },
      });
    return Response.json({
      receipts: [{ id: event.id, status: "duplicate", score: 1 }],
    });
  });
  await assert.rejects(engine(v, client(v).api)(), HTTPError);
  v = await vault("cooldown", password);
  assert.ok(v.state.retry >= now + 60000);
  assert.equal(v.state.history[0].status, "pending");
  const sync = engine(v, client(v).api);
  now = v.state.retry - 1;
  await assert.rejects(sync(), Busy);
  assert.equal(messages.length, 1);
  now++;
  await Promise.all([sync(), sync()]);
  assert.equal(new Set(messages).size, 2);
  assert.equal(messages.length, 2);
  const saved = await vault("cooldown", password);
  assert.equal(saved.state.history.length, 1);
  assert.equal(saved.state.history[0].status, "duplicate");
  assert.equal(saved.state.retry, 0);
});
test("persistent throttling stops automatic sync and bounds session retries", async (t) => {
  globalThis.location = { protocol: "https:" };
  let now = Date.now();
  t.mock.method(Date, "now", () => now);
  const state = { history: [], attempts: 0, retry: 0 };
  const sync = engine({ state, edit: async (f) => f(state) }, async () => {
    throw new HTTPError(429);
  });
  for (let i = 0; i < limit; i++) {
    await assert.rejects(sync(), HTTPError);
    now = state.retry;
  }
  assert.equal(state.paused, true);
  let calls = 0;
  t.mock.method(globalThis, "setTimeout", (fn, ms) => {
    now += ms;
    queueMicrotask(fn);
  });
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return new Response(null, {
      status: 429,
      headers: { "Retry-After": "60" },
    });
  });
  await assert.rejects(enroll("test-only"), Busy);
  assert.equal(calls, limit + 1);
});
