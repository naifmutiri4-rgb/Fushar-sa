import {createHmac,randomBytes} from 'node:crypto'
export const gulf=/^\+(?:9665\d{8}|9715\d{8}|(?:965|974|968|973)\d{8})$/
const email=/^[^\s@]{1,64}@[^\s@]+\.[^\s@]+$/
const ttl=2592000000
const cookie=(token,age=ttl/1000)=>'session_token='+token+'; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age='+age
export function customerService({get,put,drop,vaultKey,limited,hit,ipOf,db}){
 const hash=x=>createHmac('sha256',vaultKey).update('customer:'+x).digest('hex')
 function session(req){
  const token=req.headers.cookie?.match(/(?:^|; *)session_token=([a-f0-9]{64})(?:;|$)/)?.[1]
  const key=token&&hash(token),row=key&&get('customerSession',key)
  return row?.expires>Date.now()?{key,uid:row.uid,profile:get('customerProfile',row.uid)}:null
 }
 async function route(path,req,res,send,body,user){
  const fail=(message,status=400)=>send(status,{message})
  if(req.headers.origin&&req.headers.origin!=='https://'+req.headers.host&&!['http://localhost:'+req.headers.host?.split(':')[1],'http://127.0.0.1:'+req.headers.host?.split(':')[1]].includes(req.headers.origin))return fail('طلب غير صالح',403)
  if(path==='/api/logout'){
   if(user)drop('customerSession',user.key)
   res.setHeader('Set-Cookie',[cookie('',0),'ftvc=; HttpOnly; Secure; SameSite=Strict; Path=/api/claim; Max-Age=0'])
   return send(200,{})
  }
  if(path==='/api/profile'){
   if(!user)return fail('سجّل دخولك',401)
   const name=String(body.name??'').trim(),contactEmail=String(body.email??'').trim()
   if(!name||name.length>50||contactEmail.length>150||(contactEmail&&!email.test(contactEmail)))return fail('راجع الاسم والبريد الإلكتروني')
   const profile={...user.profile,name,email:contactEmail}
   put('customerProfile',user.uid,profile)
   return send(200,{profile})
  }
  const verify=path==='/api/customerverify'
  const to=String(body.to??'').trim().toLowerCase()
  if(to.length>150||(!gulf.test(to)&&!email.test(to)))return fail('تحقق من رقم الجوال أو البريد')
  const uid=hash('to:'+to)
  const {TWILIO_ACCOUNT_SID:sid,TWILIO_AUTH_TOKEN:secret,TWILIO_VERIFY_SERVICE_SID:service}=process.env
  if(!sid||!secret||!service)return fail('تسجيل الدخول غير متاح حاليًا. يمكنك إتمام الطلب كضيف.',503)
  const ip=ipOf(req),bucket=verify?'checkOtp':'sendOtp'
  if(limited(bucket,uid,verify?5:3,600000)||limited(bucket+'Network',ip,verify?25:10,600000)||(!verify&&limited('otpMinute',uid,1,59000)))return fail('انتظر قليلاً قبل إعادة المحاولة',429)
  if(verify&&!/^\d{4}$/.test(String(body.code)))return fail('أدخل أربعة أرقام')
  hit(bucket,uid);hit(bucket+'Network',ip)
  if(!verify)hit('otpMinute',uid)
  let data
  try{
   const r=await fetch('https://verify.twilio.com/v2/Services/'+encodeURIComponent(service)+(verify?'/VerificationCheck':'/Verifications'),{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(6500),
    headers:{authorization:'Basic '+Buffer.from(sid+':'+secret).toString('base64')},
    body:new URLSearchParams({To:to,...(verify?{Code:body.code}:{Channel:gulf.test(to)?'sms':'email'})})})
   data=await r.json()
   if(!r.ok||data.service_sid!==service||data.to?.toLowerCase()!==to)throw Error()
  }catch{return fail(verify?'تعذّر التحقق. راجع الرمز أو اطلب رمزًا جديدًا.':'تعذّر إرسال الرمز. حاول لاحقًا.',verify?400:503)}
  if(!verify)return data.status==='pending'?send(200,{sent:true}):fail('تعذّر إرسال الرمز')
  if(data.status!=='approved')return fail('الرمز غير صحيح أو انتهت صلاحيته')
  const profile=get('customerProfile',uid)||{name:'',email:email.test(to)?to:'',phone:gulf.test(to)?to:''}
  put('customerProfile',uid,profile)
  if(user)drop('customerSession',user.key)
  db.prepare("DELETE FROM records WHERE kind='customerSession' AND json_extract(v,'$.expires')<=?").run(Date.now())
  const token=randomBytes(32).toString('hex')
  put('customerSession',hash(token),{uid,expires:Date.now()+ttl})
  res.setHeader('Set-Cookie',cookie(token))
  return send(200,{profile})
 }
 return {session,route}
}
