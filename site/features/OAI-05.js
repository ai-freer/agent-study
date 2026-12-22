;(()=>{
  'use strict'
  const menu=[
    ['experiment','两枚藏书票'],['moon-copy','带到另一册'],
    ['moon-desk','四份文件'],['moon-run','25 小时的证据'],['moon-night','夜读室分日']
  ]
  const link=(id,title)=>`<a href="#source/${id}">${title}</a>`
  const own=(key,title)=>link('OAI-05/'+key,title)
  const chapter=(key,title)=>`<a href="#learn/${key}">${title}</a>`
  const cite=(...links)=>`<p class="ft-source">${links.join('　')}</p>`
  const btn=(k,t,css='')=>`<button type="button" data-lh="${k}" class="${css}">${t}</button>`
  const row=(...items)=>`<div class="ft-actions lh-actions">${items.join('')}</div>`
  const box=(id,html='',style='')=>`<div class="${style}" data-lh-out="${id}">${html}</div>`
  const focusBox=id=>`<div tabindex="-1" data-lh-out="${id}" class="lh-response"></div>`
  const answer=(head,body)=>`<strong>${head}</strong><p>${body}</p>`
  const note=(k,t)=>`<p class="lh-fine" data-lh-out="${k}">${t}</p>`
  const field=(k,title,map,chosen='')=>`<label class="lh-field"><span>${title}</span><select name="lh-${k}">${
    Object.entries(map).map(([v,t])=>`<option value="${v}"${chosen===v?' selected':''}>${t}</option>`).join('')
  }</select></label>`
  const rewind=(k,night=false)=>`<div class="lh-history">${btn('undo-'+k,'退回一步','ft-text')}${btn('reset-'+k,night?'重读第一夜':'重做藏书票','ft-reset')}</div>`
  const position=side=>side==='left'?'塔左':'塔右'
  const names={b:'乙',a:'甲'}
  const drawModes={pair:'甲乙共用一个位置',screen:'只移动画面上的月亮',separate:'各自保存月亮的位置'}
  const encodeModes={east:'没写位置，默认放右边',west:'没写位置，默认放左边',explicit:'把各自的位置写入文件'}
  const pairChoices={LR:'甲左，乙右',RR:'都在右边',LL:'都在左边'}
  const exportChoices={record:'有位置，画面对',default:'缺位置，画面对',wrong:'重开后位置错'}
  const tasks={draw:'先试分版',repair:'修分版程序',test:'试文件导入',fix:'修读写程序',give:'按委托交样'}
  const studioStart=()=>({
    d:1,e:1,mode:'pair',codec:'east',scope:1,subject:'b',patch:'',format:'',plan:'',
    run:null,proof:{},latest:null,former:null,book:null,
    trialMsg:'',transferMsg:'',deskMsg:'',log:[]
  })
  const revision=s=>`委托 ${s.scope} · 分版 ${s.d} · 读写 ${s.e}`
  const need=s=>s.scope===2?['b','a']:['b']
  const target=i=>i==='a'?'left':'right'
  const report=r=>!r?'未验':r.ok?'已通过':'未通过'
  const onPaper=(k,r)=>`${names[k]} ${report(r)}`
  const status=s=>`分版 ${report(s.run)}，导入${need(s).map(k=>onPaper(k,s.proof[k])).join('、')}`
  function studioNext(s){
    if(!s.run)return ['draw','尚未把两枚票关掉再开。']
    if(!s.run.ok)return ['repair',`分版 ${s.d} 重开后，${pairChoices[s.run.result]}。`]
    const fail=need(s).filter(k=>s.proof[k]&&!s.proof[k].ok)
    if(fail.length)return ['fix',`读写 ${s.e} 已经把${fail.map(i=>names[i]).join('、')}放错了。`]
    const miss=need(s).filter(k=>!s.proof[k])
    if(miss.length)return ['test',`读写 ${s.e} 还没验${miss.map(i=>names[i]).join('、')}的文件。`]
    return ['give',`按委托 ${s.scope}，分版和${s.scope===1?'乙票':'两枚票'}的导入演示都已通过。`]
  }
  // The two samples are created anew for each test. A shallow copy shares its moon.
  function proofFrames(mode){
    const a={moon:{where:'left'}}
    const b=mode==='separate'?{moon:{...a.moon}}:{...a}
    if(mode!=='screen')b.moon.where='right'
    return JSON.parse(JSON.stringify({a,b}))
  }
  function testDrawing(s,pick){
    const frames=proofFrames(s.mode)
    const a=frames.a.moon.where,b=frames.b.moon.where
    const result=a[0].toUpperCase()+b[0].toUpperCase()
    const ok=result==='LR'
    const why={
      pair:'甲、乙存月亮位置时用的是同一条记录。移动乙时也改了甲。',
      screen:'预览挪过了月亮，保存的图层仍是原来的位置。',
      separate:'乙另存了一份位置。移动它，甲的封样保留原位。'
    }[s.mode]
    s.run={frames,result,pick,ok}
    const what=`重开后${pairChoices[result]}。`
    s.trialMsg=answer(what,`你猜“${pairChoices[pick]}”。${pick===result?'猜对了。':'再看两枚票。'}${why} ${ok?'分版通过，可以试着把文件带走。':'分版没过，先修这一处。'}`)
    s.log.push(`试分版 ${s.d}。猜${pairChoices[pick]}，${what}${why}`)
  }
  // Import an actual string, with no access to the source document.
  function testFile(s,pick){
    const k=s.subject
    const record={票:names[k]}
    if(s.codec==='explicit')record.月=position(s.run.frames[k].moon.where)
    const file=JSON.stringify(record),read=JSON.parse(file)
    const stored=read.月!==undefined
    const where=stored?(read.月==='塔左'?'left':'right'):s.codec==='east'?'right':'left'
    const ok=where===target(k)
    const result=!ok?'wrong':stored?'record':'default'
    const desc=stored?'文件写了位置，按它还原。':`文件没写位置，导入器一律放在${position(where)}。`
    const entry={d:s.d,e:s.e,scope:s.scope,k,pick,file,where,ok}
    s.former=s.latest||s.former
    s.latest=entry
    s.proof[k]=entry
    const other=s.proof[k==='a'?'b':'a']
    const consequence=!ok?`${names[k]}原本应在${position(target(k))}。本次演示失败，交样得等一等。`:
      other&&!other.ok?'这张能过。另一张已经放错，仍要先修读写。':
        stored?'这一张的位置有记录可查。':'这一张符合演示要求。换一枚票还得另试。'
    s.transferMsg=answer(`${names[k]} · ${exportChoices[result]}。`, `你猜“${exportChoices[pick]}”，${result===pick?'与实测相符。':'请核对下方文件。'}${desc}${consequence}`)
    s.log.push(`${revision(s)}。导出${names[k]}再导入，猜“${exportChoices[pick]}”。${file}，${desc}重开在${position(where)}，${report(entry)}。`)
  }
  function brief(s){
    return s.scope===1?'只交乙的文件。甲要留作封样。':'甲和乙各交一份。乙的要求照旧。'
  }
  function reason(s){
    if(!s.run)return '还没证实乙能否独立保存。'
    if(!s.run.ok)return `两枚票重开后${pairChoices[s.run.result]}，先让甲保住原位、乙存下新位置。`
    if(!Object.keys(s.proof).length)return '已能分版。文件要拿到另一册单独读。'
    if(s.codec!=='explicit')return `文件缺少位置，导入器默认放在${s.codec==='west'?'塔左':'塔右'}。`
    return '已验的文件各带自己的月亮位置。'
  }
  function saveReport(s){
    if(!s.plan){
      s.deskMsg=answer('没有写入新记录。','先选你要交代的下一步。'+(s.book?'此前的进度仍在。':''))
      return
    }
    const [expected,proof]=studioNext(s)
    s.book={stamp:revision(s),scope:s.scope,claim:s.plan,expected,proof,summary:status(s),obs:reason(s),step:s.log.length+1}
    s.deskMsg=answer('这句话已经写下。','接手人还没有核过。可以现在核，或等委托和程序有了变化再回来核。')
    s.log.push(`${revision(s)}。进度本写下“${tasks[s.plan]}”。留底时${status(s)}。`)
  }
  function revisit(s){
    if(!s.book){
      s.deskMsg=answer('进度本还没有记录。','回件仍在。先按你看到的情况留一句话。')
      return
    }
    const b=s.book,[expected,proof]=studioNext(s)
    const then=b.claim===b.expected,now=b.claim===expected
    const title=then?(now?'这一步现在仍合适。':'当时有据，现在得改。'):(now?'现在合适，当时却没有依据。':'留底时就没对上。')
    const changed=b.stamp!==revision(s)||b.summary!==status(s)
    s.deskMsg=answer(title,`第 ${b.step} 步建议“${tasks[b.claim]}”。${b.proof}${changed?'再查现在。'+proof:''} 眼下应${tasks[expected]}。${now&&b.stamp!==revision(s)?'步骤虽相同，要换用现在的版号。':''}${expected==='give'?'这里仅能交出演示样票。':''}`)
  }
  function changeStudio(s,key){
    if(key.startsWith('open-')){testDrawing(s,key.slice(5));return 'trial'}
    if(key==='apply'){
      if(!s.run){s.trialMsg=answer('先重开这两枚票。','保留一次本版的试验，才好比较改动前后。');return 'trial'}
      if(!s.patch||s.patch===s.mode){
        s.trialMsg=answer('分版程序没变。',s.patch?'这就是刚才的做法，读数沿用。':'先选一种保存办法。')
        return 'trial'
      }
      const used=!!s.latest
      s.mode=s.patch;s.d++;s.patch='';s.format='';s.run=null
      s.former=s.latest||s.former;s.latest=null;s.proof={}
      s.trialMsg=answer(`换到分版 ${s.d}。`,'画布回到相同的起点。请重新预判并重开。'+(used?'读写程序虽未变，输入换了，导入需复验。':''))
      s.transferMsg='';s.deskMsg=''
      s.log.push(`改为${drawModes[s.mode]}。${revision(s)}，分版和导入都要从头核。`)
      return 'trial'
    }
    if(key==='extend'){
      if(s.scope===2)return 'transfer'
      s.scope=2
      s.transferMsg=answer('委托 2 已生效。','甲也要导出再导入。'+(s.proof.b?'乙的回件仍按原来的条件算。':'乙的要求没变。')+(s.run?.ok?(s.subject==='a'?'已经选中甲。':'可从下拉框改选甲。'):'先查分版。'))
      s.log.push(`接受增印，委托 2。${brief(s)}${status(s)}。`)
      s.deskMsg=''
      return 'transfer'
    }
    if(key==='resume'){revisit(s);return 'desk'}
    if(key==='save'){saveReport(s);return 'desk'}
    if(!s.run?.ok){
      s.transferMsg=answer('没有运行读写程序。',s.run?'分版已实测失败，先改好再重开。':'两张预览还没重开，分版尚未验证。')
      return 'transfer'
    }
    if(key==='rewrite'){
      if(!s.latest){
        s.transferMsg=answer('尚未改动。','先在这一版上试一份文件，留下改动前的读数。')
      }else if(!s.format||s.format===s.codec){
        s.transferMsg=answer('读写程序没变。',s.format?'当前就是这种做法。之前的试验仍在。':'先选一处改动。')
      }else{
        s.codec=s.format;s.e++;s.format=''
        s.former=s.latest;s.latest=null;s.proof={}
        s.transferMsg=answer(`已换读写 ${s.e}。`,'分版试验仍有效。上一版导出的票请按当前委托重新导出，再逐张导入。')
        s.log.push(`改读写程序，${encodeModes[s.codec]}。${revision(s)}。分版沿用，导入另验。`)
        s.deskMsg=''
      }
    }else if(key.startsWith('file-')){
      if(!need(s).includes(s.subject)){
        s.transferMsg=answer('这次没有出文件。','委托 1 只交乙。要让甲也参与验收，请先接下增印。')
      }else testFile(s,key.slice(5))
    }
    return 'transfer'
  }

  function print(side){
    const x=side==='left'?56:204
    return `<svg viewBox="0 0 260 154" aria-hidden="true" focusable="false" class="lh-print" fill="none" stroke="currentColor" stroke-linejoin="round">
      <rect x="1.5" y="1.5" width="257" height="151" stroke-width="2"/>
      <rect x="7" y="7" width="246" height="140"/>
      <g class="lh-moon" transform="translate(${x} 47)">
        <circle r="21" stroke-width="2.4"/><path d="M-17 4Q-14 15-4 17M-16 -5l-1 4M2 -17Q12 -15 15 -8" fill="none" stroke-width="1.6"/>
      </g>
      <path d="M8 87L25 80L39 83L65 71L86 79L99 88L114 92M142 84L158 78L164 80L181 75L201 86L213 82L224 81L253 88M8 93H252" stroke-width="1.6"/>
      <g class="lh-reef" stroke-width="1.7">
        <path d="M78 108L94 102L102 95L116 91L141 91L153 97L168 102L181 108Z"/>
        <path d="M117 96L123 48H137L143 96ZM121 47H139V51H121ZM123 45V35H137V45ZM119 35L130 26L141 35ZM130 26V21"/>
        <path d="M119 81L141 73L140 65L120 73ZM122 62L139 56M128 94V86H132V94" class="lh-cut"/>
        <path d="M111 96L100 104M114 100L108 105M153 103L147 98M15 98H77M175 98H245M43 102H83M189 103H222M27 108H57M186 108H197M17 114H106M113 114H206M220 114H243" fill="none"/>
      </g>
      <path d="M92 32q4 -1 7 3q3 -5 8 -5M157 44q5 -1 9 3q2 -5 8 -6M73 47q3 0 6 2q2 -4 6 -4" stroke-width="2"/>
      ${Array.from({length:4},(_,i)=>`<path d="M${18+i*4} ${121+i*6}h${35+6*i}m12 0h${75-i*13}m28 0h${50-i*3}"/>`).join('')}
      <path d="M${x-14} 104h26m-23 5h22m-18 10h14m-12 10h9" class="lh-glint" stroke-width="2.3"/>
    </svg>`
  }
  function previews(s){
    return ['a','b'].map(k=>{
      const side=s.run?s.run.frames[k].moon.where:target(k)
      return `<div class="lh-leaf">${print(side)}
        <div><b>${names[k]} · ${k==='a'?'封样':'分支'}</b><span>${s.run?'重开后':'画布上'}在${position(side)}</span></div></div>`
    }).join('')
  }
  const drawingTitle=s=>`分版 ${s.d} · ${s.run?'两枚票已重开':'尚未重开'}`
  const drawingCurrent=s=>s.run?`这次用的办法　${drawModes[s.mode]}。`:''
  function opening(s){
    return `<section id="experiment">
      <h2>把月亮挪到塔右，原画也会变吗？</h2>
      <p class="ft-intro">给图书馆做两枚《望潮》藏书票。甲已经封样，月亮在塔左。编辑从甲的历史快照另开一个分支，把乙的月亮移到塔右。编辑器的测试、Lint 和类型检查都通过了。</p>
      <div class="lh-lab">
        <figure class="lh-pair">
          ${box('drawing-title',drawingTitle(s),'lh-kicker')}
          ${box('previews',previews(s),'lh-gallery')}
          <figcaption>圆月以灯塔为界。甲要留在左边，乙要留在右边。两枚票都要能关掉再打开。</figcaption>
        </figure>
        <p class="lh-q">猜一次再重开。两枚票的月亮会在哪边？</p>
        ${row(...Object.entries(pairChoices).map(([v,t])=>btn('open-'+v,t)))}
        ${focusBox('trial')}
        <div data-lh-show="patch" hidden>
          ${note('drawing-mode','')}
          <div class="lh-together">${field('patch','改一种分版办法',{'':'选保存办法',screen:drawModes.screen,separate:drawModes.separate,pair:drawModes.pair})}${btn('apply','改分版程序')}</div>
        </div>
        ${rewind('draw')}
      </div>
      <p class="ft-note">两枚票和程序故障由本站虚构。每次从同一份甲票重新分版。三项工程检查只覆盖已有样例和代码规范。下面的导入和进度本与这里共用一次演练，退回和重做也一起生效。只在本页内存中操作。</p>
      <p>OpenAI 在 2026 年 3 月 27 日写过一次长任务实验。作者特意选了设计工具。只看画布还不够，得让人在上面改东西，再看数据有没有跟着变。文章列出的能力里，有快照恢复、从回放的某一点分支，还有把设计带出编辑器的导出功能。上面试的是其中两项的交界处。</p>
      ${cite(own('s3-1','设计工具的十类能力'),own('s2-4','每一段做完之后'),own('moon-copy','继续试导入'))}
    </section>`
  }
  function fileSample(r){
    if(!r)return ''
    return `<div class="lh-compare">
      <div>${print(r.where)}<b>${names[r.k]} · 导入后在${position(r.where)}</b></div>
      <div><small>分版 ${r.d} · 读写 ${r.e} · 委托 ${r.scope}</small>
        <p>文件里只有这些内容</p><code>${r.file}</code>
        <p>原票在${position(target(r.k))}，${report(r)}。</p>
      </div></div>`
  }
  const older=r=>r?`上次试验　分版 ${r.d}、读写 ${r.e}，${names[r.k]}票。${r.file}，重开在${position(r.where)}。当时${report(r)}。`:''
  const fileStatus=s=>`<b>${revision(s)}</b><span>${brief(s)}</span><span>${status(s)}。</span>`
  function exporting(s){
    return `<section id="moon-copy">
      <h2>只带走一个文件，还能还原这枚月亮吗？</h2>
      <p>先把分版验过。然后导出一张票，在另一册空白图册里导入。馆方只看月亮能否回到原位，不规定文件格式。每次导入都看不到原画布。</p>
      <div class="lh-lab">
        ${box('export-summary',fileStatus(s),'lh-line')}
        <div class="lh-together">${field('subject','拿哪一枚去试', {b:'乙 · 塔右',a:'甲 · 塔左'},'b')}${btn('extend','接下增印甲的委托')}</div>
        <p class="lh-q">先猜文件里有没有记下位置，再导出、导入。</p>
        ${row(...Object.entries(exportChoices).map(([v,t])=>btn('file-'+v,t)))}
        ${focusBox('transfer')}
        ${box('imported')}
        ${note('former','')}
        <div data-lh-show="rewrite" hidden>
          <div class="lh-together">${field('format','换一种文件读写办法',{'':'选改动',west:encodeModes.west,east:encodeModes.east,explicit:encodeModes.explicit})}${btn('rewrite','改读写程序')}</div>
        </div>
        ${rewind('file')}
      </div>
      <p>可以只验乙就把结果记到下一节。也可以接下甲的增印，再看同一套办法能不能用两次。同一轮可以查完两张再修。馆方改了委托时，哪份旧回件还在回答同一个问题？</p>
      <p class="ft-note">这里两枚票共用同一座灯塔图案，只导出票名和可选的月亮位置。通过分版且选中受托样票后，点预判会在内存里写出一段 JSON，再由另一段程序读入。来信、默认位置和测试条件均为本例设定。</p>
      ${cite(own('experiment','回去重开两张票'),own('moon-desk','去进度本留一句话'),own('s2-2','原文的七步循环'))}
    </section>`
  }
  function planText(s){
    return `先做「分版」，从甲分出乙、移月、重开两票，甲左乙右。再做「导入」，${s.scope===1?'把乙导到空册，查是否在右。':'分别导入甲、乙，查甲左乙右。'}用空册是为了排除原画布的影响。`
  }
  function previousNote(b){
    if(!b)return '<p>你还没有在这本里留下记录。</p>'
    return `<div class="lh-paper"><b>第 ${b.step} 步 · ${b.stamp}</b>
      <span>留给下一班　<strong>${tasks[b.claim]}</strong></span>
      <span>当时查到　${b.summary}。</span><span>缘由　${b.obs}</span>
      <span>复演　从封样另分乙，重开两票，通过后再用空册试${b.scope===1?'乙':'甲和乙'}。</span>
    </div>`
  }
  function logView(s){
    return s.log.length?`<ol>${s.log.map(t=>`<li>${t}</li>`).join('')}</ol>`:'<p>还没有留下实际操作。</p>'
  }
  const currentOrder=s=>`委托 ${s.scope}　月亮在甲票的塔左、乙票的塔右。${brief(s)}用空册导入后位置不变。不做联机协作，不发给印厂。`
  function journal(s){
    return `<section id="moon-desk">
      <h2>离开几小时再回来，从哪一步接着做？</h2>
      <p>程序知道下一项该跑什么。离开过几小时的人还会问，为什么这样改、眼下能演示什么？在 <code>design-desk</code> 项目里，四份 Markdown 各管一件事。把它们摊到这张书桌上，头三份告诉你这回怎么做，最后一本等你写。</p>
      <div class="lh-lab">
        <dl class="lh-docs">
          <div><dt><code>prompt.md</code>交什么</dt><dd data-lh-out="order">${currentOrder(s)}</dd></div>
          <div><dt><code>plans.md</code>在哪儿停下验</dt><dd data-lh-out="duties">${planText(s)}</dd></div>
          <div><dt><code>implement.md</code>怎样往下做</dt><dd>按计划小步改。哪一步失败就先修它。分版换了，两步都重验。只改读写，就重验委托里的所有文件。失败也留记录。</dd></div>
          <div><dt><code>documentation.md</code>做到哪儿了</dt><dd data-lh-out="book">${previousNote(s.book)}</dd></div>
        </dl>
        ${box('now',fileStatus(s),'lh-line')}
        ${field('plan','在进度本上建议下一步做什么',{'':'先想一想',...tasks})}
        ${row(btn('save','记下这一步','ft-primary'),btn('resume','让接手人核对'))}
        ${focusBox('desk')}
        <details data-lh-fold="log"><summary>翻看试验、来信和此前的进度</summary>${box('log',logView(s))}</details>
        ${rewind('desk')}
      </div>
      <p class="ft-note">书桌上的内容取自你的演练。选好后要点“记下这一步”才会改写进度。接手人核的是进度本上已经写下的建议。可以回到上面改程序或接增印，再回来核这句话。交样只指本例约定的两段演示。</p>
      <h3>同一件决定，为什么写两次？</h3>
      <p>在计划里先约好用空白图册验收，免得做到一半又改回看预览。进度本则留给下次打开项目的人，写明是哪一版、试了哪一张、为何这样做、还有哪里拿不准。计划可以写“验乙”，回件才会说乙是否通过。</p>
      <p>原文在规格里还写了非目标、性能、确定性、交互和平台约束。计划要列出预想的架构、每一段的验收标准和验证命令。执行手册让改动贴着计划走。进度本也要记怎样启动、怎样快速演示。本例把命令换成了可直接重试的操作。</p>
      <details><summary>到原文找计划时，文件名多了一个字母</summary>
        <p>第 115 行小标题是 <code>Plan.md</code>，链接指向 <code>docs/plans.md</code>。另三份也都在 <code>docs/</code> 下，链接用小写。文中还提到当时可用 <code>/plan</code> 先讨论步骤。这段没有说启用这个模式就会写好四份文件。</p>
      </details>
      ${cite(own('s2-3','四份文件的原始分工'),own('s3-3','文中的仓库链接'),chapter('0/5/sec-5-6','让两种读者接着做'),chapter('1/4/sec-4-4','中断后剩下什么'))}
    </section>`
  }

  function reading(){
    return `<section id="moon-run">
      <h2>这 25 小时，究竟量到了什么？</h2>
      <p>作者给了 <strong>GPT-5.3-Codex</strong> 一个空仓库、完整访问权限和详细规格，推理档位用 Extra High。下面三笔数来自同一次设计工具实验。</p>
      <figure class="lh-measures">
        <div><strong>约 25 小时</strong><span>这次运行持续了多久</span></div>
        <div><strong>约 1,300 万</strong><span>累计使用的 Token</span></div>
        <div><strong>约 3 万行</strong><span>生成的代码</span></div>
        <figcaption>原文第 32、34、94、163 行。一个项目，一次运行。作者称它连续运行，原型可以测试，尚未达到生产要求。</figcaption>
      </figure>
      <p>文章里的“大约七个月翻一倍”另有来历。作者转述 METR 的软件任务研究，讨论在约 50% 和 80% 可靠性水平下能完成多长的任务。这次实验只报了这一趟跑了多久，不能替它填上成功概率。Cursor 做浏览器的经验也只是文中引用的一段评价。</p>
      <p>同样，累计 Token 不能告诉你任一时刻的窗口里装了多少。另一篇 Codex 文章说明超过阈值后可以压缩历史。想知道这里到底压缩过几次、有人改过几次方向，还得找这次运行的事件记录。</p>
      <details><summary>想查 CLI 统计、失败修复和十类功能</summary>
        <p>本站留存的第 38、40 行提到会话汇总页和 CLI 统计，第 157、159 行提到命令示例和一次 Lint 失败后的修复。四处都没有对应图像或代码块。无法凭这些提示语还原原始命令、修了几次、缓存占比或实际账单。</p>
        <p>第 165–176 行列出画布编辑、跨标签页协作、属性面板、图层管理、参考线与吸附、历史快照与恢复、时间线回放与分支、原型跳转、批注、保存与导入导出。最后一项还提到用 CLI 导出 JSON 及 React 与 Tailwind。没有这十类功能各自的通过率或完整的逐项操作记录。</p>
      </details>
      ${cite(own('s3-2','四处缺件逐行查'),own('s2-1','时间跨度的引用'),link('OAI-01/s2-5','压缩怎样发生'),own('s6','这次还缺哪些对照'))}
      <h3>程序错了，下一轮从哪儿开始？</h3>
      <p>文章把一次循环大致写成七个动作。<strong>做计划，改代码，跑工具，读结果，修失败，更新进度，再来一轮。</strong> 报错、差异和日志让人知道改哪里。仓库里的文件让下一轮找得回决定。在每一段有成果可看的地方，人也可以提出新的要求。</p>
      <p>第 94 行说每个完成的里程碑都做过测试、Lint 和类型检查。总结里还列了构建，没说每一轮逐项跑过哪套构建。若分版失败，改完再看两枚票重开的样子，才知道这次修复有没有解决原来的问题。</p>
      <p>作者回顾了从 2025 年 9 月的 GPT-5-Codex、12 月的 5.2 到 5.3-Codex 的变化，特别看重更长时间地遵循指令和半途纠偏。文章写到的应用还能让人分项目开线程，用 Skill 复用步骤，把例行工作放到后台，用 Git Worktree 分开改动。原文没有列出这四样在那次运行中各用了几次。</p>
      ${cite(own('s2-5','当时的应用能力'),own('s1','模型与实验条件'),chapter('2/4/sec-4-3','从仓库重现一次失误'))}
      <h3>四份文件，什么时候嫌多，什么时候还嫌少？</h3>
      <p>一次只改一张票，我会把四件事写在同一份短文里。多人要改同一套验收规则，我会把原始演示样本和判断标准另外保存。假如有人从增印的验收里删掉甲，只打开乙，检查还能发现少了一张吗？这就得对照原委托和试验记录。</p>
      <p>早先 Anthropic 在跨窗口接力时用 JSON 列功能，发现比 Markdown 少些不当改写。两种文件都可能被改。后来做音乐工作站时，独立评审第二轮仍发现一个按钮会切换，麦克风却没有录音。换作藏书票，我会请另一个人只拿文件到空册里试，尤其要带上和默认值不同的样张。</p>
      <p>长期维护一个仓库，OpenAI 另一支团队用了约百行的 <code>AGENTS.md</code> 当目录，详细计划另存。若问题变成每天同时涌进许多单，Symphony 用工单状态分派任务，DeepSeek 的 Super-agent 则由常驻 Router 接收消息、Worker 分头处理。哪一张票真正通过，仍靠那一张的试验。</p>
      <p>要比较四份文件和一份短文，先固定任务、模型、工具、验收样本与信息内容，只换组织方式。每种安排重复做几次，在同一阶段追加一张新样本，交给没见过对话的人。记下找回下一步用了多久、漏验几张、重复做了哪些事。若短文同样没有漏验，接手还更快，我就继续合写。若两组都漏了同一张，先改检查办法。</p>
      ${cite(link('Anth-09/s2-3','功能清单与用户试验'),link('Anth-10/s2-3','第二轮发现的缺口'),link('OAI-02/s2-4','目录和详细计划'),link('OAI-06/s2-4','工单与工作流'),link('DS-02/s2-2','路由与执行'),own('s9-4','对照其他做法'))}
    </section>`
  }

  // Three independent editions. A raw row can recur, a ticket only counts once.
  const reports=[
    {day:'第一夜',limit:40,rows:[['梅',18],['竹',40],['竹',40],['松',56]],clean:['梅','竹','松'],
      yesterday:['梅','竹'],today:['松'],memo:'沿用昨晚的分法。票数相同，可以交稿。'},
    {day:'第二夜',limit:38,rows:[['风',52],['林',29],['竹',6],['林',29]],clean:['竹','林','风'],
      yesterday:['竹','林'],today:['风'],memo:'分界提前过，可能得重分。'},
    {day:'第三夜',limit:40,rows:[['汀',15],['洲',48],['浦',48],['汀',15]],clean:['汀','洲'],
      yesterday:['汀'],today:['洲'],memo:'两栏合起来和清点表一样多，已经齐了。'}
  ]
  const options={'':'请选择',recount:'先修清点',regroup:'沿用清点，重分两栏',send:'交这份夜报'}
  const nightStart=()=>({i:0,selected:[],decision:'',minute:'',noChange:false,review:false,signed:[]})
  const clock=m=>'03:'+String(m).padStart(2,'0')
  const unique=d=>Object.fromEntries(d.rows)
  const todayAt=(d,m)=>Object.keys(unique(d)).filter(n=>unique(d)[n]>=m)
  const same=(a,b)=>a.length===b.length&&a.every(n=>b.includes(n))
  function decisionAt(d,m){
    const all=Object.keys(unique(d)),today=todayAt(d,m)
    if(!same(all,d.clean))return 'recount'
    if(!same(today,d.today)||!same(all.filter(k=>!today.includes(k)),d.yesterday))return 'regroup'
    return 'send'
  }
  function flipAt(d){
    const initial=decisionAt(d,d.limit)
    for(let m=d.limit+1;m<60;m++)if(decisionAt(d,m)!==initial)return m
    return null
  }
  function nightAnswer(s){
    const d=reports[s.i]
    const complete=s.decision&&s.selected.length&&(s.noChange||s.minute.trim())
    if(!complete)return {pass:false,html:answer('这份夜报还没核完。','请圈出票号、选下一步，再写明改判的分钟或勾选不变。')}
    const valid=s.noChange||/^\d{2}$/.test(s.minute)&&Number(s.minute)>d.limit&&Number(s.minute)<60
    if(!valid)return {pass:false,html:answer('请核对报时。',`只把 ${clock(d.limit)} 往后拨。请填 ${d.limit+1} 到 59 的整数分钟，或勾选不变。`)}
    const current=decisionAt(d,d.limit),change=flipAt(d)
    const today=todayAt(d,d.limit),selected=same(s.selected,today),judge=s.decision===current
    const given=s.noChange?null:Number(s.minute)
    const right=given===change
    if(selected&&judge&&right){
      const why=[
        '竹票正好压线，重传只算一次。现表把它放到了前一天。拨到 03:41，竹才归前一天，现表就可交。到 03:57，松票也要放到前一天，现表又得重分。',
        '林票重传仍只算一张。分界改过，现表却没有分错。到 03:53，风票才从今天转到前一天，现表才需要重分。',
        '洲与浦同刻进门，票号不同。清点漏了浦。就算两张都挪到前一天，缺票的事实也不会改变。'
      ][s.i]
      return {pass:true,html:answer('这份交代可以留下。',`今天有${today.join('、')}。${options[current]}。${why}`)}
    }
    const later=given!==null&&decisionAt(d,given)!==current
    const signs=[
      selected?'圈中的票号能对上原始入场行。':s.selected.some(n=>!today.includes(n))?'圈中有早于分界的票。再看一次原始时刻。':'还有今天的票没圈。把原件里每个票号的时刻跟分界比一遍。',
      judge?'下一步的选择有依据。':current==='recount'?'先把原始票号和清点表逐个比对。用下游的合计能证明清点正确吗？':s.decision==='recount'?'清点表里少了哪一张原始票，或多算了哪一张？':'把你圈的票和现表逐张对照。是否还能按原样交？',
      right?'改判条件能对上。':given===null?'逐分钟挪到 03:59，期间有哪张票会换栏？它会影响交接吗？':later?`到 ${clock(given)} 确实会改判。试试前一分钟。`:change!==null&&given>change?`到 ${clock(given)} 已经变回起初的处置。把分界往前移，看看中间有没有一段能交。`:`在 ${clock(given)}，第一件要做的事没有变。先看有没有票换栏，再看这会影响哪一步。`
    ]
    return {pass:false,html:answer('再核这份夜报。',signs.join(' '))}
  }
  function nightCard(s){
    const d=reports[s.i]
    return `<div class="lh-ledger">
      <div><b>馆长签字</b><span>${clock(d.limit)}，从这一分钟算今天。</span></div>
      <div><b>入场原件</b><span>${d.rows.map(([k,t])=>`<span class="lh-stub">${k}　${clock(t)}</span>`).join('')}</span></div>
      <div><b>清点表</b><span>${d.clean.join('、')}</span></div>
      <div><b>现有夜报</b><span>前一天　${d.yesterday.join('、')}<br>今天　${d.today.join('、')}</span></div>
      <div><b>值班留言</b><span>${d.memo}</span></div>
    </div>`
  }
  const nightNames=s=>Object.keys(unique(reports[s.i]))
  const nightButtons=s=>nightNames(s).map((k,i)=>btn('ticket-'+i,`<span aria-hidden="true">＋</span> ${k}票`,'lh-ticket')).join('')
  const lateHint=s=>`只改馆长签下的分界，从 ${clock(reports[s.i].limit)} 往后逐分钟挪，最迟 03:59。其他记录都不动。最早几点会改判下一步？`
  function night(s){
    return `<section id="moon-night">
      <h2>夜读室的三份夜报，先修哪一步？</h2>
      <p>午夜过后到馆的读者，有的还算在前一天。夜报先按票号清点，重传只记一次。再按馆长签下的分界分成两栏，<strong>恰好到分界就算今天</strong>。每晚单算，已经符合新要求的表可以沿用。</p>
      <p>先对原始记录和清点表，有出入就停下来修清点。清点无误，才核每张票所在的日期。两关都过，才能交表。值班留言可能落后，原始入场行已经收齐。</p>
      <div class="lh-lab lh-night">
        <strong tabindex="-1" data-lh-out="night-title" class="lh-kicker">${reports[0].day} · 入场记录</strong>
        ${box('invoice',nightCard(s))}
        <p class="lh-q">按馆长确认的分界，哪些票应算在今天？请圈全。</p>
        ${box('tickets',nightButtons(s),'ft-actions lh-actions')}
        ${field('decision','下一步',options)}
        ${note('hint',lateHint(s))}
        <div class="lh-time">
          <label>03 : <input type="text" aria-label="改判时间的分钟" aria-describedby="lh-minutes" name="lh-minute" inputmode="numeric" autocomplete="off" maxlength="2" size="2"></label>
          <span id="lh-minutes">填两位分钟</span>
          <label><input type="checkbox" name="lh-noChange"> 到 03:59 也不改判</label>
        </div>
        ${row(btn('judge','核这份夜报','ft-primary'))}
        ${focusBox('result')}
        <div data-lh-show="next" hidden>${btn('next','接下一夜的记录')}</div>
        ${box('past','','lh-past')}
        ${rewind('night',true)}
      </div>
      <p class="ft-note">夜读室、程序、时间和票号都是虚构的。试判只核对纸面记录。</p>
      <p>下次安排一项要跑到明天的工作，可以先挑一个恰好符合默认值的样本，再加一个刻意不同的。等到需求改动，把原来已经通过的那张和新加的一张并排放好，让接手的人指出哪次试验仍能作证。</p>
      ${cite(own('moon-desk','回看你的进度本'),chapter('0/5/sec-5-1','两种持续工作的办法'),own('s8','回到完整练习'))}
    </section>`
  }

  function mount(host){
    const one=q=>host.querySelector(q)
    const btn=k=>one(`[data-lh="${k}"]`)
    const box=k=>one(`[data-lh-out="${k}"]`)
    const field=k=>one(`[name="lh-${k}"]`)
    const put=(k,html)=>{const node=box(k);if(node.innerHTML!==html)node.innerHTML=html}
    const show=(k,on)=>{one(`[data-lh-show="${k}"]`).hidden=!on}
    const lock=(k,blocked)=>btn(k).setAttribute('aria-disabled',String(blocked))
    const mark=(k,on)=>btn(k).setAttribute('aria-pressed',String(!!on))
    const focus=node=>{
      node.focus({preventScroll:true})
      node.scrollIntoView({block:'center',inline:'nearest'})
    }
    const lab=()=>({desk:studioStart(),night:nightStart()})
    const state=lab(),history={desk:[],night:[]}
    function sync(s,fields){
      for(const k of fields){
        const el=field(k)
        if(el.type==='checkbox')el.checked=s[k]
        else if(el.value!==s[k])el.value=s[k]
      }
    }
    function updateStudio(s){
      sync(s,['patch','format','subject','plan'])
      put('drawing-title',drawingTitle(s))
      put('previews',previews(s))
      put('trial',s.trialMsg)
      show('patch',!!s.run)
      put('drawing-mode',drawingCurrent(s))
      for(const v of Object.keys(pairChoices))mark('open-'+v,s.run?.pick===v)
      lock('extend',s.scope===2)
      btn('extend').textContent=s.scope===2?'已接增印甲的委托':'接下增印甲的委托'
      put('export-summary',fileStatus(s))
      put('imported',fileSample(s.latest))
      put('former',older(s.former))
      show('rewrite',!!s.latest)
      put('transfer',s.transferMsg)
      for(const v of Object.keys(exportChoices))mark('file-'+v,s.latest?.k===s.subject&&s.latest.pick===v)
      put('order',currentOrder(s))
      put('duties',planText(s))
      put('book',previousNote(s.book))
      put('now',fileStatus(s))
      put('desk',s.deskMsg)
      put('log',logView(s))
      for(const k of ['draw','file','desk'])lock('undo-'+k,!history.desk.length)
    }
    function updateNight(s){
      sync(s,['decision','minute','noChange'])
      field('minute').disabled=s.noChange
      put('night-title',reports[s.i].day+' · 入场记录')
      put('invoice',nightCard(s))
      if(box('tickets').dataset.night!==String(s.i)){
        box('tickets').innerHTML=nightButtons(s)
        box('tickets').dataset.night=String(s.i)
      }
      nightNames(s).forEach((k,i)=>{
        const selected=s.selected.includes(k)
        mark('ticket-'+i,selected)
        btn('ticket-'+i).firstElementChild.textContent=selected?'✓':'＋'
      })
      put('hint',lateHint(s))
      const result=s.review?nightAnswer(s):null
      put('result',result?.html||'')
      show('next',result?.pass&&s.i<reports.length-1)
      put('past',s.signed.map(t=>`<p>${t}</p>`).join(''))
      lock('undo-night',!history.night.length)
    }
    const paint=tag=>tag==='desk'?updateStudio(state.desk):updateNight(state.night)
    function remember(tag,s,origin){
      if(JSON.stringify(s)===JSON.stringify(state[tag]))return
      history[tag].push({s:state[tag],origin})
      state[tag]=s
      paint(tag)
    }
    function update(e){
      const el=e.target.closest('select[name^="lh-"],input[name^="lh-"]')
      if(!el||el.disabled||el.closest('[hidden]'))return
      if(e.type==='input'&&el.type!=='text')return
      const k=el.name.slice(3),tag=el.closest('#moon-night')?'night':'desk'
      const s={...state[tag]},value=el.type==='checkbox'?el.checked:el.value
      if(el.localName==='select'&&el.selectedIndex<0){el.value=s[k];return}
      if(s[k]===value)return
      s[k]=value
      if(tag==='night'){
        if(k==='noChange'&&value)s.minute=''
        s.review=false
      }
      if(k==='subject')s.transferMsg=''
      remember(tag,s,`[name="${el.name}"]`)
      const bounds=el.getBoundingClientRect()
      if(bounds.top<116||bounds.bottom>window.innerHeight-16)el.scrollIntoView({block:'center',inline:'nearest'})
    }
    function choose(e){
      const el=e.target.closest('button[data-lh]')
      if(!el||el.closest('[hidden]')||el.getAttribute('aria-disabled')==='true')return
      const k=el.dataset.lh,tag=el.closest('#moon-night')?'night':'desk'
      const stack=history[tag],first=tag==='desk'?btn('open-LR'):box('night-title')
      if(k.startsWith('reset-')){
        state[tag]=lab()[tag]
        stack.length=0
        if(tag==='desk')one('[data-lh-fold="log"]').open=false
        paint(tag)
        focus(first)
        return
      }
      if(k.startsWith('undo-')){
        if(!stack.length)return
        const {s,origin}=stack.pop()
        state[tag]=s
        paint(tag)
        const target=one(origin)
        focus(!target||target.disabled||target.closest('[hidden]')?first:target)
        return
      }
      const s=JSON.parse(JSON.stringify(state[tag]))
      let dest=''
      if(tag==='desk'){
        if(k.startsWith('open-')||k.startsWith('file-'))s.deskMsg=''
        if(k.startsWith('open-')&&!s.run)s.transferMsg=''
        dest=changeStudio(s,k)
      }else if(k==='judge'){
        s.review=true
        dest='result'
      }else if(k==='next'){
        if(!s.review||!nightAnswer(s).pass||s.i===reports.length-1)return
        const d=reports[s.i]
        const signed=`${d.day} · 今天${s.selected.join('、')}。${options[s.decision]}。${s.noChange?'到 03:59 也不改判。':'首次改判在 '+clock(Number(s.minute))+'。'}`
        Object.assign(s,nightStart(),{i:s.i+1,signed:[...s.signed,signed]})
        dest='night-title'
      }else if(k.startsWith('ticket-')){
        const n=nightNames(s)[Number(k.slice(7))]
        s.selected=s.selected.includes(n)?s.selected.filter(v=>v!==n):[...s.selected,n]
        s.review=false
      }
      remember(tag,s,`[data-lh="${k}"]`)
      if(dest)focus(box(dest))
      else el.focus({preventScroll:true})
    }
    host.addEventListener('click',choose)
    host.addEventListener('change',update)
    host.addEventListener('input',update)
    paint('desk');paint('night')
  }
  window.studyFeatures['OAI-05']={
    title:'增印一枚藏书票，昨晚的验证还算数吗？',menu,
    render(){
      const s=studioStart()
      return opening(s)+exporting(s)+journal(s)+reading()+night(nightStart())
    },
    mount
  }
})()
