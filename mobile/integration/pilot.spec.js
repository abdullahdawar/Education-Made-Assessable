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
      viewport: { width: 375, height: 790 },
    });
  const button = (p, name) => p.getByRole("button", { name, exact: true });
  const open = async (ctx, invite) => {
    const p = await ctx.newPage();
    p.setDefaultTimeout(12000);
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
    await expect(p.getByRole("heading", { name: "گنتی" })).toHaveCSS(
      "direction",
      "rtl",
    );
    await p.getByLabel("Lesson language").selectOption("en");
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(375);
    const audit = await new AxeBuilder({ page: p })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    expect(audit.violations.map((v) => v.id)).toEqual([]);
    await ctx.setOffline(true);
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
    await button(p, "0").click();
    await button(p, "12").click();
    await expect(p.getByText(/2 pending/)).toBeVisible();
    await ctx.close();
    ctx = await start(true);
    p = await open(ctx);
    await expect
      .poll(() => p.locator("audio").evaluate((a) => a.currentTime))
      .toBeGreaterThan(0.1);
    await p.getByRole("button", { name: /2. Number/ }).click();
    await button(p, "16").click();
    await expect(p.getByText(/3 pending/)).toBeVisible();
    await ctx.setOffline(false);
    await expect(p.getByText(/3 confirmed/)).toBeVisible({ timeout: 15000 });
    await button(p, "Check for updates").click();
    await expect(p.getByText(/Operation incomplete/)).toBeVisible();
    await button(p, "Check for updates").click();
    await expect(
      p.getByText(/Installed revision 2.*3 confirmed/),
    ).toBeVisible();
    await expect(p.getByRole("button", { name: /2. Number/ })).toBeEnabled();
    await ctx.close();
    ctx = await start(false, "two");
    p = await open(ctx, process.env.EMA_SECOND);
    await button(p, "Sync now").click();
    await expect(p.getByText(/3 confirmed/)).toBeVisible();
    await button(p, "Download course").click();
    await expect(p.getByRole("button", { name: /2. Number/ })).toBeEnabled();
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
        p.getByText(/Installed revision 3.*3 confirmed/),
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
      await expect(p.getByText(/0 pending · 3 confirmed/)).toBeVisible();
    }
  } finally {
    await ctx.close();
  }
});
