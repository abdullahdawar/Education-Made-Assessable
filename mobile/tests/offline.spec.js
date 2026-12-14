import { test, expect } from "@playwright/test";
test.use({ channel: "chrome", viewport: { width: 375, height: 740 } });
test("offline reload and second lesson", async ({ page, context }) => {
  await page.goto("http://127.0.0.1:5393/?demo=1");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await context.setOffline(true);
  await page.reload();
  const button = (name) => page.getByRole("button", { name, exact: true });
  await button("+ Add").click();
  await expect(page.getByText("1 dot", { exact: true })).toBeVisible();
  await button("0").click();
  await button("12").click();
  await expect(page.getByText("2 saved locally")).toBeVisible();
  await page.close();
  const next = await context.newPage();
  await next.goto("http://127.0.0.1:5393/?demo=1");
  await next.getByRole("button", { name: /2. Number/ }).click();
  await next.getByRole("button", { name: "16", exact: true }).click();
  await expect(next.getByText("3 saved locally")).toBeVisible();
  expect(
    await next.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
});

test("cold start with network disabled", async ({ playwright }, info) => {
  const profile = info.outputPath("isolated-profile");
  const start = (offline) =>
    playwright.chromium.launchPersistentContext(profile, {
      channel: "chrome",
      offline,
      headless: true,
    });
  const origin = "http://127.0.0.1:5393/?demo=1";
  const first = await start(false);
  try {
    const p = await first.newPage();
    await p.goto(origin);
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await first.setOffline(true);
    for (const value of ["0", "12"])
      await p.getByRole("button", { name: value, exact: true }).click();
    await expect(p.getByText("2 saved locally")).toBeVisible();
  } finally {
    await first.close();
  }
  const second = await start(true);
  try {
    const p = await second.newPage();
    await p.goto(origin);
    await expect(p.getByText("2 saved locally")).toBeVisible();
    await expect(p.getByRole("button", { name: /2. Number/ })).toBeEnabled();
  } finally {
    await second.close();
  }
});
