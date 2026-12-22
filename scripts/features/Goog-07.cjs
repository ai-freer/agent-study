'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {one,all,click,change,document,inspect,assert,close}=require('./harness.cjs')('Goog-07')
const el=k=>one('#be-'+k)
const text=k=>el(k).textContent.replace(/\s+/g,' ').trim()
const press=(...keys)=>keys.forEach(k=>{
  assert(!el(k).disabled&&!el(k).closest('[hidden]'),'unavailable '+k)
  click(el(k))
})
const pick=(k,v)=>{
  const native=el(k)
  assert(!native.disabled&&!native.closest('[hidden]'),'unavailable '+k)
  change(native,v)
  assert.equal(el(k),native)
}
const has=(k,v)=>assert(text(k).includes(v),k+' should show '+v+' in '+text(k))
const no=(k,v)=>assert(!text(k).includes(v),k+' should not show '+v+' in '+text(k))
const focused=k=>assert.equal(document.activeElement,el(k))
const undo=k=>press(k+'-undo')
const reset=k=>{press(k+'-reset');assert(el(k+'-undo').disabled);inspect()}
const shows=k=>!el(k).hidden
const set=(obj)=>Object.entries(obj).forEach(([k,v])=>pick(k,v))

// Directly compare the front and expected perforations in each SVG, independent
// of the displayed counts. A cross occupies a cell. A dashed ring leaves a hole.
function dots(svg){
  const occupied=[]
  for(const node of svg.querySelectorAll('.be-filled,.be-extra')){
    if(node.matches('circle'))occupied.push([+node.getAttribute('cx'),+node.getAttribute('cy')])
    else occupied.push(node.getAttribute('d').match(/^M(\d+) (\d+)/).slice(1).map(n=>Number(n)+5))
  }
  return occupied.sort()
}
function checkProof(sel,w,h,expectedCount,lost,miss,extra){
  const [front,actual,gold]=all(sel+' svg')
  const source=dots(front),flipped=source.map(([x,y])=>[w*20-x,y]).sort()
  assert.equal(front.getAttribute('viewBox'),`0 0 ${w*20} ${h*20}`)
  assert.equal(source.length,expectedCount)
  assert.deepEqual(dots(gold),flipped)
  assert.equal(dots(actual).length,expectedCount-lost)
  assert.equal(actual.querySelectorAll('.be-missing').length,miss)
  assert.equal(actual.querySelectorAll('.be-extra').length,extra)
  assert.equal(actual.querySelectorAll('.be-peg,.be-extra,.be-filled,.be-missing').length,w*h)
}
checkProof('#be-proof',7,7,27,0,0,0)
press('paper-flag')
checkProof('#be-proof',7,7,19,0,0,0)
press('paper-fish')
checkProof('#be-proof',9,5,30,10,18,8)
has('paper-note','上次试了小旗，相差 0 格')
has('example','列 -4')
press('paper-bulb')
checkProof('#be-proof',5,7,23,8,12,4)
has('paper-note','小鱼，相差 26 格')
undo('paper');has('proof','小鱼');focused('paper-bulb')
reset('paper');focused('paper-heart')
assert.equal(text('matrix'),'');assert.equal(text('history'),'')
assert(!shows('second')&&!shows('verify')&&!shows('resume'))
press('compare')
has('shop-note','漏过 2 份错稿，误退 0 份好稿')
press('test-heart')
has('in-use','没有选')
press('compare','loop')
has('shop-note','没有运行');has('run-note','未开新试验')
assert.equal(text('history'),'')
undo('suite');undo('suite')
has('in-use','爱心');no('run-note','未开新试验')
press('single');has('run-note','旧稿通过')
press('loop','verify');has('run-note','钥匙未通过')
has('held','暂缓交付')
has('held','加上小旗，改成逐格比对')
const weak=text('held')
press('test-fish');pick('rule','cells');pick('lint',true);press('compare')
has('shop-note','漏过 0 份错稿，误退 1 份好稿')
has('matrix','写法合规 · 首张不符是小鱼')
has('matrix','没用公共函数 · 所选测试通过')
assert.equal(text('held'),weak)
has('run-note','设置已变')
press('single')
has('history','旧稿');has('history','小鱼');has('run-note','没有改动代码')
assert(!shows('verify'));has('prev-run','钥匙')
pick('lint',false);press('compare');has('shop-note','漏过 0 份错稿，误退 0 份好稿')
press('loop');has('history','paper.test');has('history','排除同样不符的改法')
press('verify');has('held','这张也通过')
const fixed=text('held');undo('repair');assert.equal(text('held'),'');focused('verify')
press('verify');assert.equal(text('held'),fixed)
reset('repair');focused('seed');has('in-use','爱心、小鱼 · 逐格比对')

