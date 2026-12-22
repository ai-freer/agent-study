/* The four authored readers predate the single-module convention.
   Load their actual route, including the manuscript and article toolbar.
   All data comes from the local static build. No remote resources. */
'use strict'
const {JSDOM,VirtualConsole}=require('jsdom')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const assert=require('node:assert/strict')
const site=path.resolve(__dirname,'../../site')
const base={'1-6':'#topic','Anth-01':'#source/Anth-01','OAI-01':'#source/OAI-01',MiniMax:'#source/MiniMax'}
const read=f=>fs.readFileSync(path.join(site,f),'utf8')
const wait=n=>new Promise(ok=>setTimeout(ok,n))
module.exports=async function classic(id){
 assert(base[id],id+' is not a classic reader')
 const log=new VirtualConsole(),errors=[]
 log.on('jsdomError',e=>errors.push(e.message));log.on('error',e=>errors.push(String(e)))
 const dom=new JSDOM(read('index.html'),{url:'https://localhost/#home',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:log})
 const {window:w}=dom,d=w.document,ctx=dom.getInternalVMContext()
 const one=s=>d.querySelector(s),all=s=>Array.from(d.querySelectorAll(s))
 const execute=f=>vm.runInContext(read(f),ctx,{filename:f})
 w.addEventListener('error',e=>errors.push(e.message))
 w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}})
 w.ResizeObserver=class{observe(){}disconnect(){}}
 w.HTMLElement.prototype.scrollTo=w.HTMLElement.prototype.scrollIntoView=w.scrollTo=()=>{}
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
 w.HTMLDialogElement.prototype.close=function(){if(this.open){this.open=false;this.dispatchEvent(new w.Event('close'))}}
 for(const tag of all('script[src]'))execute(tag.getAttribute('src').split('?')[0])
 for(const f of fs.readdirSync(path.join(site,'library')))if(f.endsWith('.js'))execute('library/'+f)
 const append=d.head.append.bind(d.head)
 d.head.append=(...nodes)=>{
   append(...nodes)
   for(const n of nodes){
     const url=n.getAttribute?.('src')||n.getAttribute?.('href')||''
     const file=url.split('?')[0]
     if(!/^features\/[\w-]+\.(js|css)$/.test(file))continue
     queueMicrotask(()=>{if(file.endsWith('.js'))execute(file);n.onload?.()})
   }
 }
 const page=()=>one('article')
 const inspect=()=>{
   const ids=all('[id]').map(n=>n.id)
   const duplicates=ids.filter((v,i)=>ids.indexOf(v)!==i)
   assert.deepEqual(duplicates,[],id+' duplicate IDs '+duplicates.join(' '))
   assert(page()?.textContent?.trim(),id+' missing article')
   assert.doesNotMatch(page().textContent,/\b(?:undefined|NaN|Infinity)\b|\[object Object\]/,id+' bad variable')
   for(const n of all('article [aria-describedby],article [aria-labelledby],article label[for],article [aria-controls]')){
     for(const key of ['aria-describedby','aria-labelledby','for','aria-controls']){
       for(const ref of (n.getAttribute(key)||'').split(/\s+/).filter(Boolean))assert(d.getElementById(ref),id+' missing '+key+' '+ref)
     }
   }
   assert(!one('article script,article iframe,article [onerror],article [onclick]'))
   assert.deepEqual(errors,[])
 }
 const go=async hash=>{
   w.history.replaceState({},'',hash)
   await w.route()
   await wait(3)
   inspect()
 }
 const get=q=>{
   const matches=all('article '+q)
   assert.equal(matches.length,1,'ambiguous control '+q+' ('+matches.length+')')
   const el=matches[0]
   assert(!el.disabled&&!el.closest('[hidden]'),id+' hidden '+q)
   let ancestor=el.closest('details:not([open])')
   if(el.matches('summary')&&ancestor===el.parentElement)ancestor=ancestor.parentElement.closest('details:not([open])')
   assert(!ancestor,id+' folded '+q)
   return el
 }
 const act=async step=>{
   const [q,v]=typeof step==='string'?[step]:step
   const el=get(q)
   el.focus()
   const name=(el.getAttribute('aria-label')||el.labels?.[0]?.childNodes[0]?.textContent||el.textContent||el.title||el.name||q).replace(/\s+/g,' ').trim()
   let display=''
   if(v===undefined)el.click()
   else{
     if(el.matches('[type="checkbox"],[type="radio"]')){
       if(el.checked!==!!v)el.click()
       display=el.checked?'勾选':'取消勾选'
     }else{
       el.value=String(v)
       assert.equal(el.value,String(v),q+' missing option')
       display=el.selectedOptions?.[0]?.textContent||el.value
       el.dispatchEvent(new w.Event('input',{bubbles:true}))
       el.dispatchEvent(new w.Event('change',{bubbles:true}))
     }
   }
   await Promise.resolve()
   if(el.matches('[data-step="submit"]')){
      assert.equal(one('#approval').dataset.status,'submit')
      await wait(990)
   }
   await Promise.resolve()
   inspect()
   return name.slice(0,96)+(display?' → '+display:'')
 }
 const series=async(...steps)=>{for(const step of steps)await act(step)}
 const text=sel=>(sel?one(sel):page())?.textContent.replace(/\s+/g,' ').trim()
 const close=()=>{try{inspect()}finally{w.close()}}
 await go(base[id])
 return {assert,window:w,document:d,host:page(),page,one,all,text,act,series,go,inspect,close,errors,url:base[id]}
}
