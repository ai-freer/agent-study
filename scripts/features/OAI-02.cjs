'use strict'
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const {host,document,one,all,click,change,inspect,assert,close}=require('./harness.cjs')('OAI-02')
const root=path.resolve(__dirname,'../..')
const read=p=>fs.readFileSync(path.join(root,p),'utf8')
const text=n=>n?.textContent.replace(/\s+/g,' ').trim()||''
const pages={}
for(const link of all('a')){
  const [kind,group,section,anchor]=link.hash.slice(1).split('/')
  const k=kind==='learn'?group+'-'+section:group
  assert(['learn','source'].includes(kind))
  if(!pages[k])vm.runInNewContext(read('site/library/'+k+'.js'),{window:{STUDY:pages}})
  const mark=kind==='learn'?anchor:section
  if(mark)assert(pages[k].parts.some(p=>p.id===mark||p.html.includes('id="'+mark+'"')),link.hash)
}
const raw=read('raw/openai/oai-02-harness-engineering.md')
for(const line of ['in late August 2025','roughly 1,500 pull requests','3.5 PRs','under 800ms','exceeds two seconds','roughly 100 lines','20% of the week','under a minute','Types → Config → Repo → Service → Runtime → UI'])assert(raw.includes(line),line)
assert(read('raw/google-cloud/goog-07-agent-factory-harnesses.md').includes("don't build one from scratch"))
assert(read('raw/anthropic/21-unhobbling-agent-harnesses.md').includes('no measurable loss on coding evaluations'))
const P=k=>'[data-oe-part="'+k+'"] '
let scope='reel'
const field=k=>one(P(scope)+'[data-oe="'+k+'"]')
const get=q=>text(one(P(scope)+q))
const ack=()=>get('.oe-show')
const press=(...names)=>{
  for(const k of names){
    const el=field(k)
    assert(el&&!el.disabled,'Not available '+scope+' '+k)
    el.focus()
    click(el)
    assert(host.contains(document.activeElement),'lost focus '+scope+'/'+k)
  }
}
const set=(key,value)=>{
  const n=field(key);assert(n&&!n.disabled,key)
  n.focus()
  change(n,value)
  assert.equal(field(key).value,value)
  assert.equal(document.activeElement,field(key))
  assert.equal(n,field(key),'preserve native picker')
}
const reset=()=>{press(scope+'-reset');assert(field(scope+'-undo').disabled)}
const roll=()=>press(scope+'-undo')
const count=(q='.oe-log li')=>all(P(scope)+q).length
assert(field('cut3').disabled)
assert.equal(ack(),'')
for(const patch of ['A','B','C'])for(const hit of ['1','4','6','8'])for(const prediction of ['yes','no']){
  reset();set('patch',patch);set('hit',hit)
  const beats=()=>all('.oe-clip').map(n=>[...n.querySelectorAll('.oe-hit')].map(i=>i.textContent).join(''))
  const allNotes='1468',less=allNotes.replace(hit,'')
  press('cut0');assert.deepEqual(beats(),[allNotes,allNotes])
  press('cut1');assert.deepEqual(beats(),[less,less])
  press('cut2');assert.deepEqual(beats(),[less,allNotes])
  assert(field('cut3').disabled)
  press(prediction)
  assert.deepEqual(beats(),[less,patch==='A'?less:allNotes])
  assert.equal(ack().includes('如你所料'),(prediction==='no')===(patch==='A'))
  press('cut2');assert.match(ack(),patch==='A'?/屏幕有.*存盘无/:/屏幕有.*存盘有/)
  roll();assert.equal(field('cut3').getAttribute('aria-pressed'),'true')
  set('patch',patch==='C'?'B':'C');assert(field('cut3').disabled)
  assert.equal(count(),1)
  roll();assert(!field('cut3').disabled)
}
inspect()
scope='proof'
press('take');assert.equal(field('patch').value,'C')
assert.match(get('.oe-eyebrow'),/工单 37.*第八拍.*丙稿/)
reset();press('stamp');assert.match(ack(),/先选/)
let checks=0
for(const patch of ['A','B','C'])for(const bind of ['one','mixed'])for(const index of ['current','old','broken'])for(const intro of ['cold','fast'])for(const limit of ['four','three','late']){
  reset()
  for(const [k,v] of Object.entries({patch,bind,index,intro,window:limit}))set(k,v)
  const own=bind==='one',current=index==='current'
  const failure=patch==='B'||(patch==='A'&&current)||own&&(intro==='cold'||limit==='late')
  const want=failure?'change':!own||!current||limit==='three'?'wait':'allow'
  const times=all('.oe-lane b').map(n=>text(n))
  assert.equal(times.length,5)
  assert.equal(times[0],!own?'620 ms':intro==='cold'?'800 ms':'799 ms')
  assert.equal(times[4],!own?'350 ms':limit==='three'?'未采集':limit==='late'?'2001 ms':'2000 ms')
  for(const choice of ['allow','wait','change']){
    set('opinion',choice)
    assert.equal(ack(),'')
    press('stamp')
    assert.equal(ack().includes('证据支持'),choice===want,[patch,index,bind,limit,intro,choice,ack()])
    assert.equal(ack().includes('结构检查退回'),patch==='B')
    assert.equal(ack().includes('恰好 800'),own&&intro==='cold')
    assert.equal(ack().includes('重开最慢'),own&&limit==='late')
    assert.equal(ack().includes('属于隔壁'),!own)
    assert.equal(ack().includes('没有重开记录'),own&&limit==='three')
    checks++
  }
  assert.equal(count(),3)
  set('intro',intro==='cold'?'fast':'cold')
  assert.equal(field('opinion').value,'none')
  assert.equal(ack(),'');assert.equal(count(),3)
  roll();assert.equal(field('opinion').value,'change');assert(ack())
}
inspect()
scope='branch'
const debts=()=>all('.oe-custom').map(n=>text(n.querySelector('b'))).join('、')
assert.equal(debts(),'鼓机')
press('one','build')
assert.equal(debts(),'钢琴');assert.match(ack(),/上季鼓机摘抄/)
set('copy','0');press('build');assert.equal(debts(),'钢琴')
assert.match(ack(),/鼓机.*共用实现/)
press('guide');roll();set('copy','guide');press('build')
assert.equal(debts(),'钢琴、沙锤')
reset()
press('scan','build','merge')
assert.equal(debts(),'钢琴');assert.match(ack(),/没有覆盖/)
press('lint');set('copy','2');press('build')
assert.equal(count('.oe-track'),3);assert.match(ack(),/退回/)
set('copy','guide');press('build')
assert.equal(count('.oe-track'),3);assert.match(ack(),/上季鼓机摘抄.*退回/)
press('guide','build')
assert.equal(count('.oe-track'),4);assert.equal(debts(),'钢琴')
press('scan');set('fix','2');press('one','merge')
assert.equal(debts(),'');assert.match(ack(),/跳过/)
roll();assert(!field('merge').disabled);roll();assert.equal(debts(),'钢琴')
reset()
press('guide','build');assert.equal(debts(),'鼓机')
assert.equal(document.activeElement,one(P(scope)+'.oe-show'))
set('copy','0');press('build');assert.equal(debts(),'鼓机、木琴')
press('scan','build','build');assert(field('build').disabled)
press('merge');assert.equal(debts(),'沙锤、铜铃')
press('scan','merge');assert.equal(debts(),'');press('scan');assert(field('merge').disabled)
reset();inspect()
scope='print'
const candidateLengths=[...field('flip').options].slice(1).map(x=>x.textContent.length)
assert.equal(candidateLengths.length,4)
assert.equal(new Set(candidateLengths).size,1)
press('first');assert.match(ack(),/填完/)
const choices=['hold','sample','press']
let first=0,follow=0
for(const pick of choices)for(const doc of ['old','sheet','book','speed'])for(const flip of ['old','count','rerun','match']){
  reset();set('choice',pick);set('doc',doc);set('flip',flip);press('first')
  const right=pick==='sample'&&doc==='book'&&flip==='match'
  assert.equal(!!field('addition'),right)
  if(!right)assert.doesNotMatch(ack(),/本版折样与放行签|校样登记簿|只给编辑看小样/)
  first++
}
reset()
set('choice','sample');set('doc','book');set('flip','match');press('first')
assert.equal(document.activeElement,field('addition'))
assert(field('first').disabled)
const letters=[['other','sample','rev'],['blank','hold','gap'],['screen','sample','mode'],['good','press','signed'],['unsigned','sample','role']]
for(const [letter,verdict,proof] of letters){
  set('addition',letter)
  for(const choice of choices)for(const [,,cite] of letters){
    set('action',choice);set('cite',cite)
    const prior=count()
    press('again')
    const right=choice===verdict&&proof===cite
    assert.equal(ack().includes('支持你的判断'),right)
    assert.equal(ack().includes('交付范围对了'),choice===verdict&&proof!==cite)
    if(proof!==cite)assert.match(ack(),{other:/蓝联.*版号/,blank:/折样第 15 页/,screen:/写在哪里/,good:/黄联末尾/,unsigned:/编辑还是印厂/}[letter])
    if(choice!==verdict)assert.equal(ack().includes('依据可以保留'),proof===cite)
    assert.equal(count(),prior+Number(right))
    follow++
  }
}
assert.equal(count(),5)
set('doc','sheet');assert(!field('addition'));assert.equal(count(),0)
roll();assert.equal(count(),5)
reset();assert(!field('addition'));assert.equal(count(),0)
inspect();close()
console.log('OAI-02 · 24 份回放、'+checks+' 份工单、先清后交和先交后清、'+first+' 个初判、'+follow+' 份追加回执与证据链接通过')
