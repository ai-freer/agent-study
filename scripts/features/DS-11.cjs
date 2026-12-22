'use strict'
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const {host,window,document,one,all,click,change,assert,close,inspect}=require('./harness.cjs')('DS-11')
const button=k=>'[data-d11="'+k+'"]'
const act=(...keys)=>{
  for(const key of keys){
    click(button(key))
    assert(host.contains(document.activeElement),'Focus was not restored after '+key)
  }
}
const displayed=key=>!!one(button(key))
const receipt=section=>one('[data-d11-feedback="'+section+'"]').textContent
const area=id=>one('[data-d11-view="'+id+'"]')
const cases=()=>all('.d11-order dd').map(el=>el.textContent)
const checked=key=>one(button(key)).getAttribute('aria-pressed')==='true'
const match=(section,test)=>assert.match(receipt(section),test)
const row=id=>one('[data-d11-row="'+id+'"] [role="cell"]:last-child').textContent
const status=()=>one('.d11-proof .d11-ribbon span').textContent
const stored=()=>one('.d11-inventory .d11-ribbon span').textContent.trim()
const stage=()=>one('.d11-sign').dataset.d11Stage
const history=name=>one('[data-d11-details="'+name+'"]')
const prediction=()=>one('[data-d11-forecast]')
const recorder=()=>one('.d11-recorder').getAttribute('aria-label')
const jump=()=>one('.d11-policy a')?.hash
const refs=new Set()
function inspectLinks(){
  for(const node of all('a[href]'))refs.add(node.getAttribute('href'))
}
const fresh=()=>{act('rewind');if(displayed('reset-copy'))act('reset-copy')}
const standBy=()=>act('wait-0','guard','hour')
const migrate=()=>act('move','refresh','auth-cli','save-panel','reread')
const approved=()=>{migrate();act('policy-staff','test-copy')}
const probeTask=(id,value)=>click('input[name="d11-'+id+'"][value="'+value+'"]')
const answer=(action,basis,change)=>{
  probeTask('action',action)
  for(const entry of basis)probeTask('basis',entry)
  probeTask('change',change)
  act('grade')
}
const grade=()=>one('[data-d11-grade]').dataset.d11Grade
function blindShift(){
  // The copy and release sections are independently usable, but cannot identify
  // the intentionally stopped station until a record is opened or a plan is run.
  assert(!one('[data-d11-causes], [data-flag], [data-d11-forecast], [data-projected], .d11-split'))
  assert(!displayed('trial-open')&&!displayed('trial-close'))
  assert.equal(all('.d11-trace em').length,2)
  assert.doesNotMatch(one('.d11-recorder').getAttribute('aria-label'),/有停机标记|无停机标记/)
  for(const el of all('section:not(#experiment), #experiment>p, .d11-codes')){
    assert.doesNotMatch(el.textContent,/甲站|乙站|甲是明确停机|乙是重启超时/)
    assert.doesNotMatch(el.innerHTML,/aria-label="[^"]*(甲站|乙站)/)
  }
  assert.doesNotMatch(area('watch').textContent,/甲站[^。]*人工停机|乙站[^。]*重启超时|旧进程随后自行退出|负责人要求暂停|未写停机标记/)
  assert.doesNotMatch(one('.d11-sr').textContent,/人工停机留下|重启超时|甲站有停机标记/)
  assert.match(one('#experiment').textContent,/人工停机留下标记.*例行重启不会写入停机标记/)
}
function blindTask(){
  const unit=one('#ds-eleven-duty')
  assert.doesNotMatch(unit.textContent,/设备编号|代表哪台机器|先对照|换成 (12|17) 号机|无法回答 17 号机/)
  assert.doesNotMatch(one('.d11-sr').textContent,/设备编号|代表哪台机器/)
  assert(!unit.querySelector('.d11-notes dd b, .d11-notes dd strong, p>strong, p>b'))
  assert.match(unit.textContent,/批准本次工作.*执行任务的机器.*抽测/)
  assert.match(area('task').textContent,/授权 17 号机.*丙 · 抽测(12|17) 号机/s)
}

inspectLinks()
blindShift()
blindTask()
assert.deepEqual(all('section').map(s=>s.id),Array.from(window.studyFeatures['DS-11'].menu,r=>r[0]))
assert.equal(one('.d11-recorder').getAttribute('role'),'img')
assert.equal(all('.d11-lane').length,2)
assert.equal(all('.d11-cell[data-level="off"]').length,2)
assert.equal(all('[data-flag]').length,0)
assert.equal(all('.d11-trace em').length,2)
assert.match(one('.d11-recorder').getAttribute('aria-label'),/标记未查/)
assert(checked('start-0')&&checked('start-1'))
assert.equal(one('.d11-sr').getAttribute('role'),'status')
// Keep each source on its own flex item; whitespace between inline anchors
// could hang over the 320px column at the boundary after the second source.
for(const el of all('p.d11-sources')){
  assert(el.children.length>1)
  assert.equal(el.textContent,[...el.children].map(a=>a.textContent).join(' '))
}
assert(all('p.d11-sources').length>=5)

