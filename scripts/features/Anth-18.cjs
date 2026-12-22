'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {one,all,host,document,click,change,inspect,assert,close}=require('./harness.cjs')('Anth-18')
const button=k=>one('[data-cc="'+k+'"]')
const act=(...keys)=>{for(const key of keys)click(button(key))}
const text=selector=>one(selector).textContent.replace(/\s+/g,' ').trim()
const live=k=>text('[data-cc-live="'+k+'"]')
const out=k=>text('[data-cc-out="'+k+'"]')
const press=()=>all('.cc-leaf[aria-pressed=true]').map(el=>Number(el.dataset.cc.slice(5)))
const active=k=>button(k).getAttribute('aria-pressed')==='true'
const counts=()=>text('[data-cc-out="counts"]')
const root=path.resolve(__dirname,'../../site')
const cover=one('img[src$="18-00.webp"]').closest('figure').querySelector('figcaption').textContent
assert.match(cover,/2×2.*10、6、1.*紧贴右边/)
assert.match(cover,/没有给出逐次测试的文件数/)
function references(){
  const pages={}
  for(const el of all('a[href]')){
    const [route,b,c,d]=el.getAttribute('href').slice(1).split('/')
    const key=route==='source'?b:b+'-'+c
    const anchor=route==='source'?c:d
    assert(anchor)
    if(key==='Anth-18'&&one('section#'+anchor))continue
    if(!pages[key]){
      const file=fs.readFileSync(path.join(root,'library',key+'.js'),'utf8')
      pages[key]=JSON.parse(file.slice(file.indexOf('=')+1).trim().replace(/;$/,''))
    }
    assert(pages[key].parts.some(p=>p.id===anchor||p.html.includes('id="'+anchor+'"')),key+'/'+anchor)
  }
  const media=pages['Anth-18'].media
  const photos=all('.cc-source img')
  assert.equal(photos.length,2)
  photos.forEach((img,i)=>{
    const url='local-media/Anth-18/'+media[i].file
    assert.equal(img.getAttribute('src'),url)
    assert.equal(img.closest('figure').querySelector('[data-exhibit]').dataset.exhibit,String(i))
    assert.deepEqual(fs.readFileSync(path.join(root,url)),fs.readFileSync(path.join(root,'../raw/anthropic/assets',media[i].file)))
  })
}
references()
assert.equal(all('.cc-leaf').length,16)
assert.equal(all('.cc-side svg').length,2)
assert(!one('.cc-pile')&&!one('.cc-last'))
assert.doesNotMatch(host.textContent,/03、11 新|04、12 新|新增失败 16|分工有据/)
assert.equal(one('#cc-whatif').hidden,true)
assert.equal(one('[data-cc-tape="5"]').hidden,true)
act('undo','free-1')
assert.match(live('claim'),/没有任务/)
act('take-0','take-1')
assert.match(live('claim'),/阿星先领.*小禾得换/)
assert.match(out('claims'),/阿星.*全新.*小禾.*空闲/)
act('split-1')
assert.match(live('team'),/印 16 张，1 种配法，16 张压字/)
act('split-8')
assert.match(live('team'),/8 种配法，1 张压字/)
assert.equal(all('.cc-inked').length,1)
assert.match(button('pile-3').textContent,/03＋11压字/)
assert.match(out('proof'),/还没有/)
act('pile-3')
assert.deepEqual(press(),[3,11])
assert.equal(document.activeElement,one('.cc-bench h3'))
assert.match(live('team'),/8 种配法，1 张压字/)
act('take-1')
assert.match(out('claims'),/都含有已经能压字的〔03、11 新〕/)
act('clean')
assert.match(live('press'),/与预判不同.*实印压字.*还没查完/)
const first=out('last')
act('leaf-11')
assert.equal(out('last'),first)
assert.equal(live('press'),'')
assert.deepEqual(press(),[3])
act('take-0')
assert.match(live('claim'),/还没印过/)
act('stain')
assert.match(live('press'),/预判压字，实印清楚/)
assert.match(out('proof'),/还没有/)
act('take-1')
assert.match(live('claim'),/清楚，不能据此/)
act('undo','leaf-3','clean')
assert.match(out('proof'),/03、11 新.*单换 03、单换 11 都清楚/)
assert.match(out('proof'),/已见 12 种/)
act('undo','stain','take-1')
assert.match(live('claim'),/没有重复开单/)
act('take-0')
assert.match(live('claim'),/手上还有/)
act('free-1','free-0','take-0')
assert.match(live('claim'),/已有最小复现/)
act('split-16')
assert.match(live('team'),/16 种配法，0 张压字/)
assert.match(out('proof'),/已见 26 种/)
const firstLog=out('runs')
assert.match(firstLog,/第一|第一次|同一|改|复印/)
act('chart-1')
assert(active('chart-1')&&!active('chart-0'))
assert.match(out('runs'),/尚无记录/)
act('split-8')
assert.match(live('team'),/8 种配法，1 张压字/)
act('pile-4','stain')
assert.match(out('last'),/04、12 新/)
assert.match(one('.cc-last svg').getAttribute('aria-label'),/2 颗/)
act('split-16')
assert.match(live('team'),/16 种配法，2 张压字/)
assert.match(out('proof'),/04 新.*12 新/)
act('pile-4','take-1','pile-12','take-0')
assert.match(out('claims'),/没有重叠.*不能断言原因不同/)
act('clear','old','leaf-1','leaf-4','stain','take-0','leaf-4','leaf-12','stain','take-1')
assert.match(out('claims'),/01 新.*还没单独印过/)
act('leaf-12','clean')
assert.match(out('claims'),/01 新.*已经单独印过.*样张清楚.*不能断言原因不同/)
act('clear','split-16','old','leaf-1','leaf-4','stain','take-0','leaf-4','leaf-12','stain','take-1')
assert.match(out('claims'),/01 新.*已经单独印过.*样张清楚/)
act('clear','chart-0')
assert.equal(out('runs'),firstLog)
assert.deepEqual(press(),[3,11])
assert.match(out('claims'),/阿星.*03、11 新/)
act('old','new','old','undo')
assert.equal(press().length,16)
act('stain')
assert.match(live('press'),/更少新片/)
act('clear','split-16')
assert.match(out('proof'),/还没有/)
act('split-8')
assert.match(out('proof'),/03、11 新/)
assert.match(out('proof'),/已见 26 种/)
inspect()

