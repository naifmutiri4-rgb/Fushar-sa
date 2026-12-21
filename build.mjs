import {readFileSync,writeFileSync} from 'node:fs'
import {minify} from 'terser'
import CleanCSS from 'clean-css'
for(const name of ['cart','catalog','account','ui','layout']){
 const path='dist/assets/'+name+'.js'
 const {code}=await minify(readFileSync(path,'utf8'),{mangle:false,compress:false})
 writeFileSync(path,code)
}
const source=readFileSync('assets/store.css','utf8').replace(/@import "([a-z-]+\.css)";/g,(_,file)=>readFileSync('assets/'+file,'utf8'))
const css=new CleanCSS({level:0,rebase:false}).minify(source)
if(css.errors.length)throw Error(css.errors.join(' '))
writeFileSync('dist/assets/store.css',css.styles)
const pages={
 'apple-tv':['تشغيل فشار على Apple TV','افتح App Store على Apple TV وثبّت المشغّل المذكور في دليل التشغيل.','اختر تسجيل الدخول ببيانات الاشتراك، وانسخ عنوان السيرفر واسم المستخدم وكلمة المرور من حسابي.','احفظ القائمة وانتظر تحميل القنوات. إذا تعذّر الاتصال، راجع عنوان السيرفر كاملًا مع رقم المنفذ.'],
 'smart-tv':['تشغيل فشار على شاشات Samsung وLG','افتح متجر التطبيقات على الشاشة وابحث عن مشغّل يدعم بيانات اشتراكك. يختلف التوفر حسب الموديل والمنطقة.','من قائمة حسابي افتح متابعة وتجديد اشتراكي. أدخل بيانات التفعيل في المشغّل كما تظهر لك.','تأكد من سرعة الاتصال قبل اختيار جودة عالية. لا ترسل كلمة المرور للدعم.'],
 'compare':['مقارنة باقات فشار TV','تضم الباقات المحتوى نفسه. الاختلاف في مدة الاشتراك وتكلفته.','إذا كنت تجرّب الخدمة لأول مرة، ابدأ بشهر. إذا كنت تستخدمها باستمرار، قارن تكلفة اليوم في الباقات الأطول.','راجع التوفير والسعر النهائي في السلة قبل تأكيد الطلب.'],
 '404':['الصفحة غير موجودة','يمكن تغيّر الرابط. تقدر ترجع وتختار باقتك من المتجر.']
}
const origin='https://fushar-sa.com/'
for(const [slug,[title,...lines]] of Object.entries(pages)){
 const meta=slug==='404'?'<meta name="robots" content="noindex">':'<link rel="canonical" href="'+origin+slug+'">'
 const body=lines.map(p=>'<p>'+p+'</p>').join('')
 writeFileSync('dist/'+slug+'.html','<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+title+' | فشار</title>'+meta+'<script src="/admin/fonts.js" defer></script><style>body{background:#120F22;color:#F8F7FF;font:18px/1.8 THs,sans-serif;max-width:36em;margin:10vh auto;padding:24px}h1{font:700 2em/1.35 THd,sans-serif}p{color:#C7C2E4}a{background:#DAFF55;color:#131124;display:inline-block;padding:12px 24px;border-radius:16px;text-decoration:none;font-weight:bold}</style><img width="72" height="72" alt="فشار" src="/assets/icon192.png"><h1>'+title+'</h1>'+body+'<a href="/#shop">تصفح الباقات</a></html>')
}
const urls=['','terms','refund','privacy',...Object.keys(pages).filter(k=>k!=='404')]
writeFileSync('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>'<url><loc>'+origin+u+'</loc></url>').join('')+'</urlset>')
