;(()=>{
  'use strict'
  const menu=[
    ['experiment','退场后再敲一次钟'],
    ['bell-score','两拍怎么变回去'],
    ['bell-clock','能拆掉旧钟了吗'],
    ['bell-poster','去前厅看一眼'],
    ['bell-proof','哪些承诺有证据'],
    ['bell-weave','织坊最早几点能收工']
  ]
  const btn=(id,label,attr='')=>`<button type="button" data-c16="${id}" ${attr}>${label}</button>`
  const choices=(...items)=>'<div class="ft-actions">'+items.join('')+'</div>'
  const main=(id,label)=>btn(id,label,'class="ft-primary"')
  const pick=(id,label,on)=>btn(id,label,'aria-pressed="'+!!on+'"')
  const field=(key,label,items,value)=>`<label class="c16-select"><span>${label}</span><select name="c16-${key}" data-c16="${key}">${Object.entries(items).map(([k,t])=>`<option value="${k}"${k===value?' selected':''}>${t}</option>`).join('')}</select></label>`
  const note=text=>'<p class="ft-note">'+text+'</p>'
  const refs=(...links)=>'<p class="ft-source c16-links">'+links.join(' ')+'</p>'
  const link=(url,label)=>'<a href="#'+url+'">'+label+'</a>'
  const src=(anchor,label)=>link('source/DS-16/'+anchor,label)
  const page=(n,text)=>`<button type="button" class="ft-text" data-exhibit="${[34,40,58,59,60,61,62,63,64,66,67,68,69].indexOf(n)}" aria-haspopup="dialog">${text} <span aria-hidden="true">⤢</span></button>`
  const crop=(n,box,label)=>`<svg class="c16-paper" role="img" aria-label="${label}" viewBox="${box}"><image href="local-media/DS-16/p${n}.png" width="1335" height="1887" preserveAspectRatio="none"/></svg>`
  const say=(s,h,t)=>{s.result={h,t}}
  const reply=(s,key)=>s.result?`<div class="c16-feedback"><strong data-c16-focus="reply" tabindex="-1" aria-describedby="c16-${key}-text">${s.result.h}</strong><p id="c16-${key}-text">${s.result.t}</p></div>`:''
  const fold=(id,title,body)=>`<details data-c16-log="${id}"><summary>${title}</summary>${body}</details>`
  const log=(id,title,items)=>items.length?fold(id,title+' · '+items.length+' 条','<ol class="c16-log">'+items.map(t=>'<li>'+t+'</li>').join('')+'</ol>'):''
  const top=t=>'<strong tabindex="-1" data-c16-focus="top" class="c16-head">'+t+'</strong>'
  const start=(make,s,extra={})=>Object.assign(s,make(),{saved:s.saved},extra)
  const who={c:'字幕',p:'提词'}
  const together=ids=>ids.length?ids.map(x=>who[x]).join('、'):'无'
  const turns={cp:'先字幕，后提词',pc:'先提词，后字幕'}
  const cleanup={tail:'删公共表的末行',own:'按自己的登记号删除'}
  const forecast={c:'只有字幕',p:'只有提词',both:'两边都响',none:'谁也不响'}
  const launch=()=>({order:'cp',cut:'tail',out:[],lost:[],guess:'',heard:null,log:[],saved:[],result:null})
  const ticket=(s,x)=>s.order.indexOf(x)+41
  const remain=(s,field)=>[...s.order].filter(x=>!s[field].includes(x))
  function actBell(s,k,v){
    if(k==='renew'){
      const unfinished=s.heard===null?['未试响。'+turns[s.order]+'。'+cleanup[s.cut]+'。'+s.log.join(' ')]:[]
      start(launch,s,{order:s.order,cut:s.cut,saved:s.saved.concat(unfinished)})
      return 'top'
    }
    if(k==='order'||k==='cut'){s[k]=v;return k}
    if(k.startsWith('guess-')){
      s.guess=k.slice(6)
      return k
    }
    if(k.startsWith('retire-')){
      const id=k.slice(7),no=ticket(s,id)
      if(s.out.includes(id)){
        say(s,'同一个清理函数没有再执行。',who[id]+'交出的第 '+no+' 号清理函数已经调用过一次。armed 标记只防重复执行，不能检查上一次删对了谁。')
      }else{
        const live=remain(s,'lost')
        const fired=s.cut==='tail'?live.at(-1):id
        s.out.push(id);s.lost.push(fired)
        s.heard=null
        say(s,who[id]+'已退场，登记表剩 '+(live.length-1)+' 行。','按“'+cleanup[s.cut]+'”移除了第 '+ticket(s,fired)+' 号。请敲钟查一次实际响应。')
      }
    }else if(k==='ring'){
      const heard=remain(s,'lost'),expected=remain(s,'out')
      const answer=heard.length===2?'both':heard[0]||'none'
      const bad=heard.filter(x=>s.out.includes(x)),miss=expected.filter(x=>!heard.includes(x))
      const good=bad.length===0&&miss.length===0
      s.heard=heard
      const got=s.guess?'你猜“'+forecast[s.guess]+'”，'+(answer===s.guess?'这次猜中了。':'和试响不同。'):''
      const why=good?(expected.length?(s.cut==='tail'?'这次退场的人恰好排在末尾。换个登记次序再验。':'按原号移除了退场者，另一行还能收到钟声。'):'两项都已退出。最后的空表本身，说明不了中途有没有删错。'):
        '漏掉了还在用的'+together(miss)+'，已经退场的'+together(bad)+'反而收到钟声。清理删的是别人的那一行。'
      say(s,'试响 · '+forecast[answer]+'。',got+why)
      s.saved.push(turns[s.order]+'。'+cleanup[s.cut]+'。退场顺序为'+together(s.out)+'。'+got+'应当响应的有 '+together(expected)+'，实际响应的有 '+together(heard)+'。')
      s.guess=''
    }
    s.log.push(s.result.h+' '+s.result.t)
    return 'reply'
  }
  function stage(s){
    const row=id=>s.lost.includes(id)?'已划去':'还登记着'
    const cue=id=>s.heard===null?'未试响':s.heard.includes(id)?'有响应':'安静'
    const cols=['c','p'].map((id,i)=>{
      const present=!s.out.includes(id)
      const live=!s.lost.includes(id)
      const marked=s.heard?.includes(id)
      const x=i?202:8
      const speaker=id==='c'?'<rect x="17" y="113" width="58" height="28" rx="3"/><path d="M25 123h42m-42 9h29"/>':
        '<path d="M22 141v-27l23 3 25-3v27l-25 3-23-3Zm23-24v27m-17-21 11 1m-11 6 11 1m11-7 13-1m-13 8 13-1"/>'
      return `<g transform="translate(${x},0)">
        <path class="c16-cord" d="M46 26V74" ${live?'':'stroke-dasharray="3 5"'} />
        <rect class="c16-tag" x="5" y="49" rx="3" width="82" height="28"/>
        <text x="46" y="68">${who[id]} ${ticket(s,id)}</text>
        ${live?'':'<path class="c16-cross" d="M3 77 88 48"/>'}
        <g class="${present?'c16-seat':'c16-off'}" stroke-linejoin="round">${speaker}</g>
        ${marked?'<path class="c16-flash" d="m24 103-7-9m29 6V89m22 14 7-9"/>':''}
        <text x="46" y="166">${cue(id)}</text>
      </g>`
    }).join('')
    const describe=[...s.order].map(x=>who[x]+' '+ticket(s,x)+' 号，'+row(x)+'，'+cue(x)).join('。')
    return `<figure class="c16-stage">
      <svg viewBox="0 0 302 179" role="img" aria-label="${describe}">
        <path class="c16-rig" d="M6 18h290m-290 8h290M14 9v25M288 9v25M151 26v18"/>
        <g class="c16-bell">
          <path d="M145 49v-5a6 6 0 0 1 12 0v5m-12 37a6 6 0 0 0 12 0"/>
          <path d="M126 85q7-7 7-19a18 18 0 1 1 36 0q0 12 7 19Z"/>
          <path d="M130 79h42m-30-14q1-7 7-9"/>
        </g>
        ${s.heard?'<path class="c16-flash" d="m116 60-9-5m9 17-12 3m82-15 9-5m-9 17 12 3"/>':''}
        ${cols}
        <text x="151" y="117">报幕钟</text>
      </svg>
      <figcaption>按登记先后排　${[...s.order].map(x=>`<span data-c16-entry="${x}">${ticket(s,x)} ${who[x]} · ${s.out.includes(x)?'已退场':'在场'} · ${row(x)}</span>`).join('')}</figcaption>
    </figure>`
  }
  function bellView(s){
    const before=!s.out.length
    const active=remain(s,'out')
    const pickNext=before||s.heard!==null&&active.length>0
    const ctl=before?`<div class="c16-fields">${field('order','登记次序',turns,s.order)}${field('cut','两个插件都这样清理',cleanup,s.cut)}</div>`:
      note(turns[s.order]+'。'+cleanup[s.cut]+'。')
    return `${top('鹭江剧场 · 第二幕试响')}${stage(s)}${ctl}
      ${reply(s,'bell')}
      ${pickNext?`<p>${before?'挑一个插件退场。':'让最后一位也退场。'}你预计退场后谁会响应？</p>
        ${choices(...Object.entries(forecast).map(([k,t])=>pick('guess-'+k,t,s.guess===k)))}
        ${choices(...active.map(x=>btn('retire-'+x,'让'+who[x]+'退场',s.guess?'class="ft-primary"':'disabled')))}`:''}
      ${!before?choices(s.heard===null?main('ring','敲一下报幕钟'):'',btn('retire-'+s.out.at(-1),'再调用刚才的清理函数'),btn('renew','留着记录，重排一场')):''}
      ${log('crew','这场发生了什么',s.log)}${log('bells','对照试响',s.saved)}`
  }

  // One private numeric value. Both inverses are valid on their own.
  const music=()=>({n:6,used:[],saved:[],result:null})
  const undoNotes={g:'减一拍',h:'减半'}
  function actMusic(s,k){
    if(k==='replay'){start(music,s);return 'top'}
    const op=k.slice(-1)
    const previous=s.n
    s.n=op==='g'?s.n-1:s.n/2
    s.used.push(op)
    const full=s.used.length===2
    const total=s.n===2
    say(s,previous+' 拍 → '+s.n+' 拍',!full?'还剩一项清理，接着算。':total?
      '先撤翻倍，再撤加一。按第 36 页和表 1 写成 g ∘ h，先算右边，确实回到了两拍。':
      '只差半拍，却没回到原值。若逐字套第 59 页算法 1 第 6 行，第二步合成 h ∘ g，按同页的符号说明就会先减一。')
    if(full)s.saved.push(s.used.map(x=>undoNotes[x]).join('，再')+'，最后 '+s.n+' 拍。'+(total?'合上原谱。':'多了半拍。'))
    return 'reply'
  }
  function bar(n){
    return `<span class="c16-beats" aria-hidden="true">${Array.from({length:Math.ceil(n)},(_,i)=>'<i class="'+(i+1>n?'c16-half':'')+'"></i>').join('')}</span>`
  }
  function musicView(s){
    return `${top('幕间等候 · 原谱两拍')}
      <div class="c16-staff"><div>加一拍 ${bar(3)} <b>3 拍</b></div>
      <div>再翻倍 ${bar(6)} <b>6 拍</b></div>
      <div>当前 ${bar(s.n)} <b>${s.n} 拍</b></div></div>
      ${reply(s,'music')}
      ${choices(...Object.entries(undoNotes).map(([k,t])=>btn('score-'+k,k+' · '+t,s.used.includes(k)?'disabled':'')),s.used.length?btn('replay','从六拍再算一次'):'')}
      ${log('score','对照手算',s.saved)}`
  }

  // Deterministic cuts through the rules on pp.34–37. The two realms
  // are fixed for a run. Neither listener is a child of the provider.
  const scopes={other:'小厅的钟',same:'主厅的钟'}
  const local={on:'在用',exit:'退出中',load:'加载中',off:'未启动',error:'失败待修订'}
  const hub={on:'可供新用',exit:'停止新供',off:'清理完毕',gone:'已移出'}
  const actor=(name,id,uid)=>({name,id,uid,phase:'on',sample:60,starts:1,token:true})
  const booth=(scope='other')=>({
    scope,clock:'on',retired:false,uid:31,bpm:60,format:false,
    c:actor('字幕',51,31),p:actor('提词',52,scope==='same'?31:20),
    log:[],saved:[],result:null
  })
  const ids=['c','p']
  const isMain=(s,x)=>x==='c'||s.scope==='same'
  const source=(s,x)=>isMain(s,x)?s.clock==='on'?s.uid:null:20
  const heldBy=s=>ids.filter(x=>s[x].uid===s.uid)
  const clockName=n=>n?'钟 '+n:'无'
  const inspectClock=(s,x)=>{
    const a=s[x],now=source(s,x)
    const value=a.uid===20?60:s.bpm
    const str=s.format&&x==='c'?'每分钟 '+value+' 拍':value+' BPM'
    return who[x]+'新查 → '+clockName(now)+'。'+(a.uid?
      '本轮还握着'+clockName(a.uid)+'，读到 '+str+'，开工时抄的是 '+a.sample+'。':
      '当前没有已绑定的钟，不能拿别人的读数算作自己的。')
  }
  function actBooth(s,k,v){
    if(k==='scope'){Object.assign(s,booth(v),{saved:s.saved});return k}
    if(k==='again'){
      Object.assign(s,booth(s.scope),{saved:[...s.saved,s.log.join(' ')]})
      return 'top'
    }
    const old=s.uid
    const [op,x]=k.split('-'),a=s[x]
    const waiting=heldBy(s)
    const clock=clockName(old)
    const names=together(waiting)
    if(k==='tempo'){
      s.bpm=s.bpm===60?72:60
      const sample=s.c.sample===null?'字幕实例 '+s.c.id+' 此刻没有登记的读数。':'字幕本轮抄下的 '+s.c.sample+' BPM 仍保留。'
      say(s,clock+'就地调到 '+s.bpm+'。','提供者编号没变，不会仅因此重载。'+sample+'再查一下两位插件各自能读到什么。')
    }else if(k==='format'){
      s.format=!s.format
      say(s,'只改字幕下次读数的写法。','字幕访问时'+(s.format?'用中文显示拍速':'用 BPM 显示拍速')+'。这个 intercept 例子只改显示，主厅和小厅的绑定都不动。')
    }else if(k==='ask'){
      say(s,'两位插件各查一次。',ids.map(id=>inspectClock(s,id)).join(' '))
    }else if(k==='request'){
      s.retired=true
      say(s,'O-Retire · 已申请撤掉'+clock+'。','这条规则只记退役请求。这里停在下一条规则发生前，主厅仍在供钟。')
    }else if(k==='stop'){
      s.clock='exit'
      say(s,'L-Leave · '+clock+'不再接新客。',waiting.length?
        '旧表仍有'+names+'。新来的主厅插件现在找不到钟。试试谁能先清理。':
        '主厅已经没有人握着旧绑定。其他厅同名的钟仍照常供用。')
    }else if(k==='close'){
      if(s.clock==='on')say(s,'钟还在供用，不能清理。',s.retired?'退役请求已经记下，但还没停供。':'还没提出退役请求。')
      else if(waiting.length)say(s,'清理被挡住了。',names+'还握着'+clock+'。它们退出时要用原来的钟归还登记，不能在它们之前拆掉。')
      else{
        s.clock='off'
        say(s,'L-Unload · '+clock+'已经清空。','最后一份旧绑定已归还。主厅的钟不再占用资源，退役条目仍在册。')
      }
    }else if(k==='remove'){
      s.clock='gone'
      say(s,'O-Remove · '+clock+'移出名册。','这个条目已退役、未运行、没有绑定和子项。现在主厅的钟位空了。')
    }else if(k==='replace'){
      if(s.clock!=='gone')say(s,'主厅的钟位仍有人占。',clock+'还在名册。这个例子同厅同键只容许一个提供者，停供和移出要分别查。')
      else{
        s.uid++;s.clock='on';s.retired=false
        say(s,clockName(s.uid)+'装好，仍是 '+s.bpm+' BPM。','这里合并了新钟的登记、加载和就绪。读数相同，编号已变。等待主厅钟的插件可以重新加载，失败项仍需修订。')
      }
    }else if(op==='leave'){
      if(source(s,x)===a.uid)say(s,who[x]+'的钟仍在供用。','它用的是'+clockName(a.uid)+'。'+(isMain(s,x)?'这座钟还未停供。':'这座小厅钟不受主厅影响。')+'本场只演练换钟引起的退出。')
      else{
        a.phase='exit'
        say(s,'L-Leave · '+who[x]+'开始退出。','接下来的清理还需要'+clockName(a.uid)+'。此刻能读旧钟，不能用它启动新插件。')
      }
    }else if(op==='return'){
      const selected=clockName(a.uid)
      a.uid=null;a.phase='off';a.token=false;a.sample=null
      const left=heldBy(s)
      say(s,'L-Unload · '+who[x]+'已归还登记。','用'+selected+'解除登记，清理后才放开旧绑定。'+(left.length?'还在等'+together(left)+'。':'已经没人握着这座旧钟。'))
    }else if(op==='load'||op==='revise'){
      const revise=op==='revise'
      if(revise){
        const last=a.id
        a.id+=10;a.starts=0;a.phase='off'
        if(!source(s,x))say(s,who[x]+'修订为实例 '+a.id+'。','原实例 '+last+' 的失败记录留在经过里。新实例还缺主厅钟，先等。')
      }
      if(source(s,x)){
        a.phase='load';a.uid=source(s,x);a.starts++;a.sample=s.bpm;a.token=true
        say(s,(revise?'修订后重插。':'')+'L-Begin → L-Iter · '+who[x]+'加载中。','实例 '+a.id+' 向'+clockName(a.uid)+'登记，记住了如何归还。下一步校对正在进行。可以让它完成，也可以先撤钟。')
      }else if(!revise)say(s,who[x]+'暂时开不了工。','主厅没有对新调用可用的钟。不能借小厅的同名钟顶上。')
    }else if(op==='settle'){
      if(source(s,x)!==a.uid){
        a.phase='exit'
        say(s,'L-Divert · '+who[x]+'转去清理。','校对这一步已落定，没再登记资源。目标已变，这一轮没有进入在用状态。要用'+clockName(a.uid)+'归还先前那笔登记。')
      }else{
        a.phase='on'
        say(s,'L-Finish · '+who[x]+'开始工作。','校对结束，目标仍是'+clockName(a.uid)+'。本轮抄下的数字为 '+a.sample+'，看的是提供者身份有没有变。')
      }
    }else if(op==='fail'){
      const owner=clockName(a.uid)
      a.phase='error';a.uid=null;a.sample=null;a.token=false
      say(s,who[x]+'实例 '+a.id+' 校对失败，已清理并记录错误。','这一轮先进入退出状态，用'+owner+'撤掉自己的登记，再清空绑定。校对本身没有留下改动。另一位插件没有被连带重启。')
    }else if(op==='retry'){
      say(s,'失败仍记在实例 '+a.id+' 上。','本次没有新登记。相同的失败实例不会自动反复开工。')
    }
    const record=s.result.h+' '+s.result.t
    if(!s.log.length)s.log.push('开场。字幕用主厅钟 31。提词用'+scopes[s.scope]+' '+s.p.uid+'。')
    s.log.push(record)
    return 'reply'
  }

  function boothView(s){
    const name=clockName(s.uid)
    const on=s.clock==='on',released=s.clock==='off',empty=s.clock==='gone'
    const lead=empty?'主厅 · 钟位空着':'主厅 · '+name+' · '+hub[s.clock]+(on&&s.retired?'，已申请退役':'')
    const track=id=>{
      const a=s[id]
      const area=isMain(s,id)?'主厅':'小厅'
      const pos=source(s,id)
      return `<div class="c16-rail" data-c16-actor="${id}" data-phase="${a.phase}">
        <div><b>${a.name} ${a.id}</b><span>${area} · ${local[a.phase]}</span></div>
        <div><span>新查</span><b>${clockName(pos)}</b></div>
        <div><span>已绑定</span><b>${clockName(a.uid)}</b></div>
        <div class="c16-sample">本实例已开工 ${a.starts} 次 · ${a.token?'已登记，抄下 '+a.sample+' BPM':'没有登记'}</div>
      </div>`
    }
    const work=id=>{
      const a=s[id],label=a.name
      if(a.phase==='on')return btn('leave-'+id,'让'+label+'随旧钟退出')
      if(a.phase==='exit')return main('return-'+id,label+'归还登记')
      if(a.phase==='off')return btn('load-'+id,'启动'+label)
      if(a.phase==='error')return btn('retry-'+id,'等'+label+'自动重试')+btn('revise-'+id,'修订并重插'+label)
      return btn('settle-'+id,'让'+label+'完成校对')+(source(s,id)===a.uid?btn('fail-'+id,'让'+label+'校对失败'):'')
    }
    const btnHub=on?(s.retired?main('stop','主厅旧钟停供'):main('request','申请撤走主厅钟')):released?main('remove','把旧钟移出名册'):''
    return `${top(lead)}
      ${s.log.length?note('开场时，提词接'+scopes[s.scope]+'。换接法可另排一场。'):field('scope','开场时，提词接哪一座？',scopes,s.scope)}
      <div class="c16-tower" data-c16-clock="${s.clock}">
        <div>主厅 · ${empty?'空':name}<b>${released||empty?'未留钟面':s.bpm+' BPM'}</b></div>
        <div>小厅 · 钟 20<b>60 BPM</b></div>
      </div>
      <div class="c16-tracks">${ids.map(track).join('')}</div>
      ${reply(s,'booth')}
      ${choices(btnHub,on||s.clock==='exit'?btn('close','清理主厅旧钟'):'',btn('replace','同拍速装一座新钟'))}
      ${choices(...ids.map(work))}
      ${choices(btn('ask','各读一次钟'),on?btn('tempo','原钟调到 '+(s.bpm===60?72:60)+' BPM'):'',btn('format',s.format?'字幕改回 BPM':'字幕读数改成中文'))}
      ${s.log.length?choices(btn('again','留档，重选开场接法','class="ft-text"')):''}
      ${log('steps','本场经过',s.log)}${log('past','以前各场的经过',s.saved)}`
  }

  // A closed world: observation copies the foyer's ledger. Recovery never
  // writes that ledger and a subsequent notice cannot rewrite a prior copy.
  const poster=()=>({step:'one',first:1,second:1,wall:[],sent:false,rejected:false,corrected:false,copies:[],log:[],saved:[],result:null})
  const shown=n=>n===2?'新版明晚启用':'更正 · 明晚沿用原版'
  const versions=s=>'字幕第 '+s.first+' 版，提词第 '+s.second+' 版'
  const line=list=>list.length?list.map((n,i)=>(i+1)+'　'+shown(n)).join(' ／ '):'没有新告示'
  function actPoster(s,k){
    if(k==='newrun'){
      start(poster,s,{saved:[...s.saved,s.log.join(' ')]})
      return 'top'
    }
    if(k==='first'){
      s.first=2;s.step='half'
      say(s,'字幕新版已就绪。','备份已经留好。提词入口还没导入。现在可以把预告交给前厅，也可以再等。')
    }else if(k==='commit'){
      s.step='ready';s.second=2
      say(s,'两个入口都已换好。','第二项导入成功，本例的上台核对也通过。'+(s.rejected?'之前的告示已退回，要另行安排发布。':s.wall.length?'前厅已贴的预告现在与后台相符。':s.sent?'已有一笔交付请求，先查前厅。':'现在可以把预告交给前厅。'))
    }else if(k==='reject'){
      s.first=1;s.step='back'
      say(s,'提词导入失败，两个入口已从备份重建。','模块缓存与组件回到原版。'+(s.rejected?'巡场已确认那一张退回，未上墙。':s.wall.length?'巡场已见到新版预告。后台恢复不会把它摘掉。':s.sent?'之前已交出的预告，要到前厅另外查。':'预告仍在后台，随这次换版一起作废。'))
    }else if(k==='publish'||k==='amend'){
      const correction=k==='amend'
      if(correction)s.corrected=true
      else s.sent=true
      say(s,correction?'已交出一条更正。':'已交出预告。','这里只记申请。请现场核对，之前看过的抄本不会更新。')
    }else if(k==='look'||k==='rejectNotice'){
      if(k==='rejectNotice')s.rejected=true
      if(s.sent&&!s.rejected&&!s.wall.length)s.wall.push(2)
      if(s.corrected&&s.wall.length===1)s.wall.push(1)
      const text=versions(s)+'。前厅抄本 · '+line(s.wall)+'。'+(s.rejected?'登记员确认预告原件退回，未张贴。':'')
      s.copies.push(text)
      const msg=s.wall.length===2?'两条都留着。更正说明明晚的安排，不能抹去第一张。':
        s.wall.length?s.step==='back'?'后台已经恢复，前厅仍留有新版预告。可以追加更正。':
          s.step==='ready'?'这次公告与已核对的版本相符。':'前厅已经有新版预告，第二项还没试。':
          s.rejected?(s.step==='ready'?'后台新版已经就绪，原先交出的告示没有贴出。':'预告未上墙，没有旧公告要更正。'):
          s.step==='back'?'这次后台恢复时，前厅没有新版告示要更正。':'截至这一眼，前厅没有新告示。'
      say(s,'巡场第 '+s.copies.length+' 次。',text+msg)
    }
    s.log.push(s.result.h+' '+s.result.t)
    return 'reply'
  }
  function posterView(s){
    const before=s.step==='one',half=s.step==='half',back=s.step==='back'
    const visible=s.copies.at(-1),pending=s.sent&&!s.wall.length&&!s.rejected
    return `${top('后台 · '+versions(s))}
      <dl class="c16-copy">
        <div><dt>本次交出</dt><dd>${Number(s.sent)+Number(s.corrected)} 条申请${pending||s.corrected&&s.wall.length===1?' · 最近一条待查':''}</dd></div>
        <div><dt>最近一次巡场</dt><dd>${visible||'还没去前厅'}</dd></div>
      </dl>
      ${reply(s,'poster')}
      ${choices(before?main('first','备份，先换字幕'):'',!back&&!before&&!s.sent?btn('publish','交出新版预告'):'',
        half?btn('commit','让提词也换好')+btn('reject','提词新版导入失败'):'')}
      ${pending?note('选一种巡场结果来试。内部的换版记录在两种情况下相同。'):''}
      ${choices(btn('look',pending?'巡场看见预告已贴':'去前厅抄一次'),pending?btn('rejectNotice','巡场确认预告退回'):'',
        back&&s.wall.length===1&&!s.corrected?btn('amend','再交一条更正'):'')}
      ${log('copies','按时间翻看抄本',s.copies)}${log('out','本次换版',s.log)}
      ${s.log.length?choices(btn('newrun','留档，另试一次换版','class="ft-text"')):''}
      ${log('posters','对照以前的换版',s.saved)}`
  }

  const looms=['织边机','印花机','绣字机']
  const links={east:'东间 S6',west:'西间 S9'}
  const samples={desk:'样布还收在坊内，未外送',show:'展柜有签收单，样布已展出',wait:'已交给跑腿的人，尚无签收记录'}
  const nextStep={drop:'撤下坊内草样就够了',fix:'请展柜补贴更正',check:'先向展柜查件'}
  const times=['16:00','16:02','16:05','16:08']
  const weave=()=>({line:'west',cloth:'wait',chosen:[],time:'',todo:'',saved:[],result:null})
  const routes=s=>['east','east',s.line]
  function actWeave(s,k,v){
    s.result=null
    if(k==='line'){s.line=v;s.chosen=[];s.time='';return k}
    if(k==='cloth'){s.cloth=v;s.todo='';return k}
    const [op,x]=k.split('-')
    if(op==='mark')s.chosen=s.chosen.includes(+x)?s.chosen.filter(i=>i!==+x):[...s.chosen,+x]
    if(op==='time')s.time=times[+x]
    if(op==='cloth')s.todo=x
    if(k!=='plan')return k
    const missing=[!s.chosen.length?'要等的机台':'',!s.time?'清理时刻':'',!s.todo?'样布处理':''].filter(Boolean)
    if(missing.length){
      say(s,'交班单还缺内容。','补上'+missing.join('、')+'，再来推演。')
      return 'reply'
    }
    const target=routes(s).map((_,i)=>i).filter(i=>routes(s)[i]==='east')
    const omit=target.filter(i=>!s.chosen.includes(i))
    const extra=s.chosen.filter(i=>!target.includes(i))
    const remaining=target.filter(i=>times[i+1]>s.time)
    const right=times[target.at(-1)+1]===s.time
    const counts=!omit.length&&!extra.length
    const isOut=s.cloth==='show',unknown=s.cloth==='wait'
    const good=s.todo===(unknown?'check':isOut?'fix':'drop')
    const clear=remaining.length?s.time+' 还有'+remaining.length+' 台握着东间的色谱，清理会被挡住。':
      !right?'到 '+s.time+' 已能清理，但东间更早就收齐了。':'时刻合适，最后一份东间登记刚好归还。'
    const marked=counts?'机台都圈对了。':extra.length?'圈进了另一间的机器。看它启动时记下的实例号。'+(omit.length?'东间也有遗漏。':''):
      '漏了 '+omit.length+' 台。它们退场时还要用启动时的那份色谱。'
    const cloth=good?(unknown?'样布先查件的安排可以留。':isOut?'追加更正的安排可以留。':'坊内撤下草样的安排可以留。'):
      unknown?(s.todo==='fix'?'还不能断定样布已在展柜。':'样布已离坊，内部清理不能证明它没到。'):
      isOut?(s.todo==='drop'?'展柜已展出，撤回坊内草样不会改变展柜。':'展柜已有对应签收，也已展出。再查一遍还没纠正错色。'):
      '这张样布没有出门。给展柜添一件事反而会让外人误以为已经发过。'
    const ok=counts&&right&&good
    say(s,ok?'交接成立。':'再核一次交接。',clear+' '+marked+' '+cloth)
    s.saved.push('绣字机接'+links[s.line]+'。'+samples[s.cloth]+'。等'+[...s.chosen].sort().map(i=>looms[i]).join('、')+'。选 '+s.time+'，'+nextStep[s.todo]+'。'+s.result.h+' '+s.result.t)
    return 'reply'
  }
  function weaveView(s){
    const rows=routes(s).map((r,i)=>pick('mark-'+i,`<b>${s.chosen.includes(i)?'✓ ':''}${looms[i]}</b> <span>${links[r]}</span> <span>${times[i+1]}</span>`,s.chosen.includes(i)))
    return `${top('织坊 · 东间旧色谱 S6 已停供')}
      <div class="c16-fields">${field('line','复原开工时绣字机的接线',links,s.line)}${field('cloth','错色样布的下落',samples,s.cloth)}</div>
      <p>点出东间必须等的全部机台。</p>
      <div class="c16-machines"><div><span>机台</span><span>开工绑定</span><span>归还完毕</span></div>${rows.join('')}</div>
      <p>最早几点能清理 S6？</p>${choices(...times.map((t,i)=>pick('time-'+i,t,s.time===t)))}
      <p>错色样布怎样处理？</p>${choices(...Object.entries(nextStep).map(([k,t])=>pick('cloth-'+k,t,s.todo===k)))}
      ${choices(main('plan','按这张单交班'))}${reply(s,'weave')}${log('weaves','核对先前的交班单',s.saved)}`
  }
  const rooms={
    bell:[launch,bellView,actBell,'重开试响'],
    music:[music,musicView,actMusic,'还原原谱练习'],
    booth:[booth,boothView,actBooth,'重开两厅'],
    poster:[poster,posterView,actPoster,'重开换版'],
    weave:[weave,weaveView,actWeave,'重开织坊']
  }
  function draw(key,s,back){
    const [,view,,label]=rooms[key]
    return view(s)+`<div class="c16-restore">${btn('undo','退一步',back?'':'disabled')}${btn('reset',label,'class="ft-reset"')}</div>`
  }
  const scene=key=>`<div class="c16-scene"><div data-c16-scene="${key}">${draw(key,rooms[key][0](),false)}</div><div class="c16-live" role="status" aria-atomic="true"></div></div>`

  function render(){
    return `<section id="experiment">
      <h2>退场之后，敲一下报幕钟</h2>
      <p class="ft-intro">第二幕要临时关掉字幕，提词照常。两个插件都给报幕钟登记了监听器，钟响就各答一声。你来卸一个，再听还有谁答。</p>
      ${scene('bell')}
      ${note('剧场和织坊均为虚构，只在内存里演练。试响用图和字显示，不播放音频。退一步只改本区的推演，不能撤销现实里的操作。')}
      <p>重排一场，只换登记次序，仍让字幕退场。再试试每次登记都记住自己的号码。两场都剩一行，能向提词员保证什么？</p>
      <h3>把“能撤掉”说得更准确些</h3>
      <p>北京大学和 DeepSeek-AI 的三位作者在 Cordis 论文里问，能否在运行中换掉一个组件，保留其余组件做过的事？对一笔登记，<b>effect</b> 是它给环境添了什么。组件同时交出一个清理函数，运行时替它保管，退出时再调用。</p>
      <p>只用一张空表试，加一行再删末行，确实能回到空表。难处在两人交错动笔。按第 29 页的例子，每次登记各占一行，清理只认本行。这里让每个应答者独立报到，先后次序不影响别人听见的内容。</p>
      <p>若字幕和提词串起来改写同一句台词，情形就变了。一个在句尾添“家”，另一个把收到的话说两遍。给它们一个“归”字，换序会得到“归家归家”或“归归家”。行号找得再准，观众仍听得出先后。这样的顺序应由同一个插件安排，或把前后需要的服务说清楚。</p>
      ${refs(src('s2-1','第 23、28–30 页 · 怎样才算相同'),page(59,'第 59 页 · 谁负责验证清理函数'),link('learn/2/7/sec-7-2','工程 · 更换插件时验什么'))}
    </section>
    <section id="bell-score">
      <h2>把六拍还原成原谱上的两拍</h2>
      <p>现在只看字幕插件内部。它改过一个自己独用的数。幕间原本等两拍，先加一拍，再把等候翻倍。两项清理分别叫 g 和 h。每项只能用一次，你会先用哪个？</p>
      ${scene('music')}
      <h3>拿印刷原页验算</h3>
      <figure class="c16-equations">
        <div>${crop(40,'194 986 945 408','表 1 节选。L-Iter 及 L-Finish 把已有的 g 和新一步的 h 合成 g ∘ h。')}
          <figcaption>第 40 页表 1。g 是先前积累的清理，h 是刚拿到的清理。${page(40,'展开表 1')}</figcaption></div>
        <div>${crop(59,'150 744 1035 332','算法 1 上文规定 f ∘ g 先做 g。第 6 行写作 inverse ← value ∘ inverse。')}
          <figcaption>第 59 页算法 1。value 是这次拿到的清理，inverse 是此前积累的。${page(59,'展开算法 1')}</figcaption></div>
      </figure>
      ${fold('compose','对读这两处记号',`<p>按第 59 页上方给出的约定，<b>f ∘ g</b> 从右往左算。第 36 页与表 1 的 g ∘ h 先执行新收到的 h。若把同一组清理代进算法 1 第 6 行，第二次得到 h ∘ g，先执行了 g。</p>
        <p>正文在第 36、59、62 页都明确说后进先出。本站据正文和表 1 演练。这个分歧来自归档论文的记号，不能据此断言某一版软件执行错了。第 60 页的 armed 标记另管一件事，同一份清理至多触发一次。</p>`)}
      <p>按相反顺序撤掉本插件里的两步，解决的是<b>时间可组合性</b>的一部分。要让两个插件也能交错，还得查同一服务上的操作会不会改变彼此的结果、清理办法和后续步骤。原文第 59 页明说，运行时不会替作者证明这些条件。</p>
      ${refs(page(58,'表 2 · 公式怎样落到 ctx.effect'),src('s2-3','第 46–48 页 · 恢复的范围'))}
    </section>
    <section id="bell-clock">
      <h2>旧钟不再接人，还能拿它归还登记吗？</h2>
      <p>回到各按原号清理的剧场。这次要换主厅的钟。两厅的服务都叫“报幕钟”，都走每分钟 60 拍。字幕固定接主厅，提词可以在开场前选厅。先申请撤钟，再试着直接清理。</p>
      <figure class="c16-cycle">
        ${crop(34,'224 731 887 329','论文图 1。空节点与 Inactive 之间能插入和移出。从 Inactive 开始加载 Reloading，完成到 Active，中途改道或启用后离开都到 Unloading，清理后回到 Inactive。')}
        <figcaption>原图 1 · 空圆点表示名册里还没有这份实例。未启动、加载中、在用、退出中占四个位置。另有一项退役申请，只改标记，图上没画。${page(34,'第 34 页原图')}</figcaption>
      </figure>
      ${scene('booth')}
      ${note('这是一种合法的先后次序。把系统自动推进的步骤停下，交给你逐项试。字幕和提词各有自己的实例，彼此没有父子关系。每场的接线固定。新查只看当前可供新用的钟，已绑定写的是这一轮开工时选中的钟。')}
      <p>提词接小厅跑一次，接主厅再跑一次。两次都在字幕归还后清理主厅钟。还要等谁？装好新钟后重启字幕，趁校对没完成再撤钟。另试校对失败，看看哪一笔登记需要退，哪一位仍能工作。</p>
      <h3>顺着这三行读一次卸载</h3>
      <p>需要用什么，论文叫 <b>coeffect</b>。插件在 <code>inject</code> 里声明“报幕钟”，Cordis 把键名解析到它所在的作用域，再找提供者。这个运行中的插件实例叫 <b>Fiber</b>。声明缺了一项就要等。已具备的依赖后来变了，运行时也要重新判断。</p>
      <ol class="c16-lines">
        <li><b>第 14 行</b>　开工时把实际接上的提供者记进 <code>committed</code>。字幕用 31 号钟，它退出时仍靠这个编号归还登记。${page(62,'算法 5 前半')}</li>
        <li><b>第 10 行</b>　旧钟进入退出状态，就从新用户可选的钟里拿掉。旧绑定还留着。新目标 <code>target</code> 与本轮绑定可以暂时不同。</li>
        <li><b>第 25–28 行</b>　旧钟先等使用它的插件退出，再调用自己的清理函数，最后放开它自己的依赖。小厅同名服务有独立的钟。${page(63,'算法 5 后半')}</li>
      </ol>`
      +`<p>在这里，<b>空间可组合性</b>取决于谁实际依赖谁。第 37 页还有个细节。父组件退出会带着子组件退役，等待清理的条件却看依赖绑定。不能光凭一棵父子树安排所有等待。</p>
      ${fold('managed','同一个编号，几种变化',`<p><b>改值。</b> 第 63 页用提供者的 uid 识别实例。原钟调快不会仅因此触发重载。开工时抄下的数字和现在读出的数字可能不同。换一座走得一样快的新钟，身份依然变了。</p>
        <p><b>换作用域。</b> <code>isolate</code> 改的是同名键查到哪一处。<code>intercept</code> 给访问附加信息，在例子里只改显示方法。实际迁移一组配置时，算法 7 还要检查提供者是否跟着移动、目标位置是否空着。两人一起迁走，和只迁一个人，结果会不同。</p>
        <p><b>旧视图。</b> 算法 6 说明 <code>ctx[key]</code> 沿实例链查已经承诺的绑定。直接用 <code>ctx.get(key)</code> 查存储，可能查到一份仍未物理删除的记录。面板的“新查”按当前在用的提供者判断，和直接查存储有区别。</p>
        ${refs(page(60,'算法 2 · 读写绑定'),page(61,'算法 3 · 通知谁'),page(64,'算法 6 · 查旧视图'),page(66,'算法 7 前半'),page(67,'算法 7 后半'))}`)}
      <p>加载时遇到变动，已经开始的异步步骤可能要先做完，拿回清理办法。第 37 页的 <code>L-Divert</code> 让它改道退出，免得先以“在用”接一批新客。第 56 页还区分了失败。若校对这一步抛错且没留下新改动，先前做完的步骤仍要清理。<code>FAILED</code> 记在该实例上，修订后另建实例再试。</p>
      ${refs(src('s2-4','从运行时到加载器'),link('source/DS-01/s2','对读 · Harness 里谁提供功能'))}
    </section>
    <section id="bell-poster">
      <h2>后台换回原版，前厅贴的是什么？</h2>
      <p>字幕和提词的两个入口都用到刚改过的排版模块。换版清单已经圈出这两项。前厅等一句“新版明晚启用”。你可以先交预告，也可以等两个入口都换好。试着让第二个入口导入失败，再去前厅核实。</p>
      ${scene('poster')}
      ${note('这场推演独立开场。两个入口逐项替换，假定备份可恢复。预告可能上墙也可能原件退回。若追加更正，假设下次巡场能看到它。巡场员每去一趟都记下当时的版号和告示。没有向任何人发送消息。')}
      <p>上一场靠谁在用哪座钟判断重载。这里的热模块替换（HMR）要看源文件之间的 <code>import</code>。算法 8 给改动相关的模块分类，没能判定的循环留在拒绝集合。算法 9 沿入口的导入关系找受影响的条目。算法 10 备份模块缓存，逐个替换。一项导入失败，就从备份重建清单中的全部条目。</p>
      <p>演练另外假定导入成功的两项也通过了上台检查。现实中，导入成功还要查运行结果。重建时，插件原来的私有内存也未必带得回来。第 80 页建议把要保留的状态放在寿命更长的依赖里。</p>
      <h3>哪一份记录可以撤？</h3>
      <p>第 70–71 页按具体位置划界。只有系统能独占修改且恢复原状的位置，才能纳入这套撤销。拿到一个通道留在本地的登记可以释放。沿它送出去的文字，外面可能已经看过了。</p>
      <p>我会把预告留到换版结果确定、允许发布后再交。如果已经交出，更正能改变接下来的安排，不能让第一次展示从未发生。原型 007 用本地事务保存待办，提交后再发。Anthropic 工作日简报还规定，没拿到明确成功的信号，就保留可能已经发出的判断。这些都是另加的业务约定。</p>
      ${refs(page(67,'算法 8 开头'),page(68,'算法 8–9'),page(69,'算法 10'),src('s2-5','第 71 页 · 暂扣与补偿'),link('source/DS-12/spool-store','原型 007 · 提交以后'),link('source/Anth-26/s2-3','简报 · 核对发送'),link('learn/1/4/sec-4-3','产品 · 停止的三个时间点'))}
    </section>
    <section id="bell-proof">
      <h2>什么样的“恢复原状”有依据？</h2>
      <p>论文把修改和依赖都交给同一套上下文 <code>ctx</code> 管理。每个组件声明需要什么、能提供什么，并把自己的修改和清理方法交出来。这样才能把登记表上的变化追到某一个实例。</p>
      <p><b>第 46–47 页。</b> 假设所有相关操作都受上下文管理，清理真的能还原，不同组件的操作互不干扰。撤掉其中一轮后，表应当与只保留其余操作的结果无法区分。比较的是接口允许的测试能否执行、结果是否相同。比如让提词应答，能揪出“总数正确却删错了人”。一次试响只能找反例，无法证明所有测试都通过。</p>
      ${fold('proof','还要满足什么，系统才能停稳？',`<p>第 49 页定理 73 要求依赖无环，出现过的实例名有限，每回加载的步数有上限 K，且只推进生命周期。若一个实例的目标变过 V 次，它的步数不超过 (K + 3) × (V + 1)。这是规则步数，不给出异步等待的秒数。两个插件若都等对方先提供服务，就可能一直都没启动。</p>
        <p>第 54–56 页的定理 80 比较相同编排操作及顺序下的不同调度。还要求组件激活后把承诺提供的项给齐，排除失败等情形。系统停稳时，允许重命名后可与按依赖顺序组装的结果对照。第 82 页特别说明，中间过程没有全局同步更新一轮的承诺。</p>
        <p>频繁切换后端时，第 71–72 页还提出 Service Broker。若使用者始终绑定同一位转接者，换背后的实现不需要重新绑定使用者。代价是还得安排切换前已接下的工作。第 75 页提醒，同名键也不能证明版本兼容。</p>`)}
      <p><b>第 5 页。</b> 作者在 2026 年 6 月 9 日按安装量取 VS Code 前 100 个扩展，其中 87 个有可执行代码，7 个声明依赖非内置扩展。两项都以 100 为分母，可以重叠。作者把少有显式依赖和宿主提供的固定扩展点联系起来。</p>
      <p><b>第 69–70 页。</b> Koishi 四年积累超过 4,000 个社区插件，机器人和浏览器控制台分别用这套思路。脚注 4 说案例用 Cordis v3，论文讲 v4。这里没有比较热更新省多少秒或减少多少故障。第 83 页也把 Agent 自行更新运行框架列为待验证方向。</p>
      ${note('收录的 PDF 共 92 页。文件元数据显示 2026 年 8 月 26 日生成，正文未印提交日期。站内 8 月 13 日为估算日期。')}
      ${refs(page(69,'原件脚注 4'),src('s3-1','逐项查分母与限制'),src('s9-2','哪些条件要重测'),link('learn/0/5/sec-5-5','全景 · 什么时候替换组件'))}
    </section>
    <section id="bell-weave">
      <h2>织坊能在几点收回旧色谱？</h2>
      <p class="ft-intro">东间和西间各有一份同名色谱。16:00 东间的 S6 已停供，机台陆续退还原来的登记。东间要尽早清理，不能打断归还。另有一张错色样布要处理。</p>
      <p>这一班只有表里三台机器，登记还完就可以当刻清理，没有其他等待。错色样布如果已展出，必须让展柜标明更正。先交一张单，再只改绣字机开工时的接线，看看原来的安排还能保留多少。</p>
      ${scene('weave')}
      ${refs(src('bell-clock','回两厅核对接线'),src('bell-poster','重看前厅抄本'),src('s8','再读一组反例'))}
    </section>`
  }

  function mount(host){
    const doc=host.ownerDocument
    const lanes=Object.fromEntries(Object.entries(rooms).map(([name,[make]])=>[name,{s:make(),past:[]}]))
    const describe=(name,s,k)=>{
      if(k==='order'||k==='cut')return turns[s.order]+'。'+cleanup[s.cut]+'。'
      if(k==='scope')return '提词接'+scopes[s.scope]+'。'
      if(k==='line')return '绣字机改接'+links[s.line]+'，重新圈机台和时间。'
      if(k==='cloth')return samples[s.cloth]+'。重新选样布处理办法。'
      if(k.startsWith('guess-'))return '预计'+forecast[s.guess]+'，现在选择退场的插件。'
      if(k.startsWith('mark-'))return '等候名单，'+(s.chosen.map(i=>looms[i]).join('、')||'空')+'。'
      return ''
    }
    function update(e){
      const changed=e.type==='change'
      const origin=e.target.closest(changed?'select[data-c16]':'button[data-c16]')
      if(!origin||origin.disabled||!host.contains(origin)||(changed&&origin.selectedIndex<0))return
      const panel=origin.closest('[data-c16-scene]'),key=panel.dataset.c16Scene
      const [make,,act,name]=rooms[key]
      const k=origin.dataset.c16,z=lanes[key]
      const expanded=k==='reset'?[]:[...panel.querySelectorAll('details[open]')].map(d=>d.dataset.c16Log)
      let dest='',voice=''
      if(k==='reset'){
        z.s=make();z.past=[];dest='top';voice=name+'。本区已重置。'
      }else if(k==='undo'){
        if(!z.past.length)return
        const prev=z.past.pop()
        z.s=prev.s;dest=prev.k;voice='已经退回一步。'
      }else{
        const old=JSON.stringify(z.s)
        dest=act(z.s,k,origin.value)
        if(old!==JSON.stringify(z.s))z.past.push({s:JSON.parse(old),k})
        if(dest!=='reply')voice=describe(key,z.s,k)
      }
      featurePages.redraw(panel,draw(key,z.s,z.past.length>0),origin)
      for(const d of panel.querySelectorAll('details'))d.open=expanded.includes(d.dataset.c16Log)
      panel.nextElementSibling.textContent=voice
      const target=panel.querySelector('[data-c16="'+dest+'"]:not(:disabled),[data-c16-focus="'+dest+'"]')||panel.querySelector('[data-c16-focus="top"]')
      if(doc.activeElement!==target)target.focus({preventScroll:true})
      const rect=target.getBoundingClientRect()
      const limit=(doc.querySelector('header')?.getBoundingClientRect().bottom||0)+12
      const bottom=doc.defaultView.innerHeight-26
      if(rect.top<limit||rect.bottom>bottom||dest==='reply'&&rect.bottom>bottom-115){
        target.scrollIntoView({block:dest==='top'?'start':'center',inline:'nearest',behavior:'instant'})
      }
    }
    host.addEventListener('click',update)
    host.addEventListener('change',update)
  }
  window.studyFeatures['DS-16']={title:'卸掉字幕插件，再敲报幕钟，谁会应答？',menu,render,mount}
})()
