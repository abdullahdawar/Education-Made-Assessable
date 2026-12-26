import { test, expect } from "@playwright/test";
test("EMA4 synthetic choices, no device speech, stop and cold preference", async ({
  playwright,
}, info) => {
  test.skip(!process.env.EMA_QA_VOICES, "Run tools/test-voices.mjs");
  test.setTimeout(100000);
  const [good, ...bad] = JSON.parse(process.env.EMA_QA_VOICES);
  let ctx, p;
  const button = (name) => p.getByRole("button", { name });
  const select = () => p.getByLabel("Recorded voice");
  const audio = () => p.locator("audio");
  const add = async (file) => {
    await p.getByLabel("Add a signed practice file").setInputFiles(file);
    await expect(p.getByLabel("Add a signed practice file")).toBeEnabled();
  };
  async function open(create) {
    ctx = await playwright.chromium.launchPersistentContext(
      info.outputPath("profile"),
      {
        channel: "chrome",
        offline: !create,
        headless: true,
        viewport: { width: 390, height: 844 },
      },
    );
    p = await ctx.newPage();
    await p.goto("http://127.0.0.1:5393/");
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await ctx.setOffline(true);
    if (create) await button(/New practice/).click();
    await p.getByLabel("Local profile name").fill("Voice Test");
    await p.getByLabel(/Passphrase/).fill("synthetic practice test");
    await button(create ? "Create profile" : "Open profile").click();
  }
  async function play() {
    await button(/Open recording/).click();
    await audio().evaluate((a) => {
      window.lastAudio = a;
      return a.play();
    });
    await expect
      .poll(() => audio().evaluate((a) => a.currentTime))
      .toBeGreaterThan(0);
    return audio().evaluate((a) => a.duration);
  }
  async function stopped() {
    await expect(audio()).toHaveCount(0);
    await expect
      .poll(() =>
        p.evaluate(
          () =>
            window.lastAudio.paused && !window.lastAudio.hasAttribute("src"),
        ),
      )
      .toBe(true);
  }
  try {
    await open(true);
    for (const file of bad) {
      await add(file);
      await expect(p.getByText(/Could not add/)).toBeVisible();
      await expect(p.locator("article")).toHaveCount(0);
    }
    await add(good);
    await expect(select()).toHaveValue("");
    await expect(select().locator("option")).toHaveText([
      "Choose a voice",
      "Synthetic test 1",
      "Synthetic test 2",
    ]);
    await expect(button(/Listen|Open recording/)).toHaveCount(0);
    await select().selectOption("qa-one");
    const first = await play();
    await select().selectOption("qa-two");
    await stopped();
    const second = await play();
    expect(Math.abs(first - second)).toBeGreaterThan(0.1);
    await p
      .getByRole("combobox", { name: "Unit", exact: true })
      .selectOption("1");
    await stopped();
    await expect(select()).toHaveCount(0);
    await p
      .getByRole("combobox", { name: "Unit", exact: true })
      .selectOption("0");
    await expect(select()).toHaveValue("qa-two");
    await play();
    await p.getByLabel("Lesson language").selectOption("ps");
    await stopped();
    await expect(p.locator("article section[lang=en]")).toBeVisible();
    await expect(button(/Listen|Open recording/)).toHaveCount(0);
    await p.getByLabel("Lesson language").selectOption("ur");
    await expect(p.locator("article section[lang=ur]")).toBeVisible();
    await expect(select()).toHaveCount(0);
    await p.getByLabel("Lesson language").selectOption("en");
    await expect(select()).toHaveValue("qa-two");
    await ctx.close();
    await open(false);
    await expect(select()).toHaveValue("qa-two");
    await expect(audio()).toHaveCount(0);
    expect(await play()).toBeCloseTo(second, 2);
    await expect.poll(() => audio().evaluate((a) => a.ended)).toBe(true);
  } finally {
    await ctx?.close();
  }
});
