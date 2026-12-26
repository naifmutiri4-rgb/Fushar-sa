;(()=>{
 if(location.pathname!=='/checkout')return
 const home=document.querySelector('.site-header .logo')
 if(home)home.href='/'
 const action=location.hash.slice(1)
 if(action==='account'){
  history.replaceState(null,'',location.pathname+location.search)
  document.getElementById('accBtn')?.click()
  return
 }
 const plan=action.match(/^(plan|add)-p(1|3|6|12|15)(?:-(\d{1,2}))?$/)
 if(!plan)return
 history.replaceState(null,'',location.pathname+location.search)
 const index=[1,3,6,12,15].indexOf(Number(plan[2]))
 const card=document.querySelectorAll('#ftvPk .ftv-card')[index]
 if(plan[1]==='add'){
  const buy=card?.querySelector('[data-buy]')
  for(let i=0;i<Math.min(10,Number(plan[3])||1)&&buy;i++)buy.click()
  document.getElementById('cartBtn')?.click()
 }else card?.querySelector('[data-ftvo]')?.click()
})()
