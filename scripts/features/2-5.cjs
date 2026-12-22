'use strict'
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const {one,all,host,document,assert,click,change,inspect,close}=require('./harness.cjs')('2-5')
const site=path.resolve(__dirname,'../../site')
const button=k=>one('[data-crop="'+k+'"]')
const input=k=>one('[name="crop-'+k+'"]')
const box=k=>one('[data-crop-box="'+k+'"]')
const text=k=>box(k).textContent.replace(/\s+/g,' ').trim()
const open=k=>!one('[data-crop-if="'+k+'"]').closest('[hidden]')
function push(k){
  const el=button(k)
  assert(el&&!el.disabled&&!el.closest('[hidden]'),k+' is available')
  click(el)
}
function set(k,v){
  const el=input(k)
  assert(el&&!el.disabled&&!el.closest('[hidden]'),k+' is editable')
  el.focus();change(el,v)
  assert.equal(input(k),el,k+' must keep its native control')
  assert.equal(el.value,String(v));assert.equal(document.activeElement,el)
}
function head(k){
  const node=box(k).querySelector('strong')
  assert.equal(document.activeElement,node)
  assert(!node.closest('[hidden]'))
  assert(node.textContent.length<36,k+' short heading')
}
function runtimeLinks(){
  for(const el of all('[src],a[href]')){
    const url=el.getAttribute('src')||el.getAttribute('href')
    if(!url.startsWith('#')){
      assert.match(url,/^local-(?:media|figures)\//)
      assert(fs.existsSync(path.join(site,url)),url)
      continue
    }
    const bits=url.slice(1).split('/'),type=bits.shift(),section=bits.pop()
    const id=bits.join('-')
    if(id==='2-5'&&!section.startsWith('sec-')){assert(one('#'+section),url);continue}
    if(id==='2-7'&&section==='launch-test'){
      assert(fs.readFileSync(path.join(site,'features','2-7.js'),'utf8').includes('id="launch-test"'))
      continue
    }
    if(id==='MiniMax'&&section==='quality'){
      assert(fs.readFileSync(path.join(site,'minimax.js'),'utf8').includes('id="quality"'))
      continue
    }
    assert(['learn','source'].includes(type))
    const zone={window:{STUDY:{}}}
    vm.runInNewContext(fs.readFileSync(path.join(site,'library',id+'.js'),'utf8'),zone)
    const entry=zone.window.STUDY[id]
    assert(entry.parts.some(p=>p.id===section||p.html.includes('id="'+section+'"')),url)
  }
}
runtimeLinks()
assert(open('guess')&&!open('inspect')&&!open('tweak')&&open('need'))
assert(!text('pairNews')&&!text('inspection')&&!text('lock'))
assert.doesNotMatch(host.textContent,/063 页|伤字 1 页|实际有 8 页/)
assert(button('undo-book').disabled)
push('match');head('pairNews')
assert.match(text('pairNews'),/先估一次/)
assert(open('guess')&&!open('inspect')&&!open('tweak'))
assert.doesNotMatch(text('pairNews'),/实际有 8/)
push('undo-book');assert.equal(document.activeElement,button('match'))
for(let n=0;n<=12;n++){
  set('guess',n)
  assert.deepEqual(all('[data-crop-box=map] .cp-legend strong').map(x=>+x.textContent),[84-n,4+n,n,12-n])
  assert.match(text('guessMath'),new RegExp('试拼 '+n+' 页退步'))
  assert.equal(all('[data-crop-box=map] svg g').length,100)
}
push('match');head('pairNews')
assert.match(text('pairNews'),/猜退步 12 页，实际有 8 页/)
assert(!open('guess')&&open('inspect')&&open('tweak')&&!open('need'))
assert.deepEqual(all('[data-crop-box=map] .cp-legend strong').map(x=>+x.textContent),[76,12,8,4])
assert.match(text('inspection'),/本组 8 页，新版伤字 0 页。.*92 页/)
assert(button('locate').disabled)
push('undo-rule');assert(open('guess'));assert.equal(document.activeElement,button('match'));push('match')
set('region','changed');assert.match(text('inspection'),/本组 20 页，新版伤字 0 .*80 页/)
set('region','both');assert.match(text('inspection'),/本组 4 页，新版伤字 1 页（063）/)
push('locate');head('inspection')
assert.match(text('inspection'),/063 页.*第 75 格.*80.*留白 5 格.*73.*裁进字里 2 格/)
assert.equal(all('[data-crop-box=inspection] .cp-ghost').length,1)
function cutAt(panel,offset){
  const old=box(panel).querySelectorAll('.cp-spec')[1]
  const ink=old.querySelector('.cp-ink'),ghost=old.querySelector('.cp-ghost')
  assert.equal(ink.parentElement.getAttribute('width'),String(124+10*offset))
  assert.equal(!!ghost,offset<0)
  if(!ghost)return
  const x=124+10*offset
  assert.equal(ghost.parentElement.getAttribute('viewBox'),x+' 0 '+(216-x)+' 90')
  assert.equal(+ghost.parentElement.getAttribute('x'),x)
  assert.equal(ghost.getAttribute('d'),ink.getAttribute('d'))
  assert(ghost.getAttribute('d').includes('M110 25V60'))
  for(const p of [ink,ghost])assert.equal(p.parentElement.getAttribute('overflow'),'hidden')
}
cutAt('inspection',-2)
push('undo-book');assert.equal(document.activeElement,button('locate'))
set('region','all')
const rows=[]
for(let id=1;id<=100;id++){
  const str=text('inspection'),m=str.match(/(\d+) 页 · (横排|竖排) · 最后一笔在第 (\d+) 格.*旧裁线 (\d+).*新版 (\d+) /)
  assert(m,str)
  assert.equal(+m[1],id)
  const before=+m[4]-Number(m[3]),now=+m[5]-Number(m[3])
  assert.equal(str.includes('两条裁线。旧版没过'),now<0)
  const glyphs=all('[data-crop-box=map] svg g')
  assert.equal(glyphs.findIndex(n=>n.querySelector('.cp-chosen')),id-1)
  const code=before>4?now<0||now>4?'both':'gain':now>4?'lost':'same'
  assert(glyphs[id-1].classList.contains('cp-'+code))
  rows.push({vertical:m[2]==='竖排',before,now})
  push('next')
}
assert.equal(rows.filter(p=>p.before<=4).length,84)
assert.equal(rows.filter(p=>p.now>=0&&p.now<=4).length,88)
assert.match(text('inspection'),/001 页/);push('prev');assert.match(text('inspection'),/100 页/)
const frozen=text('map')
for(const scope of ['all','horizontal','vertical'])for(const gap of [0,1,2,3]){
  set('target',scope);set('pad',gap);push('run');head('runNews')
  const offsets=rows.map(row=>row.now+(scope==='all'||(scope==='vertical')===row.vertical?gap:0))
  cutAt('result',offsets[62])
  const count=offsets.filter(z=>z>=0&&z<=4).length,bad=offsets.filter(z=>z<0).length
  assert(text('result').includes('合格 '+count+'/100，伤字 '+bad+'，留白过宽 '+(100-count-bad)))
  assert.equal(box('result').querySelectorAll('details li').length,100-count)
  assert.equal(open('try'),count>=84&&!bad)
  assert.equal(text('map'),frozen)
  assert(!text('held')&&!text('lock'))
  assert.match(text('runNews'),bad?/先停/:count<84?/仍不够/:/达到约定/)
}
set('pad',2);push('run');push('try');head('blindNews')
const seal=text('lock')
assert.match(seal,/第一次拆封.*竖排.*2 格.*合格 5\/6，伤字 1/)
assert.match(text('held'),/104.*裁进字里 1 格/)
push('undo-rule');assert.equal(document.activeElement,button('try'))
assert.equal(text('lock'),seal)
assert(!text('held'))
push('try');assert.match(text('blindNews'),/复测/)
const before=text('held')
set('pad',3)
assert(!open('try'));assert.equal(text('held'),before)
assert.match(text('pending'),/尚未跑/);assert.match(text('blindNews'),/上一次/)
push('run');assert.equal(text('held'),'');push('try')
assert.match(text('held'),/合格 6\/6.*只能用来复查/)
assert.equal(text('lock'),seal);inspect()
push('reset-rule');assert.equal(document.activeElement,input('guess'))
assert.equal(text('lock'),seal);assert(!open('inspect')&&button('undo-book').disabled)
set('guess',8);push('match');assert.match(text('pairNews'),/猜退步 8 页/)
set('target','vertical');set('pad',3);push('run');push('try')
assert.match(text('blindNews'),/复测/)
push('reset-book')
for(let i=0;i<5;i++)for(let j=0;j<5;j++){
  set('second',i);set('third',j)
  const bad=new Set([0,i,j]).size
  assert(text('trials').includes('有合格样 '+(bad===1?4:5)+'/5 连续全过 '+(5-bad)+'/5'))
  assert.equal(all('.cp-matrix .cp-lost').length,3)
}
push('reset-odds')
assert.match(text('odds'),/99\.2%.*51\.2%/)
for(const rel of ['shared','independent']){
  set('relation',rel)
  for(const k of [1,3,5,10])for(const n of [0,1,25,50,75,80,95,99,100]){
    set('tries',k);set('rate',n)
    const p=n/100
    const expected=rel==='shared'?[p,p]:[1-(1-p)**k,p**k]
    const bars=all('.cp-meter i').map(el=>parseFloat(el.style.width)/100)
    bars.forEach((a,i)=>assert(Math.abs(a-expected[i])<.0000011))
    const read=all('.cp-meter b').map(el=>el.textContent)
    if(n>0&&n<100)assert(read.every(q=>q!=='0%'&&q!=='100%'))
  }
}
set('rate',80);assert.match(text('odds'),/>99\.99%.*10\.74%/)
push('undo-odds');assert.equal(input('rate').value,'100')
push('reset-odds')
for(const sample of ['trim','planned'])for(const margin of ['none','30','46','50']){
  set('sample',sample);set('margin',margin)
  if(sample==='trim'){
    assert.match(text('interval'),/184 对.*−0.7 分.*没有给出/)
    assert(!one('.cp-boundary')&&!one('.cp-ci'))
  }else{
    assert.match(text('interval'),/189 次.*−1.7 分.*−4.6, \+0.7/)
    assert.match(text('interval'),{none:/没有预定/,30:/落在线左边/,46:/压线仍未决/,50:/下端在线右边/}[margin])
    assert.equal(!!one('.cp-boundary'),margin!=='none')
    if(margin!=='none')assert.equal(parseFloat(one('.cp-boundary').style.left),(60-Number(margin))*1.25)
  }
}
push('undo-cost');assert.equal(input('margin').value,'46');push('reset-cost')
assert(!one('.cp-boundary'))
// Decide who can be heard separately from the first pick. Replacements are independent.
function point(mask){
  for(let i=0;i<4;i++){
    const k='pick-'+i,on=button(k).getAttribute('aria-pressed')==='true'
    if(on!==Boolean(mask&(1<<i)))push(k)
    assert.equal(button(k).getAttribute('aria-pressed'),String(Boolean(mask&(1<<i))))
  }
}
let reviews=0
function compare(mask,lead,expected,best,edit){
  point(mask);push('lead-'+lead);push('audition')
  head('audioNews')
  const s=text('audioNews')
  if(mask===0)assert.match(s,/还没选完.*加入名单/)
  else if(mask===expected&&lead===best){
    if(!edit){assert(open('again'));assert.match(s,/这轮首选潮/)}
    else if(['speed','equal'].includes(edit))assert.match(s,/选得对，首选没变/)
    else assert(s.startsWith('首选从潮换成'+['松','潮','鹭','岚'][best]))
  }else{
    assert(!open('again'))
    assert.match(s,/再听一遍/)
    assert.equal(/首选可以保留/.test(s),lead===best)
    assert.equal(/名单符合条件/.test(s),mask===expected)
    assert.equal(/首选没在名单里/.test(s),!(mask&(1<<lead))&&lead!==best)
    const index=[0,1,2,3].find(i=>(mask^expected)&(1<<i))
    if(index!==undefined){
      const keep=Boolean(expected&(1<<index))
      assert(s.includes((keep?'你漏掉了':'名单里的')+'松潮鹭岚'[index]),s)
      if(!keep){
        if(index===0)assert.match(s,/不准越过的线/)
        if(index===2)assert.match(s,/专名读错/)
        if(index===3)assert.match(s,/复听没省时间/)
      }
    }
    if(edit==='name')assert.doesNotMatch(s,/这版还有专名读错/)
    if(edit==='edge')assert.doesNotMatch(s,/下端碰到了/)
  }
  reviews++
}
push('audition');head('audioNews')
assert.match(text('audioNews'),/还没选完.*加入名单.*指定/)
push('pick-1');push('audition');assert.doesNotMatch(text('audioNews'),/加入名单/)
for(let mask=0;mask<16;mask++)for(let lead=0;lead<4;lead++)compare(mask,lead,10,1,'')
point(10);push('lead-1');push('audition');push('again')
assert.equal(document.activeElement,input('edit'))
const prior=text('prior')
assert.match(prior,/起初名单.*首选潮/)
push('audition');assert.match(text('audioNews'),/还没更正/)
for(const [edit,mask,best] of [['speed',10,1],['edge',11,0],['equal',2,1],['name',14,2]]){
  set('edit',edit)
  assert.equal(text('audioNews'),'')
  assert.equal(text('prior'),prior)
  assert.match(text('shortlist'),/潮、岚.*首选潮/)
  for(let choice=0;choice<16;choice++)for(let lead=0;lead<4;lead++)compare(choice,lead,mask,best,edit)
  assert.equal(text('prior'),prior)
}
assert.equal(reviews,320)
point(14);push('lead-2');push('audition');head('audioNews')
assert.match(text('audioNews'),/从潮换成鹭/)
push('undo-audio');assert.equal(document.activeElement,button('audition'));assert.equal(text('audioNews'),'')
push('audition');push('reset-audio');assert.equal(document.activeElement,button('pick-0'))
assert(!open('change')&&!open('again')&&!text('prior'))
assert.equal(all('[data-crop^=pick-][aria-pressed=true]').length,0)
assert(button('undo-audio').disabled)
inspect();close()
console.log('2-5 ok: 100 paired pages, 13 possible overlaps, 12 crop policies, first holdout retained, 25 error patterns, 72 probability settings, 8 interval views, '+reviews+' listening decisions; sources, focus, undo, reset')
