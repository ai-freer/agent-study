// Shared reading tools. Content and experiments have their own stable page IDs.
function closePanels(except){
 for(const panel of document.querySelectorAll('dialog[open]'))if(panel!==except)panel.close()
}
function readerTools(href,title){
 return `<div class="utils"><button data-font="-1" aria-label="缩小字号">A−</button><button data-font="1" aria-label="放大字号">A+</button>${saveBtn(href,title)}</div>`
}
function readMenu(title,url,rows,extra=''){
 const links=rows.map(([id,label],i)=>`<a href="${url}/${id}" data-jump="${id}"><em>${String(i+1).padStart(2,'0')}</em>${esc(label)}</a>`).join('')
 return {mobile:`<details class="mobi"><summary>${title}</summary>${links}${extra}</details>`,
  rail:`<div class="contents"><strong>${title}</strong>${links}${extra}</div>`}
}
function quizHTML(q,base){
 return `<section class="reader-quiz" id="checkpoint"><h2>做一次判断</h2><div class="quiz-card">
 <p id="prompt-q">${esc(q.question)}</p>
 <div class="quiz-choices" role="group" aria-labelledby="prompt-q">
 ${q.choices.map(([option],i)=>`<button type="button" data-pick="${i}" aria-pressed="false"><i>${'ABC'[i]}</i>${esc(option)}</button>`).join('')}
 </div>
 <div class="quiz-check" role="status"></div>
 <div class="quiz-end"><a class="go" href="${base}/${q.anchor}">回到判断依据 ${icon('arrow',15)}</a><button data-clear-pick hidden>重新作答</button></div>
 </div></section>`
}
function mountQuiz(q){
 const box=$('.quiz-card')
 if(!box||!q)return
 const reset=box.querySelector('[data-clear-pick]'),feedback=box.querySelector('.quiz-check')
 box.onclick=e=>{
  const button=e.target.closest('button')
  if(!button)return
  const i=Number(button.dataset.pick),clear=button===reset
  box.querySelectorAll('[data-pick]').forEach(b=>b.setAttribute('aria-pressed',b===button))
  reset.hidden=clear
  feedback.innerHTML=clear?'':`<strong>${i===q.correct?'判断正确':'再考虑一下'}</strong>${esc(q.choices[i][1])}`
  if(clear)box.querySelector('button').focus({preventScroll:true})
 }
}
function galleryIntro(source,page){
 if(source.id==='MiniMax')return `<a class="study-action" href="#source/MiniMax/exhibits"><span><small>中文技术报告 · 51 页</small><strong>按页、图号或关键词查看 54 张原始图表</strong></span>${icon('arrow')}</a>`
 if(!page.media.length)return ''
 const pages=Boolean(page.media[0].page)
 return `<div class="media-intro"><div><b>${pages?'论文图表所在页':'原文插图与附件'}</b>
 <small>${pages?'按原版页码查看图表与脚注':'按原文顺序浏览，动图和视频点开后加载'}</small></div>
 <button class="secondary" data-exhibit="0" aria-haspopup="dialog">浏览 ${page.media.length} ${pages?'页':'件'} ${icon('arrow',15)}</button></div>`
}
function handbookView(data){
 return `<section id="handbook"><h2>DSH 中文手册</h2><p class="minor">收录版本 · 9e7a0955　选中标题，在 GitHub 打开对应版本的原文。</p>
 <div class="catalog-query">${icon('search',16)}<input type="search" aria-label="查找手册章节" placeholder="查找手册章节，例如工具执行"></div>
 <div class="manual-links">${data.map(v=>`<a href="${esc(v.url)}" target="_blank" rel="noopener noreferrer"><span>${esc(v.title)}<small>${esc(v.path)}</small></span>${icon('out',15)}</a>`).join('')}</div><small class="manual-count" role="status">共 ${data.length} 节</small></section>`
}
function readingsSwitch(s,full){
 const base=studyLink(s)
 return `<div class="reading-modes tabs"><a href="${base}" ${!full?'class="active" aria-current="page"':''}>交互讲解</a><a href="${base}/full" ${full?'class="active" aria-current="page"':''}>完整精读</a></div>`
}
function timeLens(s,view){
 return `<div class="time-lens">
 <div role="group" class="switch" aria-label="切换阅读视角">
  <button type="button" data-lens="then" aria-pressed="true">原文怎么做</button>
  <button type="button" data-lens="now" aria-pressed="false">现在怎么用</button>
 </div>
 <div aria-live="polite">
 <div data-side="then"><p class="lead">${esc(view.then)}</p></div>
 <div data-side="now" hidden><p class="lead">${esc(view.now)}</p>
 <a href="${studyLink(s)}/s9-2">回到适用条件 ${icon('arrow',14)}</a>
 <a href="#source/${view.peer}">对读 ${esc(view.peer)} ${icon('arrow',14)}</a></div>
 </div></div>`
}
function sourceHeader(s,full){
 const url=studyLink(s),group=vendors.indexOf(s.vendor),originDate=dateDisplay(s)
 const art=window.studyFeatures[s.id]?sourcePlate(s.id):''
 return `<div class="crumb row"><div><a href="#sources">核心资料索引</a>　/　<a href="#sources/${group}">${s.id==='MiniMax'?'补充阅读':esc(s.vendor)}</a>　/　${s.id}</div>${readerTools(url,s.title)}</div>
 <div class="source-head${art?' source-print':''}">
 <div class="row"><div class="label"><span>互动精读</span><strong>${s.vendor}</strong><em>${sourceKinds[s.kind]}</em>
 <span class="dated" title="${esc(s.dateNote)}">${s.dateKind} ${originDate}</span></div>${external(s)}</div>
 <h1>${esc(s.title)}</h1>
 <div class="review-line">${s.en&&s.en!==s.title?`<p class="original-title" lang="en">${esc(s.en)}</p>`:''}${reviewButton(s)}</div>
 ${s.dateNote?`<small class="date-note">${esc(s.dateNote)}</small>`:''}${art}
 </div>${window.studyFeatures[s.id]?featurePages.modes(url,full,'完整精读'):readings[s.id]?readingsSwitch(s,full):''}`
}
function dateDisplay(s,compact=false){
 if(s.id==='OAI-14')return compact?'2026.09':'2026 年 9 月'
 return compact?s.published.replaceAll('-','.'):`<time datetime="${s.published}">${publication(s)}</time>`
}
function indexReturn(s){
 const filter=history.state?.returnIndex
 if(filter&&/^#sources\/(all|[0-4])(\?[^#]*)?$/.test(filter)){
  const [url,query]=filter.split('?')
  return url+'/'+s.id+(query?'?'+esc(query):'')
 }
 return '#sources/'+vendors.indexOf(s.vendor)+'/'+s.id
}
function sectionList(s){
 const guide=vendorGuide(s), state=STUDY[s.key]
 return `<section id="connections"><h2>关联学习</h2>
 <div class="related-guide"><a href="${essayLink(guide)}">${esc(guide.title)} ${icon('arrow',16)}</a>
 ${s.domains.map(d=>`<a href="${sourceDomain(d)}">${esc(domainLabel(d))}</a>`).join('')}</div>
 ${sectionLinks(s)}</section>
 <section id="compare"><h2>同题对读</h2>
 ${sourceList(state.review.peers.slice(0,3).map(findSrc))}</section>`
}
function sourcePart(part, s, page){
 let body=part.html
 if(part.id==='s3'){
  body=body.replace(/<h3 id="s3-2">.*?<\/h3>/,m=>m+galleryIntro(s,page))
  const position=body.indexOf('<h3 id="s3-3">')
  if(position>=0){
   const split=body.indexOf('</h3>',position)+5
   body=body.slice(0,split)+`<details class="resources"><summary>查看原文引用和延伸资料</summary>${body.slice(split)}</details>`
  }
 }
 return `<section id="${part.id}" class="reading-part"><h2>${esc(part.label)}</h2><div class="prose manuscript">${body}</div></section>`
}
function sourcePage(s,page,full){
 const feature=window.studyFeatures?.[s.id]
 const special=feature||readings[s.id], deep=special&&!full?special:null
 const url=studyLink(s),back=indexReturn(s),guide=vendorGuide(s)
 const area=['OAI-01','MiniMax','OAI-12','DS-11'].includes(s.id)?'engineering':'map'
 const rows=deep?[...deep.menu]:[]
 let content=''
 if(deep&&feature){
  content=featurePages.panel(s.id)+featurePages.next(url,false)
 }else if(deep){
  content=deep.render()+`<a class="study-action" href="${url}/full"><span><small>继续读原文解析与研究回看</small><strong>完整精读 · ${esc(s.title)}</strong></span>${icon('arrow')}</a>`
 }else{
  const first=page.parts[0]
  const interactive=studyExperiments.has(s.key)
  const experiment=interactive?'experiment':special.menu[0][0]
  const explore=feature?.title||(interactive?studyExperiments.title(s.key):special.menu[0][1])
  content+=`<div class="jump-start">
   <a href="${url}/${experiment}"><small>${interactive?'动手实验':'交互讲解'}</small><b>${esc(explore)}</b> ${icon('arrow',17)}</a>
   <div><a href="${url}/s3-1">看实验依据</a><a href="${url}/s9">看今天的判断</a></div>
   </div>`
  for(const part of page.parts){
   rows.push([part.id,part.label])
   content+=sourcePart(part,s,page)
   if(part===first&&interactive){
    rows.push(['experiment','动手实验'])
    content+=`<section id="experiment"><h2>动手实验</h2>${studyExperiments.render(s.key)}</section>`
   }
   if(part.id==='s3'&&page.handbook){
    rows.push(['handbook','手册目录'])
    content+=handbookView(page.handbook)
   }
  }
  rows.push(['checkpoint','做一次判断'])
  content+=quizHTML(page.quiz,url)
 }
 rows.push(['connections','关联学习'],['compare','同题对读'])
 const menu=readMenu('本篇目录',special&&full?url+'/full':url,rows,
   `<a class="rail-review" href="${url}/s9">${icon('clock',15)}研究回看　${s.reviewed.replaceAll('-','.')}</a><a class="return-index" href="${back}">${icon('back',16)}返回资料索引</a>`)
 return `<div class="frame reader study" data-area="${area}" data-source="${s.id}">
  ${sourceHeader(s,full)}
  <div class="reading"><article>
  ${menu.mobile}
  ${deep?(feature?'':'<p class="lead">'+deep.lead+'</p>'):timeLens(s,page.perspective)}
  ${content}
  ${sectionList(s)}
  <a class="next" href="${back}">${icon('back')}返回资料索引</a>
  </article><aside class="rail">${menu.rail}${marginNote(s.id)||`<div class="margin-note"><b>厂商研究</b><a class="go" href="${essayLink(guide)}">${esc(guide.title)} ${icon('arrow',14)}</a></div>`}</aside></div></div>`
}
function guidePage(g,page){
 const url=essayLink(g),group=g.group==='厂商研究'?'vendors':g.group==='专题导读'?'guides':'synthesis'
 const sections=page.parts.map(p=>[p.id,p.label.replace(/（[^）]*）/g,'').replace(/^维度[一二三]：/,'')])
 const menu=readMenu('本文目录',url,sections)
 return `<div class="frame reader study" data-area="map">
 <div class="crumb row"><div><a href="#research">研究与导读</a>　/　<a href="#research/${group}">${g.group}</a></div>${readerTools(url,g.title)}</div>
 <div class="source-head">${issue(g.group)}<h1>${esc(g.title)}</h1>${g.reviewed?`<small>研究更新　<span class="zh-date">${publication({published:g.reviewed})}</span></small>`:''}</div>
 <div class="reading"><article>
 ${menu.mobile}<p class="lead">${esc(g.lead)}</p>
 <div class="prose manuscript">${page.intro}</div>
 ${page.parts.map(p=>`<section id="${p.id}" class="reading-part"><h2>${esc(p.label)}</h2><div class="prose manuscript">${p.html}</div></section>`).join('')}
 <a class="next" href="#research/${group}">${icon('back')}返回${g.group}</a>
 </article><aside class="rail">${menu.rail}</aside></div></div>`
}
function approvalBody(html){
 const body=document.createElement('div')
 body.innerHTML=html
 body.querySelector('h3').insertAdjacentHTML('afterend',`<figure class="experiment stats"><div class="row"><b>同样是权限提示，分母一样吗？</b></div><div class="switch"><button data-rate="0" aria-pressed="true">批准比例</button><button data-rate="1" aria-pressed="false">提示降幅</button></div><div id="stat" aria-live="polite"></div></figure>`)
 const table=body.querySelector('table')
 const scale=[...table.querySelectorAll('tbody tr')].map((tr,i)=>{
  const [level,scope,task,control]=[...tr.cells].map(cell=>cell.innerHTML)
  return `<details ${i===2?'open':''}><summary><i>0${i+1}</i>${level.split('，')[1]}${icon('plus')}</summary><dl><dt>授权范围</dt><dd>${scope}</dd><dt>案例动作</dt><dd>${task}</dd><dt>可用控制</dt><dd>${control}</dd></dl></details>`
 }).join('')
 table.closest('.data-table').insertAdjacentHTML('beforebegin','<figure class="experiment scale"><b>同一份报告，四种授权边界</b>'+scale+'</figure>')
 table.closest('.data-table').remove()
 const cards=body.querySelectorAll('blockquote')
 cards[0].insertAdjacentHTML('beforebegin','<section class="experiment lab" id="lab"><div class="row"><b>发群审批演练</b><small>本地模拟 · 不会实际发送</small></div><div id="approval" aria-live="polite"></div></section>')
 cards[0].insertAdjacentHTML('beforebegin',`<details class="resources"><summary>对照完整审批卡文案</summary>${cards[0].outerHTML}${cards[1].outerHTML}</details>`)
 cards[0].remove()
 cards[1].remove()
 body.insertAdjacentHTML('beforeend',`<div class="experiment test"><b>自测　群里有人提到「供应商也想看一份」，此时仅开启了观察模式。Agent 可以做什么？</b>
 ${['在供应商群创建待发草稿','记录建议，私下提醒负责人','把供应商加入现有收件人'].map((v,i)=>`<button data-answer="${i}">${v}</button>`).join('')}<div id="verdict" role="status"></div></div>`)
 return body.innerHTML
}
function chapterView(c,page,full=false){
 const {b,number:n,key}=c,topic=key==='1-6',base=chap(b,n),map='#'+routes[b]+'/'+n
 const feature=window.studyFeatures?.[key],isLesson=feature&&!full
 const rows=isLesson?[...feature.menu]:page.parts.map(p=>[p.id,p.label.replace(/\$O\(N\^2\)\$/g,'O(N²)').replace(/^研究项目[一二三四五六七八九] · /,'实践 · ')])
 const heading=chapterIntros[key],experimentName=topic?'发群审批演练':feature?.title||studyExperiments.title(key)
 const goTo=topic?'lab':'experiment'
 if(topic)rows.splice(3,0,['lab','发群审批演练'])
 else if(!feature)rows.unshift(['experiment','动手实验'])
 if(!isLesson)rows.push(['checkpoint','做一次判断'])
 rows.push(['evidence','关联学习与资料'])
 const menu=readMenu('本章目录',feature&&full?base+'/full':base,rows,`<a class="return-index" href="${map}">${icon('back',16)}返回学习地图</a>`)
 const refs=sources.filter(s=>s.refs.some(r=>r.book===b&&Number(r.section.split('.')[0])===n))
 const next=books[b].chapters.find(q=>q.number===n+1),prev=books[b].chapters.find(q=>q.number===n-1)
 let html=isLesson?'':page.intro+page.parts.map((p,i)=>`<h3 id="${p.id}"><span class="section-no">${n}.${i+1}</span>${esc(rowsForTitle(p.label))}</h3>${p.html}`).join('')
 if(topic)html=approvalBody(html)
 const showRefs=refs.map(s=>{
  const group=s.refs.filter(r=>r.book===b&&+r.section.split('.')[0]===n)
  const relation=group.some(r=>!r.related||r.mentioned)?'':' · 仅主题相关'
  return `<div class="chapter-ref"><a href="${studyLink(s)}"><small>${s.id}${relation}</small>${esc(s.title)}</a><div>${group.map(r=>`<a href="${base}/sec-${r.section.replace('.','-')}" title="${esc(r.title)}">${r.related?'≈':''}${r.section}</a>`).join('')}</div>${external(s)}</div>`
 }).join('')
 return `<div class="reader practice" data-area="${routes[b]}">
  <div class="frame crumb row"><div><a href="#map">学习地图</a>　/　<a href="#${routes[b]}/atlas">${areas[b]}</a>　/　${num(n)}</div>${readerTools(base,c.title)}</div>
  <section id="sec-${n}" class="masthead"><div class="chapterhero frame">
   <div>${issue(areas[b]+' · '+(n?'第 '+String(n).padStart(2,'0')+' 章':'导言'))}
    <h1>${heading[0].map(esc).join('<br>')}</h1>
    <p class="masthead-en" lang="en">${esc(heading[1])}</p>
    <p class="masthead-lead">${esc(heading[2])}</p>
    <div class="metaline"><a href="${base}/${goTo}">${topic?'直接体验审批演练':'动手试试 · '+esc(experimentName)} ${icon('arrow',16)}</a></div>
   </div>
   <div class="print chapter-ink" role="img" aria-label="${esc(heading[3])}">${topic?featureArt():chapterPlate(key)}</div>
  </div></section>
  ${feature?'<div class="frame">'+featurePages.modes(base,full,'完整章节')+'</div>':''}
  <div class="reading frame"><article>
   ${menu.mobile}
   ${topic||feature?'':`<section id="experiment">${studyExperiments.render(key)}</section>`}
   ${isLesson?featurePages.panel(key)+featurePages.next(base,true):
    `<div class="prose manuscript chapter-text">${html}</div>`+quizHTML(page.quiz,base)}
   <section id="evidence"><h2>关联学习</h2><div class="branch-links">${relatedTo(b,n).map(connection).join('')}</div>
    ${refs.length?`<h3>本章资料 · ${refs.length}</h3>${showRefs}`:''}
   </section>
   <div class="chapter-end">
    ${prev?`<a href="${chap(b,n-1)}">${icon('back',16)} 上一章</a>`:''}
    <a href="${map}">学习地图</a>
    ${next?`<a href="${chap(b,n+1)}">下一章 ${icon('arrow',16)}<span>${esc(b?next.title:themes[n+1][0])}</span></a>`:''}
   </div>
  </article>
  <aside class="rail">${menu.rail}${topic?marginNote('topic'):''}</aside></div>
 </div>`
}
function rowsForTitle(s){return s.replace(/\$O\(N\^2\)\$/g,'O(N²)').replaceAll('**','').replaceAll('`','')}
