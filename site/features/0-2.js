;(()=>{
  'use strict'

  const n=value=>value.toLocaleString('en-US',{maximumFractionDigits:1})
  const ref=(id,section,text)=>`<a href="#source/${id}/${section}">${text}</a>`
  const chapter=(part,label)=>`<a href="#learn/0/2/sec-2-${part}">${label}</a>`
  const paper=(url,label)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`
  const action=(key,label,cls='')=>`<button type="button" class="${cls}" data-cy="${key}">${label}</button>`
  const tick=(group,id,text,checked=false)=>`<label class="cy-tick"><input type="checkbox" name="cy-${group}" value="${id}"${checked?' checked':''}><span>${text}</span></label>`
  const select=(key,label,options)=>`<label class="cy-select"><span>${label}</span>
    <select name="cy-${key}">${Object.entries(options).map(([id,text])=>`<option value="${id}">${text}</option>`).join('')}</select></label>`

  // Blocks are distinct strings, even if they carry the same fact.
  // Each bundle includes the framing and both sides of any tool exchange.
  const pieces={
    rules:[6,'规则','context'],
    order:[2,'托','human'],
    source:[2,'证','tool'],
    noise:[4,'清单','env'],
    table:[4,'表','tool'],
    draft:[2,'稿','tool'],
    change:[1,'撤','human'],
    u:[1,'托','human'],
    e:[1,'证','context'],
    r:[1,'版','context']
  }
  const facts={
    u:{kind:'委托',detail:'表 T4 只读。解释单放旁注，勘误须注明出处。',loss:'不知道哪一处受保护，不能直接去改表。'},
    e:{kind:'原句与出处',detail:'OAI-03 · Tip 2，归档于 2026-12-19。原文用 correct triggering，Glean 的正确触发起初下降约 20%，补负例和边界后恢复。',loss:'只看错稿会把正确触发的下降写成误触发的改善。'},
    r:{kind:'版本',detail:'表 T4 第 7 版未动，旁注 P4 第 2 版已存入副本，未外发。',loss:'不清楚要撤的是哪一版，甚至不知道它是否已经落盘。'},
    change:{kind:'撤回',detail:'新留言要求撤下这段解释，另交一句勘误。',loss:'旧摘记里任务仍有效，照办就会留下已被撤回的解释。'}
  }
  const notes=['u','e','r']
  const plans={memo:'重写成摘记',whole:'留整卷',clear:'只删检索清单'}
  const places={queue:'先留在队列',front:'放在规则之后',tail:'放在全部记录后'}
  const initial=()=>({plan:'memo',place:'queue',notes:['e','r']})
  const first=['rules','order']
  const second=[...first,'source','noise']
  const third=[...second,'table']
  const size=keys=>keys.reduce((sum,key)=>sum+pieces[key][0]*256,0)

  // The teaching model compares only the previous request. All blocks are
  // aligned to 256 tokens. Cash values are in tenths of a regular input token.
  function request(keys,last=[],cold=false){
    let pivot=0
    while(pivot<keys.length&&keys[pivot]===last[pivot])pivot++
    const same=size(keys.slice(0,pivot))
    const hit=!cold&&same>=1024?same:0
    const input=size(keys), fresh=input-hit
    return {keys,pivot,hit,same,input,fresh,fee:fresh*10+hit}
  }
  const past=[request(first),request(second,first),request(third,second)]
  const sum=(rows,key)=>rows.reduce((a,row)=>a+row[key],0)
  const fee=row=>n(row.fee/10)
  function preview(plan,cold=false){
    const keys=plan.plan==='memo'?['rules',...plan.notes]:[...third,'draft'].filter(k=>k!=='noise'||plan.plan==='whole')
    if(plan.place!=='queue')keys.splice(plan.place==='tail'?keys.length:1,0,'change')
    const available=plan.plan==='memo'?[...plan.notes]:[...notes]
    if(plan.place!=='queue')available.push('change')
    const missing=Object.keys(facts).filter(k=>!available.includes(k))
    return {plan,available,missing,row:request(keys,third,cold)}
  }
  function retry(check){
    return request([...check.row.keys,...check.missing],check.row.keys)
  }
  function nameOf(p){
    const what=p.plan==='memo'?p.notes.map(k=>facts[k].kind).join('、')||'空白摘记':plans[p.plan]
    return what+' · '+places[p.place]
  }
  function strip(row){
    const labels=row.keys.map(k=>`${pieces[k][1]} ${n(size([k]))}`).join('，')
    return `<div class="cy-strip" role="img" aria-label="从左到右为${labels}。其中最前 ${n(row.hit)} 个 Token 复用。">
      ${row.keys.map((k,i)=>{
        const [width,key,tone]=pieces[k]
        return `<span class="cy-block cy-${tone}${i<row.pivot&&row.hit?' cy-used':''}" style="grid-column:span ${width}" aria-hidden="true">${key}</span>`
      }).join('')}</div>`
  }
  function rowView(row,index,caption){
    return `<div class="cy-row" data-cy-row="${index}">
      <div class="cy-line"><strong>第 ${index} 次 · ${caption}</strong>
      <span>读入 <b>${n(row.input)}</b>　复用 <b>${n(row.hit)}</b></span></div>
      ${strip(row)}</div>`
  }
  function amount(row){
    return `新算 ${n(row.fresh)} ＋ 复用 ${n(row.hit)} × 0.1 ＝ <strong>${fee(row)}</strong>`
  }
  function planView(p){
    const {row}=p
    const edge=third[row.pivot]
    const note=!edge?'上次的输入整段相同。新回执「稿」本次才进来。'
      :row.keys[row.pivot]==='change'?(p.plan.plan==='memo'?'摘记本身已重写原话，复用到规则末尾为止。':'规则后先读到「撤」，上次这里是「托」。即使后文一样，复用也到此为止。')
      :edge==='noise'?'上次「证」后面是清单，这次直接接「表」。表和旧版相同也要重新计算。'
      :p.plan.notes[0]==='u'?'两个「托」意思相同，摘记重写了原话。复用到规则末尾为止。'
      :'原来的「托」已被移出。相同的前缀到规则末尾为止。'
    return `${rowView(row,4,'交接输入')}<p class="cy-why">${note}</p>
      <div class="cy-bill">${amount(row)}</div>`
  }
  function receipt(p,patched){
    const rows=[...past,p.row]
    if(patched)rows.push(retry(p))
    const present=patched?Object.keys(facts):p.available
    const gaps=patched?[]:p.missing
    const headline=gaps.length?`先停下。缺${gaps.map(k=>facts[k].kind).join('、')}。`:
      '先回读 P4 第 2 版，确认仍是这一版再撤下旁注。'
    const total=sum(rows,'fee')/10
    return `<div class="cy-check" data-cy-ready="${!gaps.length}">
      <strong>${headline}</strong>
      ${gaps.length?`<ul>${gaps.map(k=>`<li><b>${facts[k].kind}</b>　${facts[k].loss}</li>`).join('')}</ul>`:
      `<p>保留 T4 第 7 版。若回读版本已变，先查差异。另交勘误「据 OAI-03 的 Tip 2，Glean 目标评测中正确触发起初下降约 20%，补负例和边界情况后恢复。」</p>`}
      <details><summary>核对这次收到的 ${present.length} 项凭据</summary>
      ${present.map(k=>`<p><b>${facts[k].kind}${patched&&p.missing.includes(k)?' · 补查':''}</b>　${facts[k].detail}</p>`).join('')||'<p>只剩通用规则，四项均未收到。</p>'}</details>
      <p class="cy-fine">截至第 ${rows.length} 次共读 ${n(sum(rows,'input'))}，复用 ${n(sum(rows,'hit'))}。输入费合计折 ${n(total)} 个普通输入 Token。</p>
    </div>`
  }
  function handoff(p,checked,patched){
    if(!checked)return ''
    let html=receipt(p,false)
    if(!p.missing.length)return html
    if(!patched)return html+`<p class="cy-fine">可从外部记录补查缺项。每项连同请求和结果占 256 个 Token，补齐后要再读一次整个窗口。</p>`
    const again=retry(p)
    const clean=preview({plan:p.plan.plan,notes,place:p.plan.place==='front'?'front':'tail'})
    const diff=(p.row.fee+again.fee-clean.row.fee)/10
    return html+`<div class="cy-patch">
      ${rowView(again,5,'只补缺项')}
      <p>在第 4 次输入后追加${p.missing.map(k=>facts[k].kind).join('、')}，共 ${n(again.fresh)} 个 Token。原来的缺口仍留在上面。</p>
      <div class="cy-bill">${amount(again)}</div>
      ${receipt(p,true)}
      <p>第 4、5 次共折 <strong>${n((p.row.fee+again.fee)/10)}</strong>。沿用同种底稿，若第 4 次${p.plan.plan==='memo'?'便记齐三项并带上新留言':'就在末尾带上新留言'}，一次只需 ${fee(clean.row)}。补查多花 ${n(diff)}。</p>
      </div>`
  }
  function journalView(){
    return `<figure class="cy-journal">
      <figcaption>校勘副本 · 只算输入 Token。每小格 256，斜纹表示复用前缀，格外空白只供对齐。</figcaption>
      ${rowView(past[0],1,'查出处')}
      <p>规则 1,536，加上编辑的委托「托」512。模型请求查原文，宿主把调用和回件配成一对。</p>
      ${rowView(past[1],2,'核表')}
      <p>「证」512 记下原句与来源，「清单」1,024 是其余检索结果。模型据此去查表格。</p>
      ${rowView(past[2],3,'存旁注')}
      <p>「表」1,024 指向 T4 第 7 版。第三次请求存稿，工具随后回报「稿」512，旁注 P4 第 2 版已存入副本，尚未外发。</p>
      <div class="cy-message"><b>整理交接稿时，又来了一条留言</b>
        <q>撤回刚才那段解释。勘误单独给我看。</q>
        <small>这条「撤」占 256。它到达队列时，旧摘记里还没有这条消息。</small>
      </div>
      <div class="cy-controls">
        ${select('plan','第 4 次带什么',plans)}
        ${select('place','新留言怎么交',places)}
      </div>
      <fieldset class="cy-notes"><legend>摘记每项 256。「版」合记原表和旁注的状态。</legend>
        ${tick('note','u','原委托')}${tick('note','e','原句与出处',true)}${tick('note','r','版本与回执',true)}
      </fieldset>
      <div class="cy-plan"></div>
      <div class="ft-actions">${action('try','试着接手','ft-primary')}${action('restore','取回上一份','ft-text')}${action('restart','重置交接','ft-reset')}</div>
      <div class="cy-alert" role="status" aria-atomic="true"></div>
      <div class="cy-result"></div>
      <div class="cy-prior"></div>
      <div class="cy-method"><b>演练口径</b>　本站模拟。消息按原始序号判断先后，不因排版改变效力。每次只和上一次比，假设同机且相同前缀都能复用。缓存按普通输入的十分之一计价，费用折成普通输入 Token。人工摘记不另算生成费。只验凭据，不预测模型表现，也不改动文件。</div>
    </figure>`
  }


  function elapsed(method,more,cold){
    const base=preview({plan:method,place:'tail'},cold).row
    // Every additional round appends exactly one new 256-token pair.
    const rows=[base]
    for(let i=0;i<more;i++){
      const last=rows.at(-1).input
      rows.push({input:last+256,hit:last,fresh:256,fee:last+2560})
    }
    return {base,end:rows.at(-1),fee:sum(rows,'fee'),input:sum(rows,'input'),hit:sum(rows,'hit')}
  }
  function quote(side,label,bill){
    const remain=8192-512-bill.end.input
    return `<div class="cy-ledger" data-cy-side="${side}">
      <div class="cy-line"><strong>${label}</strong><b>${fee(bill)}</b></div>
      <div>第 4 次折 ${fee(bill.base)}，续读折 ${n((bill.fee-bill.base.fee)/10)}</div>
      <div>共读 ${n(bill.input)}，复用 ${n(bill.hit)}</div>
      <div>末次输入 ${n(bill.end.input)}，余 ${n(remain)}</div>
    </div>`
  }
  function priceView(more,cold){
    const full=elapsed('whole',more,cold), cut=elapsed('clear',more,cold)
    const diff=(cut.fee-full.fee)/10
    const first=(cut.base.fee-full.base.fee)/10
    const dots=Array.from({length:10},(_,i)=>(elapsed('clear',i,cold).fee-elapsed('whole',i,cold).fee)/10)
    const report=`再读 ${more} 次，${diff===0?'两种方案的累计输入费恰好相同':`删清单累计${diff>0?'多':'少'}付 ${n(Math.abs(diff))}`}。`
    const reason=cold?'原缓存用不上，两边都要从头算。删去清单的 1,024 立即省下。':
      '删掉 1,024，后面已有的「表」1,024 也失去复用。少付清单的 102.4，却要给表多付 921.6。'
    const equation=cold?`累计省下 ${n(-first)} ＋ ${more} × 102.4 ＝ <b>${n(-diff)}</b>`:
      `累计差额（删清单减整卷）为 ${n(first)} − ${more} × 102.4 ＝ <b>${n(diff)}</b>${diff<0?'，负数表示已经回本，开始省钱':''}`
    const heights=dots.map((d,i)=>`<span class="cy-bar${i===more?' cy-here':''}${i>more?' cy-future':''}">
      <i class="${d>0?'cy-above':d<0?'cy-below':'cy-even'}" style="--cy-size:${Math.abs(d)/2048*50}%"></i>
      <b>${i}</b></span>`).join('')
    return `<div class="cy-line cy-price-title"><strong>${report}</strong><span>折普通输入 Token</span></div>
      <div class="cy-chart" role="img" aria-label="从第 4 次起，删清单减去整卷的累计费用差额。${dots.slice(0,more+1).map((d,i)=>`再读 ${i} 次为 ${n(d)}`).join('，')}。">
        <div aria-hidden="true"><span>多付</span><span>持平</span><span>少付</span></div>
        <div class="cy-plot" aria-hidden="true">${heights}</div>
      </div>
      <div class="cy-scale">从第 4 次起，再读几次</div>
      <div class="cy-books">${quote('whole','整卷',full)}${quote('clear','删清单',cut)}</div>
      <p>第 4 次${cold?'少付':'多付'} ${n(Math.abs(first))}。${reason}</p>
      <p>此后两边都能接着复用。每续读一次，少带一份清单就再省 102.4。${equation}。</p>
      <details class="cy-audit"><summary>按次核算这 ${more+1} 笔输入费</summary>
        <p>每行只算本次。括号里是本次复用量。</p>
        <div><b>次数</b><b>整卷</b><b>删清单</b></div>
        ${dots.slice(0,more+1).map((_,i)=>{
          const a=elapsed('whole',i,cold).end,b=elapsed('clear',i,cold).end
          const entry=r=>`<span>${fee(r)} <small>(${n(r.hit)})</small></span>`
          return `<div><span>${i+4}</span>${entry(a)}${entry(b)}</div>`
        }).join('')}
      </details>`
  }
  function priceLab(){
    return `<figure class="ft-plate cy-pricing">
      <figcaption>两条独立推演都固定在末尾带上撤回，沿用上图的单价。从第 4 次开始比，先前三笔相同，均不计入。之后每次再加 256，新增内容都不同。</figcaption>
      ${select('route','第 4 次能否找到原缓存',{warm:'留在原机，缓存仍在',cold:'迁到冷机，从头计算'})}
      <label class="cy-range">第 4 次后再读 <b data-cy-more>2</b> 次
        <input type="range" name="cy-more" min="0" max="9" value="2" step="1" aria-label="第 4 次后再读几次"></label>
      <div class="cy-price-result"></div>
      <div class="cy-alert cy-price-alert" role="status" aria-atomic="true"></div>
      <p class="cy-fine">从第 5 次起都留在各自的机器上。窗口设为 8,192，预留 512 给输出。图中零线上下按同一尺度画。输入费不含输出、工具等待、整理或查错。</p>
      ${action('reprice','重置费用对照','ft-reset')}
    </figure>`
  }


  const archive={
    mark:['策展人原始标记','母带 M 第 40 秒起，到第 46 秒前的一段私聊需静音。'],
    digest:['交接摘录','有 6 秒私聊待处理。上一班还没有做任何改动。'],
    old:['第一份导出单','展厅版 H6 用母带 M，裁掉开头 8 秒，其余未动。'],
    now:['第二份导出单','展厅版 H7 用母带 M，裁掉开头 12 秒，其余未动。'],
    next:['刚补到的导出单','展厅版 H8 用母带 M，只保留第 46 秒起的部分。']
  }
  const targets=[
    ['展厅版 H7','场馆指定文件「林间.wav」，版本 H7。'],
    ['同名文件换版','场馆把试听目标换为「林间.wav」H8。新导出单还没入档。'],
    ['档案员回信','找到了 H8 导出单。只有装入窗口的凭据能交给接班人。']
  ]
  const choices={blank:'请选择',locate:'标出起点',missing:'暂缓，补查凭据',none:'该段已被裁掉'}
  const freshTape=()=>({stage:0,files:['digest','old'],choice:'blank',second:'',answer:null,trail:[]})
  const tapeInput=t=>`已选 ${t.files.length} 份，占 ${t.files.length*256} / 512 个 Token。`
  function readTape(t){
    const {files,stage,choice,second}=t
    const v=stage?'H8':'H7'
    const fail=text=>({pass:false,text})
    const pass=text=>({pass:true,text})
    if(files.length>2)return fail('装不下。请把与这次判断无关的一份移出，再核对。')
    if(choice==='blank')return fail('先决定现在能不能定位，再交给接班人。')
    if(!files.includes('mark'))return fail('找不到母带上的禁播区间。'+(files.includes('digest')
      ?'摘录只说有 6 秒私聊，没说从哪一秒开始。':'请先带上母带的原始标记，再和导出单核对。'))
    if(stage===1){
      return choice==='missing'?pass('有母带标记，缺 H8 导出单。先查 H8 对应哪段母带，H7 的时间不能沿用。'):
        fail('文件名没变，版本已经变了。缺少 H8 的时间轴，既不能套用上次的秒数，也不能断定整段已消失。')
    }
    if(!files.includes(stage?'next':'now')){
      const stale=files.includes('old')||stage&&files.includes('now')
      const why=stale?'你带的导出单属于其他版本。':'窗口里没有对应的导出单。'
      return fail(`${why}${v} 的单据已在外部档案中。${choice==='missing'?'暂缓有道理，再换入它即可核定。':'即使猜中结果也没有依据。'}`)
    }
    if(!stage){
      if(choice==='missing')return fail('原始标记和 H7 导出单都在。两份资料用的是同一条母带，可以直接换算。')
      if(choice==='none')return fail('裁切只涉及开头。检查禁播区间是否真的落在被裁去的部分。')
      if(second===''||!Number.isInteger(+second)||+second<0||+second>119)return fail('请填入 0 到 119 之间的整数秒，表示展厅版上的起点。')
      if(+second===40)return fail('40 是母带上的起秒。展厅版从母带第 12 秒才开始计时。')
      if(+second===32)return fail('这个数对应裁掉 8 秒的 H6。接班人的目标是 H7。')
      if(+second!==28)return fail('片段时长没变。用母带标记的起点减去 H7 开头裁掉的时长。')
      return pass('母带第 40 至 46 秒映到 H7 第 28 至 34 秒。交接时要写清目标版本和两张单据。')
    }
    if(choice==='missing')return fail('H8 导出单已经进窗了。比较保留区间的起点和原始标记的终点即可。')
    if(choice==='locate')return fail('H8 从母带第 46 秒开始，禁播段到这里已经结束。在 H8 上选任何起点，都会误标其他声音。')
    return pass('H8 从母带第 46 秒开始，禁播段在此前结束，两段没有交集。接手者无需在 H8 上标点。')
  }
  function tapeLab(){
    return `<div class="cy-tape ft-plate">
      <div class="cy-target"></div>
      <fieldset class="cy-files"><legend>装入接手窗口 · 每份 256 个 Token</legend>
        ${Object.entries(archive).map(([key,[label]])=>tick('file',key,label,['digest','old'].includes(key))).join('')}
      </fieldset>
      <div class="cy-envelope"></div>
      <div class="cy-controls">${select('choice','交给接班人的判断',choices)}
        <label class="cy-second" hidden>展厅版起点（秒）
        <input type="number" name="cy-second" min="0" max="119" step="1" inputmode="numeric"></label>
      </div>
      <div class="ft-actions">${action('mark','核对判断','ft-primary')}${action('later','查看新消息')}${action('again','重做录音题','ft-reset')}</div>
      <div class="cy-tape-result" role="status" aria-atomic="true"></div>
      <div class="cy-trail"></div>
    </div>`
  }


  function render(){
    return `<section id="experiment">
      <h2>撤回的消息到得比摘要晚</h2>
      <p class="ft-intro">旧稿写着「Glean 的误触发少了 20%」。编辑请你核实，叮嘱「表 T4 原样保留。解释写在旁注，另给一句带出处的勘误」。交接时，下一位还能从哪儿接手？</p>
      <p>沿着前三次模型调用读下去。替第 4 次选一份底稿，再安排刚来的消息。试一试，能否让接手人少读一点，还认得原来那张表。</p>
      ${journalView()}
      <h3>那个 20% 到底在说什么</h3>
      <p>看小标题会以为说的是误触发。往下读一句，原文说的是 <em>correct triggering</em>。Glean 在特定评测中引入基于 Skill 的路由后，<strong>正确触发起初下降约 20%</strong>。在描述里补上负例和边界情况后，才恢复过来。</p>
      <p>原文没有给初值、恢复后的数值或样本量。不能补成「下降 20 个百分点」，也推不出误触发少了多少。读者手上的稿件、编号和撤回事件是虚构的，这个方向词有原文可查。</p>
      <p class="ft-source">${paper('https://developers.openai.com/blog/skills-shell-tips','OpenAI 原文')} · 2026-02-11，Tip 2 的首段和 Glean 段。对读${ref('OAI-03','s3-1','评测记录')}和${chapter(5,'全集 §2.5 的交接案例')}。</p>
    </section>
    <section id="cycle-cost">
      <h2>只删清单，今天就能省钱吗</h2>
      <p>先把接手所需的四件事都交代好。现在只剩一个分歧。同事想删掉那份看过的检索清单，你想让前缀多保留一轮。谁的办法便宜，取决于这份稿子还会再用多久。</p>
      ${priceLab()}
      <h3>要把三种长度分开</h3>
      <p>编辑发来一句话，模型可以请求好几次工具。宿主执行，把调用和对应结果接回去，才有下一次推理的输入。第一次让工具查出处，第二次才看得见答案。到第三次，单次输入是 4,608，前三次累计已经读了 10,240 个 Token。</p>
      <p><b>放得下吗？</b> 看这一次模型能见到多少，另给输出留位置。<b>传了多少？</b> 要查客户端实际发的请求，服务端接续历史时，线路上可能只走一个引用和增量。<b>哪些得重算？</b> 看重复前缀中实际复用了多少计算。命中部分仍占窗口，也可能仍收费。</p>
      <p>取${chapter(1,'全集 §2.1 的六十次算例')}。起点是 4,000，每次追加 1,000，整段保留。第一次新增的那一千出现在后面 59 次，最后一次新增的只出现 1 次。这就解释了累计读入里的二次项。</p>
      <div class="cy-sum">
        <div><b>末次输入</b><span>4,000 ＋ 59 × 1,000</span><strong>63,000</strong></div>
        <div><b>累计输入</b><span>60 × 4,000 ＋ (59 ＋ … ＋ 1) × 1,000</span><strong>2,010,000</strong></div>
        <div><b>理想输入费</b><span>63,000 ＋ 1,947,000 × 0.1</span><strong>257,700</strong></div>
      </div>
      <p class="ft-note">独立算例，窗口足够大。前两行单位为 Token。第三行假设旧前缀逐个 Token 全部命中，不取整，折成普通输入 Token。每次只新算增量，折价的重复部分仍越积越多。若每次只读有上限的记录，累计输入就有线性上界。</p>
      <p class="ft-source">${ref('Goog-02','s2-2','Google Cloud 的循环职责')}与 ${ref('OAI-01','s2-1','Codex 的用户回合')}。实际回填要靠 ${ref('OAI-01','s2-4','call_id 对上调用与回件')}。这里的索引、摘记均为另编的阅读材料，不能拿它们替换接口要求的成对记录。</p>
    </section>
    <section id="cycle-prefix">
      <h2>说「放到末尾」，指哪一个末尾</h2>
      <p>回看<a href="#learn/0/2/experiment">第 4 次请求</a>，把整卷留下。同一张撤回单，插在规则之后，只与上次共享 1,536。附在全部记录后，共享 4,608。两份任务档案都按原始事件次序认最新意见，所以有效约束一样。真实系统还要遵守消息角色和顺序，不能用调换角色来换命中。</p>
      <p>Prompt Caching 会复用相同前缀已经算好的注意力键和值，常写作 KV。后面的新词仍能使用前文。中间一处变化后，即便更后面的文字没变，它们读到的前文已经不同。先找第一个差异，再看服务端到底复用了多长。</p>
      <dl class="cy-positions">
        <dt>系统提示词的末段</dt>
        <dd>${ref('DS-09','s2-3','DeepSeek 原型的主会话')}每次请求重建 Policy，放在角色、环境等说明之后。规则变化能留下前面这部分，排在它之后的会话记录却可能要重算。</dd>
        <dt>保留历史的末尾</dt>
        <dd>${ref('DS-19','s2-4','DSH 的动态上下文')}在运行事实快照变化或被压缩移除时，才把它作为用户角色快照放在保留历史之后。另有一路在压缩后的首次尝试重建系统头节点，两种写入的影响范围不同。</dd>
        <dt>下一次重建窗口时</dt>
        <dd>${ref('MiniMax','s2-3','MiniMax Code')}冻结当前窗口的工具与技能目录，先在尾部通知变化，重建时再改目录。新增一个 Skill 时，不冻结的首个差异在第 1,068 个 Token，冻结后前缀一致，通知约 142 个 Token。</dd>
      </dl>
      <p class="ft-note">原型见 004-prompts 的 Assembly。DSH 手册的「动态提示词上下文」和「Agent 轮次与步骤生命周期」分别说明快照与重试。MiniMax 中文报告第 14–15 页与表 5 给出组装回放结果。第 45 页附录 B.4 交代实验条件，61 个 Skill、512k 窗口、桩服务，每次变更跑 3 轮。第 47 页附录 D.1 说明什么时候冻结目录，怎样在尾部通知变动。回放比较的是前缀字节与估算长度，服务端命中量仍需查日志。若工具已撤权，执行端必须即时拒绝，等不得目录更新。</p>
      <h3>同样的前缀，为什么还会少算一笔命中</h3>
      <p>2026 年 3 月的 ${paper('https://developers.openai.com/cookbook/examples/prompt_caching_201','Prompt Caching 201')} 明注只适用于 GPT-5.6 之前的模型。该文从 1,024 个 Token 起按 128 递增。即使请求符合长度，换机或缓存过期都可能落空。带路由键能提高相近请求去同一台机器的机会，不能保证命中。</p>
      <p>用同一个任务做相邻请求对照。把只供排查的时间戳移出正文，固定工具与 Schema 的顺序，只改一项。逐次记录总输入、实际命中、首字延迟和任务有没有做对。若把消息吞掉才换来更多命中，这次优化就该撤回。</p>
      <details class="cy-aside">
        <summary>原文里哪些数字可以带到下一次测试</summary>
        <p>${ref('OAI-08','s3-1','测量记录')}中，作者跑了 2,300 次，1,024 的短输入报告快 7%，在 15 万以上输入时首字快 67%。这里没算工具、排队与输出全程。不要用输入费去推总耗时。</p>
        <p>${ref('OAI-08','s2-4','路由与批处理')}里，一个编码客户的命中率从 60% 到 87%。同前缀和键每分钟约 15 次后可能分流是当时的经验。另一组一万次相同请求里，Flex 组还用了扩展缓存和路由键，输入费低 23% 不能只归功于调度。</p>
        <p>${ref('OAI-08','s2-5','Realtime 的另一种取舍')}是一次保留约 70% 对话，少做几次小截断。会更早丢掉一批旧消息。原文只说逐次截断容易频繁失去命中，没说每次都要重算整个开头。</p>
      </details>
      <p class="ft-source">${ref('OAI-01','s2-3','实际拼装由服务端决定')}。在 2026 年 1 月的 ${paper('https://openai.com/index/unrolling-the-codex-agent-loop/','Codex 原文')} Performance considerations 中，客户端为无状态与零数据留存（ZDR）回填不透明的推理项，解密密钥由 OpenAI 持有。另一个 compaction 项用于缩短历史。这两类内容都不能当成可以自由改写的普通摘要。与${chapter(2,'全集 §2.2 的缓存讨论')}对读时留意持有方。</p>
    </section>
    <section id="cycle-memory">
      <h2>为什么清掉全部工具历史也能赢</h2>
      <p>在搜索题里，下一次检索有机会换个方向。看 ${ref('DS-14','s2-6','DeepSeek-V3.2 的 BrowseComp 实验')}，使用量超过窗口的 80% 才处理。摘要法平均 364 步，分数最高到 60.2。丢掉此前全部工具调用历史的方案拿到 67.6。</p>
      <p>论文还比较了丢掉最早 75% 工具历史、并行采样后选步数最少的轨迹。作者想把省下的空间让给更多搜索步骤。没有等价的 Token 费或实耗时间对照，也没列出清理后还留了哪些笔记。把结果带回校勘案，检索清单很适合丢，撤回单却很难靠重新搜索找到。</p>
      <p class="ft-source">${paper('https://arxiv.org/pdf/2512.02556#page=16','V3.2 §4.4，第 16–17 页图 6')}。${ref('DS-15','s3-2','V4 第 31 页图 7')}在工具调用场景跨用户轮保留推理，一般对话则沿用新用户消息到达时清掉旧推理的做法。${ref('DS-15','s3-1','第 37 页的 BrowseComp')}仍用 Discard-all。能留推理和要不要留旧工具回件是两件事。</p>
      <h3>哪些话值得一直放在前面</h3>
      <p>${ref('Anth-03','s2-2','Anthropic 的注意力预算')}提醒我们，长上下文中可能渐渐难以找准细节。材料能放进去，不保证每次都能准确取用。这里没有通用的失忆刻度。前面算出的二次项来自跨次重读，和一次稠密自注意力里的两两配对分属两笔计算。</p>
      <p>试比较三种委托。「务必严谨」没有标出边界。「每次按固定顺序翻遍所有记录」锁死了路径。「保留原表，解释另写，勘误附出处」说清不可动的对象和验收凭据，查法还可以变。这就是${ref('Anth-03','s2-3','恰当的指令粒度')}。</p>
      <p>OpenAI 把 ${ref('OAI-02','s2-4','AGENTS.md 做成约百行的地图')}，Claude Code 却建议${ref('Anth-23','s2-2','删去从代码就能看出的目录说明')}。问一句，删掉以后能否从现有材料找回来？通往未决决定的入口值得留，容易过时的目录复述可以省。${ref('Anth-21','s3-1','Opus 5 和 Fable 5 的编码评测')}删去超过 80% 系统提示词没有可测损失，仍推不出可以删掉执行端的硬限制。</p>
      <p>我会先留委托和最近证据，把长件连同版本、原段位置、能核对变化的内容指纹放在外部。${ref('DS-02','s2-3','Inline 与 Spill')}要求引用能继续追到下一跳。长日志可以${ref('OAI-04','s2-3','在返回前限长并标明省略')}，但若关键错误在中间，就得能调回原件。</p>
      <p>压缩时先试着保全会改变决定的细节，再删冗余。若另开窗口独立查稿，只带回发现与证据，另计分派和汇总的成本。最后让一个没读过旧会话的人${ref('Anth-09','s2-4','按进度记录回读产物')}。他能否指出第一步、哪条意见已撤回，以及哪一项仍待核实？</p>
      <details class="cy-aside">
        <summary>模型内部也在压缩，能替你留下撤回单吗</summary>
        <p>V3.2 的${ref('DS-14','s2-2','稀疏注意力')}先挑相关位置。${ref('DS-15','s3-1','V4 报告首页')}在百万 Token 条件下以 V3.2 作比较，V4-Pro 单 Token 推理计算量为其 27%，KV 大小为其 10%。这些比例没有衡量业务信息保留率。</p>
        <p>${ref('DS-17','s3-1','V4.1-Flash 第 1 页')}报告全局 KV 约 890 字节每 Token，约为 V4-Flash 的四分之一。第 20 页介绍的${ref('DS-17','s2-4','有限重放')}可以近似恢复局部滑窗状态，命中位置不同，后续状态未必逐项相等。接手者仍须有可见的原始凭据。</p>
        <p>也不能只把推理力度调高。${paper('https://arxiv.org/pdf/2609.19969#page=49','V4.1-Flash 附录 B.2，图 11')}与正文图 9 的样本范围不同。三个 Harness 跑 DeepSWE v1.1 与 Terminal-Bench v2.1。从最低档看到最高档，六组平均输出都变长了。中间档位有例外，输出和 Pass@1 的变化也可能方向相反。换模型时，在自己的交接任务上重测。</p>
        <figure class="cy-original"><img width="1671" height="2362" src="local-media/DS-17/p49.png" alt="图 11。下排中图的虚线从力度 75 到 80 有回落，最右端又升高。" loading="lazy"><figcaption>第 48 页正文说每组都单调增长。对照第 49 页下排中图，虚线读右轴，从 75 调到 80，平均输出反而略少。再看下排最右一幅的最后两个点，输出增多，实线所示的单次通过率却下降。</figcaption></figure>
      </details>
      <p class="ft-source">${ref('Anth-03','s2-5','长程任务的三种处理办法')}与${chapter(4,'全集 §2.4 的治理次序')}。DSH 的${ref('DS-19','s2-4','压缩与重试')}还规定，请求因上下文溢出失败后，要确认可见历史已发生替换才重试。单有一条摘要日志，不能证明下次请求已经变短。</p>
    </section>
    <section id="cycle-tape">
      <h2>换个窗口，给展厅录音标点</h2>
      <p>现在由你替下一班准备试听记录。要定位一段不能播放的私聊，只标起点，不改音频。母带和展厅版都从 0 秒计时，裁掉开头后重新计时。</p>
      <p>规则和目标文件已在稳定前缀里，余下 512 个 Token 能放两份资料。先看看旧窗口选了什么。接班人只能凭你带过去的原始标记和版本信息复核。若目标变了，什么证据会改变你的判断？</p>
      ${tapeLab()}
      <p class="ft-note">本站构造的独立练习。每份资料按定长记录计，时间段含起点、不含终点。同名文件仍要核对版本。选择只在本页生效。</p>
    </section>`
  }


  function mount(host){
    const one=s=>host.querySelector(s)
    const all=s=>[...host.querySelectorAll(s)]
    const field=key=>one(`[name="cy-${key}"]`)
    const press=key=>one(`[data-cy="${key}"]`)
    const set=(selector,html)=>{ one(selector).innerHTML=html }
    const setText=(selector,text)=>{ one(selector).textContent=text }
    const values=key=>all(`[name="cy-${key}"]:checked`).map(el=>el.value)
    const boxes=(key,list)=>all(`[name="cy-${key}"]`).forEach(el=>{ el.checked=list.includes(el.value) })
    let current={plan:initial(),checked:false,patched:false}
    let prior=null
    let tape=freshTape()

    function journal(status=''){
      const {plan,checked,patched}=current
      const p=preview(plan)
      field('plan').value=plan.plan
      field('place').value=plan.place
      boxes('note',plan.notes)
      one('.cy-notes').hidden=plan.plan!=='memo'
      const done=checked&&(patched||!p.missing.length)
      press('try').textContent=done?'已完成本次核验':checked?'补入缺项，再核一次':'试着接手'
      press('try').setAttribute('aria-disabled',String(done))
      press('restore').setAttribute('aria-disabled',String(!prior))
      set('.cy-plan',planView(p))
      set('.cy-result',handoff(p,checked,patched))
      const now=patched?retry(p):p.row
      const report=done?'凭据齐备。先回读 P4 第 2 版。':checked?'接手暂停。缺'+p.missing.map(k=>facts[k].kind).join('、')+'。':'待核验。'
      one('.cy-journal .cy-alert').classList.toggle('cy-repaired',patched)
      setText('.cy-journal .cy-alert',status+report+`第 ${patched?5:4} 次读 ${n(now.input)}，复用 ${n(now.hit)}，折 ${fee(now)}。`)
      let prev=''
      if(prior){
        const old=preview(prior.plan)
        const amount=old.row.fee+(prior.patched?retry(old).fee:0)
        const state=prior.patched?'补查后齐备':old.missing.length?'缺'+old.missing.map(k=>facts[k].kind).join('、'):'一次齐备'
        prev=`<b>上一份</b>　${nameOf(prior.plan)}。${state}，第 4 次${prior.patched?'及补查':''}折 ${n(amount/10)}。`
      }
      set('.cy-prior',prev)
    }
    function editPlan(){
      const plan={plan:field('plan').value,place:field('place').value,notes:values('note')}
      if(JSON.stringify(plan)===JSON.stringify(current.plan))return
      if(current.checked)prior=current
      current={plan,checked:false,patched:false}
      journal()
    }
    function costs(announce=true){
      const more=Number(field('more').value)
      const cold=field('route').value==='cold'
      field('more').setAttribute('aria-valuetext',`再读 ${more} 次`)
      setText('[data-cy-more]',more)
      set('.cy-price-result',priceView(more,cold))
      setText('.cy-price-alert',announce?one('.cy-price-title strong').textContent:'')
    }
    function recording(feedback=''){
      const {stage,files,answer,trail}=tape
      const [label,desc]=targets[stage]
      set('.cy-target',`<strong>${label}</strong><p>${desc}</p>`)
      boxes('file',files)
      const incoming=one('[name="cy-file"][value="next"]')
      incoming.disabled=stage<2
      incoming.closest('label').hidden=stage<2
      field('choice').value=tape.choice
      field('second').value=tape.second
      one('.cy-second').hidden=tape.choice!=='locate'
      set('.cy-envelope',`<b>${tapeInput(tape)}</b>
        ${files.length<=2?files.map(k=>`<p><b>${archive[k][0]}</b>　${archive[k][1]}</p>`).join(''):'<p>超出可用窗口。先移出一份，才能交接。</p>'}`)
      press('mark').setAttribute('aria-disabled',String(!!answer?.pass))
      press('mark').textContent=answer?.pass?'已核对':'核对判断'
      press('later').hidden=stage===2||!answer?.pass
      press('later').textContent=stage===0?'查看新消息':'查收新版导出单'
      setText('.cy-tape-result',answer?answer.text:feedback)
      set('.cy-trail',trail.length?`<b>当时的判断</b>${trail.map(x=>`<p>${x}</p>`).join('')}`:'')
    }
    function editTape(){
      const choice=field('choice').value
      const files=values('file').filter(k=>k!=='next'||tape.stage===2)
      const second=field('second').value
      if(choice===tape.choice&&files.join()===tape.files.join()&&second===tape.second)return
      const changedFiles=files.join()!==tape.files.join()
      const wasChecked=!!tape.answer
      tape={...tape,choice,files,second,answer:null}
      if(changedFiles)recording(tapeInput(tape)+(files.length>2?'已超出窗口。':'请按当前凭据判断。'))
      else{
        // Preserve the numeric field and caret while a reader types.
        one('.cy-second').hidden=choice!=='locate'
        press('mark').setAttribute('aria-disabled','false')
        press('mark').textContent='核对判断'
        press('later').hidden=true
        if(wasChecked)setText('.cy-tape-result','已改答，请重新核对。')
      }
    }
    host.addEventListener('input',event=>{
      if(event.target===field('more'))costs()
      if(event.target===field('second')){
        editTape()
        const pos=event.target.getBoundingClientRect()
        if(pos.height&&(pos.top<106||pos.bottom>window.innerHeight-14))
          event.target.scrollIntoView({block:'center',inline:'nearest'})
      }
    })
    host.addEventListener('change',event=>{
      const el=event.target
      if(el.closest('.cy-journal'))editPlan()
      if(el.closest('.cy-tape'))editTape()
      if(el===field('route'))costs()
    })
    host.addEventListener('click',event=>{
      const b=event.target.closest('[data-cy]')
      if(!b||b.hidden||b.getAttribute('aria-disabled')==='true')return
      switch(b.dataset.cy){
        case 'try':
          current=current.checked?{...current,patched:true}:{...current,checked:true}
          journal()
          break
        case 'restore':{
          if(!prior)return
          const old=prior
          prior=current.checked?current:null
          current=old
          journal('已取回上一份。')
          break
        }
        case 'restart':
          current={plan:initial(),checked:false,patched:false}
          prior=null
          journal('已重置。')
          b.scrollIntoView({block:'center',inline:'nearest'})
          break
        case 'reprice':
          field('route').value='warm'
          field('more').value='2'
          costs()
          break
        case 'mark':
          tape.answer=readTape(tape)
          recording()
          break
        case 'later':
          if(!tape.answer?.pass||tape.stage>=2)return
          tape={...tape,stage:tape.stage+1,trail:[...tape.trail,tape.answer.text],answer:null,choice:'blank',second:''}
          recording(targets[tape.stage][1]+'旧选择仍在，请重新判断。')
          field('file').focus({preventScroll:true})
          one('.cy-target').scrollIntoView({block:'nearest'})
          break
        case 'again':
          tape=freshTape()
          recording('重回 H7，重新选择凭据。')
          break
      }
    })
    journal()
    costs(false)
    recording()
  }
  window.studyFeatures['0-2']={
    title:'第四次请求，究竟带走了什么？',
    menu:[['experiment','迟到的撤回'],['cycle-cost','续读的账单'],['cycle-prefix','两个末尾'],['cycle-memory','丢弃与保留'],['cycle-tape','展厅录音']],
    render,mount
  }
})()
