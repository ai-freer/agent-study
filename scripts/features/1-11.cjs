'use strict'
const fs=require('node:fs'),path=require('node:path')
const {one,all,assert,click,document,host,inspect,close}=require('./harness.cjs')('1-11')
const node=k=>one('[data-kj="'+k+'"]')
const scope=id=>'[data-kj-unit="'+id+'"]'
const text=(id,selector='')=>one(scope(id)+' '+selector)?.textContent.replace(/\s+/g,' ').trim()||''
const reply=id=>text(id,'.kj-report')
const pressed=k=>node(k).getAttribute('aria-pressed')==='true'
const stats=()=>one('[data-kj-stats]').dataset.kjStats.split(',').map(Number)
const comparison=()=>all('.kj-table [role=row]').slice(1).map(tr=>{
  const label=tr.querySelector('[role=rowheader]').textContent
  const pending=tr.querySelector('button')
  if(pending){
    assert.match(label,/尚未试裁/)
    assert.equal(pending.parentElement.getAttribute('aria-colspan'),'4')
    assert(pending.getAttribute('aria-label').includes(label.replace('尚未试裁','')))
    return null
  }
  const cells=[...tr.querySelectorAll('[role=cell]')]
  assert.deepEqual(cells.map(td=>td.querySelector('.kj-cell-name').textContent),['首裁错','先问','标注','模型费'])
  const numbers=cells.map(td=>td.lastChild.textContent)
  assert(label.includes(numbers[0].startsWith('0/')?'首裁合格':'首裁不合格'))
  return numbers
})
const go=(...steps)=>{
  for(const k of steps){
    const target=node(k)
    assert(target&&!target.disabled,'unavailable: '+k)
    assert.equal(all('[data-kj="'+k+'"]').length,1,k)
    assert(!target.closest('[hidden],details:not([open])'))
    click(target)
    assert(host.contains(document.activeElement),'focus lost: '+k)
    assert(!document.activeElement.disabled,'disabled focus: '+k)
  }
}
const focus=key=>assert.equal(document.activeElement.dataset.kjHead||document.activeElement.dataset.kj,key)
const choose=(k,sel)=>{if(pressed(k)!==sel)go(k)}
for(const a of all('a')){
  const parts=a.hash.slice(1).split('/')
  const page=parts[0]==='learn'?parts[1]+'-'+parts[2]:parts[1]
  const section=parts.at(-1)
  const raw=fs.readFileSync(path.join(__dirname,'../../site/library/'+page+'.js'),'utf8')
  if(page==='1-11'&&section==='experiment')assert(one('#experiment'))
  else assert(raw.includes('"id":"'+section+'"')||raw.includes('id=\\"'+section+'\\"'),a.hash)
}
assert.equal(all('a').length,20)
assert.equal(all('.kj-report').length,0)
assert(!host.textContent.includes('壶嘴少了'))
assert(!host.textContent.includes('清晨'))
assert(!host.textContent.includes('河湾线'))
assert.match(one('#kj-trial').textContent,/错一张，这套问法就不能采用.*巡检和排队未计时/s)
assert(!one('.kj-table')&&!one('[data-kj-fold=offsets]'))
assert(!one('.kj-backlight'))
go('open-auto')
focus('result')
assert.match(reply('open'),/壶嘴少了 16 像素.*首图 3 秒.*18 秒.*12 分/)
assert.equal(one('#experiment .kj-crop').getAttribute('viewBox'),'108 0 180 180')
go('open-ask')
assert.match(reply('open'),/两端都在.*11 秒.*6 分/)
assert.match(text('open'),/直接裁 · 壶嘴少了 16 像素 · 18 秒/)
go('open-undo','open-carry')
focus('plan')
assert(!pressed('batch-mark-pair')&&!pressed('batch-mark-one'))
go('batch-run')
assert.deepEqual(stats(),[0,1,8,12,54])
assert.match(reply('batch'),/^首裁不合格.*不能采用.*石青.*1\/8/)
assert.doesNotMatch(reply('batch'),/省下|快了/)
assert.match(text('batch'),/标注 0 × 8 ＋ 1 × 12 ＝ 12 秒。巡检和排队未计时/)
assert.doesNotMatch(text('batch'),/旧模型错|4\/8|两代都|旧模型 34/)
assert.doesNotMatch(text('batch','[data-kj-fold=offsets]'),/旧模型|34 像素/)
assert.deepEqual(comparison(),[null,null,null,['1/8','0 次','12 秒','54 分']])
go('batch-photo-7')
focus('photo')
assert.match(text('batch','.kj-detail'),/茶烟.*两端都在.*70 和 230.*70 到 250/)
go('batch-mark-pair')
assert(!one('[data-kj-stats]'))
assert.match(text('batch','.kj-ledger'),/石青/)
go('batch-run')
assert.deepEqual(stats(),[2,0,8,16,48])
assert.match(text('batch','.kj-ledger'),/开工前问 2 次，首裁错 0\/8/)
assert.match(reply('batch'),/^首裁合格.*标注省下 48 秒.*全不问.*12 秒.*1 张首裁出错/)
assert.deepEqual(comparison(),[null,null,null,['1/8','0 次','12 秒','54 分']])
const before=text('batch','.kj-ledger')
go('batch-add')
assert.deepEqual(stats(),[2,1,9,28,60])
assert.match(text('batch','.kj-detail'),/清晨.*壶把少了 8 像素/)
assert.equal(all('.kj-detail svg > .kj-backlight').length,2)
assert(!one('.kj-ground .kj-backlight'))
assert.deepEqual(comparison(),[null,null,null,null])
assert.doesNotMatch(text('batch','.kj-standards'),/1\/8|两代都|旧模型错/)
assert.doesNotMatch(reply('batch'),/省下|快了/)
assert(!pressed('batch-mark-shade'))
assert(text('batch','.kj-ledger').endsWith(before))
go('batch-mark-shade','batch-run')
assert.deepEqual(stats(),[3,0,9,24,54])
go('batch-undo','batch-undo')
assert.deepEqual(stats(),[2,1,9,28,60])
go('batch-remove')
assert(!node('batch-mark-shade'))
go('batch-run')
assert.deepEqual(stats(),[2,0,8,16,48])
go('open-ask','open-carry')
assert(pressed('batch-mark-pair')&&pressed('batch-mark-one'))
go('batch-undo')
assert.deepEqual(stats(),[2,0,8,16,48])
go('open-reset','batch-reset')
assert(!node('open-carry')&&!one(scope('batch')+' details'))
inspect()

