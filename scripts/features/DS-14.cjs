'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {document,one,all,click,change,assert,inspect,close}=require('./harness.cjs')('DS-14')
const root=path.resolve(__dirname,'../..')
const text=file=>fs.readFileSync(path.join(root,file),'utf8')
const library=id=>{const source=text('site/library/'+id+'.js');return JSON.parse(source.slice(source.indexOf('=')+1).trim().replace(/;$/,''))}
const area=id=>one('[data-d32-lab="'+id+'"]')
const control=(id,k)=>area(id).querySelector('[data-d32="'+k+'"]')
const press=(id,...keys)=>{
  for(const key of keys){
    const el=control(id,key)
    assert(el&&!el.disabled,'Unavailable '+id+' '+key)
    click(el)
    assert(area(id).contains(document.activeElement),'focus lost after '+key)
  }
}
const pick=(id,k,v)=>{
  const el=control(id,k)
  assert(el&&[...el.options].some(o=>o.value===String(v)),id+' / '+k+' / '+v)
  if(el.value===String(v))return
  el.focus()
  change(el,v)
  assert.equal(control(id,k),el,'replaced active select '+k)
  assert.equal(document.activeElement,el)
  assert.equal(el.value,String(v))
}
const result=id=>one('#d32-'+id+'-reason')?.parentElement.textContent.trim()||''
const log=id=>area(id).querySelector('[data-d32-fold=history]')?.textContent.trim()||''
const saved={}
for(const id of ['turns','keys','trip','plot','print']){
  saved[id]=area(id).querySelector('[data-d32-sheet]').innerHTML
  assert(control(id,'undo').disabled)
}
const reset=id=>{
  press(id,'reset')
  assert(control(id,'undo').disabled)
  assert.equal(log(id),'')
  assert.equal(area(id).querySelector('[data-d32-sheet]').innerHTML,saved[id])
  inspect()
}
const source=library('DS-14')
assert.deepEqual(all('section').map(n=>n.id),['experiment','v32-index','v32-trip','v32-points','v32-scale','v32-print'])
for(const a of all('a')){
  const [kind,...bits]=a.hash.split('/')
  const anchor=bits.pop(),id=bits.join('-')
  assert(['#source','#learn'].includes(kind))
  if(id==='DS-14'&&one('#'+anchor))continue
  if(id==='MiniMax'&&anchor==='context'){assert(text('site/minimax.js').includes("['context',"));continue}
  if(id==='Anth-06'&&anchor==='tools-return'){assert(text('site/features/Anth-06.js').includes("['tools-return',"));continue}
  assert(library(id).parts.some(p=>p.id===anchor||p.html.includes('id="'+anchor+'"')),a.hash)
}
for(const btn of all('[data-exhibit]')){
  const item=source.media[Number(btn.dataset.exhibit)]
  assert(item&&fs.existsSync(path.join(root,'site/local-media/DS-14',item.file)),btn.textContent)
  const img=btn.closest('figure')?.querySelector('img')
  if(img)assert.equal(img.getAttribute('src'),'local-media/DS-14/'+item.file)
}
assert.deepEqual(all('[data-exhibit]').map(n=>source.media[+n.dataset.exhibit].page),[9,22,4,20,6,10,16,21,17,13,22,15,1,15,22])
assert.deepEqual(all('.d32-mode strong').map(n=>n.textContent),['＋9.3','＋1.0','＋1.3','＋3.1','＋7.3','＋11.5','＋9.6'])
assert.equal(all('[data-d32-focus]').length,0)
assert.equal(all('.d32-knot').filter(n=>n.textContent.includes('？')).length,3)
assert.equal(all('.d32-hit').length,0)
assert.equal(one('.d32-evidence'),null)
// The two role choices are independent. Future edits cannot repair an old slip in place.
for(const [a,b,n,kept] of [['tool','user',0,[]],['user','tool',1,['1.2']],['user','user',0,[]],['tool','tool',2,['1.1','1.2']]]){
  pick('turns','inn',a)
  pick('turns','ticket',b)
  for(const guess of [2,1,0]){
    press('turns','guess-'+guess)
    assert.equal(result('turn').includes('猜中了'),guess===n)
    assert(result('turn').includes('进入 1.3 时还剩 '+n+' 段'))
    const active=()=>[...all('.d32-turn').at(-1).querySelectorAll('.d32-knot:not(.is-out)')].map(el=>el.textContent.slice(0,3))
    assert.deepEqual(active(),kept)
    const before=log('turns')
    press('turns','follow')
    assert.deepEqual(active(),[])
    assert(result('turn').includes([...kept,'1.3'].join('、')))
    assert(result('turn').includes('第一份回答都还在'))
    assert.equal(!!control('turns','swap'),n===2)
    if(n===2){
      press('turns','swap')
      assert.deepEqual(active(),['1.1','1.2','1.3'])
      assert.match(log('turns'),/V3.2 收到了真正的追问/)
      pick('turns','inn','user')
      assert.equal(result('turn'),'')
      press('turns','undo')
      assert.match(result('turn'),/V4/)
      press('turns','swap','undo','undo')
      assert.deepEqual(active(),[])
    }
    press('turns','undo')
    assert.equal(log('turns'),before)
    assert.deepEqual(active(),kept)
    press('turns','again')
    assert(!result('turn'))
  }
  reset('turns')
}
for(const [k,first,full,cut] of [[2,'AC','EB','AC'],[3,'ACD','EBD','DAC'],[6,'ACDFBE','EBDAFC','EBDAFC']]){
  pick('keys','count',k)
  const order=a=>[...a].join('、')
  press('keys','miss')
  assert(result('keys').includes('第一次取 '+order(first)))
  assert(result('keys').includes('只能取 '+order(cut)))
  assert(result('keys').includes('第二次取 '+order(full)))
  assert.equal(all('.d32-missing').length,6-k)
  assert.equal(result('keys').includes('判断相符'),k<6)
  press('keys','same')
  assert.equal(result('keys').includes('判断相符'),k===6)
  press('keys','undo')
  assert.equal(all('.d32-missing').length,6-k)
  reset('keys')
}
// p.12: equality at the price bounds fails. Equality at the rating bound passes.
const chooseTrip=(key,value)=>pick('trip',key,value)
const trip=()=>{press('trip','verify');return result('trip')}
assert.match(trip(),/还有 2 项.*350 元.*120 元/)
chooseTrip('hotel',1)
assert.match(trip(),/都过了/)
chooseTrip('park',2)
assert.match(trip(),/还有 1 项.*180 元/)
press('trip','undo','undo')
assert.match(result('trip'),/都过了/)
assert.doesNotMatch(log('trip'),/门票 180 元/)
reset('trip')
let tripCases=0
for(let h=0;h<3;h++)for(let l=0;l<3;l++){
  chooseTrip('hotel',h)
  chooseTrip('lunch',l)
  for(let d=0;d<4;d++)for(let p=0;p<3;p++){
    chooseTrip('dinner',d)
    chooseTrip('park',p)
    const low=l===1,wrongCity=d===3
    const errors=Number(wrongCity)+(h===0?Number(low||[1,2].includes(d))+Number(!l&&!d)+Number(p!==1):
      h===1?Number(low&&[1,2].includes(d))+Number(p===2):Number(low&&d===2))
    const a=trip()
    assert(a.includes(errors?'还有 '+errors+' 项':'都过了'),[h,l,d,p,a])
    assert.equal((a.match(/未过/g)||[]).length,errors)
    assert.equal(a.includes('溪城'),wrongCity)
    tripCases++
  }
  reset('trip')
}

