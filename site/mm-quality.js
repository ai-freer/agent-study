// Reported figures from the Chinese MiniMax Code report, pp. 10, 13–15, 38, 45–46.
// Each row has its own control. Missing margins must never inherit a default.
const mmQuality = (() => {
  const studies = [
    {
      name:'工具搜索 · 主套件', sample:'40 项可判分任务，200 组配对', basis:'全量内联 → 延迟加载',
      q:[88.5,93.0], change:4.5, ci:[-0.5,10.5], floor:-5,
      saving:43.8, costCI:[-64.3,-25.8], tokens:['1,016k','545k'], calls:[13.3,16.8],
      note:'40 项中 36 项用齐 162 个工具，另有 4 项用中等工具池。搜索少读了工具说明，却把首次有效调用从平均第 2.9 次请求推迟到第 3.9 次，每会话调用错误也从 0.13 次增至 0.26 次。'
    },
    {
      name:'工具搜索 · 阈值套件', sample:'16 项任务，555 组配对', basis:'全量内联 → 27.5k 预算',
      q:[84.7,87.4], change:2.7, ci:[-1.1,7.9], floor:-3,
      saving:39.2, costCI:[-57.7,-23.0], tokens:['1,165k','636k'], calls:[16.5,15.1],
      note:'工具说明占 25k 至 44k tokens。首次有效调用从第 2.0 次请求推迟到第 2.8 次，整场请求数降幅未达统计显著。'
    },
    {
      name:'PTC · 内部编码', sample:'150 项任务 × 3 轮', basis:'PTC 关闭 → 开启',
      q:[49.1,51.1], change:2.0, ci:[-0.2,4.7], floor:null,
      saving:23, tokens:['8.08M','6.24M'], calls:[73.4,52.8],
      note:'得分均值高了 2 分，区间仍包含轻微下降的可能。两组各 450 轮，均有完整资源记录。'
    },
    {
      name:'PTC · GDPval', sample:'63 项任务 × 3 轮', basis:'PTC 关闭 → 开启',
      q:[81.9,80.2], change:-1.7, ci:[-4.6,0.7], floor:null,
      saving:44, tokens:['14.92M','8.36M'], calls:[93.9,59.7],
      note:'超时或提前结束造成的零分从 2 次增至 4 次。事后删掉受影响的配对，分差会缩至 −0.7 分，但验收仍须计入失败。资源均值分别来自 189 和 188 轮已完成运行。'
    }
  ]
  const fmt = v => (v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1)
  const ci = ([lo,hi],unit='') => '['+fmt(lo)+unit+', '+fmt(hi)+unit+']'
  // The outer ticks have a quarter-interval margin on both sides.
  const percent = v => (v+7.5)/21*100
  const pos = v => percent(v)+'%'
  function headline(d){
    return d.floor===null?'原始 Token':'加权成本'
  }
  function forestRow(d,i){
    const [lo,hi]=d.ci
    const threshold=d.floor===null?'未预设界线':'预设界线 '+fmt(d.floor)
    return `<button type="button" data-mmq-row="${i}" aria-pressed="${i===0}" aria-label="${d.name}，${d.floor===null?'均分差':'通过率差'} ${fmt(d.change)}，95% 置信区间 ${ci(d.ci)}，${threshold}，${headline(d)}减少 ${d.saving}%">
       <span class="mmq-name">${d.name}</span>
       <span class="mmq-plot" aria-hidden="true">
         ${d.floor===null?'':`<i class="mmq-limit" style="left:${pos(d.floor)}"></i>`}
         <i class="mmq-ci" style="left:${pos(lo)};right:${100-percent(hi)}%"></i>
         <i class="mmq-point" style="left:${pos(d.change)}"></i>
       </span>
       <span class="mmq-number">${fmt(d.change)}</span>
       <span class="mmq-saving">${headline(d)} <b>−${d.saving}%</b></span>
    </button>`
  }
  function explain(d){
    const [lo]=d.ci
    const search=d.floor!==null
    const outcome=search
      ?`区间下界 ${fmt(lo)} 高于预设界线 ${fmt(d.floor)}，加权成本也降了。通过率守住了约定的底线，但区间跨过 0，还不能说通过率一定提高。`
      :`区间下界为 ${fmt(lo)}，不能确认质量提高。实验前没有约定可接受的损失，不能事后借用工具搜索的界线来证明非劣效。`
    const unit=search?'%':''
    return `<div class="mmq-summary">
      <strong>${search?'通过预设非劣效检验':'质量未决，保留为权衡'}</strong>
      <span>${d.name}　${d.sample}</span>
    </div>
    <p>${outcome}</p>
    <div class="mmq-details">
      <div><small>${search?'通过率':'平均得分 · 满分 100'}</small><b>${d.q[0].toFixed(1)}${unit} → ${d.q[1].toFixed(1)}${unit}</b></div>
      <div><small>${search?'通过率差 · 百分点':'均分差 · 分'}，95% CI</small><b>${ci(d.ci)}</b></div>
      <div><small>${search?'每会话输入 Token':'每次运行原始 Token'}</small><b>${d.tokens.join(' → ')}</b></div>
      <div><small>${search?'每会话':'每次运行'}平均请求数</small><b>${d.calls.join(' → ')}</b></div>
    </div>
    <div class="mmq-foot">${d.basis}${search?'。加权成本变化的 95% CI 为 '+ci(d.costCI,'%'): '。得分计入所有计划运行，失败记零'}。</div>
    <p class="mmq-trade">${d.note}</p>
      <div class="mmq-sources">${search?mmCite('表 3、图 10',13):mmCite('表 4',14)} ${mmCite('表 2',10)} ${mmCite('§8.2',38)} ${mmCite('附录 B.2',45)}</div>`
  }
  // Table 7 and Appendix B.5. The fourth series is a deliberate mismatch
  // from Table 20, which uses a different browser model and recording rule.
  const jobs={
    desk:{title:'OSWorld 2.1 · 桌面',task:'108 题，每题 2 轮',treat:'原始接口 → 优化接口',
      n:216,done:[191,204],sample:175,w:[56,54],q:[62.8,69.2],use:[64.56,31.45],other:189,
      from:'表 20 另取有完整逐请求记录的 189 轮，和这里的配对条件不同。'},
    web:{title:'WebArena · 网页',task:'困难子集 210 题，每题 1 轮',treat:'关浏览器程序 → 开浏览器程序',
      n:210,done:[210,210],sample:210,w:[170,174],q:[81.0,82.9],use:[1.974,1.192],other:202,
      from:'表 20 有 202 项用量完整，浏览器实验还换成了 M3.1-Flash。'}
  }
  const steps=['全部计划运行','各自完成的运行','两边用量都齐的配对','表 20 的完整记录']
  const divs=['各自完成的运行','满分或通过的次数','计划轮次 × 平均得分率']
  const options=labels=>labels.map((label,i)=>`<option value="${i}">${label}</option>`).join('')
  const axis=(j,name,left,right)=>`<div class="mmq-layer">
    <span>${name}</span>${[left,right].map(n=>`<div><i aria-hidden="true" style="width:${n*100/j.n}%"></i><b>${n}</b></div>`).join('')}
  </div>`
  function coverage(j){
   return `<div class="mmq-caption">M4 · ${j.task}<br>${j.treat}</div>
    <div class="mmq-layer"><span>次数</span><span>原做法</span><span>改后</span></div>
    ${axis(j,'计划',j.n,j.n)}${axis(j,'完成',...j.done)}${axis(j,'配对',j.sample,j.sample)}${axis(j,'其中满分',...j.w)}
    <small>每列满宽为 ${j.n} 轮。配对要求两边都有完整用量。最后一行只在配对内数，网页通过一题就计一次。</small>
    <p>计划运行的均分（百分制）从 <b>${j.q[0].toFixed(1)}</b> 到 <b>${j.q[1].toFixed(1)}</b>，失败计零。单次运行原始 Token 均值为 <b>${j.use[0]}M → ${j.use[1]}M</b>。${j.from}</p>`
  }
  function worksheet(){
   return `<h3>每次满分要花多少 Token？</h3>
    <p>第 20 页表 7 里，桌面操作的均分上升，满分次数却少了两次。两列各自数了哪些运行？先照第 45 页式 18，试着复原表中最后一列。</p>
    <figure class="mm-board mmq-sheet">
     <div class="mm-trial-controls"><label>核对哪行 <select data-sheet>${Object.entries(jobs).map(([id,j])=>`<option value="${id}">${j.title}</option>`).join('')}</select></label></div>
     <div class="mmq-coverage" aria-live="polite">${coverage(jobs.desk)}</div>
     <div class="mmq-formula mm-trial-controls">
      <b>单次运行用量均值</b>
      <label>× <select data-times aria-label="乘以哪批记录的数量">${options(steps)}</select></label>
      <label>÷ <select data-over aria-label="除以哪一组数量">${options(divs)}</select></label>
     </div>
     <div class="mm-trial-controls"><button type="button" class="mm-action" data-total>按这条算式核表</button>
      <button type="button" data-total-reset>重算</button></div>
     <div class="mmq-outcome"></div>
     <details hidden class="mm-attempts"><summary>翻看算式</summary><ol reversed></ol></details>
     <figcaption>数字取自表 7 和附录 B.5。这里用印刷均值估算，M 指百万 Token。换题集时沿用上次选的算式。</figcaption>
    </figure>
    <div class="mmq-sources">查原表 ${mmCite('表 7、图 17、表 20')} ${mmCite('附录 B.2',45)}</div>
    <details class="mmq-example"><summary>再换一批没参与开发的题，降耗和通过数还一起走吗？</summary>
     <p>表 20 将 210 道网页题分成两部分。与开发模板重叠的 92 题，通过数从 74 到 76。留出的 118 题，通过数从 96 到 90，变化为 −5.1 个百分点，95% 区间为 [−11.0, +0.8]。留出组原始 Token 比值为 0.35，资源统计只覆盖用量完整的记录。</p>
     <p>这里换用了 M3.1-Flash，不能把这六道的减少算到表 7 的 M4 上。桌面行也要看覆盖范围。留出 77 题、144 轮里，Token 比值 0.56，均分差 +2.5 分，区间 [−1.5, +7.0]。要复查自己的流程，先把用来调试的题分出来，再统计新题的失败、部分得分与满分。</p>
     ${mmCite('图 25、表 20')}
    </details>`
  }
  function mountWorksheet(){
   const root=document.querySelector('.mmq-sheet'),at=sel=>root.querySelector(sel)
   const sheet=at('[data-sheet]'),times=at('[data-times]'),over=at('[data-over]')
   const outcome=at('.mmq-outcome'),book=at('.mm-attempts')
   function update(){
    at('.mmq-coverage').innerHTML=coverage(jobs[sheet.value])
    outcome.replaceChildren()
   }
   sheet.onchange=update
   times.onchange=over.onchange=()=>outcome.replaceChildren()
   at('[data-total]').onclick=()=>{
    const j=jobs[sheet.value],m=+times.value,d=+over.value
    const runs=[[j.n,j.n],j.done,[j.sample,j.sample],[j.other,j.other]][m]
    const div=[j.done,j.w,j.q.map(v=>Number((v*j.n/100).toFixed(3)))][d]
    const num=runs.every(n=>n===j.sample),den=d===1
    const title=num?(den?'算回了表 7 的最后一列。':'乘数可留，再查“成功”。'):(den?'除数可留，再查用量覆盖范围。':'用量总数和成功次数都要重查。')
    const math=j.use.map((use,i)=>`${use} × ${runs[i]} ÷ ${div[i]} ≈ ${(use*runs[i]/div[i]).toFixed(2)}M`)
    const why=[
     !num?(m===3?j.from:m===1?'两边各自完成的次数不同，不能把一边缺用量的运行也算成成对记录。':'整张计划还包括失败和缺记录的运行。用量均值能代表这批吗？'):'',
     !den?(d===0?'完成了一轮也可能只得部分分数，甚至没有通过。':sheet.value==='desk'?'把计划数乘均分，会把部分分也折进来，且包含配对外的运行。':'通过率只显示到一位小数。用它倒推会有零头，核验次数要看原始整数。'):'',
     num&&den?(sheet.value==='desk'?'两边用量都齐的 175 对覆盖 93 题。部分得分能抬高全部 216 轮的均分。配对内满分从 56 次变为 54 次，用量总数降得更多，每次满分仍省约 49%。不能据此断言全部 216 轮也少了两次满分。':'这次 210 题全部完成、全部配对，所以用计划数或完成数来乘也能复算。保持算式，换到桌面那行再试。'):''
    ].join('')
    const trial=`${j.title} · 乘${steps[m]}，除以${divs[d]}`
    const note=`原做法　${math[0]}<br>改后　${math[1]}<br>${why}`
    outcome.innerHTML=`<strong tabindex="-1" aria-describedby="mmq-sum">${title}</strong><p id="mmq-sum">${note}</p>`
    book.hidden=false
    book.querySelector('ol').insertAdjacentHTML('afterbegin',`<li><b>${trial}</b><br>${title}<br>${note}</li>`)
    mmFocus(outcome.firstElementChild)
   }
   at('[data-total-reset]').onclick=()=>{
    sheet.value='desk';times.value=over.value='0'
    book.hidden=true;book.open=false;book.querySelector('ol').replaceChildren()
    update();mmFocus(sheet)
   }
  }
  function render(){
    return `<p>工具搜索让模型按需加载工具说明。程序化工具调用（PTC）把多步操作合成一段程序。两者都能省资源，但研究者需要在实验前就定好，质量最多能退让多少。</p>
    <p>例如容许通过率下降 5 个百分点。按第 10 页表 2，区间下界必须严格高于 −5，碰线还不够。下界在 −5 和 0 之间时，目标资源还得比原先少用。试着找出哪些实验提前约定了这条线。</p>
    <figure class="mmq" style="--mmq-zero:${pos(0)}" aria-label="四组 M4 实验的质量差值与资源变化">
      <figcaption>同一 M4 检查点，选一行核对判定依据</figcaption>
      <div class="mmq-key"><span><i></i>质量差与 95% 置信区间</span><span><i></i>预设非劣效界线</span></div>
      <div class="mmq-axis" aria-hidden="true">
        <span>实验组减对照组</span>
        <div>${[-6,0,6,12].map(x=>`<span style="left:${pos(x)}">${x===0?'0':x<0?'−6':'+'+x}</span>`).join('')}</div>
        <span>点差</span><span>资源变化</span>
      </div>
      <div class="mmq-rows" role="group" aria-label="质量变化与资源降幅">${studies.map(forestRow).join('')}</div>
      <small>前两行看通过率差（百分点），后两行看均分差（分）。0 表示持平。加权成本与原始 Token 的降幅不能直接排名。</small>
      <div class="mmq-reading" aria-live="polite" aria-atomic="true">${explain(studies[0])}</div>
    </figure>
    <details class="mmq-example">
     <summary>请求少了一半，Agent 却多跑了 1.9 分钟</summary>
     <p>图 11 选了两个任务，每个模式各跑三次。下面列出关闭和开启 PTC 前后的中位数。</p>
     <div class="mmq-example-grid">
       <div><small>Zulip Mobile · 增加删除话题操作</small><b>134 → 64 次请求</b><span>11.34M → 7.18M tokens</span><strong>17.6 → 19.5 分钟</strong></div>
       <div><small>GDPval · 编写变更控制规程</small><b>96 → 44 次请求</b><span>10.75M → 4.93M tokens</span><strong>21.0 → 13.9 分钟</strong></div>
     </div>
     <p>两项任务都少发了请求，Agent 耗时却一升一降。图中没有分解各步骤耗时，无法据此定位变慢的原因。要验证是否更快，还得直接量端到端耗时。</p>
     ${mmCite('图 11',15)}
    </details>${worksheet()}`
  }
  function mount(){
    const root=document.querySelector('.mmq')
    if(!root)return
    mountWorksheet()
    const buttons=root.querySelectorAll('[data-mmq-row]')
    buttons.forEach((b,i)=>{b.onclick=()=>{
      buttons.forEach((btn,j)=>btn.setAttribute('aria-pressed',i===j))
      root.querySelector('.mmq-reading').innerHTML=explain(studies[i])
    }})
  }
  return {render,mount}
})()
