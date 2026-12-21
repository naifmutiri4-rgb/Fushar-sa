(()=>{
 const by=id=>document.getElementById(id)
 const create=(parent,tag,label,fn)=>{
  const el=document.createElement(tag);el.textContent=label
  if(fn)el.onclick=fn
  parent.append(el);return el
 }
 const faq=by('faq'),questions=[...faq.querySelectorAll('details')]
 questions.forEach(item=>item.name='frequent')
 const search=by('questions')
 search.oninput=()=>{
  const q=search.value.trim()
  let count=0
  questions.forEach(el=>{el.hidden=!el.textContent.includes(q);if(!el.hidden)count++})
  by('questionCount').textContent=count?'':'ما لقينا سؤال مطابق. جرّب كلمة ثانية.'
 }
 by('writeReview').onclick=()=>{by('shareReview').scrollIntoView({block:'start'});by('shareReview').querySelector('input')?.focus({preventScroll:true})}
 const preview=by('peek')
 function dialog(title){
  preview.replaceChildren()
  const close=create(preview,'button','×',()=>preview.close());close.setAttribute('aria-label','إغلاق')
  create(preview,'h3',title)
  preview.showModal()
 }
 preview.onclick=e=>{if(e.target===preview)preview.close()}
 function show(title,src,rating){
  dialog(title)
  const image=create(preview,'img','');image.alt=title;image.src=src
  if(rating)create(preview,'p','IMDb · '+rating+' / 10')
  create(preview,'button','شاهدها الآن',()=>{preview.close();by('shop').scrollIntoView()})
 }
 by('compare').onclick=()=>{
  dialog('قارن الباقات')
  create(preview,'p','نفس المحتوى في كل الباقات. اختر المدة وشوف فرق السعر عن الدفع الشهري.')
  document.querySelectorAll('#ftvPk .ftv-card').forEach(c=>{
   const link=c.querySelector('.s-product-card-image')
   const price=c.querySelector('.s-product-card-sale-price')?.textContent||'قريباً'
   const saving=c.querySelector('.daily')?.textContent||''
   create(preview,'button',link.getAttribute('aria-label').replace('تفاصيل فشار TV ','')+' · '+price+' '+saving,()=>{preview.close();link.click()})
  })
 }
 const filters=by('filters'),query=by('librarySearch'),results=by('found')
 let catalog,filter='all',revision=0
 const anime=/attack on titan|death note|spirited away|your name|one piece|naruto|demon slayer|fullmetal/i
 async function update(){
  const seq=++revision
  const q=query.value.trim().toLowerCase()
  results.replaceChildren()
  by('rows').hidden=filter!=='all'||!!q
  if(!by('rows').hidden)return
  try{
   if(!catalog){
    const r=await fetch('/assets/library/catalog.json',{signal:AbortSignal.timeout(8000)})
    if(!r.ok)throw Error()
    catalog=await r.json()
   }
   if(seq!==revision)return
   const matches=catalog.filter(x=>(filter==='all'||filter===x.type||(filter==='anime'&&anime.test(x.title)))&&x.title.toLowerCase().includes(q))
   for(const item of matches){
    const src='/'+item.path
    const b=create(results,'button','',()=>show(item.title,src,window.fusharRatings[item.title]))
    const image=create(b,'img','');image.width=200;image.height=300;image.alt=item.title;image.loading='lazy';image.decoding='async';image.src=src
    create(b,'span',item.title)
   }
   if(!matches.length)create(results,'p',filter==='sports'?'ما فيه مباريات مدرجة في المكتبة حاليًا.':'ما لقينا نتيجة مطابقة.')
  }catch{if(seq===revision)create(results,'button','تعذّر تحميل المكتبة، أعد المحاولة',update)}
 }
 for(const [key,name] of Object.entries({all:'مختارات',series:'مسلسلات',movie:'أفلام',sports:'مباريات',anime:'أنمي'})){
  const b=create(filters,'button',name,()=>{
   filter=key;for(const t of filters.children)t.setAttribute('aria-pressed',String(t===b));update()
  });b.setAttribute('aria-pressed',String(key==='all'))
 }
 query.oninput=update
 by('rows').onclick=e=>{
  const tile=e.target.closest('.tile')
  if(tile)show(tile.dataset.t,tile.querySelector('img').src,window.fusharRatings[tile.dataset.t])
 }
 let y=0
 document.addEventListener('touchstart',e=>{
  y=e.touches.length===1&&e.target.closest('dialog')?.scrollTop===0&&!e.target.closest('input,select,button,textarea')?e.touches[0].clientY:0
 },{passive:true})
 document.addEventListener('touchend',e=>{
  const dialog=e.target.closest('dialog')
  if(y&&dialog?.open&&!dialog.scrollTop&&e.changedTouches[0].clientY-y>85){
   if(dialog.id==='co')dialog.querySelector('[data-close]')?.click()
   else dialog.close()
  }
  y=0
 },{passive:true})
 let last=scrollY,hold=0
 addEventListener('scroll',()=>{
  if(Math.abs(scrollY-last)<18)return
  by('tab2').classList.toggle('reading',Date.now()>hold&&scrollY>last&&scrollY>200&&scrollY+innerHeight<document.documentElement.scrollHeight-80&&!document.querySelector('dialog[open]'))
  last=scrollY
 },{passive:true})
 document.addEventListener('click',e=>{if(e.target.closest('[data-buy],[data-a=add]')){hold=Date.now()+3000;by('tab2').classList.remove('reading');navigator.vibrate?.(12)}},true)
 const dialogs=[by('acSh'),by('ftvSh'),preview,by('xpSh')].filter(Boolean)
 const changed=new MutationObserver(records=>{
  const current=records.map(r=>r.target).find(d=>d.open)
  if(current){
   const replace=history.state?.overlay&&!by(history.state.overlay)?.open
   history[replace?'replaceState':'pushState']({...history.state,overlay:current.id},'',location.href)
  }else if(history.state?.overlay&&!by(history.state.overlay)?.open)history.back()
 })
 for(const d of dialogs)changed.observe(d,{attributes:true,attributeFilter:['open']})
 addEventListener('popstate',()=>{
  for(const d of dialogs)if(d.open&&d.id!==history.state?.overlay)d.close()
 })
})()

