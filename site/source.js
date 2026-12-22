// An authored reading can replace its guide without changing the source URL.
const readings={
 'Anth-01':{
  menu:[['scenario','谁决定下一步'],['ab-trial','五张空白工单'],['patterns','五种工作流'],['interface','工具怎样防错'],
   ['revisit','两年后再读'],['practice','向博物馆借展']],
  lead:'汇总工单可以按规则走，排查故障需要顺着线索找，发到群里还得有人确认。设计 Agent 时，先问一句，<strong>拿到新证据之前，能不能写清下一步怎么做？</strong>',
  render:closeReading, mount:mountAnthropic
 },
 'OAI-01':codexLoop,
 MiniMax:minimaxReading
}
function isDeepStudy(s){return Boolean(window.studyFeatures[s.id]||readings[s.id]||studyExperiments.has(s.id))}
function studySearchText(s){
 const reading=readings[s.id]
 return reading?[textOf(reading.lead),textOf(reading.render()),reading.search?.()].join(' '):''
}

function publication(s){
 const d=s.published
 if(!d)return ''
 const [y,m,day]=d.split('-')
 return day?y+' 年 '+Number(m)+' 月 '+Number(day)+' 日':y+' 年'
}


function marginNote(id){
 const notes={
  'Anth-01':['谁决定下一步','工作流里也可以有模型。先看路径是否已经写定，再判断谁根据新证据选择下一步。'],
  'OAI-01':['什么时候算完成','一次模型响应结束，只说明收到了结果。还要检查工具返回和实际文件，才能确认任务是否交付。'],
  MiniMax:['两个不同的分母','表 15 的用量按 230 项任务分摊。得分快照中，MiniMax Code 和 pi 各有一项尚未完成。附录 D.2 补上了最后的得分。'],
  topic:['授权的范围','这次批准只适用于眼前这版内容和这组收件人。版本、成员或外发策略变化时，需要重新确认。']
 }
 const note=notes[id]
 return note?`<div class="margin-note"><b>${note[0]}</b><p>${note[1]}</p></div>`:''
}
function sectionLinks(s){
 return areas.map((area,i)=>{
  const refs=s.refs.filter(r=>r.book===i)
  if(!refs.length)return ''
  const list=refs.map(r=>{
   const n=Number(r.section.split('.')[0]),target=chap(i,n,'sec-'+r.section.replace('.','-'))
   return `<a href="${target}"><span>${r.section}</span><div>${esc(r.title)}${r.related?(r.mentioned?' <small>原索引为主题相关，正文已提及</small>':' <small>仅主题相关</small>'):r.mentioned?' <small>正文提及</small>':''}</div>${icon('arrow',16)}</a>`
  }).join('')
  if(s.id==='MiniMax')return `<details class="mm-connections"><summary>${area} · ${refs.length} 处关联</summary><div class="study-refs" data-area="${routes[i]}"><div>${list}</div></div></details>`
  return `<div class="study-refs" data-area="${routes[i]}"><b>${area}</b><div>${list}</div></div>`
 }).join('')
}

