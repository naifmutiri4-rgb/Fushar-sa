// Build a read-only standalone showcase from the actual storefront, never the merchant DB.
import {readFileSync,writeFileSync,cpSync,mkdirSync} from 'node:fs'
import {designStore,themeMarkup} from '../storefront.mjs'
const target='dist/showcase'
mkdirSync(target,{recursive:true})
const templates=designStore({get:()=>null})
const {presets}=templates.options
const base=templates.read().live
const localize=s=>s.replaceAll(/(?<![a-z.])\/assets\//g,'./assets/').replace('assets:"/assets"','assets:"./assets"').replace('href="/manifest.json"','href="./manifest.json"').replaceAll('/admin/fonts.js','./fonts.js')
cpSync('dist/assets',target+'/assets',{recursive:true})
cpSync('manifest.json',target+'/manifest.json')
cpSync('admin/fonts.js',target+'/fonts.js')
for(const file of ['catalog','ui','cart','account','layout']){
 const name=target+'/assets/'+file+'.js'
 writeFileSync(name,localize(readFileSync(name,'utf8')))
}
const source=readFileSync('store/index.html','utf8')
for(const [id,preset] of Object.entries(presets)){
 const layout={...base,...preset,theme:id}
 const data={layout,prices:[[],[],[],[],[],[19,39,59,89,99]],today:'2026-01-01',weekly:0,tracking:{},products:{},reviews:[],shows:{},theme:null,contact:null,pairRate:0,bundles:{},appearance:null,availability:{},offers:{},benefits:[],testMode:true}
 const html=themeMarkup(source,layout).replace('/*PUBLIC*/',()=>JSON.stringify(data)).replace('/*SCHEMA*/','{}')
  .replace('<head>',`<head><meta name="robots" content="noindex"><meta http-equiv="Content-Security-Policy" content="default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'none'; form-action 'none'">`)
  .replace('<body ', '<body inert ')
 writeFileSync(target+'/'+id+'.html',localize(html))
}
cpSync('tools/showcase.html',target+'/index.html')
