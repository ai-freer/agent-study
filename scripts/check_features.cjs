// Verify each authored lesson in isolation as well as the current edition metadata.
// Site-wide integration checks are in check_site.cjs. Neither test assigns scores.
'use strict'
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const {JSDOM,VirtualConsole}=require('jsdom')
const {execFileSync}=require('node:child_process')
const root=path.resolve(__dirname,'..')
const read=file=>fs.readFileSync(path.join(root,file),'utf8')
const edition=['0-1','1-4','2-7','Anth-06','OAI-12','DS-11']
const deferred=JSON.parse(read('site/feature-ids.json'))
// The original four readers still own their routes, styles and test harness.
const classics={
 '1-6':['classics/1-6.js','classics/1-6.css'],
 'Anth-01':['source.js','classics/Anth-01.js','classics/Anth-01.css'],
 'OAI-01':['codex-loop.js','codex-loop.css','loop-cost.js','loop-cost.css'],
 MiniMax:['minimax.js','minimax.css','mm-catalog.js','mm-quality.js','mm-quality.css','mm-attention.js','mm-attention.css']
}
const roster=[...edition,...deferred,...Object.keys(classics)]
const selected=process.argv.length>2?process.argv.slice(2):roster
const data=JSON.parse(read('quality/ledger.json'))
const page=id=>JSON.parse(read('site/library/'+id+'.js').replace(/^window\.STUDY\["[\w-]+"\]=/,'').trim().slice(0,-1))
const version=body=>createHash('sha256').update(body).digest('hex').slice(0,12)

function metadata(){
 assert.deepEqual(Object.keys(data).filter(k=>data[k].batch===1),edition)
 assert.equal(Object.keys(data).length,97)
 assert.deepEqual([...roster].sort(),Object.keys(data).sort(),'one test entry for every reading page')
 for(const id of selected)assert(roster.includes(id),'unknown article '+id)
 const ctx={window:{}}
 vm.runInNewContext(read('site/content.js'),ctx)
 assert.deepEqual(Object.keys(ctx.window.LIB.features),deferred)
 for(const [k,v] of Object.entries(data)){
  const current=ctx.window.LIB.versions[k]
  if(v.state!=='待复核')assert.equal(v.version,current,k+' changed source needs review')
  assert.equal(current,version(read('site/library/'+k+'.js')),k+' stale built text')
 }
 for(const app of ['index','preview-a']){
  const tags=read('site/'+app+'.html')
  for(const [,src,v] of tags.matchAll(/(?:src|href)="([a-zA-Z0-9./_-]+\.(?:js|css))(?:\?v=([a-f0-9]+))?"/g)){
   assert.equal(version(read('site/'+src)),v,app+' stale fingerprint for '+src)
  }
  for(const [id,files] of Object.entries(classics))for(const name of files){
   assert.equal(tags.split('"'+name+'?v=').length,2,id+' missing or duplicate '+name+' in '+app)
   assert(data[id].files.includes('site/'+name),id+' untracked file '+name)
  }
  for(const k of selected.filter(id=>!Object.hasOwn(classics,id)))for(const type of ['js','css']){
   const lazy=deferred.includes(k)
   assert.equal(tags.split('features/'+k+'.'+type+'?v=').length,lazy?1:2,k+' missing or duplicate inclusion in '+app)
   if(lazy)assert.equal(ctx.window.LIB.features[k][type],version(read('site/features/'+k+'.'+type)),k+' stale '+type)
  }
 }
 const ch1=page('0-1').parts.find(p=>p.id==='sec-1-4').html
 for(const term of ['0.18×','0.658','1.08 倍','3.84 倍','读缓存量','605 万','不能套在总费用上'])assert(ch1.includes(term),term)
 assert(!ch1.includes('绝不配置 Bash'))
 const ch4=page('1-4').parts.find(p=>p.id==='sec-4-3').html
 for(const term of ['09:50:23','2 小时 32 分 19 秒','2 小时 44 分 07 秒'])assert(ch4.includes(term),term)
 const acceptance=page('2-7').parts.find(p=>p.id==='sec-7-2').html
 assert.match(acceptance,/目标是原页面 3081，替代实例 3334 返回 HTTP 200 不能证明原页面已更新/)
 assert(!acceptance.includes('3081 类替代实例'))
 const cache=page('0-2').parts.map(p=>p.html).join('')
 for(const term of ['由 OpenAI 保留解密密钥','容易失去缓存命中','Terminal-Bench v2.1','改动较轻的压缩方法之一'])assert(cache.includes(term),term)
 const context=page('Anth-03').parts.map(p=>p.html).join('')
 assert(context.includes('改动较轻的压缩方法之一')&&!context.includes('最安全、最轻量'))
 assert(context.includes('常回传 1,000–2,000')&&!/最轻安全形态|严格约束仅回传|第一杠杆（最低风险）/.test(context))
 assert(context.includes('413 份记忆文件，拿到 1 枚徽章')&&context.includes('连续 17 步')&&!context.includes('文件零推进'))
 assert(!cache.includes('每轮触发全盘 Cache Miss'))
}

