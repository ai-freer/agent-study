'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {host,document,one,all,click,change,assert,inspect,close}=require('./harness.cjs')('2-4')
const ctl=k=>one('[data-rl="'+k+'"]')
const select=k=>one('[name="rl-'+k+'"]')
const el=k=>one('[data-rl-out="'+k+'"]')
const message=k=>el(k).textContent.replace(/\s+/g,' ').trim()
const press=(...names)=>{
  for(const k of names){
    const n=ctl(k)
    assert(n,'missing button '+k)
    assert(!n.closest('[hidden]'),'hidden button '+k)
    n.focus()
    click(n)
  }
}
const set=(k,v)=>{
  const n=select(k)
  n.focus()
  change(n,v)
  assert.equal(n,select(k))
  assert.equal(n.value,String(v))
  assert.equal(document.activeElement,n)
}
const seconds=()=>Number(one('[data-rl-seconds]').dataset.rlSeconds)
// The renderer prints percentages to five decimals. Compare on that scale.
const almost=(a,b)=>assert(Math.abs(a-b)<.0000051,a+' != '+b)
const mark=k=>ctl(k).getAttribute('aria-pressed')==='true'
const focus=k=>assert.equal(document.activeElement.dataset.rlHeading,k)
const fold=k=>click('[data-rl-fold="'+k+'"] summary')
const near=(styles,v,scale)=>almost(parseFloat(styles),v/scale*100)
function references(){
  const cache={}
  const own=all('section').map(n=>n.id)
  assert.equal(own.length,6)
  for(const a of all('a')){
    const href=a.getAttribute('href')
    const [route,id]=href.startsWith('#learn/')?[href.split('/').slice(1,3).join('-'),href.split('/')[3]]:href.split('/').slice(1)
    if(route==='0-1'&&id==='flow-cost'){
      assert(fs.readFileSync(path.join(__dirname,'../../site/features/0-1.js'),'utf8').includes('<section id="flow-cost">'))
      continue
    }
    const source=cache[route]??=fs.readFileSync(path.join(__dirname,'../../site/library',route+'.js'),'utf8')
    assert((route==='2-4'&&own.includes(id))||source.includes('"id":"'+id+'"')||source.includes('id=\\"'+id+'\\"'),href)
  }
  const expected=[[12.4,15.7],[12.6,15.5],[20.4,29.5],[13.8,29]]
  assert.equal(all('.rl-whisker i').length,4)
  all('.rl-whisker i').forEach((n,i)=>{
    near(n.style.left,expected[i][0],30)
    near(n.style.width,expected[i][1]-expected[i][0],30)
  })
  assert(all('button').every(n=>n.type==='button'))
  assert.equal(new Set(all('[data-rl]').map(n=>n.dataset.rl)).size,all('[data-rl]').length)
}
function desk(){
  assert.equal(message('answer'),'')
  assert.equal(seconds(),122)
  assert(!message('clock').includes('快 38 秒'))
  assert.equal(ctl('repair').parentNode.hidden,true)
  assert.equal(ctl('desk-undo').getAttribute('aria-disabled'),'true')
  assert(!message('paper').includes('19:20'))
  press('say-in')
  focus('reply')
  assert.match(message('answer'),/再对一遍.*18:40.*L6/)
  press('late-bin')
  assert.equal(message('answer'),'')
  assert.match(message('reference'),/122 秒.*预计能赶上.*缺 L9/)
  assert.match(message('paper'),/最后一句.*仓库/)
  assert.equal(seconds(),132)
  assert(mark('wait-1'))
  press('say-late')
  assert.match(message('answer'),/再对一遍.*已换单/)
  press('clk-say-open')
  assert.match(message('answer'),/这句话有回件支持/)
  assert.equal(message('answer'),message('clk-answer'))
  press('repair')
  assert.equal(seconds(),177)
  assert.match(message('paper'),/L9 预计 19:20/)
  assert.equal(message('answer'),'')
  assert.equal(document.activeElement,ctl('say-in'))
  press('say-late')
  assert.match(message('clk-answer'),/晚 20 分钟/)
  press('clk-desk-undo','desk-undo')
  assert.equal(document.activeElement,ctl('repair'))
  assert.equal(seconds(),132)
  assert(!message('paper').includes('19:20'))
  press('desk-reset','say-open','repair')
  assert.equal(seconds(),167)
  press('clk-say-late')
  assert.match(message('clock'),/慢 7 秒/)
  set('clock-route','all')
  assert.equal(select('route').value,'all')
  assert.equal(seconds(),122)
  press('clk-say-in')
  assert.match(message('clock'),/答复还要更正/)
  assert(!message('clock').includes('快 38 秒'))
  press('clk-say-late')
  assert.match(message('clock'),/快 38 秒/)
  press('wait-0','wait-1')
  assert.equal(seconds(),132)
  press('wait-0','wait-1','wait-3')
  assert.equal(seconds(),167)
  press('wait-3')
  set('merge',63)
  assert.equal(seconds(),160)
  set('route','line')
  set('merge',0)
  assert.equal(seconds(),192)
  assert(!one('.rl-merge'))
  press('clk-desk-reset')
  assert.equal(document.activeElement,select('clock-route'))
  assert.equal(message('reference'),'')
  inspect()
}
function schedule(){
  // Recompute every branch's slack independently by adding work, not walking back from its successors.
  let count=0
  const d=[15,30,50,65]
  for(const strategy of ['slip','after','all','line']){
    set('route',strategy)
    for(let mask=0;mask<16;mask++){
      for(let i=0;i<4;i++)if(mark('wait-'+i)!==!!(mask & (1<<i)))press('wait-'+i)
      const start=[],end=[]
      function time(add=-1,extra=0){
        const result=[]
        for(let i=0;i<4;i++){
          const before=(strategy==='line'&&i)?result[i-1]:(strategy==='after'&&i===3?result[1]:12)
          const t=before+((mask & (1<<i))?45:0)
          result[i]=t+d[i]+(i===add?extra:0)
          if(add===-1){start[i]=t;end[i]=result[i]}
        }
        return Math.max(...result)
      }
      const joint=time()
      const ranges=d.map((_,i)=>joint+500-time(i,500))
      for(const merge of [0,18,25,33,53,63,90]){
        set('merge',merge)
        const total=joint+merge+20,top=Math.max(160,total)
        assert.equal(seconds(),total)
        assert.equal(select('clock-route').value,strategy)
        assert.equal(message('answer'),'')
        assert.doesNotMatch(message('adjust'),/仓单是 L9/)
        all('[data-rl-lane]').forEach((n,i)=>{
          const mark=n.querySelector('.rl-work')
          near(mark.style.left,start[i],top)
          near(mark.style.width,d[i],top)
          assert(n.textContent.includes(ranges[i]?'余量 '+ranges[i]+' 秒':'关键路径'))
          assert.equal(!!n.querySelector('.rl-queue'),!!(mask & (1<<i)))
          assert.equal(!!n.querySelector('.rl-upstream'),!!((strategy==='line'&&i)||(strategy==='after'&&i===3)))
        })
        near(one('.rl-inspect').style.left,total-20,top)
        near(one('.rl-ref').style.left,160,top)
        assert(message('paper').includes(end[1]>end[3]?'仓库　已换单'.replace('　',' '):'承运 预计'))
        count++
      }
    }
  }
  press('desk-reset')
  return count
}
function model(){
  fold('source-slips')
  assert.equal(all('.rl-raw').length,6)
  assert.match(all('.rl-raw').at(-1).textContent,/U5 改为 U8.*无标记.*取 U8.*取 U5/)
  assert.equal(message('result'),'')
  fold('source-slips')
  press('verify')
  assert.equal(message('re-report'),'')
  press('predict-clean')
  assert.match(message('result'),/新增错单 P18、P20/)
  fold('P20')
  assert.match(one('[data-rl-proof=P20]').textContent,/U5.*18:32.*U8.*19:09/s)
  press('take')
  focus('batch')
  press('verify')
  assert.match(message('re-report'),/800 ms 未达标.*2000 ms 合格.*6\/6.*曾错在 P18、P20/)
  set('model0','a')
  set('plan0','none')
  assert.equal(message('result'),'')
  assert.match(message('carry'),/乙 1/)
  press('predict-cost')
  assert.match(message('result'),/4\/6.*4\/6.*新增错单 P20.*改对 P19/)
  assert.match(message('carry'),/乙 1/)
  set('plan1','flag')
  assert.match(message('re-report'),/乙 1/)
  press('predict-cost')
  assert.match(message('carry'),/乙 2/)
  assert.equal(message('re-report'),'')
  assert.match(message('re-prior'),/乙 1/)
  assert.match(message('result'),/新增错单 P20/)
  press('re-undo')
  assert.match(message('re-report'),/乙 1/)
  press('lab-reset')
  assert.equal(document.activeElement,select('model0'))
  assert.equal(message('re-prior'),'')
  const scores={a:{each:[],end:[],none:['P18','P19'],flag:[]},b:{each:[],end:[],none:['P18','P20'],flag:['P20']}}
  const counts={each:24,end:6,none:0,flag:2}
  let pairs=0
  for(const m0 of ['a','b'])for(const k0 of Object.keys(counts)){
    set('model0',m0);set('plan0',k0)
    for(const m1 of ['a','b'])for(const k1 of Object.keys(counts)){
      set('model1',m1);set('plan1',k1)
      const lost=scores[m1][k1].filter(j=>!scores[m0][k0].includes(j))
      const choice=counts[k1]>=counts[k0]?'cost':lost.length?'drop':'clean'
      for(const k of ['clean','drop','cost']){
        press('predict-'+k)
        assert.equal(message('result').includes('预判和逐单记录一致'),k===choice)
        const delta=counts[k1]-counts[k0]
        assert(message('result').includes(!delta?'两边复核次数相同':(delta>0?'乙比甲多':'乙比甲少')+'核 '+Math.abs(delta)+' 次'))
        assert.equal(message('result').includes('乙还有答复指向旧件'),!!scores[m1][k1].length)
        assert.equal(message('result').includes('只改复核规则'),m0===m1&&k0!==k1)
        assert(message('result').includes('新增错单 '+(lost.join('、')||'无')))
        for(const [j,m,policy] of [[0,m0,k0],[1,m1,k1]]){
          const cases=all('[data-rl-proof]').filter(n=>n.querySelectorAll('[data-rl-grade]')[j].dataset.rlGrade==='miss')
          assert.deepEqual(cases.map(n=>n.dataset.rlProof),scores[m][policy])
        }
        assert(message('result').includes('共核 '+counts[k1]+' 次，交对 '+(6-scores[m1][k1].length)+'/6'))
      }
      pairs++
    }
  }
  return pairs
}
function gate(){
  let count=0
  press('lab-reset')
  for(const review of ['flag','end']){
    set('plan1',review)
    press('predict-drop')
    for(const source of ['fixed','mixed','same'])for(const start of [799,800,801])for(const long of [1999,2000,2001]){
      set('source',source);set('start',start);set('long',long)
      press('verify')
      focus('verified')
      const n=one('[data-rl-pass]'),pass=source==='fixed'&&review==='end'&&start===799&&long<=2000
      assert.equal(n.dataset.rlPass,String(pass))
      assert.equal(n.dataset.rlProved,String(source==='fixed'&&review==='end'))
      assert.equal(message('re-report').includes('启动 '+start+' ms 合格'),start===799)
      assert.equal(message('re-report').includes('一段 '+long+' ms 合格'),long<=2000)
      assert.equal(message('re-report').includes('混入另一轮'),source==='mixed')
      assert.equal(message('re-report').includes('预期来自'),source==='same')
      count++
    }
  }
  const before=message('re-report')
  const parent=host.parentNode
  host.remove();parent.appendChild(host)
  assert.equal(message('re-report'),before)
  assert.equal(select('long').value,'2001')
  press('re-reset')
  assert.equal(message('re-report'),'')
  assert.match(message('carry'),/乙 2/)
  press('re-undo')
  assert.equal(message('re-report'),before)
  press('lab-reset')
  inspect()
  return count
}
function station(){
  const submit=(v,s)=>{set('verdict',v);set('switchAt',s);press('rain-grade');focus('rain-checked')}
  const correct=()=>message('rain-result').includes('有原件和用时支持')
  const mask=m=>{for(let i=0;i<4;i++)if(mark('keep-'+i)!==!!(m&(1<<i)))press('keep-'+i)}
  press('rain-grade')
  assert.match(message('rain-result'),/补全判断/)
  mask(15)
  submit('use','16')
  assert(!correct())
  assert.match(message('rain-result'),/重复.*决定可以保留.*时长可以保留/)
  assert(!ctl('correct-rain'))
  mask(11)
  submit('stay','16')
  assert.match(message('rain-result'),/可以沿用.*第一班.*严格少于.*108 秒/)
  submit('use','15')
  assert.match(message('rain-result'),/决定可以保留.*往原来的时长靠近一秒/)
  for(const s of ['-1','0.7','7e1','','abc']){submit('use',s);assert.match(message('rain-result'),/补全/)}
  let count=0
  for(const second of [false,true]){
    for(let m=0;m<16;m++){
      mask(m)
      for(const v of ['use','stay'])for(const s of ['7','8','16']){
        submit(v,s)
        const pass=second?[3,5].includes(m)&&v==='stay'&&s==='7':[11,13].includes(m)&&v==='use'&&s==='16'
        assert.equal(correct(),pass,[second,m,v,s].join(' '))
        if(v!==(second?'stay':'use')){
          assert.match(message('rain-result'),second?/更正后.*相同的秒数/:/第一班.*严格少于/)
          assert.doesNotMatch(message('rain-result'),second?/第一班/:/相同的秒数/)
        }
        count++
      }
    }
    if(!second){
      mask(13);submit('use','016');assert(correct())
      press('correct-rain')
      focus('rain-head')
      assert(mark('keep-3'))
      assert.match(message('rain-log'),/首班.*99 秒/)
      assert.equal(select('switchAt').value,'')
      assert.equal(select('verdict').value,'none')
      press('rain-undo')
      assert.equal(document.activeElement,ctl('correct-rain'))
      assert(correct())
      press('correct-rain')
      submit('stay','7')
      assert.match(message('rain-result'),/修订号.*决定可以保留.*时长可以保留/)
    }
  }
  mask(5);submit('stay','7')
  assert.match(message('rain-result'),/108 秒.*106 秒/)
  press('rain-reset')
  focus('rain-head')
  assert.equal(message('rain-log'),'')
  assert.equal(message('rain-result'),'')
  assert.equal(select('switchAt').value,'')
  assert.equal(ctl('rain-undo').getAttribute('aria-disabled'),'true')
  return count
}
try{
  references()
  desk()
  const schedules=schedule(),pairs=model(),checks=gate(),transfers=station()
  assert.equal(host.querySelectorAll('[data-rl-part]').length,5)
  inspect()
  console.log('2-4', {schedules,pairs,checks,transfers,links:all('a').length})
}finally{close()}