// Verify every single and every two-layer combination using the public controls.
// The independent expectation is about the ink on paper, not a CSS selection.
let printouts=0
for(const chart of [0,1]){
  act('chart-'+chart)
  for(let i=1;i<=16;i++){
    act('clear','old','leaf-'+i)
    for(let j=i;j<=16;j++){
      if(i!==j)act('leaf-'+j)
      const expected=chart===0?(i===3&&j===11):[i,j].some(f=>f===4||f===12)
      assert.equal(one('.cc-last')?.textContent.includes('实印压字')||false,
        j===i?false:(chart===0?(i===3&&j-1===11):[i,j-1].some(f=>f===4||f===12)))
      act('clean')
      assert.equal(live('press').includes('实印压字'),expected)
      assert.equal(one('.cc-last svg').getAttribute('aria-label').includes('压在题签里'),expected)
      assert.equal(live('press').includes('与预判不同'),expected)
      if(i!==j)act('undo')
      printouts++
    }
  }
}
act('clear')
assert.equal(all('.cc-last').length,0)
act('test-0-1','test-0-1')
assert.match(live('test'),/新看 0 题.*覆盖不变.*今晨已看 2\/20/)
assert.doesNotMatch(counts()+live('test'),/不能说是新增|先搁下|新增失败/)
act('judge-more')
assert.match(live('judge'),/判断准确.*当前抽样只覆今晨 2\/20/)
assert.doesNotMatch(live('judge'),/甲乙抽样/)
act('judge-accept')
assert.match(live('judge'),/现在还不能收稿.*18 题/)
act('test-1-1')
assert.match(counts(),/今晨已看 3\/20.*今晨错、昨日未看：16/)
assert.doesNotMatch(counts()+live('test'),/不能说是新增|先搁下|新增失败/)
act('judge-regress')
assert.match(live('judge'),/还不能断言是新增回归.*16/)
act('judge-hold')
assert.match(live('judge'),/决定成立，先搁下今晨稿.*16.*还不能断言是新增回归/)
const earlier=out('reports')
act('test-1-0')
assert.match(counts(),/昨日过、今晨错：16/)
assert.doesNotMatch(counts()+live('test'),/新增失败|先搁下/)
act('judge-regress')
assert.match(live('judge'),/判断成立.*16/)
assert(out('reports').startsWith(earlier))
act('test-2-0','test-2-1')
assert.match(counts(),/昨日错、今晨过：04.*昨日过、今晨错：16、18/)
act('reset-test','test-1-0','test-2-1','judge-regress')
assert.match(live('judge'),/只确认了一部分.*16.*18/)
inspect()

