import { expect } from "@playwright/test";
import { join } from "node:path";

// Observe browser-generated events, never inject a voice, boundary or clock.
export async function realSpeech(p, dir, unit) {
  await p.setViewportSize({ width: 390, height: 844 });
  await unit().selectOption("1");
  await p.getByLabel("Lesson language").selectOption("en");
  const sections = p.locator("article section[lang]");
  const lesson = sections.first();
  await expect(lesson.locator("h2")).toHaveText(
    "Sound teams, blends and rhymes",
  );
  const button = (name) => lesson.getByRole("button", { name, exact: true });
  const mark = () =>
    p.evaluate(
      () =>
        CSS.highlights.get("ema-word")?.values().next().value?.toString() ?? "",
    );
  await p.waitForFunction(() =>
    speechSynthesis
      .getVoices()
      .some((v) => v.localService && v.name === "Daniel"),
  );
  await lesson.getByLabel("Narrator").selectOption({ label: "Daniel" });
  console.log(
    "REAL speech",
    p.context().browser()?.version(),
    await p.evaluate(() => {
      const voices = speechSynthesis.getVoices().filter((v) => v.localService);
      window.eventsForTest = [];
      const native = SpeechSynthesis.prototype.speak;
      SpeechSynthesis.prototype.speak = function (u) {
        for (const type of [
          "start",
          "boundary",
          "pause",
          "resume",
          "end",
          "error",
        ])
          u.addEventListener(type, (e) => {
            const range = CSS.highlights.get("ema-word")?.values().next().value;
            window.eventsForTest.push({
              type,
              voice: u.voice.name,
              local: u.voice.localService,
              trusted: e.isTrusted,
              name: e.name,
              at: Math.round(performance.now()),
              elapsed: e.elapsedTime,
              index: e.charIndex,
              length: e.charLength,
              from: range?.startOffset,
              to: range?.endOffset,
            });
          });
        return native.call(this, u);
      };
      return ["en", "ps", "ur"].map((k) => [
        k,
        voices.filter((v) => v.lang.startsWith(k)).length,
      ]);
    }),
  );
  await lesson.evaluate((el) => el.scrollIntoView({ block: "start" }));
  await button("▶ Listen").click();
  await expect
    .poll(mark, { timeout: 12000, intervals: [40] })
    .toBe("spellings");
  const shot = async (name) =>
    p.screenshot({ path: join(dir, "..", "speech-" + name + ".png") });
  await shot("word");
  await button("Pause").click();
  await expect.poll(mark).toBe("");
  await shot("paused");
  await button("Resume").click();
  await expect.poll(mark, { timeout: 10000 }).not.toBe("");
  await button("Replay").click();
  await expect.poll(mark, { intervals: [40] }).toBe("Some");
  await button("Stop").click();
  await expect.poll(mark).toBe("");
  await button("▶ Listen").click();
  await expect.poll(mark).not.toBe("");
  await lesson.getByLabel("Narrator").selectOption({ label: "Samantha" });
  await expect.poll(mark).toBe("");
  await button("▶ Listen").click();
  await expect.poll(mark).not.toBe("");
  await sections.nth(1).getByRole("button", { name: "▶ Listen" }).click();
  await expect(button("▶ Listen")).toBeVisible();
  await expect.poll(mark, { timeout: 12000 }).not.toBe("");
  await p.getByLabel("Lesson language").selectOption("ps");
  await expect.poll(mark).toBe("");
  if (
    await p.evaluate(
      () =>
        !speechSynthesis
          .getVoices()
          .some((v) => v.localService && v.lang.startsWith("ps")),
    )
  ) {
    await button("▶ Listen").click();
    await expect(lesson.getByText(/No installed voice/)).toBeVisible();
    await shot("unavailable");
  }
  await p.getByLabel("Lesson language").selectOption("en");
  await lesson.getByLabel("Narrator").selectOption({ label: "Daniel" });
  await button("▶ Listen").click();
  await expect.poll(mark, { timeout: 12000 }).not.toBe("");
  await expect(button("▶ Listen")).toBeVisible({ timeout: 30000 });
  expect(await mark()).toBe("");
  // Also cancel during start-up, before waiting for the next word.
  await sections.nth(1).getByRole("button", { name: "▶ Listen" }).click();
  await p.getByLabel("Lesson language").selectOption("ps");
  await expect.poll(mark).toBe("");
  await p.getByLabel("Lesson language").selectOption("en");
  await lesson.getByLabel("Narrator").selectOption({ label: "Daniel" });
  await button("▶ Listen").click();
  await expect.poll(mark, { timeout: 12000 }).not.toBe("");
  await button("Stop").click();
  await expect.poll(mark).toBe("");
  const events = await p.evaluate(() => window.eventsForTest);
  console.log("REAL events", JSON.stringify(events));
  const highlighted = events.filter(
    (e) => e.from !== undefined && e.type === "boundary",
  );
  expect(highlighted.length).toBeGreaterThan(5);
  for (const e of highlighted) {
    expect(e.trusted && e.local && e.name === "word").toBe(true);
    expect([e.from, e.to]).toEqual([e.index, e.index + e.length]);
  }
  for (const type of ["pause", "resume", "end"])
    expect(events.some((e) => e.trusted && e.type === type)).toBe(true);
  console.log("PASS real speech playback and immediate switch");
  await p.setViewportSize({ width: 1280, height: 900 });
}
