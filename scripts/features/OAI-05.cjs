'use strict'
const {one,all,click,change,assert,document,inspect,close}=require('./harness.cjs')('OAI-05')
const fs=require('node:fs'),path=require('node:path')
const key=k=>one(`[data-lh="${k}"]`)
const out=k=>one(`[data-lh-out="${k}"]`).textContent.replace(/\s+/g,' ').trim()
const input=k=>one(`[name="lh-${k}"]`)
const opened=k=>!one(`[data-lh-show="${k}"]`).hidden
const press=k=>{
  const b=key(k)
  assert(b&&!b.disabled&&!b.closest('[hidden]'),k+' unavailable')
  click(b)
  assert(!document.activeElement.closest('[hidden]'),k+' hid focus')
}
const set=(k,v)=>{
  const el=input(k)
  assert(el&&!el.disabled&&!el.closest('[hidden]'),k+' unavailable')
  el.focus()
  change(el,v)
  assert.equal(document.activeElement,el)
  assert.equal(el,input(k))
  assert.equal(el.type==='checkbox'?el.checked:el.value,v)
}
const check=(k,pattern)=>assert.match(out(k),pattern)
const read=k=>assert.equal(document.activeElement,one(`[data-lh-out="${k}"]`))
const current=()=>assert.equal(out('export-summary'),out('now'))
const setMode=mode=>{set('patch',mode);press('apply');read('trial')}
const setFormat=mode=>{set('format',mode);press('rewrite');read('transfer')}
const start=()=>{press('reset-draw');press('open-LR');setMode('separate');press('open-LR')}
const log=plan=>{set('plan',plan);press('save');press('resume');read('desk')}
const empty=()=>{
  assert(!opened('patch')&&!opened('rewrite'))
  assert.equal(out('trial')+out('transfer')+out('former')+out('imported')+out('desk'),'')
  assert.equal(key('undo-file').getAttribute('aria-disabled'),'true')
  check('previews',/甲.*在塔左.*乙.*在塔右/);check('book',/还没有/)
  current()
}
empty()
assert.equal(all('section').length,5)
const anchors=all('a[href]')
for(const a of anchors){
  const [type,id,chapter,part]=a.hash.slice(1).split('/')
  assert(['learn','source'].includes(type)&&id&&chapter,a.hash)
  if(id==='OAI-05'&&one('#'+chapter))continue
  const library=type==='learn'?id+'-'+chapter:id
  const html=fs.readFileSync(path.join(__dirname,'../../site/library',library+'.js'),'utf8')
  const raw=JSON.parse(html.slice(html.indexOf('=')+1).trim().replace(/;$/,''))
  const target=type==='learn'?part:chapter
  assert(raw.parts.some(n=>n.id===target||n.html.includes(`id="${target}"`)),a.hash)
}
press('file-record');read('transfer');check('transfer',/尚未验证/);assert.equal(out('imported'),'')
press('undo-desk');assert.equal(document.activeElement,key('file-record'));empty()
log('give');check('desk',/留底时就没对上.*先试分版/)
press('open-LR');assert.equal(out('desk'),'')
press('file-wrong');check('transfer',/实测失败/);assert.equal(out('imported'),'')
log('repair');check('desk',/仍合适.*修分版/)
press('reset-desk');empty()

const initial={pair:'RR',screen:'LL',separate:'LR'}
let branchTests=0,importTests=0,nightTests=0
for(const [mode,layout] of Object.entries(initial)){
  if(mode!=='pair')setMode(mode)
  assert(!opened('patch'))
  for(const guess of ['LR','RR','LL']){
    press('open-'+guess);read('trial');current()
    assert.equal(out('trial').includes('猜对了'),guess===layout)
    assert.equal(layout,[...all('.lh-leaf span')].map(n=>n.textContent.endsWith('塔左')?'L':'R').join(''))
    assert.deepEqual(all('.lh-leaf .lh-moon').map(n=>n.getAttribute('transform')),[...layout].map(l=>`translate(${l==='L'?56:204} 47)`))
    assert.equal(out('now').includes('分版 已通过'),mode==='separate')
    branchTests++
  }
  setMode(mode);check('trial',/没变/);assert(opened('patch'));inspect()
}
set('subject','a');press('file-default');check('transfer',/没有出文件/);assert.equal(out('imported'),'')
set('subject','b');press('file-record');check('transfer',/文件没写位置/);check('imported',/塔右.*"票":"乙"/)
log('give');check('desk',/仍合适/);const first=out('book')
press('extend');press('resume');check('desk',/当时有据，现.*还没验甲/)
check('now',/委托 2.*乙 已通过、甲 未验/);check('order',/甲和乙各/);assert.equal(out('book'),first)
press('undo-file');press('undo-file');check('order',/只交乙/);check('desk',/仍合适/)
press('extend');press('extend');check('now',/委托 2/)
set('subject','a');press('file-record');check('transfer',/位置错.*交样得等/)
set('subject','b');press('file-default');check('transfer',/另一张已经放错/);check('now',/乙 已通过、甲 未通过/)
press('resume');check('desk',/修读写/);assert.equal(out('book'),first)
set('format','west');assert.equal(out('book'),first);check('now',/读写 1/)
press('rewrite');check('now',/读写 2.*分版 已通过.*乙 未验、甲 未验/)
check('former',/读写 1.*乙票.*通过/)
press('undo-file');assert.equal(document.activeElement,key('rewrite'))
check('now',/读写 1.*甲 未通过/);assert.equal(input('format').value,'west')
press('rewrite')
for(const mode of ['west','east','explicit']){
  if(mode!=='west')setFormat(mode)
  for(const [subject,name] of [['a','甲'],['b','乙']]){
    set('subject',subject)
    const good=mode==='explicit'||(subject==='a'?mode==='west':mode==='east')
    const success=!good?'wrong':mode==='explicit'?'record':'default'
    for(const guess of ['default','wrong','record']){
      press('file-'+guess);read('transfer');current()
      const file=JSON.parse(one('.lh-compare code').textContent)
      assert.equal(file.票,name)
      assert.equal(file.月,mode==='explicit'?(subject==='a'?'塔左':'塔右'):undefined)
      assert.equal(out('imported').includes('已通过'),good)
      assert.equal(out('transfer').includes('与实测相符'),guess===success)
      importTests++
    }
  }
}
press('resume');check('desk',/仍合适.*换用现在的版号/)
set('plan','');press('save');check('desk',/没有写入新记录.*此前的进度/);assert.equal(out('book'),first)
log('give');check('book',/委托 2.*甲 已通过/);const latest=out('book')
set('format','west');setMode('screen');assert.equal(out('book'),latest)
check('now',/分版 未验.*乙 未验、甲 未验/);assert(!opened('rewrite'))
press('open-LL');press('resume');check('desk',/修分版程序/)
press('undo-desk');press('undo-desk');press('undo-desk')
assert.equal(document.activeElement,key('apply'));check('now',/分版 已通过.*乙 已通过、甲 已通过/)
assert.equal(input('format').value,'west');inspect()

