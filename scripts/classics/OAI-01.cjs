'use strict'
const open=require('./harness.cjs')
const item=k=>'[data-cx-piece="'+k+'"]'
const say=k=>'[data-cx-say="'+k+'"]'
const time=value=>['[data-cx-cut=time]',value]
const cut=value=>['[data-cx-cut=cut]',value]
const edit=value=>['[data-edit]',value]
const guess=value=>'[data-guess="'+value+'"]'
const frame=value=>'[data-frame="'+value+'"]'
const wire=value=>'[data-wire="'+value+'"]'
const shot=value=>'[data-shot="'+value+'"]'
const row=value=>'[data-stack="'+value+'"]'
const mode=value=>'[data-lc-mode="'+value+'"]'
const config=value=>['[data-lc-change]',value]
const number=n=>n.toLocaleString('en-US')
;(async()=>{
 const c=await open('OAI-01')
 const {act,series,one,all,text,assert,window,document,go}=c
 const active=()=>Number(one('[aria-current=step]').dataset.frame)
 const actualFocus=q=>assert.equal(document.activeElement,one(q),q+' lost focus')
 const preserve=async target=>{
  const root=one('.cx-lesson')
  const snapshot=()=>[
   text('.cx-lesson'),
   ...all('.cx-lesson input,.cx-lesson select').map(n=>n.type==='checkbox'?n.checked:n.value),
   ...all('.cx-lesson details').map(n=>n.open),
   ...all('.cx-lesson button').map(b=>[b.disabled,b.getAttribute('aria-pressed'),b.getAttribute('aria-expanded')].join('/'))
  ]
  const before=snapshot()
  await go(target)
  assert(!one('.cx-lesson'),target)
  await go('#source/OAI-01/loop')
  assert.equal(one('.cx-lesson'),root)
  assert.deepEqual(snapshot(),before,'changed after returning from '+target)
 }
 const card=()=>text('.cx-cut-result')
 const price=k=>Number(text('[data-lc-'+k+']').replaceAll(',',''))
 const record=()=>all('.cx-cut .cx-record li').length
 const inspect=()=>all('.cx-evidence>div').map(n=>n.textContent)
 const arrow=(node,key)=>node.dispatchEvent(new window.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}))
 const pending=(last,step=last)=>{
   assert.equal(active(),step)
   assert.match(text('#cx-mode'),/待预判|再次判断/)
   assert.match(text('[data-forecast]'),/只看演示/)
   assert.equal(text('[data-move=play]'),'播放')
   assert.equal(text('.cx-resolve'),'')
   assert(!one('[data-guess][aria-pressed=true]'))
   assert(one('.cx-player .cx-record').hidden)
   assert(!one('.cx-player .cx-record').open)
   assert.deepEqual(all('[data-frame]').map(b=>Number(b.dataset.frame)),Array.from({length:last+1},(_,i)=>i))
   assert.match(text('.cx-title small'),/\/ \?$/)
   assert.doesNotMatch(text('.cx-player-bottom'),/已换图|已回读|Queue|第 4 次请求|交还控制|回合结束|没有提出回读/)
   if(last===5)assert.doesNotMatch(text('.cx-evidence'),/read_3|Server/)
   assert(!one('[data-node=answer]').hasAttribute('data-target'))
   for(const b of all('[data-frame],[data-node]')){
     const label=b.getAttribute('aria-label')
     const n=label.match(/第 (\d+) 步/)
     if(n)assert(+n[1]<=last+1,label)
     else assert.match(label,/回到预判/)
     if(b.hasAttribute('data-target'))assert(+b.dataset.target<=last)
     assert.doesNotMatch(b.title,/回读取样|提交回读|交还控制|生成答复|重新判断/)
   }
 }
 let forecasts=0,prices=0,cuts=0,anchors=0,guards=0
 try{
  assert.deepEqual(all('.cx-lesson>section').map(n=>n.id),['loop','prompt','stream','cost','accept'])
  assert.equal(all('.cx-cite').length,5)
  for(const a of all('.cx-cite'))assert.match(a.href,/^https:\/\/openai\.com\/index\/unrolling-the-codex-agent-loop\/#(the-agent-loop|building-the-initial-prompt|the-first-turn|performance-considerations)$/)
  assert.equal(active(),0)
  assert.equal(all('[data-frame]').length,14)
  assert(!text('.cx-resolve'))
  assert(!one('.cx-resolve dl'))
  assert(one('.cx-player .cx-record').hidden)
  const picker=one('[data-edit]')
  await series('.cx-inspect > summary',edit('late'))
  actualFocus('[data-edit]')
  assert.equal(one('[data-edit]'),picker)
  assert.equal(active(),6)
  assert(!one('.cx-resolve dl'))
  assert.doesNotMatch(text('.cx-evidence'),/Queue/)
  await act(guess('queue'))
  assert.match(text('.cx-resolve'),/再查取样时点/)
  assert.match(inspect()[0],/Queue/)
  assert.match(inspect()[1],/Server/)
  assert.match(inspect()[2],/Server/)
  assert.equal(active(),8)
  await act('[data-move=prev]')
  assert.match(inspect()[0],/Server/)
  assert.doesNotMatch(inspect()[2],/Queue|Client/)
  assert.equal(active(),7)
  assert.deepEqual(all('.cx-counts span').map(n=>n.textContent),['第 1 轮','累计推理 3','累计工具调用 3','文件已回读'])
  await act('[data-move=next]')
  assert.match(inspect()[0],/Queue/)
  await series(edit('early'),guess('queue'))
  assert.match(text('.cx-resolve'),/判断相符/)
  assert(inspect().every(x=>x.includes('Queue')))
  await act('[data-move=prev]')
  assert.match(inspect()[1],/Queue/)
  assert.doesNotMatch(inspect()[2],/Queue|Client/)
  await series('[data-denied]',guess('stop'))
  assert.equal(active(),7)
  assert.equal(all('[data-frame]').length,8)
  assert(one('[data-edit]').disabled)
  assert.match(text('.cx-counts'),/累计推理 3累计工具调用 2文件未写入/)
  assert.match(text('.cx-resolve'),/未发起回读.*未发出/)
  assert.doesNotMatch(text('.cx-resolve'),/read_3/)
  assert.doesNotMatch(text('.cx-evidence'),/Client|Queue/)
  await series('.cx-player .cx-record > summary',shot(2),'[data-sequence]',row(5))
  assert(one('.cx-player .cx-record').open&&one('.cx-inspect').open)
  assert.equal(one('[data-sequence]').getAttribute('aria-expanded'),'true')
  assert.equal(one(row(5)).getAttribute('aria-pressed'),'true')
  assert.equal(one(guess('stop')).getAttribute('aria-pressed'),'true')
  await preserve('#source/OAI-01/full')
  await act(wire(2))
  assert.equal(one(wire(2)).getAttribute('aria-pressed'),'true')
  await preserve('#source/OAI-12')
  assert.equal(all('.cx-player .cx-record li').length,3)
  await act('[data-rerun="0"]')
  actualFocus(guess('queue'))
  assert(!one('.cx-player .cx-record').open)
  assert.equal(one('[data-edit]').value,'late')
  assert.equal(active(),8)
  assert.equal(all('.cx-player .cx-record li').length,3)
  assert.match(inspect()[0],/Queue/)
  assert.match(inspect()[1],/Server/)
  await act('[data-move=next]')
  // Reproduce the large-type case with the control below its updated story.
  // jsdom verifies the chosen scroll target, not actual browser geometry.
  const restart=one('[data-move=restart]'),story=one('.cx-story'),height=window.innerHeight
  let scroll
  try{
   window.innerHeight=840
   restart.getBoundingClientRect=()=>({top:811,bottom:855})
   story.getBoundingClientRect=()=>({top:349,bottom:796})
   restart.scrollIntoView=options=>{scroll=options}
   await act('[data-move=restart]')
   actualFocus('[data-move=restart]')
   assert.equal(scroll?.block,'end')
   assert.equal(scroll?.behavior,'instant')
   assert.equal(active(),0)
  }finally{
   window.innerHeight=height
   delete restart.getBoundingClientRect
   delete story.getBoundingClientRect
   delete restart.scrollIntoView
  }
  await act('[data-move=clear]')
  actualFocus('[data-edit]')
  // The original path permits free viewing. Retrying after a reveal cannot
  // claim a first prediction, even after switching to a different case.
  await act(frame(7))
  assert.equal(text('.cx-resolve'),'')
  await act('[data-forecast]')
  actualFocus('.cx-question')
  pending(6)
  await act(guess('server'))
  assert.match(text('.cx-resolve'),/复判时你选了/)
  await act('[data-move=clear]')
  for(const path of ['none','early','late','denied']){
   const last=path==='denied'?5:6
   const stale=one(frame(8))
   await act('[data-move=play]')
   assert.match(text('[data-move=play]'),/暂停/)
   await act(path==='denied'?'[data-denied]':path==='none'?'[data-forecast]':edit(path))
   assert(!stale.isConnected)
   stale.click()
   pending(last)
   assert.match(text('#cx-mode'),/待预判/)
   if(path==='late')await preserve('#source/OAI-12')
   for(const selector of ['[data-move=next]','[data-move=next]','[data-node=answer]','[data-move=play]','[data-view="1"]','[data-jump-step]']){
    await act(selector)
    actualFocus('.cx-question')
    pending(last)
    guards++
   }
   await act(frame(last))
   arrow(one(frame(last)),'ArrowRight')
   actualFocus('.cx-question')
   pending(last)
   guards++
   await act('[data-move=restart]')
   pending(last,0)
   await act('[data-node=tool]')
   pending(last,3)
   await series(frame(last-1),'[data-move=next]')
   pending(last)
   await act('[data-forecast]')
   actualFocus('[data-forecast]')
   assert.match(text('.cx-resolve'),/自由观摩，未作答/)
   assert.equal(active(),path==='denied'?7:8)
   assert(!one('[data-guess][aria-pressed=true]'))
   const logs=all('.cx-player .cx-record li').length
   assert.equal(logs,['none','early','late','denied'].indexOf(path))
   await act('[data-forecast]')
   actualFocus('.cx-question')
   pending(last)
   assert.match(text('#cx-mode'),/再次判断/)
   await act(guess('queue'))
   assert.match(text('.cx-resolve'),/复判时你选了/)
   assert.equal(all('.cx-player .cx-record li').length,logs+1)
   await act('.cx-player .cx-record > summary')
  }
  await act('[data-denied]')
  pending(6)
  assert.match(text('#cx-mode'),/再次判断/)
  await act('[data-move=clear]')
  assert(!one('.cx-player .cx-record li'))
  for(const path of ['none','late','early','denied']){
    if(path==='denied')await act('[data-denied]')
    else await act(edit(path))
    for(const label of ['queue','server','empty','stop']){
      const correct=path==='denied'?'stop':path==='early'?'queue':'server'
      await act(guess(label))
      const outcome=all('.cx-resolve dd').map(n=>n.textContent)
      assert.match(text('.cx-resolve'),label==='queue'?/预判时你选了/:/复判时你选了/)
      assert.equal(text('.cx-resolve').includes('判断相符'),label===correct)
      assert.equal(active(),path==='denied'?7:8)
      if(path==='denied')assert.deepEqual(outcome,['只有原来的标题','未发起回读','未发出'])
      else {
       assert.equal(outcome[0],path==='none'?'Client → Server':'Client → Queue')
       assert.equal(outcome[1],path==='early'?'Client → Queue':'Client → Server')
       assert.equal(outcome[2],'input[13] · '+outcome[1])
      }
      forecasts++
    }
  }
  assert.equal(all('.cx-player .cx-record li').length,16)
  await act('[data-view="1"]')
  assert(!one('[data-denied]').checked)
  assert.equal(active(),10)
  assert.equal(all('[data-frame]').length,14)
  for(const [i,models,tools] of [[0,0,0],[1,1,0],[2,1,0],[3,1,1],[4,2,1],[5,2,2],[6,3,2],[7,3,3],[8,4,3],[9,4,3],[10,4,3],[11,4,3],[12,5,3],[13,5,3]]){
   await act(frame(i))
   assert.equal(active(),i)
   assert(text('.cx-counts').includes('累计推理 '+models+'累计工具调用 '+tools))
   assert.equal(Boolean(one('.cx-added')),i>=5)
   if(i===5)assert.match(inspect()[2],/下一次请求/)
   if(i===7)assert.match(inspect()[2],/尚未送给模型/)
   if(i===13)assert.match(text('.cx-story'),/自行车棚/)
  }
  await act('[data-move=next]')
  assert.equal(active(),0)
  await series('[data-node=tool]','[data-node=tool]','[data-node=tool]')
  assert.equal(active(),7)
  one('[data-node=tool]').dispatchEvent(new window.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}))
  assert.equal(active(),8)
  actualFocus(frame(8))
  await act('[data-move=play]')
  assert.match(text('[data-move=play]'),/暂停/)
  await go('#source/OAI-01/s2-3')
  await go('#source/OAI-01')
  assert.equal(text('[data-move=play]'),'播放')
  assert.equal(active(),8)
  await series('[data-move=clear]',frame(1),'[data-move=prev]')
  actualFocus(frame(0))
  for(const [n,length,prompt,step] of [[0,5,8,2],[1,8,11,5],[2,16,19,13]]){
   await act(shot(n))
   assert.equal(text('.cx-totals span'),'input '+length+' 项 · Prompt '+prompt+' 项')
   if(n)await act('[data-sequence]')
   assert.equal(all('.cx-rows [data-stack]').length,[8,11,15][n])
   if(n){
    const types=['模型输出','模型输出','工具回件',...n===2?['合计 3 项','合计 3 项']:[]]
    assert.deepEqual(types.map((_,i)=>text(row(i+8)+' .cx-role')),types)
    for(const [index,type] of types.entries()){
      await act(row(index+8))
      assert(text('.cx-focus small').includes(type))
      if(index===2)assert.match(text('.cx-focus p'),/read_1.*两项模型输出.*第二次请求/)
      if(index===3)assert.match(text('.cx-focus p'),/两项模型输出和一份工具回件.*\[8\].*\[9\].*\[10\].*write_2/)
      if(index===4)assert.match(text('.cx-focus p'),/两项模型输出和一份工具回件.*\[11\].*\[12\].*\[13\].*read_3/)
    }
   }
   for(const b of all('[data-stack]')){
    await act(row(b.dataset.stack))
    assert.equal(text('.cx-focus b'),b.querySelector('span:last-child').textContent)
   }
   if(n){
    const before=text('.cx-focus')
    await act('[data-sequence]')
    assert.equal(text('.cx-focus'),before)
    actualFocus('[data-sequence]')
   }
   await act('[data-denied]')
   pending(5)
   await act('[data-jump-step]')
   actualFocus('.cx-question')
   pending(5)
   await act('[data-forecast]')
   const link=one('[data-jump-step]')
   link.addEventListener('click',e=>e.preventDefault(),{once:true})
   await act('[data-jump-step]')
   assert.equal(active(),step-1)
   assert(!one('[data-denied]').checked)
   assert.equal(one('[data-edit]').value,'none')
   assert(text('.cx-story').includes('input.length = '+length))
  }
  for(const [i,pattern] of [[0,/input_text/],[1,/function_call.*read_1.*response.completed/],[2,/input\[6\].*read_1.*input\[7\].*read_1/],[3,/output_text.done.*response.completed/]]){
    await act(wire(i));assert.match(text('.cx-event pre'),pattern)
  }
  const environment=one('[data-lc-change]')
  for(const [k,base,add] of [['keep',12,0],['dirAdd',12,2],['permAdd',12,2],['dirEdit',8,0],['permEdit',6,0]]){
   await act(config(k));actualFocus('[data-lc-change]')
   assert.equal(one('[data-lc-change]'),environment)
   for(const i of [0,1,2,3]){
    await act(mode(i))
    for(const cold of [false,true]){
     await act(['[data-lc-cold]',cold])
     const input=(i>=2?10:14)+add
     const shared=i%2?2:i===2?6:base
     const hit=cold?0:shared
     assert.equal(price('reused'),hit*1000)
     assert.equal(price('fresh'),(input-hit)*1000)
     assert.equal(price('room'),(16-input)*1000)
     assert(text('.lc-reading').includes('连续匹配 '+shared+' 格'))
     assert.equal(text('.lc-reading b').includes('还不能用'),input===16)
     assert.equal(all('[data-lc-result] .lc-track .lc-same').length,hit/2)
     const blocks=all('[data-lc-result] .lc-track span')
     assert.equal(blocks.reduce((n,x)=>n+Number(x.style.gridColumn.split(' ').pop()),0),16)
     prices++
    }
   }
  }
  await series('[data-lc-reset]',config('dirAdd'),'[data-lc-pin]',mode(3),'[data-lc-cold]')
  assert.match(text('[data-lc-diff]'),/输入少 4 格.*需计算的输入多 8 格.*余量多 4 格/)
  await act('.lc-sum summary')
  for(const n of [1,2,17,60]){
    await act(['.lc-sum input',n])
    const logical=Array.from({length:n},(_,i)=>4000+1000*i)
    assert.deepEqual(all('[data-lc-sum] strong').map(el=>el.textContent),[logical.at(-1),logical.reduce((a,b)=>a+b),logical.at(-1)].map(number))
  }
  const clock=one('[data-cx-cut=time]')
  const swap=one('[data-cx-cut=cut]')
  assert(!one(item('arrived')))
  assert(!text('.cx-cut-result'))
  await series(item('done'),say('end'))
  assert.match(card(),/都要再查.*response.completed.*没有进入草稿/)
  await series(item('done'),item('request'),item('thought'),say('hold'))
  assert.match(card(),/去向可以留.*次序倒了/)
  await series(item('request'),item('request'),item('old'),say('text'))
  assert.match(card(),/都要再查.*scan_27.*编号对不上.*没有这次读取的结果/)
  await series(item('old'),say('hold'))
  assert.match(card(),/交接有据.*暂存.*没有发出/)
  const count=record()
  await series(time('got'),item('old'),say('text'))
  assert.match(card(),/去向可以留.*scan_27.*编号对不上/)
  await series(item('old'),item('arrived'),say('hold'))
  assert.match(card(),/草稿可以留.*scan_72.*月落乌啼/)
  await act(say('text'));assert.match(card(),/交接有据.*长度是 12.*input\[11\].*scan_72.*月落乌啼/)
  const sent=text('.cx-assembly'),past=text('.cx-cut .cx-record li')
  await act(time('failed'));actualFocus('[data-cx-cut=time]')
  assert.equal(one('[data-cx-cut=time]'),clock)
  assert.equal(text('.cx-cut .cx-record li'),past)
  assert.doesNotMatch(text('.cx-assembly'),/function_call_output/)
  assert.match(text('.cx-switch-note'),/已取出/)
  await act('[data-cx-back]')
  actualFocus('[data-cx-cut=time]')
  assert.equal(text('.cx-assembly'),sent)
  assert.match(card(),/月落乌啼/)
  await series(time('failed'),item('arrived'),say('error'))
  assert.match(card(),/交接有据.*读不到文件/)
  assert.equal(record(),count+4)
  await act(cut('27'))
  assert.equal(one('[data-cx-cut=cut]'),swap)
  assert.match(text('.cx-assembly'),/还没加新项/)
  assert.equal(text('.cx-cut-result'),'')
  await series(item('thought'),item('request'),item('arrived'),say('error'),'.cx-cut .cx-record > summary',
    '.cx-original > summary','.cx-schema > summary','.cx-scope > summary','.cx-reread > summary','[data-option="1"]')
  await preserve('#source/OAI-01/full')
  await preserve('#source/Anth-03')
  await preserve('#learn/0/2/sec-2-1')
  await act('[data-cx-back]')
  actualFocus(say('error'))
  assert.equal(card(),'')
  await act(say('error'))
  assert.match(card(),/交接有据.*scan_27/)
  for(const id of ['72','27'])for(const [t,expected] of [['waiting','hold'],['got','text'],['failed','error']]){
    await act('[data-cx-reset]')
    actualFocus('[data-cx-cut=cut]')
    assert.equal(record(),0)
    assert(one('[data-cx-back]').disabled)
    if(id!=='72')await act(cut(id))
    if(t!=='waiting')await act(time(t))
    await series(item('thought'),item('request'))
    if(t!=='waiting')await act(item('arrived'))
    for(const action of ['hold','text','error','end']){
      await act(say(action))
      assert.equal(card().includes('交接有据'),action===expected)
      assert.equal(card().includes('草稿可以留'),action!==expected)
      if(action===expected)assert(card().includes('scan_'+id))
      cuts++
    }
    await act(item('old'))
    for(const action of ['hold','text','error','end']){
      await act(say(action))
      assert.equal(card().includes('去向可以留'),action===expected)
      assert.equal(card().includes('都要再查'),action!==expected)
      assert.match(card(),/编号对不上/)
      cuts++
    }
  }
  for(const [wrong,right] of [[0,1],[1,0],[1,2]]){
    await act('[data-option="'+wrong+'"]')
    assert(!one('[data-advance]'))
    await series('[data-option="'+right+'"]','[data-advance]')
    actualFocus('[data-option="0"]')
  }
  assert.match(text('.cx-problem'),/问题 1/)
  const hashes=new Set(all('.cx-lesson a[href^="#"]').map(n=>n.hash))
  for(const hash of hashes){
   await go(hash)
   const parts=hash.split('/')
   if(parts[0]==='#source')assert(one('[data-source="'+parts[1]+'"]'),hash)
   if(parts.length>=3)assert(document.getElementById(parts.at(-1)),hash)
   anchors++
  }
  await go('#source/OAI-01')
  await series('[data-cx-reset]','[data-move=clear]','[data-lc-reset]')
  assert.equal(active(),0)
  assert.equal(record(),0)
  assert.equal(price('reused'),12000)
  assert(!one('.lc-hold'))
  assert.equal(all('.cx-lesson [data-cx-piece][aria-pressed=true]').length,0)
  console.log('OAI-01 ·',forecasts,'file predictions,',guards,'pre-answer guards, 14 frames and refusals, 3 snapshots, 4 SSE excerpts,',prices,'window cases,',cuts,'handoffs,',anchors,'anchors and route restoration')
 }finally{c.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

