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
 if(/^\/assets\/(store\.css|(catalog|ui|account|cart|layout)\.js)$/.test(url.pathname)){
  res.setHeader('Content-Type',url.pathname.endsWith('.js')?'text/javascript':'text/css')
  return res.end(readFileSync('dist'+url.pathname))
 }
 if(url.pathname==='/'){
  let headers
  const write=res.writeHead.bind(res),end=res.end.bind(res)
  res.writeHead=(code,h)=>{headers=h;res.statusCode=code;return res}
  res.end=value=>{
   value=applyPolicy('/',headers,value,true)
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
 const page=await browser.newPage({reducedMotion:"reduce"})
 await page.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort())
 const result=await (async page=>{
page.setDefaultTimeout(7500)
const errors=[],report=[]
page.on('pageerror',e=>errors.push(e.message))
for(const width of [390,1440]){
 await page.setViewportSize({width,height:width===390?844:900})
 await page.goto(origin)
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
 await page.goto(origin)
 assert.equal(await page.locator('#ftvPk .fs-product-card').count(),5)
 const graph=JSON.parse(await page.innerText('[type="application/ld+json"]'))['@graph']
 assert.equal(graph.filter(x=>x['@type']==='Product').length,5)
 assert(graph.find(x=>x['@type']==='FAQPage').mainEntity.length>=6)
 await page.click('#searchBtn')
 await page.fill('#srInput','breaking')
 await page.locator('#searchSh').getByText('Breaking Bad',{exact:true}).first().waitFor({state:'visible'})
 await page.keyboard.press('Escape')
 if(await page.locator('#searchSh[open]').count())await page.click('#srClose')
 await page.waitForSelector('#searchSh',{state:'hidden'})
 await page.locator('#ftvPk .fs-product-card__image').first().click()
 await page.waitForSelector('#ftvSh[open]')
 await page.keyboard.press('Escape')
 await page.waitForSelector('#ftvSh',{state:'hidden'})
 assert.deepEqual(result.errors,[])
 console.log('PASS: CSP, schema, search, product details, guest gift and checkout',result.report)
 for(const width of [360,390,430,768,1024,1440,1920]){
  await page.setViewportSize({width,height:width<500?844:900})
  await page.goto(origin)
  await page.evaluate(()=>document.fonts.ready)
  assert.equal(await page.locator('#main > [data-section]').count(),10)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,'overflow '+width)
  await page.screenshot({path:'dist/screens/store-'+width+'.png'})
 }
 const login=await page.request.post(origin+'/api/login',{headers:{'X-Fushar':'1'},data:{name:'owner',password:process.env.ADMIN_PASSWORD}})
 assert.equal(login.status(),200)
 await page.goto(origin+'/admin/')
 await page.waitForFunction(()=>typeof editLayout==='function')
 await page.evaluate(()=>editLayout())
 await page.waitForSelector('#fsRows .fs-edit-row')
 await page.setViewportSize({width:390,height:844})
 await page.screenshot({path:'dist/screens/theme-editor.png'})
 const design=async()=> (await page.request.get(origin+'/api/design')).json()
 const update=async(action,revision,layout)=>{
  const res=await page.request.post(origin+'/api/design',{headers:{'X-Fushar':'1'},data:{action,revision,layout}})
  assert.equal(res.status(),200)
  return res.json()
 }
 await page.setViewportSize({width:1440,height:900})
 await page.frameLocator('.studio-stage iframe').locator('#ftvPk').waitFor({state:'attached'})
 await page.waitForTimeout(700)
 await page.screenshot({path:'dist/screens/studio-desktop.png'})
 const catalog=page.locator('.studio-catalog select')
 await catalog.selectOption('announcement')
 await page.getByRole('button',{name:'إضافة عنصر'}).click()
 const active=page.locator('#fsRows details[open]')
 await active.locator('input').first().fill('جرّب اشتراك فشار')
 await page.getByRole('button',{name:'تكرار',exact:true}).click()
 assert.equal(await page.locator('#fsRows details').count(),2)
 await page.getByRole('button',{name:'تراجع',exact:true}).click()
 assert.equal(await page.locator('#fsRows details').count(),1)
 await page.getByRole('button',{name:'إعادة',exact:true}).click()
 assert.equal(await page.locator('#fsRows details').count(),2)
 await page.locator('#fsRows summary').first().click()
 await page.getByRole('button',{name:'حذف العنصر'}).click()
 await page.waitForFunction(()=>document.querySelector('#editor [role=status]')?.textContent.includes('حُفظت'))
 await page.frameLocator('.studio-stage iframe').getByText('جرّب اشتراك فشار',{exact:true}).waitFor({state:'attached'})
 await page.locator('.studio-tools select').selectOption({index:1})
 await page.waitForTimeout(400)
 await page.screenshot({path:'dist/screens/studio-block.png'})
 const edited=await design()
 assert.equal(edited.draft.blocks.length,1)
 assert.equal(edited.live.blocks.length,0)
 await update('discard',edited.revision)
 await page.reload()
 await page.evaluate(()=>editLayout())
 await page.waitForSelector('#fsRows .fs-edit-row')
 const initial=await design()
 for(const theme of ['mashhad','waraq','mudarraj']){
  await page.locator('[data-theme="'+theme+'"]').click()
  await page.getByRole('button',{name:'حفظ مسودة',exact:true}).click()
  await page.waitForFunction(()=>document.querySelector('#editor [role=status]')?.textContent.includes('غير منشورة'))
  const draft=await design()
  assert.equal(draft.draft.theme,theme)
  await page.goto(origin+'/api/designpreview')
  assert.equal(await page.locator('html').getAttribute('data-fs-theme'),theme)
  await page.goto(origin)
  assert.equal(await page.locator('html').getAttribute('data-fs-theme'),'classic')
  const published=await update('publish',draft.revision)
  for(const width of [360,390,430,768,1024,1440,1920]){
   await page.setViewportSize({width,height:width<500?844:900})
   await page.goto(origin)
   await page.waitForSelector('#ftvPk .fs-product-card')
   await page.evaluate(()=>document.fonts.ready)
   assert.equal(await page.locator('html').getAttribute('data-fs-theme'),theme)
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
   await page.waitForTimeout(180)
   if([390,1440].includes(width))await page.screenshot({path:'dist/screens/'+theme+'-'+width+'.jpg'})
   await page.locator('#ftvPk').evaluate(el=>window.scrollTo({top:el.getBoundingClientRect().top+scrollY-100,behavior:'instant'}))
   await page.waitForTimeout(350)
   if([390,1440].includes(width))await page.screenshot({path:'dist/screens/'+theme+'-cards-'+width+'.jpg'})
   await page.locator('#ftvPk .fs-product-card__image').first().click()
   await page.waitForSelector('#ftvSh[open]')
   if(width===390)await page.screenshot({path:"dist/screens/"+theme+"-detail.png"})
   await page.keyboard.press('Escape')
   if(width===390){
    await page.locator('#ftvPk [data-buy]').first().click()
    await page.click('#tbCart')
    await page.waitForSelector('#co[open]')
    await page.click('#co [data-close]')
    await page.evaluate(()=>localStorage.clear())
   }
  }
  await update('restore',published.revision)
  await page.goto(origin+'/admin/')
  await page.evaluate(()=>editLayout())
  await page.waitForSelector('#fsRows .fs-edit-row')
 }
 assert.deepEqual((await design()).live,initial.live)
 console.log('PASS: themes, editor, publish, responsive products and rollback')
 await page.locator('#fsRows .fs-edit-row').first().getByRole('button',{name:/خفض/}).click()
 await page.locator('#fsControls input[type=file]:not([data-library])').first().setInputFiles('assets/icon512.png')
 await page.waitForSelector('#fsControls img')
 await page.locator('select[data-media=mobile]').selectOption({index:1})
 await page.locator('#fsControls input[maxlength="160"]').fill('تجربة البنر')
 await page.getByRole('button',{name:'حفظ مسودة',exact:true}).click()
 await page.waitForFunction(()=>document.querySelector('#editor [role=status]')?.textContent.includes('غير منشورة'))
 await page.screenshot({path:'dist/screens/layout.png'})
 await page.goto(origin+'/api/designpreview')
 await page.waitForSelector('.fs-banner img',{timeout:5000})
 assert.equal(await page.locator('#main > [data-section]').first().getAttribute('data-section'),'features')
 await page.goto(origin)
 assert.equal(await page.locator('#main > [data-section]').first().getAttribute('data-section'),'poem')
 assert.deepEqual(result.errors,[])
 const full=await design()
 const payload=structuredClone(full.live)
 const sample=full.draft.desktop
 const {types,mediaCount}=full.options
 assert.equal(Object.keys(types).length,40)
 for(const batch of [Object.keys(types).slice(0,20),Object.keys(types).slice(20)]){
  const items=batch.map((type,i)=>({type,id:'block-'+i,title:types[type],body:'نص تجريبي',url:'#shop',device:'all',images:Array(mediaCount[type]||0).fill(sample),end:'2035-01-01T18:00'}))
  const current=await design()
  await update('save',current.revision,{...payload,order:[...items.map(b=>b.id),...payload.order],blocks:items})
  await page.goto(origin+'/api/designpreview')
  assert.equal(await page.locator('.fs-piece').count(),20)
  for(const width of [360,390,768,1440]){
   await page.setViewportSize({width,height:900})
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
  }
 }
 assert.deepEqual(result.errors,[])
 console.log('PASS: 40 additional block types on the draft preview')
 const pages=[{slug:'summer',title:'باقات الصيف',text:'اختر المدة المناسبة لك',image:'',menu:'both',kind:'category',plans:[0,1,2]}]
 const current=await design()
 const pageDraft=await update('save',current.revision,{...payload,pages})
 const publicPage=await update('publish',pageDraft.revision)
 await page.setViewportSize({width:390,height:844})
 await page.goto(origin+'/#landing-summer')
 await page.waitForSelector('.fs-landing[open]')
 assert.equal(await page.locator('.fs-landing div button').count(),3)
 await page.waitForTimeout(450)
 assert(await page.locator('.fs-landing div img').first().evaluate(img=>img.naturalWidth>0&&Math.abs(img.offsetWidth-img.offsetHeight)<2))
 await page.screenshot({path:'dist/screens/landing.png'})
 await page.locator('.fs-landing div button').first().click()
 await page.waitForSelector('#ftvSh[open]')
 await update('restore',publicPage.revision)
 assert.deepEqual(result.errors,[])
 console.log('PASS: direct landing page, category cards and native product details')
 console.log('PASS: seven widths, owner editor, saved preview isolated from live')
}finally{
 await browser.close();server.close();app.finish();rmSync(folder,{recursive:true,force:true})
}
