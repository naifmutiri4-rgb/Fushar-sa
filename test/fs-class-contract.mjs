import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {themeCSS,presets} from '../fs-design.mjs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const registry=JSON.parse(read('fs-guards/class-registry.json'))
assert.equal(registry.contracts.length,73)
assert.equal(registry.contracts.filter(c=>c.kind==='locked').length,37)
assert.equal(registry.contracts.filter(c=>c.status==='mapped').length,71)
assert.deepEqual(registry.contracts.filter(c=>c.status==='reserved').map(c=>c.name),['fs-category-card','fs-platform-logo'])
for(const c of registry.contracts.filter(c=>c.status==='mapped')){
 assert(c.sourceFiles.length,c.name)
 for(const file of c.sourceFiles)assert(read(file).includes(c.name),c.name+' absent in '+file)
}
const aliases=registry.compatibilityAliases
assert.equal(Object.keys(aliases).length,new Set(Object.values(aliases)).size)
assert(Object.values(aliases).every(n=>/^fs-ui-[a-z0-9-]+$/.test(n)))
// The migration layer must retain original classes, synchronize dynamic states,
// and avoid overwriting semantic contracts or arbitrary class names.
class Element {
 constructor(classes='',children=[]){this.nodeType=1;this.children=children;const t=new Set(classes.split(' ').filter(Boolean));this.classList={contains:k=>t.has(k),add:k=>t.add(k),remove:k=>t.delete(k),[Symbol.iterator]:()=>t.values()}}
 hasAttribute(k){return k==='class'&&[...this.classList].length>0}
 querySelectorAll(){return this.children.flatMap(e=>[...(e.hasAttribute('class')?[e]:[]),...e.querySelectorAll()])}
}
const cart=new Element('co fs-cart fs-checkout')
const button=new Element('btn')
const root=new Element('draft',[cart,button])
let observe
class MutationObserver {constructor(fn){this.fn=fn}observe(){observe=this.fn}}
vm.runInNewContext(read('assets/fs-class-contract.js'),{document:{documentElement:root},MutationObserver})
assert(cart.classList.contains('co'))
assert(cart.classList.contains('fs-cart'))
assert(cart.classList.contains(aliases.co))
assert(button.classList.contains(aliases.btn))
cart.classList.remove('co');observe([{type:'attributes',target:cart}])
assert(!cart.classList.contains(aliases.co))
assert(cart.classList.contains('fs-checkout'))
const dynamic=new Element('gc-method fs-payment-methods__option unlisted-vendor')
observe([{type:'childList',addedNodes:[dynamic]}])
assert(dynamic.classList.contains(aliases['gc-method']))
assert(dynamic.classList.contains('fs-payment-methods__option'))
assert(dynamic.classList.contains('unlisted-vendor'))
const css=themeCSS(presets.gold)
assert.match(css,/\.fs-hero__headline-text/)
assert.match(css,/\.fs-section-title/)
assert.doesNotMatch(css,/fs-ui-|checkout|cart|payment|account|subscription|body|:root|!important|url\(/)
console.log('PASS: 73 contract definitions, 71 mapped (2 reserved), compatibility aliases, dynamic state synchronization and scoped theming')
