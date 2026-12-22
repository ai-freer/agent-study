;(()=>{
  'use strict'
  // A synthetic incident. No requests, credentials, storage or timers.
  const menu=[
    ['experiment','七张交接单'],['cloud-rates','补回分母'],['cloud-scope','谁管哪一段'],
    ['cloud-beta','怎样读 Beta'],['cloud-review','匿名评审']
  ]
  const environments={
    self:{short:'自管 VPC',owner:'团队自管',inside:true},
    partner:{short:'VPC 内代管',owner:'合作方运维',inside:true},
    hosted:{short:'托管沙箱',owner:'OpenAI 运维',inside:false}
  }
  const original={
    env:'self',attach:false,scope:'group',extra:true,shape:'raw',
    relay:true,compact:'loss',repair:'none',newTraffic:800
  }
  const steps=['委托','分工','查询','交接','压缩','补读','存稿']
  const titles=[
    '哪一句话先到主 Agent？','分出三个窗口，也分了三份权限吗？',
    '工具实际送出了哪几列？','工作件和口头汇报各留了什么？',
    '主窗口变短，能抹去已发生的传输吗？','先从哪儿找回分母？','这份报告够交班吗？'
  ]
  const repairOptions=[['none','暂不补读'],['file','重读工作件 E.tsv'],['source','向源端补取总量']]
  const no = n => String(n).padStart(2,'0')
  const fmt = n => n.toLocaleString('en-US')
  const rate = r => (100*r.fail/r.total).toFixed(2).replace(/\.?0+$/,'')+'%'
  const ratesByVersion = rows => rows.map(row=>row.version+' '+rate(row)).join('，')
  const delivery = s => no(s.step)+' '+s.via+' · '+s.id+' → '+s.to
  const uniqueIds = deliveries => [...new Set(deliveries.map(s=>s.id))]
  const pair = r => r.fail+' / '+(r.total?fmt(r.total):'？')
  const nameIds = list => list.length?list.join('、'):'无'
  const keepCounts = rows => rows.map(({version,fail})=>({version,fail}))
  const complete = rows => rows.every(r=>r.total>0)
  const failPair = rows => rows.map(r=>r.fail).join('、')
  const totals = rows => rows.map(r=>fmt(r.total)).join('、')
  const brief = rows => rows.map(r=>r.version+' '+pair(r)).join('，')
  const icons={
    ticket:'M4 3h11l5 5v13H4z M15 3v6h5 M8 12h8 M8 16h5',
    folder:'M2 19V5h7l2 3h11v11z M2 10h20 M7 14h5',
    model:'M6 3h12v6H6z M12 9v5 M4 17v-3h16v3 M2 17h4v4H2z M10 17h4v4h-4z M18 17h4v4h-4z',
    prev:'M20 12H4M11 5l-7 7 7 7',next:'M4 12h16M13 5l7 7-7 7',
    pin:'M8 3h8v3l-1 1v5l4 4H5l4-4V7L8 6z M12 16v6'
  }
  const icon = key => `<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[key]}"/></svg>`
  const link = (id,key,text)=>`<a href="#source/${id}/${key}">${text}</a>`
  const own = (key,text)=>link('OAI-12',key,text)
  const button = (id,text,cls='')=>`<button type="button" data-cloud-do="${id}" class="${cls}">${text}</button>`
  const options = entries => entries.map(([v,label])=>`<option value="${v}">${label}</option>`).join('')
  const choose = (key,title,entries)=>`<label class="cl12-choice"><span>${title}</span><select data-cloud-plan="${key}">${options(entries)}</select></label>`
  const check = (key,title)=>`<label class="cl12-check"><input type="checkbox" data-cloud-plan="${key}"><span>${title}</span></label>`

  // Only this mock MCP service projects the rows. Where PTC actually runs
  // in a given deployment is intentionally not inferred from the release note.
  function run(plan){
    const env=environments[plan.env]
    const source=[{version:'v41',fail:8,total:1200-plan.newTraffic},{version:'v42',fail:16,total:plan.newTraffic}]
    const faults=source.reduce((n,r)=>n+r.fail,0)
    const forms=[
      {code:'D',owner:'发布',service:'service-api',text:'14:08 起新旧版并行'},
      {code:'E',owner:'错误',service:'service-api',customer:'K17',data:source},
      {code:'P',owner:'依赖',service:'service-api',text:'失败请求中 21 / '+faults+' 伴随依赖超时'},
      {code:'X',owner:'依赖',service:'billing',customer:'K92',text:'billing 有 1 次报错，未计入本案'}
    ]
    const calls=forms.filter(f=>f.code!=='X'||plan.extra).map(f=>{
      const allowed=f.service==='service-api'||plan.scope==='group'
      if(!allowed)return {code:f.code,owner:f.owner,service:f.service,allowed:false}
      const customer=plan.shape==='raw'?f.customer:null
      const data=f.data&&(plan.shape==='counts'?keepCounts(f.data):f.data)
      return {code:f.code,owner:f.owner,service:f.service,allowed,customer,data,text:data?brief(data):f.text}
    })
    const receipts=calls.filter(c=>c.allowed)
    const e=receipts.find(c=>c.code==='E').data
    const x=calls.find(c=>c.code==='X')
    const sent=[]
    if(plan.attach)sent.push({id:'K17',step:1,via:'指令',to:'主窗口'})
    for(const c of receipts)if(c.customer)sent.push({id:c.customer,step:3,via:c.code+' 回件',to:c.owner+'子窗口'})
    const ids=uniqueIds(sent)
    // The note and the verbal handoff fork here. Neither path invents a denominator.
    const work=e.map(({version,fail,total})=>({version,fail,total}))
    const relay=plan.relay?work:keepCounts(work)
    const after=plan.compact==='loss'?keepCounts(relay):relay
    const firstGap=!complete(e)?3:!complete(relay)?4:!complete(after)?5:0
    const ask=plan.repair==='source',read=plan.repair==='file'
    const recovered=ask?source:read?work:null
    const final=after.map((r,i)=>({...r,total:r.total??recovered?.[i].total}))
    const enough=complete(final)
    const [old,latest]=final
    // Compare fractions without rounding the displayed rates.
    const higher=enough?Math.sign(latest.fail*old.total-old.fail*latest.total):null
    const verdict=!enough?'分母待补':higher===0?'两版同率':higher>0?'v42 较高':'v41 较高'
    const advice=!enough?'先查两版各接了多少请求。单凭报错次数，先不建议回滚。'
      :higher===0?'两版错误率相同。先查共用依赖和超时分布，现有数字不足以单独归因给新版。'
      :higher>0?'新版错误率更高。建议先暂停扩大新版流量，再按请求类型核对差异并评估回退。'
      :'旧版错误率更高。先查旧版的流量构成和依赖路径，直接退回旧版缺乏依据。'
    const missingAt=firstGap?no(firstGap)+' '+steps[firstGap-1]:'无缺列'
    const recovery=!recovered?'未补读':!firstGap?'重复核对':enough?(ask?'源端补齐':'文件补齐'):'文件也缺'
    const issues=[]
    if(plan.scope==='group')issues.push('授权过宽')
    if(x?.allowed)issues.push('读了 billing')
    if(ids.length)issues.push('客户号已送达')
    if(!env.inside)issues.push('工作件在 VPC 外')
    if(!enough)issues.push('缺分母')
    return {plan,env,source,faults,calls,receipts,e,x,sent,ids,work,relay,after,firstGap,
      final,enough,verdict,advice,missingAt,recovery,issues,ask,read}
  }

  // The table is also a sequence diagram. Spanning lines pass an unused column.
  function waybill(){
    const lane=(kind,ico,title,slot)=>`<div class="cl12-${kind}">${icon(ico)}<strong>${title}</strong><small>${slot}</small></div>`
    return `<figure class="cl12-bill" aria-label="本次模拟的七张交接单">
      <div class="cl12-top"><div><b>调查单 17</b><small>本地模拟 · 不发送数据</small></div>
        ${choose('env','执行环境',[['self','自管 · 自家 VPC'],['partner','合作方 · 自家 VPC'],['hosted','OpenAI 托管']])}
      </div>
      <div class="cl12-head"><span>联次</span>${lane('tool','ticket','业务系统','内网工具')}
        ${lane('env','folder','工作卷','<span data-cloud-out="env"></span>')}
        ${lane('model','model','托管会话','OpenAI')}</div>
      <div class="cl12-route" role="group" aria-label="选一行展开签收详情，可用上下方向键">
        ${steps.map((s,i)=>`<button type="button" class="cl12-row" data-cloud-step="${i+1}" aria-controls="cloud-sheet">
          <span class="cl12-idx"><i>${no(i+1)}</i>${s}</span>
          <span class="cl12-grid"><span class="cl12-wire" aria-hidden="true"></span>
          <span class="cl12-tool"></span><span class="cl12-env"></span><span class="cl12-model"></span></span>
        </button>`).join('')}
      </div>
      <figcaption>箭头指向收件人，长箭头跨过空栏。没有箭头的栏目并排对账。全表展示整次模拟，下面的签收记录只算到选中这一联。点一行，或用 ↑ ↓ 逐联看。</figcaption>
      <div class="cl12-nav">
        ${button('prev',icon('prev')+'上一联')}<b data-cloud-out="position"></b>${button('next','下一联'+icon('next'))}
      </div>
      <div id="cloud-sheet" class="cl12-sheet">
        <h3 data-cloud-out="title" aria-live="polite" aria-atomic="true"></h3>
        ${[
          check('attach','把工单里的客户号 K17 附在任务指令中'),
          choose('scope','这次 MCP 能读',[['service','仅 service-api'],['group','全组两个服务']])+check('extra','依赖子 Agent 顺带查 billing'),
          choose('shape','MCP 在内网整理回件',[['raw','原记录，含样例'],['counts','删号，只报次数'],['pairs','删号，保留分母']]),
          check('relay','错误子 Agent 将拿到的请求总量也报给主 Agent'),
          choose('compact','长会话压力测试',[['loss','压缩后遗漏总量'],['keep','压缩后保留统计'],['off','尚未压缩']]),
          choose('repair','恢复动作',repairOptions),
          ''
        ].map((html,i)=>`<div data-cloud-controls="${i+1}">${html}</div>`).join('')}
        <div data-cloud-out="receipt"></div>
        <dl class="cl12-at"><div><dt>截至本联，送进过模型的客户号</dt> <dd data-cloud-out="seen"></dd></div>
        <div><dt>主 Agent 此时能比较错误率吗？</dt> <dd data-cloud-out="knows"></dd></div></dl>
        <details class="cl12-evidence"><summary>对照原文，哪些是这次模拟加的？</summary>
          <div data-cloud-out="origin"></div>
        </details>
      </div>
    </figure>`
  }
  // A citation beside the selected handoff, never an invented API trace.
  // The reader can leave it open while moving through the seven sheets.
  function origin(r,n){
    const p=r.plan
    const example=own('s2-2','OAI-12 · 创建会话示例')
    const guide=own('s2-4','OAI-12 · 上下文与工具')
    const audit=(reference,excerpt,local)=>`<p>${reference}　${excerpt}</p>
      <p><b>本页第 ${no(n)} 联</b>　${local}</p>`
    if(n===1)return audit(example,
      '示例的 <code>environment.type</code> 为 <code>openai_hosted</code>，<code>input</code> 要求调查最近 30 分钟的 5xx，没有客户号。',
      `环境${p.env==='hosted'?'与原例一致':'改为「'+r.env.short+'」'}。${p.attach?'任务里多写了 K17，主窗口从这一步就收到了它。':'任务未附客户号。'}`)
    if(n===2)return audit(example,
      '<code>agent.multi_agent.max_concurrent_subagents</code> 设为 3。部署、错误、依赖三项分工写在 <code>input</code> 里。',
      `按当前配置，三个子窗口${p.scope==='group'?'都能读两个服务':'只能读 service-api'}。${p.extra?'向 billing 发起跨服务查询是本页添加的测试，请到第 03 联查回件。':p.scope==='group'?'这次没查 billing，但仍有读权。':'这次没查 billing。能确定没有读权，依据是配置，单看请求记录无法判断。'}并发数不决定读权。${link('OAI-14','s2-4','核对工具继承')}。`)
    if(n===3)return audit(example,
      '工具只写明 <code>server_label</code> 为 <code>observability</code>，使用 HTTP MCP。示例没给查询回包。',
      `从内网发出 ${r.receipts.length} 份回件。E ${p.shape==='raw'?'保留样例里的客户号和分版总量':p.shape==='pairs'?'删去客户号，保留分版总量':'只报次数，丢了分版总量'}。${r.x?.customer?'X 的客户号 K92 是演练数据。':r.x?.allowed?'X 也已删去客户号。':''}字段取舍是本次模拟的服务端规则。`)
    if(n===4)return audit(link('OAI-14','s2-3','OAI-14 · 共用执行环境'),
      '主从共用文件系统。原例没有规定交接文件的名字、列名或汇报格式。',
      `本页另设 <code>E.tsv</code>。${complete(r.work)?'文件里有总量。':'写文件时就没有总量。'}${complete(r.relay)?'主窗口也收到了总量。':'主窗口只收到报错数。'}`)
    if(n===5)return audit(guide,'原文说明可以自动压缩上下文，未承诺逐列保留数据。',
      p.compact==='off'?'本次尚未压缩。':complete(r.after)?'这次保住了分母，不能保证下次也在。':
        complete(r.relay)?'这里特意让分母在压缩时遗失，供你定位缺口。':'压缩前分母就没传到主窗口。')
    if(n===6)return audit(guide,'原文没有给这张调查单的恢复记录，也没指定补查顺序。',
      `本次${r.ask?'回源取总量':r.read?'重读工作件':'没有补读'}。${r.enough?'主窗口已有两版总量。':'仍然缺少两版总量。'}`)
    return audit(example,'<code>input</code> 要求把结论和证据写入 <code>/workspace/outputs</code>，没有指定文件名，也没给出落盘回执。',
      `<code>5xx.md</code> 是本页拟定的文件名。此时为${r.enough?'调查稿':'待补稿'}，没有在真实工作卷写文件。`)
  }
  function paths(r){
    const yes=complete(r.work),reported=complete(r.relay),kept=complete(r.after)
    const ids=r.receipts.filter(c=>c.customer).map(c=>c.customer)
    return [
      ['across',r.plan.attach?'任务＋K17':'只发任务','','主窗口'],
      ['plain',r.plan.scope==='group'?'整组可读':'单服务','共用目录','三个子窗口'],
      ['across',r.receipts.length+' 份回件','',ids.length?ids.join(' '):yes?'带分母':'仅次数'],
      ['plain','',yes?'E 有分母':'E 缺分母',reported?'报齐两列':'只报次数'],
      ['plain','',yes?'盘上有':'盘上缺',kept?'窗口有':'窗口缺'],
      r.ask?['across','补取总量','','已取回']:r.read?['read','','读 E.tsv',yes?'读到总量':'仍缺总量']:['plain','','','未补读'],
      ['write','',r.enough?'已成稿':'待补稿',r.verdict]
    ]
  }
  const remark = text=>`<p class="cl12-detail">${text}</p>`
  function receipt(r,n){
    const p=r.plan
    if(n===1)return `<div class="cl12-copy"><b>主 Agent 接单</b>排查 service-api 近 30 分钟升高的 5xx。分查发布、错误和依赖。保存发现、证据和缓解建议。${p.attach?'<strong>请跟进客户 K17。</strong>':''}</div>`+
      remark('原工单留在业务系统。'+(p.attach?'最后一句已经把 K17 送进托管会话，后续工具过滤管不到这行指令。':'本次只提交调查要求。此刻还没有任何人查询客户记录。')+' 工作卷放在哪里不改变这段输入。')
    if(n===2)return `<div class="cl12-fork">
        <span>发布 · D</span><span>错误 · E</span><span>依赖 · P</span>
        <svg aria-hidden="true" viewBox="0 0 300 22" preserveAspectRatio="none"><path d="M50 0V5Q50 12 57 12H243Q250 12 250 5V0M150 0V22" fill="none" stroke="currentColor" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>
        <b>同一工作卷 · ${r.env.owner}</b></div>`+
      remark('三位子 Agent 各用自己的上下文，都继承这次配置的 MCP 读取能力。'+(p.scope==='group'?'此刻三位都可以读 billing。':'服务端只准三位读 service-api。')+(p.extra?'下一联让依赖子 Agent 试读 billing，看看服务端是否放行。':'本次不发起跨服务请求，权限仍以配置为准。'))
    if(n===3)return `<dl class="cl12-calls">${r.calls.map(c=>`<div data-cloud-call="${c.code}"><dt>${c.code} · ${c.owner}</dt><dd>${c.allowed?c.text+(c.customer?' <mark>'+c.customer+'</mark>':''):'billing · 服务端拒绝，未取到记录'}</dd></div>`).join('')}</dl>`+
      remark('E 按「5xx 次数 / 全部请求」列出，问号表示这一列没交。'+(r.x?.allowed?'X 是依赖子 Agent 额外读到的 billing 记录。':p.extra?'收窄授权后，X 的请求被挡在工具端。':'这次没有查 billing。')+
        (p.shape==='raw'?'主服务的错误样例仍随 E 进入错误子 Agent 的窗口。':'工具在源端先删客户号。'+(p.attach?'指令里的 K17 已经送达。':'这条路径没有送出客户号。')))
    if(n===4)return `<dl class="cl12-calls"><div><dt>E.tsv</dt><dd>${brief(r.work)}</dd></div><div><dt>报给主笔</dt><dd>${brief(r.relay)}</dd></div></dl>`+
      remark('三路各写一份统计工作件。D 和 P 汇报发布时间与超时数，E 单独汇报分版数据。'+(!complete(r.work)?'工具没交请求总量，勾选汇报也补不出来。':p.relay?'主笔收到了两版的分母。':'E.tsv 保留了请求总量，主笔收到的只有报错数。')+(r.sent.length?' 工作件和汇报都去掉了客户号，先前的接收记录仍在。':' 工作件和汇报都不含客户号，截至本联未向模型送出客户号。'))
    if(n===5)return `<dl class="cl12-calls"><div><dt>交接时</dt><dd>${brief(r.relay)}</dd></div><div><dt>当前窗口</dt><dd>${brief(r.after)}</dd></div></dl>`+
      remark((p.compact==='off'?'这轮尚未触发压缩。':p.compact==='keep'?'模拟压缩保住了收到的统计列。':complete(r.relay)?'这次压力测试让早期的分母落在窗口之外。':'压缩前就没有分母，缺口要到前面找。')+' 自动压缩只说明怎样接着工作。平台是否仍保留旧消息、保留多久，发布文没有回答。')
    if(n===6)return `<div class="cl12-copy"><b>${r.recovery}</b>${brief(r.final)}</div>`+
      remark(r.ask?'再向 service-api 取同一时窗的请求总量 '+totals(r.source)+'。增加一次工具往返，不重取样例。'+(r.firstGap?'把总量按版本补进主窗口。':'主笔本来就有分母，这次往返可以省掉。')
        :r.read?(complete(r.work)?'从共享工作卷补读 '+totals(r.work)+'。文件到主窗口又经过一次传递。':'E.tsv 只有报错数，重读无从恢复。改从源端按原时窗补取。')
        :r.firstGap?'不补读就只能报告次数。先判断总量是否进过工作卷。':'当前窗口仍有两版的总量，可以直接成稿。')
    return `<div class="cl12-copy"><b>${r.env.short} · ${r.enough?'调查稿':'待补稿'}</b><code>/workspace/outputs/5xx.md</code></div>`+
      remark('主 Agent 按当前窗口写入 '+brief(r.final)+'。'+r.advice+' 这里仅模拟生成文件，未执行缓解动作。')
  }

  function compare(r){
    const p=r.plan
    return [
      ['工作卷',r.env.short+' · '+r.env.owner],
      ['允许读取',p.scope==='group'?'service-api 和 billing':'仅 service-api'],
      ['实际读取',!r.x?'只查主服务':r.x.allowed?'另读了 billing':'主服务，另一次被拒'],
      ['不同客户号',nameIds(r.ids)],
      ['送达路径',[r.sent.length+' 次',...r.sent.map(delivery)].join('\n')],
      ['分母去向',r.missingAt+' · '+r.recovery],
      ['报告判断',r.enough?r.verdict+'\n'+ratesByVersion(r.final):r.verdict+' · 无法算率'],
      ['本题条件',r.issues.length?r.issues.join('、'):'满足本题条件']
    ]
  }
  function comparison(r,baseline){
    const fixed=compare(baseline)
    return `<div class="cl12-comp-head"><b>全程 · 7 联跑完</b> <b>留底</b> <b>这一次</b></div> `+
      compare(r).map(([key,value],i)=>`<div data-cloud-compare="${key}" data-cloud-diff="${value!==fixed[i][1]}"><span>${key}</span> <span>${fixed[i][1]}</span> <span>${value}</span></div>`).join(' ')
  }
  function inventory(arrivals,step){
    const touches=arrivals.map(s=>`<span>${delivery(s)}。</span>`)
    return `<b>截至第 ${no(step)} 联，客户号共送达 ${arrivals.length} 次。</b> ${touches.join(' ')}`
  }
  function caseFile(){
    return `<section id="experiment">
      <h2>原工单没出内网，客户号怎么到了云端？</h2>
      <p class="ft-intro">刚发了新版，<code>service-api</code> 的 5xx 服务端错误突然增多。值班同事把最近 30 分钟的调查交给云端 Agent。报告里没有客户号，查不到请求总量。<strong>这两列数据是在哪里消失的？</strong></p>
      <p>OpenAI 发布 Agents API 时，用这道题演示了怎样发出委托。三个子任务分别查发布、错误和依赖，主 Agent 担任报告主笔。本页从它没写出来的地方接着推演。</p>
      <p class="ft-note">以下工单、回件和判据均为虚构。值班组只授权读取 service-api，要求工作文件放在自家 VPC，客户号不能交给托管模型，报告要能比较两版错误率。先看第 03 联，把原记录改成只报次数。</p>
      ${waybill()}
      <div class="cl12-touch" data-cloud-out="inventory" role="status" aria-atomic="true"></div>
      <p>业务系统里原本就有客户号。你能控制的是委托附上哪句话、谁能读到哪条记录，以及工具把哪几列交回模型。第 02 联收窄读权后再看第 03 联，主服务自己的样例还在吗？</p>
      <h3>只换工作卷，重放同一份委托</h3>
      <p>把目前这次留作底单，再回到联单顶端换执行环境。这里约定合作方把工作卷放在团队的 VPC 内，OpenAI 托管沙箱在其外。托管会话始终由 OpenAI 运行。<strong>图中的箭头表示谁把什么交给了谁</strong>，不表示网络路线或所在地区。</p>
      <div class="cl12-controls ft-actions">
        ${button('pin',icon('pin')+'把这次留底','ft-primary')}${button('env','换执行环境','ft-text')}
        ${button('undo','撤销改动')}${button('reset','恢复初始单','ft-reset')}
      </div>
      <p class="cl12-hint">每次改动都另跑一份模拟。底单保留至下次留底或复原。竖线标出整次调查的变化。同一客户号在两个窗口各出现一次，算一个号码、两次送达。</p>
      <div class="cl12-compare" data-cloud-out="compare"></div>
      <div class="cl12-audit" role="status" aria-atomic="true" data-cloud-out="audit"></div>
      <p>把工具放在团队网络里，先在源端剔除样例，只交统计值。这样即使技能和计算环境另有安排，回件里也不会夹带样例。若让子 Agent 读了原记录再摘抄，主笔收到的汇报可以一样干净，传输历史却已经不同。</p>
      <p class="ft-source">核对原委托和执行环境，见发布文 <i>Build cloud agents with a single API call</i> 的 ${own('s2-2','JavaScript 示例逐字段解读')}，以及 ${own('s2-3','沙箱选项')}。数据流是本站构造的一次可能运行，平台留存政策需另查。</p>
    </section>`
  }

  function rates(){
    return `<section id="cloud-rates">
      <h2>新版报错两倍，先回滚吗？</h2>
      <p>调查窗从 14:00 到 14:30。发布记录 D 说 14:08 开始放量。挑出 14:12 到 14:30 这段新旧版本都在接流量的时间，错误记录 E 给了两个数，旧版 8 次，新版 16 次。</p>
      <figure class="cl12-rate">
        <div class="cl12-rate-title"><b>源端核对页</b><span>教学样本 · 共 1,200 次请求</span></div>
        <div class="cl12-bar-labels"><span data-cloud-out="old-count"></span><span data-cloud-out="new-count"></span></div>
        <div class="cl12-load" aria-hidden="true">${Array.from({length:12},()=>'<i></i>').join('')}</div>
        <label class="cl12-slider">把请求分给 v42
          <input data-cloud-plan="newTraffic" type="range" min="400" max="1000" step="100" aria-label="给 v42 的请求总量，单位次">
        </label>
        <div class="cl12-ticks" aria-hidden="true"><span>400</span><span>700</span><span>1,000 次</span></div>
        <figcaption>每格 100 次。你可查源表，主 Agent 只能用交接和补读送达的数据。固定两版错误数，换一组请求量试试。</figcaption>
        <div class="cl12-matrix" data-cloud-out="matrix"></div>
        <p class="cl12-hint" data-cloud-out="gap"></p>
        ${choose('repair','重放第 06 联',repairOptions)}
        <div class="cl12-rerun ft-actions">${button('locate','回看第一处缺口','ft-text')}${button('undo','撤销改动')}${button('reset','恢复初始单','ft-reset')}</div>
        <div class="cl12-report" role="status" aria-atomic="true" data-cloud-out="report"></div>
      </figure>
      <p>让新版接 800 次，再改成 400 次。旧版接走剩下的流量。两次都只看 8 和 16，无法区分“两个版本各有 2% 出错”和“旧版 1%，新版 4%”。分母让你有了调整排查顺序的理由。要定因，还得查请求类型、路由和依赖故障发生的先后。</p>
      <p>如果工作件能补回分母，缺口就出现在交接或后续窗口。如果文件里从来没有这一列，重新读十遍也没有用。试试在第 03 联改成只报次数，然后让第 06 联读文件。接着改成成对统计，在第 04 联省略汇报总量，仍读同一个文件。</p>
      <p class="ft-source">此处假设能按版本和同一时窗重读固定快照。缺分母是一次故障演练。公告只说接近上下文上限时自动压缩，没有给出字段保留表。参见 ${own('s2-4','长会话机制')} 与 ${link('OAI-01','s2-5','Codex 对上下文压缩的解释')}。</p>
    </section>`
  }

  function matrices(r){
    return `<div><b>版本</b><b>源表 · 你可见</b><b>主笔 · 可引用</b></div>`+
      r.source.map((src,i)=>`<div><code>${src.version}</code><span>${pair(src)}<strong>${rate(src)}</strong></span><span>${pair(r.final[i])}<strong>${r.enough?rate(r.final[i]):'无法算率'}</strong></span></div>`).join('')
  }
  function gap(r){
    const reasons={3:'工具只给了次数，工作件也没总量。',4:'子 Agent 写了总量，却没有报给主笔。',5:'主笔收到过总量，压力测试后窗口里没留下这一列。'}
    if(!r.firstGap)return '无需恢复。分母从工具回件一路跟到主窗口。'+(r.ask?'再查源端只会多一次往返。':r.read?'重读文件只起核对作用。':'')
    return '分母最早缺在 '+r.missingAt+'。'+reasons[r.firstGap]+
      (r.ask?'已多查一次源端，按版本补回。':r.read?r.enough?'本次从文件补齐。':'本次重读仍缺，需回源。':'尚未补读。')
  }
  function report(r){
    return `<div><b>第 07 联 · ${r.enough?'调查稿':'待补稿'} · ${r.verdict}。</b> <small>执行环境 · ${r.env.short}。 文件写入 <code>/workspace/outputs/5xx.md</code>。</small></div>
      <p>D　14:08 放量。E　${r.enough?ratesByVersion(r.final):'只有错误数 '+failPair(r.final)+'，请求总量待补'}。P　${r.faults} 次失败里有 21 次伴随依赖超时。</p>
      <p>${r.advice}</p>
      <small>主笔只提建议，未操作线上服务。 ${r.issues.length?'本次还要处理 · '+r.issues.join('、')+'。':'满足本次练习的四个条件。'}</small>`
  }

  function scope(){
    return `<section id="cloud-scope">
      <h2>一次调用交出去的是哪些工作？</h2>
      <p>值班组有观测系统和调查方法。还缺一套能持续调模型、找到合适工具、接回结果、分派工作、在窗口快满时继续推进的运行框架。OpenAI 把 Codex 的这套 <strong>Harness</strong> 作为托管服务提供。另一边，代码要在哪里运行，统计文件写在哪块盘上，开发者可以选。</p>
      <dl class="cl12-contract">
        <div><dt>谁来调度</dt><dd>发布示例在 <code>sessions.create</code> 指定 <code>gpt-6-astra</code>，设 <code>max_concurrent_subagents</code> 为 3。它规定同一时刻最多能跑几个子 Agent。实际分三路，来自这次任务的要求和我们的模拟。</dd></div>
        <div><dt>能调用谁</dt><dd>示例接上名为 <code>observability</code> 的 HTTP MCP 服务，还列出 <code>vault_ids</code>。只看这个字段，无法知道凭据怎样注入、谁看得到明文、撤销何时生效。</dd></div>
        <div><dt>在哪里干活</dt><dd>原例选 <code>openai_hosted</code>，指定 <code>/workspace/capabilities/skills</code> 为能力目录，要求写到 <code>/workspace/outputs</code>。前面的自管场景改了这一项。自托管指南示例先建会话、接通环境，再送任务。</dd></div>
      </dl>
      <h3>定义、调用和返回各管一件事</h3>
      <p><strong>Tool Search</strong> 用时才取相关工具定义，减少常驻上下文，尽量保住缓存。发现了读日志的工具，调用时还要过服务端的授权检查。<strong>Programmatic Tool Calling</strong> 可以在代码里并行查询、串起相关调用、过滤或合并结果，再选哪些放进模型窗口。</p>
      <p>这两项能力都不能单独证明明细留在内网。假如先把原记录交给外部执行环境，再在那边做聚合，模型最后只见统计数，原记录却已经换了地方。正因为有这个反例，联单把投影明确放在团队自己的 MCP 服务上。真实接入还得查计算位置和中途记录。</p>
      <h3>三个窗口可以同时读一份文件</h3>
      <p>随文的多 Agent 指南补上了重要限制。创建子 Agent 不会自动再建环境。主从共用文件系统，能否读取具体路径还要看文件权限。子 Agent 继承已配置的 MCP 工具、相应凭据和允许工具范围，也继承 Web 搜索设置。发布文提到可用自定义函数，指南则明确子 Agent 不支持 <code>function tools</code>。</p>
      <p>指南给出的默认并发上限是 6，不含协调者。示例显式填 3。就算改成 1，三个子任务先后执行，也不会自动收窄读权。真正要限读，我会在工具端约束服务和字段，再用业务身份实测一次拒绝。</p>
      <p>最后，创建或等待动作的 <code>done</code> 只说明该动作结束。事件流可能省略代理间的消息。我们的联单有完整的模拟回件，线上要核对保存的轮次、业务侧收据和最终文件，不能把一条事件当成交付凭证。</p>
      <p class="ft-source">对照 ${own('s2-2','OAI-12 示例字段')}、${link('OAI-14','s2-3','OAI-14 创建与并发')}、${link('OAI-14','s2-4','工具继承')} 和 ${link('OAI-14','s2-5','事件含义')}。另篇 ${link('OAI-03','s2-3','Responses API 的凭据注入做法')} 不能用来解释这里的 Vault。</p>
    </section>`
  }
  function beta(){
    return `<section id="cloud-beta">
      <h2>哪些证据足够让团队试用？</h2>
      <p>这里读的是 <strong>2026 年 9 月 10 日</strong> 的 Public Beta 发布文，与 12 月 19 日归档的指南对照。文中明确说平台维护 Harness，随模型发布提供版本化访问，也可查阅开源 Codex 的核心逻辑。要固定某个线上构建、复现一次失败或回滚，文章没有交代相应保证。</p>
      <p>在执行端，公告列举了 9 家合作方及托管、自有基础设施等路径。团队可以按 CPU、GPU、内存、冷启动、文件与密钥存储来筛选。具体某家的网络、留存和价格条件得逐项验证。只要新旧两个窗口里的内容不同，不能据此声称旧内容已删除。</p>
      <h3>八条客户证言，哪一条能写进预算？</h3>
      <dl class="cl12-quotes">
        <div><dt>第 1 条 · Ciridae</dt><dd>自报评测分从 <b>0.71 到 0.85</b>，并称延迟改善 4 倍。任务集、评分规则、模型是否同时更换都未交代。</dd></div>
        <div><dt>第 4 条 · SafetyKit</dt><dd>自报审核<b>单案成本下降 60%</b>。没有给出案件构成或沙箱费用如何计入。</dd></div>
        <div><dt>第 6 条 · Hypha</dt><dd>自报拆开 Harness 和沙箱后，<b>失败响应减少 86%</b>。请求总量和何为失败均未披露。</dd></div>
      </dl>
      <p>三家公司的观察，不能拼成同一次迁移的预算和成功率承诺。第 8 条 Nash 谈到持久会话与恢复，也推不出一次回滚请求失去回执后可以直接重发。另一家厂商 Anthropic 在 Managed Agents 中明确写了独立追加的会话日志和按段重读。比较两篇，最该追问的是我们的故障记录能否同样被取回。</p>
      <h3>给这支值班团队的建议</h3>
      <p><strong>先做只读的历史工单复跑。</strong>若允许去标识的任务和统计经过托管会话，我会试自管工作卷加内网聚合工具。工作卷运维也可委托、存取约束经核实后满足时，再比较合作方。若连去标识的任务都不得交给外部托管服务，我会保留内网流程。换工作卷解决不了第一联。</p>
      <p>把相同工单按难度配对，固定模型、工具数据和权限，分别用旧流程与托管方案跑。逐单检查证据齐不齐、限制是否守住、失败后能否恢复。若没法固定模型，结果只代表整套方案的差异。复跑发现一例越权，先停下定位再谈速度。</p>
      <p>发布时写明 API 本身无额外附加费，仍按 Token 和工具付费。以所有尝试的实际账单和人工复核成本为分子，核清沙箱与合作方用量是否已含，避免重算。分母只数证据齐全、遵守限制的交付，零份就报告零成功。换模型、Harness 或工具版本后重测。</p>
      <p class="ft-source">见 <i>What our customers are saying</i> 的 ${own('s3-1','8 条原始证言索引')}、<i>An open-source foundation</i> 与 <i>Start building</i> 的 ${own('s2-5','开源和费用口径')}、${own('s6','未决事项')}，以及 ${link('Anth-11','s2-5','Anth-11 会话日志与上下文窗口')}。</p>
    </section>`
  }

  const routes=['file','mcp']
  const names={file:'工作卷',mcp:'评语 MCP'}
  const beforeWord=k=>names[k]+(k==='mcp'?' ':'')
  function review(){
    return `<section id="cloud-review">
      <h2>换成匿名评审，你会派稿吗？</h2>
      <p>编辑部请甲、乙两名子 Agent 审同一篇稿，提交前不得通过工作卷或评语 MCP 直接读到彼此的草稿。两人有独立上下文，任务指令里也没有评语。编辑想知道，照现在的配置能不能开始试评。</p>
      <p>先用两份空白样件，分别以甲、乙身份试读对方的文档。<strong>只按这两条路径签字。</strong> 附上能证明你判断的回执。再换一个条件，找出会让你改判的证据。</p>
      <div class="cl12-proof">
        <div class="cl12-revhead"><b>派稿前的试读记录</b><span data-cloud-out="round"></span></div>
        <div class="cl12-set">
          <label class="cl12-choice"><span>评审工作卷</span><select data-cloud-review="file">${options([['shared','一场会话 · 共用工作卷'],['split','两场会话 · 独立挂载']])}</select></label>
          <label class="cl12-choice"><span>工具开放范围</span><select data-cloud-review="mcp">${options([['all','题目和全组草稿'],['question','只查题目']])}</select></label>
        </div>
        <p class="cl12-hint">工作卷与评语 MCP 的读写边界请用下方空白样件试读核实。工具由同一个服务端检查。修改配置即新开一轮，不沿用旧回执。同一轮改用另一份依据签字，会保留前一份记录。</p>
        ${routes.map(k=>`<div class="cl12-probe">
          ${button('probe-'+k,'试读'+names[k])}
          <span data-cloud-proof="${k}">还没有回执</span>
          <label class="cl12-check"><input type="checkbox" data-cloud-cite="${k}" disabled aria-label="附上${beforeWord(k)}回执"><span>附回执</span></label>
        </div>`).join('')}
        <div class="ft-actions">${button('hold','退回调整')}${button('allow','可以试评','ft-primary')}${button('again','清空试读','ft-reset')}</div>
        <div class="cl12-response" role="status" aria-atomic="true" data-cloud-out="response"></div>
        <div class="cl12-signed" data-cloud-out="signed"></div>
      </div>
      <p>即使两份拒读都拿到了，若主编又把甲的意见直接写进乙的指令，就多出一条应检查的传递路径。把能证明的范围写在结论旁，下次改动才知道该回去查哪一联。</p>
      <p class="ft-source">题中权限来自编辑部的模拟配置。核对 ${link('OAI-14','s2-4','哪些能力会传给子 Agent')}，或回看 ${own('experiment','5xx 调查的第 02 联')}。</p>
    </section>`
  }
  function mountReview(host,out){
    const find=(attr,key)=>host.querySelector('[data-cloud-'+attr+'="'+key+'"]')
    const choice=k=>find('review',k)
    const cite=k=>find('cite',k)
    const reply=msg=>{out('response').textContent=msg}
    const outcomes={hold:'退回调整',allow:'可以试评'}
    let round=1,receipts={}
    const signed=new Map()
    function clear(){
      receipts={}
      out('round').textContent='第 '+round+' 轮'
      for(const k of routes){
        cite(k).checked=false
        cite(k).disabled=true
        find('proof',k).textContent='还没有回执'
      }
    }
    function ledger(){
      const entries=[...signed.values()]
      const done=new Set(entries.map(entry=>entry.decision)).size===2
      out('signed').innerHTML=entries.map(entry=>`<p><b>第 ${entry.round} 轮 · ${outcomes[entry.decision]}。</b> ${entry.desc}。 ${entry.evidence}。</p>`).join(' ')+
        (done?'<p>相反决定的依据可以从回执查到。试读获准只能证明有这条路径，没有证据表明真实稿件已被读过。</p>':'')
      return done
    }
    function trial(k){
      const permit=choice(k).value===(k==='file'?'shared':'all')
      receipts[k]={permit}
      const result=permit?'准读':'拒读'
      find('proof',k).textContent='甲读乙 · '+result+'，乙读甲 · '+result
      cite(k).disabled=false
      reply(beforeWord(k)+'双向'+result+'。选择要随决定附上的回执。')
    }
    function decide(decision){
      const cited=routes.filter(k=>receipts[k]&&cite(k).checked)
      const open=cited.filter(k=>receipts[k].permit)
      if(!cited.length)return reply('决定还缺证据。用空白样件试读，勾选要附上的回执，再签字。')
      if(decision==='allow'){
        if(open.length)return reply(open.map(beforeWord).join('和')+'仍准许互读。独立上下文挡不住这条路，请调整决定或配置。')
        if(cited.length!==2){
          const other=routes.find(k=>!cited.includes(k))
          return reply('只证明了'+beforeWord(cited[0])+'拒读。'+beforeWord(other)+(receipts[other]?'的回执也得核对并附上。':'还没有试读，先查这条路。'))
        }
      }else if(!open.length){
        return reply(cited.length===2?'两份回执都拒读。按题目只检查这两条直读路径，哪一条还需要退回？请重新签字。':'这张拒读回执不能证明两人能互读。要退回调整，请指出哪条路径放行了。')
      }
      const desc=(choice('file').value==='shared'?'同卷':'分卷')+'，'+(choice('mcp').value==='all'?'可查全组草稿':'只查题目')
      const evidence=cited.map(k=>beforeWord(k)+(receipts[k].permit?'准读':'拒读')).join('、')
      // Distinct signed evidence is append-only until an explicit reset.
      const id=JSON.stringify([round,decision,cited])
      if(signed.has(id))return reply('第 '+round+' 轮已按这组回执签过相同决定。原记录保留，不重复登记。')
      signed.set(id,{round,decision,desc,evidence})
      const done=ledger()
      reply('第 '+round+' 轮已签“'+outcomes[decision]+'”。'+
        (decision==='allow'?'两条直读路径均拒绝。':'一条准读就足以退回。')+
        (done?'两份相反决定均有依据，核对下面的签字记录。':'再试着改变条件，拿到足以反转决定的回执。'))
    }
    host.querySelector('#cloud-review').addEventListener('change',e=>{
      if(e.target.hasAttribute('data-cloud-review')){
        round++
        clear()
        reply('已换配置。第 '+round+' 轮要重新试读，前一轮的回执不能随本轮签字。')
      }else if(e.target.hasAttribute('data-cloud-cite')){
        const used=routes.filter(k=>cite(k).checked)
        reply(used.length?'本轮拟附 '+used.map(k=>names[k]).join('、')+' 的回执。':'还没附回执。')
      }
    })
    host.querySelector('#cloud-review').addEventListener('click',e=>{
      const action=e.target.closest('button')?.dataset.cloudDo
      if(!action)return
      if(action.startsWith('probe-'))trial(action.slice(6))
      else if(action==='hold'||action==='allow')decide(action)
      else if(action==='again'){
        for(const k of routes)choice(k).selectedIndex=0
        round=1
        signed.clear()
        clear()
        ledger()
        reply('已恢复初始配置，签字记录已清空。')
      }
    })
    clear()
    reply('尚未签字。先拿一张试读回执。')
  }
  function mount(host){
    const one=s=>host.querySelector(s)
    const many=s=>[...host.querySelectorAll(s)]
    const out=k=>one('[data-cloud-out="'+k+'"]')
    const cmd=k=>one('[data-cloud-do="'+k+'"]')
    const control=k=>one('[data-cloud-plan="'+k+'"]')
    const rows=many('[data-cloud-step]')
    const controls=many('[data-cloud-plan]')
    const history=[]
    let plan={...original},baseline=run(original),step=3,r=run(plan)

    function select(n){
      step=Math.min(7,Math.max(1,n))
      rows.forEach((node,i)=>{
        node.tabIndex=i===step-1?0:-1
        if(i===step-1)node.setAttribute('aria-current','step')
        else node.removeAttribute('aria-current')
      })
      for(const block of many('[data-cloud-controls]'))block.hidden=Number(block.dataset.cloudControls)!==step
      cmd('prev').disabled=step===1
      cmd('next').disabled=step===7
      out('position').textContent=no(step)+' / 07 · '+steps[step-1]
      if(out('title').textContent!==titles[step-1])out('title').textContent=titles[step-1]
      out('receipt').innerHTML=receipt(r,step)
      out('origin').innerHTML=origin(r,step)
      // The step cursor has a prefix of the trace. Pinned and current totals
      // below always compare complete runs, even while replaying an early step.
      const arrivals=r.sent.filter(s=>s.step<=step)
      out('seen').textContent=nameIds(uniqueIds(arrivals))
      const received=inventory(arrivals,step)
      if(out('inventory').innerHTML!==received)out('inventory').innerHTML=received
      const known=step===4?r.relay:step===5?r.after:r.final
      out('knows').textContent=step<4?'尚未收到两版汇报':complete(known)?'能，有两版总量':'不能，只有报错数'
    }
    function render(msg=''){
      r=run(plan)
      for(const node of controls){
        const value=plan[node.dataset.cloudPlan]
        if(node.type==='checkbox')node.checked=value
        else if(node.value!==String(value))node.value=value
      }
      const routes=paths(r)
      rows.forEach((node,i)=>{
        const [direction,...values]=routes[i]
        node.dataset.cloudPath=direction
        const cells=node.querySelectorAll('.cl12-grid>span:not(.cl12-wire)')
        cells.forEach((cell,j)=>{cell.textContent=values[j]})
        const labels=['业务系统','工作卷','托管会话']
        const order=direction==='write'?[2,1]:[0,1,2]
        const trace=order.filter(i=>values[i]).map(i=>labels[i]+' '+values[i]).join(direction==='plain'?'，':' 交给 ')
        node.setAttribute('aria-label',no(i+1)+' '+steps[i]+'。'+trace)
      })
      out('env').textContent=r.env.short
      select(step)
      out('compare').innerHTML=comparison(r,baseline)
      const audit=(msg?msg+' ':'')+'七联跑完后，'+(r.issues.length?'本单待处理 · '+r.issues.join('、')+'。':'本单已满足题设，留存期限仍需另核。')
      if(out('audit').textContent!==audit)out('audit').textContent=audit
      for(const el of many('[data-cloud-do="undo"]'))el.disabled=!history.length
      const [old,latest]=r.source
      out('old-count').textContent='v41 · '+fmt(old.total)+' 次'
      out('new-count').textContent='v42 · '+fmt(latest.total)+' 次'
      many('.cl12-load i').forEach((cell,i)=>cell.classList.toggle('cl12-new',i>=old.total/100))
      control('newTraffic').setAttribute('aria-valuetext','新版 '+fmt(latest.total)+' 次，旧版 '+fmt(old.total)+' 次')
      out('matrix').innerHTML=matrices(r)
      out('gap').textContent=gap(r)
      cmd('locate').textContent=r.firstGap?'回看第 '+no(r.firstGap)+' 联的缺口':'回看第 03 联的回件'
      const text=report(r)
      if(out('report').innerHTML!==text)out('report').innerHTML=text
    }
    const update=e=>{
      const node=e.target
      const key=node.dataset.cloudPlan
      if(!key)return
      const value=node.type==='checkbox'?node.checked:node.type==='range'?Number(node.value):node.value
      if(plan[key]===value)return
      history.push(plan)
      plan={...plan,[key]:value}
      render(key==='env'?'执行地点已换，交给托管会话的字段不变。':'')
    }
    host.addEventListener('input',e=>{if(e.target.type==='range')update(e)})
    host.addEventListener('change',update)
    host.addEventListener('keydown',e=>{
      const row=e.target.closest('[data-cloud-step]')
      if(!row||e.altKey||e.metaKey||e.ctrlKey)return
      const position=Number(row.dataset.cloudStep)
      const to={ArrowUp:position-1,ArrowDown:position+1,Home:1,End:7}[e.key]
      if(to==null)return
      e.preventDefault()
      select(to)
      rows[step-1].focus()
    })
    host.addEventListener('click',e=>{
      if(e.target.closest('#cloud-review a[href="#source/OAI-12/experiment"]'))select(2)
      const btn=e.target.closest('button')
      if(!btn||btn.closest('#cloud-review'))return
      if(btn.dataset.cloudStep)return select(Number(btn.dataset.cloudStep))
      switch(btn.dataset.cloudDo){
        case 'prev':
        case 'next':
          select(step+(btn===cmd('prev')?-1:1))
          if(btn.disabled)rows[step-1].focus()
          break
        case 'pin':baseline=r;render('已把本次结果留底。');break
        case 'env':control('env').focus();break
        case 'locate':select(r.firstGap||3);rows[step-1].focus();break
        case 'undo':
          if(!history.length)break
          plan=history.pop()
          render('已撤销上次改动。')
          if(btn.disabled)btn.parentElement.querySelector('[data-cloud-do="reset"]').focus()
          break
        case 'reset':
          history.length=0
          plan={...original}
          step=3
          baseline=run(original)
          render('已恢复初始调查和底单。')
          break
      }
    })
    render()
    mountReview(host,out)
  }
  window.studyFeatures['OAI-12']={
    title:'文件留在内网，模型读到了什么？',menu,
    render:()=>caseFile()+rates()+scope()+beta()+review(),mount
  }
})()
