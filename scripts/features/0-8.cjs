'use strict'
const fs=require('node:fs'),path=require('node:path')
const {document,one,all,assert,click,change,inspect,close}=require('./harness.cjs')('0-8')
const el=k=>one('[data-rp="'+k+'"]')
const str=n=>n?.textContent.trim().replace(/\s+/g,' ')||''
const area=(id,q)=>'[data-rp-region="'+id+'"] '+q
const reply=id=>str(one(area(id,'.rp-result')))
const log=id=>all(area(id,'.rp-journal li')).map(str)
const selected=k=>el(k)?.getAttribute('aria-pressed')==='true'
const focus=k=>assert.equal(document.activeElement,el(k),'focus '+k)
function press(...keys){
  for(const k of keys){
    const before=el(k)
    assert(before&&!before.disabled&&!before.closest('[hidden]'),k)
    before.focus()
    click(before)
    assert(document.activeElement?.isConnected&&document.activeElement!==document.body,'lost focus '+k)
  }
}
function set(k,v){
  const before=el(k)
  assert(before?.matches('select'),k)
  before.focus();change(before,v)
  assert.equal(el(k),before,'preserve native control '+k)
  focus(k)
  assert.equal(before.value,v)
}
function reset(id){
  press(id+'-reset')
  assert.equal(reply(id),'')
  assert(!log(id).length)
  assert(el(id+'-undo').disabled)
  assert.equal(document.activeElement,one(area(id,'button:not(:disabled),')+area(id,'select')))
}
const file=name=>path.resolve(__dirname,'../../site/'+name)
const links=all('a')
const library=new Map()
for(const a of links){
  const [type,x,y,z]=a.hash.split('/')
  assert(['#learn','#source'].includes(type),a.href)
  const id=type==='#learn'?x+'-'+y:x
  const part=type==='#learn'?z:y
  if(id==='0-8'&&one('#'+part))continue
  if(!library.has(id)){
    const raw=fs.readFileSync(file('library/'+id+'.js'),'utf8')
    library.set(id,JSON.parse(raw.slice(raw.indexOf('{')).replace(/;\s*$/,'')).parts)
  }
  assert(library.get(id).some(p=>p.id===part||p.html.includes('id="'+part+'"')),a.hash)
}
assert(links.length>=30)
assert.deepEqual(all('img').map(img=>[img.getAttribute('src'),img.width,img.height]),[
  ['local-media/Anth-20/20-06.webp',2560,3122],['local-media/Anth-19/19-16.webp',2400,1072]
])
for(const img of all('img'))assert(img.alt.length>15&&fs.statSync(file(img.getAttribute('src'))).size)
assert(!one('.rp-audit,.rp-journal,.rp-result,.rp-adds'))
assert(!el('guess-1')&&!el('fix')&&!el('restore'))
assert(one('#experiment').textContent.includes('简报已获收件确认'))
const initial=one('.rp-stamp').textContent
let reads=0,edits=0,waits=0,tours=0
for(const mark of ['old','late'])for(const edge of ['after','same'])for(const rule of ['url','body'])for(const guess of [0,1,2]){
  reset('read');press('mark-'+mark);set('edge',edge);set('match',rule)
  assert(!one('.rp-audit,.rp-result'))
  assert(!one('#experiment').textContent.includes('G8 新文'))
  assert.match(str(one('.rp-probe')),/原网址.*同一秒.*08:40.*新网址/)
  press('guess-'+guess)
  assert.equal(document.activeElement,one(area('read','.rp-result')))
  const expected=mark==='late'?['time','time','time']:edge==='after'?['time','time','in']:['key',rule==='url'?'key':'in','in']
  const rows=all('[data-rp-record]').map(r=>r.dataset.rpStage)
  assert.deepEqual(rows,expected)
  const count=expected.filter(x=>x==='in').length,got=expected.filter(x=>x!=='time').length
  const output=reply('read')
  assert(output.includes('估计 '+guess+' 份，实际留下 '+count+' 份'))
  assert(output.includes('取回 '+got+' 条'))
  assert.match(output,mark==='late'?/时间窗口之外/:edge==='after'?/精确到同一秒/:rule==='url'?/沿用初稿的网址/:/修订另留/)
  assert.equal(one('.rp-stamp').textContent,initial)
  press('guess-'+guess)
  assert.equal(log('read').length,1)
  press('read-undo');focus('guess-'+guess)
  assert(!one('.rp-audit')&&!reply('read')&&!log('read').length)
  reads++
}
reset('read');press('mark-old','guess-2')
const prior=log('read')[0]
click(one(area('read','summary')))
set('edge','same')
assert(one(area('read','details')).open)
assert(!reply('read')&&!one('.rp-audit'))
press('guess-1')
assert.match(str(one('.rp-delta')),/一样多.*同秒.*同址/)
set('match','body');press('guess-2')
assert.match(str(one('.rp-delta')),/上次留下 1 份，这次 2 份/)
press('mark-late','guess-0')
assert.equal(log('read').at(-1),prior)
press('read-undo','read-undo');focus('mark-late')
assert(selected('guess-2')&&selected('mark-old'))
const scans=log('read')
inspect()

