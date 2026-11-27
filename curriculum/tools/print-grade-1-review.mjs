import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const [manifest, tools, executablePath] = process.argv.slice(2)
const { chromium } = createRequire(resolve(tools, 'package.json'))('playwright')
const jobs = JSON.parse(await readFile(manifest, 'utf8'))
const browser = await chromium.launch({ executablePath })
try {
  let next = 0
  await Promise.all(Array.from({ length: Math.min(jobs.length, 4) }, async () => {
    const page = await browser.newPage()
    while (next < jobs.length) {
      const [source, target] = jobs[next++]
      await page.goto(pathToFileURL(source).href)
      await page.evaluate(() => document.fonts.ready)
      await page.pdf({ path: target, preferCSSPageSize: true, printBackground: true })
    }
    await page.close()
  }))
} finally {
  await browser.close()
}
