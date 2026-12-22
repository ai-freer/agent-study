'use strict'
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const {window,document,host,one,all,click,change,inspect,assert,close}=require('./harness.cjs')('Anth-11')
const box=k=>one(`[data-lm="${k}"]`)
const read=k=>box(k).textContent.replace(/\s+/g,' ').trim()
const control=k=>one(`[data-loom="${k}"],[name="lm-${k}"]`)
const go=(...steps)=>{
  for(const step of steps){
    const [key,v]=step.split('='),el=control(key)
    assert(el&&!el.disabled&&!el.closest('[hidden]'),step)
    el.focus()
    if(v===undefined)click(el)
    else{
      assert([...el.options].some(o=>o.value===v),step)
      change(el,v)
      assert.equal(el.value,v)
      assert.equal(document.activeElement,el)
      assert.equal(control(key),el)
    }
    assert(host.contains(document.activeElement),'focus lost after '+step)
  }
}
const after=(key,pattern)=>assert.match(read(key),pattern)
const last=()=>read('events').split('值班员的操作')[0]
const active=()=>document.activeElement
const presses=()=>all('[data-loom^="doc-"][aria-pressed=true]').map(n=>n.dataset.loom)
assert.equal(all('select').length,new Set(all('select').map(n=>n.name)).size)
assert.equal(all('[data-loom]').length,new Set(all('[data-loom]').map(n=>n.dataset.loom)).size)
for(const key of ['book','time','cut','case'])assert(control(key+'-undo').disabled)
assert(!read('fabric')&&!read('woven')&&!read('timing')&&!read('signed'))
assert.equal(all('.lm-band').length,1)
assert(window.studyFeatures['Anth-11'].render().includes('工作盘已保存'))
assert.deepEqual(all('[data-exhibit]').map(n=>n.dataset.exhibit),['0','1','2','3'])
const site=path.resolve(__dirname,'../../site')
for(const n of all('[data-exhibit]')){
  const name='11-0'+n.dataset.exhibit+'.webp'
  assert(fs.statSync(path.join(site,'local-media/Anth-11',name)).size>1000)
}
for(const hash of new Set(all('a').map(a=>a.hash))){
  const parts=hash.slice(1).split('/'),key=parts.slice(1,-1).join('-'),section=parts.at(-1)
  const ctx={window:{STUDY:{}}}
  vm.runInNewContext(fs.readFileSync(path.join(site,'library',key+'.js'),'utf8'),ctx)
  assert(ctx.window.STUDY[key].parts.some(p=>p.id===section||p.html.includes('id="'+section+'"')),hash)
}

// Same opening, opposite order of saving and replacing.
go('replace','check')
after('case-news',/进程已退/)
go('wake')
after('board',/空白/)
go('check')
after('case-news',/先取回会话/)
go('history','check')
after('fabric',/一版 · 鱼头向右/)
assert.equal(all('[data-lm=fabric] g[transform*="scale(-1"]').length,3)
go('store')
after('case-news',/库里没有发生改动/)
go('save','replay')
const pinned=one('[data-lm=record] details').textContent
go('inspect','wake','history','check','store','replace','check')
assert.equal(one('[data-lm=record] details').textContent,pinned)
after('fabric',/二版 · 鱼头向左/)
assert.equal(all('[data-lm=fabric] g[transform*="scale(-1"]').length,0)
after('events',/E5.*E6/)
const firstLog=last()
go('repeat','repeat')
assert.equal(last(),firstLog)
after('case-news',/proof-2.*E6/)
go('check')
assert.notEqual(last(),firstLog)
go('case-undo')
assert.equal(last(),firstLog)
assert.equal(active(),control('check'))
go('case-reset')
assert.equal(active(),control('inspect'))
assert(!read('record')&&!read('events').includes('E5'))
go('connect','history','store','repeat')
after('case-news',/还没有核验记录/)
go('wake','wake');after('case-news',/不再新开/)
go('history','check','replace','case-undo')
after('fabric',/二版 · 鱼头向左/)
go('case-reset')
for(const shop of ['quay','hill','lake'])for(const stock of ['path','old','latest']){
  go('shop='+shop,'stock='+stock,'replay')
  after('board',/E4.*线路待查/)
  assert(!read('events').includes('E5'))
  go('inspect')
  if(shop==='quay'){
    after('board',/进程已退出/)
    go('wake','history','check')
    after('fabric',/二版 · 鱼头向左/)
  }
  if(shop==='hill'){
    assert(!read('events').includes('E5'))
    go('connect')
    after('board',/E4.*已连通/)
    go('wake','history','check')
    after('events',/E5工具报错/)
    after('board',/E5.*已连通/)
    go('case-undo')
    assert(!read('events').includes('E5'))
    go('check')
    after('case-news',/工具错误/)
    assert.equal(read('fabric'),'')
  }
  if(shop==='lake'){
    after('board',/断流/)
    go('check')
    after('fabric',/二版.*仍未接通/)
    after('board',/E4.*进程 · 读到 E6/)
    go('connect')
    after('board',/E6.*已连通/)
    assert(!read('fabric').includes('未接通'))
  }
  go('replace','check')
  const expected={path:'无文件',old:'一版 · 鱼头向右',latest:'二版 · 鱼头向左'}[stock]
  assert(read('fabric').includes(expected),shop+stock)
  inspect()
}
go('case-reset','shop=hill','stock=latest','replace','check','save')
const caseText=read('record')

