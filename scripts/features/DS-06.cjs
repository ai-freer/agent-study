'use strict'
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const {host,window,one,all,click,change,assert,close,inspect}=require('./harness.cjs')('DS-06')
const anchor=key=>one(`[data-d6="${key}"]`)
const field=name=>one(`[name="d6-${name}"]`)
const set=(name,value)=>change(field(name),value)
const press=key=>click(anchor(key))
const text=sel=>one(sel).textContent.trim()
const outcome=()=>text('[data-d6-outcome]')
const receipt=k=>text(`[data-d6-current="${k}"]`)
const line=k=>one(`[data-d6-ticket="${k}"]`).dataset.line
const log=()=>text('[data-d6-log]')
const latest=()=>all('[data-d6-log] li').at(-1).textContent
const visible=sel=>!one(sel).closest('[hidden]')
const page=window.studyFeatures['DS-06']
assert.deepEqual(Array.from(page.menu,x=>x[0]),all('section').map(el=>el.id))
assert(!one('form,object,embed,[src],[onclick],[onchange]'))
assert.equal(all('.d6-rejects li').length,12)

// Arrival may be implicit. The initial action is one undoable reader decision.
assert.match(outcome(),/还未分送/)
press('undo')
assert.equal(line('caption'),'wait')
press('main')
assert.match(outcome(),/42、57/)
assert.match(latest(),/接单被拒/)
assert.match(receipt('caption'),/已恢复/)
assert.equal(all('[data-d6-log] li').length,2)
press('undo')
assert.equal(line('caption'),'wait')
assert.doesNotMatch(log(),/收到|被拒/)
press('caption-work')
assert.match(latest(),/超出/)
assert.match(outcome(),/42、57/)
click('.d6-journal > summary')
assert(one('.d6-journal').open)
press('again')
assert.equal(one('.d6-journal').open,false)
assert.equal(window.document.activeElement,anchor('route'))
assert.match(text('.d6-alt'),/M31.*42 恢复后收到跟进/)
assert.equal(anchor('undo').getAttribute('aria-disabled'),'true')

for(const first of ['title','caption']){
  const other=first==='caption'?'title':'caption'
  const id=other==='title'?'57':'42'
  press('reset');press('route')
  assert.equal(all('[data-d6-log] li').length,1)
  press('route')
  assert.equal(all('[data-d6-log] li').length,1)
  press(first+'-back')
  assert.match(outcome(),new RegExp('^'+id+' 持有'))
  press(first+'-back')
  assert.match(latest(),/已交回过/)
  press('remove')
  assert.match(latest(),new RegExp(id+' 判断'))
  assert.match(receipt(first),/已交回/)
  press('main');assert.match(latest(),/接单被拒/)
  press(other+'-back')
  assert.match(outcome(),/已排队/)
  press('undo')
  assert.match(outcome(),new RegExp('^'+id+' 持有'))
  press(other+'-back')
  press('main')
  assert.match(outcome(),/还没有新单/)
  assert.doesNotMatch(log(),/新建 86/)
  press('main')
  assert.match(outcome(),/已接为 86.*换封面照片/)
  assert.match(latest(),/首次派工待启动.*新订阅/)
  assert.match(outcome(),/新订阅讨论 16.*同一事件 M31/)
  press('remove')
  assert.match(outcome(),/86 也已退订/)
  press('main')
  assert.match(outcome(),/86 也已退订/)
  assert.equal((log().match(/新建 86/g)||[]).length,1)
  assert.match(latest(),/同一个事件/)
  press('undo');press('undo')
  assert.match(outcome(),/新订阅讨论 16/)
  press('undo')
  assert.match(outcome(),/已通过准入/)
  assert.doesNotMatch(log(),/新建 86/)
  inspect()
}
press('reset');press('remove');press('route')
assert.equal(line('caption'),'skip')
assert.equal(line('title'),'skip')
assert.match(outcome(),/已排队/)
press('undo');press('undo');press('route');press('remove')
assert.equal(line('caption'),'owner')
assert.equal(line('title'),'owner')
assert.match(outcome(),/42、57/)

