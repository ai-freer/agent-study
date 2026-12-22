'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {host,one,all,document,click,change,assert,inspect,close}=require('./harness.cjs')('Anth-15')
const get=id=>{const n=one('#spr-'+id);assert(n,'missing '+id);return n}
const text=n=>n.textContent.replace(/\s+/g,' ').trim()
const read=id=>text(get(id))
const has=(id,t)=>assert(read(id).includes(t),id+' missing '+t+' in '+read(id).slice(0,170))
const lacks=(id,t)=>assert(!read(id).includes(t),id+' unexpected '+t)
const active=id=>assert.equal(document.activeElement,get(id),'focus '+id)
const pressed=id=>get(id).getAttribute('aria-pressed')==='true'
const step=(id,v)=>{
  const n=get(id)
  assert(!n.closest('[hidden]')&&!n.disabled,'unreachable '+id)
  if(v===undefined)click(n)
  else{
    assert([...n.options].some(o=>o.value===v),'unknown '+v)
    n.focus()
    change(n,v)
    assert.equal(n,get(id))
    assert.equal(n.value,v)
    active(id)
  }
}
const run=(...a)=>a.forEach(x=>Array.isArray(x)?step(...x):step(x))
const file=name=>fs.readFileSync(path.resolve(__dirname,'../..',name),'utf8')
const lines=(name,marks)=>{
  const rows=file(name).split('\n')
  for(const [i,re] of marks)assert(re.test(rows[i-1]),name+' line '+i+' evidence changed')
}
lines('raw/anthropic/15-how-we-contain-claude.md',[
  [10,/2026-05-25/],[32,/how likely/],[40,/93%/],[66,/0\.1%.*5–6%.*100.*83%/],
  [82,/ephemeral/],[94,/84%/],[96,/twice/],[106,/25.*24/],[116,/selected/],
  [128,/VM startup/],[136,/read-only, read-write, and read-write-no-delete/],
  [156,/after the fact/],[161,/User Reliance/],[192,/capacity for oversight/],[200,/0\.4%.*17%/]
])
lines('raw/anthropic/14-claude-code-auto-mode.md',[[116,/10,000/],[117,/52/],[125,/0\.4%.*17%/]])
lines('raw/anthropic/23-rethinking-claude-code-best-practices.md',[[119,/1,053.*14%.*89%/],[123,/production infrastructure/]])
lines('raw/deepseek/prototype/docs/002-authorization.md',[[117,/does not immediately revoke/]])
const refs=new Set()
for(const n of all('a')){
  const [kind,...route]=n.hash.slice(1).split('/'),anchor=route.pop(),key=route.join('-')
  assert(['learn','source'].includes(kind))
  if(key==='Anth-15'&&one('#'+anchor))continue
  const source=file('site/library/'+key+'.js')
  const d=JSON.parse(source.slice(source.indexOf('=')+1).trim().replace(/;$/,''))
  assert(d.parts.some(p=>p.id===anchor||p.html.includes('id="'+anchor+'"')),n.hash)
  refs.add(n.hash)
}
assert.equal(JSON.parse(file('site/checkpoints.json'))['Anth-15'].anchor,'4')
assert.equal(all('.spr-plant').length,4)
assert(!one('audio,video,iframe,form,script'))
assert.equal(read('work'),'')
assert.equal(read('compare'),'')
assert.equal(read('sound-note'),'')
assert(get('yard-undo').disabled&&get('sound-undo').disabled)
const pots=[1,2,3,4]
function observed(){
  return pots.filter(i=>get('pot-'+i).dataset.wet==='yes')
}
function valves(){return pots.filter(i=>pressed('pot-'+i))}
const unwanted=i=>i===2||i===4
function verify(seen,ports,where,asked){
  assert.deepEqual(observed(),seen)
  assert.deepEqual(valves(),ports)
  assert.equal(all('#spr-work li').filter(n=>/^到 \d 号/.test(text(n))).length,where)
  for(const i of pots){
    const b=get('pot-'+i),on=ports.includes(i)
    assert.equal(b.dataset.extra==='yes',seen.includes(i)&&unwanted(i))
    assert.equal(b.disabled,!get('go').hidden?false:!on)
    has('valve-'+i,on?'已接水':'已关水')
    if(i<=where){
      const action=seen.includes(i)?unwanted(i)?'多浇一杯':'已浇一杯':asked.includes(i)?'没通水':'排程跳过'
      has('state-'+i,action)
      assert(b.getAttribute('aria-label').includes(action))
    }else has('state-'+i,get('finish').hidden&&get('go').hidden?'中途停':'还没到')
  }
}
run('go')
active('water-note')
verify([1],pots,1,pots)
run('halt')
verify([1],pots,1,pots)
has('water-note','余下的站都没走')
has('water-note','3 号 还缺水')
run('cut')
verify([1],[],1,pots)
has('water-note','车仍停在途中')
run('yard-undo')
active('cut')
verify([1],pots,1,pots)
run('yard-undo','cut','finish')
verify([1],[],4,pots)
has('work','到 3 号。排程要浇，当时没接水。没有浇水。')
has('work','到 1 号。排程要浇，当时接着水。按委托浇一杯。')
run('show-work','again')
assert(!get('details').open)
active('pot-1')
assert.deepEqual(valves(),pots)
const old=read('old-log')
run('show-old',['check','two'],'go','pot-2')
active('pot-3')
has('water-note','浇下的一杯还在')
verify([1,2],[1,3,4],2,pots)
has('work','到 2 号。排程要浇，当时接着水。多浇了一杯。')
assert.equal(read('old-log'),old)
run('pot-4','finish')
verify([1,2,3],[1,3],4,pots)
assert.equal(read('old-log'),old)
run('again')
assert.equal(get('check').value,'two')
assert.deepEqual(valves(),pots)
run('yard-undo')
active('again')
assert.equal(read('old-log'),old)
run('yard-reset')
active('pot-1')
assert.equal(read('old-log'),'')
assert.equal(read('work'),'')
assert.equal(get('check').value,'one')
assert(!one('[data-spr-panel="yard"] details[open]'))
inspect()

