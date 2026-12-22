const pieces=[
  {
    "k": "tools",
    "code": "A",
    "name": "从对话到行动",
    "medium": "精密蚀刻",
    "short": "调用工具",
    "desc": "对话气泡伸出夹臂，把最后一根柱放进报告。语言模型提议的动作，通过工具改变了工作成果。",
    "alt": "蓝色对话气泡伸出机械夹臂，夹住柱形图最后一根蓝柱，正要放进报告的空位。"
  },
  {
    "k": "feedback",
    "code": "B",
    "name": "走不通，就换一条路",
    "medium": "丝网版画",
    "short": "根据反馈改道",
    "desc": "第一次操作遇阻。Agent 根据返回的结果重选路径，目标仍是右上角的文件夹。",
    "alt": "浏览器里，虚线路线在红叉处停止，蓝色箭头绕过障碍，指向同一个文件夹。"
  },
  {
    "k": "approval",
    "code": "C",
    "name": "最后一步，等人确认",
    "medium": "叙事水粉",
    "short": "自主执行与授权",
    "desc": "人已经离席，Agent 继续整理和核对。邮件准备好了，发出去的决定仍留给人。",
    "alt": "空椅旁的电脑浮现数据图和核对标记，一封封好的邮件停在印有指纹的玻璃前。"
  }
]

const $=s=>document.querySelector(s)
const $$=s=>Array.from(document.querySelectorAll(s))
const dialog=$('dialog')
const tags=$('#descriptions')
const grey=$('#gray')
const bigger=`<svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4"/></svg>`

const path=(i,original=false)=>original?`originals/${pieces[i].k}.png`:`images/${pieces[i].k}.webp`
const pic=(i,full=false)=>`<img class="artwork" src="${path(i,full)}" width="1672" height="941" alt="${pieces[i].alt}">`
const pressed=(el,state)=>el.setAttribute('aria-pressed',String(state))
let pick=Math.max(0,pieces.findIndex(t=>'#'+t.code===location.hash)),large=0
$('#choices').innerHTML=pieces.map(({code,name,desc,medium},i)=>`<article>
 <div class="row">
 <button class="opt" data-pick="${i}" aria-label="试排方案 ${code}"><span class="letter">${code}</span><b>${name}</b><span class="chosen">试排中</span></button>
 <button class="zoom" data-open="${i}" aria-label="放大方案 ${code}" title="放大这张图">${bigger}</button>
 </div>
 <button class="photo select" data-pick="${i}" aria-label="在首页预览方案 ${code}">${pic(i)}</button>
 <p class="description"><b>${medium}</b>${desc}</p>
</article>`).join('')
$('#switch').innerHTML=pieces.map((t,i)=>`<button data-pick="${i}" aria-label="切换到 ${t.code}">${t.code}</button>`).join('')
const chosenImage=$('#hero-image')
function select(i){
 pick=(i+pieces.length)%pieces.length
 const {code}=pieces[pick]
 $$('[data-pick]').forEach(el=>pressed(el,Number(el.dataset.pick)===pick))
 chosenImage.innerHTML=pic(pick)+`<span class="enlarge">${bigger}</span>`
 chosenImage.setAttribute('aria-label','放大试排方案 '+code)
 $('#original').href=path(pick,true)
}
function view(i){
 large=(i+pieces.length)%pieces.length
 const {code,name}=pieces[large]
 $('#dialog-name').textContent='方案 '+code+(document.body.classList.contains('notes')?'　'+name:'')
 $('#large').innerHTML=pic(large,true)
 $('#full').href=path(large,true)
 $('#count').textContent=`${large+1} / ${pieces.length}`
 if(!dialog.open)dialog.showModal()
}
$('#choices').onclick=e=>{
 const el=e.target.closest('button')
 if(!el)return
 if(el.hasAttribute('data-open'))return view(+el.dataset.open)
 select(+el.dataset.pick)
 if(matchMedia('(max-width:740px)').matches)$('#preview').scrollIntoView()
}
$('#switch').onclick=e=>{
 const b=e.target.closest('[data-pick]')
 if(b)select(+b.dataset.pick)
}
chosenImage.onclick=()=>view(pick)
$('#close').onclick=()=>dialog.close()
$('#prev').onclick=()=>view(large-1)
$('#next').onclick=()=>view(large+1)
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
tags.onclick=()=>pressed(tags,document.body.classList.toggle('notes'))
grey.onclick=()=>pressed(grey,document.body.classList.toggle('gray'))
const q=['每一轮都要读完全部历史吗？','哪一步适合用工具，怎样减少误操作？','结果看起来很好，怎样确认任务真的完成了？']
const lead=$('#question').textContent
const links=$$('.focus button')
links.forEach((b,i)=>{
 pressed(b,false)
 b.onclick=()=>{
  const on=b.getAttribute('aria-pressed')!=='true'
  links.forEach(x=>pressed(x,on&&x===b))
  $('#question').textContent=on?q[i]:lead
 }
})
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.shiftKey||e.altKey||e.ctrlKey)return
 if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return
 e.preventDefault()
 const d=e.key==='ArrowRight'?1:-1
 if(dialog.open)view(large+d)
 else select(pick+d)
})
select(pick)

