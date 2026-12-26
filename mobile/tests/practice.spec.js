import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
test("synthetic invitation-free practice, offline signed import and cold reopen", async ({
  playwright,
}, info) => {
  test.skip(
    !process.env.EMA_PRACTICE_FIXTURE,
    "Use node tools/test-local-practice.mjs",
  );
  test.setTimeout(90000);
  const [one, two] = JSON.parse(readFileSync(process.env.EMA_PRACTICE_FIXTURE));
  const requests = [];
  let ctx, p;
  async function open(offline) {
    ctx = await playwright.chromium.launchPersistentContext(
      info.outputPath("profile"),
      {
        offline,
        channel: "chrome",
        headless: true,
        viewport: { width: 390, height: 844 },
      },
    );
    ctx.on("request", (r) => {
      if (r.url().includes("/api/")) requests.push(r.method());
    });
    p = await ctx.newPage();
    p.setDefaultTimeout(12000);
    await p.goto("http://127.0.0.1:5393/");
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  }
  const button = (name) => p.getByRole("button", { name, exact: true });
  async function profile() {
    await p.getByLabel("Local profile name").fill("My garden");
    await p.getByLabel(/Passphrase/).fill("isolated test phrase");
  }
  const add = (pack) =>
    p.getByLabel("Add a signed practice file").setInputFiles({
      name: "garden.ema",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(pack)),
    });
  try {
    await open(false);
    await ctx.setOffline(true);
    await button("New practice profile · no invitation").click();
    await expect(p.locator("[name=invite]")).toHaveCount(0);
    await profile();
    await button("Create profile").click();
    await add({ ...one, signature: two.signature });
    await expect(p.getByText(/Could not add/)).toBeVisible();
    await expect(p.locator("article")).toHaveCount(0);
    await add(one);
    await expect(p.getByText("Garden seeds")).toBeVisible();
    await p
      .getByRole("combobox", { name: "Unit", exact: true })
      .selectOption("1");
    await p.getByLabel("Lesson language").selectOption("ur");
    await expect(p.locator("article section[lang=ur]")).toHaveAttribute(
      "dir",
      "rtl",
    );
    await button("Green").click();
    await button("Check activity").click();
    await expect(p.getByText(/Correct!/)).toBeVisible();
    await expect(p.locator("fieldset, audio, [data-resume]")).toHaveCount(0);
    await expect(
      p.getByText(/Sync now|Reconnect with invitation|Revoke device/),
    ).toHaveCount(0);
    await button("Lock").click();
    await expect(button("Open profile")).toBeVisible();
    await ctx.close();
    await open(true);
    await profile();
    await button("Open profile").click();
    await expect(p.getByText("Garden leaves")).toBeVisible();
    await expect(p.getByLabel("Lesson language")).toHaveValue("ur");
    await add(two);
    await expect(p.getByText(/Practice saved/)).toBeVisible();
    await add(one);
    await expect(p.getByText(/Could not add/)).toBeVisible();
    await expect(p.getByText("Garden leaves")).toBeVisible();
    if (process.env.EMA_QA_MEDIA) {
      await p
        .getByLabel("Add a signed practice file")
        .setInputFiles(process.env.EMA_QA_MEDIA);
      await expect(p.getByText(/Practice saved/)).toBeVisible();
      await expect(p.getByText(/Open recording/)).toHaveCount(0);
      await p.getByLabel("Lesson language").selectOption("en");
      await p
        .getByRole("combobox", { name: "Unit", exact: true })
        .selectOption("0");
      await expect(p.getByText(/Open recording/)).toBeVisible();
      await button("Lock").click();
      await expect(button("Open profile")).toBeVisible();
      await ctx.close();
      await open(true);
      await profile();
      await button("Open profile").click();
      await p.getByText(/Open PDF/).click();
      if (process.env.EMA_QA_PREVIEW) {
        await expect(p.getByText("Page 1 of 2", { exact: true })).toBeVisible();
        const screenshot = () =>
          p.locator("canvas").evaluate((c) => c.toDataURL());
        const first = await screenshot();
        await button("Next page").click();
        await expect(p.getByText("Page 2 of 2", { exact: true })).toBeVisible();
        expect((await screenshot()) !== first).toBe(true);
        await button("Previous page").click();
        await expect(p.getByText("Page 1 of 2", { exact: true })).toBeVisible();
      } else {
        await expect(p.locator("iframe")).toHaveAttribute("src", /^blob:/);
        await expect
          .poll(() => p.frames().some((f) => f.url().startsWith("blob:")))
          .toBe(true);
      }
      await p.getByText(/Open recording/).click();
      await p.locator("audio").evaluate((a) => a.play());
      await expect
        .poll(() => p.locator("audio").evaluate((a) => a.currentTime))
        .toBeGreaterThan(0);
      await expect
        .poll(() => p.locator("audio").evaluate((a) => a.ended))
        .toBe(true);
      await p.getByLabel("Lesson language").selectOption("ur");
      await expect(p.locator("iframe,audio,canvas")).toHaveCount(0);
      p.once("dialog", (d) => d.accept());
      await button("Remove Garden lab").click();
      await expect(p.getByText(/Course removed/)).toBeVisible();
      await add(two);
      await expect(p.getByText(/Could not add/)).toBeVisible();
    }
    await ctx.setOffline(false);
    await p.evaluate(() => window.dispatchEvent(new Event("online")));
    await expect
      .poll(() => p.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(390);
    expect(requests).toEqual([]);
  } finally {
    await ctx?.close();
  }
});
