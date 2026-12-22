;(()=>{
  'use strict'

  const menu=[
    ['experiment','逐句核稿'],
    ['ev-meeting','会前换了一页原件'],
    ['ev-audit','一件事有两张单'],
    ['ev-layout','中间一版值得留吗'],
    ['ev-screen','只带一份去放映']
  ]
  const slot=(name,value='')=>`<div data-ev-view="${name}">${value}</div>`
  const action=(name,label,cls='')=>`<button type="button" data-ev-act="${name}" class="${cls}">${label}</button>`
  const primary=(name,label)=>action(name,label,'ft-primary')
  const group=(...children)=>`<div class="ft-actions ev-actions">${children.join('')}</div>`
  const picker=(key,label,choices,current='')=>`<label class="ev-field"><span>${label}</span><select name="ev-${key}">${Object.entries(choices).map(([id,t])=>`<option value="${id}"${current===id?' selected':''}>${t}</option>`).join('')}</select></label>`
  const details=(name,label,html)=>`<details class="ev-details" data-ev-more="${name}"><summary>${label}</summary>${html}</details>`
  const status=name=>`<div class="ev-report" data-ev-view="${name}" role="status" aria-atomic="true"></div>`
  const sources=(...links)=>`<p class="ft-source ev-links">${links.map(([href,title])=>`<a href="#${href}">${title}</a>`).join('　')}</p>`
  const tools=(key,label)=>group(action(key+'-undo','撤销一步','ft-text'),action(key+'-reset',label,'ft-reset'))
  const copy=obj=>JSON.parse(JSON.stringify(obj))
  const marks=['甲','乙','丙','丁']
  const number=i=>'第'+i+'版'
  const titles={merge:'合入记录',release:'分发单',device:'事发设备',test:'复测簿',ticket:'客服原话'}
  const versions={new:'事发时为 3.2.1',old:'更正为 3.2.0',conflict:'两份记录相反',lost:'没有版本记录'}
  const trials={desk:'桌面未卡住',none:'尚未复测',phone:'同型手机未卡住',fail:'同型手机仍卡住'}
  const feeds={full:'全时段读完',down:'最后五分钟断连',more:'补齐后多一单'}
  const unit={events:'按付款尝试合并',receipts:'按受理单分列'}
  // The same record number can acquire a new revision. A footnote keeps
  // its own immutable excerpt until the reader deliberately cites it again.
  const records={
    merge:{id:'A',time:'09:10',quote:'补丁 P17 已合入主分支。改动涉及付款后的页面跳转。',supports:['merged']},
    release:{id:'B',time:'10:20',quote:'构建 321（3.2.1）含 P17，开始向首批试用账号分发。安装回执另存。',supports:['rollout','bundle','absent']},
    ticket:{id:'E',time:'13:24',quote:'单 17，付款尝试 85，手机型号 S7。「我点完付款，页面就一直转圈。」',supports:['complaint']}
  }
  const devices={
    new:['尝试 85，13:20 的事发端记录。手机，版本 3.2.1，构建 321。','new','手机事发时用 3.2.1'],
    old:['核对原始附件，更正尝试 85 的事发版本为 3.2.0，构建 320。先前的 321 来自事后升级。','old','这次报障用的是旧版 3.2.0'],
    conflict:['尝试 85，客服登记的事发版本为 3.2.1，客户端附件标 3.2.0。两处都称取自事发时，尚未查清。','unknown','事发版本有两种记录，3.2.1 与 3.2.0'],
    lost:['尝试 85，手机。事发时的版本字段为空，缺原始附件。','unknown','这次报障缺少事发版本']
  }
  const tests={
    desk:['测试桌面端，构建 321，稳定网络。按同一路径复测一次，付款后显示完成页。','desk','桌面复测一次未卡住，手机还没测'],
    none:['构建 321 在待测清单上，值班员确认尚未开始复测。','none','3.2.1 尚未复测'],
    phone:['与报障手机同型号，构建 321，稳定网络。按同一路径复测一次，显示完成页。','mobile','同型手机测了一次，未卡住'],
    fail:['与报障手机同型号，构建 321，稳定网络。按同一路径复测一次，30 秒后仍在转圈。','fail','同型手机复测时仍卡住']
  }
  function source(s,key){
    if(records[key])return {...records[key],key,rev:1}
    const isDevice=key==='device'
    const [quote,word]=(isDevice?devices:tests)[s[key]]
    return {key,id:isDevice?'C':'D',rev:s.revs[key],time:isDevice?'13:40':'14:30',quote,supports:[word],variant:s[key]}
  }
  const code=r=>r.id+'·'+r.rev
  const wording=[
    {merged:'修复已合入主分支',installed:'每台手机都装好了修复'},
    {rollout:'3.2.1 已开始分发',bundle:'3.2.1 包含这次修复',all:'首批用户都已安装'},
    {new:'这次报障的手机当时用 3.2.1',old:'这次报障的手机当时用 3.2.0',unknown:'报障时的版本尚不能确定',complaint:'有用户反映手机付款后卡住',absent:'分发单没写报障时的版本'},
    {fixed:'所有用户都恢复了',desk:'本次桌面复测未卡住',mobile:'同型手机本次复测未卡住',fail:'同型手机本次复测仍卡住',none:'3.2.1 尚未复测'}
  ]
  const article=(s,i)=>wording[i][s.lines[i].word]
  function initial(){
    const s={edition:1,device:'new',test:'desk',feed:'full',unit:'events',revs:{device:1,test:1},
      active:2,examined:false,edits:[],bound:null,past:[]}
    s.lines=['merge','release','release','test'].map((k,i)=>({word:Object.keys(wording[i])[0],cite:source(s,k)}))
    return s
  }
  function audit(s,i){
    const {word,cite:r}=s.lines[i],fresh=source(s,r.key)
    if(r.rev!==fresh.rev)return {tag:'旧引文',why:`稿上是 ${code(r)}，原件已到 ${code(fresh)}。重新引用后，仍要检查原话能不能照留。`}
    if(r.supports.includes(word))return {tag:'有据',ok:true,why:{
      merged:'A 记录了改动进了哪条分支。哪台设备收到它，要另查。',
      rollout:'B 能证明分发开始。首批中有多少人装好，单上没写。',
      bundle:'B 把补丁 P17 和构建 321 对上了。',
      absent:'B 没有记录事发端的安装版本。这里只说这张单缺什么，其他原件仍可能有答案。',
      complaint:'E 支持「有人反映」。有没有在新版复现，还得往下查。',
      unknown:s.device==='conflict'?'两处记录相反，先把版本留空，请客服核原附件。':'没有事发版本，等客服补回这一栏。',
      new:'C 对到了尝试 85 和事发时间。这份反馈值得追查，还不知是不是同一个故障。',
      old:'C 把这次报障放回旧版。这一例不能用来反驳新版修复。',
      none:'D 只有任务，还没有结果。「尚未复测」比「没复现」少做了一次推断。',
      desk:'D 写了桌面端。手机用户的经历仍然没有得到解释。',
      mobile:'D 支持这一次同型手机的结果。现场网络和操作节奏还没有对上。',
      fail:'D 留下了一次复现。要查是不是同一个原因，还要对照卡住的位置。'
    }[word]}
    if(['installed','all'].includes(word))return {tag:'范围过大',why:'五份原件里没有全体安装回执。把话缩到一个已经发生的动作。'}
    if(word==='fixed')return {tag:'范围过大',why:s.test==='fail'?'新版还有一次复现。「所有用户」经不起这一个反例。':
      s.test==='none'?'复测簿连一次试跑都没记。回到已知的进度。':'这叠纸至多记了一次复测。就算一台手机通过，也不能替所有用户作证。'}
    if(i===2&&r.key==='device'&&!['complaint','absent'].includes(word)){
      const claimed=word==='old'?'3.2.0':'3.2.1'
      const why={
        new:word==='unknown'?'尝试 85 有事发记录，构建 321 对应 3.2.1。原因未明，版本已经查到了。':
          '你写的是旧版 3.2.0。这次付款的事发记录写的是构建 321，也就是 3.2.1。',
        old:word==='unknown'?'客服已按原始附件更正，事发版本能确定为 3.2.0。故障原因还要另查。':
          '3.2.1 是事后升级的版本。故障发生时，这部手机还在用 3.2.0。',
        lost:'这张记录的版本栏是空的，缺原始附件。它无法证明当时用的是 '+claimed+'。请客服补查。',
        conflict:'你选了 '+claimed+'，'+(word==='old'?'客服登记却写着 3.2.1。':'客户端附件却写着 3.2.0。')+'请先核对两份材料各自记录的时刻。'
      }[s.device]
      return {tag:'和原件不符',why}
    }
    if(i===3&&r.key==='test')return {tag:'和复测不符',why:tests[s.test][2]+'。对齐设备、次数和现象再下笔。'}
    const clue=i===2&&r.key==='release'&&word!=='complaint'?(word==='unknown'?'这张单没写手机版本，不代表其他材料也没有。请翻到事发那笔付款。':'分发单写着开始发，没有写这部手机何时装上。看看有没有记下事发那笔付款的材料。'):
      ['要找的是进入主分支这一刻。','要看构建含什么、何时开始分发。',word==='absent'?'要知道分发单少了哪一栏，得看那张单本身。':word==='complaint'?'要引用当事人的说法，找他当时留下的话。':'需要能对到这次付款尝试的版本记录。','哪台设备实际跑过，得找复测过程。'][i]
    return {tag:'引错了',why:clue}
  }
  const gaps=s=>[0,1,2,3].filter(i=>!audit(s,i).ok)
  const invalid=s=>gaps(s).map(i=>marks[i]).join('、')
  const sealed=s=>s.bound?.edition===s.edition
  const stamp=s=>`${number(s.edition)} · ${sealed(s)?'已留底':gaps(s).length?'待核稿':'可留底'}`
  const labels=s=>({device:versions[s.device],test:trials[s.test],feed:feeds[s.feed],unit:unit[s.unit]})
  function lines(s){
    return s.lines.map(({cite},i)=>`<li><span>${marks[i]}</span><div>${article(s,i)}。<sup>〔${code(cite)}〕</sup></div></li>`).join('')
  }
  // Two contact prints of the same action. Their witnesses and endpoints
  // are text as well as drawings. A missing run never gets an after image.
  function screen(type){
    const phone=type==='phone'||type==='fail',frozen=type==='fail'||type==='old'
    if(type==='none')return `<span class="ev-nofilm">未录制</span>`
    return `<svg viewBox="0 0 130 78" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">
      ${phone?'<rect x="42" y="3" width="46" height="72" rx="7"/><path d="M59 8h12M59 69h12"/>':
        '<rect x="9" y="7" width="112" height="58" rx="5"/><path d="M10 17h110M17 12h1M23 12h1M30 12h1M57 65v6m16-6v6M47 72h36"/>'}
      ${frozen?'<path d="M64 29a12 12 0 1 0 12 13" stroke-dasharray="2 5" stroke-width="3"/><path d="M65 29q8 0 11 9" stroke-width="3"/>':
        '<path d="M54 22h22v35l-4-3-4 3-4-3-4 3-6-3Z" fill="var(--surface)"/><path d="M60 32l4 4 6-7M59 43h12M59 47h7"/>'}
    </svg>`
  }
  function clip(test){
    const at=test==='phone'||test==='fail'?'同型手机':'桌面端'
    return `<div class="ev-film"><div>${screen(test==='none'?'none':test==='desk'?'old':'fail')}<span>${test==='none'?'无配对录像':'3.2.0 · '+at+'转圈'}</span></div>
      <div>${screen(test)}<span>${test==='none'?'3.2.1 · 待测':'3.2.1 · '+(test==='fail'?'仍转圈':at+'完成')}</span></div></div>
      <small>${test==='none'?'没有执行记录，不能填一张完成页。':'模拟录像定格。同一台测试机、同一路径，点付款后第 30 秒。画面只记录页面反应。'}</small>`
  }
  function citation(r){
    return `<div class="ev-cite"><b>${code(r)}　${titles[r.key]}　${r.time}</b><p>${r.quote}</p>${r.key==='test'?clip(r.variant):''}</div>`
  }
  function leaf(s){
    const i=s.active,r=s.lines[i].cite,now=source(s,r.key)
    return citation(r)+(now.rev!==r.rev?`<p class="ev-caption">同一页有修订，下面是现行抄件。</p>${citation(now)}`:'')
  }
  function proofPanel(s){
    const line=s.lines[s.active]
    return `<div class="ev-sheet">
      <div class="ev-ribbon"><b>岸灯剧场　试用会前稿</b><span data-ev-view="stamp">${stamp(s)}</span></div>
      <div class="ev-manuscript">${s.lines.map(({cite},i)=>`<button type="button" data-ev-line="${i}" aria-pressed="${i===s.active}">
        <span class="ev-letter">${marks[i]}</span><span class="ev-clause">${article(s,i)}。</span><span class="ev-fn">〔${code(cite)}〕</span><span class="ev-mark"></span></button>`).join('')}</div>
      <div class="ev-pencil">
        <div>${picker('cite','这句引哪份原件',Object.fromEntries(Object.entries(titles).map(([k,v],i)=>[k,'ABCDE'[i]+'　'+v])),line.cite.key)}
          ${action('recite','改引现行版','ft-text')}
          ${picker('word','稿上怎么写',wording[s.active],line.word)}</div>
        ${slot('leaf',leaf(s))}
      </div>
      ${status('clue')}
      ${group(primary('read','核整份稿'),action('repair','去第一处存疑'),action('bind','留一份会议副本'))}
      ${status('binding')}
      ${action('open-copy','查看留底与负责人决定','ft-text')}
      ${tools('edit','重置稿件和底稿')}
    </div>`
  }

  // The redacted intake ledger is the single source for the summary,
  // expanded records, saved edition and all three counting denominators.
  const intake=[
    ['17','13:24','85','手机付款后一直转圈'],
    ['18','13:31','85','热线转单，仍指同一次付款'],
    ['19','13:52',null,'测试账号演练，排除'],
    ['20','14:58','92','另一笔付款卡住，版本未报']
  ]
  function tally(s){
    const rows=intake.slice(0,s.feed==='more'?4:3)
    const seen=new Set(),picked=[]
    for(const row of rows){
      const id=row[2]
      if(!id||s.unit==='events'&&seen.has(id))continue
      seen.add(id)
      picked.push(row)
    }
    return {rows,picked,unique:seen.size}
  }
  function count(s){
    const {picked}=tally(s)
    return (s.feed==='down'?'截至 14:55':'13:00–15:00')+'，'+
      (s.unit==='events'?'涉及 '+picked.length+' 次付款尝试':'有 '+picked.length+' 张受理单')+'。'+
      (s.feed==='down'?'最后五分钟缺记录。':s.feed==='more'?'另一次的版本未知。':'')
  }
  function reasoning(s){
    const clear=s.device==='old'&&s.test==='phone'&&s.feed==='full'
    const blockers=[]
    if(s.test==='fail')blockers.push('请研发先对照卡住位置')
    if(s.device==='conflict')blockers.push('请客服比对尝试 85 的原始附件和登记时间')
    if(s.device==='lost')blockers.push('请客服补尝试 85 的事发版本')
    if(s.device==='new')blockers.push('请客服调取这部手机当时的网络和操作记录')
    if(s.test==='none')blockers.push('请测试在同型手机上先跑一次')
    if(s.test==='desk')blockers.push('请测试补同型手机的复测')
    if(s.feed==='down')blockers.push('请值班员重连并补查五分钟')
    if(s.feed==='more')blockers.push('请客服补查尝试 92 的版本')
    const risk=s.test==='fail'?'已有一次可复查的卡死，仍待确认原因。':
      s.device==='new'?'新版有报障，'+(s.test==='phone'?'一次顺利不足以排除偶发问题。':s.test==='desk'?'桌面结果不能解释手机现场。':'连对照结果都还没有。'):
      s.device==='lost'||s.device==='conflict'?'还不能把这次反馈归到某一版。':
      s.feed==='more'?'首例可归到旧版，另一例还不能归类。':
      s.feed==='down'?'首例来自旧版，记录末尾仍有空白。':
      s.test==='phone'?'手里这例来自旧版，手机只跑过一次。':'旧版反馈不能替新版手机做验收。'
    return {risk,ask:clear?'请测试补弱网场景，负责人再定下一批。':blockers.join('，')+'。',
      advice:clear?'建议保留小范围试用，先补测。':s.test==='fail'?'建议暂停新增试用账号。':'建议暂缓扩大试用。'}
  }
  function front(s){
    const {risk,ask,advice}=reasoning(s)
    const left=gaps(s)
    return `<div class="ev-cover">
      <div class="ev-ribbon"><span>${stamp(s)}</span><span>15:00　支付页</span></div>
      <strong>${advice}</strong>
      <p><b>判断</b>　${risk}</p>
      <dl><div><dt>依据</dt><dd>${devices[s.device][2]}。${tests[s.test][2]}。${count(s)}</dd></div>
        <div><dt>待办</dt><dd>${ask}</dd></div></dl>
      <p class="ev-caption">${left.length?'这份建议只依据原件。手稿的'+invalid(s)+'还不能照读。':'四处脚注与现行原件相符。'}${s.bound?.owner&&sealed(s)?'负责人另批了一次内部演练，限本版。':'面向客户的扩围尚未批准。'}</p>
    </div>`
  }
  function fileList(s){
    return `<ol class="ev-file-list">${['merge','release','ticket','device','test'].map(k=>{
      const r=source(s,k)
      const use=s.lines.flatMap(({cite},i)=>cite.key===k?[marks[i]+(cite.rev===r.rev?(audit(s,i).ok?'有据':'待改'):'仍引'+code(cite))]:[])
      return `<li><div><b>${code(r)}　${r.time}　${titles[k]}</b><small>${use.join('、')||'没有直接引用'}</small></div><p>${r.quote}</p></li>`
    }).join('')}</ol><p>以上时间为记录时间。核稿时再核客服受理单，统计截至 ${s.feed==='down'?'14:55':'15:00'}。</p>`
  }
  function meeting(s){
    return `<div class="ev-board">
      <div class="ev-ribbon"><b>换一份现场材料</b><span>其余条件沿用</span></div>
      <div class="ev-pair">${picker('device','C　事发设备',versions,s.device)}${picker('test','D　复测簿',trials,s.test)}</div>
      ${picker('feed','客服受理单',feeds,s.feed)}
      ${slot('front',front(s))}
      ${status('revision')}
      ${group(primary('return','回稿上核对'),action('meeting-undo','撤销一步','ft-text'),action('meeting-reset','重置稿件和底稿','ft-reset'))}
      ${details('files','查这一版用的五份原件',slot('files',fileList(s)))}
    </div>`
  }
  function register(s){
    const {picked,unique,rows}=tally(s)
    return `<div class="ev-ribbon"><b>值班底稿　${number(s.edition)}</b><span>已读 13:00 至 ${s.feed==='down'?'14:55':'15:00'}</span></div>
      <ol class="ev-log">${rows.map(r=>`<li><span>${r[1]}<br>单 ${r[0]}</span><div><b>${r[2]?'付款尝试 '+r[2]:'演练'}</b><p>${r[3]}</p></div><em>${!r[2]?'不计':picked.includes(r)?'计入':'并入 17'}</em></li>`).join('')}</ol>
      <p>${rows.length} 张记录减去一张演练单，剩 ${rows.length-1} 张受理单，涉及 ${unique} 次付款尝试。两张单同指 85，不能据此多报一次故障。</p>
      <p>${s.feed==='down'?'14:55 断连。14:55 至 15:00 的新情况未知。':s.feed==='more'?'15:00 已补齐断连期间的单 20，它有独立的付款尝试号。':'15:00 已读到截止点。最后五分钟未见新增受理单。'}查询只收本轮试用的支付页反馈，未查其他渠道。姓名和联系方式均未收录。</p>`
  }
  function currentDecision(s){
    if(!s.bound)return '还没留下会前稿。先把每句话核实，再交负责人。'
    if(!sealed(s))return '会前稿停在'+number(s.bound.edition)+'。现稿已变，'+(s.bound.owner?'当时的内部演练决定不能沿用。':'需要另留一份。')
    if(s.bound.owner)return '已记录负责人决定。只准本版做一次内部演练，客户试用范围不变。'
    return '会议副本已留底。若需要再看现场，可以另记负责人的决定。'
  }
  function archive(s,edition){
    const old=s.past.find(item=>item.edition===edition)||s.bound
    if(!old)return '<p>留底后，这里可以核对旧原件和人工决定。</p>'
    const frontCopy=reasoning(old)
    return `<div class="ev-copy">
      <div class="ev-ribbon"><b>留底　${number(old.edition)}</b><span>${old.edition===s.edition?'与现稿同版':'历史副本'}</span></div>
      <p><b>当时的建议</b>　${frontCopy.advice}${frontCopy.risk}${frontCopy.ask}</p>
      <ol>${lines(old)}</ol>
      <p>${count(old)}</p>
      <p><b>负责人记录</b>　${old.owner?'限这一版做一次内部演练，未扩大客户试用。':'本版未附例外决定。'}</p>
      <p class="ev-caption">${old.edition===s.edition?'留底以后再改稿，会在现稿上单独核对。':'这是当时看到的版本。旧决定只属于那一份稿子。'}</p>
      ${fileList(old)}
      ${register(old)}
      ${trail(old)}
    </div>`
  }
  function trail(s){
    return `<ol class="ev-changes"><li>第1版　收到会前初稿。</li>${s.edits.map((e,i)=>`<li>${number(i+2)}　${e}</li>`).join('')}</ol>`
  }
  function notebook(s){
    return `<div class="ev-notebook">
      ${picker('unit','会议要看什么',unit,s.unit)}
      ${slot('count',count(s))}
      ${details('ledger','核查员副本　·　看受理与去重过程',slot('journal',register(s))+slot('trail',trail(s)))}
      <h3>如果负责人仍想试一次</h3>
      <p>她愿意让同事用测试账号再走一遍付款流程。请把这次例外单独记在已留底的稿上。它会不会改变测试当时看到了什么？</p>
      ${group(action('owner','给现稿另记一次内部演练'),action('noteback','回稿上留底','ft-text'))}
      ${status('decision')}
      ${details('old','翻开会议副本，按版次核对',`<div data-ev-history hidden>${picker('visit','翻到哪一版',{latest:'最近一版'},'latest')}</div>${slot('archive',archive(s))}`)}
      ${tools('book','重置稿件和底稿')}
    </div>`
  }

  // Both plates use the same deck. The editor sees the whole deck. A listener
  // receives only the prescribed rows, never the observations held backstage.
  const cards=[
    ['09:10','研发','补丁已进主分支'],
    ['10:20','发布','3.2.1 开始分发'],
    ['13:24','客服','收到 3.2.1 手机卡死反馈'],
    ['14:30','测试','桌面跑通，手机待测']
  ]
  const purpose={expand:'扩围前核对分发与报障',work:'给两组人分派后续追查'}
  const reach={first:'开场只读头两条',all:'会后读完整张投影片'}
  const plateName={team:'甲 · 按小组',time:'乙 · 按时间'}
  // The chronological plate keeps its times. On the team plate the editor
  // chooses a leading pair, with each row read from left to right.
  const timeOrder=[0,1,2,3]
  const teamOrders={cs:[2,3,0,1],rc:[1,2,0,3],rd:[0,1,2,3],dc:[0,2,1,3],dt:[0,3,1,2],rt:[1,3,0,2]}
  const frontOptions=Object.fromEntries(Object.entries(teamOrders).map(([k,order])=>
    [k,order.map(i=>cards[i][1]).join(' → ')]))
  const required={expand:[1,2],work:[2,3]}
  const answers={
    expand:{'':'选一句能复述的话',no:'分发后没有手机报障',yes:'分发后收到新版手机报障',test:'同型手机已经复现故障',blank:'无法核对分发和报障的先后'},
    work:{'':'选一条交接意见',one:'客服复核报障，测试补跑手机',two:'发布重发新版，研发补合入',three:'测试已复现，请研发查原因',blank:'还不足以分派两项追查'}
  }
  const trimKeys=cards.map((_,i)=>'trim-'+i)
  const proofKeys=cards.map((_,i)=>'proof-'+i).concat('proof-none')
  const indices=(state,keys)=>keys.flatMap((k,i)=>state[k]?[i]:[])
  const unchecked=keys=>Object.fromEntries(keys.map(k=>[k,false]))
  const cleanRecall=()=>({answer:'',...unchecked(proofKeys),graded:false})
  const designStart=()=>({
    purpose:'expand',reach:'first',front:'cs',choice:'',...unchecked(trimKeys),hidden:false,
    ...cleanRecall(),feedback:'',kept:null,earlier:''
  })
  const versionOf=s=>({choice:s.choice,cut:indices(s,trimKeys),front:s.front})
  const sameSlide=(a,b)=>!!a&&!!b&&a.choice===b.choice&&(a.choice==='time'||a.front===b.front)&&a.cut.join()===b.cut.join()
  const names=list=>list.map(i=>cards[i][1]).join('、')
  const describe=version=>plateName[version.choice]+(version.cut.length?'，移出'+names(version.cut):'，四条都留')+
    (version.choice==='team'?'（原顺序 '+frontOptions[version.front]+'）':'')
  function position(s,version){
    const order=version.choice==='time'?timeOrder:teamOrders[version.front]
    const sheet=order.filter(i=>!version.cut.includes(i))
    const visible=sheet.slice(0,s.reach==='first'?2:sheet.length)
    const need=required[s.purpose]
    const used=need.filter(i=>visible.includes(i))
    const back=need.filter(i=>sheet.includes(i)&&!visible.includes(i))
    const removed=need.filter(i=>!sheet.includes(i))
    return {sheet,visible,used,back,removed,complete:used.length===need.length}
  }
  function projection(s,key){
    const time=key==='time'
    const {sheet,visible}=position(s,{...versionOf(s),choice:key})
    return `<div class="ev-slide" data-ev-layout="${key}"><div class="ev-ribbon"><b>${plateName[key]}</b>
      <span>台下读到 ${visible.length} / ${sheet.length} 条</span></div>
      <ol>${sheet.map(i=>{
        const [when,team,fact]=cards[i]
        const on=visible.includes(i)
        return `<li data-ev-card="${i}" data-ev-seen="${on}"><span>${time?when:team}</span>
          <div>${fact}<small>${time?team:when} · ${on?'读到':'后排'}</small></div></li>`
      }).join('')}</ol></div>`
  }
  function diagnose(s,version){
    const {visible,back,removed,complete}=position(s,version)
    const sequence=visible.map(i=>cards[i][1]).join(' → ')
    const lost=(back.length?names(back)+'排在后面，开场没读到。':'')+
      (removed.length?names(removed)+'移到了备查页，读完整张也看不到。':'')
    const reason=complete?(s.purpose==='expand'?'10:20 开始分发，13:24 收到新版报障。只能确定收到消息的先后。':
      '客服能回查原话，测试要补手机。桌面跑通不能当成手机通过。'):lost
    return '台下按顺序读到'+sequence+'。'+reason
  }
  function evaluateSlide(s){
    const v=versionOf(s)
    if(!s.answer||!indices(s,proofKeys).length)return {msg:'请先选一句复述，再勾出支持这件事、台下确实读到的记录。没读到相关记录也可以说明。'}
    const {visible,used,complete}=position(s,v)
    const picks=indices(s,proofKeys)
    const missed=used.filter(i=>!picks.includes(i))
    const unseen=picks.filter(i=>i!==4&&!visible.includes(i))
    const other=picks.filter(i=>i!==4&&visible.includes(i)&&!used.includes(i))
    const answer=complete?(s.purpose==='expand'?'yes':'one'):'blank'
    const problems=[]
    if(s.answer!==answer){
      if(s.answer==='blank')problems.push('台下已读到两份依据。')
      else if(s.answer==='test'||s.answer==='three'){
        const service=visible.includes(2),lab=visible.includes(3)
        if(lab)problems.push((service?'客服收到报障。':'')+'测试只说桌面跑通，手机待测，不能写成同型手机已经复现。')
        else if(service)problems.push('台下读到客服收到报障，没有读到测试记录。报障不能当成已经复现。')
        else problems.push('台下没有读到客服或测试记录，无法判断同型手机是否复现。')
      }
      else if(s.answer==='no')problems.push(complete?'收到 13:24 的报障时，分发已经开始。':'记录不全，不能断言分发后没有人报障。')
      else if(s.answer==='two')problems.push('补合入和重发都不是这两项追查。')
      else problems.push('台下拿到的记录还不足以支持这句复述。')
    }
    if(unseen.length)problems.push(names(unseen)+'不在台下读到的范围。')
    if(other.length)problems.push(names(other)+'与这次要核的两件事无关。')
    if(missed.length)problems.push('你漏了能用的'+names(missed)+'记录。')
    if(!used.length&&!picks.includes(4))problems.push('这一次没有相关记录可用。')
    const assessment=problems.length?problems.join(''):complete?'复述和依据都对，这张稿能完成任务。':'你找对了缺口，这张稿还不能完成任务。'
    return {msg:plateName[s.choice]+'。'+assessment+diagnose(s,v),graded:true}
  }
  function comparison(s){
    if(!s.graded)return ''
    const now=versionOf(s)
    const variant={...now,choice:now.choice==='team'?'time':'team'}
    const compare=(title,v)=>`<div><dt>${title}　${describe(v)}</dt>
      <dd><strong>${position(s,v).complete?'依据齐全':'依据不足'}</strong>　${diagnose(s,v)}</dd></div>`
    return `<div class="ev-comparison"><p>同一场会，按「${reach[s.reach]}」重新看。</p><dl>
      ${compare('只换排法',variant)}
      ${s.kept&&!sameSlide(now,s.kept)&&!sameSlide(variant,s.kept)?compare('取回留稿',s.kept):''}</dl>
      ${s.kept&&sameSlide(variant,s.kept)?'<small>另一种排法正是你留下的稿子。</small>':''}
      ${s.kept&&sameSlide(now,s.kept)?'<small>当前排法和取舍与留稿相同。</small>':''}</div>`
  }
  function layoutPanel(s){
    const checkbox=(k,t)=>`<label class="ev-check"><input type="checkbox" name="ev-${k}"><span>${t}</span></label>`
    return `<div class="ev-layout">
      <div class="ev-pair">${picker('purpose','会上要做什么',purpose,s.purpose)}${picker('reach','台下能读多少',reach,s.reach)}</div>
      <div data-ev-slides>
        ${picker('front','甲版小组的阅读顺序',frontOptions,s.front)}
        <p class="ft-note">先排甲版，再把不展示的行移到备查页，两版都由后面的记录补位。乙版始终按时间排。</p>
        <fieldset><legend>哪些行移到备查页？最多两条，两版一起改。</legend>
          <div class="ev-options">${cards.map(([t,team],i)=>checkbox(trimKeys[i],t+'　'+team)).join('')}</div>
        </fieldset>
        ${status('trim')}
        <div class="ev-slides">${Object.keys(plateName).map(k=>`<div>${slot(k,projection(s,k))}${action('pick-'+k,'试用'+plateName[k])}</div>`).join('')}</div>
        ${group(action('keep','留下这份排版和取舍'),primary('cover','遮住样张，试着复述'))}
      </div>
      <div data-ev-blind hidden>
        ${slot('seat')}
        ${picker('answer','替台下的人复述',answers[s.purpose])}
        <fieldset><legend>哪些记录与议题直接相关，而且台下读到了？有几条选几条。</legend>
          <div class="ev-options">${cards.map(([,team],i)=>checkbox(proofKeys[i],team+'记录')).join('')}
          ${checkbox('proof-none','没有读到相关记录')}</div>
        </fieldset>
        ${group(primary('recall','检查这次复述'),action('uncover','再看样张'))}
      </div>
      ${status('feedback')}
      ${slot('comparison')}
      <div class="ev-saved">${slot('kept','桌上还没留稿。')}${action('restore','取回留稿','ft-text')}</div>
      ${slot('earlier')}
      ${tools('slide','重做样张比较')}
    </div>`
  }
  function designChange(s,k,v){
    if(k==='recall'){
      const {msg,graded}=evaluateSlide(s)
      s.feedback=msg
      s.graded=!!graded
      if(graded)s.earlier='上次试读　'+purpose[s.purpose]+'，'+reach[s.reach]+'。'+describe(versionOf(s))+'。你说「'+answers[s.purpose][s.answer]+'」。'+msg
      return
    }
    if(k==='answer'||proofKeys.includes(k)){
      if(s[k]===v)return
      if(k==='proof-none'&&v)Object.assign(s,unchecked(proofKeys))
      else if(proofKeys.includes(k)&&v)s['proof-none']=false
      s[k]=v
      s.feedback=''
      s.graded=false
      return
    }
    if(k==='purpose'||k==='reach'){
      if(s[k]===v)return
      s[k]=v
      s.feedback=(k==='purpose'?'议题变了。':'台下读到的范围变了。')+'排法和备查页保持原样，请重新试读。'
      s.hidden=false
    }else if(k==='front'){
      if(s.front===v)return
      s.front=v
      s.feedback='甲版已调整。乙版仍按时间排，备查页不变。'
    }else if(trimKeys.includes(k)){
      if(s[k]===v||v&&indices(s,trimKeys).length>=2)return
      s[k]=v
      s.feedback=''
    }else if(k.startsWith('pick-')){
      const key=k.slice(5)
      if(s.choice===key)return
      s.choice=key
      s.feedback='已选'+plateName[key]+'。现在可以留稿或遮住试读。'
    }else if(k==='keep'){
      s.kept={...versionOf(s),purpose:s.purpose,reach:s.reach}
      s.feedback='已留稿。试试挪走一条记录，再把它取回来。'
    }else if(k==='restore'){
      s.hidden=false
      s.choice=s.kept.choice
      if(s.choice==='team')s.front=s.kept.front
      trimKeys.forEach((name,i)=>s[name]=s.kept.cut.includes(i))
      s.feedback='取回了'+describe(s.kept)+'。当前议题和阅读范围不变。'
    }else if(k==='cover'||k==='uncover'){
      s.hidden=k==='cover'
      s.feedback=s.hidden?'现在只凭台下读到的内容作答。':'可以换排法、调整备查页，或再试一次。'
    }
    Object.assign(s,cleanRecall())
  }

  // The event log for the screening deliberately has a later export,
  // a same-named sidecar and a plausible but incomplete viewing.
  const checks={
    edit:['13:00','剪辑室','时间线上共三句，三句都能看到。'],
    sent:['13:20','交接单','拷到放映盘的是《候鸟》导出第 6 版，只有一个视频文件。'],
    trial:['13:40','试映室','第 6 版和同名字幕文件放在一起，三句都显示了。播放器允许自动读取同名字幕。'],
    last:['14:00','验片室','单独打开导出第 5 版，三句都显示了。']
  }
  const showDecision={'':'选择交班意见',ok:'第 6 版三句已验，可交',wait:'第 6 版单文件效果待验',bad:'第 6 版一定会少字幕'}
  const changeProof={'':'选择补查结果',log:'第 6 版又导出成功一次',two:'放映盘里的文件单独播，只见两句',side:'多带一份同名字幕文件',all:'放映盘里的文件单独播，三句齐全'}
  const showAgain={'':'选择新结论',ok:'本次单文件验片通过',wait:'保留待验，继续补查',bad:'本次单文件验片不通过'}
  const transferStart=()=>({edit:false,sent:false,trial:false,last:false,plan:'',submitted:false,flip:'',final:'',done:false})
  function defect(s){
    if(!s.plan)return '先给放映员留一句话。'
    if(!s.sent)return '先确定交接的是哪一版，另有几个文件跟着走。'
    if(!s.trial)return '放映员说已经有人看过了。找出这一次究竟在哪些条件下看过。'
    if(s.last)return '14:00 最晚，但打开的是哪个导出版本？这张不能替今天的放映盘作证。'
    if(s.edit)return '时间线能证明编辑时做过什么。再想一想，哪一张可以从最少证据里拿掉？'
    if(s.plan==='ok')return '试映室里还放了同名字幕。只给视频也会出现第三句吗？'
    if(s.plan==='bad')return '旁边有一份字幕，只能说明它有机会被加载。也可能三句已嵌在片里。'
    return ''
  }
  function flipDecision(s){
    if(!s.flip||!s.final)return '要同时留下新的证据和取舍。'
    if(s.flip==='log')return '导出成功没有显示三句各自的画面。找一项能直接改变待验状态的观察。'
    if(s.flip==='side')return '现场只收一个视频文件。另交字幕会改变交付约定。'
    if(s.flip==='two')return s.final==='bad'?'可以据此退回。只带这一个文件时少了一句。再找一条能改签通过的记录。':'第三句缺席。请把验片结论也改过来。'
    return s.final==='ok'?'可以签这次验片。第 6 版、单文件、指定播放器、三句全部可见。换文件或换播放器，先重验再签。':
      '三句都在放映盘这一个文件里看到了。只就这次指定播放器作判断。'
  }
  function transferChange(s,k,v){
    if(k==='submit'){s.submitted=true;return}
    if(k==='sign'){s.done=true;return}
    s[k]=v
    s.done=false
    if(k!=='flip'&&k!=='final'){
      s.stale=s.submitted||s.stale
      s.submitted=false
      s.flip=''
      s.final=''
    }else if(k==='flip')s.final=''
  }
  function screening(){
    return `<div class="ev-transfer">
      <fieldset><legend>哪两张单能一起回答放映员？</legend>
        ${Object.entries(checks).map(([k,[t,title,p]])=>`<label class="ev-check"><input type="checkbox" name="ev-${k}"><span><b>${t}　${title}</b>${p}</span></label>`).join('')}
      </fieldset>
      ${picker('plan','这次能签什么',showDecision)}
      ${group(primary('submit','核对交班意见'))}
      ${status('verdict')}
      <div data-ev-twist hidden>
        <p>今晚只能补一项检查。用现场指定的播放器，换回一份足以决定交片或退回的记录，并重新签字。</p>
        ${picker('flip','补查到哪条证据',changeProof)}
        ${picker('final','你现在怎么签',showAgain)}
        ${group(primary('sign','复核签字'))}
        ${status('signed')}
      </div>
      ${tools('film','重做验片题')}
    </div>`
  }

  function render(){
    const s=initial()
    return `<section id="experiment">
      <h2>四句话都有脚注，哪句经不起问？</h2>
      <p class="ft-intro">岸灯剧场想把新版售票程序开放给更多人。会上有人指着第三句问，「你怎么知道，报障那一刻，她的手机已经更新了？」</p>
      <p>先看丙句引的分发单。可以保留这句话，换一张能证明它的原件。也可以保留原件，把话说得准一些。再用同样的办法试试丁句。</p>
      ${proofPanel(s)}
      <p class="ft-note">点稿子上的任一句，就能看到它引的那一段。字母是原件编号，点后是修订号。剧场、票据、画面和时间均为虚构。只在本页核稿，不会发送消息或调整试用范围。</p>
      <h3>一张完成页，能证明收到了票款吗？</h3>
      <p>有人说「我看到付款成功了」。我会先问他看到的是哪一面。要验收转圈有没有停，看同一台设备上的操作录像。要核实票款到账，去核对那笔交易的入账记录。多放几遍同一段录像也补不上后一张单。</p>
      <p>OpenAI 在 2026 年 2 月写过一次修复怎样交差。先重现故障，录下来。改完再操作应用，录第二段。后面还有提交评审、处理反馈和合并。作者特意说明，那套流程依赖自己仓库里的结构和工具。</p>
      <p>Anthropic 在评测指南里也问过一个相似的问题。对话里写着机票已订，预订库里到底有没有那笔记录？如果只能留下一个证据入口，我会把它放在读者最想追问的那个动词旁边。</p>
      ${sources(['learn/1/5/sec-5-1','产品 §5.1　报告的三层读法'],['source/OAI-02/s2-2','OpenAI　两次录像的顺序'],['source/Anth-12/s2-1','Anthropic　记录与结果'])}
    </section>
    <section id="ev-meeting">
      <h2>这部手机，是出事以后才升级的吗？</h2>
      <p>先让丙句引事发设备 C，再让客服更正那一页。原脚注点得开，原话也还在。拿它去开今天的会，听众会把这次报障算在哪一版？</p>
      <p>下面是负责人拿到的第一页。建议按现行原件重写，手稿仍由你改。把复测从「尚未复测」改到「同型手机未卡住」，看看哪句话变了，哪件事还要查。</p>
      ${meeting(s)}
      <p class="ft-note">这里让你轮流取用几份假设不同的底稿。C、D 每次替换都会产生新的修订号，抄件时间仍是原来的记录时刻。已经引用的文字不会跟着悄悄改写。重置会清空前三节的稿件和留底。</p>
      <h3>三句「还不知道」，要找三个人</h3>
      <p>客服最后五分钟断连，值班员要补的是时间。客服登记与手机附件说法相反，要请经手人核对两份原件各自在说哪一刻。桌面跑通，测试还要找一台同型手机。把这三处都写成「有八成把握」，谁也不知道接下来轮到自己做什么。</p>
      <p>即使同型手机也跑通了，报障人仍可能碰到偶发故障。若要按概率分派复核，先说清究竟在预测「这次能复现」还是「下次还有人投诉」，再查以往做出同样估计的案例中实际发生了多少。手上只有这一例，我会留下未知和补查办法。</p>
      <p>Symphony 团队在 2026 年 4 月写道，产品经理和设计师提完单，可以直接看到功能在真实产品中运行的视频。随手试个设想变得很便宜。作者也承认，有时整件交付都会做偏。发起变容易，这份材料更要让第一次接手的人迅速看清值得追查的反例。</p>
      ${sources(['learn/1/5/sec-5-2','产品 §5.2　分开处理三类未知'],['source/OAI-06/s4','Symphony　谁能发起，谁来验收'],['source/OAI-06/s9-2','复读　吞吐量没回答什么'])}
    </section>
    <section id="ev-audit">
      <h2>两张受理单，怎么会上只说一次？</h2>
      <p>客服要排回访，想知道收了几张单。测试要复盘，想知道涉及几次付款。同一份底稿可以回答两人。换一个统计单位，再到记录里找被并掉的那张。</p>
      ${notebook(s)}
      <p>第一层让负责人知道建议、反例和接下来找谁。第二层让有异议的人从句子回到原件。第三层给有权限的值班员，能查时间、排除项、合并办法和人工修改。三层要对着同一版稿。上面给你看的是去掉身份信息的演练副本。真实产品还得在读取底稿时核验权限，合上一个折叠栏起不到这个作用。</p>
      <p>负责人准同事试一次，是她在知道风险后做的选择。测试簿不能因此多出一次通过。下一份报告若只剩「已放行」，下一班很可能连尚未测过的手机也一起放了出去。</p>
      ${sources(['learn/1/4/sec-4-2','产品 §4.2　改口以后重算什么'],['learn/1/10/sec-10-1','产品 §10.1　把材料冻结在会前'],['learn/1/10/sec-10-2','只改一项，重验旧决定'])}
    </section>
    <section id="ev-layout">
      <h2>哪张投影片能离开讲解员？</h2>
      <p>另开一场会。你是编辑，可以看到四组人的记录。台下的人只读头两条，甲从左到右再换行，乙从上到下。若要让大家核对分发和报障的先后，你会把哪一行挪到备查页，让后面的补上来？</p>
      <p>两版用同一套材料。让甲版先讲发布和客服，留稿，再把测试提到前排。遮住样张，替听众复述并指出依据。把议题换成分派追查，看看原稿还管不管用。会后可以改成读整张投影片，备查页始终只在编辑手里。</p>
      ${layoutPanel(designStart())}
      <p class="ft-note">这是虚构的会议。两条是本次试读的限制，现实中未必有人按你的顺序看。真要比较排版，可以把两版随机分给没参加制作的人，给相同时间，收走画面，听他们复述。记下漏掉的反例、派错的人和读完所需的时间。</p>
      <p>Anthropic 2026 年 3 月的设计实验把整体设计、原创性、制作细节和功能性分开看。作者觉得模型通常更擅长后两项，刻意提高了前两项的分量。同一座虚构美术馆，第九轮是深色首页，第十轮改成可以穿过门洞的展厅。作者另外提到，有时自己更喜欢迭代中途的作品，也发现一句「博物馆品质」会让作品越做越像。</p>
      <p>这给我一个保留旧稿的理由。先让每一版都过事实、隐私和可读性这三关，再比较各自的设计帮助人完成了哪件事。OpenAI 把 <code>DESIGN.md</code> 和 <code>PRODUCT_SENSE.md</code> 列在仓库目录里。若由我来写这两页，会留下一对真实得失，连同当时要做的决定。下次换场合，就知道哪条经验值得重新试。</p>
      ${sources(['learn/1/5/sec-5-3','产品 §5.3　创意工作怎么验收'],['source/Anth-10/s2-1','Anthropic　四项准则与个人偏好'],['source/Anth-10/s3-1','美术馆的第九与第十轮'],['source/OAI-02/s2-4','OpenAI　仓库里的设计文档'])}
      <h3>值得留的中间稿，每一版都得请人审吗？</h3>
      <p>2026 年 6 月，Anthropic 介绍过两种做法。报告写完，把事实逐条交给不同的核查者。设计还在探索时，拿同一套准则比较几份候选。作者也提醒，多人复核可能多用许多 Token。这是做法建议，文中没有测出这样的投影片会少漏几条反馈。</p>
      <p>到了 12 月，同一家团队回看游戏制作器。用 Opus 4.5 时，每一阶段都请评审试用。换成 4.6，改在应用完成后验一次。另一项模拟客服实验里，让评审模型检查每一次工具调用，平均每单成本比基线高约 89%，准确率没有提高。这个数字只对应那项客服实验。</p>
      <p>我会保留可取回的中间稿，核实将要交出的每一句。换行和调间距时，先让编辑自己试读。若多次出现裁掉反例、错派追查，而且等到会前才发现已来不及改，我会把独立试读提前到第一次删行时。下一轮再数漏报和返工，看看早审有没有用。</p>
      ${sources(['source/Anth-25/s2-5','6 月　按事实核查与比较设计'],['source/Anth-25/s2-6','哪些任务不值得多人复核'],['source/Anth-21/s2-2','12 月　检查时点与图 3 的成本'])}
    </section>
    <section id="ev-screen">
      <h2>放映盘里只准放一个文件</h2>
      <p>剧场换片。今晚的短片《候鸟》有三句方言，导演要三句都带字幕。现场只收一个视频文件，用指定播放器。放映员说，「有人已经试映过了。还缺什么？」</p>
      <p>找出交接对象和那次试映的条件，只勾回答这句话需要的记录。四份材料都是本题虚构的验片笔记。</p>
      ${screening()}
    </section>`
  }

  function mutate(s,k,v){
    const i=s.active,line=s.lines[i]
    const edit=text=>{
      s.edition++
      s.edits.push(text)
      s.looked=true
      s.message=''
    }
    if(k==='cite'||k==='recite'){
      const old=line.cite
      const next=source(s,k==='recite'?old.key:v)
      if(code(next)===code(old))return
      edit(`${marks[i]}句改引 ${code(next)}，原引 ${code(old)}。`)
      line.cite=next
    }else if(k==='word'){
      if(v===line.word)return
      edit(`${marks[i]}句把「${article(s,i)}」改成「${wording[i][v]}」。`)
      line.word=v
    }else if(['device','test','feed','unit'].includes(k)){
      if(s[k]===v)return
      const before=labels(s)[k],was=count(s)
      const old=s.revs[k]?code(source(s,k)):''
      s[k]=v
      if(old)s.revs[k]++
      const desc=old?old+' → '+code(source(s,k)):k==='unit'?'统计口径':'客服记录'
      edit(desc+'，从「'+before+'」改为「'+labels(s)[k]+'」。')
      const affected=s.lines.flatMap(({cite},n)=>cite.key===k?[n]:[])
      s.revision=old?`${desc}。负责人的依据已更新。`:
        (k==='unit'?'只换了计数方法，受理单原件没变。':'五份原件原样保留，另核客服的覆盖时段。')+'原先：'+was+'现在：'+count(s)
      s.active=affected[0]??s.active
    }else if(k==='read'){
      s.examined=s.looked=true
      s.message=invalid(s)?'请先核'+invalid(s)+'。点句子可以逐处修改。':sealed(s)?'这版四句话都有据，会议副本已经留下。':'四句话都能回到原件。可以留下这一版，建议和决定分开记。'
    }else if(k==='bind'){
      s.examined=s.looked=true
      if(gaps(s).length){
        s.message='暂时不能留底。'+invalid(s)+'还经不起问。'
        return
      }
      if(s.bound)s.past.push(s.bound)
      s.bound=copy({...s,bound:null,past:[],owner:false})
      s.message='已留下'+number(s.edition)+'的稿子、证据与过程记录，还没有记入负责人的决定。'
    }else if(k==='owner'){
      s.bound.owner=true
      s.message='这一版另有一次内部演练决定，原建议与试验结果都没变。'
    }
  }
  function mount(host){
    const one=selector=>host.querySelector(selector)
    const node=name=>one('[data-ev-view="'+name+'"]')
    const control=name=>one('[name="ev-'+name+'"]')
    const button=name=>one('[data-ev-act="'+name+'"]')
    let visiting=null
    const lineButtons=[...host.querySelectorAll('[data-ev-line]')]
    const block=(name,on)=>button(name).setAttribute('aria-disabled',String(!!on))
    function html(key,value){
      const el=node(key)
      if(el.innerHTML!==value)el.innerHTML=value
    }
    function text(key,value){
      const el=node(key)
      if(el.textContent!==value)el.textContent=value
    }
    function focus(el){
      el.focus({preventScroll:true})
      el.scrollIntoView({block:'center',inline:'nearest'})
    }
    function setValues(state,fields){
      for(const k of fields){
        const el=control(k)
        if(el.type==='checkbox')el.checked=state[k]
        else if(el.value!==state[k])el.value=state[k]
      }
    }
    function changeList(k,items,value){
      const el=control(k)
      if(el.options[0]?.value!==Object.keys(items)[0]||
        el.options.length!==Object.keys(items).length||
        !Object.entries(items).every(([v,t],i)=>el.options[i].value===v&&el.options[i].textContent===t)){
        const frag=el.ownerDocument.createDocumentFragment()
        for(const [v,t] of Object.entries(items)){
          const opt=el.ownerDocument.createElement('option')
          opt.value=v
          opt.textContent=t
          frag.appendChild(opt)
        }
        el.replaceChildren(frag)
      }
      if(el.value!==value)el.value=value
    }
    function drawEditor(s){
      const active=s.lines[s.active],selected=audit(s,s.active)
      setValues(s,['device','test','feed','unit'])
      changeList('word',wording[s.active],active.word)
      control('cite').value=active.cite.key
      text('stamp',stamp(s))
      lineButtons.forEach((b,i)=>{
        const checked=audit(s,i)
        b.setAttribute('aria-pressed',String(i===s.active))
        b.querySelector('.ev-clause').textContent=article(s,i)+'。'
        b.querySelector('.ev-fn').textContent='〔'+code(s.lines[i].cite)+'〕'
        const mark=s.examined||checked.tag==='旧引文'||i===s.active&&s.looked
        b.querySelector('.ev-mark').textContent=mark?checked.tag:''
        b.dataset.evResult=mark?(checked.ok?'ok':'check'):''
      })
      const obsolete=active.cite.rev!==source(s,active.cite.key).rev
      button('recite').hidden=!obsolete
      html('leaf',leaf(s))
      text('clue',s.looked?marks[s.active]+'句 · '+selected.tag+'。'+selected.why:'')
      text('binding',s.message||'')
      block('bind',sealed(s))
      button('open-copy').hidden=!s.bound
      block('repair',!gaps(s).length)
      html('front',front(s))
      html('files',fileList(s))
      const old=gaps(s).filter(i=>audit(s,i).tag==='旧引文')
      text('revision',(s.revision||'')+(old.length?'稿上'+old.map(i=>marks[i]).join('、')+'仍引旧版。下面的现行原件可以逐条核对。':''))
      text('count',count(s))
      html('journal',register(s))
      html('trail',trail(s))
      if(!s.past.some(b=>b.edition===visiting))visiting=null
      one('[data-ev-history]').hidden=!s.past.length
      const choices={latest:s.bound?number(s.bound.edition)+' · 最近留底':'最近一版'}
      for(const b of [...s.past].reverse())choices['copy-'+b.edition]=number(b.edition)+(b.owner?' · 附内部演练决定':'')
      changeList('visit',choices,visiting?'copy-'+visiting:'latest')
      html('archive',archive(s,visiting))
      text('decision',currentDecision(s))
      block('owner',!sealed(s)||s.bound.owner)
    }
    function drawSlide(s){
      const live=one('[data-ev-slides]'),concealed=one('[data-ev-blind]')
      live.hidden=s.hidden
      concealed.hidden=!s.hidden
      for(const k of ['team','time']){
        html(k,projection(s,k))
        button('pick-'+k).setAttribute('aria-pressed',String(s.choice===k))
      }
      setValues(s,['purpose','reach','front',...trimKeys,...proofKeys])
      const version=versionOf(s)
      for(const k of trimKeys)control(k).disabled=!s[k]&&version.cut.length>=2
      text('trim',version.cut.length?'备查页收着'+names(version.cut)+'。'+(version.cut.length===2?'要换一行，先取消一项。':'取消勾选就能移回。'):'四条都在投影片上。')
      changeList('answer',answers[s.purpose],s.answer)
      text('seat',s.hidden?plateName[s.choice]+'　·　'+reach[s.reach]:'')
      block('keep',!s.choice||sameSlide(s.kept,version))
      block('cover',!s.choice)
      block('restore',!s.kept||!s.hidden&&sameSlide(s.kept,version))
      text('feedback',s.feedback)
      html('comparison',comparison(s))
      text('kept',!s.kept?'桌上还没留稿。':s.hidden&&!s.graded?'还有一份留稿。':'留稿　'+describe(s.kept)+'。当时要'+purpose[s.kept.purpose]+'，'+reach[s.kept.reach]+'。')
      text('earlier',s.hidden?'':s.earlier)
    }
    function drawFilm(s){
      setValues(s,['edit','sent','trial','last','plan','flip','final'])
      const why=defect(s),pass=s.submitted&&!why
      text('verdict',!s.submitted?s.stale?'原意见已改，请重新核对。':'':why||'放映盘只交第 6 版视频。试映时同名字幕文件也在，单独交这一份的效果待验。')
      one('[data-ev-twist]').hidden=!pass
      text('signed',pass&&s.done?flipDecision(s):'')
      block('submit',pass)
    }
    const panels={
      edit:{start:initial,apply:mutate,draw:drawEditor,tools:['edit','meeting','book'],targets:['device','test','feed','unit','cite','word','read','bind','recite','owner']},
      slide:{start:designStart,apply:designChange,draw:drawSlide,tools:['slide'],targets:['keep','restore','purpose','reach','front','answer','cover','uncover','pick-time','pick-team','recall',...trimKeys,...proofKeys]},
      film:{start:transferStart,apply:transferChange,draw:drawFilm,tools:['film'],targets:['edit','sent','trial','last','plan','flip','final','submit','sign']}
    }
    const map=new Map()
    function draw(p){
      for(const key of p.tools)block(key+'-undo',!p.history.length)
      p.draw(p.s)
    }
    for(const p of Object.values(panels)){
      p.s=p.start()
      p.history=[]
      for(const k of p.targets)map.set(k,p)
      for(const k of p.tools)for(const op of ['-undo','-reset'])map.set(k+op,p)
      draw(p)
    }
    function selectLine(n,jump=false){
      const p=panels.edit
      p.s.looked=true
      p.s.active=n
      drawEditor(p.s)
      if(jump)focus(lineButtons[n])
    }
    function dispatch(k,value,from){
      if(k==='visit'){
        visiting=value==='latest'?null:Number(value.slice(5))
        drawEditor(panels.edit.s)
        return
      }
      if(['bind','owner','open-copy'].includes(k))visiting=null
      if(k==='open-copy'){
        drawEditor(panels.edit.s)
        one('[data-ev-more=old]').open=true
        focus(button('owner'))
        return
      }
      if(k==='repair'||k==='return'||k==='noteback'){
        const s=panels.edit.s
        const stale=gaps(s).find(i=>audit(s,i).tag==='旧引文')
        selectLine(stale??gaps(s)[0]??s.active,true)
        return
      }
      const p=map.get(k)
      if(!p)return
      const rewind=k.endsWith('-undo'),restart=k.endsWith('-reset')
      if(restart){
        p.s=p.start()
        p.history=[]
        const box=p===panels.edit?'.ev-notebook':p===panels.slide?'.ev-layout':'.ev-transfer'
        one(box).querySelectorAll('details').forEach(d=>d.open=false)
        if(p===panels.edit)one('[data-ev-more="files"]').open=false
      }else if(rewind){
        if(!p.history.length)return
        p.s=p.history.pop()
      }else{
        const old=copy(p.s)
        p.apply(p.s,k,value)
        if(JSON.stringify(old)===JSON.stringify(p.s))return
        p.history.push(old)
      }
      draw(p)
      if(restart){
        if(k==='edit-reset')focus(lineButtons[p.s.active])
        else focus(control({slide:'purpose',book:'unit',film:'edit',meeting:'device'}[k.split('-')[0]]))
      }else if(k==='cover')focus(control('answer'))
      else if(k==='uncover'||k==='restore')focus(button('pick-'+p.s.choice))
      else if(k==='recite')focus(control('cite'))
      else if(from.closest('[hidden]'))focus(control('purpose'))
      else if(rewind)from.scrollIntoView({block:'nearest',inline:'nearest'})
    }
    host.addEventListener('click',event=>{
      const b=event.target.closest('button[data-ev-act],button[data-ev-line]')
      if(!b||b.closest('[hidden]')||b.getAttribute('aria-disabled')==='true')return
      if(b.hasAttribute('data-ev-line'))selectLine(Number(b.dataset.evLine))
      else dispatch(b.dataset.evAct,null,b)
    })
    host.addEventListener('change',event=>{
      const el=event.target
      if(!el.name?.startsWith('ev-')||el.disabled||el.closest('[hidden]'))return
      dispatch(el.name.slice(3),el.type==='checkbox'?el.checked:el.value,el)
    })
  }
  window.studyFeatures['1-5']={title:'这句「已修复」，脚注能证明吗？',menu,render,mount}
})()
