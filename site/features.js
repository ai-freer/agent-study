// Individual pages own their teaching sequence. The reader owns navigation
// and keeps work in this tab while someone follows a reference and comes back.
window.studyFeatures=Object.create(null)

const featurePages=(()=>{
 const instances=new Map()
 function panel(id){
  return '<div class="feature" data-feature="'+id+'"></div>'
 }
 function mount(root){
  const host=root.querySelector('[data-feature]')
  if(!host)return
  const id=host.dataset.feature, lesson=window.studyFeatures[id]
  const saved=instances.get(id)
  if(saved){
   host.replaceWith(saved)
   return
  }
  host.innerHTML=lesson.render()
  const dispose=lesson.mount(host)
  // Only self-contained readers can retain live state while detached.
  // Readers owning timers/global listeners have a separate unmount cycle.
  if(typeof dispose==='function')return dispose
  instances.set(id,host)
 }
 function modes(url,full,detail){
  return '<div class="reading-modes tabs" role="navigation" aria-label="阅读方式">'+
    '<a href="'+url+'" '+(!full?'class="active" aria-current="page"':'')+'>互动精读</a>'+
    '<a href="'+url+'/full" '+(full?'class="active" aria-current="page"':'')+'>'+detail+'</a>'+
    '<a class="sel-back" href="#selection">本期选读 '+icon('arrow',14)+'</a></div>'
 }
 function next(url,chapter){
  return '<a class="study-action ft-continue" href="'+url+'/full"><span><small>继续核对依据</small><strong>'+
    (chapter?'阅读全文与案例':'查看完整精读与原文证据')+'</strong></span>'+icon('arrow',20)+'</a>'
 }
 // Browsers may fire change for each arrow key. Re-focusing a *new* select
 // can close the native picker. Keep this one and refresh its surroundings.
 function redraw(root,html,origin=root.ownerDocument.activeElement){
  if(!origin?.matches('select')||!root.contains(origin)){
   root.innerHTML=html
   return
  }
  const draft=root.cloneNode(false)
  draft.innerHTML=html
  const selected=origin.cloneNode(true),index=origin.selectedIndex
  for(const o of selected.options)o.defaultSelected=o.index===index
  const match=[...draft.querySelectorAll('select')].find(node=>node.isEqualNode(selected))
  // If this choice removed the field or changed its options, let the
  // individual lesson restore focus to the next applicable control.
  const path=[]
  let a=origin,b=match
  while(a!==root&&b&&b!==draft&&a.tagName===b.tagName){
   path.push([a,b])
   a=a.parentElement
   b=b.parentElement
  }
  if(a!==root||b!==draft){
   root.replaceChildren(...draft.childNodes)
   return
  }
  for(const [live,fresh] of path){
   while(live.previousSibling)live.previousSibling.remove()
   while(live.nextSibling)live.nextSibling.remove()
   while(fresh.previousSibling)live.before(fresh.parentNode.firstChild)
   while(fresh.nextSibling)live.after(fresh.parentNode.lastChild)
   if(live===origin)continue
   for(const {name} of [...live.attributes])if(!fresh.hasAttribute(name))live.removeAttribute(name)
   for(const {name,value} of fresh.attributes)if(live.getAttribute(name)!==value)live.setAttribute(name,value)
  }
  for(const o of origin.options)if(o.defaultSelected!==(o.index===index))o.defaultSelected=o.index===index
 }
 return {panel,mount,modes,next,redraw}
})()
