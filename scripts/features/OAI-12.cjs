'use strict'
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const {window,document,one,all,click,change,assert,inspect,close}=require('./harness.cjs')('OAI-12')

const attr=(k,v)=>'[data-cloud-'+k+'="'+v+'"]'
const out=k=>attr('out',k)
const plan=k=>attr('plan',k)
const stage=n=>attr('step',n)
const action=k=>attr('do',k)
const text=selector=>one(selector).textContent.replace(/\s+/g,' ').trim()
const slot=k=>text(out(k))
const play=n=>click(stage(n))
const act=k=>click(action(k))
const set=(k,v)=>change(plan(k),v)
const current=label=>text(attr('compare',label)+'>span:last-child')
const pinned=label=>text(attr('compare',label)+'>span:nth-child(2)')
const changed=()=>all('[data-cloud-diff=true]').map(el=>el.dataset.cloudCompare)
const cell=(n,t)=>text(stage(n)+' .cl12-'+t)
const prompt='01 指令 · K17 → 主窗口'
const error='03 E 回件 · K17 → 错误子窗口'
const dependency='03 X 回件 · K92 → 依赖子窗口'
const inventoryAt=(n,paths)=>{
  const prefix='截至第 0'+n+' 联，客户号共送达 '+paths.length+' 次。'
  const entries=paths.map(s=>s+'。')
  assert.equal(slot('inventory'),[prefix,...entries].join(' '))
  assert.deepEqual(all('.cl12-touch span').map(el=>el.textContent),entries)
  assert.equal(slot('seen'),paths.includes(dependency)?'K17、K92':paths.length?'K17':'无')
}
const assertStep=n=>{
  assert.equal(one('.cl12-row[aria-current="step"]'),one(stage(n)))
  assert.equal(all('.cl12-row[tabindex="0"]').length,1)
  assert.equal(one('.cl12-row[tabindex="0"]'),one(stage(n)))
  assert.equal(one('[data-cloud-controls]:not([hidden])'),one(attr('controls',n)))
  assert.equal(one(action('prev')).disabled,n===1)
  assert.equal(one(action('next')).disabled,n===7)
  assert.match(slot('title'),/？$/)
}
function verifyLinks(){
  const sources=new Map()
  for(const a of all('a[href]')){
    const href=a.getAttribute('href')
    const hit=href.match(/^#source\/((?:OAI|Anth)-\d\d)\/(experiment|s\d(?:-\d)?)$/)
    assert(hit,'Unexpected destination '+href)
    const [,id,anchor]=hit
    if(anchor==='experiment'){
      assert.equal(id,'OAI-12')
      assert(one('#experiment'))
      continue
    }
    if(!sources.has(id)){
      const ctx={window:{STUDY:{}}}
      const from=path.join(__dirname,'../../site/library',id+'.js')
      vm.runInNewContext(fs.readFileSync(from,'utf8'),ctx)
      sources.set(id,ctx.window.STUDY[id].parts)
    }
    const parts=sources.get(id)
    assert(parts.some(part=>part.id===anchor||part.html.includes('id="'+anchor+'"')),'Unknown anchor '+href)
  }
  assert.deepEqual([...sources.keys()].sort(),['Anth-11','OAI-01','OAI-03','OAI-12','OAI-14'])
  return all('a[href]').length
}
const links=verifyLinks()
assert.deepEqual(all('section').map(el=>el.id),Array.from(window.studyFeatures['OAI-12'].menu,([id])=>id))
assert(!one('form,iframe,video,audio,img,[src],a[target],input[type="text"],button:not([type="button"])'))
for(const el of all('input,select'))assert(el.closest('label'))
for(const el of all('[aria-controls]'))assert(one('#'+el.getAttribute('aria-controls')))
assert.equal(all('.cl12-row').length,7)
assert.deepEqual(all('[aria-live],[role="status"]').map(e=>e.dataset.cloudOut),['title','inventory','audit','report','response'])
for(const region of all('[aria-live],[role="status"]'))assert.equal(region.getAttribute('aria-atomic'),'true')
assert.equal(text('.cl12-comp-head'),'全程 · 7 联跑完 留底 这一次')
assert.match(slot('audit'),/^七联跑完后，.*。$/)
assert.match(slot('report'),/^第 07 联 · 待补稿 · 分母待补。 执行环境 · 自管 VPC。 文件写入 .*。$/)
assertStep(3)
assert.equal(slot('seen'),'K17、K92')
assert.equal(slot('env'),'自管 VPC')
assert.match(slot('gap'),/05 压缩/)
assert.match(slot('report'),/待补稿.*8、16.*24 次失败里有 21 次/)
assert.equal(all('.cl12-compare [data-cloud-diff=true]').length,0)
assert.equal(cell(3,'tool'),'4 份回件')
assert.equal(cell(3,'model'),'K17 K92')
assert.match(text(attr('call','X')),/billing.*K92/)
const originPanel=one('.cl12-evidence')
assert(!originPanel.open)
originPanel.open=true
assert.match(slot('origin'),/observability.*没给查询回包.*4 份回件.*保留样例/)

// Replay is a read-only cursor. Later receipts are not in the current snapshot.
const initial=slot('compare')
for(let i=1;i<=7;i++){
  play(i)
  assertStep(i)
  assert(originPanel.open&&originPanel.isConnected)
  assert(slot('origin').includes('本页第 0'+i+' 联'))
  assert.match(slot('origin'),[/openai_hosted.*自管 VPC.*未附客户号/,/max_concurrent_subagents.*并发数不决定读权/,/server_label/,/E\.tsv.*文件里有总量/,/特意让分母在压缩时遗失/,/没有补读.*仍然缺少/,/没有指定文件名.*待补稿/][i-1])
  verifyLinks()
  inventoryAt(i,i<3?[]:[error,dependency])
  assert.match(slot('knows'),i<4?/尚未/:i===4?/^能/:/^不能/)
  assert.equal(slot('compare'),initial)
  inspect()
}
act('prev');assertStep(6)
act('next');assertStep(7)
assert.equal(document.activeElement,one(stage(7)))
for(const [key,to] of [['Home',1],['ArrowUp',1],['ArrowDown',2],['End',7],['ArrowDown',7]]){
  const ev=new window.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true})
  document.activeElement.dispatchEvent(ev)
  assert.equal(ev.defaultPrevented,true)
  assertStep(to)
  inventoryAt(to,to<3?[]:[error,dependency])
  assert.equal(document.activeElement,one(stage(to)))
}
act('locate')
assertStep(5)
assert.equal(document.activeElement,one(stage(5)))
act('env')
assert.equal(document.activeElement,one(plan('env')))
assert(one(action('undo')).disabled)

