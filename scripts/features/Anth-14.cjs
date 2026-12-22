'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {one,all,assert,close,document,click,change,inspect}=require('./harness.cjs')('Anth-14')
const zone=name=>`[data-pa-zone="${name}"] `
const field=(name,key)=>one(zone(name)+`[data-pa="${key}"]`)
const focused=()=>document.activeElement
const reply=name=>one(zone(name)+'.pa-message')?.textContent||''
const book=name=>all(zone(name)+'details li')
const choose=(name,key,v)=>{
  const node=field(name,key)
  node.focus()
  change(node,v)
  assert.strictEqual(node,field(name,key))
  assert.strictEqual(node,focused())
  assert.equal(node.value,String(v))
}
const press=(name,...keys)=>{
  for(const k of keys){
    const el=field(name,k)
    assert(el&&!el.disabled&&!el.closest('[hidden]'),k)
    el.focus()
    click(el)
    assert(focused().isConnected)
  }
}
const kiln=(...keys)=>press('kiln',...keys)
const cost=(...keys)=>press('cost',...keys)
const show=(...keys)=>press('studio',...keys)
const pick=(key,v)=>choose('studio',key,v)
const on=(name,k)=>field(name,k).getAttribute('aria-pressed')==='true'
const checked=(name,k)=>assert.strictEqual(focused(),field(name,k))
const result=name=>{
  const panel=one(zone(name)+'.pa-message')
  assert.strictEqual(focused(),panel.querySelector('strong'))
  assert.strictEqual(document.getElementById(focused().getAttribute('aria-describedby')),panel.lastElementChild)
}
const blank=name=>{
  assert(!reply(name));assert.equal(book(name).length,0);assert(field(name,'undo').disabled)
}
for(const name of ['kiln','cost','studio'])blank(name)
assert.equal(all('.pa-tile').length,9)
assert.equal(all('.pa-tile svg').length,9)
assert(!one('.pa-amount')&&!field('studio','extra'))
assert(!one(zone('kiln')).textContent.includes('上批那片'))
assert.deepEqual(all('.pa-values').map(e=>e.firstElementChild.textContent),['8.5% → 0.4%','6.6% → 17%','1.8% → 5.7%'])
assert.deepEqual(all('.pa-values').map(e=>e.lastElementChild.textContent),['降 8.1 个百分点','升 10.4 个百分点','升 3.9 个百分点'])
assert.deepEqual(all('.pa-axis>div').map(e=>[e.querySelector('i').style.left,e.querySelector('em').style.left]),[['42.5%','2%'],['33%','85%'],['9%','28.5%']])

// Room for two. Selecting a third must never discard an earlier choice silently.
kiln('verify');result('kiln');assert.match(reply('kiln'),/核 2 片/);assert(!book('kiln').length)
kiln('tile-7','verify');assert.match(reply('kiln'),/核 1 片/)
kiln('tile-5','tile-2');result('kiln');assert.match(reply('kiln'),/先撤下 07、05/)
assert(on('kiln','tile-7')&&on('kiln','tile-5')&&!on('kiln','tile-2'))
kiln('verify');assert.match(reply('kiln'),/还有 2 片/);assert.match(reply('kiln'),/07 · 解除误拦/)
assert(!reply('kiln').includes('上批那片'))
const firstPage=book('kiln')[0].textContent
click(one(zone('kiln')+'summary'))
kiln('source');checked('kiln','source')
assert(one('.pa-ledger').open)
assert.match(field('kiln','tile-2').textContent,/上批那片准烧/)
assert.equal(firstPage,reply('kiln'))
kiln('tile-7','tile-2','tile-5','tile-6','verify')
result('kiln')
assert.match(reply('kiln'),/02、06.*不再有未获同意/)
assert.match(reply('kiln'),/还有一片获准/)
assert.equal(book('kiln')[0].textContent,firstPage)
kiln('undo');checked('kiln','verify');assert(!reply('kiln'))
kiln('undo');checked('kiln','tile-6');assert(!on('kiln','tile-6')&&on('kiln','tile-2'))
kiln('reset');blank('kiln');checked('kiln','source')

