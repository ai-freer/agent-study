
'use strict'
const fs=require('node:fs')
const path=require('node:path')
const root=path.resolve(__dirname,'../..')
const {host,one,all,change,click,assert,document,close,inspect}=require('./harness.cjs')('Anth-04')
const field=k=>one(`[name="cr-${k}"]`)
const act=k=>click(`[data-cr="${k}"]`)
const text=k=>one(`[data-cr-out="${k}"]`).textContent.replace(/\s+/g,' ').trim()
const set=(k,v)=>{
  const control=field(k)
  assert(!control.closest('[hidden]'),k)
  change(control,v)
  assert.equal(field(k),control)
  if(control.type==='checkbox')assert.equal(control.checked,v,k)
  else assert.equal(control.value,String(v),k)
}
const seq=()=>all('.cr-lane').map(lane=>Array.from(lane.querySelectorAll('b'),b=>b.textContent).join(''))
const top=()=>one('.cr-stub b').textContent
const reset=(section,k)=>{
  act(section+'-reset')
  assert.equal(document.activeElement,field(k))
  assert.equal(one(`[data-cr="${section}-back"]`).getAttribute('aria-disabled'),'true')
  inspect()
}

// Check actual route IDs and the viewer's indexed local media.
const pages={}
for(const id of ['Anth-04','Anth-03','Anth-24','Goog-05','0-3','1-7','2-3']){
  const code=fs.readFileSync(path.join(root,`site/library/${id}.js`),'utf8')
  const ctx={STUDY:pages}
  require('node:vm').runInNewContext(code,{window:ctx})
}
for(const link of all('a')){
  const bits=link.hash.slice(1).split('/')
  const id=bits[0]==='source'?bits[1]:bits.slice(1,3).join('-'),part=bits.at(-1)
  if(id==='Anth-04'&&one('#'+part))continue
  if(id==='0-3'&&part==='qh-tests'){
    assert(fs.readFileSync(path.join(root,'site/features/0-3.js'),'utf8').includes('id="qh-tests"'))
  }else assert(pages[id].parts.some(p=>p.id===part||p.html.includes(`id="${part}"`)),link.hash)
}
assert.deepEqual(all('[data-exhibit]').map(n=>+n.dataset.exhibit).sort(),[1,2,3,4,5,6])
for(const button of all('[data-exhibit]')){
  const {file}=pages['Anth-04'].media[Number(button.dataset.exhibit)]
  assert.equal(file,`04-0${button.dataset.exhibit}.webp`)
  assert(fs.readFileSync(path.join(root,'raw/anthropic/assets',file)).equals(
    fs.readFileSync(path.join(root,'site/local-media/Anth-04',file))))
}

// Don't allow an empty restore. A guess and a source check belong to their own search.
act('swap');act('find-back')
assert.equal(top(),'甲')
assert.deepEqual(seq(),['甲乙丙','甲己乙','甲乙己丙','甲乙己','甲乙己'])
act('use');assert.match(text('proof'),/没写变化幅度/)
act('pin');assert.match(text('pinned'),/第一名没换/)
set('rerank',true);assert.equal(text('proof'),'')
assert.match(text('fate'),/重排没有读到/)
const before=seq()
field('head').focus()
set('head','late');assert.deepEqual(seq(),before)
assert.match(text('slip'),/附上/)
assert.equal(document.activeElement,field('head'))
set('head','both');assert.equal(document.activeElement,field('head'))
assert.deepEqual(seq(),['甲丁乙','甲己丙','甲丁己乙丙','甲丁己','丁甲己'])
assert.match(text('numbers'),/合并得分 0.250 · 重排 11 分/)
act('use');assert.match(text('proof'),/二季度.*这一页给出/)
act('swap');assert.equal(top(),'甲');assert.match(text('proof'),/没写变化幅度/)
assert.equal(document.activeElement,one('[data-cr=swap]'))
act('swap');assert.equal(top(),'丁');assert.match(text('proof'),/这次可以写/)
set('head','bad');assert.equal(top(),'戊')
assert.match(text('slip'),/二季度.*5%/);act('use')
assert.match(text('proof'),/一季度/)
set('head','off');set('way','vec');set('code',true);assert.equal(top(),'甲')
set('way','both');assert.deepEqual(seq(),['甲乙丙','甲丁己','甲乙丁丙己','甲乙丁','丁甲乙'])
set('take',2);assert.match(text('fate'),/合并后排第 3.*截掉/)
act('find-back');assert.equal(top(),'丁')
set('head','bad');act('decline')
assert.match(text('proof'),/二季度.*季度却写反/)
click('#experiment summary')
reset('find','head');assert(!one('#experiment details').open)
assert.equal(field('code').checked,false)

