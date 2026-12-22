'use strict'
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const {one,all,host,document,window,click,change,assert,inspect,close}=require('./harness.cjs')('0-3')
const root=f=>fs.readFileSync(path.resolve(__dirname,'../..',f),'utf8')
const el=id=>one('[data-qh-field="'+id+'"]')
const action=id=>one('[data-qh="'+id+'"]')
const out=id=>one('[data-qh-out="'+id+'"]').textContent.replace(/\s+/g,' ')
const note=id=>one('[data-qh-status="'+id+'"]').textContent
const visible=n=>n&&!n.closest('[hidden],details:not([open])')&&!n.disabled&&n.getAttribute('aria-disabled')!=='true'
function go(...ids){
  for(const id of ids){
    const b=action(id)
    assert(visible(b),'Expected visible action '+id)
    b.focus();click(b)
  }
}
function set(id,value){
  const n=el(id)
  assert(visible(n),'Expected visible field '+id)
  n.focus()
  if(n.type==='radio'||n.type==='checkbox'){
    if(n.checked!==Boolean(value))click(n)
    assert.equal(n.checked,Boolean(value))
  }else{
    change(n,value);assert.equal(n.value,String(value))
  }
  assert.equal(el(id),n,'Preserve '+id)
  assert.equal(document.activeElement,n,'Focus '+id)
}
const open=id=>{const d=one('[data-qh-fold="'+id+'"]');if(!d.open)click(d.querySelector('summary'))}
function checkSources(){
  const data={}
  for(const a of all('a')){
    const [type,first,second,third]=a.hash.slice(1).split('/')
    const learn=type==='learn'
    assert(learn||type==='source',a.hash)
    const id=learn?first+'-'+second:first,key=learn?third:second
    if(id==='0-3'&&one('#'+key))continue
    if(!data[id])vm.runInNewContext(root('site/library/'+id+'.js'),{window:{STUDY:data}})
    assert(data[id].parts.some(p=>p.id===key||p.html.includes('id="'+key+'"')),a.hash)
  }
  const evidence=[
    ['raw/anthropic/04-contextual-retrieval.md',['1 minus recall@20','5.7% → 1.9%','50-100 tokens','top 150']],
    ['raw/anthropic/24-components-of-agent-memory.md',['nine files in two folders, plus','54% to 61%','nine links to a missing page','41 of 57']],
    ['raw/anthropic/21-unhobbling-agent-harnesses.md',['44 tickets','~23%']],
    ['raw/google-cloud/goog-04-near-100-accurate-data-context.md',['Westwod','school_score','QueryData']],
    ['raw/google-cloud/goog-05-knowledge-catalog-self-learning.md',['EMEA','85%','existing permissions']]
  ]
  for(const [file,claims] of evidence){const raw=root(file);for(const claim of claims)assert(raw.includes(claim),claim)}
  assert.doesNotMatch(root('site/features/0-3.js'),/fetch\(|XMLHttpRequest|\.localStorage|setTimeout\(|setInterval\(/)
  assert.deepEqual(all('section').map(e=>e.id),Array.from(window.studyFeatures['0-3'].menu,m=>m[0]))
  for(const attr of ['data-qh','data-qh-field','data-qh-status','data-qh-out']){
    const values=all('['+attr+']').map(e=>e.getAttribute(attr))
    assert.equal(values.length,new Set(values).size,attr)
  }
  assert(all('button').every(n=>n.type==='button'))
  assert(all('input,select').every(n=>n.labels.length))
  assert(!visible(action('undo-top')))
  click(action('undo-top'))
  assert.equal(note('top'),'')
}
function checkPage(){
  assert.match(out('hit0'),/乙页 · 3 分/)
  assert.match(out('hit1'),/甲页 · 2 分/)
  assert.match(out('miss'),/丙页.*同分/)
  go('adopt')
  assert.match(note('pages'),/剪句/)
  assert(!visible(action('undo-pages')))
  go('pin0','verify','adopt')
  assert.match(out('quote'),/财务册 F3/)
  assert.match(note('pages'),/没.*覆盖四月/)
  go('submit')
  assert.match(out('saved'),/F3 到三月底/)
  set('head',true)
  assert.match(out('hit0'),/丙页 · 4 分/)
  assert.match(out('miss'),/乙页/)
  assert.match(out('quote'),/F3/)
  go('pin0','submit')
  assert.match(out('saved'),/只有剪句/)
  set('wide',false)
  assert.match(out('miss'),/丙页/)
  assert.match(out('quote'),/丙页/)
  go('verify','adopt')
  assert.equal(el('cut-top').value,'both')
  assert.match(out('quote'),/F4/)
  set('wide',true);set('head',false)
  assert.match(out('trail'),/财务册 F4/)
  open('lookup')
  go('direct','adopt','submit')
  assert.match(out('saved'),/销售简报 S4/)
  set('file','c');go('direct','adopt')
  assert.match(out('quote'),/4 月及以后/)
  go('reset-pages')
  assert(!one('[data-qh-fold="lookup"]').open)
  assert(!visible(action('undo-draft')))
  change(el('entity-top'),'impossible')
  assert.equal(el('entity-top').value,'area')
  inspect()
}
function checkAccounting(){
  // Independent hand-computed amounts. Each entry gives the three scopes
  // for "deduct both" and for "only refund", first before and then after H12.
  const expected=[
    {shop:[[84,96,92],[88,100,97]],area:[[84,84,84],[89,89,89]]},
    {shop:[[80,92,88],[88,100,97]],area:[[84,84,84],[89,89,89]]}
  ]
  const amount=()=>Number(one('.qh-pick strong').textContent.match(/＝ (\d+)/)[1])
  const scopes=['posted','all','any'],cuts=['both','refund']
  for(const [epoch,groups] of expected.entries()){
    if(epoch){go('next-top');assert.match(out('board'),/已失效/);go('read-draft')}
    for(const [kind,totals] of Object.entries(groups)){
      set('entity-draft',kind)
      for(const [i,cut] of cuts.entries()){
        set('cut-top',cut)
        for(const [j,scope] of scopes.entries()){
          set('scope-draft',scope)
          assert.equal(el('scope-top').value,scope)
          assert.equal(el('cut-draft').value,cut)
          assert.equal(el('entity-top').value,kind)
          assert.equal(amount(),totals[i][j],[epoch,kind,cut,scope].join('/'))
          assert(out('preview').includes('＝ '+amount()+' 万元'))
          const cells=all('.qh-cell.qh-in')
          assert.equal(cells.length,2)
          assert.equal(cells.reduce((v,n)=>v+Number(n.querySelector('strong').textContent),0),amount())
          assert(cells[0].textContent.includes('H11'))
          assert(cells[1].textContent.includes(kind==='shop'?'H12':'H13'))
        }
      }
    }
  }
  go('reset-top')
  assert.equal(document.activeElement,el('entity-top'))
  assert.match(out('board'),/去重后是 114 万/)
  assert.match(out('preview'),/H11、H13/)
  set('entity-top','shop')
  assert.match(out('preview'),/H11、H12/)
  assert.match(note('top'),/合计不变/)
  go('undo-notes')
  assert.match(out('preview'),/H11、H13/)
  assert(!visible(action('undo-top')))
  inspect()
}
function checkMemory(){
  for(const keep of ['once','replace','omit'])for(const ex of ['all','local','omit']){
    set('change',keep);set('except',ex)
    const [main,visit]=all('.qh-replay>div').map(x=>x.textContent)
    const shop=keep==='replace'&&ex!=='all'
    assert(main.includes(shop?'QH-17':'R-17'))
    assert(visit.includes(ex==='omit'?'未定':'销售简报'))
    go('compare')
    if(ex==='all'){
      assert.match(note('notes'),/^现在两场会都读到 5 月 6 日.*只安排了选址会/)
      assert.match(note('notes'),keep==='replace'?/读回 4 月 18 日/:/限.*后，经营会才会退回.*4 月 2 日/)
    }else assert.match(note('notes'),shop?/^经营会读到 4 月 18 日/:/^经营会读到已过期的 4 月 2 日/)
    if(ex==='omit')assert.match(note('notes'),/再问一次/)
    go('cite')
    assert.equal(el('entity-top').value,shop?'shop':'area')
    assert.match(out('trail'),shop?/4 月 18 日/:ex==='all'?/5 月 6 日/:/4 月 2 日/)
    go('submit')
    if(!shop)assert.match(out('saved'),ex==='all'?/选址会安排/:/已经截止/)
  }
  go('reset-top')
  set('change','replace');set('except','local');go('cite')
  set('except','all')
  assert.match(out('trail'),/未引用留言/)
  assert.match(note('notes'),/撤下/)
  assert.match(out('preview'),/QH-17/)
  go('undo-draft')
  assert.match(out('trail'),/4 月 18 日/)
  go('reset-top');inspect()
}
function checkDelivery(){
  open('lookup');set('file','c');go('direct')
  set('change','replace');set('except','local');go('cite')
  set('entity-top','area')
  go('submit')
  assert.match(out('saved'),/同额也不能交换/)
  assert.match(out('preview'),/84 万/)
  set('entity-draft','shop')
  for(const [id,val,expected] of [
    ['scope-top','all',/H14/],['scope-top','any',/H15/],['cut-top','refund',/还要扣返还/],
    ['copy','detail',/不能把原单/],['to','team',/没有扩大收件/]
  ]){
    const prior=el(id).value
    set(id,val);go('submit')
    assert.match(out('saved'),expected)
    assert(!one('.qh-saved'))
    set(id,prior)
  }
  go('submit','submit')
  assert.equal(all('.qh-saved').length,1)
  assert.match(note('draft'),/未重复/)
  assert.match(out('preview'),/已按委托核对/)
  const first=one('.qh-saved p').textContent
  assert.match(first,/QH-17.*84 万.*财务册 F4.*V1/)
  assert.doesNotMatch(first,/H1[1-5]/)
  go('next-draft','submit')
  assert.match(out('saved'),/先取 V2/)
  assert.equal(one('.qh-saved p').textContent,first)
  go('read-top','submit')
  assert.equal(all('.qh-saved').length,2)
  const second=one('.qh-saved p').textContent
  assert.match(second,/80 万.*V2/)
  assert.equal(all('.qh-saved p')[1].textContent,first)
  assert.match(out('detail'),/H12.*返 6/)
  assert.match(out('board'),/青禾片区不变/)
  open('raw')
  go('next-top','read-top')
  assert.match(note('top'),/被拒/)
  go('submit')
  assert.match(out('saved'),/只剩制度/)
  assert.match(out('quote'),/财务册 F4/)
  set('scope-top','all');go('submit')
  for(const name of ['preview','saved','board','detail','clock-top','clock-draft','trail']){
    assert.doesNotMatch(out(name),/H1[1-5]|84 万|80 万/,name)
  }
  go('undo-top','undo-top','undo-top','undo-top')
  assert.match(out('preview'),/80 万/)
  go('next-top','next-draft','submit')
  assert.match(out('saved'),/没有实际重读/)
  assert(!visible(action('next-top')))
  click(action('next-top'))
  assert.match(out('clock-top'),/09:20/)
  go('read-draft','submit')
  assert.equal(all('.qh-saved').length,3)
  assert.equal(one('.qh-saved p').textContent,second)
  const old=outputSnapshot()
  host.remove()
  document.querySelector('article').append(host)
  assert.equal(outputSnapshot(),old)
  go('reset-notes')
  assert(!one('.qh-saved'))
  assert(!one('[data-qh-fold="raw"]').open)
  assert.match(out('clock-draft'),/09:05/)
  assert(!visible(action('undo-notes')))
  inspect()
}
const outputSnapshot=()=>[out('board'),out('saved'),out('quote'),out('replay')].join('/')
function checkPlot(){
  const read=()=>all('.qh-bar b').map(e=>Number(e.textContent.replace('%','')))
  const base=[5.7,4.96,3.48,3.72,2.9,1.92]
  assert.deepEqual(read(),base)
  set('test','context');set('mix','arxiv')
  assert.deepEqual(read(),[2.7,2.3,1,2,1.5,1])
  assert.match(out('plot'),/两者相同/)
  set('mix','custom');set('test','bm')
  for(const w of [0,10,50,90,91,95,100]){
    set('weight',w)
    const [a,b]=read()
    assert.equal(a,Number((7.4-w*.005).toFixed(3)))
    assert.equal(b,Number((6.4+w*.006).toFixed(3)))
    assert.match(out('plot'),w>90?/多漏/:/少漏/)
    assert.equal(all('.qh-bar i').length,6)
    assert.equal(all('.qh-bar.qh-base').length,1)
  }
  set('test','all');set('mix','equal')
  assert.match(out('plot'),/66.3%/)
  open('numbers')
  assert.equal(all('.qh-digits').length,5)
  go('unmix')
  assert(!visible(el('weight')))
  assert.deepEqual(read(),base)
  assert.equal(el('test').value,'bm')
  inspect()
}
function checkShow(){
  go('judge')
  assert.match(note('show'),/先标一张/)
  assert(!visible(action('stepback')))
  for(const ticket of ['west','old','queue']){
    set('ref-'+ticket,true)
    for(const option of ['yes','copy','ask']){
      set('decide',option);go('judge')
      if(ticket==='queue'&&option==='ask')continue
      assert(!visible(el('hall')))
      assert.match(note('show'),ticket==='west'?/西厅/:ticket==='old'?/旧字幕/:option==='yes'?/传输站/:/重复送片/)
    }
  }
  assert.equal(document.activeElement,el('hall'))
  go('stepback')
  assert(visible(el('decide')))
  assert(el('ref-queue').checked)
  go('judge')
  let n=0
  for(const hall of ['west','east'])for(const rev of ['v3','v4'])for(const proof of ['queue','other','match'])for(const action of ['copy','ask','yes']){
    set('hall',hall);set('rev',rev);set('proof',proof);set('after',action);go('judge')
    n++
    assert.equal(visible(el('last')),hall==='east'&&rev==='v4'&&proof==='match'&&action==='yes')
  }
  assert.equal(n,36)
  assert.equal(document.activeElement,el('last'))
  let m=0
  for(const reason of ['west','late','reset'])for(const act of ['yes','copy','ask']){
    set('reason',reason);set('last',act);go('judge')
    m++
    assert.equal(visible(action('judge')),!(reason==='reset'&&act==='ask'))
    if(reason==='late')assert.match(note('show'),/18:03/)
  }
  assert.equal(m,9)
  assert.match(out('journey'),/迟到的是旧回单/)
  set('last','yes')
  assert.doesNotMatch(out('journey'),/迟到/)
  assert(visible(action('judge')))
  go('stepback')
  assert(!visible(action('judge')))
  assert.match(out('journey'),/迟到/)
  go('reset-draft')
  assert(!visible(action('judge')))
  go('restart')
  assert.equal(document.activeElement,el('ref-old'))
  assert(!one('input[type=radio]:checked'))
  assert.equal(el('decide').value,'')
  assert.equal(out('journey'),'')
  assert(!visible(action('stepback')))
  inspect()
}
checkSources()
checkPage()
checkAccounting()
checkMemory()
checkDelivery()
checkPlot()
checkShow()
close()
console.log('0-3 · 24 account combinations, 9 note scopes, 3 stored drafts, expiry, six retrieval series, 54 booth decisions, focus, reversals, local citations OK')
