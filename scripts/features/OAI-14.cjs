'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {host,document,one,all,click,change,assert,inspect,close}=require('./harness.cjs')('OAI-14')
const get=k=>one(`[data-ms="${k}"]`)
const text=sel=>one(sel).textContent.replace(/\s+/g,' ').trim()
const result=k=>text(`[data-ms-result="${k}"]`)
const lab=k=>`[data-ms-lab="${k}"]`
const history=k=>text(lab(k)+' .ms-history ol')
const version=()=>+one('.ms-sheet').dataset.msVersion
const lines=()=>all('.ms-sheet [data-has=true]').map(x=>x.dataset.msLine).join('')
const pressed=k=>get(k).getAttribute('aria-pressed')==='true'
const openTrail=()=>{click('.ms-trail summary');assert(one('.ms-trail').open)}
const visible=host=>host.innerHTML.replace(/<span role="status"[^>]*>[^<]*<\/span>/g,'')
const first=visible(host)
function act(...steps){
  for(const step of steps){
    const [name,value]=Array.isArray(step)?step:[step]
    const t=get(name)
    assert(t&&!t.disabled&&!t.closest('details:not([open]),[hidden]'),name)
    assert.equal(all(`[data-ms="${name}"]`).length,1,name)
    t.focus()
    if(value!==undefined){
      assert(Array.from(t.options).some(o=>o.value===String(value)),name+value)
      change(t,value)
      assert.equal(get(name),t,'keep the native selector for '+name)
      assert.equal(t.value,String(value))
      assert.equal(document.activeElement,t)
    }else click(t)
    assert(host.contains(document.activeElement)&&!document.activeElement.disabled,'lost focus '+name)
    assert(!document.activeElement.closest('details:not([open]),[hidden]'),'hidden focus '+name)
  }
}
function links(){
  const site=path.resolve(__dirname,'../../site')
  for(const link of all('a')){
    const [group,b,c,d]=link.hash.slice(1).split('/')
    assert(['learn','source'].includes(group))
    const name=group==='source'?b:b+'-'+c
    const anchor=d||c
    if(name==='OAI-14'&&anchor==='experiment')assert(one('#experiment'))
    else if(name==='OAI-12'&&anchor==='cloud-scope'){
      assert(fs.readFileSync(path.join(site,'features/OAI-12.js'),'utf8').includes('id="cloud-scope"'))
    }else{
      const src=fs.readFileSync(path.join(site,'library',name+'.js'),'utf8')
      const page=JSON.parse(src.slice(src.indexOf('=')+1).trim().replace(/;$/,''))
      if(anchor==='handbook'){
        assert(page.handbook.some(row=>row.path.includes('subsystems/agent-team.zh.md')))
      }else assert(page.parts.some(p=>p.id===anchor||p.html.includes(`id="${anchor}"`)),link.hash)
    }
  }
  return all('a').length
}
const refs=links()
let drafts=0,queues=0,decisions=0
assert(!one('[data-ms-result],.ms-trail,.ms-history,.ms-wave,.ms-counter,.ms-found'))
assert.equal(all('[data-ms^="undo-"]:disabled').length,3)
assert.equal(lines(),'')
act('check')
assert.match(result('paper'),/还没收到任何.*还缺 A、B/)
act('undo-paper')
assert.equal(visible(host),first)

