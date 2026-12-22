// End-to-end DOM unit tests. No network or browser. Set NODE_PATH to a local
// jsdom 25+ installation; the readers themselves require no dependencies.
'use strict'
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const assert=require('node:assert/strict')
const {JSDOM}=require('jsdom')
const site=path.join(__dirname,'..','site')
const read=name=>fs.readFileSync(path.join(site,name),'utf8')
const html=read('index.html')
const dom=new JSDOM(html,{url:'https://localhost/#home',runScripts:'outside-only',pretendToBeVisual:true})
const {window:w}=dom,d=w.document,ctx=dom.getInternalVMContext()
const one=s=>d.querySelector(s),all=s=>[...d.querySelectorAll(s)]
const app=one('#app')
let errors=[]
w.addEventListener('error',e=>errors.push(e.message))
w.scrollTo=()=>{}
w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}})
w.ResizeObserver=class{observe(){}disconnect(){}unobserve(){}}
w.HTMLElement.prototype.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{}
w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
w.HTMLDialogElement.prototype.close=function(){if(!this.open)return;this.open=false;this.dispatchEvent(new w.Event('close'))}
const execute=name=>vm.runInContext(read(name),ctx,{filename:name})
for(const tag of d.querySelectorAll('link[href]'))assert(fs.existsSync(path.join(site,tag.getAttribute('href').split('?')[0])))
for(const tag of d.querySelectorAll('script[src]'))execute(tag.getAttribute('src').split('?')[0])
for(const file of fs.readdirSync(path.join(site,'library')).filter(f=>f.endsWith('.js')))execute('library/'+file)
const extra=Object.keys(w.LIB.features||{})
const requested=new Map()
const append=d.head.append.bind(d.head)
d.head.append=(...nodes)=>{
 append(...nodes)
 for(const node of nodes){
  const src=node.getAttribute?.('src')||node.getAttribute?.('href')||''
  if(!src.startsWith('features/'))continue
  const [file,version]=src.split('?v=')
  assert.equal(require('node:crypto').createHash('sha256').update(read(file)).digest('hex').slice(0,12),version,file)
  requested.set(file,(requested.get(file)||0)+1)
  queueMicrotask(()=>{
   if(file.endsWith('.js'))execute(file)
   node.onload()
  })
 }
}

