'use strict'
const classic=require('./harness.cjs')
const fs=require('node:fs')
const path=require('node:path')
;(async()=>{
  const r=await classic('Anth-01')
  const {assert,all,one,document:d,text,act,series,url}=r
  const selector=k=>'[data-ab="'+k+'"]'
  const action=k=>k.includes('=')?[selector(k.split('=')[0]),k.split('=')[1]]:selector(k)
  const run=async(...keys)=>{for(const k of keys){
    const el=one(selector(k.split('=')[0]))
    await act(action(k))
    assert(r.page().contains(d.activeElement),'lost focus '+k)
    if(k.includes('='))assert.equal(d.activeElement,el,'replaced select '+k)
  }}
  const receipts=()=>all('.ab-receipts button').map(b=>b.querySelector('.ab-strip').dataset.found==='true')
  const totals=()=>all('.ab-ticket > dl dd').map(n=>parseInt(n.textContent))
  const has=(where,rx)=>assert.match(text(where),rx)
  const state=()=>JSON.stringify([text(),all('article select').map(s=>s.value),
   all('article details').map(n=>n.open),all('article [aria-pressed]').map(n=>n.getAttribute('aria-pressed'))])
  const detour=async hash=>{
    const before=state()
    await r.go(hash)
    await r.go(url)
    const after=state()
    if(after!==before){
      let pos=0
      while(after[pos]===before[pos])pos++
      assert.fail('a trip to '+hash+' changed '+[before,after].map(t=>t.slice(Math.max(0,pos-48),pos+82)).join(' -> '))
    }
  }

  for(const k of [0,1,2]){
    await act('[data-case="'+k+'"]')
    has('.takeaway b',[/单次模型调用/,/固定工作流/,/Agent 循环/][k])
    await act('[data-check="'+k+'"]')
    assert.equal(one('#study-feedback').dataset.correct,String(k===1))
  }
  await act('[data-clue="1"]')
  has('#follow-up',/日志/)
  await series('[data-case="1"]','[data-case="2"]')
  assert.equal(one('[data-clue="1"]').getAttribute('aria-pressed'),'true')
  for(const i of [1,2,3,4,5]){
    const dt='.workflow-set details:nth-child('+i+')'
    if(!one(dt).open)await act(dt+' summary')
    assert(one(dt+' [data-exhibit="'+(i+1)+'"]'))
  }
  const media=r.window.STUDY['Anth-01'].media
  for(const i of [1,2,3,4,5,6,7,8]){
    const rec=media[i]
    assert(fs.existsSync(path.resolve(__dirname,'../../site/local-media/Anth-01',rec.file)))
    assert.equal(rec.file,'01-0'+i+'.webp')
    await act('.ab-original[data-exhibit="'+i+'"]')
    const image=one('dialog[open] img')
    assert(image.src.includes(rec.file),'figure '+i+' misrouted')
    image.closest('dialog').close()
  }

  // Independent fixtures: which records have an actual fault receipt,
  // how many reads were made, and how many route choices a model made.
  const modes={
    route:[[2,4,0],[2,4,0],[2,4,0]],
    both:[[0,0,0],[3,8,0],[3,8,0]],
    plan:[[2,3,4],[3,5,4],[3,5,4]],
    agent:[[2,4,4],[4,6,6],[4,6,6]]
  }
  let tested=0
  for(const mode of Object.keys(modes))for(const limit of [1,2,3])for(const tick of [false,true]){
    const fixed=mode==='route'||mode==='both'
    await run('mode='+mode,'limit='+limit)
    const flag=fixed?'extra':'slip'
    if(tick)await run(flag)
    await run('run')
    assert(d.activeElement.matches('[data-ab-note="run"]'))
    const expected=[...modes[mode][limit-1]]
    const p=mode==='both'?limit>2:limit>1
    if(tick&&fixed&&p){expected[0]++;expected[1]++}
    if(tick&&!fixed)expected[0]--
    assert.deepEqual(totals(),expected,mode+' at '+limit+' opted '+tick)
    assert.match(text('.ab-a11y'),new RegExp('模型选路 '+expected[2]+' 次'))
    if(!expected[1]){
      has('.ab-ticket',/一处都没查.*并行组/)
      assert.doesNotMatch(text('.ab-ticket'),/更少的查询|保住结果/)
    }
    const good=receipts()
    assert.equal(good[4],false)
    assert.equal(good[1],!(mode==='both'&&limit===1)&&!(tick&&!fixed))
    assert.equal(good[2],limit>1&&(mode==='agent'||(fixed&&tick&&p)))
    assert.equal(good[3],limit>1&&mode!=='route')
    assert.equal(good.filter(Boolean).length,expected[0])
    let chosen=0,reads=0
    for(const id of [17,18,19,20,21]){
      await run('open-'+id)
      const a=text('#ab-receipt')
      const counts=a.match(/模型选路 (\d+) 次，查询 (\d+) 次/)
      assert(counts)
      chosen+=+counts[1];reads+=+counts[2]
      if(id===21)assert.deepEqual(counts.slice(1),['0','0'])
      if(mode==='plan'&&id===20&&limit===1)assert.deepEqual(counts.slice(1),['1','0'])
      if(id===21)assert.match(a,/缺导出编号/)
      if(id===19&&good[2])assert.match(a,/第 1 轮.*H6.*第 2 轮.*漏嵌/)
      if(mode==='both'&&limit===1&&id!==21)assert.match(a,/整组没发出/)
      if(!good[id-17]){
        if(counts[2]==='0'){
          await run('word-solved','review')
          has('.ab-response',/还没发出查询/)
          assert(!text('.ab-box').includes('刚查过'))
        }
        await run('word-pending','review')
        const msg=text('.ab-response')
        assert.equal(msg.includes('尚未查询，不能判断有无故障'),counts[2]==='0')
        assert.equal(msg.includes('这些回件不足以排除故障'),counts[2]!=='0')
        assert.doesNotMatch(msg,/没查到异常/)
      }
      if(!fixed&&tick&&id===18){
        assert.match(a,/误读.*漏看了下载环节/)
        assert.doesNotMatch(a,/没有下一条线索/)
        if(mode==='agent')assert.match(a,limit===1?/额度也用完/:new RegExp('还可以查 '+(limit-1)+' 次'))
        else assert.match(a,/分工已经结束/)
      }
      if(id===20&&mode==='plan'&&limit>1)assert.match(a,/第 1 轮.*第 1 轮.*重发/)
      if(id===20&&mode==='agent')assert.match(a,limit===1?/额度已用完/:/第 1 轮.*第 2 轮.*错选/)
      assert(!a.includes('用户授权'))
    }
    assert.deepEqual([reads,chosen],expected.slice(1))
    tested++
    await run('reset')
  }
  await run('mode=both','limit=1','run','run')
  has('.ab-a11y',/第 2 轮试跑.*查询 0 次/)
  has('.ab-before',/两轮均未发出查询/)
  assert.doesNotMatch(text('.ab-before'),/取回的记录/)
  await run('extra')
  has('.ab-a11y',/下方仍是上次试跑的记录/)
  await run('undo','undo')
  has('.ab-a11y',/已撤销本轮试跑/)
  await run('run','reset','pick-17','pick-18','pick-19','run','open-19','word-solved','review')
  has('.ab-response',/退回.*谁复测/)
  await run('word-located','review')
  has('.ab-response',/退回.*线索/)
  await run('word-pending','review')
  has('.ab-response',/可留作内部复盘/)
  await run('criterion=nice','review')
  has('.ab-response',/没有终点/)
  const receipt=text('.ab-ticket')
  const feedback=text('.ab-response')
  await run('mode=agent','slip','limit=3')
  assert.equal(receipt,text('.ab-ticket'))
  assert.equal(feedback,text('.ab-response'))
  await detour(url+'/full')
  await run('slip','run','open-19')
  assert(!one('.ab-response'))
  has('.ab-before',/19 号这次能定位.*20 号这次能定位/)
  await act('.ab-before summary')
  await run('word-pending','review')
  has('.ab-response',/抹掉/)
  await run('word-located','review')
  has('.ab-response',/内部复盘.*漏嵌.*仍待复测/)
  await run('paper-21')
  assert(!one('.ab-response'))
  has('#ab-receipt',/21 号.*校验未过/)
  await run('review')
  has('.ab-response',/先拟一句话/)
  await run('word-pending','review')
  has('.ab-response',/可留作内部复盘.*补号/)
  await run('hand')
  has('[data-ab-host="visit"] .ab-response',/还没写完/)
  assert.equal(one('[data-ab-host="visit"] .ab-response').dataset.tone,'wait')
  assert(!one('[data-ab-host="visit"] details'))
  await run('day-locked','way-stop','why-access','if-ambiguous','hand')
  await act('[data-ab-host="visit"] summary')
  await detour('#source/Anth-11')
  await run('undo')
  assert.deepEqual(totals(),[2,4,0])
  await run('undo')
  assert(!one('.ab-ticket'))
  assert.equal(all('.ab-stubs button[aria-pressed=true]').length,3)
  await run('run','none','reset')
  assert.equal(all('.ab-stubs button[aria-pressed=true]').length,0)
  assert(!one('[data-ab-host="article"] button'))
  const ok={
    first:['adapt','series',['ban','complete']],
    index:['fixed','known',['ban','clues']],
    locked:['stop','access',['ambiguous']]
  }
  let decisions=0
  for(const day of Object.keys(ok)){
    await run('day-'+day)
    const [route,evidence,flip]=ok[day]
    for(const way of ['fixed','adapt','stop'])for(const why of ['many','series','known','access'])for(const when of ['complete','fast','ban','clues','ambiguous']){
      await run('way-'+way,'why-'+why,'if-'+when,'hand')
      const el=one('[data-ab-host="visit"] .ab-response')
      assert.equal(el.dataset.tone,way===route&&why===evidence&&flip.includes(when)?'ok':'wait',day+way+why+when)
      if(way===route&&why===evidence&&!flip.includes(when)){
        assert.match(el.querySelector('b').textContent,/改判条件不对/)
        assert.match(el.textContent,/没有改|没恢复|不存在恢复授权/)
      }
      decisions++
    }
  }
  await run('clear')
  assert(!one('[data-ab-host=visit] details'))
  await run('day-locked','clear')
  has('.ab-a11y',/周一.*允许/)
  assert.doesNotMatch(text('.ab-a11y'),/撤回/)
  await detour(url+'/s9')
  has('.ab-a11y',/周一.*允许/)
  r.close()
  console.log('Anth-01 ·',tested,'route/budget combinations,',decisions,'loans, 8 original figures, review, undo and return OK')
})().catch(err=>{console.error(String(err).slice(0,390),err.stack?.split('\n').slice(-4));process.exitCode=1})