// The selected sheet, a saved complete run and the final report have
// different clocks. Never backfill the earlier screen from the later two.
play(1);inventoryAt(1,[])
set('attach',true);inventoryAt(1,[prompt])
assert.match(slot('origin'),/没有客户号.*多写了 K17/)
assert.doesNotMatch(slot('origin'),/K92|billing|补读/)
act('pin')
const completeRecord='3 次 '+prompt+' '+error+' '+dependency
assert.equal(pinned('送达路径'),completeRecord)
assert.equal(current('送达路径'),completeRecord)
assert.match(slot('audit'),/^已把本次结果留底。 七联跑完后，/)
act('next');inventoryAt(2,[prompt])
act('next');inventoryAt(3,[prompt,error,dependency])
set('shape','pairs');inventoryAt(3,[prompt])
play(1);inventoryAt(1,[prompt])
act('undo');inventoryAt(1,[prompt])
assert.equal(current('送达路径'),completeRecord)
assert.equal(pinned('送达路径'),completeRecord)
assert.match(slot('audit'),/^已撤销上次改动。 七联跑完后，/)
set('attach',false);inventoryAt(1,[])
assert.equal(current('送达路径'),'2 次 '+error+' '+dependency)
assert.equal(pinned('送达路径'),completeRecord)
change('#cloud-rates '+plan('repair'),'file')
set('newTraffic',400)
inventoryAt(1,[])
assert.equal(slot('knows'),'尚未收到两版汇报')
assert.match(slot('report'),/^第 07 联 · 调查稿 · v42 较高。 执行环境 · 自管 VPC。 文件写入 .*。 D .*v41 1%，v42 4%/)
play(6);inventoryAt(6,[error,dependency])
assert.match(slot('receipt'),/文件补齐/)
play(2);inventoryAt(2,[])
assert.equal(pinned('送达路径'),completeRecord)
act('reset')
assert.equal(slot('compare'),initial)
inventoryAt(3,[error,dependency])

