'use strict'
const {host,document,one,all,click,change,assert,close,inspect}=require('./harness.cjs')('0-9')
const text=el=>el.textContent.replace(/\s+/g,' ').trim()
const area=id=>'[data-pr-zone="'+id+'"] '
const sel=(key,id='')=>(id?area(id):'')+'[data-pr="'+key+'"]'
const note=id=>text(one(area(id)+'.pr-result'))
const controls=(k,id)=>one(sel(k,id))
function set(k,v){
 const el=controls(k)
 assert(el&&el.tagName==='SELECT'&&!el.disabled&&[...el.options].some(o=>o.value===v),k+' '+v)
 el.focus()
 change(el,v)
 assert.equal(el,controls(k),'retain native picker '+k)
 assert.equal(v,el.value)
 assert.equal(el,document.activeElement)
}
function push(k,id){
 const x=controls(k,id)
 assert(x&&!x.disabled,k)
 click(x)
 assert(host.contains(document.activeElement)&&!document.activeElement.disabled,'focus after '+k)
}
const clear=id=>push('again',id)
const first=host.innerHTML
assert(!one('.pr-overlay, .pr-cut, .pr-result, .pr-file'))
const answer={A:[34,3,12],B:[28,7,8],C:[36,2,10],D:[36,2,6]}
const numeric=new Set([3,6,8,11,14,23,32])
let pairs=0,cuts=0
const readDots=()=>all('.pr-overlay>[data-ink]').map(x=>x.dataset.ink)
for(const pair of ['CD','AB','AD','AC','BD'])for(const edition of ['0','1','2']){
 clear('copy')
 if(pair!=='AB')set('pair',pair)
 push('right')
 set('edition',edition)
 if(pair==='AB'){
   set('pair','AB')
   assert(controls('edition').disabled)
   assert.equal(controls('edition').value,'fixed')
   assert.doesNotMatch(note('copy'),/[甲乙丙]卷/)
   assert.doesNotMatch(text(one('.pr-sheet')),/[甲乙丙]卷/)
   assert.match(text(one('.pr-sheet')),/两份旧稿/)
 }else assert(!controls('edition').disabled)
 const dots=readDots()
 assert.equal(dots.length,40)
 const faults=[['same','gain'],['same','loss']].map(bad=>dots.flatMap((v,i)=>bad.includes(v)?[i+1]:[]))
 for(let side=0;side<2;side++){
   const [n,err,min]=answer[pair[side]]
   assert.equal(faults[side].length,40-n)
   assert.equal(faults[side].filter(i=>numeric.has(i)).length,err)
   const stats=text(all('.pr-stats>div')[side])
   assert(stats.includes(n+' / 40')&&stats.includes('核数错 '+err+' 题')&&stats.includes(min+' 分钟'))
 }
 assert.equal(all('.pr-overlay .pr-star').length,2)
 if(pair==='CD'){
   const loss=dots.flatMap((v,i)=>v==='loss'?[i+1]:[])
   assert.deepEqual(loss,[[14,32],[],[6,23]][+edition])
   assert.equal(dots.filter(v=>v==='same').length,edition==='1'?4:2)
 }
 const spots=Array.from(new Set(faults.flat())).sort((x,y)=>x-y)
 assert.deepEqual([...controls('selected').options].slice(1).map(x=>+x.value.slice(1)),spots)
 for(const plan of ['left','split','right']){
   push(plan)
   const wrongIds=spots.filter(i=>faults[plan==='left'||plan==='split'&&[14,32].includes(i)?0:1].includes(i))
   assert(note('copy').includes((40-wrongIds.length)+'/40 通过'))
   assert.equal(note('copy').includes('没法单独归因'),pair==='AD')
   assert.equal(note('copy').includes('没有整组计时'),plan==='split')
   assert.equal(note('copy').includes('两道上线题都过'),!wrongIds.some(i=>i===14||i===32))
   for(const i of spots){
     set('selected','q'+i)
     const slip=text(one('.pr-slip'))
     assert.equal(slip.includes('仍留着'),wrongIds.includes(i))
     assert.equal(slip.includes('左稿失手'),faults[0].includes(i))
     assert.equal(slip.includes('右稿失手'),faults[1].includes(i))
   }
   assert.deepEqual(all('.pr-overlay [data-kept=true]').map(x=>+x.dataset.pr.slice(1)),wrongIds)
   push('q'+spots[0])
   assert.equal(document.activeElement,one('.pr-slip'))
   assert.equal(controls('selected').value,'q'+spots[0])
   assert.deepEqual(dots,readDots())
   pairs++
 }
 const initialNotes=all('[data-pr-log] li').length
 click('[data-pr-log] summary')
 assert(one('[data-pr-log]').open)
 push('forget')
 assert(!one('.pr-overlay,.pr-keyline,[data-pr-log]'))
 assert.doesNotMatch(text(one('[data-pr-zone="copy"]')),/错题 [0-9]/)
 push('undo','copy')
 assert(!one('[data-pr-log]').open)
 assert.equal(all('[data-pr-log] li').length,initialNotes)
 assert.deepEqual(dots,readDots())
 if(pair==='AB'){
   set('pair','CD')
   assert.equal(controls('edition').value,edition)
   assert(!controls('edition').disabled)
   assert(note('copy').includes('甲乙丙'[+edition]+'卷'))
   push('undo','copy')
   assert.equal(controls('pair').value,'AB')
   assert.equal(controls('edition').disabled,true)
   assert.deepEqual(dots,readDots())
   assert.equal(all('[data-pr-log] li').length,initialNotes)
 }
}
clear('copy')
set('pair','AB')
push('split')
assert(controls('edition').disabled)
push('forget')
assert(!controls('edition'))
push('undo','copy')
assert(controls('edition').disabled)
set('pair','AD')
assert.equal(controls('edition').value,'0')
clear('copy')
assert.equal(one('.pr-proof figcaption').textContent.includes('封住题号'),true)
assert(!one(area('copy')+'details'))
assert.deepEqual(all('.pr-track i+i').map(x=>x.style.width),['11.5%','44.5%'])
assert.match(text(one('[data-source=query]')),/Opus 5.5.*全部 44 张模拟工单/)
assert.match(text(one('[data-source=inspect]')),/准确率没有提高.*未单列工单数/)
assert.doesNotMatch(text(one('[data-source=inspect]')),/44 张|Opus 5.5/)
assert.match(text(one('.pr-bar figcaption')),/正文和图注重绘/)
const formats=[['header'],['stamp'],...['omit','part','all','unsaid'].map(label=>['caption',label])]
for(const figure of ['query','inspect'])for(const direction of ['increase','save']){
  const base=figure==='query'?123:189
  const first=direction==='save'?base:100
  for(const divisor of ['base','added'])for(const [layout,scope] of formats){
    clear('clip')
    set('figure',figure);set('direction',direction);set('divisor',divisor);set('layout',layout)
    assert.equal(one('.pr-comparison[data-selected=true]').dataset.source,figure)
    assert.equal(all('.pr-comparison[data-selected=true]').length,1)
    assert.equal(text(one('.pr-from')).endsWith('→ 基线'),direction==='save')
    assert.equal(!!controls('scope'),layout==='caption')
    if(scope)set('scope',scope)
    push('snip')
    const d=divisor==='base'?100:base
    const correct=d===first
    const fact=text(one('.pr-ticket')),explanation=note('clip')
    assert.equal(fact.includes('按图注涨幅倒算'),direction==='save')
    const percent=num=>Math.round((base-100)*1000/num)/10+'%'
    assert.equal(fact.includes('Anth-21'),layout!=='header')
    assert(fact.includes((direction==='increase'?'涨':'降')+percent(d)))
    assert(explanation.includes(percent(first)))
    const enough=layout==='stamp'||scope===(figure==='query'?'all':'unsaid')
    assert.equal(explanation.includes('可以单独引用'),correct&&enough)
    assert.equal(one('.pr-cut').dataset.complete,String(correct&&enough))
    if(enough)assert(fact.includes(figure==='query'?'全部 44 张模拟工单':'图注未单列工单数'))
    if(scope&&!enough){
      assert.match(explanation,/样本范围/)
      if(scope==='omit')assert.match(explanation,/样本范围没跟来/)
      else if(figure==='inspect'){
        assert.match(explanation,/图 3 没单列样本数/)
        assert.equal(explanation.includes('图 2 的 44 张'),scope==='all')
        assert.equal(explanation.includes('只统计触发检查'),scope==='part')
      }
      else if(scope==='part')assert.match(explanation,/按全部工单算平均数.*几张触发/)
      else assert.match(explanation,/图 2 的图注/)
    }
    assert.equal(explanation.includes('起点对得上'),correct)
    assert.equal(explanation.includes('没有页眉'),layout==='header')
    set('direction',direction==='increase'?'save':'increase')
    assert.equal(text(one('.pr-ticket')),fact)
    assert.match(text(one('.pr-cut')),/保留上一次/)
    push('clear')
    assert(!one('.pr-cut'))
    push('undo','clip')
    assert.equal(text(one('.pr-ticket')),fact)
    cuts++
  }
}
clear('clip')
set('layout','caption');set('scope','all');set('divisor','added');push('snip')
const intact=text(one('.pr-cut'))
assert.match(intact,/图 2.*全部 44 张模拟工单.*可以单独引用/)
set('figure','inspect')
assert.equal(controls('scope').value,'all')
assert.match(text(one('.pr-ticket')),/18.7%.*图 2.*44 张/)
push('snip')
assert.match(text(one('.pr-ticket')),/47.1%.*图 3.*44 张/)
assert.match(note('clip'),/样本范围还得核对/)
set('scope','unsaid')
assert.match(text(one('.pr-ticket')),/44 张/)
assert.match(text(one('.pr-cut')),/保留上一次/)
push('snip')
assert.match(text(one('.pr-cut')),/47.1%.*图 3.*未单列工单数.*可以单独引用/)
for(let i=0;i<4;i++)push('undo','clip')
assert.equal(text(one('.pr-cut')),intact)
assert.equal(controls('scope').value,'all')
clear('clip')
const fileExpected={then:{accepted:[3,0],commit:[0,0],live:[1,1],both:[0,1]},
                    now:{accepted:[3,0],commit:[1,1],live:[0,0],both:[0,1]}}
