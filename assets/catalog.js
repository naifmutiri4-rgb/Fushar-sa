const PAYM=[
{k:'apple',t:'Apple Pay',c:'pm-apple',m:'<svg viewBox="0 0 68 30" fill="white"><path d="M21 13c-4 2-3 8 1 9-2 5-4 7-7 5-3-1-4 2-7 0C3 23 1 12 7 10c3-2 5 1 7 0 3-1 5-1 7 3M13 9c0-4 2-6 6-7 0 4-3 7-6 7"/><text x="24" y="24" font-size="23" font-family="Arial" font-weight="500">Pay</text></svg>'},
{k:'mada',t:'مدى',c:'pm-mada',m:'<svg viewBox="0 0 66 30"><path fill="#80b741" d="M2 5h17v9H2z"/><path fill="#1570ae" d="M2 16h17v9H2z"/><text x="30" y="13" font-size="14" fill="#333">مدى</text><text x="22" y="25" font-size="14" font-family="Arial" fill="#333">mada</text></svg>'},
{k:'visa',t:'فيزا',c:'pm-card',m:'VISA'},
{k:'master',t:'ماستركارد',c:'pm-master',m:'<svg viewBox="0 0 62 32"><circle cx="22" cy="16" r="14" fill="#eb001b"/><circle cx="40" cy="16" r="14" fill="#f79e1b"/><path d="M31 5.28a14 14 0 0 1 0 21.44 14 14 0 0 1 0-21.44" fill="#ff5f00"/></svg>'},
{k:'stcpay',t:'STC Pay',c:'pm-stc',m:'<strong>stc<i> pay</i></strong>'}];
if(publicData.weekly>0)document.getElementById('trustCount').textContent=publicData.weekly+' مشترك خلال آخر 7 أيام'
window.fusharAttribution=(()=>{
 const keys=['utm_source','utm_medium','utm_campaign','utm_term','utm_content','utm_id','ttclid','gclid']
 const query=new URLSearchParams(location.search), incoming={}
 for(const key of keys){
  const value=query.get(key)
  if(value&&value.length<=180&&/^[\p{L}\p{N} ._~:+/-]+$/u.test(value))incoming[key]=value
 }
 try{
  const previous=JSON.parse(sessionStorage.getItem('fushar-attribution')||'{}')
  const result=Object.keys(incoming).length?incoming:previous
  sessionStorage.setItem('fushar-attribution',JSON.stringify(result))
  return result
 }catch{return incoming}
})()

