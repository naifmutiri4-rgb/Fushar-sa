export const types={
 numbers:'أرقام المكتبة',timeline:'مراحل الشراء',helpSearch:'بحث الأسئلة',code:'نسخ الكوبون',share:'مشاركة المتجر',
 quickSearch:'فتح البحث',install:'دليل التشغيل التفاعلي',customer:'دخول الحساب',basket:'الوصول للسلة',
 supportLink:'التواصل المباشر',legal:'السياسات',socialProof:'مشتركو الأسبوع',cover:'غلاف بعنوان',
 categories:'فهرس الأقسام',trailer:'فيديو تعريفي',budget:'فلتر الميزانية',
 text:'نص حر',announcement:'شريط إعلان',quote:'اقتباس',callout:'دعوة للشراء',faq:'سؤال وجواب',
 photo:'بنر صورة',pair:'بنر مزدوج',trio:'بنر ثلاثي',gallery:'معرض صور',slider:'عارض شرائح',
 film:'فيديو التشغيل',countdown:'عد تنازلي',links:'اختصارات',stories:'قصص مصوّرة',posters:'مكتبة بوسترات',
 trust:'شريط ضمانات',steps:'خطوات مرقّمة',plans:'اختيار المدة',plan:'باقة مختارة',compare:'مقارنة الأسعار',
 support:'مركز المساعدة',devices:'الأجهزة المدعومة',payments:'وسائل الدفع',divider:'فاصل بعنوان'
}
export const destinations={'#shop':'الباقات','#faq':'الأسئلة','#devices':'التشغيل','#top':'أعلى الصفحة','/terms':'الشروط','/privacy':'الخصوصية','/refund':'الاسترجاع'}
export const mediaCount={cover:1,photo:1,pair:2,trio:3,gallery:3,slider:3}
export function blockData(input,check,image){
 const items=input??[]
 check(Array.isArray(items)&&items.length<=24)
 return items.map(b=>{
  check(b&&typeof b.id==='string'&&/^block-[a-z0-9-]{1,44}$/.test(b.id))
  check(typeof b.type==='string'&&Object.hasOwn(types,b.type))
  const {id,type,title,body,url,device,images=[],end='',plan=0}=b
  check(typeof title==='string'&&title.trim()&&title.length<=90,'أدخل عنوان العنصر')
  check(typeof body==='string'&&body.length<=400)
  if(type==='code')check(body.trim(),'أدخل رمز الكوبون في النص')
  check(typeof url==='string'&&Object.hasOwn(destinations,url))
  check(['all','phone','desktop'].includes(device))
  check(Array.isArray(images)&&images.length===(mediaCount[type]||0),'أكمل صور العنصر')
  for(const src of images)check(image(src),'اختر الصور من المكتبة')
  check(typeof end==='string'&&(!end||(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(end)&&Number.isFinite(Date.parse(end+'+03:00')))))
  check(type!=='countdown'||end,'حدد نهاية العرض بتوقيت الرياض')
  check(Number.isInteger(plan)&&plan>=0&&plan<5)
  return {id,type,title,body,url,device,images,end,plan}
 })
}
export function landingData(pages=[],check,image){
 check(Array.isArray(pages)&&pages.length<=8)
 const keys=new Set()
 return pages.map(p=>{
  check(p&&typeof p.slug==='string'&&/^[a-z][a-z0-9-]{0,32}$/.test(p.slug)&&!keys.has(p.slug),'اختر رابطًا فريدًا يبدأ بحرف إنجليزي صغير')
  keys.add(p.slug)
  check(typeof p.title==='string'&&p.title.trim()&&p.title.length<=56,'أدخل عنوان الصفحة')
  check(typeof p.text==='string'&&p.text.length<=1600)
  check(p.image===''||image(p.image),'اختر صورة من المكتبة')
  check(['landing','category','policy'].includes(p.kind))
  check(['footer','both','direct'].includes(p.menu))
  check(Array.isArray(p.plans)&&p.plans.length<=5&&p.plans.every(n=>Number.isInteger(n)&&n>=0&&n<5))
  return {slug:p.slug,title:p.title,text:p.text,image:p.image,kind:p.kind,menu:p.menu,plans:[...new Set(p.plans)]}
 })
}