// Same acceptance order, different time of delegation. No copy from an unverified version.
press('reset-file');press('extend');set('subject','a');press('open-RR')
setMode('separate');press('open-LR');press('file-wrong')
check('now',/乙 未验、甲 未通过/)
setFormat('explicit');press('file-record');check('now',/乙 未验、甲 已通过/)
log('give');check('desk',/留底时就没对上.*试文件导入/)
set('subject','b');press('file-record');press('resume');check('desk',/现在合适，当时却没有依据/)
const saved=out('book')
click('[data-lh-fold=log] summary');assert(one('[data-lh-fold=log]').open)
check('log',/接受增印.*甲.*乙/)
assert.equal(out('book'),saved)
press('reset-file');assert.equal(document.activeElement,key('open-LR'))
assert(!one('[data-lh-fold=log]').open);empty()
start();press('file-default');log('give')
const studio=out('book')
press('judge');check('result',/还没核完/)
assert(!opened('next'));press('reset-night')
const nights=[
  {name:'第一夜',picks:[1,2],decision:'regroup',min:41,cut:40},
  {name:'第二夜',picks:[0],decision:'send',min:53,cut:38},
  {name:'第三夜',picks:[1,2],decision:'recount',min:null,cut:40}
]
for(const [i,d] of nights.entries()){
  check('night-title',new RegExp(d.name))
  for(const n of d.picks)press('ticket-'+n)
  set('decision',d.decision)
  for(const value of ['2','00',String(d.cut),'60','7x']){
    set('minute',value);press('judge');read('result');check('result',/核对报时/);assert(!opened('next'))
  }
  for(let m=d.cut+1;m<60;m++){
    set('minute',String(m));press('judge')
    assert.equal(out('result').includes('可以留下'),m===d.min)
    assert.equal(opened('next'),i<2&&m===d.min)
    if(i===0&&m>=57)check('result',/变回起初的处置/)
    nightTests++
  }
  set('noChange',true);assert(input('minute').disabled);assert.equal(input('minute').value,'')
  press('judge');assert.equal(out('result').includes('可以留下'),i===2)
  if(i!==2){set('noChange',false);set('minute',String(d.min))}
  for(const dec of ['regroup','recount','send']){
    set('decision',dec);press('judge');assert.equal(out('result').includes('可以留下'),d.decision===dec)
    if(dec!==d.decision)check('result',/票号能对上.*改判条件能对上/)
  }
  set('decision',d.decision);press('ticket-'+(i===1?2:0));press('judge')
  check('result',/早于分界.*下一步的选择有依据.*改判条件能对上/)
  assert(!opened('next'))
  press('ticket-'+(i===1?2:0));press('judge');check('result',/可以留下/)
  assert.equal(out('book'),studio)
  if(i===2){check('past',/第一夜.*首次改判在 03:41.*第二夜.*首次改判在 03:53/);check('result',/不会改变/);assert(!opened('next'));break}
  press('next');read('night-title');assert.equal(out('result'),'')
  assert.equal(input('minute').value,'');assert.equal(input('decision').value,'')
  assert.equal(all('.lh-ticket[aria-pressed=true]').length,0)
  press('undo-night');assert.equal(document.activeElement,key('next'))
  assert.equal(input('minute').value,String(d.min));check('result',/可以留下/)
  press('next')
}
press('reset-night');read('night-title');assert.equal(out('result')+out('past'),'')
assert.equal(out('book'),studio)
press('reset-draw');empty()
console.log('OAI-05', {branchTests,importTests,nightTests,anchors:anchors.length})
close()
