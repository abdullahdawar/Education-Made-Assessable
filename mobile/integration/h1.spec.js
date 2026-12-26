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
    await p.goto("https://127.0.0.1:8493/");
    await p.getByLabel("Local profile name").fill("H1");
    await p.getByLabel(/Passphrase/).fill("synthetic grade one profile");
    if (!offline) await p.getByLabel(/Invitation/).fill(process.env.EMA_INVITE);
    await p.getByText("Open profile", { exact: true }).click();
    await expect(p.getByText("My courses")).toBeVisible();
    await p
      .getByRole("combobox", { name: "Grade", exact: true })
      .selectOption(grade);
  }
  const select = (course) =>
    p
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
    for (const course of courses) {
      await select(course);
      await expect(unit()).toHaveValue(
        String(rows.filter((x) => x.course === course).length - 1),
      );
    }
    await ctx.setOffline(false);
    await p.getByText("Sync now", { exact: true }).click();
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
  } finally {
    await ctx?.close();
  }
});
