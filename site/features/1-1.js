;(()=>{
  'use strict'

  // One fictional Thursday. Customer, ticket, defect and receipt are different keys.
  const slips = [
    {n:11,shop:'西井',client:'甲',version:'2.3',fault:'D5',line:'出票后退回首页'},
    {n:12,shop:'西井北铺',client:'甲',version:'2.4',fault:'D7',line:'按确认后白屏'},
    {n:13,shop:'枫屿',client:'乙',version:'2.4',fault:'D6',line:'订单列表空了'},
    {n:14,shop:'小满',client:'丙',version:'2.4',fault:'D7',line:'按确认后白屏'},
    {n:15,shop:'小满南站',client:'',version:'2.4',fault:'',line:'按确认后白屏'}
  ]
  const board = late => [
    {fault:'D5',merged:late,version:late?'2.4':'',receipt:late?'回单 85':''},
    {fault:'D6',merged:false,version:'',receipt:''},
    {fault:'D7',merged:true,version:'2.4',receipt:'回单 72'}
  ]
  const actions = {count:'按客户归并',check:'核对修复回执',layout:'套用周报版式'}
  const clearRules = {merge:'有代码合入',version:'有同版回执'}
  const orphanRules = {skip:'不进清单',hold:'单列待核',borrow:'借同症状的故障号'}
  const firstPlan = () => ({action:'layout',clear:'merge',orphan:'hold',links:true,online:true})
  const hand = () => ({method:'index',weekly:false,job:null,note:'',reason:'',verdict:''})
  const take = () => ({round:0,marked:[],basis:'',promise:'',turn:'',review:null})
  const start = () => ({plan:firstPlan(),past:[],trial:null,pin:null,shift:hand(),sound:take()})
  const refs = ns => ns.length?ns.join('、'):'无'
  const textKey = s => s.action+s.online+(s.action==='check'?[s.clear,s.orphan].join('/'):'')+
    (s.action==='layout'?'':String(s.links))
  const same = (a,b) => textKey(a)===textKey(b)
  const src = (id,part,title) => `<a href="#source/${id}/s${part}">${title}</a>`
  const manuscript = (i,title) => `<a href="#learn/1/1/sec-1-${i}">${title}</a>`
  const button = (k,label,css='',extra='') => `<button type="button" data-scp="${k}" class="${css}" ${extra}>${label}</button>`
  const select = (key,label,options,hint='') => `<label class="scp-field"><span>${label}</span>
    <select data-scp-field="${key}"${hint?' aria-describedby="scp-'+hint+'"':''}>${Object.entries(options).map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></label>
    ${hint?`<small class="scp-hint" id="scp-${hint}" data-scp-out="${hint}"></small>`:''}`
  const box = (key,label) => `<label class="scp-box"><input type="checkbox" data-scp-field="${key}"><span>${label}</span></label>`

  // The report uses only the inputs bought by this plan. Acceptance re-reads the originals.
  function run(plan,late){
    const tickets=slips.slice(0,late?5:4)
    const fixes=board(late)
    const clients=[...new Set(tickets.map(t=>t.client).filter(Boolean))].map(id=>({
      id,ids:tickets.filter(t=>t.client===id).map(t=>t.n)
    }))
    const unknown=tickets.filter(t=>!t.client).map(t=>t.n)
    const results=tickets.map(t=>{
      const exact=fixes.find(f=>f.fault===t.fault)
      const match=exact || (plan.orphan==='borrow' && fixes.find(f=>tickets.some(
        x=>x.fault===f.fault&&x.line===t.line
      )))
      const skipped=!exact && plan.orphan==='skip'
      const byCode=plan.clear==='merge'
      const covered=!!(match&&match.merged&&(byCode||(plan.online&&match.receipt&&match.version===t.version)))
      const expected=!!(exact&&plan.online&&exact.receipt&&exact.version===t.version)
      let proof=''
      if(skipped)proof='无故障号，过滤时略过'
      else if(!match)proof='无故障号，留下原话'
      else {
        const why=byCode?(match.merged?'代码已合入':'代码未合入'):
          !plan.online?'台账不可读':match.receipt?match.receipt+' 只验 '+match.version:'无回单'
        proof=(exact?'':'借用 ')+match.fault+' · '+why
      }
      return {t,covered,skipped,expected,proof}
    })
    const ids = fn => results.filter(fn).map(r=>r.t.n)
    const pending=ids(r=>!r.covered&&!r.skipped)
    const missing=ids(r=>!r.expected&&(r.covered||r.skipped))
    const target=ids(r=>!r.expected)
    const passed=plan.action==='check'&&plan.online&&plan.links&&!missing.length&&pending.length===target.length
    const countLabel='可确认 '+clients.length+' 家'+(unknown.length?'，另有 '+unknown.length+' 单待认领':'')
    const headline={layout:'本周试用复盘 · 空白底稿',count:countLabel,check:'待核 '+pending.length+' 单'}[plan.action]
    return {plan,tickets,fixes,clients,unknown,results,pending,missing,target,passed,headline,late}
  }

  // Three adjacent drawings on one desk. Each visible loop is one trip away from the ticket page.
  const drawings = {
    count:`<path d="M21 69L10 46l24-8 9-13 38 2 7 13 25 4-9 30z" fill="var(--tone-wash)"/>
      <path d="M26 60l-4-34 20-3 3-6 18-1 4 6 32-3 3 41" fill="var(--surface)"/>
      <path d="M26 39l72-7M32 33l16-2m6-6 5-.5"/>
      <path d="M23 60l8-19 17 2 4-5 20 2 3 6 20 3-5 19" fill="var(--surface)"/>
      <path d="M32 50l24 3m7-8 4 .4m-2 6 17 2"/>
      <path d="M13 50l95 6-7 25-82-3z" fill="var(--surface)"/>
      <path d="M44 61l29 2-1 9-29-2z" fill="var(--tone-wash)"/><path d="M51 66l15 1M20 55l3 17m75-11-3 13"/>
      <path d="M84 15q7-7 10 2l4 17q-1 4-5 2l-4-15" stroke-width="2"/>`,
    check:`<path d="M18 25l70-9 7 58-68 9z" fill="var(--tone-wash)"/>
      <path d="M28 13l64 5-5 65-64-5z" fill="var(--surface)"/>
      <path d="M40 12l39 3-.4 6-39-3z" fill="var(--tone-wash)"/><path d="M51 15l15 1M38 29l43 3M36 40l44 3M35 52l45 3M34 63l39 3M45 30l-3 41M63 32l-3 40"/>
      <path d="M49 46l3 3 6-6M50 58l6 .5M65 37l11 1"/>
      <circle cx="82" cy="49" r="18" fill="var(--tone-wash)"/><circle cx="82" cy="49" r="14" fill="var(--surface)"/>
      <path d="M71 45l19 1.6m-16 7 4 4 11-15" stroke-width="2"/>
      <path d="M96 60l5 4-3 4-5-5m8 1 13 12q0 6-6 5L97 68z" fill="var(--tone-wash)"/>`,
    layout:`<path d="M26 24l64-12 11 60-64 11z" fill="var(--tone-wash)"/>
      <path d="M24 13l53 3 12 14-4 53-67-5z" fill="var(--surface)"/><path d="M77 16l-1 13 13 1M32 25l33 2M31 31l13 1M32 39l43 3M30 70l41 3"/>
      <path d="M32 45l20 1-1 17-20-1z" fill="var(--tone-wash)"/><path d="M57 48l16 1m-16 5 16 1m-17 5 9 .5"/>
      <path d="M80 72l4-13 23-33q1-2 6 1t3 5L92 66z" fill="var(--surface)"/><path d="M84 59l8 7m-10 0 3 3m19-39 9 6m-25 24 17-24"/>`
  }
  function desk(){
    return `<figure class="scp-desk">
      <div class="scp-date"><span>上周四 · 旁观记录</span><span>离开工单页的次数</span></div>
      <div class="scp-scenes" role="group" aria-label="这次只替小陶做一道活">
        ${Object.keys(drawings).map((k,i)=>{
          const n=i===1?4:1
          return `<div class="scp-scene" data-scp-scene="${k}">
            <svg viewBox="0 0 126 92" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
              <path d="M8 82h28m5 4h48m4-3h19" stroke="var(--tone-mid)"/>${drawings[k]}
            </svg>
            <span>${['翻客户名册','翻修复台账','找上周底稿'][i]}</span>
            <div class="scp-loops" aria-hidden="true">${Array.from({length:n},()=>`<svg aria-hidden="true" viewBox="0 0 16 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17V7a5 5 0 0 1 10 0v9m-3-3 3 4 2-4"/></svg>`).join('')}</div>
            <b data-scp-count="${k}"></b>
            ${button(k,['按号归并','核对回执','套用版式'][i],'scp-choice','aria-pressed="false"')}
          </div>`
        }).join('')}
      </div>
      <div class="scp-lead" role="status" data-scp-out="desk"></div>
      <figcaption>图中每个弯箭头代表一次翻找。虚线划掉的动作交给工具，实际能省几次还要看验收。次数不代表用时。工单、人物、时间及试用条件均为教学假设。</figcaption>
    </figure>`
  }
  function deskNote(d){
    const latter=d.action==='layout'?'不用找上周文件了。三句结论谁来填？小陶还得逐单去查。':
      !d.links?'只带回一个合计。小陶要知道该找谁，仍得把工单逐张翻回去。':
      d.action==='count'?'名册按客户号归并。西井两条只算一家，可两个版本仍要分别验。':
      d.online?'把核对依据带回看板。试试看，有没有一张仍要自己翻。':
      '台账现在读不到。可以备好原单，确认修复还得等回单。'
    return `<strong>先试${actions[d.action]}。</strong>${latter}`
  }
  function originals(r){
    const closed = !r.plan.online
    return `<div class="scp-originals">
      <div class="scp-date"><b>客服原单 · ${r.tickets.length} 张</b><span>周四 ${r.late?'15:40':'14:00'} 截止 · 北京时间</span></div>
      <ol>${r.tickets.map(t=>`<li${t.n===15?' class="scp-arrival"':''}>
        <span class="scp-no">${t.n}</span><span>${t.shop} · ${t.client||'客户号待查'}</span>
        <span>${t.version}　${t.fault||'未关联'}</span><span>「${t.line}」</span>
        </li>`).join('')}</ol>
      <div class="scp-date"><b>研发看板与发布台账</b><span>${closed?'台账断连，仅见代码状态':'回单覆盖的客户版本'}</span></div>
      <ul>${r.fixes.map(f=>`<li${r.late&&f.fault==='D5'?' class="scp-arrival"':''}>
        <b>${f.fault}</b><span>${f.merged?'已合入':'未合入'}</span>
        <span>${closed?'回单未知':f.receipt?f.receipt+' · 仅 '+f.version:'未见回单'}</span></li>`).join('')}</ul>
    </div>`
  }
  function handout(r){
    const d=r.plan
    let details=''
    if(d.action==='layout'){
      details='<p class="scp-blanks">影响范围　＿＿＿＿　<br>待核工单　＿＿＿＿　<br>发布意见　＿＿＿＿</p><small>只复制了格式。三栏都等小陶填写。</small>'
    }else if(!d.links){
      details='<small>交接单到此为止。下一班拿不到明细。</small>'
    }else if(d.action==='count'){
      details=`<ul>${r.clients.map(c=>`<li><b>客户${c.id}</b><span>工单 ${refs(c.ids)}</span></li>`).join('')}
        ${r.unknown.length?`<li><b>待认领</b><span>${refs(r.unknown)} · 店名不能替代客户号</span></li>`:''}</ul>
        <small>只统计有确认编号的客户。工单与原始版本全部保留。</small>`
    }else{
      details=`<ul>${r.results.filter(x=>!x.skipped).map(x=>`<li data-scp-record="${x.t.n}" data-scp-state="${x.covered?'clear':'open'}">
        <b>${x.t.n} · ${x.covered?'划去':'待核'}</b>
        <span>${x.t.version} · ${x.t.line}<small>${x.proof}</small></span></li>`).join('')}</ul>`
    }
    return `<div class="scp-paper">
      <div class="scp-date"><span>拟交给下一班的纸</span><span>${r.late?'15:40':'14:00'} · ${actions[d.action]}</span></div>
      <strong data-scp-headline>${r.headline}</strong>${details}
    </div>`
  }
  function audit(r){
    const d=r.plan
    const loss=d.online?'':'台账断连不影响这一步，但修复情况还得等台账恢复再验。'
    if(d.action==='layout')return '小陶少找一份底稿。若要把待核单递到测试手上，仍得回去比对 '+r.tickets.length+' 张单，拿空白栏当「没有问题」会误事。'+loss
    if(d.action==='count')return '按编号去重能替掉翻名册。'+(d.links?'甲下面还看得见 11 和 12，核版本时两张都要用。':'光看合计，无法核实 11 和 12 有没有被算成两家。')+
      (r.late?'15 的名字里有「小满」，目前只能算一张待认领单。':'')+'它回答的是有几家，没回答明早查哪单。'+loss
    const notes=[]
    if(!d.online)notes.push('发布台账断连。能交的只有待查材料。先找台账负责人补齐，不能判定覆盖或放行。'+
      (d.clear==='merge'?'这版只读研发看板，数字没动，能验收的依据却少了。':'没读到回单，原先有回单的单也暂缓划去。'))
    if(r.late&&d.clear==='merge')notes.push(d.online?
      '漏了 11。D5 合入后只验了 2.4，西井用的却是 2.3。请测试补查 2.3。':
      '11 的合入记录看不出客户用的 2.3 是否已验。')
    if(r.late&&d.orphan==='skip')notes.push('漏了 15。它在按故障号匹配时落到了清单外，下一班甚至看不到这次投诉。')
    if(r.late&&d.orphan==='borrow')notes.push('15 借了 12 和 14 的 D7。'+(r.pending.includes(15)?'内部虽列为待核，故障归属也未经确认。':'相同症状不足以拿旧单替它结案。'))
    if(!d.links)notes.push('没有单号和回执，验收人要重新翻遍 '+r.tickets.length+' 张原单，连该追问谁都得重找。')
    if(!notes.length)notes.push(r.late?
      '11 去问测试有没有验 2.3，13 去问研发修到了哪，15 还得找客服追现场。12 和 14 可凭回单 72 暂时划去。':
      '11、13 留下，12、14 划去。小陶对过四张原单，这一批和手工结果一致。')
    return notes.join(' ')
  }
  function policy(d){
    return actions[d.action]+(d.action==='check'?' · '+clearRules[d.clear]+'划去 · 无号'+orphanRules[d.orphan]:'')+(!d.online?' · 台账断连':'')+
      (d.action==='layout'?'':d.links?' · 附明细':' · 只报数')
  }
  function paired(s,r){
    const prior=run(s.pin,true),first=run(s.trial,false)
    const strip=(data,title)=>`<div class="scp-imprint"><div><b>${title}</b><small>${policy(data.plan)}</small></div>
      <div><b>${data.headline}</b>${data.plan.action==='check'?`<small>内部挑出 ${refs(data.pending)}</small>`:''}</div></div>`
    let diff=[s.pin.action,r.plan.action].includes('layout')?'版式里没有核查结果。先验另一份交付能否替掉翻找。':'换了交付物，不能拿客户数和工单数比。'
    if(s.pin.action==='check'&&r.plan.action==='check'){
      const lost=prior.pending.filter(id=>!r.pending.includes(id)),added=r.pending.filter(id=>!prior.pending.includes(id))
      diff=lost.length||added.length?
        (prior.pending.length===r.pending.length?'总数相同，内部挑出的单却换了。':'')+
        (lost.length?'比对照少了 '+refs(lost)+'。':'')+(added.length?'比对照多了 '+refs(added)+'。':''):
        s.pin.links!==r.plan.links?'内部挑出的单号相同，下一班拿到的凭据不同。':
        same(s.pin,r.plan)?'两次采用相同方案。留住一版，只改一处再对。':'单号相同。核对两份判据，区分哪些记录碰巧没有受影响。'
    }else if(s.pin.action===r.plan.action)diff=same(s.pin,r.plan)?'同一版，同一批。可以换一道活再比。':
      s.pin.action==='count'&&s.pin.links!==r.plan.links?'客户数相同，下一班拿到的凭据不同。':'这一步不查发布台账。能否读到回单，不改变交付物。'
    return `<div class="scp-first"><b>首次试用 · 14:00</b>　${first.headline}${first.plan.action==='check'?'，内部挑出 '+refs(first.pending):''}<small>${policy(first.plan)}</small></div>
      <div class="scp-date"><b>同看 15:40 这一批</b><span>验收人可查内部挑单记录</span></div>
      ${strip(prior,'对照')}${strip(r,'现稿')}<p>${diff}</p>`
  }

  function press(){
    return `<section id="scope-press">
      <h2>把这张纸交给下一班</h2>
      <p>接班人说，明早带我去找还要追问的工单。我们约好，故障号要对得上，客户正在用的版本要有发布和复测回单，才可从这份待核表里划掉。即便划掉，也不能保证客户再没遇到问题。</p>
      <div data-scp-out="originals"></div>
      <p class="ft-note">甲、乙、丙是名册确认的客户号。客服已核对 12、14 都来自柜机。回单只覆盖指定故障、版本和设备。故障号由客服关联，单凭原话相似还不能定案。</p>
      <div class="scp-machine">
        <div class="scp-news" data-scp-late tabindex="-1" hidden>
          <b>15:40 · 同一班次，新增两件事</b>
          <p>研发把 D5 改成了已合入。客服刚收到第 15 单，还没挂上故障号。原始记录已补在上面。</p>
        </div>
        <div class="scp-setup">
          ${select('action','只交出去一道活',actions)}
          <div data-scp-check>
            ${select('clear','什么时候划去',clearRules,'code')}
            ${select('orphan','没挂故障号的单',orphanRules,'loose')}
          </div>
          <div data-scp-links>${box('links','随单附明细，供下一班复核')}</div>
          <div data-scp-outage>${box('offline','试一次发布台账断连')}</div>
        </div>
        <div data-scp-out="handout"></div>
        <div class="scp-audit"><b>把原单拿回来验</b>
          <p data-scp-out="audit" role="status"></p></div>
        <div class="ft-actions">
          ${button('trial','让这版接手下午的新单','ft-primary')}
          ${button('undo','撤回上次改动')}
          ${button('reset','从 14:00 重新试','ft-reset')}
        </div>
        <div data-scp-late hidden>
          <div class="scp-pair" data-scp-out="pair"></div>
          <div class="ft-actions">
            ${button('pin','留现稿作对照')}${button('restore','改回对照那版','ft-text')}
          </div>
          <p class="scp-cue" role="status" data-scp-out="pin-note" tabindex="-1"></p>
          <p class="ft-note">试着让两版都只留下两单，再对一下单号。要同时改查法和无号单的去向，可以先留一版，分两步改。</p>
        </div>
      </div>
      <p>这里有两个不同的分母。客户号相同，统计影响范围只算一家。核对故障要保留每张单的版本和现场。丢掉原单，再准确的客户总数也不能帮下一班决定拨哪通电话。</p>
      <p>把这道活做进看板，先给用户能调整的日期、时区、截止点，再给可下载的逐单明细。总计旁留着异常单，点到原话和回执。若验收还要从头读一遍，就先补核查入口，再测节省了多少时间。</p>
      <p class="ft-source">${manuscript(1,'产品 §1.1 · 从导出到留档的五个动作')}　${manuscript(3,'§1.3 · 用户查不出漏项时，先停在哪里')}</p>
    </section>`
  }

  // The private copy belongs to the job, not to the mutable proposal above.
  const methodName={index:'只按故障号查',follow:'可沿新线索追查'}
  const scheduleText=job=>!job.weekly?'仅此一次，未建规则。':
    !job.active?'规则已关闭。未安排下一次，也没有排队的外发件。':
    (job.skip?'下周四跳过，下下周四':'下周四')+' 15:40，以小陶的只读身份再查。每次只存私稿。'
  function shiftCopy(s,r){
    const {job}=s.shift
    if(job){
      const detached=!same(job.plan,s.plan)
      return `<b>本次已接单 · 15:40 的副本</b>
        <p>待核 ${refs(job.pending)}。由小陶的只读账号${methodName[job.method]}。只交私稿，负责人决定是否发布。</p>
        <small>${detached?'上面的现稿另有改动，这份副本仍沿用接单时的方案。':'与上面 15:40 的现稿相同。'}${policy(job.plan)}</small>`
    }
    if(!s.trial)return '<b>还没接下午的单。</b> 先把准备试用的版本带到 15:40，再看它能交给谁。'
    if(!r.passed) return '<b>这份纸还交不了班。</b> '+(s.plan.action!=='check'?'接班人需要逐单的修复依据。':audit(r))
    return `<b>当场可拿 · 15:40</b> 只交待核清单 ${refs(r.pending)}。小陶要去开会，想请人再查一下 15。约好 15:55 回到任务页看，有结果或遇阻时只提醒本人。`
  }
  function custody(){
    return `<section id="scope-shift">
      <h2>查到哪一步，谁来接手</h2>
      <p>同一份待核表可以当场取走，也可以请人把其中一条查深一些。委托查证之前，先听清小陶的原话。</p>
      <blockquote class="scp-quote">这周先帮我查，往后可以每周四照办。你可以换个地方找线索，别往群里发。是否挡住上线，我去找发布负责人。</blockquote>
      <div class="scp-shift">
        <div data-scp-out="copy"></div>
        <a data-scp-back href="#learn/1/1/scope-press">回去试交接单</a>
        <div data-scp-prep hidden>
          ${select('method','这次给多少查证余地',methodName)}
          ${box('weekly','每周四按同一查法再做一份')}
          <div class="ft-actions">${button('start','委托后台补查','ft-primary')}${button('send','连同周报发到群里')}</div>
        </div>
        <div data-scp-wait hidden>
          <p class="scp-cue" data-scp-out="waiting" tabindex="-1"></p>
          <div class="ft-actions">${button('early','现在由我接手')}${button('return','到 15:55 再接手','ft-primary')}</div>
        </div>
        <div data-scp-work hidden>
          <div class="scp-result" data-scp-out="trace" tabindex="-1"></div>
          ${button('trail','只为 15 追一次现场线索','ft-text')}
          <div class="scp-twins">
            <div><b>14 · 小满</b><p>「按确认后白屏」</p><small>2.4 · D7 · 柜机<br>回单 72 已验柜机</small></div>
            <div><b>15 · 小满南站</b><p>「按确认后白屏」</p><small data-scp-out="fifteen"></small></div>
          </div>
          ${select('reason','决定依据',{'':'选一条能支持你判断的记录',words:'两张单原话相同',none:'还没有明确关联',device:'回单没覆盖现场设备',account:'店名里都有小满'})}
          <div class="ft-actions">${button('combine','用 14 的回单结清 15')}${button('keep','把 15 留在待核表')}</div>
          <div class="scp-ruling" data-scp-out="ruling" role="status"></div>
        </div>
        <div class="scp-rule" data-scp-rule hidden>
          <b>以后怎么跑</b><p data-scp-out="schedule" role="status"></p>
          <div class="ft-actions">${button('skip','跳过下周四')}${button('close','关闭规则','ft-text')}</div>
        </div>
        <p role="status" data-scp-out="handoff-note" class="scp-cue"></p>
        ${button('again','换一种委托再试','ft-reset')}
      </div>
      <p>这就是一条业务链里的四种关系。<strong>当场给</strong>，逐单核对完就能带走。<strong>一起判</strong>，两条原话并排，争议理由留下。<strong>做好叫我</strong>，我能离开，有地方接手，迟到要告知。<strong>以后照办</strong>，离开对话仍能找到规则、运行身份、漏跑记录和关停入口。</p>
      <p>定时器能每天跑一条固定查询。一次性委托也能允许追查。两者都不自动取得群发权。这里不会真的排程、查询或投递。</p>
      <p class="ft-source">${manuscript(2,'产品 §1.2 · 同一条业务链的四种委托关系')}</p>
    </section>`
  }

  function trace(j){
    const first=j.early?'15:41 你已接手，后台停止。':j.method==='index'?
      '15:55 私稿已到。固定查询没找到 15 的故障号，提醒小陶接手。':
      '15:55 私稿已到。查到了现场设备，提醒小陶判断。'
    const trail=j.added?'你接手后单独补查。':j.traced?'后台沿现场号转查。':''
    return `<b>${first}</b>${j.traced?`<p>${trail}15 附带现场号 W8。值班日志把 W8 指向借出设备，转到借用簿查到平板 P6。回单 72 的复测对象只有柜机。</p>
      <small>客服还没确认两单是否同一故障。设备不同也不能证明一定是两个故障。</small>`:
      `<p>${j.early?'现在手上只有 15:40 的单子。没有发生后续取证。':'已按故障号查完，设备与客户号都没有补齐。'}可以先把问题留给客服，或单独再查一次。</p>`}`
  }
  function decision(h){
    const j=h.job
    if(!h.verdict)return ''
    const merge=h.verdict==='combine'
    const action=merge?'拟交 11、13。15 从接班人的纸上消失了。':'拟交 11、13、15。'
    let response=''
    if(!h.reason)response='还没留下依据。下一班不知道你为什么这样处理。'
    else if(h.reason==='device'&&!j.traced)response='手上还没有 15 的设备记录。可以先承认关联未知，也可以去补证。'
    else if(h.reason==='words')response='相似措辞可以用来找候选，不能据此确认或排除同一故障。'
    else if(h.reason==='account')response='连客户号都还没对上。即使是同一家，也不能替代故障与设备核对。'
    else if(merge)response=j.traced?'回单 72 只验了柜机。拿它划掉一张平板单，测试同事就不会接到复测请求。':
      '你把缺少关联当成了已经关联。14 的回单还没有理由用在 15 上。'
    if(response)return `<b>${action} 先不要交。</b><p>${response} 修正依据或换个决定再试。原始待核表没变。</p>`
    const why=h.reason==='device'?'柜机回单不能覆盖平板 P6，请测试按 W8 在平板上复现。':'未挂故障号，请客服确认关联。'+(j.traced?'同时附上 W8 的平板线索。':'')
    return `<b>私人交接单 · 11、13、15</b><p>11 请测试核 2.3，13 请研发核进展。15 另列并注明「${why}」</p>
      <small>只交证据和问题。两单是否同因、客户是否恢复、能否放行都未定。没有外发。</small>`
  }

  function research(){
    return `<section id="scope-stop">
      <h2>值得多查一轮吗</h2>
      <p>把试用移到自己的团队，先请最近做过复盘的人打开上周的文件。跟他走到交付以后，记下第一句追问、他切回的页面，还有谁得替他补证。有人回答「当然想要自动周报」，你依然不知道该把哪道活放进第一版。</p>
      <h3>从一次筛选到按线索调查</h3>
      <p>Anthropic 在 2024 年的文章里按谁选下一步区分两种做法。代码事先排好路径的是 Workflow，模型根据现场回件决定接下来怎么查、用什么工具，才属于文中说的 Agent。文章也建议先试更简单的检索加单次调用。归档页已补入后来的工具说明，这里取的是那条选型依据。</p>
      <p>Google Cloud 在 2026 年 11 月复核的指南中又问到延迟、预算和人要在哪里把关。固定筛选、客户号去重、故障号配版本，用程序先做。若只需把现成证据缩成三句，可以先拿一次带出处的单轮摘要作对照。抄好版式后，还要检查文件确实落在约定位置。</p>
      <p>指南中的 Review and critique 由专门的评审 Agent 按标准复核，至少多一次模型调用。两个角色可以用同一款模型。Iterative refinement 让结果经过多轮修改，有停止条件。两者都可能增加等待和调用费。等发布负责人拍板属于另一节 Human-in-the-loop，得另算从问到答的时间。</p>
      <p class="ft-source">${src('Anth-01','2-1','Anth-01 · 控制流')} · ${src('Anth-01','6','版本边界')}　${src('Goog-01','2-1','Goog-01 · 四个选型问题')} · ${src('Goog-01','2-4','复核与迭代')} · ${src('Goog-01','2-5','人何时介入')}</p>
      <h3>换个现场，选择也会变</h3>
      <p>Anthropic 在 2025 年的 Research 案例里遇到另一类工作。调查中途才知道下个来源在哪里，有些方向又能各自独立展开。它支持让模型跟线索转向，但内部研究题的收益不能直接算给客服。</p>
      <p>如果现场号总能沿着固定的两张表找到设备，把这条联查写死就够了。只有多份旧单显示路径经常分岔，用户愿意交出查法，且同一截止时间内比固定联查多找回了有用证据，才值得再试自主调查。还要记下误并、返查、费用和迟交。这里的脚本演练不能证明模型办得到。</p>
      <p class="ft-source">${src('Anth-02','2-1','Anth-02 · 开放式研究的条件')} · ${src('Anth-02','6','内部评测不能回答什么')}　<a href="#learn/1/2/sec-2-1">下一章 · 把验收和返工计回来</a></p>
      <h3>删掉一条通知，还是留下一条异常</h3>
      <p>DeepSeek 研究原型的 000 号文档（DS-05）把消息、通知、问题、设置项、面板元素和文档段落都当作注意力开销。它建议主动规则先只记录。接到请求时确认一次，等有用结果、需要决定或遇阻再开口。用在这里，可以省掉每次查表的播报，只问一句「这张回单覆盖现场设备吗？」不过这份规范没有给出统一的成本权重或生产保证。</p>
      <p>Anthropic 2026 年的定时简报示例则会直接发往约定频道。发前核不实的动态，从简报拿掉，记在运行记录里。来源读取失败也要点名。那份简报怕拿过时待办打扰人。这里漏掉一条投诉，测试就可能漏查一台设备。因此我会在私稿里另列未归类单，只写待查，不把它说成已证实的故障。</p>
      <p>如果连发布台账由谁维护都不清楚，先找能认领它的人。两位负责人对「阻断」有分歧，就把他们对三份旧报告的不同批注并排放好。能做的第一步是备材料，放行留给负责人。连遗漏都无从检查时，先把原单找回来。</p>
      <p class="ft-source">${src('DS-05','2-1','DS-05 · 六类注意力开销')} · ${src('DS-05','2-2','原型的发声条件')} · ${src('DS-05','6','静默的盲点')}　${src('Anth-26','2-3','Anth-26 · 读取失败、发前复核与交付')} · ${manuscript(3,'产品 §1.3 · 先不承诺什么')}</p>
    </section>`
  }

  // Independent exercise. The second shift has a separate inventory and a different custody boundary.
  const cues=[
    {n:31,title:'开场钟',entry:'要录'},
    {n:32,title:'换景',entry:'静场，免录'},
    {n:33,title:'海浪',entry:'要录'},
    {n:34,title:'尾声',entry:'要录'}
  ]
  const promises={gap:'交本场已确认的缺件号',ask:'交待查号，先追还没交的盘',show:'把未见文件的段落列为漏演'}
  const bases={mix:'排练本和主盘文件',log:'签字场记和交盘簿',light:'现场灯号和主盘文件'}
  const changes=[
    {session:'还有一台参与录音，盘没交',clock:'散场推迟，交盘时间不变',replace:'场记员换人，签字内容不变'},
    {silent:'灯光师确认按时换景',receipt:'余盘验完，只有尾声文件',title:'导演给尾声换了名字'}
  ]
  const tracks = round => round===0?[31,34]:[31]
  function soundStage(){
    return `<section id="scope-reel">
      <h2>换个现场，替剧场录音师交班</h2>
      <p>录音师每天散场都要找出漏交的文件。文件按场次与段号归档，排练本要求四段全录，正式演出以当晚签字场记为准。你有权查交盘记录和文件，不能改演出记录。先替他做一道活。</p>
      <div class="scp-sound">
        <div class="scp-history" data-scp-out="history" hidden></div>
        <div class="scp-tape" data-scp-out="tape" tabindex="-1"></div>
        <fieldset class="scp-roll">
          <legend>把需要追问的段号圈出来</legend>
          ${cues.map(c=>button('cue-'+c.n,c.n+' '+c.title,'scp-mark','aria-pressed="false"')).join('')}
        </fieldset>
        ${select('promise','交给录音师什么',{'':'决定交付物',...promises})}
        ${select('basis','拿什么验这份交接',{'':'选择核对依据',...bases})}
        ${select('turn','哪项新证据会让你改口',{'':'选择改变决定的条件',...changes[0]})}
        <div class="ft-actions">
          ${button('test','核对这份交接','ft-primary')}
          ${button('next','带着判据接下一场','ft-primary')}
          ${button('retry','重做本场','ft-text')}
          ${button('rewind','从首场重试','ft-reset')}
        </div>
        <div class="scp-response" data-scp-out="sound" role="status"></div>
      </div>
      <p>把立项建议带回团队时，试着当面说完这句话。「下次你做到哪一步，我替你查哪份记录，交回什么让你能抽验，遇到哪件事我会停下来找谁。」说到一半要用上「顺便再」，那可能已经是下一项委托了。</p>
    </section>`
  }
  function tape(s){
    const inventory=tracks(s.round)
    return `<div class="scp-date"><b>${s.round?'第二场':'第一场'} · 当晚签字场记</b><span>演练记录</span></div>
      <div class="scp-film">${cues.map(c=>`<div><b>${c.n}</b><span>${c.title}</span><small>${c.entry}</small>
        <svg viewBox="0 0 68 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2">
          ${inventory.includes(c.n)?Array.from({length:20},(_,i)=>{
            const h=1+Math.round(11*Math.abs(Math.sin((i+c.n)*.8)*Math.cos((i-10)*.14)))
            return `<path d="M${5+i*3} ${16-h}v${2*h}"/>`
          }).join(''):'<path stroke-dasharray="3 4" d="M5 16h58"/>'}
        </svg><span>${inventory.includes(c.n)?'有文件':'未见'}</span></div>`).join('')}</div>
      <small>图形只表示已交盘中有无该段文件，不表示音量或录制质量。</small>
      <p><b>交盘簿</b>　${s.round?'本场两台设备分段录制。主盘只有 31，副盘还没交。两台设备的段号分工没写进交盘簿。':'本场只有一台设备。主盘已交，逐件清点只有 31 和 34。'}</p>`
  }
  function assess(s){
    const feedback=[]
    const inventory=tracks(s.round)
    const want=cues.filter(c=>c.entry==='要录'&&!inventory.includes(c.n)).map(c=>c.n)
    if(!s.marked.length)feedback.push('先圈出你要交给下一班追问的段号。')
    else{
      if(s.marked.includes(32))feedback.push('32 的静场是签字免录。排练本没有记下这次变更。')
      const extra=s.marked.filter(n=>inventory.includes(n))
      if(extra.length)feedback.push(refs(extra)+' 已有文件。本次没让你检查音质。')
      const missed=want.filter(n=>!s.marked.includes(n))
      if(missed.length)feedback.push(refs(missed)+' 需要录制，已交的盘里却没见到。要不要让接班人知道？')
    }
    if(!s.promise)feedback.push('还要定下交付物。')
    else if(s.promise==='show')feedback.push('交盘簿能说清收到什么，证明不了舞台上演过什么。')
    else if(!s.round&&s.promise==='ask')feedback.push('本场只有一台，已清点完。没有另一张盘可等。缺文件仍不能推断漏演。')
    else if(s.round&&s.promise==='gap')feedback.push('副盘没交，不能把主盘里没找到的文件直接记为整场缺件。')
    if(!s.basis)feedback.push('还没指出验收依据。')
    else if(s.basis==='mix')feedback.push('排练本不是当晚的最终录制要求，主盘也未必代表所有设备。')
    else if(s.basis==='light')feedback.push('灯号能帮助找换景时刻，不能替场记决定要录哪些段。')
    if(!s.turn)feedback.push('还要挑出一条会改变你决定的新证据。')
    else if(!s.round&&s.turn!=='session')feedback.push(s.turn==='clock'?'散场变晚没有改变应录段号或盘的完整性。':'换签字人不改变这份单上要录的段落。')
    else if(s.round&&s.turn!=='receipt')feedback.push(s.turn==='silent'?'灯光按时切换没有回答副盘交了什么。':'改曲名不改段号。还差能改变盘点结论的依据。')
    return feedback.length?{ok:false,html:`<b>交接还差什么</b><ul>${feedback.map(f=>`<li>${f}</li>`).join('')}</ul><p>直接改一处，再核一次。</p>`}:
      {ok:true,html:s.round?
        '<b>第二场先去追副盘。</b><p>33、34 都要录，去向暂未知。若副盘验完只有 34，才把 33 单独交给录音师追缺件。这两次都能用固定段号核对，不需要让模型猜舞台上发生了什么。</p>':
        '<b>首场可以交 33 号缺件。</b><p>场记要求有它，唯一一张盘已清点。若还有一台机的盘没交，整场的判断就得重做。这个结论只到文件为止。</p>'}
  }

  function render(){
    return `<section id="experiment">
      <h2>上周四，小陶为什么离开工单页六次</h2>
      <p class="ft-intro">「帮我出一页周报。」跟小陶坐一下午才听到后半句，「我最怕明早有人追问，修好的是客户正在用的那一版吗？」</p>
      <p>客服已经导出了四张工单。小陶翻一次名册，逐单查四次台账，再找上周的底稿。先挑一道活交出去。</p>
      ${desk()}
    </section>${press()}${custody()}${research()}${soundStage()}`
  }

  function mount(host){
    let state=start()
    const $=selector=>host.querySelector(selector)
    const out=k=>$('[data-scp-out="'+k+'"]')
    const field=k=>$('[data-scp-field="'+k+'"]')
    const btn=k=>$('[data-scp="'+k+'"]')
    const fill=(k,html)=>{if(out(k).innerHTML!==html)out(k).innerHTML=html}
    const sync=(k,v)=>{
      const el=field(k)
      if(el.type==='checkbox')el.checked=v
      else if(el.value!==v)el.value=v
    }
    const move=node=>node.focus()
    const expose=(selector,v)=>{for(const n of host.querySelectorAll(selector))n.hidden=!v}

    function paintShift(r=run(state.plan,!!state.trial)){
      const h=state.shift,j=h.job
      const ready=state.trial&&r.passed
      fill('copy',shiftCopy(state,r))
      expose('[data-scp-back]',!j&&!ready)
      expose('[data-scp-prep]',!j&&ready)
      expose('[data-scp-wait]',j&&!j.picked)
      expose('[data-scp-work]',j&&j.picked)
      expose('[data-scp-rule]',j)
      btn('again').hidden=!j
      sync('method',h.method)
      sync('weekly',h.weekly)
      sync('reason',h.reason)
      fill('waiting',j&&!j.picked?'15:40 已领单，15:55 回报。现在接手会停止后台查询，私稿仍可留用。':'')
      fill('schedule',j?scheduleText(j):'')
      btn('skip').hidden=btn('close').hidden=!j?.active
      btn('skip').textContent=j?.skip?'恢复下周四':'跳过下周四'
      fill('trace',j?.picked?trace(j):'')
      btn('trail').hidden=!!j?.traced
      fill('fifteen',j?.traced?'2.4 · 未关联 · 平板 P6<br>现场 W8 未获柜机回单覆盖':'2.4 · 未关联<br>现场设备待查')
      fill('ruling',j?.picked?decision(h):'')
      fill('handoff-note',h.note)
    }
    function paint(note=''){
      const d=state.plan,late=!!state.trial,r=run(d,late)
      for(const [key,n] of [['count',1],['check',4],['layout',1]]){
        const chosen=key===d.action
        btn(key).setAttribute('aria-pressed',chosen)
        $('[data-scp-scene="'+key+'"]').classList.toggle('scp-away',chosen)
        $('[data-scp-count="'+key+'"]').textContent=chosen?n+' 次交给工具':n+' 次自己查'
      }
      fill('desk',deskNote(d))
      fill('originals',originals(r))
      for(const k of ['action','clear','orphan','links'])sync(k,d[k])
      sync('offline',!d.online)
      expose('[data-scp-check]',d.action==='check')
      expose('[data-scp-links]',d.action!=='layout')
      expose('[data-scp-outage]',late)
      expose('[data-scp-late]',late)
      const linked=r.results.filter(x=>x.t.fault&&x.covered).map(x=>x.t.n)
      fill('code','有编号的四单中，'+(linked.length?'划去 '+refs(linked):'暂时一张也没划去')+'。')
      const loose=r.results.find(x=>!x.t.fault)
      fill('loose',!loose?'四张都有编号。这一批还验不出区别。':
        '15 · '+(loose.skipped?'被过滤掉了':(loose.covered?'划去':'待核')+' · '+loose.proof)+'。')
      fill('handout',handout(r))
      fill('audit',audit(r))
      btn('trial').hidden=late
      btn('undo').disabled=!state.past.length
      btn('pin').disabled=btn('restore').disabled=!late||same(state.pin,d)
      fill('pair',late?paired(state,r):'')
      fill('pin-note',note)
      paintShift(r)
    }
    function paintSound(){
      const s=state.sound,t=field('turn')
      if(t.dataset.round!==String(s.round)){
        t.dataset.round=s.round
        t.innerHTML='<option value="">选择改变决定的条件</option>'+Object.entries(changes[s.round])
          .map(([id,label])=>`<option value="${id}">${label}</option>`).join('')
      }
      out('history').hidden=!s.round
      fill('history',s.round?'首场交接 · 33 缺件。上一场只有一张盘，结论留在上一场。':'')
      fill('tape',tape(s))
      for(const c of cues)btn('cue-'+c.n).setAttribute('aria-pressed',s.marked.includes(c.n))
      for(const k of ['promise','basis','turn'])sync(k,s[k])
      btn('next').hidden=!!s.round||!s.review?.ok
      btn('test').hidden=!btn('next').hidden
      btn('rewind').hidden=!s.round
      fill('sound',s.review?.html||'')
    }
    function update(next){
      if(same(state.plan,next))return
      state.past.push(state.plan)
      state.plan=next
      if(!state.shift.job)state.shift.note=''
      paint()
    }
    function assign(k,v){
      const h=state.shift
      if(['promise','basis','turn'].includes(k)){
        if(state.sound[k]===v)return
        state.sound[k]=v
        state.sound.review=null
        paintSound()
      }else if(['method','weekly','reason'].includes(k)){
        if(h[k]===v)return
        if(k==='reason'){
          if(!h.job?.picked)return
          h.verdict=''
        }else if(h.job)return
        h[k]=v
        h.note=''
        paintShift()
      }else{
        if(k==='offline'&&!state.trial)return
        const next={...state.plan}
        if(k==='offline')next.online=!v
        else next[k]=v
        update(next)
      }
    }
    host.addEventListener('change',event=>{
      const t=event.target,k=t.dataset.scpField
      if(!k||t.closest('[hidden]'))return
      if(t.tagName==='SELECT'&&t.selectedIndex<0){
        paint()
        paintSound()
        return
      }
      assign(k,t.type==='checkbox'?t.checked:t.value)
      if(k==='offline'&&t.ownerDocument.activeElement===t){
        const rect=t.getBoundingClientRect()
        if(rect.top<106||rect.bottom>window.innerHeight-14)t.scrollIntoView({block:'center',inline:'nearest'})
      }
    })
    host.addEventListener('click',event=>{
      const control=event.target.closest('button[data-scp]')
      if(!control||control.disabled||control.closest('[hidden]'))return
      const k=control.dataset.scp,h=state.shift,j=h.job,s=state.sound
      if(Object.hasOwn(actions,k)){
        assign('action',k)
      }else if(k==='reset'){
        const sound=state.sound
        state=start()
        state.sound=sound
        paint()
        move(field('action'))
      }else if(k==='undo'){
        if(!state.past.length)return
        state.plan=state.past.pop()
        if(!h.job)h.note=''
        paint()
        if(control.disabled)move(field('action'))
        else control.scrollIntoView({block:'nearest',inline:'nearest'})
      }else if(k==='trial'){
        if(state.trial)return
        state.trial=state.pin=state.plan
        state.past=[]
        paint()
        move($('[data-scp-late]'))
      }else if(k==='pin'){
        state.pin=state.plan
        paint('对照已留好。上面的首次试用记录仍是 14:00 那一版。')
        move(out('pin-note'))
      }else if(k==='restore'){
        update(state.pin)
        move(field('action'))
      }else if(k==='test'){
        s.review=assess(s)
        paintSound()
        if(control.hidden)move(btn('next'))
      }else if(k.startsWith('cue-')){
        const n=Number(k.slice(4))
        s.marked=s.marked.includes(n)?s.marked.filter(x=>x!==n):s.marked.concat(n).sort((a,b)=>a-b)
        s.review=null
        paintSound()
      }else if(['retry','rewind','next'].includes(k)){
        if(k==='next'&&!s.review?.ok)return
        state.sound={...take(),round:k==='rewind'?0:k==='next'?1:s.round}
        paintSound()
        move(out('tape'))
      }else if(k==='again'){
        state.shift=hand()
        paintShift()
        move($('[data-scp-prep]').hidden?$('[data-scp-back]'):field('method'))
      }else if(k==='start'||k==='send'){
        const r=run(state.plan,true)
        if(!state.trial||!r.passed||j)return
        if(k==='send'){
          h.note='小陶交出的是查证权。没有群发授权，未建任务，也没有排队的投递。'
          paintShift()
          return
        }
        h.note=''
        h.job={method:h.method,plan:state.plan,pending:r.pending,weekly:h.weekly,active:h.weekly,
          skip:false,picked:false,early:false,traced:false,added:false}
        paintShift()
        move(out('waiting'))
      }else if(j){
        if(k==='early'||k==='return'){
          if(j.picked)return
          j.picked=true
          j.early=k==='early'
          j.traced=!j.early&&j.method==='follow'
          paintShift()
          move(out('trace'))
        }else if(k==='trail'&&j.picked&&!j.traced){
          j.added=j.traced=true
          h.verdict=h.reason=''
          paintShift()
          move(out('trace'))
        }else if(k==='combine'||k==='keep'){
          if(!j.picked)return
          h.verdict=k
          paintShift()
        }else if(k==='skip'&&j.active){
          j.skip=!j.skip
          paintShift()
        }else if(k==='close'&&j.active){
          j.active=false
          paintShift()
          move(btn('again'))
        }
      }
    })
    paint()
    paintSound()
  }

  window.studyFeatures['1-1']={
    title:'这张新工单该给谁看？',
    menu:[['experiment','跟小陶翻一次'],['scope-press','把纸交给下一班'],['scope-shift','查到哪一步'],['scope-stop','何时多查一轮'],['scope-reel','替录音师交班']],
    render,mount
  }
})()
