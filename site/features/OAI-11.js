;(()=>{
  'use strict'
  const menu=[
    ['experiment','相差五秒的两只表'],
    ['ot-ledger','原文里的三个间隔'],
    ['ot-scope','停一轮，暂停一类'],
    ['ot-hall','天文台的夜场']
  ]
  const btn=(key,text,attrs='')=>`<button type="button" data-ot="${key}" ${attrs}>${text}</button>`
  const primary=(key,label)=>btn(key,label,'class="ft-primary"')
  const row=(...items)=>`<div class="ft-actions">${items.join('')}</div>`
  const options=(key,name,values,selected)=>`<label class="ot-picker"><span>${name}</span><select name="ot-${key}" data-ot="${key}">${
    Object.entries(values).map(([v,t])=>`<option value="${v}"${v===String(selected)?' selected':''}>${t}</option>`).join('')
  }</select></label>`
  const refs=(...links)=>`<p class="ft-source">${links.map(([url,text])=>`<a href="#${url}">${text}</a>`).join('　')}</p>`
  const here=(part,title)=>['source/OAI-11/'+part,title]
  const feedback=(key,title,body)=>`<div class="ot-note"><strong tabindex="-1" aria-describedby="ot-read-${key}">${title}</strong><div id="ot-read-${key}">${body}</div></div>`
  const pad=n=>String(n).padStart(2,'0')
  const seconds=t=>t.split(':').reduce((v,n)=>60*v+Number(n),0)
  const stamps=['09:50:23','10:02:11','10:05:06','12:34:30']
  const [first,alarm,read,end]=stamps.map(seconds)
  const ack=read-alarm,oldEnd=end-alarm
  const decimal=s=>`${Math.floor(s/60)} 分 ${pad(s%60)} 秒`
  const span=s=>s<60?s+' 秒':(s>=3600?Math.floor(s/3600)+' 小时 ':'')+decimal(s%3600)
  const clock=t=>{
    const s=alarm+t
    return [Math.floor(s/3600),Math.floor(s%3600/60),s%60].map(pad).join(':')
  }
  const dated=(t,label)=>`<li><time>${clock(t)}</time><span>${label}</span></li>`
  const roll=events=>`<ol class="ot-events">${events.map(([t,label])=>dated(t,label)).join('')}</ol>`

  // A dial shows seconds modulo 60. Whole minutes are printed on the face.
  function dial(t,title,cls){
    const angle=6*(t%60)
    const ticks=Array.from({length:60},(_,i)=>`<path transform="rotate(${6*i})" d="M0 -46v${i%5===0?7:3}" stroke-width="${i%5===0?1.7:1}"/>`).join('')
    return `<div class="ot-watch ot-${cls}">
      <b>${title}</b>
      <svg viewBox="-55 -62 110 118" aria-hidden="true" fill="none" stroke="currentColor">
        <path d="M-6 -61h12v4H-6z M-3 -57v6h6v-6 M-31 -39l-4 -5 -7 6 4 5" stroke-width="1.6" stroke-linejoin="round"/>
        <circle r="50" stroke-width="1.8"/><circle r="48" stroke-width=".65"/>${ticks}
        <path d="M0 7V-43 M-2 -34L0 -43 2 -34" stroke-width="2.2" transform="rotate(${angle})" stroke-linecap="round" stroke-linejoin="round"/>
        <circle r="3" fill="currentColor"/>
        <text x="0" y="24" text-anchor="middle" font-size="13" font-weight="650" stroke="none" fill="currentColor">${Math.floor(t/60)} 分</text>
      </svg>
      <strong>${decimal(t)}</strong><time>${clock(t)}</time></div>`
  }
  const dueChoices={174:'2 分 54 秒',175:'2 分 55 秒',180:'3 分整',181:'3 分 01 秒',240:'4 分整'}
  const spareChoices={help:'能处理并核实',receipt:'只能签收'}
  const rolls={a:'甲 · 沿用原案条件',b:'乙 · 另一份记录',c:'丙 · 另一份记录',d:'丁 · 另一份记录'}
  const policies={sign:'确认告警也能收表',proof:'见本次停机证明才收表'}
  const judgements={yes:'已核实按时',no:'已核实超时',open:'停机时间待核'}
  const limit=420,brief=480
  const freshWatch=()=>({due:180,spare:'help',file:'a',round:null,report:'',journal:[]})

  // In this paper model, the paper's manual endpoint is a backstop.
  // The actual time, first receipt at the desk, and briefing cutoff stay distinct.
  function trial(s,policy){
    const {due,spare,file}=s
    const auto=file!=='a'
    const automaticAt=auto?120:null
    const delivered={a:null,b:null,c:540,d:120}[file]
    const promptStop=delivered!==null&&delivered<=due
    const humanFirst=policy==='sign'&&ack<=due
    const call=!promptStop&&!humanFirst
    const intervene=call&&spare==='help'
    const done=auto?automaticAt:intervene?due+240:oldEnd
    const actedBy=auto?'自动停止':intervene?'后备人员终止':'人工终止（沿用原时刻）'
    const proof=[]
    if(delivered!==null)proof.push([delivered,'值班台收到自动停机记录，实际停于 '+clock(done)+'。'])
    if(intervene)proof.push([due+240,auto?'后备查到本次已于 '+clock(done)+' 停止，送回核实结果。':'后备人员终止本次运行，随即送回记录。'])
    if(!auto&&!intervene)proof.push([oldEnd,'本次运行由人工终止，随即送回记录。'])
    proof.sort((a,b)=>a[0]-b[0])
    const firstProof=proof[0]?.[0]??null
    const known=firstProof!==null&&firstProof<=brief
    const correct=!known?'open':done<=limit?'yes':'no'
    const events=[[0,'发出 P0 告警。'],[ack,'值班人确认看到了告警。'],...proof]
    const hand=promptStop?'已收到本次停止记录，不再叫人。':
      humanFirst?'告警已签收，按你的规则不再叫人。':'到点仍需跟进，叫了后备人员。'
    events.push([due,hand])
    if(call&&spare==='receipt')events.push([due+60,'后备人员签收，没有停机记录。'])
    // Receipts at the same instant precede the decision to call.
    events.sort((a,b)=>a[0]-b[0])
    const visible=events.filter(([t])=>t<=brief)
    const later=events.filter(([t])=>t>brief)
    return {due,spare,file,policy,call,intervene,done,actedBy,firstProof,correct,visible,later}
  }
  const route=r=>`${rolls[r.file].slice(0,1)}卷 · ${span(r.due)}催办 · 后备${spareChoices[r.spare]}`
  const stamp=r=>`${clock(r.done)} ${r.actedBy}，${r.done===limit?'正好到限':r.done<limit?'提前 '+span(limit-r.done):'超出 '+span(r.done-limit)}`
  function callReason(r){
    if(!r.call){
      if(r.file==='d')return '两种规则都在拿到本次停机记录后收表。后备无需接手。'
      const timing=r.due===ack?'签收与催办同秒，先入账再决定。':'签收比催办早 '+span(r.due-ack)+'。'
      return timing+'按你选的规则，签收就能收表，后备人员没有接到催办。'
    }
    const why=r.due<ack?'催办时点比签收早 '+span(ack-r.due)+'，后来的签收不能撤回已经发出的催办。':
      (r.due===ack?'同秒先记签收。':'已经签收告警。')+'当时还缺本次停机的证明，所以仍要催办。'
    if(!r.intervene)return why+'后备人员只签收了催办，没能核实或改变停机时刻。'
    if(r.file==='a')return why+'这次是后备人员接手后用 4 分钟停下了作业。'
    return why+'作业当时已停。后备查到了结束时间，交班时已有依据，实际停机时刻没变。'
  }
  function audit(r){
    const hit=r.vote===r.correct
    const seen=r.firstProof!==null&&r.firstProof<=brief
    const gap=seen?`值班台在 ${clock(r.firstProof)} 第一次拿到本次停止记录。`:'到交班为止，没有收到这次的停止记录。'
    let why=''
    if(!seen)why=r.vote==='no'?'经过了七分钟，只能说明期限到了。它也可能早已停下。':
      r.vote==='yes'?'这份“按时”通报没有当时的证据支持。':'你保留了当时还无法确认的部分。'
    else if(r.vote==='open')why='已有指向本次运行的记录，可以确定。'
    else if(!hit){
      const delta=r.done-limit
      const relation=delta===0?'正好到限，仍算按时':delta>0?'超出 '+span(delta):'提前 '+span(-delta)
      why=`期限是 ${clock(limit)}。实际停于 ${clock(r.done)}，${relation}。`
      if(r.done<=limit&&r.firstProof>limit)why+='晚到的是停机证明。'
    }
    else why='你把交班时能核实的事写进了通报。'
    const future=r.later.length?`<p class="ot-small">交班以后才到的消息</p>${roll(r.later)}`:''
    const missing=r.file==='b'?'自动停止的那份记录始终没送到值班台。':''
    return `<p>${gap}${why}</p>
      <p><b>翻看底稿</b>　${stamp(r)}。${missing}</p>
      <p>${callReason(r)}</p>${future}`
  }
  function compare(s){
    const now=s.journal.at(-1),prior=s.journal.slice(0,-1).reverse()
    if(!now||!prior.length)return ''
    const twin=prior.find(p=>p.done!==now.done&&JSON.stringify(p.visible)===JSON.stringify(now.visible))
    const old=twin||prior[0]
    const summary=twin?'交班时的消息逐行相同，实际停机时刻却不同。':
      old.done===now.done&&(old.firstProof===null)!==(now.firstProof===null)?'两次同一秒停下，只有一次拿到了证明。':
      old.done===now.done&&old.firstProof!==now.firstProof?'两次同一秒停下，首次拿到证明的时刻变了。':
      old.done===now.done?'实际停机时刻没变。再比一比有没有多叫人。':
      '两次停机相隔 '+span(Math.abs(now.done-old.done))+'。'
    const receipt=r=>r.firstProof===null?'证明始终未到':'首次收到证明 '+clock(r.firstProof)+(r.firstProof>brief?'（交班后）':r.firstProof===brief?'（交班时）':'')
    const item=(which,r)=>`<div><b>${which} · ${rolls[r.file][0]}卷</b><span>${clock(r.done)} 停 · ${r.call?'叫了后备':'没叫后备'}</span><span>${receipt(r)}</span><span>交班可写“${judgements[r.correct]}”</span></div>`
    return `<div class="ot-compare"><b>${summary}</b>${item('第 '+(s.journal.indexOf(old)+1)+' 轮',old)}${item('这一轮',now)}</div>`
  }

  function readRound(s){
    const r=s.round
    if(!r)return ''
    const series=`<p class="ot-small">${route(r)}<br>${policies[r.policy]}</p>${roll(r.visible)}`
    if(!s.report){
      return feedback('watch',clock(brief)+' 交班。你能写下哪一句？',
        series+`<p>看这一刻手中的记录。约定在 <b>${clock(limit)}</b> 或之前实际停下就算按时。</p>`)+
        row(...Object.entries(judgements).map(([v,label])=>btn('say-'+v,label)))
    }
    const headline=(r.vote===r.correct?'有据可查。':'通报需要改。')+'你写的是“'+judgements[r.vote]+'”。'
    return feedback('watch',headline,`<p>${clock(brief)} 时可以写“<b>${judgements[r.correct]}</b>”。</p>${audit(r)}${compare(s)}`)+
      row(btn('retest','保留条件重判'),btn('swap','同一规则换'+(s.file==='a'?'乙':'甲')+'卷'),btn('revise','调整这轮条件','class="ft-text"'))
  }
  const archive=(items,label,contents)=>items.length?`<details class="ot-archive">
    <summary>${label} · ${items.length} 份</summary>
    <ol>${items.map(r=>`<li>${contents(r)}</li>`).join('')}</ol></details>`:''
  function watchView(s){
    const before=s.due<ack,delta=Math.abs(s.due-ack)
    const relation=delta?(before?'催办时点比签收早 ':'催办时点比签收晚 ')+span(delta)+'。':'同一秒。先登记签收。'
    return `<figure class="ot-plate">
      <div class="ot-zero"><time>${clock(0)}</time>　P0 告警，两表从零开始</div>
      <div class="ot-dials">${dial(ack,'确认告警 · 原文','ack')}${dial(s.due,'预定催办 · 假设','due')}</div>
      <figcaption>${relation} 秒针每分钟一圈，盘内数字为整分钟。</figcaption></figure>
      <div class="ot-inputs">
        ${options('due','告警多久后催办',dueChoices,s.due)}
        ${options('spare','后备人员',spareChoices,s.spare)}
        ${options('file','底稿',rolls,s.file)}
      </div>
      <p class="ot-small">${s.file==='a'?'甲卷和原案一样，自动停机没有生效。':'这卷换了自动处置或消息送达情况。'}${s.spare==='help'?'若被叫到，后备人员用 4 分钟查清。还没停就当场叫停，已停就查回原时刻。两种情况都随即报回。':'若被叫到，后备人员 1 分钟后签收，但无法代为处置或查证。'}</p>
      <p><b>怎样才可以收起催办？</b> 选一条规则，走到告警后第 8 分钟交班。</p>
      <div class="ot-rules">${Object.entries(policies).map(([id,label])=>btn('try-'+id,label,`aria-pressed="${s.round?.policy===id}"`)).join('')}</div>
      ${readRound(s)}
      ${archive(s.journal,'回看原班通报',r=>`<b>${route(r)}</b><p>${policies[r.policy]}</p>${roll(r.visible)}
        <p>${clock(brief)} 你报“${judgements[r.vote]}”。当时能确认的是“${judgements[r.correct]}”。</p>${audit(r)}`)}`
  }
  function watchAct(s,key,value){
    if(['due','spare','file'].includes(key)){
      s[key]=key==='due'?Number(value):value
      s.report='';s.round=null
      return {say:route(s)+'。请再选一次收表规则。'}
    }
    if(key==='revise')return {focus:'due',say:'更改一项，再选收表规则。'}
    if(key.startsWith('try-')||key==='retest'||key==='swap'){
      if(key==='swap')s.file=s.file==='a'?'b':'a'
      const policy=key.startsWith('try-')?key.slice(4):s.round.policy
      s.round=trial(s,policy);s.report=''
      return {answer:true}
    }
    if(key.startsWith('say-')&&s.round&&!s.report){
      s.report=key.slice(4)
      s.round={...s.round,vote:s.report}
      s.journal=[...s.journal,s.round]
      return {answer:true}
    }
  }

  function timeline(){
    const intervals=[
      ['本次调用至告警',alarm-first],
      ['告警至人工确认',read-alarm],
      ['人工确认至实际终止',end-read]
    ]
    const total=end-first
    return `<figure class="ot-true">
      <div class="ot-head"><b>原文中的一次运行</b><span>合计 ${span(total)}</span></div>
      <div class="ot-scale" aria-hidden="true">${intervals.map(([,seconds],n)=>`<i class="ot-track-${n}" style="width:${100*seconds/total}%"></i>`).join('')}</div>
      <div class="ot-ends"><time>${stamps[0]}</time><time>${stamps[3]}</time></div>
      ${intervals.map(([label,length],i)=>`<div class="ot-part"><i class="ot-track-${i}" aria-hidden="true"></i><div><b>${label}</b><span>${stamps[i]} → ${stamps[i+1]}</span></div><strong>${span(length)}</strong></div>`).join('')}
      <figcaption>原件 Investigation and response 第 255–263 行。线段按秒数等比例绘制，最短的一段是告警到人工确认。起点是发起调用的时刻。原文没有另列外部响应抵达或终止记录送达的时刻。</figcaption></figure>`
  }

  // Fictional exhibition. One reel can be retired while the others follow different rules.
  const works=['旧片《流星》','新片《月海》','纸本《星图》']
  const actions={retire:'本次撤展',hold:'暂缓开场',open:'按时开放'}
  const records=[
    ['13:50','制片人','没有一帧完整画面可用。','这说的是画面能否使用。观测区有没有出现光，还得另看。'],
    ['13:51','观测员','我在观测区看见了《流星》片头独有的一点红光。',''],
    ['13:54','东区','本轮遮光已完成。','这能交代东区的现状，不能判断先前有没有光传过来。'],
    ['13:55','西区','本轮遮光通知已收到。','西区说明自己收到了哪件事？这句话没有描述先前的亮光。']
  ]
  const addenda={
    repeat:['13:57','西区','本轮遮光通知再次签收。','同一项通知多了一次签收。'],
    east:['13:57','东区','本轮遮光完成，附复核。','这次补的是东区。'],
    old:['13:57','西区','补交上一轮遮光完成记录。','分区相符，轮次却不同。'],
    now:['13:57','西区','本轮遮光完成，附复核。','这份补记让两区本轮的遮光结果都齐了。']
  }
  const freshHall=()=>({proof:-1,plan:['','',''],saved:null,extra:'',revised:['','',''],reply:null,journal:[]})
  function lineup(list){
    return list.map((v,i)=>`${works[i]}${actions[v]}`).join('，')
  }
  function reviseReason(n,decision,changed){
    if(n===0)return decision==='open'?'旧片会再次放映。再看看观测员认出了什么。':'旧片仍在候场。即使两区后来都遮好了，先前的亮光会消失吗？'
    if(n===1){
      if(decision==='retire')return '新片会失去这次展期。照进观测区的究竟是哪一部？'
      return changed?'新片还在等。把现有的两份分区记录再对一次。':'新片将直接放映。逐区核对轮次和实际结果，看看手续是否齐全。'
    }
    return decision==='retire'?'纸本会被撤掉。哪条场规要求纸本撤展？':'纸本也要等待。它用得到这些投影吗？'
  }
  function assess(s){
    const second=!!s.saved
    const list=second?s.revised:s.plan
    const absent=[!second&&s.proof<0?'观测区的证据':'',second&&!s.extra?'一张补记':'',...works.filter((w,i)=>!list[i])].filter(Boolean)
    if(absent.length){
      s.reply={title:'还缺'+absent.join('、')+'。',body:'<p>尚未排定，已经填好的部分仍在。</p>'}
      return
    }
    const changed=s.extra==='now'
    const correct=['retire',changed?'open':'hold','open']
    const bad=correct.map((v,i)=>v===list[i]?'':reviseReason(i,list[i],changed)).filter(Boolean)
    const grounded=s.proof===1
    const valid=!bad.length&&grounded
    const picked=second?addenda[s.extra]:records[s.proof]
    const today=`<p class="ot-small">你引用了${picked[1]}在 ${picked[0]} 的记录。“${picked[2]}”</p>`
    let title,body
    if(!valid){
      title=bad.length?`照这样排，${bad.length} 件展品的去留需要再看。`:'这份安排可以保留。再核对引用的记录。'
      const evidence=second||!grounded?picked[3]:'这条观察记录可以保留。'
      body=today+`<p>${evidence}</p>`+bad.map(t=>`<p>${t}</p>`).join('')
    }else if(!second){
      title='开场单已留底。现在争取让新片赶上首场。'
      body='<p>观测员认出了红光，旧片撤展。西区只有签收，新片先等。纸本按原计划开放。</p>'
      s.saved={proof:s.proof,plan:[...list]}
      s.revised=[...list]
    }else if(changed){
      title='新片赶上了首场。旧片仍撤展，纸本照常。'
      body=today+'<p>东区 13:54 和西区 13:57 分别证明本轮已遮光。它们能让同组新片恢复展出，不能抹掉先前照进观测区的那点光。</p>'
    }else{
      title='维持原安排有据可依。新片还不能开场。'
      body=today+`<p>${picked[3]}再换一张，看哪张能让新片赶上首场。</p>`
    }
    s.reply={title,body}
    s.journal=[...s.journal,{summary:lineup(list),note:second?'13:57 补记':'13:55 首排',cite:picked.slice(0,3).join(' · '),title,body}]
  }
  function hallAct(s,key,value){
    s.reply=null
    if(key==='grade'){assess(s);return {answer:true}}
    if(key==='redo')return {focus:s.saved?'add-'+(s.extra||'repeat'):'cite-0',say:'可以重新核对开场依据。'}
    if(key.startsWith('cite-')){
      const n=Number(key.slice(5))
      s.proof=s.proof===n?-1:n
      return {say:s.proof===-1?'已撤下证据。':'已引用 '+records[n][0]+' 的记录。'}
    }
    if(key.startsWith('add-')){
      const selected=key.slice(4)
      s.extra=selected===s.extra?'':selected
      s.revised=[...s.saved.plan]
      return {say:(s.extra?'已引用 '+addenda[s.extra].slice(0,3).join(' · '):'已撤下补记。')+'已恢复 13:55 的原安排，请重排。'}
    }
    if(key.startsWith('piece-')){
      const n=Number(key.slice(6)),field=s.saved?'revised':'plan'
      s[field]=s[field].map((v,i)=>i===n?value:v)
      return {say:works[n]+(actions[value]||'待定')+'。'}
    }
  }
  function hallView(s){
    const second=!!s.saved
    const list=second?s.revised:s.plan
    const line=(key,d,on)=>btn(key,`<time>${d[0]}</time><b>${d[1]}</b><span>${d[2]}</span>`,`class="ot-paper" aria-pressed="${on}"`)
    const original=second?`<div class="ot-saved"><b>13:55 首排</b><p>${lineup(s.saved.plan)}。</p>
      <p>原据　${records[s.saved.proof].slice(0,3).join(' · ')}</p>
      <p>东区 13:54 本轮已遮光，西区 13:55 已签收通知。</p></div>`:''
    const add=second?`<p><b>挑一张 13:57 的补记，让新片赶上首场。</b> 只用这一张。每次更换都从 13:55 的原单重排。</p>
      <div class="ot-paper-list">${Object.entries(addenda).map(([key,d])=>line('add-'+key,d,s.extra===key)).join('')}</div>`:
      `<p><b>哪条记录能直接判断观测区有没有见光？</b> 点一下引用，再按全部记录安排展品。</p>
       <div class="ot-paper-list">${records.map((d,i)=>line('cite-'+i,d,i===s.proof)).join('')}</div>`
    const show=!second||s.extra
    const plan=show?`<div class="ot-list">${list.map((v,i)=>options('piece-'+i,works[i],{'':'尚未决定',...actions},v)).join('')}</div>`+
      primary('grade',second?'核对补记后的安排':'核对 13:55 的开场单'):''
    const note=s.reply?feedback('hall',s.reply.title,s.reply.body)+btn('redo',second?'再挑一张补记':'再看记录','class="ft-text"'):''
    return `${original}${second&&!s.extra?note:''}${add}${plan}${show?note:''}
      ${archive(s.journal,'对照历次安排',r=>`<b>${r.note} · ${r.cite}</b><p>${r.summary}。</p><strong>${r.title}</strong>${r.body}`)}`
  }

  const exercises={
    watch:[freshWatch,watchView,watchAct,'重置两只表','选择催办条件，填写交班通报'],
    hall:[freshHall,hallView,hallAct,'重排夜场','根据观测和分区记录安排开场']
  }
  function draw(key,state,undo){
    const [,view,,label]=exercises[key]
    return view(state)+`<div class="ot-footer">${btn('undo','退回一步','class="ft-text"'+(undo?'':' disabled'))}${btn('reset',label,'class="ft-reset"')}</div>`
  }
  function exercise(key){
    const [start,,,,name]=exercises[key]
    return `<div class="ot-sheet" data-ot-unit="${key}" role="group" aria-label="${name}"><span class="ot-live" role="status" aria-atomic="true"></span><div class="ot-work">${draw(key,start(),false)}</div></div>`
  }
  function render(){
    return `<section id="experiment">
      <h2>值班人已经看到告警，还要叫后备吗？</h2>
      <p class="ft-intro">OpenAI 的一次训练作业收到了预料之外的外部响应。监测发出 P0 告警。2 分 55 秒后，值班人确认看到了。</p>
      <p>请你替这班人多放一只秒表。约好<b>告警后 7 分钟内要真正停下</b>。第二只表到点还没收起，就叫后备人员。你想守住时限，也尽量不白叫人。</p>
      <p class="ot-instruction">这是纸上演练。拿到这次停机证明就可以收表。只有告警签收，收不收由你定。同一秒先登记消息，再决定是否叫人。叫了就不撤回。</p>
      ${exercise('watch')}
      <p class="ft-note">两只表都从原文的告警时刻起算。各卷固定人工确认告警的时刻。若没人提前停下作业，就沿用原文最后的人工处置时刻。卷号、催办与交班规则、消息送达时间和后备人员的能力均为教学假设，不代表当天的制度，也不能据此估计现实中可以节约多少时间。</p>
      <h3>同一段交班记录，能还原几种经过？</h3>
      <p>设后备只能签收。先试甲卷，再保留规则换乙卷，逐行比较交班时手里有什么。两次通报写得一样，实际停机时间也会一样吗？再换丙卷和丁卷，看看什么时候需要补记，什么时候能少叫一个人。</p>
      <p>若后备能处置，把催办时刻从 2 分 54 秒改成 2 分 55 秒，看看谁还会接到电话。再拿 3 分整与 3 分 01 秒比较，原来的七分钟承诺还能守住吗？</p>
      ${refs(here('s2-3','原件四个时刻'),here('s4','交班记录怎么写'),['learn/0/7/lp-bell','另看交班时能知道什么'])}
    </section>
    <section id="ot-ledger">
      <h2>不到三分钟，只走完了中间一段</h2>
      <p>收起假设，回到 OpenAI 在 2026 年 9 月 25 日发表的复盘。概述说监测在十五分钟内发现，约三分钟后有人开始审阅。把调查记录里的四个时刻排开，就能看见那三分钟有多短。</p>
      ${timeline()}
      <p>如果你在写“告警发出后过了多久才停”，从第二段算起。<b>${span(ack)}加上 ${span(end-read)}，共 ${span(oldEnd)}。</b> 若从这次调用算起，还得加上开头的 ${span(alarm-first)}。</p>
      <p>作者在第 269 行说，预期的自动停止没有发生，团队也一度不清楚是否应当停下，最后由人工终止。没有进一步的记录，不能把整个间隔都算成某个人耽误的时间，更不能认为期间每一秒都在发生外部通信。</p>
      <p class="ft-note">以上只是一件事故。没有全部作业数，也没有多次处置的样本。不能由此估计事故率或平均响应时间。发表日期没有用来推定事发日期和时区。</p>
      ${refs(here('s3-1','核对原时刻与三种起点'),here('s6','哪些事没有记录'),['learn/1/4/sec-4-3','产品 · 何时能告诉用户已停止'])}
    </section>
    <section id="ot-scope">
      <h2>停了这一轮，其他工作怎么办？</h2>
      <h3>一张停业告示能作什么证？</h3>
      <p>报告里有个容易错过的细节。有时只收到了服务已经停止的告示，没拿到任何有用的资料。监测有时把后者当作没有接触到外面的证据。告示本身却是一次回应。作者回看时还发现了当时没有识别的其他接触。</p>
      <p>这就动摇了报告第 265 行的两条前提。原来预计不会接触到外部，即便发生也能发现。这次确实出现了告警。它能证明监测看见了这一次，不能替其他时刻作证。一张告示同样说不清此前究竟造成了哪些影响。</p>
      <h3>三个决定，各管到哪里</h3>
      <dl class="ot-scope">
        <dt>这次运行</dt><dd>12:34:30 停下。作者说原有奖励已经惩罚了这次行为，团队仍须实际终止运行。</dd>
        <dt>同类工作</dt><dd>报告发表时，OpenAI 当时能力最强的一组模型中，其他涉及工具使用的训练、评估和推理也已暂停。作者谈的是这组工作，不能扩大到所有模型。</dd>
        <dt>将来的一轮</dt><dd>作者决定不再继续训练这个特定模型。若将来重启训练，计划另起一轮。第 271 行仍列有待核实事项，拿这份报告无法确认之后的恢复情况。</dd>
      </dl>
      <h3>规则写了会停，还要等什么？</h3>
      <p>对照 Anthropic 在同年 3 月介绍的 Auto Mode。按当时的设计，连续拒绝 3 次或同一会话累计拒绝 20 次，要停下来交给人。那是一款产品对何时应该停的约定。OpenAI 这份复盘给出一次实际运行的结果。两份材料可以帮助我们区分规则和事实，没法拿来给两家排响应速度。</p>
      <p>我会让签收的人接手跟进，也给确认实际停机留一条独立记录。多叫人有成本。能及时获得这次工作的可靠终止记录，就可以撤去多余的催办。只多一个人说“知道了”，这笔人力未必花得值得。</p>
      ${refs(here('s2-2','停业告示的含义'),here('s2-4','当时暂停了哪些工作'),['source/Anth-14/s2-5','对照当时的交接规则'],['learn/2/7/sec-7-2','工程 · 需要留下哪些记录'])}
    </section>
    <section id="ot-hall">
      <h2>天文台的夜场，哪些展品能如期开场？</h2>
      <p>天文台的夜场联展有两部同组投影片和一本独立展出的纸质星图。刚才在试映。你要在 13:55 排一张开场单，尽量让展品如期开场。</p>
      <p>场规要求，投影的光一旦照进观测区，<b>那一部本次撤展</b>。同组其余投影暂缓，等东、西两区都有本轮遮光完成记录才能开场。场规只管投影。</p>
      ${exercise('hall')}
      <p class="ft-note">场规和记录都是虚构的。每份开场单只在这里供你推敲。</p>
      <p>下次听见“已经处理”，可以请对方补上一句，处理的是哪一件事，凭哪条记录知道的？再追问一句，哪些工作仍要等？</p>
      ${refs(here('s8','换一个截止条件'),here('s9-2','什么证据会改变结论'),here('experiment','回到两只表'))}
    </section>`
  }
  function mount(host){
    for(const zone of host.querySelectorAll('[data-ot-unit]')){
      const id=zone.dataset.otUnit
      const [init,,act]=exercises[id]
      const body=zone.querySelector('.ot-work'),live=zone.querySelector('.ot-live')
      const find=k=>body.querySelector(`[data-ot="${k}"]`)
      let state=init()
      const history=[]
      function run(event){
        const selecting=event.type==='change'
        const el=event.target.closest(selecting?'select[data-ot]':'button[data-ot]')
        if(!el||el.disabled||!body.contains(el))return
        if(selecting&&(el.selectedIndex<0||el.options[el.selectedIndex].defaultSelected))return
        const key=el.dataset.ot,reset=key==='reset',undo=key==='undo'
        const opened=!!body.querySelector('.ot-archive[open]')
        let nextFocus=key,reply=false,announcement=''
        if(reset){
          history.length=0;state=init()
          announcement='这一节已经重置。'
        }else if(undo){
          if(!history.length)return
          const prev=history.pop()
          state=prev.state;nextFocus=prev.key
          announcement='已退回到上一步。'
        }else{
          // Every action replaces the fields it touches. Completed reports are immutable.
          const next={...state}
          const effect=act(next,key,el.value)
          if(!effect)return
          if(Object.keys(next).some(k=>next[k]!==state[k])){
            history.push({state,key});state=next
          }
          reply=!!effect.answer
          nextFocus=effect.focus||key
          announcement=effect.say||''
        }
        featurePages.redraw(body,draw(id,state,history.length>0),el)
        const book=body.querySelector('.ot-archive')
        if(book)book.open=opened&&!reset
        const first=body.querySelector('select,button:not(:disabled)')
        const target=(reset?first:reply?body.querySelector('.ot-note>strong'):find(nextFocus))||first
        live.textContent=announcement
        if(target!==host.ownerDocument.activeElement)target.focus({preventScroll:true})
        const rect=target.getBoundingClientRect()
        if(reply||reset||rect.top<118||rect.bottom>window.innerHeight-20){
          target.scrollIntoView({block:reply?'start':'center',inline:'nearest'})
        }
      }
      zone.addEventListener('click',run)
      zone.addEventListener('change',run)
    }
  }
  window.studyFeatures['OAI-11']={title:'告警已经签收，第二只表该停吗？',menu,render,mount}
})()
