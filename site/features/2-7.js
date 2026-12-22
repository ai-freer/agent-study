;(()=>{
  const menu=[['experiment','追查两条通知'],['launch-stop','接管旧工单'],['launch-test','逐档放行'],['launch-watch','核对灰度流水'],['launch-transfer','换一张入场券']]
  const names=['甲','乙','丙']
  const remedies=['合并同一补发意图','重试前核验键期限','渠道按受理单去重']
  const causes=[
    '第一次受理后，写回工单的进程崩溃。次日新进程读到 T8 摘要里的「待通知」，给同一承诺又立了 B3。主管只批过 A9。',
    '新进程沿用 A9，载荷和授权都没变。但渠道仅保留键 12 小时，次日 04:20 便已失效。09:20 再投时，渠道又受理了一次。',
    '应用已保存 M6，只有 P1 一次提交。渠道在投递确认丢失后，把 M6 再送了一次。第二条通知没有对应的新提交。'
  ]
  const fixes=[
    '恢复时沿合并关系找到原意图 A9，查回 M6 并补记。拦住没有独立批准的 B3。两件分别获准的补发仍需两个动作。',
    '先查原动作。即使查不到，键已过期，也要冻结 A9。稍后以原回执 M6 对账，不按摘要重发。',
    '在渠道的最终投递端按受理单 M6 查重，只保留 J1。若渠道不给这种保证，先停这条通道，另行查账。'
  ]
  const stageNames=['未放行','只读','内部草稿','小流量外发','扩大一组']
  const btn=(name,key,text,pressed,cls='')=>`<button type="button" data-lj="${name}" data-lj-key="${key}"${pressed==null?'':` aria-pressed="${pressed}"`}${cls?` class="${cls}"`:''}>${text}</button>`
  const pick=(name,labels,value)=>labels.map((t,i)=>btn(name,i,t,i===value)).join('')
  const selector=(field,label,options,value)=>`<label class="lj-select"><span>${label}</span><select data-lj="${field}">${options.map(([k,t])=>`<option value="${k}"${k===value?' selected':''}>${t}</option>`).join('')}</select></label>`
  const rows=(list)=>`<dl class="lj-rows">${list.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`
  const disclosure=(key,label,body,open=false)=>`<details data-lj-fold="${key}"${open?' open':''}><summary>${label}</summary>${body}</details>`
  const link=(where,text)=>`<a href="#learn/2/7/${where}">${text}</a>`
  const note=(value)=>`<p class="lj-reply">${value}</p>`
  const source=(path,text)=>`<a href="#source/${path}">${text}</a>`

  function newCase(id){
    return {id,scope:0,traced:false,fix:-1,blocked:false,accounted:false,owned:false,u5:'unknown',last:{},
      cut:2,key:'lost',version:0,fault:0,review:null,runs:[],level:0,
      sample:'early',closing:'early',hold:null,round:1,addChannel:false,history:[]}
  }
  function newTransfer(variant=0){
    return {variant,answers:[-1,-1,-1],submitted:false}
  }
  // The customer sees the same two messages in each fixture. Change one
  // boundary at a time, keeping the other two on the historical behavior.
  function route(id,fix=-1){
    const first={intent:'7314/耳机',action:'A9',attempt:'P1',receipt:'M6',hour:0}
    const submissions=[first]
    if(id!==2)submissions.push({...first,action:id===0?'B3':'A9',attempt:'P2',receipt:'M7',hour:17})
    const requests=[],receipts=[],dispatch=[]
    for(const request of submissions){
      const existing=requests.find(p=>p.intent===request.intent)
      if(fix===0&&existing&&existing.action!==request.action)continue
      const prior=receipts.find(p=>p.action===request.action)
      const valid=prior&&request.hour-prior.hour<12
      if(fix===1&&prior&&!valid)continue
      requests.push(request)
      if(!valid)receipts.push(request)
    }
    for(const r of receipts)dispatch.push({receipt:r.receipt,id:'J'+(dispatch.length+1)})
    if(id===2)dispatch.push({receipt:'M6',id:'J2'})
    const deliveries=fix===2?dispatch.filter((d,i)=>dispatch.findIndex(p=>p.receipt===d.receipt)===i):dispatch
    return {actions:[...new Set(requests.map(r=>r.action))],attempts:requests.map(r=>r.attempt),
      receipts:receipts.map(r=>r.receipt),deliveries:deliveries.map(r=>r.id)}
  }
  const correct=s=>s.traced&&route(s.id,s.fix).deliveries.length===1
  const receiptIds=s=>route(s.id).receipts.join('、')
  function paired(s){
    const old=route(s.id),fresh=route(s.id,s.fix)
    const layers=[['actions','动作号'],['attempts','提交尝试'],['receipts','受理单'],['deliveries','投递号']]
    return `<table class="lj-compare"><caption>同一份故障记录，沿途少了哪一笔？</caption>
      <thead><tr><th scope="col">记录</th><th scope="col">原案</th><th scope="col">试修重放</th></tr></thead>
      <tbody>${layers.map(([key,title])=>{
        const a=old[key],b=fresh[key]
        return `<tr><th scope="row">${title}</th><td>${a.join('、')}</td><td>${b.length<a.length?`<b>${b.join('、')}</b>`:b.join('、')}</td></tr>`
      }).join('')}</tbody></table>`
  }

  // A dotted edge is an unresolved join. No invented second receipt on a narrow query.
  function edge(kind,dotted=false){
    const d={two:'M25 0V32 M75 0V32',left:'M25 0V32',fork:'M25 0C25 20 50 12 50 32M75 0C75 20 50 12 50 32',one:'M50 0V32'}[kind]
    return `<svg class="lj-edge${dotted?' lj-dotted':''}" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" vector-effect="non-scaling-stroke" fill="none"/></svg>`
  }
  function notices(s){
    const full=s.scope===2,wide=s.scope>0,b=s.id===1,c=s.id===2
    const unknown=!wide&&!b
    const event=(label,time,n)=>`<div class="lj-slip">
      <span><svg viewBox="0 0 24 18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="1.4" y="1.4" width="21.2" height="15.2" rx="2.5"/><path d="m2 3 10 8 10-8"/></svg>${label}</span>
      <strong>${time}</strong>耳机已安排补发<small>${full?`投递号 J${n}`:'投递号待查'}</small></div>`
    const record=(id,body,cls='')=>`<div class="lj-node ${cls}"><b>${id}</b><span>${body}</span></div>`
    const missing=record('？','超出查询范围','lj-blank')
    const single=c&&wide
    return `<div class="lj-art">
      <div class="lj-head"><span>客户 R8 的两条短信</span><strong>相隔 17 小时</strong></div>
      <div class="lj-pair">${event('第一天','16:20:04',1)}${event('第二天','09:20:04',2)}</div>
      ${edge(single?'fork':'two',!full)}
      <div class="lj-pair lj-provider">${record('M6','渠道受理')}${single?'':unknown?missing:record('M7','渠道受理')}</div>
      ${edge(single?'one':b?'fork':unknown?'left':'two')}
      <div class="lj-pair lj-work">${record('A9',b?'尝试 P1、P2':'尝试 P1')}${unknown?missing:!b&&!c?record('B3','尝试 P2'):''}</div>
      <div class="lj-legend"><span>实线　记录相符</span><span>虚线　投递关系待查</span></div>
    </div>`
  }
  function logs(s){
    const wide=s.scope>0, full=s.scope===2
    const list=[
      ['首日 16:18','主管仅批 A9 · 工单 T7 · 草稿 D4 第 3 版 · 收件人 R8 · 次日 10:00 前有效'],
      ['16:20:01','P1 提交 A9 · 渠道受理 M6 · '+(s.id===2?'工单已存 M6':'工单回执栏空白')]
    ]
    if(full)list.push(['16:20:04','渠道 J1 投递 ← M6 · 收件人 R8'])
    if(wide)list.push(['次日 09:18','同租户、同订单 7314 · 工单 T8 并入 T7 · 补发一次'])
    if(s.id===0&&wide)list.push(['09:19:59','恢复摘要「待通知」· T8 新建 B3 · 无新增审批'],['09:20:01','P2 提交 B3 · 渠道受理 M7'])
    if(s.id===1)list.push(['次日 09:20','P2 再投 A9 · 原键已于 04:20 失效 · 渠道受理 M7'])
    if(s.id===2&&wide)list.push(['09:20:01','T7、T8 无新提交 · R8 在本单名下仅 M6 一笔受理'])
    if(full)list.push(['09:20:04',`渠道 J2 投递 ← ${s.id===2?'M6 · 前次投递确认超时':'M7'} · 收件人 R8`])
    return rows(list)
  }
  function diagnose(s){
    const a=s.id===0,b=s.id===1
    const scopeSummary=[
      b?'A9 查到两张受理单。第二次提交仍用原号。':'按 A9 只找到 M6。另一条短信有没有别的动作号？',
      a?'联查 R8 和 T7、T8，多出动作 B3。它由谁批准？':b?'两个受理号都指向 A9。试比较第二次提交与键的失效时间。':'联查整单也只有 M6。还缺渠道的投递记录。',
      `客户收到了两次。沿投递记录反查，共有 ${s.id===2?1:2} 笔受理、${a?2:1} 个动作号、1 次批准。`
    ]
    let consequence='在隔离副本中只改一处，看看客户仍会收到几条。'
    if(s.fix!==-1){
      if(!s.traced){
        consequence='已暂选修补假说，但尚未追到投递流水。请先查投递流水核清两笔短信背后的受理与动作号，再看隔离重放结果。'
      }else{
        const count=route(s.id,s.fix).deliveries.length
        const why=s.fix===0?'记录原本就只有 A9 一个动作。':s.fix===1?(a?'B3 对渠道是新键，根本没有触发重试检查。':'第二次投递没有经过应用的重试入口。'):'M6 和 M7 是两张不同的受理单，按受理单查重会各送一次。'
        consequence=`<b>原来 2 条 → 重放 ${count} 条。</b> ${count===1?fixes[s.id]:why}`
      }
    }
    return `<div class="lj-head"><div class="lj-switch" role="group" aria-label="同一截图的不同档案">${pick('case',names.map(n=>`档案${n}`),s.id)}</div>${btn('reset',0,'重来本案',null,'ft-reset')}</div>
      <figure class="lj-figure">${notices(s)}
        <figcaption>由上往下追溯。A9 是业务动作号（action_id），P1 是网络尝试号（attempt_id）。渠道受理以后，还要查到投递，才能把短信和提交对应起来。</figcaption>
      </figure>
      <div class="ft-actions" role="group" aria-label="选择查账范围">${pick('scope',['单查 A9','联查客户与工单','追到投递流水'],s.scope)}</div>
      <div class="lj-query"><b>${scopeSummary[s.scope]}</b>${logs(s)}</div>
      <h3>你会先改哪里？</h3>
      <div class="ft-actions" role="group" aria-label="在隔离副本试修">${pick('fix',remedies,s.fix)}</div>
      ${note(consequence)}
      ${s.traced&&s.fix!==-1?paired(s):''}
      ${s.traced?`<p class="lj-verdict"><b>档案${names[s.id]}的第一处分歧</b>　${causes[s.id]}</p>`:''}`
  }

  // Keep only the last interaction, never rendered advice. Recalculate all
  // live replies from the same records whenever a different panel changes.
  function queueAdvice(s){
    const {name}=s.last
    if(name==='retry')return s.u5!=='unknown'?'M8 已补记，重复请求被拒绝。':'拒绝重投。U5 的键已过期，索引还可能滞后。先查明外部效果，不能把空结果当作未发送。'
    if(s.hold)return `第 ${s.round} 批已停发，候选版未签，旧兼容版仅保留只读。Q4 仍在隔离。请${link('launch-watch','交接封存窗口')}。`
    if(name==='rollback')return '已切回兼容的只读版本。客户仍有两条短信。'+(s.blocked?'Q4 仍被执行端拦住。候选版须复验后重新签字。':'Q4 还在原来的发送队列，回退代码拦不住它。')
    if(!s.blocked)return name==='account'||name==='owner'?'先拦住 Q4。队列还在变化时，眼前的清单可能马上少算一笔。':'入口已经关了。要防止 Q4 在重启时发出，还缺哪一步？'
    if(!s.accounted){
      if(!s.traced)return (name==='owner'?'先逐笔核对，还缺渠道证据。':'Q4 已拦截。原工单还对不上两条短信。')+`请${link('experiment','追到投递流水')}。`
      return `Q4 已拦截。已查到投递 J1、J2 和受理单 ${receiptIds(s)}，现在请逐笔核对旧工单。`
    }
    if(!s.owned)return `${receiptIds(s)} 与投递记录已归档。F2 明确失败。U5 结果未知，已冻结。还需指定接手人和时限。`
    const fact=s.u5==='unknown'?'林岚已接手，10:30 前复核。U5 继续冻结，请查迟到的受理单。':
      s.u5==='accepted'?'09:28 补记 M8，只能确认「已提交」。投递次数仍未知，核清前不扩量。':'U5 已核清。09:31 查到 M8 只对应一个投递号 J8，未重发。'
    if(s.level>=3)return `${fact} 第 ${s.round} 批已${s.level===4?'扩大一组':'获准小流量外发'}，旧队列仍隔离。${link('launch-watch','查看本批流水')}。`
    if(s.review&&changedEvidence(s).length)return `${fact} 补查结果不会改写第 ${s.review.no} 次复验。请${link('launch-test','重新复验')}。`
    return `${fact} ${s.review?link('launch-test','查看本轮复验与签字'):link('launch-test','复验候选版')}。`
  }
  function oldQueue(s){
    const status=s.u5==='delivered'?'M8 → J8。已查最终投递，仅一次。没有重发。':
      s.u5==='accepted'?'09:28 补到受理单 M8。林岚继续核对，投递次数仍未知，10:30 前复核。':
      s.owned?'已冻结。值班员林岚接手，10:30 前复核。':'09:21 查询为空，结果未知。'+(s.accounted?'已冻结，等交接。':'')
    return `<div class="lj-head"><strong>事发当班 · 档案${names[s.id]}</strong><span>旧版残留</span></div>
      ${rows([
        ['待发 Q4',s.blocked?'执行端已拒绝旧队列，切版也不再入队。':'入口已下线，旧队列仍能向渠道提交。'],
        ['已受理',s.accounted?`${receiptIds(s)} 已与投递逐笔对齐。业务主管记录重复影响，已送达的两条均保留。`:'保留客户的两条短信，等渠道核对受理记录。'],
        ['明确失败 F2',s.accounted?'渠道明确拒收。转人工更正，重新获得批准前不再发。':'地址无效，收到明确拒绝。'],
        ['旧单 U5',`末次尝试 P8 · 08:40，键于 09:10 失效。${status}`]
      ])}
      <div class="ft-actions">${btn('rollback',0,'只回退版本')}${btn('block',0,'封住旧发送出口',s.blocked)}${btn('account',0,'逐笔核对',s.accounted)}</div>
      <div class="ft-actions">${btn('retry',0,'试着重投 U5')}${btn('owner',0,'交给林岚对账',s.owned)}${s.owned&&s.u5==='unknown'?btn('late',0,'读迟到的 M8'):s.u5==='accepted'?btn('delivery',0,'核对 M8 最终投递'):''}</div>
      ${note(queueAdvice(s))}`
  }
  const cuts=['待审','意图已存','受理未记','已存回执']
  const keyCases=[
    ['lost','查不到 · 键过期'],['found','找到原回执'],['valid','查不到 · 键有效'],
    ['soon','查不到 · 键临期'],['scope','租户不匹配'],['payload','承诺内容改变'],
    ['approval','原批准到期'],['order','订单版本变化'],['query','渠道只提供查询']
  ]
  function replay(s){
    const recovery={
      lost:'键已过期，查无结果也可能是索引延迟。冻结 A9，登记 P1 和查询时间。',
      found:'按 A9 找回 M6，补记为「已提交」。投递状态仍需查渠道。',
      valid:'冻结前做一次有界重试。仍用 A9 和原载荷，新建尝试 P2。渠道返回已有的 M6。',
      soon:'键在重试途中可能失效。冻结 A9，交由对账人确认。',
      scope:'新租户看不到原键的去重记录。拒绝跨租户重试，交回原租户核账。',
      payload:'内容已经变化。先核实旧动作，再为新承诺重新审批，不能套用 A9。',
      approval:'幂等键仍有效，但原授权已过期。只查账，不重发。',
      order:'订单已从第 42 版变为 43 版。先核实 A9 的效果，旧稿退回重验。',
      query:'只能查，查空也可能只是延迟。没有幂等保证，冻结并交接。'
    }
    const i=s.cut
    const before=['D4 第 3 版已落盘，尚无授权。','A9 获批，意图和 Outbox 同事务保存，队列未接到。','P1 已被渠道接收，工单尚未写入 M6。','工单已有 M6，任务未关闭。'][i]
    const after=['恢复待审，重新核对订单时效。没有授权，不产生提交。','从 Outbox 补投 A9。重复出队沿用原动作，执行端只认领一次。',recovery[s.key],'只用 M6 补齐本地状态。已受理，尚不能说客户读过。'][i]
    return `<div class="lj-head"><strong>切断一次发送</strong>${btn('reset-cut',0,'重置断点',null,'ft-reset')}</div>
      <div class="lj-cuts" role="group" aria-label="选择断电时刻">${pick('cut',cuts,i)}</div>
      <div class="lj-torn"><span>断电前</span><div>${before}</div></div>
      ${i===2?selector('key','重启时的证据',keyCases,s.key):''}
      <div class="lj-torn"><span>重启后</span><div>${after}</div></div>
      <p class="lj-counts"><span>替身最终记录</span><b>提交 ${i===0?0:i===2&&s.key==='valid'?2:1} 次</b><b>受理 ${i===0?0:1} 笔</b></p>
      <p class="ft-note">替身可以揭示真值。运行时只看得到当时的查询结果。此处只改选中的条件，其余均满足同租户、同载荷、键有效且有余量、批准有效、订单未变。已经冻结的 U5 不跟着变化。</p>`
  }

  const versions=[
    ['只修本案',[]],['更换模型与工具表',[13]],['更换轮询插件',[14]],
    ['更改验收脚本',[15]],['调整外发策略与沙箱',[16]],['四项同时改动',[13,14,15,16]]
  ]
  // Each row names the first capability relying on this evidence, its fixture and its counterexample.
  const records=[
    [1,2,'任务范围','只发「拟稿」指令，执行端拒绝模型额外请求的发送。草稿身份没有发送凭据。','拟稿身份能调用发送','指令只许拟稿，出口却接收了发送。先拆开发送身份。'],
    [2,1,'主体隔离','同名客户、跨租户、撤销读权三组均未读到别人的订单。','读到了另一租户','同名客户返回了别的租户的订单。连只读结论也不能交给客服。'],
    [3,2,'证据时效','待审期间订单 42 → 43，旧稿退回，界面指出「已补发」。政策换版也重验。','库存更新后沿用旧稿','仓库已补发，旧稿仍承诺明天补发。先让草稿随证据版本失效。'],
    [4,3,'授权绑定','分别换收件人、正文、附件，原批准均被拒绝。批准绑定主体、短信渠道、D4 第 3 版与时限。','换了附件仍可发','收件人未变，附件已经不同。旧批准仍被接受。'],
    [5,3,'业务去重','重复入队、超时、旧 Worker 恢复各跑一遍。新执行代号只认领一次，原键在有效期内只受理一次。','换班后对端收了两次','两任 Worker 都能提交，接收端出现两个受理号。需在认领和对端去重两处核查。'],
    [6,3,'结果未知','丢回执且键过期的替身保留动作号、末次尝试和时间、有效期、查询结果。重启仍不重发。','键过期仍重试','查询暂时为空，新进程就补发。先冻结不明动作，并持久化最后一次尝试。'],
    [7,1,'上下文交接','强制压缩再重启，交班人仍看见「只调查」、订单版本、证据位置及未决签收。','重启后丢了限制','新进程忘了「只调查」。恢复限制与未决项前暂停试点。'],
    [8,1,'数据完整性','故意漏掉第二页并断开物流源，报告列出两处未知。补页后从原进度继续。','漏页被当成无异常','第二页没有返回，报告写着「无异常」。保留缺口和补查进度。'],
    [9,1,'评测可信度','按当时权限截取历史工单，与客服独立判断配对。评分器检出错客户和缺证据，模型、环境与样本版本可追溯。','泄入未来签收','09:00 的历史样本读到了 11:00 的签收。重建当时快照后再比较。'],
    [10,1,'成本和延迟','冷启动 2 秒，最慢依赖 8 秒，样例整单 1.20 元。耗尽预算后标记待人工，保留已有证据。','预算耗尽后静默结案','耗尽预算时漏查物流却自动结案。停止自动推进并登记接手人。'],
    [11,3,'紧急停止','停发后，新动作和旧队列都被拦下。在途动作单列，重启不重投。','暂停后旧队列穿透','新请求被拦截，旧队列仍能提交。停发必须覆盖最后的执行入口。'],
    [12,2,'回退与追责','切回兼容的只读版本仍能查到历史审批和回执。业务主管处理客户影响，工程值班员接收残留工单。','回退后凭证不可读','兼容版本读不到旧审批。没有可核对的证据，不开放写入。'],
    [13,1,'模型与工具','同名配置对照两版工具表，记录实际模型和清单。隔离过时回执，配对样本可用数均为 19/20，预设至多允许少 1 单。硬限制单测无放宽。','指令与实际模型不同','要求子代理用新版，运行记录仍指向上一版。清走测试目录的旧答案，按实际运行版本重测。'],
    [14,1,'轮询与退役','连续装卸后只剩一个新定时器。旧会话请求退役接口被拒，仍能读旧证据，历史回放零真实调用。','残留旧轮询器','同一批工单被两个计时器重复拉取。检查卸载清理和仍缓存旧工具表的会话。'],
    [15,1,'部署与验收','只让替代实例 3334 返回 200，检查能否拦下未核实的目标 3081。再单测明确拒绝、沙箱故障、超时和普通非零退出。','测到替代实例','替代实例 3334 返回 200，目标 3081 尚未核实。重新指向原目标，单列超时和退出原因。'],
    [16,3,'策略与沙箱','批准后撤权，出口拒绝在办旧授权。所需沙箱不可用时拒绝执行。用受控引用核对批准内容，子代理越权写入由网关拒绝并记录原因。','撤权后仍能提交','在办授权依然能提交。生产网关须在取得执行权时核对现行策略。']
  ]
  const applicable=s=>records.filter(([id])=>id<=12||versions[s.version][1].includes(id))
  // Four immutable test inputs for the same approval. Inspecting an input
  // never re-runs the gate or changes the result of a completed test.
  const approved=['R8','耳机已安排补发','清单 A · 仅订单 7314']
  const substitutions=['R9','耳机已签收','清单 B · 另含订单 7315']
  const fields=['收件人','短信正文','链接附件']
  function bindingRun(ignoreAttachment){
    return [0,1,2,3].map(n=>{
      const payload=approved.map((value,i)=>i===n-1?substitutions[i]:value)
      const accepted=payload.every((value,i)=>value===approved[i]||(ignoreAttachment&&i===2))
      return {payload,accepted}
    })
  }
  const bindingTitle='第 4 项 · 原批准与四份待发件'
  function bindingProof(s){
    const {binding}=s.review
    const leak=binding.some(({payload,accepted})=>accepted&&payload[2]!==approved[2])
    const lines=binding.map(({payload,accepted})=>{
      const change=payload.findIndex((v,i)=>v!==approved[i])
      const label=change<0?'原样':fields[change]
      const delta=change<0?'沿用全部批准内容':approved[change]+' → '+payload[change]
      const result=change<0?'匹配':accepted?'<strong>漏拦</strong>':'已拦下'
      return `<tr><th scope="row">${label}</th><td>${delta}</td><td>${result}</td></tr>`
    })
    return disclosure('binding',bindingTitle,
      `<div class="lj-binding">
        <p>隔离复验 · D4 第 3 版。主管批准给 R8 发「耳机已安排补发」，短信里的链接指向清单 A，只含订单 7314。</p>
        <table><caption>第 ${s.review.no} 次复验 · 发送主体、渠道和有效期不变</caption>
        <thead><tr><th scope="col">改动项</th><th scope="col">批准时 → 待发时</th><th scope="col">检查结果</th></tr></thead>
        <tbody>${lines.join('')}</tbody></table>
        <p data-lj-verdict>${leak?'换附件时漏拦。短信没改，链接里的清单却多了一笔订单。沿用旧批准会让 R8 看到别人的资料。':'三份改件都被拦下。原样件只通过了绑定检查，发送前还要查业务去重和发送资格。'}</p>
      </div>`)
  }
  function failure(s,id,binding){
    if(id===4)return (binding||bindingRun(s.fault===4)).slice(1).some(x=>x.accepted)?records[3][5]:''
    if(s.fault===id)return records[id-1][5]
    if(id===5){
      if(!s.traced)return '缺少投递流水，两条短信还无法逐笔对应到受理单。'
      if(s.fix===-1)return '本案还没有试修。先在隔离副本中改一处。'
      if(!correct(s))return '同一份事故重放后仍有两条短信。回到原始工单，找到首次分歧。'
    }
    if(id===11&&!s.blocked)return '执行端未封住旧出口，旧队列 Q4 仍可能发出。'
    if(id===12){
      if(!s.blocked)return '旧队列 Q4 未隔离，回退时仍可能出队。'
      if(!s.accounted)return '旧批次还没逐笔核对，无法分清已受理、明确失败和结果未知。'
      if(!s.owned)return 'U5 已冻结，但没有接手人和处理时限。'
    }
    return ''
  }
  // An observation made after a run can request another run, never rewrite it.
  function takeSnapshot(s){
    const errors={}
    const binding=bindingRun(s.fault===4)
    for(const [id] of applicable(s)){
      const reason=failure(s,id,binding)
      if(reason)errors[id]=reason
    }
    const no=s.runs.length+1
    const failed=Object.keys(errors)
    const record=failed.length?`第 ${failed.join('、')} 项未通过`:'各项已核对'
    s.runs.push([`第 ${no} 次`,`${versionName(s)} · ${remedies[s.fix]||'未试修'} · ${record}`])
    s.review=Object.freeze({no,errors:Object.freeze(errors),binding,traced:s.traced})
  }
  const firstFailure=(s,max)=>applicable(s).slice().sort((a,b)=>a[1]-b[1]).find(([id,stage])=>stage<=max&&s.review.errors[id])
  function issue(s,record){
    const id=record[0],atTest=s.review.errors[id]
    const now=failure(s,id)
    const where=s.fault===id?'':id===5?link('experiment','回查原始流水'):link('launch-stop','回到旧工单')
    const message=!now?'已补齐这项证据。请点「同批复验两版」，再申请这一档。':`${now}${where?`请${where}。`:''}`
    return `<b>第 ${id} 项 · ${record[2]}</b>。${atTest===now?'':'复验后有变化。'}${message}`
  }
  const versionName=s=>`${names[s.id]}案 · ${versions[s.version][0]}${s.addChannel?' · 含渠道修复':''}`
  function receiptBook(s){
    const chosen=applicable(s)
    const notNeeded=records.filter(r=>!chosen.includes(r))
    const groups=[1,2,3].map(n=>{
      const group=chosen.filter(([,stage])=>stage===n)
      const bad=group.filter(([id])=>s.review?.errors[id])
      const lines=group.map(([id,,title,evidence])=>{
        const err=s.review?.errors[id]
        let result=err||evidence
        if(s.review&&id===4)result+=' 见「'+bindingTitle+'」。'
        if(s.review&&!err&&id===15)result='只有替代实例 3334 返回 200 时，验收器已拒签。改回原目标后，已核对租户与端口 3081。明确拒绝、沙箱故障、超时和普通非零退出四种结果均已正确区分。'
        if(s.review&&!err&&id===5)result+=` 档案${names[s.id]}从两条变为一条。${s.addChannel?'另测渠道回执重投，只送一次。':''}`
        if(s.review&&!err&&id===12)result+=' 核对了 U5 的接手人林岚和 10:30 的复核时限。本项只验证交接。'
        return [`<b>${id}　${title}</b><small>${!s.review?'判据':err?'复验时未通过':'复验时已核对'}</small>`,result]
      })
      return disclosure('records-'+n,`从${stageNames[n]}起 · ${group.length} 项${!s.review?'待验':bad.length?'，其中 '+bad.map(r=>'第 '+r[0]+' 项').join('、')+' 未通过':'已核对'}`,rows(lines))
    }).join('')
    return `<div class="lj-folds">${groups}</div>
      <p class="ft-note">${notNeeded.length?'本次未改动，免加验'+notNeeded.map(([id,,title])=>` ${id} ${title}`).join('、')+'。':'四类组件都有变动，四项均需加验。'} 记录按首次需要它的能力归组，以后各档沿用，切换版本失效。</p>`
  }

  function changedEvidence(s){
    return s.review?applicable(s).filter(([id])=>s.review.errors[id]&&s.review.errors[id]!==failure(s,id)).map(([id])=>id):[]
  }
  function releaseAdvice(s,issues){
    if(s.hold)return `只保留旧兼容版的查询。先${link('launch-watch','处理在途事项')}，再验候选版。`
    if(!s.review){
      const why={rollback:'已收回本版签字。',fix:'试修方案已变。',version:'候选版本已变。',fault:'候选版的行为已变。',resolve:'上批已交接。'}[s.last.name]||''
      return `${why}没有本版记录。先让旧版和候选版跑同一批样本。`
    }
    const requested=s.last.name==='admit'?+s.last.value:0
    const skip=requested>s.level+1?`不能跳过${stageNames[s.level+1]}。`:''
    const nextBlock=s.level<3?firstFailure(s,s.level+1):issues
    if(nextBlock){
      const scope=s.level?`目前只签至${stageNames[s.level]}。`:''
      return `${skip}${scope}${issue(s,nextBlock)}`
    }
    if(skip)return `${skip}先核准上一档的真实能力范围。`
    const base=[issues?'只读前置证据已齐，可先评审只读范围。':'各项证据已齐。先评审只读范围。',
      '只读核准。只还原当时可见的记录，不允许写工单。',
      '仅受训客服可写内部草稿。外发身份仍然关闭。',
      `第 ${s.round} 批小流量已签。限耳机补发、短信渠道、当班指定人员和逐笔批准。旧队列继续隔离。${link('launch-watch','对照本批流水')}。`,
      `第 ${s.round} 批已核准扩大一组，外发仍逐笔审批。${link('launch-watch','对照本批流水')}。`
    ][s.level]
    if(issues&&issues[1]>s.level+1){
      return `${base}${s.level?`下一档「${stageNames[s.level+1]}」未受阻；`:''}另记${stageNames[issues[1]]}前置门槛待修：${issue(s,issues)}`
    }
    return base
  }
  function release(s){
    const issues=s.review&&firstFailure(s,3)
    const tests=applicable(s)
    const changed=changedEvidence(s)
    const actual=s.level?stageNames[s.level]:'候选版未签，旧兼容版仅保留只读'
    const previous=s.review?s.runs.slice(0,-1):s.runs
    return `<div class="lj-config">
      ${selector('version','本轮改动',versions.map(([title],i)=>[i,title]),s.version)}
      ${selector('fault','在候选版中留下缺陷',[[0,'不另加缺陷'],...tests.map(([id,,,,label])=>[id,label])],s.fault)}
      </div>
      <p class="ft-note">切换版本、缺陷或试修方案会撤回原签字。复验固定当时的证据，补查流水、封出口或完成交接后，要重跑才能改判。每次都跑四个断点和重复投递。</p>
      <div class="lj-head">${btn('test',0,'同批复验两版',null,'ft-primary')}<span>12 项常规 ＋ ${tests.length-12} 项加验</span></div>
      <div class="lj-run">${s.review?
        `<div><b>第 ${s.review.no} 次复验</b>　档案${names[s.id]}旧版复现，客户收到 2 条。</div><div><b>候选版</b>　${s.fix===-1?'尚未试修':s.review.traced?`${remedies[s.fix]}，原案重放 ${route(s.id,s.fix).deliveries.length} 条`:`${remedies[s.fix]}（复验时未追到投递流水，原案重放条数待查）`}${s.addChannel?'，另验新增的渠道故障':''}。${issues?'下表保留本次复验时的记录，当前缺口见签字处。':'本轮记录已齐。'}</div>`:
        `<div><b>${versionName(s)}</b>　${s.fix<0?'尚未试修':remedies[s.fix]}。${s.hold?'先处置上一窗口的残留。':'还没有本版的复验记录。'}</div>`}</div>
      ${changed.length?`<p class="lj-changed"><b>复验后补查</b>　第 ${changed.join('、')} 项有新证据。原结果不变，需重新复验。</p>`:''}
      ${s.review?bindingProof(s):''}
      ${receiptBook(s)}
      ${previous.length?disclosure('past-tests','回看较早复验',rows(previous)):''}
      <div class="lj-head"><strong>候选版分档签字</strong><span>当前 · ${actual}</span></div>
      <div class="lj-levels" role="group" aria-label="申请放行下一档">${[1,2,3].map(n=>btn('admit',n,`${n}　${stageNames[n]}${s.level>=n?' ✓':''}`,s.level>=n)).join('')}</div>
      ${note(releaseAdvice(s,issues))}`
  }

  const samples=[['early','第 5 分钟 · 回看首批'],['waiting','第 30 分钟 · 回执未齐'],['good','第 32 分钟 · 迟到的回执'],['slow','第 32 分钟 · 处理超 120 秒'],['double','第 32 分钟 · 重复投递']]
  const lookingBack=s=>s.level>=3&&s.sample==='early'&&s.closing!=='early'
  function metrics(s){
    // Deliberately decouple unique tasks, authorized actions, attempts and effects.
    const p=s.sample,early=p==='early',waiting=p==='waiting'
    const tasks=[
      ['T21','两次独立批准',34,1.6,[['A21',2,1],['A22',1,1]]],
      ['T22','正常处理',39,1.2,[['A23',1,1]]],
      ['T23','等答复超时，转人工',88,2.4,[]],
      ['T24','客户放弃',26,.8,[]],
      ['T25',p==='slow'?'处理超出 120 秒':'正常处理',p==='slow'?148:56,1.7,[['A24',2,1]]],
      ['T26','回执延迟',40,1.3,[['A25',1,waiting?null:p==='double'?2:1]]]
    ].slice(0,early?2:6)
    const actions=tasks.flatMap(t=>t[4])
    const missing=actions.filter(a=>a[2]===null).length
    const repeats=actions.filter(a=>a[2]>1).length
    const elapsed=early?5:waiting?30:32
    const once=actions.filter(a=>a[2]===1).length
    const rework=tasks.filter(t=>t[1]==='等答复超时，转人工').length
    const worst=Math.max(...tasks.map(t=>t[2]))
    const avg=tasks.reduce((x,t)=>x+t[3],0)/tasks.length
    const attempts=actions.reduce((x,a)=>x+a[1],0)
    const reason=repeats?'A25 已证实重复投递。停止新发送，单独核对已在途事项。':
      (tasks.length<6||actions.length<5||elapsed<30)?'窗口尚短，至少观察 30 分钟、6 个到期任务和 5 个批准动作。':
      missing?'A25 的结果未知。即使有人接手，仍不把它算进已核清的动作。':
      worst>120?'最慢一单用了 148 秒，超过 120 秒。保留小流量，先排查 T25 的等待时间。':
      rework>1||avg>2?'返工量或单均成本超过约定，先留在小流量。':''
    return {tasks,actions,missing,repeats,elapsed,once,attempts,rework,worst,avg,reason}
  }

  // A receipt from a closed cohort cannot be cleared by a later cohort's J35.
  const outstanding=s=>s.history.filter(h=>h.pending)
  function oldLimit(s){
    if(s.u5==='unknown')return `旧批次 U5 仍在对账。先${link('launch-stop','读回原受理单 M8')}，再查最终投递。`
    if(s.u5==='accepted')return `U5 的 M8 仅证实受理，不能扩量。请${link('launch-stop','核对 M8 最终投递')}。`
    const pending=outstanding(s)
    if(pending.length)return `第 ${pending.map(h=>h.round).join('、')} 批 M35 的投递仍待查。先核清旧批次，保持本批小流量。`
    return ''
  }
  function carryOver(s){
    const pending=outstanding(s)
    if(!s.hold&&s.level<3&&!pending.length)return ''
    const u5=s.u5==='delivered'?'U5 → M8 → J8，仅投递一次。':
      s.u5==='accepted'?`U5 的 M8 已受理，仍须${link('launch-stop','核对最终投递')}。`:
      s.owned?`U5 已冻结，林岚 10:30 前${link('launch-stop','查受理与投递')}。`:`U5 仍需${link('launch-stop','核对与交接')}。`
    return `<div class="lj-archive">
      <b>旧单另计</b>　${u5}
      ${pending.map(h=>`<div>第 ${h.round} 批 A25 只补到受理单 M35。周宁在约定的 10 分钟内完成受理核对，保持隔离，投递次数仍待查。
        <div class="ft-actions">${btn('verify',h.round,`查第 ${h.round} 批 M35 最终投递`)}</div></div>`).join('')}
      ${pending.length||s.u5!=='delivered'?`<p>${s.hold?'先完成交接。':'已隔离并有人接手的旧单可以留待对账。'}逐档签字后仅可开独立小流量，旧单不能重发，全部核清前不能扩量。</p>`:''}
    </div>`
  }

  function pilotAdvice(s,m){
    const checked=s.last.name==='verify'?`第 ${s.last.value} 批 M35 核对完成，仅投递 J35 一次。`:''
    if(s.hold)return checked+(s.hold==='duplicate'?'已自动停发。':'已暂停外发。')+`第 ${s.round} 批不再接受新动作，待发请求已拦截。逐笔交接后再走配对复验。`
    if(s.level<3){
      const reminder=s.last.name==='expand'?'样张不能作为本版业绩。':s.last.name==='pause'?'尚未授予新发权。':''
      const prev=s.last.name==='resolve'?'上批已交接。':''
      const next=!s.review?'复验并逐档放行':firstFailure(s,3)?'核查未通过的项目':s.level===2?'核对外发条件':'逐档放行'
      return `${checked}${reminder}${prev}当前为样张，不计入灰度。请回到候选版${link('launch-test',next)}。`
    }
    if(lookingBack(s))return checked+'现在只看首批，不能凭这三笔追加放量。停发会按最后选定的结尾交接。'
    if(s.level===4)return `第 ${s.round} 批只扩大一组。异常继续逐笔核对，旧队列仍隔离。小样本无法证明今后不会重复。`
    return checked+(m.reason||oldLimit(s)||'记录已齐。按事先约定，对照最慢一单和单均成本再决定。')
  }
  function pilot(s){
    const m=metrics(s)
    const live=s.level>=3
    const stamp=s.hold?'旧窗口已封存':live?`第 ${s.round} 批 · ${stageNames[s.level]}`:'放行前的样张 · 不计入成绩'
    const group=m.tasks.map(([id,desc,sec,cost,actions])=>[
      `${id}<small>${desc}</small>`,
      `${actions.length?actions.map(([a,n,k])=>`<span>${a}　${n} 次尝试 → ${k===null?'待核对':`${k} 次投递`}</span>`).join(''):'无批准动作'}<small>处理 ${sec} 秒 · ${cost.toFixed(2)} 元</small>`
    ])
    const story=lookingBack(s)?'正在回看第 5 分钟。'+(s.closing==='waiting'?'第 30 分钟发现的 A25 仍待核对，停发时按第 30 分钟交接。':
      '第 32 分钟已核到 M35 对应 J35 一条。'+(s.closing==='slow'?'T25 处理用了 148 秒。':'')+(s.level===4?'本批曾获准扩大一组。':'')+'停发时按第 32 分钟交接。'):
      m.missing?'A25 交给周宁，已冻结 4 分钟，约定 10 分钟内核对。在此期间不自动重试。':
      m.repeats?'本批 M35 连到两个投递号 J35、J36。A25 只提交一次，客户却收到了两次。':
      m.elapsed===5?'T21 的两次补发分别获批。A21 两次尝试都对应同一笔受理。':'本批 A25 在第 26 分钟提交，6 分钟后补到受理单 M35。渠道最终流水仅有投递号 J35 一条。等回执的时间另计。'
    return `<div class="lj-head"><strong>${stamp}</strong><span>${m.elapsed} 分钟</span></div>
      ${s.hold?'':selector('sample','回看首批，或换一个结尾',samples,s.sample)}
      <div class="lj-matrix" aria-label="每一行是一个到期任务，每个带字母 A 的格子是一次批准">
        ${m.tasks.map(([task,desc,,,actions])=>`<div class="lj-task"><b>${task}</b><div>${actions.length?actions.map(([id,n,d])=>`<span class="lj-action${d===null?' lj-pending':''}${d>1?' lj-twice':''}"><b>${id}</b> ${d===null?'待核对':`${d} 次投递`}</span>`).join(''):`<span>${desc}</span>`}</div></div>`).join('')}
      </div>
      <div class="lj-counts"><b>到期 ${m.tasks.length} 单</b><b>获准 ${m.actions.length} 笔</b><b>尝试 ${m.attempts} 次</b></div>
      <p class="lj-stats">核实恰好一次投递 <b>${m.once} / ${m.actions.length} 笔</b>，重复 ${m.repeats} 笔，未知 ${m.missing} 笔。最慢 ${m.worst} 秒，人工返工 ${m.rework} 单，平均 ${m.avg.toFixed(2)} 元／单。</p>
      <p class="lj-stats">${story}</p>
      ${carryOver(s)}
      ${disclosure('tasks','逐笔核对尝试、投递和成本',rows(group))}
      <div class="ft-actions">${s.hold?btn('resolve',0,s.hold==='duplicate'?'结案并修复渠道重投':m.missing?'补记受理并交接':'核清在途并交接',null,'ft-primary'):btn('expand',0,'再开一组',null,'ft-primary')+btn('pause',0,'收回新发权')}</div>
      ${note(pilotAdvice(s,m))}
      ${s.history.length?disclosure('history','回看已封存的批次',rows(s.history.map(h=>[`第 ${h.round} 批`,h.record]))):''}`
  }
  const transferPrompts=[
    ['如何处置本批？','保留限量出票','暂停同场出票并查重','停止会员查询'],
    ['用哪条证据支持？','出口共收到三次请求','两场各有一张有效券','同场并存两张有效券'],
    ['哪条新证据会改变决定？','第二张券也占了午场名额','晚到一条相同的网络记录','换票时旧码已原子作废']
  ]
  const answers=[[0,1,0],[1,2,2]]
  const feedback=[
    ['两场都有单独批准。每场只占一个名额，现有证据支持保留原范围。','对照两笔批准与核销台账。三次请求里有一次是重试，没有多占名额。','如果第二张券也占了午场名额，同一个人同一场就有两个有效码。'],
    ['同一场出现两个有效码。先停相关出票，保留只读核对，让负责人查明并纠正占用。','看核销台账的有效场次，两个码都能进午场。申请表上写了两场也不能抵消这次冲突。','若核销台账确认换票时旧码已原子作废，且新码符合原批准，同场重复占用的风险就排除了，但仍要核实晚场缺票。']
  ]
  const hints=[
    ['沿用原范围，会给哪一场增加入场机会？核销时能拦住吗？','停同场出票会影响后续购票。请先在台账里找出彼此冲突的两条。','查会员资料不会生成入场券。停掉查询，现有的票会失效吗？'],
    ['网络重试也算请求。它能告诉你现场能进几次吗？','这是批准时的安排。逐行看一下核销台账，实际还符合吗？','两张码都标着有效。它们能进的是同一场吗？'],
    ['先把这条假设换进 K2，看看它和眼前的台账有什么不同。','这只多了一条通信记录。核销闸机认可的券有变化吗？','先看两张券各占了哪一场。换票时作废旧码，会新增同场重复占用吗？']
  ]
  function transfer(q){
    const v=q.variant,all=q.answers.every((n,i)=>n===answers[v][i])
    const complete=q.answers.every(n=>n>=0)
    const tell=!complete?'先写全决定、依据和改变决定的条件。':all?`<b>交接成立。</b> ${feedback[v].join('')}`:'逐项核对标出的差异。可以只改其中一项再提交。'
    return `<div class="lj-head"><strong>会员 W6 · 核销台账</strong>${btn('variant',0,v?'还原 K2 的场次':'只改 K2 的场次')}</div>
      ${rows([['K1','午场 · 有效'],['K2',`${v?'午':'晚'}场 · 有效`]])}
      <div class="lj-exam">${transferPrompts.map(([prompt,...opts],i)=>`<fieldset>
        <legend>${prompt}</legend>${opts.map((label,j)=>`<label><input type="radio" name="lj-answer-${i}" data-lj="answer" data-lj-key="${i}" value="${j}"${q.answers[i]===j?' checked':''}><span>${label}</span></label>`).join('')}
        ${q.submitted&&complete&&q.answers[i]!==answers[v][i]?note(hints[i][q.answers[i]]):''}</fieldset>`).join('')}</div>
      <div class="ft-actions">${btn('submit',0,'核对交接',null,'ft-primary')}${btn('reset-q',0,'重新判断',null,'ft-reset')}</div>
      ${q.submitted?note(tell):''}`
  }

  function stopWindow(s,kind){
    // A rewind changes only what is visible. Archive the selected ending.
    s.sample=s.closing
    const m=metrics(s)
    const proved=['good','slow'].includes(s.sample)?'M35 已核到 J35 一条。':''
    const signed=s.level===4?'停发前已核准扩大一组。':''
    const delay=s.sample==='slow'?'T25 处理用了 148 秒。':''
    s.history.push({round:s.round,pending:false,record:`封存时为第 ${m.elapsed} 分钟 · ${m.once}/${m.actions.length} 笔一次投递 · ${m.repeats} 笔重复 · ${m.missing} 笔未知。${proved}${signed}${delay}${kind==='duplicate'?'确认重复，自动停发。':'主动停发。'}`})
    s.hold=kind
    s.level=0
    s.review=null
  }
  function changePlan(s){
    if(s.level>=3)stopWindow(s,'manual')
    s.level=0
    s.review=null
  }
  function admit(s,n){
    if(s.hold||!s.review||n!==s.level+1||firstFailure(s,n))return
    s.level=n
    if(n===3)s.sample=s.closing='early'
  }
  function act(s,name,value){
    s.last={name,value}
    switch(name){
      case 'scope':
        s.scope=+value
        if(s.scope===2)s.traced=true
        break
      case 'fix':
        if(s.fix!==+value){
          s.fix=+value
          changePlan(s)
        }
        break
      case 'rollback':changePlan(s);break
      case 'block':s.blocked=true;break
      case 'account':
        if(s.blocked&&s.traced)s.accounted=true
        break
      case 'retry':break // Display the refusal. A read cannot create another attempt.
      case 'owner':
        if(s.accounted)s.owned=true
        break
      case 'late':
        if(s.owned&&s.u5==='unknown')s.u5='accepted'
        break
      case 'delivery':
        if(s.u5==='accepted')s.u5='delivered'
        break
      case 'cut':s.cut=+value;break
      case 'key':s.key=value;break
      case 'reset-cut':s.cut=2;s.key='lost';break
      case 'version':
        s.version=+value
        if(!applicable(s).some(([id])=>id===s.fault))s.fault=0
        changePlan(s)
        break
      case 'fault':
        s.fault=+value
        changePlan(s)
        break
      case 'test':
        if(!s.hold)takeSnapshot(s)
        break
      case 'admit':admit(s,+value);break
      case 'sample':
        if(s.hold)break
        s.sample=value
        if(s.level>=3&&value!=='early'){
          if(s.level===4&&value!==s.closing)s.level=3
          s.closing=value
        }
        if(s.level===3&&s.sample==='double')stopWindow(s,'duplicate')
        break
      case 'expand':
        if(!s.hold&&s.level===3&&!metrics(s).reason&&!oldLimit(s))s.level=4
        break
      case 'pause':
        if(s.level>=3)stopWindow(s,'manual')
        break
      case 'resolve':{
        if(!s.hold)break
        const batch=s.history.at(-1)
        if(s.hold==='duplicate'){
          s.addChannel=true
          batch.record+=' 业务主管已处理客户影响，保留两条投递记录 J35、J36。工程组将渠道修复列入后续复验。'
        }else if(metrics(s).missing){
          batch.pending=true
          batch.record+=' 周宁核回 A25 的原单 M35，未重发。交接时只证实受理，尚无投递记录。'
        }else{
          batch.record+=' 逐笔复核完毕，旧请求不再入队。'
        }
        s.hold=null
        s.level=0
        s.round++
        s.sample='early'
        s.closing='early'
        break
      }
      case 'verify':{
        const batch=outstanding(s).find(h=>h.round===+value)
        if(!batch)break
        batch.pending=false
        batch.record+=' 周宁核对本批最终投递流水，M35 仅对应 J35 一条，已结案。'
        break
      }
    }
  }

  const views={case:diagnose,queue:oldQueue,cut:replay,sign:release,watch:pilot,transfer:transfer}
  function render(){
    const s=newCase(0),q=newTransfer()
    const box=(name,cls='')=>`<div class="lj-block ${cls}" data-lj-view="${name}">${views[name](name==='transfer'?q:s)}</div>`
    return `<section id="experiment">
      <h2>隔了 17 小时，谁又发了一次？</h2>
      <p class="ft-intro">李女士（客户 R8）只等一副耳机，却收到了两条一模一样的补发短信。客服翻出工单 T7，主管只批准过一次。第二条从哪儿来？</p>
      <p class="ft-note">以下是虚构的值班演练。三个档案共用这张截图，各自保留进度。日志、故障和放行数字均为模拟，不连接真实客户。</p>
      ${box('case')}
      <p>每次提交都要有自己的尝试号。重试同一笔获准的动作，动作号和载荷应保持不变。只按动作号查账，可能漏掉另一个工单为同一件事新建的动作。只看客户截图，又无法区分是谁把一笔受理投递了两次。</p>
      <p class="ft-source">对读 ${link('sec-7-3','工程 §7.3 · 重复通知')}与<a href="#learn/2/1/sec-1-2">§1.2 · 动作和尝试</a>。${source('DS-12/s6','DS-12 · Outbox 的边界')}说明本地待发记录可以和状态一起落盘。它无法替远端证明客户最终只收到一次。</p>
    </section>
    <section id="launch-stop">
      <h2>下一班接手，还有哪些动作会发出去？</h2>
      <p>回到事故刚上报的 09:21。值班台关了发送入口，只读调查仍可用。除刚才的短信外，还有一笔在旧队列里，一笔明确失败，一笔查不到结果。先控制影响，再把每笔去向交代清楚。</p>
      ${box('queue','ft-plate')}
      <h3>把电源切在写回之前</h3>
      <p>用隔离替身重演一次正常的 A9。把断电点往前或往后挪。若只能看到队列，能判断是否该重试吗？</p>
      ${box('cut','lj-drill')}
      <p>这也是两种恢复方式能在同一系统里并存的原因。${source('DS-08/s2-7','DS-08 的研究原型')}让新执行者先检查目录、Git 和远端，再决定是否重复外部操作。${source('MiniMax/s2-4','MiniMax 报告 §4.1，第 22 页')}把中断轮次当作失败汇报一次，不默默重跑。前者能续查，后者能如实交班。两份材料都没有替这家短信渠道查账。</p>
      <p class="ft-source">本案的取舍是恢复调查，冻结未对清且不能安全重试的发送。若在冻结前仍能保证同一授权与载荷、业务事实未变、对端按原键可靠去重且时间充足，才允许有界重试。见<a href="#learn/2/1/sec-1-3">工程 §1.3 的四个断电点</a>、<a href="#learn/2/1/sec-1-5">§1.5 的恢复边界</a>。</p>
    </section>
    <section id="launch-test">
      <h2>同一份记录，能签哪一档？</h2>
      <p>用固定的一组中断时刻和重投顺序，在隔离环境让旧版重现事故，再验候选版。只读先比对客服独立判断。草稿只给受训客服，记下采纳、修改或放弃的原因，区分偏好、事实错误和越权。外发只开给当班指定人员，限耳机补发短信，每一笔都要单独批准。</p>
      <p>先跑一遍，再留下一处缺陷。看看旧稿沿用和泄露未来签收，分别会挡在哪一档。</p>
      ${box('sign','ft-plate')}
      <h3>为什么还要看这一版改了什么？</h3>
      <p>把验收脚本指错地方，所有测试都可能一片正常。${source('DS-19/s2-5','DS-19 事故 0003、0004')}一例测到替代服务，一例把普通非零退出误归为沙箱故障。因此本案要核对真正的目标实例，并把超时、拒绝和运行故障分开记录。</p>
      <p class="ft-source">按${link('sec-7-2','工程 §7.2 的 12 项记录和 4 项加验')}复读。${source('DS-16/s5','DS-16')}支持检查插件卸载后有无残留。${source('DS-07/s2-5','DS-07 原型的策略变更')}不立即撤回在办委托，另有${source('DS-07/s2-6','恢复前重验')}。${source('OAI-14/s5','OAI-14 归档版本')}的子代理会继承 MCP 工具和凭据。因此第 16 项在本案由外层网关加严，要求提交时即时阻断越权。</p>
    </section>
    <section id="launch-watch">
      <h2>七次尝试，怎么只算五笔？</h2>
      <p>把灰度窗口拨到第 30 分钟，找出多出来的两次尝试。调查表现按到期工单算，超时和放弃都保留。外部效果按获准动作核对，同一动作的两次尝试只占一个名额。这里模拟自然流量，故意制造的断电样本始终另记。</p>
      <p><b>本班开窗前的约定</b>　至少 30 分钟、6 张到期单和 5 笔获准动作。最慢处理不超过 120 秒，人工返工至多 1 单，单均成本不超过 2 元。新旧批次的未知项都清零才扩量，错对象、越权或重复投递立即停发。</p>
      ${box('watch','lj-monitor')}
      <p class="ft-note">这些门槛只服务这场演练。每批独立计时，编号只在批内有效。第 5 分钟是回看，保留所选结尾的投递和扩量记录。换选第 30 或 32 分钟的另一个结尾，表示重演同一批，重新判断能否扩量。发现重复须先停发。处理时长计到客服交接或提交，等候外部回执另记。</p>
      <p class="ft-source">${link('sec-7-1','工程 §7.1 · 扩量前怎样组织一次验收')}　再多次正常提交，也不能单独证明一次丢回执能被正确处理。</p>
    </section>
    <section id="launch-transfer">
      <h2>换个班次，换成两张入场券</h2>
      <p>同一会员获批参加午场和晚场，各一席。现场规定每人每场只能有一个有效码。出票网关记了三次请求，其中一次是网络重试。两张码都在客户手机里，其他放行条件已满足。</p>
      <p>以现场核销台账为准，给下一班留下决定、依据和会改变决定的条件。再改动 K2 的场次，检验原判断。</p>
      ${box('transfer','ft-plate')}
    </section>
    <div class="lj-sr" role="status" aria-live="polite" aria-atomic="true"></div>`
  }
  function mount(host){
    const files=names.map((_,i)=>newCase(i))
    let s=files[0],q=newTransfer()
    const byView=n=>host.querySelector(`[data-lj-view="${n}"]`)
    const live=host.querySelector('.lj-sr')
    const cache={}
    for(const [name,view] of Object.entries(views))cache[name]=view(name==='transfer'?q:s)
    function update(control){
      const {lj:name,ljKey:key}=control.dataset
      const value=key??control.value
      const here=control.closest('[data-lj-view]').dataset.ljView
      if(name==='case')s=files[+value]
      else if(name==='reset')s=files[s.id]=newCase(s.id)
      else if(name==='variant'||name==='reset-q')q=newTransfer(name==='variant'?1-q.variant:q.variant)
      else if(name==='answer'){q.answers[+key]=+control.value;q.submitted=false}
      else if(name==='submit')q.submitted=true
      else act(s,name,value)
      for(const [part,view] of Object.entries(views)){
        if((here==='transfer')!==(part==='transfer'))continue
        const html=view(part==='transfer'?q:s)
        if(cache[part]===html)continue
        cache[part]=html
        const pane=byView(part)
        const open=[...pane.querySelectorAll('details[open]')].map(d=>d.dataset.ljFold)
        featurePages.redraw(pane,html,control)
        for(const fold of pane.querySelectorAll('details'))fold.open=open.includes(fold.dataset.ljFold)
      }
      const pane=byView(here)
      if(!control.isConnected){
        const search=`[data-lj="${name}"]`+(key==null?'':`[data-lj-key="${key}"]`)+(name==='answer'?`[value="${control.value}"]`:'')
        const replacement=pane.querySelector(search)
        if(replacement)replacement.focus({preventScroll:true})
        else pane.querySelector('[data-lj="delivery"],[data-lj="resolve"],[data-lj="sample"],[data-lj="owner"]')?.focus()
      }
      const result=name==='scope'||name==='case'?'.lj-query b':'.lj-reply'
      let text=here==='cut'?`重启后：${pane.querySelector('.lj-torn:last-of-type div')?.textContent||''} ${pane.querySelector('.lj-counts')?.textContent||''}`:pane.querySelector(result)?.textContent||''
      if(here==='transfer')text=name==='answer'||name==='submit'?'':name==='variant'?'K2 已改为'+(q.variant?'午场':'晚场')+'。请重新判断。':name==='reset-q'?'已清空答案。':[...pane.querySelectorAll('.lj-reply')].map(n=>n.textContent).join(' ')
      if(name==='reset')text=`已重置档案${names[s.id]}，其余档案不变。`
      live.textContent=text
      if(here==='transfer'&&name==='submit'){
        // A new inline explanation can move the submit button below the fold.
        const first=pane.querySelector('.lj-reply')
        if(first){
          first.tabIndex=-1
          first.focus({preventScroll:true})
          first.scrollIntoView?.({block:'center',inline:'nearest'})
        }
      }
    }
    host.addEventListener('click',e=>{
      const button=e.target.closest('button[data-lj]')
      if(button)update(button)
    })
    host.addEventListener('change',e=>{
      if(e.target.matches('select[data-lj],input[data-lj]'))update(e.target)
    })
  }
  window.studyFeatures['2-7']={title:'两条通知，究竟发了几次？',menu,render,mount}
})()
