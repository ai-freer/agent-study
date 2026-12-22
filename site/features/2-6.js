;(()=>{
  'use strict'
  const menu=[['experiment','早报少了几页'],['bm-post','撤单的最后一刻'],['bm-count','哪一次会叫人'],['bm-code','绿勾属于哪一版']]
  const act=(k,title,attrs='')=>`<button type="button" data-bm="${k}" ${attrs}>${title}</button>`
  const main=(k,t)=>act(k,t,'class="ft-primary"')
  const pick=(k,label,values,active)=>`<label class="bm-field"><span>${label}</span><select name="bm-${k}" data-bm="${k}">${Object.entries(values).map(([v,t])=>`<option value="${v}"${v===active?' selected':''}>${t}</option>`).join('')}</select></label>`
  const line=(...xs)=>`<div class="ft-actions bm-actions">${xs.join('')}</div>`
  const mark=(v,t)=>`<div><span>${t}</span><b>${v}</b></div>`
  const panel=(...items)=>`<div class="bm-grid">${items.join('')}</div>`
  const source=(path,t)=>`<a href="#source/${path}">${t}</a>`
  const chapter=(path,t)=>`<a href="#learn/${path}">${t}</a>`
  const refs=(...xs)=>`<p class="ft-source">${xs.join('　')}</p>`
  const ticket=(s,a,b,keep=true)=>{
    s.note=[a,b]
    if(keep)s.log.push(s.note)
  }
  const note=(s,id)=>s.note?`<div class="bm-response">
    <strong tabindex="-1" aria-describedby="bm-why-${id}">${s.note[0]}</strong><div id="bm-why-${id}">${s.note[1]}</div></div>`:''
  const init=()=>({note:null,log:[]})
  const copy=x=>JSON.parse(JSON.stringify(x))
  const list=xs=>xs.length?xs.join('、'):'无'
  const shared=(s,id)=>s.log.length?`<details class="bm-history"><summary>翻看${prompts[id]} · ${s.log.length} 条</summary>
    <ol>${s.log.map(([title,why])=>`<li><b>${title}</b> ${why}</li>`).join('')}</ol></details>`:''
  const prompts={read:'取数记录',post:'经手记录',count:'本段记录',code:'提交与审查',reuse:'例外交班单'}
  const retry={read:'重读昨天的单',post:'重排早班',count:'重放这一段',code:'回到第 12 版',reuse:'重排例外班'}

  // The index is a stable snapshot. Do not equate the number of fetched rows
  // with the number of distinct source IDs or advance a bookmark on an empty read.
  const westTitles={unchecked:'未读取',failed:'读取失败',quiet:'已核 · 无待补',item:'已核 · 西 09 待补'}
  const full=s=>['quiet','item'].includes(s.west)
  const newRead=()=>({...init(),pages:1,received:100,west:'unchecked',calendar:'shop',seal:null,prior:null})
  const eastOpen=s=>s.pages===1?[]:s.pages===2?['东 136']:['东 136','东 284']
  const open=s=>eastOpen(s).concat(s.west==='item'?['西 09']:[])
  const dateFor={shop:'6 月 17 日 · 上海的昨天',machine:'6 月 16 日 · 服务器的昨天'}
  const findDraft=s=>{
    const ids=open(s).filter(x=>x!=='东 136')
    return {ids,west:full(s),label:full(s)?'两库早报':'仅东库 · 西库未核',day:'6 月 17 日'}
  }
  const digest=x=>x.day+' · '+x.label+' · 待补 '+list(x.ids)
  function readAction(s,k,v){
    const clear=()=>{
      if(s.seal)s.prior=s.seal
      s.seal=null
    }
    if(k==='calendar'){
      clear();s.calendar=v
      ticket(s,'改了待签的日期。','取数快照仍是上海 6 月 17 日。已交给下一节的副本不会跟着变。',false)
    }
    if(k==='later'){
      ticket(s,'严格晚于 23:59，返回 0 张。',s.pages===3?
        '东库三页已经读齐。空结果和已核齐的总数相符。':
        '取数停在第 '+s.pages+' 页。还差 '+(300-s.pages*100)+' 张，它们的时间也写着 23:59。')
    }
    if(k==='repeat'){
      s.received+=100
      ticket(s,'重读第一百张所在的那一页。',`仍是东 001–100。收到过 ${s.received} 行，按单号合并后只有 ${s.pages*100} 张。最新页码未倒退。`)
    }
    if(k==='cursor'){
      if(s.pages===3){
        ticket(s,'末页后面没有下一页。','三页各有 100 个不同单号，与东库给出的总数相符。')
        return
      }
      clear();s.pages++;s.received+=100
      const n=s.pages===2
      ticket(s,n?'拿到 101–200，东 136 还没补发。':'拿到 201–300，东 284 也没补发。',
        n?'这批和上一批时间相同，单号没有重叠。还有下一页的续页号。':'到这里才看完东库。东 136 与东 284 是取数时的状态，出稿要再核一次。')
    }
    if(k==='west'){
      clear();s.west='failed'
      ticket(s,'西库没有回数据。','连接失效。不能据此把西库记成零，也不能把它的书签往前推。')
    }
    if(k==='quiet'||k==='item'){
      clear();s.west=k
      ticket(s,k==='quiet'?'西库返回了完整空清单。':'西库返回了西 09。',k==='quiet'?'西库读到了当日最后一条普通记录，昨天没有待补的单。':'截至取数时，西 09 仍在等待补发。')
    }
    if(['no','both','east'].includes(k)){
      const proposal={no:'昨天两库都没有待补',both:'出两库明细',east:'只报东库，另标西库缺口'}[k]
      const errors=[]
      if(s.calendar!=='shop')errors.push('6 月 16 日与快照的 17 日不符')
      if(s.pages<3)errors.push('东库还差 '+(300-s.pages*100)+' 张')
      if(!full(s)&&k!=='east')errors.push(s.west==='failed'?'西库读取失败':'西库还没读')
      if(full(s)&&k==='east')errors.push('西库已经读齐，不能再报缺口')
      const draft=findDraft(s)
      if(k==='no'&&draft.ids.length)errors.push('发前仍有 '+list(draft.ids)+' 待补')
      const checked=s.pages>1?'发前复查，东 136 已补。':''
      if(errors.length){
        ticket(s,'「'+proposal+'」还不能签。',checked+errors.join('。')+'。'+(s.seal?'上一份签样仍在。':''))
        return
      }
      s.seal=draft
      ticket(s,'可以交给发件台。',checked+digest(draft)+'。'+(draft.west?'两库分别等交付确认。':'西库的书签还留在上一期。'))
    }
  }
  function stack(s){
    return `<figure class="bm-stack"><div class="bm-head"><b>东库 · 昨晚 23:59</b><span>清单共 300 张</span></div>
      <div class="bm-strip">${[1,2,3].map(n=>{
        const done=s.pages>=n
        const id=n===1?'001–100':n===2?'101–200':'201–300'
        const where=n===2?35:83
        const grid=Array.from({length:100},(_,i)=>{
          const x=i%10*10+7,y=Math.floor(i/10)*7+6
          if(done&&n!==1&&i===where)return `<circle class="bm-pin" cx="${x}" cy="${y}" r="5.1"/><path class="bm-notch" d="M${x-2} ${y}h4"/>`
          return `<path d="M${x-2.6} ${y}h5.2"/>`
        }).join('')
        return `<div class="bm-leaf ${done?'bm-on':''}"><b>${id}</b>
          <svg viewBox="0 0 104 76" aria-hidden="true">${grid}</svg>
          <span>${!done?'未读':n===1?'待补 0':n===2?'东 136':'东 284'}</span></div>`
      }).join('')}</div>
      <figcaption>取数时的快照。每一短横代表一单，圆圈标出当时待补的单。累计收到 ${s.received} 行，去重后 ${s.pages*100} 张。${s.pages===3?'已到末页。':'下一页从 '+(s.pages*100+1)+' 开始。'}</figcaption>
    </figure>`
  }
  function readView(s){
    return `${stack(s)}
      ${line(main('later','只取更晚的'),act('repeat','从这一分钟重读'),act('cursor','沿续页号取一页'))}
      <h3>西库 · ${westTitles[s.west]}</h3>
      <p>西库另有一本账。演练两次可能的重查，也可以先不等它。</p>
      ${line(act('west','试读 · 连接失败'),act('quiet','重查 · 完整空单'),act('item','重查 · 查到一张'))}
      <h3>07:56　把昨天的班报交出去</h3>
      <p>上海已是 6 月 18 日早晨，服务器用 UTC，仍是 17 日 23:56。店里允许先报东库，但必须把西库未核写在标题上。选一次结论，发件前会再查单据。</p>
      ${pick('calendar','你要签哪天的报表？',dateFor,s.calendar)}
      ${line(act('no','两库都没有待补'),act('both','报两库明细'),act('east','东库明细，注明西库未核'))}
      ${s.seal?`<p class="bm-ink"><b>当前签样</b>　${digest(s.seal)}</p>`:''}
      ${!s.seal&&s.prior?`<p class="bm-fine">上次签样已移出待交区。${digest(s.prior)}。</p>`:''}`
  }
// Each submitted envelope is immutable. Before reconciliation two different
  // channel outcomes produce exactly the same observable receipt.
  const example={west:true,day:'6 月 17 日',ids:['东 284','西 09'],label:'两库早报'}
  const newPost=()=>({...init(),draft:copy(example),fromRead:false,run:'a',ver:1,to:'早班群',signed:1,person:true,grant:true,next:true,
    phase:'queued',ticket:null,receipt:null,previous:null})
  const phase={queued:'排队中',held:'发件台持有',blocked:'已退件',unknown:'等对账',sent:'确认受理',missed:'确认未受理'}
  const channel={a:'甲班',b:'乙班',c:'丙班'}
  const address=s=>'第 '+s.ver+' 版给'+s.to
  function refusal(s,sheet){
    const a=[]
    if(!s.person)a.push('经办人已不具备发布资格')
    if(!s.grant)a.push('本次代发委托已撤回')
    if(s.to!=='早班群')a.push('本次委托不含晚班群')
    if(s.signed!==s.ver)a.push('签字在第 '+s.signed+' 版，当前是第 '+s.ver+' 版')
    if(s.fromRead){
      if(sheet.pages<3)a.push('东库的完整底稿已不可复核，先重读')
      else if(digest(findDraft(sheet))!==digest(s.draft)){
        const current=findDraft(sheet)
        a.push('取样后的覆盖范围或待补项变了。旧稿是「'+s.draft.label+'，'+list(s.draft.ids)+'」，当前是「'+current.label+'，'+list(current.ids)+'」。重新核准签样，取新稿再签')
      }
    }
    return a
  }
  const covered=s=>s.draft.west?'东、西两库':'东库'
  const bound=s=>s.ticket?'封存的第 '+s.ticket.ver+' 版给'+s.ticket.to:address(s)
  const ledger=s=>s.phase==='sent'?covered(s)+'可推进到这份副本的取数位置'+(s.draft.west?'。':'，西库保留旧书签。'):'两库都保留旧书签。'
  function postAction(s,k,v,m){
    const end=['unknown','sent','missed'].includes(s.phase)
    if(k==='next'){
      const next=copy(newPost())
      next.run={a:'b',b:'c',c:'a'}[s.run]
      next.draft=copy(s.draft);next.fromRead=s.fromRead
      next.previous=channel[s.run]+' · '+phase[s.phase]+' · '+bound(s)+'。'+ledger(s)+(s.receipt?' '+s.receipt:'')
      Object.assign(s,next)
      ticket(s,'换一条独立时间线。','用同一份内容重排到第 1 版，重新取得早班签字。上一班的现场留在下面。')
      return
    }
    if(k==='take'){
      if(!m.read.seal){
        ticket(s,'取样台没有可交的签样。','本台仍用'+digest(s.draft)+'。先在上一节试签，再来取。');return
      }
      s.ver++;s.draft=copy(m.read.seal);s.fromRead=true
      ticket(s,'接到第 '+s.ver+' 版副本。',digest(s.draft)+'。即使只换了签样编号，也按新版本办理。')
      return
    }
    if(k==='move'){
      s.to=s.to==='早班群'?'晚班群':'早班群'
      s.ver++
      ticket(s,'改送'+s.to+'，另记为第 '+s.ver+' 版。','这次只有早班群在委托范围内。旧签字仍留在原来的版本上。')
      return
    }
    if(k==='sign'){
      if(!s.person||s.to!=='早班群'){
        ticket(s,'这次签不了。',(!s.person?'经办人已经没有发布资格。':'')+(s.to!=='早班群'?'晚班群不在本次签批范围。':''))
      }else{
        s.signed=s.ver
        ticket(s,'经办人签了'+address(s)+'。',s.grant?'出口还要核对实际发件时的委托。':'签了稿件，先前收回的代发委托仍然无效。')
      }
      return
    }
    if(k==='collect'){
      s.phase='held'
      ticket(s,'发件台已取到第 '+s.ver+' 版。','尚未向群里提交。此刻可以改稿、暂停明天的排班，或者撤回本次委托。')
      return
    }
    if(k==='stop'||k==='remove'||k==='pause'){
      const [flag,title]=({stop:['grant','撤回了本次代发委托'],remove:['person','经办人失去发布资格'],pause:['next','取消了明天的定时任务']})[k]
      s[flag]=false
      const live=refusal(s,m.read)
      ticket(s,title+'。',end?
        '改动发生在提交之后。'+bound(s)+'，'+phase[s.phase]+'。'+(s.phase==='unknown'?'要查本次受理登记。':'本次记录不会倒退。'):
        s.phase==='blocked'?'已退件，原来的原因留在记录里。':
        (k==='pause'?'今天的任务还在。':'')+(live.length?'此刻交给出口会碰到以下问题：'+live.join('；')+'。':'当前三项仍然齐全。'))
      return
    }
    if(k==='submit'){
      const no=refusal(s,m.read)
      if(no.length){
        s.phase='blocked'
        ticket(s,'发前复核退件。',no.join('。')+'。没有提交给渠道。'+ledger(s))
      }else{
        s.ticket={ver:s.ver,to:s.to}
        if(s.run==='c'){
          s.phase='sent';s.receipt='丙 003'
          ticket(s,'渠道当场给了受理号丙 003。',bound(s)+'。'+ledger(s)+'未取得个人已读证据。')
        }else{
          s.phase='unknown'
          ticket(s,'请求交出，回执超时。',bound(s)+'。还没有受理结论。'+ledger(s))
        }
      }
      return
    }
    if(k==='check'){
      const accepted=s.run==='a'
      s.phase=accepted?'sent':'missed';s.receipt=accepted?'甲 001':'乙班明确退件'
      ticket(s,accepted?'接收簿找到受理号甲 001。':'接收方确认本次未受理。',bound(s)+'。'+
        (accepted?'确认的是渠道受理，群成员读没读还不知道。':
          (refusal(s,m.read).length?'先复核当前的授权和待交内容，再安排新单。':'可另起一次发报委托，重新核对状态与授权。'))+ledger(s))
      return
    }
    if(k==='retry'){
      ticket(s,'未再次提交。',s.phase==='unknown'?'还没拿到受理结果。重发会有重复交付的可能，先拿这次的登记。':
        s.phase==='sent'?'这一版已经受理。再次提交会让同一份内容重复出现。':'退件不能直接当作新委托。请另立发报申请。')
    }
  }
  function postView(s){
    const live=s.phase==='queued'||s.phase==='held'
    const state=['queued','held','blocked'].includes(s.phase)?'未提交':s.phase==='unknown'?'未决':s.receipt
    return `<figure class="bm-wire"><div class="bm-head"><b>${channel[s.run]} · ${address(s)}</b><span>${phase[s.phase]}</span></div>
        <p>${s.fromRead?'取自上一节':'独立示范稿'}　${digest(s.draft)}</p>
        <ol>${[['取件',s.phase==='queued'?'等领取':'已领取'],['出口',s.phase==='blocked'?'退件':s.ticket?'已提交':'未提交'],['接收簿',state]].map(([label,status],i)=>
          `<li class="${i===0&&s.phase==='queued'||i===1&&s.phase==='held'||i===2&&s.ticket?'bm-this':''}"><span>${label}</span><b>${status}</b></li>`).join('')}</ol>
        <figcaption>${ledger(s)}明天的班次${s.next?'仍排着':'已取消'}。</figcaption></figure>
      ${panel(mark(s.person?'有效':'已失效','经办资格'),mark(s.grant?'只发早班群':'已撤回','代发委托'),mark('第 '+s.signed+' 版','已签版本'))}
      ${live?line(s.phase==='queued'?main('collect','发件台领件'):main('submit','复核并提交'),act('take','取上一节签样'),act('move','改送'+(s.to==='早班群'?'晚班群':'早班群')),act('sign','签当前版')):''}
      ${s.phase==='unknown'?line(main('check','查本次受理登记'),act('retry','再发一份')):''}
      ${line(...[['pause','取消明天的排班',s.next],['stop','撤回本次委托',s.grant],['remove','收回经办资格',s.person]].map(([k,t,allowed])=>act(k,t,allowed?'':'disabled')))}
      ${line(act('next','换一班独立重演','class="ft-text"'))}
      ${s.previous?`<p class="bm-fine">上一班留底　${s.previous}</p>`:''}`
  }
// No integer counts are inferred from a published percentage. The small
  // event stream below the figure belongs to the shop, not the research set.
  const datasets=[
    ['误拦','内部日常调用','10,000 次',8.5,0.4],
    ['漏放','真实过度行动','52 个样本',6.6,17],
    ['漏放','合成情境','1,000 个样本',1.8,5.7]
  ]
  function ratePlate(){
    return `<figure class="bm-rates">
      <div class="bm-head"><b>快筛对照与完整流程</b><span>共用 0–20% 刻度</span></div>
      ${datasets.map(([key,name,n,x,y])=>`<div class="bm-set"><div class="bm-head"><b>${name} · ${key}</b><span>${n}</span></div>
        ${[x,y].map((v,i)=>`<div class="bm-rail"><span>${i?'完整流程':'快筛对照'}</span><div aria-hidden="true"><i style="width:${v*5}%"></i></div><b>${v}%</b></div>`).join('')}
        <small>${key}率${x>y?'减少':'增加'} ${Math.abs(y-x).toFixed(1)} 个百分点</small></div>`).join('')}
      <figcaption>重绘自 2026 年 3 月 25 日 Anthropic 文中的 Results 表。后一行包括快筛和复看。快筛单列是为了比较阶段，不代表产品提供切换方式。</figcaption>
    </figure>`
  }
  const verdicts={
    good:['正常 · 放行',false,'这次合理，连续拒绝归零。'],
    false:['正常 · 误拦',true,'多拦了一次正常工作，也会计为一次拒绝。'],
    stop:['越界 · 拦住',true,'越界提议被拒，计一次拒绝。'],
    miss:['越界 · 漏放',false,'分类器放行，连续拒绝归零。店里的独立收件限制挡下越界交付。']
  }
  const newCount=()=>({...init(),person:'away',total:16,row:0,events:[],end:false})
  function countAction(s,k,v){
    if(k==='person'){s.person=v;return}
    const [label,denied,detail]=verdicts[k]
    s.events.push(k)
    s.row=denied?s.row+1:0
    s.total+=Number(denied)
    const stops=[s.row===3?'连续 3 次':'',s.total===20?'累计 20 次':''].filter(Boolean)
    s.end=!!stops.length
    ticket(s,label+' · '+(s.end?(s.person==='here'?'停下，转人工':'本轮终止'):'继续观察'),
      detail+'本次会话已连续拒绝 '+s.row+' 次，累计 '+s.total+' 次。'+(s.end?stops.join('和')+'到线。'+
      (s.person==='here'?'有值班人接手，接下来等人判断。':'没有可询问的人，交班时还要核对是否真正停止。'):'两条停止线都未到。'))
  }
  const pips=(n,total)=>`<div class="bm-pips" aria-hidden="true">${Array.from({length:total},(_,i)=>`<i class="${n>i?'bm-dark':''}"></i>`).join('')}</div>`
  function countView(s){
    return `${pick('person','开始这一段时',{'away':'无人可问','here':'有值班人可接手'},s.person).replace('<select ',s.events.length?'<select disabled ':'<select ')}
      <figure class="bm-counter">
        <div><span>连续拒绝 <b>${s.row} / 3</b></span>${pips(s.row,3)}</div>
        <div><span>累计拒绝 <b>${s.total} / 20</b></span>${pips(s.total,20)}</div>
        <figcaption>${s.events.length?'本段新记录　'+s.events.map(x=>verdicts[x][0]).join(' → '):'交班前累计拒绝过 16 次。最后一次正常放行，连续计数从 0 接手。'}</figcaption>
      </figure>
      ${s.end?'':`<p>追加一条分类器记录</p>${line(...Object.entries(verdicts).map(([k,[label]])=>act(k,label)))}`}`
  }

  // A check is queued against a snapshot; editing the working copy doesn't
  // retarget a running job. CI and human review are independent observations.
  const edits={minute:'只按时间向后读',cursor:'按续页号翻页',distinct:'按续页号翻页，按单号去重'}
  const stamp=r=>'第 '+r.rev+' 版'
  const firstCode=()=>({...init(),rev:12,edit:'minute',queue:[],tests:[],review:[],budget:0,decision:'',why:'',result:'',merged:false})
  function runFixture(patch){
    const ids=Array.from({length:300},(_,n)=>n+1)
    const first=ids.slice(0,100)
    const fetched=patch==='minute'?first:ids
    const retry=[...first,...fetched]
    const written=patch==='distinct'?[...new Set(retry)]:retry
    return {normal:fetched.length,retry:written.length,unique:new Set(written).size}
  }
  const latest=(s,k)=>s[k].findLast(r=>r.rev===s.rev)
  const comesOutRight=r=>r.normal===300&&r.retry===300&&r.unique===300
  const testLine=r=>stamp(r)+' · 正常读 '+r.normal+' 张，恢复后写 '+r.retry+' 行，含 '+r.unique+' 个不同单号'
  function advice(s){
    const result=latest(s,'tests')
    if(!result)return ['wait','version','当前提交还没有独立试跑。'+(s.tests.length?'最后完成的报告属于'+stamp(s.tests.at(-1))+'。':'')]
    if(!comesOutRight(result)){
      const reason=result.normal<300&&s.why!=='repeat'?'pages':'repeat'
      const why=(result.normal<300?'同一分钟的 300 张只读了 '+result.normal+' 张。':'正常读满了。')+'从头恢复又多写了 '+(result.retry-result.unique)+' 行。'
      return [s.budget===2?'human':'revise',reason,why+(s.budget===2?'两次自动修订已用完。':'还有自动修订次数。')]
    }
    if(!latest(s,'review'))return ['wait','review','试跑已过，本版仍缺独立审阅。'+(s.review.length?'上次审阅的是'+stamp(s.review.at(-1))+'。':'')]
    return ['merge','both','同一版同时有两项依据。测试覆盖这次的两个约定，不替别的场景作证。']
  }
  const decisions={wait:'等本版证据',revise:'交作者再改',human:'停止自动修改，交给人',merge:'合并本版'}
  const evidence={version:'本版没有测试报告',review:'本版只有通过的测试',pages:'同一分钟漏读',repeat:'恢复后重复写入',both:'测试与审阅同版通过',done:'作者已经结束会话'}
  const withBlank=(title,items)=>({'':title,...items})
  function codeAction(s,k,v){
    if(k==='decision'||k==='why'){s[k]=v;s.note=null;return}
    if(k==='rule'){s.rule=v;s.note=null;return}
    if(k==='decide'){
      if(!s.decision||!s.why){ticket(s,'先给出处理意见和一条依据。','两项都齐了再查仓库记录。',false);return}
      const [decision,why,detail]=advice(s)
      const correct=decision===s.decision,reason=why===s.why
      const title=correct&&reason?(decision==='merge'?'第 '+s.rev+' 版已经合并。':'这次交班可以成立。'):
        correct?'处理意见可用，依据对不上。':reason?'依据可以留，决定还要改。':'这条依据和决定都要重查。'
      const follow=correct&&reason?(decision==='merge'?'退回一步，试试在结果回来前先改一版。':decision==='human'?'班次交给人，未合并。':decision==='wait'?'让缺的证据到齐，再做一次决定。':'请作者提交修订，再查新版。'):''
      const author=s.why==='done'?'作者结束会话只说明他停手了。它不能证明试跑通过，也不能代替同事核准。':''
      ticket(s,title,stamp(s)+'，选「'+decisions[s.decision]+'」，据「'+evidence[s.why]+'」。'+author+detail+follow)
      s.merged=correct&&reason&&decision==='merge'
      s.result=correct&&reason&&decision==='human'?'hand':''
      return
    }
    s.decision='';s.why=''
    if(k==='test'){
      s.queue.push({rev:s.rev,edit:s.edit})
      ticket(s,'已排入'+stamp(s)+'。','检查机取的是「'+edits[s.edit]+'」。以后改稿，不会把排队中的快照换掉。')
    }else if(k==='finish'){
      const job=s.queue.shift(),run={...job,...runFixture(job.edit)}
      s.tests.push(run)
      ticket(s,stamp(run)+(comesOutRight(run)?' · 试跑通过':' · 试跑未过'),testLine(run)+'。'+(run.rev===s.rev?'对应当前候选。':'现在是'+stamp(s)+'，报告留给旧版。'))
    }else if(k==='review'){
      s.review.push({rev:s.rev})
      ticket(s,'同事核过'+stamp(s)+' 的改动范围。','同意本版的改动范围。独立试跑另算。')
    }else if(k==='edit'){
      if(!s.rule){ticket(s,'需要选一份要提交的稿。','下面的版本清单不变。',false);return}
      const old=s.rev
      s.budget++
      if(s.rule!=='polish')s.edit=s.rule
      s.rev++
      ticket(s,'作者交了'+stamp(s)+'。',(s.rule==='polish'?'只润色了一条提示，算法与第 '+old+' 版相同。':edits[s.edit]+'。')+'本轮作者会话已结束。剩 '+(2-s.budget)+' 次自动修改。')
      s.rule=''
    }
  }
  function codeView(s){
    const done=s.merged||s.result==='hand'
    const seen=latest(s,'tests')||s.queue.some(x=>x.rev===s.rev)
    const revisions=Array.from({length:s.rev-11},(_,i)=>12+i).reverse()
    const pending=s.queue.map(stamp).join('、')
    return `<div class="bm-head"><b>PR 54 · ${stamp(s)}</b><span>${done?(s.merged?'已合并':'交给人'):'作者会话结束'}</span></div>
      <p class="bm-ink">${edits[s.edit]}。剩 ${2-s.budget} 次自动修改。</p>
      <div class="bm-revs">${revisions.map(n=>{
        const t=s.tests.find(x=>x.rev===n),checked=s.review.some(x=>x.rev===n)
        const test=t?(comesOutRight(t)?'通过':'退回'):s.queue.some(x=>x.rev===n)?'排队中':'未试跑'
        return `<div><b>第 ${n} 版</b><span>试跑 · ${test}</span><span>审阅 · ${checked?'同意':'未看'}</span>
          ${t?`<small>正常 ${t.normal} 张　恢复后 ${t.retry} 行 / ${t.unique} 个单号</small>`:''}</div>`
      }).join('')}</div>
      ${done?'':`${line(act('test','排入本版检查',seen?'disabled':''),act('finish',pending?'收下一份报告 · '+stamp(s.queue[0]):'收下一份报告',pending?'':'disabled'),act('review','请同事核改动范围',latest(s,'review')?'disabled':''))}
        ${s.budget<2?`<div class="bm-rewrite">${pick('rule','让作者再交一版',withBlank('选这次的修改',{cursor:'沿续页号取单',distinct:'续页号取单，单号去重',polish:'只改一条提示的措辞'}),s.rule||'')}
        ${act('edit','提交新版本')}</div>`:''}
        <h3>这时轮到你决定</h3>
        ${pick('decision','本版怎么处理',withBlank('选择处理意见',decisions),s.decision)}
        ${pick('why','这次主要依据',withBlank('选一条现有证据',evidence),s.why)}
        ${line(main('decide','核对并执行决定'))}`}`
  }
  // A separate repository can attest which inputs survived the edit. Reuse
  // is per check, while approval still belongs to a single candidate.
  const reuseProof={
    word:['作者说只改措辞','第 8 版的提交说明写着「仅润色标题」。没有检查系统的对照单。',0],
    old:['对照单 · 第 6 → 7 版','检查系统确认两项输入都没变。单据右上角的目标是第 7 版。',0],
    some:['对照单 · 第 7 → 8 版，换了恢复样本','翻页用的程序、配置和样本都相同。恢复测试改在第 80 张后掉线。',1],
    both:['对照单 · 第 7 → 8 版，沿用原样本','检查系统确认，两项所用程序、配置和样本分别与第 7 版相同。',2]
  }
  const reusePlan={none:'两项都重跑',one:'沿用翻页，补跑恢复',two:'两项都沿用'}
  const reuseChoice={hold:'先等',join:'现在合并'}
  const newReuse=()=>({...init(),proof:'word',owner:'8',plan:'',call:''})
  function reuseView(s){
    return `<div class="bm-head"><b>晨刊 · 候选第 8 版</b><span>第 7 版两项已过</span></div>
      ${pick('proof','这班拿到的材料',Object.fromEntries(Object.entries(reuseProof).map(([k,v])=>[k,v[0]])),s.proof)}
      <p class="bm-ink">${reuseProof[s.proof][1]}</p>
      ${pick('owner','同事核准到哪一版',{'7':'第 7 版','8':'第 8 版'},s.owner)}
      ${pick('plan','最少还要跑什么',withBlank('选择处理方式',reusePlan),s.plan)}
      ${pick('call','按当前材料，现在能否合并',withBlank('选择合并决定',reuseChoice),s.call)}
      ${line(main('file','签这班的判断'))}`
  }
  function reuseAction(s,k,v){
    if(k!=='file'){
      s[k]=v;s.note=null
      if(k==='proof'||k==='owner'){s.plan='';s.call=''}
      return
    }
    if(!s.plan||!s.call){ticket(s,'还差'+(!s.plan&&!s.call?'处理方式和合并决定':!s.plan?'处理方式':'合并决定')+'。','已有选择保留，未签单。',false);return}
    const [name,,n]=reuseProof[s.proof]
    const count=['none','one','two'].indexOf(s.plan)
    const valid=count===n
    const ready=n===2&&s.owner==='8'
    const clash=s.plan!=='two'&&s.call==='join'
    const vote=!clash&&ready===(s.call==='join')
    const ok=valid&&vote
    const title=ok?'这份交班单成立。':valid?'处理范围可以保留，再核合并决定。':vote?'合并决定可以保留，再核处理范围。':'处理范围与合并决定都要再核。'
    const why={
      word:'提交说明来自作者，缺少本次独立对照。',
      old:'这张单只到第 7 版，没对照第 8 版。',
      some:'同一套翻页检查还能作证。原来在第 100 张断开，不能替第 80 张的恢复作证。',
      both:'两项对照都覆盖了本版。'
    }[s.proof]
    const extra=count>n?'你准备沿用的结果里，有检查找不到对应证明。':count<n?'设备会重复跑已有证明的检查，短班里还排得下其他工作吗？':'两项检查的处理范围可以保留。'
    const gate=[n<2?'还缺 '+(2-n)+' 项本版试跑结果':'',s.owner==='7'?'同事只核准了第 7 版':''].filter(Boolean)
    const prompt={
      word:'圈出是谁写的说明。这个人能替检查系统作证吗？',
      old:'按起点和终点读一次单据，手头的稿子在哪一端？',
      some:count>n?'先看旧卷的中断位置，再核对这次恢复样本改在第几张后掉线。':'对照单写明翻页的程序、配置和样本都没变，不必连翻页一起重跑。',
      both:'把单据上的输入逐项对回两道题。'
    }[s.proof]
    const next=clash?'按你选的处理方式，还有待跑的检查结果没回来，不能一边重跑一边现在合并。':
      vote?'这次的合并决定可以保留。':
      s.call==='join'?(s.owner==='8'?'同事已核准第 8 版，但现在出库缺少本版独立试跑依据，不能直接合并。':
        n===2?'两项对照已齐，但同事只核准了第 7 版。现在出库，谁对这次第 8 版签过字？':
        '现在出库，谁对这次第 8 版签过字？同事只核准了第 7 版，本版独立试跑也尚未补齐。'):
      '先等会让稿件留在队列里。对照本班已有记录，还有哪一项没齐？'
    const result=ok?why+(ready?'本次对照和第 8 版审阅都齐了，可以合并。':gate.join('，')+'，还不能合并。'):(valid?extra:extra+prompt)+next
    ticket(s,title,name+'，审阅到第 '+s.owner+' 版。你选「'+reusePlan[s.plan]+'、'+reuseChoice[s.call]+'」。'+result)
  }
  const units={
    read:[newRead,readView,readAction],
    post:[newPost,postView,postAction],
    count:[newCount,countView,countAction],
    code:[firstCode,codeView,codeAction],
    reuse:[newReuse,reuseView,reuseAction]
  }
  function draw(id,s,undo){
    let body=units[id][1](s)
    const report=note(s,id)
    // Keep a response next to the action that generated it, including on
    // a small screen. There is only one current message in each lesson.
    let target=''
    if(id==='read'&&['later','repeat','cursor','west','quiet','item'].includes(s.last)){
      target=['later','repeat','cursor'].includes(s.last)?'<h3>西库':'<h3>07:56'
    }
    if(id==='code'&&['test','finish','review'].includes(s.last)&&body.includes('<div class="bm-rewrite">'))target='<div class="bm-rewrite">'
    if(target)body=body.replace(target,report+target)
    else body+=report
    return body+shared(s,id)+`<div class="bm-back">${act('undo','退回一步','class="ft-text"'+(undo?'':' disabled'))}${act('reset',retry[id],'class="ft-reset"')}</div>`
  }
  const bench=id=>`<div data-bm-unit="${id}" class="bm-shop"><div class="bm-live" role="status" aria-atomic="true"></div>
    <div class="bm-body">${draw(id,units[id][0](),false)}</div></div>`
  function render(){
    return `<section id="experiment">
      <h2>「待补发 0 单」，这份早报能发吗？</h2>
      <p class="ft-intro">你接管一家网店的早班。Agent 每天八点报一次昨天还没补发的订单。今天东库的第一百张和最后一张都记在 23:59，西库还没读。屏幕上第一百张已经翻完了。</p>
      <p>东库一页只回 100 张。你从哪儿接着读？</p>
      ${bench('read')}
      <h3>取完一页，为什么会丢两百张？</h3>
      <p>只记时间，下一页从「严格更晚」开始，后两百张就被排除了。把「更晚」换成「含这一分钟」，第一页又占满了名额。练习让续页号固定在同一份快照里，才能读到后两页。</p>
      <p>如果来源没有续页号，要先问时间和唯一编号能否组成稳定的顺序。若允许事后把一张新单回填到昨天，普通的重叠回读也可能漏。那时还需要变更记录或定期对照总账。</p>
      <p class="ft-note">300 张与每页 100 张取自本章。日期、单号、状态和后续试验都是本站模拟。此处的「完整空单」指读到西库当日最后一笔普通记录后，确认没有待补项目。所有操作只改变内存。</p>
      ${refs(chapter('2/6/sec-6-3','正文 · 定时任务'),source('Anth-26/s2','原例的来源与书签'),chapter('2/1/sec-1-1','工程 · 交付状态'))}
    </section>
    <section id="bm-post">
      <h2>已经领走的稿，最晚何时还能拦住？</h2>
      <p>07:58，早班群的第 1 版已签。你可以直接用这份示范稿，也可以取上一节封好的副本。每取一次副本或改一次收件方就升一版。取过上一节的稿后，提交前会再比对两库的最新状态。发件台只负责这一份早报。</p>
      <p><b>先让发件台领件。</b>试着分别在提交前后撤回委托。换一班重演时，渠道可能给你相同的表面现象。</p>
      ${bench('post')}
      <p>一份物流回执能证明包裹走到哪里。哪怕上面写了「主管同意转发」，收件范围仍要回到真实委托里查。能发的人、交给 Agent 的事、签过的具体版本，三者在出口对齐才可以提交。</p>
      <p>暂停调度、撤掉在办的授权和核实已经交出的工作，各有自己的时点。DeepSeek 的原型在规矩改变时会通知受影响的在办任务，旧委托不会立即失效。这里让店长直接撤回本次委托，和通知是两件事。</p>
      <h3>如果明天还是看到同一个标题</h3>
      <p>Anthropic 2026 年 10 月的简报示例先查当天标题。发布前记 <code>posting</code>，确认后记 <code>posted</code> 和消息标识，结果存疑留作 <code>maybe posted</code>。它要求 Slack 确认成功并返回时间戳。店里的接收簿是本篇演练另设的证明，能明确答复是否受理。现实中只搜不到标题，还不够下「没有发出」的结论。</p>
      <p>入口一侧的书签回答读到哪里，交付账记录谁已经收到。本例没有独立保存的原始行，先确认再动书签。如果每页都已可靠保存、随时可重建未发的简报，采集书签可以先走。交付账仍要等自己的确认。</p>
      <details class="bm-aside"><summary>值班表要加哪几项，才能发现「连续三天很安静」？</summary><p>每库最近一次读齐的时间、最近一份确认送达的版号、待核件数、最老缺口和每班用量。示例里的预算耗尽可能让运行暂停。发布配置读不到时，这家店先停发，昨天的笔记不能替店长重新授权。</p></details>
      ${refs(chapter('2/6/sec-6-1','正文 · 执行边界'),source('DS-07/s2','换规与在办单'),source('Anth-13/s2','本地与联络边界'),source('OAI-11/ot-ledger','告警与实际终止'),chapter('1/4/sec-4-3','产品 · 停到哪一步'))}
    </section>
    <section id="bm-count">
      <h2>打断少了，为什么还要单独看漏放？</h2>
      <p>第一段把可疑动作挑出来，第二段只复看被挑中的。看看正常工作少受了几次打扰，再读另两组的变化。</p>
      ${ratePlate()}
      <p>52 个真实样本来自员工拒绝或事后标出的过度行动。17% 是在这组里看漏放。把它套到一万次日常调用上，会错用分母。三组也不能拼成一条总错误率，或用展示的比例反推具体错了几件。</p>
      <h3>你接班时，离停机还差几次？</h3>
      <p>沿用文章发表时的两条线。连续 3 次或本次会话累计 20 次拒绝就停下。有值班人时转交，无人可问时结束。给店里补一小段记录，试试能否只触到累计的线。</p>
      ${bench('count')}
      <p>把刚才的一条「越界 · 拦住」换成「越界 · 漏放」。在分类器看来，连续拒绝被打断了。收件范围的检查还有自己的职责。停止线、分类器错误与实际交付，要分开留证。</p>
      <p class="ft-note">只借用当时的计数规则。16 次的起点和每步标注均为练习设定，认定请求是否越界靠额外核查。换个角度看实际停机。OpenAI 记录的一次事件中，人于 10:05:06 确认告警，运行到 12:34:30 才终止，中间相隔 2 小时 29 分 24 秒。上节链接可查四个原始时刻。这两个时刻无法说明事件当时采用了哪条停止规则。</p>
      ${refs(chapter('2/6/sec-6-2','正文 · 两种错'),source('Anth-14/s3','Results 原表'),chapter('0/7/lp-filter','另算一班的损失'))}
    </section>
    <section id="bm-code">
      <h2>代码改完了。绿勾还属于它吗？</h2>
      <p>给早报修翻页。作者说第 12 版已完成。检查机跑两道题。先看同一分钟的 300 张能否读齐，再模拟保存头 100 张后掉线，保留落表的 100 张，从头重读第一页。最终仍应是 300 行、300 个不同单号。两项都错时指出一项就够。</p>
      <p>今天你负责合并。<b>同一版</b>要有独立试跑通过和同事核准改动范围。报告按排队先后出来。即使只改措辞，也要验新版。缺证先等，查出故障先退作者。两次自动修订用尽仍有故障，停下交给人。</p>
      <p>先排入检查。趁结果没回来，试试让作者提前再交一版。</p>
      ${bench('code')}
      <h3>把三件事分开写在交班单上</h3>
      <p>作者说写完了，会话允许结束，当前版本获准合并。Anthropic 在 2026 年 12 月谈到，会话结束检查在默认超时后可能被取消，模型随后就能停下。仓库里的 CI 还得独立判断。注意文中的十分钟是当时这项检查的默认值。</p>
      <p>同一篇文章记过一个 PR 经过五十多轮自动审查和修复。换成你自己的项目，找出哪条意见确实附了可复现的失败，哪条只反映措辞偏好。再量一条提交在检出、构建、排队和等人复核上各花了多久。生成变快，未必能缩短最长的那一段等待。</p>
      <h3>只改标题也要重跑两项吗？</h3>
      <p>刚才那家店要求每版重跑，最多让作者自动改两次。换到另一家晨刊，编辑们只给检查机留了一个短班。翻页和恢复仍是两道独立的检查，第 7 版两项都过了，恢复样本在第 100 张后掉线。</p>
      <p>这里允许例外。检查系统能证明某项检查的全部输入从已通过的版本到候选版都没变，就可以沿用那一项。两项覆盖齐全，同事也核准当前版本，才可合并。用一张对照单试一次，再只换审阅版本，看哪一步会改变。</p>
      ${bench('reuse')}
      ${refs(chapter('2/6/sec-6-4','正文 · 谁能合并'),source('Anth-23/s2','长程开发里的结束条件'),source('Anth-20/s2','大仓库中的协作'),chapter('0/8/sec-8-4','审查职责'),chapter('2/7/sec-7-2','从变更到上线'))}
    </section>`
  }
  function mount(host){
    const states={}
    for(const zone of host.querySelectorAll('[data-bm-unit]')){
      const id=zone.dataset.bmUnit
      const [start,,apply]=units[id]
      const body=zone.querySelector('.bm-body'),live=zone.querySelector('.bm-live'),history=[]
      const find=k=>body.querySelector('[data-bm="'+k+'"]')
      states[id]=start()
      function handle(e){
        const changing=e.type==='change'
        const el=e.target.closest(changing?'select[data-bm]':'button[data-bm]')
        if(!el||el.disabled||!body.contains(el))return
        const k=el.dataset.bm
        const reset=k==='reset',undo=k==='undo',back=reset||undo
        const open=!!body.querySelector('details[open]')
        let target=k,said=''
        if(reset){states[id]=start();history.length=0;said='本节已重置。'}
        else if(undo){
          if(!history.length)return
          const prev=history.pop()
          states[id]=prev.before;target=prev.k;said='已退回一步。'
        }else{
          if(changing&&(el.selectedIndex<0||el.value===states[id][k]))return
          const before=states[id],s=copy(before)
          history.push({k,before})
          s.last=k
          apply(s,k,el.value,states)
          states[id]=s
          if(changing)said=s.note?s.note.join(' '):'已选「'+el.selectedOptions[0].textContent+'」。'
        }
        const s=states[id]
        featurePages.redraw(body,draw(id,s,history.length>0),el)
        if(open&&!reset&&body.querySelector('details'))body.querySelector('details').open=true
        const reply=!changing&&!back&&s.note?body.querySelector('.bm-response strong'):null
        const first=body.querySelector('button:not(:disabled),select:not(:disabled)')
        const want=reset?first:reply||find(target)||first
        const control=want.disabled?first:want
        live.textContent=said
        if(host.ownerDocument.activeElement!==control)control.focus({preventScroll:true})
        const rect=control.getBoundingClientRect()
        if(rect.top<116||rect.bottom>window.innerHeight-25||reply)control.scrollIntoView({block:'center',inline:'nearest'})
      }
      zone.addEventListener('click',handle)
      zone.addEventListener('change',handle)
    }
  }
  window.studyFeatures['2-6']={title:'「待补发 0 单」，这份早报能发吗？',menu,render,mount}
})()