const cases=[
 {name:'润色草稿',request:'这三条结论已经核实，帮我改成一段给主管看的话。',mode:'单次模型调用',
 nodes:['已核实材料','改写措辞','私有草稿'],
 note:'信息已经齐了。把原始材料和一段合格范文交给模型，检查它有没有改动数字、漏掉限制条件。再查一次工单只会增加等待。'},
 {name:'每周汇总',request:'每周五查这三个项目，按相同口径汇总未关闭的工单。',mode:'固定工作流',
 nodes:['按条件取数','按项目汇总','核对总数'],
 note:'数据范围、汇总方式和检查条件都能事先写清。程序可以并行取数，让模型写摘要。即使其中一个项目无权访问，也可以预设为标记缺失、继续汇总。'},
 {name:'追查复发',request:'昨天刚修过的故障，今天又收到投诉。帮我查清楚发生了什么。',mode:'Agent 循环',
 nodes:['选择线索','调用工具','核对结果'],
 note:'模型可以根据每次查到的证据改换调查方向。限定可读范围和查询预算，查不清时交代还缺什么。即使找到原因，也只能先交草稿。'}
]
const patterns=[
 ['串联','Prompt chaining','上一步的产物交给下一步','先提取工单里的事实，核对编号和日期，再交给模型写结论。中间校验没过，就停在事实清单。','任务顺序已知，且每一步都能单独检查。'],
 ['路由','Routing','先分类，再选一条路','同一入口收到了退款申请和故障反馈。先判断类别，再交给不同的处理流程。分不清时要求补充信息。','分错一类的代价有多大？可以先用历史样本查误分率。'],
 ['并行','Parallelization','独立取证，最后汇总','三个区域各查一次本区工单，最后按订单编号去重。原文还谈到另一种并行，让多个独立尝试评审同一项结果，再汇总意见。','分支可以事先列出。若第二组必须等第一组给出线索，先画清依赖关系。'],
 ['协调与执行','Orchestrator-workers','看到任务以后才拆分','先读投诉，再决定要不要分别查两个系统的日志、版本记录或设备型号。协调者负责说明各自要找什么，最后比对证据。','和固定并行最关键的差别在于，收到任务前能否写出这次的分工清单。'],
 ['评估与改进','Evaluator-optimizer','按明确的反馈修订','审阅者指出「已解决」缺少线上复测证据。写作者将结论改为「已合入，待复测」，再交回核对。','要有可检查的标准和停止条件。仅仅要求“再好一点”，很难判断何时结束。']
]
function closeReading(){
 return `<div class="prose study-text">
 <section id="scenario">
 <h2>同一份复盘，谁决定下一步？</h2>
 <figure class="caseboard">
 <div class="case-tabs" role="group" aria-label="切换复盘任务">${cases.map((c,i)=>`<button data-case="${i}" aria-pressed="${i===2}">${c.name}</button>`).join('')}</div>
 <div id="case-body" aria-live="polite"></div>
 <figcaption>站内教学推演 · 根据 Anth-01 的控制流划分设计</figcaption>
 </figure>
 <p>Anthropic 建议从足够简单的方案开始。检索、工具和记忆都能增强模型的能力，但工具数量不能告诉你谁在做决定。哪怕调用了十次模型，只要执行次序和分支由程序预先规定，这一层仍属于工作流。</p>
 <p>有些分支看起来很聪明，写两条规则就能解决。把「是否安装了修复版」放进固定检查表也完全可行。<strong>当下一条线索可能来自此前想不到的地方，模型选择路径的价值才更明显。</strong></p>
 <p>上面这两个版本按钮就能用两条规则实现。要把图里的第三条路交给模型，还要给它真正的回件、明确的停点，以及查不下去时求助的办法。${complaintStudy.original(1,'原图 · 增强型模型')}　${complaintStudy.original(7,'原图 · 自主循环')}</p>
 </section>
 <section id="ab-trial">
 <h2>同一种投诉，能用一套规则查完吗？</h2>
 ${complaintStudy.slot('trial')}
 <p>多查一处可能多抓到一个异常，也可能只是多等了一回。换成自己的工作，先拿一批旧工单分别试跑，把查清的件数、核查成本和误判分开记。查询次数相同，两次串行和两路同时查的等待也可能不同。</p>
 </section>
 <section id="patterns">
 <h2>五种工作流分别解决什么问题？</h2>
 <p>Anthropic 把五种常见做法画成了流程图。下面用同一份复盘重画，点开任一行，看它适合解决哪一步。几种做法可以组合使用。</p>
 <div class="workflow-set">${patterns.map(([name,en,hint,example,rule],i)=>`
 <details ${i===2?'open':''}><summary>${workflowDiagram(i)}<span><b>${name}</b><small>${hint}</small></span>${icon('plus',18)}</summary>
 <div class="workflow-body"><small>${en}</small><p>${example}</p><p>${rule}</p>
 <p>${['工单先检查导出编号。缺号的那张连查询都没发出。这里用程序演示串联中间的检查点，完整的提示词链还要让模型把上一步的产物接着做下去。','登记字段可以直接分流。两张写着“纸样空白”的单子，分对了入口就都能查清吗？','一个人查排版，另一个人查交付，属于分工。三人各自读同一份回件再表决，属于投票。若回件本来就没附，三票一致也不能补出原件。','临时分工时，试比较 17 号和 20 号的第一轮。协调模型先决定派几组人，组员还没回话，分工就定了。','让同一份草稿接受两种要求，看看哪一种能指出下一处要改的词。'][i]}</p>
 ${complaintStudy.original(i+2,'对照原图 · '+name)}</div></details>`).join('')}</div>
 <p>原文把动态分工也放在工作流里，因为外层依然是「拆分、分派、汇总」。在内部，一名执行者又可以根据反馈连续调用工具。读架构图时，先圈出自己正在讨论的那一层。</p>
 ${complaintStudy.slot('article')}
 </section>
 <section id="interface">
 <h2>工具怎样让错误更难发生？</h2>
 <p>原文附录里有个小改动。编程 Agent 切换目录后，用相对路径容易弄错文件。团队把工具改为要求绝对路径，消除了这个场景下的歧义。</p>
 <p>框架省掉了不少接线工作，也容易藏起真正送入的参数。排查时先摊开请求、回件和停止条件。客服能不能结案，看用户的问题有没有解决。编程工具能否交付，自动化测试是证据之一，仍要有人检查改动是否符合整个系统的要求。${complaintStudy.original(8,'原图 · 编程任务')}</p>
 <p>把它用到复盘里，两个群都叫「新品复盘」，再强调一次「不要发错」能解决什么？可以让查询工具返回群的唯一编号和成员范围。发送端只接受已经确认的群编号与报告版本，成员变化后重新核验。</p>
 <a class="study-action" href="#topic/lab"><span><small>产品专题 · 互动实践</small><strong>试试两个同名群的审批演练</strong></span>${icon('arrow',21)}</a>
 </section>
 <section id="revisit">
 <h2>两年后再读，哪些判断要补充？</h2>
 <p>2024 年这篇文章问的是，什么时候值得让模型决定步骤。2026 年 12 月归档的网页已经补了说明，指向 Managed Agents。里面提到的 4.5 系列路由示例也来自更新后的页面。把最初的选型问题带到后续材料里，还能追问四件事。</p>
 <div class="reading-line">
 ${later('OAI-01','谁真正执行了动作？','Codex 的模型可以提出工具请求，运行程序执行后把结果送回模型。画复盘流程图时，把「建议查询」和「已经取回数据」分开。')}
 ${later('Anth-11','执行环境消失后，什么还能留下？','Managed Agents 把会话日志、执行循环和工具环境拆开。调查中断后，先找回证据与进度，再决定从哪一步恢复。')}
 ${later('Anth-22','分工带来的收益，还抵得过交接吗？','独立核查适合分开。如果每个人都需要读相同的投诉、跟踪同一份草稿，先试试由同一个 Agent 按需取用专业指引。')}
 ${later('Anth-25','程序本身是谁写的？','Claude Code 可以为眼前的任务生成工作流。回到导出工单，模型可以先拟一条追旧号的规则。下一批照这条规则执行时，程序仍能控制这一步。')}
 </div>
 <details class="model-change"><summary>换了模型，Harness 中哪一步可以退场？</summary>
 <p><a href="#source/Anth-11">Anth-11</a> 记录了一个具体变化。Claude Sonnet 4.5 在上下文快满时有时会提前收工。团队在 Harness 中重置上下文来缓解这个问题。换成 Claude Opus 4.5 后，他们在相同的 Harness 中没有再看到这个行为。</p>
 <p><strong>我们的判断</strong>　可以把「定时重置」从默认动作改成待验证的选项。用相同的长任务分别开启和关闭重置，记录是否提前结束、是否丢掉用户约束。即使这项补偿可以移除，用来恢复进度的记录仍有独立价值。</p></details>
 <p><strong>放到今天的产品里，调查可以灵活，授权和验收要明确。</strong> 先做能覆盖常规工单的固定流程，再拿真实漏查样本测试自主调查。一起看解决了多少遗漏，多等了多久，以及有多少结论仍需人工重查。</p>
 </section>
 <section id="practice">
 <h2>换个场景，做一次判断</h2>
 <div class="experiment test" id="study-question">
 <b>现有固定流程已能每日按时汇总三地数据并标出超时缺口。现新增需求：偶发缺数时顺藤摸瓜排查未知原因，并顺便给缺数地区填个估算值。怎样改造边界最稳妥？</b>
 ${['把每日汇总连同排障整体改由自主 Agent 接管，省去固定代码','守住固定汇总与缺口标注，仅把未知缺因交有限自主排查且不代填','维持原固定流程不变，遇超时即由模型按昨日数据直接补齐缺口'].map((text,i)=>`<button aria-pressed="false" data-check="${i}">${text}</button>`).join('')}
 <div id="study-feedback" role="status"></div></div>
 <h3>固定的清单里，还有谁在决定路线？</h3>
 ${complaintStudy.slot('visit')}
 </section></div>`
}

