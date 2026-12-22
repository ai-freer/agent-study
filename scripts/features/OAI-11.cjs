'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {one,all,click,change,document,assert,close,inspect}=require('./harness.cjs')('OAI-11')
const scope=id=>'[data-ot-unit="'+id+'"] '
function section(id){
  const q=sel=>one(scope(id)+sel)
  const key=k=>q('[data-ot="'+k+'"]')
  const action=(...keys)=>{
    for(const k of keys){
      const node=key(k)
      assert(node&&!node.disabled&&!node.closest('[hidden]'),id+' '+k)
      node.focus()
      click(node)
      assert(document.activeElement.isConnected)
    }
  }
  const select=(k,v)=>{
    const node=key(k)
    assert(node&&Array.from(node.options).some(o=>o.value===String(v)))
    node.focus()
    change(node,v)
    assert.strictEqual(key(k),node)
    assert.strictEqual(document.activeElement,node)
    assert.equal(node.value,String(v))
  }
  const result=()=>q('.ot-note')?.textContent||''
  const records=()=>all(scope(id)+'.ot-archive>ol>li')
  const reply=()=>{
    const header=q('.ot-note>strong')
    assert(header)
    assert.strictEqual(document.activeElement,header)
    assert.strictEqual(header.nextElementSibling,document.getElementById(header.getAttribute('aria-describedby')))
  }
  const focused=k=>assert.strictEqual(document.activeElement,key(k))
  const reset=()=>{
    action('reset')
    focused(id==='watch'?'due':'cite-0')
    assert(key('undo').disabled&&!result()&&!records().length)
  }
  return {q,key,action,select,result,records,reply,focused,reset}
}
assert(one('.ot-true').textContent.includes('本次调用至告警'))
assert(!one('.ot-true').textContent.includes('首次外部响应'))
const w=section('watch'),h=section('hall')
const run=w.action,pick=w.select,note=w.result
const events=()=>all(scope('watch')+'.ot-note .ot-events li').map(e=>e.textContent)
const ordered=()=>all(scope('watch')+'.ot-note time').map(e=>e.textContent)
const face=()=>w.q('.ot-due svg path[stroke-linecap]').getAttribute('transform')
assert(!w.q('.ot-note')&&!w.key('say-yes')&&!w.q('.ot-archive'))
assert.equal(all('.ot-watch svg').length,2)
assert.equal(all('.ot-ack svg path[transform]').length,61)
assert.equal(face(),'rotate(0)')
assert.equal(w.q('.ot-ack svg path[stroke-linecap]').getAttribute('transform'),'rotate(330)')
assert.deepEqual(all('.ot-part strong').map(n=>n.textContent),['11 分 48 秒','2 分 55 秒','2 小时 29 分 24 秒'])
assert.match(one('#ot-ledger').textContent,/2 小时 32 分 19 秒/)
assert.match(one('.ot-head').textContent,/2 小时 44 分 07 秒/)
all('.ot-scale i').forEach((el,i)=>assert(Math.abs(parseFloat(el.style.width)-100*[708,175,8964][i]/9847)<1e-9))

// Two histories can be indistinguishable at handover. The sealed page stays hidden until a report.
run('try-sign');w.reply()
const paper=events()
assert.deepEqual(ordered(),['10:02:11','10:05:06','10:05:11'])
assert(!/12:34:30|翻看底稿/.test(note()))
run('say-yes');w.reply()
assert.match(note(),/通报需要改.*停机时间待核/s)
assert.match(note(),/12:34:30.*超出 2 小时 25 分 19 秒/s)
const firstReport=w.records()[0].textContent
click(w.q('summary'))
run('swap')
assert(w.q('details').open)
assert.equal(w.key('file').value,'b')
assert.deepEqual(events(),paper)
assert(!/10:04:11|翻看底稿/.test(note()))
run('say-open');w.reply()
assert.match(note(),/有据可查.*10:04:11 自动停止.*始终没送到.*逐行相同/s)
assert.equal(w.records()[0].textContent,firstReport)
run('undo');w.focused('say-open')
assert.deepEqual(events(),paper)
assert.equal(w.records().length,1)
run('undo');w.focused('swap')
assert.equal(w.key('file').value,'a')
assert.equal(w.records()[0].textContent,firstReport)
run('retest','say-no')
assert.match(note(),/可能早已停下/)
run('revise');w.focused('due')
pick('due',175)
assert.equal(face(),'rotate(330)')
assert(!note())
run('try-sign')
assert.deepEqual(ordered(),['10:02:11','10:05:06','10:05:06'])
assert(events()[1].includes('确认')&&events()[2].includes('不再叫人'))
run('say-open')
assert.match(note(),/签收与催办同秒/)
pick('due',174)
assert.equal(face(),'rotate(324)')
run('try-sign')
assert.deepEqual(ordered(),['10:02:11','10:05:05','10:05:06','10:09:05'])
run('say-yes')
assert.match(note(),/提前 6 秒.*催办时点比签收早 1 秒/s)
assert.equal(w.records()[0].textContent,firstReport)
run('undo','undo','undo');w.focused('due')
assert.equal(w.key('due').value,'175')
assert.match(note(),/签收与催办同秒/)
w.reset()