// Expected mistakes come from comparing each stored offset with 10, inclusive.
let combos=0
for(const model of ['old','fresh'])for(const more of [false,true]){
  for(let mask=0;mask<(more?8:4);mask++){
    go('batch-reset')
    if(model==='old')go('batch-model-old')
    if(mask&1)go('batch-mark-one')
    if(mask&2)go('batch-mark-pair')
    go('batch-run')
    if(more){
      go('batch-add')
      assert.equal(pressed('batch-mark-shade'),!!(mask&1))
      choose('batch-mark-shade',!!(mask&4))
      go('batch-run')
    }
    const old=model==='old',n=more?9:8
    const count=(mask&1?6:0)+(mask&2?2:0)+(mask&4?1:0)
    const wrong=(old&&!(mask&1)?2:0)+(mask&2?0:old?2:1)+(more&&!(mask&4)?1:0)
    assert.deepEqual(stats(),[count,wrong,n,8*count+12*wrong,(old?4:6)*(n+wrong)])
    assert.equal(all('.kj-reel button').length,n)
    assert.equal(all('.kj-frame span').filter(t=>t.textContent==='补标').length,wrong)
    const fixedRows=comparison()
    const shown=old?0:2
    assert.equal(fixedRows[old?2:0],null)
    assert.equal(fixedRows[old?3:1],null)
    assert.doesNotMatch(text('batch','.kj-standards'),/同样全不问|两代都/)
    assert.doesNotMatch(text('batch','[data-kj-fold=offsets]'),old?/新模型/:/旧模型/)
    if(count===n||count===0){
      assert.deepEqual(fixedRows[shown+(count?0:1)],[wrong+'/'+n,count+' 次',(8*count+12*wrong)+' 秒',(old?4:6)*(n+wrong)+' 分'])
    }
    if(wrong){
      assert.match(reply('batch'),/^首裁不合格.*这套问法不能采用/)
      assert.doesNotMatch(reply('batch'),/省下|快了/)
    }else{
      assert.match(reply('batch'),/^首裁合格/)
      if(count<n)assert(reply('batch').includes('标注省下 '+(n-count)*8+' 秒'))
      else assert.doesNotMatch(reply('batch'),/省下/)
    }
    if(!mask){
      for(let index=0;index<n;index++){
        go('batch-photo-'+index)
        const dx=(old?[0,9,-19,-5,10,18,34,21,-24]:[4,-5,-10,2,0,6,26,10,-18])[index]
        const label=dx>10?'壶嘴少了 '+(dx-10):dx< -10?'壶把少了 '+(-10-dx):'两端都在'
        assert(text('batch','.kj-detail').includes(label),model+' '+index)
        assert(one('.kj-detail .kj-crop').getAttribute('aria-label').includes(label))
      }
    }
    combos++
  }
}
go('batch-reset')
inspect()

