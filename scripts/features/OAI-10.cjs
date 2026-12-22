'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {host,document,one,all,click,change,assert,inspect,close}=require('./harness.cjs')('OAI-10')
const get=k=>{
  const el=document.getElementById('ij-'+k)
  assert(el,k+' missing')
  return el
}
const text=k=>get(k).textContent.replace(/\s+/g,' ').trim()
const has=(k,s)=>assert(text(k).includes(s),k+' missing '+s+': '+text(k).slice(0,280))
const act=(k,v)=>{
  const el=get(k)
  assert(!el.closest('[hidden]')&&!el.disabled,'not available: '+k)
  if(v===undefined){click(el);return}
  assert([...el.options].some(o=>o.value===v),'unknown value '+v)
  if(el.value===v)return
  el.focus()
  change(el,v)
  assert.equal(get(k),el,'native select got replaced: '+k)
  assert.equal(document.activeElement,el,'lost focus: '+k)
  assert.equal(el.value,v,k)
}
const pressed=k=>get(k).getAttribute('aria-pressed')==='true'
const count=(k,pattern)=>(text(k).match(pattern)||[]).length
const library=id=>{
  const src=fs.readFileSync(path.join(__dirname,'../../site/library',id+'.js'),'utf8')
  return JSON.parse(src.slice(src.indexOf('=')+1).trim().replace(/;$/,'')).parts
}
for(const link of all('a')){
  const [kind,...p]=link.hash.slice(1).split('/')
  const anchor=p.pop(),slug=p.join('-')
  assert(['source','learn'].includes(kind))
  if(slug==='OAI-10'&&one('#'+anchor))continue
  assert(library(slug).some(x=>x.id===anchor||x.html.includes('id="'+anchor+'"')),link.hash)
}
const raw=fs.readFileSync(path.join(__dirname,'../../raw/openai/oai-10-agent-improvement-loop.md'),'utf8').split('\n')
for(const [n,part] of [[240,'$2.9M'],[241,'11 months'],[320,'36.9'],[349,'Holdings,7.8'],[350,'Holdings,4.6'],
 [808,'if rows and not'],[1521,'[0, 1, 2, 4, 6]'],[1829,'rising burn'],[2028,'material/rising'],
 [2080,'trace["answer"]'],[2107,'0.8'],[2263,"'passed': 5"],[2630,'codex_handoff.md'],[2684,'7m 15s']]){
  assert(raw[n-1].includes(part),'source line changed '+n)
}
const sum=all('.ij-elapsed b').reduce((n,b)=>{const nums=b.textContent.match(/\d+/g).map(Number);return n+nums.pop()+60*(nums[0]||0)},0)
assert.equal(sum,988)
assert.equal(all('.ij-archive li').length,5)
const frozen=one('.ij-archive').innerHTML
assert.equal(text('read-trend'),'')
assert.equal(all('.ij-unknown').length,3)
assert.doesNotMatch(one('#ij-gallery').textContent,/先定位第二稿|写明了再查两次/)
for(const [period,keeper] of [['given','甲'],['north','乙'],['south','丙']]){
  act('period',period)
  assert.equal(text('read-trend'),'')
  for(const method of ['up','skip','match']){
    act('rule-'+method)
    assert(pressed('rule-'+method))
    if(method==='skip'){
      assert.equal(text('read-trend').includes('凭空编造趋势'),period==='given')
      assert.equal(text('read-trend').includes('趋势说反'),period!=='given')
    }
    const rows=all('.ij-drafts>div')
    assert.equal(rows.length,4)
    for(const row of rows){
      const tag=row.firstElementChild.textContent,valid=tag===keeper
      const kept=method==='up'?tag==='乙':method==='match'?valid:tag!=='丁'
      assert.equal(row.lastElementChild.textContent,valid?(kept?'通过':'误退'):(kept?'误放':'退回'))
    }
    assert.equal(count('read-trend',/误放|误退/g),method==='match'||(method==='up'&&keeper==='乙')?0:2)
  }
  inspect()
}
act('trend-back')
assert(pressed('rule-skip'))
assert.equal(document.activeElement,get('rule-match'))
act('trend-reset')
assert.equal(text('read-trend'),'')
assert.equal(text('bound'),'')
assert.equal(document.activeElement,get('period'))
assert(get('trend-back').disabled)
for(const [order,ids] of [['file',[0,1]],['amount',[0,2]]]){
  act('order',order)
  for(const [basis,n] of [['finance',369],['board',430],['plan',408]]){
    act('den',basis)
    for(const how of ['first','parent','largest']){
      act('pick-'+how)
      const rows=all('.ij-account[data-in="true"]')
      assert.equal(rows.length,2)
      const grouped=how==='parent'||(how==='first'&&ids[1]===1)
      const total=grouped?124:147
      has('sum',(100*total/n).toFixed(2)+'%')
      has('sum','合计 '+(total/10).toFixed(1))
      assert.equal(rows.some(row=>row.textContent.includes('Helio')),!grouped)
      if(basis!=='finance')has('sum','不能用这个比值')
      else assert(!text('sum').includes('不能用这个比值'))
    }
  }
}
act('book-back');assert(pressed('pick-parent'))
act('book-reset');assert.equal(text('sum'),'');assert.equal(text('line-old'),'')
const ids=all('.ij-ids tbody tr')
assert.equal(ids.length,4)
assert.equal(all('.ij-ids th[scope="row"]').length,4)
assert(!one('#ij-provider select, #ij-provider button'))
for(const [i,outcome] of [/trace-04.*查不到/,/SDK ID.*查不到/,/第 3 次.*题目错位.*33.6%/,/第 4 次.*题目都对.*两种审查状态/].entries()){
  assert.match(ids[i].textContent,outcome)
}
act('rerate');has('draft','先在上方');assert.equal(document.activeElement,get('both'))
assert.equal(text('run')+text('rescore'),'')
act('stop');has('run','留样 1');has('run','都放行');has('run','与你的预判不同')
act('package')
assert(get('package').parentNode.open)
act('rerate');has('rescore','收到的副本通过');has('rescore','相反');has('rescore','没有一行')
act('rowRule','strict');has('revise','尚未重判');has('rescore','副本通过')
act('rerate');has('rescore','副本退回');has('rescore','同一留样上次通过')
act('textRule','report');act('rerate');has('rescore','论断 退回');has('rescore','文件 退回')
act('edit');assert.equal(document.activeElement,get('answer'))
const saved=text('rescore')
act('memo','clear');act('csv','row');has('draft','尚未重做');has('scope','都已完成')
assert(get('package').parentNode.open)
has('rerate','留样 1')
act('rerate');assert.equal(text('rescore'),saved)
has('revise','只重判了留样 1');has('revise','新候选还没有副本')
assert.equal(document.activeElement,get('revise').querySelector('strong'))
act('rowRule','when');has('revise','尚未重判')
act('rerate');has('revise','只重判了留样 1');has('rescore','0 行数据')
has('rescore','论断 退回');has('rescore','文件 通过')
act('sample-back');act('sample-back');assert.equal(text('rescore'),saved);has('revise','只重判了留样 1')
act('edit');assert.equal(document.activeElement,get('both'))