function later(id,question,copy){
 const s=findSrc(id)
 return `<div><small><span class="zh-date">${publication(s)}</span>　${vendor(s)}</small><h3>${question}</h3><p>${copy}</p>
 <div class="row"><a href="${studyLink(s)}">${esc(s.title)}</a>${external(s)}</div></div>`
}

let anthologyReturn=null
function mountAnthropic(){
 const article=document.querySelector('[data-source="Anth-01"] article')
 const folds=()=>Array.from(article.querySelectorAll('details')).filter(el=>!el.closest('.ab-study')&&!el.matches('.mobi'))
 let current=anthologyReturn?.task??2,clue=anthologyReturn?.clue??0
 function updateCase(i){
  const c=cases[i]
  current=i
  $$('[data-case]').forEach(bt=>bt.setAttribute('aria-pressed',Number(bt.dataset.case)===i))
  $('#case-body').innerHTML=`<p class="task-input">“${c.request}”</p>
  ${caseFlow(c,i)}
  <div class="takeaway"><b>${c.mode}</b><p>${c.note}</p></div>
  ${i===2?`<div class="clue"><div>如果工具返回的版本不同呢？</div><div class="switch" role="group" aria-label="切换工具结果"><button data-clue="0">仍是旧版</button><button data-clue="1">已是修复版</button></div><p id="follow-up"></p></div>`:''}`
  if(i===2)updateClue(clue)
 }
 function updateClue(i){
  clue=i
  $$('[data-clue]').forEach(bt=>bt.setAttribute('aria-pressed',Number(bt.dataset.clue)===i))
  $('#follow-up').textContent=['下一步可以核对发布范围，确认这台设备是否收到了更新。此时还不能说修复无效。','下一步可以比对两次故障的日志和复现条件，确认它们是否属于同一个问题。'][i]
 }
 $('.caseboard').onclick=e=>{
  const bt=e.target.closest('button')
  if(!bt)return
  if(bt.hasAttribute('data-case'))updateCase(+bt.dataset.case)
  else if(bt.hasAttribute('data-clue'))updateClue(+bt.dataset.clue)
 }
 updateCase(current)
 function answer(bt){
  $$('[data-check]').forEach(other=>other.setAttribute('aria-pressed',other===bt))
  $('#study-feedback').dataset.correct=String(bt.dataset.check==='1')
  $('#study-feedback').textContent=[
   '把本已稳定的每日汇总一并交给 Agent，只会把确定步骤暴露在额外时延、成本和失误下。',
   '对。固定流程继续守住确定交付与缺口标注，只在「下一步取决于排查反馈」的异常支路上启用带预算上限的自主调查，同时绝不捏造缺失数据。',
   '用昨日数值补齐会掩盖真实证据缺口，反而让下游误以为三地都取数成功。'
  ][bt.dataset.check]
 }
 $$('[data-check]').forEach(bt=>bt.onclick=()=>answer(bt))
 if(anthologyReturn){
  const old=anthologyReturn
  if(old.checked!=null)answer(article.querySelector(`[data-check="${old.checked}"]`))
  folds().forEach((d,i)=>{if(old.open[i]!=null)d.open=old.open[i]})
  anthologyReturn=null
 }
 const leave=complaintStudy.mount()
 return ()=>{
  anthologyReturn={task:current,clue,checked:article.querySelector('[data-check][aria-pressed=true]')?.dataset.check,open:folds().map(d=>d.open)}
  leave()
 }
}