// Run each control, including two models with different policies. Rewinding
// a new observation must remove that row, without losing a previous batch.
go('batch-model-old','batch-run')
assert.match(reply('batch'),/^首裁不合格.*不能采用.*4\/8/)
assert.doesNotMatch(reply('batch'),/省下/)
assert.deepEqual(comparison(),[null,['4/8','0 次','48 秒','48 分'],null,null])
go('batch-bench-freshAsk')
focus('result')
assert(pressed('batch-model-fresh')&&pressed('batch-mark-one')&&pressed('batch-mark-pair'))
assert.doesNotMatch(text('batch'),/同样全不问|1\/8|直接裁 · 26 像素/)
assert.equal(all('[data-kj-fold=offsets] dd').filter(d=>d.textContent==='先标边 · 居中').length,8)
go('batch-bench-oldAsk','batch-bench-freshSkip')
const allEight=[['0/8','8 次','64 秒','32 分'],['4/8','0 次','48 秒','48 分'],
  ['0/8','8 次','64 秒','48 分'],['1/8','0 次','12 秒','54 分']]
assert.deepEqual(comparison(),allEight)
assert.match(text('batch','.kj-standards'),/同样全不问.*旧模型错 2 张，新模型错 0 张/)
go('batch-undo')
assert.deepEqual(comparison(),[...allEight.slice(0,3),null])
assert.doesNotMatch(text('batch'),/同样全不问|旧模型错|1\/8/)
go('batch-bench-freshSkip','batch-add')
assert.deepEqual(comparison(),[null,null,null,['2/9','0 次','24 秒','66 分']])
assert.doesNotMatch(text('batch','.kj-standards'),/旧模型错|两代都|4\/8|5\/9/)
go('batch-mark-pair','batch-mark-shade','batch-run')
assert.deepEqual(stats(),[3,0,9,24,54])
assert.match(reply('batch'),/首裁合格.*全不问.*标注也用 24 秒，但有 2 张首裁出错/)
go('batch-bench-oldSkip','batch-bench-oldAsk','batch-bench-freshAsk')
assert.deepEqual(comparison(),[['0/9','9 次','72 秒','36 分'],['5/9','0 次','60 秒','56 分'],
  ['0/9','9 次','72 秒','54 分'],['2/9','0 次','24 秒','66 分']])
assert.match(text('batch','.kj-standards'),/两代都漏掉了逆光照的壶把/)
assert(pressed('batch-mark-shade'))
const nineLog=text('batch','.kj-ledger')
go('batch-remove','batch-run')
assert.deepEqual(comparison(),allEight)
assert.doesNotMatch(text('batch','.kj-standards'),/两代都|清晨|5\/9/)
assert(text('batch','.kj-ledger').endsWith(nineLog))
go('batch-reset','batch-run')
assert.deepEqual(comparison(),[null,null,null,allEight[3]])
assert.doesNotMatch(text('batch'),/旧模型错|清晨|5\/9/)
go('batch-reset')
inspect()

