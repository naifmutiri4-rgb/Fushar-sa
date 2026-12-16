import {DatabaseSync} from 'node:sqlite'
import {copyFileSync,existsSync,renameSync} from 'node:fs'
import {createDecipheriv} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const target=process.env.DB_FILE||'fushar.sqlite'
const source=process.argv[2]
if(!source||process.argv[3]!=='--server-stopped')throw Error('Stop server then run node restore.mjs FILE --server-stopped')
const db=new DatabaseSync(source,{readOnly:true})
if(db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok'||!db.prepare('SELECT hash FROM settings WHERE id=1').get())throw Error('Invalid backup')
const otp=db.prepare("SELECT v FROM records WHERE kind='security' AND k='otp'").get()
const cipher=db.prepare('SELECT secret FROM codes LIMIT 1').get()?.secret
if(cipher||otp){
 const value=cipher?Buffer.from(cipher):Buffer.from(JSON.parse(otp.v),'base64')
 const key=readFileSync(target+'.key')
 const decipher=createDecipheriv('aes-256-gcm',key,value.subarray(0,12))
 decipher.setAuthTag(value.subarray(-16))
 decipher.update(value.subarray(12,-16))
 decipher.final()
}
db.close()
if(existsSync(target))copyFileSync(target,target+'.before-'+Date.now())
copyFileSync(source,target+'.incoming')
renameSync(target+'.incoming',target)
