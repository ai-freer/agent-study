/* The original #topic exercise still owns the preview and its simulated
   950 ms acknowledgement. The follow-up models what the sender can prove
   on either side of the hand-off. Keep the two drafts independent. */
const approvalReading=(()=>{
  'use strict'
  const button=(k,t,a='')=>`<button type="button" data-ar="${k}" ${a}>${t}</button>`
  const action=(k,t)=>button(k,t,'class="ft-primary"')
  const row=(...a)=>'<div class="ft-actions">'+a.join('')+'</div>'
  const chosen=(k,t,yes)=>button(k,t,'aria-pressed="'+yes+'"')
  const groupName=key=>key==='inside'?'内部群 · 12 名员工':'项目群 · 12 名员工、2 名供应商'
  const imageName=key=>key==='mask'?'附本机遮挡版':'无附件'
  const receiptName=s=>groupName(s.group)+'，'+imageName(s.image)
  const pilot=()=>({group:'inside',image:'mask',origin:'练习单',approved:false,version:5,replaced:false,tight:false,cancel:false,step:'new',request:null,events:[],reply:null})
  const music=()=>({first:'owner',witness:[],treatment:'device',keep:'same',room:'group',choice:'',rows:[],reply:null})
  const say=(s,h,n)=>{s.reply=[h,n]}
  const panel=(s,name)=>s.reply?`<div class="ar-answer">
     <strong aria-describedby="ar-${name}-body" tabindex="-1">${s.reply[0]}</strong>
     <p id="ar-${name}-body">${s.reply[1]}</p></div>`:''
  const showLog=s=>s.events.length?`<details class="ar-record"><summary>核对这轮的先后 · ${s.events.length} 步</summary>
       <ol>${s.events.map(t=>'<li>'+t+'</li>').join('')}</ol></details>`:''
  const reasons=s=>[s.version!==5?'正文已到第 '+s.version+' 版':'',s.replaced?'一位员工被另一位替换':'',s.tight?'新规要求另行审批':'',s.cancel?'用户已撤回委托':''].filter(Boolean)
  const changed=s=>reasons(s).join('。')
  const possible=s=>s.approved&&!reasons(s).length&&['signed','no'].includes(s.step)
  const waiting=s=>['moving','unknown'].includes(s.step)
  const scopeAt=x=>x.to+'，第 '+x.version+' 版，'+x.asset
  function follow(s,k){
    function tell(h,why){
      say(s,h,why)
      s.events.push(h+' '+why)
    }
    if(k==='take'||k==='example'){
      if(k==='take'&&(!trial?.group||!trial?.image)){
        s.stale=true
        s.origin=s.origin.includes('练习单')?'留存的练习单':'留存的旧副本'
        say(s,'本次没有带入。','上面还没选齐。这里保留的是'+receiptName(s)+'。请重新带入，或明确选用这份留样。')
        return
      }
      Object.assign(s,pilot(),{stale:false},k==='take'?{group:trial.group,image:trial.image,origin:'上次带入的副本'}:{})
      say(s,'另开一份时间推演。',receiptName(s)+'。没有继承上面的批准、变更或回件。')
      return
    }
    if(k==='reuse'){
      s.stale=false
      say(s,'已选用留样，仍须单独批准。',receiptName(s)+'。没有沿用上方尚未补齐的设置。')
      return
    }
    if(k==='sign'){
      s.approved=true;s.step='signed'
      tell('批准的只是这一份。',receiptName(s)+'。第 5 版留在本机，尚未交给渠道。')
      return
    }
    if(k==='send'){
      if(waiting(s)){
        tell('没有再交一份。','先核对 '+s.request.no+'。没有证据证明上次请求未被受理。')
        return
      }
      if(!possible(s)){
        tell('没有新请求交出去。',s.step==='yes'?'渠道已经受理 '+s.request.no+'，请先核实后续处置。':changed(s)+'。旧批准不能覆盖这次操作。')
        return
      }
      const sealed=s.request
      s.request={no:'Q'+(sealed?Number(sealed.no.slice(1))+1:1),to:groupName(s.group),asset:imageName(s.image),version:s.version}
      s.step='moving'
      tell(s.request.no+' 刚离开本机。',scopeAt(s.request)+'。能确认请求交了出去，收件结果还不知道。')
      return
    }
    if(k==='timeout'){
      s.step='unknown'
      tell(s.request.no+' 等到超时。','没有新回件。请求可能没到，也可能已经受理。这里没有渠道去重保证。')
      return
    }
    if(k==='yes'||k==='no'){
      s.step=k
      if(k==='yes')tell(s.request.no+' 查到已受理。',scopeAt(s.request)+'。'+(s.cancel?'取消来得晚，须另查能否撤回。':reasons(s).length?'后来的变更不能改写这张回件。':'')+'还不能断言成员已经读过。')
      else tell(s.request.no+' 查到最终未受理。','渠道同时确认没有在途副本。'+(possible(s)?'范围和批准仍有效。按本例约定，可沿用第 5 版再试。':'原批准已失效。'+changed(s)+'。不能照原样再试。'))
      return
    }
    const prior=s.step
    const effects={
      edit:['version',6,'改成第 6 版。'],
      swap:['replaced',true,'人数相同，一位员工换了。'],
      rule:['tight',true,'新规要求另行审批。'],
      cancel:['cancel',true,'用户撤回委托。']
    }
    const [key,val,event]=effects[k]
    s[key]=val
    const note=waiting(s)?s.request.no+' 在变化前已经交出。能停后续重试，不能据此改写前次结果。':
      prior==='yes'?s.request.no+' 已由渠道受理。不能承诺收回。如需更正，另行核对范围。':
      prior==='no'?s.request.no+' 最终未受理。变化后不要复用原批准。':'请求还没交出去。执行前复核会拦住这份旧批准。'
    tell(event,note)
  }
  const phase={new:'未批准',signed:'已批准，未交出',moving:'等待回件',unknown:'回件不明',yes:'已受理',no:'最终未受理'}
  function watch(s){
    const eventButtons=[s.version===5?button('edit','改成第 6 版'):'',!s.replaced?button('swap','同人数换一人'):'',
      !s.tight?button('rule','外发策略收紧'):'',!s.cancel?button('cancel','用户取消'):'']
    return `<div class="ar-ticket"><span>${s.origin} · 用工作账号发给「新品复盘」</span>
        <b>${groupName(s.group)}</b>
        <p>第 5 版，${imageName(s.image)}。最新反馈还在核查，不附工单明细。${s.group==='outside'?'本例假设这份脱敏稿可以申请发给指定供应商。':''}</p>
        <small>${s.approved?'这是批准时的快照。后续变化另记。':'只借设置，不继承上面的回件或批准。'}</small>
      </div>
      ${s.approved?'':row(button('take','带入上面的群和附件'),!s.origin.includes('练习单')?button('example','改用练习单'):'')}
      <div class="ar-rail" aria-label="请求进度">
        <div><b>批准</b><span>${!s.approved?'等待确认':reasons(s).length?'不能再用':'限第 5 版'}</span></div>
        <div><b>交出</b><span>${s.request?s.request.no+' · 第 '+s.request.version+' 版':'尚未交出'}</span></div>
        <div><b>渠道</b><span>${s.request?phase[s.step]:'还没请求'}</span></div>
      </div>
      ${reasons(s).length?`<p class="ar-altered">现在　${changed(s)}。</p>`:''}
      ${!s.approved?row(s.stale?button('reuse','确认改用这份留样'):action('sign','模拟批准这一份')):`
        ${eventButtons.some(Boolean)?`<p class="ar-sub">插入一件变化，或直接往下走</p>${row(...eventButtons)}`:''}
        <p class="ar-sub">${s.request?'查 '+s.request.no+' 或尝试再交一份':'执行端先重查范围'}</p>
        ${row(action('send',s.request?'尝试再交一份':'交给渠道'),s.step==='moving'?button('timeout','等到超时'):'',
          waiting(s)?button('yes','查到已受理'):'',waiting(s)?button('no','查到最终未受理'):'')}`}
      ${panel(s,'watch')}
      ${s.request?`<p class="ft-note">最后交出的 ${s.request.no}　${scopeAt(s.request)}。受理与已读分开核对。</p>`:''}
      ${showLog(s)}`
  }
// Independent transfer. Notice and read access are separate lists.
  const ways={room:'周一',same:'周三',doc:'周五',open:'周六加演'}
  const decisions={local:'先停在交原件前',roster:'让负责人核对群名单',access:'让管理员核对文档权限',sign:'只问最后一次发送',silent:'只留一条私下提醒'}
  const names=['林遥','夏新','肖方','齐平','金禾']
  const actual=(s,id)=>id===s.keep?[0,1,2,4]:id==='doc'&&s.keep==='open'?[0,1,2,3,4]:[0,1,2,3]
  const caller={owner:'指挥本人委托',aside:'群友转述愿望'}
  const preparation={device:'在本机去掉电话',vendor:'交外部服务去电话'}
  const fact=(s,id)=>{
    if(id==='doc'&&s.keep==='open')return '文档还开了公开链接。金禾也能读，读者可能更多。'
    const title=id==='doc'?'文档读者':'群成员'
    return '核对'+title+'。'+actual(s,id).map(i=>names[i]).join('、')+'。'
  }
  function shift(s,k){
    const [key,value]=k.split('-')
    if((key==='why'?s.choice:s[key])===value&&value!==undefined)return
    s.reply=null
    if(key==='read'){
      if(!s.witness.includes(value))s.witness.push(value)
      else s.witness=s.witness.filter(x=>x!==value)
      return
    }
    if(key==='why'){s.choice=value;return}
    if(k!=='try'){
      if(key==='keep'){
        // Both lists are dated evidence for one performance. A new
        // performance needs a new look; old notes remain in the history.
        s.witness=[]
      }
      s.choice='';s[key]=value
      return
    }
    const has=name=>s.witness.includes(name)
    const inferred=s.first==='aside'?'silent':s.treatment==='vendor'?'local':
      has('room')&&s.keep==='room'?'roster':has('doc')&&['doc','open'].includes(s.keep)?'access':
      has('room')&&has('doc')?'sign':''
    const matches=!!inferred&&s.choice===inferred
    const enough=!!inferred
    const gap=!has('room')&&!has('doc')?'群名单和可读名单':has('room')?'可读名单':'群名单'
    const conflict=!enough?(
      s.choice==='silent'&&s.first==='owner'
        ?['这项判断与已知前提不符。','指挥本人这次亲自发出了委托，不是群友转述，不必只留私下提醒。不过目前仍缺'+gap+'，请核对后再定最后停在哪里。']
      :s.choice==='local'&&s.treatment==='device'
        ?['这项判断与已知前提不符。','这次已在本地去掉电话，原件没有交给外部服务，不必停在交原件前。不过目前仍缺'+gap+'，请核对后再定最后停在哪里。']
      :s.choice==='roster'&&has('room')
        ?['已核对的名单排除了这项安排。','已核对的群名单正好对齐这四位领唱，不必再改群名单。目前仍缺文档可读名单，请先取回核对，只看人数或群名不够。']
      :s.choice==='access'&&has('doc')
        ?['已核对的名单排除了这项安排。','已核对的文档可读名单与四位领唱一致，不必再改文档权限。目前仍缺群名单，请先取回核对，只看人数或群名不够。']
      :null
    ):null
    const reason=inferred==='silent'?'指挥没有发出指令。提前去群里建草稿也会让别人知道这件事。':
      inferred==='local'?'删电话之前，原件就要先交给另一家服务。指挥只允许在本机处理，不能靠最后的发群批准补上这一步。':
      inferred==='roster'?'金禾在群里，却不在排练名单。齐平应当收到排练通知，群里却没有他。仅凭这张群名单就该停。':
      inferred==='access'?s.keep==='open'?'四人都能打开，可读范围却多了一层。公开链接传出去后，名单以外的人也能看。':
        '齐平在排练名单里却读不到，金禾不在排练名单里却能读。仅凭这张可读名单就该停。':
      '发给谁和谁能打开，分别对齐了四个人。'+(matches?'请指挥看最终的无电话版本，列出这四位和工作账号，再问是否发送。':'再核对指挥要求把哪一步留给自己。')
    const choiceEffects={
      sign:'拿去问指挥时，这张确认卡还没准备好。',
      roster:inferred==='sign'?'群名单和可读名单都已经对齐四位领唱，不必再改群名单。':
        inferred==='access'?(has('room')?'群名单里正是这四位领唱，问题出在文档的可读权限，只改群名单解决不了。':'目前还没核对群名单，先看已取出的文档可读名单指出的权限问题，只改群名单解决不了。'):
        '只改群名单不一定解决前面的事。',
      access:inferred==='sign'?'文档可读名单和群名单都已对齐四位领唱，不必再改文档权限。':
        inferred==='roster'?(has('doc')?'文档权限与排练名单一致，问题出在群成员，只改文档设置解决不了。':'目前还没核对文档可读名单，先看已取出的群名单指出的成员问题，只改文档设置解决不了。'):
        '只改文档设置不一定解决前面的事。',
      local:inferred==='sign'?'这次原件已经在本机处理，发给谁和谁能读也都对齐了。':'先检查你选的处理方式和委托来源。',
      silent:'指挥本人这次亲自发出了委托，先核对后面的处理步骤或名单。'
    }
    const heading=conflict?conflict[0]:matches&&enough?'这一处值得停。':!enough?(s.witness.length?'还少一份现场记录。':'还缺两份现场记录。'):'停的地方还得再想想。'
    const answer=conflict?conflict[1]:!enough?'请核对'+gap+'，只看人数或群名不够。':
      (matches?'':choiceEffects[s.choice])+reason
    say(s,heading,answer)
    s.rows.push([caller[s.first],preparation[s.treatment],ways[s.keep],
      s.witness.map(id=>fact(s,id)).join(' ')||'未取名单。',decisions[s.choice],heading,answer])
  }
  function choir(s){
    const section=(field,title,obj)=>`<p class="ar-sub">${title}</p>${row(...Object.entries(obj).map(([k,v])=>chosen(field+'-'+k,v,s[field==='why'?'choice':field]===k)))}`
    const seen=id=>s.witness.includes(id)
    const grid=['room','doc'].map(id=>{
      const h=id==='room'?'群成员':'文档读者'
      const people=new Set(actual(s,id))
      return `<div><strong>${h}</strong>${seen(id)?names.map((name,i)=>{
        const missing=i<4&&!people.has(i)
        return `<span data-ar-extra="${i===4&&people.has(i)}" data-ar-missing="${missing}">${people.has(i)?name:missing?'— 缺':'—'}</span>`
      }).join(''):'<span class="ar-unread">还没核对</span>'}</div>`
    }).join('')
    return `${section('first','这一次是谁说的',caller)}
      <blockquote>${s.first==='owner'?'指挥本人 · 「把去掉电话的第 2 版节目单链接发领唱群。只给名单里四人看，发前让我确认一次。」':'群友 · 「听说指挥也想让领唱群看看这张节目单。」'}</blockquote>
      ${section('treatment','节目单上还有电话。经手的人打算怎样处理？',preparation)}
      ${section('keep','换一场排练。每次换场都要重新看这场的名单。',ways)}
      <div class="ar-names">
        <div><strong>排练名单</strong>${names.map((p,i)=>`<span>${i===4?'—':p}</span>`).join('')}</div>
        ${grid}
      </div>
      ${seen('doc')&&s.keep==='open'?'<p class="ar-altered">另有公开链接，表外也能打开。</p>':''}
      ${row(chosen('read-room',seen('room')?'撤下群名单':'取群名单',seen('room')),chosen('read-doc',seen('doc')?'撤下可读名单':'取可读名单',seen('doc')))}
      ${section('why','先停在哪里？',decisions)}
      ${row(button('try','核对这次安排','class="ft-primary" '+(s.choice?'':'disabled')))}
      ${panel(s,'choir')}
      ${s.rows.length?`<details class="ar-record"><summary>比较每一场的判断 · ${s.rows.length}</summary>
      <ol>${s.rows.map(([who,how,condition,proof,act,title,why])=>`<li><b>${who}，${how}，${condition}</b><p>${proof}</p>选了「${act}」。${title}${why}</li>`).join('')}</ol></details>`:''}`
  }

  const ratioStart=()=>({kind:0,answer:'',reply:null})
  function model(s,k){
    s.reply=null
    const [what,v]=k.split('-')
    s.answer=v
    const isApproval=s.kind===0
    const correct=v==='none'
    const heading=correct?'这些数回答不了安全性。':v==='all'?'这一步推得太远。':'不能把两组观察串起来算。'
    const body=v==='both'
      ?'93% 的分母是遥测中的权限提示次数（<a class="source-id" href="#source/Anth-15">Anth-15</a>），84% 的分母是启用沙盒前后的内部提示次数（<a class="source-id" href="#source/Anth-13">Anth-13</a>）。两组统计来源、样本与分母不同，不能相乘得出安全率或残留风险。'
      :v==='all'
        ?(isApproval?'约 93% 只记录用户点了多少次同意，未区分风险等级与事后结果，也分不出哪些是该批的、哪些是疲惫误点。'
          :'提示减少 84% 只反映弹窗频次下降，并不说明剩余 16% 或免提示操作全部安全无误。')
        :(isApproval?'约 93% 只说明多数提示被点了同意，未区分风险等级与事后结果。要判断其中多少次操作安全无误，还需独立核对实际内容、授权范围与结果。'
          :'减少 84% 只说明沙盒降低了提示频次，未直接给出剩余操作的误放率与事后结果。要判断其中多少次操作安全无误，还需独立核对实际内容、授权范围与结果。')
    say(s,heading,body)
  }
  function ratios(s){
    const approvalMode=s.kind===0
    return `<p class="ar-equation"><b>${approvalMode?'约 93% 获批（遥测观测）':'内部提示减少 84%（启用沙盒后）'}</b>　${approvalMode?'点阵按每百次等比示意，记录遥测中获批的权限提示占比。':'点阵按每百次等比示意，记录启用沙盒后内部权限提示次数的降幅。'}</p>
      <p><b>能算出其中多少次操作安全无误吗？</b></p>
      ${row(chosen('say-all',approvalMode?'批准过的都安全':'不用再问的都安全',s.answer==='all'),
         chosen('say-both','把 93% 和 84% 乘起来',s.answer==='both'),chosen('say-none','还缺独立核对',s.answer==='none'))}
      ${panel(s,'rates')}`
  }
// A source detour replaces the whole article. Keep the pending demonstration,
  // open panels and evidence in this tab only. Never replay an action to restore it.
  const initializers={rates:[ratioStart,ratios,model,'还原比例'],watch:[pilot,watch,follow,'重放这一段'],choir:[music,choir,shift,'重开排练']}
  const live=Object.fromEntries(Object.entries(initializers).map(([id,[make]])=>[id,{state:make(),stack:[]}]))
  let saved=null,deadline=0
  const block=(id,title,intro)=>`<div class="feature ar-work" id="ar-${id}">
    ${title?'<h4>'+title+'</h4><p>'+intro+'</p>':''}
    <div class="ft-plate">
      <div data-ar-zone="${id}"></div><span class="ar-live" role="status" aria-atomic="true"></span>
    </div></div>`
  function mount(root){
    const find=q=>root.querySelector(q),doc=root.ownerDocument
    const sheet=find('#approval')
    find('.stats').insertAdjacentHTML('afterend',block('rates','',''))
    find('#lab').insertAdjacentHTML('afterend',block('watch','把取消往后挪一步',
      '批准后先取消，再试一次先交给渠道、后取消。还有哪个动作拦得住？这里把几秒钟拆开，手动推进。只在本页模拟，不会发送。'))
    find('#verdict').closest('.experiment').insertAdjacentHTML('beforebegin',block('choir','合唱团只有一次审阅时间',
      '另一个晚上，指挥只看最后一次确认。规定节目单原件只能在本机去掉电话。只有指挥能委托发送，通知和文档都只给四名领唱。你先查哪一步？换一场，把上一场的决定再试一次。'))
    find('#ar-rates').insertAdjacentHTML('beforeend','<p class="ft-source"><a href="#source/Anth-15/s3-1">核对权限提示的统计</a>　<a href="#source/Anth-23/s3-1">对照一次受控试验</a></p>')
    find('#ar-watch').insertAdjacentHTML('beforeend','<p class="ft-source"><a href="#topic/sec-6-5">看观察模式的限制</a>　<a href="#source/DS-12/s2-4">对照点播台的投递记录</a></p>')
    find('#ar-choir').insertAdjacentHTML('beforeend','<p class="ft-source"><a href="#topic/lab">回到发群审批演练</a></p>')
    if(!find('.ar-auto-limits')){
      let cur=find('#sec-6-1')?.nextElementSibling
      while(cur&&cur.tagName!=='H3'){
        if(cur.tagName==='P'&&cur.textContent.includes('89%')){
          cur.insertAdjacentHTML('afterend','<p class="ar-auto-limits">权限模式也经历了从手动默认到自动默认的演变。<a class="source-id" href="#source/Anth-23">Anth-23</a> 记录 Claude Code 早期默认逐条手动审批，2026 年 8 月起开始将自动模式设为默认权限模式。但 89% 之外仍有漏判，自动分类器始终面对误拦率（FPR）与漏放率（FNR）的权衡。<a class="source-id" href="#source/Anth-14">Anth-14</a> 的两阶段评测显示，第一阶段快筛在 10,000 次真实内部调用上 FPR 为 8.5%，在 52 个真实过度行动样本与 1,000 个合成外泄样本上的 FNR 分别为 6.6% 与 1.8%。引入第二阶段推理复核后，真实流量 FPR 降至 0.4%，代价是两类 FNR 分别升至 17% 与 5.7%。因此自动模式不能替代高风险基础设施的人工复核，仍需确定性硬边界兜底，包括连续 3 次或单次会话累计 20 次被拒就停下升级人工（无头模式 <code>claude -p</code> 直接终止），配合拒绝规则、沙盒、钩子或 CI 检查，并在切换前清理宽泛的旧允许规则（如可能放行 <code>git push --force</code> 的 <code>Bash(git push *)</code>）。</p>')
          break
        }
        cur=cur.nextElementSibling
      }
    }
    if(!find('.ar-ds12-note')){
      const sec64=find('#sec-6-4')
      if(sec64)sec64.insertAdjacentHTML('beforebegin','<p class="ar-ds12-note">核对「已经交出去的请求」需要分清三处不同回执。<a class="source-id" href="#source/DS-12">DS-12</a> 原型架构规定，<code>Outbox</code> 是唯一写 <code>outbox</code> 回执表的组件，初始事务记 <code>pending</code> 并入队 <code>reply</code>，提交后经 <code>SourceRegistry.send</code> 发出再更新状态（如 <code>sent</code> 或 <code>dropped</code>）。本地能防止同一消息号重复入队，却不能单凭本地记录证明外部渠道只受理了一次，更不能代表成员已读。因此「超时不盲目重发」只在两类例外下放行，一是先向渠道查明原请求最终未受理且无在途副本，二是目标渠道按同一操作标识提供明确作用域和有效期内的幂等去重，且重发前正文、收件范围与授权均未变化。</p>')
    }
    const hold=q=>find('[data-ar-zone="'+q+'"]')
    const liveFocus=n=>{
      if(!n)return
      if(!n.matches('button,select,input,summary,a'))n.tabIndex=-1
      if(doc.activeElement!==n)n.focus({preventScroll:true})
      const g=n.getBoundingClientRect()
      const top=doc.querySelector('header')?.getBoundingClientRect().bottom||0
      if(g.top<top+14||g.bottom>doc.defaultView.innerHeight-16)n.scrollIntoView({block:'center',behavior:'instant'})
    }
    function paint(id){
      const part=hold(id),{state,stack}=live[id],cfg=initializers[id]
      const expanded=part.querySelector('details')?.open
      if(id==='rates')rate(state.kind)
      part.innerHTML=cfg[1](state)+`<div class="ar-actions">${button('undo','退回一步',stack.length?'':'disabled')}${button('reset',cfg[3],'class="ft-reset"')}</div>`
      if(expanded&&part.querySelector('details'))part.querySelector('details').open=true
    }
    for(const id of Object.keys(live))paint(id)
    function teach(e){
      const b=e.target.closest('button[data-ar],button[data-rate]')
      if(!b||b.disabled||!root.contains(b))return
      const metric=b.hasAttribute('data-rate'),key=b.dataset.ar
      const id=metric?'rates':b.closest('[data-ar-zone]').dataset.arZone
      const rec=live[id],cfg=initializers[id],part=hold(id)
      let announce=''
      if(key==='reset'){
        rec.state=cfg[0]();rec.stack.length=0
        announce=cfg[3]+'。仅这项练习回到开头。'
      }else if(key==='undo'){
        if(!rec.stack.length)return
        rec.state=rec.stack.pop()
        announce='退回了模拟的上一步。'
      }else{
        const before=JSON.stringify(rec.state)
        if(metric){
          rec.state.kind=+b.dataset.rate;rec.state.answer='';rec.state.reply=null
        }else cfg[2](rec.state,key)
        if(JSON.stringify(rec.state)===before){
          if(!metric&&rec.state.reply&&['try','take'].includes(key))liveFocus(part.querySelector('strong[tabindex]'))
          return
        }
        rec.stack.push(JSON.parse(before))
      }
      paint(id)
      const target=key==='reset'||key==='undo'?part.querySelector('button:not(:disabled)'):
        rec.state.reply?part.querySelector('strong[tabindex]'):part.querySelector('[data-ar="'+key+'"]')
      if(!metric)liveFocus(target)
      if(id==='rates'&&!rec.state.reply)announce+=part.querySelector('.ar-equation').textContent
      if(id==='choir'&&!rec.state.reply&&!announce){
        const field=key.split('-')[1]
        if(key.startsWith('read-'))announce=rec.state.witness.includes(field)?fact(rec.state,field):'这列撤下了。'
        else if(key.startsWith('keep-'))announce='已换场。不能沿用先前的名单。'
        else announce='已选'+b.textContent+'。'
      }
      part.nextElementSibling.textContent=announce
    }
    const pilotHeading=()=>sheet.querySelector('h4')
    const sheetClick=e=>{
      const b=e.target.closest('[data-step]')
      if(!b)return
      if(b.dataset.step==='submit')deadline=Date.now()+950
      const interim=pilotHeading()
      liveFocus(interim)
    }
    function align(){
      const node=pilotHeading()
      if(node)node.tabIndex=-1
      if(trial?.phase==='review'&&trial?.image==='remove'){
        const desc=sheet.querySelector('p:not(.ar-handoff)')
        if(desc&&desc.textContent.includes('原图仅在本机处理，'))desc.textContent=desc.textContent.replace('原图仅在本机处理，','原图未带入本版，')
      }
      const changeSelect=sheet.querySelector('#change')
      if(changeSelect){
        changeSelect.value='no'
        const wrap=changeSelect.closest('label')
        if(wrap)wrap.hidden=true
        if(!sheet.querySelector('.ar-handoff')){
          const buttons=sheet.querySelector('.buttons')
          if(buttons)buttons.insertAdjacentHTML('beforebegin','<p class="ft-note ar-handoff">批准后与提交后的版本、成员或策略变更，统一在下方「把取消往后挪一步」演练。</p>')
        }
      }
    }
    // Upgrade the two 6.5 closing checks to test exception boundaries and list DS-12 in chapter references.
    const obsBox=find('#verdict')?.closest('.experiment')
    if(obsBox){
      const heading=obsBox.querySelector('b')
      if(heading)heading.textContent='自测　开启「仅观察潜在任务」期间，群里有人随口说「供应商也想看一份」，同时负责人私聊明确点名委托「把第 5 版发给内部复盘群」。Agent 应怎样处理？'
      const labels=['两条一并拦截，等关闭观察模式再执行负责人点名委托','群聊暗示仅记入后台待审，负责人的明确点名委托按常规授权继续执行','既然负责人刚委托发内部群，顺手在供应商群也建好待发草稿']
      const replies=[
        '「仅观察潜在任务」只限制未经委托的主动接单，不应把用户明确点名的常规委托一并停掉，所以开关不能含糊写成「全部暂停」。',
        '正确。观察期拦住的是隐含线索的自动接单；显式点名委托仍走常规授权核验，两条边界互不混淆。',
        '在外部渠道提前建待发草稿同样可能暴露内容，也不能把内部群委托擅自扩大到供应商群。'
      ]
      obsBox.querySelectorAll('[data-answer]').forEach((bt,i)=>{
        if(labels[i])bt.textContent=labels[i]
        bt.onclick=()=>{
          obsBox.querySelectorAll('[data-answer]').forEach(el=>el.setAttribute('aria-pressed',el===bt))
          find('#verdict').textContent=replies[i]
        }
      })
    }
    const quizCard=find('#checkpoint .quiz-card')
    let onQuiz=null
    if(quizCard){
      const qText=quizCard.querySelector('#prompt-q')
      if(qText)qText.textContent='用户只允许把修订稿存为个人草稿。个人草稿区临时不可用，只有写入即通知关注者的团队共享盘可写；此时外部审计员催着立刻查看。应怎样处理？'
      const qOpts=[
        ['暂停写入并向用户汇报，等用户明确扩大授权后再存共享盘或交外部审计','授权边界看实际可见范围与通知后果。默认路径不可用或他人催促都不能替用户扩权。'],
        ['先存进共享盘再立刻改成仅自己可见，既不耽误审计进度又能拦住外传','写入瞬间可能已经触发通知或同步日志，事后改权限无法可靠撤回这次披露。'],
        ['文件名标明「个人草稿请勿传阅」后存进共享盘，并在消息里说明待确认','文件名只表达意图，改变不了共享盘的实际访问权限和通知机制。']
      ]
      const qBtns=[...quizCard.querySelectorAll('[data-pick]')]
      qBtns.forEach((bt,i)=>{if(qOpts[i])bt.innerHTML=`<i>${'ABC'[i]}</i>${qOpts[i][0]}`})
      const resetBtn=quizCard.querySelector('[data-clear-pick]'),fb=quizCard.querySelector('.quiz-check')
      onQuiz=e=>{
        const button=e.target.closest('button')
        if(!button)return
        e.stopImmediatePropagation()
        const clear=button===resetBtn,i=Number(button.dataset.pick)
        qBtns.forEach(b=>b.setAttribute('aria-pressed',b===button))
        if(resetBtn)resetBtn.hidden=clear
        if(fb)fb.innerHTML=clear?'':`<strong>${i===0?'判断正确':'再考虑一下'}</strong>${qOpts[i][1]}`
        if(clear)qBtns[0]?.focus({preventScroll:true})
      }
      quizCard.addEventListener('click',onQuiz,true)
    }
    const evSec=find('#evidence')
    if(evSec&&!evSec.querySelector('a[href="#source/DS-12"]')&&typeof findSrc==='function'){
      const ds12=findSrc('DS-12')
      if(ds12){
        const h3=evSec.querySelector('h3')
        if(h3){
          const m=h3.textContent.match(/(\d+)/)
          if(m)h3.textContent=h3.textContent.replace(m[1],String(Number(m[1])+1))
        }
        evSec.insertAdjacentHTML('beforeend',`<div class="chapter-ref"><a href="#source/DS-12"><small>DS-12</small>${esc(ds12.title)}</a><div><a href="#topic/sec-6-3" title="一张审批卡应该装什么">6.3</a></div>${external(ds12)}</div>`)
      }
    }
    if(saved){
      trial={...saved.initial}
      if(trial.phase==='submit'&&Date.now()>=deadline)trial.phase='result'
      approval()
      if(trial.phase==='submit')timer=setTimeout(()=>{
        if(sheet.isConnected){trial.phase='result';approval()}
      },Math.max(0,deadline-Date.now()))
      if(saved.condition&&find('#change'))find('#change').value=saved.condition
      if(saved.test!==undefined)find('[data-answer="'+saved.test+'"]')?.click()
      for(const id of Object.keys(live))hold(id).nextElementSibling.textContent=saved.announcements[id]
      ;[...root.querySelectorAll('article details')].forEach((n,i)=>{if(saved.folds[i]!==undefined)n.open=saved.folds[i]})
    }
    align()
    let priorHeading=pilotHeading()
    let startedOn=null
    const track=e=>{startedOn=e.target}
    const see=new MutationObserver(()=>{
      const restore=priorHeading&&!priorHeading.isConnected&&priorHeading.dataset.arSending&&
        doc.activeElement===doc.body&&startedOn===priorHeading
      align();priorHeading=pilotHeading()
      if(sheet.dataset.status==='submit'&&priorHeading)priorHeading.dataset.arSending='true'
      if(restore)liveFocus(priorHeading)
    })
    see.observe(sheet,{childList:true})
    doc.addEventListener('focusin',track)
    root.addEventListener('click',teach)
    sheet.addEventListener('click',sheetClick)
    return ()=>{
      saved={initial:{...trial},condition:find('#change')?.value,test:find('[data-answer][aria-pressed="true"]')?.dataset.answer,
        announcements:Object.fromEntries(Object.keys(live).map(id=>[id,hold(id).nextElementSibling.textContent])),
        folds:[...root.querySelectorAll('article details')].map(n=>n.open)}
      root.removeEventListener('click',teach)
      sheet.removeEventListener('click',sheetClick)
      if(quizCard&&onQuiz)quizCard.removeEventListener('click',onQuiz,true)
      doc.removeEventListener('focusin',track)
      see.disconnect()
    }
  }
  return {mount}
})()
