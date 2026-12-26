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
 if(url.pathname==='/'||url.pathname==='/checkout'){
  let headers
  const write=res.writeHead.bind(res),end=res.end.bind(res)
  res.writeHead=(code,h)=>{headers=h;res.statusCode=code;return res}
  res.end=value=>{
   value=applyPolicy(url.pathname,headers,value,url.pathname==='/')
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
 page.on('pageerror',error=>errors.push(error.message))
 page.on('console',message=>{if(message.type()==='error')console.log(message.text().slice(0,250))})
 page.on('response',response=>{if(response.status()===404)console.log('404',new URL(response.url()).pathname)})
 for(const width of [360,390,768,1024,1440]){
  await page.setViewportSize({width,height:900})
  await page.goto(origin)
  await page.locator('#plans .plan').first().waitFor()
  assert.equal(await page.locator('#plans .plan').count(),5)
  assert.match(await page.locator('#plans').innerText(),/89/)
  const layout = await page.locator('#plans').evaluate(grid => {
   const featured = grid.querySelector('.plan.best')
   const bounds = element => element.getBoundingClientRect()
   return {
    featuredWidth: bounds(featured).width,
    gridWidth: bounds(grid).width,
    actionsWidth: bounds(featured.querySelector('.fc-acts')).width,
    buyButtons: [...grid.querySelectorAll('.fc-buy')].map(button => bounds(button).height)
   }
  })
  assert(layout.buyButtons.every(height => height >= 44), 'Buy buttons have a 44 px touch target')
  assert(layout.actionsWidth > 100, 'Featured actions stretch across their column')
  if(width <= 700)assert(Math.abs(layout.featuredWidth-layout.gridWidth)<1, 'The final plan fills the mobile row')
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
  if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/design-'+width+'.jpg',fullPage:true})
 }
 await page.locator('#plans [data-pkg="p15"]').first().click()
 await page.waitForURL('**/#product')
 await page.locator('#pvAdd').click()
 await page.waitForURL('**/checkout#cart')
 await page.locator('#co[open]').waitFor()
 await page.goto(origin+'/#cart')
 await page.locator('#co[open]').waitFor()
 await page.goto(origin)
 await page.locator('#plans .fc-fav').first().click()
 await page.reload()
 assert.equal(await page.locator('#plans .fc-fav').first().getAttribute('aria-pressed'),'true')
 await page.locator('#openSearch').click()
 await page.locator('#q').fill('Breaking Bad')
 await page.locator('#s-list [role=option]').first().click()
 await page.locator('#dlg-title[open]').waitFor()
 assert.match(await page.locator('#title-preview-name').textContent(),/Breaking Bad/i)
 await page.locator('#dlg-title [data-close]').click()
 await page.locator('#dlg-title').waitFor({state:'hidden'})
 await page.locator('#faqList summary').nth(0).click()
 await page.locator('#faqList summary').nth(1).click()
 assert.equal(await page.locator('#faqList details[open]').count(),1)
 await page.evaluate(()=>localStorage.removeItem('fashar-cart'))
 await page.goto(origin+'/#compare')
 await page.locator('#czR').fill('16')
 await page.locator('#czAdd').click()
 await page.waitForURL('**/checkout#cart')
 const combo=await page.evaluate(()=>JSON.parse(localStorage.getItem('fashar-cart')||'[]'))
 assert.equal(combo.length,2,'Both durations from comparison reach the same cart')
 assert.equal(combo.reduce((total,item)=>total+item.q,0),2)
 await page.goto(origin)
 await page.locator('.acts [data-open="account"]').click()
 await page.locator('#acSh[open]').waitFor()
 assert.deepEqual(errors,[])
 console.log('PASS original storefront, real prices, product, cart and account routing')
}finally{
 await browser.close();server.close();app.finish();rmSync(folder,{recursive:true,force:true})
}