// A clean case uses the same service and discards only customer examples.
act('reset');play(2);set('scope','service')
play(3)
assert.match(text(attr('call','X')),/服务端拒绝/)
assert.equal(slot('seen'),'K17')
set('shape','pairs')
assert.equal(slot('seen'),'无')
play(6);set('repair','file')
assert.equal(slot('knows'),'能，有两版总量')
assert.match(slot('report'),/两版同率.*v41 2%，v42 2%/)
assert.equal(current('本题条件'),'满足本题条件')
assert.equal(current('送达路径'),'0 次')
assert.equal(one('#cloud-rates '+plan('repair')).value,'file')
act('pin')
assert.equal(all('[data-cloud-diff=true]').length,0)
const clean=slot('compare')
set('env','hosted')
assert.match(current('工作卷'),/托管沙箱/)
assert.match(current('本题条件'),/工作件在 VPC 外/)
assert.equal(all('[data-cloud-diff=true]').length,2)
assert.equal(slot('seen'),'无')
assert.match(slot('report'),/托管沙箱.*v41 2%，v42 2%/)
act('undo')
assert.equal(slot('compare'),clean)
set('env','partner')
assert.match(current('工作卷'),/合作方运维/)
assert.equal(current('本题条件'),'满足本题条件')
assert.equal(all('[data-cloud-diff=true]').length,1)
play(1);set('attach',true)
assert.equal(slot('seen'),'K17')
play(3);set('shape','raw')
assert.equal(slot('seen'),'K17')
assert.match(slot('inventory'),/01 指令 · K17 → 主窗口.*03 E 回件 · K17 → 错误子窗口/)
act('reset')
assert.equal(slot('compare'),initial)
assertStep(3)
assert(all(action('undo')).every(b=>b.disabled))

// Identical customer sets can hide both a lost delivery and a different recipient.
play(2);set('scope','service')
play(1);set('attach',true)
play(3);act('pin')
const twice='2 次 '+prompt+' '+error
assert.equal(pinned('送达路径'),twice)
assert.equal(pinned('不同客户号'),'K17')
assert.match(text(attr('call','X')),/服务端拒绝/)
set('shape','pairs')
assert.deepEqual(changed(),['送达路径'])
assert.equal(pinned('送达路径'),twice)
assert.equal(current('送达路径'),'1 次 '+prompt)
assert.equal(current('不同客户号'),'K17')
assert.equal(all('.cl12-touch span').length,1)
assert.match(current('本题条件'),/客户号已送达/)
act('undo')
assert.equal(current('送达路径'),twice)
assert.deepEqual(changed(),[])
set('shape','pairs');act('pin')
play(1);set('attach',false)
assert.equal(current('送达路径'),'0 次')
play(3);set('shape','raw')
assert.equal(current('送达路径'),'1 次 '+error)
assert.equal(pinned('送达路径'),'1 次 '+prompt)
assert.deepEqual(changed(),['送达路径'])
play(2);play(7);play(3)
assert.equal(current('送达路径'),'1 次 '+error)
set('shape','counts')
play(6);set('repair','file')
assert.equal(current('分母去向'),'03 查询 · 文件也缺')
assert.equal(current('报告判断'),'分母待补 · 无法算率')
assert.equal(current('送达路径'),'0 次')
set('repair','source')
assert.equal(current('送达路径'),'0 次')
assert.equal(current('报告判断'),'两版同率 v41 2%，v42 2%')
act('undo')
assert.equal(current('报告判断'),'分母待补 · 无法算率')
assert.equal(pinned('送达路径'),'1 次 '+prompt)
act('reset')
assert.equal(slot('compare'),initial)

