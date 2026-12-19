// Payment gateway webhook. A separate function so the signature is checked against the exact raw body.
import {execute} from './panel.mjs'
const security={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"}
export async function POST(request){
 const raw=await request.text()
 if(raw.length>20000)return new Response('{}',{status:413,headers:security})
 const headers=Object.fromEntries([...request.headers].map(([k,v])=>[k.toLowerCase(),v]))
 const [code,,value]=await execute('/api/payhook',headers,raw)
 return new Response(value,{status:code,headers:{...security,'Content-Type':'application/json'}})
}
export function GET(){return new Response('{}',{status:405,headers:security})}