// Reporting a late arrival must not re-date an earlier stop or a previous briefing.
pick('file','c')
pick('spare','receipt')
run('try-proof')
assert.deepEqual(ordered(),['10:02:11','10:05:06','10:05:11','10:06:11'])
assert(!/10:04:11|10:11:11/.test(note()))
run('say-open')
assert.match(note(),/有据可查.*10:04:11 自动停止.*交班以后才到的消息.*10:11:11/s)
const late=w.records()[0].textContent
pick('file','b')
run('try-proof','say-open')
assert.match(w.q('.ot-compare').textContent,/首次收到证明 10:11:11（交班后）.*停机时间待核.*证明始终未到.*停机时间待核/s)
assert.equal(w.records()[0].textContent,late)
w.reset()
pick('file','c');pick('spare','receipt');run('try-proof','say-open')
pick('spare','help')
run('try-proof','say-yes')
assert.match(note(),/10:09:11 第一次拿到.*10:04:11 自动停止.*10:11:11.*首次拿到证明的时刻变了/s)
assert.equal(w.records()[0].textContent,late)
pick('file','b')
run('try-sign','say-open')
assert.match(note(),/只有一次拿到了证明/)
assert.equal(w.records()[0].textContent,late)
w.reset()

// Inputs are tested in integer seconds. Independent expectations use clock labels, not the page's model.
const deadlines={
  174:['10:05:05','10:09:05','提前 6 秒'],
  175:['10:05:06','10:09:06','提前 5 秒'],
  180:['10:05:11','10:09:11','正好到限'],
  181:['10:05:12','10:09:12','超出 1 秒'],
  240:['10:06:11','10:10:11','超出 1 分 00 秒']
}
const outcomes={yes:'已核实按时',no:'已核实超时',open:'停机时间待核'}
let rounds=0
for(const [due,[when,confirmed,margin]] of Object.entries(deadlines)){
  for(const file of ['a','b','c','d'])for(const ability of ['receipt','help'])for(const policy of ['proof','sign']){
    pick('due',due);pick('spare',ability);pick('file',file)
    const sent=file!=='d'&&(policy==='proof'||due==='174')
    const backup=sent&&ability==='help'
    const known=file==='d'||backup
    const done=file==='a'?(backup?confirmed:'12:34:30'):'10:04:11'
    const claim=!known?'open':done>'10:09:11'?'no':'yes'
    run('try-'+policy)
    assert.equal(events().some(t=>t.startsWith(when)&&t.includes('叫了后备')),sent)
    assert.equal(events().some(t=>t.includes('后备人员签收')),sent&&!backup)
    assert.equal(events().some(t=>t.includes('随即送回记录')||t.includes('送回核实结果')),backup)
    assert.equal(note().includes('10:04:11'),file!=='a'&&known)
    assert(!note().includes('12:34:30')&&!note().includes('10:11:11'))
    const atBrief=ordered()
    assert.deepEqual(atBrief,[...atBrief].sort())
    assert(atBrief.every(t=>t<='10:10:11'))
    for(const v of ['yes','no','open']){
      run('say-'+v);w.reply()
      assert.equal(note().startsWith('有据可查'),v===claim)
      assert(note().includes('可以写“'+outcomes[claim]+'”'))
      assert(note().includes(done))
      const compare=known&&v!==claim&&v!=='open'
      assert.equal(note().includes('期限是 10:09:11。实际停于 '+done),compare)
      assert.equal(note().includes('晚到的是停机证明'),compare&&claim==='yes'&&backup&&confirmed>'10:09:11')
      assert(!note().includes('别把收到消息的时刻代进去'))
      if(compare&&done==='10:09:11')assert(note().includes('正好到限，仍算按时'))
      assert.equal(note().includes('交班以后才到的消息'),file==='c'||file==='a'&&!backup)
      assert.equal(note().includes('始终没送到'),file==='b')
      assert.equal(note().includes('没能核实或改变停机时刻'),sent&&!backup)
      assert.equal(note().includes('后备查到了结束时间'),file!=='a'&&backup)
      if(file!=='a'&&backup&&due==='240'){
        assert(note().includes('交班时已有依据'))
        assert(!note().includes('交班前核实'))
      }
      if(file==='a'&&backup)assert(note().includes(margin))
      if(file==='d')assert(note().includes('后备无需接手'))
      run('undo');w.focused('say-'+v)
      assert.deepEqual(ordered(),atBrief)
      rounds++
    }
    w.reset()
  }
}
assert.equal(rounds,240)
inspect()

