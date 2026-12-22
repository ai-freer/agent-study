'use strict'
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const {host,window,document,one,all,click,change,assert,inspect,close}=require('./harness.cjs')('DS-09')
const item=k=>one('[data-d9="'+k+'"]')
const val=k=>one('[name="d9-'+k+'"]')
const slot=k=>one('[data-d9-out="'+k+'"]')
const read=k=>slot(k).textContent.replace(/\s+/g,' ').trim()
const expect=(k,regex)=>assert.match(read(k),regex,k+' => '+read(k))
const open=k=>click('[data-d9-fold="'+k+'"] summary')
const blocked=k=>item(k).getAttribute('aria-disabled')==='true'
const available=el=>!!el&&!el.disabled&&!el.closest('[hidden]')&&(!el.closest('details')||el.closest('details').open)
const act=(...keys)=>{
  for(const k of keys){
    const el=item(k)
    assert(available(el)&&!blocked(k),'unavailable button '+k)
    el.focus()
    let broughtBack=false
    const scroll=el.scrollIntoView
    if(k.endsWith('-undo'))el.scrollIntoView=()=>{broughtBack=true}
    click(el)
    if(k.endsWith('-undo')){
      el.scrollIntoView=scroll
      assert.equal(document.activeElement,el)
      assert(broughtBack,k+' should bring the restored control back into view')
    }
    assert(!document.activeElement.closest('[hidden]'),'lost focus after '+k)
  }
}
function set(k,v){
  const el=val(k)
  assert(available(el),'unavailable input '+k)
  el.focus()
  change(el,v)
  assert.equal(document.activeElement,el,k+' focus')
  assert.equal(el,val(k),k+' control node')
  assert.equal(el.value,v,k+' selection')
}
const ledgers=()=>all('[data-d9-out=requests] li')
const where=(role,n)=>all('[data-d9-out="sheet-'+role+'"] [data-d9-line]')[n].dataset.d9Line
const prefix=()=>Number(read('ruler').match(/共同开头有 (\d+) 个字符/)[1])
const mark=n=>one('[data-d9-segment="'+n+'"]').dataset.d9Diff
function auditLinks(){
  const wanted={
    '#source/DS-09/s2-2':/variables/, '#source/DS-09/s2-3':/admission/,
    '#source/DS-09/s2-4':/优先级/, '#source/DS-09/s2-5':/截图/, '#source/DS-09/s2-6':/版本/,
    '#source/DS-07/s2-4':/主动|推断/, '#source/DS-07/s2-5':/Mandate|授权/,
    '#source/DS-08/s2-5':/自动合并/, '#source/DS-10/s2-3':/Default updated/,
    '#source/DS-19/s2-4':/运行时上下文快照|审批/,
    '#source/OAI-08/s2-4':/工作目录|配置/,
    '#learn/0/4/sec-4-1':/工具/, '#learn/1/6/sec-6-4':/材料/, '#learn/2/2/sec-2-2':/前缀/,
    '#learn/1/5/sec-5-1':/证据/
  }
  const links=new Set(all('a').map(n=>n.getAttribute('href')))
  assert.deepEqual([...links].sort(),Object.keys(wanted).sort())
  for(const href of links){
    const parts=href.split('/'),id=parts.at(-1),source=parts.length===3?parts[1]:parts[1]+'-'+parts[2]
    const ctx={window:{STUDY:{}}}
    vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../../site/library/'+source+'.js'),'utf8'),ctx)
    const p=ctx.window.STUDY[source].parts.find(o=>o.id===id||o.id===id.split('-')[0])
    assert(p,href)
    let excerpt=p.label
    const node=document.createElement('section')
    node.innerHTML=p.html
    if(id===p.id)excerpt+=node.textContent
    else{
      const h=node.querySelector('#'+id)
      assert(h?.matches('h3,h4'),href)
      excerpt=h.textContent
      for(let n=h.nextElementSibling;n&&n.tagName!==h.tagName;n=n.nextElementSibling)excerpt+=n.textContent
    }
    assert.match(excerpt,wanted[href],href)
  }
  return links.size
}
const count=auditLinks()
const ids=all('section').map(n=>n.id)
assert.deepEqual(Array.from(window.studyFeatures['DS-09'].menu,x=>x[0]),ids)
assert.equal(all('button').length,new Set(all('button').map(n=>n.dataset.d9)).size)
assert.equal(all('select,textarea').length,new Set(all('select,textarea').map(n=>n.name)).size)
assert(!one('[src],iframe,form'))
assert(blocked('desk-undo')&&blocked('rows-undo')&&blocked('copy-undo')&&blocked('film-undo'))
assert.equal(ledgers().length,3)
assert.equal(where('a',0),'source')
assert.equal(where('b',0),'now')
act('check')
expect('result',/乙稿按团队交付要求/)
act('note','read-b')
expect('read',/仍是改句.*便笺/)
expect('sheet-b',/r1.*第 2 次/)
act('team')
expect('due-b',/还没读 r2/)
assert.equal(ledgers().length,4)
act('read-b','check')
expect('result',/甲稿还没读 r2/)
expect('sheet-b',/r2.*交付要求/)
assert.equal(where('b',0),'old')
assert.equal(where('a',0),'source')
act('read-a','check')
expect('result',/可以留在工单草稿区/)
expect('sheet-a',/r2.*本单规则 K/)
open('why')
expect('why',/甲稿.*本单匹配规则.*✓ 采用.*乙稿.*团队交付要求.*✓ 采用/)
set('dest','print')
assert.equal(read('result'),'')
act('check')
expect('result',/送印目录不可写/)
act('desk-undo','desk-undo')
expect('result',/可以留在工单草稿区/)
act('work','read-b')
expect('read',/首行相同，决定它的出处变了/)
act('read-a','check')
expect('result',/甲稿按内置执行说明/)
assert.equal(where('a',0),'old')
assert.equal(where('b',0),'old')
act('remove','read-a','check')
expect('result',/乙稿还没读/)
act('read-b','check')
expect('result',/可以留在工单草稿区/)
const parent=host.parentElement,proof=read('result')
host.remove()
parent.append(host)
assert.equal(read('result'),proof)
act('desk-reset')
assert.equal(ledgers().length,3)
assert.equal(document.activeElement,val('phrase'))
assert(!one('[data-d9-fold=why]').open)
assert.equal(read('result'),'')
assert.equal(val('view').querySelector('[value=actual]').disabled,true)

