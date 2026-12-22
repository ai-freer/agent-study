;(()=>{
  'use strict'
  const menu=[['experiment','三卷交给一个主笔'],['rs-follow','接手未查完的一批'],['rs-reading','三个不同的比较'],['rs-fair','书展还要借一格吗']]
  const act=(key,text,attrs='')=>`<button type="button" data-rs="${key}" ${attrs}>${text}</button>`
  const main=(key,text)=>act(key,text,'class="ft-primary"')
  const toggle=(key,text,on)=>act(key,text,`aria-pressed="${on}"`)
  const bar=(...xs)=>`<div class="ft-actions rs-actions">${xs.join('')}</div>`
  const field=(key,label,values,current)=>`<label class="rs-field"><span>${label}</span><select name="rs-${key}" data-rs="${key}">${Object.entries(values).map(([k,v])=>`<option value="${k}"${k===current?' selected':''}>${v}</option>`).join('')}</select></label>`
  const link=(path,label)=>`<a href="#${path}">${label}</a>`
  const ref=(anchor,label)=>link('source/Anth-02/'+anchor,label)
  const links=(...xs)=>`<p class="ft-source">${xs.join('　')}</p>`
  const image=(i,h,alt,caption)=>`<figure class="rs-original"><img src="local-media/Anth-02/02-0${i}.webp" width="2560" height="${h}" alt="${alt}" loading="lazy" decoding="async"><figcaption><b>原图 02-0${i}</b>　${caption} <button type="button" class="ft-text" data-exhibit="${i}" aria-haspopup="dialog">放大原图 ${i+1}</button></figcaption></figure>`
  const msg=(s,title,body,keep=true)=>{
    s.reply=[title,body]
    if(keep)s.log=[...s.log,s.reply]
  }
  const blank=()=>({log:[],reply:null})
  const reply=(s,id)=>s.reply?`<div class="rs-note"><strong tabindex="-1" aria-describedby="rs-detail-${id}">${s.reply[0]}</strong><div id="rs-detail-${id}">${s.reply[1]}</div></div>`:''
  const back=(s,unit,canUndo)=>`${s.log.length?`<details data-rs-details="log" class="rs-log"><summary>${unit.past} · ${s.log.length} 条</summary>
    <ol reversed>${s.log.slice().reverse().map(([title,body])=>`<li><b>${title}</b> ${body}</li>`).join('')}</ol></details>`:''}
    <div class="rs-back">${act('undo','退回一步','class="ft-text"'+(canUndo?'':' disabled'))}${act('reset',unit.reset,'class="ft-reset"')}</div>`

  // A sheet is one indivisible teaching unit. Only the report line in the
  // original packet, or an accessible reference to it, carries attribution.
  const current=2025
  const mills=[
    {mill:'青岑',year:current,promised:14,arrived:10,ref:'青 07'},
    {mill:'柳湾',year:current,promised:9,arrived:9,ref:'柳 16'},
    {mill:'桐口',year:current,promised:12,arrived:9,ref:'桐 23'},
    {mill:'青岑',year:2021,promised:19,arrived:10,ref:'青 02'}
  ]
  const routes={named:'按名册，各查一家',broad:'三人都查“芯片短缺”'}
  const methods={all:'全卷 4 页',say:'口述 1 页',file:'附档 1 页'}
  const orders={abc:'甲 → 乙 → 丙',cba:'丙 → 乙 → 甲',bac:'乙 → 甲 → 丙'}
  const slots={'6':'可放 6 页','12':'可放 12 页','3':'可放 3 页'}
  const agentNames={a:'甲',b:'乙',c:'丙'}
  const sourceIndex=(s,key)=>(s.route==='named'?[0,1,2]:[3,1,1])['abc'.indexOf(key)]
  const miss=m=>m.promised-m.arrived
  const claim=m=>`${m.mill} ${m.year} 年一季度应到 ${m.promised} 箱，实到 ${m.arrived} 箱，${miss(m)?'少到 '+miss(m)+' 箱':'如数到货'}`
  const record=m=>`《${m.mill}车用芯片季报》${m.year} 年第 1 季，第 ${m.ref} 行`
  const pages={all:['目录','原单','新闻','旧闻'],file:['附档'],say:['口述']}
  const packetInit=()=>({...blank(),route:'named',a:'all',b:'all',c:'all',order:'abc',slots:'6',result:null,previous:null})
  function collate(s){
    const feed=[...s.order].flatMap(k=>pages[s[k]].map(t=>({k,t})))
    const cut=Math.max(0,feed.length-Number(s.slots))
    const rows=[...s.order].map(k=>{
      const index=sourceIndex(s,k),m=mills[index]
      const here=feed.slice(cut).filter(p=>p.k===k).map(p=>p.t)
      const spoken=here.includes('口述'),linked=here.includes('附档')
      const cited=linked||here.includes('原单')
      return {k,m,index,here,spoken,linked,cited,seen:spoken||cited}
    })
    const unique=filter=>[...new Set(rows.filter(r=>r.m.year===current&&filter(r)).map(r=>r.index))]
    const covered=unique(r=>r.cited),known=unique(r=>r.seen)
    const names=covered.map(i=>mills[i].mill).join('、')||'无'
    const subtotal=known.reduce((sum,id)=>sum+miss(mills[id]),0)
    const spokenOnly=known.filter(i=>!covered.includes(i)).map(i=>mills[i].mill).join('、')
    const absent=mills.filter((m,i)=>m.year===current&&!known.includes(i)).map(m=>m.mill).join('、')
    return {feed,cut,rows,names,subtotal,spokenOnly,absent,count:covered.length,known:known.length}
  }
  function packetAct(s,key,value){
    if(!key.startsWith('guess-')){
      s[key]=value
      s.result=null
      return
    }
    const guess=Number(key.slice(-1))
    const r=collate(s),prior=s.previous
    const desc=`${routes[s.route]}。${[...s.order].map(k=>agentNames[k]+methods[s[k]]).join('，')}。${s.slots} 页里留下 ${r.feed.length-r.cut} 页，挤出 ${r.cut} 页。`
    const read=r.known===3?`能算出三厂一共少到 ${r.subtotal} 箱。`:`读到当季 ${r.known} 家的数字，三厂合计仍空着。`
    const result=(r.count?'能查回'+r.names+'的当季原单。':'没有一家能查回当季原单。')+
      (r.spokenOnly?r.spokenOnly+'的数字来自口述，没有可查的出处。':'')+
      (r.absent?'还缺'+r.absent+'的当季数字。':'')+
      (r.count===3?'可以交三厂明细和合计。':'')
    const changed=prior?`上一轮核到 ${prior.count} 家${prior.count?'（'+prior.names+'）':''}。`:''
    s.result={guess}
    s.previous={count:r.count,names:r.names}
    msg(s,`你估计 ${guess} 家，实际能核 ${r.count} 家。`,read+result+changed+desc)
  }
  // The small sheets keep the same four positions in a worker's packet and
  // the same legend as the lead's strip. Words carry every visual distinction.
  const paper=(title,cls='')=>`<span class="rs-page ${cls}"><span>${title}</span></span>`
  const role=k=>k==='原单'||k==='附档'?'rs-source':k==='口述'?'rs-oral':''
  function workers(s){
    const split=s.route==='named'
    return `<figure class="rs-press"><div class="rs-head"><b>三个独立窗口</b><span>每人读 4 页</span></div>
      ${Object.keys(agentNames).map(k=>{
        const m=mills[sourceIndex(s,k)]
        return `<div class="rs-worker">
          <div class="rs-who"><b>${agentNames[k]}</b> ${split?m.mill+'厂':'自选方向'}</div>
          <div class="rs-fold" aria-hidden="true">${pages.all.map(t=>paper(t,role(t))).join('')}</div>
          ${field(k,agentNames[k]+'交什么',methods,s[k])}</div>`
      }).join('')}
      <figcaption>每卷按目录、原单、新闻、旧闻排列。只有第二页记了应到和实到。口述只报厂名、季度和数字。附档也报这些数，另存原单，交回可查的编号。</figcaption>
    </figure>`
  }
  function strip(s){
    const {feed,cut,rows}=collate(s)
    const earlier=new Set()
    return `<figure class="rs-join">
      <div class="rs-head"><b>主笔收到的 ${feed.length} 页</b><span>从左到右，满行折下</span></div>
      <div class="rs-ribbon">${feed.map(({k,t},i)=>`<span class="rs-slot ${i<cut?'rs-out':''}"><span>${agentNames[k]} · ${i<cut?'挤出':'留下'}</span>${paper(t,role(t))}</span>`).join('')}</div>
      <figcaption>划掉的页已离开主笔的窗口。附档的原单留在窗口外，主笔须看得见编号才能调回。</figcaption>
    </figure>
    <div class="rs-evidence"><b>主笔现在能写下什么</b>
    ${rows.map(({k,index,m,cited,seen,linked,here})=>{
      const repeat=earlier.has(index)
      if(seen)earlier.add(index)
      const evidence=!seen?(here.length?'只剩'+here.join('和')+'，没有到货数字。':'整份交稿都挤出去了。'):
        claim(m)+'。'+(cited?(linked?'按编号调到':'窗口里可见')+record(m)+'。':'只听到转述，无法标出原单行号。')+
        (m.year!==current?'这份是旧年资料。':repeat?'同一家、同一季，只计一次。':'')
      return `<div><b>${agentNames[k]}</b><span>${evidence}</span></div>`
    }).join('')}</div>
    <details class="rs-log" data-rs-details="originals"><summary>站在各研究员身边，翻回三份原卷</summary>
    ${rows.map(({k,m})=>`<p><b>${agentNames[k]} · ${record(m)}</b><br>${claim(m)}。</p>`).join('')}
    <p>这里让你对照原卷，主笔不会因你翻看而多收到一页。</p>
    ${s.route==='broad'?'<p>三人收到同一句话。甲沿旧车厂新闻追到 2021 年。乙、丙都从同一条近况找到了柳湾。当季另外两厂没人去查。</p>':''}</details>`
  }
  function packetView(s){
    return `${workers(s)}
      <div class="rs-choices">${field('route','怎样分工',routes,s.route)}${field('order','交稿次序',orders,s.order)}${field('slots','主笔余量',slots,s.slots)}</div>
      <p>整批按上面次序装入。放不下时，从最早的一页开始挤掉。主笔最后能为几家厂的当季数字标出原单？</p>
      ${bar(...[0,1,2,3].map(n=>toggle('guess-'+n,n+' 家',s.result?.guess===n)))}
      ${reply(s,'pack')}
      ${s.result?strip(s):s.previous?'<p class="rs-small">换了条件，请重新估数。上一轮的分工和结果留在下方。</p>':''}`
  }

  const saved={plan:'只存委托',docs:'只存原单',both:'委托和原单都存',none:'都留在会话里'}
  const carriers={long:'承运方甲卷',short:'承运方乙卷'}
  const word={blank:'先选一句',supply:'芯片未备齐',road:'承运方记了遇雨改道',unsure:'原因待核'}
  const cite={blank:'先选出处',stock:'备货簿 B3',load:'出库簿 C8',receipt:'这批货的签收单',paper:'季度简讯第 2 段',none:'暂无可引的签收单'}
  const subtask='青岑 3 月 F6 批。分别列出备齐、出库和签收记录，按承运方记录填写延误说明。没有记载就保留未知。'
  const memo={
    stock:'备货簿 B3 · 3 月 26 日，青岑 F6 已按订单备齐。',
    load:'出库簿 C8 · 3 月 27 日，青岑 F6 全批发出，转承运单 Y17。',
    paper:'季度简讯第 2 段 · 有车厂反映芯片供应紧张。未列厂名和批次。'
  }
  const receipt=s=>'签收单 Y17 第 3 行 · 4 月 2 日签收。延误说明栏'+(s.carrier==='long'?'写着“3 月 31 日遇雨改道”。':'留空。')
  const followInit=()=>({...blank(),saved:'plan',carrier:'long',stage:'wait',calls:3,
    plan:false,stock:false,load:false,receipt:false,paper:false,word:'blank',cite:'blank'})
  // The draft may explain why evidence is missing. That is different from
  // citing an empty field on a receipt the new writer actually retrieved.
  function citeProblem(s){
    if(s.cite==='none'){
      if(s.receipt)return '手里已有签收单 Y17，不能再写“暂无”。'
      return s.word==='unsure'?'':'签收单没查到，不能据此认定原因。'
    }
    if(!s[s.cite])return s.cite==='receipt'?'还没调到这一批的签收单。':'新主笔还没有拿到你要引用的这份材料。'
    if(s.cite==='paper')return '简讯没列厂名和批次，不能指到青岑 F6。'
    if(s.cite==='stock')return s.word==='supply'?'B3 恰好反驳了这句话。':'B3 只记备货，查不到承运方的说明。'
    if(s.cite==='load')return s.word==='supply'?'C8 记的是全批发出，没有写备货不足。':'C8 给了运单号，没写承运方如何解释。'
    if(s.word==='supply')return 'Y17 没写备货情况，不能证明厂内缺货。'
    if(s.carrier==='long')return s.word==='road'?'':'稿子漏掉了 Y17 第 3 行的记载。'
    return s.word==='unsure'?'':'Y17 第 3 行没有改道记录。'
  }
  function judge(s){
    if(s.word==='blank'||s.cite==='blank'){
      msg(s,'这一句还没写完。','选一个判断和它的出处，再核稿。',false)
      return
    }
    const definite=s.receipt&&s.carrier==='long'
    const right=s.word===(definite?'road':'unsure')
    const problem=citeProblem(s)
    const omitted=['stock','load','receipt'].filter(k=>!s[k]).map(k=>({stock:'备货',load:'出库',receipt:'签收'})[k])
    const why=s.word==='supply'?(s.stock?'B3 记的是 3 月 26 日按单备齐。':'手里的材料没有说明 F6 备货不足。'):
      !s.receipt?(right?'签收单还没到手，只能暂缓判断。':'索引报错，尚未看到承运方的记录。'):
      definite?(right?'承运方确实记下了改道。':'委托要求转述承运方填过的延误说明。'):
      right?'签收单在手，延误说明栏留空。':'签收单只记了哪天收到，说明栏没有写原因。没有约定到货日，不能单凭签收日期判断是否晚到。'
    const more=omitted.length?'还缺'+omitted.join('、')+'原单。':''
    const ok=right&&!problem
    const title=ok?(omitted.length?'判断可以暂留，三段记录还没齐。':'可以交这份追查稿。'):
      right?'判断可留，所引材料对不上。':'判断和所引材料都要再核。'
    const detail=ok&&!omitted.length?
      `B3 记 3 月 26 日备齐，C8 记 3 月 27 日全批发出并指向 Y17。${receipt(s)}${definite?'可写承运方记录的改道。':'如实写原因待核，不用行业简讯补空。'}`:
      why+problem+more
    msg(s,title,`<span class="rs-draft">${carriers[s.carrier]}，第 ${s.calls} 次查询后。你写“${word[s.word]}”，选了“${cite[s.cite]}”。</span>${detail}`)
  }
  function followAct(s,key,value){
    if(['saved','carrier','word','cite'].includes(key)){s[key]=value;return}
    if(key==='early'){
      msg(s,'主笔还没有收到这一批。','甲、乙各自查完了。承运索引的请求还没结束，主笔暂时不能用前两份结果另派任务。')
      return
    }
    if(key==='collect'){
      s.stage='closed'
      s.plan=true;s.stock=true;s.load=true
      msg(s,'三路都结束了，第三路交来报错。','甲交 B3，乙交 C8，丙说承运索引离线。收齐三条回复，只有两张原单。')
      return
    }
    if(key==='handoff'){
      s.stage='new'
      s.plan=['plan','both'].includes(s.saved)
      s.stock=s.load=['docs','both'].includes(s.saved)
      msg(s,'新主笔打开了一个空窗口。',`原班选择“${saved[s.saved]}”。${s.plan?'读回委托。':'没带过来委托。'}${s.stock?'从档案调回 B3 和 C8。':'两张原单没有存档。'}系统另记了哪次工具报错。`)
      return
    }
    if(key==='check'){judge(s);return}
    const query=(title,detail,received=true)=>{
      s.calls++
      if(received)s.word=s.cite='blank'
      msg(s,`第 ${s.calls} 次查询 · ${title}`,detail)
    }
    if(key==='task'){
      s.plan=true
      msg(s,'已从委托人处补回原题。','这只是找回调查范围，没有替你重查任何一份材料。')
    }else if(key==='index'){
      query('承运索引仍然离线。','按厂名检索没有返回结果。'+(s.receipt?'按运单号查到的 Y17 仍在手里。':'不能把报错当作没有签收。'),false)
    }else if(key==='receipt'){
      if(!s.load){
        msg(s,'还没有可用的运单号。','直查工具要求填运单号。这次没有发出查询。调查批号和承运单号不能混用。')
        return
      }
      s.receipt=true
      query('按出库簿的运单号调到原单。',receipt(s))
    }else{
      s[key]=true
      query('拿到一份材料。',memo[key])
    }
  }
  function fileRow(what,body,empty=false){
    return `<div class="rs-file${empty?' rs-empty':''}"><b>${what}</b><span>${body}</span></div>`
  }
  function followView(s){
    const waiting=s.stage==='wait',before=s.stage!=='new'
    const phase=waiting?'14:03 · 承运索引还在查':before?'14:05 · 本批结束':'14:10 起 · 新主笔接手'
    const docs=waiting?
      fileRow('甲 · 厂内','备货簿已查，原单在甲的窗口里。')+fileRow('乙 · 仓库','出库簿已查，原单在乙的窗口里。')+fileRow('丙 · 承运方','按厂名查索引，等工具返回。',true):
      fileRow('备货',s.stock?memo.stock:'手头没有原单。',!s.stock)+
      fileRow('出库',s.load?memo.load:'手头没有原单。',!s.load)+
      fileRow('运输',s.receipt?receipt(s):'按厂名检索报错，未取得签收单。',!s.receipt)+
      (s.paper?fileRow('补查',memo.paper):'')
    const current=`<div class="rs-head"><b>${phase}</b><span>已发起 ${s.calls} 次查询</span></div>
      <div class="rs-filelist">${fileRow('委托',waiting||s.plan?subtask:'未取回。查档前要确认调查对象。',!(waiting||s.plan))}${docs}</div>`
    const backup=`<div class="rs-choices rs-two">${field('saved','本轮如何留底',saved,s.saved)}${field('carrier','这次查哪套档',carriers,s.carrier)}</div>`
    if(waiting)return `${current}${backup}
      <p class="rs-small">两套档案前半段相同。留底在本批结束时执行。工具查几次就记几次，失败也算。</p>
      ${bar(act('early','用前两份先派下一轮'),main('collect','等第三路交回'))}${reply(s,'follow')}`
    if(before)return `${current}<p>交接前的选择是“${saved[s.saved]}”，本轮用${carriers[s.carrier]}。原班即将结束。</p>
      ${bar(main('handoff','关闭旧窗口，让新主笔接手'))}${reply(s,'follow')}`
    const look=s.plan?bar(...[
      ['stock','重查备货簿'],['load','重查出库簿'],['index','重试承运索引'],['receipt','按运单号直查'],['paper','读行业简讯']
    ].filter(([k])=>!s[k]).map(([k,label])=>act(k,label))):bar(main('task','回去重读委托'))
    const review=s.plan?`<div class="rs-choices rs-two">${field('word','稿子怎样写',word,s.word)}${field('cite','把哪条引在原因旁',cite,s.cite)}</div>${bar(main('check','逐句核对稿件'))}`:''
    const feedback=reply(s,'follow')
    return `${current}<p class="rs-small">${carriers[s.carrier]}。交接记录留给读者回看，新主笔只能使用上方所列材料。调到新材料后重写，查询报错保留草稿。</p>
      ${look}${s.last==='check'?'':feedback}${review}${s.last==='check'?feedback:''}`
  }

  // Duplicate titles are a deliberate distractor. The identity rule is the
  // show's contract, not a general rule for bibliographic catalogues.
  const entries={
    e:[['秋雨记','W17'],['白榆','P21'],['旧站台','T08']],
    w:[['白榆','P12'],['听雨','W17'],['沿江行','S84']]
  }
  const sides={e:'东社',w:'西社'}
  const settlements={stay:'五格够用',more:'再借一格',hold:'先不定'}
  const amendments={name:'西 2 改书名为《秋雨记》',errata:'西 2 的原著号更正为 W71',alias:'西 1 改书名为《榆树》'}
  const fairInit=()=>({...blank(),e:false,w:false,pair:{e:null,w:null},base:false,trial:'',decision:''})
  const item=(s,k,i)=>{
    const [title,id]=entries[k][i]
    const changed=k==='w',fix=changed&&i===1&&s.trial==='errata'
    const rename=changed&&((i===1&&s.trial==='name')||(i===0&&s.trial==='alias'))
    return {no:sides[k][0]+' '+(i+1),title:rename?(i?'秋雨记':'榆树'):title,id:fix?'W71':id}
  }
  const reference=(t,show)=>t.no+'《'+t.title+'》'+(show?' '+t.id:'')
  const marked=(s,k)=>s.pair[k]===null?null:item(s,k,s.pair[k])
  const pickText=s=>['e','w'].map(k=>marked(s,k)?reference(marked(s,k),s[k]):sides[k]+'未圈').join('，')
  function fairAct(s,key){
    s.decision=''
    const [action,k,i]=key.split('-')
    if(action==='ledger'){
      s[k]=true
      msg(s,`${sides[k]}交来登记簿。`,'编号来自同一套作品登记库。圈过的位置仍保留，请按新资料判断。',false)
      return
    }
    if(action==='pick'){
      s.pair={...s.pair,[k]:s.pair[k]===Number(i)?null:Number(i)}
      return
    }
    if(action==='trial'){
      s.trial=k
      s.pair={e:null,w:null}
      msg(s,'按这份更正重排一次。',`${amendments[k]}。其余五项沿用初排的书目。重新圈出应合并的两项或全部分开。`,false)
      return
    }
    s.decision=k
    const east=marked(s,'e'),west=marked(s,'w')
    const have=s.e&&s.w,any=east||west,both=east&&west
    const count=have?new Set(['e','w'].flatMap(side=>entries[side].map((_,n)=>item(s,side,n).id))).size:null
    const right=k===(have?(count===5?'stay':'more'):'hold')
    const pair=have&&count===5?both&&east.id===west.id:!any
    const statement=`${s.trial?amendments[s.trial]:'原始申报'}。${pickText(s)}。你选了“${settlements[k]}”。`
    if(!have){
      const lack=s.e?'西社':s.w?'东社':'两社'
      const pending=!any?'':both?'这对书还不能认作同一部。':'只圈了一边，还缺另一边的对照。'
      msg(s,right?(any?'缓排有道理，圈出的关系还没证实。':'可以暂缓，调查还没结束。'):'目前定不了展位。',statement+`${lack}只交了译名。${pending}书名相同或不同，都不能单独确定作品身份。`)
      return
    }
    if(!right||!pair){
      const because=pair?(both?'这对原著号相同，合起来只占一格。再数数剩下几部。':'两边都没圈，按你的排法每项各占一格。再数一次。'):
        !any?'没有圈出跨社的对应项。请把两本登记簿逐号对读。':
        !both?'只有一边被圈，尚不能说明哪两条属于同一作品。':
        `${east.no} 是 ${east.id}，${west.no} 是 ${west.id}。这样会把两部不同的原著放进同一格。`
      msg(s,right?'展位判断可留，合并依据还得查。':pair?'圈法有据，展位判断还得算。':'展位和合并依据都要复核。',statement+because)
      return
    }
    const proof=count===5?`${east.no} 与 ${west.no} 同为 ${east.id}，六项合成五部。`:'两本登记簿的六个原著号都不同，五格少了一格。'
    const change=!s.trial?'现在挑一份足以改变租借决定的更正，重新排一次。':
      count===5?'更名后仍是同一组原著号，租借决定没有翻转。再换一份更正试试。':'西 2 与东 1 不再共用原著号，原来的合并失效。'
    msg(s,!s.trial?'初排成立。':count===5?'排对了，但决定没变。':'需要多借一格了。',statement+proof+change)
    s.base=true
    if(!s.trial)s.initial=proof
  }
  function publisher(s,k){
    const shown=s[k]
    return `<div class="rs-list"><div class="rs-head"><b>${sides[k]}</b><span>${shown?'作品登记簿':'申报书目'}</span></div>
      ${entries[k].map((_,i)=>{
        const t=item(s,k,i),on=s.pair[k]===i
        return toggle('pick-'+k+'-'+i,`<span class="rs-rowid">${t.no}</span><span>《${t.title}》</span><span class="rs-isbn">${shown?t.id:'未附号'}</span><span class="rs-pick">${on?'已圈':'圈出'}</span>`,on)
      }).join('')}
      ${shown?'<div class="rs-received">逐目附号 · 3 项</div>':act('ledger-'+k,'向'+sides[k]+'调登记簿','class="ft-text"')}</div>`
  }
  function fairView(s){
    const chips=s.base?`<div class="rs-amend">
      <b>哪一份更正能改变借展位的决定？</b>
      <p>初排留底　${s.initial}每份更正都单独作用于最初六项，互不叠加。</p>
      ${bar(...Object.entries(amendments).map(([k,t])=>toggle('trial-'+k,t,s.trial===k)))}
      ${s.last?.startsWith('trial-')?reply(s,'fair'):''}</div>`:''
    const feedback=reply(s,'fair')
    return `${chips}<div class="rs-shelves">${publisher(s,'e')}${publisher(s,'w')}</div>
      ${s.last?.startsWith('ledger-')?feedback:''}
      <p>一社圈一行表示合并，同一行再点就取消。没有可合并的就两边都不圈。</p>
      <div class="rs-marked">${pickText(s)}</div>
      ${bar(...Object.entries(settlements).map(([k,label])=>toggle('review-'+k,label,s.decision===k)))}
      ${s.last?.startsWith('review-')?feedback:''}`
  }

  const units={
    pack:{start:packetInit,draw:packetView,apply:packetAct,past:'对照历次交稿',reset:'重分三卷'},
    follow:{start:followInit,draw:followView,apply:followAct,past:'回看这次追查',reset:'回到 14:03'},
    fair:{start:fairInit,draw:fairView,apply:fairAct,past:'翻看排展记录',reset:'重拿两社书目'}
  }
  const body=(u,s,canUndo)=>u.draw(s)+back(s,u,canUndo)
  const bench=id=>`<div class="rs-desk" data-rs-unit="${id}"><div class="rs-live" role="status" aria-atomic="true"></div><div class="rs-content">${body(units[id],units[id].start(),false)}</div></div>`
  function render(){
    return `<section id="experiment">
      <h2>三个人都查完了，主笔能核实几家厂？</h2>
      <p class="ft-intro">三家车厂这一季少收了多少箱车用芯片？甲、乙、丙各拿到一卷材料。你是主笔，要列出青岑、柳湾、桐口在 2025 年第一季度各自应到、实到的箱数，还得让读者查到每一行原单。</p>
      <p><b>先照原样收一次稿。</b>三卷共十二页，开始时你的上下文只剩六页空位。往下估一个数，就能把三份交稿摊开。</p>
      ${bench('pack')}
      <p class="ft-note">厂名、单据与页数都是虚构的。这里用整页演示上下文的取舍，真实模型的 Token 用量和截断方式要另测。所有推演都在本页完成。</p>
      <h3>省掉哪几页，日后还能查回去？</h3>
      <p>研究员可以把检索中的岔路留在自己的窗口里。主笔需要足够短的结果，好把三份数字并排看，又得能追到原单。试把同一个人的“口述”改成“附档”，两个版本占的页数相同。再把分工改成三人同查一个问题，看扩大窗口能救回什么。</p>
      <p>Anthropic 在 2025 年 6 月的文章里举过一个真例子。只说“研究半导体短缺”，一个子 Agent 去查 2021 年汽车芯片危机，另外两个重复追查 2025 年供应链。本页把这个岔路缩到三个厂。若能重派，我会给甲这样一份委托。</p>
      <blockquote class="rs-brief">甲只核青岑厂 2025 年第一季度的车用芯片。先查收货目录，再以季度原单为准。每厂交一行应到和实到箱数，附原单编号。不要用行业报道推算另外两家。</blockquote>
      <p>这句话把目标、交稿格式、工具与来源、分工边界都说清了。路径仍能临时改。先宽查目录，看到批号再缩窄。一开始就给定长串关键词，反倒可能错过另一种叫法。只存在内部系统的记录，换十个公开搜索词也找不到。</p>
      ${image(0,1440,'左边要求列出至少一百家美国 Agent 公司。右边主 Agent 连着记忆、引用模块和三个各自循环搜索的子 Agent。','左侧的题要求列出至少 100 家在 2025 年从事 AI Agent 的美国公司，还要附产品等字段。右边的主 Agent 能搜索、调用 MCP 工具、读写记忆、派研究员和交稿。三个小环各自筛材料。')}
      <p>原文把这种搜索看成压缩。一次按相似度取回固定文段，难以追问刚发现的批号。多步搜索可以跟着线索改道，一名 Agent 也能做到。另开窗口的收益要从独立覆盖了哪些材料、最后少丢了哪些限制来判断。</p>
      ${links(ref('s2-1','为什么分开搜索'),ref('s2-3','半导体例与八条实践'),ref('s2-5','附录 · 产物另存'),link('learn/0/1/sec-1-5','全景 · 研究怎么分工'))}
    </section>
    <section id="rs-follow">
      <h2>第三路报错了，谁还记得那张出库单？</h2>
      <p>换一份独立委托，追查青岑的 F6 批货。仓库能按批号查出库，承运方有两种查法。按厂名先查索引，或凭运单号直接取件。行业简讯谁都能读。</p>
      <p>这一班按原文当时的办法，等整批结束才做下一轮决定。旧窗口在交接时关闭。先选要给下位主笔留什么，再处理迟迟没回的第三路。</p>
      ${bench('follow')}
      <h3>有一条引用，能证明整句话吗？</h3>
      <p>引用代理（CitationAgent）接手的是已经写好的报告和研究中收集的文档。它能定位段落，不能让一份只写日期的单据忽然有了原因。回到上面，换一套承运档案，再试着给原来那句话找出处。</p>
      ${image(1,2560,'研究开始先保存计划。两名子 Agent 各自检索，主笔收齐后汇总并判断是否再查。退出研究循环后，报告才进入引用定位，随后保存和返回。','先看上方的 save plan，再看中部的 More research needed?。图示两名研究员，上一张画三个，人数可变。右下处理引用和交还报告的箭头都朝向 System。处理次序按原文第 66 行的说明读，不凭箭头推断内部调用接口。')}
      <p>图注说当时超过 20 万 Token 会截断，所以主笔先把计划存进 Memory。附录另谈长任务如何把已完成的阶段写成摘要、交给新窗口，以及让子 Agent 直接存放报告、代码和图表，交回短引用。存了题目，仍可能没存调查结果。只留下一个文件名，也得确认下一班确实能读到。</p>
      <p>当时的主笔等一批子 Agent 全部结束，途中不能调转某一路，子 Agent 也不能彼此指挥。如果改成谁先回来就先处理，还得约定迟到的结果属哪一版，重新查到的记录如何合并，一路报错时其他结论还能否采用。文章把这个方向留给以后。</p>
      <p>实际运行中，团队用检查点和重试来续跑，也把工具错误告诉模型，让它另选路线。他们追踪决策和调用关系来区分选错工具、找错来源与服务中断，说明没有监看单段对话正文。发新版时让新旧版本共存，逐步切走流量，给在途工作留出路。</p>
      ${links(ref('s2-2','流程与角色'),ref('s2-5','生产故障与交接'),link('learn/2/2/sec-2-4','工程 · 压缩前做交接测试'))}
    </section>
    <section id="rs-reading">
      <h2>90.2%、90% 和 15 倍，分别在比什么？</h2>
      <p>假如有人用这三个数替三家厂承诺“多花一点就能快九成，还能查得更准”，先逐项找对照。</p>
      <dl class="rs-numbers">
        <dt>90.2%<small>内部评测</small></dt><dd>Claude Opus 4 做主笔、Sonnet 4 分查，表现相对单个 Opus 4 提高 90.2%。典型题要找齐标普 500 信息技术板块各公司的董事。文章没给绝对分、题量或等预算对照，不能说成功率增加了 90.2 个百分点。</dd>
        <dt>最高 90%<small>复杂题耗时</small></dt><dd>相对早期串行搜索，主笔同时派出 3 到 5 个子 Agent，每个又并行调用至少 3 个工具。两层一起改，部分复杂查询用时最多缩短九成。普通任务的中位数未给出。</dd>
        <dt>约 15 倍<small>Token 用量</small></dt><dd>普通聊天当作一份，单 Agent 约用四份，多 Agent 约十五份。这是实际使用中的估计。没有同一批题对应的费用和成绩，不能相除来算一元钱买到多少提升。</dd>
      </dl>
      <p>另有一组来自 BrowseComp。单看 Token 用量能解释表现方差的 80%，再加工具调用次数和模型选择，三者合计解释 95%。这组相关性无法预测多给一倍 Token 会多得几分。作者还观察到，换 Sonnet 4 带来的提升超过把 Sonnet 3.7 的 Token 预算翻倍。</p>
      <h3>如果要给自己的团队试一次</h3>
      <p>把同一批题交给单个 Agent、能并发查账的单个 Agent、独立开窗的研究小组。固定资料快照、模型和预算上限。把“找齐三厂数字”和“解释一笔延误”分开记录。逐题看多找到了哪些原件，是否漏掉限制，有多少重复查询，连补查与核稿共花了多久、多少费用。</p>
      <p>原型曾为简单问题派出 50 个子 Agent。团队给简单事实题的起点是一个 Agent 调工具 3 到 10 次，直接比较用 2 到 4 名研究员、每人 10 到 15 次，复杂研究可能超过 10 人。它们是当时的经验。团队在 Console 里用相同工具和提示试跑，在每次工具返回后重新判断下一步。另一次让测试 Agent 反复试用并改写工具说明，后来的任务耗时降了 40%。这个数字只对应那次工具改写。</p>
      <p>他们从约 20 条真实用法的代表题起步。早期的大变化容易看出来。文中 30% 到 80% 是举例。后来用同一次模型评审，按事实、引文、覆盖、来源质量和工具效率给 0 到 1 的分数和通过判断。在他们的比较里，这样更贴近人工判断。偏好搜索排名靠前的内容农场、冷落学术 PDF 和专业博客，仍是人试出来的。</p>
      <p>查账可以先看最终数字、原单和出处，再沿轨迹找漏查原因。若 Agent 还要改库存，就得验证改完的库存，必要时检查关键中间状态。不同查法都能给出完整证据，评审不用限定人人按同一顺序翻页。</p>
      ${image(2,2071,'Clio 把 Research 的用途按相近主题聚在一起，图中能看到软件开发、专业内容、商业增长和学术研究等标签。','Clio 用例图。原文图注列出专业软件系统 10%、专业与技术内容 8%、商业增长和创收 8%、学术教育 7%、人物地点或组织核验 5%。百分比来自图注，不能按色点数换算。这张图描述的是当时用 Research 做什么，没有比较哪种架构效果更好。')}
      <h3>一年多后，Anthropic 为什么又建议把人手收回来？</h3>
      <p>2026 年 10 月，Anthropic 仍把独立研究列为分工的理由。但一位顾客连着改了几次要求，主笔需要掌握同一份承诺。每转一道都重新压缩，容易漏话。这时可以把领域知识做成按需加载的 Skill，把查账变成一组工具，让同一个 Agent 决定怎样答复。</p>
      <p>合回去也会出错。文章的客服试验里，主 Agent 自己查完订单就回答，漏问了配送日期。12 月另一篇的客服基准则发现，强制把查证交给专家，比提供专家供选用平均每单多花约 55%，主 Agent 常又查了一遍。我的取舍是先找出漏掉的那句依据。只有独立窗口确实能补齐它、合稿仍能核清，才值得再分一路。</p>
      ${links(ref('s3-1','逐项核对原文数据'),ref('s2-4','评测的五个问题'),ref('s6','内部评测还缺什么'),link('source/Anth-22/s2','并回主循环的反例'),link('source/Anth-21/s3','强制委派的代价'),link('learn/1/2/sec-2-3','产品 · 何时值得深查'),link('learn/2/4/sec-4-2','工程 · 另算交付时间'))}
    </section>
    <section id="rs-fair">
      <h2>两社各报三本书，五个展位够吗？</h2>
      <p class="ft-intro">书展按原著分配展位，每部原著一格，不同中译本放在一起。一家出版社内部已经去重，跨社可能重合。场地有五格，多借一格要付租金。</p>
      <p>两位研究员各带回一家出版社的书目。两社使用同一个登记库，原著号相同才算同一部。你可以向任一方补查。先把应当合并的两条圈出来，再决定是否多借一格。证据不够也可以先搁下。</p>
      ${bench('fair')}
      <p class="ft-note">书名、登记号和更正单都是练习资料。没有实际借展或付费。</p>
      <p>把这道题带回自己的项目。单独拿走一份交稿，看看能否查回原件。再把两份交稿放在一起，找出只有同时读过它们才答得出的问题。那一部分判断要留给能看到两边依据的人。</p>
      ${links(link('source/Anth-02/experiment','换一种交稿方式'),ref('s9-2','复读 · 重新判断何时分工'),link('learn/2/4/sec-4-1','工程 · 独立验证的边界'))}
    </section>`
  }

  function mount(host){
    for(const zone of host.querySelectorAll('[data-rs-unit]')){
      const u=units[zone.dataset.rsUnit],root=zone.querySelector('.rs-content')
      const live=zone.querySelector('.rs-live'),history=[]
      let state=u.start()
      function handle(event){
        const changing=event.type==='change'
        const el=event.target.closest(changing?'select[data-rs]':'button[data-rs]')
        if(!el||el.disabled||!root.contains(el))return
        const k=el.dataset.rs,restore=k==='undo'||k==='reset'
        const expanded=[...root.querySelectorAll('details[open]')].map(d=>d.dataset.rsDetails)
        let target=k,say=''
        if(k==='reset'){
          state=u.start();history.length=0
          say='本段已重置，清空本段记录。'
        }else if(k==='undo'){
          if(!history.length)return
          const prior=history.pop()
          state=prior.state;target=prior.k
          for(const name of prior.expanded)if(!root.querySelector(`details[data-rs-details="${name}"]`))expanded.push(name)
          say='已退回一步。'+(state.reply?.[0]||'')
        }else{
          if(changing&&(el.selectedIndex<0||state[k]===el.value))return
          history.push({state,k,expanded})
          state={...state,last:k,reply:null}
          u.apply(state,k,el.value)
          if(k.startsWith('pick-'))say=pickText(state)
          if(changing)say='已选“'+el.selectedOptions[0].textContent+'”。'+(u===units.pack?'重新估数后再查交稿。':'')
        }
        featurePages.redraw(root,body(u,state,history.length>0),el)
        if(k!=='reset')for(const d of root.querySelectorAll('details'))if(expanded.includes(d.dataset.rsDetails))d.open=true
        const first=root.querySelector('button[data-rs]:not(:disabled),select[data-rs]')
        const result=!restore&&!changing&&root.querySelector('.rs-note strong')
        const control=(k==='reset'?first:result||root.querySelector(`[data-rs="${target}"]:not(:disabled)`))||first
        live.textContent=say
        if(control!==host.ownerDocument.activeElement)control.focus({preventScroll:true})
        const rect=control.getBoundingClientRect()
        if(result||rect.top<108||rect.bottom>window.innerHeight-30)control.scrollIntoView({block:'center',inline:'nearest'})
      }
      zone.addEventListener('click',handle)
      zone.addEventListener('change',handle)
    }
  }
  window.studyFeatures['Anth-02']={title:'三份调查合成一稿，原单还找得到吗？',menu,render,mount}
})()
