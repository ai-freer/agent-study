'use strict'
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const {host,document,window,one,all,click,change,inspect,assert,close}=require('./harness.cjs')('Anth-06')
const B=k=>`[data-at="${k}"]`
const I=k=>`[data-at-input="${k}"]`
const run=(...steps)=>steps.forEach(k=>click(B(k)))
const edit=(k,value)=>change(I(k),value)
const copy=s=>one(s).textContent.replace(/\s+/g,' ').trim()
const value=s=>+s.replaceAll(',','')
const json=sel=>JSON.parse(copy(sel+' .at-json code'))
const fromFold=k=>json(`[data-at-fold="${k}"]`)
const live=()=>copy('[data-at-live]')
const blocked=()=>!!one('.at-stop')
const current=()=>+one('[data-at-step]').dataset.atStep
const bill=()=>all('.at-bill b').map(b=>value(b.textContent))
const marks=()=>all('.at-cue[aria-pressed=true]').map(b=>b.dataset.at.slice(-1))
const attempts=()=>all('.at-route-cap span').map(span=>+span.textContent.match(/\d+/)[0])
const call=k=>`[data-at-fold="call-${k}"]`
const request=k=>json(call('toolu_'+k))
const packet=()=>JSON.parse(fromFold('call-srvtoolu_q3').content.stdout)
const challenged=()=>+one('[data-at-conflicts]').dataset.atConflicts
const controls=()=>all('button').every(b=>b.type==='button'&&b.textContent.trim())
const ids=()=>all('section').map(o=>o.id)
const root=path.resolve(__dirname,'../..')
const read=filename=>fs.readFileSync(path.join(root,filename),'utf8')
const lib={}
for(const id of ['Anth-06','Anth-07','Anth-22','MiniMax','2-3']){
  vm.runInNewContext(read('site/library/'+id+'.js'),{window:{STUDY:lib}})
}
function referenceCheck(){
  assert.deepEqual(ids(),Array.from(window.studyFeatures['Anth-06'].menu,m=>m[0]))
  assert.equal(host.querySelectorAll('h2').length,ids().length)
  assert.equal(one('[data-at-live]').getAttribute('role'),'status')
  assert(controls())
  assert(all('input,select').every(n=>n.labels?.length))
  for(const a of all('a[href]')){
    const [kind,id,k,j]=a.hash.slice(1).split('/')
    assert(['source','learn'].includes(kind),a.href)
    const key=kind==='learn'?id+'-'+k:id
    const target=kind==='learn'?j:k
    assert(lib[key]?.parts.some(x=>x.id===target)||(id==='Anth-06'&&ids().includes(target)),a.href)
  }
  const media=all('[data-exhibit]').map(b=>lib['Anth-06'].media[b.dataset.exhibit].file).sort()
  assert.deepEqual(media,['06-01.jpeg','06-02.webp','06-03.webp'])
  for(const f of media){
    const source=fs.readFileSync(path.join(root,'raw/anthropic/assets',f))
    assert(source.length>0,f)
    assert(source.equals(fs.readFileSync(path.join(root,'site/local-media/Anth-06',f))),f)
  }
  assert.doesNotMatch(read('site/features/Anth-06.js'),/fetch\(|XMLHttpRequest|localStorage|setInterval/)
}
referenceCheck()

// The outer viewport is in CSS pixels. Only the wires may stretch. Markers
// must line up with their actual wire endpoints on both axes.
function checkMarkers(svg){
  assert(!svg.hasAttribute('viewBox'))
  const stretch=svg.querySelector('svg[preserveAspectRatio="none"]')
  assert(stretch)
  assert(!stretch.querySelector('circle,.at-direction,.at-paused'))
  return [...svg.querySelectorAll('circle')]
}
function position(node,xName,yName,w,h){
  return [xName,yName].map((attr,i)=>{
    const coord=node.getAttribute(attr)
    assert(coord.endsWith('%'))
    return Math.round(parseFloat(coord)*(i?h:w)/100)
  })
}
function checkRoutes(n){
  for(const [i,svg] of all('.at-route>svg').entries()){
    const dots=checkMarkers(svg)
    assert.equal(svg.querySelectorAll('.at-rail').length,4)
    const arrow=svg.querySelector('.at-direction')
    const coord=dot=>position(dot,'cx','cy',400,36)
    if(n===9&&!i){
      assert.equal(dots.length,1)
      assert.deepEqual(coord(dots[0]),[350,18])
      assert(!arrow)
      continue
    }
    const waiting=[0,2,4,5,7].includes(n)
    const end=n===9?[350,28]:[waiting?50:i?250:350,18]
    assert.equal(dots.length,2)
    assert.deepEqual(coord(dots[0]),n===9?[250,8]:[waiting?(i?250:350):50,18])
    assert.deepEqual(coord(dots[1]),[150,end[1]])
    assert.deepEqual(position(arrow.parentElement,'x','y',400,36),end)
    assert.equal(arrow.getAttribute('d'),waiting?'M0 0l10 -5v10Z':'M0 0l-10 -5v10Z')
    assert.equal(arrow.parentElement.getAttribute('overflow'),'visible')
    assert.equal(svg.querySelector('.at-route-line').getAttribute('d').split('H').pop(),String(end[0]))
  }
}
// Recoverability depends on actual names and descriptions, not a selected
// solution index. Audit the diagram, opening cost and discovery cost separately.
function checkDirectory(){
  const entries=all('.at-tool-row').map(n=>({
    name:n.querySelector('code').textContent,
    count:+n.querySelector('b').textContent,
    status:n.querySelector('span').textContent.split(' · ')[1]
  }))
  const catalog=entries.filter(t=>t.name!=='find_tools')
  const fee=entries.find(t=>t.name==='find_tools')?.count||0
  const sum=items=>items.reduce((a,t)=>a+t.count,0)
  const opening=catalog.filter(t=>t.status==='常驻'),found=catalog.filter(t=>t.status==='补入')
  const missing=catalog.slice(0,3).some(t=>t.status==='未展开')
  assert.equal(fee>0,opening.length<catalog.length)
  assert.equal(catalog.length,one(B('library-0')).getAttribute('aria-pressed')==='true'?12:3)
  assert.equal(all('.at-cabinet g').length,catalog.length)
  assert.deepEqual(all('.at-key strong').map(o=>+o.textContent),[opening.length,found.length,catalog.length-opening.length-found.length])
  const dots=checkMarkers(one('.at-cabinet>svg'))
  assert.equal(dots.length,3)
  assert.equal(all('.at-cabinet .at-wire').length,catalog.length)
  dots.forEach((dot,i)=>{
    const wires=all('.at-wire.'+dot.getAttribute('class'))
    assert.equal(wires.length,+all('.at-key strong')[i].textContent)
    assert.equal(+dot.getAttribute('r'),wires.length?5:2)
    const xy=position(dot,'cx','cy',180,144)
    assert.deepEqual(xy,[169,24+48*i])
    assert(wires.every(p=>p.getAttribute('d').endsWith(' '+xy.join(' '))))
  })
  assert.deepEqual(bill(),[sum(catalog),sum(opening)+fee,sum(opening)+sum(found)+fee])
  assert.equal(blocked(),missing)
  assert.equal(one('[data-at-discovery]').dataset.atDiscovery,missing?'blocked':'ready')
  assert.equal(JSON.stringify(fromFold('definitions')).length,catalog[2].count)
  assert.equal(!!one(B('forward')),!missing)
  if(missing){
    assert.match(copy('.at-tally'),/不能报节省/)
    assert.match(copy('#tools-return>p'),/还缺明细工具/)
    assert.doesNotMatch(copy('#tools-return'),/目录找齐了|都已就绪|沿箭头/)
    assert.match(copy('#tools-return figcaption'),/0 次只指本轮业务请求/)
    assert.match(copy('.at-stop'),/本轮差旅任务未启动.*业务请求 0 次/)
    assert(!one('.at-ledger,.at-output,.at-flow,[data-at-fold=protocol]'))
  }else{
    assert.match(copy('#tools-return>p'),/成员、额度和明细工具都已就绪/)
    assert.match(copy('#tools-return figcaption'),/沿箭头/)
    assert.doesNotMatch(copy('#tools-return'),/还缺明细工具|本轮差旅任务未启动|0 次只指本轮/)
  }
  return {fee,catalog}
}
assert.deepEqual(checkDirectory().catalog.filter(e=>e.status==='补入').map(t=>t.name),
  ['get_budget_by_level','get_expenses','search_expenses_policy'])
// A miss on first load and a miss after issuing a final report have the
// same precondition. Neither can display the previous caller or output.
edit('naming',1)
assert.equal(checkDirectory().catalog[2].status,'未展开')
assert(blocked())
assert.doesNotMatch(live(),/回放已重置/)
run('clearShelf','jump','forward','forward','scope-2')
assert.equal(current(),9)
assert.equal(packet().receipts.length,6)
edit('naming',1)
assert.equal(checkDirectory().catalog[2].status,'未展开')
assert.match(live(),/回放已重置/)
assert.doesNotMatch(copy('#tools-return'),/toolu_C|C2|林岚|陈夏/)
edit('naming',2)
assert.equal(checkDirectory().catalog[2].status,'补入')
assert.equal(current(),0)
assert.deepEqual(attempts(),[1,1])
assert(one(B('back')).disabled)
assert(!one('.at-output'))
run('jump','forward','forward')
assert.equal(current(),9)
assert(!packet().receipts)
run('clearShelf')
run('jump')
assert.equal(current(),5)
const chooser=one(I('naming'))
chooser.focus()
for(const [i,index] of [1,2,1].entries()){
  edit('naming',index)
  if(i===0)assert.match(live(),/目录变化/)
  assert.equal(document.activeElement,chooser)
  assert.equal(one(I('naming')),chooser)
  assert.equal(chooser.selectedIndex,index)
  assert.equal(blocked(),index===1)
}
assert.match(copy('.at-find'),/制度只能解释/)
assert(blocked())
assert(!one('.at-ledger'))
referenceCheck()
assert(!one('.at-output'))
const input=one(I('query'))
input.focus()
edit('query','  QUERY_7 ')
assert.equal(document.activeElement,input)
assert.equal(one(I('query')),input)
assert.equal(current(),0)
assert.equal(checkDirectory().catalog[2].status,'补入')
run('jump')
for(const who of ['A','B','C'])assert.equal(request(who).name,'query_7')
edit('query','<em>expense</em>')
assert(blocked())
assert(!one('.at-find em'))
assert.match(copy('.at-find'),/<em>expense<\/em>/)
edit('query','')
assert(blocked())
edit('query','expenses')
edit('naming',2)
assert(!blocked())
assert.match(copy('.at-find'),/搜索词收窄到 list expenses/)
assert.equal(checkDirectory().catalog[2].status,'补入')
edit('naming',1)
assert(blocked())
checkDirectory()
run('pinExpense')
assert.equal(document.activeElement,one(B('forward')))
assert.equal(current(),0)
assert(one(I('query')).disabled)
assert.equal(checkDirectory().catalog[2].status,'常驻')
run('clearShelf')
assert(!one(I('query')).disabled)
edit('query','get_expenses')
assert.equal(checkDirectory().catalog[3].status,'未展开')
run('clearShelf')
for(const small of [0,1]){
  run('library-'+small)
  for(let mask=0;mask<(small?8:16);mask++){
    for(let j=0;j<(small?3:4);j++)edit('pin-'+j,!!(mask&(1<<j)))
    const {fee}=checkDirectory(),[full,opening,last]=bill()
    assert(!blocked())
    if(small)assert.equal(last-full,fee)
    assert.equal((mask&7)===7,opening===last)
    if(!fee)assert.equal(last,full)
  }
}
run('clearShelf')
inspect()

// Step through both routes before the timeout branch. Model, script, client
// and business-call counts must not be conflated.
const baseSteps=[
  [0,[1,1]],[1,[1,1]],[2,[2,3]],[3,[3,3]],[4,[4,6]],[5,[6,6]],[8,[6,6]],[9,[6,6]]
]
function checkCalls(n,count,partial){
  const keys=['team','L1','L2','A','B','C','C_retry'].slice(0,count)
  const expected=keys.map(k=>'call-toolu_'+k)
  if(n===9)expected.push('call-srvtoolu_q3')
  assert.deepEqual(all('.at-call').map(row=>row.dataset.atFold),expected)
  assert(one('[data-at-fold=protocol]>summary').textContent.includes(count+' 笔'))
  for(const k of keys){
    const req=request(k),row=call('toolu_'+k)
    assert.equal(req.type,'tool_use')
    assert.equal(req.id,'toolu_'+k)
    assert.deepEqual(req.caller,{type:'code_execution_20250825',tool_id:'srvtoolu_q3'})
    assert(copy(row+'>summary').includes(req.id))
    const member=k==='team',budget=k==='L1'||k==='L2'
    const timeout=k==='C'&&(n===6||count===7||partial)
    assert.equal(req.name,member?'get_team_members':budget?'get_budget_by_level':'get_expenses')
    assert.deepEqual(req.input,member?{department:'engineering'}:budget?{level:k}:{user_id:k[0],quarter:'Q3'})
    const arrived=timeout||n>=({team:1,L1:3,L2:3,A:5,B:5,C:8,C_retry:8})[k]
    const blocks=all(row+' .at-json code')
    assert.equal(blocks.length,arrived?2:1)
    if(!arrived){
      assert.match(copy(row+'>summary'),/待回/)
      assert.doesNotMatch(copy(row),/"tool_result"/)
      continue
    }
    const response=JSON.parse(blocks[1].textContent)
    assert.equal(response.type,'tool_result')
    assert.equal(response.tool_use_id,req.id)
    const result=JSON.parse(response.content)
    if(timeout){
      assert.deepEqual(result,{status:'timeout'})
      assert.match(copy(row+'>summary'),/超时/)
    }else{
      assert.match(copy(row+'>summary'),/已回/)
      if(member)assert.deepEqual(result.map(x=>x.id),['A','B','C'])
      else if(budget)assert.deepEqual(result,{travel_limit:k==='L1'?1000:1600})
      else assert.deepEqual(result.map(x=>[x.id,x.amount]),{
        A:[['A7',900],['A8',750]],B:[['B3',640],['B4',360]],C:[['C1',430],['C2',800]]
      }[k[0]])
    }
  }
}
const reached=(n,expected,partial=false)=>{
  assert.equal(current(),n)
  assert.deepEqual(attempts(),expected)
  checkRoutes(n)
  checkCalls(n,expected[1],partial)
  assert.equal(all('.at-progress [aria-current=step]').length,1)
  if(n!==9){
    assert.match(copy('.at-scripted'),/尚未读到业务结果/)
    assert.equal(!!one('.at-scripted .at-paused'),true)
    assert(!one('.at-output'))
  }
  if(n!==5&&n!==6&&n!==7)assert(!one(B('misfile')))
  inspect()
}
assert(one(B('back')).disabled)
one('[data-at-fold="protocol"]').open=true
for(const [n,c] of baseSteps){
  if(n)run('forward')
  reached(n,c)
  assert(one('[data-at-fold="protocol"]').open)
  if(n===1)assert.match(copy('.at-ledger'),/林岚 L2.*乔白 L1.*陈夏 L1/)
  if(n===3)assert.match(copy('.at-ledger'),/L1 1,000.*L2 1,600/)
  if(n===5){
    assert.equal(copy(B('misfile')),request('C').caller.tool_id)
    assert.equal(copy(B('forward')),request('C').id)
    assert.equal(all('.at-items span').length,4)
    assert.match(copy('.at-ordinary'),/4 张票据/)
  }
  if(n===8){
    assert.equal(all('.at-items span').length,6)
    assert.match(copy('.at-ledger'),/1,000 = 1,000 · 刚好用完/)
  }
}
assert.match(copy('.at-ordinary'),/6 张票据/)
assert.match(copy('.at-scripted'),/2 人汇总、0 张票据/)
assert.equal(fromFold('call-srvtoolu_q3').tool_use_id,'srvtoolu_q3')
const summary={exceeded:[{name:'林岚',spent:900+750,limit:1600},{name:'陈夏',spent:430+800,limit:1000}]}
assert.deepEqual(packet(),summary)
assert.deepEqual(fromFold('stdout'),summary)
assert.equal(one('[data-at-known]').dataset.atKnown,'false')
run('scope-1')
assert.deepEqual(packet().receipts.map(r=>r.id),['C1','C2'])
assert.deepEqual(packet().receipts.map(r=>r.owner),['陈夏','陈夏'])
assert.match(copy('[data-at-known]'),/C2.*800.*370/)
assert.equal(one('[data-at-known]').dataset.atKnown,'true')
run('scope-2')
assert.equal(packet().receipts.length,6)
assert.deepEqual(packet().exceeded,summary.exceeded)
const owners=packet().receipts.map(r=>r.owner)
assert.deepEqual(owners,['林岚','林岚','乔白','乔白','陈夏','陈夏'])
assert.deepEqual(packet().receipts.filter(r=>r.owner==='陈夏').map(r=>[r.id,r.amount]),[['C1',430],['C2',800]])
assert.deepEqual(attempts(),[6,6])
run('back','back')
reached(5,[6,6])
one(call('toolu_C')).open=true
run('misfile')
reached(5,[6,6])
assert.match(copy('[data-at-step]'),/核对失败.*srvtoolu_q3.*toolu_C/)
assert.equal(one(call('toolu_C')+'>summary').textContent,'陈夏明细 toolu_C 错号，待回')
assert.doesNotMatch(copy(call('toolu_C')),/C1|C2/)
run('timeout')
reached(6,[6,6])
assert.match(copy('[data-at-fold=protocol]'),/timeout/)
run('partial')
reached(9,[6,6],true)
assert.deepEqual(packet(),{exceeded:[summary.exceeded[0]],unchecked:['陈夏']})
for(const scope of [1,2,0]){
  run('scope-'+scope)
  assert.equal(one('[data-at-known]').dataset.atKnown,'false')
  assert.equal(packet().receipts?.length||0,scope===2?4:0)
  assert.deepEqual(packet().unchecked,['陈夏'])
}
run('back','forward')
reached(7,[7,7])
assert(one(call('toolu_C')).open)
one(call('toolu_C_retry')).open=true
assert.deepEqual(request('C').input,request('C_retry').input)
assert.equal(copy(B('forward')),'toolu_C_retry')
run('misfile')
reached(7,[7,7])
assert.match(copy(call('toolu_C_retry')+'>summary'),/错号，待回/)
run('forward')
reached(8,[7,7])
run('forward')
reached(9,[7,7])
assert(one(call('toolu_C')).open&&one(call('toolu_C_retry')).open)
assert.deepEqual(packet(),summary)
run('back','back','back')
reached(6,[6,6])
run('back')
reached(5,[6,6])
assert.doesNotMatch(copy('[data-at-fold=protocol]'),/timeout|toolu_C_retry|C1|C2/)
run('clearTrace')
one(B('jump')).focus()
run('jump')
assert.equal(document.activeElement,one(B('forward')))
run('back')
reached(4,[4,6])
run('clearTrace')
reached(0,[1,1])
assert(!one('.at-output'))
assert(one(B('back')).disabled)


// The definition grows independently of the candidate. The policy may also
// change independently of the example that supplied the candidate.
const draft=()=>fromFold('draft-json')
const before=draft()
assert.equal(before.reporter.id,'20481')
assert.equal(before.due_date,'Oct 8, 2025')
assert.equal(challenged(),4)
const sizeInDesk=()=>+copy('.at-example-list .at-cap span').match(/\d+/)[0]
for(let mask=0;mask<8;mask++){
  for(let i=0;i<3;i++){
    const picked=!!(mask&(1<<i))
    edit('example-'+i,picked)
    assert.equal(one(B('apply-'+i)).disabled,!picked)
  }
  assert.deepEqual(draft(),before)
  const samples=fromFold('sample-json')
  assert.equal(samples.input_examples?.length||0,mask.toString(2).replaceAll('0','').length)
  const dummy={name:'create_ticket'}
  assert.equal(sizeInDesk(),JSON.stringify({...dummy,...samples}).length-JSON.stringify(dummy).length)
}
for(const kind of [0,1,2]){
  run('case-'+kind)
  for(const pattern of [0,1,2]){
    run('apply-'+pattern)
    assert.match(copy('.at-check'),/原 Schema · 通过/)
    assert.equal(challenged()===0,kind===pattern)
    if(pattern===0){
      assert.equal(draft().escalation.notify_manager,true)
      assert.match(draft().reporter.id,/^USR-\d{5}$/)
      assert.match(draft().reporter.contact.email,/@example\.test$/)
      assert.match(draft().due_date,/^2025-/)
    }
    if(pattern===1){
      assert(!draft().escalation)
      assert(!draft().reporter.contact)
    }
    if(pattern===2)assert.deepEqual(Object.keys(draft()),['title'])
    inspect()
  }
}
run('case-0','apply-0')
assert.equal(draft().reporter.id,'USR-20481')
assert.equal(draft().escalation.sla_hours,4)
edit('urgent',true)
assert.equal(challenged(),1)
assert.equal(draft().escalation.sla_hours,4)
const hours=one(I('hours'))
hours.focus()
for(const h of [2,4,24,2]){
  edit('hours',h)
  assert.equal(document.activeElement,hours)
  assert.equal(one(I('hours')),hours)
  assert.equal(draft().escalation.sla_hours,h)
  assert.equal(challenged(),h===2?0:1)
}
assert.equal(challenged(),0)
edit('example-0',false)
assert.equal(challenged(),0)
assert.equal(draft().escalation.sla_hours,2)
run('apply-0')
assert.equal(draft().escalation.sla_hours,2) // disabled
edit('example-0',true)
run('apply-0')
assert.equal(challenged(),1)
run('lookup')
assert.match(copy('.at-write'),/1 张工单/)
run('clearDesk')
assert.deepEqual(draft(),before)
assert.match(copy('.at-write'),/1 张工单/) // separate case
run('clearWrite','repeat')
assert.match(copy('.at-write'),/T7.*T8.*2 张工单/)
run('clearWrite')
assert(one(B('lookup')))

// Recompute each denominator and insist that the static 200k bars never move.
const chart=copy('.at-plot')
assert.match(chart,/77,200.*122,800.*8,700.*191,300/)
const whole=3000+2000+200+72000,found=3000+2000+200+3500
for(const [i,n,d,r] of [[0,whole-found,whole,1],[1,72000-3500,72000,1],[2,200000-found,200000,2]]){
  run('denom-'+i)
  assert.equal(copy('.at-plot'),chart)
  assert.equal(copy('.at-equation b'),(100*n/d).toFixed(r)+'%')
  assert(live().includes('除以 '+d.toLocaleString('en-US')+'，结果为 '+(100*n/d).toFixed(r)+'%'))
  assert(copy('.at-equation span').includes(n.toLocaleString('en-US')+' ÷ '+d.toLocaleString('en-US')))
  for(const row of all('.at-bar')){
    const w=[...row.children].map(x=>parseFloat(x.style.width))
    assert(Math.abs(w.reduce((a,b)=>a+b,0)-100)<1e-8)
  }
}
for(const n of ['85%','43,588','27,297','72%','90%','18 个百分点','40 项可判分','200 组配对','13.3','16.8','17.6','19.5'])assert(copy('#tools-figures').includes(n))
const comparison=one('#tools-figures a[href="#learn/2/3/sec-3-2"]').closest('p').textContent
assert.match(comparison,/85% 沿用 Anthropic 正文.*原图总占用.*88\.7%/)
assert.match(comparison,/162 个工具.*全库规模.*附录 B\.3.*40 项可判分任务.*36 项使用全库.*4 项使用中等规模/)

// The projection may include only selected rows, in film order. The checker
// must not point to a hidden pair if the selected count is incomplete or too large.
function result(expected){
  assert.equal(one('[data-at-verdict]').dataset.atVerdict,expected?'pass':'retry')
}
const preview=()=>copy('.at-packet>div+div')
const feedback=()=>copy('[data-at-verdict]')
const cutIds=()=>all('[data-at-cut]').map(el=>el.dataset.atCut)
run('payload-1')
assert.deepEqual(marks(),[])
assert.equal(preview(),'尚未标出字幕，回件为空。')
assert.doesNotMatch(live(),/18–20|16–20|18–22|乔对沈/)
run('review')
result(false)
assert.match(feedback(),/先从底片标出两句/)
run('cue-A','review')
assert.match(feedback(),/只标了 A/)
assert.equal(preview(),'A 8–11 秒')
run('cue-B','review')
result(false)
assert.match(feedback(),/第 11 秒.*只相接.*0 秒/)
run('cue-C','cue-D','review')
result(false)
assert.match(feedback(),/4 句.*取消 2 句/)
assert.doesNotMatch(feedback(),/18–20|同时出现|C 与 D/)
run('cue-A','cue-B','cue-C','cue-D','cue-F','cue-B','review')
result(false)
assert.deepEqual(cutIds(),['B','F'])
assert.match(feedback(),/B 在第 15 秒.*F 从第 28 秒.*相隔 13 秒/)
run('cue-B','cue-F','cue-D','cue-C','plan-1','review')
result(false)
assert.match(feedback(),/多等一次检索/)
run('plan-0','review')
result(true)
assert.match(feedback(),/18–20 秒.*2 秒/)
one(B('switchJob')).focus()
run('switchJob')
assert.equal(document.activeElement,one(B('job-1')))
assert(!one('[data-at-verdict]'))
assert.deepEqual(marks(),[])
assert.deepEqual(cutIds(),[])
assert.match(copy('.at-past'),/C、D/)
assert.doesNotMatch(preview(),/[A-F]/)
run('payload-2','review')
result(false)
assert.doesNotMatch(preview(),/沈老师|妈|乔/)
run('cue-A','cue-E','review')
result(false)
assert.match(feedback(),/两次都称“沈老师”.*称谓没变/)
assert.match(feedback(),/常驻还是用前再检索/)
run('cue-E','cue-F','review')
assert.match(feedback(),/说话人变了/)
run('cue-A','cue-D','review')
assert.match(feedback(),/对象变了/)
run('cue-D','cue-B','payload-1','review')
result(false)
assert.match(feedback(),/看不到称谓/)
run('payload-2')
assert.doesNotMatch(live(),/。。/)
assert.match(live(),/尚未选择装入方式/)
assert.doesNotMatch(live(),/无需搜索/)
assert.match(live(),/B .*您先走。F .*妈，你听我说。/)
run('review')
result(false)
assert.match(feedback(),/常驻还是用前再检索/)
run('plan-0','review')
result(true)
assert.match(feedback(),/“沈老师”变成“妈”/)
assert.match(copy('.at-past'),/C、D.*B、F/)
assert.match(copy('.at-screen'),/同一份字幕，两次都保留/)
run('cue-A')
assert.doesNotMatch(copy('.at-screen'),/同一份字幕，两次都保留/)
assert.doesNotMatch(copy('.at-past'),/B、F/)
run('review')
result(false)
assert.doesNotMatch(copy('.at-screen'),/同一份字幕，两次都保留/)
assert.match(copy('.at-past'),/C、D/)
assert.doesNotMatch(copy('.at-past'),/B、F/)
run('cue-A','review')
result(true)
assert.match(copy('.at-screen'),/同一份字幕，两次都保留/)
inspect()

// All 64 subsets of the six lines, across two jobs, two discovery plans
// and three field selections. Gray order changes one cue per attempt.
const transcript=[
  ['A','8–11 秒','顾对沈 沈老师，车到了。'],
  ['B','11–15 秒','乔对沈 沈老师，您先走。'],
  ['C','16–20 秒','顾对乔 乔老师，明天见。'],
  ['D','18–22 秒','乔对顾 路上当心。'],
  ['E','23–27 秒','顾对沈 沈老师，票拿好。'],
  ['F','28–32 秒','乔对沈 妈，你听我说。']
]
const approvals=[]
let attemptsChecked=0
for(const job of [0,1])for(const plan of [0,1])for(const fields of [0,1,2]){
  run('clearScreen','job-'+job,'plan-'+plan,'payload-'+fields)
  let last=0
  for(let j=0;j<64;j++){
    const mask=j^(j>>1)
    if(mask!==last)run('cue-'+transcript[Math.log2(mask^last)][0])
    last=mask
    const picked=transcript.filter((_,idx)=>mask&(1<<idx))
    const ids=picked.map(row=>row[0])
    assert.deepEqual(marks(),ids)
    assert(!one('[data-at-verdict]'))
    assert(!one('.at-past')) // do not redistribute the key for the current task
    assert.deepEqual(cutIds(),fields?ids:[])
    if(!picked.length)assert.equal(preview(),'尚未标出字幕，回件为空。')
    else if(!fields)assert.equal(preview(),'共选 '+picked.length+' 句')
    else assert.deepEqual(all('[data-at-cut]').map(n=>n.textContent.replace(/\s+/g,' ')),
      picked.map(r=>r[0]+' '+r[fields]))
    const before=preview()
    run('review')
    attemptsChecked++
    assert.equal(preview(),before)
    const pass=plan===0&&fields===job+1&&ids.join('')===(job?'BF':'CD')
    result(pass)
    if(pass)approvals.push([job,plan,fields,ids.join('')])
    if(ids.length!==2)assert.doesNotMatch(feedback(),/同时出现|从“沈老师”变成“妈”|[A-F] 与 [A-F]/)
    if(!pass)assert(!one('.at-past'))
  }
}
assert.equal(attemptsChecked,768)
assert.deepEqual(approvals,[[0,0,1,'CD'],[1,0,2,'BF']])
run('clearScreen')
assert(!one('.at-past'))
assert(!one('[data-at-verdict]'))
assert.deepEqual(marks(),[])
assert.equal(one(B('payload-0')).getAttribute('aria-pressed'),'true')
assert.equal(one(B('job-0')).getAttribute('aria-pressed'),'true')
referenceCheck()
close()
console.log('Anth-06: 24 library configurations, marker alignment, Q3 request/reply history, retries, select focus, examples, charts and 768 subtitle handoffs passed.')

