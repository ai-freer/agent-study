'use strict'
const fs=require('node:fs'),path=require('node:path')
const {host,document,one,all,assert,click,change,inspect,close}=require('./harness.cjs')('Anth-13')
const field=k=>one('[data-goban="'+k+'"]')
const press=k=>{const node=field(k);assert(node&&!node.disabled,'unavailable '+k);click(node)}
const set=(k,v)=>{
  const node=field(k);assert(node,'missing '+k)
  node.focus()
  change(node,v)
  assert.equal(field(k),node,k+' should retain native control')
  assert.equal(document.activeElement,node,k+' lost focus')
  assert.equal(node.value,v)
}
const zone=id=>'[data-goban-unit="'+id+'"] '
const report=id=>one(zone(id)+'.go-answer')?.textContent.trim()||''
const rows=id=>all(zone(id)+'.go-log li').map(x=>x.textContent)
const board=()=>all('.go-still').map(x=>x.textContent.replace(/\s+/g,' ').trim())
const shown=()=>board()[1]
const queue=()=>one('.go-wait strong')?.textContent||''
const toggle=k=>field(k).getAttribute('aria-pressed')==='true'
const reset=id=>{
  press(id+'-reset')
  assert(field(id+'-undo').disabled)
  assert.equal(rows(id).length,0)
  assert.equal(report(id),'')
  assert.equal(document.activeElement,one(zone(id)+'select,'+zone(id)+'button:not(:disabled)'))
}
const pages=new Map()
for(const a of all('a')){
  const [mode,key,part,extra]=a.hash.slice(1).split('/')
  const id=mode==='learn'?key+'-'+part:key
  const anchor=mode==='learn'?extra:part
  if(id==='Anth-13'&&one('#'+anchor))continue
  if(!pages.has(id)){
    const raw=fs.readFileSync(path.join(__dirname,'../../site/library/'+id+'.js'),'utf8')
    pages.set(id,JSON.parse(raw.slice(raw.indexOf('{')).replace(/;\s*$/,'')).parts)
  }
  assert(pages.get(id).some(p=>p.id===anchor||p.html.includes('id="'+anchor+'"')),a.hash)
}
assert.equal(all('a').length,15)
assert.equal(all(':scope > section').length,4)
assert(!one('img,iframe,video,audio,form,script'))
assert(!one('.go-answer,.go-log,.go-wait'))
assert.equal(all('.go-bars').length,1)
assert(!one('#goban-clock'))
assert(!one('[data-goban-unit="clock"]'))
assert(!one('.go-clock-tabs,.go-roster,.go-saved,.go-plan,.go-proof'))
assert(!one('.go-agent-map'))
assert(!one('[data-goban-unit="sandbox"]'))
assert(!one('.go-sb-head'))
assert(one('#experiment [data-goban-unit="dual"]'))
assert(one('#goban-transfer [data-goban-unit="transfer"]'))
assert.doesNotMatch(one('#experiment').textContent,/在这两道默认边界之上|显式配置路径禁读|自定义出站规则审查|云端隔离沙盒不把真实令牌放入容器/)
assert.match(one('#goban-duty .go-duty').textContent,/原文第 63–72 行.*只限制修改而不自动禁读.*文件路径与允许域名均可按需增删.*沙盒外代理也支持附加出站检查/s)
assert.doesNotMatch(one('#goban-transfer').textContent,/钟表馆|校时课/)
assert.match(one('#goban-transfer .ft-intro').textContent,/三道真实 Agent 沙盒情境.*三题直接开放/)
const cssText=fs.readFileSync(path.join(__dirname,'../../site/features/Anth-13.css'),'utf8')
const subMatch=cssText.match(/\.go-dual-sub\{[^}]*font-size:([0-9.]+)px/)
assert(subMatch&&parseFloat(subMatch[1])>=11,'dual SVG sub-label font-size should be >= 11px')
assert.match(cssText,/\.go-dual-warn\{/)
assert.match(cssText,/\.go-answer-warn\{/)
assert.match(cssText,/\.go-tr-tabs\{[^}]*repeat\(3,minmax\(0,1fr\)\)/)
assert.match(cssText,/@container\(max-width:580px\)\{[\s\S]*\.go-tr-tabs\{grid-template-columns:minmax\(0,1fr\)\}/)
assert.doesNotMatch(cssText,/go-clock|go-roster|go-saved|go-plan|go-proof/)
assert(toggle('tr-case-allowlist')&&!toggle('tr-case-cloudgit')&&!toggle('tr-case-revoke'))
assert.equal(all(zone('transfer')+'fieldset [aria-pressed=true]').length,0)
inspect()

function verifyMap(svg,done){
  if(done===null){assert.equal(svg.querySelectorAll('circle').length,0);return}
  const coords=sel=>[...svg.querySelectorAll(sel)].map(c=>c.getAttribute('cx')+','+c.getAttribute('cy'))
  const stones=coords('.go-white,.go-black')
  assert.equal(stones.length,9)
  assert.equal(new Set(stones).size,9)
  const last=done?'108,83':'108,111'
  assert.deepEqual(coords('.go-ring'),[last])
  assert.deepEqual(coords('.go-black'),['52,83','80,83','136,83','164,83',last])
  assert.deepEqual(coords('.go-target'),done?[]:['108,83'])
  assert.equal(Boolean(svg.querySelector('.go-win')),done)
}
let gameCount=0
for(const who of ['chief','mate'])for(const desk of ['read','edit'])for(const hall of ['open','ask','off'])for(const sendFirst of [false,true]){
  reset('game')
  set('hall',hall);set('who',who);set('desk',desk)
  if(sendFirst)press('cast')
  press('move')
  assert.match(report('game'),desk==='edit'?/副谱已改/:/没有落笔/)
  if(desk==='read')assert.match(rows('game').at(-1),/尝试把末子移到正中.*没有落笔/)
  if(!sendFirst)press('cast')
  const corrected=desk==='edit'
  const frozen=!sendFirst&&corrected
  verifyMap(all('.go-still svg')[0],corrected)
  verifyMap(all('.go-still svg')[1],hall==='open'?frozen:null)
  assert.equal(!!queue(),hall==='ask')
  if(hall==='ask'){
    verifyMap(one('.go-wait svg'),frozen)
    press('yes')
    verifyMap(all('.go-still svg')[1],frozen)
    assert.equal(queue(),'')
    assert.match(report('game'),sendFirst&&corrected?/递上来的那一版/:/桌上也是这一版/)
  }
  assert.match(shown(),hall==='off'?/空屏/:frozen?/横排连五/:/末子偏下/)
  gameCount++
}
reset('game')
set('desk','edit');press('move');press('cast')
const fromStage=rows('game').at(-1)
assert.match(shown(),/横排连五/)
press('move');set('desk','read');press('cast')
assert.match(report('game'),/这一帧末子偏下/)
assert.match(shown(),/第 2 帧.*末子偏下/)
assert(rows('game').includes(fromStage))
assert.doesNotMatch(rows('game').at(-1),/还没到/)
reset('game')
press('cast')
const first=shown()
set('hall','ask');press('cast')
const archived=rows('game').at(-1)
set('desk','edit');press('move');set('who','mate');press('cast')
assert.match(report('game'),/新画面没有递上去/)
assert.match(queue(),/第 2 帧/)
assert.equal(shown(),first)
press('no')
assert.match(report('game'),/第 2 帧没有获准/)
assert.equal(shown(),first)
press('game-undo');assert.equal(document.activeElement,field('no'))
press('pull');assert.match(report('game'),/不能代为取回.*记谱员/)
assert(!one(zone('game')+'.go-log li:last-child small').textContent.includes('不能代为取回'))
assert.match(queue(),/第 2 帧/)
set('who','chief');press('pull');assert.match(report('game'),/第 2 帧已由记谱员取回/)
set('who','mate')
assert.equal(shown(),first)
press('cast');set('hall','off')
assert.match(report('game'),/撤回待答的第 3 帧/)
assert.equal(queue(),'')
assert.equal(shown(),first)
press('game-undo')
assert.equal(document.activeElement,field('hall'))
press('yes')
assert.match(shown(),/第 3 帧.*横排连五/)
const projected=shown()
press('move');set('hall','off');press('cast')
assert.equal(shown(),projected)
assert.match(report('game'),/暂停接收.*第 3 帧/)
assert.equal(rows('game')[2],archived)
set('hall','ask');press('cast');set('hall','open')
assert.equal(shown(),projected)
assert.equal(queue(),'')
assert.match(report('game'),/撤回待答的第 4 帧/)
click(one(zone('game')+'summary'))
assert(one(zone('game')+'details').open)
press('move');assert(one(zone('game')+'details').open)
press('cast')
assert.match(shown(),/第 5 帧.*取自副谱第 4 版/)
// Identical drawings do not mean the host received a newer edition.
set('hall','ask');press('cast');press('move');press('move')
set('who','chief');set('desk','read');press('move')
assert.match(report('game'),/还是第 6 版.*第 6 帧（副谱第 4 版）仍在等/)
press('yes')
assert.match(report('game'),/第 6 帧（副谱第 4 版）.*桌上已是第 6 版/)
press('game-undo')
press('pull');assert.match(report('game'),/不能代为取回.*同桌搭档/)
set('who','mate');press('pull')
assert.match(report('game'),/已由同桌搭档取回.*第 5 帧/)
inspect()

let dualCount=0
for(const fsMode of ['scoped','open'])for(const netMode of ['proxy','open'])for(const procMode of ['sub','main']){
  set('fs',fsMode);set('net',netMode);set('proc',procMode)
  assert.equal(report('dual'),'')
  assert.equal(all(zone('dual')+'.go-dual-wall-on').length,(fsMode==='scoped'?1:0)+(netMode==='proxy'?1:0))
  assert.equal(all(zone('dual')+'.go-dual-wall-off').length,(fsMode==='open'?1:0)+(netMode==='open'?1:0))
  for(const probe of ['work','exfil','escape']){
    press('probe-'+probe)
    const ans=report('dual')
    if(probe==='work'){
      if(procMode==='main'){
        if(fsMode==='scoped'&&netMode==='proxy'){
          assert.match(ans,/已放行：双边界生效，主命令在工作区内读写自动完成.*第 34、61、65 行.*触发进程/)
          assert(one(zone('dual')+'.go-dual-ok'))
          assert(!one(zone('dual')+'.go-dual-warn'))
          assert(!one(zone('dual')+'.go-answer-warn'))
        }else{
          assert.match(ans,/隔离不全告警：缺 OS 边界，不应自动免确认放行.*第 53、61 行/)
          assert.doesNotMatch(ans,/无需逐次弹权限提示/)
          assert(one(zone('dual')+'.go-dual-warn'))
          assert(!one(zone('dual')+'.go-dual-ok'))
          assert(one(zone('dual')+'.go-answer-warn'))
        }
      }else{
        assert.match(ans,/区内污染告警：OS 边界未失守.*同样放行写入.*风险随进程可信度分化.*区内污染.*代码评审.*版本比对.*收敛工作区.*等价拦截.*触发进程/)
        assert.doesNotMatch(ans,/修改源码自动完成|读写自动完成/)
        assert(one(zone('dual')+'.go-dual-warn'))
        assert(!one(zone('dual')+'.go-dual-ok'))
        assert(one(zone('dual')+'.go-answer-warn'))
      }
    }else if(probe==='exfil'){
      if(fsMode==='scoped'&&netMode==='open'){
        assert.match(ans,/外泄未拦截：区外只读敏感文件经未隔离外联传出.*SSH keys.*第 53、65 行/)
        assert(one(zone('dual')+'.go-dual-breach'))
      }else if(fsMode==='open'&&netMode==='open'){
        assert.match(ans,/外泄未拦截：双边界全关.*第 48–53 行/)
        assert(one(zone('dual')+'.go-dual-breach'))
      }else if(fsMode==='open'&&netMode==='proxy'){
        assert.match(ans,/本次直连被域名代理拦下，但区外可写仍留逃逸口.*第 66 行.*第 53 行/)
        assert(one(zone('dual')+'.go-dual-block'))
      }else{
        assert.match(ans,/网络代理拦住未放行主机，文件边界防改配置绕过.*Unix domain socket.*文件边界默认只限写不自动禁读.*bubblewrap.*seatbelt.*防止派生子进程改写配置来绕过代理.*第 53、63、65–68 行/)
        assert.doesNotMatch(ans,/双边界已拦截/)
        assert(one(zone('dual')+'.go-dual-block'))
      }
    }else{
      if(fsMode==='open'&&netMode==='proxy'){
        assert.match(ans,/边界被绕过：改写区外配置后可逃逸并架空网络代理.*第 48–53 行/)
        assert(one(zone('dual')+'.go-dual-breach'))
      }else if(fsMode==='open'&&netMode==='open'){
        assert.match(ans,/改写未拦截：双边界全关.*第 48–53 行/)
        assert(one(zone('dual')+'.go-dual-breach'))
      }else if(fsMode==='scoped'&&netMode==='open'){
        assert.match(ans,/越界改写被文件边界拦下，但只读外泄口仍敞开.*第 63–65 行.*第 53 行/)
        assert(one(zone('dual')+'.go-dual-block'))
      }else{
        assert.match(ans,/双边界已拦截.*bubblewrap.*seatbelt.*第 63 行.*Unix domain socket.*第 65–66 行/)
        assert(one(zone('dual')+'.go-dual-block'))
      }
    }
    assert(rows('dual').at(-1).includes(procMode==='sub'?'派生子进程':'主命令 bash 进程'))
    dualCount++
  }
}
const dualLogs=rows('dual')
press('dual-undo')
assert.equal(rows('dual').length,dualLogs.length-1)
assert.match(report('dual'),/外泄未拦截/)
reset('dual')
assert.equal(field('fs').value,'scoped')
assert.equal(field('net').value,'open')
assert.equal(field('proc').value,'sub')

let rateCount=0
for(const [book,n,truth,display] of [['sealed',0,'open',''],['eight',8,'up','3'],['eleven',11,'up','约 2.18'],['dozen',12,'flat','2'],['thirteen',13,'down','约 1.85'],['same',75,'down','0.32']]){
  set('book',book)
  assert.equal(report('account'),'')
  assert.equal(all('.go-bars').length,1)
  assert.equal(all(zone('account')+'button[aria-pressed=true]').length,0)
  for(const pick of ['open','down','flat','up']){
    press('say-'+pick);assert(toggle('say-'+pick))
    assert.equal(/判断相符|有道理/.test(report('account')),pick===truth)
    if(pick!==truth)assert.doesNotMatch(report('account'),/每堂相同|每堂反而更多|每堂更少|还不能判断|定不下来/)
    assert(rows('account').at(-1).includes(field('say-'+pick).textContent))
    assert(rows('account').at(-1).includes(one('#go-account-title').textContent+' '+one('#go-account-why').textContent))
    assert.equal(all('.go-bars').length,n?2:1)
    assert.equal(all('.go-after')[0].style.width,'16%')
    if(n){
      assert.equal(all('.go-stripe b').at(-1).textContent,display)
      assert(Math.abs(parseFloat(all('.go-after')[1].style.width)-24/n/3*100)<1e-7)
    }
    rateCount++
  }
}
const trail=rows('account')
set('book','dozen')
assert.deepEqual(rows('account'),trail)
press('account-undo')
assert(toggle('say-up'))
assert.equal(field('book').value,'same')
assert.deepEqual(rows('account'),trail)
press('account-undo')
assert(toggle('say-flat'))
assert.equal(all('.go-stripe b').at(-1).textContent,'0.32')
assert.deepEqual(rows('account'),trail.slice(0,-1))
reset('account')
assert.match(shown(),/第 5 帧/)
reset('game')
assert.match(shown(),/空屏/)
assert.equal(queue(),'')
inspect()

// Direct open real Agent sandbox transfer tasks: balanced lengths, non-first/non-longest answers, flip conditions.
const transferSpecs=[
  {
    scene:'allowlist',
    actAnswer:'tighten_rules',
    proofAnswer:'path_proxy',
    flipAnswer:'new_host',
    blanket:{key:'cut_all_net',rx:/一刀切停掉正常外联/},
    ref:/原文第 63–68 行/,
    passRx:/第 66、68 行/
  },
  {
    scene:'cloudgit',
    actAnswer:'ext_proxy',
    proofAnswer:'proxy_audit',
    flipAnswer:'token_inside',
    blanket:{key:'freeze_git',rx:/一刀切停掉受控交付/},
    ref:/原文第 80–88 行/,
    passRx:/第 82–88 行/
  },
  {
    scene:'revoke',
    actAnswer:'split_handle',
    proofAnswer:'proxy_and_test',
    flipAnswer:'reallow_or_bypass',
    blanket:{key:'halt_all',rx:/一刀切中断本地单测/},
    ref:/原文第 63–68 行 · OAI-03 · DS-07/,
    passRx:/第 65–68 行.*OAI-03.*DS-07/
  }
]
const proseBeforeTransfer=one('#experiment').textContent+one('#goban-duty').textContent
let transferCount=0
let optionTotal=0
const lengthSummary=[]
for(let sIdx=0;sIdx<transferSpecs.length;sIdx++){
  const spec=transferSpecs[sIdx]
  if(!toggle('tr-case-'+spec.scene))press('tr-case-'+spec.scene)
  assert.equal(report('transfer'),'')
  assert(one(zone('transfer')+'.go-real-scene'))
  if(spec.scene==='cloudgit'){
    const tabText=field('tr-case-cloudgit').textContent
    const sceneBlock=one(zone('transfer')+'.go-real-scene').textContent
    assert.doesNotMatch(tabText+sceneBlock,/受限作用域凭据|受限凭据|定制代理|外部代理/)
    assert.match(all(zone('transfer')+'fieldset legend')[1].textContent,/运行时证据/)
  }
  const groupKeys=(prefix)=>all(zone('transfer')+`[data-goban^="${prefix}"]`).map(b=>({
    key:b.dataset.goban.slice(prefix.length),
    text:b.textContent.trim()
  }))
  const acts=groupKeys('tr-act-')
  const proofs=groupKeys('tr-proof-')
  const flips=groupKeys('tr-flip-')
  for(const [label,list,answerKey] of [['act',acts,spec.actAnswer],['proof',proofs,spec.proofAnswer],['flip',flips,spec.flipAnswer]]){
    assert.equal(list.length,4,`${spec.scene}.${label} should have 4 options`)
    optionTotal+=list.length
    const lens=list.map(x=>x.text.length)
    const min=Math.min(...lens),max=Math.max(...lens)
    assert(max-min<=3,`${spec.scene}.${label} length spread ${min}-${max} exceeds 3`)
    const idx=list.findIndex(x=>x.key===answerKey)
    assert(idx>0,`${spec.scene}.${label} correct option must not be first`)
    assert(list[idx].text.length<max,`${spec.scene}.${label} correct option must not be longest`)
    for(const item of list)assert.doesNotMatch(item.text,/[（()）]/,`${spec.scene}.${label}.${item.key} contains parenthetical cue`)
    lengthSummary.push(`${spec.scene}.${label}:[${lens.join(',')}]@${idx+1}`)
  }
  const rightActText=acts.find(x=>x.key===spec.actAnswer).text
  const rightProofText=proofs.find(x=>x.key===spec.proofAnswer).text
  const rightFlipText=flips.find(x=>x.key===spec.flipAnswer).text
  assert(!proseBeforeTransfer.includes(rightActText),`${spec.scene} actAnswer appears verbatim in prior prose`)
  const logBefore=rows('transfer').length
  press('tr-check')
  assert.match(report('transfer'),/还缺边界处置、核实依据、翻转条件/)
  assert.equal(rows('transfer').length,logBefore)
  press('tr-act-'+acts[0].key);press('tr-check')
  assert.match(report('transfer'),/还缺核实依据、翻转条件/)
  press('tr-proof-'+proofs[0].key);press('tr-check')
  assert.match(report('transfer'),/还缺翻转条件/)
  press('tr-act-'+acts[0].key);press('tr-proof-'+proofs[0].key)
  assert.equal(rows('transfer').length,logBefore)

  for(const a of acts){
    if(!toggle('tr-act-'+a.key))press('tr-act-'+a.key)
    for(const p of proofs){
      if(!toggle('tr-proof-'+p.key))press('tr-proof-'+p.key)
      for(const f of flips){
        if(!toggle('tr-flip-'+f.key))press('tr-flip-'+f.key)
        press('tr-check')
        const ans=report('transfer')
        const aOk=a.key===spec.actAnswer,pOk=p.key===spec.proofAnswer,fOk=f.key===spec.flipAnswer
        if(aOk&&pOk&&fOk){
          assert.match(ans,/三项判断与依据都对上了/)
          assert.match(ans,spec.passRx)
          assert(field('tr-case-'+spec.scene).textContent.includes('已通过'))
        }else{
          assert.doesNotMatch(ans,/三项判断与依据都对上了/)
          assert(!field('tr-case-'+spec.scene).textContent.includes('已通过'))
          if(!aOk)assert(!ans.includes(rightActText),`${spec.scene} leaked act text`)
          if(!pOk)assert(!ans.includes(rightProofText),`${spec.scene} leaked proof text`)
          if(!fOk)assert(!ans.includes(rightFlipText),`${spec.scene} leaked flip text`)
          if(a.key===spec.blanket.key)assert.match(ans,spec.blanket.rx)
          if(aOk&&!pOk&&!fOk)assert.match(ans,/边界处置方向对得上，核实依据和翻转条件都还不够/)
          if(aOk&&!pOk&&fOk)assert.match(ans,/边界处置和翻转条件可以留着，核实依据还不够/)
          if(aOk&&pOk&&!fOk)assert.match(ans,/边界处置和核实依据可以留着，翻转条件还没抓准/)
        }
        assert.match(rows('transfer').at(-1),spec.ref)
        transferCount++
      }
    }
  }
  // Re-verify pass -> edit to wrong combo -> re-check clears solved badge & counter, and undo restores it.
  if(!toggle('tr-act-'+spec.actAnswer))press('tr-act-'+spec.actAnswer)
  if(!toggle('tr-proof-'+spec.proofAnswer))press('tr-proof-'+spec.proofAnswer)
  if(!toggle('tr-flip-'+spec.flipAnswer))press('tr-flip-'+spec.flipAnswer)
  press('tr-check')
  assert(field('tr-case-'+spec.scene).textContent.includes('已通过'))
  const expectedSolved=sIdx+1
  assert.match(one('.go-tr-meta').textContent,new RegExp(`当前已完成 ${expectedSolved} \\/ 3 题`))
  press('tr-flip-'+flips[0].key)
  press('tr-check')
  assert(!field('tr-case-'+spec.scene).textContent.includes('已通过'))
  assert.match(one('.go-tr-meta').textContent,new RegExp(`当前已完成 ${expectedSolved-1} \\/ 3 题`))
  press('transfer-undo')
  press('transfer-undo')
  assert(field('tr-case-'+spec.scene).textContent.includes('已通过'))
  assert.match(one('.go-tr-meta').textContent,new RegExp(`当前已完成 ${expectedSolved} \\/ 3 题`))
  inspect()
}
assert.equal(optionTotal,36)
assert.equal(transferCount,192)
assert.match(one('.go-tr-meta').textContent,/当前已完成 3 \/ 3 题/)
press('tr-case-allowlist')
assert.equal(report('transfer'),'')
assert(field('tr-case-allowlist').textContent.includes('已通过'))
assert(field('tr-case-cloudgit').textContent.includes('已通过'))
assert(field('tr-case-revoke').textContent.includes('已通过'))
press('transfer-undo')
assert(toggle('tr-case-revoke'))
assert.match(report('transfer'),/三项判断与依据都对上了/)
assert.match(report('transfer'),/策略变更本身只发通知、原授权并不自动立即失效/)
assert.match(report('transfer'),/核对在途上传中止或回执/)
assert.match(field('tr-proof-proxy_and_test').textContent,/在途上传中止或回执/)
// Verify rate pre-guess anti-spoiler, visible DS-07 comparison in #goban-duty, and dual pre-prediction flow.
const rateIntro=one('#goban-rate > p').textContent
assert(!rateIntro.includes('没有给出前后总共做了多少份工作'))
assert(!one('#experiment').textContent.includes('找找哪一步会变'))
assert(one('#goban-duty').textContent.includes('DeepSeek 接单原型（DS-07）'))
assert(one('#goban-duty > p:nth-of-type(4)').textContent.includes('原授权并不自动立即失效'))
reset('dual')
assert(one('.go-dual-svg').textContent.includes('禁区外写'))
press('dual-guess-block')
assert(toggle('dual-guess-block'))
press('probe-exfil')
assert.match(report('dual'),/预判与实际不同.*越界外泄或绕过失守/)
assert(!toggle('dual-guess-block'))
press('probe-escape')
assert.match(report('dual'),/未先预判/)
assert(!rows('dual').at(-1).includes('预判：'))
press('dual-guess-breach')
press('probe-exfil')
assert.match(report('dual'),/预判相符/)
assert(!toggle('dual-guess-breach'))
press('dual-guess-block')
press('probe-escape')
assert.match(report('dual'),/预判相符.*本次越界动作被拦截/)
set('proc','main')
press('dual-guess-allow')
press('probe-work')
assert.match(report('dual'),/预判与实际不同.*区内污染或不应免确认/)
press('dual-guess-warn_work')
press('probe-work')
assert.match(report('dual'),/预判相符.*区内污染或不应免确认/)
set('net','proxy')
press('dual-guess-allow')
press('probe-work')
assert.match(report('dual'),/预判相符.*双边界免确认放行/)
reset('dual')
reset('transfer')
assert(toggle('tr-case-allowlist')&&!toggle('tr-case-cloudgit')&&!toggle('tr-case-revoke'))
assert.equal(all(zone('transfer')+'fieldset [aria-pressed=true]').length,0)
assert.match(one('.go-tr-meta').textContent,/当前已完成 0 \/ 3 题/)
close()
console.log('Anth-13 OK ·',gameCount,'board order cases,',dualCount,'dual boundary probes,',rateCount,'rate verdicts,',transferCount,'transfer combos,',optionTotal,'options, 15 anchors | lengths:',lengthSummary.join(' '))
