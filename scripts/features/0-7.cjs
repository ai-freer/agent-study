'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {host,one,all,document,click,change,assert,inspect,close}=require('./harness.cjs')('0-7')
const part=id=>'[data-lp-zone="'+id+'"]'
const at=(id,selector)=>one(part(id)+' '+selector)
const key=(id,k)=>at(id,'[data-lp="'+k+'"]')
const line=(id,sel='.lp-note')=>at(id,sel)?.textContent.replace(/\s+/g,' ').trim()||''
const current=id=>line(id,'.lp-shell')
const focus=()=>{
  const node=document.activeElement
  assert(host.contains(node)&&!node.disabled&&!node.closest('[hidden]'),'focused field must remain available')
}
function clickAt(id,...actions){
  for(const k of actions){
    const el=key(id,k)
    assert(el&&!el.disabled,id+' '+k+' is missing')
    el.focus()
    click(el)
    focus()
  }
}
function select(id,k,v){
  const el=key(id,k)
  if(el.value===String(v))return
  el.focus()
  change(el,v)
  assert.equal(el,key(id,k),k+' keep native select')
  assert.equal(el.value,String(v))
  assert.equal(document.activeElement,el)
}
const selected=(id,k)=>key(id,k).getAttribute('aria-pressed')==='true'
const reset=id=>{
  clickAt(id,'reset')
  assert(key(id,'undo').disabled)
  assert.equal(line(id),'')
  assert(!at(id,'details'))
}
const targets=new Map()
for(const a of all('a')){
  assert(a.hash.startsWith('#source/')||a.hash.startsWith('#learn/'))
  const [,id,n,sub]=a.hash.split('/')
  const k=sub?id+'-'+n:id,loc=sub||n
  if(k==='0-7'&&one('#'+loc))continue
  if(!targets.has(k)){
    const data=fs.readFileSync(path.join(__dirname,'../../site/library',k+'.js'),'utf8').trim()
    targets.set(k,JSON.parse(data.substring(data.indexOf('=')+1).replace(/;$/,'')))
  }
  assert(targets.get(k).parts.some(p=>p.id===loc||p.html.includes('id="'+loc+'"')),a.hash)
}
assert(!one('form,img,video,iframe,script,a[href^="http"]'))
assert.equal(all('[data-lp-zone]').length,5)

// The commission and the paper have different lifetimes.
const press=(...a)=>clickAt('counter',...a)
const firstPage=()=>line('counter','.lp-leaf')
const windowLabel=()=>line('counter','.lp-gallery')
const item=k=>key('counter',k)
assert(!item('order')&&!item('hang'))
press('send')
assert.match(line('counter'),/没有接单/)
assert.match(windowLabel(),/山静/)
press('trim')
assert.match(firstPage(),/已删/)
press('whole','order','send','send')
assert.match(line('counter'),/没有重开/)
assert.match(firstPage(),/请把《春潮》挂到东窗/)
assert.match(windowLabel(),/山静/)
press('order','order','hang')
assert.match(line('counter'),/退回第 1 号单.*第 2 号/)
assert(!item('hang'))
assert.match(windowLabel(),/山静/)
press('undo')
assert.equal(document.activeElement,item('hang'))
press('hang','send','hang','order')
assert.match(line('counter'),/已挂.*留在窗里/)
assert.match(windowLabel(),/春潮/)
press('trim','send')
assert.match(firstPage(),/已删/)
assert.match(windowLabel(),/春潮/)
press('order','send')
assert.match(line('counter'),/不重复/)
assert.match(line('counter','details'),/第 1 号单已排队.*退回第 1 号单.*第 2 号单已排队.*换成了.*收回第 2/)
reset('counter')
press('trim','order','send','order','hang')
assert.match(line('counter'),/单已撤.*山静/)
press('order','send','hang')
assert.match(line('counter'),/讲义的例句还没收全/)
press('whole')
assert.match(line('counter'),/讲义的例句完整.*春潮/)
reset('counter')
inspect()

