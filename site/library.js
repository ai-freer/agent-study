// Independent page data and local search. Loading uses only vetted catalog keys.
const studyLibrary = (() => {
 const pending=new Map()
 const features=window.LIB?.features||{}
 Object.assign(window.studyFeatures,features)
 // Keep the catalog and search available offline without downloading every
 // lesson. JS and CSS have independent retry paths and are shared across visits.
 function asset(key,ext){
  const url='features/'+key+'.'+ext+'?v='+features[key][ext]
  if(pending.has(url))return pending.get(url)
  const css=ext==='css'
  const task=new Promise((resolve,reject)=>{
   const node=document.createElement(css?'link':'script')
   if(css){node.rel='stylesheet';node.href=url}
   else node.src=url
   const fail=()=>{
    node.remove()
    pending.delete(url)
    reject(new Error('Missing reading asset '+key+'.'+ext))
   }
   node.onerror=fail
   node.onload=()=>{
    if(!css){
     node.remove()
     const lesson=window.studyFeatures[key]
     if(!lesson?.render||!lesson.mount)return fail()
    }
    resolve()
   }
   document.head.append(node)
  })
  pending.set(url,task)
  return task
 }
 function reading(key){
  if(Object.hasOwn(window.STUDY,key))return Promise.resolve(window.STUDY[key])
  if(pending.has(key))return pending.get(key)
  if(!/^[A-Za-z0-9-]+$/.test(key)||!Object.hasOwn(window.LIB.versions,key))return Promise.reject(new Error('Invalid reading key'))
  const task=new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.src='library/'+key+'.js?v='+window.LIB.versions[key]
   const finish=()=>{
    script.remove()
    pending.delete(key)
    if(window.STUDY[key])resolve(window.STUDY[key])
    else reject(new Error('Missing reading '+key))
   }
   script.onerror=script.onload=finish
   document.head.append(script)
  })
  pending.set(key,task)
  return task
 }
 async function get(key){
  if(!Object.hasOwn(features,key))return reading(key)
  const [page]=await Promise.all([reading(key),asset(key,'css'),asset(key,'js')])
  return page
 }
 return {get}
})()

