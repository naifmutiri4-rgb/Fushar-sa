// Routing is a deployment decision. Never select a database from request input.
export function storage(env=process.env){
 const id=env.FUSHAR_STORE_ID
 const db=env.DB_FILE||'fushar.sqlite'
 if(id===undefined||id==='')return {db,prefix:'fushar/'}
 if(!/^[a-z0-9][a-z0-9-]{0,47}$/.test(id))throw Error('Invalid FUSHAR_STORE_ID')
 return {db:db+'.'+id,prefix:'stores/'+id+'/'}
}