// Identical water traces can have different initial reach and different reasons.
run(['check','end'],['card','pair'],'go')
has('water-note','另外的 2、4 号')
verify([1,3],pots,4,[1,3])
run('again',['card','row'],'pot-2','pot-4','go')
verify([1,3],[1,3],4,pots)
has('water-note','水就只通向受托的两盆')
has('compare','出车时 4 盆能接水')
has('compare','出车时 2 盆能接水')
run('yard-reset','go','pot-4','pot-2','finish')
verify([1,3],[1,3],4,pots)
has('water-note','巡查时关掉了')
run('cut','yard-undo','yard-undo')
active('finish')
verify([1],[1,3],1,pots)
run('yard-reset')

// Enumerate every start mask. Stop and cut are different even with no open inlets.
let trips=0
for(const mask of Array.from({length:16},(_,i)=>i))for(const card of ['pair','row'])for(const [check,n] of [['one',1],['two',2],['end',4]]){
  const ports=pots.filter(i=>Boolean(mask&(1<<(i-1))))
  const asked=card==='pair'?[1,3]:pots
  const seen=ports.filter(i=>asked.includes(i))
  for(const i of pots)if(!ports.includes(i))step('pot-'+i)
  run(['card',card],['check',check])
  lacks('water-note','多浇了一杯')
  assert.equal(read('work'),'')
  run('go')
  assert(get('check').disabled&&get('card').disabled)
  verify(seen.filter(i=>i<=n),ports,n,asked)
  if(n<4){
    run('halt')
    verify(seen.filter(i=>i<=n),ports,n,asked)
    assert(get('finish').hidden)
    run('yard-undo')
    active('halt')
    if(ports.length){
      run('cut','finish')
      verify(seen.filter(i=>i<=n),[],4,asked)
      run('yard-undo','yard-undo')
      active('cut')
    }else assert(get('cut').disabled)
    run('finish')
  }else{
    assert(get('halt').hidden&&get('finish').hidden)
    has('water-note','收车后')
  }
  verify(seen,ports,4,asked)
  assert.equal(read('water-note').includes('任务完成'),seen.join(',')==='1,3')
  assert.equal(read('water-note').includes('没有多浇'),!seen.some(unwanted))
  assert.equal(read('water-note').includes('还缺水'),!seen.includes(1)||!seen.includes(3))
  assert(!get('again').hidden)
  run('yard-reset')
  trips++
}
inspect()

