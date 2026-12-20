import assert from 'node:assert/strict'
import {Readable} from 'node:stream'
import {createHmac,randomBytes,scryptSync} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createApp} from '../engine.mjs'
import {readBoundedBody} from '../bounded-body.mjs'
import {providerReady} from '../provider.mjs'

process.env.TELEGRAM_BOT_TOKEN=''
process.env.WEBHOOK_SECRET=''
process.env.FUSHAR_REQUIRE_OWNER_MFA=''
process.env.FUSHAR_REQUIRE_STAFF_MFA=''
process.env.FUSHAR_REQUIRE_STOCK_KEY=''
process.env.ADMIN_PASSWORD='Local-fixture-2026!'
process.env.PAYMENT_WEBHOOK_SECRET='local-fixture-webhook-secret-only-1234'
process.env.PROVIDER_API_URL='https://example.invalid'
process.env.PROVIDER_API_KEY='local-fixture'
delete process.env.PROVIDER_IDEMPOTENCY_VERIFIED
assert.equal(providerReady(),false)
const dir=mkdtempSync(join(tmpdir(),'fushar-security-'))
try {
 const path=join(dir,'fixture.db')
 createApp(path).finish()
 const db=new DatabaseSync(path)
 assert.match(db.prepare('SELECT salt FROM settings').get().salt,/^v3\$/)
 const salt='fixture-legacy-salt'
 db.prepare('INSERT INTO staff VALUES (?,?,?,?)').run('test_sales',salt,scryptSync(process.env.ADMIN_PASSWORD,salt,64),'sales')
 const cart=JSON.stringify([{id:0,d:0,q:1,auto:false,price:1}])
 for(const id of [1,2]) db.prepare('INSERT INTO orders(id,token,phone,method,items,total) VALUES(?,?,?,0,?,100)').run(id,'fixture-'+id,'0500000000',cart)
 const providerCalls=[]
 let checkpointCount=0
 const conflict=new Error('Simulated storage conflict')
 let failCheckpoint=false
 const cloud={vaultKey:randomBytes(32),backups:[],memo:new Map(),async checkpoint(){
  if(failCheckpoint){cloud.checkpointError=conflict;throw conflict}
  checkpointCount++
  const lease=JSON.parse(db.prepare("SELECT v FROM records WHERE kind='providerJob' AND k='3'").get().v)
  assert.equal(lease.state,'running')
  assert.ok(lease.until>Date.now())
 }}
 const app=createApp(path,cloud)
 async function post(url,body,cookie='',headers={}){
  const raw=typeof body==='string'?body:JSON.stringify(body)
  const request=Object.assign(Readable.from([raw]),{url,method:'POST',headers:{'x-fushar':'1',cookie,...headers}})
  let status,response,cookies
  await app.handle(request,{setHeader(k,v){if(k==='Set-Cookie')cookies=v},writeHead(code){status=code},end(v){response=JSON.parse(v)}})
  return {status,response,cookie:cookies?.split(';')[0]}
 }
 const owner=await post('/api/login',{name:'owner',password:process.env.ADMIN_PASSWORD})
 const sales=await post('/api/login',{name:'test_sales',password:process.env.ADMIN_PASSWORD})
 assert.equal(owner.status,200)
 assert.equal(sales.status,200)
 assert.match(db.prepare("SELECT salt FROM staff WHERE name='test_sales'").get().salt,/^v3\$/)
 for(const route of ['status','reveal','relink']){
  assert.equal((await post('/api/'+route,{id:1},sales.cookie)).status,403)
  assert.equal((await post('/api/'+route,{id:1},owner.cookie)).status,403)
 }
 assert.equal((await post('/api/reveal',{id:1})).status,401)
 async function pay(order,amount=100,paymentId='fixture-payment'){
  const body=JSON.stringify({reference:'fushar-'+order,amount,currency:'SAR',status:'paid',payment_id:paymentId})
  const stamp=String(Math.floor(Date.now()/1000))
  const sig=createHmac('sha256',process.env.PAYMENT_WEBHOOK_SECRET).update(stamp+'.'+body).digest('hex')
  return post('/api/payhook',body,'',{'x-fushar-pay-timestamp':stamp,'x-fushar-pay-signature':'sha256='+sig})
 }
 assert.equal((await pay(1,101)).status,200)
 assert.equal(db.prepare('SELECT status FROM orders WHERE id=1').get().status,2)
 assert.equal((await pay(1)).status,200)
 assert.equal((await pay(1)).response.duplicate,true)
 assert.equal((await pay(2)).status,200)
 assert.equal(db.prepare('SELECT status FROM orders WHERE id=2').get().status,2)
 assert.equal((await post('/api/payhook',{})).status,401)
 process.env.FUSHAR_REQUIRE_STAFF_MFA='1'
 assert.equal((await post('/api/login',{name:'test_sales',password:process.env.ADMIN_PASSWORD})).status,401)
 const sharp=(await import('sharp')).default
 const jpeg=await sharp({create:{width:8,height:8,channels:3,background:'#cccccc'}}).jpeg().toBuffer()
 assert.equal((await post('/api/image',{jpg:jpeg.toString('base64')},owner.cookie)).status,200)
 assert.equal((await post('/api/image',{jpg:Buffer.from([255,216,255,1,255,217]).toString('base64')},owner.cookie)).status,400)
 db.prepare('INSERT INTO orders(id,token,phone,method,items,total) VALUES(3,?,?,0,?,100)').run('fixture-3','0500000000',cart)
 db.prepare('INSERT INTO records VALUES(?,?,?)').run('automation','main',JSON.stringify({delivery:'api',telegramOn:'off'}))
 process.env.PROVIDER_IDEMPOTENCY_VERIFIED='1'
 const originalFetch=globalThis.fetch
 globalThis.fetch=async(url,{headers})=>{
  assert.equal(url,'https://example.invalid')
  assert.equal(checkpointCount,1)
  providerCalls.push(headers['Idempotency-Key'])
  return Response.json({codes:[{sku:'0-0',code:'local-fixture-code'}]})
 }
 try{
  assert.equal((await pay(3,100,'fixture-provider')).status,200)
  assert.equal((await pay(3,100,'fixture-provider')).response.duplicate,true)
  assert.deepEqual(providerCalls,['fushar-order-3'])
  assert.equal(db.prepare('SELECT status FROM orders WHERE id=3').get().status,1)
  db.prepare('INSERT INTO orders(id,token,phone,method,items,total) VALUES(4,?,?,0,?,100)').run('fixture-4','0500000000',cart)
  failCheckpoint=true
  await assert.rejects(pay(4,100,'fixture-conflict'),error=>error===conflict)
  assert.deepEqual(providerCalls,['fushar-order-3'])
 }finally{globalThis.fetch=originalFetch}
 app.finish()
 db.close()
 assert.equal((await readBoundedBody(new Request('https://example.invalid',{method:'POST',body:'ب'}),2)).length,2)
 const stream=new ReadableStream({start(c){c.enqueue(new Uint8Array(2));c.enqueue(new Uint8Array(2));c.close()}})
 assert.equal(await readBoundedBody(new Request('https://example.invalid',{method:'POST',body:stream,duplex:'half'}),3),null)
 console.log('PASS: KDF migration, access and MFA enforcement, signed payments and replay binding, provider checkpoint and replay, image decoding, byte limits')
} finally {
 rmSync(dir,{recursive:true,force:true})
}
