;(()=>{
  'use strict'
  const menu=[
    ['experiment','一笔回复，两种去向'],
    ['spool-store','停机前写下了什么'],
    ['spool-notice','把旧通知改一个字'],
    ['spool-role','谁有权说已读'],
    ['spool-violin','修琴行的另一份回单']
  ]
  const btn=(action,text,css='',props='')=>`<button type="button" class="${css}" data-d12="${action}" ${props}>${text}</button>`
  const pick=(action,text,yes)=>btn(action,text,'','aria-pressed="'+yes+'"')
  const go=(action,text)=>btn(action,text,'ft-primary')
  const group=(...parts)=>'<div class="ft-actions sp-controls">'+parts.join('')+'</div>'
  const small=t=>'<p class="ft-note">'+t+'</p>'
  const fold=(k,t,body)=>`<details data-sp-fold="${k}"><summary>${t}</summary>${body}</details>`
  const end=(id,back,title)=>group(btn('undo-'+id,'退一步','ft-text',back?'':'disabled'),btn('clear-'+id,title,'ft-reset'))
  const heading=(h,k='top')=>`<strong class="sp-heading" tabindex="-1" data-sp-focus="${k}">${h}</strong>`
  const reply=(h,t)=>`<div class="sp-feedback" tabindex="-1" data-sp-focus="say"><strong>${h}</strong><p>${t}</p></div>`
  const options=(name,label,values,selected)=>`<label class="sp-opts"><span>${label}</span><select name="sp-${name}" data-d12="${name}">
    ${Object.entries(values).map(([k,v])=>`<option value="${k}"${selected===k?' selected':''}>${v}</option>`).join('')}</select></label>`
  const href=(url,t)=>`<a href="#${url}">${t}</a>`
  const ref=(a,t,id='DS-12')=>href('source/'+id+'/'+a,t)
  const src=(n,t,doc='007-architecture')=>`<a target="_blank" rel="noopener noreferrer" href="https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/${doc}.md#L${n}">${t}</a>`
  const refs=(...parts)=>'<p class="ft-source sp-links">'+parts.join(' ')+'</p>'
  const list=items=>'<ol class="sp-log">'+items.map(x=>'<li>'+x+'</li>').join('')+'</ol>'
  const schemes={plain:'群服务每收一次就记一条',valid:'按原号去重，保留 60 秒',expired:'按原号去重，只保留 3 秒'}
  const predictions={zero:'还没收到',one:'已收到一条',either:'现在说不准'}
  const fresh=()=>({at:'timeout',guess:'',scheme:'plain',dups:0,waits:0,extra:'',trials:[],
    log:['T4 接单。把 M27 的本地记录和待发任务一起提交。','提交后尝试发给 G7，一次请求超时。']})
  const unit=(v,t)=>'<div><dt>'+t+'</dt><dd>'+v+'</dd></div>'
  const echo=state=>['timeout','compare','replay','search','verify'].includes(state)
  const retried=s=>s.at==='replay'
  const disclosed=s=>echo(s.at)&&s.at!=='timeout'
  function status(s){
    const a=s.at
    if(['begin','rollback','early'].includes(a))return '无'
    if(['gone','ignored'].includes(a))return 'dropped'
    if(retried(s)||a==='sent')return 'sent'
    return 'pending'
  }
  function requests(s){
    return retried(s)?2:echo(s.at)||['gone','sent','early'].includes(s.at)?1:0
  }
  function summary(s){
    const r=status(s),n=requests(s)
    const work=r!=='pending'?'无待发':echo(s.at)?'1 项 · 失败 1 次':'1 项 · 失败 0 次'
    return `<dl class="sp-ledger">
      ${unit((r==='无'?'0 行':'1 行 · '+r),'本地 outbox')}
      ${unit(work,'队列里的 reply')}
      ${unit(n+' 次','请求渠道发送')}
    </dl>`
  }

  // The forward trace records an attempt. Its missing end does not reveal
  // the remote result until the two possible histories are laid out.
  function signal(type,alt){
    const unknown=type==='blind',failed=type==='miss',accepted=type==='lost'
    const cancelled=type==='gone',received=type==='success'||type==='reuse'
    const broken=unknown||failed||accepted
    const base=broken?'M212 33H141m-20 0H59':'M212 33H49'
    let right=''
    if(unknown)right='<circle cx="232" cy="24" r="17" stroke-dasharray="3 3"/><path d="M226 19a6 6 0 1 1 10 4l-4 4v1m0 4v1"/>'
    else if(failed||cancelled)right='<rect x="215" y="9" width="34" height="30" rx="5" stroke-dasharray="3 3"/><path d="M225 24h14"/>'
    else right='<rect class="sp-inked" x="215" y="9" width="34" height="30" rx="4"/><path d="M216 12l16 13 16-13M217 36l10-12m20 12-10-12"/>'+
        (type==='reuse'?'<path d="M242 28a7 7 0 1 1-5-6m-4-3 5 3-3 5"/>':'')
    return `<svg class="sp-wires" viewBox="0 0 256 48" role="img" aria-label="${alt}">
      <g class="sp-local"><ellipse cx="24" cy="13" rx="16" ry="6"/>
      <path d="M8 13v22c0 8 32 8 32 0V13M8 24c0 8 32 8 32 0"/></g>
      <g class="sp-out">
        <path d="M46 15H${unknown||failed?122:207}"/>
        ${unknown?'<path stroke-dasharray="3 5" d="M122 15H207"/>':''}
        ${failed?'<path d="M126 10l10 10m0-10-10 10"/>':'<path d="M200 9l8 6-8 6"/>'}
      </g><g class="sp-away">${right}</g>
      ${failed?'':`<g class="${received?'sp-local':'sp-out'}"><path d="${base}"${broken?' stroke-dasharray="4 4"':''}/>
      ${broken?'<path d="M126 28l10 10m0-10-10 10"/>':'<path d="M55 27l-8 6 8 6"/>'}</g>`}
    </svg>`
  }
  function track(label,type,info){
    return '<div class="sp-track"><b>'+label+'</b>'+signal(type,info)+'<span>'+info+'</span></div>'
  }
  function twin(s,second){
    const again=retried(s),reuse=again&&second&&s.scheme==='valid'
    const total=Number(second)+Number(again&&!reuse)
    const name=second?'乙':'甲'
    const first=second?'群已收，回件丢了':'请求没到群里'
    const next=reuse?'复用原记录':second?'又收一条':'这次收到了'
    return `<div class="sp-side" data-sp-side="${second?'b':'a'}">
      <div class="sp-caption"><b>去向${name}</b><strong>群里共 ${total} 条</strong></div>
      ${track('首投',second?'lost':'miss',first)}
      ${again?track('再投',reuse?'reuse':'success',next):''}
      ${['search','verify'].includes(s.at)?'<p class="sp-check">'+(second?'查到 G7、M27、原版正文的受理号 C41。':s.at==='search'?'暂未查到。搜索索引可能落后。':'最终回单确认首投未受理，已无在途请求。')+'</p>':''}
    </div>`
  }
  function graphic(s){
    const a=s.at
    let picture='',legend=''
    if(a==='timeout'){
      picture=track('首投','blind','到时未见回件')
      legend='左边是电台，右边是导播群。上行是请求，下行是回件。虚线处没有记录能接上。'
    }else if(disclosed(s)){
      picture=twin(s,false)+twin(s,true)
      legend='左边是电台，右边是导播群。叉号表示中断。群里的实际条数给你复盘用，电台当时只能凭本地记录和查到的回件判断。'+(a==='replay'?'第二次都拿到成功回件。':'')
    }else if(requests(s)){
      const gone=a==='gone'
      picture=track('首投',gone?'gone':'success',gone?'永久不可达':'群里收到 1 条')
      legend=gone?'渠道明确告知该群不存在。':'上行是请求，下行是成功回件。群里有记录，无法据此判断导播有没有读。'
    }else{
      const before=a==='begin'
      picture=`<div class="sp-paper"><strong>${before?'尚在事务中':a==='rollback'?'已经回滚':'已经提交'}</strong>
        <span>工单 T4</span><span>消息 M27</span><span>待发任务</span></div>`
      legend=before?'三处都是拟写入的内容。上表只数已提交的记录。':a==='rollback'?'这三项都没留下。群里没有收到消息。':a==='ignored'?'消息保留撤下原因。原来的待发任务不再执行。':'三项一起写入。还没向渠道交出请求。'
    }
    return `<figure class="sp-film" data-sp-stage="${a}">${summary(s)}${picture}<figcaption>${legend}</figcaption></figure>`
  }
  function countLine(s){
    const a=s.at
    if(a==='replay')return s.scheme==='valid'?'1 / 1':'1 / 2'
    if(disclosed(s))return '0 / 1'
    return ['sent','early'].includes(a)?'1':'0'
  }
  function keep(s,caption,why){
    s.trials.push({caption,why,calls:requests(s),receipt:status(s),n:countLine(s),log:s.log.slice(),after:[]})
  }
  function oldRuns(s){
    if(!s.trials.length)return ''
    const entries=s.trials.map((r,i)=>`<li>
      <b>${i+1}　${r.caption}</b><p>本地 ${r.receipt}，请求 ${r.calls} 次，群里 ${r.n} 条。</p>
      <p>${r.why}</p>${fold('log-'+i,'查看当时的经过',list(r.log.concat(r.after)))}</li>`).join('')
    return fold('past','对照走过的分支 · '+s.trials.length+' 次',small('并列的两个数依次表示甲、乙。一项推演只有一个现场时只写一个数。')+'<ol class="sp-old">'+entries+'</ol>')
  }
  function explanation(s){
    if(s.at==='compare'){
      const text=s.guess==='either'?'同一张本地记录，能接上两种经过。':s.guess==='one'?'乙符合你的判断。看甲，请求也可能在到达前就断了。':'甲符合你的判断。看乙，丢的可能只是回件。'
      return reply('你判断“'+predictions[s.guess]+'”。',text+' 处理程序暂时分不清甲、乙。两种情形下，本地都只留一行 M27。')
    }
    if(s.at==='replay'){
      const reason=s.scheme==='plain'?'群服务逐次登记。乙的第一次早就到了，第二次又留下一条。':
        s.scheme==='expired'?'乙的去重记录只管 3 秒。两次请求相隔 6 秒，原号也会被当成新请求。':
        '乙的去重期有 60 秒。相隔 6 秒再投时，群服务返回原受理号。甲到第二次才收到。'
      return reply(s.scheme==='valid'?'请求各两次，群里各一条。':'本地各留一行，乙却收到了两条。',reason+' 两边的本地状态都改为 sent。它只说明渠道报告了成功。')
    }
    if(s.at==='search')return reply('两笔都先停下，只有乙能补记。','乙有匹配的受理号，别再发。甲只得到一页空白，尚不能排除索引延迟或请求在途。')
    if(s.at==='verify')return reply('甲可以考虑补投，乙只需补记。','甲已得到明确的未受理终态。还要核准现在的授权、目标和正文。这里还没有补投或代写原型的表，保留暂停时的现场。')
    const messages={
      begin:['先看这笔接单，一处都没写定。','主会话决定受理，暂拟一张工单和一条接单回复。你可以让数据库拒绝提交，也可以让它刚写完就停机。'],
      rollback:['本次改动一起撤销。','工单没有建立，M27 和待发任务也都不存在。没有可供恢复的回复。'],
      early:['群里多了一条没有工单的“已接单”。','假如改成先调用渠道，成功后数据库又回滚，本地不能靠回滚收回群里的文字。这是故意做错的版本。'],
      stopped:['先提交，随后机器停了。','本地已经有工单、待发消息和那项工作。停机点选在处理程序第一次取件之前。'],
      ready:[s.waits?'来源恢复了，待发任务仍在。':'程序启动完毕。','沿用同一份数据库。现在开始检查能否发出，开机本身还没替群里签收。'],
      off:['来源停用，已第 '+s.waits+' 次推后 5 秒（累计等待 '+s.waits*5+' 秒）。','消息和待发任务都还在。这次没有向群里发请求，也不增加失败次数。'],
      sent:['群服务确认收到，记为 sent。','本地保留 M27 的记录，同一个消息号不会因为已经出队就能再排一次。'],
      gone:['渠道回答，群已经不存在。','这是明确的永久不可达。M27 记为 dropped，留下 channelGone，取消这项待发工作。'],
      ignored:['这个群已不在监听范围。','不再向它提交。M27 记为 dropped，留下 channelIgnored。暂时停用来源会留下不同的记录。']
    }
    return reply(...messages[s.at])
  }
  function actions(s){
    const a=s.at
    if(a==='timeout')return `<p>只凭眼前的记录，你会怎么填“群里收到几条”？</p>
      ${group(...Object.entries(predictions).map(([k,v])=>btn('guess-'+k,v)))}`
    if(a==='compare')return `${options('scheme','从第一次起，群服务怎样登记？',schemes,s.scheme)}
      ${small('把同一笔投递分两种情况重演。首投当场就到或彻底没到，1 秒后本机超时，再等 5 秒。两次都沿用原账号、群、动作号和正文，授权和点播要求没变。')}
      ${group(go('again','满 5 秒，再投一次'),btn('search','先停下，查群里的记录'))}`
    if(a==='search')return group(go('verify','追查甲的最终回单'),btn('another','换个处理办法'))
    if(a==='verify'||a==='replay')return group(go('another','回到同一次超时，换个办法'))
    if(a==='begin')return group(go('commit','提交后立即停机'),btn('rollback','让这笔事务回滚'),btn('early','假如先发成功再回滚'))
    if(a==='stopped')return group(go('restart','从原数据库重启'))
    if(a==='ready')return group(go('late','首投又超时了'),btn('sent','首投拿到成功回件'),btn('off','临时停用来源'),btn('ignored','已不监听这个群'),btn('gone','渠道确认群已解散'))
    if(a==='off')return group(go('on','5 秒后来源恢复'),btn('off','再过 5 秒还没恢复'))
    return ''
  }
  function radio(s,back){
    const a=s.at,duplicate=status(s)!=='无'&&a!=='timeout'&&a!=='stopped'
    return `${heading('校园电台　工单 T4　导播群 G7')}
      <p class="sp-address"><b>M27</b>　“点播《桐叶来信》的留言已接单。”</p>
      ${a==='timeout'?'<p>提交后，电台向渠道发出一次请求。等待超时，程序把这次尝试记作失败。</p>':''}
      ${a==='timeout'?'':explanation(s)}
      ${graphic(s)}
      ${actions(s)}
      ${duplicate?group(btn('duplicate','再把 M27 放入发件箱')):''}
      ${s.extra?`<p class="sp-feedback" tabindex="-1" data-sp-focus="extra">${s.extra}</p>`:''}
      ${a!=='begin'?group(btn('begin','从写入数据库之前重演','ft-text')):''}
      ${fold('log','查看这次的经过',list(s.log))}
      ${oldRuns(s)}
      ${end('radio',back,'重开点播演练')}`
  }
  function tune(s,k,v){
    s.extra=''
    if(k==='scheme'){s.scheme=v;return k}
    if(k.startsWith('guess-')){
      s.guess=k.slice(6);s.at='compare'
      s.log.push('首投后猜“'+predictions[s.guess]+'”。')
      return 'say'
    }
    if(k==='begin'){
      Object.assign(s,fresh(),{at:'begin',log:['准备在一次事务中接单。'],trials:s.trials})
      return 'top'
    }
    if(k==='duplicate'){
      const r=status(s)
      s.dups++
      s.extra='第 '+s.dups+' 次试排原号。已有 M27（'+r+'），没有再排一条。'+(r==='pending'?'原来的待发任务仍在。':'原记录仍保留。')+' 发送请求仍为 '+requests(s)+' 次。'
      s.log.push(s.extra)
      if(['replay','search','verify','sent','ignored','gone'].includes(s.at))s.trials.at(-1).after.push(s.extra)
      return 'extra'
    }
    if(k==='another'){
      s.at='compare';s.log=s.before.slice();s.dups=s.prevDups
      return 'top'
    }
    if(k==='again'||k==='search'){
      s.before=s.log.slice();s.prevDups=s.dups
      s.log.push('本次假设从首投起，'+schemes[s.scheme]+'。')
      if(k==='again'){
        s.at='replay'
        s.log.push('5 秒后尝试第二次，渠道返回成功。M27 记为 sent。')
        keep(s,schemes[s.scheme],s.scheme==='valid'?'乙第二次沿用原受理号。':'乙第二次得到新的受理号。')
      }else{
        s.at='search';s.log.push('另加暂停措施。查询甲为空，乙匹配到 C41。')
        keep(s,'先查账','乙有受理号。甲暂时查空。')
      }
      return 'say'
    }
    if(k==='verify'){
      s.at='verify';s.log.push('补到甲的终态，确认没有受理。')
      keep(s,'补查到终态','甲已明确未受理。乙有匹配的受理号。')
      return 'say'
    }
    if(k==='late'){
      s.at='timeout';s.log.push('首投超时，记一次失败。')
      return 'top'
    }
    if(k==='off')s.waits++
    const steps={
      commit:['stopped','事务完成，处理前停机。'],restart:['ready','重启，读回待发任务。'],
      off:['off','来源停用，第 '+s.waits+' 次推后 5 秒。'],on:['ready','到期，来源恢复。'],
      rollback:['rollback','事务回滚。'],early:['early','反例，先发成功，随后回滚。'],
      gone:['gone','群已解散，保留 channelGone。'],ignored:['ignored','停止监听，保留 channelIgnored。'],
      sent:['sent','渠道返回成功。']
    }
    const [next,label]=steps[k]
    s.at=next;s.log.push(label)
    if(['rollback','early','gone','ignored','sent'].includes(next))keep(s,label,next==='early'?'故意将发送提前。':'记录停在这一步。')
    return next==='ready'||next==='off'?'say':'top'
  }

  // A separate, in-memory example of the generic Effects interface.
  // No entry here is a call to Outbox.send.
  const drafts={same:'用原键 N1 订正',new:'另排新键 N3',stay:'不改，照原样处理'}
  const freshQ=()=>({time:1,edit:'',waiting:[
    {key:'N1',msg:'候场请到东厅',due:2},
    {key:'N2',msg:'开场时间不变',due:0}
  ],received:[],waited:false,tip:null,history:[]})
  const pieces=items=>items.map(x=>x.key+' '+x.msg).join('，')
  function queueArticle(s,back){
    const q=s.waiting
    const body=q.map((o,i)=>`<li>
      <span>${o.key}　${o.msg}</span><b>${o.due>s.time?'第 '+o.due+' 秒到期':i?'已到期 · 排在后面':'已到期 · 队首'}</b>
    </li>`).join('')
    const active=s.edit
    return `${heading('第 '+s.time+' 秒　'+(active?drafts[active]:'主会话还没收到通知'))}
      <div class="sp-queue">
        <p><b>等待中的 notice</b>　队首在上</p>
        ${body?'<ol>'+body+'</ol>':'<p>队列已空。</p>'}
        <p class="sp-inbox"><b>主会话收到的原话</b>　${s.received.length?pieces(s.received):'暂时没有'}</p>
      </div>
      ${s.tip?reply(...s.tip):''}
      ${!active?group(...Object.entries(drafts).map(([id,text])=>btn('edit-'+id,text))):
        group(q.length?go('step',s.waited?'到第 2 秒，再取一项':'现在试取一项'):'',btn('return','回到第 1 秒，换个做法'))}
      ${s.history.length?fold('queue-log','对照已跑完的顺序 · '+s.history.length+' 次',list(s.history)):''}
      ${end('queue',back,'重做通知演练')}`
  }
  function operateQueue(s,k){
    if(k==='return'){Object.assign(s,freshQ(),{history:s.history});return 'top'}
    if(k.startsWith('edit-')){
      const choice=k.slice(5)
      s.edit=choice
      if(choice==='same'){
        s.waiting[0]={key:'N1',msg:'候场请到西厅',due:s.time}
        s.tip=['N1 仍在队首，现在就到期。','同类、同键，旧任务还在等待。新内容替换旧内容，只留下两项。']
      }else{
        if(choice==='new')s.waiting.push({key:'N3',msg:'候场请到西厅',due:s.time})
        s.tip=choice==='new'?['新加了一项，旧字还在。','N3 当场到期。N1 原先的到期时刻没动。']:['没动队列。','N2 已经到期。现在试取，看看能不能绕过 N1。']
      }
      return 'top'
    }
    if(s.waited){s.time=2;s.waited=false}
    if(s.waiting[0].due>s.time){
      s.waited=true
      s.tip=['这一趟没取到。','N1 的重试时间还没到。notice 要维持同类顺序，排在后面的即便到期也得等。没有发生新的投递失败。']
      return 'say'
    }
    const event=s.waiting.shift()
    s.received.push(event)
    s.tip=[event.key+' 已进主会话。','原话是“'+event.msg+'”。静默通知不会唤醒它。']
    if(!s.waiting.length){
      const evaluation=s.edit==='new'?'最后到的订正不能抹去已经送入会话的“东厅”。':
        s.edit==='same'?'会话只收到西厅和开场时间。原 N1 在等待时就被订正了。':'旧的“东厅”照常进入了会话。'
      s.tip=['最后一项 '+event.key+' 也到了。',evaluation]
      s.history.push(drafts[s.edit]+'。'+pieces(s.received)+'。'+evaluation)
    }
    return 'top'
  }

  const attempts=[
    ['east','15:01　东馆群 · M64','请求 R8 交给渠道，随后超时。'],
    ['off','15:02　东馆群 · M64','停止监听，下一次发送前已撤下。原因是 channelIgnored。'],
    ['west','15:03　西馆群 · M65','同样一句话，渠道返回 sent。'],
    ['inside','15:04　执行会话','工单里的这条通知说明已经进入会话历史，随后有了报告。']
  ]
  const statements={no:'东馆没收',yes:'东馆已收',check:'东馆还得查'}
  const fixes={book:'补记原受理号',same:'用 M64 再排一次',fresh:'按新批准另开一单',wait:'先保留待查'}
  const freshV=()=>({phase:'local',item:'',verdict:null,trial:0,history:[]})
  function directory(trial){
    return [
      ['wrong','西馆群 · M65 · 第 2 版','请求 R9，受理号 H16。'],
      ['blank','东馆群 · 15:05 快速搜索','暂时没有同标题的结果。索引仍在更新。'],
      ['actual','东馆群 · M64 · 第 2 版',trial?'请求 R8 已结束，最后确认为未受理，没有在途请求。':'请求 R8 已结束，受理号 H38，15:01 收下。'],
      ['old','东馆群 · M60 · 第 1 版','请求 R1，受理号 H11。旧稿写的是周五。']
    ]
  }
  function deskV(s,back){
    const local=s.phase==='local',rows=local?attempts:directory(s.trial)
    const cat=local?statements:fixes,verdict=s.verdict
    const title=local?'周四 15:04　修琴行的本地记录':s.trial?'对照 · 再查另一个可能的结尾':'周四 15:10　渠道查件处'
    const first=local?'点选一行你据以判断的本地记录。':'点选支持你下一步做法的一条渠道记录。查件处的终态覆盖这笔请求的完整处理过程。'
    const query=local?'现在能告诉店长什么？':'东馆那一笔，下一步怎么做？'
    return `${heading(title)}
      ${local?'':`<p>原单已撤下。店长恢复监听，核过时间和正文。若能确认原请求未被受理，他批准用新编号补投。现在只做决定。</p>
      ${fold('before','再看刚才的本地记录',list(attempts.map(x=>x[1]+'　'+x[2]))) }`}
      <p>${first}</p>
      <div class="sp-slips">${rows.map(([id,name,desc])=>pick('line-'+id,'<b>'+name+'</b><span>'+desc+'</span>',s.item===id)).join('')}</div>
      <p>${query}</p>${group(...Object.entries(cat).map(([id,t])=>pick('say-'+id,t,verdict?.choice===id)))}
      ${verdict?reply(verdict.title,verdict.text):''}
      ${verdict?.ok?(local?group(go('channel','拿请求号去渠道查件')):group(go('flip','只换 R8 的最终回单，再判一次'))):''}
      ${s.history.length?fold('violin-log','交接簿 · '+s.history.length+' 次',list(s.history)):''}
      ${end('violin',back,'重看修琴行的原单')}`
  }
  function judgeLocal(e,d){
    const match=e==='east',safe=d==='check'
    const proof={
      east:'你找到了给东馆的请求 R8。',
      off:'这行记录的是停止监听。它解释后面为什么不再发，没说先前那次怎样了。',
      west:'这次发往西馆，文案相同也不能替东馆收件。',
      inside:'读过说明的是执行会话。店长问的是东馆群。'
    }[e]
    const decision=safe?'保留待查的判断。':({
      'east:no':'超时只说明本地没等到回执，不等于东馆没收。之前已交出的请求可能已经送达，须去渠道查终态。',
      'east:yes':'这条记录止于超时，没有拿到渠道成功回件，不能据此断定东馆已收。',
      'off:no':'撤下只会挡住下一次发送，无法把之前已交出的请求收回来，不能据此断定东馆没收。',
      'off:yes':'停止监听不代表先前那次已拿到成功回件，当前证据还不够。',
      'west:no':'西馆的发件记录既不能替东馆收件，也不能说明东馆没收。',
      'west:yes':'东馆那次没有拿到成功回件，不能拿西馆的 sent 替代东馆结果。',
      'inside:no':'执行会话里的回执记录说明不了东馆群是否没收。',
      'inside:yes':'东馆那次没有拿到成功回件，执行会话读过说明也不等于东馆已收。'
    }[e+':'+d])
    const ok=match&&safe
    return {ok,title:ok?'可以拿 R8 去追查。':safe?'方向可以留，换一行作证。':match?'请求找对了，再核结论。':'把投递目标和先后顺序放在一起看。',text:proof+' '+decision}
  }
  function judgeRemote(s,d){
    const e=s.item,match=e==='actual',accepted=!s.trial
    const right=d===(accepted?'book':'fresh')
    const proof={
      actual:accepted?'受理号 H38 和要查的东馆、M64、第 2 版、R8 都能对上。':'终态明确写着，东馆的 R8 已结束且未受理。',
      wrong:'H16 属于西馆。换成另一个群的回单不能结清原单。',
      blank:'这次搜索没有命中，索引还在更新。完整的处理记录能给出更强的证据。',
      old:'H11 说的是旧版本，取琴日也不一样。'
    }[e]
    const invalidAction=d==='same'?'M64 已撤下，本地仍留这个编号。重新监听不会让它变成一条新消息，也不能凭这条无效记录直接重排。':
      e==='blank'?(
        d==='fresh'?'搜索索引滞后不等于原请求未受理，也不能排除请求仍在途。不能凭空搜索结果另开一单，必须查渠道原记录终态。':
        d==='book'?'搜索索引滞后不等于已受理或未受理，且这里没有对应的受理号可供补记，必须查渠道原记录终态。':
        '快速搜索为空说明证据不全，但查件处已有原请求的完整终态可用，请直接查渠道原记录终态。'
      ):(
        d==='book'?'这条记录对应的是'+(e==='wrong'?'西馆':'旧版本')+'，不能拿它的受理号补记东馆第 2 版，必须查渠道原记录终态。':
        d==='fresh'?'这条记录对应的是'+(e==='wrong'?'西馆':'旧版本')+'，不能证明东馆 R8 未受理。店长的新批准要求先确认未受理，必须查渠道原记录终态。':
        '不能凭'+(e==='wrong'?'西馆':'旧版本')+'记录判断东馆这一笔。查件处已有东馆 R8 的完整终态，先换到对应记录再定处置。'
      )
    const action=!match?invalidAction:right?'这项处理可以保留。':({
      '1:same':'原请求已按 H38 受理，本来就不应重发。况且 M64 已撤下，本地仍留这个编号，重新监听也不会让它变成一条新消息。',
      '1:fresh':'原请求已按 H38 受理，不符合店长“确认未受理才补投”的条件，另开一单会让东馆收到两份。',
      '1:wait':'原请求已有完整终态 H38，可直接补记原受理号，不必继续保留待查。',
      '0:same':'即便确认未受理要补投，M64 已撤下且本地仍留这个编号，重新监听不会让它变成一条新消息，须按新批准另开一单。',
      '0:book':'终态已确认未受理，没有本次可补记的受理号。',
      '0:wait':'完整终态已经排除在途请求，可直接按新批准另开一单，不必继续保留待查。'
    }[(accepted?'1':'0')+':'+d])
    const ok=match&&right
    const close=accepted?'把 H38 补进业务交接簿，保留本地撤下的经过。群里收了，不能替每个成员勾已读。':
      '按新批准另开一单，关联原单，别删除旧记录。这里只写了处理意见，还没有提交新单。'
    return {ok,title:ok?accepted?'东馆已收，不重复通知。':'原请求未受理，可以另行补投。':
      match?'终态选对了，再核处理。':e==='blank'?'搜索结果不足以定案，先查渠道原记录终态。':'这条记录不能支撑该处置，再对一遍群、版本和请求号。',text:proof+' '+(ok?close:action)}
  }
  function operateV(s,k){
    if(k.startsWith('line-')){
      const item=k.slice(5)
      s.item=s.item===item?'':item;s.verdict=null
      return k
    }
    if(k==='channel'||k==='flip'){
      s.phase='remote'
      if(k==='flip')s.trial=1-s.trial
      s.item='';s.verdict=null
      return 'top'
    }
    const choice=k.slice(4),local=s.phase==='local'
    const row=(local?attempts:directory(s.trial)).find(x=>x[0]===s.item)
    const result=!row?{ok:false,title:'还没选记录。',text:'点一行你据以判断的记录，再提交意见。'}:
      local?judgeLocal(s.item,choice):judgeRemote(s,choice)
    s.verdict={...result,choice}
    const when=local?'在店里':s.trial?'渠道 · 对照结尾':'渠道 · 第一份结尾'
    const action=(local?statements:fixes)[choice]
    const stamp=when+'。'+(row?row[1]+'。'+row[2]:'没选记录。')+' 选择“'+action+'”。'+result.title+' '+result.text
    if(s.history.at(-1)!==stamp)s.history.push(stamp)
    return 'say'
  }


  function render(){
    return `<section id="experiment">
      <h2>导播群里有几条接单回复？</h2>
      <p class="ft-intro">有人给校园电台点了一首曲子。你接班时，只有发件机留下的记录。五秒以后，机器准备再试一次。先填交接簿。</p>
      <div class="sp-run" data-d12-zone="radio">${radio(fresh(),false)}</div>
      ${small('本页只做内存推演。电台、曲名、工单和两端记录都是虚构的。“群里收到”按群服务登记的新消息计。退一步只改演练。')}
      <p>这里有三本账。<b>outbox</b> 按消息号留一行本地记录，原文称为 receipt。<b>effect</b> 记还有哪些工作要做、失败几次、哪时再试。导播群另有自己的收件记录。想查 M27 有没有重复，得先说清你在数哪一本。</p>
      <p>试把同一个 M27 再排一次，再和“满 5 秒，再投一次”作比较。原型保留消息编号以阻止重复入队。处理程序仍能为原来那一项工作多次请求渠道发送。</p>
      <p>本地 <b>outbox</b> 记录有三种状态：<code>pending</code> 表示待发或等待重试，<code>sent</code> 表示渠道已回报成功，<code>dropped</code> 表示不再重试并继续保留原消息号。临时停用来源时消息保持 <code>pending</code> 并推后等待；停止监听目标群时在下次发送前撤下并记为 <code>dropped</code>（原因 <code>channelIgnored</code>），渠道明确回报群已解散或永久不可达时同样记为 <code>dropped</code>（原因 <code>channelGone</code>），但撤下只能挡住后续发送，无法收回此前已经交出的请求。另外，<code>008-cookbook.md</code> 第 177 行虽要求来源把 <code>message.id</code> 作幂等键传给渠道，但外部服务是否支持去重以及去重窗口多长并非原型自身所能保证。</p>
      ${refs(src('159-L181','原件 · 等待、失败与重试'),src('450-L464','原件 · 九张表和写入者'),src('176-L179','008 · 幂等键与撤下','008-cookbook'),ref('s2-4','精读 · 本地消息和队列'))}
    </section>
    <section id="spool-store">
      <h2>停机前，哪几笔必须一起写下？</h2>
      <p>回到刚才的电台，选“从写入数据库之前重演”。如果机器在同意接单后立刻停机，你想知道的是，重启以后还有没有一条该回的消息。DeepSeek 的 007 号开发指南把答案写在几条连接线上。</p>
      ${group(btn('jump-begin','回到电台并从写入数据库之前重演','ft-text'))}
      <figure class="sp-map">
        <div class="sp-gate">来源插件、会话工具、管理请求 <b aria-hidden="true">↓</b></div>
        <div class="sp-bundle">
          <strong>一次接单事务</strong>
          <div class="sp-flow"><b>Engine</b><span>写工单等事实，交出接单回复</span></div>
          <div class="sp-flow"><b>Outbox</b><span>留本地消息记录，安排投递</span></div>
          <div class="sp-flow"><b>Effects</b><span>写一项待执行的 reply</span></div>
          <p>三处写入都经过 Store，存在同一份 SQLite 数据库。</p>
        </div>
        <div class="sp-gate"><b aria-hidden="true">↓</b> 提交以后，等到任务可执行</div>
        <div class="sp-channel">Outbox 处理回复，经 SourceRegistry 交给渠道</div>
        <figcaption>按原件第 9–25 行的图重绘接单分支，结合第 41、48、73 行补出提交时点。框内是同一次本地提交。框外的群服务有自己的处理过程。</figcaption>
      </figure>
      <p>一笔接受决定同时建立工单、委托、订阅、首个派工和接单回复。写坏一处就一起回滚。换成停掉一项正在做的任务，原型用 <b>afterCommit</b> 等到提交成功才取消执行回合。若提前取消，数据库退回“仍在做”，工作人员却已经停了。延后执行一个动作，和把待办也存进数据库，重启时能找回的东西不同。</p>
      <h3>同一批进来的，能一起退吗？</h3>
      <p>主会话一次可以按顺序交 1 到 20 条路由决定。假设第一条受理，第二条请求无效，第三条受理。工具会依次交回结果，第二条写 <code>refused</code>。它不会抹掉第一张工单，也不会阻止第三条。原型逐条调用 Engine。定时检查 <code>evaluateDue</code> 则按有变化的评估或工单分别提交。</p>
      ${fold('roles','顺着原图找出各自能改的记录',`<p>Runtime 组装部件，启动前先锁状态目录、开库，完成设置后再恢复派工和队列。正常关闭时等正在执行的工作收尾，留下未完成的队列项。旧消息记录目前不清理，磁盘占用会增长。</p>
        <p>Engine 的 Intake 收消息，Evals 管评估，Tickets 管工单，Assignments 记执行反馈，Replies 按用途请求回复。核心不直接读写外部系统。指令 <code>stopTicket</code> 可能被拒绝，<code>assignmentStarted</code> 则用来记下执行器已经开始的事实。</p>
        <p>消息来源自己更新读取进度与会话线索，改工单要通过 Engine。设置、提示词版本、投递记录各有指定写入者。其余部件通过限定的接口请求改动。插件仍有具体依赖，例如 Outbox 处理飞书聊天的字数限制，启动检查也识别特定来源的账号字段。</p>`)}
      ${refs(src('9-L48','原图和启动顺序'),src('257-L286','单写者与例外'),src('492-L507','路由的批量上限'),src('534-L536','逐条拒绝'),ref('s2-2','精读 · Engine 的分工'))}
    </section>
    <section id="spool-notice">
      <h2>把“东厅”改成“西厅”，旧字还会出现吗？</h2>
      <p>这回写给电台的主会话，不往群里发。两条静默通知正在排队。第 0 秒，N1 的第一次尝试失败，确认没有写入。接着排了 N2。第 1 秒，值班人发现候场地点写反了。还有机会只让主会话看到正确的地点吗？</p>
      <div class="sp-run" data-d12-zone="queue">${queueArticle(freshQ(),false)}</div>
      ${small('这是直接调用通用队列接口的假设例子。以秒计时，每按一次只处理一项，后续投递均成功。主动请求执行，同一秒可试多次。指南没有给出面向用户的通知编辑按钮。')}
      <p>原件第 168 行说，<b>同一类别、同一个键</b>的任务还在等待时，再次排入会换掉内容，马上到期，排队位置不变。这里的类别是 <code>notice</code>，键是 N1。换个类别，即便也叫 N1，查到的也会是另一行。</p>
      <p>这条规则不能直接搬到 M27。外发要经过 Outbox，已有同一消息号就不会再次排入。若业务要求一字不差地发送审批过的稿子，我会把正文版本和收件范围一起锁定，换字后另行核准。单看一个队列键，认不出当初核过的是哪一版。</p>
      <h3>前面一条失败了，谁陪它等？</h3>
      <p>送到主会话的静默通知和主动转达各有一队，分别守住自己的顺序。外发回复一次也只处理一条，但排在前面的等待项要同时满足<b>同工单、同一段对话、失败不足三次</b>，才会按这条规则挡住后件。前件第三次失败，后件有机会先走，前件并没有因此作废。</p>
      <p>暂时关掉来源，或被前件挡住，回复会推后 5 秒。真的发失败，下一次等待从 5 秒起翻倍，最多 300 秒。原型有一轮接一轮的检查，通常每两秒一次，也可主动请求。到期只表示可以再试，无法保证那一秒已发出。</p>
      ${fold('kinds','再对一遍原表的六种工作',`<dl class="sp-gloss">
        <div><dt>assessment · 送评估</dt><dd>最多同时 4 项。候选送到主会话后才启动评估倒计时。</dd></div>
        <div><dt>launch · 启动派工</dt><dd>看可用席位。短暂的模型服务或网络故障重试 3 次，间隔从 5 秒起翻倍，规则上限 300 秒。准备命令失败走工单失败路径。</dd></div>
        <div><dt>delivery · 交输入</dt><dd>最多同时 4 项。等待执行席位时推后 2 秒，投递失败记在对应工单。</dd></div>
        <div><dt>relay · 转达</dt><dd>一次 1 项。把问题、报告或跟进带进主会话。</dd></div>
        <div><dt>notice · 静默通知</dt><dd>一次 1 项。只送入主会话，不主动唤醒。</dd></div>
        <div><dt>reply · 外发</dt><dd>一次 1 项。经来源送到渠道。撤下后保留编号和原因。</dd></div>
      </dl><p>除启动和外发，表里另外四种的失败重试都是从 2 秒翻倍到 60 秒。暂停处理时，评估、启动、输入投递和外发都不跑。抛出 Later 只是推后，不添一笔失败。</p>
      <p>007 按同一项工作连续失败三次报告这一类的健康问题，输入投递另记工单。003 的渠道小节还单独把有失败尝试的消息列作问题，直到发出或撤下。不要等到健康项报警才开始查第一笔错误。</p>`)}
      ${refs(src('164-L181','原表 · 六类任务'),src('175-L187','003 · 外发失败','003-execution'),ref('take-mail','把后件先发出去','DS-08'),ref('s2-4','精读 · 表与时序图'))}
    </section>
    <section id="spool-role">
      <h2>主会话收到，导播就读了吗？</h2>
      <p>再找一种编号。原件第 333 行说，<b>AgentDelivery</b> 按请求号给 Harness 里的 Agent 投递一次，恢复会话后也算。导播群在这条路径之外。若你希望导播亲口确认曲名，得另找本人确认的记录。</p>
      <p>连“执行会话读过”也有自己的判断。<code>inputsDelivered</code> 表示输入已到会话。某一步领取后，若还没写进历史就取消，仍不能算读过。对这里的新记录，要看到写入历史的 <code>user/message</code> 事件，再等后续报告或回合结束。它证明会话经过了这一步，也不能证明模型理解了要求。</p>
      <p>为什么主会话的卡片上可能看不到全文？工作报告只带最多 600 个字符的摘要，长文另给读取入口。执行会话只能看自己工单相关的资料。原件或提示词预览的翻页缓存随进程消失，重启后要从开头再读。这不表示数据库里的工单也丢了。</p>
      ${fold('tools','把“没看见”分成权限、篇幅和入口',`<p>指南列了主会话 14 个、执行会话 6 个应用工具，另外还有 Harness 本身的能力。主会话少读代码是提示词要求。某些等待时长则有程序检查。执行会话在工单结束后再调工具会被拒绝。重跑设置和刷新来源显示名等操作只留给面板。</p>
        <p>评估先给最多 8 张关联工单卡，另写总数。请求正文最多 4,000 个字符。对其余已加载的消息，可从短预览按编号展开。读取资源时，文本一页默认 4,000、最多 8,000 个 UTF-16 码元。列表默认 20、最多 50 项。这里有不同的计数单位。</p>
        <p>设置保存要注明来自面板、工具还是同步。执行环境等字段只允许面板改。每次模型请求会记下实际使用的提示词版本。排查旧回复时，今天的默认文本不能代替当时的版本。</p>`)}
      ${refs(src('83-L86','投到会话与计为已读'),src('332-L334','按请求号投递'),src('573-L602','角色、摘要和入口'),ref('s2-7','精读 · 工具与上下文'),ref('s2-7','003 · 中断后的工作','DS-08'))}
      <h3>把原型放回它能回答的范围</h3>
      <p>本文读的是 DeepSeek 研究原型 <code>8c32a9dc</code> 的 007 号指南，2026 年 12 月 20 日收录。10 月 31 日是同期介绍文章的日期。指南写明单进程目录锁、一份 SQLite 数据库和按类重试。它列出了队列合并、退避、停机和来源未安装时等待的测试，没有给出真实群聊的重复率，也没给出外部服务按原号去重的承诺。</p>
      <p>电台把超时当作一次可重试的发送错误，第二次总能取回结果。去重期、查件处和对单笔消息暂停重发是额外假设。现实里即使有去重期，也得覆盖排队、停机和网络延迟。改了收件人或内容，就要重新核准。</p>
      <p>Anthropic 的工作日简报给了另一种做法。Slack 的答复里成功标志与消息时间标识都齐了才更新已报簿，结果不明就先记“可能已发”。它把判断写进运行指令。这里的原型把待办存进数据库。我会把两件事合起来，在发送端另存待核对的动作、版本和最后尝试，查明之前拦住自动重投。业务查件簿与原型的三种本地状态分开看。</p>
      <p>即使把外发处理好，原文结尾仍留着两个问题。来源交来的身份、会话归属和正文各能信到哪里？宿主升级时，怎样隔离运行这份原型所用的版本？</p>
      ${refs(src('417-L421','原型的测试清单'),src('482-L486','缓存与历史'),src('614-L617','原件的两个问题'),ref('s2-3','简报怎样认定投稿','Anth-26'),ref('s6','精读 · 未决问题'),
        href('learn/0/5/sec-5-3','全景 · 谁恢复了什么'),href('learn/1/8/sec-8-3','产品 · 交付进度'),href('learn/2/1/sec-1-5','工程 · 中断恢复'))}
    </section>
    <section id="spool-violin">
      <h2>东馆这条取琴通知，还要再发吗？</h2>
      <p class="ft-intro">修琴行把取琴日从周五改到周六，写成第 2 版通知，分发给东馆和西馆。群服务按馆分别记账。店长要处理东馆这一份，避免漏通知，也不能再发一遍已经收过的通知。</p>
      <div class="sp-run" data-d12-zone="violin">${deskV(freshV(),false)}</div>
      ${small('修琴行、回单和审批条件是虚构的。这里假定授权恢复后查得到原请求的终态。投递以群服务受理为准，店员是否已读另查。')}
      ${refs(src('175-L180','008 · 永久不可达与停用','008-cookbook'),ref('s9-2','换个环境重测什么'),ref('experiment','回电台重走一次'))}
    </section><div class="sp-live" role="status" aria-atomic="true"></div>`
  }
  function mount(host){
    const init={radio:fresh,queue:freshQ,violin:freshV}
    const draw={radio,queue:queueArticle,violin:deskV}
    const act={radio:tune,queue:operateQueue,violin:operateV}
    const live=host.querySelector('.sp-live'),doc=host.ownerDocument
    const zones={}
    for(const box of host.querySelectorAll('[data-d12-zone]')){
      const id=box.dataset.d12Zone
      zones[id]={box,state:init[id](),past:[]}
    }
    function focus(box,where){
      const el=box.querySelector('[data-d12="'+where+'"]:not(:disabled),[data-sp-focus="'+where+'"]')||box.querySelector('[data-sp-focus="top"]')
      if(!el)return
      if(doc.activeElement!==el)el.focus({preventScroll:true})
      const rect=el.getBoundingClientRect(),bar=doc.querySelector('header')?.getBoundingClientRect().bottom||80
      if(el.dataset.spFocus||rect.top<bar+8||rect.bottom>window.innerHeight-28)
        el.scrollIntoView({block:el.dataset.spFocus?'start':'center',inline:'nearest',behavior:'instant'})
    }
    function event(e){
      const changed=e.type==='change',node=e.target.closest(changed?'select[data-d12]':'button[data-d12]')
      if(!node||!host.contains(node)||node.disabled||changed&&node.selectedIndex<0)return
      const k=node.dataset.d12,jump=k==='jump-begin'
      const id=jump?'radio':node.closest('[data-d12-zone]').dataset.d12Zone,z=zones[id]
      const before=z.state,reset=k==='clear-'+id
      const foldKeys=reset?[]:[...z.box.querySelectorAll('details[open]')].map(n=>n.dataset.spFold)
      let where='top',text=''
      if(reset){
        z.state=init[id]();z.past.length=0
        text={radio:'回到首次超时。',queue:'回到第 1 秒。',violin:'回到修琴行的本地记录。'}[id]
      }else if(k==='undo-'+id){
        if(!z.past.length)return
        const prev=z.past.pop()
        z.state=prev.state;where=prev.key;text='已退一步。'
      }else{
        const next=JSON.parse(JSON.stringify(before))
        const stepKey=jump?'begin':k
        where=act[id](next,stepKey,node.value)
        if(JSON.stringify(before)!==JSON.stringify(next))z.past.push({state:before,key:stepKey})
        z.state=next
        if(changed)text='本轮条件，'+schemes[next.scheme]+'。'
        else if(jump)text='已回到电台，从写入数据库之前重演。'
        else if(k.startsWith('line-'))text=next.item?'选中记录。'+node.textContent:'已取消这条记录。'
        else if(where==='top')text=id==='queue'?next.tip?.join(' ')||'回到第 1 秒。':id==='violin'?'请重新核对这次查到的记录。':'记录已更新。'
      }
      const html=draw[id](z.state,z.past.length>0)
      if(changed)featurePages.redraw(z.box,html,node)
      else z.box.innerHTML=html
      for(const d of z.box.querySelectorAll('details'))d.open=foldKeys.includes(d.dataset.spFold)
      if(where==='say'&&id==='radio'){
        const s=z.state
        text=(s.at==='off'?'来源停用，已第 '+s.waits+' 次推后 5 秒，累计等 '+s.waits*5+' 秒。':'')+'本地 '+status(s)+'，请求 '+requests(s)+' 次。'+(disclosed(s)?'在甲、乙两种情形下，群里分别收到 '+countLine(s).replace(' / ',' 条和 ')+' 条。':'')
      }
      live.textContent=text
      if(changed&&node.isConnected&&doc.activeElement===node)return
      if(jump)host.querySelector('#experiment')?.scrollIntoView({block:'start',behavior:'instant'})
      focus(z.box,where)
    }
    host.addEventListener('click',event)
    host.addEventListener('change',event)
  }
  window.studyFeatures['DS-12']={title:'同一条点播回复，导播群收了几次？',menu,render,mount}
})()
