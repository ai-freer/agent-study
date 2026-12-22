'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {host,document,one,all,click,change,assert,close,inspect}=require('./harness.cjs')('Anth-25')
const txt=s=>one(s).textContent.replace(/\s+/g,' ').trim()
const find=k=>`[data-dwf="${k}"]`
const target=k=>one(find(k))
const result=k=>txt(`[data-dwf-result="${k}"]`)
const area=k=>`[data-dwf-part="${k}"]`
const history=k=>txt(area(k)+' .dwf-log')
const mark=k=>one(`[data-dwf-claim="${k}"]`).dataset.mark
const pressed=k=>target(k).getAttribute('aria-pressed')==='true'
const starting=host.innerHTML
function step(...items){
  for(const item of items){
    const [key,value]=Array.isArray(item)?item:[item]
    const el=target(key)
    assert(el&&!el.disabled&&!el.closest('[hidden]'),key)
    assert.equal(all(find(key)).length,1)
    if(value!==undefined){
      el.focus()
      assert([...el.options].some(o=>o.value===String(value)),key+' invalid '+value)
      change(el,value)
      assert.equal(target(key),el,'retain native selector '+key)
      assert.equal(document.activeElement,el)
      assert.equal(el.value,String(value))
    }else click(el)
    assert(host.contains(document.activeElement)&&!document.activeElement.disabled,'focus '+key)
  }
}
const clean=k=>step('reset-'+k)
function verifyLinks(){
  const read=p=>fs.readFileSync(path.resolve(__dirname,'../../site',p),'utf8')
  for(const a of all('a')){
    const [group,b,n,q]=a.hash.slice(1).split('/')
    assert(['learn','source'].includes(group))
    const id=group==='learn'?b+'-'+n:b
    const anchor=q||n
    if(id==='1-3'&&anchor==='clarify-plan'){
      assert(read('features/1-3.js').includes('id="clarify-plan"'));continue
    }
    if(id==='MiniMax'&&anchor==='exhibits'){
      assert(read('minimax.js').includes('<section id="exhibits">'))
      assert(read('mm-catalog.js').includes('n:11, page:15'));continue
    }
    const wrapped=read('library/'+id+'.js')
    const page=JSON.parse(wrapped.slice(wrapped.indexOf('=')+1).trim().replace(/;$/,''))
    if(anchor==='handbook'){
      assert(page.handbook.some(x=>x.path.includes('workflow-ralph-removal')));continue
    }
    if(anchor==='experiment'){
      assert(read(`features/${id}.js`).includes('id="experiment"'));continue
    }
    assert(page.parts.some(p=>p.id===anchor||p.html.includes('id="'+anchor+'"')),a.hash)
  }
  const original=one('.dwf-original img')
  assert.equal(original.getAttribute('src'),'local-figures/mm-f11.png')
  assert(fs.statSync(path.resolve(__dirname,'../../site',original.getAttribute('src'))).size>1000)
  assert.match(txt('.dwf-original'),/134.*64.*17\.6.*19\.5.*96.*44.*21\.0.*13\.9/)
  return all('a').length
}
const links=verifyLinks()
assert(!one('.dwf-answer,.dwf-tally,.dwf-log,.dwf-round,.dwf-kept,.dwf-readings'))
assert.equal(all('.dwf-stamp svg').length,3)
assert.equal(all('[data-dwf^=back-]:disabled').length,3)
const names={bridge:'月桥',sail:'风帆',reed:'芦花'}
const beats={bridge:'sail',sail:'reed',reed:'bridge'}
const stamps=Object.keys(names)
const outcomes=new Set()
let games=0,proofs=0,cases=0
for(const rule of ['vote','clear'])for(const bye of stamps)for(const guess of stamps){
  clean('jury');step('bye-'+bye,['rule',rule])
  assert(!one('.dwf-answer'))
  const [a,b]=stamps.filter(k=>k!==bye)
  const lead=rule==='vote'?(beats[a]===b?a:b):a
  const winner=rule==='vote'?bye:'bridge'
  const eliminated=a===lead?b:a
  assert(pressed('bye-'+bye))
  step('guess-'+guess)
  const before=result('vote')
  assert.equal(before.includes('猜中了'),winner===guess)
  assert(before.includes('选出'+names[winner]))
  assert.equal(all('.dwf-tally li').length,2)
  assert.deepEqual(all('.dwf-tiny').map(x=>x.textContent.trim()),[a,b,lead,bye,winner].map(k=>names[k]))
  assert.equal(document.activeElement,one('[data-dwf-result=vote] strong'))
  assert(target('extra').textContent.includes(names[eliminated]+'和'+names[bye]))
  step('extra')
  const allMatches=all('.dwf-tally li')
  assert.equal(allMatches.length,3)
  assert.equal(new Set(allMatches.map(x=>x.textContent.match(/月桥|风帆|芦花/g).slice(0,2).sort().join('-'))).size,3)
  for(const row of allMatches){
    const [m,x,l,r,y]=row.querySelector('b').textContent.match(/(月桥|风帆|芦花) (\d) ∶ (\d) (月桥|风帆|芦花)/)
    assert(m)
    const votes=row.querySelector('span').textContent
    assert.equal(+l,votes.split(x).length-1)
    assert.equal(+r,votes.split(y).length-1)
    assert.equal(+l + +r,rule==='vote'?3:1)
  }
  assert.equal(result('extra').includes('谁也没赢遍'),rule==='vote')
  if(rule==='vote'){
    outcomes.add(winner)
    assert(result('extra').includes(names[winner]+'赢了决赛，却在补比时输给了'+names[eliminated]))
  }
  assert.equal(all('.dwf-log li').length,1)
  step('back-jury')
  assert.equal(result('vote'),before)
  assert(!one('[data-dwf-result=extra]'))
  games++
}
assert.equal(outcomes.size,3)
step('extra')
const firstLog=history('jury')
click('#experiment summary')
step(['rule','vote'])
assert(one('#experiment details').open)
assert(!one('.dwf-round'))
assert.equal(history('jury'),firstLog)
step('guess-sail','edit-vote')
assert.equal(all('#experiment .dwf-log li').length,2)
clean('jury')
assert(!one('#experiment details'))