// All intervals and all three transforms. A changed selection cannot rewrite an old request.
go('weave')
after('cut-news',/还没有调阅/)
go('fetch','weave')
after('cut-news',/先预测/)
go('guess=left','weave')
after('cut-news',/鱼头向右.*删掉/)
const oldWindow=one('.lm-copy').textContent
go('filter=raw')
assert.equal(one('.lm-copy').textContent,oldWindow)
go('guess=left','weave')
after('cut-news',/鱼头向左.*相同/)
assert.equal(all('.lm-copy')[1].textContent,oldWindow)
go('cut-undo')
assert.equal(control('guess').value,'left')
assert.equal(one('.lm-copy').textContent,oldWindow)
go('cut-reset')
assert.equal(active(),control('start'))
let slices=0
for(let i=1;i<=4;i++)for(let j=1;j<=4;j++)for(const how of ['raw','brief','progress']){
  go('cut-reset','start='+i,'until='+j,'filter='+how,'fetch')
  if(i>j){
    after('cut-news',/起点在终点后面/)
    assert(!read('pulled')&&!read('woven'))
  }else{
    assert.equal(all('[data-lm=pulled] li').length,j-i+1)
    const left=how==='raw'?i<=2&&2<=j:how==='brief'&&(i===2||j===2)
    const right=!left&&i===1&&how!=='progress'
    go('guess='+(left?'left':right?'right':'stop'),'weave')
    after('cut-news',/和预判相同/)
    assert.equal(!!one('[data-lm=woven] svg'),!!(left||right))
    assert.equal(!!one('[data-lm=woven] g[transform*="scale(-1"]'),right)
    go('start='+(i===1?2:1))
    assert(!read('pulled')&&read('woven'))
  }
  slices++
}
assert.equal(caseText,read('record'))
inspect()

// Timings from independent equations, including warm start, delayed response and extra transport.
const pct=n=>n*6.25+'%'
const direction=(a,b)=>a===b?'even':a<b?'sooner':'later'
go('measure');after('time-news',/分别估一次/)
go('first=sooner','end=sooner','measure')
after('time-news',/首个响应早 3 秒，预判相符.*做完同一刻，与预判不同/)
go('extra=long')
after('old-time',/首字 5 秒，完成 8 秒/)
assert(!read('timing'))
go('time-undo')
assert(read('timing'))
assert.equal(active(),control('extra'))
let tests=0
for(const task of ['speak','talk','silent'])for(const [prep,p] of Object.entries({cold:3,hot:0,slow:7}))
for(const [call,c] of Object.entries({near:0,far:1,long:3})){
  const first=task==='silent'?[p+6,p+6+c]:[p+2,2]
  const end=task==='silent'?first:task==='talk'?[p+4,4]:[p+5,p+5+c]
  go('job='+task,'prep='+prep,'extra='+call,'first='+direction(first[1],first[0]),'end='+direction(end[1],end[0]),'measure')
  assert.equal((read('time-news').match(/预判相符/g)||[]).length,2)
  const lines=all('.lm-line')
  assert.equal(lines.length,2)
  inspect()
  for(let i=0;i<2;i++){
    const row=lines[i]
    assert.equal(row.querySelector('.lm-fin').style.left,pct(end[i]))
    assert.equal(row.querySelector('.lm-caret').style.left,pct(first[i]))
    assert.equal(!!row.querySelector('.lm-caret.lm-last'),first[i]===16)
    assert.equal(!!row.querySelector('.lm-fin.lm-last'),end[i]===16)
    if(first[i]===16)assert.equal(row.querySelector('.lm-caret path').getAttribute('d'),'M2 2H14V12Z')
    let left=0
    for(const segment of row.querySelectorAll('.lm-seg')){
      assert.equal(parseFloat(segment.style.left),left)
      left+=parseFloat(segment.style.width)
    }
    assert.equal(left,parseFloat(pct(end[i])))
    assert(row.textContent.includes('首字 '+first[i]+' 秒 · 完成 '+end[i]+' 秒'))
  }
  assert.equal(!!one('.lm-track .lm-rpc'),c>0&&task!=='talk')
  tests++
}
go('time-reset')
assert.equal(active(),control('job'))
assert(!read('old-time')&&!read('timing'))
inspect()

