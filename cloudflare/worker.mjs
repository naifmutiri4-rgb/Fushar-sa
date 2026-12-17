import {images} from './images.mjs'
const origin='https://fushar-sa.vercel.app'
export default {
 async fetch(request,env){
  const u=new URL(request.url)
  if(u.pathname.startsWith('/media/'))return images(request,env.PRODUCT_IMAGES)
  if(u.pathname.startsWith('/store/') && u.pathname!='/store/'){
    u.pathname='/assets/'+u.pathname.slice(7)
    return env.ASSETS.fetch(new Request(u,request))
  }
  if(!['GET','HEAD','POST'].includes(request.method))return new Response(null,{status:405})
  const headers=new Headers(request.headers)
  if(request.method==='POST'){
   if(headers.get('origin')!==u.origin || headers.get('x-fushar')!=='1')return new Response(null,{status:403})
   headers.set('origin',origin)
  }
  headers.delete('host')
  const target=new URL(origin)
  target.pathname=u.pathname
  target.search=u.search
  return fetch(target,{method:request.method,headers,body:request.body,redirect:'manual',cache:'no-store'})
 }
}