// A desk can decline a new impression while an old one is still a valid proof.
const room=(...a)=>clickAt('room',...a)
const work=(k,v)=>select('room',k,v)
const proof=()=>line('room','.lp-imprint')
const just=()=>line('room')
function arrange(bits){
  for(let n=0;n<3;n++){
    const k='wood-'+n
    if(selected('room',k)!==!!(bits&(1<<n)))room(k)
  }
}
room('east')
assert.match(just(),/验样通过.*只能读/)
const old=proof()
const firstDelivery=line('room','details li')
assert.match(firstDelivery,/当时用的工作桌只看成品.*只通东校/)
work('desk','pair')
assert.equal(line('room','details li'),firstDelivery)
room('print')
assert.match(just(),/取不到鹭.*第 1 张/)
assert.equal(proof(),old)
room('east')
assert.match(just(),/验样通过/)
arrange(5)
room('print','east')
assert.match(just(),/少了鹭。多带了梅。图案数/)
assert.match(line('room','.lp-state'),/第 1 张/)
work('desk','full')
arrange(3)
room('east')
assert.match(just(),/第 2 张.*多带了梅/)
room('print')
work('route','none')
room('east')
assert.match(just(),/没有通往东校/)
work('route','west')
room('west')
assert.match(just(),/只写了东校/)
assert.doesNotMatch(just(),/没有通往/)
assert.equal(line('room','details li'),firstDelivery)
assert.match(line('room','details'),/能印竹、梅.*少了鹭.*多带了梅.*三块版都能印.*只能留店.*只通西校/)
room('undo','undo')
assert.equal(key('room','route').value,'none')
assert.match(just(),/没有通往东校/)
let proofs=0,routes=0
for(const desk of ['read','pair','full']){
  for(let bits=0;bits<8;bits++){
    reset('room')
    work('desk',desk)
    arrange(bits)
    room('print')
    const done=bits!==0&&desk!=='read'&&!(desk==='pair'&&(bits&2))
    const contents=done?bits:3
    assert.equal(proof().includes('第 2 张'),done)
    room('east')
    assert.equal(just().includes('验样通过'),contents===3)
    assert.equal(just().includes('少了'),(contents&3)!==3)
    assert.equal(just().includes('多带了'),!!(contents&4))
    assert.equal(just().includes('图案数看起来刚好'),contents===5||contents===6)
    proofs++
  }
  for(const route of ['east','west','none','both'])for(const to of ['east','west']){
    reset('room')
    work('desk',desk);work('route',route);room(to)
    const connected=route===to||route==='both'
    assert.equal(just().includes('验样通过'),to==='east'&&connected)
    assert.equal(just().includes('没有通往'),!connected)
    assert.equal(just().includes('只写了东校'),to==='west')
    routes++
  }
}
reset('room')
inspect()

// Reconstruct the total error cost per hypothetical shift from the
// original rows separately, not by the delta formula used in the UI.
const judge=(...a)=>clickAt('filter',...a)
let votes=0
const outcomes=new Set()
for(const x of [0,1,5,10,15,20,25,40,50,80,180,500,2000])for(const y of [1,5,10,20,21,30,50,80,81,82,100,200,500]){
  reset('filter')
  select('filter','risk',x);select('filter','repair',y)
  assert(!line('filter')&&!at('filter','.lp-account'))
  const bill=(ordinary,missed)=>(2000-x)*ordinary+x*missed*y
  const change=[bill(85,66)-bill(4,170),bill(85,18)-bill(4,57)]
  const right=change.some(x=>x===0)?2:change.every(x=>x>0)?0:change.every(x=>x<0)?3:1
  outcomes.add(right)
  const expected=change.map(x=>!x?'持平':(x>0?'省 ':'多花 ')+Math.abs(x)/1000+' 分钟')
  for(let v=0;v<4;v++){
    judge('guess-'+v)
    assert.equal(line('filter').includes('两次都对上了'),v===right,line('filter'))
    assert(selected('filter','guess-'+v))
    assert.equal(all('.lp-account .lp-axis em').length,2)
    const rows=all('.lp-account strong')
    assert.equal(rows.length,2)
    for(let i=0;i<2;i++){
      assert.equal(rows[i].textContent,'两笔相抵，'+expected[i])
      assert(line('filter').includes((i?'按合成组':'按真实组')+expected[i]))
    }
    assert(!line('filter').includes('只有快筛'))
    votes++
  }
}
assert.equal(outcomes.size,4)
reset('filter')
select('filter','risk',50);select('filter','repair',81)
judge('guess-2')
const stamp=line('filter')
assert(stamp.includes('合成组持平'))
select('filter','repair',82)
assert(!line('filter')&&!at('filter','.lp-account'))
assert(line('filter','details').includes(stamp))
judge('guess-3','undo','undo')
assert.equal(line('filter'),stamp)
assert.equal(key('filter','repair').value,'81')
reset('filter')
inspect()