const proof=()=>reply('proof')
const cells=()=>all('[data-rp-cell]').map(n=>n.dataset.rpRevised==='true')
const writers=()=>all('[data-rp-writer]').map(str)
const proofCheck=expect=>{assert.deepEqual(cells(),expect);assert(readyToCheck())}
const readyToCheck=()=>writers().every(t=>t.includes('已交稿'))
reset('proof')
press('take-1')
assert.match(proof(),/小禾还取不到底纸.*没有新占用/)
assert(el('take-0')&&el('take-1')&&el('mode'))
press('check')
assert.match(proof(),/章节还在等核准.*手册还在等核准/)
press('allow','take-1','check')
assert.match(proof(),/章节无人认领.*手册还在编辑手里/)
assert(!el('mode'))
press('whole-1','check')
assert.match(proof(),/章节无人认领.*先前交回/)
assert(!el('fix'))
press('proof-undo','proof-undo');focus('whole-1')
assert.deepEqual(cells(),[false,false])
press('proof-undo','proof-undo');focus('take-1')
assert(el('mode'))
for(const a of [0,1])for(const b of [0,1])for(const push of ['whole','merge'])for(const last of ['whole','merge']){
  reset('proof');press('allow','take-'+a,'take-'+(1-a))
  assert(writers().every(t=>t.includes('取自第 0 版')))
  press(push+'-'+b)
  assert.deepEqual(cells(),[b===0,b===1])
  const first=log('proof')[0]
  const c=1-b
  press(last+'-'+c)
  assert.match(proof(),/拿到的是第 0 版，交回前是第 1 版/)
  assert.equal(log('proof')[1],first)
  if(last==='whole'){
    const missing=b===0?'章节':'手册'
    proofCheck([c===0,c===1])
    assert(proof().includes(missing+'栏又变回'))
    press('check')
    assert(proof().includes(missing+'的正文已有限定'))
    const bad=log('proof')[0]
    press('fix')
    proofCheck([true,true]);assert.match(proof(),/第 3 版.*重新核表/)
    assert(!el('fix'))
    press('proof-undo');focus('fix')
    proofCheck([c===0,c===1])
    press('fix','check')
    assert.match(proof(),/逐格相符.*第 3 版/)
    assert.equal(log('proof')[2],bad)
    press('proof-undo','proof-undo','proof-undo','proof-undo')
    focus(last+'-'+c)
    assert.deepEqual(cells(),[b===0,b===1])
    press('merge-'+c)
    assert.match(proof(),/保留了/)
  }
  proofCheck([true,true])
  press('check');assert.match(proof(),/逐格相符.*第 2 版/)
  assert(!el('fix'))
  const saved=log('proof')
  press('fresh');focus('allow')
  assert.deepEqual(log('proof').slice(1),saved)
  assert.match(log('proof')[0],/封存.*核对一致/)
  assert.deepEqual(cells(),[false,false])
  press('proof-undo');focus('fresh')
  assert.deepEqual(log('proof'),saved)
  proofCheck([true,true])
  edits++
}
for(const mode of ['job','page'])for(const a of [0,1]){
  reset('proof');set('mode',mode);press('allow','take-'+a)
  const b=1-a
  if(mode==='page'){
    press('take-'+b)
    assert.match(proof(),/暂时取不到总表/)
    assert(el('take-'+b)&&!el('whole-'+b))
    assert.equal(log('proof').length,3)
  }
  press('whole-'+a,'take-'+b)
  assert(writers()[b].includes('取自第 1 版'))
  press('whole-'+b,'check')
  proofCheck([true,true]);assert.match(proof(),/逐格相符.*第 2 版/)
  edits++
}
press('fresh','allow','take-0','fresh')
assert.match(log('proof')[0],/还没交齐/)
assert(el('take-0')&&el('take-1')&&el('mode').value==='page')
assert.deepEqual(log('read'),scans)
inspect()