// Empty, overlapping, out-of-order, full-only and mixed samples.
for(let mask=0;mask<64;mask++){
  act('reset-test')
  const seen=[new Set(),new Set()]
  for(const k of [5,1,2,4,0,3]){
    if(!(mask&(1<<k)))continue
    const user=Math.floor(k/2),version=k%2
    act('test-'+user+'-'+version)
    for(const n of user===0?[4,9]:user===1?[9,16]:Array.from({length:20},(_,i)=>i+1))seen[version].add(n)
  }
  const comparable=[...seen[0]].filter(id=>seen[1].has(id))
  const board=counts()
  assert(board.includes('昨日已看 '+seen[0].size+'/20，今晨已看 '+seen[1].size+'/20'))
  assert(board.includes('逐题比的有 '+comparable.length+' 道'))
  assert.equal(board.includes('昨日错、今晨过：04'),comparable.includes(4))
  const regressions=[16,18].filter(n=>comparable.includes(n)).join('、')
  assert.equal(board.match(/昨日过、今晨错：([\d、]+)/)?.[1]||'',regressions)
  assert.equal(all('.cc-case .cc-fault').length,Number(seen[0].has(4))+Number(seen[1].has(16))+Number(seen[1].has(18)))
}
act('reset-test')
assert(!one('.cc-fault'))
assert.match(out('reports'),/尚无记录/)

const proof=n=>one('[data-cc-proof="'+n+'"]')
const choose=code=>click('[name="cc-work"][value="'+code+'"]')
const listen=n=>{change('#cc-request',n);act('play')}
const align=ids=>{for(const n of [1,2,3,4,5])if(proof(n).checked!==ids.includes(n))click(proof(n))}
function unlock(){
  listen(5)
  align([1,2,4,5])
  choose('pair')
  act('verify')
  assert.match(live('review'),/分工有据/)
}
act('play','verify')
assert.match(live('review'),/没选/)
choose('pair');act('verify')
assert.match(live('review'),/先勾/)
act('retry')
align([1,2,3,4]);act('verify')
assert.match(live('review'),/分工尚未/)
choose('old');act('verify')
assert.match(live('review'),/另一次录音.*第 1 条.*先查旧流程.*直接矛盾/)
choose('a');act('verify')
assert.match(live('review'),/另一次录音.*第 2 条.*先查降噪/)
choose('b');act('verify')
assert.match(live('review'),/另一次录音.*假定 17 号「旧降噪＋新收尾」会缺字.*先补听这一组合，再判断是否归给收尾/)
assert.doesNotMatch(live('review'),/第 5 条/)
assert.doesNotMatch(live('review'),/当成保留了末字/)
choose('pair');act('verify')
assert.match(live('review'),/另一次录音.*缺一种/)
for(const i of [1,2,4]){
  listen(i)
  assert.match(live('listen'),/没有增加新的对照/)
  assert(one('[data-cc-tape="5"]').hidden)
}
listen(5);act('verify')
assert.match(live('review'),/分工可以保留.*71 号/)
assert.doesNotMatch(live('review'),/第 5 条/)
assert(!one('[data-cc-tape="5"]').hidden)
align([1,2,4,5]);choose('old');act('verify')
assert.match(live('review'),/录音选得有用.*保留了末字/)
choose('pair');act('verify')
const base=live('review')
assert.match(base,/分工有据/)
act('switch')
assert.equal(document.activeElement,one('#cc-variant'))
const control=one('#cc-variant')
change(control,3)
assert.equal(document.activeElement,control)
assert.match(proof(3).getAttribute('aria-label'),/第 3 条.*71 号.*缺字/)
align([1,2,4,5]);choose('pair');act('verify')
assert.match(live('review'),/仍然成立.*没有改变/)
change(control,1);align([1]);choose('old');act('verify')
assert.match(live('review'),/改派.*旧流程就丢字/)
change(control,0)
assert.equal(live('review'),base)
assert.match(proof(3).getAttribute('aria-label'),/第 3 条.*71 号.*保留/)
assert.match(text('[data-cc-selection]'),/第 1、2、4、5 条/)
assert.match(out('tapelog'),/只有 4 条.*已有 5 条.*第 3 条改为缺字.*第 1 条改为缺字/)
inspect()

