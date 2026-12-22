;(()=>{
  // Anth-06 • All names, receipts and decisions in the exercises are local examples.
  const menu=[
    ['experiment','找回差旅工具'],['tools-return','跟一张回单走'],
    ['tools-ticket','试填三种工单'],['tools-figures','复算原图'],['tools-screen','给影展交片']
  ]
  const escapeText=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
  const pretty=n=>n.toLocaleString('en-US')
  const join=a=>a.join('、')
  const size=o=>JSON.stringify(o).length
  const src=(path,label)=>`<a href="#source/${path}">${label}</a>`
  const here=(part,label)=>src('Anth-06/'+part,label)
  const show=(id,label)=>`<button type="button" class="ft-text at-exhibit" data-exhibit="${id}" aria-haspopup="dialog">${label} <span aria-hidden="true">↗</span></button>`
  const code=o=>`<pre class="at-json"><code>${escapeText(JSON.stringify(o,null,2))}</code></pre>`
  const btn=(key,text,pressed=null,cls='',disabled=false)=>`<button type="button" data-at="${key}"${pressed===null?'':` aria-pressed="${pressed}"`}${cls?` class="${cls}"`:''}${disabled?' disabled':''}>${text}</button>`
  const primary=(key,text)=>btn(key,text,null,'ft-primary')
  const reset=(key,text='重置')=>btn(key,text,null,'ft-reset')
  const pick=(key,labels,selected)=>labels.map((l,i)=>btn(key+'-'+i,l,selected===i)).join('')
  const fold=(key,title,body)=>`<details class="at-fold" data-at-fold="${key}"><summary>${title}</summary>${body}</details>`
  const caption=(label,aside='')=>`<div class="at-cap"><b>${label}</b><span>${aside}</span></div>`
  const rows=(list,cls='')=>`<dl class="at-list ${cls}">${list.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`
  const panel=(key,html)=>`<div data-at-panel="${key}">${html}</div>`
  const freshShelf=()=>({small:false,pins:[true,false,false,false],naming:0,query:'expenses'})
  const freshTrace=()=>({step:0,retried:false,missing:false,wrong:false,scope:0})
  const freshDesk=()=>({kind:0,samples:[false,false,false],template:-1,urgent:false,override:null,send:'draft'})
  const freshScreen=()=>({case:0,defer:null,output:0,marked:[],submitted:false,passed:[null,null]})
  const start=()=>({shelf:freshShelf(),trace:freshTrace(),history:[],desk:freshDesk(),denom:0,screen:freshScreen()})

  // Compact local tool definitions, not a token estimator or a platform implementation.
  function definition(name,description,fields){
    const properties=Object.fromEntries(fields.map(k=>[k,{type:'string'}]))
    return {name,description,input_schema:{type:'object',properties,required:fields}}
  }
  const indexEntries=[
    ['成员','get_team_members','List names, IDs and levels for a department.',['department']],
    ['额度','get_budget_by_level','Read the quarterly travel limit for a level.',['level']],
    ['明细','get_expenses','List line items by user and quarter.',['user_id','quarter']],
    ['制度','search_expenses_policy','Read reimbursement rules.',['country']],
    ['排班','list_shifts','List shifts for a date.',['date']],
    ['考勤','get_hours','Read the hours worked.',['employee_id','date']],
    ['合同','find_contract','Find a contract by reference.',['reference']],
    ['库存','stock_lookup','Look up available stock.',['sku']],
    ['会议','meeting_search','Find meetings by room.',['room']],
    ['汇率','get_rate','Look up the daily exchange rate.',['currency','date']],
    ['假期','list_holidays','Get the holiday calendar.',['year']],
    ['文件','find_file','Find a shared document by name.',['file_name']]
  ]
  function discovery(s){
    const catalog=indexEntries.slice(0,s.small?3:12).map(([label,name,desc,args],i)=>{
      if(i===2&&s.naming){
        name='query_7'
        if(s.naming===2)desc='List expenses by user and quarter.'
      }
      const def=definition(name,desc,args)
      return {i,label,def,pinned:s.pins[Math.min(3,i)],cost:size(def)}
    })
    const keywords=['team','budget',s.query.trim().toLowerCase()]
      .filter((q,i)=>q&&!s.pins[i])
    const pinned=catalog.filter(t=>t.pinned)
    const search=definition('find_tools','Find matching definitions by name or description.',['query'])
    const fee=catalog.length===pinned.length?0:size(search)
    const found=[],closed=[]
    for(const tool of catalog){
      if(tool.pinned)continue
      const text=(tool.def.name+' '+tool.def.description).toLowerCase()
      ;(keywords.some(q=>text.includes(q))?found:closed).push(tool)
    }
    const sum=a=>a.reduce((n,t)=>n+t.cost,0)
    const missing=closed.filter(t=>t.i<3),extras=found.filter(t=>t.i>=3)
    const total=sum(catalog),initial=sum(pinned)+fee,growth=sum(found)
    return {catalog,keywords,pinned,found,closed,missing,extras,initial,total,growth,
      delta:initial+growth-total,fee,search,naming:s.naming}
  }
  const tags=tools=>tools.length?join(tools.map(t=>t.label)):'无'
  function discoveryNote(d){
    if(d.missing.length){
      const wrong=d.extras.some(t=>t.i===3)?'制度只能解释报销规则，查不到谁花了多少钱。':''
      const name=d.catalog[2].def.name
      return `还缺${tags(d.missing)}。${wrong}试试把明细常驻，或直接搜索 ${name}。`
    }
    if(!d.fee)return '三项已齐。全库常驻，连检索入口也可以撤掉。改名称不会让已在手的定义消失。'
    if(!d.keywords.length)return '三项已齐。它们都已常驻，这一轮不用检索。入口本身还占着位置。'
    if(d.closed.length===0)return `三项已齐。搜完仍要装进全部定义，还多了 ${d.fee} 个字符的入口和一次搜索。`
    if(d.extras.length)return `三项已齐。还多找到了${tags(d.extras)}。试把搜索词收窄到 ${d.naming===2?'list expenses':d.catalog[2].def.name}，看这次能少带回哪些定义。`
    return `三项已齐。检索只带回了任务需要的定义。${d.pinned.length>3?'另有其他常驻项。':''}代价是多等一次搜索。`
  }

  // Only the wires stretch. Their markers use the outer SVG's CSS pixels and
  // percentage anchors, so a paper and its loading state meet at every width.
  const percent=(value,span)=>100*value/span+'%'
  const wires=(w,h,html)=>`<svg width="100%" height="100%" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${html}</svg>`
  function cabinet(d){
    const groups=[d.pinned,d.found,d.closed],kind=['fixed','hit','idle']
    const ends=[24,72,120]
    const paths=[],papers=[]
    groups.forEach((group,k)=>group.forEach((tool,i)=>{
      const y=13+tool.i*(120/(d.catalog.length-1)),end=ends[k]
      const x=17+(tool.i%3)*3
      const bend=end+(i-(group.length-1)/2)*2
      paths.push(`<path class="at-wire at-${kind[k]}" d="M59 ${y} C107 ${y} 126 ${bend} 169 ${end}"/>`)
      papers.push(`<g class="at-${kind[k]}" transform="translate(${x} ${y})">
        <path d="M0 -4h11l3 2h${43-x}v6H0Z"/><path d="M${50-x} 1h${9}" class="at-tick"/>
        </g>`)
    }))
    return `<div class="at-cabinet">
      <svg aria-hidden="true" focusable="false">
        ${wires(180,144,`<path class="at-board" d="M9 4h52v137H9l-5-6V9Z M9 4v137"/>${paths.join('')}${papers.join('')}`)}
        ${groups.map((g,i)=>`<circle class="at-${kind[i]}" cx="${percent(169,180)}" cy="${percent(ends[i],144)}" r="${g.length?5:2}"/>`).join('')}
      </svg>
      <div class="at-key">${['开场常驻','搜索补入','仍未展开'].map((label,i)=>`<div class="at-${kind[i]}">
        <span>${label}</span><strong>${groups[i].length}</strong>
        <small>${groups[i].length>3?'含 '+tags(groups[i].slice(0,2))+' 等':tags(groups[i])}</small></div>`).join('')}
      </div></div>`
  }
  function shelfArt(s){
    const d=discovery(s)
    const captionText=`${d.catalog.length} 项业务工具已登记`
    return `${caption(captionText,`模型已见 ${d.pinned.length+d.found.length} 项`)}
      ${cabinet(d)}
      <div class="at-bill"><div><span>全量</span><b>${pretty(d.total)}</b></div>
        <div><span>本次开场</span><b>${pretty(d.initial)}</b></div>
        <div><span>补入后</span><b>${pretty(d.initial+d.growth)}</b></div></div>
      <p class="at-tally">${d.missing.length?'尚未找齐，不能报节省':d.delta===0?'与全量相同':`比全量${d.delta>0?'多':'少'} ${pretty(Math.abs(d.delta))} 个字符`} · ${d.keywords.length?'搜索 1 次':'未搜索'}</p>`
  }
  function shelfResponse(s){
    const d=discovery(s)
    return `<div class="at-find">
      ${rows([
        ['明细定义',`<code>${d.catalog[2].def.name}</code> · ${d.catalog[2].def.description}`],
        ['这次检索',d.keywords.length?`<code>${escapeText(d.keywords.join(' | '))}</code> → ${tags(d.found)}`:'没有发出搜索请求']
      ])}
      <p class="at-verdict" data-at-discovery="${d.missing.length?'blocked':'ready'}">${discoveryNote(d)}</p>
      <small class="at-size-note">${pretty(d.initial)} 开场 + ${pretty(d.growth)} 补入 = ${pretty(d.initial+d.growth)} 字符。${d.fee?'开场已计入 '+d.fee+' 字符的搜索入口。':'没有搜索入口。'}</small>
    </div>
    ${fold('definitions','逐项核对定义与字符数',`<p class="ft-note">按每项压紧的 JSON 字符数相加。只计本例中的定义正文和搜索入口，省略外层数组、配置标志和请求本身。未计算 Token、费用或等待时间。</p>
      ${d.catalog.map(t=>`<div class="at-tool-row"><span>${t.label} · ${t.pinned?'常驻':d.found.includes(t)?'补入':'未展开'}</span><code>${t.def.name}</code><b>${t.cost}</b></div>`).join('')}
      ${d.fee?`<div class="at-tool-row"><span>入口 · 常驻</span><code>find_tools</code><b>${d.fee}</b></div>`:''}
      <p class="ft-note">明细定义展开如下。排版空白不计入上表。</p>${code(d.catalog[2].def)}`)}`
  }
  function shelfControls(s){
    return `<div class="at-controls">
      <div class="ft-actions">${pick('library',['全公司 12 项','仅差旅 3 项'],+s.small)}${reset('clearShelf','重置目录')}</div>
      <p class="at-label">勾选常驻项，其余按需搜索</p>
      <div class="at-pins">${['成员','额度','明细','其余 9 项'].slice(0,s.small?3:4).map((label,i)=>`<label><input type="checkbox" data-at-input="pin-${i}"${s.pins[i]?' checked':''}>${label}</label>`).join('')}</div>
      <div class="at-naming"><label>明细的名称与说明
        <select data-at-input="naming">${['原名 get_expenses','旧名 query_7','旧名，说明补 expenses'].map((v,i)=>`<option value="${i}"${s.naming===i?' selected':''}>${v}</option>`).join('')}</select></label>
        <label>搜明细用什么词？<input data-at-input="query" type="text" spellcheck="false" autocomplete="off" maxlength="48" value="${escapeText(s.query)}"${s.pins[2]?' disabled':''}></label></div>
      ${s.pins[2]?'<small>明细已常驻。这次不会为它搜索。</small>':''}
    </div>`
  }
  function intro(s){
    return `<section id="experiment"><h2>搜到了报销制度，能算出谁超支吗？</h2>
      <div class="sr-only" role="status" aria-atomic="true" data-at-live></div>
      <p class="ft-intro">财务要一张名单。工程部第三季度，谁的差旅支出超过了自己的职级额度？你接手的助手能查全公司的资料，可它得先找到三样东西。谁在团队里，每档能花多少，每个人又花了多少。</p>
      <p>先把明细工具改回含糊的旧名 <code>query_7</code>。看还剩下哪一种“报销”工具。能不改名字把明细找回来吗？</p>
      <figure>
        <div class="at-shelf">
          ${panel('shelfArt',shelfArt(s))}
          ${panel('shelfControls',shelfControls(s))}
          ${panel('shelfResponse',shelfResponse(s))}
        </div>
        <figcaption>本站缩小的工具库。每张纸代表一项业务定义。把尚缺的关键词并为一次搜索，名称或说明包含任一词就取回引用，并展开对应定义。忽略大小写。这是便于复核的检索规则，计量单位是样例 JSON 字符。</figcaption>
      </figure>
      <h3>开场少给一点，要留一条找回来的路</h3>
      <p>2025 年 11 月，Anthropic 用五个 MCP 服务算了一笔账。GitHub、Slack、Sentry、Grafana 和 Splunk 合计 58 个工具，光定义就约 55,000 Token。更早暴露的问题还可能是选错对象，例如把给一个人的通知发到整个频道。</p>
      <p>当时的 Beta 功能 <strong>Tool Search Tool</strong> 让应用仍向 API 交齐工具。标了 <code>defer_loading: true</code> 的定义先留在模型视野外。模型按需要求搜索，命中的引用才展开。系统提示和少数核心定义由此可以稳定地留在可缓存前缀里。工具能否搜到、是否允许使用，仍要分别查证。</p>
      <p>试一次反向操作。只接差旅三项，再把三项全选为常驻。这一单每项都得用，按需加载能留下多少闲置定义？原文建议先常驻最常用的三到五项，并把十项以上或定义超过一万 Token 列为值得尝试搜索的情形。实际还要看使用频率和漏查代价。</p>
      ${fold('retrieval-evidence','大工具库里，找得更准了吗？',`<p>原文报告，开启搜索后，大工具库 MCP 内部评测的准确率在 Opus 4 上从 49% 升到 74%，在 Opus 4.5 上从 79.5% 升到 88.1%。文中没有给样本量，也没有把选错工具和漏掉目标的次数分开。换到自己的库，要把“搜出了一项”和“搜齐了所需项”分别记录。</p>`)}
      <p class="ft-source">${here('s2','原文机制与当时的接口')} · ${src('Anth-07/s2','另一条路，按需读 MCP 工具文件')}。上面的简化匹配只演示名字与说明的作用，原文还列出正则、BM25 与自定义检索。</p>
    </section>`
  }

  // Same mock Q3 data for both routes. A missing reply never contributes a zero.
  const limits={L1:1000,L2:1600}
  const people=[
    {id:'A',name:'林岚',level:'L2',items:[['A7','机票',900],['A8','住宿',750]]},
    {id:'B',name:'乔白',level:'L1',items:[['B3','车票',640],['B4','住宿',360]]},
    {id:'C',name:'陈夏',level:'L1',items:[['C1','车票',430],['C2','住宿',800]]}
  ]
  const levels=[...new Set(people.map(m=>m.level))].sort()
  function account(m){
    const spent=m.items.reduce((v,x)=>v+x[2],0)
    return {name:m.name,spent,limit:limits[m.level]}
  }
  const asItems=m=>m.items.map(([id,kind,amount])=>({id,owner:m.name,kind,amount}))
  const team=people.map(({id,name,level})=>({id,name,level}))
  const steps=[
    ['问成员','等成员表','交回成员表'],
    ['问成员','脚本恢复，分出职级','查两档额度'],
    ['查额度','等额度表','交回两档额度'],
    ['查额度','脚本恢复，建额度表','逐人查明细'],
    ['查明细','等三份明细','交回前两人'],
    ['查明细','还差陈夏一份','交回陈夏明细'],
    ['查明细','收到超时记录','只重查陈夏'],
    ['查明细','补查，等新回单','交回补查结果'],
    ['查明细','脚本恢复，核算总额','把结果交给模型'],
    ['交结果','Claude 解读结果','']
  ]
  const calledByCode='code_execution_20250825'
  const parentId='srvtoolu_q3'
  // Project only the calls made by this point in the replay. There is no
  // separate protocol history to become stale on back, reset or a renamed tool.
  function scriptCalls(t,catalog){
    const n=t.step,calls=[]
    const add=(key,label,tool,input,value,person)=>{
      const request={type:'tool_use',id:'toolu_'+key,name:catalog[tool].def.name,input,
        caller:{type:calledByCode,tool_id:parentId}}
      calls.push({label,request,value,person})
    }
    add('team','工程部成员',0,{department:'engineering'},n>=1?team:null)
    if(n>=2)for(const level of levels){
      add(level,level+' 额度',1,{level},n>=3?{travel_limit:limits[level]}:null)
    }
    if(n>=4)for(const p of people){
      const input={user_id:p.id,quarter:'Q3'}
      const last=p.id==='C'
      const timeout=last&&(n===6||t.missing||t.retried)
      const returned=last?n>=8:n>=5
      add(p.id,p.name+'明细',2,input,timeout?{status:'timeout'}:returned?asItems(p):null,p)
      if(last&&t.retried)add('C_retry',p.name+'补查',2,input,n>=8?asItems(p):null,p)
    }
    return calls
  }
  function traceData(t,catalog){
    const n=t.step,calls=scriptCalls(t,catalog)
    const pending=calls.find(c=>c.value===null)
    const subId=(pending||calls.at(-1)).request.id
    const received=calls.filter(c=>c.person&&Array.isArray(c.value)).map(c=>c.person)
    const hasAll=received.length===people.length
    const bills=received.flatMap(asItems)
    const list=received.map(account).filter(r=>r.spent>r.limit)
    const output={exceeded:list}
    if(t.missing)output.unchecked=['陈夏']
    if(t.scope===1&&hasAll)output.receipts=asItems(people[2])
    if(t.scope===2)output.receipts=bills
    const count=output.receipts?.length||0,done=n===9
    const scripted=calls.length
    // On entry to a parallel batch the ordinary path has asked only the first question.
    const ordinary=n===2?2:n===4?2+levels.length:scripted
    const name=catalog[2].def.name
    const stage=n<2?0:n<4?1:done?3:2
    return {n,stage,waiting:!!pending,done,hasAll,received,bills,list,output,count,ordinary,scripted,name,calls,subId}
  }
  function traceLine(d,t,script){
    const kind=script?'at-scripted':'at-ordinary'
    const x=script?250:350
    const isFinal=script&&d.done
    const dir=d.waiting?-1:1
    const end=isFinal?350:d.waiting?50:x
    const start=d.waiting?x:50
    const line=isFinal?'M250 8H150Q144 8 144 14V22Q144 28 150 28H350':`M${start} 18H${end}`
    const y=isFinal?28:18
    const rails=[50,150,250,350].map(x=>`<path class="at-rail" d="M${x} 0v36"/>`).join('')
    const dot=(x,y,r)=>`<circle cx="${percent(x,400)}" cy="${percent(y,36)}" r="${r}"/>`
    const mark=(x,y,cls,path)=>`<svg x="${percent(x,400)}" y="${percent(y,36)}" width="12" height="12" overflow="visible" aria-hidden="true" focusable="false"><path class="${cls}" d="${path}"/></svg>`
    const route=d.done?(script?'脚本经 API 交给模型':'模型整理已收到的结果'):d.waiting?`${script?'脚本暂停':'模型请求'}，经 API 等宿主返回`:`宿主经 API 交给${script?'脚本':'模型'}`
    const count=script?d.scripted:d.ordinary
    const reading=script?d.done?`读到 ${d.list.length} 人汇总、${d.count} 张票据${t.missing?'和待核标记':''}`:'尚未读到业务结果':d.n===0?'尚未读到业务结果':`已读成员${d.n>=3?'、额度':''}${d.n>=5?`和 ${d.bills.length} 张票据`:''}`
    return `<div class="at-route ${kind}">
      <div class="at-route-cap"><b>${script?'程序化调用':'普通逐次调用'}</b><span>已发 ${count} 次业务请求</span></div>
      <svg aria-hidden="true" focusable="false">
        ${wires(400,36,rails+(d.done&&!script?'':`<path class="at-route-line" d="${line}"/>`))}
        ${d.done&&!script?dot(350,18,6):
          dot(isFinal?250:start,isFinal?8:18,4)+dot(150,y,3.5)+mark(end,y,'at-direction',`M0 0l${-10*dir} -5v10Z`)}
        ${script&&!d.done?mark(350,18,'at-paused','M-4 -6v12m8-12v12'):''}
      </svg>
      <div class="at-route-msg"><span>${route}</span><span>模型${reading}</span></div>
    </div>`
  }
  function traceLedger(d,t){
    const notes=[]
    if(d.n===0)notes.push(['等回单','get_team_members · 工程部'])
    if(d.n>=1)notes.push(['成员',team.map(m=>`${m.name} ${m.level}`).join('　')])
    if(d.n===2)notes.push(['等回单',`按职级去重，查 ${join(levels)}`])
    if(d.n>=3)notes.push(['额度',levels.map(level=>level+' '+pretty(limits[level])+' 元').join('　')])
    if(d.n===4)notes.push(['等回单',`${d.name} · 每人一份 Q3 明细`])
    for(const p of d.received){
      const a=account(p),done=d.n>=8
      notes.push([p.name,`<div class="at-items">${p.items.map(([id,kind,cost])=>`<span><code>${id}</code> ${kind} ${cost}</span>`).join(' + ')}</div>${done?`<b class="at-math">${pretty(a.spent)} ${a.spent>a.limit?'&gt;':'='} ${pretty(a.limit)} · ${a.spent>a.limit?'超 '+(a.spent-a.limit)+' 元':'刚好用完'}</b>`:''}`])
    }
    if(d.n>=5&&!d.hasAll)notes.push(['陈夏',d.n===5?'第 3 份回单未到':d.n===7?'只补查这一人':'超时，待核。没有金额结论'])
    return rows(notes,'at-ledger')
  }
  function traceMessage(d,t){
    if(t.wrong)return `宿主核对失败。${parentId} 标明脚本归属，回单要对应子请求 ${d.subId}。这份数据暂不入账，脚本仍在等。`
    return [
      '两条路都向宿主要成员表。普通路线由 Claude 提出请求。另一条路上，Claude 已写好脚本，脚本第一次遇到业务工具就暂停了。',
      '三个人，只有两档职级。普通路线由模型读名单、决定下一步。程序化路线由脚本读名单、去重，模型还没读到一个人名。',
      '普通路线先发 L1，收回后再发 L2。脚本可以一起发出两个只读请求。下一步把这一批的返回合在一帧看。',
      '两档上限都拿到了。两条路线的查表依据相同，接下来每个人只要读自己的账。',
      '普通路线先查林岚，再依次查乔白和陈夏。脚本已并行请求三份，等宿主逐项执行。先让前两份回到各自的调用者。',
      '对照下面的子请求，选一个编号交回陈夏的明细。也可以看一看，这笔查询超时会怎样。',
      '前两份可保留。本站给第三个请求返回可识别的超时记录。可以仅补查陈夏，或交一张明确写着缺谁的临时报表。',
      '只重试了陈夏的只读查询，换了子请求号。脚本的归属号没变，不重跑已收齐的两份。',
      '两条路线都按总额严格大于额度筛选。乔白刚好用完，不应入选。此刻脚本已算完，模型还没看到脚本的结果。',
      t.missing?'只能交临时报表。林岚已知超支，陈夏待核。退回超时那一步，再补查陈夏。':'两条路线算出同一张名单。普通路线让模型读过所有票据，程序化路线让脚本决定最后交给模型哪些字段。'
    ][d.n]
  }
  function callRow(id,label,status,body){
    return `<details class="at-call" data-at-fold="call-${id}">
      <summary><b>${label}</b> <code>${id}</code> <span>${status}</span></summary>
      ${body}
    </details>`
  }
  function protocol(d,t){
    const history=d.calls.map(({request,value,label})=>{
      const id=request.id
      const refused=t.wrong&&id===d.subId
      const status=refused?'错号，待回':value===null?'待回':value.status==='timeout'?'超时':'已回'
      const note=refused?`填入的 ${parentId} 是脚本号。宿主已拦下这张回单，脚本仍在等 ${id}。`:
        value===null?'宿主尚未交回结果。':value.status==='timeout'?'超时记录已交回，金额仍未知。':
        '这一步，回单交给脚本，Claude 仍在等待。'
      const response=value===null?'':code({type:'tool_result',tool_use_id:id,content:JSON.stringify(value)})
      return callRow(id,label,status,`<div class="at-pair">
        <div><b>脚本发出请求</b>${code(request)}</div>
        <div><b>宿主交回结果</b>${response}<p class="ft-note">${note}</p></div>
      </div>`)
    }).join('')
    const result=d.done?callRow(parentId,'脚本输出','已交给模型',
      `<p class="ft-note">最后一笔用脚本号。本例只把 stdout 中的内容交给模型。</p>${code({type:'code_execution_tool_result',tool_use_id:parentId,content:{stdout:JSON.stringify(d.output)}})}`):''
    return fold('protocol',`核对脚本发出的 ${d.scripted} 笔请求与回单`,`
      <p class="ft-note">本站模拟，按发出顺序排列。每笔请求的 <code>caller.tool_id</code> 都指向同一个脚本 <code>${parentId}</code>。展开任一笔，核对请求的 <code>id</code> 和回单上的 <code>tool_use_id</code>。</p>
      ${t.retried?'<p class="at-slip">陈夏的两次查询参数相同。补查用了新编号，原请求仍记为超时。</p>':''}
      ${history}${result}`)
  }
  function outputPanel(d,t){
    // A person may be known to the script without being identified in stdout.
    const mine=(d.output.receipts||[]).filter(r=>r.owner==='陈夏').sort((a,b)=>b.amount-a.amount)
    const good=mine.length===2&&!t.missing
    const answer=t.missing?'陈夏的回单尚缺。加大输出范围也不能变出她的票据。':good?
      `先按票主筛出陈夏的两张票。${mine[0].id} 是${mine[0].kind} ${mine[0].amount} 元，比 ${mine[1].id} 的${mine[1].kind}多 ${mine[0].amount-mine[1].amount} 元。`+(t.scope===2?'但连乔白的票据也进了模型，追问只涉及陈夏。':'只带回陈夏的两张票，已足够比较。'):
      '汇总写着陈夏花了 1,230 元，没有票号和分项。只看这份结果，无法知道哪笔更大。'
    return `<div class="at-output">
      ${caption('脚本交给 Claude 的 stdout',`${d.count} 张明细票据`)}
      <p><b>财务追问</b>　陈夏哪一笔更贵？请给出票号。</p>
      <div class="ft-actions">${pick('scope',['只报结论','附陈夏票据','附全部票据'],t.scope)}</div>
      <p class="at-verdict" data-at-known="${good}">${answer}</p>
      ${rows([['超支者',join(d.list.map(p=>p.name))],['票号',d.count?join(d.output.receipts.map(r=>r.id)):'未附'],...(t.missing?[['待核','陈夏']]:[])])}
      ${fold('stdout','查看脚本输出的 JSON',code(d.output))}
      <p class="ft-note">这里从同一份留存数据重算输出，比较不同的打印方案。普通路线已读到 ${d.bills.length} 张票。真实脚本若已结束且无留存，追问可能需要重新查取。</p>
    </div>`
  }
  function traceGuide(d){
    return d.missing.length?{
      lead:`当前还缺${tags(d.missing)}工具，两条路线都要等它就绪。`,
      legend:'这里的 0 次只指本轮业务请求，不包括上节的工具搜索。补齐明细工具后，从成员表开始。'
    }:{
      lead:'成员、额度和明细工具都已就绪。沿两条路线，跟着同一笔钱走。',
      legend:'本地推演，金额单位为元。沿箭头看当前传递，双竖线表示模型未参与这次中间传递。按业务进度对齐，同批的多次请求可合看。图中只数发出的业务请求，搜索、模型采样和代码执行另计。更改上节目录会重置回放。'
    }
  }
  function tracePanel(s,discoveryResult=discovery(s.shelf)){
    if(discoveryResult.missing.length)return `<div class="at-stop">${caption('本轮差旅任务未启动','业务请求 0 次')}
      <p>登记册里有明细工具，Claude 还没拿到它的定义。写脚本也补不出看不到的接口。</p>
      <div class="ft-actions">${primary('pinExpense','让明细常驻，重新开始')}${here('experiment','回目录改检索词')}</div></div>`
    const t=s.trace,d=traceData(t,discoveryResult.catalog),stage=steps[t.step]
    const pairId=d.n===5||d.n===7
    return `<div class="at-trace">
      <ol class="at-progress">${['成员','额度','明细','结论'].map((l,i)=>`<li${i===d.stage?' aria-current="step"':''}>${l}</li>`).join('')}</ol>
      ${caption(stage[1],d.done?'最终输出':`脚本号 ${parentId}`)}
      <div class="at-flow">
        <div class="at-actors"><span>业务宿主</span><span>API</span><span>脚本</span><span>Claude</span></div>
        ${traceLine(d,t,false)}${traceLine(d,t,true)}
      </div>
      ${pairId?`<p class="at-label">宿主收到 <code>id = ${d.subId}</code>，<code>caller.tool_id = ${parentId}</code>。交回明细时，<code>tool_use_id</code> 该填哪个？</p>`:''}
      <div class="at-main-keys ft-actions">
        ${btn('back','上一步',null,'',!s.history.length)}
        ${pairId?btn('misfile',parentId)+btn('forward',d.subId):d.done?'':primary('forward',stage[2])}
        ${d.n<5?btn('jump','直达最后一份回单'):''}
        ${d.n===5?btn('timeout','让陈夏超时'):''}
        ${d.n===6?btn('partial','列为待核后汇总'):''}
        ${reset('clearTrace','重演')}
      </div>
      <p class="at-verdict" data-at-step="${t.step}">${traceMessage(d,t)}</p>
      ${!d.done&&d.n>=5&&!d.waiting?`<p class="at-slip">最近一份 <code>tool_use_id = ${d.subId}</code></p>`:''}
      ${d.done?outputPanel(d,t):''}
      <p class="at-label">宿主核对记录 · 金额为元</p>
      ${traceLedger(d,t)}
      ${protocol(d,t)}
    </div>`
  }
  function traceSection(s){
    const d=discovery(s.shelf),guide=traceGuide(d)
    return `<section id="tools-return"><h2>谁在等最后一张回单？</h2>
      <p><span data-at-lead>${guide.lead}</span>原文举了二十个人的例子，这里缩成三人、两档额度。两条路用同一份底账，同样要查成员、查额度、逐人查明细。你来扮演负责执行工具的应用，简称宿主。</p>
      <p>在普通路线里，Claude 逐项读结果，决定接着问什么。在<strong>程序化工具调用</strong>（PTC）里，Claude 先写一段 Python。它在隔离环境中运行，遇到业务调用就暂停。宿主执行后把结果交回 API，接着工作的是脚本。等打印出要交付的内容，才轮到 Claude 解读。</p>
      <figure>
        <div class="ft-plate at-play">${panel('trace',tracePanel(s,d))}</div>
        <figcaption data-at-legend>${guide.legend}</figcaption>
      </figure>
      <h3>一本账里有两个编号</h3>
      <p>走程序化路线时，应用加入 <code>code_execution</code>，在业务工具的 <code>allowed_callers</code> 里明确允许对应代码环境。Claude 发起的 <code>server_tool_use</code> 给这段脚本一个编号。子调用的 <code>caller.tool_id</code> 指回这个编号，子调用本身还有自己的 <code>id</code>。把回单配给具体请求，才知道该续哪一笔。</p>
      <p>最后一次 <code>code_execution_tool_result</code> 才对应脚本号。<strong>中间数据没进模型，仍然经过宿主和运行环境。</strong>给脚本开放接口之前，要说明返回的字段、类型和单位，逐次核对授权，并让一次失败能独立报告。把失败当空列表，脚本就可能把超支者悄悄删掉。</p>
      <p>如果财务只问一张票的金额，直接查一次就够了。若每条报销理由都需要模型结合上下文判断，只交金额也会漏掉依据。先想清楚能否用明确规则筛选，再决定是否值得多写、运行一段代码。</p>
      <p class="ft-source">${show(3,'查原图的暂停与恢复')}　${here('s2','核对 Beta 调用示例')}。本例用超时标记保住其他回单，错号由宿主在发送前拦下。原文只演示成功时序，未承诺部分失败的处理方式。</p>
    </section>`
  }

  // The examples are displayed, serialized and applied independently. Applying one copies
  // its pattern only. Values (including all contact details) come from the local case.
  const patterns=['生产故障','功能需求','内部文档']
  const sampleCases=[
    ['Login page returns 500','12345','Jane Smith','2024-11-06'],
    ['Add dark mode support','67890','Alex Chen','2024-11-07'],
    ['Update API documentation','42010','Ray Zhou','2024-11-08']
  ]
  const deskCases=[
    ['付款页无法打开','20481','孙宁','2025-10-08'],
    ['增加月度导出','50211','陈茵','2025-10-09'],
    ['修订内部手册','90132','陈然','2025-10-10']
  ]
  function compose([title,id,name,date],pattern,hours=4){
    const contact={email:`u${id}@example.test`,phone:`+1-555-${id.slice(1)}`}
    switch(pattern){
      case 0:return {title,priority:'critical',labels:['bug','production'],
        reporter:{id:'USR-'+id,name,contact},due_date:date,
        escalation:{level:2,notify_manager:true,sla_hours:hours}}
      case 1:return {title,labels:['feature-request'],reporter:{id:'USR-'+id,name}}
      case 2:return {title}
      default:return {title,priority:'critical',labels:['bug','production'],
        reporter:{id,name},due_date:'Oct 8, 2025',escalation:{level:1,notify_manager:false,sla_hours:24}}
    }
  }
  const samples=sampleCases.map((row,i)=>compose(row,i))
  // The excerpt's fields are all optional except title. No format, pattern or
  // conditional constraint ties these fields together in this particular schema.
  function schemaAccepts(o){
    const str=v=>typeof v==='string',obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
    const optional=(v,p)=>v===undefined||p(v)
    return obj(o)&&str(o.title)&&optional(o.priority,v=>['low','medium','high','critical'].includes(v))&&
      optional(o.labels,v=>Array.isArray(v)&&v.every(str))&&optional(o.due_date,str)&&
      optional(o.reporter,r=>obj(r)&&optional(r.id,str)&&optional(r.name,str)&&
        optional(r.contact,c=>obj(c)&&optional(c.email,str)&&optional(c.phone,str)))&&
      optional(o.escalation,e=>obj(e)&&optional(e.level,Number.isInteger)&&
        optional(e.notify_manager,v=>typeof v==='boolean')&&optional(e.sla_hours,Number.isInteger))
  }
  const shownFields=[
    ['优先级',o=>o.priority],['标签',o=>o.labels?.join(' · ')],
    ['报告人',o=>o.reporter&&`${o.reporter.name} · ${o.reporter.id}`],
    ['联系方式',o=>o.reporter?.contact&&'邮箱与电话'],['到期日',o=>o.due_date],
    ['升级规则',o=>o.escalation&&`${o.escalation.level} 级，${o.escalation.notify_manager?'通知':'不通知'}经理，${o.escalation.sla_hours} 小时`]
  ]
  function ticket(s){
    const row=deskCases[s.kind]
    const expected=compose(row,s.kind,s.urgent?2:4)
    const draft=compose(row,s.template<0&&s.kind!==0?2:s.template)
    if(s.override&&draft.escalation)draft.escalation.sla_hours=s.override
    const checks=shownFields.map(([label,read])=>({label,current:read(draft),wanted:read(expected)}))
    const problems=checks.filter(r=>r.current!==r.wanted)
    const included=samples.filter((o,i)=>s.samples[i])
    // Count the comma required to append this property to a non-empty object.
    const extra=included.length?size({input_examples:included})-1:0
    return {draft,expected,checks,problems,included,extra,valid:schemaAccepts(draft)}
  }
  function ticketNote(s,t){
    if(!t.problems.length){
      const right=['紧急故障要能找到人，并让值班经理及时接手。','保留报告人和需求标签即可，没有向经理发出通知的理由。','只留下标题就足够了。'][s.kind]
      return `${right}${s.template>=0&&!s.samples[s.template]?' 移除示例只缩短定义，已经写好的草稿仍在。':''}`
    }
    if(s.kind===0&&s.template===0)return `时限填的是整数，符合 Schema。但本次值班要求 ${t.expected.escalation.sla_hours} 小时，草稿里是 ${t.draft.escalation.sla_hours} 小时。`
    if(s.kind!==0&&s.template===0)return '这份完整例多带了联系人，还要求通知经理。当前工单既不用升级，也不用抄送私人联系方式。'
    if(s.kind===2)return '这是一项内部文档改动。多带报告人和功能需求标签，会把它送到不同的处理队列。'
    if(s.kind===1)return '需求要能回访。草稿只有标题，缺报告人与需求标签。'
    return s.template===-1?'日期与 ID 都是字符串，仍然可能用错格式。再查一下联系人、升级级别和时限。':'紧急故障的联系人和升级路径还不完整，应当核对完整例。'
  }
  function deskPanel(s){
    const t=ticket(s)
    return `<div class="at-desk">
      ${caption('收到的需求',deskCases[s.kind][0])}
      <div class="ft-actions">${pick('case',patterns,s.kind)}</div>
      <p>${['生产环境付款页报错。孙宁可接听回电，故障需立即升级。','陈茵想按月导出。请留下回访对象，无需紧急处理。','团队内部手册漏了说明，只记一条待办。'][s.kind]}</p>
      <div class="at-example-list">
        ${caption('放进工具定义的示例',`新增 ${pretty(t.extra)} 个字符`)}
        ${samples.map((o,i)=>`<div class="at-example">
          <label><input type="checkbox" data-at-input="example-${i}"${s.samples[i]?' checked':''}>${['完整','部分','极简'][i]}例</label>
          <span>${o.title}</span>
          ${btn('apply-'+i,`照此重填<span class="sr-only">，使用${patterns[i]}例</span>`,null,'',!s.samples[i])}
        </div>`).join('')}
        <p class="ft-note">先勾选，再选一条照着填。只带入字段格式和组合，人物与标题沿用新需求。</p>
        ${fold('sample-json','看示例内容与计数方法',`<p class="ft-note">按原文三种结构改写的虚构数据。将非空 <code>input_examples</code> 追加到工具定义，新增量含分隔逗号与字段名，按压紧的 JSON 计字符。没有示例就不加这个字段。</p>${code(t.included.length?{input_examples:t.included}:{})}`)}
      </div>
      ${caption('草稿 · '+deskCases[s.kind][0],s.template<0?'起始草稿':'按'+patterns[s.template]+'例重填'+(s.override?'后手改':''))}
      <div class="at-fields">${t.checks.map(({label,current,wanted})=>`<div>
        <span>${label}</span><div>${current||'未填'}${wanted!==current?`<small>本单应${wanted?'填 '+wanted:'省略'}</small>`:''}</div>
      </div>`).join('')}</div>
      <div class="at-check" data-at-conflicts="${t.problems.length}"><span>原 Schema · ${t.valid?'通过':'不通过'}</span><b>业务约定 · ${t.problems.length?t.problems.length+' 处需改':'通过'}</b></div>
      <p class="at-verdict">${ticketNote(s,t)}</p>
      ${s.kind===0?`<div class="at-contract"><label><input type="checkbox" data-at-input="urgent"${s.urgent?' checked':''}>改值班规则，紧急单限 2 小时处理</label>
        ${t.draft.escalation?`<label>手改草稿时限
          <select data-at-input="hours">${[2,4,24].map(h=>`<option value="${h}"${t.draft.escalation.sla_hours===h?' selected':''}>${h} 小时</option>`).join('')}</select>
        </label>`:''}</div>`:''}
      ${fold('draft-json','查当前草稿的 JSON',code(t.draft))}
      <div class="ft-actions">${reset('clearDesk','重置工单与示例')}</div>
    </div>`
  }
  function sideEffect(s){
    const lost=s.send==='draft'
    return `<div class="at-write">
      ${caption('另案 · 申请 R8 已获批',lost?'首次回执超时':'已查服务端记录')}
      ${lost?`<p>第一次请求已经送出，回执栏却空着。这个接口每调用一次都会新建工单。授权只覆盖一单，你让宿主怎么做？</p>
        <div class="ft-actions">${btn('lookup','按申请号查记录')}${btn('repeat','原样再发一次')}</div>`:
        `${rows([['第一次写入','R8 → T7 · 已建单，回执丢失'],['接下来',s.send==='read'?'查回 T7 · 没有新建':'R8 → T8 · 又建了一单']])}
         <p class="at-verdict">${s.send==='read'?'1 张工单。回填 T7 即可。若服务端也无法查明，先保留未知状态。':'2 张工单。两次参数都准确，服务端却没有去重。此时要核对多出的 T8，不能继续自动提交。'}</p>
         ${reset('clearWrite','重演丢回执')}`}
    </div>`
  }
  function deskSection(s){
    return `<section id="tools-ticket"><h2>一张合法的工单，怎么惊动了经理？</h2>
      <p>换到原文的另一个例子。<code>create_ticket</code> 的 JSON Schema 只强制填写标题，日期和报告人 ID 都接受字符串，升级规则里可以给整数时限。于是，一份完全合规的输入，可能既找不到正确的人，又把处理时间放宽到一天。</p>
      <p>试着给生产故障附一条完整例，照它重填。再换到功能需求，仍按完整例填一遍。<strong>哪个字段会让经理收到一条多余的通知？</strong></p>
      <figure>
        <div class="ft-plate">${panel('desk',deskPanel(s))}</div>
        <figcaption>教学工单。按原文示例提炼本地业务约定，另加时限变化。勾选只增加定义内容，按例重填才会改草稿。这里展示可复查的填法，没有运行模型，也没有向任何人发通知。</figcaption>
      </figure>
      <p><strong>Tool Use Examples</strong> 可以把最小、部分和完整写法并列在 <code>input_examples</code> 中。完整例教人怎样同时填好两层对象，极简例则告诉人哪些信息可以完全不带。每添一例都要为它留位置。原文建议歧义明显时精选一到五例。</p>
      <p>能用 Schema 约束的格式就直接约束，例如用模式限定 ID。需要查当日值班规则的事仍由业务端核对。示例只描述见过的做法，连“只准创建一张工单”也保证不了。</p>
      ${panel('write',sideEffect(s))}
      <p class="ft-source">上面的丢回执是本站的反例。原文在 Best practices 中建议优先开放相互独立、可安全重试的操作。代码能否调用、宿主是否放行、业务端能否去重各有依据。${here('s5','回看工程实施要点')}</p>
    </section>`
  }

  // Values transcribed separately from the two stacks in raw/anthropic/assets/06-02.webp.
  const windowSize=200000
  const stacks=[
    {name:'全量',base:3000+2000+200,tools:72000},
    {name:'按需',base:3000+2000+200,tools:500+3000}
  ]
  function basis(i){
    const bars=stacks.map(s=>({...s,used:s.base+s.tools,free:windowSize-s.base-s.tools}))
    const [a,b]=bars,diff=a.used-b.used
    const denom=[a.used,a.tools,windowSize][i],num=i===2?b.free:diff
    const unit=i===2?'余量占比':'降幅'
    const result=(num/denom*100).toFixed(i===2?2:1)
    const chart=bars.map(r=>`<div>
      <div class="at-counters"><b>${r.name}</b><span>占用 ${pretty(r.used)}</span><span>可用 ${pretty(r.free)}</span></div>
      <div class="at-bar" aria-hidden="true">${['base','tools','free'].map(k=>`<span class="at-bar-${k}" style="width:${r[k]/windowSize*100}%"></span>`).join('')}</div>
    </div>`).join('')
    const reason=[
      '少占的 68,500 除以原来已用的 77,200。分母包括两行共有的 5,200。',
      '扣掉两行共有的 5,200，比较 72,000 与 3,500。后者已算入搜索入口。',
      '只看按需一行。用还能装多少除以整个窗口。这个百分比不表示少花了多少钱。'
    ][i]
    return `${caption('原图复算','每行 200,000 Token')}
      <div class="at-plot" data-at-view="${i}">${chart}</div>
      <div class="at-legend"><span>其余占用</span><span>检索与 MCP</span><span>可用</span></div>
      <div class="ft-actions">${pick('denom',['总占用降幅','工具相关降幅','按需后余量'],i)}</div>
      <div class="at-equation"><span>${unit}　${pretty(num)} ÷ ${pretty(denom)}</span><b>${result}%</b></div>
      <p>${reason}</p>`
  }
  function figureSection(i){
    return `<section id="tools-figures"><h2>同样腾出 68,500，为什么能算出两个降幅？</h2>
      <p>回到 Anthropic 的图。全量时 MCP 定义占 72,000 Token。按需时，搜索入口占 500，找到的三到五项工具再占 3,000。两行其余部分都是 5,200。现在你来给“省了多少”挑一个分母。</p>
      <figure>
        <div class="at-measure">${panel('basis',basis(i))}</div>
        <figcaption>${show(2,'逐项对照原图')}　其余占用包括系统提示 3,000、另一组工具 2,000 和消息 200。原图两行把这组工具分别标成 Custom tools 和 System tools。这里按图中数值计算。</figcaption>
      </figure>
      <p>正文写节省 85%。它没有交代怎样从图里得到这个数。用总占用复算约为 88.7%，只比较 MCP 和搜索部分约为 95.1%。图上的 95.65% 又是按需后还能用的窗口比例。开头五个服务约 55,000 的清单，和这里 72,000 的图也是两个例子。</p>
      <h3>另两项测试换了问题</h3>
      <p>作者说，<strong>复杂研究任务</strong>采用 PTC 后，平均用量从 43,588 降到 27,297 Token，约少 37%。这是任务平均值。差旅例里先写明细有 50 KB 以上，后面举 200 KB 变 1 KB 的量级，不能拿它来复现这个平均值。</p>
      <p><strong>复杂参数处理</strong>测的是填对的比例。提供示例后，准确率从 72% 变成 90%，提高 18 个百分点。原文没有报告这两组测试的样本量、任务清单或模型版本。不能把一次窗口占用和另一批任务的均值连乘，更不能把准确率当作折扣。</p>
      <p class="ft-source">${show(1,'看看演示封面的两边')}　左右用的是 Sonnet 4.5 和 Opus 4.5，关卡也从第 2 关换到第 3 关。即便画面上有计费 Token，也无法单独归因。${here('s3','查看完整数字台账')}</p>
      <h3>晚一年的反例，值得换个量法</h3>
      <p>后来 Anthropic 在${src('Anth-22/s2','讨论合并子 Agent')}时提到，系统提示中超过三十到五十个工具定义后，选型往往变差。有意思的是，哪怕库很大，多出的那次搜索也值得单独量。</p>
      <p>MiniMax 用 M4 做了五轮对照。主套件 42 项中有 40 项可判分，合计 200 组配对。开启搜索后，平均每会话输入从 101.6 万降到 54.5 万 Token，请求数却从 13.3 增到 16.8，首次有效工具调用也从第 2.9 次推迟到第 3.9 次。</p>
      <p>同一报告的 Zulip Mobile 单题里，开启代码编排后，请求次数中位数从 134 降到 64，Agent 用时中位数却从 17.6 增到 19.5 分钟。每种模式只跑了三次。这个例子足以质疑“请求少就一定快”，无法预言你的任务也会慢。</p>
      <p>我会把高频短单和跨部门长单分开，固定模型、任务和权限，每次只改变一项设计。记录找到正确工具前的等待、漏查、回传量、参数退回和最终办成的比例。重试与失败也计入总成本。若小库的等待变长，或汇总丢掉了审查所需的依据，就撤回相应改动。</p>
      <p class="ft-source">对读<a href="#learn/2/3/sec-3-2">工程卷 §3.2</a> 时留意两处简写。该节的 85% 沿用 Anthropic 正文的说法，按原图总占用复算约为 88.7%。该节提到的 162 个工具是 MiniMax 全库规模。报告附录 B.3 写明，40 项可判分任务中，36 项使用全库，另 4 项使用中等规模的工具库。</p>
      <p class="ft-source">${src('MiniMax/s3','核对 MiniMax 表 3 与图 11')}。本篇复读 2025-11-24 的 Beta 文章，示例中的接口名称沿用当时版本。</p>
    </section>`
  }

  // A fixed subtitle track. "address" is the reviewer's annotation for these
  // fictional lines. It never travels in the reader's projected packet.
  const cues=[
    {id:'A',start:8,end:11,from:'顾',to:'沈',text:'沈老师，车到了。',address:'沈老师'},
    {id:'B',start:11,end:15,from:'乔',to:'沈',text:'沈老师，您先走。',address:'沈老师'},
    {id:'C',start:16,end:20,from:'顾',to:'乔',text:'乔老师，明天见。',address:'乔老师'},
    {id:'D',start:18,end:22,from:'乔',to:'顾',text:'路上当心。',address:''},
    {id:'E',start:23,end:27,from:'顾',to:'沈',text:'沈老师，票拿好。',address:'沈老师'},
    {id:'F',start:28,end:32,from:'乔',to:'沈',text:'妈，你听我说。',address:'妈'}
  ]
  const caseLabels=['查时间冲突','审称谓变化']
  const payloadLabels=['只报所选句数','编号和时码','编号、对白与对象']
  // Select first, then project. Do not run a full-track collision query or
  // choose a pair on the reader's behalf, even when three or more are marked.
  function screenCut(s){
    const selected=cues.filter(c=>s.marked.includes(c.id))
    const records=s.output===1?selected.map(({id,start,end})=>({id,start,end})):
      s.output===2?selected.map(({id,from,to,text})=>({id,from,to,text})):[]
    return {selected,records}
  }
  function packet({selected,records}){
    if(!selected.length)return '尚未标出字幕，回件为空。'
    if(!records.length)return `共选 ${selected.length} 句`
    return records.map(r=>`<span data-at-cut="${r.id}">${r.id}　${r.text?`${r.from}对${r.to}　${r.text}`:`${r.start}–${r.end} 秒`}</span>`).join('')
  }
  function screenAdvice(s,cut){
    const {selected,records}=cut
    const n=selected.length
    if(n!==2){
      const reason=!n?'先从底片标出两句，再选要保留的字段。':
        n===1?`目前只标了 ${selected[0].id}。还缺一句，无法比较前后两段。`:
        `本次标了 ${n} 句。复核人只收一对，请再取消 ${n-2} 句，留下你判断最有力的证据。`
      return {ok:false,issues:[reason]}
    }
    const issues=[]
    let proof=''
    const [a,b]=records
    if(!a)issues.push('这份回件只有计数。两句分别是什么、凭什么选它们，复核人都看不到。')
    else if(s.case===0&&s.output===2)issues.push(`${a.id} 与 ${b.id} 留下了对白，却没有起止时码，校对员无法复算重叠区间。`)
    else if(s.case===1&&s.output===1)issues.push(`${a.id} 与 ${b.id} 只留下时码，看不到称谓，也不知道谁在对谁说话。`)
    else if(s.case===0){
      const from=Math.max(a.start,b.start),to=Math.min(a.end,b.end)
      if(from===to)issues.push(`${a.id} 在第 ${to} 秒结束，${b.id} 正好在这一秒开始。它们只相接，同时显示了 0 秒。`)
      else if(from>to)issues.push(`${a.id} 在第 ${to} 秒结束，${b.id} 从第 ${from} 秒开始。两句相隔 ${from-to} 秒，没有重叠。`)
      else proof=`${a.id} 与 ${b.id} 的起点取较晚的 ${from}，终点取较早的 ${to}。两句在第 ${from}–${to} 秒同时出现，共 ${to-from} 秒。代码比较区间即可，校对员凭编号和时码就能复算。`
    }else{
      const turns=`${a.id} 是${a.from}对${a.to}，${b.id} 是${b.from}对${b.to}。`
      const [before,after]=selected.map(r=>r.address)
      if(a.from!==b.from)issues.push(turns+'说话人变了，无法据此判断同一人改口。')
      else if(a.to!==b.to)issues.push(turns+'说话的对象变了，称谓不同也不能证明对同一人改口。')
      else if(before===after)issues.push(turns+`两次都称“${before}”，措辞变了，称谓没变。`)
      else proof=turns+`称谓从“${before}”变成“${after}”。保留对白和对象，才知道这两句值得复听。是否有意改口还得请导演判断。`
    }
    if(s.defer===null)issues.push('先决定这三项常用工具是每次都常驻还是用前再检索。')
    else if(s.defer)issues.push('三项每次都要用，拿齐后仍要装进全部定义，还多等一次检索。')
    return {issues,proof,ok:!issues.length}
  }
  function screenPanel(s){
    const cut=screenCut(s)
    const {issues,proof,ok}=s.submitted?screenAdvice(s,cut):{}
    const cueRows=cues.map(c=>`<button type="button" class="at-cue" data-at="cue-${c.id}" aria-pressed="${s.marked.includes(c.id)}">
        <b>${c.id}</b><span class="at-language">${c.from}对${c.to}　${c.text}</span>
        <span class="at-timing"><i aria-hidden="true" style="--at-start:${(c.start-8)/26*100}%;--at-span:${(c.end-c.start)/26*100}%"></i>${c.start}–${c.end} 秒</span>
      </button>`).join('')
    const compare=s.passed.map((r,i)=>r&&(i!==s.case||ok)?`<p>${caseLabels[i]} · ${r}</p>`:'').join('')
    return `<div class="at-screen">
      <div class="ft-actions">${pick('job',caseLabels,s.case)}</div>
      <p>${s.case===0?'找出有一段时间同时显示的一对字幕，让校对员能复算重叠了多久。':'导演要听同一角色对同一人改变称谓的地方。交给模型的材料要能说明为什么值得复听。'}</p>
      ${caption('本地底片 · 点选两句为证',`已选 ${s.marked.length} 句`)}
      <div class="at-cues">${cueRows}</div>
      <p class="at-label">三项工具怎样装入？</p>
      <div class="ft-actions">${pick('plan',['每次都常驻','用前再检索'],s.defer===null?-1:+s.defer)}</div>
      <p class="at-label">只从选中的字幕里，给 Claude 留下什么？</p>
      <div class="ft-actions">${pick('payload',payloadLabels,s.output)}</div>
      <div class="at-packet">${caption('本次回件预览',s.defer===null?'尚未选择装入方式':s.defer?'需额外搜索一次':'无需搜索')}<div>${packet(cut)}</div></div>
      <div class="ft-actions">${primary('review','检验交接')}${s.submitted&&ok?btn('switchJob','换一个审片要求'):''}${reset('clearScreen','重做两题')}</div>
      ${s.submitted?`<div class="at-verdict" data-at-verdict="${ok?'pass':'retry'}">${proof?`<p>${proof}</p>`:''}${issues.map(x=>`<p>${x}</p>`).join('')}</div>`:''}
      ${compare?`<div class="at-past">${caption('已通过的交接记录','留作对照')}${compare}</div>`:''}
      ${s.submitted&&ok&&s.passed.every(Boolean)?'<p class="at-verdict">同一份字幕，两次都保留了常用工具。改变的是需要判断的问题。能按区间精确筛选时留时码，涉及人物关系就要留下语境。两次都用不到提交影片的权限。</p>':''}
    </div>`
  }
  function screenSection(s){
    return `<section id="tools-screen"><h2>换到影展，交给模型哪两句话？</h2>
      <p>字幕组的三个只读工具分别取片单、字幕和角色表。定义短小，每次审片全会用到。请你替本地脚本做一次筛选，先在底片上挑出两句，再决定回传哪些字段。让复核人拿到够用的证据，少跑不必要的请求。做完一版，再让导演换个要求。</p>
      <div class="ft-plate">${panel('screen',screenPanel(s))}</div>
      <p class="ft-note">虚构短片片段，横条共用第 8 至 34 秒的时间轴。这里只试审片交接，不会改写字幕或提交影片。</p>
    </section>`
  }

  function render(){
    const s=start()
    return intro(s.shelf)+traceSection(s)+deskSection(s.desk)+figureSection(s.denom)+screenSection(s.screen)
  }
  function mount(host){
    const s=start()
    const find=selector=>host.querySelector(selector)
    const readout=find('[data-at-live]')
    // Update the smallest affected region. Text input, visible disclosures and
    // keyboard focus survive replay. No timer or listener outlives the page.
    function refresh(key,html,fallback=''){
      const region=find(`[data-at-panel="${key}"]`)
      const focused=host.ownerDocument.activeElement
      const active=region.contains(focused)?focused:null
      const attr=active?.hasAttribute('data-at-input')?'data-at-input':'data-at'
      const name=active?.getAttribute(attr)
      const open=[...region.querySelectorAll('details[open]')].map(d=>d.dataset.atFold)
      featurePages.redraw(region,html)
      for(const detail of region.querySelectorAll('details'))detail.open=open.includes(detail.dataset.atFold)
      if(active){
        const same=name&&region.querySelector(`[${attr}="${name}"]:not(:disabled)`)
        const next=same||region.querySelector(`[data-at="${fallback}"]:not(:disabled)`)||region.querySelector('button:not(:disabled)')
        if(next&&next!==host.ownerDocument.activeElement){
          next.focus({preventScroll:true})
          if(!same)next.scrollIntoView({block:'nearest'})
        }
      }
    }
    function speak(message){readout.textContent=message}
    function showShelf(typing=false){
      const d=discovery(s.shelf),guide=traceGuide(d)
      const hadRun=s.history.length||s.trace.wrong
      s.trace=freshTrace()
      s.history=[]
      if(!typing)refresh('shelfControls',shelfControls(s.shelf))
      refresh('shelfArt',shelfArt(s.shelf))
      refresh('shelfResponse',shelfResponse(s.shelf))
      find('[data-at-lead]').textContent=guide.lead
      find('[data-at-legend]').textContent=guide.legend
      refresh('trace',tracePanel(s,d))
      speak(`${discoveryNote(d)} 已装入 ${d.initial+d.growth} 字符。${hadRun?'目录变化，差旅回放已重置。':''}`)
    }
    function updateDesk(){
      refresh('desk',deskPanel(s.desk))
      const t=ticket(s.desk)
      speak(`定义新增 ${t.extra} 字符。草稿有 ${t.problems.length} 处需改。${ticketNote(s.desk,t)}`)
    }
    function move(next,options={}){
      s.history.push({...s.trace,wrong:false})
      s.trace={...s.trace,step:next,wrong:false,...options}
    }
    function updateTrace(){
      const n=s.trace.step
      refresh('trace',tracePanel(s),n===9?'scope-0':'forward')
      speak(steps[n][1]+'。'+find('[data-at-step]').textContent+(n===9?find('.at-output .at-verdict').textContent:''))
    }
    function updateScreen(){
      const z=s.screen
      refresh('screen',screenPanel(z),'job-'+z.case)
      const preview=find('.at-packet').lastElementChild
      const excerpt=preview.children.length?[...preview.children].map(row=>row.textContent.trim().replace(/。$/,'')).join('。')+'。':preview.textContent
      speak(z.submitted?find('[data-at-verdict]').textContent:
        `${caseLabels[z.case]}。已选 ${join(z.marked)||'零句'}。${z.defer===null?'尚未选择装入方式':z.defer?'需额外搜索一次':'无需搜索'}。回件预览。${excerpt}`)
    }
    const query=e=>{
      if(e.target.dataset.atInput!=='query'||e.isComposing||s.shelf.query===e.target.value)return
      s.shelf.query=e.target.value
      showShelf(true)
    }
    host.addEventListener('input',query)
    host.addEventListener('compositionend',query)
    host.addEventListener('change',e=>{
      const field=e.target,attr=field.dataset.atInput
      if(!attr)return
      const [key,i]=attr.split('-')
      if(key==='query'){query(e);return}
      if(key==='pin'||key==='naming'){
        if(key==='pin')s.shelf.pins[+i]=field.checked
        else s.shelf.naming=+field.value
        showShelf()
        return
      }
      if(key==='example')s.desk.samples[+i]=field.checked
      else if(key==='urgent')s.desk.urgent=field.checked
      else if(key==='hours')s.desk.override=+field.value
      else return
      updateDesk()
    })
    host.addEventListener('click',e=>{
      const button=e.target.closest('button[data-at]')
      if(!button||button.disabled)return
      const [key,raw]=button.dataset.at.split('-')
      const i=Number(raw)
      if(key==='pinExpense'){
        s.shelf.pins[2]=true
        showShelf()
        find('[data-at="forward"]').focus()
        return
      }
      if(key==='library'||key==='clearShelf'){
        if(key==='clearShelf')s.shelf=freshShelf()
        else if(s.shelf.small===Boolean(i))return
        else s.shelf.small=Boolean(i)
        showShelf()
        return
      }
      if(button.closest('[data-at-panel="trace"]')){
        const t=s.trace
        if(key==='clearTrace'){s.trace=freshTrace();s.history=[]}
        else if(key==='back'&&s.history.length)s.trace=s.history.pop()
        else if(key==='jump'){while(s.trace.step<5)move(s.trace.step+1)}
        else if(key==='misfile')t.wrong=true
        else if(key==='timeout'&&t.step===5)move(6)
        else if(key==='partial'&&t.step===6)move(9,{missing:true})
        else if(key==='forward'&&t.step<9){
          if(t.step===6)move(7,{retried:true})
          else move(t.step===5?8:t.step+1)
        }else if(key==='scope'&&t.step===9)t.scope=i
        else return
        updateTrace()
        return
      }
      if(button.closest('[data-at-panel="desk"]')){
        if(key==='clearDesk')s.desk={...freshDesk(),send:s.desk.send}
        else if(key==='case'){
          if(i===s.desk.kind)return
          s.desk.kind=i
          s.desk.template=-1
          s.desk.override=null
        }else if(key==='apply'&&s.desk.samples[i]){
          s.desk.template=i
          s.desk.override=null
        }else return
        updateDesk()
        return
      }
      if(button.closest('[data-at-panel="write"]')){
        s.desk.send=key==='lookup'?'read':key==='repeat'?'duplicate':'draft'
        refresh('write',sideEffect(s.desk),'clearWrite')
        speak('申请 R8。'+(find('.at-write .at-verdict')?.textContent||'已获批，首次回执超时。'))
        return
      }
      if(key==='denom'){
        s.denom=i
        refresh('basis',basis(i))
        speak(find('.at-equation span').textContent.replace('÷','除以')+'，结果为 '+
          find('.at-equation b').textContent+'。'+find('.at-measure p').textContent)
        return
      }
      if(button.closest('[data-at-panel="screen"]')){
        const z=s.screen
        z.submitted=false
        if(key==='clearScreen')s.screen=freshScreen()
        else if(key==='job'||key==='switchJob'){
          const next=key==='job'?i:1-z.case
          if(next!==z.case){z.case=next;z.marked=[];z.defer=null}
        }else if(key==='plan')z.defer=Boolean(i)
        else if(key==='payload')z.output=i
        else if(key==='cue')z.marked=z.marked.includes(raw)?z.marked.filter(v=>v!==raw):[...z.marked,raw]
        else if(key==='review'){
          z.submitted=true
          const cut=screenCut(z)
          if(screenAdvice(z,cut).ok)z.passed[z.case]=join(cut.records.map(r=>r.id))+' · '+payloadLabels[z.output]
        }
        updateScreen()
      }
    })
  }
  window.studyFeatures['Anth-06']={title:'核一笔差旅，Claude 该看到什么？',menu,render,mount}
})()