for(const firstWriter of ['A','B'])for(const refresh of [false,true])for(const guess of ['A','B','AB']){
  const next=firstWriter==='A'?'B':'A'
  act('reset-paper','save-'+firstWriter)
  assert.equal(lines(),firstWriter)
  assert.equal(version(),1)
  assert.match(text('.ms-event'),/item.done/)
  act('check')
  assert(result('paper').includes('还在等 '+next))
  assert.match(result('paper'),/目前看到的共享页是第 1 版/)
  if(refresh)act('reread')
  const expected=refresh?'AB':next
  assert.equal(version(),1)
  assert.equal(lines(),firstWriter)
  assert(!get('repair'))
  act('expect-'+guess)
  assert.equal(lines(),expected)
  assert.equal(version(),2)
  assert.equal(result('paper').includes('猜中了'),expected===guess)
  assert.match(text('.ms-paper figcaption'),/2 份回报/)
  assert.equal(!!get('repair'),!refresh)
  openTrail()
  act('turn-1')
  assert(text('.ms-turnresult').includes(firstWriter==='A'?'u8':'u3'))
  act('turn-2')
  assert(text('.ms-turnresult').includes(next==='A'?'u8':'u3'))
  act('check')
  assert.equal(result('paper').includes('可交内部校对'),refresh)
  if(!refresh){
    assert(result('paper').includes('缺 '+firstWriter))
    const before=history('paper')
    act('repair','turn-3')
    assert.match(text('.ms-turnresult'),/null.*主笔/)
    assert.equal(history('paper'),before)
    assert.equal(lines(),'AB')
    act('undo-paper','undo-paper')
    assert.equal(lines(),expected)
    assert.equal(version(),2)
    act('repair','check')
    assert.equal(version(),3)
    assert.match(result('paper'),/可交内部校对/)
  }
  assert.equal(lines(),'AB')
  const log=history('paper')
  act('again')
  assert.equal(history('paper'),log)
  assert.equal(version(),0)
  assert.match(text('.ms-paper figcaption'),/S18.*0 份/)
  act('undo-paper')
  assert.match(text('.ms-paper figcaption'),/S17.*2 份/)
  assert.equal(lines(),'AB')
  drafts++
}
for(const writer of ['B','A'])for(const refresh of [true,false])for(const end of ['stopped','late']){
  act('reset-paper','save-'+writer)
  if(refresh)act('reread')
  act('interrupt','check')
  assert.match(result('paper'),/还没确认/)
  assert(!get('repair'))
  const before=history('paper')
  act(end,'check')
  assert.equal(version(),end==='late'?2:1)
  assert.equal(lines(),end==='stopped'?writer:refresh?'AB':writer==='A'?'B':'A')
  assert.match(result('paper'),/暂缓交稿.*没有 . 的交稿回报/)
  assert.match(text('.ms-paper figcaption'),/1 份/)
  assert(history('paper').includes(before))
  act('repair','check')
  assert.equal(lines(),'AB')
  assert.equal(version(),end==='late'&&!refresh?3:2)
  assert.match(result('paper'),/可交内部校对/)
  assert.match(text('.ms-paper figcaption'),/1 份.*主笔/)
  act('reset-paper')
  drafts++
}
inspect()

function batch(n){
  assert.match(result('seats'),new RegExp('首批 '+n+' 名助手'))
  const actual=all('.ms-wave').map(p=>Array.from(p.querySelectorAll('i')).map(x=>+x.textContent))
  assert.deepEqual(actual.flat(),[1,2,3,4,5,6,7])
  assert.equal(actual.length,Math.ceil(7/Math.max(1,n)))
  assert.equal(actual[0].length,Math.max(n,1))
  assert(actual.every(x=>x.length<=Math.max(1,n)))
  assert.equal(!!get('swapped'),!!n)
}
act('old')
assert.match(result('seats'),/先估/)
act(['flag','off'],'store')
assert.match(result('seats'),/没存.*关闭/)
act(['count','0'],'fresh')
batch(3)
act(['flag','on'],['cap','0'],'store')
assert.match(result('seats'),/没存.*正整数/)
act(['count','1'],'fresh')
batch(3)
act(['cap','1'],['cap','6'],['cap','2'],'fresh')
assert.match(result('seats'),/没用表里尚未保存/)
batch(3)
act('store')
assert.equal(get('count').value,'pick')
act('undo-seats')
assert.equal(get('count').value,'1')
batch(3)
act('reset-seats')
for(const [flag,cap,expect] of [['on','1',1],['on','2',2],['on','3',3],['on','6',6],['on','default',6],['off','default',0],['omit',null,0]]){
  act('reset-seats',['flag',flag])
  if(cap)act(['cap',cap])
  else assert(!get('cap'))
  act('store',['count',expect],'old')
  batch(3)
  const old=history('seats')
  act('fresh')
  batch(expect)
  assert.match(result('seats'),/估对了/)
  assert(history('seats').includes(old))
  if(expect){
    assert(!one('.ms-counter'))
    for(const use of ['asasked','swapped']){
      act(use)
      assert.equal(text('.ms-counter').includes('gpt-6.3-astra'),use==='swapped')
      for(const decision of ['main-file','sub-file','review']){
        act(decision)
        const label=result('desk')
        const correct=use==='asasked'?decision==='main-file':decision==='review'
        assert.equal(!label.includes('还要改'),correct)
        assert.equal(label.includes('不能调用'),decision==='sub-file')
        assert.equal(label.includes('还没做人审'),use==='swapped'&&decision!=='review')
        assert.equal(label.includes('gpt-6.3-astra'),use==='swapped')
      }
    }
    act('undo-seats')
    assert(pressed('sub-file'))
  }
  queues+=2
}
act('reset-seats')
inspect()

