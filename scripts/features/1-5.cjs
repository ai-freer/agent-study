'use strict'
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const {one,all,host,window,click,change,assert,close,inspect,document}=require('./harness.cjs')('1-5')
const button=k=>one('[data-ev-act="'+k+'"]')
const input=k=>one('[name="ev-'+k+'"]')
const view=k=>one('[data-ev-view="'+k+'"]')
const more=k=>one('[data-ev-more="'+k+'"]')
const row=i=>one('[data-ev-line="'+i+'"]')
const read=el=>el.textContent.replace(/\s+/g,' ').trim()
const text=k=>read(view(k))
const expect=(k,re)=>assert.match(text(k),re,k+' did not match '+re+' in '+text(k))
const locked=k=>button(k).getAttribute('aria-disabled')==='true'
const visible=el=>el&&!el.closest('[hidden]')&&!el.disabled
const seen=el=>assert(visible(el),'unavailable '+el?.outerHTML.slice(0,90))
const go=(...keys)=>{
  for(const k of keys){
    const b=button(k)
    seen(b)
    assert(!locked(k),'blocked '+k)
    b.focus()
    click(b)
    assert(!document.activeElement.closest('[hidden]'),'focus lost to a hidden control')
  }
}
const look=i=>{row(i).focus();click(row(i));assert.equal(row(i).getAttribute('aria-pressed'),'true')}
function set(k,v){
  const el=input(k)
  seen(el)
  if(el.type==='checkbox'?el.checked===v:el.value===v)return
  el.focus()
  change(el,v)
  assert.equal(el,input(k),'field replaced '+k)
  assert.equal(document.activeElement,el,k+' moved focus')
  assert.equal(el.type==='checkbox'?el.checked:el.value,v,k+' lost value')
}
function toggle(k){
  const summary=more(k).querySelector('summary')
  seen(summary)
  click(summary)
}
function docLinks(){
  const records=new Map(),pages=new Set()
  const wanted={
    '#source/OAI-02/s2-2':/录制.*视频/,
    '#source/OAI-02/s2-4':/PRODUCT_SENSE/,
    '#source/OAI-06/s4':/视频/,
    '#source/OAI-06/s9-2':/吞吐|返工|分母/,
    '#source/Anth-12/s2-1':/Outcome/,
    '#source/Anth-10/s2-1':/原创性/,
    '#source/Anth-10/s3-1':/美术馆|博物馆/,
    '#source/Anth-25/s2-5':/事实论断.*审美判断/,
    '#source/Anth-25/s2-6':/Token/,
    '#source/Anth-21/s2-2':/4\.5.*4\.6.*89%.*准确率/,
    '#learn/1/5/sec-5-1':/三层/,
    '#learn/1/5/sec-5-2':/断连/,
    '#learn/1/5/sec-5-3':/创意/,
    '#learn/1/4/sec-4-2':/改口/,
    '#learn/1/10/sec-10-1':/版本未知/,
    '#learn/1/10/sec-10-2':/3\.2\.0/
  }
  for(const a of all('a[href]')){
    const href=a.getAttribute('href'),chunks=href.split('/')
    assert(Object.hasOwn(wanted,href),'not checked '+href)
    const key=chunks.length===4?chunks[1]+'-'+chunks[2]:chunks[1],id=chunks.at(-1)
    if(!records.has(key)){
      const ctx={window:{STUDY:{}}}
      vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../../site/library',key+'.js'),'utf8'),ctx)
      records.set(key,ctx.window.STUDY[key].parts)
    }
    const part=records.get(key).find(p=>p.id===id||p.id===id.split('-')[0])
    assert(part,'missing part '+href)
    const fragment=document.createElement('div')
    fragment.innerHTML=part.html
    let excerpt=part.label+' '+read(fragment)
    if(part.id!==id){
      const h=fragment.querySelector('#'+id)
      assert(h?.matches('h3,h4'),'unknown subsection '+href)
      excerpt=h.textContent
      for(let n=h.nextElementSibling;n&&n.tagName!==h.tagName;n=n.nextElementSibling)excerpt+=n.textContent
    }
    assert.match(excerpt,wanted[href],href)
    pages.add(href)
  }
  assert.equal(pages.size,Object.keys(wanted).length)
  return pages.size
}
const countLinks=docLinks()
assert.deepEqual(Array.from(window.studyFeatures['1-5'].menu,a=>a[0]),all('section').map(s=>s.id))
assert.equal(all('button[data-ev-act]').length,new Set(all('button[data-ev-act]').map(e=>e.dataset.evAct)).size)
assert.equal(all('select,input').length,new Set(all('select,input').map(e=>e.name)).size)
assert(!one('form,[src],[onchange],[oninput],iframe'))
assert.equal(row(2).getAttribute('aria-pressed'),'true')
expect('leaf',/B·1.*分发/)
assert(locked('edit-undo')&&locked('book-undo')&&locked('owner'))
assert(!visible(button('open-copy'))&&!visible(button('recite')))
click(button('edit-undo'))
click(button('owner'))
expect('decision',/还没留下/)
go('read')
expect('binding',/丙、丁/)
assert.match(read(row(2)),/引错了/)
assert.match(read(row(3)),/范围过大/)
go('bind')
expect('binding',/暂时不能/)
go('repair')
assert.equal(document.activeElement,row(2))
set('word','absent')
expect('clue',/有据/)
set('word','new')
set('cite','ticket')
expect('clue',/引错了/)
set('word','complaint')
expect('clue',/有据/)
set('word','new')
set('cite','device')
expect('clue',/有据/)
go('repair')
assert.equal(document.activeElement,row(3))
for(const k of ['test','device','release','merge','ticket']){
  set('cite',k)
  expect('clue',/范围过大/)
}
set('cite','test')
assert.equal(view('leaf').querySelectorAll('svg').length,2)
set('word','desk')
expect('clue',/有据/)
go('bind','open-copy','owner')
assert(locked('owner')&&locked('bind'))
assert(more('old').open)
expect('decision',/限|只准/)
expect('front',/另批了一次/)
expect('archive',/内部演练/)
const oldText=()=>read(view('archive').querySelector('ol'))
const old=oldText(),base=text('front')
const parent=host.parentElement
host.remove()
parent.append(host)
assert.equal(oldText(),old)
assert.equal(text('front'),base)
set('device','old')
expect('front',/旧版 3\.2\.0/)
expect('decision',/旧稿|不能沿用/)
assert.doesNotMatch(text('front'),/另批/)
assert.equal(oldText(),old)
assert.match(read(row(2)),/C·1.*旧引文/)
assert.match(read(row(3)),/D·1.*有据/)
go('return')
expect('leaf',/C·1.*3\.2\.1.*C·2.*3\.2\.0/)
go('recite')
assert.equal(document.activeElement,input('cite'))
expect('clue',/和原件不符/)
go('bind')
expect('binding',/暂时不能/)
set('word','old')
go('bind')
expect('archive',/未附例外/)
assert.notEqual(oldText(),old)
const recent=oldText()
assert(visible(input('visit')))
const firstCopy=input('visit').options[1].value
set('visit',firstCopy)
assert.equal(oldText(),old)
expect('archive',/内部演练决定|内部演练/)
assert.match(text('archive'),/历史副本/)
assert.doesNotMatch(text('front'),/另批/)
set('visit','latest')
assert.equal(oldText(),recent)
expect('archive',/与现稿同版/)
assert(!locked('owner'))
go('book-undo')
assert.equal(oldText(),old)
go('edit-undo','edit-undo','edit-undo','edit-undo')
assert.equal(oldText(),old)
assert.equal(text('front'),base)
assert(locked('owner'))
go('meeting-reset')
assert(!more('old').open&&!more('files').open&&locked('edit-undo'))
assert.equal(document.activeElement,input('device'))
inspect()

