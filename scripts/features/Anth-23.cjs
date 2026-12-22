'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {one,all,click,change,inspect,document,close,assert}=require('./harness.cjs')('Anth-23')
const pick=key=>one('[data-bk="'+key+'"]')
const part=(unit,selector='')=>one(('[data-bk-unit="'+unit+'"] '+selector).trim())
const text=node=>node?.textContent.replace(/\s+/g,' ').trim()||''
const result=id=>text(part(id,'.bk-note'))
const log=id=>text(part(id,'.bk-log'))
const observe=id=>[...part(id).querySelectorAll('.bk-strip dd')].map(text)
const state=id=>[...part(id).querySelectorAll('.bk-facts dd')].map(text)
const focus=node=>assert.equal(document.activeElement,node)
const visible=(node,key)=>{
  assert(node&&!node.disabled&&!node.closest('[hidden],details:not([open])'),key+' missing or hidden')
  node.focus()
}
const act=key=>{
  const node=pick(key)
  visible(node,key)
  click(node)
  assert(document.activeElement.isConnected&&document.activeElement!==document.body,key+' lost focus')
}
const choose=(key,value)=>{
  const n=pick(key)
  visible(n,key)
  change(n,value)
  assert.equal(pick(key),n,'lost native control '+key)
  assert.equal(n.value,String(value),key+' lost selection')
  focus(n)
}
const answer=unit=>{
  const out=part(unit,'[data-bk-result]')
  assert(out&&document.getElementById(out.getAttribute('aria-describedby')))
  focus(out)
}
function reset(unit,target){
  act(unit+'-reset')
  focus(pick(target))
  assert(!log(unit)&&!result(unit))
  assert(pick(unit+'-undo').disabled)
}
function fold(key){click('[data-bk-fold="'+key+'"] summary')}
const refs=all('a')
for(const link of refs){
  const hash=link.getAttribute('href')
  assert.match(hash,/^#(source|learn)\//)
  const seg=hash.slice(1).split('/'),frag=seg.at(-1)
  const id=seg[0]==='learn'?seg.slice(1,3).join('-'):seg[1]
  if(id==='Anth-23'&&one('#'+frag))continue
  const raw=fs.readFileSync(path.join(__dirname,'../../site/library/',id+'.js'),'utf8')
  const data=JSON.parse(raw.slice(raw.indexOf('=')+1).replace(/;\s*$/,''))
  assert(data.parts.some(x=>x.id===frag||x.html.includes('id="'+frag+'"')),hash)
}
assert.equal(all('section').length,5)
for(const u of ['book','round','checks','cue']){
  assert.equal(result(u),'')
  assert(!log(u)&&pick(u+'-undo').disabled)
}
assert(!one('.bk-reading')&&!one('.bk-stale')&&!pick('retry')&&!pick('round-send')&&!pick('audit')&&!pick('cue-next'))
assert.deepEqual(all('.bk-meter i').map(x=>x.style.width),['14%','89%'])
assert.equal(all('.bk-key').length,6)
const title=()=>one('.bk-volume svg').getAttribute('aria-label')
assert.match(title(),/合书前的页码.*夹在第 42 页/)
act('old');answer('book')
assert.match(title(),/旧签.*夹在第 43 页/)
assert.match(result('book'),/旧签记的是页码 42.*位置 42 对应第 43 页/)
act('new');assert.match(title(),/新签.*夹在第 42 页/)
act('book-undo');focus(pick('new'));assert.match(title(),/夹在第 43 页/)
fold('books')
choose('page',84);assert.equal(result('book'),'')
assert(part('book','details').open)
act('old');assert.match(result('book'),/位置 84.*退到 83.*碰巧/)
act('sweep');assert.match(title(),/上次单读.*84/)
act('book-undo');assert.match(result('book'),/碰巧/)
reset('book','old')
const scores={a:1,b:2,c:84}
const counts=Object.keys(scores)
let turns=0
for(const v of counts){
  choose('book-ver',v)
  for(const n of [1,2,17,41,42,43,83,84]){
    choose('page',n)
    for(const k of ['old','new']){
      const expected=k==='new'||n===84||v==='c'||v==='b'&&n===42?n:n+1
      act(k);answer('book')
      assert.equal(text(one('.bk-volume strong')),'第 '+expected+' 页')
      assert(title().includes('夹在第 '+expected+' 页'))
      assert.equal(result('book').includes('回到原页'),n===expected)
      assert.equal(result('book').includes('碰巧'),n===84&&k==='old'&&v!=='c')
      turns++
    }
  }
  act('sweep')
  assert(result('book').includes('旧签 '+scores[v]+'/84 回到原页'))
  const grid=all('.bk-trays g')
  assert.equal(grid.length,84)
  grid.forEach((g,i)=>assert.equal(!!g.querySelector('circle'),v==='c'||i===83||v==='b'&&i===41))
  assert.equal(all('.bk-trays path').length,84-scores[v])
  reset('book','old')
}
assert.equal(turns,48)
inspect()

// The downstream copies have their own history. Restore a running attempt and
// an audited job after bringing in other drafts, even when their selectors are absent.
choose('book-ver','b');act('book-send')
focus(pick('place'));assert.equal(pick('round-ver').value,'b')
act('finish');answer('round');assert.match(result('round'),/实际走了另一条路/)
assert.deepEqual(observe('round'),['完成 · 1','2','失败 · 2/84'])
const first=log('round')
choose('book-ver','a');assert.equal(log('round'),first)
act('book-send');assert.equal(pick('round-ver').value,'a');assert.equal(log('round'),first)
act('round-undo');answer('round');assert.equal(log('round'),first)
act('retry');act('next-c')
assert.deepEqual(observe('round'),['完成 · 0','0','通过 · 84/84'])
assert.equal(all('[data-bk-unit="round"] .bk-log li').length,3)
assert(log('round').endsWith(first))
assert.match(result('round'),/检查通过/);assert.doesNotMatch(result('round'),/三次/)
act('round-send');focus(pick('pr-ver'));assert.equal(pick('pr-ver').value,'c')
act('judge');act('audit');const snapshot=log('checks')
act('round-fresh');choose('place','thread');choose('round-ver','a');act('finish')
assert.equal(log('checks'),snapshot);act('round-send');assert.equal(pick('pr-ver').value,'a')
assert.match(text(part('checks','.bk-copy')),/无返回码.*旧签验收未知/)
act('checks-undo');answer('checks');assert.equal(log('checks'),snapshot)
assert.equal(pick('pr-ver').value,'c')
assert.match(result('checks'),/另查结果/)
reset('book','old');assert.equal(log('checks'),snapshot)
reset('checks','pr-ver');reset('round','place')
inspect()

// Same draft, independent channels. Test a fourth failure and a real third retry fix.
for(const v of counts){
  choose('round-ver',v)
  for(const place of ['local','thread']){
    choose('place',place);assert(!pick('how'))
    act('return');answer('round')
    assert.deepEqual(observe('round'),['没运行',place==='local'?'0':'无返回码','未知'])
    assert(!pick('retry')&&pick('round-send'))
    assert.equal(result('round').includes('本机直接返回 0'),place==='local')
    assert.equal(result('round').includes('没有脚本返回码'),place==='thread')
    act('round-fresh');focus(pick('place'))
  }
  choose('place','cloud');assert.equal(pick('how').value,'usual')
  choose('how','timeout');act('finish')
  assert.deepEqual(observe('round'),['启动后超时','已取消','未知'])
  assert.match(result('round'),/10 分钟/);assert(!pick('retry'))
  act('round-fresh');choose('how','direct');act('return')
  if(v==='c')assert.deepEqual(observe('round'),['完成 · 0','0','通过 · 84/84'])
  else{
    assert.deepEqual(observe('round'),['完成 · 1','1','失败 · '+scores[v]+'/84'])
    assert.match(result('round'),/以为 Hook 本身出了错/)
  }
  assert(!pick('retry'))
  act('round-fresh');choose('how','absent')
  act('finish');assert(one('.bk-stale'));assert(pick('install')&&!pick('next-b'))
  assert.deepEqual(observe('round'),['缺件 · 1','2','未知'])
  assert.match(result('round'),/主线.*84\/84.*无法替它作证/)
  fold('rounds');const absent=log('round')
  act('install');assert(!one('.bk-stale'));assert(part('round','[data-bk-fold="rounds"]').open)
  assert(log('round').endsWith(absent))
  assert.equal(observe('round')[2],(v==='c'?'通过':'失败')+' · '+scores[v]+'/84')
  act('round-undo');focus(pick('install'));assert.equal(log('round'),absent)
  for(let i=2;i<=4;i++){
    act('retry')
    assert.deepEqual(observe('round'),['缺件 · 1',i===4?'0':'2','未知'])
    assert.equal(!!pick('install'),i<4)
  }
  assert.match(result('round'),/第四次失败.*仍需补齐检查器/)
  reset('round','place')
}
for(const ver of ['a','b']){
  choose('round-ver',ver)
  for(let n=1;n<=4;n++){
    act(n===1?'return':'retry');answer('round')
    assert.equal(!!pick('retry'),n<4)
    assert.equal(!!pick('round-send'),n===4)
    assert.deepEqual(observe('round'),['完成 · 1',n===4?'0':'2','失败 · '+scores[ver]+'/84'])
    assert.match(text(one('.bk-docket')),new RegExp('第 '+n+' 轮'))
  }
  assert.match(result('round'),/第四次失败.*错页还在/)
  act('round-undo');focus(pick('retry'))
  act('next-c');assert.match(result('round'),/检查通过/);assert.doesNotMatch(result('round'),/已退回三次/)
  assert.deepEqual(observe('round'),['完成 · 0','0','通过 · 84/84'])
  act('round-undo');act('round-fresh');act('round-undo');focus(pick('round-fresh'))
  assert.match(result('round'),/第 3 次退回/)
  reset('round','place')
}
act('return');assert(!part('round','[data-bk-fold="protocol"]').open)
act('next-b');assert.match(result('round'),/旧签 2\/84/)
assert(!pick('next-b'));act('next-c');assert.match(result('round'),/旧签 84\/84/)
fold('protocol');fold('streams');assert.match(text(part('round','[data-bk-fold="streams"]')),/80 行.*8,000 字节/)
reset('round','place');assert(!one('.bk-reading'))
inspect()

// A skipped job, a weakened question, a failed test and a blocked merge differ.
let jobs=0
for(const v of counts)for(const mode of ['both','new','skip'])for(const review of ['job','owner']){
  choose('pr-ver',v);choose('job',mode);choose('policy',review)
  assert(!result('checks'));assert(!pick('audit'))
  act('judge');answer('checks')
  const expectedBlock=mode==='both'?v!=='c':mode==='new'&&review==='owner'
  const rows=state('checks')
  assert.equal(rows[0],mode==='skip'?'没查':'84/84')
  assert.equal(rows[1],mode==='both'?scores[v]+'/84 · '+(v==='c'?'通过':'失败'):'没查')
  assert.equal(rows[2],mode==='skip'?'跳过，按通过计':mode==='both'&&v!=='c'?'失败':'通过')
  assert.equal(rows[3].startsWith('分支拦住了'),expectedBlock)
  assert.equal(!!pick('canary'),v!=='a')
  const past=log('checks')
  act('audit');answer('checks')
  assert(!pick('audit'))
  assert.deepEqual(state('checks'),rows)
  assert(result('checks').includes('旧签 '+scores[v]+'/84'))
  assert.equal(result('checks').includes('应暂停交付'),!expectedBlock&&v!=='c')
  assert.equal(result('checks').includes('仍须按规则等负责人批准'),expectedBlock&&v==='c')
  assert.equal(result('checks').includes('没有执行'),mode==='skip')
  assert.equal(result('checks').includes('验收表去掉了旧签这一行'),mode==='new')
  act('checks-undo');focus(pick('audit'))
  assert.equal(log('checks'),past)
  if(v!=='a'){
    act('canary')
    assert.equal(pick('pr-ver').value,'a')
    assert.equal(pick('job').value,mode)
    assert.equal(pick('policy').value,review)
    assert.equal(state('checks')[3].startsWith('分支拦住了'),mode==='both'||mode==='new'&&review==='owner')
    act('audit');assert.match(result('checks'),/第一处是第 1 页/)
    act('checks-undo');act('checks-undo');focus(pick('canary'))
    assert.equal(log('checks'),past)
  }
  reset('checks','pr-ver');jobs++
}
assert.equal(jobs,18)
inspect()

// Evidence, decision, and exact beat selection are evaluated independently.
act('cue-submit');answer('cue')
assert.match(result('cue'),/请选择.*请定/);assert(!log('cue'))
choose('tape','report');act('cue-submit');assert.match(result('cue'),/请定下一步/)
act('send');act('cue-submit');assert.match(result('cue'),/没有一拍的画面/)
reset('cue','tape')
const marks=()=>all('.bk-beat[aria-pressed=true]').map(n=>Number(n.textContent))
const chooseMarks=nums=>{
  for(let i=1;i<=8;i++)if(marks().includes(i)!==nums.includes(i))act('beat-'+i)
  assert.deepEqual(marks(),nums)
}
const lamps=()=>all('.bk-track:not(.bk-count)').map(n=>[...n.querySelectorAll('.bk-beats span')].map(text).join(''))
const old='○○●●●●○○',fresh='○○●●●○○○',blank='————————'
const doCue=(tape,decision,indices)=>{
  choose('tape',tape);act(decision);chooseMarks(indices);act('cue-submit');answer('cue')
}
function verifyScene(scene){
  const before=log('cue')
  const claim=['ask','fix','send'][scene]
  for(const tape of ['report','studio','previous','house']){
    choose('tape',tape)
    const footage=tape==='report'||tape==='house'&&!scene?blank:tape==='house'?fresh:old
    assert.deepEqual(lamps(),[scene===2?fresh:old,footage])
    assert(text(one('.bk-stage figcaption')).includes(scene===2?'新谱 · 亮灯在第 3、4、5 拍。':'原谱 · 亮灯在第 3、4、5、6 拍。'))
    for(const decision of ['fix','ask','send']){
      act(decision)
      for(const indices of [[],[6],[5],[5,6]]){
        chooseMarks(indices)
        act('cue-submit');answer('cue')
        const okTape=tape==='house',okDecision=claim===decision,okBeats=indices.join()===(scene===1?'6':'')
        const ok=okTape&&okDecision&&okBeats
        const feedback=result('cue')
        assert.equal(feedback.includes('交接理由还不完整'),!ok)
        assert.equal(!!pick('cue-next'),ok&&scene<2)
        if(!ok){
          assert.equal(feedback.includes('下一步选得合适'),okDecision)
          assert.equal(feedback.includes('圈拍可以保留'),okBeats)
          assert.equal(feedback.includes('版号却早了一版'),tape==='previous')
          assert.equal(feedback.includes('画面来自排练室'),tape==='studio')
          assert.equal(feedback.includes('没有一拍的画面'),tape==='report')
          assert.equal(feedback.includes('以下按剧场第 6 版回放和当前谱面核对'),!okTape&&scene>0)
          assert.equal(feedback.includes('当前还没有剧场第 6 版回放'),!okTape&&!scene)
        }
        act('cue-undo');focus(pick('cue-submit'))
        assert.equal(log('cue'),before)
      }
    }
  }
  doCue('house',claim,scene===1?[6]:[])
  assert.equal(!!pick('cue-next'),scene<2)
}
for(let n=0;n<3;n++){
  verifyScene(n)
  if(n!==2){
    const last=log('cue')
    act('cue-next');focus(one('[data-bk-scene]'))
    assert.equal(log('cue'),last)
    assert.equal(result('cue'),'')
    assert.deepEqual(marks(),[])
    act('cue-undo');focus(pick('cue-next'));assert.equal(log('cue'),last)
    act('cue-next')
  }
}
assert.match(result('cue'),/排练组可以接手/)
assert.match(log('cue'),/新谱.*原谱.*第 6 拍.*剧场还没送来第 6 版/)
assert.deepEqual(lamps(),[fresh,fresh])
reset('cue','tape');assert.deepEqual(lamps(),[old,blank])
assert(!pick('cue-next'))
close()
console.log('Anth-23 · 48 次翻页与 252 个格位、三处入口、缺件与限次、跨段撤销、'+jobs+' 个 PR 组合、144 次剧场判断和 '+refs.length+' 处站内链接通过')
