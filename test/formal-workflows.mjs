import assert from 'node:assert/strict'
import {createHash,createHmac,randomBytes} from 'node:crypto'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {Readable} from 'node:stream'
import {DatabaseSync} from 'node:sqlite'
import {createApp} from '../engine.mjs'

const password='Workflow-fixture-27!'
const paymentSecret='synthetic-fixture-payment-key-27!'
Object.assign(process.env,{
 ADMIN_PASSWORD:password, ADMIN_SETUP_LOGIN:'', ADMIN_PASSWORD_HASH:'',
 PAYMENT_WEBHOOK_SECRET:paymentSecret, TELEGRAM_BOT_TOKEN:'', WEBHOOK_SECRET:'',
 PROVIDER_API_URL:'https://provider.invalid', PROVIDER_API_KEY:'fixture-only', PROVIDER_IDEMPOTENCY_VERIFIED:'1'
})
const dir=mkdtempSync(join(tmpdir(),'fushar-workflows-'))
const path=join(dir,'fixture.sqlite')
const calls=[]
const committed=[]
const conflict=new Error('Storage revision changed')
let failCheckpoint=false
let db
let app
const cloud={vaultKey:randomBytes(32),memo:new Map(),backups:[],async checkpoint(){
 if(failCheckpoint){cloud.checkpointError=conflict;throw conflict}
 const running=db.prepare("SELECT k FROM records WHERE kind='providerJob' AND json_extract(v,'$.state')='running'").all()
 committed.push(...running.map(row=>Number(row.k)))
}}
const originalFetch=globalThis.fetch
const status=id=>db.prepare('SELECT status FROM orders WHERE id=?').get(id).status
const record=(kind,key,value)=>db.prepare('INSERT OR REPLACE INTO records VALUES(?,?,?)').run(kind,String(key),JSON.stringify(value))
const order=(id,auto)=>db.prepare('INSERT INTO orders(id,token,phone,method,items,total) VALUES(?,?,?,0,?,100)').run(
 id,'fixture-order-'+id,'0500000000',JSON.stringify([{id:0,d:0,q:1,price:1,auto}])
)
async function request(route,body,{method='POST',cookie='',headers={}}={}){
 const raw=typeof body==='string'?body:JSON.stringify(body)
 const req=Object.assign(Readable.from([raw]),{url:'/api/'+route,method,headers:{'x-fushar':'1',cookie,...headers}})
 let result={}
 await app.handle(req,{
  setHeader(key,value){if(key==='Set-Cookie')result.cookie=value.split(';')[0]},
  writeHead(status){result.status=status},
  end(value){result.body=JSON.parse(value)}
 })
 return result
}
function payment(id,paymentId){
 const body=JSON.stringify({reference:'fushar-'+id,amount:100,currency:'SAR',status:'paid',payment_id:paymentId})
 const stamp=String(Math.floor(Date.now()/1000))
 const signature=createHmac('sha256',paymentSecret).update(stamp+'.'+body).digest('hex')
 return request('payhook',body,{headers:{'x-fushar-pay-timestamp':stamp,'x-fushar-pay-signature':'sha256='+signature}})
}
try{
 app=createApp(path,cloud)
 db=new DatabaseSync(path)
 order(1,true)
 db.prepare('INSERT INTO holds VALUES(?,?)').run(1,Date.now()-1000)
 db.prepare('INSERT INTO codes(hash,sku,secret,assigned) VALUES(?,?,?,?)').run('fixture-stock','0-0',Buffer.from('unused-fixture'),1)
 assert.equal((await payment(1,'fixture-late')).status,200)
 assert.equal(status(1),3)
 assert.equal(db.prepare("SELECT assigned FROM codes WHERE hash='fixture-stock'").get().assigned,null)
 assert.ok(db.prepare("SELECT 1 FROM records WHERE kind='payment' AND k='1'").get())
 order(2,true)
 assert.equal((await payment(2,'fixture-late')).status,200)
 assert.equal(status(2),2)
 assert.equal(db.prepare("SELECT 1 FROM records WHERE kind='payment' AND k='2'").get(),undefined)

 record('automation','main',{delivery:'api',telegramOn:'off'})
 globalThis.fetch=async(url,{headers})=>{
  assert.equal(url,'https://provider.invalid')
  assert.ok(committed.includes(3))
  calls.push(headers['Idempotency-Key'])
  return Response.json({codes:[{sku:'0-0',code:'fixture-provider-result'}]})
 }
 order(3,false)
 assert.equal((await payment(3,'fixture-provider')).status,200)
 assert.equal(status(3),1)
 assert.equal((await payment(3,'fixture-provider')).body.duplicate,true)
 assert.deepEqual(calls,['fushar-order-3'])
 order(4,false)
 failCheckpoint=true
 await assert.rejects(payment(4,'fixture-conflict'),error=>error===conflict)
 assert.deepEqual(calls,['fushar-order-3'])

 failCheckpoint=false
 cloud.checkpoint=async()=>{}
 order(5,false)
 const retriedKeys=[]
 globalThis.fetch=async(_url,{headers})=>{
  retriedKeys.push(headers['Idempotency-Key'])
  return retriedKeys.length===1?new Response(null,{status:503}):Response.json({codes:[{sku:'0-0',code:'fixture-retried-code'}]})
 }
 assert.equal((await payment(5,'fixture-retry')).status,200)
 assert.equal(status(5),0)
 const job=JSON.parse(db.prepare("SELECT v FROM records WHERE kind='providerJob' AND k='5'").get().v)
 assert.equal(job.state,'running')
 assert.equal(job.tries,1)
 assert.ok(job.until>Date.now())
 assert.equal((await payment(5,'fixture-retry')).body.duplicate,true)
 assert.equal(retriedKeys.length,1)
 cloud.memo.clear()
 db.prepare("UPDATE records SET v=? WHERE kind='providerJob' AND k='5'").run(JSON.stringify({...job,until:Date.now()-1}))
 assert.equal((await payment(5,'fixture-retry')).body.duplicate,true)
 assert.deepEqual(retriedKeys,['fushar-order-5','fushar-order-5'])
 assert.equal(status(5),1)

 const claim='z'.repeat(43)
 const claimKey=createHash('sha256').update('claim:'+claim).digest('hex')
 record('claim',claimKey,{id:3,exp:Date.now()+10000})
 assert.equal((await request('claim',{token:claim,id:2,unit:0,action:'view'})).status,404)
 assert.equal((await request('claim',{token:claim,id:3,unit:0,action:'view'})).body.value.code,'fixture-provider-result')
 const lookup=async cookie=>(await request('claim',{subscriptions:true},{cookie})).body.subscriptions
 const cookie='ftvc='+claim
 assert.deepEqual(await lookup(cookie),[]) // other product
 db.prepare('UPDATE orders SET items=? WHERE id=3').run(JSON.stringify([{id:5,d:4,q:1},{id:5,d:1,q:2}]))
 record('delivery',3,'2026-01-01')
 record('expiry','3-0',{end:'2027-04-01'})
 record('expiry','3-1',{end:'2026-04-01'})
 assert.deepEqual(await lookup(''),[])
 const subs=await lookup(cookie+'.'+claim)
 assert.equal(subs.length,2)
 assert.deepEqual(subs.map(s=>s.end),['2027-04-01','2026-04-01'])
 assert.equal(subs[0].start,'2026-01-01')
 assert.deepEqual(Object.keys(subs[0]).sort(),['d','end','id','q','start','status','today'])
 for(const state of [0,2,3,4]){
  db.prepare('UPDATE orders SET status=? WHERE id=3').run(state)
  const rows=await lookup(cookie)
  assert.equal(rows.length,state<3?2:0)
  assert.ok(rows.every(s=>s.start===null&&s.end===null))
 }
 db.prepare('UPDATE orders SET status=1 WHERE id=3').run()
 record('claim',claimKey,{id:3,exp:Date.now()-1})
 assert.deepEqual(await lookup(cookie),[])
 db.prepare("DELETE FROM records WHERE kind='claim' AND k=?").run(claimKey)
 assert.equal((await request('claim',{token:claim})).status,404)

 const owner=await request('login',{name:'owner',password})
 assert.equal(owner.status,200)
 const auth={cookie:owner.cookie}
 assert.equal((await request('design',{})).status,401)
 const state=(await request('design',{}, {...auth,method:'GET'})).body
 const edit=(action,revision,layout)=>request('design',{action,revision,layout},auth)
 const layout={...state.live,order:state.live.order.slice().reverse(),disabled:['poem']}
 assert.equal((await edit('save',0,{...layout,disabled:['products']})).status,400)
 assert.equal((await edit('save',0,{...layout,mobile:'https://example.com'})).status,400)
 for(const invalid of [{theme:'constructor'},{theme:'unlisted'},{card:'row',mobileCols:2},{mobileCols:'1'},{desktopCols:0},{accent:'url(x)'},{footer:'x'},{header:'x'}]){
  assert.equal((await edit('save',0,{...layout,...invalid})).status,400)
 }
 const saved=await edit('save',0,layout)
 assert.equal(saved.status,200)
 assert.deepEqual(saved.body.live,state.live)
 assert.equal((await edit('publish',0)).status,400)
 assert.deepEqual((await edit('publish',1)).body.live,layout)
 assert.deepEqual((await edit('restore',2)).body.live,state.live)
 console.log('PASS: owner-only layout, validation, draft isolation, revision conflict and rollback')
 assert.equal((await request('logout',{}, {cookie:owner.cookie})).status,200)
 assert.equal((await request('data',{}, {method:'GET',cookie:owner.cookie})).status,401)
 console.log('PASS: expired reservation, payment binding, provider checkpoint and replay, claim binding and withdrawal, session revocation')
}finally{
 globalThis.fetch=originalFetch
 app?.finish()
 db?.close()
 rmSync(dir,{recursive:true,force:true})
}
