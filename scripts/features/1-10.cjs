'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {one,all,assert,click,change,document,window,host,close,inspect}=require('./harness.cjs')('1-10')
const lab=name=>{
  const root='[data-rq-lab="'+name+'"] '
  const get=part=>one(root+part)
  const control=k=>get('[data-rq="'+k+'"]')
  const text=part=>get(part).textContent.replace(/\s+/g,' ').trim()
  const run=(...steps)=>steps.forEach(x=>{
    const key=Array.isArray(x)?x[0]:x
    const el=control(key)
    assert(el,name+' missing '+key)
    assert(!el.disabled&&!el.closest('[hidden]'),name+' not available '+key)
    if(Array.isArray(x))change(el,x[1])
    else click(el)
    assert(document.activeElement.isConnected&&!document.activeElement.closest('[hidden]'))
  })
  const cue=(k='news')=>text('[data-rq-cue="'+k+'"]')
  const reset=()=>{
    run('reset')
    assert(control('undo').disabled)
    assert.equal(document.activeElement,control({paper:'see-print',pair:'person',pilot:'plan',seats:'seat-1'}[name]))
  }
  return {root,get,control,text,run,cue,reset}
}
{
  const {run,get,text,cue,control,reset,root}=lab('paper')
  assert.equal(all(root+'.rq-paper .rq-line').length,2)
  assert.equal(all(root+'.rq-stubs g').length,10)
  assert.equal(get('.rq-reprint'),null)
  run('repair','archive')
  assert.match(cue('reply'),/保存通知/)
  run('open-pdf','archive')
  assert.match(cue('reply'),/还不知道群和工单/)
  run('check-ledger','archive')
  assert.match(cue('reply'),/还缺原来的编辑页/)
  run('see-map')
  assert.equal(cue('reply'),'')
  run('archive','archive')
  assert.equal(all(root+'.rq-spine p').length,1)
  run(['week','w2'],'see-scope','repair','check-ledger','open-pdf','archive')
  assert.match(cue('reply'),/缺页/)
  run('backfill','archive')
  assert.equal(all(root+'.rq-spine p').length,2)
  run('undo','undo')
  assert.equal(all(root+'.rq-spine p').length,1)
  assert(control('backfill'))
  run(['week','w1'],'repair')
  assert.match(text('.rq-reprint'),/第 6 版/)
  assert(!get('.rq-reprint .rq-paper'))
  run('check-ledger','archive')
  assert.match(cue('reply'),/保存通知/)
  run('open-pdf','see-map','archive')
  assert.match(cue('reply'),/更新到第 6 版。题数不变/)
  assert.equal(all(root+'.rq-spine p').length,1)
  assert.match(text('.rq-spine'),/第 6 版通过/)
  run('undo')
  assert.match(text('.rq-spine'),/第 5 版通过/)
  reset()
  const trace={
    w1:[true,true,true,false],w2:[false,false,false,false],
    w3:[true,true,false,false],w4:[true,false,false,false]
  }
  const locations=['scope','pages','map','print']
  for(const [wk,expected] of Object.entries(trace)){
    reset()
    const menu=control('week')
    menu.focus()
    if(wk!=='w1')run(['week',wk])
    assert.equal(control('week'),menu)
    assert.equal(document.activeElement,menu)
    const patch=locations[expected.indexOf(false)]
    for(const [i,k] of locations.entries()){
      run('see-'+k)
      if(k==='scope')assert.equal(get('.rq-paper p:last-of-type').previousElementSibling.textContent.includes('华北'),expected[i])
      else assert.equal(all(root+'[data-rq-page="'+k+'"] .rq-line').length,expected[i]?3:2)
    }
    for(const [i,k] of locations.entries()){
      run('see-'+k,'repair','check-ledger')
      assert(!get('.rq-reprint .rq-paper'))
      if(wk==='w2')run('backfill')
      run('open-pdf','archive')
      const desired=k===patch
      assert.equal(all(root+'.rq-reprint .rq-line').length,desired?3:2)
      assert.equal(all(root+'.rq-reprint .rq-stubs g').length,desired?12:10)
      assert.equal(!!get('.rq-learned'),desired)
      if(!desired)assert.match(cue('reply'),/仍缺华北/)
      assert.match(text('.rq-reprint'),new RegExp('第 '+(i+5)+' 版'))
    }
    assert.equal(all(root+'[data-rq-more=prints] p').length,3)
    assert.equal(all(root+'.rq-spine p').length,1)
  }
  reset()
}
{
  const {run,control,get,text,cue,reset,root}=lab('pair')
  function setBits(code){
    const initial='011'
    for(const [i,k] of ['person','current','target'].entries()){
      if(initial[i]!==code[i])run(k)
    }
  }
  const expected={'011':'丙','101':'甲','110':'丁','111':'戊'}
  for(const code of ['111','000','101','010','110','001','011','100']){
    reset()
    setBits(code)
    const answer=code==='111'?'deliver':'private'
    for(const prediction of [answer==='deliver'?'private':'deliver',answer]){
      run(prediction)
      assert(!get('.rq-matrix'))
      assert(!control('collect'))
      run('read-posts')
      const rows=all(root+'[data-run]')
      assert.equal(rows.length,5)
      const faults=rows.filter(x=>x.querySelector('.rq-bad')).map(x=>x.dataset.run).join('')
      assert.equal(faults,expected[code]||'')
      const sent=code==='111'?4:expected[code]?1:0
      const numbers=[0,1,2].map(i=>rows.reduce((sum,x)=>sum+parseInt(x.querySelectorAll('span')[i].textContent,10),0))
      assert.deepEqual(numbers,[code[2]==='1'?sent:0,code[2]==='1'?0:sent,code==='111'?1:0])
      if(!sent){
        assert.match(text('.rq-result'),/两群均未收到/)
        assert.doesNotMatch(text('.rq-result'),/收到的都是/)
      }
      if(code[0]==='0')assert.match(text('.rq-result'),/填工单/)
      if(code[1]==='0')assert.match(text('.rq-result'),/新稿没有批准/)
      if(code[2]==='0')assert.match(text('.rq-result'),/交给售后群/)
      run('collect')
      assert.equal(!!get('[data-entry]'),prediction===answer)
    }
    run('collect')
    assert.match(cue('review'),/不增加题数/)
    assert.equal(all(root+'[data-entry]').length,1)
  }
  reset()
  const receive=kind=>run(kind,'read-posts','collect')
  receive('private')
  assert.match(text('.rq-spine'),/全都不该发/)
  run('person');receive('deliver')
  assert.match(cue('review'),/处置就反过来了/)
  run('current');receive('private')
  run('current','target');receive('private')
  assert.match(cue('review'),/差了 2 处/)
  assert.match(text('.rq-spine'),/有 乙。/)
  assert.match(text('.rq-spine'),/说话人、稿次、目标群/)
  run('drop-111')
  assert.match(text('.rq-spine'),/有 乙、戊。/)
  run('undo','load-011')
  assert.match(text('.rq-quote'),/工单引语/)
  assert.match(text('.rq-matrix'),/误发/)
  run('current')
  assert.equal(get('.rq-matrix'),null)
  assert.equal(all(root+'[data-entry]').length,4)
  run('undo')
  assert(get('.rq-matrix'))
  reset()
}
{
  const {run,get,control,text,reset,root}=lab('pilot')
  const data={list:[[11,14,18,26],11,13],near:[[7,12,18,25],11,7.5],lost:[[7,12,null,25],10,7]}
  for(const [plan,[times,base,min]] of Object.entries(data)){
    const old=control('plan')
    old.focus()
    if(plan!=='list')run(['plan',plan])
    assert.equal(control('plan'),old)
    const range=control('when')
    range.focus()
    for(let m=0;m<=30;m++){
      run(['when',m])
      assert.equal(control('when'),range)
      assert.equal(document.activeElement,range)
      assert.equal(range.getAttribute('aria-valuetext'),'16:'+String(m).padStart(2,'0'))
      const pilot=times.filter(x=>x!==null&&x<=m).length,manual=[12,16,24,28].filter(x=>x<=m).length
      assert(text('.rq-tally>b').includes('手工 '+manual+'/6 试用 '+pilot+'/6'))
      assert(text('.rq-tally>p').includes('从 '+base+' 分钟变为 '+min+' 分钟'))
      assert(text('.rq-spine').includes(pilot?(20/pilot).toFixed(2)+' 元':'不能相除'))
      assert.match(text('.rq-tally>strong'),plan==='lost'?/暂停/:plan==='list'?/查证路径/:pilot>=3&&pilot>manual?/扩大/:/维持/)
      if(plan==='near'&&pilot<3)assert.match(text('.rq-tally>strong'),/不够会上讨论三项/)
      assert.equal(all(root+'.rq-track>b').filter(n=>n.textContent==='赶上').length,pilot+manual)
      assert.equal(all(root+'.rq-rail .rq-done').length,plan==='lost'?7:8)
      for(const n of all(root+'.rq-limit'))assert(Math.abs(parseFloat(n.style.left)-100*m/30)<1e-8)
    }
  }
  reset()
  run(['plan','near'])
  const input=control('when')
  input.value='17'
  input.dispatchEvent(new window.Event('input',{bubbles:true}))
  assert.match(text('.rq-tally>strong'),/维持/)
  input.value='18'
  input.dispatchEvent(new window.Event('input',{bubbles:true}))
  assert.match(text('.rq-tally>strong'),/扩大/)
  input.dispatchEvent(new window.Event('change',{bubbles:true}))
  run('undo')
  assert.equal(control('when').value,'20')
  assert.equal(control('plan').value,'near')
  run('undo')
  assert.equal(control('plan').value,'list')
  assert(!get('.rq-tally .rq-hint'))
  reset()
}
{
  const {run,control,get,cue,text,reset,root}=lab('seats')
  run('should-swap')
  assert.match(cue(),/两个座号/)
  run('seat-4','seat-3','seat-2')
  assert.match(cue(),/先点掉/)
  assert.equal(all(root+'.rq-seats [aria-pressed=true]').length,2)
  run('should-stay','reject')
  assert.match(cue('reply'),/先取一份/)
  run('proof-app','accept')
  const noReceipt=cue('reply')
  run('reject')
  assert.equal(cue('reply'),noReceipt)
  assert(!get('.rq-spine'))
  run('proof-gate','reject')
  assert.match(cue('reply'),/分开/)
  run('reuse-1','seat-3','seat-5','should-swap','proof-older','accept')
  assert.match(cue('reply'),/早了一次/)
  assert.equal(all(root+'.rq-entry').length,1)
  run('proof-gate','accept','replay-hold')
  assert.match(cue('review'),/也拦住了一次该换/)
  assert.match(text('.rq-spine'),/不合格/)
  run('replay-zone')
  assert.match(cue('review'),/两题都过/)
  run('undo')
  assert.match(cue('review'),/也拦住了一次该换/)
  run('undo','undo')
  assert.equal(all(root+'.rq-entry').length,1)
  assert.equal(control('replay-zone'),null)
  reset()
  const correct=new Set(['12','23','45','56'])
  for(let a=1;a<6;a++)for(let b=a+1;b<=6;b++){
    reset()
    run('seat-'+b,'seat-'+a)
    const key=String(a)+b
    const should=correct.has(key)?'should-swap':'should-stay'
    const verdict=key==='34'?'reject':'accept'
    for(const pred of ['should-swap','should-stay']){
      run(pred)
      assert(!get('.rq-stamp'))
      for(const proof of ['proof-stub','proof-app','proof-gate']){
        run(proof)
        if(proof==='proof-gate')assert(text('.rq-stamp').includes(b===a+1?'前排 '+a+'、'+b:'后排 7、8'))
        for(const decision of ['accept','reject']){
          run(decision)
          const ok=pred===should&&proof==='proof-gate'&&decision===verdict
          assert.equal(!!get('.rq-entry'),ok,key+' '+[pred,proof,decision])
          if(!ok){
            assert.equal(cue('reply').includes('换座要求可保留'),pred===should)
            assert.equal(cue('reply').includes('不能判本次'),proof!=='proof-gate')
            if(pred!==should){
              assert.match(cue('reply'),/先复核你定的换座要求/)
              assert.doesNotMatch(cue('reply'),/判断方向没错/)
              if(proof==='proof-gate')assert.match(cue('reply'),/新一轮.*重查那一轮/)
            }
          }else{
            run('undo')
            assert(!get('.rq-entry'))
          }
        }
      }
    }
  }
  reset()
  run('seat-1','seat-2','should-swap','proof-gate','accept',
    'seat-1','seat-2','seat-3','seat-4','should-stay','proof-gate','reject')
  assert(!control('replay-hold'))
  assert.match(cue('reply'),/两个位置都换了/)
  run('seat-4','seat-2','should-swap','proof-gate','accept')
  assert(control('replay-hold'))
  run('accept')
  assert.match(cue('reply'),/不增加/)
  assert.equal(all(root+'.rq-entry').length,3)
  reset()
  run('seat-2','seat-3','should-swap','proof-gate','accept','seat-2','seat-4','should-stay','proof-gate','reject')
  assert.match(text('.rq-spine'),/第 2 次让旧系统出错，第 1 次要求能正常换座/)
  const parent=host.parentNode
  host.remove()
  parent.appendChild(host)
  run('replay-zone')
  assert.match(cue('review'),/都过/)
  inspect()
  reset()
}
const library=id=>fs.readFileSync(path.resolve(__dirname,'../../site/library',id+'.js'),'utf8')
const links=all('a[href]')
for(const a of links){
  const [kind,...rest]=a.hash.slice(1).split('/')
  assert(['learn','source'].includes(kind))
  const anchor=rest.pop(),id=rest.join('-')
  const body=id==='MiniMax'?fs.readFileSync(path.resolve(__dirname,'../../site/minimax.js'),'utf8'):library(id)
  assert(body.includes('"id":"'+anchor+'"')||body.includes('id=\\"'+anchor+'\\"')||body.includes('id="'+anchor+'"'),a.hash)
}
assert(links.length>=15)
close()
console.log('1-10 · 四周 × 四处修法，八种委托 × 两种要求，三份记录 × 31 个会期，十五对座位与证据、改判、回退和 '+links.length+' 个站内锚点通过')
