// Pre-launch load test on an isolated, throwaway database: 40 fake codes, 50 concurrent orders
// (5 waves of 10, then 50 at once), webhook replays, price/coupon tampering and 100 home-page hits.
// Nothing here touches production: the database lives in a temp folder and is deleted at the end.
import assert from 'node:assert/strict'
import {createCipheriv,createHmac,randomBytes,randomUUID} from 'node:crypto'
import {createServer} from 'node:http'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {DatabaseSync} from 'node:sqlite'
import {createApp} from '../engine.mjs'

const secret=randomUUID()+randomUUID()
Object.assign(process.env,{
 ADMIN_PASSWORD:'Readiness-fixture-31!',ADMIN_PASSWORD_HASH:'',ADMIN_SETUP_LOGIN:'',
 STOCK_ENCRYPTION_KEY:'',PAYMENT_WEBHOOK_SECRET:secret,TELEGRAM_BOT_TOKEN:'',
 PROVIDER_API_URL:'',PROVIDER_API_KEY:'',WEBHOOK_SECRET:'',FUSHAR_WEBHOOK_URL:'',CRON_SECRET:'',FUSHAR_BROWSER_PIXELS:''
})
const realFetch=globalThis.fetch
const stat=v=>{const s=[...v].sort((a,b)=>a-b);return {avg:+(s.reduce((a,b)=>a+b,0)/s.length).toFixed(1),p95:+s[Math.ceil(s.length*.95)-1].toFixed(1),max:+s.at(-1).toFixed(1)}}

