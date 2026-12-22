;(()=>{
  'use strict'
  const menu=[
    ['experiment','接着查回复'],['wt-case','找出漏查的原因'],['wt-review','拆开留出题'],
    ['wt-evidence','原图怎么读'],['wt-birds','观鸟周报']
  ]
  const btn=(key,text,cls='',extra='')=>`<button type="button" data-wt="${key}"${cls?` class="${cls}"`:''}${extra?' '+extra:''}>${text}</button>`
  const main=(key,text)=>btn(key,text,'ft-primary')
  const reset=(key,text)=>btn(key,text,'ft-reset')
  const src=(id,label)=>`<a href="#source/${id}">${label}</a>`
  const here=(id,label)=>src('Anth-05/'+id,label)
  const fig=(i,label)=>`<button type="button" class="ft-text wt-original" data-exhibit="${i}" aria-haspopup="dialog">${label}<span aria-hidden="true"> ↗</span></button>`
  const fold=(id,label,content)=>`<details class="wt-fold" data-wt-fold="${id}"><summary>${label}</summary>${content}</details>`
  const opts=(list,now)=>Object.entries(list).map(([k,v])=>`<option value="${k}"${now===k?' selected':''}>${v}</option>`).join('')
  const pick=(key,label,list,now)=>`<label class="wt-select">${label}<select name="wt-${key}">${opts(list,now)}</select></label>`
  const code=t=>`<code>${t}</code>`
  const join=list=>list.join('、')
  const press=(key,text,picked,cls='')=>btn(key,text,cls,`aria-pressed="${picked}"`)

  // The first image draws one original post and a separate DM. Only this
  // teaching fixture treats the TS on row 1 as a root. No live Slack calls.
  const msg=[
    {who:'@jane.doe',place:'#dev',day:'1 月 15 日',text:'登录流程里发现了严重故障。'},
    {who:'@john.smith',place:'私信',day:'1 月 14 日',text:'第 123 号问题的报告可以审阅了。'}
  ]
  const fields={
    room:'#dev',person:'@jane.doe',day:'1 月 15 日',
    channel:'C1234567890',user:'U123456789',stamp:'TS 1705316445.123456',
    other:'@john.smith',dm:'TS 1705247738.234567'
  }
  const results={
    follow:['读到了 1 条回复','「复测通过，已恢复登录。」','可在交班簿中写明，原讨论中有人报告复测通过。'],
    empty:['读到了讨论串，回复 0 条','','这次确实没有回复。原帖只说发现故障，修复情况仍不明。'],
    refused:['读取未获准','','不知道有没有回复，也就不能报零或推断修复进度。']
  }
  const thread=()=>({format:null,costs:[],picks:[],brief:false,report:null,condition:'follow',archive:[]})
  const bill=s=>s.costs.reduce((sum,n)=>sum+n,0)
  const branchIcon=(i,state)=>`<svg viewBox="0 0 54 62" class="wt-thread-icon" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
    ${i===0?`<path d="M5 5h40a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H24L12 43v-8H9a4 4 0 0 1-4-4Z" fill="var(--sem-context-fill)"/>
      <path d="M19 13l-3 14m13-14-3 14M12 17h21m-22 6h21"/>
      <path d="M17 46v3q0 6 6 6h13" stroke-dasharray="${state?'none':'3 4'}"/>
      ${state==='follow'?'<path d="M33 50l5 5-5 5"/><circle cx="47" cy="55" r="4" fill="currentColor"/>':
        state==='refused'?'<path d="M41 50l10 10m0-10-10 10"/>':'<circle cx="46" cy="55" r="5"/>'}`:
      '<rect x="5" y="9" width="44" height="30" rx="4" fill="var(--sem-env-fill)"/><path d="M6 11l20 17 22-17M6 37l14-14m28 14L34 23"/>'}
    </svg>`
  function samples(){
    return `<figure class="wt-inbox">
      <div class="wt-topline"><b>搜索词　bug</b><span>89 条匹配 · 图中展开两条</span></div>
      ${msg.map((m,i)=>`<div class="wt-message">${branchIcon(i,false)}<div>
        <div class="wt-line"><strong>${m.place}　${m.who}</strong><span>${m.day}</span></div>
        <div>${m.text}</div></div></div>`).join('')}
      <figcaption>值班员从原图摘译的便签。搜索按时间倒序，两种格式查的是同一批消息。</figcaption>
    </figure>`
  }
  // Two sockets represent the fields the reader has actually selected. Their
  // shapes do not disclose whether the pair works until the reader tries it.
  function sockets(s){
    const ok=s.report&&s.report.kind==='got'
    return `<div class="wt-jack">
      <div class="wt-sockets">${[0,1].map(i=>`<div class="wt-socket${s.picks[i]?' wt-loaded':''}"><span>${i+1}</span>${s.picks[i]?code(fields[s.picks[i]]):'待取一项'}</div>`).join('')}</div>
      <div class="wt-cable" aria-hidden="true"><svg viewBox="0 0 72 100" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
        ${[25,75].map((y,i)=>`<path d="M0 ${y} C30 ${y} 24 50 49 50" vector-effect="non-scaling-stroke" ${s.picks[i]?'':'stroke-dasharray="4 4"'}/>`).join('')}
        <path d="M49 50H69" vector-effect="non-scaling-stroke"/>
      </svg></div>
      <div class="wt-destination">${branchIcon(0,ok&&s.report.condition)}<div><b>原帖回复</b><small>${ok?{follow:'读到 1 条',empty:'读到 0 条',refused:'未获准'}[s.report.condition]:'尚未读取'}</small></div></div>
    </div>`
  }
  function current(s){
    const detail=s.format==='long'
    const buttons=keys=>keys.map(k=>press('pin-'+k,fields[k],s.picks.includes(k),'wt-field')).join('')
    return `<div class="wt-current">
      <div class="wt-topline wt-land" tabindex="-1" data-wt-top><strong>${detail?'详细回件':'精简回件'}</strong>
        <span>搜索返回　${s.costs.length>1?s.costs.join(' ＋ ')+' ＝ ':''}<b>${bill(s)} Token</b></span>
      </div>
      <p class="wt-small">这里把回件拆成可选的标签。要看 Jane 原帖下的回复，从中选两项交给读回复工具。它需要频道号和原帖的时间标识，次序不限。再点可撤下。</p>
      <div class="wt-tags"><div><b>第一条</b>　登录流程</div>
        <div class="wt-grab">${buttons(detail?['room','channel','person','user','day','stamp']:['room','person','day'])}</div>
      </div>
      <div class="wt-tags"><div><b>第二条</b>　123 号报告${detail?' · 附件 bug-report-123.pdf':''}</div>
        <div class="wt-grab">${buttons(detail?['other','dm']:['other'])}</div>
      </div>
      <p class="wt-pick-note">${s.picks.length?'已选 '+s.picks.length+' 项。再点标签可以撤下。':'还没取标签。'}</p>
      ${sockets(s)}
      <div class="ft-actions wt-reads">
        ${main('read','用所选两项查回复')}${!detail?btn('extend','补查详细回件 · 加 206 Token'):''}
        ${btn('brief','只概括这两条','ft-text')}
      </div>
      ${s.brief?'<p class="wt-aside wt-land" tabindex="-1"><b>两条消息的摘要</b>　Jane 报告了登录故障。John 说 123 号报告可供审阅。单看两句话，不能确认两个问题是同一件事。</p>':''}
      <div data-wt-thread-result>${answer(s)}</div>
      ${s.archive.length?fold('past','回看本趟查回复的记录（'+s.archive.length+' 次）',s.archive.map((row,i)=>`<p><b>第 ${i+1} 次</b>　${row.cost} Token 的搜索回件<br>${row.labels||'未选标签'}<br>${row.title}。${row.description}</p>`).join('')):''}
      </div>`
  }
  function answer(s){
    const r=s.report
    return r?`<div class="wt-answer wt-land" data-wt-receipt tabindex="-1">
        <b>${r.title}</b>${r.quote?`<p class="wt-quote">${r.quote}</p>`:''}
        <p>${r.description}</p>
      </div>`:''
  }
  function probe(s){
    const has=k=>s.picks.includes(k)
    const fail=description=>({kind:'blocked',title:'停在核对参数这一步，未发出读取请求',description})
    if(s.picks.length<2){
      const what=s.picks.length?'只选了 '+fields[s.picks[0]]+' 一项。':'还没取标签。'
      const missing=[!has('channel')?'频道号':'',!has('stamp')?'原帖时间标识':''].filter(Boolean)
      return fail(what+'要交两项，当前还缺'+join(missing)+'。'+(s.format==='short'?'精简回件里没有这两种标识。':''))
    }
    if(has('dm')||has('other'))return fail('拿到了另一条私信的标签。这两条消息的出处不同，不能拿 John 的私信去查 Jane 原帖的回复。')
    if(s.format==='short')return fail('所选的'+join(s.picks.map(k=>({room:'频道名',person:'发言人',day:'日期'})[k]))+'可以用来认消息，但精简回件没给频道号和原帖时间标识。这里没查成，不能写成「回复 0 条」。')
    if(!has('channel')||!has('stamp')){
      const missing=[!has('channel')?'频道号':'',!has('stamp')?'原帖时间标识':''].filter(Boolean)
      const wrong=s.picks.map(k=>({person:'名字指向发言人',user:'U 开头的是用户号',day:'短日期不能定位一条消息',room:'#dev 是频道名'})[k]).filter(Boolean)
      return fail((wrong.length?wrong.join('，')+'。':'')+'还缺'+join(missing)+'。请从第一条回件里找。')
    }
    const [title,quote,description]=results[s.condition]
    return {kind:'got',title,quote,description}
  }
  function expense(s,old){
    if(!s.format)return ''
    return `<figure class="wt-expense">
      <div class="wt-line"><b>只计搜索回件</b><span>单位　Token</span></div>
      ${[[s,'这趟'],...(old?[[old,'上趟']]:[])].map(([entry,label])=>`<div class="wt-costrow">
        <span>${label}</span><div class="wt-meter" aria-hidden="true">${entry.costs.map(n=>`<i class="wt-meter-${n}" style="width:${n/278*100}%"></i>`).join('')}</div>
        <b>${entry.costs.length===2?'72＋206＝':''}${bill(entry)}</b></div>`).join('')}
      <figcaption>细纹是精简回件，实心是详细回件。上一趟与这趟各自起算。补查假设同一批结果不变。请求、回复正文及等待另计。</figcaption>
      ${old?`<p class="wt-small">上趟结束时，${old.ending}。${bill(s)===bill(old)?'两趟的搜索返回量相同。':'这趟在搜索返回上'+(bill(s)>bill(old)?'多用':'少用')+Math.abs(bill(s)-bill(old))+' Token。'}</p>`:''}
    </figure>`
  }
  function threadIntro(){
    return `<section id="experiment">
      <h2>Jane 报了登录故障。后来有人说修好了吗？</h2>
      <p class="ft-intro">同事给你两条 Slack 摘录。只做摘要，可以照着便签说。今晚要交班，他想知道 <strong>Jane 那条消息下面</strong>有没有人回报修复。你让助手先拿哪份搜索结果？</p>
      ${samples()}
      <div class="ft-actions wt-launch">
        ${btn('short','先取精简 · 72 Token')}${btn('long','先取详细 · 206 Token')}
      </div>
      <p class="ft-note">换格式开新一趟，保留上趟用量。原文给了搜索结果和这两个数字。后续委托、读回复工具和回信是本站模拟。全页只在本地推演，不访问账号。</p>
      <div data-wt-board></div>
      <div data-wt-switch hidden>
        <p><b>下次读取用什么条件？</b></p>
        ${pick('reply','下一次读原帖时',{follow:'讨论里有人跟进',empty:'讨论里还没人回',refused:'这位助手没有查看许可'},'follow')}
        <p class="wt-small" data-wt-switchline>更改情况后要重新查，已经收到的回件不变。</p>
        ${btn('again','用这两项再查一次')}
      </div>
      <div class="wt-live" data-wt-thread-msg role="status" aria-atomic="true"></div>
      <div class="ft-actions wt-safety" hidden data-wt-history>${btn('undo','撤销一步','ft-text')}${reset('restart','清空搜索演练')}</div>
      <div data-wt-expense></div>
      ${fold('identifiers','核对原图里的字段和数字',`
        <p>原文第 184–203 行用 <code>response_format</code> 讲两种格式。实际配图写作 <code>responseFormat</code>。详细图列出频道号、发言人编号、完整时间和 <code>TS</code>，精简图只列易读的文字。两张图都有省略号。206 和 72 是作者标给这两个示例的数，不能据此给任意 89 条消息估价。</p>
        <p>正文说查回复要有 <code>thread_ts</code>。图里只印了 <code>TS</code>，没有说明每条都是原帖。演练特意约定第一条就是原帖，取它的 TS 作为讨论串标识。碰到一条跟帖，还得另找它所属的原帖。</p>
        <p>甚至不宜拿钟面时间倒推图中的 TS。若把第一条的整数部分 1705316445 当作 Unix 秒，换算为 2024 年 1 月 15 日 11:00:45 UTC，图里却写着 10:30:45 UTC。这里按图取标识。</p>
        <div class="wt-figs">${fig(3,'详细原图')}${fig(4,'精简原图')}</div>
      `)}
      <p class="ft-source">${here('s2-3','原文的五条设计原则')}　${here('s3-1','两次返回的计量范围')}　<a href="#learn/0/4/sec-4-4">全景 §4.4 · 怎样留着查回原件的路</a></p>
    </section>`
  }

  // The evaluator below runs only on the small notice archive printed in
  // the exercise. Expected deliveries are stored independently of the search.
  const notices=[
    ['灯影','北','2024-12-20','D17','柳门'],
    ['松风','西','2025-03-02','S08','竹门'],
    ['春潮','东','2025-05-08','C41','云门'],
    ['春潮','东','2024-05-02','C29','水门'],
    ['纸城','西','2025-06-30','Z19','风门'],
    ['纸城','北','2024-11-13','Z12','梅门'],
    ['飞白','南','2023-10-01','F07','石门']
  ].map(([name,hall,date,ref,door])=>({name,hall,date,ref,door}))
  const dev=[
    {name:'灯影',hall:'北',expected:['D17','柳门']},
    {name:'松风',hall:'西',expected:['S08','竹门']}
  ]
  const held=[
    {name:'春潮',hall:'东',year:'2024',expected:['C29','水门']},
    {name:'纸城',hall:'北',expected:['Z12','梅门']},
    {name:'飞白',hall:'南',expected:['F07','石门']}
  ]
  const years={
    auto:'沿用原型的检索词',
    strip:'总是去掉年份',
    given:'只用委托写明的年份'
  }
  const modes={
    one:'只给第一条',
    more:'附下一页入口',
    hall:'按馆连原文一起查'
  }
  const checks={
    goal:'核对通告号和入口',
    hit:'搜到同名展就算过',
    steps:'答对且必须先搜再读'
  }
  const initial={year:'auto',mode:'one'}
  const label=p=>years[p.year]+' · '+modes[p.mode]
  const identical=(p,q)=>p.year===q.year&&p.mode===q.mode
  const prompt=t=>t.hall+'馆《'+t.name+'》'+(t.year?' '+t.year+' 年':'')+'，请报通告号和入口。'
  function execute(t,plan){
    const year=plan.year==='strip'?'':(t.year||(plan.year==='auto'?'2025':''))
    const query=t.name+(year?' '+year:'')
    const together=plan.mode==='hall'
    const actions=[]
    let item=null
    const filtered=notices.filter(n=>n.name===t.name&&(!year||n.date.slice(0,4)===year)&&(!together||n.hall===t.hall))
      .sort((a,b)=>b.date.localeCompare(a.date))
    const asHit=n=>n.ref+'　'+n.hall+'馆《'+n.name+'》 '+n.date
    if(together){
      item=filtered[0]
      actions.push([`notice_find(query="${query}", hall="${t.hall}")`,item?asHit(item)+'　原文入口「'+item.door+'」':'无匹配'])
    }else{
      let page=0
      do{
        const n=filtered[page]
        const hasMore=plan.mode==='more'&&filtered.length>page+1
        actions.push([`notice_search(query="${query}", page=${page+1})`,n?asHit(n)+(hasMore?'　续查 page='+(page+2):plan.mode==='more'?'　已到末页':''):'无匹配'])
        if(n&&n.hall===t.hall){
          item=notices.find(row=>row.ref===n.ref)
          actions.push([`notice_read(ref="${n.ref}")`,'入口「'+item.door+'」'])
          break
        }
        if(!hasMore)break
        page++
      }while(page<filtered.length)
    }
    const right=!!item&&item.ref===t.expected[0]&&item.door===t.expected[1]
    const submission=item?item.ref+' · '+item.door:'未找到对应通告'
    const diag=right?'通告号和入口都与馆方留存的一致。'
      :!filtered.length&&year&&!t.year?'委托没限年份。查询却补了 '+year+'，排除了馆方那份 '+t.expected[0]+'。'
      :item&&t.year&&year!==t.year?'委托写了 '+t.year+'，实际调用却删了年份，拿回较新的 '+item.date.slice(0,4)+' 年通告。'
      :filtered[0]?.hall!==t.hall&&year&&!t.year?'搜到了别馆。即使翻完这次结果，补上的 '+year+' 也把目标通告挡在外面。'
      :'搜到同名展的另一座馆就停下了。下一条才是所问的馆，首条没有给续查入口。'
    return {t,actions,query,submission,diag,marks:{goal:right,hit:filtered.length>0,steps:right&&!together}}
  }
  const suite=(plan,set)=>set.map(t=>execute(t,plan))
  const tally=(rows,criterion='goal')=>rows.filter(row=>row.marks[criterion]).length
  const count=rows=>rows.reduce((n,r)=>n+r.actions.length,0)
  const version=(p,index)=>({plan:{...p},index,dev:suite(p,dev)})
  const vname=v=>v.index===0?'原型':'稿 '+v.index
  const briefRow=(r,which='goal')=>`<b>${r.marks[which]?'过':'未过'}</b>　${r.submission}`
  const publication=t=>t.expected.join(' · ')
  const trace=(r,title)=>`<div class="wt-transcript">
    <div class="wt-tracehead"><b>${title}</b><span>${r.actions.length} 次工具调用</span></div>
    <ol>${r.actions.map(([request,response])=>`<li><code>${request}</code><div><span>返回</span>　${response}</div></li>`).join('')}</ol>
    <div class="wt-submitted"><b>助手交班</b>　${r.submission}</div>
    <p>${r.diag}</p>
  </div>`
  function acceptance(r){
    return `<div class="wt-known"><b>馆方留存</b>　${publication(r.t)}</div>`
  }
  function archiveData(list){
    return `<div class="wt-stock">${notices.filter(n=>list.some(t=>t.name===n.name)).map(n=>`<div>
      <code>${n.ref}</code><span>${n.hall}馆《${n.name}》</span><span>${n.date}</span><strong>${n.door}</strong></div>`).join('')}</div>`
  }
  const freshLab=()=>({runs:[version(initial,0)],draft:{...initial},history:[],predictions:[],grade:'goal'})
  const latest=l=>l.runs.at(-1)
  const challenge=(l,keep)=>{
    // An exposed set remains exposed even if the reader resets the workbench.
    const v=latest(l)
    const round={name:vname(v),plan:{...v.plan},keep,rows:suite(v.plan,held)}
    l.predictions.push(round)
    return round
  }
  function planPreview(p){
    const detail=p.mode==='hall'?'传展名和馆，取符合条件的最新一份通告号与入口。':p.mode==='more'?'按展名搜，每页一条。若不是要找的馆，就沿下一页找，找到后再凭号读原文。':'按展名搜，只给第一条索引。馆名相符才凭号读原文，不符就停。'
    return `<b>编程助手拟改的说明</b><p>${years[p.year]}。${detail}</p>`
  }
  function devReport(l){
    const v=latest(l)
    const prev=l.runs.at(-2)
    return `<div class="wt-land wt-iteration" tabindex="-1" data-wt-dev-head>
      <strong>${vname(v)} · 开发题 ${tally(v.dev)}/2</strong><span>${count(v.dev)} 次调用 · 工具报错 0 次</span></div>
      <p class="wt-small">${label(v.plan)}</p>
      ${v.dev.map((r,i)=>fold('dev'+i,'《'+r.t.name+'》　'+(r.marks.goal?'核对相符':'没交对')+' · 打开调用记录',
        `<p>${prompt(r.t)}</p>${trace(r,vname(v))}${acceptance(r)}
        ${prev?trace(prev.dev[i],'上版 · '+vname(prev)):''}`)).join('')}
      ${prev?`<p class="wt-small">上版 ${vname(prev)} 用「${label(prev.plan)}」，答对 ${tally(prev.dev)}/2，用了 ${count(prev.dev)} 次调用。两版的原始入参和返回都留在上面。</p>`:''}
    `
  }
  function labStory(){
    return `<section id="wt-case">
      <h2>工具一次都没报错，为什么漏了这场展？</h2>
      <p>接下来，你是改工具的人。2025 年 9 月，展馆临时调整入口。夜班要查展览通告，交出<strong>通告号和入口</strong>。指定了馆和年份就按它们查。没指定年份，取这座馆最近的一版。</p>
      <div class="wt-original-run">
        <div><b>夜班</b>　${prompt(dev[0])}</div>
        <div><b>助手</b>　我查过了，没找到对应通告。</div>
        <div><b>馆方</b>　我们手里有一份，编号 D17。</div>
      </div>
      <p>先掀开《灯影》的调用记录。用户原话和实际送出去的检索词，差了什么？</p>
      <div class="wt-lab">
        <div data-wt-dev>${devReport(freshLab())}</div>
        ${fold('source-dev','查开发题用的两份通告',archiveData(dev))}
        <h3>给编程助手一份修改意见</h3>
        <p>它提出两处可以动手的地方。试着只改一项，先保留另一项。原型用过的检索词，可在上面的记录里查。改完要重跑，才会产生新回件。</p>
        <div class="wt-split">
          ${pick('year','怎样写搜索词',years,initial.year)}
          ${pick('mode','工具怎样给结果',modes,initial.mode)}
        </div>
        <div class="wt-preview" data-wt-preview>${planPreview(initial)}</div>
        <div class="ft-actions">
          ${main('run','用这版重跑开发题')}${btn('draft-back','撤销上次修改','ft-text','disabled')}${btn('go-exam','去核留出题','ft-text')}
        </div>
        <div class="wt-live" role="status" aria-atomic="true" data-wt-dev-msg></div>
        <div data-wt-versions></div>
      </div>
      <p class="ft-note">展览、通告和助手都是本站模拟。每道题从空记录开始，索引按展名和可选的年份精确筛选，按日期从新到旧。助手照所选说明执行，不随机猜。空结果或搜错馆都算一次正常返回。这里只统计模型看到的工具调用，没有实测 Token 或耗时。</p>
      <p>原文把工具看成确定的程序与可能采取不同策略的 Agent 之间的约定。一句“今天要带伞吗”，它可以先问地点，也可能直接答，或去查天气。写工具时要为几种合理的做法都留出余地。</p>
      ${fold('real-year','这个漏查的故事从哪儿来？',`
        <p>第 126–130 行写到，Anthropic 刚推出网页搜索时，Claude 会给查询多添一个 <code>2025</code>，结果偏向那一年。团队改了工具说明来纠正。原文没给原查询和修订句，也没报改前改后的分数。展馆里把年份当硬筛选，是为了让这个差别可以复查。</p>
        <p>助手自己的解释常常没说全。作者建议把反馈和实际请求、返回摆在一起。若参数错误集中出现，先查说明和例子。若同一请求反复出现，看看分页和返回上限。这里的两个改法都只是待检验的猜想。</p>
      `)}
      <p class="ft-source">${here('s2-1','为什么同题会有不同走法')}　${here('s2-2','从原型到核对原始调用')}　<a href="#learn/1/10/sec-10-5">产品 §10.5 · 追到第一处偏差</a></p>
    </section>`
  }

  const position=keep=>keep?'先同意换用':'先暂缓换用'
  function diffList(origin,rows,key){
    const what=(a,b)=>rows.filter((r,i)=>origin[i].marks[key]===a&&r.marks[key]===b).map(r=>'《'+r.t.name+'》')
    const won=what(false,true),lost=what(true,false)
    return (won.length?'新通过 '+join(won):'没有新通过的题')+'。'+(lost.length?'原来能过、这次没过的有 '+join(lost):'原来通过的题没有掉下来')+'。'
  }
  function panelNote(l){
    const v=latest(l)
    const first=l.predictions.length===0
    const changed=!identical(v.plan,l.draft)
    return `<strong>${first?'三张留出题还没拆开':'题目已经见过，再跑属于复验'}</strong>
      <p>最近跑过的${vname(v)}　${label(v.plan)}。开发题 ${tally(v.dev)}/2。</p>
      ${changed?'<p class="wt-caution">刚改的草稿还没跑。先回去试开发题，或撤掉这次修改。</p>':''}`
  }
  const positionRow=(run,i)=>`<div class="wt-history-row">
    <b>${i?'复验 '+i:'首次开题'} · ${run.name}</b>
    <span>${label(run.plan)}</span>
    <span>${position(run.keep)}。实际交对 ${tally(run.rows)}/3，调用 ${count(run.rows)} 次。</span>
    <span>${run.rows.map(r=>'《'+r.t.name+'》'+(r.marks.goal?'相符':'不符')).join('，')}。</span>
  </div>`
  function resume(l,origin){
    const latestRun=l.predictions.at(-1)
    const i=l.predictions.length-1
    const old=origin
    const now=latestRun.rows
    const total=tally(now)
    const prior=i>0?l.predictions.at(-2):null
    const verdict=total===held.length?
      '三张通告都交对，可以继续扩大试用。只有三题，还不能断定换个年份、展名或模型也稳。':
      '还有通告没交对。先展开下面的记录，再决定是改年份还是改工具给的检索范围。'
    return `<div class="wt-land" data-wt-review-head tabindex="-1">
        <h3>${i?'复验 '+i:'首次开题'} · ${latestRun.name} 交对 ${total}/3</h3>
        <div>${position(latestRun.keep)}。这次验的是「${label(latestRun.plan)}」。</div>
      </div>
      <div class="wt-results">
        <div class="wt-grid-head"><b>展名</b><b>原型</b><b>本次提交</b></div>
        ${now.map((r,j)=>`<div class="wt-grid-row">
            <strong>${r.t.name}</strong>${[old[j],r].map(x=>`<div class="wt-answercell${x.marks.goal?' wt-ok':''}"><span>${x.marks.goal?'相符':'不符'}</span>${x.submission}</div>`).join('')}
          </div>`).join('')}
        <div class="wt-grid-foot"><span>交对</span><b>${tally(old)}/3</b><b>${total}/3</b></div>
        <div class="wt-grid-foot"><span>调用</span><span>${count(old)} 次</span><span>${count(now)} 次</span></div>
      </div>
      <p>按馆方留存的通告号和入口核对。${diffList(old,now,'goal')}${verdict}</p>
      ${prior?`<p class="wt-small">和上一趟「${label(prior.plan)}」比，${diffList(prior.rows,now,'goal')}</p>`:''}
      ${now.map((r,j)=>fold('held'+j,prompt(r.t),
        `${acceptance(r)}${trace(r,'本次提交 · '+latestRun.name)}${trace(old[j],'原型')}${archiveData([r.t])}`)).join('')}
      <p class="wt-note wt-small">向模型提供的两套工具都没有抛出错误。合并查仍要在后台检索和取原文，对外只记一次调用。</p>
      ${fold('log','逐次核对开题与复验记录',l.predictions.map(positionRow).join(''))}`
  }
  function regrade(l){
    const run=l.predictions.at(-1)
    const rows=run.rows
    const key=l.grade
    const misses=rows.filter(r=>r.marks[key]!==r.marks.goal)
    return `<div class="wt-line"><strong>判过 ${tally(rows,key)}/3</strong><span>实际交对 ${tally(rows)}/3</span></div>
      ${rows.map(r=>`<div class="wt-grade-row"><b>${r.t.name}</b><span>${briefRow(r,key)}</span><span>${r.marks[key]===r.marks.goal?'与交付相符':r.marks[key]?'误收':'误退'}</span></div>`).join('')}
      <p>${misses.length?
        join(misses.map(r=>'《'+r.t.name+'》'))+(key==='hit'?'搜到了同名展，实际没交对通告号和入口。这个判法只验了第一步。':'在一次调用里就给出了正确通告和入口。硬要两步会退掉这些有效答复。'):
        key==='goal'?'逐一核馆方的通告号与入口，允许不同的查法。这里不需要逐字比对整句话。':
        key==='hit'?'这次碰巧没有误收。试着把接到的明确年份也抹去，检查同名展能不能代表所问的那一期。':
        '这次没有误退。试试按馆合并查询，回来的两项都一样时，判卷器还认吗？'}</p>
      <p class="wt-small">只对这张回执里的${run.name}重判。没有发起新查询，不改变开题时的交付记录。</p>`
  }
  function reviewStory(){
    return `<section id="wt-review">
      <h2>另外三张委托，敢交给新版吗？</h2>
      <p>上两题，编程助手已经读过原始调用和馆方的答案。把另外三题留到定稿后再用，这就是<strong>留出测试</strong>。先签一份意见。两种意见都会让原型和最近跑过的版本各答同样三题，逐题对照。</p>
      <div class="wt-judge">
        <div class="wt-sealed" data-wt-sealed>${panelNote(freshLab())}</div>
        <div class="ft-actions">
          ${main('accept','同意换用，核三题')}${btn('reject','暂缓换用，核三题')}${btn('return-dev','回去改稿','ft-text')}
        </div>
        <div class="wt-live" role="status" aria-atomic="true" data-wt-review-msg></div>
        <p class="wt-small" data-wt-carried></p>
        <div data-wt-reports></div>
        <div data-wt-grader hidden>
          <h3>不改一次调用，只换判卷器</h3>
          ${pick('grade','怎样给最近一次交卷打分',checks,'goal')}
          <div class="wt-grade" data-wt-grade role="status" aria-atomic="true"></div>
        </div>
        <div class="ft-actions">${btn('revise','再试一种写法','ft-text','hidden')}${reset('reset-lab','重置展馆实验')}</div>
        <p class="wt-small">重置会还原原型、清掉改稿与复验，保留首次开题的回执。看过的三题，不能再当作没见过。实际改工具时，还要另留一批新题。</p>
      </div>
      <h3>换成同事真的会交给你的工作</h3>
      <p>原文第 92–108 行给了三组强弱对照。只给助手一个邮箱让它安排会议，测不出它能否找对 Jane、带上上次的项目纪要、订好会议室。找到 9182 号客户的购买日志，还要查清一次购买怎么扣了三次、还有谁受影响。找到 Sarah Chen 的取消申请，也离解释她为何离开、给出挽留建议和风险判断差了一截。</p>
      <p>先让一位同事试用能跑的小原型。把真实委托里的消歧、关联和交付要求放回题目。每题另开一次会话，让模型与工具轮流工作。用可复查的结果判卷。要验数字或编号，可以精确核对。要验挽留建议，给评审明确依据，别让同义改写或一个标点决定成败。</p>
      <p>再让编程助手读获准使用、去掉敏感信息的开发记录，提出工具实现和说明的修改。对照同一批工作，除了完成率，一起记<strong>单次调用和整个任务各花多久、调用多少次、消耗多少 Token、报了几次错</strong>。如果旧题会了，新题却退步，这次改法就得再查。</p>
      <p class="ft-source">${here('s2-2','原型、评测与协同改进')}　${here('s6','原文没给出的条件')}　${fig(0,'Gmail 流程示意图')}</p>
    </section>`
  }
  function pairedBars(){
    const pair=(name,a,b)=>`<div class="wt-pair">
      <div class="wt-line"><strong>${name}</strong><b>相差 ${(b-a).toFixed(1)} 个百分点</b></div>
      ${[a,b].map((n,i)=>`<div class="wt-bar"><span>${i?'Claude 优化':'人工编写'}</span><div aria-hidden="true"><i class="${i?'wt-optimized':''}" style="width:${n}%"></i></div><b>${n.toFixed(1)}%</b></div>`).join('')}
    </div>`
    return `<figure class="wt-accuracy">
      <div class="wt-line"><b>内部留出集 · 准确率</b><span>共同刻度 0–100%</span></div>
      ${pair('Slack',67.4,80.1)}${pair('Asana',79.6,85.7)}
      <figcaption>照原文第 86、120 行的两张图重绘。每对各自比较人工编写和 Claude 优化过的 MCP 服务。中线是 50%。</figcaption>
      <div class="wt-figs">${fig(1,'Slack 原图')}${fig(2,'Asana 原图')}</div>
    </figure>`
  }
  function article(){
    return `<section id="wt-evidence">
      <h2>这两组涨分，能说明工具变快了吗？</h2>
      <p>2025 年 9 月 11 日，Anthropic 公开了他们与 Claude Code 一起改工具的经验。MCP 是用来接入工具等资源的协议。团队在内部工作区用真实项目、文件和消息设计任务，反复分析调用记录，最后在留出的题目上看到下面的差距。</p>
      ${pairedBars()}
      <p>两组都提高了准确率。题量、重复次数、置信区间、耗时和 Token 对照都没给，不能把两组平均成全公司收益。也看不出哪次修改贡献了多少。开头那张 Gmail 流程图虽有 <strong>17/20、85.0%、平均 15.77 秒</strong>，却是另一件事，不能拿 20 当这两张图的分母。</p>
      <p class="ft-source">${here('s3-1','数字逐一核对')}　${here('s3-2','八件附件索引')}　${here('s5','工程测量方法')}</p>
      <h3>改哪一处，先找哪种证据</h3>
      <p>原文提出五条设计原则。假如夜班交来的记录只有一句“没找到”，我会沿下面五处查。到底该补说明、改实现，还是换一种入口，要看第一处偏差在哪里。</p>
      <dl class="wt-principles">
        <div><dt>选对入口</dt><dd>找一个联系人却要读完整本通讯录，先给按名搜索。原文还把查人、找空闲、建日程合到 <code>schedule_event</code>，把查客户、交易、笔记合成一次读客户近况。经常连用的步骤值得试着合并。若只是找空闲，不能顺手替人建会议。</dd></div>
        <div><dt>分清名字</dt><dd>同样叫 search，去 Asana 还是 Jira，查项目还是查人？<code>asana_users_search</code> 把服务、对象和动作写出来。加在前面或后面，各模型的表现会变，作者没有给出通用赢家。</dd></div>
        <div><dt>留下可用的字段</dt><dd>人名、文件类型有助于选对对象，简短编号也能省掉抄写长串字符的麻烦。要接着操作，就让简号能找回原件。像上面的讨论串一样，决定删什么之前，先看下一次请求缺不得什么。</dd></div>
        <div><dt>让截断看得见</dt><dd>Claude Code 在这篇文章里默认把一次工具返回限制到 25,000 Token。可以筛选、分页、限定范围。还要明说截到哪里，如何继续。这个历史默认值并不是别的产品该照搬的预算。</dd></div>
        <div><dt>把说明写给新同事</dt><dd>把含糊的 <code>user</code> 写清为 <code>user_id</code>，说明从哪里拿，程序再检查格式。作者另引 Sonnet 3.5 在 SWE-bench Verified 上打磨工具描述的经验。它和上面两组留出测试分属不同案例。</dd></div>
      </dl>
      ${fold('stripe','原图只列了三笔，怎么算出总收入？',`
        <p>Stripe 示例要求最多取 5,000 笔，实际匹配 2,847 笔，只列前 3 行。可见的 5,200、3,100、3,100 美元合计 11,400 美元。全量汇总另报 458,291 美元，覆盖 2024 年 1 月 1–15 日。汇总可以回答总收入，不能代替第 4 笔的明细。</p>
        <p>工具给出按收款方、金额区间、页码续查的建议。还有个值得查的细节，翻页示例里出现了 <code>query</code> 占位符，最初请求却没传这个字段。给出建议后，最好照原条件再试一遍。</p>
        ${fig(5,'Stripe 截断原图')}`)}
      ${fold('asana','填了邮箱，422 能证明没有这个人吗？',`
        <p>Asana 示例把邮箱填进了 <code>userId</code>。旧报错已在 <code>details.field</code> 指明字段，也给了 422 和无效值。改版又举出两个数字 ID 的例子，提示先用 <code>user_search()</code> 查编号。仅凭这次报错不能断定没有此人，两个示例也不能推出所有编号的固定长度。</p>
        <p>两版还换了 JSON 与 Markdown。哪项变化对结果有多大影响，要拆开试。原文同样建议按任务实测 XML、JSON 和 Markdown。对外说明可以提示字段格式，别把无权查看的记录写进报错。</p>
        <div class="wt-figs">${fig(6,'原来的报错')}${fig(7,'改过的报错')}</div>`)}
      <p class="ft-source">${here('s2-3','原件第 146–237 行的例子')}　<a href="#learn/2/3/sec-3-1">工程 §3.1 · 一次错误调用</a></p>
      <h3>今天还会把几个操作合成一个吗？</h3>
      <p>2026 年 12 月重读，有两条建议值得放在一起。2025 年这篇主张从少数影响大的流程起步。两步常常连着用，才是考虑把它们合并的另一个理由。到 2026 年 12 月，Anthropic 也指出，专用工具可能把后来才想到的做法挡在门外，建议试试 Shell 或 SQL，保留负责强制限制或经测试确实有用的专用工具。OpenAI 在同年 2 月介绍了让模型按需读 Skill、在受控环境里组合操作的另一条路。</p>
      <p>我会给展馆再加一道题，要求对照两馆三年的入口变迁。若一次只取最新一份的工具答不了，先试保留按馆查单，同时让有权的助手按年检索。若只是工具太多找不到，可对读 Tool Search 的按需加载。若是复杂参数老填错，则试写调用示例。这两项都要算上额外成本。</p>
      <p>真实模型还可能同题多次走出不同路径。Anthropic 的评测文章把一次试做叫作一次 trial。连续试几次，至少一次成功和每次都成功是不同的要求。夜班每次都得指对门，我会固定资料、模型与权限，换展名和问法，重复测每次的交付。能比原型少几次调用，却开始错报旧入口，就先不换。</p>
      <p class="ft-source">${src('Anth-21/s2','Anth-21 · 专用工具的限制')}　${src('OAI-03/s2','OAI-03 · Shell 与 Skill')}　${src('Anth-06/experiment','Anth-06 · 工具发现与调用')}　${src('Anth-12/s2','Anth-12 · 多次试做')}　${here('s9','重读与对照')}</p>
    </section>`
  }

  // The same first three lines can lead to three different decisions.
  const census=[['N11','夜鹭'],['N12','池鹭'],['N13','苍鹭'],['N14','白鹭'],['N15','白鹭']]
  const routeNames={
    shown:'只按眼前明细交班',tally:'直接采用全量小计',page:'顺着这次查询翻页',id:'先把站名换成站号'
  }
  const cases={
    partial:{name:'甲',target:'page',proof:'scope',shift:1,next:'total',
      changes:['补进南滩上周的白鹭小计','补进北滩上周的白鹭小计','补进北滩本周的白鹭小计'],
      flip:'换站或换周都答不了原问题。若拿到同站同周、按报告去重的白鹭小计，交份数就不必再翻页。'},
    total:{name:'乙',target:'tally',proof:'breakdown',shift:2,next:'detail',
      changes:['请把份数写成中文','要在报告上补上站名','还要列出每份白鹭报告的编号'],
      flip:'写法和站名不影响份数。小计没有报告号，若要列出编号，才须另取明细。'},
    detail:{name:'丙',target:'page',proof:'scope',shift:0,next:'total',
      changes:['只报份数，不用列编号','把当前小计再核算一次','先写站名，再列全部编号'],
      flip:'取消编号要求，已有小计就够了。改顺序或再次确认数字，都找不回哪几份是白鹭。'},
    invalid:{name:'丁',target:'id',proof:'status',shift:2,next:'partial',
      changes:['把页长从 3 改成 5','改为只请求鸟种小计','换成有效站号，再收一次首批明细'],
      flip:'站号没通过校验，改页长、换返回格式都不会让本次请求生效。先改输入，再看有多少可用记录。'}
  }
  const freshBird=(key='partial')=>({key,proof:'',action:'',choice:'',signed:false,history:[]})
  const listBird=page=>page.map(([n,b])=>n+' '+b).join('、')
  const egrets=page=>page.filter(([,b])=>b==='白鹭')
  const birdRows=s=>{
    const invalid=s.key==='invalid'
    const counted=s.key==='detail'||s.key==='total'
    const visible=invalid?[]:census.slice(0,3)
    return [
      ['request','助手提交',`station_id = ${invalid?'北滩':'N7'}　上周`],
      ['status','工具返回',invalid?'422 · 站号格式错误。请先用站名查编号。':'查询成功 · 北滩站 N7'],
      ['scope','明细范围',invalid?'没有明细':`第 1–${visible.length} 份，共 ${census.length} 份，有下一页`],
      ['species','眼前明细',visible.length?listBird(visible):'无'],
      ['breakdown','后台小计',counted?`北滩 · 上周 · 全部 ${census.length} 份中，白鹭 ${egrets(census).length} 份`:'未提供鸟种小计']
    ]
  }
  const requisition=k=>'北滩上周有几份白鹭报告？'+(k==='detail'?'把每份的编号也给我。':'只报份数。')
  const lineName=s=>birdRows(s).find(([k])=>k===s.proof)?.[1]
  const birdSub=(s,caseInfo)=>s.action===caseInfo.target&&s.proof===caseInfo.proof&&s.choice===String(caseInfo.shift)
  function birdEffect(s){
    const details=s.key==='detail'
    const invalid=s.key==='invalid'
    if(s.action==='id')return invalid?'按站名查到北滩是 N7。拿到的是站号，仍要用它重新查询。':'再按站名查，还是 N7。原请求已经认出了北滩，这一步不会多出一份报告。'
    if(invalid)return s.action==='page'?'没有成功的第一页，无法沿它续查。':'这次查询被退回，没有可计数的结果。空回件不能证明观察为零。'
    if(s.action==='shown')return '只数这三行得 0。另两份没看见，这个零不能代表上周。'
    if(s.action==='tally'){
      if(s.key==='partial')return '回件只给出全站报告份数，没说其中有几份白鹭。'
      return '同站同周的后台小计为 '+egrets(census).length+' 份。'+(details?'数字对了，编号还交不出。':'无需补查。')
    }
    const got=census.slice(3)
    return '第 2 页读到 '+listBird(got)+'。合并两页，白鹭 '+egrets(census).length+' 份。'+(s.key==='total'?'数字没错。委托只问份数，已有同口径小计，这次补查可以省。':'')
  }
  function birdSign(s){
    if(!s.signed)return ''
    const item=cases[s.key]
    if(!s.proof||!s.action||s.choice==='')return '<p>先引一行回件，选处理方式和足以改判的条件，三项填齐再核对。</p>'
    const proof=s.proof===item.proof
    const proofMsg={
      partial:'要证明还有材料没读完，看返回覆盖了几份。前三行的鸟名不能说明还有没有下一页。',
      detail:'小计能答份数。要证明能继续查到缺的编号，得看明细覆盖范围和下一页入口。',
      total:'只有后台小计同时给了站点、周次、统计范围和白鹭份数。',
      invalid:'只有工具回报的格式错误能确认校验失败。无明细也可能来自一次确实没匹配的查询。'
    }
    const pass=birdSub(s,item)
    if(!pass){
      const changed=s.choice===String(item.shift)
      const ask={
        partial:'替换前后，材料覆盖的站和周次还对应这次请求吗？',
        total:'委托人要求的交付物变了吗？只换写法会少一类材料吗？',
        detail:'换完条件，交稿时还需逐一交代每份记录吗？',
        invalid:'你动到引起退回的那一项了吗？'
      }
      const hint=s.key==='invalid'?{
        request:'提交行只记录助手填的值。服务端受理了没有，要查哪一行？',
        scope:'这里没有明细范围。仅凭这一行能区分没匹配和没受理吗？',
        species:'这里没有鸟名。能从空白里看出查询停在哪一步吗？',
        breakdown:'未提供小计。没统计和没受理，单看这里能分清吗？'
      }:{
        request:'请求里写了什么，和工具实际查到什么，是同一件事吗？',
        status:'一条成功回执能界定这次返回的材料范围吗？',
        scope:'这行写的是报告总量、某个鸟种的数量，还是退回原因？',
        species:'这一行只列眼前的鸟名。它能界定你手中材料的范围吗？',
        breakdown:s.key==='partial'?'这行说未提供鸟种小计。它能说明眼前的明细是否已经读完吗？':
          '小计确实缺编号，但这行单独证明不了还有下一页。能不能接着读，要看这次回件覆盖了多少明细。'
      }
      return `<b>请再核一次</b>
        <p><strong>${s.action===item.target?'处理合适':'再看这一步'}</strong>　${birdEffect(s)}</p>
        <p><strong>引用了「${lineName(s)}」</strong>　${proof?'这条记录值得保留。':'这行不足以单独支持选择。'+hint[s.proof]}</p>
        <p><strong>${changed?'这项变化会改判':'这项变化还不够'}</strong>　${changed?'先保留这个条件，再核前面的选择。':ask[s.key]}</p>`
    }
    return `<b>这份处理意见有依据</b>
      <p><strong>处理合适</strong>　${birdEffect(s)}</p>
      <p><strong>引用了「${lineName(s)}」</strong>　${proofMsg[s.key]}</p>
      <p><strong>这项变化会改判</strong>　${item.flip}</p>
      ${main('apply','换成这项条件，再作一次判断')}`
  }
  const radio=(type,key,title,selected)=>`<label><input type="radio" name="wt-${type}" value="${key}"${selected===String(key)?' checked':''}><span>${title}</span></label>`
  function birdControls(s){
    const item=cases[s.key]
    return `<div class="wt-land" data-wt-bird-head tabindex="-1">
        <div class="wt-line"><strong>回件 ${item.name} · 志愿者来问</strong></div>
        <p class="wt-question">${requisition(s.key)}</p>
      </div>
      <p><b>助手的交班草稿</b>　没看到白鹭，填零份。</p>
      <div class="wt-evidence" role="group" aria-label="选择最能支持下一步的一行">
        ${birdRows(s).map(([key,name,text])=>press('cite-'+key,`<b>${name}</b><span>${text}</span><small>${s.proof===key?'已引':'引用'}</small>`,s.proof===key,'wt-cite')).join('')}
      </div>
      <fieldset class="wt-decide"><legend>要可靠交差，并且少做一次不必要的补查，你的下一步是？</legend>
        ${Object.entries(routeNames).map(([key,text])=>radio('move',key,text,s.action)).join('')}
      </fieldset>
      <fieldset class="wt-decide"><legend>只改下面一项，哪项能让合适的下一步改变？</legend>
        ${item.changes.map((text,i)=>radio('change',i,text,s.choice)).join('')}
      </fieldset>
      <div class="ft-actions">${main('check','核对我的处理意见')}${btn('case','换一份原始请求','ft-text')}</div>
      <div class="wt-live" data-wt-bird-msg role="status" aria-atomic="true"></div>
      <div class="wt-land wt-answer" tabindex="-1" data-wt-bird-out>${birdSign(s)}</div>
      ${s.history.length?fold('prior-bird','已经核过的判断（'+s.history.length+' 份）',s.history.map(h=>`<p><b>${h.name}</b>　${h.text}</p>`).join('')):''}
    `
  }
  function birds(){
    return `<section id="wt-birds">
      <h2>上周的白鹭报告，能填零份吗？</h2>
      <p>换到观鸟站。每份报告只记一种鸟，后台已经按编号去重。每页至多三份。翻页沿用上次查到的站和周次。你只看得到下方这张回件。</p>
      <p>先在回件里<strong>引用最能支持你下一步的一行</strong>。签完这次意见，还可以把你认为会改变决定的条件真的换进去。</p>
      <div class="wt-flight">
        <div data-wt-bird>${birdControls(freshBird())}</div>
        <div class="ft-actions">${btn('bird-undo','撤销上一步','ft-text','disabled')}${reset('bird-reset','重做观鸟题')}</div>
      </div>
      <p class="ft-note">本站模拟。各张回件是同一份观察记录在不同请求和显示条件下的结果。换原始请求只在两种开局之间切换。已核过的判断可以翻看。</p>
      <p>下次改自己的工具，挑一件同事真的交不出去的活。写下他要的结果，保留第一次出错的请求和回件。让一位没看过后台的人照说明试一次，再拿没拿来改稿的题验收。能说清哪一行证据让下一步变了，这次改动才有值得保留的理由。</p>
      <p class="ft-source">${here('s8','换一道原文情境题')}　<a href="#learn/0/4/sec-4-1">全景 §4.1 · 怎么选工具</a></p>
    </section>`
  }

  function mount(host){
    const one=sel=>host.querySelector(sel)
    const part=name=>one('[data-wt-'+name+']')
    const act=key=>one('[data-wt="'+key+'"]')
    const field=name=>one('[name="wt-'+name+'"]')
    const land=(el,block='nearest')=>{
      if(!el)return
      el.focus({preventScroll:true})
      el.scrollIntoView({block})
    }
    const setLive=(area,text)=>{part(area).textContent=text}
    let s=thread(),previous=null
    const past=[]
    const keep=()=>past.push({s,previous})
    const validPair=()=>s.picks.includes('stamp')&&s.picks.includes('channel')
    const sameReceipt=()=>s.report?.condition===s.condition
    function showControls(){
      part('history').hidden=!s.format
      act('undo').disabled=!past.length
      part('switch').hidden=!s.archive.some(r=>r.kind==='got')
      act('again').disabled=!validPair()
      field('reply').value=s.condition
      setLive('switchline',!validPair()?'下次的读取条件已保留。先把原帖的两项标识配齐。':
        !s.report||s.report.kind!=='got'?'已重新取到标识，再查才会得到这次的回件。':
        sameReceipt()?'只换读取条件，再查才会得到新回件。':'情况已改。上面是上一次的回件，请重新查。')
    }
    function refreshThread(key,notice=''){
      const pastOpen=one('[data-wt-fold="past"]')?.open
      part('board').innerHTML=s.format?current(s):''
      if(pastOpen&&one('[data-wt-fold="past"]'))one('[data-wt-fold="past"]').open=true
      part('expense').innerHTML=expense(s,previous)
      showControls()
      setLive('thread-msg',notice)
      if(!s.format)land(act('short'))
      else if(key==='read'||key==='again')land(part('receipt'),'nearest')
      else if(key==='brief')land(one('.wt-aside'))
      else land(part('top'),'start')
    }
    function threadAction(key){
      if(key==='restart'){
        past.length=0
        previous=null
        s=thread()
        refreshThread(key,'搜索已清空。')
        return
      }
      if(key==='undo'){
        if(!past.length)return
        const last=past.pop()
        s=last.s
        previous=last.previous
        refreshThread(key,'已撤销一步。'+(s.format?'本趟搜索回件共 '+bill(s)+' Token。':'已回到值班便签。'))
        return
      }
      if(key==='short'||key==='long'){
        keep()
        if(s.format){
          const last=s.archive.at(-1)
          previous={costs:s.costs,ending:last?last.title:s.brief?'只做了摘要':'还没有尝试读取回复'}
        }
        s={...thread(),format:key,costs:[key==='short'?72:206]}
        refreshThread(key)
        return
      }
      if(!s.format)return
      if(key.startsWith('pin-')){
        const k=key.slice(4),selected=s.picks.includes(k)
        if(!selected&&s.picks.length===2){
          setLive('thread-msg','已经取了两项。再点其中一项撤下，才能换另一项。')
          one('.wt-pick-note').textContent='已选两项，请先撤下一项。'
          return
        }
        keep()
        const picks=selected?s.picks.filter(x=>x!==k):[...s.picks,k]
        s={...s,picks,report:null}
        act(key).setAttribute('aria-pressed',String(!selected))
        one('.wt-jack').outerHTML=sockets(s)
        one('.wt-pick-note').textContent=picks.length?'已选 '+picks.length+' 项。再点标签可以撤下。':'还没取标签。'
        part('thread-result').replaceChildren()
        showControls()
        setLive('thread-msg',picks.length?'已取 '+join(picks.map(x=>fields[x]))+'。当前组合尚未查回复。':'标签已撤下。')
        return
      }
      if(key==='brief'){
        if(s.brief){land(one('.wt-aside'));return}
        keep()
        s={...s,brief:true}
      }else if(key==='extend'&&s.format==='short'){
        keep()
        s={...s,format:'long',costs:[72,206],picks:[],report:null}
      }else if(key==='read'||key==='again'){
        keep()
        const report={...probe(s),condition:s.condition,labels:join(s.picks.map(k=>fields[k])),cost:bill(s)}
        s={...s,report,archive:[...s.archive,report]}
      }else return
      refreshThread(key,key==='extend'?'详细回件已到。请重新取两项。两次搜索返回合计 278 Token。':'')
    }

    let lab=freshLab(),nextId=1
    const baseline=suite(initial,held)
    const pending=()=>!identical(lab.draft,latest(lab).plan)
    function refreshDraft(){
      const p=lab.draft
      field('year').value=p.year
      field('mode').value=p.mode
      act('draft-back').disabled=!lab.history.length
      part('preview').innerHTML=planPreview(p)
      part('sealed').innerHTML=panelNote(lab)
      const last=lab.predictions.at(-1)
      setLive('carried',last&&(pending()||last.name!==vname(latest(lab)))?'以下保留'+last.name+'的交卷回件。当前稿还没有重新交卷。':'')
      setLive('review-msg','')
    }
    function changePlan(plan,key){
      if(identical(lab.draft,plan))return
      lab.history.push(lab.draft)
      lab.draft={...plan}
      refreshDraft()
      setLive('dev-msg',pending()?'仅修改了草稿。上方仍是上一次的调用，重跑后再对照。':'已与最近跑过的版本一致。')
      if(key==='restore')land(field('year'))
    }
    function updateDev(){
      const oldFolds=[...part('dev').querySelectorAll('details[open]')].map(n=>n.dataset.wtFold)
      part('dev').innerHTML=devReport(lab)
      for(const key of oldFolds)one('[data-wt-fold="'+key+'"]').open=true
      part('versions').innerHTML=lab.runs.length>1?fold('versions','从以前的版本取回写法',
        lab.runs.slice(0,-1).reverse().map(v=>`<div class="wt-restore"><span><b>${vname(v)}　${tally(v.dev)}/2</b>　${label(v.plan)}</span>${btn('restore-'+v.index,'取回'+vname(v))}</div>`).join('')):''
      refreshDraft()
    }
    function paintExam(){
      const visible=lab.predictions.length>0
      part('reports').innerHTML=visible?resume(lab,baseline):''
      part('grader').hidden=!visible
      act('revise').hidden=!visible
      field('grade').value=lab.grade
      part('grade').innerHTML=visible?regrade(lab):''
      refreshDraft()
    }
    function labAction(key){
      if(key.startsWith('restore-')){
        const chosen=lab.runs.find(v=>v.index===Number(key.slice(8)))
        if(chosen){
          if(identical(lab.draft,chosen.plan))land(field('year'))
          else changePlan(chosen.plan,'restore')
        }
      }else if(key==='draft-back'){
        if(!lab.history.length)return
        lab.draft=lab.history.pop()
        refreshDraft()
        setLive('dev-msg','已撤销一次草稿修改。'+(pending()?'当前写法还要重跑。':'写法与最近跑过的版本相同。')+'以前的试验记录不变。')
        land(field('year'))
      }else if(key==='run'){
        const v=version(lab.draft,nextId++)
        lab.runs.push(v)
        updateDev()
        setLive('dev-msg',vname(v)+' 已跑完，开发题交对 '+tally(v.dev)+'/2。')
        land(part('dev-head'),'start')
      }else if(key==='accept'||key==='reject'){
        if(pending()){
          setLive('review-msg','还没有交卷。请先重跑刚改的草稿，或撤销修改。')
          return
        }
        challenge(lab,key==='accept')
        lab.grade='goal'
        paintExam()
        land(part('review-head'),'start')
      }else if(key==='go-exam')land(act('accept'),'center')
      else if(key==='return-dev'||key==='revise')land(field('year'),'center')
      else if(key==='reset-lab'){
        const first=lab.predictions[0]
        lab=freshLab()
        if(first)lab.predictions.push(first)
        else nextId=1
        updateDev()
        paintExam()
        setLive('dev-msg','已恢复原型。'+(first?'保留首次开题记录，三道题均已见过。':'留出题仍未打开。'))
        land(part('dev-head'),'start')
      }
    }

    let bird=freshBird()
    const steps=[]
    const saveBird=()=>steps.push(bird)
    function refreshBird(key,notice){
      part('bird').innerHTML=birdControls(bird)
      act('bird-undo').disabled=steps.length===0
      if(notice)setLive('bird-msg',notice)
      land(part(key==='check'?'bird-out':'bird-head'),key==='check'?'nearest':'start')
    }
    function markBird(data){
      saveBird()
      bird={...bird,...data,signed:false}
      part('bird-out').replaceChildren()
      act('bird-undo').disabled=false
      setLive('bird-msg','')
    }
    function birdAction(key){
      if(key.startsWith('cite-')){
        const chosen=key.slice(5)
        const proof=chosen===bird.proof?'':chosen
        markBird({proof})
        for(const node of host.querySelectorAll('.wt-cite')){
          const checked=node.dataset.wt==='cite-'+proof
          node.setAttribute('aria-pressed',String(checked))
          node.querySelector('small').textContent=checked?'已引':'引用'
        }
        setLive('bird-msg',proof?'已引用「'+lineName(bird)+'」。':'已撤下引证。')
      }else if(key==='check'){
        if(!bird.signed){saveBird();bird={...bird,signed:true}}
        refreshBird(key)
      }else if(key==='apply'||key==='case'){
        const item=cases[bird.key],ok=bird.signed&&birdSub(bird,item)
        if(key==='apply'&&!ok)return
        saveBird()
        const next=key==='apply'?item.next:bird.key==='invalid'?'partial':'invalid'
        const history=ok?[...bird.history,{name:'回件 '+item.name,text:requisition(bird.key)+' 依据「'+lineName(bird)+'」，'+routeNames[bird.action]+'。'+birdEffect(bird)}]:bird.history
        const message=key==='apply'?'这次改成「'+item.changes[item.shift]+'」。请按新回件重判。':'已更换原始请求，当前判断清空。撤销可回去。'
        bird={...freshBird(next),history}
        refreshBird(key,message)
      }else if(key==='bird-undo'){
        if(!steps.length)return
        bird=steps.pop()
        refreshBird(key,'已撤销上一步，恢复回件 '+cases[bird.key].name+'。')
      }else if(key==='bird-reset'){
        bird=freshBird()
        steps.length=0
        refreshBird(key,'已恢复第一次请求。')
      }
    }
    host.addEventListener('click',e=>{
      const b=e.target.closest('button[data-wt]')
      if(!b||b.disabled||b.closest('[hidden]'))return
      const key=b.dataset.wt
      if(b.closest('#experiment'))threadAction(key)
      else if(b.closest('#wt-birds'))birdAction(key)
      else labAction(key)
    })
    host.addEventListener('change',e=>{
      const el=e.target
      if(!el.name?.startsWith('wt-')||el.closest('[hidden]'))return
      const name=el.name.slice(3)
      const v=el.value
      if(!v||el.disabled)return
      if(name==='reply'&&v!==s.condition){
        keep()
        s={...s,condition:v}
        showControls()
        setLive('thread-msg',!s.report?'读取条件已改，本次还没查。':sameReceipt()?'条件与上次读取时相同。':'已更改下次读取的条件，上一张回件没有变化。')
      }else if(name==='year'||name==='mode'){
        changePlan({...lab.draft,[name]:v},name)
      }else if(name==='grade'&&lab.predictions.length){
        lab.grade=v
        part('grade').innerHTML=regrade(lab)
      }else if(name==='move'&&el.checked)markBird({action:v})
      else if(name==='change'&&el.checked)markBird({choice:v})
    })
  }
  window.studyFeatures['Anth-05']={
    title:'工具改过了，下一件事办得成吗？',menu,
    render(){return threadIntro()+labStory()+reviewStory()+article()+birds()},
    mount
  }
})()
