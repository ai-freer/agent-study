;(()=>{
  'use strict'
  const menu=[['experiment','同一张合稿纸'],['ms-seats','七份稿，几人先开工'],['ms-record','轮次里留了谁的名字'],['ms-birds','观鸟图交给谁']]
  const button=(key,label,cls='',attrs='')=>`<button type="button" data-ms="${key}" class="${cls}" ${attrs}>${label}</button>`
  const primary=(key,label)=>button(key,label,'ft-primary')
  const pick=(key,label,on,cls='')=>button(key,label,cls,`aria-pressed="${on}"`)
  const row=(...children)=>`<div class="ft-actions">${children.join('')}</div>`
  const select=(key,label,options,value)=>`<label class="ms-field"><span>${label}</span>
    <select name="ms-${key}" data-ms="${key}">${options.map(([v,t])=>`<option value="${v}"${v===value?' selected':''}>${t}</option>`).join('')}</select></label>`
  const ref=(to,title)=>`<a href="#${to.startsWith('learn/')?'':'source/'}${to}">${title}</a>`
  const own=(id,title)=>ref('OAI-14/'+id,title)
  const sources=(...links)=>`<p class="ft-source">${links.join('　')}</p>`
  const clone=x=>JSON.parse(JSON.stringify(x))
  const answer=(key,result)=>result?`<div data-ms-result="${key}" class="ms-result">
    <strong tabindex="-1" aria-describedby="ms-${key}-explain">${result[0]}</strong>
    <div id="ms-${key}-explain">${result[1]}</div></div>`:''
  function log(s,title){
    return s.log.length?`<details class="ms-history"><summary>${title} · ${s.log.length} 次</summary>
      <ol>${s.log.map(([label,detail])=>`<li><b>${label}</b><div>${detail}</div></li>`).join('')}</ol></details>`:''
  }

  // Both editors start with a copy of the same empty page. Whole-page replacement
  // and the timing of the two reports are assumptions of this exercise.
  const titles={A:'搜索',B:'导出'}
  const body={
    A:'可按日期筛选。原有查询继续可用。',
    B:'导出改为返回下载地址。客户端须按地址取文件。'
  }
  const editors=['A','B']
  const other=k=>k==='A'?'B':'A'
  const list=keys=>keys.length?keys.join('、'):'空白'
  const stamp=keys=>keys.length===2?'两条都在':keys.length?'只剩 '+keys[0]:'尚未落笔'
  const freshPaper=(n=17)=>({n,first:'',second:'ready',refresh:false,writes:[],taken:false,
    guess:'',lookup:0,passed:false,result:null})
  const latest=s=>s.writes.at(-1)?.lines||[]
  const written=(s,k)=>s.writes.find(w=>w.author===k)
  const running=s=>['ready','open','interrupt'].includes(s.second)
  function proof(s,k){
    const entry=written(s,k)
    const base=entry?.base??(s.first&&s.refresh?1:0)
    const lines=editors.filter(i=>i===k||(base&&i===s.first))
    const status=entry?s.second==='late'&&s.first!==k?'已写，随后停笔':'已写并回报':
      s.second==='stopped'?'未写，已停笔':s.second==='interrupt'?'等停笔确认':'副本待存'
    return {base,lines,status}
  }
  const reports=s=>s.first?(s.second==='both'?editors:[s.first]):[]
  function recordWrite(s,author){
    const index=s.writes.length
    const {base,lines}=author==='main'?{base:index,lines:[...editors]}:proof(s,author)
    s.writes.push({author,base,lines,turn:`T${s.n}-${[43,18,62][index]}`})
  }
  function checkPaper(s){
    const missing=editors.filter(k=>!latest(s).includes(k))
    if(running(s)){
      const note=s.second==='interrupt'?'中断动作有了回音，还没确认停笔和在途保存的先后。':
        s.first?`只收到了 ${s.first} 的回报，还在等 ${other(s.first)}。`:'还没收到任何一人的回报。'
      return ['先留在编辑部。',`${note}目前看到的共享页是第 ${s.writes.length} 版，还缺 ${list(missing)}。`]
    }
    if(!s.taken&&(missing.length||s.second!=='both')){
      const gap=missing.length?`共享页第 ${s.writes.length} 版缺 ${list(missing)}。`:'两条文字都在。'
      const receipt=s.second==='both'?'两人确实各自汇报了。':`没有 ${other(s.first)} 的交稿回报。`
      return ['暂缓交稿。',receipt+gap+'主笔可以按两段原文接手复核。']
    }
    s.passed=true
    return ['这版可交内部校对。',`主笔核过第 ${s.writes.length} 版的 A、B 和原文。`+
      (s.taken?'主笔的补核单独记下，原来的回报数不变。':'两份交稿回报齐了。')+'合稿保留日期筛选和按地址取文件两条说明。']
  }
  function writing(s,k){
    if(!k.startsWith('turn-'))s.result=null
    if(k==='again'){
      Object.assign(s,freshPaper(s.n+1))
      return
    }
    if(k.startsWith('turn-')){
      s.lookup=Number(k.slice(5))
      return
    }
    s.lookup=0
    if(k.startsWith('save-')){
      s.first=k.slice(5)
      recordWrite(s,s.first)
      s.second='open'
      s.result=[`${s.first} 存成第 1 版。`,`等待动作传来 <code>item.done</code>。${other(s.first)} 手里的副本仍从第 0 版起笔。`]
    }else if(k==='reread'){
      s.refresh=true
      s.result=[`${other(s.first)} 重读了第 1 版。`,`把自己的文字补在这份副本上。共享页还没有发生第二次保存。`]
    }else if(k.startsWith('expect-')){
      s.guess=k.slice(7)
      const second=other(s.first)
      recordWrite(s,second)
      s.second='both'
      const actual=latest(s).join('')
      const verdict=actual===s.guess?'猜中了。':`你猜${stamp(s.guess.split(''))}。`
      s.result=[`存完第 2 版，${stamp(latest(s))}。`,verdict+
        (s.refresh?`${second} 从第 1 版接着写，保留了 ${s.first}。`:
          `${second} 整页存回的是从第 0 版改出的副本，覆盖了 ${s.first} 的文字。`)+'两人各交了一份回报。']
    }else if(k==='interrupt'){
      s.second='interrupt'
      s.result=['中断动作结束了。','现在还不能确定那笔写入的结果。挑一种现场记录继续看。']
    }else if(k==='stopped'){
      s.second='stopped'
      s.result=[`${other(s.first)} 在写入前停笔。`,`现场只存过第 1 版。${s.first} 的文字留在纸上。另一份副本没有写入。`]
    }else if(k==='late'){
      recordWrite(s,other(s.first))
      s.second='late'
      s.result=['在途保存生效后才停笔。',`第 2 版${stamp(latest(s))}。${other(s.first)} 没来得及交回报告。中断没有撤销这次保存。`]
    }else if(k==='repair'){
      const missing=editors.filter(i=>!latest(s).includes(i))
      if(missing.length)recordWrite(s,'main')
      s.taken=true
      s.result=missing.length?[`主笔补入 ${list(missing)}，另存第 ${s.writes.length} 版。`,
        '主笔读了最新稿和两段原文，补核两条。之前的写入仍在逐笔记录里。']:
        ['主笔核过两段文字，不必重写。','两段文字都与原文一致。主笔接手了未回报的那一项，另留复核记录。']
    }else if(k==='check'){
      s.result=checkPaper(s)
      const trace=s.writes.map((w,i)=>`${w.author==='main'?'主笔':w.author} 读 ${w.base} 存 ${i+1}，留 ${list(w.lines)}`).join('。')
      const stop={interrupt:'请求中断，未确认。',stopped:'写入前停笔。',late:'写完才停。'}[s.second]||''
      const guess=s.guess?`第二笔前猜${stamp(s.guess.split(''))}。`:''
      s.log.push([`会话 S${s.n} · 第 ${s.writes.length} 版 · ${s.result[0]}`,
        (trace?trace+'。':'未写入。')+stop+guess+`收到 ${reports(s).length} 份回报。`+s.result[1]])
    }
  }
  function slip(s,k){
    const {base,lines,status}=proof(s,k)
    return `<div class="ms-proof" data-ms-proof="${k}">
      <div><b>${k} · ${titles[k]}</b><span>${status}</span></div>
      <small>从第 ${base} 版起笔</small>
      <div class="ms-score" aria-label="副本内容">${editors.map(id=>`<span data-has="${lines.includes(id)}">${lines.includes(id)?id:'—'}</span>`).join('')}</div>
      <span>副本有 ${list(lines)}</span>
    </div>`
  }
  function connection(s,k){
    const w=written(s,k)
    return `<svg viewBox="0 0 28 32" aria-hidden="true" class="ms-stem">
      <path d="M14 1V29" ${w?'':'stroke-dasharray="3 4"'}></path>
      ${w?'<path d="M8 23L14 29L20 23"/>':'<circle cx="14" cy="27" r="3"/>'}</svg>`
  }
  function paperFig(s){
    const page=latest(s)
    return `<figure class="ms-paper">
      <div class="ms-proofpair">${editors.map(k=>slip(s,k)).join('')}</div>
      <div class="ms-stems">${editors.map(k=>connection(s,k)).join('')}</div>
      <div class="ms-sheet" data-ms-version="${s.writes.length}">
        <div><strong>更新说明</strong><span>共享页 · 第 ${s.writes.length} 版</span></div>
        ${editors.map(k=>`<div data-ms-line="${k}" data-has="${page.includes(k)}"><b>${k}</b>
          <span>${page.includes(k)?body[k]:'空行'}</span></div>`).join('')}
      </div>
      <figcaption>会话 S${s.n}。虚线还没写，实线已经写过。已收 ${reports(s).length} 份回报${s.taken?'，另有主笔复核':''}。</figcaption>
    </figure>`
  }
  function trail(s){
    if(!s.writes.length)return ''
    const id={A:'u8',B:'u3',main:'null'}
    return `<details class="ms-trail"><summary>逐笔查保存记录 · ${s.writes.length} 笔</summary>
      <p>会话 S${s.n}，A 分给 u8，B 分给 u3。各选一条命令，查这笔写入所属的轮次。</p>
      ${s.writes.map((w,i)=>`<div class="ms-turn">${pick('turn-'+(i+1),`查 ${w.turn} · 写第 ${i+1} 版`,s.lookup===i+1)}
        <div>底稿第 ${w.base} 版，落纸 ${list(w.lines)}。</div>${s.lookup===i+1?
          `<p class="ms-turnresult" tabindex="-1">S${s.n} / ${w.turn}　<code>turn.subagent_id</code> 为 <code>${id[w.author]}</code>，由${w.author==='main'?'主笔':w.author+' 稿助手'}执行。</p>`:''}</div>`).join('')}
      <p class="ft-note">编号和读写记录由演练给出。归档第 397–419 行说明如何用会话与轮次查执行者。</p>
    </details>`
  }
  function paper(s){
    const next=other(s.first)
    let tools=''
    if(!s.first)tools=row(...editors.map(k=>button('save-'+k,`让 ${k} 先存`)))
    else if(s.second==='open')tools=`<p>让 ${next} 把手里的副本整页存回。你猜纸上会剩什么？点预测就存。</p>
      ${row(...['A','B','AB'].map(g=>button('expect-'+g,g==='AB'?'两条都在':'只剩 '+g)))}
      ${row(s.refresh?'':button('reread',`先让 ${next} 重读最新稿`),button('interrupt',`请 ${next} 停笔`))}`
    else if(s.second==='interrupt')tools=row(button('stopped','确认在写入前停下'),button('late','确认写完才停下'))
    else if(!s.taken&&(latest(s).length<2||s.second!=='both'))tools=row(button('repair','主笔对原文，缺哪条补哪条'))
    return `${paperFig(s)}
      ${s.first?`<p class="ms-event">等待动作　<code>item.done</code>${['interrupt','stopped','late'].includes(s.second)?'　中断动作　<code>item.done</code>':''}</p>`:''}
      ${answer('paper',s.result)}${tools}
      ${row(s.passed?'':primary('check','主笔试交内部合稿'),!running(s)?button('again','另开一轮对照','ft-text'):'')}
      ${trail(s)}${log(s,'对照历次试交')}`
  }

  // A saved agent template and an existing session are different objects.
  const old={flag:'on',cap:'3'}
  const flags=[['on','开启'],['off','关闭'],['omit','整项省略']]
  const caps=[['default','不填'],...['0','1','2','3','6'].map(n=>[n,n])]
  const guesses=[['pick','先估一个数'],...Array.from({length:8},(_,i)=>[String(i),`${i} 名`])]
  const cfgText=o=>o.flag==='omit'?'省略 multi_agent':`${o.flag==='on'?'开启':'关闭'}，${o.cap==='default'?'未填上限':'上限填 '+o.cap}`
  const capacity=o=>o.flag!=='on'?0:o.cap==='default'?6:+o.cap
  const sameConfig=s=>s.saved.flag===s.flag&&s.saved.cap===s.cap
  const scheduleStart=()=>({...old,saved:{...old},count:'pick',plan:null,result:null,log:[]})
  function lineUp(s,k,value){
    if(k==='cap'||k==='flag'){
      s[k]=value
      if(k==='flag'&&value==='omit')s.cap='default'
      s.result=null
      s.plan=null
      return
    }
    if(k==='count'){
      s.count=value
      s.plan=null
      s.result=null
      return
    }
    if(k==='store'){
      s.plan=null
      if(s.flag==='off'&&s.cap!=='default'){
        s.result=['没存下这次改动。','关闭时仍带上限。按指南第 238 行，显式关闭要省去上限字段。原先保存的设置仍在。']
      }else if(s.flag==='on'&&s.cap==='0'){
        s.result=['没存下这次改动。','写入的上限须是正整数。0 不能用来表示关闭。原先保存的设置仍在。']
      }else {
        s.saved={flag:s.flag,cap:s.cap}
        s.count='pick'
        s.result=['已存为新会话的设置。',`保存值为“${cfgText(s.saved)}”。留存会话 S5 仍按创建时的设置排班。`]
      }
      return
    }
    if(k==='old'||k==='fresh'){
      if(s.count==='pick'){
        s.result=['先估首批有几名助手。','只数领到独立校读任务的助手，主笔另外算。']
        return
      }
      const config=k==='old'?old:s.saved
      const name=k==='old'?'留存会话 S5':'新建会话'
      const n=capacity(config)
      const group=Math.max(1,n)
      const waves=Array.from({length:Math.ceil(7/group)},(_,i)=>
        Array.from({length:Math.min(group,7-i*group)},(_,j)=>i*group+j+1))
      const reason=config.flag!=='on'?'没有开启委派。主笔依次校读七份稿。':
        `${config.cap==='default'?'启用后不填上限，按这版默认值 6。':'创建时上限为 '+n+'。'}七份独立任务在等，主笔另计。`
      const note=sameConfig(s)?'':'这次没用表里尚未保存的改动。'
      const prediction=+s.count===n?'估对了。':`你估了 ${s.count} 名。`
      s.plan={name,n,waves,model:'',desk:'',choice:''}
      s.result=[`${name} · 首批 ${n} 名助手。`,prediction+reason+note]
      s.log.push([`${name} · ${cfgText(config)} · 首批 ${n} 名助手`,
        `${prediction}校读分 ${waves.length} 批，${n?'助手':'主笔'}按稿号 ${waves.map(w=>w.join('、')).join(' / ')} 处理。`+note])
      return
    }
    const plan=s.plan
    if(k==='asasked'||k==='swapped'){
      plan.model=k
      plan.desk=''
      plan.choice=''
      s.result=null
      return
    }
    if(k==='main-file'||k==='sub-file'||k==='review'){
      const more=plan.model==='swapped',isMain=k==='main-file',isSub=k==='sub-file'
      plan.choice=k
      const info=more?'第 4 稿实际用了 gpt-6.3-astra，编辑部要求再核。':'七份摘要都用了建议的 gpt-6.2-sol。'
      const able=isSub?'助手不能调用登记用的 function tool。':isMain?'主笔有登记工具。':''
      const ok=more?k==='review':isMain
      const title=ok?(more?'第 4 稿留给人核。':'可以交主笔登记。'):'这项安排还要改。'
      const why=info+able+(more&&(isMain||isSub)?'还没做人审，先不登记。':
        !more&&k==='review'?'仅按这项型号要求，没有待复核稿。':'')
      plan.desk=[title,why]
      const what={'main-file':'主笔登记','sub-file':'助手登记',review:'先复核型号不符的稿'}
      s.log.push([plan.name+' · '+what[k],title+why])
    }
  }
  function seatChart(plan){
    const {waves,n}=plan
    return `<figure class="ms-rack">
      <figcaption>${n?'助手分批校读':'主笔逐份校读'} · 数字是稿号</figcaption>
      ${waves.map((w,i)=>`<div class="ms-wave"><b>第 ${i+1} 批</b>
        <div>${w.map(j=>`<i>${j}</i>`).join('')}</div></div>`).join('')}
      <p>七份校完，用了 ${waves.length} 批。接下来另做一次登记。</p>
    </figure>`
  }
  function models(plan){
    if(!plan.n)return `<p>这一场没有助手，也没有助手的用量表。主笔自己读稿和登记。另开有委派的一场，能核对助手的实际型号。</p>`
    return `<div class="ms-model">
      <h3>七份都回来了，可以登记吗？</h3>
      <p>主笔的模型是 <code>gpt-6-astra</code>。指令为七份摘要都建议 <code>gpt-6.2-sol</code>。编辑部约定，用了其他型号的摘要先经人复核，再由有工具的一方登记。应用只把登记做成了主笔可用的 <code>function tool</code>。</p>
      <p>拿同一份排班，分别看两次可能的用量记录。型号取自指南，记录和验收约定为本例设定。两次都还没做人审。</p>
      ${row(pick('asasked','读甲次记录',plan.model==='asasked'),pick('swapped','读乙次记录',plan.model==='swapped'))}
      ${plan.model?`<div class="ms-counter">
        <b tabindex="-1">本次实际用量 · 按稿号列出模型</b>
        <div>第 1、2、3、5、6、7 稿　<code>gpt-6.2-sol</code></div>
        <div>第 4 稿　<code>${plan.model==='swapped'?'gpt-6.3-astra':'gpt-6.2-sol'}</code></div>
      </div><p>下一步怎么安排？</p>
      ${row(pick('main-file','交主笔登记',plan.choice==='main-file'),pick('sub-file','交助手登记',plan.choice==='sub-file'),pick('review','先复核型号不符的稿',plan.choice==='review'))}
      ${answer('desk',plan.desk)}`:''}</div>`
  }
  function schedule(s){
    return `<p class="ms-current">留存会话 S5　创建时${cfgText(old)}<br>已保存的设置　${cfgText(s.saved)}</p>
      <div class="ms-fields">${select('flag','委派',flags,s.flag)}
        ${s.flag==='omit'?'':select('cap','子 Agent 并发上限',caps,s.cap)}</div>
      ${row(button('store','保存设置'),sameConfig(s)?'':'<span>改动还没存</span>')}
      ${!s.plan?answer('seats',s.result):''}
      ${select('count','首批会有几名助手同时校读？',guesses,s.count)}
      ${row(button('old','在 S5 里排'),primary('fresh','按已存设置新开'))}
      ${s.plan?answer('seats',s.result)+seatChart(s.plan)+models(s.plan):''}
      ${log(s,'对照排班和登记决定')}`
  }

  // The current bird map and the archived turns are separate records.
  const names={pen:'绘图员',note:'校图员',lead:'主笔'}
  const people={u21:'pen',u09:'note',null:'lead'}
  const sites=['桥北西岸','桥南东岸','桥南西岸']
  const actions={return:'退给执笔者改图',register:'请主笔登记',share:'对外发图'}
  const commands=[
    [['T71','写第 1 版图','u21'],['T18','写第 2 版图','u09'],['T24','读回第 2 版图',null]],
    [['T18','写第 2 版图','u09'],['T54','写第 3 版图',null],['T96','读回第 3 版图','u21']]
  ]
  const edition=s=>s.batch+2
  const currentPoint=s=>s.batch?3:2
  const freshMap=(batch=0)=>({batch,point:0,who:'',query:'',retried:false,action:'',result:null,ok:false})
  function archive(s){
    const entry=commands[s.batch].find(x=>x[0]===s.query)
    if(!entry)return {text:'还没有查过本次选用的轮次。'}
    const [id,label,by]=entry
    const fetched=s.batch!==0||id!=='T18'||s.retried
    const text=`S8 / ${id} · ${label}。`+(fetched?`轮次返回 subagent_id = ${by}。`:'本次没取到这条轮次记录。')
    return {entry,fetched,text}
  }
  function routeMap(s,k){
    if(k==='another'){
      Object.assign(s,freshMap(1))
      return
    }
    s.result=null
    s.ok=false
    s.action=''
    if(k.startsWith('point-')){
      const v=+k.slice(6)
      s.point=s.point===v?0:v
      return
    }
    if(k.startsWith('read-')){s.query=k.slice(5);return}
    if(k==='retry'){s.retried=true;return}
    if(k.startsWith('by-')){s.who=k.slice(3);return}
    const {entry,fetched,text}=archive(s)
    const write=commands[s.batch][1]
    const targeted=entry===write
    const ownerKnown=targeted&&fetched
    const writer=people[write[2]]
    const stageOK=s.batch?k==='register':k==='return'
    const point=s.point||currentPoint(s)
    const placement=point===3
    const signed=ownerKnown&&s.who===writer
    const notes=[]
    if(!entry)notes.push('还没有用一笔命令查过轮次。')
    else if(!targeted)notes.push(entry[0]+(entry[1].startsWith('读回')?' 只读过图。读回和保存是两笔命令。':' 保存的是早一版图。'))
    else if(!fetched)notes.push('挑中了写这版图的命令，但轮次尚未取回。查不到记录和查到 null 含义不同。')
    else if(!s.who)notes.push('已取到这一笔的轮次，写上执笔人。')
    else if(!signed)notes.push(`保存命令选对了。你署了${names[s.who]}，请再对照这一轮的 subagent_id 和名册。`)
    else notes.push(`第 ${edition(s)} 版由${names[writer]}写入，命令和署名吻合。`)
    if(!placement)notes.push(point===1?'你留的点在桥北，再对照观察笔记。':'你留的点在东岸，再对照观察笔记。')
    else notes.push('按你的处理，落点与笔记相合。')
    if(k==='share')notes.push('馆方只委托内部校图，不能对外发图。')
    else if(!stageOK){
      if(s.batch)notes.push('馆里拿到的原图已经符合笔记，退修会多走一步。')
      else notes.push('登记要用馆里拿到的原图。'+(s.point&&s.point!==currentPoint(s)?
        '你圈的只是建议，原图还没改。':'原图的标记仍在东岸。'))
    }else if(!signed||!placement){
      notes.push(k==='return'?'原图仍要改，退修的方向可以保留。':'原图符合笔记，登记的方向可以保留。先补好这份记录。')
    }
    s.action=k
    s.ok=stageOK&&signed&&placement
    const title=s.ok?(s.batch?'可交主笔办理内部登记。':'这张勘误单可以交给校图员。'):
      (!stageOK?'先留下这张图。':!signed?'处理方向可留，再核署名。':'处理方向可留，再核落点。')
    if(!s.ok&&!stageOK&&placement&&signed)notes.push('已核好的署名和落点可以沿用。')
    s.result=[title,notes.join('')]
    const pinned=s.point?`圈 ${s.point} 号`:'未圈'
    s.log.push([`第 ${edition(s)} 版 · 原点 ${currentPoint(s)} 号 · ${actions[k]}`,
      `${pinned}，${s.who?'署名'+names[s.who]:'未署名'}。${text}${title}${notes.join('')}`])
  }
  function egret(s){
    const current=currentPoint(s)
    return `<figure class="ms-map">
      <figcaption tabindex="-1">
        <svg viewBox="237 25 60 62" width="46" height="48" aria-hidden="true">
          <path class="ms-bird" d="M241 39l14-4q-1-6 5-6c12 1-1 15 4 20q15 0 29 8-12 9-28 5c-10-4-6-17-4-25l-6 3zM265 52q15 6 24 4m-18 8-1 13-4 6m11-20 6 11-3 9m-18 0h7m8 0h6"/>
        </svg>
        <span>会话 S8 · 第 ${edition(s)} 版<br>原图在 ${current} 号点标了白鹭。</span>
      </figcaption>
      <div class="ms-lake">
        <svg viewBox="0 0 340 209" role="img" aria-label="北朝上，河从北向南，木桥横跨两岸。1 号在桥北西岸，2 号在桥南东岸，3 号在桥南西岸。">
          <g fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
            <path class="ms-river" d="M133 -2Q112 22 144 56T147 112Q125 133 147 167T136 212H187Q214 164 188 143T200 82Q221 60 189 29T183 -2Z"/>
            <path d="M35 84Q11 78 12 49T31 6M35 76Q18 72 18 56M224 5Q210 24 231 48T285 65M232 8Q225 30 244 44M318 125Q334 144 321 169T292 203M327 128Q337 144 333 152M14 151Q4 163 8 184T23 205M15 165Q11 184 26 195" stroke-dasharray="6 3"/>
            <path d="M151 12l8 2 7-2m-7 28 6 3 9-3m-3 36 6 2 7-2m-31 57 8 2 7-2m-7 39 7 3 8-3m-23 21 6 2 8-2"/>
            <path class="ms-bridge" d="M116 95H220V110H116Z"/>
            <path d="M117 92h103M117 113h103M125 95v15m12-15v15m12-15v15m12-15v15m12-15v15m12-15v15m12-15v15m12-15v15"/>
            <path d="M69 64Q66 105 116 102M220 102Q258 105 265 134M64 177Q42 204 112 202" stroke-dasharray="2.5 4"/>
            <path d="M311 42V15L305 28L311 26L317 28L311 15M308 40h6"/>
            <g class="ms-reeds"><path d="M91 193l-2-18m2 18 4-13m6 12q0-14 6-22m-3 21 7-9m-27 14h33m-18 4h27M102 28q-2-12-7-15m9 14 2-12m-15 15h23M224 186l-7-17m10 16 2-12m7 10 4-11m-28 16h32m-24 4h14"/></g>
          </g>
        </svg>
        ${sites.map((name,i)=>button('point-'+(i+1),String(i+1),'ms-pin ms-pin'+(i+1),
          `aria-label="${i+1} 号，${name}${current===i+1?'，图上原点':''}" aria-pressed="${s.point===i+1}" data-original="${current===i+1}"`)).join('')}
      </div>
      <p>上北下南。① 桥北西岸　② 桥南东岸　③ 桥南西岸</p>
      <p>双圈是原图位置。${s.point?'你圈了 '+s.point+' 号，'+sites[s.point-1]+'。':'还没有圈点，保留原位。'}</p>
    </figure>`
  }
  function birds(s){
    const q=archive(s)
    return `${s.batch?'<p>换班后又送来一张新图。观察笔记没改，重新核对这一版的落点和执笔人。</p>':''}
      ${egret(s)}
      <p>工作名册　主笔发起委派。绘图员 <code>u21</code>，校图员 <code>u09</code>。</p>
      <p>已收到等待动作 <code>item.done</code>。选一笔命令，用 S8 和它的轮次编号查记录。再选另一笔，会改用那笔作证。</p>
      <div class="ms-commands">${commands[s.batch].map(([id,name])=>pick('read-'+id,id+'　'+name,s.query===id)).join('')}</div>
      ${q.entry?`<div class="ms-found"><p tabindex="-1">${q.text}</p>${q.fetched?'':button('retry','重新取这一轮')}</div>`:''}
      <p>给这版地图的保存记录署名</p>
      ${row(...Object.entries(names).map(([k,t])=>pick('by-'+k,t,s.who===k)))}
      <p>用所选记录和圈点提交处理意见</p>
      ${row(...Object.entries(actions).map(([k,t])=>button(k,t)))}
      ${answer('map',s.result)}
      ${s.ok&&!s.batch?row(primary('another','接收换班后的新版图')):''}
      ${log(s,'翻看历次处理意见')}`
  }

  const labs={
    paper:[()=>({...freshPaper(),log:[]}),paper,writing,'清空合稿演练'],
    seats:[scheduleStart,schedule,lineUp,'重置排班'],
    map:[()=>({...freshMap(),log:[]}),birds,routeMap,'重看第一张图']
  }
  const draw=(id,s,undo)=>labs[id][1](s)+`<div class="ms-foot">
    ${button('undo-'+id,'退一步','ft-text',undo?'':'disabled')}${button('reset-'+id,labs[id][3],'ft-reset')}</div>`
  const stage=id=>`<div class="ft-plate ms-panel" data-ms-lab="${id}">
    <div data-ms-canvas>${draw(id,labs[id][0](),false)}</div><span role="status" class="ms-live" aria-atomic="true"></span></div>`
  function render(){
    return `<section id="experiment">
      <h2>两个人都在写同一页更新说明</h2>
      <p class="ft-intro">你当主笔。两位助手各读了一段原文，也各自打开了同一张空白稿。A 补搜索，B 补导出。每人按下保存，都会用手里的副本换掉整页。让谁先存？</p>
      <div class="ms-sources">
        <p><b>A</b> 搜索可以按日期筛选，原来的查询仍能用。</p>
        <p><b>B</b> 导出接口以前直接给文件，现在给下载地址。客户端得再按地址取文件。</p>
      </div>
      ${stage('paper')}
      <p class="ft-note">这张纸借了 OpenAI 指南第 60 行的两条更新，另设了第 242 行那样的共享环境。整页替换、回报和中断时机都是练习假设。试交会留下对照。所有动作只在本页推演，不写文件、不调服务。退一步只倒回演练。</p>
      <h3>同一份材料，哪一步值得分开做？</h3>
      <p>原例给两个子 Agent 的问题很具体。各看一版说明，只找用户能感知的变化和必须做的迁移。主 Agent 等两份回报，按版本标明出处，缺的细节不要补写。用它来核刚才的稿子，A 要保留兼容性，B 要告诉客户端下一步怎么做。</p>
      <p>各读一段文字，可以同时开始。合稿要接着两份结果做。原例干脆让主笔一人合稿。若确实得让多人改同一页，我会在保存时核对底稿版本。稿面变过就先退回，取回新版再合并。同一时刻都去重读，仍有可能拿到同一个旧版本。</p>
      <p>按指南第 30–36 行，每位助手有自己的上下文，也就是这一轮用来思考的材料。能独立回答、有明确交付物的工作可以分。短小的事、前一步会改变后一步判断的事，留给主笔。谁改同一份文件，谁就要协调。</p>
      ${sources(own('s2-2','哪类问题能分'),own('s2-5','等到了什么'),ref('learn/1/9/sec-9-2','产品 §9.2 · 局部结果能取吗'))}
    </section>
    <section id="ms-seats">
      <h2>新设置存好了，手里这场会变吗？</h2>
      <p>把编辑部的工作扩成七份独立的校读。留存会话 S5 已经建好。试着改一次保存的 Agent 设置，再把同一摞稿子分别交给 S5 和一个新会话。</p>
      <p>每名助手一次只读一份。本例同时派足人，等一批全回来再派下一批。不开委派就由主笔逐份读。七份都回到主笔手上，才考虑登记内部稿号。</p>
      ${stage('seats')}
      <p class="ft-note">每次排班都从七份待校稿重新演算。号数表示第几份稿。按批等待、分派顺序和登记是编辑部的安排，指南没有给出排队算法、耗时或报价。保存设置只改演练里的模板。</p>
      <h3>指南里的 2、3 和 6 各指什么？</h3>
      <dl class="ms-def">
        <dt>2　随请求交两段文字</dt>
        <dd>第 53–66、224 行的例子指定 <code>gpt-6-astra</code> 做主笔，明确要两个助手，上限也填 2。<code>environment.type</code> 是 <code>none</code>，创建会话时就要带第一份输入。<code>stream: true</code> 让第一轮也有事件流。原例只给文字，不读写工作目录。</dd>
        <dt>3　到仓库里准备说明</dt>
        <dd>第 251–265、376 行的 <code>self_hosted</code> 例子上限填 3，只提了两份工作。一个找用户看得见的变化，一个核迁移指南和示例。应用先存会话和环境编号，接通环境，再送入任务。目录是 <code>/workspace</code>。多派一人不会自动多一份文件系统。</dd>
        <dt>6　启用后省去上限字段</dt>
        <dd>第 236–238 行给的默认并发上限是 6 名子 Agent，协调者另计。可用正整数自定 <code>max_concurrent_subagents</code>。要关掉委派，可省略整个 <code>multi_agent</code>，也可设 <code>enabled: false</code> 并省略上限。设置在创建会话时生效。调整已保存的 Agent 影响往后新建的会话。</dd>
      </dl>
      <h3>有一个空位，就能把登记也派出去吗？</h3>
      <p><code>agent.model</code> 定主模型。第 228–232 行把子任务和型号写进 <code>agent.instructions</code>，举例让 <code>gpt-6.2-sol</code> 总结，让 <code>gpt-6.3-astra</code> 查迁移。主模型还能改选项目可用的其他型号。若团队承诺只用特定型号，事后复核只能找出偏差，得在准入时限制可选范围。费用另看实际用量与预算控制。</p>
      <p>发布文说 Agents API 支持自定义函数。翻到这份指南第 380 行，子 Agent 却不支持 <code>function tools</code>。登记若只接了这种函数，主笔可以把准备材料分出去，把登记留在有工具且获准的一方。</p>
      <p>子 Agent 继承已配置的 MCP 工具、相应凭据和工具允许范围，也继承网页搜索设置。接了环境，还能在已有权限内用文件与命令行。给助手起名“只读校对”不会收窄这些权限。对重要文件，我会在存储端限定谁能写，交付前再查哪一版实际生效。</p>
      ${sources(own('s2-3','两种启动方式'),own('s2-4','工具继承清单'),ref('OAI-12/cloud-scope','对照发布文的工具范围'),ref('learn/2/7/sec-7-2','工程 §7.2 · 换模型后复验'))}
    </section>
    <section id="ms-record">
      <h2>哪条记录能给一笔写入署名？</h2>
      <p>创建会话时开启 <code>agent.multi_agent.enabled</code>，运行框架就会提供创建、传话、等待和中断四类协调工具。无须再声明一套。拿合稿纸上的一笔保存来问，谁派的人，谁接了活，最后谁存下那一版？</p>
      <figure class="ms-chain">
        <figcaption>按第 386–419 行重排字段。编号另拟，三条记录按问题并列，顺序不代表事件先后。</figcaption>
        <div><b>谁请求增派</b><span><code>create_subagent_call</code><small>条目上的 <code>agent_id</code></small></span><strong>请求方 m5</strong></div>
        <div><b>谁刚加入</b><span><code>agent.session.subagent.created</code><small>事件给出新助手 ID</small></span><strong>新助手 u8</strong></div>
        <div><b>谁执行命令</b><span>会话编号和 <code>command.turn_id</code><small>调回该轮，读 <code>turn.subagent_id</code></small></span><strong>按返回值认人</strong></div>
      </figure>
      <p>最后一条要拿这笔命令的轮次去查。第 405、416 行示例用 <code>sessions.turns.retrieve</code>。取回的轮次里写着 <code>u8</code>，才有依据把命令归给 u8。字段明确返回 <code>null</code>，指向主 Agent。没取到轮次，就先写待查。</p>
      <details class="ms-more"><summary>四个协调动作各留下什么</summary>
        <p><code>agent.session.turn.item.added</code> 和 <code>agent.session.turn.item.done</code> 报告动作条目的变化。除创建外，还会看到传话 <code>send_subagent_input_call</code>、等待 <code>wait_for_subagents_call</code> 和中断 <code>interrupt_subagent_call</code>。</p>
        <p>指南专门提醒，创建或等待动作完成，不能据此判定子任务已完成。它列出了中断动作，没说会自动恢复旧文件。若一笔保存可能已经发生，先核存储端版本和实际内容。</p>
        <p>协调条目可能省去消息。可用时 <code>agent_message</code> 有代理间的文字，事件流没有完整逐字稿。回查旧工作可读保存的条目与轮次。看合并结果读主 Agent 的回复，若交付的是文件，还得打开那一版核对。</p>
      </details>
      ${sources(own('s2-5','事件与可见范围'),own('s2-6','五种语言的命令归因'),own('s6','指南没回答哪些问题'))}
      <h3>多开几个窗口，省下了谁的时间？</h3>
      <p>这里读的是 Agents API 公开测试期的指南。归档只标了 2026 年，收录于 12 月 19 日。9 月 10 日是另篇 Agents API 发布文的日期。指南没有量过拆几路最省，也没有比较同一件事交给主笔独做要多久。</p>
      <p>Anthropic 在 2025 年 6 月的研究系统文章里估算，多 Agent 系统的 Token 用量约为普通聊天的 15 倍。这个倍数拿聊天作基准，不能当作从一个助手增至六个的涨幅。2026 年 10 月，他们建议把需要频繁互相补前情的岗位合回主循环，同时保留可独立完成的取证和验证。两种经验都没有替这里的七份稿测出最优并发数。</p>
      <p>我会让同一批更新走两遍。一遍由主笔独写，另一遍分稿后由主笔汇总。对照漏掉的迁移步骤、等待、总用量和补稿时间。若迁移判断总要先读完所有版本，就把那一步收回主笔。若每一版都能单独核出一条有出处的改变，才值得多开几个窗口。</p>
      <p>再看两种“分开”。Symphony 给每张工单单独的工作区。同一工单里若几个人还改同一稿，照样要约定写法。DeepSeek 的任务板用 <code>revision</code> 校验任务更新，手册又特意提醒，<code>writeScopes</code> 只是路径提示，锁不住稿件。</p>
      ${sources(ref('Anth-02/s3-1','研究用量的比较对象'),ref('Anth-22/s2-1','为何合回主循环'),ref('OAI-06/s2','Symphony 的工作区'),ref('DS-19/handbook','手册 · Agent Teams'),ref('learn/0/1/sec-1-5','全景 §1.5 · 如何分工'))}
    </section>
    <section id="ms-birds">
      <h2>白鹭的位置该交给谁改？</h2>
      <p>自然馆要校对一张观鸟图。观察笔记写着“过了木桥向南看，白鹭在河西岸”。请在图上圈出应该标的位置。点第二次取消。如果原图对了，可以不圈。</p>
      <p>馆方要求每张图都注明最后一次保存这版地图的人。图有误，把勘误单退给这位执笔者。图对了，交主笔用内部函数登记图号。馆方只委托内部校对。</p>
      ${stage('map')}
      <p class="ft-note">地图、人员和命令均为虚构。点选只在副本上圈出建议。轮次可重查是本例的安排，实际系统要看保存了哪些记录。</p>
      <p>换成你团队的一个交付物，若删去所有“办完了”的字样，能从哪一条记录找到最后改变它的人？再找一条能说明它确实符合委托的证据。</p>
      ${sources(own('s3-2','原例与字段索引'),own('s9-2','换版本要重测什么'),own('experiment','回合稿纸再试一次'))}
    </section>`
  }

  function mount(host){
    for(const box of host.querySelectorAll('[data-ms-lab]')){
      const id=box.dataset.msLab
      const [initial,,apply]=labs[id]
      const canvas=box.querySelector('[data-ms-canvas]'),live=box.querySelector('[role=status]')
      const history=[]
      let s=initial()
      const byKey=k=>canvas.querySelector(`[data-ms="${k}"]:not(:disabled)`)
      function respond(e){
        const change=e.type==='change'
        const origin=e.target.closest(change?'select[data-ms]':'button[data-ms]')
        if(!origin||origin.disabled||!canvas.contains(origin))return
        const k=origin.dataset.ms
        if(change&&(origin.selectedIndex<0||s[k]===origin.value))return
        const open=[...canvas.querySelectorAll('details[open]')].map(d=>d.className)
        const reset=k==='reset-'+id
        let restore='',focus='',say=''
        if(reset){
          s=initial()
          history.length=0
          say='本段和本段记录已重置。'
        }else if(k==='undo-'+id){
          if(!history.length)return
          const prev=history.pop()
          s=prev.state
          restore=prev.control
          say='已经退回一步。'+(id==='paper'?`第 ${s.writes.length} 版，${list(latest(s))}。`:
            id==='map'?`第 ${edition(s)} 版。`:`已存${cfgText(s.saved)}。`)
        }else {
          history.push({state:s,control:k})
          s=clone(s)
          apply(s,k,origin.value)
          if(change){
            restore=k
            say=`已选${origin.selectedOptions[0].textContent}。`+(k==='count'?'请选择用哪次会话排班。':sameConfig(s)?'和已存设置一致。':'改动还未保存。')
          }else if(k==='again'){
            restore='save-A'
            say=`已另开 S${s.n}，两位助手都拿到第 0 版。`
          }else if(k.startsWith('turn-'))focus='.ms-turnresult'
          else if(k==='asasked'||k==='swapped')focus='.ms-counter b'
          else if(k.startsWith('point-')){
            restore=k
            say=s.point?`已圈 ${s.point} 号，${sites[s.point-1]}。`:'已取消，保留原位。'
          }else if(k.startsWith('read-')||k==='retry')focus='.ms-found p'
          else if(k.startsWith('by-')){
            restore=k
            say='已署名'+names[s.who]+'。'
          }else if(k==='another')focus='.ms-map figcaption'
          else {
            const result=id==='seats'&&s.plan?.desk?'desk':id
            focus=`[data-ms-result="${result}"] strong`
          }
        }
        featurePages.redraw(canvas,draw(id,s,history.length>0),origin)
        if(!reset)for(const d of canvas.querySelectorAll('details'))if(open.includes(d.className))d.open=true
        const target=(restore&&byKey(restore))||(focus&&canvas.querySelector(focus))||canvas.querySelector('button:not(:disabled),select')
        const fold=target.closest('details')
        if(fold)fold.open=true
        live.textContent=say
        if(host.ownerDocument.activeElement!==target)target.focus({preventScroll:true})
        const r=target.getBoundingClientRect()
        const top=host.ownerDocument.querySelector('header')?.getBoundingClientRect().bottom||0
        if(focus||r.top<top+16||r.bottom>window.innerHeight-30)target.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})
      }
      box.addEventListener('click',respond)
      box.addEventListener('change',respond)
    }
  }
  window.studyFeatures['OAI-14']={title:'两人都交稿了，纸上有几条更新？',menu,render,mount}
})()
