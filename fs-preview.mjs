// A disposable, browser-scoped design sandbox. Never uses the production Blob.
import {randomBytes} from 'node:crypto'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {Readable} from 'node:stream'
import {createApp} from './engine.mjs'
import {applyPolicy} from './page-policy.mjs'

export const isFSPreview=env=>env.VERCEL_ENV==='preview'&&env.VERCEL_GIT_COMMIT_REF==='fs/design-system-preview'
const sessions=new Map()
const TTL=60*60*1000
const MAX=24
const demoName='preview'
const demoPassword='FS-Demo-2026!'
const banner='<div dir="rtl" style="position:relative;z-index:1;padding:11px 16px;text-align:center;background:#fff0b3;color:#342600;font:700 14px/1.6 system-ui">معاينة تجريبية مستقلة · بيانات وهمية فقط · لا دفع ولا طلبات حقيقية. <a style="color:#342600;text-decoration:underline" href="/admin">الأدمن</a> · <a style="color:#342600;text-decoration:underline" href="/">المتجر</a></div>'
function dispose(id,s){if(s.busy)return;rmSync(s.dir,{recursive:true,force:true});sessions.delete(id)}
function session(cookie,create){
 const now=Date.now()
 for(const [id,s] of sessions)if(s.until<now)dispose(id,s)
 const existing=cookie.match(/(?:^|;\s*)__Host-fs-preview=([a-f0-9]{48})(?:;|$)/)?.[1]
 if(existing&&sessions.has(existing)){const s=sessions.get(existing);s.until=now+TTL;return {s,id:existing}}
 if(!create)return {}
 if(sessions.size>=MAX){const oldest=[...sessions].find(([,s])=>!s.busy);if(oldest)dispose(...oldest)}
 if(sessions.size>=MAX)return {}
 const id=randomBytes(24).toString('hex'),dir=mkdtempSync(join(tmpdir(),'fs-preview-'))
 const s={dir,db:join(dir,'demo.sqlite'),key:randomBytes(32),until:now+TTL,busy:false,tail:Promise.resolve()}
 sessions.set(id,s)
 return {s,id,fresh:true}
}
function json(code,message){return [code,{'Content-Type':'application/json; charset=utf-8'},JSON.stringify({message})]}
export async function runFSPreview(path,req,body){
 const method=req.method==='HEAD'?'GET':req.method
 const get=method==='GET'&&['/','/admin','/api/data','/api/config','/api/me'].includes(path)
 const post=method==='POST'&&(['/api/login','/api/logout'].includes(path)||(path==='/api/record'&&body?.kind==='fsDesign'))
 if(!get&&!post)return json(403,'هذه نسخة معاينة للتصميم فقط، العمليات التجارية معطّلة.')
 const {s,id,fresh}=session(req.headers.cookie||'',method==='GET'&&['/','/admin'].includes(path))
 if(!s)return json(401,'انتهت المعاينة، افتح صفحة الأدمن مجدداً.')
 const task=s.tail.then(async()=>{
  s.busy=true
  try{
   const cloud={demo:true,previewBootstrap:{name:demoName,password:demoPassword},vaultKey:s.key,memo:new Map(),backups:[],deferAutomation:true,checkpoint:async()=>{}}
   const app=createApp(s.db,cloud)
   const input=Object.assign(Readable.from([JSON.stringify(body||{})]),{url:path,headers:req.headers,method})
   let code,headers,value
   const response={extra:{},setHeader(k,v){this.extra[k]=v},writeHead(c,h){code=c;headers={...h,...this.extra}},end(v){value=v}}
   try{await app.handle(input,response)}finally{app.finish()}
   if(fresh){
    const set=headers['Set-Cookie']
    headers['Set-Cookie']=[...(set?(Array.isArray(set)?set:[set]):[]),'__Host-fs-preview='+id+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=3600']
   }
   if(headers['Content-Type']?.startsWith('text/html')&&code===200){
    const loginHint=path==='/admin'&&!req.headers.cookie?.includes('fushar=')?'<div dir="rtl" style="padding:12px;text-align:center;background:#fff0b3;color:#342600;font:700 14px system-ui">اسم المستخدم التجريبي: preview · كلمة المرور: FS-Demo-2026!</div>':''
    value=String(value).replace(/<body\b[^>]*>/i,m=>m+banner+loginHint)
    value=applyPolicy(path,headers,value,false)
   }
   if(headers['Content-Type']==='application/json')headers['Content-Type']='application/json; charset=utf-8'
   headers['Cache-Control']='private, no-store'
   headers['X-Robots-Tag']='noindex, nofollow, noarchive'
   return [code,headers,value]
  }finally{s.busy=false;s.until=Date.now()+TTL}
 })
 s.tail=task.catch(()=>{})
 return task
}