act('both');has('run','留样 2');has('prev-file','上份留样 1')
assert.equal(text('revise'),'');has('rerate','留样 2')
assert.equal(text('rescore'),'')
act('rerate');has('rescore','副本通过')
act('sample-back');assert.equal(text('rescore'),'')
act('sample-back');has('run','留样 1');assert.equal(text('rescore'),saved)
assert.equal(document.activeElement,get('both'))
act('sample-reset');assert.equal(text('prev-file'),'');assert.equal(text('run'),'')
assert.equal(document.activeElement,get('answer'))
inspect()

// Check independent outcomes at generation and at receipt. A missing copy may
// alter the latter, never the former. An unrelated existing source is distinct
// from a nonexistent path; zero bytes and a nonempty header differ.
let made=0,checked=0
for(const answer of ['clear','full'])for(const memo of ['clear','full'])for(const cite of ['real','irrelevant','absent']){
  act('answer',answer);act('memo',memo);act('cite',cite)
  for(const csv of ['row','header','fields','odd','empty','stale'])for(const copy of ['all','memo','lose']){
    act('csv',csv);act('copy',copy)
    const stored=cite!=='absent'&&!['fields','empty'].includes(csv)
    act(made%2?'both':'stop')
    made++
    has('run','留样 '+made+' ·')
    has('run',stored?'两支原工具都放行':'至少一支退回')
    has('run',stored===!!((made-1)%2)?'预判相符':'与你的预判不同')
    has('run','取回 '+(copy==='all'?6:5)+' / 6')
    if(csv==='odd')has('run','跳过列名检查')
    if(csv==='empty')has('run','证据表是零字节文件')
    if(csv==='fields')has('run','证据表缺必要列名')
    for(const textRule of ['outline','report'])for(const rowRule of ['when','header','strict']){
      act('textRule',textRule);act('rowRule',rowRule);act('rerate')
      const factual=answer==='clear'&&memo==='clear'&&cite==='real'
      const correctForm=csv==='row'||(rowRule!=='strict'&&(csv==='header'||csv==='stale'))||(rowRule==='when'&&csv==='odd')
      const received=copy==='all'&&correctForm&&cite!=='absent'&&(textRule==='outline'||factual)
      has('rescore',received?'收到的副本通过。':'收到的副本退回。')
      if(copy==='lose'){
        has('rescore','缺少证据表')
        assert(!text('rescore').includes('数据，跳过列名检查'))
        assert(!text('rescore').includes('缺必要列名'))
      }
      if(copy==='memo')has('rescore','缺少备忘录')
      if(copy!=='lose'&&csv==='stale'&&rowRule==='strict'){
        has('rescore','C4 行与引文清单不对应')
        assert.equal(text('rescore').includes('与备忘录不符'),copy==='all')
      }
      if(copy==='memo'&&memo==='full'&&textRule==='report')has('rescore','引文清单的 C4')
      if(cite==='irrelevant')has('rescore','组织架构表')
      if(cite==='absent')has('rescore','路径不存在')
      if(copy==='all'&&answer!==memo)has('rescore','相反')
      if(textRule==='report'&&rowRule==='strict'){
        assert(!text('rescore').includes('没有报出的事'))
        if(received)assert.equal(csv,'row')
      }
      checked++
    }
  }
}
assert.equal(made,216);assert.equal(checked,1296);assert.equal(one('.ij-archive').innerHTML,frozen)
act('sample-reset');inspect()

