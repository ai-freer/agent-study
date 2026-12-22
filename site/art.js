// Continuous loop hero illustration. All three focus links work offline.
function loopArt(){
 const f=currentEdition.focus.slice(0,3)
 return `<figure class="loop action-plate" aria-label="读上下文、用工具、核对反馈的连续循环">
   <div class="action-art"><img src="art/hero-loop.webp" width="1344" height="756" fetchpriority="high" decoding="async" alt="一条连续的纸带依次穿过一摞索引卡、放着游标卡尺和圆规的图纸，以及压在表格账页上的指针表盘，再回到卡片盒。"></div>
   <figcaption><div class="action-index" aria-label="本期学习线索">${f.map((p,i)=>`<a data-concept="${i}" href="${esc(p.href)}" title="${esc(p.question)}">${esc(p.title)} ${icon('arrow',13)}</a>`).join('')}</div>
   <span class="loop-prompt">${esc(currentEdition.prompt||'读上下文，调工具，再用反馈修正下一步。')}</span></figcaption>
 </figure>`
}
function mountLoop(){
 const figure=$('.action-plate')
 if(!figure)return
 const text=figure.querySelector('.loop-prompt'),initial=text.textContent
 function show(link){
  const focus=currentEdition.focus[link?.dataset.concept]
  figure.dataset.focus=focus?.part??''
  text.textContent=focus?.question||initial
 }
 figure.querySelectorAll('[data-concept]').forEach(link=>{
  link.onfocus=link.onpointerenter=()=>show(link)
  link.onblur=link.onpointerleave=()=>show(figure.querySelector('a:focus-visible'))
 })
}
