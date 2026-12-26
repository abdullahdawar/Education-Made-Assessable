import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
test("synthetic catalog UI, encrypted resume and cold offline resources", async ({
  playwright,
}, info) => {
  const dir = process.env.EMA_DOWNLOAD_STORE;
  test.skip(!dir, "Run sh tools/test-download.sh");
  test.setTimeout(120000);
  const [{ review, ...a }] = JSON.parse(
    readFileSync(dir + "/policy.json"),
  ).packages;
  expect(review).toBe("synthetic-only");
  const bytes = readFileSync(dir + "/" + a.sha256 + ".ema"),
    ranges = [];
  let ctx,
    p,
    pause = true;
  async function open(offline = false) {
    ctx = await playwright.chromium.launchPersistentContext(
      info.outputPath("qa"),
      {
        offline,
        channel: "chrome",
        headless: true,
        viewport: { width: 390, height: 844 },
      },
    );
    if (!offline)
      await ctx.route("https://practice.invalid/**", async (route) => {
        const req = route.request(),
          h = req.headers();
        if (req.url().endsWith("/catalog")) {
          const body = JSON.stringify({ courses: [a] });
          return route.fulfill({
            body,
            contentType: "application/json",
            headers: {
              "Content-Length": String(body.length),
              "Access-Control-Allow-Origin": "http://127.0.0.1:5393",
            },
          });
        }
        const headers = {
          "Access-Control-Allow-Origin": "http://127.0.0.1:5393",
          "Access-Control-Expose-Headers":
            "ETag, Content-Range, Accept-Ranges, Content-Length",
          ETag: '"' + a.sha256 + '"',
          "Accept-Ranges": "bytes",
          "Content-Type": "application/octet-stream",
          "Content-Length": String(a.bytes),
        };
        if (req.method() === "HEAD")
          return route.fulfill({ headers, status: 200 });
        const [start, end] = h.range.slice(6).split("-").map(Number);
        ranges.push(start);
        if (start && pause) {
          pause = false;
          return;
        }
        return route.fulfill({
          headers: {
            ...headers,
            "Content-Length": String(end - start + 1),
            "Content-Range": "bytes " + start + "-" + end + "/" + a.bytes,
          },
          status: 206,
          body: bytes.subarray(start, end + 1),
        });
      });
    p = await ctx.newPage();
    await p.goto("http://127.0.0.1:5393/");
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  }
  const click = (name) => p.getByRole("button", { name }).click();
  async function login(create) {
    if (create) await click(/New practice/);
    await p.getByLabel("Local profile name").fill("Synthetic");
    await p.getByLabel(/Passphrase/).fill("disposable test phrase");
    await click(create ? "Create profile" : "Open profile");
  }
  try {
    await open();
    await login(true);
    await click("Check for courses");
    await click(/Download Grade/);
    await expect.poll(() => ranges.length).toBe(2);
    await expect(p.getByText(/Downloading 1048576/)).toBeVisible();
    await click("Cancel");
    await expect(p.getByText(/Cancelled/)).toBeVisible();
    await ctx.close();
    await open();
    await login(false);
    await click("Check for courses");
    await click(/Download Grade/);
    await expect(p.getByText(/Course saved/)).toBeVisible({ timeout: 20000 });
    expect(ranges).toEqual([0, 1048576, 1048576]);
    await ctx.close();
    await open(true);
    await login(false);
    await click(/Open PDF preview/);
    await expect(p.getByText("Page 1 of 3", { exact: true })).toBeVisible();
    await click(/Open recording/);
    await p.locator("audio").evaluate((a) => a.play());
    await expect
      .poll(() => p.locator("audio").evaluate((a) => a.ended))
      .toBe(true);
  } finally {
    await ctx?.close();
  }
});
