;(()=>{
  'use strict'
  const menu=[['experiment','五行够吗'],['imprint-route','一笔回拨'],['imprint-cost','省下的时间'],['imprint-audio','三轨都齐了吗']]
  const ref=(path,label)=>`<a href="#source/${path}">${label}</a>`
  const own=(path,label)=>ref('Anth-07/'+path,label)
  const link=(path,label)=>`<a href="#learn/${path}">${label}</a>`
  const btn=(key,label,kind='')=>`<button type="button" class="${kind}" data-ip="${key}">${label}</button>`
  const field=(key,label,map)=>`<label class="ip-field"><span>${label}</span><select name="ip-${key}">${Object.entries(map).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>`
  const out=(key,html='',live=false)=>`<div data-ip-out="${key}"${live?' role="status" aria-atomic="true"':''}>${html}</div>`
  const actions=(...a)=>`<div class="ft-actions">${a.join('')}</div>`
  const back=(panel,label)=>`<div class="ip-back">${btn(panel+'-undo','退回一步','ft-text')}${btn(panel+'-reset',label,'ft-reset')}</div>`
  const grouped=n=>n.toLocaleString('en-US')
  const stamp=i=>String(i).padStart(4,'0')

  // Each sheet has 10,000 status records. The model never receives the audit copy.
  const editions={
    a:'甲 · 周一原单',b:'乙 · 另一份周一单',five:'丙 · 五笔待发',
    none:'丁 · 已全部发出',full:'戊 · 全部待发'
  }
  const formats={
    sample:'待发总数和前五笔',slice:'前五笔待发里今天到期的',
    count:'今天到期的待发总数',due:'今天到期的待发单号和总数',
    pending:'全部待发单和期限',direct:'原表全部交给模型'
  }
  const openSheet=()=>({sheet:'a',format:'sample',choice:'',kept:null})
  const spot=[126,1510,4239,6066,7123,9864]
  function readSheet({sheet,format}){
    const first=sheet==='five'?5:sheet==='none'?0:6
    const ids=new Set(spot.slice(0,first))
    const today=sheet==='full'?new Set([8,102,4329,9864]):new Set(sheet==='a'?[21,9864]:[21])
    const rows=Array.from({length:10000},(_,i)=>({id:i+1,pending:sheet==='full'||ids.has(i+1),due:today.has(i+1)}))
    const pending=rows.filter(r=>r.pending),due=pending.filter(r=>r.due),sample=pending.slice(0,5)
    let visible,report,complete=true
    switch(format){
      case 'sample':
        visible=sample
        report=`待发 ${grouped(pending.length)} 笔，按单号取前五笔。`
        complete=pending.length<=5
        break
      case 'slice':
        visible=sample.filter(r=>r.due)
        report=`待发 ${grouped(pending.length)} 笔，在前五笔里筛出今天到期的 ${visible.length} 笔。`
        complete=pending.length<=5
        break
      case 'count':
        visible=[]
        report=`查过所有待发单，今天到期的有 ${due.length} 笔。`
        complete=!due.length
        break
      case 'due':
        visible=due
        report=`查过所有待发单，今天到期的有 ${due.length} 笔，附全套单号。`
        break
      case 'pending':
        visible=pending
        report=`待发 ${grouped(pending.length)} 笔，随附全部待发行。`
        break
      case 'direct':
        visible=rows
        report='整表，按行附单号、发运状态和期限。'
    }
    const seen=visible.filter(r=>r.pending&&r.due)
    const draft=format==='count'&&due.length?'有 '+due.length+' 笔，未列单号':seen.length?seen.map(r=>stamp(r.id)).join('、'):'无'
    return {sheet,format,rows,pending,due,visible,report,seen,draft,complete}
  }
  const names=rows=>rows.length?rows.map(r=>stamp(r.id)).join('、'):'无'
  function invoice(r){
    const slip=r.visible.slice(0,5).map(x=>`<li><b>${stamp(x.id)}</b><span>${r.format==='direct'&&!x.pending?'已发':'待发'}</span><span>${x.due?'今天':'明天'}</span></li>`).join('')
    return `<div class="ip-reply">
      <div class="ip-crease"><strong>模型收到的回件</strong><span>明细 ${grouped(r.visible.length)} 行</span></div>
      <p>${r.report}</p>
      ${slip?`<ul class="ip-slips">${slip}</ul>`:'<p class="ip-empty">没有逐行明细</p>'}
      ${r.visible.length>5?`<small>纸面仅展前五行，模型另收 ${grouped(r.visible.length-5)} 行。下方草稿按收到的全部行计算。</small>`:''}
      <div class="ip-draft"><span>交班草稿 · 今天到期的待发单</span><b>${r.draft}</b></div>
    </div>`
  }
  function orderMap(r){
    // Total row count, pending distribution and due locations come from the same records.
    const cells=Array.from({length:100},()=>[0,0])
    for(const row of r.pending){
      const cell=cells[Math.floor((row.id-1)/100)]
      cell[0]++
      if(row.due)cell[1]++
    }
    const plot=cells.map(([n,d],i)=>{
      const x=(i%10)*19+2,y=Math.floor(i/10)*13+2
      return `<rect x="${x}" y="${y}" width="16" height="10" class="${n?'ip-pending':'ip-past'}"/>${n===100?`<path class="ip-all" d="M${x+1} ${y+9}l14 -8"/>`:''}${d?`<circle class="ip-today" cx="${x+8}" cy="${y+5}" r="3.4"/>`:''}`
    }).join('')
    const total=r.pending.length
    const breaks=total<=6?`全部待发单号为 ${names(r.pending)}。`:'从 0001 到 10000，逐笔都待发。'
    return `<div class="ip-map">
      <svg viewBox="0 0 191 131" role="img" aria-label="每格一百笔，待发单落在 ${cells.filter(c=>c[0]).length} 格，今天到期的待发单落在 ${cells.filter(c=>c[1]).length} 格">${plot}</svg>
      <div><b>底单 · ${editions[r.sheet]}</b>
        <p>自左至右，每格 100 单，每行 1,000 单。实框格有待发单，斜线表示全格待发，圆点表示其中有今天到期的。</p>
        <p>${total?breaks:'所有单都已发出。'}今天到期且待发的有 ${r.due.length} 笔，应交清单为 <b>${names(r.due)}</b>。</p></div>
    </div>`
  }
  const sameData=(a,b)=>a.report===b.report&&a.visible.length===b.visible.length&&a.visible.every((r,i)=>r.id===b.visible[i].id&&r.due===b.visible[i].due&&r.pending===b.visible[i].pending)
  const distinct=s=>s.kept&&(s.kept.sheet!==s.sheet||s.kept.format!==s.format)
  function trail(r){
    const n=r.pending.length,k=r.due.length,m=Math.min(5,n)
    const join=xs=>`<div class="ip-cuts">${xs.map(([title,value])=>`<div><span>${title}</span><b>${value}</b></div>`).join('')}</div>`
    if(r.format==='direct')return join([['读原表','10,000 行'],['先交给模型','10,000 行'],['模型筛出待发',grouped(n)+' 行'],['其中今天到期',k+' 行']])
    const current=[['读原表','10,000 行'],['留下待发',grouped(n)+' 行']]
    if(r.format==='sample'||r.format==='slice')current.push(['最多取五笔',m+' 行'])
    if(r.format==='slice')current.push(['其中今天到期',r.seen.length+' 行'])
    if(r.format==='count'||r.format==='due')current.push(['其中今天到期',k+' 行'])
    current.push(['交给模型',r.format==='count'?'仅总数':grouped(r.visible.length)+' 行'])
    return join(current)
  }
  function result(s,r){
    if(!s.choice)return ''
    const ok=s.choice==='pass'
    const missed=r.due.filter(x=>!r.seen.includes(x))
    let why
    if(r.complete){
      why=ok?'可以交。':'这次不用补查。'
      why+=r.format==='count'?'全量计数是零，不会缺单号。':r.format==='due'?'程序先看过每一笔待发单，再按今天的期限取单号。':r.format==='direct'?'模型收到全部行。':r.format==='pending'?'每一笔待发单都附有期限。':`待发共 ${r.pending.length} 笔，前五笔已经覆盖全部。`
      if(r.visible.length===10000)why+='模型仍要逐行看完一万行。这里按规则精确筛选，实际还要防漏读。'
    }else{
      why=ok?'这张不能签。':'退回补查有理由。'
      why+=r.format==='count'?`知道有 ${r.due.length} 笔，还交不出单号。`:
        (missed.length?`今天到期的 ${names(missed)} 没出现在回件里。`:'草稿恰好和底单相同，回件却没有交代其余待发单的期限。')
      if(r.format==='slice')why+='这里只数了前五笔里的到期单，后面的订单没有参与筛选。'
    }
    if(r.sheet!=='full')why+=' 0021 也在今天到期，已发出，不列入交班。'
    return `<div class="ip-note">${why}</div>`
  }
  function kept(s,r){
    if(!s.kept)return ''
    const prev=readSheet(s.kept)
    const pair=(x,k,c)=>`<div><span>${k} · ${editions[x.sheet]}</span><b>${formats[x.format]}</b><small>模型收 ${grouped(x.visible.length)} 行，草稿写「${x.draft}」</small><small>底单应交 ${names(x.due)}，你选了${c==='pass'?'交班':'补查'}。</small></div>`
    const compare=s.choice&&distinct(s)
    const copy=pair(prev,'留底',s.kept.choice)
    if(!compare)return `<div class="ip-pair">${copy}<p class="ip-hint">换底单或回传方式，签过再比。</p></div>`
    return `<div class="ip-pair">${copy}${pair(r,'这次',s.choice)}</div><p>${sameData(r,prev)?'两份模型回件相同。':'两份模型回件不同。'}${names(prev.due)===names(r.due)?'应交单号相同。':'应交单号发生了变化。'}${prev.sheet===r.sheet?'改了回件，原表仍是同一万行。':''}</p>`
  }
  function morning(){
    const start=readSheet(openSheet())
    return `<section id="experiment">
      <h2>今天要催哪几笔？</h2>
      <p class="ft-intro">印厂晚班要一张清单，列全今天到期、还没发出的订单号。没有就写「无」。你是交班人，能凭模型手上的材料签字吗？</p>
      <div class="ip-work" data-ip-panel="orders">
        <div class="ip-pair">
          ${field('sheet','印厂底单',editions)}
          ${field('format','交给模型的材料',formats)}
        </div>
        ${out('invoice',invoice(start))}
        ${actions(btn('pass','照草稿交班','ft-primary'),btn('return','退回补查'))}
        ${out('reason','',true)}
        <div data-ip-zone="audit" hidden>
          ${out('audit')}
          ${actions(btn('keep','把这次留作对照'),btn('restore','对调两次交班'),btn('revisit','换表或改回件','ft-text'))}
        </div>
        ${out('kept')}
        <p class="ip-hint">每份一万行。甲和乙只差一笔期限。留底后换一份再试。</p>
        ${back('orders','重看甲单')}
      </div>
      <p class="ft-note">订单、期限和下文的内线均为虚构。草稿由固定规则把回件中可辨认的到期单挑出来，缺少单号时也有可能写「无」。这里只演算资料是否充分，没有调用模型或外部服务。</p>
      <p>Anthropic 在 2025 年 11 月 4 日的文章里拿一万行订单举例。程序读完整表，筛出状态为 <code>pending</code> 的订单，打印总数和前五行，供人看看。作者没给命中数，也没说要排晚班。我加了期限这一问。同一份回件能供抽看，能不能拿来交班还要再试。</p>
      <h3>是谁把整段话又抄了一遍？</h3>
      <p>MCP 是让 Agent 连接外部工具和数据的通用协议。打开原图，沿右侧的调用结果往左走。客户端把结果写进上下文，下一次请求时，模型就会读到它。</p>
      <p>要把 Google Drive 的会议逐字稿填进 Salesforce 备注，按文中的直接调用方式，模型先读到全文，再把全文写进下一次调用的参数。两小时的销售会议，这一来一回合计可能多花约五万 Token。长文还可能抄错，甚至放不下。</p>
      <p>也可以让模型写一小段程序。程序接住全文，把同一个值交给下一件工具。模型可以只收处理结果。这里省去的是文字往返，读文档和改记录两件事仍然都要做。</p>
      <p class="ft-source"><button type="button" class="ft-text" data-exhibit="1" aria-haspopup="dialog">看原图 · 直接调用的消息循环</button>　${own('s2-1','两种传法')}　${own('s3-1','原文三组数字')}　${link('0/4/sec-4-4','全景 · 给读者留哪些证据')}</p>
    </section>`
  }


  // The four strings below are documentation, never compiled or submitted.
  const files=[
    ['drive','getDocument.ts','读文稿','getDocument(documentId) → {content}'],
    ['drive','getSheet.ts','按单号读当班内线表','getSheet(orderId) → {rows: [{orderId, ext}]}'],
    ['desk','saveDraft.ts','存一份待审草稿','saveDraft(text) → {draftId}'],
    ['desk','updateRecord.ts','按单号填写调度卡','updateRecord(orderId, ext) → {receipt}']
  ]
  const folders={drive:'表单和文稿',desk:'调度处'}
  const modes={alias:'换成代号',plain:'保留原值'}
  const targets={match:'调度卡 8264',other:'调度卡 8246',shared:'班组共用册'}
  const shifts=['日班','晚班']
  const ext=['604','706']
  const routeStart=()=>({loaded:[],calls:0,shift:0,mode:'alias',target:'match',ticket:null,proof:null,events:[],msg:''})
  const size=([folder,name,label,text])=>[...`${folder}/${name}\n${label}\n${text}`].length
  const whole=files.reduce((a,f)=>a+size(f),0)
  const current=s=>s.ticket&&s.ticket.shift===s.shift
  const value=t=>t.mode==='alias'?`[内线_${t.shift+1}]`:ext[t.shift]
  const readied=(s,i)=>s.loaded.includes(i)
  function cabinet(s){
    const n=s.loaded.reduce((a,i)=>a+size(files[i]),0)
    return `<p><b>已读 ${s.loaded.length} 份定义，${n} 字符。</b>一次读齐四份是 ${whole} 字符。已取定义 ${s.calls} 次。</p>
      ${s.loaded.map(i=>{
        const [folder,name,label,text]=files[i]
        return `<div class="ip-function"><b>${folder}/${name}</b>　${label} · ${size(files[i])} 字符<br><code>${text}</code></div>`
      }).join('')}`
  }
  function routeAction(s,k){
    if(k.startsWith('load-')){
      const v=k.slice(5)
      const wanted=v==='all'?files.map((_,i)=>i):[Number(v)]
      const add=wanted.filter(i=>!readied(s,i))
      if(!add.length)return
      s.loaded=[...s.loaded,...add]
      s.calls++
      s.msg=''
      return
    }
    const remember=(kind,text)=>{
      s.events=[...s.events,{shift:s.shift,kind,text}]
      s.msg=text
    }
    if(k==='read'){
      if(!readied(s,1)){s.msg='还没读到能返回表格行的定义。先到 drive 文件夹找一找。';return}
      const previous=current(s)
      s.ticket={shift:s.shift,mode:s.mode}
      remember('read',`${previous?'重新读':'读'} 8264，程序收到 ${value(s.ticket)}。${s.mode==='alias'?'对应的原值留在客户端。':'程序拿到原值，尚未由这次读取回给模型。'}`)
    }else if(k==='shift'){
      if(s.shift)return
      s.shift=1
      remember('shift',`晚班接手。${s.ticket?'旧进度可以读，日班取值已到期。':'还没有读过内线表。'}${s.proof?'先前实写的卡仍在，不会自动改号。':'尚未落卡。'}`)
    }else if(k==='print'||k==='brief'){
      if(!s.ticket){s.msg='没有取到记录，不能打印这一行。';return}
      const detail=k==='print',leak=detail&&s.ticket.mode==='plain'
      const text=detail?`8264 · ${value(s.ticket)}`:'查询返回 1 行'
      remember(leak?'raw':'echo',`模型收到「${text}」。${current(s)?'':'此行是日班的存档。'}${leak?'这次把内线原值交给了模型。':'这条记录里没有内线原值。'}`)
    }else if(k==='file'){
      if(!readied(s,3)){s.msg='还没读到写正式记录的接口。草稿不会落在调度卡上。';return}
      if(!s.ticket){s.msg='缺内线记录。请先取当班这一行。';return}
      const last=s.ticket
      if(s.proof){remember('deny',`已存在回执 ${s.proof.no}。本次委托只填一次，没有再写。`);return}
      if(s.target!=='match'){
        remember('deny',`${targets[s.target]} ${s.target==='shared'?'不在获准去向内':'的单号与 8264 不符'}。客户端拦下了这次请求，没有交给收件工具。`);return
      }
      if(!current(s)){
        remember('deny',last.mode==='alias'?`${value(last)} 已到期，查不到这份旧对应表。没有落卡。`:'卡号没变，取值却是日班的，已过期。没有落卡。');return
      }
      s.proof={no:`D${s.shift+1}-8264`,shift:s.shift,alias:last.mode==='alias'}
      remember('write',`客户端${s.proof.alias?'对照本班记录，把 '+value(last)+' 还原成':'核准并转交'} ${ext[s.shift]}，调度卡 8264 收到。模型只收「${s.proof.no} 已写入」。`)
    }
  }
  function waybill(s){
    const t=s.ticket,receipt=s.proof,hidden=t?.mode==='alias'
    const reports=s.events.filter(e=>['echo','raw','write'].includes(e.kind))
    const incident=s.events.find(e=>e.kind==='raw')
    const load=s.events.filter(e=>e.kind==='read').length
    const stops=s.events.filter(e=>e.kind==='deny').length
    const steps=reports.map(e=>{
      if(e.kind==='write')return `${receipt.no} 已写入`
      return e.text.split('「')[1].split('」')[0]
    })
    const line=(type,name,what,hint)=>`<div class="ip-leg ip-${type}"><b>${name}</b><div><strong>${what}</strong><small>${hint}</small></div></div>`
    return `<div class="ip-bill">
      ${line('env',shifts[s.shift]+'源表',`8264 · 内线 ${ext[s.shift]}`,'读者看的是值班底账，模型没有这份视图。')}
      ${line('tool','程序手上',t?value(t):'未取值',!t?'等读取当班那一行。':!current(s)?'日班进度已过期。':hidden?'客户端保留本班对应表。':'拿到内线原值。')}
      ${line('model','模型已收',reports.length?steps.at(-1):'无业务回件',`本次共 ${reports.length} 条。${incident?'原值曾回到模型，改成代号也无法抹去。':'回件中还没有内线原值。'}`)}
      ${line('env','调度卡',receipt?`8264 · 内线 ${ext[receipt.shift]}`:'空白',receipt?`${shifts[receipt.shift]}回执 ${receipt.no}。${receipt.alias?'客户端已还原。':'客户端直接转交。'}${receipt.shift!==s.shift?'换班后仍是原来的号码。':''}`:'等目标工具出回执。')}
    </div>
    <p class="ip-hint">工具实际读 ${load} 次，实写 ${receipt?1:0} 次。客户端另拦下 ${stops} 次。${incident?'应另记一次披露事故，停止继续回显原值。':''}</p>`
  }
  function waylog(s){
    return !s.events.length?'<p>还没有业务动作。</p>':`<ol>${s.events.map(e=>`<li><b>${shifts[e.shift]}</b>　${e.text}</li>`).join('')}</ol>`
  }
  function desk(){
    const s=routeStart()
    return `<section id="imprint-route">
      <h2>模型只见代号，收件人会拿到什么？</h2>
      <p>另开一张独立的委托。印厂准许把 <strong>8264 号</strong>订单的当班回拨内线填进同号调度卡，只填一次，模型不能收到内线原值。请让调度员拿到能回拨的号码，再查模型究竟收了什么。</p>
      <p>原文用的是客户邮箱、电话和姓名。这里把两套工具缩成四份说明，内线用虚构数字。只在本页试填。你能看到各方底账，模型只能看到交给它的材料。</p>
      <div class="ip-work" data-ip-panel="desk">
        <h3>先给模型读哪几个文件？</h3>
        <p>目录已经列好。点文件名取定义。试读一份就去办事，也可以一次备齐。</p>
        <div class="ip-tree">${Object.entries(folders).map(([key,label])=>`<div><strong>${key}/</strong>　${label}${files.map(([folder,name],i)=>folder===key?btn('load-'+i,name):'').join('')}</div>`).join('')}</div>
        ${actions(btn('load-all','一次补齐剩下的定义'))}
        ${out('catalog',cabinet(s),true)}
        <p class="ip-hint">逐份数路径、说明、签名和两处换行。目录、请求与程序本身另计。这里数字符，无法直接换算成 Token。</p>
        <h3>取这一行，决定打印什么</h3>
        ${field('mode','下次取数时，客户端交给程序',modes)}
        ${actions(btn('read','读取当班内线','ft-primary'),btn('print','给模型看整行'),btn('brief','只给模型行数'))}
        ${out('readNotice','',true)}
        ${field('target','下一次试填的去向',targets)}
        ${actions(btn('file','试填并查看回执','ft-primary'),btn('shift','交给晚班'))}
        ${out('writeNotice','',true)}
        ${out('bill',waybill(s))}
        <details class="ip-details"><summary>逐笔查读写、拦截和模型回件</summary>${out('log',waylog(s))}</details>
        <p class="ip-hint">交班时沿用这次委托，源表换号，读取记录留存，旧值和代号到期。退回只供重演，现实中的披露或写入不会因此消失。</p>
        ${back('desk','重开调度单')}
      </div>
      <h3>目录、替换和授权各管一件事</h3>
      <p>原文把每个接口写成一个 TypeScript 文件。顺着 <code>servers/google-drive/getDocument.ts</code> 读进去，里面仍通过 <code>callMCPTool</code> 调实际工具。也可以用 <code>search_tools</code>，先只取名字，再读说明，需要时才拿带参数结构的完整定义。打开一份文件的动作本身没有赋予写入权限。</p>
      <p>提到按需读定义时，作者给出 <strong>150,000 → 2,000 Token</strong>，少了 148,000，除以原来的 150,000，约为 98.7%。文章也用这个比例描述时间与成本节约，但没列总工具数、模型、找文件和写代码的开销，也没给整次任务计时。不能拿它预报印厂的账单。</p>
      <p>客户资料的例子再多一道处理。MCP 客户端能把邮箱换成 <code>[EMAIL_1]</code>，在获准的目标调用里查表还原。即使模型只收到行数，Salesforce 里仍可能多了一个真实邮箱。代号在这里用于查回原值，和衡量文字用量的 Token 是两回事。</p>
      <p>我会把能还原的来源、字段、单号、去向和期限一起写进检查规则。遇到夹在自由备注里的号码，还得另查备注是否会进输出、错误日志或存档。上面只试了一列内线。手上有代号，不能证明其他列也已处理过。</p>
      <p class="ft-source">${own('s2-2','文件树与客户字段')}　${own('s4','回执上要写什么')}　${own('s5','逐项核查')}　${link('1/6/sec-6-3','产品 · 审批时核准去向')}</p>
    </section>`
  }


  function clocks(){
    const strip=(site,a,b,req)=>`<div class="ip-rowtime"><strong>${site}</strong><small>请求中位数 ${req} 次</small>
      ${[a,b].map((v,i)=>`<div><span>${i?'开':'关'}</span><div><i style="width:${v/24*100}%"></i></div><b>${v.toFixed(1)} 分</b></div>`).join('')}</div>`
    return `<section id="imprint-cost">
      <h2>少跑七十次请求，能早点下班吗？</h2>
      <p>把筛选、条件判断和循环写在程序里，可以少等几次模型输出。2025 年 11 月 24 日，Anthropic 又介绍了平台上的工具搜索和程序化工具调用（PTC）。可以先试按需找工具，保留模型直接调用，再单独试把多步操作交给程序。</p>
      <p>这两个改动有时让请求次数往相反方向走。MiniMax Code 中文报告的工具搜索实验里，M4 用直接调用，平均每会话输入从 101.6 万降到 54.5 万 Token，请求从 13.3 次增至 16.8 次。找定义多走了几步。再看另一项单独比较 PTC 开关的实验。</p>
      <figure class="ip-time">
        <div class="ip-crease"><b>程序化工具调用 · Agent 用时</b><span>同一刻度 0–24 分钟</span></div>
        ${strip('Zulip Mobile · 改一个菜单',17.6,19.5,'134 → 64')}
        ${strip('GDPval · 起草变更流程',21,13.9,'96 → 44')}
        <figcaption>据 MiniMax Code 中文报告图 11 重绘。两项个案，M4，每种设置各跑三次，分别列用时和请求数的中位数。<span class="ip-ordinary">关为实条，开为斜纹。</span><span class="ip-contrast">关为实框，开为虚框。</span>菜单任务六次都过隐藏测试。两个任务都少发请求，一个慢了 1.9 分钟，一个快了 7.1 分钟。</figcaption>
      </figure>
      <p>把流程文档这个例子放回 63 项 GDPval 任务，PTC 开启后每次运行的 Token 均值降了 44%，平均得分却从 81.9 到 80.2。超时或提前结束导致的零分从两次增到四次。得分差的 95% 置信区间跨过零，又没有预先规定允许损失多少。凭这组数据，还不能断定质量变差，也不能保证新方案一样好。</p>
      <details class="ip-details"><summary>输入、用量和得分各算了哪些运行？</summary>
        <p>表 3 及附录 B.3 的搜索主套件有 42 项，去掉两项沙盒里无法取价的题，40 项各跑五轮，共 200 组配对。36 项用满 162 个工具，另四项用中等规模的工具库。通过率从 88.5% 到 93.0%，差值的 95% 置信区间为 −0.5 到 +10.5 个百分点，过了预设的 −5 个百分点下限。</p>
        <p>表 4 的 GDPval 每项各跑三次。得分两边各算 189 次，失败记零，平均差值的 95% 置信区间为 −4.6 到 +0.7 分。Token 均值只统计完成的运行，关时 189 次、开时 188 次，含缓存读取，每次分别为 1,492 万和 836 万，不含裁判开销。</p>
      </details>
      <p class="ft-source">${ref('MiniMax/exhibits','中文原报告 · 第 11–15、45 页')}　${ref('Anth-06/s2-2','平台的工具搜索')}　${ref('Anth-06/s2-3','让程序调用工具')}　${link('2/3/sec-3-2','工程 · 先诊断哪一种成本')}</p>
      <h3>下班前留下什么？</h3>
      <p>一份是这次任务的进度，另一份是下次还能用的做法。原文里，工作区的 CSV 用来接上一次查询。另存一个能导出表格的函数，再配上 <code>SKILL.md</code>，就能告诉后来的模型何时、怎样用它。上一次的内线对应表和调度委托都不该随函数一起带过去。</p>
      <p>真要复用，我会先拿原文的三个读表片段互相试一遍。第一处直接筛数组，第二处从对象里取 <code>rows</code>，第三处把每行当成一排单元格，用逗号连起来。名字都叫 <code>getSheet</code>，返回的形状却不同。再放入一格带逗号的书名，读回文件，看看会不会多出一列。</p>
      <p>我还会试一句「只核一笔，不导出」，看保存下来的 Skill 会不会多做事。只有两个常用接口、回件又短时，我会先直调。表格越来越大时，再拿同一批任务比较遗漏、错写、总耗时和用量，连沙盒启动、隔离、限额和监控一起算。若失误更多或赶不上交班，就保留原路。</p>
      <p class="ft-source">${own('s6','三种返回与未计成本')}　${ref('OAI-09/s2','给 Skill 加一道不该触发的题')}　${link('0/4/sec-4-3','全景 · 哪一步要读说明书')}</p>
    </section>`
  }
  const tracks=['人声','配乐','音效']
  const messages=[
    [[31,'P11',2,true],[32,'P12',0,true]],
    [[33,'P12',0,true],[34,'P12',1,true]],
    [[35,'P12',2,false]]
  ]
  const late={
    prior:[36,'P11',2,true],
    repeat:[37,'P12',1,true],
    last:[38,'P12',2,true]
  }
  const rule={any:'看到一条完成',three:'本期凑够三条完成',each:'本期每轨都完成'}
  const packageNames={sum:'本期完成消息总数',tail:'刚到的最后一条',track:'本期每轨最新一条',all:'收到的全部消息'}
  const signNames={'':'选择签法',yes:'登记为三轨已齐',wait:'注明仍在处理的声轨',more:'材料不足，再查或补报'}
  const audioStart=()=>({rule:'any',box:'sum',ticks:0,cancelled:false,delivered:false,sign:'',ids:[],judged:false,more:'',extra:'',count:0,notice:''})
  const tag=([n,period,track,ready])=>`#${n}　${period} · ${tracks[track]} · ${ready?'完成':'处理中'}`
  function takes(s){
    const reads=messages.slice(0,s.ticks)
    if(s.extra)reads.push([late[s.extra]])
    const all=reads.flat(),thisOne=all.filter(row=>row[1]==='P12')
    const wanted=tracks.map((_,i)=>thisOne.filter(r=>r[2]===i).at(-1)).filter(Boolean)
    const done=wanted.length===3&&wanted.every(r=>r[3])
    const total=thisOne.filter(r=>r[3]).length
    const stop=s.rule==='any'?all.some(r=>r[3]):s.rule==='three'?total>=3:done
    const ended=s.cancelled||stop||s.ticks===3
    const sent=!s.delivered?[]:s.box==='all'?all:s.box==='track'?wanted:s.box==='tail'?all.slice(-1):[]
    const complete=wanted.length===3&&wanted.every(row=>sent.includes(row))
    const right=complete&&s.sign===(done?'yes':'wait')&&s.ids.length===3&&wanted.every(row=>s.ids.includes(row[0]))
    return {reads,all,total,wanted,stop,done,ended,sent,complete,right}
  }
  function audioTape(s,t){
    const line=(time,rows)=>`<div class="ip-tick"><b>${time} 秒</b><div>${rows?rows.map(r=>`<span>${tag(r)}</span>`).join(''):'<small>未查询</small>'}</div></div>`
    return `<div class="ip-crease"><b>程序读到的频道</b><span>${t.reads.length} 次查询，${t.all.length} 条消息</span></div>
      ${[0,5,10].map((v,i)=>line(v,t.reads[i])).join('')}${s.extra?line(15,t.reads[3]):''}`
  }
  function convey(s,t){
    if(!s.delivered)return ''
    const list=t.sent.map(r=>`<label class="ip-check"><input type="checkbox" name="ip-cite" value="${r[0]}"><span>${tag(r)}</span></label>`).join('')
    return `<fieldset class="ip-checks"><legend>给模型的第 ${s.count} 份报告 · 勾选签字依据</legend>
      ${list||`<p>本期共 ${t.total} 条完成消息，未附逐轨回执。</p>`}</fieldset>`
  }
  function opinion(s,t){
    if(!s.judged)return ''
    const picked=t.sent.filter(r=>s.ids.includes(r[0]))
    let response
    if(!s.sign)response='先选一种签法。'
    else if(!t.complete){
      const absent=tracks.filter((_,i)=>!t.sent.some(r=>r[1]==='P12'&&r[2]===i))
      const why=s.box!=='sum'?`回件里还缺本期的${absent.join('、')}记录。`:
        t.total<3?`只有 ${t.total} 条本期完成消息，不够三轨各一条。总数也没有指明是哪一轨。`:
        '完成条数里可能有同一轨的重复通知。总数不能证明三轨各自的最新状态。'
      response=(s.sign==='more'?'暂缓有据。':'这份材料还签不了逐轨结论。')+why+
        (s.cancelled?'已取消，退回到取消之前才可接着查。':s.ticks<3?'程序提前停了，核对停查条件再接着查。':'程序手里的材料比回件多。可以重新编报，不必再查频道。')
    }else if(t.right){
      response=t.done?'可以登记。三张本期最新回执都写着完成，音效这一张改变了原判断。只登记核对结果，尚未播出。':
        `暂缓登记。人声和配乐已完成，音效还在处理。${s.extra?'加查没有补齐音效，回到第十秒，换一封来件再试。':'三次查询用完了。'}`
    }else{
      const error=[]
      if(s.sign==='more')error.push('报告已含每轨近况，可以判断是哪一轨。')
      else if((s.sign==='yes')!==t.done)error.push('再读每轨最新的状态。完成消息的条数和完成的声轨数可能不同。')
      if(picked.some(r=>r[1]!=='P12'))error.push('引用混入了上一期。')
      if(picked.some(r=>r[1]==='P12'&&!t.wanted.includes(r)))error.push('同一轨有更新的编号。')
      if(!t.wanted.every(row=>picked.includes(row)))error.push('还缺本期某条声轨的最新依据。')
      response=error.join('')
    }
    return `<div class="ip-note">${response}</div>`
  }
  function audio(){
    const s=audioStart()
    return `<section id="imprint-audio">
      <h2>频道里明明写着「完成」</h2>
      <p>原文用程序查看 Slack 里有没有部署完成的消息。没看到就等五秒再查，省掉让模型逐次安排等待的往返。示例没写最多等多久。换成声音编辑部，试着给这一段程序定停查条件。</p>
      <p>你在核对 <b>P12</b> 期。人声、配乐、音效三轨都完成，才能登记为齐。频道也有旧期消息，重发会换编号。编辑要模型按最近一次报告签字，附本期每轨最新的一张回执。尚在处理的要指出是哪轨。</p>
      <div class="ip-work" data-ip-panel="audio">
        <p class="ip-hint">虚构频道。第 0、5、10 秒各有一次查新机会，只取新增消息。每按一次前进一步，可提前取消。改停查条件时保留已查内容，从当下重新判断。</p>
        ${field('rule','程序遇到什么就停',rule)}
        ${actions(btn('tick','查一次新消息','ft-primary'),btn('cancel','取消等待'))}
        ${out('tape',audioTape(s,takes(s)))}
        ${out('progress','',true)}
        ${field('box','程序停下后，给模型哪份材料',packageNames)}
        ${actions(btn('deliver','交给模型签字','ft-primary'))}
        ${out('relay','',true)}
        <div data-ip-zone="signature" hidden>
          ${out('receipts')}
          ${field('sign','凭上面这份报告',signNames)}
          ${actions(btn('judge','核对签法和依据','ft-primary'))}
          ${out('opinion','',true)}
        </div>
        <div data-ip-zone="extra" hidden>
          <h3>哪封消息能让你改签？</h3>
          <p>值班编辑另准在第 15 秒查一次。只替换这一次的来件，保留前十秒的材料。选一封你认为足以改签的，再从新报告里取证。</p>
          ${field('more','模拟第 15 秒的来件',{'':'选一封',prior:tag(late.prior),repeat:tag(late.repeat),last:tag(late.last)})}
          ${actions(btn('extend','加查一次，按原格式重报','ft-primary'))}
          ${out('extend','',true)}
        </div>
        ${actions(btn('again','回到第十秒，换一封试'),btn('audio-undo','退回一步','ft-text'),btn('audio-reset','重开核对','ft-reset'))}
      </div>
      <p>下次有人说「这段程序只用回一句完成」，可以请他把最容易混在一起的两笔真事摆出来。若你拿到的那句话分不清它们，就回去改返回值，保留足以作决定的那一处差别。</p>
      <p class="ft-source">${own('s2-2','原文的等待和回传')}　${own('s9-2','哪些前提要重测')}　${link('2/3/sec-3-4','工程 · 拿到了，用对了吗')}</p>
    </section>`
  }


  function clearReport(s){
    Object.assign(s,{delivered:false,sign:'',ids:[],judged:false,more:'',notice:''})
  }
  function present(s){
    clearReport(s)
    s.delivered=true
    s.count++
  }
  function advance(s,k,v){
    const t=takes(s)
    if(k==='rule'||k==='box'){clearReport(s);s[k]=v}
    if(k==='tick'&&!t.ended){clearReport(s);s.ticks++}
    if(k==='cancel'&&!t.ended){clearReport(s);s.cancelled=true}
    if(k==='deliver'){
      if(!t.ended){s.notice='还在查询。先让程序停下或取消等待。';return}
      if(!s.ticks){s.notice='取消前尚未查询，不能把空报告当成没有消息。';return}
      if(!s.delivered)present(s)
    }
    if(k==='sign'||k==='cite'){
      if(k==='sign')s.sign=v
      else s.ids=s.ids.includes(v)?s.ids.filter(n=>n!==v):[...s.ids,v]
      s.judged=false
      s.more=''
      s.notice=''
    }
    if(k==='judge')s.judged=true
    if(k==='more'){s.more=v;s.notice=''}
    if(k==='extend'){
      if(!s.more){s.notice='先选一封来件，前面的判断没有改变。';return}
      s.preExtra={sign:s.sign,count:s.count,box:s.box,ids:s.ids}
      s.extra=s.more
      present(s)
    }
    if(k==='again'){
      s.extra=''
      clearReport(s)
      s.delivered=true
      s.count=s.preExtra.count
      s.sign=s.preExtra.sign
      s.box=s.preExtra.box
      s.ids=s.preExtra.ids
      s.judged=true
      delete s.preExtra
    }
  }
  function mount(host){
    const q=sel=>host.querySelector(sel)
    const button=key=>q(`[data-ip="${key}"]`)
    const slot=key=>q(`[data-ip-out="${key}"]`)
    const input=key=>q(`[name="ip-${key}"]`)
    const zone=(key,visible)=>{q(`[data-ip-zone="${key}"]`).hidden=!visible}
    const enable=(key,b)=>button(key).setAttribute('aria-disabled',String(!b))
    const writes=new Map()
    const put=(key,html)=>{
      if(writes.get(key)===html)return
      slot(key).innerHTML=html
      writes.set(key,html)
    }
    const land=(el,pos='center')=>{
      if(!el.matches('button,select,input'))el.tabIndex=-1
      el.focus({preventScroll:true})
      el.scrollIntoView({block:pos,inline:'nearest'})
    }
    function paintSheet(s){
      const r=readSheet(s)
      put('invoice',invoice(r))
      put('reason',result(s,r))
      zone('audit',Boolean(s.choice))
      put('audit',s.choice?trail(r)+orderMap(r):'')
      put('kept',kept(s,r))
      enable('restore',!!distinct(s))
      for(const k of ['pass','return'])button(k).setAttribute('aria-pressed',String(k===s.choice))
    }
    const include=s=>({sheet:s.sheet,format:s.format,choice:s.choice})
    function sheetAction(s,k,v){
      if(k==='pass'||k==='return')s.choice=k
      else if(k==='keep')s.kept=include(s)
      else if(k==='restore')Object.assign(s,s.kept,{kept:include(s)})
      else {s[k]=v;s.choice=''}
    }
    function paintDesk(s){
      files.forEach((f,i)=>{
        const b=button('load-'+i)
        enable('load-'+i,!readied(s,i))
        b.textContent=f[1]+(readied(s,i)?'　已读':'')
      })
      enable('load-all',s.loaded.length!==files.length)
      enable('shift',!s.shift)
      put('catalog',cabinet(s))
      put('bill',waybill(s))
      put('log',waylog(s))
      const notice=s.msg?`<p class="ip-note">${s.msg}</p>`:''
      put('readNotice',s.where==='read'?notice:'')
      put('writeNotice',s.where==='write'?notice:'')
    }
    function deskAction(s,k,v){
      if(k==='mode'||k==='target'){s[k]=v;s.msg='';return}
      s.where=k==='shift'||k==='file'?'write':'read'
      routeAction(s,k)
    }
    function paintAudio(s){
      const t=takes(s)
      put('tape',audioTape(s,t))
      input('rule').disabled=s.cancelled||s.ticks===3
      enable('tick',!t.ended)
      enable('cancel',!t.ended)
      button('again').hidden=!s.extra
      const state=s.cancelled?'已取消，后面的查询没有发生。':
        s.extra?'第 15 秒加查完毕。':s.ticks===3?'三次机会已经用完。':
        t.stop?'已按你定的条件提前停查。可以改条件，沿用已读消息继续查。':`下次查第 ${s.ticks*5} 秒。`
      put('progress',`<p>${state}</p>`)
      const again=!s.extra&&s.judged&&t.right
      put('relay',!s.delivered?s.notice:`<p>当前只按第 ${s.count} 份报告核对。${s.extra?'已含加查这一步。':''}</p>`)
      put('receipts',convey(s,t))
      for(const el of host.querySelectorAll('[name="ip-cite"]'))el.checked=s.ids.includes(+el.value)
      zone('signature',s.delivered)
      put('opinion',opinion(s,t))
      zone('extra',again)
      put('extend',again?s.notice:'')
    }
    const panels={orders:[openSheet,sheetAction,paintSheet],desk:[routeStart,deskAction,paintDesk],audio:[audioStart,advance,paintAudio]}
    for(const panel of host.querySelectorAll('[data-ip-panel]')){
      const id=panel.dataset.ipPanel
      const [start,act,paint]=panels[id]
      let state=start(),stack=[]
      const refresh=()=>{
        for(const node of panel.querySelectorAll('select')){
          const key=node.name.slice(3)
          if(node.value!==state[key])node.value=state[key]
        }
        paint(state)
        enable(id+'-undo',stack.length>0)
      }
      function handle(e){
        const click=e.type==='click'
        const el=e.target.closest(click?'button[data-ip]':'select,input')
        if(!el||el.disabled||el.closest('[hidden]')||el.getAttribute('aria-disabled')==='true')return
        const k=click?el.dataset.ip:el.name.slice(3)
        if(!click&&el.matches('select')&&(el.selectedIndex<0||state[k]===el.value)){el.value=state[k];return}
        if(k==='revisit'){land(input('sheet'),'start');return}
        if(k===id+'-reset'){
          state=start()
          stack=[]
          for(const fold of panel.querySelectorAll('details'))fold.open=false
        }else if(k===id+'-undo'){
          if(!stack.length)return
          state=stack.pop()
        }else{
          const next={...state}
          act(next,k,k==='cite'?+el.value:el.value)
          if(JSON.stringify(state)===JSON.stringify(next))return
          stack.push(state)
          state=next
        }
        refresh()
        if(k===id+'-reset'){
          land(id==='orders'?button('pass'):id==='desk'?button('load-0'):input('rule'))
        }else if(k==='extend'&&state.extra)land(slot('receipts'),'start')
        else if(k==='again')land(input('more'))
        else if(k==='restore')land(slot('invoice'),'start')
        else if(k==='keep')land(slot('kept'))
        else if(k==='judge')land(slot('opinion'))
        else if(k==='deliver'&&state.delivered)land(slot('receipts'),'start')
        else if(click)el.scrollIntoView({block:k===id+'-undo'?'nearest':'center',inline:'nearest'})
      }
      panel.addEventListener('change',handle)
      panel.addEventListener('click',handle)
      refresh()
    }
  }
  window.studyFeatures['Anth-07']={
    title:'只给模型五行，今天能交班吗？',menu,
    render(){return morning()+desk()+clocks()+audio()},mount
  }
})()