const go=h.action,choose=h.select
const plan=values=>values.forEach((v,i)=>choose('piece-'+i,v))
const base=['retire','hold','open']
const active=k=>h.key(k)?.getAttribute('aria-pressed')==='true'
go('grade');h.reply()
assert.match(h.result(),/还缺.*观测区.*流星.*月海.*星图/)
assert(!h.records().length)
go('cite-1','cite-1')
assert(!active('cite-1'))
plan(base);go('grade')
assert.match(h.result(),/还缺观测区/)
go('cite-0','grade')
assert.match(h.result(),/安排可以保留.*画面能否使用/s)
go('redo');h.focused('cite-0')
go('cite-1','grade');h.reply()
assert(!h.key('piece-0')&&!h.key('grade')&&h.q('.ot-saved'))
const initial=h.q('.ot-saved').textContent
go('undo');h.focused('grade')
assert(!h.q('.ot-saved')&&active('cite-1'))
go('grade','add-old')
choose('piece-1','open');go('grade')
assert.match(h.result(),/逐区核对轮次/)
go('add-now')
assert.equal(h.key('piece-1').value,'hold')
go('grade')
assert.match(h.result(),/新片还在等/)
choose('piece-1','open');go('grade')
assert.match(h.result(),/新片赶上了首场/)
const checked=h.records().at(-1).textContent
go('add-now')
assert(!h.key('grade')&&!h.key('piece-1')&&!active('add-now'))
go('undo');h.focused('add-now')
assert(h.key('piece-1').value==='open'&&active('add-now'))
assert.equal(h.q('.ot-saved').textContent,initial)
assert.equal(h.records().at(-1).textContent,checked)
pick('file','d');run('try-proof','say-yes')
assert.equal(h.records().at(-1).textContent,checked)
h.reset()
assert(w.records().length===1)
w.reset()

// All three objects, each of four evidence choices, before and after the schedule is saved.
let plans=0
const edits=['open','retire','hold']
for(const a of edits)for(const b of edits)for(const c of edits){
  const pair=[a,b,c]
  const wrong=(wanted)=>Number(a!=='retire')+Number(b!==wanted)+Number(c!=='open')
  for(let evidence=0;evidence<4;evidence++){
    go('cite-'+evidence);plan(pair);go('grade');h.reply()
    const ok=evidence===1&&!wrong('hold')
    assert.equal(!!h.q('.ot-saved'),ok)
    if(wrong('hold'))assert(h.result().includes(wrong('hold')+' 件展品'))
    if(evidence!==1&&!wrong('hold'))assert(h.result().includes('安排可以保留'))
    h.reset();plans++
  }
  go('cite-1');plan(base);go('grade')
  for(const extra of ['east','repeat','old','now']){
    go('add-'+extra)
    const announced=h.q('.ot-live').textContent
    assert.match(announced,/已引用 13:57.*已恢复 13:55 的原安排/)
    assert.doesNotMatch(announced,/。。|都齐了|相符|这次补的是|多了一次签收/)
    assert.equal(h.key('piece-1').value,'hold')
    plan(pair);go('grade');h.reply()
    const count=wrong(extra==='now'?'open':'hold')
    assert.equal(h.result().includes('新片赶上了首场'),!count&&extra==='now')
    assert.equal(h.result().includes('维持原安排'),!count&&extra!=='now')
    const reason={east:'这次补的是东区',repeat:'多了一次签收',old:'分区相符，轮次却不同',now:'两区本轮的遮光结果都齐了'}
    for(const [key,txt] of Object.entries(reason)){
      assert.equal(h.result().includes(txt),key===extra&&(!!count||extra!=='now'))
    }
    if(count)assert(h.result().includes(count+' 件展品'))
    assert.equal(h.q('.ot-saved').textContent,initial)
    plans++
  }
  h.reset()
}
assert.equal(plans,216)
for(const link of all('a')){
  const bits=link.hash.slice(1).split('/')
  assert(['learn','source'].includes(bits[0]))
  const anchor=bits.at(-1)
  const key=bits[0]==='learn'?bits.slice(1,3).join('-'):bits[1]
  if(key==='OAI-11'&&one('#'+anchor))continue
  if(key==='0-7'&&anchor==='lp-bell'){
    const page=fs.readFileSync(path.resolve(__dirname,'../../site/features/0-7.js'),'utf8')
    assert(page.includes('id="lp-bell"'))
    continue
  }
  const article=fs.readFileSync(path.resolve(__dirname,'../../site/library/'+key+'.js'),'utf8')
  const data=JSON.parse(article.slice(article.indexOf('=')+1).trim().replace(/;$/,''))
  assert(data.parts.some(p=>p.id===anchor||p.html.includes('id="'+anchor+'"')),link.hash)
}
close()
console.log('OAI-11 · '+rounds+' observations, '+plans+' exhibition schedules, late and lost notices, chronology, ties, history, focus and links passed')
