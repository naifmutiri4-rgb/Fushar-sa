import {readFileSync} from 'node:fs'
import {createHash,createHmac} from 'node:crypto'
import assert from 'node:assert/strict'
import {images} from './cloudflare/images.mjs'
process.env.FUSHAR_STATE_KEY='1'.repeat(64)
process.env.BLOB_READ_WRITE_TOKEN='dummy'
const {default:handler}=await import('./api/panel.mjs')
global.fetch=async(url,o)=>{
 const res={setHeader(){},end(){}}
 await handler({url,headers:{'x-fushar':'1'},method:'POST',body:o.body},res)
 return {status:res.statusCode}
}
const jpg=readFileSync('assets/got-poster.jpg'),id=createHash('sha256').update(jpg).digest('hex')
let content
const bucket={async put(name,b,o){assert.equal(createHash('sha256').update(Buffer.from(b)).digest('hex'),o.sha256);content=b},async get(){return {body:content,httpEtag:'test'}}}
const url='https://test/media/'+id+'.jpg'
const upload=time=>images(new Request(url,{method:'PUT',body:jpg,headers:{'x-image-proof':time+'.'+createHmac('sha256',Buffer.from(process.env.FUSHAR_STATE_KEY,'hex')).update('product-image:'+id+':'+time).digest('hex')}}),bucket)
assert.equal((await upload(Date.now()-90000)).status,403)
assert.equal((await upload(Date.now())).status,201)
assert.deepEqual(Buffer.from(await (await images(new Request(url),bucket)).arrayBuffer()),jpg)
console.log('PASS')
