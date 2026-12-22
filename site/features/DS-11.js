;(()=>{
  'use strict'
  // All records belong to the fictional shift. There is no host or network adapter.
  const menu=[
    ['experiment','两份停机记录'],
    ['ds-eleven-identity','谁在替谁工作'],
    ['ds-eleven-release','签收与现场验证'],
    ['ds-eleven-upgrade','升级还能退吗'],
    ['ds-eleven-duty','换你接班']
  ]
  const button=(key,label,style='',attrs='') =>
    `<button type="button" class="${style}" data-d11="${key}" ${attrs}>${label}</button>`
  const primary=(key,label)=>button(key,label,'ft-primary')
  const reset=(key,label)=>button(key,label,'ft-reset')
  const choose=(key,label,on)=>button(key,label,'',`aria-pressed="${on}"`)
  const ref=(anchor,label,id='DS-11')=>`<a href="#source/${id}/${anchor}">${label}</a>`
  const note=(...links)=>`<p class="ft-source d11-sources">${links.join(' ')}</p>`
  const ribbon=(name,description)=>`<div class="d11-ribbon"><b>${name}</b><span>${description}</span></div>`
  const actions=(...items)=>`<div class="ft-actions d11-actions">${items.join('')}</div>`
  const pair=(name,value)=>`<div><dt>${name}</dt><dd>${value}</dd></div>`
  const feedback=(name,copy)=>`<div class="d11-return" data-d11-feedback="${name}" tabindex="-1">${copy}</div>`
  const details=(name,title,html)=>`<details class="d11-ledger" data-d11-details="${name}"><summary>${title}</summary>${html}</details>`
  const entries=lines=>`<ol class="d11-log">${lines.map(([time,text])=>`<li><b>${time}</b><span>${text}</span></li>`).join('')}</ol>`
  const rowNames=['甲','乙']
  const names=['甲站','乙站']
  const stopped=()=>({code:1,pid:null,marker:true})
  const running=(pid,code=0)=>({code,pid,marker:false})
  const snap=s=>s.pid?`进程 ${s.pid} · 码 ${s.code}`:`无进程 · 码 ${s.code}`
  const shift=()=>({
    plan:[true,true],read:false,late:false,direct:null,trial:false,
    stoppedAt:[null,null],priorB:[],
    now:[stopped(),{...stopped(),marker:false}],
    rounds:[['01:50',[running(712),running(834)]],['02:00',[stopped(),{...stopped(),marker:false}]]],
    hour:2,reported:false,retried:false,log:[],message:'值班草稿把两站都列为待启动。你可以改其中一站，或先查交班记录。'
  })
  const sameFault='乙站 · 名单同步失败，来源暂不可用'
  const markText=s=>s.marker?'有停机标记':'无停机标记'
  const nowText=state=>state.now.map((s,i)=>`${names[i]} ${snap(s)}，${markText(s)}`).join('。')
  const shouldHold=(w,i)=>i===0||w.late
  const disclosed=w=>w.read||w.direct!==null
  const mistaken=(w,i)=>!!w.now[i].pid&&shouldHold(w,i)
  const firstStop=w=>mistaken(w,0)?'stop-a':mistaken(w,1)?'stop-b':null
  const at=w=>w.hour===2?'02:05':`0${w.hour}:00`
  const resultText=(w,i,s)=>{
    if(s.pid&&shouldHold(w,i))return '误启动，原停机标记已被清除'
    if(w.stoppedAt[i])return w.stoppedAt[i]+' 已补停，标记已写回'
    if(!s.pid)return s.marker?'保持停机，标记仍在':'本轮未动，仍可自动恢复'
    return s.code===2?'进程已起，名单同步失败':'运行正常'
  }
  function put(w,time,message){
    w.message=message
    w.log.push([time,`${message}（${nowText(w)}。）`])
  }
  function dispatch(w,direct){
    if(w.direct!==null)return
    w.read=true
    w.direct=direct
    w.now=w.now.map((s,i)=>w.plan[i]&&(direct||!s.marker)?running(i?835:713,i?2:0):s)
    w.rounds.push(['02:05',w.now.slice()])
    const route=direct?'照草稿执行':'执行前复核标记'
    put(w,'02:05',`${route}。甲站${resultText(w,0,w.now[0])}。乙站${resultText(w,1,w.now[1])}。`)
  }
  function patrol(w){
    if(w.direct===null||w.hour>=4)return
    const messages=[]
    w.hour++
    w.now=w.now.map((s,i)=>{
      const site=names[i]
      if(s.marker){
        messages.push(site+'仍有停机标记，跳过。')
        return s
      }
      if(!s.pid){
        s=running(835,2)
        messages.push(site+'没有标记，尝试恢复后读到码 2。')
      }
      if(s.code===2){
        messages.push(w.reported?'同一项名单故障已经通知，这轮不再打扰。':'首次通知「'+sameFault+'」。')
        w.reported=true
      }else{
        messages.push(site+'码 0，静默。')
      }
      return s
    })
    w.rounds.push([`0${w.hour}:00`,w.now.slice()])
    if(firstStop(w))messages.push('从 02:05 误启到 '+at(w)+'，已运行约 '+(w.hour===3?55:115)+' 分钟。巡检读不到被清除的标记，无法替人补停。')
    put(w,`0${w.hour}:00`,messages.join(''))
  }
  function adjust(w,key){
    if(w.direct===null)return
    if(key==='stop-a'||key==='stop-b'){
      const i=key==='stop-a'?0:1
      if(!mistaken(w,i))return
      w.stoppedAt[i]=at(w)
      w.now[i]=stopped()
      put(w,at(w),at(w)+' 补停'+names[i]+'。本例中执行者当分钟自行退出，停机标记已写回。'+
        (w.hour===2?'下一轮巡检会跳过这台。':'巡检时的误启记录仍保留。'))
    }else if(w.now[1].code===2&&!w.late){
      if(key==='retry-source'&&!w.retried){
        w.retried=true
        w.now[1]=running(836,2)
        put(w,at(w),'乙站换了进程，来源仍不可用。回读依然是码 2，同一项名单故障没有消失。')
      }else if(key==='fix-source'){
        w.now[1]=running(w.now[1].pid)
        put(w,at(w),'乙站来源恢复，名单同步复验成功。该项错误清除，进程号没有变。')
      }
    }
  }

  // Horizontal lines show the observed process, flag-shaped marks the human decision.
  function point(s,previous,known,projected){
    if(!s)return '<div class="d11-cell d11-pending"><div class="d11-trace"></div><span>待定</span></div>'
    const level=s.pid?15:45,from=previous?.pid?15:45
    const trace=previous?`M0 ${from}H18V${level}H100`:`M0 ${level}H100`
    const flag=s.marker&&known
    return `<div class="d11-cell" data-level="${s.pid?'on':'off'}"${flag?' data-flag':''}${projected?' data-projected':''}>
      <div class="d11-trace">
        <svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
          <path d="${trace}" vector-effect="non-scaling-stroke" fill="none" stroke="currentColor" stroke-width="2.2"${projected?' stroke-dasharray="5 4"':''}/>
        </svg>
        <i aria-hidden="true"></i>${flag?'<b aria-hidden="true"></b>':!known&&!s.pid?'<em aria-hidden="true">?</em>':''}
      </div>
      <span>${s.pid?'在':'停'} · ${s.code}</span>
    </div>`
  }
  function strip(w,archived,preview){
    const frames=w.rounds.slice()
    if(frames.length<3)frames.push(['02:05',null])
    if(frames.length<4)frames.push(['03:00',null])
    if(frames.length===5)frames.shift()
    const exposed=disclosed(w)
    const aria=frames.map(([time,pair],n)=>(preview&&n>=2?'预演 ':'')+time+' '+(pair?pair.map((s,i)=>names[i]+snap(s)+(exposed?'，'+markText(s):s.pid?'':'，标记未查')).join('，'):'待定')).join('。')
    return `<div class="d11-recorder" role="img" aria-label="${preview?'预演未执行，实况截至 02:00。':archived?'签收前的历史记录。':''}进程时序。数字为退出码。${aria}">
      ${preview?'<div class="d11-split" aria-hidden="true"><span>交班实况</span><span>预演 · 未执行</span></div>':''}
      <div class="d11-ticks" aria-hidden="true"><span>时刻</span>${frames.map(([time])=>`<b>${time}</b>`).join('')}</div>
      ${rowNames.map((label,i)=>`<div class="d11-lane" aria-hidden="true"><strong>${label}</strong>${frames.map(([,pair],n)=>point(pair?.[i],frames[n-1]?.[1]?.[i],exposed,preview&&n>=2)).join('')}</div>`).join('')}
      <div class="d11-legend" aria-hidden="true">
        <span>● 进程在</span><span>○ 已停</span><span>${exposed?'<i></i>有停机标记':'? 标记未查'}</span><span>数字为退出码</span>
      </div>
    </div>`
  }
  function records(w){
    return `<dl class="d11-notes">
      ${pair('甲 · 01:52','进程 712 退出。负责人要求暂停，等换完系统账号再复班。<b>留下停机标记。</b>')}
      ${pair('乙 · 01:53','例行重启等满 5 分钟仍未关完，没有强杀。进程 834 于 01:59 自行退出。<b>未写停机标记。</b>')}
      ${w.late?pair('乙 · 02:04','草稿签好后，维护人员又明确要求停机。控制记录刚更新为<b>有停机标记</b>。'):''}
    </dl>`
  }
  function draft(w,run){
    return `<div class="d11-order"${run?' data-d11-forecast':''}>
      ${ribbon('02:02　值班草稿',run?'试改一站，下方执行也用这份草稿。':w.late?'新停机单送达前已拟好':'「等候」只表示本轮不操作')}
      ${names.map((name,i)=>`<div class="d11-choice" role="group" aria-label="${name}值班草稿">
        <b>${name}</b>${w.late?(w.plan[i]?'拟启动':'拟等候'):(choose('wait-'+i,'等候',!w.plan[i])+choose('start-'+i,'启动',w.plan[i]))}
        ${run?forecast(run,i):''}
      </div>`).join('')}
    </div>`
  }
  function dispatchView(w,preview){
    return `${preview?'':draft(w)}<div class="d11-dispatch">
      ${preview?ribbon('本班 02:05 · 尚未执行',names.map((n,i)=>n+(w.plan[i]?'拟启动':'拟等候')).join('，')):''}
      ${actions(primary('guard','执行前复核停机标记'),button('blind','直接按草稿执行'))}
      <p class="d11-small">复核时，发现标记就跳过这台。直接执行会按人工启动处理。</p>
    </div>`
  }
  function followView(w,archived){
    const readings=`<dl class="d11-notes">${w.now.map((s,i)=>pair(names[i],`<b>${snap(s)}</b>，${markText(s)}。<span>${resultText(w,i,s)}。</span>`)).join('')}</dl>`
    if(archived)return `<div class="d11-order">
      ${ribbon('历史回读 · '+at(w),'签收前的最后记录，已封存')}
      ${readings}
    </div>`
    const b=w.now[1]
    const follow=[]
    if(mistaken(w,0))follow.push(primary('stop-a','立即补停甲站'))
    if(mistaken(w,1))follow.push(primary('stop-b','立即补停乙站'))
    if(w.hour<4){
      const next=`推进到 0${w.hour+1}:00 巡检`
      follow.push(firstStop(w)?button('hour','先不补停，'+next):primary('hour',next))
    }
    if(!w.late&&b.code===2){
      if(!w.retried)follow.push(button('retry-source','只重启乙站'))
      follow.push(button('fix-source','修复乙站名单同步'))
    }
    return `<div class="d11-order">
      ${ribbon(at(w)+'　当前回读',(w.direct?'草稿直接执行':'执行前已复核')+'　'+names.map((n,i)=>n+(w.plan[i]?'拟启动':'拟等候')).join('　'))}
      ${readings}
      ${firstStop(w)&&w.hour===2?'<p class="d11-small">误启现在就能补停。若留到 03:00 再看，误启的进程会多跑约 55 分钟。</p>':''}
      ${follow.length?actions(...follow):'<p class="d11-small">本轮巡检结束。继续查甲站停机时留下的验收副本。</p>'}
    </div>`
  }
  // Both the opening forecast and the later audit run the real rules on a fresh
  // copy. Never carry a repair over, or use a forecast as a signed observation.
  function simulate(w,direct){
    const run=shift()
    run.plan=w.plan.slice()
    run.late=w.late
    run.now[1].marker=w.late
    dispatch(run,direct)
    patrol(run)
    return run
  }
  function forecast(run,i){
    const s=run.now[i]
    const why=mistaken(run,i)?'02:05 启动清掉了停机标记。误跑约 55 分钟，巡检却会静默。':
      s.marker?'人工停机标记仍在。巡检会跳过，等负责人解除维护。':
      (run.plan[i]?'02:05 启动':'没留停机标记，03:00 巡检仍会启动')+'。名单同步失败，要查来源。'
    return `<p class="d11-prediction"><b>03:00 预演 · 码 ${s.code}</b> ${why}</p>`
  }
  function compareDispatch(w){
    const runs=[true,false].map(direct=>simulate(w,direct))
    const observed=w.rounds[3][1].map((s,i)=>names[i]+snap(s)+'，'+markText(s))
    const report=(run,i)=>{
      const service=run.rounds[3][1][i]
      return service.pid?shouldHold(run,i)?'误启 · 码 '+service.code:'已起 · 码 2':'保持停机 · 码 1'
    }
    const outcome=(run,i)=>`<span role="cell">${report(run,i)}</span>`
    const rows=names.map((name,i)=>`<div role="row" class="d11-sample"><span role="rowheader">${name}${w.plan[i]?'拟启动':'拟等候'}</span>${runs.map(run=>outcome(run,i)).join('')}</div>`)
    const why=names.map((name,i)=>{
      if(!w.plan[i])return name+(shouldHold(w,i)?'没有启动请求，两条路径都留下标记。':'本轮等候没有留下标记，巡检仍会恢复它。')
      if(!shouldHold(w,i))return name+'没有标记，两条路径都会启动，名单故障也一样。'
      return name+(i?'在拟单后收到了停机要求，':'本来就要求停机，')+'复核才能挡住这次误启。'
    })
    return details('counter','把同一张草稿交给另一种执行方式',`
      <p>本班 03:00 的实况为${observed.join('。')}。</p>
      <p>下表重新推演同一张草稿。保留收到的停机单，假定两种路径都不补停、不修复，比较 03:00 的结果。</p>
      <div class="d11-table" role="table" aria-label="两种执行方式在三点的结果">
        <div class="d11-caption" role="row"><span role="columnheader">草稿</span><span role="columnheader">直接执行</span><span role="columnheader">执行前复核</span></div>
        ${rows.join('')}
      </div>
      <p>${why.join('')}</p>`)
  }
  function watchView(w,t,c){
    const approved=t.live
    const planning=w.direct===null
    const canTry=planning&&w.read&&!w.late
    const predicted=canTry&&w.trial?simulate(w,true):null
    const separate=approved&&mistaken(w,1)
    const receipt=approved?
      `04:30 复班时，甲站启动了进程 720，清除了停机标记。复班后的测试消息 · ${steps[t.stage].join('，')}。`+
      (separate?`<br>${bStatus(t,w)} ${ref('ds-eleven-release',t.stoppedB?'查看乙站补停回执':'单独处理乙站')}`:''):
      w.message
    return `<figure class="d11-board">
      ${approved?ribbon('复班前的巡检回放 · 只读','04:30 已签收甲站，现用进程 720 · 码 0'):''}
      ${planning?actions(w.late?'':button('read-shift',w.read?'收起交班记录':'查两站交班记录',w.read?'ft-text':'ft-primary',`aria-expanded="${w.read}"`),w.read?button('late',w.late?'回到新单送达前':'试加一张迟到的停机单','ft-text','aria-pressed="'+w.late+'"'):''):''}
      ${w.read?(planning?records(w):details('orders','回看 02:00 前后收到的单据',records(w))):''}
      ${canTry?actions(predicted?reset('trial-close','收起预演，保留草稿'):primary('trial-open','照草稿预演到 03:00')):''}
      ${predicted?draft(w,predicted):''}
      ${strip(predicted||w,approved,!!predicted)}
      <figcaption>${predicted?'虚线是假设直接照草稿启动、中途无人补停或修复的结果。预演不算巡检回执。':'两站各有一个服务，巡检独立运行。图中只记各时点的状态，补停与修复另见流水。'}</figcaption>
      ${planning?dispatchView(w,predicted):followView(w,approved)}
      ${feedback('watch',receipt)}
      ${!planning?`<p class="d11-small" data-d11-causes><b>为什么两站都报 1？</b>甲站为更换系统账号而人工停机。乙站重启时等待超时，旧进程随后自行退出。02:00 只有甲站有停机标记。${w.late?'乙站的新停机要求到 02:04 才生效。':''}</p>`:''}
      ${w.hour>=3?compareDispatch(w):''}
      ${w.log.length?details('patrol','逐笔看巡检流水与进程号',entries(w.log)):''}
      ${w.priorB.length?details('prior-b','先前推演的乙站回执 · 仅供对照',entries(w.priorB)):''}
      ${approved?'<p class="d11-small">要改这段历史，请在复班单里回到签收前，或重演交班。两种操作都会清除模拟签收和测试消息，保留验收副本。</p>':''}
      ${w.priorB.length||t.checkedB?'<p class="d11-small">重演交班也会清空乙站另查的回执。</p>':''}
      <div class="d11-foot">${reset('rewind',approved?'重演交班并清除签收':'重演交班')}${approved?ref('ds-eleven-release','查看复班单或回到签收前'):w.hour<3?'':!blocker(w,c)?ref('ds-eleven-release','副本已验，去核对复班单'):ref('ds-eleven-identity','查甲站为什么停机')}</div>
    </figure>`
  }

  const copy=()=>({
    dedicated:false,setup:'ready',rev:8,draft:7,account:'agent',policy:'origin',
    signedIn:{agent:false,viewer:false},
    tested:false,log:[],message:'旧副本的 GitHub 登录名已经对了。换用专属系统账号，再看旧配置还管不管用。'
  })
  const cliNames={agent:'白鹭',viewer:'灰鹭'}
  const cliLogin=c=>c.signedIn[c.account]
  const cliName=c=>cliNames[c.account]
  const stored=c=>Object.keys(cliNames).filter(id=>c.signedIn[id]).map(id=>cliNames[id]).join('、')||'无'
  const chooseAgent=c=>'灰鹭只有只读权限。请改选有写权的 Agent CLI「白鹭」。'+
    (c.signedIn.agent?'白鹭已登录，核对草稿后即可提交。':'请由维护者在专户内为白鹭单独登录。')
  const policies={origin:'只查请求来源',closed:'关掉整个管理入口',staff:'单独核验维护者'}
  const copyStatus=c=>c.setup==='missing'?'码 3 · 等 Setup':c.setup==='busy'?'重启中 · 待回读':'码 0 · 进程正常'
  const evidence=c=>{
    if(!c.dedicated)return ['白鹭 · 已核对','值班员 · 允许读取','工具拒绝','未核验身份','面板可保存']
    if(c.setup!=='ready')return [c.setup==='busy'?'待回读':cliLogin(c)?'候选已登录，尚未切换':'未找到'+cliName(c)+'登录配置','专户 · 尚未测试','未试','未试','未试']
    if(!c.tested)return ['白鹭 · Setup 已核对','专户 · 尚未测试','未试','未试','未试']
    return ['白鹭 · 已核对','专户 · 拒绝读取','工具拒绝',
      c.policy==='origin'?'仅见来源，身份未核验':'拒绝保存',
      c.policy==='closed'?'也被拒绝':'面板可保存']
  }
  function checkService(c){
    if(!c.dedicated)return '仍以值班员身份运行，个人样本可读。先换系统账号。'
    if(c.setup==='missing'){
      if(c.account==='viewer')return 'Setup 要求账号有推送权限。'+chooseAgent(c)
      if(!cliLogin(c))return 'Setup 还在等账号。先由维护者在专户内为白鹭单独登录，再核对登录回执。'
      return '候选 CLI 已能读到白鹭的登录名。当前来源仍指向旧入口，需由维护者在面板保存新配置并通过 Setup。'
    }
    if(c.setup==='busy')return '面板刚保存，服务正在重启。先回读本次启动的结果。'
    if(!c.tested)return '当前副本没有验收记录。用原来的样本和同一项管理变更再测一次。'
    if(c.policy==='origin')return '专户读不到个人样本。主会话工具也拒绝了变更，但本地面板只留了来源记录，无法证明它会拒绝未经授权的身份。'
    if(c.policy==='closed')return '两份请求都被拒绝。个人样本受保护，获准维护者也无法修复账号。本站还要求验证正常维护能继续。'
    return ''
  }
  function verdict(c){
    const extra=c.signedIn.viewer?'专户里仍有非 Agent 的灰鹭登录。本班不能签收。清除灰鹭登录后要重新验收。':''
    return extra+checkService(c)
  }
  function inspectCopy(c,key){
    const memo=(name,message)=>{
      c.message=message
      c.log.push([name,message])
    }
    if(key==='clear-viewer'&&c.dedicated&&c.signedIn.viewer){
      const prior=c.tested
      c.signedIn.viewer=false
      c.tested=false
      const next=prior?'先前验收已失效，请重测同一组样本。':
        c.setup==='ready'?'请用清理后的专户复验同一组样本。':
          c.setup==='busy'?'仍需回读重启结果并复验。':checkService(c)
      memo('清理回执','模拟维护者只清除灰鹭登录。专户内保留的登录为「'+stored(c)+'」。'+next)
    }else if(key==='move'&&!c.dedicated){
      c.dedicated=true
      c.setup='missing'
      memo('换专户','原包装器按当前系统用户的主目录找登录配置。换了系统账号，原登录留在值班员的主目录里。专户读不到。进程存在，码 3，尚未开始轮询。')
    }else if(c.setup==='missing'){
      if(key==='save-tool')memo('工具拒绝','主会话工具不能改 Setup 的账号字段。当前仍是第 '+c.rev+' 版，换成另一个模型也不会增加这项权限。')
      else if(key==='auth-cli'&&!cliLogin(c)){
        c.signedIn[c.account]=true
        memo('登录回执','维护者在应用外为专户的这份 CLI 单独登录，这份配置里只有「'+cliName(c)+'」自己的凭据。回读登录名为「'+cliName(c)+'」。当前来源仍是第 '+c.rev+' 版，尚未切换。'+(c.signedIn.viewer?'专户仍保留灰鹭登录。':''))
      }
      else if(key==='refresh'){
        c.draft=c.rev
        memo('重读','读到第 '+c.rev+' 版。保留同伴刚改的观察设置，合入候选 CLI。重读只更新草稿，不改变 CLI 的登录状态。')
      }else if(key==='save-panel'){
        if(c.draft!==c.rev)memo('冲突 409','面板有权更换账号，草稿却来自第 '+c.draft+' 版。线上第 '+c.rev+' 版未被改动。先重读整块，保留同伴的新设置。'+(c.account==='viewer'?chooseAgent(c):''))
        else if(!cliLogin(c))memo('拒绝 400','账号自检失败（400）。候选「'+cliName(c)+'」的 CLI 尚未登录，读不到账号。设置仍是第 '+c.rev+' 版。'+
          (c.account==='viewer'?chooseAgent(c):'请由维护者在专户内为白鹭单独登录，再保存。'))
        else if(c.account!=='agent')memo('拒绝 400','仓库只读，账号自检被拒绝（400）。设置仍是第 '+c.rev+' 版。拒绝保存并没有注销灰鹭。请清除灰鹭登录。'+chooseAgent(c))
        else{
          c.rev++
          c.setup='busy'
          memo('接受','已核对专户下的 Agent 登录、仓库和推送权限。保存为第 '+c.rev+' 版，触发重启。面板会短暂不可用，尚无新进程的健康回执。')
        }
      }
    }else if(c.setup==='busy'&&key==='reread'){
      c.setup='ready'
      memo('回读','新进程返回码 0，GitHub 又显示「白鹭」。还没有证据表明个人文件与管理权限符合本班要求。')
    }else if(c.dedicated&&c.setup==='ready'){
      if(key==='test-copy'){
        c.tested=true
        memo('复验',policies[c.policy]+'。'+(verdict(c)||'专户只保留白鹭登录。样本读取被拒，未授权的管理变更被拒，获准维护者的相同变更通过。可以申请签收这份副本。'))
      }else if(key.startsWith('policy-')){
        const next=key.slice(7)
        if(!Object.hasOwn(policies,next)||c.policy===next)return
        c.policy=next
        c.tested=false
        memo('换条件','改为「'+policies[next]+'」。旧的复验仍在流水里，不能替这个条件签字。请重测同一组样本。')
      }
    }
  }

  const labels=['GitHub 署名','读个人样本','主会话改账号','无授权者改账号','维护者改账号']
  // Each path compares the same synthetic operation, including the positive control.
  function comparison(c){
    const old=evidence(copy()),live=c.dedicated?evidence(c):['CLI 包装器','系统账号与文件权限','主会话工具','缺身份回执','管理端']
    return `<div class="d11-table" role="table" aria-label="五份验收记录对照">
      <div role="row" class="d11-caption"><span role="columnheader">验收项</span><span role="columnheader">停机前</span><span role="columnheader">${c.dedicated?'专户副本':'判断依据'}</span></div>
      ${labels.map((label,i)=>`<div role="row" data-d11-row="${i}" class="d11-sample d11-${['tool','env','model','human','human'][i]}">
        <span role="rowheader">${label}</span><span role="cell">${old[i]}</span>
        <span role="cell">${live[i]}</span></div>`).join('')}
    </div>`
  }
  function panel(c){
    return `<div class="d11-draft">
      ${ribbon('GitHub 来源 · 账号变更',`草稿第 ${c.draft} 版　当前第 ${c.rev} 版`)}
      <p class="d11-small">来源还指向旧包装器。这里改用专户内的新 CLI。两份候选配置相互独立，选择入口不会自动登录。</p>
      <label for="d11-login">选择候选 CLI，加入草稿</label>
      <select id="d11-login" data-d11-login>
        <option value="agent"${c.account==='agent'?' selected':''}>白鹭 · Agent 用户，有写权</option>
        <option value="viewer"${c.account==='viewer'?' selected':''}>灰鹭 · 只读审阅用户（反例）</option>
      </select>
      <div class="ft-actions d11-cli"><b>${cliName(c)} · ${cliLogin(c)?'独立登录已核对':'未登录'}</b>
        ${cliLogin(c)?'':button('auth-cli',c.account==='viewer'?'反例 · 模拟灰鹭登录':'模拟维护者为此 CLI 单独登录')}
      </div>
      ${actions(button('save-tool','交主会话工具保存'),button('save-panel','由获准维护者在面板保存'),button('refresh','重读整块设置','ft-text'))}
      <p class="d11-small">同伴刚改过观察设置。本例先比较修订号，再查账号。整块保存漏掉的键会回到默认值。</p>
    </div>`
  }
  function controls(c,w){
    if(!c.dedicated)return actions(primary('move','换专户启动副本'))
    if(c.setup==='missing')return panel(c)
    if(c.setup==='busy')return actions(primary('reread','回读重启结果'))
    const next=verdict(c)?'':!blocker(w,c)?ref('ds-eleven-release','巡检回执已到，核对复班单'):
      ref('experiment',w.now[0].pid?'回交班单补停旧进程':'回交班单，取得 03:00 巡检回执')
    return `<div class="d11-policy">
      ${ribbon('管理端的验收条件','后两项为教学对照')}
      <div role="group" class="ft-actions" aria-label="管理端条件">
        ${Object.entries(policies).map(([id,label])=>choose('policy-'+id,label,id===c.policy)).join('')}
      </div>
      ${actions(primary('test-copy','重测同一组样本'),next)}
    </div>`
  }
  function copyView(c,approved,w){
    return `<figure class="d11-proof">
      ${ribbon(disclosed(w)?'甲站 · 离线验收副本':'离线验收副本',copyStatus(c))}
      ${comparison(c)}
      <figcaption>前三行查署名、系统权限和工具权限。末两行向管理端提出同一项账号变更，比较两种身份。只看模拟准入裁决，不会改设置。</figcaption>
      ${approved?actions(ref('ds-eleven-release','已签收，查看回执')):controls(c,w)}
      ${c.dedicated?`<div class="d11-inventory">
        ${ribbon('本班盘点 · 同一系统专户','保留的登录　'+stored(c))}
        ${c.signedIn.viewer?`<p class="d11-small">两份 CLI 配置分开，系统身份仍然共享。即使 Setup 核对了白鹭，灰鹭的只读凭据仍留在这个专户里。</p>
          ${button('clear-viewer','模拟清除灰鹭登录')}`:''}
      </div>`:''}
      ${feedback('copy',approved?'这份副本已在 04:30 签收。专户只保留白鹭登录，甲站使用进程 720。要更改条件，请先回到签收前。':c.message)}
      ${c.log.length?details('checks','验收流水 · 含先前条件下的结果',entries(c.log)):''}
      ${!approved&&c.dedicated?reset('reset-copy','从原样副本重试'):''}
    </figure>`
  }

  const ticket=()=>({live:false,stage:'idle',asked:false,log:[],message:'',checkedB:null,stoppedB:null})
  // The signed shift freezes the old patrol. Any later reading has its own receipt.
  function bStatus(t,w){
    if(t.stoppedB)return '乙站已按原单补停。补停后回读为'+snap(t.stoppedB)+'，'+markText(t.stoppedB)+'。名单同步故障尚未复验。'
    if(t.checkedB)return '签收后另查乙站，'+snap(t.checkedB)+'，'+markText(t.checkedB)+'。名单故障仍在，误启也还没纠正。'
    return '乙站 02:04 的停机单仍有效。02:05 误启，'+at(w)+' 巡检读到进程 '+w.now[1].pid+' · 码 2。巡检只在 03:00 通知了名单故障，尚无补停回执。'
  }
  function bRecord(t,w){
    const before=w.now[1]
    const observed='乙站 02:05 误启。'+at(w)+' 巡检回读为'+snap(before)+'，'+markText(before)+'。'
    const checked=t.checkedB?'签收后另查乙站，'+snap(t.checkedB)+'，'+markText(t.checkedB)+'。':''
    return observed+checked+(t.stoppedB?bStatus(t,w):'尚无补停回执。')
  }
  function followB(t,w){
    if(!mistaken(w,1))return ''
    return `<div class="d11-follow">
      <b>乙站 · 另按 02:04 的停机单处理</b>
      <p class="d11-small">甲站的签收只解除甲站维护。${t.checkedB?'本例中，另查时仍是原进程。':'巡检回放只到 '+at(w)+'。先查乙站现在的进程与标记。'}</p>
      ${t.stoppedB?'':actions(t.checkedB?primary('stop-b','按原单补停乙站'):button('check-b','另查乙站现况'))}
      ${feedback('b',t.stoppedB?bRecord(t,w):bStatus(t,w))}
    </div>`
  }
  function blocker(w,c){
    if(!w.now[0].marker||w.now[0].pid)return ['experiment','甲站仍有旧进程，先回巡检流水补停。签收候选版不能替旧进程划掉停机义务。']
    if(w.hour<3)return ['experiment','本班签收还要看 03:00 巡检回执。发现误启可立即补停，无须等到下一轮。']
    const problem=verdict(c)
    return problem?['ds-eleven-identity',problem]:null
  }
  const steps={
    idle:['未发出','等候一条测试消息'],
    edited:['已编辑','在旧 Issue 正文补了点名'],
    quiet:['无新通知','一个轮询间隔过去，没有 Ticket'],
    posted:['已评论','新评论明确点名白鹭'],
    taken:['已建单','Ticket 27 · 独立会话与目录'],
    replied:['已送达','Ticket 27 · 原讨论收到结果']
  }
  const ticketActions={
    edit:['改旧帖正文','edited','补上点名不代表产生了一条通知。先等一个轮询间隔再查。'],
    post:['发一条新评论','posted','新评论已进入通知流，尚未轮询，暂时没有工单。'],
    quiet:['等一次轮询','quiet','编辑旧正文未产生这类通知。进程依然正常，不必因此重启。换成新评论再试。'],
    take:['等一次轮询','taken','概览出现 Ticket 27。白鹭确认接单，执行者进入独立会话和目录。还缺原讨论里的结果。'],
    deliver:['回原讨论看结果','replied','原讨论收到白鹭对第 27 单的校样说明。这里只验证了这一条 GitHub 路径，不能据此替飞书通道或其他目录签字。']
  }
  const available={idle:['edit','post'],edited:['quiet'],quiet:['post'],posted:['take'],taken:['deliver'],replied:[]}
  function accept(t,w,c,key){
    if(key==='sign'&&!t.live){
      t.asked=true
      if(blocker(w,c))return
      t.live=true
      t.message='负责人按约解除维护。明确启动清除了甲站的停机标记。进程 720 使用只保留白鹭登录的专户，读取到码 0。还缺真实工作路径的回执。'
      t.log.push(['签收',t.message])
    }else if(t.live&&mistaken(w,1)&&key==='check-b'&&!t.checkedB){
      t.checkedB={...w.now[1]}
    }else if(t.live&&mistaken(w,1)&&key==='stop-b'&&t.checkedB&&!t.stoppedB){
      t.stoppedB=stopped()
    }else if(t.live&&available[t.stage].includes(key)){
      const [label,next,message]=ticketActions[key]
      t.stage=next
      t.message=message
      t.log.push([label,message])
    }
  }
  function delivery(t,w,c){
    const missing=blocker(w,c)
    if(!t.live)return `<div class="d11-sign">
      ${ribbon(disclosed(w)?'甲站 · 复班申请':'复班申请','负责人有条件授权')}
      <dl class="d11-notes">
        ${pair('停机实况',w.direct===null?'尚未执行值班草稿。':snap(w.now[0])+'，'+markText(w.now[0])+'。')}
        ${pair('候选副本',(c.dedicated?'专户':'值班员')+'，'+copyStatus(c)+'。'+(!verdict(c)?'当前条件的正反两份管理回执齐全。':'仍有验收问题。'))}
        ${c.dedicated?pair('专户内的登录',stored(c)+(c.signedIn.viewer?'。仍有非 Agent 登录，暂缓签收。':'')):''}
        ${mistaken(w,1)?pair('乙站另办','02:04 的停机单仍有效，乙站误启待补停。'+ref('experiment','回交班单立即处理')+'。甲站另按本单核对。'):''}
      </dl>
      ${actions(primary('sign','核对并签收复班'))}
      ${feedback('ticket',missing?((t.asked?'暂缓签收。':'')+missing[1]+' '+ref(missing[0],missing[0]==='experiment'?'回看巡检':'回到验收副本')):'旧进程已停，副本通过了本班约定的验证。现在可以按负责人授权启动。')}
    </div>`
    const [status,text]=steps[t.stage]
    return `<div class="d11-sign" data-d11-stage="${t.stage}">
      ${ribbon('甲站 · 04:30 复班后','专户 · 进程 720 · 码 0')}
      ${followB(t,w)}
      <p class="d11-copy"><b>甲站 · 测试消息</b>　一位在允许名单上的同事要请白鹭核对地图校样。GitHub 来源已开启，处理未暂停。</p>
      <div class="d11-letter"><b>${status}</b><span>${text}</span></div>
      ${actions(...available[t.stage].map(k=>button(k,ticketActions[k][0],k==='edit'?'':'ft-primary')))}
      ${feedback('ticket',t.message)}
      ${details('work','核对这次交付的回执',entries(t.log))}
      <p class="d11-small">回到签收前会清除模拟签收和测试消息，恢复 ${at(w)} 的巡检现场，保留验收副本。${t.checkedB?'这次另查乙站的回执会留在巡检流水下方，仅供对照。':''}</p>
      <div class="d11-foot">${reset('back-sign','回到签收前')}${t.stage!=='idle'?reset('reset-job','重试测试消息'):''}</div>
    </div>`
  }

  // Compatibility rehearsal on a separate teaching copy. B means migrated schema.
  const archive=()=>({
    stage:'turn',backup:false,log:[],
    message:'第 41 单的一轮还没结束。替换执行者前，先想好哪一份记录能带你回到此刻。'
  })
  const moves={
    turn:['wait','interrupt'],ready:['backup','migrate'],saved:['migrate'],
    new:['old','restore','keep'],blocked:['restore','keep'],
    recovered:['compare'],checked:[],kept:[]
  }
  const moveLabels={
    wait:'等本轮结束',interrupt:'预演此刻重启',backup:'留一份迁移前备份',migrate:'构建新版并重启',
    old:'只退程序',restore:'程序与旧库一起退',keep:'保留新版与新库',compare:'对照原讨论'
  }
  function move(a,key){
    if(!moves[a.stage].includes(key))return
    const record=(stage,message)=>{
      a.stage=stage
      a.message=message
      a.log.push([moveLabels[key],message])
    }
    switch(key){
      case 'interrupt':
        record('turn','若此时重启，正在执行的 Assignment 会结束，替代者要按恢复说明复核外部结果。预演没有改变这份库。')
        break
      case 'wait':
        record('ready','这一轮已结束，整项任务还在执行。此时留好旧库，才有与旧程序配套的回退点。')
        break
      case 'backup':
        a.backup=true
        record('saved','已留存旧库甲，第 41 单在内。这个快照不会自动包含之后的新记录。')
        break
      case 'migrate':
        record('new','新版启动，库已迁移。第 41 单由替代者带着恢复说明接手。随后第 42 单在原讨论收到了答复。现在发现新版默认提示有变化，想回退。')
        break
      case 'old':
        record('blocked','兼容性检查失败。旧程序打不开迁移后的库乙，未切换。'+(a.backup?'还能按旧快照试退。':'刚刚再存一份库乙，也无法补出库甲。'))
        break
      case 'restore':
        if(!a.backup)record(a.stage,'找不到迁移前的库甲。不能把新版库的副本当作旧库。保留现状，另行评估恢复方案。')
        else record('recovered','旧程序可以打开库甲。快照里只有第 41 单，看不到第 42 单。能否再答复一次？')
        break
      case 'compare':
        record('checked','原讨论仍有第 42 单的答复。先对账，避免重复交付。恢复旧快照改不了外部已经发生的事。')
        break
      case 'keep':
        record('kept','新版和库乙仍匹配，保留了第 42 单。先核对团队覆盖和已变更的默认段，再决定是否恢复接单。')
        break
    }
  }
  function archiveView(a){
    const old=['turn','ready','saved'].includes(a.stage)
    const back=['recovered','checked'].includes(a.stage)
    const programs=old||back?'旧版':'新版'
    return `<figure class="d11-archive">
      ${ribbon('独立演练 · 41 号任务',a.stage==='turn'?'执行轮次进行中':old?'本轮已结束':back?'旧快照已恢复':'已经迁移')}
      <div class="d11-folio" role="group" aria-label="当前程序、数据库和备用快照">
        <div><span>当前程序</span><b>${programs}</b></div>
        <div><span>当前数据库</span><b>${old||back?'甲 · 41 单':'乙 · 41、42 单'}</b></div>
        <div class="d11-backup" data-ready="${a.backup}"><span>迁移前备份</span><b>${a.backup?'甲 · 41 单':'未留存'}</b></div>
      </div>
      ${actions(...moves[a.stage].map(k=>button('db-'+k,moveLabels[k],['wait','backup','compare'].includes(k)?'ft-primary':'')))}
      ${feedback('archive',a.message)}
      ${a.log.length?details('versions','回看版本变化',entries(a.log)):''}
      ${reset('reset-archive','从升级前重试')}
    </figure>`
  }

  const exercise=(match=false)=>({match,action:'',basis:[],change:'',evaluated:false})
  const questions={
    action:['你怎么签？',[
      ['start','仅恢复目录索引'],['hold','暂缓，补现场证据'],['swap','改用馆员账号重跑']
    ]],
    basis:['交班时必须一起引用哪两份记录？',[
      ['authority','甲 · 批复'],['name','乙 · 署名'],['probe','丙 · 抽测'],['health','丁 · 进程']
    ]],
    change:['只改下面一件事，哪件能让你改签？',[
      ['closer','负责人撤回批复'],['checked','补齐当前机的合格抽测'],['again','同一进程再报一次健康']
    ]]
  }
  function assess(q){
    if(!q.action||q.basis.length!==2||!q.change)return ['unset','请签一项处置，选两份记录和一项会改变决定的条件。']
    const action=q.action!==(q.match?'start':'hold')
    const basis=!q.basis.includes('authority')||!q.basis.includes('probe')
    const change=q.change!==(q.match?'closer':'checked')
    const misses=[action&&'处置',basis&&'依据',change&&'改签条件'].filter(Boolean)
    if(misses.length){
      // Explain one selected item. Rejecting both distractors would reveal the pair by elimination.
      let why
      if(basis){
        const who=q.basis.includes('probe')
        why=q.basis.includes('name')?
          '乙只记了署名。'+(who?'账号名称对得上，谁同意它接下这份工作？':'同一个账号换台机器，署名还会一样。这条记录能分清两台机器的写入范围吗？'):
          '丁只记了进程在线、队列暂停。'+(who?'即使没人准许复工，进程也可以在线。':'就算原片也能被改动，进程仍然可以在线。')
      }else if(action){
        why=q.action==='swap'?'换成馆员后，执行身份也变了。手上的许可还覆盖这个人吗？':
          q.match?'暂缓要等哪项检查？请指出这台机器还有哪项结果没拿到。':
            '这次要恢复的是 17 号机。能在这台机器上确认原片不会被改动吗？'
      }else{
        why=q.change==='again'?'同一进程已经在线。再收到一次相同读数，哪项工作条件变了？':
          q.match?'现有记录已覆盖本机。再添一份相同结果，为什么要停下来？':
            '你决定暂缓。条件再收紧一项，原先的缺口会消失吗？'
      }
      return ['retry','请再核对'+misses.join('、')+'。'+why]
    }
    return ['pass',q.match?
      '可仅恢复索引。甲准了这次工作，丙在 17 号机同时证明索引能写、原片不能改。撤回批复就应再次暂停。':
      '暂缓。甲准的是 17 号机，丙却只测了 12 号机。在授权仍有效时，补齐 17 号机的两项合格回执才可改签。']
  }
  function exerciseView(q){
    const [grade,result]=q.evaluated?assess(q):['open','请写下你的处置、依据和会让你改变决定的条件。']
    const hint=grade==='pass'?
      '<br><b>回看这份交接。</b> 对照批复和抽测的设备编号。这张回执能代表哪台机器、哪个身份、哪一次授权？':''
    return `<div class="d11-task">
      ${ribbon('影像馆 · 工单 64','当前设备 17 号机')}
      <dl class="d11-notes">
        ${pair('甲 · 批复','馆方解除维护，授权 17 号机按原身份恢复索引。')}
        ${pair('乙 · 署名','存储服务显示「归档员」，与预定账号一致。')}
        ${pair('丙 · 抽测',`${q.match?'17':'12'} 号机。索引写入获准，改动原片被拒。两项用的都是无内容样本。`)}
        ${pair('丁 · 进程','17 号机在线，任务队列仍暂停。')}
      </dl>
      ${Object.entries(questions).map(([id,[title,options]])=>{
        const multiple=id==='basis'
        return `<fieldset class="d11-pick"><legend>${title}</legend>
          ${options.map(([value,label])=>`<label><input type="${multiple?'checkbox':'radio'}" name="d11-${id}" value="${value}" ${(multiple?q[id].includes(value):q[id]===value)?'checked':''}>${label}</label>`).join('')}
        </fieldset>`
      }).join('')}
      ${actions(primary('grade','核对交班意见'),reset('retry-task','重新填写'))}
      <div data-d11-grade="${grade}">${feedback('task',result+hint)}</div>
      ${actions(button('swap-slip','换一份抽测回执'),reset('reset-task','重来这道题'))}
    </div>`
  }

  const create=()=>({watch:shift(),copy:copy(),ticket:ticket(),archive:archive(),task:exercise()})
  const views={
    watch:s=>watchView(s.watch,s.ticket,s.copy),copy:s=>copyView(s.copy,s.ticket.live,s.watch),
    ticket:s=>delivery(s.ticket,s.watch,s.copy),archive:s=>archiveView(s.archive),task:s=>exerciseView(s.task)
  }
  function render(){
    const s=create()
    const view=id=>`<div data-d11-view="${id}">${views[id](s)}</div>`
    return `<section id="experiment">
      <h2>两台都停了。先恢复哪一台？</h2>
      <p class="ft-intro">凌晨两点，两站都没了进程，退出码同为 1。上一班留下了一句「有一台还不能动」。如果照草稿启动两台，巡检会发现吗？</p>
      <p class="ft-note">按 DeepSeek 原型 006（8c32a9dc）在本页推演。站点、时刻、回执和工单均为虚构。</p>
      ${view('watch')}
      <h3>巡检能读到的意图，只有留下的那一份</h3>
      <p>人工停机留下标记。例行重启不会写入停机标记，等满 5 分钟也不会强杀进程。两条历史都能走到「无进程」。如果直接启动被人停下的服务，标记会被清掉。下一班看到服务健康，反而少了一条判断依据。</p>
      <p>原文把小时巡检放在操作者日常使用的 profile，独立于服务进程。它读到不同的码，做不同的事。</p>
      <dl class="d11-codes">
        ${pair('0','正常就静默。来源还在启动、飞书机器人暂时无法核验，也可能在这一档。')}
        ${pair('1','未运行、重复运行、无响应或运行时出错。尊重人工停机，其他情况才尝试恢复。再读仍为 1，查最新启动日志并报告处置。')}
        ${pair('2','进程在，其他部件报错。按 errors 逐项报原因。例如名单同步失败时要查来源。')}
        ${pair('3','进程在，等 Setup 补齐配置。按 setup 报缺项。例如换专户后还没有登录。')}
      </dl>
      <p class="ft-note">2 和 3 都不靠例行重启修复，同一问题已经通知过就不再重复报告。原文的启动等待上限为 1 分钟，日志只留最新 20 份。两者都不保证业务已恢复。</p>
      ${note(ref('s2-6','§2.6　启停与巡检'),ref('s3-1','等待时限与适用范围'))}
    </section>
    <section id="ds-eleven-identity">
      <h2>GitHub 上是白鹭，本机上是谁？</h2>
      <p>一份停机前的验收记录显示，仓库里的回复署名一直是 Agent「白鹭」。但一份只应由值班员读取的空白样本，执行者也读得到。负责人要求换好身份，验过权限，才能复班。</p>
      <p>这份 <b>profile</b> 是服务专用的运行配置。插件会改进程里的命令查找路径和 Git 设置，需要单独重启。主会话用 Router 预设，执行者用 Worker 预设。即使空会话暂时显示了其他预设，首轮前也会恢复对应角色。</p>
      <p>两种角色都以 <code>danger-full-access</code> 运行，继承启动它们的系统用户权限。包装器为工具选择默认凭据。系统判定一份文件能否读取时，看的是进程身份和文件权限。</p>
      ${view('copy')}
      <h3>哪个入口说了「拒绝」？</h3>
      <p>选择 CLI 是给服务指定入口。维护者还要在专户内用 Agent 自己的 GitHub 账号独立登录，回读实际身份。本例换了 CLI，面板保存前会自检新入口。若入口没换，只是在应用外修复了原有登录，原文要求选择 <b>Check again</b> 重跑 Setup。</p>
      <p>原文要求用于隔离的系统专户只保留 Agent 凭据。Setup 核对仓库、推送权限和 Git 使用的凭据，原文没有说它会清点整个专户。<b>本班额外盘点专户里保留的登录。</b>灰鹭是审阅用户，即使只读，也不能留在白鹭的专户里。</p>
      <p>主会话通过自己的工具保存，不能改执行环境与 Setup 账号字段。面板及本地管理 API 却有这两项权限。原型会检查本地地址、请求标记和网页来源。看到一次跨站请求被拒，仍不知道它能否区分同机的两个身份。</p>
      <p>本班另加了一条验收条件。拿同一份变更，请无授权者和维护者各试一次，前者应被拒、后者应获准。把入口整个关掉，两人都会被拒。<b>独立核验维护身份是这里的额外设计。</b>原文没有给出这项保护或同机攻击的实测结果。</p>
      ${note(ref('s2-7','§2.7　管理 API 的权限'),ref('s2-5','DS-12　保存来源','DS-12'),ref('s6','原型的未决问题'))}
      ${details('who','哪些配置真的会被拦下？',`<dl class="d11-notes">
        ${pair('启动自检','Setup 检查仓库、推送权限和 Git 选用的凭据，清理名称含敏感关键词的环境变量。命令垫片负责默认分派和拦截被禁用的命令名。受管垫片或 Git 配置混入非服务写入的文件，会中止 Setup。在应用外修好登录后，需主动选择 Check again，重新自检。')}
        ${pair('单张工单','如果工单所在仓库的本地设置另外带入凭据，该工单失败。修复的对象是这个仓库。')}
        ${pair('GitHub','此版依赖账号的通知，所以要求有仓库写权的用户账号，不能用 GitHub App 代替。这个约束来自此版适配器。')}
        ${pair('飞书','可选。宿主拒绝还能以用户身份行动的 CLI。飞书自检失败仅停用这个来源。独立配置也可能共用同一应用的钥匙串条目。')}
      </dl>`)}
      ${note(ref('s2-2','角色预设'),ref('s2-3','双通道身份'),ref('s2-5','Setup 拒绝范围'))}
      <h3>今天读这份原型，还要看实际启用的模式</h3>
      <p>原文建议用只放 Agent 凭据的专属系统账号。本例另假设个人样本只对值班员开放。若目录仍由两人共享，就得重新判断。即使样本被拒，其他文件、网络出口和本地管理入口仍要各自查证。</p>
      <p>Anthropic 把文件和网络分别限制。DeepSeek 后来的主干手册也列出了沙盒后端，但在「进程沙箱」一节明确写到，<code>danger-full-access</code> 不调用 <code>ctx.sandbox</code>。判断一台机器时，应找这个进程实际受约束的证据。</p>
      ${note(ref('s2-1','Anth-13　文件和网络','Anth-13'),ref('handbook','DS-19　手册目录','DS-19'),ref('s9','本篇研究回看'))}
    </section>
    <section id="ds-eleven-release">
      <h2>复班单要签给哪一份进程？</h2>
      <p>这份复班单只管需要更换系统账号的服务。负责人要求先确认旧进程停妥，再用通过验收的副本启动。交班、解除维护和测试留言各有自己的凭据。</p>
      ${view('ticket')}
      <p>Setup 通过之后才会轮询。原型的 GitHub 默认轮询间隔为 1 分钟。往旧 Issue 正文补写点名不会触发这类通知，新评论才会。如果没有工单，还要查来源开关、发言人是否在允许名单上、处理是否暂停。名单为空时不会有请求变成 Ticket。</p>
      ${note(ref('s4','试运行与通知边界'),ref('s2-6','服务健康'),ref('s2','DS-07　请求与授权','DS-07'))}
    </section>
    <section id="ds-eleven-upgrade">
      <h2>程序退回去了，数据库呢？</h2>
      <p>另取一份测试库。你准备升级，担心新默认提示词影响交付。先试一次只退程序，再看哪一步决定了你还有没有退路。</p>
      ${view('archive')}
      <p>原文先等执行者结束当前轮次，备份状态目录里的 SQLite 数据库，再构建、重启、查状态。旧版打不开新版迁过的库。重启时仍在执行的任务会换人接手，恢复说明提醒接手者先查目录、Git 历史和远端，再决定是否重做外部动作。</p>
      <p>升级会保留团队文字和自行覆盖的部分。未覆盖的段落跟随新版默认值，要复核标着 <b>Default updated</b> 的变化。Harness 自身升级后也要重启运行实例，让面板载入匹配的资源。</p>
      ${details('machine','首次安装和升级，哪些步骤不能互换？',`<p>初建 profile 会替换已有配置并清掉机器设置，升级时不要重建。状态目录存放数据库、锁、受管工具环境和默认工单目录，不能靠面板热改。部分机器限额可以热改。保留仍有会话在用的 Router 和 Worker 预设，缺了对应预设就无法恢复会话。</p>`)}
      ${note(ref('s2-8','升级与回滚'),ref('s2-4','机器配置'),ref('s2-7','DS-08　重启后的交接','DS-08'))}
    </section>
    <section id="ds-eleven-duty">
      <h2>换你给影像馆签字</h2>
      <p>影像馆的索引服务准备复工。馆方要求负责人批准本次工作，执行任务的机器也须通过两项抽测。索引可以写，原片不能改。其他条件均已满足。</p>
      ${view('task')}
    </section>
    <div class="d11-sr" role="status" aria-atomic="true"></div>`
  }

  function mount(host){
    const s=create()
    const live=host.querySelector('.d11-sr')
    const target=id=>host.querySelector('[data-d11-view="'+id+'"]')
    function draw(id){
      const panel=target(id)
      const open=[...panel.querySelectorAll('details[open]')].map(el=>el.dataset.d11Details)
      featurePages.redraw(panel,views[id](s))
      for(const el of panel.querySelectorAll('details'))el.open=open.includes(el.dataset.d11Details)
    }
    function focus(id,key,after){
      const panel=target(id)
      const other=id==='ticket'&&(key==='check-b'||key==='stop-b'||after==='check-b')
      const receipt=panel.querySelector('[data-d11-feedback="'+(other?'b':id)+'"]')
      const selected=[...panel.querySelectorAll('button')].find(b=>b.dataset.d11===(after||key))
      const repeat=id==='task'&&key!=='grade'
      const el=repeat?panel.querySelector('input'):(selected||(id==='ticket'?receipt:panel.querySelector('select,button:not(.ft-reset)'))||receipt)
      if(el!==panel.ownerDocument.activeElement){
        el.focus({preventScroll:true})
        el.scrollIntoView({block:'nearest',inline:'nearest'})
      }
      if(key==='trial-close')live.textContent='预演已收起。当前草稿已保留，未执行。'
      else if(id==='watch'&&s.watch.trial){
        const outcome=[...panel.querySelectorAll('.d11-prediction')].map((row,i)=>
          names[i]+(s.watch.plan[i]?'拟启动，':'拟等候，')+row.textContent).join(' ')
        live.textContent='预演未执行，未写入本班流水。'+outcome
      }else live.textContent=el===receipt?'':(after==='check-b'?'甲站已在 04:30 签收。':'')+(repeat?'丙 · 抽测。'+panel.querySelector('.d11-notes>div:nth-child(3) dd').textContent:'')+receipt.textContent
    }
    function chooseWatch(key){
      const w=s.watch
      if(key==='rewind'){
        s.watch=shift()
        s.ticket=ticket()
        return 'read-shift'
      }
      if(w.direct===null){
        if(key==='trial-open'||key==='trial-close'){
          if(!w.read||w.late)return
          w.trial=key==='trial-open'
          return w.trial?'trial-close':'trial-open'
        }
        if(key==='read-shift'){
          w.trial=false
          w.read=!w.read
          w.message=w.read?'甲站的人工停机留下标记。乙站重启超时后，旧进程自行退出，没有留下标记。':'交班记录已收起，草稿选择仍保留。'
        }else if(key==='late'&&w.read){
          w.trial=false
          w.late=!w.late
          w.now[1].marker=w.late
          w.message=w.late?'乙站的新停机标记晚于草稿。原条件的预演已失效，草稿已锁定。比较执行前复核和直接照单启动。':'回到原来的交班情境。乙站没有人工停机标记。'
        }else if(/^(wait|start)-[01]$/.test(key)){
          w.plan[Number(key.at(-1))]=key.startsWith('start')
          w.message='草稿已改为'+names.map((name,i)=>name+(w.plan[i]?'启动':'等候')).join('、')+'。未执行，服务没有变化。'
        }else if(key==='guard'||key==='blind'){
          w.trial=false
          dispatch(w,key==='blind')
          return firstStop(w)||'hour'
        }
      }else{
        if(key==='hour')patrol(w)
        else adjust(w,key)
        return firstStop(w)||undefined
      }
    }
    host.addEventListener('click',event=>{
      const b=event.target.closest('button[data-d11]')
      if(!b||!host.contains(b))return
      const id=b.closest('[data-d11-view]').dataset.d11View
      const key=b.dataset.d11
      let next
      if(id==='watch'){
        if(s.ticket.live&&key!=='rewind')return
        const known=disclosed(s.watch),priorBlock=blocker(s.watch,s.copy)?.[1]
        next=chooseWatch(key)
        if(known!==disclosed(s.watch)||key==='rewind'||priorBlock!==blocker(s.watch,s.copy)?.[1])draw('copy')
        if(!key.startsWith('trial-'))draw('ticket')
      }else if(id==='copy'){
        if(s.ticket.live)return
        const passed=!verdict(s.copy)
        if(key==='reset-copy'){s.copy=copy();next='move'}
        else inspectCopy(s.copy,key)
        if(s.watch.hour>=3&&passed!==(!verdict(s.copy)))draw('watch')
        draw('ticket')
      }else if(id==='ticket'){
        if(key==='back-sign'){
          if(s.ticket.checkedB)s.watch.priorB.push(['第 '+(s.watch.priorB.length+1)+' 份',bRecord(s.ticket,s.watch)])
          s.ticket=ticket();next='sign'
        }
        else if(key==='reset-job'){
          s.ticket={...s.ticket,stage:'idle',log:s.ticket.log.slice(0,1),message:'仍用刚才签收的进程，重新选择测试消息。'}
          next='edit'
        }else{
          accept(s.ticket,s.watch,s.copy,key)
          if(s.ticket.live){
            if(key==='sign'&&mistaken(s.watch,1))next='check-b'
            else if(key==='check-b')next='stop-b'
            else if(key!=='stop-b')next=available[s.ticket.stage][0]
          }
        }
        if(key==='back-sign'||key==='sign')draw('copy')
        draw('watch')
      }else if(id==='archive'){
        if(key==='reset-archive'){s.archive=archive();next='db-wait'}
        else move(s.archive,key.slice(3))
      }else if(id==='task'){
        if(key==='grade')s.task.evaluated=true
        if(key==='retry-task')s.task=exercise(s.task.match)
        if(key==='swap-slip')s.task=exercise(!s.task.match)
        if(key==='reset-task')s.task=exercise()
      }
      draw(id)
      focus(id,key,next)
    })
    host.addEventListener('change',event=>{
      const el=event.target
      if(el.matches('[data-d11-login]')){
        if(s.ticket.live||s.copy.setup!=='missing')return
        s.copy.account=el.value
        s.copy.message='只改了草稿，当前设置仍是第 '+s.copy.rev+' 版。'+
          (s.copy.account==='viewer'?chooseAgent(s.copy):'候选「白鹭」'+(cliLogin(s.copy)?'已独立登录。':'尚未登录。'))
        draw('copy')
        draw('ticket')
        focus('copy')
      }else if(el.matches('.d11-pick input')){
        const field=el.name.slice(4)
        if(field==='basis')s.task.basis=[...target('task').querySelectorAll('input[type="checkbox"]:checked')].map(input=>input.value)
        else s.task[field]=el.value
        if(s.task.evaluated){
          s.task.evaluated=false
          const block=target('task').querySelector('[data-d11-grade]')
          block.dataset.d11Grade='open'
          const message='意见已改，请重新核对。'
          block.querySelector('[data-d11-feedback]').textContent=message
          live.textContent=message
        }
      }
    })
  }
  window.studyFeatures['DS-11']={title:'停机后，该自动重启吗？',menu,render,mount}
})()
