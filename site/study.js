const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const paths={
 arrow:'M4 12h16m-7-7 7 7-7 7', out:'M5 19 19 5M6 5h13v13', search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6',
 saved:'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4Z', close:'M5 5l14 14M19 5 5 19', list:'M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1', check:'M4 12l5 5L20 6', plus:'M5 12h14M12 5v14', copy:'M8 8h12v13H8ZM15 4V3H4v12h1',clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',back:'M20 12H4m7-7-7 7 7 7',book:'M12 6Q7 3 2 4v15q5-1 10 2 5-3 10-2V4Q17 3 12 6V21', link:'M9 15l6-6M8 9l-3 3a5 5 0 0 0 7 7l3-3M9 8l3-3a5 5 0 0 1 7 7l-3 3'
}
function icon(key,size=19){return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]}"/></svg>`}
const root=$('#app'),palette=$('#palette')
$('#search').innerHTML=icon('search')+'<span>搜索</span><kbd>⌘ K</kbd>'
$('#saved').innerHTML=icon('saved',21)
const load=(k,def)=>{try{return JSON.parse(localStorage.getItem('study-'+k))??def}catch{return def}}
function store(k,v){try{localStorage.setItem('study-'+k,JSON.stringify(v))}catch{}}
let marks=load('marks',{}),size=load('size',18)
let noticeTimer
function notify(t){$('#toast').textContent=t;$('#toast').classList.add('on');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#toast').classList.remove('on'),1900)}
function saveBtn(href,title){return `<button class="save" data-save="${esc(href)}" data-title="${esc(title)}" title="${marks[href]?'取消收藏':'收藏'}" aria-label="${marks[href]?'取消收藏':'收藏'}" aria-pressed="${!!marks[href]}">${icon('saved')}</button>`}
document.addEventListener('click',e=>{
 const review=e.target.closest('[data-review]')
 if(review){showReview(findSrc(review.dataset.review));return}
 if(e.target.closest('[data-updates]')){openUpdates();return}
 const btn=e.target.closest('[data-save]')
 if(btn){
 const h=btn.dataset.save
 if(marks[h]) delete marks[h];else marks[h]=btn.dataset.title
 store('marks',marks);btn.outerHTML=saveBtn(h,btn.dataset.title);notify(marks[h]?'已添加到我的收藏':'已取消收藏')
 if(palette.open)openSearch(true)
 }
 const a=e.target.closest('a')
 if(a&&a.getAttribute('href')?.startsWith('#')&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey){
  const origin=$('#originals')?.contains(a)&&a.hash.startsWith('#source/')
  if(origin){
   const [where,filters]=location.hash.split('?')
   const vendorID=where.split('/')[1]||'all'
   pendingIndex='#sources/'+vendorID+(filters?'?'+filters:'')
  }else if(a.hash.startsWith('#source/')&&a.hash.split('/')[1]===$('.study[data-source]')?.dataset.source){
   pendingIndex=history.state?.returnIndex||''
  }
  if(a.hash!==location.hash)rememberPosition()
  closePanels()
 }
 if(a&&a.hash===location.hash&&a.origin===location.origin&&a.pathname===location.pathname){e.preventDefault();route()}
})
const areas=['学习全集','产品专题','工程专题'],routes=['map','product','engineering']
const {books,sources,guides}=window.LIB
const vendor=s=>s.vendor
const coreVendors=['Anthropic','OpenAI','Google Cloud','DeepSeek']
const vendors=[...coreVendors,'MiniMax']
const coreCount=sources.filter(s=>coreVendors.includes(vendor(s))).length
const chap=(b,n,id='')=>(Number(b)===1&&Number(n)===6?'#topic':'#learn/'+b+'/'+n)+(id?'/'+id:'')
const findSrc=id=>sources.find(s=>s.id===id)
const studyLink=s=>'#source/'+s.id
const external=s=>`<a class="ext" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" aria-label="打开${esc(s.id)}原文">原文 ${icon('out',15)}</a>`
const allCh=books.flatMap((bk,b)=>bk.chapters.map(c=>({...c,b})))
const textOf=html=>{let t=document.createElement('div');t.innerHTML=html;return t.textContent}
const items=catalogItems()
function num(n){return n===0?'导言':'第 '+n+' 章'}
$('#search').onclick=()=>openSearch();$('#saved').onclick=()=>openSearch(true)
palette.onclick=e=>{if(e.target===palette)palette.close()}
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('#updates').close();openSearch()}})
const themes=[
 ['从一次中断认识 Agent',[1],[1]],
 ['工作流与多 Agent 分工',[2,3],[4]],
 ['Agent 循环与上下文管理',[4],[2]],
 ['知识检索与长期记忆',[7],[3]],
 ['工具、MCP 与 Skills',[3],[3]],
 ['长任务与 Harness 设计',[4,8],[1]],
 ['评测与持续改进',[5,10],[5]],
 ['权限、安全与人工审批',[6],[6]],
 ['无人值守与规模化协作',[9],[6,7]],
 ['系统演进与常见误区',[11],[4,7]],
 ['研究证据与适用范围',[5],[5]]
]
function relatedTo(b,n){
 const matches=[]
 const add=(area,num)=>{if(area!==b&&!matches.some(c=>c.b===area&&c.number===num))matches.push(allCh.find(c=>c.b===area&&c.number===num))}
 themes.forEach((row,i)=>{
 if(b?row[b].includes(n):n===i){
 add(0,i);row[1].forEach(j=>add(1,j));row[2].forEach(j=>add(2,j))
 }})
 return matches
}
const studyGroups=[
 [[0,'起点与分工'],[2,'上下文与工具'],[5,'可靠性与安全'],[8,'规模与演进']],
 [[1,'价值与委托'],[4,'过程与控制'],[7,'长期协作'],[10,'验收与迭代']],
 [[1,'运行基础'],[4,'架构与评测'],[6,'上线与恢复']]
]
function connection(c){return `<a href="${chap(c.b,c.number)}" data-area="${routes[c.b]}"><small>${areas[c.b]}</small>${esc(c.b?c.title:themes[c.number][0])}${icon('arrow',16)}</a>`}
function directory(b){
 const chapters=books[b].chapters
 const row=c=>{
 const n=c.number,relations=relatedTo(b,n)
 const docs=sources.filter(s=>s.refs.some(r=>r.book===b&&+r.section.split('.')[0]===n&&(!r.related||r.mentioned)))
 return `<div class="entry" id="entry-${n}"><div class="row"><a href="${chap(b,n)}"><small>${n===0?'序':String(n).padStart(2,'0')}</small><span>${esc(b?c.title:themes[n][0])}</span></a>
 <button class="branch" aria-expanded="false" aria-label="展开${esc(c.title)}的关联内容">${icon('plus')}</button></div>
 <div class="branch-links" hidden><small class="guide">关联学习</small>${relations.map(connection).join('')}
 ${docs.length?`<div class="refset"><small>关联资料</small>${docs.map(s=>`<a href="${studyLink(s)}" title="${esc(s.title)}">${s.id}</a>`).join('')}</div>`:''}</div></div>`
 }
 return `<div class="maplist" data-area="${routes[b]}">${studyGroups[b].map(([first,label],i,groups)=>{
  const end=groups[i+1]?.[0]??Infinity
  const entries=chapters.filter(c=>c.number>=first&&c.number<end)
  const count=first===0?'导言 + '+(entries.length-1):entries.length
  return `<section class="map-group"><h3><span>0${i+1}</span>${esc(label)}<small>${count} 章</small></h3>${entries.map(row).join('')}</section>`
 }).join('')}</div>`
}

