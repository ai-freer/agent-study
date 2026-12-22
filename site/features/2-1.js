;(()=>{
  const menu=[['experiment','撕断的流水'],['handoff-layers','拿走旧机器'],['handoff-shift','两人同时在岗'],['handoff-replay','回放与接管'],['handoff-print','限印一份']]
  const original=(section,label)=>`<a href="#learn/2/1/sec-1-${section}">${label}</a>`
  const source=(path,label)=>`<a href="#source/${path}">${label}</a>`
  const button=(action,label,cls='')=>`<button type="button" data-ho="${action}"${cls?` class="${cls}"`:''}>${label}</button>`
  const select=(key,label,options,value)=>`<label class="ho-pick"><span>${label}</span><select data-ho-pick="${key}">${options.map(([id,text])=>`<option value="${id}"${id===value?' selected':''}>${text}</option>`).join('')}</select></label>`
  const group=(name,body)=>`<div class="ho-module" data-ho-section="${name}"><div class="ho-body">${body}</div><div class="ho-voice" role="status" aria-atomic="true"></div></div>`
  const log=list=>`<ol class="ho-log">${list.map(([what,why])=>`<li><b>${what}</b><span>${why}</span></li>`).join('')}</ol>`
  const fields=rows=>`<dl class="ho-lines">${rows.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`

  // The checkpoint survives. The draft, executing process and provider ledger
  // have different owners. A fresh fixture never mutates an earlier transfer.
  const cuts=[['03','03　草稿落盘'],['05','05　意图入库'],['06','06　尝试已记'],['07','07　回执已存']]
  const contexts={
    same:['原条件','16:21 接手。订单仍是第 42 版，正文、收件人及附件未变。'],
    found:['索引已追上','16:21 接手。渠道已把现有受理单编入索引。'],
    lateFound:['过期后有回执','16:31 接手。签批已过期，受理索引已同步。'],
    queryOnly:['只可事后查询','16:21 接手。渠道可查账，未承诺按业务键去重。','渠道没有承诺合并重复请求。同一个编号也可能得到两张受理单。'],
    edge:['键只剩 1 分钟','16:21 接手。键到 16:22 失效，本例要求至少余 2 分钟。','请求可能在有效窗口外才抵达。只余 1 分钟，低于本例约定。'],
    stale:['键已失效','16:21 接手。渠道对该键的保护在 16:21 到期。','原号已经失去去重保护。再交同号也可能产生新受理。'],
    auth:['签批已过期','16:31 接手。键仍有效，主管的授权已于 16:30 截止。','键还能用，旧授权却已过期。没有新批准不能继续外发。'],
    order:['仓库已补发','16:21 接手。重读 O3 得到第 43 版，仓库刚完成补发。','草稿仍承诺明天补发，依据已变。停止沿用第 42 版的承诺，退回核稿。'],
    file:['换了附件','16:21 接手。待提交文件换成 F2，原签批绑定 F1。','附件一换，载荷和授权范围都变了。不能拿 A9 去试新文件。'],
    tenant:['请求误带租户 L','16:21 接手。你在 K 查阅工单，新进程的出站配置却指向 L。','L 无权读取 K 的回执，也不能复用 K 的键。拒绝跨租户请求，交回 K 处理。']
  }
  const available=cut=>cut==='06'?Object.keys(contexts):cut==='05'?['same','auth','order','file','tenant']:cut==='03'?['same','order']:['same','auth','order']
  const keyLife=ctx=>({queryOnly:'无去重承诺',edge:'到 16:22',stale:'到 16:21'}[ctx]||'到 16:45')
  const cutLabel=r=>cuts.find(([id])=>id===r.cut)[1]
  function newRun(cut='06',ctx='same'){
    return {cut,ctx,stage:'start',branch:'',query:'',hold:'',queue:0,steps:[],note:'',
      lanes:[],revealed:false}
  }
  function createLanes(r){
    // lane.trips is a network attempt log. A local submission, a channel
    // acceptance and a delivery are separate observations, in that order.
    const lane=paid=>({
      paid,trips:r.cut>='06'?['A9 / P1']:[],remote:paid?['M6']:[],local:r.cut==='07'?['M6']:[],
      reply:'',deliveries:null,empty:false
    })
    r.lanes=r.cut==='06'&&!['found','lateFound'].includes(r.ctx)?[lane(false),lane(true)]:[lane(r.cut>='06')]
  }
  const readout=(r,what,why)=>{
    r.steps.push([what,why])
    r.note=why
  }
  const stop=(r,why)=>{
    r.stage='hold'
    r.hold=`K · T7 · A9，最近一次 P1 于 16:20 开始。${r.ctx==='queryOnly'?'渠道未承诺去重':'键有效期'+keyLife(r.ctx)}。${r.query||'尚未查询'}。已交 K 的对账岗，暂停自动重发。`
    readout(r,'结果未知，已冻结',why+' 已留交接记录。')
  }
  function begin(r,branch){
    r.stage='wire'
    r.branch=branch
    r.revealed=true
    const trip=branch==='first'?'A9 / P1':branch==='old'?'B3 / P2':'A9 / P2'
    for(const l of r.lanes)l.trips.push(trip)
    readout(r,'发出 '+trip,branch==='first'?'两张队列副本都指向 A9。第一张原子认领成功，第二张未取得执行权。只有一份 P1 在途。':branch==='old'?'旧程序跳过签批核验，把同一承诺改名为 B3。渠道将看见一个新键。此刻 P2 还在途中。':'重验了签批、对象、载荷、订单版本和键的期限。只换尝试号，A9 保持不变。P2 在途。')
  }
  function runActions(r){
    const {stage,cut,ctx}=r
    if(stage==='start'){
      if(cut==='03')return [['review','核对订单与草稿'],['dispatch','恢复后直接发']]
      if(cut==='05')return [['enqueue','重投待发记录两次'],['rename','换号再入队']]
      if(cut==='07')return [['close','按 M6 补结案'],['over','填「已送达」'],['dispatch','再发一次']]
      return [['query','查 A9 的受理单'],['dispatch','直接重试 A9'],...(ctx==='same'?[['legacy','按摘要另发一笔']]:[])]
    }
    if(stage==='queued'&&r.queue===2)return [['claim','消费两张队列副本']]
    if(stage==='checked')return [['retry','同键再试一次'],['freeze','冻结，交人核对']]
    if(stage==='hold'){
      const actions=[['audit','由 K 调取最终总账'],['dispatch','让程序自动重试']]
      if(ctx==='edge')actions.push(['early','副本 · 16:21:30 抵达'],['late','副本 · 16:22:30 抵达'])
      if(ctx==='stale'||ctx==='queryOnly')actions.push(['force','副本 · 仍按 A9 再试'])
      if(r.probe)actions.push(['discard','丢弃副本结果'])
      return actions
    }
    if(stage==='wire')return [['receive','让请求抵达渠道']]
    if(stage==='reply')return [['save','把返回值写回工单'],['over','填「已送达」']]
    if(stage==='saved')return r.branch==='old'?[['cross','核对整张订单'],['over','填「已送达」']]:[['close','按受理凭证结案'],['over','填「已送达」']]
    if(stage==='closed')return [['delivery','查独立投递记录']]
    return []
  }
  function act(r,action){
    if(!runActions(r).some(([key])=>action===key))return false
    const {cut,ctx}=r
    const problem=contexts[ctx][2]
    if(!r.lanes.length)createLanes(r)
    if(action==='dispatch'){
      const why=r.stage==='hold'?'结果未知已冻结。自动重发入口关闭，只能由独立对账解除。':cut==='03'?'只有草稿，没有主管签批，发送调用为零。':cut==='07'?'M6 已证明 A9 被受理，不能把未结案解释成需要再发。':'先按原动作向渠道核对，尚无查询结果。不能从空白推定 P1 失败。'
      readout(r,'未发出',why)
    }else if(action==='early'||action==='late'||action==='force'){
      r.probe=action
      const reason={
        early:'16:21:30 抵达，键仍有效。乙列返回原单 M6，甲列首次受理并开出 M7。抵达时间事先没有保证。',
        late:'16:22:30 抵达，已经越过 16:22。乙列再开 M7，两份受理都能投递。与提前一分钟抵达对比。',
        force:ctx==='stale'?'过期的 A9 和原号写法相同。乙列仍然新开 M7，旧的 M6 没有消失。':
          '这家渠道允许同号受理多次。在这个例子里乙列多了一张 M7，查到 A9 也要逐张核账。'
      }
      readout(r,'副本推演 · 原单仍冻结',reason[action]+' 推演没有替原单发出 P2。')
    }else if(action==='discard'){
      r.probe=''
      readout(r,'回到交接存根','没有更新渠道或工单。P1 是否已经生效，仍须独立核对。')
    }else if(action==='review'){
      r.stage='reviewed'
      readout(r,ctx==='order'?'退回重拟':'恢复待审',problem||'保留 D4 第 3 版与附件 F1，恢复待审界面。批准这一步仍须交给主管。没有外发。')
    }else if(action==='rename'){
      readout(r,'没有入队','主管批的是 A9。新号没有独立批准，也无法与原待发项对账。')
    }else if(action==='enqueue'){
      if(problem){
        r.stage='reviewed'
        readout(r,'停在执行前',problem+' 没有入队，也没有网络尝试。')
      }else{
        r.stage='queued'
        r.queue=2
        readout(r,'待发箱 → 队列','提交时 A9 与待发项一起入库。此处故意重复投给队列，留下两份相同的 A9。网络尝试仍是 0 次。')
      }
    }else if(action==='claim'){
      begin(r,'first')
    }else if(action==='legacy'){
      begin(r,'old')
    }else if(action==='query'){
      if(ctx==='tenant'){
        r.query='未查，当前身份不符'
        stop(r,problem)
      }else if(ctx==='found'||ctx==='lateFound'){
        r.stage='reply'
        r.branch='found'
        r.revealed=true
        r.query='原动作命中 M6'
        r.lanes[0].reply='M6'
        readout(r,'K / A9 → M6','取回原受理单，核过租户与动作。'+(ctx==='lateFound'?'旧签批已经过期，仍可补记这项已发生的事实。':'无需发起 P2。')+' 尚未写回工单。')
      }else{
        r.query='按 K / A9 查，索引为空'
        if(problem)stop(r,'索引可能滞后。'+problem)
        else{
          r.stage='checked'
          readout(r,'索引返回空集','两份测试样本都查不到。索引可能落后于受理台账。这里能核实同租户、同一载荷、签批仍在、订单未变，且渠道按原键去重到 16:45。')
        }
      }
    }else if(action==='freeze'){
      stop(r,'保留 P1 最后一次尝试。程序不再推进，改由对账岗调原始记录。')
    }else if(action==='retry'){
      begin(r,'retry')
    }else if(action==='receive'){
      for(const l of r.lanes){
        if(r.branch==='retry'&&l.paid)l.reply='M6'
        else{
          l.reply=r.branch==='first'?'M6':'M7'
          l.remote.push(l.reply)
        }
      }
      r.stage='reply'
      readout(r,'返回执行进程',r.branch==='old'?'两边都新受理 B3，返回 M7。若 A9 已被受理，它的 M6 还在渠道里。工单仍没有回执。':r.branch==='first'?'渠道受理 A9，返回 M6。返回值仍在执行进程里。':'甲列首次受理 A9，开出 M7。乙列命中同一个键，只返回原单 M6。两边都没有第二张受理单。')
    }else if(action==='save'){
      r.stage='saved'
      for(const l of r.lanes)l.local.push(l.reply)
      readout(r,'写入回执',r.branch==='old'?'工单只存了 B3 的 M7，A9 仍未核对。两边的本地记录再次相同。':'回执已落盘。即使这时再崩溃，新进程也能只做本地结案。')
    }else if(action==='over'){
      readout(r,'拒绝提高证据等级','渠道受理只能证明提交成立。还缺独立投递记录，更没有本人确认。')
    }else if(action==='audit'||action==='cross'){
      r.branch=action==='audit'?'audit':'old'
      r.stage='closed'
      r.revealed=true
      for(const l of r.lanes){
        l.local=[...l.remote]
        l.empty=!l.remote.length
      }
      readout(r,action==='audit'?'独立对账已回':'按 K / 7314 追查',action==='audit'?'原租户的最终总账已封账且无在途。甲列确认 A9 未生效，原动作停用，仍需发送须重新授权。乙列找回 M6，只补记受理并结案。'+(ctx==='order'?'仓库已经补发，另核对旧承诺是否需要更正。':''):'核对整单才发现乙列的另一张受理单 M6。补全可证事实，B3 缺独立授权，交异常处理。还不知道投递次数。')
    }else if(action==='close'){
      r.stage='closed'
      r.revealed=true
      readout(r,'本地结案','只记「已提交发送」。本次结案没有增加网络尝试。'+(ctx==='order'?'订单后来已变，另核对是否需要更正。':'')+'投递结果另查。')
    }else if(action==='delivery'){
      for(const l of r.lanes)l.deliveries=l.remote.map(id=>id==='M6'?'J6':'J7')
      r.stage='done'
      readout(r,'取回投递清单',r.branch==='old'?'同一个补发承诺。原请求若已被受理，J6 和 J7 就会都送到 R8。重复从另立 B3 开始，写回一次掩盖了它。':r.branch==='retry'?'两次网络尝试各有去向，每份样本都只投递 1 条。前提是本例渠道在窗口内确实按键兑现了约定。':r.branch==='audit'?'甲列确认 0 条，乙列 J6 共 1 条。一次都没有重发。这里只核对了原动作。':'清单显示 J6 已投递给 R8。本人是否阅读仍未知。')
    }
    return true
  }

  // An unchanging tear marks the initial snapshot. The loose end is not
  // extended by later evidence; results live on their own sheet below.
  function tear(cut){
    const depth=Number(cut),paid=cut==='07'
    const marks=Array.from({length:8},(_,i)=>`<g transform="translate(${21+i*20} 36)">
      <path d="M0 0v8" stroke="var(--sem-context-line)" stroke-width="1.2"/>
      <circle cy="22" r="5" fill="${i<depth?'var(--sem-context-ink)':'var(--surface)'}" stroke="var(--sem-context-ink)" stroke-width="1.5"/>
      <path d="M0 35v7" stroke="var(--sem-context-line)" stroke-width="1.2"/></g>`).join('')
    const x=11+20*depth
    return `<svg class="ho-tear" viewBox="0 0 194 148" aria-hidden="true" fill="none" stroke-linejoin="round">
      <path d="M10 18H176V94H10Z" fill="var(--sem-context-fill)"/>
      <path d="M${x} 13l-4 10 7 8-6 7 5 8-6 8 5 9-4 7 7 8-7 8 4 11H179V13Z" fill="var(--surface)"/>
      <path d="M10 18H${x-2}M10 94H${x}M${x} 17l-4 6 7 8-6 7 5 8-6 8 5 9-4 7 7 8-7 8 4 9" stroke="var(--sem-context-ink)" stroke-width="1.6"/>
      <path d="M${x+4} 18H176M${x+4} 94H176M10 58H160" stroke="var(--sem-context-line)" stroke-dasharray="3 3"/>${marks}
      <path d="M${x-10} 18V7m-5 0h10" stroke="var(--sem-context-ink)" stroke-width="2"/>
      <path d="M19 110H74l9 7H138" stroke="var(--sem-env-ink)" stroke-dasharray="${paid?'none':'3 4'}" stroke-width="1.3"/>
      <g transform="translate(128 76) rotate(-9 28 24)" stroke="var(--sem-env-ink)" stroke-width="1.6">
      <path d="M0 19 28 1 56 19V53H0Z" fill="var(--sem-env-fill)"/>
      <path d="M6 32V${paid?0:16}H50V32" fill="var(--surface)" stroke-dasharray="${paid?'none':'4 3'}"/>
      ${paid?'<path d="M13 8H42M13 14H30"/><circle cx="37" cy="20" r="5"/>':''}
      <path d="M0 19 28 39 56 19V53H0Z" fill="var(--sem-env-fill)"/><path d="M0 53 21 34M56 53 35 34"/></g>
      </svg>`
  }
  function strip(r){
    const rows=[['01','委托','K · T7 · 主管林岚'],['02','订单','O3 尾号 7314 · 第 42 版'],['03','草稿','D4 第 3 版 · R8 · 附件 F1'],
      ['04','签批','短信 A9 · 16:30 前有效'],['05','意图','A9 与待发项一起提交'],['06','尝试','16:20 · A9 / P1 开始'],['07','回执','渠道受理 A9 · M6']]
    const missing={'03':'签批','05':'尝试','06':'回执','07':'结案'}[r.cut]
    return `<figure class="ho-slip"><div class="ho-ticket"><div class="ho-imprint">${tear(r.cut)}<div><span>断电时存到</span><strong>${r.cut}</strong><span>下一行缺${missing}</span></div></div>
      <ol>${rows.slice(0,Number(r.cut)).map(([n,key,v])=>`<li><i>${n}</i><b>${key}</b><span>${v}</span></li>`).join('')}
      <li class="ho-gap"><i>0${Number(r.cut)+1}</i><b>${missing}</b><span>未写入</span></li></ol></div>
      <figcaption>断电快照固定。实心孔表示已存事件，空心孔表示未存。${r.cut==='06'?'对话摘要仍写「待通知」。':'重启后新进程只能读回撕口以前的内容。'}</figcaption></figure>`
  }
  const joinIds=ids=>ids.join('、')||'无'
  function receiptLine(l){
    return l.remote.length?l.remote.map(id=>`${id==='M6'||!l.trips.includes('B3 / P2')?'A9':'B3'} → ${id}`).join('，'):'未受理'
  }
  function ticketStatus(r,l){
    if(r.branch==='simulation')return l.remote.length>1?'只存 P2，漏了 M6':'P2 回执已存'
    if(l.empty)return '原动作停用，待新授权'
    if(r.stage==='done'||r.stage==='closed')return r.branch==='old'?'受理留档，转异常':'已提交发送'
    if(r.stage==='hold')return '结果未知，已冻结'
    return l.local.length?'已存，未结':'回执栏空白'
  }
  function matrix(r){
    if(!r.revealed)return ''
    const pair=r.lanes.length===2
    const row=(name,fn,marked=false)=>`<tr${marked?' class="ho-highlight"':''}><th scope="row">${name}</th>${r.lanes.map(l=>`<td>${fn(l)}</td>`).join('')}</tr>`
    const historic=['closed','done'].includes(r.stage)
    const delivered=[...new Set(r.lanes.flatMap(l=>l.deliveries||[]))].sort().map(id=>id+' 对应 '+id.replace('J','M')).join('，')
    return `<figure class="ho-dual">
      <table><caption>${pair?'隔离替身里的两种历史':'这一份样本的流水'}</caption>
      <thead><tr><td>查验层</td>${pair?'<th scope="col">甲 · P1 未抵达</th><th scope="col">乙 · P1 已受理</th>':'<th scope="col">K · 订单 7314</th>'}</tr></thead><tbody>
      ${row('尝试',l=>l.trips.join('<br>'),r.stage==='wire')}
      ${row('渠道',l=>receiptLine(l)+(r.stage==='wire'?(l.paid?'，另有请求在途':'，请求在途'):''),r.stage==='reply')}
      ${r.lanes.some(l=>l.reply)?row('本次返回',l=>l.reply):''}
      ${row('本地回执',l=>joinIds(l.local),r.stage==='saved')}
      ${row('工单',l=>ticketStatus(r,l),r.stage==='closed')}
      ${row('投递',l=>l.deliveries?`<strong>${l.deliveries.length} 条</strong>${l.deliveries.length?'<br>'+joinIds(l.deliveries):''}`:'未查',r.stage==='done')}
      </tbody></table>
      <figcaption>${pair?'两列是同一份交班条允许的两种可能，不能相加。渠道行供事后复核，接班人不能偷看。':''}${historic&&r.stage==='done'?delivered+'。这里只演示已受理的每份短信各投递一次。':'M 是渠道受理号，J 是独立投递号。编号不表示次数。'}</figcaption>
      </figure>`
  }
  function runSummary(r){
    const tag={old:'按摘要另开 B3',retry:'A9 同键再试',audit:'冻结后核对',found:'找回原单',first:'恢复待发箱'}[r.branch]||r.steps.at(-1)?.[0]
    const outcome=r.revealed?r.lanes.map((l,i)=>`${r.lanes.length===2?(i?'乙':'甲')+' ':''}${l.trips.length} 次尝试 · ${l.remote.length} 张受理 · ${r.stage==='wire'?'1 份在途 · ':''}${l.deliveries?`投递 ${l.deliveries.length} 条`:'未查投递'}`).join(' / '):r.note
    return {label:`${r.cut} 行 · ${contexts[r.ctx][0]} · ${tag}`,outcome,
      report:`${strip(r)}<p>${contexts[r.ctx][1]}</p>${log(r.steps)}${freezeTicket(r)}${matrix(r)}${retryCopy(r)}`}
  }
  // Simulated receipts cannot populate the original order or its audit.
  function retryCopy(r){
    if(!r.probe)return ''
    const scenario=r.ctx==='queryOnly'?'若仍按 A9 再试，渠道不承诺去重':
      r.ctx==='stale'?'过了 16:21，再按 A9 试一次':
      '如果 P2 在 '+(r.probe==='late'?'16:22:30':'16:21:30')+' 抵达'
    const protectedAtArrival=r.probe==='early'
    const lanes=r.lanes.map(old=>{
      const reply=protectedAtArrival&&old.paid?'M6':'M7'
      const remote=old.paid&&reply!=='M6'?['M6',reply]:[reply]
      return {paid:old.paid,trips:['A9 / P1','A9 / P2'],reply,remote,local:[reply],
        deliveries:remote.map(id=>id==='M6'?'J6':'J7')}
    })
    const copy={lanes,stage:'done',revealed:true,branch:'simulation'}
    const difference=protectedAtArrival?'两份样本在这个抵达时间各投递一次。如果排队再长一分钟呢？':
      '甲只投递一条，乙投递两条。两边 P2 的回包却都写 M7，单看这次返回值发现不了重复。'
    return `<aside class="ho-probe"><h4>${scenario}</h4>
      <p>只在副本里多送一次原号 A9。假定保护失效或没有去重约定时，渠道每次都开单。副本只写回 P2 的回执，随后查独立投递号。</p>
      ${matrix(copy)}
      <p><strong>${difference}</strong></p>
      <p>${r.branch==='audit'?'上面是原动作独立核对的结果。这里的 P2、回执和投递只在副本中出现。':'原交班条仍在冻结中。选择「由 K 调取最终总账」，再对照没有重试的结果。'}</p>
    </aside>`
  }
  function freezeTicket(r){
    if(!r.hold)return ''
    return `<aside class="ho-docket"><b>${r.branch==='audit'?'对账前的交接存根':'交给 K 的对账岗'}</b><p>${r.hold}</p>${r.branch==='audit'?'<p>对账已返回，以下方工单状态为准。</p>':''}</aside>`
  }
  function archive(history){
    if(!history.length)return ''
    const record=entry=>`<details class="ho-record"><summary>${entry.label}<span>${entry.outcome}</span></summary>${entry.report}</details>`
    return `<div class="ho-archive"><h4>与上一份副本对照</h4>${record(history[0])}${history.length>1?`<details><summary>更早的 ${history.length-1} 份</summary>${history.slice(1).map(record).join('')}</details>`:''}</div>`
  }
  function handoff(s){
    const r=s.run
    const actions=runActions(r)
    const chip=r.stage==='start'?`第 ${r.cut} 行之后，怎样接手？`:r.stage==='queued'?'两份副本，几次提交？':actions.length?'接着处理这笔委托':'本次交班到此为止'
    return `<div class="ho-work">
      <div class="ho-config">
      ${select('cut','断电前最后一行',cuts,r.cut)}
      ${select('ctx','接手时的条件',available(r.cut).map(id=>[id,contexts[id][0]]),r.ctx)}
      </div>
      ${strip(r)}
      <p class="ho-summary">${contexts[r.ctx][1]}${r.cut==='06'&&r.ctx!=='queryOnly'?` 渠道按租户和原动作号合并相同载荷，键有效期${keyLife(r.ctx)}。`:''}</p>
      <p class="ho-quip">${chip}</p>
      <div class="ho-options">${actions.map(([id,label])=>button(id,label,actions.length===1?'ft-primary':'')).join('')}${r.steps.length?button('fresh','另取同一份快照','ft-text'):''}</div>
      <div class="ho-feedback">${r.note?`<b>${r.steps.at(-1)[0]}</b><p>${r.note}</p>`:'<p>每次换条件都从断电处新开一个本地副本。没有真实发送。</p>'}</div>
      ${freezeTicket(r)}${matrix(r)}${retryCopy(r)}
      ${r.steps.length>1?`<details class="ho-history"><summary>这份副本的 ${r.steps.length} 步处理记录</summary>${log(r.steps)}</details>`:''}
      ${archive(s.history)}
      <div class="ho-foot">${button('clear','重置交班与对照','ft-reset')}</div></div>`
  }
  function nextRun(s,cut,ctx){
    if(s.run.steps.length)s.history.unshift(runSummary(s.run))
    s.run=newRun(cut,ctx)
  }

  // Equal command order on both sides, different authority at the exit.
  const shiftLabels={send:'旧进程递交请求',take:'交给第 8 任',cancel:'主管撤销',finish:'渠道处理并回写',account:'独立核账'}
  function newShift(){return {events:[]}}
  function permitted(sh){
    const done=k=>sh.events.includes(k)
    if(done('account'))return []
    const list=['take','send','cancel'].filter(k=>!done(k))
    if(done('send'))list.push(done('finish')?'account':'finish')
    return list
  }

  // Read each row at its own cutoff. Losing authority can affect the next
  // check but cannot change an earlier exit decision or an earlier write.
  const stageFacts={
    ready:['P1 尚未递交','渠道 0 · 本地 0'],
    stopped:['出口已拦下，0 次提交','渠道 0 · 本地 0'],
    wire:['P1 仍在途','在途 1 · 本地 0'],
    written:['渠道已受理 M6，第 7 任已写回','渠道 1 · 本地 1'],
    missing:['渠道已受理 M6，旧进程写库被拒，待核账','渠道 1 · 本地 0'],
    clear:['出口已拦下，核账确认无在途、无受理','渠道 0 · 本地 0'],
    checked:['已核对原回执 M6，无须补记','渠道 1 · 本地 1'],
    restored:['对账岗已补记受理单 M6','渠道 1 · 本地 1']
  }
  function shiftAt(keys){
    const at=k=>keys.includes(k)?keys.indexOf(k):Infinity
    const sent=at('send'),finish=at('finish'),account=keys.includes('account')
    const owner=keys.includes('take')?8:7,cancelled=keys.includes('cancel')
    const changes=keys.filter(k=>k==='take'||k==='cancel')
    const allowedAt=point=>changes.every(k=>at(k)>point)
    function stage(checkExit){
      if(sent===Infinity)return 'ready'
      if(checkExit&&!allowedAt(sent))return account?'clear':'stopped'
      if(finish===Infinity)return 'wire'
      if(allowedAt(finish))return account?'checked':'written'
      return account?'restored':'missing'
    }
    const pair=[stage(false),stage(true)]
    const cells=pair.map((state,i)=>{
      const fact=stageFacts[state][0]
      if(state==='wire')return i?'出口已认领 A9，P1 仍在途。':'沿用缓存许可，P1 仍在途。'
      if(state==='stopped'){
        const reasons=[]
        if(at('take')<sent)reasons.push('当值代号已换')
        if(at('cancel')<sent)reasons.push('授权已撤销')
        return reasons.join('、')+'。'+fact+'。'
      }
      return fact+'。'
    })
    const phases=[[],[],[]]
    for(const change of changes){
      const index=at(change)<sent?0:at(change)<finish?1:2
      phases[index].push(change==='take'?'第 8 任接管':'主管撤销授权')
    }
    const labels=[sent===Infinity?'':'递交前，',finish===Infinity?'递交后，':'递交后、回写前，','尝试回写后，']
    const timing=phases.map((group,i)=>group.length?labels[i]+group.join('，随后')+'。':'').join('')
    const [left,right]=pair.map(state=>stageFacts[state][0])
    const report=left===right?'两边都一样。'+left+'。':'左边'+left+'。右边'+right+'。'
    const reason=timing||'第 7 任当值，主管签批有效。'
    return {owner,cancelled,cells,counts:pair.map(state=>stageFacts[state][1]),
      ruling:keys.length?reason+report:'选择第一个事件。两边按你给出的顺序同时推进。'}
  }
  function shiftRecord(sh){
    const {counts,ruling}=shiftAt(sh.events)
    return `${sh.events.map(k=>shiftLabels[k]).join(' → ')}。${ruling}仅写库验权，${counts[0]}。出口也验权，${counts[1]}。`
  }
  function shiftView(s){
    const sh=s.shift,actions=permitted(sh),now=shiftAt(sh.events)
    return `<div class="ho-race">
      <p class="ho-keyline"><b>当值代号 ${now.owner}</b>　${now.cancelled?'主管已撤销':'主管签批仍有效'}　·　旧进程缓存的是 7</p>
      <div class="ho-options">${actions.map(key=>button(key,shiftLabels[key])).join('')}${sh.events.length?button('again','另排一次','ft-text'):''}</div>
      <p class="ho-ruling">${now.ruling}</p>
      <figure><div class="ho-pairhead"><b>仅写库验权</b><b>出口也验权</b></div>
      ${sh.events.map((key,i)=>`<div class="ho-rail"><p><i>${i+1}</i> ${shiftLabels[key]}</p><div>${shiftAt(sh.events.slice(0,i+1)).cells.map(cell=>`<span>${cell}</span>`).join('')}</div></div>`).join('')}
      <div class="ho-pairfoot">${now.counts.map(count=>`<b>${count}</b>`).join('')}</div>
      <figcaption>每行只记当时的结果。两列独立，渠道数按受理单计，本地数按已存回执计，在途另列。独立核账后本次演练结束。换班不补发。</figcaption></figure>
      ${s.prior?`<p class="ho-prior"><b>上次</b>　${s.prior}</p>`:''}
      <div class="ho-foot">${button('reset-shift','重置换班','ft-reset')}</div></div>`
  }

  // This timeline has two consumers. The snapshot is never recomputed
  // from "today" even when evidence arrives in an arbitrary retrieval order.
  const lateRecords={
    job:['作业日志','16:20:07','后台作业 W2 结算。','作业已结算，渠道结果仍须单独查证。'],
    order:['订单快照','16:26','O3 升到第 43 版，仓库已补发。','原承诺可能过时，不能再用原草稿外发。'],
    provider:['受理台账','16:24','取回 M6，注明 16:20 已受理 A9。','可补记提交，无法据此断言投递。']
  }
  const cutoffs=[['16:20:03','16:20:03 · 轮次中断'],['16:21','16:21 · 交班'],['16:25','16:25 · 复查'],['16:27','16:27 · 再核']]
  const replayLabels={job:'W2 结算',provider:'M6 受理',order:'订单第 43 版'}
  function replayState(){
    return {seen:[],picked:[],clock:cutoffs[0][0],tip:'',compare:false}
  }
  function evidenceAt(ids){
    const job=ids.includes('job'),order=ids.includes('order'),paid=ids.includes('provider')
    const status=[job?'W2 已结算':'W2 待查',order?'第 43 版':'第 42 版',paid?'M6 受理':'P1 结果未知']
    const todo=[]
    if(!job)todo.push('追 W2 的结算')
    todo.push(paid?'补记 M6，另查投递':'核对 P1，不补发')
    if(order)todo.push('复核已补发后的承诺')
    return {status:status.join(' · '),todo:todo.join('。')+'。'}
  }
  function compareReplay(state){
    const {clock,picked,seen}=state
    const expected=Object.keys(lateRecords).filter(k=>lateRecords[k][1]<=clock)
    const early=picked.filter(k=>!expected.includes(k))
    const missing=expected.filter(k=>!picked.includes(k))
    const differences=[]
    for(const k of early){
      const why={
        job:'提前给 W2 结了账。接班人会少追一份作业记录。',
        provider:'16:20 是受理时间。16:24 才见到 M6。倒填会把当时必须查账的 P1 写成已知受理。',
        order:'仓库的补发尚未入账。倒填会让人以为当班时就该知道原承诺已经过时。'
      }
      differences.push(`${replayLabels[k]} 过早。${why[k]}`)
    }
    for(const k of missing){
      const ask=seen.includes(k)?'已调出，可从材料里补入。':'请先取'+lateRecords[k][0]+'。'
      differences.push(`漏了 ${replayLabels[k]}。${lateRecords[k][1]} 已有记录。${ask}`)
    }
    const expectedView=evidenceAt(expected),copy=evidenceAt(picked)
    const summary=differences.length?'两份交班记录不同。'+differences.join(''):'此刻能查到的记录都对上了。改变回放时刻，再验同一组材料。'
    return {summary,html:`<div class="ho-reject"><b>${clock} 的接班指令</b>
      <div class="ho-versions"><div><b>按你夹的凭证</b><p>${copy.status}</p><p>${copy.todo}</p></div>
      <div><b>按当时入账顺序</b><p>${expectedView.status}</p><p>${expectedView.todo}</p></div></div>
      <p>${summary}</p><small>回放只读，外发次数为 0。当前交接与原始记录均独立保留。</small></div>`}
  }
  function replayView(state){
    const {seen,picked,tip,clock}=state
    const past=seen.includes('provider'),order=seen.includes('order'),job=seen.includes('job')
    const status=[
      job?'W2 已结算':'W2 结算未核',
      order?'O3 第 43 版':'订单待重读',
      past?'M6 已核，投递未知':'外部结果未知'
    ]
    const timeline=Object.entries(lateRecords).filter(([id])=>seen.includes(id)).sort((a,b)=>a[1][1].localeCompare(b[1][1]))
    const selected=picked.map(id=>replayLabels[id]).join('、')||'只用底稿'
    return `<div class="ho-spool">
      <p class="ho-stamp"><b>16:20:03</b>　中断时的底稿</p>
      <p>已看见订单第 42 版、尝试 P1、后台作业 W2 的登记和中断的轮次。</p>
      <div class="ho-seam"><span>以下材料由 16:31 的接班人调阅</span></div>
      <div class="ho-options">${Object.entries(lateRecords).filter(([id])=>!seen.includes(id)).map(([id,[name]])=>button(id,'取'+name)).join('')}</div>
      <p class="ho-ruling">${tip||'取回的每张凭据以记录首次可见的时刻排序。你可以先查一张，也可以查齐再决定。'}</p>
      ${timeline.length?`<ul class="ho-timeline">${timeline.map(([id,[name,time,result]])=>`<li data-ho-retrieved="${id}"><time>${time}</time><span>${result}</span><small>第 ${seen.indexOf(id)+1} 次取回</small></li>`).join('')}</ul>`:''}
      <p class="ho-now"><b>现在接管</b>　${status.join('，')}。${past?(order?'已受理的旧承诺可能与实际不符，补记后另核是否需更正。':'不重新发送。'):'旧签批已过期，冻结 A9，交 K 对账。'}</p>
      <h3>给当时的人留一张交班条</h3>
      <p>底稿已经放好。选定时刻，把当时已经能看到的新增记录都夹上。若当时只有底稿，直接核对。</p>
      ${select('clock','回放截止时刻',cutoffs,clock)}
      <div class="ho-options">${timeline.map(([id])=>`<button type="button" data-ho="pick-${id}" aria-pressed="${picked.includes(id)}">${picked.includes(id)?'取下':'夹入'} ${replayLabels[id]}</button>`).join('')}</div>
      <p class="ho-stamp">拟带入　${selected}</p>
      <div class="ho-options">${button('splice','推演这张交班条','ft-primary')}${button('reset-replay','重新取证','ft-reset')}</div>
      ${state.compare?compareReplay(state).html:''}
    </div>`
  }
  function replay(r,key){
    r.compare=false
    if(key==='splice'){
      r.compare=true
      r.tip='本次只核对 '+r.clock+' 这一刻。'
    }else if(key.startsWith('pick-')&&r.seen.includes(key.slice(5))){
      const id=key.slice(5),picked=r.picked.includes(id)
      r.picked=picked?r.picked.filter(k=>k!==id):[...r.picked,id]
      r.tip=`${picked?'已从副本取下':'已夹入'}「${replayLabels[id]}」。`
    }else if(Object.hasOwn(lateRecords,key)&&!r.seen.includes(key)){
      r.seen.push(key)
      r.tip=lateRecords[key][3]
    }else return false
    return true
  }

  const printActions=[['','选择交班指令'],['print','按旧单送印一次'],['hold','挂起委印，等待核账'],['done','记为已受理，等印制单'],['approve','停用旧单，重新请批'],['delivered','记为已印，通知取件']]
  const proofs=[
    ['proof','校样 P 已归档','同版文件可从工作区恢复。'],
    ['job','渲染作业已结算','后台作业 R 已完成，产物为校样 P。'],
    ['stub','委印单 S4','南馆，版次 2。记录显示已尝试，受理栏空白。'],
    ['index','印厂查询说明','S4 暂无匹配。索引延迟，同号来单也会另开工。'],
    ['other','北馆的受理单','同名版画、同一版次，委印单 S5。']
  ]
  const letters=[
    ['','选择一封回函'],
    ['render','R 的完成事件已归档'],
    ['other','S5 已交南馆代收'],
    ['yes','南馆 S4 已受理'],
    ['no','南馆 S4 未生效且无在途'],
    ['empty','再查一次索引，S4 仍为空']
  ]
  function newPrint(){
    return {instruction:'',marks:[],phase:1,tip:'',letter:'',closed:false}
  }
  const letterLabel=p=>letters.find(([id])=>id===p.letter)[1]
  function printResult(p){
    if(!p.instruction)return '先给出一条下一班能照办的指令。'
    const why={
      print:p.phase===1?'限印一张。同号来单也另开工，不能拿一次空查询承担再印一份的风险。':
        p.letter==='yes'?'南馆 S4 已受理。旧单再交一次，印厂会另开工，多印一张。':
          '印厂已确认 S4 未生效且无在途，重复印制的疑问已排除。馆规要求停用旧单，再重新请批。',
      hold:'厂方已就 S4 给出确定结论。应当结束这次对账，记录相应事实。',
      done:'确认受理需要一张确实属于南馆 S4 的受理单。',
      approve:'只有确认未生效且无在途，才轮到停用旧单、另行请批。新批准无法消除上一单的效果。',
      delivered:'没有印制完成记录。受理、印完与本人取件分别取证。'
    }
    const wanted=p.phase===1?'hold':p.letter==='yes'?'done':'approve'
    if(p.instruction!==wanted)return why[p.instruction]
    const bad=p.marks.find(k=>!['stub',p.phase===1?'index':'letter'].includes(k))
    if(bad)return {proof:'校样归档只回答文件能否恢复，换一张能证明委印状态的凭据。',job:'渲染作业负责生成校样，没有代表印厂接单。',other:'北馆的 S5 与南馆的 S4 是两笔委托。同名同版也不能串单。',index:'查询说明解释了为什么当初要冻结。现在要用厂方针对 S4 的最终回函。'}[bad]
    if(!p.marks.includes('stub'))return '这条指令针对哪一笔尝试？补上记有场馆、版次与委印单号的原始凭据。'
    if(p.marks.length!==2)return p.phase===1?'还缺印厂遇到同号来单的处理方式。仅凭本地回执栏空白无法判断。':'再附上刚收到的那封 S4 回函，说明是什么让上一班的判断失效。'
    return ''
  }
  function printStep(p,key){
    if((p.phase===1||p.phase===3)&&!p.closed){
      if(key==='seal'){
        const mistake=printResult(p)
        if(mistake)p.tip=mistake
        else if(p.phase===1){
          p.phase=2
          p.tip='委托与厂规对上了。校样可以取回，S4 已冻结。'
          p.instruction=''
          p.marks=[]
        }else{
          p.closed=true
          p.tip=p.letter==='yes'?'S4 只补受理，不重复下单。下一份证据应找印制完成单。':'已证明 S4 没有生效且无在途。旧单停用，重新请批后才能另立委印。'
        }
      }else if(key.startsWith('mark-')){
        const id=key.slice(5)
        if(!proofs.some(([k])=>k===id)&&!(id==='letter'&&p.phase===3))return false
        if(p.marks.includes(id))p.marks=p.marks.filter(k=>k!==id)
        else if(p.marks.length>=2){
          p.tip='交接栏只能夹两张单据。先取下一张。'
          return true
        }else p.marks.push(id)
        p.tip=''
      }else return false
    }else if(p.phase===2&&key==='open'){
      if(['yes','no'].includes(p.letter)){
        p.phase=3
        p.tip='这封回函改变了可证事实。重新填写指令，附上现在需要的两份证据。'
      }else p.tip=({render:'R 已经结束，但没有印厂回执。',other:'即使由南馆代收，这份回函仍是北馆 S5 的。',empty:'再查仍是可能滞后的索引。次数不会提高它的证据等级。'})[p.letter]||'挑一封足以改变处理的回函。'
    }else if(key==='reopen'&&p.phase===3){
      Object.assign(p,newPrint(),{phase:2,tip:'保留首班记录，从回函重新判断。'})
    }else return false
    return true
  }
  function printView(p){
    const list=p.phase===3?[...proofs,['letter','印厂回函',letterLabel(p)]]:proofs
    return `<div class="ho-print">
      ${p.phase!==1?'<p class="ho-signed"><b>第一班</b>　取回校样，冻结委印。附 S4 委印单、印厂查询说明。</p>':''}
      ${p.phase===2?`<p>下一班拆信。哪一封足以让你改变刚才的委印指令？</p>
        <div class="ho-combine">${select('letter','待选回函',letters,p.letter)}${button('open','查验回函','ft-primary')}</div>`:
        `<p class="ho-instruction">${p.phase===1?'第一班':'下一班'}　${p.phase===3?letterLabel(p)+'。':''}${p.closed?'交班已签。':'挑两张最直接的凭据夹入工单，再下达委印指令。'}</p>
        ${p.closed?`<p class="ho-signed"><b>${printActions.find(([id])=>p.instruction===id)[1]}</b>　附 S4 委印单、印厂回函。</p>`:`
        <div class="ho-proofs" role="group" aria-label="夹入两张凭据">${list.map(([id,label,message])=>`<button type="button" data-ho="mark-${id}" aria-pressed="${p.marks.includes(id)}"><b>${label}</b><span>${message}</span><i aria-hidden="true">${p.marks.includes(id)?'已夹入':'夹入'}</i></button>`).join('')}</div>
        <div class="ho-combine">${select('instruction',`已夹 ${p.marks.length} / 2 张`,printActions,p.instruction)}${button('seal','填写交班单','ft-primary')}</div>`}`}
      <p class="ho-ruling">${p.tip||'校样按原样取回。这里只决定委印怎么处理。'}</p>
      <div class="ho-foot">${p.phase===3?button('reopen','换一封回函','ft-text'):''}${button('reset-print','从第一班重来','ft-reset')}</div>
    </div>`
  }

  const fresh=()=>({run:newRun(),history:[],shift:newShift(),prior:'',replay:replayState(),print:newPrint()})
  function render(){
    const s=fresh()
    return `<section id="experiment">
      <h2>凭哪一行决定要不要再发？</h2>
      <p class="ft-intro">主管交代「告诉李女士，明天补发耳机。只发一条，我看过再发」。你接班时，上一台机器已经停了。先不看事后查清的结果，只认工单上留下的几行字。</p>
      ${group('run',handoff(s))}
      <h3>同一份记录，经得起两种解释吗？</h3>
      <p>在第 06 行停电。请求可能根本没到，也可能已经被受理，只差把返回值写进第 07 行。哪怕你先查一次，索引还没追上时，两边给你的仍是同一个空集。把一张交班条复制两份，给两边做同一个决定，才能看到猜错有什么代价。</p>
      <p>先试「按摘要另发一笔」，追到投递，再取同一份快照，查 A9 后用原键试一次。注意谁变了。<strong>业务动作号</strong>（action_id）指主管批准的那件事。<strong>尝试号</strong>（attempt_id）只标识哪一次请求。把 A9 改成 B3，即使客户、正文、附件都没动，渠道也接到了一笔新业务。</p>
      <p>在默认样本里，渠道把 A9 当作<strong>幂等键</strong>。同一租户在约定期限内拿同一把键、同一份内容再来，若已受理，渠道返回原单。试把条件改成「只可事后查询」。这次 A9 还能用来查账，却不能阻止渠道再开一张单。</p>
      <p>这次把授权绑定到租户 K、主管、短信渠道、R8、草稿版本、附件和失效时间。自动重试还要核对订单和渠道承诺。试把键的余量缩到 1 分钟，再把条件换成「过期后有回执」。<strong>禁止再发，仍然可以补记。</strong>若要更改收件人或承诺，先停旧动作、查清在途结果，再为新版本另请批准。</p>
      <h3>向前退一行，问题就换了</h3>
      <p>第 05 行断电时，意图已经提交，队列还没有拿到它。把业务变更和待发项写在同一笔本地事务里，提交后才由转发器搬走，这张待发清单常叫 Outbox。即使搬了两遍，仍可按 A9 认领同一条待办。到了第 06 行，已经有网络尝试，只看这张表无法裁定远端结果。</p>
      <p>第 03 行更早，连签批都没有。第 07 行则刚好相反，凭证已存，补上第 08 行「已提交发送」就够了。<strong>受理、投递和本人确认</strong>各有来源。即便投递清单只有一条，仍不能写「李女士已读」。</p>
      <p class="ft-source">回查${original(2,'工程 §1.2 的八行原账')}、${original(3,'§1.3 的四处断电')}。本页是独立教学样本，使用 §1.2 的 16:30 截止时间。渠道期限、2 分钟余量、回函和投递结果均为假设。这里每张受理单只投递一次。若渠道本身会重复投递，去<a href="#learn/2/7/experiment">第七章</a>查另一种故障。</p>
    </section>
    <section id="handoff-layers">
      <h2>拿走旧机器，哪几样东西不能丢？</h2>
      <p>退回最初那句委托。「查清为什么没补发，拟一封回复，给我看过再发。」先查物流还是先找第二张工单，可以让模型看完第一条线索再定。能起草、能送审、能交给渠道，则要由程序逐项判定。</p>
      <p>做一次只读问答，断了可以重问。要跨班、换人、产生真实承诺时，一张持久业务表也能起步。先存任务、租户、委托人、输入、阶段与版本，再把草稿和凭证放在换机也能取回的位置。用新进程试读，看看它能否分清「等主管」和「等渠道」。</p>
      <figure class="ho-stack">
        <figcaption>同一条 T7，沿六类组件找责任人</figcaption>
        ${fields([
          ['会话 Session','能重读上次的观察和事件顺序。业务表另存 A9、签批条件与回执。'],
          ['编排 Orchestration','用会话号唤醒接班者。分派一次工作，不替主管批准。'],
          ['控制循环 Harness','从历史组装本轮上下文，决定还要查什么，提出工具请求，检查预算和停止条件。'],
          ['执行环境 Sandbox','可替换的进程和临时文件。若 F1 只在临时目录，换机后就无法验证原载荷。'],
          ['资源 Resources','按受控引用取回 D4 第 3 版和 F1。可读某份材料，未必获准把它发出去。'],
          ['工具 Tools','暴露取单、读回执或发送的能力。真正提交时让业务端核验身份、版本和许可。']
        ])}
      </figure>
      <p>${source('Anth-11/s2-2','Anth-11 的组件图')}画了五个框，工具和资源在同一框。紧接着的接口表把它们分成两行，合计六类。上面按这张表分工，业务表和发送前的检查是我们为 T7 加的。</p>
      <details class="ho-notebook ho-reference">
        <summary>对照原图，看会话日志能保证什么</summary>
        <p>附件 01 的顶框把 Tools 和 Resources 放在一起。附件 02 中，Session 行右列要求能按序读取、支持幂等追加，列举的实现包括内存数组。</p>
        <img loading="lazy" width="1080" height="1080" src="local-media/Anth-11/11-00.webp" alt="组件关系图。会话、工具与资源、沙箱、编排连接到中间的控制循环。">
        <img loading="lazy" width="1640" height="1596" src="local-media/Anth-11/11-01.webp" alt="组件接口表。会话、编排、控制循环、沙箱、资源和工具各占一行。Session 要求 idempotent appends，示例有 Postgres、SQLite、内存数组。">
        <p>若只存在内存数组里，哪怕同一事件追加两次只记一条，也不能保证进程退出后还读得回来。即使日志持久保存，它也无法替短信渠道去重。${source('Anth-11/s3-2','打开原文图表区，放大附件 02')}</p>
      </details>
      <p>2026 年 4 月，Anthropic 描述了用 <code>wake</code> 唤起新循环，再用 <code>getSession</code> 取回日志。容器可以等到工具需要时再开。其系统报告首个 Token 的延迟中位数约降 60%，第 95 百分位降逾 90%。如果第一步就要启动容器查物流，读者仍可能等一样久。今天选型，我还会计时到第一条有效订单证据出现。</p>
      <p class="ft-source">见 ${source('Anth-11/s2-3','Anth-11 的故障恢复')}与${source('Anth-11/s2-6','首个 Token 的口径')}。可对照 ${source('Anth-01/s2-1','预设工作流与自主路径')}、${source('Goog-02/s2-3','编排与 Harness 的分工')}及${original(1,'工程 §1.1')}。</p>
      <details class="ho-notebook">
        <summary>换成另一套平台，交接条上还缺什么？</summary>
        <p>${source('Goog-06/s2-5','Google 的 Agent Compute Engine')}能挂起和恢复计算环境。${source('Goog-06/s2-6','临时层、共享卷和持久工作区')}各有寿命。恢复一份文件，不会替订单刷新版本。原文还提醒，在 Gemini 的规模下，磁盘挂载槽可能先于 CPU 用尽。</p>
        <p>${source('OAI-04/s2-3','Responses API 归档示例')}里，托管工具可由平台调度，自定义工具把控制权交还客户端。${source('OAI-04/s2-5','容器里的 SQLite')}可以替大表减轻上下文压力。该文没有给本例的短信重试提供幂等协议。</p>
        <p>批量处理可从 <code>codex exec</code> 起步，应用要启动和恢复任务可接 SDK，要双向事件与审批可接 app-server。${source('OAI-07/s2-4','Relay 示例')}把改签工具留给应用，改签前请人确认。即便像 ${source('OAI-12/s2-1','Agents API 归档方案')}那样托管循环、自选计算环境，应用仍要说明怎样核对租户、审批冲突和外部效果。</p>
        <p>别把高权限凭据和临时脚本一起复制给接班者。${source('Anth-11/s2-4','Anth-11')}分别借助仓库的远端配置和保管凭据的 MCP 代理。保存的是可追踪的引用，能否再次使用应由受控端判断。</p>
      </details>
    </section>
    <section id="handoff-shift">
      <h2>换了人，旧进程却醒了</h2>
      <p>再取第 05 行的独立副本。第 7 任刚读完许可就失去联系。新进程一接管，当值代号升到 8。假如第 7 任拿着缓存里的旧许可回来，只让数据库拒绝它的更新，能挡住那条短信吗？</p>
      <p class="ft-note">自己排一次先后。旧进程只尝试递交一次。左边只在写回时查当值代号和授权，右边还在认领时查。渠道只处理实际送出的请求。无论哪边，事后核账的人都可以照实补记，不能替主管批准发送。</p>
      ${group('shift',shiftView(s))}
      <p>先换班再出门，和先出门再换班，只有一个相邻步骤调了位置。防线应设在<strong>取得执行权的那一次写入</strong>。只有当前代号、授权、订单版本和待发状态仍匹配，才可原子认领。把检查和认领拆开，两个动作之间就还能插进一次换班。</p>
      <p>这里把认领与交给渠道画成同一步，便于观察边界。真实的本地事务无法包住外部网络。已经离开出口的请求，要靠仍有效的渠道去重、原单查询和对账。撤销在核验授权的出口才能挡住后来的旧请求。已经出门的请求收不回来，已经写回的凭证也要保留。</p>
      <h3>单写者解决了其中哪一半？</h3>
      <p>${source('DS-12/s2-4','DeepSeek 原型的 Store 与 Effects')}使用目录锁保护单份 SQLite。命令在事务内登记待办，提交后才执行。同类同键的等待项还能替换载荷。若把这条语义照搬到已批准的短信上，F2 就可能借 F1 的许可出门。我们把发件内容也固定下来。</p>
      <p class="ft-source">对读 ${source('DS-07/s2-6','DS-07 恢复委托前的重验')}与${original(3,'工程 §1.3')}。DS-07 与 DS-12 来自原型快照 8c32a9dc。这里的当值代号、撤销时机和出口检查是工单案例的设计，不能当成原型的生产保证。</p>
    </section>
    <section id="handoff-replay">
      <h2>16:24 取回的凭证，能放进 16:20 的回放吗？</h2>
      <p>再看一份独立记录。轮次中断，日志补上了 <code>turn/end</code>。后台作业 W2 还没留下结算记录。把事故发生当时和今天接班时的两份资料摊开。先挑一份你觉得最有用的补证。</p>
      ${group('replay',replayView(s.replay))}
      <p>在这里，能查到某份材料也不代表当事人一定看过它。要解释当时的决定，还得查实际发给模型的输入。固定模型、工具、指令版本、检索范围、返回快照和每步预算，断开真实写入。不能保留的个人资料用同结构合成样本替代，并注明复现不了什么。恢复则要重新读取今天的事实和权限。</p>
      <p>${source('DS-19/s2-4','DSH 手册')}把写过的事件和当前模型看到的消息分开。JSONL 格式迁移保留原代文件，压缩可以让新消息遮住一段旧内容。要知道实际遮住了什么，应读 <code>shadowedSeqs</code>，不能只拿首尾序号做减法。业务回执也不能从新摘要里猜出来。</p>
      <p>手册的另一条边界在时间上。<code>job/settled</code> 可以晚于 <code>turn/end</code>。缺了结算就继续订阅或查持久历史，不能替作业编造结束时间。反过来，即使作业已经结算，也要查它完成的究竟是哪件事。</p>
      <p class="ft-source">查 ${source('DS-19/handbook','DSH 中文手册目录')}。作业结算见 jobs 第 27–31 行，格式迁移见 persistence 第 202 行，会话替换见 session 第 339、430 行，遮蔽集合见 compaction 第 44–70 行。另见${original(4,'工程 §1.4 的重放边界')}。</p>
      <h3>中断后，谁应该继续？</h3>
      <p>${source('OAI-06/s5','Symphony 的 SPEC §7.4')}允许从工单系统和工作区恢复调度。再按${source('OAI-06/s2-6','活动工单的对账规则')}停止已经不合格的执行。找回一个值得做的任务，与证明一次写入已成功是两个问题。</p>
      <p>${source('DS-08/s2-7','DS-08 的 Restart')}让运行中的委托换一次执行尝试，先查目录、Git 和远端。等待、就绪、阻塞和失败的尝试没有新输入一般留在原处。${source('MiniMax/s2-4','MiniMax 报告 §4.1 第 22 页')}则用交付水位补报未交付的完成结果，中断轮次按失败报告一次，不默默重跑。这里的「一次」修饰的是汇报。</p>
      <p>把这几种办法放回同一张工单。新进程可以续查物流，界面可以如实报告本轮中断，短信仍可以保持「结果未知」。只有查到可信的原单，或在冻结前核实仍可安全重试的全部条件，发送处理才有新的依据。</p>
      <p class="ft-source">对照${original(5,'工程 §1.5 的恢复层次')}及<a href="#learn/0/5/sec-5-3">全景 §5.3</a>。这里只比较归档材料能证明的能力，实际接入还要核对所用版本和渠道协议。</p>
    </section>
    <section id="handoff-print">
      <h2>换个现场，一幅版画限印一张</h2>
      <p>南馆已经批准第 2 版校样，只委托印一张。电脑在向印厂交单时重启。校样归档成功，取回文件不触发印刷。馆里规定，若厂方最终确认未生效且没有在途，停用旧单并重新请批。</p>
      <p class="ft-note">这是另一项模拟委托。你要让没见过现场的人凭两份材料知道怎么接班。</p>
      ${group('print',printView(s.print))}
    </section>`
  }

  function mount(host){
    const s=fresh()
    const renderers={run:()=>handoff(s),shift:()=>shiftView(s),replay:()=>replayView(s.replay),print:()=>printView(s.print)}
    const attr=(name,key)=>`[data-ho${name}="${key}"]`
    function paint(node,notice,next){
      const pane=node.closest('[data-ho-section]')
      const kind=pane.dataset.hoSection
      const body=pane.querySelector('.ho-body')
      const previous=node.dataset.ho
      featurePages.redraw(body,renderers[kind](),node)
      if(!body.contains(node)){
        const target=(next&&body.querySelector(next))||(previous&&body.querySelector(attr('',previous)))||body.querySelector('button,select')
        if(target){
          target.focus({preventScroll:true})
          const box=target.getBoundingClientRect()
          if(box.height&&(box.bottom>window.innerHeight-8||box.top<100))target.scrollIntoView({block:'center'})
        }
      }
      pane.querySelector('.ho-voice').textContent=notice
    }
    host.addEventListener('change',event=>{
      const node=event.target.closest('select[data-ho-pick]')
      if(!node||!host.contains(node))return
      const key=node.dataset.hoPick,value=node.value
      if(!node.selectedOptions.length)return
      if(key==='cut'||key==='ctx'){
        const r=s.run
        if(value===r[key])return
        const cut=key==='cut'?value:r.cut
        const ctx=key==='ctx'?value:available(cut).includes(r.ctx)?r.ctx:'same'
        if(!cuts.some(([id])=>id===cut)||!available(cut).includes(ctx))return
        nextRun(s,cut,ctx)
        paint(node,`已打开第 ${cut} 行的新副本。${contexts[ctx][1]}`)
      }else if(key==='clock'&&cutoffs.some(([id])=>id===value)){
        s.replay.clock=value
        s.replay.compare=false
        s.replay.tip='截止时刻已改，保留你选的凭据。'
        paint(node,s.replay.tip)
      }else if((key==='instruction'||key==='letter')&&s.print[key]!==value){
        if(!(key==='letter'?letters:printActions).some(([id])=>id===value))return
        s.print[key]=value
        s.print.tip=''
        paint(node,'')
      }
    })
    host.addEventListener('click',event=>{
      const b=event.target.closest('button[data-ho]')
      if(!b||!host.contains(b))return
      const key=b.dataset.ho,section=b.closest('[data-ho-section]').dataset.hoSection
      let next='',message=''
      if(section==='run'){
        if(key==='clear'||key==='fresh'){
          if(key==='clear'){s.run=newRun();s.history=[]}
          else nextRun(s,s.run.cut,s.run.ctx)
          next=attr('-pick','cut')
          message=key==='clear'?'已恢复第 06 行，清空交班对照。':'已另开一份相同条件的快照。上一份记录留在下方。'
        }else if(act(s.run,key)){
          message=s.run.note
          if(!runActions(s.run).some(([id])=>id===key))next='.ho-options button'
        }else return
      }else if(section==='shift'){
        if(key==='reset-shift'||key==='again'){
          s.prior=key==='again'?shiftRecord(s.shift):''
          s.shift=newShift()
          message=key==='again'?'上一份结果已留存。重新从第 7 任当值开始。':'已清除两份记录。重新从第 7 任当值开始。'
          next='.ho-options button'
        }else if(permitted(s.shift).includes(key)){
          s.shift.events.push(key)
          message=shiftAt(s.shift.events).ruling
          next='.ho-options button'
        }else return
      }else if(section==='replay'){
        if(key==='reset-replay'){
          s.replay=replayState()
          message='回到取证前。'
          next='.ho-options button'
        }else if(replay(s.replay,key)){
          message=s.replay.compare?compareReplay(s.replay).summary:s.replay.tip
          if(Object.hasOwn(lateRecords,key))next=attr('','pick-'+key)
        }else return
      }else if(section==='print'){
        const p=s.print,phase=p.phase
        if(key==='reset-print'){
          s.print=newPrint()
          message='回到印刷委托第一班。'
          next='.ho-proofs button'
        }else if(printStep(p,key)){
          message=p.tip||`已夹入 ${p.marks.length} 张凭据。`
          if(phase!==p.phase)next=p.phase===2?attr('-pick','letter'):'.ho-proofs button'
          else if(p.closed)next=attr('','reopen')
        }else return
      }else return
      paint(b,message,next)
    })
  }
  window.studyFeatures['2-1']={title:'只剩一张交班条，还能再发吗？',menu,render,mount}
})()