const domains=['编排与控制流','循环与上下文工程','检索与长期记忆','工具与技能接口','长程框架与运行时','评测与自进化飞轮','安全沙盒与授权','规模并发与无人值守','效率与注意力']
const sourceKinds={engineering:'工程文章',guide:'技术指南',article:'文章',release:'产品发布',paper:'研究论文','prototype-spec':'原型设计',handbook:'技术手册','technical-report':'技术报告'}
const eras=['2024.09 – 2025.06','2025.09 – 2026.01','2026.02 – 2026.06','2026.08 – 2026.12']
const domainLabel=key=>domains[Number(key.slice(1))-1]
const sourceDomain=key=>'#sources/all?domain='+key
const essayLink=g=>'#essay/'+g.key
const vendorGuide=s=>guides[vendors.indexOf(s.vendor)]
function catalogItems(){
 const chapters=allCh.map(c=>({key:c.key,label:areas[c.b]+'　'+num(c.number),title:c.title,href:chap(c.b,c.number),
  extra:[chapterIntros[c.key][0].join(''),...chapterIntros[c.key].slice(1,3),...c.sections.map(v=>v[1])].join(' ')}))
 const papers=sources.map(s=>({key:s.key,label:s.id===s.vendor?'补充阅读　'+s.id:s.vendor+'　'+s.id,title:s.title,href:studyLink(s),
  extra:[s.en,s.summary,sourceKinds[s.kind],s.domains.map(domainLabel).join(' '),exerciseTitle(s.key)].join(' ')}))
 const research=guides.map(g=>({key:g.key,label:g.group,title:g.title,href:essayLink(g),extra:g.lead}))
 return chapters.concat(papers,research).map(item=>{
  if(!item.href.startsWith('#essay/'))item.lab=practiceEntry(item)
  return item
 })
}
const fold=t=>t.toLowerCase().normalize('NFKC').replace(/\s+/g,' ').trim()
const conceptEntries=(typeof searchConcepts!=='undefined'?searchConcepts:[]).flatMap(group=>{
 const seen=new Set(),alts=[],displays=[]
 for(const raw of group){
  const term=fold(raw)
  if(!term||seen.has(term))continue
  seen.add(term);alts.push(term);displays.push(raw.trim())
 }
 return alts.map(term=>({term,alts,displays}))
}).sort((a,b)=>b.term.length-a.term.length)
function parseQuery(input){
 const q=fold(input)
 if(!q)return {q:'',tokens:[],aliases:[]}
 const claimed=new Array(q.length).fill(false)
 const found=[]
 for(const {term,alts,displays} of conceptEntries){
  const leftAscii=/^[a-z0-9]/.test(term),rightAscii=/[a-z0-9]$/.test(term)
  let from=0
  while(from<=q.length-term.length){
   const pos=q.indexOf(term,from)
   if(pos<0)break
   const end=pos+term.length
   const leftOk=!leftAscii||pos===0||!/[a-z0-9]/.test(q[pos-1])
   const rightOk=!rightAscii||end===q.length||!/[a-z0-9]/.test(q[end])
   let free=leftOk&&rightOk
   if(free)for(let i=pos;i<end;i++)if(claimed[i]){free=false;break}
   if(free){
    for(let i=pos;i<end;i++)claimed[i]=true
    found.push({pos,raw:term,alts,displays,expanded:alts.length>1})
   }
   from=pos+1
  }
 }
 let i=0
 while(i<q.length){
  if(claimed[i]||q[i]===' '){i++;continue}
  const start=i
  while(i<q.length&&!claimed[i]&&q[i]!==' ')i++
  const raw=q.slice(start,i)
  found.push({pos:start,raw,alts:[raw],displays:[raw],expanded:false})
 }
 found.sort((a,b)=>a.pos-b.pos)
 const aliases=[],seenAlias=new Set()
 for(const tok of found){
  if(!tok.expanded)continue
  for(let j=0;j<tok.alts.length;j++){
   const alt=tok.alts[j],disp=tok.displays[j]
   if(!/[\u4e00-\u9fff]/.test(alt)||q.includes(alt)||seenAlias.has(alt))continue
   seenAlias.add(alt)
   aliases.push(disp)
   if(aliases.length>=3)break
  }
  if(aliases.length>=3)break
 }
 return {q,tokens:found,aliases}
}
function firstMatchedAlt(text,tokens){
 const norm=fold(text)
 for(const tok of tokens){
  if(norm.includes(tok.raw))return tok.raw
  const alt=tok.alts.find(a=>norm.includes(a))
  if(alt)return alt
 }
 return tokens[0]?.raw||''
}
function pickExcerptTerm(base,body,tokens){
 const nb=fold(base),nt=fold(body)
 for(const tok of tokens){
  if(tok.alts.some(a=>nb.includes(a)))continue
  const hit=tok.alts.find(a=>nt.includes(a))
  if(hit)return hit
 }
 return firstMatchedAlt(body,tokens)
}
function matchedExcerpt(raw,term){
 if(!term)return ''
 const norm=raw.toLowerCase()
 const pos=norm.indexOf(term.toLowerCase())
 if(pos<0)return ''
 const start=Math.max(0,pos-19),end=pos+term.length+42
 return (start?'…':'')+esc(raw.slice(start,pos))+'<mark>'+esc(raw.slice(pos,pos+term.length))+'</mark>'+esc(raw.slice(pos+term.length,end))+(end<raw.length?'…':'')
}
const stripUrls=s=>s.replace(/https?:\/\/\S+/g,' ')
const interactiveText=new Map()
// Index the initial, public reading state. A result should land on the
// relevant demonstration, without replaying or disclosing someone's choices.
const lessonPassages=new Map()
function searchablePassages(key,lesson){
 // The on-demand lessons are already indexed with the main search file.
 if(Object.hasOwn(window.LIB.features||{},key))return []
 if(!lessonPassages.has(key)){
  const template=document.createElement('template')
  template.innerHTML=lesson.render()
  const map=new Map(lesson.menu)
  const passages=[]
  for(const el of template.content.children){
   if(!map.has(el.id))continue
   for(const skip of el.querySelectorAll('svg,[aria-hidden=true],[hidden]'))skip.remove()
   const copy=[...el.children].map(child=>child.textContent.trim()).join(' ').replace(/\s+/g,' ')
   passages.push({id:el.id,label:map.get(el.id),copy,index:fold(map.get(el.id)+' '+stripUrls(copy))})
  }
  lessonPassages.set(key,passages)
 }
 return lessonPassages.get(key)
}
function searchResults(input,full){
 const {q,tokens,aliases}=parseQuery(input)
 if(!tokens.length)return {list:[],aliases:[]}
 const has=t=>tokens.every(k=>k.alts.some(a=>t.includes(a)))
 const hasLiteral=t=>tokens.every(k=>t.includes(k.raw))
 const partialTitle=base=>tokens.reduce((n,k)=>n+(k.alts.some(a=>base.includes(a))?5:0),0)
 const hits=[]
 items.forEach((item,order)=>{
  const base=fold(item.label+' '+item.title)
  const feature=window.studyFeatures[item.key]
  if(readings[item.key]&&!interactiveText.has(item.key))interactiveText.set(item.key,fold(stripUrls(studySearchText(findSrc(item.key)))))
  const match=has(base), meta=base+' '+fold(item.extra), metaHit=has(meta)
  const exact=item.key.toLowerCase()===q
  const aliasScore=tokens.reduce((n,k)=>{
   const idx=k.alts.findIndex(a=>base.includes(a))
   return n+(idx>=0?Math.max(0,6-2*idx):0)
  },0)
  const titleBonus=match?(hasLiteral(base)?20:0)+aliasScore+(hasLiteral(meta)?10:0):partialTitle(base)
  const experiment=item.lab&&has(fold(item.lab.title))
  if(!match&&experiment){
   hits.push({...item,title:item.lab.title,href:item.lab.href,score:35+titleBonus,order,label:item.label+' · 互动实验'})
   return
  }
  if(!match&&feature){
   const passage=searchablePassages(item.key,feature).find(p=>has(base+' '+p.index))
   if(passage){
    const clean=stripUrls(passage.copy)
    const excerpt=matchedExcerpt(clean,pickExcerptTerm(base,clean,tokens))
    hits.push({...item,href:item.href+'/'+passage.id,score:20+titleBonus,order,excerpt,label:item.label+' · '+passage.label})
    return
   }
  }
  const section=full?.[item.key]?.find(([,body])=>has(base+' '+stripUrls(body).toLowerCase()))
  const bodyHit=has(interactiveText.get(item.key)||'')
  if(!match&&!metaHit&&!section&&!bodyHit)return
  const score=exact?1000:match?100+titleBonus:metaHit?40+titleBonus:10+titleBonus
  const sub=!match&&section?.[0] ? '/'+section[0] : ''
  const cleanSection=section?stripUrls(section[1]):''
  const excerpt=!match&&section?matchedExcerpt(cleanSection,pickExcerptTerm(base,cleanSection,tokens)):''
  hits.push({...item,href:item.href+sub,score,order,excerpt})
 })
 hits.sort((a,b)=>b.score-a.score||a.order-b.order)
 return {list:hits,aliases}
}
const quickSearchTerms=['上下文','工具调用','授权','评测','恢复','Codex']
function openSearch(saved=false){
 closePanels(palette)
 palette.setAttribute('aria-label',saved?'我的收藏':'搜索全站')
 palette.innerHTML=`<div class="query">${saved?icon('saved')+'我的收藏':icon('search')+'<input type="search" placeholder="搜索全文、章节、资料编号或英文术语…" aria-label="搜索章节、资料、关键词">'}<button id="close" aria-label="关闭">${icon('close')}</button></div><div class="results"></div>`
 const input=palette.querySelector('input'),result=palette.querySelector('.results')
 let full=window.STUDY.search,failed=false
 function display(){
  const q=input?.value.trim()||''
  const search=saved||!q?null:searchResults(q,full)
  const list=saved?Object.keys(marks).reverse().map(h=>items.find(i=>i.href===h)||{title:marks[h],href:h,label:'已收藏'}):
   q?search.list:['0-0','1-6','2-1','OAI-01','compare'].map(key=>items.find(i=>i.key===key))
  const expanded=search?.aliases?.length?' · 同时查找'+search.aliases.map(a=>'「'+esc(a)+'」').join(''):''
  const summary=saved?'已收藏 '+list.length+' 项':!q?'推荐阅读':list.length+' 条结果'+expanded+(failed?' · 全文索引暂不可用':full?'':' · 正在查找全文')
  const chips=!saved&&!q?`<div class="search-chips" aria-label="常用关键词">${quickSearchTerms.map(t=>`<button type="button" data-q="${esc(t)}">${esc(t)}</button>`).join('')}</div>`:''
  result.innerHTML=chips+`<small role="status">${summary}</small>`+list.filter(Boolean).map(i=>`<div>
   <a href="${esc(i.href)}"><small>${esc(i.label)}</small>${esc(i.title)}${i.excerpt?'<span class="hit">'+i.excerpt+'</span>':''}</a>${saved?saveBtn(i.href,i.title):''}</div>`).join('')+
   (!list.length&&(saved||failed||full)?'<p>'+(saved?'点击章节或资料旁的书签，稍后可以从这里继续读。':'没有找到相关内容，试试「授权」或「Codex」。')+'</p>':'')
  result.scrollTop=0
 }
 display()
 result.onclick=e=>{
  const chip=e.target.closest('[data-q]')
  if(!chip||!input)return
  input.value=chip.dataset.q
  display()
  input.focus()
 }
 $('#close').onclick=()=>palette.close()
 if(input){
  input.oninput=display
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)result.querySelector('a')?.click()}
  if(!full)studyLibrary.get('search').then(value=>{full=value;if(input.isConnected&&input.value)display()})
   .catch(()=>{failed=true;if(input.isConnected)display()})
 }
 if(!palette.open)palette.showModal()
 input?.focus()
}

