'use strict'
const fs=require('node:fs'),path=require('node:path')
const {document,host,all,one,click,change,inspect,close,assert}=require('./harness.cjs')('Anth-02')
const zone=(id,sel='')=>`[data-rs-unit="${id}"] ${sel}`
const node=(id,key)=>one(zone(id,`[data-rs="${key}"]`))
const part=(id,sel)=>one(zone(id,sel))?.textContent.trim()||''
const response=id=>part(id,'.rs-note')
function doStep(id,...ops){
  for(const op of ops){
    const [key,value]=op.split('='),el=node(id,key)
    assert(el&&!el.disabled&&!el.closest('[hidden]'),id+' unavailable '+op)
    el.focus()
    if(value!==undefined){
      if(el.value===value)continue
      change(el,value)
      assert.equal(el.value,value,op)
      assert.equal(node(id,key),el,op+' should retain native field')
      assert.equal(document.activeElement,el,op+' focus')
    }else{
      click(el)
      const note=one(zone(id,'.rs-note strong'))
      assert(one(zone(id)).contains(document.activeElement),'focus left '+id+' '+key)
      if(note&&!['undo','reset'].includes(key)){
        assert.equal(document.activeElement,note,'message focus '+key)
        assert.equal(document.getElementById(note.getAttribute('aria-describedby')),note.nextElementSibling)
      }
    }
  }
}
const p=(...xs)=>doStep('pack',...xs),f=(...xs)=>doStep('follow',...xs),b=(...xs)=>doStep('fair',...xs)
const check=(id,re)=>assert.match(response(id),re)
function pageData(k){
  const code=fs.readFileSync(path.resolve(__dirname,'../../site/library',k+'.js'),'utf8')
  return JSON.parse(code.slice(code.indexOf('{')).replace(/;\s*$/,''))
}
for(const a of all('a')){
  const [mode,k,n,sec]=a.hash.slice(1).split('/')
  if(a.hash==='#source/Anth-02/experiment'){assert(one('#experiment'));continue}
  const anchor=mode==='learn'?sec:n
  const lib=pageData(mode==='learn'?k+'-'+n:k)
  assert(lib.parts.some(i=>i.id===anchor||i.html.includes(`id="${anchor}"`)),a.hash)
}
assert.equal(all('img').length,3)
const lib=pageData('Anth-02')
for(const img of all('img')){
  const ix=Number(img.closest('figure').querySelector('button').dataset.exhibit)
  const media=img.getAttribute('src')
  assert.equal(media,'local-media/Anth-02/'+lib.media[ix].file)
  assert(img.alt&&img.width&&img.height)
  assert(fs.existsSync(path.resolve(__dirname,'../../site',media)))
}
assert.equal(all('.rs-fold .rs-page').length,12)
assert.equal(one('.rs-join'),null)
assert.equal(one('.rs-note'),null)
assert.equal(one('[data-rs="trial-name"]'),null)
assert(!host.textContent.includes('一共少到 7 箱'))
p('guess-3')
check('pack',/实际能核 1 家.*桐口/)
assert.equal(all('.rs-out').length,6)
click('[data-rs-details="originals"] summary')
assert.match(part('pack','[data-rs-details="originals"]'),/青 07.*14 箱，实到 10 箱/s)
p('order=cba')
assert(!one('.rs-join')&&!one('.rs-note'))
p('guess-0')
check('pack',/能查回青岑.*上一轮核到 1 家（桐口）/)
p('undo','undo')
check('pack',/能查回桐口/)
assert.equal(node('pack','order').value,'abc')
assert(one(zone('pack','[data-rs-details="originals"]')).open)
assert.equal(all(zone('pack','.rs-log li')).length,1)
p('reset','route=broad','slots=12','guess-3')
check('pack',/实际能核 1 家/)
assert.match(part('pack','.rs-evidence'),/旧年资料.*同一家、同一季/s)
p('reset','a=say','b=say','c=say','guess-3')
check('pack',/实际能核 0 家.*7 箱.*没有可查/)
p('a=file','b=file','c=file','guess-0')
check('pack',/实际能核 3 家.*7 箱.*上一轮核到 0 家/)
const methods=['say','file','all']
let packets=0
// Independent check, scanning workers from the last arrival backwards.
// The original line is three pages from the back of a four-page packet.
for(const order of ['abc','cba','bac'])for(const route of ['named','broad'])for(const slots of [3,6,12]){
  for(const a of methods)for(const b of methods)for(const c of methods){
    const answers={a,b,c},fact=new Set(),cited=new Set()
    let space=slots,total=0
    for(const k of order.split('').reverse()){
      const id=route==='named'?k:k==='a'?null:'b'
      const kind=answers[k],size=kind==='all'?4:1
      if(id&&space>=(size===4?3:1)){
        fact.add(id)
        if(kind!=='say')cited.add(id)
      }
      space-=size
      total+=size
    }
    p('reset','a='+a,'b='+b,'c='+c,'order='+order,'route='+route,'slots='+slots)
    assert(!one('.rs-join'))
    p('guess-'+(packets%4))
    assert.equal(all('.rs-slot').length,total)
    assert.equal(all('.rs-out').length,Math.max(0,total-slots))
    const result=response('pack')
    assert(result.includes('实际能核 '+cited.size+' 家'),JSON.stringify({answers,route,order,slots,result}))
    assert.equal(result.includes('一共少到 7 箱'),fact.size===3)
    if(fact.size<3)assert(result.includes('当季 '+fact.size+' 家的数字'),result)
    assert.equal(result.includes('可以交三厂明细'),cited.size===3)
    const listed=re=>new Set(result.match(re)?.[1].split('、')||[])
    const names={a:'青岑',b:'柳湾',c:'桐口'}
    const matching=condition=>new Set(Object.keys(names).filter(condition).map(id=>names[id]))
    assert.deepEqual(listed(/能查回([青岑柳湾桐口、]+)的当季原单/),matching(k=>cited.has(k)),result)
    assert.deepEqual(listed(/([青岑柳湾桐口、]+)的数字来自口述/),matching(k=>fact.has(k)&&!cited.has(k)),result)
    assert.deepEqual(listed(/还缺([青岑柳湾桐口、]+)的当季数字/),matching(k=>!fact.has(k)),result)
    packets++
  }
}
p('reset')
assert(node('pack','undo').disabled)
inspect()

