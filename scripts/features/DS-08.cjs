'use strict'
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const {window,document,host,one,all,click,change,inspect,assert,close}=require('./harness.cjs')('DS-08')
const page=window.studyFeatures['DS-08']
const button=k=>one(`[data-d8="${k}"]`)
const ctl=k=>one(`[name="d8-${k}"]`)
const output=k=>one(`[data-d8-out="${k}"]`)
const text=k=>output(k).textContent.trim()
const locked=k=>button(k).getAttribute('aria-disabled')==='true'
const active=node=>!node.disabled&&!node.closest('[hidden]')
function use(k){
  const b=button(k)
  assert(b&&active(b)&&!locked(k),'unavailable '+k)
  b.focus()
  click(b)
}
function set(k,x){
  const el=ctl(k)
  assert(active(el),'inaccessible '+k)
  if(el.type==='checkbox'?el.checked===x:el.value===x)return
  el.focus()
  change(el,x)
  assert.equal(el,ctl(k))
  assert.equal(document.activeElement,el)
  assert.equal(el.type==='checkbox'?el.checked:el.value,x)
}
function reset(box,first){
  use(box+'-reset')
  assert.equal(document.activeElement,ctl(first))
  assert(locked(box+'-undo'))
}
const flags=[false,true]
assert.deepEqual(Array.from(page.menu,e=>e[0]),all('section').map(el=>el.id))
assert.equal(new Set(all('button[data-d8]').map(b=>b.dataset.d8)).size,all('button').length)
assert.equal(new Set(all('select,input').map(x=>x.name)).size,all('select,input').length)
assert(!one('form,[src],embed,object,canvas,[onchange]'))
assert.equal(all('[data-d8-box]').length,5)
assert.equal(text('receipt'),'')
click(button('cut-undo'))
assert.equal(ctl('cut').value,'tray')
assert.equal(one('.d8-strip [data-mark=cut] span').textContent,'会话队列')

// Old history, a still queued copy and a new delivery are distinct sources.
// A single residual item is the deceptive case. It must fail the protocol.
let sheets=0
for(const point of ['tray','claim','history']){
  for(const clear of flags)for(const send of flags){
    reset('cut','cut');set('cut',point);set('clear',clear);set('post',send)
    const current=text('cutline')
    assert.equal(all('.d8-strip [data-mark=cut]').length,1)
    assert.equal(all('.d8-strip [data-mark=past]').length,['tray','claim','history'].indexOf(point))
    use('build')
    const old=point==='tray'&&!clear
    const count=Number(point==='history')+Number(old)+Number(send)
    const ok=point==='history'?!send:send&&!old
    const visible=all('.d8-copies span').map(x=>x.textContent)
    assert.equal(visible.length,count)
    assert.equal(visible.includes('M14 · 旧队列'),old)
    assert.equal(visible.includes('M14 · A2 补投'),send)
    assert.equal(visible.includes('M14 · 原历史'),point==='history')
    assert(text('receipt').includes(`下一步可见 ${count} 份`))
    assert(locked('build'))
    assert.equal(active(button('step'))&&!locked('step'),ok)
    const receipt=text('receipt')
    click(button('build'));assert.equal(text('receipt'),receipt)
    if(ok){
      assert(locked('progress'))
      click(button('end'));assert.equal(text('receipt'),receipt)
      use('step')
      assert.match(text('receipt'),/历史中已有 1 份/)
      assert.match(text('receipt'),/暂不计为已读/)
      for(const closeBy of ['progress','end']){
        use(closeBy)
        assert.match(text('receipt'),/现在计为已读/)
        assert.match(text('receipt'),/仍不知道片名改好了没有/)
        assert(locked('progress')&&locked('end'))
        use('cut-undo')
        assert.match(text('receipt'),/暂不计为已读/)
      }
      use('cut-undo');assert.equal(text('receipt'),receipt)
    }else{
      click(button('step'));assert.equal(text('receipt'),receipt)
      if(count===1)assert.match(text('receipt'),/旧队列|残本/)
      if(!count)assert.match(text('receipt'),/旧步骤中断|漏掉/)
    }
    assert.equal(text('cutline'),current)
    set('post',!send)
    assert.match(text('receipt'),/尚未接续/)
    assert(text('before').includes(`可见 ${count} 份`))
    const last=text('before')
    set('clear',!clear);assert.equal(text('before'),last)
    use('cut-undo');use('cut-undo')
    assert.equal(text('receipt'),receipt)
    assert.equal(text('before'),'')
    sheets++
  }
}
reset('cut','cut');use('build')
assert.match(text('receipt'),/2 份/)
set('post',false);use('build')
assert.match(text('receipt'),/正好一份/)
set('cut','claim');use('build')
assert.match(text('receipt'),/0 份/)
assert.match(text('before'),/1 份（旧队列）/)
set('post',true);use('build');use('step');use('end')
const oldReceipt=text('receipt')
const container=host.parentNode
host.remove();container.append(host)
assert.equal(text('receipt'),oldReceipt)
use('cut-undo');use('progress')
set('cut','history')
assert.match(text('before'),/已读/)
assert.equal(ctl('post').checked,true)
use('build');assert.match(text('receipt'),/历史已经存着/)
set('post',false);use('build')
assert.match(text('receipt'),/沿用原会话/)
inspect()