// For the heart and the fish together every non-helper patch fails under exact comparison.
// Deliberately start at each patch and reverse feedback order without changing the fixtures.
const starts=['stay','turn','half','drift','tall','helper']
for(const [feedback,needed] of [['bit',[6,5,4,3,2,1]],['trace',[3,2,2,2,2,1]]]){
  pick('signal',feedback)
  for(const [i,v] of starts.entries()){
    pick('seed',v)
    for(const n of [1,2,3,4,5]){
      pick('cap',n);press('loop')
      const passed=needed[i]<=n
      assert.equal(shows('verify'),passed)
      assert.equal(all('#be-history .be-log > li').length,Math.min(n,needed[i]))
      has('run-note',passed?'第 '+needed[i]+' 稿通过所选测试':'第 '+n+' 稿仍失败')
      if(feedback==='bit')no('history','paper.test')
    }
  }
}
reset('repair')
pick('machine','down');press('single')
has('run-note','旧稿未验。已跑 0 次');assert(shows('resume'))
press('resume');has('run-note','旧稿未通过');has('history','恢复后原样复测');focused('single')
undo('repair');focused('resume');assert(shows('resume'))
press('loop');has('run-note','第 1 稿已改未验。已跑 0 次')
pick('machine','later');press('loop');has('run-note','第 2 稿已改未验。已跑 1 次')
const blocked=text('history')
pick('seed','helper');pick('cap',1);pick('signal','bit')
press('test-fish');pick('rule','count');press('test-heart')
has('in-use','没有选样板')
press('resume')
has('run-note','第 3 稿通过');has('history','爱心、小鱼 · 逐格比对')
has('history','已恢复');assert.equal(all('#be-history li').length,3)
focused('verify')
undo('repair');assert.equal(text('history'),blocked);focused('resume')
press('loop');has('run-note','未开新试验');assert.equal(text('history'),blocked)
reset('suite');has('run-note','暂停等恢复') // The original run is still paused.
reset('repair')