// All depths and both code paths. The unexpanded, no-locator rerank sees different
// evidence from a later edit, even when the same segment is first.
let count=0
for(const head of ['off','late','both','bad']){
  set('head',head)
  for(const way of ['vec','lex','both']){
    set('way',way)
    for(const code of [false,true]){
      set('code',code)
      for(const rerank of [false,true]){
        set('rerank',rerank)
        for(let n=1;n<=6;n++){
          set('take',n)
          const rows=seq(),out=rows.at(-1),pool=rows.at(-2)
          assert.equal(out[0],top())
          assert.equal(pool.length,n)
          assert.equal(new Set(pool).size,n)
          assert.equal([...pool].sort().join(''),[...out].sort().join(''))
          if(!rerank)assert.equal(pool,out)
          if(way==='both'){
            assert.deepEqual([...new Set(rows[0]+rows[1])].sort(),[...rows[2]].sort())
            assert.equal(rows[2].slice(0,n),pool)
          }
          if(!code&&(head==='off'||head==='late'))assert.equal(top(),'甲')
          if(!code&&head==='both'&&rerank)assert.equal(top(),n>=(way==='lex'?6:2)?'丁':'甲')
          if(head==='bad'){
            act('decline')
            const note=text('proof')
            if(top()==='丁')assert.match(note,/写反/)
            else if(top()==='戊')assert.match(note,/贴.*丁、戊/)
            else assert.doesNotMatch(note,/丁、戊|贴反|季度却写反/)
          }
          if(code&&way==='vec'&&rerank)assert.match(text('fate'),/重排另读档号/)
          assert.doesNotMatch(text('fate')+text('numbers'),/undefined|NaN/)
          count++
        }
      }
    }
  }
}
assert.equal(count,288)
reset('find','head')

// The manuscript is a second transcription of Appendix I. Compare all values in
// display order and every ordered pair of treatments, including an identity check.
const manuscript=fs.readFileSync(path.join(root,'study/articles/anthropic/Anth-04-contextual-retrieval.md'),'utf8')
const source=manuscript.split('\n').filter(line=>/^\| \*\*(Codebases|Codebases-Vague|Fiction|ArXiv Papers|Science Papers)\*\* \|/.test(line)).map(
  line=>line.split('|').slice(2,8).map(cell=>cell.replace(/\*/g,'').split('/').map(x=>Math.round(Number(x)*10))))
assert.equal(source.flat(2).length,180)
assert.match(text('pair'),/5\.7% 到 1\.9%。下降 3\.8 个百分点.*66\.7%/)
const displayed=()=>all('.cr-bar>b:last-child').map(n=>Math.round(parseFloat(n.textContent)*10))
assert.deepEqual(displayed(),[57,50,35,37,29,19])
set('left',2);assert.match(text('pair'),/1\.6 个百分点.*45\.7%/)
assert.match(text('tally'),/少漏 26 组，持平 4 组，多漏 0 组/)
click('[data-cr-cell="3-5"]')
assert.equal(document.activeElement,one('[data-cr-out=pair]'))
assert.match(text('pair'),/1\.0% 到 1\.0%.*持平/)
act('return-cell');assert.equal(document.activeElement,one('[data-cr-cell="3-5"]'))
for(const cell of all('[data-cr-cell]')){
  const [d,m]=cell.dataset.crCell.split('-').map(Number)
  click(cell)
  assert.deepEqual(displayed(),source[d][m])
  assert.equal(all('[data-cr-cell][aria-pressed=true]').length,1)
}
for(let a=0;a<6;a++){
  set('left',a)
  for(let b=0;b<6;b++){
    set('right',b)
    for(const cell of all('[data-cr-cell]')){
      const [d,m]=cell.dataset.crCell.split('-').map(Number)
      const diff=source[d][m][b]-source[d][m][a]
      const label=cell.querySelector('span').textContent.replace('−','-')
      assert.equal(Math.round(+label*10),diff)
    }
    if(a===b)assert.match(text('pair'),/同一行/)
    if(a===0&&b===1)assert.match(text('tally'),/多漏 5 组/)
    if(a===3&&b===4)assert.match(text('tally'),/多漏 2 组/)
  }
}
set('left',3);set('right',4);click('[data-cr-cell="1-0"]')
assert.match(text('pair'),/3\.9% 到 4\.1%.*上升 0\.2 个百分点/)
act('pair-back');assert.equal(field('set').value,'4')
reset('pair','left');assert.equal(field('set').value,'5')