// Decisions, sufficient evidence and an actual reversal are independent.
go('action=west','doc-old','doc-job','decide')
after('book-news',/处置可保留.*昨晚/)
go('doc-old','doc-place','action=east','decide')
after('book-news',/东台.*材料暂不评定/)
go('action=west','decide','change=move','newAction=archive','test')
after('flip-news',/确实会改变/)
go('newAction=east','test')
const signed=read('signed')
assert(signed.includes('西台拍一张')&&signed.includes('东台拍一张'))
go('doc-place')
assert(box('change-box').hidden)
go('book-undo')
assert(!box('change-box').hidden)
assert.equal(control('change').value,'move')
assert.deepEqual(presses().sort(),['doc-job','doc-place'])
go('book=bamboo','action=wait','doc-job','decide','change=found','newAction=archive','test')
assert(read('signed').startsWith(signed))
go('book=bell','action=archive','doc-job','decide','change=amend','newAction=wait','test')
assert.equal(all('[data-lm=signed] p').length,3)
go('book-undo')
assert.equal(all('[data-lm=signed] p').length,2)
go('book-undo','book-undo','book-undo','book-undo','book-undo','book-undo')
assert.equal(control('book').value,'bamboo')
assert.equal(control('change').value,'found')
assert.equal(control('newAction').value,'archive')
go('book-reset')
assert.equal(active(),control('book'))
assert(!read('signed')&&!presses().length)
go('book=bell','action=archive','doc-job','doc-old','decide')
after('book-news',/已核到原片.*昨晚的机位/)
go('book=bamboo','action=wait','doc-job','doc-old','decide')
after('book-news',/昨晚的机位.*办到哪一步/)
const moves=['east','west','wait','archive']
let orders=0,flips=0
for(const [volume,want,mask,flip,dest] of [['pear','west',3,'move','east'],['bamboo','wait',1,'found','archive'],['bell','archive',1,'amend','wait']]){
  go('book-reset','book='+volume)
  let old=0
  const selectMask=next=>{
    for(const [i,k] of ['job','place','old','tip','memo'].entries())if((old^next)&(1<<i))go('doc-'+k)
    old=next
  }
  for(let n=0;n<32;n++){
    const subset=n^(n>>1)
    selectMask(subset)
    for(const decision of moves){
      go('action='+decision,'decide')
      assert.equal(!box('change-box').hidden,decision===want&&subset===mask)
      if(subset&&decision!==want){
        const hint=read('book-news')
        assert.match(hint,{east:/在东台/,west:/在西台/,archive:/交卷/,wait:/停拍查询/}[decision])
        assert.match(hint,/材料暂不评定/)
        assert.doesNotMatch(hint,/处置可保留|原件支持|不碰两台|还缺能把|记录可用|去掉无关/)
      }
      orders++
    }
  }
  selectMask(mask)
  go('action='+want,'decide')
  const amendments=[...control('change').options].slice(1)
  const lengths=amendments.map(o=>o.textContent.length)
  assert(Math.max(...lengths)-Math.min(...lengths)<=3)
  assert(lengths.some((n,i)=>amendments[i].value!==flip && n>=amendments.find(x=>x.value===flip).textContent.length))
  for(const op of amendments){
    go('change='+op.value)
    for(const proposal of moves){
      go('newAction='+proposal,'test')
      const ok=op.value===flip&&proposal===dest
      if(ok)assert(read('signed').includes(op.textContent))
      else assert.match(read('flip-news'),/会改变决定|原来的决定|原决定/)
      if(op.value===flip&&!ok){
        const hint=read('flip-news')
        assert.match(hint,{east:/东台/,west:/西台/,archive:/交卷/,wait:/查 /}[proposal])
        assert.doesNotMatch(hint,/undefined|再拍一遍/)
        if(proposal==='wait')assert.doesNotMatch(hint,/补拍|重拍/)
      }
      flips++
    }
  }
  assert.equal(all('[data-lm=signed] p').length,1)
  inspect()
}
for(const lab of ['case','cut','time','book'])go(lab+'-reset')
assert.equal(all('button:disabled').length,4)
close()
console.log('Anth-11 OK · 9 outages, '+slices+' slices, '+tests+' timing pairs, '+orders+' handoffs, '+flips+' amendments')