// Opening the records is the gate. The preview edits the one real draft,
// while the two simulated hours cannot become a patrol or a sign-off.
const unusedDraft=recorder()
assert(!prediction()&&!displayed('trial-open'))
act('read-shift')
assert(displayed('trial-open'))
const unsigned=area('ticket').innerHTML
const beforeCopy=area('copy').innerHTML
// Exercise the actual CSS selector, including when the optional header is present.
const sheet=fs.readFileSync(path.join(__dirname,'../../site/features/DS-11.css'),'utf8')
const topEdge=sheet.match(/([^{}]*\.d11-lane[^{]*)\{[^{}]*border-top:\s*1px solid var\(--dark-rule\)/)
assert(topEdge,'Missing first station separator')
const firstLane=()=>{
  assert.equal(one(topEdge[1]),one('.d11-lane'))
  assert.equal(all(topEdge[1]).length,1)
}
const closedMessage='预演已收起。当前草稿已保留，未执行。'
firstLane()
act('trial-open')
firstLane()
act('trial-close')
firstLane()
assert.equal(one('.d11-sr').textContent,closedMessage)
assert(checked('start-0')&&checked('start-1'))
assert.equal(area('ticket').innerHTML,unsigned)
act('trial-open')
assert.equal(document.activeElement.dataset.d11,'trial-close')
assert.match(prediction().textContent,/甲站.*码 0.*55 分钟.*静默.*乙站.*码 2.*名单同步失败/s)
assert.match(one('.d11-sr').textContent,/预演未执行.*未写入.*甲站拟启动.*55 分钟.*乙站拟启动.*名单/s)
assert.match(recorder(),/实况截至 02:00.*预演 02:05.*预演 03:00 甲站进程 713.*乙站进程 835/)
assert.match(one('.d11-split').textContent,/交班实况.*预演 · 未执行/)
assert.equal(all('[data-projected]').length,4)
assert.equal(all('[data-projected] path[stroke-dasharray]').length,4)
assert.equal(all('.d11-cell:not([data-projected]) path[stroke-dasharray]').length,0)
assert.equal(all('.d11-choice').length,2)
act('wait-0')
assert.equal(document.activeElement.dataset.d11,'wait-0')
assert(checked('wait-0')&&checked('start-1'))
assert.match(prediction().textContent,/甲站.*码 1.*标记仍在.*跳过.*乙站.*码 2.*名单同步失败/s)
assert.match(one('.d11-sr').textContent,/甲站拟等候.*码 1.*跳过.*乙站拟启动.*码 2/)
assert.match(recorder(),/预演 03:00 甲站无进程 · 码 1，有停机标记.*乙站进程 835/)
assert.match(one('.d11-dispatch').textContent,/尚未执行.*甲站拟等候，乙站拟启动/)
assert.equal(area('ticket').innerHTML,unsigned)
assert.equal(area('copy').innerHTML,beforeCopy)
assert(!history('patrol')&&!history('counter'))
act('trial-close')
assert.equal(document.activeElement.dataset.d11,'trial-open')
assert(!prediction()&&!displayed('trial-close'))
assert(checked('wait-0')&&checked('start-1'))
assert.equal(all('[data-projected],.d11-split').length,0)
assert.match(recorder(),/02:05 待定.*03:00 待定/)
assert.equal(one('.d11-sr').textContent,closedMessage)
act('blind')
assert.match(cases()[0],/无进程.*停机标记/)
assert.match(cases()[1],/进程 835.*码 2/)
assert.equal(all('path[stroke-dasharray]').length,0)
assert.equal(history('patrol').querySelectorAll('li').length,1)
act('rewind','read-shift','trial-open','read-shift')
blindShift()
assert.equal(recorder(),unusedDraft)
act('read-shift','trial-open','rewind')
assert.equal(document.activeElement.dataset.d11,'read-shift')
assert.equal(recorder(),unusedDraft)
blindShift()
act('sign')
match('ticket',/暂缓.*03:00/)
blindShift()
act('wait-0','wait-1')
blindShift()
act('start-0','start-1')
blindShift()
act('read-shift')
assert.equal(all('[data-flag]').length,1)
assert.equal(all('.d11-trace em').length,0)
assert.match(area('copy').textContent,/甲站 · 离线验收副本/)
assert.match(area('ticket').textContent,/甲站 · 复班申请/)
match('watch',/甲站的人工停机.*乙站重启超时/)
assert.match(area('watch').textContent,/712.*停机标记.*834.*未写停机标记/s)
act('late')
assert.equal(displayed('start-1'),false)
act('late','read-shift')
assert.equal(all('[data-flag]').length,0)
blindShift()
for(const key of ['guard','blind']){
  act(key)
  assert.match(one('[data-d11-causes]').textContent,/甲站.*人工停机.*乙站.*重启.*等待超时/)
  assert.match(area('copy').textContent,/甲站 · 离线验收副本/)
  act('rewind')
  blindShift()
}

// Probe all combinations of draft decisions, a new instruction and the two dispatch paths.
let dispatches=0
for(const a of [true,false])for(const b of [true,false])
for(const late of [true,false])for(const guarded of [true,false]){
  act('rewind','read-shift')
  if(!a)act('wait-0')
  if(!b)act('wait-1')
  const untouched=area('ticket').innerHTML
  act('trial-open')
  const predicted=recorder().split('03:00 ').at(-1)
  assert.deepEqual(all('.d11-prediction b').map(t=>t.textContent),
    ['03:00 预演 · 码 '+(a?0:1),'03:00 预演 · 码 2'])
  for(const row of all('.d11-prediction'))assert.match(row.textContent,/码 [012] \S/)
  if(!b)assert.match(prediction().textContent,/巡检仍会启动/)
  assert.equal(area('ticket').innerHTML,untouched)
  assert(!history('patrol')&&!history('counter'))
  if(late){
    act('late')
    assert(!prediction()&&!displayed('trial-open')&&!displayed('trial-close'))
    assert(!displayed('wait-1')&&!displayed('start-1'))
    assert.match(receipt('watch'),/预演已失效.*锁定/)
    assert.match(recorder(),/02:05 待定.*03:00 待定/)
    assert(!one('[data-projected],.d11-split'))
  }
  act(guarded?'guard':'blind')
  assert(!prediction()&&!displayed('trial-open'))
  assert(!one('[data-projected],.d11-split'))
  assert.match(recorder(),/03:00 待定/)
  assert.equal(one('[data-d11-causes]').textContent.includes('02:04'),late)
  const startedA=a&&!guarded
  const startedB=b&&(!guarded||!late)
  const [firstA,firstB]=cases()
  assert.match(firstA,startedA?/713.*码 0.*无停机标记.*误启动/:/无进程.*码 1.*有停机标记/)
  assert.match(firstB,startedB?/835.*码 2.*无停机标记/:late?/无进程.*有停机标记/:/无进程.*无停机标记/)
  assert.equal(displayed('stop-a'),startedA)
  assert.equal(displayed('stop-b'),late&&startedB)
  assert.equal(document.activeElement.dataset.d11,startedA?'stop-a':late&&startedB?'stop-b':'hour')
  const old=history('patrol').textContent
  history('patrol').open=true
  act('hour')
  if(!late&&!guarded)assert.equal(recorder().split('03:00 ').at(-1),predicted)
  assert(history('patrol').open)
  assert(history('patrol').textContent.includes(old))
  assert.equal(displayed('stop-a'),startedA)
  assert.equal(displayed('stop-b'),late&&startedB)
  assert.equal(displayed('fix-source'),!late)
  const [hourA,hourB]=cases()
  const contrast=history('counter')
  const initialContrast=contrast.textContent
  const comparison=[...contrast.querySelectorAll('[role="cell"]')].map(n=>n.textContent)
  assert.deepEqual(comparison,[
    a?'误启 · 码 0':'保持停机 · 码 1','保持停机 · 码 1',
    late?(b?'误启 · 码 2':'保持停机 · 码 1'):'已起 · 码 2',
    late?'保持停机 · 码 1':'已起 · 码 2'
  ])
  assert.match(hourA,startedA?/713.*误启动/:/无进程.*有停机标记/)
  assert.match(hourB,startedB||!late?/835.*码 2/:/无进程.*有停机标记/)
  if(!startedB&&!late)match('watch',/尝试恢复后读到码 2/)
  if(startedB||!late)match('watch',/首次通知/)
  if(startedA){
    match('watch',/码 0，静默.*55 分钟.*无法替人补停/)
    act('sign')
    match('ticket',/补停/)
  }
  if(!late){
    act('retry-source')
    assert.match(cases()[1],/836.*码 2/)
    assert(!displayed('retry-source'))
  }
  act('hour')
  assert(!displayed('hour'))
  if(startedB||!late)match('watch',/已经通知.*不再打扰/)
  if(startedA)act('stop-a')
  if(startedB&&late)act('stop-b')
  if(!late)act('fix-source')
  assert.match(cases()[0],/无进程.*有停机标记/)
  assert.match(cases()[1],late?/无进程.*有停机标记/:/836.*码 0.*运行正常/)
  assert(!displayed('fix-source'))
  assert.equal(history('counter').textContent,initialContrast)
  inspect()
  inspectLinks()
  dispatches++
}
assert.equal(dispatches,16)

// A forecast is not the checkpoint, even when the isolated copy is ready.
fresh()
approved()
assert.equal(jump(),'#source/DS-11/experiment')
act('read-shift','trial-open','sign')
match('ticket',/03:00/)
assert.equal(stage(),undefined)
assert(prediction()&&!history('patrol'))
act('blind')
assert.match(one('.d11-policy a').textContent,/补停/)
assert.match(cases()[0],/误启动/)
act('stop-a')
assert.match(one('.d11-policy a').textContent,/03:00/)
act('hour')
assert.equal(jump(),'#source/DS-11/ds-eleven-release')
assert.equal(one('.d11-foot a').hash,jump())
assert.equal(stage(),undefined)
act('policy-origin')
assert.equal(jump(),undefined)
assert.equal(one('.d11-foot a').hash,'#source/DS-11/ds-eleven-identity')
act('policy-staff','test-copy','sign')
assert.equal(stage(),'idle')
assert(!displayed('trial-open')&&!displayed('trial-close'))
act('back-sign','rewind')
assert(!prediction())
assert.equal(jump(),'#source/DS-11/experiment')
blindShift()

// The human can intervene at 02:05. The historical comparison is explicitly unassisted.
let early=0
for(const sequence of [[],['stop-a'],['stop-b'],['stop-a','stop-b'],['stop-b','stop-a']]){
  fresh()
  act('read-shift','late','blind')
  assert(displayed('stop-a')&&displayed('stop-b'))
  assert.match(area('watch').textContent,/55 分钟/)
  assert.match(one(button('hour')).textContent,/先不补停/)
  act('sign')
  match('ticket',/旧进程.*补停/)
  for(const key of sequence){
    act(key)
    assert(!displayed(key))
    match('watch',/02:05 补停.*写回/)
  }
  const a=sequence.includes('stop-a'),b=sequence.includes('stop-b')
  assert.equal(displayed('stop-a'),!a)
  assert.equal(displayed('stop-b'),!b)
  assert.equal(one(button('hour')).textContent.includes('先不补停'),!(a&&b))
  if(a){
    act('sign')
    match('ticket',/03:00/)
    assert.match(area('ticket').textContent,/无进程.*有停机标记/)
  }
  assert.equal(all('[data-level="on"]').length,4) // 01:50 and 02:05, even after a correction
  act('hour')
  assert.match(cases()[0],a?/有停机标记.*02:05 已补停/:/713.*无停机标记.*误启动/)
  assert.match(cases()[1],b?/有停机标记.*02:05 已补停/:/835.*无停机标记.*误启动/)
  assert.equal(receipt('watch').includes('首次通知'),!b)
  assert.equal(receipt('watch').includes('55 分钟'),!(a&&b))
  const compare=history('counter')
  assert.match(compare.textContent,/不补停、不修复/)
  assert.match(compare.querySelector('p').textContent,a?/甲站无进程/:/甲站进程 713/)
  assert.match(compare.querySelector('p').textContent,b?/乙站无进程/:/乙站进程 835/)
  assert.deepEqual([...compare.querySelectorAll('[role="cell"]')].map(n=>n.textContent),
    ['误启 · 码 0','保持停机 · 码 1','误启 · 码 2','保持停机 · 码 1'])
  const frozen=compare.textContent
  if(!b)act('stop-b')
  if(!a)act('stop-a')
  act('hour')
  match('watch',/甲站仍有停机标记.*乙站仍有停机标记/)
  assert.equal(history('counter').textContent,frozen)
  inspect()
  early++
}
fresh()
act('blind','stop-a','retry-source','fix-source','hour')
match('watch',/甲站仍有停机标记.*乙站码 0，静默/)
assert.match(cases()[1],/836.*码 0/)
assert.doesNotMatch(history('patrol').textContent,/首次通知/)
assert.match(history('counter').textContent,/836.*码 0.*已起 · 码 2/s)
act('rewind','guard','fix-source','hour')
assert.match(cases()[1],/835.*码 0/)
assert.doesNotMatch(receipt('watch'),/首次通知/)

// Independent watcher still observes a deliberately idle machine at the next hour.
fresh()
act('wait-1','wait-0','blind','hour','fix-source')
assert.match(cases()[1],/835.*码 0/)
act('hour')
match('watch',/甲站仍有停机标记.*乙站码 0，静默/)
assert.doesNotMatch(receipt('watch'),/名单故障/)
assert.match(history('patrol').textContent,/835.*码 2/)
act('sign')
match('ticket',/值班员/)

// The same simulated account returns under a different OS user. A 409, 400 or tool refusal cannot change live settings.
const oldLogin=one('[data-d11-row="0"] [role="cell"]').textContent
act('move')
assert.match(status(),/码 3/)
assert.match(row(0),/未找到/)
assert.match(row(1),/尚未测试/)
act('sign')
match('ticket',/Setup/)
act('save-tool')
match('copy',/工具不能改.*第 8 版/)
act('save-panel')
match('copy',/草稿来自第 7 版|草稿却来自第 7 版/)
assert.match(history('checks').textContent,/409/)
assert.match(status(),/码 3/)
act('refresh')
act('save-panel')
match('copy',/白鹭.*尚未登录.*第 8 版/)
assert.match(status(),/码 3/)
assert(!displayed('reread'))
assert.match(one('.d11-cli').textContent,/白鹭 · 未登录/)
const login=one('[data-d11-login]')
login.focus()
let duplicateFocus=0,duplicateScroll=0
const prevFocus=login.focus,prevScroll=login.scrollIntoView
login.focus=()=>{duplicateFocus++}
login.scrollIntoView=()=>{duplicateScroll++}
for(const account of ['viewer','agent','viewer']){
  change('[data-d11-login]',account)
  assert.equal(one('[data-d11-login]'),login)
  assert.equal(document.activeElement,login)
  assert.equal(login.value,account)
  assert.equal(login.querySelector('option[selected]').value,account)
  assert.match(one('.d11-cli').textContent,account==='viewer'?/灰鹭 · 未登录/:/白鹭 · 未登录/)
}
assert.equal(duplicateFocus,0)
assert.equal(duplicateScroll,0)
login.focus=prevFocus
login.scrollIntoView=prevScroll
act('save-panel')
match('copy',/灰鹭.*尚未登录/)
act('auth-cli')
assert.match(one('.d11-cli').textContent,/灰鹭 · 独立登录已核对/)
assert.match(stored(),/灰鹭$/)
act('save-panel')
match('copy',/只读.*第 8 版/)
match('copy',/没有注销灰鹭/)
assert.match(history('checks').textContent,/拒绝 400/)
assert.match(status(),/码 3/)
assert.equal(one('[data-d11-login]').value,'viewer')
change('[data-d11-login]','agent')
act('save-panel')
match('copy',/白鹭.*尚未登录/)
assert.match(status(),/码 3/)
act('auth-cli')
match('copy',/应用外.*只有「白鹭」.*回读登录名.*第 8 版/)
assert.match(stored(),/白鹭、灰鹭$/)
assert.match(row(0),/尚未切换/)
assert.match(status(),/码 3/)
act('save-tool','sign')
match('ticket',/当前来源仍指向旧入口/)
act('save-panel')
assert.match(status(),/重启中/)
assert(!displayed('test-copy'))
act('sign')
match('ticket',/回读/)
act('reread')
assert.match(status(),/码 0/)
act('test-copy')
assert.equal(row(0),oldLogin)
assert.match(row(1),/专户.*拒绝/)
assert.match(row(2),/工具拒绝/)
assert.match(row(3),/未核验/)
assert.match(row(4),/可保存/)
act('sign')
match('ticket',/本地面板/)
act('policy-closed')
assert.match(row(3),/未试/)
act('test-copy','sign')
match('ticket',/获准维护者也无法/)
act('policy-staff','test-copy')
assert.match(row(3),/拒绝保存/)
assert.match(row(4),/可保存/)
assert.match(status(),/码 0/)
assert.equal(row(0),oldLogin)
assert.match(stored(),/白鹭、灰鹭$/)
assert(!one('.d11-policy a'))
act('sign')
assert.equal(stage(),undefined)
match('ticket',/灰鹭.*不能签收/)
assert.doesNotMatch(area('watch').textContent,/04:30 已签收/)
act('clear-viewer')
assert.match(stored(),/白鹭$/)
assert(!displayed('clear-viewer'))
assert.match(area('ticket').textContent,/专户内的登录白鹭/)
assert.doesNotMatch(area('ticket').textContent,/灰鹭/)
assert.match(row(3),/未试/)
assert.match(status(),/码 0/)
assert.match(history('checks').textContent,/灰鹭登录.*清理回执.*先前验收已失效/s)
act('sign')
assert.equal(stage(),undefined)
match('ticket',/没有验收记录/)
act('test-copy')
match('copy',/只保留白鹭登录/)
assert.match(receipt('ticket'),/可以按负责人授权/)
inspectLinks()
act('policy-origin','sign')
match('ticket',/没有验收记录/)
assert.equal(stage(),undefined)
act('policy-staff','test-copy','sign')
assert.equal(stage(),'idle')
assert(!displayed('reset-copy'))
assert.match(area('watch').textContent,/复班前的巡检回放.*04:30.*进程 720/s)
assert.match(area('ticket').textContent,/专户 · 进程 720.*码 0/s)
assert.match(receipt('ticket'),/清除了甲站的停机标记/)
act('edit','quiet')
assert.equal(stage(),'quiet')
assert(!displayed('deliver'))
assert.match(area('ticket').textContent,/没有 Ticket/)
act('post')
assert.equal(stage(),'posted')
act('take')
assert.equal(stage(),'taken')
assert.match(receipt('ticket'),/还缺原讨论/)
act('deliver')
assert.equal(stage(),'replied')
assert.match(area('ticket').textContent,/原讨论收到结果/)
act('reset-job','post','take','deliver')
assert.doesNotMatch(history('work').textContent,/旧正文/)
act('back-sign')
assert(displayed('reset-copy'))
assert.doesNotMatch(area('watch').textContent,/04:30 已签收/)
act('sign','rewind')
assert.equal(stage(),undefined)
assert(!displayed('deliver'))
assert.match(receipt('ticket'),/03:00/)
assert.match(row(3),/拒绝保存/)
inspectLinks()

// Logging in never refreshes the source revision. Resetting the sandbox erases both simulated identities.
fresh()
act('move','auth-cli','save-panel')
match('copy',/第 7 版.*第 8 版/)
act('refresh')
assert.match(one('.d11-cli').textContent,/独立登录已核对/)
change('[data-d11-login]','viewer')
act('save-panel')
match('copy',/灰鹭.*尚未登录/)
change('[data-d11-login]','agent')
assert(!displayed('auth-cli'))
act('save-panel','reread')
assert.match(status(),/码 0/)
act('reset-copy','move','refresh','save-panel')
match('copy',/白鹭.*尚未登录/)
assert(!displayed('test-copy'))
act('reset-copy')

// Configuration ownership is per CLI, but both candidates share the same OS user.
// Validate cleanup before saving, while restarting, and before/after a policy test.
let cleanups=0
for(const viewerFirst of [true,false])for(const when of ['draft','restart','ready','tested']){
  fresh()
  standBy()
  act('move','refresh')
  if(!viewerFirst)act('auth-cli')
  change('[data-d11-login]','viewer')
  act('auth-cli')
  assert(displayed('clear-viewer'))
  if(when==='draft'){
    act('clear-viewer')
    assert.match(stored(),viewerFirst?/无$/:/白鹭$/)
    assert(displayed('auth-cli'))
    act('save-panel')
    match('copy',/灰鹭.*尚未登录/)
  }
  change('[data-d11-login]','agent')
  if(viewerFirst)act('auth-cli')
  else assert(!displayed('auth-cli'))
  if(when!=='draft'){
    change('[data-d11-login]','viewer')
    assert(!displayed('auth-cli'))
    change('[data-d11-login]','agent')
    assert.match(stored(),/白鹭、灰鹭$/)
  }
  act('save-panel')
  if(when==='restart'){
    act('clear-viewer')
    assert.match(status(),/重启中/)
    assert(!displayed('test-copy'))
  }
  act('reread')
  if(when==='ready')act('clear-viewer')
  act('policy-staff')
  if(when==='tested'){
    act('test-copy','sign')
    assert.equal(stage(),undefined)
    assert.match(status(),/码 0/)
    match('ticket',/灰鹭.*不能签收/)
    act('policy-origin','policy-staff','test-copy','sign')
    assert.equal(stage(),undefined)
    match('ticket',/灰鹭.*不能签收/)
    act('clear-viewer')
  }
  assert.match(stored(),/白鹭$/)
  assert.match(row(0),/白鹭/)
  assert(!displayed('clear-viewer'))
  act('sign')
  assert.equal(stage(),undefined)
  match('ticket',/没有验收记录/)
  act('test-copy','sign')
  assert.equal(stage(),'idle')
  assert(!displayed('clear-viewer'))
  match('ticket',/只保留白鹭登录/)
  act('back-sign','reset-copy','move')
  assert.match(stored(),/无$/)
  assert(!displayed('clear-viewer'))
  assert.equal(stage(),undefined)
  assert.doesNotMatch(area('watch').textContent,/04:30 已签收/)
  assert(!history('checks').textContent.includes('清理回执'))
  inspect()
  cleanups++
}
assert.equal(cleanups,8)

// A read-only candidate that was never used or already cleared is a counterexample,
// never the suggested login. The state of the Agent login is independent.
let prompts=0
for(const hasAgent of [true,false])for(const triedViewer of [true,false]){
  fresh()
  standBy()
  act('move','refresh')
  if(hasAgent)act('auth-cli')
  change('[data-d11-login]','viewer')
  if(triedViewer)act('auth-cli','clear-viewer')
  assert.equal(one('[data-d11-login]').value,'viewer')
  assert.match(stored(),hasAgent?/白鹭$/:/无$/)
  assert.match(one(button('auth-cli')).textContent,/反例/)
  match('copy',/改选有写权.*白鹭/)
  act('sign')
  match('ticket',/改选有写权.*白鹭/)
  act('save-panel')
  match('copy',/400.*灰鹭.*尚未登录.*改选有写权.*白鹭/)
  for(const id of ['copy','ticket']){
    match(id,hasAgent?/白鹭已登录/:/为白鹭单独登录/)
    assert.doesNotMatch(receipt(id),/为(它|灰鹭|候选 CLI)\s*(独立|单独)?登录/)
  }
  assert(!displayed('clear-viewer'))
  assert.equal(stage(),undefined)
  change('[data-d11-login]','agent')
  if(!hasAgent)act('auth-cli')
  act('save-panel','reread','policy-staff','test-copy','sign')
  assert.equal(stage(),'idle')
  prompts++
}

// A signed shift presents frozen historical observations and the live 04:30 receipt.
// Returning to the signature restores exactly the old controls; a replay starts a new shift.
let archives=0
for(const hour of [3,4])for(const late of [false,true]){
  fresh()
  act('read-shift')
  if(late)act('late','blind','stop-a')
  else act('guard')
  act('hour')
  if(hour===4)act('hour')
  const before=cases()
  const observed=history('counter').textContent
  const records=history('patrol').textContent
  const actions=()=>[...area('watch').querySelectorAll('button')].map(b=>b.dataset.d11)
  const beforeActions=actions()
  assert(beforeActions.includes(late?'stop-b':'fix-source'))
  assert.equal(beforeActions.includes('hour'),hour===3)
  history('counter').open=true
  approved()
  act('sign')
  const frozen=expected=>{
    assert.deepEqual(actions(),['rewind'])
    assert.deepEqual(cases(),before)
    assert.equal(history('counter').textContent,observed)
    assert.equal(history('patrol').textContent,records)
    assert(history('counter').open)
    assert.match(area('watch').textContent,new RegExp('历史回读 · 0'+hour+':00'))
    assert.doesNotMatch(area('watch').textContent,/当前回读|推进到|立即补停|继续查甲站/)
    assert.match(area('watch').textContent,/只读.*04:30.*进程 720/s)
    assert.match(one('[data-d11-causes]').textContent,/02:00 只有甲站有停机标记/)
    assert.match(one('.d11-recorder').getAttribute('aria-label'),/签收前的历史/)
    assert.match(receipt('watch'),expected)
    assert.match(receipt('copy'),/已在 04:30 签收/)
    assert.doesNotMatch(receipt('copy'),/可以申请签收/)
    assert(!area('copy').querySelector('button,select'))
    assert.match(area('ticket').textContent,/04:30 复班后.*进程 720/s)
    assert.equal(displayed('check-b'),late)
    assert(!displayed('stop-b'))
    assert.equal(!!one('.d11-follow'),late)
    if(late){
      match('b',/02:04 的停机单仍有效.*02:05 误启.*巡检读到进程 835.*尚无补停回执/)
      assert.match(receipt('watch'),/单独处理乙站/)
    }
  }
  frozen(/未发出/)
  act('post')
  frozen(/已评论/)
  act('take')
  frozen(/已建单.*Ticket 27/)
  act('deliver')
  frozen(/已送达.*Ticket 27/)
  act('reset-job')
  frozen(/未发出/)
  assert.doesNotMatch(area('watch').textContent,/已送达/)
  act('post','take','deliver','back-sign')
  assert.deepEqual(actions(),beforeActions)
  assert.deepEqual(cases(),before)
  assert.match(area('watch').textContent,/当前回读/)
  assert(!displayed('deliver')&&!displayed('reset-job'))
  assert(displayed('test-copy')&&displayed('policy-closed'))
  for(const part of ['watch','copy','ticket'])assert.doesNotMatch(area(part).textContent,/04:30 已签收|已在 04:30 签收|进程 720|已送达/)
  if(hour===3)act('hour')
  act(late?'stop-b':'fix-source')
  act('policy-closed','sign')
  assert.equal(stage(),undefined)
  act('policy-staff','test-copy','sign','post','take','deliver','rewind')
  blindShift()
  assert.equal(stage(),undefined)
  assert(displayed('read-shift')&&!displayed('hour'))
  assert(!history('counter')&&!history('patrol'))
  assert.match(receipt('ticket'),/03:00/)
  assert.match(row(3),/拒绝保存/)
  for(const part of ['watch','copy','ticket'])assert.doesNotMatch(area(part).textContent,/进程 720|已送达/)
  inspect()
  archives++
}

// A can still sign and take a job while B has a pending stop order.
// B's late reading and stop never rewrite the frozen patrol or A's messages.
let followups=0
for(const hour of [3,4])for(const step of ['idle','posted','taken','replied']){
  fresh()
  act('wait-0','read-shift','late','blind','hour')
  if(hour===4)act('hour')
  approved()
  assert.match(area('ticket').textContent,/乙站另办.*02:04.*待补停/s)
  assert.match(cases()[1],/835.*码 2.*无停机标记.*误启动/)
  const past=()=>[recorder(),cases(),history('patrol').textContent,history('counter').textContent]
  act('sign')
  const patrol=past()
  assert.equal(document.activeElement.dataset.d11,'check-b')
  assert.match(one('.d11-sr').textContent,/甲站已在 04:30 签收.*02:04.*02:05 误启.*尚无补停/)
  assert.match(receipt('b'),new RegExp('0'+hour+':00 巡检读到进程 835.*只在 03:00 通知了名单故障'))
  assert(!displayed('stop-b'))
  const events=['post','take','deliver']
  const index=['idle','posted','taken','replied'].indexOf(step)
  act(...events.slice(0,index))
  const accepted=()=>[stage(),receipt('ticket'),history('work').textContent,area('copy').textContent]
  const signed=accepted()
  assert.equal(stage(),step)
  act('check-b')
  assert.equal(document.activeElement.dataset.d11,'stop-b')
  assert.match(receipt('b'),/签收后另查乙站.*835.*码 2.*无停机标记.*误启/)
  assert.match(receipt('watch'),/签收后另查乙站.*835.*码 2.*无停机标记/)
  assert.match(one('.d11-sr').textContent,/835.*误启/)
  assert(!displayed('check-b'))
  assert.deepEqual(accepted(),signed)
  assert.deepEqual(past(),patrol)
  act('stop-b')
  assert.equal(document.activeElement.dataset.d11Feedback,'b')
  assert(!displayed('stop-b')&&!displayed('check-b'))
  assert.match(receipt('b'),/误启.*835.*签收后另查乙站.*835.*无停机标记.*已按原单补停.*无进程 · 码 1，有停机标记.*尚未复验/)
  assert.match(receipt('watch'),/甲站启动了进程 720.*乙站已按原单补停.*无进程 · 码 1，有停机标记/)
  assert.deepEqual(accepted(),signed)
  assert.deepEqual(past(),patrol)
  const resolved=receipt('b')
  act(...events.slice(index))
  assert.equal(stage(),'replied')
  assert.equal(receipt('b'),resolved)
  act('reset-job')
  assert.equal(receipt('b'),resolved)
  assert.match(receipt('watch'),/未发出.*乙站已按原单补停/)
  assert.deepEqual(past(),patrol)
  act('back-sign')
  assert(displayed('stop-b')&&!displayed('check-b'))
  assert(!one('.d11-follow'))
  assert.match(receipt('watch'),/误启/)
  assert(history('prior-b').textContent.includes(resolved))
  assert.equal(history('patrol').textContent,patrol[2])
  act('sign','check-b','back-sign')
  assert.equal(history('prior-b').querySelectorAll('li').length,2)
  assert.match(history('prior-b').querySelector('li:last-child').textContent,/另查乙站.*尚无补停回执/)
  act('stop-b','sign')
  assert(!displayed('check-b')&&!displayed('stop-b')&&!one('.d11-follow'))
  assert.doesNotMatch(receipt('watch'),/单独处理乙站/)
  assert.match(cases()[1],/无进程.*有停机标记.*已补停/)
  act('rewind')
  assert(!history('prior-b')&&!one('.d11-follow'))
  blindShift();inspect()
  followups++
}

// The pre-upgrade snapshot is a condition of rollback, not a post-migration switch.
for(const backup of [false,true]){
  act('reset-archive','db-interrupt')
  match('archive',/替代者.*没有改变/)
  assert(!displayed('db-migrate'))
  act('db-wait')
  if(backup)act('db-backup')
  act('db-migrate')
  assert.match(one('.d11-folio').textContent,/新版.*乙.*42 单/s)
  act('db-old')
  match('archive',/旧程序打不开/)
  assert.match(one('.d11-folio').textContent,/新版.*乙/s)
  act('db-restore')
  if(!backup){
    match('archive',/找不到迁移前/)
    assert(!displayed('db-compare'))
    assert.match(one('.d11-folio').textContent,/新版.*乙/s)
    act('db-keep')
    match('archive',/保留了第 42 单/)
  }else{
    assert.match(one('.d11-folio').textContent,/旧版.*甲/s)
    assert.doesNotMatch(one('.d11-folio').textContent,/42 单/)
    act('db-compare')
    match('archive',/原讨论仍有.*避免重复/)
  }
  inspect()
}

// Exhaust the transfer task. Neither the action alone nor a memorised response to the first slip is sufficient.
blindTask()
act('grade')
assert.equal(grade(),'unset')
blindTask()
act('retry-task')
let attempts=0,passed=0
const proofs=['authority','name','probe','health']
for(const match of [false,true]){
  if(match)act('swap-slip')
  blindTask()
  assert.equal(grade(),'open')
  assert.equal(all('.d11-pick :checked').length,0)
  for(const decision of ['hold','start','swap'])
  for(let i=0;i<proofs.length;i++)for(let j=i+1;j<proofs.length;j++)
  for(const reversal of ['checked','closer','again']){
    act('retry-task')
    answer(decision,[proofs[i],proofs[j]],reversal)
    const correctDecision=decision===(match?'start':'hold'),correctBasis=i===0&&j===2,correctChange=reversal===(match?'closer':'checked')
    const valid=correctDecision&&correctBasis&&correctChange
    assert.equal(grade(),valid?'pass':'retry')
    const response=receipt('task')
    assert.equal(one('.d11-sr').textContent,response)
    if(valid){
      assert.match(response,/对照批复和抽测的设备编号/)
      assert.match(response,match?/可仅恢复索引.*甲准.*丙在 17 号机.*撤回批复/:/暂缓.*甲准.*丙却只测了 12 号机.*补齐 17 号机/)
      passed++
    }else{
      const parts=[!correctDecision&&'处置',!correctBasis&&'依据',!correctChange&&'改签条件'].filter(Boolean)
      assert(response.startsWith('请再核对'+parts.join('、')+'。'))
      assert.doesNotMatch(response,/甲|丙|批复|抽测|对照|回看这份交接|已覆盖本机.*撤回/)
      if(!correctBasis){
        const name=i===1||j===1,probe=i===2||j===2
        assert.match(response,name?/乙只记了署名/:/丁只记了进程在线/)
        assert.doesNotMatch(response,name?/丁|进程在线/:/乙|署名/)
        assert.match(response,probe?/谁同意|没人准许/:/写入范围|原片也能被改动/)
      }else if(!correctDecision){
        assert.match(response,decision==='swap'?/执行身份也变了/:match?/还有哪项结果/:/17 号机.*确认原片/)
      }else{
        assert.match(response,reversal==='again'?/相同读数/:match?/再添一份相同结果/:/条件再收紧/)
      }
    }
    attempts++
  }
}
assert.equal(attempts,108)
assert.equal(passed,2)
act('retry-task')
answer('start',['authority','probe'],'closer')
assert.equal(grade(),'pass')
probeTask('basis','name')
assert.equal(grade(),'open')
blindTask()
act('grade')
assert.equal(grade(),'unset')
blindTask()
act('reset-task')
blindTask()
assert.equal(document.activeElement.name,'d11-action')
assert.match(area('task').textContent,/12 号机/)

// A copied service can be checked first, but no approval travels across a new shift.
fresh()
approved()
blindShift()
assert(!displayed('clear-viewer'))
assert.match(stored(),/白鹭$/)
act('sign')
match('ticket',/03:00/)
standBy()
act('sign')
assert.equal(stage(),'idle')
assert(!displayed('policy-staff'))
inspectLinks()
const library={window:{STUDY:{}}}
for(const href of refs){
  assert.match(href,/^#source\/[A-Za-z0-9-]+\/[\w-]+$/)
  const [,id,anchor]=href.split('/')
  if(id==='DS-11'&&one('#'+anchor))continue
  if(!library.window.STUDY[id]){
    const file=path.join(__dirname,'../../site/library',id+'.js')
    vm.runInNewContext(fs.readFileSync(file,'utf8'),library)
  }
  const page=library.window.STUDY[id]
  assert((anchor==='handbook'&&page.handbook)||page.parts.some(p=>p.id===anchor||p.html.includes('id="'+anchor+'"')),href)
}
assert(!one('form,iframe,object,embed,[src],[onclick],[onchange]'))
close()
console.log('DS-11 DOM OK. '+dispatches+' draft/late/dispatch paths, 4 forecasts matched direct patrols, native selector retained without re-focus or scroll, '+early+' correction sequences, '+cleanups+' credential cleanup paths, '+prompts+' read-only CLI prompts, '+archives+' signed timelines, '+followups+' independent follow-ups, 108 transfer answers, two rollback paths, '+refs.size+' references.')