function initialCorrection(){
  act('reset-map','point-3','read-T18','retry','by-note','return')
  assert(get('another'))
}
function decisionTest(batch,query,person,point){
  if(batch){initialCorrection();act('another')}
  else act('reset-map')
  if(query)act('read-'+query)
  if(query==='T18'&&!batch&&person!=='pen')act('retry')
  if(person)act('by-'+person)
  if(point)act('point-'+point)
  const relevant=query===(batch?'T54':'T18')
  const fetched=!(query==='T18'&&!batch&&person==='pen')
  const correctAuthor=person===(batch?'lead':'note')
  const rightPlace=point===3||(!point&&batch===1)
  for(const decision of ['share','return','register']){
    act(decision)
    const label=result('map')
    const right=decision===(batch?'register':'return')
    const signed=relevant&&fetched&&correctAuthor
    const accepted=right&&signed&&rightPlace
    assert.equal(/可以交给校图员|可交主笔办理/.test(label),accepted,JSON.stringify({batch,query,person,point,decision,label}))
    assert.equal(label.includes('命令和署名吻合'),signed)
    assert.equal(label.includes('落点与笔记相合'),rightPlace)
    assert.equal(label.includes('不能对外发图'),decision==='share')
    assert.equal(label.includes('还没有用一笔命令'),!query)
    assert.equal(label.includes('尚未取回'),!fetched)
    assert.equal(label.includes('读回和保存'),query===(batch?'T96':'T24'))
    assert.equal(label.includes('早一版图'),query===(batch?'T18':'T71'))
    if(query&&!relevant){
      assert(label.includes(query+(query===(batch?'T96':'T24')?' 只读过图':' 保存的是早一版图')))
      assert.doesNotMatch(label,/这人/)
    }
    if(!accepted)assert.doesNotMatch(label,/这版可交主笔登记|可交主笔办理|可以交给校图员/)
    if(!batch&&decision==='register')assert.equal(label.includes('圈的只是建议'),!!point&&point!==2)
    assert.equal(!!get('another'),accepted&&!batch)
    decisions++
  }
}
for(const batch of [0,1])for(const query of batch?['','T18','T54','T96']:['','T71','T18','T24']){
  for(const person of ['','pen','lead','note'])for(const point of [0,1,2,3])decisionTest(batch,query,person,point)
}
act('reset-map','point-2','point-2','point-3','read-T18','by-note','return')
assert.match(result('map'),/记录和查到 null/)
const noTurn=history('map')
act('retry','return')
assert(get('another'))
assert(history('map').includes(noTurn))
const before=history('map')
act('another','read-T18')
assert.match(text('.ms-found'),/u09/)
assert.equal(history('map'),before)
assert(!pressed('point-3'))
act('by-lead','register')
assert.match(result('map'),/早一版图/)
act('read-T54','register')
assert.match(result('map'),/可交主笔办理/)
act('undo-map','undo-map')
assert.match(result('map'),/早一版图/)
act('save-A',['cap','1'],'reset-map')
assert.equal(get('cap').value,'1')
assert.equal(lines(),'A')
act('reset-paper','reset-seats')
assert.equal(visible(host),first)
close()
console.log(`OAI-14 OK · ${drafts} 组稿件、${queues} 次排班、${decisions} 份观鸟图意见、${refs} 条站内引用`)