const docs=()=>part('follow','.rs-filelist')
const queryCount=n=>assert(part('follow','.rs-head').includes('已发起 '+n+' 次'))
const draft=()=>['word','cite'].map(k=>node('follow',k).value)
const log=()=>all(zone('follow','.rs-log li')).map(el=>el.textContent)
f('early');check('follow',/还没有收到这一批/)
assert(!docs().includes('Y17'))
f('collect','handoff','receipt');check('follow',/没有发出查询/)
queryCount(3)
assert(!docs().includes('Y17'))
assert(part('follow','.rs-log').includes('C8'))
f('word=supply','cite=none','check')
check('follow',/都要再核.*第 3 次查询后.*不能据此认定原因/)
const missing=log()
f('receipt')
assert.deepEqual(draft(),['supply','none'])
queryCount(3)
f('undo')
assert.deepEqual(log(),missing)
f('cite=paper','word=supply','check');check('follow',/都要再核.*还没有拿到/)
f('index','index');queryCount(5)
assert.deepEqual(draft(),['supply','paper'])
f('paper','load','receipt');queryCount(8)
assert(!docs().includes('B3'))
f('word=road','cite=receipt','check');check('follow',/暂留.*还缺备货/)
f('stock');assert.equal(node('follow','cite').value,'blank');queryCount(9)
f('check');check('follow',/还没写完/)
f('undo','undo');check('follow',/暂留.*还缺备货/)
f('undo','undo','undo','undo')
assert(!docs().includes('签收单 Y17'))
f('reset');inspect()
let follow=0
for(const carrier of ['long','short'])for(const saved of ['both','docs','plan','none']){
  const keepsDocs=['both','docs'].includes(saved),keepsTask=['both','plan'].includes(saved)
  f('reset','saved='+saved,'carrier='+carrier,'collect')
  assert(docs().includes('B3')&&docs().includes('C8'))
  assert(!node('follow','saved'))
  f('handoff')
  assert.equal(docs().includes('B3'),keepsDocs)
  assert.equal(docs().includes('C8'),keepsDocs)
  assert.equal(docs().includes('F6 批。'),keepsTask)
  if(!keepsTask){
    assert(!node('follow','receipt')&&!node('follow','check'))
    f('task')
  }
  if(!keepsDocs)f('stock','load')
  f('word=unsure','cite=none','check');check('follow',/暂留.*还缺签收/)
  f('receipt')
  queryCount(keepsDocs?4:6)
  assert.equal(docs().includes('遇雨改道'),carrier==='long')
  assert.equal(docs().includes('留空'),carrier==='short')
  f('word=supply','cite=receipt','check')
  check('follow',/都要再核.*按单备齐.*不能证明厂内缺货/)
  const before=log()
  f('index')
  check('follow',/仍然离线.*Y17 仍在手里/)
  queryCount(keepsDocs?5:7)
  assert.deepEqual(draft(),['supply','receipt'])
  assert.deepEqual(log().slice(1),before)
  f('word='+(carrier==='long'?'road':'unsure'),'check')
  check('follow',/可以交这份追查稿/)
  f('undo','undo','undo')
  assert.deepEqual(log(),before)
  check('follow',/都要再核/)
  queryCount(keepsDocs?4:6)
}
// Derive the claim and the evidence from what can be read in this window.
// C8 is necessary for retrieving Y17. The other documents are independent.
const readings=[
  [/未取得签收单/,'unsure','none'],
  [/说明栏写着“3 月 31 日遇雨改道”/,'road','receipt'],
  [/说明栏留空/,'unsure','receipt']
]
let incomplete=0
for(const carrier of ['long','short'])for(const stock of [false,true])for(const paper of [false,true]){
  for(const route of [[],['load'],['load','receipt']]){
    f('reset','carrier='+carrier,'collect','handoff',...(paper?['paper']:[]),...route,...(stock?['stock']:[]))
    const windowDocs=docs(),history=log(),n=3+Number(paper)+Number(stock)+route.length
    const inHand={stock:windowDocs.includes('备货簿 B3'),load:windowDocs.includes('出库簿 C8'),
      receipt:windowDocs.includes('签收单 Y17'),paper:windowDocs.includes('季度简讯第 2 段')}
    assert.deepEqual(inHand,{stock,load:route.length>0,receipt:route.length===2,paper})
    const matches=readings.filter(([line])=>line.test(windowDocs))
    assert.equal(matches.length,1,windowDocs)
    const [,supported,source]=matches[0]
    const gap=['备货','出库','签收'].filter((_,i)=>!inHand[['stock','load','receipt'][i]]).join('、')
    queryCount(n)
    for(const word of ['blank','supply','road','unsure'])for(const cite of ['blank','receipt','stock','load','paper','none']){
      f('word='+word,'cite='+cite,'check')
      const text=response('follow')
      if([word,cite].includes('blank')){
        assert.match(text,/还没写完/)
        assert.deepEqual(log(),history)
        incomplete++
      }else{
        const title=word!==supported?'判断和所引材料都要再核。':
          cite!==source?'判断可留，所引材料对不上。':gap?'判断可以暂留，三段记录还没齐。':'可以交这份追查稿。'
        assert.equal(part('follow','.rs-note strong'),title,text)
        assert.doesNotMatch(text,/出处选得合适|能定位晚到/)
        assert.equal(text.includes('还缺'),Boolean(gap),text)
        if(gap)assert(text.includes('还缺'+gap+'原单'),text)
        assert.equal(text.includes('还没有拿到'),['stock','load','paper'].includes(cite)&&!inHand[cite],text)
        assert.equal(text.includes('还没调到这一批'),cite==='receipt'&&!inHand.receipt,text)
        assert.equal(text.includes('简讯没列厂名'),cite==='paper'&&paper,text)
        if(cite==='stock'&&stock)assert.match(text,word==='supply'?/B3 恰好反驳/:/B3 只记备货/)
        if(cite==='load'&&inHand.load)assert.match(text,word==='supply'?/全批发出，没有写备货不足/:/C8 给了运单号/)
        if(cite==='none'&&inHand.receipt)assert.match(text,/不能再写“暂无”/)
        if(cite==='none'&&!inHand.receipt&&word!=='unsure')assert.match(text,/不能据此认定原因/)
        if(cite==='receipt'&&inHand.receipt&&word==='supply')assert.match(text,/Y17 没写备货情况，不能证明厂内缺货/)
        if(!inHand.receipt)assert.doesNotMatch(text,/第 3 行|说明栏|4 月 2 日|3 月 31 日|Y17/)
        if(word==='supply')assert.match(text,stock?/按单备齐/:/没有说明 F6 备货不足/)
        if(word==='road'&&inHand.receipt&&carrier==='short')assert.match(text,/没有约定到货日.*不能单凭签收日期/)
        assert(text.includes('第 '+n+' 次查询后'),text)
        assert.deepEqual(log().slice(1),history)
        follow++
      }
      f('undo')
      assert.deepEqual(draft(),[word,cite])
      assert.deepEqual(log(),history)
      assert.equal(docs(),windowDocs)
    }
  }
}
f('reset')
assert(!docs().includes('Y17'))
assert(node('follow','undo').disabled)
inspect()

