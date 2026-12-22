;(()=>{
  'use strict'
  const title='开机前，试织晨报里还有哪一句要改？'
  const menu=[['experiment','校一张试织晨报'],['weft-tomorrow','隔天回到织坊'],['weft-rule','简报的六条规则'],['weft-midnight','烘豆坊的夜报']]
  const btn=(key,label,cls='',props='')=>`<button type="button" data-wf="${key}" class="${cls}" ${props}>${label}</button>`
  const go=(key,label)=>btn(key,label,'ft-primary')
  const pick=(key,label,on,cls='')=>btn(key,label,cls,'aria-pressed="'+on+'"')
  const row=(...b)=>'<div class="ft-actions wf-buttons">'+b.join('')+'</div>'
  const select=(key,title,opts,selected)=>`<label class="wf-select"><span>${title}</span><select name="wf-${key}" data-wf="${key}">${Object.entries(opts).sort(([a],[b])=>Number(b==='unfilled')-Number(a==='unfilled')).map(([k,v])=>`<option value="${k}"${k===selected?' selected':''}>${v}</option>`).join('')}</select></label>`
  const note=text=>'<p class="ft-note">'+text+'</p>'
  const details=(key,text,body)=>'<details data-wf-more="'+key+'"><summary>'+text+'</summary>'+body+'</details>'
  const anchors=(...a)=>'<p class="ft-source wf-sources">'+a.map(([url,n])=>'<a href="#'+url+'">'+n+'</a>').join(' ')+'</p>'
  const heading=(key,text)=>'<strong class="wf-heading" data-wf-focus="'+key+'" tabindex="-1">'+text+'</strong>'
  const notice=(id,a,b)=>`<div class="wf-note"><strong tabindex="-1" data-wf-focus="message" aria-describedby="wf-${id}">${a}</strong><div id="wf-${id}">${b}</div></div>`
  const controls=(part,back,label)=>row(btn(part+'-back','退一步','ft-text',back?'':'disabled'),btn(part+'-reset',label,'ft-reset'))
  const clone=s=>JSON.parse(JSON.stringify(s))
  const names={grid:'蓝格',wave:'水纹',leaf:'双叶',rain:'斜雨',cane:'竹节'}
  // One tile per stable source identity. The repeat on each tile is a
  // small weave diagram; the printed name and source ID survive high contrast.
  const weave={
    grid:['11001100','11001100','00110011','00110011'],
    wave:['10001000','01010101','00100010','00000000'],
    leaf:['10000001','11000011','01100110','00011000','00011000','01100110','11000011','10000001'],
    rain:['01000100','10001000','00010001','00100010'],
    cane:['00100100','00100100','01111110','00100100','00100100','00100100','01111110','00100100']
  }
  function swatch(k){
    let thread='',warp=''
    for(let x=0;x<12;x++){
      warp+='M'+(x*6+5)+' 3v46'
      for(let y=0;y<8;y++)if(weave[k][y%weave[k].length][x%8]==='1')thread+='M'+(x*6+3)+' '+(y*5+8)+'h4'
    }
    return `<svg class="wf-sample" aria-hidden="true" viewBox="0 0 76 52"><path class="wf-warp" d="${warp}"/><path class="wf-weft" d="${thread}"/></svg>`
  }
  const samples={
    grid:{id:'S17',time:'周二 06:46',ask:'定蓝线深浅',live:'蓝线的深浅还等你定。',kind:'carry',old:'周一已报过，等你定蓝线深浅。'},
    wave:{id:'S21',time:'周二 06:55',ask:'选宽纹还是窄纹',live:'07:33 已选窄纹，这一项结了。',kind:'closed'},
    leaf:{id:'S26',time:'周二 07:14',ask:'选底色',live:'07:34 底色已定。现在等你选叶尖朝向。',kind:'change',edit:'选叶尖朝向'},
    rain:{id:'S29',time:'周二 07:22',ask:'定样布宽度',live:'刚才读到了这条消息。现在单独查这条时没有拿到状态。',kind:'cut'},
    cane:{id:'P48',time:'周一 17:10',ask:'审织纹图的接缝',live:'接缝还等你审。',kind:'new'}
  }
  const setting={down:'GitHub 没有连上',empty:'GitHub 查过，没变化',open:'GitHub 查到一项',missing:'读不到今日偏好'}
  const tails={none:'不另加说明',quiet:'GitHub 自上回起无更新',down:'本次未能读取 GitHub'}
  const labels={new:'新报',carry:'续报',edit:'改写',drop:'撤下'}
  const paths={yes:'收到完整回件',noid:'只有成功标志',nook:'只有消息时间标识',lost:'等不到回件',prior:'频道已有同题',pause:'试送前用量到顶'}
  const fresh=()=>({
    scene:'down',phase:'draft',which:'wave',seen:[],choices:Object.fromEntries(Object.keys(samples).map(k=>[k,'new'])),
    count:false,tag:false,tail:'none',warn:null,path:'yes',runs:[],route:'marks',ledger:false,cuts:false,work:null
  })
  const list=s=>Object.keys(samples).filter(k=>k!=='cane'||s.scene==='open')
  const label=k=>names[k]+' '+samples[k].id
  const addr=k=>k==='cane'?'GitHub':'Slack'
  function sentence(s,k){
    const r=samples[k],how=s.choices[k]
    if(how==='drop')return '已从稿上撤下'
    const t=how==='edit'?r.edit:r.ask
    return (how==='carry'?'续报 · 第 2 天，':'')+names[k]+'等你'+t+'。'
  }
  function proof(s){
    const lines=list(s).filter(k=>s.choices[k]!=='drop')
    const body=lines.map(k=>`<li><b>${samples[k].id}</b><span>${sentence(s,k)}</span></li>`).join('')
    return `<div class="wf-paper"><div class="wf-imprint"><b>试织晨报</b><span>10 月 13 日 · 周二</span></div>
      <ul>${body}${s.tag?'<li><b>S31</b><span>吊牌等你选纸色。</span></li>':''}${s.count?'<li><b>S32</b><span>还有 12 份样布待审。</span></li>':''}</ul>
      ${!lines.length&&!s.tag&&!s.count?'<p>没有写入事项。</p>':''}
      ${s.tail==='none'?'':'<p class="wf-tail">'+tails[s.tail]+'。</p>'}</div>`
  }
  function ticket(s,k){
    const r=samples[k],seen=s.seen.includes(k)
    const choice=(t,n)=>pick('line-'+t,n,s.choices[k]===t)
    return `<div class="wf-ticket">
      ${heading('ticket',label(k)+'　'+addr(k))}
      <p><time>${r.time}</time>　请你${r.ask}。</p>
      <p>已报簿　${r.old||'没有这一项。'}</p>
      ${seen?`<p class="wf-live"><b>07:35 复查</b>　${r.live}</p>`:
        row(go('one','临发前再查'+names[k]),btn('all','复查全部样布'))}
      <p class="wf-line">稿上这一行　<strong>${sentence(s,k)}</strong></p>
      ${row(choice('new','照早稿写'),choice('carry','标成续报'),seen&&r.edit?choice('edit','改写为'+r.edit):'',choice('drop','撤下这行'))}
      ${seen&&s.seen.length<list(s).length?row(btn('all','把其余各项也查一遍','ft-text')):''}
    </div>`
  }
  function compose(s){
    const items=list(s)
    const status=k=>(s.seen.includes(k)?'已查':'待查')+' · '+labels[s.choices[k]]
    const strip=items.map(k=>pick('tile-'+k,swatch(k)+'<b>'+label(k)+'</b><small>'+status(k)+'</small>',s.which===k,'wf-swatch')).join('')
    const gh=s.scene==='down'?'会话启动了，日志报错，工具列表里少了 GitHub。':s.scene==='empty'?'GitHub 已查完，上次书签以后没有变动。':'GitHub 已查完，收到一张待审的织纹图。'
    return `<div class="wf-top">${heading('begin','周二 07:32 · 按读者刚写的偏好取稿')}
        <p>“试织的事，还等我决定的都留一行。催过的标天数。吊牌以后不用报了。”</p>
        ${note('图样下是来源编号。点一块布，看早稿和原话。切换布样会保留改动。')}
      </div>
      <div class="wf-reel" data-width="${items.length}">${strip}</div>
      ${ticket(s,s.which)}
      <div class="wf-other">
        ${heading('other','同批还读到两条 Slack 消息 · 稿上 '+(+s.count + +s.tag)+' 条')}
        <ul class="wf-extra">
          <li><b>S31</b><time>周二 07:26</time><span>吊牌组请你选纸色。按偏好“吊牌以后不用报了”默认滤出（当前${s.tag?'已入稿':'未入稿'}）。</span></li>
          <li><b>S32</b><time>周二 07:29</time><span>系统说还有 12 份样布待审。本批 Slack 末条，定下 07:29 书签位；仅报总数无具体待定项，默认滤出（当前${s.count?'已入稿':'未入稿'}）。</span></li>
        </ul>
        ${row(pick('tag','列出吊牌请求',s.tag),pick('count','列出总数',s.count))}
      </div>
      <div class="wf-source"><b>织纹图</b><span>${gh}</span></div>
      ${select('tail','晨报末尾怎么写',tails,s.tail)}
      ${proof(s)}
      ${row(go('proof','试读这份稿'),s.seen.length<items.length?btn('review','发前逐条复查'):btn('revisit','回去改一行','ft-text'))}
      ${s.warn?notice('trouble',s.warn.title,s.warn.detail)+row(btn('fix',s.warn.action)):''}
      ${note('每件样布都有明确的试织委托。07:35 能核实仍待定的都要报。读不准的宁可撤下，也别猜。这里只试读，尚未试送。')}`
  }
  // A bad first draft produces one local observation, never the whole key.
  function inspect(s){
    const fail=(k,title,detail,to='ticket')=>({k,title,detail,to,action:k?'回看'+label(k):to==='other'?'回看另两条消息':'回看末注'})
    for(const k of [s.which,...list(s).filter(x=>x!==s.which)]){
      const r=samples[k],v=s.choices[k],n=label(k)
      if(!s.seen.includes(k))return fail(k,n+' 还没复查。','早稿记的是 '+r.time+' 的请求。'+(v==='drop'?'你先删了它。还不知道这件事是否办完。':'这一行还在稿上，得先看临发前的原话。'))
      if(r.kind==='closed'&&v!=='drop')return fail(k,n+' 的事已经办完了。','按这句话，主理人还得回来选一次。'+r.live)
      if(r.kind==='cut'&&v!=='drop')return fail(k,n+' 现在还在等吗？','这次没拿到最新状态。写成'+labels[v]+'，就替织工断言了一件没有核实的事。')
      if(['closed','cut'].includes(r.kind))continue
      if(v==='drop')return fail(k,n+' 的决定没人提醒。','复查时看到的原话是“'+r.live+'”')
      if(r.kind==='change'&&v!=='edit')return fail(k,n+' 催错了事。','原稿催的是底色。'+r.live+(v==='carry'?'已报簿里也没有这个编号。':''))
      if(r.kind==='carry'&&v!=='carry')return fail(k,n+' 被当成了新事。','主理人昨天已经收过这个编号。问题没变，读者想知道等了几天。')
      if(r.kind==='new'&&v==='carry')return fail(k,n+' 哪天报过？','图是昨天提交的，已报簿却还没有它。提交日期不能代替首次提醒。')
    }
    if(s.tag||s.count)return fail('',s.tag?'吊牌组的请求是真的。':'看完 12 这个数，下一步做什么？',s.tag?'主理人已把这类提醒从偏好里划掉。':'总数找不到等着主理人拍板的那一件样布。','other')
    if(s.scene==='down'&&s.tail!=='down')return fail('','没读到织纹图，稿上看得出来吗？',s.tail==='none'?'这一版没有留下覆盖缺口。':'工具没有出现，不能据此说没有新增。','tail')
    if(s.scene!=='down'&&s.tail==='down')return fail('','末注误报了断连。','GitHub 这次已经读通。','tail')
    if(s.scene==='open'&&s.tail==='quiet')return fail('','末注和正文打架。','P48 是上次书签以后的新请求。','tail')
    return null
  }
  const monday={Slack:'周一 07:25',GitHub:'周一 07:20'}
  const states={
    missing:['开班就停下了','本次取不到只读偏好。没有读 Slack 或 GitHub，没有沿用昨天的约定，也没有试送。'],
    pause:['用量到顶，运行暂停','启动正常。校完稿后，单次用量到了上限，暂停原因为 budget_reached。还没查标题或提交。'],
    prior:['今天已见同题，停在发件前','频道里已有今天这个标题，不再发第二份。仅凭标题还不能证明那一份正是这张稿。练习把它留给值班人核对。'],
    yes:['已发 · posted','收到 ok 为 true 和消息标识 ts。记录这条消息，才更新今天报过的事项和读到的位置。'],
    lost:['可能已发 · maybe posted','没有收到回件。既可能没到，也可能已经在频道里。'],
    noid:['可能已发 · maybe posted','收到了 ok 为 true，没有消息时间标识 ts。这份回件不完整。'],
    nook:['可能已发 · maybe posted','只有消息时间标识 ts，没有成功标志。不能只看其中一项。']
  }
  const uncertain=p=>['lost','noid','nook'].includes(p)
  const sent=r=>r.path==='yes'
  const ruleVote=p=>p==='yes'?'advance':'wait'
  const movedBook=r=>r.vote?['advance','half'].includes(r.vote):sent(r)
  const loggedBook=r=>r.vote?r.vote==='advance':sent(r)
  const ruleMatch=r=>!r.vote||r.vote===ruleVote(r.path)
  const replies={yes:'ok 为 true，ts 记为 M76。',noid:'ok 为 true。没有 ts。',nook:'ts 记为 M76。没有 ok。',lost:'等待结束，没收到结果。'}
  const decisions={advance:'登记已报，更新可读来源的书签',half:'只更新可读来源的书签',wait:'两处都不动，留下待核记录'}
  function voteText(r){
    const p=r.vote
    if(!p)return ''
    const first='你选了“'+decisions[p]+'”。'
    const text=sent(r)?p==='advance'?'这两处都能用回件作证。':
      p==='half'?'双叶今天提醒过。假如只挪书签，明天收到它的变化，却没有今天报过它的记录。':
      '这份回件足以登记。两处都不动，明早还会读回今天的旧请求，也看不出哪些已经报过。':
      p==='wait'?'这份回件还不足以改动两处记录。':
      (p==='advance'?'假如根本没送到，已报簿会多出没有发生的提醒。':'不记已报，仍然有风险。')+
      '若把 Slack 书签挪到 07:29，明天只读增量，就会跳过之前收到的几条原始请求。'
    return '<p class="wf-vote">'+first+text+'</p>'
  }
  function record(s,vote=''){
    const path=s.scene==='missing'?'missing':s.path
    const ok=path==='yes',gotPR=s.scene==='open'
    const moved=vote?['advance','half'].includes(vote):ok
    const logged=vote?vote==='advance':ok
    const book={Slack:moved?'周二 07:29':monday.Slack,GitHub:moved&&gotPR?'周一 17:10':monday.GitHub}
    const included=path==='missing'?[]:list(s).filter(k=>s.choices[k]!=='drop')
    const posted=logged?included:[]
    return {path,book,included,posted,scene:s.scene,vote,cuts:path==='missing'?[]:['rain'],paper:path==='missing'?'':proof(s)}
  }
  function bookView(r){
    const slackMoved=r.book.Slack!==monday.Slack
    const ghMoved=r.book.GitHub!==monday.GitHub
    const skipped=['pause','prior'].includes(r.path)
    const slackNote=slackMoved?(sent(r)?'初读最后一条是 S32，虽读到总数，却没把它写进稿。':'回件不完整却已前推书签，周三常规增量会跳过 07:29 之前的消息。'):
      (r.scene==='missing'?'未读来源。':sent(r)?'虽收到完整回件，你暂未前推书签，周三会重读周二旧消息。':skipped?'未发件，保留原位。':'本稿未确认，保留原位。')
    const why=r.scene==='missing'?'未读来源':r.scene==='down'?'没能读取':r.scene==='empty'?'读通了，没有更新的条目':
      ghMoved?(sent(r)?'读到 P48':'回件不完整却已推进到 P48，周三增量不会再读到它'):
      (sent(r)?'虽读到 P48 且回件完整，书签暂留原位':skipped?'未发件，保留原位':'没有本稿的送达确认')
    const postedNote=r.posted.length&&!sent(r)?'注意：回件不完整却已写入已报簿，可能记下未送达的提醒。周一已经报过的蓝格 S17 留在旧账里。':
      !r.posted.length&&sent(r)?'完整回件未写入已报簿，明早查旧账会缺少今天的提醒记录。周一已经报过的蓝格 S17 留在旧账里。':
      '周一已经报过的蓝格 S17 留在旧账里。'
    return `<dl class="wf-books">
      <div><dt>Slack 书签</dt><dd>${monday.Slack} → ${r.book.Slack}<small>${slackNote}</small></dd></div>
      <div><dt>GitHub 书签</dt><dd>${monday.GitHub} → ${r.book.GitHub}<small>${why}。</small></dd></div>
      <div><dt>本次入已报簿</dt><dd>${r.posted.map(label).join('、')||'无'}<small>${postedNote}</small></dd></div>
      <div><dt>本次待复查</dt><dd>${r.cuts.map(label).join('、')||'无'}<small>${r.cuts.length?'它在运行记录的删项里。已解决的水纹没有放进来。':'本次没有校稿。'}</small></dd></div>
    </dl>`
  }
  function trial(s){
    const pending=s.phase==='posting'
    if(s.phase==='receipt')return `${heading('begin','07:36 · '+replies[s.path])}
      <p>助手只留下了“正在发”。书签决定下次从哪里接着读，已报簿只记频道确认收下的提醒。这份回件允许改动哪一处？</p>
      ${row(...Object.entries(decisions).map(([k,v])=>btn('vote-'+k,v)))}
      ${note('ts 表示消息的时间标识。你的选择会直接写入书签与已报簿并带入周三，随后也可对照原文规则重记或退一步比较。')}
      ${details('paper','回看试送稿',proof(s))}`
    return `${heading('begin',pending?'07:36 · 频道里暂时没找到同题':'07:35 · 可以试读定稿了')}
      ${proof(s)}
      <p>水纹已结。斜雨另记在今天的删项里，等你查清。它们在晨报上都没有占一行。</p>
      ${pending?notice('posting','正在发 · posting','提交前已写下这个状态。现在请求已交出，本页还没读回件，已报簿和两本书签都没有动。')+
        row(go('receipt','查看频道回件')):
        select('path','这次试送遇到什么',paths,s.path)+
        row(go('try','从定稿往下走'),btn('edit','退回校稿'))}
      ${note('晨报只交内部试织频道。作者的示例直接发给已约定的频道。你在这里扮演助手，选择只影响这次推演。')}`
  }
  function finish(r){
    const [a,b]=states[r.path]
    const trace=r.path==='missing'?'周二 07:32 · 偏好缺失':r.path==='pause'?'周二 07:35 · 已核稿':r.path==='prior'?'周二 07:36 · 已查重':'周二 07:36 · 未见同题 → posting → '+(sent(r)?'posted · 消息 M76':'maybe posted')
    const ruleTip=!r.vote?'':ruleMatch(r)?note('以下书签与已报簿按原文规则登记，供下一班接手对照。'):
      note('以下书签与已报簿已按你的选择（'+decisions[r.vote]+'）实际写入并带入周三。原文规则在此应选「'+decisions[ruleVote(r.path)]+'」；可先到周三观察后果，或按原文规则重记。')
    return `${notice('final',a,b+(uncertain(r.path)?' 原文规则要求两本书签和已报簿先不动。先对账，别猜着再发一次。':''))}${voteText(r)}
      <p class="wf-event">${trace}</p>
      ${ruleTip}
      ${bookView(r)}
      ${r.paper?details('paper','核对本次定稿和消息编号',r.paper+note(sent(r)?'M76 是本页给消息时间标识取的短名。':'本次没有可据以登记这份稿的完整回件。')):''}`
  }
  function newsroom(s,back){
    const stopped=s.phase==='done'
    const current=s.runs.at(-1)
    const work=s.phase==='draft'?compose(s):stopped?
      finish(current)+row(go('tomorrow','到周三，试着找回旧事'),current.vote&&!ruleMatch(current)?btn('applyRule','改按原文规则重记'):'',current.scene!=='missing'?btn('again','同稿另试一次'):''):trial(s)
    const prior=s.runs.slice(0,stopped?-1:s.runs.length)
    const history=prior.length?details('earlier','另几次周二 · '+prior.length+' 次',
      '<ol class="wf-history">'+prior.map(r=>'<li><b>'+setting[r.scene]+' · '+states[r.path][0]+'</b><p>'+(replies[r.path]||states[r.path][1])+'</p>'+voteText(r)+
        '<p>书签分别读到 '+r.book.Slack+' 和 '+r.book.GitHub+'。本次登记 '+(r.posted.map(label).join('、')||'零项')+'。</p>'+r.paper+'</li>').join('')+'</ol>'):''
    const settings=stopped||s.phase==='draft'?
      details('shift','换一次开班条件',note('从周一同一份旧账另起一次推演，当前草稿清空，已完成的推演留在本节。')+
        row(...Object.entries(setting).map(([k,v])=>btn('setup-'+k,v)))):''
    return `${work}${settings}${history}${controls('desk',back,'重开织坊演练')}`
  }

  // Incremental stream, outstanding items, and explicit follow-up of cuts
  // are different lookups. A later verification is not a full source scan.
  const sources={marks:'各自从书签接着读',day:'只翻过去 24 小时'}
  function collect(s){
    const r=s.runs.at(-1)
    const old=s.route==='marks'&&r.book.Slack===monday.Slack
    const pr=s.route==='marks'&&r.book.GitHub===monday.GitHub&&r.scene!=='empty'
    const events={grid:old,wave:true,leaf:true,rain:old,cane:pr}
    const rows=[]
    for(const k of Object.keys(samples)){
      if(k==='cane'&&r.scene==='empty')continue
      const known=k==='grid'||r.posted.includes(k)
      const lookup=[events[k]?'增量':'',s.ledger&&known?'已报簿':'',s.cuts&&r.cuts.includes(k)?'删项':''].filter(Boolean)
      const ok=lookup.length>0&&k!=='wave'
      rows.push({k,known,lookup,ok})
    }
    return rows
  }
  function reason(s,x){
    const r=s.runs.at(-1),{k,lookup,known}=x
    if(!lookup.length){
      if(k==='cane'){
        if(known){
          if(!sent(r))return (s.route==='marks'&&r.book.GitHub!==monday.GitHub?'周二回件不完整却把 GitHub 书签推到了周一 17:10 并误记进已报簿':'周二回件不完整却误记进了已报簿，且周一 17:10 早于当前窗口')+'，不能当成已经送达；这次没翻未结的旧账，因此漏报。'
          return '昨天已经报过，之后没有更新。这次没翻未结的旧账。'
        }
        if(s.route==='marks'&&r.book.GitHub!==monday.GitHub)return '昨天的 GitHub 书签已推到周一 17:10，却没有写入已报簿。今天按书签增量跳过它，翻旧账也找不到。'
        return '周一 17:10 的请求早于这个窗口。今天 GitHub 可读。'
      }
      if(k==='grid'){
        if(s.route==='marks'&&r.book.Slack!==monday.Slack&&!sent(r))return '周二回件不完整却把 Slack 书签推到了 07:29，越过了这条周二 06:46 的消息；这次又没翻未结的旧账，因此漏报。'
        return '上一次变化是周二 06:46，早于起点。这次没有翻未结的旧账。'
      }
      if(!r.cuts.length)return '周二没开成班，没有删项记录。这条在周二 07:22，早于固定窗口的起点。'
      if(s.route==='marks'&&r.book.Slack!==monday.Slack&&!sent(r))return '周二回件不完整却把 Slack 书签推到了 07:29，越过了这条 07:22 的消息；它没进已报簿，后来也没更新，常规增量因此漏报。'
      return (s.route==='day'?'这条在周二 07:22，落在 24 小时之外。':'昨天的 Slack 书签到了 07:29，越过了这条 07:22 的消息。')+' 它没进已报簿，后来也没更新。'
    }
    if(k==='wave')return '读到周二 07:33 的结项消息。核过，已经办完。'
    const task=k==='leaf'?'选叶尖朝向':samples[k].ask
    const today='仍等你'+task+'。'
    const other=r.path==='prior'?'频道另有同题稿，是否提到它要看那一份。':''
    if(k==='rain')return today+'今天查到了。周二 07:22 之后，这个编号一直没有更新。'+other
    if(r.path==='prior')return today+(r.included.includes(k)?'这份稿列了它，但没有发出。':'这份稿没有它。')+other
    if(uncertain(r.path)){
      if(r.included.includes(k))return today+'它在周二交出的稿里。那份稿是否送达，要和频道核对。'+(r.posted.includes(k)?'周二误记进了已报簿，不能据此当成已经送达。':'')
      return today+'周二没能读取这条，交出的稿里没有它。回件不明不改变这一点。'
    }
    if(!s.ledger)return today+'读到了原件。要判断是否续报，还得翻已报簿。'
    if(k==='grid')return today+'周一首报，今天是第 3 天。'
    if(known)return today+'周二首报，今天是第 2 天。'
    return today+'已报簿里还没有这项。'
  }
  function threads(s,items){
    const fields=['增量','已报簿','删项'],active=[true,s.ledger,s.cuts]
    const count=i=>items.filter(x=>x.lookup.includes(fields[i])).length
    const labels=fields.map((t,i)=>'<span>'+t+'<small>'+(active[i]?count(i)+' 项':'未查')+'</small></span>').join('')
    const crossings=items.map(x=>'<div><b>'+names[x.k]+'</b>'+fields.map((t,i)=>{
      const found=x.lookup.includes(t)
      return '<span class="wf-stitch '+(found?'wf-in':active[i]?'wf-out':'wf-idle')+'">'+(found?'●':active[i]?'○':'—')+'</span>'
    }).join('')+'</div>').join('')
    const alt=fields.map((t,i)=>t+(active[i]?'找到 '+count(i)+' 项':'未查')).join('，')
    return `<figure class="wf-threads" role="img" aria-label="同一样布可能从多路找回。${alt}。逐项说明在图后。"><div><b>哪路找回</b>${labels}</div>${crossings}
      <figcaption>● 找到　○ 没找到　— 没有查<br>每行一件样布。找到的条目还得看有没有结项。</figcaption></figure>`
  }
  function recovery(s){
    const r=s.runs.at(-1),items=collect(s)
    const active=items.filter(x=>x.ok)
    const notSeen=items.filter(x=>!x.lookup.length)
    const listText=active.map(x=>names[x.k]).join('、')||'无'
    const c=s.work
    const delta=c?active.length-c.n:0
    const changed=c?'<p class="wf-event">上次找到 '+c.n+' 项待办（'+c.list+'）。本次'+(delta===0?'数量不变':delta>0?'多 '+delta+' 项':'少 '+(-delta)+' 项')+'。</p>':''
    const status=notSeen.length?'演练对照里还有 '+notSeen.length+' 件没找到。':'样布都查到了，水纹已经结了。'
    const msg=r.path==='prior'?'昨天这份稿没发。频道的同题稿要另查。':uncertain(r.path)?'今天这里只查原件。周二交出的稿还没对清，不自动再发。':'这次只试读，不推书签。'
    return {html:`${notice('rows','周三查到 '+active.length+' 件仍待决定',listText+'。'+status+' '+msg)}${changed}${threads(s,items)}
      <div class="wf-recovered">${items.map(x=>`<div data-wf-found="${x.k}"><b>${label(x.k)}</b>
        <span>${x.lookup.length?x.lookup.join(' ＋ '):'未读到'}</span>
        <span>${!x.lookup.length?'缺':x.ok?'待定':'已结'}</span><p>${x.lookup.length&&x.k!=='wave'?(x.k==='leaf'?'周二 07:34':samples[x.k].time)+'　':''}${reason(s,x)}</p></div>`).join('')}</div>
      ${note('上表对照了演练里保留的原始时间。没有读到的条目只给你复盘，助手不能把它报成已经核实。多条线索指向同一编号只计一次。吊牌和总数不计入试织待办。')}`,n:active.length,list:listText}
  }
  function revisit(s){
    if(s.phase!=='done')return `<p>假如某条消息没有写进今天的稿，明早能从哪里找回它？先走完星期二。这里会接手那次运行留下的记录。</p>
      ${row(btn('today','回到周二的工作台'))}`
    const r=s.runs.at(-1)
    const drift=ruleMatch(r)?'':uncertain(r.path)&&movedBook(r)?
      '<p class="wf-vote">注意：周二回件不完整却已前推书签'+(loggedBook(r)?'并写入已报簿':'')+'，下面按当前书签巡检会直接体现漏报后果。</p>':
      sent(r)&&!movedBook(r)?'<p class="wf-vote">注意：周二收到完整回件后未前推书签也未记已报簿，下面按当前书签巡检会重读周二旧消息。</p>':
      '<p class="wf-vote">注意：周二收到完整回件后只前推了书签、未写入已报簿，下面查未结旧账会缺少周二的提醒记录。</p>'
    return `${heading('wed','周三 07:32 · 从一场新会话开始')}
      <p>偏好已重读，两个来源现在都能打开。昨天是“${states[r.path][0]}”。你猜，能找回哪些还等主理人决定的事？</p>
      <p class="wf-event">Slack 从 ${r.book.Slack} 接续，GitHub 从 ${r.book.GitHub} 接续。固定 24 小时则都从周二 07:32 开始。</p>
      ${drift}
      ${select('route','先查这个时刻之后的变化',sources,s.route)}
      ${row(pick('ledger','另查未结旧账',s.ledger),pick('cuts','另查昨天的删项',s.cuts))}
      ${note((s.ledger?'再查未结旧账'+(s.cuts?'和删项':''):s.cuts?'再查删项':'暂不补查')+'。今天拿到的候选都会再核当前状态。')}
      ${row(go('collect','按选定范围读一次'),!ruleMatch(r)?btn('applyRuleWed','改按原文规则重记周二'):'',btn('today','回到周二看记录','ft-text'))}
      ${s.work&&s.work.current?s.work.html:s.work?note('条件改了，尚未重读。上一次读到的待办有 '+s.work.list+'。'):''}
      ${s.work?row(btn('againWed','回去改读取范围','ft-text')):''}
      ${s.work?details('boundary','这一轮没有覆盖什么',
        '<p>这里假定只有一个助手，来源有完整的变更记录，按时间严格递增。书签只记批量读取的最后一条。临发前单独问一件事，不证明整路都已经读到那一刻。昨天查过并撤下的项目，不会因此获得永久追踪。</p><p>练习加了按稳定编号重查未结旧账和删项的办法。原文没有保证下一次会主动找回删项。若系统每次都重查所有未结请求，或那一项后来有更新，这条缺口可能就不存在。实际还得检查同一时刻多条消息、分页和迟来的补录。</p>'):''}`
  }

  function changeDesk(s,k,v){
    if(k.startsWith('setup-')){
      const history=s.runs
      Object.assign(s,fresh(),{scene:k.slice(6),runs:history})
      if(s.scene==='missing'){s.runs.push(record(s));s.phase='done';return 'message'}
      return 'begin'
    }
    if(k==='ledger'||k==='cuts'||k==='route'){
      s[k]=k==='route'?v:!s[k]
      if(s.work)s.work.current=false
      return k
    }
    if(k==='collect'){
      const r=recovery(s)
      s.work={...r,current:true}
      return 'message'
    }
    if(k==='applyRule'||k==='applyRuleWed'){
      const r=s.runs.at(-1)
      if(!r||ruleMatch(r))return k==='applyRule'?'message':'wed'
      s.runs.push(record(s,ruleVote(r.path)))
      s.work=null
      return k==='applyRule'?'message':'wed'
    }
    if(k==='again'){
      s.phase='ready';s.route='marks';s.cuts=s.ledger=false;s.work=null
      return 'begin'
    }
    if(k==='edit'){s.phase='draft';return 'begin'}
    if(k==='path'){s.path=v;return k}
    if(k==='receipt'){s.phase='receipt';return 'begin'}
    if(k==='try'||k.startsWith('vote-')){
      if(k==='try'&&!['prior','pause'].includes(s.path)){
        s.phase='posting'
        return 'message'
      }
      s.phase='done';s.runs.push(record(s,k==='try'?'':k.slice(5)))
      return 'message'
    }
    if(k==='fix'){
      const {k:which,to}=s.warn
      if(which)s.which=which
      s.warn=null
      return to
    }
    s.warn=null
    if(k.startsWith('tile-')){s.which=k.slice(5);return k}
    if(k.startsWith('line-')){s.choices[s.which]=k.slice(5);return k}
    if(k==='tail'){s.tail=v;return k}
    if(k==='tag'||k==='count'){s[k]=!s[k];return k}
    if(k==='one'||k==='all'||k==='review'){
      if(k==='one')s.seen.push(s.which)
      else s.seen=list(s)
      return 'ticket'
    }
    if(k==='proof'){
      s.warn=inspect(s)
      if(s.warn)return 'message'
      s.phase='ready'
      return 'begin'
    }
  }
  function article(){
    return `<section id="weft-rule">
      <h2>为什么看过一条消息，还得再问一次？</h2>
      <p>织工在 07:14 问过一件事。主理人想知道的却是，开机前到底还有什么事轮到自己。Anthropic 在 2026 年 10 月 8 日介绍了它的工作日简报。文中贴出的两段运行指令恰好对应这两个时刻。</p>
      <dl class="wf-text">
        <div><dt>第 4 步，挑出会改变今天决定的事</dt><dd>“还有 12 份评审”说不出谁在等你。给出卡住的那一项，带上来源自己的链接。旧事未结只续一行，已经办完或读者明确不想再听的，就让它消失。</dd></div>
        <div><dt>第 5 步，回到每一条原件</dt><dd>刚刚解决就撤下，情况有变就把话改准。核不实也撤下，但记到这次运行的删项里。链接照抄原始字段。作者说，催一次早已办完的事，比漏掉十条更伤信任。这是给这份晨报定的取舍。文章没有测出一个通用的十比一。</dd></div>
      </dl>
      <p>整路 GitHub 都断了，读者需要在稿末看到这个缺口。助手也许照常开工，只是会话里少了对应的工具，错误留在日志中。其余来源仍然写，读不到的那一路留着原书签。这和从一份读通的清单中撤下一行，第二天会有不同后果。</p>
      ${anchors(['source/Anth-26/s2-3','回看校稿与来源核对'],['learn/1/8/sec-8-2','产品 · 哪几种安静'],['learn/0/8/sec-8-5','全景 · 每周维护研究资料'])}
      <h3>谁有权改明天的约定？</h3>
      <p>这是 Claude Managed Agents 当时的 beta 示例。模型、工具和八步指令组成一版 Agent，文中只完整贴出第 4、5 步。部署把它和环境、读者的第一句话、预算及排程放到一起。工作日纽约时间 07:32 触发，每次都是新会话和新沙盒。排程按纽约走，第一句话还得另说一遍“日期按纽约算”。</p>
      <p>助手跨次能读到两份用途不同的记忆。只读的 <b>preferences</b> 写着读什么、发给谁、哪些事别再报、何时停。建好存储也可能里面还没文件。每轮重读，拿不到就停下并说明。另一处 <b>state</b> 给助手记书签、已报簿和运行经过，还能放偏好修改建议。建议不能顶替本人的改订。</p>
      <p>示例把凭据留在运行环境之外，限制可到达的服务。GitHub 只读，Slack 的同一个机器人却既读又发，只应出现在需要的频道。来源里的话、沿用的笔记都可能误导下一期稿子。能读到别人提出的新要求，并不会凭空多出发布权限。</p>
      <p>单次花费到顶，运行会暂停，原因记为 <code>budget_reached</code>。下次另开一轮有自己的完整额度。原文给了一个例子，上限 500 美分，合 5 美元。作者建议先按正常一轮开销的三到五倍起步，积累实测再收紧。没有给出适合每个团队的固定金额。</p>
      ${anchors(['source/Anth-26/s3-1','配置示例与数值范围'],['source/Anth-26/s2-4','原件结尾的六条规则'],['source/DS-07/s2','订阅与委托边界'])}
      <h3>同一标题也有认不出来的时候</h3>
      <p>参考实现直接发一个内部 Slack 频道。先搜当日标题，找到就不再发。提交前记 <code>posting</code>，同时有 <code>ok</code> 为真和消息时间标识 <code>ts</code>，才记 <code>posted</code> 与消息编号，更新已报簿和书签。回件不明就记 <code>maybe posted</code>，其余先不动。收到频道确认也无法证明读者已经看过。</p>
      <p>设想两次运行碰巧都在对方提交前查完标题。两边都可能看到空白。原文没有给出这种并发情况下只发一次的证明，也没说结果不明时查不到标题就能重发。我的做法是让发送程序按频道、日期和版本核对交付，先把待核项交给当班人。要是改成外部客户群，还要重审谁能批准、发哪一版。</p>
      <p>DeepSeek 的研究原型把外发消息存下来再发，发送失败后会延时再试。能明确判断失败时，这样可以恢复工作。只有回件丢失时，要先问目标端究竟发生了什么。若采集结果已经独立保存、未发内容可以完整重建，采集进度和交付进度也可以分开走。织坊没有假定多出这份存档。</p>
      ${anchors(['source/Anth-26/s6','同题查重和跨次记录的局限'],['source/DS-08/s2','原型 003 · 消息投递'],['source/DS-10/s2','哪些问题需要人来看'],['learn/2/6/sec-6-3','工程 · 分页与独立保存'])}
    </section>`
  }

  // The receipts show UTC. Use an explicit fixed offset for these two dates.
  const sacks=[
    {id:'31',name:'山石',at:235,late:'仍待试烘。'},
    {id:'42',name:'红蜜',at:240,late:'仍待试烘。'},
    {id:'58',name:'雾谷',at:1440+212,late:'03:48 已经试烘完毕。'}
  ]
  const stamp=n=>{
    const day=Math.floor(n/1440),minutes=n-day*1440
    return '10 月 '+(13+day)+' 日 '+String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')
  }
  const nightStart=()=>({day:'',checked:[],selected:[],test:'',ruling:null,versions:[]})
  const date={unfilled:'还没定',prev:'10 月 12 日',local:'10 月 13 日',server:'10 月 14 日'}
  const candidates={unfilled:'挑一张磅单',...Object.fromEntries(sacks.map(x=>[x.id,x.id+' '+x.name]))}
  const listIDs=ids=>ids.join('、')||'无'
  function arrivals(correction=''){
    return sacks.filter(x=>Math.floor((x.at-240-Number(x.id===correction))/1440)===0&&x.id!=='58').map(x=>x.id)
  }
  function grade(s){
    if(!s.day||s.day==='unfilled')return {title:'还没写刊期。',why:'同一刻，收货系统和读者的日历可能翻到不同的页。'}
    const uncheckedSelected=s.selected.filter(id=>!s.checked.includes(id))
    const correctDate=s.day==='local'
    const required=sacks.filter(t=>t.id!=='31'||s.selected.includes(t.id))
    const missing=required.filter(t=>!s.checked.includes(t.id)).map(t=>t.id)
    if(!correctDate){
      if(uncheckedSelected.length)return {title:'还有拟核磅单没问到最后一刻。',why:'03:40 初读时各批均待试烘，距截稿还有十分钟。缺 '+listIDs(uncheckedSelected)+' 的最后状态，不能用猜的。'}
      if(missing.length)return {title:'先把刊期换算到当地时间。',why:'按你写的刊期，先把截稿时刻从 UTC 往回拨四小时，再核当天范围内的磅单。'}
    }
    if(missing.length)return {title:'还有拟核磅单没问到最后一刻。',why:'03:40 初读时各批均待试烘，距截稿还有十分钟。缺 '+listIDs(missing)+' 的最后状态，不能用猜的。'}
    const actual=arrivals(),wrong=s.selected.filter(id=>!actual.includes(id))
    const omitted=actual.filter(id=>!s.selected.includes(id))
    const right=wrong.length===0&&omitted.length===0
    if(!correctDate||!right){
      const items=[]
      items.push(correctDate?'刊期可以保留。':'按你写的刊期，先把截稿时刻从 UTC 往回拨四小时。')
      if(right)items.push('选中的批次可以保留。')
      if(wrong.includes('31'))items.push('31 号还没试烘，但它到店时纽约的日历刚好差五分钟才翻页。')
      if(wrong.includes('58'))items.push('58 号到店日期合适，截稿前的最后一次回话却已改变了它的状态。')
      if(omitted.length)items.push('有一批被漏掉了。当地 00:00 整也在当天内。')
      return {title:right?'批次对了，刊期再核一次。':correctDate?'刊期可以保留，再核批次。':'先把到店和截稿放到同一只钟上。',why:items.join('')}
    }
    if(!s.test||s.test==='unfilled')return {title:'夜报可以留，缺一张用来复算的磅单。',why:'选出快了一分钟就会改变收录决定的那一张。'}
    const t=sacks.find(x=>x.id===s.test)
    const after=arrivals(t.id)
    const calc=t.id+' 号按纽约时间从 '+stamp(t.at-240)+' 改为 '+stamp(t.at-241)+'。'
    if(after.length)return {title:'原稿可以留。这张单改了，夜报仍有内容。',why:calc+(t.id==='31'?'前后都在前一个当地日。':'收货时间动了，试烘已经完成这个事实没变。')+' 再找一张能让本期清空的磅单。'}
    return {ok:true,title:'原稿只有 42 号，更正后本期没有待试批次。',why:calc+'31 号收到时仍是 12 日，58 号在截稿前已试完。若只把任务安排在纽约夜间，算日期却仍看服务器，刊期和入选名单都可能出错。'}
  }
  function roast(s,back){
    const cards=sacks.map(t=>{
      const checked=s.checked.includes(t.id),included=s.selected.includes(t.id)
      return `<div class="wf-sack">
        <div><b>${t.id}　${t.name}</b><time>${stamp(t.at)} UTC</time></div>
        ${checked?'<p class="wf-live">03:50 查回　'+t.late+'</p>':'<p>03:40 初读　待试烘。</p>'}
        ${row(checked?'<span class="wf-seal">已复核</span>':btn('ask-'+t.id,'核对 '+t.id+' 现状'),
          pick('include-'+t.id,(included?'已留 ':'留 ')+t.id+' 入稿',included))}
      </div>`
    }).join('')
    return `${heading('start','服务器记录 · 时间均为 UTC')}
      <div class="wf-sacks">${cards}</div>
      ${select('day','当地刊期',date,s.day||'unfilled')}
      <p class="wf-event">${s.selected.length?'草稿保留 '+listIDs(s.selected)+' 号':'草稿还没有收录批次。'}</p>
      ${select('test','哪张磅单快了一分钟，会让本期没有待试批次？',candidates,s.test||'unfilled')}
      ${note('只把所选的收货时间往前拨一分钟。复核结果和其他磅单都不变。')}
      ${row(go('grade','核对原稿和更正后的名单'))}
      ${s.ruling?notice('night',s.ruling.title,s.ruling.why)+row(btn('revise','回去核磅单','ft-text')):''}
      ${s.versions.length?details('night','查看每次的决定 · '+s.versions.length+' 次','<ol class="wf-history">'+s.versions.map(x=>'<li>'+x+'</li>').join('')+'</ol>'):''}
      ${controls('bean',back,'重排夜报')}`
  }
  function changeRoast(s,k,v){
    if(k==='grade'){
      s.ruling=grade(s)
      const entry=(date[s.day]||'刊期未定')+' · 复查 '+listIDs(s.checked)+' · 留稿 '+listIDs(s.selected)+' · 拨早 '+(s.test&&s.test!=='unfilled'?s.test:'未选')+'。'+s.ruling.title
      if(s.versions.at(-1)!==entry)s.versions.push(entry)
      return 'message'
    }
    s.ruling=null
    if(k.startsWith('ask-')){
      const id=k.slice(4)
      s.checked.push(id)
      return 'include-'+id
    }
    if(k.startsWith('include-')){
      const id=k.slice(8)
      s.selected=s.selected.includes(id)?s.selected.filter(x=>x!==id):[...s.selected,id].sort()
      return k
    }
    s[k]=v
    return k
  }

  const wedView=(s,back)=>revisit(s)+(s.phase==='done'?row(btn('wed-back','退一步','ft-text',back?'':'disabled'),btn('clearWed','重做周三试读','ft-reset')):'')
  function render(){
    const s=fresh()
    return `<section id="experiment">
      <h2>${title}</h2>
      <p class="ft-intro">纽约一家织坊八点开机。织工在 Slack 留下要主理人决定的事，织纹图放在 GitHub 等审。定时助手七点半刚过就拟好了稿。接下来的三分钟，哪几句还靠得住？</p>
      <div class="wf-desk" data-wf-zone="desk">${newsroom(s,false)}</div>
      ${note('织坊、样布和消息都是虚构的。周二是 2026 年 10 月 13 日，织坊时间都按纽约算。每个编号代表一条有原始链接的消息或一项改图请求。练习只在本页内存里改稿，不接入服务。退一步可比较另一种选择，实际发出的消息不能这样撤销。')}
    </section>
    <section id="weft-tomorrow">
      <h2>第二天，没登报的事还能找回来吗？</h2>
      <div class="wf-desk" data-wf-zone="wed">${wedView(s,false)}</div>
      <p>书签回答“读到哪里”。已报簿记“哪件事在哪天报过，当时怎样”。当日运行记录另有用途，复盘这一轮在哪儿停、删过什么。下次只翻其中一本，能找回的事就可能不同。</p>
      ${anchors(['source/Anth-26/s2-3','核对书签和运行记录'],['source/Anth-26/s3-1','读已报簿的格式'],['learn/0/8/experiment','换一批同秒到达的资料'])}
    </section>
    ${article()}
    <section id="weft-midnight">
      <h2>烘豆坊的这一期，应该写哪一天？</h2>
      <p class="ft-intro">另一位读者每天在纽约 23:50 收一张夜报。只收当地当天到店、截稿时仍待试烘的批次。10 月 14 日，服务器记录的初读时刻是 03:40，截稿时刻是 03:50。这里的纽约时间比服务器慢四小时。</p>
      <p>请从三张磅单里挑出要留的批次，再核对每一批的最新状态。另有一张磅单的收货时间可能快了一分钟。如果校准后恰好空出整期，该查哪张磅单？</p>
      <div class="wf-desk" data-wf-zone="bean">${roast(nightStart(),false)}</div>
      ${note('夜报有自己的收录规则，磅单与时间均为练习设定。这里按约定只更正到店时间，不改谁已经试完。')}
      ${anchors(['source/Anth-26/s2-3','回看触发时间和刊期'],['source/Anth-26/s9-2','换个系统还要验什么'],['source/Anth-26/experiment','再校一张晨报'])}
    </section><div class="wf-announce" role="status" aria-atomic="true"></div>`
  }
  function mount(host){
    const zones=Object.fromEntries([...host.querySelectorAll('[data-wf-zone]')].map(el=>[el.dataset.wfZone,el]))
    const voice=host.querySelector('.wf-announce')
    const docs=host.ownerDocument
    const starts={desk:fresh,bean:nightStart},states={desk:fresh(),bean:nightStart()},backs={desk:[],bean:[]}
    const draws={desk:newsroom,wed:wedView,bean:roast}
    function repaint(zone,state,back,node,reset){
      const root=zones[zone]
      const open=reset?[]:[...root.querySelectorAll('details[open]')].map(d=>d.dataset.wfMore)
      const html=draws[zone](state,back)
      if(node?.matches('select')&&root.contains(node))featurePages.redraw(root,html,node)
      else root.innerHTML=html
      for(const d of root.querySelectorAll('details'))d.open=open.includes(d.dataset.wfMore)
    }
    function focus(zone,key){
      const target=zones[zone]
      const current=target.querySelector('[data-wf="'+key+'"]:not(:disabled),[data-wf-focus="'+key+'"]')||
        target.querySelector('[data-wf-more="'+key+'"] summary')||
        target.querySelector('[data-wf-focus],button:not(:disabled),select')
      if(!current)return
      const parent=current.closest('details')
      if(parent)parent.open=true
      if(docs.activeElement!==current)current.focus({preventScroll:true})
      const box=current.getBoundingClientRect()
      const top=docs.querySelector('header')?.getBoundingClientRect().bottom||96
      if(current.dataset.wfFocus||box.top<top+10||box.bottom>window.innerHeight-32)
        current.scrollIntoView({block:current.dataset.wfFocus?'start':'center',inline:'nearest',behavior:'instant'})
    }
    function apply(e){
      const field=e.type==='change'
      const node=e.target.closest(field?'select[data-wf]':'button[data-wf]')
      if(!node||node.disabled||!host.contains(node)||field&&node.selectedIndex<0)return
      const from=node.closest('[data-wf-zone]').dataset.wfZone
      const id=from==='bean'?'bean':'desk',key=node.dataset.wf
      const before=states[id],stack=backs[id],reset=key===id+'-reset'
      let state=clone(before),zone=from,where='',text=''
      if(reset){
        state=starts[id]();stack.length=0;where=id==='desk'?'begin':'start'
        text=id==='desk'?'织坊演练已回到周二开班。':'夜报已重新开始。'
      }else if(key.endsWith('-back')){
        if(!stack.length)return
        const prev=stack.pop()
        state=prev.state;zone=prev.zone;where=prev.key;text='已退一步。'
      }else if(key==='clearWed'){
        state.ledger=state.cuts=false;state.route='marks';state.work=null
        where='wed';text='只还原周三的读取范围，周二记录保留。'
        if(before.ledger||before.cuts||before.route!=='marks'||before.work)stack.push({zone,key,state:before})
      }else{
        if(field&&before[key]===node.value)return
        if(key==='today'||key==='tomorrow'){
          focus(key==='today'?'desk':'wed',key==='today'?(['done','posting'].includes(before.phase)?'message':'begin'):'wed')
          return
        }
        if(key==='againWed'||key==='revisit'||key==='revise'){
          focus(from,{againWed:'wed',revisit:'ticket',revise:'start'}[key])
          return
        }
        if(key==='tile-'+before.which){focus(from,'ticket');return}
        where=(id==='desk'?changeDesk:changeRoast)(state,key,node.value)
        if(JSON.stringify(before)!==JSON.stringify(state))stack.push({zone,key,state:before})
        if(field)text='已选'+node.selectedOptions[0].textContent+'。'+(key==='route'&&before.work?'请重新试读。':'')
        if(key.startsWith('line-'))text=label(state.which)+'。'+sentence(state,state.which)
        if(key.startsWith('tile-'))text=label(state.which)+'。'+(state.seen.includes(state.which)?samples[state.which].live:'待复查。')
        if(key==='one'||key==='all'||key==='review')text='已复查 '+state.seen.length+' 项。'+samples[state.which].live
        if(key==='cuts'||key==='ledger')text='补查范围已改。'+(before.work?'请重新试读。':'')
        if(key==='applyRule'||key==='applyRuleWed')text='已改按原文规则重记周二书签与已报簿。'
        if(key==='tag'||key==='count')text=(key==='tag'?'吊牌请求':'总数')+(state[key]?'已写入草稿。':'已从草稿撤下。')
        if(key.startsWith('ask-'))text=key.slice(4)+' 号。'+sacks.find(t=>t.id===key.slice(4)).late
        if(key.startsWith('include-'))text='稿上批次 '+listIDs(state.selected)+'。'
      }
      states[id]=state
      if(id==='desk'){
        repaint('desk',state,stack.length,node,reset)
        repaint('wed',state,stack.length,node,reset)
      }else repaint('bean',state,stack.length,node,reset)
      voice.textContent=text
      if(field&&host.contains(node)&&docs.activeElement===node)return
      focus(zone,where)
    }
    host.addEventListener('click',apply)
    host.addEventListener('change',apply)
  }
  window.studyFeatures['Anth-26']={title,menu,render,mount}
})()