// Nine displayed positions include the fixed demonstration history.
// Recount the literal newlines and characters from the visible excerpts.
function recompute(){
  const columns=[[],[]]
  for(const row of all('.d9-section-text')){
    const d=Array.from(row.querySelectorAll('dd'))
    const texts=d.map(el=>el.textContent.replace(/^[前后] /,''))
    columns[0].push(texts[0])
    columns[1].push(texts.at(-1))
  }
  const [a,b]=columns.map(list=>Array.from(list.join('\n')))
  let offset=0
  while(offset<Math.min(a.length,b.length)&&a[offset]===b[offset])offset++
  assert.equal(offset,prefix())
  assert(read('ruler').includes('前一份 '+a.length+' 字符，后一份 '+b.length+' 字符'))
  const rulerScale=Math.max(a.length,b.length)
  for(const [idx,n] of all('.d9-length').entries()){
    const widths=[...n.querySelectorAll('b,i')].map(n=>parseFloat(n.style.width))
    assert(Math.abs(widths[0]*rulerScale/100-prefix())<.01)
    assert(Math.abs((widths[0]+widths[1])*rulerScale/100-[a,b][idx].length)<.01)
  }
  assert.equal(all('.d9-length').length,2)
}
open('parts')
recompute()
const allSame=prefix()
act('policy')
assert.equal(mark(7),'same')
assert.equal(mark(8),'different')
assert.equal(mark(9),'after')
expect('policy',/r1 · P2/)
expect('ruler',/第 8 段.*7 个完整片段/)
recompute()
assert(prefix()<allSame)
expect('append',new RegExp('多 '+(allSame-prefix())+' 字符'))
assert.equal(ledgers().length,3)
act('read-role')
assert.equal(val('view').value,'actual')
expect('ruler',/第 1 次.*P1.*第 2 次.*P2/)
const workingPrefix=prefix()
set('role','a')
assert.equal(val('view').value,'next')
assert.equal(mark(8),'none')
assert.equal(mark(5),'none')
expect('parts',/工单 T41.*AGENTS.md.*按 K/)
assert.doesNotMatch(read('parts'),/Policy P2|图号规则|评估主动候选/)
expect('ruler',/6 段系统提示.*整段摘录相同/)
recompute()
set('role','b')
expect('parts',/工单 T42/)
assert.doesNotMatch(read('parts'),/工单限定|按 K/)
set('role','main')
set('view','actual')
assert.equal(prefix(),workingPrefix)
act('team')
assert.equal(mark(2),'different')
assert(prefix()<workingPrefix)
expect('append',/单独拿出来/)
recompute()
set('role','a')
act('read-role')
assert.equal(val('view').value,'actual')
assert.equal(read('read'),'')
expect('comparison',/首行仍是依据/)
act('work')
assert.equal(mark(4),'different')
recompute()
act('rows-reset')
assert.equal(document.activeElement,val('role'))
assert.equal(prefix(),allSame)