async function round(label,waves){
 const dir=mkdtempSync(join(tmpdir(),'fushar-ready-')),path=join(dir,'fixture.sqlite'),vaultKey=randomBytes(32)
 const app=createApp(path,{vaultKey,deferAutomation:true,backups:[],memo:new Map(),async checkpoint(){}})
 const db=new DatabaseSync(path),server=createServer(app.handle)
 globalThis.fetch=async url=>{throw Error('outbound call blocked in fixture: '+url)}
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r))
  const origin='http://127.0.0.1:'+server.address().port
  const post=async(route,body,i,headers={})=>{const t=performance.now()
   const r=await realFetch(origin+'/api/'+route,{method:'POST',headers:{'Content-Type':'application/json','X-Fushar':'1','X-Real-IP':'10.9.'+(i>>8)+'.'+(i&255),...headers},body:typeof body==='string'?body:JSON.stringify(body)})
   return {status:r.status,data:await r.json().catch(()=>({})),ms:performance.now()-t}}
  const id=Number(db.prepare("SELECT k FROM records WHERE kind='product' AND json_extract(v,'$.name')='فشار TV'").get().k)
  const sku=id+'-0',prices=JSON.parse(db.prepare('SELECT prices FROM settings').get().prices)
  prices[id]=[19,39,59,89,99];db.prepare('UPDATE settings SET prices=?').run(JSON.stringify(prices))
  db.prepare('INSERT OR REPLACE INTO records VALUES(?,?,?)').run('auto',sku,'true')
  db.prepare('INSERT OR REPLACE INTO records VALUES(?,?,?)').run('automation','main',JSON.stringify({delivery:'local',telegramOn:'off'}))
  for(let i=0;i<40;i++){const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',vaultKey,iv)
   const text=`user${i}|pass${i}|pin${i}`
   db.prepare('INSERT INTO codes(hash,sku,secret) VALUES(?,?,?)').run(randomUUID(),sku,Buffer.concat([iv,c.update(text),c.final(),c.getAuthTag()]))}
  const buy=i=>post('order',{key:randomUUID(),items:[{id,d:0,q:1}],method:0,cents:1900,phone:'05'+String(10000000+i)},i)
  const orders=[]
  for(const size of waves)orders.push(...await Promise.all(Array.from({length:size},(_,k)=>buy(orders.length+k))))
  const ok=orders.filter(o=>o.status===200),refused=orders.filter(o=>o.status!==200)
  const reasons=[...new Set(refused.map(o=>o.data.message))]
  const pay=(order,amount=1900)=>{const raw=JSON.stringify({reference:'fushar-'+order,amount,currency:'SAR',status:'paid',payment_id:'pay-'+order}),stamp=String(Math.floor(Date.now()/1000))
   return post('payhook',raw,0,{'X-Fushar-Pay-Timestamp':stamp,'X-Fushar-Pay-Signature':'sha256='+createHmac('sha256',secret).update(stamp+'.'+raw).digest('hex')})}
  const pays=await Promise.all(ok.map(o=>pay(o.data.id)))
  const dupA=await pay(ok[0].data.id),dupB=await pay(ok[0].data.id)
  const assigned=db.prepare('SELECT assigned FROM codes WHERE assigned IS NOT NULL').all().map(r=>r.assigned)
  const delivered=db.prepare('SELECT COUNT(*) n FROM orders WHERE status=1').get().n
  const manual=db.prepare('SELECT COUNT(*) n FROM orders WHERE status=0').get().n
  // a paid order whose code vanished must fall back to manual, not fail the payment
  const extra=randomBytes(12),c2=createCipheriv('aes-256-gcm',vaultKey,extra)
  db.prepare('INSERT INTO codes(hash,sku,secret) VALUES(?,?,?)').run(randomUUID(),sku,Buffer.concat([extra,c2.update('late|late|0'),c2.final(),c2.getAuthTag()]))
  const late=await buy(900);db.prepare('DELETE FROM codes WHERE assigned=?').run(late.data.id)
  const latePay=await pay(late.data.id),lateStatus=db.prepare('SELECT status FROM orders WHERE id=?').get(late.data.id).status
  // tampering: wrong total, fake coupon, bad amount on the payment webhook, bad signature, negative qty
  const t1=await post('order',{key:randomUUID(),items:[{id,d:4,q:1}],method:0,cents:100,phone:'0590000001'},901)
  const t2=await post('order',{key:randomUUID(),items:[{id,d:4,q:1}],method:0,cents:9900,code:'FREE100',phone:'0590000002'},902)
  const t3=await post('order',{key:randomUUID(),items:[{id,d:0,q:-1}],method:0,cents:-1900,phone:'0590000003'},903)
  const t4src=await post('order',{key:randomUUID(),items:[{id,d:4,q:1}],method:0,cents:9900,phone:'0590000004'},904)
  const t4=t4src.status===200?await pay(t4src.data.id,100):{status:'n/a'}
  const raw=JSON.stringify({reference:'fushar-'+(t4src.data.id||1),amount:9900,currency:'SAR',status:'paid',payment_id:'forged'})
  const t5=await post('payhook',raw,0,{'X-Fushar-Pay-Timestamp':String(Math.floor(Date.now()/1000)),'X-Fushar-Pay-Signature':'sha256='+'0'.repeat(64)})
  const t4paid=t4src.status===200?db.prepare('SELECT status FROM orders WHERE id=?').get(t4src.data.id):null
  const visits=await Promise.all(Array.from({length:100},async()=>{const t=performance.now(),r=await realFetch(origin);await r.text();return {status:r.status,ms:performance.now()-t}}))
  return {label,
   orders:{total:orders.length,accepted:ok.length,refused:refused.length,refusedReasons:reasons,...stat(orders.map(o=>o.ms))},
   payments:{sent:pays.length,ok:pays.filter(p=>p.status===200).length,delivered,manual,duplicateCodes:assigned.length-new Set(assigned).size,...stat(pays.map(p=>p.ms))},
   idempotency:{replay1:dupA.data.duplicate===true,replay2:dupB.data.duplicate===true,deliveredAfterReplays:db.prepare('SELECT COUNT(*) n FROM orders WHERE status=1').get().n},
   manualFallback:{paymentStatus:latePay.status,orderStatus:lateStatus},
   tamper:{wrongTotal:t1.status,fakeCoupon:t2.status,negativeQty:t3.status,underpaidWebhook:t4.status,underpaidOrderState:t4paid,forgedSignature:t5.status},
   visits:{total:100,ok:visits.filter(v=>v.status===200).length,...stat(visits.map(v=>v.ms))}}
 }finally{globalThis.fetch=realFetch;await new Promise(r=>server.close(r));app.finish();db.close();rmSync(dir,{recursive:true,force:true})}
}
const a=await round('5 waves x 10',[10,10,10,10,10])
const b=await round('50 at once',[50])
console.log(JSON.stringify([a,b],null,1))
for(const r of [a,b]){
 // 40 codes in stock: all 50 orders sell, 40 get a code, 10 wait for manual delivery
 assert.equal(r.orders.accepted,50);assert.equal(r.payments.delivered,40);assert.equal(r.payments.manual,10);assert.equal(r.payments.duplicateCodes,0)
 assert.ok(r.idempotency.replay1&&r.idempotency.replay2);assert.equal(r.idempotency.deliveredAfterReplays,40)
 assert.equal(r.manualFallback.paymentStatus,200);assert.equal(r.manualFallback.orderStatus,0)
 assert.equal(r.visits.ok,100)
}
