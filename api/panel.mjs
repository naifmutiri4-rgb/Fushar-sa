import {waitUntil} from '@vercel/functions'
import {get,put,list,BlobPreconditionFailedError} from '@vercel/blob'
import {timingSafeEqual,randomBytes,createCipheriv,createDecipheriv,createHmac} from 'node:crypto'
import {mkdtempSync,readFileSync,writeFileSync,readdirSync,rmSync,mkdirSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {Readable} from 'node:stream'
import {bootstrapLogin,verifyBootstrapPassword} from '../admin-password.mjs'
import {createApp} from '../engine.mjs'

const file='fushar/state-v1.bin'
const access='private'
const key=Buffer.from(process.env.FUSHAR_STATE_KEY||'','hex')
const MAX_ATTEMPTS=8
const pauseForConflict=attempt=>new Promise(resolve=>setTimeout(resolve,30+Math.random()*Math.min(450,35*2**attempt)))
let storefront
let loadingStorefront
let automationRun
function getPublicStorefront(load){
 if(storefront&&storefront.until>Date.now())return Promise.resolve(storefront.result)
 if(!loadingStorefront)loadingStorefront=load().then(result=>{
  if(result[0]===200)storefront={result,until:Date.now()+5000}
  return result
 }).finally(()=>{loadingStorefront=undefined})
 return loadingStorefront
}
function scheduleAutomation(){
 const secret=process.env.CRON_SECRET||''
 if(secret.length<16)return
 if(!automationRun){
  automationRun=(async()=>{
   const memo=new Map()
   for(let attempt=0;attempt<MAX_ATTEMPTS;attempt++){
    try{
     await run('/api/drain',{method:'GET',headers:{authorization:'Bearer '+secret}},{},undefined,memo)
     return
    }catch(error){
     if(error instanceof BlobPreconditionFailedError&&attempt<MAX_ATTEMPTS-1){await pauseForConflict(attempt);continue}
     console.error('Automation drain failed')
     return
    }
   }
  })().finally(()=>{automationRun=undefined})
 }
 waitUntil(automationRun)
}

function sign(id,time){
 return createHmac('sha256',key).update('product-image:'+id+':'+time).digest('hex')
}
async function uploadImage(id,jpg){
 const time=Date.now()
 const url='https://fushar-sa.naifmutiri1.workers.dev/media/'+id+'.jpg'
 try{
  const result=await fetch(url,{method:'PUT',redirect:'error',headers:{'X-Image-Proof':time+'.'+sign(id,time),'Content-Type':'image/jpeg'},body:jpg,signal:AbortSignal.timeout(6000)})
  if(result.status===201&&result.headers.get('x-image-id')===id)return url
 }catch{}
 return null
}
function pack(bytes){
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv)
 const payload=Buffer.concat([cipher.update(gzipSync(bytes)),cipher.final()])
 return Buffer.concat([iv,cipher.getAuthTag(),payload])
}
async function unpack(result){
 if(result.statusCode!==200)throw Error('Storage read error')
 const b=Buffer.from(await new Response(result.stream).arrayBuffer())
 const decipher=createDecipheriv('aes-256-gcm',key,b.subarray(0,12))
 decipher.setAuthTag(b.subarray(12,28))
 return gunzipSync(Buffer.concat([decipher.update(b.subarray(28)),decipher.final()]))
}
const options={access,addRandomSuffix:false,contentType:'application/octet-stream'}
async function run(path,req,body,raw,memo){
 const dir=mkdtempSync('/tmp/fushar-'),db=dir+'/main',folder=db+'.backups'
 try{
  const current=await get(file,{access,useCache:false})
  if(!current&&!(path==='/api/login'&&req.method==='POST'&&body?.name===bootstrapLogin()&&verifyBootstrapPassword(body?.password))){
   if(path==='/admin')return [200,{'Content-Type':'text/html;charset=utf-8'},readFileSync('admin/login.html')]
   if(path==='/')return [200,{'Content-Type':'text/html;charset=utf-8'},readFileSync('index.html')]
   return [401,{},'{}']
  }
  const original=current?await unpack(current):null
  if(original)writeFileSync(db,original)
  mkdirSync(folder)
  const cloud={uploadImage,vaultKey:createHmac('sha256',key).update('inventory').digest(),backups:[],memo,deferAutomation:true}
  let persisted=original
  let revision=current?.blob.etag
  async function persist(next){
   if(next.equals(persisted||Buffer.alloc(0)))return
   if(persisted&&!revision)throw Error('Missing storage revision')
   const written=await put(file,pack(next),{...options,...(revision?{allowOverwrite:true,ifMatch:revision.replace(/^W\//,'').replaceAll('"','')}:{allowOverwrite:false})})
   persisted=next
   revision=written.etag
  }
  cloud.checkpoint=async()=>{
   try{await persist(readFileSync(db))}
   catch(error){cloud.checkpointError=error;throw error}
  }
  if(path==='/api/data'||path.startsWith('/backup/')){
   const {blobs}=await list({prefix:'fushar/backups/'})
   cloud.backups=blobs.map(b=>b.pathname.split('/').pop()).sort().reverse()
   if(path.startsWith('/backup/')){
    const name=path.split('/').pop()
    if(cloud.backups.includes(name))writeFileSync(folder+'/'+name,await unpack(await get('fushar/backups/'+name,{access,useCache:false})))
   }
  }
  const app=createApp(db,cloud)
  const input=Object.assign(Readable.from([raw??JSON.stringify(body)]),{url:path,headers:req.headers,method:req.method})
  let code,headers,value
  const response={setHeader(k,v){this.extra[k]=v},extra:{},writeHead(c,h){code=c;headers={...h,...this.extra}},end(v){value=v}}
  try{await app.handle(input,response)}finally{app.finish()}
  const next=readFileSync(db)
  // rate-limit counters must persist even when the request is refused
  if(code<400||['/api/login','/api/quote','/api/order','/api/claim','/api/providerretry','/api/resend','/api/notifytest'].includes(path)){
   await persist(next)
   await cloud.after?.()
  }
  if(code===200)for(const name of readdirSync(folder)){
   if(!cloud.backups.includes(name))await put('fushar/backups/'+name,pack(readFileSync(folder+'/'+name)),options)
  }
  if(cloud.needsDrain&&path!=='/api/drain'&&path!=='/api/tick')scheduleAutomation()
  return [code,headers,value]
 }finally{rmSync(dir,{recursive:true,force:true})}
}
// Used by api/payhook.mjs, which needs the exact raw body to check the gateway signature.
export async function execute(route,headers,raw){
 if(key.length!==32||!process.env.BLOB_READ_WRITE_TOKEN)return [503,{'Content-Type':'application/json'},'{}']
 const memo=new Map()
 for(let i=0;i<MAX_ATTEMPTS;i++){
  try{return await run(route,{method:'POST',headers},{},raw,memo)}
  catch(e){
   if(e instanceof BlobPreconditionFailedError&&i<MAX_ATTEMPTS-1){await pauseForConflict(i);continue}
   console.error('Payment webhook failed')
   return [503,{'Content-Type':'application/json'},'{}']
  }
 }
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('X-Frame-Options','DENY')
 res.setHeader('Strict-Transport-Security','max-age=31536000')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()')
 res.setHeader('X-Content-Type-Options','nosniff')
 const fail=(code,message)=>{res.statusCode=code;res.setHeader('Content-Type','application/json;charset=utf-8');res.end(JSON.stringify({message}))}
 const route=req.query?.route||new URL(req.url,'https://localhost').searchParams.get('route')
 if(typeof route==='string'&&/^\/(admin|api|backup|v2)/.test(route))res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive')
 if(typeof route!=='string'||!/^\/(?:admin|v2|api\/[a-z]+|image\/[0-9a-f]{64}|backup\/\d+\.sqlite|storefront\.zip|index-download\.html)?$/.test(route))return fail(404,'غير موجود')
 if(req.method!=='GET'&&req.method!=='POST')return fail(405,'طلب غير صالح')
 if(req.method==='POST'&&(req.headers['x-fushar']!=='1'||(req.headers.origin&&req.headers.origin!=='https://'+req.headers.host)))return fail(403,'غير مسموح')
 if(key.length!==32||!process.env.BLOB_READ_WRITE_TOKEN)return fail(503,'التخزين غير متاح')
 let body=req.body||{}
 try{if(typeof body==='string'||Buffer.isBuffer(body))body=JSON.parse(String(body))}catch{return fail(400,'بيانات غير صالحة')}
 if(route==='/api/verifyupload'){
  const {id,proof}=body||{}
  if(req.method!=='POST'||typeof id!=='string'||!/^[a-f0-9]{64}$/.test(id)||typeof proof!=='string'||!/^\d{13}\.[a-f0-9]{64}$/.test(proof))return fail(403,'')
  const [time,mac]=proof.split('.')
  if(Math.abs(Date.now()-Number(time))>30000||!timingSafeEqual(Buffer.from(mac),Buffer.from(sign(id,time))))return fail(403,'')
  res.statusCode=204
  return res.end()
 }
 // one memo per incoming request: a retry after a storage conflict reuses alerts and provider
 // results already obtained, so nothing is sent or bought twice
 const memo=new Map()
 for(let i=0;i<MAX_ATTEMPTS;i++){
  try{
   const load=()=>run(route,req,body,undefined,memo)
   const anonymousStore=route==='/'&&req.method==='GET'&&!/(?:^|; *)fushar=/.test(req.headers.cookie||'')&&!req.headers.authorization
   const [code,baseHeaders,rawValue]=await (anonymousStore?getPublicStorefront(load):load())
   const headers={...baseHeaders}
   let value=rawValue
   if(headers['Content-Type']?.startsWith('text/html')&&code===200){
    const nonce=randomBytes(18).toString('base64')
    value=String(value).replace(/<script(?=[ >])/g,'<script nonce="'+nonce+'"')
    // The static checkout srcdoc inherits the parent page's script policy.
    if(route==='/'||route==='/v2')value=value.replace(/\\u003cscript(?=[ >])/g,tag=>tag+" nonce='"+nonce+"'")
    headers['Content-Security-Policy']="default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'; script-src 'self' 'nonce-"+nonce+"' https://www.googletagmanager.com https://analytics.tiktok.com https://sc-static.net https://connect.facebook.net; script-src-attr 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' https: data: blob:; media-src 'self' blob: data:; connect-src 'self' blob: data: https://www.google-analytics.com https://region1.google-analytics.com https://analytics.google.com https://www.googletagmanager.com https://analytics.tiktok.com https://analytics-ipv6.tiktokw.us https://tr.snapchat.com https://tr-shadow.snapchat.com https://www.facebook.com https://connect.facebook.net; upgrade-insecure-requests"
   }
   if(code===200&&route.startsWith('/image/'))headers['Cache-Control']='public, max-age=31536000, immutable'
   res.statusCode=code
   for(const [k,v] of Object.entries(headers))res.setHeader(k,v)
   return res.end(value)
  }catch(e){
   if(e instanceof BlobPreconditionFailedError&&i<MAX_ATTEMPTS-1){await pauseForConflict(i);continue}
   console.error('Storage operation failed')
   return fail(503,'تعذّر الاتصال بالتخزين، أعد المحاولة')
  }
 }
}