/* marketing tags: loaded only when switched on in the admin */
/* test mode: a visit opened with ?test=1 while the owner has test mode on sends no pixel events and marks its orders as tests */
window.fusharTest=(()=>{try{if(!publicData.testMode){sessionStorage.removeItem('ftv-test');return false}if(new URLSearchParams(location.search).get('test')==='1')sessionStorage.setItem('ftv-test','1');return sessionStorage.getItem('ftv-test')==='1'}catch{return false}})()
{const T=window.fusharTest||location.hash.startsWith('#t=')?{}:(publicData.tracking||{}),add=src=>{
 const load=()=>{const script=document.createElement('script');script.async=true;script.src=src;document.head.append(script)}
 if(document.readyState==='complete')setTimeout(load,0)
 else addEventListener('load',()=>setTimeout(load,0),{once:true})
}
 const fire=[]
 if(T.gtm){window.dataLayer=window.dataLayer||[];dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});add('https://www.googletagmanager.com/gtm.js?id='+encodeURIComponent(T.gtm))}
 if(T.ga4){window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config',T.ga4);add('https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(T.ga4));fire.push((e,d)=>gtag('event',e,{currency:'SAR',value:d.value,items:d.items}))}
 if(T.meta){const f=window.fbq=function(){f.callMethod?f.callMethod.apply(f,arguments):f.queue.push(arguments)};f.push=f;f.loaded=true;f.version='2.0';f.queue=[];window._fbq=f;add('https://connect.facebook.net/en_US/fbevents.js');fbq('init',T.meta);fbq('track','PageView');const M={view_item:'ViewContent',add_to_cart:'AddToCart',begin_checkout:'InitiateCheckout',purchase:'Purchase'};fire.push((e,d)=>fbq('track',M[e],{currency:'SAR',value:d.value}))}
 if(T.tiktok){const q=window.ttq=[];['page','track','identify','load'].forEach(m=>q[m]=(...a)=>q.push([m,...a]));add('https://analytics.tiktok.com/i18n/pixel/events.js?sdkid='+encodeURIComponent(T.tiktok)+'&lib=ttq');ttq.page();const M={view_item:'ViewContent',add_to_cart:'AddToCart',begin_checkout:'InitiateCheckout',purchase:'CompletePayment'};fire.push((e,d)=>ttq.track(M[e],{currency:'SAR',value:d.value,content_type:'product'}))}
 if(T.snap){const s=window.snaptr=function(){s.handleRequest?s.handleRequest.apply(s,arguments):s.queue.push(arguments)};s.queue=[];add('https://sc-static.net/scevent.min.js');snaptr('init',T.snap);snaptr('track','PAGE_VIEW');const M={view_item:'VIEW_CONTENT',add_to_cart:'ADD_CART',begin_checkout:'START_CHECKOUT',purchase:'PURCHASE'};fire.push((e,d)=>snaptr('track',M[e],{currency:'SAR',price:d.value}))}
 if(T.gtm&&!T.ga4)fire.push((e,d)=>dataLayer.push({event:e,ecommerce:{currency:'SAR',value:d.value,items:d.items}}))
 window.fusharTrack=(e,d={})=>{
  if(e==='purchase')return // Paid conversions come from the committed order.paid event.
  if(window.fusharTest){(window.fusharTestEvents=window.fusharTestEvents||[]).push([e,d]);return console.info('[فشار · تجربة]',e,d)}
  for(const f of fire)try{f(e,d)}catch{}}
 if(window.fusharTest){const b=document.createElement('div');b.textContent='وضع التجربة · الطلبات هنا لا تُحسب في التقارير';b.setAttribute('role','status');b.style.cssText='position:fixed;inset-inline:0;bottom:0;z-index:99;background:#FFC76A;color:#131124;text-align:center;font:600 14px/2.4 inherit;padding:0 12px';document.addEventListener('DOMContentLoaded',()=>document.body.append(b));if(document.body)document.body.append(b)}
 if(fire.length||window.fusharTest)document.addEventListener('click',e=>{const v=e.target.closest('[data-ftvo]'),b=e.target.closest('.ftv-card [data-buy]');const plan=k=>CONFIG.plans.fushartv?.[+k];if(b){const x=plan(b.dataset.di),o=publicData.offers?.[5],off=o&&o.start<=publicData.today&&o.end>=publicData.today?+o.percent:0,pr=x?.price==null?null:Math.round(x.price*(100-off))/100;fusharTrack('add_to_cart',{value:pr,items:[{item_id:'fushartv-'+b.dataset.di,item_name:'فشار TV '+(x?.d||''),price:pr,quantity:1}]})}else if(v){const x=plan(v.dataset.ftvo);fusharTrack('view_item',{value:x?.price,items:[{item_id:'fushartv-'+v.dataset.ftvo,item_name:'فشار TV '+(x?.d||''),price:x?.price}]})}},true)
}
P.flatMap(p=>p.shows).forEach((show,i)=>{
 const edit=publicData.shows[i]
 if(edit){show.t=edit.title;show.r=Number(edit.rating)}
})
if(publicData.theme){
 const lines=document.querySelectorAll('h1 .ln .ap')
 if(lines.length>=2){lines[0].textContent=publicData.theme.first;{const v=publicData.theme.second,k=v.indexOf('فشار TV');lines[1].textContent=k<0?v:v.slice(0,k);if(k>=0){const em=document.createElement('em');em.textContent='فشار TV';lines[1].append(em,v.slice(k+7))}}}
}
if(publicData.contact&&/^\d{8,15}$/.test(String(publicData.contact.whatsapp||''))){
 const support=document.getElementById('ftWa')
 if(support){support.href='https://wa.me/'+publicData.contact.whatsapp;support.target='_blank';support.rel='noopener';support.hidden=false}
}
{
 const style=publicData.appearance
 if(style){
  const root=document.documentElement,hex=v=>/^#[0-9a-f]{6}$/i.test(v||'')
  if(hex(style.color)&&!/^#(f3e7c8|f2b45a)$/i.test(style.color)){root.style.setProperty('--brand',style.color);root.style.setProperty('--pc',style.color)}
  if(hex(style.second))root.style.setProperty('--butter',style.second)
  if(hex(style.bg))root.style.setProperty('--bg2',style.bg)
  if(hex(style.text))root.style.setProperty('--ink',style.text)
  if(hex(style.surface)){root.style.setProperty('--surface',style.surface);root.classList.add('c-surf')}
  if(style.font==='alexandria'){const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Alexandria:wght@400;500;700;800;900&display=swap';document.head.append(l);root.classList.add('f-alx')}
  if(/^(\/image\/[a-f0-9]{64}|https:\/\/[^"'<>\s]+)$/i.test(style.logo||''))document.querySelectorAll('nav a.logo svg.bkt,footer .ft-lg svg.bkt').forEach(svg=>{const img=new Image();img.src=style.logo;img.alt='';img.className='bkt logoImg';img.decoding='async';svg.replaceWith(img)})
  if(style.banner?.trim()){
   const banner=document.createElement('div')
   banner.className='shopBanner fs-banner fs-promo-banner'
   banner.textContent=style.banner
   document.querySelector('#shop .wrap')?.prepend(banner)
  }
 }
 const reviews=publicData.reviews,form=$('#shareReview'),result=$('#reviewResult')
 const average=reviews.length?(reviews.reduce((a,r)=>a+Number(r.rating),0)/reviews.length).toFixed(1):''
 $('#reviewScore').textContent=average?average+' من ٥  ·  عدد التقييمات '+reviews.length:'كن أول من يشارك تجربته'
 let shown=0
 function showReviews(){
  for(const r of reviews.slice(shown,shown+6)){
   const item=document.createElement('article')
   item.innerHTML=`<strong>${esc(r.name)}</strong><span aria-label="${Number(r.rating)} من ٥">${'★'.repeat(Math.min(5,Number(r.rating)))}</span><p>${esc(r.text)}</p>`
   $('#reviewWall').append(item)
  }
  shown+=6;$('#moreReviews').hidden=shown>=reviews.length
 }
 showReviews();$('#moreReviews').onclick=showReviews
 const DRAFT=!!window.ASSETS;document.documentElement.classList.toggle('draft',DRAFT);
 /* draft-only admin preview: pending reviews kept in this browser */
 const rvQ=(()=>{const K='ftv-rev-draft',ld=()=>{try{return JSON.parse(localStorage.getItem(K))||[]}catch(_){return []}},sv=v=>{try{localStorage.setItem(K,JSON.stringify(v))}catch(_){}};let L=ld();
  const card=r=>{const it=document.createElement('article');it.innerHTML=`<strong>${esc(r.name)}</strong><span aria-label="${Number(r.rating)} من ٥">${'★'.repeat(Math.min(5,Number(r.rating)))}</span><p>${esc(r.text)}</p>`;return it};
  const wall=()=>{document.querySelectorAll('#reviewWall article.dr').forEach(x=>x.remove());L.filter(r=>r.st==='pub').forEach(r=>{const c=card(r);c.classList.add('dr');$('#reviewWall').prepend(c)});const P2=L.filter(r=>r.st==='pub');if(P2.length&&!reviews.length){const av=(P2.reduce((a,r)=>a+ +r.rating,0)/P2.length).toFixed(1);$('#reviewScore').textContent=av+' من ٥  ·  عدد التقييمات '+P2.length}};
  const list=()=>{const W=L.filter(r=>r.st==='wait');$('#rvList').innerHTML=W.length?W.map(r=>`<div class="rvi"><div><strong>${esc(r.name)}</strong> <span class="rvst">${'★'.repeat(+r.rating)}</span><p>${esc(r.text)}</p></div><div class="rvb"><button type="button" class="btn sm" data-rvp="${r.id}">نشر</button><button type="button" class="btn ghost sm" data-rvr="${r.id}">رفض</button></div></div>`).join(''):'<p class="rvdn">ما فيه تقييمات بانتظار المراجعة.</p>';$('#rvAdm').textContent='معاينة صفحة الآدمن: التقييمات'+(W.length?' ('+W.length+')':'')};
  if(DRAFT){$('#rvAdm').hidden=false;$('#rvAdm').onclick=()=>{list();$('#rvDlg').showModal()};$('#rvDlg').addEventListener('click',e=>{const t=e.target;if(t===$('#rvDlg')||t.closest('[data-rvx]')){$('#rvDlg').close();return}const p=t.closest('[data-rvp]'),x=t.closest('[data-rvr]');if(!p&&!x)return;const id=(p||x).dataset[p?'rvp':'rvr'];L=L.map(r=>r.id===id?{...r,st:p?'pub':'rej'}:r).filter(r=>r.st!=='rej');sv(L);list();wall()});wall();list()}
  return {add:r=>{L.push({...r,id:Date.now().toString(36),st:'wait'});sv(L);list()}}})();
 form.onchange=()=>{$('#ratingLabel').textContent=form.elements.rating.value+' من ٥'}
 const payload=()=>{const d=Object.fromEntries(new FormData(form)),A=[['q1','الجودة'],['q2','الثبات'],['q3','التسليم']].filter(([k])=>d[k]).map(([k,l])=>l+': '+d[k]);return {name:d.name,rating:d.rating,text:(d.text||'').trim()+(A.length?'\n— '+A.join(' · '):'')}};
 const FE=[['rating','feRate',()=>form.elements.rating.value?'':'اختر عدد النجوم.'],['text','feText',el=>{const v=el.value.trim();return !v?'اكتب تقييمك.':v.length<3?'اكتب ٣ أحرف على الأقل.':''}],['name','feName',el=>{const v=el.value.trim();return !v?'اكتب اسمك.':v.length<2?'الاسم لازم يكون حرفين على الأقل.':''}]];
 const fcheck=k=>{const [n,id,f]=FE.find(x=>x[0]===k),el=form.elements[n],m=f(el),bx=document.getElementById(id);bx.textContent=m;(el.length?[...el]:[el]).forEach(x=>x.setAttribute('aria-invalid',m?'true':'false'));return !m};
 form.noValidate=true;form.addEventListener('input',e=>{const n=e.target.name;if(FE.some(x=>x[0]===n)&&document.getElementById(FE.find(x=>x[0]===n)[1]).textContent)fcheck(n)});form.addEventListener('change',e=>{if(e.target.name==='rating')fcheck('rating')});
 form.onsubmit=async e=>{
  e.preventDefault();const submit=form.querySelector('[type=submit]');if(submit.disabled)return
  const ok=FE.map(x=>fcheck(x[0]));if(ok.includes(false)){const k=FE[ok.indexOf(false)][0],el=form.elements[k];(el.length?el[0]:el).focus();return}
  submit.disabled=true;result.textContent='جارٍ الإرسال…'
  try{
   const res=await fetch('/api/review',{method:'POST',headers:{'X-Fushar':'1','Content-Type':'application/json'},body:JSON.stringify(payload())})
   if(DRAFT&&!res.ok){rvQ.add(payload());form.reset();$('#ratingLabel').textContent='';result.textContent='شكرًا لك! وصل تقييمك وبيظهر بعد مراجعة المتجر.';return}
   const reply=await res.json()
   if(!res.ok||reply.state!=='pending')throw Error(reply.message||'تعذّر حفظ التقييم. حاول مرة ثانية.')
   form.reset();$('#ratingLabel').textContent='';result.textContent='شكرًا لك! وصل تقييمك وبيظهر بعد مراجعة المتجر.'
  }catch(error){result.textContent=error.message||'تعذّر الاتصال'}
  finally{submit.disabled=false}
 }
 const receipts=document.createElement('details')
 receipts.innerHTML='<summary style="padding:14px;cursor:pointer">طلباتي على هذا الجهاز</summary>'
 receipts.id='deviceOrders'
 document.addEventListener('click',e=>{if(e.target.closest('a[href="#deviceOrders"]'))receipts.open=true})
 ;(document.querySelector('.ft-pay')||document.querySelector('footer .wrap')).after(receipts)
 // Delivery: the server reads the order through a random link token (or the HttpOnly cookie it set
 // on this device). Account values are fetched only when the customer taps «إظهار» or «نسخ».
 try{Object.keys(localStorage).filter(k=>/^receipt-/.test(k)).forEach(k=>localStorage.removeItem(k))}catch{}
 const claimPost=body=>fetch('/api/claim',{signal:AbortSignal.timeout(8000),method:'POST',headers:{'X-Fushar':'1'},body:JSON.stringify(body)})
 const FIELDS=[['server','السيرفر'],['username','اسم المستخدم'],['email','البريد الإلكتروني'],['password','كلمة المرور'],['profile','رقم الملف'],['pin','رمز الملف'],['code','رمز التفعيل'],['extra_info','معلومات إضافية']]
 function renderDelivery(host,order,token){
  const doc=host.ownerDocument
  function add(parent,tag,label){
   const element=doc.createElement(tag)
   element.textContent=label
   parent.append(element)
   return element
  }
  const btn=(parent,label)=>{const b=add(parent,'button',label);b.type='button';b.style.cssText='padding:10px 16px;background:#E0DCFD;color:#151327;border:0;border-radius:12px;font:inherit;cursor:pointer;margin-inline-end:8px';return b}
  host.replaceChildren()
  add(host,'h3','طلب رقم '+String(order.id)+' — '+['بانتظار التسليم','تم التسليم','بانتظار الدفع','ملغي','مسترد'][order.status]).className='fs-payment-status'
  if(order.status===0||order.status===2)add(host,'p',order.manual?'تم تأكيد الدفع. طلبك بانتظار التسليم اليدوي.':order.status===2?'بانتظار تأكيد الدفع. تتحدث الحالة تلقائيًا.':'تم تأكيد الدفع، ونجهّز اشتراكك الآن.')
  const action=async data=>{
   const r=await claimPost({id:order.id,...(token?{token}:{}),...data})
   const value=await r.json()
   if(!r.ok)throw Error(value.message||'تعذّر تنفيذ الطلب')
   return value
  }
  if([0,1,2].includes(order.status)){
   const progress=add(host,'ol','');progress.className='deliverySteps fs-order-tracking'
   ;['استلام الطلب','جاري التفعيل','تم التسليم'].forEach((title,i)=>{
    const li=add(progress,'li',title)
    if(i<=[1,2,0][order.status])li.className='reached'
   })
   const feedback=add(host,'p','');feedback.role='status'
   if(order.status===2){
    const select=add(host,'select','');select.ariaLabel='طريقة الدفع المفضلة';select.className='fs-payment-methods'
    PAYM.forEach((p,i)=>select.add(new Option(p.t,String(i),false,i===order.method)))
    const change=btn(host,'تغيير طريقة الدفع')
    change.onclick=async()=>{
     change.disabled=true
     try{await action({changeMethod:Number(select.value)});feedback.textContent='حفظنا طريقة الدفع المفضلة لنفس الطلب.'}
     catch{feedback.textContent='تعذّر تعديل الطريقة. حدّث حالة الطلب.'}
     finally{change.disabled=false}
    }
   }else{
    const receipt=btn(host,'حفظ أو طباعة الإيصال')
    receipt.onclick=async()=>{
     receipt.disabled=true
     try{
      const data=await action({receipt:true})
      const sheet=add(document.body,'dialog','');sheet.id='receiptSheet';sheet.dir='rtl'
      add(sheet,'h2','فشار TV · إيصال طلب #'+order.id)
      add(sheet,'p',data.created+' UTC').dir='ltr'
      for(const line of data.lines)add(sheet,'p',line.name+' · '+line.duration+' × '+line.qty)
      add(sheet,'b','الإجمالي المدفوع '+(data.total/100).toFixed(2)+' ريال')
      const qr=add(sheet,'img','');qr.alt='رقم الطلب وتاريخه والمبلغ';qr.src=data.qr
      const print=btn(sheet,'طباعة أو حفظ PDF');print.onclick=()=>window.print()
      btn(sheet,'إغلاق').onclick=()=>sheet.close()
      sheet.onclose=()=>sheet.remove()
      sheet.showModal()
     }catch{feedback.textContent='تعذّر تحميل الإيصال. حاول لاحقاً.'}
     finally{receipt.disabled=false}
    }
   }
   const wa=document.getElementById('ftWa')
   if(wa&&!wa.hidden&&wa.href.startsWith('https://wa.me/')){
    const link=add(host,'a','أبلغ عن مشكلة في الطلب')
    link.href=wa.href+'?text='+encodeURIComponent('طلب رقم '+order.id+' · '+new Date().toISOString()+' · '+(navigator.platform||'')+' · المشكلة: ')
    link.target='_blank';link.rel='noopener noreferrer'
   }
  }
  for(const [index,unit] of order.units.entries()){
   const [product,duration]=unit.sku.split('-').map(Number)
   const box=add(host,'div','')
   box.style.cssText='margin:14px 0;padding:16px;border-radius:16px;background:#19162F;color:#ECEAFE;border:1px solid #ffffff24;overflow-wrap:anywhere'
   {const plan=Object.values(CONFIG.plans)[product]||[];add(box,'b',(P[product]?.name||publicData.products?.[product]?.name||'فشار TV')+' — '+(plan[duration]?.d||'')+(order.units.length>1?' ('+(index+1).toLocaleString('ar-SA')+')':''))}
   const bar=add(box,'div','');bar.style.margin='12px 0'
   const show=btn(bar,'إظهار البيانات'),copy=btn(bar,'نسخ البيانات')
   const fields=add(box,'div','');fields.hidden=true
   let value=null
   if(unit.steps){const st=add(box,'details','');st.style.cssText='margin-top:8px';const sm=add(st,'summary','طريقة التشغيل');sm.style.cssText='cursor:pointer;min-height:40px;display:flex;align-items:center;font-weight:700';const tx=add(st,'p',unit.steps);tx.style.cssText='white-space:pre-wrap;margin:6px 0 0;line-height:1.8;color:#D6D2F5'}
   const fetchValue=async action=>{
    const r=await claimPost({...(token?{token}:{}),id:order.id,unit:index,action})
    if(!r.ok)throw Error((await r.json().catch(()=>({}))).message||'تعذّر عرض البيانات')
    return (await r.json()).value
   }
   const text=v=>FIELDS.filter(([k])=>v[k]).map(([k,l])=>l+': '+v[k]).join('\n')
   show.onclick=async()=>{
    if(!fields.hidden){fields.hidden=true;fields.replaceChildren();value=null;show.textContent='إظهار البيانات';return}
    try{
     value=await fetchValue('view')
     for(const [k,label] of FIELDS){
      if(!value[k])continue
      add(fields,'small',label)
      const row=add(fields,'div','')
      row.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:12px;margin:5px 0 12px;background:#0E0C1A;padding:10px;border-radius:10px'
      const t=add(row,'bdi',value[k]);t.dir='ltr';t.style.cssText='white-space:pre-wrap;user-select:all;-webkit-user-select:all;min-width:0'
     }
     fields.hidden=false;show.textContent='إخفاء البيانات'
    }catch{show.textContent='تعذّر العرض، حاول مجددًا'}
   }
   copy.onclick=async()=>{
    try{const v=await fetchValue('copy');await navigator.clipboard.writeText(text(v));copy.textContent='تم النسخ'}
    catch(e){copy.textContent=e.message==='تعذّر عرض البيانات'||!e.message?'تعذّر النسخ':e.message}
   }
  }
 }
 window.showDelivery=renderDelivery
 async function readDelivery(token,host){
  const response=await claimPost({token})
  if(!response.ok){const e=Error((await response.json().catch(()=>({}))).message||'');e.final=response.status===404||response.status===410||response.status===429;throw e}
  const order=(await response.json()).orders[0]
  if(host.dataset.rendered!==order.id+':'+order.status+':'+order.manual||!host.querySelector('h3')){renderDelivery(host,order,token);host.dataset.rendered=order.id+':'+order.status+':'+order.manual}
  return order.status
 }
 window.watchDelivery=async(token,host,delay=6000)=>{
  if(!host?.isConnected||(host.ownerDocument!==document&&!host.ownerDocument.defaultView?.frameElement?.isConnected))return
  if(document.hidden){
   document.addEventListener('visibilitychange',()=>window.watchDelivery(token,host,delay),{once:true})
   return
  }
  try{
   const status=await readDelivery(token,host)
   if(status!==0&&status!==2)return
  }catch(e){if(e.final){host.textContent=e.message;return}host.textContent='تعذر تحديث الطلب، نعيد المحاولة…'}
  setTimeout(()=>window.watchDelivery(token,host,Math.min(delay*1.5,30000)),delay+Math.random()*1500)
 }
 // a delivery link: https://fushar-sa.com/#t=<token> (the token stays in the fragment, never sent as a URL)
 {const m=/^#t=([A-Za-z0-9_-]{43})$/.exec(location.hash)
  if(m){
   history.replaceState(null,'',location.pathname+location.search)
   const dlg=document.createElement('dialog')
   dlg.style.cssText='width:min(560px,94vw);max-height:90vh;overflow:auto;padding:20px;border-radius:20px;border:1px solid #ffffff24;background:#131124;color:#F8F7FF'
   const host=document.createElement('div');host.setAttribute('aria-live','polite');host.textContent='جارٍ تحميل الطلب…'
   const close=document.createElement('button');close.type='button';close.textContent='إغلاق';close.style.cssText='margin-top:12px;padding:10px 16px;border-radius:12px;border:1px solid #ffffff30;background:transparent;color:inherit;font:inherit'
   close.onclick=()=>dlg.close()
   dlg.append(host,close);document.body.append(dlg);dlg.showModal()
   window.watchDelivery(m[1],host)
  }}
 let receiptRequest=0;
 receipts.ontoggle=async()=>{
  const request=++receiptRequest;
  receipts.querySelectorAll('.receipt').forEach(r=>r.remove())
  if(!receipts.open)return
  let orders=[]
  const message=document.createElement('p')
  message.className='receipt fs-loading';message.role='status';message.textContent='جارٍ تحميل الطلبات…';receipts.append(message)
  try{
   const r=await claimPost({})
   if(!r.ok)throw Error()
   orders=(await r.json()).orders
   if(!Array.isArray(orders))throw Error()
  }catch{message.classList.replace('fs-loading','fs-error');message.textContent='تعذّر تحميل الطلبات. أعد فتح القائمة للمحاولة.';return}
  if(request!==receiptRequest||!receipts.open)return
  message.remove()
  if(!orders.length)receipts.insertAdjacentHTML('beforeend','<p class="receipt">ما عندك طلبات محفوظة على هذا الجهاز. افتح رابط الاستلام اللي وصلك.</p>')
  for(const order of orders){
   const row=document.createElement('div')
   row.className='receipt fs-order-history'
   receipts.append(row)
   renderDelivery(row,order,null)
  }
 }

}

// Rank after admin edits without changing the stored index mapping.
const ranked=P.map(p=>{
 const score=s=>!s.soon&&Number.isFinite(s.r)&&s.r>0&&s.r<=10?s.r:0;
 p.shows.sort((a,b)=>score(b)-score(a));
 return p.shows.filter(score).slice(0,4).map(s=>({p,s}));
});
const ALL=[0,1,2,3].flatMap(i=>ranked.map(group=>group[i]).filter(Boolean));
if(!ALL.length) P.forEach(p=>p.shows.forEach(s=>{if(!s.soon)ALL.push({p,s})}));
const M=ALL.length;

/* ---------- hero poster wall ---------- */
{const w=$('#pwall'),L=ALL.map(o=>poster(o.p,o.s)),n=L.length,C=innerWidth<700?7:9;
 for(let c=0;c<C;c++){const col=document.createElement('div');col.className='pcol'+(c%2?' dn':'');col.style.setProperty('--d',(60+(c*7)%23)+'s');
  const l=[];for(let k=0;k<6;k++)l.push(L[(c*5+k*3)%n]);[...l,...l].forEach((src,k)=>{const i=new Image(300,450);i.alt='';i.decoding='async';i.loading=k<6?'eager':'lazy';if(!c&&!k)i.fetchPriority='high';const sm=src.replace(/-poster\.webp(?=\?|$)/,'-poster-s.webp');if(sm!==src)i.onerror=()=>{i.onerror=null;i.src=src};col.append(i);i.src=sm});w.append(col)}}
/* ---------- wall: scroll-linked opposing rows ---------- */
{const rows=[...document.querySelectorAll('.row')],half=Math.ceil(M/2);
 rows.forEach((row,ri)=>{const set=ALL.slice(ri?half:0,ri?M:half);let html='';
   for(let c=0;c<3;c++)html+=set.map(o=>`<button class="tile fs-card fs-hover fs-transition fs-shadow" type="button"  data-p="${o.p.id}" data-s="${o.s.s}" data-t="${esc(o.s.t)}" ${c!==1?'tabindex="-1" aria-hidden="true"':`aria-label="${esc(o.s.t)}"`}><img alt="" loading="lazy" decoding="async" width="300" height="450" ${(u=>{const m=u.replace(/-poster\.webp(?=\?|$)/,'-poster-s.webp');return m!==u?`srcset="${m} 300w, ${u} 720w" sizes="(max-width:700px) 118px, 170px" `:''})(poster(o.p,o.s))}src="${poster(o.p,o.s)}"></button>`).join('');
   row.innerHTML=html});
 window.fusharRatings=Object.fromEntries(P.flatMap(p=>p.shows.map(s=>[s.t,s.r])))
 const sec=$('#wall');let paused=false
 for(const event of ['mouseenter','touchstart','focusin'])sec.addEventListener(event,()=>paused=true,{passive:true})
 for(const event of ['mouseleave','touchend','touchcancel','focusout'])sec.addEventListener(event,()=>paused=false,{passive:true})
 let W=[],drift=0,lastT=0,vis=false,run=false,mt=0;const meas=()=>{W=rows.map(r=>r.scrollWidth/3)};
 const wrap=(v,w)=>w?((v%w)+w)%w-w/2:0;
 const paint=()=>{const off=0;rows.forEach((r,i)=>r.style.transform=`translate3d(calc(-33.333% + ${wrap((off+drift)*r.dataset.dir,W[i])}px),0,0)`)};
 const upd=t=>{if(!vis){run=false;lastT=0;return}if(lastT&&!paused)drift+=Math.min(64,t-lastT)*.04;lastT=t;if(t-mt>1000){mt=t;meas()}paint();requestAnimationFrame(upd)};
 if(!RM){meas();addEventListener('resize',meas);
  const startRun=()=>{if(!run&&vis){run=true;requestAnimationFrame(upd)}};
  if('IntersectionObserver' in window)new IntersectionObserver(es=>{vis=es.some(e=>e.isIntersecting);startRun()},{rootMargin:'200px 0px'}).observe(sec);else{vis=true;startRun()}}
 }

/* ---------- YouTube perks (used by the product page) ---------- */
const ytF=publicData.benefits?.map(b=>[esc(b.title),esc(b.text)])??[
 ['بدون إعلانات','مع بريميوم ما تحتاج تضغط «تخطّي» لإعلانات يوتيوب. رعايات صانع المحتوى داخل الفيديو ممكن تبقى.','<path d="M3 7h18v10H3z"/><path d="M4 20L20 4"/>'],
 ['تحميل','نزّل المقاطع وشاهدها بدون نت.','<path d="M12 4v11m-5-5l5 5 5-5M5 20h14"/>'],
 ['تشغيل بالخلفية','اقفل الشاشة والصوت يكمل.','<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M10 9l5 3-5 3z"/>'],
 ['يوتيوب ميوزك','موسيقى بدون إعلانات معاه.','<circle cx="8" cy="17" r="3"/><circle cx="18" cy="15" r="3"/><path d="M11 17V5l10-2v12"/>']];

/* ---------- steps: sticky stacking ---------- */
{const sec=$('#stack'),cards=[...sec.querySelectorAll('.scard')],n=cards.length;let tk=false;
 const upd=()=>{tk=false;const r=sec.getBoundingClientRect(),p=Math.min(1,Math.max(0,-r.top/Math.max(1,r.height-innerHeight)));
   cards.forEach((c,i)=>{const tg=1-(n-1-i)*.04,t=Math.min(1,Math.max(0,(p-i/n)/(1-i/n)));c.style.transform=`scale(${1+(tg-1)*t})`})};
 if(!RM){addEventListener('scroll',()=>{if(!tk){tk=true;requestAnimationFrame(upd)}},{passive:true});upd()}}

{const pm=$('#poem');if(pm&&!RM&&'IntersectionObserver' in window){document.documentElement.classList.add('pm');
 const go=()=>{new IntersectionObserver(es=>es.forEach(e=>pm.classList.toggle('on',e.isIntersecting)),{threshold:.3}).observe(pm)};go()}}
{const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('on');io.unobserve(e.target)}}),{threshold:.45});
 document.querySelectorAll('.scard').forEach(c=>io.observe(c))}
{const sl=document.querySelector('.scard .slip'),c=sl&&sl.closest('.scard');if(c&&!RM&&'IntersectionObserver' in window){sl.classList.add('rp');
 new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting){c.classList.remove('on');sl.classList.remove('on2')}else if(e.intersectionRatio>=.45){c.classList.add('on');sl.classList.add('on2')}}),{threshold:[0,.45]}).observe(c)}}
{const v=$('#howv'),b=$('#snd');v.preload='none';{const ld=()=>{if(!v.src){v.poster=AS('how-poster.jpg');v.src=AS('how.mp4')}};if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();ld()}},{rootMargin:'500px 0px'});io.observe(v)}else ld()}
 new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){if(!RM)v.play().catch(()=>{})}else v.pause()}),{threshold:.4}).observe(v);
 b.onclick=()=>{v.muted=!v.muted;b.setAttribute('aria-pressed',!v.muted);b.lastElementChild.textContent=v.muted?'شغّل الصوت':'اكتم الصوت';if(!v.muted){v.currentTime=0}if(v.paused)v.play().catch(()=>{})}}
