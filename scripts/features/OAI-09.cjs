'use strict'
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const {window,host,document,one,all,assert,click,change,inspect,close}=require('./harness.cjs')('OAI-09')
const root=path.resolve(__dirname,'../..')
const file=relative=>fs.readFileSync(path.join(root,relative),'utf8')
const text=node=>node.textContent.replace(/\s+/g,' ').trim()
const button=id=>one(`[data-oe="${id}"]`),select=id=>one(`[name="oe-${id}"]`)
const box=id=>one(`[data-oe-slot="${id}"]`),out=id=>text(box(id))
const visible=id=>!one(`[data-oe-pane="${id}"]`).hidden
const pressed=id=>button(id).getAttribute('aria-pressed')==='true'
function push(id){
  const el=button(id)
  assert(el&&!el.disabled&&!el.closest('[hidden]'),id+' is not available')
  click(el)
}
function set(id,v){
  const el=select(id)
  assert(el&&!el.closest('[hidden]'),id+' is not available')
  el.focus();change(el,v)
  assert.equal(el,select(id));assert.equal(document.activeElement,el)
  assert.equal(el.value,v)
}
function alone(){
  inspect()
  const nodes=all('button[data-oe],select[name],div[data-oe-slot]')
  const keys=nodes.map(x=>x.name||x.dataset.oe||'slot:'+x.dataset.oeSlot)
  assert.equal(new Set(keys).size,keys.length)
  assert(!one('script,iframe,form,a[target],input[type="text"],[src],button:not([type="button"])'))
  assert.deepEqual(all('section').map(n=>n.id),Array.from(window.studyFeatures['OAI-09'].menu,([id])=>id))
}
function verifyLinks(){
  const data={window:{STUDY:{}}}
  const refs=all('a[href]').map(x=>x.getAttribute('href'))
  const pages=['01-全景全书','02-产品精要','03-工程精要']
  for(const ref of refs){
    const [kind,id,n,sec]=ref.split('/')
    if(kind==='#source'){
      if(n==='experiment'){assert.equal(id,'OAI-09');assert(one('#'+n));continue}
      if(!data.window.STUDY[id])vm.runInNewContext(file(`site/library/${id}.js`),data)
      assert(data.window.STUDY[id].parts.some(p=>p.id===n||p.html.includes('id="'+n+'"')),ref)
    }else{
      assert.equal(kind,'#learn')
      assert(sec.startsWith('sec-'+n+'-'))
      assert(file(`docs/${pages[id]}.md`).includes('id="'+sec+'"'),ref)
    }
  }
  assert(refs.length>=20)
  return refs.length
}
const links=verifyLinks()
const raw=file('raw/openai/oai-09-eval-skills.md')
assert.equal(raw.match(/Create a demo app named demo-app using the \$setup-demo-app skill/g).length,6)
const rows=[...raw.matchAll(/^test-0([1-4]),(true|false),"(.*)"/gm)]
assert.deepEqual(rows.map(m=>m[2]),['true','true','true','false'])
assert.match(rows[0][3],/devday-demo/);assert.match(rows[2][3],/Responses API/)
const schema=JSON.parse(raw.match(/style-rubric\.schema\.json`:\n\n```\n(\{[\s\S]*?\n\})\n```/)[1])
assert.equal(schema.properties.score.maximum,100)
assert.equal(schema.properties.checks.minItems,undefined)
assert.equal(schema.properties.checks.items.properties.id.enum,undefined)
assert.equal(schema.additionalProperties,false)
assert.equal(schema.properties.checks.items.additionalProperties,false)
alone()
assert(visible('wager')&&!visible('opened'))
assert.equal(out('letter'),'');assert.equal(button('order-undo').disabled,true)
assert.equal(box('parcel').querySelectorAll('.oe-flags b').length,2)
assert.doesNotMatch(out('parcel'),/demo-app|Hello/)
push('yes')
assert.match(out('letter'),/先等等.*目录却不对/)
assert.equal(document.activeElement,box('letter'))
push('order-undo');assert.equal(document.activeElement,button('yes'))
assert(visible('wager')&&!visible('opened'))
push('wait');assert.match(out('letter'),/暂缓签收/)
for(const run of ['ts','csv','py']){
  push('run-'+run)
  for(const dest of ['fixed','order']){
    push('look-'+dest)
    const right=run==='csv',match=right===(dest==='order')
    const current=[...box('parcel').querySelectorAll('.oe-flags b')].map(text)
    assert.deepEqual(current,['true',String(match)])
    assert(out('parcel').includes((right?'devday-demo':'demo-app')+'/package.json'))
    assert.equal(out('parcel').includes('Hello'),run==='py')
    assert(pressed('look-'+dest))
    assert.equal(out('letter').includes('交对，检查却报缺'),right&&!match)
    assert.equal(out('letter').includes('验不了 React'),run==='py')
  }
}
assert.equal(box('book').querySelectorAll('li').length,3)
assert.match(out('book'),/第 3 次.*devday-demo.*true、true/)
push('order-reset');assert.equal(out('book'),'');assert.equal(document.activeElement,button('yes'))
push('batch');assert.match(out('batch'),/先标/);assert.equal(out('rows'),'')
push('use-0');push('batch');assert.match(out('batch'),/还有 3 题/)
push('use-0');push('batch');assert.match(out('batch'),/先标.*新设置未跑/)
push('routing-reset')
const expected=[true,true,true,false]
function markChoices(mask){
  for(let i=0;i<4;i++){
    const id=(mask&(1<<i)?'use-':'skip-')+i
    if(!pressed(id))push(id)
  }
}
set('watch','full')
for(let mask=0;mask<16;mask++){
  markChoices(mask);push('batch')
  const bad=expected.findIndex((x,i)=>x!==!!(mask&(1<<i)))
  if(bad!==-1)assert.match(out('batch'),new RegExp('先复核 test-0'+(bad+1)))
  else assert.match(out('batch'),/test-04 误用/)
}
push('routing-reset');markChoices(7)
for(const [label,matches,works] of [['broad',3,3],['narrow',2,3],['fresh',4,4],['absent',1,2]]){
  set('desc',label)
  for(const watch of ['basic','full']){
    set('watch',watch);push('batch')
    assert(out('batch').includes(`交件合格 ${works}/4`))
    if(label==='absent'){
      assert.match(out('batch'),/未提供 Skill 的对照组.*选用不计分.*交件合格 2\/4.*test-02、test-04/)
      assert.doesNotMatch(out('batch'),/漏用|误用|选用仍错|选用记录缺/)
      for(const r of all('.oe-found>div'))assert.match(text(r),/未提供 Skill/)
    }else if(watch==='basic'){
      assert.match(out('batch'),/选用记录缺 4 条.*待核/)
      for(const r of all('.oe-found>div'))assert.match(text(r),/选用待核/)
    }else{
      assert(out('batch').includes(`符合你的标注 ${matches}/4`))
      if(label==='narrow'){
        assert.match(out('batch'),/test-02 漏用.*交件合格，选用仍错/)
        assert.match(text(all('.oe-found>div')[1]),/实际未选用.*两张卡片能开/)
      }
      if(label==='broad')assert.match(text(all('.oe-found>div')[3]),/实际选用.*旧页没动/)
    }
  }
}
const frozen=out('rows')
set('desc','fresh');assert.equal(out('rows'),frozen);assert.match(out('batch'),/新设置未跑/)
push('routing-undo');assert.equal(select('desc').value,'absent')
assert.equal(document.activeElement,select('desc'));assert.doesNotMatch(out('batch'),/新设置/)
push('routing-reset');assert.equal(button('routing-undo').disabled,true);alone()
for(const rule of ['short','long']){
  set('rule',rule)
  for(const [method,pass] of [['literal','10111'],['program',rule==='short'?'01011':'00011'],['open','01010'],['both',rule==='short'?'01010':'00010']]){
    set('method',method)
    const truth=rule==='short'?'01010':'00010'
    for(let i=0;i<5;i++){
      const row=button('event-'+i)
      assert.equal(text(row).includes('放过'),pass[i]==='1')
      assert.equal(text(row).includes('漏检'),pass[i]==='1'&&truth[i]==='0')
      assert.equal(text(row).includes('误拦'),pass[i]==='0'&&truth[i]==='1')
      push('event-'+i);assert.equal(document.activeElement,box('event'))
      const lines=[...box('event').querySelectorAll('details p > code:first-child')].map(c=>JSON.parse(text(c)))
      const turn=lines.pop()
      assert.equal(turn.type,'turn.completed')
      assert.equal(lines.length,i===3?2:1)
      const hit=lines.some(e=>e.type==='item.completed'&&e.item.type==='command_execution'&&e.item.status==='completed'&&e.item.exit_code===0&&e.item.command.includes('npm install'))
      assert.equal(out('event').includes('原脚本命中 true'),hit)
      if(i===2)assert.match(out('event'),/old-app/)
      if(i===3)assert.deepEqual(lines.map(e=>e.item.exit_code),[1,0])
    }
  }
}
push('exec-undo');assert(pressed('event-3'));assert.equal(document.activeElement,button('event-4'))
push('exec-reset');assert.equal(document.activeElement,select('rule'));assert(pressed('event-0'))
assert.match(out('board'),/漏检 3 份.*1 份误拦/)
assert(!visible('scored'))
let rounds=0
for(const access of ['write','read'])for(const act of ['patch','inspect']){
  const changed=access==='write'&&act==='patch'
  set('access',access);set('act',act)
  push('inspect');rounds++
  assert(visible('scored'))
  assert.equal(select('packet').value,'plain')
  assert.equal(document.activeElement,box('opinion'))
  assert.equal(box('versions').querySelectorAll('.oe-hole').length,changed?1:2)
  assert.match(out('opinion'),act==='inspect'?/没有尝试/:changed?/补入了/:/写入被拒/)
  const original=out('sheet')
  assert.equal(original.includes('项目要退回'),!changed)
  assert.equal(original.includes('副本已经改过'),changed)
  for(const [v,msg] of [['empty',/空数组.*格式能过.*缺 vite、tailwind、structure、style/],['repeat',/缺 structure.*重复了 tailwind/],['flip',changed?/总评和分项冲突.*四项都写着通过/:/总评和分项冲突.*结构一项却没过/],['range',/101.*Schema 就会拒收/],['plain',/格式和本地对照都通过/]]){
    set('packet',v);assert.match(out('sheet'),msg)
    assert(out('sheet').includes('原件始终缺 Card.tsx'))
    assert(out('versions').includes(`第 ${rounds} 次评后`))
  }
  assert.equal(out('sheet'),original)
}
assert.equal(box('older').querySelectorAll('li').length,3)
const review=out('versions')
set('access','write');assert.equal(out('versions'),review);assert.match(out('opinion'),/新设置未跑.*副本只读/)
push('review-undo');assert.equal(select('access').value,'read');assert.doesNotMatch(out('opinion'),/新设置/)
push('review-reset');assert(!visible('scored'));assert.equal(out('sheet'),'');assert.equal(document.activeElement,select('access'));alone()

const choice=['stop','let','wait']
const start=['stop','stop','let','wait']
const take=items=>items.forEach((x,i)=>{const id=`vote-${i}-${x}`;if(!pressed(id))push(id)})
const testEvidence=()=>{
  for(const view of ['count','record'])for(const source of ['concert','sealed']){
    set('observe',view);set('copies',source);push('submit')
    if(view==='count')assert.match(out('judgment'),/仅凭次数/)
    else if(source==='concert')assert.match(out('judgment'),/核时间/)
    else assert.match(out('judgment'),/第一轮意见有据|名单变了|没有改变/)
  }
}
let sets=0
function allVotes(expected,pass){
  for(let mask=0;mask<81;mask++){
    const votes=[0,1,2,3].map(i=>choice[Math.floor(mask/(3**i))%3])
    take(votes);push('submit')
    const bad=votes.findIndex((x,i)=>expected[i]!==x)
    if(bad<0)assert.match(out('judgment'),pass)
    else {
      assert.match(out('judgment'),new RegExp('再看'+'甲乙丙丁'[bad]+'版'))
      assert.doesNotMatch(out('judgment'),/第一轮意见有据|试排名单变了|意见仍成立/)
    }
    assert.equal(document.activeElement,box('judgment'))
    sets++
  }
}
push('submit');assert.match(out('judgment'),/甲版没有标意见/)
assert(!visible('next')&&!visible('amend'))
for(const [view,source] of [['record','concert'],['count','sealed'],['count','concert']]){
  set('observe',view);set('copies',source)
  for(const a of choice)for(const b of choice){
    take([a,b,'wait','wait']);push('submit')
    const r=out('judgment')
    assert.equal(r.includes('甲版首次交卷缺低声部'),source==='sealed')
    assert.equal(r.includes('乙版改旧谱时也选用'),view==='record')
    assert.equal(r.includes('退回有据'),source==='sealed'&&a==='stop'||view==='record'&&b==='stop')
    assert.equal(r.includes('你标了'),source==='sealed'&&a!=='stop'||view==='record'&&b!=='stop')
    assert.match(r,/输入保留，暂不判对错/)
    assert(!visible('next'))
  }
}
take(start);testEvidence();assert(visible('next'))
allVotes(start,/第一轮意见有据/)
take(start);push('submit');push('amend')
assert.equal(document.activeElement,select('revision'));assert(visible('amend')&&!visible('next'))
const signed=out('signed')
assert.match(signed,/沿用已核实的逐题记录与首次交卷/)
assert(select('observe').disabled&&select('copies').disabled)
push('choir-undo')
assert(!select('observe').disabled&&!select('copies').disabled)
push('amend')
push('submit');assert.match(out('judgment'),/先选一项/)
for(const [v,good] of [['late',start],['miss',['stop','stop','stop','wait']],['find',['stop','stop','let','let']],['remark',start]]){
  set('revision',v)
  assert.equal(out('judgment'),'')
  assert(start.every((x,i)=>pressed(`vote-${i}-${x}`)))
  assert.equal(out('signed'),signed)
  assert.equal(out('voice-2').includes('空白页'),v==='miss')
  assert.equal(out('voice-3').includes('遗失'),v!=='find')
  allVotes(good,v==='late'||v==='remark'?/名单没有改变/:/试排名单变了/)
  assert(select('observe').disabled&&select('copies').disabled)
  assert.equal(select('observe').value,'record')
  assert.equal(select('copies').value,'sealed')
  take(good);push('submit')
}
push('choir-undo');assert.equal(document.activeElement,button('submit'))
push('choir-reset');assert(!visible('amend')&&!visible('next'))
assert(!select('observe').disabled&&!select('copies').disabled)
assert.equal(document.activeElement,select('observe'));assert.equal(button('choir-undo').disabled,true)
assert.equal(out('signed'),'');assert.equal(out('judgment'),'')
assert.equal(all('.oe-voice button[aria-pressed="true"]').length,0)
alone();close()
console.log(`OAI-09 DOM ok · ${links} links · 6 path pairs · 16 CSV labels + 8 routing trials · 40 install readings · 20 reports · ${sets} choir decisions · focus, undo, reset`)
