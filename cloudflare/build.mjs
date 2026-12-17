import {rmSync,mkdirSync,cpSync} from 'node:fs'
const out='.cf-static'
rmSync(out,{recursive:true,force:true})
mkdirSync(out+'/admin',{recursive:true})
cpSync('assets',out+'/assets',{recursive:true})
cpSync('admin/fonts.js',out+'/admin/fonts.js')
