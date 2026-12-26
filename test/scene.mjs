import {createApp} from '../engine.mjs'
import {applyPolicy} from '../page-policy.mjs'
import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {randomUUID} from 'node:crypto'
import {mkdtempSync,readFileSync,rmSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
process.env.ADMIN_PASSWORD=randomUUID()+'!123a'
const folder=mkdtempSync(tmpdir()+'/web-'),file=folder+'/test.sqlite'
const app=createApp(file),db=new DatabaseSync(file)
db.prepare("UPDATE settings SET prices=?").run(JSON.stringify([[],[],[],[],[],[19,39,59,89,99]]))
db.close()
const server=createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost')
 if(/^\/assets\/(store\.css|(catalog|ui|account|cart)\.js)$/.test(url.pathname)){
  res.setHeader('Content-Type',url.pathname.endsWith('.js')?'text/javascript':'text/css')
  return res.end(readFileSync('dist'+url.pathname))
 }
 if(url.pathname==='/checkout'){
  let headers
  const write=res.writeHead.bind(res),end=res.end.bind(res)
  res.writeHead=(code,h)=>{headers=h;res.statusCode=code;return res}
  res.end=value=>{
   value=applyPolicy('/checkout',headers,value,false)
   res.writeHead=write
   write(res.statusCode,headers);return end(value)
  }
 }
 return app.handle(req,res)
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const origin='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
try{
 const page=await browser.newPage({reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort())
 for(const width of [390,768,1440]){
  await page.setViewportSize({width,height:width===390?844:900})
  await page.goto(origin+'/checkout')
  await page.evaluate(()=>document.fonts.ready)
  const snap=async(id,sel)=>{
   const e=page.locator(sel).first()
   await e.evaluate(node=>window.scrollBy({top:node.getBoundingClientRect().top-72,behavior:'instant'}))
   await page.waitForTimeout(320)
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
   if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/'+id+width+'.jpg',quality:88})
  }
  assert.equal(await page.locator('.fs-view-price strong').getAttribute('data-sar'),'99')
  assert.equal(await page.locator('.fs-view-hp-plan b').getAttribute('data-sar'),'99')
  assert.equal(await page.locator('#ftvPk .ftv-card').count(),5)
  await snap('home','#top')
  if(width===1440){
   await page.locator('.fs-view-price').click({timeout:4000})
   await page.waitForSelector('#ftvSh[open]',{timeout:3000})
   await page.keyboard.press('Escape')
  }
  await snap('poem','.fs-view-trust')
  await snap('plans','#ftvPk')
  await snap('final','.fs-view-pc-end')
  const broken=await page.evaluate(()=>Array.from(document.querySelectorAll('.fs-scene img,#ftvPk img')).filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src))
  assert.deepEqual(broken,[])
  assert.deepEqual(errors,[])
  console.log('PASS',width)
 }
}finally{
 await browser.close();server.close();app.finish();rmSync(folder,{recursive:true,force:true})
}