function nativePicker(){
 const dom=new JSDOM('<main></main>',{runScripts:'outside-only',pretendToBeVisual:true})
 const ctx=dom.getInternalVMContext(),d=dom.window.document,root=d.querySelector('main')
 const ui=vm.runInContext(read('site/features.js')+'\nfeaturePages',ctx)
 const bill=(n,last='乙')=>`<p>第 ${n} 轮</p><section data-round="${n}"><label>范围<select data-slot="limit">${['甲',last].map((x,i)=>`<option${i===n?' selected':''}>${x}</option>`).join('')}</select></label>${n?'<b>需复核</b>':''}</section><span>${n+1}</span>`
 root.innerHTML=bill(0)
 const picker=root.querySelector('select')
 let blurs=0
 picker.addEventListener('blur',()=>blurs++)
 picker.focus()
 for(const index of [1,0,1]){
  picker.selectedIndex=index
  ui.redraw(root,bill(index))
  assert.equal(picker,d.activeElement)
  assert.equal(picker,root.querySelector('select'))
  assert.equal(picker.selectedIndex,index)
  const expected=root.cloneNode(false)
  expected.innerHTML=bill(index)
  assert(root.isEqualNode(expected),'stale ancestor, option or sibling')
 }
 assert.equal(blurs,0)
 // A different menu or a removed selector must not reuse the original choice.
 ui.redraw(root,bill(1,'丙'))
 const updated=root.querySelector('select')
 assert(!picker.isConnected)
 assert.equal(updated.value,'丙')
 updated.focus()
 ui.redraw(root,'<p>窗口已关闭</p>')
 assert(!updated.isConnected)
 assert.equal(root.textContent,'窗口已关闭')
 dom.window.close()
}