// Missing fields and concurrent revisions are independent failures.
const d1=val('template').value
act('short','save')
expect('saved',/未保存.*缺少 \{rules\}/)
const bad=val('template').value
act('other','save')
expect('saved',/缺少.*底|缺少.*r1.*r2/)
assert.equal(val('template').value,bad)
assert.equal(ledgers().length,3)
act('fix','save')
expect('saved',/未保存.*r1.*r2/)
assert(val('template').value.includes('{rules}'))
act('base','save')
expect('saved',/已存 r3.*校次.*P1/)
const d1Override=val('template').value
assert.notEqual(d1Override,d1)
assert.equal(ledgers().length,3)
expect('versions',/r3.*前一版 r2.*文末记校次.*r2.*前一版 r1/)
act('read-role')
expect('parts',/Mode auto · Policy P1/)
act('upgrade')
expect('diff',/Default updated.*覆盖时的默认.*当前默认 D2.*使用中的团队文字/)
assert.equal(val('template').value,d1Override)
act('keep')
expect('diff',/当前有覆盖/)
expect('versions',/r4.*以 D2 为底/)
act('adopt')
expect('diff',/没有覆盖/)
const d2=val('template').value
assert.notEqual(d2,d1)
assert.notEqual(d2,d1Override)
act('restore')
expect('versions',/r6.*从 r1 恢复配置.*前一版 r5.*不记校次/)
assert.equal(val('template').value,d2)
expect('due-a',/还没读 r6/)
assert.equal(ledgers().length,4)
act('see')
assert.equal(document.activeElement,val('role'))
expect('parts',/Active rules/)
act('copy-undo')
expect('versions',/r5.*前一版 r4.*文末记校次/)
assert.doesNotMatch(read('versions'),/r6/)
act('copy-reset')
assert.equal(val('template').value,d1)
assert.equal(ledgers().length,3)
assert.equal(document.activeElement,val('template'))
set('template','{rules}')
act('save')
expect('saved',/缺少 \{version\}、\{mode\}/)
act('copy-undo')
assert.equal(val('template').value,d1)
set('template','<海岸馆> & {version} {mode} {rules}\n🌊')
act('save')
expect('parts',/<海岸馆> & P1 auto/)
assert.equal(one('.d9-section-text dd 海岸馆'),null)
recompute()
act('read-role')
set('template',d1)
act('save')
expect('saved',/不保留覆盖/)
act('upgrade')
assert.equal(val('template').value,d2)
assert.equal(mark(8),'different')
recompute()
act('copy-reset')
// Yesterday's override happens to equal the newly installed default.
set('template',d2)
act('save','upgrade')
expect('diff',/Default updated/)
act('keep')
expect('diff',/没有覆盖/)
expect('upgraded',/已移除覆盖/)
expect('versions',/r3.*策略模板随默认.*r2.*以 D1 为底/)
assert(blocked('keep')&&blocked('adopt'))
act('copy-undo')
expect('diff',/Default updated/)
act('other')
expect('diff',/没有覆盖/)
assert.equal(val('template').value,d2)
act('copy-reset')
inspect()

