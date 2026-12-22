'use strict'
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const {host,one,all,document,click,change,assert,close,inspect}=require('./harness.cjs')('Goog-03')
const full=process.argv.includes('--full')
const q=k=>'[data-gp="'+k+'"]'
const item=k=>one(q(k))
const region=k=>'[data-gp-zone="'+k+'"]'
const read=(area,sel)=>one(region(area)+' '+sel)?.textContent.replace(/\s+/g,' ').trim()||''
const out=k=>read(k,'.gp-note')
function focus(){
  assert(host.contains(document.activeElement),'lost focus')
  assert(!document.activeElement.disabled)
}
function tap(...a){
  for(const k of a){
    const el=item(k)
    assert(el&&!el.disabled,'cannot press '+k)
    el.focus()
    click(el)
    focus()
  }
}
function choose(k,v){
  const before=item(k)
  before.focus()
  change(before,v)
  assert.strictEqual(item(k),before)
  assert.equal(before.value,v)
  assert.strictEqual(document.activeElement,before)
}
function checkAnchors(){
  const site={window:{STUDY:{}}}
  for(const a of all('a')){
    const p=a.hash.slice(1).split('/')
    const page=p[0]==='source'?p[1]:p[1]+'-'+p[2]
    const id=p.at(-1)
    if(page==='Goog-03'&&one('#'+id))continue
    if(!site.window.STUDY[page]){
      const f=path.join(__dirname,'../../site/library/'+page+'.js')
      vm.runInNewContext(fs.readFileSync(f,'utf8'),site)
    }
    const parts=site.window.STUDY[page].parts
    assert(parts.some(p=>p.id===id||p.html.includes('id="'+id+'"')),a.hash)
  }
}
checkAnchors()
assert(!one('.gp-coupon'))
assert.doesNotMatch(read('desk','.gp-body'),/已签收|周五签收|可交付/)
tap('seal-fri')
assert.match(out('desk'),/退回/)
assert.match(read('desk','.gp-coupon'),/周五签收/)
tap('retry','scan','seal-fri')
assert.match(out('desk'),/可交付/)
assert.match(read('desk','.gp-prior'),/退回/)
const prev=read('desk','.gp-prior'),evaluation=read('desk','.gp-rule'),four=read('desk','.gp-audit')
tap('delay')
assert.match(read('desk','.gp-coupon'),/周六签收/)
assert.equal(read('desk','.gp-prior'),prev)
assert.equal(read('desk','.gp-rule'),evaluation)
assert.equal(read('desk','.gp-audit'),four)
tap('desk-back')
assert.match(read('desk','.gp-coupon'),/周五签收/)
choose('mail','c')
assert.match(read('desk','.gp-prior'),/可交付/)
tap('send','send')
assert.equal(all('.gp-letter').length,1)
tap('ask','open-17')
assert.match(out('desk'),/17 号.*32 号/)
tap('send','seal-sat')
assert.match(out('desk'),/受理号/)
const before=read('desk','.gp-audit')
tap('open-32')
assert.match(out('desk'),/晚于答复/)
assert.equal(read('desk','.gp-audit'),before)
tap('desk-back','desk-back','open-32','seal-sat')
assert.match(out('desk'),/可交付/)
assert.match(read('desk','.gp-rule'),/退回。日期和单号都对/)
tap('retry','tag-32','scan','ask','seal-sat')
assert.match(out('desk'),/可交付/)
assert.match(read('desk','.gp-trail'),/扫码.*追问.*封口/)
tap('desk-reset')
assert.equal(item('mail').value,'a')
assert(!one('.gp-prior'))
assert(item('desk-back').disabled)
inspect()

// Vary what was asked, what was selected, what had already arrived and the
// exact reply. Change the later arrival in every trial.
let orders=0
for(const ticket of ['a','b','c'])for(const ask of [false,true])for(const id of [17,32]){
  for(const lookup of ['none','queue','letter','scan','both'])for(const day of ['fri','sat','hold']){
    tap('desk-reset')
    if(ticket!=='a')choose('mail',ticket)
    if(ask)tap('ask')
    tap('tag-'+id)
    if(['queue','letter','both'].includes(lookup))tap('send')
    if(['letter','both'].includes(lookup))tap('open-'+id)
    if(['scan','both'].includes(lookup))tap('scan')
    tap('seal-'+day)
    const wanted=ticket==='c'?32:17
    const ok=(ask||ticket==='a')&&wanted===id&&day===(id===17?'fri':'sat')&&['letter','scan','both'].includes(lookup)
    const label=[ticket,ask,id,lookup,day].join(' / ')
    assert.equal(out('desk').startsWith('可交付。'),ok,label)
    assert.equal(out('desk').startsWith('未答完。'),day==='hold',label)
    const receipt=read('desk','.gp-coupon'),current=read('desk','.gp-rule')
    assert.equal(current.includes('限定要扫码通过'),ok&&['scan','both'].includes(lookup),label)
    tap('delay')
    assert.notEqual(receipt,read('desk','.gp-coupon'))
    assert.equal(current,read('desk','.gp-rule'))
    orders++
  }
}
tap('desk-reset')
inspect()

