'use strict'
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const open=require('./harness.cjs')
const {host,window,document,one,all,change,click,assert,inspect,close}=open('Anth-05')
const root=path.resolve(__dirname,'../..')
const file=name=>fs.readFileSync(path.join(root,name))
const code=name=>file(name).toString()
const at=key=>one('[data-wt="'+key+'"]')
const slot=key=>one('[data-wt-'+key+']')
const select=key=>one('[name="wt-'+key+'"]')
const text=el=>el.textContent.replace(/\s+/g,' ').trim()
const read=key=>text(slot(key))
const visible=node=>!!node&&!node.closest('[hidden]')&&!node.disabled&&
  (!node.closest('details:not([open])')||node.localName==='summary')
function press(...keys){
  for(const key of keys){
    const node=at(key)
    assert(visible(node),'inactive '+key)
    node.focus()
    click(node)
    assert.notEqual(document.activeElement,document.body,'lost focus after '+key)
  }
}
function set(key,value){
  const node=select(key)
  assert(visible(node),key)
  node.focus()
  change(node,value)
  assert.equal(select(key),node,key+' replaced')
  assert.equal(node.value,value)
  assert.equal(document.activeElement,node)
}
function mark(key,value){
  const node=one('[name="wt-'+key+'"][value="'+value+'"]')
  assert(visible(node))
  node.focus()
  click(node)
  assert(node.checked)
  assert.equal(document.activeElement,node)
}
const fold=k=>one('[data-wt-fold="'+k+'"]')
const openFold=k=>{if(!fold(k).open)click(fold(k).querySelector('summary'))}
const match=(key,exp)=>assert.match(read(key),exp)
function evidence(){
  const books={}
  const load=id=>{
    if(!books[id])vm.runInNewContext(code('site/library/'+id+'.js'),{window:{STUDY:books}})
    return books[id]
  }
  const feature=window.studyFeatures['Anth-05']
  assert.deepEqual(all('section').map(n=>n.id),Array.from(feature.menu,part=>part[0]))
  assert.equal(all('section>h2').length,feature.menu.length)
  for(const a of all('a')){
    const [type,id,part,section]=a.hash.slice(1).split('/')
    assert(['learn','source'].includes(type),a.href)
    const k=type==='source'?id:id+'-'+part
    const target=type==='source'?part:section
    if(k==='Anth-06'&&target==='experiment'){
      const page=open(k)
      assert(page.one('#experiment'))
      page.close()
      continue
    }
    assert(load(k).parts.some(p=>p.id===target||p.html.includes('id="'+target+'"')),a.href)
  }
  const original=load('Anth-05')
  const links=all('button[data-exhibit]').map(el=>+el.dataset.exhibit).sort()
  assert.deepEqual(links,[0,1,2,3,4,5,6,7])
  for(const i of links){
    const n=original.media[i].file
    assert.equal(n,'05-0'+i+'.webp')
    assert(file('raw/anthropic/assets/'+n).equals(file('site/local-media/Anth-05/'+n)))
  }
  assert.deepEqual(all('.wt-bar i').map(el=>el.style.width),['67.4%','80.1%','79.6%','85.7%'])
  assert.deepEqual(all('.wt-pair .wt-line b').map(el=>text(el)),['相差 12.7 个百分点','相差 6.1 个百分点'])
  assert.equal(new Date(1705316445*1000).toISOString(),'2024-01-15T11:00:45.000Z')
  assert.match(text(fold('identifiers')),/11:00:45 UTC.*10:30:45 UTC/)
  assert.match(text(fold('stripe')),/2,847.*11,400.*458,291/)
  assert.doesNotMatch(code('site/features/Anth-05.js'),/fetch\(|XMLHttpRequest|localStorage|sessionStorage|setInterval|\.innerHTML\s*=\s*e\.target/)
  assert(all('button').every(el=>el.type==='button'))
  assert.doesNotMatch(host.textContent,/春潮|纸城|飞白|N14|N15|复测通过，已恢复登录/)
  assert.equal(read('reports'),'')
  assert(!visible(select('grade')))
}
function thread(){
  assert(!at('read'))
  press('short','read')
  match('receipt',/未发出读取请求.*还没取标签.*要交两项/)
  const names={room:'频道名',person:'发言人',day:'日期',other:'私信'}
  for(const [i,a] of Object.keys(names).entries()){
    press('short','pin-'+a,'read')
    match('receipt',/只选了.*一项.*还缺/)
    for(const b of Object.keys(names).slice(i+1)){
      press('short','pin-'+a,'pin-'+b,'read')
      const result=read('receipt')
      assert.match(result,/未发出读取请求/)
      if(b==='other')assert.match(result,/私信/)
      else{
        assert(result.includes(names[a]+'、'+names[b]),result)
        if(![a,b].includes('day'))assert.doesNotMatch(result,/日期/)
      }
    }
  }
  press('restart')
  press('short','brief')
  assert.match(text(one('.wt-aside')),/不能确认/)
  assert(!at('pin-channel')&&!at('pin-stamp'))
  press('pin-room','pin-day','read')
  match('receipt',/未发出.*精简.*不能写成/)
  assert.equal(document.activeElement,slot('receipt'))
  const first=read('receipt')
  press('extend')
  assert(!at('extend'))
  assert.match(read('expense'),/72＋206＝278/)
  assert.equal(all('.wt-field[aria-pressed=true]').length,0)
  press('undo')
  assert.equal(read('receipt'),first)
  assert.deepEqual(all('.wt-field[aria-pressed=true]').map(n=>n.dataset.wt),['pin-room','pin-day'])
  press('extend','pin-channel','pin-dm','pin-stamp')
  assert.match(read('thread-msg'),/已经取了两项/)
  assert.equal(at('pin-stamp').getAttribute('aria-pressed'),'false')
  press('read')
  match('receipt',/私信/)
  assert(!visible(select('reply')))
  press('pin-dm','pin-stamp','read')
  match('receipt',/1 条回复.*复测通过/)
  const successful=read('receipt')
  set('reply','empty')
  assert.equal(read('receipt'),successful)
  match('switchline',/上一次/)
  press('again')
  match('receipt',/回复 0 条.*不明/)
  set('reply','refused')
  press('again')
  match('receipt',/未获准.*不能报零/)
  openFold('past')
  assert.match(text(fold('past')),/第 1 次.*精简.*第 3 次.*1 条回复.*第 4 次.*0 条.*第 5 次.*未获准/)
  press('undo')
  match('receipt',/回复 0 条/)
  assert.equal(select('reply').value,'refused')
  match('switchline',/请重新查/)
  press('undo')
  assert.equal(select('reply').value,'empty')
  press('long','pin-stamp','pin-channel','read')
  assert.equal(read('receipt'),successful)
  match('expense',/这趟 206.*上趟 72＋206＝278.*少用72 Token/)
  set('reply','refused')
  press('pin-channel')
  assert(visible(select('reply'))&&at('again').disabled)
  assert.equal(select('reply').value,'refused')
  press('pin-channel')
  assert(visible(select('reply'))&&!at('again').disabled)
  assert.equal(select('reply').value,'refused')
  press('again')
  match('receipt',/未获准/)
  press('pin-stamp','pin-dm','read')
  assert(visible(select('reply'))&&at('again').disabled)
  set('reply','empty')
  press('pin-dm','pin-stamp','again')
  match('receipt',/回复 0 条/)
  press('restart')
  assert.equal(read('expense'),'')
  assert(!at('read'))
  assert.equal(document.activeElement,at('short'))
  press('long','read')
  match('receipt',/还缺频道号、原帖时间标识/)
  const pins=all('.wt-field').map(n=>n.dataset.wt)
  let pairs=0
  for(let i=0;i<pins.length;i++)for(let j=0;j<i;j++){
    if(i+j>1)press('long')
    press(pins[i],pins[j],'read')
    const success=[pins[i],pins[j]].sort().join(' ')==='pin-channel pin-stamp'
    assert.equal(visible(select('reply')),success)
    assert.equal(read('receipt').includes('未发出读取请求'),!success)
    pairs++
  }
  assert.equal(pairs,28)
  press('restart')
  inspect()
}
function lab(){
  assert.match(text(fold('dev0')),/灯影 2025.*无匹配.*D17/)
  assert.match(text(fold('dev1')),/notice_search.*松风 2025.*notice_read.*S08.*竹门/)
  assert(!visible(at('revise')))
  set('year','strip')
  press('accept')
  assert.equal(read('reports'),'')
  match('review-msg',/还没有交卷/)
  press('draft-back')
  assert.equal(select('year').value,'auto')
  assert(at('draft-back').disabled)
  openFold('dev0')
  set('year','strip')
  press('run')
  assert(fold('dev0').open)
  assert.equal(document.activeElement,slot('dev-head'))
  match('dev-head',/2\/2/)
  assert.equal(read('reports'),'')
  press('reject')
  assert.equal(document.activeElement,slot('review-head'))
  match('review-head',/首次开题.*1\/3.*暂缓/)
  match('reports',/新通过 《飞白》.*原来能过.*《春潮》/)
  const receipt=read('reports')
  set('mode','more')
  press('accept')
  assert.equal(read('reports'),receipt,'dirty plan cannot rewrite a test result')
  match('carried',/当前稿/)
  press('draft-back')
  assert.equal(read('carried'),'')
  const first=text(fold('log').querySelector('.wt-history-row'))
  set('grade','hit')
  assert.equal(read('reports'),receipt)
  assert.equal(all('.wt-grade-row').filter(x=>text(x).includes('误收')).length,2)
  // Expected calls are audited on the printed archive. They do not invoke
  // the implementation's scoring logic to derive an expected value.
  const matrix=[
    ['auto','one',1,3,1,4,2],['auto','more',1,3,1,4,2],['auto','hall',1,2,1,3,1],
    ['strip','one',2,4,1,5,3],['strip','more',2,4,2,7,3],['strip','hall',2,2,2,3,3],
    ['given','one',2,4,2,5,3],['given','more',2,4,3,7,3],['given','hall',2,2,3,3,3]
  ]
  for(const [year,mode,dev,devCalls,total,calls,hits] of matrix){
    set('mode',mode);set('year',year)
    press('run')
    assert(read('dev-head').includes(dev+'/2'))
    assert(read('dev-head').includes(devCalls+' 次调用'))
    press('accept')
    assert(read('review-head').includes(total+'/3'))
    assert(!read('review-head').includes('首次开题'))
    assert.equal(text(fold('log').querySelector('.wt-history-row')),first)
    assert.equal(select('grade').value,'goal')
    const actualCalls=all('[data-wt-fold^="held"] .wt-transcript:first-of-type')
    assert.equal(all('[data-wt-fold^="held"]').reduce((sum,d)=>sum+d.querySelector('.wt-transcript').querySelectorAll('li').length,0),calls)
    assert.equal(text(all('.wt-grid-foot').at(-1).lastElementChild),calls+' 次')
    const copy=read('reports')
    set('grade','hit')
    assert(read('grade').includes('判过 '+hits+'/3'))
    set('grade','steps')
    assert.equal(all('.wt-grade-row').filter(x=>text(x).includes('误退')).length,mode==='hall'?total:0)
    assert.equal(read('reports'),copy)
    if(mode==='more'&&year==='given')assert.match(text(fold('held1')),/西馆.*续查 page=2.*北馆.*Z12.*梅门/)
  }
  assert.equal(all('.wt-history-row').length,10)
  openFold('versions')
  press('restore-1')
  assert.equal(select('year').value,'strip')
  assert.equal(select('mode').value,'one')
  assert.equal(document.activeElement,select('year'))
  press('draft-back')
  assert.equal(select('year').value,'given')
  assert.equal(select('mode').value,'hall')
  press('reset-lab')
  assert.equal(text(fold('log').querySelector('.wt-history-row')),first)
  assert.equal(all('.wt-history-row').length,1)
  assert.equal(select('year').value,'auto')
  match('sealed',/已经见过/)
  press('accept')
  match('review-head',/复验 1.*原型.*1\/3/)
  assert.equal(text(fold('log').querySelector('.wt-history-row')),first)
  inspect()
}
function migration(){
  assert.match(text(one('#wt-birds h2')),/上周的白鹭报告/)
  press('check')
  match('bird-out',/三项填齐/)
  assert.doesNotMatch(read('bird-out'),/2 份|N14|N15/)
  press('cite-species')
  mark('move','page');mark('change','1')
  press('check')
  match('bird-out',/处理合适.*不足以/)
  assert.doesNotMatch(read('bird-out'),/若拿到同站同周|要证明还有材料没读完/)
  assert(!at('apply'))
  press('cite-scope')
  mark('change','0')
  press('check')
  match('bird-out',/这项变化还不够/)
  press('bird-reset')
  const cases=[
    ['甲','scope','page','1'],['乙','breakdown','tally','2'],
    ['丙','scope','page','0'],['丁','status','id','2']
  ]
  for(const [id,citation,step,condition] of cases){
    assert(read('bird-head').includes('回件 '+id))
    assert.equal(read('bird-out'),'')
    assert.equal(all('.wt-cite[aria-pressed=true],.wt-decide input:checked').length,0)
    if(id==='丁')assert.match(read('bird'),/422.*站号格式错误/)
    // Start each witness with three wrong choices. A failed replay must leave
    // the source, transfer condition and action available for a second try.
    press('cite-species')
    mark('move','shown')
    mark('change',condition==='0'?'1':'0')
    press('check')
    assert(!at('apply'))
    assert.doesNotMatch(read('bird-out'),/只有后台小计|要证明能继续|若要列出编号|若拿到同站同周|取明细|取消编号要求|先改输入，再看|undefined/)
    press('cite-species')
    for(const cite of ['scope','status','request','species','breakdown'].filter(c=>c!==citation)){
      press('cite-'+cite);mark('move',step);mark('change',condition);press('check')
      match('bird-out',/处理合适.*不足以单独支持/)
      assert(!at('apply'))
      if(id==='丁'&&cite==='request'){
        match('bird-out',/提交行.*服务端/)
        assert.doesNotMatch(read('bird-out'),/空白|没有明细/)
      }
      if(['甲','丁'].includes(id)&&cite==='breakdown'){
        match('bird-out',/未提供/)
        assert.doesNotMatch(read('bird-out'),/这项汇总/)
      }
      if(id==='丙'&&cite==='breakdown'){
        match('bird-out',/小计确实缺编号.*证明不了还有下一页/)
        assert.doesNotMatch(read('bird-out'),/已提供全部编号/)
      }
      press('cite-'+cite)
    }
    for(const option of ['shown','page','tally','id']){
      press('cite-'+citation)
      mark('move',option);mark('change',condition)
      press('check')
      assert.equal(!!at('apply'),option===step)
      if(id==='乙'&&option==='page')match('bird-out',/数字没错.*可以省/)
      if(id==='丁'&&option==='page')match('bird-out',/没有成功的第一页/)
      press('cite-'+citation)
      assert.equal(read('bird-out'),'')
    }
    press('cite-'+citation)
    mark('move',step)
    press('check')
    const result=read('bird-out')
    match('bird-out',/这份处理意见有依据/)
    if(id==='丙')match('bird-out',/N14.*N15/)
    assert.equal(document.activeElement,slot('bird-out'))
    press('apply')
    assert.equal(document.activeElement,slot('bird-head'))
    press('bird-undo')
    assert.equal(read('bird-out'),result)
    if(id==='丙')press('case')
    else press('apply')
  }
  assert.equal(fold('prior-bird').querySelectorAll('p').length,4)
  press('bird-reset')
  assert(!fold('prior-bird'))
  assert(at('bird-undo').disabled)
  assert.equal(document.activeElement,slot('bird-head'))
  inspect()
}
try {
  evidence();thread();lab();migration()
  console.log('Anth-05 · 8 originals, 28 field pairs, 9 tool versions, 3 graders, 4 bird records and history passed')
} finally {close()}
