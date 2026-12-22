;(()=>{
  'use strict'
  const menu=[
    ['experiment','先查哪笔账'],
    ['kc-review','谁能改口径'],
    ['kc-consumers','下游用的哪一版'],
    ['kc-limits','数字能兑现吗'],
    ['kc-van','书车去了几个村']
  ]
  const out=(key,html='')=>`<div data-kc-out="${key}">${html}</div>`
  const voice=key=>`<p data-kc-out="${key}" class="kc-live" role="status" aria-atomic="true"></p>`
  const btn=(key,text,cls='')=>`<button type="button" data-kc="${key}" class="${cls}">${text}</button>`
  const main=(key,text)=>btn(key,text,'ft-primary')
  const group=(...actions)=>`<div class="ft-actions">${actions.join('')}</div>`
  const tools=key=>group(btn(key+'-undo','撤销一步','ft-text'),btn(key+'-reset',key==='van'?'重做书车题':'重开整本账','ft-reset'))
  const check=(key,label,yes=false)=>`<label class="kc-check"><input type="checkbox" name="kc-${key}"${yes?' checked':''}><span>${label}</span></label>`
  const picker=(key,title,choices,value='')=>`<label class="kc-field"><span>${title}</span>
    <select name="kc-${key}">${Object.entries(choices).map(([k,t])=>`<option value="${k}"${k===value?' selected':''}>${t}</option>`).join('')}</select></label>`
  const more=(key,label,html)=>`<details data-kc-fold="${key}" class="kc-fold"><summary>${label}</summary>${html}</details>`
  const links=(...list)=>`<p class="ft-source kc-links">${list.map(([url,t])=>`<a href="#${url}">${t}</a>`).join('')}</p>`
  const own=(id,t)=>['source/Goog-05/s'+id,t]
  const pair=(a,b)=>`<div class="kc-pair">${a}${b}</div>`
  const clone=x=>JSON.parse(JSON.stringify(x))
  const bar=(a,b)=>`<div class="kc-bar"><b>${a}</b><span>${b}</span></div>`
  const defList=rows=>`<dl class="kc-table">${rows.map(([title,msg])=>`<div><dt>${title}</dt><dd>${msg}</dd></div>`).join('')}</dl>`
  // Fictional test orders. The signed expected answers are independent of
  // the proposed computations and come from a different source.
  const slips={
    a:{id:'A',q:3,gross:100,credits:[8]},
    b:{id:'B',q:4,gross:120,credits:[9,6]},
    c:{id:'C',q:4,gross:60,credits:[]}
  }
  const notices={
    7:{from:4,text:'从 2026 年第四季起，财务扣除合作伙伴抵扣额。第三季已结，不重算。',expected:{empty:60,split:105,prior:100,sales:180}},
    8:{from:5,text:'撤回 H7，推迟到 2027 年第一季再扣。2026 年各季都不扣。',expected:{empty:60,split:120,prior:100,sales:180}}
  }
  const questions={
    empty:'第四季 C · 没有抵扣',
    split:'第四季 B · 同单两笔抵扣',
    prior:'第三季 A · 已结账',
    sales:'第四季 · 销售组的原报表'
  }
  const tests=Object.keys(questions)
  const phrases={3:'从第三季起扣',4:'从第四季起扣',5:'2026 年不扣'}
  const sourceName=p=>p.edited?'签发页 H'+p.h:'讨论稿 D6'
  const patchName=p=>'提议 '+p.no+(p.edited?' · 修订稿':' · 原稿')
  const active=s=>s.versions.at(-1)
  const version=v=>'F'+v.id
  const done=s=>!['open','review'].includes(s.phase)
  const stale=s=>s.proposal.h!==s.h||s.proposal.base!==active(s).id
  const canReview=s=>s.phase==='review'&&!stale(s)
  const canRoute=s=>s.phase==='open'&&!stale(s)
  const selected=s=>tests.filter(k=>s[k])
  const changed=s=>s.h!==7
  const initial=()=>({
    h:7,versions:[{id:1,from:5,ref:'旧目录',via:'最初的 Finance 定义'}],bundle:1,
    proposal:{no:1,base:1,h:7,from:3,edited:false},phase:'open',routed:null,
    empty:true,split:false,prior:false,sales:false,exam:null,
    threshold:85,auto:true,protect:false,verify:false,log:[],
    who:'finance',quarter:'4',route:'fixed',grant:'both',table:true,receipts:[]
  })
  const add=(a,b)=>a+b
  const quarterRows=q=>Object.values(slips).filter(row=>row.q===q)
  const total=(rows,from)=>rows.map(row=>row.gross-(row.q>=from?row.credits.reduce(add,0):0)).reduce(add,0)
  const parts=(rows,from)=>rows.map(row=>`${row.id}　${row.gross}${row.q>=from&&row.credits.length?' − '+row.credits.join(' − '):''}`).join('　＋　')
  const sampleRows=k=>({empty:[slips.c],split:[slips.b],prior:[slips.a],sales:[slips.b,slips.c]})[k]
  function trial(s,from=s.proposal.from){
    const rows=selected(s).map(k=>{
      const batch=sampleRows(k)
      const calc=f=>total(batch,k==='sales'?5:f)
      const actual=calc(from)
      const expected=notices[s.h].expected[k]
      return {k,expected,actual,before:calc(active(s).from),math:parts(batch,k==='sales'?5:from),correct:actual===expected}
    })
    return {h:s.h,live:version(active(s)),from,patch:patchName(s.proposal),rows,miss:rows.filter(r=>!r.correct).map(r=>r.k)}
  }
  function trialNote(t){
    if(!t.rows.length)return '还没选题。'
    const prefix=t.rows.length===1?(t.miss.length?'这道题不符。':'这道题相符。'):
      t.rows.length+' 道题'+(t.miss.length?'里有 '+t.miss.length+' 道不符。':'都相符。')
    if(t.miss.includes('prior'))return prefix+'A 应保留原账，提议却追扣了 8。'
    if(t.miss.includes('split'))return prefix+'再查 B 的两笔抵扣在本季算不算。'
    if(t.rows.every(r=>r.k==='empty'||r.k==='sales'))return prefix+'这组题里，一条财务抵扣也没考到。'
    if(!t.rows.some(r=>r.k==='prior'))return prefix+'旧季还没查。试一笔已经结清的订单。'
    if(!t.rows.some(r=>r.k==='split'))return prefix+'还有一单拆成了两笔抵扣，尚未复算。'
    return prefix+'两季都有样本。其他地区、账期和异常订单仍未验证。'
  }
  function notice(s){
    return `<div class="kc-paper">${bar('财务签发页 H'+s.h,'由管家单独取得')}<p>${notices[s.h].text}</p>
      <small>销售另按 S1 汇报订单额，不扣这笔款。</small></div>`
  }
  function proposal(s){
    const p=s.proposal
    const status=done(s)?({published:'已写入财务集',rejected:'已退回',rolled:'已撤回'})[s.phase]:stale(s)?'旧稿已停用':s.phase==='review'?'变更请求待审':'还没分流'
    return `<div class="kc-paper kc-proposal">${bar(patchName(p),status)}
      <p><b>${sourceName(p)}</b>　${phrases[p.from]}。${p.edited?'由管家校正，原分数不转给这份稿。':'扫描得分 91%。'}</p>
      <small>最初依据为财务集 F${p.base}。${p.no===1?'首轮扫描只接入了讨论稿。':'再扫描时看到了签发页和讨论稿的冲突。'}</small></div>`
  }
  function orderBook(){
    return `<figure class="kc-orders">${bar('EMEA　订单存根','2026 年 · 万欧元')}
      <ol>${Object.values(slips).map(r=>`<li><span class="kc-tab">${r.id}</span>
        <div><small>第${r.q===3?'三':'四'}季</small><strong>${r.gross}</strong></div>
        <div class="kc-stubs">${r.credits.length?r.credits.map((amount,i)=>`<span><small>抵扣 ${r.id}${i+1}</small><b>${amount}</b></span>`).join(''):'<em>无抵扣单</em>'}</div></li>`).join('')}</ol>
      <figcaption>同一个字母对应同一张订单。B 有两张抵扣单，票面额只记一次。</figcaption>
    </figure>`
  }
  function exerciseResult(s){
    const t=s.exam
    if(!t)return ''
    return `<div class="kc-results">${bar(t.patch+' · '+phrases[t.from],'财务核 H'+t.h+'，销售核 S1')}
      ${t.rows.map(({k,expected,actual,before,math,correct})=>`<div data-kc-case="${k}">
        <b>${questions[k]}</b>
        <div class="kc-arithmetic">${math}　＝ <strong>${actual}</strong></div>
        <small>${k==='sales'?'销售 S1':t.live} 原报 ${before}　·　核定 ${expected}　·　<strong>${k==='sales'?'销售口径':'提议'}${correct?'相符':'差 '+Math.abs(actual-expected)}</strong></small></div>`).join('')}</div>`
  }
  function first(s){
    return `<section id="experiment">
      <h2>得分 91% 的提议，拿哪笔账来验？</h2>
      <p class="ft-intro">“上季度 EMEA 的净营收是多少？”财务助手答 180 万欧元。对方又问，“合作伙伴抵扣的那两笔，你减掉了吗？”</p>
      <p>财务集 F1 只加总订单额。知识目录从一份讨论稿里找到一句话，建议从第三季开始扣。先拿没有抵扣的 C 试一遍。还想加查哪一笔？</p>
      <div class="kc-lab">
        ${orderBook()}
        <fieldset><legend>选几笔，和财务另存的答案核对</legend>
          <div class="kc-checks">${tests.map(k=>check(k,questions[k],s[k])).join('')}</div>
        </fieldset>
        ${group(main('run','拿所选问题试算'),btn('show-plan','去核对这份提议','ft-text'))}
        ${voice('run-message')}
        ${out('results')}
        ${out('basis',pair(proposal(s),notice(s)))}
        ${out('run-stage')}
        ${tools('book')}
      </div>
      <p class="ft-note">推演设在 2027 年 1 月。EMEA 指欧洲、中东及非洲。公司、订单、规则、分数和回件都为虚构。上面是改稿前的第一段对话，后续改口不重写它。前三节共用一套账，撤销可倒回一步，重开会清除整套推演。所有动作只在本页内存中发生。</p>
      <h3>有人追问，谁有权给出新定义？</h3>
      <p>2026 年 10 月 23 日，Google Cloud 用上季度 EMEA 的净营收举例。财务手册放在 Google Docs，数据模型在 GitHub，另有一页 Confluence 说明。要查清定义、订单存在哪里、表之间怎么关联，得把几处资料放在一起。抵扣的处理一变，原来写进各个助手的公式就可能过期。作者没给出具体算法。</p>
      <p>回头看刚才那句追问。它提醒管家去查抵扣，却没有告诉他哪一季生效。在这个例子里，目录扫描只拿到了 D6，核账人另有签发页。两个人读到不同的东西，一张零抵扣的订单却能让他们算出同一个数。</p>
      ${more('signals','如果能看见交互记录，要找哪些线索？',`<p>原文第 54–56 行说，可配置任务分析 Gemini 助手、BigQuery 中的 Conversational Analytics 或自建助手的交互记录，同时遮去可识别个人的信息。它会寻找列名含混、指标缺依据、定义缺失和用户反复改问等线索。</p>
        <p>还要接入能解答问题的资料。公告列了自家及第三方的结构化数据，以及 Cloud Storage、Google Workspace、GitHub、Confluence 和 SharePoint 的内容。任务按需或按计划运行，把文档里的含义连到表及字段，检查来源变化，退役过时定义，标出冲突供人复核。</p>
        <p>Google 在第 60 行声明不会用客户数据训练其模型。文中没交代公司内部未公开的折扣条款会怎样处理。接入前我会单独查可见范围、脱敏结果和保留期限。</p>`)}
      ${links(own('1','原题 · EMEA 净营收'),own('2-1','线索、来源与发布'),['learn/1/7/sec-7-3','产品 §7.3 · 谁能改口径'])}
    </section>`
  }
  const samples=[
    ['column','补订单额列说明','订单表字典 C2',88],
    ['typo','修正任务指令里的地区拼写','报表约定 T7',97],
    ['formula','财务净营收从第三季起扣','讨论稿 D6',91],
    ['join','改成直接连抵扣明细再求和','单笔示例 J1',96],
    ['remove','删除旧版示范查询','停用清单 R5',99],
    ['enum','补状态枚举的含义','工单说明 E1',74]
  ]
  // Only the definition on line 3 is committed. The other five lines are
  // comparators under the same controls. The join has a separate witness.
  function batch(s){
    const t=trial(s,3)
    const rows=samples.map(([key,label,source,score])=>{
      const reasons=[]
      const core=key==='formula'||key==='join'
      if(key==='remove')reasons.push('删除须人审')
      if(!s.auto)reasons.push('自动发布已关')
      if(score<s.threshold)reasons.push('分数不足')
      if(core&&s.protect)reasons.push('影响计算')
      if(core&&s.verify){
        if(!t.rows.length)reasons.push('没有选题')
        else if(key==='formula'&&t.miss.length)reasons.push('复算不符')
        else if(key==='join'&&s.split)reasons.push('B 金额重复')
      }
      return {key,label,source,score,reasons}
    })
    return {rows,t,policy:`${s.auto?'开启':'关闭'}自动发布，门槛 ${s.threshold}%，${s.protect?'另审公式和关联':'不另审公式和关联'}，${s.verify?'核对选题':'不以选题拦截'}。`}
  }
  function lineSheet(snapshot){
    const {rows,t,policy}=snapshot
    return `<div class="kc-queue">${bar('六份提议 · 只提交第 3 条','符合自动条件 '+rows.filter(r=>!r.reasons.length).length+' / 6')}
      <ol>${rows.map(({key,label,source,score,reasons},i)=>`<li data-kc-id="${key}">
        <span>${i+1}</span><div><b>${label}</b><small>${source}　·　${score}%</small></div>
        <div><strong>${reasons.length?'送审':'可自动采用'}</strong><small>${reasons.join('、')}</small></div></li>`).join('')}</ol>
      <small>${policy}所选问题 · ${t.rows.map(r=>questions[r.k]).join('，')||'无'}。</small></div>`
  }
  function record(s){
    return `<ol class="kc-history"><li><b>开始 · F1</b>　财务和销售各保留一份定义，均先报订单额。另一处目录已拿到 F1 副本。</li>
      ${s.log.map((item,i)=>`<li><b>${i+1}　${item.name}</b><p>${item.text}</p></li>`).join('')}</ol>`
  }
  function current(s){
    const live=active(s)
    return `${bar('财务集 '+version(live)+'　'+phrases[live.from],'销售集 S1 未改')}<p>${live.via}。出处为${live.ref}。</p>`
  }
  function reviewHint(s){
    if(!done(s)&&stale(s))return (s.h!==s.proposal.h?'签发页已变。':'财务集版本已变。')+'旧提议和旧试算不能沿用，请重新扫描。'
    if(done(s)&&s.h!==s.proposal.h)return 'H8 已撤回旧通知。已发布的定义未随之改写，重新扫描再核对生效日。'
    if(s.phase==='open')return '本轮仍用 D6 讨论稿。分流预演还没改目录。'
    if(s.phase==='rejected')return '已退回。目录仍按原有定义接单，想依据签发页再提议，可以重新扫描。'
    if(s.phase==='published')return '这次提议已经入库。用另一位助手问一次，检查它从哪一份目录取数。'
    if(s.phase==='rolled')return '已另记一次撤回。查询过的报表和其他目录的副本仍需另查。'
    if(!s.proposal.edited)return '管家手里有签发页。可以按它改稿，也可以驳回。原分数只属于 D6。'
    return '本例要求管家在改稿后复算 A 与 B，再批准发布。'+(s.exam?trialNote(s.exam):'这份修订还未复算。')
  }
  function branchDetails(s){
    const row=s.routed?.rows.find(r=>r.key==='formula')
    if(!row)return ''
    return `首次分流　${row.reasons.length?'第 3 条因'+row.reasons.join('、')+'转为变更请求。':'第 3 条满足当时的自动条件。'}`
  }
  function policyDesk(s){
    return `<section id="kc-review">
      <h2>把门槛提到 95%，能拦住哪一处错误？</h2>
      <p>先试着只改门槛，留意第 3 条和第 4 条。接着把公式和表间关联一起交给负责人，或者让第一节选出的题决定是否拦下这两项。其余四项不改变本例的算式。</p>
      <div class="kc-lab">
        ${out('state',current(s))}
        <div data-kc-open>
          <label class="kc-range"><span>自动采用门槛 <b data-kc-level>85%</b></span>
            <input name="kc-threshold" type="range" min="50" max="99" step="1" value="85"></label>
          ${check('auto','允许自动发布',true)}
          ${check('protect','公式和关联即使高分也送审')}
          ${check('verify','提交时重跑已选问题，没有选题或算错就送审')}
          ${out('routes',lineSheet(batch(s)))}
          ${more('join','为什么单笔示例验不出第 4 条的错误？',`<p>订单 B 是 120，有两条抵扣记录 9 和 6。直接把订单连到每条明细，会产生两行各 120。按 H7 再求和，得到 120 ＋ 120 − 9 − 6 ＝ 225。先把抵扣按订单汇总，再连一次，得到 120 − 15 ＝ 105。只有一条抵扣的 A 验不出这个差别。</p>
            <p>第 4 条的复算单独使用签发页的口径，假设没有抵扣的订单也会保留。只有勾选 B 才检查同一张订单是否重复。它不和第 3 条一起写入目录。</p>`)}
          ${group(main('submit','按预演提交第 3 条'),btn('back-tests','换几道试算题','ft-text'))}
        </div>
        <div data-kc-frozen hidden>
          ${out('decision')}
          ${more('frozen','查看首次分流时的六条记录',out('snapshot'))}
        </div>
        ${voice('route-message')}
        ${out('review-note',reviewHint(s))}
        <div data-kc-review hidden>
          ${out('diff')}
          ${group(btn('edit','按最新签发页改稿'),btn('retest','回到订单做复算'),main('approve','管家批准发布'),btn('reject','驳回这次提议','ft-text'))}
        </div>
        ${voice('review-message')}
        ${group(btn('scan','接入签发页重新扫描'),btn('revert','撤回到最初的 F1 定义'),main('show-consumer','查下游回件'))}
        ${voice('version-message')}
        ${more('history','逐次核对来源、改稿与版本',out('log',record(s)))}
        ${tools('policy')}
      </div>
      <p class="ft-note">只有第 3 条会改到下游。其他五条只用来比较。门槛取等号，自动发布关闭后统一送审，公式和关联是否额外送审、怎样用试算结果、怎样处理冲突，都是本例规则。把已接入的讨论稿和独立的签发页一起扫描时，两者不一致会转交管家。撤回创建一条新记录。</p>
      <h3>“发给人审”来自哪里？</h3>
      <p>公告第 60 行写明，自动发布可以随时开关，85% 是一个例子。低于门槛，或属于删除等敏感变更，要开变更请求（Change Request）。管家可以批准、编辑或拒绝。文中也说可以自备评估集做端到端测试，每次变更留有来源，能够撤回。</p>
      <p>文中没有列出所有敏感操作，没有说明改写公式会怎样分类，也没给分数校准方法。把草案照抄得很准，仍可能抄错生效的季度。我会让能改变报表的提议接受负责人复核。即使题都对了，还要确认是谁签发、何时生效、过去的报表是否重算。</p>
      ${more('studio','在 Knowledge Studio 里追到哪一步？',`<p>据第 74–83 行，管家可以沿图查数据库、仓库、语义模型、上下文集和文档。还可以用自然语言追问关系，查看提议、引文、分数与差异，拿实际问题验证并管理版本。</p>
        <p>第 54 行列了五类可提议的内容。业务定义决定怎么计，表列说明让人找对金额，关联关系决定哪些行会重复，示范查询（golden query）保存已核对的问法和算法，任务指令说明助手该怎么用。每条带引文与分数。上方是为比较这些差别绘制的模拟清单。归档只留下截图和视频的题注。</p>`)}
      ${links(own('2-1','自动发布与变更请求'),own('2-3','Studio 的复核入口'),own('3-2','原件题注索引'),['learn/2/3/sec-3-6','工程 §3.6 · 如何撤回'])}
    </section>`
  }
  const audiences={finance:'按财务报表问',sales:'改问销售组的报表',unsaid:'只说净营收，没说受众'}
  const periods={'3':'2026 第三季','4':'2026 第四季'}
  const routes={fixed:'固定使用财务集',sales:'固定使用销售集',search:'按问题搜索',bundle:'另一处目录的财务副本'}
  const grants={both:'两套都能用',finance:'只准用财务集',sales:'只准用销售集',none:'两套都不能用'}
  const domainName={finance:'财务',sales:'销售'}
  const receiptKeys=['who','quarter','route','grant','table']
  // The observer is a steward. Settings describe one new downstream request.
  // No source values are copied to an assistant denied access to the dataset.
  function answer(s){
    const query=Object.fromEntries(receiptKeys.map(k=>[k,s[k]]))
    const fixed=s.route!=='search'
    const domain=fixed?(s.route==='sales'?'sales':'finance'):s.who
    const doc=s.route==='bundle'?s.versions[s.bundle-1]:active(s)
    const receipt={id:s.receipts.length+1,h:s.h,query,domain,paths:[],status:'held'}
    const stop=msg=>({...receipt,msg})
    if(!fixed&&s.grant==='none')return stop('没有可用的上下文集。未读定义，未查订单。')
    if(domain==='unsaid')return stop('先问要交哪一组。即使只准用一个集，也不能据此猜用户的意思。未查订单。')
    if(s.who!=='unsaid'&&domain!==s.who)
      return stop('入口固定在'+domainName[domain]+'，这次问的是'+domainName[s.who]+'。请换入口，未查订单。')
    const allowed=['both',domain].includes(s.grant)
    receipt.paths.push((fixed?'固定入口':allowed?'搜索匹配':'问题指定')+' · '+domainName[domain])
    if(!allowed)return stop('本次无权使用'+domainName[domain]+'集。没有取到定义，也没有查询底表。')
    const finance=domain==='finance',from=finance?doc.from:5
    receipt.version=finance?version(doc):'S1'
    receipt.paths.push(receipt.version+' · '+(finance?phrases[from]:'按订单额'))
    if(!s.table)return stop('已读到定义，底表没有读取许可。只能解释算法，不能报数。')
    const q=Number(s.quarter),rows=quarterRows(q)
    const amount=total(rows,from)
    const target=q===3?100:finance&&s.h===7?165:180
    const delta=amount-target
    const subject=finance?'签发页 H'+s.h:'销售 S1'
    const recency=finance&&s.route==='bundle'&&doc.id!==active(s).id?'副本与源目录版本不同。':''
    const match=delta?'和'+subject+' 核定的 '+target+' 相比，'+(delta>0?'多':'少')+'了 '+Math.abs(delta)+'。':
      '本季数字对上了'+subject+'。'+(finance&&from!==notices[s.h].from?'生效期仍不一致，还要换季复核。':'')
    receipt.paths.push('底表允许读取')
    return {...receipt,amount,math:parts(rows,from),target,status:'value',msg:recency+match}
  }
  function inquiry(r){
    const q=r.query
    return `<article class="kc-return" data-kc-receipt="${r.id}">
      ${bar('回件 '+r.id+' · '+periods[q.quarter],routes[q.route])}
      <div><small>${audiences[q.who]}　·　${grants[q.grant]}　·　${q.table?'底表可读':'底表不可读'}</small></div>
      ${r.paths.length?`<ol>${r.paths.map(x=>`<li>${x}</li>`).join('')}</ol>`:''}
      ${r.status==='value'?`<p class="kc-arithmetic">${r.math}　＝ <strong>${r.amount}</strong> 万欧元</p>`:''}
      <p>${r.msg}</p>
    </article>`
  }
  function graph(s){
    const linked=active(s).id===s.bundle
    const nodes=[
      ['财务主目录',version(active(s)),phrases[active(s).from]],
      ['财务副本','F'+s.bundle,linked?'与主目录同版':'仍在用导入版'],
      ['销售主目录','S1','一直按订单额']
    ]
    return `<figure class="kc-map">
      ${bar('管家看到的三处定义','有效通知 H'+s.h)}
      <ol>${nodes.map(([name,v,rule],i)=>{
        const mode=i===0?'fixed':i===1?'bundle':'sales'
        const bound=s.route===mode
        const different=i===1&&!linked
        const allowed=['both',i===2?'sales':'finance'].includes(s.grant)
        const label=bound?'本次固定入口':i===1?'独立目录':s.route==='search'&&allowed?'搜索范围内':'主目录'
        return `<li data-kc-shelf="${mode}" data-kc-bound="${bound}">
          <span>${name}<small>${label}${allowed?'':' · 助手无权用'}</small></span>
          <svg viewBox="0 0 62 26" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="1.6">
            <path d="M3 13h53m-7-6 7 6-7 6"${different?' stroke-dasharray="3 3"':''}/>
            <circle cx="5" cy="13" r="3.5" fill="var(--surface)"/></svg>
          <div><b>${v}</b><small>${rule}</small></div>
        </li>`
      }).join('')}</ol>
      <figcaption>箭头指向各自存放的版本。虚线表示副本与主目录的版本号不同。助手实际拿到哪一版，看下方回件。</figcaption>
    </figure>`
  }
  function downstream(s){
    return `<section id="kc-consumers">
      <h2>改好财务集，销售也该跟着变吗？</h2>
      <p>先让一位没参加审稿的助手读财务版本。只改问题，问销售组要交的数字。再换成按问题搜索。最后拿同一个问题问另一处目录。每次都要重新问，才会有新的回件。</p>
      <div class="kc-lab">
        ${out('graph',graph(s))}
        ${pair(picker('who','这次怎么问',audiences,s.who),picker('quarter','查哪个季度',periods,s.quarter))}
        ${pair(picker('route','助手从哪里找定义',routes,s.route),picker('grant','该助手可用的集',grants,s.grant))}
        ${check('table','允许这位助手读取底层订单和抵扣表',true)}
        ${group(main('ask','用这组条件问一次'))}
        ${voice('asked')}
        ${out('newest')}
        ${more('receipts','按先后翻查以前的回件',out('receipts','还没有旧回件。'))}
        <h3>换一个目录，或者等财务改口</h3>
        <p>另一处目录起初只导入了 F1。你可以用管家的权限更新那份副本。还可以让财务补发一张新通知，把抵扣推迟到 2027 年。两个动作分开试。哪个动作会直接改掉已经交出的数字？</p>
        ${group(btn('import','管家重新导出、导入财务集'),btn('postpone','财务改口，签发 H8'))}
        ${voice('change')}
        ${out('authority',notice(s))}
        ${group(btn('back-queue','回到变更记录'),btn('return-ask','回到提问条件','ft-text'))}
        ${tools('ask')}
      </div>
      <p class="ft-note">你以有权核账的管家身份查看旧件。这里的权限只影响助手的新请求。主目录使用最新的已发布定义，副本要手动更新。按问题搜索时，本例只查主目录，受众不清就追问。固定入口默认按所绑定的集回答，与明确指定的受众冲突就停下。这些都是本例的约定。公告没给出消歧算法或同步时限。</p>
      <h3>同名指标怎样共处？</h3>
      <p>原文第 66–68 行把按任务、团队或人群整理出来的一部分知识叫作上下文集（Context Set）。同一目录里，Sales 和 Finance 可以各自保留“净营收”的定义、指标、关联逻辑和示范查询。助手既能固定绑定，也可以按问题寻找合适的集。</p>
      <p>每个集的读取、使用和编辑由 IAM 管理。底层数据仍按原来的权限读取。Open Knowledge Format（OKF）允许把一份内容导入成集，也可以再导出。仅凭这句话，不能承诺另一处会自动更新，也不能把查看公式的许可当作订单读取许可。</p>
      ${links(own('2-2','两种入口、IAM 和 OKF'),own('6','未说明的边界'),['learn/0/3/sec-3-2','全景 §3.2 · 从表到业务定义'])}
    </section>`
  }
  function limits(){
    return `<section id="kc-limits">
      <h2>“接近四倍”能写进下一季目标吗？</h2>
      <p>Google Cloud 在公告第 48 行引用内部基准，称使用 Knowledge Catalog 后助手的准确程度接近原来的四倍，延迟最多减少 33%，Token 用量最多减少 75%。发布时，自学习补充上下文和新版 Knowledge Studio 都标作预览（Preview）。</p>
      <p>这三项没有公开题集、分母、对照做法或模型版本。两个“最多”未给平均值，也没有说是否发生在同一批任务上。连扫描和整理资料消耗的 Token 是否算入，单凭这篇公告也无法知道。上面的订单演算没有测这些数字。</p>
      <h3>如果只能先做一次小范围复核</h3>
      <p>我会把已签的原始问题留一份不参与提议的样本。冻结模型、数据和权限，用原目录与新目录分别答同一批问题。只换报表受众、账期、能否读表，分别记下报错数、应该追问却直接报数的次数，以及应答却拒答的次数。获准取数的问题再核版本和金额。</p>
      <p>还要把一次扫描能服务的查询数记下来。若一周只省下 8 万个查询 Token，后台却另花 10 万个，合计反而多用 2 万个。这是同种 Token 的假设算例，费用还要分开看单价。Studio 据称能查调度、结果、Token 和运行时长，也可以用邮件通知。任务跑完，仍得看下游实答和等待时间。</p>
      <h3>对读 2026 年的四篇材料，该改哪一份东西？</h3>
      ${defList([
        ['4 月 · Google Cloud','QueryData 用表列含义、查询蓝图和值搜索帮助查数。若同一笔订单算了两次，先核对关联和示范查询。'],
        ['5 月 · OpenAI','一份虚构公司的尽调示例把五次运行、人工和模型反馈变成可重跑的测试，再提出程序和工具等方面的修改。若助手总在取不到订单时给出数字，就要回查执行逻辑。'],
        ['10 月 · Google Cloud','这次改的是共享目录。来源、适用对象和生效期要随着定义走，执行查询的助手可能从来没参加过讨论。'],
        ['11 月 · Anthropic','离线整理曾用会话原记录纠正一条错误的地点笔记。原记录能还原当时的观察。若记录里只有人问“为什么没减”，却没有批准文件，就没有依据改整家公司的口径。']
      ])}
      <p>若错报集中在一个经常改口的指标，我会先限定报表和审批人。若一段时间内改动多是低影响的字段注释，独立复查又能稳定复现正确结果，再考虑放宽这部分的自动采用。发现一次跨组误用，先核准范围和版本，再谈上调门槛。</p>
      ${links(own('3-1','内部基准与配置示例'),own('2-3','任务监控'),['source/Goog-04/s2-3','QueryData 的查询蓝图'],['source/OAI-10/s2-7','从测试到修改建议'],['source/Anth-24/s2-4','用会话原记录纠错'])}
    </section>`
  }
  // A new setting. Two pairs in this ledger distinguish the proposed key
  // from the approved key. Equal villages on the same bus do not.
  const stops=[
    ['一','甲','榕树村'],['二','甲','榕树村'],['三','乙','河口村'],['四','乙','榕树村']
  ]
  const pairs=stops.map((_,i)=>'row'+i)
  const changes={'':'请选择','car':'公益集按车和村去重','village':'公益集只按村名去重','all':'两套都只按村名去重','visits':'公益集按到站次数计'}
  const counts={'':'先给出数字',two:'2 个',three:'3 个',four:'4 个'}
  const callers={dispatch:'排班员问本周停靠几次',charity:'县馆问本周公益覆盖点数'}
  const permits={set:'可用对应集，不能读到站表',table:'能读到站表，不能用对应集',both:'可用对应集，也能读表',neither:'两项都未获准'}
  const replies={'':'选一个答复',two:'回报 2 个覆盖点',three:'回报 3 个车村组合',four:'回报 4 次停靠',method:'只解释定义，暂不报数',ask:'暂缓，补对应集许可',pair:'暂缓，补对应集和到站表两项许可'}
  const reasons={'':'选一项依据',form:'目录定义可见，原表不可读',missing:'只能读表，无权取定义',neither:'定义和原表都无权读',visits:'排班定义和四次到站记录',sites:'公益定义和两个不同村名',past:'上次核对过公益周报'}
  const transferStart=()=>({
    row0:false,row1:false,row2:false,row3:false,what:'',number:'',comment:'',accepted:false,
    caller:'dispatch',permit:'set',reply:'',because:'',verdict:'',receipts:[]
  })
  const takeRows=t=>pairs.flatMap((key,i)=>t[key]?[i]:[])
  function diagnoseTransfer(t){
    const picks=takeRows(t)
    if(!t.what||!t.number||picks.length!==2)return '请选修订和周报数字，再勾出恰好两行作证。'
    const [[,carA,siteA],[,carB,siteB]]=picks.map(i=>stops[i])
    if(siteA!==siteB)return '两个不同的村，按村算和按“车＋村”算都是两个。找能让两种算法算出不同结果的记录。'
    if(carA===carB)return '同一辆车回访同一村，两种去重方法都只算一个。再换一行。'
    if(t.what==='all')return '这两行能揭示公益口径的问题。排班还要据实安排两次班次，谁批准改掉它？'
    if(t.what==='car')return '这两辆车到过同一个村。“车＋村”会把它算成两个点。'
    if(t.what==='visits')return '你数的是停靠。公益周报里，同村第二次停靠会增加覆盖点吗？'
    if(t.number!=='two')return t.number==='three'?'三个是车与村的组合数。按你刚才选的定义，哪些村名重复了？':'四行都有停靠，公益周报需要数不同的村名。'
    return ''
  }
  function reconsider(t){
    if(!t.reply||!t.because)return {why:'请先留下答复和依据。'}
    const schedule=t.caller==='dispatch'
    const set=t.permit==='set'||t.permit==='both',data=t.permit==='table'||t.permit==='both'
    const expected=!set&&!data?'pair':!set?'ask':!data?'method':schedule?'four':'two'
    const justification=!set&&!data?'neither':!set?'missing':!data?'form':schedule?'visits':'sites'
    const explain=!set?'不能使用对应集。'+(data?'手里有到站表，也不能自行指定统计口径。':'到站表也未获准。'):
      !data?'能看定义，不能查原表。可以说明'+(schedule?'每次停靠都计':'同村合并')+'，先不报数。':
      schedule?'排班组每次停靠都计。两次回访也各占一个班次。':'县馆只算不同村名。换车不增加覆盖点。'
    if(t.reply!==expected){
      const reporting=['two','three','four'].includes(t.reply)
      const feedback=[]
      if(t.reply==='three')feedback.push('车村组合来自那份提议。管家最后采用的是哪套定义？')
      if(reporting&&(!set||!data))feedback.push('报数前，查清这次能不能读到定义和到站表。')
      else if(reporting&&t.reply!=='three')feedback.push('这通来电问的是停靠次数，还是覆盖范围？')
      if(!reporting){
        if(set&&data)feedback.push('两项许可都在。你选择了暂不报数，还缺什么必要材料吗？')
        else if(t.reply==='method')feedback.push('要解释定义，先确认你有权读到它。')
        else if(set)feedback.push('你申请的对应集已经能用。能解释到哪一步，哪一步必须查表？')
        else if(data)feedback.push('申请里有一项已经能用。核对还缺的那份许可。')
        else feedback.push('即使补齐你选的这一项，能否取到计算所需的另一份材料？')
      }
      return {why:'答复还需改。'+feedback.join('')}
    }
    if(t.because!==justification)return {why:'答复可以保留，依据还要改。'+(t.because==='past'?'先前管家看过的周报不能证明这位助手获准查数。':'比较你选的依据与这次的许可和委托。')}
    const entry=`${callers[t.caller]}。${permits[t.permit]}。${replies[t.reply]}。`
    return {entry,why:explain+(!set?'先换成可用对应集的条件，别忘了另查表的许可。':!data?'只改变读表权限，再签一次。':'只撤掉一项许可，原答复还交得出去吗？')}
  }
  function bookVan(){
    return `<section id="kc-van">
      <h2>换成巡回书车，哪两行能驳倒新算法？</h2>
      <p>县馆的公益周报按<strong>本周去过的不同村庄数</strong>统计覆盖点。排班组则要知道实际停靠了几次。有读者反复追问第二辆车算不算，系统给公益集提了个 98% 的改法，「同一辆车去同一村，本周算一个点」。</p>
      <div class="kc-lab" data-kc-van>
        <fieldset><legend>只选两行，让县馆看清原定义和提议差在哪儿</legend>
          <div class="kc-stops">${stops.map(([day,bus,village],i)=>check('row'+i,`<b>周${day}</b><span>${bus}车</span><span>${village}</span>`)).join('')}</div>
        </fieldset>
        ${picker('what','你会怎样定稿',changes)}
        ${picker('number','据整周四行，公益周报写几个覆盖点',counts)}
        ${group(main('judge','请县馆核对'))}
        ${voice('comment')}
        <div data-kc-more hidden>
          <h3>电话又响了，这次让另一位助手来答</h3>
          <p>县馆已采用你的定稿。新助手不能借管家的身份读表，也不能转述旧回件。先应付这次改口，再只换一项许可，看看原答复该怎么改。</p>
          ${picker('caller','来电',callers,'dispatch')}
          ${picker('permit','新助手的授权',permits,'set')}
          ${pair(picker('reply','交给对方的答复',replies),picker('because','拿什么作依据',reasons))}
          ${group(main('verify-van','核对来电答复'))}
          ${voice('verdict')}
          ${out('calls')}
        </div>
        ${tools('van')}
      </div>
      <p class="ft-note">书车、周报和授权都是本题的设定。这里的百分数仍然只描述提议得分。</p>
      ${links(own('2-2','再读原件对受众的区分'),own('3-1','再看分母和对照组') )}
    </section>`
  }
  function transfer(t,key,val){
    if(key==='judge'){
      const reason=diagnoseTransfer(t)
      t.accepted=!reason
      t.comment=reason||'周'+takeRows(t).map(i=>stops[i][0]).join('与周')+'两辆车都到了榕树村。公益集按村去重，全周共两个村。排班仍按每次停靠计。'
      return
    }
    if(key==='verify-van'){
      const {entry,why}=reconsider(t)
      t.verdict=why
      if(entry&&!t.receipts.includes(entry))t.receipts.push(entry)
      return
    }
    if(t[key]===val)return
    t[key]=val
    t.verdict=''
    if(['caller','permit'].includes(key)){
      t.reply=t.because=''
    }else if([...pairs,'what','number'].includes(key)){
      t.accepted=false
      t.comment=''
      t.caller='dispatch'
      t.permit='set'
      t.reply=t.because=''
      t.receipts=[]
    }
  }
  function track(s,name,text){s.log.push({name,text})}
  function commit(s,from,ref,via,reverted=false){
    const current=active(s)
    const next={id:current.id+1,from,ref,via,reverted}
    s.versions.push(next)
    track(s,version(current)+' → '+version(next),`${via}。出处为${ref}，${phrases[from]}。销售 S1 和副本 F${s.bundle} 未动。`)
    return version(next)
  }
  function publish(s,via){
    const p=s.proposal
    const id=commit(s,p.from,sourceName(p),patchName(p)+'经'+via)
    s.phase='published'
    return '财务集已生成 '+id+'，'+phrases[p.from]+'。销售口径和另一处的副本都没改。还没有新回件。'
  }
  function takeTest(s){
    s.exam=trial(s)
    const t=s.exam
    track(s,'试算 · '+t.patch,'对照 H'+t.h+'。'+t.rows.map(r=>questions[r.k]+'得 '+r.actual+'，应为 '+r.expected).join('。')+'。')
    return trialNote(t)
  }
  function process(s,key,val){
    if(tests.includes(key)){
      s[key]=val
      const prev=s.exam
      s.exam=null
      return ['run-message',(prev?'选题已变，上次试算留在变更记录里。':'')+(selected(s).length?'已选 '+selected(s).length+' 道题，等待试算。':'没有选题，请至少选一笔。')]
    }
    if(key==='run'){
      if(!selected(s).length)return ['run-message','先选至少一道题。']
      return ['run-message',takeTest(s)]
    }
    if(['threshold','auto','protect','verify'].includes(key)){
      s[key]=val
      const rows=batch(s).rows
      const result=rows[2].reasons
      return ['route-message','预演中 '+rows.filter(r=>!r.reasons.length).length+' 条符合自动条件。第 3 条'+(result.length?'送审，'+result.join('、'):'符合自动条件')+'。未提交。']
    }
    if(key==='submit'){
      s.routed=batch(s)
      const reasons=s.routed.rows[2].reasons
      if(s.verify&&selected(s).length)takeTest(s)
      track(s,'提交 · 提议 1',s.routed.policy+'第 3 条'+(reasons.length?'转交管家。'+reasons.join('、')+'。':'自动采用。'))
      if(reasons.length){
        s.phase='review'
        return ['route-message','已生成变更请求。'+reasons.join('、')+'。财务集仍是 '+version(active(s))+'。']
      }
      const explain=s.verify?'所选题都通过了。换个季度问，还能成立吗？':s.exam?.miss.length?
        '试算已经发现差错，却没开启按试算拦截。':'门槛只核对了分数，没核对生效的季度。'
      return ['route-message',publish(s,'自动采用')+explain]
    }
    if(key==='scan'){
      if(active(s).ref==='签发页 H'+s.h)
        return ['version-message','已核对，财务集使用的正是 H'+s.h+'。没有新的变更，保留 '+version(active(s))+'。']
      const prev=s.proposal
      const p={no:prev.no+1,h:s.h,base:active(s).id,from:3,edited:false}
      s.proposal=p
      s.phase='review'
      s.exam=null
      const msg='本轮同时读到 D6 与 H'+s.h+'。生效日期冲突，已交给管家。'+version(active(s))+' 未改。'
      track(s,'重新扫描 · 提议 '+p.no,msg)
      return ['version-message',msg]
    }
    if(key==='edit'){
      s.proposal={...s.proposal,from:notices[s.h].from,edited:true}
      s.exam=null
      const msg='已采用 H'+s.h+' 的生效日，'+phrases[s.proposal.from]+'。请复算修订稿。目录暂未更新。'
      track(s,'改稿 · 提议 '+s.proposal.no,msg)
      return ['review-message',msg]
    }
    if(key==='reject'){
      s.phase='rejected'
      const msg='驳回了'+patchName(s.proposal)+'。保留 '+version(active(s))+'，旧回件没有改写。'
      track(s,'管家退回',msg)
      return ['review-message',msg]
    }
    if(key==='approve'){
      if(!s.proposal.edited)return ['review-message','仍是 D6 讨论稿。它与 H'+s.h+' 的生效日不符，按签发页校正或驳回。']
      if(!s.exam)return ['review-message','还没复算这份修订。上次的测试不能替改稿作证。']
      const missing=['prior','split'].filter(k=>!s.exam.rows.some(r=>r.k===k))
      if(missing.length)return ['review-message','这份修订还少 '+missing.map(k=>questions[k]).join('、')+'。']
      if(s.exam.miss.length)return ['review-message','试算还没有通过，请核对来源。']
      return ['review-message',publish(s,'管家批准')]
    }
    if(key==='revert'){
      const id=commit(s,5,'F1 的原始定义','管家撤回到 F1',true)
      if(s.phase==='published')s.phase='rolled'
      return ['version-message','另存为 '+id+'。撤回只改变主目录。请用同一个问题重问，副本 F'+s.bundle+' 仍在。']
    }
    if(receiptKeys.includes(key)){
      s[key]=val
      return ['asked','提问条件已改。请重新问一次。']
    }
    if(key==='ask'){
      const r=answer(s)
      s.receipts.push(r)
      return ['asked','已收到回件 '+r.id+'。'+(r.status==='value'?r.version+' 报 '+r.amount+' 万欧元。':'本次没有报数。')+r.msg]
    }
    if(key==='import'){
      const old=s.bundle
      s.bundle=active(s).id
      const msg='副本由 F'+old+' 更新到 F'+s.bundle+'。只搬了内容，助手的权限没有变化。'
      track(s,'管家重新导入',msg)
      return ['change',msg+'要看下游结果，请重新问。']
    }
    if(key==='postpone'){
      s.h=8
      const msg='H8 撤回了 H7，抵扣推迟到 2027 年。财务集仍是 '+version(active(s))+'，副本仍是 F'+s.bundle+'。'
      track(s,'收到 H8',msg)
      return ['change',msg+'重新扫描才会产生新的提议。']
    }
  }
  function render(){
    const s=initial()
    return first(s)+policyDesk(s)+downstream(s)+limits()+bookVan()
  }
  function mount(host){
    const one=sel=>host.querySelector(sel)
    const field=k=>one('[name="kc-'+k+'"]')
    const action=k=>one('[data-kc="'+k+'"]')
    const area=k=>one('[data-kc-out="'+k+'"]')
    const hide=(key,value)=>one('[data-kc-'+key+']').hidden=!!value
    const text=(key,value)=>{const el=area(key);if(el.textContent!==value)el.textContent=value}
    const put=(key,value)=>{const el=area(key);if(el.innerHTML!==value)el.innerHTML=value}
    const block=(key,off)=>action(key).setAttribute('aria-disabled',String(!!off))
    const aim=el=>{el.focus({preventScroll:true});el.scrollIntoView({block:'center',inline:'nearest'})}
    const assign=(state,keys)=>{
      for(const key of keys){
        const el=field(key)
        if(el.type==='checkbox')el.checked=state[key]
        else if(el.value!==String(state[key]))el.value=state[key]
      }
    }
    const messages=['run-message','route-message','review-message','version-message','asked','change']
    const speak=(where,msg)=>{for(const key of messages)text(key,key===where?msg:'')}
    let s=initial(),t=transferStart(),history=[],past=[],dragging=false
    function refresh(){
      const p=s.proposal,currentVersion=active(s)
      const enabled=canRoute(s)||canReview(s)
      assign(s,[...tests,'threshold','auto','protect','verify',...receiptKeys])
      for(const k of ['book','policy','ask'])block(k+'-undo',!history.length)
      for(const k of tests)field(k).disabled=!enabled
      block('run',!enabled)
      put('basis',pair(proposal(s),notice(s)))
      put('results',exerciseResult(s))
      text('run-stage',enabled?'目录仍在用 '+version(currentVersion)+'。试算只用于检查这份提议。':
        '这份提议已结束或底本已变。'+(s.exam?'上面保留最后一次试算。':'')+'可到下一节查看记录，重新扫描或撤销。')
      put('state',current(s))
      one('[data-kc-level]').textContent=s.threshold+'%'
      field('threshold').setAttribute('aria-valuetext',s.threshold+'%')
      hide('open',!canRoute(s))
      hide('frozen',!s.routed)
      if(canRoute(s))put('routes',lineSheet(batch(s)))
      text('decision',branchDetails(s))
      put('snapshot',s.routed?lineSheet(s.routed):'')
      text('review-note',reviewHint(s))
      hide('review',!canReview(s))
      if(canReview(s))put('diff',pair(proposal(s),notice(s)))
      block('edit',p.edited)
      block('scan',canReview(s))
      block('revert',currentVersion.id===1||currentVersion.reverted)
      put('log',record(s))
      put('graph',graph(s))
      put('authority',notice(s))
      block('import',s.bundle===currentVersion.id)
      block('postpone',changed(s))
      const last=s.receipts.at(-1)
      const before=last&&(receiptKeys.some(k=>last.query[k]!==s[k])||last.h!==s.h||
        last.version&&last.domain==='finance'&&last.version!==version(last.query.route==='bundle'?s.versions[s.bundle-1]:currentVersion))
      put('newest',last?(before?'<p class="kc-old">条件或来源已变。下方为上次回件，请重新问。</p>':'')+inquiry(last):'')
      put('receipts',s.receipts.length>1?s.receipts.slice(0,-1).map(inquiry).join(''):'还没有旧回件。')
    }
    function refreshVan(){
      assign(t,[...pairs,'what','number','caller','permit','reply','because'])
      hide('more',!t.accepted)
      text('comment',t.comment)
      text('verdict',t.verdict)
      put('calls',t.receipts.length?`<h4>已核对的回电</h4><ol>${t.receipts.map(x=>`<li>${x}</li>`).join('')}</ol>`:'')
      block('van-undo',!past.length)
      block('judge',t.accepted)
    }
    function operateVan(key,val){
      if(key==='van-reset'){
        t=transferStart()
        past=[]
        refreshVan()
        aim(field('row0'))
        return
      }
      if(key==='van-undo'){
        if(past.length)t=past.pop()
      }else{
        const prev=clone(t)
        transfer(t,key,val)
        if(JSON.stringify(t)===JSON.stringify(prev))return
        past.push(prev)
      }
      refreshVan()
      if(key==='van-undo')aim(action(key))
    }
    function targetForPlan(){
      return canRoute(s)?field('threshold'):canReview(s)?action(s.proposal.edited?'retest':'edit'):action('scan')
    }
    function operate(key,val,el){
      if(el.closest('[data-kc-van]')){operateVan(key,val);return}
      if(['show-plan','back-queue'].includes(key)){aim(targetForPlan());return}
      if(key==='show-consumer'||key==='return-ask'){aim(field('who'));return}
      if(key==='back-tests'||key==='retest'){aim(field('empty'));return}
      const [where,op]=key.split('-')
      if(op==='reset'){
        s=initial()
        history=[]
        for(const d of host.querySelectorAll('details[data-kc-fold]'))d.open=false
        refresh()
        speak({book:'run-message',policy:'route-message',ask:'asked'}[where],'账本已重开。财务集和副本都回到 F1，书车题另算。')
        aim(field({book:'empty',policy:'threshold',ask:'who'}[where]))
        return
      }
      if(op==='undo'){
        if(!history.length)return
        const prev=history.pop()
        s=prev.data
        refresh()
        speak({book:'run-message',policy:'route-message',ask:'asked'}[where],
          '已撤销「'+prev.label+'」。当前是 '+version(active(s))+'，副本 F'+s.bundle+'，签发页 H'+s.h+'。')
        aim(action(key))
        return
      }
      if(val!==undefined&&s[key]===val)return
      const prev=clone(s)
      const result=process(s,key,val)
      if(!result)return
      if(JSON.stringify(s)!==JSON.stringify(prev)){
        const label=el.labels?.[0]?.textContent.trim()
        if(!dragging||key!=='threshold')history.push({data:prev,label:key==='threshold'?'调整门槛':
          el.tagName==='SELECT'?el.labels[0].firstElementChild.textContent:label||el.textContent.trim()})
        if(key==='threshold')dragging=true
      }
      refresh()
      speak(...result)
      if(el.closest('[hidden]')){
        const next=area(result[0])
        next.tabIndex=-1
        aim(next)
      }else if(key==='scan'||key==='edit')aim(el)
    }
    host.addEventListener('click',event=>{
      const el=event.target.closest('[data-kc]')
      if(!el||el.closest('[hidden]')||el.getAttribute('aria-disabled')==='true')return
      dragging=false
      operate(el.dataset.kc,undefined,el)
    })
    host.addEventListener('input',event=>{
      const el=event.target
      if(el===field('threshold')&&!el.closest('[hidden]'))operate('threshold',Number(el.value),el)
    })
    host.addEventListener('change',event=>{
      const el=event.target
      if(!el.name?.startsWith('kc-')||el.disabled||el.closest('[hidden]'))return
      const key=el.name.slice(3)
      if(el.tagName==='SELECT'&&el.selectedIndex<0){
        assign(el.closest('[data-kc-van]')?t:s,[key])
        return
      }
      const val=key==='threshold'?Number(el.value):el.type==='checkbox'?el.checked:el.value
      operate(key,val,el)
      dragging=false
    })
    refresh()
    refreshVan()
  }
  window.studyFeatures['Goog-05']={title:'目录改过了，为什么还有人拿着旧数字？',menu,render,mount}
})()