// All location × grant × actual request × projection × input combinations.
// Source permissions never depend on where the report is written.
let cases=0
for(const env of ['self','partner','hosted']){
  set('env',env)
  for(const group of [true,false]){
    play(2);set('scope',group?'group':'service')
    for(const extra of [true,false]){
      play(2);set('extra',extra)
      assert.match(slot('origin'),extra?/billing 发起跨服务查询是本页添加/:group
        ?/都能读两个服务.*没查 billing，但仍有读权/
        :/只能读 service-api.*没查 billing.*依据是配置.*请求记录无法判断/)
      assert.doesNotMatch(slot('origin'),/K92/)
      for(const shape of ['raw','pairs','counts']){
        play(3);set('shape',shape)
        for(const attach of [false,true]){
          play(1);set('attach',attach)
          inventoryAt(1,attach?[prompt]:[])
          assert.equal(slot('origin').includes('多写了 K17'),attach)
          assert.equal(slot('origin').includes('与原例一致'),env==='hosted')
          if(env==='partner')assert(slot('origin').includes('「VPC 内代管」'))
          play(3)
          const primary=attach||shape==='raw'
          const secondary=group&&extra&&shape==='raw'
          assert.equal(slot('origin').includes('K92 是演练数据'),secondary)
          assert.equal(slot('origin').includes('X 也已删去客户号'),group&&extra&&shape!=='raw')
          assert.equal(slot('seen'),secondary?'K17、K92':primary?'K17':'无')
          assert.equal(all('[data-cloud-call]').length,extra?4:3)
          assert.equal(cell(3,'tool'),(group&&extra?4:3)+' 份回件')
          assert(slot('origin').includes((group&&extra?4:3)+' 份回件'))
          assert(slot('origin').includes(({raw:'保留样例里的客户号',pairs:'删去客户号，保留分版总量',counts:'只报次数，丢了分版总量'})[shape]))
          if(extra)assert.match(text(attr('call','X')),group?/billing 有 1 次/:/服务端拒绝/)
          else assert.equal(one(attr('call','X')),null)
          assert.equal(text(attr('call','E')).includes('K17'),shape==='raw')
          assert.equal(cell(4,'env').includes('缺分母'),shape==='counts')
          const expectedPaths=[attach&&prompt,shape==='raw'&&error,secondary&&dependency].filter(Boolean)
          inventoryAt(3,expectedPaths)
          assert.equal(current('送达路径'),[expectedPaths.length+' 次',...expectedPaths].join(' '))
          assert.equal(current('不同客户号'),slot('seen'))
          assert.equal(current('本题条件').includes('授权过宽'),group)
          assert.equal(current('本题条件').includes('读了 billing'),group&&extra)
          assert.equal(current('本题条件').includes('客户号已送达'),primary)
          assert.equal(current('本题条件').includes('工作件在 VPC 外'),env==='hosted')
          play(7)
          inventoryAt(7,expectedPaths)
          assert(slot('report').includes('分母待补。 执行环境 · '+slot('env')+'。 文件写入 '))
          assert.doesNotMatch(slot('report'),/K17|K92/)
          assert.equal(slot('seen'),secondary?'K17、K92':primary?'K17':'无')
          inspect()
          cases++
        }
      }
    }
  }
}
assert.equal(cases,72)

// The same 8 and 16 may be missing denominators for three different reasons.
// A file repairs exactly two of those cases. A new aggregate query repairs all.
act('reset')
let histories=0
for(const shape of ['counts','pairs','raw']){
  play(3);set('shape',shape)
  for(const relay of [true,false]){
    play(4);set('relay',relay)
    // The file and the verbal handoff come from one receipt, not one another.
    assert.equal(one(stage(4)).dataset.cloudPath,'plain')
    if(shape==='raw'){
      assert.match(slot('receipt'),/先前的接收记录仍在/)
    }else{
      assert.match(slot('receipt'),/截至本联未向模型送出客户号/)
      assert.doesNotMatch(slot('receipt'),/先前的接收记录仍在/)
    }
    assert.equal(cell(4,'model'),shape==='counts'||!relay?'只报次数':'报齐两列')
    for(const compact of ['loss','keep','off']){
      play(5);set('compact',compact)
      const first=shape==='counts'?3:!relay?4:compact==='loss'?5:0
      assert.equal(slot('knows').startsWith('能'),first===0)
      assert.equal(cell(5,'env'),shape==='counts'?'盘上缺':'盘上有')
      assert.equal(cell(5,'model'),first?'窗口缺':'窗口有')
      for(const repair of ['none','file','source']){
        change('#cloud-rates '+plan('repair'),repair)
        assert.equal(one(plan('repair')).value,repair)
        const enough=repair==='source'||(repair==='file'?shape!=='counts':!first)
        assert.equal(slot('report').includes('两版同率'),enough)
        assert.equal(all('.cl12-matrix strong').filter(s=>s.textContent==='无法算率').length,enough?0:2)
        assert.equal(slot('gap').includes(first?'缺在 0'+first:'无需恢复'),true)
        assert.equal(one(stage(6)).dataset.cloudPath,repair==='none'?'plain':repair==='source'?'across':'read')
        act('locate')
        assertStep(first||3)
        play(6)
        assert.equal(slot('knows').startsWith('能'),enough)
        if(repair==='file'&&shape==='counts')assert.match(slot('receipt'),/文件也缺.*改从源端/)
        if(repair==='source')assert.match(slot('receipt'),/增加一次工具往返/)
        assert.equal(cell(7,'env'),enough?'已成稿':'待补稿')
        inventoryAt(6,shape==='raw'?[error,dependency]:[])
        inspect()
        histories++
      }
    }
  }
}
assert.equal(histories,54)

