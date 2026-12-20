import {readFileSync} from 'node:fs'
import {hashPw,newSalt,strong} from './admin-password.mjs'

if(process.stdin.isTTY)throw Error('Provide the setup password over standard input from a secure prompt')
const password=readFileSync(0,'utf8').replace(/\r?\n$/,'')
if(!strong(password))throw Error('Use at least 8 characters, including a number and a symbol')
const salt=newSalt()
process.stdout.write(salt+':'+hashPw(password,salt).toString('hex')+'\n')
