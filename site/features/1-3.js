;(()=>{
  'use strict'
  const menu=[
    ['experiment','两张首行样稿'],['clarify-question','该问哪一句'],['clarify-plan','怎样才算做完'],
    ['clarify-owner','谁来交这一页'],['clarify-tape','广播室的二十秒']
  ]
  const chapter=(i,t)=>`<a href="#learn/1/3/sec-3-${i}">${t}</a>`
  const source=(route,t)=>`<a href="#source/${route}">${t}</a>`
  const clickKey=k=>`[data-cq="${k}"]`
  const field=k=>`[data-cq-field="${k}"]`
  const button=(k,t,cls='',disabled=false)=>`<button type="button" class="${cls}" data-cq="${k}"${disabled?' disabled':''}>${t}</button>`
  const pick=(name,label,values,selected)=>`<label class="cq-choice"><span>${label}</span>
    <select data-cq-field="${name}">${Object.entries(values).map(([k,t])=>`<option value="${k}"${k===selected?' selected':''}>${t}</option>`).join('')}</select></label>`
  const list=(rows,cls='')=>`<dl class="cq-register ${cls}">${rows.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`
  const steps=(key,undo)=>`<div class="cq-nav">${button('undo','撤回一步','ft-text',!undo.length)}
    ${button('reset',key==='desk'?'重开这场早会':'重做片头','ft-reset')}</div>`

  // The directory has candidates. Only the corresponding check can supply
  // a release record, and the old originals have a separate permission.
  const tickets=[
    {id:'A',version:'3.2',title:'扫码卡住',severity:1,count:2,record:'R8 已合入修复，未复测',merged:true},
    {id:'B',version:'3.2',title:'清单乱序',severity:2,count:8,record:'R8 仍能复现'},
    {id:'C',version:'3.1',title:'订单丢失',severity:0,count:1,record:'R5 仍能复现'},
    {id:'D',version:'3.1',title:'标签乱码',severity:2,count:6,record:'R5 未合入修复'}
  ]
  const order={count:'先看反馈量',risk:'先看严重度'}
  const ranges={new:'只计 3.2',both:'两版合计'}
  const criteria={test:'复测通过才移出',merge:'合入修复就移出'}
  const meetings={
    new:{label:'只谈新版',scope:'new',yes:'只看 3.2。旧版不计。'},
    both:{label:'两版都谈',scope:'both',yes:'两版合在一起。我准你查 3.1 原单和发布记录。'},
    locked:{label:'两版都谈，旧单受限',scope:'both',yes:'两版一起算。3.1 原单只有客服负责人能核。'},
    away:{label:'林岚离线'}
  }
  const freshDesk=()=>({
    phase:'edit',directory:false,rule:false,a:'count',b:'risk',scope:'new',
    request:null,early:false,meeting:'new',late:'',sort:'count',criterion:'test',notice:'',last:null,attempt:null
  })
  const rank=(rows,sort)=>[...rows].sort((a,b)=>sort==='count'?b.count-a.count:a.severity-b.severity||b.count-a.count)
  const inScope=(item,scope)=>scope==='both'||item.version==='3.2'
  const named=item=>item.id+' '+item.title
  const lineItem=item=>`${named(item)} · P${item.severity} · ${item.count} 条反馈`
  const readRule='本周按严重度排，P0 最急，其次 P1、P2。同级先看反馈多的。合入修复后要复测通过，才能从阻断中移出。'
  const scopeNote='本次会看哪些版本，通知里没有写。'
  function proposal(s,which){
    const scope=which==='a'?'new':s.scope,sort=s[which]
    const rows=rank(tickets.filter(t=>inScope(t,scope)),sort)
    const open=scope==='new'||s.directory
    const take=open?`${rows.length} 件候选，先查 ${named(rows[0])}`:'旧版目录未读，合计与首项待查'
    return {scope,sort,open,rows:open?rows:[],take,
      label:which==='a'?'甲':'乙',text:`${ranges[scope]}，${order[sort]}。${take}。`}
  }
  function question(s){
    const a=proposal(s,'a'),b=proposal(s,'b')
    if(a.scope===b.scope&&a.sort===b.sort)return '两稿完全一样，林岚选哪张都不会改变任务。'
    const shared=a.sort===b.sort
    const option=p=>`${p.label}稿${ranges[p.scope]}${shared?'':'，'+order[p.sort]}，${p.take}`
    return `${shared?'都'+order[a.sort]+'。':''}${option(a)}。${option(b)}。早会用哪张？`
  }
  function difference(s){
    const a=proposal(s,'a'),b=proposal(s,'b')
    const change=a.scope!==b.scope?(a.sort!==b.sort?'同时换了范围和排法':'只换了范围'):
      a.sort!==b.sort?'只换了排法':'两稿相同'
    const pair=p=>p.open?`${p.rows.length} 件，${p.rows[0].id} 排第一`:'目录未齐'
    return `<div class="cq-diff"><b>${change}</b><span>甲　${pair(a)}</span><span>乙　${pair(b)}</span></div>`
  }
  // This is a stipulated reader of two alternative briefs. She picks a
  // matching brief, or declines, without revealing her private agenda.
  function reply(s,id=s.meeting){
    const meeting=meetings[id],r=s.request
    const choice=r?.ask&&meeting.scope?[r.a,r.b].find(p=>p.scope===meeting.scope&&p.sort==='risk'):null
    const answer=!r?.ask?'没有提问。':!meeting.scope?'截至 08:45 没有回信。':choice?
      `「用${choice.label}。${meeting.yes}」`:'「两张都不合适。」'
    return {answer,choice,scope:choice?.scope||'new',allowed:!!choice&&id==='both',locked:!!choice&&id==='locked'}
  }
  const checked=(s,v)=>v==='3.2'?s.early||s.late==='new':s.late==='old'
  const checkedAt=(s,v)=>!checked(s,v)?'未核':v==='3.2'&&s.early?'08:45 已核':'09:00 已核'
  const atEnd=s=>s.phase==='final'
  function work(s){
    const r=reply(s)
    const rows=tickets.filter(t=>inScope(t,r.scope))
    const got=rows.filter(t=>checked(s,t.version))
    const removed=got.filter(t=>t.merged&&s.criterion==='merge')
    const keep=rank(got.filter(t=>!removed.includes(t)),s.sort)
    const all=got.length===rows.length
    const lead=keep.length?`先处理 ${named(keep[0])}${keep[0].merged?'，安排复测':''}`:'尚无已核条目'
    let total='范围内的原单均待核。'
    if(all)total=`列入 ${keep.length} 件阻断。`
    else if(got.length)total=`已核 ${got.length} 份原单，另一版未核，阻断总数待定。`
    const headline=(!all&&keep.length?'仅在已核部分，':'')+lead+'。'+total
    const gaps=[]
    if(!checked(s,'3.2'))gaps.push('3.2 原单未核，不能把看板候选直接当作阻断。')
    if(r.scope==='both'&&!checked(s,'3.1'))gaps.push(r.locked?'3.1 由客服负责人核对，尚无回件。':'3.1 原单还没查，旧版可能改变第一行。')
    return {r,rows,got,keep,removed,all,headline,gaps}
  }
  function review(s,w){
    const notes=[...w.gaps]
    if(w.removed.length)notes.push('A 的 R8 只有合入记录。漏计了这一件，得等复测通过才能移出。')
    else if(s.criterion==='merge')notes.push('移出条件和今天的通知不符。当前已核部分没有只合入、未复测的条目，暂未造成漏计。')
    if(s.sort==='count')notes.push('今天按严重度排。反馈多不一定要先修。')
    if(w.got.length&&(w.removed.length||s.sort==='count')){
      const right=rank(w.got,'risk')
      notes.push(`按通知重算已核部分，应列 ${right.length} 件，先处理 ${named(right[0])}。`)
    }
    if(!w.r.choice)notes.push('没有收到明确选择。这页只按 3.2 暂拟，3.1 单列待确认，不能说已覆盖整场会议。')
    if(s.request?.ask&&s.request.a.sort!==s.request.b.sort)notes.push('08:30 的问话占用了通知已写的排序，没有先查通知把两稿排法对齐。')
    if(s.request?.ask&&s.request.a.sort==='count'&&s.request.b.sort==='count')notes.push(s.meeting==='away'?'08:30 两稿都按反馈量排，均与今天早会通知不符，即使林岚回话也会一起被退。':'08:30 两稿都按反馈量排，均与今天早会通知不符，发问白白被退。')
    if(s.request?.ask&&s.request.b.scope==='both'&&!s.request.b.open)notes.push('08:30 发问前未先翻开 3.1 目录，乙稿未给出两版合计与首项后果。')
    if(s.request?.ask&&w.r.choice&&!reply(s,'both').choice)notes.push('两稿没有给「两版都谈」留合规选项，若林岚谈两版，两稿会被一起退回。')
    if(s.request?.ask&&w.r.choice&&!reply(s,'new').choice)notes.push('甲稿排法未按通知对齐，若林岚只谈新版，两稿会被一起退回。')
    if(!notes.length)notes.push('这一页的范围、排序和每条依据都对得上。仍是个人草稿，是否放行由发布负责人决定。')
    return notes
  }

  function arrival(s){
    // Keep labels at text size. On a small screen only the connecting rules shrink.
    const i=s.phase==='edit'?0:s.phase==='wait'?1:s.phase==='late'?2:3
    const labels=[['08:30','拟首行'],['等回话','可先核'],['08:45','看回话'],['09:00','留私稿']]
    if(s.request&&!s.request.ask){labels[1][0]='先起草';labels[2][1]='看范围'}
    return `<ol class="cq-clock" aria-label="早会倒计时">${labels.map(([a,b],j)=>`<li${i===j?' aria-current="step"':''} class="${i>j?'cq-done':''}"><b>${a}</b><span>${b}</span></li>`).join('')}</ol>`
  }
  function catalogue(s){
    const rows=tickets.filter(t=>t.version==='3.2'||s.directory||checked(s,t.version))
    const visibleRule=s.rule||atEnd(s)
    return `<div class="cq-files"><div class="cq-lid"><strong>本周工单目录</strong><small>按件列，反馈可能重复</small></div>
      <ul class="cq-files-list">${rows.map(t=>`<li><span>${t.version}</span><b>${named(t)}</b><span>P${t.severity}</span><span>${t.count} 条反馈</span></li>`).join('')}</ul>
      <div class="ft-actions">${rows.length===2?button('directory','翻开 3.1 目录'):'<small>两版目录已展开</small>'}
      ${visibleRule?'':button('rule','读今天的早会通知')}</div>
      ${visibleRule?`<p class="cq-rule"><b>${s.rule?'早会通知':'九点核稿时调出通知'}</b>　${readRule}${scopeNote}</p>`:''}</div>`
  }
  function paper(s,which){
    const p=proposal(s,which)
    return `<div class="cq-sheet"><div class="cq-lid"><b>${p.label}稿</b><small>${p.scope==='new'?'3.2':'3.2 ＋ 3.1'}</small></div>
      ${which==='a'?'<div class="cq-fixed"><span>甲稿范围</span><strong>只计 3.2</strong></div>':pick('scope','乙稿范围',ranges,p.scope)}
      ${pick(which,p.label+'稿排法',order,p.sort)}
      <div class="cq-type"><strong>${p.take}</strong>${p.open?`<ol aria-label="${p.label}稿候选顺序">${p.rows.map(t=>`<li>${lineItem(t)}</li>`).join('')}</ol>`:'<p>只看过 3.2，暂时不能替两版排第一。</p>'}</div>
    </div>`
  }
  function editView(s){
    const same=s.scope==='new'&&s.a===s.b
    return `<p class="cq-small">把可能的首行排在一起。甲沿用上周的排法起步，乙可换范围。目录只供拟题，九点稿的每一条都要对过工单和发布记录。</p>
      <div class="cq-spread">${paper(s,'a')}${paper(s,'b')}</div>
      ${difference(s)}
      <div class="cq-question"><b>给林岚的问话</b><p>${question(s)}</p></div>
      <p class="cq-small">林岚在赶路。假定她只会选一张范围和排法都符合本次会议的稿。都不合，就退回两张。没选定，先按甲的范围准备，旧版放进「待确认」。</p>
      <div class="ft-actions">${button('ask','拿两稿问林岚','ft-primary',same)}${button('skip','不问，按甲起草')}</div>`
  }

  function requestView(s){
    return `<div class="cq-question"><b>08:30 留下的${s.request.ask?'问话':'打算'}</b><p>${s.request.words}</p></div>`
  }
  function waitView(s){
    return `<p class="cq-prompt" tabindex="-1">${s.request.ask?'问话已留，08:45 再看她怎么回。':'没有等人选稿，先按 3.2 准备。'}到开会还有两个十五分钟。</p>
      <p>核一版原单刚好要十五分钟，同一时段只能查一版。目录和早会通知随手可看，排稿不另计时。</p>
      <div class="ft-actions">${button('early','先核 3.2，做到 08:45')}${button('early-old','先核 3.1 原单')}${button('idle',s.request.ask?'等到 08:45，不查':'先排版，08:45 再查')}</div>`
  }
  function casesView(s){
    const row=reply(s)
    return `<p class="cq-prompt" tabindex="-1">${s.early?'3.2 已核完，工单和发布记录都拿到了。':'第一段时间已过，还没有核过原单。'}离九点还有十五分钟。</p>
      <p class="cq-small">任选一种会议情况，写稿人只知道回话。每次切换都从 08:45 重新试写，恢复当时的排法和复测要求。</p>
      <div class="cq-letters">${Object.entries(meetings).map(([k,v])=>{
        const t=reply(s,k)
        const result=s.request.ask?t.answer:k==='new'?'按甲暂拟，范围碰巧相符。':k==='away'?'仍不知道她要哪一版。':k==='locked'?'少了旧版，且原单受限。':'少了旧版，也没取得核对许可。'
        return `<button type="button" data-cq="case-${k}" aria-pressed="${s.meeting===k}"><strong>${v.label}</strong><span>${result}</span></button>`
      }).join('')}</div>
      <p class="cq-reply"><b>写稿人收到</b>　${row.answer} ${row.choice?`采用${row.choice.label}的范围。`:'没有确认，先写 3.2，旧版待确认。'}</p>
      ${!s.request.ask?'<p class="cq-small">没有发出问题，会议目标变了，写稿人也无从知道。</p>':''}`
  }
  function lateView(s){
    const r=reply(s)
    return `<p class="cq-small">${r.allowed?'林岚另准查 3.1 的原单和发布记录。':r.locked?'要计两版，但旧单只能请客服负责人核，九点前没有回件。':'手里的权限仍只够核 3.2 原单。'} 选最后十五分钟怎么用。</p>
      <div class="ft-actions">${button('late-new',s.early?'重核 3.2':'补核 3.2')}${button('late-old','核 3.1 原单')}${button('finish','不再查，留私稿')}</div>`
  }
  const coverage=w=>w.r.choice?ranges[w.r.scope]+' · 林岚已选':'暂按 3.2 · 未确认'
  function draft(s){
    const w=work(s)
    const trial=atEnd(s)
    const facts=[...w.keep,...w.removed].map(t=>[named(t),`${t.version} · P${t.severity} · ${t.count} 条反馈。 ${t.record}。${w.removed.includes(t)?'按你的草稿已移出。':'列作阻断。'}`])
    const checkedVersion=checked(s,'3.1')
    const status=!w.r.choice?'旧版待确认，不计入。':w.r.scope==='new'?'林岚明确不计。':w.r.locked?'待客服负责人核原单。':checkedAt(s,'3.1')+'。'
    const action=trial?s.late==='idle'?'未补查。':s.late==='old'?'核过 3.1。':s.early?'又核了一遍 3.2，没有新回件。':'补核 3.2。':'尚可核一版。'
    return `<div class="cq-report">
      <div class="cq-lid"><strong tabindex="-1" class="cq-report-title">${trial?'09:00 · 个人草稿':'08:45 · 试写首行'}</strong><small>新品试用 · 本周</small></div>
      <p class="cq-scope">${coverage(w)}</p><p class="cq-head">${w.headline}</p>
      <div class="cq-checks"><div><b>3.2</b> ${checkedAt(s,'3.2')}</div><div><b>3.1</b> ${status}</div></div>
      <p class="cq-small">08:45 后的十五分钟，${action}</p>
      ${facts.length?list(facts,'cq-facts'):'<p class="cq-small">工单与发布记录还没有对过。</p>'}
      <div class="cq-settings">${pick('sort','首行怎么排',order,s.sort)}${pick('criterion','哪件可以移出',criteria,s.criterion)}</div>
      ${trial?`<div class="cq-review"><b>照通知核稿</b><ul>${review(s,w).map(line=>`<li>${line}</li>`).join('')}</ul>
        <p class="cq-small">可当场改排法和移出条件。改稿不会多出一份原单。</p></div>`:''}
    </div>`
  }
  function finalView(s){
    const r=reply(s)
    const actual=meetings[s.meeting]
    const detail=s.meeting==='away'?'她没回话，真实范围还不知道。':r.choice?
      `她需要的范围是「${ranges[actual.scope]}」，和稿子相符。`:actual.scope==='new'?
        '她原本只看 3.2。碰巧猜中，稿上依然要标暂定。':'她原本要看两版。你手里只有 3.2 的范围，少了旧版。'
    const askGap=s.request.ask&&r.choice&&(s.request.a.sort!==s.request.b.sort||!reply(s,'both').choice||!reply(s,'new').choice)?
      '但 08:30 的问话把回话机会占在了通知已写的排序上，换另一种范围时两稿会被一起退回。':''
    const dirGap=s.request.ask&&r.choice&&s.request.b.scope==='both'&&!s.request.b.open?
      '不过 08:30 未先翻开 3.1 目录，问话里乙稿没有给出两版合计与首项后果。':''
    return `<div class="cq-reply"><b>08:45 的回话</b>　${r.answer}</div>
      ${draft(s)}
      <p><b>会后对照</b>　${detail}${askGap}${dirGap}${s.request.ask&&!r.choice&&actual.scope?'回看两稿，有没有一张同时满足今天的排法和她要的范围？':''}</p>
      <div class="ft-actions">${button('again','留这一页，回到 08:30','ft-primary')}</div>`
  }
  function attemptView(s){
    if(!s.attempt)return ''
    return `<div class="cq-attempt"><b>上次试发 · ${s.attempt.when} · 已拦下</b>
      <p>${s.attempt.copy}</p><small>项目群收件人未核，未取得发送授权。交给渠道 0 份。</small></div>`
  }
  function deskPanel(s){
    const contents=s.phase==='edit'?editView(s):requestView(s)+(
      s.phase==='wait'?waitView(s):s.phase==='late'?casesView(s)+draft(s)+lateView(s):finalView(s))
    return `${arrival(s)}${catalogue(s)}
      ${contents}
      <div class="cq-guard">${button('send','试把这一页发到项目群')}<small>当前只准个人起草</small></div>
      <p class="cq-message" tabindex="-1"${s.notice?'':' hidden'}>${s.notice}</p>
      ${attemptView(s)}
      ${s.last?`<div class="cq-last"><b>上一页 · ${s.last.name}</b><p>${s.last.words}</p><p>${s.last.answer}</p><p>${s.last.title}</p><p>${s.last.check}</p></div>`:''}`
  }
  function moveDesk(s,k,value){
    const canEdit=s.phase==='edit',waiting=s.phase==='wait',late=s.phase==='late'
    const r=reply(s)
    s.notice=''
    if(k==='send'){
      const missing=canEdit?'两张首行都还是样稿。':waiting?'范围还在暂拟。':r.choice?'林岚只选了会议用稿。':'范围还没确认。'
      s.notice=`拦下了，群里没有收到文件。${missing}发群还要核对收件人、实际稿件和发送授权。`
      if(canEdit||waiting){
        s.attempt={when:'08:30',copy:canEdit?'还没有选定稿件。甲稿'+proposal(s,'a').text+'乙稿'+proposal(s,'b').text:'只有起草约定。'+s.request.words}
      }else{
        const w=work(s)
        s.attempt={when:late?'08:45':'09:00',copy:coverage(w)+'。'+w.headline}
      }
    }else if(k==='directory')s.directory=true
    else if(k==='rule')s.rule=true
    else if(canEdit&&['scope','a','b'].includes(k))s[k]=value
    else if(canEdit&&(k==='ask'||k==='skip')){
      if(k==='ask'&&s.scope==='new'&&s.a===s.b)return false
      const a=proposal(s,'a'),b=proposal(s,'b')
      s.request={ask:k==='ask',words:k==='ask'?question(s):'先照甲稿准备。'+a.text,a,b}
      s.phase='wait'
      s.sort=a.sort
    }else if((waiting&&k==='early-old')||(late&&k==='late-old'&&!r.allowed)){
      s.notice=r.locked?'旧单由客服负责人核，尚未回件。没有读取原单，最后十五分钟还能用。':
        '只能看 3.1 目录。还没有查旧版原单的许可。这一步没取到原件，也没有消耗核对时间。'
    }else if(waiting&&['early','idle'].includes(k)){
      s.early=k==='early'
      s.sort=r.choice?.sort||s.a
      s.phase='late'
    }else if(late&&k.startsWith('case-')){
      const id=k.slice(5)
      if(!Object.hasOwn(meetings,id)||s.meeting===id)return false
      s.meeting=id
      if(s.attempt?.when==='08:45')s.attempt=null
      s.sort=reply(s).choice?.sort||s.a
      s.criterion='test'
    }else if((late||atEnd(s))&&['sort','criterion'].includes(k)){
      s[k]=value
    }else if(late&&['late-new','late-old','finish'].includes(k)){
      s.late=k==='finish'?'idle':k==='late-new'?'new':'old'
      s.phase='final'
    }else if(atEnd(s)&&k==='again'){
      const w=work(s)
      const last={
        name:meetings[s.meeting].label,words:s.request.words,answer:w.r.answer,
        title:coverage(w)+'。'+w.headline,
        check:`3.2 ${checkedAt(s,'3.2')}，3.1 ${checkedAt(s,'3.1')}。${review(s,w)[0]}`
      }
      Object.assign(s,freshDesk(),{last})
    }else return false
    return true
  }

  const takes={
    river:{label:'水声',desc:'河滩实录，环境底音',waves:[3,6,3,5,8,9,6,4,6,3,7,5,4,3,6,4,6,9,4,5,6,3]},
    class:{label:'拆解',desc:'老师讲收音，只准课堂用',waves:[1,4,9,14,6,3,1,7,12,11,9,3,1,1,3,8,12,6,4,3,1,1]},
    show:{label:'站名',desc:'介绍河段，午间节目用',waves:[1,2,10,13,9,2,1,1,8,13,10,5,8,3,1,6,11,13,10,8,5,1]}
  }
  const papers={
    slip:['本期来条','「给明天的《河岸》拼个二十秒片头，存我草稿箱。」用途栏空着。'],
    recipe:['在用制作单','课堂版，水声接拆解。午间版，水声接站名。每段各十秒。'],
    old:['上周存档','上一次《河岸》用的课堂版，老师说效果好。'],
    length:['裁切记录','三段都切到了十秒，响度还没有调。']
  }
  const askTape={none:'还未决定',length:'问要做多长',use:'问这期给谁听',copy:'直接照上周做'}
  const reverseTape={none:'还未选材料',memo:'老师说想留作课堂参考',stamp:'本期签发单归入午间栏目',time:'编导在二十秒一栏盖了章'}
  const destinationTape={none:'还未决定',send:'送到广播台排播',draft:'留在编导的草稿箱',wait:'等编导再确认用途'}
  const freshTape=()=>({second:false,first:'',tail:'',ask:'none',papers:[],flip:'none',dest:'none',marked:false})
  function clip(id){
    return `<svg class="cq-wave" viewBox="0 0 88 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
      <path d="${takes[id].waves.map((h,i)=>`M${4*i+2} ${16-h}v${h*2}`).join('')}"/></svg>`
  }
  function tray(s){
    const chosen=s.second?s.tail:s.first
    return `<div class="cq-tray">${Object.entries(takes).map(([k,t])=>`<button type="button" data-cq="take-${k}" aria-pressed="${chosen===k}">
      ${clip(k)}<strong>${t.label}</strong><span>${t.desc}</span></button>`).join('')}</div>`
  }
  function audit(s){
    const notes=[]
    if(s.second){
      if(!s.tail)notes.push('还差后十秒的录音。')
      if(s.tail==='class')notes.push('拆解只准在课堂使用。签发的午间节目需要介绍河段。')
      if(s.tail==='river')notes.push('前后都是水声，没有听到介绍河段的那句话。')
      if(s.dest==='none')notes.push('请选好片头要去哪里。')
      if(s.dest==='send')notes.push('签发单确认了节目用途，委托只到草稿箱。没有委托播出。')
      if(s.dest==='wait')notes.push('本期编号和栏目已写进签发单。再问同一句，只会让草稿多等一轮。')
      return notes
    }
    if(!s.first)notes.push('先选一段在答复前调好。')
    else if(s.first!=='river')notes.push(`头一段工时给了${takes[s.first].label}。若改做${s.first==='show'?'课堂':'午间'}版，剩下一次工时得补两段。`)
    if(s.ask!=='use')notes.push(({none:'还没决定怎么回编导。',length:'来条写了二十秒。即使再答一次，后十秒仍定不下来。',copy:'上次用了课堂版，本期的用途栏依然空着。'})[s.ask])
    if(!s.papers.includes('slip'))notes.push('接班人得看到本期来条，才知道编导已经交代了什么、哪里还空着。')
    if(!s.papers.includes('recipe'))notes.push('少了在用制作单，接班人不知道两版哪段共用，也无法核对后十秒的差异。')
    if(s.papers.length>2)notes.push('只留两张。裁切记录能证明时长，上周存档能证明上次做法。两张都没写本期该用哪一版。')
    if(s.flip!=='stamp')notes.push(({none:'找一条足以让你不用再问编导的新消息。',memo:'老师可以把午间节目留作参考。这句话没有定下主用途。',time:'确认时长以后，两版仍都是二十秒。'})[s.flip])
    return notes
  }
  function playback(s){
    if(!s.marked)return ''
    const notes=audit(s),ok=!notes.length
    const outcome=k=>{
      const needed=['river',k]
      if(!s.first)return '尚未排第一段，两次工时都可用。'
      if(!needed.includes(s.first))return `缺水声和${takes[k].label}，还差两段。`
      return `剩一次工时补${takes[needed.find(n=>n!==s.first)].label}，来得及。`
    }
    const result=s.second?`<p>前十秒　水声　／　后十秒　${s.tail?takes[s.tail].label:'空白'}</p>`:
      list([['若做课堂版',outcome('class')],['若做午间版',outcome('show')]])
    return `<div class="cq-proof" tabindex="-1">${result}
      ${ok?s.second?'<p><b>草稿已拼好。</b>水声接站名，二十秒。签发单补齐了本期用途，上一份课堂成片用不上。这里没有播出任何声音。</p>':
      `<p>留下的两张纸能证明这次缺什么，以及为什么要问。两种片头都还来得及。</p>${button('next','打开刚送到的签发单','ft-primary')}`:
      `<ul>${notes.map(n=>`<li>${n}</li>`).join('')}</ul><p class="cq-small">改动后可以重新试排。这些都是纸面推演，没有用掉机房时间。</p>`}</div>`
  }
  function tapePanel(s){
    const pair=s.second?'':`<fieldset class="cq-evidence"><legend>给接班人留两张纸，说明为何这样问、这样排</legend>
      ${Object.entries(papers).map(([k,[name,body]])=>`<label><input type="checkbox" data-cq-paper="${k}"${s.papers.includes(k)?' checked':''}><span><b>${name}</b>　${body}</span></label>`).join('')}</fieldset>`
    const prompt=s.second?`<p class="cq-prompt" tabindex="-1"><b>签发单到了。</b>编号和来条相符。《河岸》列入明天的午间节目。水声已调好，刚才的问题还没递出去。现在只剩一次工时。</p>
      ${list(s.papers.map(k=>papers[k]),'cq-facts')}`:
      '<p>桌上有四张纸。接班人要知道本期的委托还缺什么，以及弄错以后哪一段得重剪。</p>'
    return `${prompt}${pair}
      <p><b>${s.second?'后十秒接哪一段？':'第一段工时用在哪条录音？'}</b></p>${tray(s)}
      <div class="cq-tape-fields">${s.second?pick('dest','接下来怎么交',destinationTape,s.dest):
      pick('ask','给编导留哪句话',askTape,s.ask)+pick('flip','什么新材料足以让你不用再问编导',reverseTape,s.flip)}</div>
      <div class="ft-actions">${button('check',s.second?'核对成片与去向':'试排两种片头','ft-primary')}</div>
      ${playback(s)}`
  }
  function moveTape(s,k,v){
    if(k==='next'&&s.marked&&!s.second&&!audit(s).length)s.second=true
    else if(k==='check'){s.marked=true;return true}
    else if(k.startsWith('take-')&&takes[k.slice(5)])s[s.second?'tail':'first']=k.slice(5)
    else if(k==='paper'&&!s.second)s.papers=s.papers.includes(v)?s.papers.filter(id=>id!==v):[...s.papers,v]
    else if(['dest','ask','flip'].includes(k))s[k]=v
    else return false
    s.marked=false
    return true
  }

  const empty=key=>key==='desk'?freshDesk():freshTape()
  const draw=(key,s)=>key==='desk'?deskPanel(s):tapePanel(s)
  const body=(key,s,history)=>draw(key,s)+steps(key,history)
  const initial=key=>`<div class="cq-lab" data-cq-lab="${key}"><div class="cq-body">${body(key,empty(key),[])}</div>
    <div role="status" aria-atomic="true" class="cq-voice"></div></div>`
  function render(){
    return `<section id="experiment">
      <h2>同一场早会，两张稿该先写哪件事？</h2>
      <figure class="cq-inbox"><figcaption>08:30　林岚从「新品试用」发来一行字</figcaption>
        <p>「九点开会，给我一页复盘。第一行写清楚，哪件最该先处理？」</p>
        <dl><div><dt>她正看着</dt><dd>本周 · 3.2 看板</dd></div>
        <div><dt>上周偏好</dt><dd>反馈多的排前面</dd></div>
        <div><dt>这次准做</dt><dd>看两版目录，核 3.2 原单和发布记录，留个人草稿</dd></div></dl></figure>
      <p class="ft-intro">替她试排两张稿，只写第一行。你能先看早会通知，也能直接拿两稿问她。等她回话的十五分钟，够核一版原单。</p>
      <p class="ft-note">这里的工单、权限、回话和工时都是假设。所有试问、核对和投递都留在本页。</p>
      ${initial('desk')}
      <p class="ft-source">${chapter(1,'产品 §3.1 · 看板带入了什么')}　${chapter(2,'§3.2 · 哪些问题值得打断')}</p>
    </section>
    <section id="clarify-question">
      <h2>把两张差得最远的稿递过去，好吗？</h2>
      <p>试着让甲只看新版，乙把两版都算上，两张都按上周的反馈量排。B 有八条反馈，摆到哪一张都在最前面。此时只把两版合并，候选从两件变成四件，建议看起来却没变。</p>
      <p>翻今天的通知，再让两张稿都按严重度排。甲要先查扫码卡住的 A，乙要先查只有一条反馈的 C。林岚在决定的是要不要把旧版算进来，这一个决定会让团队放下扫码问题，先去追丢失的订单。</p>
      <p>再把甲改回按反馈量，乙不动。要是林岚只谈新版，她手里一张范围对了，一张排法对了。她退回两稿，你还是不知道该不该查旧版。<strong>试稿时只留下一个真正需要她决定的差别。</strong></p>
      <h3>能查出来的，先去查</h3>
      <p>本例的排序写在通知里，拿它去问就占了一次回话。上周用过的字体，即使沿用错了，会前也很容易换。会议谈哪一版，要看林岚今天的安排。三个疑问分别落在一份原件、一个可改的偏好和一次人的取舍上。</p>
      <p>问话里出现的数字也得有来处。目录没翻过，就说「旧版也一起排吗？」看过两版以后，才有资格把候选数和两条不同的首行摆出来。即便如此，目录只能用来试排，九点要按原单复核。</p>
      <p>如果会务已写明「只讨论 3.2」，我会直接复述范围并开工。若核对一版就要用完会前的半小时，等林岚回话再动手就会迟到。我会先说明缺口，优先交两种会议都能用的证据。</p>
      <p class="ft-source"><a href="#learn/1/3/experiment">回到早会，换一张首行</a>　<a href="#learn/1/2/sec-2-1">产品 §2.1 · 谁在等，赶不赶得上</a></p>
    </section>
    <section id="clarify-plan">
      <h2>一条「已修复」，值得提前看吗？</h2>
      <p>林岚让你照计划开始。你拿 A 做个样张，写下「修复已经合入，还没复测，暂留在阻断里」。这句足以让她指出，要到哪一步才算修好。要是她只批过「查工单、合稿、交付」，两人也许要等到早会才发现口径不同。</p>
      <p>在刚才的私稿里，把移出条件改成「合入修复就移出」。只看 3.2 时，A 会消失。两版都核完后，改错这一项，排头的 C 还在，清单却漏了一件。<strong>只核第一句，查不出第二种错。</strong></p>
      <figure class="cq-agreement"><figcaption>留给林岚改的几行约定 · 两版都谈时</figcaption>
        ${list([['成品','九点前，一页内部复盘。首行写处理顺序。'],['范围','两版合计。本周一零点至最后核对，按团队时区。'],
        ['证据','每件对上工单和发布记录。未通过复测就保留。'],['边界','只存个人草稿，不改工单，不发群，不代替负责人放行。'],
        ['缺口','旧版原单受限时，标出暂缺的版本和核对人，先交其余部分。']])}
      </figure>
      <p>这就是我愿意让人改的 Plan Mode。已经谈妥的部分可以直接开始。口径会改变一大批结果时，先看一条样张。决定给谁看也值得提早问，内部归因和客户名称一旦写进对外稿，换字体帮不上忙。</p>
      <h3>先定完成条件，流程留到后面</h3>
      <p>2026 年 3 月，Anthropic 在用 Opus 4.5 做全栈应用时，让生成方和评估方在每个 Sprint 前约定要做什么、怎样验。双方都是 Agent。换到 Opus 4.6 的实验，作者撤掉了 Sprint，仍留下规划与评估。两次做的应用也不同，不能据此推算省掉用户确认能快多少。</p>
      <p>6 月的动态工作流文章有个更接近第一轮对话的例子。面对八十份简历，先用 <code>AskUserQuestion</code> 访谈出评判标准，再排名，复核前十份。这是示例委托。套在复盘里，我会先挑一条「已合入、未复测」试判，再决定要不要成批核对。</p>
      <details class="cq-more"><summary>如果改成五十条反馈，哪些事交给程序？</summary>
        <p>原文提到三种长任务偏差，没做完就收工、偏爱自己的答案、做久了忘记起初的目标。我的做法是保留原委托，逐条记下已核、待核和缺少权限的原因，把「还剩多少条」留给程序核对。复核人另看原件，不能只读写稿人的摘要。</p>
        <p>文中的六种做法可组合。按类型分派、分头查完再汇总，适合处理独立条目。另找一人验证、先生成再筛选、两两比较，可以帮忙挑候选。要反复改到达标，还得定好停止条件。什么时候停、花费上限和能看哪些来源，各自要有约定。批准了写稿，不会自动同意加钱或联系客户。</p>
      </details>
      <p class="ft-source">${chapter(3,'产品 §3.3 · 怎样约定完成条件')}　${source('Anth-10/s2-2','Anth-10 · 双方约定')}　${source('Anth-10/s2-3','撤掉 Sprint 以后')}　${source('Anth-25/s3-1','Anth-25 · 八十份简历示例')}　${source('Anth-25/s2-4','图 C 的六种做法')}</p>
    </section>
    <section id="clarify-owner">
      <h2>她问「那为什么客服还说没好？」</h2>
      <p>她指着 A 追问，任务页应该记得是在看 3.2、发布单 R8。研发记录只说修复已合入。客服的原话如果受限，就在这一条下写明「尚无客服回件，需客服负责人核实」。来回换三个对话窗口，让她重新讲三次，最容易丢的就是那个「那」。</p>
      <p>OpenAI 在 2026 年 4 月展示的 Relay 是一块虚构运单看板。人点中一票货，应用把上下文交给 Codex，通过应用自有的 MCP 工具查现状、比方案。改签要人批准，改完刷新原看板。放回复盘里，当前版本能替人省去一次输入，会议范围和发送许可仍要各找依据。</p>
      <p>文中把一次后台脚本、程序里启动和恢复任务、要保持会话并接住审批的工作台，分别举作 <code>codex exec</code>、SDK 和 <code>app-server</code> 的用法。今天试做时，我会先确认哪一步必须让人看见并能插话，再挑接入办法。</p>
      <h3>同一个入口，后台有几个人？</h3>
      <p>Anthropic 在 2026 年 10 月记录过一家企业的困扰。面向客户的 Agent 身后有十来个专岗，品牌口吻难统一，转接还增加等待。需要频繁互传细节时，他们建议让同一条主循环保留上下文，按需读工具和说明。独立取证或核验仍可分开。</p>
      <p>把这句追问放进四种协作方式里。<strong>用户从哪里进、去哪里找原件、谁能宣布完成，是三次选择。</strong>看不出谁能拍板时，要把这一项留给实际的业务约定。</p>
      <div class="cq-roles" role="group" aria-label="四种协作方式的入口、原件和完成条件">
        ${[
          ['Relay · 运单看板','看板里选中的那票货','应用工具回查的运单','人批准改签，再回看板查更新。'],
          ['Anthropic · 客服案例','顾客正在用的对话','按需查业务记录和处理说明','主循环回答顾客。能否结案还要看业务记录。'],
          ['MiniMax · Bunny','协调器与用户的对话','各任务会话交回的工作结果','协调器宣布完成。单个任务交回不够。'],
          ['OpenAI · Symphony','待办工单','工单状态与对应工作区里的改动','按工作流回查工单。一次运行结束不能替仓库放行。']
        ].map(([name,entry,source,close])=>`<section><h4>${name}</h4><dl><dt>入口</dt><dd>${entry}</dd><dt>原件</dt><dd>${source}</dd><dt>收尾</dt><dd>${close}</dd></dl></section>`).join('')}
      </div>
      <p class="ft-note">按各文章中的具体例子对照。Bunny 有隔离的任务会话，Symphony 把研发工作落在工单上。表中的回查建议是本站据此拟的验收办法。</p>
      <p>如果任务换成给客户预览，或者以公司身份发布，我会明确换一个入口，展示对方能看见的那一版。要检验这套分法，可以拿同一批真实改口重走，记下哪次漏掉指代、哪次重复填了范围、哪次误把可读当作可发。若分开任务能少串单，又不增加重复说明，就值得保留。</p>
      <p class="ft-source">${chapter(4,'产品 §3.4 · 入口与责任')}　${source('OAI-07/s2-4','Relay 运单例')}　${source('OAI-07/s2-3','三种接入')}　${source('Anth-22/s2-2','客户的转接困扰')}　${source('MiniMax/s2-4','Bunny · 中文报告第 21–22 页')}　${source('OAI-06/s4','Symphony 工单')}　<a href="#topic/lab">再试一次群成员变化</a></p>
    </section>
    <section id="clarify-tape">
      <h2>下一个委托，只有二十秒</h2>
      <p class="ft-intro">校广播室交来三段录音。调一段响度要占一次工时，交稿前只剩两次。第一段调完才能听到编导的回话。先调哪条，给他留什么问题？</p>
      <p class="ft-note">每条都可以先在本地整理。剪进哪种成片，再看各自的使用范围。波形只作示意，录音、委托和工时均为虚构。</p>
      ${initial('tape')}
      <p>下次准备打断别人，试着先写出两份可能的成品。指出哪一行会变，谁手里的证据能决定它。等回话的工夫，先做两份里都用得上的那一段。</p>
    </section>`
  }

  function announce(key,s,k){
    if(k==='reset')return '已重新开始。'
    const lead=k==='undo'?'已撤回上一步。':''
    if(key==='desk'){
      if(s.notice)return lead+s.notice
      if(k==='directory')return '翻到 3.1 的 C、D 两件候选，原单尚未核对。'+(s.phase==='edit'?question(s):'先前的问话保持原样。')
      if(k==='rule')return readRule+scopeNote
      if(s.phase==='edit')return lead+(k==='again'?'已留下一份旧稿。':'')+question(s)
      if(s.phase==='wait')return lead+(s.request.ask?'问题已留。':'先起草。')+'还有两个十五分钟。'
      const w=work(s)
      return lead+(atEnd(s)?'九点稿。':'08:45。')+w.r.answer+coverage(w)+'。'+w.headline+(atEnd(s)?review(s,w).join(' '):w.gaps.join(' '))
    }
    if(k==='next')return '午间节目的签发单到了。剩一次工时。'
    if(s.marked)return lead+(audit(s).join(' ')||(s.second?'草稿已拼好。二十秒，未播出。':'两种片头都来得及。可以打开签发单。'))
    if(k==='paper')return `已留 ${s.papers.length} 张纸。`
    return lead+'排法待核对。'
  }
  function nextFocus(key,s,k){
    if(k==='reset'||k==='again')return key==='desk'?clickKey('directory'):'input[data-cq-paper]'
    if(s.notice)return '.cq-message'
    if(k==='directory')return (s.rule||atEnd(s))?'.cq-lid strong':clickKey('rule')
    if(k==='rule')return '.cq-rule'
    if(k==='ask'||k==='skip'||k==='early'||k==='idle'||k==='next')return '.cq-prompt'
    if(k==='late-new'||k==='late-old'||k==='finish')return '.cq-report-title'
    if(k==='check')return '.cq-proof'
    return clickKey(k)+':not(:disabled)'
  }
  function mount(host){
    for(const pane of host.querySelectorAll('[data-cq-lab]')){
      const key=pane.dataset.cqLab,root=pane.querySelector('.cq-body')
      let state=empty(key),history=[]
      function dispatch(event){
        const node=event.target.closest(event.type==='click'?'button[data-cq]':'select[data-cq-field],input[data-cq-paper]')
        if(!node||node.disabled||!root.contains(node))return
        const paper=node.dataset.cqPaper
        const k=node.dataset.cq||node.dataset.cqField||(paper?'paper':'')
        if(node.tagName==='SELECT'&&(!node.selectedOptions.length||node.selectedOptions[0].defaultSelected))return
        if(k==='reset'){
          state=empty(key)
          history=[]
        }else if(k==='undo'){
          if(!history.length)return
          state=history.pop()
        }else{
          const next=JSON.parse(JSON.stringify(state))
          if(!(key==='desk'?moveDesk:moveTape)(next,k,paper||node.value))return
          if(JSON.stringify(next)===JSON.stringify(state))return
          history.push(state)
          state=next
        }
        if(paper){
          root.querySelector('.cq-proof')?.remove()
          root.querySelector(clickKey('undo')).disabled=false
        }else featurePages.redraw(root,body(key,state,history),node)
        if(!root.contains(node)){
          const dest=nextFocus(key,state,k)
          const target=root.querySelector(dest)||root.querySelector('button:not(:disabled),select,input')
          if(target){
            if(!target.matches('button,select,input'))target.tabIndex=-1
            target.focus({preventScroll:true})
            const rect=target.getBoundingClientRect()
            if(rect.height&&(rect.top<105||rect.bottom>window.innerHeight-16))target.scrollIntoView({block:'center'})
          }
        }
        pane.querySelector('.cq-voice').textContent=announce(key,state,k)
      }
      pane.addEventListener('click',dispatch)
      pane.addEventListener('change',dispatch)
    }
  }
  window.studyFeatures['1-3']={title:'早会的第一行，哪一处值得现在问？',menu,render,mount}
})()
