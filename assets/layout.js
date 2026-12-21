;(()=>{
 const config=publicData.layout
 if(!config)return
 const root=document.getElementById('main')
 const blocks=new Map(Array.from(root.children,n=>[n.dataset.section,n]))
 if(!config.order.every(key=>blocks.has(key)))return
 root.style.setProperty('--fs-radius',config.radius+'px')
 const reorder=Array.from(blocks.keys()).filter(Boolean).some((id,i)=>id!==config.order[i])
 for(const id of config.order){
  const section=blocks.get(id)
  if(config.disabled.includes(id)){
   if(section.id)document.querySelectorAll('a[href="#'+section.id+'"]').forEach(a=>a.remove())
   section.remove();continue
  }
  if(config.spacing)section.style.marginBlockStart=config.spacing+'px'
  if(reorder)root.append(section)
 }
 if(config.desktop||config.mobile){
  const picture=document.createElement('picture')
  picture.className='fs-banner'
  const source=document.createElement('source')
  source.media='(max-width: 760px)'
  source.srcset=config.mobile||config.desktop
  const img=new Image()
  img.alt=config.alt
  img.fetchPriority='high'
  img.src=config.desktop||config.mobile
  picture.append(source,img)
  const hero=document.getElementById('top')
  img.onload=()=>hero.replaceChildren(picture)
  if(img.complete&&img.naturalWidth)img.onload()
 }
})()