/* ---------- finale: wordmark rise + magnetic CTA ---------- */
{const p=$('#pop');p.onload=()=>p.hidden=false;{const ld=()=>{p.src=AS('popcorn.jpg')},f=document.querySelector('.finale');if(f&&'IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();ld()}},{rootMargin:'600px 0px'});io.observe(f)}else ld()}
 const w=$('#word'),fin=$('.finale');let tk=false;
 const upd=()=>{tk=false;const r=fin.getBoundingClientRect(),x=Math.min(1,Math.max(0,(innerHeight-r.top)/(r.height+innerHeight*.2)));w.style.setProperty('--wy',(12-x*12)+'%')};
 if(!RM){addEventListener('scroll',()=>{if(!tk){tk=true;requestAnimationFrame(upd)}},{passive:true});upd()}
 if(!RM&&matchMedia('(hover:hover) and (pointer:fine)').matches){const m=$('.mag');
   m.addEventListener('pointermove',e=>{const r=m.getBoundingClientRect();m.style.transform=`translate(${(e.clientX-r.left-r.width/2)*.3}px,${(e.clientY-r.top-r.height/2)*.4}px)`});
   m.addEventListener('pointerleave',()=>m.style.transform='')}}

/* ============ SHOP: product cards, cart, in-site checkout ============ */
{
for(const [k,product] of Object.entries(publicData.products)){
 const index=Number(k)
 if(index===Object.keys(CONFIG.plans).indexOf('fushartv'))continue
 if(index>=5){
  if(index<Object.keys(CONFIG.plans).length)continue
  const id='custom'+k
  CONFIG.plans[id]=(CONFIG.plans.fushartv||CONFIG.plans.netflix).map(x=>({d:x.d,m:x.m,price:null}))
  P[index]={id,shows:[]}
 }
 if(P[index])Object.assign(P[index],{name:product.name,c:product.color,info:product})
}
Object.values(CONFIG.plans).forEach((plans,i)=>plans.forEach((plan,j)=>plan.price=publicData.prices[i]?.[j]??null));
const SP=P.map(p=>({...p,plans:CONFIG.plans[p.id]||[]}));
const sel={},cart=[];let pay='apple';
const best=p=>Math.max(0,p.plans.findIndex(x=>x.best));
const posters=p=>p.shows.slice(0,3).map(s=>AS(p.id+'/'+s.s+'-poster.jpg'));

const priceH=(p,i)=>{const x=p.plans[i];return x&&x.price!=null?`<div class="pr2"><b>${fa(x.price)}</b>ريال</div>`:`<div class="pr2 ask"><b>${p.soon?'قريبًا':'السعر عند الطلب'}</b></div>`};
const buyBtn=(p,i,c='',pg='')=>{const x=p.plans[i];return x&&x.price!=null?`<button type="button" class="btn ${c}" data-buy="${p.id}"${pg}>أضف للسلة</button>`:`<span class="btn ghost off ${c}" aria-disabled="true">السعر قريب</span>`};
const cinema={
 netflix:['NETFLIX','كل حلقة تغيّر حساباتك','من مختبر والتر وايت إلى ألعاب البقاء','تابع تحوّل مدرّس كيمياء في Breaking Bad، أو جرّب تحل لغز اختفاء ويل مع أصدقائه في Stranger Things. وإذا ودّك بتحدّي، اختر لاعبك في Squid Game وشوف كم جولة يصمد.', ['squidgame','breakingbad','strangerthings']],
 shahid:['شاهد','حكايات من قلب الحارة','من بيوت الرياض إلى طرق المطاردة','عيش تفاصيل الحارة مع عزيزة في شارع الأعشى، وارجع مع عائلة الطيان لأيام العاصوف. وإذا تغيّر مزاجك، ادخل في مطاردة رشاش على طرق الصحراء.', ['alaasha','rashash','alasouf']],
 osn:['OSN+','صراع على العرش والبقاء','تاج واحد وعائلات ما تعرف الهدنة','ابدأ مع آل تارغاريان في House of the Dragon، ثم تابع صراع البيوت في Game of Thrones. ولتجربة مختلفة، رافق جول وإيلي في رحلتهم عبر عالم The Last of Us.', ['got','tlou','hotd']],
 prime:['prime video','مغامرات خارج المألوف','وش ينتظرك برا الملجأ؟','اكتشف مع لوسي وش صار للعالم في Fallout، أو تتبّع أول خيط في قضية جاك ريتشر. وإذا تحب الفانتازيا، ارجع للأرض الوسطى مع غالادريال في The Rings of Power.', ['fallout','reacher','ringsofpower']],
 youtube:['YouTube Premium','مقاطعك وموسيقاك بلا إعلانات','من تحديات دحومي إلى رحلات ريان','تابع دحومي 999 وعبدالله OG وريان مجرم قيمز بدون إعلانات. حمّل حلقاتك قبل السفر، أو اقفل الشاشة وخلّ الصوت يكمل. ويشمل اشتراكك YouTube Music Premium.',[]]
};
const coverArt=p=>{
 const c=cinema[p.id];
 if(p.info?.image)return '<img class="ownArt fs-product-image" alt="" loading="lazy" decoding="async" src="'+esc(p.info.image)+'">';
 if(!c)return '';
 if(p.id==='youtube')return `<span class="creatorWall" aria-hidden="true">${['yt-rayan.jpg','yt-og.jpg','yt-d7oomy.jpg'].map(file=>`<span><img src="${esc(AS(file))}" alt="" loading="lazy" decoding="async"></span>`).join('')}</span>`;
 return '<span class="filmArt" aria-hidden="true">'+c[4].map(id=>'<img alt="" loading="lazy" src="'+esc((u=>u.replace(/-poster\.webp(?=\?|$)/,'-poster-s.webp'))(AS(p.id+'/'+id+'-poster.jpg')))+'">').join('')+'</span>'
};
const card=(p,k)=>{
 const i=sel[p.id]??best(p), available=p.plans.some(x=>x.price!=null);
 if(p.info?.state==='hidden')return '';const label=p.info?.name||['NETFLIX','شاهد','OSN+','prime video','YouTube'][k]||p.name;
 const offer=publicData.offers[k]
 const offerText=offer&&offer.start<=publicData.today&&offer.end>=publicData.today?'خصم '+fa(+offer.percent)+'٪ عند الدفع · ':''
 return `<article class="option fs-product-card fs-platform-card fs-card" data-pid="${p.id}" style="order:${Number(p.info?.rank??k)};--c:${p.c};--idx:${k}">
 <button class="visual fs-product-image" data-open="${p.id}" aria-label="تفاصيل ${esc(p.name)}">${coverArt(p)}${p.info?.image?'':`<span class="word" dir="auto">${esc(cinema[p.id]?.[0]||label)}</span>`}</button>
 <div class="description fs-product-description"><div class="titlebar"><h3><bdi>${esc(p.name)}</bdi></h3><button class="read" data-open="${p.id}">التفاصيل ‹</button></div>
 <p>${offerText}${esc(p.info?.description||cinema[p.id]?.[1]||p.name)}</p></div>
 <div class="seg2 fs-product-options" style="--d:${i}" role="group" aria-label="مدة اشتراك ${p.name}">${p.plans.map((pl,j)=>`<button data-p="${p.id}" data-di="${j}" aria-pressed="${i===j}">${pl.d}${available?'<strong>'+fa(pl.price)+' ريال</strong>':''}</button>`).join('')}</div>
 <div class="actionRow">${available?priceH(p,i)+buyBtn(p,i,'add2'):'<div class="pr2 ask"><b>السعر قريبًا</b></div><button class="btn ghost" data-open="'+p.id+'">عن الباقة</button>'}</div></article>`}
const grid=$('#shopGrid');grid.innerHTML=SP.map(card).join('');
{const FTV={id:'fushartv',name:'فشار TV',c:'#DAFF55',shows:[{s:'hotd'},{s:'got'},{s:'tlou'}],plans:CONFIG.plans.fushartv||[]};{const fi=Object.keys(CONFIG.plans).indexOf('fushartv');if(fi>=0&&!SP[fi])SP[fi]=FTV;else SP.push(FTV)}
/* products added from the admin (custom ids) get their own section below the packages */
SP.forEach(p=>{if(/^custom\d+$/.test(p.id))p.extra=true});
 const LOGO='<svg viewBox="0 0 200 200" aria-hidden="true"><g transform="rotate(-12 100 100)" fill="#DAFF55"><circle cx="70" cy="70" r="42"/><circle cx="130" cy="70" r="42"/><circle cx="70" cy="130" r="42"/><circle cx="130" cy="130" r="42"/><circle cx="100" cy="100" r="45"/></g><path d="M86 70 Q86 60 95 65 L133 92 Q141 100 133 108 L95 135 Q86 140 86 130 Z" fill="#131124"/></svg>';
 const D=[
  {t:'شهر',sh:'جرّب فشار TV شهر كامل: قنوات مباشرة، ومباريات، وأفلام ومسلسلات على جوالك وتلفزيونك.',
   d:'باقة الشهر تعطيك فشار TV كامل لمدة 30 يوم: القنوات المباشرة، وبثوث المباريات، ومكتبة الأفلام والمسلسلات. مناسبة لو تبي تجرّب الخدمة على أجهزتك.',k:['breakingbad','tt0111161','tt7366338']},
  {t:'3 أشهر',sh:'90 يوم من البث المباشر والمباريات والمكتبة كاملة.',
   d:'ثلاثة أشهر من فشار TV بدون ما تفكّر بالتجديد كل شهر. تغطي جزء كبير من موسم المباريات، وتلحق فيها على المسلسلات الجديدة أول بأول.',k:['got','tt0068646','tt0141842']},
  {t:'6 أشهر',sh:'نص سنة كاملة: قنوات ومباريات وأفلام ومسلسلات، وتحديثات المكتبة مستمرة.',
   d:'ستة أشهر من فشار TV على كل أجهزتك: جوال، وتلفزيون ذكي، وApple TV، وأندرويد. المكتبة تتحدّث باستمرار، والقنوات والمباريات شغّالة طول المدة.',k:['tt2560140','tt0468569','tt0071562']},
  {t:'12 شهر',sh:'سنة كاملة: كل القنوات والمباريات والمكتبة، على كل أجهزتك.',
   d:'باقة السنة في فشار TV: 12 شهر من القنوات المباشرة، وكل بثوث المباريات، ومكتبة الأفلام والمسلسلات كاملة. اشترك مرة وحدة، وانسَ التجديد سنة كاملة.',k:['tt1475582','tt0167260','tt0108052']},
  {t:'سنة + 3 أشهر مجانًا',sh:'تدفع سنة، وتاخذ 15 شهر: 3 أشهر هدية فوق باقة السنة، بكل القنوات والمباريات والمكتبة.',
   d:'باقة السنة مع 3 أشهر مجانًا: 15 شهر من فشار TV بدفعة وحدة. القنوات المباشرة، وبثوث المباريات لموسم كامل وأكثر، ومكتبة الأفلام والمسلسلات كاملة، على جوالك وتلفزيونك وApple TV وأندرويد. اشترك مرة وحدة، وانسَ التجديد 15 شهر.',k:['tt3032476','tt0306414','tt11126994']}];
 const stockFor=i=>publicData.availability[Object.keys(CONFIG.plans).indexOf('fushartv')+'-'+i];
 const stockLabel=i=>stockFor(i)===0?'تسليم يدوي':Number.isFinite(stockFor(i))?(stockFor(i)<=5?'متبقي '+fa(stockFor(i)):'متاح'):'';
 const mp=FTV.plans[0]?.price;
 const planImages = {
   1: '1-months-projector.webp',
   3: '3-months-projector.webp',
   6: '6-months-projector.webp',
   12: '12-months-projector.webp',
   15: '15-months-projector.webp',
 };
 const art = (i, big) => {
   const image = planImages[FTV.plans[i].m];
   if (!image) return '<span class="ftv-art" aria-hidden="true"></span>';
   const loading = big ? '' : ' loading="lazy"';
   const base='/assets/ftv/plans/'+image.slice(0,-5)
   const sizes=big?'(max-width: 600px) 92vw, 480px':'(max-width: 600px) 72vw, 270px'
   return `<span class="ftv-art"><img class="ftv-plan-cover" alt="" width="1080" height="1080" decoding="async"${loading} src="${base}.webp" srcset="${base}-720.webp 720w, ${base}.webp 1080w" sizes="${sizes}"></span>`;
 };
 const old=i=>{const x=FTV.plans[i];return mp!=null&&x.price!=null&&x.m>1?mp*x.m:null};
 const OFF=(()=>{const o=publicData.offers?.[5];return o&&o.start<=publicData.today&&o.end>=publicData.today&&+o.percent>0?+o.percent:0})();
 const sale=i=>{const x=FTV.plans[i];return x.price==null?null:OFF?Math.round(x.price*(100-OFF))/100:x.price};
 const pmo=i=>{const x=FTV.plans[i];return x.price!=null&&x.m?Math.round(x.price/x.m*10)/10:null};
 const BEST=(()=>{const g=FTV.plans.findIndex(x=>x.m===15&&x.price!=null);if(g>=0)return g;let b=-1;FTV.plans.forEach((x,i)=>{if(x.price!=null&&(b<0||x.price/x.m<FTV.plans[b].price/FTV.plans[b].m))b=i});return b<0?FTV.plans.findIndex(x=>x.m===12):b})();const GIFT=FTV.plans.findIndex(x=>x.m===15);const TT=i=>'<bdi>فشار TV</bdi> – '+D[i].t;
 $('#ftvPk').innerHTML=FTV.plans.map((x,i)=>`<div class="s-product-card-entry s-product-card-vertical ftv-card fs-plan-card fs-product-card fs-card fs-gradient fs-shadow fs-transition${OFF&&x.price!=null?' s-product-card-promotion':''}" data-ftv="${i}">${OFF&&x.price!=null?`<span class="s-product-card-promotion-title fs-badge">خصم ${fa(OFF)}٪</span>`:''}${i===BEST?'<span class="ftv-badge">الأوفر</span>':i===GIFT?'<span class="ftv-badge gift">+٣ أشهر هدية</span>':''}
  <button type="button" class="s-product-card-image fs-product-image" data-ftvo="${i}" aria-label="تفاصيل فشار TV ${D[i].t}">${art(i)}</button>
  <div class="s-product-card-content"><div class="s-product-card-content-main"><h3 class="s-product-card-content-title fs-product-card__title"><button type="button" data-ftvo="${i}">${TT(i)}</button></h3><p class="s-product-card-content-subtitle fs-product-description">${D[i].sh}</p>${stockLabel(i)?`<small class="ftv-stock">${stockLabel(i)}</small>`:''}</div>
  <div class="s-product-card-content-sub">${x.price!=null?(OFF?`<span class="s-product-card-sale-price"><b data-sar="${sale(i)}">${storeUI.money(sale(i))}</b></span><span class="s-product-card-regular-price" title="السعر قبل الخصم">${fa(x.price)}</span><span class="s-product-card-saving">وفّر ${fa(Math.round((x.price-sale(i))*100)/100)} ريال</span>`:`<span class="s-product-card-sale-price"><b data-sar="${x.price}">${storeUI.money(x.price)}</b></span>${old(i)?`<span class="s-product-card-old" data-sar="${old(i)}" title="مقارنة بالاشتراك الشهري">${storeUI.money(old(i))}</span>`:''}`)+`<span class="pm">${x.m>1?'يعادل '+'<bdi data-sar="'+(sale(i)/x.m)+'">'+storeUI.money(sale(i)/x.m)+'</bdi> بالشهر':'جرّب الخدمة'}</span>`:'<span class="s-product-card-sale-price"><b style="font-size:16px">السعر قريبًا</b></span>'}</div>
  ${x.m>1&&x.price!=null?`<div class="daily">${(()=>{if(!mp||!(old(i)>sale(i)))return '';const raw=x.m-sale(i)/mp;if(raw<0.75)return '';const n=raw>=4?Math.floor(raw):Math.round(raw);return (n<=1?'وفّر شهر مجاناً':n===2?'وفّر شهرين مجاناً':raw>=4?'وفّر +'+fa(n)+' أشهر مجاناً':'وفّر '+fa(n)+' أشهر مجاناً')+' · '})()}<bdi data-sar="${sale(i)/[30,90,180,365,455][i]}">${storeUI.money(sale(i)/[30,90,180,365,455][i])}</bdi> باليوم</div>`:''}
  <div class="s-product-card-content-footer">${x.price!=null?`<button type="button" class="btn s-add-product-button-main s-button-btn s-button-primary s-button-solid" data-buy="fushartv" data-di="${i}">أضف للسلة</button>`:'<span class="btn ghost off" aria-disabled="true">قريبًا</span>'}<button type="button" class="more" data-ftvo="${i}">التفاصيل</button></div></div></div>`).join('');
 /* sheet */
 const sh=document.createElement('dialog');sh.className='ftv-sh fs-modal fs-product-layout';sh.id='ftvSh';sh.setAttribute('aria-labelledby','ftvShT');
 const CART='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/><circle cx="10" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/></svg>';
 const WAL='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3"/><path d="M21 9h-6a3 3 0 0 0 0 6h6z"/></svg>';
 sh.innerHTML=`<div class="sh-w"><button type="button" class="sh-x" aria-label="إغلاق">×</button><div class="sh-art fs-product-image"></div><div class="sh-b" tabindex="-1"><div class="sh-k" id="ftvShK"></div><h3 id="ftvShT"></h3><div class="plan-tabs fs-product-options" role="radiogroup" aria-label="المدة">${FTV.plans.map((p,i)=>`<button type="button" role="radio" data-sd="${i}">${esc(p.d)}</button>`).join('')}</div><p class="sh-d"></p>
  <h4>وش تحصل</h4><ul class="sh-inc"><li><bdi>+٤٨</bdi> ألف قناة مباشرة</li><li>بثوث المباريات مباشرة</li><li><bdi>+٣٣</bdi> ألف فيلم</li><li><bdi>+١٤</bdi> ألف مسلسل</li><li>جودة تصل إلى 8K</li><li>جوال، وتلفزيون، وApple TV، وأندرويد</li></ul>
  <h4>كيف يوصلك</h4><ol class="sh-how"><li>تضيف الباقة للسلة وتدفع من هنا.</li><li>توصلك بيانات الاشتراك وطريقة التشغيل على جهازك.</li><li>تفتح التطبيق وتبدأ تتفرّج.</li></ol></div>
  <section class="sh-buy" aria-label="الشراء"><div class="sh-row"><div class="sh-sel"><small id="ftvShS"></small><div class="sh-price"><span class="s-product-card-sale-price"><b></b> ريال</span><s></s></div></div>
   <salla-quantity-input class="s-quantity-input fs-cart-quantity"><div class="s-quantity-input-container"><button type="button" class="s-quantity-input-button s-quantity-input-decrease-button" aria-label="أنقص">−</button><input class="s-quantity-input-input" value="1" readonly inputmode="numeric" aria-label="الكمية"><button type="button" class="s-quantity-input-button s-quantity-input-increase-button" aria-label="زد">+</button></div></salla-quantity-input></div>
   <div class="s-add-product-button-with-apple-pay sh-btns"><button type="button" class="s-add-product-button-main" data-a="add">${CART}أضف للسلة</button><button type="button" class="s-add-product-button-buy-now" data-a="buy">${WAL}اشترِ الآن</button></div><p class="ftv-assure">تسليم فوري · ضمان كامل المدة · دعم واتساب</p></section></div>`;
 document.body.appendChild(sh);let si=0,sq=1;
 const fill=()=>{const x=FTV.plans[si];sh.querySelector('.sh-art').innerHTML=art(si,true);sh.querySelector('#ftvShT').innerHTML=TT(si);sh.querySelector('.sh-d').textContent=D[si].d;sh.querySelector('#ftvShK').innerHTML=(si===BEST?'<span class="b">الأوفر</span>':si===GIFT?'<span class="b g">+٣ أشهر هدية</span>':'')+(x.price!=null&&OFF?'<span class="b">خصم '+fa(OFF)+'٪ · '+fa(sale(si))+' ريال بدل '+fa(x.price)+'</span>':'')+(x.price!=null?'<span>'+(x.m>1?'يعادل '+fa(Math.round(sale(si)/x.m*10)/10)+' ريال بالشهر':'جرّب الخدمة شهر')+'</span>':'');
  sh.querySelectorAll('[data-sd]').forEach((b,j)=>b.setAttribute('aria-checked',j===si));sh.querySelector('#ftvShS').innerHTML=TT(si)+(sq>1?' × '+fa(sq):'');sh.querySelector('.sh-price b').textContent=x.price!=null?fa(x.price*sq):'—';sh.querySelector('.sh-price s').textContent=old(si)?fa(old(si)*sq):'';sh.querySelector('.s-quantity-input-input').value=sq;sh.querySelectorAll('[data-a]').forEach(b=>b.disabled=x.price==null||sq>9)};
 const addQ=()=>{const x=FTV.plans[si];if(x.price==null||sq>9)return;window.fusharTrack?.('add_to_cart',{value:sale(si)*sq,items:[{item_id:'fushartv-'+si,item_name:'فشار TV '+x.d,price:sale(si),quantity:sq}]});const ex=cart.find(y=>y.id==='fushartv'&&y.d===x.d);if(ex)ex.q=Math.min(9,ex.q+sq);else cart.push({id:'fushartv',name:'فشار TV',c:FTV.c,d:x.d,price:x.price,img:posters(FTV)[0]||'',q:Math.min(9,sq)});render()};
 const openS=i=>{si=i;sq=1;fill();sh.showModal();sh.querySelector('.sh-b').focus({preventScroll:true});sh.scrollTop=0};
 sh.addEventListener('click',e=>{if(e.target===sh||e.target.closest('.sh-x')){sh.close();return}
  const d=e.target.closest('[data-sd]');if(d){si=+d.dataset.sd;fill();return}
  if(e.target.closest('.s-quantity-input-increase-button')){sq=Math.min(9,sq+1);fill();return}
  if(e.target.closest('.s-quantity-input-decrease-button')){sq=Math.max(1,sq-1);fill();return}
  const a=e.target.closest('[data-a]');if(!a)return;
  if(a.dataset.a==='add'){const src=sh.querySelector('.sh-art .ftv-art'),r=src.getBoundingClientRect(),c=document.createElement('div');c.className='fly2 fly3';c.innerHTML=src.outerHTML;addQ();sh.close();
   const bump=()=>{const b=$('#cartBtn');b.classList.remove('bump');void b.offsetWidth;b.classList.add('bump');const t=CT().id==='cbGo'?null:document.getElementById('toast2');if(t){t.textContent='انضاف للسلة ✓';t.classList.add('on');setTimeout(()=>t.classList.remove('on'),1800)}};
   if(RM){bump();return}
   const tg=CT().getBoundingClientRect();Object.assign(c.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});document.body.appendChild(c);
   requestAnimationFrame(()=>requestAnimationFrame(()=>{c.style.transform=`translate(${tg.left+tg.width/2-r.left-r.width/2}px,${tg.top+tg.height/2-r.top-r.height/2}px) scale(${36/r.width}) rotate(-12deg)`;c.style.opacity='.35'}));
   setTimeout(()=>{c.remove();bump()},820);return}
  if(a.dataset.a==='buy'){addQ();sh.close();openC(true);return}
 });
 document.addEventListener('click',e=>{const o=e.target.closest('[data-ftvo]');if(o){e.preventDefault();openS(+o.dataset.ftvo);return}if(e.target.closest('[data-ftvgo]'))document.getElementById('shop').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})})}