// Every evidence subset crossed with each proposed assignment. Only the
// other take (71) can change without changing the decision about take 17.
let checked=0
for(const v of [0,1,2,3,5]){
  for(const who of ['old','a','b','pair']){
    act('reset-studio')
    if(v){unlock();change('#cc-variant',v)}
    else listen(5)
    const wanted=v===1?'old':v===2?'a':v===5?'b':'pair'
    const exact={old:1,a:3,b:17,pair:27}[wanted]
    choose(who)
    for(let mask=0;mask<32;mask++){
      align([1,2,3,4,5].filter(i=>(mask>>(i-1))&1))
      act('verify')
      const message=live('review')
      assert(message.length>0)
      const ok=who===wanted&&mask===exact
      assert.equal(/^分工有据|^分工和证据仍然成立|^这次可以改派/.test(message),ok,JSON.stringify({v,who,mask,message}))
      assert.equal(message.startsWith('这次可以改派'),ok&&[1,2,5].includes(v))
      if(mask!==0&&!ok){
        assert.equal(message.startsWith('分工可以保留'),who===wanted)
        assert.equal(message.startsWith('录音选得有用'),mask===exact)
        assert.equal(message.includes('71 号'),!!(mask&4))
        const hasShort=Boolean(exact&~mask)
        const hasExtra17=Boolean((mask&~exact)&~4)
        assert.equal(message.includes('有多勾的录音'),!hasShort&&hasExtra17)
        assert.equal(message.includes('缺必需对照，尚不支持该分工'),hasShort&&hasExtra17)
      }
      checked++
    }
  }
}
act('reset-studio');unlock()
change('#cc-variant',5);align([1,2]);choose('a');act('verify')
assert.doesNotMatch(live('review'),/有多勾的录音/)
assert.match(live('review'),/缺必需对照，尚不支持该分工/)
change('#cc-variant',1);align([4]);choose('old');act('verify')
assert.doesNotMatch(live('review'),/有多勾的录音/)
assert.match(live('review'),/缺必需对照，尚不支持该分工.*少了旧流程的对照/)
align([1,4]);choose('old');act('verify')
assert.match(live('review'),/有多勾的录音/)
act('reset-studio')
assert(one('#cc-whatif').hidden&&one('[data-cc-tape="5"]').hidden&&!one('#cc-listen').hidden)
assert.equal(one('#cc-request').value,'')
assert.equal(live('review'),'')
assert.equal(all('#cc-studio input:checked').length,0)
assert.match(out('tapelog'),/尚无记录/)
close()
console.log('Anth-18: '+printouts+' star prints, 64 sample sets, '+checked+' studio decisions, held claims, undo, resets, assets and links OK')
