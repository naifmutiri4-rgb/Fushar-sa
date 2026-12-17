import {get,put,list,BlobPreconditionFailedError} from '@vercel/blob'
import {randomBytes,createCipheriv,createDecipheriv,createHmac} from 'node:crypto'
import {mkdtempSync,readFileSync,writeFileSync,readdirSync,rmSync,mkdirSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {Readable} from 'node:stream'
import {createApp} from '../engine.mjs'

const file='fushar/state-v1.bin'
const access='private'
const key=Buffer.from(process.env.FUSHAR_STATE_KEY||'','hex')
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
async function run(path,req,body){
 const dir=mkdtempSync('/tmp/fushar-'),db=dir+'/main',folder=db+'.backups'
 try{
  const current=await get(file,{access,useCache:false})
  if(!current&&!(path==='/api/login'&&req.method==='POST'&&body.password===process.env.ADMIN_PASSWORD&&body.name==='owner')){
   if(path==='/admin')return [200,{'Content-Type':'text/html;charset=utf-8'},readFileSync('admin/login.html')]
   if(path==='/')return [200,{'Content-Type':'text/html;charset=utf-8'},readFileSync('index.html')]
   return [401,{},'{}']
  }
  const original=current?await unpack(current):null
  if(original)writeFileSync(db,original)
  mkdirSync(folder)
  const cloud={vaultKey:createHmac('sha256',key).update('inventory').digest(),backups:[]}
  if(path==='/api/data'||path.startsWith('/backup/')){
   const {blobs}=await list({prefix:'fushar/backups/'})
   cloud.backups=blobs.map(b=>b.pathname.split('/').pop()).sort().reverse()
   if(path.startsWith('/backup/')){
    const name=path.split('/').pop()
    if(cloud.backups.includes(name))writeFileSync(folder+'/'+name,await unpack(await get('fushar/backups/'+name,{access,useCache:false})))
   }
  }
  const app=createApp(db,cloud)
  const input=Object.assign(Readable.from([JSON.stringify(body)]),{url:path,headers:req.headers,method:req.method})
  let code,headers,value
  const response={setHeader(k,v){this.extra[k]=v},extra:{},writeHead(c,h){code=c;headers={...h,...this.extra}},end(v){value=v}}
  try{await app.handle(input,response)}finally{app.finish()}
  const next=readFileSync(db)
  if((code<400||path==='/api/login')&&!next.equals(original||Buffer.alloc(0))){
   if(current&&!current.blob.etag)throw Error("Missing storage revision")
   await put(file,pack(next),{...options,...(current?{allowOverwrite:true,ifMatch:current.blob.etag.replace(/^W\//,'').replaceAll('"','')}:{allowOverwrite:false})})
   cloud.after?.()
  }
  if(code===200)for(const name of readdirSync(folder)){
   if(!cloud.backups.includes(name))await put('fushar/backups/'+name,pack(readFileSync(folder+'/'+name)),options)
  }
  return [code,headers,value]
 }finally{rmSync(dir,{recursive:true,force:true})}
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('X-Frame-Options','DENY')
 res.setHeader('X-Content-Type-Options','nosniff')
 const fail=(code,message)=>{res.statusCode=code;res.setHeader('Content-Type','application/json');res.end(JSON.stringify({message}))}
 const route=req.query?.route||new URL(req.url,'https://localhost').searchParams.get('route')
 if(typeof route!=='string'||!/^\/(?:admin|api\/[a-z]+|image\/[0-9a-f]{64}|backup\/\d+\.sqlite|storefront\.zip|index-download\.html)?$/.test(route))return fail(404,'غير موجود')
 if(req.method!=='GET'&&req.method!=='POST')return fail(405,'طلب غير صالح')
 if(req.method==='POST'&&(req.headers['x-fushar']!=='1'||(req.headers.origin&&req.headers.origin!=='https://'+req.headers.host)))return fail(403,'غير مسموح')
 if(key.length!==32||!process.env.BLOB_READ_WRITE_TOKEN)return fail(503,'التخزين غير متاح')
 let body=req.body||{}
 try{if(typeof body==='string'||Buffer.isBuffer(body))body=JSON.parse(String(body))}catch{return fail(400,'بيانات غير صالحة')}
 for(let i=0;i<4;i++){
  try{
   const [code,headers,value]=await run(route,req,body)
   res.statusCode=code
   for(const [k,v] of Object.entries(headers))res.setHeader(k,v)
   return res.end(value)
  }catch(e){
   if(e instanceof BlobPreconditionFailedError&&i<3){await new Promise(r=>setTimeout(r,60+Math.random()*200));continue}
   console.error('Storage operation failed',e.name,e.code,e.constructor.name,e.stack?.split('\n')[1]?.slice(0,160),e.constructor.name.startsWith('Blob')?e.message.slice(0,130):'')
   return fail(503,'تعذّر الاتصال بالتخزين، أعد المحاولة')
  }
 }
}
