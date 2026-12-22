'use strict'
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const open=require('./harness.cjs')
const c=open('OAI-08')
const {one,all,window,document,assert,inspect,click,change,close}=c
const file=f=>fs.readFileSync(path.resolve(__dirname,'../..',f),'utf8')
const el=(prefix,id)=>one('[data-pc'+prefix+'="'+id+'"]')
const button=id=>el('',id)
const control=id=>el('-field',id)
const out=id=>el('-out',id).textContent.replace(/\s+/g,' ').trim()
const note=id=>el('-note',id).textContent
const available=b=>b&&!b.closest('[hidden]')&&!b.disabled&&b.getAttribute('aria-disabled')!=='true'
function doIt(...actions){
  for(const k of actions){
    const b=button(k)
    assert(available(b),'Cannot activate '+k)
    b.focus()
    click(b)
  }
}
function set(id,value){
  const e=control(id)
  assert(available(e),'Missing '+id)
  e.focus()
  if(e.type==='checkbox'){
    if(value!==e.checked)click(e)
    assert.equal(e.checked,value)
  }else{
    if(e.value!==String(value))change(e,value)
    assert.equal(e.value,String(value))
  }
  assert.equal(control(id),e)
  assert.equal(document.activeElement,e)
}
const num=x=>Number(x.textContent.replaceAll(',',''))
const comma=x=>x.toLocaleString('en-US')
const film=()=>all('.pc-figureline b').map(num)
const checkLine=(len,hits,sum=2006)=>{
  assert.deepEqual(film(),[len,hits,sum-hits])
  assert(one('.pc-reels').getAttribute('aria-label').includes(comma(len+1)))
  assert.equal(all('.pc-film').length,2)
  assert.equal(one('.pc-meter b').style.width,hits*100/sum+'%')
  for(const row of all('.pc-frames'))assert.equal([...row.children].reduce((v,x)=>v+Number(x.style.flexGrow),0),sum)
}
function references(){
  const lib={},studyFeatures={}
  const authored=new Set(['Anth-03','Anth-06','0-2'])
  for(const a of all('a')){
    const [kind,first,second,third]=a.hash.slice(1).split('/')
    assert(['source','learn'].includes(kind))
    const id=kind==='learn'?first+'-'+second:first,anchor=kind==='learn'?third:second
    if(!lib[id])vm.runInNewContext(file('site/library/'+id+'.js'),{window:{STUDY:lib}})
    if(authored.has(id)&&!studyFeatures[id])vm.runInNewContext(file('site/features/'+id+'.js'),{window:{studyFeatures}})
    const target=lib[id].parts.some(x=>x.id===anchor||x.html.includes('id="'+anchor+'"'))||
      (id==='OAI-08'&&one('#'+anchor))||studyFeatures[id]?.menu.some(([key])=>key===anchor)
    assert(target,a.hash)
  }
  assert.deepEqual(all('section').map(x=>x.id),Array.from(window.studyFeatures['OAI-08'].menu,v=>v[0]))
  const archive=file('raw/openai/oai-08-prompt-caching-201.md')
  for(const s of ['only to models before GPT-5.6','"prompt_tokens": 2006','"cached_tokens": 1920','~15 requests','2300 times','28,224','8.5% increase','23% reduction'])assert(archive.includes(s),s)
  assert.equal(32768-4096-28224,448)
  assert.equal(all('.pc-rates>div').length,6)
  assert.doesNotMatch(file('site/features/OAI-08.js'),/fetch\(|XMLHttpRequest|localStorage|setInterval|document\.|setTimeout/)
  assert(all('button').every(b=>b.type==='button'))
  assert(all('input,select').every(e=>e.labels.length))
  assert.equal(new Set(all('button').map(e=>e.dataset.pc)).size,all('button').length)
  assert.equal(all('a[href="#source/OAI-01/s2-5"]').length,2)
}
function pairProof(){
  checkLine(256,0,2022)
  assert(!available(button('back-pair')))
  click(button('back-pair'))
  checkLine(256,0,2022)
  set('meta',true)
  checkLine(256,0)
  set('ordered',true)
  checkLine(1984,1920)
  assert.match(out('receipt'),/余|另有 64/)
  doIt('back-pair','back-pair')
  checkLine(256,0,2022)
  set('ordered',true)
  checkLine(960,0,2022)
  set('meta',true)
  checkLine(1984,1920)
  assert.equal(one('.pc-ledger>div:last-child b').textContent,'1985–2006')
  for(const [same,hits] of [[0,0],[63,0],[64,1024],[191,1024],[192,1152],[959,1792],[960,1920],[1024,1920]]){
    set('same',same)
    checkLine(960+same,hits)
  }
  change(control('same'),'bad')
  assert.equal(control('same').value,'1024')
  checkLine(1984,1920)
  doIt('reset-pair')
  assert(!available(button('back-pair')))
  inspect()
}
// Independent replay: synthesize strings with one character per notional
// token. The known first 256 and each mutable field have different markers.
function expected({meta,ordered,same,key,pace,keep}){
  const visits={},records=[]
  const header='H'.repeat(256)
  for(let i=1;i<=48;i++){
    const j=(i-1)%24
    const machine=key==='unique'?i:key==='group'?2-i%2:pace==='rush'&&j>=15?2:1
    const visit=[machine,!keep&&i>24].join('/')
    const bank=visits[visit]??=[]
    const letter=i%2?'A':'B'
    const tool=ordered?'T':letter
    const text=header+tool.repeat(256)+'_'.repeat(448)+(meta?'':String.fromCharCode(100+i).repeat(16))+
      'G'.repeat(same)+letter.repeat(1024-same)+String.fromCharCode(200+i).repeat(22)
    let cached=0
    for(const earlier of bank){
      for(let len=Math.max(1024,cached+128);len<=text.length;len+=128){
        if(text.slice(0,len)!==earlier.slice(0,len))break
        cached=len
      }
    }
    records.push({cached,machine,total:text.length})
    bank.push(text)
  }
  return records
}
let comparisons=0
function compareLog(params){
  const expectedRows=expected(params)
  const ticks=all('.pc-pulses span')
  assert.equal(ticks.length,48)
  const hits=expectedRows.reduce((s,r)=>s+r.cached,0)
  const sum=expectedRows.reduce((s,r)=>s+r.total,0)
  const count=expectedRows.filter(r=>r.cached>0).length
  for(const [i,r] of expectedRows.entries()){
    const b=ticks[i]
    assert.equal(num(b.querySelector('b')),r.machine)
    assert.equal(Math.round(parseFloat(b.querySelector('i').style.height)*19.2),r.cached)
    assert.equal(b.querySelector('i').classList.contains('pc-zero'),r.cached===0)
    comparisons++
  }
  const actual=one('.pc-summary>div')
  assert(actual.textContent.includes('命中过 '+count+' / 48'))
  assert(actual.textContent.includes('命中 '+comma(hits)+' / '+comma(sum)))
  const price=Number(actual.lastElementChild.textContent.slice(1))
  assert(Math.abs(price-((sum-hits)*1.75+hits*.175)/1e6)<1e-10)
}
function placement(){
  const setups=[
    {ordered:false,meta:false,same:1024},{ordered:true,meta:false,same:64},
    {ordered:false,meta:true,same:1024},{ordered:true,meta:true,same:63},
    {ordered:true,meta:true,same:64},{ordered:true,meta:true,same:1024}
  ]
  for(const base of setups){
    for(const [key,value] of Object.entries(base))set(key,value)
    for(const key of ['show','group','unique'])for(const pace of ['rush','slow'])for(const keep of [false,true]){
      set('key',key);set('pace',pace);set('keep',keep)
      compareLog({...base,key,pace,keep})
    }
  }
  assert.equal(comparisons,3456)
  doIt('reset-run')
  set('meta',true)
  set('pos',3)
  assert.match(out('single'),/01 找到，连续 1,984/)
  doIt('prev')
  assert.match(out('single'),/连续 256/)
  assert.match(out('single'),/命中 0/)
  doIt('normalize')
  assert(!available(button('normalize')))
  assert(control('ordered').checked&&control('meta').checked)
  set('pos',16)
  assert.match(out('single'),/机02.*命中 0/)
  doIt('next')
  assert.match(out('single'),/16 找到.*命中 1,920/)
  doIt('show2')
  assert.match(out('single'),/两场之间.*命中 0/)
  doIt('pin')
  const baseline=one('.pc-summary>div:nth-child(2)').textContent
  assert.match(baseline,/84,480/)
  set('keep',true)
  assert.match(out('totals'),/最早是第 25 条/)
  assert.match(out('single'),/命中 1,920/)
  assert.match(out('then'),/命中 0/)
  doIt('follow')
  assert.equal(document.activeElement,control('pos'))
  assert.equal(control('pos').value,'25')
  set('pace','slow')
  assert.match(out('totals'),/一起改了/)
  assert.equal(one('.pc-summary>div:nth-child(2)').textContent,baseline)
  doIt('pin','back-run')
  assert.equal(one('.pc-summary>div:nth-child(2)').textContent,baseline)
  doIt('back-run','back-run')
  assert(!available(button('follow')))
  assert.equal(one('.pc-summary>div:first-child span').textContent,'命中过 44 / 48 条')
  set('pos',1);click(button('prev'))
  assert.equal(control('pos').value,'1')
  set('pos',48);click(button('next'))
  assert.equal(control('pos').value,'48')
  assert.match(out('single'),/47 找到/)
  doIt('reset-run')
  assert.equal(control('pos').value,'16')
  assert(!available(button('pin')))
  assert(!available(button('back-price')))
  inspect()
}
function pricing(){
  doIt('normalize')
  const cached=one('.pc-summary div span:nth-child(3)').textContent
  const quotes=[['gpt-4o',.5],['gpt-4.1',.75],['gpt-5-nano',.9],['gpt-5.2',.9]]
  for(const [id,discount] of quotes){
    set('rate-price',id)
    assert.equal(control('rate-pair').value,id)
    assert.equal(one('.pc-summary div span:nth-child(3)').textContent,cached)
    for(let j=0;j<=10;j++){
      set('count',j)
      const [base,actual,other]=all('.pc-calc strong')
      assert.equal(num(base),9000)
      assert.equal(num(actual),Number((11000-j*1024*discount).toFixed(1)))
      if(j<10)assert.equal(num(other),11000-j*1100*discount)
      else assert.equal(other.textContent,'不成立')
    }
  }
  set('count',5)
  assert.match(out('estimate'),/29.0%.*32.8%/)
  assert.match(out('estimate'),/46.5%/)
  set('rate-pair','gpt-4o')
  assert.match(out('estimate'),/6.2%.*8.3%/)
  set('count',3)
  assert.match(out('estimate'),/多付 5.2%/)
  set('rate-price','gpt-5.2')
  assert.match(out('estimate'),/少付 8.5%/)
  doIt('back-price')
  assert.equal(control('rate-pair').value,'gpt-4o')
  doIt('reset-price')
  assert.equal(control('count').value,'5')
  assert.equal(control('rate-pair').value,'gpt-5.2')
  assert.equal(control('rate-price').value,'gpt-5.2')
  checkLine(256,0,2022)
  inspect()
}
function audio(){
  function closed(){
    assert(!available(button('record'))&&!available(button('judge')))
    assert.equal(out('book')+out('spools')+note('judge'),'')
    assert(!available(button('reassign')))
  }
  function replay(){
    closed()
    doIt('commit-cut')
    assert(control('plan').disabled)
    assert.equal(document.activeElement,button('record'))
    assert(!available(button('rewind')))
    doIt('record')
    assert(!available(button('judge')))
    doIt('record','judge')
  }
  closed()
  set('plan','batch')
  doIt('commit-cut')
  assert.equal(document.activeElement,control('proof'))
  assert.match(note('sound'),/第 03 段/)
  closed()
  set('proof','single')
  set('less','batch')
  doIt('commit-cut')
  assert.match(out('spools'),/01–10/)
  doIt('record')
  assert.match(out('spools'),/02–11.*04–11/)
  doIt('record')
  assert(!available(button('record')))
  const line=out('spools')
  assert.match(line,/03–12.*10,240.*04–12.*4,608/)
  click(button('record'))
  assert.equal(out('spools'),line)
  doIt('judge')
  assert.match(note('judge'),/没有导演/)
  let passed=0
  for(const plan of ['batch','neither','single'])for(const proof of ['neither','both','batch','single'])for(const less of ['single','same','batch']){
    doIt('edit-cut')
    set('plan',plan);set('proof',proof);set('less',less)
    replay()
    const ok=plan==='single'&&proof==='single'&&less==='batch'
    assert.equal(available(button('reassign')),ok)
    if(ok)passed++
  }
  assert.equal(passed,1)
  doIt('rewind')
  assert(!available(button('reassign'))&&!available(button('judge')))
  assert.equal(note('judge'),'')
  doIt('record','judge','reassign')
  assert.equal(document.activeElement,control('cue'))
  assert.equal(control('cue').value,'')
  assert(!available(control('less')))
  closed()
  set('plan','batch');doIt('commit-cut')
  assert.equal(document.activeElement,control('cue'))
  assert.match(note('sound'),/选|补上/)
  closed()
  set('cue',7)
  closed()
  doIt('commit-cut')
  assert(control('cue').disabled)
  doIt('record')
  assert.match(out('spools'),/04–13.*15,360.*04–13.*5,120/)
  doIt('record')
  assert.match(out('spools'),/05–14.*20,480.*07–14.*9,216/)
  let accepted=0
  for(const plan of ['batch','neither','single'])for(let i=1;i<=10;i++){
    doIt('edit-cut')
    set('cue',i);set('plan',plan)
    replay()
    const ok=note('judge').includes('改选成批移出')
    assert.equal(ok,plan==='batch'&&i===7)
    if(i===7&&plan==='single'){
      assert.match(note('judge'),/5,120.*4,096.*20,480.*9,216/)
      assert.doesNotMatch(note('judge'),/别只看/)
    }
    if(ok)accepted++
  }
  assert.equal(accepted,1)
  doIt('edit-cut')
  set('plan','batch');set('cue',7);replay()
  const settled=note('judge')
  doIt('reset-pair')
  assert.equal(note('judge'),settled)
  doIt('edit-cut')
  set('cue',8)
  replay()
  assert.match(note('judge'),/更早/)
  doIt('restart')
  assert.equal(document.activeElement,control('plan'))
  closed()
  assert(!available(control('cue')))
  inspect()
}
references()
pairProof()
placement()
pricing()
audio()
close()
console.log('OAI-08 · 8 prefix boundaries, 72 traces × 48 placements, 44 price cases, 66 sound decisions, focus, reset, reversal and citations OK')
