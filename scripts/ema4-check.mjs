import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const base=pathToFileURL(resolve(process.argv[2])+'/').href
await import(base+'node_modules/fake-indexeddb/auto/index.mjs')
const {importPractice}=await import(base+'src/localPractice.ts')
const read=f=>readFileSync(resolve(process.argv[3],f))
const {pin,manifestSha256}=JSON.parse(read('synthetic.json'))
const bytes=read('synthetic.ema')
const state={localOnly:true,books:{}}
const load=()=>importPractice({state,edit:fn=>fn(state)},new Blob([bytes]),{pin,manifests:[manifestSha256]})
assert.equal(await load(),'g2-science')
bytes[bytes.length-1]^=1
await assert.rejects(load)
console.log('B import and tamper rejection passed')
