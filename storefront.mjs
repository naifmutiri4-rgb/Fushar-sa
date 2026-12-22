import {types,destinations,mediaCount,blockData,landingData} from './themes/components.mjs'
import classic from './themes/classic.mjs'
import mashhad from './themes/mashhad.mjs'
import waraq from './themes/waraq.mjs'
import mudarraj from './themes/mudarraj.mjs'
// Only known blocks can be moved. Purchase and help anchors stay reachable.
export const sections={
 poem:'البيت الشعري',features:'المزايا',products:'الباقات',extra:'منتجات إضافية',
 library:'المكتبة',apps:'التطبيقات',guide:'التسليم والأجهزة',reviews:'التقييمات',faq:'الأسئلة',finale:'الخاتمة'
}
const required=['products','guide','faq']
// Persist only stable IDs. The owner's editor and server renderer share the schema.
const presets={classic,mashhad,waraq,mudarraj}
const choices={
 card:['البطاقات',{original:'الأصلية',cinema:'سينمائية',paper:'فاتحة',row:'أفقية',ticket:'تذكرة',border:'إطار',soft:'ناعم',strip:'شريط',split:'مقسوم',minimal:'بسيط'}],
 header:['الهيدر',{plain:'عادي',glass:'زجاجي',inset:'عائم',stripe:'بخط ملوّن',narrow:'مركزي',gradient:'متدرج'}],
 footer:['الفوتر',{columns:'أعمدة',panels:'مربعات',compact:'مختصر',line:'مسطّر',split:'عمودان',center:'وسطي'}],
 desktopCols:['أعمدة الكمبيوتر',[2,3,4,5]],
 mobileCols:['أعمدة الجوال',[1,2]],
 accent:['لون التمييز',{auto:'حسب الثيم',lime:'ليموني',ice:'فيروزي',lavender:'بنفسجي فاتح',gold:'ذهبي'}]
}
Object.assign(choices,{
 productView:['تفاصيل الباقة',{normal:'عادي',emphasis:'إبراز السعر والمزايا'}],
 accountView:['خيارات حسابي',{normal:'قائمة',tiles:'بطاقات'}],
 searchView:['البحث',{normal:'كامل الشاشة',dialog:'نافذة'}],
 cartView:['السلة والدفع',{normal:'عادي',summary:'إبراز الملخص'}],
 iconStyle:['الأيقونات',{normal:'افتراضي',bold:'عريض',fine:'رفيع'}],
 motion:['الحركة',{auto:'حسب الجهاز',off:'ثابت'}],
 font:['الخط',{brand:'ثمانية',system:'خط الجهاز'}],
 shade:['ظلال البطاقات',{auto:'الثيم',flat:'بدون ظل',raised:'بارزة'}],
 nav:['تنقل الجوال',{normal:'عادي',floating:'عائم'}],
 panels:['النوافذ والحساب والدفع',{normal:'عادية',round:'مستديرة',flat:'مستقيمة'}],
 ratio:['مساحة صورة الباقة',{square:'مربعة',portrait:'طولية',wide:'عريضة'}],
 mode:['مظهر المتجر',{normal:'الثيم',light:'نهاري',dark:'ليلي'}]
})
const options={presets,choices,types,destinations,mediaCount}
function normalize(input,check){
 const theme=input.theme===undefined?'classic':input.theme
 check(typeof theme==='string'&&Object.hasOwn(presets,theme),'الثيم غير متاح')
 const data={theme}
 for(const [key,[label,list]] of Object.entries(choices)){
  const v=input[key]===undefined?presets[theme][key]??Object.keys(list)[0]:input[key]
  check(Array.isArray(list)?list.includes(v):typeof v==='string'&&Object.hasOwn(list,v),'تحقق من '+label)
  data[key]=v
 }
 check(data.card!=='row'||(data.mobileCols===1&&data.desktopCols===2),'البطاقة الأفقية تحتاج عمودًا للجوال وعمودين للكمبيوتر')
 return data
}
export function themeMarkup(html,layout){
 const config=normalize(layout,(ok)=>{if(!ok)throw Error('Invalid stored theme')})
 const attrs=Object.entries(config).map(([key,v])=>'data-fs-'+key.toLowerCase()+'="'+v+'"').join(' ')
 return html.replace('<html lang="ar"', '<html '+attrs+' lang="ar"')
}
const defaults=()=>({theme:'classic',...Object.fromEntries(Object.keys(choices).map(k=>[k,presets.classic[k]??Object.keys(choices[k][1])[0]])),blocks:[],pages:[],css:'',order:Object.keys(sections),disabled:[],desktop:'',mobile:'',alt:'',spacing:0,radius:18})
export function designStore({get,put,check,log,transaction}){
 const read=()=>get('storefront','layout')||{revision:0,live:defaults(),draft:null,previous:null}
 function validate(input){
  const {order,disabled,desktop,mobile,alt,spacing,radius}=input||{}
  const image=src=>typeof src==='string'&&/^\/image\/[a-f0-9]{64}$/.test(src)&&get('image',src.slice(7))!=null
  const pages=landingData(input?.pages,check,image)
  const blocks=blockData(input?.blocks,check,image)
  const css=input?.css??''
  check(typeof css==='string'&&css.length<1000&&css.split(';').every(r=>!r.trim()||/^\s*--fs-(?:accent|panel|title)\s*:\s*#[a-f0-9]{6}\s*$/i.test(r)),'استخدم متغيرات الألوان المسموحة')
  const keys=[...Object.keys(sections),...blocks.map(b=>b.id)]
  check(Array.isArray(order)&&order.length===keys.length&&new Set(keys).size===keys.length&&keys.every(k=>order.includes(k)),'ترتيب غير مكتمل')
  check(Array.isArray(disabled)&&disabled.length<=order.length&&disabled.every(k=>order.includes(k)&&!required.includes(k)))
  for(const url of [desktop,mobile])check(url===''||(typeof url==='string'&&/^\/image\/[a-f0-9]{64}$/.test(url)&&get('image',url.slice(7))!=null),'ارفع الصورة من مكتبة المتجر')
  check(typeof alt==='string'&&alt.length<=160&&(!desktop&&!mobile||alt.trim()),'أضف وصف البنر')
  check([0,12,24,36].includes(spacing)&&[8,12,18,24].includes(radius))
  return {...normalize(input,check),blocks,pages,css,order,disabled,desktop,mobile,alt,spacing,radius}
 }
 function update(body,actor){
  return transaction(()=>{
   const state=read()
   check(state.revision===body.revision,'تغيّرت النسخة. أعد فتح المحرر قبل الحفظ')
   state.history??=[]
   state.copies??=[]
   state.installed??={}
   if(['publish','restore'].includes(body.action)){
    state.history.unshift({revision:state.revision,at:Date.now(),layout:state.live})
    state.history.length=Math.min(10,state.history.length)
   }
   switch(body.action){
    case 'recover':{
     const found=state.history.find(x=>x.revision===body.source)
     check(found,'الإصدار غير موجود')
     state.draft=validate(found.layout);break
    }
    case 'copy':{
     check(state.copies.length<12,'احذف نسخة قبل إضافة أخرى')
     check(typeof body.name==='string'&&body.name.trim()&&body.name.length<=48)
     state.copies.unshift({id:state.revision,name:body.name,layout:validate(body.layout)})
     break
    }
    case 'remove':case 'load':{
     const item=state.copies.find(c=>c.id===body.source)
     check(item)
     if(body.action==='remove')state.copies=state.copies.filter(c=>c!==item)
     else state.draft=validate(item.layout)
     break
    }
    case 'save':state.draft=validate(body.layout);break
    case 'publish':check(state.draft,'احفظ مسودة أولاً');state.previous=state.live;state.live=validate(state.draft);state.draft=null;break
    case 'restore':check(state.previous,'لا توجد نسخة سابقة');[state.previous,state.live]=[state.live,state.previous];state.draft=null;break
    case 'discard':state.draft=null;break
    default:check(false)
   }
   if(['save','publish'].includes(body.action)){
    const layout=state.draft||state.live
    state.installed[layout.theme]={version:presets[layout.theme].version,layout}
   }
   state.revision++
   put('storefront','layout',state)
   log(actor,({copy:'استنساخ',load:'تحميل نسخة',remove:'حذف نسخة',recover:'فتح إصدار',save:'حفظ مسودة',publish:'نشر',restore:'استعادة',discard:'حذف مسودة'})[body.action]+' واجهة المتجر '+state.revision)
   return state
  })
 }
 return {read,update,sections,required,options}
}