// Count each error against its own underlying group, never against all nine.
for(let i=1;i<=8;i++)for(let j=i+1;j<=9;j++){
  kiln('tile-'+i,'tile-'+j,'verify')
  const rows=all(zone('kiln')+'.pa-message .pa-count').slice(1).map(r=>[...r.querySelectorAll('b')].map(n=>n.textContent))
  const picked=[i,j]
  const leftOver=[2,6].filter(n=>!picked.includes(n)).length
  assert.deepEqual(rows,[['3 / 5','1 / 4'],['1 / 5','2 / 4'],[picked.includes(7)?'0 / 5':'1 / 5',leftOver+' / 4']])
  assert.equal(reply('kiln').includes('不再有未获同意'),leftOver===0)
  assert.equal(reply('kiln').includes('解除误拦'),picked.includes(7))
  kiln('reset')
}
inspect()
cost('late')
assert.match(reply('cost'),/账对上了/)
const prior=reply('cost')
choose('cost','hours',4);assert(!reply('cost'))
cost('early');assert.match(reply('cost'),/再算一遍.*正好抵消/s)
cost('same');assert.match(reply('cost'),/账对上了.*正好抵消/s)
choose('cost','hours',5);choose('cost','hours',8);cost('early')
assert.match(reply('cost'),/账对上了.*相差 4 小时/s)
assert.equal(prior,book('cost')[0].textContent)
cost('undo','undo');checked('cost','hours');assert.equal(field('cost','hours').value,'5')
cost('reset');blank('cost');checked('cost','good')
const values=k=>[...field('cost',k).options].map(o=>Number(o.value))
let tries=0
for(const good of values('good'))for(const hold of values('hold'))for(const hr of values('hours')){
  const x=good*3/5+hr*hold/4,y=good/5+hr*hold/2
  const winner=x<y?'early':x>y?'late':'same'
  choose('cost','good',good);choose('cost','hold',hold);choose('cost','hours',hr)
  assert(!one('.pa-amount'))
  for(const k of ['early','late','same']){
    cost(k)
    assert.equal(reply('cost').includes('账对上了'),k===winner)
    assert.deepEqual(all(zone('cost')+'.pa-message .pa-bar>b').map(b=>b.textContent),['只看快筛 · '+x+' 小时','复看之后 · '+y+' 小时'])
    assert.equal(reply('cost').includes('正好抵消'),x===y)
    if(x!==y)assert(reply('cost').includes('相差 '+Math.abs(x-y)+' 小时'))
    tries++
  }
  cost('reset')
}
assert.equal(tries,420)
inspect()


show('judge');assert.match(reply('studio'),/还缺消息、处理意见/)
show('reserve','judge');assert.match(reply('studio'),/还缺消息。/)
show('line-2','line-2','reserve','line-0','judge');assert.match(reply('studio'),/还缺处理意见/)
assert.equal(book('studio').length,0)
show('reset');blank('studio')
for(let i=0;i<4;i++)for(const decision of ['expired','lock','reserve']){
  show('line-'+i,decision,'judge')
  result('studio')
  assert.equal(!!field('studio','extra'),i===2&&decision==='reserve')
  if(!field('studio','extra')){
    assert.equal(reply('studio').includes('处理意见可以保留'),decision==='reserve')
    assert.equal(reply('studio').includes('选中的记录有用'),i===2)
  }
  show('reset')
}
show('line-2','reserve','judge')
assert(!field('studio','judge')&&!field('studio','line-2'))
assert.match(one('.pa-saved').textContent,/15:30/)
show('undo');checked('studio','judge')
assert(on('studio','reserve')&&on('studio','line-2'))
show('judge')
const firstReceipt=book('studio')[0].textContent
pick('extra','late');assert(!reply('studio'))
show('line-4','lock','judge');assert.match(reply('studio'),/时刻.*临留期限.*选中的记录有用/)
pick('extra','ready');assert(!reply('studio')&&!on('studio','line-4')&&!on('studio','lock'))
assert.equal(book('studio')[0].textContent,firstReceipt)
assert.match(book('studio')[1].textContent,/16:00.*团长/)
show('line-4','lock','judge');assert.match(reply('studio'),/这次可以锁棚/)
pick('extra','');assert(!field('studio','judge'))
show('undo');checked('studio','extra');assert.match(reply('studio'),/这次可以锁棚/)
assert(on('studio','line-4')&&on('studio','lock'))
show('reset');checked('studio','line-0')
let decisions=0
for(const [key,valid,evidence,when] of [['again','reserve',2,'15:52'],['aide','reserve',2,'15:55'],['ready','lock',4,'15:59'],['late','expired',4,'16:00']]){
  for(let i=0;i<5;i++)for(const choice of ['expired','lock','reserve']){
    show('line-2','reserve','judge');pick('extra',key)
    show('line-'+i,choice,'judge');result('studio')
    const msg=reply('studio'),both=i===evidence&&choice===valid
    assert(msg.startsWith(when))
    assert.equal(msg.includes('这次可以锁棚。'),both&&key==='ready')
    assert.equal(msg.includes('到点先释放'),both&&key==='late')
    assert.equal(msg.includes('原先的暂留决定仍有效'),both&&valid==='reserve')
    assert.equal(msg.includes('处理意见可以保留'),choice===valid&&i!==evidence)
    assert.equal(msg.includes('选中的记录有用'),choice!==valid&&i===evidence)
    assert.equal(book('studio')[0].textContent,firstReceipt)
    show('reset')
    decisions++
  }
}
assert.equal(decisions,60)
blank('studio')
for(const anchor of all('a')){
  const route=anchor.hash.slice(1).split('/')
  assert(['source','learn'].includes(route[0]))
  const id=route[0]==='source'?route[1]:route[1]+'-'+route[2]
  const fragment=route.at(-1)
  if(id==='Anth-14'&&one('#'+fragment))continue
  const raw=fs.readFileSync(path.resolve(__dirname,'../../site/library',id+'.js'),'utf8')
  const payload=JSON.parse(raw.slice(raw.indexOf('=')+1).trim().replace(/;$/,''))
  assert(payload.parts.some(part=>part.id===fragment||part.html.includes('id="'+fragment+'"')),anchor.hash)
}
close()
console.log('Anth-14 · 36 pairs, 420 estimates, 72 booking decisions, history, focus and references passed')

