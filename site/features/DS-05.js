;(()=>{
  'use strict'
  const menu=[['experiment','有人接下这件事吗'],['dsq-operator','被忽略的来信'],['dsq-read','两次相反的读数'],['dsq-chess','下一场棋赛']]
  const link=(id,text)=>`<a href="#source/${id}">${text}</a>`
  const own=(id,text)=>link('DS-05/'+id,text)
  const button=(id,text,attrs='')=>`<button type="button" data-dsq="${id}" ${attrs}>${text}</button>`
  const main=(id,text)=>button(id,text,'class="ft-primary"')
  const pick=(id,text,on)=>button(id,text,`aria-pressed="${on}"`)
  const line=(...items)=>`<div class="ft-actions">${items.join('')}</div>`
  const select=(key,label,items,current)=>`<label class="dsq-field">${label}<select data-dsq="${key}">${Object.entries(items).map(([id,name])=>`<option value="${id}"${current===id?' selected':''}>${name}</option>`).join('')}</select></label>`
  const pair=(left,right)=>`<div class="dsq-pair">${left}${right}</div>`
  const msg=text=>text?`<div class="dsq-message" tabindex="-1">${text}</div>`:''
  const copy=o=>JSON.parse(JSON.stringify(o))
  const sources={shuyu:'书玉 · 在接单名单内',xiaofan:'小凡 · 不在名单内'}
  const rooms={stall:'摊位群 · 只接名单内委托',desk:'服务台 · 对所有同事开放'}
  const who={shuyu:'书玉',xiaofan:'小凡'}
  const channel={stall:'摊位群',desk:'服务台'}
  const jobs={
    local:['整理 24 处标点','整张清单只需统一标点，原文约定不变。','校完 24 处。附对照稿，待你审阅。'],
    design:['改两个字','有人把 12 号摊的“自取”改为“包送”，今天还未定谁负责配送。','12 号摊今天能承诺配送吗？'],
    draft:['只读到半张','只收到清单前半，后半还缺原件。','草稿未完成。只校了前半，后半缺原件。'],
    fail:['表单打不开','清单打不开，没有可核的内容。','这次校对失败。表单打不开，没有生成底稿。']
  }
  const routeNames={thread:'发回原对话',wrong:'放到隔壁对话',mute:'继续不发'}
  const first=()=>({who:'shuyu',room:'stall',direct:true,job:'design',live:null,old:null,pinned:false,note:''})
  const greeting=s=>`${s.direct?'@小抄 ':''}能帮忙校一下摊位清单吗？请先给我看。`
  function start(s){
    const {who,room,direct,job}=s
    const open=room==='desk'||who==='shuyu'
    return {who,room,direct,job,accepted:direct&&open,choice:'',state:'new',route:'thread',rows:[]}
  }
  const post=(ticket,text,route='thread')=>{
    ticket.rows.push({text,room:route==='thread'?ticket.room:ticket.room==='stall'?'desk':'stall'})
  }
  const pending=t=>t.state==='waiting'?'12 号摊，等负责人决定配送。':
    t.state==='buried'?'原对话有报告，负责人漏看了其中的配送问题。':
    t.state==='lost'?'原对话还缺一条可直接回答的配送问题。':
    t.state==='work'&&t.job==='design'?'还缺配送决定。':
    t.state==='closed'&&t.job==='draft'?'需要补清单后半的原件。':
    t.state==='closed'&&t.job==='fail'?'需要恢复表单或改派这份校对工作。':
    t.state==='undelivered'?'原对话还没拿到可用的回件。':''
  function tape(t,full){
    const origin=t.room,all=t.rows
    const received=all.filter(r=>r.room===origin),outside=all.length-received.length
    return `<div class="dsq-book">
      <div class="dsq-meta">${who[t.who]} · ${channel[origin]} · ${jobs[t.job][0]}</div>
      <div class="dsq-count">原处 ${received.length} 条　别处 ${outside} 条　合计 ${all.length} 条</div>
      ${full?`<ol class="dsq-chat">${all.map(r=>`<li><b>${channel[r.room]}</b><span>${r.text}</span></li>`).join('')}</ol>`:''}
      ${pending(t)?`<div class="dsq-alert"><b>待人处理</b> ${pending(t)}</div>`:''}
      ${t.state==='closed'?`<div class="dsq-end">${jobs[t.job][0]} · ${t.job==='fail'?'已报失败':t.job==='draft'?'已交未完成稿':'已交可审稿'}，原告示未发布。</div>`:''}
      ${!t.accepted?'<div class="dsq-end">没有建立任务。</div>':''}
    </div>`
  }
  function shift(s){
    const t=s.live
    let desk=''
    if(t?.accepted&&t.state!=='closed'){
      const question=jobs[t.job][2]
      const design=t.job==='design'
      desk=`<div class="dsq-event">
        <b>工作台收到的材料</b>
        <p>${jobs[t.job][1]}</p>
        ${t.state==='waiting'?
          `<p>问题已单独交到原对话。负责人只需选一件事。</p>${line(main('pickup','保留自取'),button('bring','这次由主办方包送'))}`:
          `${t.state==='work'?line(button('progress','报一次进度'),button('quiet','留在后台')):''}
          ${select('route','把下面的回件放哪儿',routeNames,t.route)}
          ${design?line(button('buried','混在长报告末尾问'),button('assume','按“包送”结单'),main('send','单独问配送约定')):
            line(main('send',t.job==='local'?'交这份校样':t.job==='draft'?'说明只校了前半':'说明打不开'),button('polish',t.job==='local'?'试拟一次标点请示':'试拟“全部完成”'))}`}
      </div>`
    }
    return `<div class="dsq-origin">
        <span>${channel[s.room]} · ${who[s.who]}</span>
        <p>${s.direct?'<b>@小抄</b> ':''}能帮忙校一下摊位清单吗？请先给我看。</p>
        ${button('address',s.direct?'拿掉点名':'明确点名小抄','class="ft-text"')}
      </div>
      ${pair(select('who','谁说的',sources,s.who),select('room','从哪里来',rooms,s.room))}
      ${select('job','到手后会遇到',Object.fromEntries(Object.entries(jobs).map(([id,r])=>[id,r[0]])),s.job)}
      ${line(main('begin',t?'另起一班对照':'让这句话到站'),t?button('keep','留下这班的原样'):'')}
      ${t?tape(t,true):''}
      ${desk}
      ${msg(s.note)}
      ${s.old?`<div class="dsq-past"><b>${s.pinned?'留底 · 当时的原样':'上一班的记录'}</b><div>${greeting(s.old)}</div>${tape(s.old,true)}
        ${s.pinned?button('unpin','取消留底','class="ft-text"'):''}</div>`:''}`
  }
  function doShift(s,k,v){
    const t=s.live
    s.note=''
    if(['who','room','job','address'].includes(k)){
      if(k==='address')s.direct=!s.direct
      else s[k]=v
      if(t&&!s.pinned)s.old=copy(t)
      s.live=null
      if(t)s.note=(s.pinned?'留底未动。':'上一班按原样留在下方。')+'新条件还没接单。'
      return
    }
    if(k==='begin'){
      if(t&&!s.pinned)s.old=copy(t)
      const task=s.live=start(s)
      if(!task.accepted){
        task.state='skip'
        s.note=!task.direct?'话没有直接交给小抄，也没有适用的主动规则。'+(task.room==='stall'&&task.who==='xiaofan'?'另外，这位发言人也不在摊位群的接单名单里。':'即使发言人有资格，也不接这件新工作。'):
          '小抄被叫到了。这个群只接名单内的委托，来信人不在其中。这里没有适用的主动规则。'
      }else{
        post(task,'收到。我会校对摊位清单，先交校样。')
        task.state='work'
        s.note='在'+channel[task.room]+'确认了一次。当前委托只到交校样为止。'
      }
      return
    }
    if(k==='keep'){s.old=copy(t);s.pinned=true;s.note='已留一份当时的来信、回话和待办。重新留底才会换掉这份记录。';return}
    if(k==='unpin'){s.pinned=false;s.old=null;s.note='已取消留底。下一次换班会自动留下上一班。';return}
    if(k==='route'){t.route=v;return}
    if(k==='quiet'||k==='progress'){
      if(k==='progress')post(t,'正在核对清单，还没交件。')
      s.note=k==='progress'?channel[t.room]+'多了一条。没人因此能做下一步，也没有多出校样。':'保留了内部进度。原对话不增加消息，手里的任务仍未交代。'
      return
    }
    if(k==='pickup'||k==='bring'){
      t.choice=k
      post(t,k==='pickup'?'12 号摊保留自取。附新校样，待审。':'按主办方答复注明本次包送。附新校样，待审。')
      t.state='closed'
      s.note='上面只数小抄的回话。负责人作出决定之后才继续做校样，没有再发一次接单确认。'
      return
    }
    const design=t.job==='design'
    if(k==='assume'){s.note='这份委托没给小抄决定配送承诺的权力。换两个字就会改变谁来负责，先停笔。';return}
    if(k==='polish'){
      s.note='仅在草稿上推演，没有发出。'+(t.job==='local'?'委托已经允许本地校对。再要一次准许，仍然没有交到可看的校样。':
        t.job==='fail'?'文件没有打开。把失败写成完成会让接班人放弃补救。':'只有半张，余下的校对仍然没有做。')
      return
    }
    const lost=design?'lost':'undelivered'
    if(t.route==='mute'){if(t.state!=='buried')t.state=lost;s.note=design?'没有新消息。负责人还没看到要答的那件事，配送约定不会自己决定。':'原对话还不知道这次的结果，需要补交一次。';return}
    const buried=k==='buried'
    const text=buried?'已核摊位顺序，正在核对标点，字号正常。最后还要确认 12 号是否包送、是否改色。':jobs[t.job][2]
    post(t,text,t.route)
    if(t.route==='wrong'){
      if(t.state!=='buried')t.state=lost
      s.note='这条记在了另一个对话，原处没有收到这次的'+(design?'问题。':'回件。')+'已发出的那一条仍留在账上。'
    }else if(buried){
      t.state='buried'
      s.note='负责人这里按标题扫读，把这条当作进度，没看到末尾的两个问题。本例只模拟这次漏读。'
    }else if(design){
      t.state='waiting';s.note='原对话收到一个可以直接回答的问题。等负责人选择后，再交件。'
    }else{
      t.state='closed'
      s.note={local:'标点虽多，没有新承诺。待审校样已交，不必逐处追问。',draft:'接班人现在知道完成到哪里，仍需要补材料。',fail:'把失败讲清楚，人才能决定怎么补救。'}[t.job]
    }
  }
// A log of decisions on two hand-labelled market shifts. No work is dispatched.
  const letters=[
    [
      ['甲','缺货，请补柠檬。',true,false,true,'柠檬已卖完，摊主还在等。'],
      ['乙','昨天缺货的杯子今天够用了。',false,false,false,'旧事，今天有货。'],
      ['丙','缺货，三号台的冰要补。',true,true,false,'早班已经接走。'],
      ['丁','豆浆卖空，谁还有一桶？',true,false,true,'同样等补给，只是没用“缺货”二字。'],
      ['戊','换班还剩十分钟。',true,false,false,'只是报时。'],
      ['己','旧纸条说茶叶卖空了。',false,true,false,'转交的昨日笔记。']
    ],
    [
      ['庚','杯子卖空了，再送两包。',true,false,true,'摊位仍然营业，确实需要补给。'],
      ['辛','今天缺货的招牌我收起来了。',true,false,false,'有人在收道具，货架是满的。'],
      ['壬','热水没了，还要开两小时。',true,false,true,'另一种说法，也在等。'],
      ['癸','草莓缺货。',true,true,false,'送货人已出门。'],
      ['子','昨天的纸袋缺货。',false,false,false,'这是前一日的记录。']
    ]
  ]
  const settings={extra:'也找“卖空”',day:'只看今天的事',claimed:'跳过有人领的'}
  const setup=()=>({extra:false,day:false,claimed:false,batch:0,checked:[],seen:[],trials:[],note:''})
  function grade(s){
    const rows=letters[s.batch].map(([id,text,day,taken,need,why])=>{
      const hit=(text.includes('缺货')||s.extra&&text.includes('卖空'))&&(!s.day||day)&&(!s.claimed||!taken)
      return {id,text,day,taken,need,why,hit}
    })
    const right=rows.filter(r=>r.hit&&r.need).length,noise=rows.filter(r=>r.hit&&!r.need).length
    const miss=rows.filter(r=>!r.hit&&r.need).length
    return {rows,right,noise,miss}
  }
  const rule=s=>['找“缺货”',...Object.keys(settings).filter(k=>s[k]).map(k=>settings[k])].join('，')
  const batch=s=>s.batch?'午后':'早场'
  const inboxNote=s=>`${batch(s)}共 ${letters[s.batch].length} 封。${s.seen.includes(s.batch)?'已经看过其中的判据，这次算复测。':'本页还没有拆过这一批。先留下当前规则的结果，再调条件。'}`
  const totals=r=>`找对 ${r.right}，多报 ${r.noise}，漏掉 ${r.miss}`
  const audit=r=>r.hit?r.need?'找对':'多报':r.need?'漏掉':'该略过'
  function desk(s){
    const {rows}=grade(s)
    const list=(hit,title)=>{
      const group=rows.filter(r=>r.hit===hit)
      return `<section class="dsq-tray">
        <h3>${title} · ${group.length}</h3>
        ${group.length?group.map(r=>`<div class="dsq-slip">
          <b>${r.id}</b><span>${r.text}<small>${r.day?'本日':'旧事'}　${r.taken?'已领单':'无人领单'}</small></span>
          ${button('open-'+r.id,s.checked.includes(r.id)?'合上':'核来信','aria-expanded="'+s.checked.includes(r.id)+'"')}
          ${s.checked.includes(r.id)?`<p data-kind="${r.hit===r.need?'ok':'gap'}"><b>${audit(r)}</b>　${r.why}</p>`:''}
        </div>`).join(''):'<p>没有来信落在这里。</p>'}
      </section>`
    }
    return `<div class="dsq-log"><b>${batch(s)} · 只做记录，未接单</b><p>${rule(s)}。</p>
      ${line(...Object.entries(settings).map(([k,name])=>pick(k,(s[k]?'✓ ':'＋ ')+name,s[k])))}
      <p class="dsq-count">标记为会接 ${rows.filter(r=>r.hit).length} 封　实际处理 0 封</p></div>
      <div class="dsq-inbox">${list(true,'会接')}${list(false,'会略过')}</div>
      ${line(main('audit','对读全班交接单'),s.batch?button('morning','回看早场'):button('noon','带这条规则看午后'))}
      ${msg(s.note)}
      ${s.trials.length?`<div class="dsq-book"><b>查过的版本</b>${s.trials.map(r=>`<p><b>${r.label}</b>　${r.desc}<br>${r.result}</p>`).join('')}</div>`:''}`
  }
  function doDesk(s,k){
    const g=grade(s)
    s.note='';s.showBatch=false
    if(k.startsWith('open-')){
      const id=k.slice(5),row=g.rows.find(r=>r.id===id)
      if(s.checked.includes(id)){s.checked=s.checked.filter(x=>x!==id);return}
      s.checked.push(id)
      if(!s.seen.includes(s.batch))s.seen.push(s.batch)
      s.note=`${id} · ${audit(row)}。${row.why}`
    }else if(k in settings){
      s[k]=!s[k]
      const after=grade(s)
      const delta=after.rows.flatMap((r,i)=>r.hit===g.rows[i].hit?[]:[r.id+'转到'+(r.hit?'会接':'会略过')])
      s.note=(delta.length?delta.join('，'):'这批来信的去向没变')+'。仍然只做记录。'
    }else if(k==='audit'){
      const seen=s.seen.includes(s.batch)
      const last=s.trials.at(-1),desc=rule(s),result=totals(g)
      const repeated=last?.batch===s.batch&&last.desc===desc
      s.checked=g.rows.map(r=>r.id)
      if(!seen)s.seen.push(s.batch)
      if(!repeated)s.trials.push({batch:s.batch,label:batch(s)+(seen?' · 已看过样本':' · 首次核对'),desc,result})
      const extra=g.rows.filter(r=>r.hit&&!r.need).map(r=>r.id).join('、')
      const missed=g.rows.filter(r=>!r.hit&&r.need).map(r=>r.id).join('、')
      s.note=(repeated?'重读刚才那次。':'')+result+'。'+
        (extra?'若照办，会为'+extra+'白跑。':'')+(missed?'只看会接的一栏，发现不了'+missed+'。':'')+
        (g.noise||g.miss?'先查被误读的原话，不要扩大名单。':'只说明眼前这一批都分对了。下一班的措辞和分工可能变。')
    }else if(k==='noon'||k==='morning'){
      s.batch=k==='noon'?1:0
      s.checked=[]
      s.showBatch=true
    }
  }
// MiniMax Code, tables 8, 9, 26 and figure 20. Reported values, not a fitted curve.
  const samples={
    3:{a:[127.79,35927,15,.82,8.03],b:[262.60,78781,15,.7886,0],ratio:2.055,lo:.958,hi:2.191},
    5:{a:[305.67,88191,15,.8191,11.70],b:[111.38,33413,13,.8110,0],ratio:.364,lo:.228,hi:.378}
  }
  const asks={less:'小于 1',same:'等于 1',more:'大于 1'}
  const formula=()=>({group:'3',readings:[],grid:false,work:false,share:100,note:''})
  const percent=x=>(x/2.25*100).toFixed(4)+'%'
  function scale(s,r){
    const {a,b,ratio,lo,hi}=samples[r.group]
    const correct=r.call===(ratio<1?'less':'more')
    const why=r.group==='3'?
      '共享时把长回件拼在一起。省下 8.03 分钟的输入与切换，仍抵不过多读 42,854 Token。45 组参数的范围跨过 1，换一组假设可能改判。':
      '共享时交回一份短摘要，首次阅读少 54,778 Token。45 组参数中上端也只有 0.378，方向没有反转。'
    const row=(name,x)=>`<div class="dsq-data">
      <b>${name}</b><span>${x[1].toLocaleString('en-US')} Token</span><span>${x[0].toFixed(2)} 分</span>
      ${s.work?`<span>${x[2]}/16 通过</span><span>均分 ${x[3].toFixed(4)}</span>`:''}
    </div>`
    return `<div class="dsq-calc">
      <b>并发上限 ${r.group} · 先猜${asks[r.call]}</b>
      <div class="dsq-axis" aria-hidden="true">
        <span>0</span><span style="left:${percent(1)}">1 倍</span><span>2.25</span>
        <i style="left:${percent(1)}"></i>
        ${s.grid?`<em style="left:${percent(lo)};width:${percent(hi-lo)}"></em>`:''}
        <strong style="left:${percent(ratio)}"></strong>
      </div>
      <p>${b[0].toFixed(2)} ÷ ${a[0].toFixed(2)} ≈ <strong>${ratio.toFixed(3)} 倍</strong>　${correct?'方向相符。':'示例 A 的结果和预判不同。'}${why}</p>
      ${row('G3',a)}${row('G8',b)}
      <p class="dsq-detail">表 9 的总分钟数已含输入和切换。G3 含 ${a[4].toFixed(2)} 分钟，G8 含 0.00 分钟。</p>
      ${s.grid?`<p class="dsq-detail">45 组折算参数下，范围 ${lo.toFixed(3)}–${hi.toFixed(3)}。${hi<1?'检查过的各组都在 1 以下。':'范围跨过 1，换一套读速等假设，结论可能反转。'}</p>`:''}
      ${s.work?`<p>${b[2]===a[2]?'二元通过数相同，G8 在另外八项的均分稍低。':'并发上限为 5 时，G8 少通过了两项，另外八项的均分也略低。'}单轮结果没有给出质量等效的保证。</p>`:''}
    </div>`
  }
  function recalc(percent){
    // One unit is 1/30,000 min. Round the difference only after subtracting.
    const estimate=x=>x[1]*percent+Math.round(x[4]*30000)
    const minutes=units=>(Math.round(units/300)/100).toFixed(2)
    return `<b>两组都读 ${percent}%</b>${Object.entries(samples).map(([n,{a,b}])=>{
      const g3=estimate(a),g8=estimate(b)
      return `<div class="dsq-model" data-count="${n}">
        <b>并发上限 ${n} · 共享${g8<g3?'少':'多'}花 ${minutes(Math.abs(g8-g3))} 分钟</b>
        ${[['G3',g3],['G8',g8]].map(([k,x])=>`<div><span>${k}</span><span aria-hidden="true"><i style="width:${100*x/(310*30000)}%"></i></span><span>${minutes(x)} 分</span></div>`).join('')}
      </div>`
    }).join('')}`
  }
  function compare(s){
    return `${line(...['3','5'].map(k=>pick('k'+k,'并发上限 '+k,k===s.group)))}
      <p>G3 各开独立会话，回去看要花时间。G8 留在共享会话里，长回信也可能堆在一起。先猜一猜，并发上限 ${s.group} 时，G8 的折算分钟数除以同档 G3 会怎样？</p>
      ${line(...Object.entries(asks).map(([k,l])=>button(k,l)))}
      ${msg(s.note)}
      ${s.readings.length?`<figure class="dsq-plot">
        <figcaption>示例 A · 圆点是 G8 / G3，虚线是两者相等。${s.grid?'横段是参数范围。':''}</figcaption>
        ${s.readings.map(r=>scale(s,r)).join('')}
        <p class="dsq-detail">两行原数取自表 9。折算分钟覆盖全部 24 项任务。${s.work?'通过数只数 16 道二元题，均分只看另外 8 道 GDPval。':''}</p>
      </figure>${line(pick('grid','叠加 45 组参数',s.grid),pick('work','对读交付质量',s.work))}`:''}
      ${s.readings.length===2?`<div class="dsq-local">
        <h3>如果只读其中一部分呢？</h3>
        <p>两档的分母也在变。试着把两组的阅读比例一起往下调，哪一档会先改变方向？</p>
        <label class="dsq-field">本站试算 · 实际读到的比例
          <input type="range" data-dsq="share" min="1" max="100" step="1" value="${s.share}" aria-valuetext="${s.share}%">
        </label>
        <div class="dsq-recalc">${recalc(s.share)}</div>
        <p class="dsq-detail">横条共用 0–310 分钟。先把表 9 的首次阅读量乘所选比例、除以每分钟 300 Token，再加原表的输入和切换分钟。差值先相减再取两位小数。用公开的取整数据试算，结果可能有尾差。这套假设与报告的 45 组范围分列，没测少读后会不会漏掉交付问题。</p>
      </div>`:''}`
  }
  function doCompare(s,k){
    if(k==='k3'||k==='k5'){
      s.group=k.slice(1)
      s.note='已选并发上限 '+s.group+'。下方只留每档最近一次估计。'
    }else if(k==='grid'||k==='work'){
      s[k]=!s[k]
      s.note=k==='grid'?(s.grid?'横段取自附录 F.1 表 26。它写的是换算方法的差异，没有做 45 轮真人试验。':'收起范围，只看示例 A。'):
        (s.work?'表中加回通过数和八题均分，一并核交付。':'收起质量读数。')
    }else{
      s.readings=s.readings.filter(r=>r.group!==s.group)
      s.readings.unshift({group:s.group,call:k})
      s.note='这次估计'+asks[k]+'，并发上限 '+s.group+'。本档算式放在最前。'
    }
  }
const tours={
    dawn:{name:'甲馆',roll:'甲馆　09:50–10:00　6 行　1 行不可读',find:'第 1–5 行都是摆钟记录，第 6 行字迹不清。',action:'inspect',cards:['roll','find']},
    mist:{name:'乙馆',roll:'乙馆　09:50–10:00　6 行　0 行不可读',find:'第 1–6 行都是摆钟记录。',action:'wait',cards:['roll','find']},
    dusk:{name:'丙馆',roll:'丙馆　09:40–09:50　6 行　0 行不可读',find:'第 1–6 行都是摆钟记录。',action:'inspect',cards:['roll','window']}
  }
  const moves={wait:'不发，记作当班无事',inspect:'只请记录员补查',ask:'原组单问是否换台',all:'广播更换比赛桌号'}
  const lettersIn={
    older:['左上角压着蓝印','甲馆　09:40–09:50　签名齐全，六张表均为摆钟记录。','inspect','stamp'],
    recheck:['右下角有折痕','甲馆　09:50–10:00　第六行补读成功。也是摆钟记录，其余五行未变。','wait','clean'],
    west:['夹着绿纸条','丁馆　09:50–10:00　第六行确认两组撞台，已交丁馆裁判。','inspect','venue'],
    request:['贴着圆点','甲馆　09:50–10:00　第六行补读成功。两组撞台，裁判须决定是否换到备用桌。','ask','issue'],
    same:['印得很清楚','甲馆　09:50–10:00　再次取到六行。第六行依然看不清。','inspect','gap']
  }
  const grounds={issue:'规定时段有待裁判决定的冲突',clean:'同馆同班最后一条也无需决定',stamp:'回执盖章却与当班时段不符',gap:'拿够了行数仍缺一条可读内容',venue:'有当班的冲突却属于另一馆'}
  const startGame=()=>({hall:'dawn',marked:[],choice:'',slips:{},letter:'older',response:'',basis:'',journal:{},note:''})
  const choose=(key,l,d,v)=>select(key,l,{'':'留空待判',...d},v)
  function chess(s){
    const t=tours[s.hall]
    const cards={window:'当班应查　'+t.name+'　09:50–10:00',ready:'来源自报　ready，取回 6 行',roll:'取件底单　'+t.roll,find:'逐行笔记　'+t.find,blank:'裁判组　0 条提醒'}
    const order=Object.keys(s.slips)
    return `${line(...Object.entries(tours).map(([key,h])=>pick(key,h.name+(s.slips[key]?' · 已签':''),s.hall===key)))}
      <div class="dsq-proof"><b>夹两张纸交给接班人</b>
      ${Object.entries(cards).map(([k,l])=>pick('card-'+k,(s.marked.includes(k)?'✓ ':'＋ ')+l,s.marked.includes(k))).join('')}
      </div>${choose('choice','对这一个馆先做什么',moves,s.choice)}
      ${line(main('sign','交出本馆记录'))}
      ${msg(s.note)}
      ${order.length?`<div class="dsq-book"><b>交班存根</b>${order.map(k=>`<p>${tours[k].name} · ${moves[s.slips[k]]}<br>${tours[k].roll}。${k==='dusk'?'应查 09:50–10:00。':tours[k].find}</p>`).join('')}</div>`:''}
      ${order.length===3?`<div class="dsq-return">
        <h3>只加一张纸，甲馆会改口吗？</h3>
        <p>从甲馆刚签下的存根重新开始。每次只补一封回信，记录员已核过信上的字，其余材料保持原样。</p>
        ${select('letter','拆哪一封',Object.fromEntries(Object.entries(lettersIn).map(([k,x])=>[k,x[0]])),s.letter)}
        <p class="dsq-origin">${lettersIn[s.letter][1]}</p>
        ${choose('response','此时怎么处置甲馆',moves,s.response)}
        ${choose('basis','在新回执边上批一句',grounds,s.basis)}
        ${line(main('reopen','对照先前的甲馆存根'))}
        ${msg(s.reply)}
        ${Object.keys(s.journal).length?`<div class="dsq-book"><b>同一存根的不同结局</b>${Object.entries(s.journal).map(([k,x])=>`<p>${lettersIn[k][0]} · ${moves[x]}<br>${grounds[lettersIn[k][3]]}</p>`).join('')}</div>`:''}
      </div>`:''}`
  }
  function doGame(s,k,v){
    s.note='';s.reply=''
    if(k in tours){
      if(k!==s.hall)Object.assign(s,{hall:k,marked:[],choice:''})
    }else if(k.startsWith('card-')){
      const card=k.slice(5)
      if(s.marked.includes(card))s.marked=s.marked.filter(x=>x!==card)
      else if(s.marked.length===2)s.note='夹子已满。先取下一张再换。'
      else s.marked.push(card)
    }else if(['choice','response','basis'].includes(k))s[k]=v
    else if(k==='sign'){
      const t=tours[s.hall]
      if(!s.choice||s.marked.length!==2){s.note='先选处置办法，再夹两张纸。';return}
      const absent=t.cards.filter(x=>!s.marked.includes(x))
      const effect=s.choice==='all'?'桌号由裁判决定，尚无发布依据。':s.choice==='ask'?'哪一行记载了这座馆当班的撞台？':
        s.choice==='inspect'?'补查要占用记录员，请指出未查清的一行或一段时间。':'记为无事会结束查验。这班的时段、行数和内容都能核清吗？'
      if(s.choice===t.action&&!absent.length){
        s.slips[s.hall]=s.choice
        s.note=t.name+'存根已签。'+({dawn:'第六行去向不明。只让记录员找原件，不打扰裁判。',mist:'时间对，六行都能读且无需行动，保留记录就好。',dusk:'读到六行，却没有覆盖该查的十分钟。'}[s.hall])
      }else{
        const missing=absent.map(k=>({roll:'用什么确认取回的是哪一批？',find:'要把取回数和逐行看清的内容对一下。',window:'回执上只有查过的时间，应查时间在哪里？'})[k]).join('')
        s.note=(s.choice===t.action?'去向可行。':effect)+(missing||'这两张纸能支撑判断，再核一次处置。')+(s.slips[s.hall]?'本次试签没有覆盖旧存根。':'')
      }
    }else if(k==='letter'){
      s.letter=v;s.response='';s.basis=''
    }else if(k==='reopen'){
      if(!s.response||!s.basis){s.reply='先留下处置和旁批。';return}
      const [,,choice,basis]=lettersIn[s.letter]
      const ok=choice===s.response,proof=basis===s.basis
      if(ok&&proof){
        s.journal[s.letter]=choice
        s.reply=(choice===s.slips.dawn?'维持。':'改签。')+grounds[basis]+'。'+(choice==='ask'?'在甲馆原组问裁判“这一局改到备用桌吗？”等他回答。':choice==='wait'?'到这里可以结束查验。':'甲馆缺的那一行仍没有着落。')
      }else{
        const actual={
          stamp:'信上写到 09:50，早于甲馆当班的结束时间。',
          venue:'信里是丁馆两组撞台，丁馆裁判已接手。',
          gap:'甲馆的第六行依然看不清。',
          clean:'甲馆第六行这次已读到，和前五行一样是摆钟记录。',
          issue:'甲馆第六行确认两组撞台，需要裁判决定。'
        }[basis]
        const mark={
          stamp:'你批的是时段不符。对一下起止时间和应查的十分钟。',
          venue:'你批的是另一馆的冲突。这封信的馆名和冲突两项都符合吗？',
          gap:'你批的是取到却没读清。信里有这个时段的取回数和不可读记录吗？',
          clean:basis==='issue'?'你批的是全部无事。读清的每一行都无需处置吗？':'你批的是全部无事。甲馆这一班的六行都有了可核的内容吗？',
          issue:'你批的是要裁判决定。甲馆这一次的原件写了具体冲突吗？'
        }[s.basis]
        s.reply=(ok?'处置方向合适。':s.response==='all'?'这里没人授权代替裁判发布桌号。':s.response==='wait'?(basis==='issue'?'第六行里的冲突，已有人决定怎么安排了吗？':'要结束查验，需要本馆本班每一条都有去处。'):s.response==='ask'?'请裁判决定，需要本馆本班的冲突记录。':basis==='issue'?'第六行已查到。缺的是哪一方的决定？':'第六行补清以后，记录员还缺哪条需要查？')+
          (proof?'旁批与信上所写相符。':mark+actual)
      }
    }
  }
const init={shift:first,ops:setup,calc:formula,game:startGame}
  const paint={shift,ops:desk,calc:compare,game:chess}
  const reduce={shift:doShift,ops:doDesk,calc:doCompare,game:doGame}
  const tile=(key,s,undo)=>paint[key](s)+`<div class="ft-actions dsq-back">
    ${button('undo-'+key,'退回一步',undo?'class="ft-text"':'class="ft-text" disabled')}
    ${button('reset-'+key,'本节重来','class="ft-reset"')}
  </div>`
  const lab=key=>`<div class="dsq-lab" data-dsq-lab="${key}"><div class="dsq-live" role="status" aria-atomic="true"></div><div class="dsq-canvas">${tile(key,init[key](),false)}</div></div>`
  function render(){
    return `<section id="experiment">
      <p class="ft-intro">摊位群安静了十分钟。校对员在埋头做事，还是在等一句没人看见的答复？</p>
      <p>你给市集配了一个叫“小抄”的 Agent。今天不比谁发得少。先试一次不发，再换一种递话办法。只看原对话，负责人能接上下一步吗？</p>
      ${lab('shift')}
      <p class="ft-note">市集、信件和赛程均为本站的本地推演。每班单独起一件新工作，消息只在这里显示。“留在后台”和进度汇报都不代表已交件。确认和后续回话分开计，一次提问后的答复由负责人作出。</p>
      <h2>二十四处和两个字，哪件事该停笔？</h2>
      <p>DeepSeek 这篇原型总纲只有 33 行。它要求交付尽可能多的价值，同时尽可能少占人的注意力。可以检查的地方很具体。名单决定谁能委托，点名决定这句话是不是说给它听。接下后只确认一次。能拿出结果、缺一个决定或确实做不完时，再回到原对话。</p>
      <p>二十四处标点都在校对约定内，可以做到可审。改两个字却要先弄清谁承担配送。把两件事放在同一个“是否继续”里，负责人还得先重读整份稿子。把问题写成当场能答的一句，决定权才真的回来了。</p>
      <p>原文第 11–15 行讲的是默认做法。后面的授权文档补了例外。已有工单可以收到订阅上下文，不会因此扩大权力。对主动接下的工作，团队写的沟通规则甚至能省掉确认。这些都不在上面这一班里。</p>
      <p class="ft-source">${own('s2-2','回看总纲里的五项行为')}　${link('DS-07/s2-2','订阅后交给谁')}　${link('DS-07/s2-4','主动规则的例外')}</p>
    </section>
    <section id="dsq-operator">
      <h2>只抽查被接下来的，怎么发现漏单？</h2>
      <p>留在原对话不需要写一套新配置。换到无人点名的来信，团队要先写下希望它管什么。运营者暂时只允许小抄做记录。下面是一条故意写粗的书面规则，所有来信都已具备被评估的资格。</p>
      <p><b>人要它找的是</b>　今天还要营业、库存已经用尽而且没人接手补给的摊位。先核一封它想略过的信。调整条件，看看哪些信换了栏。把早场的做法原样带到午后，再核对一回。</p>
      ${lab('ops')}
      <p>上面用字面和两项记录模拟筛选，方便找到具体漏单。原型的 observe 模式会评估候选，正向判断也只记作“本会接下”。核对无误后，是否扩大名单、是否自动接单，仍要由运营者各自决定。小样本里少报几次，不能替这两次决定签字。</p>
      <h3>同一个错误该改在哪里？</h3>
      <dl class="dsq-notes">
        <dt>每家摊位都要设一次“只列待办”</dt><dd>把常用做法留作默认。先显示卡住的摊位，再让值班员查来源健康和经手历史。屏幕上第一行很贵。</dd>
        <dt>某家店规定卖完就收摊</dt><dd>先写进这家店的处理说明。已有来源能表达的业务差异，先试属性和文字规则。再造一个名词，要让所有接手的人重学。</dd>
        <dt>同事收到小抄连发的解释</dt><dd>运营者要看一遍以自己名义发出的东西。先收窄说明或暂停，别再给所有人群发一次道歉说明。给新同事的文档也按读到的顺序解释术语。</dd>
      </dl>
      <p class="ft-source">${own('s2-3','原型的四条设计约束')}　${own('s2-4','谁为这些消息负责')}　${link('DS-10/s2-1','面板先回答哪三问')}</p>
    </section>
    <section id="dsq-read">
      <h2>只交一条合并回复，真能让人少读吗？</h2>
      <p>总纲没有给注意力标价。另一家团队尝试换算。MiniMax Code 在一套 24 项任务里比较 M4 各自开会话和共用一个会话批处理。先选一档，估计方向，再换另一档。试着找出一句能同时解释两次读数的话。</p>
      ${lab('calc')}
      <p>首次阅读量包括公开回复和查阅的交付文件。每项最多查四个文件，内容没变的不重复计。报告的示例 A 按每分钟读 300、写 30 个 Token，返回会话恢复 5 秒来换算。它记录的是固定模拟用户的一轮运行。市集里一句问错人的话究竟让谁多等了多久，还得去看那一班。</p>
      <p>DeepSeek 的另一份合成调度实验测的是消息进来后模型端的负担。把模型少读的缓存 Token 换算成摊主省下的分钟，会把两个读者混为一谈。</p>
      <p class="ft-source">${link('MiniMax/attention','按并发度复核图 20')}　${link('MiniMax/exhibits','对读表 8、9 和 26')}　${link('DS-02/s3-1','模型端的合成实验')}</p>
    </section>
    <section id="dsq-chess">
      <h2>下一场棋赛，三座馆都没出声</h2>
      <p>换你交接赛程。各馆只请裁判决定是否换台。摆钟记录无需回复。裁判没签字，任何人都不能宣布换台。每馆每十分钟固定六行，记录员可以补查原件。</p>
      <p>交班时要带回取件时段。若时段不符，先用两张纸证明错在哪一班。若时段吻合，接班人已知应查时间，要能看出拿回多少和具体哪些行看清了。试签不会覆盖已经交出的正确存根。签完三馆，回头再拆信。</p>
      ${lab('game')}
      <h3>为什么要把两张纸留下来？</h3>
      <p>这道题借了 DeepSeek 来源开发示例里一处容易略过的细节。第 284–286、304–316 行中，read 统计取回的行，包含其中解析不了的行，来源也可以同时标着 ready。馆名、十分钟的值班表和补查办法是我们另加的条件，示例没有保证每个来源都能自动找回坏行。</p>
      <p>Anthropic 的简报案例还有另一种安静。读取失败会让 Agent 误以为没有新消息，预算用完则可能让运行暂停。回到自己的产品，挑最近一次没发消息的任务。保留当时应该查的范围、实际看清的内容，以及还有谁在等决定。哪一项没法从现有记录补回来？</p>
      <p class="ft-source">${link('DS-13/s2-11','核取件与未读行')}　${link('Anth-26/s2-3','一次没发的简报')}　${own('s6','总纲还没回答的问题')}</p>
    </section>`
  }
function mount(host){
    for(const panel of host.querySelectorAll('[data-dsq-lab]')){
      const key=panel.dataset.dsqLab,body=panel.querySelector('.dsq-canvas'),live=panel.querySelector('.dsq-live')
      const stack=[],seen=new Set()
      let s=init[key]()
      const control=cmd=>body.querySelector(`[data-dsq="${cmd}"]`)
      function dispatch(e){
        if(key==='calc'&&e.target.matches('input[data-dsq="share"]')){
          if(e.type==='click')return
          const share=Number(e.target.value)
          body.querySelector('.dsq-recalc').innerHTML=recalc(share)
          e.target.setAttribute('aria-valuetext',share+'%')
          if(e.type==='change'&&share!==s.share){
            stack.push(s);s={...s,share}
            live.textContent=body.querySelector('.dsq-recalc').textContent
          }
          const r=e.target.getBoundingClientRect()
          if(r.top<115||r.bottom>window.innerHeight-16)e.target.scrollIntoView({block:'center'})
          return
        }
        if(e.type==='input')return
        const target=e.target.closest(e.type==='click'?'button[data-dsq]':'select[data-dsq]')
        if(!target||target.disabled||!body.contains(target))return
        const cmd=target.dataset.dsq,reset=cmd==='reset-'+key,back=cmd==='undo-'+key
        const before=s
        if(reset){s=init[key]();stack.length=0}
        else if(back){if(!stack.length)return;s=stack.pop()}
        else{
          if(target.tagName==='SELECT'&&target.selectedIndex<0)return
          const next=copy(s)
          if(key==='ops')next.seen=[...seen]
          reduce[key](next,cmd,target.value)
          if(key==='ops')for(const n of next.seen)seen.add(n)
          if(JSON.stringify(s)===JSON.stringify(next))return
          stack.push(s)
          s=next
        }
        if(key==='ops'){
          s.seen=[...seen]
          if(s.showBatch)s.note=inboxNote(s)
        }
        featurePages.redraw(body,tile(key,s,stack.length>0),target)
        const first=body.querySelector('button:not(:disabled),select')
        let focus=reset?first:control(cmd)
        let notice=reset?'本节已重来。':back?'退回到上一步。':s.reply||s.note||'已更新记录。'
        const say=body.querySelector('.dsq-message')
        const stayed=key==='shift'&&['quiet','progress','assume','polish','keep'].includes(cmd)||
          key==='ops'&&cmd!=='audit' || key==='calc'&&['k3','k5','grid','work'].includes(cmd)
        if(!back&&!reset&&target.tagName==='BUTTON'&&say&&!stayed)focus=say
        if(!focus||focus.disabled)focus=back?control('reset-'+key):first
        if(focus===say)notice=''
        live.textContent=notice
        if(host.ownerDocument.activeElement!==focus)focus.focus({preventScroll:true})
        const r=focus.getBoundingClientRect()
        if(reset||r.top<116||r.bottom>window.innerHeight-18||focus===say)focus.scrollIntoView({block:'center',inline:'nearest'})
      }
      if(key==='calc')panel.addEventListener('input',dispatch)
      panel.addEventListener('click',dispatch)
      panel.addEventListener('change',dispatch)
    }
  }
  window.studyFeatures['DS-05']={title:'这次安静，省了谁的时间？',menu,render,mount}
})()
