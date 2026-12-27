// Disposable Chromium WebView simulation. TLS to C is verified by Node with
// an explicit one-process CA. Local app assets emulate the Capacitor origin.
import { chromium, expect } from "@playwright/test";
import { createHash, randomBytes } from "node:crypto";
import { readFileSync as read, writeFileSync as write } from "node:fs";
import { execFileSync, spawn } from "node:child_process";
import { request } from "node:https";
import { setTimeout as sleep } from "node:timers/promises";
import assert from "node:assert/strict";
import { signer } from "../tests/practice-fixture.js";
import { garden6 } from "../tests/public6-fixture.js";
const host = "https://127.0.0.1:8494",
  app = "https://localhost";
const key = signer(),
  offers = [];
for (let n = 1; n <= 6; n++) {
  const f = garden6(
    key,
    "g" + n + "-science",
    n === 1
      ? { page: randomBytes(1024 * 1448) }
      : n === 2
        ? { ordered: true }
        : {},
  );
  write("store/" + f.offer.sha256 + ".ema", f.bytes);
  offers.push(f.offer);
}
const policy = JSON.stringify({
  origins: [app],
  packages: offers.map((e) => ({ ...e, review: "synthetic-only" })),
});
write("store/policy.json", policy);
const env = Object.fromEntries(
  Object.entries(process.env).filter(
    ([k]) => !k.startsWith("VITE_") && !k.startsWith("EMA_"),
  ),
);
execFileSync("npm", ["run", "build"], {
  env: {
    ...env,
    VITE_EMA_PUBLIC6_PIN: key.pin,
    VITE_EMA_PUBLIC6_ORIGIN: host,
    VITE_EMA_PUBLIC6_OFFERS: JSON.stringify(offers),
  },
  stdio: "inherit",
});
const server = spawn("./serve", [], {
  stdio: "inherit",
  env: {
    TMPDIR: process.cwd(),
    EMA_PRACTICE_DIR: "store",
    EMA_PRACTICE_CERT: "cert",
    EMA_PRACTICE_TLS_KEY: "key",
    EMA_PUBLIC6_PIN: key.pin,
    EMA_PUBLIC6_POLICY_SHA256: createHash("sha256")
      .update(policy)
      .digest("hex"),
  },
});
const ca = read("cert");
let ctx,
  page,
  paused = false,
  requests = 0,
  starts = 0;
const button = (name) =>
  page.getByRole("button", { name, exact: typeof name === "string" });
async function open(cold) {
  ctx = await chromium.launchPersistentContext("profile", {
    channel: "chrome",
    headless: true,
    viewport: { width: 390, height: 844 },
    serviceWorkers: "block",
    offline: cold,
  });
  page = await ctx.newPage();
  page.setDefaultTimeout(10000);
  page.on("pageerror", (err) =>
    console.log("page error", err.message.slice(0, 120)),
  );
  await page.route("**/*", async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (url.origin === app) {
      const name = url.pathname === "/" ? "/index.html" : url.pathname;
      if (!/^\/(index\.html|assets\/[\w-]+\.(js|css))$/.test(name))
        return route.abort();
      return route.fulfill({ path: "dist" + name });
    }
    assert(!cold && url.origin === host && !url.search);
    const h = await req.allHeaders();
    assert.equal(h.origin, app);
    assert(!h.authorization && !h.cookie && !h.referer);
    if (
      h.range?.startsWith("bytes=0-") &&
      url.pathname.endsWith("g1-science.ema")
    )
      starts++;
    if (!paused && h.range?.startsWith("bytes=1048576-")) {
      paused = true;
      await sleep(800);
      return route.abort().catch(() => {});
    }
    requests++;
    const headers = { origin: h.origin };
    for (const k of ["range", "if-range"]) if (h[k]) headers[k] = h[k];
    const response = await new Promise((resolve, reject) => {
      request(
        url,
        { method: req.method(), headers, ca, rejectUnauthorized: true },
        (res) => {
          const chunks = [];
          res.on("data", (b) => chunks.push(b));
          res.on("error", reject);
          res.on("end", () =>
            resolve({
              status: res.statusCode,
              headers: res.headers,
              body: Buffer.concat(chunks),
            }),
          );
        },
      )
        .on("error", reject)
        .end();
    });
    assert.equal(response.headers["access-control-allow-origin"], app);
    await route.fulfill(response);
  });
  await page.goto(app);
  if (!cold) await button("New practice profile · no invitation").click();
  await page.getByLabel("Local profile name").fill("Garden six");
  await page.getByLabel(/Passphrase/).fill("synthetic only 6");
  await button(cold ? "Open profile" : "Create profile").click();
}
try {
  await sleep(500);
  assert.equal(server.exitCode, null);
  await open(false);
  await button("Check for courses").click();
  await expect(button(/Download Grade/)).toHaveCount(6);
  await expect(page.locator("input[type=file]")).toHaveCount(0);
  await button(/Download Grade 1 /).click();
  await expect.poll(() => paused).toBeTruthy();
  await button("Cancel").click();
  await expect(page.getByText(/Cancelled/)).toBeVisible();
  for (let g = 1; g <= 6; g++) {
    await button(new RegExp("Download Grade " + g + " ")).click();
    await expect(
      page.getByText(g + " saved offline", { exact: true }),
    ).toBeVisible();
    console.log("saved", g);
  }
  assert.equal(starts, 1);
  await ctx.close();
  ctx = undefined;
  const before = requests;
  await open(true);
  for (let g = 1; g <= 6; g++) {
    await button("Grade " + g).click();
    await button("Science").click();
    await expect(
      page.getByRole("heading", { name: "Grade " + g + " · Science" }),
    ).toBeVisible();
    await expect(page.getByText("Look at the flower.")).toBeVisible();
    await expect(page.locator(".practiceCard")).toBeVisible();
    await expect(page.locator("audio,fieldset,[name=invite]")).toHaveCount(0);
    if (g === 1) {
      await page.locator('[data-tile="0"]').click();
      await button("Check activity").click();
      await expect(page.locator("[data-feedback=success]")).toBeVisible();
      await button(/Open PDF preview/).click();
      await expect(
        page.getByText("Page 1 of 1", { exact: true }),
      ).toBeVisible();
    }
    await button("‹ Library").click();
    console.log("offline", g);
  }
  assert.equal(requests, before);
  console.log(
    "PASS six grades, cancellation and resume, verified HTTPS requests",
    requests,
  );
} catch (e) {
  if (page && !page.isClosed())
    console.log((await page.locator("body").innerText()).slice(0, 550));
  throw e;
} finally {
  server.kill();
  await ctx?.close();
}