// What has been reported by now is different from the later reconstruction.
assert(!host.textContent.includes('首次外部响应'))
const write=(...a)=>clickAt('bell',...a)
const when=(h,m,t)=>3600*h+60*m+t
const documented=when(12,34,30)
let claims=0
for(const t of [when(10,2,11),when(10,5,5),when(10,5,6),documented-1,documented,documented+599,documented+600]){
  for(const delay of ['0','600','missing']){
    reset('bell')
    select('bell','at',t);select('bell','wait',delay)
    assert(!at('bell','.lp-elapsed'))
    assert(!line('bell'))
    const read=t>=when(10,5,6),receipt=delay!=='missing'&&t>=documented+Number(delay)
    const fact=receipt?3:read?1:0
    assert.equal(all('.lp-ticker li').length,1+Number(read)+Number(receipt))
    assert.equal(line('bell','.lp-ticker').includes('终止记录'),receipt)
    for(let k=0;k<4;k++){
      write('line-'+k)
      assert.equal(line('bell').includes('这句有据'),k===fact)
      if(k===2&&!receipt)assert.match(line('bell'),/不能反过来证明仍在运行/)
      if(receipt)assert.match(line('bell'),/停机时间是 12:34:30/)
      claims++
    }
    const audit=line('bell','.lp-elapsed')
    for(const h of ['2 小时 44 分 7 秒','2 小时 32 分 19 秒','2 小时 29 分 24 秒','2 分 55 秒'])assert(audit.includes(h))
  }
}
reset('bell')
select('bell','at',documented);write('line-3')
const oldNote=line('bell')
select('bell','wait','600')
write('line-1')
assert(line('bell','details').includes(oldNote))
write('undo','undo')
assert.equal(line('bell'),oldNote)
reset('bell')
inspect()

// A correct action cannot substitute for a missing track or the wrong machine.
const stage=(...a)=>clickAt('stage',...a)
const signal=()=>line('stage')
const play=(mask,record,choice)=>{
  for(let n=0;n<4;n++)if(mask&1<<n)stage('track-'+n)
  stage('rec-'+record,choice,'check')
}
const amend=k=>select('stage','swap',k)
stage('check')
assert.match(signal(),/音轨、当场记录、开演意见/)
stage('track-2','rec-1','rec-1','play','play','check')
assert.match(signal(),/还缺当场记录、开演意见/)
reset('stage')
let mixes=0,edits=0
for(let mask=1;mask<=15;mask++)for(let record=0;record<4;record++)for(const choice of ['wait','play']){
  reset('stage')
  play(mask,record,choice)
  const allow=mask===5&&record===2&&choice==='wait'
  assert.equal(!!key('stage','swap'),allow)
  assert.equal(signal().includes('第一轮成立'),allow)
  if(!allow){
    assert.equal(signal().includes('先听'),mask!==5)
    if(mask===5)assert.equal(signal().includes('意见可以保留'),choice==='wait')
    else{
      assert.equal(signal().includes('少了环境声'),!(mask&4))
      assert.equal(signal().includes('排练时的场记'),!!(mask&8))
      assert.equal(signal().includes('对白叠在一起'),(mask&3)===3)
      assert.equal(signal().includes('台词就少'),(mask&3)===2)
      assert.equal(signal().includes('没了声音'),!(mask&3))
    }
  }
  mixes++
}
for(const amendment of ['copy','spare','echo','private']){
  for(const record of amendment==='echo'?[0,1,2,3,4]:[0,1,2,3])for(const choice of ['wait','play']){
    reset('stage')
    play(5,2,'wait')
    const saved=line('stage','.lp-held')
    amend(amendment)
    stage('rec-'+record,choice,'check')
    const alt=amendment==='spare'
    const proof=alt?record===1:record===2||record===4
    const yes=(choice==='play')===alt
    assert.equal(signal().includes('可以开演'),alt&&proof&&yes,signal())
    assert.equal(signal().includes('等待有据'),!alt&&proof&&yes)
    if(!proof||!yes)assert.equal(signal().includes('意见可以保留'),yes)
    assert.equal(line('stage','.lp-held'),saved)
    edits++
  }
}
reset('stage');play(5,2,'wait')
assert.equal(document.activeElement,at('stage','.lp-note'))
assert(document.activeElement.compareDocumentPosition(key('stage','swap'))&4)
amend('spare');stage('rec-1','play','check')
const played=signal()
amend('echo')
assert(!signal()&&!selected('stage','play')&&!selected('stage','rec-1'))
stage('undo')
assert.equal(signal(),played)
stage('undo','undo','undo','undo','undo')
assert(key('stage','track-0')&&selected('stage','rec-2')&&selected('stage','wait'))
stage('check');assert(key('stage','swap'))
reset('stage')
close()
console.log('0-7 OK',JSON.stringify({proofs,routes,votes,claims,mixes,edits}))
