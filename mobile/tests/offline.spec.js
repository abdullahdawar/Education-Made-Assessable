import { test, expect } from "@playwright/test";
import { readdirSync, readFileSync } from "node:fs";

test.use({ channel: "chrome", viewport: { width: 375, height: 740 } });
const origin = "http://127.0.0.1:5393/?demo=1";

test("production assets exclude the development course and local form route", async ({
  page,
  context,
}) => {
  const files = readdirSync("dist/assets").filter((name) =>
    name.endsWith(".js"),
  );
  expect(files.length).toBeGreaterThan(0);
  for (const name of files) {
    const js = readFileSync("dist/assets/" + name, "utf8");
    expect(js.includes("Counting collections")).toBe(false);
    expect(js.includes("ema_v3_pilot")).toBe(false);
  }
  await page.goto(origin);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await context.setOffline(true);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Open a profile" }),
  ).toBeVisible();
  await expect(page.locator("article, fieldset, nav button")).toHaveCount(0);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
});

test("cold offline start cannot bypass the profile gate with a demo query", async ({
  playwright,
}, info) => {
  const profile = info.outputPath("isolated-profile");
  const start = (offline) =>
    playwright.chromium.launchPersistentContext(profile, {
      channel: "chrome",
      offline,
      headless: true,
    });
  const first = await start(false);
  try {
    const p = await first.newPage();
    await p.goto(origin);
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  } finally {
    await first.close();
  }
  const second = await start(true);
  try {
    const p = await second.newPage();
    await p.goto(origin);
    await p.getByLabel("Local profile name").fill("missing");
    await p.getByLabel(/Passphrase/).fill("disposable test profile");
    await p.getByRole("button", { name: "Open profile" }).click();
    await expect(p.getByRole("status")).toContainText("Unable to open profile");
    await expect(p.locator("article, fieldset, nav button")).toHaveCount(0);
  } finally {
    await second.close();
  }
});
