// Test-only bundle exposes the post-admission writer to synthetic fault injection.
// No signing material or private assets. Never included in the app entry point.
import { build } from "esbuild";
import { chromium, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const result = await build({
  stdin: {
    resolveDir: process.cwd(),
    loader: "tsx",
    contents: `
import {vault,hash,random,enc} from './src/vault.ts'
import {writePages,pageBlob} from './src/sidecar.ts'
import {ZoomPage} from './src/UrduPages.tsx'
import {createRoot} from 'react-dom/client'
import {openDB} from 'idb'
const course='g2-science', pass='disposable test profile'
const base='a'.repeat(64)
const c=document.createElement('canvas');c.width=1024;c.height=1448
const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,1024,1448);ctx.fillStyle='black';ctx.font='40px sans-serif';ctx.fillText('−3 → 0',300,300)
const src=c.toDataURL()
createRoot(document.getElementById('root')).render(<ZoomPage alt="Synthetic page" src={src}/>)
let v
window.start=async(name,create)=>{
v=await vault(name,pass,create?'practice':undefined)
if(create)await v.edit(s=>{
s.books[course]={data:{course},digest:base,localRounds:{animal:[0]},files:{},media:{id:'original'}}
s.recordedVoice={en:'bella'};s.bookmarks={[course]:'animal'}
})
const state=v.state,b=state.books[course],e=b.extra
return [state.bookmarks[course],b.localRounds.animal[0],b.media.id,state.recordedVoice.en,!!state.pendingPages,!!e,e?(await pageBlob(e,e.header.units[0].files[0].images[0])).size>0:false]
}
window.rows=async()=>{const db=await openDB('ema-practice-media');const n=await db.count('assets');db.close();return n}
window.run=async(mode)=>{
const page=await new Promise(r=>c.toBlob(r))
const sha=await hash(new Uint8Array(await page.arrayBuffer()))
const images=Array.from({length:8},()=>({bytes:page.size,sha}))
const h={course,base,revision:1,until:Math.floor(Date.now()/1000)+500,units:[{files:[{images}]}]}
const e={id:enc(random(24)),key:enc(random(32)),target:base,header:h}
await writePages(v,e,new Blob(images.map(()=>page)),0,images,new AbortController().signal,n=>{
if(mode==='expire')h.until=1
if(mode==='crash'&&n===page.size*3){document.title='third';debugger}
})
}
window.removePointer=()=>v.edit(s=>{delete s.books[course].extra})
`,
  },
  bundle: true,
  write: false,
  jsx: "automatic",
  format: "esm",
  define: { "import.meta.env": "{}" },
  plugins: [
    {
      name: "test-export",
      setup(b) {
        b.onLoad({ filter: /\/sidecar\.ts$/ }, ({ path }) => ({
          loader: "ts",
          contents: readFileSync(path, "utf8") + "\nexport {writePages}",
        }));
      },
    },
  ],
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const open = async () => {
    const p = await ctx.newPage();
    await p.route("https://localhost/**", (route) =>
      route.fulfill(
        route.request().url().endsWith("test.js")
          ? { contentType: "text/javascript", body: result.outputFiles[0].text }
          : {
              contentType: "text/html",
              body: '<div id="root"></div><script type="module" src="/test.js"></script>',
            },
      ),
    );
    await p.goto("https://localhost/");
    return p;
  };
  let p = await open();
  const start = (name, create = false) =>
    p.evaluate(([n, c]) => window.start(n, c), [name, create]);
  const rows = () => p.evaluate(() => window.rows());
  const intact = ["animal", 0, "original", "bella", false];
  await start("other", true);
  await p.evaluate(() => window.run("good"));
  await start("active", true);
  const cdp = await ctx.newCDPSession(p);
  await cdp.send("Debugger.enable");
  const paused = new Promise((resolve) => cdp.once("Debugger.paused", resolve));
  p.evaluate(() => window.run("crash")).catch(() => {});
  await paused;
  const crashed = p.waitForEvent("crash", { timeout: 10000 });
  cdp.send("Page.crash").catch(() => {});
  await crashed;
  p = await open();
  assert.equal(await rows(), 11);
  assert.deepEqual(await start("other"), [...intact, true, true]);
  assert.equal(await rows(), 11);
  assert.deepEqual(await start("active"), [...intact, false, false]);
  assert.equal(await rows(), 8);
  await assert.rejects(p.evaluate(() => window.run("expire")));
  assert.equal(await rows(), 8);
  await p.evaluate(() => window.run("good"));
  assert.deepEqual(await start("active"), [...intact, true, true]);
  await p.evaluate(() => window.removePointer());
  await start("active");
  await assert.rejects(p.evaluate(() => window.run("good")));
  console.log(
    "PASS renderer crash after third write, two profiles, rollback, expiry, retry, durable floor",
  );
  const box = p.getByRole("region");
  for (let i = 0; i < 6; i++)
    await p.getByRole("button", { name: "Zoom in" }).click();
  await expect(p.locator("output")).toHaveText("400%");
  await box.focus();
  await p.keyboard.press("End");
  await expect
    .poll(() =>
      box.evaluate((e) => e.scrollTop + e.clientHeight >= e.scrollHeight - 1),
    )
    .toBe(true);
  await box.evaluate((e) => (e.scrollLeft = e.scrollWidth));
  assert(
    await box.evaluate(
      (e) =>
        e.scrollLeft + e.clientWidth >= e.scrollWidth - 1 &&
        e.scrollWidth === 4 * e.clientWidth,
    ),
  );
  await p.getByText("Fit width").click();
  await expect
    .poll(() =>
      box.evaluate((e) => e.scrollTop === 0 && e.scrollWidth === e.clientWidth),
    )
    .toBe(true);
  console.log("PASS 390px fit, 400%, keyboard End, right edge and reset");
} finally {
  await browser.close();
}
