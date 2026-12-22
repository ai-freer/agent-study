;(()=>{
  'use strict'
  const menu=[['experiment','两席归谁'],['sy-reel','原片在哪里'],['sy-work','交付给谁看'],['sy-proof','相差一秒的字样']]
  const link=(route,caption)=>`<a href="#${route}">${caption}</a>`
  const own=(where,caption)=>link('source/OAI-06/'+where,caption)
  const refs=(...links)=>`<p class="ft-source">${links.join('　')}</p>`
  const control=(k,label,attrs='')=>`<button type="button" data-sy="${k}" ${attrs}>${label}</button>`
  const choose=(k,label,yes)=>control(k,label,`aria-pressed="${yes}"`)
  const submit=(k,label)=>control(k,label,'class="ft-primary"')
  const field=(k,label,choices,value)=>`<label class="sy-field"><span>${label}</span><select name="sy-${k}" data-sy="${k}">${Object.entries(choices).map(([id,t])=>`<option value="${id}"${value===id?' selected':''}>${t}</option>`).join('')}</select></label>`
  const buttons=(...items)=>`<div class="ft-actions sy-buttons">${items.join('')}</div>`
  const more=(k,title,body)=>`<details class="sy-more" data-sy-more="${k}"><summary>${title}</summary>${body}</details>`
  const feedback=(key,title,body)=>`<div class="sy-result"><strong tabindex="-1" data-sy-focus aria-describedby="sy-info-${key}">${title}</strong><div id="sy-info-${key}">${body}</div></div>`
  const list=items=>`<ol class="sy-lines">${items.map(t=>`<li>${t}</li>`).join('')}</ol>`
  const states={active:'进行中',review:'待人审阅',done:'已完成',cancel:'已取消'}
  const terminal=state=>['done','cancel'].includes(state)
  const numbers=ids=>ids.length?ids.join('、')+' 号':'无'
  const same=(a,b)=>a.length===b.length&&a.every(k=>b.includes(k))
  const toggle=(arr,id)=>arr.includes(id)?arr.filter(n=>n!==id):[...arr,id].sort((a,b)=>a-b)

  // One poll on a fixed, bounded set. The active-state refresh and candidate
  // query are distinct reads. A failed refresh never changes the old snapshot.
  const tickets=[
    [17,'迁往 Vite','上轮已在跑'],
    [18,'升级 React','优先级 1，依赖 17'],
    [23,'校对提示语','优先级 2，09:00:17 建'],
    [24,'补操作演示','优先级 2，09:00:11 建'],
    [31,'重画导览图','优先级 3，已退回修改']
  ]
  const limits={'1':'最多 1 席','2':'最多 2 席'}
  const faults={ok:'都正常',status:'在跑状态刷新失败',preflight:'派发预检失败',candidates:'候选名单读取失败'}
  const reserve={free:'无人认领',queued:'已约 09:00:35 重试'}
  const boardStart=()=>({vite:'review',react:'todo',cap:'1',reads:'ok',slot:'free',picks:[],runs:[],shown:false})
  const phase=(state,id)=>id===17?state.vite:id===18?state.react:id===31?'active':'todo'
  const stateName=id=>id==='todo'?'待办':states[id]
  function poll(s){
    const busy=[],steps=[],unread=s.reads==='status'
    let count=0
    if(unread||s.vite==='active'){
      busy.push(17)
      steps.push([17,unread?'状态刷新失败，照上轮保留执行者和目录。不能靠这次失败推断看板没变。':'查到仍在进行中，原执行者继续占一席。认领还在，不会再派一次。'])
    }else{
      steps.push([17,terminal(s.vite)?`查到${states[s.vite]}，属终态。停下执行者，清理工作区，腾出一席。`:'查到待人审阅，移出活动范围。停下执行者，腾出一席，保留工作区。'])
    }
    const stop=s.reads==='preflight'?'派发预检失败。本轮没有去取候选。':s.reads==='candidates'?'候选读取失败。本轮没有可用的新名单。':''
    if(stop)steps.push([0,stop+'在此之前对 17 号的处理仍然有效。'])
    else {
      const entries=[{id:18,p:1,created:1},{id:23,p:2,created:17},{id:24,p:2,created:11},{id:31,p:3,created:0}]
      entries.sort((a,b)=>a.p-b.p||a.created-b.created||a.id-b.id)
      for(const {id} of entries){
        const todo=phase(s,id)==='todo'
        let why=''
        if(id===31&&s.slot==='queued')why='已认领，等 09:00:35 另查。预约不占运行席。'
        else if(id===18&&todo&&!terminal(s.vite))why=`仍是待办。前置 17 号处于${states[s.vite]}，没有进入终态。`
        else if(busy.length>=2)why='两席都满了，本轮轮不到它。'
        else if(todo&&count>=Number(s.cap))why=`全局还有空位，但待办已用满 ${s.cap} 席。`
        else{
          busy.push(id)
          if(todo)count++
          why=id===18?(todo?`前置${states[s.vite]}，通过待办的终态检查。`:'已在进行中，草案的待办阻塞规则没有拦它。'):
            id===24?'同为优先级 2，比 23 号早建 6 秒。':id===31?'进行中也能重新获派，不占待办配额。':'轮到它时，待办和全局都还有位置。'
          why+='本轮启动。'
        }
        steps.push([id,why])
      }
    }
    const edge=stop?'':[
      unread?'候选名单另取一次，前置状态可能比调度器为 17 号保留的旧快照更新。':'',
      s.vite==='cancel'&&s.react==='todo'?'取消也在默认终态表里。这道检查通过，仍要查构建结果才能知道迁移是否成功。':'',
      s.react==='active'&&!terminal(s.vite)?'18 号的依赖关系仍在。若业务要求等到迁移验收，团队还得另设开工条件。':''
    ].join('')
    return {busy,steps,edge,picks:[...s.picks],setup:`17 ${states[s.vite]}，18 ${stateName(s.react)}，待办 ${limits[s.cap]}，31 ${reserve[s.slot]}，本轮${faults[s.reads]}`}
  }
  function boardAction(s,k,val){
    s.shown=false
    if(k==='poll'){
      s.shown=true
      s.runs=[poll(s),...s.runs]
    }else if(k.startsWith('vote-'))s.picks=toggle(s.picks,Number(k.slice(5)))
    else s[k]=val
  }
  // Ticket trays are an unordered pair. Both written labels and line styles
  // survive removal of background colours. The dial marks a single poll.
  function trays(r){
    const tray=(x,y,n)=>{
      const filled=typeof n==='number'
      return `<g transform="translate(${x} ${y})" class="${filled?'sy-in':'sy-out'}">
        <path class="sy-card" d="M3 0H86L97 11V36H3Z"/>
        <path d="M86 0V11H97M13 10h18m-18 7h12m-12 7h18"/>
        <path class="sy-base" d="M0 32h29l5 4h32l5-4h29v10H0Z"/>
        <text x="57" y="24">${n??'空'}</text></g>`
    }
    return `<figure class="sy-machine">
      <div class="sy-poles"><b>轮询前 · 09:00:29</b><b>${r?'轮询后':'待推演'} · 09:00:30</b></div>
      <svg viewBox="0 0 336 109" role="img" aria-label="上轮只有 17 号在跑。${!r?'下一轮两席归属待推演。':r.busy.length?'本轮在跑的有 '+numbers(r.busy)+'，空 '+(2-r.busy.length)+' 席。':'本轮无人运行，两席都空。'}">
        ${tray(3,6,17)}${tray(3,60)}
        <g class="sy-clock"><path d="M106 27h6q9 0 9 9v9q0 9 8 9h9m-32 27h6q9 0 9-9v-9q0-9 8-9M198 54h9q8 0 8-9v-9q0-9 9-9h5m-22 27q8 0 8 9v9q0 9 9 9h5M224 22l5 5-5 5m0 44 5 5-5 5"/>
        <circle cx="168" cy="54" r="28"/><circle cx="168" cy="54" r="24"/>
        <path d="M168 33v4m0 34v4m-21-21h4m34 0h4M162 21h12m-6 0v5m21 5 5-5"/>
        <path stroke-width="2.8" d="M157 54h11v17"/><circle cx="168" cy="54" r="2"/></g>
        ${tray(233,6,r?r.busy[0]:'?')}${tray(233,60,r?r.busy[1]:'?')}
      </svg>
      <figcaption>两席只记正在运行的单号，上下不分先后。看板改列后，调度器还要读到变化。</figcaption>
    </figure>`
  }
  const pollNotes=r=>list(r.steps.map(([id,why])=>`<b>${id?id+' 号':'新派发'}</b>　${why}`))+(r.edge?`<p>${r.edge}</p>`:'')
  const pollLine=r=>`我选 ${numbers(r.picks)}，实际在跑 ${numbers(r.busy)}。`
  function boardView(s){
    const r=s.shown?s.runs[0]:null, previous=s.runs[r?1:0]
    const picks=tickets.map(([id,title,note])=>{
      const picked=s.picks.includes(id)
      const info=id===31?note+'，'+reserve[s.slot]:note
      return control('vote-'+id,`<span class="sy-no">${id}</span> <span class="sy-main"><b>${title}</b> · ${stateName(phase(s,id))} <small>${info}</small></span> <span class="sy-choice">${picked?'已圈':'圈入'}</span>`,`aria-pressed="${picked}"`)
    }).join('')
    const diff=r?(same(r.busy,r.picks)?'两席都判断对了。':`${r.picks.filter(n=>!r.busy.includes(n)).length?'多圈 '+numbers(r.picks.filter(n=>!r.busy.includes(n)))+'。':''}${r.busy.filter(n=>!r.picks.includes(n)).length?'漏圈 '+numbers(r.busy.filter(n=>!r.picks.includes(n)))+'。':''}`):''
    return `${trays(r)}
      <div class="sy-fields">
        ${field('vite','17 号现在是',states,s.vite)}
        ${field('react','18 号现在是',{todo:'待办',active:'进行中'},s.react)}
        ${field('cap','待办同时可用',limits,s.cap)}
      </div>
      ${more('faults','换一次读数或预约',`<div class="sy-fields sy-pair">${field('reads','本轮读取与校验',faults,s.reads)}${field('slot','31 号的认领',reserve,s.slot)}</div><p>在跑状态和候选名单分两次取。这里只让指定的那一步出错。17 号刚有进度，五张工单的必填项都齐。</p>`)}
      ${s.reads!=='ok'||s.slot!=='free'?`<p class="sy-meta">本轮变动　${faults[s.reads]}，31 号${reserve[s.slot]}。</p>`:''}
      <p class="sy-task">圈出轮询后会在跑的单号，再点一次取消。优先级数字小的先排，同级先看谁建得早。</p>
      <div class="sy-tickets">${picks}</div>
      <div class="sy-order"><span>我选　${numbers(s.picks)}</span>${submit('poll',s.picks.length?'按这次预测走一轮':'我猜两席都空，走一轮')}</div>
      ${r?feedback('board',diff+pollLine(r),pollNotes(r)):s.runs.length?'<p class="sy-meta">条件或圈选已变。仍从 09:00:29 起算，可以改选后再试。</p>':''}
      ${previous?`<div class="sy-memory"><b>上轮</b>　${pollLine(previous)}<br>${previous.setup}。</div>`:''}
      ${s.runs.length?more('polls','逐轮对照 · '+s.runs.length+' 次',s.runs.map((x,i)=>`<div class="sy-round"><b>第 ${s.runs.length-i} 次</b>　${pollLine(x)}<br>${x.setup}。${pollNotes(x)}</div>`).join('')):''}`
  }


  // One running issue, one available seat. A simulated clock advances to the
  // next scheduled event only. The state of a directory is independent of
  // both the saved review copy and the queue's in-memory claim.
  const policy={keep:'作为交接态',purge:'列入终态'}
  const filmStart=()=>({at:0,tick:5,board:'active',rule:'keep',dir:'original',seq:1,turn:1,failures:0,due:null,queue:'',log:[],saved:null})
  const finalHere=s=>terminal(s.board)||(s.board==='review'&&s.rule==='purge')
  const labelTime=t=>'+'+t+' 秒'
  const thread=s=>'线程 '+s.seq+' · 第 '+s.turn+' 回合'
  const runtime=s=>s.turn?thread(s):s.due!==null?`已认领，${labelTime(s.due)}${s.queue}`:'无人运行，认领已释放'
  const folder=s=>s.dir==='original'?'目录在，原片在':s.dir==='empty'?'重建目录，无原片':'目录已清，无原片'
  const nextEvent=s=>Math.min(s.tick,s.due??Infinity)
  const clockLabel=s=>s.due===s.tick?'轮询与'+s.queue:nextEvent(s)===s.tick?'轮询':s.queue
  const brief=s=>`${labelTime(s.at)} · ${states[s.board]}，${runtime(s)}。${folder(s)}。`
  function begin(s){
    const fresh=s.dir==='gone'
    if(fresh)s.dir='empty'
    s.turn=1
    s.seq++
    return `${fresh?'重建空目录，原片不会跟着回来。':s.dir==='original'?'复用旧目录，原片还在。':'复用现有目录，仍没有原片。'}${thread(s)}，重新给完整任务。`
  }
  function removeDir(s){
    if(s.dir==='gone')return '已经没有目录可清。'
    const note=s.dir==='original'?'清理工作区，本地原片也被清走。':'清理重建的空目录。'
    s.dir='gone'
    return note
  }
  function periodic(s){
    s.tick=s.at+30
    if(s.turn){
      if(s.board==='active')return '按在跑编号读到进行中。原线程继续，不再分派。'
      s.turn=0
      s.failures=0
      return `按在跑编号读到${states[s.board]}，停下执行者，释放认领。${finalHere(s)?'按终态处理。'+removeDir(s):'属于交接态，保留工作区。'}`
    }
    if(s.due!==null)return s.board==='active'?'活动名单里有这张单，重试仍占着认领，普通轮询不能抢跑。':'没有在跑的执行者可对账，活动名单也没这张单。预约仍等自己的时钟。'
    if(s.board==='active')return '本次取到活动单，有空位。'+begin(s)
    return '没有在跑的执行者可对账，活动名单也没这张单。普通轮询不会顺路清扫旧目录。'
  }
  function filmAction(s,key,val){
    if(key==='bookmark'){
      const saved={text:brief(s),log:s.log}
      Object.assign(s,filmStart(),{saved})
      return
    }
    const old=runtime(s)
    let event='',why=''
    if(key==='board'){
      s.board=val
      event='看板改成'+states[s.board]
      why=s.turn?'这次只改工单记录。调度器和执行者还没有读新状态。':'这次只改工单记录。眼下没有在跑的执行者，等下一次读取。'
    }else if(key==='rule'){
      s.rule=val
      event='待人审阅'+policy[s.rule]
      why='工作流已更新，下次判断用新规则。没有追改过去的处理。'
    }else if(key==='finish'){
      event=`${old} 正常结束`
      if(s.board==='active'&&s.turn<2){
        s.turn++
        why='回合结束时读到进行中，还有回合可用。在原线程继续，只补下一步提示。'
      }else{
        s.turn=0
        s.due=s.at+1
        s.queue='续查'
        s.failures=0
        why=(s.board==='active'?'已经用完两个回合。':'回合结束时读到'+states[s.board]+'，离开活动范围。')+'执行者正常退出，腾出席位。仍认领 1 秒，等活动名单复查。退出本身没有清理目录。'
      }
    }else if(key==='fail'){
      s.turn=0
      s.failures++
      const delay=Math.min(10*2**Math.min(5,s.failures-1),300)
      s.due=s.at+delay
      s.queue='重试'
      event=old+' 中断'
      why=`执行者异常退出，空出席位但保留认领和目录。连续第 ${s.failures} 次失败，等 ${delay} 秒再查活动名单。`
    }else if(key==='next'){
      const time=nextEvent(s)
      event=clockLabel(s)+'到时'
      s.at=time
      if(time===s.tick)why=periodic(s)
      if(time===s.due){
        why+='到期复查活动名单。'
        s.due=null
        s.queue=''
        if(s.board==='active')why+='找到了这张单，有空位。'+begin(s)
        else{
          s.failures=0
          why+='名单里没有这张单。释放认领，没查终态清单，也没清目录。'
        }
      }
    }else if(key==='restart'||key==='offline'){
      event=key==='offline'?'重启 · 终态清单没取到':'停旧服务再启动'
      const before=s.turn?'旧执行者已停。':s.due!==null?'旧预约随内存消失。':'先前没有在跑或预约的工作。'
      s.turn=0
      s.due=null
      s.queue=''
      s.failures=0
      why=before+'启动校验通过。'+(key==='offline'?'终态清单读取失败，记录警告并继续。':
        finalHere(s)?'启动清单列出这张终态单。'+removeDir(s):'启动时的终态清单没有这张单。')
      why+='立即轮询。'+periodic(s)
    }
    s.log=[...s.log,{time:s.at,event,why,after:brief(s)}]
  }
  function folderArt(s){
    const movie=s.dir==='original',empty=s.dir==='gone'
    return `<svg viewBox="0 0 100 74" aria-hidden="true" class="sy-art${empty?' sy-clear':''}">
      <path class="sy-rear" d="M8 63V16h30l7 8h43v39Z"/>
      ${movie?`<g transform="rotate(-7 52 28)"><path class="sy-film" d="M23 6h59v43H23Z"/>
        <path stroke-width="4" stroke-dasharray="4 4" d="M27 11h52M27 44h52"/>
        <path d="M27 16h51v23H27ZM45 16v23M64 16v23M29 34l6-9 8 9m5 0 6-11 7 11m6 0 5-8 4 8"/></g>`:''}
      <path class="sy-front" d="M8 63l7-28h28l4 5h49l-7 23Z"/>
      <path d="M20 48h13m-14 5h18M4 68h91"/>
      ${empty?'<path d="M22 63 78 12" class="sy-strike"/>':''}
    </svg>`
  }
  function pastFilm(rows){
    return list(rows.map(o=>`<b>${labelTime(o.time)} · ${o.event}</b><br>${o.why}<br><span class="sy-meta">${o.after}</span>`))
  }
  function filmView(s){
    const last=s.log.at(-1)
    return `${s.saved?`<div class="sy-memory"><b>上次留样</b>　${s.saved.text}${more('saved','看上次的顺序',pastFilm(s.saved.log))}</div>`:''}
      <div class="sy-clockline"><b>演示单 08　${labelTime(s.at)}</b><span>下次 · ${labelTime(nextEvent(s))} ${clockLabel(s)}</span></div>
      <div class="sy-projection">
        <div><small>执行与认领</small><b>${runtime(s)}</b><span>${s.turn?'占 1 席':'席位空着'}</span></div>
        <div class="sy-folder">${folderArt(s)}<div><small>08 号工作区</small><b>${folder(s)}</b></div></div>
        <div><small>审阅者手里</small><b>短片已收到</b><span>另存的副本</span></div>
      </div>
      <div class="sy-fields sy-pair">${field('board','工单现在在哪一列',states,s.board)}${field('rule','怎样对待「待人审阅」',policy,s.rule)}</div>
      ${buttons(...(s.turn?[control('finish','完成这回合'),control('fail','执行者异常退出')]:[]),submit('next',`走到 ${labelTime(nextEvent(s))} · ${clockLabel(s)}`),control('restart','停旧服务再启动'))}
      ${last?feedback('film',`${labelTime(last.time)} · ${last.event}`,`${last.why}<div class="sy-after">${runtime(s)}。${folder(s)}。短片仍在审阅者手里。</div>`):
        `<p class="sy-meta">${s.saved?'已留下上次的顺序。换个顺序再试，仍从第一回合开始。':'先改成「已完成」。看看轮询和回合结束，哪一个先读到新状态。'}</p>`}
      ${more('startloss','如果重启时没拿到终态清单',`<p>只让启动清单这一次读取失败。启动校验、随后的活动名单读取都正常。</p>${control('offline','按这个条件重启')}`)}
      ${s.log.length?more('movie','按顺序看这次经历 · '+s.log.length+' 步',pastFilm(s.log))+buttons(control('bookmark','留作对照，另走一遍')):''}`
  }


  // The two cases use the same strict comparison. All offsets are in
  // seconds from 10:00:00. Tracker edits are not execution events.
  const proofStart=()=>({variant:'base',stamp41:'',stamp42:'',take41:'',take42:'',baseline:false,shown:false,missing:false,log:[]})
  const variants={base:'原记录',early:'轮询提前 1 秒',note:'只把 41 号留言推迟 1 秒',late:'轮询推迟 1 秒'}
  const tickDelta=s=>s.variant==='early'?-1:s.variant==='late'?1:0
  const atClock=t=>new Date((36000+t)*1000).toISOString().slice(11,19)
  const evidence=(id,s)=>id===41?[
    ['start',-301,'执行者启动'],['note',s.variant==='note'?-39:-40,'编辑留言'],['done',-18,'看板转 Done']
  ]:[
    ['start',-340,'执行者启动'],['event',-300,'最近一次执行事件'],['done',-13,'看板转 Done']
  ]
  const keepName=k=>k==='keep'?'能取':'取不到'
  function assess(id,s){
    const stamps=evidence(id,s)
    const [source,t]=stamps.find(([k])=>k==='event')||stamps[0]
    const elapsed=tickDelta(s)-t,stalled=elapsed>300
    const [kind,when,label]=stamps.find(([k])=>k===s['stamp'+id])
    const used=kind===source,choice=s['take'+id],right=(choice==='keep')===stalled
    const grade=used?(right?'判断和起点相符。':'起点可留，取样判断要改。'):(right?'取样判断可留，起点要改。':'取样判断和起点都要再查。')
    const reason=['note','done'].includes(kind)?'这是看板上的变动，执行者没有在这时报告进度。':
      !used?'启动之后还有执行者报来的事件。':
      !right?`间隔 ${elapsed} 秒。先核对是否严格超过阈值，再看谁还在第二步的名单里。`:
      stalled?`已经 ${elapsed} 秒没有新事件。先停下排重试，查终态时它已不在运行名单里。`:
      `间隔 ${elapsed} 秒，${elapsed===300?'恰好到线':'还没到线'}。它仍在运行名单里，随后查到 Done，清理目录。`
    return {pass:used&&right,stalled,line:`<b>${id} 号 · ${grade}</b><br>你选 ${atClock(when)} ${label}、${keepName(choice)}。${reason}`}
  }
  function proofAction(s,k){
    s.shown=false
    s.missing=false
    const [kind,id,val]=k.split('-')
    if(kind==='test'){
      if(!s.stamp41||!s.stamp42||!s.take41||!s.take42){s.missing=true;return}
      const reports=[assess(41,s),assess(42,s)]
      const ok=reports.every(r=>r.pass)
      const count=reports.filter(r=>r.stalled).length
      const msg=!ok?'先核对每张工单的记录。':!s.baseline?'这轮核对成立。再换一次时间。':count===2?'两张都还能取样。':count===1?'判断成立，能取的仍只有一张。':'这次两张都取不到。'
      const note=!ok?'':count===2?'两张都先排了重试。以后即使复查发现不在活动名单，也不靠那次复查清目录。若服务重启并读到终态，目录就可能消失。':
        count===1?'41 号还留着目录。试着只改一条时间记录，让两张字样都能暂时取回。':'两张都留在运行名单里走到第二步。试试另一个时点。'
      const data={title:variants[s.variant]+' · '+atClock(tickDelta(s))+'　'+msg,body:list(reports.map(r=>r.line))+(note?`<p>${note}</p>`:'')}
      s.log=[data,...s.log]
      s.shown=true
      if(ok&&s.variant==='base')s.baseline=true
    }else if(kind==='case'){
      Object.assign(s,proofStart(),{variant:id,baseline:true,log:s.log})
    }else{
      const key=kind+id
      s[key]=s[key]===val?'':val
    }
  }
  function proofRow(s,id){
    const rows=evidence(id,s)
    const stamps=rows.map(([key,t,label])=>choose('stamp-'+id+'-'+key,`<span>${atClock(t)}</span> ${label}`,s['stamp'+id]===key))
    return `<fieldset class="sy-proof"><legend>${id} 号 · ${id===41?'「雨」字样':'「雪」字样'}</legend>
      <p>${id===41?'从启动到这轮轮询，没收到执行事件。':'启动后收到过执行事件。'}</p>
      <div class="sy-stamps">${stamps.join('')}</div>
      <div class="sy-answer"><span>轮询后</span>${choose('take-'+id+'-keep','能取',s['take'+id]==='keep')}${choose('take-'+id+'-lost','取不到',s['take'+id]==='lost')}</div></fieldset>`
  }
  function proofView(s){
    const result=s.shown?s.log[0]:null
    return `${s.baseline?`<p class="sy-task">让两张字样都能暂时取回。任选一种时间修正，再按记录判断。每种修正都从原记录出发。</p>
      ${buttons(...Object.entries(variants).map(([k,v])=>choose('case-'+k,v,s.variant===k)))}`:''}
      <div class="sy-clockline"><b>轮询 ${atClock(tickDelta(s))}</b><span>停滞阈值 300 秒</span></div>
      <p class="sy-task">每张单点一行，选出计算停滞的起点，再判断轮询刚结束时能否从本地取到字样。</p>
      <div class="sy-proofs">${proofRow(s,41)}${proofRow(s,42)}</div>
      ${buttons(submit('test','按这两份记录核对'))}
      ${result?feedback('proof',result.title,result.body):s.missing?feedback('proof','还没有填完。',[41,42].map(id=>`${id} 号${!s['stamp'+id]?(!s['take'+id]?'还缺起点和判断':'还缺计时起点'):!s['take'+id]?'还缺能否取样的判断':'已选齐'}。`).join('')):''}
      ${s.log.length?more('proofs','核对历次判断 · '+s.log.length+' 次',s.log.map(x=>`<div class="sy-round"><b>${x.title}</b>${x.body}</div>`).join('')):''}`
  }
  const units={
    board:{start:boardStart,draw:boardView,apply:boardAction,reset:'重排五张单'},
    film:{start:filmStart,draw:filmView,apply:filmAction,reset:'重置演示单'},
    proof:{start:proofStart,draw:proofView,apply:proofAction,reset:'重置两份记录'}
  }
  const content=(u,s,back)=>u.draw(s)+`<div class="sy-back">${control('undo','退回一步',back?'class="ft-text"':'class="ft-text" disabled')}${control('reset',u.reset,'class="ft-reset"')}</div>`
  const panel=id=>`<div class="sy-unit" data-sy-unit="${id}"><div class="sy-live" role="status" aria-atomic="true"></div><div class="sy-body">${content(units[id],units[id].start(),false)}</div></div>`


  function render(){
    return `<section id="experiment">
      <h2>迁移交给人看了，升级能开工吗？</h2>
      <p class="ft-intro">OpenAI 团队用 Symphony 从看板派工。试着接手一次升级。上轮只有 17 号在跑，刚刚转到「待人审阅」。18 号优先级最高，却得等 17 号。下一秒再读看板，谁能拿到位置？</p>
      <p>按下面的模拟看板，最多两项同时跑。<b>待办和进行中</b>都可以领，待办另有名额限制，还要看前置单有没有进入终态。待人审阅是交接，已完成和已取消都算终态。</p>
      ${panel('board')}
      <p class="ft-note">OpenAI 团队确实让 React 升级等 Vite 迁移。单号、辅助任务、时刻、两席和待办配额是这里的假设。31 号是审阅后退回的工作。全页只在内存里推演，不连接看板、启动服务或操作文件。</p>
      <h3>两种空位</h3>
      <p>把 17 号从待人审阅换成已完成，保留你圈的单号，再走一轮。接着只把待办名额从一席改成两席。哪一次改变了 18 号的资格，哪一次让另一张待办也挤得进来？</p>
      <p>Symphony 的调度器每隔一段时间来读一次工单，这叫轮询。它先核对还在跑的工作，再检查本轮能否派发，取活动名单，按优先级、创建时间、工单编号排序。每发一张，后面可用的位置就少一个。<b>已经认领、还在等重试的工单</b>不能再领，却不占运行席。内部的 claimed 包含了这些预约，running 只列在跑的。completed 只是记账。</p>
      <p>打开「换一次读数或预约」，让在跑状态刷新失败。再换成派发预检失败。前者影响核对旧工作，后者挡住新工作。若 17 号被取消，18 号还可能越过依赖检查。此时我会先查迁移产物能否构建，再决定是否让升级继续。</p>
      <p>文章里的规划 Agent 先交方案，人认可后才列出子任务和依赖。草案 §8.2 只给待办（Todo）写了这条前置检查，读的是工单上的 blocked_by。把 18 号改成进行中（In Progress），看看未完成的前置还能不能拦它。需要全程等验收的团队，要另定暂停条件。</p>
      ${refs(own('s2-6','草案 §8 · 轮询与认领'),own('s2-3','稳定 ID 与工单号'),link('learn/0/8/sec-8-3','全景 · 看板能决定什么'))}
    </section>
    <section id="sy-reel">
      <h2>同样写着 Done，为什么有时找不到原片？</h2>
      <p class="ft-intro">另看 08 号。它要交一段新版导览的演示。审阅者已经收到剪短的副本，完整原片只在这张单的工作区。你可以先让执行者结束回合，也可以先改看板。</p>
      <p>从同一现场走两遍。两次都先把单改成已完成。第一遍等调度器来查。留作对照后，第二遍让执行者先完成当前回合，再推进时钟。<b>哪一遍还能补剪？</b></p>
      ${panel('film')}
      <p class="ft-note">点「走到」才推进时钟，其余动作按点击先后发生在当前秒。首轮轮询还差 5 秒，随后每 30 秒一次。重启会先停旧执行者，立即轮询。只有这张单，活动时有位置。示例把每次运行限为两回合，关闭停滞检查，不另写原片。</p>
      ${more('clock-notes','核对演示用的约定',`<p>本例连续失败的重试号从 1 起，正常退出或重启后重新计。轮询与重试同秒时，先轮询，再处理预约。这个顺序与计号约定是为了重放，草案没有规定全部并发细节。重启后的线程编号为方便比对接着编，不代表服务记得旧线程。切换「待人审阅」规则视为一次有效的工作流更新。</p>`)}
      <h3>三次看板读取，问的是三件事</h3>
      <dl class="sy-reading">
        <dt>轮询，按在跑的编号查</dt><dd>还在活动范围，更新快照。进了终态，停下并清理。既不活动也没终结，停下却保留工作区。查不成就保留仍在跑的执行者，下轮再试。</dd>
        <dt>预约到时，查活动名单</dt><dd>按内部 ID 找这张单。找不到就释放认领。缺席可能是待人审阅，也可能已关闭。这次没有取终态清单。仍有资格却没有空位，就重新排队。</dd>
        <dt>服务启动，另查终态清单</dt><dd>启动校验通过后，按终态单号清理遗留工作区。清单取不到，记警告，继续启动。试试让一份留存的原片经历两种重启。</dd>
      </dl>
      <p>没有专门的调度数据库也能重新排班。工单系统留着业务进展，本地目录保留文件，内存里的预约却可能随重启消失。即使重新建好同名目录，审阅者手里的短片也变不回原片。</p>
      <p>再试一次只把「待人审阅」列入终态。不改已发生的步骤，下一次读到它的时机，决定这条新规则何时会动到原片。</p>
      ${refs(own('s2-6','§8.4–8.6 · 重试、对账与启动清理'),own('s2-7','§9 · 工作区复用'),link('learn/1/4/sec-4-4','产品 · 中断后究竟续上什么'),link('learn/2/1/sec-1-5','工程 · 恢复分哪几层'))}
      <h3>回合结束后，谁接着做？</h3>
      <p>让 08 号保持进行中，连续完成两个回合。第一次，执行者重读工单，在同一线程只补一段继续工作的提示。第二次，达到这里的上限，执行者退出。等 <b>1 秒</b>再查活动名单，可能是新线程在原目录重新拿到完整任务。</p>
      <p>从起点换成异常退出，第一次要等 10 秒。第 5 秒的轮询能看到活动单，仍有一项认领要顾及。失败后的等待从 10、20、40、80、160 秒逐次翻倍，默认封顶 300 秒。这个上限和下文的停滞阈值恰巧相等，管的是两件事。</p>
      ${more('runner','沿着 08 号读一遍运行约定',`<p>本地归档的 Draft v1 里，§6.4 速查表列出默认并发 10、每次运行最多 20 回合。§7.1 提到这项回合限制，§5.3.5 的参数列表里却没有它。换实现要重新核对。</p>
        <p>仓库里的 WORKFLOW.md 可以用 YAML 文件头写配置，正文给出任务模板。启动时校验失败就停止启动。运行中重载无效，报错并保留上一份有效配置。派发前预检失败则跳过本轮新派发。单项任务的模板用了未知字段，只让该次尝试失败。</p>
        <p>工单内部 ID 管认领，用于查单。人读的工单号经过字符整理，用作工作区名。执行目录必须就是这张单的工作区，且在工作区根目录下。仅新建时跑 after_create，每次尝试前跑 before_run，两处出错分别中止创建或当次尝试。after_run、before_remove 出错只记日志。如何同步仓库留给实现决定。</p>
        <p>执行器通过 Codex App Server 先初始化，收到回应后通知初始化完成，再开线程、开回合。线程号与回合号合起来标记当前会话。同一次运行可以换回合而保留线程。</p>
        <p>§13.5 讲的是面板统计。若同一线程先后报告累计 120、120、175 个 Token，后两次只多出 0、55。另有一条“上轮用了 55”也不加进去。这些读数不能替代正式费用或人审结论。</p>`)}
      ${refs(own('s2-4','§5–6 · 工作流配置'),own('s2-5','§7 · 内部认领与回合'),own('s2-8','§10 · 启动与续轮'),own('s2-9','§11、13 · 查单与读数'),own('sy-reel','回到 08 号'))}
    </section>
    <section id="sy-work">
      <h2>从五个窗口里腾出手来，接下来审什么？</h2>
      <p>OpenAI 团队先把一个仓库的代码都交给 Codex 生成，补上测试、文档和检查。后来人忙着从一个会话跳到另一个。按他们的经验，大多数人同时照看三到五个会话还算舒服，再多就容易忘记谁在做什么。</p>
      <p>他们把 Linear 工单当成交付单位。一个问题可以跨仓库产出几条 PR，也可以只交调研报告。产品经理和设计师能直接提需求，收回真实产品的演示视频。调度器读看板、管席位，写进度、挂 PR 和交审通常由 Agent 借助工作流工具完成。待人审阅（Human Review）可以是这次委托的交接点。</p>
      <p>这也解释了文里看似相反的两句话。看板状态决定几时能领、几时该停。领到以后，却可以只给清楚的目标，让执行者读评审意见、处理 CI 失败、回改多处。把人从过程里移开，少了一次中途纠偏的机会。遇到跑偏，团队补上端到端测试、冒烟检查和验收说明。目标本身还在变，我会先和工程师一起试，再考虑交给后台。</p>
      <figure class="sy-volume"><div><b>+500%</b><span>部分团队，前三周<br>已合入的 PR 数量</span></div>
        <figcaption>文章第 88 行。没有公布起始数、团队数或人审用时。假设起点是 10 条，增长 500% 后就是 60 条。六十项各一条，十项各六条，都能得到这个读数。两种拆法都是举例。</figcaption>
      </figure>
      <p>若要试着增加并发，我会固定一批相近的需求，按每周真正通过验收的工单数、每项人审分钟、退回与回滚分别记账。若合入更多、验收没增加、待审时间反而拉长，先解决评审排队。Anthropic 的另一个团队每天为 CI 做约 2,500 万次检出，连取到代码都成了瓶颈。他们明确说那种负载很特殊。</p>
      <p>还有一种损失藏在重启里。假如审阅者已经收到短片，进度却没写回，重新领到 08 号能否再交一次？DeepSeek 的原型让 Outbox 在同一笔事务里保存消息记录、排入投递任务，按同一个 ID 防重复排队。要确认对方是否已经收到，仍得看实际回执。遇到交付状态不明，我会保留材料，先查之前那份去了哪里。</p>
      ${refs(own('s3-1','原文数字与限制'),own('s6','哪些成本还不知道'),link('source/Anth-20/s1','另一种负载 · 检出'),link('source/DS-12/s2-4','原型 007 · 消息回执'),own('s9-2','再读 · 哪些条件变了'))}
      ${more('edition','核对这份草案的版本与出处',`<p>这里按 2026 年 12 月 19 日归档的博客及其中第 120–1484 行、止于 §13.6 的 Symphony Service Specification，Draft v1 解读。归档元数据写 4 月 6 日，正文抬头写 4 月 27 日。文末 4 月 23 日是社区关注数的截止日。仅凭归档无法确定页面改动经过。</p>
        <p>团队起初用一个会话轮流看单，后来接进已有工程环境，再把服务约定抽成 SPEC.md。参考实现用 Elixir。文末第 1494 行还提到用 TypeScript、Go、Rust、Java、Python 实现来找歧义。作者无意把 Symphony 当独立产品长期维护。这里没有据此推定当前仓库仍照此执行。</p>`)}
      ${refs(own('s2-1','从会话到参考实现'),own('s2-2','谁来写工单'),own('s3-2','归档与原文入口'))}
    </section>
    <section id="sy-proof">
      <h2>两张字样都关单了，哪张还能取？</h2>
      <p class="ft-intro">字库组在两个工作区各留了一份本地校样。两张工单刚改成 Done。上一轮两名执行者都在，查单正常，没有其他退出、重启或备份。编辑想在这轮轮询之后取回字样。</p>
      <p>这一次启用草案 §8.5 的停滞检查。先看距离最近一次执行事件过了多久。没收到过事件就从启动算。<b>超过</b>阈值的先停止、排重试。随后只按仍在运行的编号查最新状态。</p>
      ${panel('proof')}
      <p class="ft-note">两张单与日志为独立练习，时间精确到整秒。改时间只是在比较不同的记录。重要校样应在交审前另存。</p>
      ${refs(own('s2-6','§8.5 · 两步对账'),own('sy-reel','回看原片的去留'),own('experiment','重排两席'))}
    </section>`
  }


  function mount(host){
    for(const zone of host.querySelectorAll('[data-sy-unit]')){
      const id=zone.dataset.syUnit,u=units[id],root=zone.querySelector('.sy-body')
      const live=zone.querySelector('.sy-live'),history=[]
      let s=u.start()
      const find=k=>root.querySelector(`[data-sy="${k}"]`)
      const active=()=>host.ownerDocument.activeElement
      function handle(e){
        const edit=e.type==='change'
        const el=e.target.closest(edit?'select[data-sy]':'button[data-sy]')
        if(!el||!root.contains(el)||el.disabled)return
        const key=el.dataset.sy
        if(edit&&(!el.selectedOptions.length||s[key]===el.value))return
        if(key==='case-'+s.variant)return
        const opened=[...root.querySelectorAll('details[open]')].map(d=>d.dataset.syMore)
        const reset=key==='reset',undo=key==='undo'
        let message='',targetKey=key
        if(reset){
          s=u.start();history.length=0
          message='本段已重置，旧推演已清空。'
        }else if(undo){
          if(!history.length)return
          const prior=history.pop()
          s=prior.s;targetKey=prior.key
          message='已退回上一步。'+(id==='film'?brief(s):id==='board'?'本轮圈选 '+numbers(s.picks)+'。':variants[s.variant]+'。')
        }else{
          history.push({s,key})
          s={...s}
          u.apply(s,key,el.value)
          if(edit)message=el.labels[0].querySelector('span').textContent+'，'+el.selectedOptions[0].textContent+'。'+(id==='film'?s.log.at(-1).why:'按预测再走一轮。')
          else if(key.startsWith('vote-'))message='我选 '+numbers(s.picks)+'。'
          else if(key==='bookmark')message='上次结果已留存，回到同一张演示单的起点。'
          else if(key.startsWith('case-'))message=variants[s.variant]+'，现按 '+atClock(tickDelta(s))+' 轮询。请重新判读。'
        }
        featurePages.redraw(root,content(u,s,history.length>0),el)
        if(!reset&&key!=='bookmark')for(const d of root.querySelectorAll('details')){
          if(opened.includes(d.dataset.syMore)||d.contains(find(targetKey)))d.open=true
        }
        const result=!edit&&!reset&&!undo&&root.querySelector('[data-sy-focus]')
        const first=root.querySelector('select, button:not(:disabled)')
        const next=reset||key==='bookmark'?first:result||find(targetKey)||first
        live.textContent=message
        if(active()!==next)next.focus({preventScroll:true})
        const box=next.getBoundingClientRect()
        if(result||box.top<108||box.bottom>window.innerHeight-32)next.scrollIntoView({block:'center',inline:'nearest'})
      }
      zone.addEventListener('click',handle)
      zone.addEventListener('change',handle)
    }
  }
  window.studyFeatures['OAI-06']={title:'工单关了，演示原片还在吗？',menu,render,mount}
})()

