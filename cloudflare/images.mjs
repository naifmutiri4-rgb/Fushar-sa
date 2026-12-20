import {readBoundedBody} from '../bounded-body.mjs'
export async function images(request,bucket){
 const path=new URL(request.url).pathname
 if(path==='/media/status') {
  try{await bucket.head('health');return Response.json({r2:true},{headers:{'Cache-Control':'no-store'}})}
  catch{return Response.json({r2:false},{status:503})}
 }
 const id=path.match(/^\/media\/([a-f0-9]{64})\.jpg$/)?.[1]
 if(!id)return new Response(null,{status:404})
 const name='products/'+id+'.jpg'
 if(request.method==='PUT'){
  if(request.headers.get('content-type')!=='image/jpeg')return new Response(null,{status:415})
  const proof=request.headers.get('x-image-proof')
  if(!proof||!/^\d{13}\.[a-f0-9]{64}$/.test(proof))return new Response(null,{status:403})
  const check=await fetch('https://fushar-sa.vercel.app/api/panel?route=/api/verifyupload',{
   method:'POST',redirect:'manual',headers:{'Content-Type':'application/json','X-Fushar':'1'},body:JSON.stringify({id,proof})})
  if(check.status!==204)return new Response(null,{status:403})
  const bytes=await readBoundedBody(request,1299999)
  if(bytes===null)return new Response(null,{status:413})
  if(bytes.length<5||bytes[0]!==255||bytes[1]!==216||bytes[2]!==255
     ||bytes.at(-2)!==255||bytes.at(-1)!==217)return new Response(null,{status:400})
  await bucket.put(name,bytes,{sha256:id,httpMetadata:{contentType:'image/jpeg'}})
  return new Response(null,{status:201,headers:{'X-Image-Id':id}})
 }
 if(!['HEAD','GET'].includes(request.method))return new Response(null,{status:405})
 const obj=request.method==='HEAD'?await bucket.head(name):await bucket.get(name)
 if(!obj)return new Response(null,{status:404})
 return new Response(obj.body||null,{headers:{'Content-Type':'image/jpeg','X-Content-Type-Options':'nosniff','Cache-Control':'public,max-age=31536000,immutable','ETag':obj.httpEtag}})
}
