// Local DOM checks on the four exercises. Nothing is sent or executed outside the fixture.
'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {document,window,host,one,all,click,change,assert,inspect,close}=require('./harness.cjs')('OAI-03')
const part=k=>'[data-lo3-'+k+']'
const btn=k=>'[data-lo3="'+k+'"]'
const field=k=>'[name="lo3-'+k+'"]'
const txt=s=>one(s).textContent.replace(/\s+/g,' ').trim()
const read=k=>txt(part(k))
const present=k=>!!one(btn(k))
function go(k){
  const b=one(btn(k))
  assert(b&&!b.disabled&&!b.closest('[hidden]'),k)
  assert(!b.closest('details:not([open])'),k+' in collapsed fold')
  click(b)
}
function set(k,v){
  const el=one(field(k))
  assert(!el.disabled&&!el.closest('[hidden],details:not([open])'),k)
  if(el.type==='checkbox'){
    if(el.checked!==v)click(el)
    assert.equal(one(field(k)).checked,v)
  }else{
    assert([...el.options].some(o=>o.value===v),k+' lacks '+v)
    el.focus()
    change(el,v)
    assert.equal(one(field(k)),el,k+' replaced while choosing')
    assert.equal(document.activeElement,el,k+' moved focus')
    assert.equal(el.value,v)
  }
}
function choose(k,v){
  const target=field(k)+'[value="'+v+'"]'
  click(target)
  assert(one(target).checked)
}
const fold=k=>click('[data-lo3-fold="'+k+'"]>summary')
const run=(...keys)=>keys.forEach(go)
const match=(k,re)=>assert.match(read(k),re)
const desk=()=>read('desk-state')
const map=()=>all('.lo3-copy .lo3-shown').map(el=>Number(el.textContent.trim()[0]))
const count=k=>all(part(k)+' li').length