const setDur=(id,i)=>{sel[id]=i;const p=SP.find(p=>p.id===id),el=grid.querySelector(`[data-pid="${id}"]`);
  el.querySelector('.seg2').style.setProperty('--d',i);el.querySelectorAll('.seg2 button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
  if(p.plans[i].price==null)return;el.querySelector('.actionRow .btn').outerHTML=buyBtn(p,i,'add2');el.querySelector('.pr2').outerHTML=priceH(p,i);if(!RM)el.querySelector('.pr2').classList.add('roll')};
const syncN=()=>document.querySelectorAll('#ppage [data-n]').forEach(n=>n.textContent=fa(cnt()));
let step=1;
const total=()=>cart.reduce((s,x)=>s+(x.price||0)*(x.q||1),0);
const cnt=()=>cart.reduce((s,x)=>s+(x.q||1),0);
storeUI.digitsLabel=s=>String(s).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)&15))
const LS={get:k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
{const sv=LS.get('fashar-cart');if(Array.isArray(sv))sv.forEach(x=>{const p=SP.find(p=>p.id===x.id),pl=p&&p.plans.find(y=>y.d===storeUI.digitsLabel(x.d));if(pl&&pl.price!=null&&p.info?.state!=='hidden')cart.push({id:p.id,name:p.name,c:p.c,d:pl.d,price:pl.price,img:posters(p)[0]||'',q:Math.min(9,Math.max(1,x.q|0))})})}
const urlCoupon=(()=>{try{const c=(new URLSearchParams(location.search).get('code')||new URLSearchParams(location.search).get('coupon')||'').trim().toUpperCase();if(/^[A-Z0-9_-]{2,24}$/.test(c)){sessionStorage.setItem('fs-coupon',c);return c}return sessionStorage.getItem('fs-coupon')||''}catch(e){return ''}})()
let cartKey=sessionStorage.getItem('cartKey')||crypto.randomUUID()
sessionStorage.setItem('cartKey',cartKey)
let cartQueue=Promise.resolve(),cartWriteTimer,lastCartPayload
function trackCart(){
 const items=cart.map(x=>({id:SP.findIndex(p=>p.id===x.id),d:CONFIG.plans[x.id].findIndex(p=>p.d===x.d),q:x.q}))
 const payload=JSON.stringify({items,key:cartKey})
 clearTimeout(cartWriteTimer)
 if(payload===lastCartPayload||(!items.length&&lastCartPayload===undefined))return
 cartWriteTimer=setTimeout(()=>{
  if(payload===lastCartPayload)return
  lastCartPayload=payload
  cartQueue=cartQueue.then(async()=>{
   const response=await fetch('/api/cart',{method:'POST',headers:{'X-Fushar':'1'},body:payload,keepalive:true})
   if(!response.ok&&lastCartPayload===payload)lastCartPayload=undefined
  }).catch(()=>{if(lastCartPayload===payload)lastCartPayload=undefined})
 },350)
}
const render=()=>{trackCart();const n=cnt(),t=total(),m=PAYM.find(m=>m.k===pay);LS.set('fashar-cart',cart.map(x=>({id:x.id,d:x.d,q:x.q})));
  $('#cartN').textContent=fa(n);$('#cbN').textContent=fa(n);$('#cbT').textContent=storeUI.money(t);$('#cbar').classList.toggle('on',n>0);cbHop(n);
  syncN()};
let cbPrev=null,cbTm;const cbHop=n=>{const b=$('#cbar');if(cbPrev!==null&&n>cbPrev){b.classList.remove('hop');void b.offsetWidth;b.classList.add('hop','say');if(!RM){const r=document.createElement('span');r.className='ripple';b.appendChild(r);setTimeout(()=>r.remove(),950)}clearTimeout(cbTm);cbTm=setTimeout(()=>b.classList.remove('say'),2400)}cbPrev=n};
const CT=()=>{const g=$('#cbGo');return g&&$('#cbar').classList.contains('on')&&g.offsetParent!==null?g:$('#cartBtn')};
const fly=(from)=>{if(RM||!from)return;const r=from.getBoundingClientRect(),t=CT().getBoundingClientRect(),c=document.createElement('div');c.className='fly2';
  c.innerHTML=from.innerHTML;Object.assign(c.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',background:getComputedStyle(from).backgroundColor});document.body.appendChild(c);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{c.style.transform=`translate(${t.left+t.width/2-r.left-r.width/2}px,${t.top+t.height/2-r.top-r.height/2}px) scale(${28/r.width}) rotate(-14deg)`;c.style.opacity='.3'}));
  setTimeout(()=>{c.remove();const b=$('#cartBtn');b.classList.remove('bump');void b.offsetWidth;b.classList.add('bump')},760)};
const add=(id,i,btn)=>{const p=SP.find(p=>p.id===id),x=p.plans[i];if(!x||x.price==null)return;
  const ex=cart.find(y=>y.id===id&&y.d===x.d);if(ex)ex.q=Math.min(9,ex.q+1);else cart.push({id,name:p.name,c:p.c,d:x.d,price:x.price,img:posters(p)[0]||'',q:1});
  const art=btn.closest('.option')?.querySelector('.word')||btn;if(btn.dataset.pg){render();const h=btn.textContent;btn.textContent='انضافت ✓';btn.classList.add('done');setTimeout(()=>{btn.textContent=h;btn.classList.remove('done')},1200);return}fly(art);render();
  const h=btn.textContent;btn.textContent='انضافت ✓';btn.classList.add('add2','done');setTimeout(()=>{btn.textContent=h;btn.classList.remove('done')},1200)};
{const E=SP.filter(p=>p.extra&&p.info?.state!=='hidden'&&p.plans.some(x=>x.price!=null)),sec=$('#more'),g=$('#xpG'),sh=$('#xpSh');
 const on=c=>{const n=parseInt(c.slice(1),16),l=(.299*(n>>16)+.587*(n>>8&255)+.114*(n&255))/255;return l>.6?'#131124':'#F8F7FF'};
 const artH=p=>{const im=/^(\/image\/[a-f0-9]{64}|\/assets\/[\w\/-]+\.(webp|jpe?g|png)|https:\/\/[^"'<>\s]+)$/i.test(p.info?.image||'')?p.info.image:'';return im?`<img src="${esc(im)}" alt="" loading="lazy" decoding="async">`:`<span>${esc(p.name)}</span>`};
 const from=p=>Math.min(...p.plans.filter(x=>x.price!=null).map(x=>x.price));
 const AP=publicData.appearance||{};if(sec&&g&&E.length&&AP.moreOn!=='off'){sec.hidden=false;if(typeof AP.moreTitle==='string'&&AP.moreTitle.trim())$('#xpH').textContent=AP.moreTitle.trim();
  const cardH=p=>`<article class="xp-card fs-product-card fs-card fs-shadow s-product-card-entry s-product-card-vertical" style="--c:${p.c};--on:${on(p.c)}"><div class="xp-art s-product-card-image fs-product-image">${artH(p)}</div><div class="xp-b s-product-card-content"><h3 class="s-product-card-content-title fs-product-card__title"><bdi>${esc(p.name)}</bdi></h3>${p.info?.description?`<p>${esc(p.info.description)}</p>`:'<p aria-hidden="true"></p>'}<div class="xp-from s-product-card-content-sub">يبدأ من <b>${fa(from(p))}</b> ريال</div><button type="button" class="xp-open s-button-btn s-button-primary s-button-solid" data-xp="${p.id}">عرض الباقات</button></div></article>`;
  const groups=new Map();E.slice().sort((x,y)=>(+x.info.rank||0)-(+y.info.rank||0)).forEach(p=>{const c=(p.info.category||'').trim();if(!groups.has(c))groups.set(c,[]);groups.get(c).push(p)});
  /* uncategorised products first, then one block per section the owner named in the admin */
  g.innerHTML=[...groups].sort(([a],[b])=>(a?1:0)-(b?1:0)).map(([c,ps])=>`<div class="xp-grp s-products-list fs-section">${c?`<h3 class="xp-gt s-block__title fs-section-title"><bdi>${esc(c)}</bdi></h3>`:''}<div class="xp-g fs-category-grid s-products-list s-products-list-vertical-cards">${ps.map(cardH).join('')}</div></div>`).join('');
  let cur=null,di=0;
  const fill=()=>{const p=cur,ok=p.plans.map((x,j)=>[x,j]).filter(([x])=>x.price!=null);if(!ok.some(([,j])=>j===di))di=ok[0][1];
   const a=sh.querySelector('.xp-art');a.style.setProperty('--c',p.c);a.style.setProperty('--on',on(p.c));a.innerHTML=artH(p);
   sh.querySelector('#xpShT').innerHTML='<bdi>'+esc(p.name)+'</bdi>';sh.querySelector('.xp-sd').textContent=p.info?.description||'';
   sh.querySelector('.xp-ds').innerHTML=ok.map(([x,j])=>`<button type="button" role="radio" aria-checked="${j===di}" data-xd="${j}"><span>${esc(x.d)}</span><b>${fa(x.price)} ريال</b></button>`).join('');
   };
  g.addEventListener('click',e=>{const o=e.target.closest('[data-xp]');if(!o)return;cur=SP.find(p=>p.id===o.dataset.xp);di=0;fill();sh.showModal()});
  sh.addEventListener('click',e=>{if(e.target===sh||e.target.closest('.xp-x')){sh.close();return}
   const d=e.target.closest('[data-xd]');if(d){di=+d.dataset.xd;fill();return}
   const b=e.target.closest('.xp-add');if(b&&cur){add(cur.id,di,b)}});
 }}
let opener=null;
const openC=(o,nav=true)=>{
 if(!o&&$('#co').dataset.pending)return;
 if(nav&&o&&location.hash!=='#cart')history[history.state?.overlay?'replaceState':'pushState']({cart:true},'','#cart');
 if(nav&&!o&&location.hash==='#cart'){
 if(history.state?.cart){history.back();return}
 history.replaceState(null,'','#shop');$('#shop').scrollIntoView()
 }
 const box=$('#co');
 box.classList.toggle('co',o);
 document.body.style.overflow=o||document.documentElement.classList.contains('pp-on')?'hidden':'';
 if(!o){box.close();box.replaceChildren();opener?.focus({preventScroll:true});return}
 opener=document.activeElement;
 window.openCheckout(box,{cart,SP,render,PAYM,esc,key:cartKey,coupon:urlCoupon,close:()=>openC(false),complete:()=>{
  clearTimeout(cartWriteTimer);cart.splice(0);cartKey=crypto.randomUUID();sessionStorage.setItem('cartKey',cartKey);lastCartPayload=undefined;render()
 }})
};
$('#co').addEventListener('cancel',e=>{e.preventDefault();openC(false)});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.p&&b.closest('.seg2')){if(!b.closest('#ppage'))setDur(b.dataset.p,+b.dataset.di)}
  else if(b.dataset.buy){const id=b.dataset.buy;add(id,b.dataset.di!=null?+b.dataset.di:(sel[id]??best(SP.find(p=>p.id===id))),b)}
  else if(b.id==='cartBtn'||b.id==='cbGo')openC(true);
});
render();

{let ly=scrollY;addEventListener('scroll',()=>{const y=scrollY;document.documentElement.classList.toggle('nd',y>ly&&y>200);ly=y},{passive:true})}
/* ---------- product page ---------- */
const PG=$('#ppage');let pgFrom=null,cur=null;
const ytFe=typeof ytF!=='undefined'?ytF:[];
const CK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const PLAY='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l10.5-6.5z"/></svg>';
const fromP=p=>{const ps=p.plans.filter(x=>x.price!=null).map(x=>x.price);return ps.length?`من ${fa(Math.min(...ps))} ريال`:'السعر عند الطلب'};
const optsH=(p,i)=>`<div class="opts fs-product-options" role="radiogroup" aria-label="اختر المدة">${p.plans.map((x,j)=>`<button type="button" role="radio" aria-checked="${j===i}" data-p="${p.id}" data-di="${j}"><b>${esc(x.d)}</b><span>${x.price!=null?fa(x.price)+' ريال':'السعر عند الطلب'}</span>${x.best?'<i>مقترحة</i>':''}</button>`).join('')}</div>`;
const genres=p=>[...new Set(p.shows.flatMap(s=>(s.g||'').split('·').map(t=>t.trim()).filter(Boolean)))];
const moH=p=>{const i=sel[p.id]??best(p),x=p.plans[i]||{},pr=x.price!=null?fa(x.price)+' ريال':'السعر عند الطلب',img=posters(p)[0];
  const th=img?`<img src="${esc(img)}" alt="" loading="lazy" decoding="async">`:`<span class="ytb2"></span>`;
  const S=[['اختر الباقة','اضغط على المنصة اللي تبيها، وتفتح لك صفحتها بكل التفاصيل.'],['حدد المدة','شهر أو ٣ أشهر أو سنة، وأضفها للسلة.'],['راجع سلتك','تشوف اشتراكاتك والمجموع قبل الدفع.'],['ادفع بطريقتك','اكتب جوالك وادفع بـ Apple Pay أو مدى أو فيزا أو ماستركارد أو STC Pay.'],['استلم بياناتك','يوصلك الإيميل والرمز ورقم ملفك على جوالك.']];
  return `<div class="mo" style="--c:${p.c}" data-mo>
   <div class="mph" aria-hidden="true"><div class="mscr">
    <div class="mtb"><span>فشار</span><span class="mc2">السلة <b data-mb>٠</b></span></div>
    <div class="ms on" data-k="0"><div class="mpo">${img?`<img src="${esc(img)}" alt="" loading="lazy" decoding="async">`:`<div class="smi ytb" style="position:absolute;inset:0;border-radius:0">${PLAY}</div>`}<span><i></i><bdi>${esc(p.name)}</bdi></span></div><h4>اشتراك <bdi>${esc(p.name)}</bdi></h4><span style="color:var(--mute)">${fromP(p)}</span><span class="mb" data-tap>التفاصيل</span></div>
    <div class="ms" data-k="1"><h4><bdi>${esc(p.name)}</bdi></h4><span style="color:var(--mute)">اختر المدة</span>${p.plans.map((y,j)=>`<div class="mrow${j===i?' b':''}"><b>${esc(y.d)}</b><span>${y.price!=null?fa(y.price)+' ريال':'عند الطلب'}</span></div>`).join('')}<span class="mb" data-tap>أضف للسلة</span></div>
    <div class="ms" data-k="2"><h4>سلتك</h4><div class="mit" style="--c:${p.c}">${th}<div><b><bdi>${esc(p.name)}</bdi></b><small>${esc(x.d||'')}</small></div><b>${pr}</b></div><div class="mtot"><span>المجموع</span><span>${pr}</span></div><span class="mb" data-tap>كمّل للدفع</span></div>
    <div class="ms" data-k="3"><h4>الدفع</h4><div class="mfl">05 <b>xx xxx xxxx</b></div><div class="mpg">${PAYM.map(m=>`<span class="${m.c}">${m.m.replace(/<small>.*<\/small>/,'')}</span>`).join('')}</div><span class="mb" data-tap>ادفع</span></div>
    <div class="ms" data-k="4"><div class="mdone"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="32" r="26"/><path d="M20 33l8 8 16-17"/></svg><h4>وصلت بياناتك</h4>
      <div class="mslip"><div style="--k:0"><span>الإيميل</span><b dir="ltr">•••@•••.com</b></div><div style="--k:1"><span>الرمز</span><b>••••••</b></div><div style="--k:2"><span>رقم ملفك</span><b>•</b></div></div></div></div>
    <span class="tapd"></span></div></div>
   <ol class="mcap">${S.map((c,k)=>`<li data-mk="${k}"${k?'':' class="on"'}><b>${c[0]}</b><p>${c[1]}</p><i></i></li>`).join('')}</ol></div>`};
document.addEventListener('click',event=>{
 const btn=event.target.closest('.clipBox [data-video]');if(!btn)return;
 const box=btn.closest('.clipBox'),host=box.querySelector('.viewer'),id=btn.dataset.video;
 const active=btn.getAttribute('aria-pressed')==='true';
 box.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(!active&&b===btn)));host.replaceChildren();if(active)return;
 const player=document.createElement('iframe'),link=document.createElement('a');
 player.title=btn.textContent;player.allowFullscreen=true;player.allow='autoplay; encrypted-media; picture-in-picture';player.referrerPolicy='strict-origin-when-cross-origin';
 player.src='https://www.youtube-nocookie.com/embed/'+id+'?playsinline=1&autoplay=1';
 link.href='https://www.youtube.com/watch?v='+id;link.textContent='افتح المقطع في يوتيوب';host.append(player,link)
});
const pg=p=>{const i=sel[p.id]??best(p),c=cinema[p.id],yt=p.id==='youtube';
  const ds=esc(c?.[2]||p.name);
  const long=esc(p.info?.description||c?.[3]||'اختر مدة الاشتراك المناسبة لك.');
  const inc=(yt?ytFe.map(f=>[f[0],f[1]]):[[`حساب أو ملف جاهز على <bdi>${esc(p.name)}</bdi>`,'تدخل وتبدأ تشوف على طول.'],[`مكتبة <bdi>${esc(p.name)}</bdi> كاملة`,'طول مدة اشتراكك.']])
    .concat([['بياناتك على جوالك','الإيميل والرمز ورقم ملفك.'],['المدة اللي تختارها',p.plans.map(x=>esc(x.d)).join('، ')],['دفع داخل الموقع','Apple Pay ومدى وفيزا أو ماستركارد أو STC Pay.']]);
  const G=genres(p),vibe=G.length?P.filter(x=>x.id!==p.id).flatMap(x=>x.shows.filter(s=>(s.g||'').split('·').some(t=>G.includes(t.trim()))).map(s=>({x,s}))).slice(0,8):[];
  return `<div class="pptop"><button type="button" class="btn ghost sm" data-back>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg>رجوع</button>
    <button type="button" class="btn sm" data-cart>السلة · <span data-n>${fa(cnt())}</span></button></div>
  <div class="productIntro fs-product-layout"><section class="mood" style="--c:${p.c}">
    <div class="pArt fs-product-image" aria-hidden="true">${coverArt(p)}</div>
    <div class="mc ppin"><span class="kick ap2" style="--d:.15s"><i></i>اشتراك رقمي</span>
      <h1 class="ap2" style="--d:.25s"><bdi>${esc(p.name)}</bdi></h1>
      <p class="ds ap2" style="--d:.38s">${ds}</p><p class="synopsis fs-product-description">${long}</p>
      <div class="facts ap2" style="--d:.5s"><span>توصلك البيانات على جوالك</span></div></div>
  </section>
  <div class="buy ppin ap2" style="--c:${p.c};--d:.6s" data-pid2="${p.id}"><p class="lbo">اختر مدة الاشتراك</p>${optsH(p,i)}<div class="bx">${priceH(p,i)}${buyBtn(p,i,'',' data-pg')}</div></div>
  </div>
  ${yt?`<section class="psec fs-section"><div class="clipBox"><h2>وش تبي تشوف؟</h2><p>اختر مقطعًا من قناة صاحبه. المعاينة تستخدم حسابك الحالي في يوتيوب، وقد تظهر إعلانات إذا ما كان عندك بريميوم.</p>
  <button type="button" data-video="ZsnSLJrU45g" aria-pressed="false">▶ عبدالله OG</button>
  <button type="button" data-video="cEsH9TLoV3s" aria-pressed="false">▶ دحومي 999</button>
  <button type="button" data-video="OCUsO0eugxk" aria-pressed="false">▶ مجرم قيمز</button>
  <div class="viewer"></div><p>المقاطع من قنوات أصحابها، ولا تعني توصيتهم بالمتجر.</p></div></section>`:''}
  <section class="psec fs-section" style="--c:${p.c}"><h2>عن الباقة</h2>
    <div class="pd"><div><h3>وش تشمل الباقة؟</h3><ul class="inc">${inc.map(f=>`<li>${CK}<span>${f[0]}<small>${f[1]}</small></span></li>`).join('')}</ul></div>
    <dl class="spec"><div><dt>المنصة</dt><dd><bdi>${esc(p.name)}</bdi></dd></div><div><dt>المدد</dt><dd>${p.plans.map(x=>esc(x.d)).join(' · ')}</dd></div><div><dt>السعر</dt><dd>${fromP(p)}</dd></div><div><dt>التسليم</dt><dd>على رقم جوالك</dd></div><div><dt>الدفع</dt><dd>Apple Pay · مدى · فيزا · ماستركارد · STC Pay</dd></div>${G.length?`<div><dt>التصنيفات</dt><dd>${G.map(esc).join(' · ')}</dd></div>`:''}</dl></div></section>
  <section class="psec fs-section"><h2>كيف تطلب؟</h2><p class="lead">كذا يمشي طلبك من البداية للنهاية.</p>${moH(p)}</section>
  ${p.shows.length?`<section class="psec fs-section"><h2>وش فيها؟</h2><p class="lead">عيّنة من اللي تلقاه في <bdi>${esc(p.name)}</bdi>.</p>
    <div class="shows fs-product-gallery">${p.shows.map(s=>`<figure><img src="${esc(AS(p.id+'/'+s.s+'-poster.jpg'))}" alt="${esc(s.t)}" loading="lazy"><figcaption><bdi>${esc(s.t)}</bdi><small>${esc(s.y)} · ${esc(s.g)}</small></figcaption></figure>`).join('')}</div></section>`:''}
  <section class="psec fs-section"><h2>منتجات مشابهة</h2><p class="lead">اشتراكات ثانية ممكن تعجبك.</p>
    <div class="sim fs-grid">${SP.filter(x=>x.id!==p.id&&x.info?.state!=='hidden').map(x=>{const im=posters(x)[0];return `<button type="button" class="sm2 fs-product-card fs-card" data-open="${x.id}" style="--c:${x.c}"><div class="smi${im?'':' ytb'}">${im?`<img src="${esc(im)}" alt="" loading="lazy">`:PLAY}<span class="bdg3"><i></i><bdi>${esc(x.name)}</bdi></span></div><b>اشتراك <bdi>${esc(x.name)}</bdi></b><small>${fromP(x)}</small></button>`}).join('')}</div></section>
  ${vibe.length?`<section class="psec fs-section"><h2>من نفس الجو</h2><p class="lead">مسلسلات بنفس التصنيف في منصات ثانية.</p><div class="gch">${G.map(g=>`<span>${esc(g)}</span>`).join('')}</div>
    <div class="vib">${vibe.map(({x,s})=>`<button type="button" data-open="${x.id}" style="--c:${x.c}"><div class="vi"><img src="${esc(AS(x.id+'/'+s.s+'-poster.jpg'))}" alt="${esc(s.t)}" loading="lazy"><span><i></i><bdi>${esc(x.name)}</bdi></span></div><b><bdi>${esc(s.t)}</bdi></b><small>${esc(s.g)}</small></button>`).join('')}</div></section>`:''}
  <div class="ppend"></div>
  <div class="pbar" data-pid2="${p.id}">${priceH(p,i)}${buyBtn(p,i,'',' data-pg')}</div>`};