// Before waiting, one last call can be used for the missing check. Reversing
// the order gives three of four facts again, but the unsupported fact changes.
step('dispatch','submit')
assert.match(result('check'),/芦花.*没有回来.*印面.*从未/)
assert(!target('source'))
step('return','submit')
assert.match(result('check'),/从未派人.*转述/)
assert.equal(all('.dwf-readings li').length,4)
assert.match(txt('.dwf-ledger'),/首轮已回 3 \/ 3 份.*已核准 2 \/ 4 项/)
step('source','submit')
assert.match(result('check'),/3 \/ 4.*不能派人查印面/)
assert.equal(mark('show'),'ok')
assert.equal(mark('size'),'wait')
const sourceHistory=history('proof')
step('draft')
assert.equal(history('proof'),sourceHistory)
step('dispatch','append','face','submit')
assert.equal(mark('show'),'wait')
assert.equal(mark('size'),'ok')
assert.match(result('check'),/3 \/ 4.*没有回来/)
assert.doesNotMatch(result('check'),/馆报|季刊|首展签/)
step('return','submit')
assert.match(result('check'),/3 \/ 4.*不能派人查《首展签》/)
assert(history('proof').includes('不能派人查印面'))
step('back-proof','back-proof','back-proof','back-proof')
assert.equal(mark('size'),'conflict')
assert.equal(mark('show'),'wait')
step('back-proof')
assert.equal(mark('size'),'wait')
assert(target('append'))
assert.match(txt('.dwf-ledger'),/还能派 1 次/)

for(const style of ['short','cut','late'])for(const bundle of ['one','two','circle'])for(const limit of [4,5,6]){
  clean('proof')
  step(['limit',limit],['bundle',bundle])
  if(style==='short')step(['book','short'])
  if(style==='cut')step('divide')
  const jobs=style==='cut'?4:3
  assert.equal(all('.dwf-jobs span').length,jobs)
  assert.equal(!!target('divide'),style!=='short')
  assert(!one('.dwf-readings,.dwf-answer'))
  step('dispatch')
  assert.equal(all('.dwf-meter [data-used=true]').length,jobs)
  assert.equal(mark('show'),'wait')
  assert.doesNotMatch(txt('.dwf-readings'),/馆报|季刊|首展签/)
  if(style==='late')step('append')
  if(style!=='short'){
    step('box','submit')
    assert.match(result('check'),/匣宽/)
    step('face')
    assert.equal(mark('size'),'ok')
    assert.match(txt('[data-dwf-claim=size]'),/印面宽 28.*匣宽 38/)
    click('.dwf-plan summary')
    assert.match(txt('.dwf-specimen'),/印面宽 38/)
  }
  step('return')
  const initial=style==='short'?3:4
  const reads=Math.min(limit-initial,bundle==='two'?2:1)
  for(let i=0;i<reads;i++)step('source')
  assert(!target('source'))
  assert.equal(all('.dwf-cite').length,1+reads)
  assert.equal(all('.dwf-meter [data-used=true]').length,initial+reads)
  const done=bundle!=='circle'&&reads===(bundle==='two'?2:1)
  step('submit')
  assert.equal(result('check').includes('整册可交'),done)
  assert.equal(mark('show')==='ok',done)
  if(!done&&bundle==='circle'&&reads){
    assert.match(result('check'),/互引/)
    assert.doesNotMatch(result('check'),/不能派人查/)
  }else if(!done)assert.match(result('check'),/额度用完/)
  if(style==='short')assert.doesNotMatch(result('check'),/印面/)
  inspect();proofs++
}
clean('proof')
step('divide',['book','short'],['book','long'])
assert(!pressed('divide'))
step('back-proof','back-proof')
assert(pressed('divide'))
clean('proof')