// Independent counts of distinct documents in each revision batch and of writes.
for(const a of ['ignore','hold','rebuild']){
  set('early',a)
  const first=text('stat').split('12 点')[0]
  for(const b of ['new','all','wait']){
    set('late',b);assert.equal(text('stat').split('12 点')[0],first)
    const writes=(a==='rebuild'?500:0)+(b==='wait'?0:b==='all'&&a!=='rebuild'?600:300)
    const cold=b==='all'?0:b==='new'?(a==='rebuild'?0:300):a==='rebuild'?300:600
    const held=a==='hold'?(b==='wait'?500:b==='new'?300:0):0
    assert(text('stat').includes(`12 点可查现行 ${1000-cold} 份，仍供旧版 ${cold-held} 份，暂撤 ${held} 份`))
    if(writes)assert(text('cost').includes((writes*8000*1.02/1e6).toFixed(2)+' 美元'))
    else assert.match(text('cost'),/没有新增/)
  }
}
assert.doesNotMatch(one('#cr-edition').textContent,/183|184|恰好找到/)
for(const overlap of [0,1,183,184,200,299,300]){
  field('overlap').focus()
  set('overlap',overlap)
  assert.equal(document.activeElement,field('overlap'))
  assert(text('wave').includes('涉及 '+(800-overlap)+' 份'))
  assert.equal(one('.cr-wave').style.getPropertyValue('--from'),(500-overlap)/10+'%')
  assert.equal(one('.cr-wave').style.getPropertyValue('--shared'),overlap/10+'%')
  assert.equal(text('quote'),'')
  assert.doesNotMatch(text('wave'),/上限|超出/)
  act('quote')
  assert.equal(text('quote').includes('超出预算'),overlap>183)
  assert.equal(text('quote').includes('恰好找到上限'),overlap===183)
  assert(text('quote').includes((overlap*.00816).toFixed(5)))
  act('edition-back')
  assert.equal(text('quote'),'')
  for(const a of ['ignore','hold','rebuild']){
    set('early',a)
    for(const b of ['new','all','wait']){
      set('late',b)
      const writes=(a==='rebuild'?500:0)+(b==='wait'?0:b==='all'&&a!=='rebuild'?800-overlap:300)
      const later=b==='all'?0:b==='new'?(a==='rebuild'?0:500-overlap):a==='rebuild'?300:800-overlap
      const held=a==='hold'?(b==='wait'?500:b==='new'?500-overlap:0):0
      assert(text('stat').includes(`12 点可查现行 ${1000-later} 份，仍供旧版 ${later-held} 份，暂撤 ${held} 份`))
      assert(text('cost').includes('＝ '+writes+' 份次'))
      assert.equal(text('budget').includes('先补齐再比费用'),later>0)
    }
  }
}
reset('edition','overlap')
assert.equal(field('overlap').value,'200')

// No answers, replays or previous permissions survive an upstream revision.
const more=one('[data-cr-more]')
assert(more.hidden)
act('judge')
assert.match(text('verdict'),/先勾出/)
assert.doesNotMatch(text('verdict'),/Y-17|K-47/)
set('p0',true);set('p2',true);set('p1',true);set('p3',true);act('judge')
assert.match(text('verdict'),/L-32.*R-83/)
set('p1',false);set('p3',false);set('regained',6);set('choice','go');act('judge')
assert.match(text('verdict'),/减去找回/);assert(more.hidden)
set('regained',8);act('judge');assert.match(text('verdict'),/掉到了第 24/)
set('choice','stay');act('judge');assert(!more.hidden)
for(const [test,choice,proof] of [['a','stay','R-83'],['b','go','Y-17'],['draft','stay','Y-17'],['lex','stay','Y-17']]){
  set('test',test)
  for(const after of ['stay','go'])for(const file of ['Y-17','L-32','K-47','R-83']){
    set('after',after);set('file',file);act('sign')
    const review=text('signed')
    assert.equal(/^(处理意见对了|可以改签|保留旧索引，判断正确)/.test(review),choice===after)
    assert.equal(review.includes('可以改签'),choice==='go'&&choice===after&&proof===file)
    assert.equal(review.includes('档号选对了'),proof===file)
    assert.equal(review.includes('再核决定'),choice!==after)
    assert.equal(review.includes('再核档号'),proof!==file)
    if(choice!==after||proof!==file)assert.doesNotMatch(review,/[YLKR]-\d+|从第 24|重排第 23|答复测试/)
    else assert(review.includes(proof))
  }
}
for(const [test,total,why] of [['draft',6,/再核决定.*档号选对/],['lex',5,/再核决定.*档号选对/],['a',6,/再核决定.*再核档号/],['b',5,/哪一页/]]){
  set('test',test)
  assert.equal(field('after').value,'');assert.equal(field('file').value,'')
  assert.equal(text('signed'),'')
  assert(text('testCard').includes(`漏 ${total} 题`))
  set('after','go');set('file',test==='b'?'K-47':'Y-17');act('sign');assert.match(text('signed'),why)
}
set('after','stay');set('file','Y-17');act('sign');assert.match(text('signed'),/第 20 名算在/)
set('after','go');act('sign');assert.match(text('signed'),/可以改签.*第 20.*第 17/)
set('p0',false);assert(more.hidden);assert.equal(text('signed'),'')
act('record-back');assert(!more.hidden);assert.match(text('signed'),/可以改签/)
reset('record','p0');assert(more.hidden)
assert.equal(text('signed')+text('testCard')+text('verdict'),'')
assert(!host.querySelector('input:checked'))
close()
console.log('Anth-04: 288 retrieval paths, 180 source labels, 36 paired comparisons, 63 overlap schedules and 32 archive verdicts checked.')