/* motion driver */
let moT=0,moK=0,moIO=null;const MD=3200;
const moGo=k=>{const mo=PG.querySelector('[data-mo]');if(!mo)return;moK=k;
  mo.querySelectorAll('.ms').forEach(s=>{const n=+s.dataset.k;s.classList.toggle('on',n===k);s.classList.toggle('out',n<k)});
  mo.querySelectorAll('.mcap li').forEach(l=>{l.classList.toggle('on',+l.dataset.mk===k);const i=l.querySelector('i');if(i){i.style.display='none';void i.offsetWidth;i.style.display=''}});
  mo.querySelector('[data-mb]').textContent=fa(k>=2?1:0);if(k===2){const b=mo.querySelector('[data-mb]');b.classList.remove('bump');void b.offsetWidth;b.classList.add('bump')}
  const tp=mo.querySelector('.tapd'),t=mo.querySelector(`.ms[data-k="${k}"] [data-tap]`);tp.classList.remove('press','v');
  if(t&&!RM){setTimeout(()=>{if(moK!==k)return;const sr=mo.querySelector('.mscr').getBoundingClientRect(),r=t.getBoundingClientRect();
    tp.style.setProperty('--tx',(r.left-sr.left+r.width*.55)+'px');tp.style.setProperty('--ty',(r.top-sr.top+r.height/2)+'px');tp.classList.add('v');
    setTimeout(()=>{if(moK===k)tp.classList.add('press')},MD-1500)},700)}};
