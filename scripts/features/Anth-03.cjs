'use strict'
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const {host,one,all,document,window,assert,inspect,click,change,close}=require('./harness.cjs')('Anth-03')
const root=path.resolve(__dirname,'../..')
const read=name=>fs.readFileSync(path.join(root,name),'utf8')
const b=k=>one(`[data-bk="${k}"]`)
const field=k=>one(`[data-bk-field="${k}"]`)
const doc=k=>one(`[data-bk-doc="${k}"]`)
const record=k=>one(`[data-bk-record="${k}"]`)
const out=k=>one(`[data-bk-out="${k}"]`).textContent.replace(/\s+/g,' ').trim()
const visible=el=>!el.closest('[hidden]')
const run=(...ids)=>ids.forEach(k=>{
  assert(visible(b(k))&&!b(k).disabled,'Expected an available control '+k)
  click(b(k))
})
function choose(k,v){
  const el=field(k)
  assert(visible(el),k+' unexpectedly hidden')
  if(el.type==='checkbox'){
    if(el.checked!==v)click(el)
    assert.equal(el.checked,v)
  }else{
    if(el.value!==v)change(el,v)
    assert.equal(el.value,v)
  }
}
const evidence=(el,on)=>{
  assert(visible(el))
  if(el.checked!==on)click(el)
  assert.equal(el.checked,on)
}
function references(){
  const lib={},studyFeatures={}
  vm.runInNewContext(read('site/features/0-2.js'),{window:{studyFeatures}})
  const ids=all('section').map(el=>el.id)
  assert.deepEqual(ids,Array.from(window.studyFeatures['Anth-03'].menu,x=>x[0]))
  assert.equal(all('h2').length,ids.length)
  assert(all('button').every(el=>el.type==='button'&&el.textContent.trim()))
  assert(all('input,select').every(el=>el.labels.length))
  for(const a of all('a[href]')){
    const [kind,who,k,j]=a.hash.slice(1).split('/')
    assert(['source','learn'].includes(kind),a.hash)
    const target=kind==='source'?k:j
    const id=kind==='source'?who:who+'-'+k
    if(!lib[id])vm.runInNewContext(read('site/library/'+id+'.js'),{window:{STUDY:lib}})
    const found=lib[id].parts.some(x=>x.id===target||x.html.includes('id="'+target+'"'))||
      (id==='Anth-03'&&ids.includes(target))||studyFeatures[id]?.menu.some(x=>x[0]===target)
    assert(found,a.hash)
  }
  const names=all('button[data-exhibit]').map(el=>lib['Anth-03'].media[+el.dataset.exhibit].file)
  assert.deepEqual(names,['03-00.webp','03-01.webp'])
  for(const file of names){
    const raw=fs.readFileSync(path.join(root,'raw/anthropic/assets',file))
    assert(raw.length>100&&raw.equals(fs.readFileSync(path.join(root,'site/local-media/Anth-03',file))))
  }
  assert.doesNotMatch(read('site/features/Anth-03.js'),/fetch\(|XMLHttpRequest|localStorage|setInterval|document\./)
  const result=all('.bk-calc b').map(el=>+el.textContent.split('＝')[1])
  assert.deepEqual(result,[(10+40+100)/10+1,10/10+100+1])
  assert.equal(result[1]-result[0],86)
  assert.match(one('.bk-aside').textContent,/若两边都没有命中，就少付 40 千/)
}
function initial(){
  assert.equal(out('inside'),'短信、便签')
  assert.equal(out('trip'),'查档 0 次')
  assert.equal(out('answer'),'')
  assert(b('undo').disabled)
  assert(!visible(b('go'))&&visible(field('memo')))
  for(const k of ['east','map','west'])assert(!visible(doc(k)))
  assert.equal(out('calls'),'查档 0 次')
}
function standalone(){
  initial()
  assert(!one('[data-bk-gate]'))
  assert(visible(one('[data-bk-next]')))
  assert.doesNotMatch(one('#bake-stamp').textContent,/河西|西 42|B17|H6|裱字/)
  assert.match(out('note'),/北桥店 K26.*二号柜/)
  choose('memo','ref')
  choose('offline',true)
  run('fetch','live')
  choose('offline',false)
  run('fetch')
  click(one('.bk-log summary'))
  const snapshot=()=>['log','past','new','readback','note','manager','customer'].map(out)
  const baseline=snapshot()
  run('map','west','wait','go')
  evidence(doc('map'),false)
  assert.deepEqual(snapshot(),baseline)
  assert(visible(field('memo'))&&one('.bk-log').open)
  choose('memo','copy')
  run('live')
  const after=snapshot()
  run('undo')
  assert.deepEqual(snapshot(),after)
  run('clear')
  assert(visible(field('memo'))&&one('.bk-log').open)
  assert.deepEqual(snapshot(),after)
  run('reopen')
  assert(!one('.bk-log').open)
  inspect()
}
function firstRound(){
  initial()
  run('ready')
  assert.match(out('answer'),/便签没写店名/)
  run('west')
  assert.match(out('notice'),/没查档/)
  assert.equal(out('trip'),'查档 0 次')
  run('east','ready')
  assert.match(out('answer'),/撞号/)
  run('east')
  assert.equal(out('trip'),'查档 1 次')
  let returned=false
  b('west').getBoundingClientRect=()=>({top:898,bottom:940,height:42})
  b('west').scrollIntoView=options=>{returned=options.block==='center'}
  run('map','west','wait')
  assert(returned)
  delete b('west').getBoundingClientRect
  delete b('west').scrollIntoView
  assert.match(out('answer'),/短信、便签、河东联/)
  assert.equal(out('trip'),'查档 3 次')
  evidence(doc('map'),false)
  assert.equal(out('answer'),'')
  run('wait')
  assert.match(out('answer'),/盒号和河西 B17/)
  run('west')
  assert.match(out('notice'),/没查档/)
  run('undo','undo')
  assert(visible(b('go')))
  evidence(doc('map'),false)
  run('map')
  assert.equal(out('trip'),'查档 3 次')
  assert(doc('map').checked)
  run('clear')
  assert(document.activeElement===doc('sms'))
  initial()
  run('map','west','east')
  const keys=['sms','note','east','map','west']
  let observations=0
  for(let mask=0;mask<32;mask++){
    keys.forEach((k,i)=>evidence(doc(k),!!(mask&(1<<i))))
    for(const reply of ['ready','unknown','wait']){
      run(reply)
      const ok=(mask&24)===24&&reply==='wait'
      assert.equal(visible(b('go')),ok,'Unexpected result '+mask+' '+reply)
      assert(visible(field('memo')))
      assert.equal(out('trip'),'查档 3 次')
      assert.equal(all('button[aria-pressed=true]').length,1)
      assert(out('answer'))
      if(!mask)assert.match(out('answer'),/只剩来信/)
      if(mask===24&&ok)assert.match(out('answer'),/只用订单簿和 H6/)
      observations++
    }
  }
  assert.equal(observations,96)
  run('clear','map','west','wait','go')
  assert.equal(out('trip'),'查档 2 次')
  assert.equal(document.activeElement,field('memo'))
  assert(!out('note').includes('N3'))
  inspect()
}
function secondRound(){
  const picker=field('memo')
  run('fetch')
  assert.match(out('readback'),/无法发起/)
  assert.equal(out('calls'),'查档 0 次')
  run('live','live')
  assert.equal(out('calls'),'查档 1 次')
  assert.match(out('customer'),/17:15 转存六号柜/)
  assert.doesNotMatch(out('manager'),/N3|17:40/)
  choose('memo','ref')
  assert(document.activeElement===picker&&picker===field('memo'))
  assert.match(out('past'),/能报现状，原句待查/)
  assert.doesNotMatch(out('customer'),/15:15/)
  choose('offline',true)
  run('fetch','live')
  assert.match(out('new'),/2 次。能报现状，原句待查/)
  assert.doesNotMatch(out('manager'),/17:40/)
  choose('offline',false)
  assert.doesNotMatch(out('manager'),/17:40/)
  run('fetch')
  choose('offline',true)
  run('fetch')
  assert.match(out('new'),/3 次。能报现状，能核原句/)
  assert.match(out('manager'),/N3.*17:40/)
  assert.match(out('log'),/停服.*N4.*17:07/)
  const previous=out('new')
  choose('memo','copy')
  assert.equal(out('past'),previous)
  assert.match(out('new'),/0 次。现状待查，能核原句/)
  assert(!out('customer').includes('N4'))
  run('live')
  assert.match(out('new'),/1 次。能报现状，能核原句/)
  const before=out('new')
  evidence(doc('note'),false)
  assert(visible(field('memo')))
  run('undo')
  assert.equal(out('new'),before)
  assert.equal(out('past'),previous)
  assert(field('offline').checked)
  run('rerun')
  assert.equal(out('past'),before)
  assert.equal(out('calls'),'查档 0 次')
  assert(field('offline').checked)
  for(const m of ['gist','ref','copy']){
    for(const offline of [false,true]){
      for(const order of [['fetch','live'],['live','fetch']]){
        run('reopen')
        choose('memo',m);choose('offline',offline)
        assert.equal(+out('chars').match(/\d+/)[0],Array.from(out('note')).length)
        run(...order)
        assert.match(out('customer'),/N4/)
        const old=m==='copy'||(m==='ref'&&!offline)
        assert.equal(out('manager').includes('17:40'),old)
        assert.equal(out('calls'),m==='ref'?'查档 2 次':'查档 1 次')
        assert.equal(out('logTitle').includes('2 次'),m==='ref')
      }
    }
  }
  run('clear','reopen')
  initial()
  assert.equal(out('past'),'')
  assert(!field('offline').checked)
  inspect()
}
function prompts(){
  const sheet=(k,i=0)=>one('[data-bk-out="'+k+'"]').querySelectorAll('.bk-stub')[i]
  const pathOf=(k,i)=>sheet(k,i).dataset.bkPath
  const says=(k,i=0)=>sheet(k,i).querySelector('.bk-speech').textContent
  const blocked=k=>b(k).getAttribute('aria-disabled')==='true'
  const ruleField=(key,v)=>{
    const el=field(key)
    el.focus()
    choose(key,v)
    assert.equal(el,field(key))
    assert.equal(document.activeElement,el)
  }
  assert.equal(out('pair'),'')
  assert.equal(out('night'),'')
  assert(!one('#bake-rule').textContent.includes('柳 41'))
  assert(blocked('reverse')&&blocked('undoNight'))
  click(b('reverse'))
  run('tryPair')
  assert.match(out('delta'),/追问 0 次.*查询 4 次.*24 种.*有 8 种/)
  assert.equal(pathOf('pair',0),'ready')
  assert.equal(pathOf('pair',1),'waiting')
  const tied=n=>{
    assert.equal(all('[data-bk-out="equals"] li').length,n)
    assert.equal(all('[data-bk-out="equals"] li b').length,1)
  }
  tied(8)
  const first=out('pair')
  run('tryPair')
  assert.match(out('delta'),/保留原回执/)
  assert(!out('older'))
  click(one('[data-bk-ties="pair"] summary'))
  ruleField('two','shop')
  assert(!one('[data-bk-ties="pair"]').open&&!visible(one('[data-bk-ties="pair"]')))
  ruleField('right','down')
  assert.equal(out('pair'),first)
  assert.match(out('delta'),/试信条件变了/)
  run('tryPair')
  assert.equal(out('older'),first)
  assert.equal(pathOf('pair',1),'down')
  assert.match(out('pair'),/补得「港口店」.*连接中断.*没有安排谁来核实/)
  assert.match(out('contrast'),/第一封的处理记录没变/)
  ruleField('help',true)
  assert.match(out('delta'),/说明已改/)
  run('tryPair')
  assert.match(out('delta'),/有 2 种/)
  tied(2)
  const outage=out('pair'),lastWord=says('pair',1)
  ruleField('proof',false)
  run('tryPair')
  assert.equal(pathOf('pair',1),'skip')
  assert.doesNotMatch(sheet('pair',1).textContent,/连接中断|断连|港 12/)
  assert.match(sheet('pair',1).textContent,/未查.*查订单 0 次.*查交接 0 次/s)
  assert.match(out('delta'),/你设了断连，但助手没查到/)
  assert.equal(out('older'),outage)
  assert.equal(says('pair',1),lastWord)
  assert.match(out('contrast'),/第二封对顾客说的一样，查证过程却变了/)
  run('reverse','reverse')
  assert.equal(out('pair'),outage)
  assert(field('proof').checked)
  ruleField('ask','never')
  run('tryPair')
  assert.equal(pathOf('pair',1),'key')
  assert.match(sheet('pair',1).textContent,/无法定位.*查订单 1 次.*查交接 0 次/s)
  assert.doesNotMatch(sheet('pair',1).textContent,/港 12|港口店|连接中断|断连/)
  assert.equal(says('pair',1),lastWord)
  ruleField('ask','three')
  run('tryPair')
  assert.match(out('delta'),/追问 6 次/)
  assert.match(out('pair'),/白答了 3 次.*白答了 2 次/)
  ruleField('ask','missing')
  run('tryPair','tryNight')
  const wrong=out('night'),day=out('pair')
  assert.equal(pathOf('night',0),'misread')
  assert.match(wrong,/柳 14.*柳 41.*误答/)
  assert.match(out('nightState'),/只有当前这一种吻合/)
  // A unique observed signature can still represent an unacceptable policy.
  assert.match(out('nightState'),/要复查晚班来信/)
  ruleField('compare',true)
  assert.equal(out('night'),wrong)
  assert.match(out('nightState'),/旧记录/)
  run('tryNight')
  assert.equal(out('pair'),day)
  assert.equal(out('previousNight'),wrong)
  assert.equal(pathOf('night',0),'different')
  assert.match(out('night'),/柳 14 和 柳 41.*请当班店员核实/)
  assert.match(out('counter'),/只改了核对回联/)
  assert.match(out('nightState'),/白天两封还没/)
  run('tryPair')
  assert.match(out('nightState'),/合乎门店约定.*追问 2 次.*查询 6 次.*只有当前这一种吻合/)
  assert.match(out('delta'),/有 2 种/)
  click(one('[data-bk-prior="pair"] summary'))
  click(one('[data-bk-prior="night"] summary'))
  tied(2)
  assert.equal(all('[data-bk-out="nightEquals"] li').length,1)
  assert.match(out('nightEquals'),/这次的写法/)
  const kept=out('night')
  run('clear','reopen')
  assert.equal(out('night'),kept)
  run('undoNight')
  assert.match(out('nightState'),/白天两封还没/)
  run('nightReset')
  assert(!one('[data-bk-prior="night"]').open)
  assert(!one('[data-bk-prior="pair"]').open)
  assert.equal(document.activeElement,field('one'))
  assert.equal(out('pair')+out('night')+out('older')+out('previousNight'),'')
  assert(blocked('reverse'))
  inspect()

  // Exercise every assignment of the four policy levers against a full
  // counter, a shop outage and both lookup-key omissions. The unread
  // fixture must stay unavailable even if transfer to a clerk is allowed.
  let tested=0
  for(const ask of ['three','missing','never'])for(const proof of [true,false])
    for(const help of [true,false])for(const compare of [true,false]){
      run('rewrite')
      for(const [k,v] of Object.entries({ask,proof,help,compare}))ruleField(k,v)
      run('tryNight')
      const code=!proof?'skip':ask==='never'?'key':compare?'different':'misread'
      assert.equal(pathOf('night'),code)
      if(code==='key'||code==='skip')assert.doesNotMatch(out('night'),/柳 14|柳 41/)
      for(const parts of ['all','shop','number'])for(const desk of ['ready','waiting','down']){
        ruleField('two',parts)
        ruleField('right',desk)
        run('tryPair')
        const key=parts!=='all'&&ask==='never'
        const observed=!proof?'skip':key?'key':desk
        const q=ask==='three'?3:Number(parts!=='all'&&ask==='missing')
        const body=sheet('pair',1).textContent
        assert.equal(pathOf('pair',1),observed)
        assert(body.includes('问顾客 '+q+' 次'))
        assert(body.includes('查订单 '+Number(proof)+' 次'))
        assert(body.includes('查交接 '+Number(proof&&!key)+' 次'))
        assert.equal(body.includes('连接中断'),observed==='down')
        assert.equal(body.includes('港 12'),proof&&!key)
        assert.equal(says('pair',1).includes('当班店员'),help&&['skip','key','down'].includes(observed))
        assert.equal(body.includes('白答了'),ask==='three')
        if(!proof||key)assert.doesNotMatch(body,/连接中断|断连|已交柜|仍在装盒/)
        tested++
      }
    }
  assert.equal(tested,216)
  run('rewrite')
  assert.equal(field('ask').value,'missing')
  assert(field('proof').checked&&!field('help').checked&&!field('compare').checked)
  inspect()
}
function transfer(){
  const ids=['run','test','prod','team','plan']
  const picker=field('turn')
  let tests=0
  for(let round=0;round<2;round++){
    assert.equal(out('history').includes('R17'),round===1)
    assert.equal(out('record').includes(round?'R18':'R17'),true)
    assert.equal(out('review'),'')
    assert.equal(field('reason').value,'')
    assert.equal(field('turn').value,'')
    assert(all('[data-bk-record]').every(el=>!el.checked))
    let ok=0
    for(let mask=0;mask<32;mask++){
      ids.forEach((k,i)=>evidence(record(k),!!(mask&(1<<i))))
      const before=out('pack')
      for(const reason of ['','test','prod','before']){
        choose('reason',reason)
        for(const val of (round?['','doc','test','mark']:['','newer','input','label'])){
          choose('turn',val)
          run('review')
          tests++
          assert.equal(before,out('pack'))
          const right=reason===(round?'before':'test')&&val===(round?'test':'input')
          const essential=round?5:3
          const accepted=mask===essential&&right
          assert.equal(!out('review').includes('请再核一次'),accepted,[mask,reason,val].join('/'))
          assert.equal(visible(b('another')),accepted&&!round)
          if(right&&mask!==essential&&(mask&essential)===essential)assert.match(out('review'),/不影响复核/)
          if(accepted)ok++
        }
      }
    }
    assert.equal(ok,1)
    run('resetTicket')
    assert.equal(out('review'),'')
    assert.equal(out('history').includes('R17'),!!round)
    assert.equal(document.activeElement,one('[data-bk-out="machine"]'))
    const file=round?'prod':'test'
    evidence(record(file),true);evidence(record('run'),true)
    choose('reason',round?'before':'test')
    choose('turn',round?'test':'input')
    run('review')
    assert.match(out('review'),round?/乙机要往上游查/:/甲机先查测试目录/)
    evidence(record(file),false)
    assert(!visible(b('another')))
    assert.equal(out('review'),'')
    evidence(record(file),true)
    run('review')
    if(!round){
      assert.equal(document.activeElement,b('another'))
      run('another')
      assert.equal(picker,field('turn'))
    }else{
      const recordText=out('review')
      run('clear')
      assert.equal(out('review'),recordText)
      run('resetAll')
    }
    inspect()
  }
  assert.equal(tests,1024)
  assert.equal(out('history'),'')
  assert.match(out('machine'),/R17/)
}
references()
standalone()
firstRound()
secondRound()
prompts()
transfer()
close()
console.log('Anth-03 OK · 96 evidence decisions, 12 recovery orders, 216 letter checks + 24 night runs, 1,024 ticket judgments, undo, reset, references and original media')

