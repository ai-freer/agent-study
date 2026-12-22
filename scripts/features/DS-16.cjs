'use strict'
const fs=require('node:fs')
const path=require('node:path')
const root=path.resolve(__dirname,'../../site')
const {one,all,click,change,inspect,close,assert,document,host}=require('./harness.cjs')('DS-16')
const room=name=>one('[data-c16-scene="'+name+'"]')
const target=(r,k)=>room(r).querySelector('[data-c16="'+k+'"]')
const read=(r,sel='.c16-feedback')=>room(r).querySelector(sel)?.textContent.replace(/\s+/g,' ').trim()||''
const actor=(x)=>read('booth','[data-c16-actor="'+x+'"]')
function run(r,...actions){
  for(const step of actions){
    const [k,v]=step.split('=')
    const el=target(r,k)
    assert(el&&!el.disabled,'unavailable '+r+'/'+step)
    el.focus()
    if(v===undefined)click(el)
    else{
      change(el,v)
      assert.equal(target(r,k),el,k+' changed control')
      assert.equal(el.value,v)
      assert.equal(document.activeElement,el)
    }
    assert(room(r).contains(document.activeElement),'lost focus '+step)
  }
  return read(r)
}
const walk=r=>(...args)=>run(r,...args)
const bell=walk('bell'),beat=walk('music'),clock=walk('booth'),wall=walk('poster'),loom=walk('weave')
const reset=name=>{
  run(name,'reset')
  assert(target(name,'undo').disabled)
  assert(!room(name).querySelector('[open],details,.c16-feedback'))
  assert(room(name).querySelector('[data-c16-focus=top]')===document.activeElement)
  inspect()
}
function library(id){
  const raw=fs.readFileSync(path.join(root,'library',id+'.js'),'utf8')
  return JSON.parse(raw.slice(raw.indexOf('=')+1).replace(/;\s*$/,''))
}
for(const a of all('a[href]')){
  const hash=a.getAttribute('href')
  const hit=hash.match(/^#(source|learn)\/([^/]+)\/(?:([0-9]+)\/)?([^/]+)$/)
  assert(hit,hash)
  const [,area,part,n,anchor]=hit
  const id=area==='source'?part:part+'-'+n
  if(id==='DS-16'&&host.querySelector('[id="'+anchor+'"]'))continue
  if(id==='DS-12'&&anchor==='spool-store'){
    assert(fs.readFileSync(path.join(root,'features','DS-12.js'),'utf8').includes('id="spool-store"'))
    continue
  }
  assert(library(id).parts.some(p=>p.id===anchor||p.html.includes('id="'+anchor+'"')),hash)
}
const assets=library('DS-16').media
const pages=[34,40,58,59,60,61,62,63,64,66,67,68,69]
for(const b of all('[data-exhibit]')){
  const num=+b.dataset.exhibit
  assert.equal(assets[num].file,'p'+pages[num]+'.png')
  assert(fs.existsSync(path.join(root,'local-media','DS-16',assets[num].file)))
}
assert.deepEqual(all('.c16-paper image').map(e=>e.getAttribute('href')),['p40','p59','p34'].map(t=>'local-media/DS-16/'+t+'.png'))

// Count and listener identity can disagree. Try every order, disposal and forecast.
const names={c:'字幕',p:'提词'}
assert(target('bell','retire-c').disabled)
assert(!read('bell'))
assert(!target('bell','ring'))
for(const order of ['cp','pc'])for(const method of ['tail','own']){
  for(const out of ['c','p'])for(const guess of ['c','p','none','both']){
    reset('bell')
    const expected=out==='c'?'p':'c'
    const actual=method==='tail'?order[0]:expected
    bell('order='+order,'cut='+method,'guess-'+guess,'retire-'+out)
    assert(!read('bell').includes('实有'))
    assert.match(read('bell'),/剩 1 行/)
    assert(read('bell','[data-c16-entry='+actual+']').includes('还登记着'))
    const structure=read('bell','.c16-stage figcaption')
    assert.match(bell('retire-'+out),/没有再执行/)
    assert.equal(structure,read('bell','.c16-stage figcaption'))
    const got=bell('ring')
    assert(got.includes('只有'+names[actual]))
    assert.equal(got.includes('猜中了'),guess===actual)
    assert.equal(got.includes('漏掉'),actual!==expected)
    assert.equal(read('bell','.c16-stage svg').match(/有响应/g).length,1)
    bell('guess-none','retire-'+expected,'ring')
    assert.match(read('bell'),/谁也不响/)
    bell('undo','undo','undo')
    assert.equal(read('bell'),got)
  }
}
bell('renew','order=cp','cut=own','guess-p','retire-c','ring')
assert.equal(room('bell').querySelectorAll('[data-c16-log=bells] li').length,2)
bell('renew','guess-c','retire-p','renew')
assert.match(read('bell','[data-c16-log=bells]'),/未试响/)
assert.match(beat('score-g','score-h'),/2\.5 拍/)
assert.equal(room('music').querySelectorAll('.c16-half').length,1)
assert.match(beat('replay','score-h','score-g'),/2 拍.*回到/)
assert.equal(room('music').querySelectorAll('li').length,2)
assert(target('music','score-g').disabled)
beat('undo','undo')
assert.equal(room('music').querySelectorAll('li').length,1)
assert(!read('music'))
reset('music');reset('bell')

// Check the same clock before/after retirement, departure, final disposal and removal.
for(const setting of ['other','same']){
  reset('booth')
  clock('scope='+setting,'tempo','format')
  const query=clock('ask')
  assert.match(query,/字幕新查 → 钟 31.*每分钟 72 拍.*抄的是 60/)
  assert(query.includes(setting==='other'?'提词新查 → 钟 20':'提词新查 → 钟 31'))
  assert(actor('c').includes('1 次'))
  clock('tempo','request')
  assert.match(clock('close'),/没停供/)
  assert.match(clock('ask'),/字幕新查 → 钟 31/)
  clock('stop')
  assert.match(clock('ask'),/字幕新查 → 无.*握着钟 31/)
  assert.match(clock('close'),/挡住/)
  assert.match(clock('replace'),/仍有人占/)
  if(setting==='other')assert.match(clock('leave-p'),/小厅钟不受主厅影响/)
  clock('leave-c')
  assert.match(clock('close'),/挡住/)
  assert(actor('c').includes('退出中'))
  assert.match(clock('ask'),/握着钟 31/)
  clock('return-c')
  assert.match(clock('load-c'),/开不了工/)
  if(setting==='same'){
    assert.match(clock('close'),/提词还握着钟 31/)
    clock('leave-p','return-p')
  }else{
    assert(actor('p').includes('在用'))
    assert(actor('p').includes('钟 20'))
  }
  assert.match(clock('close'),/已经清空/)
  assert.match(clock('replace'),/仍有人占/)
  assert.match(clock('remove'),/移出名册/)
  assert.match(clock('replace'),/钟 32.*60 BPM/)
  assert.match(clock('load-c'),/L-Begin/)
  assert(actor('c').includes('钟 32'))
  assert(actor('c').includes('2 次'))
  if(setting==='same')clock('load-p','settle-p')
  assert.match(clock('settle-c'),/L-Finish/)
  inspect()
}
clock('again')
const past=read('booth','[data-c16-log=past]')
assert(past.includes('L-Finish'))
clock('scope=other','scope=same','request','stop','leave-p','return-p','leave-c','return-c','close','remove','replace')
clock('load-c','load-p','request','stop')
assert.match(clock('settle-p'),/L-Divert/)
assert.match(clock('settle-c'),/L-Divert/)
assert.match(clock('return-p','close'),/字幕还握着钟 32/)
clock('return-c','close','remove','replace','load-c','settle-c','load-p','fail-p')
assert(actor('c').includes('在用'))
assert(actor('p').includes('失败待修订'))
assert(!target('booth','load-p'))
assert.match(clock('retry-p'),/不会自动/)
assert.match(clock('revise-p'),/实例 62/)
assert.match(clock('settle-p'),/钟 33/)
clock('undo','undo')
assert(actor('p').includes('失败待修订'))
clock('request','stop','leave-c','return-c','close','remove')
assert.match(clock('revise-p'),/还缺主厅钟/)
assert.match(clock('replace','load-p','settle-p'),/钟 34/)
assert.equal(read('booth','[data-c16-log=past]'),past)
reset('booth')

// A new clock does not create a reading for the departed subtitle listener.
clock('request','stop','leave-c','return-c','close','remove','replace')
assert.match(clock('tempo'),/字幕实例 51 此刻没有登记的读数/)
clock('load-c','fail-c','request','stop','close','remove','revise-c','replace')
assert.match(actor('c'),/已开工 0 次/)
assert.match(clock('tempo'),/字幕实例 61 此刻没有登记的读数/)
clock('load-c','settle-c')
assert.match(clock('tempo'),/钟 33就地调到 72.*本轮抄下的 60 BPM 仍保留/)
reset('booth')
// Same internal rollback, distinct independent observations, including late corrections.
for(const finish of ['commit','reject'])for(const firstLook of ['look','rejectNotice']){
  for(const early of [true,false]){
    reset('poster')
    wall('first','look')
    const old=read('poster','[data-c16-log=copies] li')
    assert.match(old,/字幕第 2 版，提词第 1 版.*没有新告示/)
    wall('publish')
    assert(!target('poster','amend'))
    assert(!target('poster','publish'))
    if(early)wall(firstLook,finish)
    else{
      wall(finish)
      assert.match(read('poster','.c16-copy'),/待查/)
      assert(!target('poster','amend'))
      wall(firstLook)
    }
    const visible=firstLook==='look'
    assert.equal(!!target('poster','amend'),visible&&finish==='reject')
    assert(read('poster','.c16-head').includes(finish==='reject'?'字幕第 1 版，提词第 1 版':'字幕第 2 版，提词第 2 版'))
    assert.equal(read('poster','[data-c16-log=copies] li'),old)
    if(visible&&finish==='reject'){
      const original=read('poster','[data-c16-log=copies] li:last-child')
      wall('amend')
      assert(!target('poster','amend'))
      assert.match(read('poster','.c16-copy'),/2 条申请.*待查/)
      assert.equal(read('poster','[data-c16-log=copies] li:last-child'),original)
      assert.match(wall('look'),/新版明晚启用.*更正.*沿用原版/)
      assert.equal(read('poster','[data-c16-log=copies] li:nth-child(2)'),original)
      wall('undo','undo')
      assert(target('poster','amend'))
    }else if(!visible){
      assert.match(wall('look'),/原件退回/)
      assert(!target('poster','amend'))
    }
  }
}
wall('newrun','first','reject')
assert(!target('poster','publish'))
assert.match(wall('look'),/没有新告示/)
wall('newrun','first','commit','publish')
assert.match(wall('look'),/已核对的版本相符/)
assert.equal(room('poster').querySelectorAll('[data-c16-log=posters] li').length,2)
reset('poster')

// Vary the binding, returned items, release instant and the independent sample evidence.
assert.match(loom('plan'),/要等的机台、清理时刻、样布处理/)
for(const site of ['west','east'])for(const cloth of ['desk','wait','show']){
  const should=site==='west'?3:7,at=site==='west'?2:3
  const patch={desk:'drop',wait:'check',show:'fix'}[cloth]
  for(const mask of [1,3,5,7]){
    reset('weave')
    loom('line='+site,'cloth='+cloth)
    for(let i=0;i<3;i++)if(mask & 1<<i)loom('mark-'+i)
    loom('time-'+at,'cloth-'+patch)
    for(let delay=0;delay<4;delay++){
      for(const action of ['drop','check','fix']){
        const msg=loom('time-'+delay,'cloth-'+action,'plan')
        assert.equal(msg.startsWith('交接成立'),mask===should&&action===patch&&delay===at)
        assert.equal(msg.includes('清理会被挡住'),delay<at)
        assert.equal(msg.includes('更早就收齐了'),delay>at)
        assert.equal(msg.includes('机台都圈对了'),mask===should)
        assert.equal(msg.includes('安排可以留'),action===patch)
        assert.equal(msg.includes('另一间'),site==='west'&&(mask&4)!==0)
        loom('undo')
      }
    }
  }
}
reset('weave')
loom('mark-0','mark-1','time-2','cloth-check','plan')
const initial=read('weave','[data-c16-log=weaves] li:first-child')
assert(initial.includes('交接成立'))
loom('line=east')
assert.equal(all('[data-c16-scene=weave] [aria-pressed=true]').length,1)
assert.equal(target('weave','cloth-check').getAttribute('aria-pressed'),'true')
assert.match(loom('plan'),/要等的机台、清理时刻/)
loom('mark-0','mark-1','mark-2','time-3','cloth=show')
assert.equal(target('weave','time-3').getAttribute('aria-pressed'),'true')
assert.match(loom('cloth-fix','plan'),/交接成立/)
assert.equal(read('weave','[data-c16-log=weaves] li:first-child'),initial)
reset('weave')
close()
console.log('DS-16 OK · 审核登记号、两种逆序、两厅换钟、失败重插、独立巡场、288 组织坊判断、撤回及锚点')
