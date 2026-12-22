'use strict'
const fs = require('node:fs')
const path = require('node:path')
const {host,document,one,all,click,change,assert,inspect,close}=require('./harness.cjs')('OAI-04')
const n=k=>one('#o4-'+k)
const words=k=>n(k).textContent.replace(/\s+/g,' ').trim()
const has=(k,re)=>assert.match(words(k),re,k+' · '+words(k))
const lacks=(k,re)=>assert.doesNotMatch(words(k),re)
const hidden=k=>!!n(k).closest('[hidden]')
const set=(k,v)=>{
  const el=n(k)
  assert(!hidden(k)&&!el.disabled,'unavailable '+k)
  el.focus()
  change(el,v)
  assert.equal(n(k),el,'control replaced '+k)
  assert.equal(document.activeElement,el,'selection moved focus '+k)
}
const push=k=>{
  const el=n(k)
  assert(el && !hidden(k)&&!el.disabled,'unavailable '+k)
  el.focus()
  click(el)
  assert(host.contains(document.activeElement),'focus lost '+k)
  assert(!document.activeElement.closest('[hidden]'),'focus hidden '+k)
}
const many=(...ks)=>ks.forEach(push)
const anchorCount=all('a').length
for(const a of all('a')){
  const [kind,key,num,section]=a.hash.slice(1).split('/')
  assert(['learn','source'].includes(kind),a.hash)
  const id=kind==='learn'?`${key}-${num}`:key
  const target=kind==='learn'?section:num
  const source=fs.readFileSync(path.resolve(__dirname,'../../site/library/'+id+'.js'),'utf8')
  const item=JSON.parse(source.slice(source.indexOf('=')+1).trim().replace(/;$/,''))
  assert(item.parts.some(p=>p.id===target||p.html.includes(`id="${target}"`)),a.hash)
}
// Identical returned evidence, opposite actual direction. Reversing twice
// must keep the original evidence and original decision, including on undo.
assert(hidden('after')&&hidden('compare')&&hidden('if'))
assert.equal(words('math'),'')
assert.equal(words('diagnosis'),'')
push('less')
has('answer',/还站不住/)
lacks('answer',/83|78|退货 5/)
push('open')
has('math',/83 − 5 = 78/)
push('save')
assert.equal(document.activeElement,n('compare'))
const aText=words('a-rows'),bText=words('b-rows')
set('vol','b')
assert.equal(words('a-rows'),aText)
assert.equal(words('b-rows'),bText)
assert(hidden('bottom')&&hidden('answer'))
assert.equal(words('math'),'')
many('unknown','open')
has('compare',/两路回件逐项相同.*相反答案/)
has('math',/83 − 1 = 82/)
const pairText=words('compare')
push('swap')
has('question',/甲本/)
has('compare',/留底 · 乙本/)
assert.equal(n('less').getAttribute('aria-pressed'),'true')
push('trial-back')
assert.equal(words('compare'),pairText)
push('again')
assert.equal(document.activeElement,n('letters'))
set('b','one')
push('same')
has('answer',/B 报了退货量/)
assert.equal(words('a-rows'),aText)
set('a','one')
many('same','open')
has('compare',/交给模型的材料变了.*这一次可以凭回件定方向/)
set('vol','d')
push('less')
has('answer',/严格低于/)
lacks('answer',/持平|没少/)
push('same')
has('answer',/判断有据.*持平/)
push('trial-reset')
assert.equal(document.activeElement,n('question'))
assert(hidden('after')&&hidden('compare')&&n('trial-back').disabled)
assert.equal(words('b-rows'),bText)
let trialCount=0
for(const vol of ['a','b','c','d']){
  set('vol',vol)
  for(const ac of ['4','8','18','20','one'])for(const bc of ['2','4','6','one']){
    set('a',ac)
    set('b',bc)
    const hasSale=['20','one'].includes(ac)
    const hasReturns=['6','one'].includes(bc)
    const enough=hasSale&&(vol==='c'||hasReturns)
    const answer=!enough?'unknown':['a','c'].includes(vol)?'less':'same'
    for(const [k,cap,count,includes] of [['a',ac,20,hasSale],['b',bc,6,hasReturns]]){
      const visible=cap==='one'?1:Number(cap)
      const pick=sel=>n(k+'-rows').querySelectorAll(sel).length
      assert.equal(pick('.o4-strip i'),count)
      assert.equal(pick('.o4-kept'),visible)
      assert.equal(pick('.o4-output span'),visible)
      assert.equal(pick('.o4-unused'),cap==='one'?count-1:0)
      assert.equal(pick('.o4-cut'),cap==='one'?0:count-visible)
      const tenth=n(k+'-rows').querySelector('.o4-output').textContent.includes('10　')
      assert.equal(tenth,includes)
    }
    for(const selected of ['unknown','less','same']){
      push(selected)
      assert.equal(words('answer').startsWith('判断有据'),answer===selected,[vol,ac,bc,selected].join('/'))
      if(vol==='c'&&hasSale&&!hasReturns)has('answer',/降了多少还不能填/)
      trialCount++
    }
  }
}
push('trial-reset')
inspect()
let deskCount=0
for(const route of ['hosted','custom'])for(const permit of ['allow','block'])for(const aFirst of [true,false]){
  push('desk-reset')
  assert.equal(document.activeElement,n('type'))
  assert.equal(words('preview'),'')
  assert.equal(all('.o4-proposed').length,0)
  set('type',route)
  set('policy',permit)
  push('get-b')
  has('send-note',/还只是提议/)
  push('send')
  if(route==='custom'){
    has('rails',/等客户端.*等客户端/)
    assert.equal(all('.o4-began').length,0)
    push('get-a')
    has('send-note',/等客户端/)
    push('send')
  }
  assert.equal(all('.o4-began').length,2)
  assert.equal(all('.o4-arrived').length,0)
  assert(n('type').disabled&&n('policy').disabled)
  assert.equal(n('send').getAttribute('aria-disabled'),'true')
  if(aFirst){
    push('get-a')
    set('method','net')
    push('make')
    has('make-note',/还没回.*没有写/)
    set('method','sent')
    push('make')
    has('make-note',/季报-1.csv.*1 款/)
    push('read')
    has('preview',/02 号.*少 2/)
    lacks('preview',/10 号/)
    push('sign')
    has('verify-note',/只有技能入口/)
    many('rule','sign')
    has('verify-note',/来源只有 A1.*还没到/)
  }
  push('get-b')
  if(permit==='block'){
    has('rails',/出口拒绝/)
    assert.equal(all('.o4-denied').length,1)
    has('send-note',/未联系.*不能据此/)
    push('get-b')
    has('rails',/B2.*等取数/)
    push('desk-back')
    has('rails',/B1.*出口拒绝/)
    many('get-b','get-b')
    has('history',/B1 被出口策略挡下.*B2 单独启动.*B2 经获准出口/)
  }
  if(!aFirst){
    push('make')
    has('make-note',/没收到 A1/)
    push('get-a')
    push('rule')
  }
  assert.equal(all('.o4-arrived').length,2)
  const recs=words('history')
  many('get-a','get-b')
  assert.equal(words('history'),recs)
  set('method','net')
  if(aFirst){
    push('sign')
    has('verify-note',/这版没有用它/)
  }
  push('make')
  assert(hidden('preview'))
  push('sign')
  has('verify-note',/只凭文件位置/)
  push('read')
  has('preview',/02 号.*54 − 1 = 53.*少 3.*10 号.*83 − 5 = 78.*少 2.*18 号.*106 − 3 = 103.*少 1/)
  has('preview',permit==='block'?/A1 \+ B2/:/A1 \+ B1/)
  assert.equal(all('#o4-preview li').length,3)
  const body=words('preview'),allStored=words('drafts')
  push('compact')
  assert(hidden('preview'))
  assert.equal(words('preview'),'')
  assert.equal(words('drafts'),allStored)
  has('window',/窗口 2.*未读 v2/)
  many('sign','read')
  assert.equal(words('preview'),body)
  push('sign')
  has('verify-note',/只有技能入口/)
  many('rule','sign')
  has('verify-note',/已核准本地表.*没有发/)
  const stamped=words('drafts')
  push('sign')
  has('verify-note',/没有再签/)
  many('compact','sign')
  has('verify-note',/窗口 2 的签核仍有效/)
  assert.equal(words('drafts'),stamped)
  push('register > summary')
  assert(n('register').open)
  assert.equal(all('#o4-drafts .o4-sheet').length,aFirst?2:1)
  if(aFirst)has('drafts',/季报-1.csv.*本季发货.*02 号.*季报-2.csv.*本季净销/)
  push('desk-reset')
  assert(!n('register').open&&n('desk-back').disabled)
  assert.equal(words('history'),'尚无执行记录。')
  deskCount++
}
// A pending command across compaction stays pending. Actions in one
// clearance do not change the independently opened quarter or appeal.
many('send','get-b','compact')
has('rails',/A1.*等核表.*B1.*已入 6 行/)
assert.equal(words('a-rows'),aText)
const deskSnapshot=words('history')
let decisions=0,rewrites=0
for(const [batch,fault,mask,changed] of [
  ['red','take',6,{pack:'pack',limit:'note'}],
  ['blue','note',12,{pack:'pack',limit:'take',carry:'ok'}],
  ['gold','pack',3,{pack:'take'}]
]){
  set('batch',batch)
  assert(hidden('if'))
  for(let marks=0;marks<16;marks++){
    for(let i=0;i<4;i++)set('proof-'+(i+1),Boolean(marks&(1<<i)))
    for(const action of ['pack','take','note']){
      set('job',action)
      push('judge')
      const yes=marks===mask&&action===fault
      assert.equal(!hidden('if'),yes,`${batch} ${marks} ${action}`)
      if(marks===mask&&action!==fault)has('diagnosis',/两张记录夹住了/)
      else if(marks!==mask&&action===fault)has('diagnosis',/处理方向对了/)
      decisions++
    }
  }
  for(let i=0;i<4;i++)set('proof-'+(i+1),Boolean(mask&(1<<i)))
  set('job',fault)
  push('judge')
  assert(!hidden('if'))
  const first=words('diagnosis')
  push('play')
  assert(hidden('timeline'))
  for(const test of ['next','limit','pack','carry'])for(const prediction of ['pack','take','note','ok']){
    set('twist',test)
    set('prediction',prediction)
    assert(hidden('timeline'))
    push('play')
    assert(!hidden('timeline'))
    assert.equal(words('diagnosis'),first)
    assert.equal(words('replay').includes('预测成立'),changed[test]===prediction)
    assert.equal(all('#o4-timeline dl').length,2)
    rewrites++
  }
  const previous=words('timeline')
  push('appeal-back')
  assert(hidden('timeline'))
  push('play')
  assert.equal(words('timeline'),previous)
  set('proof-1',!n('proof-1').checked)
  assert(hidden('if')&&hidden('diagnosis'))
  push('appeal-back')
  assert.equal(words('timeline'),previous)
  inspect()
}
push('appeal-reset')
assert.equal(document.activeElement,n('batch'))
assert.equal(words('timeline'),'')
assert(hidden('if')&&hidden('diagnosis')&&n('appeal-back').disabled)
assert.equal(all('.o4-receipts input:checked').length,0)
assert.equal(words('history'),deskSnapshot)
push('desk-reset')
close()
console.log(`OAI-04 · ${anchorCount} anchors, ${trialCount} sales judgements, ${deskCount} report workflows, ${decisions} evidence decisions, ${rewrites} alternative histories passed`)