// Determine the applicable rows from facts on the old assignment. Compare
// the winner with the new snapshot after Retry, and undo to the exact old list.
let pictures=0
const first=()=>one('.d8-priority [data-hit=first]')?.dataset.d8Row||'-'
const rows=()=>all('.d8-priority [data-hit=also]').map(el=>el.dataset.d8Row)
assert.equal(first(),'1');assert.deepEqual(rows(),['2','3'])
use('retry')
assert.equal(first(),'2');assert.deepEqual(rows(),[])
assert.match(text('label'),/P2/)
assert.match(text('result'),/会话仍用甲/)
set('arrival','sent');assert.deepEqual(rows(),['3'])
assert.match(text('previous'),/P1 换成 P2/)
assert.equal(text('result'),'')
set('ask',false);assert.equal(first(),'3')
for(const [report,standard] of Object.entries({review:'3',block:'4',fail:'4',queue:'5',idle:'6',off:'6',go:'7',closed:'-'})){
  const canReceive=['block','fail','review','go'].includes(report)
  for(const ask of report==='closed'?[false]:flags){
    for(const received of canReceive?['ci','none','miss','sent']:['none']){
      reset('panel','report');set('report',report)
      assert.equal(ctl('arrival').disabled,!canReceive)
      if(canReceive)set('arrival',received)
      if(report!=='closed')set('ask',ask)
      const expected=received==='miss'?'1':ask?'2':
        standard==='4'&&received==='sent'?'7':standard
      assert.equal(first(),expected,`${report}/${received}/${ask}`)
      assert.equal(all('.d8-priority li').length,7)
      assert.equal(all('.d8-priority [data-hit=first]').length,expected==='-'?0:1)
      if(standard==='4'&&received==='ci'&&!ask)assert.match(text('label'),/CI 只记/)
      if(expected==='-')assert.match(text('label'),/已完结/)
      const prior=output('grid').innerHTML
      const priorName=text('label')
      use('retry')
      if(['1','4'].includes(expected)){
        assert.match(text('result'),/已换派工/)
        assert.match(text('label'),/P2/)
        assert.equal(first(),ask?'2':'7')
        assert.equal(rows().length,0)
      }else{
        assert.match(text('result'),/没有 Retry/)
        assert.equal(first(),expected)
      }
      assert(locked('retry'))
      use('panel-undo')
      assert.equal(output('grid').innerHTML,prior)
      assert.equal(text('label'),priorName)
      assert.equal(text('result'),'')
      pictures++
    }
  }
}
inspect()