const frontCover={
 title:['AI Agent','设计与工程实践'],
 en:'A field guide to agent design and engineering.',
 lead:`从 Agent 的工作原理到产品决策与工程实现，循着一个个实际问题，读懂四家厂商的 ${coreCount} 份核心资料，再用 MiniMax 报告核对效率。`
}
const covers=[
 {title:['一条主线','读懂 Agent 怎样工作'],en:'The full course, from the loop to launch.',
  lead:'导言加十章，从一次中断的研究讲起，依次读上下文、工具、长任务、评测与授权，再到规模化协作和演进路线。每个结论都能回到原始资料核对。'},
 {title:['把 Agent 的不确定性','变成可委托的体验'],en:'Designing trust, interruption, and review.',
  lead:'从一句含糊的委托开始，决定何时追问、何处需要人确认，以及怎样让用户离开以后还能放心地回来。'},
 {title:['拆开运行时的黑盒','让每步都可验证'],en:'Loops, context budgets, evaluations, and safe recovery.',
  lead:'从一次工具调用开始，追踪上下文、执行结果和失败恢复。换了底层模型，再用同一批任务检验旧的工程判断。'}
]
function issue(text){
 return `<div class="issue-line">${esc(text)}<span>${esc(currentEdition.id)}</span></div>`
}
function shelfIndex(){
 return `<section class="shelf-index" id="library" data-area="map"><div class="row"><h2>核心资料索引</h2><a href="#sources" class="go">查看全部资料 ${icon('arrow',17)}</a></div>
 <div class="vendors">${coreVendors.map((v,i)=>`<a href="#sources/${i}"><strong>${v}</strong><span>${sources.filter(s=>vendor(s)===v).length} 份资料 ${icon('arrow',16)}</span></a>`).join('')}</div>
 <div class="mm-supplement"><a href="#source/MiniMax" class="minor">补充阅读　MiniMax Code 技术报告 <span class="deep-tag">互动精读</span></a>${external(findSrc('MiniMax'))}</div><div class="cross-shelf"><a href="#practice">互动实验 ${icon('arrow',15)}</a><a href="#research/synthesis">跨厂商研究 ${icon('arrow',15)}</a><a href="#research/vendors">厂商研究 ${icon('arrow',15)}</a><a href="#research/guides">专题导读 ${icon('arrow',15)}</a></div><div id="originals"></div></section>`
}
function picksSection(){
 const feature=currentEdition.featured,sel=currentEdition.selection
 return `<section class="picks" id="picks" aria-label="本期选读">
 <div class="row"><h2>本期选读</h2><a href="#selection" class="go">查看本期六篇 ${icon('arrow',16)}</a></div>
 <p class="picks-note"><strong>${esc(sel.title)}</strong>　${esc(sel.note)}</p>
 <div class="picks-grid">
  <a class="pick-lead" data-area="${feature.area}" href="${feature.href}">
   <div class="pick-art" aria-hidden="true">${chapterPlate('1-6')}</div>
   <div class="label"><span>${esc(feature.kind)}</span>${esc(feature.section)}</div>
   <h3>${feature.title.map(esc).join('<br>')}</h3>
   <p>${esc(feature.intro)}</p>
   <span class="go">${esc(feature.action)} ${icon('arrow',16)}</span>
  </a>
  <div class="pick-list">${sel.items.map(s=>{
   const entry=items.find(v=>v.key===s.key)
   return `<a class="pick" data-area="${s.area}" href="${entry.href}"><small>${esc(s.section)}</small><b>${esc(s.question)}</b><span>${esc(s.note)}</span></a>`
  }).join('')}</div>
 </div></section>`
}
function volumesAside(){
 const last=load('last')
 const resume=last?.href&&last.title?`<a class="resume" href="${esc(last.href)}"><small>继续阅读${last.label?' · '+esc(last.label):''}</small><b>${esc(last.title)}</b>${icon('arrow',15)}</a>`:''
 return `<aside class="volumes" aria-label="全集与两个专题">
 ${resume}
 <div class="aside-heading"><span>全集与两个专题</span><small>${allCh.length} 章</small></div>
 ${covers.map((c,i)=>`<a class="volume" data-area="${routes[i]}" href="#${routes[i]}"><small>${areas[i]} · ${i?books[i].chapters.length+' 章':'导言 + '+(books[i].chapters.length-1)+' 章'}</small><b>${c.title.map(esc).join('，')}</b><span lang="en">${esc(c.en)}</span></a>`).join('')}
 </aside>`
}
function frontPage(){
 const page=frontCover
 return `<div class="home front" data-area="map">
 <section class="masthead"><div class="hero frame">
 <div class="intro">${issue(currentEdition.name||currentEdition.label)}
  <h1>${page.title.map(esc).join('<br>')}</h1>
  <p class="masthead-en" lang="en">${esc(page.en)}</p>
  <p class="masthead-lead">${esc(page.lead)}</p>
  <div class="buttons"><a class="primary" href="#learn/0/0">从导言开始读 ${icon('arrow',16)}</a><a class="secondary" href="#selection">${icon('list',16)}本期选读</a>${updatesButton()}</div>
 </div>
 ${loopArt()}
 </div></section>
 <div class="frame">
 ${picksSection()}
 <section class="atlas" id="atlas"><div class="map-column"><div class="maphead"><h2>学习地图</h2><div class="tabs">${areas.map((a,i)=>`<a data-area="${routes[i]}" ${i===0?'aria-current="true"':''} class="${i===0?'active':''}" href="#${routes[i]}/atlas">${i?a:'全集'}</a>`).join('')}</div></div>
 ${directory(0)}</div>
 ${volumesAside()}</section>
 ${routeHub()}
 ${shelfIndex()}</div></div>`
}
function spotReading(spot,b){
 const others=(currentEdition.selection?.items||[]).filter(s=>s.area===routes[b]).map(s=>{
  const entry=items.find(v=>v.key===s.key)
  return entry&&!spot.href.startsWith(entry.href)?{...s,href:entry.href}:null
 }).filter(Boolean)
 return `<aside class="spot" data-area="${spot.area}" aria-label="本期选读">
  <div class="aside-heading"><span>本期选读</span><small>${currentEdition.id}</small></div>
  <div class="label"><span>${spot.kind}</span>${esc(spot.section)}</div>
  <h2><a href="${spot.href}">${spot.title.map(esc).join('<br>')}</a></h2>
  <p>${esc(spot.intro)}</p>
  <a class="go" href="${spot.href}">${spot.area==='engineering'?'查看执行回放':'进入专题'} ${icon('arrow',16)}</a>
  <div class="spot-links">${others.map(s=>`<a href="${s.href}"><span><small>${esc(s.section)}</small>${esc(s.question)}</span>${icon('arrow',16)}</a>`).join('')}</div>
 <a class="practice-more" href="#practice">全部互动实验 ${icon('arrow',16)}</a>
 </aside>`
}
function home(b=0){
 const feature=currentEdition.featured, page=covers[b]
 const spot=currentEdition.spotlights?.[routes[b]]||feature
 const descriptions=[
  '一张打满勾的清单，虚线指向一个空着的接收抽屉。',
  '读者核对两份文件，只有批准的版本继续流转。',
  '纸带穿过核验机构，输出一份带有核验记录的凭条。'
 ]
 const plate=b===0
  ?`<a href="#learn/0/0" class="print" aria-label="进入导言" aria-description="${descriptions[0]}">${chapterPlate('0-0')}</a>`
  :`<a href="${spot.href}" class="print" aria-label="进入${esc(spot.section)}" aria-description="${descriptions[b]}">${b===1?featureArt():engineeringArt()}</a>`
 const ctas=[
  ['从导言开始读','#learn/0/0','本期选读','#selection'],
  ['从第 1 章开始','#learn/1/1',feature.action,feature.href],
  ['从第 1 章开始','#learn/2/1','回放 Codex 循环','#source/OAI-01/loop']
 ][b]
 return `<div class="home" data-area="${routes[b]}">
 <section class="masthead"><div class="hero frame">
 <div class="intro">${issue(areas[b])}
  <h1>${page.title.map(esc).join('<br>')}</h1>
  <p class="masthead-en" lang="en">${esc(page.en)}</p>
  <p class="masthead-lead">${esc(page.lead)}</p>
  <div class="buttons"><a class="primary" href="${ctas[1]}">${esc(ctas[0])}${icon('arrow',16)}</a><a class="secondary" href="${ctas[3]}">${esc(ctas[2])}</a>${updatesButton()}</div>
 </div>
 ${plate}
 </div></section>
 <div class="frame">
 <section class="atlas" id="atlas"><div class="map-column"><div class="maphead"><h2>学习地图</h2><div class="tabs">${areas.map((a,i)=>`<a data-area="${routes[i]}" ${i===b?'aria-current="true"':''} class="${i===b?'active':''}" href="#${routes[i]}/atlas">${i?a:'全集'}</a>`).join('')}</div></div>
 ${directory(b)}</div>
 ${spotReading(spot,b)}</section>
 ${routeHub()}
 ${shelfIndex()}</div></div>`
}
document.addEventListener('click',e=>{
 const bt=e.target.closest('.branch')
 if(!bt)return
 const panel=bt.closest('.entry').querySelector('.branch-links')
 panel.hidden=!panel.hidden
 bt.setAttribute('aria-expanded',String(!panel.hidden))
})
function sourceList(arr,dated=false){
 return arr.map(s=>`<div class="source-row" id="row-${s.id}"><a href="${studyLink(s)}"><small>${s.id}</small>
 <div><b>${esc(s.title)}</b><p>${esc(s.summary)}</p>
 ${dated?`<div class="row-meta">${sourceKinds[s.kind]}　·　${s.dateKind} ${dateDisplay(s,true)}　·　${s.domains.slice(0,2).map(domainLabel).join(' / ')}</div>`:''}</div></a>${external(s)}</div>`).join('')
}
function rate(i){
 const amount=[93,84][i],s=findSrc(i?'Anth-13':'Anth-15')
 $('#stat').dataset.measure=i?'reduction':'approval'
 $$('[data-rate]').forEach((btn,j)=>btn.setAttribute('aria-pressed',i===j))
 $('#stat').innerHTML=`<div class="rate"><div class="dots" aria-hidden="true">${Array.from({length:100},(_,j)=>'<i class="'+(j<amount?'lit':'')+'"></i>').join('')}</div><div><strong>${amount}%</strong><div>${i?'使用沙盒后，内部权限提示次数的降幅。':'Claude Code 遥测中，权限提示获批的比例。'}</div></div></div><div class="row"><small>按每百次等比示意 · ${s.id}</small>${external(s)}</div>`
}
let trial={},timer
function resetTrial(){trial={group:'',image:'',phase:'edit',change:'no'};approval()}
function approval(){
 const {group:g,image:m,phase:p,change:v}=trial
 const pending=Number(!g)+Number(!m)
 const choice=(key,value,name,txt)=>`<button data-choice="${key}" value="${value}" aria-pressed="${trial[key]===value}"><b>${name}</b><small>${txt}</small></button>`
 const act=(a,t,primary=false,disabled=false)=>`<button data-step="${a}" class="${primary?'primary':'secondary'}" ${disabled?'disabled':''}>${t}</button>`
 const target=g==='inside'?'新品复盘 · 内部':'新品复盘 · 联合项目'
 const asset=m==='mask'?'1 张已遮挡姓名的截图':'无截图'
 const reason={ver:'正文已改为第 6 版',people:'群里新增了外部成员',policy:'组织收紧了外发策略'}
 let out=''
 if(p==='edit'){
 out=`<h4>待处理项 · ${pending} 项未解决</h4>选择接收群<div class="choices">${choice('group','inside','新品复盘','公司内部 · 12 名员工')}${choice('group','outside','新品复盘','联合项目 · 12 名员工、2 名供应商')}</div>
 第 4 版附件含客户姓名<div class="choices">${choice('image','mask','生成遮挡版','在本机遮挡姓名')}${choice('image','remove','移除截图','仅保留报告正文')}</div>
 ${g==='outside'?'<p>所选群含供应商，确认前请核对外发范围。</p>':''}
 <div class="buttons">${act('review','预览第 5 版',true,!!pending)}${act('draft','仅保留草稿')}</div>`
 }else if(p==='review'){
 out=`<h4>将以工作账号发送到「${target}」</h4>
 <p>${g==='inside'?'已核实群内 12 人均为内部员工。':'该群含 2 名外部供应商与 12 名员工。'}发送第 5 版报告，${asset}。原图仅在本机处理，不附工单明细。确认前可以取消，发出后无法收回已读内容。</p>
 <details><summary>查看实际发送内容</summary>新品试用复盘 · 第 5 版<br>最新一例反馈仍在核查。建议复测后再决定是否发布。<br>附件　${asset}</details>
 <label>模拟批准后、提交前的变化<select id="change"><option value="no">没有变化</option><option value="ver">正文改为第 6 版</option><option value="people">新增外部成员</option><option value="policy">外发策略收紧</option></select></label>
 <div class="buttons">${act('submit','模拟发送这一版',true)}${act('draft','仅保留草稿')}${act('edit','返回修改')}</div>`
 }else if(p==='submit')out='<h4>正在提交第 5 版…</h4>复核版本、成员和外发策略。'
 else out=`<h4>${p==='draft'?'已保留私有草稿':v==='no'?'模拟渠道已接收第 5 版':'授权已失效，提交被拦截'}</h4>
 <p>${p==='draft'?'未向所选群传输任何内容。':v==='no'?'目标为「'+target+'」，'+asset+'。接收回执只说明渠道已接收，不能说明成员已读。':reason[v]+'。旧授权无法覆盖变更，需要重新核实范围并取得有效授权。'}</p>${act('reset','重新演练')}`
 $('#approval').dataset.status=p==='result'?(v==='no'?'accepted':'blocked'):p
 $('#approval').innerHTML=out
}
function bindReader(){
 document.documentElement.style.setProperty('--text',size+'px')
 $$('[data-font]').forEach(bt=>bt.onclick=()=>{size=Math.max(15,Math.min(24,size+Number(bt.dataset.font)));store('size',size);document.documentElement.style.setProperty('--text',size+'px');notify('字号 '+size)})
 if(!$('#approval'))return
 rate(0);resetTrial()
 $$('[data-rate]').forEach(btn=>btn.onclick=()=>rate(+btn.dataset.rate))
 $('#approval').onclick=e=>{
 const bt=e.target.closest('button');if(!bt||bt.disabled)return
 if(bt.dataset.choice){trial[bt.dataset.choice]=bt.value;approval();$('#approval button[data-choice="'+bt.dataset.choice+'"][value="'+bt.value+'"]').focus({preventScroll:true});return}
 const step=bt.dataset.step
 if(step==='reset'){resetTrial();return}
 trial.phase=step
 if(step==='submit'){trial.change=$('#change').value;timer=setTimeout(()=>{trial.phase='result';approval()},950)}
 approval()
 }
 $$('[data-answer]').forEach(bt=>bt.onclick=()=>{
 $$('[data-answer]').forEach(el=>el.setAttribute('aria-pressed',el===bt))
 $('#verdict').textContent=['草稿也可能让内容离开本机。观察期只记录建议，再试一次。','正确。群里的建议是线索，分享前仍要由负责人指定对象和内容。','新增收件人会扩大授权范围，需要单独确认。再试一次。'][bt.dataset.answer]
 })
}

