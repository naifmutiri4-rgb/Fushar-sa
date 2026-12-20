import assert from 'node:assert/strict'
import {createCipheriv,createHmac,randomBytes,randomUUID} from 'node:crypto'
import {createServer} from 'node:http'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {DatabaseSync} from 'node:sqlite'
import {createApp} from '../engine.mjs'

const dir=mkdtempSync(join(tmpdir(),'fushar-campaign-'))
const path=join(dir,'fixture.sqlite')
const vaultKey=randomBytes(32)
const secret=randomUUID()+randomUUID()
const hookSecret=randomUUID()+randomUUID()
const cronSecret=randomUUID()+randomUUID()
const destination='https://campaign-fixture.invalid/hook'
Object.assign(process.env,{
 ADMIN_PASSWORD:'Campaign-fixture-27!',ADMIN_PASSWORD_HASH:'',ADMIN_SETUP_LOGIN:'',
 STOCK_ENCRYPTION_KEY:'',PAYMENT_WEBHOOK_SECRET:secret,TELEGRAM_BOT_TOKEN:'',
 PROVIDER_API_URL:'',PROVIDER_API_KEY:'',WEBHOOK_SECRET:hookSecret,FUSHAR_WEBHOOK_URL:destination,
 CRON_SECRET:cronSecret,FUSHAR_BROWSER_PIXELS:''
})
const cloud={vaultKey,deferAutomation:true,backups:[],memo:new Map(),async checkpoint(){}}
const app=createApp(path,cloud)
const db=new DatabaseSync(path)
const server=createServer(app.handle)
const fetchLocal=globalThis.fetch
const sent=[]
const attempts=new Map()
globalThis.fetch=async(url,options)=>{
 assert.equal(url,destination,'Integration requests must stay inside the fixture')
 const {headers,body}=options
 const mac=createHmac('sha256',hookSecret).update(headers['X-Fushar-Timestamp']+'.'+body).digest('hex')
 assert.equal(headers['X-Fushar-Signature'],'sha256='+mac)
 const event=JSON.parse(body)
 const count=(attempts.get(event.id)||0)+1
 attempts.set(event.id,count)
 if(event.event==='order.paid'&&event.data.order===1&&count===1)return new Response(null,{status:503})
 sent.push(event)
 return new Response(null,{status:200})
}
function record(kind,key,value){
 db.prepare('INSERT OR REPLACE INTO records VALUES(?,?,?)').run(kind,String(key),JSON.stringify(value))
}
function addCode(sku,text){
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',vaultKey,iv)
 const data=Buffer.concat([iv,cipher.update(text),cipher.final(),cipher.getAuthTag()])
 db.prepare('INSERT INTO codes(hash,sku,secret) VALUES(?,?,?)').run(randomUUID(),sku,data)
}
function p95(values){return [...values].sort((a,b)=>a-b)[Math.ceil(values.length*.95)-1].toFixed(1)}
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const origin='http://127.0.0.1:'+server.address().port
 async function post(route,body,i,headers={}){
  const then=performance.now()
  const response=await fetchLocal(origin+'/api/'+route,{method:'POST',headers:{
   'Content-Type':'application/json','X-Fushar':'1','X-Real-IP':'127.0.1.'+(i+1),...headers
  },body:typeof body==='string'?body:JSON.stringify(body)})
  return {status:response.status,data:await response.json(),ms:performance.now()-then}
 }
 const id=Number(db.prepare("SELECT k FROM records WHERE kind='product' AND json_extract(v,'$.name')='فشار TV'").get().k)
 const sku=id+'-0'
 const prices=JSON.parse(db.prepare('SELECT prices FROM settings').get().prices)
 prices[id][0]=10
 db.prepare('UPDATE settings SET prices=?').run(JSON.stringify(prices))
 record('auto',sku,true)
 record('tracking','main',{webhookOn:'on',webhook:destination})
 record('notify','main',{cartMin:'50'})
 record('automation','main',{delivery:'local',telegramOn:'off',cartMinutes:'30'})
 for(let i=0;i<20;i++)addCode(sku,'fixture-code-'+i)
 const visits=await Promise.all(Array.from({length:100},async()=>{
  const then=performance.now(),response=await fetchLocal(origin)
  const body=await response.text()
  return {status:response.status,ms:performance.now()-then,hasHtml:body.toLowerCase().includes('<!doctype html')}
 }))
 assert.equal(visits.filter(v=>v.status===200&&v.hasHtml).length,100)
 assert.equal(db.prepare('SELECT COUNT(*) count FROM visits').get().count,0)
 const buy=i=>post('order',{key:randomUUID(),items:[{id,d:0,q:1}],method:0,cents:1000,
  phone:'050'+String(1000000+i),attribution:{utm_source:'fixture-ad',utm_campaign:'launch-test',ignored:'not stored'}},i)
 const orders=await Promise.all(Array.from({length:20},(_,i)=>buy(i)))
 assert.equal(orders.filter(x=>x.status===200).length,20)
 const exhausted=await buy(22)
 // out of stock no longer blocks the sale: the order is accepted and delivered by hand after payment
 assert.equal(exhausted.status,200)
 async function pay(order){
  const raw=JSON.stringify({reference:'fushar-'+order,amount:1000,currency:'SAR',status:'paid',payment_id:'campaign-payment-'+order})
  const stamp=String(Math.floor(Date.now()/1000))
  return post('payhook',raw,0,{'X-Fushar-Pay-Timestamp':stamp,
   'X-Fushar-Pay-Signature':'sha256='+createHmac('sha256',secret).update(stamp+'.'+raw).digest('hex')})
 }
 await Promise.all(orders.map(async ({data})=>assert.equal((await pay(data.id)).status,200)))
 const first=orders[0].data.id
 assert.equal((await pay(first)).data.duplicate,true)
 assert.equal((await pay(first)).data.duplicate,true)
 assert.equal(db.prepare('SELECT COUNT(DISTINCT assigned) n FROM codes WHERE assigned IS NOT NULL').get().n,20)
 assert.equal(db.prepare('SELECT COUNT(*) n FROM orders WHERE status=1').get().n,20)
 assert.equal(sent.length,0,'Payment response must not contact integrations')
 const drain=()=>fetchLocal(origin+'/api/drain',{headers:{Authorization:'Bearer '+cronSecret}})
 for(let i=0;i<4;i++){const response=await drain();assert.equal(response.status,200);await response.text()}
 assert.equal(sent.filter(event=>event.event==='order.paid').length,19)
 const retry=db.prepare("SELECT k,v FROM records WHERE kind='sendlog' AND json_extract(v,'$.event')='order.paid' AND json_extract(v,'$.payload.data.order')=1").get()
 const next=JSON.parse(retry.v)
 assert.equal(next.ok,false)
 assert.ok(next.nextAt>Date.now())
 record('sendlog',retry.k,{...next,nextAt:Date.now()-1})
 await (await drain()).text()
 const paid=sent.filter(event=>event.event==='order.paid')
 assert.equal(paid.length,20)
 assert.equal(new Set(paid.map(x=>x.id)).size,20)
 assert.equal(paid[0].data.attribution.utm_campaign,'launch-test')
 assert.ok(paid.every(x=>x.conversion.transactionId==='fushar-order-'+x.data.order&&x.conversion.eventId===x.id&&x.conversion.ga4==='purchase'&&x.conversion.tiktok==='CompletePayment'))
 assert.ok(!Object.hasOwn(paid[0].data.attribution,'ignored'))
 assert.ok(sent.some(event=>event.event==='stock.low'))
 addCode(sku,'fixture-fallback')
 const missing=(await buy(23)).data.id
 db.prepare('DELETE FROM codes WHERE assigned=?').run(missing)
 assert.equal((await pay(missing)).status,200)
 assert.equal(db.prepare('SELECT status FROM orders WHERE id=?').get(missing).status,0)
 addCode(sku,'fixture-paused')
 record('automation','main',{delivery:'local',pauseDelivery:'on',telegramOn:'off'})
 const paused=(await buy(24)).data.id
 assert.equal((await pay(paused)).status,200)
 assert.equal(db.prepare('SELECT status FROM orders WHERE id=?').get(paused).status,0)
 record('automation','main',{delivery:'local',testMode:'on',telegramOn:'off'})
 addCode(sku,'fixture-test-mode')
 const test=(await buy(25)).data.id
 assert.equal((await pay(test)).status,200)
 await (await drain()).text()
 assert.ok(!sent.some(event=>event.data.order===test))
 console.log(JSON.stringify({visits:100,visitP95Ms:p95(visits.map(x=>x.ms)),orders:20,orderP95Ms:p95(orders.map(x=>x.ms)),stockZeroStatus:exhausted.status,distinctDelivered:20,initialPaidEvents:paid.length,
 duplicateWebhooksIgnored:2,manualFallback:true,killSwitch:true,testModeSilent:true,signedOutboxRetry:true,utmPersisted:true},null,2))
}finally{
 globalThis.fetch=fetchLocal
 await new Promise(resolve=>server.close(resolve))
 app.finish()
 db.close()
 rmSync(dir,{recursive:true,force:true})
}