const actions=['pause','willow','pine','publish']
const rows=i=>[0,1,2,3].map(bit=>!!(i&(1<<bit)))
function choose(i){
  rows(i).forEach((value,n)=>{
    if(pressed('letter-'+n)!==value)step('letter-'+n)
  })
}
function base(){
  clean('bus')
  choose(6)
  step(['bound','n3'],'pause')
  assert(target('turn-new')&&target('turn-again'))
}
clean('bus');choose(13);step(['bound','n2'],'pause')
assert.match(txt('.dwf-sum'),/柳湾 14 人，松亭 8 人/)
assert.match(result('bus'),/按核定号各算一次.*松亭 5 人.*假设 04 是新号.*新增 2 人，松亭合计 7 人/)
for(const n of [0,1,2,3,4,5,6,7,8]){
  clean('bus');choose(3);step(['bound','n'+n],'pause')
  assert.equal(!!target('turn-new'),n===3)
  if(n===2)assert.match(result('bus'),/平手/)
  if(n>3)assert.match(result('bus'),/少来一人/)
}
for(const reply of ['pending','new','again'])for(let mask=0;mask<16;mask++){
  clean('bus')
  if(reply==='pending')step(['bound','n3'])
  else {base();step('turn-'+reply)}
  choose(mask)
  const [a,b,c,d]=rows(mask)
  const evidence=a!==c&&(reply==='again'?b!==d:b&&d===(reply==='new'))
  const decision={pending:'pause',new:'pine',again:'willow'}[reply]
  for(const k of actions){
    step(k)
    const verdict=result('bus')
    const complete=k===decision&&evidence
    assert.equal(/进度可交|写进内部建议/.test(verdict),complete,`${reply} / ${mask} / ${k} : ${verdict}`)
    assert.equal(verdict.includes('决定可以留'),!evidence&&k===decision)
    assert.equal(verdict.includes('依据可以留'),evidence&&k!==decision)
    assert.equal(verdict.includes('重复'),a&&c||reply==='again'&&b&&d)
    assert.equal(verdict.includes('未授权'),k==='publish')
    if(reply==='pending'){
      assert.equal(!!target('turn-again'),complete)
      assert.doesNotMatch(verdict,/S72|甲回件|乙回件/)
      assert.equal(verdict.includes('自报人数还没有'),d)
    }
    if(complete&&reply==='again')assert.match(verdict,/柳湾 7 人，松亭 5 人/)
    if(complete&&reply==='new')assert.match(verdict,/柳湾 7 人，松亭 8 人/)
    cases++
  }
}
base()
step('turn-new','letter-3','pine')
const before=history('bus')
assert.match(before,/圈选 02、03、04/)
step('turn-again')
assert.equal(history('bus'),before)
assert(!pressed('letter-3'))
assert(!target('bound'))
assert.match(txt('.dwf-sum'),/柳湾 7 人，松亭 5 人/)
step('back-bus')
assert(pressed('letter-3'))
assert.match(result('bus'),/松亭写进内部建议/)
step('turn-again','letter-3','letter-1','willow')
assert.match(result('bus'),/柳湾写进内部建议/)
assert.match(history('bus'),/圈选 03、04/)
step('guess-reed','dispatch')
clean('bus')
assert(pressed('guess-reed')&&target('return'))
clean('proof');clean('jury')
const stripLive=s=>s.replace(/<span role="status"[^>]+>[^<]*<\/span>/g,'')
assert.equal(stripLive(host.innerHTML),stripLive(starting))
close()
console.log('Anth-25 OK · '+games+' 份对阵预测、'+proofs+' 套来源与额度、'+cases+' 份书车交接、'+links+' 处站内引用和原图')
