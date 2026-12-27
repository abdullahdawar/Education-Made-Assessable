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

test("39 catalog rows stage one bounded 66 MiB transport and reject its unsigned contents", async ({
  playwright,
}, info) => {
  const dir = process.env.EMA_DOWNLOAD_STORE;
  test.skip(!dir, "Run sh tools/test-download.sh");
  test.setTimeout(180000);
  const { createHash } = await import("node:crypto");
  const registry = JSON.parse(readFileSync("src/courseRegistry.json"));
  const approved = JSON.parse(readFileSync(dir + "/policy.json")).packages[0];
  const chunk = 1048576,
    total = 66 * chunk,
    body = Buffer.alloc(chunk, 42);
  const sum = createHash("sha256");
  for (let i = 0; i < 66; i++) sum.update(body);
  const transport = sum.digest("hex");
  const courses = Object.keys(registry).map((course) => {
    const dummy = createHash("sha256").update(course).digest("hex");
    return {
      course,
      revision: approved.revision,
      expires: approved.expires,
      bytes: total,
      sha256: course === approved.course ? transport : dummy,
      manifestSha256:
        course === approved.course ? approved.manifestSha256 : dummy,
    };
  });
  const ctx = await playwright.chromium.launchPersistentContext(
    info.outputPath("large"),
    { channel: "chrome", headless: true },
  );
  try {
    const p = await ctx.newPage(),
      cdp = await ctx.newCDPSession(p);
    const calls = [],
      heap = [];
    let disk = 0;
    await ctx.route("https://practice.invalid/**", async (route) => {
      const r = route.request(),
        headers = {
          "Access-Control-Allow-Origin": "http://127.0.0.1:5393",
          "Access-Control-Expose-Headers":
            "ETag, Content-Range, Accept-Ranges, Content-Length",
        };
      if (r.url().endsWith("/catalog")) {
        const json = JSON.stringify({ courses });
        return route.fulfill({
          headers: { ...headers, "Content-Length": String(json.length) },
          contentType: "application/json",
          body: json,
        });
      }
      expect(r.url()).toBe(
        "https://practice.invalid/practice/v1/g2-science.ema",
      );
      Object.assign(headers, {
        ETag: '"' + transport + '"',
        "Accept-Ranges": "bytes",
        "Content-Type": "application/octet-stream",
      });
      if (r.method() === "HEAD")
        return route.fulfill({
          headers: { ...headers, "Content-Length": String(total) },
          status: 200,
        });
      const start = calls.length * chunk,
        end = start + chunk - 1;
      expect(r.headers().range).toBe("bytes=" + start + "-" + end);
      calls.push(start);
      if (calls.length % 8 === 1 || calls.length === 66) {
        const data = await cdp.send("Runtime.getHeapUsage");
        heap.push([calls.length, data.usedSize, data.backingStorageSize]);
      }
      if (calls.length === 66) {
        disk = await p.evaluate(
          async () => (await navigator.storage.estimate()).usage,
        );
      }
      await route.fulfill({
        status: 206,
        headers: {
          ...headers,
          "Content-Length": String(chunk),
          "Content-Range": "bytes " + start + "-" + end + "/" + total,
        },
        body,
      });
    });
    await p.goto("http://127.0.0.1:5393/");
    await p.getByRole("button", { name: /New practice/ }).click();
    await p.getByLabel("Local profile name").fill("Capacity");
    await p.getByLabel(/Passphrase/).fill("disposable capacity test");
    await p.getByRole("button", { name: "Create profile" }).click();
    await p.getByRole("button", { name: "Check for courses" }).click();
    const download = p.getByRole("button", { name: /Download Grade/ });
    await expect(download).toHaveCount(1);
    await download.click();
    await expect(p.getByText(/Could not finish/)).toBeVisible({
      timeout: 140000,
    });
    expect(calls.length).toBe(66);
    expect(
      await p.evaluate(
        () =>
          new Promise((resolve, reject) => {
            const request = indexedDB.open("ema-partials");
            request.onerror = reject;
            request.onsuccess = () => {
              const db = request.result,
                count = db.transaction("parts").objectStore("parts").count();
              count.onsuccess = () => {
                resolve(count.result);
                db.close();
              };
            };
          }),
      ),
    ).toBe(0);
    await expect(p.locator("article")).toHaveCount(0);
    console.log(
      "capacity",
      JSON.stringify({
        ranges: calls.length,
        originUsageBeforeLast: disk,
        heap,
      }),
    );
  } finally {
    await ctx.close();
  }
});
