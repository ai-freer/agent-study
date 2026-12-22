// MiniMax Code 技术报告中文版，§4.2–4.3 和附录 F.1。
const mmAttention = (() => {
  // 表 9：示例 A 分钟、通过数、GDPval 均分、首次阅读 tokens、全部求解 Token（M）。
  const groups = {
    3: [
      [206.73,12,.7127,58168,42.31], [170.71,14,.8409,46688,46.55],
      [127.79,15,.8200,35927,33.61], [190.33,14,.8571,52748,52.55],
      [60.01,13,.8280,18003,93.23], [152.75,13,.7804,45825,58.75],
      [114.15,14,.8380,34246,63.64], [262.60,15,.7886,78781,39.49]
    ],
    5: [
      [176.12,11,.8195,48825,52.32], [246.68,14,.8408,68954,67.58],
      [305.67,15,.8191,88191,33.26], [204.43,15,.8321,58404,49.27],
      [78.04,13,.8138,22333,153.12], [136.34,13,.8124,40902,70.66],
      [104.06,13,.8028,31219,53.95], [111.38,13,.8110,33413,33.17]
    ]
  }
  const names = [
    '独立会话 · Flash Medium','独立会话 · Flash High',
    '独立会话 · M4 Medium','独立会话 · M4 High',
    'Flash 协调与执行','M4 协调与执行',
    'Flash 协调，M4 High 执行','M4 共享会话批处理'
  ]
  // 表 26 给出的是 45 种参数下的极值。没有逐点测量值，图上只绘制范围与示例 A。
  const pairs = [
    {from:2,to:5,label:'全 Flash 协调',3:[.352,.131,.386],5:[.316,.137,.363]},
    {from:4,to:6,label:'全 M4 协调',3:[.803,.328,.869],5:[.667,.350,.700]},
    {from:4,to:7,label:'混合协调',3:[.600,.245,.649],5:[.509,.267,.535]},
    {from:6,to:7,label:'全 M4 换混合',3:[.747,.747,.747],5:[.763,.763,.763]},
    {from:3,to:8,label:'共享批处理',3:[2.055,.958,2.191],5:[.364,.228,.378]}
  ]
  const factor = n => n.toFixed(3)
  const place = n => 100*n/2.25+'%'
  const tokens = n => n.toLocaleString('en-US')

  function choice(pair,k,index,selected){
    const [value,lo,hi]=pair[k]
    const range=factor(lo)+'–'+factor(hi)
    return `<button type="button" class="mma-pair${hi>=1?' mma-cross':''}" data-mma-pair="${index}" aria-pressed="${index===selected}"
      aria-label="${pair.label}，G${pair.from} 对比 G${pair.to}，示例 A 比值 ${factor(value)}，范围 ${range}">
      <span>${pair.label}<small>G${pair.from} → G${pair.to}</small></span>
      <span class="mma-axis" aria-hidden="true">
        <i class="mma-range" style="left:${place(lo)};width:${place(hi-lo)}"></i>
        <i class="mma-point" style="left:${place(value)}"></i>
      </span>
      <span class="mma-ratio">${factor(value)}×<small>${range}</small></span>
    </button>`
  }

  function verdict(k,index){
    const pair=pairs[index]
    const a=groups[k][pair.from-1], b=groups[k][pair.to-1]
    const difference=(v,digits)=> (v<0?'−':v>0?'+':'')+Math.abs(v).toFixed(digits)
    const d=b[1]-a[1], q=b[2]-a[2], inversions=pair[k][2]>=1
    const takeaway=inversions
      ? '共享会话把长回复拼到一起，首次阅读量从 '+tokens(a[3])+' 增到 '+tokens(b[3])+' tokens。示例 A 的负担翻倍，换一组速率却可能低于对照。'
      : '45 种假设下，候选组的折算时间都更短。'+
        (d<0?'但少通过 '+(-d)+' 题':d>0?'多通过 '+d+' 题':'通过数相同')+
        '，GDPval 均分'+(q<0?'下降':'上升')+' '+Math.abs(q).toFixed(4)+'。'
    return `<div class="mma-versus"><span>G${pair.from}　${names[pair.from-1]}</span><span>→　G${pair.to}　${names[pair.to-1]}</span></div>
    <table class="mma-table">
      <thead><tr><th scope="col">同一套任务</th><th scope="col">G${pair.from}</th><th scope="col">G${pair.to}</th><th scope="col">变化</th></tr></thead>
      <tbody>
        <tr><th scope="row">折算分钟</th><td>${a[0].toFixed(2)}</td><td>${b[0].toFixed(2)}</td><td>${difference(b[0]-a[0],2)}</td></tr>
        <tr><th scope="row">验收通过</th><td>${a[1]}/16</td><td>${b[1]}/16</td><td>${difference(d,0)}</td></tr>
        <tr><th scope="row">GDPval 均分</th><td>${a[2].toFixed(4)}</td><td>${b[2].toFixed(4)}</td><td>${difference(q,4)}</td></tr>
        <tr><th scope="row">求解量 M</th><td>${a[4].toFixed(2)}</td><td>${b[4].toFixed(2)}</td><td>${difference(b[4]-a[4],2)}</td></tr>
      </tbody>
    </table>
    <p class="mma-finding">${takeaway} 这套任务共用的原始 Token ${b[4]>a[4]?'增加到':'降到'}对照的 ${(b[4]/a[4]).toFixed(3)} 倍。</p>`
  }

  // Keep the extra review outside the paper's sensitivity interval. A is
  // measured over all 24 tasks, W over the 16 binary tasks, for both arms.
  function review(k,index,extra){
    const p=pairs[index],a=groups[k][p.from-1],b=groups[k][p.to-1]
    const base=Math.round(a[0]*100),test=Math.round(b[0]*100)+100*extra
    const ahead=base*b[1]-test*a[1]
    const compare=d=>d>0?'更少':d===0?'相同':'更多'
    const limit=(base*b[1]-Math.round(b[0]*100)*a[1])/(100*a[1])
    const max=limit>0?'若要摊到每次通过后仍严格省时，最多可加查 '+(Math.ceil(limit)-1)+' 个整分钟。':
      '即使不加查，按每次通过比较也没有省下时间。'
    return `<b>K = ${k}，G${p.from} → G${p.to}</b>
      <div><span>整批分钟</span><strong>${a[0].toFixed(2)} → ${(test/100).toFixed(2)}</strong><b>${compare(base-test)}</b></div>
      <div><span>分钟 / 通过</span><strong>${(base/(100*a[1])).toFixed(2)} → ${(test/(100*b[1])).toFixed(2)}</strong><b>${compare(ahead)}</b></div>
      <p>G${p.from} 用 ${a[0].toFixed(2)} ÷ ${a[1]}。G${p.to} 用 (${b[0].toFixed(2)} + ${extra}) ÷ ${b[1]}。${max}</p>`
  }

  function render(){
    return `<p>用户在几个任务间来回切换，还是只看协调器 Bunny 汇总的消息？报告把阅读、输入和切回会话的负担折算成分钟。<strong>数据来自模拟用户日志，未经真人计时。</strong> 等待系统响应的时间也不计入。</p>
    <figure class="mma-board">
      <div class="mma-choose"><b>任务并发上限</b><div role="group" aria-label="任务并发上限">
        <button type="button" data-mma-k="3" aria-pressed="false">K = 3</button>
        <button type="button" data-mma-k="5" aria-pressed="true">K = 5</button>
      </div></div>
      <figcaption>候选组折算分钟 ÷ 对照组折算分钟。低于 1×，候选组更省注意力。</figcaption>
      <div class="mma-scale" aria-hidden="true"><span>对照 → 候选</span><span class="mma-axis"><i>0</i><i>1×</i><i>2×</i></span><span>示例 A / 范围</span></div>
      <div class="mma-choices" role="group" aria-label="选择一组对比查看质量">${pairs.map((p,i)=>choice(p,5,i,2)).join('')}</div>
      <div class="mma-key">圆点代表示例 A。横线覆盖 45 种参数假设的最小至最大值，<strong>不代表置信区间</strong>。点选一行，核对交付质量。</div>
      <small>分钟和求解量累计全部 24 项。M 是百万原始 Token。验收只数 16 道二元题，另 8 道 GDPval 看均分。</small>
      <div class="mma-details" aria-live="polite" aria-atomic="true">${verdict(5,2)}</div>
      <button class="mma-flip" type="button">看反例 · 3 项并发时，批处理为何更费力？</button>
      <div class="mma-extra">
       <b>少看了消息，还经得起几分钟补查？</b>
       <p>拿示例 A 试算。候选组另花时间核对摘要漏掉的细节，只查不改，成绩不变。把整批分钟摊到每次二元验收通过上，结论会变吗？</p>
       <label for="mma-add">整批额外复查 <output for="mma-add">0 分钟</output></label>
       <input type="range" id="mma-add" min="0" max="180" step="1" value="0" aria-valuetext="0 分钟">
       <div class="mm-trial-controls"><button type="button" data-mm-extra="0">不加查</button><button type="button" data-mm-extra="74">加到 74 分钟</button></div>
       <div class="mma-calculation" aria-live="polite">${review(5,2,0)}</div>
       <small>按表 9 印刷值算，先比较再显示两位小数。复查时间由你设定，不改上图 45 组折算值。</small>
       <button type="button" class="mm-reset" data-mma-reset>重看示例 A</button>
      </div>
    </figure>
    <p>这组实验中的 Flash 专指 M3.1-Flash。每个条件只跑一轮，无法据此断言质量持平。上节表 10 的 111 题另有计价和评分方法。不能把那里的价格比乘进这里的分钟数。</p>
    <p>为什么汇总能减少回看？第 22 页说，Bunny 在轮次边界合并进展。超过 4,000 Token 的回复只先送首尾各 800 Token 和完整记录的位置。若关键限制写在中间，就要回查。<a href="#source/Anth-22/s2">Anthropic 的客服试验</a>还试过把助手并回主循环，等候变短，一项原先能通过的流程却出了错。我会在真实交接时另计追问、返工和漏审。</p>
    <details class="mma-method"><summary>分钟怎么折算？为什么有 45 种假设？</summary>
      <p>示例 A 假设看完全部可见内容，每分钟读 300 tokens、输入 30 tokens，每次返回会话花 5 秒恢复状态。阅读量含每任务最多 4 份去重文件，输入量只算首次派发后的追问。Bunny 和批处理组各自使用一个前台会话，按协议计零次切回。</p>
      <p>阅读速度取 200、300、500，输入速度取 20、30、60，切回耗时取 0、5、15、30、60 秒。三者组合得到 3 × 3 × 5 = 45 种折算方式，沿用同一批日志。</p>
      <p>MiniMax Code 0.8.0 共 8 组、2 档并发、每条件 24 项，合计 384 次任务运行。图中按报告列出的 5 对方案比较，两档并发分别呈现。G1 没有列入预设配对。</p>
    </details>
    <div class="mma-sources">原文依据 ${mmCite('表 8、图 19、图 20、表 9、表 26、表 28')} ${mmCite('局限性',38)}</div>`
  }

  function mount(){
    const board=document.querySelector('.mma-board')
    if(!board)return
    let k=5, selected=2
    const rows=board.querySelector('.mma-choices')
    const flip=board.querySelector('.mma-flip')
    const extra=board.querySelector('#mma-add')
    function update(){
      const label=extra.value+' 分钟'
      extra.setAttribute('aria-valuetext',label)
      board.querySelector('output').value=label
      board.querySelector('.mma-calculation').innerHTML=review(k,selected,+extra.value)
    }
    extra.oninput=update
    board.onclick=e=>{
      const button=e.target.closest('button')
      if(!button)return
      const previous=k
      if(button.hasAttribute('data-mm-extra')){
        extra.value=button.dataset.mmExtra;update();return
      }
      const resetting=button.hasAttribute('data-mma-reset')
      if(resetting){
        k=5;selected=2;extra.value=0
      }else if(button===flip){
        k=selected===4&&k===3?5:3
        selected=4
      }else if(button.hasAttribute('data-mma-k'))k=Number(button.dataset.mmaK)
      else if(button.hasAttribute('data-mma-pair'))selected=Number(button.dataset.mmaPair)
      else return
      board.querySelectorAll('[data-mma-k]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.mmaK)===k))
      if(previous!==k)rows.innerHTML=pairs.map((p,i)=>choice(p,k,i,selected)).join('')
      else rows.querySelectorAll('[data-mma-pair]').forEach((b,i)=>b.setAttribute('aria-pressed',i===selected))
      board.querySelector('.mma-details').innerHTML=verdict(k,selected)
      flip.textContent=selected===4&&k===3?'对照 5 项并发下的共享批处理':'看反例 · 3 项并发时，批处理为何更费力？'
      update()
      if(resetting)mmFocus(board.querySelector('[data-mma-k="5"]'))
    }
  }
  return {render,mount}
})()
