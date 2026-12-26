import { dirname, join } from "node:path";
import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("enroll, install, restart, refresh, retry, update and reconcile", async ({
  playwright,
}, info) => {
  const url = "https://127.0.0.1:8493/";
  const start = (offline = false, name = "one") =>
    playwright.chromium.launchPersistentContext(info.outputPath(name), {
      channel: "chrome",
      args: ["--ignore-certificate-errors-spki-list=" + process.env.EMA_CERT],
      offline,
      headless: true,
      hasTouch: true,
      viewport: { width: 375, height: 790 },
    });
  const button = (p, name) => p.getByRole("button", { name, exact: true });
  const open = async (ctx, invite) => {
    const p = await ctx.newPage();
    p.setDefaultTimeout(35000);
    p.on("pageerror", (e) => console.log(e.message));
    await p.goto(url);
    await p.getByLabel("Local profile name").fill("Test");
    await p.getByLabel(/Passphrase/).fill("synthetic test password");
    if (invite) await p.getByLabel(/Invitation/).fill(invite);
    await button(p, "Open profile").click();
    await expect(p.getByText("My courses")).toBeVisible();
    return p;
  };
  let ctx = await start();
  try {
    let p = await open(ctx, process.env.EMA_INVITE);
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await button(p, "Download course").click();
    await expect(p.getByText(/Server response 503/)).toBeVisible();
    await button(p, "Download course").click();
    await expect(p.getByText(/Installed revision 1/)).toBeVisible();
    await p.getByLabel("Lesson language").selectOption("ur");
    await expect(p.getByText(/English fallback/)).toBeVisible();
    await p.getByLabel("Lesson language").selectOption("ps");
    await expect(p.locator(".lesson")).toHaveCSS("direction", "rtl");
    await p.getByLabel("Lesson language").selectOption("en");
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(375);
    const audit = await new AxeBuilder({ page: p })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    expect(audit.violations.map((v) => v.id)).toEqual([]);
    await ctx.setOffline(true);
    const { units } = JSON.parse(
      readFileSync(process.env.EMA_REFERENCE, "utf8"),
    );
    expect(units.length).toBe(13);
    async function documents(unit) {
      for (const lang of ["ps", "en"]) {
        await p.getByLabel("Lesson language").selectOption(lang);
        await expect(p.locator(".lesson")).toHaveText(
          lang === "en" ? unit.lesson : unit.translations.ps.lesson,
        );
        const links = p.locator(".documents a");
        await expect(links).toHaveCount(2);
        for (const [i, path] of Object.values(unit.documents[lang]).entries()) {
          const incoming = p.waitForEvent("download");
          await links.nth(i).click();
          const file = await incoming;
          expect(file.suggestedFilename()).toBe(path);
          expect(
            readFileSync(await file.path()).equals(
              readFileSync(join(dirname(process.env.EMA_REFERENCE), path)),
            ),
          ).toBe(true);
          await file.delete();
        }
      }
    }
    async function discovery(unit) {
      await documents(unit);
      const game = p.locator(".quantity");
      for (const [i, t] of unit.tasks.entries()) {
        await game.locator("select").selectOption(String(i));
        if (t.mode === "rearrange")
          await button(game, "Rearrange the objects").tap();
        if (t.mode === "estimate") {
          await game.locator("input").fill("9");
          await button(game, "Check estimate").press("Enter");
        }
        if (t.count && ["tray", "estimate", "rearrange"].includes(t.mode))
          await game.locator(".counters button").first().tap();
        const opts = game.locator(".options button");
        await opts.nth(t.choices.findIndex((n) => n !== t.count)).tap();
        await expect(game.getByRole("status")).toContainText("Try again");
        await opts.nth(t.choices.indexOf(t.count)).press("Space");
        await expect(game.getByRole("status")).toContainText("Correct!");
        await expect(p.locator(".progress")).toContainText(
          i + 1 + "/" + unit.tasks.length,
        );
      }
      console.log(
        "Verified",
        unit.tasks.length,
        "discovery activities",
        unit.id,
      );
    }
    await discovery(units[0]);
    const audio = p.locator("audio");
    await audio.evaluate(async (a) => {
      a.muted = true;
      await a.play();
    });
    await expect
      .poll(() => audio.evaluate((a) => a.currentTime))
      .toBeGreaterThan(0.2);
    await audio.evaluate((a) => a.pause());
    for (let i = 0; i < 8; i++) await button(p, "+ Add").click();
    await expect(p.getByText(/You made it/)).toBeVisible();
    await button(p.locator("fieldset").first(), "2").click();
    await expect(p.getByText(/Saved. Try again/)).toBeVisible();
    await button(p.locator("fieldset").first(), "3").click();
    await expect(p.getByText(/2 pending/)).toBeVisible();
    await expect(p.locator("nav button").nth(1)).toBeDisabled();
    await button(p.locator("fieldset").nth(1), "9").click();
    await expect(p.getByText(/3 pending/)).toBeVisible();
    await ctx.close();
    ctx = await start(true);
    p = await open(ctx);
    await expect
      .poll(() => p.locator("audio").evaluate((a) => a.currentTime))
      .toBeGreaterThan(0.1);
    await expect(p.locator(".progress")).toContainText(
      units[0].tasks.length + "/" + units[0].tasks.length,
    );
    await p.getByRole("button", { name: /2. Number/ }).click();
    await discovery(units[1]);
    await p.locator(".review summary").click();
    await p
      .locator(".review textarea")
      .first()
      .fill("Original learner observation");
    await button(p, "Save for review").first().click();
    await expect(p.getByText("Pending teacher review (1)")).toBeVisible();
    await expect(p.locator("nav button").nth(2)).toBeDisabled();
    await expect(p.getByText(/3 pending/)).toBeVisible();
    await button(p.locator("fieldset").first(), "16").click();
    await button(p.locator("fieldset").nth(1), "10").click();
    await expect(p.getByText(/5 pending/)).toBeVisible();
    async function play(scope, round, submit) {
      for (const index of round.solution)
        await scope.locator('[data-tile="' + index + '"]').click();
      await button(scope, submit ? "Save answer" : "Check activity").click();
      if (!submit) await expect(scope.getByText(/Correct!/)).toBeVisible();
    }
    for (let i = 2; i < units.length; i++) {
      console.log("Verifying reference unit", i + 1);
      await p.locator("nav button").nth(i).click();
      const unit = units[i];
      await documents(unit);
      await expect(p.locator(".documents a")).toHaveCount(2);
      if (unit.illustration)
        await expect
          .poll(() => p.locator("img").evaluate((img) => img.naturalWidth))
          .toBeGreaterThan(0);
      const game = p.locator(".activities");
      for (const [idx, round] of unit.rounds.entries()) {
        await game.locator("select").selectOption(String(idx));
        if (idx === 0) {
          for (const choice of round.solution)
            await game
              .locator("[data-tile]")
              .nth((choice + 1) % round.tiles.length)
              .tap();
          await button(game, "Check activity").press("Enter");
          await expect(game.getByRole("status")).toContainText(round.hint.en);
        }
        await play(game, round, false);
        await expect(p.locator(".progress")).toContainText(
          idx + 1 + "/" + unit.rounds.length,
        );
      }
      for (let j = 0; j < 2; j++) {
        await play(p.locator("fieldset").nth(j), unit.rounds[j], true);
        await expect(
          p.getByText(new RegExp(2 * i + j + 2 + " pending")),
        ).toBeVisible();
      }
    }
    await p.getByLabel("Lesson language").selectOption("ps");
    await p.locator("nav button").last().click();
    await expect(p.locator(".lesson")).toHaveCSS("direction", "rtl");
    const download = p.waitForEvent("download");
    await p.getByText("Homework PDF", { exact: true }).click();
    expect((await download).suggestedFilename()).toBe(
      "maths-13-ps-homework.pdf",
    );
    await ctx.close();
    ctx = await start(true);
    p = await open(ctx);
    await expect(p.getByLabel("Lesson language")).toHaveValue("ps");
    await expect(p.getByText(/27 pending/)).toBeVisible();
    await p.getByText("Pending teacher review (1)").click();
    await expect(p.getByText("Original learner observation")).toBeVisible();
    await p.getByLabel("Lesson language").selectOption("en");
    await p.locator("nav button").last().click();
    await expect(p.locator(".progress")).toContainText("6/6");
    await ctx.setOffline(false);
    await expect(p.getByText(/27 confirmed/)).toBeVisible({ timeout: 15000 });
    await button(p, "Check for updates").click();
    await expect(p.getByText(/Operation incomplete/)).toBeVisible();
    await button(p, "Check for updates").click();
    await expect(
      p.getByText(/Installed revision 2.*27 confirmed/),
    ).toBeVisible();
    await expect(p.locator("nav button").nth(12)).toBeEnabled();
    await expect(p.locator(".progress")).toContainText("12/12");
    await ctx.close();
    ctx = await start(false, "two");
    p = await open(ctx, process.env.EMA_SECOND);
    await button(p, "Sync now").click();
    await expect(p.getByText(/27 confirmed/)).toBeVisible();
    await button(p, "Download course").click();
    await expect(p.locator("nav button").nth(12)).toBeEnabled();
    // The next release contains reading units only. Keep the installed
    // practice revision and history available without granting new credit.
    const subjects = [
      [1, "mathematics", 13],
      [1, "english", 12],
      [3, "mathematics", 12],
      [2, "urdu", 10],
      [4, "computer-science", 2],
    ];
    async function select(grade, subject) {
      await p
        .getByRole("combobox", { name: "Grade", exact: true })
        .selectOption(String(grade));
      if (grade === 1) return p.locator(`[data-subject="${subject}"]`).click();
      await p
        .getByRole("combobox", { name: "Subject", exact: true })
        .selectOption(subject);
    }
    for (const [grade, subject, n] of subjects) {
      await select(grade, subject);
      await button(
        p,
        grade === 1 && subject === "mathematics"
          ? "Check for updates"
          : "Download course",
      ).click();
      await expect(
        p.getByText(/Installed revision 3.*27 confirmed/),
      ).toBeVisible();
      await expect(
        p
          .getByRole("combobox", { name: "Unit", exact: true })
          .locator("option"),
      ).toHaveCount(n);
    }
    await ctx.setOffline(true);
    await p.reload();
    await p.close();
    p = await open(ctx);
    for (const [grade, subject, n] of subjects) {
      await select(grade, subject);
      await expect(
        p
          .getByRole("combobox", { name: "Unit", exact: true })
          .locator("option"),
      ).toHaveCount(n);
      if (grade === 3) await p.getByLabel("Lesson language").selectOption("ps");
      if (grade === 3 || grade === 2)
        await expect(p.locator("article section").first()).toHaveAttribute(
          "dir",
          "rtl",
        );
      if (grade === 4) {
        await button(p, "right × 2").first().click();
        await expect(p.getByText(/Reached the goal!/)).toBeVisible();
      }
      await p
        .getByRole("combobox", { name: "Unit", exact: true })
        .selectOption(String(n - 1));
      await expect(p.locator("article h2").first()).toBeVisible();
      await expect(p.getByText(/0 pending · 27 confirmed/)).toBeVisible();
    }
    await p.clock.setFixedTime(new Date(Date.now() + 800 * 86400000));
    await p.evaluate(() => window.dispatchEvent(new Event("pageshow")));
    await expect(p.getByRole("alert")).toContainText("Content access expired");
    await expect(p.locator("article")).toHaveCount(0);
    await expect(p.getByText(/27 confirmed/)).toBeVisible();
  } finally {
    await ctx.close();
  }
});
