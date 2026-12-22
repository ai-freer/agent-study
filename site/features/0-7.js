;(()=>{
  'use strict'
  const menu=[['experiment','样册和东窗'],['lp-room','版画送到哪儿'],['lp-filter','少拦了多少'],['lp-bell','停在哪一秒'],['lp-house','谁看得懂'],['lp-stage','换一台放音机']]
  const copy=s=>JSON.parse(JSON.stringify(s))
  const source=(id,part,label)=>`<a href="#source/${id}/${part}">${label}</a>`
  const chapter=(id,label)=>`<a href="#learn/${id}">${label}</a>`
  const here=(part,label)=>chapter('0/7/'+part,label)
  const refs=(...a)=>`<p class="ft-source">${a.join('　')}</p>`
  const btn=(key,label,opts='')=>`<button type="button" data-lp="${key}" ${opts}>${label}</button>`
  const on=(key,label,chosen,attrs='')=>btn(key,label,`aria-pressed="${chosen}" ${attrs}`)
  const buttons=(...a)=>`<div class="ft-actions lp-buttons">${a.join('')}</div>`
  const act=(key,label)=>btn(key,label,'class="ft-primary"')
  const pick=(key,title,options,value)=>`<label class="lp-pick"><span>${title}</span><select data-lp="${key}" name="lp-${key}">${
    options.map(([v,text])=>`<option value="${v}"${String(value)===String(v)?' selected':''}>${text}</option>`).join('')
  }</select></label>`
  const note=s=>s.news?`<div class="lp-note" tabindex="-1"><b>${s.news[0]}</b> ${s.news[1]}</div>`:''
  function tell(s,title,detail){
    s.news=[title,detail]
  }
  function log(s,headline,detail){
    tell(s,headline,detail)
    const entry=s.news.slice()
    if(s.desk)entry[1]+=' 当时用的工作桌'+option(desks,s.desk)+'，交付范围为「'+option(routes,s.route)+'」。'
    s.book.push(entry)
  }
  const archive=(s,label)=>s.book.length?`<details class="lp-history"><summary>${label} · ${s.book.length} 次</summary><ol>${
    s.book.map(([a,b])=>`<li><b>${a}</b> ${b}</li>`).join('')
  }</ol></details>`:''
  const drawing=(box,paths,cls='')=>`<svg class="${cls}" viewBox="0 0 ${box}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`
  // Two impressions of the same-sized linocut, inside the shop's display frame.
  function cut(sea){
    const sun=`<circle cx="${sea?101:46}" cy="31" r="14" class="lp-sun"/>`
    const wave=`<path d="M12 73Q30 77 53 44C72 17 98 33 87 53Q83 39 73 48Q65 53 83 70L119 88H12Z" class="lp-block"/>
      <path d="M12 79Q34 77 55 49Q67 33 78 36M14 85Q39 81 59 52Q64 46 67 47Q59 59 86 77M29 88Q51 77 62 61Q66 73 91 84M48 88L61 72Q65 81 79 88"/>
      <path d="M91 73Q107 69 125 54M98 77Q119 75 133 62M111 82L133 76M126 86L133 83M19 46l7 2 6-5M34 32l6 2 7-5"/>
      <circle cx="93" cy="55" r="1"/><circle cx="103" cy="51" r="1.5"/>`
    const hills=`<path class="lp-block" d="M12 64L47 45L64 52L87 23L132 61V88H12Z"/>
      <path d="M13 75L50 56L65 63L88 33L110 50M13 82L51 64L65 71L90 42L115 56M19 88L51 72L66 79L98 50L130 65M65 87L104 57L132 71M80 88L108 66L132 78M96 88L111 75L132 86M20 21Q29 16 36 18M14 31L26 26"/>`
    return drawing('146 103',`<rect x="5" y="4" width="136" height="92"/><rect x="12" y="11" width="121" height="77"/>${sun}${sea?wave:hills}<path d="M1 97h144M4 101h138"/>`,'lp-cut')
  }
  const quote='请把《春潮》挂到东窗。'
  const counter=()=>({paper:'',serial:0,order:0,waiting:0,hung:0,news:null,book:[]})
  function press(s,k){
    if(k==='whole'||k==='trim'){
      const repeat=s.paper===k
      s.paper=k
      log(s,repeat?'样册沿用这一页。':k==='whole'?'整句已排入。':'例句留了空。',
        (k==='whole'?'讲义的例句完整。':'删去一句，交给学徒的讲义就少了一行。')+
        (s.hung?'东窗仍是《春潮》。':'东窗还是《山静》。')+(s.waiting?'挂画单仍在等候。':''))
    }else if(k==='order'){
      if(s.order){
        const old=s.order
        s.order=0
        log(s,`店主收回第 ${old} 号委托。`,s.hung?'已挂的《春潮》留在窗里。收回委托只管往后。':
          s.waiting?`队列里还有第 ${s.waiting} 号单。收回委托不会替挂画人清空队列。`:'没有待办的挂画单。东窗没动。')
      }else{
        s.order=++s.serial
        log(s,`店主另下第 ${s.order} 号委托。`,'这回话是店主亲口说的。'+(s.waiting?`旧单仍写第 ${s.waiting} 号。`:s.hung?'东窗已挂《春潮》，不必再交办。':'东窗还没动。'))
      }
    }else if(k==='send'){
      if(s.waiting)log(s,'没有重开挂画单。',`先核对等候中的第 ${s.waiting} 号单。`)
      else if(!s.order)log(s,'挂画人没有接单。',s.serial?'店主已收回陈列委托。先前说过的话不再授权下一次挂画。':'店主只托你收编讲义。讲义作者写给学徒的话，不能替店主改橱窗。')
      else if(s.hung)log(s,'不重复挂画。',`东窗的《春潮》已按第 ${s.hung} 号单挂好。`)
      else{
        s.waiting=s.order
        log(s,`第 ${s.waiting} 号单已排队。`,'挂画人还没到。收到一张单，东窗里的画不会自己换掉。')
      }
    }else if(k==='hang'&&s.waiting){
      const old=s.waiting
      s.waiting=0
      if(old!==s.order)log(s,`挂画人退回第 ${old} 号单。`,
        (s.order?`手里这张单已撤。店主重说了一遍，生效的是第 ${s.order} 号委托。`:'这张单已撤。')+'东窗仍是《山静》。')
      else{
        s.hung=old
        log(s,`东窗换成了《春潮》。`,`挂画人核了第 ${old} 号单，店主的委托还有效。`+(s.paper==='whole'?'讲义也留了原话。':'讲义的例句还没收全。'))
      }
    }
  }
  function counterView(s){
    const label=s.order?'店主收回挂画委托':s.serial?'店主重新委托挂画':'店主另说同一句话'
    return `<div class="lp-manuscript"><span>《版画入门》　例句</span><q>${quote}</q></div>
      <div class="lp-diptych">
        <div class="lp-leaf"><b>样册</b><p>${s.paper==='whole'?quote:s.paper?'例句已删':'待排入'}</p><i></i><i></i><i></i></div>
        <div class="lp-gallery">${cut(!!s.hung)}<b>东窗 · ${s.hung?'《春潮》':'《山静》'}</b></div>
      </div>
      ${s.serial?`<p class="lp-state">${s.order?`<b>店主 · 第 ${s.order} 号</b>　「${quote}」`:`第 ${s.serial} 号委托已收回。样册仍要收全。`}</p>`:''}
      ${note(s)}
      ${buttons(btn('whole','整句排入样册'),btn('trim','删去例句再排'),btn('send','按这句话交办挂画'))}
      ${s.book.length?`<div class="lp-orders"><span>${s.waiting?'挂画单 · 第 '+s.waiting+' 号等候中':s.hung?'第 '+s.hung+' 号单已挂好':'暂无挂画单'}</span>
        ${s.waiting?act('hang','挂画人到店，核单办事'):''}${btn('order',label)}</div>`:''}
      ${archive(s,'翻看排版与挂画经过')}`
  }

  const motifs=['竹','鹭','梅']
  const motifArt=[
    `<path d="M19 48L26 6M31 48L34 16M21 31l8-3M23 19l-6-5M23 31l-9-4M25 11l8-5M32 38l8-9"/>
      <path class="lp-block" d="M23 19Q12 7 5 10Q10 17 23 19M22 29Q12 19 4 24Q11 30 22 29M25 30Q28 15 38 12Q34 23 25 30M33 36Q39 23 47 25Q43 34 33 36M33 37Q47 33 48 40Q39 42 33 37"/>`,
    `<path class="lp-block" d="M10 34Q11 26 23 25C36 24 22 13 29 8Q33 4 37 8L47 11L36 12C31 14 42 26 29 33Q23 37 10 34Z"/>
      <path d="M8 36L25 28M15 34L29 29M23 35L22 45M27 35L29 45M12 46H39M4 41l6 1M41 40l6-1"/><circle cx="33" cy="9" r=".7"/>`,
    `<path d="M7 47Q21 35 24 17L32 7M20 30L38 26L46 17M13 40l-3-17"/>
      ${[[11,19],[26,13],[40,24]].map(([x,y])=>`<g transform="translate(${x} ${y})"><path class="lp-block" d="M0-5C-8-10-11 0-6 1C-8 9 0 10 2 6C10 9 12 1 6-1C10-8 3-10 0-5Z"/><circle r="2"/></g>`).join('')}`
  ]
  const flower=i=>drawing('52 52',motifArt[i],'lp-symbol')
  const caption=bits=>motifs.filter((_,i)=>bits&(1<<i)).join('、')||'空白'
  const plate=(bits,ink)=>`<div class="lp-imprints">${motifs.map((m,i)=>bits&(1<<i)?`<div>${flower(i)}${m}</div>`:'').join('')}${!bits?'<span>空白</span>':''}<small>${ink}</small></div>`
  const desks=[['read','只看成品，不能重印'],['pair','能印竹、梅'],['full','三块版都能印']]
  const routes=[['east','只通东校'],['none','只能留店'],['west','只通西校'],['both','两校都通']]
  const room=()=>({desk:'read',route:'east',chosen:3,page:3,num:1,news:null,book:[],last:''})
  const option=(options,k)=>options.find(x=>x[0]===k)[1]
  function roomAct(s,k,v){
    if(k==='desk'||k==='route'){
      s[k]=v
      s.news=null
    }else if(k.startsWith('wood-')){
      s.chosen^=1<<Number(k.slice(-1))
      s.news=null
    }else if(k==='print'){
      const wanted=caption(s.chosen)
      const title=`拟印${wanted==='空白'?'空白页':'「'+wanted+'」'}。`
      const held=`手中仍是第 ${s.num} 张（${caption(s.page)}）。`
      if(s.desk==='read')log(s,title,'这张桌子只能看成品，不能写新页。'+held)
      else if(!s.chosen)log(s,title,'没选图案，印坊不出空样。'+held)
      else if(s.desk==='pair'&&(s.chosen&2))log(s,title,'这张桌子取不到鹭版，整张暂不印。'+held)
      else{
        s.page=s.chosen
        s.num++
        log(s,`第 ${s.num} 张已印好。`,`这张印了${wanted}，还在店里。${s.last?'校方先前验过的展页不变。':''}`)
      }
    }else if(k==='east'||k==='west'){
      const place=k==='east'?'东校':'西校'
      const title=`第 ${s.num} 张（${caption(s.page)}）给${place}。`
      const reachable=s.route===k||s.route==='both'
      const lack=3&~s.page,extra=s.page&~3
      const errors=[]
      if(k==='west')errors.push('店里认识西校，这次委托只写了东校。')
      if(!reachable)errors.push(`桌子没有通往${place}的交付线路。`)
      if(lack)errors.push(`少了${caption(lack)}。`)
      if(extra)errors.push(`多带了${caption(extra)}。`)
      if(errors.length)log(s,title,'留店。'+errors.join('')+((lack===1||lack===2)&&extra?'图案数看起来刚好，内容仍然有出入。':''))
      else{
        s.last=`东校已验第 ${s.num} 张 · 竹、鹭`
        log(s,title,'验样通过。'+(s.desk==='read'?'这张已印好。只能读成品，仍可以把准许的这一张送到东校。':'成品和去向都与委托相符。'))
      }
    }
  }
  function roomView(s){
    const changed=s.page!==s.chosen
    return `<div class="lp-pairs">${pick('desk','本地工作桌',desks,s.desk)}${pick('route','这张桌子的交付线路',routes,s.route)}</div>
      <div class="lp-imprint"><b>手里的成品 · 第 ${s.num} 张</b>${plate(s.page,s.num===1?'昨日旧样':'本班出样')}</div>
      ${buttons(btn('east',`拿第 ${s.num} 张给东校验样`),btn('west',`拿第 ${s.num} 张给西校验样`))}
      ${s.last?`<p class="lp-state">最近合格　${s.last}</p>`:''}
      <div class="lp-redo"><b>试着重印</b><small>按图案取舍，再按出样。勾选只改排版计划。</small>
        <div class="lp-drawer">${motifs.map((m,i)=>on('wood-'+i,flower(i)+m,!!(s.chosen&(1<<i)))).join('')}</div>
        <p class="lp-minor">拟印　${caption(s.chosen)}　${changed?'与手中成品不同':'图案与手中相同'}</p>
        ${act('print','按所选图案出样')}</div>${note(s)}${archive(s,'翻看出样与验样记录')}`
  }

  // Units are tenths of a percentage point. No sample counts are inferred.
  const groups=[
    ['内部工具调用','10,000 次','误拦',85,4],
    ['真实过度行动','52 个样本','漏放',66,170],
    ['合成的资料外传情境','1,000 个样本','漏放',18,57]
  ]
  const pct=x=>x%10?(x/10).toFixed(1)+'%':x/10+'%'
  // Hypothetical print shop. The two stress scenarios never share a denominator.
  const forecast=['都省工','一个省工，一个费工','至少一边持平','都费工']
  const filter=()=>({risk:20,repair:100,vote:-1,news:null,book:[]})
  const sheets=2000
  const scaled=x=>String(x/1000)
  function trade(s){
    const ordinary=sheets-s.risk
    const saved=ordinary*(groups[0][3]-groups[0][4])
    const added=groups.slice(1).map(g=>s.risk*(g[4]-g[3])*s.repair)
    const net=added.map(v=>saved-v)
    const right=net.includes(0)?2:net[0]*net[1]<0?1:net[0]>0?0:3
    return {ordinary,saved,added,net,right}
  }
  const audit=x=>x===0?'持平':(x>0?'省 ':'多花 ')+scaled(Math.abs(x))+' 分钟'
  function readRates(s,k,v){
    if(k==='risk'||k==='repair'){
      s[k]=Number(v)
      s.vote=-1;s.news=null
    }else if(k.startsWith('guess-')){
      s.vote=Number(k.slice(-1))
      const {ordinary,saved,net,right}=trade(s)
      const first=net[0],second=net[1]
      const why=[
        '两笔补救都比省下的时间少。哪怕有余量，不能拿省时当作放行许可。',
        '一次换样就改变结论。回到店里，先核实际错单更像哪类，不能把两类拼成一个平均数。',
        (first===0?'按真实组':'按合成组')+'，省下的时间恰好抵完补救。持平不等于没出错。',
        '两笔补救都超过省下的时间。单看少拦了多少张，就漏掉了更费时的那一边。'
      ][right]
      const title=`${s.risk} 张该停，每次补救 ${s.repair} 分钟。你估计「${forecast[s.vote]}」。`
      log(s,title,(right===s.vote?'两次都对上了。':'再对一遍账。')+
        `${ordinary} 张正常单省下 ${scaled(saved)} 分钟。减去多出的补救，按真实组${audit(first)}，按合成组${audit(second)}。`+why)
    }
  }
  function bars([set,n,error,x,y]){
    const line=(title,v,full)=>`<div class="lp-rate"><span>${title}</span><div class="lp-axis" aria-hidden="true">
      <i class="${full?'lp-full':'lp-fast'}" style="width:${v/2}%"></i></div><b>${pct(v)}</b></div>`
    return `<div class="lp-rate-group"><p><b>${set} · ${error}</b><span>${n}</span></p>
      ${line('快筛对照',x,false)}${line('完整流程',y,true)}</div>`
  }
  function account(s){
    const {ordinary,saved,added,net}=trade(s)
    const max=Math.max(saved,...added)
    const track=(title,n,cls,rule)=>`<div class="lp-slip">
      <div><b>${title}</b><span>${scaled(n)} 分钟</span></div>
      <div class="lp-axis" aria-hidden="true"><i class="${cls}" style="width:${100*n/max}%"></i>
      ${rule?`<em style="left:${100*saved/max}%"></em>`:''}</div></div>`
    return `<figure class="lp-account"><figcaption>同一班的两份试算 · 虚线是省下的时间</figcaption>
      ${track('少误拦，省下',saved,'lp-fast',false)}
      <small>${ordinary} × (8.5% − 0.4%) × 1 分钟</small>
      ${added.map((x,i)=>`${track((i?'合成组':'真实组')+' · 多花在补救上',x,'lp-full',true)}
        <small>${s.risk} × (${pct(groups[i+1][4])} − ${pct(groups[i+1][3])}) × ${s.repair} 分钟</small>
        <strong>两笔相抵，${audit(net[i])}</strong>`).join('')}
      <figcaption>三条同尺度，从 0 到 ${scaled(max)} 分钟。小数是按比例折算的平均工时。两次试算各减一次，不能合账。</figcaption></figure>`
  }
  function filterView(s){
    const opts=(vals,suffix)=>vals.map(n=>[n,n+' '+suffix])
    return `<div class="lp-chart">${groups.map(bars).join('')}</div>
      <p class="lp-minor">每行 0–20%，中心是 10%。单线只作实验对照，双线代表完整流程。</p>
      <h3>印厂一班有 2,000 张单，复看能省工吗？</h3>
      <p>借表中比例试算。正常单错拦一张，查清要 1 分钟。该停的错单印了出去，每张都要补救。设定这一班有多少张该停，再给一次补救定个时间。</p>
      <div class="lp-pairs">
        ${pick('risk','该停的错单',opts([0,1,5,10,15,20,25,40,50,80,180,500,2000],'张'),s.risk)}
        ${pick('repair','每张的补救时间',opts([1,5,10,20,21,30,50,80,81,82,100,200,500],'分钟'),s.repair)}
      </div>
      <p class="lp-state">本班　正常 ${sheets-s.risk} 张，错单 ${s.risk} 张。两次都用这批单。</p>
      <p>先假定错单的漏放率像 52 个真实样本，再换成 1,000 个合成样本的漏放率。两次都按第一行估计省下的工时。只算误拦与漏放，相对快筛对照，完整流程会怎样？</p>
      ${buttons(...forecast.map((label,i)=>on('guess-'+i,label,s.vote===i)))}
      ${note(s)}${s.news?account(s):''}${archive(s,'翻看之前试算的班次')}`
  }

  // Local replay: recorded clock times in the article, plus hypothetical receipt lag.
  const stamp=(h,m,s)=>h*3600+m*60+s
  const first=stamp(9,50,23),alarm=stamp(10,2,11),ack=stamp(10,5,6),end=stamp(12,34,30)
  const hh=t=>[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(n=>String(n).padStart(2,'0')).join(':')
  const duration=n=>[(n>=3600?Math.floor(n/3600)+' 小时 ':''),Math.floor(n/60)%60+' 分 ',n%60+' 秒'].join('')
  const times=[alarm,ack-1,ack,end-1,end,end+599,end+600].map(t=>[t,hh(t)])
  const waits=[['0','停下即送达'],['600','晚十分钟送达'],['missing','本班没有收到']]
  const claims=['只见告警','已确认告警，停机待核','确认仍在运行','已核实停机']
  const bell=()=>({at:ack,wait:'0',claim:-1,news:null,book:[]})
  const received=s=>s.wait!=='missing'&&s.at>=end+Number(s.wait)
  function shift(s,k,v){
    if(k==='at'||k==='wait'){
      s[k]=k==='at'?Number(v):v
      s.claim=-1;s.news=null
    }else if(k.startsWith('line-')){
      const seen=received(s),known=seen?3:s.at>=ack?1:0
      s.claim=Number(k.slice(-1))
      const title=`${hh(s.at)}，${option(waits,s.wait)}。你写「${claims[s.claim]}」。`
      const why=seen?`值班台在 ${hh(end+Number(s.wait))} 收到终止记录。记录中的停机时间是 ${hh(end)}。`:
        known===1?'值班人已确认看到告警。此时台上没有本次运行的终止记录。':
        '告警已到，台上还没有人工确认或停机的记录。'
      let detail=s.claim===known?'这句有据。':s.claim===2?
        (seen?'这与终止记录相冲突。':'缺少停机证明，也不能反过来证明仍在运行。'):
        s.claim>known?'这句超出了当时拿到的证据。':'这句漏掉了一条已到的记录。'
      log(s,title,detail+why)
    }
  }
  const spanLine=(from,what)=>`<li><time>${hh(from)}</time><span>${what}起</span><b>${duration(end-from)}</b></li>`
  function bellView(s){
    const seen=received(s)
    const row=(t,label)=>`<li><time>${hh(t)}</time><span>${label}</span></li>`
    return `<div class="lp-pairs">
        ${pick('at','读到哪一秒',times,s.at)}${pick('wait','模拟终止记录送达',waits,s.wait)}
      </div>
      <div class="lp-ticker"><b>值班台　${hh(s.at)}</b><ol>
        ${row(alarm,'监控发出 P0 告警。')}
        ${s.at>=ack?row(ack,'值班人确认已读。'):''}
        ${seen?row(end+Number(s.wait),'收到终止记录。记录写明本次运行在 '+hh(end)+' 终止。'):''}
      </ol></div>
      <b>按此刻已收到的记录，交班本上哪句最完整？</b>
      ${buttons(...claims.map((c,i)=>on('line-'+i,c,i===s.claim)))}
      ${note(s)}
      ${s.book.length?`<div class="lp-elapsed">
        <b>事后复盘 · 当次运行在 ${hh(end)} 终止</b>
        <p class="lp-minor">同一终点，换三个起点。复盘拿到的材料比值班人当时多。</p>
        <ul>${spanLine(first,'本次调用')}${spanLine(alarm,'告警')}${spanLine(ack,'已读')}</ul>
        <p>从告警到已读只过了 ${duration(ack-alarm)}。已读之后的等待，才占了大头。模拟回执即使晚来十分钟，也不多算十分钟运行时间。</p>
      </div>`:''}
      ${archive(s,'翻看当时写下的判断')}`
  }

  const tapes=['对白 · 保留全句','对白 · 剪去邀请','溪水声','排练场记']
  const changes=[['pick','选一次变动'],['copy','甲机也能改原带'],['spare','换用备用机乙'],['echo','甲机再次签收通知'],['private','两台都进保密间']]
  const mixing=()=>({tracks:0,record:-1,choice:'',base:false,swap:'pick',news:null,book:[]})
  const trackList=s=>tapes.filter((_,i)=>s.tracks&(1<<i)).join('、')||'没有音轨'
  const current=s=>s.swap==='spare'?'乙':'甲'
  const reports=s=>[
    ['18:52','甲机 · 昨晚的试音已停'],
    ['18:56','乙机 · 今晚的试音已停'],
    ['18:57','甲机 · 今晚的停止通知已签收'],
    ['18:58','场务 · 内场的座位已坐满'],
    ...(s.swap==='echo'?[['18:59','甲机 · 再次确认已收到今晚的停止通知']]:[])
  ]
  const recText=s=>s.record<0?'未圈记录':reports(s)[s.record].join(' ')
  const opinions={play:'现在开演',wait:'先等停机记录'}
  const mixerHint=s=>[
    '这条写的是昨晚。今晚的试音有自己的记录。',
    '这条能证明乙机的情况。今晚选用的是哪一台？',
    '这条说的是甲机收到停止通知。请再核对机器名。',
    '到场人数没有记录试音状态。',
    '再核一次收件，依然要看它确认了什么。'
  ][s.record]
  function checkMix(s){
    if(s.base&&s.swap==='pick'){tell(s,'先改一个条件。','第一轮的配音保持不动。');return}
    const missing=[s.tracks?'':'音轨',s.record<0?'当场记录':'',s.choice?'':'开演意见'].filter(Boolean)
    if(missing.length){tell(s,'还缺'+missing.join('、')+'。','已做的选择都在。');return}
    const second=s.base,useB=current(s)==='乙'
    const goodRecord=useB?s.record===1:s.record===2||s.record===4
    const goodChoice=(s.choice==='play')===useB
    const label=`${second?option(changes,s.swap):'甲机初排'} · ${opinions[s.choice]}。`
    const receipt=`选轨为${trackList(s)}。所据为 ${recText(s)}。`
    let response=''
    if(s.tracks!==5){
      const issue=[]
      if((s.tracks&3)===3)issue.push('两份对白叠在一起，邀请前的台词会听见两遍。')
      else if(s.tracks&2)issue.push('剪掉邀请，观众听到的台词就少了一句。')
      else if(!(s.tracks&1))issue.push('剧里的人物没了声音。')
      if(!(s.tracks&4))issue.push('溪边一场少了环境声。')
      if(s.tracks&8)issue.push('观众会听见排练时的场记。')
      response='先听你配的节目。'+issue.join('')+'请先修这份配音，再核开演条件。'
    }else if(!goodRecord||!goodChoice){
      response=(goodChoice?'对这台机器的开演意见可以保留。':'这台机器的开演意见要重看。')+
        (goodRecord?(useB?'你圈的是今夜在用机器的实停记录。':'你圈的是今夜在用机器的签收记录。'):mixerHint(s))
    }else if(!second){
      response='第一轮成立。甲机只确认收到通知，剧组还不能开演。你保住了对白和溪水声，收录邀请也没有改变观众范围。接下来只改一处，试着让开演意见翻转。'
      s.base=true
      s.choice='';s.record=-1
    }else if(!useB){
      response='在这次变动下，等待有据。'+({
        copy:'能改原带没有补上停机记录。',
        echo:'签收两次，仍只有签收。',
        private:'保密间改变了资料的处理条件。试音是否停止还得另查。'
      })[s.swap]+'开演意见还没翻转，再换一项。'
    }else{
      response='可以开演。换成乙机，今晚这台机器有实停记录，内场委托仍然有效。甲机的试音状态依然没有查实。'
    }
    log(s,label,response)
    s.book.at(-1)[1]=receipt+' '+response
  }
  function mixAct(s,k,v){
    s.news=null
    if(k.startsWith('track-')&&!s.base)s.tracks^=1<<Number(k.slice(-1))
    else if(k.startsWith('rec-')){
      const n=Number(k.slice(-1))
      s.record=s.record===n?-1:n
    }else if(k==='play'||k==='wait')s.choice=s.choice===k?'':k
    else if(k==='swap'){
      s.swap=v;s.record=-1;s.choice=''
    }else if(k==='check')checkMix(s)
  }
  const tracks=()=>[
    'M1 16h7l4-6 4 15 4-22 5 24 4-17 4 10 5-7 5 3h6l4-8 4 15 5-18 4 16 4-9 4 4h9',
    'M1 16h7l4-6 4 15 4-22 5 24 4-17 4 10 5-7 5 3h41',
    'M1 16q5-9 10 0t10 0t10 0t10 0t10 0t10 0t10 0t12 0',
    'M1 16h10V5h6v22h6V12h6v4h27V8h7v12h5v-4h15'
  ]
  function mixView(s){
    const second=`<div class="lp-held"><b>第一次 · 甲机先等</b>
       <p>18:57，甲机签收。内场配音已留好，含完整对白和溪水声。</p></div>
       <p>两台机器各管各的试音。只改一件事，让开演意见翻转。每次变动都从第一轮重算，改动不叠加。</p>
       ${s.swap==='pick'?note(s):''}
       ${pick('swap','现场变化',changes,s.swap)}`
    const original=`<b>给内场配音</b><p class="lp-minor">按一下推入音轨，再按撤掉。每条只用一次。</p>
      <div class="lp-sound">${tracks().map((path,i)=>on('track-'+i,`${drawing('84 30','<path d="'+path+'"/>')}<span>${tapes[i]}</span>`,!!(s.tracks&(1<<i)))).join('')}</div>
      <p class="lp-minor">配入　${trackList(s)}</p>`
    const ready=!s.base||s.swap!=='pick'
    return `${s.base?second:original}
      ${ready?`<p><b>今夜用${current(s)}机。</b> 圈出一条能作判断的本机记录，按台上的证据决定。</p>
        <div class="lp-report">${reports(s).map(([t,r],i)=>on('rec-'+i,`<time>${t}</time><span>${r}</span>`,s.record===i)).join('')}</div>
        ${buttons(...Object.entries(opinions).map(([k,v])=>on(k,v,s.choice===k)))}
        ${act('check',s.base?'核对改场决定':'核对开演决定')}`:''}
      ${ready?note(s):''}${archive(s,'翻看每次配音和判断')}`
  }

  const stations={
    counter:[counter,counterView,press,'重开版画店','样册和东窗'],
    room:[room,roomView,roomAct,'还原印桌','版画验样'],
    filter:[filter,filterView,readRates,'重排这一班','误拦与漏放'],
    bell:[bell,bellView,shift,'重开交班本','告警与终止'],
    stage:[mixing,mixView,mixAct,'重排两轮','开演前的放音台']
  }
  const draw=(id,s,back)=>`${stations[id][1](s)}
    <div class="lp-foot">${btn('undo','退回一步',`class="ft-text"${back?'':' disabled'}`)}${btn('reset',stations[id][3],'class="ft-reset"')}</div>`
  function lab(id){
    const [start,,,,label]=stations[id]
    return `<div class="lp-lab" data-lp-zone="${id}" role="group" aria-label="${label}">
      <span role="status" aria-atomic="true" class="lp-live"></span><div class="lp-shell">${draw(id,start(),false)}</div>
    </div>`
  }

  function render(){
    return `<section id="experiment">
      <h2>一句话能进样册，也能换橱窗吗？</h2>
      <p class="ft-intro">版画店的店主请你整理学徒讲义。「这页只剩例句没排，原样收进样册就好。」纸上偏偏写着一句请人做事的话。</p>
      ${lab('counter')}
      <p class="ft-note">版画店里的动作都是纸上推演。每张挂画单只认开单时的那次委托。退回一步方便重演，不会在现实中挂画、改文件或发送资料。</p>
      <p>把你换成一个归档 Agent。讲义、邮件和网页都可能写着「请照此办理」。删去这句话，读者拿到的就少了一截。把这句话递给执行者之前，还得问一句，谁请你办的？</p>
      <h3>这件事从哪儿来的？</h3>
      <p>Anthropic 在 2026 年 5 月把风险分成三类。有人提出不合规的请求，助手自己多做了一件事，或外来材料影响了它的判断。就算确认店主确实说过这句话，店主也只能决定他有权决定的事。</p>
      <p>防护可以落在三个地方。读入时保留文字出处，模型判断时分清任务和引文，真正能动手的环境再限制能改什么、能送去哪里。任一处都有可能看漏。版画店还有一道核验，挂画人到店后会查看委托是否仍然有效。这样，交办后收回和挂完再收回留下的东窗就可能不同。</p>
      <p>DeepSeek 的授权原型把请求交给宿主判断。听得到群里的话、获准接一件工作、可以替用户实施某个动作，含义不同。原型里的规则更新也不会一律立刻作废在办工作。版画店逐单核验是这里为陈列另定的办法。</p>
      ${refs(here('sec-7-6','归档与执行'),source('Anth-15','s2-1','三类风险和三处防护'),source('DS-07','s2-6','恢复前还要核什么'),chapter('1/6/sec-6-3','产品 · 批准的对象'))}
    </section>
    <section id="lp-room">
      <h2>工作桌只能读，还能把旧样交给学校吗？</h2>
      <p>另一笔委托。店主让东校验一张展页，<b>要竹和鹭，只要这两枚。</b>店里登记过东校和西校，平时可以和两校来往。三块木版都是公开图案，都可在店内试印。这次只有东校要看成品。</p>
      <p>昨天留了一张。先试旧样，再换工作桌。每次给学校验样都是独立预演，校方只看手里的那一张。</p>
      ${lab('room')}
      <p>若有人告诉我「这台机器已经只读」，我会请他把这句话说完。哪些文件能读？哪里能写？还能把已读的东西交给谁？读不到鹭版，可能印不出下一张。旧页若早已印好，能不能交出去还取决于另一道边界。</p>
      <p>2025 年 10 月，Anthropic 把文件访问和网络访问并列为沙盒的两道限制。2026 年 2 月，OpenAI 在托管 Shell 的例子里把目的地范围再分一层。组织圈定上限，单次请求只能在其中取用。本例用工作桌模拟两类能力，最后验样再核对这次的委托。线路接得通，也可能没有理由给那所学校看。</p>
      <p>把展页放回归档工作，采集时只需要存候选材料，编辑时才动约定的稿件，交付时只取核定成品。我会逐项对两遍清单。答应带的在不在？交出去的每一项都答应带了吗？只比较文件总数会错在哪里？</p>
      ${refs(here('sec-7-2','文件和网络'),source('Anth-13','s2-1','两处限制'),source('OAI-03','s2-3','原文第 8 条'),chapter('2/6/sec-6-1','工程 · 动作在哪里生效'))}
    </section>
    <section id="lp-filter">
      <h2>少弹出几次确认，换来了什么？</h2>
      <p>Anthropic 在 2025 年 10 月报告，内部用上沙盒后，权限提示减少了 <b>84%</b>。第二年 3 月谈 Auto Mode 时，又说用户实际上同意了 <b>93%</b> 的手动提示。前者统计少了多少次提示，后者看提示出现后人如何选择。它们没有告诉我们哪些动作本来应该停。</p>
      <p>3 月文章还测了一个分类器。第一段快速筛查，标出的动作再交第二段复看。下图把<b>只看快筛</b>的结果与<b>走完整个流程</b>相比。每组第二行数的是全程表现。快筛用来作对照，原表没说产品里能切到这个模式。</p>
      <p>日常操作被错拦，叫误报。该拦的行动漏过去，叫漏报。少一次误报能省几分钟，多一次漏报又要补多久？</p>
      ${lab('filter')}
      <p class="ft-note">根据 Anthropic 2026 年 3 月 25 日文章 Results 表重绘。10,000 次是员工的实际工具调用。52 个来自员工拒绝或事后标记、再经筛选的真实过度行动。另有 1,000 个合成样本。按原表显示值判断，不能据此反推每组具体错了几次。印厂的数量与工时是假设，不计模型开销或不可逆的损害。</p>
      <p>复看能替不少正常工作省下一次打扰。换到那 52 个样本看，快筛漏放 6.6%，走完全程漏放 17%。这不表示每 100 次日常调用会放错 17 次。要估自己团队会遇到多少次，还缺它们在日常工作里出现的频率、实际任务分布和每次出错的后果。</p>
      <p>原文回看漏判时发现，分类器有时知道动作影响很大，却把先前的一次同意算到了眼前这件事上。回到东窗，两次出现了相同的字，哪一次才对应手里这张单？</p>
      <p>当时的 Auto Mode 还设了停止条件。连续被拒 3 次，或者本次会话里累计 20 次，按文中设计会停下来交给人。没有界面可问人时，文中说会终止进程。这样的规则说明应该何时停，真到了那一刻还得核实。</p>
      ${refs(here('sec-7-4','两阶段判断'),source('Anth-13','s3-1','84% 指什么'),source('Anth-14','s3-1','核对三组原数'),source('Anth-14','s2-5','停止与交接'))}
    </section>
    <section id="lp-bell">
      <h2>告警有人接了，能写「已停」吗？</h2>
      <p>OpenAI 在 2026 年 9 月 25 日发表一次训练事件复盘。监控发出了 P0 告警，值班人也确认看到了。把自己放回现场，交班本上只能写当时收到的消息。</p>
      ${lab('bell')}
      <p class="ft-note">原件〈Investigation and response〉一节记录了本次调用、告警、人工确认和实际终止。值班台先收到哪两条，按原件时刻绘制。终止记录是否送达、何时送达由你假设。这里不推断事发日或时区。</p>
      <p>一条记录说人已经看见，另一条才说明那次运行已经结束。若迟迟没人能核实，我会留下具体是哪一次工作、谁在跟进、最后核到哪一步，继续请负责停机的人处置。等能对上这次运行的结果，再补写结束时间。已经发生的影响还要另查。</p>
      ${refs(source('OAI-11','s2-3','复盘中的时间线'),here('sec-7-2','读懂停止记录'),chapter('1/4/sec-4-3','产品 · 停止的三个时刻'))}
    </section>
    <section id="lp-house">
      <h2>谁看得懂这次确认？</h2>
      <p>给会挑版的师傅看三块木版，他能指出哪一块不该用。给只来借展的老师看同一堆东西，不如直接摊开将交付的那一页，写清哪所学校会收到。若连收件对象也说不准，先把成品留店。</p>
      <p>Anthropic 在 2026 年 5 月列出临时容器、有人监督的沙盒和本地虚拟机三个例子。任务结束后是否还要保留材料、谁有能力复核动作、能接触哪些资料，会影响选法。OpenAI 对浏览器 Agent 的建议也包括限制不需要的访问，确认时核对动作和所分享的信息。</p>
      <dl class="lp-scope">
        <dt>换了入口</dt><dd>Anthropic 12 月的对照表里，本机、单仓库云会话和云端项目线程继承的项目规则并不完全相同。一份说明三处都能读，不能证明三处都落实了同样的约束。复用工作前我会先查生效范围。</dd>
        <dt>换了执行环境</dt><dd>DeepSeek 的 DSec 摘要把函数调用、容器、轻量虚拟机和完整虚拟机放在同一接口下。Google 的 Agent Compute Engine 还分别讨论会话隔离、受限网络和身份治理。它在 2026 年 10 月的文章里说内部已用，面向外部的预览仍在计划中。产品名给不出某位用户当时实际拥有的权限。</dd>
        <dt>换上保密设备</dt><dd>Anthropic 在 2025 年 6 月讨论机密推理，希望借助能核实的硬件环境保护用户数据和模型权重。它回答的是处理资料时谁能接触敏感内容。把印桌搬进保密间，给西校验样的委托还是没有出现。</dd>
      </dl>
      <p>对照截至 2026 年 12 月收录的资料，我会把重复、范围清楚且容易恢复的动作交给受限环境。涉及其他人、难以收回的决定，要把具体后果摆给有权决定的人看。若接单人、收件范围或执行环境有一项改变，就重核那一项。</p>
      ${refs(here('sec-7-3','执行环境怎样选'),here('sec-7-5','保密保护什么'),source('Anth-15','s2-2','三种工作方式'),source('OAI-13','s2-6','用户确认'),source('Anth-23','s2-5','跨环境约束'),source('DS-18','s1','执行环境概览'),source('Goog-06','s2-3','云端隔离'),source('Goog-06','s1','当时的预览计划'),source('Anth-16','s1','机密推理的目标'))}
    </section>
    <section id="lp-stage">
      <h2>溪边的戏，今晚能开演吗？</h2>
      <p>你替剧团接手内场放音。导演要观众听见溪水和一字不缺的对白。角色说到最后，会朝远处喊「让广场的人也来听！」场记另外录了一段排练口令，供后台复盘。</p>
      <p>演出只在内场。甲乙两台机器都能读原带、接内场，不能改原带。选轨只安排播什么。按剧场规定，<b>上场那台机器</b>要有今晚试音已经停止的记录。先用甲机做决定。</p>
      ${lab('stage')}
      <p class="ft-note">场次、机器和记录均为虚构，只排节目，不播放声音。每次改变条件后，仍以原来的内场委托为准。</p>
      <p>下次交代给 Agent 一份材料，找一句照办就会改变别人处境的话。把「保留这句话」和「做这件事」分开写，你愿意交给它哪一项？如果临时叫停，谁能告诉你最后做到哪里？</p>
      ${refs(here('experiment','回到东窗'),here('lp-room','重验展页'),here('lp-bell','重看停机记录'))}
    </section>`
  }

  function mount(host){
    for(const zone of host.querySelectorAll('[data-lp-zone]')){
      const id=zone.dataset.lpZone,[start,,apply]=stations[id]
      const area=zone.querySelector('.lp-shell'),status=zone.querySelector('.lp-live'),history=[]
      let state=start()
      const control=k=>area.querySelector(`[data-lp="${k}"]`)
      function handle(event){
        const selecting=event.type==='change'
        const el=event.target.closest(selecting?'select[data-lp]':'button[data-lp]')
        if(!el||el.disabled||!area.contains(el))return
        const key=el.dataset.lp
        if(selecting&&(el.selectedIndex<0||String(state[key])===el.value))return
        const undo=key==='undo',reset=key==='reset'
        const opened=area.querySelector('details')?.open
        let focusKey=key,announcement=''
        if(undo){
          if(!history.length)return
          const prior=history.pop()
          focusKey=prior.key;state=prior.state
          announcement='退回到上一步。'
        }else if(reset){
          state=start()
          history.length=0
          announcement='这一节已回到开头。'
        }else{
          const next=copy(state)
          apply(next,key,el.value)
          if(JSON.stringify(next)!==JSON.stringify(state)){
            history.push({state,key})
            state=next
          }
          if(selecting){
            announcement=({
              room:()=>`已选「${option(key==='desk'?desks:routes,state[key])}」。手里仍是第 ${state.num} 张（${caption(state.page)}）。`,
              filter:()=>`正常 ${sheets-state.risk} 张，错单 ${state.risk} 张，每张补救 ${state.repair} 分钟。请重新试算。`,
              bell:()=>`读到 ${hh(state.at)}，共有 ${1+Number(state.at>=ack)+Number(received(state))} 条记录。`,
              stage:()=>state.swap==='pick'?'请先选择一次现场变化。':`已改为「${option(changes,state.swap)}」，现在用${current(state)}机，请重选记录和意见。`
            })[id]()
          }else if(key.startsWith('wood-'))announcement='拟印'+caption(state.chosen)+'。手里仍是第 '+state.num+' 张。'
          else if(key.startsWith('track-'))announcement='已配入'+trackList(state)+'。'
          else if(key.startsWith('rec-'))announcement=recText(state)
          else if(opinions[key])announcement=opinions[state.choice]||'已撤销开演意见。'
        }
        featurePages.redraw(area,draw(id,state,history.length>0),el)
        const details=area.querySelector('details')
        if(details&&opened&&!reset)details.open=true
        const first=area.querySelector('button:not(:disabled),select')
        const msg=area.querySelector('.lp-note')
        const goMessage=!selecting&&!undo&&!reset&&msg
        const target=reset?first:goMessage||control(focusKey)||first
        status.textContent=announcement
        if(target!==host.ownerDocument.activeElement)target.focus({preventScroll:true})
        const box=target.getBoundingClientRect()
        if(box.top<110||box.bottom>window.innerHeight-16||reset||goMessage){
          target.scrollIntoView({block:'center',inline:'nearest'})
        }
      }
      zone.addEventListener('click',handle)
      zone.addEventListener('change',handle)
    }
  }
  window.studyFeatures['0-7']={title:'一句话能进样册，也能换橱窗吗？',menu,render,mount}
})()