// Exercise ordinary turns, both handoffs, both sides of the half-hour rule,
// the exceptional human slot and the difference between completion and stop.
let shifts=0
const dd=()=>all('.d8-shift dd').map(el=>el.textContent)
for(const kind of ['plain','review','blocked']){
  for(const at of ['start','limit','finish','stop']){
    for(const next of ['ci','query','status','launch']){
      const held=kind==='plain'&&(at==='start'||at==='finish')
      for(const taken of held?flags:[false]){
        reset('seat','handoff');set('handoff',kind);set('when',at);set('asker',next)
        assert.equal(ctl('extra').disabled,!held)
        if(held)set('extra',taken)
        const [preview,junior,normal,extra]=dd()
        const expectedPreview=at==='stop'?'随派工停止':at==='finish'?'自己退出':
          at==='limit'&&kind==='plain'?'达到上限，被停止':'运行中'
        assert.equal(preview,expectedPreview)
        assert.equal(junior,kind==='plain'?at==='stop'?'随派工释放':'仍在工作':'交人时已停')
        assert.equal(normal,held?'工单 63 占用':'空闲')
        assert.equal(extra,taken?'另一位占用':'空闲')
        if(!held)assert.match(text('admit'),/常规席可用/)
        else if(next==='status'||next==='query'){
          assert.match(text('admit'),taken?/两席都忙/:/可以用增补席/)
        }else assert.match(text('admit'),/要等常规席/)
        if(at==='finish')assert.match(text('timeline'),kind==='plain'?/用原席醒来/:/不会唤醒/)
        if(at==='limit')assert.match(text('timeline'),kind==='plain'?/到限报等待/:/豁免/)
        shifts++
      }
    }
  }
}
reset('seat','handoff')
set('extra',true);set('handoff','review')
assert(!ctl('extra').checked)
assert.match(text('compared'),/增补席忙/)
use('seat-undo')
assert(ctl('extra').checked)
assert.equal(ctl('handoff').value,'plain')
inspect()

// Sending the eligible tail is a separate action. The dependent message can
// move ahead of the acknowledgement without the head being marked as sent.
const rack=()=>all('[data-d8-slot]').map(el=>el.dataset.state)
const receipts=()=>all('[data-d8-slot] span').map(el=>el.textContent)
assert.deepEqual(rack(),['head','hold','free','free'])
assert.match(text('delay'),/2 次。下次隔 10 秒/)
use('tail')
assert.deepEqual(receipts(),['待重试','被挡住','回执 1','回执 2'])
use('again')
assert.deepEqual(rack(),['head','free','got','got'])
assert.match(text('delay'),/下次隔 20 秒/)
use('tail')
assert.deepEqual(receipts(),['待重试','回执 3','回执 1','回执 2'])
assert(locked('tail'))
use('ok')
assert.deepEqual(receipts(),['回执 4','回执 3','回执 1','回执 2'])
assert.match(text('mailnote'),/结果的回执在前/)
assert(locked('ok')&&locked('again'))
const successful=text('receipts')
use('mail-undo');assert.deepEqual(rack(),['head','got','got','got'])
use('ok')
set('route','relay')
assert.match(text('mirror'),/重试成功，共 4 张回执/)
assert.deepEqual(rack(),['head','hold','hold','hold'])
for(const seconds of [4,8,16,32,60,60,60]){
  if(seconds!==4)use('again')
  assert(text('delay').includes(`下次隔 ${seconds} 秒`))
  use('tail')
  assert.match(text('mailnote'),/没有新增回执/)
  assert.deepEqual(rack(),['head','hold','hold','hold'])
}
use('ok')
assert.deepEqual(rack(),['got','free','hold','hold'])
use('tail')
assert.deepEqual(receipts(),['回执 1','回执 2','回执 3','回执 4'])
set('route','outside');assert.equal(text('receipts'),successful)
reset('mail','route')
for(const seconds of [20,40,80,160,300,300,300]){
  use('again')
  assert(text('delay').includes(`下次隔 ${seconds} 秒`))
  assert.deepEqual(rack(),['head','free','free','free'])
}
reset('mail','route');use('ok')
assert.deepEqual(rack(),['got','free','free','free'])
use('tail');assert.deepEqual(receipts(),['回执 1','回执 2','回执 3','回执 4'])
assert(!text('mailnote').includes('反倒'))
inspect()

