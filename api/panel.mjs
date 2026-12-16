import {readFileSync} from 'node:fs'
import {createPrivateKey, createPublicKey,sign,verify,randomBytes} from 'node:crypto'

// Only the public verification key is deployed. The random access code is the Ed25519 seed.
const pub=Buffer.from('302a300506032b6570032100d9bcdaf821c349a70984ada6d533865796b20b018a39119114a8da53ceab8eba','hex')
const verifier=createPublicKey({key:pub,format:'der',type:'spki'})
function valid(token=''){
 const [exp,id,sig]=token.split('.')
 return /^\d{13}$/.test(exp)&&Number(exp)>Date.now()&&!!sig&&verify(null,Buffer.from(exp+'.'+id),verifier,Buffer.from(sig,'base64url'))
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('X-Frame-Options','DENY')
 res.setHeader('X-Content-Type-Options','nosniff')
 const send=(code,obj)=>{res.statusCode=code;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(obj))}
 const cookie=(value,age)=>res.setHeader('Set-Cookie','__Host-panel='+value+'; Secure; HttpOnly; Path=/; SameSite=Strict; Max-Age='+age)
 const logged=valid(req.headers.cookie?.match(/(?:^|; *)__Host-panel=([^;]+)/)?.[1])
 const op=req.query?.op||new URL(req.url,'https://localhost').searchParams.get('op')
 if(req.method==='POST'){
  if(req.headers['x-fushar']!=='1'||req.headers.origin!=='https://'+req.headers.host)return send(403,{})
  if(op==='logout'){cookie('',0);return send(200,{})}
  if(op!=='login')return send(403,{})
  let body=req.body
  try{if(typeof body==='string'||Buffer.isBuffer(body))body=JSON.parse(String(body))}catch{return send(400,{})}
  if(body?.name!=='owner'||!/^([a-f0-9]{32})$/.test(body.password))return send(401,{})
  const key=createPrivateKey({format:'der',type:'pkcs8',key:Buffer.from('302e020100300506032b657004220420'+body.password+'00000000000000000000000000000000','hex')})
  if(!createPublicKey(key).export({format:'der',type:'spki'}).equals(pub))return send(401,{})
  const msg=(Date.now()+28800000)+'.'+randomBytes(12).toString('hex')
  cookie(msg+'.'+sign(null,Buffer.from(msg),key).toString('base64url'),28800)
  return send(200,{})
 }
 if(op==='data')return logged?send(200,JSON.parse(readFileSync('admin/sample.json','utf8'))):send(401,{})
 const html=readFileSync(logged?'admin/index.html':'admin/login.html','utf8')
 res.setHeader('Content-Type','text/html; charset=utf-8')
 res.end(html.replaceAll("fetch('/api/","fetch('/api/panel?op=").replace("headers:{'X-Fushar':'1'}","headers:{'X-Fushar':'1','Content-Type':'application/json'}").replace('src="fonts.js"','src="/assets/fonts.js"').replace('<label>رمز التحقق','<label hidden>رمز التحقق').replace('<main>','<main><div style="padding:12px;background:#39291e;color:#ffe1af;border-radius:12px;margin-bottom:12px">معاينة للقراءة فقط · البيانات تجريبية والحفظ غير متاح</div>').replace('<form>','<form><small>معاينة الإدارة · للقراءة فقط</small>'))
}