// The four routes use the study hub as their source. They are shortcuts into
// existing readings, not additional copies of those readings.
const journeys=[
 ['产品与交互','从一次委托走到审核现场','先决定哪些事交给 Agent，再观察用户需要看见哪些过程，在哪一步值得被打断。',
  ['1-1','DS-05','DS-10','OAI-06','OAI-07','MiniMax','Anth-26','1-6']],
 ['运行时与恢复','确认上一次执行到了哪里','沿着同一张工单，分别找到已提交、已送达和可以安全恢复的证据。',
  ['2-1','Anth-11','DS-06','DS-08','DS-12','DS-16','DS-19','Anth-21','Anth-23','2-7']],
 ['上下文与工具','把一次请求拆开来看','逐轮查看历史与工具结果，再考察前缀缓存、模型能力和工具的组织方式。',
  ['OAI-01','OAI-08','DS-14','DS-15','DS-17','Anth-05','Anth-06','Anth-07','Anth-08','Anth-24','Goog-04','0-4']],
 ['安全与评测','给无人值守的任务设边界','比较用户授权和运行环境各管什么，再验证拦截、告警、停机与回归测试。',
  ['Anth-13','Anth-14','Anth-15','OAI-11','OAI-13','Goog-06','DS-18','Anth-12','Anth-17','2-6','launch']]
]
function routeHub(){
 return `<section class="route-hub" id="paths" aria-label="按问题选读">
 <div class="row"><h2>按问题选读</h2><a class="go" href="#research">研究与导读 ${icon('arrow',16)}</a></div>
 <div class="journeys">${journeys.map(([role,title],i)=>`<a href="#research/path-${i+1}"><small>${role}</small><b>${title}</b>${icon('arrow',16)}</a>`).join('')}</div>
 </section>`
}
function guideRows(group){
 return guides.filter(g=>g.group===group).map(g=>`<a class="guide-row" href="${essayLink(g)}"><div><b>${esc(g.title)}</b><p>${esc(g.lead)}</p></div>${icon('arrow',17)}</a>`).join('')
}
function researchPage(id){
 const active=Number(id?.split('-')[1]||1)-1
 const current=journeys[active]||journeys[0]
 return `<div class="frame research-hub" data-area="map">
  <div class="crumb"><a href="#home">首页</a>　/　研究与导读</div>
  <div class="source-head">${issue('研究与导读')}<h1>从一个问题，读到不同的答案</h1>
  <p class="masthead-lead">沿着一条学习路线读，也可以先看同一厂商前后几次做法的变化，再回到原始证据。</p></div>
  <div class="reading">
  <article>
  <section id="journey"><h2>学习路线</h2>
  <div class="path-tabs tabs">${journeys.map(([role],i)=>`<a href="#research/path-${i+1}" ${current===journeys[i]?'class="active" aria-current="true"':''}>${role}</a>`).join('')}</div>
  <p>${current[2]}</p>
  <ol class="path-list">${current[3].map(k=>{
   const m=items.find(i=>i.key===k)
   return `<li><a href="${m.href}"><small>${esc(m.label)}</small><span>${esc(m.title)}</span>${icon('arrow',15)}</a></li>`
  }).join('')}</ol>
  </section>
  <section id="synthesis"><h2>跨厂商研究</h2>${guideRows('跨厂商研究')}</section>
  <section id="vendors"><h2>厂商研究</h2>${guideRows('厂商研究')}</section>
  <section id="guides"><h2>专题导读</h2>${guideRows('专题导读')}</section>
  </article>
  <aside class="rail"><div class="contents"><strong>研究目录</strong>
  ${[['journey','学习路线'],['synthesis','跨厂商研究'],['vendors','厂商研究'],['guides','专题导读']].map(([a,v])=>`<a href="#research/${a}" data-jump="${a}">${v}</a>`).join('')}</div>
  <div class="margin-note"><b>按架构问题找资料</b>${domains.map((name,i)=>`<a class="domain-jump" href="${sourceDomain('D'+(i+1))}">${name} ${icon('arrow',14)}</a>`).join('')}</div></aside>
  </div></div>`
}

