// Loaded only by preview-a.html. The existing index uses its original art.js.
const proofA=(()=>{
 const options=[['print','A 原画'],['ink','A 线描']]
 const image=`<img src="preview-a/action.webp" width="1672" height="941" fetchpriority="high" alt="对话气泡伸出的机械夹臂正在把一根蓝柱放入报告。">`
 let variant=new URL(location.href).searchParams.get('style')==='ink'?'ink':'print'
 const mode=()=>variant
 const homeCaption=()=> '首页 · '+options.find(([key])=>key===mode())[1]
 const art=key=>key==='ink'?actionPlate():image
 function render(){
  return `<figure class="loop action-plate" aria-label="从对话到行动">
   <div class="action-art">${art(mode())}</div>
   <figcaption><div class="action-index" aria-label="本期学习线索">${currentEdition.focus.slice(0,3).map((f,i)=>`<a data-concept="${i}" href="${f.href}" title="${esc(f.question)}">${esc(f.title)} ${icon('arrow',13)}</a>`).join('')}</div>
    <span class="loop-prompt">读上下文，调工具，再用反馈修正下一步。</span>
   </figcaption></figure>`
 }
 function switcher(){
  return `<div class="proof-picks" role="group" aria-label="切换 A 的画法">${options.map(([key,name])=>`<button type="button" data-art="${key}" aria-pressed="${mode()===key}">${name}</button>`).join('')}</div>`
 }
 function choose(key){
  if(key===mode())return
  const u=new URL(location.href)
  if(key==='ink')u.searchParams.set('style','ink')
  else u.searchParams.delete('style')
  variant=key
  // A local file can switch in place even if its browser forbids query changes.
  if(u.protocol!=='file:')history.replaceState(history.state,'',u)
  $$('[data-art]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.art===key))
  $$('.action-art').forEach(box=>box.innerHTML=art(key))
  const caption=$('#proof-dialog [data-area="map"] figcaption')
  if(caption)caption.textContent=homeCaption()
 }
 function compare(){
  const panel=$('#proof-dialog')
  const box=(area,title,content)=>`<figure data-area="${area}"><div class="sample">${content}</div><figcaption>${title}</figcaption></figure>`
  panel.innerHTML=`<div class="proof-head"><h2 id="proof-heading">刊头画风对照</h2><button type="button" data-close aria-label="关闭对照" autofocus>${icon('close',20)}</button></div>
  <div class="proof-grid">
   ${box('map',homeCaption(),`<div class="action-art">${art(mode())}</div>`)}
   ${box('product','产品专题 · 授权决定',featureArt())}
   ${box('engineering','工程专题 · 纸带核验',engineeringArt())}
  </div>
  <div class="proof-bottom">${switcher()}<small>仅切换首页插图，两个专题保持原样。</small></div>`
  panel.onclick=e=>{
    if(e.target===panel||e.target.closest('[data-close]'))panel.close()
    const b=e.target.closest('[data-art]')
    if(b)choose(b.dataset.art)
  }
  panel.onclose=()=>panel.replaceChildren()
  panel.showModal()
  panel.scrollTop=0
 }
 function mount(){
  const figure=$('.action-plate')
  if(!figure)return
  const bar=document.createElement('div')
  bar.className='proof-toolbar'
  bar.innerHTML=`${switcher()}<button class="proof-compare" aria-haspopup="dialog">${icon('book',15)}三图同看</button>`
  $('.intro .issue-line').append(bar)
  bar.onclick=e=>{
   const b=e.target.closest('button')
   if(b?.dataset.art)choose(b.dataset.art)
   else if(b?.classList.contains('proof-compare'))compare()
  }
  const text=figure.querySelector('.loop-prompt'), initial=text.textContent
  function show(i){
   figure.dataset.focus=i
   text.textContent=currentEdition.focus[i]?.question||initial
  }
  figure.querySelectorAll('[data-concept]').forEach(a=>{
   a.onfocus=a.onpointerenter=()=>show(a.dataset.concept)
   a.onblur=a.onpointerleave=()=>show('')
  })
 }
 window.addEventListener('hashchange',()=>{const panel=document.getElementById('proof-dialog');if(panel.open)panel.close()})
 return {mount,render}
})()
function loopArt(){return proofA.render()}
function mountLoop(){proofA.mount()}
