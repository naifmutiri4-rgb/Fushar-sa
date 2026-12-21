/* FS design manager. Works with existing authenticated admin editor and post(). */
(() => {
 const themes={
  cinema:{name:'سينمائي',heroAccent:'#DAFF55',heroTitle:'#F8F7FF',cardOutline:'#50476D',cardShadow:'soft',sectionAccent:'#DAFF55',faqOutline:'#50476D',motionMode:'subtle'},
  midnight:{name:'منتصف الليل',heroAccent:'#8BDFFF',heroTitle:'#FFFFFF',cardOutline:'#425976',cardShadow:'soft',sectionAccent:'#8BDFFF',faqOutline:'#425976',motionMode:'subtle'},
  gold:{name:'ذهبي',heroAccent:'#F2C46D',heroTitle:'#FFFFFF',cardOutline:'#77623C',cardShadow:'none',sectionAccent:'#F2C46D',faqOutline:'#77623C',motionMode:'subtle'}
 }
 const fields={heroAccent:'لون إبراز العنوان الرئيسي',heroTitle:'لون العنوان الرئيسي',cardOutline:'حدود بطاقات الباقات والمنتجات',sectionAccent:'لون عناوين الأقسام',faqOutline:'حدود الأسئلة الشائعة'}
 const hex=/^#[0-9a-f]{6}$/i
 const make=(tag,props={},text='')=>{const e=document.createElement(tag);Object.assign(e,props);if(text)e.textContent=text;return e}
 window.fsOpenDesign=function(){
  if(data.role!=='owner'||!data.fsDesign)return
  const state=data.fsDesign
  editor.replaceChildren()
  const h=make('h2',{},'مدير تصاميم FS')
  const status=make('p',{className:'itNote'},'التصميم النشط: '+(state.active?.name||'التصميم الأصلي')+' · المسودة: '+(state.draft?.name||'لا توجد'))
  const locked=make('p',{className:'itNote'},'🔒 السلة وCheckout والدفع والحساب والاشتراكات محمية. لا يقبل النظام CSS أو JavaScript خارجيًا.')
  editor.append(h,status,locked)
  const controls={}
  function field(title,el){const label=make('label',{},title);label.append(el);editor.append(label);return el}
  const preset=make('select')
  preset.add(new Option('اختر قالبًا',''));Object.entries(themes).forEach(([k,v])=>preset.add(new Option(v.name,k)))
  field('قوالب التصميم',preset)
  controls.name=field('اسم التصميم',make('input',{maxLength:48,required:true}))
  for(const [k,label] of Object.entries(fields))controls[k]=field(label,make('input',{type:'color'}))
  controls.cardShadow=make('select');controls.cardShadow.add(new Option('بدون ظل','none'));controls.cardShadow.add(new Option('ناعم','soft'));field('ظل البطاقات',controls.cardShadow)
  controls.motionMode=make('select');controls.motionMode.add(new Option('خفيفة — المميزات والأجهزة والأسئلة','subtle'));controls.motionMode.add(new Option('إيقاف الحركات الإضافية','off'));field('حركات FS الإضافية (MotionSites)',controls.motionMode)
  const sample=make('div',{className:'heroPrev'})
  sample.style.cssText='background:#131124;padding:20px;border-radius:14px;display:grid;gap:14px;'
  const headline=make('strong',{},'كل اللي تبي تشوفه،');const accent=make('strong',{},'في فشار TV.');const section=make('span',{},'اختر باقتك.');const card=make('div',{},'بطاقة باقة · معاينة فقط');const faq=make('div',{},'الأسئلة الشائعة')
  for(const e of [card,faq])e.style.cssText='padding:14px;border-radius:12px;background:#1a1631;color:#fff'
  sample.append(headline,accent,section,card,faq)
  editor.append(make('p',{className:'itNote'},'معاينة تمثيلية للألوان والحدود؛ الحركات الإضافية تعمل على أقسام المتجر فقط.'),sample)
  const read=()=>Object.fromEntries(Object.entries(controls).map(([k,e])=>[k,e.value]))
  function preview(){const t=read();headline.style.color=t.heroTitle;accent.style.color=t.heroAccent;section.style.color=t.sectionAccent;card.style.outline='1px solid '+t.cardOutline;card.style.boxShadow=t.cardShadow==='soft'?'0 8px 24px rgb(0 0 0 / 22%)':'none';faq.style.outline='1px solid '+t.faqOutline}
  const set=t=>{for(const [k,e] of Object.entries(controls))e.value=k==='motionMode'?(t[k]??'subtle'):t[k];preview()}
  set(state.draft||state.active||themes.cinema)
  Object.values(controls).forEach(e=>e.addEventListener('input',preview))
  preset.onchange=()=>{if(themes[preset.value])set(themes[preset.value])}
  const upload=field('استيراد إعدادات تصميم JSON (حتى 8 KB)',make('input',{type:'file',accept:'.json,application/json'}))
  upload.onchange=async()=>{try{
   const f=upload.files[0];if(!f||f.size>8192)throw Error()
   const t=JSON.parse(await f.text());if(!t||typeof t!=='object'||Array.isArray(t)||Object.keys(t).some(k=>!Object.hasOwn(controls,k))||Object.keys(controls).some(k=>k!=='motionMode'&&!Object.hasOwn(t,k))||(Object.hasOwn(t,'motionMode')&&!['subtle','off'].includes(t.motionMode))||typeof t.name!=='string'||!t.name.trim()||t.name.length>48||! /^[\p{L}\p{N} _-]+$/u.test(t.name)||Object.keys(fields).some(k=>typeof t[k]!=='string'||!hex.test(t[k]))||!['none','soft'].includes(t.cardShadow))throw Error()
   set(t);preset.value='';notice('تم استيراد الخيارات؛ احفظ المسودة للمراجعة')
  }catch{alert('ملف غير صالح. استخدم نموذج JSON المصدّر من مدير التصاميم.')}finally{upload.value=''}}
  function button(title,fn,disabled=false){const b=make('button',{type:'button',disabled},title);b.onclick=fn;editor.append(b);return b}
  button('تصدير إعدادات JSON',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(read(),null,2)],{type:'application/json'}));const a=make('a',{href:url,download:'fs-theme.json'});a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)})
  const update=(action,theme)=>post('record',{kind:'fsDesign',action,revision:state.revision,...(theme?{theme}:{})})
  button('تفعيل المسودة المحفوظة',()=>{if(confirm('تفعيل المسودة المحفوظة للزوار؟ لن تشمل اختيارات لم تحفظها.'))update('publish')},!state.draft)
  button('رجوع إلى الإصدار السابق',()=>{if(confirm('استعادة التصميم السابق؟'))update('rollback')},!state.canRollback)
  button('استعادة التصميم الأصلي',()=>{if(confirm('إيقاف التصميم المخصص؟'))update('default')},!state.active)
  editor.append(make('button',{type:'submit',className:'active'},'حفظ مسودة'))
  editor.onsubmit=e=>{e.preventDefault();update('draft',read())}
  modal.showModal()
 }
 window.fsOpenOperational=function(){
  if(data.role!=='owner')return
  const old=data.records.appearance.main||{}
  editor.replaceChildren(make('h2',{},'إعدادات تشغيل الواجهة'))
  function field(title,key,el){const l=make('label',{},title);el.name=key;l.append(el);editor.append(l);return el}
  field('إعلان الباقات','banner',make('input',{value:old.banner||'',maxLength:120}))
  field('عنوان المنتجات الأخرى','moreTitle',make('input',{value:old.moreTitle||'',maxLength:40}))
  for(const [k,label,opts] of [['maintenance','حالة المتجر',[['off','مفتوح'],['on','صيانة']]],['moreOn','المنتجات الإضافية',[['on','ظاهر'],['off','مخفي']]]]){
   const select=make('select');opts.forEach(([v,t])=>select.add(new Option(t,v)));select.value=old[k]||opts[0][0];field(label,k,select)
  }
  editor.append(make('button',{type:'submit',className:'active'},'حفظ إعدادات التشغيل'))
  editor.onsubmit=e=>{e.preventDefault();post('record',{kind:'appearance',key:'main',values:Object.fromEntries(new FormData(editor))})}
  modal.showModal()
 }
})()
