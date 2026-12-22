'use strict'
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const {host,document,all,one,click,change,assert,inspect,close}=require('./harness.cjs')('DS-19')
const library=path.resolve(__dirname,'../../site/library')
const get=id=>{
  const c={window:{STUDY:{}}}
  vm.runInNewContext(fs.readFileSync(path.join(library,id+'.js'),'utf8'),c)
  return c.window.STUDY[id]
}
const source=get('DS-19')
assert.equal(source.handbook.length,133)
assert.deepEqual(all('section').map(s=>s.id),['experiment','wood-turn','wood-entry','wood-job','wood-match'])
for(const a of all('a')){
  const href=a.getAttribute('href')
  const parts=href.split('/')
  const id=parts[0]==='#learn'?parts[1]+'-'+parts[2]:parts[1]
  const anchor=parts.at(-1)
  if(id==='DS-19'&&(anchor==='handbook'||one('#'+anchor)))continue
  if(id==='DS-16'){
    const other=require('./harness.cjs')(id)
    assert(other.one('#'+anchor),href)
    other.close()
    continue
  }
  assert(get(id).parts.some(part=>part.id===anchor||part.html.includes('id="'+anchor+'"')),href)
}
assert(!one('audio,video,form,img,script,iframe'))
assert(all('[data-w19-panel]').length===4)

let panel,steps=0
const choose=id=>{panel=one('[data-w19-panel="'+id+'"]')}
const q=selector=>panel.querySelector(selector)
const at=key=>q('[data-w19="'+key+'"]')
const read=selector=>q(selector)?.textContent.replace(/\s+/g,' ').trim()||''
const outcome=()=>read('.w19-info')
const expect=regex=>assert.match(outcome(),regex)
function go(...keys){
  for(const key of keys){
    const el=at(key)
    assert(el&&!el.disabled&&!el.closest('[hidden],details:not([open])'),'Unavailable '+key)
    el.focus()
    click(el)
    assert(panel.contains(document.activeElement),'Lost focus '+key)
    assert(!document.activeElement.closest(':disabled,[hidden],details:not([open])'))
    if(key==='reset')assert(at('undo').disabled)
    if(key!=='undo'&&q('[data-w19-result]'))assert.equal(document.activeElement,q('[data-w19-result]'),key)
    steps++
  }
}
const selected=k=>at(k)?.getAttribute('aria-pressed')==='true'
const fold=()=>{
  const d=q('details')
  assert(d)
  click(d.querySelector('summary'))
  return read('details ol')
}
const focusIs=k=>assert.equal(document.activeElement,at(k),'Expected focus '+k)
const clean=()=>{go('reset');assert(!q('details'));assert(!q('.w19-info'));inspect()}

choose('ink')
const proof=()=>read('[data-w19-proof]')
assert(!proof()&&!outcome())
for(const [route,answer,why,tail] of [
  [[], 'none',/还没结算/,'user/message'],
  [['ok'],'none',/assistant\/message 已在内存/,'user/message'],
  [['fail'],'none',/assistant\/attempt 已在内存/,'user/message'],
  [['empty'],'none',/没能写进存储/,'user/message'],
  [['ok','write'],'both',/一条助手消息/,'assistant/message'],
  [['fail','write'],'log',/这次失败尝试/,'assistant/attempt'],
  [['empty','write'],'log',/日志回放能查到.*跳过/,'assistant/message · 空内容'],
  [['ok','write','finish'],'both',/有正文/,'turn/end']
]){
  for(const vote of ['both','log','none']){
    go(...route)
    assert(!proof())
    assert(!outcome().includes('判断相符'))
    go('guess-'+vote)
    assert.equal(outcome().includes('判断相符'),answer===vote)
    expect(why)
    assert(proof().includes(tail),proof())
    const isEmpty=route.includes('empty')
    assert.equal((proof().match(/鹿衔桃/g)||[]).length,isEmpty?0:answer==='both'?2:answer==='log'?1:0)
    const before=read('.w19-record>div:nth-child(3)')
    go('peek','peek')
    assert.equal(read('.w19-record>div:nth-child(3)'),before)
    const seen=read('.w19-record>div:nth-child(4)')
    go('resume')
    assert.equal(read('.w19-record>div:nth-child(4)'),seen)
    assert.equal(proof().includes('interrupted'),tail!=='turn/end')
    assert(!at('resume'))
    go('undo')
    focusIs('resume')
    assert.equal(read('.w19-record>div:nth-child(3)'),before)
    go('resume','peek')
    expect(tail==='turn/end'?/正常结束/:/已读到正式补入/)
    clean()
  }
}
go('guess-both','again','fail','write','guess-log')
assert.match(fold(),/失败结算.*末字刚显示/)
go('again')
assert(q('details').open)
assert(!proof())
go('undo')
focusIs('again')
assert(proof().includes('assistant/attempt'))
clean()
go('ok','write','guess-both','resume')
const firstStop=proof()

