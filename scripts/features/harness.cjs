// A single authored feature, without the site router. No external resources.
'use strict'
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const {JSDOM} = require('jsdom')

module.exports = function openFeature(id) {
  assert.match(id,/^[a-zA-Z0-9-]+$/)
  const fragment=/^\d/.test(id)?'learn/'+id.replace('-','/'):'source/'+id
  const dom=new JSDOM('<main><article><div class="feature"></div></article></main>',{
    url:'https://localhost/#'+fragment,runScripts:'outside-only',pretendToBeVisual:true
  })
  const {window}=dom, {document}=window
  const errors=[]
  window.addEventListener('error',event=>errors.push(event.message))
  window.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}})
  window.ResizeObserver=class{observe(){}disconnect(){}unobserve(){}}
  window.HTMLElement.prototype.scrollTo=window.HTMLElement.prototype.scrollIntoView=window.scrollTo=()=>{}
  window.HTMLDialogElement.prototype.showModal=function(){this.open=true}
  window.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new window.Event('close'))}
  const featureLayer=path.resolve(__dirname,'../../site/features.js')
  vm.runInContext(fs.readFileSync(featureLayer,'utf8'),dom.getInternalVMContext(),{filename:featureLayer})
  const file=path.resolve(__dirname,'../../site/features',id+'.js')
  vm.runInContext(fs.readFileSync(file,'utf8'),dom.getInternalVMContext(),{filename:file})
  const feature=window.studyFeatures[id]
  assert(feature?.title && feature.menu[0][0]==='experiment',id+' feature missing')
  const host=document.querySelector('.feature')
  host.dataset.feature=id
  const one=s=>host.querySelector(s)
  const all=s=>[...host.querySelectorAll(s)]
  const element=s=>{
    const target=typeof s==='string'?one(s):s
    assert(target,'Missing target '+s)
    return target
  }
  const click=s=>{const node=element(s);node.click();return node}
  const change=(s,value)=>{
    const node=element(s)
    if(['radio','checkbox'].includes(node.type))node.checked=Boolean(value)
    else node.value=String(value)
    for(const name of ['input','change'])node.dispatchEvent(new window.Event(name,{bubbles:true}))
    return node
  }
  host.innerHTML=feature.render()
  const unmount=feature.mount(host)
  function inspect(){
    const ids=all('[id]').map(x=>x.id)
    assert.equal(ids.length,new Set(ids).size,id+' duplicate IDs')
    for(const [key,label] of feature.menu)assert(ids.includes(key)&&label.trim(),id+' menu target '+key)
    for(const attr of ['aria-labelledby','aria-describedby','aria-controls','for']){
      for(const node of all('['+attr+']')){
        for(const ref of node.getAttribute(attr).split(/\s+/))assert(ids.includes(ref),id+' missing '+attr+' target '+ref)
      }
    }
    for(const node of all('button,select,input,textarea,summary')){
      const content=node.matches('summary,button') && node.textContent.trim()
      const label=node.getAttribute('aria-label')?.trim()||node.getAttribute('aria-labelledby')||
        (node.labels&&Array.from(node.labels).some(n=>n.textContent.trim()))
      assert(content||label,id+' unnamed control '+node.outerHTML.slice(0,140))
    }
    for(const svg of all('svg'))assert(svg.getAttribute('aria-hidden')==='true'||svg.hasAttribute('aria-label')||
      svg.hasAttribute('aria-labelledby')||svg.querySelector('title'),id+' unlabelled graphic')
    assert(!one('script,iframe,[onclick],[onerror],h1'),id+' unexpected markup')
    assert.doesNotMatch(host.textContent,/\b(?:NaN|Infinity|undefined)\b|\[object Object\]/,id+' invalid text')
    assert.deepEqual(errors,[])
  }
  inspect()
  function close(){
    inspect()
    if(unmount)unmount()
    window.close()
  }
  return {host,window,document,one,all,click,change,assert,close,inspect}
}
