'use strict'
const fs=require('node:fs')
const path=require('node:path')
const id='Goog-04'
const {host,document,one,all,click,change,assert,inspect,close}=require('./harness.cjs')(id)
const field=k=>one(`[name="qd-${k}"]`)
const button=k=>one(`[data-qd="${k}"]`)
const x=k=>{
  assert(button(k)&&!button(k).closest('[hidden]'),k)
  assert.notEqual(button(k).getAttribute('aria-disabled'),'true',k)
  return click(button(k))
}
const c=(k,v)=>{
  const el=field(k)
  assert(el&&!el.disabled&&!el.closest('[hidden]'),k)
  el.focus();change(el,v)
  assert.strictEqual(field(k),el,k+' retained')
  assert.strictEqual(document.activeElement,el,k+' focus')
}
const txt=n=>n.textContent.trim().replace(/\s+/g,' ')
const out=k=>txt(one(`[data-qd-out="${k}"]`))
const live=k=>txt(one(`[data-qd-status="${k}"]`))
const compare=(outcome,pattern)=>assert.match(out(outcome),pattern)
const pass=k=>!!one(`[data-qd-out="${k}"] .qd-pass`)
const accepted=()=>all('.qd-ranks li').filter(el=>el.querySelector('.qd-taken')).map(el=>el.dataset.qdPlace)
const testHome=(...order)=>assert.deepEqual(accepted(),order)
const links=all('a')
assert(links.length>0)
for(const a of links){
  assert.match(a.getAttribute('href'),/^#(?:source|learn)\//)
  const pieces=a.hash.slice(1).split('/'),target=pieces.pop(),doc=pieces.slice(1).join('-')
  if(doc===id&&one(`[id="${target}"]`))continue
  const file=path.join(__dirname,'../../site/library',doc+'.js')
  const payload=fs.readFileSync(file,'utf8')
  const page=JSON.parse(payload.slice(payload.indexOf(']=')+2).trim().replace(/;$/,''))
  assert(page.parts.some(p=>p.id===target||p.html.includes('id="'+target+'"')),a.hash)
}

// Ranking, ties and saved explanations. A change between the two screens must
// not replace the native picker or leave a previous approval on the new rules.
testHome('A','C')
assert.equal(button('keep').getAttribute('aria-disabled'),'true')
assert.equal(button('undo-rent').getAttribute('aria-disabled'),'true')
x('check');assert(!pass('report'))
c('weight',0.2);testHome('A','C');compare('ruler',/A 和 C 都折成 1.1/)
assert.equal(out('report'),'')
c('weight',0.3);testHome('C','B');compare('ruler',/C 和 B 都折成 1.3/)
c('weight',0.4);testHome('B','C');x('check');assert(pass('report'))
x('keep');c('price','after');testHome('B')
compare('homes',/F 被截下.*C 的月租合适/)
assert.equal(out('report'),'')
click('[data-qd-more="query"] summary')
assert(one('[data-qd-more="query"]').open)
compare('query',/LIMIT 2.*取出两条后再检查 T.price BETWEEN \$2 AND \$3/)
x('swap');testHome('B','C');assert.equal(field('price').value,'before')
compare('query',/T.price BETWEEN \$2 AND \$3.*ORDER BY.*LIMIT 2/)
x('undo-rent');testHome('B');x('undo-desk');testHome('B','C');assert(pass('report'))
x('reset-rent')
assert(!one('[data-qd-more="query"]').open)
testHome('A','C')
assert.equal(field('weight').value,'0')
c('price','after')
x('keep')
c('weight',.1)
testHome('A')
compare('ruler',/截取时从 A、F 变成 F、A。交出的名单没变。限价后只剩一套/)
x('swap')
compare('ruler',/截取时从 F、A 变成 A、F/)
x('reset-desk')
c('arrival','posted');c('price','after');x('check')
testHome('E','A');compare('report',/恰好前两套都在预算里/)
assert.doesNotMatch(out('report'),/名额就空/)
x('reset-desk')
c('weight',.8);testHome('B','C');c('cap','any');testHome('B','D')
x('undo-desk');testHome('B','C')
x('reset-desk')

// An independent representation. Models eligibility and the two possible
// orders of limiting and filtering on price. Fixed prices include both edges.
const units={A:[3,5,2200],B:[13,1,2600],C:[7,3,2400],D:[21,1,2300],E:[2,1,2200],F:[4,2,2800],G:[1,6,2300]}
let homeCases=0
for(const arrival of ['move','posted']){
  c('arrival',arrival)
  for(const cap of ['two','any']){
    c('cap',cap)
    for(const price of ['before','after','none']){
      c('price',price)
      for(let w=0;w<=8;w++){
        c('weight',w/10)
        const score=a=>units[a][0]+w*units[a][1]
        const allowed=a=>units[a][2]>=2200&&units[a][2]<=2600
        const ranked=Object.keys(units).filter(a=>units[a][1]<=5&&(a!=='E'||arrival==='posted')&&
          (cap==='any'||units[a][0]<=20)&&(price!=='before'||allowed(a))).sort((a,b)=>score(a)-score(b)||units[a][0]-units[b][0])
        const want=ranked.slice(0,2).filter(a=>price!=='after'||allowed(a))
        assert.deepEqual(all('.qd-ranks li').map(el=>el.dataset.qdPlace),ranked)
        assert.deepEqual(accepted(),want)
        assert.deepEqual(all('[data-qd-home]').filter(el=>el.querySelector('.qd-taken')).map(el=>el.dataset.qdHome),[...want].sort())
        for(const li of all('.qd-ranks li')){
          const k=li.dataset.qdPlace
          assert.equal(li.querySelector('.qd-sum b').textContent,((score(k)-w)/10).toFixed(1))
          assert.equal([...li.querySelectorAll('.qd-track i')].reduce((v,node)=>v+parseFloat(node.style.width),0),(score(k)-w)*2.5)
        }
        x('check')
        assert.equal(pass('report'),w===4&&arrival==='move'&&price==='before'&&cap==='two')
        assert.equal(out('report').includes('名额就空'),price==='after'&&want.length<2)
        homeCases++
      }
    }
  }
}
x('reset-desk');inspect()
// A correct guess does not stand in for the client's intended entity.
// Both entering and excluding the new row can distinguish these columns.
x('find');x('spell')
c('town','Riverside');c('column','broker');c('guess','yes');x('try')
compare('nameTest',/问客户/);assert(!pass('nameTest'))
x('role');assert.equal(out('nameTest'),'')
x('try');assert(pass('nameTest'));compare('nameTest',/漏掉它/)
c('date','oct');x('try');assert(!pass('nameTest'))
x('undo-name');x('undo-name');assert(pass('nameTest'))
x('reset-name');assert.equal(out('nameTest'),'')
x('role')
let nameCases=0
for(const town of ['Westwood','Riverside'])for(const broker of ['Westwood','Elm']){
  c('town',town);c('broker',broker)
  for(const date of ['oct','nov','dec']){
    c('date',date)
    for(const column of ['town','broker'])for(const guess of ['yes','no']){
      c('column',column);c('guess',guess);x('try')
      const cityHit=town==='Westwood'&&date==='nov'
      const agentHit=broker==='Westwood'&&date==='nov'
      const success=column==='broker'&&cityHit!==agentHit&&(guess==='yes')===agentHit
      assert.equal(pass('nameTest'),success)
      assert(out('nameTest').includes('按城市 S1'+(cityHit?'、S2':'')+'按经纪公司 S1'+(agentHit?'、S2':'')))
      nameCases++
    }
  }
}
c('town','Westwood');c('broker','Elm');c('date','nov');c('column','broker');c('guess','no');x('try')
assert(pass('nameTest'));compare('nameTest',/多收/)
x('spell');assert(pass('nameTest'));x('reset-name')

// Five isolated tests with equal marginal pass rates need not hit the same
// applications. Show both survivor counts and eliminated errors.
function cohort(){
  const failed=new Set()
  const expected=all('.qd-errors select').map((n,i)=>{
    const source=10-failed.size
    if(!field('fix').checked||i!==2)failed.add(n.value)
    return (10-failed.size)+'/'+source
  })
  const count=10-failed.size
  assert.deepEqual(all('.qd-matrix tfoot td').map(txt),[...expected,count+'/10'])
  assert.equal(all('.qd-first').length,failed.size)
  assert.equal(all('.qd-first,.qd-later').length,field('fix').checked?4:5)
  assert(out('matrix').includes('整单通过 '+count+' ／ 10'))
  return count
}
assert.equal(cohort(),5)
x('gather');assert.equal(cohort(),9);c('fix',true);assert.equal(cohort(),9)
assert(field('fail2').disabled)
c('fix',false);c('fail2','07');assert.equal(cohort(),8)
c('fix',true);assert.equal(cohort(),9)
x('scatter');assert.equal(cohort(),6);x('undo-cohort');assert.equal(cohort(),9)
x('reset-cohort')
for(const n of ['01','03','04','07','10']){
  c('fail2',n);cohort();c('fix',true);cohort();c('fix',false);cohort()
}
x('reset-cohort');assert.equal(cohort(),5)
// Inspect each accepted copy and its explanation separately from the
// rescheduling. A valid second answer must disappear when its premise changes.
const phase=()=>!one('[data-qd-revised]').hidden
const listenButton=button('listen')
let broughtIntoView=false
listenButton.getBoundingClientRect=()=>({bottom:document.defaultView.innerHeight-18})
listenButton.scrollIntoView=options=>{broughtIntoView=options.block==='center'}
x('listen');assert(!phase())
assert(broughtIntoView,'feedback below a low button should be visible')
delete listenButton.getBoundingClientRect
delete listenButton.scrollIntoView
c('first','32');c('second','12');c('why','11');x('listen');assert(!phase())
compare('listen',/完整可用/)
c('why','21');x('listen');assert(phase())
c('repair','22');c('seconds','211');x('measure');compare('revised',/多出 1 秒/)
assert(!pass('revised'))
c('repair','11');x('measure');compare('revised',/另一首歌/)
c('repair','21')
for(const total of ['','-1','199','207.1','208']){
  c('seconds',total);x('measure');assert(!pass('revised'))
}
c('seconds','207');x('measure');assert(pass('revised'));compare('revised',/还剩 3 秒/)
c('first','41');assert(!phase());assert.equal(out('revised'),'')
x('undo-studio');assert(phase());assert(pass('revised'));assert.equal(field('seconds').value,'207')
assert.equal(document.activeElement,button('undo-studio'))
c('first','41');x('listen');compare('listen',/清晨/)
c('first','21');x('listen');compare('listen',/只有逐字稿/)
c('first','31');c('second','32');x('listen');compare('listen',/曲名相同/)
c('first','12');c('second','32');x('listen');compare('listen',/顺序|先播短/)
x('reset-studio')
let studioCases=0
for(const first of ['11','12','21','22','31','32','41']){
  c('first',first)
  for(const second of ['11','12','21','22','31','32','41']){
    c('second',second)
    for(const why of ['11','21','31','41']){
      c('why',why);x('listen')
      if(first===second){
        assert(out('listen').includes('两次都选了 '+first))
        assert(!out('listen').includes('两版都能播'))
      }
      const success=first==='32'&&second==='12'&&why==='21'
      assert.equal(pass('listen'),success)
      assert.equal(phase(),success)
      studioCases++
    }
  }
}
x('reset-studio');assert(!phase());assert.equal(out('listen'),'')
assert.equal(document.activeElement,field('first'))
assert.equal(button('undo-studio').getAttribute('aria-disabled'),'true')
assert(!live('studio').includes('undefined'))
// In-page navigation retains the same instance. A second render must not
// leak the mounted copy's data into the static reading text.
c('weight',.4);const wrapper=document.querySelector('article')
host.remove();wrapper.appendChild(host);testHome('B','C')
x('reset-desk');testHome('A','C')
assert.equal(document.activeElement,field('weight'))
assert.equal(out('nameTest'),'');assert.equal(cohort(),5)
close()
console.log(id,homeCases,'rental cases,',nameCases,'sale cases,',studioCases,'studio cases,',links.length,'anchors')