// A detached reader instance keeps both state and event handlers without global listeners.
const wrap=host.parentElement
host.remove();wrap.append(host)
assert.match(outcome(),/42、57/)
press('caption-back')
assert.match(outcome(),/^57 /)
press('reset')
const selector=field('phase')
selector.focus()
for(const phase of ['live','notice','expired','stopped','ended']){
  set('phase',phase)
  assert.equal(field('phase'),selector)
  assert.equal(selector.ownerDocument.activeElement,selector)
  assert.equal(selector.value,phase)
  assert.match(text('[data-d6-near=change]'),/新副本已就绪/)
  assert.equal(line('caption'),'wait')
}

// Complete cross-product. Derive expectations from source, relation and ticket state,
// independently of the labels and transitions used by the interactive page.
let scenarios=0
for(const event of ['photo','date','name','bot','self']){
  for(const edge of ['own','context','related']){
    for(const phase of ['live','ended','notice','expired','stopped']){
      press('reset');set('mail',event);set('edge',edge);set('phase',phase)
      press('route')
      const human=['photo','date','name'].includes(event)
      const open=['live','notice'].includes(phase)
      const wakes=phase==='ended'&&edge==='own'&&human
      const reaches=open&&edge!=='related'&&event!=='self'||wakes
      const owns=reaches&&edge==='own'&&human
      assert.equal(line('title'),human?'owner':event==='self'?'skip':'read')
      assert.equal(line('caption'),owns?'owner':reaches?'read':'skip')
      assert.equal(/已恢复/.test(receipt('caption')),wakes)
      if(event==='self')assert.match(outcome(),/已过滤/)
      if(event==='bot')assert.match(outcome(),/未获准/)
      if(phase==='expired'&&human&&edge==='own')assert.match(receipt('caption'),/重验没通过/)
      if(!human){
        press('title-back');press('main')
        assert.doesNotMatch(log(),/新建 86|已排队|按原授权恢复/)
      }else{
        if(!owns){
          press('caption-back')
          assert.match(latest(),/无权/)
          assert.match(outcome(),/^57 /)
        }
        if(event==='name'){
          press('title-back')
          assert.match(latest(),/不能以超范围/)
          press('title-work')
          if(owns)press('caption-back')
          assert.match(outcome(),/57 已承接/)
        }else{
          press('title-back')
          if(owns){
            assert.match(outcome(),/^42 /)
            if(event==='date'){
              press('caption-work')
              assert.match(outcome(),/42 已承接/)
            }else press('caption-back')
          }
        }
        if(event==='name'||event==='date'&&owns){
          press('main');assert.match(latest(),/接单被拒/)
          assert.doesNotMatch(log(),/新建 86/)
        }else{
          assert.match(outcome(),/已排队/)
          press('main');press('main')
          assert.match(outcome(),event==='photo'?/86.*换封面照片/:/86.*更正图说年份/)
        }
      }
      scenarios++
    }
  }
}
assert.equal(scenarios,75)
press('reset');assert(!visible('.d6-alt'))
assert.equal(field('phase').value,'ended')
assert.equal(field('edge').value,'own')
assert.equal(field('mail').value,'photo')
inspect()

// The same projection can lose a distinction without losing an answer.
let projections=0
for(const aim of ['next','attempt','grant']){
  set('aim',aim)
  for(let mask=0;mask<8;mask++){
    const names=['attempt','job','grant']
    names.forEach((key,i)=>set(key,!!(mask&(1<<i))))
    const records=all('.d6-merged')
    const clashes=all('[data-d6-clash="true"]')
    const expected=[1,2,2,3,2,3,3,4][mask]
    assert.equal(records.length,expected)
    assert.equal(clashes.length===0,aim==='next'?mask===7:aim==='attempt'?!!(mask&1):!!(mask&4))
    if(mask===0)assert.match(records[0].textContent,/甲、乙、丙、丁[\s\S]*空记录/)
    if(aim==='next'&&mask===5)assert.match(clashes[0].textContent,/乙、丙/)
    if(aim==='next'&&mask===6)assert.match(clashes[0].textContent,/甲、乙/)
    if(aim==='next'&&mask===3)assert.match(clashes[0].textContent,/丙、丁/)
    projections++
  }
}
press('rebuild')
assert.equal(field('aim').value,'next')
assert.equal(all('.d6-records input:checked').length,3)
assert.equal(all('[data-d6-clash=true]').length,0)