function caseFlow(c,i){
 const types=[['context','model','context'],['tool','tool','tool'],['model','tool','model']][i]
 const labels={context:'上下文',model:'模型',tool:'工具或程序'}
 const style=type=>`--object-ink:var(--sem-${type}-ink);--object-line:var(--sem-${type}-line);--object-fill:var(--sem-${type}-fill)`
 return `<div class="case-flow">
  <div class="case-steps">${c.nodes.map((label,j)=>`${j?icon('arrow',18):''}<div style="${style(types[j])}">${label}</div>`).join('')}</div>
  ${i===2?`<div class="case-loop"><span>证据不足，继续查证</span></div>`:''}
  <div class="case-legend">${[...new Set(types)].map(type=>`<span style="${style(type)}"><i></i>${labels[type]}</span>`).join('')}</div>
 </div>`
}
function workflowDiagram(i){
 const points=[[[12,32],[60,32],[108,32]],[[12,32],[50,32],[105,12],[105,52]],
 [[10,32],[60,12],[60,52],[110,32]],[[10,32],[60,12],[60,32],[60,52],[110,32]],[[12,32],[60,32],[108,32]]][i]
 const edges=[[[0,1],[1,2]],[[0,1],[1,2],[1,3]],[[0,1],[0,2],[1,3],[2,3]],[[0,1],[0,2],[0,3],[1,4],[2,4],[3,4]],[[0,1],[1,2]]][i]
 const descriptions=['三步依次执行','分类后只走一个分支','两个分支同时执行，再合并','协调者根据输入拆分任务，执行后归并','生成、评估，返回修改或提交']
 return `<svg viewBox="0 0 120 64" class="mini-flow" role="img" aria-label="${descriptions[i]}">
 <g stroke="currentColor" fill="none" stroke-width="1.8">
 ${edges.map(([a,b])=>`<path d="M${points[a]}L${points[b]}" stroke-dasharray="${(i===1&&b===3)||i===3?'4 3':'none'}"/>`).join('')}
 ${i===4?'<path d="M60 38v12q0 6 -6 6H18q-6 0 -6 -6v-10m-4 5 4-5 4 5"/>':''}
 ${points.map(([x,y],j)=>`<rect x="${x-7}" y="${y-7}" width="14" height="14" rx="4" fill="${(i===3?j===0:j===1)?'currentColor':'var(--surface)'}"/>`).join('')}</g></svg>`
}