const seen=new Map(),links=new Map(),plates=new Set()
const stats={articles:0,chapters:0,authored:0,studies:0,quizzes:0,experiments:0,diagrams:0,tables:0,media:0}
const getPage=hash=>w.routeTarget(...hash.slice(1).split('?')[0].split('/'))
const check=(ok,msg)=>{if(!ok)errors.push(msg)}
function inspect(hash){
 const key=getPage(hash).key
 const ids=all('[id]').map(x=>x.id)
 check(ids.length===new Set(ids).size,hash+' duplicate IDs '+ids.filter((v,i)=>ids.indexOf(v)!==i).slice(0,12))
 seen.set(key,new Set(ids))
 check(!app.innerHTML.replace(/<code>[\s\S]*?<\/code>/g,'').match(/NaN|undefined|\[object Object\]/),hash+' invalid display value')
 check(!app.querySelector('script,iframe,[onerror]'),hash+' unsafe markup')
 for(const a of all('a[href]')){
  const href=a.getAttribute('href')
  if(href.startsWith('#')){if(!links.has(href))links.set(href,hash)}
  else if(/^local-(?:figures\/mm-[a-z0-9-]+\.png|media\/[\w-]+\/[\w-]+\.(?:webp|png|jpe?g))$/i.test(href)){
   const file=path.join(site,href)
   check(a.target==='_blank'&&a.rel.includes('noopener')&&fs.existsSync(file)&&fs.statSync(file).isFile()
     &&a.closest('figure')?.querySelector('img')?.getAttribute('src')===href,hash+' invalid local enlargement '+href)
  }
  else check(/^https?:\/\//.test(href)&&a.target==='_blank'&&a.rel.includes('noopener'),hash+' unexpected external link '+href)
 }
}
async function go(hash){
 w.history.replaceState({},'',hash)
 await w.route()
 check(one('h1')?.textContent,hash+' missing h1')
 inspect(hash)
}
function act(box){
 const first=box.querySelector('[data-xl-choice][aria-pressed="false"],[data-xl-input]')
 const state=()=>box.querySelector('.xl-readout').textContent+box.querySelector('.xl-picture').innerHTML+box.querySelector('.xl-why').textContent
 const base=state()
 assert(first,box.dataset.xlab)
 if(first.type==='range'){
  first.value=first.value===first.min?first.max:first.min
  first.dispatchEvent(new w.Event('input',{bubbles:true}))
 }else first.click()
 check(state()!==base,box.dataset.xlab+' first control did not update the lesson')
 box.querySelector('[data-xl-reset]').click()
 check(state()===base,box.dataset.xlab+' reset did not restore output')
 stats.experiments++
}
function interaction(key){
 const lesson=one('.xlab')
 if(lesson){
  assert.equal(lesson.dataset.xlab,key)
  act(lesson)
 }else assert(['1-6','Anth-01','OAI-01','MiniMax'].includes(key)||w.studyFeatures[key],'No experiment '+key)
 const q=w.STUDY[key].quiz
 assert(q,'Missing checkpoint '+key)
 const buttons=all('.quiz-choices [data-pick]')
 assert.equal(buttons.length,3,key)
 buttons.forEach((b,n)=>{
  b.click()
  check(one('.quiz-check').textContent.includes(q.choices[n][1]),key+' feedback '+n)
 })
 one('[data-clear-pick]').click()
 assert.equal(one('.quiz-check').textContent,'')
 assert(d.getElementById(q.anchor),'Missing quiz target '+key)
 stats.quizzes++
}
// Take a meaningful detour into the full reading. Reusing the outer feature
// element alone does not prove the control and the evidence survived.
function exerciseReturn(k){
 const actions={
  '0-1':[['[data-seat="lead"]'],'.orc-total',/0\.688.*列入复测/s],
  '1-4':[['[data-rt="leave"]','[data-rt="find"]','[data-rt="merge"]'],'[data-rt-tally]',/1\/4.*查导出/s],
  '2-7':[['[data-lj="test"]','[data-lj-fold="binding"] summary'],'details[open] [data-lj-verdict]',/三份改件都被拦下/],
  'Anth-06':[['[data-at-fold="protocol"] summary','[data-at="jump"]','[data-at="timeout"]','[data-at="forward"]'],'[data-at-fold="protocol"][open]',/toolu_C.*超时.*toolu_C_retry.*待回/s],
  'OAI-12':[['.cl12-evidence summary','[data-cloud-step="5"]'],'.cl12-evidence[open]',/第 05 联.*分母/s],
  'DS-11':[['[data-d11="read-shift"]','[data-d11="trial-open"]','[data-d11="wait-0"]'],'[data-d11-forecast]',/停机标记仍在.*名单同步失败/s]
 }
 if(!actions[k]){
  const host=one('.feature')
  const snapshot=()=>[host.innerHTML,...[...host.querySelectorAll('input,select,textarea,details')].map(n=>[n.value,n.checked,n.open])]
  const before=snapshot()
  const trace=path.join(__dirname,'../quality/paths',k+'.json')
  if(fs.existsSync(trace)){
   for(const step of JSON.parse(fs.readFileSync(trace,'utf8'))){
    const node=host.querySelector(typeof step==='string'?step:step[0])
    assert(node,k+' missing saved path control '+JSON.stringify(step))
    if(typeof step==='string')node.click()
    else{
     if(['radio','checkbox'].includes(node.type))node.checked=!!step[1]
     else node.value=String(step[1])
     for(const name of ['input','change'])node.dispatchEvent(new w.Event(name,{bubbles:true}))
    }
    if(host.innerHTML!==before[0])break
   }
   assert.notDeepEqual(snapshot(),before,k+' path did not edit the page')
  }else{
   const first=host.querySelector('button:not(:disabled):not(.ft-reset),summary,input[type=checkbox]:not(:disabled)')
   if(first)first.click()
  }
  const after=snapshot()
  return ()=>assert.deepEqual(snapshot(),after,k+' interaction changed during full-text detour')
 }
 const [steps,selector,expected]=actions[k]
 for(const control of steps)one(control).click()
 function read(){
  const content=one(selector)?.textContent
  assert.match(content,expected,k+' current decision')
  return content
 }
 const before=read()
 return ()=>assert.equal(read(),before,k+' decision changed during full-text detour')
}
async function checkFeature(k,url){
 const feature=w.studyFeatures[k]
 const host=one('.feature')
 assert.equal(host?.dataset.feature,k,'Wrong reading '+url)
 assert.equal(all('.feature').length,1)
 assert.equal(all('.xlab').length,0,'Obsolete lab still rendered on '+url)
 assert.equal(one('.reading-modes [aria-current]').hash,url)
 assert.equal(one('.reading-modes .sel-back')?.hash,'#selection')
 assert.equal(feature.menu[0][0],'experiment')
 assert.equal(all('.feature > section').length,feature.menu.length,k+' incomplete directory')
 if(k==='Anth-06'){
  for(const index of [1,2,3]){
   const button=host.querySelector('[data-exhibit="'+index+'"]')
   button.click()
   const asset=w.STUDY[k].media[index]
   const dlg=one('dialog.viewer[open]')
   assert(dlg&&dlg.querySelector('img').src.endsWith('/'+asset.file),asset.file)
   const text=dlg.querySelector('.media-caption').textContent
   assert(!text.endsWith('…'),k+' incomplete figure caption')
   if(index===2)for(const number of ['77,200','8,700','191,300','95.65%'])assert(text.includes(number))
   dlg.querySelector('[data-zoom]').click()
   assert(dlg.querySelector('.media-view.zoomed'))
   dlg.querySelector('[data-dismiss]').click()
   assert(!dlg.open)
  }
 }
 for(const [id,title] of feature.menu){
  const section=d.getElementById(id)
  assert(section&&host.contains(section)&&title.trim(),k+' missing section '+id)
  const link=one('.rail a[data-jump="'+id+'"]')
  assert.equal(link.hash,url+'/'+id,k)
  assert.equal(getPage(link.hash).key,getPage(url).key,k+' incorrect mode')
 }
 await go(url+'/experiment')
 assert.equal(one('.feature'),host)
 const checkReturn=exerciseReturn(k)
 await go(url+'/full')
 assert.equal(one('.feature'),null)
 assert.equal(one('.reading-modes [aria-current]').hash,url+'/full')
 assert(one('#checkpoint'))
 if(k==='2-7'){
  const deployment=all('article tr').find(tr=>tr.textContent.includes('15. 变更部署或验收脚本'))
  assert.match(deployment?.textContent,/目标是原页面 3081，替代实例 3334/)
 }
 assert.equal(all('.xlab').length,0,k+' stale experiment in full text')
 for(const a of all('.rail .contents [data-jump]')){
  const target=getPage(a.hash)
  assert.equal(target.full,true,k+' full reading switched modes at '+a.hash)
  assert(d.getElementById(target.jump),k+' missing full target '+a.hash)
 }
 const anchor=w.STUDY[k].parts[0].id
 await go(url+'/'+anchor)
 assert(d.getElementById(anchor),'Missing full text '+anchor)
 await go(url)
 if(!feature.disposeOnLeave){
  assert.equal(one('.feature'),host,k+' state lost on return')
  checkReturn()
 }
 await go(url+'/full')
}
function verifyTables(){
 stats.tables+=all('.data-table table').length
 const chosen=one('.table-bar button')
 if(chosen){
  chosen.click()
  assert(one('dialog[open] .compare-cells'),'Row comparison missing')
  const input=one('[data-right]')
  input.selectedIndex=1
  input.dispatchEvent(new w.Event('change',{bubbles:true}))
  assert(one('.compare-cells.paired'))
  one('dialog[open] [data-dismiss]').click()
 }
}
async function main(){
 const lib=w.LIB
 assert.equal(lib.sources.length,68)
 assert.equal(lib.books.reduce((n,b)=>n+b.chapters.length,0),29)
 assert.equal(lib.guides.length,12)
 await go('#home')
 assert(one('.action-plate svg'))
 assert(!one('.proof-toolbar'))
 assert.equal(all('.action-index a').length,3)
 for(const key of ['map','product','engineering']){
  await go('#'+key+'/atlas')
  for(const branch of all('.entry .branch')){branch.click();assert.equal(branch.getAttribute('aria-expanded'),'true')}
 }
 for(const hash of ['#research','#research/path-2','#research/path-3','#research/path-4','#research/synthesis','#research/vendors','#research/guides'])await go(hash)
 await go('#selection')
 assert.equal(one('nav a[aria-current]'),null,'Shared selection should not appear inside one vendor or topic')
 assert.equal(all('.sel-story').length,6)
 assert.equal(all('.sel-art > svg[viewBox]').length,6)
 const selection=all('.sel-story').map(el=>getPage(el.hash).data)
 assert.deepEqual(selection,['0-1','1-4','2-7','Anth-06','OAI-12','DS-11'])
 await go('#practice')
 assert.equal(all('.practice-item').length,97)
 assert.equal(requested.size,0,'catalog browsing should not load lesson assets')
 for(const [key,lesson] of Object.entries(w.studyFeatures)){
  assert(selection.includes(key)||extra.includes(key))
  const entry=all('.practice-item a:first-child').find(a=>getPage(a.hash).data===key)
  assert.equal(entry.textContent.trim(),lesson.title)
  assert.equal(getPage(entry.hash).jump,'experiment')
 }
 await go('#sources')
 assert.equal(all('.catalog-result .source-row').length,68)
 const filter=one('[name=domain]')
 for(let i=1;i<=9;i++){
  filter.value='D'+i
  filter.dispatchEvent(new w.Event('input',{bubbles:true}))
  assert.equal(all('.catalog-result .source-row').length,lib.sources.filter(s=>s.domains.includes('D'+i)).length)
 }
 for(let i=0;i<5;i++){
  await go('#sources/'+i)
  assert.equal(all('.catalog-result .source-row').length,[26,14,8,19,1][i])
 }
 for(const entry of lib.sources){
  const k=entry.key
  const url='#source/'+k
  await go(url)
  assert.equal(one('.source-head .ext').getAttribute('href'),entry.url)
  one('[data-review]').click()
  assert(one('#updates[open] .review-title'),k)
  one('#updates button').click()
  if(['Anth-01','OAI-01','MiniMax'].includes(k)){
   stats.authored++
   assert(one('.reading-modes a[href$="/full"]'))
   assert(one('.caseboard,.cx-board,.mm-board,.cx-player,.cx-lab,#loop'),'Missing primary interactive '+k)
   await go(url+'/full')
  }
  if(k==='DS-19'){
   const shelf=one('[data-w19-fold="manual"]')
   assert(shelf&&one('.reader-index'),'Handbook search must not interrupt the reading toolbar')
   shelf.open=true
   const search=shelf.querySelector('#handbook input')
   assert.equal(shelf.querySelectorAll('.manual-links a').length,133)
   const find=q=>{search.value=q;search.dispatchEvent(new w.Event('input',{bubbles:true}))}
   find('没有此章节的代号-9027')
   assert.equal(shelf.querySelectorAll('a:not([hidden])').length,0)
   find('会话')
   const n=shelf.querySelectorAll('a:not([hidden])').length
   assert(n>0&&n<133)
   await go(url+'/full')
   assert.equal(one('#handbook input').value,'')
   await go(url)
   assert.equal(one('#handbook input').value,'会话')
   assert(one('[data-w19-fold="manual"]').open)
   assert.equal(one('.manual-count').textContent,'共 '+n+' 节')
   find('')
   shelf.open=false
  }
  if(w.studyFeatures[k])await checkFeature(k,url)
  stats.articles++
  const lens=w.STUDY[k].perspective
  assert(lens&&lens.now&&lens.then)
  one('[data-lens=now]').click()
  assert.equal(one('[data-side=now]').hidden,false)
  assert.equal(one('[data-side=now] p').textContent,lens.now)
  assert(one('[data-side=now] a[href="#source/'+lens.peer+'"]'))
  one('[data-lens=then]').click()
  assert.equal(one('[data-side=then]').hidden,false)
  assert(one('#s8 details'),k+' missing hidden answer')
  assert(one('figure.dg'),k+' has no figures')
  for(const a of ['s1','s2','s3','s3-1','s3-2','s3-3','s4','s5','s6','s8','s9','s9-1','s9-2','s9-3','s9-4']){
   check(d.getElementById(a),k+' missing '+a)
  }
  interaction(k)
  verifyTables()
  for(const m of w.STUDY[k].media){
   assert(fs.existsSync(path.join(site,'local-media',k,m.file)),m.file)
   stats.media++
  }
  if(w.STUDY[k].media.length){
   const btn=one('.media-intro button')
   assert(btn,k+' has no media shelf')
   btn.click()
   assert(one('.viewer[open] .media-view img,.viewer[open] .media-view video'))
   one('.viewer [data-next]').click()
   one('.viewer [data-dismiss]').click()
  }
  if(k==='DS-19')assert.equal(all('.manual-links a').length,133)
  if(k==='OAI-08'){
   const items=all('#s2-4 + ol > li')
   assert.equal(items.length,6,'OAI-08 should preserve all six optimizations')
   assert(items[2].querySelector('pre code').textContent.includes('allowed_tools'))
   assert(items[5].querySelector('pre code').textContent.includes('context_management'))
   assert(items[3].textContent.includes('prompt_cache_key'))
  }
  stats.diagrams+=all('.dg').length
 }
 for(const [b,book] of lib.books.entries())for(const c of book.chapters){
  const hash=b===1&&c.number===6?'#topic':'#learn/'+b+'/'+c.number
  await go(hash)
  stats.chapters++
  assert(one('.chapter-ink svg'),c.key)
  if(w.studyFeatures[c.key])await checkFeature(c.key,hash)
  const art=one('.chapter-ink').innerHTML.replace(/([a-z]+)-?\d+-/g,'$1-')
  plates.add(art)
  for(const [anchor] of c.sections)assert(d.getElementById(anchor),hash+'/'+anchor)
  if(c.key==='1-6'){
   assert(one('#lab #approval'))
   one('[data-choice=group]').click()
   one('[data-choice=image]').click()
   one('[data-step=review]').click()
   assert(one('#change'))
  }
  interaction(c.key)
  verifyTables()
 }
 for(const guide of lib.guides){
  await go('#essay/'+guide.key)
  stats.studies++
  stats.diagrams+=all('.dg').length
  verifyTables()
  if(guide.key==='launch')assert.equal(all('.accept-row input').length,24)
 }
 for(const [href,from] of links){
  const {key,jump}=getPage(href)
  if(key==='library'||key.startsWith('research-'))continue
  check(seen.has(key)&&!(key==='home'&&href!=='#home'),from+' bad route '+href+' -> '+key)
  if(jump)check(seen.get(key)?.has(jump),from+' unknown anchor '+href)
 }
 await go('#home')
 one('#search').click()
 const query=one('.query input')
 for(const term of ['OAI-08','没有足够的窗口','KV','合同','小测试','排版','准确率','3.2.1']){
  query.value=term;query.dispatchEvent(new w.Event('input',{bubbles:true}))
  check(term==='小测试'||one('.results a'),'No results for '+term)
  for(const a of all('.results a')){
   const {key,jump}=getPage(a.hash)
   check(seen.has(key)&&(!jump||seen.get(key).has(jump)),term+' search target '+a.hash)
  }
 }
 for(const [term,target] of [
  ['两地直播','#learn/0/1/flow-studio'],['夜展','#learn/1/4/rt-stage'],
  ['两张入场券','#learn/2/7/launch-transfer'],['Anth-06 字幕组','#source/Anth-06/tools-screen'],
  ['OAI-12 匿名评审','#source/OAI-12/cloud-review'],['DS-11 影像馆','#source/DS-11/ds-eleven-duty']
 ]){
  query.value=term;query.dispatchEvent(new w.Event('input',{bubbles:true}))
  const hit=all('.results a').find(a=>a.hash===target)
  assert(hit&&hit.querySelector('mark'),term+' expected a direct reading link to '+target)
 }
 // Bilingual concept expansion and weighted ranking checks.
 {
  const top=term=>{query.value=term;query.dispatchEvent(new w.Event('input',{bubbles:true}));return all('.results a')}
  const loopHits=top('agent loop')
  assert(loopHits.slice(0,3).some(a=>a.textContent.includes('Agent 循环')),'agent loop should surface Agent 循环 in top 3')
  assert(one('.results [role=status]').textContent.includes('同时查找'),'agent loop status should note concept expansion')
  assert(top('prompt caching').slice(0,5).some(a=>a.textContent.includes('缓存')),'prompt caching should surface 缓存 in top 5')
  assert(top('permission').slice(0,5).some(a=>a.hash==='#topic'||/(授权|权限)/.test(a.textContent)),'permission should surface #topic or 授权/权限 in top 5')
  assert(top('evals').slice(0,5).some(a=>a.textContent.includes('评测')),'evals should surface 评测 in top 5')
  assert(top('OAI-08')[0]?.hash.startsWith('#source/OAI-08'),'OAI-08 should rank #source/OAI-08 first')
  assert(top('上下文压缩').length>0,'上下文压缩 should return results')
 }
 one('#close').click()
 const {archiveDiagrams,diagramEdits}=w.LIB.stats
 assert.equal(archiveDiagrams,147)
 assert.equal(stats.diagrams,archiveDiagrams+Object.values(diagramEdits).reduce((n,[a,b])=>n+b-a,0))
 assert.equal(stats.diagrams,w.LIB.stats.diagrams)
 assert.equal(stats.quizzes,97)
 stats.features=Object.keys(w.studyFeatures).length
 assert.equal(stats.features,6+extra.length)
 for(const k of extra){
  for(const ext of ['css','js'])assert.equal(requested.get('features/'+k+'.'+ext),1,k+' asset count')
  assert.equal(w.LIB.features[k].title,w.studyFeatures[k].title)
  assert.deepEqual(w.LIB.features[k].menu,w.studyFeatures[k].menu)
 }
 assert.equal(stats.experiments+stats.features,93)
 const archive=JSON.parse(read('local-media/index.json'))
 const edition=JSON.parse(read('article-edits.json'))
 const allFiles=Object.values(archive).reduce((n,rows)=>n+rows.length,0)
 assert.equal(allFiles,230)
 let shown=0
 for(const [key,rows] of Object.entries(archive)){
   const files=edition[key]?.figures??rows.map(r=>r.file)
   assert.deepEqual(Array.from(w.STUDY[key].media,r=>r.file),files,key+' reading gallery order')
   assert.equal(rows.filter(r=>files.includes(r.file)).length,files.length,key+' archive mapping')
   shown+=files.length
 }
 assert.equal(stats.media,shown)
 assert.equal(plates.size,29)
 console.log(stats,links.size,'unique internal links,',plates.size,'distinct chapter plates')
 if(errors.length){console.error(errors.length,'observations',errors.slice(0,45));process.exitCode=1}
 else console.log('Offline pages, interactive controls, search targets and links OK')
}
main().catch(e=>{console.error(w.location.hash,e);process.exitCode=1}).finally(()=>w.close())