// Marking an old excerpt as current must be explicit even when text
// happens to match again. A citation to E is independent of the device log.
set('cite','device')
set('device','conflict')
go('recite')
set('word','unknown')
expect('clue',/两处记录相反/)
set('device','lost')
expect('clue',/旧引文/)
go('recite')
expect('clue',/没有事发版本/)
set('device','new')
go('recite')
set('word','new')
set('device','old')
set('device','new')
assert.match(read(row(2)),/旧引文/)
go('recite')
expect('clue',/有据/)
set('cite','ticket')
set('word','complaint')
const fact=read(row(2))
set('device','conflict')
assert.equal(read(row(2)),fact)
go('edit-reset')
inspect()

// Check both axes of the device diagnosis. An undecided author may have
// overlooked a settled fact. A missing field cannot reveal how they guessed.
const claimResponses={
  new:{new:/有据/,old:/你写的是旧版.*321/,unknown:/原因未明，版本已经/},
  old:{new:/事后升级/,old:/有据/,unknown:/能确定为 3\.2\.0/},
  lost:{new:/空的.*无法证明.*3\.2\.1/,old:/空的.*无法证明.*3\.2\.0/,unknown:/没有事发版本/},
  conflict:{new:/3\.2\.1.*附件.*3\.2\.0/,old:/3\.2\.0.*客服登记.*3\.2\.1/,unknown:/记录相反/}
}
for(const [device,cases] of Object.entries(claimResponses)){
  go('edit-reset');set('device',device);set('cite','device')
  for(const [word,feedback] of Object.entries(cases)){
    set('word',word);expect('clue',feedback)
    if(word==='unknown')assert.doesNotMatch(text('clue'),/事后升级/)
    if(device==='lost')assert.doesNotMatch(text('clue'),/发布时间/)
  }
}
set('cite','release')
expect('clue',/不代表其他材料/)
set('word','complaint')
expect('clue',/当事人/)
go('edit-reset')

