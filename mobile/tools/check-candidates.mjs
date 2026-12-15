import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { runProgram } from "../src/programGrid.ts";
import { update } from "../src/packages.ts";
import { enc, hash, utf } from "../src/vault.ts";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { Reader } from "../src/Reader.tsx";
const dir = resolve("../output/local/int/candidates");
const keys = await crypto.subtle.generateKey("Ed25519", true, [
  "sign",
  "verify",
]);
const pin = enc(
  new Uint8Array(await crypto.subtle.exportKey("raw", keys.publicKey)),
);
let units = 0,
  pages = 0,
  programs = 0,
  count = 0;
for (const file of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
  const bytes = readFileSync(resolve(dir, file));
  const book = JSON.parse(bytes);
  const sha = await hash(bytes);
  const raw = utf(
    JSON.stringify({
      course: book.course,
      revision: book.revision,
      locale: "mul",
      keyId: "pilot",
      schema: 1,
      minimumReader: 1,
      units: book.units.map((u) => ({ id: u.id, forms: [] })),
      files: [
        {
          path: "course.json",
          sha256: sha,
          bytes: bytes.length,
          mime: "application/json",
          rightsExpiry: Math.floor(Date.now() / 1000) + 365 * 86400,
        },
      ],
    }),
  );
  const signature = enc(
    new Uint8Array(await crypto.subtle.sign("Ed25519", keys.privateKey, raw)),
  );
  const api = async (path, _, headers) => {
    if (path.startsWith("courses/"))
      return new Response(raw, {
        headers: {
          "X-Full-Digest": await hash(raw),
          "X-Manifest-Signature": signature,
        },
      });
    assert.equal(path, "blobs/" + sha);
    const [start, end] = headers.Range.slice(6).split("-").map(Number);
    return new Response(bytes.subarray(start, end + 1), {
      status: 206,
      headers: {
        "Content-Range": "bytes " + start + "-" + end + "/" + bytes.length,
      },
    });
  };
  const state = { books: {}, courses: {}, chunks: {} };
  await update({ state, edit: (fn) => fn(state) }, api, book.course, pin);
  assert.deepEqual(state.books[book.course].data, book);
  for (const u of book.units) {
    units++;
    pages += u.pages.length;
    for (const lang of ["en", "ps", "ur"]) {
      const markup = renderToStaticMarkup(
        createElement(Reader, { book: { ...book, units: [u] }, lang }),
      );
      assert.ok(markup.includes("<article>"));
    }
    for (const { grid } of u.programs) {
      programs++;
      function solve(path) {
        const result = runProgram(grid, path);
        if (result.collision) return false;
        if (result.position === grid.goal) return true;
        return (
          path.length < grid.maxBlocks &&
          grid.commands.some((_, i) => solve([...path, i]))
        );
      }
      assert.ok(solve([]));
    }
  }
  count++;
}
console.log({ count, units, pages, programs });
