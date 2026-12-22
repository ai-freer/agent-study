// Newest first. Edit this list after an editorial review, never on source sync.
// Each entry points at a stable page. The first three focus items get hero slots.
// Editorial rules for 本期选读 (selection) and rotation:
// - 1 featured item (must be an interactive practice whose quality ledger has 7x2 and no veto) + 6 selection items.
// - Among the 6: at least 2 from 学习全集, 1-2 each from 产品专题 / 工程专题, 2-3 source deep dives from >=2 vendors, >=1 beginner-friendly entry.
// - Do not repeat the previous edition's 6 items (featured may stay at most 2 consecutive editions).
// - Anchor each edition around one question theme (may reuse the 4 routes in journeys).
// - Rotate roughly monthly before the next batch of official articles; advance early on major research updates.
// - When rotating only selection items, notes may be empty. Edition id uses actual YYYY.MM (or YYYY.MM.N).
//
// Approved 2027 Q1 rotation queue (2026-12-23; activate monthly by prepending to `editions`):
// - 2027.01「运行时与恢复」
//   featured: OAI-01 (#source/OAI-01/loop)
//   items: 0-0 (全集·入门), 0-5 (全集·长任务), 1-8 (产品), 2-1 (工程), Anth-11 (Anthropic), DS-12 (DeepSeek)
// - 2027.02「上下文与工具」
//   featured: 0-2 (#learn/0/2)
//   items: 0-3 (全集·检索与记忆；主推已用 0-2 故替换为 0-3 避免同页重复), 0-4 (全集·工具与 Skills), 1-3 (产品), 2-2 (工程), OAI-08 (OpenAI), Goog-04 (Google Cloud)
// - 2027.03「安全与评测」
//   featured: 1-6 (#topic) or Anth-01 (#source/Anth-01)
//   items: 0-6 (全集·评测入门), 0-7 (全集·权限安全), 1-10 (产品), 2-6 (工程), Anth-15 (Anthropic), Goog-06 (Google Cloud)
const editions = [{
  id: '2026.12',
  date: '2026-12-21',
  name: '第一期',
  label: '第一期 · 全集与专题',
  prompt: '读上下文，调工具，再用反馈修正下一步。',
  focus: [
    {title:'上下文', part:'context', href:'#learn/0/2', question:'每一轮都要读完全部历史吗？'},
    {title:'工具调用', part:'tool', href:'#learn/0/4', question:'哪一步适合用工具，怎样减少误操作？'},
    {title:'评测反馈', part:'feedback', href:'#learn/0/6', question:'结果看起来很好，怎样确认任务真的完成了？'}
  ],
  featured: {
    area:'product', kind:'互动实践',
    href:'#topic', action:'体验授权专题', section:'产品专题 · 授权设计',
    title:['把有限的注意力','留给真正需要授权的决定'],
    intro:'如果 93% 的权限提示都会被批准，哪些决定还值得打断用户？试着把一份复盘报告交给 Agent 发送。'
  },
  selection: {
    title: '从一次委托到真实交付',
    note: '六篇互动精读。试着改掉一个条件，看看原来的决定还站不站得住。',
    items: [
      {key:'0-1', area:'map', section:'学习全集 · 第一章', question:'一份研究，几个人来写？', note:'让不同的人分头取证，再把同样的安排用在一条反复改口的售后请求上。'},
      {key:'1-4', area:'product', section:'产品专题 · 第四章', question:'回到工位，旧稿还能用吗？', note:'两份复盘都写着 25%。查清用户离开后发生了什么，决定保留哪些证据。'},
      {key:'2-7', area:'engineering', section:'工程专题 · 第七章', question:'同一位客户，两条通知', note:'沿着相隔 17 小时的消息查到第一处分岔，修复后决定能否重新上线。'},
      {key:'Anth-06', area:'map', section:'Anthropic · 06', question:'工具太多，先改哪一环？', note:'亲手改变工具的发现、执行与传参，核对三组实验究竟各自量了什么。'},
      {key:'OAI-12', area:'engineering', section:'OpenAI · 12', question:'文件留在内网，就够了吗？', note:'沿一次云端委托追踪进入模型的字段，分清执行位置和数据边界。'},
      {key:'DS-11', area:'engineering', section:'DeepSeek · 11', question:'停机后，该自动重启吗？', note:'查清服务代表谁、能读什么，以及运维人员为什么要留下停机标记。'}
    ]
  },
  spotlights:{
    engineering:{
      area:'engineering', kind:'互动精读', href:'#source/OAI-01/loop', section:'工程专题 · 运行机制',
      title:['拆解 Codex 的 Agent 循环'],
      intro:'给 README 加一张图，模型和工具要往返几次？逐步回放一次写入，再试试文件只读时会发生什么。'
    }
  },
  notes: [
    {kind:'学习地图', href:'#map', title:'从中断的研究、临时改口和重复通知开始',
     change:'更新学习全集、产品和工程的 29 章。每章配有操作演练和判断题，关键结论可以回到具体资料。',
     sources:['Anth-09','DS-07','DS-12']},
    {kind:'资料索引', href:'#sources', title:'按九类架构问题查找 68 篇精读',
     change:'原文发布时间与本次复读时间分别标注。打开研究记录，对照旧结论、适用边界和后续证据。',
     sources:['Anth-03','OAI-08','Goog-04','DS-17','MiniMax']},
    {kind:'跨厂商研究', href:'#research', title:'四条学习路线与跨厂商研究',
     change:'沿产品体验、运行时、上下文或安全评测进入资料，最后回到架构选型和上线检查。',
     sources:['Anth-22','OAI-06','DS-19']},
    {kind:'互动精读', href:'#source/MiniMax', title:'MiniMax Code 的效率实验',
     change:'切换八款 Harness 的比较基线，核对得分区间、每任务成本和注意力折算，逐张查看原始图表。',
     sources:['MiniMax']},
    {kind:'互动精读', href:'#source/OAI-01', title:'拆解 Codex 的 Agent 循环',
     change:'跟着 README 补图任务回放模型与工具的往返，比较三张 Prompt 快照，区分响应结束和文件真正改好。',
     sources:['OAI-01','OAI-08','Anth-09']},
    {kind:'互动精读', href:'#source/Anth-01', title:'如何构建有效的 Agent',
     change:'结合 Codex 和 Managed Agents 重读工作流，看看换模型后，哪些 Harness 规则值得重测。',
     sources:['Anth-01','OAI-01','Anth-11','Anth-22']},
    {kind:'产品实践', href:'#topic', title:'把有限的注意力留给真正需要授权的决定',
     change:'用一次发群演练，验证收件人、内容或权限变化时，旧授权是否仍然有效。',
     sources:['Anth-15','Anth-13','DS-07']}
  ]
}]
const currentEdition=editions[0]
// A guide's review date belongs to that page, independently of a site edition.
// Newest first. Keep earlier judgements when a later review narrows their scope.
const studyReviews={
 MiniMax:[{
  date:'2026-12-21',
  points:[
   ['仍然成立','同一个模型，换 Harness 也会改变用量','在报告的 230 项任务上，MiniMax Code 的原始 Token 用量比 Claude Code 低约 57%。换成 Codex 作基线，降幅只有约 3%。',['MiniMax']],
   ['适用条件','节省有多大，质量是否守住，要分别判断','表 15 的得分差区间跨过零。附录补齐末尾任务后仍跨零。只有事先约定可接受的损失，才能据此检验是否守住质量底线。',['MiniMax']],
   ['实践建议','给实际用量、估算和假设分别留证据','对照模型调用记录和完成结果。验证注意力时补测真人用时，验证插件回报时保留同任务有无插件的配对记录。',['MiniMax','OAI-01']]
  ]
 }],
 'Anth-01':[{
  date:'2026-12-21',
  points:[
   ['仍然成立','按控制流选架构','先问谁能决定下一步。即使重复调用模型，只要步骤和分支都能预先写清，固定工作流就值得优先尝试。',['Anth-01']],
   ['适用条件','独立分工要算交接成本','广度研究可以分头查证。后续企业案例发现，频繁交接同一份上下文会拖慢响应，也容易丢失约束。任务之间是否独立，比角色数量更重要。',['Anth-02','Anth-22']],
   ['实践建议','升级模型时，重测旧的补偿措施','遇到长任务提前结束，先保留失败样本。换模型后对照开启和关闭上下文重置的结果。即使不再需要重置，恢复进度的记录仍要保留。',['Anth-11']]
  ]
 }],
 'OAI-01':[{
  date:'2026-12-21',
  points:[
   ['仍然成立','分清一次推理和一次交付','模型能提出工具请求。Harness 执行工具、交回结果，模型才能根据结果继续。收到一次 response.completed 还要检查输出类型。',['OAI-01']],
   ['适用条件','客户端怎样发送历史，取决于具体实现','文章以当时的无状态请求为例。其他实现传输了多少历史，需要核对实际请求。缓存命中量、窗口占用和网络传输量也要分开记录。',['OAI-01','OAI-08']],
   ['实践建议','从执行结果里找交付证据','界面可以分别展示请求写入、写入返回和复核通过。中途恢复时读取文件的当前内容，单凭会话摘要无法证明修改已经生效。',['OAI-01','Anth-09']]
  ]
 }]
}
function reviewButton(s){
 const review=studyReviews[s.id]?.[0]||{date:s.reviewed}
 return `<button class="review-date" data-review="${s.id}" aria-haspopup="dialog">${icon('clock',15)}研究更新 <time datetime="${review.date}">${publication({published:review.date})}</time>${icon('arrow',15)}</button>`
}
function showReview(s){
 const panel=$('#updates')
 const current=window.STUDY[s.id].review
 const records=studyReviews[s.id]||[{date:s.reviewed,points:[
  ['依然成立','哪些判断还能沿用',current.holds,[],'s9-1'],
  ['适用边界','哪些做法要重新验证',current.change,[],'s9-2']
 ]}]
 function citations(copy,refs,section){
  const ids=section?[...new Set((copy.match(/(?:Anth|DS|OAI|Goog)-\d{2}|MiniMax-01/g)||[])
    .map(k=>k==='MiniMax-01'?'MiniMax':k).filter(k=>k!==s.id&&findSrc(k)))]:refs
  const check=section?`<a href="${studyLink(s)}/${section}">回查依据 ${icon('arrow',14)}</a>`:''
  const list=ids.map(id=>`<a href="#source/${id}" title="${esc(findSrc(id).title)}">${id}</a>`).join('')
  return check+(ids.length?(section?'文中提到 ':'依据 ')+list:'')
 }
 panel.setAttribute('aria-label','本篇研究记录')
 panel.innerHTML=`<div class="query"><h2>本篇研究记录</h2><button aria-label="关闭研究记录" autofocus>${icon('close')}</button></div>
 <div class="edition-body"><h3 class="review-title">${esc(s.title)}</h3>
 ${records.map(({date,points},i)=>`<section class="review-block">
 <small>${s.dateKind} ${dateDisplay(s,true)}　·　${i?'上期研读':'研究更新'} ${date.replaceAll('-','.')}</small>
 ${points.map(([state,title,copy,refs,part])=>`<div class="revision"><small>${state}</small><b>${esc(title)}</b><p>${esc(copy)}</p>
 <div class="citations">${citations(copy,refs,part)}</div></div>`).join('')}
 </section>`).join('')}
 <a class="all-reviews" href="${studyLink(s)}/s9">阅读完整回看与对读证据 ${icon('arrow',16)}</a><br>
 <button class="all-reviews" data-updates>查看全站研究更新 ${icon('arrow',16)}</button></div>`
 bindUpdatesPanel(panel)
}
function bindUpdatesPanel(panel){
 panel.querySelector('button').onclick=()=>panel.close()
 panel.onclick=e=>{if(e.target===panel||e.target.closest('a'))panel.close()}
 if(!panel.open)panel.showModal()
 panel.scrollTop=0
}
function updatesButton(href){
 const entry=href?editions.find(e=>e.notes.some(n=>n.href===href)):currentEdition
 if(!entry)return ''
 return `<button class="research-link" data-updates aria-haspopup="dialog">${icon('clock',15)}研究更新 <span>${entry.id}</span></button>`
}
function openUpdates(){
 const panel=$('#updates')
 panel.setAttribute('aria-label','研究更新')
 panel.innerHTML=`<div class="query"><h2>研究更新</h2><button aria-label="关闭研究更新" autofocus>${icon('close')}</button></div>
 <div class="edition-body">
 ${editions.map((edition,i)=>`<section>
 <div class="edition-label"><b>${edition.label}</b><time datetime="${edition.date}">${edition.date.replaceAll('-','.')}</time></div>
 ${edition.notes.map(n=>`<div class="revision"><small>${n.kind}</small><a href="${n.href}">${esc(n.title)} ${icon('arrow',16)}</a><p>${esc(n.change)}</p>
 <div class="citations">依据 ${n.sources.map(id=>`<a href="#source/${id}" title="${esc(findSrc(id).title)}">${id}</a>`).join('')}</div></div>`).join('')}
 ${i===0?`<h3>本期关注</h3>${edition.focus.map(f=>`<a class="focus-row" href="${f.href}"><b>${esc(f.title)}</b><span>${esc(f.question)}</span>${icon('arrow',15)}</a>`).join('')}`:''}
 </section>`).join('')}</div>`
 bindUpdatesPanel(panel)
}
