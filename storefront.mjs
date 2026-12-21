// Only known blocks can be moved. Purchase and help anchors stay reachable.
export const sections={
 poem:'البيت الشعري',features:'المزايا',products:'الباقات',extra:'منتجات إضافية',
 library:'المكتبة',apps:'التطبيقات',guide:'التسليم والأجهزة',reviews:'التقييمات',faq:'الأسئلة',finale:'الخاتمة'
}
const required=['products','guide','faq']
const defaults=()=>({order:Object.keys(sections),disabled:[],desktop:'',mobile:'',alt:'',spacing:0,radius:18})
export function designStore({get,put,check,log,transaction}){
 const read=()=>get('storefront','layout')||{revision:0,live:defaults(),draft:null,previous:null}
 function validate(input){
  const {order,disabled,desktop,mobile,alt,spacing,radius}=input||{}
  check(Array.isArray(order)&&order.length===Object.keys(sections).length&&Object.keys(sections).every(k=>order.includes(k)),'ترتيب غير مكتمل')
  check(Array.isArray(disabled)&&disabled.length<=order.length&&disabled.every(k=>order.includes(k)&&!required.includes(k)))
  for(const url of [desktop,mobile])check(url===''||(typeof url==='string'&&/^\/image\/[a-f0-9]{64}$/.test(url)&&get('image',url.slice(7))!=null),'ارفع الصورة من مكتبة المتجر')
  check(typeof alt==='string'&&alt.length<=160&&(!desktop&&!mobile||alt.trim()),'أضف وصف البنر')
  check([0,12,24,36].includes(spacing)&&[8,12,18,24].includes(radius))
  return {order,disabled,desktop,mobile,alt,spacing,radius}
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
 return {read,update,sections,required}
}