// Every combination of intake coverage, device status, trial and denominator.
// Varying a test must affect the short view, including when C already says 321.
let combinations=0
for(const device of ['new','old','lost','conflict']){
  for(const test of ['desk','none','phone','fail']){
    go('edit-reset')
    set('device',device)
    set('test',test)
    look(2)
    set('cite','device')
    set('word',({lost:'unknown',conflict:'unknown'})[device]||device)
    look(3)
    if(visible(button('recite')))go('recite')
    set('word',test==='phone'?'mobile':test)
    if(test==='none')assert.equal(view('leaf').querySelectorAll('svg').length,0)
    else assert.equal(view('leaf').querySelectorAll('svg').length,2)
    go('read')
    expect('binding',/四句话都能/)
    toggle('ledger')
    for(const feed of ['full','down','more']){
      set('feed',feed)
      for(const unit of ['events','receipts']){
        set('unit',unit)
        const extra=Number(feed==='more')
        const cases=unit==='events'?1+extra:2+extra
        assert.equal(all('[data-ev-view=journal] .ev-log>li').length,3+extra)
        assert.equal(all('[data-ev-view=journal] .ev-log em').filter(n=>read(n)==='计入').length,cases)
        assert.equal(text('journal').includes('并入 17'),unit==='events')
        assert.equal(read(view('journal').querySelector('.ev-ribbon span')),'已读 13:00 至 '+(feed==='down'?'14:55':'15:00'))
        assert.equal(text('front').includes('五分钟缺记录'),feed==='down')
        assert.equal(text('journal').includes('单 20'),feed==='more')
        assert.equal(text('front').includes('尝试 92'),feed==='more')
        assert(text('front').includes(text('count')))
        expect('front',{new:/手机事发时用 3\.2\.1/,old:/旧版 3\.2\.0/,lost:/缺少事发版本/,conflict:/两种记录/}[device])
        expect('front',{desk:/桌面复测一次未卡住/,none:/3\.2\.1 尚未复测/,phone:/同型手机测了一次，未卡住/,fail:/同型手机复测时仍卡住/}[test])
        assert.equal(text('front').includes('保留小范围'),device==='old'&&test==='phone'&&feed==='full')
        assert.equal(text('front').includes('暂停新增'),test==='fail')
        assert.doesNotMatch(text('front'),/已修复|全体恢复|全部解决/)
        combinations++
      }
    }
    inspect()
  }
}
go('edit-reset')
assert(!more('ledger').open)

