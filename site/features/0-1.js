;(()=>{
  'use strict'

  // A line is a dependency, not a fixed number of agents. Both the draft
  // and the schedule are projections of the same list of reading events.
  const sources = [
    {key:'a', name:'甲', id:'Anth-02', area:'广度研究', minutes:3, headline:'高 90.2%',
      receipt:'内部研究评测，Opus 4 领队与 Sonnet 4 子代理对单个 Opus 4。可按公司分查董事名单，原文未给同预算对照。',
      gap:'比谁高，在哪一组题上高？', loc:'内部广度研究评测'},
    {key:'b', name:'乙', id:'Anth-22', area:'企业实践', minutes:5, headline:'用时约减半',
      receipt:'一位客户比较单主循环与原多 Agent 系统的运行时间。另一个客服示例合并后曾漏问物流送达日。',
      gap:'谁的运行时间缩短，合并后又漏了哪一步？', loc:'客户用时与客服回归测试'}
  ]
  const roles={self:'主笔查', proof:'分查附证', short:'分查报数', off:'略过'}
  const briefs={both:'解释何时分查、何时合并', research:'只核对研究提升幅度', trace:'只有乙，沿引文找到甲'}
  const dispatches={ab:'先甲后乙',ba:'先乙后甲'}
  const startPlan=()=>({scope:'both',a:'proof',b:'short',dispatch:'ab',extra:[]})
  const action=(key,label,cls='',attrs='')=>
    `<button type="button" data-orc="${key}" class="${cls}" ${attrs}>${label}</button>`
  const pick=(key,label,choices,value)=>
    `<select data-orc-field="${key}" aria-label="${label}">${Object.entries(choices).map(([id,name])=>
      `<option value="${id}"${id===value?' selected':''}>${name}</option>`).join('')}</select>`
  const toggle=(key,label,isOn)=>action(key,label,'',`aria-pressed="${isOn}"`)
  const prev=(part,hasHistory)=>action(part+'-back','撤回一步','ft-text',hasHistory?'':'disabled')+
    action(part+'-reset','重来','ft-reset')
  const link=(id,part,label)=>`<a href="#source/${id}/${part}">${label}</a>`

  function timetable(plan){
    const work=[]
    const add=(task,begin,length,label,lane='main')=>{
      const end=begin+length
      work.push({task,begin,end,label,lane})
      return end
    }
    const trace=plan.scope==='trace'
    const rows=sources.map(s=>{
      const way=plan[s.key]
      return {...s,way,needed:s.key==='a'||plan.scope!=='research',hasProof:way==='self'||way==='proof'}
    })
    const [a,b]=rows
    const movable=!trace&&rows.every(s=>s.way==='proof'||s.way==='short')
    function schedule(batch,main){
      for(const row of batch){
        if(row.way==='off'||row.way==='self')continue
        main=add('send-'+row.key,main,1,'派'+row.name)
        row.end=add('read-'+row.key,main,row.minutes-(row.way==='short'?1:0),
          row.name+(row.hasProof?'查证':'报数'),'worker')
      }
      for(const row of batch)if(row.way==='self'){
        main=row.end=add('read-'+row.key,main,row.minutes,'自查'+row.name)
      }
      return Math.max(main,...batch.map(row=>row.end||0))
    }
    let join
    if(trace){
      join=schedule([b],0)
      // There is no first query for A until B returns its source link.
      if(b.hasProof)join=schedule([a],join)
      else{
        a.blocked=true
        a.hasProof=false
      }
    }else{
      // Keep the two receipts in stable columns. Only the dispatcher
      // and the time lines follow the selected order.
      join=schedule(movable&&plan.dispatch==='ba'?[b,a]:rows,0)
    }
    const first=add('draft',join,1,'合稿','write')
    let time=first
    const missing=()=>rows.filter(s=>s.needed&&!s.hasProof)
    const canFix=()=>missing().filter(s=>!s.blocked||b.hasProof)
    const early=missing().map(s=>s.name)
    for(const key of plan.extra){
      const row=canFix().find(s=>s.key===key)
      if(!row)continue
      row.recovered=true
      row.hasProof=true
      time=add('reread-'+key,time,row.minutes,'补读'+row.name)
      time=add('revise-'+key,time,1,'改稿','write')
    }
    return {rows,display:trace?[b,a]:rows,trace,movable,work,join,first,early,missing:missing(),canFix:canFix(),time,
      windows:work.filter(w=>w.lane==='worker').length,
      effort:work.reduce((sum,w)=>sum+w.end-w.begin,0)}
  }

  function result(run){
    if(run.missing.length)return '还缺'+run.missing.map(s=>s.name).join('、')+'的证据'
    return run.time>7?'证据齐了，晚了 '+(run.time-7)+' 分钟':'证据齐了，按时交稿'
  }

  // SVG holds only paths. All labels, timings, choices and receipts remain
  // readable HTML when the diagram shrinks or is read by a screen reader.
  function forks(run,incoming){
    if(run.trace&&incoming){
      return `<svg class="orc-fork" viewBox="0 0 400 36" preserveAspectRatio="none" aria-hidden="true">
        <path class="orc-wire ${run.rows[0].blocked?'orc-off':''}" vector-effect="non-scaling-stroke"
          d="M100 36V26Q100 10 120 10H280Q300 10 300 23V33M292 24L300 33 308 24"/>
      </svg>`
    }
    return `<svg class="orc-fork" viewBox="0 0 400 36" preserveAspectRatio="none" aria-hidden="true">
      ${run.display.map((s,i)=>{
        const x=i?300:100
        const d=incoming?`M200 0 V4 Q200 12 ${i?211:189} 12 H${i?280:120} Q${x} 12 ${x} 27 V36`:
          `M${x} 0 V8 Q${x} 23 ${i?280:120} 23 H${i?211:189} Q200 23 200 31 V36`
        return `<path d="${d}" class="orc-wire orc-${s.blocked?'off':s.way}" vector-effect="non-scaling-stroke"/>`
      }).join('')}
    </svg>`
  }

  // The receiving copy keeps the marked paragraph, a torn strip with just
  // the headline, or no text at all. The principal can read in place.
  function slip(way){
    const paper='<path class="orc-paper" d="M0 0H41L53 12V62H0Z"/><path class="orc-ink" d="M41 0V12H53M7 10H28M7 16H34M7 48H44M7 54H28"/>'
    const paragraph='<path class="orc-tint" d="M5 23H48V41H5Z"/><path class="orc-ink" d="M10 29H41M10 35H31"/>'
    const excerpt='<path class="orc-stub" d="M0 19H53V42L48 39L43 42L38 39L33 42L28 39L23 42L18 39L13 42L8 39L3 42L0 40Z"/><path class="orc-ink" d="M8 27H44M8 33H31"/>'
    const ghost='<path class="orc-muted" stroke-dasharray="4 3" d="M0 0H41L53 12V62H0Z"/>'
    const arrow='<path class="orc-ink" d="M68 37H93M87 31L93 37 87 43"/>'
    const original='<g transform="translate(8 5)">'+paper+paragraph+'</g>'
    const glass='<circle class="orc-glass" cx="91" cy="37" r="22"/><circle class="orc-paper" cx="91" cy="37" r="17"/><path class="orc-glass" d="M105 54L110 49L125 64L120 69Z"/><path class="orc-ink" stroke-width="2" d="M79 33H103M79 40H98"/>'
    if(way==='self')return '<svg class="orc-slip" viewBox="0 0 164 74" aria-hidden="true"><g transform="translate(41 5)">'+paper+paragraph+'</g>'+glass+'</svg>'
    const copy=way==='proof'?paper+paragraph:way==='short'?ghost+excerpt:ghost
    return '<svg class="orc-slip" viewBox="0 0 164 74" aria-hidden="true">'+original+
      (way==='off'?'<path class="orc-cross" d="M75 31L87 43M75 43L87 31"/>':arrow)+
      '<g transform="translate(102 5)">'+copy+'</g></svg>'
  }

  function sourceLeaf(row){
    const sign=row.blocked?'初稿缺链接，未启动':row.way==='off'?'未接入':row.way==='short'?'只回数字':'原段与口径'
    const role=row.blocked?'off':row.way
    return `<div class="orc-leaf" data-role="${role}">
      <span class="orc-source">${row.name} · ${row.blocked?'待定位':row.id}</span>
      ${slip(role)}
      <strong>${row.area}</strong>
      <span class="orc-number">${row.blocked?'待查':row.headline}</span>
      ${pick(row.key,row.name+' · '+row.area+'的取证安排',roles,row.way)}
      <span class="orc-mark">${row.end?'第 '+row.end+' 分钟':''} ${sign}</span>
    </div>`
  }

  function chart(run){
    return `<div class="orc-clock" aria-label="各项工作起止分钟">
      ${run.work.map(w=>`<div class="orc-row" data-job="${w.task}">
        <span>${w.label}</span>
        <span class="orc-axis" aria-hidden="true" style="--units:${run.time}">
          <i class="orc-bar orc-${w.lane}" style="left:${100*w.begin/run.time}%;width:${100*(w.end-w.begin)/run.time}%"></i>
        </span>
        <span>${w.begin}–${w.end} 分</span>
      </div>`).join('')}
    </div>`
  }

  function receipts(run){
    return run.display.map(row=>{
      let text
      if(row.hasProof)text=row.receipt+' '+link(row.id,'s3-1',row.loc)
      else if(row.blocked)text=run.rows[1].hasProof?'现在拿到了引文，可以按链接补查。':'乙没交回链接，暂时找不到甲。'
      else if(row.way==='off')text='本次没有查这份材料。'
      else text='只收到「'+row.headline+'」。'+row.gap
      if(run.trace&&row.key==='b'&&row.hasProof)text+='<br>'+link('Anth-22','s3-3','乙引用的研究系统 · 展开看第 3 项')
      return `<div data-receipt="${row.key}"><b>${row.name}${row.recovered?' · 补回':''}${row.needed?'':' · 非必需'}</b>
        <span>${text}</span></div>`
    }).join('')
  }

  function draft(plan,run){
    if(run.trace){
      if(!run.rows[1].hasProof)return '先补读乙，找回引文。给甲再加一个人，也得等这条链接。'
      if(!run.rows[0].hasProof)return '链接到了，引用的研究还缺比较依据。沿这条链接读回甲的原段，才能解释两种场景。'
      return '乙明确保留了甲的研究场景。这里要先读乙再读甲，光是读原段就得 5 + 3 分钟。要按时交稿，可以预先拿齐两篇原件，或另约截稿时间。'
    }
    if(!run.missing.length){
      if(plan.scope==='research')return '可以写「多 Agent 在这组内部研究题上比单个 Opus 4 表现高 90.2%」。这句话不需要乙。'
      return '可以写「互不依赖的来源可以分头查。涉及同一位用户的连续承诺，可以试着合并决策，再测有没有漏查」。两个数字衡量的东西不同。'
    }
    const [a,b]=run.rows
    if(!a.hasProof&&!b.hasProof&&plan.scope==='both')return '暂缓下结论。既缺研究评测的对照，也不知道另一项提速发生在哪里。'
    if(!a.hasProof)return '先别写「高 90.2%」。还缺研究组和对照组各用了什么模型。'
    return '研究结果可以引用。还不能建议客服合并，得先查提速的适用范围和合并的代价。'
  }

  const totals=run=>`第 ${run.time} 分钟 · 总工时 ${run.effort} 分钟 · 另开 ${run.windows} 个窗口`
  function comparison(previous,plan,run){
    if(!previous)return '两支都分出去时，可以换个顺序派单。能让最后一份证据早到吗？'
    const last=timetable(previous)
    const setup=[briefs[previous.scope],'甲'+roles[previous.a],'乙'+roles[previous.b]]
    if(last.movable)setup.push(dispatches[previous.dispatch])
    if(previous.extra.length)setup.push('补读'+previous.extra.map(k=>k==='a'?'甲':'乙').join('、'))
    const diff=(n,label,unit)=>label+(n===0?'不变':(n>0?'多':'少')+' '+Math.abs(n)+' '+unit)
    const changed=previous.scope!==plan.scope
    const swap=last.movable&&run.movable&&previous.dispatch!==plan.dispatch
    const why=swap?
      `甲从第 ${last.rows[0].end} 分钟改在第 ${run.rows[0].end} 分钟回件，乙从第 ${last.rows[1].end} 分钟改在第 ${run.rows[1].end} 分钟回件。主笔派完单后等了 ${run.join-2} 分钟，原先等 ${last.join-2} 分钟。`:
      changed?'任务书已换，先看这一轮需要哪几份证据。':''
    return `<div data-previous-plan><b>上次 · ${setup.join(' · ')}</b>
      <span>${totals(last)}。${result(last)}。</span></div>
      <div data-plan-delta>${why}${changed?'':diff(run.time-last.time,'用时','分钟')+'，'+diff(run.effort-last.effort,'总工时','分钟')+'，'+diff(run.windows-last.windows,'窗口','个')+'。'}</div>`
  }

  function planView(plan,previous,canBack=false){
    const run=timetable(plan)
    const late=run.time>7
    const fix=run.canFix.map(row=>action('fix-'+row.key,'主笔补读'+row.name+'并改稿','ft-primary')).join('')
    return `<div class="orc-root">
      <span>任务书 · 限时 7 分钟</span>
      ${pick('scope','切换交稿要求',briefs,plan.scope)}
    </div>
    ${run.trace?'<div class="orc-trace">手里仅有乙。要核对它引用的研究，先等乙带回原文链接，才能启动甲。图上画的是初稿分工。</div>':''}
    ${forks(run,true)}
    <div class="orc-branches">${run.display.map(sourceLeaf).join('')}</div>
    ${forks(run,false)}
    ${run.movable?`<label class="orc-dispatch">派单顺序 ${pick('dispatch','派单顺序',dispatches,plan.dispatch)} <span>每派一份用 1 分钟</span></label>`:''}
    <div class="orc-join">
      <b>${run.join?'第 '+run.join+' 分钟合流':'没有回件'}</b>
      <span>${run.join?'主笔收齐已启动的回件，写 1 分钟':'主笔用 1 分钟记录缺项'}</span>
    </div>
    ${plan.extra.length?`<div class="orc-repairs">第 ${run.first} 分钟退回初稿，缺${run.early.join('、')}。主笔依次补读${plan.extra.map(k=>k==='a'?'甲':'乙').join('、')}，每次补读后改稿。</div>`:''}
    <div class="orc-ruling" data-valid="${!run.missing.length}" data-late="${late}">
      <strong data-result>${result(run)}</strong>
      <span data-time="${run.time}">${totals(run)}</span>
    </div>
    <div class="orc-diff">${comparison(previous,plan,run)}</div>
    <div class="orc-evidence">${receipts(run)}</div>
    <div class="orc-draft">${draft(plan,run)}</div>
    <div class="ft-actions">${fix}${prev('plan',canBack)}</div>
    <div class="orc-scale"><b>谁在等谁</b><span>每格 1 分钟 · 同一列同时进行</span></div>
    ${chart(run)}
    <div class="orc-timing">${run.trace?'本例假设乙查完才回传链接，不能中途报地址。甲在这之后才能开始，派单每支另花 1 分钟。':'主笔逐件派单，每支花 1 分钟。分查者收到就开工，主笔派完再自己读。'}甲查原段要 3 分钟，乙要 5 分钟。只报数各少 1 分钟。每版写 1 分钟。</div>
    <div class="orc-timing">取证图中，实线带证，虚线只报数，点线未查。总工时把每个人实际干活的分钟相加，不计等待。补读从退稿时接着算。只换派单顺序会重演相同的补读，改分工或任务书则从头试排。</div>`
  }

  function opening(){
    return `<section id="experiment">
      <h2>两篇原文，能合成一句建议吗？</h2>
      <p class="ft-intro">Anthropic 在一篇文章里说，分头查资料的系统在研究评测中表现高了 90.2%。另一篇却说，一位客户把几个专家合回去，系统用时约减半。你要为同时做研究和客服的团队写一句建议。</p>
      <p>主笔只有七分钟。试着改两条线上的分工，给每个数字带回出处、比较对象和限制。<strong>第一版正好赶上了，为什么还得退稿？</strong></p>
      <figure class="orc-plan" aria-label="限时合稿推演">
        <figcaption>教学推演 · 数字取自原文，时间和分工由本例设定。</figcaption>
        <div data-board="plan">${planView(startPlan())}</div>
        <div class="orc-reader" role="status" aria-atomic="true" data-announce="plan"></div>
      </figure>
      <p>让两支都附证，调换派单顺序。再把一支交给主笔自己查，看看能否用更少工时按时交稿。把任务书改成只核一个数，可以省掉哪一支？最后试试「只有乙，沿引文找到甲」。<strong>同样两份原件，这次还能赶上吗？</strong></p>
      <p>真正委派时，给查乙的人一句完整的话就够了。「用 Anth-22 原文核对合并的后果，交回客户范围、衡量指标和一个回归例子，逐条附段落。只做取证，别改总稿。」目标、来源、输出和边界都在里面。原件很长，就交回能打开的路径和定位。</p>
      <p class="ft-source">${link('Anth-02','s2-3','Anth-02 · 委派与工作量')}　${link('OAI-14','s2-2','OAI-14 · 独立分工与共同写入')}　<a href="#learn/0/1/sec-1-5">全集 §1.5</a></p>
    </section>`
  }


  function control(){
    return `<section id="flow-control">
      <h2>两个窗口同时动，谁在决定下一步？</h2>
      <p>把刚才的工作往前倒一点。两份文件的地址都在目录里，程序同时取回、核对文件名和份数就行。即便打开了两个窗口，也还没有哪一步需要模型判断。</p>
      <figure class="orc-atom">
        <div class="orc-tools">
          <div><b>检索</b><span>找到提到提速的段落</span></div>
          <div><b>工具</b><span>按行号读原件</span></div>
          <div><b>记忆</b><span>取回约定的比较口径</span></div>
        </div>
        <svg viewBox="0 0 300 35" preserveAspectRatio="none" aria-hidden="true">
          <path d="M50 0Q50 17 69 17H131Q150 17 150 35M150 0V35M250 0Q250 17 231 17H169Q150 17 150 35" vector-effect="non-scaling-stroke"/>
        </svg>
        <div class="orc-model">模型读这几段，写一句带限定的转述</div>
        <figcaption>增强型 LLM。给模型接上合用的能力。材料已备齐时，一次调用就能写出这句话。</figcaption>
      </figure>
      <p>假设找回来的段落只写着「用时约减半」。谁发现还差一个比较对象，又是谁决定去哪里补？沿这两个问题，就能分清常用的三种做法。</p>
      <dl class="orc-patterns">
        <dt>预先写好路径<span>固定工作流</span></dt>
        <dd>程序让模型抽取「对象、指标、原段」。对象为空，就再取相邻两段，仍空则标待核。路径和退路在运行前就定好了，哪怕中间调了几次模型。</dd>
        <dt>看过结果再追问<span>自主 Agent</span></dt>
        <dd>模型读到「一位客户」后，决定追查被合并的流程。看到订单查询记录，再找送达日的缺口。每次看工具实际返回的内容，再决定继续、向人澄清或停下。这种观察与行动循环常叫 ReAct。路径越长，误读越容易累积。</dd>
        <dt>临时把分工写成程序<span>动态工作流</span></dt>
        <dd>模型发现有多个互不依赖的案例，现场写出分查脚本。程序按脚本派发，等各支交回，再让主笔综合。Anth-25 的 Claude Code 用 <code>agent()</code>、<code>parallel()</code> 和 <code>pipeline()</code> 组合这些步骤。</dd>
      </dl>
      <p>一条固定流程里也能留出一段开放调查。模型可以选线索，外围程序（Harness）负责限制费用、轮数和写入权限。缺证就交待查清单，涉及发布再请人验收。</p>
      <details class="orc-more">
        <summary>按哪一步最难，选出更具体的编排</summary>
        <dl class="orc-gloss">
          <dt>对象固定，还是查到一半才知道分几路？</dt>
          <dd>原件清单固定，用顺序链检查格式，能独立读的并行取回。不同文种走不同抽取器叫路由，记得测错分。把同一个争议交给几人独立判断再投票，能减少偶然失误，挡不住共同的偏见。</dd>
          <dd>子问题随发现增加，让协调者拆题、分派并收回结果。多级拆解每层都要重新交代任务。只有下层本身还需独立拆题，才值得再加一层。</dd>
          <dt>候选多，还是一稿反复改？</dt>
          <dd>先约定什么算合格。有硬条件就生成后过滤，难打绝对分可以做两两比较。改同一稿时让独立评审回原段指出哪一句失实，作者再修。有明确改善才继续循环，预先设好停止点。</dd>
          <dt>谁能代表系统给用户答复？</dt>
          <dd>委派取证时，主线保留对话。只有接手者得直接和用户谈，才考虑交接整段会话。若多位专家能互相转交，还得约束何时结束、谁汇总，避免转来转去没人收尾。</dd>
        </dl>
      </details>
      <p class="ft-source">${link('Anth-01','s2-2','Anth-01 · 增强与五种工作流')}　${link('Goog-01','s2-4','Goog-01 · 预设并行与动态协调')}　${link('Anth-25','s2-4','Anth-25 · 图 C 的六种组合')}</p>
    </section>`
  }

  // A worker can return either a reusable observation or a verdict
  // bound to the deadline at dispatch. Only the main loop gets new turns.
  const days={4:'周四',5:'周五',6:'周六'}
  const due=6, eta=5
  const startCase=()=>({lookup:'',order:null,route:'',shipment:null,deadline:null,retry:false})
  const tracking='运单 27'
  function stepCase(s,key){
    if(!s.lookup){
      if(!['together','order'].includes(key))return s
      return {...s,lookup:key,order:tracking}
    }
    if(!s.route){
      if(!['verdict','date','skip'].includes(key))return s
      // The query is issued now, but the receipt returns AFTER the next
      // customer turn. Both query paths read the same simulated carrier.
      return {...s,route:key}
    }
    if(!s.deadline&&/^day-[456]$/.test(key)){
      let shipment=null
      if(s.route==='date')shipment={id:s.order,eta}
      if(s.route==='verdict')shipment={id:s.order,due,onTime:eta<=due}
      return {...s,deadline:Number(key.slice(-1)),shipment}
    }
    if(key==='retry'&&s.deadline&&!caseAnswer(s).ready){
      return {...s,shipment:{id:s.order,eta},retry:true}
    }
    return s
  }

  function caseAnswer(s){
    if(!s.deadline)return {ready:false}
    const who=days[s.deadline]
    const proof=s.shipment
    if(!proof||proof.id!==s.order)return {
      ready:false,line:'已经出库，应该赶得上。',
      reason:'出库只证明货离开了仓库。还没有这张运单的预计送达日，不能判断能否赶上'+who+'。'
    }
    if(proof.eta==null&&proof.due!==s.deadline)return {
      ready:false,line:'预计能赶上'+days[proof.due]+'，可以等。',
      reason:'接手者按'+days[proof.due]+'判断，现在要核对的是'+who+'。即使结论碰巧相同，这份回件也无法证明。'
    }
    const byDate=proof.eta!=null
    const meets=byDate?proof.eta<=s.deadline:proof.onTime
    const basis=byDate?'物流预计'+days[proof.eta]+'送到，':'物流预计'
    const line=basis+(meets?'能赶上'+who+'，可以等。':'赶不上'+who+'。需要我先查自取地点吗？')+'订单未改动。'
    let reason='原判断带着运单号和相同的期限。这次只问能不能赶上，已有足够依据。'
    if(byDate){
      const d=proof.eta-s.deadline
      const diff=d===0?'刚好压线，按约定当天算赶上':d>0?'比新期限晚 '+d+' 天':'比期限早 '+Math.abs(d)+' 天'
      reason=(s.retry?'沿用原订单和运单号，只补查物流。':'用原日期对照最新要求。')+
        days[proof.eta]+diff+'。物流给的是预计日期，不能保证送达。'
    }
    return {ready:true,line,reason}
  }

  const caseEvent=(role,actor,text)=>
    `<li class="orc-event orc-${role}"><b>${actor}</b><span>${text}</span></li>`

  function caseView(s,back){
    const log=[caseEvent('human','客户','最晚周六能到，我就等。晚了先问我要不要查自取，别替我改订单。')]
    let prompt='手上只有订单号。先问谁？'
    let moves=action('together','同时查订单和物流')+action('order','先查订单')
    if(s.lookup){
      if(s.lookup==='together')log.push(caseEvent('tool','物流退回','请求里没有运单号，查不到记录。两次查询同时发出，后一份输入还没到手。'))
      log.push(caseEvent('tool','订单返回','已出库，'+s.order+'。订单里没有送达日期。'))
      prompt='已经有运单号。下一步由谁判断能否赶上？'
      moves=action('verdict','请物流代判能否赶上')+action('date','只取送达日，主线判断')+action('skip','凭订单拟答')
    }
    if(s.route){
      const request=s.route==='skip'?'根据出库状态起草，没去查物流。':
        s.order+'。'+(s.route==='date'?'请回传预计送达日期。':'最晚周六能到吗？只回判断。')
      log.push(caseEvent('model',s.route==='skip'?'主线':'发给物流',request))
      prompt='回复还没发，客户又来一条消息。选一句接着走。'
      moves=action('day-4','「改到周四，其他照旧」')+action('day-5','「最晚周五」')+action('day-6','「还是周六」')
    }
    const verdict=caseAnswer(s)
    if(s.deadline){
      log.push(caseEvent('human','客户补充',s.deadline===due?'还是周六，其他照旧。':'改成'+days[s.deadline]+'当天或更早，其他照旧。'))
      if(s.route==='verdict')log.push(caseEvent('tool','物流回件',s.order+'，按周六的要求，预计赶得上。'))
      if(s.route==='date'||s.retry)log.push(caseEvent('tool',s.retry?'补查物流':'物流回件',s.order+'，预计周五送达。'))
      prompt=verdict.ready?'这份拟答有依据':'这份拟答被拦下了'
      moves=verdict.ready?'':action('retry',s.route==='skip'?'补查物流日期':'追回原始日期','ft-primary')
    }
    return `<ol class="orc-history">${log.join('')}</ol>
      <div class="orc-case-end">
        <b data-case-ready="${verdict.ready}">${prompt}</b>
        ${s.deadline?`<div class="orc-quote">「${verdict.line}」</div><div class="orc-eval">${verdict.reason}</div>`:''}
      </div>
      <div class="ft-actions">${moves}${prev('case',back)}</div>`
  }

  function promise(){
    return `<section id="flow-promise">
      <h2>客户改口之前，物流已经接单了</h2>
      <p>把分查原件的办法搬到客服。订单和物流看起来也像两份各自独立的资料。现在你来接这笔咨询。试一次同时查，再试把判断交给物流。</p>
      <figure class="orc-case" aria-label="订单与物流跨轮回放">
        <figcaption>教学对话 · 运单、日期和改口均为假设。只核对拟答，不会发送或修改订单。</figcaption>
        <div data-board="case">${caseView(startCase(),false)}</div>
        <div class="orc-reader" role="status" aria-atomic="true" data-announce="case"></div>
      </figure>
      <p>这里有两种依赖。<strong>物流要等订单给它运单号，答复要等最新期限和物流证据都到手。</strong>运单号没变，可以沿用。旧期限下的「能到」却未必还能用。如果回件只说「最晚周六能到」，周五到和周六到都符合。客户改成最晚周五，两种情况的答案就不同了。</p>
      <p>一个主循环也可以同时调用好几个工具。确实需要专人读长物流记录时，让它交回运单号、日期和出处，主线继续接收用户的新消息。只有查订单的人自己回答、漏掉物流，减少交接反而会藏住错误。</p>
      <p class="ft-source">${link('Anth-22','s2-3','Anth-22 · 主循环与按需加载')}　${link('Anth-22','s2-4','折叠步骤')}　${link('Anth-22','s3-1','物流回归案例')}</p>
    </section>`
  }


  function readings(){
    return `<section id="flow-evidence">
      <h2>同一家公司的两篇文章，为什么都成立？</h2>
      <p>看每多开一个窗口，系统得到了什么，又要在交接处重新说一遍什么。</p>
      <div class="orc-edition">
        <div><span>2025.06</span>${link('Anth-02','s3-1','Anth-02')}</div>
        <div>
          <b>每多查一家公司，就可能多找全一组董事</b>
          <p>在标普 500 信息技术板块找全各家公司董事，甲公司的噪声不必塞进乙的检索历史。每支反复搜索，带回可查的名单。主研究员比较缺口、决定是否再查，最后定位引文。</p>
          <p>作者报告，Opus 4 协调、Sonnet 4 分查的系统，在内部研究评测中比单个 Opus 4 表现高 <b>90.2%</b>。董事名单是其中的例子。原文未给评测规模、绝对分和等预算对照，不能换算成所有任务的成功率增幅。</p>
        </div>
      </div>
      <div class="orc-edition">
        <div><span>2026.10</span>${link('Anth-22','s3-1','Anth-22')}</div>
        <div>
          <b>每多转一次手，就要再解释一次先前的承诺</b>
          <p>把计费、订单、物流部门照搬成常驻专家，容易丢上下文。各自评测都能过，端到端却可能失手。一位客户把多 Agent 系统与单主循环对照，后者<b>用时约减半</b>。</p>
          <p>同篇另一个客服示例提速后，两次运行有一次没去问送达日。这个样本能戳破「跑通一次就够了」，算不出真实的漏查概率。文中也保留了并行研究这个正例。</p>
        </div>
      </div>
      <p>两篇其实都在问，<strong>这一支结束后，能不能只带着几条可核对的事实，放心丢掉其余上下文？</strong>能，就有机会分查。若承诺会变，或者需要反复借阅对方的全过程，先把判断留在一条主线上。</p>
      <h3>把专家合回来，也要留一条退路</h3>
      <p>先留下一组带时间戳的真实任务，覆盖改口、漏查和拒绝操作。合并最常串联、反复读同一份材料的角色。仍需隔离的专家可以先当工具调用，主线保留对话。其余逐个转成按需加载的操作指南（Skill）和工具，开场只给简短说明。</p>
      <p>每改一处，让新旧系统在同样的原件、时限和权限下各跑多次。逐题找出「原来能做、现在做错」的例子，核对调过哪些工具、取回什么证据，再看耗时和总费用。若反复漏查，先补上数据校验，必要时恢复原分工。</p>
      <p>若长材料已让主线频繁漏项，独立搜索能省下等待，或工具与指令冲突使选错率上升，就值得重试隔离窗口。拿不可信资料的读者也可以单独限权。<strong>另开窗口不会自动收走权限。</strong>例如 OAI-14 所述的子代理会继承配置的 MCP 工具及凭据，限制要落实到身份、工具和运行环境。</p>
      <p class="ft-source">${link('Anth-02','s2-2','研究循环与引文')}　${link('Anth-22','s2-1','保留子代理的三种理由')}　${link('Anth-25','s2-5','隔离外来材料')}　${link('OAI-14','s2-4','工具继承的边界')}</p>
    </section>`
  }

  // Table 10, p. 28. Cents and thousandths keep boundary comparisons exact.
  // Each cell is measured, not an interpolation or a sum of two model prices.
  const pairGrid=[
    [[297,681],[473,676]],
    [[363,688],[573,689]]
  ]
  const leaders=['M4 Medium','M4 High'],workers=['DS Flash','M3.1-Flash']
  const yuan=n=>(n/100).toFixed(2)
  const score=n=>(n/1000).toFixed(3)
  // The classroom batch has 100 tasks. At the displayed mean rate the
  // number of yuan per batch equals the number of cents per task.
  const paired=pairGrid.flatMap((row,a)=>row.map(([price,q],b)=>({
    id:2*a+b,lead:leaders[a],work:workers[b],price,q
  })))
  const reference={id:4,lead:'M4 High',work:'M4 Medium',price:1287,q:700}
  const limits=[670,685,695]
  const maxBatch=1300
  const startCost=()=>({id:0,budget:400,floor:685,tried:[0],pin:null})
  const nameOf=p=>p.lead+' → '+p.work
  const inBudget=(p,s)=>p.price<=s.budget&&p.q>=s.floor
  function outcome(p,s){
    const blockers=[]
    if(p.price>s.budget)blockers.push('超支 '+(p.price-s.budget)+' 元')
    if(p.q<s.floor)blockers.push('Q 还差 '+score(s.floor-p.q))
    return blockers.length?blockers.join('，'):'列入复测'+(p.price===s.budget?'，刚好用完预算':'，余 '+(s.budget-p.price)+' 元')
  }
  function versus(p,other){
    if(other.id===p.id)return '配对相同，改筛选条件不会改变报告的费用和均分。'
    const fixed=p.lead===other.lead?'协调者保持 '+p.lead:
      p.work===other.work?'执行者保持 '+p.work:'两席都换了，不能把差额归给某一席'
    const difference=Math.abs(p.q-other.q)
    return `${fixed}。每项${p.price>other.price?'多花':'少花'} ${yuan(Math.abs(p.price-other.price))} 元，Q ${p.q>other.q?'升':'降'} ${score(difference)}。`+
      (difference===1?'这千分之一不能判优。':'')
  }
  function highPair(s){
    if(!s.tried.includes(2)||!s.tried.includes(3))return ''
    const [ds,m3]=paired.slice(2)
    const lead='固定 M4 High 协调，比较两款 Flash 执行者。'
    if(s.floor>m3.q)return lead+'两组 Q 都未到线。只追加预算也无法入选。'
    if(s.budget<ds.price)return lead+`两组 Q 都到线，费用较低的 DS Flash 也还差 ${ds.price-s.budget} 元。`
    if(s.budget<m3.price)return lead+`两组 Q 都到线。只有 DS Flash 入选，另一组还缺 ${m3.price-s.budget} 元。`
    return lead+`两组都可复测。改用 M3.1-Flash，每百项多花 ${m3.price-ds.price} 元，Q 相差 ${score(m3.q-ds.q)}。需用同一批新任务复核哪些错误真的减少了。`
  }
  function costReadout(s,prior){
    const p=paired[s.id]
    const records=[...s.tried.map(id=>paired[id]),reference].sort((a,b)=>a.price-b.price)
    const candidates=records.filter(row=>inBudget(row,s))
    const least=records.find(row=>row.q>=s.floor)
    const summary=candidates.length?
      `已核对的 ${records.length} 组中，${candidates.length} 组可复测。`:
      `已核对的 ${records.length} 组都未入选。其中达到这档 Q 的最低费用是 ${least.price} 元，还差 ${least.price-s.budget} 元。`
    const last=s.pin||prior
    let delta='先只换一个位置，看看每项多花的钱换来了什么。'
    if(last){
      const other=paired[last.id]
      const changed=s.budget!==last.budget||s.floor!==last.floor
      delta=`<b>${s.pin?'留存':'上次'} · ${nameOf(other)}</b>　百项约 ${other.price} 元，Q ${score(other.q)}。
        ${changed?`原按 ${last.budget} 元、Q ≥ ${score(last.floor)}，${outcome(other,last)}。改用现条件，${outcome(other,s)}。`:outcome(other,s)+'。'}
        <div>${versus(p,other)}</div>`
    }
    const note=highPair(s)
    const bill=`<div class="orc-bill"><span>${nameOf(p)}</span> <b>${yuan(p.price)} 元 / 项　Q ${score(p.q)}</b></div>
      <strong data-cost-current="${p.id}">百项约 ${p.price} 元，${outcome(p,s)}。</strong>
      <div class="orc-vs">${delta}</div>`
    const chart=`<div class="orc-shortlist"><b data-cost-count="${candidates.length}">${summary}</b>
        ${records.length<5?`还有 ${5-records.length} 种 M4 搭配 Flash 的组合没试。`:'四种配对和全 M4 基准都已核对。'}
        ${note?`<div data-high-pair>${note}</div>`:''}
      </div>
      <div class="orc-cap-key">横条为百项估算费用，范围 0 至 ${maxBatch} 元。竖虚线是预算 ${s.budget} 元，Q 门槛为 ${score(s.floor)}。</div>
      <div class="orc-trials" style="--orc-cut:${100*s.budget/maxBatch}%">${records.map(row=>`
        <div data-trial="${row.id}" data-eligible="${inBudget(row,s)}">
          <span>${row.id===p.id?'<b>本次</b> ':row.id===4?'基准 ':row.id===s.pin?.id?'留存 ':''}${nameOf(row)}</span>
          <span>${row.price} 元 · Q ${score(row.q)}</span>
          <span class="orc-cost-axis" aria-hidden="true"><i style="width:${100*row.price/maxBatch}%"></i></span>
          <span>${outcome(row,s)}</span>
        </div>`).join('')}
      </div>`
    return {bill,chart}
  }
  function workerCompare(tried){
    return pairGrid.map((row,a)=>{
      const [left,right]=row.map((_,b)=>tried.includes(2*a+b))
      const [[p0,q0],[p1,q1]]=row
      const change=left&&right
        ?`每项多花 ${yuan(p1-p0)} 元，Q ${q1>q0?'升':'降'} ${score(Math.abs(q1-q0))}${a?'。这千分之一不足以判优。':''}`
        :left?'还没试 M3.1-Flash':right?'还没试 DS Flash':'两款都没试'
      return `<div><dt>${leaders[a]}</dt><dd>${change}</dd></div>`
    }).join('')
  }
  function allocation(){
    const s=startCost(),initial=costReadout(s)
    return `<figure class="orc-budget">
      <figcaption><b>一百项工作，哪些搭配值得复测？</b>　全 M4 基准每项 12.87 元，均分 0.700。先用 400 元试排一百项，允许比基准低 0.015。只换一个位置，看看钱花在哪里。</figcaption>
      <p class="ft-note">用表 10 的每项均价乘 100 估算费用。预算和门槛由练习设定。Q 是 111 项任务的均分点估计，微小分差不足以证明优劣。入选后还要在自己的任务上复测。</p>
      <div class="orc-switches">
        <label><input type="checkbox" data-seat="lead"><span><b>换协调者</b>M4 Medium → M4 High</span></label>
        <label><input type="checkbox" data-seat="work"><span><b>换执行者</b>DS Flash → M3.1-Flash</span></label>
      </div>
      <div class="orc-limits">
        <label>百项预算 <b data-cap-label>${s.budget} 元</b>
          <input type="range" data-orc-limit="budget" min="200" max="${maxBatch}" step="1" value="${s.budget}" aria-label="百项预算，单位元" aria-valuetext="${s.budget} 元">
        </label>
        <label>最低均分 Q
          <select data-orc-limit="floor" aria-label="最低均分 Q">${limits.map(n=>`<option value="${n}"${s.floor===n?' selected':''}>${score(n)} · 可降 ${score(reference.q-n)}</option>`).join('')}</select>
        </label>
      </div>
      <div class="orc-total">${initial.bill}</div>
      <div class="ft-actions">
        ${action('cost-pin','留存本次作对照','ft-primary')}
        ${action('cost-fit','预算调到本组费用','ft-text')}
        ${prev('cost',false)}
      </div>
      <div class="orc-cost-chart">${initial.chart}</div>
      <div class="orc-reader" role="status" aria-atomic="true" data-announce="cost"></div>
      <div class="orc-foot"><b>固定协调者，只换执行者，差额一样吗？</b></div>
      <span class="ft-note">每行从 DS Flash 换到 M3.1-Flash，两款均用 High。试过一行的两种搭配，就能核对每项差额。</span>
      <dl class="orc-ledger">${workerCompare(s.tried)}</dl>
      <p class="ft-note">先留存一组，再把预算调到 600 元。哪些组合能一起复测？把最低均分提高到 0.695，看看单靠改预算能解决哪一部分。</p>
    </figure>`
  }
  function costs(){
    const pairs=[
      ['M4 High','M4 Medium',1,'0.700','表 10 · 基准'],
      ['M4 High','DS Flash',.28,'0.688','表 10 · 换执行者'],
      ['DS Flash','M4 High',1.08,'0.654','图 22 后文 · 反转']
    ]
    return `<section id="flow-cost">
      <h2>要多花一份钱，花在谁身上？</h2>
      <p>先别把「更快」直接换成「更便宜」。${link('Anth-02','s3-1','Anth-02')} 另有一组使用量观察。以普通聊天为 1，单 Agent 约用 4 倍 Token，多 Agent 约用 15 倍。这些是日常估算，不能拿来除前面的 90.2% 算回报。</p>
      <p>一个更接近改造决策的对照来自 <a href="#source/Anth-21/s3-1">Anth-21 图 6</a>。同一客服测试里，相比允许自行决定，规定每次查证都得叫专家，单均成本多约 55%。专家查完订单，主线经常自己再查一遍。</p>
      <h3>分工确定后，再看谁最可能漏掉关键条件</h3>
      <p><a href="#source/DS-02/s2-2">DeepSeek 的 Router</a> 把多件委托交给不同的 Worker。已经归属某条讨论的后续消息，可以按订阅直达。Router 做高层分派，代码质量主要由 Worker 决定。那里的建议是优先把强模型给执行者。</p>
      <p>MiniMax Code 的 Bunny 还要理解约束、核验交付，决定一项工作能否结束。给协调者多一点预算，能留下什么差别？</p>
      ${allocation()}
      <details class="orc-source-table" data-cost-source="table">
        <summary>核对表 10 原件，为什么六组只拿五组试算？</summary>
        <figure class="orc-original">
          <img src="local-figures/mm-t10.png" width="1740" height="557" loading="lazy" alt="表 10 按每项费用从低到高排列六组。最便宜是全 DeepSeek，最贵是全 M4。四种混搭的逐项数据见下表。">
          <figcaption>MiniMax Code 中文报告第 28 页。全 M4 基准是 M4 High 协调、M4 Medium 执行，每项 12.87 元，Q 0.700。全 DeepSeek 每项 2.28 元，Q 0.658。图 22 与附录 F.2 说明，后一组保留原始在线得分，没有按相同流程重跑 BrowseComp 交付提取评分，故单列。</figcaption>
        </figure>
        <table>
          <caption>表 10 节选 · 每项人民币费用与均分 Q。行是协调者，列是执行者。</caption>
          <thead><tr><th scope="col">协调者</th>${workers.map(name=>`<th scope="col">${name}</th>`).join('')}</tr></thead>
          <tbody>${pairGrid.map((row,a)=>`<tr><th scope="row">${leaders[a]}</th>${row.map(([price,q])=>`<td>${yuan(price)} 元<br>Q ${score(q)}</td>`).join('')}</tr>`).join('')}</tbody>
        </table>
        <p>按各组相同的 111 项任务等权计分。每组计划 444 轮，执行失败计零，剔除平台故障后保留 434 至 442 轮。用量不计模拟用户和评分器。百项费用按表中显示到分的均价估算，不能承诺每个新任务都花这么多。</p>
        <p>第 26 页指出，执行者用掉约九成 Token。表 10 按每百万 Token 的常规输入、缓存读取和输出分别计价。M4 是 5、0.30、20 元，DS Flash 高峰价为 2、0.04、8 元，M3.1-Flash 为 1、0.10、4 元，均未计 MPlan 折扣。普通输入更便宜时，读缓存可能更贵。还得看各类用量，不能单凭一档单价解释总差额。</p>
        <p>${link('MiniMax','pair','逐行对比六组，放大原表')}。DS Flash 指 DeepSeek-V4.1-Flash-1017 High。</p>
      </details>
      <details class="orc-source-table" data-cost-source="reversed">
      <summary>把协调者和执行者对调，核对角色反转的代价</summary>
      <figure class="orc-pairs">
        <div class="orc-caption">协调者 → 执行者<span>相对成本　·　均分 Q</span></div>
        ${pairs.map(([a,b,c,q,n],i)=>`<div class="orc-pair" data-pair="${i}">
          <div><b>${a} → ${b}</b><span>${c.toFixed(2)}×　·　${q}</span></div>
          <div class="orc-price" aria-hidden="true"><i style="width:${100*c/1.08}%"></i></div>
          <small>${n}</small>
        </div>`).join('')}
        <figcaption>MiniMax Code 0.8.0，111 项任务，每项计划跑 4 轮。横条按报告的 API 价格加权，竖线为全 M4 基准。DS Flash 指 DeepSeek-V4.1-Flash-1017 High。前两行选自表 10。虚线一行单列，评分口径有差异。</figcaption>
      </figure>
      <p>反转组见第 27 页图 22 后文，表 10 的六行里没有它。反转后超过 94% 的 Token 落到了执行端的 M4 High，成本反而超过全 M4 基准。附录 F.2 说明，反转组的 Q 保留原始结果，行为量规另用独立的 M4 裁判端点。不能把均分之差全部归于角色互换，也不能从 0.688 和 0.700 相近就认定质量相同。</p>
      </details>
      <p><strong>看一眼上次失败留下的记录。</strong>如果一线漏掉长日志里唯一的复现条件，主线只看摘要就无法察觉，先改善执行或让核验者看原件。如果每份证据都对，最后仍拿旧期限答复，就先查协调与验收。上线再核对实际调用的型号，OAI-14 中写进指令的建议型号仍可能被改选。</p>
      <p class="ft-source">${link('MiniMax','pair','MiniMax · 第 27–28 页与附录 F.2')}　${link('DS-02','s2-3','订阅直达')}　${link('OAI-14','s2-3','型号与并发设置')}</p>
    </section>`
  }


  // Do not let the scheduler see start times that the reader never asked
  // the crews for. A length alone can disprove fit, but cannot prove overlap.
  const shifts=[[0,30],[15,45]]
  const formats={live:'两地同步直播',apart:'两段独立录播'}
  const asks={minutes:'各自最长连续时长',bounds:'各自完整空档起止'}
  const lengths={10:'10 分钟',15:'15 分钟',16:'16 分钟',20:'20 分钟',31:'31 分钟'}
  const answers={joint:'统一约一个时段',local:'两地各排各的',short:'时长确定不够',unknown:'证据还不足'}
  const startShow=()=>({format:'live',ask:'minutes',length:20,answer:'',last:''})
  const timeLabel=n=>`13:${String(n).padStart(2,'0')}`
  function checkShow(s){
    const slots=shifts.map(([from,to])=>s.ask==='bounds'?{from,to,minutes:to-from}:{minutes:to-from})
    const overlap=s.ask==='bounds'?
      {from:Math.max(...slots.map(x=>x.from)),to:Math.min(...slots.map(x=>x.to))}:null
    const common=overlap?Math.max(0,overlap.to-overlap.from):null
    const shortest=Math.min(...slots.map(x=>x.minutes))
    const duration=Number(s.length)
    let answer,why,hint
    if(shortest<duration){
      answer='short'
      hint=s.answer==='unknown'?'只看每地时长就能判断。':
        s.answer==='joint'?'统一约时也延长不了空档。':'分开排也延长不了空档。'
      why=`两地各有连续 ${shortest} 分钟可用。要录够 ${duration} 分钟，每地都差 ${duration-shortest} 分钟。`
    }else if(s.format==='apart'){
      answer='local'
      hint=s.answer==='joint'?'统一约时给两地加了导演没要求的限制。':
        s.answer==='short'?'录播只需分别检查两地的时长。':'各地回报的时长已经够用。'
      why=`导演已允许分开录。每地都有连续 ${shortest} 分钟可用，各自能录够 ${duration} 分钟。无需再等两地时钟对齐。`
    }else if(!overlap){
      answer='unknown'
      hint=s.answer==='short'?'还不能排除两个场地正好都有空。':
        s.answer==='joint'?'还不知道哪一段能同时开播。':'直播要求两地同时在线。'
      why='两个 30 分钟的空档，可以完全重合，也可以完全错开。先要同一时区的起止时刻，才能判断。'
    }else{
      answer=common>=duration?'joint':'short'
      hint=s.answer==='unknown'?'两地的起止时间已经齐了。':
        s.answer==='local'?'直播要求两地同时在线。':
        s.answer==='short'?'共同空档已经够长。':'共同空档撑不完整场直播。'
      const margin=common-duration
      why=`取较晚的开始时间 ${timeLabel(overlap.from)} 和较早的结束时间 ${timeLabel(overlap.to)}，只有 ${common} 分钟共同空档。`+
        (margin===0?'刚好够，没有余量。':margin>0?`两地约在 ${timeLabel(overlap.from)} 同时开始，还余 ${margin} 分钟。`:`离要求差 ${Math.abs(margin)} 分钟，要改时段或让导演缩短节目。`)
    }
    const feedback=s.answer===answer?'这份判断有依据。':hint
    return {slots,overlap,common,answer,why,feedback}
  }

  function showBars(s,check){
    const bar=(label,from,to,detail,cls='')=>
      `<div class="orc-shift ${cls}"><b>${label}</b>
        <span aria-hidden="true"><i style="left:${from/45*100}%;width:${(to-from)/45*100}%"></i></span>
        <span>${detail}</span></div>`
    const exact=Boolean(check.overlap)
    if(!exact)return `<div class="orc-stubs">${check.slots.map((x,i)=>
      `<div><b>${i?'乙':'甲'}地回件</b><span>连续 ${x.minutes} 分钟</span><small>起止时刻未提供</small></div>`).join('')}</div>`
    const overlap=check.overlap
    const merged=s.answer&&s.format==='live'?bar('共同',overlap.from,overlap.to,check.common+' 分钟','orc-common'):''
    return `<div class="orc-shifts">${check.slots.map((x,i)=>bar((i?'乙':'甲')+'地',x.from,x.to,timeLabel(x.from)+'–'+timeLabel(x.to))).join('')}${merged}</div>`
  }

  function showView(s,check=checkShow(s)){
    const correct=s.answer===check.answer
    return `<div class="orc-terms">
        <label>制作方式${pick('format','制作方式',formats,s.format)}</label>
        <label>每地要连续录${pick('length','每地要求的连续时长',lengths,String(s.length))}</label>
        <label>只问一次，向两地要${pick('ask','向两地要的证据',asks,s.ask)}</label>
      </div>
      ${showBars(s,check)}
      <div class="orc-prompt">根据手里的回件，怎样排才不多加限制？</div>
      <div class="orc-answers">${Object.entries(answers).map(([key,label])=>toggle('choose-'+key,label,s.answer===key)).join('')}</div>
      ${s.answer?`<div class="orc-feedback" data-correct="${correct}">
        <b>${check.feedback}</b> ${check.why}
        ${correct&&check.answer==='unknown'?action('ask-bounds','补问两地的完整空档','ft-text'):''}
      </div>`:''}
      ${s.last?`<div class="orc-diff">上次 · ${s.last}</div>`:''}
      <div class="ft-actions">
        ${s.answer?pursue(s,check,correct):''}
        ${action('show-reset','重做排期','ft-reset')}
      </div>`
  }
  function pursue(s,check,correct){
    if(!correct)return action('try-show','重新判断','ft-text')
    if(check.answer==='unknown')return ''
    return s.format==='live'?action('switch-show','改成两段独立录播','ft-text'):action('switch-show','改回两地同步直播','ft-text')
  }

  function application(){
    return `<section id="flow-studio">
      <h2>换个任务，给两地直播排时间</h2>
      <p>两支摄制组在同一天、同一时区，各有一段场地空档。原本要连线十分钟，导演刚把节目延长到二十分钟，整段不能中断。制片问两地各能用多久，得到的都是「半小时」。现在能定档吗？</p>
      <figure class="orc-show" aria-label="两地节目排期实验">
        <figcaption>教学排期 · 场地不留额外准备时间，回件描述全部可用时段。</figcaption>
        <div data-board="show">${showView(startShow())}</div>
        <div class="orc-reader" role="status" aria-atomic="true" data-announce="show"></div>
      </figure>
      <p>试过 20 分钟，再比较 15 和 16 分钟。如果导演同意两地分别录制，回到最初那两份只有时长的回件，看看条件改变后还能用到哪一步。</p>
      <p>下次拆任务时，先写两行话。<strong>这一支答完能丢掉哪些上下文？如果用户改了一个条件，谁手里的原始证据还能重新算出答案？</strong>画到这里，再数你需要几个执行者。</p>
    </section>`
  }


  function mount(host){
    const budget=host.querySelector('.orc-budget')
    const lead=budget.querySelector('[data-seat="lead"]'), work=budget.querySelector('[data-seat="work"]')
    const cap=budget.querySelector('[data-orc-limit="budget"]')
    const floor=budget.querySelector('[data-orc-limit="floor"]')
    const bill=budget.querySelector('.orc-total'),ledger=budget.querySelector('.orc-ledger')
    const costChart=budget.querySelector('.orc-cost-chart')
    const back=budget.querySelector('[data-orc="cost-back"]')
    const costHistory=[]
    let cost=startCost()
    const snapshot=({id,budget,floor})=>({id,budget,floor})
    function renderCost(s,before,announce){
      lead.checked=Boolean(s.id&2)
      work.checked=Boolean(s.id&1)
      cap.value=s.budget
      cap.setAttribute('aria-valuetext',s.budget+' 元')
      budget.querySelector('[data-cap-label]').textContent=s.budget+' 元'
      floor.value=s.floor
      const view=costReadout(s,before)
      bill.innerHTML=view.bill
      costChart.innerHTML=view.chart
      back.disabled=!costHistory.length
      if(announce===false)return
      ledger.innerHTML=workerCompare(s.tried)
      const text=el=>el.textContent.trim().replace(/\s+/g,' ')
      budget.querySelector('[data-announce="cost"]').textContent=
        announce+text(bill)+' '+text(costChart.querySelector('.orc-shortlist'))
    }
    function updateCost(next,message=''){
      costHistory.push(cost)
      if(costHistory.length>40)costHistory.shift()
      cost=next
      renderCost(cost,costHistory.at(-1),message)
    }
    // Only commit the final thumb position. One undo covers a whole drag.
    cap.addEventListener('input',()=>renderCost({...cost,budget:+cap.value},cost,false))
    budget.addEventListener('change',e=>{
      if(!e.target.matches('[data-seat],[data-orc-limit]'))return
      const id=2*Number(lead.checked)+Number(work.checked)
      const amount=Number(cap.value),q=Number(floor.value)
      if(!limits.includes(q)){
        floor.value=cost.floor
        return
      }
      if(id===cost.id&&amount===cost.budget&&q===cost.floor){
        renderCost(cost,costHistory.at(-1),false)
        return
      }
      const tried=cost.tried.includes(id)?cost.tried:[...cost.tried,id]
      updateCost({...cost,id,budget:amount,floor:q,tried})
    })
    budget.addEventListener('click',e=>{
      const button=e.target.closest('[data-orc]')
      if(!button)return
      const key=button.dataset.orc
      if(key==='cost-pin'){
        if(cost.pin&&['id','budget','floor'].every(k=>cost[k]===cost.pin[k])){
          budget.querySelector('[data-announce="cost"]').textContent='已留存相同的配对和条件。'
        }else updateCost({...cost,pin:snapshot(cost)},'已留存本组及当时的条件。')
      }else if(key==='cost-fit'){
        const price=paired[cost.id].price
        if(cost.budget!==price)updateCost({...cost,budget:price},'已按本组费用调整预算。')
        else budget.querySelector('[data-announce="cost"]').textContent='预算已经与本组费用相同。'
      }else if(key==='cost-back'&&costHistory.length){
        cost=costHistory.pop()
        renderCost(cost,costHistory.at(-1),'已撤回一步。')
      }else if(key==='cost-reset'){
        costHistory.length=0
        cost=startCost()
        renderCost(cost,null,'已恢复试算起点。')
      }
      keepVisible(button.disabled?lead:button)
    })
    let plan=startPlan(), current=startCase(), show=startShow()
    const plans=[],cases=[]
    const valid=(choices,value)=>Object.prototype.hasOwnProperty.call(choices,value)
    function keepVisible(target){
      if(target){
        if(target!==host.ownerDocument.activeElement)target.focus({preventScroll:true})
        // A replacement field can be above the sticky header after undo, or
        // below the visible answer after the dialogue adds a new turn.
        const box=target.getBoundingClientRect()
        const top=host.ownerDocument.querySelector('header')?.getBoundingClientRect().bottom||0
        if(box.top<top+12||box.bottom>window.innerHeight-16)
          target.scrollIntoView({behavior:'instant',block:'center',inline:'nearest'})
      }
    }
    function draw(board,html,origin,status,first){
      const root=host.querySelector(`[data-board="${board}"]`)
      const focusKey=origin.dataset.orcField||origin.dataset.orc
      const controls='button:not(:disabled),select'
      featurePages.redraw(root,html,origin)
      const replacement=Array.from(root.querySelectorAll(controls)).find(node=>
        (node.dataset.orcField||node.dataset.orc)===focusKey)
      keepVisible(replacement||(first&&root.querySelector(first))||root.querySelector(controls))
      host.querySelector(`[data-announce="${board}"]`).textContent=status
    }
    function updatePlan(next,origin,save=true){
      const previous=plan
      if(save){
        plans.push(plan)
        if(plans.length>40)plans.shift()
      }
      plan=next
      const run=timetable(plan)
      const reset=origin.dataset.orc==='plan-reset'
      const before=reset?null:previous
      const swap=before&&run.movable&&previous.dispatch!==plan.dispatch
      const timing=swap?`${dispatches[plan.dispatch]}。甲第 ${run.rows[0].end} 分钟回件，乙第 ${run.rows[1].end} 分钟回件。上次${totals(timetable(previous))}。`:''
      draw('plan',planView(plan,before,plans.length>0),origin,
        `${timing}本次${totals(run)}，${result(run)}。${draft(plan,run)}`,'[data-orc="plan-back"]:not(:disabled)')
    }
    function updateShow(patch,origin){
      let last=show.last
      if(show.answer){
        const correct=show.answer===checkShow(show).answer
        last=`${formats[show.format]} ${show.length} 分钟，凭${asks[show.ask]}选择「${answers[show.answer]}」，${correct?'有依据':'需改判'}。`
      }
      show=patch?{...show,answer:'',last,...patch}:startShow()
      const check=checkShow(show)
      const status=show.answer?
        check.feedback+check.why:
        formats[show.format]+'，每地 '+show.length+' 分钟。'+check.slots.map((slot,i)=>
          (i?'乙地':'甲地')+(check.overlap?timeLabel(slot.from)+' 到 '+timeLabel(slot.to):slot.minutes+' 分钟')).join('，')
      draw('show',showView(show,check),origin,status,'.orc-answers button')
    }
    host.addEventListener('change',event=>{
      const field=event.target.closest('select[data-orc-field]')
      if(!field)return
      const id=field.dataset.orcField, value=field.value
      const choices={scope:briefs,a:roles,b:roles,dispatch:dispatches,format:formats,length:lengths,ask:asks}
      if(!valid(choices,id)||!valid(choices[id],value)){
        field.value=plan[id]??show[id]??''
        return
      }
      if(valid(plan,id)){
        if(plan[id]!==value)updatePlan({...plan,[id]:value,extra:id==='dispatch'?plan.extra:[]},field)
      }else if(String(show[id])!==value)updateShow({[id]:id==='length'?Number(value):value},field)
    })
    host.addEventListener('click',event=>{
      const button=event.target.closest('button[data-orc]')
      if(!button||button.disabled)return
      const key=button.dataset.orc
      switch(button.closest('[data-board]')?.dataset.board){
        case 'plan': {
          if(key==='plan-back'&&plans.length)updatePlan(plans.pop(),button,false)
          else if(key==='plan-reset'){
            plans.length=0
            updatePlan(startPlan(),button,false)
          }else if(key.startsWith('fix-')){
            const wanted=key.slice(4)
            if(timetable(plan).canFix.some(row=>row.key===wanted)){
              updatePlan({...plan,extra:[...plan.extra,wanted]},button)
            }
          }
          break
        }
        case 'case': {
          if(key==='case-reset'){
            cases.length=0
            current=startCase()
          }else if(key==='case-back'&&cases.length)current=cases.pop()
          else{
            const next=stepCase(current,key)
            if(next===current)return
            cases.push(current)
            current=next
          }
          draw('case',caseView(current,cases.length>0),button,'','.ft-actions button:not(:disabled)')
          const panel=host.querySelector('[data-board="case"]')
          // One turn may add two records. Announce both in the same order
          // as the visible log, including when undo returns to that turn.
          const parallel=current.lookup==='together'&&!current.route
          const changed=current.deadline&&!current.retry&&current.route!=='skip'
          const events=[...panel.querySelectorAll('.orc-event')].slice(parallel||changed?-2:-1)
          const spoken=events.map(el=>el.firstElementChild.textContent+'，'+el.lastElementChild.textContent)
          for(const el of panel.querySelector('.orc-case-end').children){
            const line=el.textContent.trim()
            spoken.push(/[。？！】」]$/.test(line)?line:line+'。')
          }
          host.querySelector('[data-announce="case"]').textContent=
            (key==='case-back'?'已撤回一步。':key==='case-reset'?'已重置客服对话。':'')+spoken.join(' ')
          break
        }
        case 'show': {
          if(key==='show-reset')updateShow(null,button)
          else if(key==='try-show')updateShow({},button)
          else if(key==='ask-bounds')updateShow({ask:'bounds'},button)
          else if(key==='switch-show')updateShow({format:show.format==='live'?'apart':'live'},button)
          else if(key.startsWith('choose-')&&valid(answers,key.slice(7)))updateShow({answer:key.slice(7)},button)
          break
        }
      }
    })
  }

  window.studyFeatures['0-1']={
    title:'分头查证，谁来下结论？',
    menu:[['experiment','限时合稿'],['flow-control','谁选下一步'],['flow-promise','客服改口'],['flow-evidence','两篇原文对读'],['flow-cost','模型角色与成本'],['flow-studio','两地排期']],
    render:()=>opening()+control()+promise()+readings()+costs()+application(),
    mount
  }
})()

