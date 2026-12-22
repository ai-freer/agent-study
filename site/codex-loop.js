// OAI-01. A local, deterministic example. No shell, files or network are accessed.
const codexLoop=(()=>{
 const menu=[
  ['loop','换图前后'],['prompt','三张 Prompt 快照'],['stream','请求与事件'],
  ['cost','缓存与压缩'],['accept','替字幕员接一次请求']
 ]
 const lead='你让 Codex 给 README 添一张图。它写完会再读一次。要是同事也在换图，<strong>模型最后读到的，还是你打开文件时看到的那一张吗？</strong>'
 const src=(anchor,label)=>`<a class="cx-cite" href="${findSrc('OAI-01').url}#${anchor}" target="_blank" rel="noopener noreferrer">${label} ${icon('out',13)}</a>`
 const controls={
  play:'M7 4 20 12 7 20Z',pause:'M8 5v14M16 5v14',restart:'M3 11A9 9 0 1 1 6 19M3 4v7h7',
  back:'M15 6l-6 6 6 6',next:'M9 6l6 6-6 6',
  human:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
  model:'M6 6h12v12H6zM9 9h6v6H9zM9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4',
  tool:'M3 4h18v16H3zM7 9l3 3-3 3m6 0h4',
  answer:'M3 4h18v13H10l-5 4v-4H3ZM7 9h10M7 13h6',
  env:'M5 3h9l5 5v13H5zM14 3v6h5M8 13h8M8 17h6',
  history:'M4 7a9 9 0 1 1-1 8M4 2v6h6M12 7v5l4 2'
 }
 function sym(k,size=18){
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" stroke="currentColor" fill="${k==='play'?'currentColor':'none'}" stroke-width="${k==='pause'?3:1.8}" stroke-linejoin="round" stroke-linecap="round"><path d="${controls[k]}"/></svg>`
 }
 // Count requests as they are sent; tool counts are attempts, including a refusal.
 const start=[
  ['human','收到任务','用户把目标交给 Codex','把客户端和服务端的架构图补到 README.md 里。','此刻只有一条委托。文件还没改，模型也还没有收到请求。',0,0],
  ['model','组装输入','Harness 发出第一次请求','POST /responses  ·  input.length = 5','Codex 准备指令、工具定义和 5 条输入。服务端把它们组织成模型可用的 Prompt。',1,0,'ask'],
  ['model','请求读取','模型提出一个工具调用','shell  ·  cat README.md','模型需要先看 README 的内容。它给出工具名和参数，是否允许读取由执行端检查。',1,0,'ask'],
  ['tool','取回文件','工具把读取结果交回 Harness','README.md  →  # Sample App','执行端读到文件，把结果配给 read_1。文件还只有标题。',1,1,'run'],
  ['model','再次推理','模型看到了工具返回的内容','POST /responses  ·  input.length = 8','原来的 5 条输入后面增加了推理项、工具请求和工具结果。模型据此请求插入 Client → Server。',2,1,'return']
 ]
 const normal=[
  ['tool','写入文件','执行端修改了 README.md','apply_patch  →  README.md 已更新','写入工具报告成功，write_2 带回了这次回执。图是否正确还需要核对。',2,2,'run'],
  ['model','请求复查','模型决定回读修改后的文件','POST /responses  ·  input.length = 11','写入结果进入下一次请求。模型要求重新读取 README，检查刚才插入的图。',3,2,'return'],
  ['tool','核对结果','工具读回新的内容','flowchart LR  ·  Client --> Server','read_3 取回了这段图表定义。回读能证明当时有这段文本，不能证明渲染效果或业务关系正确。',3,3,'run'],
  ['model','生成答复','模型根据回读结果生成回复','POST /responses  ·  input.length = 14','第 4 次推理拿到了核对结果。这次返回给用户的消息，没有新的工具请求。',4,3,'return'],
  ['answer','交还控制','第 1 个用户回合结束','已在 README.md 中补上客户端到服务端的架构图。','这轮教学推演经过 4 次推理和 3 次工具调用。对用户来说，仍然只有一次提问和一次答复。',4,3,'finish'],
  ['history','组织历史','准备接续同一条会话','14 条既有输入 ＋ 1 条上轮回复','把上轮最终答复放到历史末尾，保留此前的工具记录。此处把接收新消息和组装历史分开画。',4,3,'resume'],
  ['human','追加要求','用户补充了一个要求','图里还少了自行车棚。','这才开启新的用户回合。上轮的文件改动仍在，模型需要结合之前的对话理解这句话。',4,3,'continue'],
  ['model','带历史推理','服务端收到第二轮的第一次请求','POST /responses  ·  input.length = 16','15 条历史加上用户的新要求。自行车棚与系统的关系还不明确，模型可以先提问。',5,3,'ask'],
  ['answer','请求澄清','有时，一句追问就能结束本轮','自行车棚是一个新服务，还是图里要标注的实体？','本轮没有执行工具，文件保持上一轮的状态。收到澄清之后，才有依据继续修改。',5,3,'finish']
 ]
 const blocked=[
  ['tool','写入受阻','执行端拒绝了这次写入','apply_patch  →  目录只读','模型提出了改动，但写入没有生效。将失败结果原样关联到这次调用，不自动扩大权限。',2,2,'run'],
  ['model','重新判断','模型拿到的是一次失败','POST /responses  ·  input.length = 11','返回值表明文件没改。在这条模拟路径中，Codex 停止尝试，告诉用户需要解决的条件。',3,2,'return'],
  ['answer','交还控制','回合结束，任务仍未交付','README.md 所在目录只读，未写入架构图。','界面显示了答复，文件没有变化。比较两条路径时，请分开核对回合是否结束、目标是否达成。',3,2,'finish']
 ]

 // A read has a sampling time. Nothing later mutates the copy in read_3.
 const edits={none:'同事不换图',early:'同事在回读前换图',late:'同事在回读后、下次请求前换图'}
 const guesses={server:'Client → Server',queue:'Client → Queue',empty:'只有原来的标题',stop:'没有第 4 次请求'}
 function trace(denied,edit){
  if(denied)return start.concat(blocked)
  if(edit==='none')return start.concat(normal)
  const early=edit==='early'
  return start.concat(normal.slice(0,2),[
   ['tool','回读取样','工具读回一份副本','read_3  ·  '+guesses[early?'queue':'server'],
    early?'同事刚把箭头改指 Queue。工具在换图之后才读取，回件记录了新版本。':'回读发生在换图之前。工具拿到 Client → Server。此刻还没把这份副本送给模型。',3,3,'run'],
   ['model','提交回读','第 4 次请求带着回件发出了','POST /responses  ·  input.length = 14',
    early?'模型收到 Client → Queue，与自己刚才写的不同。工具会报告读到的文字，不会代替两位编辑决定保留哪一版。':'同事现在把文件改成了 Client → Queue。刚才的 read_3 仍写着 Client → Server。这份回件随请求发出，模型没有收到换图消息。',4,3,'return'],
   ['answer','交还控制','第 1 个用户回合结束',
    early?'写入时指向 Server，回读时已指向 Queue。要保留哪一个？':'我写入后回读到 Client → Server。',
    early?'这次追问指出了两份证据的冲突。文件里仍是同事的版本。':'这句话如实描述了回读结果。要断言此刻的内容，还得重新核对文件。',4,3,'finish']
  ])
 }
 const scenario=(denied,edit)=>denied?'写入被拒':edits[edit]
 function observed(i,denied,edit){
  const changed=!denied&&((edit==='early'&&i>=7)||(edit==='late'&&i>=8))
  const file=i<5||denied?'empty':changed?'queue':'server'
  const copy=i<7||denied?null:edit==='early'?'queue':'server'
  return {file,copy,submitted:i>=8?copy:null}
 }
 function evidence(i,denied,edit){
  const {file,copy,submitted}=observed(i,denied,edit)
  let known='请求还没有发出。'
  if(i>=1)known='只知道任务目标，还没收到文件内容。'
  if(i===3)known='工具已读到文件。它的内容将在下次推理时送入。'
  if(i===4)known='看到了原文件，提出插图请求。'
  if(i===5)known='只看到了原文件。下一次请求才会带回'+(denied?'被拒原因。':'写入回执。')
  if(i>=6)known=denied?'收到拒绝信息，无法声称已写入。':'收到写入回执，尚未看到回读的正文。'
  if(i===7&&!denied)known='已经收到写入回执。回读的文字尚未送给模型。'
  if(submitted)known='输入里带着 '+guesses[submitted]+'。尚未验证渲染效果。'
  if(i>=12)known='上轮回读到 Client → Server。还收到了用户补充的自行车棚要求。'
  return `<div data-concept="env"><small>模拟文件 · README.md</small><code># Sample App</code>
    ${file==='empty'?'<p>只有标题，尚无架构图。</p>':'<div class="cx-added"><span>图表定义</span><b>'+guesses[file]+'</b></div>'}</div>
    <div data-concept="tool"><small>回读副本${!denied&&i>=6?' · read_3':''}</small><p>${copy?guesses[copy]:denied&&i>=6?'没有提出回读。':i===6?'已提出回读，还没取到内容。':'还没有回件。'}</p></div>
    <div data-concept="model"><small>最近一次提交给模型的输入</small><p>${known}</p></div>`
 }
 function forecastMarkup(){
  return `<div class="cx-forecast">
   <p>原定画 <b>Client → Server</b>。如果写入成功，同事可以把箭头改指 <b>Queue</b>。按计划，前三次推理分别提出读取、写入、回读。</p>
   <div class="cx-settings">
    <label>同事何时换图<select data-edit>${Object.entries(edits).map(([id,t])=>`<option value="${id}">${t}</option>`).join('')}</select></label>
    <label><input type="checkbox" data-denied>模拟写入被拒</label>
   </div>
   <div class="cx-question" role="group" tabindex="-1" aria-labelledby="cx-prompt" aria-describedby="cx-mode">
    <p id="cx-mode" role="status"></p>
    <b id="cx-prompt">第 4 次模型请求能带回哪一版？</b>
    <div class="cx-guesses">${Object.entries(guesses).map(([id,t])=>`<button data-guess="${id}" aria-pressed="false">${t}</button>`).join('')}</div>
    <button data-forecast>先预判，暂不看后续步骤</button>
   </div>
   <div class="cx-resolve" role="status" aria-atomic="true"></div>
   <details class="cx-record" hidden><summary></summary><ol></ol></details>
  </div>`
 }
 function report(caseRun){
  const {denied,edit,guess,revisit}=caseRun
  const {file,copy,submitted}=observed(denied?7:8,denied,edit)
  const outcome=submitted||'stop'
  const why=denied?'第 3 次请求收到 write_2 的拒绝信息，随后交还控制。工作区没有新图。':
   edit==='early'?'同事先改图，工具后取样。写入回执和回读内容可以不同。':
   edit==='late'?'工具先取样，同事后改图。文件变了，已经取走的回件没有变。':
   '工具在写入后读了一次。换一下同事动手的时间，看看这份回件会不会变。'
  const verdict=guess===outcome?'判断相符。':denied?'再看拒绝后走了几步。':guess==='stop'?'核对已发出的请求数。':guess==='empty'?'查查两次读取的编号。':'再查取样时点。'
  const label=`${scenario(denied,edit)} · 第 ${denied?8:9} 步。${guess?(revisit?'复判':'预判')+'时你选了“'+guesses[guess]+'”。'+verdict:'自由观摩，未作答。'}`
  return `<b>${label}</b><dl class="cx-witness">
    <div data-concept="env"><dt>此时的文件</dt><dd>${guesses[file]}</dd></div>
    <div data-concept="tool"><dt>${copy?'回件 read_3':'回读'}</dt><dd>${copy?guesses[copy]:'未发起回读'}</dd></div>
    <div data-concept="model"><dt>第 4 次请求</dt><dd>${submitted?'input[13] · '+guesses[submitted]:'未发出'}</dd></div>
   </dl><p>${why}</p>`
 }
 const concepts={human:'人',model:'模型',tool:'工具',history:'上下文',env:'外部环境'}
 function colorKey(node){return node==='answer'?'human':node==='history'?'context':node}
 function legend(){
  return `<div class="cx-key" role="group" aria-label="图例">${Object.entries(concepts).map(([node,label])=>
    `<span data-concept="${colorKey(node)}">${sym(node,15)}${label}</span>`).join('')}</div>`
 }
 // Arrows carry the source's color. A dashed path carries a result or conversation history.
 const edges=[
  ['ask','human','M201 67H264'],
  ['run','model','M453 67H516'],
  ['read','tool','M599 102V168'],
  ['reply','env','M625 172V106',true],
  ['push','tool','M519 83H497Q485 83 485 95V194Q485 206 473 206H456',true],
  ['return','context','M360 171V106'],
  ['finish','model','M267 83H247Q235 83 235 95V194Q235 206 223 206H204',true],
  ['resume','human','M201 222H264',true],
  ['continue','context','M360 241V258Q360 270 348 270H20Q6 270 6 256V79Q6 67 14 67',true]
 ]
 const actors=[
  ['human','用户输入','委托任务'],['model','模型推理','判断下一步'],['tool','工具执行','按权限调用'],
  ['answer','回复用户','交还控制'],['history','上下文','追加记录'],['env','外部环境','README.md']
 ]
 function diagram(){
  return `<div class="cx-map" role="group" aria-label="选择流程节点可跳转到相应步骤。模型请求工具，工具访问工作区，结果进入上下文后再提交给模型。">
  <svg class="cx-wires" viewBox="0 0 720 282" preserveAspectRatio="none" aria-hidden="true">
   <defs>${Object.keys(concepts).map(colorKey).map(c=>
     `<marker id="cx-tip-${c}" markerWidth="5" markerHeight="6" viewBox="0 0 5 6" refX="4" refY="3" orient="auto"><path d="M0 0L5 3L0 6Z" fill="var(--sem-${c}-line)"/></marker>`
   ).join('')}</defs>
   <g fill="none" stroke-width="1.5" stroke-linecap="round">
   ${edges.map(([key,c,path,dashed])=>`<path class="${['resume','continue'].includes(key)?'cx-multi':''}" stroke="var(--sem-${c}-line)" marker-end="url(#cx-tip-${c})" data-edge="${key}" d="${path}"${dashed?' stroke-dasharray="4 4"':''}/>`).join('')}
   </g>
  </svg>
  ${actors.map(([key,title,sub])=>`<button class="cx-actor cx-${key}" type="button" data-node="${key}" data-concept="${colorKey(key)}"><span>${sym(key,17)}${title}</span><small>${sub}</small></button>`).join('')}
  <span class="cx-edge-label cx-send">委托</span>
  <span class="cx-edge-label cx-call">请求</span>
  <span class="cx-edge-label cx-give">答复</span>
  <span class="cx-edge-label cx-again">再推理</span>
  <span class="cx-edge-label cx-add">回填</span>
  <span class="cx-edge-label cx-access">读写</span>
  </div>`
 }
 function activeParts(frame,denied,i){
   const [node,,,,,,,edge]=frame
   if(edge==='run')return denied&&i===5
     ? {nodes:['tool'],paths:['run']}
     : {nodes:['tool','env'],paths:['run','read','reply']}
   if(edge==='return')return {nodes:['history','model'],paths:['push','return']}
   if(edge==='finish')return {nodes:['model','answer'],paths:['finish']}
   if(edge==='ask'&&i===2)return {nodes:['model'],paths:['run']}
   if(edge==='ask'&&i===12)return {nodes:['history','model'],paths:['ask','return']}
   return {nodes:[node],paths:edge?[edge]:[]}
 }
 function playerMarkup(){
  return `<section id="loop">
   <h2>同事换图，回件跟着变吗？</h2>
   <figure class="cx-player" aria-label="Codex 执行过程模拟">
    ${forecastMarkup()}
    <div class="cx-stage">
     <div class="cx-toolbar">
      <div class="cx-views" role="group" aria-label="选择回放路径"><button data-view="0" aria-pressed="true">单轮循环</button><button data-view="1" aria-pressed="false">原例多轮接续</button></div>
      <button data-move="play">${sym('play',14)}播放</button>
     </div>
     ${legend()}
     ${diagram()}
     <div class="cx-counts"></div>
    </div>
    <div class="cx-player-bottom">
     <div class="cx-strip"><button data-move="prev" aria-label="上一步">${sym('back')}</button>
     <div class="cx-seek" role="group" aria-label="跳到执行步骤"></div>
     <button data-move="next">下一步 ${sym('next',15)}</button></div>
     <div class="cx-story" aria-live="polite" aria-atomic="true"></div>
     <div class="cx-options">
      <button data-move="clear">清空推演</button>
      <button data-move="restart">${sym('restart',16)}从头开始</button>
     </div>
     <details class="cx-inspect"><summary>对照这一刻的文件、回件与模型输入</summary><div class="cx-evidence"></div></details>
    </div>
   </figure>
   <div class="cx-caption"><span>重绘 1、2 · 归档第 46、60 行引图</span>${src('the-agent-loop','对照原图')}</div>
   <p>原文第 54–62 行把从用户提问到交还控制的过程称作一个 <strong>turn</strong>，同一条会话（thread）可有多轮。模型请求调用工具，Codex 检查条件、执行并回传结果。虚线传递结果或历史，实线表示新的请求。用户不需要为每次工具调用再发一条消息。回到原例试试多轮接续，上一轮答复和下一轮提问会一同带走。</p>
   <p class="cx-links"><a href="#source/OAI-01/s2-1">完整精读 · 回合怎样结束</a><a href="#learn/1/4/sec-4-4">产品 · 接手时该查什么</a></p>
   <p>原文展示了读取 README 的调用、最终回复和用户的下一条消息。这里补画了写入、回读、同事换图、澄清和拒绝分支。执行程序称为 Harness。每次请求发出时累计推理次数，工具尝试包括被拒的那次。所有操作只在本页推演，未执行命令或修改文件。</p>
  </section>`
 }
 function keepVisible(origin,out){
  const start=origin.getBoundingClientRect(),end=out.getBoundingClientRect()
  const top=Math.max(0,$('header')?.getBoundingClientRect().bottom||0)+8
  if(Math.min(start.top,end.top)<top||Math.max(start.bottom,end.bottom)>innerHeight-12){
   // Restart sits below its story. Keep the focused control on screen in both orders.
   origin.scrollIntoView({block:end.top<start.top?'end':'start',behavior:'instant'})
  }
 }
 function mountPlayer(){
  const board=$('.cx-player')
  const get=s=>board.querySelector(s)
  const denied=get('[data-denied]'),edit=get('[data-edit]'),archive=get('.cx-record')
  const forecast=get('[data-forecast]'),mode=get('#cx-mode'),seen=new Set()
  let frames=trace(false,'none'),i=0,playing=false,tick,records=[],waiting=false
  const boundary=()=>denied.checked?5:6
  const currentCase=()=>scenario(denied.checked,edit.value)
  function prompt(){
   pause()
   const question=get('.cx-question')
   question.focus({preventScroll:true})
   keepVisible(question,forecast)
   return false
  }
  function describe(){
   const known=seen.has(currentCase())
   const note=waiting?(known?'再次判断':'待预判')+' · '+currentCase()+'。'+
    (denied.checked?'假设写入被拒后不重试。':'')+'下图可回看前 '+(boundary()+1)+' 步。选一项，或直接看演示。':
    known?'已看过这场结果。可自由回放，改选记作复判。':'可以先猜，也可在下图自由观摩原例。换条件时，回放会停下来等你判断。'
   if(mode.textContent!==note)mode.textContent=note
   forecast.textContent=waiting?'只看演示，不作答':known?'重新判断，先收起结果':'先预判，暂不看后续步骤'
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  function motionPreference(){
   const play=get('[data-move="play"]')
   if(reduced.matches)pause()
   play.disabled=reduced.matches
   play.title=reduced.matches?'已开启减少动态效果，请用上一步或下一步查看':waiting?'回到问题，作答或选只看演示后可播放':'播放执行回放'
  }
  function attach(){
   motionPreference()
   reduced.addEventListener('change',motionPreference)
  }
  function pause(){
   playing=false
   clearTimeout(tick)
   get('[data-move="play"]').innerHTML=sym('play',14)+'播放'
  }
  function buildSeek(){
   get('.cx-seek').innerHTML=frames.map((f,j)=>`<button data-frame="${j}" aria-label="第 ${j+1} 步，${f[1]}" title="${j+1} · ${f[1]}"><i></i></button>`).join('')
  }
  function show(index){
   if(waiting&&index>=frames.length)return prompt()
   const status=get('.cx-resolve')
   if(!status.childElementCount&&status.textContent)status.replaceChildren()
   i=Math.max(0,Math.min(frames.length-1,index))
   if(i>boundary())seen.add(currentCase())
   describe()
   const [node,,title,msg,body,calls,tools]=frames[i]
   const multi=i>=10,denied=get('[data-denied]').checked
   const end=!waiting&&i===frames.length-1
   if(end)pause()
   const state=denied&&i>=5?'未写入':observed(i,denied,edit.value).file==='queue'?'已换图':i>=7?'已回读':i>=5?'已写入':'未修改'
   board.classList.toggle('cx-outer',multi)
   board.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',Boolean(+b.dataset.view)===multi))
   const {nodes,paths}=activeParts(frames[i],denied,i)
   get('.cx-map').classList.toggle('cx-stepping',i>0)
   board.querySelectorAll('[data-node]').forEach(el=>{
    const key=el.dataset.node
    const visit=frames.findIndex((f,j)=>activeParts(f,denied,j).nodes.includes(key))
    const following=frames.findIndex((f,j)=>j>i&&activeParts(f,denied,j).nodes.includes(key))
    const dest=following<0?visit:following
    el.classList.toggle('now',nodes.includes(key))
    el.classList.toggle('cx-seen',visit>=0&&visit<i)
    el.setAttribute('aria-label',actors.find(a=>a[0]===key)[1]+(dest<0?'，回到预判':'，查看第 '+(dest+1)+' 步'))
    if(dest<0)delete el.dataset.target
    else el.dataset.target=dest
   })
   get('.cx-human small').textContent=multi?'补充要求':'委托任务'
   get('.cx-env small').textContent=denied&&i>=5?'未写入':'README.md'
   board.querySelectorAll('[data-edge]').forEach(el=>el.classList.toggle('now',paths.includes(el.dataset.edge)))
   board.querySelectorAll('[data-frame]').forEach((el,j)=>{
    el.setAttribute('aria-pressed',j===i)
    if(j===i)el.setAttribute('aria-current','step')
    else el.removeAttribute('aria-current')
    el.classList.toggle('past',j<i)
   })
   get('.cx-counts').innerHTML=`<span>${i===10?"回合衔接":multi?"第 2 轮":"第 1 轮"}</span><span>累计推理 ${calls}</span><span>累计工具调用 ${tools}</span><span>文件${state}</span>`
   get('[data-move="prev"]').disabled=i===0
   get('[data-move="next"]').innerHTML=end?'再看一次':waiting&&i===boundary()?'回到预判':('下一步 '+sym('next',15))
   get('.cx-story').innerHTML=`<div class="cx-title"><small>${String(i+1).padStart(2,'0')} / ${waiting?'?':frames.length}</small><b>${title}</b></div>
    <div data-concept="${colorKey(node)}" class="cx-quote ${['human','answer'].includes(node)?'':'cx-mono'}">${esc(msg)}</div>
    <p>${body}</p>`
   get('.cx-evidence').innerHTML=evidence(i,denied,edit.value)
   return true
  }
  function advance(){
   if(!playing)return
   if(!board.isConnected||document.hidden||board.getBoundingClientRect().bottom<0||board.getBoundingClientRect().top>innerHeight||$('dialog[open]')){pause();return}
   show(i+1)
   if(playing)tick=setTimeout(advance,4300)
  }

  function switchPath(blocked,when,step,ask=false){
   pause()
   denied.checked=blocked
   edit.disabled=blocked
   edit.value=blocked?'none':when
   waiting=ask
   motionPreference()
   get('.cx-resolve').replaceChildren()
   for(const b of board.querySelectorAll('[data-guess]'))b.setAttribute('aria-pressed',false)
   archive.hidden=waiting||!records.length
   if(archive.hidden)archive.open=false
   frames=trace(blocked,edit.value)
   // Future titles, step counts and actor destinations all come from this same list.
   if(waiting)frames=frames.slice(0,boundary()+1)
   buildSeek();show(waiting?boundary():step)
  }
  function goToSuccess(step,event){
   if(waiting){event?.preventDefault();return prompt()}
   switchPath(false,'none',step)
   return true
  }
  function predict(choice,fromLog=false){
   const {denied:blocked,edit:when,guess}=choice
   if(!fromLog)choice={...choice,revisit:seen.has(currentCase())}
   switchPath(blocked,when,blocked?7:8)
   const btn=guess?get('[data-guess="'+guess+'"]'):forecast
   if(guess)btn.setAttribute('aria-pressed',true)
   const out=get('.cx-resolve')
   out.innerHTML=report(choice)
   if(guess&&!fromLog){
    const entry=document.createElement('li')
    entry.innerHTML=report(choice)+`<button data-rerun="${records.length}">回看第 ${records.length+1} 次</button>`
    archive.querySelector('ol').prepend(entry)
    records.push(choice)
    archive.hidden=false
    archive.querySelector('summary').textContent='对照刚才的判断 · '+records.length+' 次'
   }else if(fromLog){
    archive.open=false
    btn.focus({preventScroll:true})
   }
   keepVisible(btn,out)
  }
  function reveal(){
   const stage=get('.cx-stage'),rect=stage.getBoundingClientRect()
   if(get('.cx-story').getBoundingClientRect().bottom>innerHeight||rect.top<$('header').offsetHeight)stage.scrollIntoView({block:'start',behavior:'instant'})
  }
  board.onclick=e=>{
   const b=e.target.closest('button')
   if(!b)return
   const {move,view,frame}=b.dataset
   if(move==='play'&&waiting)return prompt()
   if(move==='play'&&!playing&&!reduced.matches){
    if(i===frames.length-1)show(0)
    reveal()
    playing=true
    b.innerHTML=sym('pause',14)+'暂停'
    tick=setTimeout(advance,2300)
    return
   }
   pause()
   if(b===forecast){
    if(waiting)predict({denied:denied.checked,edit:edit.value})
    else{
     switchPath(denied.checked,edit.value,0,true)
     prompt()
    }
   }else if(b.hasAttribute('data-guess')){
    predict({denied:denied.checked,edit:edit.value,guess:b.dataset.guess})
   }else if(b.hasAttribute('data-rerun')){
    if(waiting)return prompt()
    predict(records[+b.dataset.rerun],true)
   }
   else if(move==='clear'){
    records=[]
    seen.clear()
    archive.querySelector('ol').replaceChildren()
    archive.querySelector('summary').textContent=''
    archive.hidden=true
    archive.open=get('.cx-inspect').open=false
    switchPath(false,'none',0)
    get('.cx-resolve').textContent='推演已清空。回到原例的第一步。'
    edit.focus({preventScroll:true});keepVisible(edit,get('.cx-resolve'))
   }else if(view!==undefined){
    if(view==='1'){if(!goToSuccess(10))return}
    else show(0)
    reveal()
   }else if(b.hasAttribute('data-node')){
    if(!b.hasAttribute('data-target'))return prompt()
    if(!show(+b.dataset.target))return
   }else if(frame!==undefined){if(!show(+frame))return}
   else if(move==='prev'){
    show(i-1)
    if(i===0)get('[data-frame="0"]').focus({preventScroll:true})
   }
   else if(move==='next'){if(!show(!waiting&&i===frames.length-1?0:i+1))return}
   else if(move==='restart')show(0)
   if(b.hasAttribute('data-node')||frame!==undefined||['prev','next','restart'].includes(move)){
    keepVisible(i===0&&move==='prev'?get('[data-frame="0"]'):b,get('.cx-story'))
   }
  }
  edit.onchange=denied.onchange=e=>{
   switchPath(denied.checked,edit.value,0,true)
   keepVisible(e.target,get('#cx-prompt'))
  }
  board.onkeydown=e=>{
   if(e.target.closest('.cx-forecast,summary')||e.altKey||e.ctrlKey||e.metaKey)return
   if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return
   e.preventDefault();pause()
   if(!show(i+(e.key==='ArrowRight'?1:-1)))return
   const target=get('[data-frame="'+i+'"]')
   target.focus({preventScroll:true})
   keepVisible(target,get('.cx-story'))
  }
  buildSeek();show(0)
  return {pause,goToSuccess,attach,dispose(){pause();reduced.removeEventListener('change',motionPreference)}}
 }

 // Preserve the server/client boundary in all three diagrams. The last snapshot
 // expands two additional tool cycles for the teaching example above.
 const stack=[
  ['system','系统消息','服务端','由服务端加入。客户端在这次请求里没有传入这一项。'],
  ['field','工具定义','tools','这是请求字段，不是 input 里的一条开发者消息。客户端声明模型可请求哪些工具及参数格式。例如本地 shell、计划工具、服务端搜索和 MCP 工具。列出工具不代表每次调用都获准。'],
  ['field','基础指令','instructions','Codex 选择模型配套指令，或读取指定的指令文件。它可在服务端形成系统或开发者消息。这里按当时示例排在工具之后。'],
  ['developer','权限说明','input[0]','介绍本地 shell 的沙盒范围和审批条件。原文提醒，MCP 服务需要自己落实权限控制，不能从这段说明推断它受同一沙盒约束。'],
  ['developer','开发者补充要求','input[1]','本例包含可选的 developer_instructions。只有配置后才会出现这一条。'],
  ['user','项目指引与技能说明','input[2]','可选。Codex 汇集适用的项目规则和技能说明。角色是 user，来源可能是项目文件。原文第 171 行的 32 KiB 是沿项目路径收集指令的默认上限。'],
  ['user','环境信息','input[3]','描述工作目录和所用的 shell。环境变化会影响后续命令如何解释路径。'],
  ['user','本次用户委托','input[4]','用户亲自输入的任务是「给 README 加一张架构图」。这才是对话框里的那句话。'],
  ['模型输出','reasoning','input[5]','第一次响应的第 1 项。下次请求带回这条推理项。这里只标记类型，不展示或推测模型的内部思考内容。'],
  ['模型输出','function_call','input[6]','第一次响应的第 2 项。模型请求 shell 读取 README.md。示意编号 read_1 用来与执行结果配对。这一项只说明模型提出了请求。'],
  ['工具回件','function_call_output','input[7]','工具读到文件后，Harness 把文件内容和 read_1 一起追加。第一次响应只有前面两项模型输出，模型要等第二次请求才看到这份回件。'],
  ['合计 3 项','写入工具往返','input[8…10]','第 3 次请求带回两项模型输出和一份工具回件。[8] 是推理项，[9] 是写入请求，[10] 是写入回执。后两者共用 write_2。写入成功时还没有回读的新正文。'],
  ['合计 3 项','回读工具往返','input[11…13]','第 4 次请求带回两项模型输出和一份工具回件。[11] 是推理项，[12] 是回读请求，[13] 是读到的文字。后两者共用 read_3。原例无人换图，input[13] 记下 Client → Server。'],
  ['assistant','上一轮最终答复','input[14]','助手告诉用户已添加客户端和服务端的架构图。该消息和上轮工具记录一起留在会话里。'],
  ['user','下一轮用户补充','input[15]','用户指出架构图里少了自行车棚。这个新要求会连同之前的上下文一起交给模型。']
 ]
 // Prompt roles label API records. The tint identifies what a record describes.
 const stackConcept=['context','tool','context','context','context','context','env','human','model','model','tool','context','context','model','human']
 const shots=[
  ['首次请求',5,8,7,'初始 Prompt','服务端排好开头三项，Codex 提交的 input 紧跟在后面。示例包含两条可选指引。'],
  ['工具返回',8,11,10,'把结果送回模型','第一次请求的整个 Prompt 仍在开头。模型输出两项，执行端补一份工具回件，所以 input 从 5 项增到 8 项。'],
  ['用户追问',16,19,14,'开始下一个回合','沿无人换图的路径，三次工具往返各有两项模型输出和一份工具回件。写入与回读各合成一行。最后再加上轮答复和用户的新要求。']
 ]
 function snapshots(){
  return `<section id="prompt"><h2>一句话背后，模型收到了什么？</h2>
   <p>下面的快照和事件流只看<strong>写入成功、同事没有换图</strong>的原例。点一行查它的出处。切到下一张，把开头展开，看看能逐项对上多长的一段。</p>
   <figure class="cx-snap">
    <div class="cx-switch" role="group" aria-label="选择 Prompt 快照">${shots.map(([name],i)=>`<button data-shot="${i}" aria-pressed="${i===0}"><small>快照 ${i+1}</small>${name}</button>`).join('')}</div>
    <div class="cx-totals"></div>
    ${legend()}
    <div class="cx-stack"><div class="cx-rows"></div><div class="cx-focus" aria-live="polite"></div></div>
    <figcaption>条数按本例完整展开。input 从 0 编号，input[7] 是第 8 条。两项可选指引和每次工具往返产生的条目都会影响长度。Token 数要另算。</figcaption>
   </figure>
   <div class="cx-caption"><span>重绘 3–5 · 第 209、262、305 行引图</span><span>${src('building-the-initial-prompt','快照 1')}　${src('the-first-turn','快照 2、3')}</span></div>
   <p>这里有两层顺序。客户端提交 <code>tools</code>、<code>instructions</code> 和 <code>input</code>，服务端决定开头三项怎样排列。第一张图里，<strong>8 个逻辑项中只有 5 个来自 input</strong>，其中又只有最后一条是用户刚刚打的字。</p>
   <p>第二、三张图里的 <code>reasoning</code> 与工具记录属于条目类型，这里没有给它们硬加对话角色。看第 233–264 行，作者特意假设这次响应有两项输出。换一次响应，新增项数也可能变。</p>
   <details class="cx-note cx-schema"><summary>服务端定序与消息角色怎么分？</summary>
    <p>第 79–91、150–188 行说明，消息角色的优先级依次是 system、developer、user、assistant。环境信息和你打的字都可能是 user。工具声明来自客户端，不能当作你授权过的动作。</p>
    <p>第 209–211 行把前三项的次序交给 OpenAI 服务端，其中只有系统消息的内容也由服务端决定。第 322 行把模型专属指令放在第三项。图示按这段文字和精读第 2.3 节复原，兼容接口可以另有安排。归档保留了五处引图文字，没有收录图像，重绘只还原能核实的关系。</p>
    <p>第 171 行的 32 KiB 是从项目根目录沿途收集指令的默认上限。<a href="#source/OAI-02/s2">另一个团队的仓库</a>用约 100 行做文档入口。两篇没有测量把同一份指令从前者缩到后者的效果。</p>
   </details>
   <p class="cx-links"><a href="#source/OAI-01/s2-3">初始 Prompt 的来源</a><a href="#source/OAI-01/s3-2">五处引图位置</a></p>
  </section>`
 }
 function mountShots(goToSuccess){
  const board=$('.cx-snap')
  let index=0,expanded=false
  const rows=$('.cx-rows'),focus=$('.cx-focus')
  function group(title,a,b){
   return `<div class="cx-group"><small>${title}</small>${stack.slice(a,b).map(([role,name],j)=>`
    <button data-stack="${a+j}" data-concept="${stackConcept[a+j]}" aria-pressed="false"><span class="cx-role">${role==='field'?'字段':role}</span><span>${name}</span></button>`).join('')}</div>`
  }
  function detail(idx){
   const [role,title,field,desc]=stack[idx]
   const chosen=rows.querySelector('[data-stack="'+idx+'"]')
   rows.querySelectorAll('[data-stack]').forEach(b=>b.setAttribute('aria-pressed',b===chosen))
   focus.dataset.concept=stackConcept[idx]
   focus.innerHTML=`<small>${field}　·　${role==='field'?'请求字段':role}</small><b>${title}</b><p>${desc}</p>`
   if(matchMedia('(max-width: 620px)').matches){
    chosen.after(focus)
   }else board.querySelector('.cx-stack').append(focus)
  }
  function draw(idx){
   index=idx
   const [,inputs,count,picked,title,description]=shots[idx]
   const step=[2,5,13][idx]
   board.querySelectorAll('[data-shot]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.shot===idx))
   $('.cx-totals').innerHTML=`<div><b>${title}</b><span>input ${inputs} 项 · Prompt ${count} 项</span></div><p>${description}</p><a href="#source/OAI-01/loop" class="cx-to-player" data-jump-step="${step}">${sym("back",14)}回到原例第 ${step} 步</a>`
   const old=idx>0?`<button class="cx-collapsed" data-sequence aria-expanded="${expanded}"><span class="cx-stripes" aria-hidden="true">${stackConcept.slice(0,8).map(c=>`<i data-concept="${c}"></i>`).join('')}</span>初始 8 项 · 顺序不变 ${sym(expanded?'back':'next',14)}</button>`:''
   rows.innerHTML=old+(!idx||expanded?group('服务端安排顺序',0,3)+group('Codex 准备的 input',3,7)+group('用户输入',7,8):'')+
    (idx===1?group('本次追加 · 3 项',8,11):'')+
    (idx===2?group('首次读取 · 3 项',8,11)+group('继续执行 · 2 × 3 项',11,13)+group('跨轮追加 · 2 项',13,15):'')
   detail(picked)

  }
  board.onclick=e=>{
   const step=e.target.closest('[data-jump-step]')
   if(step){goToSuccess(Number(step.dataset.jumpStep)-1,e);return}
   const b=e.target.closest('button')
   if(!b)return
   if(b.hasAttribute('data-shot')){expanded=false;draw(+b.dataset.shot);keepVisible(b,$('.cx-totals'))}
   if(b.hasAttribute('data-stack')){detail(+b.dataset.stack);if(layout.matches)keepVisible(b,focus)}
   if(b.hasAttribute('data-sequence')){
    const oldChoice=+rows.querySelector('[data-stack][aria-pressed=true]').dataset.stack
    expanded=!expanded
    draw(index)
    if(rows.querySelector('[data-stack="'+oldChoice+'"]'))detail(oldChoice)
    const chosen=rows.querySelector('[data-sequence]')
    chosen.focus({preventScroll:true});keepVisible(chosen,chosen)
   }
  }
  const layout=matchMedia('(max-width: 620px)')
  const realign=()=>detail(+rows.querySelector('[data-stack][aria-pressed=true]').dataset.stack)
  draw(0)
  return {
   attach(){realign();layout.addEventListener('change',realign)},
   dispose(){layout.removeEventListener('change',realign)}
  }
 }

 // Redacted, short teaching payloads. Field relationships, not replayable API calls.
 const wire=[
  ['提交请求','Codex → Responses API','将任务和边界一起送出','API 请求中有基础指令、可用工具和输入列表。示意只展开其中一条消息。模型把输入转成 token，生成时又逐步输出 token。',`POST /responses
{
  "instructions": "…",
  "tools": [{"type":"function","name":"shell", …}],
  "input": [
    …,
    {"role":"user","type":"message",
     "content":[{"type":"input_text",
       "text":"为 README 添加架构图"}]}
  ]
}`],
  ['模型返回','Responses API → Codex','一条响应结束了，任务还在继续','SSE 让客户端边收到边处理。这里输出的是工具调用。response.completed 只结束了这一条响应，文件还没有被读取。',`response.output_item.done
  item.type = reasoning
response.output_item.done
  item.type = function_call
  item.name = shell
  item.call_id = read_1
  item.arguments =
    '{"command":["cat","README.md"]}'
response.completed`],
  ['工具回填','Codex → Responses API','怎样知道结果属于哪次调用？','对照 read_1。它同时出现在请求和结果里。Harness 保留前面的输入，把返回项和工具结果追加到下一次请求。',`input[5]  reasoning
input[6]  function_call
          call_id = read_1
          name    = shell
input[7]  function_call_output
          call_id = read_1
          output  = "# Sample App…"`],
  ['答复用户','Responses API → Codex → 用户','等到有了最终消息再交还控制','省略中间写入与复查。界面可以逐段呈现文字。这里最终输出是答复，且没有待执行的工具调用，本轮可以收尾。',`response.output_text.delta
  delta = "已添加"
response.output_text.delta
  delta = "架构图。"
response.output_text.done
  text  = "已添加架构图。"
response.completed`]
 ]
 function stream(){
  return `<section id="stream"><h2>收到 completed，为什么还没做完？</h2>
  <p>原文里的 CLI 通过 Responses API 请求模型，响应则是一串 SSE 事件。读一次文件，至少要分清谁提出请求、谁执行、结果配给哪一条调用。</p>
  <figure class="cx-wire">
   <div class="cx-wire-options" role="group" aria-label="查看不同阶段的请求与事件">${wire.map((item,i)=>`<button data-wire="${i}" aria-pressed="${i===1}">${item[0]}</button>`).join('')}</div>
   ${legend()}
   <div class="cx-event" aria-live="polite"></div>
   <figcaption>根据原文摘取关键字段并改写示例值，省略非必要参数。仅用于理解请求关系。</figcaption>
  </figure>
  <div class="cx-caption"><span>第 217–275 行 · 第一个回合</span>${src('the-first-turn','对照事件流')}</div>
  <p>例子中，<code>output_text.delta</code> 让屏幕逐段出字。下一次请求要续上的是已经形成的条目。第一次响应结束时只有推理项和工具请求，执行端还要补一份工具结果。最后一次响应结束时已有面向用户的答复，也没有悬着的调用，CLI 才把光标交还用户。</p>
  <details class="cx-note cx-original"><summary>对读原文里的 5 ＋ 3 项</summary>
   <p>第 239 行保留旧 input 的 5 项。第 241 行开始一项 <code>reasoning</code>。第 249、255 行分别是 <code>function_call</code> 与 <code>function_call_output</code>，两处编号都缩写作 <code>call_8675309…</code>。这里写作 <code>read_1</code>。本页只标推理项的类型，不展示或猜测内容。</p>
   <p>第 105–111 行把命令参数示为数组，第 251 行片段却用了字符串。第 242–245 行的摘要对象也少了花括号。这里用数组说明字段关系，片段不能照抄成可运行请求。第 275–302 行另列上一轮的助手消息和新一轮的用户消息，两项的外层类型都是 <code>message</code>。</p>
   <p><a href="#source/OAI-01/s2-4">精读 · SSE 与回填</a>　<a href="#source/OAI-12">对照托管循环中谁来回填</a></p>
  </details></section>`
 }
 function mountStream(){
  function view(i){
   const [,who,title,note,code]=wire[i]
   $$('[data-wire]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.wire===i))
   const text=esc(code).replace(/read_1|response\.completed|function_call_output|response\.output_text\.done|shell|README|# Sample App|\buser\b|\binput\b|\binstructions\b/g,key=>{
    const c=key==='user'?'human':key==='input'||key==='instructions'?'context':
     key==='README'||key==='# Sample App'?'env':key==='read_1'||key==='function_call_output'||key==='shell'?'tool':'model'
    return `<mark data-concept="${c}">${key}</mark>`
   })
   $('.cx-event').innerHTML=`<div><small>${who}</small><pre>${text}</pre></div><div><b>${title}</b><p>${note}</p></div>`
  }
  $$('[data-wire]').forEach(b=>b.onclick=()=>{view(+b.dataset.wire);keepVisible(b,$('.cx-event'))})
  view(1)
 }
 const challenges=[
  ['你看到了 response.completed 和 function_call。此刻能确定什么？',
   ['README 已经被修改','一次模型响应完成，工具请求仍待处理','这轮对话已经结束'],1,
   '检查输出类型。function_call 表示模型提出了请求，执行结果需要另外取得。'],
  ['任务被中断。会话摘要说图已写好，怎样核对交付？',
   ['重读当前 README，核对差异和图的渲染结果','沿用摘要中的结论','重新执行一次写入'],0,
   '当前文件是判断修改是否落地的证据。直接重做可能重复插入，摘要也不能证明文件没有被其他人改过。'],
  ['缓存命中率很高，但上下文仍然快满了。优先做什么？',
   ['多保留一些历史，让缓存继续命中','调整工具排列顺序','精简或压缩历史，保留关键约束与结果引用'],2,
   '缓存缓解重复计算。要给输出留空间，需要控制实际带入的内容，压缩后还应核对任务和约束。']
 ]

 const choices={hold:'先等这次回件',text:'带字幕继续问',error:'带报错继续问',end:'把控制交还用户'}
 const times={waiting:'只到响应结束',got:'后来读到字幕',failed:'后来读取失败'}
 const workshop=()=>({cut:'72',time:'waiting',queue:[],last:null,log:[],notice:''})
 function reel(s){
  const id=s.cut,prior=id==='72'?'27':'72'
  const title=k=>'scan_'+k
  const reply=s.time!=='waiting'
  const result=s.time==='got'?'第 12 行「月落乌啼」':'读不到文件'
  const slots={
   done:['response.completed','响应结束','context'],
   thought:['reasoning','本次 · 输出项 1','model'],
   request:['function_call','本次 · 输出项 2 · '+title(id),'model'],
   old:['function_call_output',title(prior)+' · 第 12 行「月落乌啼」','tool']
  }
  if(reply)slots.arrived=['function_call_output',title(id)+' · '+result,'tool']
  // Put numbered receipts in a stable order regardless of which cut is current.
  const order=['done','request',...(id==='72'?['old','arrived']:['arrived','old']),'thought'].filter(k=>slots[k])
  return {id,prior,reply,result,slots,order}
 }
 function assess(s,action){
  const {id,prior,reply,result,slots}=reel(s)
  const {queue:q}=s
  const target=reply?['thought','request','arrived']:['thought','request']
  const expected=!reply?'hold':s.time==='got'?'text':'error'
  const valid=action===expected
  const exact=target.length===q.length&&target.every((k,i)=>q[i]===k)
  const count=9+q.length
  const issue=[]
  if(q.includes('done'))issue.push('把 response.completed 填进数组，会多出一条描述响应进度的事件。')
  if(q.includes('old'))issue.push('scan_'+prior+' 已经回过上一轮。它和这次请求的编号对不上。')
  if(!q.includes('thought')&&!q.includes('request'))issue.push('本次响应的输出项没有进入草稿。')
  else if(!q.includes('thought'))issue.push('本次响应的第一项没有留下。')
  else if(!q.includes('request'))issue.push('缺了模型这次提出的调用。')
  if(reply&&!q.includes('arrived')&&q.length)issue.push('本次已有回件，它还没进草稿。')
  const positions=q.filter(k=>target.includes(k)).map(k=>target.indexOf(k))
  if(positions.some((x,i)=>i&&positions[i-1]>x))issue.push('次序倒了。按响应里的输出序号排，再看工具能在哪个时刻交回结果。')
  const status=exact&&valid?'这次交接有据。':!exact&&!valid?'去向与草稿都要再查。':!exact?'去向可以留，再查草稿。':'草稿可以留，再查去向。'
  let outcome
  if(!valid){
   outcome=action==='end'?'响应里有一次调用，尚无面向用户的最终答复。':
    !reply?'截至此刻，scan_'+id+' 只有请求。没有这次读取的结果。':
    action==='hold'?'scan_'+id+' 已回报“'+result+'”。再等也不会多出第二份回件。':
    '你准备带回去的结果与 scan_'+id+' 的“'+result+'”不符。'
  }else if(!exact)outcome='草稿尚未交出。'
  else if(!reply)outcome='两项暂存。scan_'+id+' 还没回来，下一次请求还没有发出。'
  else outcome='按这份 input 续问，长度是 '+count+'。input[11] 带回 scan_'+id+' 的“'+result+'”。'+
    (s.time==='failed'?'模型可以据此说明哪项未查到。不能拿上一轮的台词填空。':'这里只核到第 12 行，还不能说字幕和画面同步。')
  const lines=q.map((key,i)=>'['+(i+9)+'] '+slots[key][0]+' · '+slots[key][1]).join('，')||'没有追加项'
  return {
   context:'本次 scan_'+id+' · '+times[s.time]+'。你选“'+choices[action]+'”。',
   lines,action,status,body:issue.join('')+outcome,
   next:exact&&valid?(!reply?'只改到件情况，什么时候应该结束等待？':'把回件改成另一种情况，原来的判断还站得住吗？'):''
  }
 }
 function cutMarkup(){
  return `<div class="cx-cut">
   <div class="cx-settings">
    <label>选一组交接记录<select data-cx-cut="cut">
     <option value="72">本次 scan_72，上次 scan_27</option><option value="27">本次 scan_27，上次 scan_72</option>
    </select></label>
    <label>后续发生了什么<select data-cx-cut="time">${Object.entries(times).map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}</select></label>
   </div>
   <div class="cx-switch-note" role="status"></div>
   <div class="cx-reel"></div>
   <div class="cx-pieces" role="group" aria-label="选择待追加条目"></div>
   <div class="cx-assembly" role="status" aria-atomic="true"></div>
   <div class="cx-decisions" role="group" aria-label="决定这次如何交接">${Object.entries(choices).map(([key,t])=>`<button data-cx-say="${key}" aria-pressed="false">${t}</button>`).join('')}</div>
   <div class="cx-cut-result" role="status" aria-atomic="true"></div>
   <div class="cx-options"><button data-cx-back disabled>退一步</button><button data-cx-reset>重新接班</button></div>
   <details class="cx-record" hidden><summary></summary><ol></ol></details>
  </div>`
 }
 function mountCut(){
  const zone=$('.cx-cut'),get=sel=>zone.querySelector(sel)
  const cut=get('[data-cx-cut=cut]'),time=get('[data-cx-cut=time]')
  const cards=get('.cx-pieces'),out=get('.cx-cut-result'),assembly=get('.cx-assembly')
  const book=get('.cx-record'),undo=get('[data-cx-back]'),stack=[]
  let s=workshop()
  function draw(){
   cut.value=s.cut;time.value=s.time
   undo.disabled=!stack.length
   const {id,prior,slots,order}=reel(s)
   const last=s.last
   get('.cx-switch-note').textContent=s.notice
   get('.cx-reel').innerHTML=`<b>读取「海上.srt」 · call_id = scan_${id}</b>
    <p>旧 input 已有 9 项，里面有 scan_${prior} 的回件。下面是本次响应的两项输出、流的结束信号和截至此刻查得到的回件。</p>`
   const card=k=>`<button data-cx-piece="${k}" data-concept="${slots[k][2]}">
    <span class="cx-rank" aria-hidden="true"></span><span><code>${slots[k][0]}</code><span>${slots[k][1]}</span></span></button>`
   if(cards.dataset.order!==order.join()||cards.dataset.cut!==id||cards.dataset.time!==s.time){
    cards.innerHTML=order.map(card).join('')
    cards.dataset.order=order.join();cards.dataset.cut=id;cards.dataset.time=s.time
   }
   for(const b of cards.querySelectorAll('button')){
    const k=b.dataset.cxPiece,pos=s.queue.indexOf(k)
    b.setAttribute('aria-pressed',pos>=0)
    b.setAttribute('aria-label',slots[k].join('，')+(pos<0?'，追加':'，已放在 input['+(9+pos)+']，按下取出'))
    b.querySelector('.cx-rank').textContent=pos<0?'+':String(9+pos)
   }
   const lines=s.queue.map((k,i)=>`<div data-concept="${slots[k][2]}"><code>[${9+i}]</code> <span>${slots[k][0]} · ${slots[k][1]}</span></div>`).join('')
   assembly.innerHTML=`<b>input 草稿 · 原有 [0…8]${s.queue.length?'，新加 '+s.queue.length+' 项':'，还没加新项'}</b>${lines}`
   for(const b of zone.querySelectorAll('[data-cx-say]'))b.setAttribute('aria-pressed',last?.action===b.dataset.cxSay)
   out.innerHTML=last?`<b>${last.status}</b><p>${last.body}${last.next}</p>`:''
   book.hidden=!s.log.length
   if(book.hidden)book.open=false
   get('summary').textContent='核对此前的交接 · '+s.log.length+' 次'
   get('ol').innerHTML=s.log.map(l=>`<li><b>${l.context}</b><p>${l.lines}</p><p>${l.status}${l.body}</p></li>`).join('')
  }
  function use(node){
   const {cxPiece:piece,cxCut:field,cxSay:action}=node.dataset
   const reset=node.hasAttribute('data-cx-reset')
   let focus=node,note=''
   if(reset){
    stack.length=0;s=workshop();focus=cut
    note='已回到本次响应刚结束的时刻。'
   }else if(node===undo){
    const item=stack.pop()
    if(!item)return
    s=item.s
    draw()
    focus=get(item.from)||cut
    focus.focus({preventScroll:true})
    keepVisible(focus,s.last?out:focus)
    return
   }else{
    const from=field?'[data-cx-cut='+field+']':piece?'[data-cx-piece='+piece+']':'[data-cx-say='+action+']'
    stack.push({s,from})
    s={...s,last:null}
    if(field==='cut'){
     s.cut=node.value;s.queue=[]
     note='换了一份任务。'+(s.log.length?'先前判过的交接留在下方。':'')+'请重新挑选条目。'
    }else if(field==='time'){
     s.time=node.value
     const removed=s.queue.includes('arrived')
     s.queue=s.queue.filter(k=>k!=='arrived')
     note=(removed?'已取出上一种走法里的回件。':'')+'只改变本次回件的情况。'+(s.time==='waiting'?'现在只到响应结束。':'请对照现在可用的回件。')
    }else if(piece){
     s.queue=s.queue.includes(piece)?s.queue.filter(x=>x!==piece):[...s.queue,piece]
    }else{
     s.last=assess(s,action)
     s.log=[s.last,...s.log]
    }
   }
   s.notice=note
   draw()
   if(focus!==document.activeElement)focus.focus({preventScroll:true})
   if(action)keepVisible(focus,out)
   else if(reset||field)keepVisible(focus,get('.cx-reel'))
  }
  zone.onchange=e=>{if(e.target.matches('[data-cx-cut]'))use(e.target)}
  zone.onclick=e=>{
   const b=e.target.closest('button')
   if(b&&!b.disabled)use(b)
  }
  draw()
 }
 function assessment(){
  return `<section id="accept"><h2>两份字幕都叫「海上.srt」</h2>
  <p>剪辑师换了一版画面，问第 12 行字幕写的什么。助手已经提出读取请求，上一剪的同名字幕也还在列表里。你来接手程序，把下一次请求用的 <code>input</code> 续下去。</p>
  <p>这次沿用第 233–260 行的无状态做法。<strong>按你要追加的次序点选，点第二次就取出。</strong> 到件之前，先把已经形成的条目放进草稿，再决定等还是继续。调时钟能试另外两种结果。每次改时点都保留共同的部分，移除不属于这一场的回件。</p>
  ${cutMarkup()}
  <p class="cx-dating">虚构的两次读取。9 项包括 4 项初始输入、一次工具往返的 3 项、上一轮答复和本轮提问。编号是本练习的调用标识。这里只校对草稿，选择续问不会发出任何请求。</p>
  <details class="cx-reread"><summary>回到 README · 三个快速自查</summary>
   <div class="cx-exam experiment"><div class="cx-problem"></div><div class="cx-analysis" role="status"></div><div class="cx-exam-actions"></div></div>
  </details>
  <p><strong>产品里可以把状态写得更具体。</strong>“已提出修改”“工具报告写入成功”“回读时看到了图”分别有自己的时点。想说用户此刻打开仍是这版，还要核对期间有没有人换过文件。</p>
  <a class="study-action" href="#source/Anth-01"><span><small>回到架构选择 · Anth-01</small><strong>如果每一步都能写清，还需要 Agent 循环吗？</strong></span>${icon('arrow',20)}</a>
  <p class="cx-dating">据 Michael Bolin 2026 年 1 月 23 日对 Codex CLI 的说明重绘，原文于 12 月 19 日收录。继续对照 <a href="#source/OAI-08">提示词缓存进阶</a> 和 <a href="#source/Anth-09">跨会话接力</a>，区分模型能看到的内容与工作区里真正留下的结果。</p>
  </section>`
 }
 function mountExam(){
  const board=$('.cx-exam'),problem=$('.cx-problem'),result=$('.cx-analysis'),buttons=$('.cx-exam-actions')
  let current=0
  function draw(){
   const [q,options]=challenges[current]
   problem.innerHTML=`<small>问题 ${current+1} / ${challenges.length}</small><b>${q}</b>`+options.map((op,i)=>`<button data-option="${i}" aria-pressed="false">${op}</button>`).join('')
   result.innerHTML=buttons.innerHTML=''
  }
  board.onclick=e=>{
   const b=e.target.closest('button')
   if(!b)return
   if(b.hasAttribute('data-option')){
    const [,,expect,why]=challenges[current],ok=expect===+b.dataset.option,last=current===challenges.length-1
    board.querySelectorAll('[data-option]').forEach(el=>el.setAttribute('aria-pressed',b===el))
    result.textContent=(ok?(last?'三题都答对了。':'答对了。'):'再想一想。')+why
    buttons.innerHTML=ok?`<button class="secondary" data-advance>${last?'重新挑战':'下一题'} ${icon('arrow',16)}</button>`:''
    keepVisible(b,buttons)
   }else if(b.hasAttribute('data-advance')){
    current=(current+1)%challenges.length;draw()
    const first=board.querySelector('button')
    first.focus({preventScroll:true});keepVisible(first,first)
   }
  }
  draw()
 }
 function render(){
  return `<div class="prose study-text cx-lesson">${playerMarkup()}${snapshots()}${stream()}
  <section id="cost"><h2>为什么命中缓存，窗口还是会满？</h2>
  ${loopCostMarkup()}
  <div class="cx-caption"><span>本站推演 · 缓存与压缩</span>${src('performance-considerations','对照性能章节')}</div>
  <h3>下一次拿什么继续？</h3>
  <p>第 311–313 行，Codex 没用 <code>previous_response_id</code>。为了支持无状态请求和零数据留存（ZDR）配置，客户端带回所需的历史。先前的 <code>reasoning</code> 项可以带着不透明的 <code>encrypted_content</code> 来延续推理状态。它属于前一次响应，和整段历史的压缩结果有不同的来历。</p>
  <p>第 334–336 行，早期需要人发起 <code>/compact</code>，用文字摘要接续。到文章发表时，Codex 已会在超过 <code>auto_compact_limit</code> 时自动调用 <code>/responses/compact</code>。返回的是一组可替代旧 input 的条目，其中有 <code>compaction</code>，也带不透明内容。不能从这个同名字段推断整份历史逐字保留，更不能拿它证明文件现状。</p>
  <p>换个条件再看。如果接下来只改标题，旧的回读细节可以再查，<a href="#source/Anth-03">Anthropic 提议的工具结果清理</a>就值得试。如果要追查换图前究竟读到过什么，当前文件可能已经找不到那一版，得先留好能核对的记录。删掉中间一段也可能缩短下一次能复用的开头。</p>
  <details class="cx-note cx-scope"><summary>这套做法适用于每个 Agent 吗？</summary>
  <p><a href="#source/OAI-03">2026 年 2 月的另一篇文章</a>第 59–64 行并列流内自动压缩和独立端点。前一种不用另发压缩请求，不能只凭没看见独立请求就断言没压缩。</p>
   <p><a href="#source/OAI-08">3 月的缓存指南</a>第 30、43、143–168 行把适用范围限定在 GPT-5.6 之前。即使开头完全相同，还得有机会用到同一台机器上的副本。换一个模型或服务后，应分别量单次长度、累计传输、实际缓存量和等待时间。</p></details>
  </section>${assessment()}</div>`
 }

 // Retain the real controls in memory while another route is open.
 // Only global observers need reinstallation. Return with playback paused.
 let saved
 function mount(){
  const fresh=$('.cx-lesson')
  if(!saved){
   const player=mountPlayer(),shots=mountShots(player.goToSuccess)
   mountStream();mountLoopCost();mountExam();mountCut()
   saved={element:fresh,player,shots}
  }else fresh.replaceWith(saved.element)
  const {player,shots}=saved
  player.attach();shots.attach()
  const onHide=()=>{if(document.hidden)player.pause()}
  const onMenu=e=>{if(!e.target.closest('.cx-player')||e.target.closest('summary,a,select,input'))player.pause()}
  const onLeave=()=>player.pause()
  document.addEventListener('visibilitychange',onHide)
  document.addEventListener('click',onMenu)
  window.addEventListener('pagehide',onLeave)
  return ()=>{
   player.dispose();shots.dispose()
   document.removeEventListener('visibilitychange',onHide)
   document.removeEventListener('click',onMenu)
   window.removeEventListener('pagehide',onLeave)
  }
 }
 const search=()=>[...casesForSearch(),...wire.flat(),...stack.flat(),...challenges.flat(2),...Object.values(choices),...Object.values(times),'scan_72 scan_27 月落乌啼 海上.srt'].join(' ')
 function casesForSearch(){return [...start,...normal,...blocked].map(f=>f.slice(1,5).join(' '))}
 return {menu,lead,render,mount,search}
})()