const moStop=()=>{clearInterval(moT);moT=0;if(moIO){moIO.disconnect();moIO=null}};
const moStart=()=>{moStop();const mo=PG.querySelector('[data-mo]');if(!mo)return;mo.style.setProperty('--md',MD+'ms');moGo(0);if(RM)return;
  const run=()=>{if(!moT){mo.classList.add('run');moGo(moK);moT=setInterval(()=>moGo((moK+1)%5),MD)}};
  const stop=()=>{clearInterval(moT);moT=0;mo.classList.remove('run')};
  if('IntersectionObserver' in window){moIO=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting?run():stop()),{root:PG,threshold:.35});moIO.observe(mo)}else run()};
PG.addEventListener('scroll',()=>{
 const buy=PG.querySelector('.buy'),bar=PG.querySelector('.pbar');
 if(buy&&bar)bar.classList.toggle('show',buy.getBoundingClientRect().bottom<64);
},{passive:true});
const openP=(id,push)=>{const p=SP.find(x=>x.id===id);if(!p)return;cur=id;
  if(!PG.classList.contains('on'))pgFrom=document.activeElement;
  PG.innerHTML=pg(p);PG.scrollTop=0;PG.classList.add('on');document.documentElement.classList.add('pp-on');document.body.style.overflow='hidden';
  if(push&&location.hash!=='#p-'+id){try{history.pushState({p:id},'','#p-'+id)}catch(e){}}
  setTimeout(()=>{const b=PG.querySelector('[data-back]');b&&b.focus({preventScroll:true})},60);moStart()};
