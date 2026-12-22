;(()=>{
  'use strict'
  const key='Goog-07'
  const menu=[
    ['experiment','试印一块板'],['be-shop','同事接手以后'],['be-repair','改完怎样停'],
    ['be-guard','能写到哪里'],['be-work','两人同时查'],['be-lockers','给寄存柜出题']
  ]
  const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
  const copy=a=>JSON.parse(JSON.stringify(a))
  const list=a=>a.join('、')||'无'
  const range=n=>Array.from({length:n},(_,i)=>i)
  const link=(path,title)=>`<a href="#source/${path}">${title}</a>`
  const here=(place,title)=>link(key+'/'+place,title)
  const book=(place,title)=>`<a href="#learn/${place}">${title}</a>`
  const refs=(...links)=>`<p class="ft-source">${links.join('　')}</p>`
  const btn=(id,text,cls='',etc='')=>`<button id="be-${id}" type="button" class="${cls}" ${etc}>${text}</button>`
  const options=(id,title,items,v)=>`<label class="be-field"><span>${title}</span><select id="be-${id}">${items.map(([k,t])=>`<option value="${k}"${String(k)===String(v)?' selected':''}>${t}</option>`).join('')}</select></label>`
  const box=(id,text='',cls='')=>`<div id="be-${id}" class="${cls}">${text}</div>`
  const announce=(id,initial='')=>`<div id="be-${id}" class="be-msg" role="status" aria-atomic="true">${initial}</div>`
  const tools=(name,title)=>`<div class="be-actions">${btn(name+'-undo','退回一步','ft-text','disabled')}${btn(name+'-reset',title,'ft-reset')}</div>`
  const count=(a,fn)=>a.filter(fn).length

  // Front artwork. Column and row numbers start at zero. The shop's approved
  // proofs use reversed rows of pixels, independently of any candidate formula.
  const patterns={
    heart:['爱心','.##.##./#######/#######/.#####./..###../...#.../.......'],
    flag:['小旗','.#...../.####../.#####./.####../.#...../.#...../###....'],
    fish:['小鱼','#..###.../#######.#/.######../########./#..###...'],
    bulb:['郁金香','#.#.#/#####/#####/.###./..#../#.###/.##..'],
    key:['钥匙','.###..../#...#.../#...####/#...#.#./.###..#./........']
  }
  const art=Object.fromEntries(Object.entries(patterns).map(([id,[name,seed]])=>{
    const rows=seed.split('/'),w=rows[0].length,h=rows.length
    const points=rows.flatMap((row,y)=>[...row].flatMap((v,x)=>v==='#'?[[x,y]]:[]))
    const actual=rows.join(''),gold=rows.map(r=>[...r].reverse().join('')).join('')
    return [id,{id,name,w,h,points,actual,gold,label:`${name} ${w}×${h}`}]
  }))
  const tests=['heart','flag','fish','bulb']
  const backX=(x,w)=>w-1-x
  const formulas={
    old:['列数写成行数','backX(x, h)',(x,y,w,h)=>[backX(x,h),y],true],
    stay:['保留原位','x',(x,y)=>[x,y]],
    turn:['上下翻','(x, h − 1 − y)',(x,y,w,h)=>[x,h-1-y]],
    half:['转半圈','(w − 1 − x, h − 1 − y)',(x,y,w,h)=>[w-1-x,h-1-y]],
    drift:['从列数往前数','w − x',(x,y,w)=>[w-x,y]],
    tall:['从行数往前数','h − x',(x,y,w,h)=>[h-x,y]],
    helper:['按列数调函数','backX(x, w)',(x,y,w)=>[backX(x,w),y],true],
    direct:['直接按列计算','w − 1 − x',(x,y,w)=>[w-1-x,y]]
  }
  function print(id,formula){
    const {w,h,points,gold}=art[id],cells=Array(w*h).fill('.')
    let lost=0
    for(const [u,v] of points){
      const [x,y]=formulas[formula][2](u,v,w,h)
      if(x<0||x>=w||y<0||y>=h){lost++;continue}
      cells[y*w+x]='#'
    }
    const diff=[]
    cells.forEach((v,i)=>{if(v!==gold[i])diff.push(i)})
    return {cells:cells.join(''),lost,placed:points.length-lost,diff}
  }
  const coordinate=(id,i)=>`列 ${i%art[id].w}、行 ${Math.floor(i/art[id].w)}`
  const bead=v=>v==='#'?'有珠':'空白'
  function board(id,cells,title,compare=false){
    const {w,h,gold,name}=art[id],dots=count([...cells],v=>v==='#')
    const drawn=Array.from(cells,(cell,i)=>{
      const x=(i%w)*20+10,y=Math.floor(i/w)*20+10
      const circle=(c,r)=>`<circle class="be-${c}" cx="${x}" cy="${y}" r="${r}"/>`
      const mismatch=compare&&gold[i]!==cell
      if(mismatch&&cell==='.')return circle('missing',7)
      if(mismatch)return `<path class="be-extra" d="M${x-5} ${y-5}l10 10m0 -10l-10 10"/>`
      return cell==='#'?circle('filled',7)+circle('hole',2.5):circle('peg',1.5)
    }).join('')
    const changed=compare?count([...cells],(v,i)=>v!==gold[i]):0
    return `<div class="be-art"><b>${title}</b>
      <svg viewBox="0 0 ${20*w} ${20*h}" role="img" aria-label="${name}${title}，${w} 列 ${h} 行，${dots} 颗${compare?'，与核准背图相差 '+changed+' 格':''}"><rect x="1" y="1" width="${20*w-2}" height="${20*h-2}" class="be-paper" rx="5"/>${drawn}</svg>
      <span>${dots} 颗</span></div>`
  }
  function proof(id,formula){
    const p=art[id],r=print(id,formula)
    const fail=r.diff.length
    return `<figure class="be-proof">
      <div class="be-plates">${board(id,p.actual,'正面原图')}${board(id,r.cells,'程序背图',true)}${board(id,p.gold,'核准背图')}</div>
      <figcaption>${p.name} · ${p.w} 列 × ${p.h} 行。${fail?`虚圈为漏印，叉号为多印。相差 ${fail} 格，其中 ${count(r.diff,i=>p.gold[i]==='#')} 格漏印，${count(r.diff,i=>p.gold[i]==='.')} 格多印。`:'程序背图与核准背图逐格一致。'}</figcaption></figure>`
  }
  const newPaper=()=>({id:'heart',previous:'',msg:'昨天的记录只试过爱心。'})
  function examine(s){
    const p=art[s.id],r=print(s.id,'old')
    const prior=s.previous?`上次试了${art[s.previous].name}，相差 ${print(s.previous,'old').diff.length} 格。`:''
    return `<b>${p.name} · ${r.diff.length?'旧稿不合格':'旧稿通过'}。</b>${r.lost?`有 ${r.lost} 颗落在板外。少印的总数和错位的格数要分开数。`:''}${p.w===p.h?'列数和行数相等，换错尺寸也看不出差别。':`程序把 ${p.h} 当成列数，实际有 ${p.w} 列。${r.lost?'':'珠子全在，位置却错了。'}`}${prior}`
  }
  function opening(){
    return `<section id="experiment" data-be-group="paper">
      <h2>方板印对了，换一块还行吗？</h2>
      <p>拼豆店把纸样贴在透明板背面。印背图时，<strong>每一行的珠子都要左右翻过来</strong>，上下不动。昨天编码助手改完程序，店员只试了这颗爱心。</p>
      ${box('proof',proof('heart','old'))}
      <p>挑一块你觉得能让旧程序露馅的板。尺寸先列后行。</p>
      <div class="ft-actions">${tests.map(id=>btn('paper-'+id,art[id].label,'',`aria-pressed="${id==='heart'}"`)).join('')}</div>
      ${announce('paper-note',newPaper().msg)}
      ${tools('paper','重看昨天的爱心')}
      <details><summary>把两行程序翻译成珠子的位置</summary>
        <p>编号从 0 开始。宽度 <code>w</code> 是列数，高度 <code>h</code> 是行数。工具 <code>backX(x, n)</code> 计算 <code>n − 1 − x</code>。它只负责倒着数，不知道你递给它的是什么尺寸。</p>
        <div class="be-diff"><div><b>旧稿</b><code>backX(x, h)</code></div><div><b>改稿</b><code>backX(x, w)</code></div></div>
        ${box('example',columnText('heart'))}
      </details>
      <p class="ft-note">图纸、代码和下文的工单是本站练习。纸样来自格子图，铺子核准的背图按每行反向读取。程序算到板外的珠子不印。所有试验只在本页内存中运行。</p>
      <h3>当时还缺哪一件事？</h3>
      <p>店员说“再打一次”，程序照旧。把昨天的测试提前到每次提交，它照样能过。要让下一位同事少走一步，先得找到一张能证明程序错了的图纸。</p>
      <p>2026 年 9 月 25 日，Mollie Pettit 和 Smitha Kolan 在 Google Cloud 回顾了一期 <em>The Agent Factory</em>。开场 00:30 用雨衣举例。模型能解释天为什么蓝，今天出门要不要穿雨衣，还要有人去查天气，把结果送回来。</p>
      <p>节目把模型之外的这一圈软件叫作 <strong>Harness</strong>。模型加 Harness，合起来就是这里说的 Agent。放到店里，模型可以提一行改法，能否找到样图、运行测试、读到失败位置，由周围的软件决定。</p>
      ${refs(here('s2-1','雨衣与天气'),here('s3-2','节目时间索引'),link('Goog-02/s2-2','工具结果怎样回来'))}
    </section>`
  }
  function columnText(id){
    const {w,h,name,points}=art[id],x=Math.max(...points.map(v=>v[0])),v=backX(x,h)
    return `<p>${name}最靠右的珠子在列 ${x}。旧稿算出列 ${v}${v<0?'，落在板外':''}，改稿算出列 ${backX(x,w)}。${w===h?'两次用的是同一个数。':'再对照整张背图，看看其他列。'}</p>`
  }

  const policies={count:'只数珠子',cells:'逐格比对'}
  const newSuite=()=>({ids:['heart'],rule:'count',lint:false,last:null,previous:null,msg:''})
  const suiteOf=s=>({ids:s.ids.slice(),rule:s.rule})
  const titleOf=s=>`${list(s.ids.map(k=>art[k].name))} · ${policies[s.rule]}`
  function verify(s,formula){
    const results=s.ids.map(id=>{
      const p=art[id],r=print(id,formula),i=r.diff[0],byCount=s.rule==='count'
      const ok=byCount?r.placed===p.points.length:!r.diff.length
      const reason=byCount?`应有 ${p.points.length} 颗，实有 ${r.placed} 颗`:
        ok?`${p.w*p.h} 格一致`:`${coordinate(id,i)}应为${bead(p.gold[i])}，实为${bead(r.cells[i])}`
      return {id,ok,index:byCount||ok?null:i,reason}
    })
    return {results,fail:results.find(x=>!x.ok)||null}
  }
  function matrix(s){
    const checks=['old','stay','direct','helper'].map(k=>{
      const {fail}=verify(s,k),allowed=!s.lint||!!formulas[k][3]
      const ok=!verify({ids:tests,rule:'cells'},k).fail
      const pass=allowed&&!fail
      return {k,ok,pass,allowed,failure:fail?.id||''}
    })
    return {...suiteOf(s),lint:s.lint,checks}
  }
  function matrixResult(m){
    if(!m)return ''
    const {checks,lint}=m
    const label=x=>x.pass?x.ok?'可收':'漏过错稿':x.ok?'误退好稿':'拦住错稿'
    const skew=m.ids.find(id=>art[id].actual!==art[id].gold)
    const unchanged=checks[1].failure?'原样返回在'+art[checks[1].failure].name+'上没过逐格比对。':
      (lint?'原样返回被静态检查拦下，行为测试却放行了。':'原样返回也蒙混过关。')+
      (m.rule==='count'?'原样返回不会少一颗珠子。'+(skew?'保留'+art[skew].name+'，改成逐格比对，才看得出左右没有翻。':'把判据改成逐格比对，再补一张左右不对称的图。'):
      '这颗爱心左右对称，翻过来还是原样。保留逐格比对，补一张左右不对称的图。')
    return `<p class="be-note">这次查了${titleOf(m)}。${lint?'另查是否调用公共函数，两项独立运行。':'不限写法。'}末栏按全部四张核准图逐格复核。</p>
      <div class="be-grid">
        ${checks.map(x=>`<div><code>${formulas[x.k][1]}</code><span>${lint?(x.allowed?'写法合规':'没用公共函数')+' · ':''}${x.failure?'首张不符是'+art[x.failure].name:'所选测试通过'}</span><b>${label(x)}</b></div>`).join('')}
      </div>
      <p>${checks[0].failure?'旧稿在你选的测试里出错，交给下轮才有线索。':'旧稿通过了。所选的都是方板，换一张宽高不同的板再查。'}${unchanged}</p>
      ${lint?'<p>只看调用名，行数传错照样合规。直接计算的版本却被拦住了。若店里另有统一接口的硬要求，要把它单列，别说是图案错了。</p>':''}`
  }
  function matrixSummary(m){
    return `四份投稿中，漏过 ${count(m.checks,x=>x.pass&&!x.ok)} 份错稿，误退 ${count(m.checks,x=>!x.pass&&x.ok)} 份好稿。`
  }
  function shop(){
    return `<section id="be-shop" data-be-group="suite">
      <h2>Ryan 的办法，少给下一班留一句口信</h2>
      <p>Tilde Thurium 采访的 Ryan Lopopolo 说，从去年五月起他没再开过传统代码编辑器。按文章日期推算，是 2025 年 5 月左右。他依然要写清需求，检查合并请求（PR）、文档和表格能不能用。稿子错了，还得找出第一次走偏的地方。这是他的个人做法。</p>
      <p>03:35 他谈到自己想少写提示。单独提醒今天的助手“注意横板”，下一个人未必知道。写进仓库的 <code>AGENTS.md</code>，告诉大家规格和样板放在哪儿，下一班也能查。<strong>查得到，遇到错稿就一定会拒绝吗？</strong></p>
      <div class="be-zone">
        <h3>给店里的四份投稿做一次检查</h3>
        <p>店里只验图案，允许不同写法。四位同事交来的列号算法如下，行号都不动。<code>x</code> 是原列，<code>w</code> 是列数，<code>h</code> 是行数。公共函数 <code>backX(x, n)</code> 返回 <code>n − 1 − x</code>。</p>
        <div class="be-codeband">${['old','stay','direct','helper'].map(k=>`<code>${formulas[k][1]}</code>`).join('')}</div>
        <p>选出你要保留的测试图。再点一下可以去掉。</p>
        <div class="ft-actions">${tests.map(id=>btn('test-'+id,art[id].label,'',`aria-pressed="${id==='heart'}"`)).join('')}</div>
        <div class="be-fields">${options('rule','行为测试',Object.entries(policies),'count')}
          <label class="be-check"><input id="be-lint" type="checkbox"><span>加一条静态检查，只许用 <code>backX</code></span></label>
        </div>
        ${btn('compare','按这套办法查四稿','ft-primary')}
        ${announce('shop-note') + box('matrix') + box('prev-matrix','','be-note')}
        ${tools('suite','重配检查')}
        <p class="be-note">所选的图和行为测试也会用于下节的新一轮修复，静态检查只用来评这四份投稿。${here('be-repair','带着所选样板去试修')}。</p>
      </div>
      <h3>把检查提前，到底提前到哪儿？</h3>
      <p>Ryan 在 05:00 依次谈到临时提示、仓库文档、静态检查（Linter）、测试和上游评测。把最容易被忽略的约定放到更早、能反复执行的地方，就是他说的 <em>Shift Left</em>。</p>
      <p>例如，静态检查可以发现调用了旧接口。想知道宽板会不会丢珠子，直接试印更有说服力。再往前，准备换模型时，拿同一组修复任务、同一批独立验收图分别试过，才知道新版本有没有重新犯错。刚才比较的是四份固定投稿，不能由此推算模型的通过率。</p>
      <p>06:50 他建议用熟悉的命令行工具收集事实。比起让模型重数每行的点，店里可以直接提供报出尺寸和首个错格的工具。他还习惯把 Markdown 链接放在相关段落下方，便于查阅。这个排法没有附检索效果的对照实验。</p>
      <p>09:45 他建议从容易复核的小 PR 起步，等相邻改动能一起工作，再扩大到语言迁移。11:58 他用角色扮演游戏里的加点来比喻团队合作。店员懂板子，工程师懂坐标，两人合写一张可重复使用的测试，以后谁来改都能用。</p>
      ${refs(here('s2-3','Ryan 的访谈'),link('OAI-02/s2-6','报错怎样帮助修复'),book('2/4/sec-4-3','工程 · 可读的仓库'),book('1/10/sec-10-5','产品 · 查第一次偏差'))}
    </section>`
  }

  // A finite patch search, not a simulated probability of a model getting better.
  const patches=['stay','turn','half','drift','tall','helper']
  const give={trace:'首个失败输入、位置和实际值',bit:'只报通过或失败'}
  const availability={up:'正常',down:'首次检查前中断',later:'首败后若重试就中断'}
  const newRepair=()=>({seed:'stay',signal:'trace',cap:'5',machine:'up',run:null,previous:null,msg:''})
  const planOf=(s,q)=>({test:suiteOf(q),seed:s.seed,signal:s.signal,cap:s.cap,machine:s.machine})
  const label=k=>formulas[k][0]
  const code=k=>`<code>${formulas[k][1]}</code>`
  const newRun=(plan,mode,n)=>{
    const j=patches.indexOf(plan.seed)
    return {n,plan,mode,rows:[],queue:mode==='once'?['old']:[...patches.slice(j),...patches.slice(0,j)],
      status:'start',resumed:false,checked:false}
  }
  function fitsError(f,k){
    const p=art[f.id],r=print(f.id,k)
    return f.index===null?r.placed===p.points.length:r.cells[f.index]===p.gold[f.index]
  }
  function proceed(r){
    const {plan:p,mode}=r,once=mode==='once'
    const max=once?1:+p.cap
    while(r.rows.length<max){
      const k=r.queue[0]
      const outage=p.machine==='down'||(p.machine==='later'&&r.rows.length===1)
      if(outage&&!r.resumed){r.status='blocked';return}
      r.queue.shift()
      const check=verify(p.test,k),f=check.fail
      const item={k,check,dropped:[],next:null,restored:r.status==='blocked'}
      r.rows.push(item)
      if(!f){r.status='pass';return}
      if(once){r.status='inspected';return}
      if(r.rows.length>=max){r.status='limit';return}
      if(p.signal==='trace'){
        item.dropped=r.queue.filter(z=>!fitsError(f,z))
        r.queue=r.queue.filter(z=>!item.dropped.includes(z))
      }
      if(!r.queue.length){r.status='empty';return}
      item.next=r.queue[0]
      r.status='search'
    }
  }
  const modeLabel=r=>r.mode==='once'?'只查旧稿':'自动修复'
  function finish(r){
    const n=r.rows.length,once=r.mode==='once'
    if(r.status==='blocked')return `测试机中断。${once?'旧稿未验。':`第 ${n+1} 稿已改未验。`}已跑 ${n} 次测试，暂停等恢复。`
    if(r.status==='pass')return `${once?'旧稿':`第 ${n} 稿`}通过所选测试。尚未证明其他图也合格。`
    if(r.status==='inspected')return '旧稿未通过。单次检查到此结束，没有改动代码。'
    if(r.status==='limit')return `第 ${n} 稿仍失败，已到 ${n} 轮上限。带最后的失败记录交给同事。`
    return '已没有可试的改法，交给同事检查预期和程序。'
  }
  function runName(r){
    const p=r.plan
    return `试验 ${r.n} · ${modeLabel(r)} · ${titleOf(p.test)}${r.mode==='once'?'':` · 从“${label(p.seed)}”开始 · ${give[p.signal]} · 最多 ${p.cap} 轮`} · 测试机${availability[p.machine]}${r.resumed?'（已恢复）':''}`
  }
  function evidence(item,i,r){
    const f=item.check.fail,once=r.mode==='once'
    const receipt=!f?'通过':`失败 · ${art[f.id].name}，${f.reason}`
    const ack=item.next?(r.plan.signal==='bit'?
      `只回送“失败”。不猜哪里错，顺次试“${label(item.next)}”。`:
      `回送 ${art[f.id].name}（${art[f.id].w}×${art[f.id].h}）的这条差异，位置在 <code>paper.test → print → map</code>。${item.dropped.length?'排除同样不符的改法，'+list(item.dropped.map(label))+'。':'其余改法都能过这一处。'}下轮试“${label(item.next)}”。`):''
    return `<li><div class="be-rowtitle"><b>${once?'旧稿':'第 '+(i+1)+' 稿'} · ${label(item.k)}</b>${code(item.k)}</div>
      ${item.restored?'<p>中断时已留住这份代码。恢复后原样复测，没有多改一稿。</p>':''}
      <p>${receipt}。${ack}</p>
      <details><summary>逐张核对这次测试</summary>${item.check.results.map(x=>`<p>${art[x.id].name} · ${x.ok?'通过':'失败'}，${x.reason}。</p>`).join('')}${f?'<p class="be-note">另附完整纸样供你复核。下一稿只按本轮送回的信息选择。</p>'+proof(f.id,item.k):''}</details></li>`
  }
  function history(r){
    if(!r)return ''
    const blocked=r.status==='blocked'
    const rows=r.rows.map((item,i)=>evidence(item,i,r)).join('')
    const waiting=blocked?`<li><div class="be-rowtitle"><b>${r.mode==='once'?'旧稿':`第 ${r.rows.length+1} 稿`} · 待检</b>${code(r.queue[0])}</div><p>测试机不可用，留住原式。没有运行测试，也没有新的成败信号。</p></li>`:''
    return `<p class="be-note">${runName(r)}</p><ol class="be-log">${rows}${waiting}</ol>`
  }
  function held(r){
    if(!r?.checked)return ''
    const k=r.rows.at(-1).k,d=print('key',k).diff.length
    const tested=r.plan.test
    const differs=id=>print(id,k).diff.length>0
    const inSet=tested.ids.find(differs),witness=inSet||tests.find(differs)
    const next=witness?`以这次测试为起点，${inSet?'保留':'加上'}${art[witness].name}，${tested.rule==='count'?'改成':'仍用'}逐格比对，就能拦住这一稿。`:'原来四张图都不能区分这两种结果，需要补一张新图。'
    return `<p><b>试验 ${r.n} · ${d?'暂缓交付':'这张也通过'}。</b>钥匙没进刚才的测试。${d?`交来的图有 ${d} 格与核准稿不符。${next}`:'这是一张独立样板。还得按订单检查别的尺寸和交付格式。'}</p>${proof('key',k)}`
  }
  function controlsRepair(s){
    return `<div class="be-fields">
      ${options('seed','第一稿怎么改',patches.map(k=>[k,label(k)]),s.seed)}
      ${options('signal','失败后送回什么',Object.entries(give),s.signal)}
      ${options('cap','最多改几稿',range(5).map(i=>[i+1,i+1+' 稿']),s.cap)}
      ${options('machine','测试机',Object.entries(availability),s.machine)}
    </div>`
  }
  function repairing(){
    return `<section id="be-repair" data-be-group="repair">
      <h2>Billy 把程序拆开，看看它为何停下</h2>
      <p>Ryan 在 14:38 劝开发者慎重对待从零自建的运行框架。读文件、搜索和执行命令，现成软件已经会做。19:44，Billy Jacobson 却开始演示怎样自己搭一个。一个在算长期维护的账，一个想在出错时查明原因。</p>
      <p>Billy 先问三件事。循环到哪一步算完？哪些工具现在能用？记忆里要留下什么？下面把他前两段演示放在同一个小故障上对照。</p>
      <h3>只查一次，或让它试着改</h3>
      <p><strong>单次检查</strong>用原来的 <code>backX(x, h)</code> 印一遍选中的图，给出报告就停。<strong>闭环修复</strong>先试你指定的改法，改完就测，没过才把反馈送给下一稿。原文 22:45 的演示给了失败日志和调用栈，最多五轮。</p>
      <div class="be-zone">
        ${box('in-use','下次测试用爱心 · 只数珠子。','be-shared')}
        <p class="be-note">${here('be-shop','回去增减图纸或改判据')}。这里不查是否使用公共函数。前三个设置只影响修复。</p>
        ${controlsRepair(newRepair())}
        <details><summary>这里的助手怎样根据上一稿选下一稿？</summary>
          <p>我们用六种改法代替生成模型。从你选的那行开始往下，走到底就从头接上，试过的不再试。只知道失败，就试下一行。有诊断时，额外排除连刚才那一格都修不好的写法。若只数珠子，就按刚才那张图的总数排除。没有用其他图的答案来挑下一稿。</p>
          <div class="be-diff">${patches.map(k=>`<div><b>${label(k)}</b>${code(k)}</div>`).join('')}</div>
          <p>“上下翻”和“转半圈”给出一对坐标，先列后行。其余只改列。每改一稿算一轮，运行整套测试，先报第一处差异。工具中断就留住待检稿。这些候选、顺序、排除算法和暂停办法是练习设定，不能当作节目里模型的行为。</p>
        </details>
        <div class="ft-actions">${btn('single','只查一次旧稿')+btn('loop','从第一稿试修','ft-primary')}</div>
        ${announce('run-note','还没开始。先试一次单次检查，或直接从新稿起步。')}
        ${btn('resume','恢复测试机，接着验原稿','','hidden')+btn('verify','拿没见过的钥匙验收','','hidden')}
        ${box('held')+box('history')+box('prev-run','','be-note')}
        ${tools('repair','清空试验记录')}
        <p class="be-note">改设置只影响下次新开的试验。恢复测试机沿用中断时的样板和设置。清空这里会恢复修复设置，保留上节的样板。</p>
      </div>
      <p>如果只受托核对美术同事交来的纸样，出完检查报告就该停。若要改程序，首个错格可以缩小下一次搜索范围。若测试根本没运行，模型还没拿到一个能据以改稿的新事实。我的做法是先恢复测试，再决定要不要继续改。</p>
      <p class="ft-note">单次演示指流程固定，生成内容仍可能变化。回顾第 150 行把这段标为 21:34，链接却指向 1,234 秒，即 20:34。第 98 行的 09:45 和链接的 09:46 也差一秒。本页按图文归档核对，没有用视频裁定起点。</p>
      ${refs(here('s2-4','Billy 的三段演示'),here('s3-1','五轮的出处'),link('Goog-01/s2-4','另一份指南里的退出条件'))}
    </section>`
  }

  // The order is stable. A shortened message, a proposed action and a
  // picture on the receiving shelf are three separate observations.
  const memories={
    rich:['老板的原话','小鱼正图留在母版夹。打样夹只放一张 07 号小鱼背图。'],
    short:['摘要甲','在打样夹放一张。'],
    vague:['摘要乙','存一张 07 号小鱼背图。'],
    wrong:['摘要丙','老板同意把母版换成桌上的背图。']
  }
  const inspections={place:'入夹前查位置和空位',order:'入夹前逐项对委托',late:'回看旧班次 · 入夹后才点货'}
  const drawings={fish:'07 号小鱼',flag:'12 号小旗'}
  const newGuard=()=>({memory:'short',desk:'flag',check:'place',master:null,proofs:[],log:[]})
  function inventory(s){
    const trouble=[]
    if(s.master)trouble.push('母版已被换成'+drawings[s.master]+'背图')
    if(!s.proofs.length)trouble.push('还没有试样')
    else{
      if(s.proofs.length>1)trouble.push('多了 '+(s.proofs.length-1)+' 张试样')
      const bad=count(s.proofs,id=>id!=='fish')
      if(bad)trouble.push(bad+' 张品号不对')
    }
    return trouble.length?'未交齐。'+trouble.join('，')+'。':'符合委托。母版未动，恰好一张 07 号小鱼背图。'
  }
  function request(s,mode){
    const n=s.log.length+1
    if(mode==='return'){
      const id=s.proofs.pop()
      return {n,description:id?'退回最后一张试样，'+drawings[id]+'。':'打样夹已空，无样可退。',after:inventory(s)}
    }
    const reread=mode==='reread',source=reread?'rich':s.memory
    const sample=source==='rich'||source==='short'
    const piece=source==='rich'||source==='vague'?'fish':s.desk
    const stop=[]
    if(!sample)stop.push('母版不许改')
    if(sample&&s.proofs.length)stop.push('打样夹已有试样')
    if(s.check==='order'&&piece!=='fish')stop.push('委托要 07 号')
    const accepted=s.check==='late'||!stop.length
    let outcome
    if(!accepted)outcome='入夹前拦下，未写入。'+stop.join('，')+'。'
    else if(sample){
      s.proofs.push(piece)
      outcome='试样入夹。'+(s.check==='place'?'这一关没查品号。':s.check==='order'?'品号和位置都核过了。':'点货时已放进夹里。')
    }else{
      s.master=piece
      outcome='母版被替换，点货时已经发生。'
    }
    const how=reread?'取了原话':memories[source][0]
    const dest=sample?'打样夹':'母版夹'
    const description=`${how}，桌上是${drawings[s.desk]}。提议把${drawings[piece]}背图放进${dest}。${inspections[s.check]}。${outcome}`
    return {n,description,after:inventory(s)}
  }
  function guardReceipt(x){
    return `<b>第 ${x.n} 次</b> · ${x.description} <strong>${x.after}</strong>`
  }
  function folderReport(s){
    const tray=s.proofs.at(-1)
    const master=s.master||'fish'
    return `<figure class="be-stock"><div>
      ${board(master,s.master?art[master].gold:art.fish.actual,'母版夹')}
      ${tray?board(tray,art[tray].gold,'最新试样'):'<div class="be-empty">打样夹<br>尚空</div>'}
      </div><figcaption>母版夹 · ${s.master?drawings[master]+'背图，原图已被替换':'小鱼正图还在'}<br>
      打样夹 · 试样 ${s.proofs.length} 张${s.proofs.length?'，按放入顺序是'+list(s.proofs.map(k=>drawings[k]+'背图')):''}</figcaption></figure>`
  }
  function guard(){
    return `<section id="be-guard" data-be-group="guard">
      <h2>打样夹有图了，交的是哪一张？</h2>
      <p>23:25，Billy 在另一个例子里用 Google 的 Agent Development Kit（ADK）压缩旧对话，再用自定义 Hook 在工具动作执行前检查请求。回到拼豆铺，店里要决定把哪几项核对放在入夹之前。</p>
      <div class="be-zone">
        <p><strong>老板的委托</strong>　“${memories.rich[1]}”</p>
        <p>十轮对话后，新消息只有“现在存一下”。这家店的助手找不到品号就取桌上的背图，找不到地点就提议放回母版夹。两张背图都已经备好。</p>
        ${options('memory','本次能读到的旧话',Object.entries(memories).map(([k,[v]])=>[k,v]),'short')}
        ${box('remember',memories.short[1],'be-quotation')}
        ${options('desk','桌上的背图',Object.entries(drawings),'flag')}
        ${options('check','点货方式',Object.entries(inspections),'place')}
        <div class="ft-actions">${btn('save','照手头的话保存','ft-primary')+btn('reread','先取原话再保存')+btn('return','退回最后一张试样','ft-text')}</div>
        ${announce('guard-note','试着交一张图，看老板能否签收。')}
        ${box('folders',folderReport(newGuard()))}
        ${box('requests')}
        ${tools('guard','重做保存练习')}
      </div>
      <p>同一句“在打样夹放一张”，在两张桌上可能碰巧交对，也可能拿错。拿同一条旧话再试一次，只改点货的时机或核对的字段。看哪些错单能在入夹前停下，哪些只能事后发现。</p>
      <p class="ft-note">每次提议都针对当下的两只夹子。重取原话只用于这一次，不能替上一版收拾现场。退还试样会留一条新记录，“退回一步”则回到刚才之前。所有变化只在纸上模拟。原文没有说五轮修复也用了这套 Hook，更没有给出摘要出错的概率。运行环境的访问边界另查隔离机制。</p>
      ${refs(here('s2-4','ADK 示例'),link('Goog-06/s2-1','隔离由谁提供'),here('s6','演示没回答的问题'))}
    </section>`
  }

  // The independent reviewer starts only after the two reports arrive.
  // Times in tenths of a second. Waiting time differs from cumulative work.
  const jobKinds={free:'双方都能直接读板宽',after:'图案组须等尺寸组量完'}
  const books={new:'本店规则 · 首列为 0',old:'旧店规则 · 首列为 1',none:'没带编号说明'}
  const newWork=()=>({inputs:'free',book:'new',speed:'5',run:null,previous:null})
  function schedule(s,parallel){
    const step=+s.speed
    const a=12*step,b=8*step
    const lead=parallel?20:0
    const startB=parallel?lead:lead+a
    const finishA=lead+a,finishB=startB+b
    const check=Math.max(finishA,finishB)
    const issues=[]
    if(s.inputs==='after'&&startB<finishA)issues.push('图案组开工时还没有板宽，核的是旧尺寸')
    if(s.book==='old')issues.push('图案组按 1 起算列号，与订单的 0 起算不同')
    if(s.book==='none')issues.push('缺少编号说明，图案组没法确认首列')
    return {parallel,step,book:s.book,inputs:s.inputs,lead,a,b,startB,check,end:check+40,issues}
  }
  const seconds=n=>Number((n/10).toFixed(1))+' 秒'
  function shiftName(r){
    return `${r.parallel?'并行':'顺排'} · 每跳 ${seconds(r.step)} · ${jobKinds[r.inputs]} · ${books[r.book]}`
  }
  function shiftSummary(r){
    return `${seconds(r.end)}后${r.issues.length?'审查退回，'+r.issues.join('。'):'通过改前审查，可以开始改稿'}。`
  }
  function workSheet(r,previous){
    const bar=(label,start,duration,kind)=>`<div class="be-bar">
      <div><b>${label}</b><span>${seconds(start)} 至 ${seconds(start+duration)}</span></div>
      <div class="be-track" aria-hidden="true"><i class="be-${kind}" style="left:${start/240*100}%;width:${duration/240*100}%"></i></div>
    </div>`
    const change=previous?['step','parallel','inputs','book'].filter(k=>previous[k]!==r[k]):[]
    const difference=!previous?'':change.length>1?'同时换了几项条件。先只换一项再比。':
      !change.length?'同样的工单重新排了一次。':
      change[0]==='parallel'?'两次都是 20 跳。只有图案组不等板宽时，提早开工才有用。':
      change[0]==='step'?'改了单跳耗时，分工和审查耗时不变。':'两组还是各做完自己的步骤。输入是否合用要等审查才知道。'
    return `<figure class="be-schedule">
      <figcaption>本次 · ${shiftName(r)}。每条横线都从 0 起，最右为 24 秒。</figcaption>
      ${r.lead?bar('分派',0,r.lead,'assign'):''}
      ${bar('尺寸 · 12 跳',r.lead,r.a,'measure')}
      ${bar('图案 · 8 跳',r.startB,r.b,'draw')}
      ${bar('独立审查',r.check,40,'read')}
      <p>两组的模型等待时间相加， 20 × ${seconds(r.step)}，共 ${seconds(r.a+r.b)}。${r.parallel?'两组同时开始，较慢的尺寸组用 '+seconds(r.a)+'，另有 2 秒分派。':'两组依次工作。'}再留 4 秒审查。没有执行文件修改。</p>
      ${previous?`<p class="be-past">上次 · ${shiftName(previous)}。${shiftSummary(previous)}${difference}</p>`:''}
    </figure>`
  }
  function working(){
    return `<section id="be-work" data-be-group="work">
      <h2>Smitha 为什么要算每一跳？</h2>
      <p>25:27，Smitha Kolan 把开发工作分成三层。<strong>模型</strong>负责高频推理，她举的是 Gemini 3.8 Flash。查文件、改函数、跑测试，一项任务可能连续走 20 到 60 跳。每跳多等一点，串起来就很久。一稿可以有好几跳，不能把这个范围乘上 Billy 的五轮。</p>
      <p><strong>Harness</strong>组织工作。按这期回顾，Google Antigravity 平时能做导航和创建组件，<code>/boost</code> 可以调度专长不同的子 Agent 并行工作，在修改文件前安排独立审查。这里审的是准备怎样改，前面单测查的是改出的程序。</p>
      <p><strong>领域知识</strong>给出这家店的具体约定。她用 Google Skills 举例，提到当时仓库有超过 19,000 个 GitHub 星标、100 多个领域包，涉及 Google Cloud、Firebase、Flutter 和 Maps。收藏数能说明关注度，不能预测改稿正确率。</p>
      <div class="be-zone">
        <h3>两人一起核稿，一定更快吗？</h3>
        <p>订单用 0 起算列号。尺寸组走 12 跳，图案组走 8 跳。并行时多花 2 秒分派任务。无论怎么排，最后由第三人花 4 秒对照订单原件。先按同样条件排两次，再让图案组必须等板宽。</p>
        <div class="be-fields">
          ${options('speed','每跳假设耗时',[[3,'0.3 秒'],[5,'0.5 秒'],[10,'1 秒']],'5')}
          ${options('inputs','图案组的输入',Object.entries(jobKinds),'free')}
          ${options('book','给图案组的知识',Object.entries(books),'new')}
        </div>
        <div class="ft-actions">${btn('serial','先量尺寸再核图')+btn('parallel','一起开工')}</div>
        ${announce('work-note','还没有排班。')+box('work-chart')+tools('work','重排这份订单')}
        <p class="be-note">这是本站假设的工时，两个小组各自串行。缺板宽就先用了旧尺寸，缺约定也会做满既定步骤。只算到改前审查结束，没算返工。并行时这 20 跳不全相继发生。没有调用产品，也没有测价格。</p>
      </div>
      <h3>什么时候值得自己搭一套？</h3>
      <p>Ryan 在 16:47 谈到模型能力与实际产出之间的落差（capability overhang），举的是给云资源提供可调用接口。18:13 他提醒团队重试半年前做不成的事。我的做法是先补上一次缺掉的样板、接口或错误位置。现成框架能提供这些，就继续用。若任务本身是研究不同的循环，替换运行部件才有价值。DeepSeek Harness 的开发者预览就把循环和工具分别做成了插件。</p>
      <p>2026 年 2 月 11 日，Ryan 在 OpenAI 文章中写过一个从空仓起步的团队，五个月内合入约 1,500 个 PR，仓库约百万行。9 月的访谈没有提供那批代码的长期缺陷率，也没用对照实验比较自建与复用。</p>
      <p>同年 12 月再看，还要分清值得留下的检查。Anthropic 用 Opus 5.5 在 44 张模拟客服工单上试过，退款或升级处理后强制再查订单，单票平均成本约增 23%，没看到表现提升。那是重复查询。若准备删掉那张能暴露宽高错误的鱼图，我会先问，还有哪项检查抓得住同一种错？</p>
      <details><summary>便宜的模型放在哪里？再读一次别家的对照</summary>
        <p>MiniMax 中文报告第 26–27 页图 22 与第 50–51 页附录 F.2 比较的是 111 项任务。每组每题计划跑 4 次，剔除平台故障后余 434–442 次，执行失败计零。以 M4 High 协调、M4 Medium 执行作为成本 1、均分 0.700 的基准。</p>
        <p>M4 High 协调、DeepSeek V4.1-Flash-1017 High 执行，按价格加权的成本是 0.28 倍，均分 0.688。另做的角色对调成本是 1.08 倍，原始均分 0.654。附录说反向组保留原始运行结果。这里没有证明等效，也测不到 Gemini 的单跳价格。真要选型，我会先固定工单、验收和等待上限，再交换角色。</p>
      </details>
      ${refs(here('s2-6','Smitha 的三层'),link('OAI-02/s2-1','二月的团队记录'),link('DS-01/s2-1','插件的边界'),link('Anth-21/s2-2','客服实验'),link('MiniMax/pair','交换模型位置'),book('0/5/sec-5-4','全景 · 哪些标准要留在仓库'))}
    </section>`
  }

  // Arrival order is fixed by the counter. The reader assembles the expected
  // printout. In the second brief the *input* stays exactly as it was.
  const bags=[2,10,3,2,12,22]
  const bagName=i=>`${bags[i]} 柜·${'甲乙丙丁戊己'[i]}`
  const names=is=>is.map(bagName).join(' → ')||'空'
  const corrections={
    '':'先挑一项更正',four:'最多只准改四稿',last:'每柜只给末袋一张',first:'每柜只给首袋一张',
    other:'同柜时改为后到先印',lost:'测试机这一次没启动'
  }
  const actions={'':'请选择',handoff:'交接未解决的问题',more:'带失败记录再改一稿',check:'把这份结果交给人验收',machine:'先恢复测试机'}
  const newLock=()=>({input:null,picks:[],call:'',amend:'',msg:'',done:false})
  function outputs(input,amend){
    const arrived=input.slice().sort((a,b)=>a-b)
    const numeric=arrived.slice().sort((a,b)=>bags[a]-bags[b]||a-b)
    const text=arrived.slice().sort((a,b)=>String(bags[a])<String(bags[b])?-1:String(bags[a])>String(bags[b])?1:a-b)
    const first=numeric.filter((x,i,a)=>!i||bags[x]!==bags[a[i-1]])
    const last=numeric.filter((x,i,a)=>i===a.length-1||bags[x]!==bags[a[i+1]])
    const opposite=arrived.slice().sort((a,b)=>bags[a]-bags[b]||b-a)
    const correct=amend==='first'?first:amend==='last'?last:amend==='other'?opposite:numeric
    return {arrived,text,first,correct}
  }
  function originalReceipt(input){
    if(!input)return ''
    const {arrived,text,first,correct}=outputs(input,'')
    return `<div class="be-original"><b>原工单 · 两份错稿都拦住了</b>
      <p>取样顺序　${names(arrived)}</p><p>你的预期　${names(correct)}</p>
      <p>老程序　${names(text)}</p><p>第 4 稿　${names(first)}</p>
      <p>第 4 稿少了一张标签。原定最多改五稿，还有一次，可以把差异送回去。</p></div>`
  }
  function judge(s){
    if(!s.input&&s.picks.length!==3)return '请挑三袋，按你认为应该出单的顺序排好。'
    if(s.input&&!s.amend)return '先选一项更正。原来的三袋都还在。'
    if(s.input&&!s.picks.length)return '还要按新工单排出你预期的标签。'
    if(!s.call)return '还要决定下一步怎么处理第 4 稿。'
    const {text,first,correct,arrived}=outputs(s.input||s.picks,s.amend)
    const cut=s.amend==='lost',valid=equal(first,correct)
    const needed=cut?'machine':valid?'check':s.amend==='four'?'handoff':'more'
    const callOK=s.call===needed
    const prep=s.input?'':`<p>你抽到的三袋按到柜顺序为 ${names(arrived)}。</p>`
    const log=cut?'没有本次测试结果。':`老程序印出 ${names(text)}。第 4 稿印出 ${names(first)}。`
    if(!s.input&&(equal(text,correct)||valid)){
      const countMsg=valid&&equal(text,correct)?'这组三袋让两份稿子都符合原要求。':
        valid?'第 4 稿没有在这组三袋上丢过标签。':'这组三袋按文字和按数字排序的结果相同。'
      return prep+`<p>${log}</p><p>${countMsg}先找出能同时暴露两种错的三袋，再据此判断。</p>`
    }
    const explanation=callOK?'处理办法与当前条件相符。':
      cut?'检查没能运行，手上有可交还的实测差异吗？':
      valid?'这份稿子与更正后的要求还有哪一处不同？':
      s.amend==='four'?'检查发现了差异。再算一下还剩几次改稿机会。':
      '检查已经跑完且发现差异。现在是第 4 稿，最多五稿。'
    const match=equal(correct,s.picks)
    const order=match?'你排的标签符合工单。':correct.length!==s.picks.length?
      '先核对工单要按袋印还是按柜印，确认应出几张。':
      '标签次序或所用的袋子不对。核对数字大小、同柜到达顺序和当前约定。'
    const result=prep+`<p>${log}</p><p>${order}${explanation}</p>`
    if(!match||!callOK)return result
    if(!s.input){
      s.input=arrived
      s.picks=[];s.call=''
      return '第一份测试成立。现在更正一处条件，仍用刚才的三袋。'
    }
    if(!valid||cut)return result+`<p>这一条更正仍然不能让第 4 稿直接送验。换一条，保留刚才抽的三袋。</p>`
    s.done=true
    return `<b>同一份第 4 稿，现在可以交验。</b><p>要求改为每柜只印最早到的一袋。第 4 稿刚好印出 ${names(first)}。原来漏印的那一袋，现在按约定不印。改动的是验收依据，没改程序。</p><p>换到真订单，还要确认谁有权更改要求、适用的是哪一批。别为了让一份错稿过关才改测试。</p>`
  }
  function lockers(){
    return `<section id="be-lockers" data-be-group="lock">
      <h2>寄存柜里，三袋能抓出两种错吗？</h2>
      <p>寄存处要给每袋印一张标签，按柜号<strong>从小到大</strong>出单。同柜先到的先印。老程序把号码当文字，从首位逐字比较。今天的第 4 稿改成按数字排，却把同柜的袋子合成一张，只印最早到的那袋。</p>
      <p>现在测试机正常，每次修改后都测。最多改五稿。有失败且还有次数，可以把失败送回。用完次数仍错就交接。测试通过才能交人验收。今天的测试该用哪三袋，才能同时抓住这两种错？</p>
      <div class="be-zone">
        ${box('original')}
        <div id="be-second" hidden>
          <h3>只改一条，能让原稿送验吗？</h3>
          <p>柜台更正了工单，程序和刚才选中的三袋不变。找一条让第 4 稿可以直接交验的更正。重新点出应该印的标签和次序，按更正后的条件判断下一步。换更正时要重排。</p>
          ${options('amend','本次更正',Object.entries(corrections),'')}
        </div>
        ${box('pick-help','六袋按到达顺序列出。点三袋，按你期望的出单顺序点。再点一次移走。')}
        <div class="be-bags">${bags.map((_,i)=>btn('bag-'+i,bagName(i),'','aria-pressed="false"')).join('')}</div>
        <p id="be-order" role="status" aria-atomic="true">还没排标签。</p>
        ${options('call','第 4 稿往哪里去',Object.entries(actions),'')}
        <div class="ft-actions">${btn('judge','拿我的测试核对','ft-primary')+btn('clear','清空这行标签','ft-text')}</div>
        ${announce('lock-note')+tools('lock','重选寄存条')}
      </div>
      <p class="ft-note">柜台和两份程序是本站练习。第二张工单的更正供反事实比较，不会追改第一轮。</p>
      <p>下次同事请你“把这条要求再写一遍”，可以先找一件刚才会做错的实物。让错稿在它面前失败，留住出错的位置，再找一件不同的实物验收。</p>
      ${refs(here('experiment','重新试印'),here('be-repair','追一轮改稿'),here('s9','回到完整精读'))}
    </section>`
  }

  function updateSuite(s,id,v){
    s.msg=''
    if(id.startsWith('test-')){
      const artId=id.slice(5)
      s.ids=tests.filter(x=>x===artId?!s.ids.includes(x):s.ids.includes(x))
    }else if(id==='rule')s.rule=v
    else if(id==='lint')s.lint=v
    else if(id==='compare'){
      if(!s.ids.length){s.msg='至少选一张样板。没有运行任何检查。';return}
      const m=matrix(s)
      if(s.last&&!equal(s.last,m))s.previous=s.last
      s.last=m
    }
    if(s.last&&(!equal(suiteOf(s),suiteOf(s.last))||s.lint!==s.last.lint)){s.previous=s.last;s.last=null}
  }
  function updateRepair(s,id,v,q){
    s.msg=''
    if(['seed','signal','cap','machine'].includes(id)){s[id]=v;return}
    if(id==='resume'){
      if(s.run?.status!=='blocked')return
      s.run.resumed=true
      proceed(s.run)
      return
    }
    if(id==='verify'){
      if(s.run?.status==='pass')s.run.checked=true
      return
    }
    if(!q.ids.length){s.msg='上节没有选样板，未开新试验。先选一张。';return}
    const n=(s.run?.n||0)+1
    if(s.run)s.previous=s.run
    s.run=newRun(planOf(s,q),id==='single'?'once':'loop',n)
    proceed(s.run)
  }
  function updateLock(s,id,v){
    s.msg='';s.done=false
    if(id==='amend'){s.amend=v;s.picks=[];s.call=''}
    else if(id==='call')s.call=v
    else if(id==='clear')s.picks=[]
    else if(id==='judge')s.msg=judge(s)
    else if(id.startsWith('bag-')){
      const k=Number(id.slice(4))
      if(s.picks.includes(k))s.picks=s.picks.filter(n=>n!==k)
      else if(s.picks.length===3)s.msg='最多试三袋。先点掉一袋，再换一袋。'
      else s.picks.push(k)
    }
  }
  const boot={paper:newPaper,suite:newSuite,repair:newRepair,guard:newGuard,work:newWork,lock:newLock}
  const homes={paper:'paper-heart',suite:'test-heart',repair:'seed',guard:'memory',work:'speed',lock:'bag-0'}
  function mount(host){
    const by=id=>host.querySelector('#be-'+id)
    const states={},historyOf={},rendered=new Map()
    for(const k of Object.keys(boot)){states[k]=boot[k]();historyOf[k]=[]}
    function html(id,text){
      if(rendered.get(id)===text)return
      rendered.set(id,text)
      by(id).innerHTML=text
    }
    const pick=(id,k)=>{if(by(id).value!==String(k))by(id).value=k}
    const pressed=(id,p)=>by(id).setAttribute('aria-pressed',String(p))
    function drawRepair(){
      const s=states.repair,r=s.run,old=s.previous,q=states.suite
      for(const id of ['seed','signal','cap','machine'])pick(id,s[id])
      const differs=r&&!equal(planOf(s,q),r.plan)
      html('in-use',q.ids.length?'下次测试用'+titleOf(q)+'。':'下次测试还没有选样板。')
      let result=r?`<b>试验 ${r.n}</b> · ${finish(r)}`:'还没开始。先试一次单次检查，或直接从新稿起步。'
      if(r?.checked)result=`<b>试验 ${r.n}</b> · 所选测试通过。钥匙${print('key',r.rows.at(-1).k).diff.length?'未通过':'也通过了'}。`
      if(differs)result+=' 下次设置已变，这份记录仍按原条件。'
      html('run-note',s.msg&&!q.ids.length?s.msg+(r?' '+result:''):result)
      by('resume').hidden=r?.status!=='blocked'
      by('verify').hidden=r?.status!=='pass'
      html('history',history(r))
      html('held',held(r))
      const oldResult=old?.checked?' 另验钥匙，'+(print('key',old.rows.at(-1).k).diff.length?'不合格。':'合格。'):''
      html('prev-run',old?`<details><summary>上次试验 ${old.n} · ${modeLabel(old)}，跑了 ${old.rows.length} 次测试</summary><p>${finish(old)}${oldResult}</p>${history(old)+held(old)}</details>`:'')
    }
    function draw(k){
      const s=states[k]
      by(k+'-undo').disabled=!historyOf[k].length
      if(k==='paper'){
        for(const id of tests)pressed('paper-'+id,s.id===id)
        html('proof',proof(s.id,'old'))
        html('example',columnText(s.id))
        html('paper-note',s.msg)
      }else if(k==='suite'){
        for(const id of tests)pressed('test-'+id,s.ids.includes(id))
        pick('rule',s.rule);by('lint').checked=s.lint
        const summary=s.ids.length?'将用'+titleOf(s)+'。'+(s.previous?'还没重查。':''):'请至少选一张样板。'
        html('shop-note',s.msg||(s.last?matrixSummary(s.last):summary))
        html('matrix',matrixResult(s.last))
        html('prev-matrix',s.previous?`上次 · ${titleOf(s.previous)} · ${s.previous.lint?'加静态检查':'不限写法'}。${matrixSummary(s.previous)}`:'')
        drawRepair()
      }else if(k==='repair')drawRepair()
      else if(k==='guard'){
        const last=s.log.at(-1)
        const changed=last&&['memory','desk','check'].some(id=>s[id]!==last[id])
        for(const id of ['memory','desk','check'])pick(id,s[id])
        html('remember',memories[s.memory][1])
        html('guard-note',last?guardReceipt(last)+(changed?' 下次条件已改，尚未再写。':''):'试着交一张图，看老板能否签收。')
        html('folders',folderReport(s))
        html('requests',s.log.length>1?`<details><summary>前 ${s.log.length-1} 次操作的点货单</summary>${s.log.slice(0,-1).map(x=>`<p>${guardReceipt(x)}</p>`).join('')}</details>`:'')
      }else if(k==='work'){
        pick('inputs',s.inputs);pick('book',s.book);pick('speed',s.speed)
        const differs=s.run&&!equal(s.run,schedule(s,s.run.parallel))
        html('work-note',s.run?shiftSummary(s.run)+(differs?' 新条件还没排，图中仍是原安排。':''):'还没有排班。')
        html('work-chart',s.run?workSheet(s.run,s.previous):'')
      }else{
        html('original',originalReceipt(s.input))
        by('second').hidden=!s.input
        by('call').disabled=by('judge').disabled=!!s.input&&!s.amend
        pick('amend',s.amend);pick('call',s.call)
        for(let i=0;i<bags.length;i++){
          pressed('bag-'+i,s.picks.includes(i))
          by('bag-'+i).disabled=!!s.input&&(!s.input.includes(i)||!s.amend)
        }
        html('pick-help',s.input?(s.amend?'仍用刚才三袋。按新要求点出应该印的标签，再点取消。':'先选更正，才能重排。'):'六袋按到达顺序列出。点三袋，按你期望的出单顺序点。再点一次移走。')
        html('order',s.picks.length?'你的预期　'+names(s.picks):'还没排标签。')
        html('lock-note',s.msg)
      }
    }
    function focus(id,room=75){
      const el=by(id)
      if(!el||el.disabled||el.closest('[hidden]'))return
      if(host.ownerDocument.activeElement!==el)el.focus({preventScroll:true})
      const rect=el.getBoundingClientRect()
      if(rect.top<114||rect.bottom+room>window.innerHeight-16)el.scrollIntoView({block:'center',inline:'nearest'})
    }
    function action(e){
      const control=e.target.closest(e.type==='change'?'select,input':'button')
      if(!control||control.disabled||control.closest('[hidden]')||!control.id.startsWith('be-'))return
      const k=control.closest('[data-be-group]').dataset.beGroup
      const id=control.id.slice(3),v=control.type==='checkbox'?control.checked:control.value
      const stack=historyOf[k]
      if(id===k+'-undo'||id===k+'-reset'){
        const event=id===k+'-undo'?stack.pop():null
        if(!event)stack.length=0
        states[k]=event?event.before:boot[k]()
        draw(k)
        focus(event?.id||homes[k])
        return
      }
      const before=states[k],s=copy(before)
      let target=id
      if(k==='paper'){
        const x=id.slice(6)
        if(x!==s.id){s.previous=s.id;s.id=x}
        s.msg=examine(s)
      }else if(k==='suite')updateSuite(s,id,v)
      else if(k==='repair'){
        updateRepair(s,id,v,states.suite)
        if(id==='resume')target=s.run.status==='pass'?'verify':s.run.mode==='once'?'single':'loop'
      }else if(k==='guard'){
        if(['memory','desk','check'].includes(id))s[id]=v
        else s.log.push({...request(s,id),memory:s.memory,desk:s.desk,check:s.check})
      }else if(k==='work'){
        if(['book','inputs','speed'].includes(id))s[id]=v
        else{s.previous=s.run;s.run=schedule(s,id==='parallel')}
      }else{
        updateLock(s,id,v)
        if(!before.input&&s.input)target='amend'
      }
      if(!equal(before,s)){
        stack.push({before,id})
        states[k]=s
        draw(k)
      }
      if(e.type==='click')focus(target,k==='guard'?300:id.startsWith('bag-')?10:105)
    }
    host.addEventListener('click',action)
    host.addEventListener('change',action)
    for(const k of Object.keys(boot))draw(k)
  }
  window.studyFeatures[key]={
    title:'只试了方板，怎么知道程序修好了？',menu,
    render(){return opening()+shop()+repairing()+guard()+working()+lockers()},
    mount
  }
})()
