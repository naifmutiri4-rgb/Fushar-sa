;(()=>{
 if(location.pathname!=='/checkout')return
 const home=document.querySelector('.site-header .logo')
 if(home)home.href='/'
 const action=location.hash.slice(1)
 const consume=()=>history.replaceState(null,'',location.pathname+location.search)
 if(action==='account'){
  consume()
  document.getElementById('accBtn')?.click()
  return
 }
 const durations=[1,3,6,12,15]
 if(action.startsWith('add-')){
  const entries=action.slice(4).split(',')
  if(entries.length>durations.length||entries.some(entry=>!/^p(1|3|6|12|15)-[1-9]$/.test(entry)))return
  const selections=entries.map(entry=>entry.slice(1).split('-').map(Number))
  if(new Set(selections.map(([months])=>months)).size!==selections.length)return
  consume()
  for(const [months,quantity] of selections){
   const index=durations.indexOf(months)
   const buy=document.querySelector('#ftvPk [data-buy="fushartv"][data-di="'+index+'"]')
   for(let i=0;buy&&i<quantity;i++)buy.click()
  }
  document.getElementById('cartBtn')?.click()
  return
 }
 const plan=action.match(/^plan-p(1|3|6|12|15)$/)
 if(!plan)return
 consume()
 const index=durations.indexOf(Number(plan[1]))
 document.querySelector('#ftvPk [data-ftvo="'+index+'"]')?.click()
})()