;(()=>{
 let notice
 function offline(){
  if(notice?.isConnected)return
  notice=document.createElement('aside')
  notice.setAttribute('role','alert')
  notice.id='connectionNotice'
  notice.textContent='انقطع الاتصال بالإنترنت. '
  const refresh=document.createElement('button')
  refresh.textContent='تحديث'
  refresh.onclick=()=>location.reload()
  notice.append(refresh)
  document.body.append(notice)
 }
 addEventListener('offline',offline)
 addEventListener('online',()=>notice?.remove())
 if(!navigator.onLine)offline()
})()

;(()=>{
 if(publicData.match){
  const offer=document.createElement('a')
  offer.textContent=publicData.match+' · اختر اشتراكك'
  offer.href='#shop';offer.className='btn'
  document.getElementById('trustCount').before(offer)
 }
 let lastCheck=Date.now()
 document.addEventListener('visibilitychange',async()=>{
  if(document.hidden||Date.now()-lastCheck<60000||document.querySelector('dialog[open]'))return
  lastCheck=Date.now()
  try{
   const config=await storeUI.request('config')
   if(['prices','availability','offers'].some(k=>JSON.stringify(publicData[k])!==JSON.stringify(config[k]))&&!document.getElementById('refreshPrices')){
    const update=document.createElement('button')
    update.className='btn';update.id='refreshPrices';update.textContent='تغيّرت الباقات · حدّث الأسعار'
    update.onclick=()=>location.reload()
    document.getElementById('ftvPk').before(update)
   }
  }catch{}
 })
})()
