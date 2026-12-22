'use strict'
const fs=require('node:fs')
const path=require('node:path')
const root=path.resolve(__dirname,'../../site')
const {host,one,all,click,change,assert,close,inspect,document,window}=require('./harness.cjs')('0-6')
const node=k=>one('#pv-'+k)
const value=k=>node(k).value
const text=k=>node(k).textContent.replace(/\s+/g,' ').trim()
const select=(k,v)=>change(node(k),v)
const press=k=>{assert(!node(k).disabled&&!node(k).closest('[hidden]'),k);click(node(k))}
const focused=()=>assert(document.activeElement.classList.contains('pv-first'))
const option=(k,v)=>{if(value(k)!==v)select(k,v)}
const opts=k=>[...node(k).options].map(op=>op.value)
const source=fs.readFileSync(path.join(root,'features/0-6.js'),'utf8')
for(const img of all('img')){
  assert(img.alt.length>12)
  const file=path.join(root,img.getAttribute('src'))
  assert(fs.existsSync(file))
  assert.deepEqual(fs.readFileSync(file),fs.readFileSync(path.join(root,'../raw/anthropic/assets',path.basename(file))))
}
for(const a of all('a')){
  const p=a.getAttribute('href').slice(1).split('/')
  assert(['source','learn'].includes(p[0]))
  const id=p[0]==='source'?p[1]:p[1]+'-'+p[2]
  const target=p.at(-1)
  if(id==='0-6'&&one('#'+target))continue
  if(id==='MiniMax'&&target==='frontier'){
    assert(fs.readFileSync(path.join(root,'minimax.js'),'utf8').includes('id="frontier"'))
    continue
  }
  const raw=fs.readFileSync(path.join(root,'library',id+'.js'),'utf8')
  const page=JSON.parse(raw.slice(raw.indexOf('=')+1).trim().replace(/;$/,''))
  assert(page.parts.some(p=>p.id===target||p.html.includes('id="'+target+'"')),a.getAttribute('href'))
}
assert(!source.includes('localStorage')&&!source.includes('fetch('))
assert.equal(node('print-undo').disabled,true)
assert.equal(node('samples-undo').disabled,true)
assert.equal(text('receipt')+text('old')+text('batch')+text('judged'),'')
assert.equal(node('film').hidden,true)
assert.equal(value('reel')+value('call'),'')
press('allow');focused()
assert.match(text('receipt'),/误放错稿.*1\/8（12.5%）.*48\/48/)
select('shape','repeat')
assert.equal(text('receipt'),'')
assert.match(text('old'),/仅当前一条.*覆盖 1\/8/)
select('volume','size')
press('refuse')
assert.match(text('receipt'),/误放错稿.*7\/8.*第 4 条重复/)
press('replay');focused()
const held=text('batch')
select('shape','all')
select('words','total')
assert.equal(text('batch'),held)
select('foot','other')
select('path','open')
assert.equal(text('batch'),'')
assert.match(text('previous'),/恰好八条/)
press('allow')
assert.match(text('receipt'),/误放错稿.*句意、脚注.*总成本.*Hypha/)
press('samples-undo')
assert.equal(text('receipt'),'')
assert.equal(document.activeElement,node('allow'))
press('print-undo')
assert.equal(value('path'),'skip')
assert.equal(text('batch'),held)
assert.equal(document.activeElement,node('path'))
press('samples-reset')
assert.equal(document.activeElement,node('volume'))
assert.equal(value('shape'),'few')
assert.equal(value('meaning'),'number')
press('replay')
assert.match(text('batch'),/错稿放过 7\/7，好稿误退 1\/2/)
const volumeNode=node('volume')
volumeNode.focus()
for(const v of ['size','source','self','source']){
  select('volume',v)
  assert.equal(document.activeElement,volumeNode)
  assert.equal(node('volume'),volumeNode)
}
select('meaning','units');select('path','match');press('replay')
assert.match(text('batch'),/错稿放过 0\/7，好稿误退 0\/2.*改判了 8 份/)
assert.equal(all('#pv-batch li').length,9)
select('shape','all');select('words','same');press('refuse')
assert.match(text('receipt'),/正确放行.*8\/8/)
select('meaning','verbatim');press('refuse')
assert.match(text('receipt'),/误退好稿.*字面不同/)
select('words','near');press('refuse')
assert.match(text('receipt'),/正确退回.*原来每案花 100.*剩 60/)
press('print-reset')
assert.equal(text('old')+text('previous')+text('batch')+text('receipt'),'')
select('words','same');press('refuse')
for(const k of ['receipt','check-again'])assert.match(text(k),/退回了，错因没对上（漏查引文，误拦句意）/)
select('words','plain')
assert.match(text('old'),/退回了，错因没对上（漏查引文，误拦句意）/)
press('print-reset')
let combinations=0
for(const v of opts('volume'))for(const m of opts('meaning'))for(const f of opts('path')){
  option('volume',v);option('meaning',m);option('path',f);press('replay')
  const missed=({self:3,size:1,source:0}[v])+(m==='number'?2:0)+({skip:2,open:1,match:0}[f])
  assert(text('batch').includes('错稿放过 '+missed+'/7，好稿误退 '+(m==='units'?0:1)+'/2'))
  for(const a of opts('shape'))for(const b of opts('words'))for(const c of opts('foot')){
    option('shape',a);option('words',b);option('foot',c)
    const volume=v==='self'||a==='all'||(v==='size'&&a==='repeat')
    const wording=m==='verbatim'?b==='plain':m==='units'?['same','plain'].includes(b):b!=='same'
    const foot=f==='skip'||c==='target'||(f==='open'&&c==='other')
    const expected=a==='all'&&['same','plain'].includes(b)&&c==='target'
    const pass=volume&&wording&&foot
    press(pass?'refuse':'allow')
    const result=text('receipt')
    assert(result.includes('与你的预判不同'))
    const truth=[a==='all',['same','plain'].includes(b),c==='target']
    const got=[volume,wording,foot]
    const misses=['引文','句意','脚注'].filter((_,i)=>got[i]&&!truth[i])
    const unfair=['引文','句意','脚注'].filter((_,i)=>!got[i]&&truth[i])
    const why=[misses.length?'漏查'+misses.join('、'):'',unfair.length?'误拦'+unfair.join('、'):''].filter(Boolean)
    const title=pass?(expected?'正确放行':'误放错稿'):expected?'误退好稿':why.length?'退回了，错因没对上':'正确退回'
    const entire=title+(why.length?'（'+why.join('，')+'）':'')
    assert(result.includes(entire))
    assert(text('check-again').includes(entire))
    if(why.length)assert(!result.includes('正确退回'))
    assert(result.includes(({few:1,all:8,repeat:7,extra:8})[a]+'/8'))
    combinations++
  }
  press('print-reset')
}
assert.equal(combinations,1296)
inspect()