function mountIndex(group, params){
 const selected=/^[0-4]$/.test(group)?vendors[group]:''
 const list=selected?sources.filter(s=>s.vendor===selected):sources.slice()
 const url=new URLSearchParams(params)
 const target=$('#originals')
 const options=(key,label,labels)=>`<label><span class="sr-only">${label}</span><select aria-label="${label}" name="${key}"><option value="">${label}</option>${labels.map(([value,name])=>`<option value="${value}" ${url.get(key)===value?'selected':''}>${esc(name)}</option>`).join('')}</select></label>`
 const guide=selected?guides[Number(group)]:null
 target.innerHTML=`<div class="catalog-top"><h3>${selected||'全部资料'} <span id="filter-count"></span></h3>
  ${guide?`<a class="go" href="${essayLink(guide)}">${esc(guide.title)} ${icon('arrow',16)}</a>`:'<a class="go" href="#research">厂商研究与学习路线 '+icon('arrow',16)+'</a>'}</div>
  <div class="catalog-filters">
  <label class="catalog-query">${icon('search',16)}<input name="q" value="${esc(url.get('q'))}" type="search" aria-label="筛选资料" placeholder="输入题名、关键词或编号"></label>
  ${options('domain','全部架构问题',domains.map((name,i)=>['D'+(i+1),name]))}
  ${options('era','全部时期',eras.map((name,i)=>['E'+(i+1),name]))}
  ${options('kind','全部类型',Object.entries(sourceKinds).filter(([k])=>list.some(s=>s.kind===k)))}
  ${options('order','索引顺序',[['new','原文从新到旧'],['old','原文从旧到新']])}
  <button class="clear-query">清空筛选</button></div>
  <div class="catalog-result"></div>`
 const controls=$$('.catalog-filters [name]')
 function change(updateUrl){
  const state=Object.fromEntries(controls.map(v=>[v.name,v.value.trim()]))
  const results=list.filter(s=>(!state.domain||s.domains.includes(state.domain))&&(!state.era||state.era===s.era)&&(!state.kind||state.kind===s.kind)&&
    (!state.q||fold([s.vendor,s.id,s.title,s.en,s.summary,s.domains.map(domainLabel).join(' '),exerciseTitle(s.id)].join(' ')).includes(fold(state.q))))
  if(state.order)results.sort((a,b)=>(state.order==='new'?-1:1)*a.published.localeCompare(b.published))
  $('#filter-count').textContent='· '+results.length+' 篇'
  $('.catalog-result').innerHTML=sourceList(results,true)||'<p class="empty">没有符合这些条件的资料。可以清空筛选，或换个机构看看。</p>'
  const filtered=Object.values(state).some(Boolean)
  $('.clear-query').disabled=!filtered
  if(updateUrl){
   const q=new URLSearchParams(Object.entries(state).filter(([,v])=>v))
   history.replaceState({},'','#sources/'+(selected?group:'all')+(filtered?'?'+q:''))
  }
 }
 for(const control of controls)control.oninput=()=>change(true)
 $('.clear-query').onclick=()=>{controls.forEach(v=>v.value='');change(true);controls[0].focus()}
 $$('.vendors a').forEach((link,i)=>{
  const on=String(i)===group
  link.classList.toggle('selected',on)
  if(on)link.setAttribute('aria-current','true')
  else link.removeAttribute('aria-current')
 })
 change(false)
}

