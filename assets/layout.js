;(()=>{
 const config=publicData.layout
 if(!config)return
 const root=document.getElementById('main')
 function make(parent,tag,label){
  const node=document.createElement(tag)
  if(label!=null)node.textContent=label
  parent.append(node)
  return node
 }
 function mount(b){
  const box=make(root,'section')
  box.dataset.section=b.id
  box.dataset.device=b.device
  box.className='fs-piece fs-'+b.type+'-piece'
  const title=make(box,b.type==='quote'?'blockquote':'h2',b.title)
  const row=()=>make(box,'div')
  const link=(parent,text,href=b.url)=>{
   const a=make(parent,'a',text)
   a.href=href
   return a
  }
  const picture=(parent,url,alt)=>{
   const img=make(parent,'img')
   img.alt=alt;img.loading='lazy';img.decoding='async';img.src=url
  }
  if(b.type==='faq'){
   const details=make(box,'details')
   title.remove()
   make(details,'summary',b.title)
   make(details,'p',b.body)
   return
  }
  if(b.body&&!['trust','steps'].includes(b.type))make(box,'p',b.body)
  const action=(label,fn)=>{
   const button=make(box,'button',label)
   button.type='button';button.onclick=fn
   return button
  }
  if(b.type==='numbers'||b.type==='timeline'){
   const group=make(box,b.type==='timeline'?'ol':'ul')
   for(const el of document.querySelectorAll(b.type==='numbers'?'#shop .nums li':'#how .scard h3'))make(group,'li',el.textContent)
  }
  if(b.type==='helpSearch'){
   const input=make(box,'input')
   input.placeholder='ابحث في الأسئلة';input.setAttribute('aria-label',input.placeholder)
   const found=make(box,'output')
   input.oninput=()=>{
    found.replaceChildren()
    if(!input.value.trim())return
    for(const faq of document.querySelectorAll('#faq details')){
     if(faq.textContent.includes(input.value.trim())){
      const answer=make(found,'details')
      make(answer,'summary',faq.querySelector('summary').textContent)
      make(answer,'p',faq.querySelector('p')?.textContent)
     }
    }
    if(!found.children.length)found.textContent='لا توجد نتائج'
   }
  }
  if(b.type==='code'||b.type==='share'){
   const copy=b.type==='code'
   action(copy?'نسخ الرمز':'مشاركة المتجر',async()=>{
    const value=copy?b.body:location.origin+'/'
    try{
     if(!copy&&navigator.share){await navigator.share({url:value});return}
     await navigator.clipboard.writeText(value);info.textContent='تم النسخ'
    }catch(error){if(error.name!=='AbortError')info.textContent=value}
   })
   const info=make(box,'output')
  }
  if(b.type==='quickSearch')action('البحث في المتجر',()=>document.getElementById('searchBtn').click())
  if(b.type==='install')action('اختر جهازك',()=>window.storeUI.guide())
  if(b.type==='customer')action('حسابي',()=>document.getElementById('tbAcc').click())
  if(b.type==='basket')action('اعرض السلة',()=>document.getElementById('cartBtn').click())
  if(b.type==='supportLink'){
   const contact=document.getElementById('ftWa')
   if(contact&&!contact.hidden&&contact.href.startsWith('https://'))link(box,'واتساب الدعم',contact.href)
   else link(box,'مركز المساعدة','#faq')
  }
  if(b.type==='legal'){
   const list=row()
   for(const [text,url] of [['شروط الاستخدام','/terms'],['الخصوصية','/privacy'],['الاسترجاع','/refund']])link(list,text,url)
  }
  if(b.type==='socialProof'){
   make(box,'strong',publicData.weekly>0?publicData.weekly+' مشترك هذا الأسبوع':'اكتشف الباقات المتاحة')
   link(box,'الباقات','#shop')
  }
  if(b.type==='cover'){
   const a=link(box,'')
   picture(a,b.images[0],b.title)
   a.append(title)
  }
  if(b.type==='categories'){
   const group=row()
   for(const target of ['shop','wall','why','devices','faq']){
    const name=document.querySelector('#'+target+' h2')?.textContent
    if(name)link(group,name,'#'+target)
   }
  }
  if(b.type==='trailer'){
   const video=make(box,'video')
   video.controls=true;video.playsInline=true;video.preload='none';video.src='/assets/premium.mp4'
  }
  if(b.type==='budget'){
   const input=make(box,'input')
   input.type='number';input.min='0';input.placeholder='ميزانيتك بالريال';input.ariaLabel=input.placeholder
   const result=make(box,'output')
   input.oninput=()=>{
    result.replaceChildren()
    if(!input.value)return
    for(const el of document.querySelectorAll('#ftvPk [data-ftv]')){
     const price=el.querySelector('[data-sar]')?.dataset.sar
     if(Number(price)<=input.valueAsNumber){
      const button=make(result,'button',el.querySelector('h3').textContent+' · '+price+' ريال')
      button.dataset.ftvo=el.dataset.ftv
     }
    }
    if(!result.children.length)result.textContent='لا توجد باقة ضمن الميزانية'
   }
  }
  if(b.images.length&&b.type!=='cover'){
   const rail=row()
   b.images.forEach((src,i)=>picture(link(rail,''),src,b.title+' '+(i+1)))
   if(b.type==='slider'){
    const controls=row()
    for(const [name,dir] of [['السابق',1],['التالي',-1]]){
     make(controls,'button',name).onclick=()=>rail.scrollBy({left:dir*rail.clientWidth,behavior:'auto'})
    }
   }
  }
  if(['stories','posters'].includes(b.type)){
   const rail=row()
   for(const [file,label] of [['got','صراع العروش'],['alaasha','شارع الأعشى'],['fallout','Fallout'],['breakingbad','Breaking Bad'],['wednesday','Wednesday']]){
    picture(link(rail,''),'/assets/'+file+'-poster-m.webp',label)
   }
  }
  if(['trust','steps'].includes(b.type)){
   const group=make(box,b.type==='steps'?'ol':'ul')
   for(const part of (b.body||'تسليم فوري\nضمان المدة\nدعم فني').split('\n').filter(Boolean))make(group,'li',part)
  }
  if(['support','links','devices'].includes(b.type)){
   const list=row()
   const items=b.type==='devices'?[['آيفون','#devices'],['Apple TV','#devices'],['أندرويد','#devices']]:b.type==='support'?[['التشغيل','#devices'],['الأسئلة','#faq']]:[['الباقات','#shop'],['السياسات','/terms'],['الخصوصية','/privacy']]
   for(const [label,href] of items)link(list,label,href)
  }
  if(b.type==='payments'){
   const target=row()
   for(const el of document.querySelectorAll('#footer .ft-pm>span'))make(target,'span',el.textContent)
  }
  if(['plan','plans','compare'].includes(b.type)){
   const group=row()
   document.querySelectorAll('#ftvPk [data-ftv]').forEach((card,i)=>{
    if(b.type==='plan'&&i!==b.plan)return
    const item=make(group,'button')
    item.dataset.ftvo=card.dataset.ftv
    make(item,'span',card.querySelector('h3').textContent)
    const price=card.querySelector('[data-sar]')
    if(price&&b.type!=='plans')item.append(price.cloneNode(true))
   })
  }
  if(b.type==='film'){
   const video=make(box,'video')
   video.controls=true;video.preload='none';video.playsInline=true;video.src='/assets/how.mp4'
  }
  if(b.type==='countdown'){
   const time=make(box,'time')
   time.dateTime=b.end+'+03:00'
   function tick(){
    const seconds=Math.ceil((Date.parse(time.dateTime)-Date.now())/1000)
    if(seconds<=0){time.textContent='انتهى العرض';return}
    time.textContent=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(v=>String(v).padStart(2,'0')).join(':')
    if(time.isConnected)setTimeout(tick,1000)
   }
   tick()
  }
  if(['callout','announcement'].includes(b.type))link(box,'عرض التفاصيل')
 }
 for(const block of config.blocks||[])mount(block)
 for(const rule of (config.css||'').split(';')){
  const [key,value]=rule.split(':').map(v=>v.trim())
  const prop={'--fs-accent':'--brand','--fs-panel':'--surface','--fs-title':'--ink'}[key]
  if(prop&&/^#[a-f0-9]{6}$/i.test(value))root.style.setProperty(prop,value)
 }
 const blocks=new Map(Array.from(root.children,n=>[n.dataset.section,n]))
 if(!config.order.every(key=>blocks.has(key)))return
 root.style.setProperty('--fs-radius',config.radius+'px')
 const reorder=Array.from(blocks.keys()).filter(Boolean).some((id,i)=>id!==config.order[i])
 for(const id of config.order){
  const section=blocks.get(id)
  if(config.disabled.includes(id)){
   if(section.id)document.querySelectorAll('a[href="#'+section.id+'"]').forEach(a=>a.remove())
   section.remove();continue
  }
  if(config.spacing)section.style.marginBlockStart=config.spacing+'px'
  if(reorder)root.append(section)
 }
 const pages=config.pages||[]
 if(pages.length){
  const above=pages.filter(p=>p.menu==='both')
  const footer=document.querySelector('#footer .ft-col')
  if(above.length){
   const nav=document.createElement('nav')
   nav.ariaLabel='صفحات المتجر'
   nav.className='fs-page-nav'
   document.getElementById('top').after(nav)
   for(const page of above)linkPage(nav,page)
  }
  function linkPage(parent,page){
   const a=make(parent,'a',page.title)
   a.href='#landing-'+page.slug
  }
  if(footer)for(const page of pages)if(page.menu!=='direct')linkPage(footer,page)
  const dialog=make(document.body,'dialog')
  dialog.className='fs-landing'
  function route(){
   const page=pages.find(p=>location.hash==='#landing-'+p.slug)
   if(!page){if(dialog.open)dialog.close();return}
   dialog.replaceChildren()
   dialog.dataset.kind=page.kind
   dialog.ariaLabel=page.title
   const close=make(dialog,'button','إغلاق ×')
   close.onclick=()=>dialog.close()
   make(dialog,'h2',page.title)
   if(page.image){
    const img=make(dialog,'img')
    img.alt=page.title;img.src=page.image
   }
   make(dialog,'p',page.text)
   const list=make(dialog,'div')
   for(const id of page.plans){
    const card=document.querySelector('#ftvPk [data-ftv="'+id+'"]')
    if(!card)continue
    const item=make(list,'button',card.querySelector('h3').textContent)
    const price=card.querySelector('[data-sar]')
    if(price)item.append(price.cloneNode(true))
    if(page.kind==='category'){
     const src=card.querySelector('img')
     if(src)item.prepend(src.cloneNode(false))
    }
    item.onclick=()=>{dialog.close();card.querySelector('[data-ftvo]').click()}
   }
   if(!dialog.open)dialog.showModal()
   dialog.scrollTop=0
  }
  dialog.onclose=()=>{if(location.hash.startsWith('#landing-'))history.replaceState(null,'',location.pathname+location.search)}
  window.addEventListener('hashchange',route)
  route()
 }
 if(config.desktop||config.mobile){
  const picture=document.createElement('picture')
  picture.className='fs-banner'
  const source=document.createElement('source')
  source.media='(max-width: 760px)'
  source.srcset=config.mobile||config.desktop
  const img=new Image()
  img.alt=config.alt
  img.fetchPriority='high'
  img.src=config.desktop||config.mobile
  picture.append(source,img)
  const hero=document.getElementById('top')
  img.onload=()=>hero.replaceChildren(picture)
  if(img.complete&&img.naturalWidth)img.onload()
 }
})()
