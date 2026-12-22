// Local reading copy. All exhibit numbers and pages refer to the Chinese PDF.
// The corresponding API fees are those used by the authors, not live prices.
const mmExhibits = ['tables','figures'].flatMap((key,i)=>mmCatalog[key].map(row=>({
 ...row, id:(i?'f':'t')+String(row.n).padStart(2,'0'), label:(i?'图':'表')+' '+row.n
})))
function mmCite(text,page){
 const labels=[...text.matchAll(/([表图])\s*(\d+)/g)]
 if(labels.length)return labels.map(([,type,n])=>{
  const item=mmExhibits.find(x=>x.label===type+' '+n)
  return `<button type="button" class="mm-cite" data-exhibit="${item.id}" aria-label="查看原${item.label}，第 ${item.page} 页">${item.label} <span>p.${item.page}</span></button>`
 }).join(' ')
 const key=({'附录 B.2':'b2','附录 B.3':'b3','附录 B.4':'b4'})[text]||page
 return `<button type="button" class="mm-cite" data-method="${key}">${esc(text)} <span>p.${page}</span></button>`
}
// Keep short answers in view without moving the focus of a live native picker.
function mmFocus(node,bottomSpace=110){
 if(!node)return
 if(document.activeElement!==node)node.focus({preventScroll:true})
 const box=node.getBoundingClientRect(),top=(document.querySelector('header')?.getBoundingClientRect().bottom||0)+14
 if(box.top<top||box.bottom>window.innerHeight-bottomSpace)
  node.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})
}
const minimaxReading=(()=>{
 const menu=[['frontier','八款 Harness'],['quality','质量底线'],['context','压缩与检索'],['pair','模型搭配'],['attention','人的注意力'],['reuse','复用成本'],['transfer','换模型重测'],['decision','读完再判断'],['press','唱片厂的六张校样'],['exhibits','原图表索引']]
 const lead='同样用 M4 做 230 项任务，MiniMax Code 比 Claude Code 平均每项少用 <strong>57.1%</strong> 的原始 Token。换个对照还能省多少？点图里的 Codex，再试试 pi。这里的 Harness 指围绕模型安排工具、历史记录和重试的程序。'
 const signs=(v,d=1)=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(d)
 const num=v=>v.toLocaleString('en-US')
 const refs=(...items)=>`<div class="mm-refs">对照原文 ${items.map(x=>typeof x==='string'?mmCite(x):mmCite(...x)).join(' ')}</div>`

 const methods={
  29:['常驻说明也占用 Token','式 15–17','式 16 给出固定请求数下产生正收益的条件。式 17 只看复用频率能否覆盖持续的持有成本。两者不能混作同一个回本次数。'],
  38:['哪些结论要保留条件？','§8.2','只有工具搜索套件和 79 任务发版检查提前约定了非劣效界线。其他实验只报告观察差异或区间。注意力来自模拟日志换算，复用回报缺少配对实测。'],
  b2:['把质量、资源和成功数分开','附录 B.2','执行失败记零分。资源均值只用记录完整的运行。计算质量差的置信区间时按任务成组重采样。'],
  b3:['工具搜索到底用了哪些配置？','附录 B.3','早期 M3.1-Flash 的参数修复和冻结实验用 512k 窗口。留意不同模型、构建版本和实际配对数。'],
  b4:['回放和答题阶段有什么区别？','附录 B.4','在对话回放后切换检索工具。得分覆盖 8 段对话，成本只覆盖 3 段。'],
  47:['补齐最后两项运行','附录 D.2','表 15 快照中，MiniMax Code 与 pi 的得分分母都是 229。补齐后分别为 57.75% 与 53.99%。MiniMax Code 相对 Claude Code 的差值变为 −0.43 个百分点，95% 置信区间为 [−3.47, +2.61]。附录没有给出新的 Token 总量。'],
  50:['六组配对能直接比较吗？','附录 F.2','每组计划 111 项任务各 4 次，剔除平台故障后保留 434–442 次。全 DeepSeek 组没有用同一方法重评 BrowseComp。反向配对也保留了原始得分。']
 }
 const pdfURL='https://raw.githubusercontent.com/MiniMax-AI/minimax-code/main/docs/MiniMax_Code_Technical_Report_ZH.pdf'
 const preprint='https://arxiv.org/abs/2612.13801v1'
 // Only link an exhibit back when the lesson explicitly discusses its subject.
 const teaching={
  frontier:['t15','f26'], quality:['t02','t03','t04','t07','t20','f07','f10','f11','f17'],
  context:['t06','f12','f13'], pair:['t10','f21','f22'],
  attention:['t08','t09','t26','t27','t28','f18','f19','f20'],
  reuse:['t11','t17','f09','f23','f24'], transfer:['t05','t14','t24','f08'],
  decision:['t01','t16','f01','f03']
 }
 function viewer(){
  const panel=document.createElement('dialog')
  panel.className='mm-viewer'
  panel.setAttribute('aria-label','MiniMax Code 原图表对照')
  document.body.append(panel)
  let current=0,zoom=1,opener
  const recent=$('.mm-recent')
  panel.addEventListener('close',()=>{
   if(!panel.open&&opener?.isConnected&&document.activeElement===document.body)opener.focus({preventScroll:true})
  })
  function size(){
   panel.querySelectorAll('img').forEach(img=>img.style.width=(zoom*100)+'%')
   panel.querySelector('[data-z="less"]').disabled=zoom===1
   panel.querySelector('[data-z="more"]').disabled=zoom===4
   panel.querySelector('[data-z="fit"]').textContent=zoom===1?'适宽':Math.round(zoom*100)+'%'
  }
  function read(id,method,again=false){
   const idx=mmExhibits.findIndex(x=>x.id===id)
   const r=mmExhibits[idx]
   const rule=methods[method]
   if(!r&&!rule)return
   current=idx
   if(!again)zoom=1

   const pg=r?r.page:method.startsWith('b')?45:Number(method)
   const label=r?r.label:rule[1],title=r?r.title:rule[0]
   const pages=!r&&(pg===29||pg===50)?[pg,pg+1]:[pg]
   recent.hidden=false
   recent.textContent='接着看 '+label+' · '+title
   recent.onclick=()=>{opener=recent;read(id,method,true)}
   const sourceImgs=pages.map((p,i)=>{
    const key=r?id:'m'+(i?p:method)
    return `<img src="local-figures/mm-${key}.png" alt="${label}，${esc(title)}，中文报告第 ${p} 页">`
   }).join('')
   const url=pdfURL+'#page='+pg
   const guide=menu.find(([key])=>teaching[key]?.includes(id))
   const related=guide?`<a href="#source/MiniMax/${guide[0]}" class="mm-ref-link">精读 · ${guide[1]} ${icon('arrow',14)}</a>`:''
   const prior=panel.querySelector(':focus')?.dataset.turn
   panel.innerHTML=`<div class="mm-vbar"><div><small>MiniMax Code · 中文报告 · 第 ${pages.join('–')} 页</small><h2>${label}　${esc(title)}</h2></div><button aria-label="关闭对照" data-dismiss autofocus>${icon('close',22)}</button></div>
   <div class="mm-paper" tabindex="0" aria-label="原始${label}，放大后可横向滚动">${sourceImgs}</div>
   <p class="mm-vnote"><b>${r?'读图提示':'本站解读'}</b>　${esc(r?r.note:rule[2])} ${related}</p>
   <div class="mm-vbar mm-vbottom">
   ${r?`<div><button data-turn="-1" aria-label="上一张">${icon('back',16)}</button><span>${r.n} / ${id[0]==='t'?28:26}</span><button data-turn="1" aria-label="下一张">${icon('arrow',16)}</button></div>`:''}
   <div><button data-z="less" aria-label="缩小原图">−</button><button data-z="fit" aria-label="适应宽度">适宽</button><button data-z="more" aria-label="放大原图">+</button></div>
   <a class="ext" href="${url}" target="_blank" rel="noopener noreferrer">原版 PDF ${icon('out',15)}</a></div>`
   if(!panel.open)panel.showModal()
   size()
   panel.querySelectorAll('img').forEach((img,i)=>{img.onerror=()=>img.replaceWith('本机未加载此图，请打开原版 PDF 查看第 '+pages[i]+' 页。')})
   panel.querySelector(prior?'[data-turn="'+prior+'"]':'[data-dismiss]')?.focus({preventScroll:true})
   panel.scrollTop=0
  }
  const lesson=$('.mm-lesson')
  lesson.addEventListener('click',e=>{
   const b=e.target.closest('[data-exhibit],[data-method]')
   if(b){opener=b;read(b.dataset.exhibit,b.dataset.method)}
  })
  function turn(d){
   if(current<0)return
   const set=mmExhibits.filter(x=>x.id[0]===mmExhibits[current].id[0])
   read(set[(mmExhibits[current].n-1+d+set.length)%set.length].id)
  }
  panel.onclick=e=>{
   const b=e.target.closest('button')
   if(e.target===panel||b?.hasAttribute('data-dismiss')||e.target.closest('.mm-ref-link'))return panel.close()
   if(b?.dataset.turn)return turn(Number(b.dataset.turn))
   if(b?.dataset.z){
    zoom=b.dataset.z==='fit'?1:Math.max(1,Math.min(4,zoom+(b.dataset.z==='more'?0.5:-0.5)))
    size()
    if(b.disabled)panel.querySelector('[data-z="fit"]').focus({preventScroll:true})
   }
  }
  panel.onkeydown=e=>{
   if(current>=0&&zoom===1&&['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();turn(e.key==='ArrowRight'?1:-1)}
  }
  return {resume(){document.body.append(panel)},leave(){if(panel.open)panel.close();panel.remove()}}
 }

 // Table 15 uses snapshot scores and resources per *assigned* task.
 // The paired score differences and 95% intervals are reported, not inferred from rounded scores.
 const systems=[
  {id:'claude',name:'Claude Code',v:'2.1.280',q:58.18,B:11.092,r:48.23,w:11.16,d:-.59,ci:[-3.65,2.46]},
  {id:'omp',name:'oh-my-pi',v:'18.2.7',q:57.64,B:5.478,r:23.82,w:6.14,d:-.05,ci:[-3.93,3.76]},
  {id:'mini',name:'MiniMax Code',v:'0.8.0',q:57.59,B:4.755,r:20.68,w:5.01,final:57.75},
  {id:'open',name:'OpenCode',v:'1.18.32',q:56.96,B:5.911,r:25.70,w:6.04,d:.62,ci:[-3.27,4.56]},
  {id:'codex',name:'Codex',v:'0.153.4',q:56.90,B:4.901,r:21.31,w:5.03,d:.69,ci:[-3.39,4.73]},
  {id:'ds',name:'DeepSeek Harness',v:'0.2.0-rc.2',q:56.87,B:5.522,r:24.01,w:6.03,d:.71,ci:[-3.26,4.63]},
  {id:'pi',name:'pi',v:'0.80.7',q:54.19,B:3.991,r:17.35,w:4.21,d:3.40,ci:[-.45,7.46],final:53.99},
  {id:'hermes',name:'Hermes',v:'0.18.2',q:53.89,B:5.433,r:23.62,w:5.62,d:3.70,ci:[-.22,7.60]}
 ]
 const target=systems[2]
 const quality=(s,full)=>full&&s.final!=null?s.final:s.q
 function comparison(base,metric,full){
  const change=100*(target[metric]/base[metric]-1)
  const gap=full?quality(target,true)-quality(base,true):base.d
  const range=full?(base.id==='claude'?[-3.47,2.61]:null):base.ci
  const raw=metric==='r'
  const sentence=range?`配对差值的 95% 置信区间为 [${signs(range[0],2)}, ${signs(range[1],2)}] 个百分点。区间跨过 0，无法排除变好或变差。`:'附录没有给出这组补全后的配对区间。这里只比较得分点估计。'
  const why=base.id==='pi'?`pi 更省。用 pi 作分母，MiniMax Code 多用 ${change.toFixed(1)}%。报告反过来用 MiniMax Code 作分母，pi 少用 ${raw?'16.1':'16.0'}%。`:
    base.id==='codex'?'换成 Codex 作对照后，资源差距很小。开头的 57% 只对应 Claude Code 这条基线。':
    base.id==='claude'?(raw?'缓存读取和新生成的 Token 成本不同。按报告权重重算，降幅变为 55.1%。':'未缓存输入、缓存读取和输出按 1、0.2、4 加权。实际账单还取决于采用的费率。'):
    base.id==='omp'?'oh-my-pi 部分角色用其他模型，这些辅助调用没有计入 M4 的统计。':'同样的模型检查点下，运行配置、压缩时机和重试策略仍有差异。'
  return `<div class="mm-delta">
   <div><small>每任务${raw?'原始 Token':'加权成本 τ'}</small><strong>${signs(change)}%</strong><span>${base[metric].toFixed(2)}M → ${target[metric].toFixed(2)}M</span></div>
   <div><small>平均得分差</small><strong>${signs(gap,2)}<em> 个百分点</em></strong><span>${quality(base,full).toFixed(2)}% → ${quality(target,full).toFixed(2)}%</span></div>
   </div><p>${why} ${sentence}</p>
   ${full?'<p class="mm-limits">附录把 MiniMax Code 和 pi 的最后一项补齐，得分更新为 57.75% 和 53.99%。用量仍取表 15 快照，不能视为重测后的消耗。</p>':''}`
 }
 function frontier(){
  const columns=['Harness','版本','得分 %','总量 B','原始 M','加权 M']
  const systemRow=s=>{
   const data=[s.v,s.q.toFixed(2)+(s.final?'*':''),s.B.toFixed(3),s.r.toFixed(2),s.w.toFixed(2)]
   return `<tr role="row"><th role="rowheader" scope="row">${s.name}</th>${data.map((value,i)=>
    `<td role="cell"><span class="mm-field">${columns[i+1]}</span>${value}</td>`).join('')}</tr>`
  }
  return `<section id="frontier">
   <figure class="mm-board mm-main" aria-label="同一 M4 检查点下八套 Harness 的平均得分和单任务用量">
    <div class="mm-line"><b>同一个模型，八套 Harness</b><small>表 15 · 230 项任务 · 单轮快照</small></div>
    <div class="mm-controls">
     <div class="mm-picker" role="group" aria-label="横轴口径"><button data-metric="r" aria-pressed="true">原始 Token</button><button data-metric="w" aria-pressed="false">加权成本 τ</button></div>
     <label>比较基线 <select aria-label="比较基线" data-baseline>${systems.filter(x=>x!==target).map(x=>`<option value="${x.id}">${x.name}</option>`).join('')}</select></label>
    </div>
    <div class="mm-plot"></div>
    <div class="mm-line mm-plotkey"><span><i></i>观测前沿　<span class="mm-muted">点选名称切换基线</span></span><label><input type="checkbox" data-final>采用附录补全得分</label></div>
    <div class="mm-compared" aria-live="polite"></div>
    <figcaption>圈点是 MiniMax Code，方块是所选基线。越靠左用量越低，越靠上得分越高。M 为百万。用量变化按表 15 的单任务两位小数复算，显示到一位小数。得分快照中 MiniMax Code 和 pi 各有 229 项，用量均摊到 230 项。</figcaption>
    <div class="mm-offer">
     <b>给下一轮复测选个对照</b>
     <p>假设 MiniMax Code 的均分最多能比对照低 <strong>0.50 个百分点</strong>，还要省够下列用量。两项都达到才留下这组对照。用上面两列的印刷值算，先比较再舍入。</p>
     <div class="mm-trial-controls">
      <label>至少省下 <select data-mm-saving aria-label="至少节省的单任务用量">${[3,15,56].map(v=>`<option value="${v}">${v}%</option>`).join('')}</select></label>
      <button type="button" data-offer="yes">留下这组</button><button type="button" data-offer="no">不留</button>
     </div>
     <div class="mm-offer-result"></div>
     <div class="mm-line"><small>只筛点估计，不能据此判定统计上的非劣效。</small><button type="button" class="mm-reset" data-offer-reset>重做对照</button></div>
     <details class="mm-attempts" hidden><summary>刚才的选择</summary><ol reversed></ol></details>
    </div>
   </figure>
   ${refs('表 15','图 26',['附录 D.2',47])}
   <details class="mm-more"><summary>查看八套系统的版本、原始用量与加权成本</summary><div class="tablewrap">
    <table role="table" aria-label="表 15 · 八套 Harness 的原始快照">
     <thead><tr>${columns.map(title=>`<th scope="col">${title}</th>`).join('')}</tr></thead>
     <tbody role="rowgroup">${systems.map(systemRow).join('')}</tbody>
    </table></div>
    <p>表 15 原始快照。* 两组得分各有 229 项，其余为 230 项。总量 B 为十亿 Token，原始和加权列按 230 项分配任务计算，包含自动重试，不含裁判和非 M4 辅助调用。</p>
    <p>原始用量把未缓存输入、缓存读取和输出等权相加。加权成本 τ 把它们按 1、0.2、4 折算。二者均不能直接当作人民币账单。</p>
   </details>
   <p>在各自默认配置下，<strong>没有其他系统同时比 MiniMax Code 用得少、得分高</strong>。虚线串起这样的实测点，线段中间没有测量值。相邻两列做减法和原文用未舍入数据作配对比较，末位可能不同。</p>
   <p>这次共用 M4、任务和冻结的评分规则，程序的设置却有差异。比如 pi 声明的窗口为 1.5M，其余是 1M。MiniMax Code 在 828.4k 触发压缩，Codex 在 872k。得分差的区间跨过零，最多说明数据和多种结果相容。到底能接受多大的损失，要在实验开始前约定。<a href="#source/MiniMax/s3-1">核对完整实验记录</a></p>
   <details class="mm-more"><summary>读懂全文的分母 · 机器、人的注意力和团队复用</summary>
    <p>第 6 页把验收通过的任务数记作 W，把平均得分记作 Q。每个任务权重相同，按严格标准计数时，部分给分的任务要拿到满分才计入 W。失败任务也消耗资源。上图给的是 Q 和每项分配任务的消耗，无法用它们直接算出每次成功要花多少。</p>
    <p>第 35 页还列出了 MiniMax Code 的三项原数。以百万 Token 为单位，未缓存输入 152.73、缓存读取约 4,582、输出 20.75。按式 3 加权，(152.73 + 4,582 × 0.2 + 20.75 × 4) ÷ 230 ≈ 5.01。缓存读取占原始总量约 96.4%，却只按每个 0.2 算入这张账。</p>
    <p>机器效率看每单位 Token 或费用换来多少次验收通过。注意力效率看每分钟人的投入换来多少次验收通过。复用价值要把未来累计省下的资源和构建、维护的投入相比。三者的单位不同，不能相加。</p>
    ${refs('表 1','图 3','表 17')}
   </details>
  </section>`
 }

 function mountFrontier(){
  const plot=$('.mm-plot'), baseline=$('[data-baseline]'), complete=$('[data-final]')
  let m='r'
  const metricButtons=$$('[data-metric]')
  const saving=$('[data-mm-saving]'),result=$('.mm-offer-result'),attempts=$('.mm-offer .mm-attempts')
  let lastOffer=''
  const clearOffer=()=>{
   const ticket=[baseline.value,m,complete.checked,saving.value].join('/')
   if(ticket!==lastOffer){
    result.replaceChildren()
    lastOffer=ticket
   }
  }
  saving.onchange=clearOffer
  $$('[data-offer]').forEach(button=>button.onclick=()=>{
   const base=systems.find(s=>s.id===baseline.value),full=complete.checked
   const cents=v=>Math.round(v*100)
   const cost=cents(base[m]),cut=cost-cents(target[m]),gap=cents(quality(target,full))-cents(quality(base,full))
   const rate=100*cut/cost,ok=cut*100>=+saving.value*cost,score=gap>=-50
   const choice=button.dataset.offer==='yes',right=choice===(score&&ok)
   const line=base.name+' · '+(m==='r'?'原始 Token':'加权 τ')+' 至少省 '+saving.value+'% · '+(full?'补全得分':'快照得分')
   const title=(right?'判断相符。':'再算一次。')+(score&&ok?'两项都达标。':ok?'只有用量达标。':score?'只有均分达标。':'两项都没达到。')
   const math=`(${base[m].toFixed(2)} − ${target[m].toFixed(2)}) ÷ ${base[m].toFixed(2)} ≈ ${signs(rate,3)}%。`
   const note=math+(rate<0?'负数表示反而多用。':rate.toFixed(1)===Number(saving.value).toFixed(1)&&!ok?'显示成 '+saving.value+'.0% 时看不出这点差距。':'')+
    '均分按印刷值相减为 '+signs(gap/100,2)+' 个百分点。'+(full?'只补了得分，用量仍取原快照。':'')
   result.innerHTML=`<strong tabindex="-1" aria-describedby="mm-offer-explain">${title}</strong><p id="mm-offer-explain">${note}</p>`
   attempts.hidden=false
   attempts.querySelector('ol').insertAdjacentHTML('afterbegin',`<li><b>${line} · ${button.textContent}</b><br>${title} ${note}</li>`)
   mmFocus(result.firstElementChild)
  })
  $('[data-offer-reset]').onclick=()=>{
   attempts.hidden=true;attempts.open=false
   attempts.querySelector('ol').replaceChildren()
   baseline.value='claude';saving.value='3';complete.checked=false;lastOffer=''
   metricButtons[0].click();mmFocus(metricButtons[0])
  }
  function draw(){
   clearOffer()
   const base=systems.find(x=>x.id===baseline.value), full=complete.checked
   const wasFocused=plot.querySelector(':focus')?.dataset.point
   // Leave room for the two outer tick labels within the same linear scale as the dots.
   const raw=m==='r', min=raw?13:3.5, max=raw?52:12.5, ticks=raw?[15,20,25,30,35,40,45,50]:[4,5,6,7,8,9,10,11,12]
   const x=v=>100*(v-min)/(max-min),y=v=>100*(59.5-v)/6.5
   const narrow=plot.clientWidth<560
   // Each label has a leader. The buttons remain separate where the point estimates overlap.
   const anchors=narrow?
    [[99,10,1],[38,20,0],[0,8,0],[54,33,0],[3,56,0],[54,55,0],[12,72,0],[37,84,0]]:
    [[94,10,1],[38,15,0],[22,10,1],[53,31,0],[17,55,1],[45,55,0],[12,72,0],[38,86,0]]
   const pts=systems.map((s,i)=>({s,a:x(s[m]),b:y(quality(s,full)),pos:anchors[i]}))
   const best=pts.slice().sort((a,b)=>a.a-b.a).reduce((out,p)=>{
    if(!out.length||p.b<out[out.length-1].b)out.push(p)
    return out
   },[])
   const axes=[54,55,56,57,58,59].map(t=>`<div class="mm-hgrid" style="top:${y(t)}%"><span>${t}%</span></div>`).join('')+
    ticks.map(t=>`<div class="mm-vgrid" style="left:${x(t)}%"><span>${t}</span></div>`).join('')
   const loc=(a,b)=>`left:${a}%;top:${b}%`
   const guides=pts.map(({s,a,b,pos:[cx,cy,align]})=>`<line class="${s===base?'active-guide':s===target?'target-guide':''}" x1="${a}" y1="${b}" x2="${cx+(align?-1:1)}" y2="${cy}" />`).join('')
   const labels=pts.map(({s,a,b,pos:[cx,cy,align]})=>{
    const fixed=s===target
    const role=fixed?'is-target':s===base?'is-base':''
    const tx=s.name+'，得分 '+quality(s,full).toFixed(2)+'%，'+(raw?'原始用量':'加权成本')+s[m].toFixed(2)+'M'
    const label=narrow&&s.id==='ds'?'DeepSeek':s.name
    const cls=`class="mm-tag ${role} ${align?'mm-left':''}" style="${loc(cx,cy)}" title="${esc(tx)}"`
    return `<i class="mm-node ${role}" style="${loc(a,b)}" ${fixed?'':`data-point="${s.id}"`} title="${esc(tx)}" aria-hidden="true"></i>`+
     (fixed?`<b ${cls}>${label}</b>`:`<button ${cls} data-point="${s.id}" aria-pressed="${s===base}" aria-label="选择 ${esc(tx)} 作基线">${label}</button>`)
   }).join('')
   plot.innerHTML=`<div class="mm-ylabel">平均得分 ↑</div><div class="mm-axes">${axes}
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${guides}<polyline points="${best.map(p=>p.a+','+p.b).join(' ')}"/></svg>
    ${labels}</div><div class="mm-xlabel">每项任务的${raw?'原始 Token':'加权成本 τ'}（M）→</div>`
   if(wasFocused)plot.querySelector(`button[data-point="${wasFocused}"]`)?.focus({preventScroll:true})
   $('.mm-compared').innerHTML=comparison(base,m,full)
  }
  metricButtons.forEach(b=>b.onclick=()=>{
   m=b.dataset.metric; metricButtons.forEach(e=>e.setAttribute('aria-pressed',e===b));draw()
  })
  plot.onclick=e=>{
   const id=e.target.closest('[data-point]')?.dataset.point
   if(id){baseline.value=id;draw()}
  }
  complete.onchange=baseline.onchange=draw
  const observer=new ResizeObserver(entries=>{
   const width=entries[0].contentRect.width
   if((width<560)!==lastNarrow){lastNarrow=width<560;draw()}
  })
  let lastNarrow=plot.clientWidth<560
  draw();observer.observe(plot)
  return {resume(){observer.observe(plot);draw()},leave(){observer.disconnect()}}
 }

 // Table 6. The last row reuses the preceding replay, with retrieval only disabled for probes.
 const memory=[
  ['默认压缩','95%','无',1,185,.47,.41,.52],
  ['协调器','95%','开',1.03,181,.62,.53,.69],
  ['协调器','80%','开',.92,164,.66,.59,.71],
  ['协调器','70%','开',.83,148,.65,.58,.72],
  ['协调器','60%','开',.74,130,.65,.59,.71],
  ['协调器','60%','关',.74,130,.47,.43,.52]
 ]
 function memoryPanel(){
  return `<section id="context"><h2>压缩历史后，还能找回细节吗？</h2>
   <p>一段对话快要塞满上下文时，Agent 可以把前面的内容压成摘要。如果问题恰好问到摘要漏掉的细节，它还需要一条找回原文的路。</p>
   <figure class="mm-board mm-memory">
    <div class="mm-line"><b>什么时候开始压缩？</b><small>M3.1-Flash · 适配版 BEAM</small></div>
    <div class="mm-picker" role="group" aria-label="压缩触发线">${memory.map(([name,threshold,retrieval],i)=>`<button data-replay="${i}" aria-pressed="${i===4}" aria-label="${name} ${threshold}，按需检索${retrieval}">${i===0?'默认 95%':i===5?'60% 关检索':threshold}</button>`).join('')}</div>
    <label class="mm-allow"><input type="checkbox" data-mm-background>把后台生成摘要也算进成本</label>
    <div class="mm-result" aria-live="polite">${replay(4)}</div>
    <figcaption>表 6 的六行配置。95% 等比例以可用输入上限为分母。默认压缩不带检索，协调器除最后一项外均开启检索。适配版 BEAM 的 144 个问题来自 8 段对话，得分与单轮上下文覆盖全部 8 段，费用估算只取其中 3 段。</figcaption>
   </figure>
   ${refs('表 6','图 12','图 13',['附录 B.4',45])}
   <p>把检索保持开启，触发线从 95% 提前到 60%，主请求成本从 1.03× 降到 0.74×，约省 28%。得分差为 +0.033，95% 置信区间为 [−0.03, +0.09]。要看检索起了多大作用，就固定 60% 再关一次检索。</p>
   <p>第 16 页把摘要放在后台生成，下一轮才替换较早的历史。单列的约束记录不会被这次摘要重写。表 6 测的是 M3.1-Flash 协调器，不能拿 60% 解释开头 M4 横评的 57.1%。</p>
   <details class="mm-more"><summary>为什么同一页里有 28%、26% 和 23% 三种降幅？</summary>
    <p>28% 比较开启检索后的两个触发点。26% 把基线换回默认压缩。两者都只数主请求。如果把后台生成摘要的成本也算上，报告给出的相对成本变成 0.77×，比默认压缩低 23%。两种算法都未计入空闲时提取长期记忆的开销。</p>
    <p>后台压缩次数从默认配置的每段平均 4.25 次增至 7.9 次，每次要读的片段也更短。0.77× 用两边各自的合计成本比较。脚本回放还会高估缓存命中机会，结果不能直接和公开榜单比较。</p>
    <a href="#source/OAI-01/cost">回看 Codex 怎样把历史送进下一轮 ${icon('arrow',15)}</a>
   </details>
  </section>`
 }
 function replay(i,include=false){
  const [name,t,r,cost,ctx,score,lo,hi]=memory[i]
  const amount=include?(i===0?1:i>=4?0.77:null):cost
  const rows=[['单轮上下文',ctx,200,ctx+'k'],[include?'含后台成本':'主请求成本',amount,1.12,amount==null?'未列':amount.toFixed(2)+'×'],['平均得分',score,1,score.toFixed(2)]]
  const note=[
   '没有协调器的按需检索。点选右侧的 95%，在相同触发线下比较两种配置。',
   '和默认压缩相比，单轮只少读 4k，主请求成本反而略高。得分从 0.47 升至 0.62，两组的配置也不同。',
   '这是六行中得分点估计最高的一行。几个开启检索的配置区间重叠，不能把 80% 当作通用的最佳触发线。',
   '比 80% 再提前一步，平均每轮上下文少 16k，得分点估计相差 0.01。',
   '和默认压缩相比，每轮少读 55k，得分高 0.18。试试关掉检索，看看还剩多少收益。',
   '得分从 0.65 回落到 0.47。这里只在回放后的答题阶段关闭检索，沿用相同的回放轨迹。没有再次测量成本或上下文。'
  ]
  const basis=include?'以默认压缩的主请求加后台压缩为 1×。':'以默认压缩的主请求为 1×。'
  const detail=amount==null?'第 16 页没有单列这个配置的合计比值。不能套用另一行的压缩开销，也不能按零算。':note[i]
  return `<div class="mm-line mm-series"><b>${name} · ${t} · ${r==='开'?'按需检索开启':'无检索'}</b><small><i></i>默认压缩</small></div>
   ${rows.map(([l,v,max,out],j)=>`<div class="mm-bar"><span>${l}</span><div>${v===null?'':`<i style="width:${100*v/max}%"></i>`}<em style="left:${100*[185,1,.47][j]/max}%"></em></div><b>${out}${i===5&&j!==2?'†':''}</b></div>`).join('')}
   <small>${basis}两种算法都不计空闲时提取记忆。竖线标出默认值。平均得分的 95% 置信区间为 [${lo.toFixed(2)}, ${hi.toFixed(2)}]。</small>
   <p>${i===5?'† ':''}${detail}</p>`
 }
 function mountMemory(){
  const replayButtons=$$('[data-replay]'),include=$('[data-mm-background]')
  const show=()=>$('.mm-memory .mm-result').innerHTML=replay(replayButtons.findIndex(b=>b.getAttribute('aria-pressed')==='true'),include.checked)
  include.onchange=show
  replayButtons.forEach(button=>button.onclick=()=>{
   replayButtons.forEach(b=>b.setAttribute('aria-pressed',button===b))
   show()
  })
 }


 // Price scenario in Table 10. Store Q in thousandths so threshold inclusions are exact.
 const pairs=[
  ['DS Flash','DS Flash',.18,2.28,658],
  ['M4 Medium','DS Flash',.23,2.97,681],
  ['M4 High','DS Flash',.28,3.63,688],
  ['M4 Medium','M3.1-Flash',.37,4.73,676],
  ['M4 High','M3.1-Flash',.45,5.73,689],
  ['M4 High','M4 Medium',1,12.87,700]
 ]
 const qLabel=v=>(v/1000).toFixed(3)
 function pairPanel(){
  return `<section id="pair"><h2>更贵的模型应该用在哪一环？</h2>
   <p>MiniMax Code 的协调器 Bunny 负责理解请求、派发任务和验收。执行模型读取文件、调用工具，消耗了约九成 Token。两边可以单独换模型。拖动最低均分，看看哪些搭配还在选择范围里。</p>
   <figure class="mm-board mm-pairing">
    <div class="mm-line"><label for="mm-threshold"><b>我能接受的最低均分</b> <output for="mm-threshold" class="mm-number">0.685</output></label><small>111 项任务 · 满分 1</small></div>
    <input id="mm-threshold" type="range" min="650" max="700" step="1" value="685" aria-valuetext="0.685">
    <div class="mm-stops">${[650,660,670,680,690,700].map(q=>`<button data-cut="${q}" aria-label="设为 ${qLabel(q)}">${qLabel(q)}</button>`).join('')}</div>
    <div class="mm-costline mm-pairhead"><span>协调器</span><span>执行模型</span><span>均分</span><span>每任务费用</span></div>
    ${pairs.map(([a,b,ratio,cost,q],i)=>`<button class="mm-costline" data-q="${q}" aria-label="将最低均分设为 ${qLabel(q)}，${a} 协调，${b} 执行，每任务 ${cost.toFixed(2)} 元${i?'':'，口径未对齐'}">
     <span>${a}${i?'':' *'}</span><span>${b}</span><span>${qLabel(q)}</span><span><i style="width:${ratio*100}%"></i><b>¥${cost.toFixed(2)}</b></span>
    </button>`).join('')}
    <label class="mm-allow"><input type="checkbox" data-allow>也纳入未统一评分口径的全 DeepSeek 组 *</label>
    <div class="mm-choice" aria-live="polite"></div>
    <figcaption>点一行即可把该行均分设为门槛。实线表示入选范围，虚线表示已排除。横条按报告当时的 API 费率估算，以全 M4 为 1×。DS Flash 指 DeepSeek-V4.1-Flash-1017，所有 Flash 模型均为 High。</figcaption>
   </figure>
   ${refs('表 10','图 21','图 22',['附录 F.2',50])}
   <p>图 21 还给了一个容易抄错的数字。M4 Medium 协调、DeepSeek 执行时，图中总分是 73.2。这里固定执行端，只比较三位协调者都参加的 68 次行为评估。附录 F.2 按 69 次统计得到 73.9。两者都在看理解、委派核验和汇报，不能代替表 10 的 111 题均分。</p>
   <p>同样是 M4 和 DeepSeek，调换位置会怎样？让 DeepSeek 负责协调，超过 94% 的 Token 就落到了执行端的 M4 High 上。反向组合的成本达到全 M4 对照的 1.08 倍。报告单列它的原始得分 0.654，这组的行为评分还用了独立的 M4 裁判端点。</p>
   <details class="mm-more"><summary>为什么不直接选每任务 2.28 元的那组？</summary>
    <p>全 DeepSeek 组没有按相同方式重新提取 BrowseComp 交付物评分。图中的 * 标出了这项差异。其余各组也只报告均分点估计，0.688 和 0.689 相差的千分之一，不能据此断言哪组质量更高。</p>
    <p>每组计划 111 项任务各跑 4 次。平台故障剔除后保留 434–442 次有效运行，执行失败计零分。费用不含模拟用户和评分器调用。</p>
    <p>每百万 Token 的常规输入、缓存读取和输出分别按以下人民币价格计算。M4 为 5 / 0.30 / 20，M3.1-Flash 为 1 / 0.10 / 4，DeepSeek 使用高峰价 2 / 0.04 / 8。未计入套餐折扣。</p>
   </details>
  </section>`
 }
 function mountPairs(){
  const input=$('#mm-threshold'),allow=$('[data-allow]'),rows=$$('.mm-costline[data-q]')
  function show(){
   const min=+input.value
   $('.mm-pairing output').value=qLabel(min)
   input.setAttribute('aria-valuetext',qLabel(min))
   const pick=pairs.findIndex((p,i)=>(i>0||allow.checked)&&p[4]>=min)
   rows.forEach((b,i)=>{
    b.classList.toggle('is-pick',i===pick)
    b.classList.toggle('is-out',+b.dataset.q<min||(i===0&&!allow.checked))
   })
   const [c,w,ratio,cost,q]=pairs[pick]
   const description=pick===0?'这组的评分流程不同，参与筛选只作参考。':
    pick===5?'只有全 M4 达到这条线。把门槛调到 0.689，看看最后 0.011 的均分差对应多少费用。':
    `相对全 M4 的 12.87 元，每项少 ${(12.87-cost).toFixed(2)} 元。两者均分相差 ${qLabel(700-q)}。`
   $('.mm-choice').innerHTML=`<small>满足门槛的最低费用 · 按表中点估计筛选</small>
    <div class="mm-line"><b>${c} 协调 → ${w} 执行</b><strong>¥${cost.toFixed(2)} <small>／任务　${ratio.toFixed(2)}×</small></strong></div>
    <p>${description} 门槛由你设定，报告没有用它检验非劣效。</p>`
  }
  input.oninput=allow.onchange=show
  $$('.mm-pairing button').forEach(b=>b.onclick=()=>{input.value=b.dataset.q||b.dataset.cut;show()})
  show()
 }

 // Fixed request count in Eq. 16. Eq. 17 excludes build and maintenance.
 const reuseControls=[
  ['rate','完成的复用任务数',0,1000,1,100,'次'],
  ['saving','每次复用净节省',100,5000,100,1000,'τ'],
  ['fixed','构建与维护投入',0,500000,5000,0,'τ']
 ]
 function reusePanel(){
  return `<section id="reuse"><h2>工具要用几次才能回本？</h2>
   <p>一个 MCP 工具即使从未被调用，写进请求前缀的说明也会占用 Token。报告在 162 个工具的评测中发现，改成按需加载后，每个工具在请求中常驻的说明平均从约 285 个 Token 降到约 12 个。开发和维护的投入，能靠这些节省收回来吗？</p>
   <figure class="mm-board mm-reuse">
    <div class="mm-line"><b>同一个工具，经过 10,000 次请求</b><button class="mm-reset" data-restart>恢复示例 ${icon('back',14)}</button></div>
    <small>按论文公式试算 · 缓存命中权重 0.2 · 以加权 Token（τ）计</small>
    ${reuseControls.map(([id,title,min,max,step,val,unit])=>`<label class="mm-range"><span>${title}</span><input type="range" id="mm-${id}" aria-label="${title}" min="${min}" max="${max}" step="${step}" value="${val}"><output for="mm-${id}">${num(val)} ${unit}</output></label>`).join('')}
    <div class="mm-reuse-result" aria-live="polite"></div>
    <figcaption>假设每次复用带来的节省相同，已扣除搜索往返开销。只核算机器成本。人写插件、修订和验收所需的时间另算。</figcaption>
   </figure>
   ${refs(['式 15–17',29],'表 11','图 9','表 17')}
   <details class="mm-more"><summary>复算公式 15–17，为什么首次净赚的次数要再加 1？</summary>
    <p>累计持有成本 = 0.2 × 常驻 Token × 10,000。要产生正收益，复用次数 × 单次净节省必须<strong>大于</strong>构建维护投入和累计持有成本之和。把总投入除以单次节省，向下取整再加 1，就是首次净赚的任务数。默认示例里，延迟加载的工具用 24 次恰好打平，用第 25 次才有净收益。</p>
    <p>长期只看持有成本时，复用率须高于 0.2 × 常驻 Token ÷ 单次净节省。报告用的是近似值。这个比例没有包含一次性投入，固定请求数的试算则包含。</p>
   </details>
   <p>论文测了请求前缀，<strong>没有测出某个插件的长期净回报</strong>。安装量和调用次数都不能替代完成的任务数。要验证复用价值，可以把同一批任务分别交给带工具和不带工具的 Agent，在相同验收标准下比较净节省。</p>
   <p>看第 31 页的片头。人直接调整一张标题卡，Agent 可以在同一个项目里给其余五张套用样式。图里的色块没量过时间。要是客户委托的是一部片子，改六张卡也只交了一部。换到<a href="#source/MiniMax/press">六张独立验收的唱片封套</a>，再算一次。</p>
   ${refs('图 23','图 24')}
  </section>`
 }
 function mountReuse(){
  const rows=reuseControls.map(([id])=>$('#mm-'+id))
  function show(){
   const [n,d,c]=rows.map((el,i)=>{
    const txt=num(+el.value)+' '+reuseControls[i][6]
    el.parentElement.querySelector('output').value=txt
    el.setAttribute('aria-valuetext',txt)
    return +el.value
   })
   const output=[285,12].map(h=>{
    const carry=h*2000
    const first=Math.floor((carry+c)/d)+1
    const net=n*d-c-carry
    const balance=n*d-carry
    const status=balance===0?'恰好打平':balance>0?'已经超过':'还没达到'
    const withoutSetup=Math.floor(carry/d)+1
    const threshold=(carry/(100*d)).toFixed(5).replace(/\.?0+$/,'')
    return `<div><small>${h===12?'延迟加载':'全量内联'} · ${h} Token</small>
     <strong class="${net>0?'mm-gain':''}">${net>0?'+':net<0?'−':''}${num(Math.abs(net))} τ</strong>
     <span>持有成本 ${num(carry)} τ</span><span>首次净赚需 ${num(first)} 次</span>
     <span class="mm-rate-check">只计持有成本，门槛约 ${threshold}%。${status}，从第 ${num(withoutSetup)} 次起超过。</span></div>`
   }).join('')
   $('.mm-reuse-result').innerHTML=`<div class="mm-delta">${output}</div>
    <p>10,000 次请求中完成 ${num(n)} 次复用，复用率为 <b>${(n/100).toFixed(2)}%</b>。先用 ${num(n)} × ${num(d)} = ${num(n*d)} τ 和持有成本比，打平还没有收益。上方的净收益再扣 ${num(c)} τ 构建维护投入。百分比仅供对照。</p>`
  }
  rows.forEach(el=>el.oninput=show)
  $('[data-restart]').onclick=()=>{rows.forEach((el,i)=>el.value=reuseControls[i][5]);show()}
  show()
 }



 // Table 14. Every row compares a mechanism with its own control, never model quality.
 const changes=[
  {name:'参数修复',label:'工具调用错误率',legends:['关闭修复','启用修复'],unit:'%',max:3.5,values:[[3.15,.46],[.45,.51],[.41,.31]],
   question:'调用工具前，是否还需要替模型纠正参数？',
   result:'M3.1-Flash 的错误率从 3.15% 降到 0.46%。另外两个模型原先的错误率已经不到 0.5%，加上修复后的变化都未达统计显著。',
   action:'先保留出错的样本，换到新模型上分别开关修复层，检查哪些错误还会发生。即使修复的收益很小，工具执行前仍需校验参数。'},
  {name:'工具搜索',label:'每单位加权 Token 的有效交付量',legends:['全量内联','按需加载'],unit:'×',max:2.2,values:[[1,2.02],[1,1.85],[1,1.87]],
   question:'把工具说明延迟到需要时再读，换个模型还有用吗？',
   result:'三个模型各自跟全量内联相比，单位加权 Token 的有效交付量都超过原来的 1.8 倍。以 M4 为例，通过率之比 93 ÷ 88.5，再除以成本比 0.562，约为 1.87。',
   action:'先量一下团队的工具清单有多长。工具池很小时，搜索多出来的往返可能抵消节省。这里对照的是报告的 162 工具主套件。'},
  {name:'冻结前缀',label:'工具变更后前缀逐字节一致的比例',legends:['未冻结','冻结窗口'],unit:'%',max:100,values:[[2,98],[0,100],[0,100]],
   question:'工具清单中途有变化，能不能保住原来那段前缀？',
   result:'冻结后，三个模型的前缀一致比例都在 98% 以上。相应的未缓存输入分别下降 94.7%、95.9% 和 95.9%。前缀字节一致仍不保证服务端一定命中缓存。',
   action:'这里要测的是请求怎么拼。升级模型时，用同样的工具变更回放请求，对照首个不同的字节在哪里、未缓存输入有多少。'},
  {name:'浏览器观测',label:'每单位原始 Token 的有效交付量',legends:['紧凑观测','再加浏览器程序'],unit:'×',max:4,values:[[1.63,3.58],[1.38,2.37],[1.59,3.31]],
   question:'网页操作中，少读页面和合并步骤分别有多大作用？',
   result:'两组都以各自的完整观测为 1×。只把页面精简后，三个模型的效率都上升了。再用程序合并页面操作，M4 的效率达到原基线的 3.31 倍。',
   action:'两根条共用同一条基线，不能把它们的倍数相乘。这里用 WA60 开发轮次，任务和计量方式与工具搜索不同。'}
 ]
 function mechanism(i){
  const {legends,unit,max,values,question,result,action,label}=changes[i]
  const fmt=v=>(unit==='%'&&max===100?v:v.toFixed(2))+unit
  const models=['M3.1-Flash','DS Flash','M4']
  return `<b>${question}</b>
   <small>${label} ${unit==='×'?'· 各自基线为 1×':''}</small>
   <div class="mm-key">${legends.map((l,k)=>`<span>${k?'粗条':'细条'} · ${l}</span>`).join('')}</div>
   ${values.map((row,j)=>`<div class="mm-mechanism-row"><b>${models[j]}</b>
    <div>${row.map((v,k)=>`<div class="mm-cbar"><div aria-hidden="true"><i style="width:${v*100/max}%"></i></div><span aria-label="${legends[k]} ${fmt(v)}">${fmt(v)}</span></div>`).join('')}</div>
   </div>`).join('')}
   <p>${result}</p>
   <p class="mm-checknext"><b>下一次怎么测</b>　${action}</p>`
 }
 function transfer(){
  return `<section id="transfer"><h2>模型升级后，哪段 Harness 还要留？</h2>
   <p>同一种优化，换模型后还会带来相同收益吗？表 14 把五项改动放在三种模型上比较。先看参数修复，再切到冻结前缀，找出两者的差别。</p>
   <figure class="mm-board mm-transfer">
    <div class="mm-picker" role="group" aria-label="换一个机制比较">${changes.map(({name},i)=>`<button data-mechanism="${i}" aria-pressed="${!i}">${name}</button>`).join('')}</div>
    <div class="mm-mechanism" aria-live="polite">${mechanism(0)}</div>
    <figcaption>DS Flash 指 DeepSeek-V4.1-Flash-1017。M3.1-Flash 的参数修复和冻结数据来自早期 512k 窗口开发轮次。浏览器实验也包含不同构建版本。请在同一行里对照开关前后，不能把行间差异全部归因于模型。</figcaption>
   </figure>
   ${refs('表 14','表 24','图 8',['附录 B.3',45])}
   <p>图 8 把工具变更放在请求尾部。按第 47 页 D.1，窗口里第一份收到响应的请求确定了目录字节。中途卸下工具，旧目录暂时还在，实际调用时会提示不可用。表 5 用 61 个技能回放，编辑一条描述时，原来从第 4,531 个位置就发生改变，冻结后只追加约 296 个 Token 的通知。这里测了请求怎么拼，没测线上命中率。</p>
   <p>模型可能学会把参数写对，运行环境仍要管好请求的顺序。<a href="#source/Anth-01/revisit">Anthropic 的长任务案例</a>也提出了类似的问题。<a href="#source/DS-04/f4-scale">DeepSeek 的 1214 版本</a>则关心并行工具调用省掉多少等待。换模型时，我会重跑旧错误样本，另记用时，不把调用次数直接折成分钟。</p>
  </section>`
 }
 function mountTransfer(){
  const tabs=$$('[data-mechanism]')
  tabs.forEach((b,i)=>b.onclick=()=>{
   tabs.forEach(a=>a.setAttribute('aria-pressed',a===b))
   $('.mm-mechanism').innerHTML=mechanism(i)
  })
 }


 const checks=[
  {claim:'工具搜索主套件通过了预设质量底线，加权成本下降了 43.8%。',correct:0,why:'主套件直接比较了两种配置。通过率差的区间下界为 −0.5 个百分点，高于预设的 −5。这个判断限于该套件。',src:'表 3',link:'quality'},
  {claim:'并发上限为 5 时，G7 的注意力时间是 G4 的 50.9%。',correct:1,why:'任务实际运行过，但 50.9% 来自示例 A 的读写速度和切换耗时假设。更换参数后，比例会在 26.7% 到 53.5% 之间变化。',src:'表 26',link:'attention'},
  {claim:'团队把自己的高频工作流打包成插件，长期一定能节约一半成本。',correct:2,why:'报告没有测到每个插件的构建投入、实际完成的复用任务数和逐次净节省。还要做一组有无插件的配对实验。',src:'表 11',link:'reuse'}
 ]
 const evidenceKind=['实验直接支持','依赖折算假设','证据还不够']
 function decision(){
  return `<section id="decision"><h2>三句话，哪一句能直接写进评审？</h2>
   <p>同一份报告里，运行数据、模拟折算和公式推演的证据强度不同。试着给下面三条说法分类。</p>
   <div class="mm-audit">${checks.map(({claim},i)=>`<div><div class="mm-claim"><span>0${i+1}</span><b>${claim}</b></div>
    <div class="mm-options" role="group" aria-label="${claim}">${evidenceKind.map((v,j)=>`<button data-claim="${i}" data-kind="${j}" aria-pressed="false">${v}</button>`).join('')}</div>
    <div class="mm-verdict" aria-live="polite"></div></div>`).join('')}
   <small role="status" class="mm-count">已判断 0 / 3</small><button type="button" class="mm-reset" data-rejudge>重新判断三句</button></div>
   <p><strong>下一次评估自己的 Agent，先写下什么算交付。</strong>用同一批任务比较新旧方案，保留失败、重试和缺失记录。再分别记录机器用量、用户实际花的时间，以及下一次完成同类任务能少做多少工作。任何一项下降，都要回头核对质量有没有越过最初约定的底线。</p>
   ${refs('表 1','图 1','表 16',['局限性',38])}
   <p>接着看 <a href="#source/Anth-01/scenario">哪些步骤值得交给 Agent</a>，或沿着 <a href="#source/OAI-01/loop">Codex 的一次执行</a> 找到请求、等待和验收分别发生在哪一步。</p>
  </section>`
 }
 function mountDecision(){
  const answers=new Map()
  $('[data-rejudge]').onclick=()=>{
   answers.clear()
   $$('[data-claim]').forEach(b=>b.setAttribute('aria-pressed',false))
   $$('.mm-verdict').forEach(v=>v.replaceChildren())
   $('.mm-count').textContent='已判断 0 / 3'
   mmFocus($('[data-claim]'))
  }
  $$('[data-claim]').forEach(b=>b.onclick=()=>{
   const i=+b.dataset.claim, choice=+b.dataset.kind
   const {correct,why,src,link}=checks[i]
   answers.set(i,choice===correct)
   b.parentElement.querySelectorAll('button').forEach(e=>e.setAttribute('aria-pressed',e===b))
   b.parentElement.nextElementSibling.innerHTML=`<p><b>${choice===correct?'判断正确。':'再核对一下。'}</b>${why}</p>
    ${mmCite(src)} <a href="#source/MiniMax/${link}">回到这组实验 ${icon('arrow',14)}</a>`
   $('.mm-count').textContent='已判断 '+answers.size+' / 3　与证据相符 '+[...answers.values()].filter(Boolean).length+' 项'
  })
 }
 // Six independent print orders. All costs here are hypothetical. We keep
 // tenths of weighted tokens so the break-even test is exact.
 const sleeves=['夜航','候鸟','山雨','弦月','晚车','倒影']
 const presses=[
  {title:'首版',orders:['A 33','B 45','A 45','A 33','B 33','B 45'],proofs:['A 33','A 45','A 45','A 33','B 45','B 45']},
  {title:'巡演版',orders:['B 33','A 45','B 45','B 33','A 33','A 45'],proofs:['A 45','A 45','B 45','B 45','A 33','B 45']}
 ]
 function labelOn(code){return code[0]+' 面 · '+(code.endsWith('33')?'33⅓':'45')}
 function pressPanel(){
  return `<section id="press">
   <h2>唱片厂的六张封套，值得套版吗？</h2>
   <p>制版师想把六张独立的订单交给套版工具。原来逐张做，六款都合格。现在你来校样，点选面次或转速印错的封套。重排一张就会按订单改好整张，只有需要改的才重排。</p>
   <p>唱片厂要求<strong>六款全部合格，机器用量严格减少，人的时间不增加</strong>，才试用套版。先给出有依据的建议，再只改一个条件，让自己的建议翻转。</p>
   <div class="mm-case mm-board">
    <div class="mm-trial-controls"><label>核对哪批 <select data-press-edition><option value="0">首版</option><option value="1">巡演版</option></select></label></div>
    <small>两个版本各自试算，分别记住返工选择。每格先看面次，再看转速（转 / 分）。</small>
    <div class="mm-sleeves">${sleeves.map((title,i)=>`<button type="button" data-sleeve="${i}" aria-pressed="false">
      <span class="mm-record" aria-hidden="true"><i></i></span>
      <b>${title}</b><span class="mm-mark"></span>
      <span class="mm-order"></span><span class="mm-sample"></span>
     </button>`).join('')}</div>
    <div class="mm-press-plan" role="status"></div>
    <div class="mm-rates">
     <div><b>本批投入</b><b>机器 τ</b><b>人工分钟</b></div>
     <div><span>逐张做 · 每款</span><span>2,500</span><span>5</span></div>
     <div><span>套版 · 每款</span><span>1,500</span><span>3</span></div>
     <div><span>套版 · 重排一张</span><span>另加 500</span><span>另加 2</span></div>
     <div><span>套版 · 整批准备</span><span>2,600</span><span data-mm-prep></span></div>
    </div>
    <p>套版工具还会给持有期间的<strong>每次请求</strong>加 12 个已缓存的 Token，每个按 0.2 τ 算。下面填的是全部请求，包含没用到工具的。其余开销已在表内。</p>
    <label class="mm-press-volume">全部请求 <output for="mm-volume"></output><input type="range" id="mm-volume" value="999" min="500" max="1500" step="1" aria-label="全部请求次数"></label>
    <div class="mm-trial-controls">
     <button type="button" data-volume="-1">少 1 次</button><button type="button" data-volume="1">多 1 次</button>
     <label>整批准备时间 <select data-press-prep>${[6,8,9].map(v=>`<option value="${v}">${v} 分钟</option>`).join('')}</select></label>
    </div>
    <div class="mm-trial-controls">
     <button type="button" data-press-vote="use">试用套版</button>
     <button type="button" data-press-vote="keep">保留逐张制作</button>
    </div>
    <div class="mm-proof-result"></div>
    <p class="mm-press-last" hidden></p>
    <div class="mm-trial-controls"><button type="button" data-press-undo disabled>退一步</button><button type="button" data-press-reset>重新校样</button></div>
    <details class="mm-attempts" hidden><summary>查阅每次试印</summary><ol reversed></ol></details>
    <small>唱片、费率和工时都是虚构的。τ 表示加权 Token。只在本页试排，不会生产或送印。改条件时拿同一批校样另算一遍。</small>
   </div>
   <p>下一次试用真正的插件，可以把三项东西放在一起核对。客户验收了哪几份独立订单？重做和常驻说明吃掉多少节省？搭建、维护和返工占用谁的时间？<a href="#learn/1/10/sec-10-4">再看产品怎样记录复用回报</a>。</p>
   ${refs('表 11','表 16',['式 15–17',29])}
  </section>`
 }
 function mountPress(){
  const root=$('.mm-case'),at=s=>root.querySelector(s)
  const cards=[...root.querySelectorAll('[data-sleeve]')]
  const edition=at('[data-press-edition]'),prep=at('[data-press-prep]'),volume=at('#mm-volume')
  const result=at('.mm-proof-result'),last=at('.mm-press-last'),trail=at('.mm-attempts'),undo=at('[data-press-undo]')
  const initial=()=>({edition:0,qty:999,prep:6,marks:[0,0],book:[],reference:null,reply:null})
  const plan=()=>s.marks[s.edition]
  const marked=(mask,i)=>!!(mask&(1<<i))
  const names=mask=>sleeves.filter((_,i)=>marked(mask,i)).join('、')||'无'
  const quote=r=>presses[r.edition].title+' · '+num(r.qty)+' 次请求 · 准备 '+r.prep+' 分钟'
  const money=tenth=>(tenth/10).toLocaleString('en-US',{maximumFractionDigits:1})
  const stack=[]
  let s=initial()
  function choose(next,origin){
   stack.push({before:s,origin})
   s={...s,reply:null,...next}
   draw()
  }
  function draw(){
   const run=presses[s.edition]
   edition.value=s.edition;prep.value=s.prep;volume.value=s.qty
   at('[data-mm-prep]').textContent=s.prep
   at('output').value=num(s.qty)+' 次'
   volume.setAttribute('aria-valuetext',num(s.qty)+' 次')
   for(const button of root.querySelectorAll('[data-volume]')){
    const n=s.qty+Number(button.dataset.volume)
    button.disabled=n<+volume.min||n>+volume.max
   }
   cards.forEach((card,i)=>{
    const on=marked(plan(),i)
    card.setAttribute('aria-pressed',on)
    card.querySelector('.mm-mark').textContent=on?'✓ 重排':'原样'
    card.querySelector('.mm-order').textContent='订单　'+labelOn(run.orders[i])
    card.querySelector('.mm-sample').textContent='初样　'+labelOn(run.proofs[i])
   })
   at('.mm-press-plan').textContent='将按订单重排　'+names(plan())
   undo.disabled=!stack.length
   result.innerHTML=s.reply?`<strong tabindex="-1" aria-describedby="mm-press-why">${s.reply.head}</strong><p id="mm-press-why">${s.reply.note}</p>`:''
   last.hidden=!s.reference
   last.textContent=s.reference?'下次对照　'+quote(s.reference)+' · '+s.reference.decision:''
   trail.hidden=!s.book.length
   const log=trail.querySelector('ol')
   if(log.childElementCount!==s.book.length||s.reply){
    log.innerHTML=s.book.slice().reverse().map(r=>`<li><b>${quote(r)} · ${r.decision}</b><br>重排　${names(r.mask)}<br>${r.head}<br>${r.note}</li>`).join('')
   }
  }
  function test(button){
   const {edition,qty,prep,reference}=s
   const run=presses[edition],mask=plan()
   let extra=0,miss=0,redone=0
   run.orders.forEach((code,i)=>{
    const on=marked(mask,i),wrong=run.proofs[i]!==code
    if(on)redone++
    if(on&&!wrong)extra++
    if(!on&&wrong)miss++
   })
   // The print shop buys six accepted covers. Reprints are not new orders.
   const held=24*qty,cost=10*(6*1500+2600+500*redone)+held,people=6*3+prep+2*redone
   const net=150000-cost,use=miss===0&&net>0&&people<=30
   const good=use===(button.dataset.pressVote==='use'),ready=!miss&&!extra
   let head=ready?(good?'校样和建议都站得住。':'校样改对了，再看试用条件。'):
     (good?'按当前安排，建议可留，返工要重查。':'建议和返工都要重查。')
   let note=`按计划重排 ${redone} 张，交得出 ${6-miss} 款。`
   if(miss)note+=`还有 ${miss} 张不符，检查原样保留的面次和转速。`
   if(extra)note+=`有 ${extra} 张初样本来就合格，白花了 ${num(extra*500)} τ 和 ${2*extra} 分钟。`
   note+=`<br>逐张做　15,000 τ，30 分钟。<br>套版用量　9,000 + 2,600 + ${num(500*redone)} + ${money(held)} ＝ ${money(cost)} τ。最后一项是 ${num(qty)} × 12 × 0.2。<br>套版用时　18 + ${prep} + ${2*redone} ＝ ${people} 分钟。`
   if(!ready)note+=' 先按最少返工把六款交齐，才能留下有根据的建议。'
   else{
    note+=' '+(net>0?'机器省下 '+money(net)+' τ。':net===0?'机器刚好打平，没达到严格节省。':'机器多用 '+money(-net)+' τ。')+
      (people>30?'人工超出 '+(people-30)+' 分钟。':people===30?'人工正好踩线，符合约定。':'人工少用 '+(30-people)+' 分钟。')
   }
   const entry={edition,qty,prep,mask,decision:button.textContent}
   const valid=ready&&good
   if(valid){
    if(!reference)note+=' 以这次为准。只换一个条件，能让你改口吗？'
    else{
     const changes=['edition','qty','prep'].filter(k=>s[k]!==reference[k])
     note+=`<br>对照${quote(reference)}，上次选“${reference.decision}”。`
     if(changes.length>1)note+='同时动了几处，还不能单独归因。'
     else if(!changes.length)note+='两次条件相同。'
     else{
      note+=({qty:'只改了全部请求数，常驻开销跟着变。',prep:'只改了准备时间，机器账没动。',edition:'只换了一批初样，须重排的张数变了。'})[changes[0]]
      note+=entry.decision===reference.decision?'建议没变。':'这一项就改变了建议。'
     }
    }
   }
   const reply={...entry,head,note}
   choose({reply,book:s.book.concat(reply),reference:valid?entry:reference},button)
   mmFocus(result.firstElementChild)
  }
  cards.forEach((card,i)=>card.onclick=()=>{
   const marks=s.marks.slice();marks[s.edition]^=1<<i
   choose({marks},card)
   mmFocus(card,14)
  })
  edition.onchange=()=>choose({edition:+edition.value},edition)
  prep.onchange=()=>choose({prep:+prep.value},prep)
  let drag=null
  volume.oninput=()=>{
   if(+volume.value===s.qty)return
   if(!drag)drag={before:s,origin:volume}
   s={...s,qty:+volume.value,reply:null}
   at('output').value=num(s.qty)+' 次';volume.setAttribute('aria-valuetext',num(s.qty)+' 次')
   result.replaceChildren()
  }
  volume.onchange=()=>{
   if(!drag)return
   if(drag.before.qty!==s.qty)stack.push(drag)
   else s=drag.before
   drag=null;draw()
  }
  root.querySelectorAll('[data-volume]').forEach(b=>b.onclick=()=>{
   choose({qty:s.qty+Number(b.dataset.volume)},b)
   if(b.disabled)mmFocus(volume)
  })
  root.querySelectorAll('[data-press-vote]').forEach(b=>b.onclick=()=>test(b))
  undo.onclick=()=>{
   const prior=stack.pop()
   if(!prior)return
   s=prior.before;drag=null;draw()
   mmFocus(prior.origin)
  }
  at('[data-press-reset]').onclick=()=>{
   s=initial();stack.length=0;drag=null;trail.open=false;draw();mmFocus(edition)
  }
  draw()
 }
 function exhibitRows(items){
  return items.map(x=>`<button data-exhibit="${x.id}" aria-label="打开${x.label} ${esc(x.title)}，第 ${x.page} 页"><span>${x.label}</span><span>${esc(x.title)}</span><small>p.${x.page}</small>${icon('arrow',15)}</button>`).join('')
 }
 function exhibits(){
  return `<section id="exhibits"><h2>回到原文，逐张读图表</h2>
   <p>中文报告共 51 页。这里按原编号收录全部 28 张表和 26 幅图，保留原题注。索引标题和读图提示由本站整理。页码对应中文版，<a class="ext" target="_blank" rel="noopener noreferrer" href="${preprint}">英文预印本 v1 ${icon('out',15)}</a> 可单独对读。</p>
   <div class="mm-find">
    <button type="button" class="mm-recent mm-reset" hidden></button>
    <div class="mm-line">
     <div class="mm-picker" role="group" aria-label="图表分类"><button data-filter="" aria-pressed="true">全部 54</button><button data-filter="t" aria-pressed="false">表 28</button><button data-filter="f" aria-pressed="false">图 26</button></div>
     <label>${icon('search',17)}<input type="search" aria-label="搜索图表" placeholder="试试「表 15」或「工具搜索」"></label>
    </div>
    <div class="mm-status"><span role="status">54 项</span><button class="mm-reset" data-clear>清除筛选</button></div>
    <div class="mm-list" tabindex="0" aria-label="可滚动的图表清单">${exhibitRows(mmExhibits)}</div>
   </div>
  </section>`
 }
 function mountIndex(){
  const input=$('.mm-find input'),buttons=$$('[data-filter]'),list=$('.mm-list')
  const compact=s=>s.toLowerCase().normalize('NFKC').replace(/\s/g,'')
  let kind=''
  function fill(){
   const query=compact(input.value)
   const rows=mmExhibits.filter(x=>{
    if(!x.id.startsWith(kind))return false
    if(/^[表图]\d+$/.test(query))return compact(x.label)===query
    if(/^(?:p\.?|第)\d+页?$/.test(query))return x.page===+query.replace(/\D/g,'')
    return compact(`${x.label} ${x.title} ${x.note} 第${x.page}页 ${x.id}`).includes(query)
   })
   buttons.forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===kind))
   list.innerHTML=exhibitRows(rows)||'<p>没有符合条件的图表。试试其他关键词，或清除筛选。</p>'
   list.scrollTop=0
   $('.mm-status span').textContent=rows.length+' 项'
   $('[data-clear]').disabled=!input.value&&!kind
  }
  buttons.forEach(b=>b.onclick=()=>{kind=b.dataset.filter;fill()})
  input.oninput=fill
  $('[data-clear]').onclick=()=>{input.value=kind='';fill();input.focus({preventScroll:true})}
  fill()
 }

 function render(){
  return `<div class="prose study-text mm-lesson">
   ${frontier()}
   <section id="quality"><h2>省了资源，质量守住了吗？</h2>${mmQuality.render()}</section>
   ${memoryPanel()}
   ${pairPanel()}
   <section id="attention"><h2>协调器能省下多少注意力？</h2>${mmAttention.render()}</section>
   ${reusePanel()}
   ${transfer()}
   ${decision()}
   ${pressPanel()}
   ${exhibits()}
  </div>`
 }
 // Like the study reader, retain the live exercise in this tab. The viewer
 // and the resize observer only belong to the current interactive route.
 let active
 function mount(){
  const slot=$('.mm-lesson')
  if(!active){
   active={lesson:slot,reader:viewer(),plot:mountFrontier()}
   mmQuality.mount();mountMemory();mountPairs();mmAttention.mount();mountReuse();mountTransfer();mountDecision();mountPress();mountIndex()
  }else{
   slot.replaceWith(active.lesson)
   active.reader.resume()
   active.plot.resume()
   $$('.mm-connections').forEach((node,i)=>node.open=active.connections[i])
   $('.mm-list').scrollTop=active.list
  }
  return ()=>{
   active.connections=$$('.mm-connections').map(node=>node.open)
   active.list=$('.mm-list').scrollTop
   active.plot.leave();active.reader.leave()
  }
 }
 function search(){
  return [mmExhibits.map(x=>x.note).join(' '),systems.map(s=>s.name).join(' '),'PTC 程序化调用 协调器 Bunny 质量底线 非劣效 复用率 置信区间'].join(' ')
 }
 return {menu,lead,render,mount,search}

})()
