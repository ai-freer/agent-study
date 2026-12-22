;(()=>{
  'use strict'
  const title='一票货改签到周四，哪一步还在你手里？'
  const menu=[['experiment','两票货，三种接法'],['rt-layer','进度与接手'],['rt-proof','两幅图与两组数'],['rt-atlas','地图上两个同名点']]
  const own=(id,word)=>['source/OAI-07/'+id,word]
  const refs=(...pairs)=>`<p class="ft-source rt-links">${pairs.map(([url,t])=>`<a href="#${url}">${t}</a>`).join(' ')}</p>`
  const button=(key,t,cls='',extra='')=>`<button type="button" class="${cls}" data-rt="${key}" ${extra}>${t}</button>`
  const press=(key,t,on,cls='')=>button(key,t,cls,`aria-pressed="${on}"`)
  const main=(key,t)=>button(key,t,'ft-primary')
  const actions=(...xs)=>`<div class="ft-actions rt-actions">${xs.join('')}</div>`
  const detail=(name,t,body)=>`<details data-rt-fold="${name}"><summary>${t}</summary>${body}</details>`
  const paragraph=(s,t,d)=>{s.note={t,d}}
  const response=(s,part)=>s.note?`<div class="rt-answer"><strong tabindex="-1" data-rt-focus aria-describedby="rt-note-${part}">${s.note.t}</strong>
    <div id="rt-note-${part}">${s.note.d}</div></div>`:''
  const methods={file:'codex exec',task:'Codex SDK',live:'app-server'}
  const roles={host:'货运台',read:'查班工具',loop:'Codex',human:'调度员',db:'运单系统',write:'改签工具',peer:'同事'}
  const types={host:'context',read:'tool',loop:'model',human:'human',db:'env',write:'tool',peer:'human'}
  const shipments={case:{id:'017',what:'展柜',due:16},print:{id:'019',what:'画册',due:18}}
  const boats={
    old:{name:'周三原班',tag:'周三停航'},
    am:{name:'周四早船',tag:'周四 13:00',hour:13,fee:260},
    pm:{name:'周四晚船',tag:'周四 17:00',hour:17,fee:40},
    spare:{name:'周五保底船',tag:'周五 10:00'}
  }
  const arrivals=['am','pm']
  const offer=k=>`${boats[k].name}，${boats[k].hour}:00 到，补 ${boats[k].fee} 元`
  const named=r=>`${boats[r.boat].tag} · 第 ${r.v} 版`
  const load=s=>shipments[s.item]
  const need=s=>s.rush?14:load(s).due
  const deadline=s=>'周四 '+need(s)+':00'
  const name=s=>load(s).id+' '+load(s).what
  const best=s=>arrivals.filter(k=>boats[k].hour<=need(s)).sort((a,b)=>boats[a].fee-boats[b].fee)[0]
  const origin=s=>s.method==='live'?'原会话里的审批请求':'货运台另开的改签单'
  const ticket=s=>'改签单 '+s.run+'-'+s.round
  const work=s=>s.method==='file'?`清单 J${s.run}.${s.round}`:s.method==='task'?`任务 K${s.run} · 第 ${s.round} 次`:`线程 T${s.run} · 第 ${s.round} 轮`
  const log=(s,k,line)=>s.lines.push([k,line])
  const booking=()=>({boat:'old',v:4})
  const fresh=()=>({
    run:1,item:'case',phase:'new',method:'',round:0,rush:false,lines:[],earlier:[],note:null,
    board:booking(),record:booking(),basis:null,advice:'',signed:null,peer:'',receipt:null,shown:false,checked:false
  })

  // Only the visible board and the quotes received so far enter the drawing.
  function crossing(s){
    const known=s.advice?arrivals:s.round?['am']:[]
    const current=s.board.boat
    const ship=(x,y)=>`<g transform="translate(${x} ${y})" class="rt-ship">
      <path d="M-19 -4H20L14 4H-13Z M-11 -4V-12H5V-4 M-8 -12V-16H-4V-12 M9 -4V-9H14V-4"/>
      <path d="M-8 -8H-6 M-3 -8H-1 M-21 9H-11 M-7 9H13 M17 9H23"/></g>`
    const route=(k,y,path,txt)=>{
      const booked=k===current,chosen=s.advice===k,halt=k==='old'
      const cls=halt?'x':booked?'booked':chosen?'proposal':'open'
      const label=halt?'原班停航':booked?'已订':chosen?'建议':boats[k].hour>need(s)?'超时':'可选'
      return `<g class="rt-route rt-route-${cls}">
        <path d="${path}"/>
        <path class="rt-dir" d="M292 ${y-5}l7 5-7 5"/>
        ${halt?`<path class="rt-cut" d="M108 75L124 91 M124 75L108 91"/>`:ship(105,y)}
        <rect x="138" y="${y-15}" width="142" height="30" rx="5"/>
        <text x="209" y="${y+6}">${label}${halt?'':' '+txt}</text></g>`
    }
    const lineA='M46 83C74 83 65 28 105 28H298C338 28 326 83 356 83'
    const lineB='M46 83C74 83 65 138 105 138H298C338 138 326 83 356 83'
    const middle='M46 83H356'
    const coast=`<g class="rt-shore">
      <path d="M0 1H22L18 16L31 23L23 49L41 55L34 76H47V90H25L30 102L19 110L29 126L22 140L40 165H0Z"/>
      <path d="M2 28L14 33L9 54L22 59L16 74 M8 119L14 128L8 140L20 160 M8 91V79H18V91Z"/>
      <path d="M29 90V62H38M31 65L42 72H29M40 72V77M34 66V82M34 74L30 79"/>
    </g>`
    const shown=k=>current===k||known.includes(k)
    const evidence=known.map(k=>`<li><b>${boats[k].hour}:00</b> 补 ${boats[k].fee} 元，${boats[k].hour>need(s)?'赶不上':'能赶上'}${s.advice===k?'（建议）':''}</li>`).join('')
    const alt=`${name(s)}，看板${named(s.board)}。${known.length?'已知'+known.map(offer).join('。')+'。':'尚未查到替代班次。'}${s.advice?'这次建议'+boats[s.advice].name+'。':''}`
    return `<figure class="rt-harbour">
      <div class="rt-chart">
        <svg viewBox="0 0 402 166" role="img" aria-label="${alt}">
          ${coast}<g transform="translate(402 0) scale(-1 1)">${coast}</g>
          <g class="rt-water"><path d="M86 56h17m6 0h8m171 52h17m6 0h8M158 106h11m5 0h18M229 58h15m6 0h7M49 14h12m-14 139h9m292-6h14m-17-128h9"/></g>
          ${shown('am')?route('am',28,lineA,'13:00'):''}
          ${current==='old'||current==='spare'?route(current,83,middle,'周五'):''}
          ${shown('pm')?route('pm',138,lineB,'17:00'):''}
          ${!known.length?`<g class="rt-wait">
            <path d="M119 40H246L252 35H277L262 54H138Z"/>
            <path d="M139 40V25H175V40M134 25H180V20H134ZM150 20V12H161V20M169 20V7M166 10H173M201 40V26H224V40M224 40V26H245V40M209 26V14H232V26"/>
            <path d="M139 45H256M114 55H150M156 55H186M230 55H291M234 62H251M265 62H277"/>
            <path d="M145 31H149M155 31H159M165 31H169M187 40V16M187 19L200 23L187 26M217 18V22M224 18V22M210 30V36M216 30V36M231 30V36M238 30V36"/>
          </g>`:''}
          <circle cx="46" cy="83" r="4"/><circle cx="356" cy="83" r="4"/>
        </svg>
      </div>
      <figcaption><span>运单 ${load(s).id}　${load(s).what}</span><strong>看板 · ${named(s.board)}</strong>
        <span>收货最晚 ${deadline(s)}</span>
        ${evidence?`<ul aria-label="周四已回报价">${evidence}</ul>`:'<p>西埠出发，东埠收货。改签班次还没查。</p>'}
      </figcaption></figure>`
  }

  // These are three illustrative clients, not the capabilities of all versions.
  function compare(s,key){
    const first=!s.method
    if(first)s.method=key
    const last=first?'':work(s)
    if(key==='rush')s.rush=true
    s.round++
    s.advice=''
    s.basis={...s.record}
    s.board={...s.record}
    s.peer='';s.receipt=null;s.signed=null;s.checked=false;s.shown=false
    const file=s.method==='file',live=s.method==='live'
    const how=first?(file?'脚本跑一次':live?'连本地进程，建线程并发起一轮':'应用启动任务'):
      file?'另跑一次，重新带入单号和时限':live?'仍用原线程，另开一轮':'应用用保存的任务号恢复'
    log(s,'host',`${how}。${work(s)}，${name(s)}，最晚 ${deadline(s)}。`)
    log(s,'read',`按单号取到${named(s.basis)}。${offer('am')}。`)
    if(file)return complete(s)
    s.phase='stream'
    const prev=first?'':(key==='rush'?'收货提前。':key==='restart'?'刚才那轮已停。':'改用最新记录。')+last+' 已留底。'
    paragraph(s,work(s)+' · 早船先回了价。',`${prev}${how}。${offer('am')}。晚船还没回。${live?'你可以在这一轮里叫停。':'这条进度已经送到货运台。'}`)
  }
  function complete(s){
    const k=best(s)
    s.phase='ready'
    s.advice=k
    log(s,'read',offer('pm')+'。')
    const file=s.method==='file',live=s.method==='live'
    const where=file?'脚本拿到结构化结果，本次作业结束。':live?'建议回到原线程，仍可在看板里回应。':'应用收到建议，保留了任务号。'
    const why=k==='am'?`晚船会晚 ${17-need(s)} 小时。`:'两班都来得及，晚船少补 220 元。'
    log(s,'loop',`${work(s)} 建议${offer(k)}。${why}${where}`)
    paragraph(s,work(s)+' · 建议'+boats[k].name+'。',why+where+(file&&s.round>1?'这是另一份清单，重新带入了单号和时限。':'')+'还没有改动运单。')
  }
  function send(s,lost){
    const older=s.signed.v!==s.record.v
    const input={...s.record}
    if(!older)s.record={v:input.v+1,boat:s.signed.boat}
    s.receipt={ok:!older,before:input,after:{...s.record}}
    s.phase='sent'
    log(s,'write',`${ticket(s)} 递交。${name(s)}，只按获批的第 ${s.signed.v} 版改到${boats[s.signed.boat].tag}。`)
    if(lost){
      log(s,'host','回报中断。货运台没有收到处理结果，看板尚未更新。')
      paragraph(s,'回报中断，改签结果未知。','先别再发。你可以查这张改签单的流水，也可以先刷新看板。两处记录能回答同一个问题吗？')
    }else{
      inspectReceipt(s)
      refresh(s)
      paragraph(s,older?'原批准过期，运单没有被这张单改动。':'改签成功，看板已刷新。',receiptText(s)+' 货运台重读了运单，显示'+named(s.board)+'。')
    }
  }
  function receiptText(s){
    const r=s.receipt
    if(r.ok)return `${ticket(s)} 把第 ${s.signed.v} 版改成${named(r.after)}。`
    const same=r.before.boat===s.signed.boat
    return `${ticket(s)} 依据的是第 ${s.signed.v} 版，动笔时已是第 ${r.before.v} 版。这次未写入。`+
      (same?'同事先订的恰好是这班船。':'同事的周五保底船仍在。只认单号的旧办法会把它盖成第 '+(r.before.v+1)+' 版。')
  }
  function inspectReceipt(s){
    s.checked=true
    log(s,'db',receiptText(s))
  }
  function refresh(s){
    s.shown=true
    s.board={...s.record}
    log(s,'host',`重读运单 ${name(s)}，看板显示${named(s.board)}。`)
  }
  function observe(s,key){
    if(key==='ledger'){
      inspectReceipt(s)
      paragraph(s,s.receipt.ok?'查到本次写入。':'这张单没有写入。',receiptText(s)+(s.shown?' 看板也已核过。':' 看板还停在第 '+s.board.v+' 版。'))
    }else{
      refresh(s)
      const same=s.board.boat===s.signed.boat
      paragraph(s,'看板读到'+named(s.board)+'。',s.checked?receiptText(s):
        (same?'班次和批准的一样。':'当前班次和批准的不同。')+'看板只列最新班次，没有写这次改签单的处理结果。')
    }
  }

  function desk(s,key){
    if(key.startsWith('cargo-')){
      s.item=key.slice(6)
      return
    }
    if(key in methods||['rush','restart','reprice'].includes(key))return compare(s,key)
    if(key==='rest')return complete(s)
    if(key==='stop'){
      const reviewing=s.phase==='review'
      s.phase='stopped'
      const why=reviewing?'这次请求随这一轮撤回，没有收到批准。':'只收到了早船报价，本轮没等到晚船报价。'
      log(s,'human',work(s)+' 已中断。'+why)
      paragraph(s,'原线程还在，这一轮停了。',why+'运单未动。下一轮会重新询价。')
      return
    }
    if(key==='ask'){
      s.phase='review'
      const inline=s.method==='live'
      const why=inline?'本轮还在等回应。货运台把这次请求摆在原运单旁。':
        '比价的工作已经交回。后面的批准和写入由货运台接手。'
      log(s,inline?'loop':'host',`${origin(s)}，${ticket(s)}。${why}`)
      paragraph(s,origin(s)+'。',why+'请核对单号、版本、班次与补款。')
      return
    }
    if(key==='approve'){
      s.signed={v:s.basis.v,boat:s.advice}
      s.phase='signed'
      const path=s.method==='live'?'货运台已把同意送回原会话。':'同意留在货运台的改签单上。'
      log(s,'human',`只批准${name(s)} 第 ${s.signed.v} 版改到${offer(s.signed.boat)}。${path}`)
      paragraph(s,'已批准，尚未递交。',path+'先试正常递交。也可以让同事在这段间隔动一次运单。')
      return
    }
    if(key==='other'||key==='match'){
      s.peer=key==='match'?s.signed.boat:'spare'
      s.record={boat:s.peer,v:s.record.v+1}
      const news=`同事先把 ${load(s).id} 改成${named(s.record)}。`
      log(s,'peer',news)
      paragraph(s,'同事先办完了自己的改签。',news+'你的看板仍是第 '+s.board.v+' 版。先前的同意只针对这一版。')
      return
    }
    if(key==='deliver'||key==='lost')return send(s,key==='lost')
    if(key==='ledger'||key==='refresh')return observe(s,key)
    if(key==='again'){
      const trail=s.lines.filter(([k])=>k==='loop').map(([,v])=>v).filter(v=>v.includes('建议周四')).join(' ')
      const earlier=[...s.earlier,{run:s.run,label:name(s),method:s.method,lines:s.lines,board:named(s.board),title:s.note.t,trail}]
      const initial={...fresh(),item:s.item,run:s.run+1,earlier}
      Object.assign(s,initial)
      return
    }
    if(key==='decline'){
      const live=s.method==='live'
      const route=live?'原会话已收到拒绝，不会执行改签，可留在原线程继续下一轮。':
        s.method==='file'?'拒绝留在货运台的改签单上，已结束的脚本不会再收到这条决定。':
        '拒绝留在货运台的改签单上，未回传给该次任务。'
      const why='这次没有递交改签。'+route+(s.peer?'同事的改签已生效，重读后仍在。':'')
      log(s,'human','拒绝了这次改签。'+why)
      if(s.peer)refresh(s)
      s.phase=live?'declined':'closed'
      paragraph(s,'拒绝了这次改签。',why+'看板显示'+named(s.board)+'。')
      return
    }
    const t={decline:'拒绝了这次改签。',cancel:'已撤回这次同意。',keep:'只留比价结果。',leave:'结束这次试跑。'}[key]
    const why='这次没有递交改签。'+(s.peer?'同事的改签已生效，重读后仍在。':'')
    log(s,key==='keep'?'host':'human',t+why)
    if(s.peer)refresh(s)
    s.phase='closed'
    paragraph(s,t,why+'看板显示'+named(s.board)+'。')
  }

  function eventBook(lines){
    return `<ol class="rt-events">${lines.map(([k,line])=>`<li><b data-rt-role="${types[k]}">${roles[k]}</b><span>${line}</span></li>`).join('')}</ol>`
  }
  function proofSlip(s){
    const shown=s.checked,ok=s.receipt?.ok
    const note=shown?(ok?'写入第 '+s.receipt.after.v+' 版':'版本已变，未写入'):'未取得本单处理结果'
    return `<div class="rt-forms">
      <div><span>你批准的变更</span><b>第 ${s.signed.v} 版改到${boats[s.signed.boat].tag}</b></div>
      <div><span>${ticket(s)}</span><b>${note}</b></div>
      <div><span>看板 · ${s.shown?'已重读':'尚未刷新'}</span><b>${named(s.board)}</b></div></div>`
  }
  const otherRun=()=>main('again','留档，另试一次')
  function workbench(s){
    const live=s.method==='live'
    if(s.phase==='new')return `<p class="rt-ask">从哪儿替 ${load(s).id} 比较改签？</p>
      <div class="rt-launch">${Object.entries(methods).map(([k,t])=>button(k,t)).join('')}</div>
      <p class="rt-fine">先按收货时间筛选，再选补款少的班次。第一次可以凭直觉选，下一趟可换接法重试。</p>`
    if(s.phase==='stream')return actions(main('rest','收齐报价再比'),live?button('stop','中断这一轮'):'')
    if(s.phase==='stopped')return actions(main('restart','原线程另开一轮'),button('leave','到此为止'))
    if(s.phase==='declined')return actions(main('restart','原线程另开一轮'),otherRun())
    if(s.phase==='ready')return actions(main('ask',live?'在这轮请求改签':'转给货运台签批'),
        !s.rush?button('rush','改问周四 14:00 前'):'',button('keep','保留建议，不改签'))
    if(s.phase==='review'||s.phase==='signed'){
      const signed=s.phase==='signed'
      return `<div class="rt-order"><span>${ticket(s)} · ${signed?'已同意':'待你确认'}</span>
        <b>${name(s)}　${named(s.basis)}</b>
        <div>改到${offer(s.advice)}。</div></div>`+
        (signed?`${actions(main('deliver','递交改签'),button('lost','递交，但回报中断'),button('cancel','撤回同意'))}
          ${s.peer?'':`<div class="rt-aside"><span>递交前插入一次并发改签</span>
          ${actions(s.basis.boat==='spare'?'':button('other','同事先订周五保底船'),button('match','同事也订这一班'))}</div>`}`:
        actions(main('approve','同意这笔改签'),button('decline','拒绝'),live?button('stop','中断这一轮'):''))
    }
    if(s.phase==='sent'){
      const done=s.checked&&s.shown
      const reprice=done&&s.board.boat!==s.signed.boat
      return proofSlip(s)+actions(
        !s.checked?main('ledger','查这张改签单的流水'):'',
        !s.shown?button('refresh','刷新看板',s.checked?'ft-primary':''):'',
        reprice?button('reprice','按新版重新比价'):'',
        done?otherRun():'')
    }
    return actions(otherRun())
  }
  function viewDesk(s){
    const choose=s.phase==='new'
    const heading=choose?`<div class="rt-list" role="group" aria-label="选中一票货">
      ${Object.entries(shipments).map(([k,r])=>press('cargo-'+k,`<strong>${r.id}　${r.what}</strong> <span>周四 ${r.due}:00 前</span>`,s.item===k,'rt-row')).join('')}</div>`:
      `<div class="rt-head"><b>第 ${s.run} 趟　${methods[s.method]}</b><span>${work(s)}</span></div>`
    return `${heading}${crossing(s)}${response(s,'dock')}${workbench(s)}
      ${s.lines.length?detail('events','谁做了哪一步 · 本趟 '+s.lines.length+' 条',eventBook(s.lines)):''}
      ${s.earlier.length?detail('past','和前 '+s.earlier.length+' 趟对照',s.earlier.slice().reverse().map(x=>`<div class="rt-previous">
        <b>第 ${x.run} 趟　${methods[x.method]} · ${x.label}</b><p>${x.trail}</p><p>${x.title}离开时看板显示${x.board}。</p>
        ${detail('log-'+x.run,'看当时的 '+x.lines.length+' 条记录',eventBook(x.lines))}</div>`).join('')):''}`
  }

  // A second product. Identical text on the street and the stop belongs
  // to two records. Keep the operator's previous layout when the brief changes.
  const rounds=[
    {
      title:'校样室夜班',
      brief:'旧车站“柳塘”改名“柳桥”。同名街道不改。每晚一次，交一张列出编号和新旧名的清单就收工。第二天另有人用现成的审图台决定是否采用。'
    },
    {
      title:'编辑改为在图上处理',
      brief:'还是这处车站。编辑要在当前地图上看进展，随时喊停，在这一轮里看完新旧名再决定是否落图。若同意，要当场看见更新后的地图。'
    },
    {
      title:'分给两班编辑',
      brief:'现在不在图上落字。白班看逐条建议，夜班要能接着白班那次任务追问改名依据。两人的意见一并交给原审图台，仍由那里确认和改图。'
    }
  ]
  const spots={rail:'车站 81',lane:'街道 18'}
  const timing={outside:'交原审图台另办',before:'开始校对前',inline:'建议到达后、改图前',late:'改图后'}
  const handovers={
    north:['K28','15:35','车站 81'],
    south:['K06','16:08','车站 81'],
    west:['K47','16:20','街道 18']
  }
  const setup=()=>({chapter:0,picked:'',method:'',when:'',note:null,pass:false,log:[],preview:false,seen:false,answered:false})
  function mapDrawing(s){
    const rail=s.seen?'柳桥':'柳塘'
    const tag=(k,v)=>button('spot-'+k,`<span>${spots[k]}</span> <b>${v}</b>`,'rt-place rt-'+k,'aria-pressed="'+(s.picked===k)+'"'+(s.pass?' disabled':''))
    return `<figure class="rt-city-art">
      <div class="rt-mapface">
        <svg viewBox="0 0 324 166" role="img" aria-label="城南图幅。街道 18 叫柳塘，车站 81 叫${rail}。">
          <g class="rt-blocks">
            <path d="M-5 4H85V42H-5 M101 4H213V42H101Z M230 4H330V42H230Z M-5 61H50V114H-5 M69 61H144V114H69Z M162 61H215V114H162Z M232 61H330V87H232Z M232 100H330V114H232Z M-5 130H85V164H-5 M101 130H180V164H101Z M196 130H330V164H196Z"/>
          </g>
          <path class="rt-street" d="M0 52H324"/>
          <path class="rt-track" d="M-2 125H196Q221 125 238 108L326 20"/>
          <path class="rt-railroad" d="M-2 125H196Q221 125 238 108L326 20"/>
          <circle class="rt-station" cx="236" cy="110" r="9"/>
          <circle class="rt-station" cx="42" cy="125" r="6"/>
        </svg>
        ${tag('lane','柳塘')+tag('rail',rail)}
      </div><figcaption>地名底图 · 第 ${s.seen?8:7} 版。${s.pass?'本次布置已留存。':'点图上的标签，带入要校订的那一条。'}</figcaption></figure>`
  }
  const field=(id,l,opts,current)=>`<label class="rt-field"><span>${l}</span><select data-rt="${id}" name="rt-${id}">
    ${Object.entries({'':'请选择',...opts}).map(([k,t])=>`<option value="${k}"${k===current?' selected':''}>${t}</option>`).join('')}</select></label>`
  function trial(s){
    if(!s.picked||!s.method||!s.when){
      const lack=[!s.picked?'在图上点一个对象':'',!s.method?'选一个接法':'',!s.when?'安放人工确认':''].filter(Boolean)
      paragraph(s,'布置还没完成。','还要'+lack.join('，')+'。')
      return
    }
    const here=s.chapter===1,night=s.chapter===0
    const right=s.picked==='rail',fit=s.method===['file','live','task'][s.chapter]
    const timed=s.when===(here?'inline':'outside')
    const from=right?'带入车站 81。':'带入的是街道 18。两个标签同名，街道并没有改名通知。'
    const onPaper=[
      {file:'脚本可以交回带编号和新旧名的清单。',task:'这个接法要接管一项可恢复的工作。今晚交表后，哪位编辑还会续问？',
        live:'给夜班另留一场能接话的会话，清单交完后却没人接话。'},
      {file:'这份清单会在交出时结束。编辑喊停时，没有一轮留在图边等他。',
        task:'能跟着任务看到进展。这份接法没有把随时中断和本轮回应交给地图。',
        live:'地图可中断当前轮次，也可接到这一轮的请求。'},
      {file:'交表后只留文件。夜班能读到文字，却找不到白班那次任务的续问入口。',
        task:'应用可以留下任务号，夜班接着问。',live:'会话可以继续。但两班都用原审图台，还需要在图上维护一套现场控制吗？'}
    ][s.chapter][s.method]
    const human={
      before:'校对开始前，编辑还没核对这次实际要写的那条记录。允许检查不能算批准落图。',
      late:'先落图会让人失去拒绝的机会。演练停在写入之前。',
      inline:here?(fit?'确认留在这轮建议之后。':'确认位置选在建议之后。现有接法没有把这轮请求送回图上。'):
        (night?'夜班只交清单。':'两班只负责建议。')+'在图上多放一道批准，会和既有审图台分工冲突。',
      outside:here?'送去另一张案头，图上就不能在原回合决定。':'决定仍留给审图台。'
    }[s.when]
    s.pass=right&&fit&&timed
    s.preview=s.pass&&here
    const outcome=s.pass?(here?'可以在图上审这处修改了。':night?'夜班可以交表。':'接法够用。夜班还要找回那次工作。'):'这份布置还要改。'
    const why=from+onPaper+human
    paragraph(s,outcome,why)
    s.log.push(`${rounds[s.chapter].title} · ${spots[s.picked]} · ${methods[s.method]} · ${timing[s.when]}。${outcome}${why}`)
  }

  function edit(s,key,value){
    if(key==='test')return trial(s)
    if(key.startsWith('from-')){
      const row=key.slice(5),[task,time,place]=handovers[row]
      s.answered=row==='south'
      const why={
        north:'这次确实查了车站，但当时还没有下午四点的更正。只认地点，会把早一步的说法交出去。',
        west:'这次已过四点，但查的是街道。它没有核对车站的改名通知。',
        south:'这项工作核过车站 81，也读到了下午四点的更正。夜班追回更正通知，连同白班建议交给审图台。地图仍是第 7 版。'
      }[row]
      paragraph(s,s.answered?'夜班找回了改名依据。':'这项工作答不了夜班的追问。',task+' · '+time+' · '+place+'。'+why)
      s.log.push(s.note.d)
      return
    }
    if(key==='show-next'){
      s.chapter++
      s.preview=s.seen=s.pass=false
      s.note=null
      return
    }
    if(key==='map-no'||key==='map-yes'||key==='map-stop'){
      s.preview=false
      s.seen=key==='map-yes'
      if(s.seen){
        paragraph(s,'地图已重读，只有车站改了名。','编辑在图上批准了车站 81 的变更。改图工具写入第 8 版，重读后车站叫柳桥，街道 18 仍叫柳塘。')
      }else if(key==='map-stop'){
        paragraph(s,'本轮停在预览。','编辑中断了图上的校对。既没有送出同意，也没有送出拒绝。地图仍是第 7 版。')
      }else{
        paragraph(s,'编辑拒绝了建议。','原会话收到拒绝，没有调用改图工具。地图还是第 7 版。')
      }
      s.log.push(s.note.d)
      return
    }
    if(key==='retry-map'){
      s.pass=s.preview=s.seen=s.answered=false
      s.note=null
      return
    }
    s.note=null
    if(key.startsWith('spot-'))s.picked=key.slice(5)
    else s[key]=value
  }
  function viewMap(s){
    const q=rounds[s.chapter]
    const controls=s.pass?`<p class="rt-stamp">${spots[s.picked]}　${methods[s.method]}　${timing[s.when]}</p>`:
      `<div class="rt-editors">
         ${field('method','把校对接在哪儿',methods,s.method)}
         ${field('when','谁在何时确认改图',timing,s.when)}
       </div>${actions(main('test','让这份布置走一遍'))}`
    const trial=`<div class="rt-brief" tabindex="-1" data-rt-brief><strong>${q.title}</strong>
      <p>${q.brief}</p>${s.chapter?'<small>用原来的第 7 版单独重试。上一份布置还在，可以直接试，也可以改。</small>':''}</div>`
    const place=`<p class="rt-selection">${s.picked?'带入这条记录　'+spots[s.picked]:'还没带入记录。'}</p>`
    const proof=s.pass?(s.preview?
      `<div class="rt-order"><b>地图第 7 版 · 车站 81</b><p>柳塘改作柳桥。保留街道 18 的原名。</p>
        ${actions(main('map-yes','同意落图'),button('map-no','拒绝这次修改'),button('map-stop','中断本轮校对'))}</div>`:
      actions(s.chapter<2?main('show-next','接下一份委托'):'',button('retry-map','从第 7 版再试'))):''
    const demo=s.pass&&s.chapter===0?'<div class="rt-archive"><b>交到审图台的清单</b><p>车站 81 ｜ 柳塘 ｜ 柳桥</p></div>':
      s.pass&&s.chapter===2&&!s.answered?`<div class="rt-archive"><b>白班的三项工作</b>
        <p>车站改名通知在 16:00 更正，随即入库。每项工作启动时读完了所选对象当时的全部通知。夜班要问更正后的依据，点一行接着查。</p>
        <div class="rt-shift">${Object.entries(handovers).map(([k,row])=>button('from-'+k,row.join('　'))).join('')}</div></div>`:''
    return `${trial}${mapDrawing(s)}${place}${controls}${response(s,'city')}${demo}${proof}
      ${s.log.length?detail('plans','翻看试过的布置与决定',`<ol class="rt-plans">${s.log.map(x=>`<li>${x}</li>`).join('')}</ol>`):''}`
  }

  const modules={
    dock:[fresh,viewDesk,desk,'重新开班'],
    city:[setup,viewMap,edit,'从夜班重来']
  }
  function inside(id,s,canUndo){
    const [,view,,reset]=modules[id]
    return view(s)+`<div class="rt-nav">${button(id+'-undo','退一步','ft-text',canUndo?'':'disabled')}${button(id+'-reset',reset,'ft-reset')}</div>`
  }
  function lab(id){
    return `<div class="rt-lab rt-${id}" data-rt-area="${id}"><span class="rt-voice" role="status" aria-atomic="true"></span>
      <div data-rt-pane>${inside(id,modules[id][0](),false)}</div></div>`
  }
  function render(){
    return `<section id="experiment">
      <h2>周三停航。要给哪票货改签？</h2>
      <p class="ft-intro">同一艘船上有两票货。挑一票，再选个接法，请 Codex 比较周四的两班船。你想什么时候插话，又要在哪儿点头？</p>
      ${lab('dock')}
      <p class="ft-note">本页在内存里演练，单号、班次、金额、请求编号和插曲都是虚构的。每趟独立，从第 4 版试起。“退一步”只回看模拟过程，不能撤销现实中的改签。</p>
      <h3>同样两班船，换个接法再问一次</h3>
      <p>试试 019。先照原定时间比，再要求周四两点前送到。留意第二次带的是新清单号、原任务号，还是原线程里的新一轮。只留建议就能换一种接法重试。再换成 017，看看相同的追问还会不会改变建议。</p>
      <p>OpenAI 的示例叫 <b>Relay</b>。调度员选中一票货，点 <b>Compare recovery</b>。看板把所选运单交给 Codex，Codex 通过应用自己提供的 MCP 工具查最新资料，解释可选方案。要重新订舱，先由人同意。工具改了运单，应用就刷新看板。</p>
      <p>原例用的是 <code>app-server</code> 和虚构的货运数据。上面另做了两种接法，让同一块看板分别收一张清单和一项可恢复的工作。两种都能把后续改签交给已有的人工流程。</p>
      ${refs(own('s2-4','原件 83–93 行 · Relay'),own('s3-2','两段图注'),['learn/1/3/sec-3-1','产品 · 从眼前的对象开始'])}
    </section>
    <section id="rt-layer">
      <h2>能看进度，就能当场叫停吗？</h2>
      <p>把脚本交回的记录逐条排到屏幕上，看起来也像一场对话。试着按下“拒绝”，这个决定会回到哪一轮？如果脚本早已结束，剩下的事情得由接收清单的应用来办。</p>
      <p>下面按第 44、66–71、113 行举的三种常见接法，回看刚才的货运演练。三种都可以共用 Codex 的执行循环。</p>
      <dl class="rt-catalog">
        <dt><code>codex exec</code><span>清单交给谁</span></dt>
        <dd>脚本、持续集成或单次后台工作，可以跑完一件范围明确的事，返回结构化结果。这里拿到单号、班次和补款就结束。改口时脚本重新带上那票货。改签的确认在货运台。</dd>
        <dt><code>Codex SDK</code><span>下一次接哪项工作</span></dt>
        <dd>应用代码能启动、恢复任务，逐步接收活动。这里可以先看早船回价，后来凭任务号接着改问时间。若团队已有独立的签批台，可以继续用它。</dd>
        <dt><code>app-server</code><span>谁能中断这一轮</span></dt>
        <dd>应用直连本地 Codex 进程，开线程、发起轮次、收事件、提供工具，也能中断和回应审批。这里点头会回到刚才的会话。应用要照看连接、显示待办，决定哪些操作必须等人。</dd>
      </dl>
      <p>读成“只有最后一种能显示进度”就错了。OpenAI 的另一篇文章还用 <code>codex exec</code> 输出逐条结构化事件，核对工具实际做过什么。能收到一行进度，和能把人的决定送回正在等候的那一轮，分属两个方向。上面只比较三份接法，没有穷举各版 CLI 和 SDK 的功能。</p>
      ${refs(own('s2-3','接入方式与取舍'),['source/OAI-09/s2-6','脚本也有事件流'],['source/OAI-06/s2-8','同一线程里的下一轮'])}

      <h3>改签单上有两个编号</h3>
      <p>运单号跟着货走，改签单号跟着这一次决定走。试两次“递交，但回报中断”。第一次请同事也订这一班，第二次自己办。各试一次先刷新看板、再查流水，也可以把顺序倒过来。哪一次已经能告诉同事“是我这张单办成的”？</p>
      <p>这里给货运系统加了一条业务规则。写入时把核对版本与修改放在一起办。批准的是第 4 版，轮到你时若已经是第 5 版，改签工具就不再写。即使两个人看中了同一班船，也要给每张改签单留下自己的处理结果。要是同事先订了别的班次，再按新版本比较一次。</p>
      <p>原文没规定审批能挂多久、怎样处理并发或丢失的回报。练习假定运单系统能按改签单号返回处理结果，而且这段时间没有第三个人改动。实际系统里，查不到结果就应保留“未知”。在能排除重复办理之前，不能仅凭超时又交一张新单。</p>
      ${refs(own('experiment','回到运单'),own('s6','哪些条件是另加的'),['learn/2/1/sec-1-2','工程 · 通知与动作的两种编号'],['source/DS-06/s2-2','业务工作与一次派工'])}
    </section>
    <section id="rt-proof">
      <h2>两幅图交代了分工，两组数字又能说明什么？</h2>
      <p>这份文章归档标注 2026 年 4 月 16 日，12 月 19 日收录。其中 GitHub 与 JetBrains 的 IDE 案例链接带有 7 月 7 日。仅凭这个日期，无法确定案例何时写进正文。以下按收录本读。两幅图只留下图注，前面的航线与操作由本站依文意另画。</p>
      <h3>把看板留给谁</h3>
      <p>图 1 把界面里的业务上下文、规则、工具交给应用。图 2 把它们放回运单。你点的是“比较改签”，看板带入单号与收货时间，货运系统提供查价和改签工具，调度员可以看清改哪张、补多少钱。即使把对话文字收起来，这些事仍要看得见。</p>
      <p>Codex 的 <b>Harness</b> 是包在模型周围的执行系统。它把一轮要求、查到的资料和下一步工具调用接起来，保留会话状态，报告进展，处理失败，按配置执行沙盒与审批规则。货运台仍要决定运行地点、能读哪些资料、哪些动作要签批，结果写回哪里。一个工具叫什么、谁维护它，不能替业务系统决定一次具体改签是否仍然有效。</p>
      <p>同样的分工可以换一副界面。客服选中工单，调出客户历史和产品记录，先给人看回复草稿。产品团队把任务移入就绪栏，再开始那张卡片约定范围内的工作。原文还举过一个值班队列的例子，开出处理工单之前要有人点头。</p>
      ${refs(own('s2-1','原件 36–46 行 · 可复用的循环'),own('s2-2','运行边界由谁定'),['learn/0/5/sec-5-3','全景 · 会话、执行与环境'])}
      <h3>从试点能借来哪句话</h3>
      <dl class="rt-studies">
        <dt>13.3% 到 38.3%</dt>
        <dd>第 42 行转述 GPT-5.6 Sol 在 ARC-AGI-3 上的得分。保留推理状态和压缩上下文一起改，得分高了 25 个百分点，输出 Token 约为原先的六分之一。这里没有单改一项的结果，也没有拿三种接法跑同一组题。</dd>
        <dt>7,000 份申报表</dt>
        <dd>第 101 行转述 Thrive Holdings 与 Crete 把从业者的反馈带进报税准备流程。试点处理了这些表，准备时间约少三分之一。没有给出复核时间占比、差错率或返工量，也没有说用的哪种接法。</dd>
      </dl>
      <p>三个公开例子里，第 100 行写明 Cisco 在 Cloud Control 的 App Builder 用了 SDK。另两例能说明 Codex 进了哪种工作环境。想知道接到自己的货运台值不值，我会测从点选运单到正确记录出现在看板花了多久，另数错单、重复改签和仍待核实的单子。</p>
      ${refs(own('s3-1','两项转述与三个公开例子'),own('s3-3','收录本引用的链接'))}
      <h3>有时先省下整套循环</h3>
      <p>若屏幕只要显示已经确定的船期，读运单就够了。Google Cloud 在一篇问答里也建议，固定提示就能应付的简单对话可以省掉完整 Harness。多问一句“两个码头的报价刚变，哪种补救还能赶上”，查资料、改方案和等人决定才各有用处。</p>
      <p>还要分开看运行维护。本文第 58–60 行说开源的是 Harness 与接入组件，列出 CLI、SDK 和 app-server。模型访问与托管服务另算。进程跑在本地，也不能据此推断推理全在本地。</p>
      <p>9 月 10 日的 Agents API 公测公告给出另一种分工。OpenAI 维护 Harness，开发者另选执行环境。物流公司 Nash 在公告里说，他们自己提供连接实际业务的工具和环境。若工作要跨几天、团队又不准备常驻维护进程，可以比较这条路。无论谁管进程，不能丢的仍是那张经手人看过的运单。</p>
      ${refs(['source/Goog-02/s4','何时不必用完整 Harness'],['source/OAI-12/s2-1','托管循环与运行环境'],own('s9-2','换接法后重新验证哪些事'))}
    </section>
    <section id="rt-atlas">
      <h2>地图上两个“柳塘”，点哪一个？</h2>
      <p>城南编辑部请你布置一块校图台。点一个地名，选接法，把人工确认放在合适的地方。只用刚才试过的三份接法，不另写交接程序。满足委托后，能不维护常驻会话就不维护，只收文件就够时也省去任务续接。</p>
      <p class="ft-note">地图、名称和委托为练习虚构。试跑会在需要人决定的地方停下。每次换委托都从同一份旧图开始。</p>
      ${lab('city')}
      <p>回到自己用的产品，找一个能点中的业务对象。谁可以先查，谁能批准，谁还在等这次决定？如果把最后一个问题交给现有的审批台，接入方式还要一样吗？</p>
      ${refs(own('s8-3','带一件自己的工作试一遍'),own('rt-layer','对照三种接法'),['learn/2/1/sec-1-1','工程 · 哪些记录得留下'])}
    </section>`
  }

  function mount(host){
    for(const area of host.querySelectorAll('[data-rt-area]')){
      const id=area.dataset.rtArea,pane=area.querySelector('[data-rt-pane]')
      const speak=area.querySelector('[role=status]'),[init,,step]=modules[id],undo=[]
      let s=init()
      function handle(e){
        const editing=e.type==='change'
        const el=e.target.closest(editing?'select[data-rt]':'button[data-rt]')
        if(!el||el.disabled||!pane.contains(el))return
        const key=el.dataset.rt,selecting=key.startsWith('cargo-')||key.startsWith('spot-')
        if(editing&&(!el.selectedOptions.length||el.value===s[key]))return
        if(selecting&&(el.getAttribute('aria-pressed')==='true'||s.pass))return
        const opened=[...pane.querySelectorAll('details[open]')].map(n=>n.dataset.rtFold)
        let focusKey='',say='',jump=false
        if(key.endsWith('-reset')){
          s=init()
          undo.length=0
          speak.textContent=''
          say=id==='dock'?'回到第 4 版展柜运单，本区记录清空。':'回到地图夜班，重置本区记录。'
          jump=true
        }else if(key.endsWith('-undo')){
          const prev=undo.pop()
          if(!prev)return
          s=prev.s
          focusKey=prev.key
          say='已退一步。'+(s.note?.t||(id==='dock'?name(s)+'，'+named(s.board):rounds[s.chapter].title))
          jump=true
        }else{
          undo.push({s,key})
          s=JSON.parse(JSON.stringify(s))
          step(s,key,el.value)
          if(editing||selecting){
            focusKey=key
            say=editing?el.selectedOptions[0].textContent:`已带入${id==='dock'?name(s):spots[s.picked]}。`
          }else if(key==='again'){
            say=`留存上一趟。第 ${s.run} 趟从${name(s)}第 4 版开始。`
            focusKey='cargo-'+s.item
            jump=true
          }else if(key==='show-next'||key==='retry-map'){
            jump=true
          }
        }
        featurePages.redraw(pane,inside(id,s,undo.length>0),el)
        if(!key.endsWith('-reset')){
          for(const d of pane.querySelectorAll('details'))if(opened.includes(d.dataset.rtFold))d.open=true
        }
        const get=k=>pane.querySelector(`[data-rt="${k}"]:not(:disabled)`)
        const target=(focusKey?get(focusKey):pane.querySelector('[data-rt-focus]'))||
          (id==='city'?pane.querySelector('[data-rt-brief]'):get('cargo-'+s.item))
        speak.textContent=say
        if(target!==host.ownerDocument.activeElement)target.focus({preventScroll:true})
        const rect=target.getBoundingClientRect()
        if(jump||target.hasAttribute('data-rt-focus')||rect.top<116||rect.bottom>window.innerHeight-30)
          target.scrollIntoView({block:'center',inline:'nearest'})
      }
      area.addEventListener('click',handle)
      area.addEventListener('change',handle)
    }
  }
  window.studyFeatures['OAI-07']={title,menu,render,mount}
})()

