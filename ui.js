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
  if(y&&dialog?.open&&dialog.id!=='co'&&!dialog.scrollTop&&e.changedTouches[0].clientY-y>85){
   dialog.close()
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
 if(!navigator.onLine)fetch('/manifest.json',{method:'HEAD',cache:'no-store'}).catch(offline)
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

;(()=>{
 const sb=document.getElementById('searchBtn'),dlg=document.getElementById('searchSh');
 if(!sb||!dlg)return;
 let libCache=null,scope='all';
 const HIST_KEY='fushar-search-hist';
 const animeRx=/attack on titan|death note|spirited away|your name|one piece|naruto|demon slayer|fullmetal/i;
 const trends=['باقة السنة','Breaking Bad','Succession','The Boys','رشاش','الهيبة','ضمان'];
 const tabs=[['all','الكل'],['plans','الباقات'],['series','مسلسلات'],['movie','أفلام'],['anime','أنمي'],['faq','الأسئلة']];
 const getHist=()=>{try{return JSON.parse(localStorage.getItem(HIST_KEY)||'[]').slice(0,5)}catch{return[]}};
 const saveHist=q=>{if(!q||q.length<2)return;const h=[q,...getHist().filter(x=>x!==q)].slice(0,5);try{localStorage.setItem(HIST_KEY,JSON.stringify(h))}catch{}};
 function build(){
  dlg.innerHTML='<div class="sr-head"><div class="sr-inp-w"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" id="srInput" placeholder="ابحث عن باقة، مسلسل، فيلم، أو سؤال..." autocomplete="off"><button type="button" class="sr-clr" id="srClr" aria-label="مسح" hidden>×</button></div><button type="button" class="sr-close" id="srClose" aria-label="إغلاق">×</button></div><div class="sr-chips" id="srChips"></div><div class="sr-body" id="srBody"></div>';
  const chips=dlg.querySelector('#srChips'),inp=dlg.querySelector('#srInput'),clr=dlg.querySelector('#srClr');
  for(const [k,lbl] of tabs){
   const b=document.createElement('button');b.type='button';b.textContent=lbl;b.setAttribute('aria-pressed',String(k===scope));
   b.onclick=()=>{scope=k;for(const x of chips.children)x.setAttribute('aria-pressed',String(x===b));renderSearch()};
   chips.append(b);
  }
  dlg.querySelector('#srClose').onclick=()=>dlg.close();
  clr.onclick=()=>{inp.value='';clr.hidden=true;renderSearch();inp.focus()};
  inp.oninput=()=>{clr.hidden=!inp.value;renderSearch()};
  inp.onkeydown=e=>{if(e.key==='Enter'){saveHist(inp.value.trim())}};
 }
 async function loadLib(){
  if(libCache)return libCache;
  try{const r=await fetch('/assets/library/catalog.json',{signal:AbortSignal.timeout(6000)});if(r.ok)libCache=await r.json();}catch{}
  return libCache||[];
 }
 async function renderSearch(){
  const body=dlg.querySelector('#srBody'),rawQ=(dlg.querySelector('#srInput')?.value||'').trim(),q=rawQ.toLowerCase();
  body.replaceChildren();
  if(!q&&scope==='all'){
   const hist=getHist();
   if(hist.length){
    const hs=document.createElement('div');hs.className='sr-sec';
    hs.innerHTML='<div class="sr-meta"><span>آخر عمليات البحث</span><button type="button" id="srClrHist">مسح السجل</button></div><div class="sr-trend"></div>';
    hs.querySelector('#srClrHist').onclick=()=>{try{localStorage.removeItem(HIST_KEY)}catch{};renderSearch()};
    const ht=hs.querySelector('.sr-trend');
    for(const t of hist){const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=()=>{dlg.querySelector('#srInput').value=t;dlg.querySelector('#srClr').hidden=false;renderSearch()};ht.append(b);}
    body.append(hs);
   }
   const s1=document.createElement('div');s1.className='sr-sec';
   s1.innerHTML='<h4>الأكثر بحثاً</h4><div class="sr-trend"></div>';
   const tr=s1.querySelector('.sr-trend');
   for(const t of trends){const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=()=>{saveHist(t);dlg.querySelector('#srInput').value=t;dlg.querySelector('#srClr').hidden=false;renderSearch()};tr.append(b);}
   body.append(s1);
  }
  let hits=0;
  const frag=document.createDocumentFragment();
  if(scope==='all'||scope==='plans'){
   const cards=[...document.querySelectorAll('#ftvPk .ftv-card')];
   const matched=cards.filter(c=>!q||c.textContent.toLowerCase().includes(q)||q.includes('باقة')||q.includes('سنة')||q.includes('شهر'));
   if(matched.length){
    hits+=matched.length;
    const sec=document.createElement('div');sec.className='sr-sec';sec.innerHTML='<h4>باقات فشار TV</h4><div class="sr-plans"></div>';
    const list=sec.querySelector('.sr-plans');
    for(const c of matched){
     const title=c.querySelector('.s-product-card-content-title')?.textContent?.trim()||'فشار TV';
     const price=c.querySelector('.s-product-card-sale-price')?.textContent?.trim()||'';
     const daily=c.querySelector('.daily')?.textContent?.trim()||'';
     const buyBtn=c.querySelector('[data-buy]');
     const row=document.createElement('div');row.className='sr-plan';
     row.innerHTML='<div><b>'+title+'</b><small>'+price+(daily?' · '+daily:'')+'</small></div>';
     if(buyBtn){const add=document.createElement('button');add.type='button';add.textContent='أضف للسلة';add.onclick=()=>{saveHist(rawQ);buyBtn.click();dlg.close();document.getElementById('cartBtn')?.click()};row.append(add);}
     list.append(row);
    }
    frag.append(sec);
   }
  }
  if(scope==='all'||scope==='series'||scope==='movie'||scope==='anime'){
   const lib=await loadLib();
   const matched=lib.filter(x=>{
    const okScope=scope==='all'||scope===x.type||(scope==='anime'&&animeRx.test(x.title));
    return okScope&&(!q||x.title.toLowerCase().includes(q));
   }).slice(0,18);
   if(matched.length&&(q||scope!=='all')){
    hits+=matched.length;
    const sec=document.createElement('div');sec.className='sr-sec';sec.innerHTML='<h4>المكتبة</h4><div class="sr-grid"></div>';
    const g=sec.querySelector('.sr-grid');
    for(const item of matched){
     const b=document.createElement('button');b.type='button';b.className='sr-item';
     b.innerHTML='<img loading="lazy" decoding="async" src="/'+item.path+'" alt=""><span></span>';
     b.querySelector('span').textContent=item.title;
     b.onclick=()=>{saveHist(item.title);dlg.close();document.getElementById('librarySearch').value=item.title;document.getElementById('librarySearch').dispatchEvent(new Event('input'));document.getElementById('wall')?.scrollIntoView({behavior:'smooth'})};
     g.append(b);
    }
    frag.append(sec);
   }
  }
  if((scope==='all'&&q)||scope==='faq'){
   const faqs=[...document.querySelectorAll('#faq details')].filter(d=>!q||d.textContent.toLowerCase().includes(q));
   if(faqs.length){
    hits+=faqs.length;
    const sec=document.createElement('div');sec.className='sr-sec';sec.innerHTML='<h4>الأسئلة الشائعة</h4><div class="sr-faq"></div>';
    const list=sec.querySelector('.sr-faq');
    for(const d of faqs){
     const item=document.createElement('div');
     const b=document.createElement('b');b.textContent=d.querySelector('summary')?.textContent||'';
     const p=document.createElement('p');p.textContent=d.querySelector('p')?.textContent||'';
     item.append(b,p);list.append(item);
    }
    frag.append(sec);
   }
  }
  if(q&&hits){
   const meta=document.createElement('div');meta.className='sr-meta';meta.innerHTML='<span>'+hits+' نتيجة مطابقة</span>';
   body.append(meta);
  }
  body.append(frag);
  if(!hits&&q){
   const em=document.createElement('div');em.className='sr-empty';
   em.innerHTML='<p>ما لقينا «'+rawQ.replace(/[<>&]/g,'')+'» في العيّنة، لكن المكتبة فيها أكثر من 47 ألف فيلم ومسلسل.</p>';
   const wa=document.getElementById('ftWa');
   if(wa&&wa.href){
    const ask=document.createElement('a');ask.className='sr-wa';ask.target='_blank';ask.rel='noopener';
    ask.href=wa.href+(wa.href.includes('?')?'&':'?')+'text='+encodeURIComponent('السلام عليكم، هل يتوفر «'+rawQ+'» في فشار TV؟');
    ask.textContent='اسأل الدعم عن «'+rawQ+'»';
    em.append(ask);
   }
   body.append(em);
  }
 }
 const openSearch=()=>{if(!dlg.children.length)build();scope='all';dlg.showModal();renderSearch();setTimeout(()=>dlg.querySelector('#srInput')?.focus(),60)};
 sb.onclick=openSearch;
 document.addEventListener('keydown',e=>{if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'')&&!document.querySelector('dialog[open]')){e.preventDefault();openSearch()}});
})();
