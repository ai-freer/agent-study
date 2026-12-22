;(()=>{
  'use strict'
  const menu=[['experiment','谁先接到改口'],['dr-round','入口忙到几秒'],['dr-paper','四组与一条长尾'],['dr-watch','进程还在，稿呢'],['dr-bid','两局棋，同一个标题']]
  const keys=(...buttons)=>'<div class="ft-actions">'+buttons.join('')+'</div>'
  const button=(k,t,attrs='')=>`<button type="button" data-dr="${k}" ${attrs}>${t}</button>`
  const main=(k,t)=>button(k,t,'class="ft-primary"')
  const toggle=(k,t,picked)=>button(k,t,`aria-pressed="${picked}"`)
  const pick=(k,title,choices,selected)=>`<label class="dr-pick"><span>${title}</span><select name="dr-${k}" data-dr="${k}">${Object.entries(choices).map(([v,t])=>`<option value="${v}"${v===selected?' selected':''}>${t}</option>`).join('')}</select></label>`
  const pair=(...a)=>'<div class="dr-pair">'+a.join('')+'</div>'
  const refs=(...a)=>'<p class="ft-source dr-refs">'+a.map(([h,t])=>`<a href="#${h}">${t}</a>`).join(' ')+'</p>'
  const origin=(id,title)=>['source/DS-02/'+id,title]
  const imgButton=(idx,title)=>`<button class="ft-text" type="button" data-exhibit="${idx}" aria-haspopup="dialog">${title} ⤢</button>`
  const plate=(idx,file,w,h,alt,title)=>`<figure class="dr-figure"><img src="local-media/DS-02/${file}" alt="${alt}" width="${w}" height="${h}" loading="lazy"><figcaption>${imgButton(idx,title)}</figcaption></figure>`
  const digits=n=>String(n).padStart(2,'0')
  const ids=list=>list.map(digits).join('、')||'无'
  const set=(s,h,t)=>{s.why=[h,t]}
  const feedback=(s,id)=>!s.why?'':`<div class="dr-result"><strong tabindex="-1" aria-describedby="dr-why-${id}">${s.why[0]}</strong><div id="dr-why-${id}">${s.why[1]}</div></div>`
  // A dispatch experiment, deliberately independent of the paper's timings.
  // Freeze thread membership for these six seconds. A hand-back after a
  // direct delivery creates an inbox item without copying the whole thread.
  const events=[
    [0,'新讨论 91','哪几种图标还没齐？','cold'],
    [1,'设计群 17','收藏图标改成圆角书签。','design'],
    [2,'评审 08','第 5 版替换第 4 版。附长说明。','both'],
    [2.5,'闲聊区','今晚一起去看展。','noise'],
    [3,'设计群 17','另做一段片头音效。','other'],
    [4,'新讨论 92','还需要深色背景的预览。','cold'],
    [6,'评审 08','补上小尺寸留白。','both']
  ]
  const members={all:'两位都订阅',solo:'只有绘制员',none:'两位都没订阅'}
  const flow={on:'已有归属就直送',off:'全部请入口转发'}
  const guesses={draw:'绘制员',both:'两位都收',desk:'先到入口',skip:'不进工作流'}
  const initial=()=>({mode:'on',member:'all',card:'3',vote:'',expanded:false,log:[]})
  const dispatch=(s,row)=>{
    const [time,place,body,kind]=row
    const list=kind==='both'?(s.member==='all'?['绘制','打包']:s.member==='solo'?['绘制']:[]):
      ['design','other'].includes(kind)?['绘制']:[]
    const direct=list.length>0&&s.mode==='on',outside=kind==='other'
    const first=kind==='noise'?'skip':!direct?'desk':list.length===2?'both':'draw'
    const at=first==='skip'?null:direct?outside?time+.5:null:time
    const to=kind==='both'?(list.length?list:['绘制','打包']):kind==='design'?['绘制']:[]
    const handoff=first==='skip'?'按来源略过':outside?direct?'绘制员看完后交回入口':'入口单列音效任务':
      to.length?to.join('和')+'接到跟进':'入口另行判断'
    return {time,place,body,kind,direct,first,at,to,handoff,needs:kind==='both'&&to.length<2}
  }
  const verdict=(s,d)=>{
    const ok=d.first===s.vote
    const why=d.kind==='noise'?'闲聊区不在本轮来源中。还没轮到订阅或模型判断。':
      d.kind==='cold'?'没有登记去向，不能按相似的“图标”二字接进另一件事。':
      d.kind==='other'?d.direct?'消息先到绘制员。音效另起一件事，本例半秒后交回入口。':'这次由入口先读，音效单独记。没有把新任务塞进图标窗口。':
      (d.direct?'程序按订阅直送。':s.mode==='off'?'本轮关闭直通，入口先读，再按名单转发。':'这条评审没人订阅，入口按本例的项目名单交给两位。')+
      (d.needs?'只有绘制员在名单上。打包人没有接到这次变更。':d.to.length===2?'绘制和打包都会收到。得到同一条消息不等于已经解决冲突。':'设计群归绘制员。')
    set(s,(ok?'猜中了。':'你押了“'+guesses[s.vote]+'”。')+guesses[d.first]+'。',why)
  }
  function delivery(s,k,v){
    if(k==='expand'){s.expanded=true;return}
    if(k==='collapse'){s.expanded=false;return}
    if(k.startsWith('vote-')){
      s.vote=k.slice(5)
      const d=dispatch(s,events[+s.card-1])
      verdict(s,d)
      s.log.push([s.card,flow[s.mode],members[s.member],guesses[d.first],d.handoff,guesses[s.vote]])
      return
    }
    s[k]=v;s.why=null;s.vote='';s.expanded=false
  }
  function receive(s){
    const d=dispatch(s,events[+s.card-1]),has=!!s.vote
    const choices=Object.fromEntries(events.map(([t,p],i)=>[i+1,digits(i+1)+' · '+p+' · '+t+' 秒']))
    const routes=[
      ['设计群 17','绘制员'],
      ['评审 08',s.member==='all'?'绘制员、打包人':s.member==='solo'?'绘制员':'尚无订阅'],
      ['新讨论 91、92','尚无订阅']
    ]
    const trail=d.first==='skip'?['来源筛选','停止']:['通过筛选',d.direct?'按订阅直达':'入口判断',d.handoff]
    return `<div class="dr-post">
        <span>第 ${digits(+s.card)} 条 · ${d.place} · 第 ${d.time} 秒</span>
        <strong>${d.body}</strong>
      </div>
      <div class="dr-address"><span>本轮话题</span><span>已登记接收人</span>
        ${routes.map(([k,v],i)=>`<b data-on="${i===1}">${k}</b><span>${v}</span>`).join('')}</div>
      <p class="ft-note">七条消息共用这一版订阅。新讨论都要入口决定，闲聊区直接略过。此处只问首站，入口能看见记录与亲自转发分开计。</p>
      ${pair(pick('member','谁订了评审 08',members,s.member),pick('mode','给订阅者的消息',flow,s.mode))}
      ${pick('card','重放哪一条',choices,s.card)}
      <p><b>这条消息先交到哪里？</b></p>
      ${keys(...Object.entries(guesses).map(([k,t])=>toggle('vote-'+k,t,k===s.vote)))}
      ${has?`${feedback(s,'mail')}
        <ol class="dr-way">${trail.map(t=>`<li>${t}</li>`).join('')}</ol>
        ${s.card==='3'?`<div class="dr-attachment">
          <b>评审 08 · 说明 56</b><p>先替换打包稿，等新版出来……</p>
          ${s.expanded?`<p>仅供内部对照。先别放进正式版。要把旧包撤下，再核对图标编号和大小。</p>
          <small>摘要随事件到达，长说明按编号另取。${d.needs?'即使绘制员读到了末尾，打包人还是没收到。':'两人都有入口，但这里仅模拟你读到了原话。'}</small>
          ${button('collapse','只留摘要','class="ft-text"')}`:button('expand','沿编号取回末尾')} </div>`:''}`:''}
      ${s.log.length?`<details><summary>比对那几条 · ${s.log.length} 次</summary><ol>${s.log.map(([id,m,a,g,h,v])=>`<li>${digits(+id)} · ${a}，${m}。猜“${v}”，实际“${g}”。${h}。</li>`).join('')}</ol></details>`:''}`
  }

  const paces={bundle:'空出手时整批取',one:'每次只取一条'}
  const qStart=()=>({mode:'on',member:'all',pace:'bundle',edge:'now',view:'1',frozen:null,why:null})
  const edges={now:'同秒到达先入队',after:'同秒先取旧队列'}
  function simulate(s){
    const map=events.map((event,i)=>({...dispatch(s,event),id:i+1}))
    const pending=map.filter(event=>event.at!==null).sort((a,b)=>a.at-b.at||a.id-b.id)
    let idleAt=0
    const runs=[]
    while(pending.length){
      const start=Math.max(idleAt,pending[0].at)
      const canTake=e=>e.at<start||e.at===start&&s.edge==='now'
      // A tie goes to waiting items only when there actually are waiting items.
      let n=s.pace==='one'?1:pending.filter(canTake).length
      if(!n)n=pending.filter(e=>e.at===start).length
      const take=pending.splice(0,n)
      const end=start+3+.5*(n-1)
      idleAt=end
      for(const e of take){e.start=start;e.end=end;e.round=runs.length+1}
      runs.push({start,end,ids:take.map(a=>a.id)})
    }
    return {rows:map,runs,decisions:map.filter(e=>e.at!==null).length,work:runs.reduce((a,x)=>a+x.end-x.start,0),end:idleAt}
  }
  const facts=q=>q.decisions+' 个决定 · '+q.runs.length+' 次请求 · 入口忙 '+q.work+' 秒，最后一批第 '+q.end+' 秒结束'
  function simAction(s,k,v,mail){
    if(k==='copy'){
      s.mode=mail.mode;s.member=mail.member;s.view=mail.card
      set(s,'已复制上面的第 '+digits(+s.view)+' 条和分发设置。','整段按这套设置重算。此后改动互不影响。')
    }else if(k==='keep'){
      s.frozen={mode:s.mode,member:s.member,pace:s.pace,edge:s.edge}
      set(s,'已保留本次排队记录。','改变一条约定，比较同一批消息。')
    }else if(k==='clear')s.frozen=s.why=null
    else{s[k]=v;s.why=null}
  }
  function clock(s){
    const q=simulate(s),r=s.frozen&&simulate(s.frozen)
    const e=q.rows[+s.view-1]
    const names=Object.fromEntries(q.rows.map(x=>[x.id,digits(x.id)+' · '+x.place+' · '+x.time+' 秒']))
    const note=e.at!==null?`第 ${e.time} 秒收到。${e.at!==e.time?'绘制员在第 '+e.at+' 秒交回来。':''}队中等待 ${e.start-e.at} 秒，第 ${e.round} 批，入口到第 ${e.end} 秒作出决定。从原消息算起经过 ${e.end-e.time} 秒。`:
      (e.first==='skip'?'这条被来源条件排除。':'直接交给'+e.to.join('和')+'，没让入口判断。')+'这里没有测执行耗时。'
    const diff=r?`<div class="dr-held"><strong>之前 · ${flow[s.frozen.mode]}</strong>
       <div>${members[s.frozen.member]}，${paces[s.frozen.pace]}，${edges[s.frozen.edge]}。</div>
       <div>${facts(r)}。</div><p>第 ${digits(e.id)} 条当时${r.rows[e.id-1].at===null?'不需要入口决定':'在第 '+r.rows[e.id-1].end+' 秒拿到入口决定'}。</p>
       <small>只比排队和分派。没有把单次请求、每条等待或执行质量混为一个指标。</small></div>`:''
    return `${keys(button('copy','带入上面的订阅、直通和消息编号'))}
      ${pair(pick('mode','已登记去向时',flow,s.mode),pick('member','评审 08 的订阅',members,s.member))}
      ${pair(pick('pace','每次从队里取多少',paces,s.pace),pick('edge','入口空出那一刻',edges,s.edge))}
      <div class="dr-tray"><b>七条来信 · 到达秒数</b>
        <div class="dr-slots">${q.rows.map(t=>`<div data-forward="${t.at!==null}"><strong>${digits(t.id)}</strong><span>${t.time}</span><b>${t.at!==null?'排':t.first==='skip'?'略':'直'}</b></div>`).join('')}</div>
        <small>排 · 入口要决定　略 · 未进来　直 · 只直送<br>05 若先到绘制员，要过半秒才交回入口，仍记“排”。</small></div>
      <p class="dr-summary">${facts(q)}。</p>
      <div class="dr-runs">${q.runs.map((x,i)=>`<div>
        <span>第 ${i+1} 批 · ${ids(x.ids)} 号</span><b>${x.start} → ${x.end} 秒</b>
        <div class="dr-lane" aria-hidden="true"><i style="margin-left:${5*x.start}%;width:${5*(x.end-x.start)}%"></i></div>
      </div>`).join('')}<small>统一画到第 20 秒。空白表示这批在那段时间没有占用入口。</small></div>
      ${pick('view','从收到那一刻追一条',names,s.view)}
      <div class="dr-mini" data-dr-watch>${note}</div>
      ${keys(main('keep',s.frozen?'替换记录':'记下这一轮'),s.frozen?button('clear','移走记录'):'')}
      ${feedback(s,'queue')}${diff}`
  }
// The experiment reports three different units. Never propagate the
  // sample clock from the previous panel into these measurements.
  const cases={
    pass:['双层 · 直通',12.4,15.7,2323,'蓝实线','工作交给 Worker，已登记的话题可直送。'],
    no:['双层 · 不直通',12.6,15.5,3177,'绿虚线','仍有 Worker，但需要经 Router 判断和转发。'],
    normal:['单会话 · 中性',20.4,29.5,605,'红实线','有委派工具，5 次运行均没用。自己动手时又被新消息打断。'],
    prefer:['单会话 · 优先委派',13.8,29.0,1082,'紫实线','5 次里有 4 次交给子任务，另一次判为小事，自己接了。']
  }
  const series=Object.fromEntries(Object.entries(cases).map(([k,x])=>[k,x[0]]))
  const times={
    10:'黑线已接近 15 项。四条完成线还在约 1 到 3 项之间。中途收到的工作比交付的多。',
    20:'黑线快收齐了，约 21 项。蓝、绿约 12 项，紫约 11 项，红约 5 项。按这一刻的落差，分不出每一单等了多久。',
    30:'黑线在约第 21 分钟已到头。蓝、绿即将结束，紫约 18 项，红约 13 项。此时紫线还在红线上面。',
    35:'红线在第 35 分钟前已结束。紫线刚过 20 项，最后一点迟迟不到。中途更快的一组，未必最早清完。',
    50:'紫线在近第 50 分钟才走完最后一级台阶。这是五轮取平均的累计图。作者把拖尾归因于其中一轮没有委派。'
  }
  const paperStart=()=>({base:'pass',test:'no',minute:'30'})
  const sign=(n,f=1)=>(n>0?'+':n<0?'−':'')+Math.abs(n).toFixed(f)
  function paperChange(s,k,v){
    if(k==='exchange')[s.base,s.test]=[s.test,s.base]
    else if(k.startsWith('at-'))s.minute=k.slice(3)
    else s[k]=v
  }
  function pairNote(s){
    if(s.test===s.base)return '两边选了同一行，所以差为零。换掉其中的一行再比。'
    const same=[s.base,s.test].sort().join('/')
    if(same==='no/pass')return '只换直通。去掉它时 Router 要做的决定另增约 30%。表里的 P50 和 P95 只各差 0.2 分钟，方向还相反。没有逐次结果，无法据此排出稳定的速度先后。'
    if(same==='normal/prefer')return '只换提示。中位数差 6.6 分钟，P95 只差 0.5 分钟。优先委派那一轮自己接活留下的长尾，去下面的第 35 分钟看。'
    return '连分工结构也变了。双层这边多读了缓存，两项用时更短。不能把差额全归给直通，也无法从读缓存量换算整单费用。'
  }
  function compare(s){
    const a=cases[s.base],b=cases[s.test],delta=b[3]-a[3]
    const metrics=[['P50 · 分钟',1,32],['P95 · 分钟',1,32],['读缓存 · 万 Token',0,3200]]
    const short=metrics.map(([name,f,limit],i)=>{
      const row=(x,idx)=>`<div data-dr-line="${idx}"><span>${x[0]}</span><strong>${x[i+1].toFixed(f)}</strong>
         <span class="dr-bar"><i style="width:${100*x[i+1]/limit}%"></i></span></div>`
      return `<div class="dr-metric"><div class="dr-mname"><b>${name}</b><span>差 ${sign(b[i+1]-a[i+1],f)}</span></div>${row(a,0)}${row(b,1)}</div>`
    }).join('')
    return `${pair(pick('base','从哪一行出发',series,s.base),pick('test','换成哪一行',series,s.test))}
      ${keys(button('exchange','交换两行，改用另一边作分母'))}
      <div class="dr-metrics">${short}</div>
      <div class="dr-ledger" data-dr-delta>
        <b>读缓存 ${sign(delta,0)} 万 · ${sign(100*delta/a[3])}%</b>
        <div>（${b[3]} − ${a[3]}）÷ ${a[3]} × 100%，保留一位小数。换后为原来的 ${(b[3]/a[3]).toFixed(2)} 倍。</div>
      </div>
      <p data-dr-why>${pairNote(s)}</p>
      <p class="ft-note">第一行是基准，差值用第二行减第一行。时长从工作请求到结果消息，P50 是中位数，P95 看较慢的那端。读缓存是单次实验所有会话合计。条形从 0 起，时长满格 32 分钟，读缓存满格 3,200 万。</p>
      ${plate(12,'250d7391a2a75018d67a424e.png',1080,494,'四组的 P50、P95 和读缓存原表。上面的两个选框可逐行读出全部数值。','放大原表 · 四种方案')}
      <h3>哪一条最后收尾？</h3>
      <p>工作请求陆续到达，黑线记累计到达数。彩线每交回一项往上走一级，取五次运行均值，台阶也会出现小数。</p>
      <p class="ft-note dr-legend">图例　黑线记到达。双层直通看蓝实线，不直通看绿虚线。单会话中性提示看红实线，优先委派看紫实线。</p>
      ${[...new Set([s.base,s.test])].map(k=>`<p class="dr-key"><b>${cases[k][4]} · ${cases[k][0]}</b>　${cases[k][5]}</p>`).join('')}
      ${keys(...Object.keys(times).map(v=>toggle('at-'+v,v+' 分',s.minute===v)))}
      <figure class="dr-figure dr-lens">
        <div><img src="local-media/DS-02/6fe42fe704b5a19f884b4a56.png" alt="黑线约 21 分钟收齐。蓝和绿接近 30 至 31 分钟，红约 34 至 35 分钟，紫接近 50 分钟收尾。" width="1009" height="822" loading="lazy">
        <i aria-hidden="true" style="left:${(85.5+17.9*(+s.minute))/10.09}%"></i></div>
        <figcaption>${imgButton(11,'放大原图 · 累计到达与完成')}　读线为讲解加注，放大看底图。</figcaption>
      </figure>
      <p class="dr-ledger" data-dr-reading><b>约第 ${s.minute} 分钟</b>　${times[s.minute]}</p>
      <p class="ft-note">横坐标从整轮开始计时。没有逐件对应的起止记录，不能把末端的约 50 分钟当作某件任务的时长，也不能拿它替换表中 29.0 分钟的 P95。图上读数都是估计。</p>`
  }
// One designer, a renderer on the studio device and an independent observer.
  // A message can be queued, accepted or already applied. Keep all three apart.
  const studioStart=()=>({stage:0,target:5,queued:false,offline:false,logs:[],proof:[],scans:[],job:null,tick:0,accepted:null})
  function studioAct(s,k){
    const log=t=>s.logs.push([++s.tick,t])
    const openProof=()=>s.proof.find(x=>x.v===s.target)
    const oldStatus=()=>{
      if(!s.job)return s.proof.some(p=>p.v===5)?'第 5 版已经回件。':'尚未开工。'
      return s.offline?'设备离线，第 5 版是否做完还得查。':'设备上仍是第 5 版的任务。'
    }
    s.why=null
    if(k==='launch'){
      s.job=s.target;s.stage=1;log('设备接了第 '+s.job+' 版。会话收到 Started。')
      set(s,'后台已经接单。','先让一条新要求进来，或结束这一步推理。')
    }else if(k==='msg'){
      s.queued=true
      log('用户要求改用第 6 版。消息已到，尚未处理。')
      set(s,'改口已经排队。',(s.stage===1?'这步推理还没完。':'下次读消息时才能改口。')+oldStatus()+'不会自动换版。')
    }else if(k==='advance'){
      s.stage=2
      if(s.queued){
        s.target=6;s.queued=false
        log('前台读到改口，改看第 6 版。')
        set(s,'现在要第 6 版。',oldStatus()+(s.offline?'等重连后再核对。':s.job?'等它回件，或先停下再开新版。':'前台没有自动新开任务。'))
      }else{
        log('本步推理结束。没有新消息待处理。')
        set(s,'可以再接消息。',s.offline?'设备离线。前台仍可继续读消息。':s.job?'不用等设备先出图。':'暂时没有后台工作。')
      }
    }else if(k==='away'){
      s.offline=!s.offline
      log(s.offline?'工作室设备离线。会话保留。':'设备重新在线。')
      set(s,s.offline?'设备联络不上。':'设备重新连上了。','前台目标和已有回件都留着。'+(s.job&&!s.offline?'已核对设备上的第 '+s.job+' 版任务还在运行，尚未回件。':'连线状态本身不能证明新图已完成。'))
    }else if(k==='restart'){
      log('更换计算容器。从存档恢复任务和对话。')
      set(s,'前台换了地方，存档接上了。','设备'+(s.offline?'仍然离线。':'仍然在线。')+'恢复会话没有增加任何成品。')
    }else if(k==='stop'){
      log('收到第 '+s.job+' 版的停止确认。');s.job=null
      set(s,'旧版已经停下。','这里模拟收到了停止确认。要出第 6 版，还得另行启动。')
    }else if(k==='finish'){
      const v=s.job
      log('设备回件 · 第 '+v+' 版预览图。');s.proof.push({v,tick:s.tick});s.job=null
      set(s,'回来的是第 '+v+' 版。',s.queued?'还有改口没有读，先别对外交付。':v!==s.target?'它不能替代第 '+s.target+' 版。':'收到的是预览，交付前还要对照当前目标。')
    }else if(k==='pulse'){
      const p=openProof()
      const last=s.scans.at(-1)
      const stable=last&&!last.offline&&!last.queued&&last.v===s.target&&last.job===s.job&&last.n===s.proof.length
      const reason=s.queued?'有改口待消化，暂缓出结论。'+(s.offline?'设备也已离线。':''):s.offline&&!p?'先查设备。前台在线，取不到新图。':p?'当前版有图，检查它是否符合要求。':
        s.job&&s.job!==s.target?'检查方向。还在做旧版。':!s.job?'当前版没有预览，也没在做。确认谁接手。':
        stable?'两次检查都没见新成果。追问卡在哪里，给下一次复查留依据。':'记下这一刻。还没有新图，单看这一刻不能断言卡住。'
      s.scans.push({v:s.target,job:s.job,n:s.proof.length,offline:s.offline,queued:s.queued})
      log('外部复查 · '+reason)
      set(s,'第 '+s.scans.length+' 次复查 · 前台仍在运行',reason)
    }else if(k==='post'){
      if(s.queued||!openProof())set(s,'还不能这样答复。',s.queued?'还有改口没处理。':s.proof.length?'已经拿到的图和当前要求对不上。':'还缺预览图本身。')
      else{
        s.accepted=s.target
        log('入口回复用户，附上第 '+s.target+' 版预览，供内部核对。')
        set(s,'已由入口交出第 '+s.target+' 版预览。','这句话只确认预览回件，不宣布正式发布或质量合格。')
      }
    }
  }
  function studio(s){
    const enabled=s.stage!==1
    const msgs=s.target===5&&!s.queued
    return `<div class="dr-production">
       <div><span>前台 · 目标</span><b>第 ${s.target} 版预览</b>
          <p>${s.stage===1?'推理中':'能读消息'}${s.queued?' · 还有 1 条待处理':''}</p>
          ${keys(msgs?button('msg','发消息改要第 6 版'):'',s.stage===1||s.queued?main('advance',s.stage===1?'走完这步推理':'处理下一条'):'')}
       </div>
       <div><span>工作室设备 · ${s.offline?'离线':'在线'}</span>
         <b>${s.job?'第 '+s.job+' 版 · '+(s.offline?'状态待查':'已启动'):'没有进行中的任务'}</b>
         <p>回件　${s.proof.map(p=>'第 '+p.v+' 版').join('、')||'空'}</p>
         ${keys(!s.offline&&s.job?button('finish','送回第 '+s.job+' 版图'):'',
            !s.offline&&s.job&&s.job!==s.target?button('stop','停下旧版并取回确认'):'',
            !s.offline&&!s.job&&enabled&&!s.queued&&!s.proof.some(p=>p.v===s.target)?main('launch','启动第 '+s.target+' 版预览'):'')}
       </div>
      </div>
      <p class="ft-note">${s.offline?'须等设备重连，才能开新任务或取回新图。':s.stage===1?(s.job&&msgs?'可以让回件和改口先后到达。':'')+'回件栏记录设备发回的事件，前台仍须等这步推理结束。':'本例只需在内部交出指定版本的预览图。'}</p>
      ${keys(button('pulse','从外部复查进展'),button('restart','前台换机并读档'),button('away',s.offline?'重新连上设备':'让工作室离线'),
         enabled&&s.accepted!==s.target?button('post','向用户交预览'):'')}
      ${feedback(s,'watch')}
      ${s.logs.length?`<ol class="dr-log" reversed>${s.logs.slice().reverse().map(([i,t])=>`<li value="${i}">${t}</li>`).join('')}</ol>`:''}`
  }
const rooms={
    n:{thread:'T17',who:'北馆',worker:'W8',ticket:'R51',other:'s',text:'首局 · 第 71 手已核成黑胜。仅改北馆讲解稿，成绩簿照旧。'},
    s:{thread:'T71',who:'南馆',worker:'W3',ticket:'R15',other:'n',text:'复赛 · 第 17 手。成绩簿与讲解稿各记了不同的胜方，两馆共用同一份总榜，先对齐再回信。'}
  }
  const ruling={stay:'原复盘员接着改讲解',desk:'交入口协调两边',both:'发给两馆各改各的',hold:'暂留待确认，不猜是哪局'}
  const grounds={r51:'原件 R51 的范围',r15:'原件 R15 的范围',heading:'两条消息标题一样',source:'新来信没有可核对的出处'}
  const turns={joint:'原件改为涉及共享总榜',local:'查明只改一馆讲解稿',again:'同一句话又来一遍',link:'拿到带明确归属的原件'}
  const chessStart=()=>({round:0,look:'',seen:{},via:'',ticket:'',choice:'',ground:'',flip:'',archive:[]})
  const moves=['n','s','-']
  function chessAct(s,k,v){
    s.why=null
    if(k==='next'){
      s.round=(s.round+1)%moves.length;s.look='';s.seen={};s.via=s.ticket=s.choice=s.ground=s.flip=''
    }else if(k==='open-n'||k==='open-s'){
      s.look=k.slice(5);s.via=s.ticket=''
    }else if(k==='look'){
      s.via=s.look
    }else if(k==='original'){
      s.ticket=s.via;s.seen[s.ticket]=true
    }else if(k==='submit'){
      const at=moves[s.round],r=rooms[at],chain=!r||!!s.seen[at]
      const ok=s.choice===(at==='-'?'hold':at==='n'?'stay':'desk')
      const evidence=s.ground===(r?r.ticket.toLowerCase():'source')
      const flip=s.flip===(at==='-'?'link':at==='n'?'joint':'local')
      const verb={stay:'一馆讲解继续改，别的记录不动。',desk:'入口接手查影响范围，两边等它协调。',both:'两边并行下笔，可能留下两个版本。',hold:'谁都没动笔，先问这句话从哪里来。'}
      const observed=Object.keys(s.seen).map(n=>rooms[n].ticket).join('、')||'没有'
      const why=!chain?'你还没有沿这封来信找到那张原件。单看目录上的短标题，很容易改错场。':
        !evidence?(r?'把引用和消息的来路再对一遍。即使看到两张单，也不能互换。':
          s.ground==='heading'?'两条旧话题标题相同，恰恰说明单凭标题认不出归属。应指出这句转述缺少可核对的出处。':
          '旧原件只能说明历史上曾有这两局，不能自动挂到这句没有出处的转述上。'):
        !ok?(at==='-'?'这句没有挂在旧话题上，当前依据不够指定哪一局，只能先暂留待确认。':
          at==='n'?(s.choice==='hold'?'已沿 T17、W8 核到 R51 原件且仅改北馆讲解，归属明确，不必暂留搁置。':
            s.choice==='desk'?'这次范围只限北馆讲解，已知归属，不需要交入口协调两边。':
            'R51 只改北馆讲解，发给两馆会动到无关记录。'):
          (s.choice==='stay'?'R15 显示两馆共用总榜且记法冲突，单由一馆继续改无法对齐总榜。':
            s.choice==='both'?'共享成绩簿仍有分歧，发给两馆各改各的会留下两份冲突版本。':
            '已沿 T71、W3 核到 R15 原件，归属明确且涉及共享总榜，应交入口协调，不必继续搁置。')):
        !flip?'处理和依据都说得通。再想想哪一个新事实会使这次做法失效。':
        !r?'旧目录只能提供候选。拿到出处，读过它指的那张单，才有依据决定谁接。':
        at==='n'?'沿 T17、W8 到 R51，确认工作属于原复盘员。若牵涉共享总榜，才需要跨任务协调。':
        '沿 T71、W3 到 R15，共享总榜要协调。若原件明确只动一馆讲解，复盘员就能自己接着做。'
      const good=chain&&ok&&evidence&&flip
      set(s,good?'这次分派有据可查。':'这次还得复核。',verb[s.choice]+' '+why)
      s.archive.push([r?r.thread:'转述',observed,ruling[s.choice],grounds[s.ground],turns[s.flip],s.why.join(' ')])
    }else s[k]=v
  }
  function chess(s){
    const r=rooms[moves[s.round]],x=rooms[s.look]
    const options=(what,d,obj)=>pick(what,d,{'':'还没决定',...obj},s[what])
    const valid=!!s.choice&&!!s.ground&&!!s.flip
    return `<div class="dr-post"><span>来信 ${s.round+1} / 3 · ${r?'回复在 '+r.thread:'口头转述，没带原消息或其他标记'}</span><strong>“胜方写反了，还用上午的安排吗？”</strong></div>
      <b>同名话题目录</b>
      ${keys(...Object.entries(rooms).map(([k,a])=>toggle('open-'+k,a.thread+' · 决赛复盘',s.look===k)))}
      ${x?`<div class="dr-slip">
         <h4 tabindex="-1">${x.thread} · ${x.who} · 复盘员 ${x.worker}</h4>
         ${s.via?`<p>${x.worker} 记录了一张“胜方写反”复查单，编号 ${x.ticket}。</p>${s.ticket?
           `<div class="dr-original"><b>${x.ticket} 原件</b><p>${x.text}</p></div>`:
           button('original','取出 '+x.ticket+' 全文')}`:button('look','查 '+x.worker+' 的工作记录')}
      </div>`:''}
      <p class="ft-note">本轮信里翻过的原件　${Object.keys(s.seen).map(k=>rooms[k].ticket).join('、')||'还没有'}</p>
      ${options('choice','这封信如何分派',ruling)}
      ${options('ground','引用哪一条依据',grounds)}
      ${options('flip','什么消息会让你改口',turns)}
      ${keys(button('submit','照这个办法分派','class="ft-primary" '+(valid?'':'disabled')),button('next',s.round===2?'换回第一封':'换下一封来信'))}
      ${feedback(s,'chess')}
      ${s.archive.length?`<details><summary>逐封对照 · ${s.archive.length} 次</summary><ol>${s.archive.map(([name,a,b,c,d,result])=>`<li><b>${name}</b> · 翻过的原件　${a}。<p>${b} / ${c} / 改口条件　${d}。</p>${result}</li>`).join('')}</ol></details>`:''}`
  }
const roomspec={
    mail:[initial,receive,delivery,'重放来信'],
    queue:[qStart,clock,simAction,'重排七条'],
    paper:[paperStart,compare,paperChange,'还原读图'],
    watch:[studioStart,studio,studioAct,'重开工作室'],
    chess:[chessStart,chess,chessAct,'重开三封信']
  }
  function frame(name,s,previous){
    const [,paint,,label]=roomspec[name]
    return paint(s)+`<div class="dr-reset">${button('undo','撤回一步',previous?'':'disabled')}${button('reset',label,'class="ft-reset"')}</div>`
  }
  const room=name=>`<div class="ft-plate dr-panel">
      <div data-dr-room="${name}" tabindex="-1">${frame(name,roomspec[name][0](),false)}</div>
      <span class="dr-say" aria-live="polite" aria-atomic="true"></span></div>`
  function render(){
    return `<section id="experiment">
      <h2>同一条改稿消息，先送到谁手里？</h2>
      <p class="ft-intro">把收藏图标换成书签。绘制员在改图，打包人守着发布稿。评审里又有人改了主意。你在入口值班，收件人会是一个、两个，还是你自己？</p>
      <p>下面的入口是 Router，专心做事的两位是 Worker。一串有共同来历的讨论叫 Thread。这里先用一组虚构消息试投，再去看 DeepSeek 的原表。</p>
      ${room('mail')}
      <p>收到消息的资格、转发的成本和对外发言的责任是三件事。订阅关系可以多对多，入口看得见全局，已知去向的跟进也可以绕过它直达。最终仍由入口对用户回话。</p>
      <p>没有订阅的评审，这里约定入口会查项目名册，补送给两位。有订阅就照名单走，名单漏人也照走。原文讨论分工，允许入口连执行工具都不配，没单独测过撤走工具带来的效果。</p>
      ${refs(origin('s2','回查 §2–3 · 架构与订阅'),['source/DS-06','同厂原型里的会话'])}
    </section>
    <section id="dr-round">
      <h2>少转一次，等于少等几秒？</h2>
      <p>试着把七条都交给入口，记下这一轮，再改成逐条取。点名看第 03 条和第 07 条，谁等得更久？</p>
      <p class="ft-note">课堂时钟，和论文的计时分开。清闲时立即拿第一条，一批先用 3 秒，每多一条加半秒。同秒先取旧队列时，若队里没有旧件，就接当秒来的。为方便重放，订阅固定六秒。</p>
      ${room('queue')}
      <h3>对照压测，分清两只表</h3>
      <p>原件 §7.2 只给入口施压。Router 调真实模型，Worker 用模拟模型。把每分钟约 1 条需要做判断的事件加到约 40 条，一批平均从 1.0 条长到 2.8 条。</p>
      ${plate(13,'729241fc13b1e8afdc808a20.png',1080,370,'左图，请求变长，批量增大。右图，每个决定分摊的推理时间下降。','放大原图 · 入口压力测试')}
      <p><b>单次请求</b>从 2.5 秒长到 3.9 秒，<b>一个决定分摊的推理时间</b>却从 6.4 秒降到 1.6 秒。两张图各读各的，直接用左图两个均值相除还原不了右图。也没有一张能告诉用户何时拿到成品。</p>
      <p>这里的规模没有把单个入口压垮。真要把入口拆给多处，除了看队列，还得问上一轮答应过的改动，下一处能否接上。</p>
      ${refs(origin('s3-1','回查实验与读数'),origin('s6','分片与记忆的边界'))}
    </section>
    <section id="dr-paper">
      <h2>直通省了什么？换一个分母再看</h2>
      <p>回到 §7.1 的端到端实验。群聊与 CI 每轮合计约 300 条消息，约 20 条是工作请求。每种方案跑 5 次。消息间隔和工作时长缩为四分之一，模型调用照实计时。写代码用只消耗时间的工具代替，所以能看调度，评不了代码好坏。</p>
      ${room('paper')}
      <p>如果换成团队自己的开发任务，我会给每个请求加上最终验收、返工次数和总费用。两边都通过验收，再问省下的入口用量，能不能抵过多次重做。</p>
      <p>反过来，如果只是低并发、单主线任务，并不存在持续涌入的多路事件，额外加一层 Router 反而会增加缓存读取与转发环节。按任务复杂度从单循环或固定流程起步，往往更省开销。</p>
      ${refs(origin('s3-2','三张原图的出处'),['source/MiniMax/frontier','对读 · 换一组实验，如何比较开销'],['source/Anth-01','对照 · 低并发何时不必加路由层'])}
    </section>
    <section id="dr-watch">
      <h2>前台还在，工作室交稿了吗？</h2>
      <p>启动第 5 版，趁这步推理还没结束，发消息改要第 6 版。试一次等旧图回来，再试一次停掉它。让设备离线，只恢复前台，会找回什么？</p>
      ${room('watch')}
      <p>异步工具先回 Started。前台在当前推理步结束后能处理新输入，背景里的工作有自己的回件。作者说当时自己的 Harness 已实现它，尚未默认开启。</p>
      <p>本例让你手动扮演外部值班员。原文用定时消息唤起独立的 Watchdog。它既看基础设施故障，也查每件事是否还在向目标走。没有新图值得追问，单凭两次相同的记录还不能断言进程死了。</p>
      <p>换机能读档，靠的是会话状态保存在计算容器之外。原设备手上的工作仍要另外核对。主动准备一张内部预览，和打断用户、替他对外提交，各有各的门槛。</p>
      <p>原文 §3.4 还借用<b>投机执行</b>（Speculative Execution）思路。后台可以在不确定用户是否采纳时，根据环境信号提前试算，结果有用就交付、无用就丢弃，用额外后台算力换取更低等待成本，但仍要守住内部试备与对外生效的分界。</p>
      <p>另一个硬边界在原文 §8.4 的<b>安全与隐私</b>。云端 Agent Loop 持续接入不可信外部事件，而端侧轻量 daemon 所在机器常存有私有代码、敏感数据与本地凭据。云端若被外部输入诱导，或凭据本身进入模型上下文，都会带来越权与泄露风险。超出可信小范围使用时，必须做到模型不直接接触凭据即可调用，并落实跨边界隔离。</p>
      ${refs(origin('s2','回查 §4–6 · 异步、持久化与外部检查'),['source/DS-08','对照原型的异步能力'],['source/OAI-06','另一种多任务入口'])}
    </section>
    <section id="dr-bid">
      <h2>两局棋，同一个标题</h2>
      <p>换你在棋社值班。两馆都叫“决赛复盘”。原复盘员能独立改本馆讲解，跨馆的总榜要找入口协调。按手上能确认的事实，分派三封来信。下一封会清空本轮翻看的材料，可以回看你的旧决定。</p>
      ${room('chess')}
      <p>目录里只带短标题和下一跳编号，常用的直接带在身上（Inline），其余材料留在原处，沿线索取回（Spill）。找得到旧稿和知道这封来信指向哪份旧稿，需要两种证据。</p>
      ${refs(origin('s2','回查 §3.3 · 链式召回'),origin('s9','今天仍值得保留的判断'))}
    </section>`
  }

  function mount(root){
    const live=Object.fromEntries(Object.entries(roomspec).map(([k,[make]])=>[k,{s:make(),stack:[]}]))
    function act(ev){
      const node=ev.target.closest('[data-dr]')
      if(!node||node.disabled||!root.contains(node)||node.matches('select')!==(ev.type==='change'))return
      const box=node.closest('[data-dr-room]'),key=box.dataset.drRoom,item=live[key],k=node.dataset.dr
      const [make,,change,label]=roomspec[key]
      const prev=item.stack
      let speak=''
      if(k==='undo'){
        if(!prev.length)return
        item.s=prev.pop()
        speak='撤回了上一步。'
      }else if(k==='reset'){
        item.s=make();prev.length=0
        speak=label+'，本段回到开始。'
      }else{
        const old=JSON.stringify(item.s)
        change(item.s,k,node.value,live.mail.s)
        if(JSON.stringify(item.s)!==old)prev.push(JSON.parse(old))
      }
      const stayed=box.querySelector('details')?.open&&k!=='reset'
      featurePages.redraw(box,frame(key,item.s,!!prev.length),node)
      if(stayed&&box.querySelector('details'))box.querySelector('details').open=true
      const get=sel=>box.querySelector(sel)
      const control=n=>get('[data-dr="'+n+'"]')
      let dest=control(k)
      if(k==='undo'||k==='reset'||k==='next')dest=get('.dr-post span,.dr-pick span,.dr-production span')
      else if(k==='expand'||k==='collapse')dest=k==='expand'?get('.dr-attachment p:nth-of-type(2)'):control('expand')
      else if(k==='look'||k==='original'||k.startsWith('open-'))dest=get(k==='original'?'.dr-original b':k==='look'?'.dr-slip p':'.dr-slip h4')
      else if(!node.matches('select')&&item.s.why)dest=get('.dr-result strong')
      else if(k==='clear')dest=control('keep')
      else if(k==='exchange')dest=get('[data-dr-delta] b')
      else if(k.startsWith('at-'))dest=control(k)
      if(!dest||dest.disabled)dest=get('button:not(:disabled),select')
      if(!dest.matches('select,button'))dest.tabIndex=-1
      if(dest!==box.ownerDocument.activeElement)dest.focus({preventScroll:true})
      const rect=dest.getBoundingClientRect()
      const top=box.ownerDocument.querySelector('header')?.getBoundingClientRect().bottom||0
      const page=box.ownerDocument.defaultView
      if(rect.top<top+14||rect.bottom>page.innerHeight-16)
        dest.scrollIntoView({block:'center',behavior:'instant'})
      if(!speak){
        if(key==='paper')speak=(k.startsWith('at-')?get('[data-dr-reading]'):get('[data-dr-delta]')).textContent
        if(key==='queue'&&node.matches('select'))speak=get('.dr-summary').textContent+' '+get('[data-dr-watch]').textContent
        if(key==='mail'&&node.matches('select'))speak=get('.dr-post').textContent
        if(key==='chess'&&node.matches('select'))speak=control('submit').disabled?'还有未选项。':'已可分派。'
      }
      box.nextElementSibling.textContent=speak
    }
    root.addEventListener('click',act)
    root.addEventListener('change',act)
  }
  window.studyFeatures['DS-02']={title:'跟七条消息走一遍，直通究竟省了什么？',menu,render,mount}
})()
