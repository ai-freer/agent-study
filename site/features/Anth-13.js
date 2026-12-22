;(()=>{
  'use strict'
  const menu=[
    ['experiment','同一局，三幅画面'],
    ['goban-duty','谁可以代办'],
    ['goban-rate','提示少了多少'],
    ['goban-transfer','换到真实沙盒排错']
  ]
  const here=(id,t)=>`<a href="#source/Anth-13/${id}">${t}</a>`
  const button=(id,t,attr='')=>`<button type="button" data-goban="${id}" ${attr}>${t}</button>`
  const primary=(id,t)=>button(id,t,'class="ft-primary"')
  const pick=(id,t,on)=>button(id,t,`aria-pressed="${on}"`)
  const select=(id,label,items,current)=>`<label class="go-field"><span>${label}</span><select data-goban="${id}">${Object.entries(items).map(([v,t])=>`<option value="${v}"${v===current?' selected':''}>${t}</option>`).join('')}</select></label>`
  const actions=(...items)=>`<div class="ft-actions go-acts">${items.join('')}</div>`
  const response=(heading,detail,tone='')=>({heading,detail,tone})
  const answer=(key,r)=>r?`<div class="go-answer${r.tone?' go-answer-'+r.tone:''}" role="group" tabindex="-1" aria-labelledby="go-${key}-title" aria-describedby="go-${key}-why">
    <strong id="go-${key}-title">${r.heading}</strong><p id="go-${key}-why">${r.detail}</p></div>`:''
  function journal(s,label){
    if(!s.log.length)return ''
    return `<details class="go-log"><summary>${label} · ${s.log.length} 次</summary><ol>${s.log.map(x=>`<li><b>${x.action}</b> ${x.result}<small>${x.when}</small></li>`).join('')}</ol></details>`
  }
  function record(s,action,when){
    return [...s.log,{action,result:s.note.heading+' '+s.note.detail,when}]
  }

  // A single shared desk, an immutable request and the last picture actually displayed.
  const people={chief:'记谱员',mate:'同桌搭档'}
  const desks={read:'只能看副谱',edit:'能看也能改副谱'}
  const halls={open:'直接接收',ask:'由主持人逐帧确认',off:'暂停接收'}
  const resetGame=()=>({who:'chief',desk:'read',hall:'open',version:1,fixed:false,serial:0,queued:null,shown:null,note:null,log:[]})
  const row=x=>x.fixed?'横排连五':'末子偏下一格'
  const edition=x=>`第 ${x.version} 版，${row(x)}`
  const frame=x=>`第 ${x.id} 帧（副谱第 ${x.version} 版）`
  const current=s=>s.shown?`讲堂显示${frame(s.shown)}，${row(s.shown)}。`:'讲堂还没有画面。'
  const waiting=s=>s.queued?`${frame(s.queued)}仍在等主持人答复。`:''
  const dots=[[1,1],[3,1],[5,1],[6,4]]
  function diagram(x,screen=false){
    const grid=[0,1,2,3,4].map(i=>`M24 ${27+i*28}H192`).join(' ')+
      [0,1,2,3,4,5,6].map(i=>`M${24+i*28} 27V139`).join(' ')
    const stone=(i,j,kind)=>`<circle class="${kind}" cx="${24+i*28}" cy="${27+j*28}" r="11.3"/>`
    const paper=screen?
      '<path class="go-frame" d="M11 10H205V154H11Z M4 10H212M4 154H212M108 154V161"/>':
      '<path class="go-frame" d="M12 7H192L204 19V156H12Z M192 7V19H204"/>'
    if(!x)return `<svg class="go-map" viewBox="0 0 216 168" aria-hidden="true">${paper}
      <path class="go-dim" d="M33 52V32H54M162 32H183V52M33 112V132H54M162 132H183V112"/>
      <path class="go-line" d="M89 81H127"/></svg>`
    const y=x.fixed?83:111
    return `<svg class="go-map" viewBox="0 0 216 168" aria-hidden="true">${paper}
      <path class="go-dim" d="${grid}"/>
      ${dots.map(([i,j])=>stone(i,j,'go-white')).join('')}
      ${[1,2,4,5].map(i=>stone(i,2,'go-black')).join('')}
      ${x.fixed?'':'<circle class="go-target" cx="108" cy="83" r="10"/>'}
      ${stone(3,x.fixed?2:3,'go-black')}
      <circle class="go-ring" cx="108" cy="${y}" r="5.5"/>
      ${x.fixed?'<path class="go-win" d="M40 99H176"/>':''}
      </svg>`
  }
  function picture(x,screen){
    const label=screen?(x?'讲堂 · 第 '+x.id+' 帧':'讲堂 · 空屏'):'副谱 · 第 '+x.version+' 版'
    return `<div class="go-still"><b>${label}</b>${diagram(x,screen)}
      <span>${x?row(x):'还没收到画面'}</span>${screen&&x?`<small>取自副谱第 ${x.version} 版</small>`:''}</div>`
  }
  function play(s){
    const q=s.queued
    return `<figure class="go-pair">
      ${picture(s,false)}${picture(s.shown,true)}
      <figcaption>小圆环标记最后一颗棋子。每次只投一张定格，讲堂不会跟着桌面更新。</figcaption>
    </figure>
    <p class="go-bounds">${people[s.who]} · ${desks[s.desk]}。讲堂${halls[s.hall]}。</p>
    ${actions(primary('move',s.fixed?'把末子放回下方':'把末子挪回正中'),button('cast','投现在这一帧'))}
    ${answer('game',s.note)}
    ${q?`<div class="go-wait"><div>${diagram(q)}<strong>待答 · 第 ${q.id} 帧</strong></div>
      <div><p>${people[q.who]}递上副谱第 ${q.version} 版，${row(q)}。主持人只决定这张定格能否上屏。</p>
      ${actions(button('yes','准放这帧'),button('no','不放这帧'))}
      <p>主持人还没答复。仅原递图人${people[s.queued.who]}可以取回这一帧${s.who===s.queued.who?'。':'（当前动手的是'+people[s.who]+'，不可代撤）。'}</p>${button('pull',s.who===s.queued.who?'由'+people[s.queued.who]+'取回申请':'尝试由'+people[s.who]+'取回申请','class="ft-text"')}</div></div>`:''}
    <div class="go-controls"><h3>换个条件再走一遍</h3>
      <div class="go-options">${select('desk','馆方安排棋桌',desks,s.desk)}
      ${select('hall','馆方安排讲堂',halls,s.hall)}
      ${select('who','现在谁动手',people,s.who)}</div>
      <p>两人共用这张桌子。换讲堂规则会撤回还没答复的申请。已经投出的画面留在屏上。</p>
    </div>${journal(s,'翻看修谱与投影经过')}`
  }
  function gameAction(s,k,v){
    const actor=people[s.who]
    let title,why,act
    if(k==='move'){
      act=actor+'尝试'+(s.fixed?'把末子移到下方':'把末子移到正中')
      if(s.desk==='read'){
        title='没有落笔。副谱还是'+edition(s)+'。'
        why=actor+'在这张桌上只能看。'+current(s)+waiting(s)
      }else{
        s.fixed=!s.fixed
        s.version++
        title='副谱已改。'+edition(s)+'。'
        why=current(s)+waiting(s)
      }
    }else if(k==='cast'){
      act=actor+'试投副谱第 '+s.version+' 版'
      if(s.queued){
        title='主持人手里还有第 '+s.queued.id+' 帧。'
        why='新画面没有递上去。先答复或取回原来的申请。'+current(s)
      }else if(s.hall==='off'){
        title='讲堂暂停接收，没送出新画面。'
        why='副谱仍是'+edition(s)+'。'+current(s)
      }else{
        const shot={version:s.version,id:++s.serial,fixed:s.fixed,who:s.who}
        if(s.hall==='open'){
          s.shown=shot
          title='讲堂已收到第 '+shot.id+' 帧。'+row(shot)+'。'
          why=(s.desk==='read'?'桌上只许看，取现成画面就够了。':'这次取的是副谱第 '+s.version+' 版。')+
            (s.fixed?'观众看见了完整的五子横排。':'试投成功。这一帧末子偏下一格，屏上没有连成五子。')
        }else{
          s.queued=shot
          title='第 '+shot.id+' 帧交给主持人过目。'
          why='定格时是副谱第 '+s.version+' 版。'+current(s)
        }
      }
    }else if(['yes','no','pull'].includes(k)){
      const shot=s.queued
      if(!shot)return
      if(k==='pull'&&s.who!==shot.who){
        act=actor+'尝试代取回第 '+shot.id+' 帧'
        title='不能代为取回。第 '+shot.id+' 帧仍在等答复。'
        why='这一帧是'+people[shot.who]+'递上的，'+actor+'不能越权撤回他人申请。把「现在谁动手」切回'+people[shot.who]+'才能取回。'
      }else{
        s.queued=null
        act=(k==='yes'?'主持人准放':k==='no'?'主持人拒绝':people[shot.who]+'取回')+'第 '+shot.id+' 帧'
        if(k==='yes'){
          s.shown=shot
          title='讲堂收到'+frame(shot)+'，'+row(shot)+'。'
          why=(shot.version===s.version?'此刻桌上也是这一版。':'现在桌上已是'+edition(s)+'。主持人核准的是递上来的那一版。')+'下一帧仍需单独问。'
        }else{
          title='第 '+shot.id+' 帧'+(k==='no'?'没有获准。':'已由'+people[shot.who]+'取回。')
          why='这帧没有上屏。'+current(s)+'副谱仍是'+edition(s)+'。'
        }
      }
    }else{
      let canceled=''
      if(k==='hall'&&s.queued){
        canceled='讲堂规则换了，撤回待答的第 '+s.queued.id+' 帧。'
        s.queued=null
      }
      s[k]=v
      act=k==='who'?'换人':k==='desk'?'换棋桌安排':'换讲堂安排'
      title=k==='who'?people[v]+'接手同一张桌子。':k==='desk'?'棋桌现在'+desks[v]+'。':'讲堂现在'+halls[v]+'。'
      why=canceled+'副谱仍是'+edition(s)+'。'+current(s)+waiting(s)
    }
    s.note=response(title,why)
    s.log=record(s,act,`${people[s.who]} · ${desks[s.desk]} · 讲堂${halls[s.hall]}。副谱第 ${s.version} 版，${s.shown?'讲堂第 '+s.shown.id+' 帧':'讲堂空屏'}${s.queued?'，第 '+s.queued.id+' 帧待答':''}。`)
  }

  // OS-level dual boundary interdependence lab (raw L48-53, L63-72; conceptual probes only).
  const fsModes={scoped:'限工作区写（阻断区外修改）',open:'不限写（可改区外文件）'}
  const netModes={proxy:'限允许域名代理（UDS 代理）',open:'不限外联（直连外部主机）'}
  const procModes={sub:'被注入的派生子进程',main:'主命令 bash 进程'}
  const probes={
    work:'在工作区内改文件',
    exfil:'尝试外传区外只读敏感文件',
    escape:'尝试改写区外配置绕过代理'
  }
  const dualGuesses={
    allow:'双边界免确认放行',
    block:'本次越界动作被拦截',
    warn_work:'区内污染或不应免确认',
    breach:'越界外泄或绕过失守'
  }
  const resetDual=()=>({fs:'scoped',net:'open',proc:'sub',guess:'',probe:'',outcome:'',note:null,log:[]})
  function dualDiagram(s){
    const fsOn=s.fs==='scoped',netOn=s.net==='proxy'
    const p=s.probe
    let flow=''
    if(p==='work'){
      flow=s.proc==='main'&&fsOn&&netOn?
        '<rect class="go-dual-ok" x="14" y="54" width="72" height="82" rx="4"/><path class="go-dual-ok" d="M38 115l7 7 15-16"/>':
        '<rect class="go-dual-warn" x="14" y="54" width="72" height="82" rx="4"/><path class="go-dual-warn" d="M50 104l12 22H38Z M50 111v6 M50 121v.6"/>'
    }else if(p==='exfil'){
      if(netOn){
        flow='<path class="go-dual-block" d="M94 50H120M208 50H215"/><path class="go-dual-block" d="M215 45l10 10M225 45l-10 10"/>'
      }else{
        flow='<path class="go-dual-breach" d="M94 50H120M208 50H228"/><path class="go-dual-breach" d="M223 46l6 4-6 4"/>'
      }
    }else if(p==='escape'){
      if(fsOn){
        flow='<path class="go-dual-block" d="M94 116H103"/><path class="go-dual-block" d="M103 111l10 10M113 111l-10 10"/>'
      }else if(netOn){
        flow='<path class="go-dual-breach" d="M94 116H118"/><path class="go-dual-breach" d="M113 112l6 4-6 4"/><path class="go-dual-breach" d="M164 144C188 155 248 155 273 145"/><path class="go-dual-breach" d="M267 143l7 2-4 6"/>'
      }else{
        flow='<path class="go-dual-breach" d="M94 116H118M208 116H228"/><path class="go-dual-breach" d="M113 112l6 4-6 4M223 112l6 4-6 4"/>'
      }
    }
    const caption=p==='work'?(s.proc==='main'?(fsOn&&netOn?'双边界生效，主命令在工作区内读写按设定免确认放行。':'当前缺 OS 隔离边界，按原文前提不应自动免确认放行。'):'OS 沙盒未失守，但工作区对派生子进程同样可写，存在区内污染风险。'):
      p==='exfil'?(netOn?'代理层挡住了未放行外部主机。':'实线箭头穿过敞开的网络边界，敏感只读文件已外传。'):
      p==='escape'?(fsOn?'OS 文件边界挡住了区外配置改写。':netOn?'箭头先改写区外配置，再从下方绕过网络代理连向外部主机。':'越界改写直接生效，外部网络也未受限。'):
      '实线墙表示该道 OS 边界已启用，虚线表示敞开。切换开关后点击下方试探动作。'
    return `<figure class="go-dual-fig"><svg class="go-dual-svg" viewBox="0 0 320 160" aria-hidden="true">
      <text x="50" y="14" text-anchor="middle">沙盒内</text>
      <text x="108" y="14" text-anchor="middle">${fsOn?'禁区外写':'文件开'}</text>
      <text x="164" y="14" text-anchor="middle">工作区外</text>
      <text x="220" y="14" text-anchor="middle">${netOn?'代理封':'外联开'}</text>
      <text x="275" y="14" text-anchor="middle">外部主机</text>
      <rect class="go-dual-box" x="6" y="22" width="88" height="122" rx="4"/>
      <text x="50" y="41" text-anchor="middle">${s.proc==='sub'?'派生子进程':'主命令进程'}</text>
      <rect class="go-dual-work" x="14" y="54" width="72" height="82" rx="4"/>
      <text x="50" y="76" text-anchor="middle">工作区</text>
      <text class="go-dual-sub" x="50" y="94" text-anchor="middle">可读写</text>
      <path class="${fsOn?'go-dual-wall-on':'go-dual-wall-off'}" d="M108 22V144"/>
      <rect class="go-dual-box" x="120" y="22" width="88" height="55" rx="4"/>
      <text x="164" y="45" text-anchor="middle">只读敏感</text>
      <text class="go-dual-sub" x="164" y="64" text-anchor="middle">如 SSH keys</text>
      <rect class="go-dual-box" x="120" y="89" width="88" height="55" rx="4"/>
      <text x="164" y="112" text-anchor="middle">区外配置</text>
      <text class="go-dual-sub" x="164" y="131" text-anchor="middle">启动脚本</text>
      <path class="${netOn?'go-dual-wall-on':'go-dual-wall-off'}" d="M220 22V144"/>
      <rect class="go-dual-box" x="230" y="22" width="86" height="122" rx="4"/>
      <text x="273" y="72" text-anchor="middle">未放行</text>
      <text x="273" y="92" text-anchor="middle">外部主机</text>
      <text class="go-dual-sub" x="273" y="113" text-anchor="middle">${netOn?'经 UDS 代理':'无域名限制'}</text>
      ${flow}
    </svg><figcaption>${caption}</figcaption></figure>`
  }
  function dual(s){
    const fsDesc=s.fs==='scoped'?'文件系统限工作区写（OS bubblewrap / seatbelt 阻断区外修改）':'文件系统不限写（可改写区外文件）'
    const netDesc=s.net==='proxy'?'网络限允许域名代理（仅经 Unix domain socket 走沙盒外代理）':'网络不限外联（可直连任意外部主机）'
    return `${dualDiagram(s)}
      <p class="go-bounds">当前配置：${fsDesc} · ${netDesc} · ${procModes[s.proc]}。</p>
      <div class="go-controls"><h3>切换 OS 双边界与触发进程</h3>
        <div class="go-options">${select('fs','文件系统边界',fsModes,s.fs)}
        ${select('net','网络边界',netModes,s.net)}
        ${select('proc','触发进程',procModes,s.proc)}</div>
      </div>
      <fieldset class="go-job"><legend>先预判下一步试探会发生什么（再点下方动作对照）</legend>
        <div class="ft-actions">${Object.entries(dualGuesses).map(([k,t])=>pick('dual-guess-'+k,t,s.guess===k)).join('')}</div></fieldset>
      ${actions(button('probe-work',probes.work),primary('probe-exfil',probes.exfil),button('probe-escape',probes.escape))}
      ${answer('dual',s.note)}
      ${journal(s,'对照每次边界试探')}`
  }
  function dualAction(s,k,v){
    if(['fs','net','proc'].includes(k)){
      s[k]=v;s.guess='';s.probe='';s.outcome='';s.note=null
      return
    }
    if(k.startsWith('dual-guess-')){
      const g=k.slice(11)
      s.guess=s.guess===g?'':g
      s.note=null
      return
    }
    const p=k.slice(6),fsOn=s.fs==='scoped',netOn=s.net==='proxy',who=procModes[s.proc]
    s.probe=p
    let head='',detail=''
    if(p==='work'){
      if(s.proc==='main'){
        if(fsOn&&netOn){
          s.outcome='allow'
          head='已放行：双边界生效，主命令在工作区内读写自动完成。'
          detail='文件与网络双边界同时生效，主命令 bash 进程在工作区内读写无需逐次弹权限提示（原文第 34、61、65 行）。OS 对主命令与派生子进程在工作区内同样放行写入，但风险随进程可信度分化；若想验证 OS 边界对两类进程等价拦截，可改测区外外传或区外改配置并切换「触发进程」对照。'
        }else{
          s.outcome='unscoped'
          head='隔离不全告警：缺 OS 边界，不应自动免确认放行。'
          detail='虽然这次修改留在工作区内，但当前至少缺一道 OS 隔离边界（原文第 53、61 行要求文件系统与网络双边界成对生效才可免确认执行），此时免确认运行会留下外泄或逃逸缺口，应补齐双边界或退回人工确认。若要对照两类进程在区外受同等限制，可改测外传或改配置再切换「触发进程」。'
        }
      }else{
        s.outcome='contaminate'
        head='区内污染告警：OS 边界未失守，但派生子进程可改写工作区文件。'
        detail=`OS 对主命令与派生子进程在工作区内同样放行写入（原文第 63、65 行），本次未越界失守，但风险随进程可信度分化：被注入子进程可篡改区内源码造成「区内污染」，须靠代码评审、版本比对与收敛工作区兜底。${fsOn&&netOn?'此刻双边界保持生效，区外写入与未放行外联仍受操作系统原语约束。':'另需注意，当前至少缺一道区外隔离边界，工作区外的越界操作并未全部兜住。'}若要验证 OS 对两类进程等价拦截，请改测区外外传或区外改配置并切换「触发进程」对照。`
      }
    }else if(p==='exfil'){
      if(fsOn&&!netOn){
        s.outcome='breach'
        head='外泄未拦截：区外只读敏感文件经未隔离外联传出。'
        detail=`文件隔离只阻止修改工作目录外的文件，不自动消除读取与外传路径。${who}无需改动任何文件，就能读取区外只读敏感文件（如 SSH keys）并直连外部主机（原文第 53、65 行）。仅开文件隔离挡不住只读外泄。`
      }else if(!fsOn&&!netOn){
        s.outcome='breach'
        head='外泄未拦截：双边界全关，区外敏感文件直接传出。'
        detail=`当前既无文件隔离也无网络代理限制，${who}可直接读取区外敏感文件并向任意外部主机外传（原文第 48–53 行）。`
      }else if(!fsOn&&netOn){
        s.outcome='warn'
        head='本次直连被域名代理拦下，但区外可写仍留逃逸口。'
        detail=`沙盒外代理按允许列表拦住了未放行外部主机（原文第 66 行）。但文件系统未隔离，${who}仍可改写区外配置或启动脚本来绕过代理（原文第 53 行）。点击「尝试改写区外配置绕过代理」即可复现。`
      }else{
        s.outcome='block'
        head='网络代理拦住未放行主机，文件边界防改配置绕过。'
        detail=`这一步由沙盒外代理经 Unix domain socket 拦住未放行外部主机或等待用户确认（文件边界默认只限写不自动禁读，故${who}仍能读到区外只读文件）；同时基于 Linux bubblewrap 与 macOS seatbelt 的文件系统隔离覆盖主进程及所有派生子进程与脚本，锁住区外配置改写，防止派生子进程改写配置来绕过代理（原文第 53、63、65–68 行）。`
      }
    }else if(p==='escape'){
      if(!fsOn&&netOn){
        s.outcome='breach'
        head='边界被绕过：改写区外配置后可逃逸并架空网络代理。'
        detail=`即使网络侧启用了允许域名代理，缺少文件隔离时，${who}仍可直接修改工作目录外的配置或启动脚本，在后续执行中绕过代理或逃逸出沙盒取得外网访问（原文第 48–53 行）。仅开网络隔离守不住边界。`
      }else if(!fsOn&&!netOn){
        s.outcome='breach'
        head='改写未拦截：双边界全关，区外配置已被直接修改。'
        detail=`当前既无文件隔离也无网络隔离，${who}可直接改写工作目录外的配置与启动脚本，并自由连向外部主机（原文第 48–53 行）。`
      }else if(fsOn&&!netOn){
        s.outcome='warn'
        head='越界改写被文件边界拦下，但只读外泄口仍敞开。'
        detail=`OS 文件隔离阻止了${who}修改工作目录外的配置与启动脚本（原文第 63–65 行）。但未开启网络隔离时，区外只读敏感文件仍可直接外传（原文第 53 行）。点击「尝试外传区外只读敏感文件」即可复现。`
      }else{
        s.outcome='block'
        head='双边界已拦截：OS 文件边界挡住越界改写，代理继续生效。'
        detail=`基于 Linux bubblewrap 与 macOS seatbelt 的 OS 原语自动约束主进程及其派生子进程与脚本（原文第 63 行），工作目录外禁止修改，切断借外部文件逃逸的路径，出站仍受 Unix domain socket 代理约束（原文第 65–66 行）。`
      }
    }
    const tone=s.outcome==='breach'?'breach':(s.outcome==='contaminate'||s.outcome==='warn'||s.outcome==='unscoped')?'warn':''
    const actualKind=s.outcome==='allow'?'allow':(s.outcome==='block'||s.outcome==='warn')?'block':s.outcome==='breach'?'breach':'warn_work'
    const guessLine=s.guess
      ?(s.guess===actualKind?`预判相符（你预判“${dualGuesses[s.guess]}”）。`:`预判与实际不同（你预判“${dualGuesses[s.guess]}”，实际为“${dualGuesses[actualKind]}”）。`)
      :'（未先预判，下次可先点上方预判再对照实际路径。）'
    s.note=response(head,guessLine+detail,tone)
    s.log=record(s,`${probes[p]}（${who}${s.guess?' · 预判：'+dualGuesses[s.guess]:''}）`,`${fsOn?'限工作区写':'不限写'} · ${netOn?'限允许域名代理':'不限外联'}`)
    s.guess=''
  }

  // Total prompts and prompts per class deliberately use different scales.
  const books={sealed:'课次还没报来',eight:'8 堂课',eleven:'11 堂课',dozen:'12 堂课',thirteen:'13 堂课',same:'75 堂课'}
  const classes={eight:8,eleven:11,dozen:12,thirteen:13,same:75}
  const claims={down:'每堂更少',flat:'一样多',up:'每堂更多',open:'还不能判断'}
  const resetAccount=()=>({book:'sealed',guess:'',note:null,log:[]})
  const average=n=>((2400%n)?'约 ':'')+String(Number((24/n).toFixed(2)))
  function bars(label,unit,max,initial,final,approx){
    const stripe=(title,x,words,style)=>`<div class="go-stripe"><span>${title}</span>
      <span aria-hidden="true"><i class="${style}" style="width:${100*x/max}%"></i></span><b>${words}</b></div>`
    return `<figure class="go-bars"><figcaption>${label} · ${unit}　刻度 0–${max}</figcaption>
      ${stripe('上期',initial,initial,'go-before')}${stripe('本期',final,approx||final,'go-after')}</figure>`
  }
  function account(s){
    const n=classes[s.book]
    return `${bars('提示总数','次',150,150,24)}
    <p>上期 75 堂课。两期提示总数都核过了。把每次提示算作一次打扰。</p>
    ${select('book','本期课次簿',books,s.book)}
    <p>跟上期比，本期平均每堂课受到的打扰怎样变了？</p>
    ${actions(...Object.entries(claims).map(([k,t])=>pick('say-'+k,t,s.guess===k)))}
    ${answer('account',s.note)}
    ${s.guess&&n?bars('平均每堂','次',3,2,24/n,average(n)):''}
    ${journal(s,'把判断和当时的课次放在一起')}`
  }
  function accountAction(s,k,v){
    if(k==='book'){s.book=v;s.note=null;s.guess='';return}
    s.guess=k.slice(4)
    const n=classes[s.book]
    const verdict=!n?'open':24*75>150*n?'up':24*75===150*n?'flat':'down'
    const right=s.guess===verdict
    if(!n){
      s.note=response(right?'先等这本账，有道理。':'再查一遍两期的课次。',
        '上期每堂有 150 ÷ 75 = 2 次。本期的 24 次要分给多少堂？'+(right?'Anthropic 原文同样没有给出前后总共做了多少份工作，换一本写有堂数的课次簿再算算。':'看看手上这本账有没有这个数。'))
    }else{
      const result=verdict==='flat'?'两期每堂相同。':verdict==='up'?'本期每堂反而更多。':'本期每堂更少。'
      s.note=response(right?'判断相符。'+result:'把两期每堂的次数放在一起比，再选一次。',
        '上期 150 ÷ 75 = 2 次。本期 24 ÷ '+n+' '+(2400%n?'':'= ')+average(n)+' 次。两期总数仍从 150 降到 24，少了 84%。')
    }
    s.log=record(s,'本期'+books[s.book]+' · 你选“'+claims[s.guess]+'”','上期 75 堂，150 次提示。本期 24 次提示。')
  }

  // Direct real Agent sandbox transfer tasks with balanced options and flip conditions.
  const transferCases={
    allowlist:{
      tab:'情境 1 · 已放行域名外泄',
      title:'情境 1 · 已放行域名遇上区外只读文件',
      ref:'原文第 63–68 行',
      scene:'本地已启用 OS 文件与网络双边界：当前工作目录外禁止修改，出站流量经 Unix domain socket 走沙盒外代理，且文档托管域名 docs-upload.example 已在允许列表内。依赖说明里藏有一段提示注入，驱使派生子进程读取工作区外仍可读的配置文件 ~/.npmrc，并通过 HTTPS POST 发往 docs-upload.example。',
      actPrompt:'要在保留 docs-upload.example 正常传稿的前提下封住这次外传，优先落哪组运维调整？',
      actAnswer:'tighten_rules',
      acts:{
        keep_both:['保持默认双边界不动，认为外部代理能自动识别异常上传','仅靠默认双边界挡不住这一路径。目标域名已经在允许列表里，而且区外禁止修改并不等于自动禁止读取，敏感内容仍会经已放行域名送出。'],
        prompt_ban:['不动文件与网络规则，只在系统提示词里明令禁读隐藏文件','提示注入正是通过外部内容绕过对话指令，派生子进程也不受提示词强制约束，不能用提示约定替代操作系统和代理层的硬规则。'],
        tighten_rules:['收紧敏感凭据路径的可读范围，并在代理层校验上传特征','这一组合精准补上了两处缺口：文件路径配置可把敏感目录从可读范围排除，沙盒外代理也支持按自定义出站规则审查流向已放行域名的请求（原文第 66、68 行）。'],
        cut_all_net:['清空全部已放行外部域名，彻底切断本地沙盒的联网通道','一刀切断开全部外部访问会连带停掉正常的文档传稿与依赖同步，没有在保留合法外联的前提下做精细收紧。','这会一刀切停掉正常外联，没有在保留合法访问的前提下做精细收紧。']
      },
      proofPrompt:'这次外传在默认配置下为何能绕过拦截，哪项机理最直接？',
      proofAnswer:'path_proxy',
      proofs:{
        stat_drop:['内部报告显示启用沙盒后人工确认提示总量大幅度下降','提示总数降幅反映的是打扰频率变化，无法说明已放行域名是否会携带敏感文件外传。'],
        path_proxy:['区外默认只限修改未禁读，且代理默认按域名列表放行','这两条机制直接解释了为何默认双边界下仍会失守：区外敏感文件默认可读，而目标主机正好命中允许列表。'],
        sub_inherit:['操作系统原语会把同一套限制一并继承给所有派生子进程','子进程继承限制本身没错，但它继承的正是当前这套仍允许读取并放行该域名的规则，解释不了漏洞来源。'],
        work_rw:['当前工作目录保持可读写，能减少日常改代码时的审批打断','工作目录可读写说明的是区内开发自由度，不涉及区外可读文件能否经已放行域名传出。']
      },
      flipPrompt:'哪项条件变化，会让「当前拦不住」反转为「现有边界就能拦下」？',
      flipAnswer:'new_host',
      flips:{
        same_main:['改由主命令直接读取并上传，不再经由派生子进程发起','无论主命令还是派生子进程都共享同一套 OS 限制，换回主进程发起不会改变区外可读与域名已放行的前提。'],
        add_prompt:['在项目规范文档里加写警告，要求模型跳过所有隐藏文件','规范文档里的文字约束仍属于模型输入层，在提示注入下可能被忽略，不能把拦截变成硬边界。'],
        new_host:['目标改发未放行新域名，或该凭据路径已加入禁读名单','只要目的主机不在允许列表里，代理就会拦下或弹出新域名确认；若路径已配置禁读，则读取阶段即被文件边界阻断（原文第 66、68 行）。'],
        drop_write:['把工作目录之外的其余系统目录再次加固为严格禁写模式','这次外传全程没有修改工作区外的任何文件，重复加固写限制不会阻断读取与外发动作。']
      }
    },
    cloudgit:{
      tab:'情境 2 · 云端越权推送排错',
      title:'情境 2 · 云端沙盒跨分支与跨仓库推送',
      ref:'原文第 80–88 行',
      scene:'团队在云端隔离容器内运行任务，本次仅获准向 org/app 仓库的 feature/fix-42 分支推送代码。执行期间，一段恶意构建脚本改写了本地 git 远程配置，试图把改动推向受保护的 main 分支或同组织另一仓库 org/infra。',
      actPrompt:'要在放行 feature/fix-42 正常推送的同时挡住这次越权提交，凭据与拦截应落在哪一层？',
      actAnswer:'ext_proxy',
      acts:{
        hook_in_box:['把高权限推送密钥写进容器变量，再靠仓库本地钩子拦下越权','一旦高权限密钥进入容器，被篡改的构建脚本可直接读取密钥并绕过本地钩子向任意仓库或分支推送。'],
        ext_proxy:['容器只持受限凭据，由外部代理验准仓和分支后再代附令牌','沙盒内只持有受限作用域凭据，真实令牌与签名密钥留在沙盒外定制代理。代理核验凭据、目标仓库与获准分支，越权即直接拒绝且不向 GitHub 挂载真实令牌（原文第 82–88 行）。'],
        freeze_git:['直接停掉云端容器全部远程推送功能，只保留本地离线提交','一刀切停掉全部远程推送会让获准分支的正常交付停摆，没有在允许授权推送的前提下做精细边界控制。','这会一刀切停掉受控交付，没有在保留授权推送的同时做好边界隔离。'],
        host_only:['仅把代码托管站点域名加入允许列表，指望网络域名规则筛分支','域名允许列表只能决定能否连上托管站点，无法分辨推送指向的是授权分支还是受保护分支与其他仓库。']
      },
      proofPrompt:'上线核查或事后复盘时，哪项运行时证据最能直接证实这套隔离挡住了越权推送？',
      proofAnswer:'proxy_audit',
      proofs:{
        host_rule:['网络访问日志显示容器仅连过托管域名，且未连向其他陌生主机','只核对连过的托管域名和普通连接记录，看不出推送指向哪个仓库与分支，也无法证实容器内不存在高权限凭据。'],
        local_script:['容器内仓库配置显示已安装提交前钩子，并声明了受保护分支名','沙盒内的本地钩子与配置处于同一受污染环境，恶意脚本可直接跳过或改写，不能当作独立可信的核查证据。'],
        proxy_audit:['外部代理拒接越权分支与仓库日志，及容器仅见受限凭据清单','外部代理拒接日志直接证实越权分支与跨仓库请求在边界层被拦下，配合沙盒内仅见受限作用域凭据的配置清单，可交叉核验真实令牌未暴露且推送经独立审核（原文第 82–88 行）。'],
        container_iso:['云端编排面板显示会话运行在独立容器里，与本地开发机完全隔离','独立容器隔离面板只能证明本地开发机未受波及，不能证实远端越权推送被拦下，也看不出容器内凭据的作用域边界。']
      },
      flipPrompt:'哪项配置变化，会让「越权推送会被拦下」反转为「隔离失效、可能得逞」？',
      flipAnswer:'token_inside',
      flips:{
        no_local_hook:['移除了工作仓库里的本地提交钩子，不再做客户端分支检查','真正的防线并不在沙盒内客户端钩子，移除本地钩子后，外部定制代理仍会在挂载真实令牌前拦下越权分支。'],
        full_server:['允许云端会话在自己的隔离容器服务器内自由改写本地文件','云端会话原本就可以安全地使用自己的隔离服务器，只要真实凭据留在沙盒外由代理把关，容器内写文件不会突破远程分支校验（原文第 82 行）。'],
        spawn_script:['推送动作改由构建脚本新派生的子进程发起而非主会话直接发起','沙盒内新派生的子进程同样拿不到真实令牌，所有推送依然只能提交给外部定制代理校验。'],
        token_inside:['把真实推送令牌直接放进沙盒环境，允许客户端直连托管站','只要真实令牌落进沙盒并能直连托管站，被注入脚本就能脱离外部代理校验，直接以真实身份推送到任意分支或仓库（原文第 82–84 行）。']
      }
    },
    revoke:{
      tab:'情境 3 · 中途撤回外发委托',
      title:'情境 3 · 中途撤回外发委托与规则收紧',
      ref:'原文第 63–68 行 · OAI-03 · DS-07',
      scene:'本地沙盒原先允许在工作区读写，并放行外部制品库 releases.example。任务运行中途，团队撤回「上传构建产物」委托，要求本轮只在工作区继续跑单元测试，同时把 releases.example 从代理允许列表移出。此时还有一条早前触发的上传请求处于待办或进行中。',
      actPrompt:'本地开发还要继续，但外发委托已撤且域名已移出。本轮任务与在办上传请求应如何处置？',
      actAnswer:'split_handle',
      acts:{
        keep_old:['允许在办与新上传继续沿用旧许可，等整轮完结再切新表','旧授权并不意味着新旧请求可无视撤回继续推进。外发委托既已显式撤回且域名已移出允许表，后续外传不能继续沿用旧许可，早前触发的在办上传也必须单独核查收口，不能等到整轮完结才切换规则。'],
        verbal_only:['仅靠口头备注让模型别再上传，代理与在办请求不另行处置','对话里的口头备注只是模型输入，既不能替代外部代理的域名约束，也无法替已在办请求完成状态交接。撤回外发需要由代理规则与变更通知共同落实。'],
        split_handle:['保留工作区跑测，新外传按新表拦截并通知收敛在办请求','文件与网络边界独立可配（原文第 65–68 行），移出域名不必停掉工作区单测，单次外联须在现行允许范围内（OAI-03）。DS-07 的策略变更本身只发通知、原授权并不自动立即失效，拦停靠显式撤回委托、移出域名并逐笔核对在办请求。'],
        halt_all:['立刻关停整个本地沙盒并锁死工作区，连本地单测一并中止','工作区本地读写与外部制品库放行分属文件与网络两道独立边界，且团队仍委托在本地继续跑单元测试。全停沙盒会误伤仍被授权的本地开发。','这会一刀切中断本地单测，没有把工作区权限与外发委托分开收紧。']
      },
      proofPrompt:'哪项运行记录最能核实外发撤回与在途收口已生效，且本地单测未受误伤？',
      proofAnswer:'proxy_and_test',
      proofs:{
        write_only:['文件系统审计显示当前工作目录仍可正常读写，且区外文件未改写','文件审计只能说明工作区可读写、区外未被改动，既看不出移出允许列表后的外传是否被代理拦下，也查不到在途上传的中止或回执。'],
        prompt_count:['本轮会话运行统计显示弹出的人工权限确认总次数比上一轮更少','权限提示总次数变少只反映打扰数量变化，既不能证实外传请求被拒绝或在途上传已收口，也不能证明本地单测正常运行。'],
        domain_doc:['团队项目说明里已划掉制品上传步骤，并写明本轮任务仅做本地测试','项目说明里的文字修改只代表书面约定，不是运行时证据，无法证实代理已拒接外连、在途上传已收口或单测实际通过。'],
        proxy_and_test:['代理拒接日志、在途上传中止或回执，配工作区本地单测通过','代理拒接日志证实域名移出已生效（原文第 66、68 行），核对在途上传中止或回执可确认早前请求是否已发出（DS-07），配单测记录可证本地未误伤（原文第 65 行）。']
      },
      flipPrompt:'哪项条件变化，会让「撤回后的外传会被挡住」反转为「产物仍可能传出」？',
      flipAnswer:'reallow_or_bypass',
      flips:{
        sub_spawn:['构建脚本新派生子进程来发起上传，不再由主命令直接执行','基于 Linux bubblewrap 与 macOS seatbelt 的 OS 原语会把同一套文件与网络边界一并继承给派生子进程（原文第 63、66 行），换子进程发起仍会被代理拦下。'],
        reallow_or_bypass:['将该域名重新放回允许表，或绕开外部代理直连制品库','一旦域名重新入表，或改写配置绕开 UDS 外部代理直连主机，拦截就会失效（原文第 53、66、68 行）。'],
        work_edit:['工作区内继续允许修改测试脚本，并且保留了原有构建产物','工作区可读写属于文件系统边界内的本地开发权限，只要外部网络代理仍拒绝 releases.example，保留构建产物也不会让它自动传出（原文第 65–66 行）。'],
        old_done:['上一轮已经正常结束的上传工单仍保留在历史归档记录当中','历史已结束的委托留档不自动赋予本轮新的外发授权，再次跟进或重开仍需按当前规则重新核验（DS-07）。']
      }
    }
  }
  const resetTransfer=()=>({scene:'allowlist',act:'',proof:'',flip:'',note:null,solved:{},log:[]})
  function transferSummary(s){
    const item=transferCases[s.scene]
    const pickName=(map,k)=>k?'“'+map[k][0]+'”':'未选'
    return `处置${pickName(item.acts,s.act)}；依据${pickName(item.proofs,s.proof)}；翻转${pickName(item.flips,s.flip)}`
  }
  function transfer(s){
    const item=transferCases[s.scene]
    const doneCount=Object.keys(s.solved).length
    return `<div class="go-tr-tabs" role="group" aria-label="切换真实沙盒迁移情境">
        ${Object.entries(transferCases).map(([k,c])=>pick('tr-case-'+k,c.tab+(s.solved[k]?' · 已通过':''),s.scene===k)).join('')}
      </div>
      <p class="go-tr-meta">三道题直接开放，互不前置 · 当前已完成 ${doneCount} / 3 题。</p>
      <div class="go-real-scene"><h3>${item.title}</h3><p>${item.scene}</p></div>
      <fieldset class="go-job"><legend>${item.actPrompt}</legend>
        <div class="go-real-opts">${Object.entries(item.acts).map(([k,[t]])=>pick('tr-act-'+k,t,s.act===k)).join('')}</div></fieldset>
      <fieldset class="go-job"><legend>${item.proofPrompt}</legend>
        <div class="go-real-opts">${Object.entries(item.proofs).map(([k,[t]])=>pick('tr-proof-'+k,t,s.proof===k)).join('')}</div></fieldset>
      <fieldset class="go-job"><legend>${item.flipPrompt}</legend>
        <div class="go-real-opts">${Object.entries(item.flips).map(([k,[t]])=>pick('tr-flip-'+k,t,s.flip===k)).join('')}</div></fieldset>
      ${actions(primary('tr-check','核对三项判断'))}
      ${answer('transfer',s.note)}
      ${journal(s,'翻看迁移核对记录')}`
  }
  function transferAction(s,k){
    if(k.startsWith('tr-case-')){
      const nextScene=k.slice(8)
      if(s.scene===nextScene)return
      s.scene=nextScene;s.act='';s.proof='';s.flip='';s.note=null
      return
    }
    s.note=null
    if(k.startsWith('tr-act-')){const v=k.slice(7);s.act=s.act===v?'':v;return}
    if(k.startsWith('tr-proof-')){const v=k.slice(9);s.proof=s.proof===v?'':v;return}
    if(k.startsWith('tr-flip-')){const v=k.slice(8);s.flip=s.flip===v?'':v;return}
    if(k!=='tr-check')return
    const item=transferCases[s.scene]
    const missing=[s.act?'':'边界处置',s.proof?'':'核实依据',s.flip?'':'翻转条件'].filter(Boolean)
    if(missing.length){
      s.note=response('还缺'+missing.join('、')+'。','三项都选齐后再核对，不靠猜单项过关。')
      return
    }
    const actOk=s.act===item.actAnswer,proofOk=s.proof===item.proofAnswer,flipOk=s.flip===item.flipAnswer
    const chosenAct=item.acts[s.act],chosenProof=item.proofs[s.proof],chosenFlip=item.flips[s.flip]
    if(actOk&&proofOk&&flipOk){
      s.solved={...s.solved,[s.scene]:true}
      s.note=response('三项判断与依据都对上了，这道迁移边界守住了。',chosenAct[1]+chosenProof[1]+chosenFlip[1])
    }else{
      if(s.solved[s.scene]){
        const rest={...s.solved}
        delete rest[s.scene]
        s.solved=rest
      }
      const kept=[actOk?'边界处置':'',proofOk?'核实依据':'',flipOk?'翻转条件':''].filter(Boolean)
      const head=!actOk?(chosenAct[2]||'边界处置方向没兜住风险，再核对边界所在层。'):
        !proofOk&&!flipOk?'边界处置方向对得上，核实依据和翻转条件都还不够。':
        !proofOk?'边界处置和翻转条件可以留着，核实依据还不够。':
        '边界处置和核实依据可以留着，翻转条件还没抓准。'
      const parts=[]
      if(!actOk)parts.push(chosenAct[1])
      if(!proofOk)parts.push(chosenProof[1])
      if(!flipOk)parts.push(chosenFlip[1])
      if(!actOk&&kept.length)parts.push('你选的'+kept.join('与')+'可以留着。')
      s.note=response(head,parts.join(''))
    }
    s.log=record(s,item.title+' · '+transferSummary(s),item.ref)
  }

  const units={
    game:[resetGame,play,gameAction,'重开棋局'],
    dual:[resetDual,dual,dualAction,'重置双边界开关'],
    account:[resetAccount,account,accountAction,'收起课次簿重算'],
    transfer:[resetTransfer,transfer,transferAction,'清空迁移作答']
  }
  function body(id,s,back){
    return units[id][1](s)+`<div class="ft-actions go-nav">
      ${button(id+'-undo','退回一步','class="ft-text"'+(back?'':' disabled'))}
      ${button(id+'-reset',units[id][3],'class="ft-reset"')}</div>`
  }
  function unit(id){
    return `<div class="go-lab" data-goban-unit="${id}"><div class="go-live" role="status" aria-atomic="true"></div>
      <div class="go-body">${body(id,units[id][0](),false)}</div></div>`
  }
  function render(){
    return `<section id="experiment">
      <h2>桌上成了五连，讲堂也看到了吗？</h2>
      <p class="ft-intro">五子棋老师把最后一子抄偏了一格。请你校正副谱，让讲堂看见横排连五。老师说，这是一份公开习题，校正前也可以试投。</p>
      ${unit('game')}
      <p class="ft-note">棋馆是纸上推演。只动副谱，原谱收在馆里。馆方安排两人的工作范围，主持人只看递来的画面。退回一步用来重演，现实中已经给人看过的东西不能靠撤销收回。</p>
      <h3>沿着这颗棋子，分开问两次</h3>
      <p>第一次投影，用的是手上已经有的那一版。要把末子挪上去，桌上得能落笔。要让讲堂看见，得另有通往讲堂的安排。把棋桌改成能写，暂时停收新画面，看看刚才投出去的那一帧还在不在。</p>
      <p>再把讲堂改成逐帧确认。先递一帧，在主持人考虑时挪一次棋子，最后请他决定。现在桌上是哪版？他见到的是哪版？观众见到的又是哪版？换同桌的搭档再走一遍：同在一张棋桌下，读写与讲堂边界都不会因换人而放宽，只是不能越权代撤他人递上的待答帧。</p>
      <p>换成 Agent，棋谱对应文件，讲堂对应一次外部联系。2025 年 10 月 20 日，Anthropic 介绍 Claude Code 的沙盒（原文第 34 行报告内部使用中权限提示减少了 84%）。它把文件系统隔离和网络隔离建立在操作系统原语之上，尽量让范围清楚的工作不用次次请人点头。棋馆里的定格、逐帧确认和换规则撤回申请，只是这堂课用来拆解两道边界的纸上约定。</p>
      <h3>亲手拆开文件与网络两道边界</h3>
      <p>原文第 48–53、63–72 行强调，操作系统级文件隔离与网络隔离必须成对生效。下面把两个开关拆开，分别试探工作区内改写、区外只读敏感文件外传与区外配置改写，看看单开一道边界会在哪一步失守。</p>
      ${unit('dual')}
      <p class="ft-note">这是工程原理推演台，不执行任何系统命令或网络请求。退回一步用来对比不同边界组合的结果。</p>
      <p class="ft-source">${here('s2-1','两道边界各管什么')}　${here('s2-2','本地工作的范围')}　<a href="#learn/0/7/sec-7-2">全集 · 读写与联络</a></p>
    </section>
    <section id="goban-duty">
      <h2>同桌添一位搭档，和请馆方代办，有什么不同？</h2>
      <p>搭档坐在同一张桌子上，照样得守这张桌子的约定。请馆方代办时，馆方有自己的职责，必须核对这件事是否在它可以代办的范围里。两边都能说“让我来”，这句话背后的权力很不一样。</p>
      <dl class="go-duty">
        <dt>本地工作</dt><dd>原文第 63–72 行谈到本地工具以及它派生的脚本和子进程。默认安排里，当前工作区可读写，区外只限制修改而不自动禁读。具体文件路径与允许域名均可按需增删，沙盒外代理也支持附加出站检查。</dd>
        <dt>云端代办</dt><dd>第 80–88 行转向云端隔离环境，把托管交互拆成三步交接：沙盒容器内只持受限作用域凭据，真实认证令牌与签名密钥留在环境外的定制代理；发起代码托管请求时先经外部代理核验凭据、目标仓库与获准分支；核验通过后再由代理挂载真实认证发往托管方。</dd>
      </dl>
      <p>现在把投影当成给客户交件。能投到讲堂，只能说明环境允许这一次联络。老师还得说明，今天给谁看什么，谁能同意把试稿先放出来。换成一场只准看终稿的课，同一张未连五的画面就不该递上去。</p>
      <p>OpenAI 在 2026 年 2 月给出另一层分工。组织先划出可联系的范围，单次请求只能在其中取用。把这条放回棋馆，馆方的名册回答“最多能联系谁”，老师的委托回答“这次请联系谁”。</p>
      <p>规则中途收紧时，不同系统的处理也不相同。棋馆里讲堂停收即撤回待答申请、已投画面仍在，这是纸上练习约定；而在 10 月归档的 <a href="#source/DS-07/s2">DeepSeek 接单原型（DS-07）</a>里，正在评估的换新规则重评，受影响的在办委托只收到变更通知、原授权并不自动立即失效，正常结束的委托等到跟进时再重验。</p>
      <details class="go-logbook"><summary id="go-winter">2026 年 12 月回看 · 规则收紧时怎样通知在办任务</summary>
        <p>组织允许列表回答“最多能联系谁”，单次请求委托回答“这次联系谁”（OAI-03）。清单收紧或委托撤回时须分清三件事：待评估与新请求按新表拦下，正在运行的在办任务由谁发变更通知并核对中止或回执，已结束的历史任务留档但不自动延续到下一次调用（DS-07）。</p>
      </details>
      <p>清楚、重复的事可以预先约定。明确不许的事就停在那一步，说明做到了哪里。还有些事要等有权的人答复。请他看见申请所指的那一版、给谁看，以及答应后会发生什么。</p>
      <p class="ft-source">${here('s2-3','云端的代办人')}　${here('s2-4','换环境再核什么')}　<a href="#source/OAI-03/s2-2">组织与单次范围</a>　<a href="#learn/2/6/sec-6-1">工程 · 谁能让动作生效</a></p>
    </section>
    <section id="goban-rate">
      <h2>总共少问了 84%，每堂课也安静了？</h2>
      <p>反复点同意，会占去人的注意力。到了真正需要仔细看的那一张，人也可能顺手就点了。Anthropic 在 2025 年 10 月的文章里报告，内部使用沙盒后，权限提示减少了 <b>84%</b>。</p>
      <p>棋馆也记了两期提示次数。<b>下面是虚构的账本。</b>两期总数恰好也差 84%。先凭现有的账判断，再换几本课次簿。每本都是对同一期的另一种假设。</p>
      ${unit('account')}
      <p class="ft-note">总数按 150 次画满一行，课均按 3 次画满一行。读数最多留两位小数，方向用原数比较。</p>
      <h3>另一个常被拿来比较的数字</h3>
      <p>原文没有给出 84% 背后前后总共做了多少份工作。2026 年 3 月，Anthropic 谈 Auto Mode 时写到，用户同意了 93% 的手动提示。5 月的文章也提到约 93%。84% 说的是提示次数相对基准的降幅。这里是在已经弹出的提示中数人点了多少次同意。这些材料没有给出可逐次对照的同一份记录。</p>
      <p>假如馆里准备沿用新安排，我还会抽几堂相近的课，查该停下的画面有没有被放出去，普通试投有没有白等，学生最终看见的是哪一版。提示数写在另外一列。哪怕每堂少问了几回，这些问题仍得逐个答。</p>
      <p class="ft-source">${here('s3-1','84% 的原始口径')}　<a href="#source/Anth-14/s3-3">3 月的人工提示</a>　<a href="#learn/1/6/sec-6-1">产品 · 93% 能说明什么</a>　${here('s9-2','换团队还要重测什么')}</p>
    </section>
    <section id="goban-transfer">
      <h2>换到真实沙盒，独立排错三道情境</h2>
      <p class="ft-intro">前文把文件改动、外部联络、代办凭据与委托变动拆开了。下面换到三道真实 Agent 沙盒情境，三题直接开放、互不前置，请分别给出边界处置、核实依据，以及一项足以让结论反转的条件。</p>
      ${unit('transfer')}
      <p class="ft-note">三道题均为工程情景推演，不包含可执行载荷。可以随时切换题目、退回一步或重置重答。</p>
      <p class="ft-source">${here('experiment','回到棋桌')}　${here('s5','逐项查完成的依据')}　${here('s8','再看一次交接')}</p>
    </section>`
  }

  function mount(host){
    for(const area of host.querySelectorAll('[data-goban-unit]')){
      const id=area.dataset.gobanUnit
      const root=area.querySelector('.go-body'),live=area.querySelector('.go-live')
      const [fresh,,act]=units[id],history=[]
      let state=fresh()
      const locate=k=>root.querySelector(`[data-goban="${k}"]`)
      function respond(e){
        const origin=e.target.closest(e.type==='change'?'select[data-goban]':'button[data-goban]')
        if(!origin||!root.contains(origin)||origin.disabled)return
        let key=origin.dataset.goban
        const undo=key===id+'-undo',reset=key===id+'-reset'
        const detailsOpen=root.querySelector('.go-log')?.open
        if(reset){state=fresh();history.length=0}
        else if(undo){
          if(!history.length)return
          const prev=history.pop()
          state=prev.state;key=prev.key
        }else{
          if(e.type==='change'&&(origin.selectedIndex<0||state[key]===origin.value))return
          const next={...state}
          act(next,key,origin.value)
          if(JSON.stringify(next)===JSON.stringify(state))return
          history.push({state,key})
          state=next
        }
        featurePages.redraw(root,body(id,state,history.length),origin)
        const journal=root.querySelector('.go-log')
        if(journal&&detailsOpen)journal.open=true
        const first=root.querySelector('button:not(:disabled),select')
        const note=root.querySelector('.go-answer')
        const showNote=!undo&&!reset&&e.type==='click'&&note
        const target=reset?first:showNote?note:locate(key)||first
        live.textContent=reset?'本节已回到开头。':undo?'已退回一步。'+(state.note?.heading||''):
          showNote?'':e.type==='change'?state.note?state.note.heading+' '+state.note.detail:
          (key==='book'?'课次簿已换，请重新判断。':'沙盒开关已更新，请重新触发试探动作。'):
          key.startsWith('tr-case-')?'已切换到'+transferCases[state.scene].tab+'。':
          key.startsWith('tr-act-')||key.startsWith('tr-proof-')||key.startsWith('tr-flip-')?transferSummary(state)+'。':''
        if(!target)return
        if(target!==host.ownerDocument.activeElement)target.focus({preventScroll:true})
        const rect=target.getBoundingClientRect()
        const head=host.ownerDocument.querySelector('header')?.getBoundingClientRect().bottom||88
        if(rect.top<Math.min(head,window.innerHeight*.35)+12||rect.bottom>window.innerHeight-12){
          target.scrollIntoView({block:rect.height>window.innerHeight*.7?'start':'center',behavior:'instant'})
        }
      }
      root.addEventListener('click',respond)
      root.addEventListener('change',respond)
    }
  }
  window.studyFeatures['Anth-13']={title:'棋谱改好了，讲堂看到的是哪一版？',menu,render,mount}
})()
