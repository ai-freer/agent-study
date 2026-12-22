'use strict'
const fs=require('node:fs')
const {host,document,one,all,click,change,assert,close,inspect}=require('./harness.cjs')('0-0')
const control=(k,id='')=>one((id?'[data-atlas-zone="'+id+'"] ':'')+'[data-atlas="'+k+'"]')
const area=(id,el='')=>one('[data-atlas-zone="'+id+'"] '+el)
const words=el=>el.textContent.replace(/\s+/g,' ').trim()
const result=id=>words(area(id,'.atlas-say'))
const meter=()=>all('.atlas-meter b').map(words)
const count=where=>all('[data-atlas-dot="'+where+'"]').length
const evidence=()=>words(one('.atlas-report'))
let n=0
function push(k,id){
  const node=control(k,id)
  assert(node&&!node.disabled,k)
  node.focus()
  click(node)
  assert(host.contains(document.activeElement)&&!document.activeElement.disabled,k+' focus')
  if(++n%10===0)inspect()
}
function set(k,v){
  let node=control(k)
  assert(node&&node.tagName==='SELECT'&&Array.from(node.options).some(x=>x.value===v),k+' '+v)
  node.focus()
  change(node,v)
  assert.equal(control(k),node,'picker replaced')
  assert.equal(document.activeElement,node)
  assert.equal(node.value,v)
}
const start=host.innerHTML
const independent=JSON.parse(fs.readFileSync('study/data/corpus-ledger.json','utf8')).items
const volume={Anth:26,OAI:14,Goog:8,DS:19}
assert.equal(independent.length,68)
for(const [i,g] of Object.keys(volume).entries()){
  const ids=independent.filter(z=>z.id.startsWith(g+'-')).map(t=>t.id)
  assert.equal(ids.length,volume[g])
  for(let j=1;j<=volume[g];j++)assert(ids.includes(g+'-'+String(j).padStart(2,'0')))
  assert.equal(all('.atlas-shelf')[i].querySelectorAll('.atlas-dot').length,volume[g])
}
assert.deepEqual(meter(),['67','?','?','0'])
assert.equal(count('void'),67)
assert(!control('pass')&&!control('bring'))
push('window')
assert.deepEqual(meter(),['67','?','?','0'])
assert.match(words(one('.atlas-tape')),/第一批 20 份/)
push('inventory')
assert.deepEqual(meter(),['67','0','?','0'])
assert.equal(count('empty'),67)
push('bring')
assert.deepEqual(meter(),['67','?','?','0'])
push('inventory')
assert.deepEqual(meter(),['67','67','?','0'])
push('titles')
assert.equal(control('which').value,'DS')
assert.deepEqual(meter(),['67','67','66','0'])
assert.equal(count('issue'),1)
push('save')
const receipt=evidence()
push('mend')
assert.equal(evidence().includes('第 1 版，已过期'),true)
assert.equal(count('issue'),0)
assert(!control('mend'))
push('inspect')
assert.equal(count('checked'),19)
push('relief')
assert.equal(count('checked'),0)
assert(evidence().includes('已过期'))
push('back','room')
assert.equal(count('checked'),19)
push('back','room')
push('back','room')
assert.equal(evidence(),receipt)
push('reset','room')
assert(!one('.atlas-report'))
// Exercise the exact same evidence in all possible visit orders, including
// a receipt which has gone stale in one folder, and a second shift.
const permutations=a=>a.length?a.flatMap((v,i)=>permutations(a.filter((_,j)=>i!==j)).map(z=>[v,...z])):[[]]
let journeys=0
for(const order of permutations(Object.keys(volume))){
  push('inventory');push('bring')
  push('relief')
  assert.match(result('room'),/没有交接单/)
  assert.deepEqual(meter(),['67','?','?','0'])
  let correct=0
  for(const g of order){
    set('which',g);push('inspect')
    if(['DS','Anth'].includes(g)){
      assert.match(result('room'),g==='DS'?/008 Cookbook/:/37\/90/)
      assert.equal(+meter()[3],correct)
      push('mend')
      assert.equal(+meter()[3],correct)
      push('inspect')
    }else assert(!control('mend'))
    correct+=volume[g]
    assert.equal(+meter()[3],correct)
    assert.equal(count('checked'),correct)
  }
  push('titles');push('inventory')
  assert.deepEqual(meter(),['67','67','67','67'])
  push('pass')
  assert.match(result('room'),/不能签收.*有 0 份/)
  push('save');push('pass')
  assert.match(result('room'),/足够记录/)
  push('replace')
  assert(!control('replace'))
  push('pass')
  assert.match(result('room'),/59 份/)
  push('relief')
  assert.equal(count('checked'),59)
  assert.equal(control('which').value,'Goog')
  assert.equal(count('void'),8)
  push('titles')
  assert.deepEqual(meter(),['67','67','67','59'])
  push('inspect')
  assert.match(result('room'),/后台任务/)
  push('mend');push('inspect')
  assert.equal(count('checked'),67)
  push('pass')
  assert.match(result('room'),/还不能签收.*59 份/)
  push('save');push('relief');push('pass')
  assert.match(result('room'),/足够记录/)
  assert.equal(count('checked'),67)
  push('reset','room')
  journeys++
}
// Keep the corpus state and the version exercise independent.
push('inventory');push('bring');push('titles')
const stable=area('room','[data-atlas-body]').innerHTML
let tries=0
for(const day of ['same','expanded','moved'])for(const guide of ['steps','path','bare'])for(const habit of ['plain','look']){
  push('reset','prune')
  assert.doesNotMatch(words(one('[data-atlas-zone="prune"]')),/有查找意图却拿不到资料/)
  set('guide',guide);set('habit',habit);set('day',day)
  const needed=guide==='steps'||habit==='look'
  const canRead=day!=='moved'&&guide!=='bare'
  const redundant=canRead&&guide==='steps'&&habit==='look'
  const qCount=redundant?2:needed&&guide!=='bare'?1:0
  const trueChoice=needed?(canRead?'ok':'none'):day==='same'?'match':'wrong'
  for(const k of ['wrong','match','none','ok']){
    push(k)
    assert.equal(result('prune').includes('预判相符'),k===trueChoice)
    const log=words(one('.atlas-round'))
    assert.match(log,new RegExp('查询 '+qCount+' 次'))
    assert.equal(log.includes('暂不写数字'),trueChoice==='none')
    assert.equal(log.includes('可提交内部目录'),trueChoice==='ok')
    tries++
  }
  set('day',day==='expanded'?'moved':'expanded')
  assert(!area('prune','.atlas-say'))
  assert.match(words(one('.atlas-round')),/上一轮记录/)
  push('match')
  assert.match(words(one('.atlas-round')),/只换了本期清单状态/)
}
push('reset','prune');set('day','expanded');set('habit','look');set('guide','steps');push('ok')
assert.match(words(one('.atlas-round')),/查询 2 次/)
set('guide','path');push('ok')
assert.match(words(one('.atlas-round')),/从 2 次变成 1 次.*重复复查/)
assert.equal(stable,area('room','[data-atlas-body]').innerHTML)
push('reset','prune');push('reset','room')
const charts=['isle','hook','dawn','sail']
push('panel-dawn')
assert(control('back','sky').disabled)
push('load');push('load')
push('back','sky')
assert.equal(all('.atlas-starchart').length,1)
assert(control('back','sky').disabled)
push('reset','sky')
set('cite','device');push('stamp')
assert.match(result('sky'),/没填完整/)
push('wait');set('recheck','changed');push('stamp')
assert.match(result('sky'),/暂缓有理由/)
for(const k of charts){push('panel-'+k);push('load')}
push('ship');set('recheck','changed');push('stamp')
assert.match(result('sky'),/4 张没查/)
assert(!control('mirror'))
function judge(a,b,c,ok){
  push(a);set('cite',b);set('recheck',c);push('stamp')
  assert.equal(/可以把|有证据要求返工/.test(result('sky')),ok,a+' '+b+' '+c+' '+result('sky'))
}
set('place','box')
push('panel-hook');push('load')
judge('ship','device','changed',false)
assert.match(result('sky'),/弯钩在巡展盒里确认反向.*还有 3 张没查到.*晨星、北岛、帆影.*方向错误/)
for(const k of charts){push('panel-'+k);push('load')}
assert.match(words(one('.atlas-proof')),/3\/4/)
push('panel-hook')
const path=()=>all('.atlas-starchart polyline').map(x=>x.getAttribute('points'))
assert.notEqual(...path())
judge('ship','device','changed',false)
assert.match(result('sky'),/确认反向.*四张当前版本都比过了.*方向错误/)
assert.doesNotMatch(result('sky'),/没拿齐|未核|没查到/)
for(const act of ['wait','ship'])for(const choice of ['office','sum','paper','device'])for(const rc of ['changed','all','none'])judge(act,choice,rc,choice==='device'&&act==='wait'&&rc==='changed')
push('mirror')
assert(!control('mirror'))
assert.doesNotMatch(result('sky'),/重新读取刚才换过的那一张/)
assert.match(words(one('.atlas-proof')),/弯钩.*未核/)
assert.equal(path().length,1)
judge('ship','device','changed',false)
assert.match(result('sky'),/还有 1 张没查到.*弯钩/)
assert.doesNotMatch(result('sky'),/确认反向/)
push('panel-dawn');push('load')
assert.match(result('sky'),/没有替换.*不会让未改动图的记录失效/)
push('panel-hook')
push('load')
assert.equal(...path())
assert.match(words(one('.atlas-proof')),/4\/4/)
for(const act of ['wait','ship'])for(const choice of ['office','sum','paper','device'])for(const rc of ['changed','all','none'])judge(act,choice,rc,choice==='device'&&act==='ship'&&rc==='changed')
push('reset','sky')
const clear=s=>s.replace(/<span class="atlas-whisper".*?<\/span>/g,'')
assert.equal(clear(start),clear(host.innerHTML))
assert.deepEqual(all('.atlas-routes a').map(a=>a.hash).sort(),Array.from({length:10},(_,i)=>'#learn/0/'+(i+1)).sort())
close()
console.log('0-0 · '+journeys+' 种四组核对顺序，'+tries+' 次取数预判，换班与版本变化、星图交接和十章入口通过')