const exchange=(i,j)=>{press('mark-'+i);press('mark-'+j)}
const arrangement=()=>all('#pv-three .pv-cell').map(n=>n.dataset.ok).join('')
assert.equal(arrangement(),'111111111000')
exchange(0,1)
assert.match(text('times'),/两格相同/)
press('mark-0')
assert.match(text('times'),/已放回/)
assert.match(text('totals'),/3\/4.*3\/4/)
exchange(9,0);assert.match(text('totals'),/4\/4.*2\/4/)
exchange(4,10);assert.match(text('totals'),/4\/4.*1\/4/)
assert.match(text('trail'),/至少一次 4\/4，三次全对 2\/4/)
const spread=arrangement()
exchange(0,1)
assert.match(text('trail'),/同一行/)
press('trials-undo')
assert.equal(arrangement(),spread)
assert.equal(node('mark-0').getAttribute('aria-pressed'),'true')
press('mark-0')
exchange(0,9);exchange(10,4)
assert.equal(arrangement(),'111111111000')
press('trials-reset')
assert.equal(document.activeElement,node('mark-0'))
assert.equal(text('trail'),'')
assert.equal(node('trials-undo').disabled,true)

let prior=''
for(const [raw,summary] of [['0','两份都未'],['0.43','两份都未'],['3.46','两份都未'],['3.47','仅补齐'],['3.64','仅补齐'],['3.65','两份都入围'],['5','两份都入围']]){
  select('tolerance',raw)
  assert.equal(text('limits'),'')
  assert(node('cut-0').hidden)
  press('draw');focused()
  assert(text('limits').startsWith(summary),text('limits'))
  assert.equal(node('zero-note').hidden,raw!=='0')
  if(prior)assert(text('limit-old').includes(prior))
  prior=summary
  assert.equal(node('cut-1').style.left,node('cut-0').style.left)
  if(raw==='3.47')assert.match(text('brief-1'),/压线/)
  if(raw==='3.65')assert.match(text('brief-0'),/压线/)
}
for(const raw of ['','NaN','-1','5.01','3.469','2e0','3,50','<i>','0.']){
  select('tolerance',raw);press('draw')
  assert.match(text('limits'),/还没画线/);assert.equal(node('tolerance').getAttribute('aria-invalid'),'true')
  assert(node('cut-0').hidden&&node('cut-1').hidden);assert.equal(text('brief-0')+text('brief-1'),'')
}
press('limit-reset');press('draw');select('tolerance','3.50');press('draw')
assert.match(text('limits'),/仅补齐/)
press('limit-undo');assert.equal(value('tolerance'),'3.50');assert.equal(text('limits'),'')
press('limit-undo');assert.equal(value('tolerance'),'0.50');assert.match(text('limits'),/两份都未/)
press('limit-reset')
assert.equal(document.activeElement,node('tolerance'))

const sampleResults=['2/6 相同，1 类','3/6 相同，2 类','2/6 相同，1 类','4/6 相同，1 类',
                     '2/6 相同，1 类','4/6 相同，1 类','2/6 相同，1 类','6/6 相同，0 类']
