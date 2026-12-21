'use strict'
window.storeUI=(()=>{
 const digits=v=>v.replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)&15)).replace(/\D/g,'')
 const codes=['966','971','965','974','973','968']
 const phoneField=(id,label)=>`<label for="${id}">${label}</label><div class="gc-phone" dir="ltr"><select aria-label="رمز الدولة" id="${id}Prefix">${codes.map(c=>'<option>+'+c+'</option>').join('')}</select><input required id="${id}" type="tel" autocomplete="tel-national" placeholder="5XXXXXXXX"></div>`
 function phone(root,id){
  const input=root.querySelector('#'+id),prefix=root.querySelector('#'+id+'Prefix').value
  const value=prefix+digits(input.value).replace(new RegExp('^(?:00)?'+prefix.slice(1)+'(?=\\d{8,9}$)'),'').replace(/^0/,'')
  return /^\+(?:9665\d{8}|9715\d{8}|(?:965|974|968|973)\d{8})$/.test(value)?value:null
 }
 async function request(path,data){
  const r=await fetch('/api/'+path,{method:data?'POST':'GET',headers:{'X-Fushar':'1'},body:data?JSON.stringify(data):undefined,cache:'no-store',signal:AbortSignal.timeout(8000)})
  const j=await r.json()
  if(!r.ok)throw Error(j.message||'تعذّر إكمال الطلب')
  return j
 }
 const error=e=>e.name==='Error'?e.message:'تعذّر الاتصال. حاول مجددًا.'
 const ui={phone,phoneField,request,error,digits,profile:null,codes}
 ui.ready=request('me').then(j=>ui.profile=j.profile).catch(()=>null)
 ui.money=n=>Number(n).toFixed(2).replace(/\.00$/,'')+' ريال'
 return ui
})()
window.openCheckout=function(box,{cart,SP,render,PAYM,esc,key,complete,coupon,close}){
 const ui=window.storeUI,$=s=>box.querySelector(s)
 const items=()=>cart.map(x=>({id:SP.findIndex(p=>p.id===x.id),d:SP.find(p=>p.id===x.id).plans.findIndex(p=>p.d===x.d),q:x.q}))
 let cents=0,version=0,method=0,busy=false,details,code=coupon||sessionStorage.getItem('fushar-coupon')||''
 const original=()=>cart.reduce((n,x)=>n+Math.round(x.price*100)*x.q,0)
 const money=n=>ui.money(n/100)
 function layout(step,body,next,go,back){
  version++
  box.innerHTML=`<div class="gc-head">${back?'<button data-back aria-label="رجوع">→</button>':''}<b>${['السلة','بياناتك','الدفع','تفاصيل الطلب'][step]}</b><button data-close aria-label="إغلاق">×</button></div>
   ${step<3?'<div class="gc-steps">'+['السلة','بياناتك','الدفع'].map((s,i)=>'<span '+(i===step?'aria-current="step"':'')+'>'+(i+1)+' · '+s+'</span>').join('')+'</div>':''}
   <div class="gc-body ${['fs-cart__body','fs-checkout-form','fs-payment fs-payment-methods','fs-order-confirmation'][step]}">${body}</div><div class="gc-total fs-cart-summary fs-checkout-summary"><div role="alert" class="fs-error"></div><div data-summary class="fs-price-calculator"></div>${next?'<button class="gc-primary" data-next>'+next+'</button>':''}</div>`
  $('[data-close]').onclick=()=>{
   if(busy)return
   const wa=document.getElementById('ftWa')
   if(!step&&cart.length&&wa&&!wa.hidden&&!sessionStorage.getItem('exitHelp')){
    sessionStorage.setItem('exitHelp','1')
    layout(0,'<h3>تحتاج مساعدة قبل ما تطلع؟</h3><a data-help target="_blank" rel="noopener">تواصل مع الدعم</a>','متابعة الطلب',basket)
    $('[data-help]').href=wa.href
    return
   }
   close()
  }
  if(back)$('[data-back]').onclick=()=>{if(!busy)back()}
  if(next)$('[data-next]').onclick=go
  box.scrollTop=0
  if(step<3&&cart.length)summary()
 }
 function summary(){
  const diff=original()-cents
  const ftv=SP.find(p=>p.id==='fushartv'),mp=ftv?.plans?.[0]?.price||19
  const savedM=cart.reduce((s,x)=>{const pl=ftv?.plans?.find(y=>y.d===x.d);if(x.id!=='fushartv'||!pl||pl.m<=1)return s;return s+Math.max(0,pl.m-x.price/mp)*x.q},0)
  const pill=savedM>=0.8?'<div class="gc-save-pill">توفّر '+(savedM>=4?'+'+Math.floor(savedM)+' أشهر مجاناً':Math.round(savedM)<=1?'شهر مجاناً':Math.round(savedM)+' أشهر مجاناً')+' مقارنة بالاشتراك الشهري</div>':''
  $('[data-summary]').innerHTML=pill+(diff>0?'<small>قبل الخصم '+money(original())+' · وفّرت '+money(diff)+'</small>':'')+'<p>الإجمالي <b>'+money(cents)+'</b></p>'
 }
 async function quote(){
  const seq=++version
  $('[data-next]').disabled=true
  $('[data-summary]').textContent='نحسب الإجمالي…'
  $('[role=alert]').textContent=''
  try{
   const result=await ui.request('quote',{items:items(),code})
   if(version!==seq||!box.open)return
   cents=result.total;summary()
   $('[data-next]').disabled=false
   $('[role=alert]').textContent=[code?'الكوبون صالح':'',result.renewal?'خصم التجديد المبكر '+result.renewal+'%':'',result.pairRate&&cart.some(x=>x.q===2)?'عرض اشتراكين '+result.pairRate+'%':''].filter(Boolean).join(' · ')
   if($('[role=alert]').textContent)$('[role=alert]').textContent+=' · يُحتسب أعلى خصم فقط'
  }catch(e){
   if(version!==seq||!box.open)return
   $('[role=alert]').textContent=ui.error(e)
   $('[data-summary]').replaceChildren()
   const retry=document.createElement('button');retry.textContent=code?'المتابعة بدون كوبون':'إعادة المحاولة'
   retry.onclick=()=>{code='';basket()};$('[data-summary]').append(retry)
  }
 }
 function basket(){
  if(!cart.length){
   const ftv=SP.find(p=>p.id==='fushartv');
   const picks=ftv?[ftv.plans[4],ftv.plans[0]].filter(x=>x&&x.price!=null):[];
   const qhtml=picks.length?'<div class="gc-quick">'+picks.map((x,idx)=>'<div class="gc-qcard'+(idx===0?' best':'')+'"><div><b>فشار TV – '+esc(x.d)+'</b><small>'+ui.money(x.price)+(idx===0?' · الأوفر (+9 أشهر مجاناً)':' · جرّب الخدمة')+'</small></div><button type="button" data-qadd="'+esc(x.d)+'">أضف للسلة</button></div>').join('')+'</div>':'';
   layout(0,'<section><h3>سلّتك فارغة</h3><p style="color:#C7C2E4;margin:4px 0 0">اختر باقة سريعة من هنا أو تصفّح كل الباقات.</p></section>'+qhtml+'<div class="gc-trust"><span>تسليم فوري</span><span>•</span><span>ضمان كامل المدة</span><span>•</span><span>دعم واتساب</span></div>','تصفّح كل الباقات',()=>{close();setTimeout(()=>document.getElementById('shop').scrollIntoView(),250)});
   box.querySelectorAll('[data-qadd]').forEach(btn=>btn.onclick=()=>{const p=ftv.plans.find(y=>y.d===btn.dataset.qadd);if(p){cart.push({id:'fushartv',name:ftv.name,c:ftv.c,d:p.d,price:p.price,img:'',q:1});render();basket()}});
   return;
  }
  layout(0,cart.map((x,i)=>{
   const plans=SP.find(p=>p.id===x.id).plans,annual=plans.find(y=>y.m===12)
   const plan=plans.find(y=>y.d===x.d)
   const saving=annual&&plan.m?Math.round((x.price*12/plan.m-annual.price)*x.q*100):0
   return `<section class="fs-cart-item" data-line="${i}"><b>${esc(x.name)}</b><select aria-label="مدة الباقة">${plans.map((y,j)=>y.price==null?'':'<option value="'+j+'" '+(x.d===y.d?'selected':'')+'>'+esc(y.d)+' · '+ui.money(y.price)+'</option>').join('')}</select>
    <div class="gc-row fs-cart-quantity"><button data-minus aria-label="إنقاص">−</button>${x.q}<button data-plus aria-label="زيادة">+</button><button data-remove>حذف</button></div>
    ${x.id==='fushartv'&&annual?.price!=null&&[1,3,6].includes(plan.m)&&saving>0?'<button class="gc-up" data-up>رقِّ للسنة · '+(plan.m===6?'بفرق '+ui.money((annual.price-x.price)*x.q)+' لـ 6 أشهر إضافية':'وفّر أكثر من 7 أشهر مجاناً مقارنة بالشهري')+'</button>':''}</section>`
  }).join('')+'<div class="gc-row fs-coupon"><input aria-label="الكوبون" placeholder="كود الخصم" maxlength="40" id="gcCode"><button data-apply>تطبيق</button></div><div class="gc-tools"><button type="button" data-share-cart>مشاركة السلة</button><button type="button" data-clear>تفريغ السلة</button></div><div class="gc-trust"><span>تسليم فوري</span><span>•</span><span>ضمان كامل المدة</span><span>•</span><span>دعم واتساب</span></div>', 'متابعة للدفع',async()=>{await ui.ready;if(box.open)ui.profile?contact():guest()})
  $('#gcCode').value=code
  $('[data-apply]').onclick=()=>{code=$('#gcCode').value.trim().toUpperCase();try{sessionStorage.setItem('fushar-coupon',code)}catch{};quote()}
  const shBtn=$('[data-share-cart]');if(shBtn)shBtn.onclick=async()=>{const txt='سلّتي في فشار TV:\n'+cart.map(x=>'- '+x.name+' ('+x.d+') × '+x.q).join('\n')+'\nhttps://fushar-sa.com/#shop';if(navigator.share){try{await navigator.share({title:'سلة فشار TV',text:txt})}catch{}}else if(navigator.clipboard){try{await navigator.clipboard.writeText(txt);shBtn.textContent='تم نسخ السلة ✓';setTimeout(()=>shBtn.textContent='مشاركة السلة',1600)}catch{}}};
  const clBtn=$('[data-clear]');if(clBtn)clBtn.onclick=()=>{cart.length=0;render();basket()};
  box.querySelectorAll('[data-line]').forEach(row=>{
   const i=+row.dataset.line,x=cart[i],plans=SP.find(p=>p.id===x.id).plans
   const update=(q,plan)=>{
    const other=plan&&cart.find(y=>y!==x&&y.id===x.id&&y.d===plan.d)
    if(q+(other?.q||0)>9){$('[role=alert]').textContent='الحد الأقصى 9';return}
    if(other)other.q+=q
    if(other||!q)cart.splice(i,1)
    else{ x.q=q;if(plan)Object.assign(x,{d:plan.d,price:plan.price})}
    render();basket()
   }
   row.querySelector('select').onchange=e=>update(x.q,plans[+e.target.value])
   row.querySelector('[data-minus]').onclick=()=>update(x.q-1)
   row.querySelector('[data-plus]').onclick=()=>update(x.q+1)
   if(x.q===1&&x.id==='fushartv'){
    const extra=document.createElement('button')
    extra.className='gc-extra'
    extra.textContent=publicData.pairRate?'اشتراكين لك ولخويك · خصم '+publicData.pairRate+'%':'أضف اشتراكًا ثانيًا لجهاز آخر · '+ui.money(x.price)
    extra.onclick=()=>update(2);row.append(extra)
   }
   row.querySelector('[data-remove]').onclick=()=>update(0)
   const upgrade=row.querySelector('[data-up]')
   if(upgrade)upgrade.onclick=()=>update(x.q,plans.find(y=>y.m===12))
  })
  quote()
 }
 function guest(){
  layout(1,'<section><h3>سجّل دخولك واحفظ اشتراكك</h3><p>بحسابك تقدر تتابع مدة اشتراكك، تعرف المتبقي للتجديد، وتوصل لبياناتك بأي وقت.</p><button class="gc-primary fs-auth fs-login fs-register" data-login>تسجيل الدخول أو إنشاء حساب</button><button data-guest>المتابعة للدفع كضيف</button><small>بدون حساب — نرسل بيانات اشتراكك مباشرة بعد إتمام الطلب والتسليم.</small></section>',null,null,basket)
  $('[data-login]').onclick=()=>ui.login(async()=>{try{const result=await ui.request('quote',{items:items(),code});cents=result.total;contact()}catch{basket()}})
  $('[data-guest]').onclick=contact
 }
 function contact(){
  layout(1,'<label for="gcName">الاسم (اختياري)</label><input autocomplete="name" id="gcName" maxlength="50">'+ui.phoneField('gcTel','رقم الجوال')+'<label class="gc-row"><input type="checkbox" id="gcGift"> إرسال الاشتراك كهدية لشخص آخر</label><div id="recipient"></div>','اختيار طريقة الدفع',()=>{
   const phone=ui.phone(box,'gcTel'),gift=$('#gcGift').checked?{phone:ui.phone(box,'giftTel'),name:$('#giftName').value}:null
   if(!phone||gift&&!gift.phone){$('[role=alert]').textContent='تحقق من رمز الدولة ورقم الجوال';$(phone?'#giftTel':'#gcTel').focus();return}
   details={phone:phone.replace(/^\+966/,'0'),customerName:$('#gcName').value.trim(),gift}
   payment()
  },basket)
  function fill(id,v){
   if(!v)return
   const c=ui.codes.find(c=>v.startsWith('+'+c))
   if(c)$('#'+id+'Prefix').value='+'+c
   $('#'+id).value=c?v.slice(c.length+1):v
  }
  $('#gcName').value=details?.customerName??ui.profile?.name??''
  fill('gcTel',details?.phone||ui.profile?.phone)
  $('#gcGift').onchange=()=>{$('#recipient').innerHTML=$('#gcGift').checked?ui.phoneField('giftTel','جوال المستلم')+'<input id="giftName" maxlength="50" aria-label="اسم المستلم" placeholder="اسم المستلم (اختياري)"><small>تُسجل الهدية مع الطلب ليتابعها فريق التسليم.</small>':''}
  if(details?.gift){$('#gcGift').checked=true;$('#gcGift').onchange();fill('giftTel',details.gift.phone);$('#giftName').value=details.gift.name}
 }
 function payment(){
  layout(2,'<h3>طريقة الدفع المفضلة</h3>'+PAYM.map((m,i)=>`<button class="gc-method fs-payment-methods__option" data-method="${i}" aria-pressed="${i===method}"><span>${m.m}</span>${m.t}</button>`).join('')+'<p>إرسال الطلب لا يخصم مبلغًا. يبدأ التسليم بعد تأكيد الدفع. لا نحفظ بيانات بطاقتك.</p><small>التحصيل بالريال السعودي · '+(cents/100).toFixed(2)+'</small>','إرسال الطلب',submit,contact)
  box.querySelectorAll('[data-method]').forEach(el=>el.onclick=()=>{if(!busy){method=+el.dataset.method;payment()}})
 }
 async function submit(){
  if(busy)return
  busy=true;box.dataset.pending='1';$('[data-next]').disabled=true
  try{
   const data=await ui.request('order',{...details,key,items:items(),method,code,cents,attribution:window.fusharAttribution})
   complete()
   if(!box.open)return
   layout(3,'<h3>تم تسجيل الطلب رقم '+Number(data.id)+'</h3><div data-receipt></div><button data-guide>طريقة التشغيل</button>',null)
   $('[data-guide]').onclick=()=>ui.guide()
   window.watchDelivery(data.link.split('#t=')[1],$('[data-receipt]'))
  }catch(e){if(box.open){$('[role=alert]').textContent=ui.error(e);$('[data-next]').disabled=false}}
  finally{busy=false;delete box.dataset.pending}
 }
 box.showModal();basket()
}
;(()=>{
 const ui=storeUI,labels={SAR:'ريال',AED:'د.إ',KWD:'د.ك',QAR:'ر.ق',BHD:'د.ب',OMR:'ر.ع'}
 let rates={SAR:1},currency='SAR'
 try{const saved=JSON.parse(localStorage.getItem('gc-rate'));if(saved?.until>Date.now()&&Object.hasOwn(labels,saved.currency)&&saved.rates[saved.currency]>0){rates=saved.rates;currency=saved.currency}}catch{}
 ui.money=n=>(Number(n)*rates[currency]).toFixed(['BHD','KWD','OMR'].includes(currency)?3:2).replace(/\.0+$/,'')+' '+labels[currency]
 ui.currency=box=>{
  const note=document.createElement('p');note.textContent='التحويل تقريبي. الدفع بالريال السعودي.';box.append(note)
  for(const [key,label] of Object.entries(labels)){
   const btn=document.createElement('button');btn.textContent=key+' · '+label;btn.setAttribute('aria-pressed',String(currency===key));box.append(btn)
   btn.onclick=async()=>{
    try{
     if(key!=='SAR'&&!rates[key])rates=(await ui.request('rates')).rates
     if(!Number.isFinite(rates[key])||rates[key]<=0)throw Error()
     currency=key
     localStorage.setItem('gc-rate',JSON.stringify({rates,currency,until:Date.now()+86400000}))
     for(const b of box.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===btn))
     document.querySelectorAll('[data-sar]').forEach(el=>el.textContent=ui.money(+el.dataset.sar))
    }catch{note.textContent='تعذّر تحميل سعر الصرف. حاول مجددًا.'}
   }
  }
  const link=document.createElement('a');link.href='https://www.exchangerate-api.com';link.textContent='مصدر أسعار الصرف · ExchangeRate-API';link.target='_blank';link.rel='noopener';box.append(link)
 }
})()
