'use strict'
const fs=require('node:fs')
const {one,all,host,document,click,change,assert,close,inspect}=require('./harness.cjs')('0-10')
const words=node=>node.textContent.trim().replace(/\s+/g,' ')
const zone=k=>'[data-mg-zone="'+k+'"] '
const control=(k,z)=>(z?zone(z):'')+'[data-mg="'+k+'"]'
const result=k=>words(one(zone(k)+'.mg-response'))
let count=0
function go(k,z){
 const node=one(control(k,z))
 assert(node&&!node.disabled,k+' unavailable')
 node.focus();click(node)
 assert(host.contains(document.activeElement)&&!document.activeElement.disabled,'lost focus at '+k)
 if(++count%25===0)inspect()
}
function set(k,v){
 const node=one(control(k))
 assert([...node.options].some(x=>x.value===v),k+' no '+v)
 node.focus();change(node,v)
 assert.equal(one(control(k)),node)
 assert.equal(node.value,v)
 assert.equal(node,document.activeElement)
}
const original=host.innerHTML
assert.equal(all('.mg-line').length,12)
assert.equal(all('.mg-checkset>div>span').length,100)
assert(!one('.mg-response'))
for(const a of all('[data-mg-fig] img')){
 const file=a.getAttribute('src')
 assert(/^local-media\/(?:Anth-04|DS-02)\//.test(file)&&fs.existsSync('site/'+file))
 assert(a.alt)
}
assert.deepEqual(all('.mg-index a[href^="#sources/"]').map(x=>x.hash),['#sources/0','#sources/1','#sources/2','#sources/3'])
assert.match(words(one('#margin-shortlist')),/300 条消息.*20 条是工作请求.*只消耗时间的工具/)
const ledger=JSON.parse(fs.readFileSync('site/library/0-10.js','utf8').replace(/^window\.STUDY\["0-10"\]=/,'').trim().slice(0,-1))
const grid=document.createElement('div')
grid.innerHTML=ledger.parts.find(p=>p.id==='sec-10-2').html
const links=[...grid.querySelectorAll('tbody tr')].map(tr=>tr.querySelector('td:nth-child(2) a')?.hash)
const catalog=JSON.parse(fs.readFileSync('study/data/corpus-ledger.json','utf8')).items.filter(r=>r.id!=='MiniMax-01').map(r=>'#source/'+r.id)
assert.equal(catalog.length,67)
assert.deepEqual(links.sort(),catalog.sort())
for(const [k,x] of Object.entries({simple:5.7,mix:5,rerank:3.5,context:3.7,both:2.9})){
 set('base',k)
 const printed=all('.mg-spread b')
 const diff=Math.round((x-1.9)*10)/10
 const ratio=Math.round(diff/x*1000)/10
 assert.equal(words(printed[0]),'约 '+ratio+'%')
 for(const [kind,speed] of [['short',7],['big',67]]){
  const left=words(one('.mg-spread>div:first-child'))
  set('prompt',kind)
  assert.equal(words(one('.mg-spread>div:first-child')),left)
  go('join')
  assert.match(result('quotes'),/找不到对应的量/)
  go('point')
  assert(result('quotes').includes(diff+' 个百分点'))
  go('separate')
  assert(result('quotes').includes('快 '+speed+'%')&&result('quotes').includes('少漏约 '+ratio+'%'))
  assert.match(result('quotes'),/GPT-5.6 之前/)
 }
}
go('reset','quotes')
const getRows=()=>all('.mg-line')
const stats=()=>all('.mg-stats b').map(words)
let groupCount=0
for(const setup of ['plain','find','duo','warm']){
 go(setup)
 const find=setup==='find'||setup==='duo',hot=setup==='duo'||setup==='warm'
 for(const cap of [3.5,4,5,9,10])for(const layout of hot?['normal','swap']:['normal']){
  if(hot)set('zone',layout)
  set('gate','t'+(10*cap))
  const waits=hot?[1.5,1.5,1.5,1.5,1.5,1.5,1.5,1.5,3,3,3,3]:[2,2,2,2,8,8,8,8,8,8,8,8]
  if(layout==='swap')[waits[4],waits[8]]=[waits[8],waits[4]]
  const wrong=find?[5]:[2,5,9]
  let n=0
  for(const [i,row] of getRows().entries()){
   const end=waits[i]+(find?2:1)
   const grade=wrong.includes(i+1)?(end>cap?'两':'缺'):(end>cap?'迟':'过')
   if(grade==='过')n++
   assert.equal(row.dataset.grade,grade)
   assert.equal(words(row.querySelector('b')),end+' 秒')
   const span=[...row.querySelectorAll('.mg-track i')].map(x=>parseFloat(x.style.width))
   assert.deepEqual(span,[(find?15:5),waits[i]*10,5])
  }
  assert.deepEqual(stats(),[hot?'2 秒':'6 秒',wrong.length+'/12',n+'/12'])
  go('ask-5')
  assert.match(result('clock'),/第 05 问.*缺/)
  assert.equal(result('clock').includes('两项都错'),false)
  assert.equal(result('clock').includes('正好压线'),waits[4]+(find?2:1)===cap)
  groupCount++
 }
}
go('reset','clock');go('warm');go('pin')
assert.equal(stats()[2],'9/12')
go('duo')
assert.equal(stats()[2],'7/12')
assert.match(words(one('.mg-delta')),/只预热缓存.*9\/12.*-2 份.*新过 02.*退回 10、11、12/)
go('pin');set('zone','swap')
assert.deepEqual(stats(),['2 秒','1/12','8/12'])
assert.match(words(one('.mg-delta')),/新过 09.*退回 无.*均值和漏项数没变/)
assert.match(words(one('.mg-delta')),/同时踩了两条线/)
go('reset','clock');go('warm');set('gate','t40');go('pin');set('zone','swap')
assert.match(words(one('.mg-delta')),/均值和漏项数没变.*均未超时.*不改变合格份数/)
assert.doesNotMatch(words(one('.mg-delta')),/同时踩了两条线|跨过了时限/)
go('reset','clock');go('duo');go('pin');set('zone','swap')
go('ask-9')
assert.match(result('clock'),/3.5 秒/)
set('gate','t50')
assert.equal(stats()[2],'11/12')
assert.match(words(one('.mg-delta')),/先固定验收条件/)
go('undo','clock')
assert.equal(stats()[2],'8/12')
go('unpin');assert(!one('.mg-delta'))
go('reset','clock')
const checkSet=()=>all('.mg-checkset>div')
const rate=()=>words(one(zone('check')+'.mg-mini'))
const inspectMatrix=()=>{
 const miss=new Set()
 for(const row of checkSet()){
   const xs=Array.from(row.children)
   assert.equal(xs.length,20)
   const errors=xs.flatMap((n,i)=>words(n)==='×'?[i]:[])
   assert.equal(errors.length,2)
   for(const n of errors)miss.add(n)
   assert(row.nextElementSibling.textContent.includes('还有 '+(20-miss.size)+' 张全对'))
 }
 assert(rate().includes((20-miss.size)+'/20，'+(20-miss.size)*5+'%'))
}
inspectMatrix()
assert.match(rate(),/18\/20，90%/)
go('apart');inspectMatrix()
assert.match(rate(),/10\/20，50%/)
for(let i=1;i<=10;i++){
 set('col-1','p'+i)
 set('col-4','p'+(11-i))
 inspectMatrix()
}
go('same')
assert.match(rate(),/18\/20，90%/)
go('reset','check')
go('submit')
assert.match(result('choice'),/还缺/)
const outcome={fair:'route',short:'zero',roomy:'all',cheap:'neutral',edge:'delegate'}
const wantCaveat={fair:['quality'],short:['relax'],roomy:['quality','relax'],cheap:['quality'],edge:['quality','relax']}
let passes=0,trials=0
for(const [where,want] of Object.entries(outcome)){
 go('reset','choice');set('where',where)
 assert.doesNotMatch(words(one('.mg-notice')),/P95|有合格项就安排复测/)
 if(where==='cheap'||where==='edge'){
   const a=words(one(control('where')+' option:checked'))
   assert.match(a,where==='cheap'?/场地甲.*30/:/场地乙.*29/)
   assert.match(words(one('.mg-notice')),where==='cheap'?/800 万/:/1,100 万/)
 }
 for(const pick of ['route','all','neutral','delegate','zero'])for(const basis of ['median','tail','payer'])for(const claim of ['promise','stop','team'])for(const caveat of ['quality','relax','median_ok','cache_all']){
   set('pick',pick);set('basis',basis);set('claim',claim);set('caveat',caveat)
   assert(!one(zone('choice')+'[data-clear]'))
   go('submit')
   const good=pick===want&&basis==='tail'&&claim===(want==='zero'?'stop':'team')&&wantCaveat[where].includes(caveat)
   assert.equal(result('choice').includes('这份预选意见有依据'),good,[where,pick,basis,claim,caveat])
   const names=all('.mg-options [data-clear=true]').map(x=>words(x.parentNode.querySelector('b')))
   assert.deepEqual(names,want==='zero'?[]:[words(one(control('pick')+' option[value="'+want+'"]'))])
   if(claim==='promise')assert.match(result('choice'),/无法保证/)
   if(basis==='payer')assert.match(result('choice'),/没有每单总费用/)
   if(where==='short'&&pick==='all'&&claim==='stop')assert.match(result('choice'),/一边勾选了.*一边又写先不选/)
   if(where==='short'&&pick==='zero'&&basis==='tail'&&claim==='stop'&&(caveat==='median_ok'||caveat==='cache_all'))assert.doesNotMatch(result('choice'),/做出的预选|推翻预选/)
   if(where==='fair'&&pick==='route'&&basis==='tail'&&claim==='team'&&caveat==='quality')assert.doesNotMatch(result('choice'),/逐次分布缺口/)
   if(where==='roomy'&&pick==='all'&&basis==='tail'&&claim==='team'&&caveat==='relax')assert.match(result('choice'),/15\.5 与 15\.7 分钟.*保留直通/)
   if(where==='edge'&&pick==='delegate'&&basis==='tail'&&claim==='team'&&caveat==='relax')assert.match(result('choice'),/29\.0 分钟压线.*尾部差距不成立/)
   passes+=Number(good)
   trials++
 }
}
assert.equal(passes,7)
assert.equal(trials,900)
assert.match(words(one('#margin-check')),/五步流程/)
assert.match(words(one('#experiment')),/2024 年 9 月.*20 万 Token.*2026 年 3 月/)
go('reset','choice')
const tidy=s=>s.replace(/<span role="status" aria-atomic="true" class="mg-speak">.*?<\/span>/g,'')
assert.equal(tidy(host.innerHTML),tidy(original))
close()
console.log('0-10 · 10 组相对读数，'+groupCount+' 个十二问台账，重合与分离，'+trials+' 份预选判断、原图和索引通过')
