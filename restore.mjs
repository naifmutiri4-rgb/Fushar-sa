import {DatabaseSync} from 'node:sqlite'
import {copyFileSync,existsSync,renameSync,constants} from 'node:fs'
import {createDecipheriv} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
process.umask(0o077)
const target=process.env.DB_FILE||'fushar.sqlite'
const source=process.argv[2]
if(!source||process.argv[3]!=='--server-stopped')throw Error('Stop server then run node restore.mjs FILE --server-stopped')
const db=new DatabaseSync(source,{readOnly:true})
if(db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok'||!db.prepare('SELECT hash FROM settings WHERE id=1').get())throw Error('Invalid backup')
const secrets=db.prepare("SELECT secret AS value FROM codes UNION ALL SELECT v FROM records WHERE kind='staffOtp' OR (kind='security' AND k IN ('otp','ownerLoginSealed'))").all()
const stockKey=process.env.STOCK_ENCRYPTION_KEY
if(stockKey&&!/^[a-f0-9]{64}$/i.test(stockKey))throw Error('Invalid stock encryption key')
const keys=[]
if(stockKey)keys.push(Buffer.from(stockKey,'hex'))
if(existsSync(target+'.key'))keys.push(readFileSync(target+'.key'))
function canDecrypt(value,key){
 try{
  const decipher=createDecipheriv('aes-256-gcm',key,value.subarray(0,12))
  decipher.setAuthTag(value.subarray(-16))
  decipher.update(value.subarray(12,-16))
  decipher.final()
  return true
 }catch{return false}
}
for(const {value} of secrets){
 const bytes=typeof value==='string'?Buffer.from(JSON.parse(value),'base64'):Buffer.from(value)
 if(!keys.some(key=>canDecrypt(bytes,key)))throw Error('Backup has data that cannot be decrypted with the configured keys')
}
db.close()
if(existsSync(target))copyFileSync(target,target+'.before-'+Date.now(),constants.COPYFILE_EXCL)
copyFileSync(source,target+'.incoming',constants.COPYFILE_EXCL)
const incoming=new DatabaseSync(target+'.incoming')
try{if(incoming.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='runtime'").get())incoming.exec('DELETE FROM runtime')}
finally{incoming.close()}
renameSync(target+'.incoming',target)
