;(()=>{
  'use strict'
  const menu=[
    ['experiment','周二接着哪一秒读'],
    ['reprint-page','两位编辑一张总表'],
    ['reprint-clock','交卷能提前多久'],
    ['reprint-review','审理一次退稿'],
    ['reprint-tour','替展馆校讲解单']
  ]
  const own=(id,label)=>`<a href="#learn/0/8/${id}">${label}</a>`
  const src=(key,id,label)=>`<a href="#source/${key}/${id}">${label}</a>`
  const sources=(...refs)=>`<p class="ft-source">${refs.join('　')}</p>`
  const button=(key,label,extra='')=>`<button type="button" data-rp="${key}" ${extra}>${label}</button>`
  const primary=(key,label)=>button(key,label,'class="ft-primary"')
  const pick=(key,label,on)=>button(key,label,`aria-pressed="${on}"`)
  const group=(title,inside)=>`<fieldset class="rp-group"><legend>${title}</legend>${inside}</fieldset>`
  const bar=(...items)=>`<div class="ft-actions rp-bar">${items.join('')}</div>`
  const select=(key,title,options,value)=>`<label class="rp-field"><span>${title}</span><select data-rp="${key}">${Object.entries(options).map(([id,label])=>`<option value="${id}"${value===id?' selected':''}>${label}</option>`).join('')}</select></label>`
  const note=(title,why)=>({title,why})
  const result=(id,n)=>n?`<div class="rp-result" role="group" tabindex="-1" aria-labelledby="rp-${id}-out" aria-describedby="rp-${id}-how"><strong id="rp-${id}-out">${n.title}</strong><p id="rp-${id}-how">${n.why}</p></div>`:''
  const journal=(title,records)=>records.length?`<details class="rp-journal"><summary>${title} · ${records.length} 条</summary><ol reversed>${[...records].reverse().map(text=>`<li>${text}</li>`).join('')}</ol></details>`:''
  const firstRead=()=>({mark:'',edge:'after',match:'url',guess:null,runs:[]})
  const edges={after:'只取书签之后',same:'连书签这一秒也取'}
  const matches={url:'按网址',body:'按来源、篇号和正文'}
  const marks={old:'周日 17:00:00',late:'周一 09:00:00'}
  const scanRows=[
    ['指南','周日 17:00:00','读到 G7 初稿','连接中断','本轮未读到'],
    ['简讯','周日 16:50:00','读到 N3','新增 N4','周一 08:50:00'],
    ['勘误','周日 15:00:00','读到 E1','成功，新增 0 条','没有更新的条目']
  ]
  function bookmarks(s){
    return `<figure class="rp-stubs">
      <figcaption>星期一　09:00　·　简报已获收件确认</figcaption>
      <div class="rp-axis"><span>来源</span><span>上次书签</span><span>周一读取</span></div>
      ${scanRows.map(([label,date,old,now,tip],i)=>`<div class="rp-rail ${i===0?'rp-gap':''}">
        <b>${label}</b><div><span>${date}</span><small>${old}</small></div><div><strong>${now}</strong><small>${tip}</small></div>
      </div>`).join('')}
      <div class="rp-stamp">已报 N4，附注「指南本轮未读到」。简讯的书签移到 N4，勘误仍停在 E1。</div>
      ${s.mark?`<div class="rp-tab">你留下的指南书签　<b>${marks[s.mark]}</b></div>`:''}
    </figure>`
  }
  // The teaching archive lists versions by their own time, with a late entry
  // at exactly the same second as the already collected first version.
  const archive=[
    {name:'G7 初稿',desc:'周日 17:00:00 · 上轮已存',time:0,known:true,usedURL:true},
    {name:'G7 修订',desc:'周日 17:00:00 · 同址，迟到，正文有改',time:0,known:false,usedURL:true},
    {name:'G8 新文',desc:'周一 08:40:00 · 新址',time:1,known:false,usedURL:false}
  ]
  function scan(s){
    const cut=s.mark==='old'?0:2
    const rows=archive.map(item=>{
      if(item.time<cut)return {...item,why:'比书签早，未取回',at:'time'}
      if(item.time===cut&&s.edge==='after')return {...item,why:'与书签同秒，未取回',at:'time'}
      if(s.match==='url'&&item.usedURL)return {...item,why:item.known?'已存网址，略过':'同址被当作旧文',at:'key'}
      return item.known?{...item,why:'正文与存件相同',at:'key'}:{...item,why:'送去核读',at:'in'}
    })
    const names=rows.filter(r=>r.at==='in').map(r=>r.name)
    const count=names.length
    const fetched=rows.filter(r=>r.at!=='time').length
    const cause=rows[1].at==='in'?'旧稿仍在。修订另留一份，等编辑判断哪一句影响了书里的建议。':
      rows[1].at==='key'?'修订已经取回，却沿用初稿的网址。它在去重时被丢掉了。':
      cut?'周一填的时刻晚于这批记录，全部被挡在时间窗口之外。去重还没开始。':
        '修订晚到，落款和初稿精确到同一秒。它没进取回的一批，去重规则还碰不到它。'
    return {rows,count,fetched,names,cause}
  }
  function scanNote(s){
    const r=scan(s)
    return note(`你估计 ${s.guess} 份，实际留下 ${r.count} 份。`,`取回 ${r.fetched} 条。${r.cause}`)
  }
  function intake(s){
    const past=s.runs.at(-1)
    const resultSet=s.guess===null?null:scan(s)
    const archiveView=resultSet?`<div class="rp-audit">
        <b>事后打开原站的版本簿</b>
        <p>下列三行是事后可查的全部记录。没取回的行，当时的编辑看不到。</p>
        ${resultSet.rows.map((r,i)=>`<div data-rp-record="${i}" data-rp-stage="${r.at}"><span>${r.name}<small>${r.desc}</small></span><strong>${r.why}</strong></div>`).join('')}
      </div>`:''
    const diff=resultSet&&s.runs.length>1?compareScans(s.runs.at(-2),past):''
    return `${bookmarks(s)}
      ${group('指南这一路，交给周二的书签写到哪里？',bar(pick('mark-old','沿用周日的记录',s.mark==='old'),pick('mark-late','记周一截稿时刻',s.mark==='late')))}
      ${s.mark?`<div class="rp-probe"><p>周二，指南恢复了。作者来信说，G7 在原网址改过一段，落款和初稿同一秒，却在上轮取完后才补进来。另有一篇新文，周一 08:40 用新网址登出。<br>手里只存了初稿。先按时间取回，再对照存件。猜这套读法能留下几份待核的新文章或新版本。</p>
        ${select('edge','从哪条开始',edges,s.edge)}
        ${select('match','怎样识别重复',matches,s.match)}
        ${group('预计会留下几份？选一个数，翻开原站记录。',bar(...[0,1,2].map(n=>pick('guess-'+n,n+' 份',s.guess===n))))}
        ${result('read',resultSet?scanNote(s):null)}${diff}${archiveView}</div>`:''}
      ${journal('对照历次补读',s.runs.map(round=>`<b>${marks[round.mark]} · ${edges[round.edge]} · ${matches[round.match]}</b><br>估计 ${round.guess}，取回 ${round.fetched}，留下 ${round.count}。${round.names.join('、')||'没有新候选'}。<br>G7 修订　${round.rows[1].why}。`))}`
  }
  function compareScans(a,b){
    const diff=a.count===b.count?'两次留下的一样多。':`上次留下 ${a.count} 份，这次 ${b.count} 份。`
    const lhs=a.rows[1].why,rhs=b.rows[1].why
    return `<p class="rp-delta">${diff}G7 修订${lhs===rhs?'两次都是「'+lhs+'」。':'上次是「'+lhs+'」，这次是「'+rhs+'」。'}</p>`
  }
  function intakeAction(s,k,v){
    if(k.startsWith('guess-')){
      const guess=Number(k.slice(6))
      if(s.guess===guess)return s
      const {mark,edge,match}=s
      return {...s,guess,runs:[...s.runs,{mark,edge,match,guess,...scan(s)}]}
    }
    const field=k.startsWith('mark-')?'mark':k
    const val=field==='mark'?k.slice(5):v
    return s[field]===val?s:{...s,[field]:val,guess:null}
  }

  const tasks=['章节','手册']
  const roles=['阿澄','小禾']
  const scopes={job:'按任务号认领',page:'连总表也独占'}
  const initialProof=()=>({mode:'job',allowed:false,rev:0,cells:[false,false],drafts:[null,null],sent:[false,false],verified:false,reply:null,log:[],cycle:1})
  const sheet=cells=>cells.map((v,i)=>tasks[i]+(v?'限甲版':'未限版')).join('，')
  const slot=(arr,i,v)=>arr.map((z,k)=>k===i?v:z)
  const ready=s=>s.sent.every(Boolean)
  const missing=s=>tasks.filter((_,i)=>s.sent[i]&&!s.cells[i])
  function proofBoard(s){
    const tab=(i)=>s.sent[i]?'已交稿':s.drafts[i]!==null?'取自第 '+s.drafts[i].rev+' 版':s.allowed?'待认领':'等核准'
    const taking=s.drafts.some(Boolean)
    const response=result('proof',s.reply)
    return `<div class="rp-copy">
      ${ready(s)?'':response}
      <div class="rp-license"><b>增订稿 ${s.cycle}　·　${s.allowed?'适用范围已核准':'范围单尚未核准'}</b>
        ${s.allowed?'两件待办的前置条件已满足。':button('allow','核准本次勘误范围')}</div>
      ${taking||s.sent.some(Boolean)?`<p class="rp-mode">这轮按「${scopes[s.mode]}」办理。交回才释放占用。</p>`:select('mode','认领时占住什么',scopes,s.mode)}
      <div class="rp-writers">${tasks.map((name,i)=>`<div data-rp-writer="${i}">
        <b>${roles[i]}　·　${name}</b>
        <small>${tab(i)}</small>
        ${s.sent[i]?`<span>正文已注明「限甲版」</span>`:s.drafts[i]?
          `<span class="rp-sheet">手里的总表副本<br>${sheet(slot(s.drafts[i].cells,i,true))}</span>
          ${button('whole-'+i,'整页交回')}${button('merge-'+i,'只合入本格')}`:
          button('take-'+i,'认领'+name+'并取底')}
      </div>`).join('')}</div>
      <div class="rp-joint">
        <div><b>总表 · 第 ${s.rev} 版</b><small>两份稿子共用这张纸</small></div>
        ${s.cells.map((v,i)=>`<div data-rp-cell="${i}" data-rp-revised="${v}"><small>${tasks[i]}栏</small><b>${v?'限甲版':'未限版'}</b></div>`).join('')}
      </div>
      ${ready(s)?response:''}
      ${bar(primary('check','拿两份正文核总表'),ready(s)&&missing(s).length&&s.reply?.repair?button('fix','照已交的正文修表'):'',button('fresh','保留经过，另开一稿','class="ft-text"'))}
      ${journal('逐次核对认领与交回',s.log)}
    </div>`
  }
  function proofAction(s,k,v){
    if(k==='mode')return s.mode===v?s:{...s,mode:v,reply:null}
    const keep=(patch,title,why,repair=false)=>{
      const entry=`<b>稿 ${s.cycle} · ${scopes[s.mode]}</b>　${title}${why}`
      return {...s,...patch,verified:false,reply:{title,why,repair},log:[...s.log,entry]}
    }
    if(k==='fresh'){
      const status=s.verified?'核对一致':ready(s)?'两份正文已交，尚未核准总表':'两份正文还没交齐'
      const line=`<b>稿 ${s.cycle} · 封存这次推演</b>　${status}。第 ${s.rev} 版，${sheet(s.cells)}。未交的副本不带入下一轮。`
      return {...initialProof(),mode:s.mode,cycle:s.cycle+1,log:[...s.log,line]}
    }
    if(k==='allow')return keep({allowed:true},'勘误范围核过了。','两份稿子都要加上适用的版本。现在还没人取走底纸。')
    if(k==='check'){
      const left=tasks.flatMap((label,i)=>s.sent[i]?[]:[label+(s.drafts[i]?'还在编辑手里':s.allowed?'无人认领':'还在等核准')])
      const lost=missing(s)
      if(left.length)return keep({},'还没收齐两份正文。',left.join('，')+'。'+(s.sent.some(Boolean)?'先前交回的一份仍在。':'本轮还没有交稿。'))
      if(lost.length)return keep({},'两份都已交，仍有一格不相符。',lost.join('、')+'的正文已有限定，总表却写着「未限版」。对照两人取底和交回时的版号。',true)
      return {...keep({},'两份正文和总表逐格相符。','第 '+s.rev+' 版，两处都写明限甲版。这份增订稿可以送审，已锁的旧版没有改动。'),verified:true}
    }
    if(k==='fix'){
      const bad=missing(s)
      return keep({cells:[...s.sent],rev:s.rev+1},'已照正文补回'+bad.join('、')+'栏。','总表改为第 '+(s.rev+1)+' 版，上一轮核对留在经过里。请重新核表。')
    }
    const [action,id]=k.split('-'),i=Number(id),j=1-i
    const name=roles[i]
    if(action==='take'){
      if(!s.allowed)return keep({},name+'还取不到底纸。',tasks[i]+'单要先等勘误范围核准。没有新占用。')
      if(s.mode==='page'&&s.drafts[j])return keep({},name+'暂时取不到总表。',roles[j]+'还占着整张表。任务号不同，这轮也要等那份稿交回。')
      const draft={rev:s.rev,cells:[...s.cells]}
      return keep({drafts:slot(s.drafts,i,draft)},name+'取走第 '+s.rev+' 版的副本。','取底时'+sheet(draft.cells)+'。'+(s.drafts[j]?'两人各改一格，共用的总表还没动。':'自己那一格先改在副本上。'))
    }
    const draft=s.drafts[i]
    const whole=action==='whole',out=slot(whole?draft.cells:s.cells,i,true)
    const lost=s.cells[j]&&!out[j]
    const reason=lost?roles[j]+'先交的'+tasks[j]+'栏又变回「未限版」。另一份正文没有被改。':
      !whole&&s.rev!==draft.rev?'取底后总表变过。用当前版保留了'+tasks[j]+'栏，只换本格。':
        s.sent[j]?'另一格已有限定，这次保留了它。':'另一份正文还没交。'
    return keep({rev:s.rev+1,drafts:slot(s.drafts,i,null),sent:slot(s.sent,i,true),cells:out},
      name+'交回'+tasks[i]+'，总表到了第 '+(s.rev+1)+' 版。',
      '拿到的是第 '+draft.rev+' 版，交回前是第 '+s.rev+' 版。'+(whole?'整页替换。':'只合入本格。')+reason)
  }

  const initialWait=()=>({minutes:'20',path:'side'})
  const fmt=n=>(n/10).toString()
  function waitChart(s){
    const other=Number(s.minutes)*10,alongside=s.path==='side'
    const end=n=>alongside?Math.max(n,other):n+other
    const start=alongside?0:1
    const width=n=>(n/800*100).toFixed(4)+'%'
    const saved=end(340)-end(37)
    const verdict=saved?'交卷提前 '+fmt(saved)+' 分钟。':'交卷时间没变。'
    const finish=(system,n)=>`<div class="rp-race"><div class="rp-finish"><b>${system}</b><span>第 ${fmt(end(n))} 分钟到齐</span></div>
      <div class="rp-run"><span>取版</span><div><i style="width:${width(n)}"></i></div><b>${fmt(n)}</b></div>
      <div class="rp-run rp-read"><span>核读</span><div><i style="margin-left:${width(start*n)};width:${width(other)}"></i></div><b>${s.minutes}</b></div>
      </div>`
    return `${select('path','核读什么时候开始',{side:'拿独立资料，同时开始',line:'等取版结束，接着读'},s.path)}
      ${select('minutes','核读要多久',{'5':'5 分钟','20':'20 分钟','34':'34 分钟','45':'45 分钟'},s.minutes)}
      <div class="rp-minutes" role="status" aria-atomic="true"><b>${verdict}</b>
      ${alongside?'两路同时走，等较慢的一路。'+(other>=340?'两次都得等核读到第 '+s.minutes+' 分钟。':'第二次取版先结束，余下时间还在等核读。'):'两路依次走，每次都要把两段相加。'}取版自身始终少用 30.3 分钟。</div>
      <figure class="rp-graph">
        <figcaption>两项都到齐，才交卷。每行用同一把尺，数字单位为分钟。</figcaption>
        <div class="rp-scale" aria-hidden="true"><span>0</span><span>40</span><span>80</span></div>
        ${finish('原方案',340)}${finish('换取版方式后',37)}
      </figure>`
  }

  // A new venue, no software terms. The venue permits only a documented
  // current notice for the same room and day to restore a withdrawn time.
  const lines=[
    ['东厅导览','周四 10 点','馆讯第 2 条'],
    ['西厅导览','周四 10 点','馆讯第 2 条'],
    ['西厅体验课','周四 10 点','馆讯第 5 条'],
    ['大厅周表','西厅导览 10 点','照西厅导览抄入'],
    ['上月存档','两厅导览 10 点','上月已封存']
  ]
  const reasons={fresh:'这期第 2 条的适用范围',lesson:'这期第 5 条的开课时间',stamp:'全部校样都盖了接收章'}
  const adds={
    next:['下一周的排期','馆方排期确认，下周四西厅导览 10 点。','下周的安排只管下周。'],
    desk:['手写便签','前台按大厅周表抄下本周四西厅导览 10 点。','便签和原来那张周表同源，没补上依据。'],
    west:['分厅补告','馆方补告确认，本周四西厅导览 10 点。','分厅补告独立确认了同一周、同一厅的导览。'],
    art:['课程回条','馆方确认，本周四西厅体验课 10 点。','回条只说体验课，导览时刻仍待核实。']
  }
  const initialTour=()=>({chosen:[],basis:'',reply:null,rooted:false,extra:'',attempts:[]})
  const selectedRows=arr=>arr.slice().sort().map(i=>lines[i][0]).join('、')||'一处也没圈'
  function tourView(s){
    const list=lines.map(([label,hour,from],i)=>`<li><button type="button" data-rp="row-${i}" aria-pressed="${s.chosen.includes(i)}">
        <span>${label} </span><span>${hour} <small>${from}</small></span> <i>${s.chosen.includes(i)?'返查':'保留'}</i></button></li>`).join('')
    const beforeDocs=s.rooted&&s.reply?.entry
    const answer=s.rooted?
      `<p class="rp-clipping">独立核对每份补件，上一张补件的结论不带过来。<br>你已留下返查单　<b>${selectedRows(s.chosen)}</b>。两处都得先撤下那个时刻。</p>
       ${button('repick','改圈返查的栏位','class="ft-text"')}
       ${group('每次只看一份补件。哪份能让这两处都恢复原来的时间？',`<div class="rp-adds">${Object.entries(adds).map(([key,[name,body]])=>pick('doc-'+key,'<b>'+name+'</b>'+body,s.extra===key)).join('')}</div>`)}
       ${bar(primary('restore','按这份材料试着恢复'))}`:
      `${group('点一行圈为返查，再点一次改回保留。',`<ul class="rp-list">${list}</ul>`)}
       ${group('凭哪一处记录划定返查范围？',bar(...Object.entries(reasons).map(([key,text])=>pick('basis-'+key,text,s.basis===key))))}
       ${bar(primary('audit','把这张单交给值班编辑'))}`
    return (beforeDocs?result('tour',s.reply):'')+answer+(beforeDocs?'':result('tour',s.reply))+journal('取回旧单对照',s.attempts)
  }
  function tourAction(s,k){
    if(k.startsWith('row-')){
      const i=Number(k.slice(4))
      return {...s,reply:null,chosen:s.chosen.includes(i)?s.chosen.filter(n=>n!==i):[...s.chosen,i]}
    }
    if(k.startsWith('basis-')||k.startsWith('doc-')){
      const [field,key]=k.split('-'),name=field==='basis'?'basis':'extra'
      return {...s,reply:null,[name]:s[name]===key?'':key}
    }
    if(k==='repick')return {...s,rooted:false,extra:'',reply:null}
    const save=(label,reply,rooted)=>({...s,reply,rooted,attempts:[...s.attempts,`<b>${label}</b><br>${reply.title}${reply.why}`]})
    if(k==='restore'){
      if(!s.extra)return {...s,reply:note('还没有调材料。','只选一份，这次不会沿用先前的补件。')}
      const [name,body,why]=adds[s.extra]
      const good=s.extra==='west'
      return save(name+' · '+body,note(good?'两处都能恢复到 10 点。':'这两处暂时仍要留空。',why+
        (good?'西厅导览改引补告，大厅周表再跟着它更新。上月存档仍按原版保留。':'要恢复，请看这份材料说的对象、日期，以及它从哪儿得来。')),true)
    }
    if(!s.basis)return {...s,reply:note('还差返查依据。','已圈 '+s.chosen.length+' 处。请再指出你用来判定范围的一条记录。')}
    const chosen=i=>s.chosen.includes(i)
    const wrong=s.chosen.filter(i=>![1,3].includes(i))
    const missingRows=[1,3].filter(i=>!chosen(i))
    const scope=!wrong.length&&!missingRows.length,right=s.basis==='fresh'
    const title=scope?(right?'这张单能交给两处排字员。':'范围可以保留，依据得再查。'):
      right?'条款找到了，圈的范围还得核对。':'圈法和依据都需要再查。'
    const tips=[]
    if(chosen(0))tips.push('你会撤下仍有现行条款支持的东厅时刻。')
    else if(chosen(2))tips.push('体验课用的条款这轮没有改动。')
    else if(chosen(4))tips.push('上月存档已经封存，本次委托只管在排的新稿。')
    else if(missingRows.length===2)tips.push('有一条已失去依据的时间会随导览和抄件一起印出。')
    else if(missingRows.length===1)tips.push(missingRows[0]===1?'抄件退回了，供它抄的那行仍会照印。':'一份抄件还会沿用刚撤下的时刻。')
    if(!right)tips.push(s.basis==='lesson'?'你引用的条款只交代上课时间。':'收到纸样只能证明交接过。')
    if(scope&&right)tips.push('同一条依据先支撑西厅导览，再传到大厅周表。其他栏没有因此失去依据。')
    return save(selectedRows(s.chosen)+' · '+reasons[s.basis],{...note(title,tips.join('')),entry:scope&&right},scope&&right)
  }

  const parts={
    read:[firstRead,intake,intakeAction,'重开周一简报'],
    proof:[initialProof,proofBoard,proofAction,'清空推演，回到第 0 版'],
    wait:[initialWait,waitChart,(s,k,v)=>s[k]===v?s:{...s,[k]:v},'重计工时'],
    tour:[initialTour,tourView,tourAction,'重拿讲解单']
  }
  function partHTML(id,s,depth){
    return parts[id][1](s)+`<div class="rp-trail">${button(id+'-undo','退一步','class="ft-text"'+(depth?'':' disabled'))}${button(id+'-reset',parts[id][3],'class="ft-reset"')}</div>`
  }
  const section=id=>`<div class="rp-lab" data-rp-region="${id}"><div class="rp-live" role="status" aria-atomic="true"></div><div class="rp-frame">${partHTML(id,parts[id][0](),0)}</div></div>`

  function render(){
    return `<section id="experiment">
      <h2>周二，接着哪一秒往下读？</h2>
      <p class="ft-intro">你接手一份每周更新的研究简报。三路来源，两路没报新东西。周二接班的人要从哪里继续查，才不会漏掉一篇迟来的修订？</p>
      <p class="ft-note">本章的编辑部、书签和校样都是虚构的。书签记的是读过的最新一条的时间。源站能按时间返回各版记录，落款精确到秒。</p>
      ${section('read')}
      <h3>读过，报过，对方收过</h3>
      <p>这三个问题有三份记录。翻到哪里看书签，哪件事已经提过看已报清单，简报有没有送到要查收件方的记录。少了最后一份，最多能说明自己做到了哪一步，不能保证对方收到了。</p>
      <p>Anthropic 在 2026 年 10 月的简报示例里，先到频道查当天标题，临发前再核每条现状。旧事已经解决就拿掉，确认不了的也撤下，原因留在运行记录里。某个来源读不通，可以交其余内容并点明缺口。若连读哪些来源、发到哪里这份只读偏好都取不到，这一轮就要停。</p>
      <p>它只往一个 Slack 频道直发，无须人工批准。发前记「正在发」。收到成功标志和消息时间标识后，才记「已发」并更新清单和书签。若只知道可能发过，清单和书签都先不动。查清是原帖还是缺帖，才能决定怎样续办。</p>
      <p>还有两种安静的早晨。上游失联，会话可能照跑，只少了一组工具。预算用完，运行可能暂停，等不到错误通知。值班人要分头查读取结果和停止原因。</p>
      <p class="ft-note">上面的周一已经确认送达。周二的补读、去重和人工选稿，是把简报用到研究项目时加的办法。真实来源若只给最新网页，还要另存历史版本或定期重查旧链接。一次重叠读取兜不住无限晚到的记录。</p>
      ${sources(own('sec-8-1','原章 · 六条规则'),src('Anth-26','s2-4','Anth-26 · 原文结尾'),src('Anth-26','s2-3','发前核实与三种状态'),own('sec-8-5','研究项目 · 周更范围'))}
    </section>
    <section id="reprint-page">
      <h2>两位编辑都交稿了，总表为什么还会错？</h2>
      <p>再来看一条已经找回的勘误。你在排增订版，已锁定的旧版留档。书里有一章解释缓存，手册教人设置缓存。两处的结论还各有一格印在同一张总表里。</p>
      <div class="rp-correction"><small>假想指南 · 第 4 条</small><p>缓存可以复用 60 分钟。<ins>这项说明只适用于甲版。</ins></p></div>
      <p>一份工单改章节和总表左格，另一份改手册和右格。两位编辑领走的是当时整张表的副本，各自在副本上改一格。试着让两位都先取底，再决定交回哪一部分。</p>
      <p class="ft-note">本页约定，只有勘误范围获准，两份待办才可开工。整页交回会用整张副本替换当前表，只合入本格则在当前表上改一格。正文各改各的。没有真实写入。</p>
      ${section('proof')}
      <h3>一把锁究竟管什么？</h3>
      <p>把交稿顺序倒过来试。哪一格变回旧说法？再把认领范围改成连总表一起占住。它能挡住后来者，也让两件原本能同时做的校读排起队。如果两个修改分得开，可以让两人各自读，在交回时只合入自己那格，再查合起来的结果。若两人要改的是同一格，就得先停下来解决分歧。</p>
      <p>2026 年 2 月，Nicholas Carlini 写到 16 个 Claude 一起用 Rust 写 C 编译器。每次认领往 Git 里添一份按任务命名的文件，撞了名字就换题。可编 Linux 内核时，大家还是会追到同一个错误，反复覆盖对方的修改。文件名分开，没能把失败也分开。</p>
      <p>他让 GCC 编译大部分文件，给新编译器留一小组，合起来看能否工作。失败再换回一部分，缩小范围。现在不同人能查不同组了。还有些文件单独都好，配在一起才坏，最后仍须查组合。日常快速测试则在同一位执行者那里固定抽样，换一台虚拟机再随机，便于重测自己刚改的东西。</p>
      <p>接近 2,000 次会话，API 成本略低于 2 万美元，新编译器能构建 Linux 6.9。多数编译测试套件通过率达 99%，仍有例外，x86 引导的 16 位部分还要请 GCC 帮忙。这样的结果说明哪些验证行得通，推不出多加一人就能多修多少错误。</p>
      ${sources(own('sec-8-2','原章 · 编译器的边界'),src('Anth-18','s2-2','Anth-18 · 任务文件'),src('Anth-18','s2-4','分组换回 GCC'),src('Anth-18','s3-1','实验规模与限制'))}

      <h3>把工单交给谁，怎么知道他真的动手了？</h3>
      <p><b>先找工作。</b>DeepSeek 的原型给消息和讨论串稳定编号，已经有人跟进的对话先回到原委托。推断出的新工作可先开观察模式，只记下原本会接的任务。明确请求仍能走原来的路径。试点时，我也会抽查没接的消息，看看哪些本该有人跟进。</p>
      <p><b>再看能不能派。</b>OpenAI 的 Symphony 从已有工单起步。规划者把 React 升级排在迁往 Vite 之后。附录草案 §8.2 对待办状态 Todo 检查阻塞项是否都到终态，还要看工单是否已被认领、全局及本状态是否有空位。这里有个容易错过的条件。取消也可能算终态。上面的编辑部额外要求确实核准，不能靠关掉前置单代替。</p>
      <p><b>再去查有没有开工。</b>DeepSeek 9 月论文实验用持久消息箱唤起队友。12 月收录的手册写的是普通 Subagent 消息，旧邮箱只作兼容。改板不会叫醒空闲队友，写入范围也只是提示。任务有了负责人、队友收到通知、拿到独占权，三件事分别需要证据。</p>
      <p><b>最后才是停工和验收。</b>Symphony 草案 §8.5 先查停滞，真的超时就停掉并排队重试。若只是看板状态没刷新到，仍在跑的任务继续，下轮再查。查实进入终态就停工清理，移出活动范围但未终结则留工作区。进程结束本身不能替人接受工作，交付时看演示、测试和审阅结果。</p>
      ${sources(src('DS-13','s2-3','DS-13 · 编号'),src('DS-06','s2-4','DS-06 · 跟进'),src('DS-07','s2-4','DS-07 · 观察模式'),src('DS-17','s9-2','论文与手册的差别'),src('DS-19','s2-4','DS-19 · 团队消息'),src('OAI-06','s2-6','Symphony · 准入与停工'),own('sec-8-3','原章 · 看板和执行环境'))}
    </section>
    <section id="reprint-clock">
      <h2>取版快了九倍，交卷能提前多久？</h2>
      <p>如果每周只查两篇，我会先拿一张待办单和一次人工复核。决定要不要改造系统之前，先问一句，上一轮最后等的是谁？</p>
      <p>把 Anthropic 一张图里的中位数拿来做一道假设题。原来每份改动花在版本控制上的时间是 34 分钟，换成 Scion 是 3.7 分钟。这里把它们当作两次固定的取版用时。另有一人负责核读，什么时候可以开读由你决定。</p>
      ${section('wait')}
      <p class="ft-note">只有上面两项中位数取自原图。这里没加排队或交接开销，核读时间是自选的。这道题不能估算真实项目的总工期，尤其不能把各段中位数相加当作总时长中位数。</p>
      <figure class="rp-source">
        <img src="local-media/Anth-20/20-06.webp" width="2560" height="3122" loading="lazy" alt="Scion 原表按不同任务分组。每份变更的 Agent 版本控制中位时间从 34 分钟减为 3.7 分钟。计算和 CI 作业的检出另列，单位是秒。">
        <figcaption>Anth-20 · 附件 20-06。灰色为 Git，橙色为 Scion。倒数第二组每份变更标 9.2 倍，每天估计省 1.1 万 Agent 小时。最下面两行是计算作业和 CI 作业检出，分别从 175 秒到 22 秒、31 秒到 3.5 秒。原图标 8.0 倍和 8.8 倍。原文另有「两个数量级」的概述，这两行中位数不能证明那个倍数。</figcaption>
      </figure>
      <h3>同一个等待，放大到整个仓库</h3>
      <p>Anthropic 说，2026 年 5 月单仓每天约合入 2,500 项改动，9 月一天超过 30,000 项。光是 CI 每天就要检出约 2,500 万次，压缩后的工作副本还超过 25 GB。大多数客户本来就在线，于是 Scion 把查历史、比差异等工作交给服务端。只查资料的作业甚至不用拉整份代码。</p>
      <p>新变更只记相对父版改了哪些文件，和移动分支指针分开办。按需取文件时，节点、区域、权威服务分层回答。工程师还否决过逐条扫提交历史来查合入时间的方案，评审系统本来就知道。若你的同事常年离线，上面第一项前提便不成立。</p>
      <p>换成 Google 的算力池，又是另一种等待。个人早晚高峰、企业办公时间和可推迟的评测不完全重合。低优先级任务能错峰，让出资源给交互任务，但调度仍须遵守数据位置等限制。2026 年 10 月的文章只说计划推出预览，没有给出通用的节省比例。</p>
      ${sources(src('Anth-20','s3-2','核对 Scion 原图'),src('Anth-20','s2-1','六项设计取舍'),src('Anth-20','s9-2','哪些数字要重测'),src('Goog-06','s2-7','Goog-06 · 三类负载'),own('sec-8-4','原章 · 每日合入与人审'))}
    </section>
    <section id="reprint-review">
      <h2>测试通过了，为什么还要退稿？</h2>
      <p>试想助手把指南里的一段话拷到总表，今天逐字相同。下一次指南更新，那段话还会跟着变吗？</p>
      <p>Anthropic 把 Messages API 从 Python 迁到 Rust 时，恰好退回过这样的修改。旧服务实时取得搜索工具的说明，新服务还没接通。助手把说明复制到文件里，验证器给了通过。工程师要求继续改，因为上线时依然需要那个服务。一次相同，没有补上以后保持相同的办法。</p>
      <figure class="rp-source">
        <img src="local-media/Anth-19/19-16.webp" width="2400" height="1072" loading="lazy" alt="2026 年 4 月到 9 月，API 的 Rust 代码每两周合入量从不足 100 增长到一度超过 3,000，包含与迁移无关的改动。">
        <figcaption>Anth-19 · 图 16。每根柱是两周里合入的改动，只计 API 的 Rust 代码，也含迁移以外的工作。图中高点超过 3,000，和上一节单仓每天超过 30,000 的范围不同。同文另说 5 月全公司合入的代码中超过 80% 由 Claude 编写，数的又是代码占比。</figcaption>
      </figure>
      <p>原文图 6 还给了一次更直接的提醒。4 月测试约 98% 通过，所比线上请求只有约四分之一输入相符。测试里算一例的错误，线上可能天天碰到。团队让模型只答一次，回放同一结果，逐段比较前后的处理。图末的 99.6% 是抽样输入匹配率，回复另比。部署后，还要看同类请求里旧差异会不会回来。</p>
      <h3>为什么有人收紧检查，有人却让改动先合入？</h3>
      <p>写编译器的团队曾经一添功能就引入回归，于是加严检查。OpenAI 的另一个内部项目修正便宜，等待昂贵，短周期 PR 遇到偶发测试失败有时随后再处理。Scion 团队则把部分验证移到合入后、部署前。三种做法问的是同一件事，下一次发现错误时，还来得及把后果收回来吗？</p>
      <p>回到书稿，我会让两个人并行交可改的校样，把范围和正文一致性留在定版前查。${src('Anth-23','s2-4','Anth-23')} 提供了一个分工例子。新会话找问题，原会话修复，先写好的规则决定能否合入。对可信作者，小改动通过自动评审和安全检查可以免人工审看，普通产品变更一人，高风险两人。这个人数来自他们的团队，适用级别也不能让作者自己选。</p>
      <p>还有一种忙碌要提防。该文记录一个 PR 一夜间反复审改超过 50 轮。小意见限量，重审看增量，给自动修复设轮数，把反复出现的错误沉淀成测试。这时先把重复审改的原因查出来，再决定是否增派人手。</p>
      <h3>只在需要判断时叫人</h3>
      <p>Symphony 报告部分团队前三周合入的 PR 增长了 500%，没有披露起始数量。别据此给自己定指标。OpenAI 和 DeepSeek 都观察到一人通常能跟住三到五个活跃会话。怎样把真正需要人的那件事提出来？</p>
      <p>DeepSeek 先用程序过滤，再让模型判断，试过把即时回复限制在 100 词内。监督面板先列待人决定的事，后列健康和历史。MiniMax 的补充报告把日常汇报合在轮次边界，只有必须用户决定的阻塞才打断人。试一周时，分别记下有多少限时问题被漏掉、值班者找出第一件待决事项用了多久。报告里的折算时间不能替代这种观察。</p>
      ${sources(src('Anth-19','s2-4','Anth-19 · 退回修复'),src('Anth-19','s3-2','对读图 6 与图 16'),src('Anth-23','s2-4','Anth-23 · 审阅分工'),src('OAI-02','s2-7','OAI-02 · 等待成本'),src('DS-02','s2-4','DS-02 · 即时消息'),src('DS-05','s2-3','DS-05 · 谁要行动'),src('DS-10','s2-1','DS-10 · 面板顺序'),src('MiniMax','s2-4','MiniMax · 第 22 页'))}
    </section>
    <section id="reprint-tour">
      <h2>讲解单上都写着 10 点，该撤下哪些？</h2>
      <p>木刻馆在排本周四的讲解单。馆讯没有换网址，昨夜只改了第 2 条。请把新稿里失去依据的时间圈出来返查，其他项原样保留。存档只供追溯。没有本周馆方对应场次的确认，先空着，不猜时间。</p>
      <div class="rp-correction"><small>馆讯第 2 条 · 今早复核</small><p>原来写「周四 10 点，<del>东、西两厅</del>安排导览」。<br>现改成「周四 10 点，<ins>东厅</ins>安排导览」。</p>
        <small>第 5 条没改 · 西厅周四 10 点开体验课。所有校样均已签收。</small></div>
      ${section('tour')}
      <p class="ft-note">馆名、时间和补件均为假设。只在这里改校样，没有发布。</p>
      <p>下次拿到更新，先找它改动的那句话。把直接用这句话作决定的地方列出来，再沿着抄件查一次。监测到一条新材料，可以马上进候选清单。已锁定的版本仍按当时的样本和证据重查，增订版另行核读和验收。</p>
      ${sources(own('sec-8-5','回看周更项目'),own('experiment','换一条书签再试'),own('reprint-page','查一张共用的总表'))}
    </section>`
  }

  function mount(host){
    const doc=host.ownerDocument
    function show(target){
      if(!target||target.disabled)return
      if(doc.activeElement!==target)target.focus({preventScroll:true})
      const r=target.getBoundingClientRect()
      const h=doc.querySelector('header')?.getBoundingClientRect().bottom||90
      if(r.top<Math.min(h,window.innerHeight*.38)+10||r.bottom>window.innerHeight-12){
        target.scrollIntoView({block:r.height>window.innerHeight*.57?'start':'center',behavior:'instant'})
      }
    }
    for(const region of host.querySelectorAll('[data-rp-region]')){
      const id=region.dataset.rpRegion
      const frame=region.querySelector('.rp-frame'),live=region.querySelector('.rp-live')
      const [initial,,apply]=parts[id],stack=[]
      const locate=k=>frame.querySelector('[data-rp="'+k+'"]')
      let s=initial()
      function respond(event){
        const changed=event.type==='change'
        const origin=event.target.closest(changed?'select[data-rp]':'button[data-rp]')
        if(!origin||origin.disabled||!frame.contains(origin))return
        let k=origin.dataset.rp
        const undo=k===id+'-undo',reset=k===id+'-reset'
        const prior=frame.querySelector('.rp-journal')?.open
        if(undo){
          if(!stack.length)return
          const prev=stack.pop()
          s=prev.s;k=prev.k
        }else if(reset){
          s=initial()
          stack.length=0
        }else{
          if(changed&&origin.selectedIndex<0)return
          const next=apply(s,k,origin.value)
          if(s===next)return
          stack.push({s,k})
          s=next
        }
        featurePages.redraw(frame,partHTML(id,s,stack.length),origin)
        const log=frame.querySelector('.rp-journal')
        if(prior&&log)log.open=true
        const first=frame.querySelector('button:not(:disabled),select')
        const feedback=frame.querySelector('.rp-result')
        const original=locate(k)
        let focus=original
        let status=''
        if(reset||k==='fresh'&&!undo){
          focus=first
          status=reset?'本段已经重开，刚才的记录已清空。':'上一稿推演已保留。现在是第 '+s.cycle+' 稿。'
        }else if(undo){
          status='退回一步。'+(s.reply?.title||'')
          if(id==='wait')status+=frame.querySelector('.rp-minutes').textContent
          if(id==='read'&&s.guess!==null)status+=scanNote(s).title
        }else if(k==='repick'){
          focus=first
          status='保留刚才的圈法，可重新判断。'
        }else if(changed){
          if(id==='read')status='按新条件重新估数。'
          if(id==='proof')status='这次'+scopes[s.mode]+'。'
        }else if(feedback){
          focus=feedback
        }else if(k.startsWith('mark-')){
          status='指南的书签写在'+marks[s.mark]+'。接着选周二的读法。'
        }else if(k.startsWith('row-')){
          status='已圈出 '+s.chosen.length+' 处。'
        }
        live.textContent=status
        show(focus&&!focus.disabled?focus:first)
      }
      frame.addEventListener('click',respond)
      frame.addEventListener('change',respond)
    }
  }
  window.studyFeatures['0-8']={title:'再来一篇，哪些结论需要复查？',menu,render,mount}
})()
