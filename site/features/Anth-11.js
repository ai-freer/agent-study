;(()=>{
  'use strict'
  const menu=[['experiment','停在已保存'],['loom-ports','五个框，六行表'],['loom-cut','送进哪几条'],['loom-time','等到第一字'],['loom-camera','书库的翻拍台']]
  const btn=(k,t,cls='')=>`<button type="button" data-loom="${k}" class="${cls}">${t}</button>`
  const main=(k,t)=>btn(k,t,'ft-primary')
  const bar=(...controls)=>`<div class="ft-actions">${controls.join('')}</div>`
  const choice=(k,label,options)=>`<label class="lm-choice">${label}<select name="lm-${k}">${Object.entries(options).map(([key,t])=>`<option value="${key}">${t}</option>`).join('')}</select></label>`
  const pair=(a,b)=>`<div class="lm-pair">${a}${b}</div>`
  const display=(k,body='')=>`<div data-lm="${k}">${body}</div>`
  const reply=k=>`<div data-lm="${k}" role="status" tabindex="-1" aria-atomic="true" class="lm-reply"></div>`
  const tools=(prefix,title)=>`<div class="lm-bottom">${btn(prefix+'-undo','退回一步','ft-text')}${btn(prefix+'-reset',title,'ft-reset')}</div>`
  const lab=(key,title,body)=>`<div role="group" class="ft-plate lm-lab" data-lm-area="${key}" aria-label="${title}">${body}</div>`
  const source=(url,t)=>`<a href="#${url}">${t}</a>`
  const own=(ref,t)=>source('source/Anth-11/'+ref,t)
  const media=(n,t)=>`<button type="button" class="ft-text lm-zoom" data-exhibit="${n-1}" aria-haspopup="dialog">图 ${n} · ${t} <span aria-hidden="true">↗</span></button>`
  const cite=(...a)=>`<p class="ft-source">${a.join('　')}</p>`
  const copy=s=>JSON.parse(JSON.stringify(s))
  const versions=['无文件','一版 · 鱼头向右','二版 · 鱼头向左']
  const orders=[
    '布行初稿。鱼头向右，鱼身两道纹。',
    '师傅改口。鱼头一律向左，鱼身仍留两道纹。',
    '本次做二版，文件仍叫“回游”。',
    '工作盘已保存“回游”二版。'
  ]
  // Reference swatch and read-back use the same path, mirrored around the weft.
  function band(v){
    const fish=`<path d="M6 29Q22 9 44 20Q55 25 62 27L77 16L74 29L77 42L62 31Q55 33 44 38Q22 49 6 29Z"/>
      <path d="M23 18Q31 30 23 40 M39 19Q47 29 39 39 M47 22Q53 29 47 36 M24 18L40 10L44 20 M26 41L38 47L41 39 M9 30H14"/>
      <circle cx="17" cy="26" r="2.1" fill="currentColor" stroke="none"/>
      <path d="M36 26l3 3-3 3 M56 28l2 1-2 1M66 28l7-6 M66 30l7 6" stroke-width="1.35"/>`
    return `<svg viewBox="0 0 284 58" class="lm-band" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">
      <path d="M0 3H284M0 55H284" stroke-width="2.6" stroke-dasharray="2 3"/>
      <path d="M0 7H284M0 51H284" stroke-width="1"/>
      ${[0,1,2].map(i=>`<g transform="translate(${6+i*94} 0)">
          ${v?`<g transform="${v===1?'translate(82 0) scale(-1 1)':'translate(0 0)'}">${fish}</g>`:'<path d="M5 29H77" stroke-dasharray="2 6"/>'}
          ${i<2?'<path d="M88 21l4 8-4 8-4-8Z M88 12v4M88 42v4"/>':''}
        </g>`).join('')}</svg>`
  }
  const failures={quay:'码头店',hill:'山脚店',lake:'湖心店'}
  const copies={old:'只存着一版',latest:'二版也已入库',path:'只记了路径'}
  function outage(shop='quay',stock='old'){
    const events=orders.map((text,i)=>({text,id:'order-'+i}))
    if(shop==='lake')events.push({id:'prompt',text:'请师傅核对工作盘上的实样。'})
    return {shop,stock,events,online:shop!=='lake',loop:shop==='quay'?'stopped':'active',
      screen:4,head:shop==='quay'?0:events.length,seat:1,powered:shop!=='hill',file:shop==='hill'?0:2,
      depot:stock==='latest'?2:stock==='old'?1:0,checked:null,known:false,loopSeen:false,wireSeen:false,
      machineSeen:false,log:[],saved:null,news:'',sampleNo:0}
  }
  const id=s=>'E'+s.events.length
  const seat=s=>'机 '+s.seat
  function signature(s){
    return `${failures[s.shop]}，开局${copies[s.stock]}。${seat(s)} ${s.checked?versions[s.checked.v]:'还没核对'}，库里${versions[s.depot]}。进度页 E${s.screen}，${s.known?'会话已到 '+id(s):'未核会话末条'}。`
  }
  const ready=s=>s.loop==='active'
  function station(s){
    const flags=[
      ['进度页',`E${s.screen} · ${s.wireSeen?(s.online?'已连通':'断流'):'线路待查'}`,s.wireSeen&&!s.online],
      ['控制循环',!s.loopSeen?'状态待查':s.loop==='stopped'?'原进程已退出':s.loop==='fresh'?'新进程 · 空白':(s.shop==='quay'?'新':'原')+'进程 · 读到 E'+s.head,s.loopSeen&&!ready(s)],
      ['工作盘',seat(s)+' · '+(!s.machineSeen?'待查':s.powered?'在岗':'离线'),s.machineSeen&&!s.powered]
    ]
    return `<div class="lm-strip">${flags.map(([who,what,off])=>`<div${off?' class="lm-off"':''}><b>${who}</b><span>${what}</span></div>`).join('')}</div>
      <p class="lm-last">页面最后一条　E${s.screen}　${s.events[s.screen-1].text}</p>`
  }
  function loomResult(s){
    if(!s.checked)return ''
    const v=s.checked.v
    return `<figure class="lm-result"><figcaption>${s.checked.tag} · ${seat(s)} 现场回读<b>${versions[v]}</b></figcaption>
      ${v?band(v):''}<p>${!v?'空工作盘。路径还在，也没有可印的图。':v===1?'文件名一样，方向却与二版留样相反。':'与二版留样相符。'}${!s.online?'进度页仍未接通。':''}</p></figure>`
  }
  function recover(s,k,v){
    if(k==='shop'||k==='stock'||k==='replay'){
      const next=outage(k==='shop'?v:s.shop,k==='stock'?v:s.stock)
      Object.assign(s,next,{saved:s.saved,news:failures[next.shop]+'，'+copies[next.stock]+'。从 E4 的停顿重演。'})
      return
    }
    const tell=text=>{s.news=text;s.log.push(text)}
    if(k==='save'){
      s.saved={title:signature(s),trail:s.log.slice()}
      s.news='已留下一份当时的状态与操作。可以换一种次序重演。'
      return
    }
    if(k==='inspect'){
      s.known=s.loopSeen=s.wireSeen=s.machineSeen=true
      tell('外部值班记录。'+(s.online?'进度线路通。':'进度线路已断。')+
        (s.loop==='stopped'?'控制进程已退出。':s.loop==='fresh'?'接班进程已启动，还没读会话。':'控制进程在岗。')+
        seat(s)+(s.powered?' 在岗，没查文件。':' 已离线。')+'会话最后一条 '+id(s)+'，'+s.events.at(-1).text)
    }else if(k==='connect'){
      const old=s.screen
      s.known=s.wireSeen=s.online=true;s.screen=s.events.length
      tell(old===s.screen?'已连通。进度页仍停在 E'+s.screen+'。重连只补画面。':
        '进度页从 E'+old+' 补到了 '+id(s)+'。'+s.events.at(-1).text+' 没有重做那一步。')
    }else if(k==='wake'){
      s.loopSeen=true
      if(s.loop!=='stopped'){tell('已有控制进程在岗。本站值班规则不再新开一个。');return}
      s.loop='fresh'
      tell('wake 叫起了接班进程。它只拿到会话号，还没读到任何事件。工作机没有换。')
    }else if(k==='history'){
      s.loopSeen=true
      if(s.loop==='stopped'){tell('旧进程已退出，没人调用 getSession。会话仍在。');return}
      s.loop='active';s.head=s.events.length;s.known=true
      tell('getSession 取回 E1 至 '+id(s)+'。末条写着「'+s.events.at(-1).text+'」工作盘上的文件还得另查。')
    }else if(k==='replace'){
      const prev=seat(s),discard=s.powered&&s.file===2&&s.depot!==2
      s.seat++;s.powered=s.machineSeen=true;s.file=s.depot;s.checked=null
      tell('撤下'+prev+'，按库中资源准备'+seat(s)+'。'+(discard?'清掉的工作盘是二版唯一的去处。':'旧工作盘没有带过来。')+
        (s.depot?'同名文件已挂好，版本等你核。':'只留下路径，没挂到文件。')+'控制进程保持原状。')
    }else if(k==='check'){
      s.loopSeen=true
      if(!ready(s)){tell(s.loop==='stopped'?'控制进程已退，没能发起读取。这次没有查到机器状态。':'接班进程还不知道要核哪份样。先取回会话。');return}
      s.machineSeen=true
      if(!s.powered){
        s.events.push({id:'error-'+s.events.length,text:'工具报错。'+seat(s)+' 已离线，本次没读到样。'})
        s.head=s.events.length;s.known=s.wireSeen=true
        if(s.online)s.screen=s.head
        tell('控制循环接到工具错误。'+seat(s)+' 已离线。刚把错误记入 '+id(s)+'，没有新校样。')
        return
      }
      const text=seat(s)+' 核样，'+versions[s.file]+'。'
      const item={text,id:'proof-'+ ++s.sampleNo}
      s.events.push(item)
      s.checked={v:s.file,tag:id(s),event:item.id};s.head=s.events.length
      s.known=s.wireSeen=true
      if(s.online)s.screen=s.head
      tell(id(s)+' · '+text+(s.file===2?'二版原件还在。':s.file?'同名旧图，不能交二版。':'这里没有原件。')+(s.online?'':'进度页仍停在 E'+s.screen+'。'))
    }else if(k==='store'){
      if(s.checked?.v!==2){tell('没有这台机器的二版核验记录。库里没有发生改动。');return}
      if(s.depot===2){tell('库里已经有这份二版，不再存一遍。');return}
      s.depot=2
      tell('把 '+s.checked.tag+' 刚核过的二版原件存入外库。现在换机可按引用挂回。会话里仍只有记录。')
    }else if(k==='repeat'){
      if(!s.checked){tell('这台机器还没有核验记录可供再次追加。');return}
      const present=s.events.some(e=>e.id===s.checked.event)
      if(present)tell('同一张核验单 '+s.checked.event+' 已在 '+s.checked.tag+'。再追加一次，会话仍到 '+id(s)+'。没有重读工作盘。')
    }
  }
  function opening(){
    const s=outage()
    return `<section id="experiment">
      <h2>屏幕停在“已保存”。先换机吗？</h2>
      <p class="ft-intro">布行催着要《回游》二版原件。一版的鱼头向右，二版改向左，文件都叫“回游”。制图助手的进度页一动不动。试着接手，别把唯一的原件弄丢。</p>
      ${lab('case','接手布行的三处停顿',`
        <figure class="lm-order"><figcaption><b>布行留样　《回游》</b><span>二版 · 鱼头向左</span></figcaption>${band(2)}</figure>
        <p class="lm-caption">留样供比对，不能拿去印。换机要清空旧工作盘，新机只挂外库里的文件。</p>
        ${display('board',station(s))}
        ${bar(main('inspect','查三处值班记录'),btn('replace','换机并挂外库'),btn('check','请助手核对工作盘'))}
        ${reply('case-news')}
        ${display('fabric')}
        ${bar(btn('connect','重连进度页'),btn('wake','唤醒接班进程'),btn('history','让进程读回会话'))}
        ${bar(btn('store','将核过的二版存入库'),btn('repeat','用原编号再记一次核样'))}
        <p class="lm-caption">切换下列条件会从停顿时重新开始，保留对照。三家分店各有一处故障。</p>
        ${pair(choice('shop','重演哪家店的停顿',failures),choice('stock','停顿前，外库里有什么',copies))}
        ${bar(btn('save','留下这次操作'),btn('replay','同样条件再试'))}
        ${display('record')}
        <details><summary>核对会话和这次的值班记录</summary>${display('events')}</details>
        ${tools('case','回到码头店')}
      `)}
      <p class="ft-note">布行、机器和记录是本站的内存演练。值班员可以独立换机，旧工作盘随机器报废。外库和会话都单独保存。退回一步只供比较，实际清掉的原件无法这样找回。</p>
      <p>可以在码头店先换机，再尝试读回二版，留下这次操作。重演时先查值班记录，只替换出故障的部分。能先把二版存进库吗？把换机留到最后，两张同名的图会有什么差别？</p>
      <h3>同一条不动的进度，可能坏在哪儿？</h3>
      <p>2026 年 4 月 8 日，Anthropic 的 Lance Martin、Gabe Cemaj 和 Michael Cohen 复盘了 Claude Managed Agents。起初把控制循环、会话和执行环境放进一个容器，改文件直接走系统调用，团队也省下了设计服务接口的功夫。</p>
      <p>一旦失联，工程师在外面只有 WebSocket 事件流可看。控制循环有错、传输丢包、容器离线，三种故障看起来一样。进去查可能接触客户数据，实际很难做。容器一丢，连会话也丢了。客户还希望接自己的私有网络，早期方案要么连通两边的网络，要么把控制循环放到客户那里运行。</p>
      <p>把三者拆开以后，才有机会分开查。布行的值班记录是我加的观测点，列出进程、线路、工作机和最后一条事件。原文没规定监控长什么样，也没承诺进程活着，里面的循环就一定正常。</p>
      ${cite(own('s2-1','单容器的得失'),own('s2-3','两条恢复路径'),source('learn/1/4/sec-4-4','产品 · 交接时给人看什么'))}
    </section>`
  }

  function interfaces(){
    return `<section id="loom-ports">
      <h2>图里五个框，接口表为什么有六行？</h2>
      <p>先在图 1 找到中间的 <b>Harness</b>。它循环调用 Claude，把工具请求交给相应设施。左面是只往后追加事件的 <b>Session</b>。右面是能运行代码和改文件的 <b>Sandbox</b>。下方负责调度，上方把工具与资源画在了一起。</p>
      ${bar(media(1,'找控制循环'),media(2,'展开六行接口表'))}
      <p>图 2 才把“用什么材料”和“可以做什么”分成两行。拿布行的事逐行对照，想想哪一步能找回记录，哪一步能找回文件。</p>
      <dl class="lm-contract">
        <div><dt>会话　Session</dt><dd>按会话号取回记录，按原顺序从某处往后读。写入用 <code>emitEvent(id, event)</code>。同一个事件重复追加，账上只应有一次。你再请助手实地查一次，就会有另一张核样单。</dd></div>
        <div><dt>调度　Orchestration</dt><dd><code>wake(session_id)</code> 按号唤醒新进程，调用失败可重试。表中举了定时任务、队列消费者和循环三种例子。进程醒了，还要靠 <code>getSession</code> 取回已有事件。</dd></div>
        <div><dt>控制循环　Harness</dt><dd><code>yield Effect&lt;T&gt; → EffectResult&lt;T&gt;</code>。循环提出一个要做的动作，取回结果，把进展追加到会话。下一班可以换一套循环，原进程里的临时状态不必存活。</dd></div>
        <div><dt>执行环境　Sandbox</dt><dd>按 <code>provision({resources})</code> 准备好环境，随后多次调用 <code>execute(name, input) → String</code>。容器坏了，循环把工具错误交给 Claude。要是 Claude 决定再试，才需要重新准备。</dd></div>
        <div><dt>资源　Resources</dt><dd><code>source_ref</code> 指向可以取回的材料，<code>mount_path</code> 指定挂在哪儿。可以接代码仓库或对象存储。只记下“回游”这个路径，换机后还能取到哪一版？</dd></div>
        <div><dt>工具　Tools</dt><dd><code>name</code>、<code>description</code>、<code>input_schema</code> 告诉调用方工具的名称、用途和接收的参数。它可以是自定义工具，也可以由 MCP 服务提供。描述里写着“可核样”，另要有核样结果。</dd></div>
      </dl>
      <p class="ft-note">图 2 是伪代码。右栏给 Session 举了 Postgres、SQLite、内存数组。一个数组也能演示顺序读取和幂等追加。要跨崩溃找回记录，还得让存储活得比退出的进程久。</p>
      <h3>把取用权限交到哪里？</h3>
      <p>早期方案让生成的代码和凭据同处一地。作者担心模型能力变化后，今天看似够窄的权限仍然能做出意料之外的事。他们还要让运行代码的沙箱接触不到原始凭据。文章给了两条路。</p>
      <p><b>访问仓库。</b>初始化时按仓库取得代码，把访问能力接到本地 Git 远端。作者说 Agent 不必经手令牌。文中没有公开这层绑定的内部存储方式。</p>
      <p><b>调用 MCP 工具。</b>原始 OAuth 凭据留在沙箱外的保险库。专用代理按会话关联取用，代为请求外部服务。Harness 也不需要知道原始凭据。代理能代办与布行准不准对外送样，仍要分开核对。</p>
      <h3>如果织坊说已经收到了呢？</h3>
      <p>设想布行发出取样通知，织坊刚接收，控制进程就退出，最后一条记录只写着“准备通知”。即使这条记录在会话里只出现一次，织坊实际收到几次也还未知。我会保留原动作号查对方的记录，不急着再送一遍。</p>
      <p>十月，Anthropic 在另一个简报样例里用 <code>maybe posted</code> 留住不确定状态。Slack 返回成功标记和消息时间戳才记已发。DeepSeek 的研究原型把本地回执和待发任务一起写进 Outbox，再由另一段程序投递。两种做法处理的时点不同，都不能单凭本地记录证明对方读过。</p>
      ${cite(own('s2-2','图表与伪代码'),own('s2-4','凭据的两种安排'),source('source/Anth-26/s2-3','简报如何确认'),source('source/DS-12/s2-4','Outbox 的边界'),source('learn/2/1/sec-1-3','工程 · 在哪里断电'))}
    </section>`
  }

  // Separate durable history, retrieved slice, submitted request and scratch output.
  const filters={raw:'逐条保留',brief:'只留开头和末条',progress:'只留保存进度'}
  const guess={ '':'先猜试织结果',left:'鱼头向左',right:'鱼头向右',stop:'没有方向，停机'}
  const range=(from,to)=>orders.map((_,i)=>i+1).filter(n=>n>=from&&n<=to)
  const numbers=a=>a.map(n=>'E'+n).join('、')
  const ledger=a=>`<ol class="lm-feed">${a.map(n=>`<li><b>E${n}</b>${orders[n-1]}</li>`).join('')}</ol>`
  const freshCut=()=>({start:'1',until:'4',filter:'brief',fetch:null,guess:'',views:[],news:''})
  function splice(s,key,value){
    if(key==='start'||key==='until'){
      s[key]=value;s.fetch=null;s.guess=''
      s.news='改了读取范围。还没有调阅，已送出的请求仍保留。'
    }else if(key==='filter'){
      s.filter=value;s.guess=''
      s.news='只改下一次如何组织。已取回的原话和旧请求没有变。'
    }else if(key==='guess'){s.guess=value;s.news=''}
    else if(key==='fetch'){
      s.guess=''
      const a=range(+s.start,+s.until)
      if(!a.length){s.news='起点在终点后面。没有提取记录，旧请求保留。';s.fetch=null;return}
      s.fetch=a
      s.news='取回了 '+numbers(a)+'，还在控制循环手里。试织机没有收到新请求。'
    }else if(key==='weave'){
      const a=s.fetch
      if(!a){s.news='还没有调阅这一段。工作盘不参与这次试织。';return}
      if(!s.guess){s.news='先预测按这次条件会织出什么。';return}
      const sent=s.filter==='raw'?a.slice():s.filter==='progress'?a.filter(n=>n===4):a.filter((_,i)=>!i||i===a.length-1)
      const outcome=sent.includes(2)?'left':sent.includes(1)?'right':'stop'
      const reason=outcome==='left'?'送进了 E2，师傅后来的方向生效。':
        (a.includes(2)?'调阅时拿到了 E2，整理时把它删掉了。':'调阅这一段时没有拿到 E2。')+
        (outcome==='right'?'机器沿用 E1，织回了旧样。':'送进来的内容没有方向依据。')
      s.views.unshift({from:numbers(a),how:filters[s.filter],sent,prediction:s.guess,outcome,reason})
      s.news='试织 '+s.views.length+'。'+guess[outcome]+'。'+(s.guess===outcome?'和预判相同。':'和预判不同。')+reason
      s.guess=''
    }
  }
  function swatch(x,i){
    return `<div class="lm-copy"><b>试织 ${i} · 预判${guess[x.prediction]}</b>
      <p>取回 ${x.from}。${x.how}。</p>
      <p>实际交给下一轮</p>${x.sent.length?ledger(x.sent):'<p>没有保留下来的事件。</p>'}
      ${x.outcome==='stop'?'':band(x.outcome==='left'?2:1)}
      <p><b>${guess[x.outcome]}。</b>${x.reason}</p></div>`
  }
  function windowPage(){
    const positions={1:'E1　初稿',2:'E2　改口',3:'E3　文件名',4:'E4　保存'}
    return `<section id="loom-cut">
      <h2>会话里有四条，下一轮看见哪几条？</h2>
      <p>换一个问题。师傅想按最初四条记录再织一小段，看看新一轮拿到了什么。这里只取停顿前的副本，上一节的工作盘、库和核样都不会被改动。</p>
      ${lab('cut','从会话抽取事件并试织',`
        <b>会话原卷 · 到 E4 为止</b>
        ${ledger([1,2,3,4])}
        ${pair(choice('start','从哪一条开始',positions),choice('until','读到哪一条',positions))}
        ${bar(main('fetch','把这一段交给控制循环'))}
        ${display('pulled')}
        <p>试织机只读下一次请求里保留的原话。按最后一条明确的方向织，没有方向就停。这里只模拟这条规则，真实模型还可能理解错。</p>
        ${pair(choice('filter','控制循环如何整理',filters),choice('guess','按这次请求会织成什么',guess))}
        ${bar(main('weave','发给试织机，留一块样'))}
        ${reply('cut-news')}
        ${display('woven')}
        ${tools('cut','清空试织记录')}
      `)}
      <p>图 3 左面的 Session 把事件交给右面的 Harness。还有下一段路，Harness 可以先重排、压缩或裁剪，再把内容交给模型。图 2 的 <code>getEvents(session_id)</code> 只写了返回待处理事件。正文第 74–76 行还说，可以接着上次的位置读，往前退几条，或回到某个动作之前重读。上面的起止选择是对这段文字的演示。</p>
      <p>如果为了复用提示缓存而把不常变的材料放在前面，或者为了节省窗口只留摘要，将来仍可能需要那条改口。保住原卷就能换个读法。要解释旧答案，最好另查当时实际送进窗口的那份请求。</p>
      ${bar(media(3,'事件交给谁'))}
      <h3>为何把这一步留给随时能换的循环？</h3>
      <p>作者举了一个亲历的例子。Sonnet 4.5 快到窗口上限时容易提前收工，团队索性清空窗口、写下交接材料。改用 Opus 4.5 后，这个倾向已大为减弱。三月的前作说，他们取消了固定换窗，靠自动压缩继续，仍分段开发、逐段验收。</p>
      <p>四月的文章把这种设计叫作 <b>Meta-Harness</b>。它借了操作系统的思路。换了存储介质，程序还可以读文件。未来换了模型或控制循环，仍可以读会话、调用执行环境。换窗和压缩要不要留，可以在同一批跨天任务上重试，观察漏掉几次改口、要补读多少材料、重做多少份工件。</p>
      ${cite(own('s2-5','会话与窗口'),source('source/Anth-10/s2-2','三月的长任务实验'),source('learn/0/5/sec-5-6','全景 · 同一记录的两种读法'))}
    </section>`
  }

  const tasks={speak:'先回一句，再交试样',talk:'只答针法，不试织',silent:'等试样做好才回一句'}
  const mounts={cold:3,hot:0,slow:7}
  const calls={near:0,far:1,long:3}
  const estimates={'':'先预判',sooner:'更早',even:'同一刻',later:'更晚'}
  const seconds=d=>Object.fromEntries(Object.entries(d).map(([k,n])=>[k,n+' 秒']))
  const stages={mount:'备机',read:'读会话',think:'模型',rpc:'额外往返',work:'试织'}
  const timeStart=()=>({job:'speak',prep:'cold',extra:'near',first:'',end:'',current:null,past:null,news:''})
  function duration(s,lazy){
    let t=0,first=0
    const steps=[]
    const use=(kind,n)=>{
      if(n)steps.push({kind,n,start:t})
      t+=n
    }
    if(!lazy)use('mount',mounts[s.prep])
    use('read',1)
    use('think',1)
    if(s.job!=='silent')first=t
    if(s.job==='talk')use('think',2)
    else{
      if(lazy){use('mount',mounts[s.prep]);use('rpc',calls[s.extra])}
      use('work',3)
      if(s.job==='silent'){use('think',1);first=t}
    }
    return {first,end:t,steps}
  }
  const timingDelta=(n,m)=>n===m?'even':n<m?'sooner':'later'
  const compareTime=(n,m)=>n===m?'同一刻':(n<m?'早 ':'晚 ')+Math.abs(n-m)+' 秒'
  const tName=x=>tasks[x.job]+'，备机 '+mounts[x.prep]+' 秒，额外往返设为 '+calls[x.extra]+' 秒'
  function clock(s,key,val){
    if(key!=='measure'){
      if(['job','prep','extra'].includes(key)){
        if(s.current)s.past=s.current
        s.current=null;s.first='';s.end=''
        s.news='已换条件，重新估两个时点。'+(s.past?'上次读数在下方。':'')
      }else {
        if(s.current){s.past=s.current;s.current=null}
        s.news=''
      }
      s[key]=val
      return
    }
    if(!s.first||!s.end){s.news='首个响应和整件做完，请分别估一次。';return}
    const a=duration(s,false),b=duration(s,true)
    const describe=(key,title)=>title+compareTime(b[key],a[key])+'，'+(s[key]===timingDelta(b[key],a[key])?'预判相符。':'与预判不同。')
    const note=s.job==='talk'?'只答针法，按需方案没有调用工作机，额外往返也没发生。':
      (s.job==='speak'?'按需方案在答话后才开始备机。':'两套方案都等试样做好才开口。')+
      (calls[s.extra]?'这次还要把调用的额外往返算进去。':'两条路付了相同的备机时间。')
    s.news=describe('first','按需备机，首个响应')+describe('end','整件做完')+note
    if(s.current)s.past=s.current
    s.current={job:s.job,prep:s.prep,extra:s.extra,first:s.first,end:s.end,a,b}
  }
  const position=n=>n*100/16+'%'
  function timeline(t,title){
    return `<div class="lm-line">
      <p><b>${title}</b>　首字 ${t.first} 秒 · 完成 ${t.end} 秒</p>
      <div class="lm-track" aria-hidden="true">
        ${t.steps.map(x=>`<i class="lm-seg lm-${x.kind}" style="left:${position(x.start)};width:${position(x.n)}"></i>`).join('')}
        <svg class="lm-caret${t.first===16?' lm-last':''}" aria-hidden="true" viewBox="0 0 16 14" style="left:${position(t.first)}" stroke="currentColor" fill="none" stroke-width="2" stroke-linejoin="round"><path d="${t.first===16?'M2 2H14V12Z':'M2 2H14L8 12Z'}"/></svg>
        <i class="lm-fin${t.end===16?' lm-last':''}" style="left:${position(t.end)}"></i>
      </div>
      <small>${t.steps.map(x=>stages[x.kind]+' '+x.n).join(' + ')} = ${t.end} 秒</small>
    </div>`
  }
  function timingResult(x){
    return `<figure class="lm-clock">
      <figcaption>本次预判　首字${estimates[x.first]}，完成${estimates[x.end]}。两条线都从接单算起。</figcaption>
      <div class="lm-key">${Object.entries(stages).map(([k,v])=>`<span><i aria-hidden="true" class="lm-${k}"></i>${v}</span>`).join('')}</div>
      <div class="lm-ruler" aria-hidden="true"><span>0</span><span>4</span><span>8</span><span>12</span><span>16 秒</span></div>
      ${timeline(x.a,'先备机')+timeline(x.b,'按需备机')}
      <figcaption>倒三角是第一枚响应 Token，末端竖线是本次完成。每一段的秒数写在同一行的算式里。</figcaption>
    </figure>`
  }
  function latency(){
    return `<section id="loom-time">
      <h2>先说一声“收到”，试样会早到吗？</h2>
      <p>早期每开一个会话，都要先准备容器，拉代码、起进程、取待办。后来，把待办从会话取回来就能开始推理，需要用到工作机时再准备。若这班只回答一个问题，连机都不用开。</p>
      ${lab('time','按秒比较两种启动次序',`
        <b>布行的一次试跑 · 假设各步串行</b>
        <p>读会话用 1 秒，模型用 1 秒开口或选工具。纯文字再写 2 秒交卷。试织用 3 秒，若等做完才开口，最后还要 1 秒。两种方案的备机用时相同，只有按需方案调用工作机时才加额外往返。</p>
        ${choice('job','这一班做什么',tasks)}
        ${pair(choice('prep','备机用时',seconds(mounts)),choice('extra','额外往返',seconds(calls)))}
        <p>改成按需备机，和先备机相比，这两件事分别什么时候发生？</p>
        ${pair(choice('first','看见第一个字',estimates),choice('end','整件做完',estimates))}
        ${bar(main('measure','对齐两条时间线'))}
        ${reply('time-news')}
        ${display('timing')+display('old-time')}
        ${tools('time','重开计时')}
      `)}
      <p class="ft-note">秒数全是练习假设。这里只计给人看的首个响应，工具选择过程不算开口。文章没有给出中间工具消息的计时细节。时间线上不含排队、并行预取和故障重试。</p>
      <h3>原文里的两个百分数能回答哪一问？</h3>
      <p>第 82–84 行把 TTFT 定义为从接下工作到产生首个响应 Token 的时间。在这套托管架构下，<b>中位数约降 60%，第 95 百分位降幅超过 90%</b>。后面那个数说的是等待较久的一端。它没有说九成任务都更早交卷。</p>
      <p>文中没有给绝对秒数、样本量、观察期、预热条件和调用容器的任务占比，也没有把每一项改动的贡献单独拆开。拿这篇文章做部署决定，我会先用相同材料按是否调用工作机分组，记首字、首件可验样品、整单完成和失败重试。对一开工就得频繁读写小文件的团队，如果本地方案恢复可靠、交样更快，我会保留本地方案。</p>
      <p>还有一种路。Google Cloud 十月介绍的 Agent Compute Engine 可把空闲环境挂起，在下一次工具调用时恢复。保留机器里的现场，和按资源引用准备一台空机器，能接上的文件会不同。不能把这里的秒数拿去给两家排快慢。</p>
      ${cite(own('s3-1','原始数字与未披露的条件'),source('learn/2/1/sec-1-1','工程 · 第一条有效证据'),source('source/Goog-06/s2-5','十月的挂起与恢复'))}
    </section>`
  }

  const shelves={pear:'梨园卷',bamboo:'竹谱卷',bell:'钟录卷'}
  const decisions={'':'选你的处置',east:'在东台拍一张',west:'在西台拍一张',archive:'用已入库的原片交卷',wait:'先停拍，查原指令'}
  const volumes={
    pear:{
      ref:'L18',where:'西',last:'东',proof:'L18 没有执行，以后也不会再执行。片库仍缺本卷正本第 18 页。',answer:'west',
      docs:['tip','place','memo','job','old'],effect:'move',then:'east',
      changes:{again:'会话又记了同一笔请求，设备没有新回执',other:'东台交回正本原片，页码核为第 17 页',move:'交接后两册对调，东台现放着这卷正本'},
      why:'L18 已确定没拍。交接后正本在西台，旧机位已经不准。新签字若把正本改到东台，就得换到东台。'
    },
    bamboo:{
      ref:'Z18',where:'东',last:'西',proof:'设备受理 Z18，结果仍待查询。尚未取得终单。',answer:'wait',
      docs:['job','memo','old','place','tip'],effect:'found',then:'archive',
      changes:{found:'片库核清原片，正本第 18 页已入库',again:'值班簿更正，控制进程提前一分钟退出',other:'片库核清原片，试拍本第 18 页入库'},
      why:'Z18 可能已经拍过。即使东台拿着正本，仍应先查。拿到 Z18 同一页的原片，就可以交卷。'
    },
    bell:{
      ref:'ZL18',where:'西',last:'西',proof:'片库确认 ZL18。正本第 18 页原片已入库，逐页核对无误。',answer:'archive',
      docs:['memo','old','tip','job','place'],effect:'amend',then:'wait',
      changes:{other:'东台移交原有试拍本，改放下一卷试拍本',amend:'片库更正为第 17 页，本页仍待核查',again:'接班窗口的摘要省略了第 18 页的记录'},
      why:'原片已经在库里，今天的机位不影响交卷。片库若更正为别页，ZL18 的结果就重新待核。'
    }
  }
  const papers=['job','memo','place','old','tip']
  const firstBook=()=>({book:'pear',marks:[],action:'',note:'',ok:false,change:'',newAction:'',reason:'',archive:[]})
  function slips(s){
    const x=volumes[s.book]
    const slips={
      job:['设备和片库对账',x.proof],
      memo:['会话最后一条','已向设备提交 '+x.ref+'。'],
      place:['交接后签字清点',x.where+'台放着本卷正本，第 18 页。另台是试拍本。'],
      old:['昨晚清点',x.last+'台放着本卷正本，第 18 页。'],
      tip:['工具目录','两台设备都提供“拍当前页”。']
    }
    return x.docs.map(k=>`<button type="button" data-loom="doc-${k}" aria-pressed="${s.marks.includes(k)}">
      <span aria-hidden="true">${s.marks.includes(k)?'✓':'＋'}</span><span><b>${slips[k][0]}</b>${slips[k][1]}</span></button>`).join('')
  }
  const flipChoice=s=>choice('change','只加哪张新单，会改变你的决定？',{'':'挑一张新单',...volumes[s.book].changes})
  function assess(s,k,v){
    if(k==='book'){
      Object.assign(s,firstBook(),{book:v,archive:s.archive})
      return
    }
    if(k==='action'||k.startsWith('doc-')){
      if(k==='action')s.action=v
      else{
        const paper=k.slice(4)
        if(!papers.includes(paper))return
        s.marks=s.marks.includes(paper)?s.marks.filter(z=>z!==paper):s.marks.concat(paper)
      }
      Object.assign(s,{ok:false,note:'',change:'',newAction:'',reason:''})
      return
    }
    const x=volumes[s.book],right=s.action===x.answer
    if(k==='decide'){
      if(!s.action||!s.marks.length){s.note='请把处置意见和依据一起交来。';return}
      if(!right){
        s.note={
          east:'你准备在东台拍摄。东台摆的是正本吗？上笔拍摄有没有可能已经完成？',
          west:'你准备在西台拍摄。西台摆的是正本吗？现在能确定还缺这一张吗？',
          archive:'你准备交卷。能找到这卷正本第 18 页已经入库的记录吗？',
          wait:'你准备停拍查询。'+x.ref+' 的哪一项结果还没确定？'
        }[s.action]+'先复核这项处置，夹入的材料暂不评定。'
        return
      }
      let reason=''
      if(!s.marks.includes('job'))reason='还没有拿出能说明 '+x.ref+' 办到哪一步的底单。'
      else if(s.marks.includes('tip'))reason=x.answer==='west'?'工具同名，能据此看出机器上摆的是哪一本吗？':'工具目录写了设备能做什么。它能补充这一次的对账结果吗？'
      else if(s.marks.includes('old'))reason=x.answer==='west'?'昨晚以后还交接过。那张老清点单能定位今天的正本吗？':x.answer==='wait'?'昨晚的机位，能判定现在这笔指令办到哪一步吗？':'已核到原片。昨晚的机位还会影响今天能否交这张原片吗？'
      else if(s.marks.includes('memo'))reason='会话只写了请求。去掉这张，你手里的对账结果会变吗？'
      else if(x.answer==='west'&&!s.marks.includes('place'))reason='还缺能把拍摄指令送到正确机位的依据。'
      else if(x.answer!=='west'&&s.marks.includes('place'))reason='如果不碰两台机器，调换位置会改变这笔指令的结果吗？请去掉无关材料。'
      s.ok=!reason
      s.note=s.ok?'这份决定有原件支持。再找一张会让你改判的单据。':'处置可保留。'+reason
      return
    }
    if(!s.ok)return
    if(k==='change'||k==='newAction'){s[k]=v;if(k==='change')s.newAction='';s.reason='';return}
    if(k==='test'){
      if(!s.change||!s.newAction){s.reason='先挑一条变化，再写新的决定。';return}
      if(s.change!==x.effect){
        const details={
          pear:{other:'回来的原片是第 17 页，还缺的页码是多少？',again:'会话重复记了一次请求，设备有没有新增执行记录？'},
          bamboo:{other:'页码一样。试拍本的画面能交作正本吗？',again:'控制进程的退出时间改变了设备回执吗？'},
          bell:{other:'换的是东台的试拍本。它能改变库里的正本原片吗？',again:'接班窗口少一行摘要，哪一张片库回联因此失效了？'}
        }
        s.reason=details[s.book][s.change]+'原来的决定仍有依据。'
        return
      }
      if(s.newAction!==x.then){
        const follow={
          pear:{west:'你仍选西台。交接后，西台留下的是哪一册？',archive:'你打算交卷。新单核实的是机器上的书，还是已经入库的原片？',wait:'你打算继续查 L18。调换书的位置，会让已经终止的指令重新生效吗？'},
          bamboo:{east:'你想在东台补拍。片库新核清的原片和待拍页有什么不同？',west:'你想在西台补拍。已核清的那张与待拍的卷别、页码相同吗？',wait:'你还想查 Z18。新单已经确认到了哪一页？交卷还差哪项信息？'},
          bell:{east:'你选了东台。页码更正能证明原指令从未拍到第 18 页吗？',west:'你选了西台。第 17 页已经入库，能据此排除重拍第 18 页的可能吗？',archive:'你仍想交卷。更正后的页码与委托要的那一页相符吗？'}
        }
        s.reason='这张新单确实会改变决定。'+follow[s.book][s.newAction]
        return
      }
      s.reason=x.why
      const record=shelves[s.book]+' · '+x.ref+'。'+decisions[s.action]+'。据设备和片库对账'+(s.marks.includes('place')?'、交接后清点':'')+'。若“'+x.changes[s.change]+'”，就改为“'+decisions[s.newAction]+'”。'
      if(!s.archive.includes(record))s.archive.push(record)
    }
  }
  function camera(){
    const s=firstBook()
    return `<section id="loom-camera">
      <h2>同名的两台设备，交给谁接手？</h2>
      <p>原文最后一张图把两边都叠了起来。一个控制循环能连接多处执行环境，一处环境也能移交给另一个循环。文章用手机、容器和模拟器举例。对模型来说，挑对执行地点比面对一个终端更难。</p>
      ${bar(media(4,'看两边的叠层'))}
      <p>图里没有规定多人能不能同时写。二月 Anthropic 做 C 编译器时，每个 Agent 另有一个容器和本地副本，靠共享仓库里的任务文件协调。九月 OpenAI 介绍 Agents API 时，托管控制循环，计算环境可选官方、合作方或自有设施。选了哪家的机器，仍要核对它手里是哪份材料。</p>
      ${cite(own('s2-6','执行环境的移交'),source('source/Anth-18/s2-2','编译器的分工'),source('source/OAI-12/s2-3','计算环境由谁选'))}
      <h3>书库还缺第 18 页吗？</h3>
      <p>书库有东、西两台翻拍机。一本正本，一本试拍本。上一班提交过拍摄指令，控制进程已退出。你接手这卷的独占操作权。库里可能已补齐原片，也可能还在处理。不能重复拍，试拍本也不能顶替。</p>
      <p>只在旧指令已确定不会执行、这一页仍缺时，才准用正本拍一张。原片入库便可交卷。夹出直接支持当下决定的最少材料，决定拍摄时还要证明正本的位置。试着处理三卷书，看看什么变化足以让你改判。</p>
      ${lab('book','在两台翻拍机之间接手',`
        ${choice('book','换一卷书，已签的记录另存',shelves)}
        ${display('folio','<b>梨园卷 · L18 · 正本第 18 页</b>')}
        <div class="lm-docs" data-lm="slips" role="group" aria-label="夹取或放回原始材料">${slips(s)}</div>
        ${display('count','已夹 0 张')}
        ${choice('action','这次交接后怎么做',decisions)}
        ${bar(main('decide','核对交接意见'))}
        ${reply('book-news')}
        <div data-lm="change-box" hidden>
          <p>从刚才的交接时刻重新推演。更正单取代原记录里对应的那一项，其余事实不变。</p>
        ${display('change-list',flipChoice(s))}
        ${display('correction')}
          ${choice('newAction','换成这条记录后怎么做',decisions)}
          ${bar(main('test','复核改判'))}
          ${reply('flip-news')}
        </div>
        ${display('signed')}
        ${tools('book','重开书库')}
      `)}
      <p class="ft-note">三卷、机位、账单与交接规则都是练习假设。不控制真实设备。每卷可反复核，改选时保留已经签下的记录。</p>
      <p>回到你自己的任务。挑一条“已保存”，试着关掉原进程，换一台空工作机。新来的人从哪儿找到原件？又凭哪一张记录知道，接下来那一步还需不需要做？</p>
      ${cite(own('s6','哪些问题还没解决'),source('learn/2/1/sec-1-5','工程 · 能恢复哪一层'))}
    </section>`
  }

  function mount(host){
    const labs={
      case:{init:outage,apply:recover,start:'inspect'},
      cut:{init:freshCut,apply:splice,start:'start'},
      time:{init:timeStart,apply:clock,start:'job'},
      book:{init:firstBook,apply:assess,start:'book'}
    }
    function land(node,force=false){
      if(!node||node.disabled||node.closest('[hidden]'))return
      if(host.ownerDocument.activeElement!==node)node.focus({preventScroll:true})
      const box=node.getBoundingClientRect()
      if(force||box.top<114||box.bottom>window.innerHeight-16){
        node.scrollIntoView({block:box.height>window.innerHeight-158?'start':'center',inline:'nearest'})
      }
    }
    for(const panel of host.querySelectorAll('[data-lm-area]')){
      const area=panel.dataset.lmArea
      const {init,apply,start}=labs[area]
      const q=sel=>panel.querySelector(sel)
      const box=k=>q(`[data-lm="${k}"]`)
      const ctl=k=>q(`[data-loom="${k}"],[name="lm-${k}"]`)
      const contents=new Map()
      const put=(k,html)=>{
        if(contents.get(k)===html)return
        box(k).innerHTML=html;contents.set(k,html)
      }
      let state=init(),lastBook=''
      const history=[]
      const say=(k,text)=>{const el=box(k);if(el.textContent!==text)el.textContent=text}
      function paint(){
        const s=state
        if(area==='case'){
          put('board',station(s))
          put('fabric',loomResult(s))
          const list=items=>items.length?`<ol>${items.map(t=>`<li>${t}</li>`).join('')}</ol>`:'<p>还没有操作。</p>'
          const prefix=s.known?s.events.length:s.screen
          put('events',`<b>${s.known?'会话原卷':'仅按进度页列出'}</b>
            <ol class="lm-feed">${s.events.slice(0,prefix).map((e,i)=>`<li><b>E${i+1}</b>${e.text}</li>`).join('')}</ol>
            <b>值班员的操作</b>${list(s.log)}`)
          put('record',s.saved?`<div class="lm-stash"><b>先前留底</b><p>${s.saved.title}</p><details><summary>对照当时的操作</summary>${list(s.saved.trail)}</details>
            <b>这一次</b><p>${signature(s)}</p></div>`:'')
          say('case-news',s.news)
        }else if(area==='cut'){
          put('pulled',s.fetch?`<div class="lm-stash"><b>控制循环刚取回</b>${ledger(s.fetch)}</div>`:'')
          put('woven',s.views.length?`<div class="lm-samples">${s.views.slice(0,2).map((x,i)=>swatch(x,s.views.length-i)).join('')}</div>`+
            (s.views.length>2?`<details><summary>查看更早的试样</summary>${s.views.slice(2).map((x,i)=>swatch(x,s.views.length-2-i)).join('')}</details>`:''):'')
          say('cut-news',s.news)
        }else if(area==='time'){
          put('timing',s.current?timingResult(s.current):'')
          const p=s.past
          put('old-time',p?`<div class="lm-stash"><b>上一次 · ${tName(p)}</b>
            <p>先备机，首字 ${p.a.first} 秒，完成 ${p.a.end} 秒。按需备机，首字 ${p.b.first} 秒，完成 ${p.b.end} 秒。</p></div>`:'')
          say('time-news',s.news)
        }else{
          if(lastBook!==s.book){
            put('folio',`<b>${shelves[s.book]} · ${volumes[s.book].ref} · 正本第 18 页</b>`)
            put('slips',slips(s))
            put('change-list',flipChoice(s))
            lastBook=s.book
          }
          for(const k of papers){
            const chosen=s.marks.includes(k),button=ctl('doc-'+k)
            button.setAttribute('aria-pressed',String(chosen))
            button.firstElementChild.textContent=chosen?'✓':'＋'
          }
          say('count','已夹 '+s.marks.length+' 张')
          say('book-news',s.note)
          box('change-box').hidden=!s.ok
          say('correction',s.change?'补件原话　'+volumes[s.book].changes[s.change]+'。':'')
          say('flip-news',s.reason)
          put('signed',s.archive.length?`<div class="lm-stash"><b>已签下的记录</b>${s.archive.map(t=>`<p>${t}</p>`).join('')}</div>`:'')
        }
        for(const node of panel.querySelectorAll('select')){
          const v=s[node.name.slice(3)]
          if(node.value!==v)node.value=v
        }
        ctl(area+'-undo').disabled=!history.length
      }
      function action(e){
        const changing=e.type==='change'
        const target=e.target.closest(changing?'select[name^="lm-"]':'button[data-loom]')
        if(!target||target.disabled||target.closest('[hidden]')||!panel.contains(target))return
        const k=changing?target.name.slice(3):target.dataset.loom
        if(changing&&(target.selectedIndex<0||state[k]===target.value)){target.value=state[k];return}
        const reset=k===area+'-reset',undo=k===area+'-undo'
        let origin
        if(reset){
          state=init();history.length=0
          panel.querySelectorAll('details').forEach(n=>{n.open=false})
        }else if(undo){
          const prev=history.pop()
          if(!prev)return
          state=prev.state;origin=prev.key
        }else{
          const next=copy(state)
          apply(next,k,target.value)
          if(JSON.stringify(next)!==JSON.stringify(state)){
            history.push({key:k,state})
            state=next
          }
        }
        paint()
        if(reset||undo){
          const node=origin&&ctl(origin)
          land(node&&!node.disabled&&!node.closest('[hidden]')?node:ctl(start),true)
          return
        }
        if(changing||k.startsWith('doc-')){land(target);return}
        const outcome=box(k==='test'?'flip-news':area+'-news')
        if(outcome.textContent){
          const a=target.getBoundingClientRect(),b=outcome.getBoundingClientRect()
          const seen=rect=>rect.top>112&&rect.bottom<window.innerHeight-16
          land(seen(a)&&seen(b)?target:outcome)
        }
      }
      panel.addEventListener('click',action)
      panel.addEventListener('change',action)
      paint()
    }
  }
  window.studyFeatures['Anth-11']={
    title:'换掉工作机，“已保存”的原件还在吗？',menu,
    render(){return opening()+interfaces()+windowPage()+latency()+camera()},mount
  }
})()