b('review-hold');check('fair',/可以暂缓/)
b('pick-e-1','pick-w-0','review-stay');check('fair',/定不了/)
b('ledger-w','review-more');check('fair',/东社只交了译名/)
b('ledger-e','review-stay');check('fair',/判断可留.*P21.*P12/)
b('pick-e-0','pick-w-1','review-more');check('fair',/圈法有据/)
b('review-stay','trial-errata','review-more')
check('fair',/需要多借一格/)
b('undo','undo');check('fair',/初排成立/)
assert.equal(node('fair','pick-w-1').getAttribute('aria-pressed'),'true')
assert(!part('fair','.rs-shelves').includes('W71'))
b('reset')
let fairs=0,pending=0
for(const available of ['','e','w']){
  b('reset')
  if(available)b('ledger-'+available)
  for(const e of [-1,0,1,2])for(const w of [-1,0,1,2]){
    if(e>=0)b('pick-e-'+e)
    if(w>=0)b('pick-w-'+w)
    for(const choice of ['stay','more','hold']){
      b('review-'+choice)
      const line=response('fair')
      assert.equal(line.includes('目前定不了展位'),choice!=='hold',line)
      assert.equal(line.includes('可以暂缓'),choice==='hold'&&e<0&&w<0,line)
      assert.equal(line.includes('只圈了一边'),(e<0)!==(w<0),line)
      assert.equal(line.includes('这对书还不能'),e>=0&&w>=0,line)
      assert(line.includes(({e:'西社',w:'东社','':'两社'})[available]+'只交了译名'),line)
      if(available!=='e')assert.doesNotMatch(line,/P21|T08|东 1《秋雨记》 W17/)
      if(available!=='w')assert.doesNotMatch(line,/P12|S84|西 2《听雨》 W17/)
      assert(!node('fair','trial-errata'))
      b('undo')
      pending++
    }
    if(e>=0)b('pick-e-'+e)
    if(w>=0)b('pick-w-'+w)
  }
}
for(const correction of ['', 'name','alias','errata']){
  b('reset','ledger-e','ledger-w')
  if(correction)b('pick-e-0','pick-w-1','review-stay','trial-'+correction)
  for(const e of [-1,0,1,2])for(const w of [-1,0,1,2]){
    if(e>=0)b('pick-e-'+e)
    if(w>=0)b('pick-w-'+w)
    for(const choice of ['hold','stay','more']){
      b('review-'+choice)
      const different=correction==='errata'
      const pair=different?(e===-1&&w===-1):(e===0&&w===1)
      const right=choice===(different?'more':'stay')
      const line=response('fair')
      assert.equal(/初排成立|排对了|需要多借一格/.test(line),right&&pair,line)
      assert.equal(/圈法有据/.test(line),pair&&!right,line)
      assert.equal(/展位判断可留/.test(line),!pair&&right,line)
      assert.equal(/展位和合并依据都要复核/.test(line),!pair&&!right,line)
      assert.equal(line.includes('不同的原著'),e>=0&&w>=0&&!pair,line)
      if(!pair)assert.equal(line.includes('只有一边被圈'),(e<0)!==(w<0),line)
      if(different&&pair&&!right)assert.match(line,/每项各占一格/)
      b('undo')
      fairs++
    }
    if(e>=0)b('pick-e-'+e)
    if(w>=0)b('pick-w-'+w)
  }
}
b('reset','ledger-w','ledger-e','pick-w-1','pick-e-0','review-stay','trial-errata','pick-e-0','review-more')
const partial=response('fair'),recorded=part('fair','.rs-log')
b('trial-alias')
assert.doesNotMatch(part('fair','.rs-shelves'),/W71/)
assert.match(part('fair','.rs-shelves'),/榆树/)
assert(!one(zone('fair','.rs-shelves [aria-pressed=true]')))
b('undo')
assert.equal(response('fair'),partial)
assert.equal(part('fair','.rs-log'),recorded)
assert.equal(node('fair','pick-e-0').getAttribute('aria-pressed'),'true')
assert.match(part('fair','.rs-shelves'),/W71/)
assert.doesNotMatch(part('fair','.rs-shelves'),/榆树/)
b('reset')
assert(node('fair','undo').disabled)
assert.equal(all('details.rs-log').length,0)
close()
console.log('Anth-02 OK',{packets,follow,incomplete,fairs,pending})
