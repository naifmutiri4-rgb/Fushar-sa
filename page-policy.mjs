import {createHash,randomBytes} from 'node:crypto'
export function applyPolicy(route,headers,value,anonymousStore){
    const nonce=randomBytes(18).toString('base64')
    const publicPage=anonymousStore&&!Object.keys(headers).some(k=>k.toLowerCase()==='set-cookie')
    const hashes=publicPage?[...new Set([...String(value).matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([,source])=>"'sha256-"+createHash('sha256').update(source.replace(/\r\n?/g,'\n')).digest('base64')+"'"))]:[]
    if(publicPage){
     headers['Cache-Control']='public, max-age=0, must-revalidate'
     headers['Vercel-CDN-Cache-Control']='public, s-maxage=60, stale-while-revalidate=300'
    }else value=String(value).replace(/<script(?=[ >])/g,'<script nonce="'+nonce+'"')
    headers['Content-Security-Policy']="default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'; script-src 'self' "+(publicPage?hashes.join(' '):"'nonce-"+nonce+"'")+" https://www.googletagmanager.com https://analytics.tiktok.com https://sc-static.net https://connect.facebook.net; script-src-attr "+(route==='/'?"'none'":"'unsafe-inline'")+"; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' https: data: blob:; media-src 'self' blob: data:; connect-src 'self' blob: data: https://www.google-analytics.com https://region1.google-analytics.com https://analytics.google.com https://www.googletagmanager.com https://analytics.tiktok.com https://analytics-ipv6.tiktokw.us https://tr.snapchat.com https://tr-shadow.snapchat.com https://www.facebook.com https://connect.facebook.net; upgrade-insecure-requests"
    if(route==='/api/designpreview'){
     headers['X-Frame-Options']='SAMEORIGIN'
     headers['Content-Security-Policy']=headers['Content-Security-Policy'].replace("frame-ancestors 'none'","frame-ancestors 'self'")
    }
    return value
}
