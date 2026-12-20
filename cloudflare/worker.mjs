import {images} from './images.mjs'
const origin='https://fushar-sa.vercel.app'
export default {
 async fetch(request,env){
  const u=new URL(request.url)
  if(u.protocol!=='https:'){
   u.protocol='https:'
   return Response.redirect(u.href,308)
  }
  if(u.pathname==='/api/panel'||u.pathname.startsWith('/api/panel/'))return new Response(null,{status:404})
  if(u.pathname.startsWith('/media/'))return images(request,env.PRODUCT_IMAGES)
  if(u.pathname.startsWith('/store/') && u.pathname!='/store/'){
    u.pathname='/assets/'+u.pathname.slice(7)
    return env.ASSETS.fetch(new Request(u,request))
  }
  if(!['GET','HEAD','POST'].includes(request.method))return new Response(null,{status:405})
  const headers=new Headers(request.headers)
  if(request.method==='POST'&&u.pathname!=='/api/payhook'){
   if(headers.get('origin')!==u.origin || headers.get('x-fushar')!=='1')return new Response(null,{status:403})
   const limit=u.pathname==='/api/login'?env.LOGIN_LIMIT:u.pathname==='/api/order'?env.ORDER_LIMIT:null
   if(limit){
    const key=request.headers.get('CF-Connecting-IP')
    if(key&&!(await limit.limit({key})).success)return Response.json({message:'محاولات كثيرة، حاول بعد دقيقة'},{status:429,headers:{'Retry-After':'60','Cache-Control':'no-store'}})
   }
   headers.set('origin',origin)
  }
  headers.delete('host')
  const target=new URL(origin)
  target.pathname=u.pathname
  target.search=u.search
  return fetch(target,{method:request.method,headers,body:request.body,redirect:'manual',cache:'no-store'})
 }
}
