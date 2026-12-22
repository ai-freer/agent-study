'use strict'

const fs=require('node:fs')
const path=require('node:path')
const {host,document,one,all,click,change,assert,inspect,close}=require('./harness.cjs')('0-2')
assert.equal(one('.cy-original img').getAttribute('src'),'local-media/DS-17/p49.png')
assert.match(one('.cy-original').closest('details').textContent,/75 调到 80/)
assert.match(one('.cy-original figcaption').textContent,/第 48 页正文.*单调增长/)
assert.doesNotMatch(one('.cy-original').closest('details').textContent,/每条轨迹平均输出的 Token 都变多/)

const field=k=>`[name="cy-${k}"]`
const button=k=>`[data-cy="${k}"]`
const box=(k,v)=>field(k)+`[value="${v}"]`
const run=k=>click(button(k))
const text=s=>one(s).textContent.replace(/\s+/g,' ').trim()
const num=x=>x.toLocaleString('en-US',{maximumFractionDigits:1})
const pick=(k,v)=>{
  const item=one(field(k))
  item.focus()
  change(item,v)
  assert.equal(one(field(k)),item)
  assert.equal(document.activeElement,item)
  assert.equal(item.value,String(v))
}
const tick=(k,v,on)=>{
  const item=one(box(k,v))
  if(item.checked!==on)click(item)
  assert.equal(item.checked,on)
}
const receipt=()=>text('.cy-result')
const mark=()=>{
  run('mark')
  return text('.cy-tape-result')
}
const hold=k=>one(button(k)).getAttribute('aria-disabled')==='true'
function row(i,length,hit){
  const area=`[data-cy-row="${i}"]`
  const amount=selector=>all(area+' '+selector).reduce((sum,el)=>sum+Number(el.style.gridColumn.slice(5))*256,0)
  assert.deepEqual(all(area+' .cy-line b').map(node=>node.textContent),[num(length),num(hit)])
  assert.equal(amount('.cy-block'),length)
  assert.equal(amount('.cy-used'),hit)
  assert.equal(one(area+' .cy-strip').getAttribute('aria-label').includes(`最前 ${num(hit)} 个 Token`),true)
  assert(!one(area+' .cy-block:not(.cy-used) ~ .cy-used'))
  assert(length<=5376)
}
function anchors(){
  const documents=new Map()
  for(const link of all('a[href^="#"]')){
    const parts=link.getAttribute('href').slice(1).split('/')
    const name=parts[0]==='learn'?parts.slice(1,3).join('-'):parts[1]
    const id=parts.at(-1)
    if(name==='0-2'&&!id.startsWith('sec-')){assert(one('#'+id));continue}
    if(!documents.has(name)){
      const source=fs.readFileSync(path.resolve(__dirname,`../../site/library/${name}.js`),'utf8')
      documents.set(name,JSON.parse(source.slice(source.indexOf('=')+1).trim().replace(/;$/,'')))
    }
    const page=documents.get(name)
    assert(page.parts.some(p=>p.id===id||p.html.includes(`id="${id}"`)),link.href)
  }
  assert(all('a[href^="https:"]').every(a=>a.target==='_blank'&&a.rel.includes('noopener')))
  return all('a[href^="#"]').length
}
function firstAttempt(){
  assert(hold('restore'))
  assert.equal(receipt(),'')
  assert.equal(one(field('plan')).value,'memo')
  assert.equal(one(field('place')).value,'queue')
  assert.deepEqual(all('[name=cy-note]:checked').map(el=>el.value),['e','r'])
  row(1,2048,0)
  row(2,3584,2048)
  row(3,4608,3584)
  row(4,2048,1536)
  run('try')
  assert.match(receipt(),/缺委托、撤回/)
  assert.doesNotMatch(receipt(),/撤回 · 补查/)
  const original=receipt()
  run('try')
  row(5,2560,2048)
  const patched=receipt()
  assert.match(patched,/第 5 次共读 14,848，复用 9,216/)
  assert.match(patched,/折 6,553.6/)
  assert.match(patched,/多花 204.8/)
  assert(patched.startsWith(original.split('可从外部')[0].trim()))
  run('try')
  assert.equal(receipt(),patched)
  pick('plan','whole')
  assert.match(text('.cy-prior'),/补查后齐备.*1,382.4/)
  assert(!receipt())
  pick('place','front')
  row(4,5376,1536)
  run('try')
  const full=receipt()
  pick('place','tail')
  row(4,5376,4608)
  run('try')
  assert.equal(receipt().split('截至')[0],full.split('截至')[0])
  assert.notEqual(receipt(),full)
  run('restore')
  assert.equal(receipt(),full)
  run('restore')
  assert.equal(one(field('place')).value,'tail')
  run('restart')
  assert(hold('restore'))
  assert(!receipt())
  run('restore')
  assert(!receipt())
  run('try')
  run('try')
  pick('place','tail')
  run('restore')
  assert.equal(receipt(),patched)
  assert.equal(one(field('place')).value,'queue')
}
function allPlans(){
  let count=0,missingCount=0
  const tag=['委托','原句与出处','版本','撤回']
  for(const plan of ['whole','clear','memo']){
    for(const place of ['queue','front','tail']){
      for(let mask=plan==='memo'?0:7;mask<8;mask++){
        run('restart')
        pick('plan',plan)
        pick('place',place)
        if(plan==='memo')for(const [i,key] of ['u','e','r'].entries())tick('note',key,!!(mask&(1<<i)))
        const included=mask|(place==='queue'?0:8)
        const gaps=tag.filter((_,i)=>!(included&(1<<i)))
        const blocks=[0,1,2].filter(i=>mask&(1<<i)).length
        const length=(plan==='memo'?1536+256*blocks:plan==='whole'?5120:4096)+(place==='queue'?0:256)
        const hit=place==='front'||plan==='memo'?1536:plan==='whole'?4608:2560
        const bill10=length*10-hit*9
        row(4,length,hit)
        assert.equal(text('.cy-plan .cy-bill strong'),num(bill10/10))
        run('try')
        count++
        const check=one('.cy-check')
        assert.equal(check.dataset.cyReady,String(!gaps.length))
        assert.equal(all('.cy-check details p b').length,4-gaps.length)
        assert.deepEqual(all('.cy-check li b').map(b=>b.textContent),gaps)
        assert(receipt().includes(`共读 ${num(length+10240)}，复用 ${num(hit+5632)}`))
        assert(receipt().includes(`合计折 ${num((51712+bill10)/10)}`))
        if(gaps.length){
          missingCount++
          const log=check.innerHTML
          run('try')
          assert.equal(one('.cy-check').innerHTML,log)
          const gap=256*gaps.length
          row(5,length+gap,length)
          assert.equal(one('.cy-patch .cy-check').dataset.cyReady,'true')
          assert.equal(text('.cy-patch .cy-bill strong'),num(length/10+gap))
          assert.equal(all('.cy-patch details p b').filter(node=>node.textContent.includes('补查')).length,gaps.length)
          assert(receipt().includes(`补查多花 ${num(length/10)}`))
        }else assert(!one('.cy-patch'))
        assert(hold('try'))
        assert.match(receipt(),/先回读 P4 第 2 版/)
        assert.doesNotMatch(receipt(),/已发送|已撤下|已经撤下/)
        inspect()
      }
    }
  }
  run('restart')
  return {count,missingCount}
}
function allPrices(){
  let count=0
  pick('place','tail')
  pick('plan','whole')
  run('try')
  const journal=one('.cy-journal').innerHTML
  for(const route of ['warm','cold']){
    pick('route',route)
    for(let m=0;m<=9;m++){
      pick('more',m)
      const diff=route==='warm'?8192-1024*m:-10240-1024*m
      const result=text('.cy-price-title strong')
      assert(result.includes(diff===0?'累计输入费恰好相同':(diff>0?'多付 ':'少付 ')+num(Math.abs(diff)/10)))
      assert.equal(text('.cy-price-alert'),result)
      const formula=text('.cy-price-result p + p')
      if(route==='cold')assert(formula.includes(`累计省下 1,024 ＋ ${m} × 102.4 ＝ ${num(-diff/10)}`))
      else assert.equal(formula.includes('负数表示'),m===9)
      assert.equal(text('.cy-here b'),String(m))
      assert.equal(all('.cy-future').length,9-m)
      assert.equal(all('.cy-audit>div').length,m+2)
      for(const side of ['whole','clear']){
        const base=side==='whole'?5376:4352
        const initialHit=route==='cold'?0:side==='whole'?4608:2560
        const total=(m+1)*base+128*m*(m+1)
        const saved=initialHit+m*base+128*m*(m-1)
        const end=base+256*m
        const bill=total*10-saved*9
        const ledger=`[data-cy-side="${side}"]`
        assert.equal(text(ledger+' b'),num(bill/10))
        assert(text(ledger).includes(`共读 ${num(total)}，复用 ${num(saved)}`))
        assert(text(ledger).includes(`末次输入 ${num(end)}，余 ${num(7680-end)}`))
        const column=side==='whole'?2:3
        const lastHit=m?end-256:initialHit
        assert.equal(text(`.cy-audit>div:last-child>span:nth-child(${column})`),
          `${num((end*10-9*lastHit)/10)} (${num(lastHit)})`)
      }
      count++
    }
  }
  run('reprice')
  assert.equal(one(field('route')).value,'warm')
  assert.equal(one(field('more')).value,'2')
  assert.equal(one('.cy-journal').innerHTML,journal)
  return count
}
function tapeTrial(){
  assert(one(button('later')).hidden)
  run('later')
  assert.match(text('.cy-target'),/H7/)
  assert(one(box('file','next')).disabled)
  assert.match(mark(),/先决定/)
  tick('file','digest',false)
  tick('file','old',false)
  pick('choice','missing')
  assert.match(mark(),/母带的原始标记/)
  assert.doesNotMatch(text('.cy-tape-result'),/时长|6 秒私聊/)
  tick('file','digest',true)
  assert.match(mark(),/6 秒私聊/)
  tick('file','old',true)
  pick('choice','locate')
  const seconds=one(field('second'))
  let aligned=false
  seconds.getBoundingClientRect=()=>({top:809,bottom:853,height:44})
  seconds.scrollIntoView=options=>{aligned=options.block==='center'}
  pick('second',28)
  assert(aligned)
  delete seconds.getBoundingClientRect
  delete seconds.scrollIntoView
  assert.match(mark(),/找不到母带/)
  tick('file','mark',true)
  assert.match(mark(),/装不下/)
  tick('file','digest',false)
  assert.match(mark(),/其他版本/)
  pick('choice','missing')
  assert.match(mark(),/暂缓有道理/)
  tick('file','old',false)
  tick('file','now',true)
  assert.match(mark(),/可以直接换算/)
  pick('choice','none')
  assert.match(mark(),/裁切只涉及开头/)
  pick('choice','locate')
  for(const v of ['',-1,120,28.5]){
    pick('second',v)
    assert.match(mark(),/整数秒/)
  }
  for(const [v,why] of [[40,/母带上/],[32,/H6/],[34,/起点减去/],[28,/28 至 34/]]){
    pick('second',v)
    assert.match(mark(),why)
  }
  assert(!one(button('later')).hidden)
  tick('file','mark',false)
  assert(one(button('later')).hidden)
  assert(!hold('mark'))
  assert.doesNotMatch(text('.cy-tape-result'),/28 至 34/)
  tick('file','mark',true)
  mark()
  run('later')
  assert.equal(document.activeElement,one(field('file')))
  assert.equal(one(field('choice')).value,'blank')
  assert.equal(one(field('second')).value,'')
  assert.match(text('.cy-trail'),/H7 第 28/)
  assert.equal(one(box('file','next')).disabled,true)
  pick('choice','locate')
  pick('second',28)
  assert.match(mark(),/版本已经变了/)
  pick('choice','none')
  assert.match(mark(),/缺少 H8 的时间轴/)
  pick('choice','missing')
  assert.match(mark(),/先查 H8/)
  run('later')
  assert(!one(box('file','next')).disabled)
  assert.equal(all('.cy-trail p').length,2)
  pick('choice','none')
  assert.match(mark(),/其他版本/)
  tick('file','now',false)
  tick('file','next',true)
  pick('choice','missing')
  assert.match(mark(),/已经进窗/)
  pick('choice','locate')
  for(const offset of [0,29]){
    pick('second',offset)
    assert.match(mark(),/母带第 46 秒.*任何起点.*误标/)
    assert.doesNotMatch(text('.cy-tape-result'),/误删/)
  }
  pick('choice','none')
  assert.match(mark(),/没有交集/)
  assert(hold('mark'))
  assert(one(button('later')).hidden)
  run('again')
  assert(!text('.cy-tape-result').includes('没有交集'))
  assert(one(box('file','next')).disabled)
  assert(!text('.cy-trail'))
  assert.deepEqual(all('[name=cy-file]:checked').map(el=>el.value),['digest','old'])
  assert.match(receipt(),/先回读 P4/)
  assert.equal(one(field('more')).value,'2')
}
try{
  assert.equal(host.querySelectorAll('section').length,5)
  const links=anchors()
  firstAttempt()
  const {count,missingCount}=allPlans()
  const scenarios=allPrices()
  tapeTrial()
  inspect()
  console.log(`0-2 · DOM ${count} 份方案，${missingCount} 条补查，${scenarios} 组续读，${links} 个站内锚点，录音题换版与重做通过`)
}finally{close()}
