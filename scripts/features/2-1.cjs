'use strict'

const fs=require('node:fs')
const path=require('node:path')
const {host,window,document,one,all,click,change,assert,inspect,close}=require('./harness.cjs')('2-1')
const control=k=>`button[data-ho="${k}"]`
const pick=k=>`select[data-ho-pick="${k}"]`
const txt=sel=>{const el=one(sel);assert(el,sel);return el.textContent.replace(/\s+/g,' ').trim()}
const has=(sel,re)=>assert.match(txt(sel),re)
const no=(sel,re)=>assert.doesNotMatch(txt(sel),re)
const tap=(...keys)=>keys.forEach(key=>{
  const b=click(control(key))
  assert(!b.isConnected,'no reuse of consumed actions')
  assert(host.contains(document.activeElement),'focus lost after '+key)
})
const available=(...keys)=>keys.forEach(key=>assert(one(control(key)),'expected '+key))
const absent=(...keys)=>keys.forEach(key=>assert(!one(control(key)),'forbidden '+key))
function choose(key,...values){
  const node=one(pick(key))
  node.focus()
  for(const value of values){
    assert(one(`${pick(key)} option[value="${value}"]`),key+' option '+value)
    change(node,value)
    assert.equal(one(pick(key)),node,'native select replaced '+key)
    assert.equal(document.activeElement,node,'focus lost '+key)
    assert.equal(node.value,value,'stale selection '+key)
  }
}
function links(){
  const ids=new Set()
  for(const ref of all('a').map(a=>a.getAttribute('href'))){
    assert.match(ref,/^#(source|learn)\//)
    const [type,a,b,c]=ref.slice(1).split('/')
    const id=type==='learn'?a+'-'+b:a
    const anchor=type==='learn'?c:b
    const src=fs.readFileSync(path.join(__dirname,'../../site/library',id+'.js'),'utf8')
    const data=JSON.parse(src.slice(src.indexOf('=')+1).trim().replace(/;$/,''))
    if(anchor==='experiment'){
      const js=fs.readFileSync(path.join(__dirname,'../../site/features',id+'.js'),'utf8')
      assert.match(js,/id="experiment"/)
    }else if(anchor==='handbook'){
      for(const file of ['jobs','persistence','session','compaction'])
        assert(data.handbook.some(row=>row.path==='subsystems/'+file+'.zh.md'),file+' missing from handbook')
    }
    else assert(data.parts.some(p=>p.id===anchor||p.html.includes(`id="${anchor}"`)),ref)
    ids.add(id)
  }
  for(const id of ['2-1','2-7','0-5','Anth-01','Anth-11','OAI-04','OAI-06','OAI-07','OAI-12','Goog-02','Goog-06','DS-07','DS-08','DS-12','DS-19','MiniMax'])assert(ids.has(id),id)
}
const current='.ho-work > .ho-dual'
const row=title=>{
  const r=all(`${current} tbody tr`).find(n=>n.cells[0].textContent===title)
  assert(r,'missing row '+title)
  return [...r.cells].slice(1).map(td=>td.textContent)
}
const view=(title,...want)=>assert.deepEqual(row(title),want)
const feedback=re=>has('.ho-feedback',re)
const step=re=>has('.ho-ticket .ho-gap',re)
const voice=key=>`[data-ho-section="${key}"] .ho-voice`
links()
has('#handoff-layers',/五个框.*两行，合计六类/)
const sourceTable=one('.ho-reference')
click('.ho-reference summary')
assert(sourceTable.open)
for(const [i,file] of ['11-00.webp','11-01.webp'].entries()){
  const el=sourceTable.querySelectorAll('img')[i]
  assert.equal(el.getAttribute('src'),'local-media/Anth-11/'+file)
  assert(fs.readFileSync(path.join(__dirname,'../../site',el.getAttribute('src'))).equals(fs.readFileSync(path.join(__dirname,'../../raw/anthropic/assets',file))))
}
assert.match(sourceTable.querySelectorAll('img')[1].alt,/idempotent appends/)
click('.ho-reference summary')
assert(!sourceTable.open)
assert.equal(all('section').length,5)
assert.equal(all('.ho-voice[role="status"]').length,4)
step(/回执未写入/)
assert.equal(all('.ho-ticket li').length,7)
no('.ho-work',/P2|M6|J6|P1 已受理/)
no('.ho-work',/待审界面|B3/)
absent('receive','save','delivery','audit','retry')
assert.equal(all('.ho-tear circle').length,8)
assert.equal(all('.ho-tear circle[fill="var(--sem-context-ink)"]').length,6)
choose('cut','03','05','07','06')
choose('ctx','auth','tenant','same')
const untouched=txt('.ho-slip')
tap('dispatch')
feedback(/先按原动作/)
no('.ho-work',/P1 已受理/)
inspect()

// An incorrect decision produces a second submission, not a second receipt
// in the local record. Test both mutually exclusive histories after each step.
tap('legacy')
absent('legacy','retry','query','delivery')
view('尝试','A9 / P1B3 / P2','A9 / P1B3 / P2')
view('本地回执','无','无')
assert(row('渠道').every(v=>v.includes('在途')))
no(current,/J6|J7|M7/)
view('投递','未查','未查')
tap('receive')
view('本次返回','M7','M7')
view('渠道','B3 → M7','A9 → M6，B3 → M7')
view('本地回执','无','无')
tap('over')
feedback(/缺独立投递/)
tap('save')
view('本地回执','M7','M7')
view('工单','已存，未结','已存，未结')
assert.equal(txt('.ho-slip'),untouched)
tap('cross')
view('本地回执','M7','M6、M7')
view('工单','受理留档，转异常','受理留档，转异常')
view('投递','未查','未查')
tap('delivery')
view('投递','1 条J7','2 条J6、J7')
absent('delivery','save','legacy','dispatch')
const legacy=txt(current)
tap('fresh')
assert.equal(one(pick('cut')),document.activeElement)
assert.equal(txt('.ho-record .ho-dual'),legacy)
has('.ho-record summary',/甲 2 次尝试 · 1 张受理 · 投递 1 条.*乙 2 次尝试 · 2 张受理 · 投递 2 条/)
tap('query')
feedback(/索引可能落后/)
assert(!one(current))
tap('retry')
absent('freeze','legacy','dispatch','query')
view('尝试','A9 / P1A9 / P2','A9 / P1A9 / P2')
tap('receive')
view('渠道','A9 → M7','A9 → M6')
view('本次返回','M7','M6')
view('本地回执','无','无')
tap('save','close')
view('本地回执','M7','M6')
view('工单','已提交发送','已提交发送')
view('投递','未查','未查')
tap('delivery')
view('投递','1 条J7','1 条J6')
assert.equal(txt('.ho-record .ho-dual'),legacy)
inspect()

// A copied snapshot may have new conditions. It must not unfreeze the source.
tap('fresh','query','freeze')
has('.ho-docket',/16:20.*16:45.*索引为空/)
tap('dispatch')
feedback(/自动重发入口关闭/)
absent('retry','query','legacy')
choose('ctx','edge')
has('.ho-record .ho-docket',/16:45/)
tap('query')
has('.ho-work > .ho-docket',/16:22/)
has('.ho-record .ho-docket',/16:45/)
choose('ctx','edge')
available('audit')
tap('clear')
assert(!one('.ho-archive'))
assert.equal(txt('.ho-slip'),untouched)
tap('legacy','fresh')
has('.ho-record summary',/1 份在途/)
tap('clear')
for(const [value,reason] of Object.entries({
  queryOnly:/没有承诺合并/,edge:/只余 1 分钟/,stale:/失去去重/,auth:/旧授权却已过期/,order:/退回核稿/,file:/附件一换/,tenant:/拒绝跨租户/
})){
  choose('ctx',value)
  tap('query')
  feedback(reason)
  has(voice('run'),reason)
  has('.ho-work > .ho-docket',/T7.*A9.*P1.*16:20/)
  has('.ho-work > .ho-docket',value==='tenant'?/未查，当前身份不符/:/索引为空/)
  absent('retry','query','legacy','close','delivery')
  assert(!one(current))
  const stub=txt('.ho-work > .ho-docket')
  if(['stale','edge','queryOnly'].includes(value)){
    if(value==='edge'){
      tap('early')
      has('.ho-probe',/16:21:30.*A9 → M7.*A9 → M6/)
      no('.ho-probe',/漏了 M6|2 条J6/)
      tap('late')
      has('.ho-probe h4',/16:22:30/)
    }else{
      tap('force')
      has('.ho-probe h4',value==='stale'?/过了 16:21/:/不承诺去重/)
      no('.ho-probe h4',/16:21:30|16:22:30/)
    }
    has('.ho-probe',/A9 → M6，A9 → M7.*只存 P2，漏了 M6.*2 条J6、J7/)
    assert.equal(txt('.ho-work > .ho-docket'),stub)
    assert(!one(current))
    tap('discard')
    assert(!one('.ho-probe'))
    tap(value==='edge'?'late':'force')
  }else absent('early','late','force','discard')
  tap('dispatch','audit')
  view('工单','原动作停用，待新授权','已提交发送')
  view('尝试','A9 / P1','A9 / P1')
  view('本地回执','无','M6')
  view('投递','未查','未查')
  has('.ho-work > .ho-docket',/对账前的交接存根/)
  tap('delivery')
  view('投递','0 条','1 条J6')
  inspect()
  tap('clear')
}
for(const ctx of ['found','lateFound']){
  choose('ctx',ctx)
  tap('query')
  if(ctx==='lateFound')feedback(/过期.*补记/)
  view('本次返回','M6')
  view('本地回执','无')
  absent('retry','legacy','dispatch')
  tap('save','close','delivery')
  view('尝试','A9 / P1')
  view('投递','1 条J6')
  tap('clear')
}

// The first and fourth cuts never require a second invocation.
choose('cut','03')
step(/签批未写入/)
no('.ho-slip',/A9|P1|M6/)
tap('dispatch','review')
feedback(/恢复待审/)
absent('enqueue','query','delivery','dispatch')
choose('ctx','order')
tap('review')
feedback(/退回重拟/)
no('.ho-feedback',/已受理/)
choose('cut','05')
step(/尝试未写入/)
tap('enqueue')
feedback(/没有入队/)
absent('claim')
for(const ctx of ['tenant','auth','file']){
  choose('ctx',ctx)
  tap('enqueue')
  feedback(/停在执行前/)
}
tap('clear')
choose('cut','05')
tap('rename')
feedback(/没有入队/)
tap('enqueue')
feedback(/两份相同的 A9.*0 次/)
absent('enqueue','retry')
tap('claim')
view('尝试','A9 / P1')
tap('receive','save','close','delivery')
view('本地回执','M6')
view('投递','1 条J6')
no(current,/P2|M7/)
choose('cut','07')
step(/结案未写入/)
tap('dispatch','over','close')
view('尝试','A9 / P1')
view('投递','未查')
tap('delivery')
view('投递','1 条J6')
choose('ctx','auth')
tap('close')
view('本地回执','M6')
choose('ctx','order')
tap('close')
feedback(/是否需要更正/)
tap('clear')
inspect()

// All interleavings with send preceding channel settlement. Validation only
// at the local database never changes the side effect already in the channel.
function permutations(actions){
  return actions.length?actions.flatMap((a,i)=>permutations(actions.filter((_,j)=>i!==j)).map(rest=>[a,...rest])):[[]]
}
function counts(left,right){
  assert.deepEqual(all('.ho-pairfoot b').map(el=>el.textContent),[left,right])
}
const both='渠道 1 · 本地 1',empty='渠道 0 · 本地 0',unwritten='渠道 1 · 本地 0'
absent('finish','account','again')
tap('take','send')
counts('在途 1 · 本地 0',empty)
tap('finish')
counts(unwritten,empty)
tap('account')
counts(both,empty)
assert.match(txt('.ho-race .ho-ruling'),/第 8 任/)
tap('again')
const prior=txt('.ho-prior')
tap('send','take','cancel','finish')
counts(unwritten,unwritten)
tap('account')
counts(both,both)
assert.equal(txt('.ho-prior'),prior)
tap('reset-shift')
assert(!one('.ho-prior'))
tap('cancel','send','finish','account')
counts(both,empty)
assert.match(txt('.ho-race .ho-ruling'),/撤销/)
assert.doesNotMatch(txt('.ho-race .ho-ruling'),/新一任|第 8 任/)
tap('reset-shift')
let schedules=0
for(const ordering of permutations(['take','cancel','send','finish'])){
  const at=key=>ordering.indexOf(key)
  if(at('send')>at('finish'))continue
  const validUntil=Math.min(at('take'),at('cancel'))
  const issued=at('send')<validUntil,written=at('finish')<validUntil
  tap(...ordering)
  const left=written?both:unwritten
  counts(left,issued?left:empty)
  tap('account')
  counts(both,issued?both:empty)
  absent('take','send','finish','cancel','account')
  inspect()
  tap('reset-shift')
  schedules++
}
assert.equal(schedules,12)
counts(empty,empty)

// Every path ends at the first independent check. A check may close a
// shift before either optional action happens. Generate the schedule set
// independently from the page's enabled controls.
const closedShifts=new Set()
for(const order of permutations(['take','send','finish','cancel','account'])){
  if(order.indexOf('send')<order.indexOf('finish')&&order.indexOf('finish')<order.indexOf('account'))
    closedShifts.add(order.slice(0,order.indexOf('account')+1).join('/'))
}
assert.equal(closedShifts.size,19)
const shiftPrefixes=new Set([''])
for(const plan of closedShifts){
  const full=plan.split('/')
  for(let i=1;i<=full.length;i++)shiftPrefixes.add(full.slice(0,i).join('/'))
}
assert.equal(shiftPrefixes.size,54)
const pathLabels={take:'交给第 8 任',cancel:'主管撤销',send:'旧进程递交请求',finish:'渠道处理并回写',account:'独立核账'}
const titleFor={take:'第 8 任接管',cancel:'主管撤销授权'}
const offShift={blank:/尚未递交/,wire:/P1 仍在途/,blocked:/拦下，0 次提交/,lost:/写库被拒，待核账/,
  saved:/受理 M6，第 7 任已写回/,verified:/原回执 M6，无须补记/,entered:/补记受理单 M6/,none:/核账确认无在途、无受理/}
const countFor={blank:empty,wire:'在途 1 · 本地 0',blocked:empty,lost:unwritten,saved:both,verified:both,entered:both,none:empty}
const originals=new Map()
for(const prefix of shiftPrefixes){
  const seq=prefix?prefix.split('/'):[]
  let live=true,states=['blank','blank']
  for(const key of seq){
    if(key==='cancel'||key==='take')live=false
    if(key==='send')states=['wire',live?'wire':'blocked']
    if(key==='finish')states=states.map(t=>t==='wire'?(live?'saved':'lost'):t)
    if(key==='account')states=states.map(t=>({saved:'verified',lost:'entered',blocked:'none'})[t])
    tap(key)
  }
  const rule=txt('.ho-ruling')
  if(seq.length)assert.equal(txt(voice('shift')),rule,prefix+' stale announcement')
  assert.equal(txt('.ho-keyline').includes('代号 8'),seq.includes('take'))
  assert.equal(txt('.ho-keyline').includes('主管已撤销'),seq.includes('cancel'))
  counts(...states.map(k=>countFor[k]))
  const next=new Set([...closedShifts].map(x=>x.split('/'))
    .filter(x=>seq.every((event,i)=>x[i]===event)).map(x=>x[seq.length]).filter(Boolean))
  assert.deepEqual(new Set(all('.ho-race .ho-options button').map(x=>x.dataset.ho).filter(x=>x!=='again')),next,prefix)
  if(!seq.length)continue
  const rails=all('.ho-rail')
  assert.equal(rails.length,seq.length)
  const last=[...rails.at(-1).querySelectorAll('span')].map(el=>el.textContent)
  states.forEach((state,i)=>assert.match(last[i],offShift[state],prefix+' '+i))
  if(states[0]===states[1]){
    assert.match(rule,/两边都一样/)
    assert.match(rule,offShift[states[0]])
  }else{
    assert.match(rule,/左边.*右边/)
    const [left,right]=rule.split('右边')
    assert.match(left,offShift[states[0]])
    assert.match(right,offShift[states[1]])
  }
  const triggers=seq.filter(k=>k==='take'||k==='cancel')
  for(const key of ['take','cancel']){
    assert.equal(rule.includes(titleFor[key]),seq.includes(key),prefix+' '+key+' misplaced')
    if(!seq.includes(key)||!seq.includes('send'))continue
    const fragment=rule.split('。').find(x=>x.includes(titleFor[key]))
    const pos=seq.indexOf(key)
    if(pos<seq.indexOf('send'))assert.match(fragment,/^递交前，/)
    else if(!seq.includes('finish'))assert.match(fragment,/^递交后，/)
    else if(pos<seq.indexOf('finish'))assert.match(fragment,/^递交后、回写前，/)
    else assert.match(fragment,/^尝试回写后，/)
  }
  if(triggers.length===2)assert(rule.indexOf(titleFor[triggers[0]])<rule.indexOf(titleFor[triggers[1]]))
  if(!triggers.length)assert.doesNotMatch(rule,/撤销|失权|第 8 任|换班/)
  if(!seq.includes('finish'))assert(!rule.includes('M6'))
  if(seq.includes('finish')&&!seq.includes('account'))assert(!rule.includes('在途'))
  if(!seq.includes('account'))assert(!rule.includes('补记'))
  if(states[1]==='blocked'){
    const atSend=seq.slice(0,seq.indexOf('send'))
    assert.equal(last[1].includes('授权已撤销'),atSend.includes('cancel'),prefix)
    assert.equal(last[1].includes('代号已换'),atSend.includes('take'),prefix)
  }
  rails.forEach((el,i)=>{
    const stem=seq.slice(0,i+1).join('/')
    const rowText=el.textContent.replace(/\s+/g,' ').trim()
    if(originals.has(stem))assert.equal(rowText,originals.get(stem),prefix+' rewrote '+stem)
    else originals.set(stem,rowText)
  })
  tap('again')
  const archive=txt('.ho-prior')
  assert(archive.includes(seq.map(k=>pathLabels[k]).join(' → ')))
  assert(archive.includes(rule))
  assert(archive.includes('仅写库验权，'+countFor[states[0]]+'。出口也验权，'+countFor[states[1]]+'。'))
  counts(empty,empty)
  assert.match(txt(voice('shift')),/上一份结果已留存/)
  tap('send')
  assert.equal(txt('.ho-prior'),archive,prefix+' prior changed')
  tap('reset-shift')
  assert(!one('.ho-prior'))
  assert.match(txt(voice('shift')),/已清除/)
}
assert.equal(originals.size,53)
has('#handoff-replay .ft-source',/jobs 第 27–31 行.*persistence 第 202 行.*session 第 339、430 行.*compaction 第 44–70 行/)

// All retrieval orders leave the original observer unchanged. Different
// arrival and read orders must remain readable at the same time.
const fixed=()=>txt('.ho-spool p:nth-child(2)')+txt('.ho-seam')
const historical=fixed()
tap('splice')
has('.ho-reject',/此刻能查到的记录都对上了/)
tap('reset-replay')
for(const keys of permutations(['provider','order','job'])){
  const seen=[]
  for(const id of keys){
    tap(id)
    seen.push(id)
    absent(id)
    assert.equal(fixed(),historical)
    has('.ho-now',seen.includes('job')?/W2 已结算/:/W2 结算未核/)
    has('.ho-now',seen.includes('order')?/第 43 版/:/订单待重读/)
    has('.ho-now',seen.includes('provider')?/M6 已核，投递未知/:/外部结果未知/)
    tap('pick-'+id)
    assert(!one('.ho-reject'))
    tap('splice')
    has('.ho-reject',/过早.*外发次数为 0/)
  }
  assert.deepEqual(all('[data-ho-retrieved]').map(n=>n.dataset.hoRetrieved),['job','provider','order'])
  for(const [index,id] of keys.entries())has(`[data-ho-retrieved="${id}"] small`,new RegExp('第 '+(index+1)+' 次'))
  tap('reset-replay')
}
no('.ho-now',/已核|已结算/)
tap('order','provider','job')
const handover=txt('.ho-now')
for(const [clock,want] of [['16:20:03',0],['16:21',1],['16:25',3],['16:27',7]]){
  choose('clock',clock)
  for(let mask=0;mask<8;mask++){
    for(const [i,key] of ['job','provider','order'].entries()){
      const selected=one(control('pick-'+key)).getAttribute('aria-pressed')==='true'
      if(selected!==Boolean(mask & (1<<i)))tap('pick-'+key)
    }
    tap('splice')
    const views=all('.ho-versions > div').map(node=>node.textContent.slice(node.firstElementChild.textContent.length))
    assert.equal(views[0]===views[1],mask===want)
    assert.equal(txt('.ho-reject').includes('记录都对上了'),mask===want)
    assert.equal(txt('.ho-reject').includes('过早'),!!(mask & ~want))
    assert.equal(txt('.ho-reject').includes('漏了'),!!(want & ~mask))
    assert.equal(txt('.ho-now'),handover)
    assert.equal(fixed(),historical)
    has('.ho-reject',/外发次数为 0/)
  }
}
tap('reset-replay')
inspect()

// A defensible instruction also needs the right evidence and a sufficient
// counterfactual. Test the superficially convincing wrong paper at each step.
const reply=re=>has('.ho-print .ho-ruling',re)
tap('seal')
reply(/先给出/)
for(const [value,re] of Object.entries({print:/再印一份/,done:/受理单/,approve:/未生效/,delivered:/印制完成记录/})){
  choose('instruction',value)
  tap('seal')
  reply(re)
}
choose('instruction','done','print','hold')
tap('mark-proof','mark-stub','mark-index')
reply(/只能夹两张/)
assert.equal(all('.ho-proofs [aria-pressed="true"]').length,2)
tap('seal')
reply(/校样归档/)
tap('mark-proof','mark-other','seal')
reply(/不能串单/)
tap('mark-other','mark-job','seal')
reply(/没有代表印厂接单/)
tap('mark-job','seal')
reply(/同号来单/)
tap('mark-index','seal')
assert.equal(one(pick('letter')),document.activeElement)
has('.ho-signed',/冻结委印/)
for(const [value,re] of Object.entries({render:/没有印厂回执/,other:/仍是北馆/,empty:/滞后/})){
  choose('letter',value)
  tap('open')
  reply(re)
  absent('seal')
}
for(const [letter,instruction,reason] of [['yes','done',/只补受理/],['no','approve',/重新请批/]]){
  choose('letter',letter)
  tap('open')
  assert.equal(document.activeElement,one(control('mark-proof')))
  assert.equal(one(pick('instruction')).value,'')
  choose('instruction','hold')
  tap('seal')
  reply(/确定结论/)
  choose('instruction','print')
  tap('mark-stub','mark-letter','seal')
  reply(letter==='yes'?/S4 已受理.*多印一张/:/无在途.*馆规.*停用旧单.*重新请批/)
  tap('mark-stub','mark-letter')
  choose('instruction',instruction)
  tap('mark-stub','mark-index','seal')
  reply(/最终回函/)
  tap('mark-index','mark-letter','seal')
  absent('seal')
  assert.equal(all('.ho-signed').length,2)
  assert.equal(document.activeElement,one(control('reopen')))
  reply(reason)
  inspect()
  tap('reopen')
  assert.equal(one(pick('letter')).value,'')
}
tap('reset-print')
assert(!one('.ho-signed'))
assert.equal(one(pick('instruction')).value,'')
assert.equal(all('[aria-pressed=true]').length,0)
assert.equal(txt('.ho-slip'),untouched)
assert.equal(host.querySelectorAll('script,iframe,form,[target]').length,0)
links()
close()
console.log('2-1 OK · four checkpoints, two histories, ten contexts, 54 shift prefixes incl. 19 closed schedules, six replay orders, two print decisions and local links.')

