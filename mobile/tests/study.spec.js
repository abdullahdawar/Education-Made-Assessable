import { test, expect } from "@playwright/test";
test("EMA5 local picture, 70 synthetic rounds, worksheet access and cold reopen", async ({
  playwright,
}, info) => {
  test.skip(!process.env.EMA_QA_STUDY, "Use tools/test-study.mjs");
  test.setTimeout(160000);
  let ctx, p;
  const button = (name) => p.getByRole("button", { name });
  const picture = () => p.getByRole("img", { name: /red flower/ });
  async function open(create) {
    ctx = await playwright.chromium.launchPersistentContext(
      info.outputPath("private"),
      {
        offline: !create,
        headless: true,
        channel: "chrome",
        viewport: { width: 390, height: 844 },
      },
    );
    p = await ctx.newPage();
    await p.goto("http://127.0.0.1:5393/");
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await ctx.setOffline(true);
    if (create) await button(/New practice/).click();
    await p.getByLabel("Local profile name").fill("Garden Study");
    await p.getByLabel(/Passphrase/).fill("synthetic worksheet test");
    await button(create ? "Create profile" : "Open profile").click();
    if (create)
      await p
        .getByLabel("Add a signed practice file")
        .setInputFiles(process.env.EMA_QA_STUDY);
    await expect(picture()).toBeVisible({ timeout: 30000 });
  }
  try {
    await open(true);
    await expect(button(/Listen|Save answer|Sync now/)).toHaveCount(0);
    await button(/Open PDF preview/).click();
    await expect(p.getByText("Page 1 of 3", { exact: true })).toBeVisible();
    await button("Next page").click();
    await expect(p.getByText("Page 2 of 3", { exact: true })).toBeVisible();
    await p.getByLabel("Study worksheet").selectOption("homework-7");
    await expect(p.locator("canvas[aria-label*='Worksheet']")).toHaveCount(0);
    await expect(p.locator("body")).toHaveJSProperty("scrollWidth", 390);
    for (let u = 0; u < 10; u++) {
      if (u)
        await p
          .getByRole("combobox", { name: "Unit", exact: true })
          .selectOption(String(u));
      await expect(picture()).toBeVisible();
      const rgb = await picture().evaluate((c) =>
        Array.from(c.getContext("2d").getImageData(630, 92, 1, 1).data),
      );
      expect(rgb).toEqual([255, 190, 34, 255]);
      for (let i = 0; i < 7; i++) {
        await p.locator(".activities select").selectOption(String(i));
        await p.locator('[data-tile="' + (i % 2) + '"]').click();
        await button("Check activity").click();
        await expect(p.getByText(/Correct!/)).toBeVisible();
      }
      await expect(p.getByText("Practice only · 7/7")).toBeVisible();
    }
    await ctx.close();
    await open(false);
    await expect(
      p.getByRole("combobox", { name: "Unit", exact: true }),
    ).toHaveValue("9");
    await button(/Open PDF preview/).click();
    await expect(p.getByText("Page 1 of 3", { exact: true })).toBeVisible();
    await button("Three").click();
    await button("Check activity").click();
    await expect(p.getByText(/Try again/)).toBeVisible();
    await p.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const req = indexedDB.open("ema-practice-media");
          req.onerror = reject;
          req.onsuccess = () => {
            const db = req.result,
              tx = db.transaction("assets", "readwrite");
            tx.objectStore("assets").clear();
            tx.oncomplete = () => {
              db.close();
              resolve();
            };
            tx.onabort = reject;
          };
        }),
    );
    await p
      .getByRole("combobox", { name: "Unit", exact: true })
      .selectOption("0");
    await expect(p.getByText(/Picture unavailable/)).toBeVisible();
    await expect(button("Check activity")).toHaveCount(0);
    await button(/Open PDF preview/).click();
    await expect(p.getByText(/Page unavailable/)).toBeVisible();
  } finally {
    await ctx?.close();
  }
});