// Require the source facts, the restart decision and a conservative statement
// about the separate print order. A new default model is a distractor.
let attempts=0
const evidence=['press','waiting','arrive','memory','config']
const twist=()=>!one('[data-d8-twist]').hidden
assert(!twist())
click(button('apply'));assert.equal(text('counter'),'')
for(let mask=0;mask<32;mask++){
  evidence.forEach((k,i)=>set(k,Boolean(mask&(1<<i))))
  for(const plan of ['','same','redo','manual','carry']){
    set('task',plan)
    for(const order of ['','print','accept','hold']){
      set('order',order)
      use('judge')
      const valid=mask===15&&plan==='carry'&&order==='hold'
      assert.equal(twist(),valid,`mask ${mask} ${plan} ${order}`)
      assert.equal(locked('judge'),valid)
      assert(text('opinion'))
      if(mask===15&&plan==='redo'&&order==='hold')assert.match(text('opinion'),/多出一份/)
      if(mask===15&&plan==='carry'&&order==='print')assert.match(text('opinion'),/两套/)
      if(mask===31&&plan==='carry'&&order==='hold')assert.match(text('opinion'),/默认设置/)
      attempts++
    }
  }
}
assert.equal(attempts,640)
set('config',false);assert(!twist())
use('judge')
assert(twist())
assert.match(text('opinion'),/换 P8.*暂不重送/)
for(const [changeTo,expected] of [['',/先选改动/],['config',/不改变/],['missing',/P8 补投/],['proof',/补登记/],['time',/P7 留在原位.*L9 已读.*K6 仍要核对/]]){
  set('flip',changeTo)
  assert.equal(text('counter'),'')
  use('apply')
  assert.match(text('counter'),expected)
  assert.equal(all('.d8-ordering li').length,changeTo==='time'?4:0)
}
use('print-undo')
assert.equal(ctl('flip').value,'time')
assert.equal(text('counter'),'')
use('apply')
set('press',false)
assert(!twist())
assert.equal(text('new-order'),'')
assert.equal(text('counter'),'')
assert.match(text('opinion'),/需重新核对/)
use('print-undo');assert(twist())
assert.match(text('counter'),/P7 留在原位/)
reset('print','waiting')
assert(!twist());assert.equal(ctl('task').value,'')
assert.equal(all('[data-d8-box=print] input:checked').length,0)
assert.equal(text('opinion'),'')
assert.match(text('receipt'),/沿用原会话/)
reset('cut','cut');reset('panel','report');reset('seat','handoff');reset('mail','route')
assert.equal(text('receipt'),'')
assert.equal(text('before'),'')
assert.equal(text('result'),'')
assert.equal(text('compared'),'')
assert.deepEqual(rack(),['head','hold','free','free'])
assert.deepEqual(rows(),['2','3'])
inspect()

// Resolve every internal anchor with the actual library or book, and check
// pinned source lines against this archived edition.
const root=path.resolve(__dirname,'../..')
const lib={window:{STUDY:{}}}
const links=[...new Set(all('a[href]').map(a=>a.getAttribute('href')))]
for(const link of links){
  if(link.startsWith('#source/')){
    const [,id,part]=link.split('/')
    const docs=lib.window.STUDY
    if(!docs[id])vm.runInNewContext(fs.readFileSync(path.join(root,'site/library',id+'.js'),'utf8'),lib)
    assert(docs[id].parts.some(p=>p.id===part||p.html.includes(`id="${part}"`)),link)
  }else if(link.startsWith('#learn/')){
    const [,n,chapter,anchor]=link.split('/')
    const book=['01-全景全书','02-产品精要','03-工程精要'][n]
    assert(anchor.startsWith('sec-'+chapter+'-'))
    assert(fs.readFileSync(path.join(root,'docs',book+'.md'),'utf8').includes(`id="${anchor}"`),link)
  }else{
    const parts=link.match(/^https:\/\/github\.com\/deepseek-ai\/dsh-superagent-prototype\/blob\/8c32a9dc5d72c033816c6a8110b37f40cf94fba4\/docs\/([\w-]+\.md)#L(\d+)-L(\d+)$/)
    assert(parts,link)
    const [,doc,start,end]=parts
    const lines=fs.readFileSync(path.join(root,'raw/deepseek/prototype/docs',doc),'utf8').trimEnd().split('\n')
    assert(+start>0&&+end>=+start&&+end<=lines.length,link)
    assert(lines[+start-1].length&&lines[+end-1].length,link)
  }
}
close()
console.log(`DS-08 OK · ${sheets} orders, ${pictures} stage snapshots, ${shifts} slot cases, 2 queues, ${attempts} transfer cases, ${links.length} links`)
