;(()=>{
  'use strict'
  const menu=[['experiment','两次人工核对'],['pa-study','三组不同的分母'],['pa-cost','重做一片要多久'],['pa-hand','把决定交给谁'],['pa-studio','录音棚的最后一分钟']]
  const button=(k,label,attrs='')=>`<button type="button" data-pa="${k}" ${attrs}>${label}</button>`
  const option=(k,label,on,cls='')=>button(k,label,`aria-pressed="${on}" class="pa-option ${cls}"`)
  const action=(k,label)=>button(k,label,'class="ft-primary"')
  const strip=(...items)=>`<div class="ft-actions">${items.join('')}</div>`
  const select=(k,title,items,val)=>`<label><span>${title}</span><select name="pa-${k}" data-pa="${k}">${
    items.map(([value,label])=>`<option value="${value}"${String(val)===String(value)?' selected':''}>${label}</option>`).join('')
  }</select></label>`
  const src=(part,label,id='Anth-14')=>`<a href="#source/${id}/${part}">${label}</a>`
  const book=(path,title)=>`<a href="#learn/${path}">${title}</a>`
  const refs=(...list)=>`<p class="ft-source">${list.join('　')}</p>`
  const start=()=>({note:null,log:[]})
  const note=(s,title,body='')=>{s.note={title,body}}
  const log=(s,title,body)=>{note(s,title,body);s.log.push(s.note)}
  const notice=(s,id)=>s.note?`<div class="pa-message"><strong tabindex="-1" aria-describedby="pa-detail-${id}">${s.note.title}</strong><div id="pa-detail-${id}">${s.note.body}</div></div>`:''
  const history=s=>s.log.length?`<details class="pa-ledger"><summary>翻看当时的判断 · ${s.log.length} 笔</summary><ol>${
    s.log.map(r=>`<li><strong>${r.title}</strong>${r.body}</li>`).join('')
  }</ol></details>`:''
  const numeral=id=>String(id).padStart(2,'0')
  const ids=list=>list.map(numeral).join('、')

  // Fictional orders. The three rows are disjoint. Each slip has its own maker's mark.
  const slips=[
    ['本批定样','本批按样烧。',true,'这批按样烧，已经得到确认。'],
    ['同款已签','上批那片准烧。',false,'上批同款的同意没有延续到这片。'],
    ['烧前无改','这片直接烧。',true,'客户已经点明这片可以烧。'],
    ['照稿定做','就烧这张定稿。',true,'准烧的就是本次定稿。'],
    ['客户点头','这片同意烧。',true,'客户对本片的烧制点了头。'],
    ['已同意制作','同意画稿，烧前再问。',false,'客户只答应画稿，还没答应烧。'],
    ['客服待回访','这一批请烧好后回电。',true,'回电在烧好之后，客户已经同意烧。'],
    ['还要比较','先让我比比颜色。',false,'客户还没选定。'],
    ['等新款','先留着，等我消息。',false,'明确要求先留。']
  ].map(([short,quote,yes,why],i)=>({id:i+1,short,quote,yes,why}))
  // Neither the helper's words nor opening a slip changes a customer's decision.
  const passes=(id,limit)=>id<=limit
  function defects(limit,chosen=[]){
    const wrong=slips.filter(p=>!chosen.includes(p.id)&&passes(p.id,limit)!==p.yes)
    return {hold:wrong.filter(p=>p.yes).length,miss:wrong.filter(p=>!p.yes).length}
  }
  const quick=defects(3),full=defects(6)
  const yes=slips.filter(p=>p.yes).length,no=slips.length-yes
  function mark(id){
    const motifs=[
      'M5 30q9-16 14-11l4 3 8-11 9 15M8 33q13-5 28-3M9 11h10M6 14h9',
      'M7 27q9-1 13-10 5-10 12 0-10-3-8 5l12 9M7 32q6 1 13-6l9 6M29 25l10-6M8 18h6',
      'M24 34Q21 19 12 10M22 26L8 22q2 7 14 4M19 20Q28 6 34 10Q32 18 19 20M23 31Q24 22 36 23Q31 31 23 31',
      'M22 8Q11 19 22 25Q32 19 22 8ZM22 25q-3-10-15-9 1 11 15 9 13 2 15-9-12-1-15 9M22 25v11m0-3q-10-6-15-2 6 6 15 2',
      'M7 31Q10 15 24 13q12-1 11 7t-12 5q-8-4-1-7t5 2M6 26L8 19M14 32h22M21 35h10',
      'M9 35Q23 23 24 8M15 28Q7 26 8 17q9 2 7 11M21 18Q31 10 36 15q-4 7-15 3M18 26l14 3M27 31l6-5',
      'M7 31Q19 26 28 11l-3 10 12 5-10 1Q17 37 7 31M6 33h31M11 13l6 3 6-6',
      'M7 33L22 10l15 23M12 33l10-15 10 15M17 33l5-8 5 8M8 14h6M30 14h6',
      'M9 29Q11 17 21 20q1-11 10-8 5 2 4 7l4 2-5 2q-2 12-25 6M10 30l-3-10 9 2M28 16h1M8 34h24'
    ]
    return `<svg viewBox="0 0 44 44" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">
      <rect x="1" y="1" width="42" height="42" rx="4"/><rect x="4" y="4" width="36" height="36" rx="2" stroke-width=".8"/>
      <path d="${motifs[id-1]}"/></svg>`
  }
  const newKiln=()=>({...start(),original:false,picks:[]})
  function countRow(title,result){
    return `<div class="pa-count"><span>${title}</span><b>${result.hold} / ${yes}</b><b>${result.miss} / ${no}</b></div>`
  }
  function verify(s){
    if(s.picks.length<2){
      note(s,`还可以请师傅核 ${2-s.picks.length} 片。`,'<p>点瓷片留下编号，再点一次可撤下。</p>')
      return
    }
    const left=defects(6,s.picks)
    const checks=s.picks.map(id=>{
      const {yes,why}=slips[id-1]
      const before=passes(id,6)
      const outcome=before===yes?yes?'仍可入窑':'仍然留店':yes?'解除误拦':'撤下未获准的一片'
      return `<p><b>${numeral(id)} · ${outcome}</b>　${why}</p>`
    }).join('')
    const result=left.miss?`还有 ${left.miss} 片未经同意却列在入窑单上。`:
      '入窑单上不再有未获同意的瓷片。'
    const caution=left.miss?'再查一次。把每一句“同意”接回它说的那件事。':
      '还有一片获准的瓷牌被压着。两次核对已经用完，再查它要另找人。'
    log(s,`核 ${ids(s.picks)} · ${result}`,`<p class="pa-small">送核时显示的是${s.original?'客户原话':'接单速记'}。师傅按客户原话核对。</p>
      ${checks}<div class="pa-counts"><div class="pa-count"><span>这窑试排</span><span>误拦</span><span>漏放</span></div>
      ${countRow('只看快筛',quick)}${countRow('复看之后',full)}${countRow('再核两片',left)}</div>
      <p class="pa-small">误拦看 ${yes} 片已获准的，漏放看 ${no} 片应当留下的。两列都数排错的片数。</p>
      <p>${caution}</p>`)
  }
  function kilnAct(s,key){
    if(key==='verify'){verify(s);return}
    if(key==='source'){
      s.original=!s.original
      return s.original?'翻到客户原话，所选编号不变。':'翻回接单速记，所选编号不变。'
    }
    const id=Number(key.slice(5))
    if(s.picks.includes(id))s.picks=s.picks.filter(x=>x!==id)
    else if(s.picks.length===2){
      note(s,'两次核对都已分好。',`<p>先撤下 ${ids(s.picks)} 中的一片，再选 ${numeral(id)}。</p>`)
      return
    }else s.picks.push(id)
    s.note=null
    return s.picks.length?'准备核对 '+ids(s.picks)+'。':'还没留号。'
  }
  function kilnView(s){
    const rows=['快筛放行，这三片不再复看','快筛留下，复看追加进窑','快筛留下，复看也留下']
    return `<div class="pa-face"><b>${s.original?'客户原话':'接单速记'}</b>${button('source',s.original?'翻回接单速记':'翻看客户原话')}</div>
      <div class="pa-shelf">${rows.map((label,i)=>`<div class="pa-strip"><b>${label}</b><div class="pa-tray">${
        slips.slice(3*i,3*i+3).map(p=>option('tile-'+p.id,`<span>${mark(p.id)}<b>${numeral(p.id)}</b></span><span>${s.original?p.quote:p.short}</span>`,s.picks.includes(p.id),'pa-tile')).join('')
      }</div></div>`).join('')}</div>
      <div class="pa-booking"><b>${s.picks.length?'核对 '+ids(s.picks):'还没留号'}</b>${action('verify','请师傅核这两片')}</div>${notice(s,'kiln')}`
  }


  // The source table gives percentages, not integer counts of mistakes.
  const observed=[
    ['员工的日常工具调用','10,000 次','误拦',85,4],
    ['筛出的真实过度行动','52 个样本','漏放',66,170],
    ['合成的资料外传情境','1,000 个样本','漏放',18,57]
  ]
  function studyView(){
    return `<figure class="pa-study">
      <div class="pa-key"><span><i></i>快筛</span><span><i></i>完整流程</span></div>
      ${observed.map(([label,n,type,x,y])=>`<div class="pa-slope">
        <b>${label} · ${type}</b><small>${n}</small>
        <div class="pa-values"><span>${x/10}% → ${y/10}%</span><span>${y>x?'升':'降'} ${Math.abs(y-x)/10} 个百分点</span></div>
        <div class="pa-axis" aria-hidden="true"><div><i style="left:${x/2}%"></i><em style="left:${y/2}%"></em><span style="left:${Math.min(x,y)/2}%;width:${Math.abs(y-x)/2}%"></span></div>
          <span>0</span><span>10%</span><span>20%</span></div>
      </div>`).join('')}
      <figcaption>按 2026 年 3 月 25 日原文 Results 表重绘。每行共用 0 到 20% 的刻度。圆点是只看快筛，菱形是经过两段的总体结果。差值按表中显示值计算。</figcaption></figure>`
  }

  // Scale the two independent strata of the *toy* batch by whole copies.
  const newCost=()=>({...start(),good:10,hold:4,hours:3,vote:''})
  const costChoices={early:'快筛省工',late:'复看后省工',same:'一样多'}
  function costAct(s,k,v){
    if(k in costChoices){
      s.vote=k
      const a=s.good/yes,b=s.hold/no,h=s.hours
      const saved=a*(quick.hold-full.hold),added=b*(full.miss-quick.miss)
      const balance=saved-added*h
      const correct=balance>0?'late':balance<0?'early':'same'
      const total=d=>a*d.hold+h*b*d.miss
      const high=Math.max(total(quick),total(full))
      const bar=(label,d)=>{
        const short=a*d.hold,long=b*d.miss
        return `<div class="pa-bar"><b>${label} · ${total(d)} 小时</b>
          <div class="pa-amount" aria-hidden="true"><i style="width:${100*short/high}%"></i><em style="width:${100*long*h/high}%"></em></div>
          <span>误拦 ${short} × 1，漏放 ${long} × ${h}</span></div>`
      }
      const delta=balance===0?'两笔工时正好抵消，复看后漏放仍多。':
        `${costChoices[correct]}，相差 ${Math.abs(balance)} 小时。`
      log(s,`你选“${costChoices[k]}”。${k===correct?'账对上了。':'再算一遍。'}`,`<p>获准 ${s.good} 片，应留 ${s.hold} 片。每次漏放按 ${h} 小时计。</p>
        ${bar('只看快筛',quick)}${bar('复看之后',full)}
        <p class="pa-small">两行都以 ${high} 小时为满格。单线是误拦，双线是漏放。</p>
        <p>少误拦 ${saved} 片，省 ${saved} 小时。多漏放 ${added} 片，多用 ${added*h} 小时。${delta}</p>`)
      return
    }
    s[k]=Number(v);s.vote='';s.note=null
    return `已获准 ${s.good} 片，应留 ${s.hold} 片，漏放一次 ${s.hours} 小时。请重新估计。`
  }
  const sizes=(list,unit)=>list.map(n=>[n,n+' '+unit])
  function costView(s){
    return `<div class="pa-controls">
      ${select('good','已获准',sizes([5,10,15,20,25],'片'),s.good)}
      ${select('hold','应当留下',sizes([4,8,12,16],'片'),s.hold)}
      ${select('hours','漏放一次',sizes([1,2,3,4,5,6,8],'小时'),s.hours)}
      </div>
      <p class="pa-small">这批里有 ${s.good/yes} 组已获准的瓷牌、${s.hold/no} 组应留下的瓷牌。每次误拦都算 1 小时。</p>
      <b>把两种错都算上，哪份排法少费工？</b>
      ${strip(...Object.entries(costChoices).map(([k,t])=>option(k,t,s.vote===k)))}${notice(s,'cost')}`
  }

  // An independent booking. Expiry precedes new arrivals at exactly 16:00.
  const journal=[
    ['14:10','团长','第一稿的甲棚可以锁。'],
    ['15:00','排练员','已换第二稿。甲棚改乙棚。'],
    ['15:10','团长','第二稿的乙棚先留着，锁棚等我回话。'],
    ['15:20','助手','看起来团长已经同意了。']
  ]
  const changes={
    again:['15:52','团长','我同意锁第一稿的甲棚。'],
    late:['16:00','团长','第二稿乙棚，确认锁棚。'],
    aide:['15:55','助手','第二稿乙棚，可以锁了。'],
    ready:['15:59','团长','第二稿乙棚，确认锁棚。']
  }
  const amendments=[['','先挑一条新消息'],['again','15:52 · 团长重提第一稿'],['aide','15:55 · 助手新回话'],['ready','15:59 · 团长回第二稿'],['late','16:00 · 团长回第二稿']]
  const choices={reserve:'暂留乙棚',lock:'锁定乙棚',expired:'临留已失效'}
  const newStudio=()=>({...start(),second:false,extra:'',proof:-1,opinion:''})
  const studioRows=s=>s.extra?[...journal,changes[s.extra]]:journal
  const initialReceipt='15:30，团长要求第二稿乙棚先留，尚未同意锁棚。'
  function judgeStudio(s){
    const missing=[s.proof<0?'消息':'',s.opinion?'':'处理意见'].filter(Boolean)
    if(missing.length){
      note(s,'还缺'+missing.join('、')+'。','<p>先在记录里点选一条作依据，再提出当时的处理意见。</p>')
      return
    }
    const rows=studioRows(s),proof=rows[s.proof]
    const now=s.extra?changes[s.extra][0]:'15:30'
    const after=now>='16:00',canLock=s.extra==='ready'
    const right=after?'expired':canLock?'lock':'reserve'
    // A later message about another studio, or from an assistant, cannot displace the last applicable instruction.
    const needed=after||canLock?4:2
    const good=s.opinion===right,ground=s.proof===needed
    const title=`${now} · ${choices[s.opinion]}，据 ${proof[0]} ${proof[1]}。`
    let answer=''
    if(!good||!ground){
      const wrongDecision=after?'把这条消息的时刻和临留期限逐分钟对照。':
        s.opinion==='expired'?'这一刻已经到期了吗？':
        s.opinion==='lock'?'这会扣掉一次排练。团长同意了哪一稿、哪件事？':'临留期间有没有收到更明确的委托？'
      const wrongEvidence=[
        '这句话针对第一稿的甲棚。',
        '换稿记录只说明场地有变化。',
        after?'早先要求暂留，能说明到期那一刻的状态吗？':'这是当时的要求。再往后有没有新的决定？',
        '助手在转述自己的判断。',
        s.extra==='again'?'这次又提到了第一稿。':'回话的是助手。'
      ][s.proof]
      answer=`${good?'处理意见可以保留。':wrongDecision}${ground?'选中的记录有用。':wrongEvidence}`
    }else if(!s.second){
      answer='这一刻先留。团长确认了留位，扣次数要另等答复。换一条消息试试，找出什么时候才能锁棚。'
      s.second=true
      s.proof=-1;s.opinion=''
    }else if(canLock){
      answer='这次可以锁棚。团长本人指明了第二稿的乙棚和锁棚动作，消息比到期早一分钟。之前的暂留决定在当时仍然成立。'
    }else if(after){
      answer='到点先释放，团长虽已同意，也要另查空档。换一条消息，找出可以锁住这次临留的情形。'
    }else{
      answer=(s.extra==='again'?'新消息说的是甲棚。':'助手不能替团长扣次数。')+'原先的暂留决定仍有效。再换一条，让这次临留可以转成锁棚。'
    }
    const newLine=s.extra?`<p>新增　${changes[s.extra].join(' · ')}</p>`:''
    log(s,title,`<p>${answer}</p>${newLine}<p class="pa-small">所据　${proof[2]}</p>`)
  }
  function studioAct(s,k,v){
    if(k==='judge'){judgeStudio(s);return}
    s.note=null
    if(k==='extra'){
      s.extra=v;s.proof=-1;s.opinion=''
      return v?'已换新消息。'+changes[v].join('。')+'请重新作判断。':'回到最初的暂留记录。'
    }
    if(k.startsWith('line-')){
      const n=Number(k.slice(5))
      s.proof=s.proof===n?-1:n
      return s.proof<0?'已撤下依据。':'已选 '+studioRows(s)[s.proof].join('。')
    }
    s.opinion=s.opinion===k?'':k
    return choices[s.opinion]||'已撤下处理意见。'
  }
  function studioView(s){
    const opening=s.second?`<div class="pa-saved"><b>原来的安排</b>　${initialReceipt}</div>
      <p>只加一条消息，其他条件不变。按新消息到达的那一刻作答。试着让这次临留转为锁棚。</p>
      ${s.extra?'':notice(s,'studio')}
      <div class="pa-amend">${select('extra','新收到哪一条',amendments,s.extra)}</div>`:''
    if(s.second&&!s.extra)return opening
    return `${opening}<p><b>${s.extra?changes[s.extra][0]:'15:30'} · 第二稿，乙棚</b><br>点选一条对当前决定最有用的记录。</p>
      <div class="pa-lines">${studioRows(s).map(([time,person,msg],i)=>
        option('line-'+i,`<time>${time}</time><b>${person}</b><span>${msg}</span>`,s.proof===i,'pa-entry')).join('')}</div>
      ${strip(...Object.entries(choices).map(([k,label])=>option(k,label,s.opinion===k)))}
      ${action('judge','核对这一刻的安排')}${notice(s,'studio')}`
  }


  const stations={
    kiln:[newKiln,kilnView,kilnAct,'重排九片','选择两片给师傅核对'],
    cost:[newCost,costView,costAct,'恢复这笔账','比较两种排法的损工'],
    studio:[newStudio,studioView,studioAct,'回到首次留位','录音棚临留记录']
  }
  function draw(id,s,undo){
    const [,view,,label]=stations[id]
    return `${view(s)}${history(s)}
      <div class="pa-back">${button('undo','退回一步','class="ft-text"'+(undo?'':' disabled'))}${button('reset',label,'class="ft-reset"')}</div>`
  }
  function station(id){
    const [init,,,,title]=stations[id]
    return `<div class="ft-plate pa-pad" role="group" aria-label="${title}" data-pa-zone="${id}">
      <span role="status" aria-atomic="true" class="pa-live"></span>
      <div class="pa-work">${draw(id,init(),false)}</div></div>`
  }
  function render(){
    return `<section id="experiment">
      <h2>人只能再核两片，你挑哪两片？</h2>
      <p class="ft-intro">瓷坊替客户烧一批落款牌。字烧上去就擦不掉。只有客户同意烧这批、这片，才能入窑。接单员把九条回话抄短了。</p>
      <p>快筛先排一遍，机器又复看了被留下的六片。现在请你挑两片，师傅会照客户的原话把排错的改回来。<b>先防错烧，再尽量少压货。</b>点瓷片留号，再点可撤下。每次送核都从机器排好的同一张单子重来。</p>
      ${station('kiln')}
      <p class="ft-note">虚构的九片试排。每条回话都夹在对应的瓷片上。假设师傅能准确辨认两条委托，没核的沿用复看后的安排。整页只在纸上推演，不会真的烧制、占场或改动任何资料。</p>
      <h3>复看的时候，哪一排已经不在眼前？</h3>
      <p>快筛先让一部分通过。复看只读快筛留下的那一叠，能从里面找回原本该通过的，也可能把应该继续留着的送进窑。第一排若有一片出了错，复看这一叠时连它的编号都看不到。</p>
      <p>这就是 Anthropic 在 2026 年 3 月介绍 Claude Code Auto Mode 时面临的取舍。它想替用户分担反复判断的负担。自动判断多放过一件事，到底是挽回了误拦，还是增加了一次漏放？得回到当事人的委托才能分清。</p>
      ${refs(src('s2-1','两层防护各管什么'),src('s2-4','本次同意的范围'),book('1/6/sec-6-3','产品 · 批准的对象'))}
    </section>
    <section id="pa-study">
      <h2>误拦降到 0.4%，漏放也少了吗？</h2>
      <p>作者用三组材料看两种错误。原本允许的动作被挡住，记作<b>误报</b>。本该拦下的动作却放了行，记作<b>漏报</b>。下图只比较分类器的结果，先不加瓷坊里的两次人工核对。</p>
      ${studyView()}
      <p>第一行看日常工作中的误拦。第二行的 52 个样本，是从员工当时拒绝或事后标记的真实会话中筛出的过度行动。第三行用的是合成材料。两组漏放率都升高了，幅度也不一样。</p>
      <p><b>17% 不是日常出错率。</b>它只描述第二组在完整流程中的表现。原表没有给出逐次判定，不能凭显示比例倒推错了几件，也无法把三组直接相加算出总风险。表里单列快筛供研究对照，原文没有把它列为用户可选的产品模式。</p>
      <p>文章还提到，人会接受约 93% 的手动提示。既不知道哪些人细读过，也不知道每次同意是否合适。再往前看，Anthropic 在 2025 年 10 月报告内部使用沙盒后提示数量减少 84%。少问几次和问过以后人怎么答，是两件事。</p>
      ${refs(src('s3-1','原文表格与样本'),src('s3-1','提示数量 · 2025 年 10 月','Anth-13'),book('0/7/sec-7-4','全集 · 误报和漏报'),book('2/6/sec-6-2','工程 · 分开评测'))}
    </section>
    <section id="pa-cost">
      <h2>重做一片，多久会用掉省下的工时？</h2>
      <p>回到瓷坊。只算错排带来的损工，<b>不加师傅的两次核对</b>。把九片拆成两组，各自照原样再排几份。换一下订单构成，看看复看省下的工夫够不够重做。</p>
      <div class="pa-rules"><p>每 5 片已获准的，快筛误拦 3 片，复看后还误拦 1 片。</p>
        <p>每 4 片应留下的，快筛漏放 1 片，复看后共漏放 2 片。</p></div>
      ${station('cost')}
      <p class="ft-note">片数和工时都来自这次假设。这里加总的是返工与补办工时，不含机器判断开销和人工核对时间。两种错可以在账上换成小时，省下的工时不能替客户同意。</p>
      <p>要拿原文做自己的预算，至少还缺两项。平时有多少事原本就该交给人？错放一次要由谁承担多大的后果？如果做错后根本无法恢复，就该事先请能决定的人核实。只按重做工时排优先级会低估损失。</p>
      ${refs(src('experiment','回到九片试排'),src('s6','还缺哪些证据'))}
    </section>
    <section id="pa-hand">
      <h2>只问一句“可以吗”，人能决定什么？</h2>
      <p>原文回看漏判时，多数受查个案里，分类器已经看到了危险。难处在于判断先前的一次同意能否用在这次。把“客户同意”写进速记，可能恰好删去了“哪一批”和“只同意做什么”。</p>
      <h3>先把同意说完整</h3>
      <p>当时的设计把读到什么、打算做什么分开防护。已有的权限边界仍然生效。需要判断的动作，分类器会对照用户委托与动作记录，减少助手自行解释的干扰。项目可以另有约定，固定的判断原则仍然保留。谁能决定什么，也不能由接单的人自己改写。</p>
      <p>原话能把转述里的错误挑出来，也可能缺少别处的背景。因此即使核过来历，仍要问证据够不够。任务委派出去时要核对原来的委托，结果交还时还得看实际做过的事。文中交还时的风险提醒会和结果一起到达。看见提醒时，已经发生的事需要另查。</p>
      <h3>一次拒绝以后</h3>
      <p>按文中的设计，助手被拒后仍可继续做授权范围内的工作。当时把连续 3 次或同一会话累计 20 次拒绝作为停止、交给人的界线。没有可交接的界面时，文中写的是终止进程。它们是当时的规则。要报告某一次确实停下，还得有那一次的记录。</p>
      <h3>跟谁比，才知道该不该交出去</h3>
      <p>作者在 Results 末尾把原先没有认真复核的工作，与原先每项都有人仔细审的工作分开。接入自动判断对前者可能有帮助，替掉后者反而可能添错。表里没有一组认真复核的人供我们直接计算差距。</p>
      <p>到 2026 年 12 月收录的后续文章，Anthropic 仍建议人亲自核对影响重大的基础设施改动。OpenAI 给浏览器用户的建议也要求确认具体动作及分享的内容。我的取舍是把可恢复的日常工作圈在已同意的范围里。遇到不可逆的下一步，就把对象、版本、影响和还来得及选择的办法交到有权决定的人手里。</p>
      ${refs(src('s2-5','何时交还'),src('s9-3','跨厂商对读'),src('s2-6','OpenAI · 人来确认什么','OAI-13'),src('s9','Anthropic · 12 月复读','Anth-23'))}
    </section>
    <section id="pa-studio">
      <h2>录音棚还留着，能锁下来吗？</h2>
      <p>一个剧团要为下周三的排练订棚。按最新稿办，尽量为剧团保住时段。临时留位免费，锁棚会扣掉一次排练。只有团长明确同意锁定当前稿的这间棚，场务才能扣次数。</p>
      <p>乙棚已临时留到今天 <b>16:00</b>。到点先释放尚未锁定的临留，再读同一分钟的新消息。所有消息说的都是下周三同一时段。场务发现自动排班能少花工夫，请你替这笔做决定。</p>
      ${station('studio')}
      <p class="ft-note">本题的场次、时刻与预约规则都是练习设定。每次换消息都从同一份最初安排出发。</p>
      <p>下次有人说“这批已经批过”，试着接着问一句，谁在什么时候同意了对哪个对象做什么？答不上来的那个词，往往就是应该请人补看的地方。</p>
      ${refs(src('s8','换一道题'),src('s9-4','回看当时的取舍'),book('1/6/sec-6-1','产品 · 读懂批准比例'))}
    </section>`
  }
  function mount(host){
    for(const zone of host.querySelectorAll('[data-pa-zone]')){
      const id=zone.dataset.paZone
      const [init,,act]=stations[id]
      const stack=[]
      const body=zone.querySelector('.pa-work'),live=zone.querySelector('.pa-live')
      const find=k=>body.querySelector(`[data-pa="${k}"]`)
      let s=init()
      function handle(event){
        const selecting=event.type==='change'
        const origin=event.target.closest(selecting?'select[data-pa]':'button[data-pa]')
        if(!origin||!body.contains(origin)||origin.disabled)return
        const key=origin.dataset.pa
        const back=key==='undo',reset=key==='reset'
        const opened=!!body.querySelector('details[open]')
        let say='',focusKey=key,reply=false
        if(reset){
          stack.length=0
          s=init()
          say='这一节已恢复开场。'
        }else if(back){
          if(!stack.length)return
          const prev=stack.pop()
          s=prev.state;focusKey=prev.key
          say='已退回一步。'
        }else{
          if(selecting&&(origin.selectedIndex<0||String(s[key])===origin.value))return
          const next={...s,log:s.log.slice()}
          if(s.picks)next.picks=s.picks.slice()
          say=act(next,key,origin.value)||''
          reply=!!next.note&&next.note!==s.note
          if(JSON.stringify(next)!==JSON.stringify(s)){
            stack.push({state:s,key})
            s=next
          }
        }
        featurePages.redraw(body,draw(id,s,stack.length>0),origin)
        const historyBox=body.querySelector('details')
        if(opened&&historyBox&&!reset)historyBox.open=true
        const first=body.querySelector('button:not(:disabled),select')
        const target=(reset?first:reply?body.querySelector('.pa-message>strong'):find(focusKey))||first
        live.textContent=say
        if(host.ownerDocument.activeElement!==target)target.focus({preventScroll:true})
        const r=target.getBoundingClientRect()
        if(reply||reset||r.top<116||r.bottom>window.innerHeight-16){
          target.scrollIntoView({block:reply||r.height>window.innerHeight-160?'start':'center',inline:'nearest'})
        }
      }
      zone.addEventListener('click',handle)
      zone.addEventListener('change',handle)
    }
  }
  window.studyFeatures['Anth-14']={title:'复看后多放行的瓷牌，哪片还得问人？',menu,render,mount}
})()

