import {createApp} from '../engine.mjs'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {createServer} from 'node:http'
import {randomUUID} from 'node:crypto'
const dir=mkdtempSync(tmpdir()+'/customer-'),real=global.fetch
Object.assign(process.env,{ADMIN_PASSWORD:randomUUID()+'1!A',ADMIN_PASSWORD_HASH:'',TWILIO_ACCOUNT_SID:'dummy',TWILIO_AUTH_TOKEN:'dummy',TWILIO_VERIFY_SERVICE_SID:'test'})
const app=createApp(dir+'/fixture.sqlite')
const srv=createServer(app.handle)
await new Promise(done=>srv.listen(0,'127.0.0.1',done))
const to='+966500000000'
global.fetch=async(url,init)=>Response.json({service_sid:'test',to,status:init.body.get('Code')==='0123'?'approved':'pending'})
const call=(route,body,cookie='',ip='1')=>real('http://127.0.0.1:'+srv.address().port+'/api/'+route,{method:body?'POST':'GET',headers:{'x-fushar':'1','x-real-ip':ip,cookie},body:JSON.stringify(body)})
try{
 assert.equal((await call('customerotp',{to})).status,200)
 assert.equal((await call('customerotp',{to})).status,429)
 assert.equal((await call('customerverify',{to,code:'5555'})).status,400)
 const result=await call('customerverify',{to,code:'0123'})
 assert.equal(result.status,200)
 const header=result.headers.get('set-cookie')
 for(const flag of ['HttpOnly','Secure','SameSite=Lax','Path=/','Max-Age=2592000'])assert.ok(header.includes(flag))
 const cookie=header.split(';')[0]
 assert.equal((await (await call('me',undefined,cookie,'2')).json()).profile.phone,to)
 assert.equal((await (await call('me')).json()).profile,null)
 assert.equal((await call('logout',{},cookie)).status,200)
 assert.equal((await (await call('me',undefined,cookie)).json()).profile,null)
 console.log('PASS: mocked OTP, rate limits, IP-independent session and revocation')
}finally{global.fetch=real;srv.close();app.finish();rmSync(dir,{recursive:true,force:true})}
process.exit(0)
