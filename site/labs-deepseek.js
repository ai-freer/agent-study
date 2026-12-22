/* DeepSeek reading labs. Numerical comparisons stay inside the stated run.
 * The prototype exercises are local state models, with no actual side effects. */
'use strict'
;window.studyExperiments.register(({lessons,n,ratio,select,check,range,line,mini,caption,chip,chain,ledger,outcome,source,meter,shot})=>{

  const pair = (...items) => '<div class="ds-pair">'+items.map(([name,body])=>
    '<div>'+caption(name)+body+'</div>').join('')+'</div>'
  const tags = (...contents) => '<div class="ds-tags">'+contents.join('')+'</div>'
  const flag = (label,kind,off=false) => '<span class="ds-flag'+(off?' ds-off':'')+'" data-xl-kind="'+kind+'">'+label+'</span>'
  const strip = (names,pick) => '<div class="ds-strip">'+names.map((label,i)=>flag(label,pick(i),!pick(i))).join('')+'</div>'
  const graph = (desc,body) => '<svg class="ds-graph" role="img" aria-label="'+desc+'" viewBox="0 0 336 158">'+body+'</svg>'
  const rule = (x1,y1,x2,y2,cls='ds-grid') => '<path class="'+cls+'" d="M'+x1+' '+y1+' L'+x2+' '+y2+'"/>'
  const tick = (x,y,value,end='middle') => '<text x="'+x+'" y="'+y+'" text-anchor="'+end+'">'+value+'</text>'
  const pts = (xy,cls,active,square=false) => {
    const points=xy.map(([x,y])=>x+','+y).join(' ')
    return '<g class="'+cls+'"><polyline points="'+points+'"/>'+xy.map(([x,y],i)=>
      (i===active?'<circle class="ds-ring" cx="'+x+'" cy="'+y+'" r="7"/>':'')+
      (square?'<rect x="'+(x-3.4)+'" y="'+(y-3.4)+'" width="6.8" height="6.8"/>':'<circle cx="'+x+'" cy="'+y+'" r="3.7"/>')
    ).join('')+'</g>'
  }
  const sides = (a,b) => '<div class="ds-legend"><span>● '+a+'</span><span>■ '+b+'</span></div>'

  lessons['DS-01']={
    title:'同叫「极简」，旧轨迹还能照跑吗？',
    intro:'试着把 8 月预览版的工具请求拿到 9 月的评测环境里。只看模式名，再展开当时真正开放的工具。',
    refs:source('DS-01','s2-2','四种预设')+source('DS-17','s3-1','表 4 与附录 B.1'),
    fields:[
      select('tool','旧轨迹请求',['专用编辑器','Shell']),
      select('record','回放证据',['只看模式名','展开工具表'],1)
    ],
    read({tool,record}){
      const command=tool?'bash':'str_replace_editor'
      const snapshot=(label,tools)=>[label,
        line('mode · minimal')+
        (record?tags(...tools.map(name=>flag(name,name===command?'tool':'env')))+
          mini(tools.includes(command)?'有这个调用入口。':'没有同名入口。'):
          tags(flag('工具表未记录','env',true))+mini('能否原样调用，待核对。'))]
      const match=tool?'两边都有这个入口':'第二份配置少了编辑器'
      return outcome('模拟请求 · '+command,record?match:'单看模式名无法判断',
        pair(snapshot('8 月 · 预览版',['bash','str_replace_editor']),snapshot('9 月 · 论文配置',['bash']))+
        mini('两份清单来自预览版截图和论文的具体配置。这里只检查工具是否声明。'),
        !record?'展开工具表，核对这条调用要找的名字。模式名相同，不能据此把一次失败归因于模型。':
        tool?'两边都声明了 bash。复测前仍要核对参数格式、工作区权限和系统提示，入口同名也可能表现不同。':
        '旧轨迹不能照抄。模型仍可能用 Shell 完成编辑，但换路径后的结果要单独测。比较模型前先保存实际工具和上下文快照。')
    }
  }

  // DS-02 §7.1. P50/P95 are minutes on the scaled synthetic workload.
  const routeRuns=[
    ['双层直通',12.4,15.7,2323],['双层经路由',12.6,15.5,3177],
    ['单会话',20.4,29.5,605],['单会话优先委派',13.8,29.0,1082]
  ]
  lessons['DS-02']={
    title:'绕过 Router，省下的是哪笔开销？',
    intro:'同一组合成群聊与 CI 消息，约 300 条中有约 20 条工作请求。以订阅直通为基准，切换调度方式与观察指标。',
    refs:source('DS-02','s3-1','调度消融')+source('DS-02','s2-3','直通路径'),
    fields:[
      select('alt','对照方案',['取消直通','单会话','单会话优先委派']),
      select('metric','衡量指标',['P50','P95','读缓存'],2)
    ],
    read({alt,metric}){
      const a=routeRuns[0],b=routeRuns[alt+1],unit=metric===2?' 万 tokens':' 分钟'
      const show=v=>metric===2?n(v):v.toFixed(1)
      const plot=(r,ref)=>meter(r[0],r[metric+1],metric===2?3400:32,show(r[metric+1])+unit,ref?'context':'env',!ref)
      const delta=b[metric+1]-a[metric+1]
      const verdict=metric===2?(delta>0?'多读 ':'少读 ')+Math.abs(delta/a[3]*100).toFixed(1)+'%':
        (delta>0?'多等 ':'少等 ')+Math.abs(delta).toFixed(1)+' 分钟'
      const labels=[['P50','P95','读缓存'][metric],'相对双层直通']
      const flow=alt===0?chain([['跟进消息','human'],['Router','model'],['Worker','tool']]):
        chain([['新请求','human'],['单会话','model'],[alt===1?'5 轮均未委派':'5 轮中 4 轮委派','tool']])
      return outcome(labels.join(' · '),verdict,plot(a,true)+plot(b,false)+
        shot('对照方案的处理路径',flow)+
        mini('每种方案运行 5 次。编码用耗时工具模拟，消息间隔和工作时长按 1/4 缩放。P95 描述较慢的那端。'),
        alt===0?'去掉直通，读缓存量从 2,323 万增加到 3,177 万，P95 却从 15.7 分钟变为 15.5 分钟。换成以不直通为分母，开启直通约少读 27%。':
        alt===1?'单会话少读了很多缓存，但串行处理拉长了等待。这个实验比较调度开销，没有测代码质量。':
        '提示能鼓励委派，仍有一轮由入口亲自处理工作。两层架构把入口与执行拆开，代价是维护多份会话。')
    }
  }

  lessons['DS-03']={
    title:'插件有几万个，怎么估自己要读多少？',
    intro:'先把 GitHub 与 npm 上的公开插件去重。再为一个工作区选常驻工具数，算一笔每次请求都要携带的说明开销。',
    refs:source('DS-03','s3-1','图 3 统计口径')+source('DS-03','s5','插件与缓存'),
    fields:[
      select('dedup','公开包计数',['直接相加','按原图去重'],1),
      range('tools','常驻工具',10,200,10,40,' 个',[10,40,100,200]),
      select('size','单个工具描述',['简表 30 tokens','全文 250 tokens'])
    ],
    read({dedup,tools,size}){
      const unit=size?250:30
        const sets=dedup?[['GitHub 独有',164,'env'],['重合',130,'context'],['npm 独有',55,'model']]:
        [['GitHub',294,'env'],['npm',185,'model']]
      const band='<div class="ds-stack" aria-hidden="true">'+sets.map(([,v,k])=>
        '<i data-xl-kind="'+k+'" style="width:'+ratio(v,479)+'"></i>').join('')+'</div>'
      const list=tags(...sets.map(([label,v,k])=>flag(label+' '+(v/100).toFixed(2)+' 万',k)))
      return outcome('公开插件 · 截至 11 月 4 日',dedup?'去重估计 3.49 万':'两处相加 4.79 万',
        band+list+mini('两处重合约 1.30 万。横条以两处数量之和为全长，原图数字经过取整。')+
        shot('假设 · 我的工作区每次请求',meter('常驻说明',tools*unit,50000,n(tools*unit)+' tokens','tool')+
          line(tools+' 个 × '+unit+' tokens ＝ '+n(tools*unit)+' tokens')),
        (dedup?'去重只能估计公开包的数量。':'同一插件可能同时发布在两个平台，直接相加会重复计算。')+
        '工具数和描述长度是教学假设。公开包数、安装率都不能代替常驻工具数，实际费用还取决于缓存和复用。')
    }
  }

  // Approximate coordinates from the archived chart, not a controlled ablation.
  const flashRuns=[
    [[[.47,74.4],[.57,76.2],[.79,80.6]],[[.24,80.5],[.32,83.2],[.36,82.9]]],
    [[[1.12,33.4],[1.37,33.4],[1.46,39.2]],[[.66,47.7],[.84,51.4],[.97,61.1]]]
  ]
  lessons['DS-04']={
    title:'把推理开到 Max，这一次值得等吗？',
    intro:'选一种任务，分别移动两个版本的推理档位。图中越靠左，耗时越短。越靠上，解决率越高。',
    refs:source('DS-04','s3-1','性能与耗时图')+source('DS-04','s5','并发执行条件'),
    fields:[
      select('bench','任务集',['DeepSWE v1.1','Terminal-Bench 4.1']),
      select('before','1017 版本',['Low','High','Max'],2),
      select('after','1214 版本',['Low','High','Max'],1)
    ],
    read({bench,before,after}){
      const [old,recent]=flashRuns[bench],a=old[before],b=recent[after]
      const x=t=>38+(t-(bench ? .5 : .15))*(bench?273:390)
      const y=v=>128-(v-(bench?30:70))*(bench?3.2:6.5)
      const coords=list=>list.map(([t,v])=>[x(t),y(v)])
      const grid=(bench?[30,40,50,60]:[70,75,80,85]).map(v=>rule(38,y(v),316,y(v))+tick(32,y(v)+3,v+'%','end')).join('')+
        (bench?[.6,.8,1,1.2,1.4]:[.2,.4,.6,.8]).map(t=>tick(x(t),147,t)).join('')
      const row=(label,pt)=>label+' 约 '+pt[0]+' 小时，解决率约 '+pt[1]+'%'
      const plot=graph(row('1214',b)+'。'+row('1017',a),grid+
        pts(coords(recent),'ds-series-a',after)+pts(coords(old),'ds-series-b',before,true))
      return outcome('1214 相对 1017 · 读图估值','约少等 '+((a[0]-b[0])*60).toFixed(1)+' 分钟',
        sides('1214','1017')+plot+mini('横轴为小时，纵轴为解决率。圆圈标出所选档位，每组从左到右为 Low、High、Max。')+
        ledger([['1214 版本',row('',b)],['1017 版本',row('',a)]]),
        (bench?'这组任务里，1214 的 Max 点明显高于 High。':'DeepSWE 中，1214 的 Max 比 High 略慢，解决率点位也没有更高。')+
        '图面估值不适合判断微小分差是否显著。两版本同时改变了多项条件，不能把全部提速归给并行调用。')
    }
  }

  lessons['DS-05']={
    title:'少打扰团队，哪些消息仍然要发？',
    intro:'模拟一次已获准的排查。群里有接单、两条过程更新和一条收尾消息。改变通知策略，看看需要人决定的事会不会被藏起来。',
    refs:source('DS-05','s4','打断时机')+source('DS-05','s2-3','面板原则'),
    fields:[
      select('style','群消息策略',['逐步播报','只发必要消息','全程静默'],1),
      select('end','排查结果',['有结论','需要决定','无法完成'],1),
      check('health','收尾后，后台监控发现消息来源已失联')
    ],
    read({style,end,health}){
      const events=['已接单，核对最新构建。','正在拉取日志。','正在比较两个版本。',
        ['已有复现步骤，可以查看。','需要你决定，回退还是继续排查？','缺测试权限，本次无法完成。'][end]]
      const spoken=events.map((_,i)=>!style||(style===1&&(i===0||i===3)))
      const timeline='<div class="ds-talk">'+events.map((message,i)=>
        '<div data-xl-kind="'+(i===3&&end?'human':'env')+'"'+(spoken[i]?'':' class="ds-silent"')+'>'+
        '<span>'+(spoken[i]?'群里可见':'仅记录')+'</span><div>'+message+'</div></div>').join('')+'</div>'
      return outcome('原型原则 · 一次模拟任务','群里收到 '+spoken.filter(Boolean).length+' 条',
        timeline+shot('另看监督面板',health?tags(chip('消息源失联 · 需要检查','human')):mini('本例没有健康异常，面板不增加提示。')),
        (style===2?'全部静默还会掩盖'+['可用的结果','必须由人拍板的选择','需要处理的失败'][end]+'。':
        style===0?'两次过程更新都没有改变同事接下来的决定。':'接单时说明要做什么，之后等到有结果、待决定或无法继续时再发。')+
        (health?'通信故障需要独立提示，即使群里没有新消息。':'这里统计消息数量，未测真人耗时。'))
    }
  }

  lessons['DS-06']={
    title:'哪条线能让已结束的工单重新工作？',
    intro:'工单 42 只负责排查登录超时。给它送来一条新消息，沿着线程关系追踪去向。假设原授权复核通过，没有其他工单接手。',
    refs:source('DS-06','s2-4','订阅路由')+source('DS-07','s2-2','消息归属'),
    fields:[
      select('phase','工单 42',['在办','自然结束','人已叫停'],1),
      select('thread','消息在哪儿',['工单自己的线程','仅作背景的订阅','只有关联线索']),
      select('actor','消息类型',['人的跟进','CI 状态'])
    ],
    read({phase,thread,actor}){
      const direct=thread===0,stopped=phase===2
      const wake=phase===1&&direct&&!actor
      const delivered=(!phase&&thread<2)||wake
      const assigned=delivered&&direct&&!actor
      const result=stopped?'原工单保持停止':wake?'原工单恢复':phase?'原工单不恢复':
        delivered?'原工单收到消息':'消息不进入原工单'
      const connection=['自身订阅','背景订阅','关联线索'][thread]
      const why=stopped?'用户叫停后，这张工单不再收消息。新工作要另行接单。':
        thread===2?'关联只帮助查找证据，本身没有投递权。':
        thread===1?'背景订阅能给在办任务补材料，不能唤醒已经结束的工单，也不会扩大授权。':
        actor?'CI 消息可以给在办工单补上下文，但不能唤醒已结束的工单。自动消息有独立的准入判断。':
        '人的跟进可以由原执行者接续。若改成修复另一个系统，仍需交回重新评估。'
      const path=chain([[actor?'CI 状态':'人的跟进',actor?'env':'human'],
        [connection,'context',thread===2],[wake?'恢复 42':delivered?'送达 42':'42 不收','tool',!delivered]])
      return outcome('原型推演 · 只看工单 42',result,path+
        ledger([
          ['消息用途',assigned?'原执行者判断是否在范围内':delivered?'仅作参考，不增加权限':'未交给这张工单'],
          ['新工作',actor?'自动消息另走准入判断':assigned?'已由原工单持有，暂不另开单':thread===1&&delivered?'背景消息不能当作原任务的委托':'另走评估，不能直接接单'],
          ['原授权',stopped?'已撤回':'只限登录超时排查']
        ]),why)
    }
  }

  // Keep the admission decision independent of an existing ticket's mandate.
  lessons['DS-07']={
    title:'关掉主动接单，旧任务会一起停吗？',
    intro:'一张工单此前由规则自动接下。现在改动接单模式，同时来了一条独立的新消息。假设来源仍在监听，规则一直有效，推断候选都匹配规则。',
    refs:source('DS-07','s2-4','接单模式')+source('DS-07','s2-6','恢复与停止'),
    fields:[
      select('mode','当前模式',['auto 自动','observe 观察','off 关闭'],2),
      select('candidate','另一条新消息',['名单内点名','可推断请求','默认忽略的访客']),
      select('ticket','原工单',['仍在执行','正常结束后有人跟进','面板已叫停'])
    ],
    read({mode,candidate,ticket}){
      const fresh=candidate===0?'可按显式请求办理':candidate===2?'准入表忽略':
        ['评估通过，可接单','仅记为可能接单','不产生推断候选'][mode]
      const stopped=ticket===2,revoked=ticket===1&&mode>0
      const previous=stopped?'已停止':revoked?'重验不通过':ticket?'允许原单恢复':'仍在执行'
      const basis=stopped?'面板指令直接撤回授权。':revoked?'原单靠推断接下，恢复要求仍为 auto。跟进消息须重新评估。':
        ticket?'原规则和自动接单条件仍成立。':mode?'在办任务收到变更通知，授权未自动撤回。':'策略未收紧，仍受原范围约束。'
      const incoming=candidate===0?'名单内明确点名，三个模式都能受理。':
        candidate===2?'假设访客不在名单内，且没有单独开放点名权限。':'没有显式点名，是否受理由模式和规则共同决定。'
      return outcome('原型推演 · '+['auto','observe','off'][mode]+' · 原工单',previous,pair(
        ['新消息 · 入口',tags(chip(fresh,candidate?'model':'human'))+mini(incoming)],
        ['原工单 · 授权',tags(chip(previous,revoked||stopped?'human':'tool'))+mini(basis)]),
        '接单设置决定新请求怎样进入。面板停止直接作用于旧工单，群里一句「停一下」还要经过判断。生产系统若要求即时撤权，应在执行端另做复核。')
    }
  }

  lessons['DS-08']={
    title:'第一条消息发不出去，后面两条等多久？',
    intro:'模拟一条暂时失败的接单确认。后面还有同一工单发往同一会话的结果，以及另一张工单的通知。改变连续失败次数，试试内部转发的顺序规则。',
    refs:source('DS-08','s2-7','故障与排队')+source('DS-08','s5','保持顺序'),
    fields:[
      select('channel','队列类型',['对外消息','同类内部转发']),
      range('attempt','连续失败',1,8,1,2,' 次',[1,2,3,8]),
      check('success','下一次重试成功')
    ],
    read({channel,attempt,success}){
      const delay=Math.min(channel?60:300,(channel?2:5)*2**(attempt-1))
      const blocked=channel||attempt<3
      const allowed=success?2:channel?0:blocked?1:2
      const state=[success?'重试成功':'待重试',success||!blocked?'可继续':'仍等待',success||!channel?'可继续':'仍等待']
      const labels=channel?['转发甲','转发乙','转发丙']:['42 · 确认','42 · 结果','43 · 通知']
      const queue='<div class="ds-queue">'+labels.map((name,i)=>
        '<div data-xl-kind="'+(state[i]==='待重试'?'human':state[i]==='仍等待'?'env':'context')+'">'+name+'<b>'+state[i]+'</b></div>').join('')+'</div>'
      return outcome('原型推演 · 后续两条',allowed+' 条可继续',queue+
        line('第 '+attempt+' 次失败 → 等 '+delay+' 秒 → '+(success?'重试成功':'再试一次'))+
        mini('本例只考虑短暂故障。「可继续」表示不再被队首挡住，送达仍要看回执。'),
        channel?'同类内部转发严格保序，连续三次失败会报告问题，后续仍须等第一条成功。重试间隔上限为 60 秒。':
        '其他工单不受牵连。同一工单发往同一会话的后续消息，等到第一条成功或连续失败三次后即可继续。原消息仍会重试，最长间隔 300 秒。')
    }
  }

  const promptLayers=['共享与角色','团队约定','订阅与回复','派单','准入','交接','环境','策略']
  lessons['DS-09']={
    title:'改了提示词，下一次请求能读到哪一版？',
    intro:'团队正在编辑第 5 版。模拟一次保存，再查看主会话和执行器各自读到的提示层。假设已有启用的接单规则。',
    refs:source('DS-09','s2-3','组装顺序')+source('DS-09','s2-6','版本与校验'),
    fields:[
      select('change','拟改内容',['修改团队约定','删掉策略里的 {rules}','改变策略模板的措辞']),
      select('role','观察对象',['主会话','执行器']),
      check('stale','编辑期间，别人已保存第 6 版')
    ],
    read({change,role,stale}){
      const valid=!stale&&change!==1,section=change?7:1,visible=!role||!change
      const labels=promptLayers.map((name,i)=>role&&i===3?'执行':name)
      const shown=labels.map((v,i)=>role&&(i===4||i===7)?v+' · 省略':(i+1)+' '+v)
      const update=valid&&visible
      const picture=strip(shown,i=>role&&(i===4||i===7)?'':update&&section===i?'context':'env')
      const reason=stale?'基准版本已旧，保留草稿，对比最新内容再保存。'+(change===1?'草稿还缺必填占位符。':''):
        change===1?'启用规则时策略模板必须包含 {version}、{mode}、{rules}，缺少其中一项会被拒绝。':
        role&&change?'保存成功。策略模板在主会话末段生成，执行器不加载这两层准入与策略内容。':
        '下一次模型请求会读最新配置。新版本不会主动唤醒会话，提示词也改不了宿主强制执行的权限。'
      const result=valid?update?'新内容随下次请求生效':'已保存，该角色不读':'保存被拒，保留草稿'
      return outcome('原型推演 · '+(role?'执行器':'主会话'),result,picture+
        mini('虚线表示该角色省略的组装位置。'+(update?'高亮第 '+(section+1)+' 层为本次变更。':'本次编辑未进入这个角色的提示。'))+
        ledger([['当前版本',stale?'第 6 版 · 他人保存':valid?'第 6 版 · 本次保存':'第 5 版'],
          ['本次修改',change===0?'团队约定':change===1?'移除了 {rules}':'策略模板的说明文字']]),reason)
    }
  }

  lessons['DS-10']={
    title:'监督面板上的数字，点进去对得上吗？',
    intro:'现在是今天 10 点。三条被过滤的消息分别发生在昨天 9 点、昨晚 8 点和今天 8 点。另有一条跟进消息要查去向。',
    refs:source('DS-10','s2-2','重评与重试')+source('DS-10','s5','计数与列表'),
    fields:[
      select('scope','概览统计',['今天零点起','过去 24 小时'],0),
      select('event','跟进记录',['已投递，无决定或确认','输入投递失败','已得到有效决定'])
    ],
    read({scope,event}){
      const badge=scope?2:1
      const rows=['昨天 09:00','昨天 20:00','今天 08:00']
      const track=(label,count)=>'<div class="ds-audit"><b>'+label+' '+count+' 条</b>'+
        rows.map((time,i)=>flag(time,i>=3-count?'context':'env',i<3-count)).join('')+'</div>'
      const actions=['重新评估','重试投递','查看决定']
      const why=['消息已进入系统，但没有有效判断或执行器确认。可以转回 Eval，让它重新判断去向。',
        '这张在办工单的输入未送达。用 Retry 重新派工，接收仍在等待的输入。',
        '已有有效判断，先检查决定和理由，无须仅因看到这条记录就重复执行。'][event]
      return outcome('原型推演 · 过滤记录',scope?'计数与列表一致':'点开后多出 1 条',
        track('概览',badge)+track('来源',2)+mini('虚线表示窗口外的记录。来源详情始终按过去 24 小时显示。')+
        shot('另一条跟进 · 可用动作',tags(chip(actions[event],'human'))+mini(why)),
        (scope?'两个入口共用同一时间范围，数量对齐。':'昨晚的记录在 24 小时内，却落在今天零点之前。')+
        '判断是否需要人处理，还要看具体记录的去向。')
    }
  }

  lessons['DS-13']={
    title:'游标越过第 20 条，就能读到全部消息吗？',
    intro:'这一页有 20 条消息，只有第 4 条格式不合法。先看原型的逐条解析，再模拟读到第 10 条后断电。假设其他消息都在接收范围内。',
    refs:source('DS-13','s2-11','轮询与游标')+source('DS-13','s5','坏消息处理'),
    fields:[
      select('malformed','第 4 条',['跳过并计数','留存待修复','整页拒收']),
      select('stop','观察时刻',['完整一轮','中途断电','断电后重读']),
      check('stable','重读时沿用原始消息 ID',true,s=>s.stop===2&&s.malformed!==2)
    ],
    read({malformed,stop,stable}){
      const all=malformed===2,replayed=stop===2&&!all
      const examined=all?0:stop===1?10:20
      const stored=examined?examined-1:0,extra=replayed&&!stable?9:0
      const cursor=examined===20?20:0
      const detail=all?'整页校验失败，修复之前重复读取仍会失败。':
        malformed?'单独保存，修好后仍待补录。':'计为不可读。即使本轮显示就绪，也要单独追查。'
      const tiles=Array.from({length:20},(_,i)=>{
        const k=i+1,broken=k===4,duplicated=extra&&k<=10&&!broken
        const style=broken?'human':duplicated?'tool':k<=examined?'context':'env'
        return '<i data-xl-kind="'+style+'" class="'+(k>examined?'ds-off':'')+'">'+(broken?'×':k)+(duplicated?'⁺':'')+'</i>'
      }).join('')
      const reason=all?'整页拒收用于对比。有效消息也没能入库，游标留在本页之前。':
        stop===1?'先写每条消息，整页结束后才推进游标。现在重读会再遇到这九条有效消息。':
        replayed?stable?'已有九条由稳定 ID 识别为重复。其余十条正常入库。':
          '九条已存消息换了 ID，重读会生成九条额外记录。记录数增加并没有补回第 4 条。':
        '满页读取数和有效记录数不同。原型跳过格式错误的条目，另存待修复是这里补充的策略。'
      const stage=all?['首次整页校验失败','中断前已拒收','再次整页拒收'][stop]:'模拟接入'
      return outcome(stage+' · 游标 '+cursor+' / 20','入库 '+(stored+extra)+' 条记录',
        '<div class="ds-page" aria-hidden="true">'+tiles+'</div>'+
        mini('× 为坏消息，虚线表示未入库。'+(extra?'上标 ＋ 表示重复写入。':''))+
        ledger([['不同消息',stored+' 条有效消息'+(extra?'，另有 '+extra+' 条重复记录':'')],['第 4 条',detail]]),reason)
    }
  }

  lessons['DS-14']={
    title:'搜索历史清空后，撤回的请求还算数吗？',
    intro:'先看 V3.2 报告里的 BrowseComp 搜索结果，再把同一种历史处理方式用到售后助手。第二种情景只做教学推演。',
    refs:source('DS-14','s3-1','图 6 搜索对照')+source('DS-14','s9-2','适用范围'),
    fields:[
      select('caseId','上下文里有',['搜索记录','用户撤回补发']),
      select('policy','历史处理',['不清理','改成摘要','清掉工具历史'],2),
      check('persist','撤回状态另存于工单，执行前重新核对',false,s=>s.caseId===1)
    ],
    read({caseId,policy,persist}){
      const scores=[51.4,60.2,67.6],labels=['未管理','Summary','Discard-all']
      if(!caseId){
        const plot=scores.map((v,i)=>meter(labels[i],v,100,v.toFixed(1)+' 分',i===policy?'model':'env',i!==policy)).join('')
        const findings=['未做上下文管理的参照成绩。','摘要方案平均执行 364 步。','清掉此前的工具调用历史，腾出空间再探索。']
        return outcome('BrowseComp · '+labels[policy],scores[policy].toFixed(1)+' 分',plot+
          mini('报告以 128K 窗口的 80% 为管理触发点。所选组为实色，斜纹是其他配置。'),
          findings[policy]+' 图中的横轴是执行步数。各策略的计算预算不同，不能仅凭得分推出费用或耗时。')
      }
      const trail=['查询返回「用户已撤回」','本例摘要漏记了撤回','已清掉查询结果'][policy]
      const visible=!policy||persist
      return outcome('售后推演 · 用户确实撤回过',visible?'确认撤回，禁止补发':'状态待核，暂停补发',
        chain([['原计划补发','env'],[trail,'context',!!policy],[persist?'回查工单 · 已撤回':'未另存状态','human',!persist]])+
        mini('假设撤回是一次工具查询返回的事实，且示例摘要遗漏了该条。论文没有测试这笔业务。'),
        persist?'执行前重新读取权威工单，历史怎么压缩都不改变这次撤回。':
        !policy?'当前窗口还能读到撤回，下一次换窗口怎么办？勾选另存状态，试着清空历史。':
        '缺少记录不能解释成用户仍同意补发。可重查的搜索材料适合清理，授权状态需要独立核对。')
    }
  }

  // DS-15, Figure 9. The eight x positions are successive doublings, not
  // equal token increments. Keep this slice separate from the overall MRCR table.
  const lengths=[8,16,32,64,128,256,512,1024]
  const retrieval=[
    [.90,.85,.94,.90,.92,.82,.66,.59],
    [.91,.84,.87,.85,.87,.76,.60,.49]
  ]
  lessons['DS-15']={
    title:'窗口装得下，八处线索还找得齐吗？',
    intro:'读取原图的八个长度点。每往右一格，输入扩大一倍。切换模型，观察检索得分和同一模型在 128K 时的差异。',
    refs:source('DS-15','s3-1','图 9 与表 6、7')+source('DS-15','s6','评测边界'),
    fields:[
      select('model','V4 版本',['Pro-Max','Flash-Max']),
      select('length','输入长度',lengths.map(v=>v+'K'),6)
    ],
    read({model,length}){
      const group=retrieval[model],value=group[length],name=model?'Flash-Max':'Pro-Max'
      const x=j=>35+39*j,y=r=>128-111*r
      const grid=[0,.25,.5,.75,1].map(v=>rule(35,y(v),308,y(v))+tick(30,y(v)+4,n(v),'end')).join('')+
        lengths.map((len,i)=>tick(x(i),149,len+'K')).join('')
      const coords=r=>r.map((v,i)=>[x(i),y(v)])
      const pro=pts(coords(retrieval[0]),'ds-series-a',model?-1:length)
      const flash=pts(coords(retrieval[1]),'ds-series-b',model?length:-1,true)
      const chart=graph('MRCR 八条线索，当前 '+lengths[length]+'K。Pro-Max '+retrieval[0][length].toFixed(2)+'，Flash-Max '+retrieval[1][length].toFixed(2)+'。',
        grid+rule(x(length),10,x(length),131,'ds-mark')+(model?pro+flash:flash+pro))
      const delta=value-group[4]
      return outcome(name+' · '+lengths[length]+'K · 平均 MMR',value.toFixed(2),
        sides('Pro-Max','Flash-Max')+chart+
        line('与 128K 的 '+group[4].toFixed(2)+' 相比，'+(delta===0?'正好是基准点':(delta>0?'高 ':'低 ')+Math.abs(delta).toFixed(2)))+
        mini('图 9 · 纵轴是 MRCR 八线索子集的平均 MMR。横轴为输入长度，按倍数排列。'),
        (length>4?'进入更长的区间后，两条曲线都从 128K 的位置回落。':'较短区间有上下波动，选择 512K 或 1024K 看长输入。')+
        '这是合成检索任务的分数，不能解释成百万 Token 代码任务的成功率。')
    }
  }

  lessons['DS-16']={
    title:'先卸载先装的插件，会清掉谁的监听器？',
    intro:'甲、乙两个插件并发启动，在共享列表里先后注册监听器。甲还准备发送通知。试着卸载其中一个插件，再看甲启动失败时哪些内容能撤回。',
    refs:source('DS-16','s2-5','可逆边界')+source('DS-16','s6','逆操作前提'),
    fields:[
      select('event','接下来',['先卸载甲','先卸载乙','甲启动失败']),
      select('remove','清理方式',['移除列表末项','按独立标识删除']),
      select('send','甲的通知',['加载时发出','成功后提交'])
    ],
    read({event,remove,send}){
      const failed=event===2,target=event===1?'乙':'甲',removed=remove?target:'乙'
      const survivor=removed==='甲'?'乙':'甲',wrong=target!==removed
      const sent=!send||!failed
      const label=wrong?'误删了乙':'保留了'+survivor
      return outcome('示例插件 · 清理目标 '+target,label,
        pair(['共享列表 · 清理前',tags(flag('甲','model'),flag('乙','tool'))+mini('先甲后乙，乙在列表末端。')],
          ['清理后',tags(flag('甲','model',removed==='甲'),flag('乙','tool',removed==='乙'))+mini('虚线表示被移除的监听器。')])+
        shot('外部通知',chain([[send?'成功后才提交':'加载就发送','env'],[failed?'甲未能启动':'甲已启动','model'],[sent?'对方已收到':'没有发出','human',!sent]])),
        (wrong?'清理甲时直接取列表末项，拿走的却是乙。':remove?'独立标识只删除目标插件的注册项。':'这次顺序刚好吻合。换成先卸载甲，再看列表。')+
        (failed?(sent?' 启动失败也收不回已经发出的通知。':' 等到成功后才提交，避免了这次误发。'):
          ' 即使卸载了甲，已经送达的通知仍在对方系统里。试试让甲启动失败。'))
    }
  }

  lessons['DS-18']={
    title:'沙箱启动更快，哪种资源会更紧？',
    intro:'在 DSec 论文的三组实验之间切换。先比较完成时间，再看同一组里的资源变化。每张图都有自己的基线。',
    refs:source('DS-18','s3-1','图 10–12')+source('DS-18','s6','部署条件'),
    fields:[
      select('test','实验',['突发创建','工具包分发','内存映射']),
      select('axis','比较指标',['完成时间','磁盘写入'],0,s=>!s.test),
      select('setup','比较指标',['完成时间','峰值 CPU'],0,s=>s.test===1),
      select('vm','比较指标',['峰值内存','峰值 CPU'],0,s=>s.test===2)
    ],
    read({test,axis,setup,vm}){
      if(!test){
        const info=axis?'单节点累计写入':'总完成时间'
        return outcome('图 10 · 10 节点 · 8,192 个容器',info,
          meter('Docker 冷拉',axis?1600:60,axis?1800:70,axis?'超过 1,600 GB':'超过 60 分钟','env',true)+
          meter('Docker 全缓存',axis?600:35,axis?1800:70,axis?'约 600 GB':'约 35 分钟','context')+
          meter('EROFS 按需',axis?700:35,axis?1800:70,axis?'约 700 GB':'约 35 分钟','tool')+
          mini('斜纹条只画到报告给出的下限。其余为图文约值。'),
          '按需加载接近全缓存的完成时间。关键是先问对照方有没有本地缓存。这组实验使用共享 3FS 存储，换成普通对象存储要重测。')
      }
      if(test===1){
        return outcome('图 11 · 预录工具调用回放',setup?'峰值 CPU 更高':'总用时少 34 分钟',
          meter('逐个解压 Tar',setup?50:79,setup?100:90,setup?'约 50%':'79 分钟','env',true)+
          meter('挂载共享层',setup?80:45,setup?100:90,setup?'约 80%':'45 分钟','tool')+
          mini('完成时间取论文正文，峰值 CPU 为读图估计。'),
          '更早就绪的沙箱可以同时开始工具调用，完成得更快，CPU 峰值也更高。这里用固定回放减少推理抖动，不能直接代表真人任务。')
      }
      return outcome('图 12 · Firecracker · 单独启用 DAX',vm?'峰值高 14.9 个百分点':'峰值内存降低 40.2%',
        meter('基线',vm?26.5:100,vm?50:100,vm?'26.5%':'100','env',true)+
        meter('virtio-pmem 与 DAX',vm?41.4:59.8,vm?50:100,vm?'41.4%':'59.8','tool')+
        mini(vm?'比较冷访问阶段的瞬时 CPU 峰值。':'将基线峰值宿主内存记为 100。'),
        '减少宿主内存不保证 CPU 也下降。论文还报告了另一种按时间累计的内存指标，不能与峰值降幅直接相加。')
    }
  }
})
