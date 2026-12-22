'use strict'
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const open=require('./harness.cjs')
const {one,all,host,window,document,click,change,assert,inspect,close}=open('Goog-05')
const control=key=>one('[name="kc-'+key+'"]')
const button=key=>one('[data-kc="'+key+'"]')
const slot=key=>one('[data-kc-out="'+key+'"]')
const read=node=>node.textContent.replace(/\s+/g,' ').trim()
const txt=key=>read(slot(key))
const expect=(key,exp)=>assert.match(txt(key),exp,key+' = '+txt(key))
const shown=el=>el&&!el.closest('[hidden]')&&!el.disabled
const locked=key=>button(key).getAttribute('aria-disabled')==='true'
function go(...keys){
  for(const k of keys){
    const el=button(k)
    assert(shown(el)&&!locked(k),'unavailable button '+k)
    el.focus()
    click(el)
    assert(!document.activeElement.closest('[hidden]'),'hidden focus after '+k)
    assert.notEqual(document.activeElement,document.body,'lost focus after '+k)
  }
}
function set(k,v){
  const el=control(k)
  assert(shown(el),'unavailable field '+k)
  const get=()=>el.type==='checkbox'?el.checked:el.value
  const wanted=el.type==='checkbox'?v:String(v)
  if(get()===wanted)return
  el.focus()
  change(el,v)
  assert.equal(el,control(k),'replaced '+k)
  assert.equal(el,document.activeElement,'lost focus '+k)
  assert.equal(get(),wanted,'lost value '+k)
}
const fold=k=>one('[data-kc-fold="'+k+'"]')
const route=key=>read(slot('routes').querySelector('[data-kc-id="'+key+'"]'))
const latest=()=>one('[data-kc-out="newest"] [data-kc-receipt]')
const answer=()=>read(latest())
const notes=()=>all('[data-kc-out=receipts] [data-kc-receipt]')
const sumSlot=()=>Number(latest().querySelector('.kc-arithmetic strong')?.textContent||0)
const amount=n=>assert.equal(sumSlot(),n,answer())
const mainContent=()=>[...host.querySelectorAll('section:not(#kc-van)')].map(read).join('|')
const vanContent=()=>read(one('#kc-van'))
function checkSources(){
  const expected={
    '#source/Goog-05/s1':/EMEA/,
    '#source/Goog-05/s2-1':/85%/,
    '#source/Goog-05/s2-2':/IAM.*OKF/,
    '#source/Goog-05/s2-3':/Token|token/,
    '#source/Goog-05/s3-1':/33%.*75%/,
    '#source/Goog-05/s3-2':/Configuring an enrichment/,
    '#source/Goog-05/s6':/校准/,
    '#source/Goog-04/s2-3':/Query Blueprints/,
    '#source/OAI-10/s2-7':/HALO/,
    '#source/Anth-24/s2-4':/Transcript/,
    '#learn/1/7/sec-7-3':/适用报表/,
    '#learn/2/3/sec-3-6':/撤回/,
    '#learn/0/3/sec-3-2':/Knowledge Catalog/
  }
  const paths=new Set()
  for(const a of all('a[href]')){
    const url=a.getAttribute('href')
    assert(expected[url],url)
    if(paths.has(url))continue
    paths.add(url)
    const [,source,ch,sec]=url.split('/')
    const name=sec?source+'-'+ch:source,id=sec||ch
    const ctx={window:{STUDY:{}}}
    vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../../site/library',name+'.js'),'utf8'),ctx)
    const article=ctx.window.STUDY[name].parts.find(p=>p.id===id||p.id===id.split('-')[0])
    assert(article,url)
    const body=document.createElement('div')
    body.innerHTML=article.html
    let block=article.label+read(body)
    if(article.id!==id){
      const title=body.querySelector('#'+id)
      assert(title?.matches('h3,h4'),url)
      block=read(title)
      for(let n=title.nextElementSibling;n&&n.tagName!==title.tagName;n=n.nextElementSibling)block+=read(n)
    }
    assert.match(block,expected[url],url)
  }
  assert.equal(paths.size,Object.keys(expected).length)
  return paths.size
}
const refs=checkSources()
let lastCentered=null
window.HTMLElement.prototype.scrollIntoView=function(opts){
  if(opts?.block==='center')lastCentered=this
}
assert.deepEqual(Array.from(window.studyFeatures['Goog-05'].menu,e=>e[0]),all('section').map(el=>el.id))
assert.equal(all('input,select').length,new Set(all('[name]').map(el=>el.name)).size)
assert.equal(all('button').length,new Set(all('button').map(el=>el.dataset.kc)).size)
assert(!one('form,iframe,[src],[onchange],[oninput],script'))
const first=mainContent(),vanFirst=vanContent()
assert(!txt('newest')&&!txt('results')&&!txt('comment')&&!txt('verdict'))
assert(locked('book-undo')&&locked('policy-undo')&&locked('ask-undo')&&locked('van-undo'))
assert.equal(control('threshold').value,'85')
assert(shown(button('submit'))&&!shown(button('approve')))
assert(locked('import')&&locked('revert'))
expect('routes',/4 \/ 6/)
assert.match(route('remove'),/99%.*删除须人审/)
assert.match(route('formula'),/91%.*可自动采用/)
assert.match(route('join'),/96%.*可自动采用/)
assert.match(route('enum'),/分数不足/)
go('run')
expect('results',/C 60.*核定 60.*提议相符/)
expect('run-message',/没考到/)
set('split',true)
assert.equal(txt('results'),'')
go('run')
expect('results',/120 − 9 − 6.*105.*120.*105/)
expect('run-message',/旧季还没查/)
set('prior',true)
set('sales',true)
go('run')
expect('results',/A 100 − 8.*92.*100.*100.*差 8/)
expect('results',/销售 S1.*180.*相符/)
expect('run-message',/4 道题里有 1 道不符/)
go('show-plan')
assert.equal(document.activeElement,control('threshold'))
for(const [limit,n] of [[50,5],[74,5],[75,4],[88,4],[89,3],[91,3],[92,2],[95,2],[96,2],[97,1],[98,0],[99,0]]){
  set('threshold',limit)
  assert.equal(control('threshold').getAttribute('aria-valuetext'),limit+'%')
  assert.equal(one('[data-kc-level]').textContent,limit+'%')
  assert.equal(all('[data-kc-out=routes] li strong').filter(el=>read(el)==='可自动采用').length,n)
  assert.equal(route('formula').includes('可自动采用'),limit<=91)
  assert.equal(route('join').includes('可自动采用'),limit<=96)
  assert.match(route('remove'),/删除须人审/)
}
set('threshold',85)
set('auto',false)
expect('routes',/0 \/ 6/)
set('auto',true)
set('protect',true)
expect('routes',/2 \/ 6/)
assert.match(route('formula'),/影响计算/)
assert.match(route('join'),/影响计算/)
set('protect',false)
set('verify',true)
assert.match(route('formula'),/复算不符/)
assert.match(route('join'),/金额重复/)
go('back-tests')
assert.equal(document.activeElement,control('empty'))
const tests=['empty','split','prior','sales']
for(let mask=0;mask<16;mask++){
  tests.forEach((k,i)=>set(k,!!(mask&(1<<i))))
  go('run')
  if(mask===0){
    expect('run-message',/先选/)
    assert.equal(txt('results'),'')
    assert.match(route('formula'),/没有选题/)
    assert.match(route('join'),/没有选题/)
  }else{
    assert.equal(all('[data-kc-case]').length,tests.filter(k=>control(k).checked).length)
    assert.equal(route('formula').includes('复算不符'),!!(mask&4))
    assert.equal(route('join').includes('金额重复'),!!(mask&2))
  }
}
go('submit')
assert.equal(document.activeElement,slot('route-message'))
assert(shown(button('approve'))&&!shown(button('submit')))
expect('state',/F1/)
expect('decision',/复算不符/)
const snapshot=txt('snapshot')
go('approve')
expect('review-message',/讨论稿/)
const revisionScroll=[]
for(const k of ['scan','edit'])button(k).scrollIntoView=()=>revisionScroll.push(k)
go('edit')
assert.deepEqual(revisionScroll,['edit'])
assert.equal(txt('results'),'')
go('approve')
expect('review-message',/还没复算/)
go('retest')
set('split',false)
go('run','approve')
expect('review-message',/还少.*同单两笔/)
assert.equal(txt('snapshot'),snapshot)
set('split',true)
go('run','approve')
expect('state',/F2.*第四季.*管家批准/)
expect('log',/H7.*F1 → F2/)
assert(!shown(button('approve')))
const firstApproved=txt('log')
go('scan')
assert.equal(revisionScroll.at(-1),'scan')
expect('version-message',/没有新的变更/)
assert.equal(txt('log'),firstApproved)
go('ask')
amount(165)
set('quarter','3')
go('ask')
amount(100)
assert.equal(notes().length,1)
const archive=read(notes()[0])
go('import','postpone')
assert.equal(read(notes()[0]),archive)
expect('graph',/H8.*F2.*F2/)
expect('review-note',/H8/)
set('quarter','4')
go('ask')
amount(165)
assert.match(answer(),/少了 15/)
go('scan','edit','run','approve')
expect('state',/F3.*2026 年不扣.*H8/)
go('ask')
amount(180)
set('route','bundle')
go('ask')
amount(165)
assert.match(answer(),/副本与源目录版本不同.*少了 15/)
go('import')
expect('newest',/上次回件/)
go('ask')
amount(180)
go('revert')
expect('state',/F4.*撤回到 F1/)
assert(locked('revert'))
go('ask')
amount(180)
assert.match(answer(),/F3.*版本不同/)
go('ask-undo','policy-undo')
assert.equal(lastCentered,button('policy-undo'))
expect('state',/F3.*H8/)
const parent=host.parentElement,beforeDetach=mainContent()
host.remove()
parent.appendChild(host)
assert.equal(mainContent(),beforeDetach)
assert.equal(txt('snapshot'),snapshot)
click(fold('history').querySelector('summary'))
assert(fold('history').open)
go('book-reset')
assert(!fold('history').open)
assert.equal(document.activeElement,control('empty'))
assert.equal(txt('receipts'),'还没有旧回件。')
assert.equal(txt('log').includes('F2'),false)
assert.equal(vanContent(),vanFirst)
inspect()
// A high score is permitted under one policy, including the wrong prior
// quarter when the evaluation only covers one clean current-quarter order.
set('verify',true)
go('submit')
expect('state',/F2.*从第三季起扣.*自动采用/)
expect('results',/C 60/)
go('ask')
amount(165)
assert.match(answer(),/生效期仍不一致/)
set('quarter','3')
go('ask')
amount(92)
assert.match(answer(),/少了 8/)
const badReturn=answer()
go('import','revert','ask')
amount(100)
set('route','bundle')
go('ask')
amount(92)
assert(notes().map(read).includes(badReturn))
go('scan','edit')
set('prior',true)
set('split',true)
go('run')
go('postpone')
assert(!shown(button('approve')))
assert(locked('run'))
expect('review-note',/签发页已变/)
click(button('approve'))
expect('state',/F3.*撤回/)
go('scan','reject')
expect('review-note',/已退回/)
assert(!shown(button('approve')))
go('policy-undo')
assert(shown(button('approve')))
go('policy-reset')
assert.equal(control('threshold'),document.activeElement)
go('scan')
expect('version-message',/冲突/)
assert(shown(button('edit')))
assert(!shown(button('submit')))
assert(!shown(fold('frozen')))
go('reject','book-undo','book-undo')
assert(shown(button('submit')))
set('auto',false)
go('submit','reject')
expect('state',/F1/)
expect('log',/关闭自动发布.*管家退回/)
go('ask-reset')
assert.equal(document.activeElement,control('who'))
// Original receipts must stay on the old version even when a new review
// is interrupted by a rollback. The previous draft cannot be published.
go('submit','scan','edit')
set('prior',true)
set('split',true)
go('run','revert')
expect('review-note',/财务集版本已变/)
assert(!shown(button('approve')))
go('policy-undo','approve')
expect('state',/F3.*管家批准/)
go('book-reset')
set('prior',true)
go('run','submit')
expect('route-message',/没开启按试算拦截/)
go('policy-reset')
go('postpone')
assert(!shown(button('submit')))
assert(locked('run'))
go('scan','edit')
set('prior',true)
set('split',true)
go('run','approve')
expect('state',/F2.*H8/)
go('policy-reset')
// Vary consumer scope, fixed and dynamic selection, access to definitions,
// row permission and quarter independently. Reset each block's old receipts.
let inquiries=0
for(const routeName of ['fixed','sales','search','bundle']){
  for(const who of ['finance','sales','unsaid']){
    go('ask-reset','submit')
    set('route',routeName)
    set('who',who)
    for(const grant of ['both','finance','sales','none'])for(const table of [false,true])for(const q of ['4','3']){
      set('grant',grant);set('table',table);set('quarter',q)
      go('ask')
      const bound=routeName==='sales'?'sales':routeName==='search'?who:'finance'
      const use=bound!=='unsaid'&&(who===bound||who==='unsaid')&&(grant==='both'||grant===bound)
      if(routeName==='search'&&who!=='unsaid'&&grant!=='none'){
        assert.equal(answer().includes('搜索匹配'),use)
        assert.equal(answer().includes('问题指定'),!use)
      }
      if(use&&table){
        const copied=routeName==='bundle'
        amount(bound==='sales'||copied?q==='4'?180:100:q==='4'?165:92)
        assert.match(answer(),bound==='sales'?/S1/:copied?/F1/:/F2/)
      }else{
        assert(!latest().querySelector('.kc-arithmetic'))
        assert.doesNotMatch(answer(),/165|180|92|100|105|120/)
        if(use)assert.match(answer(),/底表没有读取许可/)
        else assert.doesNotMatch(answer(),/F1|F2|S1|底表允许读取/)
      }
      inquiries++
    }
  }
}
assert.equal(inquiries,192)
go('ask-reset')
assert.equal(vanContent(),vanFirst)
const pending=mainContent()
assert(!shown(button('verify-van')))
go('judge')
expect('comment',/恰好两行/)
set('what','village')
set('number','two')
for(let mask=0;mask<16;mask++){
  for(let i=0;i<4;i++)set('row'+i,!!(mask&(1<<i)))
  go('judge')
  const valid=mask===9||mask===10
  assert.equal(shown(button('verify-van')),valid,'proof pair '+mask)
  if(valid){
    assert(locked('judge'))
    expect('comment',/两个村/)
  }else if(mask===3)expect('comment',/同一辆车/)
  else if([5,6,12].includes(mask))expect('comment',/两个不同的村/)
  else expect('comment',/恰好两行/)
}
set('row1',false)
set('row2',false)
for(const [choice,re] of [['car',/两个点/],['all',/排班/],['visits',/停靠/]]){
  set('what',choice)
  go('judge')
  expect('comment',re)
  assert(!shown(button('verify-van')))
}
set('what','village')
set('number','three')
go('judge')
expect('comment',/组合数/)
set('number','two')
go('judge')
go('verify-van')
expect('verdict',/答复和依据/)
set('reply','four')
set('because','visits')
go('verify-van')
expect('verdict',/答复还需改/)
set('reply','method')
set('because','past')
go('verify-van')
expect('verdict',/依据还要改/)
let transfers=0
for(const caller of ['dispatch','charity'])for(const perm of ['both','set','neither','table']){
  set('caller',caller);set('permit',perm)
  assert.equal(control('reply').value,'')
  assert.equal(control('because').value,'')
  assert.equal(txt('verdict'),'')
  const reply=perm==='both'?(caller==='dispatch'?'four':'two'):perm==='set'?'method':perm==='neither'?'pair':'ask'
  const basis=perm==='both'?(caller==='dispatch'?'visits':'sites'):perm==='set'?'form':perm==='neither'?'neither':'missing'
  for(const wrong of ['two','three','four','method','ask','pair'].filter(k=>k!==reply)){
    set('reply',wrong);set('because',basis);go('verify-van')
    const note=txt('verdict')
    assert(note.includes('答复还需改。')&&note.length>12)
    assert.equal(note.includes('车村组合'),wrong==='three')
    assert.equal(note.includes('两项许可都在'),perm==='both'&&['method','ask','pair'].includes(wrong))
    assert.equal(note.includes('来电问'),perm==='both'&&['two','four'].includes(wrong))
    assert.equal(all('[data-kc-out=calls] li').length,transfers)
  }
  if(perm==='neither'||perm==='table'){
    set('reply',perm==='neither'?'ask':'pair');set('because',basis);go('verify-van')
    expect('verdict',/答复还需改/)
    assert.equal(all('[data-kc-out=calls] li').length,transfers)
  }
  set('reply',reply)
  set('because','past')
  go('verify-van')
  expect('verdict',/依据还要改/)
  set('because',basis)
  go('verify-van')
  assert.doesNotMatch(txt('verdict'),/还需改|还要改/)
  transfers++
  assert.equal(all('[data-kc-out=calls] li').length,transfers)
  go('verify-van')
  assert.equal(all('[data-kc-out=calls] li').length,transfers)
}
set('row0',false)
assert(!shown(button('verify-van')))
assert.equal(txt('calls'),'')
go('van-undo')
assert.equal(lastCentered,button('van-undo'))
assert.equal(all('[data-kc-out=calls] li').length,8)
assert.equal(mainContent(),pending)
go('van-reset')
assert.equal(control('row0'),document.activeElement)
assert.equal(vanContent(),vanFirst)
assert.equal(mainContent(),pending)
assert.notEqual(first,'')
close()
console.log('Goog-05 OK · '+refs+' distinct anchors · 12 thresholds · 16 evaluation subsets · '+inquiries+' downstream requests · 16 evidence subsets and '+transfers+' handoffs')
