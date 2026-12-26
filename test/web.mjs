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
 mkdirSync('dist/screens',{recursive:true})
 const page=await browser.newPage()
 await page.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort())
 const result=await (async page=>{
page.setDefaultTimeout(7500)
const errors=[],report=[]
page.on('pageerror',e=>errors.push(e.message))
for(const width of [390,1440]){
 await page.setViewportSize({width,height:width===390?844:900})
 await page.goto(origin+'/checkout')
 await page.evaluate(()=>{localStorage.clear();sessionStorage.clear()})
 await page.reload()
 const snap=async name=>{
 await page.waitForTimeout(400)
 report.push([name,width,await page.evaluate(()=>Math.max(...[document.documentElement,...document.querySelectorAll("dialog[open]")].map(x=>x.scrollWidth-x.clientWidth)))])
 await page.screenshot({path:"dist/screens/"+name+width+".png"})
 }
 await page.waitForTimeout(1000)
 await snap('home')
 await page.click(width===390?'#tbAcc':'#accBtn')
 await snap('menu')
 await page.click('[data-view=login]')
 await snap('signin')
 await page.click('#acSh [data-back]')
 await page.click('#acSh [data-close]')
 await page.locator('#ftvPk [data-buy]').first().click()
 await page.click(width===390?'#tbCart':'#cartBtn')
 await snap('cart')
 await page.click('[data-next]')
 await page.click('[data-guest]')
 await page.fill('#gcTel','0500000000')
 await page.click('#gcGift')
 await page.fill('#giftTel','0555555555')
 await snap('gift')
 await page.click('[data-next]')
 await snap('pay')
 await page.click('[data-next]')
 await page.waitForSelector('[data-receipt] select')
 await page.selectOption('[data-receipt] select','2')
 await page.getByRole('button',{name:'تغيير طريقة الدفع',exact:true}).click()
 await page.waitForSelector('[data-receipt] [role=status]:not(:empty)')
 assert.match(await page.innerText('[data-receipt]'),/حفظنا/)
 await snap('done')
 await page.click('#co [data-close]')
}
return {errors,report}
})(page)
 assert.deepEqual(result.errors,[])
 assert(result.report.every(([, ,x])=>x===0))
 await page.goto(origin+'/checkout')
 assert.equal(await page.locator('#ftvPk .ftv-card').count(),5)
 const graph=JSON.parse(await page.innerText('[type="application/ld+json"]'))['@graph']
 assert.equal(graph.filter(x=>x['@type']==='Product').length,5)
 assert(graph.find(x=>x['@type']==='FAQPage').mainEntity.length>=6)
 await page.click('#compare')
 await page.waitForSelector('#peek[open]')
 await page.goBack()
 await page.waitForSelector('#peek',{state:'hidden'})
 await page.fill('#librarySearch','breaking')
 await page.click('#found button')
 await page.waitForSelector('#peek img')
 assert.match(await page.innerText('#peek'),/Breaking Bad/)
 assert.deepEqual(result.errors,[])
 console.log('PASS: CSP, schema, library, comparison, guest gift and checkout',result.report)
}finally{
 await browser.close();server.close();app.finish();rmSync(folder,{recursive:true,force:true})
}
