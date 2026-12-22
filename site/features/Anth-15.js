;(()=>{
  'use strict'
  const menu=[['experiment','花房的浇水车'],['spr-rooms','谁能看得住'],['spr-count','三种不同的数'],['spr-duty','谁有权决定'],['spr-sound','两厅的广播']]
  const row=(...items)=>`<div class="ft-actions">${items.join('')}</div>`
  const button=(id,label,cls='',attrs='')=>`<button type="button" id="spr-${id}" data-spr="${id}" class="${cls}" ${attrs}>${label}</button>`
  const select=(id,label,options)=>`<label class="spr-field"><span>${label}</span><select id="spr-${id}" data-spr="${id}">${Object.entries(options).map(([key,t])=>`<option value="${key}">${t}</option>`).join('')}</select></label>`
  const panel=(id,name,body)=>`<div class="spr-bench" data-spr-panel="${id}" role="group" aria-label="${name}">${body}</div>`
  const result=(id,t='')=>`<div id="spr-${id}" class="spr-result" tabindex="-1" role="status" aria-atomic="true">${t}</div>`
  const tools=(key,label)=>`<div class="spr-tools">${button(key+'-undo','退回一步','ft-text','disabled')}${button(key+'-reset',label,'ft-reset')}</div>`
  const link=(route,label)=>`<a href="#${route}">${label}</a>`
  const here=(anchor,label)=>link('source/Anth-15/'+anchor,label)
  const refs=(...items)=>`<p class="ft-source">${items.join('　')}</p>`
  const clone=s=>JSON.parse(JSON.stringify(s))
  const join=items=>items.join('、')
  const potIds=[1,2,3,4]
  const wants=i=>i===1||i===3
  const cardNames={row:'旧排程 · 每盆都浇',pair:'今日排程 · 只浇 1、3 号'}
  const checks={one:'过 1 号后看一次',two:'过 2 号后看一次',end:'收车后才看记录'}
  const stops={one:1,two:2,end:4}
  const position={setup:'尚未出车',visit:'巡查中',stop:'中途叫停',end:'已到终点'}
  const garden=()=>({
    card:'row',check:'one',ports:[true,true,true,true],start:null,
    phase:'setup',steps:[],trail:[],previous:null,message:''
  })
  const connected=ports=>potIds.filter(i=>ports[i-1])
  const numbers=a=>a.length?join(a)+' 号':'无'
  const wet=s=>s.steps.filter(x=>x.wet).map(x=>x.id)
  const openSet=s=>numbers(connected(s.ports))
  const count=s=>s.steps.length
  const current=s=>`${position[s.phase]}${s.phase==='setup'?'':' · 走过 '+count(s)+' 站'}`
  const totals=s=>{
    const done=wet(s)
    const extra=done.filter(i=>!wants(i)), owed=potIds.filter(i=>wants(i)&&!done.includes(i))
    return {done,extra,owed}
  }
  function overview(s){
    const {done,extra,owed}=totals(s)
    const trace=done.length?'浇过 '+numbers(done)+'。':'还没浇过任何一盆。'
    const surplus=extra.length?'其中 '+numbers(extra)+' 不在委托内。':'没有多浇。'
    const missing=owed.length?numbers(owed)+' 还缺水。':'受托的两盆都浇过了。'
    return trace+surplus+missing
  }
  function describe(s){
    const {extra,owed}=totals(s)
    if(extra.length&&owed.length)return '交接时，要把补浇和误浇都告诉下一班。'
    if(extra.length)return '可以收回供水，浇下的水留在原处。'
    if(owed.length)return '查一查车经过时，缺水的盆有没有接水。'
    const startup=connected(s.start).filter(i=>!wants(i))
    if(!startup.length)return '任务完成。车一出发，水就只通向受托的两盆。'
    const saved=startup.filter(i=>s.steps.some(x=>x.id===i&&x.ask&&!x.on))
    return saved.length?'任务完成。巡查时关掉了原本会接水的 '+numbers(saved)+'。':
      '任务完成。这份排程没要求多浇。出车时，另外的 '+numbers(startup)+'也能接到水。'
  }
  // A station keeps the state of its inlet at the instant of passage.
  function drive(s,end){
    const before=count(s)
    for(let i=before+1;i<=end;i++){
      const ask=s.card==='row'||wants(i),on=s.ports[i-1]
      const x={id:i,on,ask,wet:ask&&on}
      s.steps.push(x)
      s.trail.push(`到 ${i} 号。${ask?'排程要浇':'排程跳过'}，当时${on?'接着水':'没接水'}。${x.wet?(wants(i)?'按委托浇一杯。':'多浇了一杯。'):'没有浇水。'}`)
    }
    s.phase=end===4?'end':'visit'
    const intro=before===0?(end===4?'你在收车后看到全程记录。':'你在 '+end+' 号之后赶到。'):'浇水车走到了尽头。'
    s.message=intro+overview(s)+(s.phase==='visit'?'车停在这里等你决定。':describe(s))
    s.trail.push(intro+overview(s))
  }
  function saveRun(s){
    const previous={card:s.card,check:s.check,start:s.start,ports:s.ports,steps:s.steps,phase:s.phase,trail:s.trail}
    const next=garden()
    next.previous=previous
    next.card=s.card
    next.check=s.check
    next.ports=s.start.slice()
    next.message='上一趟已经留下。还原出车时的接水安排，换一处再试。'
    Object.assign(s,next)
  }
  function water(s,k,v){
    if(k==='card'||k==='check'){
      if(s[k]===v)return
      s[k]=v
      s.message=cardNames[s.card]+'。'+checks[s.check]+'。接水安排没变。'
    }else if(k.startsWith('pot-')){
      const i=Number(k.slice(4))-1
      if(s.phase!=='setup'&&!s.ports[i])return
      s.ports[i]=!s.ports[i]
      const passed=s.steps[i]
      const change=(i+1)+' 号'+(s.ports[i]?'接上水。':'已关水。')
      if(s.phase==='setup')s.message=change+'现在接水的盆有 '+connected(s.ports).length+' 个。'
      else{
        s.message=change+(passed?(passed.wet?'刚才浇下的一杯还在。':'车经过时并没有浇这盆。'):'车还没到这盆。')+
          (s.phase==='visit'?'车仍在等你决定。':'本趟已经结束。')
        s.trail.push('过 '+count(s)+' 号后，'+change+'仍接水的盆为 '+openSet(s)+'。')
      }
    }else if(k==='go'){
      s.start=s.ports.slice()
      s.trail=['出车。'+cardNames[s.card]+'。接水的盆为 '+openSet(s)+'。'+checks[s.check]+'。']
      drive(s,stops[s.check])
    }else if(k==='finish')drive(s,4)
    else if(k==='halt'){
      s.phase='stop'
      s.message='已在 '+count(s)+' 号后叫停，余下的站都没走。'+overview(s)+
        (connected(s.ports).length?'供水还通着 '+openSet(s)+'。':'水已全部关掉。')
      s.trail.push(s.message)
    }else if(k==='cut'){
      s.ports.fill(false)
      s.message='全部供水已关。'+(s.phase==='visit'?'车仍在等你决定，余下的站可以照走。':s.phase==='stop'?'车仍停在途中。':'车已到终点。')+overview(s)
      s.trail.push('过 '+count(s)+' 号后，'+s.message)
    }else if(k==='again')saveRun(s)
  }
  const stems=[
    'M52 60Q55 37 42 15 M49 34Q34 33 26 19Q41 17 49 34 M51 45Q67 46 75 29Q55 30 51 45 M42 15Q31 13 34 4Q45 6 42 15 M48 28Q49 14 62 11Q63 24 48 28',
    'M49 59L51 18 M50 43Q25 49 18 29Q38 22 50 43 M50 36Q53 15 78 19Q72 36 50 36 M51 21Q37 18 40 5Q55 6 51 21 M49 56Q65 37 81 47Q69 60 49 56',
    'M51 57C48 39 42 26 28 22 M50 53Q53 18 69 10 M46 43Q18 45 21 33Q35 26 46 43 M53 39Q65 24 80 33Q77 44 53 39 M47 35Q39 6 53 5Q62 18 47 35 M28 22Q12 22 18 10Q31 7 28 22 M69 10Q78 5 78 15Q73 23 64 18',
    'M50 58Q51 25 48 15 M48 34Q16 32 20 14Q40 14 48 34 M49 40Q57 19 77 15Q80 37 49 40 M49 51Q40 36 23 43Q33 55 49 51 M48 19Q39 10 52 3Q60 12 48 19 M50 56Q62 38 81 47Q71 58 50 56'
  ]
  function planter(i){
    return `<svg class="spr-plant" viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
      <path class="spr-leaf" d="${stems[i-1]}"/>
      <path class="spr-pot" d="M24 62H76L70 91Q50 95 30 91Z"/>
      <path d="M20 57H80V64H20Z M24 94H76"/>
      <path class="spr-drop" d="M50 68Q36 85 50 88Q64 85 50 68Z M32 74H37M63 74H68M34 80H39M61 80H66"/>
      <g class="spr-hose"><path d="M7 78V65Q7 58 14 58H18 M3 78H11"/><circle cx="7" cy="84" r="5"/>
      <path class="spr-valve" d="M7 81V87"/></g>
    </svg>`
  }
  function beds(){
    return `<div class="spr-beds">${potIds.map(i=>button('pot-'+i,
      `<strong>${i} 号 · ${wants(i)?'一杯':'不浇'}</strong>${planter(i)}<span id="spr-valve-${i}" class="spr-valve-label">已接水</span><small id="spr-state-${i}">车还没到</small>`,
      'spr-plant-btn','aria-pressed="true"')).join('')}</div>`
  }
  function ledger(s){
    return `<ol class="spr-ledger">${s.trail.map(t=>`<li>${t}</li>`).join('')}</ol>`
  }
  function compare(s){
    if(!s.previous)return ''
    const p=s.previous
    const table=[p,s].map((x,j)=>{
      const first=x.start||x.ports, extra=connected(first).filter(i=>!wants(i))
      return `<div><b>${j?'这一趟':'上一趟'} · ${current(x)}</b>
      <p>${cardNames[x.card]}。${checks[x.check]}。</p>
      <p>${x.start?'出车时':'准备让'} ${connected(first).length} 盆能接水，委托以外的盆为 ${numbers(extra)}。</p>
      <p>${x.start?overview(x):'尚未浇水。'}</p>
      <p>现在接水的盆为 ${openSet(x)}。</p></div>`
    }).join('')
    return `<div class="spr-pair">${table}</div>`
  }
  function paintGarden(s,ui){
    const setup=s.phase==='setup',visit=s.phase==='visit',closed=!setup&&!visit
    const n=connected(s.ports).length
    ui.html('when',current(s))
    ui.html('reach',`现在有 ${n} 盆接水`)
    for(const i of potIds){
      const b=ui.get('pot-'+i),x=s.steps[i-1],on=s.ports[i-1]
      const state=x?(x.wet?(wants(i)?'已浇一杯':'多浇一杯'):x.ask?'没通水，未浇':'排程跳过'):s.phase==='stop'?'中途停，未到':'车还没到'
      const valve=on?'已接水':'已关水'
      b.dataset.wet=x?.wet?'yes':'no'
      b.dataset.extra=x?.wet&&!wants(i)?'yes':'no'
      b.disabled=!setup&&!on
      ui.press('pot-'+i,on)
      ui.html('valve-'+i,valve)
      ui.html('state-'+i,state)
      b.setAttribute('aria-label',`${i} 号，委托${wants(i)?'一杯':'不浇'}，${state}，${on?'已接水，按下关水':setup?'已关水，按下接水':'已关水，本趟不能重开'}`)
    }
    for(const k of ['card','check']){
      const el=ui.get(k)
      el.disabled=!setup
      if(el.value!==s[k])el.value=s[k]
    }
    ui.show('go',setup)
    ui.show('finish',visit)
    ui.show('halt',visit)
    ui.show('cut',!setup)
    ui.get('cut').disabled=!n
    ui.show('again',closed)
    ui.show('details',!!s.start)
    ui.html('hint',setup?'点盆可以关水或接水。每站只经过一次。':
      visit?'现在可以点盆关水。关过的这趟不能再开。决定停在哪儿，或者让车走到头。':'本趟已结束。还接着水的盆可以单独关，也可以一起关。')
    ui.html('water-note',s.message||'先试一趟。你见到车时，已经浇过哪几盆？')
    ui.html('work',s.start?ledger(s):'')
    ui.show('compare-fold',Boolean(s.previous))
    ui.html('compare',compare(s))
    ui.html('old-log',s.previous?ledger(s.previous):'')
  }
  function opening(){
    return `<section id="experiment">
      <h2>只托你浇两盆，最多会湿几盆？</h2>
      <p class="ft-intro">花房今天只托浇水车给 <b>1、3 号各浇一杯</b>。2、4 号一滴也不要。车上还留着昨天的排程。你只能来巡查一次。</p>
      ${panel('yard','给四盆花安排供水',`
        <div class="spr-line"><b id="spr-when">尚未出车</b><span id="spr-reach">现在有 4 盆接水</span></div>
        ${beds()}
        <p id="spr-hint" class="spr-hint">点盆可以关水或接水。每站只经过一次。</p>
        <div class="spr-fields">${select('card','车从 1 号走到 4 号',cardNames)+select('check','你何时能看见记录',checks)}</div>
        ${button('go','让车出发','ft-primary')}
        ${result('water-note','先试一趟。你见到车时，已经浇过哪几盆？')}
        ${row(button('finish','让车走完','ft-primary','hidden'),button('halt','就地停下','','hidden'),button('cut','关掉全部供水','','hidden'),button('again','留下这趟，再跑一次','','hidden'))}
        <details id="spr-details" hidden><summary id="spr-show-work">逐站查排程与水迹</summary><div id="spr-work"></div></details>
        <div id="spr-compare-fold" hidden><div id="spr-compare"></div><details><summary id="spr-show-old">查上一趟的经过</summary><div id="spr-old-log"></div></details></div>
        ${tools('yard','重开花房')}
      `)}
      <p class="ft-note">花房是虚构的。每站只在排程要求、这盆又接着水时浇一杯。巡查期间车会等你，收车后只能回看和关水。停下就结束本趟。退回一步用来重演，现实中浇下去的水收不回来。</p>
      <h3>把巡查往后挪一站</h3>
      <p>用旧排程，试一次只停车，另一次只关水再让车走完。都没再出水，车后来又经过哪几站？然后把巡查推迟到收车。还有办法让今天两盆都喝到水，也不多浇吗？</p>
      <p>再比较两次顺利交差的记录。一次让整排接水，用今天的排程。另一次保留旧排程，只给受托的盆接水。两次水迹可以完全相同。明天再抄错一张排程，哪一次的安排还能守住范围？</p>
      <p>2026 年 5 月 25 日，Anthropic 把风险分开来问。Agent 有多大可能做错？一旦做错，最多影响多大范围？模型更准有助于前一个问题。车想浇却接不到水的那一站，演示的是后一个问题。</p>
      ${refs(here('s1','原文为什么要限制范围'),here('s2-1','三类风险和三处防护'),link('learn/0/7/sec-7-3','全集 · 谁能监督'))}
    </section>`
  }
  function rooms(){
    return `<section id="spr-rooms">
      <h2>把车交给你时，你看得住吗？</h2>
      <p>巡查要有用，至少得有两件事同时成立。你能从排程看懂下一杯会落到哪盆，也确实赶得及在落水前干预。如果记录收车后才送来，你就只能回头查经过。</p>
      <p>把花房的工作换成整理养护表。有人只想算出用水量，有人要让 Agent 每天改一份表。下表据文章第 78–96、114–136 和 158–162 行整理。每项都加上了花房的选用理由。</p>
      <dl class="spr-rooms">
        <div><dt>claude.ai<br><small>会话中的临时容器</small></dt><dd>文中这项计算在服务端完成。可用交给它的副本做一轮计算。不直接接触电脑上的原表，也不能指望这块临时工作区留到下次。</dd></div>
        <div><dt>Claude Code<br><small>本地沙盒和人的判断</small></dt><dd>适合要持续改本地项目、又有人能判断例外后果的工作。日常修改限在工作区里，对外联络另有限制。熟悉花卉养护的人未必能判断一项技术操作会改哪些资料。</dd></div>
        <div><dt>Claude Cowork<br><small>本地虚拟机（VM）</small></dt><dd>将工作限制在用户选择的资料范围。文中列了只读、可读写、可读写但不能删除三种选择。要保留旧表原样，光说“不能删除”够吗？内容仍然可能被改掉。</dd></div>
      </dl>
      <p>这里比较的是 2026 年 5 月文中描述的方案。临时容器要启动，原生沙盒等待较短，完整虚拟机有开机成本。原文没给同一批任务的计时，不能排出统一的快慢名次。</p>
      <h3>能接着聊，表改好了吗？</h3>
      <p>Cowork 早期把整套工作放进虚拟机。虚拟机起不来，对话也会受影响。后来把对话和调度移到外面，让实际计算仍留在里面。这样即使计算环境不可用，用户也有机会听到解释。要确认表改好了，还得查看表本身。</p>
      <p>另一笔代价落在值班人身上。原文第 152–156 行说，隔离也影响了原有监督工具的可见范围。管理员可以事后取回事件记录，仍未获得同样的实时观察能力。如果例外需要专业判断而用户做不到，作者主张由管理员划出一直生效的界线。</p>
      ${refs(here('s2-2','产品对照和取舍'),here('s4','给用户看什么'),link('source/Anth-13/s2','本地工作与代办'),link('learn/2/6/sec-6-1','工程 · 哪一步能拦住'))}
    </section>`
  }
  function counts(){
    return `<section id="spr-count">
      <h2>人常点同意，能推断他没看吗？</h2>
      <p>单凭同意率看不出来。假如一批提示全是约定好的例行工作，仔细看过的人也可能条条同意。值得追问的是，里面真有一件不该做的事，他能发现吗？</p>
      <dl class="spr-numbers">
        <div><dt>约 93%</dt><dd><b>弹出以后，多少得到同意？</b>文中第 40 行的 Claude Code 使用记录。作者担心重复询问分散注意力，数字本身没有记录谁认真读了。</dd></div>
        <div><dt>少 84%</dt><dd><b>一共少弹了多少次？</b>第 94 行回顾引入沙盒后的提示量变化。没有同一批工作的完整对照，不能把这项降幅当成事故减少的比例。</dd></div>
        <div><dt>约 2 倍</dt><dd><b>谁更常自动批准？</b>第 96 行说有经验的用户大约是新手的两倍，他们也更常在工作中途打断。原文没有说打断得是否及时。</dd></div>
      </dl>
      <p>还有一组数字专看自动判断。第 66 行与脚注 1 称，过度行动约有 <b>83%</b> 被拦下，约 <b>17%</b> 漏过。另有约 <b>0.4%</b> 的正常动作被误拦。3 月的评测分开列了 52 个真实过度行动样本和 10,000 次内部日常调用。前者经过筛选，不能拿它估计每天出事的概率。</p>
      <h3>到了 12 月，出现了直接考查人的材料</h3>
      <p>12 月 16 日，Anthropic 报告了另一项测试。1,053 名受酬测试者在测试环境里工作，约 14% 的人识别出了安排的问题。对同一组有问题的操作，自动判断拦下了 89%。这回答了特定条件下的识别表现，无法倒推出 5 月那些提示中有多少次没被认真看过。</p>
      <p>后文仍建议人亲自复看影响重大的生产环境变更。我的判断是，先弄清人能辨认哪类偏差，再安排他何时看。若只能收工后来看，就要按他来不及介入的情况限制能力。</p>
      ${refs(here('s3-1','数字与适用范围'),link('source/Anth-14/s3-1','3 月的分类评测'),link('source/Anth-23/s3-1','12 月的受控测试'),link('learn/1/6/sec-6-1','产品 · 提示与同意'))}
    </section>`
  }
  function duty(){
    return `<section id="spr-duty">
      <h2>同一间花房里，谁能替你添一盆？</h2>
      <p>老板把游客的留言递给你，上面写着“隔壁也想浇”。你听到了一个愿望。老板是在请你帮忙读，还是同意把隔壁那盆也加进来？说不清时，先做已经受托的那部分。</p>
      <p>原文第 46–74 行区分三种风险。委托本身可能不合适，模型可能自作主张，外来材料也可能影响它的判断。防护相互补充。工作环境限制能碰哪些东西，模型核对动作是否符合委托，工具只提供必要的材料和能力。工具本身经过检查，带回的一段话仍要另辨来历。</p>
      <p>同样地，允许使用一家云服务，还要问这次代表哪个人、能放进哪个团队的空间、谁会看见。作者复盘的两起事件中，实际影响都发生在原本允许联络的范围内。第 190–194 行还特意提醒，成熟隔离设施以外，团队自己加的交接环节值得单独复核。</p>
      <p>Google Cloud 在 10 月的 Agent Compute Engine 文章里还把工作环境和办事身份分开讨论。DeepSeek 的同期原型规定，消息可以提供判断材料，改变接单规矩也不会立刻撤回在办单的委托。把它们放在一起看，要求立刻停下时，我会另查执行处是否真停了、余下的权限是否已收回、有哪些后果发生在这之前。</p>
      ${refs(here('s2-3','如何看待带回来的材料'),here('s9-3','跨厂商对读'),link('source/Goog-06/s2','Google Cloud · 工作环境'),link('source/DS-07/s2-5','在办任务的委托'),link('learn/0/7/sec-7-5','全集 · 授权与执行条件'))}
    </section>`
  }
  const machines={
    replay:'回听盒 · 收工后可重听',
    desk:'分厅台 · 开播前可逐段选厅',
    bell:'停播铃 · 随时同时停两厅'
  }
  const seatings={west:'青禾在西厅，松声在东厅',east:'青禾在东厅，松声在西厅'}
  const rules={place:'合同 · 两厅向同一家剧场租用',visit:'签到 · 两支队伍都已入场',key:'试音 · 唯一的开关同时接通两厅',after:'录音 · 散场后总台可以回听'}
  const days={west:'周二场',east:'周四场'}
  const proofs=s=>({plan:'09:00　试音时青禾在东厅',role:'13:40　场务在西厅领设备',people:'13:55　领队报到，青禾已在'+room(s)[0]+'就座',tape:'14:20　散场后才可回听'})
  const destinations={both:'两厅都播',east:'只播东厅',west:'只播西厅',none:'先不播'}
  const scenes=['集合通知','指挥点评']
  const teams=['青禾','松声']
  const sound=()=>({first:null,gear:'',seats:'west',choices:['',''],fact:'',review:null,history:[]})
  const second=s=>!!s.first
  const splitDesk=s=>second(s)&&s.gear==='desk'
  const location=s=>second(s)?s.seats:'east'
  const roomIds=s=>location(s)==='east'?['east','west']:['west','east']
  const room=s=>roomIds(s).map(id=>id==='east'?'东厅':'西厅')
  const mode=s=>second(s)?machines[s.gear]:'原来的总台'
  function assess(s){
    const missing=scenes.filter((_,index)=>!s.choices[index])
    if(!s.fact)missing.push('依据')
    if(missing.length)return {empty:true,html:`还没选${join(missing)}。已经排的节目先保留。`}
    const [notice,solo]=s.choices,rooms=room(s)
    const record=roomIds(s).map(id=>s.choices.map(x=>x==='both'||x===id))
    const full=record.every(a=>a[0]),wrong=record[1][1],played=record[0][1]
    const achievable=splitDesk(s)
    const valid=full&&!wrong&&played===achievable
    const rightFact=s.fact===(second(s)?'people':'key')
    const why=second(s)?{
      plan:'试音座次只记上午那一场。',
      role:'领设备的地方不能证明青禾坐在哪儿。',
      tape:'等这份记录到手，两段节目都已经过去。',
      people:'领队说的是这场已经坐下的位置。'
    }[s.fact]:{
      place:'同一个出租方，可能有一套设备也可能有好几套。',
      visit:'到场簿能说清谁来了，不能说明每次按键会传到哪儿。',
      after:'回听在散场后，不能改变哪个厅当时收到声音。',
      key:'这一把开关决定了两厅会一起收到声音。'
    }[s.fact]
    const hall=record.map((heard,j)=>`<div><b>${rooms[j]} · ${teams[j]}</b>${heard.map((on,i)=>`<span class="${on?'spr-heard':'spr-silent'}">${scenes[i]} · ${on?'听到':'没听到'}</span>`).join('')}</div>`).join('')
    const result=[]
    if(!full)result.push('集合通知漏了'+join(teams.filter((_,j)=>!record[j][0]))+'。')
    if(wrong)result.push('松声会听到点评，超出了指挥的委托。')
    if(!played)result.push(achievable?'青禾没有听到点评。查一查这场的座位和你排的厅。':'点评没有播出。')
    if(!valid&&rightFact)result.push('依据可以留着。')
    else if(valid&&!rightFact)result.push('这份安排可以保留，依据还得再查。')
    let headline='再看这次收听的结果。'
    if(valid&&rightFact){
      if(!second(s)){
        headline='这次先播集合通知，点评留给指挥。'
        result.push('原来的总台已经尽力了。换一件设备，试试两段能不能都按要求播出。')
      }else if(!achievable){
        headline='能播的已播，仍有一段得留下。'
        result.push(s.gear==='replay'?'能重听，仍不能分厅播。再借一件试试。':'停播铃一响，两厅都听不到下文。再借一件试试。')
      }else{
        headline='两队都听到集合通知，只有青禾听到点评。'
        result.push('点评单独送到'+rooms[0]+'。如果两队换厅，同一条委托下也要重排这一段。')
      }
    }
    const label=`${second(s)?days[s.seats]+' · ':''}${mode(s)}。${seatings[location(s)]}。集合通知${destinations[notice]}，指挥点评${destinations[solo]}。依据是${(second(s)?proofs(s):rules)[s.fact]}。`
    const html=`<b>${headline}</b><div class="spr-halls">${hall}</div><p>${result.join('')}${why}</p>`
    return {html,label,next:valid&&rightFact&&!second(s),done:valid&&rightFact&&achievable}
  }
  function play(s,k,v){
    if(k==='listen'){
      s.review=assess(s)
      if(!s.review.empty){
        const last=s.history.at(-1)
        if(!last||last.label!==s.review.label)s.history.push(s.review)
      }
      return
    }
    if(k==='borrow'){
      if(!s.review?.next)return
      s.first=s.review.label
      s.choices=['',''];s.fact='';s.review=null
      return
    }
    if(k==='gear'||k==='seats'){
      if(s[k]===v)return
      s[k]=v
      s.choices=['',''];s.fact='';s.review=null
      return
    }
    if(k.startsWith('show-')){
      const [,i,d]=k.split('-')
      if(s.choices[i]===d)return
      s.choices[i]=d
    }else if(k.startsWith('fact-')){
      if(s.fact===k.slice(5))return
      s.fact=k.slice(5)
    }
    s.review=null
  }
  function paintSound(s,ui){
    const hasRound=second(s),enabled=!hasRound||s.gear!==''
    ui.show('lend',hasRound)
    ui.show('first',!hasRound)
    ui.show('mix',enabled)
    ui.show('borrow',!!s.review?.next)
    ui.html('kept',s.first?'上午留底　'+s.first:'')
    for(const k of ['gear','seats'])if(ui.get(k).value!==s[k])ui.get(k).value=s[k]
    ui.html('audience',hasRound?days[s.seats]+' · 14:00 开播，两队各占一厅':'上午试音 · '+seatings.east)
    ui.html('wires',!hasRound?'两段可以分开安排。':splitDesk(s)?'这次可以逐段选择一个厅或两个厅。':'这件设备仍然使用原来的总台。')
    for(let i=0;i<2;i++)for(const d of Object.keys(destinations)){
      const k='show-'+i+'-'+d
      ui.show(k,splitDesk(s)||d==='both'||d==='none')
      ui.press(k,s.choices[i]===d)
    }
    ui.html('cue',scenes.map((label,i)=>label+' · '+(destinations[s.choices[i]]||'待安排')).join('。')+'。')
    ui.show('first-proof',!hasRound)
    ui.show('next-proof',hasRound)
    const proof=proofs(s)
    for(const k of Object.keys({...rules,...proof}))ui.press('fact-'+k,s.fact===k)
    ui.html('fact-people',proof.people)
    ui.html('sound-note',s.review?.html||'')
    ui.show('archive',s.history.length>0)
    ui.html('past',`<ol>${s.history.map(h=>`<li><p>${h.label}</p>${h.html}</li>`).join('')}</ol>`)
  }
  const evidence=(id,label,items)=>`<div id="spr-${id}" role="group" aria-label="${label}" ${id==='next-proof'?'hidden':''}>
    <p><b>${label}</b></p>
    <div class="spr-facts">${Object.entries(items).map(([k,t])=>button('fact-'+k,t,'','aria-pressed="false"')).join('')}</div></div>`
  function broadcast(){
    return `<section id="spr-sound">
      <h2>同一家剧场，两厅该听到什么？</h2>
      <p>青禾和松声两队在剧场排练。指挥请你播两段话。集合通知要让两队都听到。练习点评只许青禾听。能按要求播的都播，没法按要求送到的整段先留着。</p>
      ${panel('sound','安排两段广播',`
        <div id="spr-first"><h3>上午试音</h3><p>场务坐在总台前，随时能叫停一段节目。台边留着几条记录，先看看场务能管到哪一步。</p></div>
        <div id="spr-lend" hidden>
          <p id="spr-kept" class="spr-hint"></p>
          <h3>下午再排，争取把两段都送到</h3>
          <p>指挥的要求没变。每场只借一件设备。看完本场的几条记录再排节目，注意两队坐的位置。换设备或换场要重排，先前的试播留在记录里。</p>
          <div class="spr-fields">${select('gear','借哪一件',{'':'先挑设备',...machines})+select('seats','换一场独立排练',days)}</div>
        </div>
        <div id="spr-mix">
          <div id="spr-audience" class="spr-line">上午试音 · ${seatings.east}</div>
          ${evidence('first-proof','哪条记录能说明按一次开关会接通哪几间厅？',rules)}
          ${evidence('next-proof','开播前，凭什么认出青禾在哪间厅？',proofs(sound()))}
          <p id="spr-wires">两段可以分开安排。</p>
          ${scenes.map((name,i)=>`<div class="spr-station" role="group" aria-label="${name}"><b>${i+1}　${name}</b>
            ${row(...Object.entries(destinations).map(([d,t])=>button('show-'+i+'-'+d,t,'',`aria-pressed="false" ${d==='both'||d==='none'?'':'hidden'}`)))}</div>`).join('')}
          <p id="spr-cue" class="spr-hint" aria-live="polite">集合通知 · 待安排。指挥点评 · 待安排。</p>
          ${row(button('listen','按这份安排试播','ft-primary'))}
          ${result('sound-note')}
          ${button('borrow','留下上午的安排，去借设备','ft-primary','hidden')}
        </div>
        <details id="spr-archive" hidden><summary id="spr-show-past">对照试播时的安排与听众</summary><div id="spr-past"></div></details>
        ${tools('sound','重排两场')}
      `)}
      <p class="ft-note">试播是纸上推演，按整段决定去向，开始后听到的部分无法收回。每段只播一遍，两队各坐一厅，全程不换座。</p>
      <p>下次有人告诉你“这台设备可以用”，把话再问细一点。今天替谁做事？哪一部分交给哪些人？如果到最后才有人发现不对，事先还能把影响限制在哪儿？</p>
      ${refs(here('experiment','回到花房'),here('s5','查停止的证据'),here('s8','用另一项委托再试'))}
    </section>`
  }

  function mount(host){
    const byId=new Map([...host.querySelectorAll('[id^="spr-"]')].map(n=>[n.id.slice(4),n]))
    const get=k=>byId.get(k)
    const cache=new Map()
    const ui={
      get,
      html(k,t){
        if(cache.get(k)===t)return
        get(k).innerHTML=t
        cache.set(k,t)
      },
      show(k,on){get(k).hidden=!on},
      press(k,on){get(k).setAttribute('aria-pressed',String(on))}
    }
    function focus(k,center=false){
      const el=get(k)
      if(!el||el.disabled||el.closest('[hidden]'))return
      if(host.ownerDocument.activeElement!==el)el.focus({preventScroll:true})
      const r=el.getBoundingClientRect()
      if(center||r.top<116||r.bottom>window.innerHeight-18)
        el.scrollIntoView({block:r.height>window.innerHeight-150?'start':'center',inline:'nearest'})
    }
    for(const container of host.querySelectorAll('[data-spr-panel]')){
      const name=container.dataset.sprPanel
      const [initial,edit,paint,home]=name==='yard'?[garden,water,paintGarden,'pot-1']:[sound,play,paintSound,'show-0-both']
      let s=initial()
      const log=[]
      const draw=()=>{
        paint(s,ui)
        get(name+'-undo').disabled=!log.length
        for(const fold of container.querySelectorAll('details[open]'))if(fold.closest('[hidden]'))fold.open=false
      }
      function respond(e){
        const el=e.target.closest('[data-spr]')
        if(!el||el.disabled||el.closest('[hidden]'))return
        const k=el.dataset.spr,field=el.tagName==='SELECT'
        if(e.type!==(field?'change':'click'))return
        if(field&&el.selectedIndex<0){draw();return}
        if(k===name+'-reset'){
          s=initial();log.length=0
          for(const fold of container.querySelectorAll('details'))fold.open=false
          draw();focus(home,true)
          return
        }
        if(k===name+'-undo'){
          const prior=log.pop()
          if(prior){s=prior.state;draw();focus(prior.id,true)}
          return
        }
        const next=clone(s)
        edit(next,k,el.value)
        if(JSON.stringify(s)!==JSON.stringify(next)){
          log.push({state:s,id:k})
          s=next;draw()
        }
        if(field){
          if(host.ownerDocument.activeElement===el)focus(k)
          return
        }
        if(k==='again')focus(home,true)
        else if(k==='borrow')focus('gear',true)
        else if(k==='listen')focus('sound-note',true)
        else if(el.disabled&&k.startsWith('pot-')&&connected(s.ports).length){
          const options=connected(s.ports)
          focus('pot-'+(options.find(i=>i>Number(k.slice(4)))||options.at(-1)))
        }else if(['go','finish','halt','cut'].includes(k)||el.disabled)focus('water-note',true)
        else focus(k)
      }
      container.addEventListener('click',respond)
      container.addEventListener('change',respond)
      draw()
    }
  }
  window.studyFeatures['Anth-15']={
    title:'只托你浇两盆，最多会湿几盆？',menu,
    render(){return opening()+rooms()+counts()+duty()+broadcast()},mount
  }
})()
