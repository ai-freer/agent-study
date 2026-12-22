'use strict'
// Node + JSDOM. Calendar, transport and staffing are the article's
// classroom examples. Model comparisons use the report's measured pairs.
const {readFileSync}=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const {host,document,one,all,click,change,assert,inspect,close}=require('./harness.cjs')('0-1')
const byField=k=>'[data-orc-field="'+k+'"]'
const byButton=k=>'[data-orc="'+k+'"]'
const press=k=>click(byButton(k))
const select=(k,v)=>change(byField(k),v)
const time=()=>Number(one('[data-time]').dataset.time)
const txt=s=>one(s).textContent.trim()
const ready=()=>one('[data-case-ready]').dataset.caseReady==='true'
const flag=s=>one('[data-valid]').dataset[s]==='true'

function planCheck(a,b,scope,dispatch='ab'){
  const tags=[a,b]
  const order=tags.map((role,i)=>({role,key:'ab'[i],dur:[3,5][i]-(role==='short'?1:0)}))
  const workers=order.filter(x=>['short','proof'].includes(x.role))
  assert.equal(Boolean(one(byField('dispatch'))),workers.length===2)
  if(workers.length===2)assert.equal(one(byField('dispatch')).value,dispatch)
  if(dispatch==='ba')workers.reverse()
  const own=order.filter(x=>x.role==='self')
  // One serial dispatcher and one shared principal. Delivery waits for
  // the last receipt even when that worker is not needed by the brief.
  const serial=workers.length+own.reduce((sum,x)=>sum+x.dur,0)
  const last=Math.max(serial,...workers.map((x,i)=>x.dur+i+1))
  const cost=1+workers.length+order.filter(x=>x.role!=='off').reduce((s,x)=>s+x.dur,0)
  const gaps=order.filter(x=>(scope==='both'||x.key==='a')&&['short','off'].includes(x.role))
  assert.equal(time(),last+1)
  assert.equal(flag('valid'),gaps.length===0)
  assert.equal(flag('late'),last+1>7)
  assert(txt('[data-time]').includes('总工时 '+cost+' 分钟'))
  assert(txt('[data-time]').includes('另开 '+workers.length+' 个窗口'))
  assert.equal(all('[data-orc^="fix-"]').length,gaps.length)
  for(const branch of order){
    const {role,key}=branch
    assert.equal(all('.orc-leaf')[key==='a'?0:1].dataset.role,role)
    assert.equal(Boolean(one('[data-job="read-'+key+'"]')),role!=='off')
    assert.equal(Boolean(one('[data-receipt="'+key+'"] a')),role==='proof'||role==='self')
    for(const svg of all('.orc-fork'))assert.equal(svg.querySelectorAll('.orc-'+role).length,tags.filter(v=>v===role).length)
  }
  const table=all('[data-job]').map(row=>{
    const [start,end]=row.lastElementChild.textContent.match(/\d+/g).map(Number)
    const bar=row.querySelector('.orc-bar')
    assert(Math.abs(parseFloat(bar.style.left)/100*time()-start)<.001)
    assert(Math.abs(parseFloat(bar.style.width)/100*time()-(end-start))<.001)
    return {job:row.dataset.job,start,end}
  })
  assert.equal(table.at(-1).job,'draft')
  assert.equal(table.at(-1).start,last)
  assert(table.every(x=>x.start<x.end&&x.start>=0&&x.end<=time()))
  assert.equal(table.reduce((sum,x)=>sum+x.end-x.start,0),cost)
  // Principal intervals (dispatch, direct reading, writing) must not overlap.
  const main=table.filter(x=>!workers.some(w=>x.job==='read-'+w.key))
  main.slice(1).forEach((x,i)=>assert(x.start>=main[i].end))
  for(const [index,worker] of workers.entries()){
    const dispatch=table.find(x=>x.job==='send-'+worker.key)
    const read=table.find(x=>x.job==='read-'+worker.key)
    assert.equal(dispatch.start,index)
    assert.equal(dispatch.end,index+1)
    assert.equal(dispatch.end,read.start)
    assert.equal(read.end-read.start,worker.dur)
  }
}

