;(()=>{
  'use strict'

  const menu=[
    ['experiment','断电后的第一句'],
    ['take-stage','面板只能写一行'],
    ['take-seat','预览还在，谁占席'],
    ['take-mail','回信怎样越过确认'],
    ['take-proof','接续之前要查什么'],
    ['take-print','植物园的印单']
  ]
  const original=(lines,label,doc='003-execution')=>
    `<a href="https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/${doc}.md#L${lines}" target="_blank" rel="noopener noreferrer">${label}</a>`
  const ref=(anchor,label,id='DS-08')=>`<a href="#source/${id}/${anchor}">${label}</a>`
  const sources=(...items)=>`<p class="ft-source d8-links">${items.join('　')}</p>`
  const btn=(id,label,style='')=>`<button type="button" data-d8="${id}" class="${style}">${label}</button>`
  const select=(name,label,items,value)=>`<label class="d8-select">${label}<select name="d8-${name}">${
    Object.entries(items).map(([k,v])=>`<option value="${k}"${k===value?' selected':''}>${v}</option>`).join('')
  }</select></label>`
  const check=(name,label,on=false)=>`<label class="d8-check"><input type="checkbox" name="d8-${name}"${on?' checked':''}><span>${label}</span></label>`
  const field=(name,content='')=>`<div data-d8-out="${name}">${content}</div>`
  const tell=name=>`<div class="d8-message" data-d8-out="${name}" role="status" aria-atomic="true"></div>`
  const resets=(part,label)=>`<div class="d8-tools">${btn(part+'-undo','撤回一步','ft-text')}${btn(part+'-reset',label,'ft-reset')}</div>`
  const details=(id,label,html)=>`<details class="d8-more" data-d8-more="${id}"><summary>${label}</summary>${html}</details>`

  // Each copy is a cut through the same interrupted turn, not a new Ticket.
  const cuts={
    tray:'到了会话，还排在队里',
    claim:'刚被认领，没写进历史',
    history:'已写进历史，模型还未启动'
  }
  const editStart=()=>({cut:'tray',clear:false,post:true,run:'',before:''})
  const cutDetail={
    tray:['排着 M14','还没取','无 M14','重启保留了队列里那一份，执行步骤还没取走。'],
    claim:['队列已空','取走 M14','无 M14','步骤取走消息后被取消。队列里没剩副本，这一步也没来得及写历史。'],
    history:['队列已空','取走 M14','已有 M14','会话已把消息记进历史，下一次模型调用还没开始。']
  }
  function harbor(){
    return `<svg aria-hidden="true" viewBox="0 0 182 90" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round">
      <circle cx="47" cy="29" r="15" fill="var(--sem-env-fill)"/>
      <path d="M2 52L21 41L29 44L49 37L61 42L83 34L114 52M2 54H115M91 56L122 44L155 48L178 57"/>
      <path fill="var(--surface)" d="M127 49L132 22H144L150 49L143 46H133ZM129 22H147V19H129ZM132 19V10H144V19M130 10L138 4L146 10Z"/>
      <path d="M136 19V10M140 19V10M131 29H145M130 34H146M136 46V39H140V46M122 15L73 8M121 18L74 24"/>
      <path stroke="var(--sem-context-line)" d="M3 64Q15 58 29 62T55 63T78 61T113 63T140 61T177 63M15 72Q35 67 56 72M73 71Q89 66 102 71M122 72Q143 67 163 72M3 81H38M48 81H78M113 81H145M154 81H178"/>
    </svg>`
  }
  function incision(s){
    const n=Object.keys(cuts).indexOf(s.cut),record=cutDetail[s.cut]
    return `<ol class="d8-strip">${['会话队列','执行步骤','会话历史'].map((name,i)=>
      `<li data-mark="${i===n?'cut':i<n?'past':'future'}"><span>${name}</span><b>${record[i]}</b><small>${i===n?'在此中断':i<n?'已走过':'尚未到'}</small></li>`
    ).join('')}</ol><p class="d8-note">${record[3]}本轮还没有报告，也没正常结束。</p>`
  }
  function copies(s){
    const old=s.cut==='tray'&&!s.clear
    const fromHistory=s.cut==='history'
    const items=[fromHistory?'原历史':'',old?'旧队列':'',s.post?'A2 补投':''].filter(Boolean)
    return {old,fromHistory,items,ok:items.length===1&&!old}
  }
  function describe(s){
    const {old,fromHistory,items}=copies(s)
    const where=s.clear&&s.cut==='tray'?'已取下队列残本。':s.clear?'检查过，队列没有残本。':''
    if(items.length===2)return where+(old?'旧件还在，新派工又投了一份。先移走旧件，再让 A2 交接。':
      '历史已经存着这一句。尚未出报告，不能据此再投一份。')
    if(!items.length)return where+(s.cut==='claim'?'认领发生在写入历史之前。旧步骤中断了，A2 得接回这句话。':
      '旧件取下后，A2 没有接手。下一步会漏掉更正。')
    if(old)return '看起来正好一份，却来自 A1 的残本。若切在步骤刚取走之后，同一交接办法会漏掉它。原型会移走残本，由 A2 重新投。'
    if(s.run==='progress'||s.run==='end')return (s.run==='end'?'这轮正常结束。':'已交进展报告。')+'M14 现在计为已读。没收到字幕文件的回读记录，仍不知道片名改好了没有。'
    if(s.run==='step')return (fromHistory?'下一步已沿用原历史，没有新增副本。':'下一步已把 M14 记进历史。')+'还没有后续报告或回合结束记录，暂不计为已读。'
    return where+(fromHistory?'A2 沿用原会话，历史里那一份还在。':'A2 接到一份，正等步骤取走。')+'可以让下一步继续。'
  }
  function editReceipt(s){
    const {items,ok}=copies(s)
    const finished=['progress','end'].includes(s.run)
    const label=finished?'已读':s.run==='step'?'已入历史，待报告或回合结束':ok?'交接成立':'重配交接单'
    const moment=s.run==='built'?'下一步可见':'历史中已有'
    return `<div class="d8-invoice"><strong>A2 · ${label}</strong><span>${moment} ${items.length} 份</span></div>
      <div class="d8-copies">${items.length?items.map(x=>`<span>M14 · ${x}</span>`).join(''):'没有 M14'}</div>
      <p>${describe(s)}</p>`
  }
  function editView(){
    return `<figure data-d8-box="cut" class="d8-edit">
      <figcaption>工单 41　·　字幕网页　·　执行会话 worker-41</figcaption>
      <div class="d8-cover">${harbor()}<div><span>剪辑师留言　M14</span><b>「片名改成《潮声》，保留原音轨。」</b></div></div>
      ${select('cut','A1 在哪一步中断',cuts,'tray')}
      ${field('cutline',incision(editStart()))}
      <fieldset class="d8-order"><legend>接班人的交接单</legend>
        ${check('clear','先移走队列里残留的 M14（若有）')}
        ${check('post','让 A2 重新投一份 M14',true)}
      </fieldset>
      <div class="d8-actions">${btn('build','按单接续','ft-primary')}</div>
      ${tell('receipt')}
      <div class="d8-actions" data-d8-next hidden>${btn('step','让会话走一步','ft-primary')}${btn('progress','提交进展报告')}${btn('end','正常结束回合')}</div>
      ${field('before')}
      ${resets('cut','重置断电现场')}
      <p class="d8-note">教学副本。只算这一句能以几份进入下一步。为看清错配的后果，假设没移走的旧件也会被取到。所有回合都在本页推演，不改文件，不发消息。</p>
    </figure>`
  }
  function editChange(s,key,value){
    if(['clear','post','cut'].includes(key)){
      if(s[key]===value)return
      if(s.run){
        const c=copies(s)
        s.before=`上次 · ${cuts[s.cut]}。${s.clear?'清残本':'留原队列'}，${s.post?'补投':'不补投'}。可见 ${c.items.length} 份${c.items.length?'（'+c.items.join('、')+'）':''}。${c.ok?['end','progress'].includes(s.run)?'已读。':'交接成立，尚未计为已读。':'交接不成立。'}`
      }
      s[key]=value
      s.run=''
    }else if(key==='build')s.run='built'
    else if(key==='step'&&s.run==='built'&&copies(s).ok)s.run='step'
    else if((key==='end'||key==='progress')&&s.run==='step')s.run=key
  }
  function drawEdit(s,v,action){
    const c=copies(s)
    v.html('cutline',incision(s))
    v.html('receipt',s.run?editReceipt(s):action&&!action.endsWith('-reset')?'A2 尚未接续。':'')
    v.text('before',s.before)
    v.lock('build',!!s.run)
    v.one('[data-d8-next]').hidden=!s.run||!c.ok
    v.lock('step',s.run!=='built')
    for(const k of ['progress','end'])v.lock(k,s.run!=='step')
  }

  const stages=[
    ['输入未送达','给执行会话投递失败，尚未清除','person / delivery'],
    ['等人回答','有待人决定的问题','person / answer'],
    ['等人审阅','最新报告为 ready','person / review'],
    ['受阻或失败','报 blocked 或 failed 后，没有人的新消息到达工单','person / blocked, failed'],
    ['排队','没有派工或派工待启动','working / queued'],
    ['等新事件','报告为 waiting 或这次派工结束','idle'],
    ['工作中','以上都不符合','working']
  ]
  const reports={
    review:'已就绪，有未结 PR',block:'报告受阻',fail:'报告失败',queue:'派工待启动',
    idle:'报告等待',off:'这次派工结束',go:'执行中，只有进展报告',closed:'已就绪，无 PR，工单完结'
  }
  const inputs={miss:'人的留言投递失败',sent:'人的留言已送达会话',ci:'只有一条 CI 记录',none:'没有新输入'}
  const panelStart=()=>({report:'review',arrival:'miss',ask:true,trace:'',prior:''})
  const accepts=s=>['review','block','fail','go'].includes(s.report)
  function decide(s){
    if(s.report==='closed')return {idx:-1,matches:[],name:'已完结',retry:false}
    const person=['miss','sent'].includes(s.arrival)
    const matches=[s.arrival==='miss',s.ask,s.report==='review',
      ['block','fail'].includes(s.report)&&!person,s.report==='queue',['idle','off'].includes(s.report)]
    matches.push(!matches.some(Boolean))
    const idx=matches.indexOf(true)
    const name=idx===3?s.report==='block'?'受阻':'失败':stages[idx][0]
    return {idx,matches,name,retry:idx===0||idx===3}
  }
  function grid(s){
    const {idx,matches}=decide(s)
    return `<ol class="d8-priority">${stages.map(([name,rule,code],i)=>{
      const win=i===idx,other=matches[i]
      return `<li data-d8-row="${i+1}" data-hit="${win?'first':other?'also':'no'}">
        <b>${i+1}　${name}</b><span>${rule}<small>${code}</small></span><em>${idx<0?'不适用':win?'首条':other?'也符合':'—'}</em></li>`
    }).join('')}</ol>`
  }
  function panelText(s){
    const p=decide(s)
    const hidden=p.matches.flatMap((yes,i)=>yes&&i!==p.idx?[stages[i][0]]:[])
    const detail=[
      '留言已经到了工单，投到执行会话这一步失败。下一次投递成功、新派工开始或工单结束都会清除这个故障。',
      '问题还挂着。把输入投递成功，未必有人解答了问题。',
      '这张单还挂着合并请求，等审阅。没有更靠前的条件盖住它。',
      (s.arrival==='ci'?'CI 只记在工单上，不送进被挂起的会话。':'人还没来新消息。')+'执行者暂停接收自动输入。',
      '等一次启动。还没开始执行。',
      s.report==='off'?'一次派工结束，这张工单仍开着。':'这轮已收尾，等订阅的讨论传来新事件。',
      ['block','fail'].includes(s.report)?'人已送来跟进，解除挂起。这里假设原执行会话仍在。':'没有更靠前的原因，这张单显示工作中。'
    ]
    return p.idx<0?'已完结。七行只给开放工单使用。':
      `第 ${p.idx+1} 行 · ${p.name}。${hidden.length?hidden.join('、')+'也符合，面板只取第一条。':''}${detail[p.idx]}`
  }
  function panelCopy(s){
    if(!s.trace||!decide(s).retry)return s
    return {report:'go',ask:s.ask,arrival:s.arrival==='miss'?'sent':s.arrival}
  }
  function trial(s){
    const p=decide(s)
    if(!p.retry)return `没有 Retry。${p.name}不在可手动重试的阶段。${p.idx===1?'先把问题交给能回答的人。':p.idx===6?'先看执行者是否已经拿到输入。':''}`
    return `P1 原为「${p.name}」。已换派工，P2 接走待处理输入。工单 52、原会话、目录、分支和已有的 PR 都沿用。${p.idx===0?'投递故障随新派工清除。':''}默认模型纵然改成乙，这个会话仍用甲。`
  }
  function panelChange(s,key,value){
    if(key==='retry'){s.trace=trial(s);return}
    if(key==='report'||key==='arrival'||key==='ask'){
      if(s[key]===value)return
      const prior=panelCopy(s),p=decide(prior)
      s.prior=prior===s?`刚才 · P1，${reports[s.report]}，${inputs[s.arrival]}，${s.ask?'有':'无'}待答问题 → ${p.name}。`:
        `刚才 · P1 换成 P2，面板显示「${p.name}」。本次从 P1 的新快照推演。`
      s[key]=value
      if(!accepts(s))s.arrival='none'
      if(s.report==='closed')s.ask=false
      s.trace=''
    }
  }
  function drawPanel(s,v){
    v.one('[name=d8-arrival]').disabled=!accepts(s)
    v.one('[name=d8-ask]').disabled=s.report==='closed'
    v.text('scope',accepts(s)?'':'这一份只考察派工与报告，不另加输入。')
    v.text('previous',s.prior)
    const copy=panelCopy(s)
    v.lock('retry',!!s.trace)
    v.text('label',(s.report==='closed'?'':copy===s?'P1 · ':'P2 · ')+panelText(copy))
    v.text('result',s.trace)
    v.html('grid',grid(copy))
  }
  function panelView(){
    const s=panelStart()
    return `<figure data-d8-box="panel" class="d8-panel">
      <figcaption>工单 52　·　下面三项是 P1 的原始快照。改动任何一项，都会回到换派前的时刻。</figcaption>
      <div class="d8-duo">${select('report','派工与最新报告',reports,s.report)}${select('arrival','报告之后',inputs,s.arrival)}</div>
      ${field('scope')}${check('ask','另有一道问题等人回答',true)}
      ${tell('label')}
      <div class="d8-actions">${btn('retry','试按 Retry','ft-primary')}${btn('panel-undo','撤回一步','ft-text')}${btn('panel-reset','还原快照','ft-reset')}</div>
      ${tell('result')}${field('previous')}
      ${field('grid',grid(s))}
      <p class="d8-note">七行按原件顺序重绘。「—」表示不符合。快照允许叠加条件，专门检验判定顺序。本例假定会话创建时选甲，后来默认改为乙。若 Retry 可用，表格切到 P2 刚启动、没有新报告的时刻。假定余下输入顺利送达，原有问题暂未作答。</p>
    </figure>`
  }

  const shiftEnd={plain:'普通回合结束',review:'交人审阅，已有 PR',blocked:'报告受阻，交给人'}
  const horizon={start:'刚结束回合',limit:'回合结束满 30 分钟',finish:'第 12 分，预览退出',stop:'第 12 分，整次派工结束'}
  const newcomers={ci:'自动校验结果（CI）',query:'人发来跟进',status:'询问执行进度',launch:'新工单启动'}
  const chairStart=()=>({handoff:'plain',when:'start',asker:'ci',extra:false,compared:''})
  function seats(s){
    const hand=s.handoff!=='plain',limit=s.when==='limit',done=s.when==='finish',stop=s.when==='stop'
    const held=!stop&&!hand&&!limit
    const preview=stop?'随派工停止':done?'自己退出':limit&&!hand?'达到上限，被停止':'运行中'
    const junior=hand?'交人时已停':stop?'随派工释放':'仍在工作'
    const urgent=['query','status'].includes(s.asker)
    const reason=stop?'派工结束，预览停止，不会唤醒旧会话。等收尾完毕才可换下一任。':
      done?hand?'预览自己退出，结果留到下一轮读。交人之后，它不会唤醒执行者。':'预览先退出，执行者用原席醒来，校对子 Agent 还在。':
      limit?hand?'交给人时已归还常规席，预览豁免半小时上限，能继续到派工结束。':'到限报等待，列出停掉的预览和仍在工作的子 Agent。预览结果留待下一轮读。':
      hand?'交接立即归还常规席。人还能看预览，报告保持有效。':'两项都没结束，先不报等待。谁先完成，就用原席唤醒执行者。'
    const route=!held?'常规席可用':!urgent?'要等常规席':s.extra?'两席都忙，先等候':'可以用增补席'
    const explanation=!held?'这里仅另来一项，无需和别人争席。':
      urgent?s.extra?'下个空席先给这次唤醒，再考虑新启动。':'常规席满了，人的跟进或状态请求仍能借到额外一席。':
      s.asker==='ci'?'自动校验不能用增补席。':'启动要用常规席，从准备目录时就占席。'
    return {held,preview,junior,reason,route,explanation}
  }
  function workDiagram(s){
    const p=seats(s)
    return `<dl class="d8-shift">
      <div><dt>预览进程</dt><dd>${p.preview}</dd></div>
      <div><dt>校对子 Agent</dt><dd>${p.junior}</dd></div>
      <div><dt>常规席</dt><dd>${p.held?'工单 63 占用':'空闲'}</dd></div>
      <div><dt>增补席</dt><dd>${s.extra?'另一位占用':'空闲'}</dd></div>
    </dl>`
  }
  function chairChange(s,k,v){
    if(s[k]===v)return
    const p=seats(s)
    s.compared=`上次 · ${shiftEnd[s.handoff]}，${horizon[s.when]}。预览${p.preview}，常规席${p.held?'忙':'空'}，增补席${s.extra?'忙':'空'}。${newcomers[s.asker]}${p.route}。`
    s[k]=v
    if(!seats(s).held)s.extra=false
  }
  function drawChair(s,v){
    const p=seats(s)
    v.one('[name=d8-extra]').disabled=!p.held
    v.html('work',workDiagram(s))
    v.text('timeline',p.reason)
    v.text('admit',newcomers[s.asker]+' · '+p.route+'。'+p.explanation)
    v.text('compared',s.compared)
  }
  function chairView(){
    return `<figure data-d8-box="seat" class="d8-chair">
      <figcaption>工单 63　·　预览是执行者的后台 Shell 作业。两项都在回合结束前启动。改时刻会另取一份副本。</figcaption>
      <div class="d8-duo">${select('handoff','怎样结束这轮',shiftEnd,'plain')}${select('when','随后发生什么',horizon,'start')}</div>
      ${field('work',workDiagram(chairStart()))}
      ${tell('timeline')}
      ${select('asker','这时，另一张工单要用席',newcomers,'ci')}
      ${check('extra','常规席忙时，让别人先用增补席')}
      ${tell('admit')}${field('compared')}${resets('seat','还原两席')}
      <p class="d8-note">只看新工作能否入场。前一张工单在交人前没有新输入，到限指作业本来还需要更久。图中按当时是否占席推算，不把等待折成响应时间。</p>
    </figure>`
  }

  const queues={
    outside:['42 · 甲群 · 确认','42 · 甲群 · 结果','43 · 甲群 · 通知','42 · 乙群 · 结果'],
    relay:['甲 · 工单 42','乙 · 工单 42','丙 · 工单 43','丁 · 工单 44']
  }
  const newQueue=()=>({failures:2,sent:[],action:''})
  const mailStart=()=>({route:'outside',outside:newQueue(),relay:newQueue()})
  const exterior=s=>s.route==='outside'
  function interval(s){
    const n=s[s.route].failures
    return Math.min(exterior(s)?300:60,(exterior(s)?5:2)*2**Math.min(n-1,10))
  }
  function eligible(s,i){
    const q=s[s.route]
    if(!i||q.sent.includes(i))return false
    if(exterior(s))return i!==1||q.failures>=3||q.sent.includes(0)
    return q.sent.includes(i-1)
  }
  function schedule(s){
    const q=s[s.route]
    return `<ol class="d8-rack">${queues[s.route].map((item,i)=>{
      const n=q.sent.indexOf(i)+1
      const mark=n?'got':!i?'head':eligible(s,i)?'free':'hold'
      const label=n?'回执 '+n:!i?'待重试':mark==='free'?'可试送':'被挡住'
      return `<li data-d8-slot="${i}" data-state="${mark}"><i aria-hidden="true"></i><b>${item}</b><span>${label}</span></li>`
    }).join('')}</ol>`
  }
  function mailChange(s,key,val){
    if(key==='route'){s.route=val;return}
    const q=s[s.route],head=q.sent.includes(0)
    if(key==='again'&&!head){
      q.failures++
      q.action=exterior(s)?q.failures===3?'确认仍未发出。同单同群的结果第一次可以越过它。':
        '确认还在等。已经到手的回执保持原样。':'转发甲仍排第一，其他转发都得等，即使来自别的工单。'
    }else if(key==='ok'&&!head){
      const late=q.sent.includes(1)
      q.sent.push(0)
      q.action=late?'结果的回执在前，确认的回执在后。读者最后看见的反倒是「已接单」。':
        '首条已收到回执。后续还得分别试送，不能替它们记成功。'
    }else if(key==='tail'){
      const sent=[]
      for(let i=1;i<4;i++)if(eligible(s,i)){q.sent.push(i);sent.push(queues[s.route][i])}
      q.action=sent.length?'按顺序拿到回执的有 '+sent.join('、')+'。':'没有新增回执。'
      if(!head&&exterior(s)&&q.failures<3)q.action+='42 的甲群结果还在等同单同群的确认。'
      if(!head&&!exterior(s))q.action+='这四条都要转给主会话。同类内部转发不能越过第一条。'
    }
  }
  function drawMail(s,v){
    const q=s[s.route],outside=exterior(s),sent=q.sent.includes(0)
    const title=sent?'首条在连续失败 '+q.failures+' 次后取得回执。':
      `首条已连败 ${q.failures} 次。下次隔 ${interval(s)} 秒再试。`
    const note=sent?'':outside?(q.failures<3?'后面同单同群的消息仍要等。':'后面同单同群的消息可以试送。'):
      (q.failures<3?'同类转发继续排队。':'已到总览报错门槛，同类转发仍要等。')
    v.text('delay',title+note)
    v.html('rack',schedule(s))
    v.text('mailnote',q.action||(outside?'试试先送后面三条，再让确认失败一次。':'同类内部转发用另一份副本，按甲、乙、丙、丁排列。'))
    v.text('receipts',q.sent.length?'本组回执顺序　'+q.sent.map((i,n)=>`${n+1}. ${queues[s.route][i]}`).join('　→　'):'本组还没有回执。')
    const alt=s[outside?'relay':'outside']
    v.text('mirror',`另一组 · ${outside?'同类内部转发':'对外回信'}。首条${alt.sent.includes(0)?'重试成功':'连败 '+alt.failures+' 次，仍未成功'}，共 ${alt.sent.length} 张回执。切回可继续。`)
    v.lock('again',sent)
    v.lock('ok',sent)
    v.lock('tail',[1,2,3].every(i=>q.sent.includes(i)))
  }
  function mailView(){
    return `<figure data-d8-box="mail" class="d8-mail">
      <figcaption>每组第一条都从连续失败两次开始。「可试」只表示前一条不再挡路，仍需试送才能拿到回执。</figcaption>
      ${select('route','调哪一组记录',{outside:'给观众群回信',relay:'同类转发到主会话'},'outside')}
      ${field('rack',schedule(mailStart()))}
      ${field('delay')}
      <div class="d8-actions">${btn('tail','依次试送后三条','ft-primary')}${btn('again','首条重试又失败')}${btn('ok','首条重试成功')}</div>
      ${tell('mailnote')}${field('receipts')}${field('mirror')}${resets('mail','重置两组')}
      <p class="d8-note">教学假设。每次试送时相应等待期已过。沿原顺序检查，未被拦住的后续项一试就成功，有回执的不再发。为看清乱序，本例假设群里看到的顺序也和回执相同。</p>
    </figure>`
  }

  const papers=[
    ['waiting','410','旧派工 P7 报告 waiting，等新事件。'],
    ['press','406','印单 K6 的请求已从本地发出，厂方回执栏空白。'],
    ['memory','413','会话历史里第一次出现留言 L9。'],
    ['config','411','管理员把新会话的默认模型改成乙。'],
    ['arrive','412','校对员的留言 L9 送达 P7 的执行会话。']
  ]
  const printStart=()=>({waiting:false,press:false,memory:false,config:false,arrive:false,
    task:'',order:'',judged:false,flip:'',review:false})
  const moves={'':'选择接班办法',same:'留 P7，不再投 L9',redo:'换 P8，再投一次 L9',carry:'换 P8，不再投 L9',manual:'留 P7，再投一次 L9'}
  const replies={'':'选择印单处理',print:'重送 K6',accept:'登记厂方已受理',hold:'保留未知，先核对'}
  const edits={'':'选一处改动',missing:'413 改为只认领，未入历史',time:'410 的报告移到 413 之后',proof:'找回印厂对 K6 的受理回执',config:'411 改为保留默认模型甲'}
  function review(s){
    if(!s.task||!s.order)return '先填写留言与印单的两项决定。'
    if(!s.arrive||!s.waiting)return '找出最后一份报告，再找这条留言何时交到 P7。单看一张纸，排不出两者的先后。'
    if(!s.memory)return '送进会话后，步骤有没有把这句话记下来？请补上能证明这一点的记录。'
    if(!s.press)return '接续的是这次工作。印厂能否另出一份，还需查那一笔印单的去向。'
    if(s.config)return '改动的是新会话的默认设置。这次留用原会话，试试拿掉这张与交接无关的记录。'
    if(s.task==='same'||s.task==='manual')return '410 以后又有一次投递。请比较 412 和最后一次报告，能把 P7 当成一直空闲吗？'
    if(s.task==='redo')return '留言已经出现在 413 的会话历史。换派工后再投一次，会多出一份。'
    if(s.order==='accept')return '406 只有本地发送记录。要写「已受理」，还缺印厂那头的证明。'
    if(s.order==='print')return '若印厂已经接单，只丢了回执，再送就可能印出两套。'
    return ''
  }
  function printChange(s,k,x){
    if(k==='judge'){s.judged=true;return}
    if(k==='apply'){s.review=true;return}
    if(k==='flip'){s.flip=x;s.review=false;return}
    const answered=s.judged||s.stale
    s[k]=x
    s.judged=false
    s.stale=!!answered
    s.flip=''
    s.review=false
  }
  const flips={
    '':'先选改动，再检查另一份记录。',
    missing:'这会让 P8 补投 L9。输入仍在原报告之后到达，还要换派工，印厂那头也仍然未知。',
    proof:'K6 现在有受理回执，可以补登记。P7 的最后一次报告仍早于 L9，换派工的结论没有动。',
    config:'P7、P8 都用之前的会话。改新会话设置不改变 410、412、413 的次序。',
    time:'先有 412 的投递、413 的历史，再报等待。中断时没有更新的输入，P7 留在原位。L9 已读，无须补投。406 没有多出印厂回执，K6 仍要核对。'
  }
  function drawPrint(s,v){
    const problem=s.judged?review(s):'',passed=s.judged&&!problem
    v.text('opinion',!s.judged?s.stale?'交接意见已改，需重新核对。':'':problem||
      'P7 报等待之后 L9 才到。换 P8，沿用已记下 L9 的历史，之后有报告或回合结束才计已读。K6 先核对，暂不重送。')
    v.one('[data-d8-twist]').hidden=!passed
    v.text('counter',passed&&s.review?flips[s.flip]:'')
    v.lock('judge',passed)
    v.html('new-order',passed&&s.review&&s.flip==='time'?
      '<ol class="d8-ordering"><li>412 · 送达</li><li>413 · 入历史</li><li>原 410 · 报等待</li><li>414 · 断电</li></ol>':'')
  }
  function printView(){
    return `<div data-d8-box="print" class="d8-print">
      <p>同一分钟内的记录按流水号先后生效。414 是宿主断电。下列纸条乱了序，报告、投递和历史记录完整。请勾出判断派工、重投和印单去向所需的原始证据，去掉无关项。</p>
      <fieldset><legend>档案袋　·　工单 78，旧派工 P7</legend>
        ${papers.map(([k,n,t])=>check(k,`<b>${n}</b>　${t}`)).join('')}
      </fieldset>
      <div class="d8-duo">${select('task','留言 L9',moves,'')}${select('order','印单 K6',replies,'')}</div>
      <div class="d8-actions">${btn('judge','核对交接单','ft-primary')}${btn('print-undo','撤回一步','ft-text')}${btn('print-reset','重做整题','ft-reset')}</div>
      ${tell('opinion')}
      <div data-d8-twist hidden>
        <h3>能让 P7 留下吗？</h3>
        <p>另取一份副本，只改一件事。要让 P7 保持等待，同时不重投 L9，也不改变你对 K6 的处理。哪条记录值得改？</p>
        ${select('flip','副本里的变化',edits,'')}
        <div class="d8-actions">${btn('apply','重排副本','ft-primary')}</div>
        ${field('new-order')}${tell('counter')}
      </div>
    </div>`
  }

  function render(){
    return `<section id="experiment">
      <h2>一条更正，该交给下一班几份？</h2>
      <p class="ft-intro">纪录片还没上字幕，工作站就断了电。剪辑师的更正已经送到会话。你要接过它，既不能漏掉，也别让下一步看见两份。</p>
      <p>字幕组把这件事记在一张工单上。第一次派工 A1 在执行中被打断，重启后由 A2 在原会话里接着做。先试下面这张交接单。</p>
      ${editView()}
      <h3>哪条记录让你改变主意？</h3>
      <p>DeepSeek 在 2026 年 10 月 31 日的执行原型里，把<strong>这件事</strong>记在工单 Ticket 上，把<strong>这一次由谁来做</strong>记成一次派工 Assignment。A1 停了，41 号工单、会话、目录和订阅还在。宿主先收掉旧派工的后台工作，再安排下一次。</p>
      <p>会话收到留言后，要等执行步骤把它从队列取走。步骤先认领，再写入历史，随后才调用模型。卡在认领之后、写入之前，队列里和历史里都可能找不到这句话。工单还留着投递记录，能把没进入历史的输入交给 A2。旧队列若有残本，必须在新派工的第一条消息之前取下。</p>
      <p>试把断电点移到模型启动之前。<strong>写进历史决定要不要再投，之后的一次报告或回合结束决定何时算已读。</strong>即使报告只说「正在查」，这个区分也成立。判断用的是完整的会话记录。只看到一段截断的聊天，没找到 M14，仍应先查原始记录。</p>
      <p>这会影响收尾时谁该接话。只看工单自己讨论里的跟进。结束时若仍未读，也没有确认、回答或交回，等其他负责人都释放后，才退回评估。已读的「谢谢」可以就此留档。为了查资料而旁听的讨论，不能唤醒已结束工单，也不给它处置责任。</p>
      ${sources(original('108-L116','003 · 跟进与已读'),original('144-L152','003 · 重启原段'),original('83-L103','007 · 投递、读取与收尾','007-architecture'),ref('s2-7','精读 · 故障与恢复'),ref('s2-4','001 · 工单的寿命','DS-06'))}
    </section>
    <section id="take-stage">
      <h2>明明已就绪，怎么还在报错？</h2>
      <p>另一张工单 52 上，片尾样式已经开了合并请求（PR），执行者报了就绪。还有一道问题等人回答，刚刚送给执行者的留言又失败了。面板只能写一行。先把留言改成已送达，再试着消掉问题。</p>
      ${panelView()}
      <p>原表按顺序找第一个符合的条件。屏幕上的一行说明<strong>眼下等什么</strong>，各行没有规定工作要依次走过哪些阶段。精读 §2.6 的关系只能从面板往回推。看到待审，可以回查带 PR 的就绪报告。只看到这份报告，还得先查投递故障和待答问题。</p>
      <p>改成「报告受阻」，去掉待答问题，在 CI 记录和人的留言间切换。自动校验不会替人解除挂起。人发来跟进，工单可以重新交给执行者。若卡在投递环节，仍有手动重试入口。有人直接进会话处理，或后来报出受阻、失败以外的新状态，也有机会继续。重启会按保存的报告与输入还原挂起原因。</p>
      <p>一次投递失败，系统会自动再投，先等 2 秒，此后翻倍，最长间隔 60 秒。试按的 <b>Retry</b> 会换派工。已经在等回答或等审阅时，先解决挡在前面的事。新模型和预设在创建会话时选定，老会话不会因换一次派工自动升级。</p>
      ${sources(original('5-L21','003 · 阶段表'),original('118-L143','003 · 失败与 Retry'),ref('s2-1','精读 · 七行判据'),ref('s2-6','精读 · 就绪与收尾'))}
      <h3>关了一个 PR，可以结案吗？</h3>
      <p>没有 PR，执行者报就绪就能完成。若问题无法复现，没什么需要人处理，报 dropped 后默认静默结束，除非命中规则要求回话。以后有人在自己的讨论下留言，仍可能通过重验恢复。</p>
      <p>有 PR 时，先圈出这张单自己开过的。比如它跟进旧版 P3，又为本次修改开出 P8 和 P9。关掉 P8 还要等 P9。两份自开的都关了，P3 没关也能满足这层条件。若它从没开过 PR，才要等所有跟进的都关掉。结局按最后一次相关关闭记录。</p>
      <p>还要看续办、重试、恢复的工作是否做完。已经确认或回答的跟进，如果随后既没有非进展报告，也没有读完后的回合结束记录，关闭事件也得等。等这些事收妥，后续的就绪报告才能按相同的 PR 条件收尾。</p>
      ${details('pull','哪些 PR 在列，谁能批准合并？',`
        <p>从一条 PR 起单，等执行者报告后跟进它。从本单分支开出的请求，执行者报告或 GitHub 来源发现后纳入。原型按分支路径最后一段和工单短名认领。重新打开就再跟进，取消对应订阅也停止跟进。聊天渠道只收一条最终通知，GitHub 自己会显示结果。</p>
        <p>合并另有条件。原型默认指令要求本单开出、已就绪、必要审批覆盖当前提交，新增与删除合计少于 200 行。新增 101 行、删除 99 行就已超出允许范围。下一版推送前还要撤回自动合并。即使审批没有正文，也能成为唤醒事件。</p>
        <p>默认不以 Agent 账号开启自动合并。交付要求没指定其他合并账号的工具，就交给人。宿主没有专门的合并裁决。若审批需要强制执行，还得由仓库侧要求审批并使旧审批失效。</p>
      `)}
      ${sources(original('82-L106','003 · 合并与结束'),original('125-L141','002 · 恢复前重验','002-authorization'))}
    </section>
    <section id="take-seat">
      <h2>预览还开着，下一张工单要等吗？</h2>
      <p>在工单 63 的独立副本里，执行者开着字幕预览，另有一个子 Agent 校对片尾。一个席位同时只供一张工单的执行者使用。这里只有一席常规席，外加一席专供人的跟进和状态请求。</p>
      ${chairView()}
      <p>把时刻定在回合结束后 30 分钟。正常等后台做完，到了上限，关掉的是执行者的 Shell 作业，子 Agent 还可以继续。换成无新输入的交人审阅，交接时就停掉子 Agent，预览却能留到整次派工结束。两份副本都可能腾出一席，继续做事的正好相反。</p>
      <p>就绪或提问之后又来了输入，不能径直套用这次交接。受阻或失败报告则直接交人。留下的预览在后续回合仍免半小时上限，退出也不唤醒执行者。人直接在执行会话里开启新一轮，同样遵守后台规则。</p>
      <p>席位从启动准备，或一次投递唤醒空闲执行者时算起。常规席已满，人的跟进或状态请求可以借用额外一席，并优先于新启动获得下一个空席。多个人同时要席仍可能等待。原件没有给出等待时间分布。</p>
      ${details('limits','5 秒、60 秒、10 分钟，各从哪里算？',`
        <p>主会话和执行会话在前台等 Shell 命令 5 秒，长命令转到后台，让下一步有机会接收消息。子 Agent 用 standard 预设，转后台的门槛是 60 秒。子 Agent 结束，它自己的作业也停。工单结束会收回子 Agent 可用的工作工具。</p>
        <p>首次派工前若目录不存在，准备命令最多跑 10 分钟。没有配置就从空目录开始。准备失败会留下输出，需重试或人的跟进再触发。准备与其他启动可以并行，耗时仍占本单的一席。</p>
        <p>准备时读执行变量，执行者在提示里还能看到变量说明。原型列的是目录、工单号、来源账号等信息，不含凭据。配置从面板改。原型以操作者的系统身份运行命令，工作目录与命令包装器只提供默认行为。接入陌生输入前，仍要独立限制系统身份和真实写入权限。</p>
        <p>停掉或重启进程内的插件，沿用派工关闭流程。每个执行者的后台工作最多等 10 秒。整个进程重启，后台工作直接终止。前述预览不可能跨这次进程重启继续运行。</p>
      `)}
      ${sources(original('23-L47','003 · 后台工作'),original('49-L80','003 · 启动与席位'),ref('s2-3','精读 · 交接对照'),ref('s2-3','006 · 两种账号','DS-11'))}
    </section>
    <section id="take-mail">
      <h2>为什么「已接单」反倒最后才到？</h2>
      <p>另看字幕组的一批回信。工单 42 给甲群的接单确认迟迟收不到成功回执。字幕结果已经排在后面。工单 43 也在给甲群发送通知。能让结果先到吗？</p>
      ${mailView()}
      <p>对外回信只看<strong>同一工单发往同一会话</strong>的前件。前件连续失败三次，后件可以越过它。前件自己仍要重试，所以结果和确认可能颠倒。换成同类内部转发，就算第三次失败已令总览报错，后件仍不能越过它。内部通知也在自己的队列里保序。</p>
      <p>不要把几个「三次」混成一个。003 第 183 行把有失败尝试的外发消息列作问题，直到发出或撤回。第 179 行与 007 的队列判据把连续三次用于放行后件。007 另按单条工作连续失败三次报告该类健康问题。输入投递异常则挂在工单上。</p>
      <dl class="d8-durations">
        <div><dt>给执行者的输入和内部转发</dt><dd>失败后等 2、4、8 秒……间隔最多 60 秒。前一条内部转发卡住时，后件还要再等。</dd></div>
        <div><dt>发给外部会话</dt><dd>5、10、20 秒……间隔最多 300 秒。另一张工单、另一处会话、无工单的消息不受这条确认阻挡。</dd></div>
        <div><dt>启动或回合遇到暂时故障</dt><dd>模型服务或网络偶发故障先重试三次。007 补充了细节，启动用 5、10、20 秒，失败回合依次等 15、30、60 秒提示继续。准备命令失败不走这条路。</dd></div>
      </dl>
      <p>这些数是失败与下一次尝试之间的等待设定。实际何时成功还受处理时间与排队影响。排不到席只是推迟，不能累计成一次失败。原件没有给出实测延迟或恢复率。</p>
      ${details('failed','读取来源和发出回复，何时才放弃？',`
        <p><b>收。</b>按这个版本的 GitHub 来源逻辑，404 也可能是访问权限变化。先保留读位置，下一轮再读。默认连续三轮轮询失败才报来源错误，成功一轮就清零。收到通知的 Issue 或 PR 持续读不到，从首次失败起满一天才放弃这次跟踪，明确已删除则立即放弃。讨论保留错误，后来的通知或讨论轮询仍有机会补读。</p>
        <p>飞书事件接收每次失败都报，话题轮询的错误记在讨论上。GitHub 列表和飞书分页遇到坏条目，原型跳过并计数。保存的配置被来源类型拒绝，会停用那个实例。活跃订阅继续轮询，最后事件与相关工单结束两者取较晚时点，再轮询两周。此后只靠常规通知或实时事件。</p>
        <p><b>发。</b>来源暂时关闭，回信等待。若不再监听该会话，或已明确永远不能投到，例如会话锁定、飞书原消息被撤回，就登记 dropped，保留时间、原因和工单，不能填成已发。另有一种改道，原评审评论消失，回复转到 PR 主讨论。</p>
      `)}
      ${sources(original('153-L191','003 · 存储、来源与渠道'),original('159-L181','007 · 队列明细','007-architecture'),original('199-L207','007 · 瞬时重试','007-architecture'),ref('s2-11','008 · 轮询与游标','DS-13'))}
    </section>
    <section id="take-proof">
      <h2>重启之后，能向剪辑师承诺什么？</h2>
      <p>先找最后一份报告。宿主重启时，正在忙的派工以 host restarted 收尾，按工单从旧到新安排替代派工。原本在等待、就绪、受阻或失败的派工，没有更新的输入就留在原位。如果那份报告之后又有输入到达派工，恢复决定就变了。</p>
      <p>再找更正留言进入历史的记录。那条记录足以决定要不要重投给执行会话。要回复「片名已经改好」，我还会打开实际预览，核对片名与音轨。要回复「观众群已收到」，还要查那一群、那一版的投递凭据。</p>
      <p>003 的恢复说明提醒执行者重做外部操作前检查工作目录、Git 历史和 GitHub。后续动作先存后做。007 进一步说明本地怎样记住待发项和回执。若外部已经受理、回执没传回来，本地仍可能只见待发。用新派工读一遍同一行，依然无法知道对端有没有收到。</p>
      <h3>也可以选择不重跑</h3>
      <p>MiniMax Code 报告第 22 页采用另一种交接。已完成而没报出的结果补报一次，被打断的轮次只报失败一次，排队的工作仍可恢复。OpenAI 的 Symphony 则从任务看板和工作目录重新判断调度资格，不要求调度器有持久数据库。三份材料各自回答了哪些工作能接回来，都没有替这张字幕工单证明群里收过几份。</p>
      <p>我的做法是先续查能重读的预览。对方可能已经接受的请求，先标结果未知，暂停重发。有对应的受理回执，就补记它。若确知未受理，核对内容与现行授权后再决定是否补发。即便渠道提供去重，也要核实同一接收方、同一内容、原动作编号和有效期。</p>
      <p>要把这里的时间参数用在自己的团队，我会先拿同一批回合比较人工跟进的排队时间、仍在运行的预览数量和确认晚于结果的次数。若迟到的「已接单」经常被当成重新开工，可以给回信加版次和原发生时间，再看误会是否减少。003 没有做过这项比较。</p>
      ${details('pause','若当时按的是暂停处理',`
        <p>暂停会挡住新派发、新评估、输入投递和回复，已经启动中的工作也要等恢复。来源仍记事件，执行者正在跑的一轮不被打断。评估的到期时间顺延。例如原定 10:08 到期，10:06 暂停，10:11 恢复，新的到期时间是 10:13。</p>
        <p>结束工单在暂停时收到人的跟进，先等候。恢复后的第一轮按那时的策略重验原授权，再决定能否续办。如果授权已经不成立，原单不接走消息。没有其他工单负责时，才回到评估。暂停本身不会消除已经发生的外部动作。</p>
      `)}
      ${sources(original('144-L155','003 · 恢复说明'),original('192-L203','003 · 暂停处理'),ref('s2-4','007 · 回执与待发项','DS-12'),ref('s2-6','002 · 重新核准','DS-07'))}
      ${sources(ref('s2-4','MiniMax §4.1 · 补报','MiniMax'),ref('s5','调度恢复 · Symphony 原文 §7.4','OAI-06'),'<a href="#learn/0/5/sec-5-3">全景 §5.3</a>','<a href="#learn/1/4/sec-4-4">产品 §4.4</a>','<a href="#learn/2/1/sec-1-5">工程 §1.5</a>')}
    </section>
    <section id="take-print">
      <h2>植物园明早只要一套展签</h2>
      <p>植物园请印厂印一套展签 K6。稍后，校对员另交来一句给网页配图用的说明 L9。它不改变印单。印厂没有承诺重复请求会合成一单。交班时，两件事都挂在工单 78 下。</p>
      ${printView()}
      <p class="ft-note">独立的教学案卷，依照 003 的执行协议判断内部接续。印单用本站的保守处置规则，所有操作都只改变这份副本。</p>
    </section>`
  }

  // Keep the controls in place, including when a native picker fires change
  // on each arrow key. Each independent case owns its own undo history.
  function mount(host){
    function open(name,initial,change,draw){
      const root=host.querySelector(`[data-d8-box="${name}"]`)
      const one=selector=>root.querySelector(selector)
      const output=id=>one(`[data-d8-out="${id}"]`)
      const view={
        one,
        text(id,value){const el=output(id);if(el.textContent!==value)el.textContent=value},
        html(id,value){
          const el=output(id)
          if(el.innerHTML!==value)el.innerHTML=value
        },
        lock(id,on){
          const control=one(`[data-d8="${id}"]`)
          control.setAttribute('aria-disabled',String(on))
        }
      }
      const inputs=[...root.querySelectorAll('select,input')]
      const stack=[]
      let s=initial()
      function paint(key){
        for(const el of inputs){
          const val=s[el.name.slice(3)]
          if(el.type==='checkbox')el.checked=val
          else if(el.value!==val)el.value=val
        }
        view.lock(name+'-undo',!stack.length)
        draw(s,view,key)
      }
      function act(k,value){
        if(k===name+'-reset'){
          s=initial()
          stack.length=0
        }else if(k===name+'-undo'){
          if(!stack.length)return
          s=stack.pop()
        }else{
          const previous=JSON.stringify(s)
          change(s,k,value)
          if(JSON.stringify(s)===previous)return
          stack.push(JSON.parse(previous))
        }
        paint(k)
      }
      root.addEventListener('click',event=>{
        const target=event.target.closest('button[data-d8]')
        if(!target||target.closest('[hidden]')||target.getAttribute('aria-disabled')==='true')return
        act(target.dataset.d8)
        if(target.dataset.d8===name+'-reset'){
          inputs[0].focus({preventScroll:true})
          inputs[0].scrollIntoView({block:'center',inline:'nearest'})
        }else keepVisible(target)
      })
      root.addEventListener('change',event=>{
        const el=event.target
        if(!inputs.includes(el)||el.disabled||el.closest('[hidden]'))return
        act(el.name.slice(3),el.type==='checkbox'?el.checked:el.value)
        keepVisible(el)
      })
      function keepVisible(el){
        const r=el.getBoundingClientRect()
        if(!r.height)return
        const top=root.ownerDocument.querySelector('body>header')?.getBoundingClientRect().bottom||0
        if(r.top<top||r.bottom>window.innerHeight)el.scrollIntoView({block:'center',inline:'nearest'})
      }
      paint('')
    }
    open('cut',editStart,editChange,drawEdit)
    open('panel',panelStart,panelChange,drawPanel)
    open('seat',chairStart,chairChange,drawChair)
    open('mail',mailStart,mailChange,drawMail)
    open('print',printStart,printChange,drawPrint)
  }
  window.studyFeatures['DS-08']={title:'断电前这句更正，要不要再投一次？',menu,render,mount}
})()
