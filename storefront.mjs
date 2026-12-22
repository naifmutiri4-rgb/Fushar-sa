// Only known blocks can be moved. Purchase and help anchors stay reachable.
export const sections={
 poem:'البيت الشعري',features:'المزايا',products:'الباقات',extra:'منتجات إضافية',
 library:'المكتبة',apps:'التطبيقات',guide:'التسليم والأجهزة',reviews:'التقييمات',faq:'الأسئلة',finale:'الخاتمة'
}
const required=['products','guide','faq']
// Persist only stable IDs. The owner's editor and server renderer share the schema.
const presets={
 classic:{name:'الواجهة الحالية',card:'original',header:'plain',footer:'columns',desktopCols:5,mobileCols:2},
 mashhad:{name:'مشهد',card:'cinema',header:'glass',footer:'panels',desktopCols:5,mobileCols:2},
 waraq:{name:'ورق',card:'paper',header:'inset',footer:'compact',desktopCols:3,mobileCols:2},
 mudarraj:{name:'مدرّج',card:'row',header:'stripe',footer:'columns',desktopCols:2,mobileCols:1}
}
const choices={
 card:['البطاقات',{original:'الأصلية',cinema:'سينمائية',paper:'فاتحة',row:'أفقية',ticket:'تذكرة',border:'إطار'}],
 header:['الهيدر',{plain:'عادي',glass:'زجاجي',inset:'عائم',stripe:'بخط ملوّن'}],
 footer:['الفوتر',{columns:'أعمدة',panels:'مربعات',compact:'مختصر'}],
 desktopCols:['أعمدة الكمبيوتر',[2,3,4,5]],
 mobileCols:['أعمدة الجوال',[1,2]],
 accent:['لون التمييز',{auto:'حسب الثيم',lime:'ليموني',ice:'فيروزي',lavender:'بنفسجي فاتح',gold:'ذهبي'}]
}
const options={presets,choices}
function normalize(input,check){
 const theme=input.theme===undefined?'classic':input.theme
 check(typeof theme==='string'&&Object.hasOwn(presets,theme),'الثيم غير متاح')
 const data={theme}
 for(const [key,[label,list]] of Object.entries(choices)){
  const v=input[key]===undefined?presets[theme][key]??'auto':input[key]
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
const defaults=()=>({theme:'classic',...Object.fromEntries(Object.keys(choices).map(k=>[k,presets.classic[k]??'auto'])),order:Object.keys(sections),disabled:[],desktop:'',mobile:'',alt:'',spacing:0,radius:18})
export function designStore({get,put,check,log,transaction}){
 const read=()=>get('storefront','layout')||{revision:0,live:defaults(),draft:null,previous:null}
 function validate(input){
  const {order,disabled,desktop,mobile,alt,spacing,radius}=input||{}
  check(Array.isArray(order)&&order.length===Object.keys(sections).length&&Object.keys(sections).every(k=>order.includes(k)),'ترتيب غير مكتمل')
  check(Array.isArray(disabled)&&disabled.length<=order.length&&disabled.every(k=>order.includes(k)&&!required.includes(k)))
  for(const url of [desktop,mobile])check(url===''||(typeof url==='string'&&/^\/image\/[a-f0-9]{64}$/.test(url)&&get('image',url.slice(7))!=null),'ارفع الصورة من مكتبة المتجر')
  check(typeof alt==='string'&&alt.length<=160&&(!desktop&&!mobile||alt.trim()),'أضف وصف البنر')
  check([0,12,24,36].includes(spacing)&&[8,12,18,24].includes(radius))
  return {...normalize(input,check),order,disabled,desktop,mobile,alt,spacing,radius}
 }
 function update(body,actor){
  return transaction(()=>{
   const state=read()
   check(state.revision===body.revision,'تغيّرت النسخة. أعد فتح المحرر قبل الحفظ')
   switch(body.action){
    case 'save':state.draft=validate(body.layout);break
    case 'publish':check(state.draft,'احفظ مسودة أولاً');state.previous=state.live;state.live=validate(state.draft);state.draft=null;break
    case 'restore':check(state.previous,'لا توجد نسخة سابقة');[state.previous,state.live]=[state.live,state.previous];state.draft=null;break
    case 'discard':state.draft=null;break
    default:check(false)
   }
   state.revision++
   put('storefront','layout',state)
   log(actor,({save:'حفظ مسودة',publish:'نشر',restore:'استعادة',discard:'حذف مسودة'})[body.action]+' واجهة المتجر '+state.revision)
   return state
  })
 }
 return {read,update,sections,required,options}
}
