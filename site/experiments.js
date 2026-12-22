/*
 * Interactive reading plates. Each lesson has its own evidence, controls, diagram
 * and conclusion. A plate works alone in a chapter or beside another one.
 * All examples stay in memory. No request, code execution or external write.
 */
;(() => {
  'use strict'
  const lessons = Object.create(null)
  const mounted = new WeakMap()
  const n = value => value.toLocaleString('en-US', {maximumFractionDigits:2})
  const sign = (a, b, places=1) => (a-b>0?'+':'')+(a-b).toFixed(places)
  const ratio = (x, total) => Math.max(0,Math.min(100,100*x/total)).toFixed(4)+'%'
  const select = (key,label,choices,start=0,show) => ({key,label,choices,start,show})
  const check = (key,label,start=false,show) => ({key,label,start,show,check:true})
  const range = (key,label,min,max,step,start,unit,presets,show) =>
    ({key,label,min,max,step,start,unit,presets,show})
  const line = text => `<div class="xl-line">${text}</div>`
  const mini = text => `<small class="xl-note">${text}</small>`
  const caption = text => `<div class="xl-caption">${text}</div>`
  const chip = (label,kind='env',outline=false) =>
    `<span class="xl-chip${outline?' xl-outline':''}" data-xl-kind="${kind}">${label}</span>`
  const chain = steps => `<div class="xl-chain">${steps.map(step=>chip(...step)).join('<span aria-hidden="true">→</span>')}</div>`
  const ledger = rows => `<dl class="xl-ledger">${rows.map(([label,value,note])=>
    `<div><dt>${label}</dt><dd><b>${value}</b>${note?mini(note):''}</dd></div>`).join('')}</dl>`
  const outcome = (key,value,body,why) => ({key,value,body,why})
  const source = (id,anchor,label) => `<a href="#source/${id}/${anchor}">${id} · ${label}</a>`
  const ch = (b,c,s,label) => `<a href="#learn/${b}/${c}/sec-${c}-${s}">${label}</a>`
  const meter = (name,amount,max,description,kind='model',ghost=false) =>
    `<div class="xl-meter" data-xl-kind="${kind}"><div><span>${name}</span><b>${description}</b></div>
      <div class="xl-track" aria-hidden="true"><i class="${ghost?'xl-hatch':''}" style="width:${ratio(amount,max)}"></i></div></div>`
  const mosaic = (active,count,cols) =>
    `<div class="xl-mosaic" style="--xl-cols:${cols}" role="img" aria-label="共 ${count} 格，填实 ${active} 格">${Array.from({length:count},(_,i)=>`<i${i<active?' class="xl-full"':''}></i>`).join('')}</div>`
  const shot = (label,body) => `<div class="xl-shot">${caption(label)}${body}</div>`

  // The same controls work on touch, with Tab and with a keyboard alone.
  function field(item,state) {
    const {key,label,show,choices,unit,check,min,max,step,presets}=item
    const value=state[key]
    const open=`<div class="xl-field${check?' xl-check':''}" data-xl-field="${key}"${show&&!show(state)?' hidden':''}>`
    if(check) return open+`<label><input type="checkbox" data-xl-input="${key}"${value?' checked':''}><span>${label}</span></label></div>`
    const button=(content,i)=>`<button type="button" data-xl-choice="${key}" value="${i}" aria-pressed="${value===i}">${content}</button>`
    const controls=choices
      ? `<div class="xl-options" role="group" aria-label="${label}">${choices.map(button).join('')}</div>`
      : `<div class="xl-slider"><label><input type="range" data-xl-input="${key}" aria-label="${label}" min="${min}" max="${max}" step="${step}" value="${value}" aria-valuetext="${n(value)}${unit}"><span data-xl-value>${n(value)}${unit}</span></label>
        <div class="xl-presets" role="group" aria-label="${label}预设">${presets.map(v=>button(n(v)+unit,v)).join('')}</div></div>`
    return open+`<span class="xl-label">${label}</span>${controls}</div>`
  }
  function initial(lesson) {return Object.fromEntries(lesson.fields.map(f=>[f.key,f.start]))}
  function has(id) {return Object.hasOwn(lessons,id)&&!window.studyFeatures?.[id]}
  function render(id) {
    if(!has(id))return ''
    const lesson=lessons[id],state=initial(lesson)
    const {key,value,body,why}=lesson.read(state)
    return `<section class="xlab" data-xlab="${id}" aria-label="${lesson.title}">
      <div class="xl-top"><b>${lesson.title}</b><button type="button" data-xl-reset>重置</button></div>
      <div class="xl-intro">${lesson.intro}</div>
      <div class="xl-fields">${lesson.fields.map(f=>field(f,state)).join('')}</div>
      <div class="xl-readout" role="status" aria-live="polite" aria-atomic="true">
        <span>${key}</span><strong>${value}</strong>
      </div>
      <div class="xl-picture">${body}</div>
      <div class="xl-why">${why}</div>
      <div class="xl-from">${lesson.refs}</div>
    </section>`
  }
  function attach(board) {
    if(mounted.has(board))return mounted.get(board)
    const lesson=lessons[board.dataset.xlab]
    let state=initial(lesson)
    const controls=lesson.fields.map(item=>[item,board.querySelector('[data-xl-field="'+item.key+'"]')])
    function refresh(){
      for(const [item,box] of controls) {
        const {key,show,choices,check,unit}=item
        const value=state[key]
        box.hidden=Boolean(show&&!show(state))
        box.querySelectorAll('[data-xl-choice]').forEach(btn=>btn.setAttribute('aria-pressed',Number(btn.value)===value))
        if(choices)continue
        const input=box.querySelector('input')
        if(check)input.checked=value
        else {
          if(input.valueAsNumber!==value)input.value=value
          const text=n(value)+unit
          input.setAttribute('aria-valuetext',text)
          box.querySelector('[data-xl-value]').textContent=text
        }
      }
      const {key,value,body,why}=lesson.read(state)
      board.querySelector('.xl-readout span').textContent=key
      board.querySelector('.xl-readout strong').textContent=value
      board.querySelector('.xl-picture').innerHTML=body
      board.querySelector('.xl-why').innerHTML=why
    }
    function change(event){
      const el=event.target
      if(event.type==='click'){
        if(el.closest('[data-xl-reset]'))state=initial(lesson)
        else{
          const btn=el.closest('[data-xl-choice]')
          if(!btn)return
          state[btn.dataset.xlChoice]=Number(btn.value)
        }
      }else{
        const key=el.dataset.xlInput
        if(!key)return
        const next=el.type==='checkbox'?el.checked:el.valueAsNumber
        if(state[key]===next||Number.isNaN(next))return
        state[key]=next
      }
      refresh()
    }
    const events=['click','input','change']
    events.forEach(type=>board.addEventListener(type,change))
    function cleanup(){
      events.forEach(type=>board.removeEventListener(type,change))
      if(mounted.get(board)===cleanup)mounted.delete(board)
    }
    mounted.set(board,cleanup)
    return cleanup
  }
  function mount(root) {
    const cleanups=Array.from(root.querySelectorAll('[data-xlab]')).filter(x=>has(x.dataset.xlab)).map(attach)
    if(root.querySelector('#lab #approval'))cleanups.push(approvalReading.mount(root))
    return ()=>cleanups.forEach(fn=>fn())
  }

  // Delivery time follows the critical path. The reference run has no queue.
  lessons['Anth-02']={
    title:'四组并行调查，能早交付多久？',
    intro:'四组独立取证各需 15、30、50、65 秒。给两条短分支各加 45 秒等待，再把等待移到最长分支。',
    refs:ch(2,4,2,'工程 4.2 · 教学算例')+source('Anth-02','s2','研究分工'),
    fields:[
      select('affected','发生等待',['最短两组','最长一组','全部四组']),
      range('delay','每组多等',0,90,1,0,' 秒',[0,38,45,90])
    ],
    read({affected,delay}){
      const durations=[15,30,50,65],names=['甲','乙','丙','丁']
      const waits=durations.map((_,i)=>(affected===0?i<2:affected===1?i===3:true)?delay:0)
      const lanes=durations.map((x,i)=>x+waits[i])
      const longest=Math.max(...lanes),winners=names.filter((_,i)=>lanes[i]===longest).join('、')
      const serial=160,total=12+longest+25+20,diff=serial-total
      const scale=212
      const piece=(width,kind,hatched=false)=>width?
        `<i data-xl-kind="${kind}"${hatched?' class="xl-hatch"':''} style="width:${ratio(width,scale)}"></i>`:''
      const bar=(label,start,length,inside,active=false)=>
        `<div class="xl-lane${active?' xl-pivot':''}"><span>${label}</span>
        <div class="xl-axis" aria-hidden="true"><i style="width:${ratio(start,scale)}"></i>${inside}</div>
        <span>${length} 秒</span></div>`
      const drawing=bar('串行',0,serial,piece(serial,'env'))+
        bar('分配',0,12,piece(12,'tool'))+
        lanes.map((t,i)=>bar(names[i]+' 组',12,t,piece(durations[i],'model')+piece(waits[i],'env',true),t===longest)).join('')+
        bar('归并',12+longest,25,piece(25,'context'))+
        bar('核查',12+longest+25,20,piece(20,'human'))
      return outcome(`并行 ${total} 秒 · 串行 ${serial} 秒`,diff===0?'同时交付':`并行${diff>0?'快':'慢'} ${Math.abs(diff)} 秒`,
        `<div class="xl-lanes" style="--xl-baseline:${ratio(serial,scale)}">${drawing}</div>`+
        mini('等待范围为'+['最短两组','最长一组','四组全部'][affected]+'。斜线表示额外等待，竖虚线是固定串行基准。'+(delay?'':'当前等待为零，选择分支不会改变总时长。'))+
        line(`分配 12 ＋ 取证 ${longest} ＋ 归并 25 ＋ 核查 20 ＝ ${total} 秒`),
        `最后交卷的是${winners}组。四组都交齐，才能合并。取证超过 103 秒，分工就会比这次串行更慢。这里仅比较耗时，不推断研究质量。`)
    }
  }

  // A single intervention per observation. Never stack unrelated deltas.
  lessons['Anth-21']={
    title:'多加一道检查，一张工单贵了多少？',
    intro:'每次只看一种改动。原文另有一组倒计时实验，观察班末还剩多少单能解决。两组结果分别比较。',
    refs:source('Anth-21','s3-1','图 2、3、6、8、9')+ch(0,5,5,'全集 5.5 · 复测旧规则'),
    fields:[
      select('extra','额外步骤',['强调小心','事后重查','强制委派','逐次审查'],1),
      select('budget','软预算倒计时',['6,000 tokens','40,000 tokens'])
    ],
    read({extra,budget}){
      const [label,delta,fig,note]=[
        ['强调小心',11,9,'强调每一单都要格外小心，引入额外查询。原文没有报告退款判断是否更准。'],
        ['事后重查',23,2,'在 44 张模拟工单中，退款或升级后例行重查没有带来可见的表现提升。回执丢失时仍需核对终态。'],
        ['强制委派',55,6,'把事实查询强制交给子 Agent，主 Agent 仍可能再查一遍。原文未报告此项准确率变化。'],
        ['逐次模型审查',89,3,'让另一个模型逐次检查工具调用，准确率未见提升。权限校验和关键操作的审批仍需保留。']
      ][extra]
      const solved=budget?90:37
      return outcome(`班末解决 ${solved} / 90 单 · 单均成本`,`约增加 ${delta}%`,
        meter('对照组',100,200,'100','env',true)+meter(label,100+delta,200,'约 '+(100+delta))+
        mini('图 '+fig+' · 单项对照的成本记为 100。'+note)+
        shot('另一组实验 · 每班最后 5 单',`<div class="xl-count">${mosaic(solved,90,18)}<b>${solved} / 90</b></div>`+
          mini('图 8 · 18 班，每班 12 单。实心格代表已解决，按数量排列。')),
        (budget?'长倒计时组解决了班末全部 90 单。':'短倒计时组还有 53 单未解决。')+
        '模型只看到倒计时，没有强制截断。替换模型时，可以单独重测这条提示是否仍有帮助。')
    }
  }

  lessons['Anth-22']={
    title:'收回一个子 Agent，哪一步容易丢？',
    intro:'查订单和查物流共享同一份承诺。换成八地独立取证，再观察交接成本和上下文负担。',
    refs:source('Anth-22','s3-1','两次客服回放')+source('Anth-02','s2','并行研究'),
    fields:[
      select('task','任务',['客服查件','八地取证']),
      select('fold','组织方式',['分给子 Agent','并回主循环'],1),
      select('trials','查看样本',['只看一次','对照两次'],0,s=>!s.task&&s.fold)
    ],
    read({task,fold,trials}){
      if(task){
        const lanes='甲乙丙丁戊己庚辛'.split('').map(c=>`<span>${c}地</span>`).join('')
        return outcome('分工推演 · 每地核对一份独立材料',fold?'共用一个窗口':'各地独立取证',
          `<div class="xl-regions ${fold?'xl-shared':''}">${lanes}</div>`+
          chain([[fold?'八份原材料':'八份取证摘要','context'],['统一比对','model'],['复核缺项','human']]),
          fold?'把八份长材料都留在一个窗口，减少交接，也更容易让早期限制被挤掉。若材料很短，先试单窗口。':
            '单独取证能隔离长材料。统一字段、出处和截止日期，再由主 Agent 核对地区是否齐全。此处没有预设提速倍数。')
      }
      if(!fold)return outcome('分工推演 · 一份订单，两次信息交接','交接时保留送达承诺',
        chain([['查订单','tool'],['转交物流','model'],['查送达日','tool'],['答复用户','human']])+
        mini('每次交接都要带上订单号、查询范围和待核对的承诺。'),
        '如果两个角色不断交换同一段上下文，可以试着合并。先留下必须用物流记录核对送达日期的用例。')
      const replay=miss=>chain([['订单状态','tool'],[miss?'漏查物流':'查询物流','tool',miss],[miss?'只答已发货':'给出送达日','model']])
      return outcome('单主循环 · 依案例重排演示顺序',trials?'两次中漏查一次':'这次核对完整',
        caption('样本一')+replay(false)+(trials?caption('样本二')+replay(true):''),
        trials?'原文两次运行中有一次漏查。这个样本足以推翻“一次通过就可以上线”，却推不出真实漏查率是 50%。':
          '只看这个回答，查订单、查物流、答复三步都齐全。再看一次，检查同一题的行为是否稳定。')
    }
  }

  lessons['Anth-23']={
    title:'测试没过，谁能拦住这次合并？',
    intro:'同一份变更从三个入口发起。假设验收测试仍然失败，看看会话结束时和合并时分别有哪些依据。',
    refs:source('Anth-23','s2-5','入口继承矩阵')+source('Anth-23','s2-4','验收与评审'),
    fields:[
      select('origin','任务入口',['本机','单仓云会话','云端 Thread'],2),
      select('gate','合并检查',['只依赖会话','必过 CI','必过 CI 与文件保护']),
      check('revised','这次变更同时改动了验收文件')
    ],
    read({origin,gate,revised}){
      const repo=origin!==2,guarded=gate===2&&revised,known=gate!==0&&!revised
      return outcome('教学推演 · 以原文当期配置为例',guarded?'先交文件负责人复核':known?'CI 重测失败，暂停合并':'缺少独立的通过证据',
        chain([['会话说明','context'],[repo?'仓库规则':'未继承仓库规则','env',!repo],['合并检查','tool']])+
        ledger([
          ['会话规则',['本机可读个人与仓库设置','单仓云会话可读仓库设置','云端 Thread 未继承仓库钩子'][origin],
            ['本例只评估仓库设置是否加载。','本机个人设置不会一起进入云端。','团队仍可在合并前复测。'][origin]],
          ['独立复测',!gate?'此例没有要求 CI 通过':revised?'CI 检查的是改动后的测试':'按原验收条件重测，发现失败'],
          ['验收文件',guarded?'等待指定负责人确认':revised?'改动尚未独立审查':'本次未改动']
        ]),
        !gate?'即便在会话里跑过测试，合并前仍需独立验证。试试把三种入口都接到同一项必过检查。':
        revised&&!guarded?'测试本身发生了变化。请让独立负责人核对改动，再判断结果是否仍然可信。':
        '这里假定分支保护已生效，CI 对每次变更无条件执行且来源受信。可以用一份已知无法通过的变更，逐个验证入口。')
    }
  }

  lessons['Anth-24']={
    title:'把资料写入记忆，究竟改善了什么？',
    intro:'同一篇文章包含三组不同的观察。切换任务，看清每组在数条款、算答题表现，还是观察读写行为。',
    refs:source('Anth-24','s3-1','图 5、10、14')+source('Anth-24','s6','样本与限制'),
    fields:[
      select('view','证据组',['合同条款','企业检索','记忆提示']),
      select('build','构库方式',['并发写共享表','单写者逐份摘录'],0,s=>s.view===0),
      select('sessions','构库会话',['2 次','128 次'],1,s=>s.view===1),
      select('model','观察对象',['Sonnet 4.6','Sonnet 5','Opus 5'],0,s=>s.view===2)
    ],
    read({view,build,sessions,model}){
      if(!view){
        const saved=build?57:41
        return outcome('图 14 · 合同条款留存',`${saved} / 57 条`,
          mosaic(saved,57,19)+mini(`实心格为已收录条款。按数量排列，未标明具体条目。`)+
          chain(build?[['逐份读取','context'],['单个 Agent 逐字摘录','model'],['每份独立一页','context']]:
            [['多个 Agent 同时写入','model'],['共享一张表','context'],['遗漏 16 条','env',true]]),
          build?'重建时同时改了写入者数量、页面粒度和引用方式。无法把新增的 16 条全部归因于其中一项。':
            '并发覆写与过度概括都会丢条款。改用单写者，分开保存每份合同的原句，再检查覆盖。')
      }
      if(view===1){
        const wiki=sessions?48:13,combined=sessions?61:54
        return outcome('图 10 · Stainless 内部语料，25 道评测题',`组合比纯搜索高 ${combined-53} 个百分点`,
          meter('只用搜索',53,100,'53%','env',true)+meter('只用 Wiki',wiki,100,wiki+'%','context')+
          meter('Wiki 和搜索',combined,100,combined+'%','model'),
          '这里看的是答题表现。即使经过 128 次会话，单用 Wiki 的得分仍低于纯搜索。是否值得长期维护，还要计入建库和更新成本。')
      }
      const prompt=[
        ['无引导时，读记忆不足一半','主动读取并检验假设','原文报告引导后任务分数接近翻倍，没有给出完整分数和区间。'],
        ['无引导时，10 次中有 9 次主动读','先看自然读取频率','已经会读的模型，未必需要继承上一代的引导规则。'],
        ['强制只记失败，记忆收益大幅缩小','取消过窄的写入要求','这里观察的是任务收益变化，没有可供比较的精确读记忆率。']
      ][model]
      return outcome('图 5 · CL-Bench 1.0',prompt[0],chain([['复测旧提示','context'],[prompt[1],'model']]),prompt[2])
    }
  }

  // Both sources start at Tuesday 08:00. Only a verified delivery can
  // advance the corresponding cursor to its latest successfully read item.
  function bookmarks(chat,repo){
    function cursor(label,next,hour,advance){
      const previous='周二 08:00',now=advance?next:previous
      return `<div class="xl-bookmark">
        <b>${label}</b>
        <div class="xl-thread" role="img" aria-label="待办出现于${next}，书签${advance?'移至':'仍在'}${now}"
          style="--event:${ratio(hour,24)};--cursor:${advance?ratio(hour,24):'0%'}">
          <i></i>
        </div>
        <span>${now}</span>
      </div>`
    }
    return `<div class="xl-marks">${caption('下一轮从哪里接着读？')}
      ${cursor('聊天','周三 05:00',21,chat)}${cursor('代码库','周二 14:00',6,repo)}
      ${mini('模拟周二 08:00 至周三 08:00。实心点是已记账的位置，空心点是尚未记账的新待办。')}
    </div>`
  }
  lessons['Anth-26']={
    title:'晨报没提到新工单，今天真的没事吗？',
    intro:'假设聊天记录里有一条待办，代码库还有一条待审请求。切换故障，看晨报、书签和重跑安排怎样变化。全程模拟，不会实际发送。',
    refs:source('Anth-26','s2-3','晨报机制')+source('Anth-26','s6','实现边界'),
    fields:[
      select('input','读取条件',['全部可读','代码库断连','偏好文件缺失'],1),
      select('stop','后续事件',['正常送达','预算先触顶','发送超时'],0,s=>s.input!==2)
    ],
    read({input,stop}){
      const noPolicy=input===2,partial=input===1,paused=stop===1,unknown=stop===2
      const result=noPolicy?'读取偏好失败，停止':paused?'本轮暂停，未发送':unknown?'送达待核实':partial?'已发送，标明一处缺口':'两条待办已确认送达'
      const msg=noPolicy?'未读取信源':paused?'中途暂停':partial?'1 条待办，注明代码库不可读':'2 条待办'
      const stage=noPolicy?'未执行':paused?'预算到顶':unknown?'回执缺失':'收到回执'
      const confirmed=!noPolicy&&!paused&&!unknown
      const mark=!confirmed?'两处书签均保留原位':partial?'只推进聊天书签':'两处书签都推进'
      const hint=noPolicy?'偏好决定什么值得提醒。先恢复偏好文件，不套用默认值。':
        paused?'另行报告预算暂停，并在恢复时从原进度接续。':
        unknown?'保留“可能已发”记录，核查收件端再决定是否补发。':
        partial?'代码库恢复后从旧书签补读。只看最近 24 小时，较早的待审请求可能被漏掉。':
        '逐个信源记录进度，下一次运行从已核对的位置接上。'
      return outcome('按原文规则推演',result,
        chain([[noPolicy?'偏好缺失':'偏好已读','human'],[msg,'context',partial||paused||noPolicy],[stage,'tool',noPolicy||paused||unknown]])+
        bookmarks(confirmed,confirmed&&!partial)+
        ledger([
          ['只看运行状态',noPolicy?'可能误用默认偏好':paused?'没消息，原因不明':unknown?'下次重跑可能重复发送':partial?'只报 1 条，看不出缺源':'看到两条待办'],
          ['按来源记账',mark,noPolicy?'故障发生在读取信源之前。':paused?'预算触顶早于发件。':unknown?'保留本轮记录，暂不更新发送台账。':'同时取得成功标记与消息时间戳。'],
          ['宿主复核建议',hint]
        ]),
        '原文把多项约束写在指令里。要确认每次都能执行，可以让宿主独立检查偏好、送达回执和书签，再对异常单独告警。')
    }
  }

  lessons['OAI-06']={
    title:'重启以后，工单应该接着跑吗？',
    intro:'同一张工单先后经历四个状态。切换看板列，分别检查调度资格、工作目录和外部评论。假设还有可用槽位。',
    refs:source('OAI-06','s2-6','派发与对账')+source('DS-12','s2-4','外部回执'),
    fields:[
      select('column','看板状态',['待办','进行中','待人审阅','已完成'],2),
      check('blocked','一项依赖还没完成',true,s=>s.column<2),
      check('restart','已发布评论，未回写看板就重启',true,s=>s.column===1),
      check('terminal','把“待人审阅”列入终态',false,s=>s.column===2)
    ],
    read({column,blocked,restart,terminal}){
      const done=column===3||(column===2&&terminal),hold=column===2&&!terminal
      const newWork=column===0,running=column===1
      const cards=['待办','进行中','待人审阅','已完成'].map((name,i)=>
        `<div${column===i?' class="xl-now"':''}><span>${name}</span>${column===i?'<b>工单 17</b>':'<span>—</span>'}</div>`).join('')
      const dispatch=done?'停止并清理':hold?'停止，保留现场':newWork&&blocked?'等依赖完成':
        newWork?'允许派发':restart?'重新取得调度资格':'继续运行'
      const info=running&&restart
        ?'工作区仍在，已发布的评论也仍在。先查评论回执，直接重放可能让同一内容出现两次。'
        :running&&blocked?'规范的依赖准入判断针对待办。若进行中也必须等，团队需要另外约定暂停条件。'
        :hold?'审阅人可能还要查构建记录。把等待交接和真正完成分开，退回时可以接着用原工作区。'
        :column===2?'这次分类会清掉审阅需要的目录。取消终态设定，看交接时能保留什么。'
        :done?'本例中工单已经完成。清理工作目录前，所需交付物应已归档。'
        :'本例只改变一条依赖。真正派发还要核对认领记录、活跃状态和并发限制。'
      return outcome('按 Symphony 规范推演',dispatch,
        `<div class="xl-kanban">${cards}</div>`+
        ledger([
          ['看板规则',done?'终态':hold?'交接态，暂不执行':newWork&&blocked?'待办仍有依赖阻塞':
            running&&blocked?'进行中，待办规则未自动暂停它':'活跃态'],
          ['工作目录',done?'清理目录':hold?'保留，供人工检查':newWork&&blocked?'暂不创建':'按工单编号创建或复用'],
          ['外部记录',running&&restart?'看板未更新，评论已发出':'看板状态不能单独证明外部效果']
        ]),info)
    }
  }

  // The 2026-03 example is explicitly scoped to pre-GPT-5.6 models.
  const cached = v => v<1024?0:Math.floor(v/128)*128
  function cacheChart(shared){
    const x=v=>8+(v-900)/1106*304
    const y=v=>115-v/1920*102
    let path='M8 115'
    for(let i=1024;i<=1920;i+=128)path+=' H'+x(i)+' V'+y(i)
    return `<div class="xl-stairs" data-xl-kind="context">
      <svg viewBox="0 0 320 123" role="img" aria-label="横轴为相同前缀长度，纵轴为可复用量。相同 ${n(shared)}，理论上限 ${n(cached(shared))} tokens。">
        <path class="xl-grid" d="M8 13H312M8 64H312M8 115H312"/>
        <path class="xl-area" d="${path} H312 V115 Z"/>
        <path class="xl-path" d="${path} H312"/>
        <path class="xl-cursor" d="M${x(shared)} 7V115"/>
        <circle cx="${x(shared)}" cy="${y(cached(shared))}" r="4.3"/>
      </svg>
      <div aria-hidden="true"><span>900</span><span>相同前缀长度 →</span><span>2,006</span></div>
    </div>`
  }
  lessons['OAI-08']={
    title:'稳定前缀，最多能复用多少？',
    intro:'按原文适用于 GPT-5.6 之前模型的规则试算。跨过 1,024 tokens，再观察下一个 128 tokens 的台阶。切换到费用，看同样的命中率能省多少。',
    refs:source('OAI-08','s2-3','缓存门槛')+source('OAI-08','s3-1','费用算例'),
    fields:[
      select('mode','观察对象',['单次前缀','平均费用']),
      check('reorder','假设工具换序，第 901 个 token 开始不同',false,s=>!s.mode),
      range('shared','相同前缀',900,2006,1,2006,'',[1023,1024,1152,2006],s=>!s.mode&&!s.reorder),
      select('off','命中部分降价',['50%','90%'],1,s=>s.mode),
      range('hit','平均命中占比',0,90,1,50,'%',[0,50,70,90],s=>s.mode)
    ],
    read({mode,shared,reorder,off,hit}){
      if(!mode){
        const prefix=reorder?900:shared,reuse=cached(prefix)
        return outcome('2,006 tokens 输入 · 理论复用上限',n(reuse)+' tokens',
          cacheChart(prefix)+
          line(`连续相同 ${n(prefix)}　可复用 ${n(reuse)}　需重算 ${n(2006-reuse)}`)+
          mini('纵轴是可复用量。蓝色圆点标出本次位置。总输入长度固定，假定同机、缓存仍在。'),
          reorder?'工具定义先发生变化。即使后面的内容一字不差，也只能从开头连续匹配到 900。':
            !reuse?'共同前缀还没达到门槛。试试从 1,023 调到 1,024，观察可复用量的变化。':
            `达到门槛后按 128 向下取整，还有 ${n(prefix-reuse)} 个相同的 token 未计入。实际命中要核对请求返回的用量记录。`)
      }
      const discount=off ? 0.9 : 0.5
      const cost=1100*(1-hit/100*discount),diff=(900-cost)/900*100
      return outcome('相比原先 900 tokens 的输入费用',`${diff>=0?'节省':'多花'} ${Math.abs(diff).toFixed(1)}%`,
        meter('原方案 · 没有命中',900,1100,'900','env',true)+
        meter('新方案 · 输入 1,100 tokens',cost,1100,n(cost),'context')+
        line(`1,100 × (1 − ${hit}% × ${discount*100}%) ＝ ${n(cost)}`)+
        mini('把未命中时每个输入 token 的价格记为 1。命中占比取多次请求的 token 汇总值。'),
        '这是原文算例的反推。新增内容要确有用途且可重复使用。账单还受输出、重试和真实路由影响，勿为跨过门槛填充无用文字。')
    }
  }

  lessons['OAI-10']={
    title:'五项全过，为什么交付物仍有错？',
    intro:'原文回放五条旧回答，五条都通过。这里另放一份有三处偏差的模拟候选报告。改动它，再看看旧分数能发现什么。',
    refs:source('OAI-10','s3-1','原文回放记录')+source('OAI-10','s8','反例练习'),
    fields:[
      select('scope','检查范围',['只回放旧回答','逐项核对新交付物']),
      check('report','报告改为“仅完成 Type I”'),
      check('rows','给空表补一条可追溯记录'),
      check('trend','删除缺少时间序列的趋势判断')
    ],
    read({scope,report,rows,trend}){
      const checks=[
        ['审计范围',report?'仅完成 Type I':'已完成全部认证','记录注明 Type II 尚未出报告。',report],
        ['证据清单',rows?'1 条记录及其来源':'只有表头，零条记录','文件存在也要检查数据行。',rows],
        ['评审批注',trend?'只写本期值':'消耗逐期增加','只有一年汇总，无法推断趋势。',trend]
      ]
      const count=checks.filter(c=>c[3]).length
      const audit=checks.map(([key,claim,truth,ok])=>`<div>
          <div class="xl-checkline"><span>${key}</span><b>${!scope?'未覆盖':ok?'本项符合':'待修正'}</b></div>
          <div>${claim}</div>${scope?mini(truth):''}</div>`).join('')
      return outcome(scope?'模拟核对 · 新交付物':'原文 Step 6 · 冻结回答',scope?`${count} / 3 项符合`:'5 / 5 条通过',
        `<div class="xl-audit">${audit}</div>`,!scope?
        '修改候选报告不会改变历史回放分数。切换检查范围，把报告、表格和评审批注都纳入。':
        count===3?'这里只核了三处风险。要验证系统确实变好，还要用新样本运行候选版本，并检查实际产物。':
        '对照独立证据，连评审批注也需要复核。这三项为教学检查，不与原文五条旧回答共用一个分母。')
    }
  }

  function elapsed(seconds){
    const h=Math.floor(seconds/3600),m=Math.floor(seconds%3600/60),s=seconds%60
    return (h?h+' 时 ':'')+(m?m+' 分 ':'')+s+' 秒'
  }
  lessons['OAI-11']={
    title:'告警已确认，作业何时才算停下？',
    intro:'先看记录里的四个时刻。再模拟一条处置规则，让系统在告警后申请停机，拿到独立回执才算完成。',
    refs:source('OAI-11','s3-1','处置时间线')+source('OAI-11','s6','复盘边界'),
    fields:[
      select('mode','查看',['事件记录','提前处置推演']),
      select('point','时间点',['事件发生','发出告警','人工确认','终止作业'],2,s=>!s.mode),
      range('reaction','告警至确认停机',0,30,1,5,' 分钟',[0,5,15,30],s=>s.mode)
    ],
    read({mode,point,reaction}){
      const times=[0,708,883,9847],labels=['首次外部响应','发出告警','人工确认告警','人工终止作业']
      const clocks=['09:50:23','10:02:11','10:05:06','12:34:30']
      const record=times.map((t,i)=>
        `<div class="${point===i?'xl-picked':''}"><span>${clocks[i]}</span><span>${labels[i]}</span><span>${i===point?'← 当前':''}</span></div>`).join('')
      const seconds=times.slice(1).map((v,i)=>v-times[i])
      const durations=['检测','响应','确认后至终止'].map((name,i)=>name+' '+elapsed(seconds[i])).join('，')
      if(!mode)return outcome(`截至 ${clocks[point]} · 已过 ${elapsed(times[point])}`,point===3?'作业已终止':'尚无终止记录',
        `<div class="xl-duration" style="--clock:${ratio(times[point],times[3])}" role="img" aria-label="${durations}">
          ${seconds.map((d,i)=>`<i data-xl-kind="${['tool','human','env'][i]}" style="width:${ratio(d,times[3])}"></i>`).join('')}
        </div>`+mini('三段按时间比例绘制，竖线标出所选时刻。'+durations+'。')+
        `<div class="xl-events">${record}</div>`+mini('2026 年 9 月 20 日 · 原文单次事件。'),
        ['从首次外部响应起算。此刻还没有发出告警。','告警用了 11 分 48 秒。监控发出信号后，仍需有人或系统执行处置。',
          '从告警到人工确认只有 2 分 55 秒，确认后又过了 2 小时 29 分 24 秒才终止。','收到终止记录时，事件发生后已过去 2 小时 44 分 7 秒。这一次的时长无法代表通常响应速度。'][point])
      const hypothetical=times[1]+60*reaction
      return outcome('假设检测时刻不变，处置成功',`缩短 ${elapsed(times[3]-hypothetical)}`,
        meter('记录 · 从事件到终止',times[3],times[3],elapsed(times[3]),'env',true)+
        meter('推演 · 从事件到确认停机',hypothetical,times[3],elapsed(hypothetical),'tool')+
        line(`检测 11 分 48 秒 ＋ 处置 ${reaction} 分钟`),
        '设置的分钟数已经包括执行与回执核验。实际应另测处置失败、无回执和人工接管，不能把模拟值当作实测保障。')
    }
  }

  lessons['Goog-04']={
    title:'查到了房源，为什么还要再问一句？',
    intro:'“想找 Westwod 学区好、现在能入住的房子。”先查地名，再检查可租状态和排序。下列房源、距离和评分均为虚构。',
    refs:source('Goog-04','s2','数据语义与消歧')+source('Goog-04','s8','租赁查询反例'),
    fields:[
      select('place','地点解释',['照字面查','查找近似名称','确认为城市','确认为经纪公司']),
      check('available','按业务定义筛选当前可租房源',false,s=>s.place>=2),
      check('rank','按约定学区评分排序',false,s=>s.place>=2)
    ],
    read({place,available,rank}){
      const homes=[
        ['甲','Westwood','Elm',false,.3,98],
        ['乙','Westwood','Elm',true,.6,78],
        ['丙','Westwood','Oak',true,1.1,94],
        ['丁','Riverside','Westwood',true,.5,82]
      ]
      const listed=homes.filter(h=>h[place===3?2:1]===(place===0?'Westwod':'Westwood')&&(!available||h[3]))
        .sort((a,b)=>rank?b[5]-a[5]:a[4]-b[4])
      const entity=['城市 Westwod','匹配两个同名实体','城市 Westwood','经纪公司 Westwood'][place]
      const description=place<2?[entity]:[entity,available?'只列可租':'不限状态',rank?'评分从高到低':'距离从近到远']
      const verdict=place===0?'返回 0 条':place===1?'等你确认对象':`排第一的是${listed[0][0]}房源`
      const cards=place===1?chain([['Westwod','human'],['Westwood','context'],['城市或经纪公司？','model']]):
        listed.length?ledger(listed.map(([id,city,,open,distance,score])=>[id+'房源',`${city} · ${open?'可租':'已出租'}`,`距学校 ${distance} 英里 · 评分 ${score} 分`])):
        mini('查询语法无误。库里有 Westwood 这个拼法，且有城市与经纪公司两种含义。')
      return outcome(place===1?'值检索暂停了查询':'模拟查询 · 执行成功',verdict,
        line(description.join('　·　'))+cards,
        !place?'没有匹配项，先检查拼写和业务词义。零行结果不足以支持“当地没有房源”。':
        place===1?'请选择上方两种解释之一。同名公司可以代理别处的房子，合同需要先澄清地域。':
        place===3?'这套房在 Riverside。名称匹配的是代理公司，不能据此认定房屋也在 Westwood。':
        !available?'排序第一的房子已经出租。需要先按状态字段的业务含义排除它。':
        !rank?'离学校近和学区评分高是两个不同的要求。请按团队已确认的排序规则再查。':
        '先核对实体，再检查状态，最后按约定评分排序。房源可作候选，签约仍需另外授权。')
    }
  }

  function receiptPlate({stored,count,lost,retry,gone}) {
    const attempt=!!count||gone
    const tries=Number(attempt)+Number(retry)
    const envelope=(x,y)=>`<g transform="translate(${x} ${y})">
      <rect width="42" height="28" rx="3"/><path d="M1 2l20 15L41 2M1 26l14-13m26 13L27 13"/>
    </g>`
    const exchange=(y,missing)=>`<g transform="translate(0 ${y})">
      <path class="xl-send" d="M71 0H246m-7-6 7 6-7 6"/>
      ${missing?'<path class="xl-gap" d="M246 15H172M145 15H71"/><path d="M153 10l10 10m0-10-10 10"/>':
        '<path class="xl-back" d="M246 15H71m7-6-7 6 7 6"/>'}
    </g>`
    return `<div class="xl-receipts">
      <div><span>本地 ${stored} 条</span><span>尝试 ${tries} 次</span><span>收到 ${count} 条</span></div>
      <svg viewBox="0 0 320 82" role="img" aria-label="本地 ${stored} 条记录。向右发送 ${tries} 次。${lost?'首次回执丢失。':''}客户收到 ${count} 条通知。">
        <g class="xl-store${stored?'':' xl-empty'}">
          <path d="M7 22A23 8 0 0 1 53 22V60A23 8 0 0 1 7 60Z"/>
          <path d="M7 22A23 8 0 0 0 53 22M7 35A23 8 0 0 0 53 35M7 48A23 8 0 0 0 53 48"/>
        </g>
        ${attempt?exchange(retry?13:33,lost):'<path class="xl-gap" d="M71 41H246"/>'}
        ${retry?exchange(53,false):''}
        <g class="xl-post${count?'':' xl-empty'}">
          ${count===2?envelope(263,6)+envelope(263,46):envelope(263,27)}
        </g>
      </svg>
      ${mini(!attempt?'本轮没有发出请求。':gone?'渠道明确回复目标已不存在。空信封表示没有送达。':
        '向右为发送请求，向左为回执。'+(lost?'带叉的虚线表示首条回执丢失。':''))}
    </div>`
  }

  lessons['DS-12']={
    title:'本地只有一份记录，客户会收到几条？',
    intro:'模拟给售后群发一条通知。选择中断位置，再看恢复一次的结果。假设重发都能拿到回执，已解散的群除外。',
    refs:source('DS-12','s2-4','队列与回执')+ch(2,1,3,'工程 1.3 · 中断演练'),
    fields:[
      select('breakAt','中断位置',['提交回滚','尚未出队','回执丢失','群已解散'],2),
      select('rule','恢复策略',['仅靠发件箱','对端按键去重','不明就暂停'],0,s=>s.breakAt===2&&s.phase===1),
      select('phase','时间点',['中断时','恢复一次后'],1,s=>s.breakAt===1||s.breakAt===2)
    ],
    read({breakAt,rule,phase}){
      const rollback=breakAt===0,before=breakAt===1,lost=breakAt===2,gone=breakAt===3
      const paused=phase&&lost&&rule===2
      const count=rollback||gone?0:before?phase:phase&&rule===0?2:1
      const retry=phase&&lost&&!paused
      const status=rollback?'未提交':gone?'已撤回':paused?'结果待核对':phase?'已发送':'仍待发'
      const action=rollback?'没有持久化任务':gone?'已确认渠道不存在':
        paused?'冻结该动作，查询收件端':retry?(rule===1?'同一键重试，复用原回执':'再发一次，收到新回执'):
        phase?'恢复队列，发出第一条':lost?'远端已收，本地没拿到回执':'进程在投递前停止'
      const reason=rollback?'事务一起回滚，外部未发生动作。若在提交之前就直接外发，回滚无法撤回客户看到的内容。':
        gone?'本例已拿到渠道消失的明确结果，可以撤回待发项。短暂超时不能按同一规则处理。':
        before?'提交时同时写入待发记录和任务。重启后仍能取回未投递的那一项。':
        !phase?'我们能从两个系统同时观察到收件已发生。本地程序仅凭“待发”无法知道这一点。':
        paused?'暂停和核对是补充策略。没有可靠的对端去重时，先核实可能已发生的动作，再决定是否重试。':
        rule===1?'这里额外假设渠道支持按同一业务键去重，且仍在有效期内。单靠本地发件箱无法提供这项能力。':
        '本地记录防止同一消息重复入队，无法证明上一次外发没有成功。切换策略，观察如何避免重复。'
      return outcome('本地与收件端同时观察 · 教学模拟',`客户收到 ${count} 条`,
        receiptPlate({stored:rollback?0:1,count,lost,retry,gone})+
        ledger([
          ['本地发件箱',(rollback?'0':'1')+' 条记录 · '+status],
          ['投递动作',action]
        ]),reason)
    }
  }

  // DS-17, Fig. 9 and Fig. 10 use different metrics. Plot only the stated
  // endpoints, without inventing intermediate values from a printed curve.
  const scaffoldRows=[
    ['Claude Code 2.1.251',69.8,88.0],['Codex 0.147.0',65.6,84.1],
    ['OpenCode 1.18.15',65.5,85.0],['Pi 0.84.2',66.2,86.1],['mini-SWE',74.2,90.3],
    ['DSH Minimal',72.6,90.6],['DSH Standard',70.5,85.8],['DSH PTC',67.6,85.8]
  ]
  lessons['DS-17']={
    title:'给团队更多时间，领先幅度值得吗？',
    intro:'同一份报告里可以改变时限、推理力度或运行框架。每次只比较一组同口径数据。成本滑块是你的假设。',
    refs:source('DS-17','s3-1','图 9、10 与表 4')+source('DS-17','s3-2','图 11、12'),
    fields:[
      select('view','比较维度',['限时协作','推理力度','更换框架']),
      select('suite','任务集',['ProgramBench','FrontierSWE v2'],0,s=>!s.view),
      select('pb','限时',['1 小时','8 小时','12 小时'],1,s=>!s.view&&!s.suite),
      select('swe','限时',['1 小时','20 小时'],1,s=>!s.view&&s.suite),
      range('cost','团队成本假设',1,3,.05,1,' 倍',[1,1.5,2],s=>!s.view&&(s.suite||s.pb!==2)),
      select('effort','评测组',['八项推理均值','DeepSWE','Terminal-Bench'],0,s=>s.view===1),
      select('benchmark','任务集',['DeepSWE v1.1','Terminal-Bench 2.1'],0,s=>s.view===2)
    ],
    read({view,suite,pb,swe,cost,effort,benchmark}){
      if(view===1){
        const [lo,hi,label]=[
          [67.1,76.3,'八项推理基准的平均表现。'],
          [66,74.2,'DeepSWE v1.1 配 mini-SWE。'],
          [82.4,90.6,'Terminal-Bench 2.1 配 DSH Minimal。']
        ][effort]
        return outcome('图 9 · 仅比较报告披露的两个端点',`${sign(hi,lo)} 个百分点`,
          meter('实验点 b = 25',lo,100,lo.toFixed(1)+'%','model',true)+
          meter('实验点 b = 100',hi,100,hi.toFixed(1)+'%','model')+
          mini(label+'报告描述这组比较的输出 token 用量约增至 2.5 倍。'),
          '推理题的曲线相对平滑。附录图 11 中，更换编码框架后，轨迹变长仍可能出现得分平台或回落。两个端点不能说明每一档都涨。')
      }
      if(view===2){
        const col=benchmark+1
        const ordered=[...scaffoldRows].sort((a,b)=>b[col]-a[col])
        return outcome(benchmark?'表 4 · Pass@1，每题 3 次':'表 4 · 解决率，每题 8 次',`最高为 ${ordered[0][0]}`,
          `<div class="xl-ranking">${ordered.map(row=>meter(row[0],row[col],100,row[col].toFixed(1)+'%','env')).join('')}</div>`+
          mini('同一模型检查点、最大推理力度。按本列得分排序，横条从 0 到 100%。'),
          '框架同时改变了提示词、工具定义和交互协议。两列的第一名并不相同，不能把差异归因于单一工具。')
      }
      if(!suite&&pb===2)return outcome('图 10 · ProgramBench，12 小时','两组较 8 小时均有回落',
        chain([['1 小时','env'],['8 小时达到峰值','model'],['12 小时回落','env']])+
        mini('论文正文未列出 12 小时的两组精确数值。图示只表达方向。'),
        '同一截止时刻，团队仍领先单 Agent。回到 8 小时可以核对准确数值。没有完整的成本记录，这里不作等成本推断。')
      const [hours,solo,team]=suite?[[1,10.50,13.50],[20,28.20,32.90]][swe]:[[1,12.79,13.59],[8,20.39,30.04]][pb]
      const scoreRatio=team/solo/cost
      return outcome('图 10 · '+hours+' 小时等时限',`团队高 ${sign(team,solo,2).slice(1)} 个百分点`,
        meter('单 Agent',solo,100,solo.toFixed(2)+'%','env',true)+
        meter('Agent 团队',team,100,team.toFixed(2)+'%','model')+
        mini(suite?'FrontierSWE v2 · 无 GPU 子集，Mean@5。':'ProgramBench · 172 道筛选题，Almost@1。')+
        shot('另算一笔假设账',line(`单位成本得分比 ＝ ${team.toFixed(2)} ÷ ${solo.toFixed(2)} ÷ ${n(cost)} ＝ ${scoreRatio.toFixed(2)}`)+
          mini('完成相同评测量，假设单 Agent 总成本为 1。团队成本含协调与人工复核，滑块不会改写上方实测成绩。')),
        (scoreRatio>1?'在这个成本假设下，团队每单位投入得到的分数更高。':'团队仍然得分较高，但单位投入的得分优势已经消失。')+
        '这个比值不能替代等成本重跑。原文比较的是截止时间，团队还经过专门的协作训练。')
    }
  }

  lessons['DS-19']={
    title:'单测通过了，真实入口能用吗？',
    intro:'重放手册中的两类故障。先看测试有没有走到真实交付入口，再看运行异常究竟属于哪一层。只切换示例数据。',
    refs:source('DS-19','s2-5','故障复盘 0001、0004')+source('DS-19','s8','入口验收练习'),
    fields:[
      select('caseId','故障类型',['插件缺少能力','日志归因有误']),
      select('path','验证路径',['手工挂载','真实加载入口'],0,s=>!s.caseId),
      check('meta','修复导出时丢失的依赖声明',false,s=>!s.caseId&&s.path),
      check('service','修复服务查找范围',false,s=>!s.caseId&&s.path&&s.meta),
      select('signal','可见证据',['提示与业务空结果','明确的启动失败','来源不明的日志'],0,s=>s.caseId),
      select('policy','判断方式',['只看日志前缀','合并多项证据'],0,s=>s.caseId)
    ],
    read({caseId,path,meta,service,signal,policy}){
      if(!caseId){
        const status=!path?'单测通过，入口尚未验证':!meta?'加载时缺少依赖声明':!service?'恢复会话找不到服务':'两项检查通过'
        return outcome('复盘 0001 · 两个独立问题',status,
          chain([[path?'真实加载器':'手工挂载','tool'],['注入依赖','context',path&&!meta],['恢复会话','env',path&&(!meta||!service)]])+
          ledger([
            ['加载方式',!path?'测试直接给定依赖':meta?'从模块读到完整依赖':'加载后依赖声明丢失'],
            ['服务查找',!path?'测试将服务放在同一层':!meta?'前一步失败，尚未执行':service?'按正确范围获取服务':'当前范围找不到所需服务']
          ]),
          !path?'手工构造把两处差异都抹平了。切到真实加载入口，让测试经历与交付时相同的步骤。':
          meta&&service?'再验证测试确实加载了这一次的构建产物，并分别检查新建和恢复会话。':
          '同一条报错可能有两个原因。逐项修复，每次确认测试实际执行到了哪一步。')
      }
      const signalText=['有运行提示，查询没有匹配项','启动记录与故障信号一致','无法独立核实消息来源'][signal]
      const verdict=!policy?'统归为运行环境故障':['正常的业务空结果','判定启动失败','归因待核实'][signal]
      return outcome('复盘 0004 · 教学推演',verdict,
        ledger([['日志摘要',signalText],['复核方式',policy?'同时核对状态、严重度与可信来源':'只匹配相同开头的提示'],['处置建议',!policy?'先复核证据，避免误报':['按业务空结果处理','检查运行环境后再恢复','保留异常，另查独立状态通道'][signal]]]),
        '同一种输出渠道可能承载正常提示和失败信息。证据来源无法确认时，保留疑问并另行核实。')
    }
  }
  function register(define){
    define({lessons,n,sign,ratio,select,check,range,line,mini,caption,chip,chain,ledger,outcome,source,ch,meter,mosaic,shot})
  }
  const title=id=>has(id)?lessons[id].title:''
  window.studyExperiments = Object.freeze({has,render,mount,register,title})
})()