// Every subset of physical samples. Width and height agree on both square boards.
// Counting cannot catch returning the original. Full position tests can, unless
// every selected board is symmetric across the vertical axis.
for(let mask=1;mask<16;mask++){
  reset('suite')
  for(const [i,id] of ['heart','flag','fish','bulb'].entries())if(!!(mask&1<<i)!==(i===0))press('test-'+id)
  for(const rule of ['count','cells'])for(const lint of [true,false]){
    pick('rule',rule);pick('lint',lint);press('compare')
    const missed=Number(!(mask&12))+Number(!lint&&(rule==='count'||!(mask&14)))
    has('shop-note',`漏过 ${missed} 份错稿，误退 ${Number(lint)} 份好稿`)
    assert.equal(text('matrix').includes('所选的都是方板'),!(mask&12))
    assert.equal(text('matrix').includes('补一张左右不对称的图'),!(mask&14))
    assert.equal(text('matrix').includes('原样返回被静态检查拦下'),lint&&(rule==='count'||!(mask&14)))
    if(rule==='count'){
      has('matrix','原样返回不会少一颗珠子')
      if(mask&14)has('matrix','保留'+(mask&2?'小旗':mask&4?'小鱼':'郁金香')+'，改成逐格比对')
    }else if(mask&14)has('matrix','上没过逐格比对')
    else has('matrix','保留逐格比对')
  }
  pick('rule','count');press('loop','verify')
  has('held',mask&14?'保留'+(mask&2?'小旗':mask&4?'小鱼':'郁金香')+'，改成逐格比对':'加上小旗，改成逐格比对')
  if(!(mask&12)){
    pick('rule','cells');press('single','verify')
    has('held','加上小鱼，仍用逐格比对')
  }
}
reset('repair')
reset('suite')
// An occupied folder and the correct delivery are independent conditions.
let orders=0
for(const memory of ['rich','short','vague','wrong'])for(const desk of ['flag','fish'])for(const check of ['place','order','late'])for(const op of ['save','reread']){
  reset('guard');set({memory,desk,check});press(op)
  const recovered=op==='reread'||memory==='rich'
  const proof=recovered||memory==='short',fish=recovered||memory==='vague'||desk==='fish'
  const goes=check==='late'||(proof&&(check==='place'||fish))
  const accepted=goes&&proof&&fish
  assert.equal(text('guard-note').includes('符合委托'),accepted)
  assert.equal(text('guard-note').includes('拦下'),!goes)
  assert.equal(text('folders').includes('原图已被替换'),!proof&&goes)
  has('folders','试样 '+(proof&&goes?1:0)+' 张')
  assert.equal(all('#be-folders svg').length,proof&&goes?2:1)
  if(proof&&goes)has('folders',fish?'小鱼背图':'小旗背图')
  if(!goes)has('guard-note',proof?'委托要 07 号':'母版不许改')
  const before=text('folders')
  press('reread')
  if(proof&&goes){
    if(check==='late')has('guard-note','多了 1 张')
    else has('guard-note','已有试样')
  }else if(!proof&&goes){
    has('guard-note','母版已被换成');no('guard-note','符合委托')
  }else has('guard-note','符合委托')
  has('requests','第 1 次')
  undo('guard');focused('reread');assert.equal(text('folders'),before)
  orders++
}
reset('guard');press('save');has('guard-note','品号不对')
for(const [k,x,y] of [['desk','fish','flag'],['check','late','place'],['memory','rich','short']]){
  const original=text('guard-note')
  pick(k,x);has('guard-note','尚未再写');pick(k,y);assert.equal(text('guard-note'),original)
}
set({desk:'fish',check:'late'});pick('desk','flag');has('guard-note','尚未再写')
pick('check','place');no('guard-note','尚未再写')
pick('memory','rich');has('guard-note','尚未再写')
press('reread');has('guard-note','打样夹已有试样')
press('return','reread');has('guard-note','符合委托')
const ticket=text('requests')
press('return');undo('guard');focused('return');assert.equal(ticket,text('requests'))
reset('guard');press('return');has('guard-note','无样可退')
set({memory:'wrong',check:'late'});press('save')
pick('check','order');press('reread','return')
has('folders','原图已被替换');has('folders','试样 0 张');has('requests','点货时已经发生')
reset('guard');focused('memory');assert.equal(text('requests'),'')
console.log('产物和试样核对',orders)

for(const step of [3,5,10])for(const inputs of ['free','after'])for(const book of ['new','old','none']){
  set({speed:step,inputs,book})
  for(const parallel of [false,true]){
    press(parallel?'parallel':'serial')
    const expected=parallel?2+12*step/10+4:20*step/10+4
    const missing=parallel&&inputs==='after'
    const valid=book==='new'&&!missing
    has('work-note',expected+' 秒后')
    has('work-note',valid?'通过改前审查':'审查退回')
    assert.equal(text('work-note').includes('还没有板宽'),missing)
    assert.equal(text('work-note').includes('缺少编号说明'),book==='none')
    assert.equal(text('work-note').includes('按 1 起算'),book==='old')
    const lines=all('#be-work-chart .be-track i')
    assert.equal(lines.length,parallel?4:3)
    assert(Math.abs(parseFloat(lines.at(-1).style.left)+parseFloat(lines.at(-1).style.width)-expected/24*100)<1e-7)
    assert(Math.abs(parseFloat(lines.at(-2).style.left)-(parallel?2:12*step/10)/24*100)<1e-7)
  }
}
const chart=text('work-chart')
pick('speed',5);has('work-note','新条件还没排');assert.equal(text('work-chart'),chart)
undo('work');focused('speed');assert.equal(el('speed').value,'10')
reset('work');assert.equal(text('work-chart'),'')

