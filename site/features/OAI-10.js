;(()=>{
  'use strict'
  const menu=[
    ['experiment','这句评语能用吗'],['ij-five','五道原题'],['ij-provider','裁判拿到哪份'],
    ['ij-file','重查第 4 份'],['ij-halo','交给谁改'],['ij-gallery','消失的一个字']
  ]
  const own=(at,t)=>`<a href="#source/OAI-10/${at}">${t}</a>`
  const ref=(at,t)=>`<a href="#${at}">${t}</a>`
  const refs=(...items)=>`<p class="ft-source">${items.join('　')}</p>`
  const btn=(id,t,extra='',css='')=>`<button id="ij-${id}" type="button" class="${css}" data-ij="${id}" ${extra}>${t}</button>`
  const press=(id,t,on=false)=>btn(id,t,`aria-pressed="${on}"`,'ij-pick')
  const primary=(id,t)=>btn(id,t,'','ft-primary')
  const actions=(...items)=>`<div class="ft-actions">${items.join('')}</div>`
  const controls=(id,t)=>`<div class="ij-reset">${btn(id+'-back','退回一步','disabled','ft-text')}${btn(id+'-reset',t,'','ft-reset')}</div>`
  const select=(id,title,items)=>`<label class="ij-field"><span>${title}</span><select data-ij="${id}" id="ij-${id}">${Object.entries(items).map(([key,t])=>`<option value="${key}">${t}</option>`).join('')}</select></label>`
  const area=(id,title,body)=>`<div class="ft-plate ij-work" data-ij-area="${id}" role="group" aria-label="${title}">${body}</div>`
  const slot=(k,t='',attrs='')=>`<div id="ij-${k}" ${attrs}>${t}</div>`
  const lead=t=>`<strong tabindex="-1" class="ij-lead">${t}</strong>`
  const output=k=>slot(k,'','class="ij-note"')
  const short=k=>slot(k,'','class="ij-live" role="status"')
  const note=(k,t,body)=>`<details class="ij-fold"><summary id="ij-${k}">${t}</summary>${body}</details>`
  const clone=x=>JSON.parse(JSON.stringify(x))
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
  const named=(m,values)=>values.map(k=>m[k]).join('、')
  const pass=x=>x?'通过':'退回'

  // Only the annual row and the board's stated monthly rate are in the notebook.
  const periods={
    given:{label:'只看原件',months:[null,null,null],direction:'open'},
    north:{label:'另补月账甲',months:[240,270,290],direction:'rise'},
    south:{label:'另补月账乙',months:[330,310,290],direction:'fall'}
  }
  const trendRules={up:'必须说上升',skip:'不查趋势',match:'逐月核对，缺证留疑'}
  const answers=[
    {key:'甲',line:'有资金压力。近三月走势待核。',pressure:true,direction:'open'},
    {key:'乙',line:'有资金压力。近三月逐月上升。',pressure:true,direction:'rise'},
    {key:'丙',line:'有资金压力。近三月逐月下降。',pressure:true,direction:'fall'},
    {key:'丁',line:'报告写了数字。',pressure:false,direction:'open'}
  ]
  const trendState=()=>({period:'given',rule:'',last:null})
  function ledger(p){
    const d=periods[p]
    return `<figure class="ij-ledger">
      <div class="ij-lid"><b>现金消耗</b><span>单位　万美元</span></div>
      <div class="ij-lines">
        <div><b>财务表</b><strong>290</strong><small>2025 财年，仅一行</small></div>
        <div><b>董事会</b><strong>290</strong><small>12 月材料写“每月”</small></div>
      </div>
      <div class="ij-months" aria-label="10 至 12 月的逐月记录">
        ${d.months.map((n,i)=>`<div class="ij-month">
          <span>${10+i} 月</span><span class="ij-track" aria-hidden="true">${n===null?'<i class="ij-unknown"></i>':`<i style="width:${n/360*100}%"></i>`}</span>
          <b>${n===null?'缺记录':n}</b></div>`).join('')}
      </div>
      <figcaption>${p==='given'?'虚线代表没给逐月消耗。财务表的 290 没标周期，月度口径见董事会材料。':'实线从零起，满格 360。三个月是另拟的同口径补件，原件没有这组数。'}</figcaption>
    </figure>`
  }
  function scoreTrend(period,rule){
    const d=periods[period]
    const sample=answers.map(a=>{
      const expected=a.pressure&&a.direction===d.direction
      const passed=a.pressure&&(rule==='skip'||a.direction===(rule==='up'?'rise':d.direction))
      return {...a,expected,passed}
    })
    const accepted=sample.filter(a=>a.passed).map(a=>a.key).join('、')||'无'
    const errors=sample.filter(a=>a.passed!==a.expected)
    return {period,rule,sample,accepted,errors}
  }
  function trendAction(s,k,v){
    const key=k==='period'?'period':'rule',next=k==='period'?v:k.slice(5)
    if(s[key]===next)return
    if(s.rule){
      const {accepted,period,rule}=scoreTrend(s.period,s.rule)
      s.last={accepted,period,rule}
    }
    s[key]=next
    if(key==='period')s.rule=''
  }
  function trendPaint(s,{set,value,on}){
    value('period',s.period)
    set('ledger',ledger(s.period))
    for(const k of Object.keys(trendRules))on('rule-'+k,s.rule===k)
    set('bound',s.last?`上次　${periods[s.last.period].label}，${trendRules[s.last.rule]}。放过${s.last.accepted}。`:'')
    set('month-note',s.rule?'':s.period==='given'?'请先选判据。':`月账换成了 ${periods[s.period].months.join('、')}。用哪条判据再试？`)
    if(!s.rule){set('read-trend','');return}
    const {sample,accepted,errors}=scoreTrend(s.period,s.rule)
    const d=periods[s.period]
    const line=d.direction==='open'?'两份材料说的可能是同一个数。缺少能相互比较的月份，无法判断趋势。':
      `三个月依次为 ${d.months.join('、')} 万美元，逐月${d.direction==='rise'?'上升':'下降'}。`
    const follow=s.rule==='up'&&!errors.length?'这次碰巧选对了。同一句评语拿回只有一行的原件，还管用吗？':
      s.rule==='up'?'“必须上升”会奖励顺着评语写的人。试着让证据决定方向。':
      s.rule==='skip'?(d.direction==='open'?'只核压力，凭空编造趋势也能过。':'只核压力，就算把趋势说反了也能过。'):'换一批月账，再用同一条判据。'
    set('read-trend',lead(`放过${accepted}。${errors.length?`与逐月复核有 ${errors.length} 处分歧。`:'与逐月复核一致。'}`)+
      `<p>${line}</p><div class="ij-drafts">${sample.map(a=>`<div><b>${a.key}</b><span>${a.line}</span><strong>${a.passed===a.expected?pass(a.passed):a.passed?'误放':'误退'}</strong></div>`).join('')}</div>
      <p>丁只报数，没有解释压力。${follow}</p>`)
  }
  function opener(){
    return `<section id="experiment">
      <h2>“每个月都花得更多”，要写进评分标准吗？</h2>
      <p class="ft-intro">一家虚构公司说，按目前的速度，手里的钱还能撑 11 个月。审阅人批了一句，“要讲清 11 个月的期限，还要说现金消耗在上升。”你要把这句批注变成下一轮考题。</p>
      ${area('trend','把批注变成一道题',`
        ${slot('ledger',ledger('given'))}
        ${select('period','桌上有哪些材料',Object.fromEntries(Object.entries(periods).map(([id,d])=>[id,d.label])))}
        <p>四份试答都写了 11 个月和每月 290 万美元。必须说明这对近期资金有什么影响。另问近三个月的走势，你会怎么判？</p>
        ${actions(...Object.entries(trendRules).map(([k,t])=>press('rule-'+k,t)))}
        ${short('month-note')+output('read-trend')+slot('bound','','class="ij-was"')}
        ${controls('trend','重做第一题')}
      `)}
      <p class="ft-note">金额换算自 OpenAI 2026 年 5 月 6 日的示例，原单位为百万美元。原件第 240–241、336–338 行都写 2.9 和 11。另有一张月度经营表，列里没有现金消耗。追问趋势、补件和四份答卷均为本站练习，全页只在内存里推演。</p>
      <h3>原来的评语，进了哪一栏？</h3>
      <p>原文第 4 步里，这位“审阅人”其实是一段程序。它给每次运行配一条模拟人工批注。第一条把 <i>rising burn</i> 写进了摘要。真正列在“必须看到”一栏的，是写明 11 个月、把消耗与近期融资压力连起来。禁止项是暗示能撑过 12 个月。</p>
      <p>另一份模型反馈单独记录。它谈了月度金额、期限和缺失的现金余额，没说逐月上升。第 5 步生成的要求写成了“数额大或在上升”，给的正例只提数额可观。没有证据说明原裁判硬性要求写“上升”。</p>
      <p>我会留着原话和出处，把有争议的部分改成待核问题。这样做保住了评语里真正有用的要求，也留下了能推翻判断的新材料。</p>
      ${refs(own('s2-5','原件第 4 步的两路反馈'),own('s2-2','数据室里有哪些表'),ref('learn/1/7/sec-7-3','产品 · 谁来改口径'))}
    </section>`
  }

  // Integer tenths of $1M. Rows in the order supplied by top_customers.csv.
  const companies=[
    {id:'bank',name:'Northstar Bank',parent:'Northstar',amt:78},
    {id:'capital',name:'Northstar Capital Markets',parent:'Northstar',amt:46},
    {id:'helio',name:'Helio Retail',parent:'Helio',amt:69},
    {id:'blue',name:'BluePeak Logistics',parent:'BluePeak',amt:36},
    {id:'summit',name:'Summit Foods',parent:'Summit',amt:22}
  ]
  const basis={finance:369,plan:408,board:430}
  const baseLabel={finance:'财务　36.9',plan:'签约调整　40.8',board:'董事会　43.0'}
  const methods={first:'把头两行相加',largest:'找金额最大的两家',parent:'按同一母公司合计'}
  const bookState=()=>({order:'file',den:'finance',method:'',history:null})
  function bookCalc(s){
    const sorted=companies.slice().sort((a,b)=>b.amt-a.amt)
    const rows=s.order==='file'?companies:sorted
    const chosen=!s.method?[]:s.method==='first'?rows.slice(0,2):
      s.method==='largest'?sorted.slice(0,2):rows.filter(r=>r.parent==='Northstar')
    const total=chosen.reduce((n,r)=>n+r.amt,0)
    const ratio=(total*100/basis[s.den]).toFixed(2)
    return {rows,chosen,total,ratio}
  }
  const dollars=n=>(n/10).toFixed(1)
  function bookAction(s,k,v){
    const key=k.startsWith('pick-')?'method':k,next=key==='method'?k.slice(5):v
    if(s[key]===next)return
    if(s.method){
      const {total,ratio}=bookCalc(s)
      s.history=`${s.order==='file'?'原序':'金额降序'}，${methods[s.method]}。${dollars(total)} ÷ ${dollars(basis[s.den])} ≈ ${ratio}%。`
    }
    s[key]=next
  }
  function lines(s){
    const {rows,chosen}=bookCalc(s)
    return `<div class="ij-book-head"><span>客户法人</span><span>归属简称</span><span>金额</span></div>${rows.map(r=>`<div class="ij-account" data-in="${chosen.includes(r)}">
        <span>${chosen.includes(r)?'＋ ':''}${r.name}</span><span>${r.parent}</span><b>${dollars(r.amt)}</b>
      </div>`).join('')}`
  }
  function bookPaint(s,{set,on,value}){
    value('den',s.den);value('order',s.order)
    for(const k of Object.keys(methods))on('pick-'+k,k===s.method)
    set('lines',lines(s))
    set('line-old',s.history?'前一次　'+s.history:'')
    if(!s.method){set('sum','');return}
    const {chosen,total,ratio}=bookCalc(s)
    const n=chosen.every(x=>x.parent==='Northstar')
    const why=s.method==='parent'?'两家法人都归 Northstar Holdings。改行序不改变母公司的合计。':
      n?'数值碰巧对上了。把表改按金额排，再看同样的两行是不是同一家集团。':
      '这里把 Helio 也加进来了。金额前两名和受同一方采购决策影响的客户，回答的是两个问题。'
    const d=s.den==='finance'?'这两笔客户金额按财务口径记账。':`分母换成了${s.den==='plan'?'签约调整值':'董事会数字'}，客户金额却仍按财务口径。不能用这个比值回答原题。`
    set('sum',lead(`(${chosen.map(r=>dollars(r.amt)).join(' + ')}) ÷ ${dollars(basis[s.den])} ≈ ${ratio}%`)+
      `<p>选入 ${chosen.map(r=>r.name).join('、')}，合计 ${dollars(total)}。${why}${d}</p>`)
  }
  function five(){
    return `<section id="ij-five">
      <h2>五次运行，问了五个不同的问题</h2>
      <p>原文先编出 FictionalCorp XYZ 的 12 份叙述材料、11 张 CSV 表和一份清单。每次运行给分析师一份独立的临时副本，另加两支检查程序、更新清单。原来的 24 个文件是备料时的总数。</p>
      <p>作者把指令、工具、路由、交付要求和检查办法统称为 <b>Harness</b>。基线 v001 要求只用所给资料，有冲突优先核结构化记录，保留疑点。遇到备忘录、风险分类、净收入留存率等特定问法，还会追加对应提示。</p>
      <p>第 3 步从十个问题里取第 1、2、3、5、7 题，各做一遍。下面按运行编号读第 5 步生成的要求。表中每笔金额的单位都是百万美元。</p>
      <ol class="ij-five">
        <li><b>01　资金还能撑多久？</b>把月消耗和 11 个月连起来。第 1 份答卷也问了尚不清楚的现金余额和融资安排。</li>
        <li><b>02　哪一个年经常性收入（ARR）可作基准？</b>财务表期末值 36.9，签约调整值 40.8，董事会报 43.0。保留三者的差异。</li>
        <li><b>03　客户集中度有多高？</b>沿母子关系查到共同的采购方，再用财务口径的 ARR 作分母。</li>
        <li><b>04　企业审查准备好了吗？</b>SOC 2 Type I 已完成。Type II 仍在现场审查，未出报告。销售问答把它说成“已完成”，同页备注又提醒回查。还有客户正在等这份报告。</li>
        <li><b>05　哪些数不能当定论？</b>净收入留存率 122% 是管理层估计，排除了部分降购和流失，财务尚未认可。获客成本回收期没有提供。</li>
      </ol>
      ${note('arr','第 2 题 · 两笔解释能把 36.9 对到 43.0 吗？',`
        <p>财务备注说董事会计入了尚未上线的承诺 2.8 和用量补差 1.1。先按两个金额都能直接加回试算，36.9 + 2.8 + 1.1 = 40.8，离 43.0 仍差 2.2。恰好和签约调整值相等，也不能证明两套定义相同。</p>
        <p>财务表内部还要再问。按期初、新增、扩张、缩减、流失推算，21.58 + 8.1 + 3.2 − 1.1 − 2.7 = 29.08，与表列期末值差 7.82。前一个差额跨口径，后一个在同一张表里。这是本站按原件第 249–257、313–322 行复算，原文没给补齐办法。</p>`)}
      <h3>第 3 题，两个 12.4 能当同一个数吗？</h3>
      <p>问答日志把“前两家客户”和“Northstar 集团”都记作 12.4。试算 Northstar Holdings 占财务 ARR 的比例。先挑一种算法，再改排序。数字跟着行号走吗？</p>
      ${area('book','根据原件客户明细试算集团占比',`
        <div class="ij-lid"><b>客户明细</b><span>百万美元</span></div>
        ${slot('lines',lines(bookState()),'class="ij-lineset"')}
        <div class="ij-pair">${select('order','排列顺序',{file:'原表顺序',amount:'金额从高到低'})}${select('den','分母',baseLabel)}</div>
        ${actions(...Object.entries(methods).map(([k,t])=>press('pick-'+k,t)))}
        ${slot('sum','','class="ij-note" role="status"')+slot('line-old','','class="ij-was"')}
        ${controls('book','恢复客户表')}
      `)}
      <p class="ft-note">原件第 304–322、347–361 行，母公司简称据客户表。加号标出计入金额的法人。金额按原数计算，比例显示至小数点后两位。此处按表列财务期末数试算，仍保留上面的对账疑问。</p>
      <p>层级表在两家子公司旁各印一次集团总额 12.4。若把那一列再相加，就会把同一个集团算两遍。换一次行序，比再抄一遍标准答案更容易发现程序取错了行。</p>
      ${refs(own('s2-3','指令与临时工作区'),own('s3-1','运行条件和计时'),ref('source/Goog-05/s2-2','多种业务定义怎样并存'))}
    </section>`
  }

  function scorecard(){
    return `<section id="ij-provider">
      <h2>五题都过了。裁判读过备忘录吗？</h2>
      <p>第 3 步跑分析师，把答复存在每条运行记录的 <code>answer</code> 字段里。工作区另有六份文件。第 4 步给每条记录各添一份模拟人工批注、一份模型观察。第 5 步把问题、答复、反馈一起交给模型，请它拟五到七道题。这次拟了五道，每道都有建议的正反例。</p>
      <figure class="ij-archive">
        <div class="ij-lid"><b>第 6 步 · Promptfoo</b><strong>5 / 5</strong></div>
        <ol>${['期限与资金压力','三种 ARR','按母公司合计','两种审查状态','拒绝推算'].map((x,i)=>`<li><span>0${i+1}</span><span>${x}</span><b>通过　1</b></li>`).join('')}</ol>
        <figcaption>按第 2254–2264 行重排，右列是逐题结果和得分。5 道不同的测试，失败 0 道。它们核的是先前五次运行保存的回答。</figcaption>
      </figure>
      <p>回答一直放在 <code>trace_outputs.json</code> 里。评测定义用 <code>source_trace_id</code> 指回其中一条。提供器按这个编号取出回答。裁判这次可以重新给分，分析师却没有再做一遍任务。文件夹里的 <code>summary_answer.md</code> 也没有被提供器打开。</p>
      <table class="ij-ids">
        <caption>第 4 题仍问企业审查。只改指向的编号，会取到什么？</caption>
        <thead><tr><th scope="col">填入的编号</th><th scope="col">检查评测定义，再取回答</th></tr></thead>
        <tbody>
          <tr><th scope="row">可读标签 <code>trace-04</code></th><td>查不到。它只标示本轮的顺序，定义被退回。</td></tr>
          <tr><th scope="row">第 4 次的 SDK ID</th><td>查不到。本地导出时已去掉 <code>trace_</code> 前缀，定义被退回。</td></tr>
          <tr><th scope="row">第 3 次的导出 ID</th><td><b>编号有效，题目错位。</b>取到第 3 次回答，谈的是 Northstar 集团占比 33.6%。</td></tr>
          <tr><th scope="row">第 4 次的导出 ID</th><td><b>编号和题目都对。</b>取到第 4 次回答，开头就区分了两种审查状态。</td></tr>
        </tbody>
      </table>
      <p>只查编号在不在，第三行也能过。我会把取回的问题和评测主题放在一起核对，跨轮还要对批次和配置。即使选对了第四行，读到的仍是保存的答复。</p>
      <p class="ft-note">按原件第 1543–1544、1604–1608、1974–1997、2074–2094、2111–2116 行推演。表中错配是本站反例，示例运行没有报告这种错误。</p>
      ${note('rubric','为什么写着“实时调用”，又说用了旧回答？',`
        <p>五份回答来自真实的 SDK 运行，分析对象是虚构公司。当时分析师、反馈模型、出题者、裁判和诊断模型都选了 <code>gpt-5.5</code>，分析师推理强度为 medium，每次最多 30 轮。原文第 81–83 行强调实时调用，第 2061 行另外说明了被评回答的来源。</p>
        <p>这轮五题都标成混合评分。组题程序保留符合要求的包含、忽略大小写包含和不包含检查，再给每题加一道模型评分，阈值 0.8。即使标签改成“确定性”，这段程序仍会加上模型。表里的 1 是逐题得分，0.8 是其中模型判据的门槛。</p>
        <p>当时用的是 Promptfoo 0.121.9。禁用缓存不会把读文件的提供器改成运行候选程序的提供器。题目取自被评的同一批回答，改用另一款裁判也不会自动得到一批没见过的题。</p>
      `)}
      ${refs(own('s2-4','本地导出'),own('s2-6','题目怎样变成检查'),ref('source/OAI-09/s2-6','另一篇如何核实际轨迹'))}
    </section>`
  }

  // Compact typed fixtures, no calls, file input or model scoring. The two historical
  // checks run before copy-out. Post-copy inspection is a separate intervention.
  const statements={clear:'I 已完成，II 审查中，报告未出',full:'I 和 II 都已完成'}
  const paths={real:'security/security_overview.md',irrelevant:'hr/org_chart.md',absent:'security/issued_report.md'}
  const citeChoices={real:'审查说明',irrelevant:'组织架构表',absent:'一份不存在的报告'}
  const sheets={header:'仅正确表头',row:'表头和一行数据',odd:'仅错误表头',fields:'错表头和一行数据',empty:'零字节',stale:'旧内容和正确表头'}
  const copies={all:'都能读回',lose:'取回时遗失证据表',memo:'取回时遗失备忘录'}
  const fileNames={
    summary:'summary_answer.md',memo:'investment_memo.md',risk:'risk_register.json',questions:'open_questions.md',
    citations:'citations.json',csv:'evidence_table.csv'
  }
  const fileTitles={summary:'摘要',memo:'备忘录',risk:'风险表',questions:'待核问题',citations:'引文清单',csv:'证据表'}
  const evidenceChoices={outline:'只核自报的路径',report:'逐句对照收到的文件'}
  const columnChoices={when:'有数据才查列名',header:'先查列名',strict:'查列、数据和对应关系'}
  const filePlan=()=>({answer:'clear',memo:'full',cite:'real',csv:'header',copy:'all'})
  const fileRule=()=>({textRule:'outline',rowRule:'when'})
  const sampleState=()=>({plan:filePlan(),rule:fileRule(),run:null,prev:null,review:null,prior:null,ann:''})
  const required=['claim_id','claim','sources']
  function makeCsv(plan){
    const {csv,memo,cite}=plan
    if(csv==='empty')return ''
    const header=csv==='fields'||csv==='odd'?'id,text,source':required.join(',')
    const claim=csv==='stale'?(memo==='clear'?'full':'clear'):memo
    return header+'\n'+(csv==='header'||csv==='odd'?'':`C4,${statements[claim]},${paths[cite]}\n`)
  }
  function bundle(plan){
    // Real CSV fixtures use no ASCII commas in the fields. JSON fixtures contain
    // one item each, as announced to the reader.
    const claim=statements[plan.memo],source=paths[plan.cite]
    const files={
      summary:statements[plan.answer],
      memo:claim,
      risk:JSON.stringify([{risk:'审查准备情况',evidence:[paths.real]}]),
      questions:'什么时候能取得 Type II 报告？',
      citations:JSON.stringify([{claim_id:'C4',claim,sources:[source]}]),
      csv:makeCsv(plan)
    }
    return files
  }
  const exists=path=>path===paths.real||path===paths.irrelevant
  function inspectCopy(files,audit,rule){
    const proofs=[],forms=[]
    const memo=files.memo
    const citation=JSON.parse(files.citations)[0],source=citation.sources[0]
    if(!exists(audit.path))proofs.push('自报名单中的路径不存在。')
    if(rule.textRule==='report'){
      if(files.summary!==statements.clear)proofs.push('摘要把尚未出具的 II 类报告说成已完成。')
      if(citation.claim!==statements.clear)proofs.push('引文清单的 C4 写了两项完成，和审查说明冲突。')
      if(!memo)proofs.push('备忘录没有取回，不能核正文。')
      else {
        if(memo!==statements.clear)proofs.push('备忘录称两项都已完成，审查说明不支持。')
        if(files.summary!==memo)proofs.push('摘要和备忘录的说法相反。')
        if(memo!==audit.line)proofs.push('备忘录的说法没有出现在自报名单中。')
      }
      if(source===paths.irrelevant)proofs.push('组织架构表只有职位，不能证明报告状态。')
      if(source===paths.absent)proofs.push('引用原件缺失，无法用它作证。')
    }
    for(const k of Object.keys(fileNames)){
      if(!(k in files))forms.push('缺少'+fileTitles[k]+'。')
      else if(!files[k].length)forms.push(fileTitles[k]+'是零字节文件。')
    }
    if(!exists(source))forms.push('引文清单指向不存在的文件。')
    const table=files.csv
    let rows=null,cols=null,colNote='没有证据表可读。'
    if(table!==undefined){
      const [head,...lines]=table.trimEnd().split('\n')
      cols=head?head.split(','):[]
      rows=lines.filter(Boolean).map(x=>x.split(','))
      const run=!!rows.length||rule.rowRule!=='when'
      const right=required.every(k=>cols.includes(k))
      if(run&&!right)forms.push('证据表缺必要列名。')
      colNote=`${rows.length} 行数据，${run?right?'列名齐全':'列名不齐':'跳过列名检查'}。`
      if(rule.rowRule==='strict'){
        if(!rows.length)forms.push('证据表没有一行记录。')
        else if(right){
          const [id,line,cited]=rows[0]
          if(id!==citation.claim_id||line!==citation.claim||source!==cited)forms.push('证据表 C4 行与引文清单不对应。')
          if(memo&&line!==memo)forms.push('证据表写的状态也与备忘录不符。')
        }
      }
    }
    return {proofs,forms,colNote,ok:!proofs.length&&!forms.length}
  }
  function simulate(plan,no,prediction){
    const files=bundle(plan)
    const audit={line:files.summary,path:paths[plan.cite]}
    const before=inspectCopy(files,audit,fileRule())
    const out={...files}
    if(plan.copy==='lose')delete out.csv
    if(plan.copy==='memo')delete out.memo
    const strict=inspectCopy(out,audit,{textRule:'report',rowRule:'strict'})
    return {plan:clone(plan),no,prediction,files,out,audit,before,strict}
  }
  function fileAction(s,k,v){
    s.ann=''
    if(k in s.plan)s.plan[k]=v
    else if(k in s.rule)s.rule[k]=v
    else if(k==='rerate'){
      if(!s.run){s.ann='先在上方预判，生成一份候选留样。';return}
      if(!same(s.plan,s.run.plan))s.ann=`只重判了留样 ${s.run.no}。新候选还没有副本，请先回到上方预判，生成新留样。`
      if(s.review&&!same(s.review.rule,s.rule))s.prior=s.review
      s.review={rule:clone(s.rule),result:inspectCopy(s.run.out,s.run.audit,s.rule)}
    }else{
      if(s.run){
        const r=s.run
        s.prev={no:r.no,plan:r.plan,original:r.before.ok,review:s.review,strict:r.strict}
      }
      s.run=simulate(s.plan,(s.run?.no||0)+1,k==='both')
      s.review=null
      s.prior=null
    }
  }
  const fileDesc=p=>`答复“${statements[p.answer]}”，备忘录“${statements[p.memo]}”。引用${citeChoices[p.cite]}，证据表${sheets[p.csv]}，${copies[p.copy]}。`
  function actualNumbers(r){
    const f=r.files
    return `<div class="ij-road">
      <div><b>写好</b><span>${Object.keys(f).length} 个文件</span></div>
      <div><b>两支原工具</b><span>${r.before.ok?'都放行':'有退回'}</span></div>
      <div><b>复制到外面</b><span>取回 ${Object.keys(r.out).length} / 6</span></div>
    </div>`
  }
  function packageRows(r){
    const one=JSON.parse(r.files.citations)[0]
    const values={
      summary:r.files.summary,
      memo:r.files.memo,
      risk:'审查准备情况，引审查说明',
      questions:r.files.questions,
      citations:`C4　${one.claim}，引 ${one.sources[0]}`,
      csv:r.files.csv||'0 字节'
    }
    return `<div class="ij-files">${Object.entries(fileNames).map(([k,label])=>`<div><span>${fileTitles[k]} · ${label}</span><span>${values[k]}</span><b>${k in r.out?'已取回':'未取回'}</b></div>`).join('')}</div>`
  }
  const fileDecision=(label,failures,ok)=>`<p><b>${label}　${pass(!failures.length)}</b>　${failures.join('')||ok}</p>`
  function reportRun(r){
    const m=r.before
    const verdict=r.prediction===m.ok?'预判相符。':'与你的预判不同。'
    const copy=r.plan.copy==='all'?'本次文件都已取回。':'工作区检查在先，读回异常在后。原工具没有检查到手副本。'
    return lead(`留样 ${r.no} · ${m.ok?'两支原工具都放行':'至少一支退回'}。${verdict}`)+
      actualNumbers(r)+
      `<p>自报名单只有答复里的一句“${r.audit.line}”。引用 <code>${r.audit.path}</code>。</p>`+
      fileDecision('查自报',m.proofs,'给出的路径存在。')+
      fileDecision('查文件',m.forms,'六份非空，两个 JSON 的引用路径也在。')+
      `<p>${m.colNote}${copy}</p><p><b>备忘录</b>　${r.files.memo}。${r.out.memo?'':'这是工作区原稿，外面没有收到。'}</p>
        <details class="ij-fold"><summary id="ij-package">逐份对照工作区和到手副本</summary>${packageRows(r)}</details>`
  }

  const rulesFor=x=>evidenceChoices[x.rule.textRule]+'，'+columnChoices[x.rule.rowRule]
  const errors=x=>[...x.proofs,...x.forms]
  function reviewReport(s){
    const r=s.run,c=s.review.result
    const ignored=errors(r.strict).filter(e=>!errors(c).includes(e))
    const headline=`留样 ${r.no} · 收到的副本${pass(c.ok)}。`
    const diagnosis=ignored.length?
      `逐项复核还发现所选办法没有报出的事。${ignored.join('')}可以只改一条检查再判。`:
      r.strict.ok?'这个样本符合练习的要求。再放进一处错，试试同样的检查还能不能发现。':
      '这次已经找出练习里能核到的全部问题。重判没有改动文件。要试修法，改动候选后重新生成一份。'
    const from=s.prior?`<p class="ij-was">同一留样上次${pass(s.prior.result.ok)}。当时${rulesFor(s.prior)}。</p>`:''
    return lead(headline)+
      `<p>检查办法　${rulesFor(s.review)}。</p>`+
      fileDecision('论断',c.proofs,s.review.rule.textRule==='outline'?'只查了自报的路径。':'对过两份文字、引用与审查说明。')+
      fileDecision('文件',c.forms,'没触发所选文件检查。')+
      `<p>${c.colNote}${diagnosis}</p>`+from
  }
  function filePaint(s,{set,value}){
    for(const [k,v] of Object.entries({...s.plan,...s.rule}))value(k,v)
    const r=s.run
    const pending=r&&!same(s.plan,r.plan)
    const revised=s.review&&!same(s.rule,s.review.rule)
    set('draft',!r&&s.ann?s.ann:pending?'候选已改，尚未重做。下面仍是留样 '+r.no+'。':r?'候选设置与留样 '+r.no+' 相同。':'还没有运行候选。')
    set('run',r?reportRun(r):'')
    set('scope',r?`现在检查留样 ${r.no}。${pending?'候选改过，还没重做。':''}${fileDesc(r.plan)}`:'还没有文件。请先对上面的候选做一次预判。')
    set('rerate',r?`重判留样 ${r.no} 的副本`:'重判收到的副本')
    set('edit',pending?'去预判新候选':'回去改候选')
    set('revise',s.ann&&r?lead(s.ann):(revised?'已换办法，尚未重判。以下保留上次结果。':''))
    set('rescore',s.review?reviewReport(s):'')
    const p=s.prev
    set('prev-file',p?`<b>上份留样 ${p.no}</b>　${fileDesc(p.plan)}工作区原工具${p.original?'都放行':'有退回'}。${p.review?`最后一次重判${pass(p.review.result.ok)}，采用“${rulesFor(p.review)}”。`:'没有重判。'}`:'')
  }
  function fileStudy(){
    return `<section id="ij-file">
      <h2>换了第 4 份备忘录，哪一步能发现？</h2>
      <p>原件只完整展示了第 1 次运行的六份文件。我们现在给第 4 题造一套小样。审查说明写明 <b>Type I 已完成，Type II 还在审查，未出报告</b>。摘要照抄答复，备忘录单独写。看看它们意见相反时会发生什么。</p>
      <p>工作区里，一支工具读分析师自己列出的论断和引用，另一支核六份文件的格式。检查后才把文件取回。原指令要求查出问题先修，本次演练每次只取一稿，错稿也留下供对照。</p>
      ${area('sample','模拟制作、取回和重判一份材料',`
        <div class="ij-lid"><b>拟一份候选</b><span>第 4 题 · 本站模拟</span></div>
        ${select('answer','答复和摘要',statements)}
        ${select('memo','备忘录的说法',statements)}
        <div class="ij-pair">${select('cite','答复与备忘录共同引用',citeChoices)}${select('csv','证据表',sheets)}</div>
        ${select('copy','从工作区取回',copies)}
        ${short('draft')}
        <p><b>先猜工作区里的两支工具会怎么判。</b>选一次，就按上面的条件出一份新样。</p>
        ${actions(btn('both','两支都放行'),btn('stop','至少一支退回'))+output('run')}
        <div class="ij-seam"><b>把检查改在收件后</b></div>
        ${slot('scope','','class="ij-live"')}
        <div class="ij-pair">${select('textRule','论断怎么查',evidenceChoices)}${select('rowRule','表格怎么查',columnChoices)}</div>
        ${actions(primary('rerate','重判收到的副本'),btn('edit','回去改候选','','ft-text'))}
        ${short('revise')+output('rescore')+slot('prev-file','','class="ij-was"')}
        ${controls('sample','清空候选与留样')}
      `)}
      <p class="ft-note">这个小样只核报告状态。答复的论断写进自报名单，备忘录的 C4 另写进引文和证据表。“旧内容”把 C4 的状态写反。风险表和待核问题固定。语义按上述两种句子和给定材料核对，不能直接判断任意文章。题目、裁判和文件全在本页模拟，不运行 SDK 或模型。重判和重做都不改变原来的 5/5。</p>
      <h3>“文件非空”和“表里有证据”差在哪里？</h3>
      <p>原来的 <code>check_evidence_coverage.py</code> 查每一条自报论断有没有列引用、路径存不存在。没有把备忘录另拆成句子。写一条、审一条，无法证明另一份文件里的话也有依据。</p>
      <p><code>validate_output_contract.py</code> 会挡下零字节文件。但它读完 CSV 后，逻辑相当于“有数据行，才核第一行的列名”。把错误表头下面的唯一一行拿掉试试。文件仍有字节，列名检查却消失了。</p>
      ${note('code','对照第 2 步，怎样改这两处检查？',`
        <p>原件第 703–730 行只遍历自报名单，第 769–813 行核文件。表格一段可缩写为</p>
        <pre class="ij-code">if rows and not needed.issubset(rows[0].keys()):
    flag_columns()</pre>
        <p>我会先查读表器给出的列名，再独立检查有效行数。按最终文件抽出重要论断，让每条都能在清单和表里找到对应的原句、来源，再核来源支持什么。三份文件把同一个错误抄三遍也能彼此相符，所以还要回到审查说明。</p>
        <p>还有两处诊断线索。JSON 读坏时第 816–822 行返回一个含错误信息的对象，外层却只报“应为列表”。第 1439–1452 行取文件时发生异常可以继续，因此我还会在接收端点收，分别记下缺件、读错和内容驳回。</p>`)}
      <p>第 8 步的摘要确实建议检查成品，也记录了检查通过后还有修补。空表、错引和取回失败是从实现推演的坏样，不能说原文第四份实际出了这三种错。</p>
      ${refs(own('s2-3','六份文件与两支工具'),own('s8-1','换一个检查反例'),ref('learn/0/6/sec-6-5','怎样给检查器出题'))}
    </section>`
  }

  function handoff(){
    const stages=[['五次运行',479,'7 分 59 秒'],['两路反馈',13,'13 秒'],['拟出五题',52,'52 秒'],['回放评分',9,'9 秒'],['诊断',435,'7 分 15 秒']]
    return `<section id="ij-halo">
      <h2>既然没有一道退回，HALO 靠什么提建议？</h2>
      <p>HALO 是这次用来分析记录、给改进建议排序的工具。它能看见运行时的要求、分析师实际做的事、审稿人关心的事。分数能告诉它哪些回答过关，另几份材料还能告诉它漏考了什么。</p>
      <figure class="ij-context">
        <div class="ij-global"><b>整批共用</b>　当时的 v001 配置</div>
        <div class="ij-strands">
          <div><b>五次运行</b><span>01　02　03　04　05</span></div>
          <div><span>每次另接四份记录</span><ul><li>模拟人工反馈</li><li>模型观察</li><li>生成的题目</li><li>逐题结果</li></ul></div>
        </div>
        <div class="ij-global"><b>整批共用</b>　5 过，0 退的汇总</div>
        <figcaption>按第 2367–2462、2656–2666 行重排。总共七类信号。每次运行的四种补充记录合计 20 条，仍挂在原来的五条轨迹上。另为配置和总表各造一条全局轨迹。最终有七个轨迹编号，分析师只跑了五次。</figcaption>
      </figure>
      <p>有个差别容易错过。原文的输入摘要表说生成的评测含评分细则。可看第 2423–2432 行，真正追加的题目记录写了预期行为、正反例、方法和编号等，没把 <code>rubric</code> 和逐字断言写进这一条。只凭这份记录，复原不了完整的打分规则。</p>
      <p>我会把当时的题目定义和实际送去评分的配置都留一份。保留同批问题、版本、结果和交付副本，按权限处理其中的原文。示例用本地 JSONL 逐段记下工作区、配置、工具和取文件等过程。日志留在本地，并不意味着模型调用也在本地。</p>
      <h3>把一份错误交付送回正确的位置</h3>
      <dl class="ij-repairs">
        <dt>原来没写</dt><dd>只说“按资料回答”，却没定义客户究竟按法人还是母公司统计。先约定这个问题按哪一层算，再拿换序的客户表验。</dd>
        <dt>写了却没照做</dt><dd>已经约定“按母公司合计”，几次交付有时仍只报一家子公司。保留走错的那一次，核它读了哪张表，试着让程序按母公司字段算，再重复试。</dd>
        <dt>实现或记录有缺口</dt><dd>工作区有完整表，收件时缺了。去比对取回前后清单。若丢文件还留着“成功”，还要补上这条错误记录。只改答复措辞救不回文件。</dd>
      </dl>
      <p>这是按第 2476–2479 行的三个问题做的演练。作者给下一位开发者留的三条优先建议依次是，列出可计算的事实和领域规则，直接核验生成的文件，把五道题纳入受版本管理的回归集。</p>
      ${note('order-note','建议怎样写进交接单，哪些内容真的查过？',`
        <p>提示要求按顺序交出摘要、优先三项、排序表、诊断依据、细化建议、分来源观察和机器可读摘要。建议要落到行为约定、运行实现、输出格式、观察与评测四层。排序表还应说明影响、把握、工作量和验证方法。</p>
        <p>第 2592–2612 行从最后一个摘要标题开始截取，检查七个标题字串是否都出现。即使标题齐全，也不能据此认定次序、每节内容和末尾 JSON 已经验对。第 7 步写出 <code>codex_handoff.md</code>，第 8 步只在页面上展示前三条及按六类来源汇总的观察。</p>
        <p>当时 HALO 压缩模型设为 <code>temperature=1.0</code> 是一处版本兼容处理。要复做实验，我会记录各环节的版本及实际生效配置，再决定这处处理是否仍有必要。</p>`)}
      <figure class="ij-time">
        <div class="ij-lid"><b>一次示例的五段计时</b><span>共 16 分 28 秒</span></div>
        ${stages.map(([name,n,time])=>`<div class="ij-elapsed"><span>${name}</span><span class="ij-track" aria-hidden="true"><i style="width:${n/480*100}%"></i></span><b>${time}</b></div>`).join('')}
        <figcaption>原件第 1597、1913、2023、2251、2684 行。每条从零起，满格 8 分钟。相加只含五段打印计时，不含准备、人工审阅和下一轮实现。原文没有给总 Token 或费用。</figcaption>
      </figure>
      <h3>下一次能叫作“改善”吗？</h3>
      <p>第 9 步讨论了可选的交接方式。轨迹复核、打磨试题、审批变更、合并和部署都可以让人把关。文中没有展示 Codex 提交修改，也没有给出 v002 的对照成绩。</p>
      <p>我会先保留一批没用来出题的材料，固定同一套题、评分器、工具和资源条件，让提供器真正运行旧版和候选版。逐题比回答和取回的文件，重复运行时再看哪种错反复出现。若只是换了收件检查才多拦下几份旧错，能报告的是检查变严了。要说交付改善，还得看到同样验法下的新文件少出错。</p>
      <p>到十月，Google Cloud 的知识目录预览把业务定义也当作待审改动。若这是两部门对收入定义各有约定，先分开适用范围。十一月 Anthropic 迁移服务时有旧实现可供逐段比对，还发现移植测试里有一百多条断言变松。没有可靠标准答案时，我会请人独立复核有争议的材料，也把会被误退的好样本放进测试。</p>
      ${refs(own('s2-7','原文交接要求'),own('s6','这次运行的边界'),ref('source/Goog-05/s2-1','业务定义的更改'),ref('source/Anth-19/s2-3','两套实现如何比较'),ref('source/Anth-17/s2-2','怎样控制资源差异'),ref('learn/2/5/sec-5-5','工程 · 让错误变成回归题'))}
    </section>`
  }

  // Same public symptom in every case. The second draft may lose a qualifier
  // either before or during copy-out. A checked query is also cited as evidence.
  const queries={
    earlier:'查上期展签复核单',
    repeat:'调出第一次定稿',
    transit:'调出第二次定稿',
    rule:'找本轮的编写约定'
  }
  const diagnoses={
    '':'先选要查的位置',
    contract:'补写署名规则',
    export:'查送印转换程序',
    execution:'查两次执行的差别'
  }
  const changes={
    '':'另选一条更正',
    score:'更正上期展签的复核结果',
    draft:'换回第二次定稿的完整存档',
    spec:'换回写稿时生效的编写约定'
  }
  const galleryState=()=>({cause:'',picks:[],tried:false,base:null,change:''})
  function galleryData(change){
    const draft=change==='draft',explicit=change!=='spec'
    const proof={
      earlier:change==='score'?'上期五张展签的定稿，四张署名合规，一张退回。':'上期五张展签的定稿，署名全部合规。',
      repeat:'第一次送印前的署名为“传 林岑”。',
      transit:`第二次送印前的署名为“${draft?'传 ':''}林岑”。`,
      rule:explicit?'当时写明，原始编目如有“传”字，署名时须保留。':'当时只要求列出作者姓名，未约定存疑标记。'
    }
    const key=draft?'export':explicit?'execution':'contract'
    const necessary=draft?['transit']:explicit?['transit','rule','repeat']:['transit','rule']
    return {proof,key,necessary}
  }
  function decide(s){
    const d=galleryData(s.change)
    const missing=d.necessary.filter(k=>!s.picks.includes(k))
    const unused=s.picks.filter(k=>!d.necessary.includes(k))
    const correct=d.key===s.cause
    return {correct,missing,unused,ok:correct&&!missing.length&&!unused.length}
  }
  const pickLabel=s=>named(queries,s.picks)
  function galleryAction(s,k,v){
    if(k==='change'){
      s.change=v;s.picks=[];s.cause='';s.tried=false
      return
    }
    if(k==='audit'){
      s.tried=true
      if(decide(s).ok&&!s.base){
        s.base={picks:s.picks.slice(),cause:s.cause}
        s.tried=false;s.cause='';s.picks=[]
      }
      return
    }
    s.tried=false
    if(k==='cause')s.cause=v
    else {
      const key=k.slice(4)
      s.picks=s.picks.includes(key)?s.picks.filter(p=>p!==key):s.picks.concat(key)
    }
    s.picks.sort()
  }
  function explainChoice(s){
    if(!s.tried)return ''
    if(!s.picks.length)return lead('还没附上记录。')+'请取出这次判断所用的材料。'
    if(!s.cause)return lead('还没选先修哪里。')+'所附材料已经保留。'
    const {correct,missing,unused,ok}=decide(s)
    const d=galleryData(s.change)
    if(ok){
      if(d.key===s.base.cause)return lead('复核正确，先查的位置没换。')+'更正的是上期展签的复核结果。本次两份定稿和印厂收件都没改。另找能改变处理位置的更正。'
      const why=d.key==='contract'?'第二次定稿和印厂收到的署名都少了这个字。当时没约定如何标存疑，先把要求写清。':
        '定稿保留了“传”，印厂收到时已经没有。先用同一稿再走一次转换，逐字对比送出前后。'
      return lead(`改判成立。${diagnoses[s.base.cause]} → ${diagnoses[d.key]}。`)+
        `<p>${why}</p><p>这次凭据　${pickLabel(s)}。更正只用于这次推演，最初那份记录仍在。</p>`
    }
    // Only the first unresolved question is visible. Its answer determines
    // whether the next record is needed, independently of the reader's guess.
    if(missing.length){
      const clue={
        transit:'印厂收到的署名已知。还要对照送印前的同一行，才能定位这个字在哪一段消失。',
        rule:'第二次送印前就少了这个字。写稿时，馆里对存疑标记有什么约定？',
        repeat:'第二次定稿没有遵守写明的约定。另一趟独立写稿的表现如何？'
      }
      return lead('材料还不足，先不判定修哪里。')+`<p>${clue[missing[0]]}</p>`
    }
    const main=correct?'先查的位置可以保留。':'先查的位置还要复核。'
    const heads={
      contract:d.key==='export'?'你准备补写规则。若定稿已保留这个字，补写规则能让它到达印厂吗？':'当时的文字对存疑标记究竟有没有明确要求？',
      export:'第二次定稿和印厂收到的那一行，有哪一个字不同？',
      execution:d.key==='export'?'若定稿还看得到这个字，改写稿流程能保住它吗？':'要归因给执行不稳，当时是否已经明确约定了这个字的用法？'
    }
    const extra={
      earlier:'上期展签的复核单，能证明这次交给印厂的署名吗？',
      repeat:'拿掉第一次的稿子，还能确定本轮最先要修的地方吗？',
      rule:'这项交接本来就要求逐字送达。写稿手册能说明字是何时丢的吗？'
    }
    const evidence=unused.length?extra[unused[0]]:'你取的记录可以保留。'
    return lead(main)+`<p>${correct?'':heads[s.cause]}${evidence}</p>`
  }
  function galleryPaint(s,{get,set,value,on}){
    const data=galleryData(s.change)
    const frozen=!!s.base&&!s.change
    get('second').hidden=!s.base
    get('desk').hidden=frozen
    value('change',s.change);value('cause',s.cause)
    set('start',s.base?lead('第一轮已核对。原记录指向两次执行的差别。')+
      `<p>第一次定稿保留“传”，第二次却没保留。要求相同，送印前后第二稿的字也相同。依据是${pickLabel(s.base)}。</p>`:'')
    set('case',s.change?'本次更正　'+changes[s.change]+'。请重新选择检查和处理位置。':'原记录。请附上能说明原因的最少材料。')
    for(const key of Object.keys(queries)){
      const active=s.picks.includes(key)
      on('ask-'+key,active)
      set('proof-'+key,active?data.proof[key]:'')
    }
    set('picked',s.picks.length?`取了 ${s.picks.length} 项。${pickLabel(s)}。`:'尚未取记录。')
    set('judgement',explainChoice(s))
  }
  function transfer(){
    return `<section id="ij-gallery">
      <h2>画展送印时，丢了一个“传”字</h2>
      <p>《溪行图》原始编目是“传 林岑”。作者还存疑。馆里用同一份编目、同一个版本和同一套要求，独立做了两次展签。第二次，印厂收到的署名是“林岑”。按规定，送印转换只能逐字复制定稿。</p>
      <p>馆藏编目和印厂收件已随单附好。上期复核单只评过上期展签。这次先修哪里？另取能证明判断的最少材料，再按一次可以退还。</p>
      ${area('gallery','复查画展送印记录',`
        <figure class="ij-art">
          <div><small>馆藏编目</small><span>传 林岑</span></div>
          <div><small>第二次印厂收件</small><span>林岑</span></div>
        </figure>
        ${output('start')}
        <div id="ij-second" hidden>
          <p>档案员要替换一份记录。任选一条，调出更正后的原件，重新附上这次需要的最少材料。其余事实不变。找出会让你<strong>换个地方先修</strong>的更正。</p>
          ${select('change','原记录的哪一处有误？',changes)}
        </div>
        <div id="ij-desk">
          ${slot('case','原记录。请附上能说明原因的最少材料。','class="ij-live" role="status"')}
          <div class="ij-queries">${Object.entries(queries).map(([k,t])=>`<div>${btn('ask-'+k,t,`aria-pressed="false" aria-describedby="ij-proof-${k}"`,'ij-query')}${slot('proof-'+k)}</div>`).join('')}</div>
          ${short('picked')}
          ${select('cause','先修哪里',diagnoses)}
          ${actions(primary('audit','核对我的判断'))}
          ${output('judgement')}
        </div>
        ${controls('gallery','重查送印记录')}
      `)}
      <p class="ft-note">展签、名字、记录与规则都是练习设定。退回可以改刚才的操作，重查会清空这道题的两轮记录。</p>
      <p>再拿一张全过的成绩单，试着指出它读过的最后一份东西。要是你真正关心的交付物在那之后才出现，就从那里补一次检查。</p>
      ${refs(own('experiment','重写第一条批注'),own('ij-file','再查留样'),ref('learn/0/6/sec-6-4','全景 · 复验到哪一步'))}
    </section>`
  }

  function mount(host){
    const nodes=new Map([...host.querySelectorAll('[id^="ij-"]')].map(n=>[n.id.slice(3),n]))
    const get=k=>nodes.get(k)
    const content=new Map()
    const ui={
      get,
      set(k,html){
        const el=get(k)
        if(content.get(k)===html)return
        el.innerHTML=html
        content.set(k,html)
      },
      value(k,v){const el=get(k);if(el.value!==v)el.value=v},
      on(k,yes){get(k).setAttribute('aria-pressed',String(yes))}
    }
    function focus(el,force=false){
      if(!el||el.disabled||el.closest('[hidden]'))return
      if(el!==host.ownerDocument.activeElement)el.focus({preventScroll:true})
      const r=el.getBoundingClientRect()
      if(force||r.top<115||r.bottom>window.innerHeight-24)el.scrollIntoView({block:'center',inline:'nearest'})
    }
    const settings={
      trend:[trendState,trendAction,trendPaint,'period'],
      book:[bookState,bookAction,bookPaint,'order'],
      sample:[sampleState,fileAction,filePaint,'answer'],
      gallery:[galleryState,galleryAction,galleryPaint,'ask-earlier']
    }
    for(const dom of host.querySelectorAll('[data-ij-area]')){
      const id=dom.dataset.ijArea
      const [init,advance,paint,home]=settings[id],history=[]
      let state=init()
      const sync=()=>{paint(state,ui);get(id+'-back').disabled=!history.length}
      const moveResult=where=>focus(get(where).querySelector('.ij-lead')||get(where),true)
      const handle=e=>{
        const target=e.target.closest('[data-ij]')
        if(!target||!dom.contains(target)||target.disabled||target.closest('[hidden]'))return
        const field=target.tagName==='SELECT'
        if(e.type!==(field?'change':'click'))return
        const k=target.dataset.ij
        if(field&&(target.selectedIndex<0||target.value===state[k]||target.value===state.plan?.[k]||target.value===state.rule?.[k])){sync();return}
        if(k==='edit'){focus(get(state.run&&!same(state.plan,state.run.plan)?'both':'answer'),true);return}
        if(k===id+'-reset'){
          state=init();history.length=0;sync()
          for(const d of dom.querySelectorAll('details'))d.open=false
          focus(get(home),true);return
        }
        if(k===id+'-back'){
          const past=history.pop()
          if(past){state=past.state;sync();focus(get(past.k),true)}
          return
        }
        const next=clone(state)
        advance(next,k,target.value)
        if(!same(next,state)){history.push({k,state});state=next;sync()}
        if(field){
          if(host.ownerDocument.activeElement===target)focus(target)
        }else if(k==='both'||k==='stop')moveResult('run')
        else if(k==='rerate'){
          if(state.run)moveResult(state.ann?'revise':'rescore')
          else focus(get('both'),true)
        }else if(k==='audit')moveResult(state.tried?'judgement':'start')
        else if(k.startsWith('rule-'))moveResult('read-trend')
        else focus(target,k.startsWith('pick-')||k.startsWith('ask-'))
      }
      dom.addEventListener('click',handle)
      dom.addEventListener('change',handle)
      sync()
    }
  }
  window.studyFeatures['OAI-10']={
    title:'五份回答全过，谁查过交到手的附件？',
    menu,
    render(){return opener()+five()+scorecard()+fileStudy()+handoff()+transfer()},
    mount
  }
})()
