import {readBoundedBody} from './bounded-body.mjs'

// Provider adapter: asks an external supplier API for subscription logins.
// It is used only when the owner picks «API خارجي» as the delivery mode and both
// PROVIDER_API_URL and PROVIDER_API_KEY are set on the server. The key never
// leaves the server.
//
// Request  POST PROVIDER_API_URL
//   Authorization: Bearer PROVIDER_API_KEY
//   Idempotency-Key: fushar-order-<id>   (same order → same key, so a retry never buys twice)
//   {"reference":"fushar-order-<id>","items":[{"sku":"5-2","product":5,"duration":2,"months":12,"qty":1}]}
// Response 200
//   {"codes":[{"sku":"5-2","username":"...","password":"..."}]}   or   [{"sku":"5-2","code":"..."}]
// Map these two shapes here if your supplier's API differs; nothing else needs to change.

export const providerReady=()=>!!(process.env.PROVIDER_IDEMPOTENCY_VERIFIED==='1'&&process.env.PROVIDER_API_URL&&process.env.PROVIDER_API_KEY&&/^https:\/\//.test(process.env.PROVIDER_API_URL))

export async function fulfill(orderId,items,{timeout=8000}={}){
 if(!providerReady())throw Error('المزود غير مهيأ على الخادم')
 const reference='fushar-order-'+orderId
 const response=await fetch(process.env.PROVIDER_API_URL,{
  method:'POST',redirect:'error',signal:AbortSignal.timeout(timeout),
  headers:{'Content-Type':'application/json','Authorization':'Bearer '+process.env.PROVIDER_API_KEY,'Idempotency-Key':reference,'User-Agent':'fushar-provider'},
  body:JSON.stringify({reference,items})
 })
 if(!response.ok){
  const error=Error('رد المزود '+response.status)
  error.retryable=response.status===429||response.status>=500
  throw error
 }
 const bytes=await readBoundedBody(response,65536)
 if(bytes===null)throw Error('رد المزود يتجاوز الحد المسموح')
 const body=JSON.parse(new TextDecoder().decode(bytes))
 const codes=Array.isArray(body)?body:body?.codes
 if(!Array.isArray(codes))throw Error('رد المزود بدون رموز')
 if(codes.length!==items.reduce((sum,item)=>sum+item.qty,0))throw Error('عدد الرموز من المزود لا يطابق الطلب')
 const clean=codes.map(c=>{
  const sku=String(c?.sku||'')
  if(typeof c?.username==='string'&&typeof c?.password==='string'&&c.username.trim()&&c.password.trim()&&c.username.length<=120&&c.password.length<=120){
   const login={username:c.username.trim(),password:c.password.trim()}
   for(const field of ['server','pin','profile','extra_info']){
    if(typeof c[field]==='string'&&c[field].length<=200&&c[field].trim())login[field]=c[field].trim()
   }
   return {sku,login}
  }
  if(typeof c?.code==='string'&&c.code.trim()&&c.code.length<=300)return {sku,code:c.code.trim()}
  return null
 })
 if(clean.some(x=>!x))throw Error('رد المزود بصيغة غير معروفة')
 for(const item of items)if(clean.filter(c=>c.sku===item.sku).length!==item.qty)throw Error('عدد الرموز من المزود لا يطابق الطلب')
 return clean
}
