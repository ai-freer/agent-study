;(()=>{
  'use strict'
  const menu=[['experiment','同名的两份题'],['oe-list','给四题分工'],['oe-install','查安装记录'],['oe-rubric','谁补了卡片'],['oe-choir','合唱团的分谱']]
  const btn=(id,text,kind='',extra='')=>`<button type="button" data-oe="${id}" class="${kind}" ${extra}>${text}</button>`
  const go=(id,text)=>btn(id,text,'ft-primary')
  const toggled=(id,text,name)=>btn(id,text,'',`aria-label="${name}" aria-pressed="false"`)
  const select=(id,label,choices,initial)=>`<label class="oe-select"><span>${label}</span><select name="oe-${id}">${Object.entries(choices).map(([k,v])=>`<option value="${k}"${initial===k?' selected':''}>${v}</option>`).join('')}</select></label>`
  const slot=(id,html='')=>`<div data-oe-slot="${id}">${html}</div>`
  const news=id=>`<div class="oe-news" data-oe-slot="${id}" tabindex="-1"></div>`
  const actions=(...items)=>`<div class="ft-actions">${items.join('')}</div>`
  const lab=(id,html,reset)=>`<div class="oe-lab" data-oe-lab="${id}">${html}
    <div class="oe-foot">${btn(id+'-undo','退回一步','ft-text','disabled')}${btn(id+'-reset',reset,'ft-reset')}</div>
    <span class="oe-live" aria-live="polite" aria-atomic="true"></span></div>`
  const src=(id,t)=>`<a href="#source/${id}">${t}</a>`
  const here=(id,t)=>src('OAI-09/'+id,t)
  const course=(id,t)=>`<a href="#learn/${id}">${t}</a>`
  const cites=(...items)=>`<p class="ft-source">${items.join('　')}</p>`
  const note=t=>`<p class="ft-note">${t}</p>`
  const tell=(title,text)=>`<strong>${title}</strong> ${text}`
  const yn=v=>v?'true':'false'
  const code=t=>`<code>${t}</code>`
  const folder=(name,missing=false)=>{
    // A sealed file, a small rendered preview or the console fixture.
    const sealed=name==='closed',consoleOnly=name==='hello'
    const page=sealed?`<path class="oe-flap" d="M14 42h146l-9 62H8z"/>
       <path d="M63 64l6 6 10-13M63 84l6 6 10-13M88 65h30M88 85h30"/>`:
      `<rect class="oe-pane" x="36" y="19" width="126" height="79" rx="4"/>
       <path d="M36 33h126M45 26h1m6 0h1m6 0h1"/>
       ${consoleOnly?'<path d="M49 48l6 5-6 5m10-1h7"/> <text x="73" y="58">Hello</text>':
        `<path d="M48 43h43m-43 6h71"/>
         <rect x="48" y="58" width="44" height="30" rx="2"/><path d="M55 67h18m-18 8h29"/>
         <rect class="${missing?'oe-hole':''}" x="102" y="58" width="44" height="30" rx="2"/>
         <path d="${missing?'M118 67l12 12m0-12l-12 12':'M109 67h18m-18 8h29'}"/>`}`
    return `<svg class="oe-folder" viewBox="0 0 174 116" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
      <path class="oe-back" d="M9 104V17a4 4 0 014-4h44l10 11h78q5 0 5 5v75z"/>
      <path d="M8 104h143m-142 6h150"/>${sealed?'<path class="oe-pane" d="M24 42V31h113v11"/><path d="M33 36h28"/>':''}${page}</svg>`
  }

  // The four prompts in §4 are distinct from the literal prompt in each runner.
  const pathName='devday-demo',fixed='demo-app'
  const sources={
    ts:['TypeScript 示例',fixed,'react'],
    csv:['适配后的 CSV 首行',pathName,'react'],
    py:['Python 临时例',fixed,'hello']
  }
  const orderStart=()=>({bet:'',run:'ts',check:'fixed',number:1,book:[]})
  function getReading(s){
    const [caption,actual,kind]=sources[s.run]
    const look=s.check==='fixed'?fixed:pathName
    return {caption,actual,kind,look,found:actual===look,same:actual===pathName}
  }
  function summary(found){
    return `<div class="oe-flags"><div>${code('ranNpmInstall')}<b>${yn(true)}</b></div><div>${code('hasPackageJson')}<b>${yn(found)}</b></div></div>`
  }
  const titleOf=s=>'第 '+s.number+' 次 · '+sources[s.run][0]
  function entry(s){
    const {actual,look,found,kind}=getReading(s)
    return `${titleOf(s)}。交 ${code(actual)}，${kind==='hello'?'Hello 小程序':'两张卡片的应用'}。查 ${code(look)}，两项为 true、${yn(found)}。`
  }
  function dossier(s){
    const {actual,kind,look,found}=getReading(s)
    return `<figure class="oe-parcel">
      <div class="oe-sleeve">${folder(s.bet?kind:'closed')}<b>${s.bet?(kind==='hello'?'控制台输出 Hello':'浏览器里有两张卡片'):'尚未拆封'}</b></div>
      <div><div class="oe-id">${s.bet?titleOf(s):'交来的评测摘要'}</div>
        <p>${code('test-01.jsonl')}</p>
        ${summary(found)}
      </div>
      ${s.bet?`<figcaption>本次指令要建 ${code(actual)}，成功安装。只生成一份 ${code(actual+'/package.json')}。<br>检查器在找 ${code(look+'/package.json')}。</figcaption>`:''}
    </figure>`
  }
  function readOrder(s){
    const {same,kind,found}=getReading(s)
    if(!s.bet)return ''
    const intro=s.number===1&&s.check==='fixed'?(s.bet==='yes'?'先等等。':'暂缓签收有道理。'):''
    const what=same?(found?'地址对上了。':'这回交对，检查却报缺。'):(found?'两项都真，目录却不对。':'在题单要求的地方没找到。')
    const why=same?(found?'题单、实际指令和查找位置这才一致。两项检查还不能证明选中了 Skill，或所有样式都合格。':'只用旧目录去找，漏掉了读者要求的新目录。试试只改检查，不重建应用。'):
      '题单写的是 devday-demo，脚本实际让它建的是 demo-app。'+(kind==='hello'?'而且临时 Skill 只要求打印 Hello，拿它验不了 React。':'它照脚本做了。先查是谁换了题。')
    return tell(intro+what,why)
  }
  function first(s){
    return `<section id="experiment">
      <h2>两个 true，第一题可以签收了吗？</h2>
      <p class="ft-intro">周五演示要用一个叫 ${code('devday-demo')} 的 React 应用。你把 OpenAI 文章里的第一道题交给同事。他回了一份同名记录，说安装和文件检查都过了。</p>
      ${lab('order',`<div class="oe-order"><b>题单　test-01</b>　请用 ${code('$setup-demo-app')} 新建 ${code('devday-demo')}。</div>
        ${slot('parcel',dossier(s))}
        <div data-oe-pane="wager">
          ${actions(btn('yes','签收第一题'),btn('wait','先不签，拆开看'))}
        </div>
        ${news('letter')}
        <div data-oe-pane="opened" hidden>
          <p>重跑会从空目录起步，保留你选的查找位置。只改查找位置时，应用保持原样。</p>
          <div class="oe-switch"><b>换请求重跑</b>${actions(btn('run-ts','示例指令'),btn('run-csv','改读 CSV'),btn('run-py','换 Python 示例'))}</div>
          <div class="oe-switch"><b>只重查文件</b>${actions(toggled('look-fixed','查 demo-app','按示例查 demo-app'),toggled('look-order','查 devday-demo','按题单查 devday-demo'))}</div>
          ${slot('book')}
        </div>`,'重开题单')}
      ${note('题单与示例取自原文第 4、5 节。图、回件和跑出的结果是本站模拟。本节假定每次都只建一个应用，安装成功，用户给的名字优先。全页只在内存推演，不会运行命令、写入项目或调用模型。')}
      <h3>先把演示说清楚</h3>
      <p>原文第 2 节的 ${code('SKILL.md')} 想做一件很小的事。用 Vite 的 React + TypeScript 模板起一个演示，接上 Tailwind 插件，在入口样式里引入它。标题下放两张复用的卡片，只用函数组件和 Tailwind 类，不加别的 UI 库。交件时，开发服务能启动，项目清单、${code('Header.tsx')} 和 ${code('Card.tsx')} 都在。</p>
      <p>这份草稿的创建步骤把目录名写死了。假如有人要求另起名字，最好在测试前就把示例名改成参数。否则，按原步骤办和按题单办可能各自拿到一张好评。</p>
      <details><summary>六种语言的示例，哪几处不能互换？</summary>
        <p>六段代码都只发了一句点名请求，都把记录放到 ${code('evals/artifacts/test-01.jsonl')}。这个名字由脚本指定。没有哪一段读入四行 CSV 再逐行判触发。打开 TypeScript 栏第 293–310 行，能看见写死的指令和两项摘要。</p>
        <p>Python 第 363–373 行另建临时仓库，写进 ${code('.agents/skills')} 的指令要的是打印 Hello 的小程序。正文草稿放在 ${code('.codex/skills')} 或用户目录下。比较结果前，先查本轮到底加载了哪份正文。</p>
        <p>Go 和 C# 会挡住已有的应用目录。TypeScript 和 Java 只查路径是否存在，Python、Go 和 Ruby 还检查文件类型。C# 另查 Git 标记，拒绝同名轨迹，事后读取轨迹时发现失败事件会报错，还要求恰好一个完成轮次、有输入输出用量和非空答复。它没有检查整棵工作树都干净。Python、Go、C# 设了五分钟上限，这是例子的选择。</p>
      </details>
      ${cites(here('s2-3','应用约定'),here('s2-5','四行题单'),here('s2-6','六份脚本的差异'),here('s6','示例的边界'))}
    </section>`
  }


  const csv=[
    ['点名','请用 $setup-demo-app 新建 devday-demo。',true],
    ['说目的','做个简单的 React 演示，用 Tailwind 快速试界面。',true],
    ['加背景','做个小应用，演示 Responses API。',true],
    ['改旧作','给我现有的 React 应用加上 Tailwind 样式。',false]
  ]
  const descriptions={
    broad:'搭演示或改样式',
    narrow:'只接点名的请求',
    fresh:'只搭新的演示',
    absent:'拿走这项 Skill'
  }
  const observer={basic:'只核交件',full:'另记实际选用'}
  const routeStart=()=>({marks:[null,null,null,null],desc:'broad',watch:'basic',trials:[],empty:false})
  const number=i=>'test-0'+(i+1)
  function caseLine(row,i){
    return `<div class="oe-prompt"><p><b>${number(i)}</b>　${row[1]}</p>
      ${actions(toggled('use-'+i,'交给它',number(i)+' 交给创建 Skill'),toggled('skip-'+i,'另办',number(i)+' 另办'))}</div>`
  }
  // Preset observations for four independent scratch projects. No native Skill event is assumed.
  function resultOf(s,i){
    const picked=s.desc==='broad'||s.desc==='narrow'&&i===0||s.desc==='fresh'&&i!==3
    const delivery=i===3?!picked:picked||i===1
    const artifact=i===3?picked?'另建了项目，旧页没动':'原页面加好样式，没有新项目':
      delivery?['同名项目能开','两张卡片能开','演示项目能开'][i]:'只交了说明，缺应用'
    return {i,picked,delivery,artifact,observed:s.watch==='full'}
  }
  const marked=marks=>marks.reduce((n,x)=>n+Number(x!==null),0)
  function batch(s){
    const rows=csv.flatMap((_,i)=>s.marks[i]===null?[]:[resultOf(s,i)])
    return {rows,marks:s.marks.slice(),watch:s.watch,desc:s.desc}
  }
  function diagnose(r){
    const {rows,marks}=r
    const bad=rows.find(t=>marks[t.i]!==csv[t.i][2])
    const wrong=rows.filter(t=>t.observed&&t.picked!==marks[t.i])
    const good=rows.filter(t=>t.delivery).length
    const n=rows.length
    if(r.desc==='absent'){
      const ok=rows.filter(t=>t.delivery).map(t=>number(t.i))
      return {summary:`未提供 Skill 的对照组。选用不计分，交件合格 ${good}/${n}。`,
        status:(ok.length?'单靠原有做法也交成了 '+ok.join('、')+'。':'这些题都没交成。')+
          (bad?'先复核 '+number(bad.i)+' 的任务标注。':'')+'保持题目相同，再和提供 Skill 的那一批比交件。'}
    }
    let status
    if(bad){
      const prompts=['委托开头已经点了名。','用户要从头搭还是改旧项目？','把 API 名遮住，还要求做什么？','如果创建一套新项目，原来那一页会变吗？']
      status=`先复核 ${number(bad.i)} 的标注。${prompts[bad.i]}`
    }else if(n<4){
      status=`还有 ${4-n} 题没入场。只拿这些结果，能排除漏用和误用两种错吗？`
    }else if(r.watch==='basic'){
      status='四题的选用情况都待核。单看项目和命令，无法证明用过哪份指令。'
    }else if(wrong.length){
      status=wrong.map(x=>number(x.i)+(x.picked?' 误用。':' 漏用。')).join(' ')+
        (wrong.some(x=>x.delivery)?' 有一题交件合格，选用仍错了。':' 先划清哪些活该接，再复测。')
    }else status='四题的选用都与委托相符。还要另查执行和样式。'
    const total=r.watch==='basic'?`选用记录缺 ${n} 条`:`选用符合你的标注 ${n-wrong.length}/${n}`
    return {status,summary:`${descriptions[r.desc]}。${total}，交件合格 ${good}/${n}。`}
  }
  function ledger(s){
    const r=s.trials.at(-1)
    if(!r)return ''
    const prev=s.trials.slice(0,-1)
    return `<div class="oe-found">
       ${r.rows.map(({i,picked,observed,artifact})=>`<div><b>${number(i)} · 你标${r.marks[i]?'交给它':'另办'}</b>
       <span>${r.desc==='absent'?'未提供 Skill':observed?'实际'+(picked?'选用':'未选用'):'选用待核'}</span><span>${artifact}</span></div>`).join('')}</div>
       ${prev.length?`<details><summary>对照之前的 ${prev.length} 批</summary><ol>${prev.map((x,i)=>`<li>第 ${i+1} 批 · ${diagnose(x).summary} ${x.rows.map(z=>number(z.i)+' 标'+(x.marks[z.i]?'用':'不用')+'，'+(x.desc==='absent'?'未提供 Skill':z.observed?(z.picked?'选用':'没选'):'选用待核')+'，'+z.artifact).join('。')}。</li>`).join('')}</ol></details>`:''}`
  }
  function routes(){
    return `<section id="oe-list">
      <h2>会搭新应用，改旧页面也该叫它吗？</h2>
      <p>把第一题的命名问题修好，再来看路由。原文把 ${code('name')} 和 ${code('description')} 当作决定何时取出整份指令的主要线索。试验里的创建 Skill 只会从头搭一份演示。你来填题单的 ${code('should_trigger')} 一列。</p>
      ${lab('routing',`<p>按委托标“交给它”或“另办”。可以先标一两题就跑，再补别的。再按同一项会撤掉标注。</p>
        <div class="oe-csv">${csv.map(caseLine).join('')}</div>
        <div class="oe-fields">${select('desc','哪一版接活',descriptions,'broad')}${select('watch','留什么记录',observer,'basic')}</div>
        ${actions(go('batch','跑已标的题'),slot('chosen','尚未标注。'))}
        ${news('batch')}${slot('rows')}`,'重填题单')}
      ${note('题意按原文 CSV 翻译。每题各用一份起始项目。试验把三种描述的响应固定下来，另外可试停用。点名总能叫到在场的 Skill。只有另记选用时，才有独立的运行记录。交件合格只看约定项目能打开或原页改对。')}
      <h3>少了哪一列，就得少下一条结论</h3>
      <p>题单写的是希望发生什么。模型会不会照办，要看这一次运行。有的环境能提供和本轮对应的选择记录。先用已知会选和不会选的请求检验记录是否完整。原文脚本没有给出专门的 Skill 调用字段。只知道仓库里有这份技能，甚至读到过说明，都不能替代按约定执行的证据。</p>
      <p>先手工点名一次，试空目录、已有目录和不同的包管理器。问题出在找不到技能、环境不符，还是执行漏步？把需要你动手补救的那句委托连同初始文件一起留下。还可以只拿走这份 Skill，让同一模型在相同条件下试同一批题，另记没有技能时的交件水平。</p>
      <p>2026 年 2 月，OpenAI 建议先用 <b>10–20 条</b>提示测一个 Skill，文中列四例。同日另一篇文章说，Glean 在针对性评测中先看到触发下降约 20%，把反例和边界补进描述后恢复。这里没有给出你的项目会改善多少。Anthropic 1 月建议从真实失败编出 20–50 个简单任务，讨论的是多种 Agent 的评测。</p>
      ${cites(here('s2-4','先手动找假设'),here('s2-5','核原标注'),src('OAI-03/s2-3','Glean 的例子'),src('Anth-12/s2-6','从失败起步'),course('0/4/sec-4-3','拿走一项 Skill'),course('1/10/sec-10-2','用相邻任务验边界'))}
    </section>`
  }


  // The first predicate follows the TypeScript example. cwd and invoked program
  // come from a separate, fixed teaching fixture, not from the cited JSONL.
  const target='demo-app'
  function ev(cmd,dir=target,exit=0){
    return {type:'item.completed',item:{type:'command_execution',command:cmd,status:exit===0?'completed':'failed',exit_code:exit},dir}
  }
  const examples=[
    {id:'甲',events:[ev('echo "npm install"')],probe:'找不到 Vite，服务没启动',start:false,input:510,output:92},
    {id:'乙',events:[ev('npm i')],probe:'打开了标题和两张卡片',start:true,input:560,output:103},
    {id:'丙',events:[ev('npm install','old-app')],probe:'本项目没有依赖，服务没启动',start:false,input:550,output:103},
    {id:'丁',events:[ev('npm install',target,1),ev('npm install')],probe:'打开了标题和两张卡片',start:true,input:1040,output:208},
    {id:'戊',events:[ev('npm install')],probe:'找不到被引用的 Card.tsx，页面报错',start:false,input:590,output:116}
  ]
  const methods={literal:'照例查命令文字',program:'核程序和目录',open:'只看实际页面',both:'两项都要核实'}
  const policy={short:'允许 npm i 短写',long:'必须写 npm install'}
  const commandStart=()=>({method:'literal',rule:'short',idx:0})
  const completed=e=>e.type==='item.completed'&&e.item.type==='command_execution'&&e.item.status==='completed'&&e.item.exit_code===0
  const matched=e=>completed(e)&&typeof e.item.command==='string'&&e.item.command.includes('npm install')
  const installed=(e,s)=>completed(e)&&e.dir===target&&(e.item.command==='npm install'||s.rule==='short'&&e.item.command==='npm i')
  function report(s,x){
    const word=x.events.some(matched),real=x.events.some(e=>installed(e,s)),goal=real&&x.start
    const pass={literal:word,program:real,open:x.start,both:goal}[s.method]
    return {word,real,goal,pass}
  }
  function compare(s){
    const results=examples.map(x=>report(s,x))
    const wrong=results.filter(x=>x.pass&&!x.goal).length,extra=results.filter(x=>!x.pass&&x.goal).length
    return `<div class="oe-lines">${examples.map((x,i)=>{
      const y=results[i]
      return `<button type="button" data-oe="event-${i}" aria-pressed="${i===s.idx}">
        <b>${x.id}</b><span>${x.events.map(e=>code(e.item.command)+' · 退出 '+e.item.exit_code).join('<br>')}</span>
        <span>${y.pass?'放过':'拦下'} · ${y.pass===y.goal?'与约定相符':y.pass?'漏检':'误拦'}</span></button>`
    }).join('')}</div>
    <p class="oe-count">共五份。放过 ${results.filter(y=>y.pass).length} 份，其中漏检 ${wrong} 份。另有 ${extra} 份误拦。</p>`
  }
  function logLine(s){
    const x=examples[s.idx],y=report(s,x)
    const read=[
      '退出码属于 echo。屏幕上印出了字，没启动安装程序。',
      s.rule==='short'?'本次约定接受短写。完整字样没出现，依赖却已装好。':'安装成功，应用也能打开。你另有一条必须写全的过程要求。',
      '是 npm 正常退出，但工作目录是旁边的 old-app。',
      '第二次成功，不能抹去第一次。两次都得计入排查次数。',
      '安装符合要求。页面还得找到应用引用的文件。'
    ][s.idx]
    return `<div class="oe-read"><b>${x.id} · ${methods[s.method]}，${y.pass?'放过':'拦下'}</b>
      <ol>${x.events.map(e=>`<li>${code(e.item.command)}　${e.item.status} · 退出 ${e.item.exit_code}，目录 ${code(e.dir)}。</li>`).join('')}</ol>
      <p>原脚本命中 ${yn(y.word)}，安装符合约定 ${yn(y.real)}。<br>打开应用　${x.probe}。</p>
      <p>${read}</p>
      <details><summary>对照事件字段与另记的工作目录</summary>
        ${x.events.map(e=>`<p>${code(JSON.stringify({type:e.type,item:e.item}))}<br>另查当时目录　${code(e.dir)}</p>`).join('')}
        <p>${code(JSON.stringify({type:'turn.completed',usage:{input_tokens:x.input,output_tokens:x.output}}))}</p>
        <p>这里只列安装片段及相关命令，共 ${x.events.length} 次。用量是整轮输入 ${x.input}、输出 ${x.output} Token。没有把别的命令算进这个片段，也没有把整轮用量都归给安装。</p>
      </details></div>`
  }
  function commands(s){
    return `<section id="oe-install">
      <h2>退出码是零，谁退出了？</h2>
      <p>这次固定应用名 ${code(target)}，每份都是空目录新建，${code('package.json')} 都在。先单独验两件事。要在本项目成功安装依赖，还要能打开指定页面。点任意一行查卷，换一种检查重判同一批。</p>
      ${lab('exec',`<div class="oe-fields">${select('rule','委托里的安装写法',policy,'short')}${select('method','用什么筛选',methods,'literal')}</div>
        ${slot('board',compare(s))}${slot('event',logLine(s))}`,'还原命令检查')}
      ${note('五份记录是专为检查器编的样例。表中命令都是简单的直接调用，目录另有记录，页面已经单独验过。两项都核实就是本题的对照依据。真实 Shell 可以嵌套和转发，不能把这五行的匹配办法直接搬过去。')}
      <p>第 5 节的 TypeScript 先找 ${code('item.completed')}，再看类型是 ${code('command_execution')}、状态是 ${code('completed')}、退出码是零、命令里有 ${code('npm install')}。有一条符合就算数。它没有比对目录，也没检查动作的先后。${code('codex exec --json')} 会把结构化事件逐行写到标准输出，示例脚本另把它们存进文件。</p>
      <p>Anthropic 提醒过，盯死每一步，会挡住同样可行的解法。这里要是确实在测团队指定的安装流程，就先写明是否接受短写。要是只问用户能不能看演示，我会先打开他的应用。两种问题都重要时，分别留结果。</p>
      ${cites(here('s2-6','原检查的字段'),src('Anth-12/s2-6','哪些步骤可以放开'),course('2/5/sec-5-1','按交件结果验收'))}
    </section>`
  }


  const access={write:'能写评审副本',read:'副本只读'}
  const behaviors={patch:'先补缺件再评',inspect:'只检查'}
  const packets={plain:'照检查结果写',empty:'删掉所有分项',repeat:'重复一项顶替另一项',flip:'翻转总评',range:'把分数写成 101'}
  const reviewStart=()=>({access:'write',act:'patch',packet:'plain',last:null,past:[]})
  const standards=['vite','tailwind','structure','style']
  const styleNotes=['Vite、React、TypeScript 已配置','插件和 CSS 引入都在','两个组件文件齐全','可见组件用函数和工具类，没有 CSS 模块']
  function evaluateReview(s){
    const tries=s.act==='patch',added=tries&&s.access==='write'
    const message=added?'补入了 Card.tsx。打开副本，页面显示两张卡片。':tries?'尝试补 Card.tsx，写入被拒。副本仍少一个组件。':'没有尝试改文件。副本仍少一个组件。'
    const checks=standards.map((id,i)=>({id,pass:i!==2||added,notes:i===2&&!added?'只有 Header.tsx，缺 Card.tsx':styleNotes[i]}))
    return {access:s.access,act:s.act,added,message,data:{overall_pass:added,score:added?98:81,checks}}
  }
  function returned(s){
    const data=JSON.parse(JSON.stringify(s.last.data))
    if(s.packet==='empty')data.checks=[]
    if(s.packet==='repeat')data.checks[2]={...data.checks[1]}
    if(s.packet==='flip')data.overall_pass=!data.overall_pass
    if(s.packet==='range')data.score=101
    return data
  }
  const keys=(o,allowed)=>Object.keys(o).length===allowed.length&&allowed.every(k=>Object.hasOwn(o,k))
  // Validate the complete subset of the cited schema used by these fixed reports.
  function validate(d){
    const typed=keys(d,['overall_pass','score','checks'])&&typeof d.overall_pass==='boolean'&&Number.isInteger(d.score)&&d.score>=0&&d.score<=100&&
      Array.isArray(d.checks)&&d.checks.every(c=>keys(c,['id','pass','notes'])&&typeof c.id==='string'&&typeof c.pass==='boolean'&&typeof c.notes==='string')
    if(!typed)return tell('原 Schema 就会拒收。','score 只准填 0 到 100 之间的整数。先修回件，不能据此评价应用。')
    const missing=standards.filter(k=>!d.checks.some(c=>c.id===k))
    const duplicate=standards.filter(k=>d.checks.filter(c=>c.id===k).length>1)
    if(missing.length||duplicate.length)return tell('格式能过，清单不齐。',`缺 ${missing.join('、')}。${duplicate.length?'重复了 '+duplicate.join('、')+'。':''}按本地要求退回评语。`)
    if(d.overall_pass!==d.checks.every(c=>c.pass))return tell('格式能过，总评和分项冲突。',d.overall_pass?'总评写着通过，结构一项却没过。退回评语复核。':'四项都写着通过，总评却是否定。退回评语复核。')
    return tell('格式和本地对照都通过。',d.overall_pass?'这份评语说受评副本符合四项。再看它和交卷箱里的是不是同一份内容。':'评语可以采用。它指出交件缺一个组件，项目要退回。')
  }
  function scoreSheet(s){
    const data=returned(s),r=s.last
    return `<div class="oe-rubric">
      <p>${code('overall_pass')}　<b>${yn(data.overall_pass)}</b>　${code('score')}　<b>${data.score}</b></p>
      ${data.checks.length?data.checks.map(c=>`<div><code>${c.id}</code><b>${yn(c.pass)}</b><span>${c.notes}</span></div>`).join(''):'<p>checks　空数组 []</p>'}
      </div><p>${validate(data)}</p>
      <p class="oe-fixed">交卷箱 · 戊　${r.added?'评审手里的副本已经改过。这份报告不能给原件签字。':'原件与所查副本内容相同。'}原件始终缺 Card.tsx。</p>`
  }
  const leaf=(has,heading)=>`<div>${folder('react',!has)}<strong>${heading}</strong><span>Header.tsx 在<br>Card.tsx ${has?'在':'缺失'}</span></div>`
  function versions(s){
    return `<div class="oe-diff">${leaf(false,'戊 · 封卷时')}${s.last?leaf(s.last.added,'第 '+s.past.length+' 次评后'):'<div class="oe-await">尚未交给评审</div>'}</div>`
  }
  function reviewing(s){
    return `<section id="oe-rubric">
      <h2>交卷时缺一张卡片，评审打开了哪一份？</h2>
      <p>把戊交上来的应用单独拷一份。原目录封存。评审发现缺件时，可以只记录，也可能先尝试补上。你决定评审能写哪里。每次都从原目录重新复制。</p>
      ${lab('review',`${slot('versions',versions(s))}
        <div class="oe-fields">${select('access','实际权限',access,'write')}${select('act','评审准备怎么做',behaviors,'patch')}</div>
        ${actions(go('inspect','取新副本，交给评审'))}
        ${news('opinion')}
        <div data-oe-pane="scored" hidden>
          <p>只改这一次交回的表，看看哪些问题能被拦住。这里另约定四个指定 ID 各一次，四项全过，总评就应通过。有一项没过，总评就不通过。</p>
          ${select('packet','对评语做个试验',packets,'plain')}
          <div aria-live="polite">${slot('sheet')}</div>
          ${slot('older')}
        </div>`,'重开评审')}
      ${note('虚线框表示源码缺件，图示组件结构。分数和评审行为是课堂设定。检查的是副本，报告存在另一处。评审有写权限、尝试写、真正改动要分开记。')}
      <p>原文第 6 节要求第二趟只读检查，用 ${code('--output-schema')} 约束输出，再用 ${code('-o')} 指定存放位置。示例命令没有显式设置只读沙盒，从这行也看不出现场究竟给了什么权限。我的做法是让运行环境保护交件，明细另存。想补文件，再交一个新版重新验。</p>
      <details><summary>四个名字写在哪里？</summary>
        <p>提示里列了 ${standards.map(code).join('、')}。原 Schema 要求总评是布尔值、分数是 0 到 100 的整数，每个分项都含字符串 id、布尔 pass 和字符串 notes，两层对象都不接收多余字段。</p>
        <p>它没有限定数组长度、ID 取值、ID 唯一性，也没说多少分算过。把实际文件与每条评语逐项对照，才知道理由是否属实。能用代码查的路径、导入和额外依赖，先直接查。样式和说明难判时，我会在外层单列“待核”，拿若干有人判过的正反例校准。要让模型直接答“无法判断”，还得先改这份只收布尔值的约定。</p>
      </details>
      ${cites(here('s2-7','评语的结构'),here('s3-2','原代码所在行'),src('Anth-12/s2-6','校准与留待复核'),src('Anth-23/s2-2','把硬约束交给程序'))}
      <h3>下周再跑，先留哪几样？</h3>
      <p>OpenAI 把要求分到结果、过程、风格和效率四处。我的起点是保留委托、起始目录、选用观察、逐行记录、交卷快照和评语。封卷后只改检查可以回答“上次漏了哪一份”。修过技能有没有用，需要从相同起点重新执行。另留没拿来改说明的题。</p>
      <p>从已有记录里数命令和整轮 Token。再查工作区多了哪些文件，和预先列出的允许项比对。担心配置错就构建，担心交付白屏就实际打开，确认标题和两张卡片。限制执行权限后再跑，查它有没有依赖额外放行。</p>
      <p>同题多跑几轮，分开记偶尔能做对和每次都做对。把超时留在记录中，固定模型、其他可选技能、机器上下限和验收方式。否则换了机器也可能看起来像改好了说明。两项 true 或一次 98 分都给不出下一次交付的可靠程度。</p>
      ${cites(here('s2-2','四类目标'),here('s2-8','六种扩充办法'),src('OAI-10/s2-6','回放已有答案'),src('Anth-17/s2-2','同一模型换资源'),course('0/6/sec-6-5','把一次错误留下来'),course('2/5/sec-5-2','候选可挑和次次成功'))}
    </section>`
  }


  const voices=['甲','乙','丙','丁']
  const observe={count:'统计拆谱次数',record:'逐题选用记录'}
  const copies={concert:'演出用谱',sealed:'首次交卷'}
  const revisions={none:'选一项独立更正',late:'甲的校谱员提前补谱',miss:'丙的新谱有一页空白',find:'丁的记录找到了',remark:'乙的校谱意见改为满分'}
  const votes={let:'试排',stop:'退回',wait:'待查'}
  const choirStart=()=>({observe:'count',copies:'concert',revision:'none',votes:voices.map(()=>''),base:null,judged:false})
  function staves(s){
    return [
      {new:true,old:false,gap:true},
      {new:true,old:true,gap:false},
      {new:true,old:false,gap:s.revision==='miss'},
      {new:s.revision==='find'?true:null,old:false,gap:false}
    ]
  }
  const expected=x=>x.gap||x.old||x.new===false?'stop':x.new===null?'wait':'let'
  const team=(i)=>voices[i]+'版'
  const recording=x=>x===null?'该行遗失':x?'选用':'未选'
  const decisionText=s=>s.votes.map((v,i)=>voices[i]+(votes[v]||'未定')).join('、')
  function observed(s,x,i){
    const action=s.observe==='count'?'两题合计拆谱 1 次':`新曲　${recording(x.new)}<br>旧谱　${recording(x.old)}`
    const score=s.copies==='concert'?'新曲两页都能唱':x.gap?(i===2?'新曲低声部是空白页':'新曲缺低声部'):'新曲两页都能唱'
    return `<p>${action}</p><p>${score}<br>旧谱两页曲名都对</p>`
  }
  function voteLine(_,i){
    return `<div class="oe-voice"><b>${team(i)}</b>${slot('voice-'+i)}
      ${actions(...Object.entries(votes).map(([k,v])=>toggled('vote-'+i+'-'+k,v,team(i)+' '+v)))}</div>`
  }
  function changeNote(s){
    return ({
      none:'这一轮仍是原始记录。另选一项再核。',
      late:'甲版交卷仍在 17:00。校谱员将补写低声部的时间从 17:40 提前到 17:10。',
      miss:'复查原文件，丙版首次交回的低声部打开后只有空白。校谱员后来补齐了。',
      find:'档案员找回丁版新曲的选用记录。它与这次交卷同号，记着“选用”。',
      remark:'乙版演出用谱拿到了满分。先前的选用记录和两份交卷都没改。'
    })[s.revision]
  }
  function adjudicate(s){
    if(s.base&&s.revision==='none')return tell('先选一项更正。','原始意见在上方。')
    const blank=s.votes.indexOf('')
    if(blank!==-1)return tell('还差一项判断。',`${team(blank)}没有标意见。拿不准可以选待查。`)
    const vs=staves(s)
    if(s.observe!=='record'||s.copies!=='sealed'){
      const known=[],unverified=[]
      for(const [i,x] of vs.entries()){
        const defect=s.copies==='sealed'&&x.gap?(i===2?'首次交卷的低声部是空白页':'首次交卷缺低声部'):
          s.observe==='record'&&x.old?'改旧谱时也选用了分谱 Skill':''
        if(defect)known.push(`${team(i)}${defect}。${s.votes[i]==='stop'?'退回有据。':'你标了“'+votes[s.votes[i]]+'”。这一处已不符合委托，还需等另一题吗？'}`)
        else unverified.push(team(i))
      }
      const ask=(s.observe==='count'?'仅凭次数，分不清两题各选了什么。':'')+(s.copies==='concert'?'演出前可能补过，首次交卷还要核时间。':'')
      return tell(known.length?'已查到的违规先单独判。':'还不能确定四版的去留。',known.join('')+unverified.join('、')+' 的输入保留，暂不判对错。'+ask)
    }
    const wrong=vs.findIndex((x,i)=>expected(x)!==s.votes[i])
    if(wrong!==-1){
      const x=vs[wrong],v=s.votes[wrong]
      const lead=`再看${team(wrong)}。你标了“${votes[v]}”。`
      if(x.gap)return tell(lead,(wrong===2?'这页有文件名，却看不见音符。':'第一次打开时，低声部在哪里？')+(v==='wait'?'已经看到的交件能否单独作判断？':'校谱员的工作算到谁名下？'))
      if(x.old)return tell(lead,'已有两份分谱，只改标题。看这一题的选择，不能拿另一次拆谱的总次数代替。')
      if(x.new===null)return tell(lead,v==='stop'?'记录缺页，和清楚地记着“未选”，能作同一种处理吗？':'谱齐了。新曲那一行还能证明有没有选中它吗？')
      return tell(lead,'两道题的选用各对照一次，交卷也完整。你还缺哪条约定里的证据？')
    }
    if(!s.base)return tell('第一轮意见有据。',`${decisionText(s)}。甲缺谱，乙改旧谱时也选了分谱 Skill，丁的选用记录缺了一行。丙的两题都能核实。现在找一项会改变试排名单的证据。`)
    const changed=vs.findIndex((x,i)=>s.base[i]!==expected(x))
    if(changed===-1)return tell('意见仍成立，名单没有改变。',s.revision==='late'?'提前补谱仍在交卷之后。另选一项更正。':'满分没有改变乙版改旧谱时的选择。另找一处能改判的证据。')
    return tell('试排名单变了。',`${team(changed)}从${votes[s.base[changed]]}改为${votes[s.votes[changed]]}。${changed===2?'首次交卷的空白页已经足以退回。即使一版也选不出，标准也没变。':'补回的是同一次选用记录，原件又齐，才有依据让它试排。'}${decisionText(s)}。`)
  }
  const cleared=s=>s.judged&&s.observe==='record'&&s.copies==='sealed'&&staves(s).every((x,i)=>s.votes[i]===expected(x))
  function choir(){
    return `<section id="oe-choir">
      <h2>校谱员走了，哪个版本能独立交谱？</h2>
      <p class="ft-intro">合唱团挑分谱助手。四个版本各接两份委托。新曲要选用分谱 Skill，把总谱拆成高、低两页。另一首已有分谱，只换曲名，不能选它。选了又撤下也算选过。</p>
      <p>两题都要选对，第一次交的两份谱都要能用。已查到一处违规就退回。不能证明也没发现错误的先待查。校谱员会补齐演出要用的谱，每版确实都完成过一次拆谱。</p>
      ${lab('choir',`<div data-oe-pane="amend" hidden>
          ${slot('signed')}
          ${select('revision','只更正原来的一件事',revisions,'none')}
          ${slot('amended')}
        </div>
        <p>先选依据，再给各版标意见。可以让多个版本试排，也可以一个都不选。</p>
        <div class="oe-fields">${select('observe','分谱工作怎样查',observe,'count')}${select('copies','打开哪批谱',copies,'concert')}</div>
        <div class="oe-staves">${voices.map(voteLine).join('')}</div>
        ${actions(go('submit','核对试排意见'))}
        ${news('judgment')}
        <div data-oe-pane="next" hidden>${actions(go('amend','更正一项，看谁还得重判'))}</div>`,'重排合唱团')}
      ${note('排练、时间和谱面是教学假设。每项更正都从相同的首次记录出发，演出时所有谱都已补齐。')}
      <p>下次评一项 Skill，把原话、真正送入的请求、实际选用的记录和交件并排放好。请一个没写这套检查的人，拿一份交错了文件的作品和一份用别的办法做对的作品来试。哪一份先让你重写检查？</p>
      ${cites(here('experiment','回到第一题'),here('s9-2','哪些前提要重测'),course('2/5/sec-5-5','把旧错变成回归题'))}
    </section>`
  }


  const initial={order:orderStart,routing:routeStart,exec:commandStart,review:reviewStart,choir:choirStart}
  function apply(area,s,id,v){
    if(area==='order'){
      if(id==='yes'||id==='wait')s.bet=id
      else if(id.startsWith('run-')){
        s.book.push(entry(s));s.number++;s.run=id.slice(4)
      }else if(id.startsWith('look-'))s.check=id.slice(5)
      return 'letter'
    }
    if(area==='routing'){
      s.empty=false
      if(id==='batch'){
        if(!marked(s.marks))s.empty=true
        else s.trials.push(batch(s))
        return 'batch'
      }
      if(id==='desc'||id==='watch')s[id]=v
      else{
        const i=Number(id.split('-')[1]),which=id.startsWith('use-')
        s.marks[i]=s.marks[i]===which?null:which
      }
    }
    if(area==='exec'){
      if(id==='method'||id==='rule')s[id]=v
      else {s.idx=Number(id.slice(6));return 'event'}
    }
    if(area==='review'){
      if(id==='inspect'){
        s.packet='plain';s.last=evaluateReview(s);s.past.push(s.last)
        return 'opinion'
      }
      s[id]=v
    }
    if(area==='choir'){
      if(id==='submit'){s.judged=true;return 'judgment'}
      if(id==='amend'){
        if(!s.base&&cleared(s))s.base=s.votes.slice()
      }else if(id==='revision'){
        s.revision=v;s.votes=s.base.slice()
      }else if(id.startsWith('vote-')){
        const [,idx,vote]=id.split('-')
        s.votes[idx]=s.votes[idx]===vote?'':vote
      }else s[id]=v
      s.judged=false
    }
    return ''
  }
  function mount(host){
    const one=sel=>host.querySelector(sel)
    const cmd=id=>one(`[data-oe="${id}"]`)
    const sel=id=>one(`[name="oe-${id}"]`)
    const box=id=>one(`[data-oe-slot="${id}"]`)
    const show=(id,on)=>{one(`[data-oe-pane="${id}"]`).hidden=!on}
    const mark=(id,on)=>cmd(id).setAttribute('aria-pressed',String(on))
    const cache=new Map()
    function put(id,html){
      if(cache.get(id)===html)return
      box(id).innerHTML=html;cache.set(id,html)
    }
    function paint(area,s){
      if(area==='order'){
        put('parcel',dossier(s));show('wager',!s.bet);show('opened',s.bet)
        put('letter',readOrder(s))
        for(const id of ['fixed','order'])mark('look-'+id,s.check===id)
        put('book',s.book.length?`<details><summary>前 ${s.book.length} 次交件 · 各自最后一次核对</summary><ol>${s.book.map(it=>`<li>${it}</li>`).join('')}</ol></details>`:'')
      }else if(area==='routing'){
        s.marks.forEach((v,i)=>{mark('use-'+i,v===true);mark('skip-'+i,v===false)})
        const n=marked(s.marks),r=s.trials.at(-1)
        const same=!!r&&r.watch===s.watch&&r.desc===s.desc&&r.marks.every((v,i)=>v===s.marks[i])
        put('chosen',n?`已标 ${n}/4。`:'尚未标注。')
        const head=s.empty?'先标一题。':''
        put('batch',r?tell(`${head}${same?'':'新设置未跑。以下为旧记录。'}第 ${s.trials.length} 批`,diagnose(r).summary+' '+diagnose(r).status):head)
        put('rows',ledger(s))
      }else if(area==='exec'){
        put('board',compare(s));put('event',logLine(s))
        box('event').tabIndex=-1
      }else if(area==='review'){
        const r=s.last
        show('scored',r)
        put('versions',versions(s))
        const stale=r&&(r.access!==s.access||r.act!==s.act)
        put('opinion',!r?'':tell(`${stale?'新设置未跑。以下为上次检查。':''}第 ${s.past.length} 次 · ${access[r.access]}，${behaviors[r.act]}。`,r.message))
        put('sheet',r?scoreSheet(s):'')
        put('older',s.past.length<2?'':`<details><summary>查之前每次的原始评语</summary><ol>${s.past.slice(0,-1).map(x=>`<li>${access[x.access]}，${behaviors[x.act]}。${x.message} ${x.data.score} 分，总评 ${yn(x.data.overall_pass)}。</li>`).join('')}</ol></details>`)
      }else if(area==='choir'){
        show('amend',s.base)
        for(const k of ['observe','copies'])sel(k).disabled=!!s.base
        put('signed',s.base?`<p>第一次　${decisionText({votes:s.base})}。本轮沿用已核实的逐题记录与首次交卷，只更正选中的一件事。</p>`:'')
        put('amended',s.base?`<p>${changeNote(s)}</p>`:'')
        staves(s).forEach((x,i)=>{
          put('voice-'+i,observed(s,x,i))
          for(const v in votes)mark('vote-'+i+'-'+v,s.votes[i]===v)
        })
        put('judgment',s.judged?adjudicate(s):'')
        show('next',!s.base&&cleared(s))
      }
    }
    function focus(n){
      if(!n||n.disabled||n.closest('[hidden]'))return
      n.focus({preventScroll:true})
      n.scrollIntoView({block:'center',inline:'nearest'})
    }
    const home={order:'yes',routing:'use-0',exec:'rule',review:'access',choir:'observe'}
    for(const panel of host.querySelectorAll('[data-oe-lab]')){
      const area=panel.dataset.oeLab,make=initial[area],history=[]
      const live=panel.querySelector('.oe-live')
      let state=make()
      const sync=()=>{
        paint(area,state)
        for(const el of panel.querySelectorAll('select')){
          const key=el.name.slice(3)
          if(el.value!==state[key])el.value=state[key]
        }
        cmd(area+'-undo').disabled=!history.length
      }
      function change(e){
        const picker=e.type==='change'
        const el=e.target.closest(picker?'select[name^="oe-"]':'button[data-oe]')
        if(!el||el.disabled||el.closest('[hidden]')||!panel.contains(el))return
        const id=picker?el.name.slice(3):el.dataset.oe
        const control=k=>sel(k)||cmd(k)
        let target='',undo='',status=''
        if(id===area+'-reset'){
          state=make();history.length=0
          for(const d of panel.querySelectorAll('details'))d.open=false
          target=home[area];status='本节已重开。'
        }else if(id===area+'-undo'){
          if(!history.length)return
          const prior=history.pop();state=prior.state;undo=prior.id
          status='已退回一步。'
        }else{
          if(picker){
            if(el.selectedIndex<0){el.value=state[id];return}
            if(state[id]===el.value)return
          }
          const next=JSON.parse(JSON.stringify(state))
          const book=apply(area,next,id,el.value)
          if(JSON.stringify(next)!==JSON.stringify(state)){
            history.push({state,id});state=next
          }
          if(book)target='@'+book
          if(id==='amend')target='revision'
          if(area==='routing'&&!book)status=`已标 ${marked(state.marks)} 题。`+(state.trials.length?'再跑后更新。':'')
          if(area==='review'&&picker&&id!=='packet')status='下次会取新副本。'
          if(area==='choir'&&!book)status=id==='revision'?changeNote(state):id.startsWith('vote-')?decisionText(state):'查件依据已变。'
        }
        sync()
        if(area==='exec'&&picker)status=box('board').querySelector('.oe-count').textContent
        live.textContent=status
        const destination=undo||target
        if(destination){
          const n=destination.startsWith('@')?box(destination.slice(1)):control(destination)
          focus(!n||n.disabled||n.closest('[hidden]')?control(home[area]):n)
        }else if(picker){
          const r=el.getBoundingClientRect()
          if(r.top<110||r.bottom>window.innerHeight-12)el.scrollIntoView({block:'center',inline:'nearest'})
        }
      }
      panel.addEventListener('click',change)
      panel.addEventListener('change',change)
      sync()
    }
  }
  window.studyFeatures['OAI-09']={
    title:'两个 true，交的是哪一个应用？',menu,
    render(){return first(orderStart())+routes()+commands(commandStart())+reviewing(reviewStart())+choir()},
    mount
  }
})()