// An editor can move any zero, one or two rows. The audience cannot use
// backstage or unread material. The two layouts always share the same set.
const rows=k=>all('[data-ev-layout='+k+'] li')
const hidden=sel=>!!one(sel).closest('[hidden]')
const onSlide=k=>rows(k).map(el=>Number(el.dataset.evCard))
const shown=k=>rows(k).filter(el=>el.dataset.evSeen==='true').map(el=>Number(el.dataset.evCard))
const tipIncludes=(tag,word)=>assert(text('feedback').includes(tag+' · 按'+word),text('feedback'))
assert.deepEqual(onSlide('team'),[2,3,0,1])
assert.deepEqual(onSlide('time'),[0,1,2,3])
assert(locked('cover')&&locked('keep')&&locked('restore'))
click(button('cover'))
assert(hidden('[data-ev-blind]'))
set('trim-0',true)
go('pick-time','keep','cover')
assert(hidden('[data-ev-slides]'))
assert.equal(document.activeElement,input('answer'))
assert.doesNotMatch(text('kept'),/研发|移出/)
go('recall')
expect('feedback',/请先/)
assert.equal(text('comparison'),'')
set('answer','yes')
set('proof-0',true)
set('proof-2',true)
go('recall')
tipIncludes('乙','时间')
expect('feedback',/研发不在.*漏了能用的发布/)
assert.doesNotMatch(text('feedback'),/复述和依据都对/)
set('proof-0',false)
assert.equal(text('comparison'),'')
set('proof-1',true)
go('recall')
expect('feedback',/复述和依据都对.*发布 → 客服/)
expect('comparison',/甲.*依据不足.*发布排在后面/)
set('answer','test')
go('recall')
expect('feedback',/已经复现/)
set('purpose','work')
assert(!hidden('[data-ev-slides]'))
assert.equal(input('answer').value,'')
assert.equal(text('comparison'),'')
expect('feedback',/议题变了/)
go('cover')
assert.equal(text('earlier'),'')
assert.equal(all('[data-ev-blind] input:checked').length,0)
set('answer','one')
set('proof-2',true)
go('recall')
expect('feedback',/不足以支持.*测试排在后面/)
expect('comparison',/甲.*依据齐全.*测试要补手机/)
set('answer','blank')
go('recall')
expect('feedback',/找对了缺口/)
go('uncover','pick-team','cover')
assert.equal(text('earlier'),'')
set('answer','one')
set('proof-none',true)
set('proof-2',true)
assert(!input('proof-none').checked)
set('proof-3',true)
go('recall')
tipIncludes('甲','小组')
expect('feedback',/复述和依据都对/)
expect('comparison',/乙.*依据不足.*排在后面/)
set('reach','all')
assert(!hidden('[data-ev-slides]'))
set('trim-3',true)
assert.deepEqual(onSlide('team'),[2,1])
assert.deepEqual(onSlide('time'),[1,2])
assert(input('trim-2').disabled&&input('trim-1').disabled)
click(input('trim-1'))
assert(!input('trim-1').checked)
go('cover')
set('answer','blank')
set('proof-2',true)
go('recall')
expect('feedback',/缺口.*测试移到/)
expect('comparison',/取回留稿.*乙.*依据齐全/)
go('restore')
assert.equal(document.activeElement,button('pick-time'))
assert.equal(input('purpose').value,'work')
assert.equal(input('reach').value,'all')
assert.deepEqual(shown('time'),[1,2,3])
assert.equal(text('comparison'),'')
go('slide-undo')
assert(hidden('[data-ev-slides]'))
expect('feedback',/测试移到/)
go('slide-reset')
assert(!hidden('[data-ev-slides]')&&hidden('[data-ev-blind]'))
assert.equal(input('purpose').value,'expand')
assert.equal(input('reach').value,'first')
assert.equal(document.activeElement,input('purpose'))
assert(locked('restore')&&locked('slide-undo'))
assert.equal(text('comparison'),'')
assert.equal(text('earlier'),'')
let layouts=0
for(let mask=0;mask<16;mask++){
  const omitted=[0,1,2,3].filter(i=>(mask&(1<<i))!==0)
  if(omitted.length>2)continue
  go('slide-reset')
  for(const i of omitted)set('trim-'+i,true)
  for(const [key,order] of [['team',[2,3,0,1]],['time',[0,1,2,3]]]){
    go('pick-'+key)
    const sheet=order.filter(i=>!omitted.includes(i))
    assert.deepEqual(onSlide(key),sheet)
    for(const reach of ['first','all'])for(const task of ['work','expand']){
      set('reach',reach)
      set('purpose',task)
      const available=sheet.slice(0,reach==='first'?2:4)
      const need=task==='work'?[2,3]:[1,2]
      const proof=need.filter(i=>available.includes(i))
      assert.deepEqual(shown(key),available)
      go('cover')
      assert.equal(text('comparison'),'')
      assert.equal(text('earlier'),'')
      assert.doesNotMatch(text('feedback'),/依据齐全|依据不足|能完成|排在后面/)
      set('answer',proof.length<2?'blank':task==='work'?'one':'yes')
      if(proof.length)for(const i of proof)set('proof-'+i,true)
      else set('proof-none',true)
      go('recall')
      expect('feedback',proof.length<2?/找对了缺口/:/复述和依据都对/)
      assert.equal(text('feedback').includes('移到了备查页'),need.some(i=>omitted.includes(i)))
      assert.equal(text('feedback').includes('排在后面'),need.some(i=>sheet.includes(i)&&!available.includes(i)))
      assert.equal(text('feedback').includes('甲 · 按小组'),key==='team')
      const other=onSlide(key==='team'?'time':'team').slice(0,reach==='first'?2:4)
      assert.equal(text('comparison').includes('依据齐全'),need.every(i=>other.includes(i)))
      go('uncover')
      layouts++
    }
  }
}
assert.equal(layouts,88)
go('slide-reset')
// A listener can only cite the part the editor actually showed. Keep the
// chronological order fixed as all six possible lead pairs change on A.
go('pick-time','cover')
set('answer','test');set('proof-1',true);go('recall')
expect('feedback',/没有读到客服或测试/)
assert.doesNotMatch(text('feedback'),/客服收到|手机待测|桌面跑通/)
go('uncover','pick-team')
set('front','rc');go('keep')
set('front','cs')
assert.deepEqual(shown('team'),[2,3])
go('restore')
assert.deepEqual(shown('team'),[1,2])
go('slide-undo')
assert.deepEqual(shown('team'),[2,3])
let witness=0
for(const [pair,lead] of [['cs',[2,3]],['rc',[1,2]],['rd',[0,1]],['dc',[0,2]],['dt',[0,3]],['rt',[1,3]]]){
  set('front',pair)
  assert.deepEqual(shown('team'),lead)
  assert.deepEqual(shown('time'),[0,1])
  for(const task of ['expand','work']){
    set('purpose',task)
    go('cover')
    set('answer',task==='expand'?'test':'three')
    for(const proof of [0,1,2,3,'none']){
      if(proof!=='none')set('proof-none',true)
      set('proof-'+proof,true);go('recall')
      const msg=text('feedback')
      assert.equal(msg.includes('客服收到报障'),lead.includes(2))
      assert.equal(msg.includes('手机待测'),lead.includes(3))
      assert.equal(msg.includes('没有读到客服或测试'),!lead.includes(2)&&!lead.includes(3))
      witness++
    }
    const relevant=(task==='expand'?[1,2]:[2,3]).filter(i=>lead.includes(i))
    for(const i of relevant)set('proof-'+i,true)
    set('answer',relevant.length===2?task==='expand'?'yes':'one':'blank')
    go('recall')
    expect('feedback',relevant.length===2?/复述和依据都对/:/找对了缺口/)
    go('uncover')
  }
}
assert.equal(witness,60)
go('slide-reset')
assert.deepEqual(shown('team'),[2,3])
inspect()

