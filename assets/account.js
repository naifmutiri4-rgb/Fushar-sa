(()=>{
 const ui=window.storeUI,menu=document.getElementById('acSh'),trigger=document.getElementById('tbAcc'),desk=document.getElementById('accBtn')
 const list=menu.querySelector('nav'),box=menu.querySelector('#acContent'),title=menu.querySelector('h2'),header=menu.querySelector('header')
 let restore,afterLogin,current
 const wa=()=>{const link=document.getElementById('ftWa');return link&&!link.hidden&&/^https:\/\/(wa\.me|(?:api\.|www\.)?whatsapp\.com)\//i.test(link.href)?link.href:null}
 function add(tag,label,click,parent=box){
   const el=document.createElement(tag);el.textContent=label;if(click)el.onclick=click;parent.append(el);return el
 }
 const paths={profile:'M4 21a8 8 0 0 1 16 0M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',renew:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',orders:'M5 3h14v18H5zM9 8h6M9 12h6M9 16h4',wishlist:'M12 21 3 12C-2 5 7 0 12 6 17 0 26 5 21 12Z',guide:'M2 4h20v14H2zM8 21h8M10 8l5 3-5 3z',currency:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3Q4 12 12 21Q20 12 12 3',share:'M12 15V2m-5 5 5-5 5 5M5 11H3v10h18V11h-2',links:'M9 15l6-6M9 9l4-4a4 4 0 0 1 6 6l-4 4M15 15l-4 4a4 4 0 0 1-6-6l4-4',pending:'M3 5h18v14H3zM3 10h18M7 15h4',alerts:'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0',settings:'M3 6h6m4 0h8M3 18h10m4 0h4M9 4h4v4H9zM13 16h4v4h-4z',logout:'M12 3H4v18h8M9 12h12m-5-5 5 5-5 5'}
 const names={login:'تسجيل الدخول',renew:'متابعة وتجديد اشتراكي',alerts:'الإشعارات',orders:'الطلبات',pending:'طلبات بانتظار الدفع',wishlist:'قائمة الأمنيات',guide:'طريقة التشغيل',profile:'معلوماتي',settings:'الإعدادات',currency:'تغيير العملة',share:'شارك فشار مع خويك',links:'روابط مهمة',logout:'تسجيل الخروج'}
 function reset(){
   restore?.();restore=null;box.replaceChildren();box.hidden=true;list.hidden=false;list.replaceChildren()
   header.querySelector('[data-back]')?.remove()
   title.textContent=ui.profile?.name?'هلا، '+ui.profile.name:'حسابي'
   function entry(k){
    const b=add('button','',null,list);b.dataset.view=k
    if(paths[k])b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
    const label=add('span',names[k],null,b)
    if(k==='renew'){b.dataset.sub='mysub';add('small','مدة اشتراكك والمتبقي للتجديد',null,label)}
   }
   if(!ui.profile){
    const perks=document.createElement('div');perks.className='ac-perks';
    perks.innerHTML='<span><b>تتبع</b>مدة اشتراكك</span><span><b>تنبيه</b>قبل الانتهاء</span><span><b>بياناتك</b>بأي وقت</span>';
    list.append(perks);
    entry('login');
   }else{
    const uc=document.createElement('div');uc.className='ac-user-card';
    uc.innerHTML='<div><b>'+(ui.profile.name||'عميل فشار')+'</b><small>'+(ui.profile.phone||ui.profile.email||'حساب موثّق ✓')+'</small></div>';
    list.append(uc);
   }
   entry('renew')
   if(ui.profile)['alerts','orders','pending','wishlist','profile','settings'].forEach(entry)
   ;['currency','guide','share','links'].forEach(entry)
   if(wa()){const a=add('a','تواصل معنا عبر واتساب',null,list);a.href=wa();a.target='_blank';a.rel='noopener'}
   if(ui.profile)entry('logout')
   const brand=add('small','© 2026 فشار',null,list);const image=new Image(32,32);image.src='/assets/icon192.png';image.alt='فشار';brand.prepend(image)
   menu.scrollTop=0
 }
 function home(){reset();list.querySelector('[data-view="'+current+'"]')?.focus({preventScroll:true})}
 function open(type){
  reset();menu.showModal();trigger.setAttribute('aria-expanded','true');desk.setAttribute('aria-expanded','true')
  if(type)view({dataset:{view:type}})
 }
 trigger.onclick=desk.onclick=()=>open()
 ui.login=fn=>{afterLogin=fn;open('login')}
 ui.guide=()=>open('guide')
 function due(){if(!ui.profile)return;ui.request('claim',{subscriptions:true}).then(j=>{if(j.subscriptions?.some(o=>o.status===1&&o.start<=o.today&&o.end>o.today&&Date.parse(o.end)-Date.parse(o.today)<=7*86400000))trigger.classList.add('due')}).catch(()=>{})}
 ui.ready.then(()=>{if(ui.profile&&menu.open&&box.hidden)reset();due()})
 function login(email=false){
   box.replaceChildren()
   box.innerHTML=email?'<label for="acEmail">البريد الإلكتروني</label><input type="email" autocomplete="email" id="acEmail" dir="ltr">':ui.phoneField('acPhone','رقم الجوال')
   const info=add('p','');info.role='status'
   const send=add('button','دخول',async()=>{
    const to=email?box.querySelector('input').value.trim():ui.phone(box,'acPhone')
    if(!to||!box.querySelector('input').checkValidity()){info.textContent='تحقق من بيانات الدخول';return}
    send.disabled=true
    try{await ui.request('customerotp',{to});if(send.isConnected)otp(to)}
    catch(e){info.textContent=ui.error(e)}finally{send.disabled=false}
   })
   send.className='acs-cta fs-auth fs-login fs-register'
   add('button',email?'الدخول برقم الجوال':'تسجيل الدخول بالبريد الإلكتروني',()=>{if(!send.disabled)login(!email)})
 }
 function otp(to){
  box.replaceChildren()
  const toast=add('p','تم إرسال كود التحقق، يرجى إدخاله للاستمرار ✓');toast.role='status';toast.className='ac-toast fs-notification'
  const row=add('div','');row.className='ac-otp fs-otp';row.dir='ltr'
  const fields=Array.from({length:4},(_,i)=>{
   const f=add('input','',null,row);f.inputMode='numeric';f.autocomplete='one-time-code';f.setAttribute('aria-label','الرقم '+(i+1))
   f.onkeydown=e=>{if(e.key==='Backspace'&&!f.value)fields[i-1]?.focus()}
   f.onfocus=()=>f.select()
   f.oninput=()=>{
    const digits=ui.digits(f.value);f.value=''
    const start=digits.length>=4?0:i
    ;[...digits.slice(0,4-start)].forEach((n,j)=>fields[start+j].value=n)
    if(fields.every(x=>x.value)){f.blur();submit.click()}else if(digits)fields[Math.min(start+digits.length,3)].focus()
   };return f
  })
  const submit=add('button','تحقق',async()=>{
   const code=fields.map(f=>f.value).join('');if(code.length!==4){toast.textContent='أدخل الرمز كاملًا';return}
   submit.disabled=true
   try{
    ui.profile=(await ui.request('customerverify',{to,code})).profile
    due();navigator.vibrate?.(15)
    if(!submit.isConnected)return
    if(afterLogin){const fn=afterLogin;menu.close();fn()}else home()
   }catch(e){toast.textContent=ui.error(e);fields.forEach(f=>f.value='');fields[0].focus()}finally{submit.disabled=false}
  });submit.className='acs-cta'
  let until=Date.now()+59000
  const again=add('button','',async()=>{
   again.disabled=true
   try{await ui.request('customerotp',{to});until=Date.now()+59000;toast.textContent='تم إرسال رمز جديد'}catch(e){toast.textContent=ui.error(e)}
  })
  function tick(){const n=Math.max(0,Math.ceil((until-Date.now())/1000));again.disabled=n>0;again.textContent=n?'أعد الإرسال خلال 00 : '+String(n).padStart(2,'0'):'إعادة الإرسال'}
  tick();const timer=setInterval(tick,1000);restore=()=>clearInterval(timer);fields[0].focus()
 }
 function orders(type){
  const loading=add('p','جارٍ تحميل الطلبات…');loading.role='status';loading.className='fs-loading'
  ui.request('claim',{}).then(({orders})=>{
   if(!loading.isConnected)return
   loading.remove()
   for(const order of orders){
    if(type==='pending'&&order.status!==2)continue
    if(type==='alerts'){add('p','طلب #'+order.id+' · '+['بانتظار التسليم','تم التسليم','بانتظار الدفع','ملغي','مسترد'][order.status]);continue}
    window.showDelivery(add('section',''),order,null)
   }
   if(!box.children.length)add('p',type==='pending'?'ما عندك طلبات بانتظار الدفع':'لا توجد طلبات حتى الآن')
  }).catch(()=>{if(loading.isConnected){loading.classList.replace('fs-loading','fs-error');loading.textContent='تعذّر تحميل الطلبات';add('button','إعادة المحاولة',()=>{box.replaceChildren();orders(type)})}})
 }
 function guide(){
   add('h3','اختر جهازك')
   const tabs=add('div','');tabs.className='ac-tabs'
   const text=add('p','')
   const support=wa()?add('a','اطلب المساعدة عبر واتساب'):null
   ;['آيفون/آيباد','Apple TV','أندرويد والشاشات','كمبيوتر'].forEach((name,i)=>{
    const b=add('button',name,()=>{
     for(const t of tabs.children)t.setAttribute('aria-pressed',String(t===b))
     text.textContent=['افتح App Store على جهازك.','افتح App Store على Apple TV باستخدام الريموت.','افتح متجر التطبيقات في الشاشة أو Google Play.','افتح رابط المشغّل المتوافق مع نظام جهازك من تعليمات طلبك.'][i]+' اتبع تعليمات التطبيق المرفقة مع الطلب، ثم أدخل عنوان السيرفر واسم المستخدم وكلمة المرور من بيانات التفعيل.'
     const help=box.querySelector('[data-help]')
     help?.remove()
     if(i===1||i===2){
      const more=add('a',i===1?'دليل Apple TV':'دليل Samsung وLG')
      more.dataset.help='';more.href=i===1?'/apple-tv':'/smart-tv'
     }
     if(support)support.href=wa()+'?text='+encodeURIComponent('أحتاج مساعدة لتشغيل اشتراكي على '+name)
    },tabs);if(!i)b.click()
   })
 }
 function profile(){
  add('label','الاسم').htmlFor='acName';const name=add('input','');name.id='acName';name.value=ui.profile.name
  add('label','البريد الإلكتروني للتواصل').htmlFor='acEmail';const email=add('input','');email.type='email';email.id='acEmail';email.value=ui.profile.email
  const msg=add('small','تغيير بريد التواصل لا يغير وسيلة تسجيل الدخول.')
  add('button','حفظ',async()=>{try{ui.profile=(await ui.request('profile',{name:name.value,email:email.value})).profile;msg.textContent='تم الحفظ'}catch(e){msg.textContent=ui.error(e)}})
 }
 function calendar(end){
   const day=new Date(Date.parse(end)-3*86400000).toISOString().slice(0,10).replaceAll('-','')
   const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
   const data=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Fushar//TV//AR','BEGIN:VEVENT','UID:'+crypto.randomUUID()+'@fushar-sa.com','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+day,'SUMMARY:تجديد اشتراك فشار TV','END:VEVENT','END:VCALENDAR',''].join('\r\n')
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/calendar;charset=utf-8'}));a.download='fushar.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 function openMySub(){
   const controller=new AbortController()
   restore=()=>controller.abort()
   const day=86400000
   const fmt=new Intl.DateTimeFormat('ar-SA-u-ca-gregory',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
   const date=s=>{
     if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return NaN
     const ms=Date.parse(s)
     return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===s?ms:NaN
   }
   const node=(parent,tag,cls,label='')=>{
     const el=document.createElement(tag);el.className=cls;el.textContent=label;parent.append(el);return el
   }
   const renew=(parent,label)=>{
     const btn=node(parent,'button','acs-cta fs-subscription-renewal',label)
     btn.type='button';btn.dataset.renew='1'
     btn.onclick=()=>{reset();view(list.querySelector('[data-view=renew]'),true)}
   }
   function render({id,d,q,status,start,end,today}){
     const from=date(start),to=date(end),now=date(today)
     const valid=status===1&&from<to&&Number.isFinite(now)
     const left=(to-now)/day,total=(to-from)/day
     const label=['شهر واحد','3 أشهر','6 أشهر','12 شهر','12 شهر + 3 مجاناً'][d]||'اشتراك'
     const state=status===2?'بانتظار الدفع':status===0?'بانتظار التسليم':!valid?'التاريخ غير متاح':now<from?'لم يبدأ بعد':left<=0?'منتهي':left<=7?'قارب على الانتهاء':'نشط'
     const tone=valid&&left<=0?' d':state==='نشط'?'':' w'
     const card=node(box,'div','acs-sub fs-subscription'+tone)
     const head=node(card,'div','acs-sub-hd')
     node(head,'b','','فشار TV · '+label+(q>1?' × '+q:''))
     node(head,'span','acs-badge fs-subscription-status',state)
     if(valid){
       const rem=node(card,'div','acs-rem')
       const pct=Math.max(0,Math.min(100,Math.ceil(left/total*100)))
       node(rem,'strong','',now<from?'يبدأ بعد '+((from-now)/day)+' يوم':left>0?'باقي '+left+' يوم':left===0?'موعد التجديد اليوم':'منتهي منذ '+(-left)+' يوم')
       node(rem,'span','',pct+'% متبقي')
       const bar=node(card,'div','acs-bar')
       node(bar,'i','').style.width=pct+'%'
     }
     const meta=node(card,'div','acs-sub-meta')
     for(const [key,value] of [['مدة الاشتراك',valid?total+' يوم':label],['تاريخ التجديد',valid?fmt.format(to):'—'],['تاريخ البداية',valid?fmt.format(from):'—'],['رقم الطلب','#'+id]]){
       const cell=node(meta,'div','acs-sub-cell')
       node(cell,'span','',key);node(cell,'b','',value).dir='auto'
     }
     if(status===1){
       if(valid&&left>=3)node(card,'button','','ذكّرني قبل التجديد').onclick=()=>calendar(end)
       node(card,'button','','بيانات التفعيل والنسخ').onclick=async e=>{
        const button=e.currentTarget;button.disabled=true
        try{const order=(await ui.request('claim',{})).orders.find(o=>o.id===id)
         if(!order)throw Error()
         const slot=node(card,'section','');window.showDelivery(slot,order,null);button.remove()
        }catch{button.disabled=false;button.textContent='إعادة تحميل بيانات التفعيل'}
       }
       renew(card,'تجديد الاشتراك الآن')
     }
     else node(card,'button','acs-cta','متابعة الطلب').onclick=()=>{reset();view({dataset:{view:'orders'}})}
   }
   async function load(){
     box.replaceChildren()
     add('p','جارٍ فحص اشتراكك…').role='status'
     const timer=setTimeout(()=>controller.abort(),8000)
     try{
       const r=await fetch('/api/claim',{method:'POST',headers:{'X-Fushar':'1'},body:JSON.stringify({subscriptions:true}),cache:'no-store',signal:controller.signal})
       if(!r.ok)throw Error()
       const payload=await r.json()
       const subscriptions=payload.subscriptions??payload.orders?.flatMap(o=>[0,1,2].includes(o.status)?o.items.filter(i=>i.id===5).map(i=>({...i,id:o.id,status:o.status,start:o.start,end:o.end,today:o.today})):[])
       if(!Array.isArray(subscriptions))throw Error()
       if(restore!==cancel)return
       box.replaceChildren()
       subscriptions.forEach(render)
       if(!subscriptions.length){
         add('p','ما ظهر اشتراك على هذا الجهاز. إذا سبق واشتريت، افتح رابط الاستلام الساري أو تواصل مع الدعم.')
         renew(box,'اشترك الآن في فشار TV')
       }
     }catch{
       if(restore!==cancel)return
       box.replaceChildren()
       add('p','تعذّر جلب بيانات الاشتراك حاليًا.').role='alert'
       add('button','إعادة المحاولة',openMySub)
     }finally{clearTimeout(timer)}
   }
   const cancel=restore
   load()
 }
 function view(item,plans=false){
   const type=current=item.dataset.view
   list.hidden=true;box.hidden=false;menu.scrollTop=0;title.textContent=plans?'اختر باقتك':names[type]
   const back=add('button','→',home,header);back.dataset.back='';back.setAttribute('aria-label','رجوع');header.prepend(back);back.focus({preventScroll:true})
   if(type==='renew'&&!plans)return openMySub()
   if(type==='login')return login()
   if(type==='profile')return profile()
   if(type==='guide')return guide()
   if(['orders','pending','alerts'].includes(type))return orders(type)
   if(type==='links'){
    for(const a of document.querySelectorAll('#footer a[href^="/"],#footer a[href^="#"]')){
     if(!a.textContent.trim()||a.hidden)continue
     const link=add('a',a.textContent.trim(),()=>menu.close());link.href=a.href
    }return
   }
   if(type==='share'){
    const url=location.origin+'/'
    const msg=add('p',url)
    add('button','مشاركة الرابط',async()=>{try{if(navigator.share)await navigator.share({title:'فشار TV',url});else{await navigator.clipboard.writeText(url);msg.textContent='تم نسخ الرابط'}}catch{}});return
   }
   if(type==='currency')return ui.currency(box)
   if(type==='settings'){
    add('button','مسح الأمنيات من هذا الجهاز',e=>{favorites.clear();localStorage.removeItem('ftv-wishes');e.target.textContent='تم مسح الأمنيات'})
    return
   }
   if(type==='logout'){
    add('button','تأكيد تسجيل الخروج',async()=>{try{await ui.request('logout',{customer:true});favorites.clear();localStorage.removeItem('ftv-wishes');location.replace(location.pathname)}catch(e){add('p',ui.error(e))}});return
   }
   {
     const cards=[...document.querySelectorAll('#ftvPk .s-product-card-image[data-ftvo]')];
     const saved=type==='wishlist';
     for(const card of cards){
       if(saved&&!favorites.has(card.dataset.ftvo))continue;
       add('button',card.getAttribute('aria-label').replace(/^تفاصيل /,''),()=>{
         menu.close();card.click()
       })
     }
     if(!box.children.length)add('p',saved?'ما حفظت أي باقة بعد. افتح تفاصيل الباقة واضغط «أضف للأمنيات».':'لا توجد باقات متاحة حاليًا.');
     if(saved)add('button','استعراض الباقات',()=>{reset();view(list.querySelector('[data-view=renew]'),true)})
   }
 }
 const favorites=new Set();
 try{for(const id of JSON.parse(localStorage.getItem('ftv-wishes')||'[]'))favorites.add(id)}catch{}
 const sheet=document.getElementById('ftvSh');
 let plan;
 if(sheet){
   const heart=document.createElement('button');heart.type='button';heart.id='acWish';
   const sync=()=>{heart.textContent=favorites.has(plan)?'♥ إزالة من الأمنيات':'♡ أضف للأمنيات';heart.setAttribute('aria-pressed',String(favorites.has(plan)))};
   document.addEventListener('click',e=>{const card=e.target.closest('[data-ftvo],[data-sd]');if(card){plan=card.dataset.ftvo??card.dataset.sd;sync()}},true);
   heart.onclick=()=>{if(favorites.has(plan))favorites.delete(plan);else favorites.add(plan);sync();try{localStorage.setItem('ftv-wishes',JSON.stringify([...favorites]))}catch{}};
   sheet.querySelector('.sh-d').after(heart)
 }
 menu.onclose=()=>{afterLogin=null;reset();for(const b of [trigger,desk])b.setAttribute('aria-expanded','false')}
 menu.oncancel=e=>{if(!box.hidden){e.preventDefault();home()}}
 header.querySelector('[data-close]').onclick=()=>menu.close()
 menu.onclick=e=>{
  if(e.target===menu)return menu.close()
  const item=e.target.closest('[data-view]');if(item)view(item)
 }
 reset()
})()
