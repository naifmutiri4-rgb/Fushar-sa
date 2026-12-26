import {changeDesign,initialDesign,themeCSS} from './fs-design.mjs'
import {customerService,gulf} from './customer.mjs'

import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {randomBytes, timingSafeEqual} from 'node:crypto'

import {createCipheriv,createDecipheriv,createHash,createHmac} from 'node:crypto'
import {existsSync,writeFileSync,mkdirSync,readdirSync,statSync} from 'node:fs'
import {fulfill,providerReady} from './provider.mjs'
import {verifyPayment,paymentReady} from './payment.mjs'
import {claimMatchesOrder,mayWritePanel,paymentMatchesOrder,reservationExpired,sessionIsLive} from './workflow-rules.mjs'
import {bootstrapLogin,bootstrapPassword,hashPw,newSalt,passwordPrefix,strong} from './admin-password.mjs'
export function createApp(database,cloud){
const db=new DatabaseSync(database)
db.exec(`CREATE TABLE IF NOT EXISTS settings(id INTEGER PRIMARY KEY, salt TEXT, hash BLOB, prices TEXT);
CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY, token TEXT UNIQUE, phone TEXT, method INTEGER, items TEXT, total INTEGER, status INTEGER DEFAULT 2, created TEXT DEFAULT CURRENT_TIMESTAMP)`)
const token=()=>randomBytes(24).toString('hex')
db.exec('CREATE INDEX IF NOT EXISTS orders_status_created ON orders(status,created); CREATE INDEX IF NOT EXISTS orders_phone_status ON orders(phone,status)')
const settings=()=>db.prepare('SELECT * FROM settings WHERE id=1').get()
const previewBootstrap=cloud?.demo?cloud.previewBootstrap:null
const firstSetup=!settings()
if(firstSetup){
 if(!/^[a-zA-Z0-9_-]{3,24}$/.test(bootstrapLogin()))throw Error('Invalid administrator login configuration')
 const saltHash=previewBootstrap?(()=>{const salt=newSalt();return {salt,hash:hashPw(previewBootstrap.password,salt)}})():bootstrapPassword()
 const {salt,hash}=saltHash
 db.prepare('INSERT INTO settings VALUES(1,?,?,?)').run(salt,hash,JSON.stringify([[11,33,132],[10,30,120],[10,30,120],[],[]]))
}
const sessions=new Map()
db.exec('CREATE TABLE IF NOT EXISTS runtime(id INTEGER PRIMARY KEY, value TEXT)')
const runtime=JSON.parse(db.prepare('SELECT value FROM runtime WHERE id=1').get()?.value||'{}')
for(const [id,user] of runtime.users||[])if(user.expires>Date.now()){
 if(user.role==='owner')user.actor='المالك'
 if(user.seed)user.seed=Buffer.from(user.seed.data)
 sessions.set(id,user)
}
const design=readFileSync(new URL('./store/design.html',import.meta.url),'utf8')
const store=readFileSync(new URL('./store/index.html',import.meta.url),'utf8')
db.exec(`CREATE TABLE IF NOT EXISTS records(kind TEXT, k TEXT, v TEXT, PRIMARY KEY(kind,k));
CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,actor TEXT, action TEXT, time TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS staff(name TEXT PRIMARY KEY, salt TEXT, hash BLOB, role TEXT)`)
const get=(kind,key)=>JSON.parse(db.prepare('SELECT v FROM records WHERE kind=? AND k=?').get(kind,String(key))?.v||'null')
const put=(kind,key,value)=>db.prepare('INSERT OR REPLACE INTO records VALUES(?,?,?)').run(kind,String(key),JSON.stringify(value))
const drop=(kind,key)=>db.prepare('DELETE FROM records WHERE kind=? AND k=?').run(kind,String(key))
if(!get('migration','benefit1'))transaction(()=>{
 const defaults=[['بدون إعلانات يوتيوب','شاهد بدون انتظار زر التخطّي. قد تبقى رعايات داخل المقطع.'],['تحميل المقاطع','نزّل المقاطع المتاحة قبل السفر وشاهدها بدون إنترنت.'],['التشغيل في الخلفية','اقفل الشاشة واستمر بالاستماع وأنت في الطريق.'],['YouTube Music','استمع إلى قوائمك المفضلة مع YouTube Music Premium.']]
 defaults.forEach(([title,text],i)=>put('benefit','base'+i,{title,text,rank:String(i+1),state:'visible'}))
 put('migration','benefit1',true)
})
function records(kind){
 return Object.fromEntries(db.prepare('SELECT k,v FROM records WHERE kind=?').all(kind).map(row=>[row.k,JSON.parse(row.v)]))
}
function log(actor,action){db.prepare('INSERT INTO audit(actor,action) VALUES(?,?)').run(actor,action)}
function transaction(fn){
 db.exec('BEGIN IMMEDIATE')
 try{const result=fn();db.exec('COMMIT');return result}
 catch(error){db.exec('ROLLBACK');throw error}
}
const today=()=>new Date(Date.now()+10800000).toISOString().slice(0,10)
const kinds=['stock','coupon','offer','ticket','note','show','theme','settings','integration','expiry','alert','cart','delivery','fees']
function check(ok,message='راجع الحقول المدخلة'){if(!ok)throw new RangeError(message)}
function saveRecord({kind,key,values,remove},actor){
 check((kinds.includes(kind)||managers.includes(kind))&&kind!=='delivery'&&typeof key==='string'&&/^[\w.-]{1,70}$/.test(key)&&!Object.hasOwn(Object.prototype,key))
 if(remove){check(kind!=="product");drop(kind,key);return}
 check(values&&Object.values(values).every(v=>typeof v==='string'&&v.length<=(kind==='actmpl'?1500:300)&&!/[<>"&]/.test(v)))
 if(managers.includes(kind))return extraRecord(kind,key,values)
 const v=values
 const fields={stock:['qty','cost'],coupon:['percent','start','end'],offer:['percent','start','end'],ticket:['subject','message','state'],note:['text'],show:['title','rating'],theme:['first','second'],settings:['threshold','target'],integration:['whatsapp'],expiry:['end'],fees:['amount'],alert:['title','date']}
 check(fields[kind]?.every(field=>typeof v[field]==='string'&&v[field].trim()))
 for(const field of ['start','end','date'])if(v[field])check(/^\d{4}-\d{2}-\d{2}$/.test(v[field])&&new Date(v[field]).toISOString().slice(0,10)===v[field])
 if(kind==='ticket'){
  check((!v.order||/^\d{1,9}$/.test(v.order))&&(!v.phone||/^\+?\d{8,15}$/.test(v.phone))&&(!v.priority||['عاجل','عادي','منخفض'].includes(v.priority)),'راجع رقم الطلب والجوال والأولوية')
  const old=get('ticket',key)
  v.opened=old?.opened||String(Date.now())
  v.answered=old?.answered||(v.state!=='جديدة'?String(Date.now()):'')
  if(old?.lateSent)v.lateSent=old.lateSent
 }
 if(kind==='stock')check(Number.isFinite(+v.cost))
 if(kind==='show')check(+key<catalog.length)
 if(kind==='expiry')check(/^\d+-\d+$/.test(key))
 if(kind==='theme')check(v.first.length<=40&&v.second.length<=40)
 if(kind==='stock')check(/^[0-9]{1,3}-[0-9]+$/.test(key)&&Number(key.split('-')[1])<durationsOf(Number(key.split('-')[0])).length&&/^\d{1,6}$/.test(v.qty)&&Number(v.cost)>=0)
 if(['coupon','offer'].includes(kind)){
  check(+v.percent>0&&+v.percent<=100&&v.end>=v.start&&/^\d{4}-\d{2}-\d{2}$/.test(v.end))
  if(kind==='coupon')check(/^[A-Z0-9_-]{2,24}$/.test(key))
  else check(/^(0|[1-9]\d*)$/.test(key)&&Number(key)<JSON.parse(settings().prices).length)
 }
 if(kind==='fees')check(+v.amount>=0&&Number.isFinite(+v.amount))
 if(kind==='integration')check(/^9665\d{8}$/.test(v.whatsapp))
 if(kind==='settings')check(/^\d{1,5}$/.test(v.threshold))
 if(kind==='show')check(/^\d+$/.test(key)&&+v.rating>=0&&+v.rating<=10)
 if(kind==='cart')throw Error()
 put(kind,key,v)
}
function active(v){return v&&v.start<=today()&&v.end>=today()}
const percent=v=>Number.isInteger(+v)&&+v>0&&+v<=50?+v:0
const pairRate=percent(process.env.FUSHAR_PAIR_PERCENT)
function loyalty(uid){
 const rate=percent(process.env.FUSHAR_RENEW_PERCENT)
 if(!uid||!rate)return 0
 const rows=db.prepare("SELECT o.id,o.items FROM orders o JOIN records r ON r.kind='customerOrder' AND r.k=CAST(o.id AS TEXT) WHERE o.status=1 AND r.v=?").all(JSON.stringify(uid))
 return rows.some(o=>!get('testOrder',o.id)&&JSON.parse(o.items).some((line,i)=>planInfo[line.id]?.key==='fushartv'&&get('expiry',o.id+'-'+i)?.end>today()))?rate:0
}
function calculate(items,code,prices,renewal=0){
 check(Array.isArray(items)&&items.length>0&&items.length<=15)
 const coupon=code?get('coupon',code):null
 if(code)check(active(coupon),'الكوبون غير صالح أو انتهت مدته')
 const seen=new Set()
 let total=0
 const lines=items.map(({id,d,q})=>{
  const key=id+'-'+d
  check(!seen.has(key)&&[id,d,q].every(Number.isInteger)&&q>0&&q<=9&&prices[id]?.[d])
  seen.add(key)
  const stock=get('stock',key)
  check(!gone(get('product',id)),'المنتج غير متاح')
  const limit=+get('product',id)?.maxQty||0
  check(!limit||q<=limit,'الحد الأقصى لهذه الباقة '+String(limit).replace(/\d/g,x=>'٠١٢٣٤٥٦٧٨٩'[x])+' لكل طلب')
  // out of stock no longer blocks the sale: the paid order falls back to manual delivery with an alert
  const offer=get('offer',id)
  const discounts=Object.values(records('bundle')).filter(b=>[b.first,b.second].includes(String(id))&&[b.first,b.second].every(k=>items.some(x=>x.id===+k)))
  const discount=Math.max(planInfo[id]?.key==='fushartv'?Math.max(q===2?pairRate:0,renewal):0,...discounts.map(b=>+b.percent),active(offer)?+offer.percent:0,coupon?+coupon.percent:0)
  const cents=Math.round(prices[id][d]*(100-discount))
  total+=cents*q
  return {id,d,q,auto:auto(key),price:cents/100,cost:stock?+stock.cost:null,discount}
 })
 return {lines,total}
}
function deliver(id){
 const order=db.prepare('SELECT * FROM orders WHERE id=?').get(id)
 const date=today()
 put('delivery',id,date)
 JSON.parse(order.items).forEach((item,i)=>{
  const end=new Date(date)
  if(planInfo[item.id]?.key==='fushartv'&&Number.isInteger([30,90,180,365,455][item.d])){
   end.setUTCDate(end.getUTCDate()+[30,90,180,365,455][item.d])
   put('expiry',id+'-'+i,{end:end.toISOString().slice(0,10)})
   return
  }
  end.setUTCDate(1)
  end.setUTCMonth(end.getUTCMonth()+monthsOf(item.id,item.d))
  const last=new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()+1,0))
  end.setUTCDate(Math.min(last.getUTCDate(),Number(date.slice(-2))))
  put('expiry',id+'-'+i,{end:end.toISOString().slice(0,10)})
 })
}
// durations per product, read from the store's CONFIG.plans (label and months)
const planInfo=(()=>{const from=store.indexOf('plans:{'),body=store.slice(from,store.indexOf('\n  }',from))
 return [...body.matchAll(/^\s*([a-z0-9]+):\[(.*)\],?\s*$/gm)].map(m=>{const items=[...m[2].matchAll(/\{d:"([^"]+)"(?:,m:(\d+))?/g)]
  return {key:m[1],labels:items.map(x=>x[1]),months:items.map((x,k)=>+x[2]||[1,3,12][k])}})})()
const basePlan=planInfo.find(p=>p.key==='fushartv')
const durationsOf=i=>planInfo[i]?.labels.length?planInfo[i].labels:basePlan?.labels.length?basePlan.labels:['شهر','٣ أشهر','سنة']
const monthsOf=(i,d)=>planInfo[i]?.labels.length?planInfo[i].months[d]:basePlan?.months[d]??[1,3,12][d]
const gone=p=>p?.state==='hidden'||p?.state==='deleted'
const catalog=[...store.slice(store.indexOf('const P=['),store.indexOf('const publicData=')).matchAll(/\{s:"([^"]+)",t:"([^"]+)"/g)].map(m=>m[2])
const slugs=[...store.slice(store.indexOf('const P=['),store.indexOf('const publicData=')).matchAll(/\{s:"([^"]+)",t:"([^"]+)"/g)].map(m=>m[1])
// one-time: retire the old platform products (kept for order history) and make sure Fushar TV exists at its slot
if(!get('migration','fushartv')){
 const ftv=planInfo.findIndex(p=>p.key==='fushartv')
 if(ftv>=0)transaction(()=>{
  const plans=JSON.parse(settings().prices)
  const oldNames=['نتفلكس','شاهد','OSN+','برايم فيديو','يوتيوب بريميوم']
  for(let i=0;i<ftv;i++){
   const p=get('product',i)
   put('product',i,{name:p?.name||oldNames[i]||'منتج محذوف',description:p?.description||'',color:p?.color||'#777777',rank:p?.rank||String(i),state:'deleted',image:p?.image||''})
   plans[i]=[]
   db.prepare('DELETE FROM records WHERE kind=? AND k=?').run('offer',String(i))
  }
  while(plans.length<=ftv)plans.push([])
  for(const [k,b] of Object.entries(records('bundle')))if(+b.first<ftv||+b.second<ftv)db.prepare('DELETE FROM records WHERE kind=? AND k=?').run('bundle',k)
  if(!get('product',ftv))put('product',ftv,{name:'فشار TV',description:'قنوات مباشرة، ومباريات، وأفلام، ومسلسلات. على جوالك وتلفزيونك.',color:'#DAFF55',rank:'0',state:'visible',image:''})
  db.prepare('UPDATE settings SET prices=?').run(JSON.stringify(plans))
  put('migration','fushartv',{at:new Date().toISOString()})
  db.prepare('INSERT INTO audit(actor,action) VALUES(?,?)').run('النظام','حذف المنتجات القديمة وإضافة فشار TV')
 })
}

// one-time: the 15-month Fushar TV plan was dearer per month than 12 months (119 vs 89); owner approved 99
if(!get('migration','ftv15at99')){
 const ftv=planInfo.findIndex(p=>p.key==='fushartv'),plans=JSON.parse(settings().prices)
 const d=planInfo[ftv]?.months.indexOf(15)
 if(ftv>=0&&d>=0&&plans[ftv]?.[d]===119){plans[ftv][d]=99;db.prepare('UPDATE settings SET prices=?').run(JSON.stringify(plans));db.prepare('INSERT INTO audit(actor,action) VALUES(?,?)').run('النظام','سعر فشار TV سنة + ٣ أشهر: ١١٩ ← ٩٩ ريال')}
 put('migration','ftv15at99',{at:new Date().toISOString()})
}

db.exec(`CREATE TABLE IF NOT EXISTS codes(hash TEXT PRIMARY KEY, sku TEXT, secret BLOB, assigned INTEGER);
CREATE TABLE IF NOT EXISTS holds(id INTEGER PRIMARY KEY,deadline INTEGER);
CREATE TABLE IF NOT EXISTS visits(visitor TEXT, day TEXT, last INTEGER, device TEXT, source TEXT, PRIMARY KEY(visitor,day));`)
try{db.exec('ALTER TABLE codes ADD COLUMN batch TEXT')}catch{}
db.exec(`CREATE INDEX IF NOT EXISTS codes_sku_assigned ON codes(sku,assigned);
CREATE INDEX IF NOT EXISTS codes_assigned ON codes(assigned);
CREATE INDEX IF NOT EXISTS holds_deadline ON holds(deadline);
CREATE INDEX IF NOT EXISTS sendlog_due ON records(json_extract(v,'$.nextAt')) WHERE kind='sendlog';
CREATE INDEX IF NOT EXISTS payment_reference ON records(json_extract(v,'$.paymentId')) WHERE kind='payment'`)
const keyFile=database+'.key'
if(!cloud&&!existsSync(keyFile)&&(db.prepare('SELECT 1 FROM codes LIMIT 1').get()||get('security','otp')||get('security','ownerLoginSealed')))throw Error('Missing vault key')
if(!cloud&&!existsSync(keyFile))writeFileSync(keyFile,randomBytes(32),{flag:'wx',mode:0o600})
const vaultKey=cloud?cloud.vaultKey:readFileSync(keyFile)
// Account data (usernames, passwords, codes, profile pins) is sealed with AES-256-GCM.
// The key is STOCK_ENCRYPTION_KEY from the server env; vaultKey stays only for duplicate
// checks (HMAC) and to read data sealed before the key was set.
const stockKey=/^[a-f0-9]{64}$/i.test(process.env.STOCK_ENCRYPTION_KEY||'')?Buffer.from(process.env.STOCK_ENCRYPTION_KEY,'hex'):null
const sealKey=stockKey||vaultKey
function seal(text){
 const iv=randomBytes(12)
 const cipher=createCipheriv('aes-256-gcm',sealKey,iv)
 return Buffer.concat([iv,cipher.update(text,'utf8'),cipher.final(),cipher.getAuthTag()])
}
function openSealed(key,raw){
 const cipher=createDecipheriv('aes-256-gcm',key,raw.subarray(0,12))
 cipher.setAuthTag(raw.subarray(-16))
 return Buffer.concat([cipher.update(raw.subarray(12,-16)),cipher.final()]).toString()
}
function unseal(bytes){
 const raw=Buffer.from(bytes)
 try{return openSealed(sealKey,raw)}catch(error){if(sealKey===vaultKey)throw Error('Sealed data unreadable');return openSealed(vaultKey,raw)}
}
// one-time: re-seal everything with STOCK_ENCRYPTION_KEY once it is set
if(stockKey){
 const mark=createHmac('sha256',stockKey).update('fingerprint').digest('hex').slice(0,16)
 if(get('migration','stockKey')!==mark)transaction(()=>{
  for(const row of db.prepare('SELECT hash,secret FROM codes').all())db.prepare('UPDATE codes SET secret=? WHERE hash=?').run(seal(unseal(row.secret)),row.hash)
  const otp=get('security','otp')
  if(otp)put('security','otp',seal(unseal(Buffer.from(otp,'base64'))).toString('base64'))
  const sealedLogin=get('security','ownerLoginSealed')
  if(sealedLogin)put('security','ownerLoginSealed',seal(unseal(Buffer.from(sealedLogin,'base64'))).toString('base64'))
  put('migration','stockKey',mark)
  log('النظام','تشفير بيانات المخزون بمفتاح الخادم')
 })
}
if(!get('security','ownerLoginSealed')){
 const previous=get('security','ownerLogin')
 const login=previous||(firstSetup?(previewBootstrap?.name||bootstrapLogin()):'owner')
 if(!/^[a-zA-Z0-9_-]{3,24}$/.test(login))throw Error('Invalid administrator login configuration')
 db.exec('PRAGMA secure_delete=ON')
 transaction(()=>{
  put('security','ownerLoginSealed',seal(login).toString('base64'))
  drop('security','ownerLogin')
  if(previous)db.prepare("UPDATE audit SET actor='المالك' WHERE actor=?").run(previous)
 })
}
const free=sku=>db.prepare('SELECT COUNT(*) AS n FROM codes WHERE sku=? AND assigned IS NULL').get(sku).n
const auto=sku=>!!get('auto',sku)
function importCodes({sku,text='',format='code',profile,server='',batchName='',supplier='',cost='',bought='',lead=''}){
 let added=0,skipped=0
 const meta={name:String(batchName).trim().slice(0,60),supplier:String(supplier).trim().slice(0,60),cost:String(cost).trim(),bought:String(bought).trim(),lead:String(lead).trim()}
 check(!/[<>"&`$\\]/.test(meta.name+meta.supplier)&&(!meta.cost||/^\d{1,7}(\.\d{1,2})?$/.test(meta.cost))&&(!meta.bought||/^\d{4}-\d{2}-\d{2}$/.test(meta.bought))&&(!meta.lead||/^\d{1,4}$/.test(meta.lead)),'راجع بيانات الدفعة')
 const batchId=Date.now().toString(36)+randomBytes(2).toString('hex')
 if(profile)format='profile'
 check(typeof sku==='string'&&/^(0|[1-9]\d{0,2})-\d$/.test(sku)&&JSON.parse(settings().prices)[+sku.split('-')[0]]&&typeof text==='string')
 const login=format==='login'
 const count={profile:4,code:1,pair:2,triple:3,login:2}[format]
 check(Number.isInteger(count))
 const batch=profile?[profile]:text.split(/\r?\n/).filter(row=>row.trim())
 check(typeof server==='string','راجع السيرفر')
 check(batch.length&&batch.length<=500,'أدخل من ١ إلى ٥٠٠ وحدة')
 for(const [index,row] of batch.entries()){
  const parts=profile?[profile.email,profile.password,profile.profile,profile.pin]:count===1?[row.trim()]:row.split(row.includes('\t')?'\t':'|')
  const error='راجع بيانات السطر '+(index+1)
  // login rows may carry a third column: the server (a URL or any text) delivered with the account
  const host=login?String(parts.length===3?parts.pop():server||'').trim():''
  if(login)check(host.length<=300&&!/[\u0000-\u001f<>]/.test(host),'راجع السيرفر في السطر '+(index+1))
  check(parts.length===count&&parts.every(x=>x.trim()&&x.length<=200),error)
  const email=count>1&&!login?parts[0].trim():''
  const username=login?parts[0].trim():''
  if(login)check(/^\S{2,80}$/.test(username),error)
  if(count>1&&!login)check(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email),error)
  const digits=x=>x.trim().replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c))
  const number=count===4?digits(parts[2]):''
  const pin=count===4?digits(parts[3]):''
  if(count===4)check(/^\d{1,5}$/.test(number)&&Number(number)>0&&/^\d{1,12}$/.test(pin),'راجع رقم الملف ورمز الملف في السطر '+(index+1))
  const code=count===1||count===3?parts.at(-1).trim():''
  const value=count===1?code:JSON.stringify(login?{username,password:parts[1].trim(),...(host?{server:host}:{})}:{email,password:parts[1],code,profile:number,pin})
  const account=email.toLowerCase()
  const accountHash=createHmac('sha256',vaultKey).update('account:'+account).digest('hex')
  if(count===4){
   check(!db.prepare('SELECT 1 FROM codes WHERE hash=?').get(accountHash),'سبق تسجيل البريد كحساب كامل')
   put('profileAccount',accountHash,true)
  }else if(email)check(!get('profileAccount',accountHash),'سبق تسجيل ملفات لهذا البريد')
  const identities=count===4?['profile:'+sku.split('-')[0]+':'+account+':'+Number(number)]:count===1?[code]:login?['login:'+username.toLowerCase()]:['account:'+email.toLowerCase(),...(code?[code]:[])]
  const hashes=identities.map(x=>createHmac('sha256',vaultKey).update(x).digest('hex'))
  if(hashes.some(hash=>db.prepare('SELECT 1 FROM codes WHERE hash=?').get(hash)||get('usedCode',hash))){skipped++;continue}
  if(hashes[1])put('usedCode',hashes[1],true)
  db.prepare('INSERT INTO codes(hash,sku,secret,assigned,batch) VALUES(?,?,?,NULL,?)').run(hashes[0],sku,seal(value),batchId)
  added++
  if(count>1)put('structured',hashes[0],true)
 }
 check(added||!skipped,'كل الأسطر مكررة، ما أُضيف شيء')
 put('auto',sku,true)
 const unit=meta.cost&&added?Math.round(+meta.cost/added*100)/100:null
 if(added)put('batch',batchId,{...meta,sku,count:added,skipped,unit:unit==null?'':String(unit),time:Date.now()})
 log('owner','استيراد رموز '+sku+' · أُضيف '+added+(skipped?' · تجاهل '+skipped+' مكرر':'')+(meta.supplier?' · المورد '+meta.supplier:''))
 return {added,skipped}
}
function reserve(id,lines){
 for(const x of lines){
  if(!x.auto)continue
  const sku=x.id+'-'+x.d
  // hold what is in stock; a shortfall is delivered manually after payment
  db.prepare('UPDATE codes SET assigned=? WHERE hash IN (SELECT hash FROM codes WHERE assigned IS NULL AND sku=? ORDER BY rowid LIMIT ?)').run(id,sku,x.q)
 }
 const minutes=Number(get('policy','main')?.minutes||30)
 db.prepare('INSERT INTO holds VALUES(?,?)').run(id,Date.now()+minutes*60000)
}
function cancel(id,actor){
 const order=db.prepare('SELECT items FROM orders WHERE id=? AND status=2').get(id)
 check(order,'الطلب غير قابل للإلغاء')
 for(const x of JSON.parse(order.items)){
  const sku=x.id+'-'+x.d
  const stock=get('stock',sku)
  if(stock&&x.cost!=null&&!x.auto)put('stock',sku,{...stock,qty:String(+stock.qty+x.q)})
 }
 db.prepare('UPDATE codes SET assigned=NULL WHERE assigned=?').run(id)
 db.prepare('UPDATE orders SET status=3 WHERE id=?').run(id)
 db.prepare('DELETE FROM holds WHERE id=?').run(id)
 log(actor,'إلغاء #'+id)
}
function expire(){
 const due=db.prepare('SELECT id FROM holds WHERE deadline<=?').all(Date.now())
 if(due.length)transaction(()=>due.forEach(x=>cancel(x.id,'انتهاء الحجز')))
}
if(!cloud)setInterval(expire,30000).unref()
const folder=database+'.backups'
mkdirSync(folder,{recursive:true})
function snapshot(){
 const file=folder+'/'+Date.now()+'.sqlite'
 db.prepare('VACUUM INTO ?').run(file)
 const copy=new DatabaseSync(file)
 try{copy.exec('DELETE FROM runtime; VACUUM')}finally{copy.close()}
 return file
}
function backupDaily(){
 const latest=Number(readdirSync(folder).sort().at(-1)?.split('.')[0]||0)
 if(!cloud&&Date.now()-latest>=86400000)snapshot()
}
backupDaily()
if(!cloud)setInterval(backupDaily,3600000).unref()
function analytics(){
 db.prepare("DELETE FROM visits WHERE last<?").run(Date.now()-90*86400000)
 return db.prepare('SELECT day,source,device,count(*) AS n,sum(last>?) AS live FROM visits GROUP BY day,source,device').all(Date.now()-300000)
}
const managers=['backupsched','notify','reportsched','psched','otag','skulimit','actmpl','benefit','product','expense','supplier','template','policy','review','affiliate','reward','appearance','campaign','bundle','tracking','automation']
const shopNames=['نتفلكس','شاهد','OSN+','برايم فيديو','يوتيوب بريميوم']
function extraRecord(kind,key,v){
 if(kind==='backupsched'){
  check(key==='main'&&['daily','weekly','off'].includes(v.freq),'اختر تكرار النسخ')
  for(const f of Object.keys(v))if(f!=='freq')delete v[f]
 }
 if(kind==='notify'){
  check(key==='main')
  for(const f of Object.keys(v))check(NOTIFY_KEYS.includes(f)||f==='cartMin','راجع إعدادات التنبيهات')
  for(const f of NOTIFY_KEYS)check(['on','off'].includes(v[f]||'on'),'راجع إعدادات التنبيهات')
  check(/^\d{0,5}$/.test(v.cartMin||''),'اكتب حد السلة بالريال')
 }
 if(kind==='reportsched'){
  check(key==='main'&&['off','weekly','monthly'].includes(v.freq),'اختر تكرار التقرير')
  for(const f of Object.keys(v))if(f!=='freq')delete v[f]
 }
 if(kind==='psched'){
  const plans=JSON.parse(settings().prices),old=get('psched',key),T=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/
  check(/^[a-z0-9]{4,16}$/.test(key)&&/^(0|[1-9]\d{0,2})$/.test(v.i||'')&&/^\d$/.test(v.d||'')&&plans[+v.i]?.[+v.d]!=null&&!gone(get('product',v.i)),'اختر منتجًا ومدة لها سعر')
  check(/^\d{1,5}(\.\d{1,2})?$/.test(v.price||'')&&+v.price>=.01,'اكتب سعرًا صحيحًا')
  check(T.test(v.at||'')&&(!v.until||(T.test(v.until)&&v.until>v.at)),'اكتب وقت البداية، والنهاية بعدها إن وجدت')
  check(!old||old.state==='waiting','الجدولة بدأت. احذفها وأنشئ جدولة جديدة')
  for(const f of Object.keys(v))if(!['i','d','price','at','until'].includes(f))delete v[f]
  if(!v.until)delete v.until
  v.state='waiting'
 }
 if(kind==='skulimit')check(/^(0|[1-9]\d{0,2})-\d$/.test(key)&&/^\d{1,4}$/.test(v.limit),'اكتب حدًا من ٠ إلى ٩٩٩٩')
 if(kind==='actmpl')check(/^(0|[1-9]\d{0,2})-\d$/.test(key)&&typeof v.text==='string'&&v.text.trim()&&v.text.length<=1500,'اكتب الخطوات حتى ١٥٠٠ حرف')
 if(kind==='otag')check(/^[1-9]\d{0,8}$/.test(key)&&/^((vip|urgent|gift|replace|trial)(,(?=.)|$))+$/.test(v.tags||''),'اختر وسوم صحيحة')
 if(kind==='policy')check(/^\d+$/.test(v.minutes)&&+v.minutes>=5&&+v.minutes<=1440)
 if(kind==='product'){
  check(/^(0|[1-9]\d{0,2})$/.test(key))
  check(/^\d{1,3}$/.test(key)&&+key<=JSON.parse(settings().prices).length&&v.name?.trim()&&/^#[a-f0-9]{6}$/i.test(v.color)&&['visible','hidden'].includes(v.state)&&Number.isFinite(+v.rank))
  if(v.maxQty)check(/^[1-9]$/.test(v.maxQty),'الحد الأقصى رقم من ١ إلى ٩')
  if(v.category!==undefined)check(typeof v.category==='string'&&v.category.trim().length>0&&v.category.trim().length<=40&&!/[<>]/.test(v.category),'اسم القسم ٤٠ حرفًا كحد أقصى')
  check(get('product',key)?.state!=='deleted','المنتج محذوف')
  if(v.image&&!/^\/image\/[a-f0-9]{64}$/.test(v.image))check(/^https:\/\/[a-z0-9./_%-]+$/i.test(v.image))
  const plans=JSON.parse(settings().prices)
  if(+key===plans.length){
   plans.push([])
   db.prepare('UPDATE settings SET prices=?').run(JSON.stringify(plans))
  }
 }
 if(kind==='appearance'){
  check(/^#[a-f0-9]{6}$/i.test(v.color),'اكتب اللون الأساسي بصيغة #RRGGBB')
  for(const f of ['second','bg','surface','text'])if(v[f])check(/^#[a-f0-9]{6}$/i.test(v[f]),'اكتب الألوان بصيغة #RRGGBB')
  if(v.font)check(['thmanyah','alexandria'].includes(v.font))
  if(v.moreOn)check(['on','off'].includes(v.moreOn))
  if(v.moreTitle)check(typeof v.moreTitle==='string'&&v.moreTitle.trim().length<=40,'عنوان القسم ٤٠ حرفًا كحد أقصى')
  if(v.logo)check(/^\/image\/[a-f0-9]{64}$/.test(v.logo)||/^https:\/\/[a-z0-9./_%-]+$/i.test(v.logo),'رابط الشعار غير صالح')
 }
 if(kind==='tracking'){
  check(key==='main')
  const rules={ga4:/^G-[A-Z0-9]{4,15}$/,gtm:/^GTM-[A-Z0-9]{4,12}$/,tiktok:/^[A-Z0-9]{10,30}$/,snap:/^[a-f0-9-]{36}$/i,meta:/^\d{6,20}$/,gsc:/^[\w-]{10,100}$/,webhook:/^https:\/\/[a-z0-9.-]+(:\d+)?(\/[\w./%~-]*)?(\?[\w=.%~-]*)?$/i}
  const names={ga4:'Google Analytics 4',gtm:'Google Tag Manager',tiktok:'TikTok Pixel',snap:'Snapchat Pixel',meta:'Meta Pixel',gsc:'Search Console',webhook:'Webhook'}
  for(const [f,re] of Object.entries(rules)){
   if(v[f])check(re.test(v[f].trim()),'صيغة '+names[f]+' غير صحيحة')
   if(v[f+'On'])check(['on','off'].includes(v[f+'On']))
   if(v[f+'On']==='on')check(v[f],'اكتب معرّف '+names[f]+' قبل التفعيل')
  }
 }
 if(kind==='automation'){
  if(v.pauseDelivery)check(['on','off'].includes(v.pauseDelivery))
  check(key==='main'&&['manual','local','api'].includes(v.delivery)&&['on','off'].includes(v.testMode)&&['on','off'].includes(v.telegramOn)&&/^\d{2,4}$/.test(v.cartMinutes)&&+v.cartMinutes>=10&&+v.cartMinutes<=1440,'راجع إعدادات الأتمتة')
  if(v.claimDays)check(/^\d{1,3}$/.test(v.claimDays)&&+v.claimDays>=1&&+v.claimDays<=365,'مدة رابط الاستلام من ١ إلى ٣٦٥ يومًا')
  if(v.delivery==='api')check(providerReady(),'أضف PROVIDER_API_URL و PROVIDER_API_KEY في إعدادات الخادم قبل اختيار API خارجي')
 }
 if(kind==='expense')check(+v.amount>0&&Number.isFinite(+v.amount))
 if(kind==='bundle')check(/^\d+$/.test(v.first)&&/^\d+$/.test(v.second)&&v.first!==v.second&&+v.percent>0&&+v.percent<=100)
 if(kind==='reward')check(/^05\d{8}$/.test(key)&&Number.isInteger(+v.points))
 if(kind==='affiliate')check(/^\w+$/.test(key)&&+v.rate>=0&&+v.rate<=100)
 if(kind==='benefit')check(v.title?.trim()&&v.title.length<=48&&v.text?.trim()&&v.text.length<=180&&/^\d{1,3}$/.test(v.rank)&&['visible','hidden'].includes(v.state),'اكتب عنوانًا حتى ٤٨ حرفًا ووصفًا حتى ١٨٠ حرفًا وترتيبًا من ٠ إلى ٩٩٩')
 if(kind==='review')check(/^[1-5]$/.test(v.rating)&&v.name?.trim()&&v.text?.trim()&&['pending','published'].includes(v.state))
 check(Object.values(v).every(x=>x.length<=(kind==='actmpl'?1500:250)&&!/[`$\\]/.test(x)))
 put(kind,key,v)
}
// periodic report to Telegram: weekly (week starts Sunday, Riyadh) or monthly
function reportPeriod(freq,now=Date.now()){
 const r=new Date(now+10800000)
 let start,end
 if(freq==='weekly'){end=new Date(Date.UTC(r.getUTCFullYear(),r.getUTCMonth(),r.getUTCDate()-r.getUTCDay()));start=new Date(end.getTime()-7*86400000)}
 else{end=new Date(Date.UTC(r.getUTCFullYear(),r.getUTCMonth(),1));start=new Date(Date.UTC(r.getUTCFullYear(),r.getUTCMonth()-1,1))}
 const day=d=>d.toISOString().slice(0,10),utc=d=>new Date(d.getTime()-10800000).toISOString().replace('T',' ').slice(0,19)
 return {key:freq+':'+day(start),from:day(start),to:day(new Date(end.getTime()-86400000)),a:utc(start),b:utc(end)}
}
function reportText(per){
 const rows=db.prepare('SELECT id,phone,items,total,status FROM orders WHERE created>=? AND created<?').all(per.a,per.b).filter(o=>!get('testOrder',o.id))
 const paid=rows.filter(o=>o.status<2),refunded=rows.filter(o=>o.status===4)
 const sales=paid.reduce((n,o)=>n+o.total,0)/100
 const before=new Set(db.prepare('SELECT DISTINCT phone FROM orders WHERE created<? AND status IN (0,1)').all(per.a).map(r=>r.phone))
 const fresh=new Set(paid.map(o=>o.phone).filter(p=>!before.has(p))).size
 const count={};for(const o of paid)for(const l of JSON.parse(o.items)){const k=productName(l.id)+' · '+(durationsOf(l.id)[l.d]||l.d);count[k]=(count[k]||0)+l.q}
 const top=Object.entries(count).sort((x,y)=>y[1]-x[1])[0]
 return 'الفترة: '+per.from+' إلى '+per.to+'\nطلبات مدفوعة: '+paid.length+'\nالمبيعات: '+sales.toFixed(2)+' ريال\nمتوسط الطلب: '+(paid.length?(sales/paid.length).toFixed(2):'0')+' ريال\nعملاء جدد: '+fresh+'\nمستردة: '+refunded.length+(top?'\nالأكثر مبيعًا: '+top[0]+' ('+top[1]+')':'')+'\nبانتظار الدفع حاليًا: '+db.prepare('SELECT COUNT(*) n FROM orders WHERE status=2').get().n
}
function reportTick(){
 const freq=get('reportsched','main')?.freq
 if(!['weekly','monthly'].includes(freq)||!telegramReady())return
 const per=reportPeriod(freq)
 if(get('reportsent',per.key))return
 put('reportsent',per.key,{at:Date.now()})
 emit('report',{text:(freq==='weekly'?'التقرير الأسبوعي':'التقرير الشهري')+'\n'+reportText(per)},'report:'+per.key,{channels:['telegram']})
}
// scheduled prices, Riyadh time (UTC+3). Applied on the first request after their time.
function applySchedules(){
 const all=Object.entries(records('psched'))
 if(!all.length)return
 const now=new Date(Date.now()+10800000).toISOString().slice(0,16)
 const plans=JSON.parse(settings().prices)
 let changed=false
 for(const [k,v] of all){
  const i=+v.i,d=+v.d,label=productName(i)+' · '+(durationsOf(i)[d]||d)
  if(v.state==='waiting'&&v.at<=now){
   if(plans[i]?.[d]==null||gone(get('product',i))){put('psched',k,{...v,state:'done',skipped:'1'});continue}
   const old=String(plans[i][d]);plans[i][d]=+v.price;changed=true
   put('psched',k,{...v,old,state:v.until?'applied':'done'})
   log('النظام','سعر مجدول · '+label+': '+old+' ← '+v.price+' ريال')
  }else if(v.state==='applied'&&v.until&&v.until<=now){
   if(plans[i]?.[d]!=null&&String(plans[i][d])===v.price){plans[i][d]=+v.old;changed=true;log('النظام','انتهاء سعر مجدول · '+label+': رجع إلى '+v.old+' ريال')}
   put('psched',k,{...v,state:'done'})
  }
 }
 if(changed)db.prepare('UPDATE settings SET prices=?').run(JSON.stringify(plans))
}
// one-time recovery codes for the owner's 2FA (stored as hashes only)
const recoveryHash=c=>createHash('sha256').update('fushar-recovery:'+c).digest('hex')
function useRecovery(input){
 const c=typeof input==='string'?input.toUpperCase().replace(/[\s-]/g,''):''
 if(!/^[A-Z2-9]{10}$/.test(c))return false
 const rec=get('security','recovery'),h=recoveryHash(c)
 if(!rec?.hashes?.includes(h))return false
 put('security','recovery',{hashes:rec.hashes.filter(x=>x!==h),made:rec.made})
 log('النظام','دخول برمز استرداد · المتبقي '+(rec.hashes.length-1))
 return true
}
// automatic backups with a size log; a failure is logged and alerted
function autoBackup(trigger){
 if(cloud?.demo)return
 const freq=get('backupsched','main')?.freq||'daily'
 if(freq==='off')return
 const last=Math.max(0,...Object.values(records('backuplog')).filter(x=>x.ok).map(x=>x.at))
 if(Date.now()-last<(freq==='weekly'?7:1)*86400000-3600000)return
 const at=Date.now()
 try{
  const file=snapshot(),size=statSync(file).size
  put('backuplog',String(at),{at,ok:true,size,trigger})
 }catch(e){
  put('backuplog',String(at),{at,ok:false,size:0,trigger,error:'تعذّر إنشاء النسخة'})
  log('النظام','فشل النسخ الاحتياطي التلقائي')
  emit('backup.failed',{reason:'تعذّر إنشاء النسخة الاحتياطية التلقائية'},'backup.failed:'+at)
 }
 for(const row of db.prepare("SELECT k FROM records WHERE kind='backuplog' ORDER BY CAST(k AS INTEGER) DESC LIMIT -1 OFFSET 60").all())drop('backuplog',row.k)
}
function adminData(role,actor,prices,sid){
 const owner=role==='owner'
 const fields=owner?[...kinds,...managers]:role==='catalog'?['product']:['product','expiry','delivery',...(role==='sales'?['note','ticket','otag']:[])]
 const datasets=Object.fromEntries([...kinds,...managers].map(k=>[k,fields.includes(k)?records(k):{}]))
 const orders=role==='catalog'?[]:db.prepare('SELECT id,phone,method,items,total,status,created FROM orders ORDER BY id DESC').all()
 for(const order of orders){
  if(role==='view')order.phone=order.phone.slice(0,2)+'****'+order.phone.slice(-4)
  order.test=!!get('testOrder',order.id);order.units=role==='owner'||role==='sales'?db.prepare('SELECT sku FROM codes WHERE assigned=? ORDER BY rowid').all(order.id).map(r=>r.sku):[];order.paid=owner?!!get('payment',order.id):false;order.link=owner||role==='sales'?(get('claim',get('claimOf',order.id)||'')?.exp||0):0;order.manual=order.status===0?get('providerJob',order.id)?.reason||null:null;order.replaced=role==='owner'||role==='sales'?db.prepare('SELECT COUNT(*) n FROM codes WHERE assigned=?').get(-order.id).n:0;order.refund=owner?get('refundref',order.id):null
  if(owner)order.campaign=get('orderAttribution',order.id)?.utm_campaign||''
  order.coupon=owner?get('orderCoupon',order.id):null;order.info=role==='catalog'?null:get('orderInfo',order.id);order.items=JSON.parse(order.items)
  if(!owner)for(const item of order.items)delete item.cost
 }
 const result={prices,role,actor,catalog,slugs,durations:prices.map((_,i)=>durationsOf(i)),orders,records:datasets,staff:[],audit:[],visits:[],devices:[],codes:{},backups:[]}
 if(owner){
  result.fsDesign=get('fsDesign','main')||initialDesign()
  result.otp=!!get('security','otp')
  result.telegram=telegramReady()
  result.server={telegram:telegramReady(),webhookSecret:!!process.env.WEBHOOK_SECRET,provider:providerReady(),payment:paymentReady(),stockKey:!!stockKey}
  result.sendlog=db.prepare("SELECT k,v FROM records WHERE kind='sendlog' ORDER BY json_extract(v,'$.at') DESC LIMIT 20").all().map(r=>{const x=JSON.parse(r.v);return {key:r.k,channel:x.channel,event:x.event,ok:x.ok,status:x.status,at:x.at,tries:x.tries,test:x.payload?.test}})
  result.staff=db.prepare('SELECT name,role FROM staff').all()
  result.audit=db.prepare('SELECT * FROM audit ORDER BY id DESC LIMIT 300').all()
  result.visits=analytics()
  result.backups=cloud?cloud.backups:readdirSync(folder).filter(x=>/^\d+\.sqlite$/.test(x)).sort().reverse()
  result.codes=Object.fromEntries(Object.keys(records('auto')).map(k=>[k,free(k)]))
  {const st={},bs={}
   for(const r of db.prepare('SELECT c.sku sku,c.assigned a,c.batch b,o.status s FROM codes c LEFT JOIN orders o ON o.id=c.assigned').all()){
    const state=r.a==null?'free':r.a===0?'damaged':r.a<0?'replaced':r.s===1?'delivered':'reserved'
    const x=st[r.sku]||(st[r.sku]={free:0,reserved:0,delivered:0,replaced:0,damaged:0});x[state]++
    if(r.b){const y=bs[r.b]||(bs[r.b]={free:0,reserved:0,delivered:0,replaced:0,damaged:0});y[state]++}
   }
   result.stockStats=st;result.batches=Object.entries(records('batch')).map(([id,v])=>({id,...v,stats:bs[id]||{}}))}
  for(const [key,s] of sessions)if(s.expires>Date.now())result.devices.push({name:s.actor,role:s.role,current:key===sid,expires:s.expires,device:s.device||'',country:s.country||'',since:s.since||0,seen:s.seen||0,fp:createHash('sha256').update(key).digest('hex').slice(0,10)})
  result.recoveryLeft=(get('security','recovery')?.hashes||[]).length
  result.backupLog=Object.entries(records('backuplog')).map(([k,v])=>({k,...v})).sort((a,b)=>b.at-a.at).slice(0,30)
  result.backupSched=get('backupsched','main')?.freq||'daily'
 }
 return result
}

function base32(bytes){
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
 const bits=Array.from(bytes,n=>n.toString(2).padStart(8,'0')).join('')
 return bits.match(/.{1,5}/g).map(chunk=>alphabet[parseInt(chunk.padEnd(5,'0'),2)]).join('')
}
function validOtp(key,otp){
 if(typeof otp!=='string'||!/^\d{6}$/.test(otp))return false
 for(const delta of [-1,0,1]){
  const counter=Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)+delta))
  const digest=createHmac('sha1',key).update(counter).digest()
  const pin=((digest.readUInt32BE(digest[19]&15)&0x7fffffff)%1000000).toString().padStart(6,'0')
  if(timingSafeEqual(Buffer.from(pin),Buffer.from(otp)))return true
 }
 return false
}
function masterKey(){return Buffer.from(unseal(Buffer.from(get('security','otp'),'base64')),'hex')}
// ---- automation: Telegram alerts, signed webhook, send log, test mode ----
// Everything here is off until the owner fills the value and switches it on.
// Secrets (bot token, webhook secret, provider key) are read from the server env only.
const automation=()=>({delivery:'local',pauseDelivery:'off',testMode:'off',telegramOn:'on',cartMinutes:'30',claimDays:'30',...(get('automation','main')||{})})
const telegramReady=()=>!cloud?.demo&&!!(process.env.TELEGRAM_BOT_TOKEN&&/^-?\d{3,20}$|^@\w{4,40}$/.test(process.env.TELEGRAM_CHAT_ID||''))
function webhookUrl(){
 if(cloud?.demo)return ''
 const t=get('tracking','main')
 if(t?.webhookOn!=='on'||(process.env.WEBHOOK_SECRET||'').length<32)return ''
 try{
  const allowed=new URL(process.env.FUSHAR_WEBHOOK_URL)
  return allowed.protocol==='https:'&&!allowed.username&&!allowed.password&&!allowed.hash&&new URL(t.webhook).href===allowed.href?allowed.href:''
 }catch{return ''}
}
const productName=i=>get('product',i)?.name||shopNames[i]||(planInfo[i]?.key==='fushartv'?'فشار TV':null)||'منتج '+i
const intl=phone=>String(phone).replace(/^\+/,'').replace(/^05/,'9665')
const waLink=(phone,text)=>'https://wa.me/'+intl(phone)+(text?'?text='+encodeURIComponent(text):'')
const itemsOf=lines=>lines.map(({id,d,q,price})=>({product:id,name:productName(id),duration:durationsOf(id)[d]||String(d),qty:q,...(price!=null?{price}:{})}))
const EVENT_AR={'backup.failed':'فشل النسخ الاحتياطي','login.new':'دخول جديد للوحة','report':'تقرير دوري','health.check':'فحص الربط','ticket.late':'تذكرة دعم متأخرة','order.created':'طلب جديد بانتظار الدفع','order.paid':'تم تأكيد الدفع','cart.abandoned':'سلة متروكة','stock.low':'مخزون منخفض','delivery.manual':'بانتظار التسليم اليدوي','payment.problem':'تنبيه دفع','test':'رسالة تجريبية'}
let queue=[]
// which alert types reach Telegram (webhooks always receive every event)
const NOTIFY_KEYS=['paid','created','cart','stock','login','payfail','ticket','manual']
const NOTIFY_OF={'order.paid':'paid','order.created':'created','cart.abandoned':'cart','stock.low':'stock','login.new':'login','payment.problem':'payfail','ticket.late':'ticket','delivery.manual':'manual'}
function notifyAllowed(event,data){
 const k=NOTIFY_OF[event];if(!k)return true
 const pref=get('notify','main')||{}
 if((pref[k]||'on')==='off')return false
 if(k==='cart'&&+pref.cartMin>0&&+data.total<+pref.cartMin)return false
 return true
}
function telegramText(event,data,test){
 const head=(test?'[تجربة] ':'')+'فشار · '+(EVENT_AR[event]||event)
 const items=(data.items||[]).map(x=>'• '+x.name+' ('+x.duration+') × '+x.qty).join('\n')
 if(event==='order.created'||event==='order.paid')return head+' #'+data.order+'\nالمبلغ: '+data.total+' ريال\nالجوال: '+data.phone+(items?'\n'+items:'')
 if(event==='cart.abandoned')return head+'\nالمبلغ: '+data.total+' ريال\nالجوال: '+data.phone+(items?'\n'+items:'')+'\nواتساب: '+data.whatsapp
 if(event==='stock.low')return head+'\n'+data.name+' ('+data.duration+'): المتبقي '+data.remaining+' (الحد '+data.threshold+')'
 if(event==='login.new')return head+'\n'+data.actor+' · '+data.role+'\nالجهاز: '+data.device+(data.country?' · الدولة: '+data.country:'')
 if(event==='report')return head+'\n'+data.text
 if(event==='ticket.late')return head+'\n'+data.subject+'\nالأولوية: '+data.priority+' · مفتوحة منذ '+data.minutes+' دقيقة'
 if(event==='backup.failed')return head+'\n'+data.reason+'\nافتح «النسخ الاحتياطي» في اللوحة وخذ نسخة يدوية.'
 if(event==='payment.problem')return head+' #'+data.order+'\n'+data.reason
 if(event==='delivery.manual')return head+' #'+data.order+'\nالسبب: '+data.reason+'\nسلّم الطلب من لوحة التحكم.'
 return head+'\nالربط يعمل. وقت الإرسال: '+new Date().toLocaleString('ar-SA',{timeZone:'Asia/Riyadh'})
}
// Queue one event for every channel that is switched on. The event id is stable
// (order.paid:12), so the same event is never logged or sent twice.
function emit(event,data,id,{channels=['webhook','telegram'],force=false}={}){
 const test=event==='test'||event==='health.check'||!!data.test
 if((test||automation().testMode==='on')&&!force)return
 const {test:ignored,...eventData}=data
 if(event==='cart.abandoned'&&!force&&+eventData.total<+(get('notify','main')?.cartMin||0))return
 for(const channel of channels){
  if(channel==='webhook'&&!webhookUrl())continue
  if(channel==='telegram'&&(!telegramReady()||automation().telegramOn==='off'))continue
  if(channel==='telegram'&&!force&&!notifyAllowed(event,data))continue
  const key=channel+':'+id
  if(!force&&get('sendlog',key))continue
  const payload={id,event,at:new Date().toISOString(),test,store:'fushar-sa.com',data:eventData}
  if(event==='order.paid')payload.conversion={
   transactionId:'fushar-order-'+eventData.order,eventId:id,value:eventData.total,currency:'SAR',
   ga4:'purchase',tiktok:'CompletePayment'
  }
  put('sendlog',key,{channel,event,id,ok:null,status:'بالانتظار',at:Date.now(),nextAt:Date.now(),tries:0,payload})
  queue.push(key)
  if(cloud)cloud.needsDrain=true
 }
}
async function sendOne(key){
 const entry=get('sendlog',key)
 if(!entry)return
 let ok=false,status='',retry=false
 try{
  if(entry.channel==='webhook'){
   const url=webhookUrl()
   if(!url)throw Error('الـ Webhook موقوف')
   const body=JSON.stringify(entry.payload),stamp=String(Math.floor(Date.now()/1000))
   const headers={'Content-Type':'application/json','User-Agent':'fushar-webhook','X-Fushar-Event':entry.event,'X-Fushar-Delivery':entry.id,'X-Fushar-Timestamp':stamp}
   headers['X-Fushar-Signature']='sha256='+createHmac('sha256',process.env.WEBHOOK_SECRET).update(stamp+'.'+body).digest('hex')
   const r=await fetch(url,{method:'POST',headers,body,redirect:'error',signal:AbortSignal.timeout(3000)})
   ok=r.ok;status=String(r.status);retry=r.status===429||r.status>=500
  }else{
   if(!telegramReady())throw Error('تيليجرام غير مهيأ على الخادم')
   const r=await fetch('https://api.telegram.org/bot'+process.env.TELEGRAM_BOT_TOKEN+'/sendMessage',{method:'POST',headers:{'Content-Type':'application/json'},redirect:'error',signal:AbortSignal.timeout(3000),
    body:JSON.stringify({chat_id:process.env.TELEGRAM_CHAT_ID,text:telegramText(entry.event,entry.payload.data,entry.payload.test),disable_web_page_preview:true})})
   ok=r.ok;status=String(r.status);retry=r.status===429
  }
 }catch(error){
  status=error?.name==='TimeoutError'?'انتهت المهلة':'تعذّر الاتصال'
  retry=entry.channel==='webhook'&&!!webhookUrl()
 }
 const tries=entry.tries+1
 const now=Date.now()
 put('sendlog',key,{...entry,ok,status,at:now,tries,nextAt:!ok&&retry&&tries<5?now+15000*2**(tries-1):null})
}
// A durable lease is written before external delivery. Expired leases are
// replayable for webhook receivers with stable delivery IDs, not for Telegram.
async function flush({drain=false,interactive=false}={}){
 if(cloud?.demo){queue=[];return}
 if(cloud?.deferAutomation&&!drain&&!interactive){queue=[];return}
 const now=Date.now()
 const keys=new Set(queue.splice(0))
 if(drain){
  for(const {k,v} of db.prepare("SELECT k,v FROM records WHERE kind='sendlog' AND json_extract(v,'$.nextAt')<=? ORDER BY json_extract(v,'$.nextAt') LIMIT 20").all(now)){
   const entry=JSON.parse(v)
   if(entry.status==='جارٍ الإرسال'&&entry.channel==='telegram'){
    put('sendlog',k,{...entry,ok:false,status:'نتيجة الإرسال غير مؤكدة',nextAt:null})
   }else keys.add(k)
  }
 }
 const batch=[]
 for(const key of [...keys].slice(0,20)){
  const entry=get('sendlog',key)
  if(!entry||entry.ok===true||(entry.status==='جارٍ الإرسال'&&entry.nextAt>now))continue
  put('sendlog',key,{...entry,status:'جارٍ الإرسال',nextAt:now+60000})
  batch.push(key)
 }
 if(batch.length){
  await cloud?.checkpoint?.()
  await Promise.allSettled(batch.map(sendOne))
 }
 const old=db.prepare("SELECT k FROM records WHERE kind='sendlog' AND json_extract(v,'$.nextAt') IS NULL ORDER BY json_extract(v,'$.at') DESC LIMIT -1 OFFSET 60").all()
 for(const row of old)drop('sendlog',row.k)
}
function orderData(id){
 const o=db.prepare('SELECT id,phone,method,items,total FROM orders WHERE id=?').get(id)
 return {order:o.id,phone:o.phone,whatsapp:waLink(o.phone),total:o.total/100,...(get('orderAttribution',id)?{attribution:get('orderAttribution',id)}:{}),method:['Apple Pay','mada','Visa','Mastercard','STC Pay'][o.method]||String(o.method),items:itemsOf(JSON.parse(o.items)),...(get('testOrder',id)?{test:true}:{})}
}
// stock.low fires once when a duration drops to the alert threshold, and again
// only after it was refilled above it.
function watchStock(skus){
 const base=Number(get('settings','main')?.threshold??5)
 for(const sku of new Set(skus)){
  const own=get('skulimit',sku)?.limit,limit=own!==undefined&&own!==''?Number(own):base
  const stock=get('stock',sku)
  const level=auto(sku)?free(sku):stock?+stock.qty:null
  if(level==null||!Number.isFinite(level))continue
  const [i,d]=sku.split('-').map(Number)
  if(level<=limit&&!get('lowSent',sku)){
   put('lowSent',sku,true)
   emit('stock.low',{sku,product:i,name:productName(i),duration:durationsOf(i)[d]||String(d),remaining:level,threshold:limit},'stock.low:'+sku+':'+Date.now())
  }else if(level>limit&&get('lowSent',sku))drop('lowSent',sku)
 }
}
const SLA_MIN={'عاجل':60,'عادي':480,'منخفض':1440}
function sweepTickets(){
 const now=Date.now()
 for(const [k,v] of Object.entries(records('ticket'))){
  if(v.state!=='جديدة'||v.lateSent||!v.opened)continue
  const lim=SLA_MIN[v.priority||'عادي'],mins=Math.floor((now-+v.opened)/60000)
  if(mins<lim)continue
  put('ticket',k,{...v,lateSent:String(now)})
  emit('ticket.late',{ticket:k,subject:v.subject,priority:v.priority||'عادي',minutes:mins},'ticket.late:'+k)
 }
}
// cart.abandoned: carts with a phone number, untouched for the set minutes, once per cart.
function sweepCarts(){
 const minutes=Math.max(10,Number(automation().cartMinutes)||30),now=Date.now()
 const due=db.prepare("SELECT k,v FROM records WHERE kind='cart' AND json_extract(v,'$.phone') IS NOT NULL AND json_extract(v,'$.notified') IS NULL AND json_extract(v,'$.time')<? AND json_extract(v,'$.time')>? LIMIT 10").all(now-minutes*60000,now-86400000)
 for(const row of due){
  const cart=JSON.parse(row.v)
  put('cart',row.k,{...cart,notified:now})
  const items=itemsOf(cart.lines)
  emit('cart.abandoned',{cart:row.k,phone:cart.phone,total:cart.total/100,items,minutes,whatsapp:waLink(cart.phone,'مرحبًا، معك فشار TV. لاحظنا إن طلبك ('+items.map(x=>x.name+' · '+x.duration).join('، ')+') ما اكتمل. تحتاج مساعدة في إتمام الطلب؟')},'cart.abandoned:'+row.k+':'+cart.time)
 }
}
// Delivery by the provider API. Runs once per order: a providerJob record guards it,
// so a page refresh or a repeated request never buys the same order twice.
function reservedLocally(orderId,lines){
 return lines.every(line=>!line.auto||db.prepare('SELECT COUNT(*) n FROM codes WHERE assigned=? AND sku=?').get(orderId,line.id+'-'+line.d).n>=line.q)
}
async function providerDeliver(id,actor){
 const order=db.prepare('SELECT status,items FROM orders WHERE id=?').get(id)
 const job=get('providerJob',id)
 const memoKey='provider-run:'+id
 const lease=cloud?.memo?.get(memoKey)||token()
 const tries=job?.lease===lease?job.tries||1:(job?.tries||0)+1
 if(!order||order.status!==0||job?.state==='done'||job?.state==='failed')return
 if(job?.state==='running'&&job.until>Date.now()&&job.lease!==lease)return
 if(tries>3){
  const reason='انتهت محاولات المزود، راجع حالة الطلب قبل التسليم'
  put('providerJob',id,{state:'failed',at:Date.now(),reason,tries:tries-1})
  emit('delivery.manual',{...orderData(id),reason},'delivery.manual:'+id)
  return
 }
 const items=JSON.parse(order.items)
 const lines=items.filter(x=>!x.auto)
 const wanted=lines.map(x=>({sku:x.id+'-'+x.d,product:x.id,duration:x.d,months:monthsOf(x.id,x.d),qty:x.q}))
 put('providerJob',id,{state:'running',at:Date.now(),until:Date.now()+60000,lease,tries})
 await cloud?.checkpoint?.()
 cloud?.memo?.set(memoKey,lease)
 let reason=''
 if(automation().pauseDelivery==='on')reason='التسليم التلقائي موقوف'
 else if(get('testOrder',id)||automation().testMode==='on')reason='وضع التجربة مفعّل، لم يُطلب من المزود'
 else if(!reservedLocally(id,items))reason='المخزون المحجوز غير كافٍ'
 else if(!providerReady())reason='المزود غير مهيأ على الخادم'
 else try{
  const codes=cloud?.memo?.get('provider:'+id)||await fulfill(id,wanted)
  cloud?.memo?.set('provider:'+id,codes)
  transaction(()=>{
   check(db.prepare('SELECT status FROM orders WHERE id=?').get(id)?.status===0&&reservedLocally(id,items))
   codes.forEach((c,n)=>{
    const value=c.login?JSON.stringify(c.login):c.code
    const hash=createHmac('sha256',vaultKey).update('provider:'+id+':'+n+':'+value).digest('hex')
    db.prepare('INSERT INTO codes(hash,sku,secret,assigned) VALUES(?,?,?,?)').run(hash,c.sku,seal(value),id)
    if(c.login)put('structured',hash,true)
   })
   db.prepare('UPDATE orders SET status=1 WHERE id=?').run(id)
   deliver(id)
   put('providerJob',id,{state:'done',at:Date.now()})
   log(actor,'تسليم عبر المزود #'+id)
  })
  return
 }catch(error){
  const transient=error?.retryable===true||error?.name==='TimeoutError'||error instanceof TypeError
  if(transient&&tries<3){
   put('providerJob',id,{state:'running',at:Date.now(),until:Date.now()+30000*2**(tries-1),tries})
   return
  }
  reason=error?.name==='TimeoutError'?'انتهت مهلة المزود':'تعذّر التسليم من المزود'
 }
 put('providerJob',id,{state:'failed',at:Date.now(),reason})
 log('المزود','بانتظار التسليم اليدوي #'+id)
 emit('delivery.manual',{...orderData(id),reason},'delivery.manual:'+id)
}

let attempts=runtime.attempts||[]
// Rate limits by hashed IP, kept with the sessions so they survive between serverless requests.
let limits=runtime.limits||{}
const ipOf=req=>createHash('sha256').update(String(req.headers['x-real-ip']||req.headers['x-forwarded-for']?.split(',')[0]||req.socket?.remoteAddress||'unknown').trim()).digest('hex').slice(0,20)
function limited(bucket,ip,max,ms){
 const now=Date.now(),list=(limits[bucket]||[]).filter(x=>x.at>now-ms)
 if(list.length)limits[bucket]=list;else delete limits[bucket]
 return list.filter(x=>x.ip===ip).length>=max||list.length>=max*50
}
const hit=(bucket,ip)=>{(limits[bucket]||=[]).push({ip,at:Date.now()})}
// Delivery links: 32 random bytes per order, only the SHA-256 hash is stored.
const claimHash=t=>createHash('sha256').update('claim:'+t).digest('hex')
function issueClaim(id){
 const days=Math.min(365,Math.max(1,Number(automation().claimDays)||30))
 const t=randomBytes(32).toString('base64url')
 const old=get('claimOf',id)
 if(old)drop('claim',old)
 put('claim',claimHash(t),{id,exp:Date.now()+days*86400000})
 put('claimOf',id,claimHash(t))
 return t
}
function readClaim(t){
 if(typeof t!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(t))return null
 const c=get('claim',claimHash(t))
 return c?c.exp<Date.now()?{expired:true}:c:null
}
const jarOf=req=>(req.headers.cookie?.match(/(?:^|; *)ftvc=([A-Za-z0-9_.-]{43,1000})/)?.[1]||'').split('.').filter(t=>/^[A-Za-z0-9_-]{43}$/.test(t))
const jarCookie=list=>'ftvc='+list.slice(-20).join('.')+'; Path=/api/claim; HttpOnly; SameSite=Strict; Secure; Max-Age=31536000'
function claimSummary(id){
 const o=db.prepare('SELECT id,status,items,method,created FROM orders WHERE id=?').get(id)
 if(!o)return null
 const units=o.status===1?db.prepare('SELECT hash,sku FROM codes WHERE assigned=? ORDER BY rowid').all(id).map(r=>{const t=get('actmpl',r.sku)?.text,[pi,di]=r.sku.split('-').map(Number);return {sku:r.sku,kind:get('structured',r.hash)?'account':'code',...(t?{steps:t.replace(/\{product\}/g,productName(pi)).replace(/\{duration\}/g,durationsOf(pi)[di]||'').replace(/\{order\}/g,String(id)).replace(/\{username\}/g,'اسم المستخدم').replace(/\{password\}/g,'كلمة المرور').replace(/\{server\}/g,'السيرفر')}:{})}}):[]
 return {id:o.id,status:o.status,method:o.method,manual:o.status===0&&get('providerJob',o.id)?.state==='failed',created:o.created,items:JSON.parse(o.items).map(({id,d,q})=>({id,d,q})),units}
}
function unitValue(id,index){
 const row=db.prepare('SELECT hash,secret FROM codes WHERE assigned=? ORDER BY rowid LIMIT 1 OFFSET ?').get(id,index)
 check(row,'غير موجود')
 return get('structured',row.hash)?JSON.parse(unseal(row.secret)):{code:unseal(row.secret)}
}
function payOrder(p){
 const order=db.prepare('SELECT id,status,items,total FROM orders WHERE id=?').get(p.order)
 const problem=reason=>{log('بوابة الدفع','تنبيه دفع · طلب #'+p.order);emit('payment.problem',{order:p.order,reason,test:!!get('testOrder',p.order)},'payment.problem:'+p.order+':'+p.paymentId);return {code:200,body:{received:true}}}
 if(!order)return problem('دفعة لطلب غير موجود')
 if(p.status!=='paid')return {code:200,body:{ignored:true}}
 if(p.currency!=='SAR'||p.amount!==order.total)return problem('المبلغ أو العملة لا يطابق الطلب، لم يُسلّم شيء')
 const bound=db.prepare("SELECT k FROM records WHERE kind='payment' AND json_extract(v,'$.paymentId')=? AND k<>? LIMIT 1").get(p.paymentId,String(order.id))
 if(!paymentMatchesOrder(bound?Number(bound.k):null,order.id))return problem('معرّف الدفعة مرتبط بطلب آخر')
 const done=get('payment',order.id)
 if(done)return done.paymentId===p.paymentId?{code:200,body:{duplicate:true},provider:order.status===0&&automation().delivery==='api'&&automation().pauseDelivery!=='on'&&automation().testMode!=='on'&&providerReady()}:problem('دفعة ثانية لنفس الطلب، راجع البوابة واسترد المكرر')
 put('payment',order.id,{paymentId:p.paymentId,amount:p.amount,at:Date.now()})
 const hold=order.status===2?db.prepare('SELECT deadline FROM holds WHERE id=?').get(order.id):null
 if(hold&&reservationExpired(hold.deadline,Date.now())){
  cancel(order.id,'انتهاء الحجز')
  return problem('وصل الدفع بعد انتهاء الحجز، تواصل مع العميل')
 }
 if(order.status===3)return problem('وصل الدفع بعد إلغاء الطلب، تواصل مع العميل')
 if(order.status!==2){log('بوابة الدفع','تأكيد دفع · طلب #'+order.id);return {code:200,body:{received:true}}}
 db.prepare('UPDATE orders SET status=0 WHERE id=? AND status=2').run(order.id)
 db.prepare('DELETE FROM holds WHERE id=?').run(order.id)
 const items=JSON.parse(order.items)
 const a=automation()
 const reserved=reservedLocally(order.id,items)
 const allLocal=items.every(x=>x.auto)
 const mayDeliver=a.pauseDelivery!=='on'&&a.testMode!=='on'&&!get('testOrder',order.id)
 if(mayDeliver&&a.delivery!=='manual'&&allLocal&&reserved){
  db.prepare('UPDATE orders SET status=1 WHERE id=?').run(order.id)
  deliver(order.id)
 }
 if(!mayDeliver||a.delivery==='manual'||!reserved||(!allLocal&&(a.delivery==='local'||!providerReady()))){
  const reason=!mayDeliver?'التسليم التلقائي موقوف':!reserved||a.delivery==='local'?'المخزون المحجوز غير كافٍ':'التسليم اليدوي مطلوب'
  put('providerJob',order.id,{state:'failed',at:Date.now(),reason})
  emit('delivery.manual',{...orderData(order.id),reason},'delivery.manual:'+order.id)
 }
 log('بوابة الدفع','تأكيد دفع · طلب #'+order.id)
 emit('order.paid',orderData(order.id),'order.paid:'+order.id)
 watchStock(items.map(x=>x.id+'-'+x.d))
 return {code:200,body:{received:true},provider:mayDeliver&&a.delivery==='api'&&!allLocal&&reserved&&providerReady()}
}
const customers=customerService({get,put,drop,vaultKey,limited,hit,ipOf,db})
async function handle(req,res){
 const path=req.url.split('?')[0]
 const send=(code,value,type='application/json')=>{
  res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff', 'X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Content-Security-Policy':type==='application/json'?"default-src 'none'; frame-ancestors 'none'":"frame-ancestors 'none'"})
  res.end(type==='application/json'?JSON.stringify(value):value)
 }
 const file=(name,type)=>send(200,readFileSync(name),type)
 try{
 const sid=req.headers.cookie?.match(/(?:^|; *)fushar=([a-f0-9]+)/)?.[1]
 const now=Date.now(),session=sessions.get(sid)
 const live=!!session&&sessionIsLive(session.expires,session.seen||0,now)
 if(session&&!live)sessions.delete(sid)
 if(live&&now-session.seen>300000)session.seen=now
 const {actor,role,expires}=live?session:{}
 const authorized=live
 try{applySchedules()}catch(e){console.error('schedules',e.message)}
 const customer=customers.session(req)
 const config=settings()
 const ownerLogin=unseal(Buffer.from(get('security','ownerLoginSealed'),'base64'))
 const prices=JSON.parse(config.prices)
 if(req.method==='GET'){
  if(path==='/api/rates'){
   try{
    const r=await fetch('https://open.er-api.com/v6/latest/SAR',{signal:AbortSignal.timeout(4000)})
    const {rates,base_code}=await r.json()
    if(!r.ok||base_code!=='SAR'||!rates)throw Error()
    return send(200,{rates:Object.fromEntries(['SAR','AED','KWD','QAR','BHD','OMR'].map(c=>[c,rates[c]]))})
   }catch{return send(503,{})}
  }
  if(path==='/api/me')return send(200,{profile:customer?.profile||null})
  if(path==='/assets/library/catalog.json')return file('assets/library/catalog.json','application/json; charset=utf-8')
  if(path==='/manifest.json')return file('manifest.json','application/manifest+json')
  if(/^\/assets\/[a-z0-9.-]+\.(js|css|png)$/.test(path)&&existsSync('.'+path))return file('.'+path,({js:'text/javascript',css:'text/css',png:'image/png'})[path.split('.').pop()])
  if(/^\/image\/[a-f0-9]{64}$/.test(path)){
   const image=get('image',path.slice(7))
   if(!image)return send(404,{})
   const bytes=Buffer.from(image,'base64')
   return send(200,bytes,bytes[0]===0x89?'image/png':'image/jpeg')
  }
  const modelAsset=path.match(/^\/assets\/design-live\/((?:(?:fonts|img|p)\/)?[\w-]+\.(css|js|png|webp|woff2))$/)
  if(modelAsset&&existsSync('.'+path)){
   const types={js:'text/javascript',css:'text/css',png:'image/png',webp:'image/webp',woff2:'font/woff2'}
   return file('.'+path,types[modelAsset[2]])
  }
  if(['/api/config','/checkout','/','/index.html','/store','/store/','/store/index.html'].includes(path)){
   if(get('appearance','main')?.maintenance==='on'&&role!=='owner')return send(503,'<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>فشار</title><body style="background:#0C0A18;color:#F8F7FF;text-align:center;padding:18vh 2em;font:22px Arial"><h1><svg style="width:1.05em;height:1.05em;vertical-align:-.15em" aria-hidden="true" viewBox="0 0 200 200"><g transform="rotate(-12 100 100)" fill="#DAFF55"><circle cx="70" cy="70" r="42"/><circle cx="130" cy="70" r="42"/><circle cx="70" cy="130" r="42"/><circle cx="130" cy="130" r="42"/><circle cx="100" cy="100" r="45"/></g><path d="M86 70 Q86 60 95 65 L133 92 Q141 100 133 108 L95 135 Q86 140 86 130 Z" fill="#131124"/></svg> فشار</h1>المتجر تحت الصيانة. نرجع لكم قريبًا.</body></html>','text/html;charset=utf-8')
   const products=records('product')
  const displayPrices=prices.map((plan,i)=>gone(products[i])?[]:plan)
  for(const [id,p] of Object.entries(products)){
   if(gone(p))products[id]={name:'غير متاح',state:'hidden',color:'#777777'}
   else products[id]={name:p.name,description:p.description,color:p.color,rank:p.rank,state:p.state,image:p.image,category:p.category}
  }

   const availability=Object.fromEntries(Object.entries(records('stock')).map(([k,v])=>[k,+v.qty]))
   for(const k of Object.keys(records('auto')))availability[k]=free(k)
   const publicData={prices:displayPrices,benefits:Object.values(records("benefit")).filter(b=>b.state==="visible").sort((a,b)=>a.rank-b.rank),products,appearance:get('appearance','main'),bundles:records('bundle'),reviews:Object.values(records('review')).filter(r=>r.state==='published').map(({name,text,rating})=>({name,text,rating})),availability,today:today(),theme:get('theme','main'),contact:get('integration','main')?{whatsapp:get('integration','main').whatsapp}:null,shows:records('show'),offers:Object.fromEntries(Object.entries(records('offer')).filter(([,v])=>active(v)))}
   publicData.pairRate=pairRate
   if(/^\d{4}-\d{2}-\d{2}$/.test(process.env.MATCH_DAY||'')&&process.env.MATCH_DAY===today())publicData.match=process.env.MATCH_TITLE?.slice(0,80)
   publicData.weekly=db.prepare("SELECT COUNT(DISTINCT phone) AS n FROM orders o WHERE status IN (0,1) AND created>=datetime('now','-7 days') AND NOT EXISTS(SELECT 1 FROM records WHERE kind='testOrder' AND k=CAST(o.id AS TEXT))").get().n
   if(path==='/api/config')return send(200,{prices:displayPrices,availability,offers:publicData.offers,today:publicData.today})
   const track=get('tracking','main')||{}
   publicData.testMode=automation().testMode==='on'
   publicData.tracking=!cloud?.demo&&process.env.FUSHAR_BROWSER_PIXELS==='1'?Object.fromEntries(['ga4','gtm','tiktok','snap','meta'].filter(f=>track[f+'On']==='on'&&track[f]).map(f=>[f,track[f]])):{}
   const publicTemplate=path==='/checkout'||cloud?.demo?store:design
   let markup=publicTemplate.replace('/*PUBLIC*/',()=>JSON.stringify(publicData).replaceAll('<','\\u003c'))
   const fsStyle=themeCSS(get('fsDesign','main')?.active)
   if(fsStyle)markup=markup.replace('</head>',()=>'<style id="fs-design-style">'+fsStyle+'</style></head>')
   if(track.gscOn==='on'&&/^[\w-]{10,100}$/.test(track.gsc||''))markup=markup.replace('<meta charset="utf-8">','<meta charset="utf-8"><meta name="google-site-verification" content="'+track.gsc+'">')
   const root='https://fushar-sa.com/'
   const discount=Number(publicData.offers[5]?.percent||0)
   const schema=[
    {'@type':'Organization',name:'فشار',url:root,logo:root+'assets/icon512.png'},
    {'@type':'FAQPage',mainEntity:[...store.matchAll(/<details(?: open)?><summary>(.*?)<\/summary><p>(.*?)<\/p>/g)].map(([,name,text])=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text:text.replace(/<[^>]+>/g,'')}}))},
    ...(displayPrices[5]||[]).flatMap((price,i)=>price==null?[]:[{'@type':'Product',name:'فشار TV · '+durationsOf(5)[i],image:root+'assets/ftv/plans/'+monthsOf(5,i)+'-months-projector.webp',offers:{'@type':'Offer',url:root+'#shop',priceCurrency:'SAR',price:Math.round(price*(100-discount))/100}}])
   ]
   markup=markup.replace('/*SCHEMA*/',()=>JSON.stringify({'@context':'https://schema.org','@graph':schema}).replaceAll('<','\\u003c'))
   return send(200,markup,'text/html;charset=utf-8')
  }
  if(/^\/((?:store|assets)\/)?[a-zA-Z0-9_-]+\.jpg$/.test(path))return file('assets/'+path.split('/').pop(),'image/jpeg')
  if(/^\/((?:store|assets)\/)?[a-zA-Z0-9_-]+\.webp$/.test(path))return file('assets/'+path.split('/').pop(),'image/webp')
  {const m=path.match(/^\/assets\/(library|app|ftv\/plans)\/([a-zA-Z0-9_-]+)\.webp$/);if(m)return file('assets/'+m[1]+'/'+m[2]+'.webp','image/webp')}
  if(path==='/assets/premium.mp4')return file('assets/premium.mp4','video/mp4')
  if(path==='/assets/how.mp4'||path==='/how.mp4'||path==='/store/how.mp4')return file('assets/how.mp4','video/mp4')
  if(path==='/admin/fonts.js')return file('admin/fonts.js','text/javascript')
  if(['/terms','/privacy','/refund'].includes(path))return file('pages'+path+'.html','text/html; charset=utf-8')
  if(!cloud&&path==='/admin'){res.writeHead(302,{Location:'/admin/'});return res.end()}
  if(path==='/admin/'||path==='/admin')return file(authorized?'admin/index.html':'admin/login.html','text/html;charset=utf-8')
  if(path==='/api/data'&&!authorized)return send(401,{})
  if(path==='/api/tick'||path==='/api/drain'){
   const secret=process.env.CRON_SECRET||''
   const got=String(req.headers.authorization||'')
   if(secret.length<16||got.length!==secret.length+7||!timingSafeEqual(Buffer.from(got),Buffer.from('Bearer '+secret)))return send(404,{})
   expire();sweepCarts()
   if(path==='/api/tick'){sweepTickets();try{reportTick()}catch{console.error('Scheduled report failed')}autoBackup('مجدول')}
   if(providerReady()&&automation().delivery==='api'&&automation().pauseDelivery!=='on'&&automation().testMode!=='on'){
    const pending=db.prepare("SELECT o.id FROM orders o JOIN records p ON p.kind='payment' AND p.k=CAST(o.id AS TEXT) LEFT JOIN records j ON j.kind='providerJob' AND j.k=p.k WHERE o.status=0 AND (j.k IS NULL OR (json_extract(j.v,'$.state')='running' AND coalesce(json_extract(j.v,'$.until'),0)<=?)) ORDER BY o.id LIMIT 2").all(Date.now())
    for(const {id} of pending)await providerDeliver(id,'استعادة التسليم')
   }
   await flush({drain:true})
   return send(200,{ok:true})
  }
  if(path==='/api/data'&&authorized){expire();sweepCarts();sweepTickets();try{reportTick()}catch(e){console.error('report',e.message)};if(role==='owner')autoBackup('مجدول');await flush();return send(200,adminData(role,actor,prices,sid))}
  if(path.startsWith('/backup/')&&authorized&&role==='owner'){
   const filename=path.split('/').pop()
   check(/^\d+\.sqlite$/.test(filename))
   res.setHeader('Content-Disposition','attachment; filename="fushar-'+filename+'"')
   return file(folder+'/'+filename,'application/octet-stream')
  }

  return send(404,{})
 }
 if(req.method==='POST'&&path==='/api/payhook'){
  req.setEncoding('utf8')
  let raw=''
  for await(const chunk of req){raw+=chunk;if(raw.length>20000)return send(413,{})}
  const payment=verifyPayment(req.headers,raw)
  if(!payment)return send(401,{})
  const result=transaction(()=>payOrder(payment))
  if(result.provider){
   if(cloud?.deferAutomation)cloud.needsDrain=true
   else await providerDeliver(payment.order,'بوابة الدفع')
  }
  await flush()
  return send(result.code,result.body)
 }
 if(req.method!=='POST'||req.headers['x-fushar']!=='1')return send(403,{})
 req.setEncoding('utf8')
 let raw=''
 for await(const chunk of req){raw+=chunk;if(raw.length>(authorized&&((role==='owner'&&path==='/api/import')||(['owner','catalog'].includes(role)&&path==='/api/image'))?1800000:60000))return send(413,{})}
 const body=JSON.parse(raw)
 if(['/api/customerotp','/api/customerverify','/api/profile'].includes(path)||(path==='/api/logout'&&body?.admin!==true&&(!authorized||body?.customer===true)))return await customers.route(path,req,res,send,body,customer)
 if(path==='/api/review'){
  const {name,text,rating}=body||{}
  check(typeof name==='string'&&name.trim().length>=2&&name.length<=40&&typeof text==='string'&&text.trim().length>=3&&text.length<=240&&typeof rating==='string'&&/^[1-5]$/.test(rating),'تحقق من الاسم والتعليق واختر عدد النجوم')
  const visitor=createHash('sha256').update(String(req.headers['x-real-ip']||req.socket?.remoteAddress||'unknown')).digest('hex').slice(0,24)
  const now=Date.now()
  const recent=Object.values(records('review')).filter(r=>r.state==='pending')
  if(recent.length>=500||recent.some(r=>r.name===name.trim()&&r.text===text.trim())||recent.filter(r=>r.visitor===visitor&&now-r.created<600000).length>=4)return send(429,{message:'سبق استلام التقييم أو تجاوزت عدد المحاولات. جرّب لاحقًا.'})
  check(!/[<>"&`$\\]/.test(name+text),'اكتب الاسم والتعليق بدون رموز خاصة')
  put('review',token(),{name:name.trim(),text:text.trim(),rating,state:'pending',visitor,created:now})
  return send(201,{state:'pending'})
 }
 if(path==='/api/login'){
  const ip=String(req.headers['x-real-ip']||req.headers['x-forwarded-for']?.split(',')[0]||req.socket?.remoteAddress||'unknown').trim()
  attempts=attempts.filter(t=>t.at>Date.now()-60000)
  if(attempts.filter(t=>t.ip===ip).length>=5||attempts.length>=40)return send(429,{})
  attempts.push({ip,at:Date.now()})
  const name=typeof body.name==='string'?body.name.trim():''
  if(!/^[a-zA-Z0-9_-]{3,24}$/.test(name)||typeof body.password!=='string'||body.password.length>300)return send(401,{})
  // one account locks for 15 minutes after 10 failures, from any address
  const account=createHash('sha256').update('acct:'+name.toLowerCase()).digest('hex').slice(0,20)
  if(limited('account',account,10,900000))return send(429,{})
  const user=name===ownerLogin?config:db.prepare('SELECT * FROM staff WHERE name=?').get(name)
  // same work and the same answer whether the name exists or not
  const good=timingSafeEqual(hashPw(body.password,user?.salt||passwordPrefix+'0'.repeat(48)),user?.hash||Buffer.alloc(64))&&!!user
  if(!good||(name===ownerLogin&&get('security','otp')&&!validOtp(masterKey(),body.otp)&&!useRecovery(body.otp))){hit('account',account);return send(401,{})}
  if(!user.salt.startsWith(passwordPrefix)){
   const salt=newSalt()
   if(name===ownerLogin)db.prepare('UPDATE settings SET salt=?,hash=? WHERE id=1').run(salt,hashPw(body.password,salt))
   else db.prepare('UPDATE staff SET salt=?,hash=? WHERE name=?').run(salt,hashPw(body.password,salt),name)
  }
  attempts.pop()
  const id=token()
  for(const [key,session] of sessions)if(session.expires<=Date.now())sessions.delete(key)
  const sessionActor=user.role?name:'المالك'
  sessions.set(id,{actor:sessionActor,role:user.role||'owner',expires:Date.now()+28800000,seen:Date.now()})
  log(sessionActor,'دخول')
  {const ua=String(req.headers['user-agent']||''),os=/iPhone|iPad/.test(ua)?'iOS':/Android/.test(ua)?'Android':/Mac OS X/.test(ua)?'macOS':/Windows/.test(ua)?'Windows':/Linux/.test(ua)?'Linux':'غير معروف',br=/Edg\//.test(ua)?'Edge':/OPR\//.test(ua)?'Opera':/Chrome\//.test(ua)?'Chrome':/Firefox\//.test(ua)?'Firefox':/Safari\//.test(ua)?'Safari':'متصفح آخر'
   const country=/^[A-Z]{2}$/.test(String(req.headers['x-vercel-ip-country']||''))?String(req.headers['x-vercel-ip-country']):''
   emit('login.new',{actor:sessionActor,role:({owner:'المالك',sales:'مبيعات',catalog:'كتالوج',view:'عرض'})[user.role||'owner']||'موظف',device:br+' · '+os,country},'login.new:'+sessionActor+':'+Date.now())
   Object.assign(sessions.get(id),{device:br+' · '+os,country,since:Date.now()})
   await flush()}
  res.setHeader('Set-Cookie','fushar='+id+'; Path=/; HttpOnly; SameSite=Strict; Secure; Max-Age=28800')
  return send(200,{})
 }
 if(path==='/api/claim'){
  const ip=ipOf(req)
  if(limited('claimFail',ip,10,600000))return send(429,{message:'محاولات كثيرة، حاول بعد ١٠ دقائق'})
  const jar=jarOf(req),direct=body.token!==undefined
  const found=[]
  for(const t of direct?[body.token]:jar){
   const c=readClaim(t)
   if(!c||c.expired){
    if(!direct)continue
    if(!c)hit('claimFail',ip)
    return send(c?410:404,{message:c?'انتهت صلاحية رابط الاستلام. تواصل مع الدعم لرابط جديد.':'رابط الاستلام غير صالح'})
   }
   found.push(c)
  }
  if(direct&&!jar.includes(body.token))res.setHeader('Set-Cookie',jarCookie([...jar,body.token]))
  if(customer&&!direct){
   const owned=db.prepare("SELECT k FROM records WHERE kind='customerOrder' AND v=? ORDER BY CAST(k AS INTEGER) DESC LIMIT 100").all(JSON.stringify(customer.uid))
   for(const row of owned)if(!found.some(c=>c.id===Number(row.k)))found.push({id:Number(row.k)})
  }
  if(body.receipt===true||body.changeMethod!==undefined){
   if(!Number.isSafeInteger(body.id)||!found.some(c=>claimMatchesOrder(c.id,body.id))){
    hit('claimFail',ip);return send(404,{message:'الطلب غير متاح'})
   }
   const id=body.id
   if(limited('receipt',ip,30,600000))return send(429,{message:'حاول لاحقاً'})
   hit('receipt',ip)
   if(body.changeMethod!==undefined){
    const method=body.changeMethod
    check(Number.isInteger(method)&&method>=0&&method<=4)
    const result=db.prepare('UPDATE orders SET method=? WHERE id=? AND status=2').run(method,id)
    check(result.changes===1,'لم يعد الطلب بانتظار الدفع')
    log('العميل','تعديل طريقة الدفع المفضلة · طلب #'+id)
    return send(200,{method})
   }
   const o=db.prepare('SELECT total,created,items FROM orders WHERE id=? AND status IN (0,1)').get(id)
   check(o,'يتاح الإيصال بعد تأكيد الدفع')
   const {default:QR}=await import('qrcode')
   const summary='Fushar TV #'+id+' | '+o.created+' UTC | SAR '+(o.total/100).toFixed(2)
   const qr=await QR.toDataURL(summary,{width:220,margin:4})
   const lines=JSON.parse(o.items).map(x=>({name:productName(x.id),duration:durationsOf(x.id)[x.d],qty:x.q,price:x.price}))
   return send(200,{total:o.total,created:o.created,lines,qr})
  }
  if(body.unit!==undefined){
   check(Number.isInteger(body.id)&&Number.isInteger(body.unit)&&body.unit>=0&&['view','copy'].includes(body.action))
   if(!found.some(c=>claimMatchesOrder(c.id,body.id))){hit('claimFail',ip);return send(404,{message:'غير موجود'})}
   if(limited('reveal',ip,40,600000))return send(429,{message:'محاولات كثيرة، حاول بعد ١٠ دقائق'})
   hit('reveal',ip)
   check(db.prepare('SELECT status FROM orders WHERE id=?').get(body.id)?.status===1,'الطلب لم يُسلّم بعد')
   const value=unitValue(body.id,body.unit)
   log('العميل',(body.action==='copy'?'نسخ':'عرض')+' بيانات الاشتراك · طلب #'+body.id)
   return send(200,{value})
  }
  if(body.subscriptions===true){
   const subscriptions=[],day=today()
   const lookup=db.prepare('SELECT id,status,items FROM orders WHERE id=? AND status IN (0,1,2)')
   for(const id of new Set(found.map(c=>c.id))){
    const order=lookup.get(id)
    if(!order)continue
    const delivered=order.status===1
    const start=delivered?get('delivery',id):null
    JSON.parse(order.items).forEach(({id:product,d,q},i)=>{
     if(planInfo[product]?.key!=='fushartv')return
     const end=delivered?get('expiry',id+'-'+i)?.end:null
     subscriptions.push({id,status:order.status,d,q,today:day,start:typeof start==='string'?start:null,end:typeof end==='string'?end:null})
    })
   }
   return send(200,{subscriptions:subscriptions.sort((a,b)=>b.id-a.id)})
  }
  return send(200,{orders:found.map(c=>claimSummary(c.id)).filter(Boolean).sort((x,y)=>y.id-x.id)})
 }
 if(path==='/api/visit'){
  check(typeof body.id==='string'&&/^[a-f0-9-]{36}$/.test(body.id))
  const source=/^[a-z0-9.-]{1,80}$/i.test(body.source)?String(body.source):'direct'
  db.prepare('INSERT OR REPLACE INTO visits VALUES(?,?,?,?,?)').run(body.id,today(),Date.now(),body.mobile?'جوال أو جهاز لوحي':'كمبيوتر',source)
  return send(200,{})
 }
 if(path==='/api/cart'){
  {const ip=ipOf(req);if(limited('cart',ip,60,600000))return send(429,{});hit('cart',ip)}
  check(typeof body.key==='string'&&Array.isArray(body.items))
  check(/^[a-f0-9-]{36}$/.test(body.key))
  const phone=typeof body.phone==='string'&&/^(05[0-9]{8}|\+9715[0-9]{8}|\+96[58][0-9]{8}|\+97[34][0-9]{8})$/.test(body.phone)?body.phone:''
  if(!body.items.length)drop('cart',body.key)
  else{
   const {lines,total}=calculate(body.items,'',prices)
   const before=get('cart',body.key)
   put('cart',body.key,{time:Date.now(),total,lines:lines.map(({id,d,q})=>({id,d,q})),...(phone||before?.phone?{phone:phone||before.phone}:{}),...(before?.notified?{notified:before.notified}:{})})
   db.prepare("DELETE FROM records WHERE kind='cart' AND json_extract(v,'$.time')<?").run(Date.now()-30*86400000)
  }
  sweepCarts()
  await flush()
  return send(200,{})
 }
 if(path==='/api/quote'||path==='/api/order'){
  check(get('appearance','main')?.maintenance!=='on','المتجر تحت الصيانة')
  const {phone,items,method,key,code=''}=body
  check(typeof code==='string'&&code.length<=40)
  const ip=ipOf(req)
  if(code){
   if(limited('coupon',ip,8,600000))return send(429,{message:'محاولات كثيرة للكوبون، حاول بعد ١٠ دقائق'})
   const voucher=get('coupon',code)
   if(!active(voucher)){hit('coupon',ip);return send(400,{message:voucher?.end&&voucher.end<today()?'انتهت صلاحية الكوبون':voucher?.start&&voucher.start>today()?'لم يبدأ عرض الكوبون بعد':'الكوبون غير صالح'})}
  }
  expire()
  const renewal=loyalty(customer?.uid)
  if(path==='/api/quote')return send(200,{total:calculate(items,code,prices,renewal).total,renewal,pairRate})
  if(limited('order',ip,10,600000))return send(429,{message:'طلبات كثيرة من نفس الجهاز، حاول بعد ١٠ دقائق'})
  hit('order',ip)
  check(typeof phone==='string'&&/^(05[0-9]{8}|\+9715[0-9]{8}|\+96[58][0-9]{8}|\+97[34][0-9]{8})$/.test(phone)&&typeof key==='string'&&/^[-a-f0-9]{36}$/.test(key)&&Number.isInteger(method)&&method>=0&&method<=4)
  const result=transaction(()=>{
   const old=db.prepare('SELECT id,phone FROM orders WHERE token=?').get(key)
   if(old){check(old.phone===phone);return {id:old.id,claim:issueClaim(old.id)}}
   const {lines,total}=calculate(items,code,JSON.parse(settings().prices),renewal)
   check(body.cents===total,'تغيّر السعر. أعد حساب الإجمالي')
   for(const line of lines){
    const k=line.id+'-'+line.d
    const stock=get('stock',k)
    if(stock&&!line.auto)put('stock',k,{...stock,qty:String(Math.max(0,+stock.qty-line.q))})
   }
   const id=db.prepare('INSERT INTO orders(token,phone,method,items,total) VALUES(?,?,?,?,?)').run(key,phone,method,JSON.stringify(lines),total).lastInsertRowid
   reserve(id,lines);if(code)put('orderCoupon',id,code)
   const device=typeof body.device==='string'?body.device.trim().slice(0,30):'',mac=typeof body.mac==='string'?body.mac.trim().slice(0,40):''
   const customerName=typeof body.customerName==='string'?body.customerName.trim().slice(0,80):''
   if(customer)put('customerOrder',id,customer.uid)
   const orderInfo={}
   if(body.gift){
    check(typeof body.gift.phone==='string'&&gulf.test(body.gift.phone),'تحقق من رقم مستلم الهدية')
    orderInfo.giftPhone=body.gift.phone
    orderInfo.giftName=String(body.gift.name||'').trim().slice(0,50)
   }
   if((device||mac)&&/^[\p{L}\p{N} .:_@+-]*$/u.test(device+mac))Object.assign(orderInfo,{device,mac})
   if(customerName&&/^[\p{L}\p{M} .'-]+$/u.test(customerName))orderInfo.customerName=customerName
   if(Object.keys(orderInfo).length)put('orderInfo',id,orderInfo)
   drop('cart',key)
   if(automation().testMode==='on')put('testOrder',id,true)
   const attribution={}
   for(const k of ['utm_source','utm_medium','utm_campaign','utm_term','utm_content','utm_id','ttclid','gclid']){
    const v=body.attribution?.[k]
    if(typeof v==='string'&&v.length<=180&&/^[\p{L}\p{N} ._~:+/-]+$/u.test(v))attribution[k]=v
   }
   if(Object.keys(attribution).length)put('orderAttribution',id,attribution)
   log('المتجر','طلب جديد #'+id+(code?' · '+code:''))
   emit('order.created',orderData(id),'order.created:'+id)
   watchStock(lines.map(x=>x.id+'-'+x.d))
   return {id,fresh:true,claim:issueClaim(id)}
  })
  if(result.fresh){sweepCarts();await flush()}
  res.setHeader('Set-Cookie',jarCookie([...jarOf(req),result.claim]))
  return send(200,{id:result.id,link:'/#t='+result.claim})
 }
 if(!authorized||!sessions.has(sid))return send(401,{})
 if(path==='/api/logout'){res.setHeader('Set-Cookie','fushar=; Path=/; HttpOnly; SameSite=Strict; Secure; Max-Age=0');sessions.delete(sid);return send(200,{})}
 if(!mayWritePanel(role,path,body.kind))return send(403,{})
 expire()
 if(path==='/api/image'){
  const jpg=Buffer.from(body.jpg,'base64')
  const png=jpg[0]===0x89&&jpg[1]===0x50&&jpg[2]===0x4e&&jpg[3]===0x47
  check((png||jpg[0]===255&&jpg[1]===216&&jpg[2]===255)&&jpg.length<1300000)
  const key=createHash('sha256').update(jpg).digest('hex')
  const remote=png?null:await cloud?.uploadImage?.(key,jpg)
  if(remote)return send(200,{url:remote})
  put('image',key,jpg.toString('base64'))
  return send(200,{url:'/image/'+key})
 }
 if(path==='/api/staff'){
  check(typeof body.name==='string'&&/^[a-zA-Z0-9_-]{3,24}$/.test(body.name)&&body.name!=='owner'&&body.name!==ownerLogin)
  if(body.remove)db.prepare('DELETE FROM staff WHERE name=?').run(body.name)
  else{
   check(['catalog','sales','view'].includes(body.role)&&strong(body.password),'كلمة المرور تحتاج ٨ خانات على الأقل مع رقم ورمز خاص')
   const salt=newSalt()
   db.prepare('INSERT OR REPLACE INTO staff VALUES(?,?,?,?)').run(body.name,salt,hashPw(body.password,salt),body.role)
  }
  for(const [key,value] of sessions)if(value.actor===body.name)sessions.delete(key)
  log(actor,'تحديث حساب '+body.name)
 }else if(path==='/api/password'){
  const account=role==='owner'?config:db.prepare('SELECT * FROM staff WHERE name=?').get(actor)
  check(typeof body.old==='string'&&timingSafeEqual(hashPw(body.old,account.salt),account.hash),'كلمة المرور الحالية غير صحيحة')
  check(strong(body.password)&&body.old!==body.password,'اختر كلمة جديدة من ٨ خانات على الأقل مع رقم ورمز خاص')
  const salt=newSalt()
  if(role==='owner'){
   const login=body.newLogin??ownerLogin
   check(typeof login==='string'&&/^[a-zA-Z0-9_-]{3,24}$/.test(login)&&!db.prepare('SELECT 1 FROM staff WHERE name=?').get(login),'اسم غير متاح')
   const hash=hashPw(body.password,salt)
   transaction(()=>{
    put('security','ownerLoginSealed',seal(login).toString('base64'))
    db.prepare('UPDATE settings SET salt=?,hash=?').run(salt,hash)
   })
  }
  else db.prepare('UPDATE staff SET salt=?,hash=? WHERE name=?').run(salt,hashPw(body.password,salt),actor)
  for(const [key,user] of sessions)if(user.actor===actor||(role==='owner'&&user.role==='owner'))sessions.delete(key)
  res.setHeader('Set-Cookie','fushar=; Path=/; HttpOnly; SameSite=Strict; Secure; Max-Age=0')
  log(actor,'تغيير كلمة المرور')
 }else if(path==='/api/product'){
  transaction(()=>{
   const {i,values,prices:amounts,original,previous,isNew}=body
   const plans=JSON.parse(settings().prices)
   check(Number.isInteger(i)&&i>=0&&i<=plans.length&&typeof isNew==='boolean')
   check(isNew===(i===plans.length)&&JSON.stringify(get('product',i))===JSON.stringify(original)&&JSON.stringify(plans[i]||[])===JSON.stringify(previous),'تم تعديل القائمة من جلسة أخرى. حدّث الصفحة وأعد المحاولة.')
   check(Array.isArray(amounts)&&[0,durationsOf(i).length].includes(amounts.length)&&amounts.every(x=>Number.isFinite(x)&&x>=.01&&x<=100000&&Number(x.toFixed(2))===x),'راجع أسعار الاشتراك')
   check(values.name.trim().length<=60&&Number.isInteger(+values.rank)&&+values.rank>=0)
   const duplicate=plans.some((_,index)=>index!==i&&(get('product',index)?.name||shopNames[index]||'').trim().toLowerCase()===values.name.trim().toLowerCase())
   check(!duplicate,'يوجد منتج بنفس الاسم.')
   saveRecord({kind:'product',key:String(i),values},actor)
   plans[i]=amounts
   db.prepare('UPDATE settings SET prices=?').run(JSON.stringify(plans))
   log(actor,(isNew?'إضافة منتج · ':'تعديل منتج · ')+values.name)
  })
 }else if(path==='/api/record'){
  if(body.kind==='fsDesign'){
   if(role!=='owner')return send(403,{})
   transaction(()=>{const next=changeDesign(get('fsDesign','main'),body);put('fsDesign','main',next);log(actor,'FS Design · '+body.action)})
   await flush();return send(200,{})
  }
  transaction(()=>{
   if(body.kind==='appearance'){
    check(role==='owner'&&body.key==='main'&&!body.remove,'إعدادات المظهر الأساسي محمية')
    const current=get('appearance','main')||{}
    const permitted=['banner','maintenance','moreOn','moreTitle']
    check(body.values&&Object.keys(body.values).every(k=>permitted.includes(k)),'تغييرات الهوية العامة محمية؛ استخدم مدير FS')
    check(['on','off'].includes(body.values.maintenance)&&['on','off'].includes(body.values.moreOn),'راجع إعدادات التشغيل')
    const values={...current,...body.values}
    check(typeof values.banner==='string'&&values.banner.length<=120&&typeof values.moreTitle==='string'&&values.moreTitle.length<=40,'راجع طول النص')
    check([values.banner,values.moreTitle].every(v=>!/[<>"&]/.test(v)),'نص غير صالح')
    put('appearance','main',values)
   }else saveRecord(body,actor)
   if(body.kind==='stock')watchStock([body.key])
   log(actor,(body.remove?'حذف ':'حفظ ')+({stock:'مخزون',coupon:'كوبون',offer:'عرض',ticket:'تذكرة',note:'ملاحظة',show:'عرض الواجهة',theme:'المظهر',settings:'الإعدادات',integration:'الربط',expiry:'انتهاء اشتراك',alert:'تنبيه',cart:'سلة',delivery:'التسليم',fees:'الرسوم',otag:'وسوم الطلب',psched:'جدولة سعر',notify:'التنبيهات',backupsched:'جدولة النسخ',reportsched:'التقارير المجدولة'}[body.kind]||body.kind)+(/^([a-f0-9-]{16,}|main)$/i.test(body.key)?'':' · '+body.key))
  })
 }else if(path==='/api/enroll'){
  check(!get('security','otp'))
  const session=sessions.get(sid)
  session.seed=randomBytes(20)
  const secret=base32(session.seed),uri='otpauth://totp/'+encodeURIComponent('فشار:'+ownerLogin)+'?secret='+secret+'&issuer='+encodeURIComponent('فشار')+'&algorithm=SHA1&digits=6&period=30'
  let qr=''
  try{const {default:QR}=await import('qrcode');qr=await QR.toString(uri,{type:'svg',errorCorrectionLevel:'M',margin:2,color:{dark:'#131124',light:'#FFFFFF'}})}catch{}
  return send(200,{secret,uri,qr})
 }else if(path==='/api/otp'){
  const enabled=!!get('security','otp')
  const session=sessions.get(sid)
  const seed=enabled?masterKey():session.seed
  check(seed&&validOtp(seed,body.otp)&&typeof body.password==='string'&&timingSafeEqual(hashPw(body.password,config.salt),config.hash),'تحقق من كلمة المرور والرمز')
  if(enabled)drop('security','otp')
  else put('security','otp',seal(seed.toString('hex')).toString('base64'))
  delete session.seed
  for(const key of sessions.keys())if(key!==sid)sessions.delete(key)
  log(actor,enabled?'تعطيل التحقق الثنائي':'تفعيل التحقق الثنائي')
 }else if(path==='/api/backup'){
  {const at=Date.now(),file=snapshot();put('backuplog',String(at),{at,ok:true,size:statSync(file).size,trigger:'يدوي'})}
  log(actor,'نسخة احتياطية')
 }else if(path==='/api/revoke'){
  if(typeof body.fp==='string'){
   check(/^[a-f0-9]{10}$/.test(body.fp))
   const key=[...sessions.keys()].find(k=>createHash('sha256').update(k).digest('hex').slice(0,10)===body.fp)
   check(key&&key!==sid,'الجلسة غير موجودة أو هي جلستك الحالية')
   const who=sessions.get(key).actor;sessions.delete(key)
   log(actor,'إنهاء جلسة · '+who)
  }else if(body.all===true){
   sessions.clear()
   log(actor,'إلغاء كل الجلسات')
   res.setHeader('Set-Cookie','fushar=; Path=/; HttpOnly; SameSite=Strict; Secure; Max-Age=0')
  }else{
   for(const key of sessions.keys())if(key!==sid)sessions.delete(key)
   log(actor,'إغلاق الجلسات الأخرى')
  }
 }else if(path==='/api/recovery'){
  check(get('security','otp'),'فعّل التحقق بخطوتين أولًا')
  check(validOtp(masterKey(),body.otp),'رمز التحقق غير صحيح')
  const abc='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',codes=Array.from({length:8},()=>Array.from(randomBytes(10),b=>abc[b%32]).join(''))
  put('security','recovery',{hashes:codes.map(recoveryHash),made:Date.now()})
  log(actor,'إنشاء رموز استرداد جديدة')
  return send(200,{codes:codes.map(c=>c.slice(0,5)+'-'+c.slice(5))})
 }else if(path==='/api/units'){
  check(typeof body.sku==='string'&&/^\d{1,3}-\d$/.test(body.sku))
  const rows=db.prepare('SELECT hash,secret FROM codes WHERE sku=? AND assigned IS NULL ORDER BY rowid').all(body.sku)
  log(actor,'عرض الملفات المتاحة · '+body.sku)
  return send(200,rows.map(row=>{
   const info=get('structured',row.hash)?JSON.parse(unseal(row.secret)):null
   return {hash:row.hash,email:info?.email,profile:info?.profile,version:createHash('sha256').update(row.secret).digest('hex')}
  }))
 }else if(path==='/api/unit'){
  transaction(()=>{
   const unit=db.prepare('SELECT sku,secret FROM codes WHERE hash=? AND assigned IS NULL').get(body.hash)
   check(unit&&createHash('sha256').update(unit.secret).digest('hex')===body.version,'تغيّر الملف أو تم حجزه، حدّث القائمة')
   const info=JSON.parse(unseal(unit.secret))
   check(info.profile&&typeof body.password==='string'&&body.password.length<=200&&typeof body.pin==='string')
   if(body.password)info.password=body.password
   if(body.pin){
    check(/^\d{1,12}$/.test(body.pin),'راجع رمز الملف')
    info.pin=body.pin
   }
   db.prepare('UPDATE codes SET secret=? WHERE hash=? AND assigned IS NULL').run(seal(JSON.stringify(info)),body.hash)
   log(actor,'تعديل ملف متاح '+unit.sku)
  })
 }else if(path==='/api/health'){
  const out={}
  const probe=async(url,init)=>{try{const r=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(4000),...init});return {ok:r.status<500,status:String(r.status)}}catch(e){return {ok:false,status:e?.name==='TimeoutError'?'انتهت المهلة':'تعذّر الاتصال'}}}
  if(!telegramReady())out.telegram={ok:false,status:'غير مهيأ: أضف TELEGRAM_BOT_TOKEN و TELEGRAM_CHAT_ID'}
  else{const r=await probe('https://api.telegram.org/bot'+process.env.TELEGRAM_BOT_TOKEN+'/getChat?chat_id='+encodeURIComponent(process.env.TELEGRAM_CHAT_ID));out.telegram={ok:r.status==='200',status:r.status==='200'?'البوت يصل للمحادثة':r.status==='401'?'التوكن غير صحيح':r.status==='400'?'رقم المحادثة غير صحيح أو البوت ما انضاف لها':r.status}}
  if(automation().telegramOn==='off'&&out.telegram.ok)out.telegram.status+=' · التنبيهات موقوفة من الإعدادات'
  const hook=webhookUrl()
  if(!hook)out.webhook={ok:false,status:'موقوف أو بدون رابط'}
  else{const id='health:'+Date.now();emit('health.check',{message:'فحص الربط من لوحة فشار',test:true},id,{channels:['webhook'],force:true});await flush({interactive:true});const e=get('sendlog','webhook:'+id);out.webhook={ok:!!e?.ok,status:e?.ok?'استلم الحدث ('+e.status+')':'فشل: '+(e?.status||'غير معروف')}}
  if(!providerReady())out.provider={ok:false,status:automation().delivery==='api'?'غير مهيأ: أضف PROVIDER_API_URL و PROVIDER_API_KEY':'غير مستخدم (التسليم من المخزون المحلي)',idle:automation().delivery!=='api'}
  else{const r=await probe(new URL(process.env.PROVIDER_API_URL).origin+'/',{method:'HEAD'});out.provider={ok:r.ok,status:r.ok?'الخادم يرد ('+r.status+') · الفحص ما يرسل المفتاح ولا يشتري':'لا يرد: '+r.status}}
  out.payment={ok:paymentReady(),status:paymentReady()?'سر توقيع الإشعارات مضبوط':'غير مهيأ: تأكيد الدفع يدوي'}
  out.stock={ok:!!stockKey,status:stockKey?'مفتاح التشفير موجود':'STOCK_ENCRYPTION_KEY غير موجود'}
  log(actor,'فحص الربط')
  return send(200,out)
 }else if(path==='/api/rank'){
  transaction(()=>{
   const plans=JSON.parse(settings().prices),order=body.order
   check(Array.isArray(order)&&order.length<=plans.length&&new Set(order).size===order.length&&order.every(i=>Number.isInteger(i)&&i>=0&&i<plans.length&&get('product',i)&&get('product',i).state!=='deleted'))
   order.forEach((i,pos)=>put('product',i,{...get('product',i),rank:String(pos)}))
   log(actor,'ترتيب المنتجات')
  })
 }else if(path==='/api/dupproduct'){
  const made=transaction(()=>{
   const plans=JSON.parse(settings().prices),i=body.i
   check(Number.isInteger(i)&&i>=0&&i<plans.length)
   const src=get('product',i)
   check(src&&src.state!=='deleted','المنتج غير موجود')
   const taken=new Set(plans.map((_,k)=>(get('product',k)?.name||shopNames[k]||'').trim()))
   let name=(src.name||productName(i)).slice(0,52)+' (نسخة)',n=2
   while(taken.has(name))name=(src.name||productName(i)).slice(0,48)+' (نسخة '+n+++')'
   const id=plans.length,ranks=plans.map((_,k)=>+get('product',k)?.rank||0)
   put('product',id,{...src,name,state:'hidden',rank:String(Math.max(0,...ranks)+1)})
   plans.push([...(plans[i]||[])])
   db.prepare('UPDATE settings SET prices=?').run(JSON.stringify(plans))
   for(let d=0;d<durationsOf(i).length;d++){const st=get('stock',i+'-'+d);if(st)put('stock',id+'-'+d,{qty:'0',cost:st.cost})}
   log(actor,'نسخ منتج · '+(src.name||productName(i))+' ← '+name)
   return {id}
  })
  return send(200,made)
 }else if(path==='/api/cartorder'){
  check(typeof body.key==='string'&&/^[-a-f0-9]{36}$/.test(body.key)&&Number.isInteger(body.method)&&body.method>=0&&body.method<=4)
  const made=transaction(()=>{
   const cart=get('cart',body.key)
   check(cart&&cart.phone&&Array.isArray(cart.lines)&&cart.lines.length,'السلة بدون رقم جوال أو فارغة')
   check(!db.prepare('SELECT 1 FROM orders WHERE token=?').get(body.key),'تحولت السلة لطلب من قبل')
   const {lines,total}=calculate(cart.lines.map(({id,d,q})=>({id,d,q})),'',JSON.parse(settings().prices))
   for(const line of lines){const k=line.id+'-'+line.d,stock=get('stock',k);if(stock&&!line.auto)put('stock',k,{...stock,qty:String(+stock.qty-line.q)})}
   const id=db.prepare('INSERT INTO orders(token,phone,method,items,total) VALUES(?,?,?,?,?)').run(body.key,cart.phone,body.method,JSON.stringify(lines),total).lastInsertRowid
   reserve(id,lines)
   drop('cart',body.key)
   log(actor,'تحويل سلة متروكة لطلب يدوي #'+id)
   emit('order.created',orderData(id),'order.created:'+id)
   watchStock(lines.map(x=>x.id+'-'+x.d))
   return {id,link:'/#t='+issueClaim(id)}
  })
  await flush()
  return send(200,made)
 }else if(path==='/api/codes'){
  const q=typeof body.q==='string'?body.q.trim().toLowerCase():''
  check(typeof body.sku==='string'&&(/^(0|[1-9]\d{0,2})-\d$/.test(body.sku)||(body.sku==='*'&&q.length>=3)),'اكتب ٣ أحرف على الأقل للبحث في كل الأكواد')
  check(q.length<=60&&(!q||q.length>=2),'اكتب حرفين على الأقل للبحث')
  const mask=t=>t.length<=4?t[0]+'•••':t.slice(0,2)+'•'.repeat(Math.min(6,t.length-4))+t.slice(-2)
  const rows=db.prepare("SELECT c.hash,c.sku,c.assigned a,c.secret,c.batch b,o.status s FROM codes c LEFT JOIN orders o ON o.id=c.assigned WHERE (?='*' OR c.sku=?) ORDER BY c.rowid DESC").all(body.sku,body.sku)
  const out=[]
  for(const r of rows){
   const state=r.a==null?'free':r.a===0?'damaged':r.a<0?'replaced':r.s===1?'delivered':'reserved'
   if(body.state&&body.state!==state)continue
   let label=''
   if(q){let v=unseal(r.secret).toString();try{const j=JSON.parse(v);v=j.username||j.email||j.code||''}catch{}
    if(!v.toLowerCase().includes(q))continue;label=mask(v)}
   out.push({fp:r.hash.slice(0,10),sku:r.sku,state,order:r.a>0?r.a:r.a<0?-r.a:null,batch:r.b||'',label})
   if(out.length>=200)break
  }
  if(q)log(actor,'بحث في الأكواد · '+(body.sku==='*'?'كل المدد':body.sku))
  return send(200,{rows:out})
 }else if(path==='/api/codestate'){
  check(typeof body.fp==='string'&&/^[a-f0-9]{10}$/.test(body.fp)&&['damaged','free'].includes(body.state))
  transaction(()=>{
   const row=db.prepare("SELECT hash,sku FROM codes WHERE hash LIKE ? AND (assigned IS NULL OR assigned=0)").all(body.fp+'%')
   check(row.length===1,'الكود غير متاح للتعديل')
   db.prepare(body.state==='damaged'?'UPDATE codes SET assigned=0 WHERE hash=?':'UPDATE codes SET assigned=NULL WHERE hash=?').run(row[0].hash)
   log(actor,(body.state==='damaged'?'تعليم كود تالف · ':'إرجاع كود للمتاح · ')+row[0].sku)
   watchStock([row[0].sku])
  })
 }else if(path==='/api/exportcodes'){
  check(get('security','otp'),'فعّل التحقق بخطوتين لحساب المالك أولًا')
  check(typeof body.otp==='string'&&validOtp(masterKey(),body.otp),'رمز التحقق غير صحيح')
  check(typeof body.sku==='string'&&/^(0|[1-9]\d{0,2})-\d$/.test(body.sku))
  const rows=db.prepare('SELECT secret FROM codes WHERE sku=? AND assigned IS NULL ORDER BY rowid').all(body.sku)
  const q=x=>'"'+String(x??'').replace(/"/g,'""')+'"'
  const lines=rows.map(r=>{const v=unseal(r.secret).toString();try{const j=JSON.parse(v);return [j.username||j.email||'',j.password||'',j.server||j.code||'',j.profile||'',j.pin||''].map(q).join(',')}catch{return [v,'','','',''].map(q).join(',')}})
  log(actor,'تصدير الأكواد المتبقية · '+body.sku+' · '+rows.length)
  return send(200,{csv:'\ufeff'+['user_or_code,password,server_or_code,profile,pin',...lines].join('\n'),count:rows.length})
 }else if(path==='/api/import'){
  const report=transaction(()=>{const r=importCodes(body);watchStock([body.sku]);return r})
  await flush()
  return send(200,report)
 }else if(path==='/api/refund'){
  transaction(()=>{
   check(get('providerJob',body.id)?.state!=='running','التسليم الخارجي قيد المعالجة')
   const how=body.method===undefined?null:body.method
   if(how!==null)check(['transfer','wallet'].includes(how)&&typeof body.ref==='string'&&/^[\w-]{0,40}$/.test(body.ref)&&/^\d{1,6}(\.\d{1,2})?$/.test(String(body.amount??'')),'راجع طريقة الاسترداد والرقم المرجعي والمبلغ')
   check(db.prepare('UPDATE orders SET status=4 WHERE id=? AND status IN(0,1)').run(body.id).changes,'تحقق من حالة الطلب')
   if(how)put('refundref',body.id,{method:how,ref:body.ref,amount:String(body.amount),time:Date.now()})
   log(actor,'تسجيل استرداد يدوي #'+body.id+(how==='wallet'?' · رصيد محفظة':how==='transfer'?' · حوالة':''))
  })
 }else if(path==='/api/cancel'){
  transaction(()=>{cancel(body.id,actor);watchStock(JSON.parse(db.prepare('SELECT items FROM orders WHERE id=?').get(body.id).items).map(x=>x.id+'-'+x.d))})
  await flush()
 }else if(path==='/api/status'){
  transaction(()=>{
   check(get('providerJob',body.id)?.state!=='running','التسليم الخارجي قيد المعالجة')
   check([0,2].includes(body.status)&&db.prepare('UPDATE orders SET status=? WHERE id=? AND status=?').run(body.status===2?0:1,body.id,body.status).changes,'تم تعديل الطلب. حدّث الصفحة')
   db.prepare('DELETE FROM holds WHERE id=?').run(body.id)
   const items=JSON.parse(db.prepare('SELECT items FROM orders WHERE id=?').get(body.id).items)
   // a manual payment confirmation from the panel never delivers by itself: delivery is a second, deliberate step
   if(body.status===0)deliver(body.id)
   log(actor,(body.status===0?'تسليم':'تحصيل')+' #'+body.id)
   if(body.status===2)emit('order.paid',orderData(body.id),'order.paid:'+body.id)
   watchStock(items.map(x=>x.id+'-'+x.d))
  })
  await flush()
 }else if(path==='/api/providerretry'){
  const job=get('providerJob',body.id)
  check(Number.isInteger(body.id)&&providerReady()&&db.prepare('SELECT status FROM orders WHERE id=?').get(body.id)?.status===0&&(!job||job.state==='failed'),'الطلب غير جاهز للتسليم عبر المزوّد')
  drop('providerJob',body.id)
  await providerDeliver(body.id,actor)
  await flush()
  const after=get('providerJob',body.id)
  if(after?.state!=='done')return send(400,{message:'لم يكتمل التسليم: '+(after?.reason||'تحقق من المزود')})
 }else if(path==='/api/reveal'){
  check(get('security','otp'),'فعّل التحقق بخطوتين لحساب المالك أولًا، بعدها تقدر تعرض بيانات الحسابات')
  check(Number.isInteger(body.id)&&Number.isInteger(body.unit)&&body.unit>=0&&['view','copy'].includes(body.action))
  check([0,1].includes(db.prepare('SELECT status FROM orders WHERE id=?').get(body.id)?.status),'الطلب غير متاح')
  const value=unitValue(body.id,body.unit)
  log(actor,(body.action==='copy'?'نسخ':'عرض')+' بيانات الاشتراك · طلب #'+body.id)
  return send(200,{value})
 }else if(path==='/api/replace'){
  check(get('security','otp'),'فعّل التحقق بخطوتين لحساب المالك أولًا')
  check(Number.isInteger(body.id)&&Number.isInteger(body.unit)&&body.unit>=0)
  transaction(()=>{
   check(db.prepare('SELECT status FROM orders WHERE id=?').get(body.id)?.status===1,'الاستبدال للطلبات المسلّمة فقط')
   const row=db.prepare('SELECT hash,sku FROM codes WHERE assigned=? ORDER BY rowid LIMIT 1 OFFSET ?').get(body.id,body.unit)
   check(row,'غير موجود')
   const next=db.prepare('SELECT hash FROM codes WHERE sku=? AND assigned IS NULL ORDER BY rowid LIMIT 1').get(row.sku)
   check(next,'لا يوجد حساب متاح لهذه المدة في المخزون')
   db.prepare('UPDATE codes SET assigned=? WHERE hash=?').run(-body.id,row.hash)
   check(db.prepare('UPDATE codes SET assigned=? WHERE hash=? AND assigned IS NULL').run(body.id,next.hash).changes===1,'تم حجز الحساب، أعد المحاولة')
   log(actor,'استبدال حساب · طلب #'+body.id+({code:' · السبب: كود لا يعمل',full:' · السبب: حساب ممتلئ',error:' · السبب: خطأ'}[body.reason]||''))
   watchStock([row.sku])
  })
 }else if(path==='/api/relink'){
  check(Number.isInteger(body.id)&&db.prepare('SELECT 1 FROM orders WHERE id=?').get(body.id),'الطلب غير موجود')
  const t=issueClaim(body.id)
  log(actor,'إصدار رابط استلام جديد · طلب #'+body.id)
  return send(200,{link:'/#t='+t})
 }else if(path==='/api/unlink'){
  check(Number.isInteger(body.id))
  const h=get('claimOf',body.id)
  if(h)drop('claim',h)
  drop('claimOf',body.id)
  log(actor,'إبطال رابط الاستلام · طلب #'+body.id)
 }else if(path==='/api/notifytest'){
  check(['telegram','webhook'].includes(body.channel))
  if(body.channel==='telegram')check(telegramReady(),'أضف TELEGRAM_BOT_TOKEN و TELEGRAM_CHAT_ID في إعدادات الخادم أولًا')
  else check(webhookUrl(),'اكتب رابط الـ Webhook وفعّله أولًا')
  const id='test:'+Date.now()
  emit('test',{message:'حدث تجريبي من لوحة فشار',test:true},id,{channels:[body.channel],force:true})
  if(body.channel==='telegram'&&automation().telegramOn==='off')return send(400,{message:'فعّل تنبيهات تيليجرام أولًا'})
  await flush({interactive:true})
  const entry=get('sendlog',body.channel+':'+id)
  log(actor,'اختبار الإرسال · '+(body.channel==='telegram'?'تيليجرام':'Webhook'))
  if(!entry?.ok)return send(400,{message:'فشل الإرسال: '+(entry?.status||'تحقق من الإعداد')})
 }else if(path==='/api/resend'){
  check(typeof body.key==='string'&&get('sendlog',body.key),'المحاولة غير موجودة')
  const prior=get('sendlog',body.key)
  check(prior.ok!==true&&prior.status!=='جارٍ الإرسال','المحاولة أُرسلت أو ما زالت قيد التنفيذ')
  queue.push(body.key)
  await flush({interactive:true})
  const entry=get('sendlog',body.key)
  log(actor,'إعادة إرسال · '+entry.event)
  if(!entry.ok)return send(400,{message:'فشل الإرسال مرة أخرى: '+entry.status})
 }else if(path==='/api/purgetests'){
  transaction(()=>{
   const ids=Object.keys(records('testOrder')).map(Number).filter(id=>get('providerJob',id)?.state!=='running')
   for(const id of ids){
    const order=db.prepare('SELECT status,items FROM orders WHERE id=?').get(id)
    if(order&&[0,1,2,4].includes(order.status))for(const x of JSON.parse(order.items)){
     const sku=x.id+'-'+x.d,stock=get('stock',sku)
     if(stock&&x.cost!=null&&!x.auto)put('stock',sku,{...stock,qty:String(+stock.qty+x.q)})
    }
    if(order&&order.status!==1)db.prepare('UPDATE codes SET assigned=NULL WHERE assigned=?').run(id)
    db.prepare('DELETE FROM orders WHERE id=?').run(id)
    db.prepare('DELETE FROM holds WHERE id=?').run(id)
    db.prepare("DELETE FROM records WHERE (kind IN ('customerOrder','delivery','orderInfo','orderAttribution','orderCoupon','testOrder','providerJob','claimOf','payment') AND k=?) OR (kind='expiry' AND k LIKE ?)").run(String(id),id+'-%')
   }
   log(actor,'حذف طلبات التجربة · '+ids.length)
  })
 }else if(path==='/api/prices'){
  check(Number.isInteger(body.i)&&prices[body.i]&&Array.isArray(body.values)&&body.values.length===durationsOf(body.i).length&&body.values.every(x=>Number.isFinite(x)&&x>=.01&&x<=100000&&Number(x.toFixed(2))===x))
  const latest=JSON.parse(settings().prices)
  latest[body.i]=body.values
  db.prepare('UPDATE settings SET prices=?').run(JSON.stringify(latest))
  log(actor,'تحديث الأسعار · '+body.i)
 }else return send(404,{})
 await flush()
 send(200,{})
 }catch(error){if(error===cloud?.checkpointError)throw error;send(400,{message:error instanceof RangeError?error.message:'تعذّر حفظ البيانات'})}
}
return {handle,finish(){
 const value=JSON.stringify({users:[...sessions],attempts,limits})
 if(cloud&&value!==JSON.stringify(runtime))db.prepare('INSERT OR REPLACE INTO runtime VALUES(1,?)').run(value)
 db.close()
}}
}