// The case does not disclose the changed premise before reviewers have
// committed the decision and eliminated the irrelevant evidence.
assert(hidden('[data-ev-twist]'))
go('submit')
expect('verdict',/先给/)
set('plan','ok')
set('edit',true)
set('last',true)
go('submit')
expect('verdict',/交接/)
set('sent',true)
go('submit')
expect('verdict',/哪些条件/)
set('trial',true)
go('submit')
expect('verdict',/第|14:00/)
set('last',false)
go('submit')
expect('verdict',/时间线/)
set('edit',false)
go('submit')
expect('verdict',/同名字幕/)
set('plan','bad')
go('submit')
expect('verdict',/嵌在片里/)
set('plan','wait')
go('submit')
assert(!hidden('[data-ev-twist]'))
go('sign')
expect('signed',/同时/)
for(const [choice,expectation] of [['log',/导出成功/],['side',/改变交付/],['two',/第三句缺席/],['all',/可以签/]]){
  set('flip',choice)
  assert.equal(input('final').value,'')
  assert.equal(text('signed'),'')
  set('final','ok')
  go('sign')
  expect('signed',expectation)
  if(choice==='two'){
    set('final','bad')
    go('sign')
    expect('signed',/可以据此退回/)
  }
}
set('trial',false)
assert(hidden('[data-ev-twist]'))
expect('verdict',/已改/)
assert.equal(text('signed'),'')
go('film-undo')
assert.equal(document.activeElement,button('film-undo'))
assert(!hidden('[data-ev-twist]'))
expect('signed',/可以签/)
go('film-reset')
assert.equal(input('plan').value,'')
assert.equal(all('.ev-transfer input:checked').length,0)
assert(hidden('[data-ev-twist]')&&locked('film-undo'))
assert.equal(text('binding'),'')
assert.equal(input('test').value,'desk')
close()
console.log('1-5 OK · '+combinations+' source combinations · '+countLinks+' checked references · '+layouts+' layout trials · '+witness+' witness cases · 12 C diagnoses · editions and screening')
