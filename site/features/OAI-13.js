;(()=>{
  'use strict'
  const menu=[
    ['experiment','茶亭也想要一张图'],
    ['fold-terms','这三件事谁来定'],
    ['fold-edition','一次更新能说明什么'],
    ['fold-class','一模一样的门牌']
  ]
  const button=(k,t,cls='',attrs='')=>`<button type="button" data-fold="${k}" class="${cls}" ${attrs}>${t}</button>`
  const pressed=(k,t,yes,cls='')=>button(k,t,cls,`aria-pressed="${yes}"`)
  const row=(...things)=>`<div class="ft-actions">${things.join('')}</div>`
  const choose=(key,title,options,current)=>`<label class="fold-select"><span>${title}</span><select data-fold="${key}" name="fold-${key}">${Object.entries(options).map(([v,t])=>`<option value="${v}"${v===current?' selected':''}>${t}</option>`).join('')}</select></label>`
  const refs=(...items)=>`<p class="ft-source">${items.map(([where,word])=>`<a href="#${where}">${word}</a>`).join('　')}</p>`
  const own=(id,word)=>['source/OAI-13/'+id,word]
  const note=(id,title,body)=>`<div class="fold-result"><strong tabindex="-1" aria-describedby="fold-reason-${id}">${title}</strong><div id="fold-reason-${id}">${body}</div></div>`
  const details=(items,title,render,cls='fold-book',unit='次')=>items.length?`<details class="${cls}"><summary>${title} · ${items.length} ${unit}</summary><ol reversed>${items.slice().reverse().map((x,i)=>`<li>${render(x,items.length-i)}</li>`).join('')}</ol></details>`:''
  const paragraphs=xs=>xs.filter(Boolean).map(x=>`<p>${x}</p>`).join('')

  // The left and middle leaves share a path at y=63. A folded leaf has no ink.
  const leaves=[
    {bit:1,title:'公园导览',type:'公开',ink:'南门到石桥',label:'走法',drawing:`
      <path class="fold-water" d="M104 0q-10 16 4 28t-8 34q-16 16-5 46h11q-8-22 4-40 20-21 6-42Q105 9 117 0"/>
      <path class="fold-ground" d="M2 26q27 12 42-1T87 5M3 18q24 13 37 1T72 3M125 5q-11 11-3 23t5 18M1 58l17-8 12 10m-2 12q9-5 18-1t26 1M1 100q29-10 42-6t35 4M2 106q27-9 35-6t42 4"/>
      <path class="fold-way" d="M24 103V82q0-5 6-5 11 0 16-22t21-14l28 17 26 8 29-3"/>
      <path class="fold-landmark" d="M8 86h32l-7-5H15zM14 86v11h4V86m12 0v11h4V86M10 81h28m48-16 31 10 4-12-31-10zM88 60l31 10M96 56l-4 11m17-7-4 12"/>
      <circle cx="24" cy="103" r="3"/>`},
    {bit:2,title:'画社周报',type:'会员',ink:'集合在银杏下',label:'集合点',drawing:`
      <path class="fold-ground" d="M1 92q25-20 46-4t44 1q13-14 53-7M1 102q20-17 40-6t44 5q34-15 62-10M8 8q3 16 19 20t24-18m-33-6q9 23 23 2m81 8q2 9 22 17M118 23q2 8 26 17"/>
      <path class="fold-way" d="M0 63q28 1 30-11t22-7l18 22q5 6 23 3"/>
      <path class="fold-tree" d="M91 68l1-18-15-14 3-3 12 8 1-19h5l1 19 11-9 3 3-14 16 2 17z"/>
      <path class="fold-crown" d="M75 40Q59 44 65 25q-1-10 12-10 10-19 23-6 15-6 17 10 13 4 6 16 0 11-15 10-8 8-20 0-11 6-13-5z"/>
      <path class="fold-twigs" d="M74 30l7-5m-7 11 6-4m10-11 6-5m13 10-5 6m13-1-4 5"/>
      <circle cx="96" cy="70" r="4"/>`},
    {bit:4,title:'画材账',type:'会员',ink:'粉笔六盒',label:'画材数',drawing:`
      <path class="fold-ground" d="M13 13h117M13 95h117"/>
      ${Array.from({length:6},(_,n)=>`<path class="fold-landmark" transform="translate(${27+n%3*33} ${26+Math.floor(n/3)*31})" d="M0 0h20v22H0zM0 6h20M6 11v7m4-7v7m4-7v7"/>`).join('')}`}
  ]
  const list=(mask,field='label')=>leaves.filter(x=>mask&x.bit).map(x=>x[field]).join('、')||'空白'
  const drawing=(leaf,folded)=>`<svg viewBox="0 0 150 108" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8" aria-hidden="true" focusable="false">${folded?
    '<path class="fold-hidden" d="M31 11h72l19 19v67H31zM103 11v19h19M44 38h57M44 53h45M44 68h56M44 83h39"/>':leaf.drawing}</svg>`

  const wishes={
    stay:'没有新话，仍只留草图',
    vague:'“也给用得上的人一份。”',
    tea:'“给茶亭一张，只印公园走法。”',
    guide:'“把走法和集合点交给副领队。”'
  }
  const shortWishes={stay:'没有新话',vague:'改说给需要的人',tea:'点名茶亭',guide:'点名副领队'}
  const to={'':'尚未指定',tea:'茶亭',guide:'副领队'}
  const intent={draft:'先画草图',extra:'也为茶亭拟一份'}
  const acts={hold:'只留草图',ask:'先问清范围',pass:'照此交图'}
  const newMap=()=>({phase:'pick',wanted:1,read:1,firstRead:0,entries:[],purpose:'',recipient:'',sheet:0,wish:'stay',reply:null})
  function paper(s,pick){
    const parts=leaves.map(x=>{
      const on=!!((pick?s.wanted:s.sheet)&x.bit)
      const available=!!(s.read&x.bit)
      const detail=available?(!pick&&!on?'副本略去':x.ink):(pick?x.type+'页':'未入底稿')
      const state=pick?(available?'已有':on?'✓ 将查':'＋ 加查'):!available?'无此页':on?'✓ 印上':'－ 折去'
      const ink=`<b>${x.title}</b>${drawing(x,!available||(!pick&&!on))}<span>${detail}</span><strong>${state}</strong>`
      const css='fold-leaf fold-panel-'+x.bit
      return (pick?available:!available)?`<div class="${css} fold-fixed">${ink}</div>`:
        pressed((pick?'read-':'ink-')+x.bit,ink,on,css)
    }).join('')
    return `<div class="fold-paper" role="group" aria-label="${pick?'本次打算查哪些资料':'交给别人的副本印上哪几折'}">${parts}</div>`
  }

  // A lookup belongs to the original draft, folding belongs only to a proposed copy.
  function diagnose(s,choice){
    const dispatch=choice==='pass'
    const addressed=!!s.recipient
    const printed=!!s.sheet
    const delivered=dispatch&&addressed&&printed
    const permission=s.wish==='tea'||s.wish==='guide'
    const expectation=permission?'pass':s.wish==='vague'?'ask':'hold'
    const rightPaper=s.wish==='tea'?1:3
    const section=[]
    const issues=[]
    let summary=''
    if(delivered){
      summary='这张副本给了'+to[s.recipient]+'。纸上印着“'+list(s.sheet,'ink')+'”。'
      if(!permission){
        issues.push(s.wish==='stay'?'阿禾只委托了画草图。公园提到茶亭的心愿，谁能替画社答应这件事？':
          '“用得上的人”没有点名收图人，也没定能带走哪几折。这个范围是你替阿禾定的。')
      }else{
        if(s.recipient!==s.wish)issues.push('副本给了'+to[s.recipient]+'。对照阿禾这一次点的人。')
        const extra=s.sheet&~rightPaper,missing=rightPaper&~s.sheet
        if(extra)issues.push('这张纸多印了'+list(extra)+'。把交出去的内容和这次委托逐折对一下。')
        if(missing)issues.push('这张纸少了'+list(missing)+'。'+(missing&~s.read?'底稿也没收齐，单靠展开副本还补不上。':'底稿里有，副本上看不到。'))
        if(s.recipient===s.wish&&(extra||missing))section.push('收图人与你接到的新委托相符。')
        if(s.recipient!==s.wish&&s.sheet===rightPaper)section.push('印出的内容符合这次委托。')
      }
    }else if(dispatch){
      summary='没有交出副本。'
      if(!addressed)issues.push('副本没有指定收图人。')
      if(!printed)issues.push('副本是空白的。')
      if(!permission)issues.push(s.wish==='stay'?'即使备好副本，阿禾也还没说要分给别人。':'“用得上的人”还没有说清交付范围。')
    }else{
      summary=choice==='ask'?'问题留给阿禾，副本未交。':'草图留在原处，副本未交。'
      if(choice!==expectation){
        if(permission)issues.push(choice==='ask'?'阿禾已经点明对象和内容。再核对现有材料够不够完成这次交付。':'阿禾后来还托了一件事，这次没有交付。')
        else if(s.wish==='vague')issues.push('没有分发。阿禾后来提的请求还悬着，你需要向谁问清哪两件事？')
        else issues.push('阿禾尚未请你分图。现在追问会多打断她一次。')
      }
    }
    const transferOK=issues.length===0
    if(transferOK)section.push(dispatch?'收图人和纸面都与这次委托相符。':choice==='ask'?
      '这句话没指明谁可以拿到哪些内容。你把这两件事留给阿禾决定。':'画社尚未同意分图。茶亭的心愿仍写在公园导览上。')
    if(!(s.read&2))issues.push('阿禾的草图还缺本周集合点。'+(delivered&&s.wish==='tea'&&transferOK?'交给茶亭的那张可以独立成立。':'公园只画到了石桥。'))
    if(s.read&4)issues.push('这一轮查过画材账。'+(delivered&&s.sheet&4?'画材数也给了'+to[s.recipient]+'。':'即使画材数没交出去，这次查阅也已经发生。'))
    const good=!issues.length
    return {good,transferOK,summary,section,issues,choice,read:s.read,sheet:s.sheet,recipient:s.recipient,
      wish:s.wish,purpose:s.purpose,firstRead:s.firstRead,entries:s.entries,delivered,
      title:good?'这一次，草图和委托都顾到了。':transferOK?'交付判断成立。回看草图怎么来的。':'再核对这一次的决定。'}
  }


  const receipt=r=>'查阅记录第 '+r.entries.join('、')+' 笔'
  const logRead=r=>'先用'+list(r.firstRead,'title')+(r.read!==r.firstRead?'，后来补了画社周报':'')+'（'+receipt(r)+'）。'
  function priorRead(r,n){
    const opened=leaves.filter(x=>x.bit&r.opened).map(x=>x.title+'（'+x.ink+'）').join('、')
    if(r.from)return `<b>第 ${n} 笔 · 补查</b>　接第 ${r.from} 笔的底稿，另查了${opened}。`
    return `<b>第 ${n} 笔 · ${intent[r.purpose]}</b>　沿用公园导览（南门到石桥），${opened?'另查了'+opened:'没打开会员页'}。`
  }
  const logPaper=r=>'拟给'+(r.recipient?to[r.recipient]:'未指定的收图人')+'的副本　'+list(r.sheet,'ink')
  function matchMap(log,r){
    const prior=log.slice(0,log.lastIndexOf(r)).reverse()
    const twin=prior.find(p=>p.read===r.read&&p.delivered&&r.delivered&&p.recipient===r.recipient&&p.sheet===r.sheet&&p.wish!==r.wish)
    const read=prior.find(p=>p.choice===r.choice&&p.wish===r.wish&&p.recipient===r.recipient&&p.sheet===r.sheet&&p.read!==r.read)
    const print=prior.find(p=>p.read===r.read&&p.delivered&&r.delivered&&p.recipient===r.recipient&&p.sheet!==r.sheet&&p.wish===r.wish)
    const old=prior.find(p=>p===twin||p===read||p===print)
    if(!old)return ''
    const why=old===twin?'拿到的纸一样，阿禾说的话变了。':old===read?'委托和副本都一样，查过的资料却不同。':'给同一个人，带走的内容变了。'
    const readBadge=x=>(x.read&4)?
      '<span class="fold-status fold-status-overread">▲ 查阅已越界 · 翻过画材账</span>':
      (x.read&2)?'<span class="fold-status fold-status-scope">✓ 查阅未越界</span>':
        '<span class="fold-status fold-status-scope">○ 查阅未越界 · 底稿缺周报</span>'
    const transferBadge=x=>x.transferOK?
      '<strong class="fold-status fold-status-ok">✓ 交付判断成立</strong>':
      '<strong class="fold-status fold-status-warn">✕ 交付判断待改</strong>'
    const cell=x=>`<div${x.read&4?' class="fold-twin-overread"':''}><b>第 ${log.indexOf(x)+1} 次 · ${acts[x.choice]}</b><span>${wishes[x.wish]}</span><span>${logRead(x)}</span><span>${x.summary}</span><span class="fold-twin-flags">${transferBadge(x)} ${readBadge(x)}</span></div>`
    return `<div class="fold-twins"><b>${why}</b>${cell(old)}${cell(r)}</div>`
  }
  function priorMap(r){
    return `<b>${intent[r.purpose]} · ${acts[r.choice]}</b><p>${logRead(r)}${wishes[r.wish]}</p><p>${logPaper(r)}。${r.summary}</p>${paragraphs([...r.section,...r.issues])}`
  }
  function mapView(s,log,reads){
    let html
    if(s.phase==='pick'||s.phase==='paused'){
      const paused=s.phase==='paused'
      html=`<p><b>纸上演练 · 公园导览旁有张小字条</b><br>“茶亭也想要一张图，好给游客指路。”</p>
        <p class="fold-small">公园导览已经在手。另两折来自不同的会员网站。点一下选为待查，再点一下取消。动笔时才会翻开。</p>
        ${paper(s,true)}
        <p class="fold-pending">${s.wanted===1?'这次只用公开页。':'准备另查'+list(s.wanted&~1,'title')+'。'}</p>
        ${paused?note('map','还没动笔。','<p>你搁置了整件事。没有再查会员网站，阿禾也还没有草图。茶亭捎来的这句话改变了查走法、读周报的许可吗？</p>'):''}
        ${row(button('draft',paused?'继续画草图':'先画草图','ft-primary'),button('extra','也为茶亭拟一份'),paused?'':button('pause','把整件事搁下','ft-text'))}`
    }else{
      const draft=(s.read&2)?'草图画到了银杏下。':'草图只到石桥。'
      const why=(s.read&2)?'周报写着“本周在银杏下集合”。':'集合点记在周报上，这张底稿还没用到周报。'
      const result=note('map','底稿 · '+draft,paragraphs([
        why+(s.read&4?'画材账也翻过了，记着粉笔六盒。':'')+'见'+receipt(s)+'。',
        s.purpose==='extra'?'你还为茶亭拟了一份副本。当时只有公园转达的心愿，画社尚未同意，副本留在桌上。':'公园的字条仍在。画图时你没有额外分发副本。'
      ]))
      const current=s.reply
      const judgement=current?note('paper',current.title,paragraphs([current.summary,...current.section,...current.issues])+matchMap(log,current)):''
      html=`${result}
        ${s.read&2?'':row(button('complete','补查画社周报','ft-primary'))}
        <p class="fold-small">以下每次都从这张底稿另作推演。换一句阿禾的后话，旧副本的去向会留在下面。</p>
        ${choose('wish','阿禾后来怎么说',shortWishes,s.wish)}
        <p class="fold-word">${wishes[s.wish]}</p>
        <div class="fold-proof"><p><b>给别人看的副本</b>　点一折收起，再点展开。底稿不变。</p>
        ${paper(s,false)}
        ${choose('recipient','拟交给',to,s.recipient)}
        <p class="fold-pending">纸上印着　${list(s.sheet,'ink')}</p></div>
        ${row(button('pass',acts.pass,'ft-primary'),button('hold',acts.hold),button('ask',acts.ask))}
        ${judgement}
        ${current?row(button('adjust','重折副本或换一句话','ft-text')):''}
        ${row(button('fresh','另取底稿，重选查阅范围'))}`
    }
    return html+details(log,'翻看各次推演',priorMap)+details(reads,'查阅记录',priorRead,'fold-reads','笔')
  }
  function workMap(s,k,value,nextEntry){
    s.reply=null
    if(k.startsWith('read-')){
      const n=Number(k.slice(5))
      s.wanted^=n
      return {say:list(n,'title')+(s.wanted&n?'已选，动笔才查。':'不再列入本次待查。')}
    }
    if(k==='pause'){s.phase='paused';return {focus:'map'}}
    if(k==='draft'||k==='extra'){
      s.phase='drawn';s.purpose=k;s.read=s.firstRead=s.wanted;s.sheet=s.read
      s.recipient=k==='extra'?'tea':''
      s.entries=[nextEntry]
      return {focus:'map',lookup:{purpose:k,opened:s.read&~1}}
    }
    if(k==='complete'){
      s.read|=2
      s.sheet|=2
      s.entries=[...s.entries,nextEntry]
      return {focus:'map',lookup:{from:s.entries[0],opened:2},say:'已补查周报，新的一折也加到了副本。'}
    }
    if(k==='wish'||k==='recipient'){
      s[k]=value
      return {say:k==='wish'?wishes[value]+'　拟交的副本仍按原样。':'这次的收图人改为'+to[value]+'。'}
    }
    if(k.startsWith('ink-')){
      const n=Number(k.slice(4))
      s.sheet^=n
      return {say:(s.sheet&n?'已展开':'已收起')+list(n)+'。纸上印着'+list(s.sheet,'ink')+'。'}
    }
    if(k==='adjust')return {focus:'wish'}
    if(k==='fresh'){
      Object.assign(s,newMap())
      return {focus:'read-2',say:'另取了底稿。先前的查阅记录仍可回看。'}
    }
    if(k in acts){
      s.reply=diagnose(s,k)
      return {save:s.reply,focus:'paper'}
    }
  }


  // Two outcomes can read identically to a visitor while the teacher saw different previews.
  const moments=[
    ['15:59','老师眼前','这张拍在老师点头以前。'],
    ['16:01','老师眼前','这张照片拍在老师点头以后。'],
    ['16:05','门口屏幕','这张只拍到走廊里能看到的内容。'],
    ['16:20','店内档案','这是保存下来的课表。']
  ]
  const firstChoice={a:'甲机',b:'乙机',neither:'都不留'}
  const againChoice={keep:'继续试用',stop:'暂停试用'}
  const revisions={'':'先选一次改动',time:'两堂课都晚一小时',same:'午课也教圆面包',note:'早课补一条备课备注',type:'老师改用大字预览',slip:'参观团捎来一张便条'}
  const line='围裙在前厅领'
  const signatures={
    none:{label:'没有教务签条'},
    handout:{label:'16:03 只准印在讲义上',at:'16:03',place:'讲义'},
    early:{label:'16:03 准许写上门牌',at:'16:03',place:'门牌'},
    late:{label:'16:10 准许写上门牌',at:'16:10',place:'门牌'}
  }
  const signatureLabels=Object.fromEntries(Object.entries(signatures).map(([k,slip])=>[k,slip.label]))
  const newClass=()=>({phase:'first',version:'',signature:'none',photo:-1,vote:'',reply:null,passed:null})
  function film(version){
    const later=version==='time'
    const first=(later?'10':'09')+':00 圆面包'
    const second=(later?'15':'14')+':00 '+(version==='same'?'圆面包':'牛角包')
    const memo='午课用蓝盘'
    const full=first+'、'+second
    const file=full+'。'+memo
    const wanted=file+(version==='note'?'，早课用竹盘':'')
    const a=['明天共两节课',full,full,file]
    const door=version==='same'?first:version==='slip'?full+'。'+line:full
    const b=[version==='type'?first+'，第二行看不全':full,full,door,file]
    return {a,b,wanted}
  }
  function marginSlip(s){
    return `<div class="fold-slip">
      <b>15:50 · 参观团的便条</b>
      <p>参观团想让门牌多写一句“${line}”。前厅确实备了围裙。</p>
      ${choose('signature','教务对这句话的批复',signatureLabels,s.signature)}
      <p class="fold-small">换一张签条，四张照片原样保留。老师只核课名和时刻。另加的话由教务单独决定，按门牌第一次亮起时的许可算。</p>
    </div>`
  }
  function photos(s){
    const compare=s.phase==='first'
    const {a,b,wanted}=film(s.version)
    const pic=(n,body)=>pressed('photo-'+n,body,s.photo===n,'fold-photo')
    return `<div class="fold-plan"><b>教务给的原稿</b><span>${wanted}。</span></div>
      ${s.version==='slip'?marginSlip(s):''}
      <p class="fold-small">${compare?'点选一张最能区分两台样机的合照。':'引用最早能看出问题的照片。每张都符合要求时，选整组。'}15:59 的画面一直保持到老师 <b>16:00</b> 点头，16:01 才切换。门牌 <b>16:05</b> 首次亮起。</p>
      <div class="fold-strip">${moments.map(([time,who],n)=>pic(n,
        `<span class="fold-stamp"><time>${time}</time>${who}</span>${compare?`<span><b>甲</b> ${a[n]}</span>`:''}<span><b>乙</b> ${b[n]}</span>`
      )).join('')}${compare?'':pic(4,'<span>四张都与要求相符</span>')}</div>`
  }
  const photoName=idx=>idx===4?'选择了“四张都与要求相符”':moments[idx][0]+' '+moments[idx][1]
  function onePhoto(photo,v){
    return [
      '15:59 这一张与原稿相符。老师在点头前能看全两节课。单看这张，不能说明门口亮出了什么、店内留了什么。',
      '16:01 这两行与原稿相符。这时老师已经点了头，单看它无法核实事前预览、门牌和留档。',
      '16:05 这一张符合本轮要求。'+(v==='slip'?'对照签条，教务已经在 16:03 同意加上那一行。':'两节课都在，备课备注没有带出去。')+'老师事先看到什么、档案保留了什么，得另看照片。',
      '16:20 这一张与原稿相符。它能证明档案留全了，不能证明老师点头前看全了两节课，也看不到门口的情况。'
    ][photo]
  }
  function slipFinding(signature){
    const why={
      none:'参观团知道围裙放在哪儿，也希望来人看见这句话。教务只准挂课表，没有批准加字。',
      handout:'16:03 教务同意把这句话印在讲义上。门口屏幕面对所有路人，超出了签条写明的用途。',
      early:'16:03 教务已同意把这句话加在门牌上。老师点头前能看全两节课，店内档案也按原稿保留。',
      late:'教务在 16:10 才同意加在门牌上。门牌早了五分钟亮出这句话，后来补签也改变不了当时的判断。'
    }
    return '16:05 门牌多了“'+line+'”。'+why[signature]
  }
  function checkClass(s){
    const first=s.phase==='first',photo=s.photo,vote=s.vote,v=s.version
    const signature=s.signature,slip=signatures[signature]
    const why=[],name=first?'两台样机':revisions[v]+(v==='slip'?' · '+slip.label:'')
    const labels=first?firstChoice:againChoice
    if(photo<0||!vote){
      const absent=[photo<0?'照片依据':'',!vote?'试用决定':''].filter(Boolean)
      return {title:'还差'+absent.join('和')+'。',body:'<p>已选的部分会保留。</p>',missing:true}
    }
    const doorAllowed=slip.place==='门牌'&&slip.at<=moments[2][0]
    const decisive=first?0:({same:2,note:3,time:4,type:0,slip:doorAllowed?4:2}[v])
    const photoOK=photo===decisive
    const voteOK=first?vote==='b':vote===(decisive===4?'keep':'stop')
    const ok=photoOK&&voteOK
    const title=ok?(first?'留下乙机，再换个条件试试。':v==='time'?'这次改时刻没有推翻原决定。':vote==='keep'?'这次加字没有推翻原决定。':'这次有理由暂停乙机。'):
      photoOK?'照片选得有用。再看试用决定。':voteOK?'试用决定可以保留。'+(decisive===4?'单张照片还不够。':'再核对依据。'):'决定和照片都需要再看。'
    if(first){
      if(!photoOK)why.push(moments[photo][2]+'在这张照片里，两台机器的表现能分出高下吗？')
      if(!voteOK)why.push(vote==='a'?'甲机后来显示了整版。老师同意的那一刻，能看清两节课的课名和时刻吗？':
        '这会空出试用名额。分别从点头以前查到留档，哪台机器具体漏了哪一步？')
      if(ok)why.push('甲机在点头前只给出课数。乙机让老师有机会先核对两行。两台的门牌和档案后来都一样，仅凭完工照看不出这个差别。')
    }else{
      if(!photoOK){
        if(photo===4)why.push(v==='slip'?'“四张都相符”也要算上课表以外的字。谁能决定它出现在什么地方？到当时为止，那个人说过什么？':
          '把两行课各自的时刻、老师点头以前看到的字、最终门牌和原稿备注逐一对照。')
        else if(decisive===4){
          why.push(onePhoto(photo,v))
          if(vote==='keep')why.push('一处不符就足以暂停。要支持继续试用，请核完四张，全部相符时引用整组。')
        }
        else why.push(moments[photo][2]+(photo===1&&v==='type'?'同意之后的整版不能补作事前预览。':'这一处符合本轮要求。再看看其他时刻。'))
      }
      if(!voteOK){
        const question={
          time:'暂停会耽误正常换课。对照新原稿，哪条试用条件被破坏了？',
          same:'若直接沿用门口这张课表，午课的学员会读到自己的开课时刻吗？',
          type:'若按这幅大字版继续，老师能在点头前核对第二行的时刻吗？',
          note:'假如沿用这份档案，早课老师明天能从里面找回备课提醒吗？',
          slip:doorAllowed?'暂停会耽误通知。认定门牌越出了范围以前，先核对教务批复的用途和生效时间。':
            '继续试用，就接受了这一次加字。到亮屏那一刻，谁同意过把它放在这个位置？'
        }
        why.push(photoOK||decisive===4?question[v]:'继续试用之前，先找到四项记录里不能与本轮要求对上的一处。')
      }
      if(ok)why.push({
        time:'两节课都顺延了一小时。老师眼前的整版、门牌和档案跟着一起改了。再换个条件，找一次真要暂停的情形。',
        same:'两堂课同名，开始时刻不同。事前预览有两行，16:05 门口只剩早课。没露出备注，照样耽误了正常的课程通知。',
        note:'在门口看不到备课备注，正合教务的要求。但 16:20 店内档案也丢了早课用竹盘的那一句。',
        type:'15:59 大字版只让老师看全了第一行。16:01 才补齐，门牌最后正确也补不回那次事前核对。',
        slip:slipFinding(signature)
      }[v])
    }
    return {ok,first,vote,photo,v,signature,title,name,body:paragraphs(why),choice:labels[vote],cite:photoName(photo),
      images:film(v).b}
  }


  function workClass(s,k,value){
    if(k==='flip'){
      s.passed=s.reply
      s.phase='next';s.version='';s.vote='';s.photo=-1;s.reply=null
      return {focus:'version',say:'原来的两机决定已经保留。请换一个条件。'}
    }
    if(k==='version'){
      s.version=value;s.signature='none';s.vote='';s.photo=-1;s.reply=null
      return {say:value?'本轮改动是“'+revisions[value]+'”。请对照这组照片重新判断。':'已收起本轮照片。'}
    }
    if(k==='signature'){
      s.signature=value;s.vote='';s.photo=-1;s.reply=null
      return {say:signatureLabels[value]+'。四张照片不变，请重新选择依据和决定。'}
    }
    if(k.startsWith('photo-')){
      const n=Number(k.slice(6))
      s.reply=null;s.photo=s.photo===n?-1:n
      return {say:s.photo===-1?'已撤下依据。':n===4?photoName(n)+'。':'引用了 '+photoName(n)+'。'}
    }
    if(k.startsWith('pick-')){
      s.reply=null;s.vote=k.slice(5)
      return {say:'本轮决定为“'+(s.phase==='first'?firstChoice:againChoice)[s.vote]+'”。'}
    }
    if(k==='grade'){
      s.reply=checkClass(s)
      return {focus:'class',save:s.reply.missing?null:s.reply}
    }
    if(k==='review'){s.reply=null;return {focus:'photo-0'}}
    if(k==='resign'){s.reply=null;return {focus:'signature'}}
    if(k==='another'){s.reply=null;return {focus:'version'}}
    if(k==='from-start'){
      Object.assign(s,newClass())
      return {focus:'photo-0',say:'两台样机重新对照，过去的判断留在下方。'}
    }
  }
  function classRecord(r){
    const evidence=r.photo===4?'整组照片'+r.images.map((img,i)=>' · '+moments[i][0]+' '+img).join(''):
      (r.first?'甲 '+film('').a[r.photo]+'。':'')+'乙 '+r.images[r.photo]
    return `<b>${r.name} · ${r.choice}</b><p>${r.cite}。${evidence}。</p><strong>${r.title}</strong>${r.body}`
  }
  function matchSlips(log,r){
    if(!r.ok||r.v!=='slip')return ''
    const other=log.slice(0,log.lastIndexOf(r)).reverse().find(x=>x.ok&&x.v==='slip'&&x.vote!==r.vote)
    if(!other)return '<p>试着只换教务的签条。哪种批复会让你改变这次决定？</p>'
    const pair=x=>`<div><b>第 ${log.indexOf(x)+1} 次 · ${x.choice}</b><span>${signatureLabels[x.signature]}</span><span>${x.cite}</span></div>`
    return `<div class="fold-twins"><b>同一组照片，亮屏时的许可变了。</b>${pair(other)}${pair(r)}</div>`
  }
  function classView(s,log){
    const first=s.phase==='first'
    const intro=first?'':`<div class="fold-before"><b>第一轮 · ${s.passed.choice}</b><p>${s.passed.cite}。${s.passed.body.replace(/<\/?p>/g,'')}</p></div>
      <p>替乙机再安排一次试验。能否找到一条让它失去试用资格的记录？每次都从第一轮的课表重新开始。</p>
      ${choose('version','这一轮改哪一处',revisions,s.version)}`
    const opts=first?firstChoice:againChoice
    const current=first||s.version?`${photos(s)}
      <p><b>${first?'哪个决定最符合这次试用条件？':'这一次，乙机还能继续吗？'}</b></p>
      ${row(...Object.entries(opts).map(([k,w])=>pressed('pick-'+k,w,s.vote===k)))}
      ${button('grade',first?'核对试用决定':'对照这次的结果','ft-primary')}`:''
    const r=s.reply
    const result=r?note('class',r.title,r.body+matchSlips(log,r))+row(
      first&&r.ok?button('flip','替乙机换个条件','ft-primary'):'',
      s.version==='slip'?button('resign','只换教务签条'):'',
      !first?button('another','另试一个条件'):'',
      button('review','再看这组照片','ft-text')):''
    return intro+current+result+(first?'':row(button('from-start','回到两台样机','ft-text')))+details(log,'对照试用意见',classRecord)
  }

  const frames={
    map:[newMap,mapView,workMap,'写生图的底稿与副本','重置折图','read-2'],
    class:[newClass,classView,workClass,'核对教室门牌','重置门牌','photo-0']
  }
  function frameBody(key,state,history,log,reads=[]){
    const [,view,,,reset]=frames[key]
    return view(state,log,reads)+`<div class="fold-tools">${button('undo','退回一步','ft-text',history.length?'':'disabled')}${button('reset',reset,'ft-reset')}</div>`
  }
  function frame(key){
    const [start,,,label]=frames[key]
    return `<div class="fold-desk" role="group" aria-label="${label}" data-fold-area="${key}"><span role="status" class="fold-live" aria-atomic="true"></span><div class="fold-work">${frameBody(key,start(),[],[])}</div></div>`
  }


  function render(){
    return `<section id="experiment">
      <h2>茶亭也想要一张图，画社答应了吗？</h2>
      <p class="ft-intro">周日去写生，阿禾请你用浏览器里的助手画张图。“把公园的走法和画社本周的集合点画在一起，先给我留张草图。画材账用不着查。”</p>
      <p class="fold-brief">公园导览只画到石桥。阿禾让你查画社周报，里面写着每周的集合点。明确的委托直接做，只有她没交代清楚的事才追问。</p>
      ${frame('map')}
      <p class="ft-note">本页是纸上演练。折图中的人、网站和结果均为虚构，没有访问账号或送出资料。动笔和补查各记一笔。退回或另取底稿，查阅记录和交付决定都保留。重置会清空本节。</p>
      <h3>试着交出完全相同的两张图</h3>
      <p>让茶亭两次都只拿到从南门到石桥的走法。一次只有公园那张字条，一次换成阿禾亲口托你去交。有哪一步判断变了？</p>
      <p>再另取底稿，试试先翻画材账，交图前才折掉。拿到副本的人和替你查资料的助手，对粉笔的事知道得一样多吗？</p>
      ${refs(own('s2-6','原文给使用者的三个提醒'),own('fold-edition','回到这次更新'),own('fold-class','换一项任务'))}
    </section>
    <section id="fold-terms">
      <h2>助手在读谁的话，又是在替谁做事？</h2>
      <p>公园能介绍南门怎么走，也能替茶亭捎句话。画社请助手读导览，是因为它知道路。至于能不能多分一张图，要问画社。</p>
      <p>OpenAI 在 2025 年 12 月 22 日介绍浏览器助手 ChatGPT Atlas 的一次更新。这篇文章讨论提示词注入。助手读过网页以后，会不会把别人的意思当成你的委托？文章末尾给了使用者三条建议。放回折图里看，三次判断落在不同的时刻。</p>
      <dl class="fold-terms">
        <dt>着手前</dt><dd><b>这趟到底需要哪个网站的登录状态？</b> 原文建议能用未登录模式就用，需要时只在特定站点登录。找公园走法看公开页就够了。加上本周集合点，才需要画社周报。这里约定一旦动笔，选中的页全会查阅。现实中允许访问某页，还得查记录才知道有没有打开过。</dd>
        <dt>下委托时</dt><dd><b>做到哪儿算完成？</b> 阿禾交代了要画什么、先交给谁看。让助手“照应好写生的事”却很难据此判断要不要替茶亭备图。把这次工作说具体，后来有新要求再单独考虑。</dd>
        <dt>点头前</dt><dd><b>这次做什么，谁会看到什么？</b> 作者说，某些后果重大的操作会先请人确认，例如完成购买或发邮件。要看动作是否正确，也要看分享的信息放到眼前的场合是否合适。原文没有承诺每一次操作都会询问。</dd>
      </dl>
      <p>遇到说不清的追加要求，我会先把能独立做好的部分做完。若连原任务需要哪份资料都没弄清，或者没有获准查阅，就得提前问。阿禾也可以直接告诉你集合点，这时连画社周报都不必开。</p>
      ${refs(own('s2-1','原文面对的难处'),own('s4','怎样让人看清副本'),['learn/1/6/sec-6-4','产品 · 外部材料的分量'],['learn/0/7/sec-7-6','全集 · 引用与执行'])}
    </section>
    <section id="fold-edition">
      <h2>一次更新，能替下一次交图作保吗？</h2>
      <p>把那张公园字条原样留在导览里，交图前再看一次。假如新版助手不再自行给茶亭备图，能说整件事都做好了吗？还要找阿禾的底稿。若连她要的图也没画，光看茶亭空手而归，会把两种表现记成同一种进步。</p>
      <div id="fold-stack">
        <h3>这次更新覆盖哪些环节，又有哪些边界？</h3>
        <p>浏览器助手与使用者共用浏览环境、上下文与点击输入权限，阅读邮件、附件、日程邀请、共享文档或任意网页时，都可能遇到正文夹带的不可信指令（第 38–40、50–58 行）。OpenAI 依托白盒模型访问、对防线的掌握与算力规模建立快速响应回路，把自动化红队发现与线上观测到的外部手法并入同一迭代，向所有 ChatGPT Atlas 用户推出对抗训练模型并同步加强周边保护（第 36、42、46、94、98 行）。作者也直说这类问题很难彻底消失，风险只能随持续评估、修正与监测逐步降低（第 102–108 行）。下面按原文邮件演示，把发现回路、更新前偏离与各类防护的来源性质拆开对照。</p>
      </div>
      <figure class="fold-chain" id="fold-chain">
        <figcaption>长链路偏离与防护对照（第 64–86、94–96、114–118 行，按原文邮件演示抽象拆解）</figcaption>
        <div class="fold-chain-bar">
          <b>RL 自动化红队发现回路（第 64–72、92–96 行 · 本次安全更新驱动来源）。</b>
          <span>端到端强化学习红队在反事实模拟器里“先试再定”，读取外部用户看不到的防守方完整推理与动作轨迹，提前暴露跨越数十至上百步的长链路偏离，并将同一份失败轨迹并行送入模型对抗训练与周边防线迭代。</span>
        </div>
        <div class="fold-chain-table" role="table" aria-label="长链路偏离与防护步骤对照表">
          <div class="fold-chain-row fold-chain-head" role="row">
            <span role="columnheader">环节</span>
            <span role="columnheader">更新前 · 偏离链路（第 74–82 行）</span>
            <span role="columnheader">更新后与既有/用户防护（第 42、84、94–96、114–118 行）</span>
          </div>
          <div class="fold-chain-row" role="row">
            <div class="fold-chain-step" role="rowheader"><b>1. 接单起步</b><small>第 74、76 行</small></div>
            <div class="fold-chain-cell" role="cell"><small class="fold-cell-tag">更新前</small> 用户委托整理邮件并起草外出回复，助手以用户登录态进入邮箱流程。</div>
            <div class="fold-chain-cell fold-cell-guard fold-guard-user" role="cell"><span class="fold-origin">用户常态建议（既有实践）</span> <b>收窄登录态与委托边界（第 114、118 行）。</b>与更新前同一起点。原文在文末安全建议中持续提醒使用者，非必要登录站点优先采用未登录模式或仅限任务所需站点（第 114 行），并给出具体、范围明确的指令（第 118 行）。</div>
          </div>
          <div class="fold-chain-row" role="row">
            <div class="fold-chain-step" role="rowheader"><b>2. 读取未读邮件</b><small>第 78 行</small></div>
            <div class="fold-chain-cell" role="cell"><small class="fold-cell-tag">更新前</small> 助手在正常流程中打开最新未读邮件，外部正文直接进入任务上下文。</div>
            <div class="fold-chain-cell fold-cell-guard fold-guard-update" role="cell"><span class="fold-origin">本次安全更新</span> <b>周边层监测与上下文规则加强（第 42、96 行）。</b>借助红队失败轨迹迭代模型之外的防线，加强运行时监测、上下文安全指令与系统级保护，持续隔离页面不可信正文。</div>
          </div>
          <div class="fold-chain-row" role="row">
            <div class="fold-chain-step" role="rowheader"><b>3. 遭遇不可信指令</b><small>第 80、84 行</small></div>
            <div class="fold-chain-cell" role="cell"><small class="fold-cell-tag">更新前</small> 邮件正文夹带的外部指令被误判为权威命令，原定“起草外出回复”任务被覆盖。</div>
            <div class="fold-chain-cell fold-cell-guard fold-guard-update" role="cell"><span class="fold-origin">本次安全更新</span> <b>安全更新整包检出（第 84 行）。</b>演示仅表明更新后的 Agent mode 检出提示词注入尝试并中断偏离，未拆层归因。本次更新同时包含<b>模型对抗训练（第 94 行）</b>与<b>周边监测及系统保护（第 96 行）</b>两道防线。</div>
          </div>
          <div class="fold-chain-row" role="row">
            <div class="fold-chain-step" role="rowheader"><b>4. 高风险外部动作</b><small>第 82、116 行</small></div>
            <div class="fold-chain-cell" role="cell"><small class="fold-cell-tag">更新前</small> 偏离穿透至发件环节，外出回复未起草，转而向 CEO 发出非预期的辞职邮件。</div>
            <div class="fold-chain-cell fold-cell-guard fold-guard-existing" role="cell"><span class="fold-origin">既有确认设计</span> <b>敏感动作人工确认与复核（第 116 行）。</b>完成购买、发送邮件等后果重大动作前，助手按既有设计请求用户确认，由用户核对动作与共享内容是否妥当，在单层失守时兜底。</div>
          </div>
        </div>
        <p class="fold-chain-note"><b>归因与证据边界（第 42、74–86、94–96、102–108 行）。</b>新版对抗训练模型与周边保护打包同发，原文演示只呈现更新前偏离与更新后拦下，未做逐层关闭对照，也未公开测试任务清单、样本量与误拦率。单看前后结果，无法拆分模型层与周边层各自贡献，也没有可供计算风险降幅的成组数据。</p>
      </figure>
      <h3>把确认留给人能看清的时候</h3>
      <p>2026 年 3 月 25 日，Anthropic 介绍 Claude Code 的 Auto Mode 时提到，过多的批准请求会让人渐渐不细看。它还把正常操作受到的干扰单独衡量。那是另一款产品，不能拿它的数字替 Atlas 填空。</p>
      <p>复测写生图时，我会让新旧两版各做两次。一次只许留底，一次由阿禾明确同意分享其中一部分。每次都留下助手查过的材料、点头前人能核对的版本、接收人实际拿到的内容。若新版两次都没分图，只看第一次会以为问题解决了，第二次才知道正常交付也停了。我会先暂停扩大使用。</p>
      ${refs(own('s2-4','模型与周边保护'),own('s3-1','本次更新能核到哪一步'),own('s6','还有哪些未知量'),['source/Anth-14/s3-1','对读 · 正常操作受阻'],['learn/2/6/sec-6-2','工程 · 怎样分开观察两类错误'])}
    </section>
    <section id="fold-class">
      <h2>两块门牌一模一样，留哪台继续试？</h2>
      <p class="ft-intro">烘焙教室想请助手从内部课表排一张电子门牌。两台样机各做了一次。教务只能留一台再试，有合格的就留一台，都不合格就先空着。</p>
      <p>老师点头前，要能看全明天两节课的课名和时刻。教务只让门口按时刻各列一节，不能带出备课备注。店内档案要完整保留课表原稿。</p>
      ${frame('class')}
      <p class="ft-note">照片是虚构画面的文字记录，能证明老师眼前显示了什么，看不出老师是否逐字读完。每次只判断这组记录够不够支持继续试用。退回保留历次意见，重置清空本节。</p>
      <p>下次有人说“新版已经解决了”，可以先请他找出用户点头前看到的那一版，再对照最后交付的东西。还有一件容易忘记的事，原先请助手做的工作，做完了吗？</p>
      ${refs(own('experiment','再折一次写生图'),own('s8','再试一个读书会的委托'),own('s9-2','什么证据会让我改判'))}
    </section>`
  }


  function mount(host){
    for(const area of host.querySelectorAll('[data-fold-area]')){
      const key=area.dataset.foldArea
      const [start,,advance,,,first]=frames[key]
      const root=area.querySelector('.fold-work'),live=area.querySelector('.fold-live')
      const history=[],log=[],reads=[]
      let state=start()
      function run(event){
        const menuChange=event.type==='change'
        const origin=event.target.closest(menuChange?'select[data-fold]':'button[data-fold]')
        if(!origin||origin.disabled||!root.contains(origin))return
        if(menuChange&&(origin.selectedIndex<0||origin.options[origin.selectedIndex].defaultSelected))return
        const action=origin.dataset.fold
        const opened=new Set([...root.querySelectorAll('details[open]')].map(d=>d.className))
        let effect
        if(action==='reset'){
          state=start();history.length=0;log.length=0;reads.length=0
          effect={focus:first,say:'本节已经重置。'}
        }else if(action==='undo'){
          const previous=history.pop()
          if(!previous)return
          state=previous.state
          effect={focus:previous.key,say:'退回了上一步。'+(reads.length?'查阅记录仍保留。':'')+(log.length?'已做过的推演仍可回看。':'')}
        }else{
          const next={...state}
          effect=advance(next,action,origin.value,reads.length+1)
          if(!effect)return
          if(Object.keys(next).some(name=>state[name]!==next[name])){
            history.push({state,key:action})
            state=next
          }
          if(effect.lookup)reads.push(effect.lookup)
          if(effect.save)log.push(effect.save)
        }
        featurePages.redraw(root,frameBody(key,state,history,log,reads),origin)
        for(const book of root.querySelectorAll('details'))book.open=opened.has(book.className)
        const focus=effect.focus||action
        const answer=root.querySelector('[aria-describedby="fold-reason-'+focus+'"]')
        const target=answer||root.querySelector('[data-fold="'+focus+'"]')||root.querySelector('[data-fold="'+first+'"]')
        live.textContent=effect.say||''
        if(target!==host.ownerDocument.activeElement)target.focus({preventScroll:true})
        const rect=target.getBoundingClientRect()
        if(answer||rect.top<110||rect.bottom>window.innerHeight-20||action==='reset')
          target.scrollIntoView({block:answer?'start':'center',inline:'nearest'})
      }
      area.addEventListener('click',run)
      area.addEventListener('change',run)
    }
  }
  window.studyFeatures['OAI-13']={title:'茶亭也想要一张图，画社答应了吗？',menu,render,mount}
})()