// Same candidate, two lanes. Old live batches keep their own version.
tap('live-night')
assert.match(out('roll'),/沙盒记录/)
tap('sandbox','live-day')
assert.match(out('roll'),/还未试跑/)
tap('sample-day','live-day','sample-night')
assert.match(out('roll'),/0\/2.*同班用第 1 版/)
assert.match(read('roll','.gp-lanes'),/V1-F31/)
tap('live-night')
assert.match(out('roll'),/暂不扩大/)
tap('path-code','sample-night')
assert.match(out('roll'),/第 2 版.*同班用第 1 版/)
assert.match(read('roll','.gp-lane'),/第 1 版接单.*本版未开/)
tap('sandbox','sample-night')
assert.match(out('roll'),/1\/2.*没有直查权限/)
assert.match(read('roll','.gp-lanes'),/夜班无权直查异地件/)
tap('path-team','bundle-both','live-night')
assert.match(out('roll'),/第 4 版.*尚未/)
tap('sandbox','sample-night','live-night')
assert.match(out('roll'),/同班用第 1 版，跨班用第 4 版/)
assert.match(read('roll','.gp-lanes'),/第 4 版接单.*本版已开.*V4-F31/)
tap('sample-night')
assert.match(out('roll'),/没有增加/)
tap('stop-day')
assert.match(out('roll'),/同班已收回第 1 版.*跨班用第 4 版/)
assert.match(read('roll','details .gp-log li:last-child'),/第 1 版\s*同班已收回第 1 版/)
tap('roll-back')
assert.match(read('roll','.gp-lanes'),/第 1 版接单.*第 4 版接单/)
assert.match(read('roll','details'),/第 1 版.*0\/2.*第 2 版.*1\/2.*第 4 版/)
tap('roll-reset')
assert(!read('roll','details'))
for(const carry of ['number','both'])for(const via of ['code','team'])for(const first of ['night','day']){
  tap('roll-reset','bundle-'+carry,'path-'+via,'sandbox')
  for(const lane of [first,first==='night'?'day':'night']){
    tap('sample-'+lane)
    const expected=lane==='day'?2:via==='code'?1:carry==='both'?2:0
    assert(out('roll').includes(expected+'/2'))
    tap('live-'+lane)
    assert.equal(out('roll').includes('切到'),expected===2)
    tap('stop-'+lane)
    assert.match(out('roll'),/人工/)
  }
}
tap('roll-reset')
inspect()

tap('judge')
assert.match(out('pier'),/还缺/)
tap('punch-1','punch-2','mic-4','call-reject','judge')
assert.match(out('pier'),/可以保留.*受理.*没有改变/)
tap('punch-2','punch-5','mic-5','judge')
assert.match(out('pier'),/都对上/)
choose('shift','dusk')
assert(!out('pier'))
tap('punch-3','punch-1','call-keep','mic-1','judge')
assert.match(out('pier'),/离原播更近/)
tap('mic-2','judge')
assert.match(out('pier'),/都对上/)
choose('shift','dawn')
assert.match(out('pier'),/08:05.*08:02/)
tap('pier-back')
assert.match(out('pier'),/17:03.*17:05/)
tap('pier-reset')
assert.equal(item('shift').value,'dawn')
assert(!all(region('pier')+' [aria-pressed=true]').length)

// --full also checks every partial answer and every correction in the DOM.
// The editorial test clock is independent of the page's event data.
let cases=0,corrected=0
for(const [slot,bits,choice,nearest] of [['dawn',34,'reject',5],['dusk',10,'keep',2]]){
  const samples=full?Array.from({length:64},(_,i)=>i):[bits,0,2,63,5]
  for(const selected of samples)for(const result of (full?['','keep','reject']:['keep','reject'])){
    for(const time of (full?[-1,0,1,2,3,4,5]:[0,2,4,5])){
      tap('pier-reset')
      if(slot==='dusk')choose('shift',slot)
      for(let i=0;i<6;i++)if(selected&(1<<i))tap('punch-'+i)
      if(result)tap('call-'+result)
      if(time>=0)tap('mic-'+time)
      tap('judge')
      const verdict=out('pier')
      const data=[slot,selected,result,time].join(' / ')
      const ok=selected===bits&&result===choice&&time===nearest
      assert.equal(verdict.includes('都对上'),ok,data+' '+verdict)
      if(!selected||!result||time===-1)assert.match(verdict,/还缺/)
      else if(!ok){
        assert.equal(verdict.includes('可以保留'),choice===result,data)
        assert.equal(verdict.includes('两条记录足够'),selected===bits,data)
        assert.equal(verdict.includes('改动时刻合适'),time===nearest,data)
        assert(!verdict.includes('起才能播'))
      }
      if(!ok){
        for(let i=0;i<6;i++)if((bits^selected)&(1<<i))tap('punch-'+i)
        if(result!==choice)tap('call-'+choice)
        if(time!==nearest)tap('mic-'+nearest)
        tap('judge')
        assert.match(out('pier'),/都对上/,data)
        corrected++
      }
      cases++
    }
  }
}
tap('pier-reset')
close()
console.log('Goog-03 OK — '+orders+' desk cases, 8 lane orders, '+cases+' first attempts, '+corrected+' corrections')