const bag=(...ids)=>press(...ids.map(i=>'bag-'+i))
const judge=v=>{pick('call',v);press('judge')}
const original=()=>{bag(0,3,1);judge('more');assert(shows('second'));focused('amend')}
press('judge');has('lock-note','三袋')
bag(1,0,2,3);has('lock-note','最多试三袋')
judge('more');has('lock-note','没有在这组三袋上丢')
press('clear');bag(0,3,5);judge('check');has('lock-note','按文字和按数字排序的结果相同')
press('clear');bag(3,0,1);judge('more');has('lock-note','标签次序');has('lock-note','处理办法与当前条件相符')
press('clear');bag(0,3,1);judge('machine');has('lock-note','你排的标签符合');has('lock-note','已经跑完')
judge('more');focused('amend');assert(shows('second'));assert(el('judge').disabled)
undo('lock');focused('judge');assert(!shows('second'));has('order','2 柜·甲 → 2 柜·丁 → 10 柜·乙')
press('judge')
const saved=text('original')
assert(el('bag-2').disabled)
for(const [changeId,expected,act] of [['last',[3,1],'more'],['lost',[0,3,1],'machine'],['four',[0,3,1],'handoff'],['other',[3,0,1],'more']]){
  pick('amend',changeId);assert.equal(el('call').value,'')
  assert(el('bag-2').disabled&&!el('bag-0').disabled)
  bag(...expected)
  judge('check');has('lock-note','你排的标签符合工单');no('lock-note','现在可以交验')
  judge(act);has('lock-note','仍然不能让第 4 稿直接送验')
  if(changeId==='lost'){has('lock-note','没有本次测试结果');no('lock-note','印出')}
  assert.equal(text('original'),saved)
}
pick('amend','first');judge('check');has('lock-note','还要按新工单');no('lock-note','印出')
bag(0,3,1);judge('check')
has('lock-note','按袋印还是按柜印');no('lock-note','现在可以交验')
bag(3);judge('more');has('lock-note','这份稿子与更正后的要求')
judge('check');has('lock-note','现在可以交验')
undo('lock');focused('judge');press('judge');has('lock-note','现在可以交验')
reset('lock');focused('bag-0')
assert(!shows('second'));assert.equal(text('original'),'')
for(let a=0;a<6;a++)for(let b=0;b<6;b++)for(let c=0;c<6;c++){
  if(new Set([a,b,c]).size!==3)continue
  bag(a,b,c);judge('more')
  const good=a===0&&b===3&&(c===1||c===4)
  assert.equal(shows('second'),good,`counter order ${a},${b},${c}`)
  press('lock-reset')
}
original()
const root=path.resolve(__dirname,'../../site')
for(const a of all('a')){
  const href=a.getAttribute('href')
  assert.match(href,/^#(source|learn)\//)
  const [type,k,v,anchor]=href.slice(1).split('/')
  const id=type==='source'?k:k+'-'+v,t=type==='source'?v:anchor
  if(id==='Goog-07'&&one('section#'+t))continue
  if(id==='MiniMax'&&t==='pair'){
    assert(fs.readFileSync(path.join(root,'minimax.js'),'utf8').includes('<section id="pair">')); continue
  }
  const source=fs.readFileSync(path.join(root,'library',id+'.js'),'utf8')
  assert(source.includes('"id":"'+t+'"')||source.includes('id=\\"'+t+'\\"'),'Missing '+href)
}
close()
console.log('Goog-07 OK · 4 boards, 60 test suites, 60 repair runs, test outages and resumption, 36 schedules, 120 counter orders, all corrections and local links')

