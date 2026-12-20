// Payment gateway webhook. A separate function so the signature is checked against the exact raw body.
import {readBoundedBody} from '../bounded-body.mjs'
import {execute} from './panel.mjs'
const security={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"}
export async function POST(request){
 const bytes=await readBoundedBody(request,20000)
 if(bytes===null)return new Response('{}',{status:413,headers:security})
 let raw
 try{raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes)}
 catch{return new Response('{}',{status:400,headers:security})}
 const headers=Object.fromEntries([...request.headers].map(([k,v])=>[k.toLowerCase(),v]))
 const [code,,value]=await execute('/api/payhook',headers,raw)
 return new Response(value,{status:code,headers:{...security,'Content-Type':'application/json'}})
}
export function GET(){return new Response('{}',{status:405,headers:security})}