reset('wait')
for(const path of ['line','side'])for(const m of [5,20,34,45]){
  set('path',path);set('minutes',String(m))
  const same=path==='side',n=m*10
  const expected=[340,37].map(t=>(same?Math.max(n,t):n+t)/10)
  assert.deepEqual(all('.rp-finish span').map(str),expected.map(t=>'第 '+t+' 分钟到齐'))
  const saving=Math.round((expected[0]-expected[1])*10)/10
  assert.equal(str(one('.rp-minutes b')),saving?'交卷提前 '+saving+' 分钟。':'交卷时间没变。')
  const bars=all('.rp-run i')
  assert.deepEqual(all('.rp-scale span').map(str),['0','40','80'])
  for(const [i,b] of bars.entries()){
    const units=[340,n,37,n][i]
    assert.equal(parseFloat(b.style.width),units/8)
    assert.equal(parseFloat(b.style.marginLeft)||0,same?0:[0,340,0,37][i]/8)
    assert(parseFloat(b.style.width)+(parseFloat(b.style.marginLeft)||0)<=100)
  }
  waits++
}
press('wait-undo');focus('minutes');assert.equal(el('minutes').value,'34')
set('path','line');press('wait-undo');focus('path')
assert.equal(el('path').value,'side')
reset('wait');inspect()

press('audit');assert.match(reply('tour'),/还差返查依据/)
assert(!log('tour').length)
for(let chosen=0;chosen<32;chosen++)for(const reason of ['lesson','stamp','fresh']){
  reset('tour')
  for(let i=0;i<5;i++)if(chosen&(1<<i))press('row-'+i)
  press('basis-'+reason)
  assert(!reply('tour')&&!el('restore'))
  press('audit')
  const scope=chosen===10,valid=reason==='fresh'
  assert.equal(!!el('restore'),scope&&valid)
  const answer=reply('tour')
  assert.match(answer,scope&&valid?/能交给两处/:scope?/范围可以保留/:valid?/条款找到了/:/圈法和依据/)
  if(!valid)assert.match(answer,reason==='lesson'?/上课时间/:/只能证明交接/)
  if(!scope)assert.match(answer,chosen&1?/仍有现行条款/:chosen&4?/体验课用的条款/:chosen&16?/上月存档已经封存/:(chosen&10)===0?/导览和抄件/:chosen&8?/供它抄的/:/一份抄件/)
  assert.equal(log('tour').length,1)
  assert.equal(document.activeElement,one(area('tour','.rp-result')))
  press('tour-undo');focus('audit')
  assert(!reply('tour'))
  for(let i=0;i<5;i++)assert.equal(selected('row-'+i),!!(chosen&(1<<i)))
  tours++
}
reset('tour');press('row-3','row-1','basis-fresh','audit')
assert(one(area('tour','.rp-result')).compareDocumentPosition(one('.rp-adds'))&4)
assert.match(str(one('#reprint-tour .rp-correction')),/原来写.*东、西两厅.*现改成.*东厅/)
const evidence=str(one('.rp-clipping'))
press('restore');assert.match(reply('tour'),/还没有调材料/)
assert.equal(log('tour').length,1)
for(const [id,why] of [['next',/下周的安排/],['desk',/同源/],['west',/改引补告/],['art',/回条只说体验课/]]){
  press('doc-'+id);assert(!reply('tour'))
  press('restore')
  assert.match(reply('tour'),why)
  assert.equal(reply('tour').includes('都能恢复到 10 点'),id==='west')
  assert.equal(str(one('.rp-clipping')),evidence)
  assert.equal(log('tour')[0].includes(reply('tour')),true)
}
const history=log('tour')
press('repick');focus('row-0')
assert(selected('row-1')&&selected('row-3')&&selected('basis-fresh')&&!el('restore'))
press('tour-undo');focus('repick');assert.deepEqual(log('tour'),history)
press('repick','row-3','audit')
assert(!el('restore'));assert.match(reply('tour'),/一份抄件/)
assert.deepEqual(log('tour').slice(1),history)
assert.deepEqual(log('read'),scans)
for(const id of ['read','proof','wait','tour'])reset(id)
assert(!one('.rp-audit,.rp-journal,.rp-result,.rp-adds'))
close()
console.log('0-8 · '+reads+' scans, '+edits+' handoffs, '+waits+' schedules, '+tours+' marked sheets, 4 amendments, '+links.length+' anchors, illustrations, undo, history & focus OK')
