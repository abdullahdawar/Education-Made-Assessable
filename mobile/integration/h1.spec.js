import { realSpeech } from "./readAlong.js";
import AxeBuilder from "@axe-core/playwright";
import { runProgram } from "../src/programGrid.ts";
import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
test("Private authenticated reading without official delivery", async ({
  playwright,
}, info) => {
  const dir = process.env.EMA_READER_DIR;
  test.skip(!dir, "Reader isolated fixture only");
  const rows = JSON.parse(readFileSync(join(dir, "audit.json")));
  const courses = [...new Set(rows.map((r) => r.course))];
  expect(courses).toHaveLength(["4", "5", "6"].includes(courses[0][1]) ? 7 : 6);
  const grade = courses[0][1];
  let ctx, p;
  const throttle = grade === "1" && process.env.EMA_THROTTLE === "1";
  async function open(offline) {
    ctx = await playwright.chromium.launchPersistentContext(
      info.outputPath("learner"),
      {
        offline,
        channel: "chrome",
        headless: true,
        args: ["--ignore-certificate-errors-spki-list=" + process.env.EMA_CERT],
      },
    );
    p = await ctx.newPage();
    p.setDefaultTimeout(15000);
    if (throttle)
      await p.addInitScript(() => {
        const real = window.fetch;
        window.calls = [];
        window.fetch = async (url, options) => {
          const path = new URL(url, location.href).pathname;
          if (["/api/v3/sessions", "/api/v3/changes"].includes(path)) {
            const records = window.calls.filter((x) => x.path === path);
            window.calls.push({
              path,
              at: Date.now(),
              nonce: options.headers.get("X-Nonce"),
            });
            if (records.length < (path.endsWith("sessions") ? 2 : 1))
              return new Response(null, {
                status: 429,
                headers: { "Retry-After": "2" },
              });
          }
          return real(url, options);
        };
      });
    await p.goto("https://127.0.0.1:8493/");
    await p.getByLabel("Local profile name").fill("H1");
    await p.getByLabel(/Passphrase/).fill("synthetic grade one profile");
    if (!offline) await p.getByLabel(/Invitation/).fill(process.env.EMA_INVITE);
    await p.getByText("Open profile", { exact: true }).click();
    if (throttle && !offline) {
      await p.getByText("Cancel waiting", { exact: true }).click();
      await expect(p.getByText(/Waiting stopped/)).toBeVisible();
      await p.getByText("Open profile", { exact: true }).click();
      await expect(p.getByText(/Many learners/)).toBeVisible();
    }
    await expect(p.getByText("My courses")).toBeVisible({ timeout: 25000 });
    if (throttle && !offline) {
      const calls = await p.evaluate(() => window.calls);
      expect(calls.length).toBe(3);
      for (let i = 1; i < 3; i++)
        expect(calls[i].at - calls[i - 1].at).toBeGreaterThanOrEqual(2000);
      console.log(
        "PASS synthetic enrollment cancellation and bounded retry",
        calls.map((x) => x.at - calls[0].at),
      );
    }
    await p
      .getByRole("combobox", { name: "Grade", exact: true })
      .selectOption(grade);
  }
  const select = (course) =>
    grade === "1"
      ? p.locator(`[data-subject="${course.slice(3)}"]`).click()
      : p
          .getByRole("combobox", { name: "Subject", exact: true })
          .selectOption(course.slice(3));
  const unit = () => p.getByRole("combobox", { name: "Unit", exact: true });
  try {
    await open(false);
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    for (const course of courses) {
      await select(course);
      await p.getByText("Download course", { exact: true }).click();
      await expect(p.getByText(/Installed revision 3/)).toBeVisible();
    }
    await ctx.setOffline(true);
    if (process.env.EMA_SPEECH_TEST === "1" && grade === "1") {
      await select("g1-english");
      try {
        await realSpeech(p, dir, unit);
      } catch (error) {
        console.log(
          "Speech diagnostics",
          await p.evaluate(() =>
            JSON.stringify({
              events: window.eventsForTest,
              speaking: speechSynthesis.speaking,
              pending: speechSynthesis.pending,
              paused: speechSynthesis.paused,
              status: document.querySelector("article small")?.textContent,
            }),
          ),
        );
        throw error;
      }
    }
    const phase = process.env.EMA_UX;
    const polish = phase === "polish" && ["1", "6"].includes(grade);
    if (polish || (phase === "after" && grade === "1")) {
      const course = "g" + grade + "-english";
      await select(course);
      await unit().selectOption("1");
      if (grade === "1")
        await expect(p.locator("article section h2").first()).toContainText(
          "Sound teams",
        );
      const capture = async (target, name) => {
        for (const [width, height] of [
          [390, 844],
          [768, 1024],
          [1280, 900],
        ]) {
          await p.setViewportSize({ width, height });
          await p.emulateMedia({ reducedMotion: "reduce" });
          await target.evaluate((el) => el.scrollIntoView({ block: "start" }));
          await p.mouse.move(1, 1);
          expect(
            await p.evaluate(() => document.documentElement.scrollWidth),
          ).toBeLessThanOrEqual(width);
          if (polish) {
            for (const selector of ["article", "[data-feedback] svg"]) {
              const names = await p
                .locator(selector)
                .evaluateAll((nodes) =>
                  nodes.map((n) => getComputedStyle(n).animationName),
                );
              expect(names.every((n) => n === "none")).toBe(true);
            }
          }
          await p.screenshot({
            path: join(
              dir,
              "..",
              "ux-" +
                (polish ? phase + grade : phase) +
                "-" +
                name +
                "-" +
                width +
                ".png",
            ),
          });
        }
      };
      if (grade === "1") {
        await p.setViewportSize({ width: 390, height: 844 });
        await p.emulateMedia({ reducedMotion: "reduce" });
        await expect(p.locator("[data-resume]")).toHaveCount(0);
        await expect(p.locator("[data-subject]")).toHaveCount(6);
        for (const [locale, label] of [
          ["ps", "انګلیسي"],
          ["ur", "انگریزی"],
          ["en", "English"],
        ]) {
          await p.getByLabel("Lesson language").selectOption(locale);
          await expect(p.locator("[data-subject=english]")).toHaveText(label);
          await expect(p.locator(".storyShelf")).toHaveAttribute(
            "dir",
            locale === "en" ? "ltr" : "rtl",
          );
          await expect(unit()).toHaveValue("1");
        }
        await p.locator('[data-mark="1"]').press("Enter");
        await expect(p.locator("[data-resume]")).toBeVisible();
        await expect(p.locator(".storyBanner h2")).toHaveText(
          "English reading and worked example",
        );
        await unit().selectOption("2");
        await p.getByText("Lock", { exact: true }).click();
        await expect(p.getByLabel("Local profile name")).toBeVisible();
        await ctx.close();
        await open(true);
        await p.locator("[data-resume]").press("Enter");
        await expect(unit()).toHaveValue("1");
        await expect(p.locator("#reading-1")).toBeFocused();
        await expect(p.locator("#reading-1")).toHaveText(
          "English reading and worked example",
        );
        await p.locator("#reading-1").blur();
        console.log("PASS saved section after offline restart");
      }
      if (grade === "6") {
        await p.locator(".studyLink").press("Enter");
        await expect(p.locator("#reader")).toBeFocused();
      }
      for (const width of [390, 1280]) {
        await p.setViewportSize({ width, height: 900 });
        const audit = await new AxeBuilder({ page: p })
          .withTags(["wcag2a", "wcag2aa"])
          .analyze();
        expect(
          audit.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
        ).toEqual([]);
        console.log("PASS axe", width);
      }
      await capture(p.locator("body"), "library");
      await capture(p.locator("article section").first(), "reading");
      await capture(p.locator(".activities"), "activity");
      {
        const game = p.locator(".activities");
        const example = JSON.parse(readFileSync(join(dir, course + ".json")))
          .units[1].practice[0];
        for (const pick of example.solution)
          await game
            .locator("[data-tile]")
            .nth((pick + 1) % example.tiles.length)
            .press("Enter");
        await expect(
          game.getByText("Check activity", { exact: true }),
        ).toBeFocused();
        await p.keyboard.press("Enter");
        await expect(game.locator("[data-tile]").first()).toBeFocused();
        await expect(game.getByRole("status")).toContainText("Try again");
        await capture(game, "feedback");
        for (const pick of example.solution)
          await game.locator("[data-tile]").nth(pick).press("Enter");
        await expect(
          game.getByText("Check activity", { exact: true }),
        ).toBeFocused();
        await p.keyboard.press("Enter");
        await expect(game.getByRole("status")).toContainText("Correct!");
        await capture(game, "success");
        if (polish) {
          await p.emulateMedia({ reducedMotion: "no-preference" });
          await expect(p.locator("article")).toHaveCSS(
            "animation-name",
            "openLesson",
          );
          await expect(game.locator(".feedbackIcon")).toHaveCSS(
            "animation-name",
            "affirm",
          );
          await p.emulateMedia({ reducedMotion: "reduce" });
          console.log("PASS feedback and reduced motion", grade);
        }
      }
      await p.evaluate(() => window.scrollTo(0, 0));
    }
    for (const course of courses) {
      await select(course);
      const book = JSON.parse(readFileSync(join(dir, course + ".json")));
      await expect(unit().locator("option")).toHaveCount(book.units.length);
      for (const [i, u] of book.units.entries()) {
        await unit().selectOption(String(i));
        for (const lang of new Set(
          u.pages.flatMap((page) => Object.keys(page.body)),
        )) {
          await p.getByLabel("Lesson language").selectOption(lang);
          await expect(unit()).toHaveValue(String(i));
          const sections = p.locator("article section[lang]");
          const expected = u.pages.map(({ body }) => {
            const locale = body[lang] ? lang : body.en ? "en" : "ps";
            return [locale, locale === "en" ? "ltr" : "rtl", body[locale]];
          });
          await expect
            .poll(() =>
              sections.evaluateAll((nodes) =>
                nodes.map((node) => [
                  node.lang,
                  node.dir,
                  node.querySelector("p").textContent,
                ]),
              ),
            )
            .toEqual(expected);
          if (grade === "1" && u.practice?.length && lang === "ur") {
            await expect(
              p.locator(".activities .tiles > p").first(),
            ).toHaveText(u.practice[0].prompt.en);
          }
          if (grade === "1") {
            console.log(
              "PASS language",
              course,
              u.id,
              lang,
              u.pages.filter((page) => page.body[lang]).length,
            );
          }
        }
        for (const [j, { grid }] of u.programs.entries()) {
          const panel = p.locator("article section:not([lang])").nth(j);
          const queue = [[]],
            seen = new Set();
          let route;
          while (queue.length) {
            const path = queue.shift();
            const state = runProgram(grid, path);
            if (state.collision || seen.has(state.position)) continue;
            if (state.position === grid.goal) {
              route = path;
              break;
            }
            seen.add(state.position);
            if (path.length < grid.maxBlocks)
              grid.commands.forEach((_, k) => queue.push([...path, k]));
          }
          expect(route).toBeDefined();
          for (const k of route) await panel.getByRole("button").nth(k).click();
          await expect(panel.getByRole("status")).toContainText(
            "Reached the goal!",
          );
          await panel.getByText("Reset", { exact: true }).click();
          await expect(panel.getByRole("status")).not.toContainText(
            "Reached the goal!",
          );
          console.log("PASS program", course, u.id, j + 1);
        }
        const game = p.locator(".activities");
        const locales =
          grade === "1" && u.practice?.length ? ["en", "ps"] : [null];
        for (const locale of locales) {
          if (locale) {
            await p.getByLabel("Lesson language").selectOption(locale);
            await expect(unit()).toHaveValue(String(i));
          }
          for (const [n, r] of (u.practice ?? []).entries()) {
            await game.locator("select").selectOption(String(n));
            if (locale)
              await expect(game.locator(".tiles > p").first()).toHaveText(
                r.prompt[locale],
              );
            async function play(wrong) {
              for (const choice of r.solution)
                await game
                  .locator("[data-tile]")
                  .nth(wrong ? (choice + 1) % r.tiles.length : choice)
                  .click();
              await game
                .getByText("Check activity", { exact: true })
                .press("Enter");
              await expect(game.getByRole("status")).toContainText(
                wrong ? "Try again" : "Correct!",
              );
            }
            const extended = r.tiles.length === 6 && r.take === 4;
            if (r.take === 5) {
              const tiles = game.locator("[data-tile]");
              await expect(tiles).toHaveCount(r.tiles.length);
              await tiles.first().click();
              await game.getByText("Undo", { exact: true }).click();
            }
            if (n === 0 || extended || r.take === 5) await play(true);
            await play(false);
            if (r.take === 5)
              console.log("PASS local-five", course, u.id, r.id);
            if (extended) console.log("PASS local-four", course, u.id, r.id);
          }
          if (locale)
            console.log(
              "PASS practice",
              course,
              u.id,
              locale,
              u.practice.length,
            );
        }
        await expect(p.locator("fieldset,nav button,audio")).toHaveCount(0);
        console.log(
          "PASS offline",
          course,
          u.id,
          u.pages.length,
          u.practice?.length ?? 0,
        );
      }
    }
    await expect(p.getByText(/0 pending · 0 confirmed/)).toBeVisible();
    await p.getByText("Lock", { exact: true }).click();
    await expect(p.getByLabel("Local profile name")).toBeVisible();
    await ctx.close();
    await open(true);
    if (process.env.EMA_SPEECH_TEST === "1")
      expect(await p.evaluate(() => CSS.highlights.has("ema-word"))).toBe(
        false,
      );
    for (const course of courses) {
      await select(course);
      await expect(unit()).toHaveValue(
        String(rows.filter((x) => x.course === course).length - 1),
      );
    }
    await ctx.setOffline(false);
    if (throttle) {
      const button = p.getByText("Sync now", { exact: true });
      await expect(button).toBeDisabled();
      await p.getByText("Pause automatic sync", { exact: true }).click();
      await expect(p.getByText(/Automatic sync paused/).first()).toBeVisible();
      await p.evaluate(() => window.dispatchEvent(new Event("online")));
      await expect(button).toBeEnabled({ timeout: 10000 });
      expect(await p.evaluate(() => window.calls.length)).toBe(1);
      await button.click();
      await expect(p.getByText("Synchronized", { exact: true })).toBeVisible();
      const calls = await p.evaluate(() => window.calls);
      expect(calls.length).toBe(2);
      expect(calls[0].nonce).toBeTruthy();
      expect(calls[0].nonce).not.toBe(calls[1].nonce);
      expect(calls[1].at - calls[0].at).toBeGreaterThanOrEqual(2000);
      console.log(
        "PASS synthetic changes throttle, pause, fresh proof",
        calls[1].at - calls[0].at,
      );
    } else await p.getByText("Sync now", { exact: true }).click();
    await expect(p.getByText("Synchronized", { exact: true })).toBeVisible();
    for (const course of courses) {
      await select(course);
      await p.getByText("Check for updates", { exact: true }).click();
      await expect(
        p.getByText(/Installed revision 4 · 0 pending · 0 confirmed/),
      ).toBeVisible();
      await expect(unit()).toHaveValue(
        String(rows.filter((x) => x.course === course).length - 1),
      );
      console.log("PASS updated", course);
    }
    if ((polish || phase === "after") && grade === "1") {
      await p.getByLabel("Lesson language").selectOption("en");
      await p.locator("[data-resume]").press("Enter");
      await expect(unit()).toHaveValue("1");
      await expect(p.locator("#reading-1")).toBeFocused();
      await expect(p.locator("#reading-1")).toHaveText(
        "English reading and worked example",
      );
      console.log("PASS saved section after signed update");
    }
  } finally {
    await ctx?.close();
  }
});