function dashboard(){
 const messages=[],log=new VirtualConsole().on('jsdomError',e=>messages.push(e.message))
 const dom=new JSDOM(read('quality/index.html'),{url:'https://localhost/quality/',runScripts:'dangerously',virtualConsole:log})
 const {document:d,Event}=dom.window
 const get=s=>d.querySelector(s)
 const rows=()=>[...d.querySelectorAll('#list .review-row:not(.head)')]
 const set=(sel,value)=>{const item=get(sel);item.value=value;item.dispatchEvent(new Event(item.type==='search'?'input':'change'))}
 assert.equal(rows().length,97)
 for(const node of d.querySelectorAll('#totals span[data-state]')){
  assert.equal(Number(node.querySelector('b').textContent),Object.values(data).filter(v=>v.state===node.dataset.state).length)
 }
 assert.equal([...d.querySelectorAll('#totals span[data-state] b')].reduce((n,b)=>n+Number(b.textContent),0),97)
 const visible=new Set()
 for(const row of rows()){
  const a=row.querySelector('a')
  assert(a.hash)
  const trigger=row.querySelector('button')
  const id=trigger.getAttribute('aria-controls').replace(/^review-/,'')
  const item=data[id]
  assert(item&&!visible.has(id),id+' missing or duplicate review')
  visible.add(id)
  trigger.click()
  const record=d.getElementById(trigger.getAttribute('aria-controls'))
  assert(!record.hidden&&record.textContent.includes('独立复核'))
  assert(record.textContent.includes(item.version))
  if(item.firstReview){
   assert(record.textContent.includes('初评 '+item.firstReview.scores.reduce((n,v)=>n+v,0)+'/14'))
   assert.equal(record.textContent.includes('否决原因'),item.firstReview.veto.some(Boolean))
  }
  if(item.state==='内部通过'){
   assert(record.textContent.includes('复评 14/14'))
   assert(record.textContent.includes(item.revision)&&record.textContent.includes(item.blindReader))
   assert(trigger.getAttribute('aria-expanded')==='true')
  }
  if(item.changeReview){
   const delta=item.changeReview
   if(delta.report!==item.blindReview?.report)assert(row.textContent.includes('AGY 改动复审 · '+delta.decision))
   assert.equal(row.textContent.includes('原内审 '),item.batch===1&&!!item.scores)
   assert(record.textContent.includes('改前版本 '+delta.from))
   assert(record.textContent.includes('整页内审 '+item.verified))
   assert(record.textContent.includes(delta.decision+'　'+delta.date))
   assert(record.textContent.includes(delta.scope)&&record.textContent.includes(delta.from))
   assert(record.querySelector('a[href="'+delta.report+'"]'))
  }
  if(item.blindReview){
   const vote=item.blindReview
   const label=vote.revision!==item.revision?'上一版盲审':item.changeReview?.report===vote.report?'AGY 整页复审':'AGY 盲审'
   assert(row.textContent.includes(label+' · '+vote.decision))
   assert(record.textContent.includes('送审版本 '+vote.revision)&&record.textContent.includes(vote.note))
   assert.equal(record.querySelectorAll('a[href="'+vote.report+'"]').length,1)
  }
  for(const link of record.querySelectorAll('a'))assert(fs.existsSync(path.resolve(root,'quality',link.getAttribute('href'))),link.href)
  trigger.click()
  assert(record.hidden)
 }
 for(const [filter,n] of [['template',7],['issue',57],['split',16],['strong',7],['',97]]){
  set('#opinion',filter);assert.equal(rows().length,n,filter)
 }
 get('#pilot').click()
 assert.equal(rows().length,6)
 assert(rows().every(row=>edition.some(id=>row.querySelector('button').getAttribute('aria-controls')==='review-'+id)))
 set('#q','1-4')
 assert.equal(rows().length,1)
 set('#q','不存在的资料与章节')
 assert.equal(rows().length,0)
 get('#clear').click()
 for(const b of JSON.parse(read('quality/batches.json'))){
  set('#batch',String(b.batch))
  assert.deepEqual(rows().map(x=>x.querySelector('button').getAttribute('aria-controls').slice(7)).sort(),b.ids.slice().sort())
 }
 get('#clear').click()
 for(const state of new Set(Object.values(data).map(row=>row.state))){
   set('#state',state)
   assert.equal(rows().length,Object.values(data).filter(row=>row.state===state).length)
 }
 get('#clear').click()
 set('#area','产品专题')
 assert.equal(rows().length,11)
 get('#clear').click()
 assert.equal(rows().length,97)
 assert.deepEqual(messages,[])
 dom.window.close()
}
metadata()
nativePicker()
dashboard()
for(const k of selected){
 const original=Object.hasOwn(classics,k)
 const test=path.join(__dirname,original?'classics':'features',k+'.cjs')
 const invoke=args=>execFileSync(process.execPath,args,{cwd:root,stdio:'inherit'})
 for(const src of original?classics[k].filter(f=>f.endsWith('.js')):['features/'+k+'.js'])invoke(['--check','site/'+src])
 invoke([test])
}
console.log('Feature tests, reading references, fingerprints and 97-row quality table passed.',selected.join(' '))
