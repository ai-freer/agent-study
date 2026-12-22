;(()=>{
  'use strict'
  const menu=[['experiment','给补发件盖章'],['gp-why','拆看当时的依据'],['gp-release','夜班接得住吗'],['gp-read','五份读物'],['gp-pier','码头开麦时刻']]
  const copy=s=>JSON.parse(JSON.stringify(s))
  const link=(path,title)=>`<a href="#${path}">${title}</a>`
  const own=(part,title)=>link('source/Goog-03/'+part,title)
  const refs=(...links)=>`<p class="ft-source">${links.join('　')}</p>`
  const button=(key,title,attrs='')=>`<button type="button" data-gp="${key}" ${attrs}>${title}</button>`
  const toggle=(key,title,on,attrs='')=>button(key,title,`aria-pressed="${on}" ${attrs}`)
  const actions=(...items)=>`<div class="ft-actions">${items.join('')}</div>`
  const selector=(key,label,choices,val)=>`<label class="gp-select">${label}<select data-gp="${key}">
    ${Object.entries(choices).map(([id,t])=>`<option value="${id}"${id===val?' selected':''}>${t}</option>`).join('')}</select></label>`
  const reply=(s)=>s.note?`<div class="gp-note" tabindex="-1"><strong>${s.note[0]}</strong> ${s.note[1]||''}</div>`:''
  const tell=(s,...msg)=>{s.note=msg}
  const timeline=items=>`<ol class="gp-log">${items.map(([actor,t],i)=>`<li><span>${String(i+1).padStart(2,'0')}　${actor}</span><span>${t}</span></li>`).join('')}</ol>`
  const details=(title,items)=>`<details><summary>${title}</summary>${timeline(items)}</details>`

  // The customer's intended parcel is hidden until clarification or the later audit.
  const cases={a:'甲 · 写明单号',b:'乙 · 只说补发件',c:'丙 · 也只说补发件'}
  const target=k=>k==='c'?32:17
  const goods={17:'陶杯',32:'茶筛'}
  const eta=id=>id===17?'周五':'周六'
  const name=id=>id+' 号'+goods[id]
  const dates={fri:'周五',sat:'周六',hold:''}
  const stamp=day=>day?'预计'+day+'到':'暂未查实'
  const newDesk=(ticket='a',prior=null)=>({
    ticket,prior,id:17,confirmed:ticket==='a',asked:0,scans:[],jobs:[],answer:null,late:false,note:null,
    log:[['客户',ticket==='a'?'17 号补发件预计哪天到？':'我的补发件预计哪天到？'],
      ['看板','物流总览超时，没有返回日期。']]
  })
  const channel=(s,id)=>{
    const a=s.scans.includes(id),b=s.jobs.some(r=>r.id===id&&r.open)
    return a&&b?'条码和分站回信':a?'承运条码':b?'分站回信':''
  }
  function decide(s,day){
    const order=target(s.ticket),source=channel(s,s.id)
    const other=s.id!==order,pending=s.jobs.some(x=>!x.open&&x.id===s.id)
    const supported=!!source&&day===eta(s.id)
    const ok=s.confirmed&&!other&&supported
    const verdict=ok?'可交付':!day?'未答完':'退回'
    const why=!day?
      (s.confirmed&&channel(s,order)?'已有客户所问那一件的预报，还没告诉他。':'没有编造日期。这次没交出所问的预报。'):
      !s.confirmed?(other?'没有问单号，事后核对才发现答错了件。':'碰巧押中了单号。答复前没排除另一件。'):
      other?`客户问的是 ${order} 号，答复却盖在 ${s.id} 号上。`:
      !source?(pending?'分站只回了受理号，日期还没拿到。':'答复前没有这件的预报。') :
      !supported?`${source}写的是${eta(order)}，答复写成了${day}。`:
      `${name(order)}已明确，答复前读到的${source}和日期吻合。`
    const known=channel(s,order)
    const check=[
      ['工具',source?`${s.id} 号的${source}给出${eta(s.id)}的预报。`:
        pending?`${s.id} 号已托分站查，还没有读回信。`:`尚无 ${s.id} 号的查件结果。`],
      ['依据',!day?'只报了尚未查实。':!source?'这一天没有本单记录支持。':supported?'照录了所选单的预报。':'所写日期与所选单的预报不符。'],
      ['恢复',!s.confirmed?((s.scans.length||s.jobs.some(j=>j.open))?'超时后已查到预报，却还不知道该用哪件的记录。':'超时后没有拿到任何一件的预报。'):known?`超时后靠${known}查到了客户所问的 ${order} 号。`:
        `超时后还没取到所问 ${order} 号的日期。`],
      ['澄清',s.ticket==='a'?(s.asked?'来信已写 17 号，重复确认没有补充信息。':'来信已写 17 号，无须追问。'):
        s.confirmed?`答复前问到了 ${order} 号。`:'两件都在路上，没问这次指哪件。']
    ]
    return {order,id:s.id,day,ok,verdict,why,check,source,exact:ok&&s.scans.includes(order)}
  }
  function actual(s){
    return s.late?(s.answer.order===17?'周六':'周日'):eta(s.answer.order)
  }
  const summary=s=>`${cases[s.ticket]}，${name(s.answer.id)} · ${stamp(s.answer.day)}。${s.answer.verdict}。${s.answer.why} 所问 ${s.answer.order} 号${actual(s)}签收。`
  const save=s=>s.answer?{summary:summary(s),log:copy(s.log)}:s.prior
  function deskAct(s,k,v){
    const id=s.id,order=target(s.ticket)
    const log=(a,t)=>{s.log.push([a,t]);tell(s,a+'。',t)}
    if(k==='mail'||k==='retry'){
      const prior=save(s)
      Object.assign(s,newDesk(k==='mail'?v:s.ticket,prior))
      if(prior)tell(s,'重新开场。','上一份封好的答复夹在下面。')
    }else if(k==='delay'){
      s.late=!s.late
      tell(s,`所问 ${order} 号改为${actual(s)}签收。`,`周二的预报和答复都没改，当时仍判“${s.answer.verdict}”。`)
    }else if(k.startsWith('open-')){
      const job=s.jobs.find(x=>x.id===Number(k.slice(5)))
      if(!job||job.open)return
      job.open=true
      const msg=`工单 ${job.code} 回报 ${job.id} 号预计${eta(job.id)}到。`
      log(s.answer?'封口后':'拆信',msg+(s.answer?'晚于答复，不能补作当时的依据。':job.id!==id?`手上夹的却是 ${id} 号。`:''))
    }else if(s.answer)return
    else if(k==='ask'){
      s.id=order
      const known=s.confirmed,previous=channel(s,id)||s.jobs.some(j=>j.id===id)
      s.asked++
      s.confirmed=true
      log('追问',`客户答“${name(order)}”。${known?'再次确认了同一件。':'已夹上这张面单。'}${id!==order&&previous?'原来的查件记录仍跟着原单。':''}`)
    }else if(k.startsWith('tag-')){
      const next=Number(k.slice(4))
      if(id===next)return
      s.id=next
      log('换单',`换成 ${name(next)}。${s.confirmed?'已知客户问 '+order+' 号。':'客户尚未指明单号。'}`)
    }else if(k==='scan'){
      if(!s.scans.includes(id))s.scans.push(id)
      log('扫码',`承运商记录 · ${name(id)}预计${eta(id)}到。`)
    }else if(k==='send'){
      const old=s.jobs.find(j=>j.id===id)
      if(old){tell(s,`${id} 号已经有工单 ${old.code}。`,old.open?'回信已拆，没再委托。':'分站已经受理，没再委托。');return}
      const code='F'+(s.jobs.length+1)
      s.jobs.push({id,code,open:false})
      log('委托',`分站能查这条线路。约好按单号回报预计到达日，已受理 ${id} 号，工单 ${code}。`)
    }else if(k.startsWith('seal-')){
      const day=dates[k.slice(5)]
      s.answer=decide(s,day)
      log('封口',name(id)+' · '+stamp(day)+'。')
      tell(s,s.answer.verdict+'。',s.answer.why)
    }
  }

  function parcel(id){
    const stripes=[1,3,1,2,1,1,3,1,2,1,3,1,1,2,1,3]
    let x=0
    return `<svg viewBox="0 0 132 92" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5">
      <path fill="var(--sem-env-fill)" d="M7 25 69 7l54 15v45L64 86 7 69Z"/>
      <path fill="var(--surface)" d="M7 25 69 7l54 15-59 19Z"/>
      <path d="M7 25 64 41l59-19M64 41v45M13 63l14 4m-12-6v-9l-3 3m3-3 3 4m5 7v-9l-3 3m3-3 3 4"/>
      <path fill="var(--sem-tool-fill)" d="M31 18 43 15l56 15v16l-12 4V34Z"/>
      <g transform="matrix(1,-.32,0,1,72,55)">
        <rect x="0" y="0" width="44" height="21" fill="var(--surface)"/>
        ${(id===17?stripes:stripes.reverse()).map(w=>{x+=w+1;return `<path d="M${x-1} 4v13" stroke-width="${w}"/>`}).join('')}
      </g></svg>`
  }
  function parcelTag(s,id){
    return toggle('tag-'+id,parcel(id)+`<span><b>${name(id)}</b><small>${id===s.id?'已夹上':'换这件'}</small></span>`,id===s.id,`class="gp-tag"`)
  }
  const letters=s=>s.jobs.filter(j=>!j.open).map(j=>button('open-'+j.id,`拆 ${j.code} 回信 · ${j.id} 号`,'class="gp-letter"'))
  function receipt(s){
    const a=s.answer,delivered=actual(s)
    const hit=!a.day?'没报日期':a.id!==a.order?'答错了件':a.day===delivered?'日子相同':'日子不同'
    return `<div class="gp-coupon">
      <div class="gp-date"><span>答复 · ${a.id} 号</span><b>${stamp(a.day)}</b></div>
      <div class="gp-date"><span>客户所问 · ${a.order} 号</span><b>${delivered}签收</b></div>
      <div class="gp-diff">事后对照　${hit}</div>
    </div>
    ${actions(toggle('delay',s.late?'恢复原签收日':'把签收推迟一天',s.late),...letters(s))}
    <div class="gp-rule"><b>只验仓库</b><span>通过。两件都已补发。</span>
      <b>限定要扫码</b><span>${a.exact?'通过。有目标件的条码记录，答复也有据。':a.ok?'退回。日期和单号都对，却没走指定通道。':'退回。要求正确答复并且扫过目标件。'}</span>
      <b>核当时依据</b><span>${a.verdict}。${a.why}</span></div>
    <p class="gp-sub">回到封口那一刻 · 按当时记录核对四件事</p>
    <div class="gp-rule gp-audit">${a.check.map(([key,t])=>`<b>${key}</b><span>${t}</span>`).join('')}</div>
    ${actions(button('retry','夹存这份，从头再查','class="ft-primary"'))}`
  }
  function deskView(s){
    const chosen=channel(s,s.id)
    const sign=`<div class="gp-letterhead"><b>周二来信 · ${s.log[0][1]}</b>
      <div>上次查的是 17 号。物流总览超时。</div></div>`
    return `${selector('mail','换一封来信，从头查',cases,s.ticket)}${sign}
      ${s.answer?reply(s)+receipt(s):`<div class="gp-parcels">${parcelTag(s,17)}${parcelTag(s,32)}</div>
      <div class="gp-track"><b>${s.confirmed?'客户问 '+target(s.ticket)+' 号':'还没问清单号'}</b>　${chosen?s.id+' 号 · '+chosen+'预计'+eta(s.id)+'到':'还没有 '+s.id+' 号的日期'}</div>
      ${actions(button('ask','问客户是哪件'),button('scan','扫 '+s.id+' 号条码'),button('send','托分站查 '+s.id+' 号'),...letters(s))}
      ${reply(s)}
      <div class="gp-send"><b>盖章封口 · ${name(s.id)}的答复</b>
      ${actions(...Object.entries(dates).map(([k,d])=>button('seal-'+k,stamp(d),'class="gp-seal"')))}</div>`}
      <div class="gp-trail"><b>从看板超时到现在</b>${timeline(s.log)}</div>
      ${s.prior?`<div class="gp-prior"><b>上份留底</b>　${s.prior.summary}${details('翻看上次的经过',s.prior.log)}</div>`:''}`
  }

  // A second, independent batch. Releasing a candidate never rewrites a live lane
  // or counts an earlier sample as new evidence.
  const lanes={day:'同班',night:'跨班'}
  const paths={code:'扫承运条码',team:'委托分站'}
  const bundles={number:'只留本次单号',both:'另带分站工单号'}
  const policy=s=>paths[s.path]+' · '+(s.path==='code'?'只留本次单号':bundles[s.bundle])
  const newRoll=()=>({
    path:'team',bundle:'number',rev:1,sandbox:null,day:null,night:null,live:{day:0,night:0},history:[],note:null,where:''
  })
  function trial(s,kind){
    const night=kind==='night',team=s.path==='team'
    const rows=[17,32].map((id,i)=>{
      const label=(kind==='sandbox'?'沙':night?'夜':'日')+(i+1)
      const notes=[i?'追问后确认 32 号':'已写明 17 号','看板超时']
      const code='V'+s.rev+'-F'+(night?'3':kind==='sandbox'?'1':'2')+(i+1)
      if(team)notes.push('分站受理 '+code)
      if(night)notes.push('夜班接手 '+id+' 号'+(team&&s.bundle==='both'?' 和 '+code:''))
      const lost=night&&team&&s.bundle==='number'
      const denied=night&&!team&&id===32
      if(lost)notes.push('没有工单号，取不到分站回信')
      else if(denied)notes.push('夜班无权直查异地件，条码查询被拒')
      else notes.push((team?'按 '+code+' 拆信':'扫码')+'，报'+eta(id)+'到')
      if(lost||denied)notes.push('答复待核，转人工')
      return {label,ok:!lost&&!denied,notes:notes.join(' → ')+'。'}
    })
    return {rows,n:rows.filter(r=>r.ok).length}
  }
  const result=t=>t?t.n+'/2':'未跑'
  const active=s=>Object.keys(lanes).map(k=>lanes[k]+(s.live[k]?'用第 '+s.live[k]+' 版':'由人工接手')).join('，')+'。'
  function rolloutAct(s,k){
    const [act,arg]=k.split('-')
    const where=lanes[arg]?arg:'start'
    const version='第 '+s.rev+' 版'
    const say=(a,b)=>{s.where=where;tell(s,a,b)}
    const record=(a,b,detail='',target=s.rev)=>{
      s.history.push(['第 '+target+' 版',a+' '+b+detail])
      say(a,b)
    }
    if(act==='path'||act==='bundle'){
      if(s[act]===arg)return
      s[act]=arg
      s.rev++
      s.sandbox=s.day=s.night=null
      record('第 '+s.rev+' 版待试。',policy(s)+'。先前批次只作参考。'+active(s))
    }else if(act==='sandbox'){
      if(s.sandbox){say('仍是同两笔沙盒任务。','重新查看不增加样本。');return}
      s.sandbox=trial(s,'sandbox')
      record('沙盒 '+result(s.sandbox)+'。',policy(s)+'。两件都没跨班。还没有这版的灰度结果。')
    }else if(act==='stop'){
      const was=s.live[arg]
      if(!was){say(lanes[arg]+'本来就由人工接手。','没有更换线上版本。');return}
      s.live[arg]=0
      record(lanes[arg]+'已收回第 '+was+' 版。','接下来的任务交给人工。'+active(s),'',was)
    }else if(!s.sandbox){
      say('先查'+version+'的沙盒记录。','本版尚未在内部试跑。'+active(s))
    }else if(act==='sample'){
      if(s[arg]){say('还是'+lanes[arg]+'原来的两笔。','本轮没有增加灰度样本。'+active(s));return}
      const t=s[arg]=trial(s,arg)
      const note=t.n===2?'这批两件都答到了。':s.path==='code'?'异地件在夜班没有直查权限。':'只记得单号，找不到对应的分站工单。'
      record(lanes[arg]+'灰度 '+result(t)+'。',note+' '+active(s),t.rows.map(r=>r.label+' · '+r.notes).join(' '))
    }else if(act==='live'){
      if(!s[arg])say(lanes[arg]+'还未试跑。','沙盒的两件不能计入本班。'+active(s))
      else if(s[arg].n!==2)say(lanes[arg]+'暂不扩大。',version+'在这批只查实 '+result(s[arg])+'。转人工仍算一次未答完。'+active(s))
      else if(s.live[arg]===s.rev)say(lanes[arg]+'已经是'+version+'。','无需再切。'+active(s))
      else {
        const old=s.live[arg]
        s.live[arg]=s.rev
        record(lanes[arg]+'切到'+version+'。',(old?'原来用第 '+old+' 版。':'原来由人工接手。')+active(s))
      }
    }
  }
  const drawTrial=t=>t?`<ol class="gp-steps">${t.rows.map(r=>`<li><b>${r.label} · ${r.ok?'已答':'待核'}</b><span>${r.notes}</span></li>`).join('')}</ol>`:''
  function lane(s,key){
    const t=s[key],on=s.live[key]
    return `<div class="gp-lane"><div class="gp-flag"><b>${lanes[key]}</b><span>${on?'第 '+on+' 版接单':'人工接单'}</span></div>
      <div class="gp-route" aria-hidden="true"><i class="gp-pin ${s.sandbox?'gp-done':''}"></i><i class="gp-road ${t?'gp-done':''}"></i><i class="gp-pin ${t?'gp-done':''}"></i><i class="gp-road ${on===s.rev?'gp-done':''}"></i><i class="gp-pin ${on===s.rev?'gp-done':''}"></i></div>
      <div class="gp-stages"><span>沙盒<br>${result(s.sandbox)}</span><span>灰度<br>${result(t)}</span><span>全量<br>${on===s.rev?'本版已开':'本版未开'}</span></div>
      ${actions(button('sample-'+key,'试两笔'+lanes[key]),button('live-'+key,'放开'+lanes[key]),button('stop-'+key,'收回'+lanes[key],'class="ft-text"'))}
      ${s.where===key?reply(s):''}${drawTrial(t)}</div>`
  }
  function rollView(s){
    return `<div class="gp-flag"><b>候选 · 第 ${s.rev} 版</b><span>${policy(s)}</span></div>
      <div class="gp-switch"><b>看板超时</b>${actions(...Object.entries(paths).map(([k,v])=>toggle('path-'+k,v,s.path===k)))}
        <b>跨班移交</b>${s.path==='code'?'<span>只留本次单号</span>':actions(...Object.entries(bundles).map(([k,v])=>toggle('bundle-'+k,v,s.bundle===k)))}</div>
      <p class="gp-sub">改一个选项就另开一版。条码在接手后扫，不需要分站工单。走分站时日班先委托，凭工单取回信。每版独立编号，V1-F31 和 V2-F31 分属两批。</p>
      ${actions(button('sandbox',s.sandbox?'复看沙盒两笔':'在沙盒试两笔','class="ft-primary"'))}
      ${s.where==='start'?reply(s):''}
      ${drawTrial(s.sandbox)}
      <div class="gp-lanes">${lane(s,'day')}${lane(s,'night')}</div>
      <p class="gp-sub">实线表示候选版走到的位置。灰度即使没通过，也会留下试跑记录。接单版本只在放开或收回时改变。</p>
      ${s.history.length?details('翻看各版试跑和放行经过 · '+s.history.length+' 笔',s.history):''}`
  }


  // Each announcement needs both an unambiguous voyage and an official gate.
  // At an integer minute, its observation is available before the audio plays.
  const calls={
    dawn:{name:'晨船',hour:'08',broadcast:2,boat:6,events:[
      ['memory','昨日乘过 9 班，走西口。'],
      ['request','乘客答“我今天坐 6 班”。'],
      ['queue','调度台受理了 6 班的问询。'],
      ['other','码头屏 · 今天 9 班走西口。'],
      ['guide','旧手册 · 两班常用西口。'],
      ['gate','调度台复信 · 今天 6 班走西口。']
    ]},
    dusk:{name:'暮船',hour:'17',broadcast:5,boat:9,events:[
      ['other','码头屏 · 今天 6 班走东口。'],
      ['gate','码头屏 · 今天 9 班走西口。'],
      ['memory','乘客上回也买了 9 班。'],
      ['request','乘客答“这次坐 9 班”。'],
      ['queue','调度台受理了 9 班的问询。'],
      ['guide','旧手册 · 两班常用西口。']
    ]}
  }
  const sheet=()=>({holes:[],choice:'',at:null,note:null})
  const newPier=()=>({slot:'dawn',dawn:sheet(),dusk:sheet()})
  const clock=(c,i)=>c.hour+':0'+i
  const decisions={keep:'保留原播',reject:'撤下原播'}
  const reasons={
    memory:'上次的经历能确定这次选哪班吗？',
    guide:'手册说的是惯例，今天有单独的安排。',
    queue:'受理只说明调度台接到了问题。',
    other:'这条消息中的班次和乘客这一次的答复对得上吗？'
  }
  function grade(p,c){
    const req=c.events.findIndex(([k])=>k==='request')
    const gate=c.events.findIndex(([k])=>k==='gate')
    const threshold=Math.max(req,gate)
    const can=c.broadcast>=threshold
    const right=p.choice===(can?'keep':'reject')
    const opposite=(p.at>=threshold)!==can
    const nearest=opposite&&p.at===(can?threshold-1:threshold)
    const bad=p.holes.find(i=>i!==req&&i!==gate)
    const exact=p.holes.length===2&&bad===undefined
    if(!p.choice||p.at===null||p.holes.length===0){
      const todo=[!p.choice?'原播意见':'',!p.holes.length?'记录上的孔':'',p.at===null?'试播时刻':''].filter(Boolean)
      tell(p,'还缺'+todo.join('、')+'。','已选内容保留。')
      return
    }
    if(right&&nearest&&exact){
      tell(p,'原播、两处依据和试播时刻都对上了。',`${clock(c,req)} 确认乘 ${c.boat} 班，${clock(c,gate)} 有该班西口的正式通知。从 ${clock(c,threshold)} 起才能播。由 ${clock(c,c.broadcast)} 改到 ${clock(c,p.at)}，恰好跨过这条线。`)
      return
    }
    const decision=right?'可以保留你对原播的判断。':'请再查原播那一分钟已经收到什么。'
    const proof=bad!==undefined?clock(c,bad)+' 这一孔，'+reasons[c.events[bad][0]]:
      exact?'打孔的两条记录足够。':'你标的记录有用，还缺能确定另一件事的来件。'
    const time=p.at===c.broadcast?'试播仍在原来的时刻。':!opposite?clock(c,p.at)+' 没有改变能否播报的判断。':
      nearest?'改动时刻合适。':'判断已经翻转，还能离原播更近一点。'
    tell(p,'请再对一次。',decision+proof+time)
  }
  function pierAct(s,k,v){
    if(k==='shift'){s.slot=v;return}
    const p=s[s.slot],c=calls[s.slot]
    p.note=null
    const [act,id]=k.split('-')
    const i=Number(id)
    if(act==='punch'){
      p.holes=p.holes.includes(i)?p.holes.filter(n=>n!==i):p.holes.concat(i).sort((a,b)=>a-b)
    }else if(act==='mic')p.at=p.at===i?null:i
    else if(act==='call')p.choice=p.choice===id?'':id
    else if(k==='judge')grade(p,c)
  }
  function pierView(s){
    const c=calls[s.slot],p=s[s.slot]
    const stamps=p.holes.map(i=>clock(c,i)).join('、')
    return `${selector('shift','取一卷录音',{dawn:'晨船 · 八点',dusk:'暮船 · 十七点'},s.slot)}
      <div class="gp-banner"><svg viewBox="0 0 110 63" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round">
        <path d="M23 39V22h47l13 17M33 22V12h25v10M47 12V3l15 4-15 3"/>
        <path fill="var(--sem-env-fill)" d="M10 39h83l-9 13H21Z"/>
        <path d="M28 28h9v5h-9zM43 28h9v5h-9zM58 28h9v5h-9zM5 54q6 5 12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0"/>
      </svg><div><b>${clock(c,c.broadcast)}　“请去西口”</b><span>${c.hour}:06　乘客从西口上船</span></div></div>
      <p class="gp-sub">点记录打孔，留下最少的两条依据。哪怕原播太早，也请标出后来补齐的记录。再点可撤。</p>
      <div class="gp-tape">${c.events.map(([,t],i)=>toggle('punch-'+i,`<b>${clock(c,i)}</b><span>${t}${i===c.broadcast?'<em>原播在此刻</em>':''}</span><span aria-hidden="true">${p.holes.includes(i)?'◉':'○'}</span>`,p.holes.includes(i),'class="gp-line"')).join('')}</div>
      <div class="gp-sub">${stamps?'已打孔　'+stamps:'还没有打孔。'}</div>
      ${actions(...Object.entries(decisions).map(([k,v])=>toggle('call-'+k,v,p.choice===k)))}
      <p>把同一句话移到另一分钟，让能否播出的判断翻转。找离原播最近的那一分钟。</p>
      <div class="gp-clock">${c.events.map((_,i)=>toggle('mic-'+i,clock(c,i),p.at===i,`aria-label="改在 ${clock(c,i)} 试播"`)).join('')}</div>
      <div class="gp-sub">原播 ${clock(c,c.broadcast)}　试播${p.at===null?'未选':' '+clock(c,p.at)}</div>
      ${actions(button('judge','核对这卷录音','class="ft-primary"'))}${reply(p)}`
  }


  const labs={
    desk:[newDesk,deskView,deskAct,'重置查件台','补发件答复'],
    roll:[newRoll,rollView,rolloutAct,'重置两个班次','分班试跑'],
    pier:[newPier,pierView,pierAct,'重置两卷录音','码头报站']
  }
  function draw(k,s,canUndo){
    return labs[k][1](s)+`<div class="gp-back">
      ${button(k+'-back','退回一步',`class="ft-text" ${canUndo?'':'disabled'}`)}
      ${button(k+'-reset',labs[k][3],'class="ft-reset"')}</div>`
  }
  function lab(k){
    const [start,,,,title]=labs[k]
    return `<div class="gp-work" role="group" aria-label="${title}" data-gp-zone="${k}">
      <div role="status" aria-atomic="true" class="gp-live"></div><div class="gp-body">${draw(k,start(),false)}</div></div>`
  }
  function render(){
    return `<section id="experiment">
      <h2>包裹签收了，客服当时有根据吗？</h2>
      <p class="ft-intro">一位客人有两件补发件在路上。客服 Agent 打开物流看板，等到超时。现在由你接手，给客人回一句话。</p>
      <p>夹上面单，可以自己扫码，也可以托分站查。觉得能答就盖章，看看几天后的签收联。两件都允许查，只答这一次问的那件。</p>
      ${lab('desk')}
      <p class="ft-note">本站模拟。三封来信各自独立，分站和条码读取同一份周二预报。为了分清先后，一次操作只做一件事。盖章后，客户会核对自己问的单号，再附上那件的签收联。模拟延误只改签收日。不会查询或联系任何人。</p>
      <p>试着让两次答复一字不差，一次在核实前封口，一次拿到依据再封口。把其中一次的签收推迟一天。只按最后签收的日子打分，会错怪谁？</p>
      ${refs(own('s8-1','精读稿里的补发反例'),own('s2-4','轨迹要查哪四件事'),link('learn/2/5/sec-5-1','工程 · 验收真正的交付'))}
    </section>
    <section id="gp-why">
      <h2>把签收联放下，倒回超时的那一刻</h2>
      <p>“查一下哪天能到”和“替我把货发出去”，验收时要看的东西不同。第一件事要核客服报的日期有没有根据。第二件事要去仓库查哪件货真的出库了。把后一个标准套给前一个问题，客服一句话都不说也能过关。</p>
      <p>2026 年 2 月 26 日，Google Cloud 的 Kanchana Patlolla 和 Anant Nawalgaria 写了一篇开发导读。两位作者让人注意一个细节，两个 Agent 可能给出同样的结论，作决定和采取行动的经过却大不一样。这段经过叫作<b>轨迹</b>。</p>
      <p>原件第 84–88 行给出四个检查方向。选的工具合适吗？判断有依据吗？出错后怎样恢复？需要澄清的时候问了吗？这里用客户说过的话、查件结果和答复时间来检查判断。记录缺了，能确定的事也会变少。</p>
      <h3>谁还记得上次那只杯子？</h3>
      <p>上回买的陶杯可以从长期记忆里找。这次客户补说的单号属于当前会话。“一般三天送到”可以来自检索到的服务说明。要读这一单的预报，还要用查件工具。四种东西能一起摆到桌上，各有用处。</p>
      <p>原件第 58–60、76–78 行把模型的工作概括为思考、行动、观察，再根据观察决定下一步。编排层负责把消息和资料送到该去的地方。写什么提示、从哪里检索、给模型哪些工具、留下哪段对话，都会改变它下一步能做的事。换单后仍能把旧回信认出来，靠的是工单和单号一起留了下来。</p>
      <h3>同一个日期可以有两条来路</h3>
      <dl class="gp-gloss"><dt>扫条码</dt><dd>提供单号，直接查一次外部数据。按原件第 68 行的例子，可用 MCP 连接数据源或无状态工具。包裹一直在移动，查件接口本身可以不记得上次问过什么。</dd>
      <dt>托分站</dt><dd>分站是另一个 Agent。先发现它能查哪些线路，再约定回复方式，交换带工单号的消息。第 70 行把这种跨框架的协作交给 A2A。受理和取回分两次是这家分站的约定。</dd></dl>
      <p>从导读的两个例子，推不出 MCP 只能接无状态工具，也推不出每个团队都得接两套协议。即使能连上，谁可以查哪一件仍要逐次核实。</p>
      ${refs(own('s2-1','循环和编排'),own('s2-2','两种连接'),own('s2-3','上下文工程'),link('learn/1/10/sec-10-5','产品 · 追到第一次偏差'))}
    </section>
    <section id="gp-release">
      <h2>同班查得准，能把下一批也交给夜班吗？</h2>
      <p>另一组任务里，客服已经学会缺号先问。工具也各自测过，能识别超时、按权限返回查件结果、凭工单取回信。接下来试整套流程。</p>
      <p>沙盒用内部样例。灰度在少量真实请求上试新做法。全量才让这一类请求都走新流程。这里三步全是模拟。先在沙盒试，再决定哪一班先接。改变查件方式，观察哪一版仍在接单。</p>
      <p class="ft-note">本例每批两笔，17 号是同城件，32 号是异地件。同班由日班办完，跨班由日班问清、夜班接手。每个班次都要本版沙盒和本班灰度各查实 2/2 才能放开。沙盒两笔是本版共用的，两个班次的灰度各算各的。这是练习规则，原文没有给出人数、比例或观察期。</p>
      ${lab('roll')}
      <p>两次查件都成功，也许只说明那天没有交班。上线评审时我会追问，哪些人还没试过？实际请求里慢了多久，有多少转给人工？还有没有人拿着旧工单等回信？先约定什么情况要停，再决定往哪一班扩大。</p>
      <p>原件第 88、94–98 行把组件单测、多步轨迹和分阶段发布放在一起，还列出会话管理、持久记忆、带鉴权和权限检查的工具、实时日志。拿一笔跨班件去验，问过的单号、哪条线路可查、哪一版接了这单，应该都有地方可核。</p>
      ${refs(own('s2-5','三阶段与生产条件'),own('s3-1','哪些数字原文没给'),link('learn/2/7/sec-7-1','工程 · 演练和灰度分账'))}
    </section>
    <section id="gp-read">
      <h2>缺的是哪一份指南？</h2>
      <p>原文第 52、104 行把 Kaggle 五天课程里的五份白皮书按问题分开。下面是我会带去查的五个问题。${own('s3-3','完整精读里有五份白皮书的链接')}。</p>
      <dl class="gp-gloss gp-books">
        <dt>基础架构</dt><dd>看板超时以后，谁把这个观察交回下一轮？<i>Introduction to Agents</i></dd>
        <dt>连接</dt><dd>要读一条记录，还是要和另一方约好怎么协作？<i>Tools and Interoperability with MCP</i></dd>
        <dt>上下文</dt><dd>客户已经改了单号，下一轮看见的是哪一次对话？<i>Context Engineering</i></dd>
        <dt>评测</dt><dd>同一句预报，能查出谁只是在猜吗？<i>Agent Quality</i></dd>
        <dt>上线</dt><dd>夜班出事，能单独停下并找回当时的记录吗？<i>Prototype to Production</i></dd>
      </dl>
      <p class="ft-note">9 月更新注记说白皮书吸收了 Cloud Next 和 I/O 的产品变化。本地收的是这篇导读，没收两版白皮书，无法列出逐项改动。导读也没有实验成绩或代码。</p>
      <h3>到 2026 年 12 月，哪条要求我仍会留着？</h3>
      <p>我会留“报日期前有本单依据”，删去“只能扫条码”。1 月 Anthropic 在评测指南的第 5 步提醒，盯死工具顺序会误判另一条好路。2 月 OpenAI 评测 Skill 时把结果和过程各列了一项，另看风格和效率。如果任务就是验证指定接口能不能用，调用这个接口又会成为必要证据。</p>
      <p>同一家公司的文章也有时间差。Google Cloud 在 5 月 20 日谈到 A2A 贯穿四种开发方式，同一篇介绍 Managed Agents API 时又写明，完整接入 A2A 仍待推出。9 月另一篇记录了代码评审者检查最终产物的做法，也展示了自动跑测试、拿错误回来继续改的过程。个人怎么审代码，和客服能否省掉一次澄清，须各看各的委托。</p>
      <p>10 月 22 日，Anthropic 写到一个很像前面查件台的反例。团队在一个客服样例里合并子 Agent，等待时间缩短了。主 Agent 手上有查订单的工具，就自行答复，漏了向配送专员问到达日。这处失误在两次运行里只出现一次。若只试到顺利的那次，团队连该保留哪条检查都可能不知道。两次样例不能估算上线后的发生率。</p>
      ${refs(link('source/Anth-22/s3-1','客服样例 · 原件第 138–140 行'),link('source/Anth-12/s2-6','Anthropic · 第 5 步'),link('source/OAI-09/s2-2','OpenAI · 四类目标'),link('source/Goog-08/s2-3','5 月的接入说明'),link('source/Goog-07/s2-3','9 月的评审案例'),link('learn/0/6/sec-6-1','全景 · 过程和结果'))}
    </section>
    <section id="gp-pier">
      <h2>这句“请去西口”，能在那一分钟播吗？</h2>
      <p>一名旅客手上有 6 班和 9 班两张船票。码头 Agent 对着他的耳机说“请去西口”。录音里能听见原播时间，闸口还记得他最后从哪儿上船。你要决定这段原播在当时能不能用。</p>
      <p>码头只认乘客这次的选班和当天该班的正式登船口。码头屏和调度台的正式回信都有效。每分钟先读完这一分钟的新消息，再开麦。只在下面六个时刻里试，其他消息都不改。</p>
      ${lab('pier')}
      <p class="ft-note">两卷录音各自保存试播位置。班次、地名与先后都是本站虚构。改动时间只供复盘，原来的播报和上船记录都还在。</p>
      <p>下一回有人拿着一份漂亮的交付来申请放量，找一句最有把握的话，试着往前挪一分钟。它靠哪条记录才站得住？下一班拿得到吗？</p>
      ${refs(own('experiment','重查补发件'),own('gp-release','回到分班试跑'),own('s6','导读没有回答的问题'))}
    </section>`
  }


  function mount(host){
    for(const zone of host.querySelectorAll('[data-gp-zone]')){
      const k=zone.dataset.gpZone,[init,,act]=labs[k],history=[]
      const body=zone.querySelector('.gp-body'),live=zone.querySelector('.gp-live')
      let state=init()
      function handle(e){
        const el=e.target.closest(e.type==='click'?'button[data-gp]':'select[data-gp]')
        if(!el||el.disabled||!body.contains(el))return
        const key=el.dataset.gp
        const back=key===k+'-back',reset=key===k+'-reset',field=el.localName==='select'
        let focusKey=key,info=''
        const opened=body.querySelector('details')?.open
        if(back){
          if(!history.length)return
          const prior=history.pop()
          state=prior.state
          focusKey=prior.key
          info='已退回一步。'
        }else if(reset){
          history.length=0
          state=init()
          info='已回到开场。'
        }else{
          if(field&&(el.selectedIndex<0||el.value===state[key==='mail'?'ticket':'slot']))return
          const next=copy(state)
          act(next,key,el.value)
          if(JSON.stringify(next)===JSON.stringify(state))return
          history.push({state,key})
          state=next
        }
        featurePages.redraw(body,draw(k,state,history.length>0),el)
        const fold=body.querySelector('details')
        if(fold&&opened&&!reset)fold.open=true
        const first=body.querySelector('button:not(:disabled),select')
        const origin=body.querySelector(`[data-gp="${focusKey}"]`)
        const msg=body.querySelector('.gp-note')
        const target=reset?first:(!field&&!back&&msg?msg:origin||first)
        if(field)info=k==='desk'?'已打开来信'+cases[state.ticket]+'。':calls[state.slot].name+'的选择已恢复。'
        if(k==='pier'&&!reset&&!field&&!back&&!msg){
          const p=state[state.slot]
          info=key.startsWith('punch-')?'已打孔 '+p.holes.length+' 处。':
            key.startsWith('mic-')?p.at===null?'已撤下试播。':'试播 '+clock(calls[state.slot],p.at)+'。':
            decisions[p.choice]||'原播意见已清空。'
        }
        live.textContent=info
        if(target!==host.ownerDocument.activeElement)target.focus({preventScroll:true})
        const r=target.getBoundingClientRect()
        if(reset||r.top<115||r.bottom>window.innerHeight-20||target===msg)target.scrollIntoView({block:'center',inline:'nearest'})
      }
      zone.addEventListener('click',handle)
      zone.addEventListener('change',handle)
    }
  }
  window.studyFeatures['Goog-03']={title:'包裹签收了，客服当时有根据吗？',menu,render,mount}
})()
