'use strict'
const fs=require('node:fs'),path=require('node:path')
const {one,all,click,change,inspect,document,assert,close}=require('./harness.cjs')('Goog-06')
const sel=(id,part)=>'[data-ace-unit="'+id+'"] '+part
const control=(id,k)=>one(sel(id,'[data-ace="'+k+'"]'))
const text=(id,part='.ace-feedback')=>one(sel(id,part))?.textContent.trim().replace(/\s+/g,' ')||''
const step=(id,...keys)=>{
  for(const key of keys){
    const [k,v]=key.split('='),el=control(id,k)
    assert(el&&!el.disabled&&!el.closest('[hidden]'),id+' '+k)
    if(v!=null&&el.value===v)continue
    el.focus()
    if(v!=null){
      change(el,v)
      assert.strictEqual(el,control(id,k))
      assert.equal(el.value,v)
      assert.strictEqual(el,document.activeElement)
    }else{
      click(el)
      assert(document.activeElement.isConnected)
      const title=one(sel(id,'.ace-feedback strong'))
      if(title&&k!=='undo'&&k!=='reset'){
        assert.equal(document.activeElement,title,id+' '+k)
        assert.strictEqual(document.getElementById(title.getAttribute('aria-describedby')),title.nextElementSibling)
      }
    }
  }
}
const power=(...keys)=>step('power',...keys)
const page=(...keys)=>step('page',...keys)
const map=(...keys)=>step('map',...keys)
const plan=(...keys)=>step('plan',...keys)
const board=()=>text('power','.ace-host')
const evidence=()=>text('map','.ace-pair')
const read=()=>text('plan')
const outcomes=()=>text('map')
const usage=()=>text('page','.ace-top')
const p=path.resolve(__dirname,'../../site')
for(const link of all('a')){
  const [kind,n,m,sub]=link.hash.slice(1).split('/')
  if(kind==='learn'){
    assert(fs.readFileSync(path.join(p,'features',n+'-'+m+'.js'),'utf8').includes('id="'+sub+'"'),link.hash)
    continue
  }
  assert.equal(kind,'source')
  const js=fs.readFileSync(path.join(p,'library',n+'.js'),'utf8')
  const doc=JSON.parse(js.slice(js.indexOf('{'),js.lastIndexOf(';')))
  assert(doc.parts.some(x=>x.id===m||x.html.includes('id="'+m+'"')),link.hash)
}
const original=fs.readFileSync(path.join(p,'../raw/google-cloud/goog-06-agent-compute-engine-deep-dive.md'),'utf8').split('\n')
for(const [i,part] of [[54,'harness'],[85,'single-tenant'],[86,'zero persistent secrets'],[91,'outside the execution sandbox'],[97,'controls everything inside the sandbox'],[99,'full root compromise'],[100,'without a standard external network card'],[118,'short-lived'],[119,'Workforce'],[123,'off-node Agent Gateway'],[137,'background tasks'],[145,'Copy-on-Write'],[153,'disk attachment slots'],[159,'Persistent user workspaces'],[182,'geographic boundaries'],[208,'targeted for preview']])assert(original[i-1].includes(part),i+' original')
const initial=board()
assert.doesNotMatch(one('#experiment').innerHTML,/让照片台睡下|让水线台导完|后台导图中|前后台已空|第 [12] 版/)
const screens=()=>all('.ace-up .ace-trace').map(n=>n.getAttribute('d'))
assert.equal(screens().length,2)
assert.equal(screens()[0],screens()[1])
assert(!control('power','render'))
power('power-2')
assert.equal(board(),initial);assert.match(text('power'),/还得等/)
assert(!control('power','render'))
power('undo','power-0')
assert.match(text('power'),/前台和后台都空了.*第 1 版/)
assert.equal(all('.ace-up strong')[0].textContent,'尚未核对')
assert(!control('power','render'))
power('undo')
assert.equal(board(),initial)
assert.equal(document.activeElement,control('power','power-0'))
power('power-1')
assert.match(board(),/尚未核对.*后台导图中/)
assert.notEqual(screens()[0],screens()[1])
assert.match(text('power'),/仍看得到导图/)
power('undo')
assert.equal(board(),initial);assert(!control('power','render'))
power('power-1','power-0','power-2');assert.match(board(),/打开的会话\s*3/)
power('power-0');assert.match(text('power'),/还得等/)
power('render');assert.match(board(),/活跃机位 2 \/ 2/)
power('power-1');assert(control('power','render').disabled)
power('power-0');assert.match(text('power'),/第 1 版/)
power('power-2','power-1');assert.match(text('power'),/第 2 版/)
power('render','power-1');assert.match(text('power'),/仍看得到导图/)
assert.match(text('power'),/空位仍有 0 个/)
power('undo','undo');assert.match(board(),/前后台已空/)
power('reset');assert.equal(board(),initial)
let traces=0
for(let mask=0;mask<27;mask++){
  const states=['up','up','new']
  power('reset')
  for(let i=0;i<3;i++){
    const x=Math.floor(mask/(3**i))%3
    power('power-'+x)
    if(states[x]==='up'){if(x!==1)states[x]='down'}
    else if(states.filter(v=>v==='up').length<2)states[x]='up'
    assert.deepEqual(all('.ace-desk').map(d=>d.className.split(' ').at(-1)),states.map(v=>'ace-'+v))
    assert.equal(all('.ace-up').length,states.filter(v=>v==='up').length)
  }
  traces++
}
power('reset')
const occupied=(n,limit=12)=>{
  assert.equal(usage(),'已占 '+n+' / '+limit+' 页4 页基底 ＋ '+(n-4)+' 页私有副本')
  assert.equal(all('.ace-ledger span').length,limit)
  assert.equal(all('.ace-fixed').length,4)
  assert.equal(all('.ace-filled').length,n-4)
  assert.equal(all('.ace-own').length,n-4)
}
const marks=()=>all('.ace-cell').map(n=>n.classList.contains('ace-own')?parseInt(n.textContent):0)
assert.doesNotMatch(one('#ace-pages').textContent,/12 页私有|共 16 页|多用 4 页/)
occupied(4)
page('draw','draw')
occupied(5);assert.equal(one('.ace-target').textContent,'8 笔')
assert.match(text('page'),/没有新开页.*省下 7 页/)
page('who=1','draw')
occupied(6);assert.match(text('page'),/新开 1 页.*甲的同页 8 笔/)
page('spread');occupied(9);assert.match(text('page'),/新开 3 页/)
assert.deepEqual(marks(),[8,0,0,0,5,1,1,1,0,0,0,0])
page('who=2','spread')
occupied(9);assert.match(text('page'),/整批未落笔.*合计要 13 页，超出 1 页/)
assert.equal(all('.ace-short').length,4);assert(control('page','borrow'))
page('part=3');assert(!control('page','borrow'));assert(!one('.ace-short'))
page('undo');assert(control('page','borrow'));assert(one('.ace-short'))
page('borrow')
occupied(13,16);assert.match(text('page'),/借入 4 页再试.*多用 1 页/)
page('undo');assert.equal(document.activeElement,control('page','borrow'))
occupied(9);assert.match(text('page'),/整批未落笔/)
page('draw');occupied(10);assert.match(text('page'),/三台都有批注，没借备用页/)
assert(!control('page','borrow'))
assert.match(text('page','.ace-arch'),/合计要 13 页，超出 1 页/)
page('reset','spread','who=1','spread')
occupied(12);assert.match(text('page'),/刚好持平/)
page('draw');occupied(12);assert.match(text('page'),/没有新开页/)
const unchanged=marks()
page('who=2','draw');assert.deepEqual(marks(),unchanged)
assert.match(text('page'),/超出 1 页/)
page('spread');occupied(12);assert.deepEqual(marks(),unchanged)
assert.match(text('page'),/合计要 16 页，超出 4 页/)
page('borrow');occupied(16,16);assert.match(text('page'),/共 16 页.*多用 4 页/)
page('repay');occupied(16,16);assert.match(text('page'),/还需腾出 4 页/)
page('who=0','wipe');occupied(12,16)
assert.match(text('page'),/清掉 4 笔，收回 4 页.*甲还没有批注/)
page('repay');occupied(12);assert.match(text('page'),/已归还 4 页/)
page('undo','undo');occupied(16,16)
page('reset','draw','who=1','spread','who=2','draw','part=2','draw')
occupied(11)
const last=marks()
page('spread');occupied(11);assert.deepEqual(marks(),last)
assert.equal(all('.ace-short').length,2)
assert.match(text('page'),/芦苇、栈道另留 2 页.*合计要 13 页，超出 1 页/)
page('borrow');assert.deepEqual(marks().slice(-4),[5,1,5,1])
page('reset')
let batches=0
for(const order of ['012','021','102','120','201','210']){
  for(let mask=0;mask<8;mask++){
    page('reset')
    let demand=4
    for(const g of order){
      const spread=mask&(1<<+g)
      demand+=spread?4:1
      page('who='+g,spread?'spread':'draw')
    }
    if(demand>12){
      assert(control('page','borrow'));assert.match(text('page'),/整批未落笔/)
      page('borrow')
    }
    occupied(demand,demand>12?16:12)
    assert.equal(marks().reduce((a,b)=>a+b),12)
    assert(text('page').includes('三台累计 12 笔，共 '+demand+' 页'))
    assert.match(text('page'),/三台都有批注/)
    batches++
  }
}
assert.equal(all('.ace-base svg').length,4)
page('reset');inspect()
let access=0
for(const who of ['owner','agent'])for(const to of ['desk','station'])for(const valid of [false,true])for(const policy of ['both','station','closed'])for(const restart of ['stay','new','rewind']){
  map('reset','edit','save','edit','who='+who,'to='+to,'policy='+policy)
  if(!valid)map('grant')
  if(restart!=='stay')map(restart)
  if(restart==='stay')assert.match(evidence(),/东桥，未保存/)
  else assert.match(evidence(),/临时预览\s*无/)
  map('put')
  const scope=policy==='both'||(policy==='station'&&to==='station')
  const identity=who==='owner'?to==='desk'&&valid:to==='station'
  const allowed=identity&&scope
  assert.equal(control('map','policy').value,policy)
  assert.equal(outcomes().includes('本次交图不在范围内'),!scope)
  assert.equal(outcomes().includes('这个展位在范围内'),scope)
  assert.equal(outcomes().includes('代办已过期'),who==='owner'&&!valid)
  assert.equal(outcomes().includes('委托有效'),who==='owner'&&identity)
  assert.equal(outcomes().includes('符合岗位职责'),who==='agent'&&identity)
  assert(outcomes().includes(restart==='new'?'环境 2':'环境 1'))
  assert.equal(outcomes().includes('交出了'),allowed)
  if(who==='owner'&&!valid)assert(outcomes().includes('代办已过期'))
  if(who==='agent'&&to==='desk')assert.match(outcomes(),/岗位不能/)
  if(who==='owner'&&to==='station')assert.match(outcomes(),/只覆盖林老师/)
  map('verify')
  const panel=one('.ace-pair>div:nth-child(2)')
  if(allowed){
    const name=panel.querySelector('svg').getAttribute('aria-label')
    assert.equal(name,(to==='desk'?'林老师的专栏':'站内图册')+'已登记的图，标记在'+(restart==='rewind'?'西滩':'北岛'))
    assert(outcomes().includes(restart==='rewind'?'第 1 版':'第 2 版'))
    map('put');assert.match(outcomes(),/未重复提交/)
    map('rewind','verify')
    assert.equal(outcomes().includes('标记在不同地方'),restart!=='rewind')
    map('to='+(to==='station'?'desk':'station'),'verify')
    assert.match(outcomes(),/尚未登记/)
  }else{assert.match(outcomes(),/尚未登记/);assert(panel.textContent.includes('空展位')&&!panel.querySelector('svg'))}
  access++
}
map('reset','edit','save','who=owner','put','grant','rewind','verify')
assert.match(outcomes(),/第 2 版.*北岛.*第 1 版.*西滩/)
map('edit','save','verify');assert.match(outcomes(),/点位相同，版本不同/)
map('undo','undo','new','verify')
assert.match(outcomes(),/标记在不同地方/)
map('reset','who=owner','put','verify','put')
assert.match(outcomes(),/未重复提交/)
map('edit','save','put','verify','rewind')
assert(evidence().includes('第 2 版'))
map('verify');assert.doesNotMatch(outcomes(),/替换了第/)
map('put');assert.doesNotMatch(outcomes(),/替换了第/)
map('verify')
assert.match(outcomes(),/登记的是第 1 版.*与本地已保存版本相同/)
assert.match(outcomes(),/重新交出的第 1 版替换了第 2 版.*选用哪版仍要另核/)
map('policy=closed','put','verify');assert.match(outcomes(),/最近一次换展时.*第 1 版替换了第 2 版/)
map('to=station','verify');assert.doesNotMatch(outcomes(),/替换了第/)
assert.match(text('map','.ace-arch'),/第 2 版/)
map('reset','edit','save','who=owner','put','verify','policy=station','rewind','new','put')
assert.match(outcomes(),/环境 2.*委托有效.*只准交到站内图册.*不在范围内/)
map('grant','policy=closed','to=station','put')
assert.match(outcomes(),/代办已过期.*只覆盖林老师.*暂停所有交图.*不在范围内/)
map('to=desk','policy=both','put')
assert.match(outcomes(),/代办已过期.*这个展位在范围内/)
map('verify');assert.match(outcomes(),/登记的是第 2 版.*第 1 版/)
map('grant','put','verify');assert.match(outcomes(),/登记的是第 1 版/)
map('policy=closed','put');assert.doesNotMatch(outcomes(),/未重复提交/)
map('undo','undo');assert.match(outcomes(),/登记的是第 1 版/)
assert.equal(control('map','policy').value,'both')
assert.match(text('map','.ace-arch'),/环境 2.*只准交到站内图册.*代办已过期.*暂停所有交图/)
map('reset');inspect()
function first(){
  plan('reset','slot-e10','trailer','slot-w10','basis=local','check')
  assert(one('.ace-stored'));assert.match(read(),/首排成立/)
}
plan('check');assert.match(read(),/还缺一条依据/)
plan('slot-w10','trailer','slot-e10','basis=slot','check')
assert.match(read(),/排程和依据都要重核.*原声不能离开东馆/)
assert.doesNotMatch(read(),/对调后，哪一卷会离开/)
plan('basis=local','check')
assert.match(read(),/依据可以留/)
first()
// Switching second-round news must keep baseline grid statuses until check is submitted.
plan('extra=clear')
assert.match(control('plan','slot-e9').textContent,/导出尚未结束/)
plan('extra=west')
assert.match(control('plan','slot-w9').textContent,/镜像未就绪/)
plan('extra=low')
assert.match(control('plan','slot-e9').textContent,/导出尚未结束/)
plan('slot-e9','basis=slot','check')
assert.match(read(),/CPU 低不等于后台导出已结束/)
assert.match(control('plan','slot-e9').textContent,/导出尚未结束/)
plan('basis=idle','check')
assert.match(read(),/排程和依据都要重核.*CPU 低不等于后台导出已结束/)
plan('extra=clear','slot-e9','basis=slot','check')
assert.match(read(),/机位可以保留，再看依据/)
assert.match(control('plan','slot-e9').textContent,/可用/)
plan('extra=west','slot-w9','basis=idle','check')
assert.match(read(),/机位可以保留，再看依据/)
assert.match(control('plan','slot-w9').textContent,/可用/)
const rooms=['','e9','e10','e11','w9','w10','w11']
const place=(who,loc)=>{
  plan(who)
  const pressed=one('.ace-days [aria-pressed="true"]')?.dataset.ace.slice(5)||''
  if(pressed!==loc)plan(loc?'slot-'+loc:'empty')
}
let schedules=0,correct=0
for(const [extra,basis,valid] of [
  ['','slot',['e10/']],['low','slot',['e10/']],
  ['clear','idle',['e10/e9','e9/e10']],['west','image',['e10/w9']],
  ['later','due',['e10/e11','e10/w11']]
]){
  for(const master of rooms){
    first()
    if(extra)plan('extra='+extra)
    place('master',master)
    for(const trailer of rooms){
      place('trailer',trailer)
      const legal=valid.includes(master+'/'+trailer)
      plan('basis=load','check')
      assert.equal(read().includes('机位可以保留'),legal)
      plan('basis='+basis,'check')
      assert.equal(/按时完成|保住原声/.test(read()),legal,[extra,master,trailer,read()].join(' '))
      assert.equal(/需要再约/.test(read()),legal&&!trailer)
      assert.equal(read().includes('不能同时处理'),!!master&&master===trailer)
      assert(text('plan','.ace-stored').includes('东馆 10:00，宣传 西馆 10:00'))
      if(legal&&extra==='later')assert.match(read(),/11:00 或之前做完/)
      correct+=+legal;schedules++
    }
  }
}
assert.equal(correct,7)
first()
plan('extra=low','master','empty','trailer','slot-e10','basis=slot','check')
assert.match(read(),/依据可以留.*还没安排优先的原声卷/)
plan('extra=later','slot-w11','master','slot-w11','basis=owner','check')
assert.match(read(),/排程和依据都要重核.*原声不能离开东馆.*原声到 12:00 才结束.*一台机不能同时/)
assert.doesNotMatch(read(),/宣传到 12:00/)
plan('basis=due','check')
assert.match(read(),/依据可以留.*原声不能离开东馆.*原声到 12:00 才结束.*一台机不能同时/)
plan('slot-e10','check');assert.match(read(),/两卷都能按时完成/)
for(const proof of ['','low']){
  first();if(proof)plan('extra='+proof)
  plan('empty','basis=due','check')
  assert.match(read(),/机位可以保留.*首排之后确实变了/)
  plan('basis=slot','check')
  assert.match(read(),/西馆 10:00 被占用，原截止时间没改/)
  plan('extra=later','slot-e11','basis=due','check')
  assert.match(read(),/两卷都能按时完成/)
}
first()
plan('extra=clear','slot-e9','basis=idle','check')
const before=read()
plan('extra=west');assert(!read());assert.equal(control('plan','slot-w10').getAttribute('aria-pressed'),'true')
assert.match(control('plan','slot-w9').textContent,/镜像未就绪/)
plan('undo');assert.equal(read(),before);assert.equal(document.activeElement,control('plan','extra'))
plan('reset');inspect()
assert.equal(all('.ace-arch').length,0)
console.log('Goog-06',{traces,batches,access,schedules,correct,links:all('a').length})
close()
