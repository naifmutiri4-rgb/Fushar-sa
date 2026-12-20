import {argon2Sync, randomBytes, scryptSync, timingSafeEqual} from 'node:crypto'

const KDF = {N:131072,r:8,p:1,maxmem:160*1024*1024}
export const passwordPrefix = 'v3$'
export const newSalt = () => passwordPrefix + randomBytes(24).toString('hex')
export const bootstrapLogin = () => process.env.ADMIN_SETUP_LOGIN || 'owner'

export function strong(value){
 return typeof value==='string'&&Array.from(value).length>=8&&value.length<=300&&/\p{Nd}/u.test(value)&&/[\p{P}\p{S}]/u.test(value)
}

export function hashPw(password,salt){
 if(salt.startsWith(passwordPrefix)){
  return argon2Sync('argon2id',{message:password,nonce:Buffer.from(salt.slice(passwordPrefix.length),'hex'),memory:19456,passes:2,parallelism:1,tagLength:64})
 }
 return scryptSync(password,salt,64,salt.startsWith('v2$')?KDF:{})
}

export function bootstrapPassword(){
 const configured=process.env.ADMIN_PASSWORD_HASH
 if(configured){
  const match=/^(v3\$[a-f0-9]{48}):([a-f0-9]{128})$/.exec(configured)
  if(!match)throw Error('Invalid ADMIN_PASSWORD_HASH')
  return {salt:match[1],hash:Buffer.from(match[2],'hex')}
 }
 const password=process.env.ADMIN_PASSWORD
 if(!strong(password))throw Error('Configure ADMIN_PASSWORD_HASH for initial setup')
 const salt=newSalt()
 return {salt,hash:hashPw(password,salt)}
}

export function verifyBootstrapPassword(password){
 if(!strong(password))return false
 if(!process.env.ADMIN_PASSWORD_HASH&&!process.env.ADMIN_PASSWORD)return false
 const {salt,hash}=bootstrapPassword()
 return timingSafeEqual(hashPw(password,salt),hash)
}