let plans=0,cases=0,schedules=0,screenings=0
try{
  assert.equal(all('section').length,6)
  assert.equal(all('[role=status]').length,4)
  assert(all('select').every(x=>x.getAttribute('aria-label')))
  assert(all('button').every(x=>x.type==='button'&&x.textContent.trim()))
  assert.equal(one('[data-announce=plan]').textContent,'')
  assert.equal(time(),7)
  assert.match(txt('[data-result]'),/缺乙/)
  assert.match(txt('[data-receipt="b"]'),/只收到/)
  press('fix-b')
  assert.equal(time(),13)
  assert.match(txt('.orc-repairs'),/第 7 分钟.*补读乙/)
  assert.match(txt('[data-result]'),/晚了 6 分钟/)
  assert.match(txt('[data-receipt=b]'),/送达日/)
  assert.match(txt('[data-announce=plan]'),/13 分钟/)
  assert.equal(document.activeElement,one(byButton('plan-back')))
  const proto=document.defaultView.HTMLElement.prototype
  const rect=proto.getBoundingClientRect,scroll=proto.scrollIntoView
  const kept=[]
  try{
    proto.getBoundingClientRect=()=>({top:-290,bottom:-246})
    proto.scrollIntoView=function(options){kept.push([this,options.block])}
    press('plan-back')
    assert.equal(kept.length,1)
    assert.equal(kept[0][0],document.activeElement)
    assert.equal(kept[0][1],'center')
  }finally{
    proto.getBoundingClientRect=rect
    proto.scrollIntoView=scroll
  }
  assert.equal(time(),7)
  assert.equal(one('.orc-repairs'),null)
  assert(one(byButton('plan-back')).disabled)
  select('b','proof')
  assert.equal(document.activeElement,one(byField('b')))
  assert.equal(time(),8)
  assert(flag('valid'))
  const orderSelect=one(byField('dispatch'))
  orderSelect.focus()
  for(const direction of ['ba','ab','ba']){
    select('dispatch',direction)
    assert.equal(document.activeElement,orderSelect)
    assert.equal(one(byField('dispatch')),orderSelect)
    planCheck('proof','proof','both',direction)
    const earlier=direction==='ba'
    assert.equal(time(),earlier?7:8)
    assert.equal(flag('late'),!earlier)
    const prior=txt('[data-previous-plan]')
    assert.match(prior,earlier?/先甲后乙.*第 8 分钟.*晚了 1 分钟/s:/先乙后甲.*第 7 分钟.*按时交稿/s)
    assert.match(prior,/总工时 11 分钟.*另开 2 个窗口/)
    const diff=txt('[data-plan-delta]')
    assert.match(diff,earlier?/乙从第 7 分钟改在第 6 分钟.*等了 4 分钟.*用时少 1 分钟/:/乙从第 6 分钟改在第 7 分钟.*等了 5 分钟.*用时多 1 分钟/)
    assert.match(diff,/总工时不变，窗口不变/)
    assert.match(txt('[data-announce=plan]'),earlier?/先乙后甲.*上次第 8 分钟.*本次第 7 分钟.*按时交稿/:/先甲后乙.*上次第 7 分钟.*本次第 8 分钟.*晚了 1 分钟/)
  }
  select('dispatch','invalid')
  assert.equal(orderSelect.value,'ba')
  assert.equal(time(),7)
  select('a','self')
  assert.equal(time(),7)
  assert(!one(byField('dispatch')))
  assert.match(txt('[data-plan-delta]'),/用时不变，总工时少 1 分钟，窗口少 1 个/)
  press('plan-back')
  assert.equal(one(byField('dispatch')).value,'ba')
  assert.equal(time(),7)
  press('plan-back')
  assert.equal(one(byField('dispatch')).value,'ab')
  assert.equal(time(),8)
  select('a','self')
  assert(!flag('late'))
  assert.match(txt('.orc-draft'),/连续承诺/)
  select('scope','research')
  select('b','off')
  assert.equal(time(),4)
  assert(flag('valid'))
  assert.match(txt('.orc-draft'),/不需要乙/)
  select('scope','both')
  assert(!flag('valid'))
  select('a','off')
  assert.equal(time(),1)
  assert.match(txt('[data-result]'),/甲、乙/)
  press('fix-b')
  assert.equal(time(),7)
  assert.match(txt('[data-result]'),/缺甲/)
  press('fix-a')
  assert.equal(time(),11)
  assert.equal(all('[data-job^="revise-"]').length,2)
  press('plan-back')
  assert.equal(time(),7)
  assert(one('[data-receipt=b] a')&&!one('[data-receipt=a] a'))
  select('a','proof')
  assert(!one('[data-job^="reread-"]'))
  assert.match(txt('[data-result]'),/缺乙/)
  select('a','bad')
  assert.equal(one(byField('a')).value,'proof')
  const roles=['self','proof','short','off']
  for(const scope of ['both','research'])for(const a of roles)for(const b of roles){
    press('plan-reset')
    select('scope',scope)
    select('a',a)
    select('b',b)
    planCheck(a,b,scope)
    plans++
    if(one(byField('dispatch'))){
      select('dispatch','ba')
      planCheck(a,b,scope,'ba')
      plans++
    }
  }
  // The two short receipts return one minute earlier when B goes first.
  // Both repairs then replay at the new time, in the recorded repair order.
  press('plan-reset')
  select('a','short')
  press('fix-b')
  press('fix-a')
  assert.equal(time(),17)
  select('dispatch','ba')
  assert.equal(time(),16)
  assert.match(txt('.orc-repairs'),/第 6 分钟.*补读乙、甲/)
  assert.equal(txt('[data-job="reread-b"] span:last-child'),'6–11 分')
  assert.equal(txt('[data-job="reread-a"] span:last-child'),'12–15 分')
  assert.match(txt('[data-previous-plan]'),/补读乙、甲.*第 17 分钟.*总工时 19 分钟/s)
  assert.match(txt('[data-time]'),/总工时 19 分钟/)
  press('plan-back')
  assert.equal(time(),17)
  assert.equal(one(byField('dispatch')).value,'ab')
  press('plan-reset')
  assert(!one('[data-previous-plan]'))
  select('b','proof')
  select('dispatch','ba')
  select('scope','trace')
  assert.equal(time(),11)
  assert(!one(byField('dispatch')))
  assert.match(txt('[data-plan-delta]'),/任务书已换/)
  assert.doesNotMatch(txt('[data-plan-delta]'),/用时多/)
  press('plan-back')
  assert.equal(one(byField('dispatch')).value,'ba')
  assert.equal(time(),7)
  // An archived reference is the only input to the second lookup. Even
  // assigning both people in advance cannot remove this dependency.
  const traceTime=(key,full)=>({off:0,short:full,self:full,proof:full+1})[key]
  for(const a of roles)for(const b of roles){
    press('plan-reset')
    select('scope','trace')
    select('a',a)
    select('b',b)
    assert(!one(byField('dispatch')))
    const haveURL=['self','proof'].includes(b)
    const haveBoth=haveURL&&['self','proof'].includes(a)
    const first=1+traceTime(b,5)+(haveURL?traceTime(a,3):0)
    assert.equal(time(),first)
    assert.equal(flag('valid'),haveBoth)
    assert.equal(Boolean(one('[data-job="read-a"]')),haveURL&&a!=='off')
    assert.equal(Boolean(one(byButton('fix-a'))),haveURL&&!haveBoth)
    assert.equal(Boolean(one('[data-receipt=b] a[href="#source/Anth-22/s3-3"]')),haveURL)
    assert.match(txt('.orc-leaf .orc-source'),/乙/)
    if(!haveURL){
      assert(!one('[data-job="send-a"]'))
      assert.match(txt('[data-receipt=a]'),/暂时找不到甲/)
      press('fix-b')
      assert.match(txt('[data-receipt=a]'),/拿到了引文/)
      assert.match(txt('[data-receipt=b] a[href="#source/Anth-22/s3-3"]'),/第 3 项/)
      assert.equal(time(),first+6)
      assert(one(byButton('fix-a')))
    }
    if(!haveBoth){
      press('fix-a')
      assert.equal(time(),first+(haveURL?0:6)+4)
    }
    assert(flag('valid')&&flag('late'))
    assert.match(txt('.orc-draft'),/先读乙再读甲/)
    plans++
  }
  select('a','self')
  select('b','self')
  assert.equal(time(),9)
  assert.equal(txt('[data-job="read-a"] span:last-child'),'5–8 分')
  select('a','proof')
  select('b','proof')
  assert.equal(time(),11)
  assert.equal(txt('[data-job="send-a"] span:last-child'),'6–7 分')
  press('plan-reset')
  assert.deepEqual(all('.orc-leaf').map(x=>x.dataset.role),['proof','short'])
  assert(one(byButton('plan-back')).disabled)
  assert.equal(one(byField('dispatch')).value,'ab')

  assert.doesNotMatch(txt('#flow-promise'),/周六前能到/)
  assert.match(txt('#flow-promise'),/「最晚周六能到」，周五到和周六到都符合/)
  for(const request of ['order','together'])for(const evidence of ['verdict','date','skip'])for(const deadline of [4,5,6]){
    press('case-reset')
    assert.equal(all('.orc-event').length,1)
    assert.match(txt('.orc-event'),/最晚周六能到/)
    assert(!one(byButton('day-6')))
    press(request)
    const spoken=()=>txt('[data-announce=case]')
    assert.equal(spoken().includes('物流退回，请求里没有运单号'),request==='together')
    assert.match(spoken(),/订单返回，已出库.*运单 27.*下一步由谁判断/)
    assert.equal(/请求里没有运单号/.test(txt('.orc-history')),request==='together')
    assert.equal(all('.orc-history .orc-tool').length,request==='together'?2:1)
    assert(txt('.orc-history').includes('运单 27'))
    press(evidence)
    if(evidence==='verdict')assert.match(txt('.orc-history .orc-model'),/最晚周六能到吗/)
    assert(!ready())
    assert(!one('.orc-quote'))
    assert(!txt('.orc-history').includes('预计周五'))
    press('day-'+deadline)
    assert.match(spoken(),/客户补充，/)
    if(evidence!=='skip')assert.match(spoken(),/客户补充，.*物流回件，/)
    assert.doesNotMatch(txt('[data-announce=case]'),/。。/)
    const good=evidence==='date'||(deadline===6&&evidence==='verdict')
    assert.equal(ready(),good)
    assert.equal(Boolean(one(byButton('retry'))),!good)
    if(!good){
      assert.match(txt('.orc-eval'),evidence==='skip'?/没有.*预计送达日/:/无法证明/)
      press('retry')
      assert(ready())
      assert.match(txt('.orc-eval'),/只补查物流/)
      assert.equal(all('.orc-tool').filter(x=>x.textContent.includes('订单返回')).length,1)
      assert.match(txt('.orc-history'),/补查物流.*预计周五/)
    }
    assert.match(txt('.orc-quote'),/订单未改动/)
    assert.equal(txt('.orc-quote').includes('要我先查自取'),deadline===4)
    if(deadline===5)assert.match(txt('.orc-eval'),/刚好压线/)
    if(evidence==='verdict'&&deadline===6)assert.doesNotMatch(txt('.orc-history'),/预计周五/)
    if(!good){
      press('case-back')
      assert(!ready())
      assert(!txt('.orc-history').includes('补查物流'))
    }
    press('case-back')
    assert(!one('.orc-quote'))
    assert(one(byButton('day-4')))
    press('case-back')
    assert.match(spoken(),/^已撤回一步。/)
    assert.equal(spoken().includes('物流退回，请求里没有运单号'),request==='together')
    assert.match(spoken(),/订单返回，已出库/)
    cases++
  }
  press('case-reset')
  assert(one(byButton('case-back')).disabled)
  assert.equal(time(),7)
  inspect()

  press('choose-unknown')
  assert(one(byButton('ask-bounds')))
  press('ask-bounds')
  assert.equal(one(byField('ask')).value,'bounds')
  assert(!one('.orc-feedback'))
  assert.match(txt('[data-board=show] .orc-diff'),/时长.*证据还不足/)
  assert.equal(all('.orc-shift').length,2)
  press('choose-short')
  assert.match(txt('.orc-feedback'),/差 5 分钟/)
  assert.equal(txt('.orc-common span:last-child'),'15 分钟')
  press('switch-show')
  assert.equal(one(byField('format')).value,'apart')
  assert(!one('.orc-feedback')&&!one('.orc-common'))
  press('choose-joint')
  assert.match(txt('.orc-feedback'),/多|限制/)
  press('try-show')
  assert.equal(all('[aria-pressed=true]').length,0)
  assert.match(txt('[data-board=show] .orc-diff'),/需改判/)
  press('choose-local')
  assert.equal(one('.orc-feedback').dataset.correct,'true')
  for(const format of ['live','apart'])for(const ask of ['minutes','bounds'])for(const n of [10,15,16,20,31]){
    select('format',format)
    select('ask',ask)
    select('length',String(n))
    const answer=n===31?'short':format==='apart'?'local':ask==='minutes'?'unknown':n<=15?'joint':'short'
    let right=0
    for(const alternative of ['joint','local','short','unknown']){
      press('choose-'+alternative)
      const valid=one('.orc-feedback').dataset.correct==='true'
      assert.equal(valid,answer===alternative,[format,ask,n,alternative].join(' '))
      const explanation=txt('.orc-feedback')
      const first=txt('.orc-feedback b')
      const announcement=txt('[data-announce=show]')
      assert.equal(announcement,explanation.replace('补问两地的完整空档','').replace(first+' ',first).trim())
      if(valid)assert.match(first,/判断有依据/)
      if(n===31){
        // Neither format can fit even locally. Incomplete timing metadata
        // cannot make the negative conclusion any less certain.
        assert.match(explanation,/各有连续 30 分钟.*31 分钟.*每地都差 1 分钟/)
        assert.doesNotMatch(explanation,/同时在线|共同空档|先要|需要.*起止|不保证|额外限制/)
        if(alternative==='joint')assert.match(first,/统一约时.*延长不了/)
        if(alternative==='local')assert.match(first,/分开排.*延长不了/)
        if(alternative==='unknown')assert.match(first,/只看每地时长/)
      }else if(format==='apart'){
        assert.match(explanation,/允许分开录.*各自能录够/)
        assert.doesNotMatch(explanation,/共同空档|同时在线|先要.*起止/)
        if(alternative==='joint')assert.match(first,/没要求的限制/)
      }else{
        if(alternative==='local')assert.match(first,/同时在线/)
        if(ask==='minutes'){
          assert.match(explanation,/完全重合.*完全错开.*起止时刻/)
          if(alternative==='short')assert.match(first,/不能排除/)
          if(alternative==='joint')assert.match(first,/还不知道/)
        }else{
          assert.match(explanation,/13:15.*13:30.*15 分钟共同空档/)
          if(alternative==='unknown')assert.match(first,/起止时间已经齐了/)
          if(!valid&&alternative==='joint')assert.match(first,/撑不完整场直播/)
          if(!valid&&alternative==='short')assert.match(first,/共同空档已经够长/)
        }
      }
      assert.equal(all('[aria-pressed=true]').length,1)
      assert.equal(document.activeElement,one(byButton('choose-'+alternative)))
      assert.equal(Boolean(one('.orc-common')),ask==='bounds'&&format==='live')
      if(ask==='minutes')assert.doesNotMatch(txt('.orc-feedback'),/13:/)
      if(format==='live'&&ask==='bounds'){
        if(n===15)assert.match(txt('.orc-feedback'),/刚好够/)
        if(n===16)assert.match(txt('.orc-feedback'),/差 1 分钟/)
      }
      if(valid)right++
      schedules++
    }
    assert.equal(right,1)
  }
  press('show-reset')
  assert(!one('.orc-feedback')&&!one('[data-board=show] .orc-diff'))
  assert.equal(one(byField('length')).value,'20')
  assert.equal(one(byField('format')).value,'live')

  // Preserve the native picker's identity even across a reordered dependency.
  for(const [field,values] of Object.entries({scope:['research','trace','both'],a:['off','proof'],b:['short','proof'],length:['16','20'],ask:['bounds','minutes'],format:['apart','live']})){
    const control=one(byField(field))
    control.focus()
    for(const value of values){
      select(field,value)
      assert.equal(control,one(byField(field)))
      assert.equal(document.activeElement,control)
      assert.equal(control.value,value)
    }
  }

  // Table 10 on p. 28, ordered by price. Exclude the unaligned
  // DeepSeek-only row and the separate raw reverse run (pp. 27, 50–51).
  const bill=()=>txt('.orc-total')
  const toggleRole=field=>click('[data-seat="'+field+'"]')
  const cap=one('[data-orc-limit=budget]'),floor=one('[data-orc-limit=floor]')
  const adjust=(el,n)=>{
    el.focus()
    change(el,String(n))
    assert.equal(document.activeElement,el)
    assert.equal(el.value,String(n))
  }
  const trials=()=>all('[data-trial]').map(n=>+n.dataset.trial)
  const candidates=()=>all('[data-trial][data-eligible=true]').map(n=>+n.dataset.trial)
  const readings=[
    [0,'M4 Medium → DS Flash',297,681],
    [2,'M4 High → DS Flash',363,688],
    [1,'M4 Medium → M3.1-Flash',473,676],
    [3,'M4 High → M3.1-Flash',573,689],
    [4,'M4 High → M4 Medium',1287,700]
  ]
  press('plan-reset')
  const untouched=txt('[data-board=plan]')
  const cost=one('#flow-cost').cloneNode(true)
  for(const el of cost.querySelectorAll('details:not([open])'))el.remove()
  assert.doesNotMatch(cost.textContent,/0\.688|0\.689|0\.676|3\.63 元|0\.687/)
  assert.match(cost.textContent,/练习设定.*111 项任务的均分点估计.*分差不足以证明/s)
  assert.deepEqual(all('.orc-source-table tbody td').map(c=>c.textContent),['2.97 元Q 0.681','4.73 元Q 0.676','3.63 元Q 0.688','5.73 元Q 0.689'])
  const original=one('.orc-original img')
  assert.equal(original.getAttribute('src'),'local-figures/mm-t10.png')
  const png=readFileSync(path.resolve(__dirname,'../../site',original.getAttribute('src')))
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[original.width,original.height])
  const source=txt('[data-cost-source=table]')
  assert.match(source,/全 DeepSeek.*2\.28 元.*0\.658.*没有按相同流程重跑 BrowseComp/s)
  assert.match(source,/444 轮.*434 至 442 轮.*模拟用户和评分器/s)
  assert.match(source,/5、0\.30、20 元.*2、0\.04、8 元.*1、0\.10、4 元.*MPlan/s)
  assert.match(txt('[data-cost-source=reversed]'),/图 22 后文.*六行里没有它.*94%.*原始结果.*独立的 M4 裁判端点/s)
  const log=()=>txt('.orc-ledger')
  const startBill=bill()
  assert.match(startBill,/2\.97 元.*0\.681.*297 元.*还差 0\.004/s)
  assert.deepEqual(trials(),[0,4])
  assert.deepEqual(candidates(),[])
  assert.doesNotMatch(log(),/多花/)
  toggleRole('lead')
  assert.match(bill(),/3\.63 元.*0\.688.*列入复测.*余 37 元.*执行者保持 DS Flash.*每项多花 0\.66.*升 0\.007/s)
  assert.deepEqual(candidates(),[2])
  toggleRole('work')
  assert.match(bill(),/5\.73 元.*0\.689.*超支 173 元.*协调者保持 M4 High.*每项多花 2\.10.*升 0\.001.*不能判优/s)
  assert.match(txt('[data-high-pair]'),/两款 Flash.*两组 Q 都到线.*只有 DS Flash 入选.*还缺 173 元/)
  assert.match(log(),/M4 Medium还没试.*M4 High每项多花 2\.10 元，Q 升 0\.001/)
  toggleRole('lead')
  assert.match(bill(),/4\.73 元.*0\.676.*超支 73 元.*还差 0\.009.*少花 1\.00.*降 0\.013/s)
  assert.match(log(),/M4 Medium每项多花 1\.76 元，Q 降 0\.005.*M4 High每项多花 2\.10 元，Q 升 0\.001/)
  const bothRows=log()
  toggleRole('work')
  assert.match(bill(),/少花 1\.76.*升 0\.005/)
  toggleRole('work')
  assert.match(bill(),/每项多花 1\.76.*降 0\.005/)
  toggleRole('lead')
  assert.match(bill(),/每项多花 1\.00.*升 0\.013/)
  toggleRole('work')
  assert.match(bill(),/少花 2\.10.*降 0\.001.*不能判优/)
  toggleRole('lead')
  assert.match(bill(),/少花 0\.66.*降 0\.007/)
  toggleRole('work')
  assert.equal(log(),bothRows)
  toggleRole('lead')
  const pinnedBill=bill()
  press('cost-pin')
  assert.match(txt('[data-announce=cost]'),/已留存.*573 元.*超支 173 元/s)
  press('cost-pin')
  assert.match(txt('[data-announce=cost]'),/已留存相同/)
  adjust(cap,600)
  assert.match(bill(),/余 27 元.*留存.*原按 400 元、Q ≥ 0\.685，超支 173 元。改用现条件，列入复测，余 27 元/s)
  assert.deepEqual(candidates(),[2,3])
  adjust(floor,695)
  assert.deepEqual(candidates(),[])
  assert.match(txt('.orc-shortlist'),/已核对的 5 组都未入选.*1287 元，还差 687 元/)
  assert.match(bill(),/原按 400 元、Q ≥ 0\.685，超支 173 元。改用现条件，Q 还差 0\.006/)
  toggleRole('lead')
  toggleRole('work')
  assert.match(bill(),/留存.*两席都换了.*少花 2\.76 元.*降 0\.008/s)
  assert.match(txt('[data-trial="3"]'),/留存.*573 元.*Q 还差 0\.006/s)
  press('cost-back')
  press('cost-back')
  press('cost-back')
  assert.deepEqual(candidates(),[2,3])
  assert.equal(floor.value,'685')
  assert.match(bill(),/原按 400 元.*余 27 元/s)
  press('cost-back')
  assert.equal(cap.value,'400')
  assert.match(bill(),/留存.*超支 173 元/s)
  press('cost-back')
  assert.equal(bill(),pinnedBill)
  press('cost-fit')
  assert.equal(cap.value,'573')
  assert.match(bill(),/刚好用完预算/)
  adjust(cap,572)
  assert.match(bill(),/超支 1 元/)
  press('cost-back')
  assert.equal(cap.value,'573')
  adjust(floor,670)
  assert.deepEqual(candidates(),[0,2,1,3])
  assert.equal(txt('[data-board=plan]'),untouched)
  const preserved=txt('.orc-budget')
  select('dispatch','ba')
  press('order')
  press('choose-unknown')
  assert.equal(txt('.orc-budget'),preserved)
  press('case-reset')
  press('show-reset')
  press('plan-reset')
  assert.equal(txt('.orc-budget'),preserved)
  // Every budget boundary ±1 yuan. In particular, the two High-coordinator
  // readings always land on the same side of every offered quality floor.
  assert.deepEqual([...floor.options].map(x=>+x.value),[670,685,695])
  for(const q of [670,685,695]){
    assert.equal(688>=q,689>=q)
    adjust(floor,q)
    for(const amount of [200,...readings.flatMap(r=>[r[2]-1,r[2],r[2]+1]),1300]){
      adjust(cap,amount)
      assert.equal(txt('[data-cap-label]'),amount+' 元')
      assert.equal(cap.getAttribute('aria-valuetext'),amount+' 元')
      assert(Math.abs(parseFloat(one('.orc-trials').style.getPropertyValue('--orc-cut'))*13-amount)<.00001)
      assert.deepEqual(trials(),readings.map(r=>r[0]))
      const shortlist=readings.filter(r=>r[2]<=amount&&r[3]>=q)
      assert.deepEqual(candidates(),shortlist.map(r=>r[0]))
      assert.equal(+one('[data-cost-count]').dataset.costCount,shortlist.length)
      const high=txt('[data-high-pair]')
      assert(txt('[data-announce=cost]').includes(high))
      if(q===695)assert.match(high,/两组 Q 都未到线.*只追加预算也无法入选/)
      else if(amount<363)assert(high.includes('DS Flash 也还差 '+(363-amount)+' 元'))
      else if(amount<573)assert(high.includes('只有 DS Flash 入选，另一组还缺 '+(573-amount)+' 元'))
      else assert.match(high,/两组都可复测.*210 元.*0\.001.*同一批新任务/)
      if(!shortlist.length){
        const cheapest=readings.find(r=>r[3]>=q)
        assert(txt('.orc-shortlist').includes('还差 '+(cheapest[2]-amount)+' 元'))
      }
      for(const [id,name,price,mean] of readings){
        const row=one('[data-trial="'+id+'"]')
        assert(row.textContent.includes(name))
        assert(row.textContent.includes(price+' 元 · Q '+(mean/1000).toFixed(3)))
        assert(Math.abs(parseFloat(row.querySelector('i').style.width)*13-price)<.00001)
        const result=row.lastElementChild.textContent
        assert.equal(result.includes('超支'),price>amount)
        assert.equal(result.includes('还差'),mean<q)
        assert.equal(result.includes('列入复测'),price<=amount&&mean>=q)
        assert.equal(result.includes('刚好用完'),price===amount&&mean>=q)
        if(price>amount)assert(result.includes('超支 '+(price-amount)+' 元'))
        if(mean<q)assert(result.includes('Q 还差 '+((q-mean)/1000).toFixed(3)))
        screenings++
      }
    }
  }
  press('cost-reset')
  assert.equal(all('[data-seat]:checked').length,0)
  assert.doesNotMatch(log(),/多花/)
  assert.equal(bill(),startBill)
  assert.deepEqual(trials(),[0,4])
  assert(one(byButton('cost-back')).disabled)
  assert.equal(cap.value,'400')
  assert.equal(floor.value,'685')
  change(floor,'invalid')
  assert.equal(floor.value,'685')
  // Transient thumb movements do not overwrite the previous committed value.
  for(const amount of [452,602,699]){
    cap.value=String(amount)
    cap.dispatchEvent(new document.defaultView.Event('input',{bubbles:true}))
    assert.equal(txt('[data-cap-label]'),amount+' 元')
    assert(one(byButton('cost-back')).disabled)
  }
  cap.dispatchEvent(new document.defaultView.Event('change',{bubbles:true}))
  assert(!one(byButton('cost-back')).disabled)
  press('cost-back')
  assert.equal(cap.value,'400')
  assert.equal(document.activeElement,one('[data-seat=lead]'))
  assert.equal(bill(),startBill)
  assert.equal(txt('[data-board=plan]'),untouched)
  inspect()

  // Check source anchors against the local reading copy, not the network.
  select('b','proof')
  select('scope','trace')
  const docs=Object.create(null)
  const read=file=>readFileSync(path.resolve(__dirname,'../../site',file),'utf8')
  for(const a of all('a')){
    assert.doesNotMatch(a.textContent,/第\s*\d+.*行/)
    const [type,key,sub,section]=a.getAttribute('href').slice(1).split('/')
    assert(type==='source'||type==='learn')
    if(type==='source'&&key==='MiniMax'&&sub==='pair'){
      assert.match(read('minimax.js'),/id="pair"/)
      continue
    }
    const id=type==='source'?key:key+'-'+sub
    const part=type==='source'?sub:section
    if(!docs[id])vm.runInNewContext(read('library/'+id+'.js'),{window:{STUDY:docs}})
    assert(docs[id].parts.some(row=>row.id===part||row.html.includes('id="'+part+'"')),a.href)
  }
  // A valid hash is insufficient. Check the particular paragraph or table
  // below the destination heading, excluding adjacent subsections.
  function evidenceAt(selector,anchor,label){
    const a=one(selector)
    assert(a,selector)
    assert.equal(a.getAttribute('href'),'#source/Anth-22/'+anchor)
    assert.match(a.textContent,label)
    const section=document.createElement('div')
    const html=docs['Anth-22'].parts.find(row=>row.html.includes('id="'+anchor+'"')).html
    const start=html.indexOf('<h3 id="'+anchor+'">')
    assert(start>=0)
    const end=html.indexOf('<h3 ',start+1)
    section.innerHTML=html.slice(start,end===-1?undefined:end)
    return section
  }
  const research=evidenceAt('[data-receipt=b] a:last-child','s3-3',/乙引用的研究系统.*第 3 项/)
  const cited=research.querySelector('tbody tr:nth-child(3)')
  assert.equal(cited.cells[0].textContent,'3')
  assert.match(cited.textContent,/multi-agent research system/i)
  assert.equal(cited.querySelector('a.outbound').getAttribute('href'),
    'https://www.anthropic.com/engineering/multi-agent-research-system')
  assert(cited.querySelector('a[href="#source/Anth-02"]'))
  const fold=evidenceAt('#flow-promise a[href$="/s2-4"]','s2-4',/折叠步骤/)
  assert.match(fold.textContent,/阶段 0.*端到端 Eval.*阶段 1.*合并高频耦合子代理.*阶段 2.*子代理作为工具.*阶段 3.*逐个折叠.*任务发生翻转/s)
  const shipping=evidenceAt('#flow-promise a[href$="/s3-1"]','s3-1',/物流回归案例/)
  const evidenceRows=[...shipping.querySelectorAll('tbody tr')]
  const runtime=evidenceRows.find(row=>row.textContent.includes('L66'))
  const regression=evidenceRows.find(row=>row.textContent.includes('L138')&&row.textContent.includes('L140'))
  assert(runtime&&regression&&runtime!==regression)
  assert.match(runtime.textContent,/一位客户.*多 Agent.*单循环.*两倍/)
  assert.match(regression.textContent,/同一流程试了两次.*一次.*查完订单.*漏问配送专员送达日期.*无法用来估计上线后的漏查率/)
  assert.equal(all('[data-pair]').length,3)
  assert.match(txt('[data-pair="0"]'),/1\.00×.*0\.700/)
  assert.match(txt('[data-pair="1"]'),/0\.28×.*0\.688/)
  assert.match(txt('[data-pair="2"]'),/1\.08×.*0\.654.*图 22 后文/s)
  assert.doesNotMatch(host.innerHTML,/onclick=|<iframe|<script|NaN|\bundefined\b/)
  console.log('0-1 · '+plans+' plans, '+screenings+' budget decisions, '+cases+' conversations, '+schedules+' studio decisions and '+all('a').length+' citation links verified.')
}finally{
  close()
}
