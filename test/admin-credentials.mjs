import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Readable} from 'node:stream'
import {DatabaseSync} from 'node:sqlite'
import {hashPw,newSalt,verifyBootstrapPassword} from '../admin-password.mjs'
import {createApp} from '../engine.mjs'

const password='Fixture-password-27!'
const salt=newSalt()
delete process.env.ADMIN_PASSWORD
process.env.ADMIN_PASSWORD_HASH=salt+':'+hashPw(password,salt).toString('hex')
process.env.ADMIN_SETUP_LOGIN='fixture_first_admin'
process.env.TELEGRAM_BOT_TOKEN=''
assert.equal(verifyBootstrapPassword(password),true)
assert.equal(verifyBootstrapPassword('Invalid-fixture-27!'),false)

const dir=mkdtempSync(join(tmpdir(),'fushar-admin-credentials-'))
const path=join(dir,'fixture.sqlite')
const cloud={vaultKey:randomBytes(32)}
async function auth(app,route,body,cookie=''){
 let status
 let session
 const request=Object.assign(Readable.from([JSON.stringify(body)]),{url:'/api/'+route,method:'POST',headers:{'x-fushar':'1',cookie}})
 await app.handle(request,{writeHead(code){status=code},setHeader(key,value){if(key==='Set-Cookie')session=value.split(';')[0]},end(){}})
 return {status,session}
}
try{
 let app=createApp(path,cloud)
 assert.equal((await auth(app,'login',{name:'fixture_first_admin',password})).status,200)
 app.finish()
 const db=new DatabaseSync(path)
 const legacySalt='v2$'+randomBytes(24).toString('hex')
 db.prepare('UPDATE settings SET salt=?,hash=? WHERE id=1').run(legacySalt,hashPw(password,legacySalt))
 db.prepare("DELETE FROM records WHERE kind='security' AND k='ownerLoginSealed'").run()
 db.prepare("INSERT INTO records VALUES ('security','ownerLogin',?)").run(JSON.stringify('legacy_test_admin'))

 app=createApp(path,cloud)
 const owner=await auth(app,'login',{name:'legacy_test_admin',password})
 assert.equal(owner.status,200)
 assert.match(db.prepare('SELECT salt FROM settings').get().salt,/^v3\$/)
 assert.equal(db.prepare("SELECT 1 FROM records WHERE k='ownerLogin'").get(),undefined)
 assert.ok(db.prepare("SELECT 1 FROM records WHERE k='ownerLoginSealed' AND v NOT LIKE '%legacy_test_admin%'").get())

 const updated='Updated-fixture-27!'
 assert.equal((await auth(app,'password',{old:password,password:updated,newLogin:'updated_test_admin'},owner.session)).status,200)
 assert.equal((await auth(app,'login',{name:'legacy_test_admin',password})).status,401)
 assert.equal((await auth(app,'login',{name:'updated_test_admin',password:updated})).status,200)
 app.finish()
 db.close()
 console.log('PASS: hashed setup, legacy migration, owner rename and password rotation')
}finally{
 rmSync(dir,{recursive:true,force:true})
}
