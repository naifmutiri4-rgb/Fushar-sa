/* Inspired by MotionSites' staggered viewport reveal technique.
   Start from visible content; no transforms on protected components. */
(() => {
 const reduce=window.matchMedia('(prefers-reduced-motion: reduce)')
 if(reduce.matches||!('IntersectionObserver' in window))return
 const nodes=[...document.querySelectorAll('#why.fs-features .fs-motion-list > li,#devices.fs-section .fs-motion-list > li')]
 const running=new Set()
 const items=new Map(nodes.map((node,i)=>[node,i%4]))
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(!entry.isIntersecting)continue
   const el=entry.target
   observer.unobserve(el)
   if(reduce.matches||getComputedStyle(el).getPropertyValue('--fs-custom-motion-enabled').trim()==='0'||typeof el.animate!=='function')continue
   const animation=el.animate([{opacity:.82,transform:'translateY(9px)'},{opacity:1,transform:'translateY(0)'}],{
    duration:440,delay:items.get(el)*45,easing:'cubic-bezier(.22,1,.36,1)',fill:'none'
   })
   running.add(animation)
   animation.finished.then(()=>running.delete(animation),()=>running.delete(animation))
  }
 },{threshold:.15})
 for(const node of nodes)observer.observe(node)
 // Do not keep motion running if the preference changes while a transition is playing.
 reduce.addEventListener?.('change',event=>{
  if(event.matches){observer.disconnect();for(const animation of running)animation.cancel();running.clear()}
 })
})()
