'use strict'
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const root=path.resolve(__dirname,'../..')
const read=file=>fs.readFileSync(path.join(root,file),'utf8')
const {host,window,document,one,all,click,change,inspect,assert,close}=require('./harness.cjs')('0-4')
const field=k=>one('[name="tb-'+k+'"]')
const btn=k=>one('[data-tb-act="'+k+'"]')
const out=k=>one('[data-tb-out="'+k+'"]')
const txt=n=>n.textContent.trim().replace(/\s+/g,' ')
const see=k=>txt(out(k))
const has=(k,re)=>assert.match(see(k),re,k+' '+see(k))
const absent=(k,re)=>assert.doesNotMatch(see(k),re,k+' '+see(k))
const opened=n=>n&&!n.disabled&&!n.closest('[hidden]')&&n.getAttribute('aria-disabled')!=='true'
const pick=k=>btn(k).getAttribute('aria-pressed')==='true'
const next=()=>!one('[data-tb-next]').hidden
function choose(k,v){
  const n=field(k)
  assert(opened(n),'field unavailable '+k)
  const get=()=>n.type==='checkbox'?n.checked:n.value
  if(get()===v)return
  n.focus()
  change(n,v)
  assert.equal(get(),v,k+' wrong input')
  assert.equal(document.activeElement,n,k+' focus')
  assert.equal(field(k),n,k+' replaced')
}
function go(...keys){
  for(const k of keys){
    const b=btn(k)
    assert(opened(b),'button unavailable '+k)
    b.focus()
    click(b)
    assert(!document.activeElement.closest('[hidden]'),k+' hidden focus')
    assert.notEqual(document.activeElement,document.body,k+' lost focus')
    if(k.endsWith('-reset')){
      const zone=b.closest('[data-tb-scope]')
      assert.equal(document.activeElement,zone.querySelector('input,select,button'))
      assert(!opened(btn(k.replace('reset','undo'))))
    }
  }
}
let scrolled
window.HTMLElement.prototype.scrollIntoView=function(o){if(o?.block==='center')scrolled=this}
const options=k=>Array.from(field(k).options,x=>x.value)
const items=['slip','batch','graph','price','skill','ledger','archive','night']
const saveControls=()=>all('[name]').map(n=>n.type==='checkbox'?n.checked:n.value)
const initial=saveControls()
assert.equal(host.querySelectorAll('section').length,7)
assert.equal(new Set(all('[name]').map(n=>n.name)).size,initial.length)
assert.equal(new Set(all('[data-tb-act]').map(n=>n.dataset.tbAct)).size,all('[data-tb-act]').length)
for(const k of items)assert(!opened(btn(k+'-undo')))
for(const k of ['slip-result','batch-result','batch-paper','price-result','math','mail-result','receipt','diff','trial','new-result'])assert.equal(see(k),'',k)
assert.doesNotMatch(host.textContent,/十一月通车|R58|R31|周五开航|末班车九点/)
assert(!next())
for(const f of all('details')){
  const summary=f.querySelector('summary')
  summary.focus()
  click(summary);assert(f.open)
  click(summary);assert(!f.open)
  assert.equal(document.activeElement,summary)
}
// The display preserves the original source: this includes blank lines and
// list markers, rather than a normalised whitespace comparison.
const sym=read('raw/openai/oai-06-codex-orchestration-symphony.md').split('\n')
const quote=read('raw/openai/oai-12-introducing-agents-api.md').split('\n')
assert.deepEqual(all('.tb-source-lines code').map(n=>n.textContent),sym.slice(404,408).map(t=>t||'〔空行〕'))
for(const ix of [120,1484])assert.equal(sym[ix-1],String.fromCharCode(96).repeat(4))
assert.equal(sym[1224],String.fromCharCode(96).repeat(3)+'json')
assert.equal(sym[1227],String.fromCharCode(96).repeat(3))
const companies=Array.from({length:8},(_,i)=>{
  assert.equal(quote[43+i*6],(i+1)+' of 8')
  return quote[47+i*6].split(', ').at(-1)
})
assert(read('site/features/0-4.js').includes('const names='+JSON.stringify(companies).replaceAll('"',"'")))
function verifyReferences(){
  const evidence={
    '0-4/sec-4-1':/ACI/,'0-4/sec-4-2':/MCP/,'0-4/sec-4-3':/Skill/,'0-4/sec-4-4':/采集/,
    '2-3/sec-3-1':/ACI/,'2-3/sec-3-2':/成本/,'1-10/sec-10-2':/相邻/,'1-10/sec-10-4':/试点/,
    'Anth-01/s2-3':/路径/,'Anth-05/s2-3':/工具/,'Anth-05/s3-2':/67\.4%/,
    'Anth-06/s2-4':/Examples/,'Anth-06/s2-2':/Tool Search/,'Anth-06/s3-2':/Tool Search|72,000|77\.2/,'Anth-06/s6':/88\.7%/,
    'Anth-07/s3-1':/150,000/,'Anth-08/s3-2':/100/,'Anth-21/s2-3':/单一用途|窄/,'Anth-22/s2-3':/技能|Skill/,
    'Anth-23/s2-4':/verify/,'OAI-03/s3-1':/73%/,'OAI-04/s2-3':/托管/,'OAI-04/s2-6':/元数据/,
    'OAI-06/s3-2':/SPEC\.md|规范/,'OAI-09/s2-5':/test-04|负向/,'OAI-12/s3-1':/Ciridae/,
    'DS-01/s2-2':/极简/,'DS-03/s3-2':/58\.94%/,'DS-04/s3-1':/DeepSWE/,'DS-09/s2-4':/权限/,'DS-17/s3-1':/72\.6/,
    'MiniMax/s2-3':/PTC/,'MiniMax/s3-1':/43\.8%/,'MiniMax/s2-2':/容许的损失|非劣/,'MiniMax/s2-5':/285/
  }
  const visited=new Set(),ctx={window:{STUDY:{}}}
  for(const a of all('a')){
    assert.match(a.hash,/^#(?:source\/[^/]+\/s[\d-]+|learn\/[0-2]\/\d+\/sec-\d+-\d+)$/)
    const [,id,n,section]=a.hash.split('/')
    const name=section?id+'-'+n:id,part=section||n,key=name+'/'+part
    assert(evidence[key],a.hash)
    if(!ctx.window.STUDY[name])vm.runInNewContext(read('site/library/'+name+'.js'),ctx)
    const p=ctx.window.STUDY[name].parts.find(v=>v.id===part||v.id===part.split('-')[0])
    assert(p,a.hash)
    const block=document.createElement('div')
    block.innerHTML=p.html
    let content=p.label+' '+txt(block)
    if(p.id!==part){
      const start=block.querySelector('#'+part)
      assert(start?.matches('h3,h4'),a.hash)
      content=txt(start)
      for(let n=start.nextElementSibling;n&&n.tagName!==start.tagName;n=n.nextElementSibling)content+=txt(n)
    }
    assert.match(content,evidence[key],a.hash)
    visited.add(key)
  }
  assert.equal(visited.size,Object.keys(evidence).length)
  return visited.size
}
const refs=verifyReferences()
// No-ID failures are about the return schema. A second request is not a
// replay of the corresponding row from any previous projection.
btn('rowA').getBoundingClientRect=()=>({top:400,bottom:window.innerHeight-30})
go('rowA');assert.equal(scrolled,btn('rowA'));has('slip-result',/只接受录音单号/)
choose('key',true);go('rowA');has('slip-result',/R31.*没有版别/)
choose('use',true);go('rowA');has('slip-result',/资料版/)
go('rowB','save-slip');has('slip-memo',/可交.*R58/)
const pin=see('slip-memo')
go('turn');assert.equal(see('slip-result'),'')
go('rowB');has('slip-result',/R31/)
assert.equal(see('slip-memo'),pin)
go('slip-undo','slip-undo')
assert(pick('rowB')&&!pick('turn'));has('slip-result',/十一月通车/)
let slips=0
for(const rev of [false,true]){
  if(rev)go('turn')
  for(const need of options('need'))for(let n=0;n<8;n++){
    choose('need',need)
    ;['use','frame','key'].forEach((k,i)=>choose(k,!!(n&(1<<i))))
    for(const action of ['rowA','rowB','total']){
      go(action)
      const target=(action==='rowA')===rev
      if(action==='total')has('slip-result',need==='count'?/两版共 2 处/:/次数回答不了/)
      else if(!(n&4))has('slip-result',need==='count'?/不必补单号.*报处数/:/录音室没法接单/)
      else if(need==='count')has('slip-result',/计数看/)
      else if(!(n&1))has('slip-result',/没有版别/)
      else if(!target)has('slip-result',/资料版/)
      else if(need==='where'&&!(n&2))has('slip-result',/保留时码/)
      else has('slip-result',need==='where'?/R58.*00:18:04.*建议/:/R58.*建议/)
      slips++
    }
  }
}
assert.equal(slips,144)
go('slip-reset');assert.equal(see('slip-memo'),'');assert(!opened(btn('save-slip')));inspect()

let batches=0
go('run-batch','save-batch')
absent('batch-compare',/两次|差额/);assert(!opened(btn('save-batch')))
go('run-batch');has('batch-compare',/两次都能交核对单.*差额 0/)
go('batch-undo');absent('batch-compare',/两次|差额/)
for(const entry of options('entry'))for(const sample of options('sample'))for(const via of options('via'))for(const unsigned of [false,true]){
  choose('entry',entry);choose('sample',sample);choose('via',via);choose('unsigned',unsigned)
  go('run-batch')
  const raw=via==='raw',bad=sample==='bare'
  const payload=out('batch-paper').querySelector('.tb-mail')
  if(entry==='miss'){
    assert(!payload);has('batch-paper',/1 次模型请求 · 0 次查单尝试/);has('batch-result',/四份都没查/)
    absent('batch-result',/可以交|未签/)
  }else{
    const trips=(raw?4:1)+Number(entry==='index')+Number(bad)
    assert(see('batch-paper').includes(trips+' 次模型请求 · '+(4+Number(bad))+' 次查单尝试'))
    assert.equal(see('batch-paper').includes('第一次传了'),bad)
    assert(payload)
    const result=txt(payload)
    assert.equal(payload.querySelectorAll('li').length,raw?4:via==='count'?1:3)
    if(via==='count'){
      assert.doesNotMatch(result,/R[0-9][0-9]|周五|末班车/)
      has('batch-result',/请把差异行交出来/)
    }else{
      assert.equal(result.includes('R62'),raw)
      assert.equal(result.includes('R94'),raw)
      assert.match(result,/R46.*周五开航.*R73/)
      assert.equal(result.includes('末班车九点'),!unsigned)
      has('batch-result',unsigned?/单列待核.*可以交.*尚未签齐/:/四份都已签字.*可以交/)
      has('batch-compare',unsigned?/签字条件不同/:/两次都能交核对单/)
    }
  }
  if(via==='count'||entry==='miss')has('batch-compare',/不能只比请求次数/)
  batches++
}
go('batch-undo');assert.equal(see('batch-paper'),'')
go('batch-reset');assert(!opened(btn('save-batch')));inspect()
for(const [lane,expected] of [['tools',/3,500 − 72,000.*−95\.1%/],['free',/191,300 − 122,800.*\+55\.8%/],['used',/8,700 − 77,200.*−88\.7%/]]){
  choose('lane',lane);has('graph',expected)
  for(const bar of all('.tb-window')){
    const widths=Array.from(bar.querySelectorAll('i'),n=>parseFloat(n.style.width))
    assert(Math.abs(widths.reduce((a,b)=>a+b)-100)<1e-8)
    const pos=bar.querySelector('em').style
    assert(Math.abs(parseFloat(pos.width)-(lane==='used'?widths[0]+widths[1]:lane==='tools'?widths[1]:widths[2]))<1e-8)
    assert(Math.abs(parseFloat(pos.left)-(lane==='used'?0:lane==='tools'?widths[0]:widths[0]+widths[1]))<1e-8)
  }
}
go('graph-undo');assert.equal(field('lane').value,'free');go('graph-reset')
let prices=0
for(const base of options('base'))for(const cap of options('limit'))for(const lower of options('bound')){
  choose('base',base);choose('limit',cap);choose('bound',lower)
  assert.equal(see('price-result'),'')
  assert.equal(see('math'),'')
  const direct=base==='full'
  has('comparison',direct?/1,016.*545.*13.3.*16.8.*−43\.8%.*−0\.5 到 \+10\.5/:/613.*545.*18.0.*16.8†.*−11\.6%.*−3\.5 到 \+5\.5.*未达到统计显著/)
  const good=lower==='five'&&(cap==='four'||!direct)
  for(const answer of ['yes','no']){
    go(answer)
    assert.equal(all('.tb-equation').length,3)
    has('math',direct?/\+3\.5 次.*−46\.4%/:/−1\.2 次.*−11\.1%/)
    assert.equal(see('price-result').includes('判断有据'),(answer==='yes')===good)
    assert.equal(see('price-result').includes('不能确认提高'),lower==='zero')
    assert.equal(see('price-result').includes('超过你定的上限'),direct&&cap==='flat')
    prices++
  }
}
go('price-reset','yes');choose('base','bare')
has('last-price',/全量内联.*\+3\.5.*−43\.8%.*应暂缓/)
go('price-undo');assert(pick('yes'));has('price-result',/再看签字条件/)
go('price-reset');assert(!pick('yes')&&!pick('no'))
let letters=0
assert.doesNotMatch(txt(one('#booth-skill')),/只讲解|戊写出/)
assert.deepEqual(options('omit'),['none','layout'])
go('extra','skill-undo')
assert.doesNotMatch(txt(one('#booth-skill')),/只讲解/)
for(const extra of [false,true]){
  if(extra){go('extra');assert(!opened(btn('extra')));has('mail',/只讲解/);assert.equal(see('mail-result'),'')}
  for(const rule of options('rule'))for(const omit of options('omit'))for(const method of options('method')){
    choose('rule',rule);choose('omit',omit);choose('method',method)
    go('run-skill')
    const flow=Array.from(out('mail-result').querySelectorAll('.tb-reads strong'),n=>parseInt(txt(n),10))
    const hits=({named:1,literal:2,broad:3})[rule]
    const layout=rule!=='named'&&['none','explain'].includes(omit)
    const explain=extra&&['none','layout'].includes(omit)
    const wrong=Number(layout)+Number(explain)
    const done=method==='slip'?hits:0
    assert.deepEqual(flow,[extra?5:4,hits+wrong,hits,done])
    assert(see('skill-result').includes('漏读 '+(3-hits)+' 封，误读 '+wrong+' 封'))
    assert.equal(see('skill-result').includes('丁提到了字幕'),layout)
    assert.equal(see('skill-result').includes('戊写出了技能名'),explain)
    if(method==='write')has('mail-result',/工具拒绝改片/)
    if(method==='time')has('mail-result',/时码无法定位/)
    if(done===3&&!wrong)has('skill-result',/另找新来信/)
    letters++
  }
}
go('skill-reset');assert.equal(all('.tb-mailbag li').length,4);assert(opened(btn('extra')))
assert.doesNotMatch(txt(one('#booth-skill')),/只讲解/)
go('run-skill','extra');has('last-mail',/四封/);go('skill-undo')
assert.equal(all('.tb-mailbag li').length,4);has('skill-result',/漏读 1 封，误读 1 封/)
go('skill-reset');inspect()
let budgets=0
go('pin-ledger');has('ledger-compare',/多花 1,000/)
choose('book','two');has('ledger-result',/刚好打平.*至少完成 3 单/);has('balances',/0\.5% 高于 0\.24%/)
choose('book','four');has('ledger-result',/净省 2,000/);has('ledger-compare',/多花 1,000/)
go('ledger-undo');has('ledger-result',/刚好打平/)
for(const book of options('book'))for(const load of options('load'))for(const weight of options('weight'))for(const fixed of options('fixed'))for(const saving of options('saving')){
  choose('book',book);choose('load',load);choose('weight',weight);choose('fixed',fixed);choose('saving',saving)
  const n=({one:1,two:2,four:4,lost:0})[book]
  const h=load==='lazy'?12:285
  const price=h*(weight==='cached'?80:400)+(fixed==='paid'?1040:0)
  const net=(saving==='high'?n*1000:0)-price
  const expected=net===0?'刚好打平':(net>0?'净省 ':'多花 ')+Math.abs(net).toLocaleString('en-US')
  assert(see('ledger-result').includes(expected),expected+' '+see('ledger-result'))
  if(saving==='none'){
    has('balances',/不能用零作除数/);absent('balances',/Infinity|NaN|高于/)
  }else{
    const threshold=h*(weight==='cached'?0.02:0.1)
    assert(see('balances').includes(Number(threshold.toFixed(2)).toString()+'%'))
    assert(see('ledger-result').includes('至少完成 '+(Math.floor(price/1000)+1)+' 单'))
    assert.equal(see('ledger-result').includes('至多完成四单'),price>=4000)
  }
  budgets++
}
go('ledger-reset');has('ledger-result',/多花 1,000/);assert.equal(see('ledger-compare'),'')
let archives=0
assert.match(txt(one('.tb-source-lines figcaption')),/1225–1228.*三个反引号/)
assert.doesNotMatch(txt(one('#booth-archive')),/四个反引号|1484/)
assert(!opened(btn('peek')))
for(const line of options('line'))for(const fence of options('fence'))for(const cards of options('cards')){
  choose('line',line);choose('fence',fence);choose('cards',cards)
  assert.equal(see('receipt'),'')
  assert.equal(see('diff'),'')
  go('test-export')
  const failures=Number(line!=='column')+Number(fence!=='four')+Number(cards!=='bykey')
  if(failures)assert(see('archive-result').includes('还有 '+failures+' 项待改'))
  else has('archive-result',/这组样本通过/)
  go('peek')
  assert(!opened(btn('peek')))
  has('diff',/120 与 1484 行.*四个反引号/)
  has('diff',line==='joined'?/第 405 行/:line==='strip'?/第 406 行.*1\. Explicit.*导出为 \. Explicit/:/四行逐字一致/)
  has('diff',cards==='first'?/第 2 条应是 Long Lake.*没有这一条/:cards==='swap'?/第 2 条应是 Long Lake.*deepsense\.ai/:/8 项均按原编号/)
  has('receipt',fence==='three'?/提前合上外层/:/两层可区分/)
  archives++
}
go('archive-undo');assert.equal(see('diff'),'');has('archive-result',/样本通过/)
go('archive-reset');assert.equal(see('prior-export'),'');inspect()
// Without a justified sheet there is no permission to answer a later notice.
go('sign')
assert(!next())
let originals=0
for(const delivery of options('delivery').slice(1))for(const order of options('order').slice(1))for(const evidence of options('evidence').slice(1)){
  choose('delivery',delivery);choose('order',order);choose('evidence',evidence);go('sign')
  const valid=delivery==='positions'&&order==='a'&&evidence==='bycam'
  assert.equal(next(),valid)
  if(delivery==='joined')has('trial',/两台合起来/)
  if(delivery==='photos')has('trial',/原片不准离站/)
  if(delivery==='count')has('trial',/不知道重拍哪一帧/)
  if(delivery==='positions'&&order==='a'&&evidence==='sum')has('trial',/意见可以保留/)
  if(!valid)assert.equal(see('signed'),'')
  originals++
}
choose('delivery','positions');choose('order','a');choose('evidence','bycam')
go('sign')
assert(next()&&!opened(btn('sign')))
assert.equal(see('new-result'),'')
const optionsAccepted={open:['hold','gap'],late:['only','receipt'],totals:['safe','newbrief'],duplicate:['both','repeat'],adjacent:['both','other']}
let replays=0,accepted=0
for(const update of options('update')){
  choose('update',update)
  assert.equal(field('advice').value,'')
  assert.equal(field('reason').value,'')
  const [response,basis]=optionsAccepted[update]
  assert(see('notice').length>12)
  if(update==='duplicate')has('notice',/02.*同一张/)
  if(update==='adjacent')has('notice',/03.*昨夜/)
  for(const a of options('advice').slice(1))for(const b of options('reason').slice(1)){
    choose('advice',a);choose('reason',b);go('revise')
    if(a!==response)has('new-result',/^还不能这样交/)
    else if(b!==basis)has('new-result',/意见可以保留|意见对了/)
    else {has('new-result',/^可以交班/);accepted++}
    assert.equal(all('[data-tb-out=signed] li').length,accepted)
    replays++
  }
}
assert.equal(accepted,5)
assert.equal(replays,150)
const booked=see('signed')
choose('update','totals')
choose('advice','safe');choose('reason','newbrief');go('revise','revise')
assert.equal(see('signed'),booked)
choose('order','c');assert(!next()&&!see('signed'));click(btn('revise'))
assert.equal(see('signed'),'')
go('night-undo');assert(next());assert.equal(see('signed'),booked)
// Simulate a reader leaving the article for a source and returning. The
// shared router restores the original node if mount has no disposal hooks.
const parent=host.parentElement
host.remove();parent.append(host)
assert.equal(see('signed'),booked);assert(next())
choose('update','open');assert(!see('new-result'))
choose('advice','hold');choose('reason','gap');go('revise')
has('new-result',/甲已经封卷/)
go('run-batch','save-batch')
const batchReceipt=see('batch-compare')
go('night-reset')
assert.equal(see('batch-compare'),batchReceipt)
go('batch-reset')
assert.deepEqual(saveControls(),initial)
for(const z of items)assert(!opened(btn(z+'-undo')))
assert(!next())
inspect()
close()
console.log('0-4 OK · '+refs+' anchors · '+slips+' return formats and tasks · '+batches+' batches · '+prices+' pilot decisions · '+letters+' Skill runs · '+budgets+' ledgers · '+archives+' archive exports · '+originals+' initial sheets · '+replays+' revised decisions')
