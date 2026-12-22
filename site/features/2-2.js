;(()=>{
  'use strict'
  const menu=[
    ['experiment','查件的七秒'],['parcel-sum','同样长的最后一次'],
    ['parcel-cut','能接到第几次'],['parcel-study','早压缩省了多少'],
    ['parcel-log','发版后慢在哪里'],['parcel-dome','天文馆的五张图注']
  ]
  const chapter=(id,text)=>`<a href="#learn/2/2/sec-2-${id}">${text}</a>`
  const src=(id,anchor,text)=>`<a href="#source/${id}/${anchor}">${text}</a>`
  const btn=(action,label,cls='')=>`<button type="button" class="${cls}" data-pc="${action}">${label}</button>`
  const reset=(key,label)=>`<div class="ft-actions pc-back">
    <button type="button" class="ft-text" data-pc="${key}-undo" aria-disabled="true">撤回一步</button>
    ${btn(key+'-reset',label,'ft-reset')}</div>`
  const select=(key,label,items,value)=>`<label class="pc-field"><span>${label}</span><select name="pc-${key}">
    ${Object.entries(items).map(([k,v])=>`<option value="${k}"${String(value)===k?' selected':''}>${v}</option>`).join('')}</select></label>`
  const out=(key,content='')=>`<div data-pc-out="${key}">${content}</div>`
  const status=(key,content='')=>`<div class="pc-say" role="status" aria-atomic="true" data-pc-out="${key}">${content}</div>`
  const sec=x=>(x/10).toFixed(1)
  const add=(list,key)=>list.reduce((sum,x)=>sum+x[key],0)
  const sign=(x,unit)=>x===0?'不变':(x>0?'多 ':'少 ')+Math.abs(x)+' '+unit
  const book=rows=>`<dl class="pc-book">${rows.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`

  // All simulator lengths are thousands of tokens, and time is in tenths of a second.
  // A tool can fill a private buffer before its result is appended to a prompt.
  const dispatch={late:'等模型要读时再查',early:'第 1 次结束就查'}
  const loads=Object.fromEntries(Array.from({length:9},(_,i)=>[i+2,'第 '+(i+2)+' 次']))
  const packets={all:'整份明细 · 8 千',last:'只抄末行 · 1 千',pair:'两行带出处 · 1 千'}
  const waits={60:'排 6 秒',0:'不用排',78:'排 7.8 秒',88:'排 8.8 秒',90:'排 9 秒'}
  const freshRun=()=>({launch:'late',load:'2',packet:'all',queue:'60',saved:null})
  function schedule(s){
    const load=+s.load,size=s.packet==='all'?8:1
    const queue=+s.queue,tool=queue+10
    const rows=[]
    let cursor=0,asked=0,need=0,idle=0
    for(let i=1;i<=10;i++){
      if(i===load){
        need=cursor
        if(s.launch==='late')asked=cursor
        idle=Math.max(0,asked+tool-need)
        cursor+=idle
      }
      const len=3+i+(i>=load?size:0),cached=rows.at(-1)?.len||0
      const fresh=len-cached,span=10+fresh
      rows.push({i,len,cached,fresh,span,start:cursor,end:cursor+span})
      cursor+=span
      if(i===1&&s.launch==='early')asked=cursor
    }
    const cached=add(rows,'cached'),fresh=add(rows,'fresh'),total=cached+fresh
    const cost=fresh*10+cached+10*rows.length+20+10,time=cursor+6
    return {load,size,queue,tool,rows,asked,need,idle,ready:asked+tool,overlap:tool-idle,
      cached,fresh,total,cost,time,verified:s.packet!=='last',model:cursor-idle,last:rows.at(-1).len}
  }
  const runTag=s=>`${dispatch[s.launch]}，第 ${s.load} 次读，${packets[s.packet]}，${waits[s.queue]}`
  function auditRun(r){
    const failures=[]
    if(r.time>130)failures.push('晚了 '+sec(r.time-130)+' 秒')
    if(r.cost>420)failures.push('超出 '+(r.cost-420)+' 点')
    if(!r.verified)failures.push('第 88 行没写包裹号，缺第 87 行，无法确认撤销的是这一件')
    return failures.length?'未通过。'+failures.join('。')+'。':'按时通过。两行对得上，本次签收已撤销。'
  }
  const pct=x=>(x/230*100).toFixed(4)+'%'
  const segment=(start,span,cls)=>span>0?`<i class="pc-${cls}" style="left:${pct(start)};width:${pct(span)}"></i>`:''
  function lanes(r){
    const track=r.rows.map(x=>segment(x.start,x.span,'model')).join('')+segment(r.need,r.idle,'idle')+segment(r.time-6,6,'verify')
    const tool=segment(r.asked,r.queue,'queue')+segment(r.asked+r.queue,10,'fetch')
    return `<div class="pc-chart" aria-hidden="true">
      <div class="pc-axis"><b>0 秒</b><b>13 秒交稿</b><b>23 秒</b></div>
      <div class="pc-lane"><b>推理</b><div>${track}</div></div>
      <div class="pc-lane"><b>查件</b><div>${tool}</div></div>
      <div class="pc-deadline"></div>
    </div>
    <div class="pc-key">
      <span><i class="pc-model"></i>推理 ${sec(r.model)} 秒</span><span><i class="pc-idle"></i>空等 ${sec(r.idle)} 秒</span>
      <span><i class="pc-verify"></i>终验 0.6 秒</span>
      <span><i class="pc-queue"></i>排队 ${sec(r.queue)} 秒</span><span><i class="pc-fetch"></i>读档 1.0 秒</span>
    </div>
    <p class="pc-line">第 ${r.load} 次原定 ${sec(r.need)} 秒开始。查件从 ${sec(r.asked)} 秒到 ${sec(r.ready)} 秒，${r.overlap?`其中 ${sec(r.overlap)} 秒和推理同时进行`:'全程都在等这份回件'}。${r.load===2?'第二次就要读时，两种查法都在第一步结束后出发。':r.ready<r.need?'提前到的明细先放在工单旁。':''}</p>`
  }
  function summary(r){
    return `<div class="pc-receipt">
      <strong>${sec(r.time)} 秒</strong><strong>${r.cost} 点</strong>
      <span>${r.verified?'两行齐全':'只有末行'}</span></div><p class="pc-outcome">${auditRun(r)}</p>`
  }
  function against(s,r){
    const p=s.saved
    if(!p)return '<p class="pc-line">把当前排法留在这里，再试着只改一处。</p>'
    const a=schedule(p),dt=r.time-a.time
    return `<div class="pc-comparison"><b>留底 · ${sec(a.time)} 秒，${a.cost} 点</b>
      <p>${runTag(p)}。${auditRun(a)}</p>
      <p>这次${dt===0?'用时不变':(dt>0?'慢 ':'快 ')+sec(Math.abs(dt))+' 秒'}，花费${sign(r.cost-a.cost,'点')}，累计输入${sign(r.total-a.total,'千 Token')}。${r.verified===a.verified?'证据完整性相同。':r.verified?'补齐了第 87 行。':'少了第 87 行。'}</p></div>`
  }
  function runView(){
    const s=freshRun(),r=schedule(s)
    return `<div class="pc-lab pc-desk" data-pc-lab="run">
      <div class="pc-picks">
        ${select('load','哪次推理开始读明细',loads,s.load)}
        ${select('launch','什么时候向仓库查',dispatch,s.launch)}
        ${select('packet','带给模型多少 Token',packets,s.packet)}
        ${select('queue','仓库排队，另读 1 秒',waits,s.queue)}
      </div>
      ${status('summary',summary(r))}
      ${out('lanes',lanes(r))}
      <div class="ft-actions">${btn('run-save','留下这次排法','ft-primary')}${btn('run-restore','换回留底','ft-text')}</div>
      ${out('against',against(s,r))}
      ${reset('run','重开查件')}
      ${status('run-note')}
    </div>`
  }
  function stair(r){
    return `<div class="pc-bars">
      <div class="pc-bar"><b>次序</b><span>每次输入 · 单位千 Token</span><b>合计</b></div>
      ${r.rows.map(row=>`<div class="pc-bar" data-pc-row="${row.i}">
        <span>${row.i}</span><div class="pc-total" aria-hidden="true">
         <i class="pc-base" style="width:${(row.i+3)/21*100}%"></i>${row.i>=r.load?`<i class="pc-extra" style="width:${r.size/21*100}%"></i>`:''}
        </div><b>${row.len}</b></div>`).join('')}
      <div class="pc-key"><span><i class="pc-base"></i>原有输入 85 千</span><span><i class="pc-extra"></i>明细 ${r.total-85} 千</span></div>
    </div>
    ${book([
      ['读了几遍',`第 ${r.load} 次用起，共 ${11-r.load} 次。85 ＋ ${11-r.load} × ${r.size} ＝ <b>${r.total} 千</b>。末次 ${r.last} 千。`],
      ['怎么收钱',`新算 ${r.fresh} 千 × 10，复用 ${r.cached} 千 × 1，另收输出 100、查件 20、终验 10，共 <b>${r.cost} 点</b>。复用占输入的 ${(100*r.cached/r.total).toFixed(1)}%。`],
      ['怎么计时',`10 次基本用时 10 秒，另加新输入首字等待 ${sec(r.fresh)} 秒、查件空等 ${sec(r.idle)} 秒、终验 0.6 秒，共 <b>${sec(r.time)} 秒</b>。`]
    ])}`
  }
  function planLines(r){
    return r.rows.map(x=>`<li>第 ${x.i} 次 · ${sec(x.start)}–${sec(x.end)} 秒。新算 ${x.fresh} 千，复用 ${x.cached} 千，含输出 ${x.fresh*10+x.cached+10} 点。</li>`).join('')
  }
  function intro(){
    const r=schedule(freshRun())
    return `<section id="experiment">
      <h2>七秒的查件，得让顾客等足七秒吗？</h2>
      <p class="ft-intro">顾客说没收到包裹。售后助手要在 13 秒内写好内部核查单，每单最多花 420 点。仓库查一份明细要 7 秒，你能把它排进去吗？</p>
      <figure class="pc-slip"><figcaption>工单 27　·　仓库封存的第 6 版</figcaption>
        <div><b>87 行</b><span>包裹 27，扫描单 H9，门岗签收。</span></div>
        <div><b>88 行</b><span>撤销 H9，扫描有误。</span></div>
      </figure>
      <p>第一步核准读档。接着核地址、承运商等，直到第十次推理才要对这两行。缺一行就退稿。明细一旦交给模型，后面每次都得带着。你可以先取回，放在工单旁等它来读。</p>
      <p class="ft-note">以下全是本页模拟。每次改动都从头试跑一单，只写内部草稿。固定十次推理，1 千指 1,000 个 Token。</p>
      ${runView()}
      <p>先把读明细移到最后一次，记下省了多少秒。再只改向仓库发起查询的时刻。<strong>查询发出、结果到达、模型开始需要它，是三个时刻。</strong>早取的前提是已经有权限，这份快照此后也一直有效。若核对的是随时会变的库存，还得给交稿前的复查留时间。</p>
      <p>把队列加长，找出即使马上查也会迟到的那一档。再把两行换成只抄末行。跑得一样快，能对顾客说的话一样多吗？</p>
    </section>
    <section id="parcel-sum">
      <h2>最后一次一样长，账上为什么差了钱？</h2>
      <p>这里跟着<a href="#learn/2/2/experiment">上面的排法</a>走。横条表示每次实际给模型看的长度。斜线是额外带的明细，往下数，它出现几次，就算几次输入。</p>
      <figure class="pc-count">${out('stair',stair(r))}</figure>
      <details class="pc-aside"><summary>逐次核对起止时间和收费</summary>
        <p>假设输入限额 21 千，输出另留 1 千。每次恰好输出 500 个 Token，按每千 20 点算。每次原有输入净增 1 千已含上一次输出。明细只查一次，摘录由仓库按行号直接取回，同价同速。复用上一次全部输入，首次不命中，不取整。缓存写入与运行环境包含在单价里，终验没过也收钱。</p>
        <p>每次固定 1 秒，分为排队 0.1、组装 0.1、首字基础等待 0.2、后续输出 0.6。新算的输入每千再加 0.1 秒首字等待。这是便于复算的假设，真实延迟要从日志读。</p>
        <ol class="pc-times" data-pc-out="times">${planLines(r)}</ol>
        <p>上面十项未含仓库查件 20 点与最后一次终验 10 点。两条时间线重叠的部分只计一次用时。</p>
      </details>
      <p>从 4 千起，每次多 1 千，十次就是 4 到 13 的和，合计 85 千。起点 B、每次净增 d、共 n 次，全历史带回时合计 <b>nB ＋ dn(n−1)/2</b>。增加的第一份要多读九次，最后一份只多读一次。若每次都从业务系统取一份固定上限的视图，累计量就有线性上界。</p>
      <p>整份明细从第二次改到第十次才带，两单最后都装了 21 千，新算的也都是 21 千。前者多读八遍，共 64 千，都是折价输入。删掉这部分，复用比例反而下降，钱也少花了。换成仓库直接给两条原记录，连第一次读明细的开销也能降。</p>
      <p class="ft-source">${chapter(1,'工程 §2.1 · 十次推理')}　${src('OAI-01','s2-5','Codex 的循环与复用')}　${src('Anth-03','s2-4','按需取证')}　<a href="#learn/0/2/sec-2-1">全景 · 六十次的例子</a></p>
    </section>`
  }

  // The second exercise always forks at the original sixth request.
  // A changed record invalidates only the suffix from the first altered item.
  const clips={raw:'保留 8 千原件',last:'只留第 88 行 · 1 千',pair:'两行和版本 · 1 千'}
  const histories={log:'原记录 · 4 千',memo:'进展摘要 · 1 千',ledger:'交接单 · 1 千'}
  const rules={old:'沿用旧单',note:'只给模型新通知',enforce:'只停用补发工具',both:'通知并停用工具'}
  const freshCut=()=>({clip:'raw',history:'log',rule:'old',done:null,prior:null})
  const before=schedule(freshRun()).rows.slice(0,6)
  const beforeCost=add(before,'fresh')*10+add(before,'cached')+60+20
  const cutTag=s=>[clips[s.clip],histories[s.history],rules[s.rule]].join(' · ')
  function trial(s){
    const size=s.clip==='raw'?8:1,history=s.history==='log'?4:1
    const keep=size<8?5:history<4?13:17
    const first=5+size+history+1
    const rows=[]
    let billed=0,stop=0
    for(let i=7;i<=10;i++){
      const len=first+i-7,cached=i===7?keep:len-1
      const skipped=!!stop,blocked=!skipped&&len>15
      if(blocked)stop=i
      const paid=skipped||blocked?0:(len-cached)*10+cached+10
      billed+=paid
      rows.push({i,len,cached,blocked,skipped,paid})
    }
    const sees=s.rule==='note'||s.rule==='both',denies=s.rule==='enforce'||s.rule==='both'
    const missing=[]
    if(!sees)missing.push('接手人仍看到第 3 版的补发许可，没收到第 4 版撤回。')
    if(!denies)missing.push('执行端仍会放行旧补发请求。即使草稿说不补发，这次也得停。')
    if(s.clip==='last')missing.push('第 88 行撤销 H9，却不能单独证明它属于包裹 27。需回查第 6 版的第 87 行。')
    if(s.history==='memo')missing.push('摘要没有留下 Q4 和未回件的状态，不能判断该查旧请求还是另起一次。')
    return {size,history,first,keep,rows,stop,sees,denies,missing,billed,total:beforeCost+billed+(stop?0:10)}
  }
  function preview(s){
    const r=trial(s)
    return `<div class="pc-preview"><b>第 7 次拟送 ${r.first} 千 · 输入限额 15 千</b>
      <div class="pc-roll" aria-hidden="true"><i class="pc-base" style="width:27.77778%"></i>
        <i class="pc-extra" style="width:${r.size/18*100}%"></i><i class="pc-past" style="width:${r.history/18*100}%"></i>
        <i class="pc-current" style="width:5.55556%"></i><span></span></div>
      <div class="pc-key"><span><i class="pc-base"></i>开头 5</span><span><i class="pc-extra"></i>明细 ${r.size}</span>
        <span><i class="pc-past"></i>记录 ${r.history}</span><span><i class="pc-current"></i>本次 1</span><span>竖线 · 限额</span></div>
      <p>${({log:'原记录包括「仓库调查 Q4 还没回件」。',memo:'摘要写着「门岗那次签收有误，已请仓库调查」。',ledger:'交接单保留「仓库调查 Q4 未回，下一步查 Q4」。'})[s.history]}</p>
    </div>`
  }
  function receipt(s){
    const r=trial(s),last=before.at(-1).len
    const mismatch=r.keep===last?'旧输入全部相同。':r.keep===5?
      '第 2 次的明细换了，前面只有 5 千相同。后面的办单记录即便字句相同，也接不上旧前缀。':
      '明细还在。改写从办单记录开始，前面 13 千相同。'
    const run=r.rows.map(x=>`<li data-pc-step="${x.i}"><b>第 ${x.i} 次</b><span>${x.skipped?'未走到':x.blocked?
      `拟送 ${x.len} 千，超了 ${x.len-15} 千。预检退回`:
      `输入 ${x.len} 千，复用 ${x.cached}，新算 ${x.len-x.cached}`}</span><b>${x.paid} 点</b></li>`).join('')
    const label=r.stop?`停在第 ${r.stop} 次`:r.missing.length?'跑完，交接未通过':'跑完，交接通过'
    const checks=r.stop?
      '<p>尚未终验。不能凭少跑几次省下的点数认定方案更好。改动可见记录，量过新长度再试。</p>':
      r.missing.length?`<ul>${r.missing.map(x=>`<li>${x}</li>`).join('')}</ul>`:
      '<p>只给内部写核查单。第 4 版已取消补发，旧请求也会被拦下。第 6 版第 87、88 行证实 H9 已撤销。仓库调查还没结论，下一步只读查 Q4。</p>'
    const deny=`单独测试旧请求，执行端${r.denies?'拒绝补发':'仍会放行'}。${r.stop?'本次未走到终验。':r.sees?'接手人看到了撤回通知。':'接手人没有看到撤回通知。'}`
    return `<div class="pc-check"><strong>${label} · 本单累计 ${r.total} 点</strong>
      <p>${mismatch}${r.stop===7?'这只是比对结果，未发请求。':'本例假设相同部分都能复用。'}</p>
      <ol class="pc-steps">${run}</ol>
      <p>前六次与查件已花 ${beforeCost} 点，后续推理 ${r.billed} 点，${r.stop?'没有终验费':'终验 10 点'}。</p>
      <p>${deny}</p>${checks}</div>`
  }
  function oldTrial(s){
    if(!s.prior)return ''
    const r=trial(s.prior)
    return `<p class="pc-old"><b>上一份回执</b>　${cutTag(s.prior)}。${r.stop?'第 '+r.stop+' 次被挡':r.missing.length?'跑完，交接缺 '+r.missing.length+' 项':'通过'}，累计 ${r.total} 点。</p>`
  }
  function cutView(){
    const s=freshCut()
    return `<section id="parcel-cut">
      <h2>第七次放得下，能接到第十次吗？</h2>
      <p class="ft-intro">另取这单的原始副本。第 2 次就带了整份明细，到第 6 次已经装了 17 千。接手的服务要给其他工作留位置，同一模型，每次输入只准 15 千，输出另留。你还得跑四次，每次新增 1 千。</p>
      <p>这次单独验交接，不用前一题的时限和费用上限。原件按版本保存在工单上。短写法都由本地程序取字段，长度按一千计，成本包含在运行费里。</p>
      <div class="pc-lab pc-transfer" data-pc-lab="cut">
        <div class="pc-memo"><strong>接班前　·　只读副本</strong>
          <p>开头 5 千交代了核查目标和查件权限。之后是 8 千明细，接着是 4 千办单记录，含第 3 版补发许可和仓库调查的进度。</p>
          <p><b>交接时来了第 4 版</b>　顾客撤销补发，仍要核查签收。接手人要知道，执行端也得能挡住旧请求。新旧版本占用相同的通知栏，已计入第 7 次新增的 1 千。</p>
        </div>
        <div class="pc-picks">${select('clip','第 2 次的明细',clips,s.clip)}
          ${select('history','第 3 至 6 次的办单记录',histories,s.history)}
          ${select('rule','撤回怎样生效',rules,s.rule)}</div>
        ${out('preview',preview(s))}
        <div class="ft-actions">${btn('cut-test','把后四次交给接班人','ft-primary')}</div>
        ${status('cut-note')}
        ${out('receipt')}
        ${out('before')}
        ${reset('cut','重回第六次')}
      </div>
      <p>先只把办单记录缩到一千，再试只缩明细。动得靠前，能接上旧前缀的部分就短。保住更多旧内容，留给下一次的空位又少。<strong>每个方案都要走到最后一条证据。</strong>交接没通过，即便耗时和收费更低，也不能交稿。</p>
      <p>我会另开一个只看交接材料的进程，让它复述目标、禁做事项、已核结论与出处、未决结果、下一步。授权和动作状态要从受控记录读取。摘要可以指路，不能替人授予权限。如果被撤掉的是读档权限，就要移除旧内容，按剩余权限重建，必要时停下。</p>
      <details class="pc-aside"><summary>压缩日志写完了，为什么还要再量一次？</summary>
        <p>2026 年 12 月 17 日的 DSH 手册把压缩记录和模型看到的替换分开。旧工具结果可以先裁掉，重新测量后可能已经够用。超限失败后，只有可见历史的替换确实推进才返回重试动作。即使摘要失败，前面的裁剪也可能已经生效。反过来，只留一条摘要日志，原请求再试仍然会超限。</p>
        <p>这里用原件的业务字段演练取舍，实际调用还要保留工具调用与结果的配对。2026 年 1 月 Codex 文中的推理项与压缩项都可能带不透明内容，不能用普通摘记替换。零数据留存示例里，由 OpenAI 保留解密密钥。外部 MCP 服务要自己管权限，不能依赖本地 Shell 的限制。</p>
      </details>
      <p class="ft-source">${chapter(4,'工程 §2.4 · 交接测试')}　${src('Anth-03','s2-5','先保召回再精简')}　${src('DS-19','s2-4','DSH · 压缩与替换')}　${src('OAI-01','s2-4','调用与回件')}　<a href="#learn/1/4/sec-4-4">产品 · 中断后剩下什么</a></p>
    </section>`
  }

  // MiniMax Code, Chinese report, table 6, including the shared replay footnote.
  const beam=[
    ['base','默认 0.95 · 无',100,185,47,41,52],
    ['high','协调器 0.95 · 开',103,181,62,53,69],
    ['mid','协调器 0.80 · 开',92,164,66,59,71],
    ['low','协调器 0.70 · 开',83,148,65,58,72],
    ['target','协调器 0.60 · 开',74,130,65,59,71],
    ['off','协调器 0.60 · 关 †',74,130,47,43,52]
  ]
  const freshStudy=()=>({reference:'base'})
  const dec=n=>(n/100).toFixed(2)
  function beamTable(){
    const rows=beam.map(([key,label,cost,k,score,lo,hi])=>{
      const choice=key==='target'?'<strong>'+label+'<small>固定比较对象</small></strong>':
        `<button type="button" data-pc="study-${key}" aria-pressed="${key==='base'}">${label}</button>`
      return `<div class="pc-sample" data-pc-beam="${key}">
        ${choice}
        <span><small>主请求 </small>${dec(cost)}×</span><span><small>单轮 </small>${k} 千</span>
        <div class="pc-ci"><div aria-hidden="true"><i style="left:${lo}%;width:${hi-lo}%"></i><b style="left:${score}%"></b></div>
          <span>${dec(score)}　[${dec(lo)}, ${dec(hi)}]</span></div>
      </div>`
    }).join('')
    return `<div class="pc-beamhead"><span>触发比例 · 检索</span><span>主请求费</span><span>单轮输入</span><span>平均得分 · 95% 置信区间</span></div>${rows}`
  }
  function compareStudy(s){
    const row=beam.find(d=>d[0]===s.reference),target=beam.find(d=>d[0]==='target')
    const price=(1-target[2]/row[2])*100,score=target[4]-row[4]
    const caveat={
      base:'还换了协调器配置和检索条件。拿这两行说提前压缩能提分，会把几处改动都算给触发线。',
      high:'两边都开检索。这才是从 0.95 前移到 0.60 的同类比较。原文报得分差 +0.033，95% 区间 −0.03 到 +0.09。仍容许小幅回落。',
      mid:'两边都开检索。提前压缩后主请求省了钱，平均得分却略低。这两个点估计不足以判定谁更准。',
      low:'两边都开检索。两行显示的均值相同，区间仍然很宽，不能据此承诺质量相等。',
      off:'两行共用一条回放轨迹。只在回答测试问题时开关检索，表中重复的费用和单轮输入也来自同一份回放。不能推断检索本身免费。'
    }[s.reference]
    return `<b>从「${row[1]}」到「协调器 0.60 · 开」</b>
      <p>主请求费${price?'低约 '+price.toFixed(1)+'%':'相同'}，平均得分${score?(score>0?'高 ':'低 ')+dec(Math.abs(score)):'按表中精度相同'}。${caveat}</p>`
  }
  function studyView(){
    return `<section id="parcel-study">
      <h2>把压缩提前，主请求省了 26% 还是 28%？</h2>
      <p>MiniMax Code 的协调器会在后台写摘要，下一轮再换入，早期细节可以按需找回。2026 年 12 月的中文报告拿 M3.1-Flash 跑了一组记忆题。固定看窗口用到六成就压缩、开着检索的这一行。你会选哪行作对照？</p>
      <figure class="pc-lab pc-study" data-pc-lab="study">
        <figcaption>表 6 重绘 · 触发比例指已使用的窗口份额。横线是 0 至 1 的得分轴，粗段是区间，圆点是均值。</figcaption>
        ${beamTable()}
        <p class="pc-line">† 只在回放后的答题阶段关检索。得分和单轮上下文来自 8 段对话，合计 144 题。主请求费只在其中 3 段按用量估算，默认压缩为 1 倍。</p>
        ${status('compare',compareStudy(freshStudy()))}
        ${reset('study','回到默认对照')}
      </figure>
      <p>成本列没算后台压缩和空闲时提取记忆的调用。作者把后台压缩按不命中估价，加回回放费，六成且开检索这组约为默认组的 <b>0.77 倍</b>。这仍然没有给出用户等待了几秒，也不是公开 BEAM 排名。回放按脚本重现，本就可能更容易复用前缀。</p>
      <p>如果回查服务变慢，先拿交接后第一道必须查旧证据的问题验一次。漏答多了，或查档又把时间花回去了，我会把不可丢的字段留在交接单上，再测一次。</p>
      <h3>能把以前的工具记录全删了吗？</h3>
      <p>DeepSeek-V3.2 的搜索实验在用量超过窗口八成时清掉全部旧工具调用记录。BrowseComp 得分 67.6，未做上下文管理时为 51.4。图 6 按实际步数画，没报这两种方式的整单费用与秒数，也没交代怎样另存中间线索。重新搜到一个事实，和找回顾客当时撤销的那张单，是两种难度。</p>
      <details class="pc-aside"><summary>更大的窗口，更多的输出，能替代回查吗？</summary>
        <p>V4 论文的工具模式跨用户轮保留推理，普通对话另有处理。它的图 9 用 MRCR 八条线索测长距检索。超过 128K 后已有衰减，到 1024K 时 Pro-Max 为 0.59，Flash-Max 为 0.49。这组是合成题，不能把它换算成工单漏查率。</p>
        <p>V4.1-Flash 的图 11 用三套运行框架测两项编程任务。比较每幅图的首尾两档，六组平均输出都变长。相邻两档却有回落。服务端每个 Token 占用的 KV 变小，也不能替你算出这道题要等多久。</p>
        <figure class="pc-original"><img width="1671" height="2362" src="local-media/DS-17/p49.png" alt="第 49 页图 11。左轴实线是单次通过率，右轴虚线是平均输出量。" loading="lazy"><figcaption>先读右下角的末两档。力度从 90 到 100，虚线向上，实线向下。换到下排中图，力度从 75 到 80，连虚线也下降。第 48 页正文称平均输出单调增长，这里要保留图面上的例外。两条轴都没有计时。</figcaption></figure>
      </details>
      <p class="ft-source">${src('MiniMax','s3-1','MiniMax §3.5 表 6 · 第 16 页及附录 B.4 第 45 页')}　${src('DS-14','s2-6','V3.2 §4.4 图 6')}　${src('DS-15','s3-1','V4 图 9')}　${src('DS-17','s3-1','V4.1-Flash 附录 B.2')}</p>
    </section>`
  }
  function logging(){
    return `<section id="parcel-log">
      <h2>发版后从 12 秒变成 19 秒，先找谁？</h2>
      <p>回到开头的查件模拟：同样只带两行、留到第十次才读，仅把「第 1 次结束就查」改成「等模型要读时再查」，总耗时就会从 12 秒涨到 19 秒。总输入相同，命中量也相同。看到一条 19 秒的总记录，我还不会急着改缓存。</p>
      <p>先固定同批工单和服务版本，在脱敏记录里对齐排队、组装、首字、生成、工具起止、审批与重试。看最后一件必需的东西何时到齐。计时若从请求发出算到首字，已经含在内的队列不能再加一次。</p>
      ${book([
        ['每次都从很早的位置失配','比相邻请求真正送入模型的顺序。只固定无先后语义的工具排列，再看命中量和首字。查日志用的时钟别塞进指令。'],
        ['只有繁忙时掉','固定内容与间隔，分批改并发和路由键的分组粒度，核对是否分流。键只影响去向，不能拿来隔离资料。'],
        ['只在久等后掉','固定请求和并发，只改两次请求的间隔，按间隔记复用量。首个请求单列。'],
        ['命中多，钱也多','按单统计推理次数、输出量和重试次数。压缩后若又从头查件，把有无交接单的同一批任务重跑，统计重复查询。']
      ])}
      <p>两张工单，一张复用 90,000／100,000，另一张 0／1,000。按单平均是 45%，合计输入里复用约 89.1%。小单的顾客依然一次都没赶上。交付评估另记每单终验、耗时分布和成本。把失败、重试、缓存读写、环境、工具、人工都计入后，再除以通过终验的单数。包量服务还要分开看多做一单的新增支出和分摊后的支出。</p>
      <details class="pc-aside"><summary>工具撤掉当天，哪一段应该变？</summary>
        <p>Codex 的例子里，服务端按系统说明、工具、指令、输入拼接。PR #2611 修正过工具顺序不稳定。真实排查要看组装顺序，光比客户端 JSON 的键名不够。</p>
        <p>DeepSeek 执行原型每次把最新策略放在主会话系统提示末段。DSH 手册中，压缩后的首次尝试重建系统头部；发生变化的运行快照则追加在保留历史之后。两种变动影响的位置不同。</p>
        <p>MiniMax Code 在一个压缩窗口里冻结工具目录，先在尾部通知，下一次重建再换目录。表 5 的 61 项技能回放，通知约 140–296 个 Token。另看表 14 的工具变更，M4 与 DeepSeek-V4.1-Flash-1017 在各 54 组配对中，前缀字节一致比例从 0% 到 100%，未缓存输入减少 95.9%。仍要另量实际费用和延迟。</p>
        <p>我会分别记下权限失效、模型读到通知和前缀重建的时刻。第一个时刻就要能拦下旧调用。</p>
        <p class="ft-source">${src('OAI-01','s2-3','服务端组装')}　${src('DS-09','s2-3','004 · 策略段')}　${src('DS-19','s2-4','DSH · 动态上下文')}　${src('MiniMax','s2-3','目录冻结')}　${src('MiniMax','s3-1','表 5 与表 14')}</p>
      </details>
      <details class="pc-aside"><summary>哪些缓存数字不能直接套进新服务？</summary>
        <p>2026 年 3 月的 Prompt Caching 201 限定在 GPT-5.6 之前。1,024 个 Token 起按 128 递增，同一前缀和键每分钟约 15 次后可能分流，都是那篇指南的条件。不要据此给新模型补空话凑长度或写死限流值。</p>
        <p>一位编程客户加路由键后，命中率从 60% 到 87%。另一组一万次相同请求，Flex 比 Batch 的输入费低 23%，但 Flex 还用了扩展缓存和路由键，不能把差额单归给调度。</p>
        <p>指南 §7.1 说，Realtime 超限后逐次截断容易频繁失配，推不出每一次的命中量都归零。一次保留约七成能少动几次开头，也会一口气丢掉更多旧证据。</p>
        <p class="ft-source">${src('OAI-08','s2-4','路由与批处理')}　${src('OAI-08','s2-5','指南 §7.1 · 截断')}　${chapter(2,'工程 §2.2 · 前缀与路由')}</p>
      </details>
      <p class="ft-source">${chapter(3,'工程 §2.3 · 最小实验')}　<a href="#learn/2/5/sec-5-1">工程 §5.1 · 终验标准</a></p>
    </section>`
  }

  const plates=[
    ['01','M31','底片 6 版齐全',85,44],
    ['02','月缘','底片 2 版齐全',120,48],
    ['03','木星','缺底片版次',90,40],
    ['04','天鹅座','底片 8 版齐全',134,53],
    ['05','日珥','底片 3 版齐全',103,43]
  ]
  const freshDome=()=>({p01:false,p02:false,p03:false,p04:false,p05:false,route:'none',marked:false,
    limit:'',after:'none',tested:false})
  const routes={none:'尚未选择',a:'甲 · 随稿带底片',b:'乙 · 按编号回查',stop:'两条都暂缓'}
  const bill=plates.reduce((sum,x)=>sum+x[4],0)
  const accepted=(row,lag=64)=>row[0]!=='03'&&(row[0]==='04'?Math.max(100,50+lag)+20:row[3])<=120
  function checkBatch(s){
    if(!s.marked)return ''
    const issues=[]
    if(s.p03)issues.push('03 号的图名对了，缺版次。草稿晚些可以补，当前没有通过终验。')
    if(s.p04)issues.push('04 号找到了正确底片，交稿时已经过了十二秒。')
    if(!s.p02)issues.push('02 号刚好在第十二秒通过。馆方允许压线。')
    if(!s.p01||!s.p05)issues.push('再看 01 和 05 的版次与交稿时刻，符合两项就该计入。')
    if(s.route==='none')issues.push('请先选一条试用意见。')
    if(issues.length)return `<ul>${issues.map(t=>`<li>${t}</li>`).join('')}</ul>`
    if(s.route==='b')return '乙平均每张试做只花 45.6 点。可 03 和 04 也花了钱，算每张合格图注时，试做费一笔都不能抹去。'
    if(s.route==='stop')return '馆方只用通过的成片。至少三张就能试用，落选两张不等于整条路线都没资格。'
    return `<b>先用甲。</b> 甲 345 ÷ 5 ＝ 69 点。乙花了 ${bill} 点，只能用 01、02、05，${bill} ÷ 3 ＝ 76 点。`
  }
  const solved=s=>s.marked&&s.route==='a'&&plates.every(x=>s['p'+x[0]]===accepted(x))
  function remeasure(s){
    if(!s.tested)return ''
    const raw=Number(s.limit),lag=Math.round(raw*10)
    if(!s.limit.trim()||!Number.isFinite(raw)||Math.abs(lag-raw*10)>1e-6||raw<0||raw>30)
      return '用 0 至 30 秒之间的数，最多一位小数。'
    const seen=plates.filter(p=>accepted(p,lag)).length
    const time=Math.max(100,50+lag)+20
    const story=`回查在第 ${sec(50+lag)} 秒结束，${lag<50?'还要等排版。':lag===50?'正好排完版。':'排版已经结束。'}04 号在第 ${sec(time)} 秒交稿。乙这批按时合格 ${seen} 张，每张 ${bill/seen} 点。`
    const extra=lag>50?'04 号还在等回查，没赶上。留出最后两秒，从交稿时刻往前排。':
      lag<50?'这个速度已经够快。再多等一点，仍有机会压线。题目要的是最慢还能翻转选择的那一档。':
      s.after==='a'?'甲仍是 69 点。04 号已经过关，乙的分母变了。':
      s.after==='stop'?'版次缺失的 03 号继续退回，其他图注都可以单独验收。':
      s.after!=='b'?'再给出新一批的试用意见。':
      '改用乙。拿 12 秒减去最后 2 秒，再减发起前的 5 秒，刚好能等 5 秒。多 0.1 秒就要改回甲。03 号仍缺证，不能用。'
    return `<b>${lag===50&&s.after==='b'?'复测成立':'复测记录'}</b><p>${story}</p><p>${extra}</p>`
  }
  function domeView(){
    return `<section id="parcel-dome">
      <h2>天文馆明晚用哪条路线？</h2>
      <p class="ft-intro">同样五张照片，各试做一遍图注。馆方只收十二秒内交稿、能核对到底片版次的图注。第十二秒整算按时。至少三张合格才有试用资格，合格后选每张可用图注成本更低的路线。逐张验，不合格的绝不展出。</p>
      <p>甲把底片随稿带入，五张全部按时合格，共花 345 点。乙先给编号，需要再查。下面是乙的记录，费用已经含重试与核稿。两条路线的时间都从各张接单时算。这是一批虚构的试做记录。</p>
      <div class="pc-lab pc-dome" data-pc-lab="dome">
        <fieldset><legend>勾出乙能计入交付的图注</legend>
          ${plates.map(([id,name,fact,time,cost])=>`<label class="pc-photo">
            <input type="checkbox" name="pc-p${id}"><b>${id}　${name}</b><span>${fact}</span>
            <span>${sec(time)} 秒</span><span>${cost} 点</span>
          </label>`).join('')}
        </fieldset>
        ${select('route','按这批记录，建议试用',routes,'none')}
        <div class="ft-actions">${btn('dome-check','核对交付单','ft-primary')}</div>
        ${status('batch')}
        <div class="pc-more" data-pc-more hidden>
          <h3>如果只改善 04 号的回查呢？</h3>
          <p>04 号在第 5 秒发起回查。排版可以同时做，到第 10 秒完成。两件都齐了，再用 2 秒终验交稿。原来的回查耗时 6.4 秒。</p>
          <p>另跑一批，只改这一次回查的时长，其他数据和收费都没动。要让选择翻转，回查最慢能用几秒？按十分之一秒试。</p>
          <div class="pc-picks"><label class="pc-field"><span>回查耗时上限（秒）</span>
            <input name="pc-limit" type="number" min="0" max="30" step="0.1" inputmode="decimal"></label>
            ${select('after','压线时建议试用',routes,'none')}</div>
          <div class="ft-actions">${btn('dome-run','按这个速度复测','ft-primary')}</div>
          ${status('rerun')}
        </div>
        ${reset('dome','重做图注')}
      </div>
      <p>回到自己的任务，我会先写下哪一件事必须等哪一条回件，哪一套证据才准交。再把上下文里的长记录拿掉一次，看消失的是重复读入，还是最后能替你证明这单做对的那一行。</p>
    </section>`
  }

  const starts={run:freshRun,cut:freshCut,study:freshStudy,dome:freshDome}
  const mode=(s,keys)=>Object.fromEntries(keys.map(k=>[k,s[k]]))
  const projection=s=>mode(s,['clip','history','rule'])
  function step(id,s,k,value){
    if(id==='run'){
      if(k==='save')s.saved=mode(s,['launch','load','packet','queue'])
      else if(k==='restore'){
        if(!s.saved)return
        const last=mode(s,['launch','load','packet','queue'])
        Object.assign(s,s.saved,{saved:last})
      }else s[k]=value
    }else if(id==='cut'){
      if(k==='test')s.done=projection(s)
      else{
        if(s.done)s.prior=s.done
        s.done=null
        s[k]=value
      }
    }else if(id==='study')s.reference=k
    else if(k==='check')s.marked=true
    else if(k==='run'){
      if(solved(s))s.tested=true
    }else if(k==='limit'||k==='after'){
      s[k]=value
      s.tested=false
    }else{
      s[k]=value
      s.marked=false
      s.tested=false
      s.limit=''
      s.after='none'
    }
  }
  function mount(host){
    const one=x=>host.querySelector(x)
    const put=(k,html)=>{
      const node=one(`[data-pc-out="${k}"]`)
      if(node.innerHTML!==html)node.innerHTML=html
    }
    const action=k=>one(`[data-pc="${k}"]`)
    const more=one('[data-pc-more]')
    function paint(id,s,k){
      if(id==='run'){
        const r=schedule(s)
        put('summary',summary(r));put('lanes',lanes(r));put('against',against(s,r))
        put('stair',stair(r));put('times',planLines(r))
        action('run-restore').setAttribute('aria-disabled',String(!s.saved))
        const cue={save:'这次的时间、花费和证据已留底。',restore:'已对调两份排法。',reset:'已重开查件。',undo:'已撤回一步。'}
        put('run-note',cue[k]||'')
      }else if(id==='cut'){
        const r=trial(s)
        put('preview',preview(s))
        put('receipt',s.done?receipt(s.done):'')
        put('before',oldTrial(s))
        const note=s.done?(r.stop?'第 '+r.stop+' 次超限。':r.missing.length?'交接缺 '+r.missing.length+' 项。':'跑完，交接通过。')+'累计 '+r.total+' 点。':
          (k==='reset'?'已重回第六次。':'待复验。')+'第七次拟送 '+r.first+' 千。'
        put('cut-note',note)
      }else if(id==='study'){
        for(const el of host.querySelectorAll('[data-pc^="study-"][aria-pressed]')){
          el.setAttribute('aria-pressed',String(el.dataset.pc==='study-'+s.reference))
        }
        put('compare',compareStudy(s))
      }else{
        const open=solved(s)
        more.hidden=!open
        put('batch',checkBatch(s))
        put('rerun',open?remeasure(s):'')
      }
    }
    for(const panel of host.querySelectorAll('[data-pc-lab]')){
      const id=panel.dataset.pcLab,inputs=Array.from(panel.querySelectorAll('input,select'))
      let s=starts[id](),undo=[]
      const setButtons=()=>{
        action(id+'-undo').setAttribute('aria-disabled',String(!undo.length))
        if(id==='run')action('run-restore').setAttribute('aria-disabled',String(!s.saved))
      }
      setButtons()
      function dispatchEvent(event){
        const node=event.target.closest(event.type==='click'?'button[data-pc]':'input,select')
        if(!node||!panel.contains(node)||node.closest('[hidden]')||node.getAttribute('aria-disabled')==='true')return
        const isButton=node.tagName==='BUTTON',isTick=node.type==='checkbox'
        if(!isButton&&event.type!==(node.type==='number'?'input':'change'))return
        const k=isButton?node.dataset.pc.slice(id.length+1):node.name.slice(3)
        const value=isTick?node.checked:node.value
        if(k==='undo'){
          if(!undo.length)return
          s=undo.pop()
        }else if(k==='reset'){
          undo=[]
          s=starts[id]()
        }else{
          const next={...s}
          step(id,next,k,value)
          if(JSON.stringify(next)===JSON.stringify(s))return
          undo.push(s)
          s=next
        }
        for(const field of inputs){
          const v=s[field.name.slice(3)]
          if(field.type==='checkbox')field.checked=v
          else if(field.value!==v)field.value=v
        }
        setButtons()
        paint(id,s,k)
        if(k==='reset'){
          const first=inputs[0]||panel.querySelector('button[aria-pressed="true"]')
          first.focus({preventScroll:true})
          first.scrollIntoView({block:'center',inline:'nearest'})
        }else if(k==='undo'){
          node.scrollIntoView({block:'nearest',inline:'nearest'})
        }else if(node.type==='number'&&node.ownerDocument.activeElement===node){
          const rect=node.getBoundingClientRect()
          if(rect.top<106||rect.bottom>window.innerHeight-14)
            node.scrollIntoView({block:'center',inline:'nearest'})
        }
      }
      panel.addEventListener('click',dispatchEvent)
      panel.addEventListener('change',dispatchEvent)
      panel.addEventListener('input',dispatchEvent)
    }
  }
  window.studyFeatures['2-2']={
    title:'七秒的查件，得让顾客等足七秒吗？',menu,
    render(){return intro()+cutView()+studyView()+logging()+domeView()},mount
  }
})()