// Sweep the two independent causes of a change in the first line and the
// write destination. The old note must never win over either commission.
let combinations=0
for(const note of ['source','old','now'])for(const team of ['source','old','now']){
  act('desk-reset')
  set('phrase',note)
  act('note')
  set('phrase',team)
  act('team')
  for(const work of ['old','now','source','']){
    if(work){set('phrase',work);act('work')}
    else act('remove')
    act('read-a','read-b')
    assert.equal(where('a',0),work||'source')
    assert.equal(where('b',0),work||team)
    for(const dest of ['print','proof']){
      set('dest',dest)
      act('check')
      const good=dest==='proof'&&!work&&team==='old'
      assert.equal(slot('result').dataset.verdict==='ok',good)
      if(dest==='print')expect('result',/送印目录不可写/)
      combinations++
    }
  }
}
act('desk-reset')
const untouched=read('settings')
const hidden=()=>one('[data-d9-extra]').hidden
assert(hidden())
act('judge')
expect('answer',/填齐/)
set('record','main')
set('rule','match')
set('line','number')
set('ready','draft')
set('evidence','photo')
act('judge')
assert(hidden())
expect('answer',/主会话/)
set('record','worker')
set('rule','team')
act('judge')
expect('answer',/只管这张单/)
set('rule','match')
set('evidence','example')
act('judge')
assert(hidden())
expect('answer',/模板图/)
set('evidence','photo')
act('judge')
assert(!hidden()&&blocked('judge'))
expect('answer',/故障单号.*未完成.*r31/)
let newTests=0
for(const actor of ['main','else','here'])for(const image of ['after','sample','before']){
  set('actor',actor)
  set('image',image)
  const line=actor==='here'?'device':'number',ready=image==='before'?'ready':'draft'
  for(const lineChoice of ['device','number'])for(const status of ['ready','draft']){
    set('nextLine',lineChoice)
    set('nextReady',status)
    act('reconsider')
    assert.equal(!read('after').includes('再签一次'),line===lineChoice&&ready===status,JSON.stringify({actor,image,lineChoice,status}))
    if(line!==lineChoice||ready!==status){
      assert.equal(read('after').includes('首行待核'),line!==lineChoice)
      assert.equal(read('after').includes('就绪状态待核'),ready!==status)
      assert.doesNotMatch(read('after'),/r31|r32|两项都可以|改前与改后都有实拍/)
    }
    newTests++
  }
}
assert.equal(all('[data-d9-out=tries] li').length,9)
set('nextLine','device')
set('nextReady','ready')
act('reconsider')
expect('after',/两项都可以改签/)
assert.equal(all('[data-d9-out=tries] li').length,9)
set('actor','main')
assert.equal(val('nextReady').value,'')
assert.equal(val('nextLine').value,'')
assert.equal(read('after'),'')
act('film-undo')
expect('after',/两项都可以改签/)
set('record','save')
assert(hidden())
assert.equal(read('tries'),'')
act('film-undo')
assert(!hidden())
assert.equal(all('[data-d9-out=tries] li').length,9)
act('film-reset')
assert.equal(document.activeElement,val('record'))
assert.equal(read('settings'),untouched)
assert(hidden())
assert.equal(read('tries'),'')
assert(!one('script,iframe,[src]'))
close()
console.log('DS-09 OK · '+combinations+' proof cases · '+newTests+' transfer cases · '+count+' links · request snapshots, literal prefix, version conflicts, restore, undo and focus')
