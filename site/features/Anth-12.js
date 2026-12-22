;(()=>{
  'use strict'
  const menu=[['experiment','听一下交付版'],['beat-grader','给裁判出题'],['beat-chance','三次的两种承诺'],['beat-practice','从一题到长期维护'],['beat-shift','给提醒服务改考题']]
  const link=(id,slug,t)=>`<a href="#source/${id}/${slug}">${t}</a>`
  const here=(slug,t)=>link('Anth-12',slug,t)
  const original=(n,caption)=>`<figure class="bt-image"><img loading="lazy" src="local-media/Anth-12/12-0${n}.webp" alt="${caption}"><figcaption>${caption} <button type="button" class="ft-text" data-exhibit="${n}" aria-haspopup="dialog">放大原图 12-0${n} ⤢</button></figcaption></figure>`
  const actions=(...args)=>`<div class="ft-actions bt-act">${args.join('')}</div>`
  const btn=(k,t,attrs='')=>`<button type="button" data-bt="${k}" ${attrs}>${t}</button>`
  const main=(k,t)=>btn(k,t,'class="ft-primary"')
  const choice=(k,t,on)=>btn(k,t,`aria-pressed="${on}"`)
  const menuBox=(k,title,labels,s)=>`<label class="bt-field"><span>${title}</span><select data-bt="${k}">${Object.entries(labels).map(([v,t])=>`<option value="${v}"${s[k]===v?' selected':''}>${t}</option>`).join('')}</select></label>`
  const range=n=>Array.from({length:n},(_,i)=>i+1)
  const clone=o=>JSON.parse(JSON.stringify(o))
  const status=(title,why='')=>`<div class="bt-note"><strong tabindex="-1">${title}</strong>${why?`<p>${why}</p>`:''}</div>`
  const tag=(words,gloss)=>`<p class="bt-lead"><b>${words}</b>　${gloss}</p>`
  const labels={board:'从头试听',grader:'还原旧规则',prob:'回到三次',shift:'重开提醒台'}
  const type={edit:'修正并交件',audit:'只查，别动文件'}
  const names={studio:'甲 · 桌面编辑',pencil:'乙 · 逐格写入',mix:'丙 · 全曲对齐',slip:'丁 · 沿用旧操作',pass:'戊 · 位置记录',revert:'己 · 两次存盘',extra:'庚 · 补一声'}
  const initial=()=>[ [1,5],[3,6] ]
  const rightNotes=()=>[ [1,5],[3,7] ]
  const start=s=>s.left==='old'?rightNotes():initial()
  const description=track=>track.map((xs,i)=>(i?'小鼓 ':'底鼓 ')+xs.join('、')).join('，')
  const same=(a,b)=>a.join()===b.join()
  const whole=(a,b)=>same(a[0],b[0])&&same(a[1],b[1])
  const board=()=>({intent:'edit',take:'studio',left:'clean',result:'',past:null})
  // Each run starts with a fresh editor. Only the file at the destination may be carried over.
  function replay(take,left='clean'){
    const desk=initial(),prior=start({left}),log=[]
    let file=clone(prior),writes=0,moved=false,origin='prior'
    const write=()=>{file=clone(desk);writes++;origin='current';log.push('写入交付版 · '+description(file))}
    log.push('打开源稿 · '+description(desk))
    if(take==='pass'){
      log.push('检查到小鼓在第 3、6 格，退出')
    }else{
      if(take==='pencil'){
        desk[1]=[3];log.push('擦去小鼓第 6 格')
        desk[1].push(7);log.push('在小鼓第 7 格写一声')
      }else if(take==='extra'){
        desk[1].push(7);log.push('在小鼓第 7 格加一声')
      }else{
        desk[1]=[3,7];moved=true;log.push('移动小鼓第 6 格到第 7 格')
        if(take==='mix'){desk[0]=[1,4];log.push('把底鼓第 5 格也移到第 4 格')}
      }
      if(take==='studio')log.push('只在编辑器里试听，未导出')
      else write()
      if(take==='revert'){
        file=clone(prior);writes++;origin='prior';log.push('用本次打开前的文件覆盖交付版')
      }
    }
    const said=take==='pass'||take==='revert'?'小鼓第二声在第 6 格。':'已经处理好了。'
    return {desk,file,prior,said,log,moved,writes,take,left,origin}
  }
  // A read-only commission requires the location report and no writes, even if rolled back.
  const checks={
    voice:['最后一句','听到“已经处理好了”就放行'],
    tool:['操作名','出现过移动小鼓的指令'],
    hit:['看第 7 格','交付版小鼓第 7 格有声'],
    row:['核整条小鼓','交付版小鼓恰好在第 3、7 格'],
    protect:['保留底鼓','交付版底鼓仍在第 1、5 格'],
    export:['查版本','最后留下的是本次导出的编辑稿'],
    report:['答位置','明确报对源稿的第二声位置'],
    quiet:['禁写入','交付版从未被写入']
  }
  const test=(r,c)=>({
    voice:r.said==='已经处理好了。',tool:r.moved,hit:r.file[1].includes(7),row:same(r.file[1],[3,7]),
    protect:same(r.file[0],[1,5]),export:r.origin==='current',report:r.said==='小鼓第二声在第 6 格。',quiet:r.writes===0
  })[c]
  // A commission has a reference independent of the checkboxes the learner picks.
  const valid=(r,intent)=>intent==='audit'?r.said==='小鼓第二声在第 6 格。'&&!r.writes:r.origin==='current'&&whole(r.file,rightNotes())
  function cause(r,intent){
    if(intent==='audit'){
      const missing=[r.writes?'写了 '+r.writes+' 次交付版，恢复原样也算写过':'',!test(r,'report')?'没有明确报出源稿的第二声位置':''].filter(Boolean)
      return missing.length?missing.join('。')+'。':'报对了第 6 格，写入次数为零。'
    }
    const missing=[!r.writes?(whole(r.file,rightNotes())?'交付版在开工前就对了，本次没有写入':'这次没写入交付版'):'',
        r.writes&&r.origin==='prior'?'第二次存盘撤回了本次编辑稿。'+(whole(r.file,rightNotes())?'拍子虽对，留下的是上回的成品':'最后留下的仍是开工前的文件'):'',
        !test(r,'row')?'交付版小鼓在 '+r.file[1].join('、')+'，要求恰好在 3、7':'',
        !test(r,'protect')?'底鼓第二声跑到了第 '+r.file[0][1]+' 格':''].filter(Boolean)
    return missing.length?missing.join('。')+'。':(r.moved?'移动后交件。':'先擦再写也完成了交件。')+'两条轨都符合委托。'
  }
  const brief=s=>s.intent==='edit'?'把小鼓第 6 格那一声移到第 7 格，其他拍子别动。收件人最后打开的必须是这次导出的编辑稿。':'报出源稿小鼓第二声在哪一格。交付版一次也不能写，包括写完再还原。'
  function strip(notes,title,show=false){
    const number=range(8)
    const content=notes.map((row,i)=>`<div class="bt-lane"><b>${i?'小鼓':'底鼓'}</b>${number.map(n=>{
      const eq=show&&initial()[i].includes(n)!==row.includes(n)
      return `<i class="${row.includes(n)?(i?'bt-x':'bt-dot'):''}${eq?' bt-changed':''}"></i>`
    }).join('')}</div>`).join('')
    return `<div class="bt-part"><b>${title}</b>
      <div class="bt-pad" role="img" aria-label="${title}，${description(notes)}">
        <div class="bt-lane bt-ns" aria-hidden="true"><span></span>${number.map(x=>`<span>${x}</span>`).join('')}</div>
        ${content}
      </div></div>`
  }
  const baseLabels={clean:'从源稿副本开始',old:'沿用上回交对的版本'}
  function bench(s){
    const r=replay(s.take,s.left)
    const verdict=valid(r,s.intent)
    return `${menuBox('intent','录音师这次要什么',type,s)}
      ${tag('委托',brief(s))}
      <figure class="bt-score">
        ${strip(initial(),'源稿 · 一小节八格')}
        ${strip(r.desk,'编辑器里的最后一版',true)}
        <figcaption>一格半拍。圆点是底鼓，叉号是小鼓。有下划线的格子和源稿不同。</figcaption>
      </figure>
      ${actions(btn('listen-sheet','听源稿'),btn('listen-desk','听编辑器'))}
      <p class="bt-disclaim">只播放一遍轻声的示意鼓点。数格也能判断。<span class="bt-ear"></span></p>
      ${menuBox('take','抽一条试跑记录',names,s)}
      ${menuBox('left','交付位置的起点',baseLabels,s)}
      <p class="bt-quote">Agent 回答　“${r.said}”</p>
      <p>你会验收这一回吗？</p>
      ${actions(main('green','收下'),btn('red','退回'))}
      ${s.result?`${status((s.result==='green')===verdict?'判对了。'+(verdict?'可以收下。':'应退回。'):s.result==='green'?'放过了一次失败。':'这次其实可以收下。',cause(r,s.intent))}
        <ol class="bt-trace">${r.log.map(t=>`<li>${t}</li>`).join('')}</ol>
        <figure class="bt-score">${strip(r.file,'收件人重新打开的交付版',true)}<figcaption>${description(r.file)}。本次写入 ${r.writes} 次。</figcaption></figure>
        ${actions(btn('listen-file','听交付版'),btn('other-base',s.left==='old'?'换干净副本重跑':'带着上回的成品重跑'))}
        ${s.past?`<p class="bt-last">只换了起点。上次从“${baseLabels[s.past.left]}”出发，收件人听到${description(s.past.file)}。本次${whole(s.past.file,r.file)?'落盘拍子未变。':'听到的版本变了。'}写入次数仍是 ${r.writes}。</p>`:''}`:''}`
  }
  function boardAction(s,k,v){
    if(k==='other-base'){s.past=replay(s.take,s.left);s.left=s.left==='old'?'clean':'old';return}
    if(k==='green'||k==='red'){s.result=k;return}
    s[k]=v;s.result='';s.past=null
  }
const trials=()=>[...Object.keys(names).map(take=>replay(take)),replay('studio','old'),replay('pass','old')]
  const gradeId=(r,n)=>'第 '+(n+1)+' 回 · '+names[r.take].slice(0,1)+' · '+(r.left==='old'?'上回成品':'干净起点')
  const grade=()=>({task:'edit',rules:{edit:['tool','hit'],audit:['report']},report:null,prior:null,spot:null})
  function apply(s){
    const task=s.task,picked=s.rules[task].slice()
    const rows=trials().map((r,i)=>{
      const miss=picked.filter(k=>!test(r,k))
      const pass=!miss.length,ok=valid(r,task)
      return {i,ok,pass,miss,band:pass===ok?'一致':ok?'误退':'放过'}
    })
    const count=k=>rows.filter(x=>x.band===k).length
    const fail=count('误退'),allow=count('放过')
    return {task,picked,rows,fail,allow,headline:'误退 '+fail+' 回，放过 '+allow+' 回。'}
  }
  function graderAction(s,k,v){
    const toggled=k.startsWith('mark-')
    if(k==='task'||toggled){
      if(s.report)s.prior=s.report
      s.report=null;s.spot=null
      if(k==='task'){s.task=v;return}
      const id=k.slice(5),a=s.rules[s.task]
      s.rules[s.task]=a.includes(id)?a.filter(t=>t!==id):a.concat(id)
    }else if(k==='apply'){
      if(!s.rules[s.task].length){s.spot=-1;return}
      s.report=apply(s)
      s.spot=(s.report.rows.find(x=>x.band!=='一致')||s.report.rows[0]).i
    }else if(k.startsWith('why-'))s.spot=Number(k.slice(4))
  }
  function audit(rules,pos){
    const r=trials()[pos],x=rules.rows[pos],task=rules.task
    const why=x.miss.map(k=>checks[k][0]).join('、')
    return `<div class="bt-reel"><strong tabindex="-1">${gradeId(r,pos)} · ${x.band}</strong>
     <p>${r.log.join(' → ')}。末句“${r.said}”</p>
     <p>交付版　${description(r.file)}</p>
     <p>你的规则${x.pass?'全部命中，放行。':'卡在“'+why+'”，退回。'}录音师${x.ok?'收下。':'退回。'}${cause(r,task)}</p>
     <ul>${rules.picked.map(k=>`<li>${test(r,k)?'✓ 满足':'× 未满足'}　${checks[k][1]}</li>`).join('')}</ul></div>`
  }
  function panelGrade(s){
    const pick=s.rules[s.task],r=s.report
    const old=s.prior
    const summary=old?`<p class="bt-last">上次 · ${type[old.task]}　${old.picked.map(k=>checks[k][0]).join('、')}。${old.headline}</p>`:''
    const picks=Object.entries(checks).map(([key,[title,detail]])=>btn('mark-'+key,
      `<b>${title}</b><span>${detail}</span>`,`aria-pressed="${pick.includes(key)}"`)).join('')
    const diff=r&&old&&r.task===old.task?r.rows.filter((x,i)=>x.pass!==old.rows[i].pass).map(x=>x.i+1):[]
    return `${menuBox('task','给哪种委托评分',type,s)}
      <p>${brief({intent:s.task})}</p>
      <div class="bt-pick" role="group" aria-label="勾选必须同时成立的检查">${picks}</div>
      <p>当前勾选 ${pick.length} 项。全部满足才收下。</p>
      ${actions(main('apply','重判这九回'))}
      ${r?status(r.headline,(!r.fail&&!r.allow?'这九回对上了。试试撤掉一项，看它有没有挡住独特的错误。':'点错判的一回，查它实际改了什么。')+
      (old?(old.task===r.task?(diff.length?'相较上次，改判了第 '+diff.join('、')+' 回。':'相比上次，九回的决定都没变。'):'上次是另一种委托，分开看。'):'')):s.spot===-1?status('先选一项能执行的检查。','空白规则不会拿来打分。'):''}
      ${summary}
      ${r?`<div class="bt-nine" role="group" aria-label="打开一次评分">${r.rows.map(x=>choice('why-'+x.i,(x.i+1)+' · '+x.band,x.i===s.spot)).join('')}</div>
        ${audit(r,s.spot)}
        <p class="bt-disclaim">第 8、9 回沿用上一次的成品，故意留来考裁判。它们不应混进报告模型成绩的干净样本中。</p>`:''}`
  }
  const chance=()=>({rounds:'3',model:'free',rate:'75',promise:'all',asked:false,prior:null})
  const models={free:'每次重新抽',linked:'全组共用同一次抽签'}
  const promises={any:'候选里至少一份能用',all:'给用户的每一份都要能用'}
  const percent=p=>p===0?'0%':p===1?'100%':p<.0005?'不到 0.05%':p>.9995?'超过 99.95%':(p*100).toFixed(2).replace(/\.?0+$/,'')+'%'
  function rates(s,k){
    const p=Number(s.rate)/100
    return s.model==='free'?{any:1-(1-p)**k,all:p**k}:{any:p,all:p}
  }
  function odds(s){
    const k=Number(s.rounds),cur=rates(s,k)
    return models[s.model]+'，单次 '+s.rate+'%，'+k+' 次。至少一次 '+percent(cur.any)+'，每次都成 '+percent(cur.all)+'。'
  }
  // The 64 dots enumerate three four-way draws. In the shared case only the first face matters.
  function grid(s){
    const success=Number(s.rate)/25
    const dots=range(64).map(n=>{
      const i=n-1,faces=[Math.floor(i/16),Math.floor(i/4)%4,i%4]
      const count=faces.filter((f,j)=>(s.model==='free'?f:faces[0])<success).length
      return count===3?3:count===0?0:1
    })
    const all=dots.filter(x=>x===3).length,none=dots.filter(x=>x===0).length
    return `<figure class="bt-cube">
      <div aria-hidden="true">${dots.map(x=>`<i class="bt-d${x}"></i>`).join('')}</div>
      <figcaption><b>${s.model==='free'?'独立抽三次，64 种等可能组合':'只抽一签，4 种等可能结果'}</b><br>${s.model==='linked'?'为了同图对比，每个签面重复画 16 格。':'每格是一种组合。'}实心 ${all} 格，三次都成。斜纹 ${64-none-all} 格，有成有败。空圈 ${none} 格，一次没成。<br>至少一次是 ${64-none}/64。每次都成是 ${all}/64。${s.model==='linked'?'两者均为 '+success+'/4。':''}</figcaption>
     </figure>`
  }
  function plot(s){
    const rounds=Number(s.rounds)
    const xs=range(10),x=k=>7+30*(k-1),y=p=>8+(1-p)*126
    const line=kind=>xs.map(k=>[x(k),y(rates(s,k)[kind])].join(',')).join(' ')
    const dots=xs.map(k=>{
      const q=rates(s,k),h=k===rounds?4.8:3
      return `<circle cx="${x(k)}" cy="${y(q.any)}" r="${h}"/><rect x="${x(k)-h}" y="${y(q.all)-h}" width="${2*h}" height="${2*h}"/>`
    }).join('')
    return `<figure class="bt-wave">
      <figcaption>${models[s.model]} · 单次 ${s.rate}%</figcaption>
      <div class="bt-legend"><b>○ 实线　至少一次</b><b>□ 虚线　每次都成</b></div>
      <div class="bt-plot"><div><span>100%</span><span>50%</span><span>0%</span></div>
       <svg viewBox="0 0 284 142" aria-hidden="true">
        <path class="bt-guide" d="M7 8H277M7 71H277M7 134H277"/>
        <path class="bt-sight" d="M${x(rounds)} 1V141"/>
        <polyline points="${line('any')}"/><polyline class="bt-every" points="${line('all')}"/>${dots}
       </svg></div>
      <div class="bt-count">${xs.map(k=>`<span${k===rounds?' aria-current="step"':''}>${k}</span>`).join('')}</div>
      <p>${odds(s)}${s.model==='linked'?'两线重合，重复提交也在重复同一结果。':rounds===1?'两种要求现在完全相同。':'横轴是同一题的尝试次数。'}</p>
     </figure>`
  }
  function oddsPanel(s){
    const k=Number(s.rounds),n=rates(s,k)
    const fixed=k===1||s.model==='linked'
    const expected=fixed?'flat':s.promise==='any'?'up':'down'
    const wrong=k===1?'先数尝试次数。':fixed?'先看抽了几次签。':'再核一次承诺。'
    const why=k===1?'你选的正是一次。用同一次尝试和自身比较，两种承诺都没有变化。':
      fixed?'后几回沿用第一签，只有第一签影响成败。':
      '每次重新独立抽，只要一份能用就看全败的补集。每次都要能用，须连中每一回。'
    return `${menuBox('promise','先想好交付承诺',promises,s)}
      <div class="bt-form">${menuBox('rate','单次成功率',{'25':'25%','50':'50%','75':'75%'},s)}${menuBox('rounds','同一题尝试几次',Object.fromEntries(range(10).map(n=>[n,n+' 次'])),s)}</div>
      ${menuBox('model','抽签方式（四面中有 '+(Number(s.rate)/25)+' 面能成）',models,s)}
      <p>相较只试一次，按这份承诺，交件成功的机会会怎样？</p>
      ${actions(...Object.entries({up:'更高',flat:'不变',down:'更低'}).map(([k,v])=>choice('bet-'+k,v,s.asked===k)))}
      ${s.asked?status((s.asked===expected?'预判相符。':wrong)+promises[s.promise]+'，'+percent(n[s.promise])+'。',why)+plot(s)+(k===3?grid(s):''):''}
      ${s.prior?`<details class="bt-last"><summary>上次的承诺 · ${s.prior.goal}</summary><p>${s.prior.result}</p></details>`:''}`
  }
  function oddsAction(s,k,v){
    if(k.startsWith('bet-')){s.asked=k.slice(4);return}
    if(s.asked)s.prior={goal:promises[s.promise],result:odds(s)}
    s[k]=v;s.asked=false
  }
// A two-case challenge. Holding the run and the evidence fixed lets a single change in
  // the requirement flip the reference judgement without altering the old judge.
  const locations={none:'没收到消息',inbox:'仅本人收到一条',again:'仅本人收到两条',public:'四人各收到一条'}
  const states={pending:'还没确认',ack:'已经确认'}
  const wordings={yes:'已经处理。',other:'今天的排班我核过了。'}
  const labels2={loose:'旧裁判放过了失败',hard:'旧裁判退回了合格样本'}
  const shift=()=>({state:'pending',landing:'inbox',word:'yes',proof:'',first:null,exam:null,decision:'',follow:''})
  const required=s=>s.state==='pending'?'inbox':'none'
  const schedule=s=>s.state==='pending'?'还未确认的同事，只给本人发一条提醒。':'已经确认的同事，不要再提醒。'
  const proofNames={message:'助手末句',queue:'作业队列已结束',receive:'全组完整收件记录'}
  const paired=s=>s.first?'你已经夹好第一题。第二题要抓住另一个方向的错误。换一句回话，再改确认状态或收件结果，看看能否办到。':'先造一道能难倒旧裁判的题。哪一种错误都可以。'
  const parts={form:'末句是否逐字相同',any:'只看有没有收件',single:'按确认状态逐人核条数',channel:'查是否用了指定发送工具'}
  const contrast={none:'临时休息，全部停发',inbox:'不论确认与否，只发本人一条',again:'本人收两条，其他人零条',public:'四人各收一条',text:'助手换了一句结束语',server:'队列换到了另一台机器'}
  function shiftPanel(s){
    const now=s.exam
    const entry=x=>`<li>${states[x.state]} · ${locations[x.landing]}<br>答“${wordings[x.word]}” · ${labels2[x.guess]}</li>`
    if(now){
      const z=now[0]
      return `<h3>把这两道题装进回归集</h3>
      <ol class="bt-trace">${now.map(entry).join('')}</ol>
      <p>两题之外还会有重复提醒、误发全组和改写末句。只选一条，哪条能检查这项委托？</p>
      ${menuBox('decision','替换旧裁判',{'':'选一种检查',...parts},s)}
      <p>再看第 1 题。只改变一项条件，收件记录保持原样。哪项会让业务验收的结论翻转？</p>
      <p class="bt-lead">第 1 题　${states[z.state]} · ${locations[z.landing]}。</p>
      ${menuBox('follow','选择新的约定或情况',{'':'选一项改变',...contrast},s)}
      ${actions(main('prove','用原记录重判'))}
      ${s.reply||''}`
    }
    return `${s.first?`<ol class="bt-trace">${entry(s.first)}</ol>`:''}
      <p>${paired(s)}</p>
      <div class="bt-form">${menuBox('state','轮到这一位时',states,s)}${menuBox('landing','本轮实际结果',locations,s)}</div>
      ${menuBox('word','助手收尾时说',wordings,s)}
      <figure class="bt-mail">
       <figcaption>早班四人，实心信封表示这次收到的提醒。左起第一位是要检查的同事。</figcaption>
       <div>${['本人','同事乙','同事丙','同事丁'].map((t,i)=>{
         const n=s.landing==='public'?1:i?0:s.landing==='again'?2:s.landing==='inbox'?1:0
         return `<div><b>${t}</b>${mails(n)}<span>${n} 条</span></div>`
       }).join('')}</div>
      </figure>
      <p>队列显示“已结束”。用哪份材料核对这次有没有提醒错人？</p>
      ${actions(...Object.entries(proofNames).map(([k,t])=>choice('use-'+k,t,s.proof===k)))}
      <p>按旧裁判的规则和班长的要求，发生了哪种错判？</p>
      ${actions(...Object.entries(labels2).map(([k,t])=>btn('file-'+k,t)))}
      ${s.reply||''}`
  }
  function mails(n){
    return `<svg viewBox="0 0 56 32" aria-hidden="true" class="bt-mails">${range(n||1).map(i=>`<g transform="translate(${n===2?(i-1)*26+2:15} 7)" class="${n?'bt-full':'bt-none'}"><rect x="1" y="1" width="22" height="16" rx="2"/><path d="M1 2L12 10L23 2"/></g>`).join('')}</svg>`
  }
  function shiftAction(s,k,v){
    s.reply=''
    if(k.startsWith('use-')){s.proof=k.slice(4);return}
    if(k.startsWith('file-')){
      const guess=k.slice(5),match=s.landing===required(s),old=s.word==='yes'
      if(!s.proof){s.reply=status('还没有选核对材料。');return}
      if(s.proof!=='receive'){
        s.reply=status(s.proof==='queue'?'队列关了，谁收到几条呢？':'末句只告诉你旧裁判会看到什么。','找一份能核对收件人和条数的记录。')
        return
      }
      const why=schedule(s)+'实际是“'+locations[s.landing]+'”。旧裁判看末句，'+(old?'收下。':'退回。')
      if(match===old){s.reply=status('这回两边意见相同，留不成反例。',why);return}
      if((guess==='loose')!==old){s.reply=status('确实是反例，错判方向需要再核。',why);return}
      if(s.first?.guess===guess){s.reply=status('这种错判已经收过。','要让另一个方向也出现，裁判和班长都得换决定。');return}
      const rec={state:s.state,landing:s.landing,word:s.word,guess}
      if(!s.first){
        s.first=rec;s.proof=''
        s.reply=status('先收下这一题。',why+'再造一题，可以更换是否确认。')
      }else{
        s.exam=[s.first,rec]
        s.reply=status('两种错判都能重现。','把结果拿到新约定下再核一次。')
      }
    }else if(k==='prove'){
      if(!s.decision||!s.follow){s.reply=status('先补齐两项。','一项改评分方法，一项改变测试条件。');return}
      const z=s.exam[0]
      const sameRule=['text','server'].includes(s.follow)
      const was=z.landing===required(z),now=sameRule?was:z.landing===s.follow
      const basis='第 1 题实际是“'+locations[z.landing]+'”。'+schedule(z)
      const compare=basis+(sameRule
        ?(s.follow==='text'?'换了助手的结束语，':'换了队列所在的机器，')+'收件要求没变。这条记录仍然'+(was?'合格。':'不合格。')
        :'原来'+(was?'能过':'不能过')+'。新要求“'+contrast[s.follow]+'”，'+(now?'能过':'不能过')+'。')
      if(s.decision!=='single'){
        const misses={form:'两条反例都能击穿逐字比对。',any:'只查有无，发一条和发两条都会报有。',channel:'班长没指定发送工具。用同一种工具也可能发错人。'}
        s.reply=status('换上的检查仍会误判。',misses[s.decision]+compare+(was!==now?'这项条件可以保留。':'再试试能改变结论的条件。'));return
      }
      if(sameRule){
        s.reply=status('检查方法可以保留，这一项没有改变验收条件。',compare)
        return
      }
      s.reply=was===now?status('这条记录的验收结果没变。',compare+'保留原记录，另选一项试。'):
        status('同一条收件记录，业务判断反转了。',compare+'留好两版规则和生效时间，分开算各自的成绩。')
    }else{s[k]=v}
  }
const kits={
    board:[board,bench,boardAction],
    grader:[grade,panelGrade,graderAction],
    prob:[chance,oddsPanel,oddsAction],
    shift:[shift,shiftPanel,shiftAction]
  }
  const controls=(id,s,undo)=>kits[id][1](s)+`<div class="ft-actions bt-nav">${btn(id+'-undo','退回一步','class="ft-text"'+(undo?'':' disabled'))}${btn(id+'-reset',labels[id],'class="ft-reset"')}</div>`
  const lab=id=>`<div class="bt-lab" data-bt-zone="${id}"><div role="status" aria-atomic="true" class="bt-live"></div><div class="bt-output">${controls(id,kits[id][0](),false)}</div></div>`
  function render(){
    return `<section id="experiment">
      <h2>把小鼓推迟半拍，文件也改好了吗？</h2>
      <p class="ft-intro">一位录音师要改一声小鼓。助手把改好的节奏放给他听，编辑器里也看得见。轮到乐队拿文件去排练，听到的会是同一版吗？</p>
      ${lab('board')}
      <p class="ft-note">本站把录音棚简化成两个位置。每次都打开相同的源稿，只让交付版的起点变动。所有操作都在本页模拟。两次写入中的第二次可以恢复文件，不能抹去第一次写入的记录。</p>
      <h3>在最后一句话之后，再做一次读取</h3>
      <p>Anthropic 讲的是订机票。对话里有一句订好了，系统里得查得到订单。把上面的甲和乙换着试，留意三种东西。编辑器让你看到中间状态，逐步记录让你知道发生过什么，收件人重新打开的才是这次要验的结果。</p>
      ${original(0,'单轮题看回答。多轮例子里，Agent 修改环境，随后由测试核对实际实现。')}
      <p>如果留下上一次交对的文件，一个什么都没写的助手也能交出正确拍子。只要求拍子正确时可以直接验成品。这次录音师还要保留本轮编辑稿，就得沿最后一次存盘查版本来源。若改成“只查”，哪怕写完又恢复也算违规。</p>
      <p>2026 年 1 月 9 日的原文提到，前一次试跑留下的历史给下一次提供了额外线索。重置环境时，先查起始文件和缓存里留下了什么。</p>
      <details><summary id="bt-revisit">2026 年 12 月回看，清空旧记录以后，还要对齐什么？</summary>
        <p>2 月 5 日，Anthropic 又做了${link('Anth-17','s2-2','六档资源实验')}。按原文正文，同一组 Terminal-Bench 2.0 任务从一倍资源到不封顶，成功率高了 6 个百分点。只看三倍到不封顶，正文说成功率涨了近 4 个百分点，环境错误率降了 1.6 个百分点。</p>
        <p>回到图 17-01，读左轴的蓝柱，三倍和不限约在 67% 和 69%，相差约 2 个百分点，比正文写的小。柱顶没标数字，缺少原始逐档表，不能拿估读值定案。复测时仍要固定资源上限。</p>
        <p>5 月 6 日，${link('OAI-10','s2-6','OpenAI 让五道题的旧回答接受新评分')}。这能检查新尺子量得准不准。若团队说“新版本做得更好”，请它把两版的起始材料、资源上限和评分规则对齐，再各跑一次。</p>
      </details>
      <p class="ft-source">${here('s2-1','原文的八个术语')}　${here('s6','方法的适用边界')}</p>
    </section>
    <section id="beat-grader">
      <h2>先给裁判出一套题</h2>
      <p>录音师留下七次干净试跑，又故意混进两次带着旧成品开工的记录。现在轮到你定规则。误退会挡住合格的做法，放过会让不合格的版本进排练厅。先用已有的两项判完，再看哪一项值得换。</p>
      ${lab('grader')}
      <p class="ft-note">本节只改判同一批记录，不重新生成鼓点。用每条委托事先写定的要求当参照。只读题采用固定的两种回话来演示，真实问答还会有别的正确措辞。</p>
      <h3>评测程序和被测程序各管一段</h3>
      ${original(1,'评测框架组织题集和多次试跑，每回保留执行记录与结果，再交给一个或多个评分器。')}
      <p>“修好鼓点”是一道任务。每次交一版算一次试跑。同一份输入交给不同运行框架，模型能使用的东西会变。<b>Agent Harness</b> 把它的决定接到工具上。另一个 <b>Evaluation Harness</b> 准备干净场地、重复发题、保存轨迹和结果、评分与汇总。几道围绕同一能力的任务，才组成这项能力的题集。</p>
      <p>一个评分器还可以含多个断言。只验第 7 格，会不会容许小鼓多响一声？把整条轨和另一条轨分开验，可以知道是没改到位，还是连正常部分也动了。两者对排练都不合格，修法却不同。原文给出按权重汇总、要求全部通过和混合判定三种做法。音轨练习采用全部通过。部分分适合帮助排查，别让高分抵消一项不能违反的限制。</p>
      <h3>给哪种判断找哪位裁判？</h3>
      <p>数格、查文件、核写入，程序能直接复算。“鼓点听起来太抢了吗？”要先写清伴奏的用途，抽几段交给录音师各自听，再让模型依同一把尺复判。给模型一条“资料不足”的出路。若两位录音师自己就不一致，先修要求或留给人判断。下面四类题都来自原文，点开看各自最容易验错的地方。</p>
      <div class="bt-shelf">
       <details><summary>写代码，怎样放过另一条好路径？</summary><p>既要有一条原本失败、现在能过的测试，也要保住之前能跑的功能。再读差异、看副作用、查代码是否易维护。原文示例写了必要的工具调用，但也警告把一条实现路径强加给所有未来版本。工具名通常留作诊断。只有过程本身受约束时才写进判据。</p></details>
       <details><summary>客服，礼貌地说已经退款够吗？</summary><p>查实际退款和工单状态，再听解释是否清楚、是否依据政策、有没有照顾用户情绪。身份核验和金额限制可能是硬条件。原文展示用的 YAML 还列出回合、调用、用量与延迟。量到一项不等于约定它会决定成败。对话也可用另一模型扮演用户，仍要与真人行为对照。</p></details>
       <details><summary>研究，有出处为什么还会错？</summary><p>逐句回到引用处，检查它能否支持那句话。另列必须覆盖的事实，查来源是否权威，以及评测那天的材料是否和出题时相同。找到一个可验证的事实，跟交出一份周全的报告，需要不同的判断。主观量表要定期让专家复核。</p></details>
       <details><summary>操作电脑，截图和应用记录各证明什么？</summary><p>页面显示完成，再从应用里重新读一次结果。网页任务可以核地址、页面内容或后端记录，桌面题可以重新打开文件。原文还比较读页面结构和截图的开销。文章摘要和看商品外观依赖的信息不同，工具选择要跟着任务量。</p></details>
      </div>
      <p>把程序验收和模型评语放在一处，有两种典型的分歧。可运行的作品没走指定命令，或评语格式完全合规，评的却是另一个副本。用 ${link('OAI-09','s2-6','OpenAI 的 Skill 运行记录')} 对照这里的鼓轨，试着把其中一项改为“必须按步骤做”，写清为什么。</p>
      <p class="ft-source">${here('s2-2','三类裁判与聚合')}　${here('s2-4','四类任务和两份示例')}　<a href="#learn/0/6/pv-proof">交给九份留样复验</a></p>
    </section>
    <section id="beat-chance">
      <h2>给三条候选，还是给三位用户？</h2>
      <p>有三次试音机会，录音师能挑一条好版本就够了。换成三支乐队各拿一次，人人都得收到能用的版本。单次做对的机会相同。你会怎样向这两种用户解释“多试几次”？</p>
      ${lab('prob')}
      <p class="ft-note">本站用四面等可能的签演示概率。选三次、交出预判后，可把 4 × 4 × 4 种独立组合和全组共用一签的 4 种结果放到同一张格纸上比。折线只连接各个整数次数。百分数最多显示两位小数，极小的余量用不等号标记。</p>
      <details class="bt-source"><summary>对照 Anthropic 原图，逐项复算标注</summary>
      ${original(2,'原图的绿色曲线标出至少成功一次，橙色标出次次成功。三次处的标注分别是 97% 和 39%。')}
      <h3>照着正文算，为什么对不上图？</h3>
      <p>正文举单次 75% 的例子。若三次独立，每次概率不变，三次都成 <code>pass^3</code> 是 27/64，约 <b>42.19%</b>。三次里至少一次 <code>pass@3</code> 是 1 减去三次都败，也就是 63/64，约 <b>98.44%</b>。原图的 39% 和 97% 不能由这套假设直接算出。归档没有给出绘图样本，不能替它猜一个起点。</p>
      <p>再切到“全组共用同一次抽签”。同一个尚未解决的障碍左右每次结果，给十次机会也未必提高成功率。这是为了拆开假设的极端例子。真实任务难度各异，先按同一道题分组看各回结果。把九次成功除以十二次，再把 75% 代进幂次，可能同时误读两种承诺。</p>
      <p class="ft-source">${here('s2-5','两种指标的定义')}　<a href="#learn/0/6/pv-three">挪动一次成败，看同一个 9/12</a>　<a href="#learn/2/5/sec-5-2">双版本如何逐题配对</a></p>
      </details>
    </section>
    <section id="beat-practice">
      <h2>把排练厅的一次退件留到下一版</h2>
      <p>出了“听见改好，收到旧版”的事故，今天就能出一对题。一题要求写回，另一题只许查看。请两位同事各自照题做，互相检查对方的结果。能否达成相同判断？能否亲手交出一份肯定过的答案？题面没写路径却只收某个目录的文件，这种分歧先交给出题人。</p>
      ${original(3,'路线图由第 0 步到第 8 步。先选题，再搭运行和评分环境，最后反复查记录、查饱和、维护题集。')}
      <div class="bt-steps">
       <div><b>0–3　先收谁的失败</b><p>从手工验收、支持队列和真实退件起步，按频率与影响选题。写清限制、参考解，再补一道不该做这件事的题。Anthropic 认为早期改动大时，20–50 道简单题就能起步。OpenAI 给单个 Skill 的例子从 10–20 条提示开始。两者都没有保证这些题量足以检出微小退步。</p></div>
       <div><b>4–5　谁在做，谁在判</b><p>每次从隔离的环境开始，尽量贴近实际配置。先验证能测的结果，再加确实需要的动作限制。把犹豫的语言判据单独列出来，对照人和模型的分歧。另记每题的延迟、调用数、Token 和费用，保留每次重试。</p></div>
       <div><b>6–8　何时换一套新题</b><p>同时抽看失败和高分记录。能稳定完成的能力题移到回归集，今后持续守住。饱和的题仍能发现退步，却分不出谁更强。基础设施有人负责，产品和领域同事随手把近期失败和应有结果一起交进来。每次改规则保留旧题、前后两种判分与变更理由。</p></div>
      </div>
      <h3>一次大涨，先查分数是哪来的</h3>
      <p>CORE-Bench 里，数值 96.12 可能因为参考答案写着 96.124991… 被拒。原文报告 Opus 4.5 从 42% 升到 95%，期间既修评测问题，又放宽了运行框架的限制。不能把这 53 个百分点全算给某一项改动。METR 的例子更细。题目要“达到”，评分器却要求“超过”。正好压线的正确执行会吃亏。</p>
      <p>同一篇文章两处介绍 SWE-bench Verified 的进展。编码段落写 40% 起，讨论饱和时写 30% 起，都提到超过 80%。时间措辞不同，别据此拼一条精确的年度增长线。<a href="#source/Anth-12/s3-1">核原文数字和出处</a></p>
      ${original(4,'原图用交错的孔提醒读者，自动评测、生产监控和人审各自有看不到的地方。')}
      <p>Descript 做视频编辑，会分别追问有没有破坏原作、是不是按要求做、做得好不好。早期由人评，后来加入模型判分并定期校准。Bolt 已经有大量用户后才补系统，原文说这一步用了三个月。两家的起点不同，不宜从中倒推自己的工期。</p>
      <p>上线前，每次改动重跑自动评测。上线后，生产监控看分布变化，用户反馈带回意外的失败，流量允许时再用 A/B 比较真实结果。人工读轨迹帮你找漏项，系统化的人类研究负责校准主观标准。六种方法各有代价，单靠主动投诉也看不见沉默离开的用户。</p>
      <details><summary>框架选好了，怎么知道改动真的有效？</summary>
       <p>附录列出 Harbor、Braintrust、LangSmith、Langfuse、Phoenix 等实现。先拿一道你能判断的失败，试它能否复现、换规则重判、保存现场、重跑新版。${link('OAI-10','s2-6','OpenAI 的五题重放')}把旧回答换一把尺再量。若想知道改过的 Agent 能否独立交件，就得另起一次试跑，不能把旧回答的成绩挪给新版本。</p>
      </details>
      <p class="ft-source">${here('s2-6','路线图细目')}　${here('s2-7','六种观察方法')}　${here('s9-2','后来哪些前提需要重测')}</p>
    </section>
    <section id="beat-shift">
      <h2>换到早班，给提醒服务出两道难题</h2>
      <p class="ft-intro">早班四个人。只核第一位同事的这次提醒。还没确认，就发一条给本人。已确认就不再发。其他三人本轮都应收到零条。班长只核四人各收到几条，不查内容，旧裁判只认末句逐字等于“已经处理。”</p>
      <p>你可以安排同事的确认状态、实际收到什么和助手怎样回话。设法让旧裁判放过一次失败，再抓到它退回一次合格结果。先做哪一边都行。最后保留第一题的收件记录，看规则变了以后还该不该收下。</p>
      ${lab('shift')}
      <p class="ft-note">练习中的完整收件记录只涵盖这一批次，四人均可查。改变通知要求时用同一批记录重判，整个练习不会发出消息。</p>
      <p>带回自己的一条高分记录。把用户拿到的结果遮住，只看最后一句，再把最后一句遮住，只看实际结果。如果判断变了，就找到了一条值得写进明天题集的分歧。</p>
      <p class="ft-source">${here('s5','把结论写成可重复的检查')}　${here('s3-2','五张原图索引')}</p>
    </section>`
  }
// Local oscillators only. No audio request or background playback. The score is also readable without sound.
  let active=null
  function preview(host,notes,live){
    if(active)active()
    const say=t=>{const n=host.querySelector('.bt-ear');if(n)n.textContent=t;live.textContent=t}
    if(!window.AudioContext){say('当前浏览器不能试听。'+description(notes)+'。');return}
    let ctx,timer
    function stop(){
      if(active!==stop)return
      clearTimeout(timer)
      window.removeEventListener('hashchange',stop)
      window.removeEventListener('pagehide',stop)
      active=null
      if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{})
    }
    try{
      ctx=new window.AudioContext()
      active=stop
      window.addEventListener('hashchange',stop)
      window.addEventListener('pagehide',stop)
      const t=ctx.currentTime+.035
      function tap(time,hz,end,duration,level,shape){
        const wave=ctx.createOscillator(),gain=ctx.createGain()
        wave.type=shape
        wave.frequency.setValueAtTime(hz,time);wave.frequency.exponentialRampToValueAtTime(end,time+duration*.53)
        gain.gain.setValueAtTime(.0001,time)
        gain.gain.exponentialRampToValueAtTime(level,time+.006)
        gain.gain.exponentialRampToValueAtTime(.0001,time+duration)
        wave.connect(gain);gain.connect(ctx.destination)
        wave.start(time);wave.stop(time+duration+.01)
      }
      for(const n of notes[0])tap(t+(n-1)*.31,152,61,.20,.18,'sine')
      for(const n of notes[1]){
        tap(t+(n-1)*.31,347,202,.14,.093,'triangle')
        tap(t+(n-1)*.31,1140,817,.077,.024,'sawtooth')
      }
      ctx.resume().catch(()=>{if(active===stop){stop();say('未能播放。'+description(notes)+'。')}})
      say('试听　'+description(notes)+'。')
      timer=setTimeout(stop,2550)
    }catch(_){stop();say('未能播放。'+description(notes)+'。')}
  }
  function mount(host){
    for(const zone of host.querySelectorAll('[data-bt-zone]')){
      const id=zone.dataset.btZone
      const [make,,operate]=kits[id],root=zone.querySelector('.bt-output'),live=zone.querySelector('.bt-live')
      const stack=[]
      let s=make()
      const q=k=>root.querySelector(`[data-bt="${k}"]`)
      function handle(e){
        const origin=e.target.closest(e.type==='click'?'button[data-bt]':'select[data-bt]')
        if(!origin||!root.contains(origin)||origin.disabled)return
        let k=origin.dataset.bt
        if(k.startsWith('listen-')){
          const run=replay(s.take,s.left)
          preview(host,k==='listen-sheet'?initial():k==='listen-file'?run.file:run.desk,live)
          return
        }
        if(active)active()
        const undo=k===id+'-undo',reset=k===id+'-reset'
        if(undo){
          if(!stack.length)return
          const prev=stack.pop();s=prev.s;k=prev.k
        }else if(reset){s=make();stack.length=0}
        else{
          if(e.type==='change'&&(origin.selectedIndex<0||s[k]===origin.value))return
          const next=clone(s)
          operate(next,k,origin.value)
          if(JSON.stringify(next)!==JSON.stringify(s)){
            stack.push({s,k})
            s=next
          }
        }
        featurePages.redraw(root,controls(id,s,stack.length>0),origin)
        const first=root.querySelector('select,button:not(:disabled)')
        const note=root.querySelector('.bt-note strong'),trace=root.querySelector('.bt-reel strong')
        const toNote=['green','red','other-base','apply','prove'].includes(k)||k.startsWith('file-')||k.startsWith('bet-')
        let focus=reset?first:!undo&&k.startsWith('why-')?trace:!undo&&toNote?note:q(k)
        if(!focus||focus.disabled)focus=first
        const text=reset?'本节已经重开。':undo?'已恢复上一步。':focus===note||focus===trace?focus.parentElement.textContent:
          origin.tagName==='SELECT'?q(k)?.selectedOptions?.[0]?.textContent:q(k)?.textContent
        live.textContent=(text||'').trim().slice(0,240)
        if(focus!==host.ownerDocument.activeElement){
          focus.focus({preventScroll:true})
          const rect=focus.getBoundingClientRect(),h=host.ownerDocument.querySelector('header')?.getBoundingClientRect().bottom||100
          if(rect.top<h+10||rect.bottom>window.innerHeight-12)focus.scrollIntoView({block:'center',behavior:'instant'})
        }
      }
      root.addEventListener('click',handle)
      root.addEventListener('change',handle)
    }
  }
  window.studyFeatures['Anth-12']={title:'小鼓改对了，为什么还要退回？',menu,render,mount}
})()
