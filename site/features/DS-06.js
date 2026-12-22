;(()=>{
  'use strict'

  const menu=[
    ['experiment','谁来接这句话'],
    ['domain-records','删一列，再交班'],
    ['domain-edges','哪些关系值得留'],
    ['domain-stars','同名的校对员']
  ]
  const ref=(key,part,label)=>`<a href="#source/${key}/${part}">${label}</a>`
  const original=(lines,label,doc='001-domain')=>`<a target="_blank" rel="noopener noreferrer" href="https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/${doc}.md#${lines}">${label}</a>`
  const button=(id,label,style='')=>`<button type="button" class="${style}" data-d6="${id}">${label}</button>`
  const select=(name,label,choices)=>`<label class="d6-select">${label}<select name="d6-${name}">${Object.entries(choices).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>`
  const check=(field,label,on)=>`<label class="d6-tick"><input type="checkbox" name="d6-${field}"${on?' checked':''}><span>${label}</span></label>`
  const rules={
    caption:['42','校正中文图说里的年份'],
    title:['57','修订英文标题']
  }
  const mail={
    photo:['M31','换封面照片','编辑罗青','@小校，请把封面照片换成渡口全景。','换封面照片'],
    date:['M32','更正年份','编辑罗青','@小校，图说的 1938 年请改回 1936 年。','更正图说年份','caption'],
    name:['M33','修订英文标题','编辑罗青','@小校，英文标题请改成 The Ferry。','修订英文标题','title'],
    bot:['M34','自动校验报告','排版机器人','检测到封面照片分辨率过低。'],
    self:['M35','小校自己的回复','小校','收到了，我先核对原稿。']
  }
  const origins={own:'本单发起处',context:'只订阅作参考',related:'仅有旧事件关联'}
  const phases={ended:'自然结束',live:'仍在办',stopped:'人已在面板叫停',expired:'结束后原发起人离开名单',notice:'在办时原发起人离开名单'}
  const fresh=(letter='photo',edge='own',phase='ended')=>({
    letter,edge,phase,unsub:false,subscribed86:false,received:false,flow:'before',events:[],
    caption:null,title:null
  })
  const copy=state=>JSON.parse(JSON.stringify(state))
  const keys=Object.keys(rules)
  const person=s=>!['bot','self'].includes(s.letter)
  const ids=list=>list.map(k=>rules[k][0]).join('、')
  const owners=s=>keys.filter(k=>s[k]?.holds)
  const isLive=(s,k)=>k==='title'||s.phase==='live'||s.phase==='notice'
  const kind=(s,k)=>k==='title'?'own':s.edge
  const phaseLabel=(s,k)=>k==='title'?'在办':({
    ended:'已自然结束',live:'在办',stopped:'面板已叫停',expired:'已结束，原发起人已移出名单',notice:'在办，已收到原发起人移出名单的通知'
  })[s.phase]
  const message=s=>mail[s.letter]
  const log=(s,text)=>s.events.push(text)

  // Input delivery, responsibility for a follow-up, and permission to act are
  // deliberately distinct. Removing a subscription later changes none of these facts.
  function arrival(s,k){
    const skip=note=>({type:'skip',note})
    if(s.letter==='self')return skip('来源过滤了自己的回复。')
    if(k==='caption'&&s.phase==='stopped')return skip('人已撤回授权。这张工单不再收件。')
    if(s.unsub)return skip('收到这句之前已经退订。')
    if(kind(s,k)==='related')return skip('能沿旧事件查证，关联本身不转送新留言。')
    if(!isLive(s,k)){
      if(!person(s))return skip('机器人的消息不能唤醒已结束的工单。')
      if(s.edge==='context')return skip('这条订阅只供参考，不能唤醒旧单。')
      if(s.phase==='expired')return skip('重验没通过。原发起人已不在名单，旧授权失效，工单保持结束。')
      return {type:'owner',holds:true,woke:true,note:'重验通过，按原授权恢复。还要核对这次要求。'}
    }
    const notice=k==='caption'&&s.phase==='notice'?'名单变化已通知在办者，原范围仍在。':''
    if(!person(s))return {type:'read',note:notice+'机器人只送来材料，不能让这张单多做一项工作。'}
    if(s.edge==='context'&&k==='caption')return {type:'read',note:notice+'在办时能读到，处置这句话不归 42。'}
    return {type:'owner',holds:true,note:notice+'执行者要核对原范围。'}
  }

  function route(s){
    s.received=true
    for(const k of keys)s[k]=arrival(s,k)
    const id=message(s)[0]
    if(s.letter==='self'){
      s.flow='filtered'
      log(s,`${id} 是小校自己的回声。来源先过滤，既不投给旧单，也不送评估。`)
      return
    }
    const inputs=keys.filter(k=>s[k].type!=='skip')
    const receive=inputs.length?`${ids(inputs)} 收到 ${id}。`:`两张旧单都没收到 ${id}。`
    if(!person(s)){
      s.flow='ignored'
      log(s,receive+'机器人的消息还要独立过准入。本例排版机器人不在允许名单，不能发起新工作。')
      return
    }
    const held=owners(s)
    if(held.length){
      s.flow='held'
      log(s,receive+`目前由 ${ids(held)} 判断。主会话只收到跟进通知，没有新接单决定。`)
    }else{
      s.flow='queued'
      log(s,receive+'无人负责这句跟进。已排入讨论 16 的评估队列，尚未接单。')
    }
  }
  function handle(s,k,back){
    const r=s[k],[no,scope]=rules[k]
    if(!r.holds){
      log(s,r.returned?`${no} 已交回过这条留言，不会再排一次队。`:
        `${no} ${r.type==='read'?'只收到参考材料':'没收到这条跟进'}，无权替它作决定，也没有东西可交回。`)
    }else if(r.taken){
      log(s,`${no} 已按原委托承接，仍持有这条跟进。本例停在执行之前。`)
    }else if(back){
      if(message(s)[5]===k){
        log(s,`${message(s)[4]}正是 ${no} 获准的工作。本例也没有另一张负责它的单，不能以超范围为由交回。`)
        return
      }
      r.holds=false
      r.returned=true
      r.note=`原范围只有「${scope}」。`
      const left=owners(s)
      if(!left.length)s.flow='queued'
      log(s,`${no} 交回并附理由「只获准${scope}」。`+(left.length?
        `${ids(left)} 仍有处置责任，尚不送评。`:'最后一位已交回。带着理由排进一次新评估，还没有新单。'))
    }else if(message(s)[5]===k){
      r.taken=true
      r.note=`按原范围负责「${message(s)[4]}」。`
      log(s,`${no} 能承接，原授权已覆盖。未增加工单，尚未改稿。`+
        (owners(s).length>1?'另一张单仍需单独判断。':''))
    }else{
      log(s,`${no} 只能${scope}。${message(s)[4]}超出这份授权。没有改稿，跟进仍在手里，可以交回。`)
    }
  }
  function main(s){
    switch(s.flow){
      case 'held':
        log(s,`接单被拒。${ids(owners(s))} 还持有跟进。即使罗青点名要求，主会话也不能抢接。`)
        break
      case 'queued':
        s.flow='eligible'
        log(s,'核过两张旧单和当前名单。罗青是 GitHub 名单内的发件人，直接点名，符合明确请求条件。有资格另立新单。'+(s.letter!=='photo'?'本例假设已经查明旧单没有在做这次改动。':''))
        break
      case 'eligible':
        s.flow='accepted'
        s.subscribed86=true
        log(s,`主会话为 ${message(s)[0]} 记下接单决定。新建 86，授权仅限「${message(s)[4]}」，首次派工待启动。两张旧单都没有扩权。${s.unsub?'86 的新订阅从这里开始。':''}`)
        break
      case 'accepted':
        log(s,`还是 ${message(s)[0]}。同一个事件再接一次，仍然只有新单 86。`)
        break
      case 'filtered':log(s,'来源没有把自己的回复交进来，主会话无事可接。');break
      case 'ignored':log(s,'排版机器人未获准发起工作。能给在办者提供参考，也不能据此另立新单。');break
    }
  }
  function advance(s,act){
    if(act==='remove'){
      s.unsub=true
      s.subscribed86=false
      const held=owners(s)
      log(s,'人已撤掉讨论 16 上的全部订阅。'+(!s.received?
        '来信还没进来，接下来两张旧单都不会从这里收件。':
        held.length?`刚才的消息仍归 ${ids(held)} 判断。退订只影响后续收件。`:'已记下的收件和去向不变，下一条不再沿这些订阅送来。'))
      return
    }
    if(!s.received)route(s)
    if(act==='main')main(s)
    else if(act!=='route'){
      const [k,how]=act.split('-')
      handle(s,k,how==='back')
    }
  }
  function disposition(s){
    if(s.flow==='held'){
      const held=owners(s),work=held.filter(k=>s[k].taken)
      return `${ids(held)} 持有跟进${work.length?'，其中 '+ids(work)+' 已承接':''}。没有新评估。`
    }
    return {
      before:'还未分送。可以先投给旧单，也可以直接试接。',filtered:'来源已过滤，未进入工单系统。',ignored:'机器人未获准发起工作。',
      queued:'已排队，尚未评估。',eligible:'已通过准入，还没有新单。',
      accepted:`已接为 86，只许${message(s)[4]}。${s.subscribed86?'86 从接单起新订阅讨论 16。':'86 也已退订。'}同一事件 ${message(s)[0]} 再接仍是这张单。`
    }[s.flow]
  }
  function difference(s){
    return keys.map(k=>`${rules[k][0]} ${s[k].woke?'恢复后':''}${s[k].type==='skip'?'未收':s[k].returned?'已交回':s[k].taken?'已承接':s[k].holds?'收到跟进':'只读到材料'}`).join('，')
  }


  function ferry(){
    return `<svg viewBox="0 0 180 106" role="img" aria-label="校样的原照片画成一艘渡船的近景，旁边列着原图说年份和英文标题。">
      <rect x="1" y="1" width="178" height="104" fill="var(--sem-env-fill)"/>
      <g fill="none" stroke="var(--sem-env-line)" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.4">
        <circle cx="136" cy="23" r="11" fill="var(--surface)"/>
        <path d="M2 38 16 30 23 32 40 19 58 33 67 31 92 44 118 32 131 36 158 24 178 34M2 56 22 44 34 47 55 36 76 46 97 50 115 42 143 46 166 38 178 43M2 58H178M4 63H41M109 64H160M151 74H172M6 78H31M128 85H178M4 94H53M46 97H102M105 92H146"/>
        <path stroke="var(--sem-env-ink)" fill="var(--surface)" d="M21 69Q84 83 152 66L137 82Q92 95 35 80Z"/>
        <path stroke="var(--sem-env-ink)" d="M31 75Q81 90 145 74M48 73V55H103V74M42 56 53 47H100L111 56ZM65 55V75M84 55V75M114 60 165 92M119 72 122 55"/>
        <circle cx="122" cy="51" r="3" fill="var(--sem-env-ink)" stroke="none"/>
      </g>
    </svg>`
  }
  function ticket(k){
    const [id,scope]=rules[k]
    return `<div class="d6-desk" data-d6-ticket="${k}" data-line="wait">
      <div class="d6-path" aria-hidden="true"><i></i></div>
      <div class="d6-slip">
        <div class="d6-label"><strong>${id}　${scope}</strong><span data-d6-place="${k}"></span></div>
        <div class="d6-current" data-d6-current="${k}"></div>
        <div class="d6-hand">${button(k+'-work',id+' 承接')}${button(k+'-back',id+' 交回')}</div>
        <div class="d6-local" data-d6-near="${k}"></div>
      </div></div>`
  }
  function inbox(){
    return `<figure class="d6-inbox">
      <figcaption>《渡口》封面校样　·　GitHub 讨论 16　·　本地副本</figcaption>
      <div class="d6-proof">${ferry()}<div class="d6-caption"><b>渡口，1938 年</b><i>Ferry Landing</i></div>
        <div class="d6-letter"><span data-d6-writer></span><q data-d6-words></q></div>
      </div>
      <p class="d6-note">承接，指按旧单的授权办理。超出范围或该由别人办，就把这句话交回主会话。小校还没有改稿。</p>
      <div class="d6-mailactions">${button('route','先按订阅分送','ft-primary')}${button('remove','由人退订整串讨论')}</div>
      <div class="d6-local" data-d6-near="top"></div>
      <div class="d6-map">${keys.map(ticket).join('')}</div>
      <div class="d6-key"><span>点线　待分送</span><span>实线　收到跟进</span><span>短划线　只作参考</span><span>空圈　未收件</span></div>
      <div class="d6-junction">
        <strong data-d6-outcome></strong>
        <div class="d6-tell" role="status" aria-atomic="true" data-d6-alert></div>
        <div class="d6-hand">${button('main','主会话试接单','ft-primary')}</div>
      </div>
      <details class="d6-journal"><summary data-d6-logtitle>处理记录</summary><ol data-d6-log></ol></details>
      <div class="d6-controls">
        ${button('undo','撤销一步','ft-text')}
        ${button('again','同一来信重试','ft-text')}
        ${button('reset','重置留言','ft-reset')}
      </div>
      <div class="d6-swap">
        <b>换个条件再试</b>
        <div class="d6-fields">
          ${select('mail','来信',Object.fromEntries(Object.entries(mail).map(([k,v])=>[k,v[1]])))}
          ${select('edge','42 与讨论 16',origins)}
          ${select('phase','42 收件前',phases)}
        </div>
        <div class="d6-local" data-d6-near="change"></div>
        <div class="d6-condition"></div>
        <div class="d6-alt" hidden></div>
        <a href="#source/DS-06/experiment">回看校样和来信</a>
      </div>
      <p class="d6-note">M 编号标记来源中的原消息。每次换条件都从来信前另开副本。点承接、交回或试接，会先走同一条分送路径。本站模拟，所有操作只到分派为止，不改稿、不发消息。</p>
    </figure>`
  }

  // Each specimen has the same IDs in a separate copy. Only the selected
  // fields go into the projection key. Outcomes are labels for checking it.
  const columns=['attempt','job','grant']
  const cols=['派工 P1','工单 28','授权 M8']
  const samples=[
    ['甲','执行中','在办','有效','等 P1 报告','P1 正在校字，没有交接。'],
    ['乙','已结束','在办','有效','等 P2 启动','P1 报受阻，人点了重试。P1 结束，P2 已排队，沿用原会话和工作目录。'],
    ['丙','已结束','已结束','有效','等人跟进后重验','本单不涉及合并请求，P1 报就绪，工单自然结束。'],
    ['丁','已结束','已结束','已撤回','不再恢复原单','人在面板叫停了这张单。旧委托不能再用。']
  ]
  const aims={next:'四种情况各该怎样接班',attempt:'P1 现在是否还在执行',grant:'原授权是否已撤回'}
  function projection(fields,aim){
    const groups=new Map()
    const outcomes={next:4,attempt:1,grant:3}
    for(const sample of samples){
      const key=fields.map(i=>sample[i+1]).join(' · ')||'空记录'
      if(!groups.has(key))groups.set(key,[])
      groups.get(key).push(sample)
    }
    let ambiguous=0
    const rows=Array.from(groups,([key,list])=>{
      const values=[...new Set(list.map(r=>r[outcomes[aim]]))]
      const bad=values.length>1
      if(bad)ambiguous++
      return `<div class="d6-merged" data-d6-clash="${bad}">
        <b>${list.map(r=>r[0]).join('、')}</b>
        <span>${key}</span><span>${bad?'分不清。':''}${values.join(' / ')}</span>
      </div>`
    }).join('')
    const explain=[]
    if(aim!=='grant'&&!fields.includes(0))explain.push('甲和乙的工单都在办，P1 却只有在甲还在执行。')
    if(aim==='next'&&!fields.includes(1))explain.push('乙和丙都有一次已结束的派工，旧授权也都还在。乙已有下一任，丙的工单却已收尾。')
    if(aim!=='attempt'&&!fields.includes(2))explain.push('丙和丁看起来都已收尾。只有丙还保留恢复的依据。')
    const text=ambiguous?explain.join(''):aim==='next'?
      '这份表能区分四种处置。试删一列，看看哪两行会合在一起。':
      `当你问「${aims[aim]}」，只留「${aim==='grant'?cols[2]:cols[0]}」就够了。合在一行的历史只要答案相同，就不妨碍这次判断。`
    return {html:`<div class="d6-colheads" aria-hidden="true"><b>样本</b><span>留下的值</span><span>对应的答案</span></div>${rows}`,
      report:`四份记录剩 ${groups.size} 种写法。${text}`}
  }
  function logbook(){
    return `<figure class="d6-records">
      <figcaption>只在下列四份副本中辨认经历。每份都用工单 28、授权 M8 和第一次派工 P1。假设没有其他日志可查，来源仍在监听，策略没变。</figcaption>
      ${select('aim','下一班要问',aims)}
      <fieldset><legend>交接表保留哪几列</legend>
        ${columns.map((v,i)=>check(v,cols[i],true)).join('')}
      </fieldset>
      <div class="d6-projection"></div>
      <div class="d6-verdict" role="status" aria-atomic="true"></div>
      <details class="d6-specimens"><summary>翻查四份原始记录</summary>
        ${samples.map(([no,,,,,line])=>`<p><b>${no}</b>　${line}</p>`).join('')}
      </details>
      ${button('rebuild','恢复交接表','ft-reset')}
    </figure>`
  }

  const choices={
    fate:['本条留言怎么处理',{blank:'先选去向',fresh:'另接一张新单',old:'原单恢复，核对改字',drop:'仅留档，不交旧单',watch:'旧单只读到背景'}],
    key:['重验时依据哪条身份记录',{blank:'先选一条记录',same:'同名校对员 F6',writer:'本次留言人 G6',client:'原委托人 G2'}],
    cause:['哪条关系最能解释去向',{blank:'先选一条关系',mention:'这次点名了小校',assigned:'首次派工已结束',own:'原单订阅起单处',match:'两份名册有同名'}]
  }
  function checkDecision({fate,key,cause}){
    if([fate,key,cause].includes('blank'))return '把处置和两条依据都填好，再核对。'
    if(key==='same')return 'F6 是飞书身份。即使两边确实是同一人，GitHub 也没有从飞书继承名单。'
    if(key==='writer')return 'G6 发来这次留言。核验旧授权先找当初凭名单点名委托小校的人。'
    if(cause==='match')return '同名不能把两套账号或两条讨论连在一起。查 71 当时从哪里接的工作。'
    if(cause==='assigned')return '派工结束只能说明这一任停下了。要解释这条消息能不能进旧单，还要查订阅。'
    if(cause==='mention')return '点名可以影响新工作能不能接。它不能说明哪张旧单要判断这次跟进。'
    if(fate==='watch')return '留言就在起单的讨论里。这里保留了自身订阅，和为查资料而旁听的情况不同。'
    if(fate==='drop')return 'G6 不在 GitHub 名单会影响新接单。旧单自然结束，原发起人仍在名单，自身订阅还收人的跟进。'
    if(fate==='fresh')return '旧单能按原授权继续判断，改这个字也没有超范围。不能凭同一句先另接一单。'
    return ''
  }
  const people=['f6','g2','g6']
  const names=['飞书 F6 林遥','GitHub G2 江宁','GitHub G6 林遥']
  function alternate([f6,g2,g6]){
    const history=names.map((name,i)=>name+' '+([f6,g2,g6][i]?'在':'不在')).join('，')
    const outcome=g2?'71 重验通过，继续判断。没有新候选。':g6?
      '71 重验失败，保持结束。G6 在本来源名单内并点了名，新请求可单独接。':'71 重验失败，保持结束。G6 也过不了本例的新请求准入。'
    const why=g2?(g6?'给 G6 新增资格没有消除 71 的责任。':'旧授权仍由 G2 支撑。'):
      g6?'旧单的依据和新请求的依据都变了。':'切断旧单还不够。新的点名也得有自己的依据。'
    const extra=f6?'':'改动 F6 不影响 GitHub，试着还原这一项。'
    const minimal=!g2&&g6&&f6
    return {history,outcome,minimal,summary:`${outcome} ${why}${extra}${minimal?'只需这两处变化。只改其中任一项都做不到两件事。':''}`}
  }
  function starChart(){
    return `<div class="d6-stars">
      <div class="d6-docs">
        <p><b>旧单 71</b>　江宁用 GitHub 账号 G2 点名小校，凭当时的名单委托校正星图里的错字。这张单自然结束，保留起单处的订阅。原讨论仍在监听。</p>
        <p><b>新留言</b>　GitHub 账号 G6，显示名林遥，在原讨论里写「@小校，『天狼星』误排成了『天浪星』，请改回来」。</p>
        <p><b>值班名册</b>　飞书名单有林遥 F6。GitHub 名单有江宁 G2，没有林遥 G6。这里没有其他工单。新接单只认本来源名单内的明确点名，不接推断请求，名单外点名也没有例外。</p>
      </div>
      <div class="d6-fields">${Object.entries(choices).map(([id,args])=>select(id,...args)).join('')}</div>
      <div class="d6-controls">${button('judge','核对交接意见','ft-primary')}${button('clear','重做星图题','ft-reset')}</div>
      <div role="status" aria-atomic="true" class="d6-answer"></div>
      <div class="d6-puzzle" hidden>
        <h3>能用最少的变动，令去向翻转吗？</h3>
        <p>另取留言到达前的独立副本。让 71 收不到这次跟进，同时让同文新留言获得另立工单的资格。能动的只有两份名册。勾选表示在名单内。</p>
        <fieldset><legend>副本中的名单</legend>
        ${people.map((p,i)=>check(p,names[i],i!==2)).join('')}</fieldset>
        <div class="d6-controls">${button('test','按这份名单试送','ft-primary')}${button('rewind','还原副本名册','ft-text')}</div>
        <div class="d6-trial" role="status" aria-atomic="true"></div>
        <details class="d6-copies" hidden><summary>比较已试的副本</summary><ol></ol></details>
      </div>
    </div>`
  }


  function render(){
    return `<section id="experiment">
      <h2>同一页校样，两张旧工单</h2>
      <p class="ft-intro">地方志编辑部让小校分两次改封面。一张工单只管中文图说里的年份，另一张只管英文标题。小校在原讨论下看见一条新留言。该交给谁？</p>
      ${inbox()}
      <h3>先分清两件事，收到了什么，获准做什么</h3>
      <p>原型把来源接纳的每个事件记成一条不可改写的 <b>Trigger</b>，把一串有先后顺序的讨论叫 <b>Thread</b>。一条消息能属于多串讨论，一串讨论也可以承载好几项委托。哪张工单 <b>Ticket</b> 会读到后续消息，取决于订阅 <b>Subscription</b>。</p>
      <p>先保留两张订阅，试让 42 交回，再请主会话判断。接着把「由人退订整串讨论」插到分送之前、之后各做一次。<strong>退订改变下一条的去向。已经交给在办者判断的这句话，还得由他处置。</strong></p>
      <p>回到最初的两张订阅，只把来信换成「更正年份」。42 能沿原委托接下，57 即使看到了同一句也不能越过英文标题的范围。跟进能不能送到，不查发言人有没有新接单资格。若有一张单只是为查资料才关注这串讨论，在办时能收到背景，结束后这条线唤不醒它。再往外一层，两串讨论曾共有一条事件，叫作 <b>Correlation</b>。沿这条关联能追查背景，它自己不投递下一条消息。</p>
      <p>这里把三件事分开记。<b>处置责任</b>决定谁该判断这条跟进。<b>授权 Mandate</b>固定了当初能做多远。<b>评估 Eval</b>才有权接下新的工作。人说了一句超出原范围的话，旧单可能先恢复，执行者读过才知道该交回。提新要求的人再有资格，也不能直接扩大原来的授权。</p>
      <p class="ft-source">2026-10-31 原型快照 8c32a9dc。${original('L5-L19','001 原图')} 与 ${original('L27-L37','概念表第 27–37 行')} 说明投递和恢复。${ref('DS-06','s2-4','订阅矩阵')} 可回查原词。交回一次、最后一位释放和退订后的责任见 ${original('L18-L44','002 第 18–44 行','002-authorization')}，重验失败见 ${ref('DS-07','s2-6','恢复与停止')}。</p>
      <details class="d6-aside">
        <summary>哪些细节要读到后续规格才知道？</summary>
        <p>单看 001 第 7 行，人的消息由订阅送到工单后就留在那里。第 37 行又写，执行者为查资料关注的讨论不带来权限。只读到一条背景消息，算不算接手？002 区分自身讨论与背景订阅，003 明说后者不负处置责任，可以独立评估。这里让 57 始终是讨论 16 的原订阅者，能观察它交回后，旁听者是否仍挡着新评估。</p>
        <p>主会话也能把明确指向某张单的消息挂回去。人可从面板另送评估。执行者只能移除本单误跟的无关讨论，不能擅自退掉起单处或来源要求跟进的讨论。上面的案情不加入这些干预。</p>
        <p>机器人和 CI 可能把材料送给在办工单，同时还要单独看新请求准入。它们不能唤醒已结束的单。人的跟进不同，即便一张单对应的合并请求已经关闭或合并，仍可保留订阅，待有人跟进、重验通过，再按原范围继续。人明确叫停则撤回原授权。</p>
        <p>${original('L108-L116','003 跟进和背景讨论','003-execution')}、${original('L81-L99','007 退订和交回','007-architecture')}。试验中的已收件指登记到工单的输入。不能据此推断执行者已经读完，更不能推断改动已经写回。</p>
      </details>
    </section>
    <section id="domain-records">
      <h2>「已结束」写在哪一列？</h2>
      <p>在另一份校字记录里，工单 28 派给一位执行者。这一次绑定叫 <b>Assignment</b>，记作 P1。它会经历待启动、执行中、已结束。一位同事想简化交接表，把三个状态压成一句「已结束」。试着删掉一列，把区分不开的记录叠在一起。</p>
      ${logbook()}
      <p>交接表里，甲和乙都还在办。乙已换成第二次派工，沿用的却是同一个执行会话。拿会话号当派工号，根本看不出这一换。把乙和丙放在一起，P1 的状态又完全相同。若看到 P1 结束就把工单归档，下一任还没启动，工作已经从清单上消失了。</p>
      <p>丙和丁都归档了。丙还存着当初那份授权的依据，丁已由人撤回。授权原文不变，能不能再用它，要看是否被撤回、恢复时是否仍符合当前策略。要是别处能从完整事件重建这些答案，表里可以少存列。要保住的是区别。</p>
      <p class="ft-source">${original('L32-L43','001 第 32–43 行')} 区分工单、授权、派工。执行者一侧只有最终报告才可能结束工单。对照 ${ref('DS-08','s2-6','无合并请求时的就绪报告')} 与 ${original('L135-L143','003 原会话中的重试','003-execution')}。四行是按规则构造的副本。</p>
    </section>
    <section id="domain-edges">
      <h2>为什么不把每条留言都送去评估？</h2>
      <p>把讨论 16 看成收件簿。它知道谁在订阅、哪一批正在评估，也保留过去的决定。一串讨论同时只跑一次评估。期间又来了需要判断的新事件，先合进下一批。评估本身不保存进度，它拿到这一批、讨论快照、包括已结束在内的工单清单和当前策略，才能判断有没有人在做同一件事。</p>
      <dl class="d6-outline">
        <dt>从哪里来</dt><dd>来源 <b>Source</b> 记住读到哪里、监听哪些讨论、自己的机器人是谁。它把平台消息译成事件。回复地址属于写回的渠道 <b>Channel</b>。能收到一条消息，不保证还能往原处回复。</dd>
        <dt>凭什么接</dt><dd>策略 <b>Policy</b> 规定各来源的名单、规则和接单模式。先按确定的准入条件分流。名单内直接点名可作明确请求，推断接单还需模型研判。决定有接单、停止、忽略和未完成。一个事件重复接单只建一张工单，单纯追加材料不用发明第五种决定。</dd>
        <dt>交给谁做</dt><dd>接单时固定来源身份、接收方式、策略版本、命中规则、强度和范围。工单保留输入、派工和回复渠道，用编号指回决定。执行者的会话与目录留在领域之外，通过一次次派工接进来。</dd>
      </dl>
      <p>若策略恰在这时变化，旧版下正在跑的评估要作废重排。已在做的工单则收到与自己有关的变动通知，原型不会立即取消在办委托。等自然结束后再有人跟进，才有恢复前的重验。上面的来信可分别试「在办时」与「结束后」移出名单。</p>
      <p>这份通知无法证明某次写入已被拦下。若场景要求即时撤权，我会在真正写回处再查现行许可，并让业务系统拒绝失效的请求。若要对多平台账号追责，也要另外核实身份。原型把发言账号当来源提供的属性，跨来源对应关系只写成说明文字。</p>
      <p class="ft-source">${ref('DS-06','s2-2','五个核心概念和六个支撑概念')}、${ref('DS-06','s2-3','三处记录归属')}、${original('L107-L141','002 策略变化与重验','002-authorization')}。在原型里，飞书话题回复和 GitHub 评审回复都要经渠道写回，执行者运行在 DSH 会话里。${original('L62-L75','可复用的部分')} 是分工和规则，各平台怎样收发要另定。</p>
      <details class="d6-aside">
        <summary>原文拒绝的十二种设计，分别会把什么弄混？</summary>
        <ol class="d6-rejects">
          <li>跨来源合并身份，会把一个地方的名单带到另一个地方。这里按来源记发言人。</li>
          <li>让评估自己预约未来事件，会让它反过来管理来源。要等一段时间才成立的条件交给来源观察。</li>
          <li>把等待或撤销当评估的长期状态，会留下悬案。超时可重排，或记为未完成。</li>
          <li>限制一串讨论只能有一张在办工单，图说和英文题名就无法分开交接。</li>
          <li>把「追加」也记成评估决定，明明只补了一条材料，却多了一次接单判断。</li>
          <li>给订阅再加一遍接单门槛，名单外校对员的线索可能传不进来。能用到哪里由旧授权限制。</li>
          <li>让关联代替订阅，共用过一次材料的讨论就会互传此后的消息。</li>
          <li>让会话决定工单状态，换手和恢复就可能被误报成结案。</li>
          <li>让执行者自行认定「人叫停了」，会把一句话直接升级成撤权。讨论中的停止要求由评估裁定，面板叫停是直接命令。</li>
          <li>一改策略就取消在办委托，会留下未交班的半成品。</li>
          <li>受阻就锁上会话里所有工具，人也进不去处理，恢复后也难报告。原型暂停自动输入。</li>
          <li>从报告语气猜是否在等人，就分不清「进度慢」和「需要你回答」。用结构化问题记录待决事项。</li>
        </ol>
        <p>${original('L45-L60','001 拒绝清单')}。这里只解释原型的选择。${ref('DS-06','s2-7','术语和六种报告')} 给系统内部用，回给编辑的话仍应写清哪一个字要他决定。</p>
      </details>
      <h3>什么时候能省掉这一层？</h3>
      <p>如果工作已经有人整理成看板条目，${ref('OAI-06','s2-5','Symphony 的调度器')} 可以从已有工单认领，关心谁在运行、何时重试。若同一串聊天里混着新请求、跟进和旁证，则要先把归属弄清。要是一个地方永远只有一件事、从不交接、也没有旁听者，可以先试只存一条任务记录。出现第二位负责人，或同一句话让两项工作发生不同变化，就该重新验证这种简化。</p>
      <p>DeepSeek 另文用每次约 300 条合成消息、约 20 个工作请求测试调度，每个方案跑 5 次，编码用耗时替身。去掉订阅直通，读缓存从每次 2,323 万 Token 增到 3,177 万，多了 854 万，以保留直通的一组为分母约增 37%。两组完成时间接近。不能把读缓存的增幅当成提速，或当成真实业务少漏单的证据。</p>
      <p class="ft-source">数据来自 ${ref('DS-02','s3-1','架构文章 §7.1')}。001 本身没有性能测量。对读 <a href="#learn/0/1/sec-1-4">全景 §1.4 的任务入口</a>、<a href="#learn/1/4/sec-4-2">产品 §4.2 的改口</a>、<a href="#learn/0/3/sec-3-3">全景 §3.3 的偏好边界</a>。一次改口属于哪张单，也不能直接推出用户以后都想这么做。</p>
    </section>
    <section id="domain-stars">
      <h2>星图校对，两份名册上的林遥</h2>
      <p>换到天文社。小校看见一条改字留言，你来替下一班写清去向。手上只有这三份材料。</p>
      ${starChart()}
      <p class="ft-note">另一份模拟档案。两边都用各自的账号编号。名单和留言都是虚构的，不会改变任何实际权限。核对 ${original('L37-L43','001 发言人和订阅')}、${original('L125-L141','002 原授权依据','002-authorization')}。</p>
    </section>`
  }


  function mount(host){
    const one=selector=>host.querySelector(selector)
    const all=selector=>[...host.querySelectorAll(selector)]
    const field=name=>one(`[name="d6-${name}"]`)
    const control=name=>one(`[data-d6="${name}"]`)
    const text=(selector,v)=>{one(selector).textContent=v}
    const disable=(name,value)=>control(name).setAttribute('aria-disabled',String(value))
    let scene=fresh(),prior='',undo=[]
    let passed=false,trials=[]
    for(const el of all('.d6-local')){
      el.setAttribute('role','status')
      el.setAttribute('aria-atomic','true')
    }
    function draw(status='',where=''){
      const s=scene,[code,,writer,line]=message(s)
      for(const [name,value] of [['mail',s.letter],['edge',s.edge],['phase',s.phase]]){
        if(field(name).value!==value)field(name).value=value
      }
      text('[data-d6-writer]',code+'　'+writer)
      text('[data-d6-words]',line)
      one('.d6-letter').classList.toggle('d6-machine',!person(s))
      for(const k of keys){
        const r=s[k],type=r?.type||'wait'
        const relation=kind(s,k)
        one(`[data-d6-ticket="${k}"]`).dataset.line=type
        const edge=origins[relation]+(s.unsub&&relation!=='related'?' · 已退订':'')
        text(`[data-d6-place="${k}"]`,edge)
        const label=!r?'来信尚未分送':type==='skip'?'未收到':type==='read'?'只作参考':
          r.returned?'收到后已交回':r.taken?'已承接':'收到，待判断'
        const was=phaseLabel(s,k)
        const phase=r?.woke?'自然结束 → 已恢复':was
        text(`[data-d6-current="${k}"]`,phase+'　'+label+(r?'。'+r.note:''))
      }
      text('[data-d6-outcome]',disposition(s))
      for(const el of all('.d6-local'))el.textContent=el.dataset.d6Near===where?status:''
      text('[data-d6-alert]',where?'':status)
      text('[data-d6-logtitle]',`处理记录 · ${s.events.length} 条`)
      one('[data-d6-log]').innerHTML=s.events.length?s.events.map(v=>`<li>${v}</li>`).join(''):'<li>还没有处理这条消息。</li>'
      disable('route',s.received)
      const unsubscribed=s.unsub&&!s.subscribed86
      disable('remove',unsubscribed)
      disable('again',!s.events.length)
      disable('undo',!undo.length)
      control('route').textContent=s.received?(s.flow==='filtered'?'已过滤':'已核对去向'):'先按订阅分送'
      control('remove').textContent=unsubscribed?'已执行退订':s.unsub?'由人退订新单 86':'由人退订整串讨论'
      control('main').textContent=({queued:'核对新请求资格',eligible:'确认另立 86',accepted:'再接同一条'})[s.flow]||'主会话试接单'
      const edge={own:'两张工单分别起于讨论 16。',context:'42 起于讨论 9，为查资料订阅了 16。57 起于 16。',related:'42 起于讨论 9。9 和 16 曾共用一条旧事件，这条来信只属于 16。57 起于 16。'}[s.edge]
      text('.d6-condition',edge+'来源一直在监听。两张单原先都由名单内的人首次点名发起。罗青是另一位名单内编辑，排版机器人不在允许名单。')
      one('.d6-alt').hidden=!prior
      text('.d6-alt',prior)
    }
    function start(reset=false){
      const s=scene
      if(reset)prior=''
      else if(s.events.length){
        const reading=s.received?difference(s):'尚未分送'
        prior=`上份副本 · ${message(s)[0]}，42 ${origins[s.edge]}，${phases[s.phase]}。${reading}。${s.unsub?'执行过退订。':''}${disposition(s)}`
      }
      scene=reset?fresh():fresh(field('mail').value,field('edge').value,field('phase').value)
      undo=[]
      one('.d6-journal').open=false
      draw(reset?'已回到原校样，清空处理记录和对照。':`新副本已就绪。${message(scene)[3]} 42 ${origins[scene.edge]}，${phases[scene.phase]}。`,reset?'':'change')
    }
    function play(action){
      if(action==='reset'||action==='again'){
        start(action==='reset')
        const route=control('route')
        route.focus({preventScroll:true})
        route.scrollIntoView({block:'center',inline:'nearest'})
        return
      }
      if(action==='undo'){
        if(!undo.length)return
        scene=undo.pop()
        draw('已撤销上一步。'+(scene.events.at(-1)||'回到收件前。'))
        return
      }
      undo.push(copy(scene))
      advance(scene,action)
      const where=action==='main'?'':action.includes('-')?action.split('-')[0]:'top'
      draw(scene.events.at(-1),where)
    }
    function drawRecords(reset=false){
      if(reset){
        field('aim').value='next'
        for(const key of columns)field(key).checked=true
        one('.d6-specimens').open=false
      }
      const keep=columns.flatMap((key,i)=>field(key).checked?[i]:[])
      const view=projection(keep,field('aim').value)
      one('.d6-projection').innerHTML=view.html
      text('.d6-verdict',(reset?'已恢复。':'')+view.report)
    }
    function refreshTrials(){
      one('.d6-copies').hidden=!trials.length
      one('.d6-copies ol').innerHTML=trials.map(x=>`<li>${x.history}。<br>${x.outcome}</li>`).join('')
    }
    function resetTrial(){
      people.forEach((p,i)=>{field(p).checked=i!==2})
      text('.d6-trial','')
    }
    function discardAnswer(reset){
      const priorAnswer=passed||one('.d6-answer').textContent
      passed=false
      trials=[]
      if(reset)for(const key of Object.keys(choices))field(key).value='blank'
      text('.d6-answer',reset?'已清空交接意见和所有副本。':priorAnswer?'意见已改，请重新核对。':'')
      one('.d6-puzzle').hidden=true
      disable('judge',false)
      control('judge').textContent='核对交接意见'
      resetTrial()
      one('.d6-copies').open=false
      refreshTrials()
    }
    function exercise(action){
      if(action==='clear'){discardAnswer(true);return}
      if(action==='judge'){
        const answer=Object.fromEntries(Object.keys(choices).map(k=>[k,field(k).value]))
        const problem=checkDecision(answer)
        passed=!problem
        text('.d6-answer',problem||'71 保留自身订阅，G2 的原授权重验通过。G6 的跟进由 71 接手，只核对获准的错字。下一步试着改变去向。')
        one('.d6-puzzle').hidden=!passed
        disable('judge',passed)
        control('judge').textContent=passed?'意见已核对':'核对交接意见'
        return
      }
      if(!passed)return
      if(action==='rewind'){
        resetTrial()
        text('.d6-trial','名单回到来信前。已试副本仍可查。')
        return
      }
      const result=alternate(people.map(p=>field(p).checked))
      if(!trials.some(t=>t.history===result.history))trials.push(result)
      refreshTrials()
      text('.d6-trial',result.summary)
    }
    host.addEventListener('change',event=>{
      const target=event.target
      if(target.closest('.d6-swap')){
        start()
        const box=target.getBoundingClientRect()
        const header=document.querySelector('body>header')?.getBoundingClientRect()
        if(box.height&&(box.top<(header?.bottom||0)||box.bottom>window.innerHeight)){
          target.scrollIntoView({block:'center',inline:'nearest'})
        }
      }
      else if(target.closest('.d6-records'))drawRecords()
      else if(target.closest('.d6-puzzle'))text('.d6-trial','名单已改，按当前副本重新试送。')
      else if(target.closest('.d6-stars'))discardAnswer(false)
    })
    host.addEventListener('click',event=>{
      const el=event.target.closest('button[data-d6]')
      if(!el||el.closest('[hidden]')||el.getAttribute('aria-disabled')==='true')return
      if(el.closest('.d6-inbox'))play(el.dataset.d6)
      else if(el.closest('.d6-records'))drawRecords(true)
      else exercise(el.dataset.d6)
    })
    draw()
    drawRecords()
  }
  window.studyFeatures['DS-06']={title:'两张旧工单，谁该接这条留言？',menu,render,mount}
})()

