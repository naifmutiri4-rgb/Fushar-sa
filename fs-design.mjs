/** FS Design System: constrained, owner-controlled appearance only. */
const baseKeys=['name','heroAccent','heroTitle','cardOutline','cardShadow','sectionAccent','faqOutline']
const keys=[...baseKeys,'motionMode']
const hex=/^#[0-9a-f]{6}$/i
export const presets=Object.freeze({
 cinema:Object.freeze({name:'سينمائي',heroAccent:'#DAFF55',heroTitle:'#F8F7FF',cardOutline:'#50476D',cardShadow:'soft',sectionAccent:'#DAFF55',faqOutline:'#50476D',motionMode:'subtle'}),
 midnight:Object.freeze({name:'منتصف الليل',heroAccent:'#8BDFFF',heroTitle:'#FFFFFF',cardOutline:'#425976',cardShadow:'soft',sectionAccent:'#8BDFFF',faqOutline:'#425976',motionMode:'subtle'}),
 gold:Object.freeze({name:'ذهبي',heroAccent:'#F2C46D',heroTitle:'#FFFFFF',cardOutline:'#77623C',cardShadow:'none',sectionAccent:'#F2C46D',faqOutline:'#77623C',motionMode:'subtle'})
})
const invalid=()=>{throw new RangeError('تصميم غير صالح: استخدم حقول FS المحددة فقط وألوان HEX وخيارات الظل المعتمدة.')}
export function validateTheme(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!keys.includes(k))||baseKeys.some(k=>!Object.hasOwn(value,k)))invalid()
 if(typeof value.name!=='string'||!value.name.trim()||value.name.length>48||! /^[\p{L}\p{N} _-]+$/u.test(value.name))invalid()
 for(const k of ['heroAccent','heroTitle','cardOutline','sectionAccent','faqOutline'])if(typeof value[k]!=='string'||!hex.test(value[k]))invalid()
 if(!['none','soft'].includes(value.cardShadow))invalid()
 if(Object.hasOwn(value,'motionMode')&&!['subtle','off'].includes(value.motionMode))invalid()
 return Object.fromEntries(keys.map(k=>[k,k==='name'?value[k].trim():k==='motionMode'?(value[k]??'subtle'):value[k]]))
}
export const initialDesign=()=>({revision:0,draft:null,active:null,previous:null,canRollback:false})
export function changeDesign(previous,body){
 const state=previous||initialDesign()
 if(!Number.isSafeInteger(body.revision)||body.revision!==state.revision)throw new RangeError('تم تغيير التصميم من جلسة أخرى. حدّث الصفحة.')
 const next={...state,revision:state.revision+1}
 switch(body.action){
  case 'draft':next.draft=validateTheme(body.theme);break
  case 'publish':
   if(!state.draft)throw new RangeError('احفظ المسودة أولاً.')
   next.previous=state.active;next.active=validateTheme(state.draft);next.canRollback=true;break
  case 'rollback':
   if(!state.canRollback)throw new RangeError('لا يوجد تصميم سابق.')
   next.active=state.previous;next.previous=state.active;break
  case 'default':
   next.previous=state.active;next.active=null;next.canRollback=true;break
  default:throw new RangeError('إجراء غير مسموح.')
 }
 return next
}
// No selectors, CSS strings, URLs or scripts are accepted from the administrator.
export function themeCSS(theme){
 if(!theme)return ''
 const t=validateTheme(theme)
 return [
 '#top.fs-hero .fs-hero__headline-text{color:'+t.heroTitle+'}',
 '#top.fs-hero .fs-hero__headline-accent{color:'+t.heroAccent+'}',
 '#ftvPk > .fs-plan-card,#xpG .fs-product-card{outline:1px solid '+t.cardOutline+';outline-offset:-1px;box-shadow:'+(t.cardShadow==='soft'?'0 8px 24px rgb(0 0 0 / 22%)':'none')+'}',
 '#shop.fs-section h2.fs-section-title,#more.fs-section h2.fs-section-title,#why.fs-features h2.fs-section-title,#wall.fs-slider h2.fs-section-title,#reviews.fs-testimonials h2.fs-section-title,#faq.fs-faq h2.fs-section-title{color:'+t.sectionAccent+'}',
 '#faq.fs-faq details{outline:1px solid '+t.faqOutline+';outline-offset:-1px}',
 '#why.fs-features,#devices.fs-section,#faq.fs-faq{--fs-custom-motion-enabled:'+(t.motionMode==='off'?'0':'1')+';--fs-custom-motion-duration:'+(t.motionMode==='off'?'0ms':'280ms')+'}'
 ].join('\n')
}
