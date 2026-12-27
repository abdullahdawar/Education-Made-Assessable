// Component-only synthetic metadata. No device session, media, or production pins.
import { build } from "esbuild";
import { chromium } from "@playwright/test";
import { fixture } from "../tests/batch-fixture.js";
import assert from "node:assert/strict";
import { resolve } from "node:path";
const { raw, pins, seal } = fixture("a".repeat(64));
const env = {
  MODE: "founder-batch",
  VITE_FOUNDER_DEVICE: pins.device,
  VITE_FOUNDER_UNTIL: String(pins.until),
  VITE_FOUNDER_PIN: pins.pin,
  VITE_FOUNDER_ATTESTATION: pins.attestation,
  VITE_FOUNDER_INDEX: raw,
  VITE_FOUNDER_SIGNATURE: seal(raw),
  VITE_FOUNDER_DIGEST: pins.digest,
};
const { outputFiles } = await build({
  stdin: {
    loader: "tsx",
    resolveDir: process.cwd(),
    contents: `
import {createRoot} from "react-dom/client";
import {LocalLibrary} from "./src/LocalLibrary";
import {BookFriend} from "./src/StoryShelf";
import {loadIndex} from "./src/founder";
import "./src/style.css";
const root=createRoot(document.getElementById('root'));
if(location.hash==="#icon")root.render(<BookFriend/>);
else loadIndex().then(({entries,pin,until})=>{
const books=Object.fromEntries(entries.map(e=>[e.course,{practicePin:pin,digest:e.manifest,expires:until,data:{course:e.course,units:[{id:"test",label:{en:"Test unit"},pages:[],programs:[]}]}}]));
root.render(<LocalLibrary v={{state:{books}}}/>)
})`,
  },
  jsx: "automatic",
  bundle: true,
  write: false,
  outdir: "unused",
  define: {
    "import.meta.env": JSON.stringify(env),
    "process.env.NODE_ENV": '"production"',
  },
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    reducedMotion: "reduce",
    viewport: { width: 1024, height: 1024 },
  });
  page.setDefaultTimeout(3000);
  await page.route("https://shelf.invalid/**", (r) =>
    r.fulfill({ contentType: "text/html", body: '<div id="root"></div>' }),
  );
  async function render(hash) {
    await page.goto("https://shelf.invalid/" + hash);
    await page.addStyleTag({
      content: outputFiles.find((f) => f.path.endsWith(".css")).text,
    });
    await page.addScriptTag({
      content: outputFiles.find((f) => f.path.endsWith(".js")).text,
    });
  }
  const out = process.argv[2];
  if (out) {
    await render("icon#icon");
    await page.addStyleTag({
      content:
        "body{background:linear-gradient(140deg,#4946a0,#262460)}.friend{width:100%;height:auto}",
    });
    await page.locator(".friend").waitFor();
    await page.screenshot({ path: resolve(out, "AppIcon-512@2x.png") });
  }
  await render("library");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.getByText("33 saved offline").waitFor();
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 844 });
    const seen = new Set();
    for (let g = 1; g <= 6; g++) {
      await click("Grade " + g);
      const cards = page.locator("[data-subject]");
      assert.equal(await cards.count(), g <= 3 ? 5 : 6);
      assert(!(await page.getByRole("button", { name: /Remove/ }).count()));
      assert(!/g[1-6]-/.test(await page.locator("body").innerText()));
      assert(
        await page.evaluate(
          () =>
            document.body.scrollWidth <= innerWidth &&
            !document.getAnimations().length &&
            [
              ...document.querySelectorAll(
                ".storyShelf button,.gradeRow button",
              ),
            ].every((b) => b.offsetWidth >= 44 && b.offsetHeight >= 44),
        ),
      );
      if (out && width === 390 && (g === 1 || g === 6))
        await page.screenshot({ path: resolve(out, "grade" + g + ".png") });
      for (const card of await cards.all()) {
        const name = await card.getAttribute("aria-label");
        assert(name && !name.includes("-"));
        await card.focus();
        await page.keyboard.press("Enter");
        await page
          .getByRole("heading", {
            name: "Grade " + g + " · " + name,
            exact: true,
          })
          .waitFor();
        seen.add(g + name);
        await click("‹ Library");
        await page.locator("#shelf:focus").waitFor();
      }
    }
    assert.equal(seen.size, 33);
    console.log(
      width,
      "33 unique subjects, reduced motion, keyboard, touch and overflow passed",
    );
  }
} finally {
  await browser.close();
}
