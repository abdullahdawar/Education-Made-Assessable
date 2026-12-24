import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
test("H1 authenticated reading without official delivery", async ({
  playwright,
}, info) => {
  const dir = process.env.EMA_H1_DIR;
  test.skip(!dir, "H1 isolated fixture only");
  const rows = JSON.parse(readFileSync(join(dir, "audit.json")));
  const courses = [...new Set(rows.map((r) => r.course))];
  expect(courses).toHaveLength(6);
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
        await expect(p.locator("article section > p")).toHaveText(
          u.pages.map((page) => page.body.en),
        );
        await expect(p.locator("fieldset,nav button,audio")).toHaveCount(0);
        console.log("PASS offline", course, u.id, u.pages.length);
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