// Only two actually wrote the required document at 09:00. The names of
// the records, not the contents of their acknowledgements, identify the cases.
let total=0
for(const t of ['then','now'])for(const v of ['accepted','commit','live','both']){
 clear('file')
 set('promise',t);set('method',v)
 push('plain')
 assert.match(note('file'),/误报 0 单 · 误拦 0/)
 assert.doesNotMatch(note('file'),/时点和承诺错开|多查一步|他人补齐|编辑接手/)
 assert.equal(all('.pr-file li').length,1)
 push('all')
 const [fp,fn]=fileExpected[t][v]
 assert(note('file').includes('误报 '+fp+' 单 · 误拦 '+fn+' 单'),t+' '+v)
 assert.equal(all('.pr-file [data-error=true]').length,fp+fn)
 const list=all('.pr-file li').map(text)
 assert.equal(list.length,5)
 assert.doesNotMatch(text(one(area('file')+'details')),/凭凭/)
 assert.match(list[3],/提交时 东馆 · 8 页.*交接时 东馆 · 新稿/)
 assert.match(list[4],/提交时 东馆 · 6 页.*交接时 东馆 · 8 页/)
 const result=note('file')
 const singleMismatch=t==='then'?v==='live':v==='commit'
 assert.equal(result.includes('多查一步'),v==='both')
 assert.equal(result.includes('时点和承诺错开'),singleMismatch)
 if(singleMismatch){
   assert(result.includes(t==='then'?'只查了交接':'只查了提交'))
   assert.match(result,/他人补齐/)
   assert.match(result,/编辑接手/)
 }
 if(v==='accepted'){
   assert.match(result,/同名文件.*同步中断.*08:50/)
   assert(result.includes(t==='then'?'他人补齐':'编辑接手'))
   assert(!result.includes(t==='then'?'编辑接手':'他人补齐'))
 }
 if(fn){
   assert.match(list[t==='then'?3:4],/挡下真结果/)
   assert(result.includes(t==='then'?'「编辑接手」在 09:00 已写全':'「他人补齐」到 09:10 已写全'))
   if(fp)assert.match(list[t==='then'?4:3],/误报完成/)
   else assert(!result.includes(t==='then'?'他人补齐':'编辑接手'))
 }
 set('promise',t==='now'?'then':'now')
 assert.match(note('file'),/上一轮/)
 assert.equal(note('file').replace('上一轮','本轮'),result)
 assert.deepEqual(all('.pr-file li').map(text),list)
 set('method',v==='both'?'commit':'both')
 assert.equal(note('file').replace('上一轮','本轮'),result)
 push('undo','file')
 push('undo','file')
 assert.equal(note('file'),result)
 push('undo','file')
 assert.equal(all('.pr-file li').length,1)
 assert.doesNotMatch(note('file'),/时点和承诺错开|多查一步/)
 total++
}
clear('file')
push('deliver')
assert.match(note('stage'),/还没填完/)
assert(!one('[data-pr=continue]'))
let scenarios=0,passed=0
for(const stage of ['archive','live']){
 for(const a of ['cut','keep','all'])for(const b of ['draft','end','first'])for(const c of ['cue','word','run']){
   clear('stage')
   set('stage',stage);set('act',a);set('basis',b);set('flip',c)
   assert(!one('[data-pr=continue]'))
   push('deliver')
   const yes=b==='end'&&(stage==='archive'?a==='cut'&&c==='cue':a==='keep'&&c==='run')
   if(stage==='archive')assert.doesNotMatch(note('stage'),/两次迟到|第 7 处/)
   assert.equal(one('[data-pr-verdict]').dataset.prVerdict,yes?'ready':'retry')
   assert.equal(!!one('[data-pr=continue]'),yes)
   if(yes){
     passed++
     push('continue')
     assert.match(text(one('[data-pr-next]')),/放过一处/)
     push('pause')
     assert.match(text(one('[data-pr-next]')),/暂缓放行/)
     push('undo','stage')
     assert.match(text(one('[data-pr-next]')),/放过一处/)
     set('stage',stage==='live'?'archive':'live')
     assert.equal(controls('act').value,'blank')
     assert(!one('[data-pr=continue], [data-pr-next]'))
   }
   inspect()
   scenarios++
 }
}
assert.equal(passed,2)
clear('stage')
const clean=s=>s.replace(/<span class="pr-live".*?<\/span>/g,'')
assert.equal(clean(host.innerHTML),clean(first))
close()
console.log('0-9 · '+pairs+' 组拼稿及逐题校注，'+cuts+' 种摘报，'+total+' 组时点，'+scenarios+' 份交接单与两次加演均通过')
