import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {storage} from '../tenant.mjs'
import {designStore} from '../storefront.mjs'
const dir=mkdtempSync(tmpdir()+'/studio-'),dbs=[]
function open(id){
 const db=new DatabaseSync(storage({DB_FILE:dir+'/store',FUSHAR_STORE_ID:id}).db)
 dbs.push(db)
 db.exec('CREATE TABLE IF NOT EXISTS records(kind TEXT,k TEXT,v TEXT,PRIMARY KEY(kind,k))')
 return designStore({
  get:(kind,key)=>JSON.parse(db.prepare('SELECT v FROM records WHERE kind=? AND k=?').get(kind,key)?.v||'null'),
  put:(kind,key,val)=>db.prepare('INSERT OR REPLACE INTO records VALUES(?,?,?)').run(kind,key,JSON.stringify(val)),
  check:assert.ok,log:()=>{},transaction:fn=>fn()
 })
}
try{
 assert.throws(()=>storage({FUSHAR_STORE_ID:'../other'}))
 assert.equal(storage({}).prefix,'fushar/')
 assert.notEqual(storage({FUSHAR_STORE_ID:'a'}).prefix,storage({FUSHAR_STORE_ID:'b'}).prefix)
 const a=open('a'),b=open('b'),original=b.read().live
 const commit=(action,other={})=>a.update({revision:a.read().revision,action,...other},'owner')
 const block={id:'block-1',title:'تصميم تجريبي',body:'نص',device:'all',url:'#shop',type:'announcement'}
 const layout={...original,blocks:[block],order:[block.id,...original.order],css:'--fs-accent:#DAFF55;'}
 for(const extra of [{css:'@import "x"'},{order:[...layout.order,'abc']},{blocks:[{...block,url:'javascript:foo'}]},{blocks:[{...block,type:'photo',images:['/other']}]}])assert.throws(()=>commit('save',{layout:{...layout,...extra}}))
 commit('copy',{layout,name:'نسخة خاصة'})
 commit('load',{source:0})
 assert.equal(a.read().draft.blocks[0].title,block.title)
 commit('publish')
 assert.deepEqual(b.read().live,original)
 assert.equal(b.read().copies,undefined)
 assert.equal(open('a').read().live.blocks.length,1)
 commit('recover',{source:2})
 assert.deepEqual(a.read().draft,original)
 commit('remove',{source:0})
 assert.equal(a.read().copies.length,0)
 for(let i=0;i<12;i++){commit('save',{layout});commit('publish')}
 assert.equal(a.read().history.length,10)
 console.log('PASS: separate SQLite files, namespaces, persistence, block validation, copies and retained revisions')
}finally{for(const db of dbs)db.close();rmSync(dir,{recursive:true,force:true})}
