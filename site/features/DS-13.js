;(()=>{
  'use strict'
  const menu=[['experiment','二十格断电试验'],['pg13-repeat','为什么又见到 m1'],['pg13-address','一条回问的去向'],['pg13-release','要接入新来源'],['pg13-island','给海岛学校送书']]
  const attr=k=>'data-pg13="'+k+'"'
  const btn=(k,label,cls='',props='')=>`<button type="button" ${attr(k)} class="${cls}" ${props}>${label}</button>`
  const bar=(...els)=>'<div class="ft-actions pg13-actions">'+els.join('')+'</div>'
  const fold=(key,label,body)=>`<details data-pg13-fold="${key}"><summary>${label}</summary>${body}</details>`
  const field=(key,label,opts,current)=>`<label class="pg13-field"><span>${label}</span><select name="pg13-${key}" ${attr(key)}>
    ${Object.entries(opts).map(([v,t])=>`<option value="${v}"${String(current)===v?' selected':''}>${t}</option>`).join('')}</select></label>`
  const link=(to,label)=>`<a href="#${to}">${label}</a>`
  const here=(id,label)=>link('source/DS-13/'+id,label)
  const raw=(loc,label)=>`<a href="https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/008-cookbook.md#L${loc}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`
  const refs=(...els)=>'<p class="ft-source pg13-links">'+els.join(' ')+'</p>'
  const init=()=>({log:[],note:null})
  const post=(s,context,head,body)=>{
    s.note={head,body}
    s.log.unshift({context,head,body})
  }
  const note=(s,id)=>s.note?`<div class="pg13-note"><strong tabindex="-1" data-pg13-result aria-describedby="pg13-why-${id}">${s.note.head}</strong><div id="pg13-why-${id}">${s.note.body}</div></div>`:''
  const rows=(list)=>'<dl class="pg13-pairs">'+list.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')+'</dl>'
  const places=Array.from({length:20},(_,i)=>i+1)
  const points={0:'逐条处理前',...Object.fromEntries(places.map(i=>[i,i===20?'第 20 条后未存游标':'第 '+i+' 条后'])),21:'游标写好后'}
  const methods={skip:'逐条检查，坏行计数',keep:'再留一个补查位置',strict:'整页一起检查'}
  const keys={same:'沿用原消息号',fresh:'重读时都换号'}
  const guesses={under:'不到 20 行',equal:'正好 20 行',over:'超过 20 行'}
  const desk=()=>({...init(),cut:10,method:'skip',key:'same',vote:'',fixed:false,empty:false,patched:false,fails:0})
  const caseName=s=>s.method==='strict'?methods.strict:
    [points[s.cut]+'断电',methods[s.method],s.cut===21?'':keys[s.key]].filter(Boolean).join(' · ')

  // Position, event ID and row count are deliberately separate. The page
  // contains no self-authored or out-of-scope messages in this experiment.
  function inventory(s){
    const strict=s.method==='strict'
    const first=strict?0:Math.min(s.cut,20)
    const committed=!strict&&s.cut===21
    const replay=!!s.vote&&!committed
    const list=places.map(i=>{
      const malformed=i===4
      const before=!malformed&&i<=first
      const after=strict?s.fixed:replay&&!malformed
      const tag='m'+i
      const next=after&&s.key==='fresh'&&!strict?'r'+i:tag
      const ids=new Set()
      if(before)ids.add(tag)
      if(after)ids.add(next)
      if(malformed&&s.patched)ids.add(tag)
      const kind=malformed&&s.patched?'patch':before&&after?(next===tag?'again':'pair'):
        before?'old':after?'new':strict&&!s.fixed?'gate':malformed&&(replay||first>=4)?(s.method==='keep'?'held':'hole'):'wait'
      return {i,kind,before,after,ids:[...ids],next:after?next:''}
    })
    const count=k=>list.filter(x=>x.kind===k).length
    return {list,first,committed,replay,
      total:list.reduce((sum,x)=>sum+x.ids.length,0),covered:list.filter(x=>x.ids.length).length,
      prior:list.filter(x=>x.before).length,added:list.filter(x=>x.after&&!x.before).length,
      doubles:count('pair'),duplicates:count('again'),cursor:committed||s.vote||strict&&s.fixed?20:0}
  }
  const labels={wait:'待检',old:'原存',again:'重复',pair:'两行',new:'新增',hole:'跳过',held:'待补',patch:'补入',gate:'未进'}
  function chart(s,r){
    const strict=s.method==='strict'
    const brief=strict?(s.fixed?'取回的整页都已接收。':'先验整页，再逐条接收。'):
      (s.vote?'重启后取回 '+(r.committed?'0':'20')+' 项'+(s.patched?'，另补一项':''):'已取回 20 项，处理过 '+r.first+' 项')
    const edge=strict?(s.fixed?'第 4 条已修好':'整页核验'):s.cut===21?'游标写好后断电':s.cut===0?'第一条前断电':'断在第 '+s.cut+' 条后'
    let key=''
    if(strict)key=s.fixed?'整页这次通过了检查。':'“未进”表示还没有逐条接收。'
    else if(s.vote){
      key=[r.duplicates?'已识别为重复的消息只存一次。':'',r.doubles?'“两行”表示同一条消息占了两行。':'',
        r.committed?'已经写过游标。重启没有取回这一页。':r.added?'新增指重启时第一次存下。':'',
        s.patched?'“补入”来自单独回查。':s.method==='keep'?'“待补”只记位置，不计入库。':''].join('')
    }else key=(s.cut>0&&s.cut<=20?'双下划线标出断电前处理的最后一条。':'')+'“原存”是断电前已经写进库的行。'
    return `<figure class="pg13-board">
      <div class="pg13-top"><b>${edge}</b><span>${brief}</span></div>
      <ol class="pg13-slots" aria-label="按队列位置看每条消息的去向">${r.list.map(x=>
        `<li data-slot="${x.i}" class="pg13-${x.kind}${!strict&&s.cut===x.i?' pg13-edge':''}"><span>${String(x.i).padStart(2,'0')}</span><b>${labels[x.kind]}</b></li>`).join('')}</ol>
      <div class="pg13-counts" aria-label="接收库的当前状态"><div>保存的游标<b data-pg13-cursor>${r.cursor}</b></div><div>库内行数<b data-pg13-total>${r.total}</b></div><div>不同消息<b data-pg13-covered>${r.covered}</b></div></div>
      <figcaption>${key} “不同消息”按本次已知的来源位置核对。换号后若只看库里有几行，就看不出哪些内容是重读的。</figcaption>
    </figure>`
  }
  function pageReport(s,r){
    if(s.method==='strict'){
      if(s.fixed)return '这轮报 ready，取回 20 项，读不出 0 项。连续失败归零。'
      return s.fails?('连续失败 '+s.fails+' 次。'+(s.fails>=3?'已报 error · pollFailures。':'还没有上报 pollFailures。')):'尚未试读。'
    }
    if(!s.vote)return r.committed?'练习设定此时也已报 ready，取回 20 项，读不出 1 项。':'断电时这一轮还没有发出健康报告。'
    return (s.empty||r.committed?'最近一轮报 ready，取回 0 项，读不出 0 项。':'重启这轮报 ready，取回 20 项，读不出 1 项。')+
      (s.patched?'另补 1 条，原报告不改。':'')
  }
  function compareIDs(s,r){
    return fold('ids','逐条对照两次接收的编号',`<p>m 是原号，r 是故意另编的号。横线表示这一次没有相应编号。按位置核对同一条消息。</p>
      <div class="pg13-lines"><b>位置</b><b>原存</b><b>重读</b><b>现有</b></div>`+
      r.list.map(x=>`<div class="pg13-lines"><span>${x.i}</span><span>${x.before?'m'+x.i:'—'}</span><span>${x.next||'—'}</span><span>${x.ids.join('、')||'—'}${s.patched&&x.i===4?'（补）':''}</span></div>`).join(''))
  }
  function paintDesk(s){
    const r=inventory(s),strict=s.method==='strict'
    const form=field('method','怎么验这一页',methods,s.method)+(!strict?field('cut','断电时刻',points,s.cut)+
      (!r.committed?field('key','下一次取回时',keys,s.key):''):'')
    let ops=''
    if(strict)ops=s.fixed?bar(btn('again','从修好前重新试')):`<p>假设把每一行都列为整页的必验项。这次先验完再接收，不设断点。第几轮需要找人？</p>
      ${bar(btn('fail',s.fails?'再拉一次':'试读这一页','ft-primary'),s.fails?btn('repair','补齐字段再试'):'')}`
    else if(!s.vote)ops=`<p class="pg13-prompt">重启后再拉一次，库里一共有几行？</p>${bar(...Object.entries(guesses).map(([k,v])=>btn('vote-'+k,v)))}`
    else ops=bar(!s.empty?btn('empty','再拉下一页'):'',!s.patched?btn('patch','凭留底补第 4 条'):'',btn('again','回到这个断点'))
    return `<div class="pg13-form">${form}</div>${chart(s,r)}
      <div class="pg13-report">${pageReport(s,r)}</div>${note(s,'desk')}${ops}${s.vote?compareIDs(s,r):''}`
  }
  function runDesk(s,k,v){
    if(['method','cut','key','again'].includes(k)){
      const base={cut:s.cut,key:s.key,method:s.method,log:s.log}
      if(k!=='again')base[k]=k==='cut'?Number(v):v
      Object.assign(s,desk(),base)
      return
    }
    if(k==='fail'){
      s.fails++
      post(s,caseName(s)+' · 第 '+s.fails+' 轮','第 4 条没过，整页都没进库。',
        '页内第 4 条缺正文。游标仍在 0。'+(s.fails>=3?'连续失败已达到三次，报告 pollFailures。':'这一轮失败，先等下次尝试。'))
      return
    }
    if(k==='repair'){
      const n=s.fails
      s.fixed=true
      s.fails=0
      post(s,caseName(s)+' · '+n+' 轮失败后补齐','二十条一起进库，游标写到 20。','这次连第 4 条也合格。前面的失败记录还在，连续失败数从头算。')
      return
    }
    if(k.startsWith('vote-')){
      s.vote=k.slice(5)
      const r=inventory(s)
      const right=s.vote===(r.total<20?'under':r.total===20?'equal':'over')
      const details=r.committed?'重启时游标已是 20。队列没有后续消息，本轮取回 0 项。':
        '重启从 0 之后再取 20 项。'+(r.prior?(
          r.doubles?'已存的 '+r.doubles+' 条换号后又写了一遍。':'原来存过的 '+r.duplicates+' 条按原号去重，没有再写。'):'断电前一条都没存。')+
        '首次存下 '+r.added+' 条。'
      const sum=r.prior+' ＋ '+r.added+' ＋ '+r.doubles+' ＝ '+r.total+' 行（原存、首次写入、换号重存）。'
      post(s,caseName(s)+' · 估计'+guesses[s.vote],(right?'判断相符。':'再数一遍。')+'库内 '+r.total+' 行，'+(r.doubles?'只':'')+'对应 '+r.covered+' 条消息。',
        details+sum+'第 4 条'+(s.method==='keep'?'只留了补查位置。':'只有不可读计数，没有进入接收库。')+
        (r.total===20?'一处重复和一处漏件刚好抵消。':''))
    }else if(k==='empty'){
      s.empty=true
      post(s,caseName(s)+' · 续读','从 20 之后取，返回空页。',
        (s.patched?'第 4 条另行补过，空页没有再补一次。':'第 4 条在保存的位置之前，这次没有读它。')+'这一轮的零条不可读只说这张空页。')
    }else if(k==='patch'){
      s.patched=s.method==='keep'
      const r=inventory(s)
      post(s,caseName(s)+' · 按留底补查',s.patched?'补回 m4，游标仍是 20。':'留底里找不到这条的位置。',
        s.patched?'按另存的位置，向原站取回已修好的那条。现在共有 '+r.total+' 行，覆盖 '+r.covered+' 条不同消息。'+(r.doubles?'原来的重存行仍在。':''):
          '读者能在题面看到第 4 条，原型的报告只给总数。单靠这份报告没法定点重取。要回原站另找线索，或从头试一次留位置的办法。')
    }
  }

  // Every branch starts with the same fixture. The second filtered row is
  // not asserted in the source's test, which only checks the return for m1.
  const fixture=()=>({...init(),bundle:'original',lead:'none',header:'present',expect:'',observed:null})
  const bundles={original:'原测试的三项',none:'不带旧页',single:'只带 m1'}
  const prefixes={none:'不插入',bad:'再加一条缺正文的',self:'助手自己的发言',other:'新消息 m3'}
  const replies={present:'写上下一位置',absent:'漏掉下一位置'}
  function packet(s){
    const tail=s.bundle==='original'?['m1','broken','m2']:s.bundle==='single'?['m1']:[]
    const first={bad:'缺正文',self:'自己',other:'m3'}[s.lead]
    const items=first?[first,...tail]:tail
    const next=s.header==='absent'?null:first?4:3
    const summary=(items.join(' → ')||'空列表')+' · '+(next?'next '+next:'缺 next')
    return {items,next,summary}
  }
  function paintFixture(s){
    const batch=packet(s)
    return `<div class="pg13-slip">
      <div class="pg13-rim"><b>第一次 · 从 0 之后取</b><span>返回的下一位置为 3</span></div>
      ${rows([['m1','存入。测试把它判作明确的请求候选。'],['broken','只给了编号，格式不完整。'],['m2','来自范围外的对话，记为 filtered，保留原因。']])}
      <div class="pg13-rim"><b>取回 3 · 不可读 1</b><span>保存游标 3</span></div></div>
      <p>手册第 398 行要看 <b>receive 第三次调用</b>的返回值是不是 duplicate。首轮调用过几次？按你给的第二页，这项检查还能过吗？</p>
      <p class="ft-note">每次从同一份首轮记录开始。可以故意把旧页混进新答复。插入的一项占新位置 4。m3 合格、来自 ops，之前没存过。</p>
      <div class="pg13-form">${field('bundle','答复里留哪些旧项',bundles,s.bundle)}${field('lead','最前面插入什么',prefixes,s.lead)}${field('header','页尾',replies,s.header)}</div>
      <div class="pg13-test"><b>请求 · 从 3 之后取</b><span>测试替身答　${batch.summary}</span></div>
      ${bar(btn('expect-yes','能过','',`aria-pressed="${s.expect==='yes'}"`),btn('expect-no','过不了','',`aria-pressed="${s.expect==='no'}"`))}
      ${note(s,'fixture')}
      ${s.observed?'<div class="pg13-slip">'+rows(s.observed)+'</div>':''}`
  }
  function runFixture(s,k,v){
    if(!k.startsWith('expect-')){
      s[k]=v
      s.note=null
      s.expect=''
      s.observed=null
      return
    }
    s.expect=k.slice(7)
    const {items,next,summary}=packet(s)
    const calls=[['第 1 次','m1 · stored'],['第 2 次','m2 · filtered']]
    let bad=0
    const visits=[]
    if(next)for(const item of items){
      if(item==='broken'||item==='缺正文'){bad++;visits.push(item==='broken'?'broken 读不出':'插入项缺正文，读不出');continue}
      if(item==='自己'){visits.push('自己的发言略过');continue}
      const answer={m1:'duplicate',m2:'测试未核对这次返回',m3:'stored'}[item]
      calls.push(['第 '+(calls.length+1)+' 次',item+' · '+answer])
      visits.push(item+' 进入接收函数')
    }
    const passes=calls[2]?.[1]==='m1 · duplicate'
    const match=(s.expect==='yes')===passes
    const head=(match?'判断相符。':'再核调用次序。')+
      (!next?'整页没通过校验，走不到这项检查。':!calls[2]?'没有第三次调用。':passes?'第三次返回 duplicate，检查通过。':'第三次存入了新消息，检查没过。')
    const why=!next?'第 94 行要求下一位置是整数。逐条处理还没开始，原游标仍是 3。':
      '第二轮取回 '+items.length+' 项，读不出 '+bad+' 项，游标写到 '+next+'。'+
      (visits.length?visits.join('，')+'。':'空页没有调用 receive。')+
      (!calls[2]?'首轮只有 m1 和 m2 进入接收函数。':passes?
        (s.bundle==='original'&&s.lead==='none'?'手册里的固定答复就是这样。':'答复与原例不同，第三次送进来的仍是 m1。'):
        (items.includes('m1')?'虽然 m1 随后也来了，第三次看到的却是 m3。':'第三次看到的是 m3。'))
    s.observed=calls
    post(s,summary+' · 猜'+(s.expect==='yes'?'能过':'过不了'),head,why)
  }

  // In this fictional source the manifest is authoritative. A gap is a
  // piece of evidence, never a zero-quantity order. Late repairs keep their
  // original revision and have no authority to overwrite a newer change.
  const island=()=>({...init(),stage:'absent',extra:false,late:false,selected:[],decision:'',last:'已存到位置 42。',reads:0})
  const orders=[
    {pos:41,school:'北校',rev:1,n:3},
    {pos:42,school:'南校',rev:1,n:2},
    {pos:43,school:'北校',rev:2,n:1},
    {pos:44,school:'北校',rev:3,n:4}
  ]
  const end=s=>s.extra?44:43
  const cursor=s=>s.stage==='absent'?42:end(s)
  const expected=s=>orders.filter(x=>x.pos<=end(s)).map(x=>x.pos===43&&s.stage!=='read'?
    {pos:43,gap:s.stage==='absent'?'尚未取回':'格式不全'}:x)
  const orderText=x=>x.gap||x.school+'第 '+x.rev+' 版 · '+x.n+' 箱'
  const decisions={hold:'先不定船',one:'排一艘',two:'排两艘'}
  const evidence=s=>expected(s).filter(x=>s.selected.includes(x.pos))
  const selectionText=s=>evidence(s).map(x=>x.pos+' '+orderText(x)).join('，')||'还没有圈选'
  function islandAnswer(s,k){
    s.decision=k
    const view=expected(s),picks=evidence(s)
    const missing=view.find(x=>x.gap)
    const relevant=view.filter(x=>!x.gap&&!view.some(y=>y.school===x.school&&y.rev>x.rev))
    const total=relevant.reduce((n,x)=>n+x.n,0)
    const choice=missing?'hold':total<=4?'one':'two'
    const decisionOK=k===choice
    const wanted=missing?[missing]:relevant
    const proofOK=wanted.length===picks.length&&wanted.every(a=>s.selected.includes(a.pos))
    const old=picks.find(x=>!x.gap&&view.some(y=>y.school===x.school&&y.rev>x.rev))
    const over=picks.filter(x=>!x.gap).reduce((n,x)=>n+x.n,0)
    let consequence='',why=''
    if(missing){
      consequence=decisionOK?'先不定船，还能补查。':
        '按这份意见会先排船，但清单里还有一项没有核清。'+(s.stage==='absent'?'它还没取回。':'取回过，却读不出内容。')
      why=proofOK?'圈出的就是这处缺口。'+(s.stage==='absent'?'下一页按哪一个位置取？':'要补这行，再往后翻一页有用吗？'):
        picks.some(x=>x.gap)?'你圈到了缺口。暂缓时只标出还没核清的那一行。':
        picks.length?'已读出的单子能说明箱数，缺的那项还要另标。':'没有圈选任何一行，请标出待查的位置。'
    }else{
      consequence=decisionOK?'船数合适。':k==='hold'?'每个位置都能核对，已经可以算箱数。':
        k==='one'?'这一艘最多装四箱，装不完。':'这次租多了。请核对每一校最后确认的数量。'
      why=proofOK?'你选的两行对应各校的最新版，合计 '+total+' 箱。'+(s.late?'第 2 版虽然更晚到，仍是旧数。':s.extra?'北校的第 3 版替换了早先补回的第 2 版。':'再来一份更正时，要换掉被改的那行。'):
        !picks.length?'请圈出计入箱数的订单。':old?
          '你圈了位置 '+old.pos+' 的旧数。圈出的数合计 '+over+' 箱，先按学校比版号。':
          '只凭你圈出的 '+over+' 箱，还没有把两校都算进去。'
    }
    const verdict=decisionOK&&proofOK?'这份调度意见有据。':decisionOK?'决定可以留，再核依据。':proofOK?'依据可以留，重算决定。':'决定和依据都要复查。'
    const snap='清单 41–'+end(s)+' · 游标 '+cursor(s)+'。当时看到 '+view.map(x=>x.pos+' '+orderText(x)).join('，')
    post(s,snap+'。'+decisions[k]+'。依据　'+selectionText(s),verdict,consequence+' '+why)
  }
  function runIsland(s,k){
    if(k.startsWith('order-')){
      const pos=Number(k.slice(6))
      s.selected=s.selected.includes(pos)?s.selected.filter(x=>x!==pos):[...s.selected,pos]
      s.decision=''
      s.note=null
      return
    }
    if(k.startsWith('rent-'))return islandAnswer(s,k.slice(5))
    const position=cursor(s)
    const wasMarked=s.selected.includes(43)
    let action='',why=''
    if(k==='clock'){
      action='按时间续取'
      s.last='晚于 08:00 的新项为 0。'
      why='这一批都登记在 08:00。这份答复没有检查这一分钟里的其余位置。位置游标仍是 '+position+'。'
    }else if(k==='later'){
      action='取位置 '+position+' 之后的页'
      if(s.stage==='absent'){
        s.stage='bad'
        s.last='取回 1 项，读不出 1 项。位置存到 43。'
        why='这一行缺必填字段。站里另留了允许补查的位置。'+(wasMarked?'43 的证据有变化，圈选已撤下。':'')
      }else{
        s.last='取回 0 项，读不出 0 项。位置仍为 '+position+'。'
        why=s.stage==='bad'?'空页没有再经过 43。':'这份回件只说位置 '+position+' 之后暂时没有新单。'
      }
    }else if(k==='fetch'){
      action='回查位置 43'
      s.late=s.extra
      s.stage='read'
      s.last='取回北校第 2 版，共 1 箱。位置游标仍为 '+position+'。'
      why='原站补好了字段。记录仍是 08:00 的第 2 版。'+(wasMarked?'先前圈的是缺口，已撤下这一圈。':'')
    }else if(k==='extra'){
      action='接入追加的改数单'
      s.extra=true
      s.last='清单延至 44。北校第 3 版，共 4 箱。位置存到 44。'
      why='登记时间也是 08:00。'+(s.selected.length?'先前的圈选保留。':'')+'请按这份新清单复核。'
    }
    if(k==='fetch'||k==='later'&&position===42)s.selected=s.selected.filter(x=>x!==43)
    s.decision=''
    s.reads++
    post(s,'第 '+s.reads+' 次查收 · '+action,s.last,why)
  }
  function paintIsland(s){
    const shipment=expected(s).map(x=>btn('order-'+x.pos,
      `<span>${s.selected.includes(x.pos)?'✓ ':''}${x.pos}</span><span>${orderText(x)}</span>`,
      'pg13-order'+(x.gap?' pg13-gap':''),`aria-pressed="${s.selected.includes(x.pos)}"`)).join('')
    const picks=evidence(s)
    const amount=picks.reduce((n,x)=>n+(x.n||0),0)
    return `<div class="pg13-rim"><b>08:00 · 上游清单 41–${end(s)}</b><span>已存位置 ${cursor(s)}</span></div>
      ${s.note&&!s.decision?'':'<p class="pg13-receive">最近一次查收　'+s.last+'</p>'}
      ${bar(btn('clock','取 08:00 之后的单'),btn('later','取位置 '+cursor(s)+' 之后的单'),
        s.stage==='bad'?btn('fetch','凭留底回查 43'):'',s.stage!=='absent'&&!s.extra?btn('extra','接一张追加的改数单'):'')}
      ${!s.decision?note(s,'island'):''}
      <p class="pg13-prompt">点清单圈出依据。暂缓时只圈没核清的行，排船时只圈要装的数。</p>
      <div class="pg13-orders" role="group" aria-label="上游清单，每行的登记时间都是 08:00">${shipment}</div>
      <div class="pg13-picked">已圈 ${picks.length} 行${picks.length?' · '+(picks.some(x=>x.gap)?'包含未核项':'按所圈数字相加为 '+amount+' 箱'):''}</div>
      ${bar(...Object.entries(decisions).map(([k,t])=>btn('rent-'+k,t,'',`aria-pressed="${s.decision===k}"`)))}
      ${s.decision?note(s,'island'):''}`
  }

  const units={
    desk:[desk,paintDesk,runDesk,'重开二十格','每次试读'],
    fixture:[fixture,paintFixture,runFixture,'重看首轮','第二次请求的不同答复'],
    island:[island,paintIsland,runIsland,'重新排船','当时的清单和判断']
  }
  function area(id,s,undo){
    const [,paint,,clear,label]=units[id]
    const log=s.log.length?fold('log-'+id,label+' · '+s.log.length,
      '<ol class="pg13-notes">'+s.log.map(x=>`<li><div>${x.context}</div><b>${x.head}</b> ${x.body}</li>`).join('')+'</ol>'):''
    return paint(s)+log+`<div class="pg13-bottom">${btn(id+'-undo','退一步','ft-text',undo?'':'disabled')}${btn(id+'-reset',clear,'ft-reset')}</div>`
  }
  const unit=id=>`<div class="ft-plate pg13-unit" data-pg13-unit="${id}"><div class="pg13-live" role="status" aria-atomic="true"></div>
    <div data-pg13-body>${area(id,units[id][0](),false)}</div></div>`
  function render(){
    return `<section id="experiment">
      <h2>一页二十条，断电重启后库里有几行？</h2>
      <p class="ft-intro">消息队列按位置交出第 1 到 20 条，页尾写着下一位置 20。第 4 条缺正文，其余都合格，都在接收范围内。先从第 10 条处理完就断电的现场看起。</p>
      <p>下次从哪里接着取，要看保存的游标。先看已经存了什么，估一次重启后的行数。再把断点移到第 1 条后，试试给重读的消息重新编号。</p>
      ${unit('desk')}
      <p class="ft-note">这是按原型第 300–316 行改编的二十条练习。队列保留原页，没有新增。位置和条数恰好同为 20。改条件会从头另试，保留对照。这里只在本页推演。</p>
      <p>DeepSeek 的接入指南为研究原型虚构了一个叫 <code>hookq</code> 的队列工具。它按位置从旧到新取消息。这里从空库和位置 0 开始，假设没有助手自己的消息。能解析的逐条交给引擎。整页走完，才把返回的下一位置存成游标。最后一条交完和游标写好，是两个时刻。</p>
      <p>原型按队列给的消息号去重。遇到坏行，只把不可读数加一。练习另外试了两种改法，重读整页时换号，以及预先校验整页。另一种改法只在获准时留一张补查单，记下来源、位置和原因。这里还假设原站能按位置提供修好的那一条，补查用原号。没有这些条件，光看计数找不回正文。</p>
      ${refs(raw('300-L326','原件 · 从取页到写游标'),here('s2-11','轮询顺序图'),here('s6','断电后还得满足什么'))}
    </section>
    <section id="pg13-repeat">
      <h2>游标明明到了 3，测试怎么又见到 m1？</h2>
      <p>原文第 388–400 行只用三项测接收。它把 <code>ops</code> 设成只收点名，名单里有 Alice。首项是名单内的人点名，末项来自另一个对话。看第一轮的断言，再替测试程序回答第二次请求。</p>
      ${unit('fixture')}
      <p>原测试用临时数据库和替身端口。第 383–390 行把取页命令换成一个函数，里面写死了三项和位置 3。第二轮的断言能检查引擎会不会把旧编号识别成重复，没检查队列会不会按位置翻页。把旧页拆开、另插一项或漏掉下一位置，都是本页追加的对照。</p>
      <h3>有一项读不出，为什么还能报 ready？</h3>
      <p>第 94 行先看整页结构，允许列表里装着还没检查的东西。第 307–308 行才逐项检查。只给编号的那项进不了接收函数。范围外的 m2 却进了，落下过滤原因，不建讨论串。两条都没变成新任务，留下的证据截然不同。</p>
      <p>第 286 行的 <code>ready</code> 说明这轮取页和处理正常返回。取回数按列表长度算，包括坏行、自己的消息和被过滤的项。这个实验里的接收报告也不统计有多少工单办完。</p>
      <p>若整轮抛错，示例累计连续失败。只要没有收到停止信号，连续失败三次就报告 <code>pollFailures</code>，成功一轮就清零。默认每轮结束后等 30 秒，可设 10 到 3,600 秒。首次失败到第三次之间只隔两次等待，还要加处理时间。运维巡检另有周期。</p>
      ${refs(raw('361-L411','原件 · 测试替身与断言'),raw('273-L296','原件 · 健康报告'),here('s3-1','逐条核对参数'),link('learn/1/8/sec-8-2','产品 · 何时能说没有新增'))}
    </section>
    <section id="pg13-address">
      <h2>回的是 m6，为什么还要记住 m1？</h2>
      <p>给首轮的例子续一条。Alice 在 ops 对话里回复第一条 m1，写下“请改送南门”，这条回复编号 m6。她确实点名了助手。接入时有几件事要分别记。</p>
      <div class="pg13-map">${rows([
        ['事件 Trigger','按来源 webhook 和消息号 m6 生成稳定编号。重读仍指这一件事。'],
        ['讨论串 Thread','根消息是 m1。完整串号为 webhook:ops:m1。第一个讨论串是评估的主线，其他关联串只补背景。'],
        ['发送者 Actor','用来源上的 Alice 账号标识。文本里自报的名字不能替代它。'],
        ['回复地址 Channel','保存对话 ops 和目标消息 m6。查上下文沿着 m1 找，给这条消息的答复放在 m6 下面。'],
        ['接收范围','按对话 ops 找配置和准入表的那一行。排除时保留原因。']
      ])}</div>
      <p>如果 Alice 在原消息上改字，队列仍只给 m6，重读会撞上旧编号。若业务要把每次修改都当作事件，应把稳定的修订号也纳入事件编号。重复读取同一版，号仍要相同。至于哪一版算数，还得按业务规则核对。</p>
      <h3>读到一句话，够不够另开工作？</h3>
      <p>新来源把发送者就是助手自己的消息挡在翻译阶段。其他消息交给引擎核范围。配置可以只收点名，也可以观察未点名的消息。后一种让准入表有机会判断这些消息。在这组测试中，名单内的人确实点名，就按明确请求判断。机器人即使另列入机器人名单，最多也只能成为推断候选。这个示例没有列机器人。</p>
      <p>已有工单负责这个讨论串时，真人的追问可能直接交给原负责人。能看到追问，并不增加权限。已结束的工单想恢复，来源仍须监听该串，但不要求继续观察所有发言。还要按原委托的依据重验名单、规则等条件。消息正文和附加字段都不能授予这些权限。</p>
      <p>评估要看上下文时，接口可按串翻页、找根消息和父消息，用 m6 定位当前行。讨论串用自己的分页标记。第 95 行要求整页消息都合格，与取队列时逐条验的办法不同。没接这项能力，当前消息的文字仍能读。要让跟进通知附带被回复的原话，还要另给回复关系。</p>
      ${refs(raw('99-L149','原件 · 翻译与范围'),here('s2-8','上下文和回复关系'),link('source/DS-06','001 · 已经有人接手怎么办'),link('source/DS-07','002 · 恢复时还查什么'))}
    </section>
    <section id="pg13-release">
      <h2>收进来了，回信还要查哪几件事？</h2>
      <p>先假设已经获准回复 m6。回信本身也有编号。即使答复的是同一条来信，两封不同的回信也该分开。重试同一封时则沿用它的发件编号。这个虚构队列承诺每个键只投一次。</p>
      ${rows([
        ['来源暂时关闭','待发消息先等。重新启用后再按当前配置核对保存的地址。'],
        ['对话移出范围','停止投递，留下丢弃记录。之后把对话加回来，也不能当作刚才已经送到。'],
        ['对话已删除','这里的 410 表示永久无法投递，发送接口返回 gone。发件箱保留 dropped 记录。'],
        ['回信超时','其他异常交给发件箱，先等 5 秒，间隔加倍，最多等 300 秒再试一次。这个上限管间隔。']
      ])}
      <p>按 008 的例子，同一工单往同一回复组 <code>webhook:ops:m1</code> 发信，前一封还在等、失败不足三次，后面那封也等。007 的概述用“对话”，这里按 008 指定的讨论串分组，不能把整个 ops 都算在内。第三次失败后，这道排队限制松开。第一封仍可能重试。接收轮询连续三次失败要找人，数的是另一件事。</p>
      <p>换一家服务，若它没承诺沿用发件号就能去重，我会留住结果不明的那封，先对账。对方可能收到了，只是回执没回来。Anthropic 的简报示例等到发布确认才更新已报告清单和书签，不确定就记下可能已发。这里的游标只跟着接收走，查交付另看发件箱。</p>
      <h3>从示例走到能交接的插件</h3>
      <p>来源类型有稳定名字，配置定义同时描述表单字段和默认值。打包时插件先关闭。启用插件后，如果还没保存过设置，默认实例虽启用，接收对话仍为空。完成初始化后才读队列，每轮重看开关。初始设置未完成与来源被关闭各有暂停原因。</p>
      <p>新来源能查已存消息和串，想用 m6 直接搜可以补专门的检索规则。读取原站资料、识别工单什么时候结束，都要另接。执行器若要知道来源对话，只传必要的非敏感信息。遇到其他来源的工单，示例给空值。</p>
      <p>交接前我会在读到一半时停一次。命令、间隔等待和逐条检查都能收到停止信号，卸载还要等循环退出。打包要有入口、导出和插件配置；模块与测试都要登记到架构文档。第 357–411 行列出了如何替换命令、用临时库检查接收、回复、分页、授权与停机。示例给出的是做法和预期，本页没有运行原项目。</p>
      ${refs(raw('153-L180','原件 · 发件约定'),raw('413-L425','原件 · 十一项检查'),here('s2-12','打包与测试'),link('source/DS-12','007 · 投递次序和回执'),link('source/Anth-26','简报的发布确认'),link('learn/2/6/sec-6-3','工程 · 分开记录两种进度'))}
    </section>
    <section id="pg13-island">
      <h2>海岛学校的书箱，要租几艘船？</h2>
      <p>两所学校合租船运书，每艘最多装 4 箱。能用一艘装完，就别租第二艘。每校只有一张订单，改数时整张替换，以版号最大的为准。港口要求先核清上游清单里的每一个位置，才可以定船。</p>
      <p>所有订单和更正都登记在 08:00。每次改数都有独立的队列位置，接收时按学校和版号去重。原站允许凭存下的位置补查。先按手里的清单判断，再试不同的取法。收到改数单时，试试把旧件放到最后再补。</p>
      ${unit('island')}
      <p class="ft-note">这是独立的假设情境。每次意见只对应当时那份清单，不会真的租船。退一步只倒回练习。</p>
      <p>换到你负责的来源，试把两条更新放到同一时刻，在两页之间停机，再补回较早的版本。对照原站应有的位置、库里不同的事件和最后采用的内容。哪一份记录足以证明可以交接？</p>
      ${refs(link('learn/0/8/sec-8-4','全景 · 待办与交接'),here('s9-2','换来源后要重测什么'),here('experiment','回到二十格'))}
    </section>`
  }

  function mount(host){
    const sessions=Object.fromEntries(Object.entries(units).map(([id,[create]])=>[id,{s:create(),stack:[]}]))
    function handle(e){
      const origin=e.target.closest((e.type==='change'?'select':'button')+'[data-pg13]')
      if(!origin||!host.contains(origin)||origin.disabled)return
      const group=origin.closest('[data-pg13-unit]'),id=group.dataset.pg13Unit
      const root=group.querySelector('[data-pg13-body]'),live=group.querySelector('[role="status"]')
      const [create,,apply,clear]=units[id],session=sessions[id],k=origin.dataset.pg13
      const folds=[...root.querySelectorAll('details[open]')].map(d=>d.dataset.pg13Fold)
      let focus='',speak='',start=false
      if(k===id+'-reset'){
        session.s=create()
        session.stack.length=0
        speak=clear+'。已清空本区记录。'
        start=true
      }else if(k===id+'-undo'){
        const old=session.stack.pop()
        if(!old)return
        session.s=old.s
        focus=old.k
        speak='已退回一步。'+(session.s.note?.head||'')
      }else{
        const next={...session.s,log:session.s.log.slice()}
        apply(next,k,origin.value)
        session.stack.push({k,s:session.s})
        session.s=next
        if(!next.note){
          if(k==='again')start=true
          else focus=k
          if(id==='desk')speak=caseName(next)+'。'+(next.method==='strict'?'准备验整页。':'断电前已写入 '+inventory(next).prior+' 行，游标 '+inventory(next).cursor+'。')
          else if(id==='fixture')speak='测试替身答　'+packet(next).summary+'。请重新判断。'
          else speak='依据　'+selectionText(next)+'。'
        }
      }
      featurePages.redraw(root,area(id,session.s,session.stack.length>0),origin)
      if(!start)for(const d of root.querySelectorAll('details'))if(folds.includes(d.dataset.pg13Fold))d.open=true
      const target=(start?null:focus?root.querySelector('['+attr(focus)+']'):root.querySelector('[data-pg13-result]'))||
        root.querySelector('button:not(:disabled),select')
      live.textContent=speak
      if(target!==host.ownerDocument.activeElement)target.focus({preventScroll:true})
      const header=host.ownerDocument.querySelector('header')?.getBoundingClientRect().bottom||0
      const box=target.getBoundingClientRect()
      if(start||box.top<header+16||box.bottom>window.innerHeight-42||
         (target.hasAttribute('data-pg13-result')&&target.parentElement.getBoundingClientRect().bottom>window.innerHeight-20)){
        target.scrollIntoView({block:'center',behavior:'instant'})
      }
    }
    host.addEventListener('click',handle)
    host.addEventListener('change',handle)
  }
  window.studyFeatures['DS-13']={title:'库里正好二十行，怎么还会漏消息？',menu,render,mount}
})()