for(let flags=0;flags<8;flags++){
  press('roll-reset')
  for(let n of [2,1,0])if(flags&(1<<n))press('fix-'+n)
  press('freeze');focused()
  assert.match(text('inspect'),/2\/6 相同，1 类.*只重判旧输出/)
  press('fresh')
  assert(text('inspect').includes(sampleResults[flags]))
  assert.equal(text('inspect').includes('甲到丁都漏收了轮播里的引文'),flags===7)
  assert.equal(text('inspect').includes('丙两种问题都有'),flags===7)
  assert.doesNotMatch(text('inspect'),/缺图/)
  if(flags===1)assert.match(text('inspect'),/甲核句意乙开脚注丙核句意丁相同/)
  assert.match(text('past'),/只重判旧输出/)
  const fresh=text('inspect')
  press('roll-undo');assert.match(text('inspect'),/只重判旧输出/)
  press('fresh');assert.equal(text('inspect'),fresh)
  press('fix-1');assert.equal(text('inspect'),'')
  press('roll-undo');assert.equal(text('inspect'),fresh)
}
press('roll-reset')
assert.match(text('inspect'),/初次留底/)
press('fix-0');press('fresh')
assert.match(text('inspect'),/这次多看见了「核句意、开脚注」/)
assert.doesNotMatch(text('inspect'),/丙两种/)
press('fix-1');press('fresh')
assert.match(text('inspect'),/没有多出新的差异类别.*丙 的首次分歧/)
assert.doesNotMatch(text('inspect'),/这次多看见了|新出现的类别|丙两种/)
press('fix-2');press('fresh')
assert.match(text('inspect'),/丙两种问题都有/)
press('roll-reset')
assert.equal(text('past'),'')
inspect()

press('check');focused()
assert.match(text('judged'),/空项/)
press('film-reset')
const attempt=(m,rank,spots)=>{
  option('reel',String(m));option('call',String(rank))
  for(const n of spots)press('try-'+n)
  press('check');focused()
}
attempt(0,2,[3])
assert.match(text('judged'),/不能替本厅.*旧录像/)
attempt(2,2,[3,4])
assert.match(text('judged'),/不能替本厅.*青 8/)
attempt(1,1,[6])
assert.match(text('judged'),/用途还要复核.*方向都合适/)
select('call','0');press('check');assert.match(text('judged'),/这份安排有实放/)
const original=text('judged')
select('reel','2')
assert.equal(text('judged'),'')
assert.match(text('slice'),/试改 0 格/)
press('film-undo')
assert.equal(text('judged'),original)
select('venue','hill');assert(node('film').hidden)
attempt(2,1,[1])
assert.match(text('judged'),/可以保留.*没有改变/)
press('try-9');press('check')
assert.match(text('judged'),/只动 2 格/)
select('venue','cove')
assert.equal(text('judged'),original)
press('film-undo')
assert.equal(value('venue'),'hill')
assert.match(text('judged'),/只动 2 格/)
select('venue','cloud')
attempt(0,2,[0]);assert.match(text('judged'),/没有改变/)
press('try-0');press('try-1');press('check');assert.match(text('judged'),/可轮播 → 只够剪辑/)
press('try-4');press('check');assert.match(text('judged'),/哪些可以省掉/)
select('venue','forest')
attempt(2,2,[0,3]);assert.match(text('judged'),/没有改变/)
press('try-3');press('try-2');press('check')
assert.match(text('judged'),/只动 2 格/)
press('film-reset')
assert.equal(value('venue'),'cove')
assert(node('film').hidden)
assert.equal(document.activeElement,node('venue'))
let cases=0
for(const [venue,reel,rank,edits] of [
  ['cove',1,0,[[6],[7],[8]]],
  ['hill',2,1,[[1,9],[1,11],[2,9],[2,11]]],
  ['cloud',0,2,[[1],[2],[3],[4],[6],[8]]],
  ['forest',2,2,Array.from({length:4},(_,i)=>[[3*i,3*i+1],[3*i,3*i+2],[3*i+1,3*i+2]]).flat()]
]){
  for(const flips of edits){
    press('film-reset');option('venue',venue)
    attempt(reel,rank,flips)
    for(let i=0;i<12;i++){
      const el=node('try-'+i)
      assert.equal(el.dataset.ok,el.textContent.endsWith('✓')?'1':'0')
      assert.equal(el.getAttribute('aria-pressed'),String(flips.includes(i)))
    }
    assert(node('reel').selectedOptions[0].textContent.includes('12 日开机'))
    assert(text('judged').includes('有实放记录作证'),venue+' '+flips.join()+' '+text('judged'))
    cases++
  }
}
assert.equal(cases,25)
press('film-reset')
assert.equal(all('.pv-table button[aria-pressed=true]:not([hidden] *)').length,0)
close()
console.log('0-6 passed · 1,296 proofs, 27 holdout sets, conserved 9/12, CI cutoffs, eight repair paths, 25 minimal edits and all local links')

