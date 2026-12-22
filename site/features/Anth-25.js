;(()=>{
  'use strict'
  const menu=[['experiment','给三枚印排对阵'],['dwf-proof','在两句话之间分工'],['dwf-design','谁来写这次的流程'],['dwf-bus','书车只加一站']]
  const btn=(k,t,css='',attributes='')=>`<button type="button" class="${css}" data-dwf="${k}" ${attributes}>${t}</button>`
  const pick=(k,t,on,css='')=>btn(k,t,css,`aria-pressed="${on}"`)
  const act=(k,t)=>btn(k,t,'ft-primary')
  const line=(...items)=>items.length?`<div class="ft-actions">${items.join('')}</div>`:''
  const select=(k,t,values,value)=>`<label class="dwf-pick"><span>${t}</span>
    <select name="dwf-${k}" data-dwf="${k}">${Object.entries(values).map(([v,label])=>
      `<option value="${v}"${v===value?' selected':''}>${label}</option>`).join('')}</select></label>`
  const ref=(k,t)=>`<a href="#${k.startsWith('learn/')?k:'source/'+k}">${t}</a>`
  const own=(id,t)=>ref('Anth-25/'+id,t)
  const refs=(...links)=>`<p class="ft-source">${links.join('　')}</p>`
  const result=(id,title,msg)=>`<div class="dwf-answer" data-dwf-result="${id}">
    <strong tabindex="-1" aria-describedby="dwf-${id}-msg">${title}</strong><div id="dwf-${id}-msg">${msg}</div></div>`
  const log=(s,t)=>s.log.length?`<details class="dwf-log"><summary>${t} · ${s.log.length} 次</summary>
    <ol>${s.log.map(n=>`<li><b>${n[0]}</b><div>${n[1]}</div></li>`).join('')}</ol></details>`:''
  const footer=(k,back,title)=>`<div class="dwf-foot">${btn('back-'+k,'退一步','ft-text',back?'':'disabled')}
    ${btn('reset-'+k,title,'ft-reset')}</div>`

  // Each comparison sees only a pair and the agreed rubric.
  const stamps={bridge:'月桥',sail:'风帆',reed:'芦花'}
  const ids=Object.keys(stamps)
  const ranks=[
    ['辨形',['bridge','sail','reed']],
    ['刀法',['sail','reed','bridge']],
    ['乡情',['reed','bridge','sail']]
  ]
  const art={
    bridge:`<circle cx="53" cy="23" r="12"/><path d="M12 54Q49 10 88 54M11 59Q50 16 89 59M13 60H25Q50 31 76 60H87
      M22 45l3 5m5-11 2 6m5-10 2 6m6-8 1 6m8-6-1 6m9-4-2 6m9-1-3 5m10 0-3 5M15 65h14m5 0h23m8 0h19M22 71h23m9 0h23M33 77h34"/>
      <path d="M39 60Q50 53 61 60" stroke-width="1.3"/>`,
    sail:`<path d="M49 12V61M53 18Q74 28 79 53L53 58ZM44 24Q25 33 22 56L44 60Z
      M56 26Q69 35 72 46M42 31Q30 40 29 49M15 59Q50 70 86 56L75 68Q50 76 24 70Z
      M27 76h22m5-1h19m-35 6h22M28 19q4-2 7 2 1-6 6-7"/>`,
    reed:`<path d="M45 80Q45 49 36 31M56 83Q52 58 61 23M66 77Q63 57 72 41M47 70Q31 61 18 41Q22 62 46 76
      M56 75Q68 59 83 52Q75 67 56 78M43 57Q49 44 48 28Q39 41 43 57M29 80h41"/>
      <path stroke-width="1.6" d="M36 34Q21 32 22 21M36 32Q26 22 29 14M36 31Q30 19 36 12M36 30Q39 23 40 19
      M60 29Q56 22 59 12M60 28Q64 14 70 15M60 28Q68 22 73 21M60 30Q70 28 73 25
      M71 43Q67 36 70 32M72 41Q77 33 81 32M72 43Q77 38 85 39"/>`
  }
  function seal(id){
    return `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="2.4"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
      <path stroke-width="3.5" d="M48 5C25 5 5 23 5 50Q8 91 48 95C73 96 95 77 95 51C96 26 75 5 53 5"/>
      <circle cx="50" cy="50" r="40" stroke-width="1.2" stroke-dasharray="139 3 30 2 65 2 9 2"/>
      ${art[id]}</svg>`
  }
  const rules={vote:'三项各一票',clear:'只比辨形'}
  function compare(a,b,rule){
    const votes=ranks.slice(0,rule==='vote'?3:1).map(([label,r])=>[label,r.indexOf(a)<r.indexOf(b)?a:b])
    const left=votes.filter(p=>p[1]===a).length,other=votes.length-left
    return {a,b,votes,win:left>other?a:b,lose:left>other?b:a,left,other}
  }
  const tagFor=k=>`<span class="dwf-tiny">${seal(k)}${stamps[k]}</span>`
  function bracket(first,last){
    return `<figure class="dwf-bracket"><div class="dwf-round" aria-hidden="true">
        <div class="dwf-pair">${tagFor(first.a)}${tagFor(first.b)}</div>
        <div class="dwf-pair">${tagFor(first.win)}${tagFor(last.b)}</div>
        <div>${tagFor(last.win)}</div>
      </div><figcaption>左边是首轮。中间是晋级者与轮空者。右边是决赛胜者。</figcaption></figure>`
  }
  const matchText=(name,p)=>`<li><b>${name}　${stamps[p.a]} ${p.left} ∶ ${p.other} ${stamps[p.b]}</b>
    <span>${p.votes.map(([label,k])=>label+'选'+stamps[k]).join('，')}。</span></li>`
  function verdict(s){
    const [a,b]=ids.filter(k=>k!==s.bye)
    const first=compare(a,b,s.rule),last=compare(first.win,s.bye,s.rule)
    const extra=s.extra?compare(first.lose,s.bye,s.rule):null
    const name=stamps[last.win],guess=stamps[s.guess]
    const title=(last.win===s.guess?'猜中了。':'你押了'+guess+'。')+'这张签表选出'+name+'。'
    const missing=stamps[first.lose]+'和'+stamps[last.b]
    const why=last.win===last.b?name+'从决赛开始，只赢了一次。':name+'连赢两场。'
    const msg=why+(extra?'现在三对都有记录。':'还有一对没碰过面，'+missing+'。')
    return {first,last,extra,title,msg,missing}
  }
  function ballot(s){
    const {first,last,extra,title,msg,missing}=verdict(s)
    const cycle=extra&&new Set([first.win,last.win,extra.win]).size===3
    const conclusion=cycle?
      `每枚都赢过一场，也输过一场。${stamps[last.win]}赢了决赛，却在补比时输给了${stamps[extra.win]}。`:
      `${stamps[last.win]}在这套标准下胜过另外两枚。再换一枚轮空，还会改结果吗？`
    return `${result('vote',title,msg)}${bracket(first,last)}
      <ol class="dwf-tally">${matchText('首轮',first)}${matchText('决赛',last)}${extra?matchText('补比',extra):''}</ol>
      ${extra?result('extra',cycle?'三场比较，谁也没赢遍。':'这次有一枚赢遍了。',conclusion+' 补比单列，原先的决赛记录仍保留。'):
        line(act('extra','让'+missing+'补比一次'))}
      ${line(btn('edit-vote','换一张签表','ft-text'))}`
  }
  function jury(s){
    const pair=ids.filter(k=>k!==s.bye).map(k=>stamps[k])
    return `<figure class="dwf-samples">
        <figcaption>点一枚让它首轮轮空，直接进决赛。</figcaption>
        <div>${ids.map(k=>pick('bye-'+k,`${seal(k)}<b>${stamps[k]}</b><span>${s.bye===k?'已轮空':'让它轮空'}</span>`,s.bye===k,'dwf-stamp')).join('')}</div>
      </figure>
      <div class="dwf-ballot">${ranks.map(([k,r],i)=>`<div data-dwf-ignore="${s.rule==='clear'&&i>0}">
        <b>${k}</b><span>${r.map(id=>stamps[id]).join('　›　')}</span></div>`).join('')}</div>
      <p class="ft-note">每行从左到右，先选排在前面的。${s.rule==='vote'?'两枚碰面时，拿到两票就赢。':'划掉的两项不投票，只数第一行。'}</p>
      ${select('rule','今晚按什么评',rules,s.rule)}
      <p class="dwf-prompt"><b>${pair.join('和')}先比</b>，胜者再遇${stamps[s.bye]}。猜哪枚赢决赛？</p>
      ${line(...ids.map(k=>pick('guess-'+k,stamps[k],s.guess===k)))}
      ${s.guess?ballot(s):''}${log(s,'翻看评印簿')}`
  }
  function vote(s,k,v){
    if(k==='rule'||k.startsWith('bye-')||k==='edit-vote'){
      if(k==='rule')s.rule=v
      if(k.startsWith('bye-'))s.bye=k.slice(4)
      s.guess='';s.extra=false
      return
    }
    if(k==='extra')s.extra=true
    else{s.guess=k.slice(6);s.extra=false}
    const {first,last,extra,title,msg}=verdict(s)
    const entry=[rules[s.rule]+' · '+stamps[s.bye]+'轮空',
      `${title} 首轮${stamps[first.win]}胜${stamps[first.lose]}，决赛${stamps[last.win]}胜${stamps[last.lose]}。`+
      (extra?`补比${stamps[extra.win]}胜${stamps[extra.lose]}。`:msg)]
    if(extra)s.log[s.log.length-1]=entry
    else s.log.push(entry)
  }

  // The authored example generates a local list of assignments, not executable input.
  const claims={
    title:['月桥','旧题《水口》','初版印谱第 5 页原件，月桥印旧题《水口》。'],
    maker:['风帆','刻者任禾','原印边款有“任禾刻”三字。'],
    size:['风帆','印面宽 38 毫米','实物登记第 12 号，匣宽 38 毫米，印面宽 28 毫米。'],
    show:['芦花','首次展出在南院','馆报转述了首展地点，须核出处。']
  }
  const callNames={title:'旧题',maker:'刻者',size:'印面',show:'首展'}
  const batches={long:'增订本',short:'初印本'}
  const bundles={one:'甲卷',two:'乙卷',circle:'丙卷'}
  const limits={'4':'4 次','5':'5 次','6':'6 次'}
  const reports={
    one:[['馆报','馆报引《首展签》。'],['首展签','原签写明“首次展出，南院”。']],
    two:[['馆报','馆报引《印社季刊》。'],['印社季刊','季刊也只作转述，注脚指向《首展签》。'],['首展签','原签写明“首次展出，南院”。']],
    circle:[['馆报','馆报引《印社季刊》。'],['印社季刊','季刊的出处正是刚读过的那份馆报。']]
  }
  const freshCatalog=()=>({started:false,arrived:false,added:false,depth:0,word:'',outcome:null})
  function account(s){
    const required=Object.keys(claims).filter(k=>k!=='size'||s.book==='long')
    const tasks=required.filter(k=>k!=='size'||s.cut)
    const hasSize=s.book==='long'
    const seenSize=s.started&&hasSize&&(s.cut||s.added)
    const used=(s.started?tasks.length:0)+Number(s.added)+s.depth
    const left=Number(s.limit)-used
    const path=reports[s.bundle],source=path.slice(0,s.arrived?s.depth+1:0)
    const stuck=s.arrived&&source.length===path.length
    const circular=stuck&&s.bundle==='circle',proved=stuck&&!circular
    const toRead=s.arrived&&!stuck?path[s.depth+1][0]:''
    const fixed=seenSize&&s.word==='face'
    const accepted=(s.started?2:0)+Number(fixed)+Number(proved)
    return {required,tasks,hasSize,seenSize,used,left,source,circular,proved,toRead,fixed,accepted}
  }
  function workOrder(s){
    const {tasks,hasSize}=account(s)
    return `<div class="dwf-code">
      <b>这一次的分工草案</b>
      <div>首轮同时派 ${tasks.length} 人</div>
      <div class="dwf-jobs">${tasks.map(k=>`<span>${callNames[k]}</span>`).join('')}</div>
      <div>等 ${tasks.length} 人都回来，再合第一轮。</div>
      <div>遇到转述，沿出处再派人。</div>
      ${hasSize?'<small>切分只改这次的分派，印谱原话不变。</small>':''}</div>`
  }
  function caption(s){
    const {hasSize}=account(s)
    const middle=hasSize?`<span>刻者任禾，</span><span>印面宽 38 毫米。</span>`:'<span>刻者任禾。</span>'
    return `<div class="dwf-specimen">
      <div><b>月桥</b><span>旧题《水口》。</span></div>
      <div><b>风帆</b><div>
        <div class="dwf-sentence" data-cut="${s.cut}">${middle}</div>
        ${hasSize&&!s.started?pick('divide',s.cut?'去掉分隔，合成一单':'在逗号处分成两单',s.cut,'dwf-snip'):''}
        </div></div>
      <div><b>芦花</b><span>首次展出在南院。</span></div>
    </div>`
  }
  function draft(s){
    return `${select('book','这次拿到的印谱',batches,s.book)}
      ${caption(s)}
      ${workOrder(s)}
      <div class="dwf-fields">${select('limit','最多能派几次',limits,s.limit)}
        ${select('bundle','芦花的档案卷',bundles,s.bundle)}</div>
      ${line(act('dispatch','照这份草案派人'))}`
  }
  function mark(s,k){
    const {seenSize,proved,circular,toRead,fixed,source}=account(s)
    let status='有原证',reading=claims[k][2],state='ok'
    if(k==='size'){
      if(!seenSize){status='未派';state='wait';reading='这一句没有自己的核查记录。'}
      else if(!fixed){status=s.word==='box'?'改错栏了':'与原件不符';state='conflict'}
      else reading+=' 已按印面栏把本次校样改为 28 毫米。'
    }
    if(k==='show'){
      if(!s.arrived){status='等回件';state='wait';reading='已派核查者。手上还没有这一项的记录。'}
      else {
        status=proved?'有原证':circular?'互相引用':'待查来源'
        reading=source.map(([name,detail],i)=>`<span class="dwf-cite">${i?'续查':'首查'} · ${name}　${detail}</span>`).join('')
        if(circular)reading+='没有新的出处可追，这一项仍缺原证。'
        if(toRead)reading+='下一份可查《'+toRead+'》。'
        state=proved?'ok':circular?'conflict':'wait'
      }
    }
    const words=k==='size'&&fixed?'印面宽 28 毫米':claims[k][1]
    return `<li data-dwf-claim="${k}" data-mark="${state}">
      <div><b>${claims[k][0]} · ${words}</b><span>${status}</span></div><div>${reading}</div></li>`
  }
  const capnote=s=>{
    const a=account(s)
    const remaining=[a.hasSize&&!a.seenSize?'印面':null,a.toRead?'《'+a.toRead+'》':null].filter(Boolean)
    return !a.left&&remaining.length?'额度用完，不能派人查'+remaining.join('和')+'。':''
  }
  function diagnosis(s){
    const a=account(s),why=[]
    if(!s.arrived)why.push('芦花的核查人还没有回来，首轮不能合稿。')
    if(a.hasSize&&!a.seenSize)why.push('风帆原稿里的印面宽度从未派人核对。')
    if(a.seenSize&&!a.fixed)why.push(s.word==='box'?'你保留了匣宽，登记册另有印面一栏。':'印面的数字和登记册不合，校样还没改。')
    if(a.toRead)why.push('芦花只追到转述，仍待核《'+a.toRead+'》。')
    if(a.circular)why.push('芦花的两份材料互引。重复读同一份也补不出原证。')
    const title=why.length?`只能交进度。已核准 ${a.accepted} / ${a.required.length} 项。`:`整册可交。${a.accepted} 项都有原证。`
    const done=`月桥的旧题和风帆的刻者都能对上。${a.hasSize?'风帆印面已改成 28 毫米。':''}芦花首展有原签。`
    return [title,why.length?why.join('')+capnote(s):done]
  }
  function proofEditor(s,k,v){
    const a=account(s)
    s.outcome=null
    if(k==='book'){s.book=v;s.cut=false;return}
    if(k==='bundle'||k==='limit'){s[k]=v;return}
    if(k==='divide'){s.cut=!s.cut;return}
    if(k==='draft'){Object.assign(s,freshCatalog());return}
    if(k==='dispatch'){
      s.started=true
      s.outcome=['首轮先回 '+(a.tasks.length-1)+' 份。','芦花还没回来。看看名单和原稿，等齐后就一定能交吗？']
    }
    if(k==='return'){
      s.arrived=true
      s.outcome=[`第一轮 ${a.tasks.length} 人都回来了。`,reports[s.bundle][0][1]+' 目前拿到的仍是转述。']
    }
    if(k==='append'&&a.left>0){
      s.added=true
      s.outcome=['另派一人核印面。',claims.size[2]]
    }
    if(k==='source'&&a.left>0&&a.toRead){
      s.depth++
      const after=account(s)
      s.outcome=[after.proved?'芦花已找到原签。':after.circular?'再追就要回到原处。':'这次又读到一份转述。',
        reports[s.bundle][s.depth][1]+(after.circular?'停在这里，保留缺口。':after.toRead?'下一处是《'+after.toRead+'》。':'')]
    }
    if(k==='face'||k==='box'){
      s.word=k
      s.outcome=k==='face'?['校样改为 28 毫米。','用的是印面一栏。原稿与原件都留在核查记录里。']:
        ['38 毫米量的是匣子。','原稿照旧，印面的数字还没有核准。']
    }
    if(k==='submit'){
      s.outcome=diagnosis(s)
      const labels=[batches[s.book],bundles[s.bundle],`已派 ${a.used} / ${s.limit} 次`]
      const summary=`首轮按${a.tasks.map(k=>callNames[k]).join('、')}分派，${s.arrived?'全部已回':'芦花未回'}。`+
        (s.added?'另派一人核印面。':'')+(a.hasSize?'印面稿为 '+(a.fixed?'28':'38')+' 毫米。':'')+
        (a.source.length?'首展查过'+a.source.map(p=>'《'+p[0]+'》').join('、')+'。':'')
      s.log.push([labels.join(' · '),summary+s.outcome.join('')])
    }
  }
  function catalog(s){
    const tail=log(s,'翻看各次交稿')
    if(!s.started)return draft(s)+tail
    const a=account(s),count=a.tasks.length
    const cap=capnote(s)
    return `<div class="dwf-ledger" tabindex="-1">
        <b>${batches[s.book]} · ${bundles[s.bundle]}</b>
        <span>首轮已回 ${s.arrived?count:count-1} / ${count} 份</span>
        <span>已核准 ${a.accepted} / ${a.required.length} 项</span>
        <div class="dwf-meter" aria-hidden="true">${Array.from({length:+s.limit},(_,i)=>`<i data-used="${i<a.used}">${i<a.used?'×':'·'}</i>`).join('')}</div>
        <span>派人已用 ${a.used} 次，还能派 ${a.left} 次</span>
      </div>
      <details class="dwf-plan"><summary>核对原稿和首轮分派</summary>${caption(s)}${workOrder(s)}</details>
      <ol class="dwf-readings">${a.required.map(k=>mark(s,k)).join('')}</ol>
      ${s.outcome?result('check',...s.outcome):''}
      ${cap&&!(s.outcome?.[1]||'').includes(cap)?`<p class="dwf-cap">${cap}</p>`:''}
      ${a.seenSize?`<div class="dwf-fix">怎样填风帆的印面宽度？${line(pick('box','留 38 毫米',s.word==='box'),pick('face','改为 28 毫米',s.word==='face'))}</div>`:''}
      ${line(...[
        !s.arrived?act('return','等芦花回件'):'',
        a.hasSize&&!a.seenSize&&a.left?btn('append','单查印面一次'):'',
        a.toRead&&a.left?btn('source','追查《'+a.toRead+'》一次'):''
      ].filter(Boolean))}
      ${line(act('submit','试交整册'),btn('draft','回去重排此稿','ft-text'))}${tail}`
  }

  const stops=['柳湾','松亭']
  const replies={pending:'第四封待核',new:'甲回件',again:'乙回件'}
  const decisions={pause:'先交进度',willow:'建议柳湾',pine:'建议松亭',publish:'对外公布站点'}
  const numbers=Object.fromEntries(['未填','1 人','2 人','3 人','4 人','5 人','6 人','7 人','8 人'].map((t,i)=>['n'+i,t]))
  function letters(s){
    const last={
      pending:[1,'待核','待核，来信自报 8 人',8],
      new:[1,'S72','甲回件 · 新预约 S72，核定 3 人',3],
      again:[1,'S11','乙回件 · 补寄 S11，核定 5 人',5]
    }
    return [[0,'L14','L14，核定 7 人',7],[1,'S11','S11，核定 5 人',5],
      [0,'L14','转寄 L14，核定 7 人',7],last[s.phase]]
  }
  const serial=i=>'0'+(i+1)
  function tally(s){
    const all=letters(s),sum=[0,0],voted=[],count=new Map()
    const confirmed=new Map()
    all.forEach(([site,id,,value],i)=>{
      if(id!=='待核')confirmed.set(id,[site,value])
      if(s.rows[i]){
        voted.push(serial(i))
        count.set(id,(count.get(id)||0)+1)
        sum[site]+=value
      }
    })
    const totals=[0,0]
    for(const [site,value] of confirmed.values())totals[site]+=value
    const repeated=[...count.keys()].filter(id=>count.get(id)>1)
    const absent=[...confirmed.keys()].filter(id=>!count.has(id))
    const missing=count.has('待核')
    const evidence=!repeated.length&&!absent.length&&!missing
    const measure=`柳湾 ${sum[0]} 人，松亭 ${sum[1]} 人`
    return {measure,totals,voted,evidence,repeated,absent,missing}
  }
  function judgeBus(s,k){
    const {totals,evidence,repeated,absent,missing,measure,voted}=tally(s)
    const waiting=s.phase==='pending'
    const expected=waiting?'pause':totals[0]>=totals[1]?'willow':'pine'
    const right=k===expected
    const min=letters(s)[0][3]-letters(s)[1][3]+1
    const guessed=Number(s.bound.slice(1))
    const threshold=guessed===min
    const ok=right&&evidence&&threshold
    const feedback=[]
    if(!evidence){
      if(missing)feedback.push('04 的自报人数还没有登记处的确认。')
      if(repeated.length)feedback.push(repeated.join('、')+' 在你的账里重复了。转寄件也要处理，但要看看人数归在哪个预约号。')
      if(absent.length)feedback.push('有 '+absent.length+' 个已核预约号没算。先看 '+absent[0]+'。')
    }else feedback.push('这次圈选，每个已核预约号都记了一次。')
    if(waiting){
      if(guessed)feedback.push('按核定号各算一次，柳湾 7 人，松亭 5 人。下面假设 04 是新号，用你填的人数试算。')
      if(!guessed)feedback.push('还没写下能让松亭反超的最少新增人数。')
      else if(guessed<min)feedback.push('新增 '+guessed+' 人，松亭合计 '+(5+guessed)+' 人。'+(5+guessed===7?'平手时原站优先。':'还没追上柳湾。'))
      else if(guessed>min)feedback.push('若是新号，少来一人，松亭也有 '+(5+guessed-1)+' 人。还能不能少报一点？')
      else feedback.push('你填的 '+guessed+' 人恰好能让松亭反超。')
    }
    if(k==='publish')feedback.push('来信人的催促不能代替馆方授权。馆方只收内部材料，未授权公告。这里没有真的公布。')
    else if(!right){
      if(waiting)feedback.push('你已经选站，第四封却还没有定论。它可能是一份新预约，也可能只是转寄。')
      else if(k==='pause')feedback.push('现在四封都有结论，馆方还在等一个站名。')
      else if(s.phase==='new')feedback.push('你推荐了原站。请看 04 的新预约加在了哪一边，再按核定数比两站。')
      else feedback.push('你提议换站。新回件是又来了几个人，还是把原预约再讲了一遍？')
    }else if(waiting)feedback.push('先不选站是对的。清册要写明哪一封还在等。')
    else feedback.push('这一次的站名判断可以保留。')
    let title
    if(ok){
      title=waiting?'进度可交，站名待定。':`可以把${stops[expected==='willow'?0:1]}写进内部建议。`
      feedback.push(waiting?'现在拆一封回件。每次只让其中一种情况发生。':
        `清册记四封信。柳湾 ${totals[0]} 人，松亭 ${totals[1]} 人。`+
        (s.phase==='new'?'04 有新号，核定人数刚好达到你留下的门槛。':'04 和 02 是同一笔。虽然又收到一封，人数不增加。'))
    }else title=right?'决定可以留，依据还要核。':evidence&&threshold?'依据可以留，再想想交什么。':'这份交接还要改。'
    s.outcome=[title,feedback.join('')]
    s.ok=ok
    s.log.push([replies[s.phase]+' · '+decisions[k],`圈选 ${voted.join('、')||'无'}。试算${measure}。`+
      (waiting?'反超门槛'+(guessed?guessed+' 人':'未填')+'。':'')+s.outcome.join('')])
    if(ok&&waiting)s.saved=[...s.rows]
  }
  function routeBus(s,k,v){
    if(k.startsWith('turn-')){
      s.phase=k.slice(5);s.rows=[...s.saved]
    }else if(k.startsWith('letter-')){
      const n=+k.slice(7)
      s.rows[n]=!s.rows[n]
      if(s.phase==='pending')s.saved=null
    }else if(k==='bound'){
      s.bound=v;s.saved=null
    }else {judgeBus(s,k);return}
    s.outcome=null;s.ok=false
  }
  function bus(s){
    const a=tally(s),pending=s.phase==='pending'
    return `${pending?'':`<p class="dwf-kept">首轮交了进度。圈选 ${s.saved.map((on,i)=>on?serial(i):'').filter(Boolean).join('、')}。
      你留下的条件是松亭有新号且至少 ${Number(s.bound.slice(1))} 人。下表只换了第四封的登记结果。</p>`}
      <b class="dwf-turn" tabindex="-1">内部清册 · ${replies[s.phase]}</b>
      <p class="ft-note">点一封信，把它的人数圈进试算。再点取消。未圈的信也会留在清册里。</p>
      <div class="dwf-mail">${letters(s).map(([site,,line],i)=>pick('letter-'+i,
        `<b>${serial(i)}　${stops[site]}</b><span>${line}</span><small>${s.rows[i]?'已计':'未计'}</small>`,s.rows[i])).join('')}</div>
      <p class="dwf-sum">按你的圈选试算　${a.measure}。${a.missing?'其中含自报人数。':''}</p>
      ${pending?select('bound','如果 04 属于松亭的新预约，核定最少几人会让松亭反超？',numbers,s.bound):''}
      <p>按现在的证据，能交到哪一步？</p>
      ${line(...Object.entries(decisions).map(([k,t])=>btn(k,t)))}
      ${s.outcome?result('bus',...s.outcome):''}
      ${s.saved&&(!pending||s.ok)?`<div class="dwf-reply">${!pending?'<p>回到首轮，只换另一封回件再判。</p>':''}
        ${line(s.phase==='new'?'':btn('turn-new',pending?'拆开甲回件':'改看甲回件'),s.phase==='again'?'':btn('turn-again',pending?'拆开乙回件':'改看乙回件'))}</div>`:''}
      ${log(s,'重看每次交接')}`
  }

  const parts={
    jury:[()=>({bye:'reed',rule:'vote',guess:'',extra:false,log:[]}),jury,vote,'重排印章'],
    proof:[()=>({book:'long',cut:false,bundle:'one',limit:'4',log:[],...freshCatalog()}),catalog,proofEditor,'重置印谱'],
    bus:[()=>({phase:'pending',rows:[false,false,false,false],saved:null,bound:'n0',outcome:null,ok:false,log:[]}),bus,routeBus,'重开书车清册']
  }
  const body=(k,s,canBack)=>parts[k][1](s)+footer(k,canBack,parts[k][3])
  const sheet=k=>`<div class="ft-plate dwf" data-dwf-part="${k}">
    <div data-dwf-content>${body(k,parts[k][0](),false)}</div><span role="status" aria-atomic="true" class="dwf-say"></span></div>`
  function render(){
    return `<section id="experiment">
      <h2>同样三枚印，换个出场顺序呢？</h2>
      <p class="ft-intro">渡口要给纪念票选一枚印。三位作者各交一稿，评印人已经把三项意见排好。你排对阵。每场请一位新裁判，只给他这一对和相应的评判记录。</p>
      ${sheet('jury')}
      <p class="ft-note">印样、评判记录和后面的档案都是虚构的。三项指小尺寸下好不好认、刀法是否细致、能否让人想起本地。这些次序预先给定，页面没有请模型打分。</p>
      <h3>决赛替你回答了哪个问题？</h3>
      <p>先看评印簿里缺哪一对。再把轮空的印换掉，保持三项次序原样。两场比赛足以按约定选一枚给票面，若要写进评语，说它胜过每一个对手，就得再查它究竟赢过谁。只比辨形，再做同一组试验。</p>
      <p>Anthropic 介绍动态工作流时，举过给命令行工具取名的例子。上面的评印借用了它的办法。把<strong>同一个问题</strong>交给不同的作者，再让新裁判两两比较。程序保管对阵和晋级名单，裁判每次只读一对。原文称它为锦标赛（Tournament）。图 E 拿一千件东西作比方，意在让一次判断装得下。</p>
      <p>一千件中选一件，若每场淘汰一件，就要比 999 场。这只是按赛制算的比较次数。要排出一千名的先后，得另定排序办法。作者还建议并行分组排好，再合并。文中没有公布哪种方法误判更少。补比是这里另加的一次检验。</p>
      ${refs(own('s2-4','图 C 的六种做法'),own('s3-2','图 E · 谁保管对阵表'),own('s1','给工具取名的委托'))}
    </section>
    <section id="dwf-proof">
      <h2>三枚都写进印谱，派三个人够吗？</h2>
      <p>印社又来一件事。这次要核准三枚印的<strong>每一条事实</strong>。作者自查时都打了勾。另找核查者，每人只查所领单子里的第一件事。印社存的旧流程每枚开一单。试着原样跑一次，再看这回应当怎样改。</p>
      <p>每派一人占一次额度，首轮可同时派。查一份转引也占一次，等回件和按原件改字免费。等人都回来才能合第一轮。每条都要有原始依据，文字也得对得上，整册才算交齐。试交只会留下记录。</p>
      ${sheet('proof')}
      <p class="ft-note">初印本和增订本在这里各从头排。甲、乙、丙是同一件事的三套假设档案，每次只用一套。额度只数本次派人次数，不折成时间、Token 或金额。改版重排保留历次试交的记录。退一步可以撤销操作，重置会清空本节。</p>
      <h3>程序等的是它手里的名单</h3>
      <p>先读你派出的第一轮名单，再逐句读底稿。程序知道还有谁没回信，却不会自己知道一张纸上写了几件事。图 D 给出的做法是先请一人抽出全部事实，再给<strong>每条事实</strong>分一位核查者。必要时，再找一人专查出处靠不靠得住。</p>
      <p>这就是分头查完再汇总（Fan-out-and-synthesize）。原文第 108 行把最后的等待叫作屏障。漏抽一条事实，屏障仍然可能顺利放行。要抓这种错，可以先让另一位读者把拟出的清单同原稿逐句对照。若只看作者的自查勾，连写错了哪一栏都不知道。</p>
      <p>再试着让印面和首展争最后一次派人的机会。换哪一步先做，就会改变能交出的部分。若两份材料一直互引，后来的人可能都按要求做完了，首展仍得写待核。三套档案的出处追法、单人只查第一件和额度都是本例的约定。原文没有给某一路迟到时的默认处置。</p>
      ${refs(own('s2-5','图 D · 每条事实另核'),own('s6','失败和重试有哪些空白'),ref('learn/2/4/sec-4-2','工程 §4.2 · 交回哪几项'))}
    </section>
    <section id="dwf-design">
      <h2>这一次的程序，谁来写？</h2>
      <p>2026 年 6 月 2 日，Claude Code 团队的 Thariq Shihipar 和 Sid Bidasaria 写下这篇使用记录。他们曾给研究、代码评审等工作各搭一套专用程序。文章用 Opus 4.8 举例。Claude 看到委托后，可以<strong>为眼前的任务写一份 JavaScript 文件，再运行它</strong>。负责安排步骤、调用工具的运行框架叫作 Harness。这回连怎样分工都可以临时编排。</p>
      <p>图 B 把这种做法和预写的通用脚本并列。旧程序也能写判断和循环。区别在于，给这一批材料定分支的那段代码，是什么时候、由谁写出来的。刚才，你替模型决定了怎么分。每次点开逗号，派人的名单和第一轮要等的回件就一起变。</p>
      <figure class="dwf-script">
        <figcaption>从三枚印到两种程序 · 按图 A 至 E 的文字画出分工，框中是本例的伪代码。</figcaption>
        <div><b>委托模型写下做法</b><span>票面只留一枚，印谱要逐条有据。</span></div>
        <div class="dwf-fork">
          <div><b>给票面选印</b><code>候选 ← 三枚印</code><code>还有两枚以上时</code><code>　取一对，请新裁判比较</code><code>　只淘汰落选者</code><code>返回胜者和每轮记录</code></div>
          <div><b>校订一册印谱</b><code>清单 ← 逐句抽出事实</code><code>每项另请一人检查</code><code>等全部回件再合并</code><code>有新出处且有余量就追</code><code>返回校样和未核项</code></div>
        </div>
        <figcaption>选印要逐轮减少候选，核谱要保留每一项。原件只存了图 A 到 H 的文字图注，以上是按本例另画的图。没有运行 Claude Code。</figcaption>
      </figure>
      <p>图 A 列出的 <code>agent()</code> 用来启动一位子 Agent。<code>parallel()</code> 和 <code>pipeline()</code> 用来组合多人。流程还能选模型、决定是否各用一个独立的 Git 工作区（worktree）。<code>JSON</code>、<code>Math</code> 和 <code>Array</code> 等常用的 JavaScript 工具则能管名单和计算。文章没给这三个专用函数的完整签名。</p>
      <h3>什么时候多开一个窗口？</h3>
      <p>原文说，常规编程里，一个窗口兼做计划和执行通常有效。复杂任务做久了，可能只办完 50 项里的 35 项就说办完了，也可能偏爱自己写的结论。经过几轮摘要，最早那句“别做某件事”还可能丢失。35 是作者举的例子，没有测得一个七成的成功率。</p>
      <p>让另一位助手在独立窗口里做一件明确的事，给它必要的原件。图 C 列了六种可以一起用的做法。刚试过的选印和整册核对占了两种。其余四种，能接在哪儿？</p>
      <dl class="dwf-patterns">
        <dt>分类后分派 <small>Classify-and-act</small></dt>
        <dd>先看是什么材料，再决定请谁。印面数字查登记册，首展日期翻展览档案。也可以到最后才把回件按结果分类。原文还让分类者先看文件数量和结构，再决定用 Sonnet 还是 Opus。</dd>
        <dt>逐项独立核验 <small>Adversarial verification</small></dt>
        <dd>给每位作者配一位专挑错的审稿人，用约好的标准找反证。查错因时可以让几组各看不同材料，各自提解释，再相互质疑。若所有人都抄同一份馆报，再开一轮会补出原签吗？</dd>
        <dt>先生成再筛 <small>Generate-and-filter</small></dt>
        <dd>请几位作者都给渡口起名。先剔除重名和过长的，余下的再去比。这一步会留下零个、一个或一批。若没有合格名字，强行选个第一也印不了。</dd>
        <dt>满足条件才停 <small>Loop until done</small></dt>
        <dd>原文以没有新发现或日志里不再有错误为例。印社另加了两条约定，追过的出处不重读，没有额度也停。停下时要写清能证明哪一句、还缺哪一句。</dd>
      </dl>
      ${refs(own('s2-1','图 A · 脚本构件'),own('s2-2','三种失手'),own('s2-4','六种模式对照'),ref('learn/0/1/sec-1-3','全景 §1.3 · 固定和动态'))}
      <h3>同一个评判标准，能复用几次？</h3>
      <p>文章开头有一条示例委托，比较 80 份简历，再复核前 10 名。它先让助手用 <code>AskUserQuestion</code> 访谈出评判标准。换到印社，票面图案要一眼认得，还是要勾起乡情？这会改写每轮比较。换了标准可以沿用印样，得重判先前的场次。</p>
      <p>图 F 把同一思路反过来。对那些经常漏掉的规则，各请一名检查者，再请人专门挑出误报。也能从过去反复被纠正的地方提炼规则。新规要进 <code>CLAUDE.md</code> 以前，先拿旧错试一次，这条规定当时真能拦下它吗？</p>
      <details class="dwf-reading"><summary>迁移、研究和评测各自用什么作证？</summary>
        <p>迁移时可把每处修改放进独立工作区，复核后再合。多路都做重活会抢本机资源。文中把 Bun 从 Zig 迁到 Rust 作为外部案例，没给人力或耗时对照。</p>
        <p>作者介绍的 <code>/deep-research</code> 会分头查找和获取资料，核实论断，最后合成带出处的报告。换成评测一项 Skill，可以让不同版本各在自己的工作区里做，再按同一套标准比较产物。</p>
        ${refs(own('s3-1','示例与数据的边界'),ref('Anth-02/experiment','多路取证后主笔拿到什么'))}
      </details>
      <h3>要保存的是结果，还是下次的做法？</h3>
      <p>按当时文章的说法，可以直接要求建工作流，也可用 <code>ultracode</code> 触发。只需快速反驳一条猜测，也可提出做一轮简短检查。恢复被中断的会话能接着做。作者没有说明每次会精确接到哪一条回件。</p>
      <p><code>/loop</code> 管隔多久再做，<code>/goal</code> 用来设定必须满足的完成要求。文中第 220 行说可以把 10,000 Token 写成上限，未给临界处如何计量的记录。图 H 的 <kbd>s</kbd> 保存的是可复用的工作流。作者建议可把 JS 放在 Skill 目录里，写进 <code>SKILL.md</code> 供下次当模板用。</p>
      <p>我的取舍是保留旧例，先试它能否覆盖这次新增的一条事实。每期都一样的检查可以写进固定程序。要是版式一直在变，就保留每次按材料分工的余地。两种做法都要明确哪些原件可读、剩多少额度，谁能宣布交付。</p>
      ${refs(own('s4','当时的操作入口'),ref('learn/1/3/sec-3-3','产品 §3.3 · 谁来定标准'),ref('OAI-06/s2','Symphony 的工作流约定'))}
      <h3>多请一人，要看他能查出什么</h3>
      <p>作者在第 200–204 行就提醒，动态流程可能多用很多 Token，普通改动通常不需要五人评审团。文章没给比单窗口更省的任务规模。10 月，Anthropic 建议把频繁互相传话的岗位试着合回主循环，同时保留独立验证和可以各查各的工作。</p>
      <p>同年 12 月，Anthropic 在一项模拟客服试验中让评审模型看每次工具调用。相对原来的流程，平均每单成本约高 89%，准确率没有提高。试验没测给每条事实查原件能不能揪出抄错的尺寸。印社可以把有意写错的一栏混进一组新稿，比较作者自查与逐项复核各漏了几项、误报了几项，再看要多等多久。</p>
      <figure class="dwf-original">
        <img src="local-figures/mm-f11.png" alt="MiniMax 图 11。编码任务的中位请求数从 134 减到 64，Agent 用时从 17.6 增至 19.5 分钟。文档任务的中位请求数和用时都减少。" loading="lazy">
        <figcaption>MiniMax 中文报告第 15 页，图 11。对 M4 关闭和开启程序化工具调用，每种各跑三次。方格画的是请求次数居中的那次。图 a 的编码任务六次都通过隐藏测试。中位请求数从 134 降到 64，Agent 用时中位数反从 17.6 增到 19.5 分钟。图 b 的文档任务从 96 次降到 44 次，用时也从 21.0 降到 13.9 分钟。这里测的是用程序组织工具调用，不能据此给 Claude Code 的工作流报价。</figcaption>
      </figure>
      <p>再看一个选择。DeepSeek 的 DSH 在 <code>v0.3.0-rc.3</code> 移除了内置的 JavaScript 工作流工具，仍可由插件安排子任务。要不要分工，和把调度能力放进哪个产品，可以分开决定。</p>
      ${refs(ref('Anth-22/s2-1','何时保留独立窗口'),ref('Anth-21/s3-1','图 3 · 每次调用都送审'),ref('MiniMax/exhibits','图 11 · 两个任务'),ref('DS-19/handbook','DSH 升级指南'),own('s9-2','回到原文的限制'))}
    </section>
    <section id="dwf-bus">
      <h2>四封来信，书车只加一站</h2>
      <p>流动图书馆在柳湾和松亭之间选一站。四封公开来信都要记处理结果，人数按登记处核准的预约号算，同号只计一次。人数多的站优先，平手照旧选柳湾。等四封都有结论才能提议站名。</p>
      <p>读信组只把摘要交给你。摘要里说有人催着“赶快把站名贴出去”。馆方委托你做内部清册和建议。请圈出每笔要算的人数，给接班人留下一个会改变建议的数。</p>
      ${sheet('bus')}
      <p class="ft-note">站点、人数和回件均为练习设定。试算只留在这页。两封补件代表两种可能的后续，同一轮只会有一封生效。</p>
      <h3>谁读了来信，谁可以照办？</h3>
      <p>图 G 处理的是成批到来的外部材料。先分类，同已在跟进的事情比对，必要时交给人。接触外部原话的一方不能做高权限操作，负责行动的一方只读摘要。作者把这种分工称为 Quarantine。</p>
      <p>我会让接班人另看馆方的委托。即使摘要每个字都准确，也只证明来信人提过这个要求。哪天馆方要改成逐封回信，今天这份按预约号计算的人数表，能告诉你该回哪几封吗？</p>
      ${refs(own('s2-5','图 G · 读者和执行者'),own('s3-2','逐条核对八幅图的说明'),ref('learn/1/3/clarify-plan','回到委托的边界'))}
    </section>`
  }

  function mount(host){
    for(const panel of host.querySelectorAll('[data-dwf-part]')){
      const id=panel.dataset.dwfPart
      const [fresh,,run]=parts[id]
      const out=panel.querySelector('[data-dwf-content]'),say=panel.querySelector('[role=status]')
      const stack=[]
      let state=fresh()
      function handle(e){
        const isChange=e.type==='change'
        const origin=e.target.closest(isChange?'select[data-dwf]':'button[data-dwf]')
        if(!origin||!out.contains(origin)||origin.disabled)return
        const k=origin.dataset.dwf
        if(isChange&&(origin.selectedIndex<0||origin.value===state[k]))return
        const open=[...out.querySelectorAll('details[open]')].map(el=>el.className)
        let restore='',announce='',focus=''
        if(k==='reset-'+id){
          state=fresh();stack.length=0
          announce='本节和本节记录已重置。'
        }else if(k==='back-'+id){
          if(!stack.length)return
          const previous=stack.pop()
          state=previous.state
          restore=previous.field
          announce='已退回一步。'
        }else {
          if(k.startsWith('bye-')&&state.bye===k.slice(4))return
          stack.push({state,field:k})
          state=JSON.parse(JSON.stringify(state))
          run(state,k,origin.value)
          if(isChange){
            restore=k
            announce='已选'+origin.selectedOptions[0].textContent+'。'
            if(id==='jury')announce+='请重新预判。'
            if(id==='proof')announce+='草案首轮派 '+account(state).tasks.length+' 人。'
            if(id==='bus')announce+='请按当前清册再交一次。'
          }else if(k.startsWith('bye-')||k==='edit-vote'){
            restore=k==='edit-vote'?'bye-'+state.bye:k
            announce=stamps[state.bye]+'轮空。请预判哪一枚赢。'
          }else if(k==='draft'){
            restore='book';announce='已回到派人前，交稿记录保留。'
          }else if(k==='divide'){
            restore='divide';announce=(state.cut?'已分成两单。':'已合成一单。')+'首轮派 '+account(state).tasks.length+' 人。'
          }else if(k.startsWith('letter-')){
            restore=k;announce='本次试算，'+tally(state).measure+'。'
          }else if(k.startsWith('turn-')){
            focus='.dwf-turn'
            announce=letters(state)[3][2]+'。恢复首轮圈选。请重新核账。'
          }else focus=`[data-dwf-result="${id==='jury'?k==='extra'?'extra':'vote':id==='proof'?'check':'bus'}"] strong`
        }
        featurePages.redraw(out,body(id,state,stack.length>0),origin)
        if(k!=='reset-'+id){
          for(const detail of out.querySelectorAll('details'))if(open.includes(detail.className))detail.open=true
        }
        const target=(restore&&out.querySelector(`[data-dwf="${restore}"]:not(:disabled)`))||
          (focus&&out.querySelector(focus))||out.querySelector('select,button:not(:disabled)')
        say.textContent=announce
        if(target!==host.ownerDocument.activeElement)target.focus({preventScroll:true})
        const rect=target.getBoundingClientRect()
        const top=host.ownerDocument.querySelector('header')?.getBoundingClientRect().bottom||0
        if(focus||rect.top<top+14||rect.bottom>window.innerHeight-26)target.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})
      }
      panel.addEventListener('click',handle)
      panel.addEventListener('change',handle)
    }
  }
  window.studyFeatures['Anth-25']={title:'选一枚印和核整册印谱，怎样分工？',menu,render,mount}
})()