const closeP=()=>{if(!PG.classList.contains('on'))return;moStop();PG.querySelector('.viewer')?.replaceChildren();PG.classList.remove('on');document.documentElement.classList.remove('pp-on');document.body.style.overflow='';cur=null;if(pgFrom)pgFrom.focus({preventScroll:true})};
const syncPg=()=>{if(!cur)return;const p=SP.find(x=>x.id===cur),i=sel[cur]??best(p);
  PG.querySelectorAll('.opts button').forEach((b,j)=>b.setAttribute('aria-checked',j===i));
  PG.querySelectorAll('[data-pid2]').forEach(w=>{const sg=w.querySelector('.seg2');if(sg){sg.style.setProperty('--d',i);sg.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i))}
    w.querySelector('.pr2').outerHTML=priceH(p,i);if(!RM)w.querySelector('.pr2').classList.add('roll')});
  PG.querySelectorAll('[data-n]').forEach(n=>n.textContent=fa(cnt()))};
document.addEventListener('click',e=>{const g=e.target.closest('[data-f="go"]');if(g&&SP.some(x=>x.id===g.dataset.p)){e.preventDefault();e.stopPropagation();openP(g.dataset.p,true);return}
  const o=e.target.closest('[data-open]');
  if(o&&!e.target.closest('.seg2,[data-buy]')){e.preventDefault();openP(o.dataset.open,true);return}
  if(e.target.closest('#ppage [data-back]')){if(history.state&&history.state.p)history.back();else closeP();return}
  if(e.target.closest('[data-cart]')){openC(true);return}
  const mk=e.target.closest('#ppage .mcap li');if(mk){clearInterval(moT);moT=0;moGo(+mk.dataset.mk);const mo=PG.querySelector('[data-mo]');if(!RM&&mo){mo.classList.add('run');moT=setInterval(()=>moGo((moK+1)%5),MD)}return}
  const s=e.target.closest('#ppage .seg2 button,#ppage .opts button');if(s){sel[s.dataset.p]=+s.dataset.di;syncPg();const el=grid.querySelector(`[data-pid="${s.dataset.p}"]`);if(el)setDur(s.dataset.p,+s.dataset.di);return}
  if(e.target.closest('#ppage [data-buy]'))setTimeout(syncPg,0)},true);
if(location.hash==='#cart')openC(true,false);
addEventListener('popstate',()=>{if(location.hash==='#cart'){if(!$("#co").open)openC(true,false);return}if($('#co').classList.contains('co'))openC(false,false);const m=location.hash.match(/^#p-([a-z]+)$/);if(m)openP(m[1],false);else closeP()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&PG.classList.contains('on')&&!$('#co').classList.contains('co')){if(history.state&&history.state.p)history.back();else closeP()}});
{const m=location.hash.match(/^#p-([a-z]+)$/);if(m)openP(m[1],false)}
}