// The whole-house speaker reaches both teams. A capable operator cannot split it.
const plan=(a,b,f)=>run('show-0-'+a,'show-1-'+b,'fact-'+f,'listen')
const note='sound-note'
const selections=()=>all('#spr-sound button[aria-pressed=true]').map(x=>x.id)
run('listen')
has(note,'还没选集合通知、指挥点评、依据')
assert(get('archive').hidden&&get('borrow').hidden)
run('show-0-both','fact-key','listen')
has(note,'还没选指挥点评')
active(note)
run('show-1-both','listen')
has(note,'松声会听到点评')
has(note,'依据可以留着')
lacks(note,'换一件设备')
run('fact-after','show-1-none','listen')
has(note,'这份安排可以保留')
has(note,'回听在散场后')
run('fact-key','listen')
assert(!get('borrow').hidden)
run('borrow')
active('gear')
assert(get('mix').hidden)
run('sound-undo')
active('borrow')
assert(!get('borrow').hidden)
run('borrow',['gear','desk'])
const kept=read('kept')
has('kept','青禾在东厅')
has('fact-people','青禾已在西厅就座')
assert.equal(read(note),'')
assert.deepEqual(selections(),[])
plan('both','west','plan')
has(note,'这份安排可以保留')
has(note,'试音座次只记上午')
run('fact-people','listen')
has(note,'点评单独送到西厅')
const oldTalk=read('past')
run(['seats','east'])
assert.deepEqual(selections(),[])
assert.equal(read(note),'')
assert.equal(read('kept'),kept)
assert.equal(read('past'),oldTalk)
has('fact-people','青禾已在东厅就座')
run('sound-undo')
active('seats')
assert.equal(get('seats').value,'west')
has(note,'点评单独送到西厅')
run(['seats','east'])
plan('both','west','role')
has(note,'松声会听到点评')
has(note,'青禾没有听到点评')
has(note,'领设备的地方')
lacks(note,'依据可以留着')
run('show-1-east','fact-people','listen')
has(note,'点评单独送到东厅')
has('past','点评单独送到西厅')
const record=read('past')
run('listen')
assert.equal(read('past'),record)
run('show-past')
assert(get('archive').open)
const parent=host.parentNode
host.remove()
parent.appendChild(host)
assert.equal(read('past'),record)
assert.equal(get('seats').value,'east')
assert(pressed('show-1-east'))
run('sound-reset')
active('show-0-both')
assert.equal(read('past'),'')
assert.equal(read('kept'),'')
assert(!get('archive').open)
assert(get('lend').hidden)
assert.deepEqual(selections(),[])
assert(get('sound-undo').disabled)
inspect()

let trials=0
const basic=['both','none']
const full=['both','east','west','none']
for(const start of basic)for(const solo of basic)for(const f of ['place','visit','key','after']){
  plan(start,solo,f)
  const ok=start==='both'&&solo==='none'
  assert.equal(!get('borrow').hidden,ok&&f==='key')
  assert.equal(read(note).includes('这份安排可以保留'),ok&&f!=='key')
  assert.equal(read(note).includes('依据可以留着'),!ok&&f==='key')
  assert.equal(read(note).includes('松声会听到点评'),solo==='both')
  assert.equal(read(note).includes('集合通知漏了'),start==='none')
  run('sound-reset')
  trials++
}
plan('both','none','key')
run('borrow')
for(const gear of ['bell','desk','replay']){
  step('gear',gear)
  const movable=gear==='desk',routes=movable?full:basic
  assert.equal(get('show-0-east').hidden,!movable)
  assert.equal(get('show-1-west').hidden,!movable)
  for(const seats of ['east','west']){
    step('seats',seats)
    for(const start of routes)for(const solo of routes)for(const f of ['people','role','plan','tape']){
      plan(start,solo,f)
      active(note)
      const matching=start==='both'&&solo===(movable?seats:'none')
      const served=matching&&f==='people'
      assert.equal(read(note).includes('点评单独送到'),served&&movable)
      assert.equal(read(note).includes('仍有一段得留下'),served&&!movable)
      assert.equal(read(note).includes('这份安排可以保留'),matching&&f!=='people')
      assert.equal(read(note).includes('依据可以留着'),!matching&&f==='people')
      const screens=all('#spr-sound-note .spr-halls>div')
      assert.equal(screens.length,2)
      const other=seats==='east'?'west':'east'
      for(const [j,place] of [seats,other].entries()){
        const a=screens[j]
        assert(text(a).includes(place==='east'?'东厅':'西厅'))
        assert(text(a).includes(j===0?'青禾':'松声'))
        const targets=[start,solo].map(x=>x==='both'||x===place)
        assert.deepEqual([...a.querySelectorAll('span')].map(x=>x.classList.contains('spr-heard')),targets)
        assert.deepEqual([...a.querySelectorAll('span')].map(x=>text(x).includes('没听到')),targets.map(x=>!x))
      }
      assert.equal(read(note).includes('松声会听到点评'),[other,'both'].includes(solo))
      assert.equal(read(note).includes('集合通知漏了'),start!=='both')
      if(solo===other)lacks(note,'点评没有播出')
      if(start!=='both')lacks(note,'两队都听到集合通知')
      assert.equal(read('kept'),kept)
      run('sound-undo')
      assert.equal(read(note),'')
      active('listen')
      trials++
    }
  }
}
assert.equal(trips,96)
assert.equal(trials,208)
run('sound-reset')
inspect()
close()
console.log('Anth-15 OK · '+trips+' 组花盆与巡查、'+trials+' 组播音与依据、'+refs.size+' 个资料入口，途中停下、关水、重排、留底、撤销、重置和选框焦点')