// One row per chapter or article. The index points to the actual experiment
// within each reading; state and sources stay with the reading itself.
const handBuilt={
 '1-6':['发群之前，哪些变化会使授权失效？','lab'],
 'Anth-01':['谁决定下一步？从三种任务选择工作流','scenario'],
 'OAI-01':['逐轮回放给 README 补图的过程','loop'],
 MiniMax:['切换八款 Harness 的成本与质量基线','frontier']
}
function exerciseTitle(key){
 return window.studyFeatures[key]?.title||studyExperiments.title(key)
}
function practiceEntry(item){
 const [title,section]=handBuilt[item.key]||[exerciseTitle(item.key),'experiment']
 return {title,href:item.href+'/'+section}
}
function practiceGroup(){
 const options=[['overview','学习全集'],['product','产品专题'],['engineering','工程专题'],
  ...vendors.map((name,i)=>['vendor-'+i,name])]
 return options.map(([key,label],i)=>{
  const entries=(i<3?books[i].chapters:sources.filter(s=>s.vendor===label)).map(c=>items.find(it=>it.key===c.key))
  return {key,label,entries}
 })
}
function practicePage(){
 const total=allCh.length+sources.length
 const groups=practiceGroup()
 const tabs=groups.map(({key,label,entries})=>`<a data-jump="practice-${key}" href="#practice/practice-${key}">${esc(label)} <small>${entries.length}</small></a>`).join('')
 return `<div class="frame reader study practice-list" data-area="map">
 <div class="crumb row"><div><a href="#home">首页</a>　/　互动实验</div><a class="go" href="#selection">本期六篇选读 ${icon('arrow',15)}</a></div>
 <div class="source-head">${issue('互动实验')}<h1>换一个条件，结果会怎样？</h1>
 <p class="masthead-lead">从 ${allCh.length} 章和 ${sources.length} 篇精读里选一个问题动手试。每个实验都能回到对应的正文和资料。</p></div>
 <div class="reading"><article>
 <label class="catalog-query">${icon('search',16)}<input aria-label="查找互动实验" type="search" placeholder="按问题、标题或资料编号搜索"></label>
 <div class="practice-count" role="status">共 ${total} 个学习入口</div>
 <div class="practice-mobile">${tabs}</div>
 ${groups.map(({label,entries,key},i)=>`<section id="practice-${key}" class="practice-series" data-area="${routes[i]||'map'}"><h2>${esc(label)}</h2>
  ${entries.map(m=>{
    const lesson=practiceEntry(m)
    return `<div class="practice-item"><a href="${lesson.href}"><span>${esc(lesson.title)}</span>${icon('arrow',16)}</a>
    <a href="${m.href}">${esc(m.label)}　·　${esc(m.title)}</a></div>`
  }).join('')}</section>`).join('')}
 </article><aside class="rail"><div class="contents"><strong>章节与资料</strong>${tabs}</div>
 <a class="next" href="#sources">查看核心资料 ${icon('arrow',16)}</a></aside>
 </div></div>`
}
function bindPractice(){
 const input=$('.practice-list input')
 input.oninput=()=>{
  const words=fold(input.value).split(' ')
  let count=0
  for(const block of $$('.practice-series')){
   const rows=[...block.querySelectorAll('.practice-item')]
   for(const row of rows){
    const index=fold(row.textContent)
    row.hidden=!words.every(word=>index.includes(word))
    if(!row.hidden)count++
   }
   block.hidden=rows.every(row=>row.hidden)
   for(const a of $$('[data-jump="'+block.id+'"]'))a.hidden=block.hidden
  }
  $('.practice-count').textContent=count?'共 '+count+' 个学习入口':'没有符合条件的实验，可以换个关键词。'
  track()
 }
 if(history.state?.practiceQuery){
  input.value=history.state.practiceQuery
  input.oninput()
 }
}
