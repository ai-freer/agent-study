'use strict'
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const {host,window,document,one,all,click,change,inspect,assert,close}=require('./harness.cjs')('1-7')
const raw=f=>fs.readFileSync(path.join(__dirname,'../..',f),'utf8')
const get=k=>one(`[name="r7-${k}"]`)
const btn=k=>one(`[data-r7="${k}"]`)
const clean=n=>n.textContent.replace(/\s+/g,' ').trim()
const out=k=>clean(one(`[data-r7-out="${k}"]`))
const open=k=>!one(`[data-r7-show="${k}"]`).hidden
const active=n=>n&&!n.closest('[hidden]')&&!n.disabled&&n.getAttribute('aria-disabled')!=='true'
const answer=k=>one(`[name=r7-late][value="${k}"]`)
function go(...ids){
  for (const k of ids){
    const b=btn(k)
    assert(active(b),'Inactive '+k)
    b.focus()
    click(b)
    assert(host.contains(document.activeElement)&&!document.activeElement.closest('[hidden]'),'Lost focus '+k)
  }
}
function set(k,value){
  const el=k==='late'?answer(value):get(k)
  assert(active(el),'Inactive '+k)
  el.focus()
  if(el.type==='checkbox'){if(el.checked!==Boolean(value))click(el);assert.equal(el.checked,value)}
  else if(el.type==='radio'){click(el);assert(el.checked)}
  else {change(el,value);assert.equal(el.value,value)}
  assert.equal(document.activeElement,el,'Field focus after '+k)
  assert.equal(el,k==='late'?answer(value):get(k),'Do not replace field '+k)
}
function checkSources(){
  const shared={}
  for(const link of all('a')){
    const [type,a,b,c]=link.hash.slice(1).split('/')
    const id=type==='learn'?a+'-'+b:a, key=type==='learn'?c:b
    if(!shared[id])vm.runInNewContext(raw('site/library/'+id+'.js'),{window:{STUDY:shared}})
    assert(shared[id].parts.some(p=>p.id===key||p.html.includes('id="'+key+'"')),link.hash)
  }
  const evidence=[
    ['raw/anthropic/24-components-of-agent-memory.md',['25 questions','13% to 48%','54% to 61%','53%','87%','73%','41 of 57','57 of 57','nine links to a missing page','three new pages, including an index']],
    ['raw/anthropic/04-contextual-retrieval.md',['200,000 tokens','5.7% → 1.9%','1 minus recall@20','$1.02','800 token chunks']],
    ['raw/google-cloud/goog-05-knowledge-catalog-self-learning.md',['2026-10-23','preview','85%','deletions','existing permissions','OKF']],
    ['raw/openai/oai-10-agent-improvement-loop.md',['Northstar Holdings,7.8','Northstar Holdings,4.6','Northstar Holdings,12.4','prohibited_claims','5 total, 5 passed','including trace review, eval refinement, pull request approval, merge, and deployment']]
  ]
  for(const [file,need] of evidence){const t=raw(file);for(const x of need)assert(t.includes(x),x)}
  const style=document.createElement('style')
  style.textContent=raw('site/features/1-7.css')
  document.head.append(style)
  assert(style.sheet.cssRules.length)
  assert.deepEqual(all('section').map(n=>n.id),Array.from(window.studyFeatures['1-7'].menu,row=>row[0]))
  assert.deepEqual(all('.r7-bar i').map(n=>n.style.width),['53%','13%','54%','48%','61%'])
  const contrast=Array.from(style.sheet.cssRules).find(r=>r.media?.mediaText.includes('forced-colors'))
  assert(contrast)
  assert.match(contrast.cssText,/GrayText/i)
  assert.match(contrast.cssText,/r7-bar i[^}]+2px solid CanvasText/i)
  assert.match(contrast.cssText,/r7-wiki[^}]+dashed/i)
  assert.match(contrast.cssText,/r7-pair[^}]+double/i)
  assert.doesNotMatch(raw('site/features/1-7.js'),/fetch\(|XMLHttpRequest|localStorage|postMessage|setInterval\(|setTimeout\(/)
  assert(all('button').every(x=>x.type==='button'))
  for(const attr of ['data-r7','data-r7-show','data-r7-out','data-r7-more']){
    const ids=all('['+attr+']').map(n=>n.getAttribute(attr))
    assert.equal(ids.length,new Set(ids).size,attr)
  }
}

function inspectRehearsals(){
  assert(!open('work'))
  assert(!active(btn('score-undo')))
  go('apply')
  assert.equal(document.activeElement,get('lead'))
  assert(!open('work'))
  set('lead','ji');go('apply');assert.equal(document.activeElement,get('group'))
  go('score-reset')
  const modes=['once','ji','all']
  let count=0
  for(const lead of modes)for(const group of modes){
    set('lead',lead);set('group',group)
    assert(!open('work'))
    go('apply')
    assert.equal(document.activeElement,one('[data-r7-land=now]'))
    assert(!active(btn('apply')))
    const originals=[out('ji'),out('tang')]
    go('judge')
    for (const id of ['ji','tang']){
      const advice=lead==='all'||(lead==='ji'&&id==='ji')
      const narrow=group==='all'||(group==='ji'&&id==='ji')
      const count=narrow?4:9
      const title=one(`[data-r7-out=${id}] .r7-ticket>strong`)
      const expected=advice?'建议用'+(narrow?'小厅':'大厅'):(narrow?'弦乐 4 人':'全团 9 人')
      assert.equal(title.textContent,expected)
      assert(one(`[data-r7-out=${id}] svg`).getAttribute('aria-label').includes(count+' 人'))
      assert.equal(all(`[data-r7-out=${id}] [stroke-dasharray]`).length,9-count)
      assert.equal(out(id).includes('漏了'),narrow)
      assert.equal(out(id).includes('只留了一期'),id==='ji'&&lead==='once')
      assert.equal(out(id).includes('她没提'),id==='tang'&&lead==='all')
    }
    go('receipt')
    assert(open('proof'))
    assert.match(out('fact'),/都没有发送/)
    go('register')
    assert(!active(btn('register')))
    assert.match(out('ji'),/新册已到/)
    const prev=out('tang')
    go('refresh-ji')
    assert.match(out('ji'),/大厅/)
    assert.match(out('ji'),/24 日现场册/)
    assert.equal(out('tang'),prev)
    go('refresh-tang','try')
    assert(!active(btn('try')))
    assert.match(out('tang'),/大厅/)
    assert.equal(out('ji').includes('漏人也选了大厅'),group!=='once')
    assert.equal(out('tang').includes('漏人也选了大厅'),group==='all')
    const trial=out('trials')
    go('single-ji','single-tang')
    assert.match(out('ji'),/低音提琴从侧门进/)
    assert.match(out('tang'),/中场留十分钟调音/)
    assert.match(out('today'),/人数和开头都已对上/)
    assert.equal(out('trials'),trial,'24th override must not rewrite trial on 31st')
    assert.equal(out('forecast').includes('仍会有人拿错单'),lead!=='ji'||group!=='once')
    assert.match(out('history'),/归档第 2 稿为弦乐 4 人/)
    go('score-undo')
    assert.match(out('tang'),/第 1 版底稿/)
    assert.match(out('ji'),/24 日单独修正/)
    go('score-reset')
    assert(!open('work')&&!active(btn('score-undo')))
    assert.equal(get('lead').value,'')
    assert.equal(document.activeElement,get('lead'))
    assert(originals.every(x=>x.includes('旧册')))
    count++
  }
  assert.equal(count,9)
  set('lead','all');set('group','all');go('apply','single-tang','try')
  assert.match(out('tang-info'),/仍按 17 日旧册/)
  assert.match(out('trials'),/唐澄.*4 人/)
  const before=[out('ji'),out('tang')]
  go('edit');assert.equal(document.activeElement,get('lead'))
  set('group','once');set('lead','ji')
  assert.match(out('change'),/待改/)
  assert.deepEqual([out('ji'),out('tang')],before)
  go('apply')
  assert.match(out('ji'),/第 1 版底稿，底稿已换版/)
  assert.match(out('tang'),/单独修正/)
  assert.match(out('trials'),/换版前/)
  assert.match(out('forecast'),/仍是上次/)
  const old=clean(one('.r7-opening'))
  go('register')
  assert.equal(out('tang-info'),'')
  assert.match(out('tang'),/新册已到，尚未重排/)
  go('refresh-ji','single-tang','judge','try')
  assert.match(out('forecast'),/31 日在新任务里/)
  assert.equal(all('.r7-trial').length,2)
  assert.match(clean(all('.r7-trial')[0]),/季宁.*建议在前.*9 人.*唐澄.*人数在前.*9 人/)
  assert.match(clean(all('.r7-trial')[1]),/季宁.*4 人.*唐澄.*4 人/)
  assert.equal(clean(one('.r7-opening')),old)
  go('retune');assert.equal(document.activeElement,get('lead'))
  set('group','ji');go('apply','try','score-undo')
  assert.equal(all('.r7-trial').length,2)
  assert.match(out('version'),/第 3 版/)
  assert.match(out('forecast'),/换版/)
  go('score-undo')
  assert.match(out('version'),/第 2 版/)
  assert.match(out('forecast'),/31 日在新任务里/)
  click('[data-r7-more="archive"] summary')
  assert.match(out('history'),/已由第 2 版替代/)
  inspect();go('score-reset')
  assert(!one('[data-r7-more="archive"]').open)
  assert(!open('proof'))
  assert.equal(out('history'),'')
  assert.equal(out('forecast'),'')
  assert.equal(out('trials'),'')
}
function inspectGuests(){
  assert(!active(btn('withdraw')))
  go('audit');assert.match(out('guest-info'),/还没有试算/)
  go('run');assert.match(out('guest-info'),/先说清/)
  for (const who of ['lunch','parts','both'])for (const merge of ['name','id']){
    set('owner',who);set('keyBy',merge)
    for(const list of ['plain','repeat','twin']){
      set('list',list);go('run')
      const small=list==='repeat'||list==='twin'&&merge==='name'
      const rows=all('[data-r7-out="result"] .r7-counts:first-child>div')
      assert.equal(rows.length,2)
      const expected=[small&&who!=='parts'?3:4,small&&who!=='lunch'?3:4]
      for(const [i,row] of rows.entries()){
        assert.equal(row.querySelectorAll('i').length,expected[i])
        assert(clean(row).includes(expected[i]+' / '+(!i&&list==='repeat'?3:4)))
      }
      go('audit')
      const approved=who==='lunch'&&merge==='id'&&list==='twin'
      assert.equal(active(btn('withdraw')),approved)
      if(list==='plain'&&who==='lunch')assert.match(out('guest-info'),/确实有人兼奏/)
      if(list==='repeat'&&who==='lunch')assert.match(out('guest-info'),/同名/)
      if(list==='twin'&&merge==='name'&&who==='lunch')assert.match(out('guest-info'),/漏了 E/)
      if(who!=='lunch')assert.match(out('guest-info'),/不能用餐务/)
      assert.match(out('guest-state'),/印谱按曲目和团员开 4 份/)
    }
    if(active(btn('withdraw'))){
      assert(get('owner').disabled&&get('keyBy').disabled)
      assert(!active(btn('run')))
      set('list','repeat')
      assert.match(out('guest-state'),/餐务按团员号开 3 份/)
      go('withdraw')
      assert.match(out('guest-state'),/旧办法/)
      assert.match(out('guest-history'),/通过.*撤回/)
      go('guests-undo')
      assert(active(btn('withdraw')))
    }else{
      set('keyBy',merge==='id'?'name':'id')
      assert.equal(out('result'),'')
      assert.match(out('guest-info'),/旧试算/)
    }
    go('guests-reset')
    assert(!active(btn('guests-undo')))
    assert.equal(document.activeElement,get('list'))
  }
  set('list','twin');set('owner','lunch');set('keyBy','id');go('run','audit')
  assert(!active(btn('withdraw')))
  set('list','repeat');go('run','audit')
  assert(active(btn('withdraw')))
  go('guests-reset')
  inspect()
}

function inspectFerry(){
  const proof=['archive','temporary','habit','base']
  assert(!open('late'))
  go('verify')
  assert.match(out('first-result'),/还没有决定/)
  assert.match(out('first-result'),/还没附材料/)
  assert.doesNotMatch(out('first-result'),/28 日|货班没有改泊|临时安排内/)
  assert(!open('late'))
  set('base',true);go('verify')
  assert.doesNotMatch(out('first-result'),/28 日|货班没有改泊/)
  set('until','today');go('verify')
  assert.doesNotMatch(out('first-result'),/28 日|货班没有改泊/)
  for(const el of proof)set(el,true)
  set('until','today');set('tomorrow','south');set('freight','south')
  go('verify');assert.match(out('first-result'),/G25.*带团人/)
  let firstPass=0
  for(let n=0;n<16;n++){
    proof.forEach((k,i)=>set(k,Boolean(n&(1<<i))))
    go('verify')
    assert.equal(open('late'),n===10)
    firstPass+=Number(open('late'))
  }
  assert.equal(firstPass,1)
  set('archive',false);set('habit',false)
  for(const when of ['fixed','forever','today','next'])for(let mask=0;mask<8;mask++){
    set('until',when)
    for(const [i,k] of ['morning','tomorrow','freight'].entries())set(k,mask&(1<<i)?'south':'north')
    if(!open('late'))go('verify')
    assert.equal(open('late'),when==='today'&&mask===6)
  }
  set('morning','north');set('until','today');go('verify')
  assert.equal(document.activeElement,one('[data-r7-land=flip]'))
  assert.equal(out('last-result'),'')
  go('seal');assert.match(out('last-result'),/还缺/)
  let wins=0
  for(const n of ['same','voice','new'])for(const k of ['none','once','wide','extend'])for(const berth of ['north','south']){
    set('late',n);set('move',k);set('follow',berth);go('seal')
    const ok=n==='new'&&k==='extend'&&berth==='south'
    assert.equal(out('last-result').includes('新令只多管一天'),ok)
    wins+=Number(ok)
    if(n==='same')assert.match(out('last-result'),/补送不改变期限/)
    if(n==='voice')assert.match(out('last-result'),/排班不能决定/)
    if(n!=='new'){
      const feedback=out('last-result')
      assert.equal(feedback.includes('沿用原先的安排有据'),k==='none')
      assert.equal(feedback.includes('29 日继续走南码头有据'),berth==='south')
      assert.equal(feedback.includes('新单也不一致'),(k==='wide')!==(berth==='north'))
      assert.equal(feedback.includes('没有授予'),k==='wide')
    }
    if(n==='new'&&k==='once')assert.match(out('last-result'),/补单/)
    if(n==='new'&&berth==='north')assert.match(out('last-result'),/29 日已过期/)
  }
  assert.equal(wins,1)
  const snapshot=out('last-result')
  set('archive',true)
  assert(!open('late'))
  assert.equal(out('first-result'),'')
  assert.equal(out('last-result'),'')
  go('ferry-undo')
  assert(open('late')&&answer('new').checked)
  assert.equal(out('last-result'),snapshot)
  const area=host.parentNode
  const htmlBefore=host.outerHTML
  area.removeChild(host);area.append(host)
  assert.equal(host.outerHTML,htmlBefore)
  assert.equal(get('follow').value,'south')
  assert(answer('new').checked)
  go('ferry-reset')
  assert.equal(document.activeElement,get('archive'))
  assert(!open('late')&&!active(btn('ferry-undo')))
  assert(!all('input:checked').length)
  assert.equal(out('first-result'),'')
  inspect()
}
checkSources()
inspectRehearsals()
inspectGuests()
inspectFerry()
close()
console.log('1-7 · 9 memory scopes, supersession and archived slips, 18 roster replays, 16 evidence sets, 32 ferry schedules, 24 changes of mind, DOM state, focus and anchors OK')