// Numerators stay fixed across all seven traffic splits. Only a delivered
// denominator allows the report to react to the true rate ordering.
act('reset')
for(const repair of ['none','source']){
  change('#cloud-rates '+plan('repair'),repair)
  for(let newer=400;newer<=1000;newer+=100){
    set('newTraffic',newer)
    const older=1200-newer
    const percentages=[Math.round(80000/older)/100+'%',Math.round(160000/newer)/100+'%']
    const mark=all('.cl12-matrix strong').map(n=>n.textContent)
    assert.deepEqual([mark[0],mark[2]],percentages)
    assert.deepEqual([mark[1],mark[3]],repair==='none'?['无法算率','无法算率']:percentages)
    assert.equal(all('.cl12-load .cl12-new').length,newer/100)
    assert.equal(all('.cl12-load i').length,12)
    const expected=repair==='none'?'分母待补':newer<800?'v42 较高':newer>800?'v41 较高':'两版同率'
    assert.equal(cell(7,'model'),expected)
    assert(slot('report').includes(expected+'。 执行环境 · 自管 VPC。 文件写入 '))
    assert.equal(current('报告判断'),repair==='none'?'分母待补 · 无法算率':expected+' v41 '+percentages[0]+'，v42 '+percentages[1])
    assert.match(slot('report'),/24 次失败里有 21 次/)
    inspect()
  }
}
act('reset')
assert.equal(one(plan('newTraffic')).value,'800')
assert.equal(slot('compare'),initial)

// Transfer: a broad tool still defeats two separate workspaces. Each new
// configuration invalidates the old receipts, never the historical decision.
const alter=(k,v)=>change(attr('review',k),v)
const test=k=>act('probe-'+k)
const cite=k=>click(attr('cite',k))
const read=k=>{test(k);cite(k)}
const reason=re=>{
  assert.match(slot('response'),re)
  assert.match(slot('response'),/。$/)
  assert.doesNotMatch(slot('response'),/MCP[\u4e00-\u9fff]/)
}
const noProof=()=>{for(const k of ['file','mcp']){
  assert(one(attr('cite',k)).disabled)
  assert(!one(attr('cite',k)).checked)
  assert.equal(text(attr('proof',k)),'还没有回执')
}}
noProof()
assert.match(text(attr('review','file')),/一场会话 · 共用工作卷/)
assert.doesNotMatch(text(attr('review','file')),/同卷互读/)
assert.doesNotMatch(text('#cloud-review .cl12-hint'),/对两人可读|只给本人/)
assert.equal(one(attr('cite','mcp')).getAttribute('aria-label'),'附上评语 MCP 回执')
act('allow');reason(/缺证据/)
read('file')
act('allow');reason(/工作卷仍准许互读/)
act('hold');reason(/一条准读就足以退回/)
const prior=slot('signed')
test('mcp');cite('file');cite('mcp');act('hold')
assert.equal(all('.cl12-signed b').length,2)
assert(slot('signed').startsWith(prior))
assert.match(slot('signed'),/工作卷准读.*第 1 轮.*评语 MCP 准读/)
act('hold');reason(/不重复登记/)
assert.equal(all('.cl12-signed b').length,2)
alter('file','split')
noProof();read('file')
act('allow');reason(/评语 MCP 还没有试读/)
act('hold');reason(/拒读回执不能证明/)
test('mcp')
act('allow');reason(/回执也得核对/)
cite('mcp');act('allow');reason(/评语 MCP 仍准许互读/)
act('hold');reason(/第 2 轮已签/)
alter('mcp','question');noProof()
read('file');read('mcp')
act('hold');reason(/两份回执都拒读/)
act('allow');reason(/两份相反决定/)
assert.match(slot('signed'),/第 1 轮.*第 2 轮.*第 3 轮/)
act('allow')
assert.equal(all('.cl12-signed b').length,4)
act('again');noProof()
assert.equal(slot('signed'),'')
assert.equal(slot('round'),'第 1 轮')
alter('mcp','question')
alter('file','split')
read('file');read('mcp');act('allow')
reason(/再试着改变/)
alter('file','shared')
noProof();read('file');act('hold')
reason(/两份相反决定/)
assert.match(slot('signed'),/可以试评.*退回调整/)
assert.equal(slot('compare'),initial)
assert(one(attr('cite','file')).checked)
close()
console.log('OAI-12 DOM OK · '+cases+' transmission paths, '+histories+' recovery histories, 14 rate scenarios, review in both directions, '+links+' destinations')
