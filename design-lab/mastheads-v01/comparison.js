const topics=[
 {
  key:'home',area:'map',name:'首页',label:'学习全集',title:['AI Agent','设计与工程实践'],
  en:'A field guide to agent design and engineering.',
  lead:'从 Agent 的工作原理到产品决策与工程实现，循着一个个实际问题，读懂四家厂商的 67 份核心资料。',
  captions:['连续环结','地图折成桥'],
  alts:['墨蓝线描的三叶环结，三个环中分别有文档、工具和评测曲线。','一位行者踏上由地图折成的蓝色纸桥，走向对岸山顶的旗帜。'],
  note:'旧环结仅作参照。新图把学习路径画成一座纸桥。'
 },
 {
  key:'product',area:'product',name:'产品专题',label:'产品专题',title:['把 Agent 的不确定性','变成可委托的体验'],
  en:'Designing trust, interruption, and review.',
  lead:'从一句含糊的委托开始，决定何时追问、何处需要人确认，以及怎样让用户离开以后还能放心地回来。',
  captions:['两份文件的选择','放手之前'],
  alts:['一位读者面对两份文件，视线指向一条分成两路的线。','一只手捏住陶土杏色纸飞机，机头停在圆形窗口前。'],
  note:'两份文件强调选哪一份，纸飞机强调由谁决定何时放手。'
 },
 {
  key:'engineering',area:'engineering',name:'工程专题',label:'工程专题',title:['拆开运行时的黑盒','让每步都可验证'],
  en:'Loops, context budgets, evaluations, and safe recovery.',
  lead:'从一次工具调用开始，追踪上下文、执行结果和失败恢复。换了底层模型，再用同一批任务检验旧的工程判断。',
  captions:['纸带核验机构','透镜下的纸带'],
  alts:['一台轴测线描装置用压辊送入纸带，并在核验后输出凭条。','下方的打孔纸带穿过灰青色双辊机构，上方的透镜放大一段孔位。'],
  note:'两版都画纸带核验。可以直接比较线条、材质和机构细节的辨识度。'
 }
]
const labels=['现有 SVG','GPT Image 2']
const keywords=['上下文','工具调用','评测反馈']
const questions=['每一轮都要读完全部历史吗？','哪一步适合用工具，怎样减少误操作？','结果看起来很好，怎样确认任务真的完成了？']
const $=s=>document.querySelector(s)
const $$=s=>Array.from(document.querySelectorAll(s))
const gallery=$('#gallery'),dialog=$('dialog')
const zoom=`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" stroke-linecap="round"/></svg>`
let mode='pair',current=0,variant=1
const choices=topics.map(()=>1)
const file=(t,v)=>v?`originals/${t.key}.png`:`images/${t.key}.svg`
function imageElement(t,v){
 return `<img class="drawing" alt="${t.alts[v]}" src="images/${t.key}.${v?'webp':'svg'}" decoding="async">`
}
const enlarge=(t,v)=>`<button class="art" data-pop="${v}" aria-label="放大${t.name}${labels[v]}">${imageElement(t,v)}<span class="zoom">${zoom}</span></button>`
function pair(t){
 return `<div class="pair frame">
   <div class="section-line"><h2>${t.name}</h2><p>${t.note}</p></div>
   <div class="plates">${labels.map((label,v)=>`<figure>
    <figcaption><b>${label}</b><span>${t.captions[v]}</span><a href="${file(t,v)}" target="_blank" rel="noopener" aria-label="打开${t.name}${label}原图">原图 ↗</a></figcaption>
    ${enlarge(t,v)}
   </figure>`).join('')}</div>
 </div>`
}
function mastArt(t,v){
 const home=t.key==='home'
 return `<div class="canvas">${enlarge(t,v)}</div>
 ${home?`<div class="clues" aria-label="本期学习线索">${keywords.map((k,i)=>`<button data-clue="${i}" aria-pressed="false">${k}</button>`).join('')}</div><div class="question" aria-live="polite">读上下文，调工具，再用反馈修正下一步。</div>`:''}`
}
function mast(t,i){
 return `<div class="cover frame">
   <div class="copy">
    <div class="issue">${t.label}<span>2026.12</span></div>
    <h2>${t.title.join('<br>')}</h2>
    <p lang="en">${t.en}</p>
    <p class="lead">${t.lead}</p>
    <div class="compare-choice">
     <div class="segments" role="group" aria-label="更换${t.name}插图">${labels.map((label,v)=>`<button data-version="${v}" aria-pressed="${choices[i]===v}">${label}</button>`).join('')}</div>
     <a class="original" target="_blank" rel="noopener" href="${file(t,choices[i])}">查看原图 ↗</a>
    </div>
   </div>
   <div class="in-context">${mastArt(t,choices[i])}</div>
 </div>`
}
gallery.innerHTML=topics.map((t,i)=>`<section id="${t.key}" data-area="${t.area}" data-index="${i}" aria-label="${t.name}刊头对比">${pair(t)}${mast(t,i)}</section>`).join('')
const sections=$$('main section'), links=$$('nav a')
const press=(b,v)=>b.setAttribute('aria-pressed',String(v))
function activeIndex(){
 let i=0
 const edge=innerHeight*.35
 sections.forEach((s,j)=>{if(s.getBoundingClientRect().top<=edge)i=j})
 if(scrollY+innerHeight>=document.documentElement.scrollHeight-3)i=topics.length-1
 return i
}
function sync(){
 const idx=activeIndex()
 links.forEach((link,i)=>{if(i===idx)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current')})
}
const head=$('header')
function setSize(){
 document.documentElement.style.setProperty('--top',head.offsetHeight+'px')
 sync()
}
new ResizeObserver(setSize).observe(head)
setSize()
window.addEventListener('scroll',sync,{passive:true})
function setMode(m){
 if(m===mode)return
 const index=activeIndex()
 mode=m
 $$('[data-mode]').forEach(b=>press(b,b.dataset.mode===m))
 gallery.classList.toggle('context',m==='cover')
 sections[index].scrollIntoView()
 sync()
}
$$('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode))
$('#grey').onclick=()=>press($('#grey'),document.body.classList.toggle('gray'))
function setVariant(i,v){
 const s=sections[i],t=topics[i]
 if(choices[i]===v)return
 choices[i]=v
 s.querySelectorAll('[data-version]').forEach(b=>press(b,+b.dataset.version===v))
 s.querySelector('.canvas').innerHTML=enlarge(t,v)
 s.querySelector('.original').href=file(t,v)
}
function big(i,v){
 current=(i+topics.length)%topics.length
 variant=v
 const t=topics[current]
 $('#large-heading').textContent=t.name
 dialog.dataset.area=t.area
 $('#original').href=file(t,v)
 $('.large-art').innerHTML=imageElement(t,v)
 $('.dialog-foot span').textContent=t.captions[v]
 dialog.querySelectorAll('[data-version]').forEach(b=>press(b,+b.dataset.version===v))
 if(!dialog.open)dialog.showModal()
}
gallery.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 const i=+b.closest('section').dataset.index
 if(b.dataset.pop!==undefined)big(i,+b.dataset.pop)
 if(b.dataset.version!==undefined)setVariant(i,+b.dataset.version)
 if(b.dataset.clue!==undefined){
  const active=b.getAttribute('aria-pressed')!=='true'
  sections[i].querySelectorAll('[data-clue]').forEach(el=>press(el,active&&el===b))
  sections[i].querySelector('.question').textContent=active?questions[+b.dataset.clue]:'读上下文，调工具，再用反馈修正下一步。'
 }
})
dialog.addEventListener('click',e=>{
 if(e.target===dialog||e.target.closest('#close'))return dialog.close()
 const b=e.target.closest('button')
 if(!b)return
 if(b.dataset.shift)big(current+Number(b.dataset.shift),variant)
 if(b.dataset.version!==undefined)big(current,+b.dataset.version)
})
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  if(!dialog.open&&mode==='pair')return
  e.preventDefault()
  const v=Number(e.key==='ArrowRight')
  if(dialog.open)big(current,v)
  else setVariant(activeIndex(),v)
 }
 if(dialog.open&&['ArrowUp','ArrowDown'].includes(e.key)){
  e.preventDefault()
  big(current+(e.key==='ArrowDown'?1:-1),variant)
 }
})
const initial=topics.findIndex(t=>'#'+t.key===location.hash)
if(initial>0)sections[initial].scrollIntoView()
sync()
