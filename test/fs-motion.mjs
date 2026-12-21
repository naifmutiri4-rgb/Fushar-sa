import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {validateTheme,presets,themeCSS,changeDesign,initialDesign} from '../fs-design.mjs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const source=read('assets/fs-motion.js'),css=read('assets/fs-motion.css')
const {motionMode,...legacy}=presets.cinema
assert.equal(validateTheme(legacy).motionMode,'subtle')
assert.equal(validateTheme({...legacy,motionMode:'off'}).motionMode,'off')
assert.throws(()=>validateTheme({...legacy,motionMode:'url(evil)'}))
assert.throws(()=>validateTheme({...legacy,css:'body{}'}))
assert.match(themeCSS({...legacy,motionMode:'off'}),/--fs-custom-motion-enabled:0;--fs-custom-motion-duration:0ms/)
assert.match(themeCSS(legacy),/--fs-custom-motion-enabled:1/)
const draft=changeDesign(initialDesign(),{action:'draft',revision:0,theme:{...legacy,motionMode:'off'}})
assert.equal(changeDesign(draft,{action:'publish',revision:1}).active.motionMode,'off')
assert.match(css,/prefers-reduced-motion:no-preference/)
assert.match(css,/#faq\.fs-faq \.fs-motion-faq/)
assert.doesNotMatch(css,/checkout|cart|payment|subscription|body|:root|!important/)
function simulate({reduced=false,disabled=false}={}){
 let callback, observed=[],unobserved=[],animations=[],changed,disconnected=false
 const node={animate:(frames,options)=>{const animation={finished:new Promise(()=>{}),cancel(){this.cancelled=true}};animations.push({frames,options,animation});return animation}}
 const pref={matches:reduced,addEventListener:(type,fn)=>{changed=fn}}
 class IO{constructor(fn){callback=fn}observe(el){observed.push(el)}unobserve(el){unobserved.push(el)}disconnect(){disconnected=true}}
 const document={querySelectorAll:s=>{assert.equal(s,'#why.fs-features .fs-motion-list > li,#devices.fs-section .fs-motion-list > li');return [node]}}
 vm.runInNewContext(source,{window:{matchMedia:()=>pref,IntersectionObserver:IO},document,IntersectionObserver:IO,getComputedStyle:()=>({getPropertyValue:()=>disabled?'0':'1'})})
 if(reduced){assert.equal(observed.length,0);return}
 assert.equal(observed.length,1)
 callback([{target:node,isIntersecting:false}]);assert.equal(animations.length,0)
 callback([{target:node,isIntersecting:true}]);assert.equal(unobserved.length,1)
 assert.equal(animations.length,disabled?0:1)
 if(!disabled){
  assert.equal(animations[0].options.duration,440);assert.equal(animations[0].options.fill,'none')
  changed({matches:true});assert(animations[0].animation.cancelled);assert(disconnected)
 }
}
simulate();simulate({reduced:true});simulate({disabled:true})
console.log('PASS: safe motion mode, legacy imports, viewport reveal and reduced-motion cancellation')