// A correct destination with either wrong piece of evidence must not unlock part two.
let answers=0
for(const fate of ['blank','old','fresh','watch','drop']){
  for(const key of ['blank','client','writer','same']){
    for(const cause of ['blank','own','assigned','match','mention']){
      set('fate',fate);set('key',key);set('cause',cause)
      press('judge')
      assert.equal(visible('.d6-puzzle'),fate==='old'&&key==='client'&&cause==='own')
      assert(text('.d6-answer'))
      answers++
    }
  }
}
assert.equal(answers,100)
set('fate','old');set('key','client');set('cause','own');press('judge')
assert(visible('.d6-puzzle'))
for(let mask=0;mask<8;mask++){
  for(const [i,key] of ['f6','g2','g6'].entries())set(key,!!(mask&(1<<i)))
  assert.doesNotMatch(text('.d6-trial'),/只需这两处/)
  press('test')
  assert.equal(/重验通过/.test(text('.d6-trial')),!!(mask&2))
  assert.equal(/可单独接/.test(text('.d6-trial')),(mask&6)===4)
  assert.equal(/只需这两处/.test(text('.d6-trial')),mask===5)
  assert.equal(/试着还原/.test(text('.d6-trial')),!(mask&1))
}
press('test')
assert.equal(all('.d6-copies li').length,8)
const snapshot=text('.d6-copies li')
press('rewind')
assert.equal(field('f6').checked,true)
assert.equal(field('g2').checked,true)
assert.equal(field('g6').checked,false)
assert.equal(text('.d6-copies li'),snapshot)
set('cause','mention')
assert(!visible('.d6-puzzle'))
assert.equal(all('.d6-copies li').length,0)
press('test')
assert.equal(text('.d6-trial'),'')
press('clear')
assert.equal(field('fate').value,'blank')
assert(!visible('.d6-puzzle'))
inspect()

const root=path.resolve(__dirname,'../..')
const library={window:{STUDY:{}}}
const refs=new Set(all('a[href]').map(el=>el.getAttribute('href')))
for(const href of refs){
  if(href.startsWith('#source/')){
    const [,id,part]=href.split('/')
    if(id==='DS-06'&&one('#'+part))continue
    if(!library.window.STUDY[id])vm.runInNewContext(fs.readFileSync(path.join(root,'site/library',id+'.js'),'utf8'),library)
    assert(library.window.STUDY[id].parts.some(p=>p.id===part||p.html.includes('id="'+part+'"')),href)
  }else if(href.startsWith('#learn/')){
    const [,book,chapter,part]=href.split('/')
    const slug=['01-全景全书','02-产品精要','03-工程精要'][book]
    assert(part.startsWith('sec-'+chapter+'-'))
    assert(fs.readFileSync(path.join(root,'docs',slug+'.md'),'utf8').includes('id="'+part+'"'),href)
  }else{
    const match=href.match(/^https:\/\/github\.com\/deepseek-ai\/dsh-superagent-prototype\/blob\/8c32a9dc5d72c033816c6a8110b37f40cf94fba4\/docs\/([\w-]+\.md)#L(\d+)-L(\d+)$/)
    assert(match,href)
    const [,file,from,to]=match
    const lines=fs.readFileSync(path.join(root,'raw/deepseek/prototype/docs',file),'utf8').trimEnd().split('\n')
    assert(Number(from)>0&&Number(from)<=Number(to)&&Number(to)<=lines.length,href)
  }
}
close()
console.log(`DS-06 OK · ${scenarios} receipts, both hand-back orders, early and late unsubscribe, undo, ${projections} projections, ${answers} decision sets, 8 rosters, ${refs.size} references`)

