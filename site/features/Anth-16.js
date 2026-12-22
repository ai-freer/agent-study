;(()=>{
  'use strict'
  const menu=[
    ['experiment','折下署名再拟题'],
    ['folio-passage','三条不同的路'],
    ['folio-proof','谁能判断环境合格'],
    ['folio-studio','译稿在中途打开过吗']
  ]
  const here=(id,label)=>`<a href="#source/Anth-16/${id}">${label}</a>`
  const button=(key,label,attrs='')=>`<button type="button" data-folio="${key}" ${attrs}>${label}</button>`
  const pick=(key,label,on)=>button(key,label,`aria-pressed="${on}"`)
  const main=(key,label)=>button(key,label,'class="ft-primary"')
  const actions=(...items)=>`<div class="ft-actions folio-actions">${items.join('')}</div>`
  const field=(title,inner)=>`<fieldset class="folio-field"><legend>${title}</legend>${inner}</fieldset>`
  const select=(key,label,options,value)=>`<label class="folio-select"><span>${label}</span><select data-folio="${key}">${Object.entries(options).map(([k,t])=>`<option value="${k}"${k===value?' selected':''}>${t}</option>`).join('')}</select></label>`
  const feedback=(zone,title,text)=>`<div class="folio-feedback" tabindex="-1" role="group" aria-labelledby="folio-${zone}-result" aria-describedby="folio-${zone}-why">
    <strong id="folio-${zone}-result">${title}</strong><p id="folio-${zone}-why">${text}</p></div>`
  const log=(title,items)=>items.length?`<details class="folio-log"><summary>${title} · ${items.length} 次</summary><ol reversed>${items.slice().reverse().map(item=>`<li>${item}</li>`).join('')}</ol></details>`:''
  const leaves={desk:'在编辑桌上取下',api:'交给接口拆分',show:'展出时才遮住'}
  const schedule={early:'先送稿，再等核验',late:'等核验放行后再送稿'}
  const reviews={ready:'已确认是签审版本',gap:'还没收到确认'}
  const blank=()=>({fold:'show',timing:'early',review:'ready',phase:'plan',guess:'',rounds:[]})
  const completed=s=>['no','stop','halt','mismatch','done'].includes(s.phase)
  const kind={wait:'等核验回单',no:'隔离或调试设置不符',stop:'回单到来前放弃',check:'程序待核，尚未放行',halt:'等程序确认时放弃',mismatch:'程序与签审版本不符',done:'已拟题'}
  // This exercise splits one proof across receipts. A partial receipt never
  // counts as clearance. Only the fictional editor can choose to send early.
  function footprint(s){
    const used=s.phase==='done'
    const sent=used||(s.timing==='early'&&s.phase!=='plan')
    const apiName=sent&&s.fold!=='desk'
    const coreName=used&&s.fold==='show'
    return {sent,used,apiName,coreName,
      point:coreName?'接口、加载器':apiName?'仅接口':'服务端无',
      first:s.timing==='early'&&s.fold!=='desk'}
  }
  function receipt(s){
    if(s.phase==='wait')return '回单还没到，密钥服务尚未放行。'
    if(s.phase==='stop')return '放弃时还没收到回单，未获放行。'
    const settings=s.phase==='no'?'隔离、关闭调试两项中有不符。':'隔离、关闭调试两项都符合要求。'
    const program=s.review==='ready'?'回单已确认运行的是签审版本。':
      s.phase==='done'?'补件确认运行的是签审版本。':
      s.phase==='mismatch'?'补件显示运行的程序与签审版本不符。':'运行的是不是签审版本，还没核实。'
    const verdict=s.phase==='done'?'密钥服务已放行。':s.phase==='check'?'密钥服务尚未放行。':s.phase==='halt'?'放弃时未获放行。':'密钥服务拒绝放行。'
    return settings+program+verdict
  }

  // The two strips are a local manuscript. The crease marks which copy goes
  // to the service. No dynamic fonts, images or sound are fetched.
  function leaf(s){
    const detached=s.fold==='desk'
    return `<figure class="folio-paper${detached?' folio-detached':''}">
      <div class="folio-page">
        <div class="folio-poem"><small>冬季征文　·　第 ${s.rounds.length+1} 稿</small><b>湖面冻住那天，<br>我把小船拖进了院子。</b></div>
        <svg class="folio-boat" viewBox="0 0 202 122" aria-hidden="true">
          <g class="folio-far"><path d="M5 66l28-23 7 4 19-17 17 11 10-6 44 35M95 43l30-23 6 5 10-8 55 40M7 72l50-1m44-1 94-1M4 81h18m133-4h42M28 107h32m69-1h43m-108 8h63"/>
          <path d="M24 50l8-1 4 5 6-3 6 2 10-13 6 6 7-1M112 30l12 1 8 7 6-11 5 4 5-2 14 10"/></g>
          <g class="folio-hull"><path d="M26 75Q77 89 163 76L142 96Q98 102 47 95Z"/>
          <path d="M26 75Q66 69 163 76M44 82l10 10m3-8 6 8m4-7 5 7m7-6 3 6m8-5 2 5m8-5 1 5m9-6-1 6m12-7-2 7m15-8-5 7m16-9-6 8"/>
          <path d="M79 74V21m1 4q29 14 47 42H80Zm6 10q16 9 30 27h-30Z"/></g>
          <path class="folio-far" d="M34 100h28m88-4h40M12 87h17m-4-59 7-3m-7 3-6-7m142-1 5-5m-5 5-7-4"/>
        </svg>
      </div>
      <figcaption class="folio-sign"><b>署名　青禾</b> <span>${detached?'留在编辑桌':s.fold==='api'?'若送稿，由接口拆下':'若送稿，随正文拟题'}</span></figcaption>
    </figure>`
  }
  function prep(s){
    return `${leaf(s)}
      ${field('这一行署名，在哪里拆开？',actions(...Object.entries(leaves).map(([k,v])=>pick('fold-'+k,v,s.fold===k))))}
      ${select('timing','送稿顺序',schedule,s.timing)}
      <p class="folio-ask">拟题端的核验回单还没到。到这一刻，服务端有程序读过“青禾”两个字吗？</p>
      ${actions(button('guess-yes','猜读过，走到这一步'),button('guess-no','猜没读过，走到这一步'))}`
  }
  function waitNote(s){
    const f=footprint(s)
    const right=(s.guess==='yes')===f.first
    const title=(right?'预判相符。':s.guess==='no'?'你猜没读过。':'你猜读过。')+(f.first?'接口已经读过署名。':'服务端还没读到署名。')
    const text=!f.sent?'稿纸还在桌上。你选了等核验放行，编辑还没有把稿子交给接口。':
      !f.apiName?'接口已经读过正文。你送去的那一份没有落款。':
      s.fold==='api'?'接口先读了整页，再拆下落款。后面要传的那份只剩正文，前面的阅读已经发生。':
      '接口收到整页，要读到文字才能分词。拟题还没开始，展签也还没排版。'
    return feedback('paper',title,text)
  }
  function resultNote(s){
    const f=footprint(s)
    const before=!f.sent?(s.phase==='check'?'整份稿子还在编辑桌上，接口没收到稿。':'这次没有送稿。'):!f.apiName?'接口读过正文，名字留在桌上。':'接口已经读过“青禾”。'
    if(s.phase==='wait')return waitNote(s)
    if(s.phase==='check')return feedback('paper','只核实了两项，密钥服务尚未放行。',before+'隔离和关闭调试都符合要求，还缺一项确认。运行的程序是不是签审版本？')
    if(s.phase==='done'){
      const when=s.timing==='late'?'密钥服务放行后，编辑才把稿子交给接口。':'放行前，接口就收到了稿子。'
      const why=f.coreName?'接口和加载器都处理过署名。只在展签上遮住它，改不了此前读过什么。':
        f.apiName?'加载器只拿到正文。接口先处理了整页，随后才把署名拆走。':'这次交的只有正文。接口和加载器都读到了故事，署名留在桌上。'
      return feedback('paper','三项都已核实，展签上只印了《小船过冬》。',when+why)
    }
    const stopped=s.phase==='no'?'隔离或调试设置不符，密钥服务拒绝放行。':
      s.phase==='mismatch'?'补件显示程序与签审版本不符，密钥服务拒绝放行。':
      s.phase==='stop'?'回单还没来，编辑已放弃拟题。':'程序尚待确认时，编辑放弃了拟题。'
    return feedback('paper',stopped,before+'这一轮加载器没有处理来稿，也没有用权重拟题。')
  }
  function row(id,head,mark,state,copy){
    return `<li class="folio-${state}" data-folio-stop="${id}"><span aria-hidden="true" class="folio-lamp"></span>
      <div><b>${head}</b><small>${mark}</small></div><p>${copy}</p></li>`
  }
  function paths(s){
    const f=footprint(s)
    const closed=completed(s)
    const idle=closed?'本轮未到':'还没到'
    const apiTag=!f.sent?idle:f.apiName?'正文和署名':'只有正文'
    const coreTag=!f.used?(closed?'本轮未用':'尚未用稿'):f.coreName?'正文和署名':'只有正文'
    return `<figure class="folio-routes">
      <figcaption>第 ${s.rounds.length+1} 稿　·　${kind[s.phase]}<br><span class="folio-receipt">${receipt(s)}</span><br>实点表示做过，空圈表示没有做，问号表示资料没有说明；方点为旁支权重，不经接口。</figcaption>
      <ol>
      ${row('api','来稿到接口',apiTag,f.sent?'made':'idle',f.sent?(s.fold==='api'?'明文分词，取下署名，再加密正文。':'明文分词，再加密。'):'稿纸留在本地。')}
      ${row('relay','推理服务主体',f.sent?'转交密文':idle,f.sent?'made':'idle',f.sent?(s.fold==='show'?'转交整页的密文，读不到文字。':'转交正文的密文，读不到文字。'):'没有收到这份稿件。')}
      ${row('core','可信加载器',coreTag,f.used?'made':'idle',f.used?'在推理侧解密，调用加速器拟题。':s.phase==='check'?'程序待核，尚未获准解密。':s.phase==='wait'?'仍在等核验回单。':'加载器本轮没有处理稿件。')}
      ${row('reply','题名回程',f.used?'中途可读吗？':closed?'没有题名':'还没题名',f.used?'unknown':'idle',f.used?'离开加载器以前已加密。返回时经由接口，接口是否又解密过，原文没有交代。':'还没有可供回传的文字。')}
      </ol>
      <div class="folio-side">
        <div class="folio-side-head">旁支路径 · 密文直入可信加载器，不经接口</div>
        <ul>${row('weights','模型权重',f.used?'加载器内使用':closed?'本轮未用':'尚未用',f.used?'made':'idle',f.used?'按原文设计，在加载器内解密，明文权重不交给接口。':'权重是模型用的参数，不随原稿寄来。')}</ul>
      </div></figure>`
  }
  function conditions(s){
    return `<p class="folio-caption">第 ${s.rounds.length+1} 稿　·　${leaves[s.fold]}　·　${schedule[s.timing]}</p>`
  }
  function summary(s){
    const f=footprint(s)
    return `<b>${kind[s.phase]}</b>　${leaves[s.fold]}，${schedule[s.timing]}。<br>回单到来前猜${s.guess==='yes'?'已读':'没读'}，当时${f.first?'接口读过署名':'服务端没读过署名'}。<br>${receipt(s)}<br>${f.sent?'已送稿':'未送稿'}。读过署名的地方　${f.point}。${f.used?'加载器用了权重。题名经接口返回，中途是否解密未说明。':'本轮未用权重，没有题名。'}`
  }
  function compare(s){
    if(!s.rounds.length)return ''
    const prev=s.rounds.at(-1),a=footprint(prev),b=footprint(s)
    const diff=a.sent!==b.sent?'一份到了接口，另一份没送出去。':
      !a.sent?'两份都留在编辑桌上，接口一份也没收到。':
      a.apiName!==b.apiName?'两份都到了接口，随稿送到接口的署名只有一份。':
      !a.apiName?'两次都只送了正文，署名都留在编辑桌上。':
      a.coreName!==b.coreName?'两次接口都处理了署名，只有一次把它带进了加载器。':
      a.first!==b.first?'两次接口都读过署名，一次在回单到来前，另一次等到放行才送。':
      a.used!==b.used?'两次读到署名的位置相同，只有一回用了权重拟题。':'两次读到署名的位置相同。'
    return `<div class="folio-compare"><b>把两稿叠起来看</b>
      <p>${a.used===b.used?(a.used?'展签上一样，都是《小船过冬》。':'两次都没有题名。'):'只有一份出了题名。'}${diff}</p>
      ${[prev,s].map((x,i)=>`<p>第 ${s.rounds.length+i} 稿　${kind[x.phase]}<br>处理过署名　${footprint(x).point}</p>`).join('')}</div>`
  }
  function paper(s){
    if(s.phase==='plan')return prep(s)+log('此前各稿的经过',s.rounds.map(summary))
    const controls=s.phase==='wait'?`<p class="folio-ask">试填下一张回单。拟题端要隔离运行、关闭相关调试，用的也得是经过多人复核并签署的程序。三项一起核验，密钥服务决定是否允许解密。</p>
      ${select('review','回单中的运行程序一栏',reviews,s.review)}
      ${actions(main('agree','隔离、关闭调试都相符'),button('deny','隔离或调试设置不符'),button('stop','不等回单，放弃拟题'))}`:
      s.phase==='check'?actions(main('finish','补件确认是签审版本'),button('reject','补件显示版本不符'),button('stop','不再等，放弃拟题')):
      actions(main('again','留下经过，再试一稿'))
    return `${conditions(s)}${resultNote(s)}${controls}${paths(s)}${completed(s)?compare(s):''}
      ${log('回看各稿的经过',completed(s)?[...s.rounds,s].map(summary):s.rounds.map(summary))}`
  }
  function paperAction(s,k,v){
    if(k==='timing'||k==='review')return {...s,[k]:v}
    if(k.startsWith('fold-'))return {...s,fold:k.slice(5)}
    if(k.startsWith('guess-'))return {...s,guess:k.slice(6),phase:'wait'}
    if(k==='again'){
      const {rounds,...item}=s
      return {...blank(),fold:s.fold,timing:s.timing,review:s.review,rounds:[...rounds,item]}
    }
    const phase={agree:s.review==='gap'?'check':'done',deny:'no',stop:s.phase==='wait'?'stop':'halt',finish:'done',reject:'mismatch'}[k]
    return {...s,phase}
  }

  // The second exercise asks what is identifiable from an incomplete record.
  // Two accounts differ only during the unobserved interval.
  const accounts={
    read:'站内打开译稿，核过文字再加密转交。',
    keep:'原封转交，次日复查时仍留着一份副本。',
    raw:'站内打开译稿，以明文交给导演。',
    sealed:'全程只搬运密件，原封交给导演。'
  }
  const verdicts={opened:'中转站读过',closed:'中转站没读过',unknown:'还不能确定'}
  const access={public:'可用大厅音箱',private:'只在耳机里试听'}
  const findings={
    notice:['加场通知','制作人签字同意把 18 号译稿用于今晚八点这场大厅公播。','unknown','public','新增的是使用许可，中转站处理文字的经过仍然缺一段。'],
    previous:['上一份的记录','17 号译稿曾由中转站逐字校对，制作人也特许 17 号公播。','unknown','private','两条记录都属于 17 号。两份文件经过同一站，仍要逐份核对。'],
    proof:['校对批注','18 号交接时，站内校对员对照译稿全文，指出第十二个字是“潮”。','opened','private','校对员拿到了这份译稿的文字，才能逐字核读。'],
    later:['新排期','制作人同意从明早九点起，18 号可以在大厅播放。','unknown','private','批复从明早才生效。今晚八点仍按原委托，也没补上站内处理记录。'],
    carried:['全程跟单','从收件到转出，跟单员逐步核实了 18 号的去向。站内只原封转交，没有打开过。','closed','private','跟单覆盖了整段中转，确认这份译稿从收进到转出始终没有打开。']
  }
  const freshStudio=()=>({chosen:[],caseId:'',call:'',air:'',solved:false,reply:null,previous:[]})
  const toggles=(prefix,items,selected)=>actions(...Object.entries(items).map(([k,t])=>pick(prefix+'-'+k,t,selected===k)))
  function testimony(s){
    if(!s.solved)return `${field('把仍有可能的经过全部挑出来',`<div class="folio-accounts">${Object.entries(accounts).map(([k,t])=>pick('case-'+k,t,s.chosen.includes(k))).join('')}</div>`)}
      ${field('那么，关于这份译稿，哪句话可以写进说明？',actions(...Object.entries(verdicts).map(([k,v])=>button('judge-'+k,v))))}
      ${s.reply?feedback('story',...s.reply):''}`
    return `<p tabindex="-1" class="folio-saved">刚才留下的两种经过　·　打开核字再加密，或原封转交。仅凭收发记录，两者都可能。</p>
      <p>今晚八点，主持人还想把译稿放到大厅音箱里。制作人只授权导演用耳机试听，变更用途须取得制作人对此次公播的许可。</p>
      <p><b>再找一份材料，让“中转站读没读过”有定论。</b>顺便替导演核一下今晚的使用范围。每次只假设新增一项，前一次查到的材料不带过来。</p>
      ${select('caseId','这回调来什么',{'':'选一份材料',...Object.fromEntries(Object.entries(findings).map(([k,v])=>[k,v[0]]))},s.caseId)}
      ${s.caseId?`<blockquote class="folio-slip"><b>${findings[s.caseId][0]}</b>　${findings[s.caseId][1]}</blockquote>
          ${field('对 18 号的中转，能写下什么？',toggles('call',verdicts,s.call))}
          ${field('今晚八点，许可范围最宽到哪里？',toggles('air',access,s.air))}
          ${actions(main('reviewCase','重判 18 号译稿'))}
          ${s.reply?feedback('story',...s.reply):''}`:''}
      ${log('对照各次假设',s.previous)}
      ${actions(button('reopen','重新挑选可能的经过','class="ft-text"'))}`
  }
  function testAccounts(s,k){
    const yes=key=>s.chosen.includes(key)
    const decide=verdicts[k]
    const lead='你选了“'+decide+'”。'
    if(!s.chosen.length)return ['先留下可能的经过。',lead+'对照手里的记录，再下结论。']
    if(yes('raw')||yes('keep')){
      const reason=(yes('raw')?'转出栏写着加密，核对你选的明文交付。':'')+(yes('keep')?'次日复查没有副本，和仍留一份对不上。':'')
      return ['留下的经过和记录有冲突。',lead+reason+'暂时不能用这一组经过作证。']
    }
    if(!yes('read')||!yes('sealed')){
      if(yes('read')&&k==='closed')return ['留下的经过和结论直接冲突。',lead+'你只留下了“站内打开译稿、核过文字”，这与“中转站没读过”自相矛盾。另外，进出两次都是密件，记录里也没有哪一项要求一定要核字，再想想是否漏掉了另一种可能经过。']
      if(yes('sealed')&&k==='opened')return ['留下的经过和结论直接冲突。',lead+'你只留下了“全程只搬运密件、原封转交”，这与“中转站读过”自相矛盾。另外，中转站交出去的是密件，也不能说明接收和转出之间的每一刻，再想想是否漏掉了另一种可能经过。']
      const gap=yes('read')?'进出两次都是密件，记录里有哪一项要求一定要核字？':'中转站交出去的是密件，这能说明接收和转出之间的每一刻吗？'
      return ['还可以再问一句。',lead+gap]
    }
    if(k!=='unknown')return ['两种经过，能支持同一句话吗？',lead+'两条路都符合目前的记录。再看它们在站内处理文字的方式。']
    return null
  }
  function afterReading(s){
    if(!s.call||!s.air)return ['还缺'+(!s.call&&!s.air?'两项判断':!s.call?'中转判断':'今晚的使用范围')+'。','核对同一份译稿和同一场节目。']
    const [,,fact,show,reason]=findings[s.caseId]
    const reading=s.call===fact,usage=s.air===show
    const usageNote=usage?'今晚的安排也有依据。':
      show==='public'?'这份签字指向同一稿、今晚八点和大厅。':
      ['proof','carried'].includes(s.caseId)?'这份记录仅涉中转/校对过程，并未授予公播许可。主持人的请求本身不能扩大委托。':
      '查清准许公播的稿号和时段。主持人的请求本身不能扩大委托。'
    const detail=(reading?'中转判断有据。':s.call==='unknown'?'你保留了疑问。':s.call==='closed'?'你写了没有读过。':'你写了读过。')+
      reason+usageNote
    if(!reading||!usage)return [!reading&&!usage?'两项都要再看。':!reading?'用途判断保留，再看中转。':'中转判断保留，再看用途。',detail]
    if(fact==='unknown')return ['两项判断成立，中转仍有疑问。',detail+'换一份能说明站内经过的材料再试。']
    return ['这条新记录让中转有了定论。',reason+'今晚仍只供导演用耳机试听。试试换一份材料，能否让中转结论朝另一个方向改变？']
  }
  function studioAction(s,k,v){
    if(k.startsWith('case-')){
      const id=k.slice(5)
      return {...s,chosen:s.chosen.includes(id)?s.chosen.filter(x=>x!==id):[...s.chosen,id],reply:null}
    }
    if(k.startsWith('judge-')){
      const reply=testAccounts(s,k.slice(6))
      return {...s,solved:!reply,reply}
    }
    if(k==='caseId')return {...s,caseId:v,call:'',air:'',reply:null}
    if(k==='reopen')return {...freshStudio(),chosen:s.chosen,previous:s.previous}
    if(k==='reviewCase'){
      const reply=afterReading(s)
      if(!s.call||!s.air)return {...s,reply}
      const entry=`<b>${findings[s.caseId][0]}</b>　${findings[s.caseId][1]}<br>所选　${verdicts[s.call]}，${access[s.air]}。<br>${reply.join('')}`
      return {...s,reply,previous:[...s.previous,entry]}
    }
    const [part,val]=k.split('-')
    return {...s,[part]:s[part]===val?'':val,reply:null}
  }

  const areas={paper:[blank,paper,paperAction,'重新拿一张稿纸'],story:[freshStudio,testimony,studioAction,'重读收发记录']}
  function inside(id,s,history){
    return `${areas[id][1](s)}
      <div class="folio-nav">${button(id+'-undo','退回一步','class="ft-text"'+(history?'':' disabled'))}${button(id+'-reset',areas[id][3],'class="ft-reset"')}</div>`
  }
  function unit(id){
    return `<div class="folio-lab" data-folio-lab="${id}"><div role="status" aria-atomic="true" class="folio-live"></div>
      <div class="folio-interior">${inside(id,areas[id][0](),false)}</div></div>`
  }
  function render(){
    return `<section id="experiment">
      <h2>没有拿到题名，署名就没被读过吗？</h2>
      <p class="ft-intro">编辑想请 AI 给一篇短文拟题。展签只印题名。作者还有一个要求，服务端任何程序都不该读到署名。你会怎么送这张稿纸？</p>
      <p class="ft-note">纸上推演里，接口接稿，拟题端另行核验。假设编辑能先等到拟题端获准解密，再交稿。这里的“读过”指程序处理过明文。有没有人翻看、有没有存档，还得另查。</p>
      ${unit('paper')}
      <p class="ft-note">人物、折稿办法、分次到达的核验回单和题名都是虚构的。每稿单独核验，假设放行后都能拟题。放弃拟题会结束这一稿，保留已经发生的事。“退回一步”可以改选，重演另一种经过。没有发出稿件或调用模型。</p>
      <h3>把两份没有题名的稿子放在一起</h3>
      <p>都选展出时才遮名，第一份先送，第二份先等。两次都让隔离或调试设置不符。如果只能看到退稿的结果，哪一份曾把署名交到了接口？再换一种折法，看看能否让一份稿子既拿到题名，也遵守作者的要求。</p>
      <p>原文里的“明文”，就是程序能直接处理的内容。它可能只出现片刻。写一句“最后没存下来”，还没有回答它曾在哪里出现过。</p>
      <p class="ft-source">${here('s1','原文的两种保护目标')}　${here('s2-1','哪些地方需要明文')}　${here('s8','换一条记录自己判断')}</p>
    </section>
    <section id="folio-passage">
      <h2>稿件、权重和题名，分三条路追</h2>
      <p>2025 年 6 月 18 日，Anthropic 介绍了一份机密推理研究草图。作者希望保护两样东西，一样是用户带来的资料，另一样是模型权重，也就是模型计算要用的参数。它们到达计算位置的路不一样。</p>
      <figure class="folio-map">
        <svg class="folio-map-wide" viewBox="0 0 680 236" role="img" aria-label="机密推理三条分路图：用户来稿经接口明文分词再加密，经推理服务主体转交可信加载器；模型权重作为独立旁支以密文直入可信加载器，不经过接口；生成结果离开加载器前加密，经接口返回时是否再次解密留问号。">
          <defs>
            <marker id="folio-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M1 1.5L8.5 5L1 8.5" fill="none" stroke="var(--ink)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
            </marker>
            <marker id="folio-arrow-reply" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M1 1.5L8.5 5L1 8.5" fill="none" stroke="var(--sem-env-ink)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
            </marker>
            <marker id="folio-arrow-weights" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M1 1.5L8.5 5L1 8.5" fill="none" stroke="var(--sem-model-ink)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
            </marker>
          </defs>
          <g class="folio-map-main">
            <rect x="14" y="24" width="112" height="58" rx="8"/>
            <text x="70" y="48" class="fm-title">用户来稿</text>
            <text x="70" y="68" class="fm-sub">加密发出</text>
            <rect x="172" y="24" width="136" height="58" rx="8" class="fm-warn"/>
            <text x="240" y="48" class="fm-title">接口 API Server</text>
            <text x="240" y="68" class="fm-sub">明文分词 · 再加密</text>
            <rect x="354" y="24" width="124" height="58" rx="8"/>
            <text x="416" y="48" class="fm-title">推理服务主体</text>
            <text x="416" y="68" class="fm-sub">仅转交密文</text>
            <rect x="524" y="24" width="142" height="66" rx="8" class="fm-core"/>
            <text x="595" y="49" class="fm-title">可信加载器</text>
            <text x="595" y="70" class="fm-sub">隔离内解密 · 调加速器</text>
            <path d="M126 53H168" marker-end="url(#folio-arrow)"/>
            <path d="M308 53H350" marker-end="url(#folio-arrow)"/>
            <path d="M478 53H520" marker-end="url(#folio-arrow)"/>
          </g>
          <g class="folio-map-reply">
            <path d="M562 90V128H258V86" stroke-dasharray="9 5" marker-end="url(#folio-arrow-reply)"/>
            <path d="M222 82V128H70V86" stroke-dasharray="9 5" marker-end="url(#folio-arrow-reply)"/>
            <rect x="304" y="114" width="214" height="28" rx="14" class="fm-pill"/>
            <text x="411" y="133" class="fm-sub">回程加密经接口 · 中途可读吗？</text>
          </g>
          <g class="folio-map-weights">
            <rect x="172" y="166" width="184" height="54" rx="8" stroke-dasharray="2 4"/>
            <text x="264" y="189" class="fm-title">旁支 · 模型权重</text>
            <text x="264" y="208" class="fm-sub">密文保存 · 不经接口</text>
            <path d="M356 193H628V94" stroke-dasharray="2 4" marker-end="url(#folio-arrow-weights)"/>
            <text x="492" y="185" class="fm-sub">仅在加载器内解密</text>
          </g>
        </svg>
        <div class="folio-map-stack" role="group" aria-label="机密推理三条分路（纵向排布）">
          <div class="folio-lane folio-lane-main">
            <div class="folio-lane-head"><span class="folio-line-key folio-key-main" aria-hidden="true"></span><b>去程（实线）· 用户来稿</b></div>
            <ol class="folio-lane-steps">
              <li><strong>用户来稿</strong><span>加密发出</span></li>
              <li class="fm-warn"><strong>接口 API Server</strong><span>明文分词 · 再加密</span></li>
              <li><strong>推理服务主体</strong><span>仅转交密文</span></li>
              <li class="fm-core"><strong>可信加载器</strong><span>隔离内解密 · 调加速器</span></li>
            </ol>
          </div>
          <div class="folio-lane folio-lane-reply">
            <div class="folio-lane-head"><span class="folio-line-key folio-key-reply" aria-hidden="true"></span><b>回程（长虚线）· 生成结果</b></div>
            <p class="folio-lane-flow">可信加载器 → 经接口 API Server → 返回用户</p>
            <p class="folio-lane-pill"><span aria-hidden="true">？</span>回程加密经接口 · 中途可读吗？</p>
          </div>
          <div class="folio-lane folio-lane-weights">
            <div class="folio-lane-head"><span class="folio-line-key folio-key-weights" aria-hidden="true"></span><b>旁支（点线）· 模型权重</b></div>
            <p class="folio-lane-flow">密文保存 · 不经接口 → 直入可信加载器</p>
            <p class="folio-lane-note">仅在加载器内解密</p>
          </div>
        </div>
        <figcaption>三条路按原件第 47–59、87–92 行绘制：去程（实线）在接口触碰明文；回程（长虚线）经接口返回且原文留白；模型权重（点线旁支）直入加载器。</figcaption>
      </figure>
      <dl class="folio-text">
        <dt>用户来稿</dt><dd>请求到达服务前已经加密。接口服务（API Server）先解密，处理文字、切分成 Token，再加密转交。原文明确说，这一站很重要，具体怎么保护它超出了本文范围。</dd>
        <dt>模型权重</dt><dd>权重可以加密保存。需要计算时，可信加载器在推理侧解密使用。按这份设计，明文权重不会离开加载器。来稿经过接口，不能据此把权重也画到接口上。</dd>
        <dt>生成结果</dt><dd>题名离开加载器前已经加密，还要经过接口回到编辑手里。去程写明了接口解密，回程仅说经由接口返回。对回程中的处理，留个问号才忠于原文。</dd>
      </dl>
      <p>这三段来自原文第 47–59、87–92 行。把三条路叠起来读，才能看清“只在加载器里解密”这句话最容易漏掉的限定。说的是哪样东西，又是在整段服务里的哪一侧？</p>
      <p class="ft-source">${here('s3-1','逐行核对原件')}　${here('s3-2','原文配图')}　<a href="#learn/0/7/sec-7-5">全集 · 能为哪些承诺作证</a></p>
    </section>
    <section id="folio-proof">
      <h2>谁有资格打开稿子？</h2>
      <p>推理服务的主体经常修改。原文第 54–63 行提出，把接触明文的职责集中给一个很小的程序，放在隔离的虚拟机里。它叫加载器（Loader），负责调用加速器并把结果加密。服务主体眼里，它像一台“虚拟加速器”。主体能够发起请求，自己只经手密文。</p>
      <h3>程序审过，眼前跑的又是哪一个？</h3>
      <p><b>先看程序。</b>文中的虚拟加速器只接受经安全持续集成服务签署的程序，签署背后有多位工程师的复核。这个要求把能交来运行的程序限在一个较小的范围里。</p>
      <p><b>再核实这一回跑的程序。</b>原文第 67–75 行要求加密内存有硬件隔离。文中以可信平台模块（TPM）为例，说明同一份证明要覆盖三件事。加载器按预期隔离，相关调试功能已关闭，正在运行的代码也确实经过复核与签署。密钥服务（Keyserver）据此决定是否放行，允许解密。</p>
      <p>回到编辑桌，假设回单只填了隔离和调试两栏。第三栏空着，整份核验就还没通过。此时放弃拟题，两种送稿顺序各留下什么记录？分栏、补件和寄稿前等回单是本页的教学假设。原文没有规定编辑能查到这样的回单，也没有给每份来稿安排一次代码签审。</p>
      <h3>还有谁需要信任？</h3>
      <p>第 67–77 行也交代了难处。在那时的设计里，主机与加速器如何安全地共享加密内存还不成熟，仍得依赖计算供应商保护物理机房和虚拟机监视器。不能只拿一份环境证明，就替整条路上的每一站作担保。</p>
      <p>作者还谈到独立第三方验证、额外的出口限制、推理前的安全审核，以及把硬件信任根延伸到加速器。这些是当时提出的方向。第 39、77、81、94 行没有给出产品部署清单，也没有可用于推算延迟和费用的实测数据。</p>
      <p><b>换一条承诺来检验。</b>2026 年 1 月 23 日，OpenAI 介绍 Codex 的零数据留存安排时，仍提到服务端可以处理上一轮随请求带回的加密推理内容。一个问题是请求结束后留下什么，另一个问题是处理时谁能读到。采购时我会请对方分开说明，还会请编辑另核作者许不许公开作品。</p>
      <p><b>再对读身份隔离与 2026 年重测口径。</b>2026 年 10 月 23 日，Google Cloud（Goog-06，第 112–121 行）重点拆解用户、受托任务与实际运行环境的身份边界，回答“谁在做事”，仍不能代替“本次材料由哪些组件读过明文”。回到 2025 年这份研究草图，它提出的硬件前提、程序签审、环境证明与回程行为都须随具体产品重测：只要某套实现把分词前移、改写回程解密位置，或主机与加速器已支持硬件级共享加密内存，原草图里“接口必读明文”或“仍须托付机房与监视器”的边界就会随之改写，必须以当次实测与接口文档为准，而不能拿早期草图替现役服务作证。</p>
      <p class="ft-source">${here('s2-2','加载器的职责')}　${here('s2-3','运行环境的三个条件')}　${here('s6','仍需查证的部分')}　<a href="#source/OAI-01/s2-5">对读 · 跨轮内容与留存</a>　<a href="#source/Goog-06/s2-4">对读 · 四种身份与权限边界</a>　<a href="#learn/2/6/sec-6-1">工程 · 谁批准行动</a></p>
    </section>
    <section id="folio-studio">
      <h2>18 号译稿在中途打开过吗？</h2>
      <p>配音棚昨天送出一份译稿，今天复查。导演拿到了可读的稿子。中转站有没有也读到译文？拿出 18 号的三行记录，替制作人把可能的经过留下来。</p>
      <ol class="folio-transit">
        <li><b>收进</b>中转站收到加密的译稿。</li>
        <li><b>转出</b>站里交给导演的也是加密的译稿。</li>
        <li><b>次日</b>复查时，中转站没有留下副本。</li>
      </ol>
      ${unit('story')}
      <p class="ft-note">配音棚、人物和各份记录均为教学假设。这里的“读过”包括站内程序处理过明文。练习只复盘收发与授权，没有真实的文件或播放操作。</p>
      <p>回到自己的项目，挑一句最容易写得太满的隐私承诺。把主语改成具体材料，把“始终”拆成处理前、处理中和交还后。哪一段仍然只能写“还需确认”？</p>
      <p class="ft-source">${here('experiment','回到征文稿纸')}　${here('s9-3','对读不同的保护承诺')}　<a href="#learn/1/6/sec-6-2">产品 · 何时要另取授权</a></p>
    </section>`
  }

  function mount(host){
    for(const region of host.querySelectorAll('[data-folio-lab]')){
      const id=region.dataset.folioLab
      const root=region.querySelector('.folio-interior')
      const live=region.querySelector('.folio-live')
      const [fresh,,act]=areas[id],history=[]
      const locate=k=>root.querySelector(`[data-folio="${k}"]`)
      let s=fresh()
      function respond(e){
        const origin=e.target.closest(e.type==='change'?'select[data-folio]':'button[data-folio]')
        if(!origin||origin.disabled||!root.contains(origin))return
        let k=origin.dataset.folio
        const undo=k===id+'-undo',reset=k===id+'-reset'
        const logOpen=!!root.querySelector('.folio-log')?.open
        if(reset){
          s=fresh()
          history.length=0
        }else if(undo){
          if(!history.length)return
          const item=history.pop()
          s=item.s;k=item.k
        }else{
          if(e.type==='change'&&(origin.selectedIndex<0||s[k]===origin.value))return
          const next=act(s,k,origin.value)
          if(Object.keys(next).every(key=>s[key]===next[key]))return
          history.push({k,s})
          s=next
        }
        featurePages.redraw(root,inside(id,s,history.length),origin)
        const journal=root.querySelector('.folio-log')
        if(logOpen&&journal)journal.open=true
        const first=root.querySelector('button:not(:disabled),select')
        const answer=root.querySelector('.folio-feedback')
        const config=k==='again'||k==='reopen'
        const advanced=k.startsWith('judge-')&&s.solved
        const deliver=e.type==='click'&&answer
        let focus
        if(undo)focus=locate(k)
        else if(reset||config)focus=first
        else if(advanced)focus=root.querySelector('.folio-saved')
        else if(deliver)focus=answer
        else focus=locate(k)
        if(!focus||focus.disabled)focus=first
        if(!focus)return
        live.textContent=reset?'本节已重开。':undo?'退回一步。'+(answer?.querySelector('strong').textContent||''):
          k==='again'?'上一稿的经过已保留。请再选条件。':k==='reopen'?'保留已选经过，可以重新判断。':
          k==='caseId'?(s.caseId?findings[s.caseId][1]:'还未调阅。'):
          k.startsWith('fold-')?root.querySelector('.folio-sign').textContent:''
        if(host.ownerDocument.activeElement!==focus)focus.focus({preventScroll:true})
        const box=focus.getBoundingClientRect()
        const bar=host.ownerDocument.querySelector('header')?.getBoundingClientRect().bottom||95
        if(box.top<Math.min(bar,window.innerHeight*.35)+12||box.bottom>window.innerHeight-12){
          focus.scrollIntoView({block:box.height>window.innerHeight*.64?'start':'center',behavior:'instant'})
        }
      }
      root.addEventListener('click',respond)
      root.addEventListener('change',respond)
    }
  }
  window.studyFeatures['Anth-16']={title:'题名没出来，服务端就没读过署名吗？',menu,render,mount}
})()
