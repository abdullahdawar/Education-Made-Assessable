import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { browserStore, sqlStore } from "../src/store.ts";
import { install } from "../src/service.ts";
import { pack } from "../src/course.ts";
const db = new DatabaseSync(":memory:");
const sqlite = () =>
  sqlStore({
    execute: (q) => db.exec(q),
    run: (q, p) => db.prepare(q).run(...p),
    query: (q) => ({ values: db.prepare(q).all() }),
  });
for (const open of [browserStore, sqlite])
  test(open.name, async () => {
    const store = await open();
    const app = await install(store, pack);
    await assert.rejects(app.submit("names", "a", "16"));
    await assert.rejects(app.submit("counting", "a", ""));
    assert.equal(await app.submit("counting", "a", "1"), 0);
    assert.equal(await app.submit("counting", "a", "0"), 1);
    assert.equal(app.unlocked(1), false);
    const broken = await install(
      {
        ...store,
        add: async () => {
          throw Error("full");
        },
      },
      pack,
    );
    await assert.rejects(broken.submit("counting", "b", "12"));
    assert.equal(broken.unlocked(1), false);
    await app.submit("counting", "b", "10");
    const restored = await install(await open(), pack);
    assert.equal(restored.unlocked(1), true);
    assert.deepEqual(restored.pending, app.pending);
    assert.equal(await restored.submit("names", "a", "16"), 1);
    assert.equal(await restored.submit("names", "b", "10"), 1);
    assert.equal((await install(await open(), pack)).completed[1].size, 2);
  });
