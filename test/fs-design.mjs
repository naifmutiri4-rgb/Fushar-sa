import assert from 'node:assert/strict'
import {initialDesign,changeDesign,validateTheme,themeCSS,presets} from '../fs-design.mjs'
const initial=initialDesign()
const draft=changeDesign(initial,{action:'draft',revision:0,theme:presets.cinema})
assert.equal(draft.active,null)
assert.equal(draft.revision,1)
const published=changeDesign(draft,{action:'publish',revision:1})
assert.equal(published.active.name,presets.cinema.name)
const next=changeDesign(published,{action:'draft',revision:2,theme:presets.gold})
const published2=changeDesign(next,{action:'publish',revision:3})
assert.equal(published2.active.name,presets.gold.name)
assert.deepEqual(changeDesign(published2,{action:'rollback',revision:4}).active,presets.cinema)
assert.equal(changeDesign(published2,{action:'default',revision:4}).active,null)
assert.throws(()=>changeDesign(published2,{action:'publish',revision:0}))
assert.throws(()=>changeDesign(initial,{action:'publish',revision:0}))
assert.throws(()=>validateTheme({...presets.gold,selector:'.fs-checkout'}))
assert.throws(()=>validateTheme({...presets.gold,heroAccent:'#ffffff;} body{display:none'}))
assert.throws(()=>validateTheme({...presets.gold,cardShadow:'url(https://bad.invalid)'}))
assert.throws(()=>validateTheme({...presets.gold,name:'<script>'}))
assert.equal(themeCSS(null),'')
const css=themeCSS(presets.cinema)
assert.match(css,/#top\.fs-hero/)
assert.doesNotMatch(css,/checkout|cart|payment|account|subscription|body|:root|!important|url\(/)
console.log('FS design tests passed')

import {createApp} from '../engine.mjs'
import {randomBytes} from 'node:crypto'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {Readable} from 'node:stream'
const password='FS-fixture-password-27!'
Object.assign(process.env,{ADMIN_PASSWORD:password,ADMIN_SETUP_LOGIN:'',ADMIN_PASSWORD_HASH:'',TELEGRAM_BOT_TOKEN:''})
const dir=mkdtempSync(join(tmpdir(),'fs-design-'))
try{
 const app=createApp(join(dir,'store.sqlite'),{vaultKey:randomBytes(32),memo:new Map(),backups:[],checkpoint:async()=>{}})
 async function req(path,body={},cookie='',method='POST'){
  const input=Object.assign(Readable.from([JSON.stringify(body)]),{url:path,method,headers:{'x-fushar':'1',cookie}})
  const r={}
  await app.handle(input,{setHeader(k,v){if(k==='Set-Cookie')r.cookie=v.split(';')[0]},writeHead(status){r.status=status},end(v){r.body=String(v)}})
  return r
 }
 const command=(action,revision,theme)=>({kind:'fsDesign',action,revision,...(theme?{theme}:{})})
 assert.equal((await req('/api/record',command('draft',0,presets.gold))).status,401)
 const owner=await req('/api/login',{name:'owner',password})
 assert.equal(owner.status,200)
 const cookie=owner.cookie
 assert.equal((await req('/api/record',command('draft',0,presets.gold),cookie)).status,200)
 assert.doesNotMatch((await req('/',{},'','GET')).body,/id="fs-design-style"/)
 assert.equal((await req('/api/record',command('publish',1),cookie)).status,200)
 const page=await req('/',{},'','GET')
 assert.equal(page.status,200)
 assert.match(page.body,/id="fs-design-style"/)
 assert.match(page.body,/#F2C46D/)
 const state=JSON.parse((await req('/api/data',{},cookie,'GET')).body).fsDesign
 assert.equal(state.active.name,'ذهبي')
 assert.equal((await req('/api/record',command('draft',1,presets.cinema),cookie)).status,400)
 assert.equal((await req('/api/record',command('draft',2,{...presets.gold,css:'body{}'}),cookie)).status,400)
 assert.equal((await req('/api/record',{kind:'appearance',key:'main',values:{color:'#111111'}},cookie)).status,400)
 assert.equal((await req('/api/staff',{name:'catalogtest',password:'Staff-fixture-27!',role:'catalog'},cookie)).status,200)
 const staff=await req('/api/login',{name:'catalogtest',password:'Staff-fixture-27!'})
 assert.equal(staff.status,200)
 assert.equal((await req('/api/record',command('default',2),staff.cookie)).status,403)
 assert.equal((await req('/api/record',command('rollback',2),cookie)).status,200)
 assert.doesNotMatch((await req('/',{},'','GET')).body,/id="fs-design-style"/)
 console.log('PASS: owner authorization, draft isolation, publication, conflict rejection, legacy guard, rollback')
}finally{rmSync(dir,{recursive:true,force:true})}
