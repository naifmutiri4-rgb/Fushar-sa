;(()=>{
 const campaign=new URLSearchParams()
 for(const [key,value] of new URLSearchParams(location.search)){
  if(/^utm_(source|medium|campaign|term|content|id)$|^(code|coupon|test|gclid|ttclid|fbclid)$/.test(key))campaign.set(key,value)
 }
 const params=campaign.toString()
 window.openCommerce=action=>location.assign('/checkout'+(params?'?'+params:'')+'#'+action)
 if(/^#(?:t=[A-Za-z0-9_-]{43}|cart|p-[a-z]+)$/.test(location.hash))window.openCommerce(location.hash.slice(1))
})()