assert.deepEqual(all('section').map(n=>n.id),Array.from(window.studyFeatures['OAI-03'].menu,([id])=>id))
assert(!one('form,script,iframe,img,video,audio,[src],[target],input[type="text"]'))
assert(!/\b(?:fetch|XMLHttpRequest|localStorage|sessionStorage|WebSocket)\s*[.(]/.test(fs.readFileSync(path.resolve(__dirname,'../../site/features/OAI-03.js'),'utf8')))
const links=all('a[href]')
assert(links.length>=18)
for(const a of links){
  const [kind,id,dest,sub]=a.hash.slice(1).split('/')
  assert(['source','learn'].includes(kind))
  const file=kind==='source'?id:id+'-'+dest,anchor=kind==='source'?dest:sub
  const json=fs.readFileSync(path.resolve(__dirname,'../../site/library/'+file+'.js'),'utf8')
  const record=JSON.parse(json.replace(/^.*?=/,'').replace(/;\s*$/,''))
  assert(record.parts.some(p=>p.id===anchor||p.html.includes('id="'+anchor+'"')),a.hash)
}
const original=desk()
assert.match(original,/乙单，停 1/)
assert.match(original,/取件夹图 1 · 内容待核/)
assert.doesNotMatch(original,/甲单/)
assert.match(original,/尚未取到图/)
assert.equal(one(btn('desk-undo')).disabled,true)
assert.equal(read('window-out'),'')
assert.equal(read('skill-out'),'')
assert.equal(read('score-out'),'')
assert(!present('carry')&&!present('flip'))
assert.equal(one(part('fourth')).hidden,true)
assert.deepEqual(all('.lo3-survey .lo3-shown').map(n=>+n.textContent.trim()[0]),[1,3,5])

// Same count, different locations. A successful write never updates a previous receipt.
go('save')
match('desk-out',/没有工作稿/)
run('take','draw')
assert.deepEqual(map(),[1,3])
match('desk-state',/工作稿图 2 · 乙单.*取件夹图 1 · 甲单/)
go('take')
match('desk-out',/少标 5 号池，多标 1 号池.*工作稿已经变了/)
go('save')
match('desk-state',/取件夹图 2.*应用副本A 取回的图 1/)
assert.deepEqual(map(),[1,3])
go('save')
match('desk-out',/没有重复写入/)
go('take')
assert.deepEqual(map(),[3,5])
match('viewer',/上次取到.*甲单.*撤下 1 号池，添上 5 号池/)
assert.equal(count('trail'),7)
go('desk-undo')
assert.deepEqual(map(),[1,3])
assert.equal(count('trail'),6)
go('take')
const firstLog=one(part('trail')+'>li').textContent
set('turn','early')
run('draw')
set('turn','end')
go('save')
match('desk-out',/仍|甲单/)
go('take')
assert.deepEqual(map(),[1,3])
assert.equal(one(part('trail')+'>li').textContent,firstLog)
set('turn','fresh')
go('draw')
match('desk-out',/缺本轮要避开的池号.*保留此前的图 3/)
go('take')
assert.deepEqual(map(),[1,3])
set('space','B')
go('take')
match('desk-out',/没取到图.*保留此前的图 3/)
assert.deepEqual(map(),[1,3])
go('draw')
match('desk-out',/缺本轮要避开的池号、容器 B 的晨检单/)
go('desk-reset')
assert.equal(desk(),original)
assert(!one('.lo3-copy'))
assert(one(btn('desk-undo')).disabled)
assert.equal(document.activeElement,one(field('turn')))

// Subset and whole-request rejection. Existing copies are never revoked by a failed request.
for(let mask=0;mask<8;mask++){
  go('desk-reset')
  set('space','B')
  set('turn','fresh')
  fold('fetch')
  for(const [bit,k] of [[1,'obs'],[2,'office'],[4,'extra']])set(k,!!(bit&mask))
  go('fetch')
  const gotSurvey=!!(mask&1)&&!(mask&4),gotRule=!!(mask&2)&&!(mask&4)
  assert.equal(desk().includes('容器 B有晨检单'),gotSurvey)
  assert.equal(desk().includes('乙单'),gotRule)
  if(mask&4)match('fetch-out',/整次申请被退回.*没有读取任何一处/)
  if(mask===0)match('fetch-out',/保持离线/)
  go('draw')
  assert.equal(read('desk-out').includes('在 B 排了'),gotSurvey&&gotRule)
}
set('extra',false)
go('fetch')
go('desk-top')
assert.equal(document.activeElement,one(field('turn')))
run('draw','save','take')
assert.deepEqual(map(),[3,5])
const savedB=desk()
set('extra',true)
go('fetch')
assert.equal(desk(),savedB)
set('space','A')
go('take')
assert.deepEqual(map(),[1,3])
set('space','B')
set('turn','early')
go('take')
assert.deepEqual(map(),[3,5])
match('desk-state',/甲单，停 5.*容器 B.*取件夹图 2 · 乙单/)
inspect()

// No reveal before both predictions. Test time and evidence independently.
go('test-window')
assert.equal(document.activeElement,one(field('when')))
set('when','b')
go('test-window')
assert.equal(read('window-out'),'')
let projections=0
for(const mode of ['auto','before','after'])for(const len of ['five','four'])for(const retention of ['name','full']){
  go('window-reset')
  set('method',mode);set('early',len);set('memory',retention)
  const partIndex=mode==='before'?0:mode==='after'?1:len==='four'?2:1
  const expected=retention==='full'||mode==='before'?'last':'none'
  const base=len==='five'?5:4
  const sums=[[base,4,6],[base,base+2,4],[4,6,8]][partIndex]
  for(const timing of ['a','b','c'])for(const rule of ['first','none','last']){
    set('when',timing);set('rule',rule)
    assert.equal(read('window-out'),'')
    go('test-window')
    assert.equal(document.activeElement,one(part('window-out')+'>strong'))
    assert.equal(present('carry'),timing==='abc'[partIndex]&&rule===expected)
    assert.equal(all('.lo3-cut').length,1)
    const stages=all('.lo3-step')
    assert.equal(stages.length,3)
    stages.forEach((step,i)=>{
      assert.equal(!!step.querySelector('.lo3-cut'),i===partIndex)
      assert.equal(step.querySelector('.lo3-ruler').querySelectorAll('.lo3-add').length,i===0?base:2)
      assert.equal(step.querySelector('.lo3-ruler').querySelectorAll('.lo3-held,.lo3-add').length,sums[i])
    })
    assert.equal(one('.lo3-cut').nextElementSibling.querySelectorAll('.lo3-held').length,2)
    if(partIndex===2)match('window-out',/正好 6 格，尚未超过/)
    projections++
  }
}
go('window-reset')
set('when','b');set('rule','none')
run('test-window','carry')
match('desk-state',/缺停开池号.*容器 B.*取件夹图 2/)
go('draw')
match('desk-out',/没排成.*保留此前的图 2/)
const short=desk()
set('method','before')
assert.equal(one(field('when')).value,'')
assert.equal(one(field('rule')).value,'')
assert(!present('carry'))
set('when','a');set('rule','last');go('test-window')
assert.equal(desk(),short)
go('carry')
match('desk-state',/乙单，停 1.*容器 B.*取件夹图 2/)
go('desk-undo')
assert.equal(desk(),short)
go('window-reset')
assert.equal(desk(),short)
go('desk-reset')
assert.equal(desk(),original)
assert(!one(field('turn')+' option[value=carry]'))
inspect()

// In this literal router, a detour into the first book may still hand off the right result.
go('try-skill')
assert.equal(document.activeElement,one(part('skill-out')+'>strong'))
match('skill-out',/首选合适 1\/3，交对 3\/3，共读 4 份正文，图样读 3 次/)
assert.match(txt('.lo3-routes>div:nth-child(2)'),/排图 → 数池/)
set('place','cover')
assert.equal(read('skill-out'),'')
go('try-skill')
match('skill-out',/首选合适 3\/3，交对 3\/3，共读 2 份正文，图样读 1 次/)
match('prior-skill',/图样阅读次数从 3 变成 1/)
go('unseal')
assert.equal(document.activeElement,one(part('fourth')))
go('try-skill')
match('skill-out',/丁 · 数池.*只报了池数/)
set('named',true)
go('try-skill')
match('skill-out',/首选合适 4\/4，交对 4\/4/)
set('place','body')
go('try-skill')
match('skill-out',/丁 · 排图 → 数池.*只报了池数/)
go('skill-undo')
assert.equal(read('skill-out'),'')
go('skill-undo')
match('skill-out',/交对 4\/4/)
let jobs=0
for(const place of ['cover','body','omit'])for(const edge of ['broad','specific'])for(const named of [false,true])for(const shared of [false,true]){
  go('skill-reset')
  set('edge',edge)
  set('place',place)
  assert.equal(one(field('edge')).disabled,place==='omit')
  go('unseal')
  set('named',named);set('shared',shared)
  go('try-skill')
  const first=place==='cover'?3+Number(edge==='specific'||named):2
  const last=place==='omit'?2:3+Number(edge==='specific'||(named&&place==='cover'))
  const num=place==='cover'?first-2:4
  const opens=place==='cover'?3:place==='body'?5+Number(edge==='broad'):4
  assert(read('skill-out').includes('首选合适 '+first+'/4，交对 '+last+'/4，共读 '+opens+' 份正文，图样读 '+(shared?4:num)+' 次。'))
  const chars=[...'日期｜开放池号｜观赏位置图｜可看池数'].length
  assert(read('skill-out').includes(chars+' × '+(shared?4:num)+' ＝ '+chars*(shared?4:num)))
  jobs++
}
go('skill-reset')
assert(one(part('fourth')).hidden&&one(part('explicit')).hidden)
assert.equal(read('prior-skill'),'')
assert.equal(one(btn('skill-undo')).disabled,true)
assert.deepEqual(all('.lo3-percent i').map(el=>el.style.width),['73%','85%'])
assert.match(txt('#lo3-report'),/20%.*百分点.*18.1%/)
inspect()

// The decision, the two evidence lines and the counterfactual must agree.
go('score-check')
match('score-out',/请先引两行/)
run('cite-log','cite-B','cite-A')
match('cite-note',/先撤下一条/)
assert.equal(all('.lo3-cite[aria-pressed=true]').length,2)
run('score-undo')
assert.equal(all('.lo3-cite[aria-pressed=true]').length,1)
go('score-reset')
let quiz=0
const pairs=[['A','B'],['A','tablet'],['log','A'],['B','tablet'],['log','tablet'],['log','B']]
for(let i=0;i<3;i++){
  const correct=['get','stage','new'][i],correctChange=['desk','draft','cancel'][i]
  const variants=all(field('turnover')).map(el=>el.value)
  assert.equal(variants.length,3)
  assert.equal(read('score-out'),'')
  assert.equal(all('.lo3-cite[aria-pressed=true],input[type=radio]:checked').length,0)
  for(const [x,y] of pairs){
    go('cite-'+y);go('cite-'+x)
    for(const how of ['new','stage','other','keep','get'])for(const v of variants){
      choose('decision',how);choose('turnover',v)
      go('score-check')
      const evidence=x==='A'&&y==='tablet'
      assert.equal(present('flip'),i<2&&how===correct&&v===correctChange&&evidence)
      assert.equal(read('score-out').includes('可以交代清楚'),how===correct&&v===correctChange&&evidence)
      assert.equal(read('score-out').includes('两行留下'),evidence)
      assert.equal(read('score-out').includes('这一步安排合适'),how===correct)
      assert.equal(read('score-out').includes('确实会改变'),v===correctChange)
      if(i>0&&how==='get')match('score-out',/没交出文件.*第 5 版/)
      if(i===2&&how==='stage')match('score-out',/平板拿到第 5 版/)
      if(i<2&&how==='new')match('score-out',/哪一步可以省/)
      quiz++
    }
    go('cite-'+x);go('cite-'+y)
  }
  run('cite-tablet','cite-A')
  choose('decision',correct);choose('turnover',correctChange)
  go('score-check')
  if(i<2){
    go('flip')
    assert.equal(document.activeElement,one(part('problem')))
    assert.equal(all('[data-lo3-fold="archive"] p').length,i+1)
    go('score-undo')
    assert(present('flip'))
    assert.equal(all('input[type=radio]:checked').length,2)
    go('flip')
  }else match('score-out',/撤回第 6 版/)
}
go('score-reset')
assert(!one('[data-lo3-fold="archive"]'))
assert.equal(document.activeElement,one(part('problem')))
assert(!one('input[type=radio]:checked,.lo3-cite[aria-pressed=true]'))
assert.equal(read('score-out'),'')
assert.equal(host.contains(document.activeElement),true)
close()
console.log('OAI-03 · '+links.length+' anchors, 8 scopes, '+projections+' window predictions, '+jobs+' routing combinations, '+quiz+' delivery decisions passed')