// Approximate coordinates independently read from the pdf page. Use printed endpoints when available.
const dots={
 sum:[[140,53.4],[193,56.95],[256.76,59],[364,60.2]],
 part:[[106.7,54.27],[129,56.95],[143.12,57.11],[159.75,57.58]],
 all:[[118.1,51.0],[183.44,58.48],[234.62,61.61],[277.84,63.46],[315.75,64.81],[349.95,65.91],[380.72,66.56],[403.52,67.33],[410.55,67.6]],
 many:[[87.37,51.52],[174.93,58.87],[262.35,62.26],[349.51,64.20],[437,65.32],[524.96,66.47],[612.43,67.21],[699.6,67.8],[786.96,68.15],[874.45,68.53]]
}
const strategies=Object.keys(dots)
assert.equal(all('.d32-dot').length,27)
for(const key of strategies){
  const pts=all('[data-d32-pt="'+key+'"]')
  assert.equal(pts.length,dots[key].length)
  dots[key].forEach(([x,y],i)=>{
    assert(Math.abs(parseFloat(pts[i].style.left)*9-x)<.0001)
    assert(Math.abs(70-parseFloat(pts[i].style.top)/5-y)<.0001)
  })
}
press('plot','dot-many','check')
assert.match(result('plot'),/漏选 1 组，多选 1 组/)
assert.match(one('.d32-findings dd').textContent,/612 步.*67.2 分.*700 步.*67.8 分/)
assert.equal(all('.d32-findings dd').length,1)
assert.doesNotMatch(log('plot'),/删全部|411 步/)
assert.equal(all('.d32-hit').length,0)
const frozen=log('plot')
click('[data-d32-fold=dots] summary')
pick('plot','cap',900)
assert.equal(one('[data-d32-fold=dots]').open,true)
assert.equal(all('.d32-hit').length,0)
assert.equal(log('plot'),frozen)
press('plot','dot-all','check')
assert.match(result('plot'),/选准了。2 组/)
press('plot','undo','undo','undo')
assert.equal(log('plot'),frozen)
assert.match(result('plot'),/漏选 1 组，多选 1 组/)
reset('plot')
press('plot','check')
assert.equal(all('.d32-findings dd').length,0)
assert.equal(all('.d32-hit').length,0)
assert.doesNotMatch(log('plot'),/删全部|411 步/)
reset('plot')
let chartCases=0
for(const cap of [100,150,200,300,370,420,650,750,900]){
  pick('plot','cap',cap)
  for(const goal of [54,56,58,60,65,67.5,68.3,70]){
    pick('plot','goal',goal)
    const valid=(p)=>p[0]<=cap&&p[1]>=goal
    let hits=0
    for(const k of strategies){
      const should=dots[k].some(valid)
      if(should)hits++
      if((control('plot','dot-'+k).getAttribute('aria-pressed')==='true')!==should)press('plot','dot-'+k)
    }
    press('plot','check')
    assert.match(result('plot'),/选准了/)
    assert.equal(all('.d32-hit').length,Object.values(dots).flat().filter(valid).length)
    assert.equal(all('.d32-findings dt').filter(x=>x.textContent.includes('选对')).length,hits)
    assert.equal(all('.d32-findings dt').filter(x=>x.textContent.includes('排除正确')).length,4-hits)
    const details=all('.d32-findings dd')
    for(const [i,k] of strategies.entries()){
      const rows=dots[k].filter(([x])=>x<=cap)
      const best=rows.at(-1),first=dots[k].find(([,y])=>y>=goal)
      const value=details[i].textContent
      if(!first)assert.match(value,/没有标出够分的点/)
      else assert(value.split('第一个够分的点在')[1].includes(Math.round(first[0])+' 步'))
      if(!best)assert.match(value,/步数内没有标出的点/)
      else assert(value.split('。')[0].includes(Math.round(best[0])+' 步'))
    }
    chartCases++
  }
  reset('plot')
}
const print=(...ks)=>press('print',...ks)
const pset=(k,v)=>pick('print',k,v)
let decisionCases=0
// A deliberately unhelpful combination: wrong edition, then wrong page, then the right one.
print('count-4','yes')
assert.match(result('decision'),/还空着/)
print('cite-slip-proof','no')
assert.match(result('decision'),/依据和处置都要重核.*校对员/)
print('cite-absent','unknown')
assert.match(result('decision'),/先挂起/)
pset('query','old')
print('seek')
assert(control('print','seek').disabled)
assert.equal(document.activeElement,control('print','cite-new-0'))
print('cite-new-0','yes')
assert.match(result('decision'),/第一版/)
assert.doesNotMatch(result('decision'),/再读编委写下的动词/)
pset('query','b8')
print('seek','cite-new-1','unknown')
assert.match(result('decision'),/处置可以留.*B8/)
const firstLog=log('print')
pset('query','b6')
print('seek','cite-new-2','no')
assert.match(result('decision'),/撤稿有据/)
assert(log('print').includes(firstLog.slice(firstLog.indexOf('原簿'))))
print('undo','undo','undo')
assert.equal(log('print'),firstLog)
assert.match(result('decision'),/处置可以留.*B8/)
assert(!control('print','cite-new-2'))
print('undo','undo','undo','undo','undo')
assert(!control('print','cite-new-1'))
reset('print')
for(const order of ['early','later'])for(const cut of ['part','all']){
  pset('order',order);pset('trim',cut)
  const early=order==='early',left=early?4:cut==='part'?1:0
  const verifyVerdicts=(correct,cite)=>{
    for(const btn of all('.d32-evidence button')){
      const key=btn.dataset.d32
      print(key)
      for(const choice of ['yes','no','unknown']){
        print(choice)
        const text=result('decision'),legit=choice===correct,proof=key===cite
        assert(text.includes(legit?(proof?({yes:'本版有据',no:'撤稿有据',unknown:'先挂起'})[choice]:'处置可以留'):
          (proof?'依据可以留':'依据和处置都要重核')),JSON.stringify({order,cut,key,cite,correct,choice,text}))
        assert.equal(document.activeElement,one('#d32-decision-reason').parentElement.firstElementChild)
        decisionCases++
      }
    }
  }
  for(const [pass,final] of [[0,'no'],[1,'yes']]){
    assert.equal(result('print'),'')
    print('count-'+(pass?left:(left?0:4)))
    assert(result('print').includes('留下 '+left+' 张回单'))
    assert(result('print').includes((left*17+12)+' 格'))
    assert.equal(all('.d32-evidence button').length,left+2)
    assert.equal(all('.d32-stack').at(-1).querySelectorAll('.d32-tool').length,left)
    assert.equal(!!control('print','cite-slip-b6'),early)
    if(!early)assert.doesNotMatch(area('print').querySelector('.d32-evidence').textContent,/编委记录了作者撤稿|编委同意收入/)
    verifyVerdicts(early?final:'unknown',early?'cite-slip-b6':'cite-absent')
    if(!early){
      print('seek')
      verifyVerdicts(final,'cite-new-0')
    }
    print(early?'cite-slip-b6':'cite-new-0',final)
    const old=log('print')
    assert(old.includes('编委记录了作者撤稿'))
    if(pass)assert(old.includes('另一份簿')&&old.includes('编委同意收入'))
    print('other')
    assert.equal(log('print'),old)
    assert(!control('print','cite-new-0'))
    assert.equal(document.activeElement,control('print','order'))
  }
  reset('print')
}
print('count-0','cite-absent','unknown')
const before=log('print')
pset('order','early')
assert.equal(log('print'),before)
print('count-4','cite-slip-b6','no')
assert.match(result('decision'),/撤稿有据/)
print('undo','undo','undo','undo')
assert.equal(log('print'),before)
assert.match(result('decision'),/先挂起/)
reset('print')
close()
console.log('DS-14 · roles, two queries, '+tripCases+' itineraries, '+chartCases+' chart settings, '+decisionCases+' decisions, exhibits, links and undo OK')