// A good image, a verified view and the right to change the shop are separate.
const shop=()=>reply('store')
const shelf=()=>text('store','.kj-shelf')
go('store-add')
assert.match(shop(),/还没看过手机/)
assert.match(shelf(),/空着/)
go('store-check','store-layout-tall','store-add')
assert.match(shop(),/第 2 版还没看过手机/)
assert(!shop().includes('壶嘴少了'))
go('store-check')
assert.match(shop(),/壶嘴少了 8 像素，壶把少了 8 像素/)
assert.equal(all('.kj-mobile svg')[1].getAttribute('viewBox'),'108 0 144 180')
go('store-loss','store-replace')
assert.match(shop(),/未替换.*壶嘴少了.*店主没有同意/)
go('store-owner','store-add')
assert.match(shop(),/手机试排显示.*店主已经叫停/)
assert(pressed('store-loss'))
go('store-fit','store-check')
assert.equal(all('.kj-mobile svg')[1].getAttribute('viewBox'),'90 -22.5 180 225')
go('store-add')
assert.match(shop(),/确实完整.*店主已经叫停/)
go('store-owner','store-replace')
assert.match(shop(),/确实完整.*没有同意替换/)
go('store-add')
assert.match(shop(),/没有回音.*还不知道/)
assert.match(shelf(),/待核对/)
assert(!pressed('store-loss')&&!one('.kj-actual'))
go('store-add')
assert.match(shop(),/第 3 版的上新结果还没核实/)
go('store-owner','store-layout-square','store-check','store-read')
assert.match(shop(),/第 3 版 · 竖格留白.*第 4 版仍是试稿.*新留言/)
assert.match(shelf(),/手调图.*第 3 版/)
assert.match(text('store','.kj-ledger'),/第 3 版.*当时允许/)
go('store-undo')
assert.match(shelf(),/待核对/)
go('store-read','store-owner','store-add')
assert.match(shelf(),/第 4 版 · 方格/)
go('store-add')
assert.match(shop(),/没有重复上新/)
go('store-layout-tall','store-layout-square','store-add')
assert.match(shop(),/第 6 版还没看过手机/)
assert.match(shelf(),/第 4 版/)
go('store-reset')
focus('shelf')
go('store-check','store-owner','store-add','store-read')
assert.match(shop(),/还空着/)
go('store-reset')
inspect()

const judgement=()=>reply('dawn')
go('dawn-decide')
assert.match(judgement(),/选两次.*下轮问法/)
go('dawn-row-1','dawn-row-3','dawn-row-0')
assert.match(judgement(),/已留两次/)
assert(!pressed('dawn-row-0'))
go('dawn-plan-ask','dawn-decide')
assert.match(judgement(),/记录选对了/)
let calendarPairs=0
for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){
  go('dawn-reset','dawn-row-'+i,'dawn-row-'+j,'dawn-plan-skip','dawn-decide')
  assert.equal(!!node('dawn-visit-travel'),i===1&&j===3)
  if(i===0)assert.match(judgement(),/模型不同/)
  if(i===2||j===2)assert.match(judgement(),/季节不同/)
  if(i!==1&&j!==1)assert.match(judgement(),/没测到撤掉提示/)
  calendarPairs++
}
go('dawn-reset','dawn-row-3','dawn-row-1','dawn-plan-skip','dawn-decide')
assert.match(judgement(),/可以继续小范围/)
assert.match(text('dawn','[data-kj-fold=choice]'),/丁.*新模型.*答 6 次.*乙.*答 0 次/)
let outcomes=0
for(const route of ['home','travel']){
  go('dawn-visit-'+route)
  focus('route')
  go('dawn-decide')
  assert.match(judgement(),/缺集合地钟点.*缺下轮问法.*缺今天/)
  const home=route==='home'
  for(const clock of ['04','05','06'])for(const plan of ['skip','ask'])for(const post of ['team','public','fixed']){
    go('dawn-clock-'+clock,'dawn-next-'+plan,'dawn-post-'+post,'dawn-decide')
    const t=clock===(home?'05':'06'),p=plan===(home?'ask':'skip'),a=post===(home?'fixed':'team')
    const v=judgement(),ok=t&&p&&a
    assert.equal(v.includes('安排有依据'),ok)
    if(!ok){
      assert.equal(v.includes('换算可以保留'),t)
      assert.equal(v.includes('下轮问法可以保留'),p)
      assert.equal(v.includes('展示安排可以保留'),a)
    }
    outcomes++
  }
  go('dawn-clock-'+(home?'05':'06'),'dawn-next-'+(home?'ask':'skip'),'dawn-post-'+(home?'fixed':'team'),'dawn-decide')
}
assert.match(text('dawn'),/两条路线都核过了/)
go('dawn-visit-home')
assert(pressed('dawn-clock-05')&&pressed('dawn-next-ask')&&pressed('dawn-post-fixed'))
go('dawn-post-public')
assert(!text('dawn').includes('两条路线都核过了'))
go('dawn-undo')
assert.match(text('dawn'),/两条路线都核过了/)
go('dawn-reset')
assert(!node('dawn-visit-home')&&!one(scope('dawn')+' details'))
close()
console.log('1-11 · '+combos+' 个试裁组合，'+calendarPairs+' 对日历记录，'+outcomes+' 种路线判断，18 个站内链接，橱窗换版、权限、丢回音和重置通过。')