choose('turn')
const records=()=>[...panel.querySelectorAll('.w19-flow code')].map(n=>n.textContent)
const calls=()=>read('.w19-count')
go('reject')
assert.deepEqual(records(),['turn/start','turn/end'])
assert.match(calls(),/0 步，0 次请求，0 条用户输入/)
go('undo','admit','cancel')
expect(/没有提交/)
assert.deepEqual(records(),['turn/start','step/start'])
go('reopen','admit','send','error','retry')
assert.match(calls(),/1 步，2 次请求，1 条用户输入/)
assert.deepEqual(records(),['turn/start','step/start','user/message','assistant/attempt'])
go('ask','post')
expect(/还没查完/)
go('ink','post')
expect(/乙已经算完，甲还在查/)
assert.equal(records().filter(k=>k==='tool/result').length,0)
go('age','post')
expect(/写入2条.*套色、年代.*年代、套色/)
assert.deepEqual(records().slice(-5),['tool/call','tool/call','tool/result','tool/result','step/end'])
go('undo')
focusIs('post')
assert(!records().includes('tool/result'))
go('post','continue','close')
assert.match(calls(),/2 步，3 次请求，1 条用户输入，2 条工具结果/)
assert.match(read('.w19-flow'),/年代 · 清末.*套色 · 四色/)
assert.deepEqual(records().slice(-4),['step/start','assistant/message','step/end','turn/end'])
go('reopen','admit','send','ask','age','post')
expect(/年代已写入/)
go('post')
expect(/套色，还没查完/)
go('ink','post','continue','close')
assert.match(calls(),/2 步，2 次请求，1 条用户输入/)
assert.match(fold(),/套色、年代.*年代、套色.*取消时/)
clean()
choose('ink')
assert.equal(proof(),firstStop)
clean()

choose('entry')
const gens=()=>[...panel.querySelectorAll('.w19-generations code')].map(n=>n.textContent)
function book(k){
  const field=at('book')
  field.focus()
  change(field,k)
  assert.equal(field,at('book'))
  focusIs('book')
  assert.equal(field.value,k)
  assert(!outcome())
}
go('unit');expect(/单测通过/)
go('new');expect(/缺少字库.*还没创建/)
go('plan','read');expect(/还没读到这册.*下次启动/)
go('boot','new');expect(/可以新建.*没有读过/)
go('read');expect(/只读.*内存/)
assert.deepEqual(gens(),['N−1'])
book('newer')
book('older')
book('newer')
assert.deepEqual(gens(),['N−1','N＋1'])
go('read');expect(/拒绝打开.*没有证据.*损坏/)
go('resume');expect(/最高代是 N＋1/)
go('plan','boot','resume');expect(/还没读到这册/)
assert(!outcome().includes('拒绝打开'))
go('plan','boot')
book('older')
go('resume')
assert.deepEqual(gens(),['N−1','N'])
go('undo')
focusIs('resume')
assert.deepEqual(gens(),['N−1'])
go('resume','read')
expect(/不会重复生成/)
book('newer')
go('undo')
focusIs('book')
assert.equal(at('book').value,'older')
go('plan','boot','new')
expect(/缺少字库/)
assert.deepEqual(gens(),['N−1','N'])
assert.match(fold(),/甲册已可直接读.*乙册的最高代.*单测通过/)
clean()
assert.deepEqual(gens(),['N−1'])

choose('match')
go('done')
expect(/没圈出/)
assert(!at('swap'))
go('line-B','unknown','late-done')
assert(!outcome())
assert.match(read('.w19-small'),/09:04 你选了“暂挂待查”/)
assert(!selected('line-B')&&!selected('unknown'))
go('line-B','done','swap','line-B','done')
expect(/去向可以留.*第六版/)
go('undo')
focusIs('done')
go('done','late-failed','line-A','done')
expect(/交班有据/)
assert.match(fold(),/09:07.*第七版是 A.*09:04.*第七版是 A.*09:07.*第七版是 B.*09:04.*第七版是 B/)
go('back')
assert(!panel.querySelector('.w19-lanes').textContent.includes('09:07'))
assert(!selected('line-A'))
clean()
let branches=0
for(const swap of [false,true])for(const late of ['early','done','failed','unknown']){
  if(swap)go('line-A','unknown','swap')
  if(late!=='early')go('line-B','unknown','late-'+late)
  assert.equal(!!q('.w19-small'),late!=='early')
  const target=swap?'A':'B'
  const correct=swap?'done':late==='early'?'unknown':late
  const scene=read('.w19-lanes')
  assert.equal(scene.includes('报告失败'),late==='failed')
  assert.equal(at('line-'+target).textContent.includes('第七版'),true)
  for(const line of ['A','B','turn'])for(const decision of ['done','failed','unknown']){
    go('line-'+line)
    assert(!outcome()&&!at('swap'))
    assert(selected('line-'+line))
    go(decision)
    const evidence=line===target,verdict=decision===correct
    expect(evidence&&verdict?/交班有据/:evidence?/依据可以留/:verdict?/去向可以留/:/依据和去向/)
    expect(line==='turn'?/只说轮次结束/:evidence?/登记确实对应第七版/:/第六版/)
    if(evidence&&verdict)expect(correct==='unknown'?/沉默/:correct==='failed'?/明确报告失败/:/明确报告制成/)
    if(evidence&&verdict&&late!=='early')expect(swap?/不会改变第七版/:late==='unknown'?/仍然缺同一条/:/改判的根据/)
    if(late==='early')assert(!outcome().includes('09:07'))
    assert.equal(read('.w19-lanes').replaceAll('✓ ',''),scene)
    branches++
  }
  clean()
}
assert.equal(branches,72)
assert.equal(host.querySelectorAll('details[open]').length,0)
close()
console.log('DS-19 OK · '+steps+' clicks · 24 stream predictions · 72 independent job decisions · anchors and focus')
