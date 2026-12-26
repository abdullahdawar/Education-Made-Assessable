import { test } from "node:test";
import assert from "node:assert/strict";
import { boundary, startSpeech, wordIndex } from "../src/speech.ts";

const word = (charIndex, charLength) => ({
  name: "word",
  charIndex,
  charLength,
});

test("synthetic speech offsets require whole UTF-16 words and graphemes", () => {
  for (const [locale, token] of [
    ["en", "cafe\u0301"],
    ["ur", "کِتاب"],
    ["ps", "پښتو"],
  ]) {
    const text = "🐼  — " + token + "،\n!";
    const start = text.indexOf(token);
    const words = wordIndex(text, locale);
    assert.deepEqual(boundary(words, word(start, token.length)), {
      start,
      end: start + token.length,
    });
    for (const event of [
      word(1, 1),
      word(2, 1),
      word(start + 1, token.length - 1),
      word(start, token.length + 1),
      word(start, token.length - 1),
      word(-1, 1),
      word(start, 0),
      word(start, NaN),
      word(start, undefined),
      word(1.5, 2),
      word(text.length, 2),
      { ...word(start, token.length), name: "sentence" },
    ])
      assert.equal(boundary(words, event), undefined);
    assert.equal(boundary(undefined, word(start, token.length)), undefined);
  }
});

test("synthetic unsupported speech and errors never claim word support", () => {
  const synth = { speak() {}, cancel() {} };
  let status;
  const update = (s, m) => (status = [s, m]);
  const u = { text: "Hello", lang: "en" };
  startSpeech(synth, u, {}, update);
  u.onboundary(word(0, 5));
  u.onend();
  assert.deepEqual(status, ["idle", "Word highlighting unavailable."]);
  startSpeech(synth, u, {}, update);
  u.onerror();
  assert.deepEqual(status, ["idle", "Playback unavailable."]);
  u.onend();
  assert.equal(status[1], "Playback unavailable.");
});

test("synthetic pause, restart, stale callbacks and changed text clear ranges", () => {
  const highlights = new Map();
  const synth = { speak() {}, cancel() {}, pause() {}, resume() {} };
  const para = {
    firstChild: { nodeType: 3, textContent: "One two" },
    isConnected: true,
  };
  const a = { text: "One two", lang: "en" },
    b = { ...a };
  const saved = new Map();
  for (const [k, v] of Object.entries({
    CSS: { highlights },
    Node: { TEXT_NODE: 3 },
    Range: class {
      setStart(n, i) {
        this.start = i;
      }
      setEnd(n, i) {
        this.end = i;
      }
    },
    Highlight: class {
      constructor(r) {
        this.range = r;
      }
    },
  })) {
    saved.set(k, Object.getOwnPropertyDescriptor(globalThis, k));
    Object.defineProperty(globalThis, k, { value: v, configurable: true });
  }
  try {
    const first = startSpeech(synth, a, para, () => {});
    a.onboundary(word(0, 3));
    assert.equal(highlights.size, 1);
    first.pause();
    a.onboundary(word(4, 3));
    assert.equal(highlights.size, 0);
    first.resume();
    assert.equal(highlights.size, 0);
    a.onboundary(word(4, 3));
    assert.equal(highlights.get("ema-word").range.start, 4);
    a.onboundary(word(0, 3));
    assert.equal(highlights.size, 0);
    const next = startSpeech(synth, b, para, () => {});
    b.onboundary(word(0, 3));
    a.onerror();
    a.onend();
    a.onboundary(word(4, 3));
    first.cancel();
    assert.equal(highlights.size, 1);
    para.firstChild.textContent = "One new";
    b.onboundary(word(4, 3));
    assert.equal(highlights.size, 0);
    next.cancel();
  } finally {
    for (const [key, desc] of saved)
      if (desc) Object.defineProperty(globalThis, key, desc);
      else delete globalThis[key];
  }
});

test("synthetic UTF-16 ranges reject punctuation and preserve mixed RTL text", () => {
  const text = "⭐️  Hello, پښتو!\nکِتاب";
  const words = wordIndex(text, "en_US");
  const start = text.indexOf("Hello");
  assert.equal(boundary(words, word(start, 6)), undefined);
  for (const token of ["Hello", "پښتو", "کِتاب"]) {
    const i = text.indexOf(token);
    const match = boundary(words, word(i, token.length));
    assert.equal(text.slice(match.start, match.end), token);
  }
});