let currentPage='',leaveReading,pendingIndex='',navigation=0
if('scrollRestoration' in history)history.scrollRestoration='manual'
function rememberPosition(){
 const branches=$$('.entry .branch[aria-expanded=true]').map(b=>b.closest('.entry').id)
 const practiceQuery=$('.practice-list input')?.value
 history.replaceState({...history.state,returnY:scrollY,branches,practiceQuery},'')
}
function highlightNav(active){
 $$('nav a').forEach(a=>{
  const selected=a.hash==='#'+active
  a.classList.toggle('active',selected)
  if(selected)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 })
}
function mountPage(page,authored,source,guide){
 bindReader()
 const clean=[featurePages.mount(root),authored?.mount(),mountDiagrams(root),studyExperiments.mount(root)]
 mountQuiz(page.quiz)
 clean.push(mountReadingTools(root,page,source,guide))
 return ()=>clean.forEach(fn=>fn?.())
}
function routeTarget(type,id,section,sub,part){
 const source=type==='source'?findSrc(id==='MiniMax-01'?'MiniMax':id):null
 if(source){
  const feature=window.studyFeatures?.[source.id]
  const full=/^(full|s\d+(-\d+)?|checkpoint|handbook|table-\d+)$/.test(section)||
    (!feature&&(!readings[source.id]||section==='experiment'))
  return {key:'source-'+source.id+(full?'-full':''),data:source.key,source,active:'sources',full,
    jump:section==='full'?sub:section}
 }
 const chapter=type==='topic'?allCh.find(c=>c.key==='1-6'):type==='learn'?allCh.find(c=>c.key===id+'-'+section):null
 if(chapter){
  const jump=type==='topic'?id:sub
  const full=!!window.studyFeatures?.[chapter.key]&&/^(full|checkpoint|sec-\d+-\d+|table-\d+)$/.test(jump)
  return {key:'chapter-'+chapter.key+(full?'-full':''),data:chapter.key,chapter,active:routes[chapter.b],full,jump:full&&jump==='full'?part:jump}
 }
 const guide=type==='essay'?guides.find(g=>g.key===id):null
 if(guide)return {key:'essay-'+guide.key,data:guide.key,guide,active:'sources',jump:section}
 if(type==='selection')return {key:'selection-'+(id||'current'),active:'selection'}
 if(type==='practice')return {key:'practice',active:'sources',jump:id}
 if(type==='research')return {key:'research-'+(id||'main'),active:'sources',jump:id?.startsWith('path-')?'journey':id}
 return {key:routes.includes(type)?type:type==='sources'?'library':'home',active:routes.includes(type)||type==='sources'?type:'home'}
}
async function route(event){
 const serial=++navigation
 const [path,params]=location.hash.substring(1).split('?')
 const [type,id,section,sub,part]=path.split('/')
 const dest=routeTarget(type,id,section,sub,part)
 const {key,source,guide,chapter,full,jump}=dest
 const previous=event&&history.state
 if(pendingIndex&&source){
   history.replaceState({...history.state,returnIndex:pendingIndex},'')
 }
 pendingIndex=''
 closePanels()
 highlightNav(dest.active)
 if(key!==currentPage){
  leaveReading?.()
  leaveReading=undefined
  clearTimeout(timer)
  currentPage=''
  let page
  if(dest.data){
   root.setAttribute('aria-busy','true')
   if(!window.STUDY[dest.data])root.innerHTML='<div class="frame loading" role="status">正在打开正文…</div>'
   try{page=await studyLibrary.get(dest.data)}
   catch(error){
    if(serial===navigation){
     root.removeAttribute('aria-busy')
     root.innerHTML='<div class="frame loading"><p>未能打开这篇内容。</p><button class="primary">重新加载</button>　<a class="go" href="#home">返回首页</a></div>'
     root.querySelector('button').onclick=()=>route()
     console.error(error)
    }
    return
   }
  }
  if(serial!==navigation)return
  root.removeAttribute('aria-busy')
  root.innerHTML=source?sourcePage(source,page,full):chapter?chapterView(chapter,page,full):guide?guidePage(guide,page):
   type==='selection'?selectionPage(id):type==='research'?researchPage(id):type==='practice'?practicePage():
   routes.includes(type)?home(routes.indexOf(type)):frontPage()
  currentPage=key
  if(page){
   leaveReading=mountPage(page,source&&!full?readings[source.id]:null,source,guide)
   const h1=$('h1')?.textContent?.trim()
   if(h1){
    const last=chapter?{href:chap(chapter.b,chapter.number),title:h1,label:areas[chapter.b]+' · '+num(chapter.number)}:
     source?{href:studyLink(source),title:h1,label:source.id===source.vendor?'补充阅读 · '+source.id:source.vendor+' · '+source.id}:
     {href:essayLink(guide),title:h1,label:guide.group}
    store('last',last)
   }
  }
  else if(type==='practice')bindPractice()
  else if(type!=='selection'&&type!=='research')mountLoop()
  document.title=(type==='sources'?'核心资料索引':$('h1')?.textContent||'学习地图')+' · Agent Study'
 }
 if($('.mobi'))$('.mobi').open=false
 let el
 if(type==='sources'){
  mountIndex(id,params)
  el=document.getElementById('row-'+section)||$('#library')
 }else if(routes.includes(type)){
  $('#atlas').classList.add('map-view')
  const entry=document.getElementById('entry-'+id)
  if(entry&&entry.querySelector('.branch-links').hidden)entry.querySelector('button').click()
  el=entry||(type==='map'||id==='atlas'?$('.maphead'):null)
 }else if(jump)el=document.getElementById(jump)
 if(previous?.branches)for(const name of previous.branches){
   const branch=document.getElementById(name)?.querySelector('.branch[aria-expanded=false]')
   branch?.click()
 }
 const restoring=Number.isFinite(previous?.returnY)
 if(!restoring&&el){
  for(let p=el.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true
 }
 if(restoring)window.scrollTo(0,previous.returnY)
 else if(el)el.scrollIntoView({block:'start'})
 else window.scrollTo(0,0)
 if(el&&key==='library'&&section)el.classList.add('returning')
 if(dest.data&&event&&!restoring){
  const node=el||root.querySelector('h1')
  node.setAttribute('tabindex','-1')
  node.focus({preventScroll:true})
 }
 track()
}
let ticking=false
function track(){
 const links=$$('.contents a[data-jump]'),y=window.scrollY
 $('#progress').style.width=links.length?(y/Math.max(1,document.documentElement.scrollHeight-innerHeight)*100)+'%':'0'
 const mobile=$('.reader-index')
 if(mobile)mobile.hidden=y<Math.max(480,innerHeight*.85)
 if(!links.length)return
 let cur=links[0]
 for(const link of links)if(document.getElementById(link.dataset.jump)?.getBoundingClientRect().top<150)cur=link
 if(y+innerHeight>=document.documentElement.scrollHeight-2)cur=links.at(-1)
 links.forEach(a=>{
  a.classList.toggle('here',a===cur)
  if(a===cur)a.setAttribute('aria-current','location')
  else a.removeAttribute('aria-current')
 })
}
window.addEventListener('scroll',()=>{
 if(ticking)return
 ticking=true
 requestAnimationFrame(()=>{ticking=false;track()})
},{passive:true})
if($('#footer-meta'))$('#footer-meta').textContent=`${currentEdition.name||currentEdition.label} · ${currentEdition.id}　${allCh.length} 章 · ${sources.length} 篇精读 · 原文版权归各发布方`
window.addEventListener('hashchange',route)
route()
