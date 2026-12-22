;(()=>{
  'use strict'
  const menu=[
    ['experiment','题签能留下吗'],
    ['wood-turn','一轮里有几步'],
    ['wood-entry','从馆员的入口试'],
    ['wood-job','谁报了完成'],
    ['wood-match','棋社的两份对阵表']
  ]
  const ref=(path,t)=>`<a href="#${path.startsWith('learn/')?'':'source/'}${path}">${t}</a>`
  const here=(anchor,t)=>ref('DS-19/'+anchor,t)
  const links=(...list)=>`<p class="ft-source">${list.join('　')}</p>`
  const note=t=>`<p class="ft-note">${t}</p>`
  const group=(...items)=>`<div class="ft-actions">${items.join('')}</div>`
  const button=(key,t,cls='',attrs='')=>`<button type="button" data-w19="${key}" class="${cls}" ${attrs}>${t}</button>`
  const primary=(key,t)=>button(key,t,'ft-primary')
  const choice=(key,t,on)=>button(key,(on?'✓ ':'')+t,'w19-pick',`aria-pressed="${on}"`)
  const fold=(key,t,body)=>`<details data-w19-fold="${key}" class="w19-fold"><summary>${t}</summary>${body}</details>`
  const info=(id,s)=>s.info?`<div class="w19-info"><strong tabindex="-1" data-w19-result aria-describedby="w19-${id}-why">${s.info[0]}</strong><div id="w19-${id}-why">${s.info[1]}</div></div>`:''
  const report=(s,a,b)=>{s.info=[a,b]}
  function notebook(id,t,rows){
    if(!rows.length)return ''
    return fold(id+'-previous',t+' · '+rows.length+' 条',`<ol reversed>${rows.slice().reverse().map(([a,b])=>`<li><b>${a}</b><div>${b}</div></li>`).join('')}</ol>`)
  }
  const field=(key,label,opts,val)=>`<label class="w19-field"><span>${label}</span><select data-w19="${key}" name="w19-${key}">
    ${opts.map(([k,v])=>`<option value="${k}"${k===val?' selected':''}>${v}</option>`).join('')}</select></label>`
  const small=t=>`<p class="w19-small">${t}</p>`

  // A word can be visible even when neither a stored attempt nor a message exists.
  const freshInk=()=>({kind:'live',stored:false,end:false,guess:'',seen:'',resumed:false,past:[]})
  const labels={live:'末字刚显示',ok:'成功结算',fail:'失败结算',empty:'空内容结算'}
  const guesses={none:'两边都没有',log:'只有回放有',both:'回放和下轮都有'}
  const emptyGuesses={none:'日志回放和下轮历史都没有',log:'只留日志回放，下轮历史跳过',both:'日志回放和下轮历史都有'}
  function inkFacts(s){
    const empty=s.kind==='empty',live=s.kind==='live',failed=s.kind==='fail'
    const type=failed?'assistant/attempt':'assistant/message'
    const stamp=s.end?'完整一轮已写入':live?labels.live+'，尚未结算':labels[s.kind]+(s.stored?'，本批已写入':'，本批没写入')
    const replay=s.stored,history=s.stored&&!empty&&!failed
    const answer=history?'both':replay?'log':'none'
    const why=live?'末字曾出现在实时画面里。请求还没结算，事件日志里没有这次回答或尝试。':
      !s.stored?`${type} 已在内存中生成。这一批没能写进存储，重开时读不到它。`:
      empty?'成功调用已落盘一条空内容 assistant/message，日志回放能查到这次记录；派生下轮历史时会被跳过，不向模型提供助手回复。':
      failed?'assistant/attempt 存下了这次失败尝试的片段，回放能看见。下轮不会把它当作助手的正式回复。':
      '有正文的 assistant/message 已写入，可以回看。它向下一轮提供一条助手消息，实时片段不会再算一条。'
    const raw=!s.stored?'user/message':s.end?'turn/end · 本轮正常结束':type+(empty?' · 空内容':'')
    return {stamp,replay,history,answer,why,raw,type,empty,live,failed}
  }
  const closer='step/end 和 turn/end（interrupted）'
  function useInk(s,k){
    if(k==='again'){
      Object.assign(s,freshInk(),{past:s.past})
      return '换回末字刚显示的时刻。以前的观察留在对照中。'
    }
    if(k==='ok'||k==='fail'||k==='empty'){
      s.kind=k
      const msg={
        ok:['请求成功，生成一条回答。','这次有正文。屏幕上的三个字没变。后端还在等这一批写入。'],
        fail:['请求报错，留下这次尝试。','这里假设没有正式回复，三个字仍能从这次尝试的片段中读到。这一批还没写入。'],
        empty:['换一轮，达到长度上限。','这回没有显示过题签文字。提供方成功返回空内容，记录已进内存，尚未写入。']
      }[k]
      report(s,...msg)
    }else if(k==='write'){
      s.stored=true
      report(s,'这批记录已经写完。','先停在这里。步骤和轮次的收尾还没写入。')
    }else if(k==='finish'){
      s.end=true
      report(s,'这轮正常结束。','步骤和轮次的收尾也已经写入。现在可以正常关闭。')
    }else if(k.startsWith('guess-')){
      s.guess=k.slice(6)
      const f=inkFacts(s)
      const map=f.empty?emptyGuesses:guesses,subj=f.empty?'这次空调用记录':'这三个字'
      report(s,(s.guess===f.answer?'判断相符。':'你猜“'+map[s.guess]+'”。')+subj+'，'+map[f.answer]+'。',f.why)
      s.past.push([f.stamp+'。你猜“'+map[s.guess]+'”。','核对'+subj+'，'+map[f.answer]+'。'+f.why])
    }else if(k==='peek'){
      const tail=inkFacts(s).raw
      s.seen=s.end?'本轮已正常结束':s.resumed?'已读到正式补入的中断记录':'读到 '+tail+'，仅在内存里补齐中断标记'
      report(s,'已用只读方式查看。',s.seen+'。这次没有改写存储。')
      s.past.push([inkFacts(s).stamp+' · 只读观察',s.seen+'。没有写回。'])
    }else if(k==='resume'){
      s.resumed=true
      const body=s.end?'轮次已经闭合，不追加中断记录。':'保留已经写完的部分，在末尾补入 '+closer+'。没有重发请求，也没有补造回答。'
      report(s,'馆员正式恢复了会话。',body)
      s.past.push([inkFacts(s).stamp+' · 正式恢复',body])
    }
  }
  function woodcut(){
    return `<svg viewBox="0 0 132 102" class="w19-cut" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
      <path d="M4 7h124v88H4z M9 12h114v78H9z" stroke-width="1.2"/>
      <path d="M16 83q20-7 37 0t41 0l20-4M17 86h50m10 0h24M24 59q-7-1-9-12 9 2 11 9m49-20q-11-1-13-10 10-1 16 8"/>
      <path d="M42 70 33 83h-6l6-5 3-15m33-7-2 23 6 4h-9l-5-22m-29 0q0 6-5 8l-1 10-6 3h9l3-10 12-10q12 5 25-1l11 18 6 3h-9L61 65M24 71Q19 56 31 50q8-5 23-1 15 3 20-8l4-9q7-8 14-1l11 10q1 5-8 4l-9-3Q81 61 68 64"/>
      <path d="M34 54l2-1m7 3 2-1m6 3 2-1m7-2 2-1M83 29q-10-4-10-14m8 11 1-9m7 12q6-5 6-13m-2 9 8-4M88 35h1m10 8q8 0 10 10"/>
      <g class="w19-fruit"><path d="M108 53q5-6 10-6-1 6-10 6Zm0 2c-11-7-14 6-1 13 11-4 14-17 1-13Z"/><path d="M108 56q3 4-1 8"/></g>
      <path stroke-width="1.4" d="M17 33h20q8 0 5-5t-8-2q-5-13-10-2m4 5H15m31-9h12m-7 4h11m39 51h14"/>
    </svg>`
  }
  function inkView(s){
    const f=inkFacts(s),cut=!!s.guess
    const n=f.live?1:s.end?4:s.stored?3:2
    const cols=['屏幕','请求结算','这批写完','轮次写完']
    const capture=`<div class="w19-label">${woodcut()}<div><span>木版年画馆　四十二号</span>
      <strong>${f.empty?'无文字':'鹿衔桃'}</strong><span>${cut?'退出前的画面':'馆员眼前的画面'}</span></div></div>
      <ol class="w19-route" aria-label="从显示到保存，实心圆或双圈表示已到达">
      ${cols.map((t,i)=>`<li class="${i<n?'w19-hit':''}" ${i===n-1?'aria-current="step"':''}><i aria-hidden="true"></i>${t}</li>`).join('')}</ol>
      <div class="w19-tick" tabindex="-1" data-w19-start>${cut?'退出时':'此刻'} · ${f.stamp}</div>`
    let body
    if(!cut){
      const events=f.live?group(button('ok','让请求成功结算'),button('fail','让请求失败结算'),button('empty','另试空回答','ft-text')):
        !s.stored?group(primary('write','让后端写完这一批')):
        s.kind==='ok'&&!s.end?group(button('finish','再让整轮写完')):''
      const map=f.empty?emptyGuesses:guesses
      body=events+info('ink',s)+`<p class="w19-question">${s.end?'现在正常关闭':'假如现在突然停机'}，再打开时，${f.empty?'这次空调用记录会出现在哪里？':'哪里能找到这三个字？'}</p>`+
        group(...Object.entries(map).map(([k,t])=>button('guess-'+k,t)))+
        small('选一项就执行这次推演。“回放”能查已存的尝试。“下轮”指从这份会话整理给模型的历史。')
    }else{
      const archive=s.resumed&&!s.end?'turn/end · interrupted':f.raw
      body=info('ink',s)+`<dl class="w19-record" data-w19-proof>
        <div><dt>回放片段</dt><dd>${f.empty?(s.stored?'已落盘空 assistant/message（无题签文字）':'这批尚未写入，日志里没有这次空记录'):(f.replay?'鹿衔桃':'没有这次的片段')}</dd></div>
        <div><dt>下轮历史</dt><dd>馆员的请求${f.history?' ＋ 助手的“鹿衔桃”':'，没有助手题签'}</dd></div>
        <div><dt>已存节选末行</dt><dd>${archive}</dd></div>
        ${s.seen?`<div><dt>上次只读</dt><dd>${s.seen}</dd></div>`:''}
      </dl>`+
      group(button('peek',s.seen?'再只读查看一次':'只读查看记录'),s.resumed?'':button('resume','馆员正式恢复'))+
      (s.resumed?'':small('试试先只读查看，再正式恢复。注意已存节选的末行有没有变。'))
    }
    return capture+body+(!f.live||cut?group(button('again','留着记录，回到末字刚显示时','ft-text')):'')+
      notebook('ink','对照先前的记录',s.past)
  }

  // The two lookups are independent. Their results are committed in model order.
  const freshTurn=()=>({at:'claim',attempts:0,events:[['turn/start','第 1 轮开始']],ready:[],sent:[],past:[]})
  const names={age:'年代',ink:'套色'}
  const values={age:'清末',ink:'四色'}
  const rows=[['age','甲'],['ink','乙']]
  const count=(s,type)=>s.events.filter(([k])=>k===type).length
  const tally=s=>`${count(s,'step/start')} 步，${s.attempts} 次请求，${count(s,'user/message')} 条用户输入，${s.sent.length} 条工具结果`
  const valueList=ids=>ids.map(k=>names[k]).join('、')||'无'
  const stampTurn=s=>s.events.map(([k,v])=>k+' '+v).join(' → ')
  const turnNames={claim:'已领取输入',prepare:'准备中',request:'请求进行中',retry:'等待重试',pair:'两项查询',next:'第一步已结束',final:'第二步正在请求',done:'本轮已关闭',cancel:'停在取消时',zero:'首批已退回'}
  function useTurn(s,k){
    const event=(a,b)=>s.events.push([a,b])
    if(k==='reopen'){
      const snapshot=[turnNames[s.at]+'。'+tally(s)+'。','查完顺序为'+valueList(s.ready)+'。写入顺序为'+valueList(s.sent)+'。'+stampTurn(s)]
      Object.assign(s,freshTurn(),{past:[...s.past,snapshot]})
      return '另开一场，先前的经过保留在对照中。'
    }
    if(k==='reject'){
      event('turn/end','关闭空轮次')
      s.at='zero'
      report(s,'有一轮，零个步骤。','领取之后，第一批输入在进入步骤前被退回。还没有发请求，也没有记下用户消息。')
    }else if(k==='admit'){
      event('step/start','第 1 步')
      s.at='prepare'
      report(s,'开了第一步。','这次输入已经获准进入步骤。准备工作还没完成，用户消息尚未记入。')
    }else if(k==='cancel'){
      s.at='cancel'
      report(s,'停在准备被取消的一刻。','已经有 step/start，还没有提交候选系统消息和本次用户消息。这里不推演取消之后的收尾。')
    }else if(k==='send'){
      event('user/message','查年代和套色')
      s.attempts++
      s.at='request'
      report(s,'首次请求已发出。','准备完成，记下馆员的提问，再从会话记录派生本次输入。')
    }else if(k==='error'){
      s.at='retry'
      event('assistant/attempt','首次请求失败')
      report(s,'这次失败已结算。','没有正式回复。这一例允许在还没结束的步骤里重试。再来一次，请对照步骤数和用户消息数。')
    }else if(k==='retry'){
      s.attempts++
      s.at='request'
      report(s,'再发一次，仍在第一步。','重试重新准备请求，复用已组装的内容和这一批工具。没有重新领取或再写一次用户消息。')
    }else if(k==='ask'){
      event('assistant/message','先列年代，再列套色')
      for(const [key] of rows)event('tool/call',names[key])
      s.at='pair'
      report(s,'两项都已开始。','模型先列甲，再列乙。它们互不依赖，都可以计算。让其中一项先查完。')
    }else if(k==='age'||k==='ink'){
      s.ready.push(k)
      const first=s.sent.length===0?'age':'ink'
      report(s,names[k]+'查完了，得到“'+values[k]+'”。',s.ready.includes(first)?
        '下一项待记的结果已经就绪。先猜会写进几条，再让后处理继续。':
        '先停在计算完成的一刻。试着推进后处理，看看现在能记下几条。')
    }else if(k==='post'){
      const before=s.sent.length
      for(const [key] of rows.slice(before)){
        if(!s.ready.includes(key))break
        s.sent.push(key)
        event('tool/result',names[key]+' · '+values[key])
      }
      const added=s.sent.slice(before)
      if(!added.length){
        const next=s.sent.length?'ink':'age'
        report(s,'这次没写入结果。',s.ready.includes('ink')?'乙已经算完，甲还在查。乙等到甲能先提交时才能入列。':'轮到'+names[next]+'，还没查完。调用已记，结果仍要等。')
      }else if(s.sent.length===2){
        s.at='next'
        event('step/end','第 1 步结束')
        report(s,'这次写入'+added.length+'条，第一步结束。','先后查完的是'+valueList(s.ready)+'。两条结果按模型列出的'+valueList(s.sent)+'写入，还要给模型读一次。')
      }else report(s,'年代已写入。','甲已完成后处理。乙的结果尚未就绪，第一步还开着。')
    }else if(k==='continue'){
      s.at='final'
      s.attempts++
      event('step/start','第 2 步')
      report(s,'第二步已发出请求。','上一步的两条工具结果进入这次历史。没有新的用户输入。')
    }else if(k==='close'){
      event('assistant/message','清末木版年画，四色套印')
      event('step/end','第 2 步结束')
      event('turn/end','本轮正常结束')
      s.at='done'
      report(s,'馆员收到“清末木版年画，四色套印”。',tally(s)+'。收件箱里没有下一步输入，收尾检查结束后才关闭轮次。')
    }
  }
  function turnView(s){
    const a=s.at
    const actions=()=>{
      if(a==='claim')return group(button('reject','退回首批输入'),primary('admit','接纳这条提问'))
      if(a==='prepare')return group(button('cancel','准备时取消'),primary('send','准备完成，发出请求'))
      if(a==='request')return group(s.attempts===1?button('error','让首次请求失败'):'',primary('ask','模型提出两项查询'))
      if(a==='retry')return group(primary('retry','让本步再试一次'))
      if(a==='pair')return group(...rows.map(([k,t])=>s.ready.includes(k)?'':button(k,'查完'+t+' · '+names[k])),primary('post','推进后处理'))
      if(a==='next')return group(primary('continue','带着结果再走一步'))
      if(a==='final')return group(primary('close','收下回答，结束本轮'))
      return ''
    }
    const list=`<ol class="w19-flow">${s.events.map(([key,v],i)=>`<li class="w19-${key.split('/')[0]}"><span>${i+1}</span><code>${key}</code><span>${v}</span></li>`).join('')}</ol>`
    const jobs=s.events.some(([k])=>k==='tool/call')?`<div class="w19-pair">
      <div><b>模型列出</b><b>查完次序</b><b>日志次序</b></div>
      ${rows.map(([k,t])=>`<div><span>${t} · ${names[k]}</span>
        <span>${s.ready.includes(k)?(s.ready.indexOf(k)+1)+'　'+values[k]:'还在查'}</span>
        <span>${s.sent.includes(k)?(s.sent.indexOf(k)+1)+'　已记':'未写入'}</span></div>`).join('')}</div>`:''
    return `<div class="w19-tick" tabindex="-1" data-w19-start>第一轮 · ${turnNames[a]}</div>
      <div class="w19-count">${tally(s)}</div>${jobs}
      ${a==='claim'?small('馆员问“年代和套色能一起查吗？”输入刚被领取，接下来由步骤前的检查决定是否接纳。'):''}
      ${info('turn',s)}${actions()}
      ${a!=='claim'?group(button('reopen','留存这一场，重新领取','ft-text')):''}
      <div class="w19-ledger"><b>会话记录节选</b>${list}</div>
      ${notebook('turn','比较其他走法',s.past)}`
  }

  // Illustrative relative format generations. The composition only changes at restart.
  const freshEntry=()=>({plan:false,running:false,book:'older',published:false,past:[]})
  const books=[['older','甲册 · 早年的题签'],['newer','乙册 · 新版馆藏']]
  const shelf=s=>s.book==='older'?'甲册':'乙册'
  const edition=s=>s.book==='newer'?'N−1、N＋1':s.published?'N−1、N':'N−1'
  const layer=on=>on?'有字库':'缺字库'
  function useEntry(s,k,v){
    const book=shelf(s)
    let action
    if(k==='book'){
      s.book=v
      s.info=null
      return '已切到'+shelf(s)+'。现存 '+edition(s)+'。没有打开或改动这册。'
    }
    if(k==='plan'){
      s.plan=!s.plan
      action=s.plan?'排入字库':'撤下计划中的字库'
      report(s,'下次启动的组合已换。','正在运行的组合仍然'+layer(s.running)+'。'+(s.plan===s.running?'两份现在相同。':'此处关闭了热更新。要让变化生效，还须重开应用。'))
    }else if(k==='boot'){
      const changed=s.running!==s.plan
      s.running=s.plan
      action='重开应用'
      report(s,changed?'已载入新组合。':'又载入了相同组合。','当前'+layer(s.running)+'。'+(s.running?'题签插件等到所需服务，可以启动。还没有检验旧格式。':'题签插件仍在等待所需服务。')+'馆藏的版本没有改动。')
    }else if(k==='unit'){
      action='单测'
      report(s,'单测通过，排出“鹿衔桃”。','测试直接提供了字形。没有经过馆员的启动组合，也没有读旧档。')
    }else{
      const read=k==='read'
      action=k==='new'?'新建题签':(read?'只读查看':'正式续用')+book
      if(!s.running){
        report(s,action+'停在题签入口。','运行中的组合缺少字库，插件仍在等待。'+(k==='new'?'还没创建题签。':'还没读到这册，不能据此判断格式。')+
          (s.plan?'字库已经排进下次启动的组合。':''))
      }else if(k==='new'){
        report(s,'可以新建题签。','这一趟走了产品入口，用到了正在运行的字库。没有读过甲册或乙册。')
      }else if(s.book==='newer'){
        report(s,'乙册的最高代是 N＋1。','当前阅读器只支持到 N。这次拒绝打开，不能改读 N−1 当成最新题签。没有证据说原件损坏。')
      }else if(s.published){
        report(s,'甲册已可直接读 N。','这次采用已发布的最高代，不会重复生成 N。旧的 N−1 仍保留。')
      }else if(read){
        report(s,'甲册只读打开成功。','N−1 的内容按相邻版本转换为当前格式供阅读。只读结果留在内存，原册仍只有 N−1。')
      }else{
        s.published=true
        report(s,'甲册现在有两代。','正式续用时发布了当前的 N。原来的 N−1 仍保留。这只证明本例支持这次迁移。')
      }
    }
    s.past.push([action+' · 运行时'+layer(s.running)+'。'+s.info[0],s.info[1]+' 此时'+book+'存有 '+edition(s)+'。'])
  }
  function entryView(s){
    const gene=(v,desc)=>`<span><code>${v}</code>${desc}</span>`
    return `<div class="w19-tick" tabindex="-1" data-w19-start>题签插件 · 馆员入口</div>
      <div class="w19-press">
      <div><b>下次启动</b><span>${s.plan?'排版插件和字库':'只有排版插件'}</span></div>
        <div><b>正在运行</b><span>${layer(s.running)}　${s.running?'插件就绪':'插件等待'}</span></div>
      </div>
      ${group(button('unit','单测排版函数'),button('new','从产品新建题签'))}
      ${group(button('plan',s.plan?'下次不带字库':'下次带上字库'),button('boot','重开应用'))}
      ${info('entry',s)}
      ${field('book','馆员还想打开哪一册？',books,s.book)}
      <div class="w19-generations">${gene('N−1','上一代')}${s.book==='newer'?gene('N＋1','后一代'):s.published?gene('N','当前代'):''}</div>
      ${small(shelf(s)+'现存的全部代次。阅读器支持到 N，能从 N−1 迁到 N。')}
      ${group(button('read','只读查看'),button('resume','正式续用'))}
      ${notebook('entry','查阅每一趟结果',s.past)}`
  }

  const freshMatch=()=>({swap:false,late:'early',line:'',verdict:'',earlier:'',past:[]})
  const outcomes={done:'列入待校',failed:'退回排版',unknown:'暂挂待查'}
  const laterText={early:'结算未见',done:'报告制成',failed:'报告失败',unknown:'仍未见结算'}
  function matchFacts(s){
    const time=s.late==='early'?'09:04':'09:07'
    const tracks=[
      ['A',s.swap?7:6,'09:01','09:03　报告制成'],
      ['B',s.swap?6:7,'09:02',(s.late==='failed'||s.late==='done'?'09:07　':'')+laterText[s.late]]
    ]
    const active=tracks.find(x=>x[1]===7)
    const first=active[0],second=tracks.find(x=>x[1]===6)[0]
    const needed=first==='A'?'done':s.late==='early'?'unknown':s.late
    const entry=`截至 ${time}，第七版是 ${first}，${active[3]}。第六版是 ${second}，${tracks.find(x=>x[0]===second)[3]}。`
    return {first,time,tracks,needed,entry}
  }
  function useMatch(s,k){
    if(k==='swap'||k==='back'||k.startsWith('late-')){
      s.earlier=k.startsWith('late-')?'09:04 你选了“'+outcomes[s.verdict]+'”。':''
      if(k==='swap')s.swap=!s.swap
      s.late=k.startsWith('late-')?k.slice(5):'early'
      s.line=s.verdict=''
      s.info=null
      return k==='swap'?'另开一场，两个版本的登记对调了。':k==='back'?'回到这场 09:04，先前交班保留。':
        '现在看到 09:07。作业 B '+laterText[s.late]+'。请重新选择依据和去向。'
    }
    if(k.startsWith('line-')){
      s.line=k.slice(5)
      s.verdict=''
      s.info=null
      return '已圈'+(s.line==='turn'?'轮次结束':'作业 '+s.line)+'。再决定第七版的去向。'
    }
    if(!s.line){
      report(s,'还没圈出交班依据。','请在记录中圈出你要引用的那一行。')
      return
    }
    s.verdict=k
    const m=matchFacts(s),rightLine=s.line===m.first,rightAction=k===m.needed
    const evidence=s.line==='turn'?'轮次结束':'作业 '+s.line
    const chosen=`你引了${evidence}，选“${outcomes[k]}”。`
    const why=!rightLine?s.line==='turn'?'这一行只说轮次结束，没有报告哪份对阵表的结算结果。':
      '作业 '+s.line+' 登记的是第六版。标题相同，版次不同。':
      '作业 '+s.line+' 的登记确实对应第七版。'
    const feedback={
      done:'生产方已经明确报告制成。这里仅安排校对，还没有核过内容。',
      failed:'生产方明确报告失败。第七版要回到排版环节。',
      unknown:'观察到 '+m.time+'，对应的结算还没有出现。不能从沉默推断成败。'
    }
    const correction=m.needed==='unknown'?'查到这个时点，是否已有对第七版的明确结算？':
      '重看第七版那一行的结算文字，再看这次处置需要什么条件。'
    const title=rightLine&&rightAction?'这次交班有据。':rightLine?'依据可以留，去向再定。':rightAction?'去向可以留，依据要换。':'依据和去向都要重看。'
    const difference=m.first==='A'?'第七版在 09:03 就有了结算。B 属于第六版，09:07 的观察不会改变第七版的去向。':
      s.late==='unknown'?'多等了三分钟，仍然缺同一条结算。':'09:04 只能暂挂。现在第七版自己的结算到了，这才有了改判的根据。'
    const body=why+(rightAction?(rightLine?feedback[m.needed]:'按当前记录，第七版的去向可以保留。'):correction)+
      (rightLine&&rightAction&&s.earlier?difference:'')
    report(s,title,body)
    s.past.push([m.entry,chosen+title+body])
  }
  function matchView(s){
    const m=matchFacts(s)
    const lane=([id,rev,time,end])=>button('line-'+id,
      `<b>${s.line===id?'✓ ':''}${id}　 第${rev===7?'七':'六'}版</b><span>${time}　登记</span><i aria-hidden="true"></i><span>${end}</span>`,
      'w19-lane',`aria-pressed="${s.line===id}"`)
    return `<div class="w19-tick" tabindex="-1" data-w19-start>棋社 · 对阵表　观察到 ${m.time}</div>
      ${s.earlier?small(s.earlier+'按现在能看到的记录再判一次。'):''}
      <p class="w19-question">圈出给第七版作依据的一行，再决定去向。</p>
      <div class="w19-lanes">${m.tracks.map(lane).join('')}
        ${choice('line-turn','09:04　轮次结束',s.line==='turn')}
      </div>
      ${group(...Object.entries(outcomes).map(([k,t])=>choice(k,t,s.verdict===k)))}
      ${info('match',s)}
      ${s.verdict?`<div class="w19-flip">${s.late==='early'?
        '<b>再等三分钟。B 的消息会改变你对第七版的安排吗？</b>'+group(button('late-done','B 报制成'),button('late-failed','B 报失败'),button('late-unknown','还没收到 B 的结算')):
        group(button('back','回到 09:04，换一种后续'))}
        ${group(button('swap','另开一场，对调两版的登记','ft-text'))}</div>`:''}
      ${notebook('match','回看当时的交班',s.past)}`
  }

  const panels={
    ink:[freshInk,inkView,useInk,'重开题签'],
    turn:[freshTurn,turnView,useTurn,'重开查询'],
    entry:[freshEntry,entryView,useEntry,'还原应用和两册'],
    match:[freshMatch,matchView,useMatch,'重开棋社']
  }
  function sheet(id,s,undo){
    return panels[id][1](s)+`<div class="w19-foot">${button('undo','退一步','ft-text',undo?'':'disabled')}${button('reset',panels[id][3],'ft-reset')}</div>`
  }
  const illustration=id=>`<div class="ft-plate w19-panel" data-w19-panel="${id}"><div data-w19-sheet>${sheet(id,panels[id][0](),false)}</div><div class="w19-status" role="status" aria-atomic="true"></div></div>`
  function render(){
    return `<section id="experiment">
      <h2>停机前，馆员看见了三个字</h2>
      <p class="ft-intro">木版年画馆请助手给四十二号藏品拟个题签。屏幕刚写出“鹿衔桃”，机器忽然停了。第二天接班的人翻记录能看见吗？再问一句“把刚才的题签念给我”，模型能读到吗？</p>
      <p>先在末字出现的这一刻猜一次。然后再给请求一点时间，试试让它走到成功或失败。</p>
      ${illustration('ink')}
      ${note('年画馆和棋社都是虚构的，操作只改本页的推演。退一步可以倒回练习。馆员的提问和步骤开始都已写入。这里知道每批实际写到了哪儿，省去系统消息和请求头，假定没有额外压缩。问的是三个字有没有留下，不要求模型一定复述。')}
      <h3>从实时画面到下一次请求</h3>
      <p>DeepSeek Harness（DSH）把一次会话里发生的事依次记进日志。看见一个字，收到一条会话事件，等后端写完，用这些事件整理下一次请求，这是四个不同的时点。</p>
      <p>实时画面靠 <code>agent/assistant-stream</code> 的片段更新。等请求有了结果，运行时先记一条回答或一次尝试，再通知界面这一段结束。手册把请求落定的时刻叫结算。即使已经结算，存储也有自己的进度。</p>
      ${fold('original','对照手册的三小段原文',`<p>《Agent 轮次与步骤生命周期》第 86 行</p>
        <blockquote>回放读取任一种持久 settlement，如果进程在 settlement 前硬中断，则不会留下持久 attempt stream。</blockquote>
        <p>《会话》第 805 行</p>
        <blockquote>其嵌入式紧凑 stream 是回放、usage 与 UI 证据</blockquote>
        <p>《会话持久化》第 112 行</p>
        <blockquote>只读观察方（session-query）仅在内存中用同样的闭合事件配平被中断的冷日志，不回写任何内容。</blockquote>
        <p>第 106 行还交代，事件通知是同步的，后端却会成批写入。练习中“没写入”是给定的事实。现实里仅凭没有等到通知，无法断言一批记录已经丢失。</p>`)}
      <p>这也是为什么重启后页面上出现“已中断”，仍值得再问一次。那是只读画面为了展示补上的，还是正式恢复已经把收尾写进原日志？本例没有未归还的工具结果。遇到悬着的调用，正式恢复还会补出缺失的工具错误，不能把它当成工具成功的证明。</p>
      ${links(here('s2-2','精读 · 轮次与步骤'),here('s2-4','写入、投影和恢复'),here('handbook','查阅手册目录'))}
    </section>
    <section id="wood-turn">
      <h2>还在同一轮，为什么已经问了模型三次？</h2>
      <p>另一次，馆员想补上年代和套色。她只问一句。先试试让第一次模型请求失败，再重试。等模型提出两项查询，故意让第二项先查完，停下来核对记录。</p>
      ${illustration('turn')}
      ${note('按《Agent 轮次与步骤生命周期》第 21–83 行时序图重排。表中行号只数本例节选，显示已进入会话的事件，不跟踪每批存储。两项馆藏查询可以并行，模型请求允许一次重试，年代与套色均为假设。')}
      <h3>在时序图上找到三处停顿</h3>
      <ol class="w19-points">
        <li><b>领取以后。</b> 第 26–40 行先开轮次，再领取输入、选定这一步能用的工具、组装提示。<code>agent/pre-step</code> 负责是否接纳。步骤可能不开始，也可能开始后在准备请求时取消。试着留下这两种记录，展开比较。</li>
        <li><b>第一次没问成。</b> 第 42–57 行先把新输入记下，再派生请求。重试仍在这一步里。若允许重试，之前的组装和工具选择沿用，新的来源变化等到下次组装才处理。</li>
        <li><b>两项都在查。</b> 第 58–70 行把每项要做的事按顺序交出去，允许满足条件的查询一起算。后处理和 <code>tool/result</code> 按模型列出的顺序走。一步结束，还可能要带着结果去问模型。</li>
      </ol>
      <p>这里有两种顺序。一次调用内部，前置处理、执行和后处理分别可以由多层插件接力，手册称为 waterfall。单层把工作交给下一层时，下游才会继续。多次调用之间，哪些能一起执行、结果按什么顺序写，由整批调度决定。</p>
      ${fold('events','谁负责观察，谁负责记住？',`<p>《架构》第 63–73 行区分三类事件。活跃 Agent 的状态变化给正在观察的人用。能力事件让适配器参与某项工作。要等重开后还有证据，查会话日志。这里还要区分两种同名动作。</p>
        <p>实时的 <code>agent/inbox/claimed</code> 说明一条输入被领取。只有找到相应的 <code>user/message</code>，才有这次真正接纳的输入。会话的 <code>step/end</code> 只收完一步，<code>turn/end</code> 才收完这一轮。</p>`)}
      ${links(here('s2-3','流水线和界面'),here('s3-2','原时序图位置'),ref('learn/2/4/sec-4-1','工程 · 多项任务怎么排'))}
    </section>
    <section id="wood-entry">
      <h2>单测排得出字，馆员就能打开旧册吗？</h2>
      <p>馆里换了排版插件。测试时，试验台直接给它三个字的字形。到了馆员用的产品，插件声明自己需要字库，得等产品里这项服务就绪。</p>
      <p>先跑单测，从产品新建一次。把字库排进下次启动的组合，先别重开，再试新建。最后重开应用，两册都读一遍。</p>
      ${illustration('entry')}
      ${note('这里的应用重开和正式续用都在模拟。假设关闭热更新，题签入口依赖字库，产品带手册所述的 JSONL 后端。两册都只有完整记录。N 指本例阅读器的当前格式，与产品版本号无关。')}
      <h3>从具名组合找到真正运行的插件</h3>
      <p>手册用 <b>Profile</b> 表示一套有名字的装配方案。它按顺序叠加组合包。大多数随附方案从公共基础包开始，也有独立方案。Cordis 负责让插件在依赖就绪后工作。手册的 <b>seam</b> 要一起看三方，谁定义能力、谁提供它、谁消费它。能单独排出字只测到了其中一段。</p>
      <p>复盘 0001 记下 178 项单测通过、行覆盖率 100%。当时实际连接编辑器，新建和载入会话却分别失败。测试走的插件装配与服务查找都和用户不同。这个数字属于当时那套测试，不能换算成产品可用率。</p>
      <p>上面另加了手册《会话持久化》第 202 行的格式问题。先找同一册最高的规范代次。老格式如果受支持，只读时先在内存里迁移，正式续用再发布当前代。更高的未来格式出现，旧阅读器就得停下。若只测新建，两种情况都看不见。</p>
      ${links(here('s2-1','组合包与迁移'),here('s2-5','四份复盘各漏了什么'),here('s8','另试一次入口交接'),ref('DS-01/s2-3','预览版 · 轨迹与日志'),ref('DS-16/bell-clock','Cordis · 换一个提供者'))}
    </section>
    <section id="wood-job">
      <h2>题签写完了，缩略图还在排队</h2>
      <p>馆里把“核对题签”和“汇成图录”列为两项任务。前一项办完，后一项就满足了这条依赖。手册的 Agent Teams 把任务的完整状态记下来，每次改动让修订号加一。任务板变更不会自动叫醒一位空闲成员。</p>
      <figure class="w19-example">
        <div><b>任务板</b><span>核对题签 · 修订 4 已完成</span><span>汇成图录 · 尚未开始</span></div>
        <div><b>会话</b><span>14:10　注册缩略图作业</span><span>14:12　这一轮结束</span></div>
        <div><b>稍后</b><span>14:16　缩略图作业结算</span><span>图录仍须另验</span></div>
        <figcaption>三个观察位置。任务板说的是工作分配，下面两行按时间读。时刻为假设，登记和结算按作业编号配对。</figcaption>
      </figure>
      <p>《后台任务运行时》第 27–31 行允许 <code>job/settled</code> 晚于 <code>turn/end</code>。只看这一轮的结果，可能少了后来才到的消息。结算写的是登记系统提交记录的时刻。即使生产方亲自报告了终态，也不能靠这一条保证所有资源都释放了。</p>
      <p>图录制成和允许印发也分开。若某项操作需要审批，手册用调用编号把提示挂回相应的调用卡。假如馆员只同意本机校样，谁也不能从缩略图已做好推断她同意印发。</p>
      <h3>再读早期的那句承诺</h3>
      <p>DSH 预览文章第 44 行说，模型看到的内容都会进入会话日志。读完手册，可以拿开头的失败尝试检验反方向的说法。日志里找得到，模型下次就会把它当作答复吗？</p>
      <p>MiniMax Code 中文报告第 22 页记录另一层工作。重启前尚未汇报的完成结果会补报一次，中断轮次会按失败汇报一次。DSH 这里讲的是给中断的日志收尾。要对用户承诺只汇报一次，我还会单独看哪一条已经交到他手里。</p>
      ${note('本文据手册提交 9e7a0955，提交日期为 2026 年 12 月 17 日，12 月 20 日收录，共 133 篇中文文档。它描述当时的实现。换了提供方、载入方案或记录格式，要重查相应边界。')}
      ${fold('manual','在这版手册里查章节','<div data-w19-manual></div>')}
      ${links(here('s2-4','团队、审批和恢复'),here('s9-3','不同产品怎样交接'),ref('learn/1/4/sec-4-4','产品 · 用户看见什么'),ref('learn/2/1/sec-1-5','工程 · 哪一层恢复了'))}
    </section>
    <section id="wood-match">
      <h2>棋社要校的是第七版</h2>
      <p class="ft-intro">周末赛前换过一次选手。两次排版都叫“对阵表”，棋社只收第七版送校。小许接班时，这一轮已经结束，给他的两行作业记录却停在不同地方。</p>
      <p>棋社按本机记录交班。生产方明确报告制成才列入待校，明确失败才退回排版。证据还不够时暂挂。这里只安排校对，不打印，也不替裁判确认内容。</p>
      ${illustration('match')}
      ${note('A、B 是作业编号的简写。本例只看登记和结算，结果一旦出现，均由生产方报告。改变后续消息或对调版本是在另一次推演，之前的交班按当时所见保留。')}
      <p>试着让 B 在轮次结束以后才报失败。再把两版的登记对调，仍让 B 报失败。小许两次要做同一件事吗？</p>
      ${links(here('wood-job','核对观察时点'),here('experiment','回到题签'),here('s9-4','复读 · 怎样知道交接完成'))}
    </section>`
  }

  function show(host,target){
    if(!target)return
    const d=host.ownerDocument
    if(d.activeElement!==target)target.focus({preventScroll:true})
    const rect=target.getBoundingClientRect()
    const top=d.querySelector('header')?.getBoundingClientRect().bottom||0
    if(rect.top<top+14||rect.bottom>window.innerHeight-32||target.hasAttribute('data-w19-result'))
      target.scrollIntoView({behavior:'instant',block:'center',inline:'nearest'})
  }
  function mount(host){
    // Share the pinned index and its standard filter with the full reading.
    // The local component harness has no global reader or handbook assets.
    const index=window.STUDY?.['DS-19']?.handbook
    if(index&&typeof handbookView==='function'){
      host.querySelector('[data-w19-manual]').innerHTML=handbookView(index)
    }else host.querySelector('[data-w19-manual]').innerHTML=here('handbook','打开完整精读中的手册目录')
    for(const panel of host.querySelectorAll('[data-w19-panel]')){
      const id=panel.dataset.w19Panel
      const [initial,,edit]=panels[id],history=[]
      let current=initial()
      const area=panel.querySelector('[data-w19-sheet]'),live=panel.querySelector('[role="status"]')
      const get=k=>area.querySelector(`[data-w19="${k}"]:not(:disabled)`)
      function act(event){
        const select=event.type==='change'
        const node=event.target.closest(select?'select[data-w19]':'button[data-w19]')
        if(!node||!area.contains(node)||node.disabled)return
        const key=node.dataset.w19
        if(select&&(node.selectedIndex<0||node.value===current[key]))return
        const open=[...area.querySelectorAll('details[open]')].map(el=>el.dataset.w19Fold)
        let focus='',message='',feedback=false
        if(key==='reset'){
          current=initial()
          history.length=0
          message='本段已重置。'
        }else if(key==='undo'){
          const prev=history.pop()
          if(!prev)return
          current=prev.current
          focus=prev.key
          message='退回上一步，已恢复当时的状态和记录。'
        }else{
          history.push({current,key})
          current={...current,info:null,past:[...current.past]}
          if(id==='turn')for(const k of ['events','sent','ready'])current[k]=[...current[k]]
          message=edit(current,key,select?node.value:null)||''
          feedback=!!current.info
          if(select||key.startsWith('line-'))focus=key
        }
        featurePages.redraw(area,sheet(id,current,history.length>0),node)
        if(key!=='reset')for(const el of area.querySelectorAll('details'))if(open.includes(el.dataset.w19Fold))el.open=true
        live.textContent=message
        const dest=feedback?area.querySelector('[data-w19-result]'):focus?get(focus):null
        show(host,dest||area.querySelector('[data-w19-start]'))
      }
      area.addEventListener('click',act)
      area.addEventListener('change',act)
    }
  }
  window.studyFeatures['DS-19']={title:'屏幕上的“鹿衔桃”，重开后还在吗？',menu,render,mount}
})()
