// Input is the local, allowlisted SVG set checked by ema5-review.py.
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const [mobile,folder]=process.argv.slice(2)
const {chromium}=await import(pathToFileURL(resolve(mobile,'node_modules/playwright/index.mjs')))
const browser=await chromium.launch({headless:true,executablePath:process.env.EMA_CHROMIUM})
try {
  const page=await browser.newPage({offline:true})
  await page.route('**/*',r=>r.abort())
  for(const slug of JSON.parse(readFileSync(resolve(folder,'pictures.json')))){
    assert.match(slug,/^[a-z0-9-]+$/)
    const src=readFileSync(resolve(folder,slug,'source.svg')).toString('base64')
    const rgb=await page.evaluate(async src=>{
      const image=new Image()
      image.src='data:image/svg+xml;base64,'+src
      await image.decode()
      const canvas=document.createElement('canvas')
      canvas.width=768
      canvas.height=432
      const ctx=canvas.getContext('2d')
      ctx.fillStyle='#fff'
      ctx.fillRect(0,0,768,432)
      const scale=Math.min(768/image.width,432/image.height)
      const w=image.width*scale,h=image.height*scale
      ctx.drawImage(image,(768-w)/2,(432-h)/2,w,h)
      const pixels=ctx.getImageData(0,0,768,432).data
      const bytes=new Uint8Array(995328)
      for(let i=0,j=0;i<pixels.length;i+=4){
        if(pixels[i+3]!==255) throw Error('alpha')
        bytes.set(pixels.subarray(i,i+3),j)
        j+=3
      }
      return Array.from(bytes)
    },src)
    assert.equal(rgb.length,995328)
    writeFileSync(resolve(folder,slug,'picture.rgbz'),gzipSync(Buffer.from(rgb)),{flag:'wx'})
  }
}finally{await browser.close()}
