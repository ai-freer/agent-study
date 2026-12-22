;(()=>{
  'use strict'
  const menu=[
    ['experiment','书屋换班'],['dsq-door','同一批问询'],['dsq-basis','旧单看什么'],
    ['dsq-watch','什么时候找人'],['dsq-seed','两袋种子']
  ]
  const clone=o=>JSON.parse(JSON.stringify(o))
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
  const list=xs=>xs.join('、')
  const opts=o=>Object.entries(o)
  const link=(address,name)=>`<a href="#${address}">${name}</a>`
  const here=(anchor,name)=>link('source/DS-07/'+anchor,name)
  const raw=(lines,t)=>`<a href="https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/002-authorization.md#L${lines}" target="_blank" rel="noopener noreferrer">${t}</a>`
  const sources=(...links)=>`<p class="ft-source">${links.join('　')}</p>`
  const button=(id,label,cls='',attr='')=>`<button type="button" id="dsq-${id}" data-dsq="${id}" class="${cls}" ${attr}>${label}</button>`
  const pick=(id,t,yes=false)=>button(id,t,'dsq-pick',`aria-pressed="${yes}"`)
  const row=(...elements)=>`<div class="ft-actions">${elements.join('')}</div>`
  const field=(id,title,items,start='')=>`<label class="dsq-field"><span>${title}</span><select data-dsq="${id}" id="dsq-${id}">${opts(items).map(([k,text])=>`<option value="${k}"${start===k?' selected':''}>${text}</option>`).join('')}</select></label>`
  const group=(name,label,html)=>`<div class="dsq-set" data-dsq-panel="${name}" role="group" aria-label="${label}">${html}</div>`
  const slot=(id,body='',cls='')=>`<div id="dsq-${id}" class="${cls}">${body}</div>`
  const reply=(id,body='')=>`<div class="dsq-reply" role="status" aria-atomic="true" id="dsq-${id}">${body}</div>`
  const reset=(k,label)=>`<div class="dsq-reset">${button(k+'-undo','退回一步','ft-text','disabled')+button(k+'-reset',label,'ft-reset')}</div>`
  const fold=(id,t,body)=>`<details class="dsq-fold"><summary id="dsq-${id}">${t}</summary>${body}</details>`
  const modes={auto:'自动接',observe:'只观察',off:'关掉主动接单'}
  const modesFor=(id,selected)=>row(...opts(modes).map(([k,t])=>pick(id+'-'+k,t,k===selected)))

  // A policy change affects an unfinished assessment immediately, a live
  // mandate by notice, and an ordinarily ended mandate only upon resume.
  const desk=()=>({
    mode:'auto',on:true,rev:1,progress:0,
    bird:{halted:false,notice:0},sea:{status:'assessing',rev:1,notice:0},
    star:{status:'ended',request:'',rev:0,sub:true,notice:0,reason:'',newRev:0},
    history:[],previous:null
  })
  const rule=s=>s.on?'查架号启用':'查架号暂停'
  const policy=s=>`第 ${s.rev} 版 · ${modes[s.mode]} · ${rule(s)}`
  const papers={shelf:'再核《星图》所在的架号。',list:'另编一份天文书单。'}
  const starSummary={
    ended:'正常结束，尚未收到跟进',held:'原单已恢复，跟进归原单',done:'沿原单继续核对',
    returned:'书单已交回，待另评',revoked:'旧授权失效，等主台另评',new:'另开了新单 31'
  }
  const seaSummary={
    assessing:'正在评估',queued:'原评估已作废，待重评',auto:'已主动接单',
    observe:'只记“本来会接”，未开单',off:'不收推断请求',noRule:'没有规则命中，未开单'
  }
  const stillChecking=c=>['held','done'].includes(c.status)
  function stamp(s){
    const a=s.bird,b=s.sea,c=s.star
    const change=n=>n?`收到第 ${n} 版变更通知。原授权仍在。`:''
    const other=c.request?'追问要'+(c.request==='shelf'?'核架号。':'编书单。'):''
    const separate=c.reason==='back'||c.reason==='failed'
    const follow=c.status==='new'
      ?{name:'星图',num:'31',kind:'live',top:starSummary.new,body:'第 '+c.newRev+' 版新接。只负责'+papers[c.request]}
      :{name:'星图',num:'—',kind:'wait',top:c.reason==='back'?starSummary.returned:'跟进待主台另评',body:other+'现在没有工单持有这张纸条。'}
    return [
      {name:'山雀',num:'17',kind:a.halted?'end':'live',top:a.halted?'人已叫停':'正在查架号',
        body:a.halted?'面板撤回这张单的授权。':(change(a.notice)||'第 1 版按规则接下。')},
      {name:'潮汐',num:b.status==='auto'?'19':'—',kind:b.status==='auto'?'live':s.progress?'end':'wait',
        top:seaSummary[b.status],body:!s.progress?(b.status==='queued'?'等第 '+s.rev+' 版判断。':'第 1 版还没判完。'):
          '第 '+b.rev+' 版判定。'+change(b.notice)},
      {name:'星图',num:'18',kind:stillChecking(c)?'live':'end',
        top:c.reason==='back'?'本轮已结束，原委托留存':c.reason==='failed'?'18 号的授权已撤销':starSummary[c.status],
        body:c.status==='ended'?'第 1 版按规则接下，原授权留存。':
          '第 '+c.rev+' 版重验。'+(c.reason==='back'?'另拟书单已交回。'+(c.notice?'交回前已收第 '+c.notice+' 版通知。':''):(c.reason==='failed'?'原单未恢复。':other)+change(c.notice))},
      ...(separate?[follow]:[])
    ]
  }
  const covers={
    山雀:'M5 30 Q8 19 15 17 Q14 8 21 9 Q26 9 27 14 L32 16 L26 17 Q23 26 13 25 L5 30 M10 22 Q16 19 20 19 M21 13 h.5 M5 32 L28 28',
    潮汐:'M3 26 Q7 20 11 26 T19 26 T27 26 T35 26 M3 32 Q7 26 11 32 T19 32 T27 32 T35 32 M4 19 Q12 19 15 12 T25 10 Q19 10 21 15 Q23 20 32 19',
    星图:'M5 29 L11 21 L17 24 L24 9 L31 16 M7 21 h8 M11 17 v8 M21 9 h6 M24 6 v6 M28 16 h6 M31 13 v6 M15 24 h4 M17 22 v4 M3 29 h4 M5 27 v4'
  }
  function shelf(s){
    const rows=stamp(s)
    return `<figure class="dsq-shelf">
      <div class="dsq-bar"><b>社区书屋</b><span>${s.progress===0?'14:00':s.progress===1?'14:05':'14:10'} 当班</span></div>
      <ol>${rows.map(r=>`<li class="dsq-${r.kind}">
        <span class="dsq-spine" aria-hidden="true"><svg viewBox="0 0 36 42" aria-hidden="true"><path d="${covers[r.name]}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        <div class="dsq-title"><b>${r.name}</b><small>${r.num==='—'?'无单号':r.num+' 号'}</small></div>
        <div><strong>${r.top}</strong><span>${r.body}</span></div>
      </li>`).join('')}</ol>
      <figcaption>双线书脊表示在办，虚线表示等待判断，横线表示现在没在办。正常结束和人工叫停看旁边的说明。${s.star.reason==='back'?'《星图》的新书单和原先只查架号的 18 号分开记录。':''}</figcaption>
    </figure>`
  }
  const remember=(s,what,info)=>{
    s.history.push({what,info,when:['14:00','14:05','14:10'][s.progress],rev:s.rev})
  }
  const feedbackFor=s=>{
    const last=s.history.at(-1)
    if(!last)return s.previous?'上一班已存好。现在从第 1 版重来。':'先选一种接法，也可以让《潮汐》先判完。'
    return `<b>${last.what}</b>　${last.info}`
  }
  function switchRules(s,id){
    const old=s.mode,was=s.on,prior=s.rev
    if(id==='rule')s.on=!s.on
    else s.mode=id.slice(5)
    if(old===s.mode&&was===s.on)return
    s.rev++
    const note=[]
    if(s.sea.status==='assessing'){
      s.sea.status='queued'
      note.push(`《潮汐》第 ${prior} 版判断作废，记为未能判定，原消息重新排队。`)
    }else if(s.sea.status==='queued')note.push('《潮汐》还没重新开评，仍只排一次。')
    const affected=[]
    if((old==='auto'&&s.mode!=='auto')||was!==s.on){
      for(const [k,live,name] of [['bird',!s.bird.halted,'《山雀》17 号'],['sea',s.sea.status==='auto','《潮汐》19 号'],['star',stillChecking(s.star),'《星图》18 号']]){
        if(live){s[k].notice=s.rev;affected.push(name)}
      }
    }
    if(affected.length)note.push(list(affected)+'收到变更通知，仍只许查架号。')
    if(s.star.status==='ended')note.push('《星图》仍是结束状态，原授权还没重验。')
    if(s.star.reason==='back')note.push('《星图》18 号本轮已结束，不收新的在办通知。')
    if(s.star.reason==='failed')note.push('18 号先前已撤销授权，不会随设置恢复。')
    if(!note.length)note.push('已经作出的决定不重算，接下来用新设置。')
    remember(s,policy(s),note.join(''))
  }
  function judgeSea(s){
    const b=s.sea
    const again=b.status==='queued'
    const reason=s.mode==='off'?'没有点名，关闭主动接单后不产生推断候选。':
      !s.on?'只查了启用中的“缺页”，这张问的是架号，没有命中。':
      '核过“查架号”和“缺页”，只命中前一条。'+(s.mode==='auto'?'接下 19 号，范围只到核架号。':'记下“本来会接”，没有新工单。')
    b.status=s.mode==='off'?'off':!s.on?'noRule':s.mode
    b.rev=s.rev
    s.progress=1
    remember(s,`《潮汐》按第 ${s.rev} 版${again?'重新判断':'判完'}`,reason)
  }
  function askStar(s,id){
    s.progress=2
    const c=s.star
    c.request=id.slice(4)
    c.rev=s.rev
    const why=[s.mode!=='auto'?'当前没有自动接单':'',!s.on?'原来命中的“查架号”已停用':''].filter(Boolean)
    if(why.length){
      c.status='revoked';c.reason='failed'
      remember(s,'18 号不能恢复',list(why)+'。旧授权撤销。这条跟进没有交给 18 号，也没有别的工单持有，回主台重新判断。')
    }else{
      c.status='held'
      remember(s,'18 号恢复了','仍收原讨论，原准入条件、自动模式和所用规则都有效。跟进先归 18 号，主台只收到通知。还要对照原委托的范围。')
    }
  }
  function route(s,id){
    const c=s.star
    if(id==='unsubscribe'){
      c.sub=false
      remember(s,'取消订阅','以后不再通过这条订阅收新话。'+(c.status==='held'?'这条已收到的跟进仍归 18 号。':'这条跟进已经交回，去向不变。'))
    }else if(id==='fresh'){
      if(c.status==='held')remember(s,'主台不能抢接','18 号仍持有这条跟进。即使是馆员明确点名，主台也不能同时再派一张单。')
      else{
        c.status='new';c.newRev=s.rev
        remember(s,'新开 31 号','主台按第 '+s.rev+' 版另评。登记馆员点名，属于明确请求，本次决定接下。31 号只负责'+papers[c.request]+'原单的范围没改。')
      }
    }else if(c.status!=='held'){
      const returning=id==='give'
      const why=c.status==='revoked'?
        '重验失败，原授权已经撤销。'+(returning?'这条跟进没有交给 18 号，它没有可交回的消息。':'不能再按旧单办理。'):
        '这条消息已经交回。'+(returning?'重复交回不会多排一次。':'新书单仍在原范围外，18 号不能接着办。')
      remember(s,'18 号手里没有这张纸条',why)
    }else if(id==='give'){
      if(c.request==='shelf')remember(s,'这次仍归 18 号','馆员只问原书的架号，属于原委托，也没有指向别的工单。')
      else{
        c.status='returned';c.reason='back'
        remember(s,'18 号交回了这张纸条','另拟书单超出查架号的范围。本轮结束，18 号的原委托留存。这条消息没有其他持有者，主台可以另评。'+(c.sub?'原订阅还在。':'刚才退掉的订阅没有恢复。'))
      }
    }else if(c.request==='list')remember(s,'原单不能编书单','18 号收到纸条，只受托核对架号。它还持有这条新要求。')
    else{
      c.status='done'
      remember(s,'继续用 18 号','核架号仍在原范围内。这次沿用旧委托，没有产生新的接单决定。')
    }
  }
  function handleDesk(s,id){
    if(id==='another'){
      const previous={rows:stamp(s),steps:s.history,policy:policy(s)}
      Object.assign(s,desk(),{previous})
    }else if(id==='halt'){
      s.bird.halted=true
      remember(s,'17 号由人叫停','面板命令直接撤回《山雀》的委托。其他工单和接单规矩保持原样。')
    }else if(id==='rule'||id.startsWith('mode-'))switchRules(s,id)
    else if(id==='sea')judgeSea(s)
    else if(id.startsWith('ask-'))askStar(s,id)
    else route(s,id)
  }
  const history=steps=>`<ol class="dsq-history">${steps.map(x=>`<li><small>${x.when} · 第 ${x.rev} 版</small><b>${x.what}</b>　${x.info}</li>`).join('')}</ol>`
  function renderDesk(s,{put,show,press,get}){
    const c=s.star
    put('shelf',shelf(s))
    put('policy',policy(s))
    for(const m of Object.keys(modes))press('mode-'+m,m===s.mode)
    put('rule',s.on?'暂停查架规则':'恢复查架规则')
    get('halt').disabled=s.bird.halted
    show('sea',!s.progress)
    show('arrive',s.progress===1)
    show('process',s.progress===2&&c.status!=='done'&&c.status!=='new')
    show('unsubscribe',c.sub&&(c.status==='held'||c.status==='returned'))
    const subscription=c.reason==='failed'?'':c.sub?'18 号仍订阅原讨论。':'18 号已退订。'
    put('ticket',s.progress===2?`<b>18 号原委托 · 只核《星图》架号</b><p>馆员点名说“${papers[c.request]}”</p><p>${starSummary[c.status]}。${c.reason==='back'?'18 号本轮已结束，原委托留存。':c.reason==='failed'&&c.status==='new'?'18 号授权已撤销。':''}${subscription}</p>`:'')
    put('event',feedbackFor(s))
    get('another').disabled=!s.history.length
    put('log',s.history.length?history(s.history):'还没有新动作。')
    const p=s.previous
    put('previous',p?`<b>上一班留底　${p.policy}</b>${p.rows.map(r=>`<p>《${r.name}》${r.num==='—'?'未开单':r.num+' 号'} · ${r.top}。${r.body}</p>`).join('')}${fold('lastlog','回看上一班的次序',history(p.steps))}`:'')
  }
  function opening(){
    return `<section id="experiment">
      <h2>改了接单规矩，哪本书还能照旧查？</h2>
      <p class="ft-intro">社区书屋有个 Agent，专帮人核对书架号。管理员看它太忙，想先看看它本来会接哪些活，暂时别让它自己开新单。桌上还有三本书。</p>
      ${group('desk','书屋的三次交接',`
        ${slot('shelf',shelf(desk()))}
        <p>三本书最初都是登记馆员随口问的，没点名。书屋收全组消息，按“查架号”规则主动接单。另一条“缺页”规则始终开着。</p>
        <p><b>先让《潮汐》只留下“本来会接”的记录。</b>你准备何时改接法？</p>
        ${slot('policy',policy(desk()),'dsq-policy')}
        ${modesFor('mode','auto')}
        ${row(button('rule','暂停查架规则'),button('halt','面板叫停《山雀》'))}
        ${reply('event',feedbackFor(desk()))}
        ${button('sea','14:05　判完《潮汐》','ft-primary')}
        <div id="dsq-arrive" hidden>
          <p><b>14:10　给《星图》补一条追问。</b>仍收原讨论，仍是登记馆员，这回明确点名。任选一句，试试谁先拿到。</p>
          ${row(button('ask-shelf','请再查架号'),button('ask-list','请另拟书单'))}
        </div>
        ${slot('ticket','','dsq-slip')}
        <div id="dsq-process" hidden>
          ${row(button('continue','18 号照办'),button('give','18 号交回'),button('fresh','主台另开单'))}
          ${button('unsubscribe','退订这串讨论','ft-text')}
        </div>
        ${fold('showlog','按先后查当班记录',slot('log','还没有新动作。'))}
        ${row(button('another','夹存这一班，从头再排','','disabled'))}
        ${slot('previous','','dsq-last')}
        ${reset('desk','重置书屋')}
      `)}
      <p class="ft-note">书屋、单号和时刻都是本站假设。三本书各有一串讨论。18 号原本已结束。为追问恢复后，如果只收到超范围的新要求，就交回消息、结束本轮，原委托留存。换设置不重写已经作出的决定。每次切换给规矩编一个新号，方便复盘。练习只推演一个接待点，调整接单方式不会改变它收到哪些消息。核架号与另拟书单均只在纸上推演，不查询、派工或联系任何人。</p>
      <h3>把同一次换规挪到后面</h3>
      <p>先让《潮汐》判完再切到只观察。比较两班留底，当前设置相同，19 号有没有开出来？再让《星图》先收到追问，试着把手里的纸条和今后的订阅分开。</p>
      <p>2026 年 10 月的 DeepSeek Super-agent 原型把三件事分别记下来。是否接一项新工作叫作评估（Eval）。一旦接下，就有一张工单（Ticket）和一份写明依据与范围的委托（Mandate）。订阅则把讨论里的新材料送给办事的人。书里夹一张写着“另拟书单”的便签，不能顺手改掉原委托。</p>
      <p>换规则、换接单模式、换来源的接单政策，都会改变策略版本。正在评的那批要用新版本重来，旧判断记作无法完成。在办工单中，只有受影响的收到通知。正常结束的先留住原委托，真要续办时再核。运行 Agent 的宿主负责执行这些约束，不能让一段来信自己改写名单。</p>
      ${sources(raw('107-L141','002 原件 · 换规和重验'),here('s2-5','策略版本'),here('s2-6','恢复与叫停'),link('learn/1/4/sec-4-2','产品 · 用户改口'))}
    </section>`
  }

  // Independent threads, no subscriptions. Plain chat may be dismissed from
  // its card. A positive assessment is different from an explicit request.
  const cases=[
    {who:'登记馆员，点名',line:'请帮忙查《石桥》的架号。',direct:true,member:true,want:'架号'},
    {who:'登记馆员，没点名',line:'《秧歌》这里少了两页，想请人核一下。',member:true,want:'缺页'},
    {who:'访客，点名',line:'帮我找找《绿洲》的架号吧。',direct:true,want:'架号'},
    {who:'访客，没点名',line:'有人知道《山花》的架号吗？',want:'架号'},
    {who:'登记的自动提醒，点名',line:'请核《春雷》缺的那页。',direct:true,bot:true,member:true,want:'缺页'},
    {who:'未登记的自动提醒，点名',line:'请查《河岸》架号。',bot:true,direct:true,want:'架号'},
    {who:'登记馆员，没点名',line:'刚才那阵雨真大。',member:true,want:''}
  ]
  const reads={all:'收齐便签',direct:'只收点名'}
  const visitors={ignore:'忽略',inferred:'按推断评估',explicit:'按明确请求'}
  const intake=()=>({reading:'all',visitor:'ignore',mode:'observe',last:null,prev:null})
  const settings=s=>({reading:s.reading,visitor:s.visitor,mode:s.mode})
  const config=s=>`${reads[s.reading]} · 访客点名${visitors[s.visitor]} · ${modes[s.mode]}`
  const decisions={out:'未收到',skip:'不准入',explicit:'明确请求',none:'无推断候选',ignore:'略过闲聊',observe:'记“本来会接”',auto:'已接单'}
  function destination(row,s){
    if(s.reading==='direct'&&!row.direct)return ['out','这次只收点名，没到接待台。']
    if(row.bot&&!row.member)return ['skip','不在自动提醒名单。']
    if(!row.bot&&row.member&&row.direct)return ['explicit','登记馆员点名，等主台决定。']
    if(!row.bot&&!row.member){
      if(!row.direct)return ['skip','访客未点名，这一格忽略。']
      if(s.visitor==='ignore')return ['skip','访客点名这一格忽略。']
      if(s.visitor==='explicit')return ['explicit','这一格按明确请求受理，等主台决定。']
    }
    const how=row.bot?'自动提醒最多算推断。':!row.member?'访客点名这一格按推断。':'馆员未点名，按推断。'
    if(s.mode==='off')return ['none',how+'主动接单已关。']
    if(!row.want)return ['ignore',how+'便签显然无关，直接略过，没逐条评规则。']
    return [s.mode,how+'查了两条规则，只命中“'+row.want+'”。'+(s.mode==='auto'?'按这条规则接下。':'留一条观察记录，未开单。')]
  }
  function admit(s){
    const rows=cases.map(r=>destination(r,s))
    const numbers=what=>rows.flatMap(([k],i)=>what.includes(k)?[i+1]:[])
    const received=rows.length-numbers(['out']).length
    const seen=numbers(['explicit','observe','auto'])
    const missed=cases.flatMap((r,i)=>r.want&&!seen.includes(i+1)?[i+1]:[])
    const count=t=>numbers([t]).length
    const line=`实收 ${received}/7，明确待判 ${count('explicit')} 条，记“本来会接” ${count('observe')} 条，主动接下 ${count('auto')} 条。`
    const unavailable=`有需求却没进这三类的便签共 ${missed.length}/6 条${missed.length?'（'+list(missed)+' 号）':''}。`
    return {...settings(s),rows,line,unavailable}
  }
  function editIntake(s,id,v){
    if(id==='read'){
      const n=admit(s)
      if(s.last&&!same(n,s.last))s.prev=s.last
      s.last=n
    }else if(id.startsWith('door-'))s.mode=id.slice(5)
    else s[id]=v
  }
  function rowsFor(run){
    return `<ol class="dsq-list">${cases.map((x,i)=>`<li>
      <div><small>${i+1}　${x.who}</small><span>${x.line}</span></div>
      ${run?`<div><b>${decisions[run.rows[i][0]]}</b><span>${run.rows[i][1]}</span></div>`:''}
    </li>`).join('')}</ol>`
  }
  function paintIntake(s,{put,value,press}){
    for(const k of ['reading','visitor'])value(k,s[k])
    for(const m of Object.keys(modes))press('door-'+m,m===s.mode)
    const r=s.last
    const changed=r&&!same(settings(s),settings(r))
    put('incoming',r?`${changed?'<b>新条件还没试。</b>下面保留上批记录。<br>':''}${config(r)}<br>${r.line}<br>${r.unavailable}`:'七条便签已备好。先试一批，再只换一处。')
    put('batch',rowsFor(r))
    const prev=s.prev
    const diff=prev&&r?r.rows.flatMap(([s],i)=>s===prev.rows[i][0]?[]:[i+1]):[]
    put('past',prev?`<b>上批　${config(prev)}</b><p>${prev.line}${prev.unavailable}</p>去向${diff.length?'改变的是 '+list(diff)+' 号':'相同'}。`:'')
  }
  function second(){
    return `<section id="dsq-door">
      <h2>观察了一天，为什么还会漏看一张求助？</h2>
      <p>挑一个没有旧工单的接待点。七条便签来自七串独立讨论。馆员事后读过全部原件，认出六条查书需求，另有一句闲聊。看看接待台会把哪些送去判断。</p>
      ${group('intake','七张独立问询',`
        <div class="dsq-fields">
          ${field('reading','这个接待点收什么',reads,'all')}
          ${field('visitor','访客点名这一格',visitors,'ignore')}
        </div>
        ${modesFor('door','observe')}
        <p>这批独立试算。两条规则都开着。登记馆员未点名按推断，访客未点名忽略。明确请求停在主台等决定。</p>
        ${button('read','按这些条件接待一批','ft-primary')}
        ${reply('incoming','七条便签已备好。先试一批，再只换一处。')}
        ${slot('batch',rowsFor(null))}
        ${slot('past','','dsq-last')}
        ${reset('intake','还原接待点')}
      `)}
      <p class="ft-note">6 是这次独立复核认出的需求条数，含两条自动提醒。统计落在哪一类，不表示每一条都该接。试着固定“只观察”，只改收件范围。漏看的那张是没收到、没准入，还是评过才没接？</p>
      <h3>原件里的三格准入表</h3>
      <p>第 58–71 行按接收范围逐行设置。飞书有不同会话，GitHub 分新议题、新合并请求、评论和默认分支的自动检查。下表写的是人的普通新话。名单内的人直接点名或私聊，单独按明确请求办理。</p>
      <table class="dsq-table">
        <caption>每个范围最多三格。收不到未点名消息时，那两格不适用。</caption>
        <thead><tr><th scope="col">说话的人</th><th scope="col">默认</th><th scope="col">还能怎样定</th></tr></thead>
        <tbody>
          <tr><th scope="row">名单内，没点名</th><td>推断</td><td>忽略</td></tr>
          <tr><th scope="row">名单外，点名</th><td>忽略</td><td>推断或明确请求</td></tr>
          <tr><th scope="row">名单外，没点名</th><td>忽略</td><td>推断</td></tr>
        </tbody>
      </table>
      <p>没有发件人的持续集成（CI）结果只用末格。机器人另看自己的名单。列入后还要点名或在全收范围内，最多是推断候选，不能据它叫停工单。第 81 行还提醒，系统按普通账号识别的自动评审，会被当成人。团队提示要注明实际角色。我会把谁在自动发言也交给接待人员核实。</p>
      <p>推断候选需要评估。正式评时，每条启用规则各判一次，有匹配才可能主动接单。明显无关的闲聊可从卡面直接略过，记录为 <code>ignoredFromCard</code>，不能当成“逐条查过，零命中”。命中的规则写进委托，随单的流程与沟通要求优先于默认做法。要让所有工单遵守的要求，才写进团队通用说明。</p>
      <p>原型建议先看过决定记录，再考虑自动接。默认的 <b>observe</b> 模式，把本来会接的记为忽略，并标上 <code>would accept</code>。<b>auto</b> 才让通过的推断请求开单。<b>off</b> 连推断候选也不产生。明确请求在三种模式下都能送主台决定。一次判多条时，拒绝一条不会使其余决定失效。</p>
      ${sources(raw('46-L105','原件三张表'),here('s2-3','身份与准入'),here('s2-4','接单模式'),link('learn/1/6/sec-6-5','产品 · 怎样命名观察开关'),link('learn/0/8/sec-8-4','全景 · 抽查被略过的消息'))}
    </section>`
  }
  function third(){
    return `<section id="dsq-basis">
      <h2>有人在旧单下面追问，先翻哪一页？</h2>
      <p>先看这条消息归谁处置。一本书可同时有人校页、有人查架号。倘若两单都收到了同一条超范围的人工追问，只交回一份，另一份还在原处。要等最后一个持有者交回或释放，主台才能重新评估，并看到交回理由。主台看见跟进通知时，不能再同时接单、改派、忽略或重排。</p>
      <p>执行者只交回自己持有的那条消息，一次就够。交回不退订，退订也不交回。工单结束时，没读、没接手的追问要释放，包括末次报告后才到且未确认、未回答、未交回的消息。已认领的消息不应因此重复派发。人也可从面板把一条跟进送回评估。</p>
      <p>如果只是旁听别组讨论，收到的内容仅供参考，不能让结束的工单复工，也不取得本单跟进的强度。消息仍可按普通入口另评。机器人的消息即使送进在办单当背景，另走评估的那一份仍要独立判断。机器人和 CI 都叫不醒已结束的单。</p>
      ${fold('follow','追问交回后，如何判断请求有多明确？',`<p>名单内的人在已有工单的本单讨论跟进，可按明确请求判断。名单外一般按推断，哪怕对应的普通新话原本会被忽略。例外是该范围把相应一格设成明确请求，此时仍按明确请求判断。这说的是要重新评估的时候，不能抢走别人手里的消息。</p>
        <p>跟进中有人要求停下时，主台可以按跟进强度核实请求，执行者不能自行声称用户已叫停。一条停单消息通常不再自动排一次，另有工单交回时例外。剩下的委托还要单独判断。面板上的人工停单直接作用于那一张，撤回该单授权。要重新做，必须再接一单。</p>`)}
      <h3>恢复前，按原来接下它的依据复核</h3>
      <p>正常结束会保留委托。只要是人对本单的跟进，即使说话人换了，也可能让它恢复。先查来源是否还在听原讨论，不要求仍然全收。再看原委托靠什么成立。下列条件有重叠，要一起满足。</p>
      <dl class="dsq-bases">
        <dt>明确跟进</dt><dd>若原单依据明确跟进接下，通过来源检查即可。不能把今天有人点名当作当初的依据。</dd>
        <dt>推断接单</dt><dd>今天仍要自动接单，当时命中的规则仍须启用。</dd>
        <dt>按表准入</dt><dd>用今天的表和原发件人的当前名单资格复核，强度不能低于当初。靠推断接的还须满足上一条。</dd>
        <dt>由机器人引出</dt><dd>那个机器人仍在本来源的名单上，推断接单的条件也要满足。</dd>
        <dt>其他委托</dt><dd>例如最初由登记馆员直接点名，原发件人仍须在本来源的允许名单里。</dd>
      </dl>
      <p>恢复通过后，执行者还得看这次要的事是否落在原范围内。重验失败则撤销原授权，旧单仍结束，不能再把消息挂回去。等候的消息没有其他持有者才回到评估。主台不会收到“已经交给执行者”的通知。处理暂停后也要留意这一条。</p>
      <p>入口还有另一只开关。来源暂时关闭，待发回复先等。若来源已经不再听那个目的地，待发回复会丢弃。要判断收件人是否见过回复，得另外看交付记录。</p>
      ${sources(raw('18-L44','原件 · 跟进与释放'),raw('125-L145','原件 · 续办条件'),here('s2-2','原讨论与旁听'),link('source/DS-06/experiment','两张单都在等一句话'),link('source/DS-08/s2-6','中断后哪些记录还在'),link('learn/0/3/sec-3-3','全景 · 这一次的范围'))}
    </section>`
  }

  // No duration for a running assessment is inferred from the article.
  // The two observation windows are computed from the last failed judgement.
  const monitor=()=>({state:'queued',expired:0,age:null,wait:0,dismissed:false,minutes:'60',events:[]})
  const intervals={'1':'1 分钟','59':'59 分钟','60':'1 小时','120':'2 小时','1380':'23 小时','1440':'24 小时'}
  const elapsed=m=>m<60?m+' 分钟':Math.floor(m/60)+' 小时'+(m%60?' '+m%60+' 分钟':'')
  const watchLabels={queued:'待送达',running:'正在评估',unavailable:'无法判定',resolved:'新一轮已有决定'}
  function tick(s,k,v){
    if(k==='minutes'){s.minutes=v;return}
    let msg=''
    if(k==='advance'){
      const step=+s.minutes
      if(s.state==='queued')s.wait+=step
      if(s.age!==null)s.age+=step
      msg='再过 '+intervals[s.minutes]+'。'+(s.state==='queued'?'还在排队，未开始计算本轮超时。':'原记录仍然留着。')
    }else if(k==='deliver'){
      s.state='running'
      msg='候选送到主台。现在才开始计算本轮时限。'
    }else if(k==='expire'||k==='fault'){
      const exp=k==='expire'
      if(exp)s.expired++
      if(exp&&s.expired<3){
        s.state='queued'
        msg='连续第 '+s.expired+' 次超时，原消息再排。没有作出接单决定。'
      }else{
        s.state='unavailable'
        s.age=0
        s.dismissed=false
        msg=(exp?'连续第三次超时。':'本次评估直接失败。')+'记下无法判定，未开单。'
      }
    }else if(k==='retry'){
      s.expired=0
      s.state='queued'
      msg='按人的要求重新排队。上回的异常还未解决，当前没有新结果。'
    }else if(k==='dismiss'){
      s.dismissed=true
      msg='不再要求人工关注这一条。没有补作接单决定，练习保留未解决记录。'
    }else if(k==='finish'){
      s.state='resolved'
      msg='本次作出有效决定。'+(s.age===null?'此前没有记下无法判定。':'这串讨论的旧问题标为已解决。')
    }
    s.events.push(msg)
  }
  function windows(s){
    const active=s.age!==null&&s.state!=='resolved'
    const health=active&&s.age<60
    const pending=s.state==='queued'||s.state==='running'
    const ask=active&&s.age<1440&&!s.dismissed&&!pending
    const age=s.age===null?'还没有无法判定的记录。':'上次无法判定距今 '+elapsed(s.age)+'。'
    const condition=!active?(s.state==='resolved'&&s.age!==null?'已有后续决定。':'没有待查异常。'):
      s.dismissed?'人已取消提醒。':s.age>=1440?'这条已满 24 小时。':pending?'正在排队或评估。':'仍是本讨论最新判定，未取消，也没在重试。'
    return {health,ask,age,condition}
  }
  function clocks(s){
    const w=windows(s)
    return `<div class="dsq-clock"><b>${watchLabels[s.state]}</b><span>累计排队 ${elapsed(s.wait)}</span></div>
      <div class="dsq-track"><span>最近一小时</span><b>${w.health?'计入异常':'不计入'}</b></div>
      <div class="dsq-track"><span>面板此刻</span><b>${w.ask?'请人关注':'不提醒'}</b></div>
      <p>${w.age}${w.condition}</p>`
  }
  function drawWatch(s,{put,value,get}){
    value('minutes',s.minutes)
    const r=s.state==='running',q=s.state==='queued',u=s.state==='unavailable'
    get('minutes').disabled=get('advance').disabled=r||s.state==='resolved'
    get('deliver').disabled=!q
    get('expire').disabled=get('fault').disabled=get('finish').disabled=!r
    get('retry').disabled=!u
    get('dismiss').disabled=!u||s.dismissed||s.age>=1440
    put('readout',clocks(s))
    put('notice',s.events.at(-1)||'先试着让候选等两小时，再把它交给主台。')
    put('timelog',s.events.length?`<ol>${s.events.map(e=>`<li>${e}</li>`).join('')}</ol>`:'还没有事件。')
  }
  function fourth(){
    return `<section id="dsq-watch">
      <h2>最近一小时没异常，为什么还要找人？</h2>
      <p>一位馆员说“我昨天的请求怎么没下文”。先查候选有没有送到主台。原型从送达才开始算评估时限。连续超时会重排两次，第三次才记为 <code>unavailable</code>。评估直接失败则当次就记。它只说明没能判定。</p>
      ${group('watch','一条未完成的请求',`
        ${slot('readout',clocks(monitor()),'dsq-readout')}
        ${reply('notice','先试着让候选等两小时，再把它交给主台。')}
        <div class="dsq-tick">${field('minutes','让记录再过多久',intervals,'60')+button('advance','让时间过去')}</div>
        ${row(button('deliver','送达主台'),button('expire','本轮超时','','disabled'),button('fault','评估直接失败','','disabled'),button('finish','本轮有决定','','disabled'))}
        ${row(button('retry','请再评一次','','disabled'),button('dismiss','取消这条提醒','','disabled'))}
        ${fold('times','核对事件次序',slot('timelog','还没有事件。'))}
        ${reset('watch','从排队重新来')}
      `)}
      <p class="ft-note">一次只看一个讨论。这里用“未满 60 分钟”演示最近一小时，原文未定整点取舍。排队和记录年龄按你拨过的时间计算。评估中只选发生了什么，没把未公布的单轮时长算进去。练习把提醒关闭和问题解决分开，后续有效决定才消掉旧问题。</p>
      <p>健康检查报告最近一小时还没解决的记录。面板请人关注另看四件事。未满 24 小时，仍是本讨论最新决定，人没有取消提醒，而且这串讨论既没在排队，也没在评估。刚失败就重排，和两小时后仍无人处理，两个窗口会给出相反的读数。</p>
      <p>“放满半天没人认领才问一次”这样的等待条件交给消息来源，到点再查。接单判断自身不负责等。换规时旧评估即刻作废并重排，也不用等它连续超时。</p>
      ${sources(raw('143-L155','原件 · 时限和两个窗口'),here('s3-1','哪些数原文没给'),link('source/DS-10/s2','面板上的待办'))}
      <h3>到 2026 年 12 月，我会保留哪几次检查？</h3>
      <p>这份 002 是 10 月原型的设计规格，没有比较团队的误接率，也没给观察几天才够的答案。试用时我会让值班人独立读一小批原消息。除了数本来会接的，还看漏掉了谁，以及本来不该接却会接的有哪些。换模型、换接待范围后，把两种错误都再验一次。</p>
      <p>10 月 8 日，Anthropic 的自动简报示例把用户偏好设为只读，另留可写的进度。每次开始先重读规则，读不到就停并说明。它每次另起会话。书屋还要保留原单为什么能接，才能分辨哪些旧委托得重新核准。</p>
      <p>还有一道更靠后的问题，能不能拿着做完的东西交出去？002 第 123 行将处理结果的条件归入执行指令。3 月 25 日 Anthropic 讨论的是动作审批。文章里的 93% 指用户同意人工提示的比例。另取 52 个真实的过度行动样本，完整分类流程漏判率为 17%。这两个数都量不出书屋该接哪张单。</p>
      <p>假如用户要求立刻停止交付，我会到交付端查两件事。待发件有没有被拦住？已经发出的有多少？工程篇第 16 项特意把即时阻断列为更严格的验收要求。仅凭这套原型发过变更通知，无法作出这样的承诺。</p>
      ${sources(link('source/Anth-26/s2','自动简报如何读偏好'),link('source/Anth-14/s3-1','审批评测的分母'),link('learn/2/7/sec-7-2','工程 · 加验第 16 项'),link('learn/1/6/sec-6-3','产品 · 确认之后'))}
    </section>`
  }

  // These are independent archives. The counterfactual changes when one
  // instruction took effect, without rewriting either original mandate.
  const seeds=['紫苏','薄荷']
  const stalls={
    yard:{name:'庭院场',lots:[{time:20,byRule:true},{time:40,byRule:true}]},
    hall:{name:'廊下场',lots:[{time:50,byRule:true},{time:50,byRule:false}]}
  }
  const positions=[15,25,35,45,55]
  const calls={'':'先排两袋','a':'仅紫苏另评','b':'仅薄荷另评','both':'两袋都另评','none':'两袋都沿原单'}
  const facts={origin:'当初如何接单',clock:'本次追问时间',speaker:'这次谁点了名',finish:'是否正常结单'}
  const newChoice=()=>({choice:'',fact:'',minute:'',judged:false})
  const lab=()=>({stall:'yard',yard:newChoice(),hall:newChoice()})
  function split(lots,time){
    const [a,b]=lots.map(x=>x.byRule&&x.time>time)
    return a&&b?'both':a?'a':b?'b':'none'
  }
  function choose(s,k,v){
    if(k==='stall'){s.stall=v;return}
    const c=s[s.stall]
    if(k==='judge'){c.judged=true;return}
    c.judged=false
    if(k==='choice')c.choice=v
    else if(k.startsWith('mark-'))c.fact=k.slice(5)
    else if(k.startsWith('minute-'))c.minute=k.slice(7)
  }
  function evidence(s){
    const c=s[s.stall],lots=stalls[s.stall].lots
    if(!c.judged)return ''
    const empty=[!c.choice?'去向':'',!c.fact?'差异依据':'',!c.minute?'试改时刻':''].filter(Boolean)
    if(empty.length)return `还缺${list(empty)}。已经选的都保留。`
    const answer=split(lots,30),pivot=lots[0].time===lots[1].time?'origin':'clock'
    const edited=split(lots,+c.minute)
    const first=positions.find(t=>split(lots,t)==='none')
    const sameRoute=c.choice===answer,sameFact=c.fact===pivot,early=+c.minute===first
    if(sameRoute&&sameFact&&early){
      const why=pivot==='clock'?'两袋原本都靠推断接下。紫苏在 09:20 先恢复，09:30 的通知没有立即撤掉原委托。薄荷到 09:40 才要重验。':
        '两条跟进同在 09:50。紫苏原来靠推断，重验时已经只观察。薄荷最初就是登记员明确点名，该员仍在名单内。'
      return `<b>三处都对上了。按原记录，${calls[answer]}。</b><p>${why}</p><p>只在副本上把公告移到 09:${first}，两袋都能先按原条件恢复。再早一个备选时刻仍有旧单过不了重验。本次只解释能否沿原单办理，没有替另评的请求作出接单决定。</p>`
    }
    const choice=sameRoute?'原单去向可以保留。':c.choice==='both'?'两张单都要另评吗？逐张查它在恢复时靠什么获准。':
      c.choice==='none'?'两张单都能继续吗？今天点名能替换原委托的来由吗？':'你挑的是'+(c.choice==='a'?'紫苏':'薄荷')+'。把两次重验各自用到的条件再对一次。'
    const fact=sameFact?'选的依据确实能区分两袋。':({
      speaker:'追问人和这次点名的方式都相同，解释不了差异。',
      finish:'两张单都是正常结束，结束方式解释不了差异。',
      clock:'两条追问在同一分钟。再看看哪里有差别。',
      origin:'两张单当初的接法相同。再看看哪里有差别。'
    })[c.fact]
    const shift=early?'试改时刻可以保留。':edited==='none'?'这个时刻两袋都能续办。还有更早的一档可试。':
      `09:${c.minute} 就换成只观察，${edited==='both'?'两袋都得另评':'仍有一袋要另评'}。`
    return `<b>${choice}</b><p>${fact}</p><p>${shift}</p>`
  }
  function seedTable(stall){
    const data=stalls[stall]
    return `<div class="dsq-seedtable">
      <div class="dsq-bar"><b>${data.name} · 交接簿</b><span>09:30 改只观察</span></div>
      ${data.lots.map((x,i)=>`<div class="dsq-lot">
        <b>${seeds[i]}</b>
        <div><span>原委托</span>${x.byRule?'登记员没点名，按规则主动接下':'登记员点名后明确接下'}</div>
        <div><span>追问到达</span>09:${x.time}</div>
      </div>`).join('')}
    </div>`
  }
  function paintSeeds(s,{put,value,press}){
    const c=s[s.stall]
    value('stall',s.stall)
    value('choice',c.choice)
    put('archive',seedTable(s.stall))
    for(const k of Object.keys(facts))press('mark-'+k,c.fact===k)
    for(const t of positions)press('minute-'+t,c.minute===String(t))
    put('pick',c.minute?'试改副本　09:'+c.minute+' 切到只观察。原记录仍是 09:30。':'原记录的时间不动。请选择一个试改时刻。')
    put('conclusion',evidence(s))
  }
  function transfer(){
    return `<section id="dsq-seed">
      <h2>换到种子交换会，哪袋还得另评？</h2>
      <p>两袋种子各有一张核对品名的旧单，都在 09:00 正常结束。09:30，交换会从自动接单改为只观察。前后只有这项变化。两袋的登记员始终在名单里，原讨论都照常全收。对应准入格和规则一直有效。</p>
      <p>同一位登记员在两张单各自的讨论里点名，请再核一次原来的品名。追问到达就试着恢复。能恢复的单会一直办到十点以后。现在交班，你得把不能沿原单办的消息标出来另评。</p>
      ${group('seed','两袋种子的交接簿',`
        ${field('stall','换一份独立记录',Object.fromEntries(opts(stalls).map(([id,v])=>[id,v.name])),'yard')}
        ${slot('archive',seedTable('yard'))}
        ${field('choice','按原记录，哪些追问要另评？',calls)}
        <p>哪项事实能解释两袋去向的差别？</p>
        ${row(...opts(facts).map(([k,t])=>pick('mark-'+k,t)))}
        <p>再用一份独立副本。只改公告的生效时间，让两张都能沿原单办。以下最早可选哪一分钟？</p>
        ${row(...positions.map(t=>pick('minute-'+t,'09:'+t)))}
        ${slot('pick','原记录的时间不动。请选择一个试改时刻。','dsq-muted')}
        ${button('judge','核对这次交班','ft-primary')}
        ${reply('conclusion')}
        ${reset('seed','清空两场意见')}
      `)}
      <p class="ft-note">两场记录、时点和品名均为本站虚构。切换场次保留各自意见。没有其他工单持有这些消息。只在练习副本中挪动时刻，不回改原来的委托。</p>
      <p>下次有人问“怎么还在干活”，先把那张单最初为什么能接、后来有没有结束、规则变动和下一条追问各在什么时刻写在一起。再去找真正需要停下的那一步。</p>
      ${sources(here('experiment','回到书屋'),here('dsq-basis','查恢复条件'),here('s6','原型没有验证的事'))}
    </section>`
  }

  function mount(host){
    const nodes=new Map([...host.querySelectorAll('[id^="dsq-"]')].map(n=>[n.id.slice(4),n]))
    const get=k=>nodes.get(k)||host.querySelector('#dsq-'+k)
    const cache=new Map()
    const ui={
      get,
      put(k,t){
        if(cache.get(k)===t)return
        get(k).innerHTML=t
        cache.set(k,t)
      },
      press(k,on){get(k).setAttribute('aria-pressed',String(on))},
      show(k,visible){get(k).hidden=!visible},
      value(k,v){if(get(k).value!==v)get(k).value=v}
    }
    const configs={
      desk:[desk,handleDesk,renderDesk,'mode-auto','event'],
      intake:[intake,editIntake,paintIntake,'reading','incoming'],
      watch:[monitor,tick,drawWatch,'minutes','notice'],
      seed:[lab,choose,paintSeeds,'stall','conclusion']
    }
    function focus(node,force=false){
      if(!node||node.disabled||node.closest('[hidden]'))return
      if(host.ownerDocument.activeElement!==node)node.focus({preventScroll:true})
      const {top,bottom}=node.getBoundingClientRect()
      if(force||top<112||bottom>window.innerHeight-100)node.scrollIntoView({block:'center',inline:'nearest'})
    }
    for(const panel of host.querySelectorAll('[data-dsq-panel]')){
      const name=panel.dataset.dsqPanel
      const [init,edit,paint,home,note]=configs[name]
      const log=[]
      let state=init()
      const sync=()=>{paint(state,ui);get(name+'-undo').disabled=!log.length}
      const action=e=>{
        const origin=e.target.closest('[data-dsq]')
        if(!origin||origin.disabled||origin.closest('[hidden]'))return
        const field=origin.tagName==='SELECT',id=origin.dataset.dsq
        if(e.type!==(field?'change':'click'))return
        if(field&&origin.selectedIndex<0){sync();return}
        if(id===name+'-reset'){
          state=init();log.length=0
          sync()
          for(const fold of panel.querySelectorAll('details'))fold.open=false
          focus(get(home),true)
          return
        }
        if(id===name+'-undo'){
          const last=log.pop()
          if(last){state=last.before;sync();focus(get(last.id),true)}
          return
        }
        const next=clone(state)
        edit(next,id,origin.value)
        if(!same(next,state)){log.push({before:state,id});state=next;sync()}
        if(field){
          if(host.ownerDocument.activeElement===origin)focus(origin)
          return
        }
        if(id==='another')focus(get('mode-auto'),true)
        else if(origin.disabled||origin.closest('[hidden]')||id==='judge'||id==='give'){
          const text=get(note)
          text.tabIndex=-1
          focus(text,true)
        }else{
          focus(origin)
          if(name==='desk'||name==='watch'){
            const noteRect=get(note).getBoundingClientRect(),originRect=origin.getBoundingClientRect()
            if(noteRect.top<110||noteRect.bottom>window.innerHeight-16){
              if(Math.max(noteRect.bottom,originRect.bottom)-Math.min(noteRect.top,originRect.top)>window.innerHeight-128){
                get(note).tabIndex=-1;focus(get(note),true)
              }else get(note).scrollIntoView({block:'nearest',inline:'nearest'})
            }
          }
        }
      }
      panel.addEventListener('click',action)
      panel.addEventListener('change',action)
      sync()
    }
  }
  window.studyFeatures['DS-07']={
    title:'改了接单规矩，哪本书还能照旧查？',menu,
    render(){return opening()+second()+third()+fourth()+transfer()},mount
  }
})()