const evidence=['earlier','repeat','transit','rule']
const add=k=>act('ask-'+k)
const cite=mask=>evidence.forEach((k,i)=>{if(!!(mask&(1<<i))!==pressed('ask-'+k))add(k)})
const checkProof=mask=>evidence.forEach((k,i)=>assert.equal(!!text('proof-'+k),!!(mask&(1<<i))))
const dispatch=(mask,cause)=>{cite(mask);act('cause',cause);act('audit')}
assert(get('second').hidden);assert.equal(text('judgement'),'')
act('audit');has('judgement','还没附上记录')
cite(1);act('audit');has('judgement','还没选先修哪里')
assert.doesNotMatch(text('gallery'),/五题|旧回答|回放分/)
const unresolved=new Map()
const checkMissing=mask=>{
  const msg=text('judgement')
  assert.doesNotMatch(msg,/位置可以保留|位置还要复核|改判成立|定稿已保留|能保住它吗|记录可以保留/)
  if(!mask)has('judgement','还没附上记录')
  else {
    has('judgement','材料还不足')
    if(!(mask&4))has('judgement','对照送印前的同一行')
    else if(!(mask&8))has('judgement','什么约定')
    else has('judgement','另一趟独立写稿')
  }
  // Identical visible records must yield identical hints across guesses
  // and across corrections whose contents have not yet been looked up.
  const observed=evidence.map(k=>text('proof-'+k)).join('|')
  if(unresolved.has(observed))assert.equal(msg,unresolved.get(observed))
  else unresolved.set(observed,msg)
}
let opinions=0
for(const [revision,minimum,right] of [['',14,'execution'],['score',14,'execution'],['draft',4,'export'],['spec',12,'contract']]){
  if(revision){
    act('change',revision);assert(!get('desk').hidden);assert.equal(text('judgement'),'')
    assert.equal(get('cause').value,'');checkProof(0);has('start','第一轮已核对')
  }
  // No attempt has revealed this round's second draft yet.
  for(const cause of ['contract','export','execution']){
    dispatch(1,cause);checkMissing(1);checkProof(1)
    has('proof-earlier',revision==='score'?'一张退回':'署名全部合规')
    dispatch(2,cause);checkMissing(2);checkProof(2)
  }
  // The first draft must never tell us what was in the second. A correction
  // describes which document is replaced without printing its contents.
  cite(2)
  assert.equal(text('proof-repeat'),'第一次送印前的署名为“传 林岑”。')
  assert.equal(text('proof-transit'),'')
  assert(!text('case').includes('传 林岑'))
  cite(4)
  assert.equal(text('proof-transit'),revision==='draft'?'第二次送印前的署名为“传 林岑”。':'第二次送印前的署名为“林岑”。')
  assert.equal(text('proof-repeat'),'')
  for(let mask=0;mask<16;mask++)for(const cause of ['contract','export','execution']){
    dispatch(mask,cause)
    const good=mask===minimum&&cause===right
    if(good&&!revision){
      assert(get('desk').hidden);assert(!get('second').hidden);has('start','第一轮已核对')
      act('gallery-back');assert.equal(document.activeElement,get('audit'));assert(get('second').hidden)
    }else if(good)has('judgement',revision==='score'?'位置没换':'改判成立')
    else if((mask&minimum)!==minimum)checkMissing(mask)
    else{
      has('judgement',cause===right?'位置可以保留':'位置还要复核')
      if(mask===minimum)has('judgement','记录可以保留')
      if(!revision){assert(get('second').hidden);assert.equal(text('start'),'')}
      assert(!text('judgement').includes('改判成立'))
    }
    checkProof(mask)
    opinions++
  }
  if(!revision){dispatch(14,'execution');assert.equal(document.activeElement,get('start').querySelector('strong'))}
}
assert.equal(opinions,192);assert(unresolved.size>=8)
act('change','draft');dispatch(4,'export');has('judgement','改判成立')
act('change','spec');assert.equal(text('judgement'),'');assert.equal(get('cause').value,'')
act('gallery-back');has('judgement','改判成立');assert.equal(get('change').value,'draft');checkProof(4)
act('gallery-reset');assert(get('second').hidden);assert(!get('desk').hidden)
assert.equal(text('start'),'');assert.equal(text('judgement'),'');checkProof(0)
assert.equal(document.activeElement,get('ask-earlier'))
assert(get('gallery-back').disabled)
assert.equal(one('.ij-archive').innerHTML,frozen)
assert(!host.querySelector('iframe,script,form'))
close()
console.log('OAI-10 OK · 9 组批注、18 组客户、4 种编号、'+made+' 份候选、'+checked+' 次重判、'+opinions+' 组署名判断及锚点、退回、重置')
