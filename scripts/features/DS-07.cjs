'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {host,one,all,document,click,change,assert,inspect,close}=require('./harness.cjs')('DS-07')
const source=p=>fs.readFileSync(path.join(__dirname,'../..',p),'utf8')
const get=k=>{const el=document.getElementById('dsq-'+k);assert(el,k);return el}
const content=n=>n.textContent.replace(/\s+/g,' ').trim()
const text=k=>content(get(k))
const has=(k,t)=>assert(text(k).includes(t),k+' '+t+' missing in '+text(k).slice(0,240))
const misses=(k,t)=>assert(!text(k).includes(t),k+' unexpected '+t)
const pressed=k=>get(k).getAttribute('aria-pressed')==='true'
const act=(k,v)=>{
  const el=get(k)
  assert(!el.disabled&&!el.closest('[hidden]'),'unreachable '+k)
  if(v===undefined)click(el)
  else{
    assert([...el.options].some(o=>o.value===String(v)),'unknown '+v)
    el.focus()
    change(el,v)
    assert.equal(el,get(k),'replaced '+k)
    assert.equal(el.value,String(v))
    assert.equal(document.activeElement,el,'focus '+k)
  }
}
const run=(...moves)=>{for(const m of moves)Array.isArray(m)?act(...m):act(m)}
const line=i=>content(all('#dsq-shelf li')[i])
const ids=new Set()
for(const link of all('a')){
  if(link.href.startsWith('https://github.com/')){
    const item=JSON.parse(source('raw/deepseek/manifest.json')).sources.find(x=>x.id==='DS-07')
    assert(link.href.startsWith('https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/002-authorization.md#L'))
    assert(/#L\d+-L\d+$/.test(link.hash))
    assert.equal(link.href.split('#')[0],item.url)
    continue
  }
  const [kind,...keys]=link.hash.slice(1).split('/'),anchor=keys.pop(),slug=keys.join('-')
  if(slug==='DS-07'&&one('#'+anchor))continue
  if(slug==='DS-06'&&anchor==='experiment'){assert(source('site/features/DS-06.js').includes('id="experiment"'));continue}
  assert(['source','learn'].includes(kind))
  const xml=source('site/library/'+slug+'.js')
  const obj=JSON.parse(xml.slice(xml.indexOf('=')+1).trim().replace(/;$/,''))
  assert(obj.parts.some(p=>p.id===anchor||p.html.includes('id="'+anchor+'"')),link.hash)
  ids.add(link.hash)
}
const raw=source('raw/deepseek/prototype/docs/002-authorization.md').split('\n')
for(const [n,t] of [[5,'cannot change'],[24,'removes its Subscription'],[32,'no Ticket'],[54,'explicit'],[69,'ignore'],[79,'cannot make explicit'],[98,'would accept'],[117,'does not immediately revoke'],[127,'regardless'],[136,'auto'],[141,'stays ended'],[149,'undelivered'],[151,'third expiry'],[153,'last hour'],[155,'24 hours']])assert(raw[n-1].includes(t),'002 '+n)
assert(raw[126].includes('ends the round if it does not'))
assert(source('raw/deepseek/prototype/docs/007-architecture.md').split('\n')[80].includes('it received there'))
const earlier=source('raw/anthropic/14-claude-code-auto-mode.md').split('\n')
assert(earlier[31].includes('93%')&&earlier[116].includes('n = 52')&&earlier[124].includes('17%'))
assert.equal(all('#dsq-shelf svg').length,3)
assert.equal(text('conclusion'),'');assert.equal(text('previous'),'')
assert(get('desk-undo').disabled)
act('mode-auto');assert(get('desk-undo').disabled)
run('mode-observe','mode-off','mode-auto','rule','rule')
assert.equal((text('log').match(/原消息重新排队/g)||[]).length,1)
has('policy','第 6 版');has('shelf','待重评');has('shelf','原授权仍在')
run('sea','ask-list','unsubscribe','mode-off','fresh')
has('event','不能抢接');has('ticket','已退订')
run('continue','give');has('event','没有恢复')
act('give');has('event','重复交回')
act('fresh');has('event','新开 31 号');has('shelf','第 7 版新接')
act('halt');assert(get('halt').disabled);has('shelf','人已叫停')
act('desk-undo');assert(!get('halt').disabled);assert.equal(document.activeElement,get('halt'))
run('rule','another');has('previous','第 7 版新接');has('previous','第 8 版')
has('shelf','还没判完');has('policy','第 1 版')
act('lastlog');assert(get('lastlog').parentNode.open)
act('desk-undo');has('shelf','第 7 版新接')
act('desk-reset');assert.equal(text('previous'),'');assert.equal(document.activeElement,get('mode-auto'))
run('sea','mode-observe','ask-list','mode-auto')
has('shelf','19 号');has('ticket','旧授权失效');has('event','不会随设置恢复')
run('continue','give');has('event','没有可交回的消息');act('fresh');has('shelf','18 号的授权已撤销')
act('desk-undo');has('ticket','旧授权失效');assert.equal(document.activeElement,get('fresh'))
act('desk-reset');run('sea','ask-shelf','give','mode-off','continue')
has('event','继续用 18 号');has('shelf','原授权仍在');misses('shelf','新单 31')
act('desk-reset');run('sea','ask-list','give','continue');has('event','仍在原范围外');run('unsubscribe','fresh')
has('log','原订阅还在');has('ticket','18 号已退订');has('shelf','另开了新单 31')
inspect()

const spine=(i,kind,phrase)=>{
  const item=all('#dsq-shelf li')[i]
  assert(item.classList.contains('dsq-'+kind)&&line(i).includes(phrase),line(i))
}
act('desk-reset');run('sea','ask-list','give','mode-observe')
spine(2,'end','本轮已结束，原委托留存');spine(3,'wait','书单已交回')
assert(!line(2).includes('通知')&&!line(3).includes('通知'))
has('event','18 号本轮已结束，不收新的在办通知')
run('unsubscribe','fresh','mode-auto','rule')
spine(2,'end','本轮已结束，原委托留存');spine(3,'live','另编一份天文书单')
assert(!line(2).includes('通知')&&!line(3).includes('通知'))
has('event','18 号本轮已结束，不收新的在办通知')
act('another');has('previous','18 号 · 本轮已结束，原委托留存');has('previous','31 号 · 另开了新单')
act('desk-reset');run('sea','ask-list','mode-off')
spine(2,'live','变更通知');has('ticket','原单已恢复')
act('give');has('ticket','18 号仍订阅');spine(2,'end','交回前已收第 2 版通知')
act('rule');spine(2,'end','交回前已收第 2 版通知');assert(!line(2).includes('第 3 版'))
run('desk-undo','desk-undo');spine(2,'live','变更通知')
act('desk-reset');run('sea','ask-shelf','continue','mode-off')
spine(2,'live','变更通知');has('shelf','沿原单继续核对')
// Cross two separate policy checkpoints. A fresh explicit request after
// failure is a new mandate; it cannot restore the old one.
let orders=0
const modes=['auto','observe','off']
const setRules=(m,on)=>{
  act('mode-'+m)
  if(text('rule')!==(on?'暂停查架规则':'恢复查架规则'))act('rule')
}
for(const early of modes)for(const enabled of [false,true])for(const late of modes)for(const retained of [false,true])for(const topic of ['shelf','list']){
  act('desk-reset');setRules(early,enabled)
  act('sea')
  const mark=early==='off'?'不收推断请求':!enabled?'没有规则命中':early==='observe'?'只记“本来会接”':'已主动接单'
  assert(line(1).includes(mark))
  const earlyLine=line(1)
  setRules(late,retained)
  assert(line(1).startsWith(earlyLine))
  act('ask-'+topic)
  const live=late==='auto'&&retained
  has('ticket',live?'原单已恢复':'旧授权失效')
  assert(line(0).includes('正在查'))
  if(live){
    act('fresh');has('event','不能抢接')
    act('continue')
    if(topic==='list'){
      has('event','不能编书单')
      act('give');has('ticket','书单已交回')
      spine(2,'end','本轮已结束，原委托留存');spine(3,'wait','待另评')
      act('fresh');has('event','新开 31 号')
      spine(2,'end','原委托留存');spine(3,'live','31 号')
    }else{has('event','继续用 18 号');assert(get('process').hidden)}
  }else{
    act('continue');has('event','重验失败')
    spine(2,'end','已撤销');spine(3,'wait','待主台另评')
    act('fresh');has('event','新开 31 号')
    spine(2,'end','已撤销');spine(3,'live','31 号')
  }
  assert(line(1).startsWith(earlyLine))
  orders++
}
assert.equal(orders,72)
act('desk-reset');inspect()

let batches=0
for(const read of ['all','direct'])for(const visitors of ['ignore','inferred','explicit'])for(const m of modes){
  run(['reading',read],['visitor',visitors],'door-'+m,'read')
  const everyone=read==='all',admit=m==='auto'?'已接单':m==='observe'?'记“本来会接”':'无推断候选'
  const expected=['明确请求',everyone?admit:'未收到',visitors==='explicit'?'明确请求':visitors==='ignore'?'不准入':admit,
    everyone?'不准入':'未收到',admit,'不准入',everyone?(m==='off'?'无推断候选':'略过闲聊'):'未收到']
  assert.deepEqual(all('#dsq-batch li b').map(content),expected)
  const wants=expected.slice(0,6).filter(x=>['未收到','不准入','无推断候选'].includes(x)).length
  has('incoming','实收 '+(everyone?7:4)+'/7');has('incoming','共 '+wants+'/6')
  has('incoming','主动接下 '+expected.filter(x=>x==='已接单').length+' 条')
  batches++
}
const oldBatch=text('batch')
act('visitor','ignore');has('incoming','新条件还没试');assert.equal(text('batch'),oldBatch)
act('intake-undo');assert.equal(get('visitor').value,'explicit')
act('intake-reset');assert.equal(all('#dsq-batch li b').length,0);assert.equal(text('past'),'')
assert(pressed('door-observe'));inspect()

// The clock starts on delivery; time in the queue is deliberately accounted
// separately. The 60-minute convention is stated next to the exercise.
function windows(a,b){
  const readings=all('#dsq-readout .dsq-track b').map(content)
  assert.deepEqual(readings,[a?'计入异常':'不计入',b?'请人关注':'不提醒'])
}
windows(false,false)
run(['minutes','120'],'advance');has('readout','累计排队 2 小时');windows(false,false)
for(let i=1;i<=3;i++){
  act('deliver');assert(get('advance').disabled)
  act('expire');windows(i===3,i===3)
  if(i<3){assert(!get('deliver').disabled);has('notice','次超时')}
}
has('notice','连续第三次超时');assert(get('deliver').disabled)
run(['minutes','59'],'advance');windows(true,true)
run(['minutes','1'],'advance');windows(false,true)
run(['minutes','1380'],'advance');windows(false,false);has('readout','已满 24 小时')
assert(get('dismiss').disabled)
act('watch-undo');windows(false,true);assert.equal(document.activeElement,get('advance'))
run('retry','deliver','finish');windows(false,false);has('readout','新一轮已有决定')
run('watch-reset','deliver','fault','retry')
windows(true,false);has('readout','正在排队或评估')
run('deliver','fault');windows(true,true);has('notice','直接失败')
act('dismiss');windows(true,false)
act('watch-undo');windows(true,true)
run('watch-reset','deliver','finish');has('notice','此前没有记下无法判定');misses('notice','旧问题');assert(get('advance').disabled)
act('watch-reset');assert.equal(document.activeElement,get('minutes'));assert(get('watch-undo').disabled)
assert.equal(get('minutes').value,'60');windows(false,false);inspect()

act('judge');has('conclusion','还缺去向、差异依据、试改时刻')
run(['choice','b'],'mark-speaker','minute-25','judge')
has('conclusion','原单去向可以保留');has('conclusion','点名的方式都相同');has('conclusion','仍有一袋要另评')
misses('conclusion','薄荷');misses('conclusion','09:45')
run('mark-clock','minute-55','judge');has('conclusion','还有更早的一档')
run('minute-45','judge');has('conclusion','三处都对上了')
const first=text('conclusion')
act('stall','hall');assert.equal(text('conclusion'),'');assert.equal(get('choice').value,'')
run(['choice','none'],'mark-clock','minute-55','judge')
has('conclusion','同一分钟');has('conclusion','试改时刻可以保留')
act('stall','yard');assert.equal(text('conclusion'),first);assert(pressed('minute-45'))
act('seed-undo');assert.equal(get('stall').value,'hall');has('conclusion','同一分钟')
act('seed-reset');assert.equal(text('conclusion'),'');assert.equal(get('choice').value,'')
let assignments=0
for(const [location,answer,reason,when]of [['yard','b','clock','45'],['hall','a','origin','55']]){
  act('stall',location)
  for(const choice of ['a','b','both','none'])for(const fact of ['origin','clock','speaker','finish'])for(const minute of ['15','25','35','45','55']){
    run(['choice',choice],'mark-'+fact,'minute-'+minute,'judge')
    const ok=choice===answer&&fact===reason&&minute===when
    assert.equal(text('conclusion').includes('三处都对上了'),ok)
    if(!ok){
      assert.equal(text('conclusion').includes('原单去向可以保留'),choice===answer)
      assert.equal(text('conclusion').includes('选的依据确实能区分两袋'),fact===reason)
      assert.equal(text('conclusion').includes('试改时刻可以保留'),minute===when)
    }
    assert.equal(document.activeElement,get('conclusion'))
    assignments++
  }
}
assert.equal(assignments,160)
const prior=text('conclusion'),parent=host.parentNode
host.remove();parent.appendChild(host)
assert.equal(text('conclusion'),prior);assert.equal(get('stall').value,'hall')
act('seed-reset');assert.equal(get('stall').value,'yard');assert(get('seed-undo').disabled)
act('stall','hall');assert.equal(get('choice').value,'');assert.equal(text('conclusion'),'')
assert(!all('button[aria-pressed=true]').some(n=>n.id.includes('minute-')||n.id.includes('mark-')))
assert.equal(all('iframe,script,form').length,0);close()
console.log('DS-07 OK · '+orders+' 组换规与跟进、'+batches+' 批准入、三次超时与两种时窗、'+assignments+' 组交班、'+ids.size+' 个站内资料锚点、撤销与重置')
