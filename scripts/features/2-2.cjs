'use strict'
const fs=require('node:fs'),path=require('node:path')
const {one,all,click,change,document,inspect,assert,close}=require('./harness.cjs')('2-2')
assert.equal(one('.pc-original img').getAttribute('src'),'local-media/DS-17/p49.png')
assert.match(one('.pc-original').closest('details').textContent,/75 到 80/)
assert.match(one('.pc-original figcaption').textContent,/第 48 页正文.*单调增长/)
assert.doesNotMatch(one('.pc-original').closest('details').textContent,/每条轨迹平均输出的 Token 都变多/)

const field=k=>'[name="pc-'+k+'"]'
const button=k=>'[data-pc="'+k+'"]'
const strip=n=>n.textContent.replace(/\s+/g,' ').trim()
const text=s=>strip(one(s))
const result=k=>text('[data-pc-out="'+k+'"]')
const fire=k=>click(button(k))
const disabled=k=>one(button(k)).getAttribute('aria-disabled')==='true'
function pick(k,v){
  const el=one(field(k))
  el.focus()
  change(el,v)
  assert.equal(one(field(k)),el,k+' retained')
  assert.equal(document.activeElement,el,k+' lost focus')
  if(el.type==='checkbox')assert.equal(el.checked,Boolean(v))
  else assert.equal(el.value,String(v),k+' value')
}
function checkLinks(){
  let total=0
  const loaded={}
  for(const a of all('a')){
    const [area,id,part,tail]=a.hash.slice(1).split('/')
    assert(['source','learn'].includes(area))
    const key=area==='source'?id:id+'-'+part,section=area==='source'?part:tail
    if(key==='2-2'&&!section.startsWith('sec-'))assert(one('#'+section),a.hash)
    else{
      if(!loaded[key]){
        const src=fs.readFileSync(path.resolve(__dirname,'../../site/library/'+key+'.js'),'utf8')
        loaded[key]=JSON.parse(src.slice(src.indexOf('=')+1).trim().replace(/;$/,''))
      }
      assert(loaded[key].parts.some(p=>p.id===section||p.html.includes('id="'+section+'"')),a.hash)
    }
    total++
  }
  return total
}
function clocks(){
  assert(disabled('run-undo')&&disabled('run-restore'))
  fire('run-restore')
  pick('load',2)
  assert(disabled('run-undo'))
  assert.match(result('summary'),/19\.7 秒.*476 点/)
  const key=all('.pc-chart + .pc-key i').map(i=>i.className)
  assert.deepEqual(key,['pc-model','pc-idle','pc-verify','pc-queue','pc-fetch'])
  assert.deepEqual([...new Set(all('.pc-lane i').map(i=>i.className))],key)
  for(const [cls,ds] of [['verify',6],['fetch',10],['queue',60],['idle',70]]){
    assert(Math.abs(parseFloat(one('.pc-lane .pc-'+cls).style.width)-ds*100/230)<.0001)
  }
  fire('run-save')
  pick('load',10)
  assert.match(result('against'),/用时不变.*少 64 点/)
  pick('launch','early')
  assert.match(result('against'),/快 7\.0 秒.*少 64 点/)
  assert.match(result('summary'),/12\.7 秒.*412 点.*按时通过/)
  fire('run-restore')
  assert.equal(one(field('load')).value,'2')
  assert.match(result('against'),/留底.*12\.7 秒.*412 点.*慢 7\.0 秒.*多 64 点/)
  fire('run-undo')
  assert.match(result('against'),/留底.*19\.7 秒.*476 点/)
  fire('run-reset')
  assert(disabled('run-undo')&&disabled('run-restore'))
  const count=()=>all('[data-pc-row]').length
  let n=0
  for(const packet of ['all','pair','last']){
    pick('packet',packet)
    const size=packet==='all'?8:1
    for(const launch of ['late','early']){
      pick('launch',launch)
      for(let load=2;load<=10;load++){
        pick('load',load)
        for(const q of [0,60,78,88,90]){
          pick('queue',q)
          const subtotal=85+(11-load)*size,unique=13+size
          const price=subtotal+9*unique+130
          const overlap=launch==='late'?0:Math.min(11*(load-2),q+10)
          const wall=119+size+q+10-overlap
          const summary=result('summary'),stair=result('stair'),lane=result('lanes')
          assert(summary.includes((wall/10).toFixed(1)+' 秒')&&summary.includes(price+' 点'),summary)
          assert.equal(summary.includes('按时通过'),wall<=130&&price<=420&&packet!=='last',summary)
          assert.equal(summary.includes('缺第 87 行'),packet==='last')
          assert(stair.includes('＝ '+subtotal+' 千')&&stair.includes('末次 '+unique+' 千'))
          assert(stair.includes('复用 '+(subtotal-unique)+' 千'))
          assert(lane.includes('空等 '+((q+10-overlap)/10).toFixed(1)))
          assert.equal(count(),10)
          const lengths=all('[data-pc-row]>b').map(x=>+x.textContent)
          assert.equal(lengths.reduce((a,b)=>a+b,0),subtotal)
          assert.equal(all('.pc-total .pc-extra').length,11-load)
          const lines=all('.pc-times li').map(strip)
          const charges=lines.reduce((sum,line)=>sum+Number(line.match(/含输出 (\d+) 点/)[1]),0)
          assert.equal(charges+30,price)
          const scale=el=>Math.round(2.3*parseFloat(el))
          const tracks=all('.pc-lane>div')
          const sum=t=>[...t.children].reduce((a,b)=>a+scale(b.style.width),0)
          assert.equal(sum(tracks[0]),wall)
          assert.equal(sum(tracks[1]),q+10)
          assert.equal(scale(tracks[1].firstElementChild.style.left),launch==='late'?14+11*(load-2):14)
          assert.equal(scale(tracks[0].lastElementChild.style.left),wall-6)
          n++
        }
      }
    }
  }
  assert.equal(n,270)
  pick('packet','pair');pick('queue',88)
  assert.match(result('summary'),/13\.0 秒.*342 点.*按时通过/)
  pick('queue',90)
  assert.match(result('summary'),/晚了 0\.2 秒/)
  fire('run-reset')
  assert.equal(one(field('packet')).value,'all')
  assert.equal(result('cut-note'),'')
  inspect()
  return n
}
function handoff(){
  const check=()=>{fire('cut-test');return result('receipt')}
  assert(disabled('cut-undo'))
  assert.match(check(),/停在第 7 次.*312 点/)
  pick('history','ledger')
  assert.equal(result('receipt'),'')
  assert.match(result('before'),/第 7 次被挡/)
  assert.match(check(),/停在第 8 次.*355 点.*输入 15 千.*超了 1 千/)
  fire('cut-undo')
  assert.equal(result('receipt'),'')
  fire('cut-undo')
  assert.match(result('receipt'),/停在第 7 次/)
  fire('cut-reset')
  assert.equal(document.activeElement,one(field('clip')))
  let n=0
  for(const clip of ['raw','last','pair'])for(const history of ['log','memo','ledger'])for(const rule of ['old','note','enforce','both']){
    pick('clip',clip);pick('history',history);pick('rule',rule)
    const report=check()
    const short=history!=='log'
    const paid=clip==='raw'?short?[43,0,0,0]:[0,0,0,0]:short?[45,28,29,30]:[75,31,32,33]
    const rows=all('[data-pc-step]')
    assert.deepEqual(rows.map(el=>parseInt(el.lastElementChild.textContent)),paid)
    const cost=312+paid.reduce((a,b)=>a+b,0)+(clip!=='raw'?10:0)
    assert(report.includes('本单累计 '+cost+' 点'),report)
    const valid=clip==='pair'&&history!=='memo'&&rule==='both'
    assert.equal(report.includes('跑完，交接通过'),valid,report)
    assert.equal(report.includes('拒绝补发'),['enforce','both'].includes(rule))
    if(clip==='raw'){
      assert(report.includes('停在第 '+(short?'8':'7')+' 次'))
      assert.equal(rows.filter(n=>strip(n).includes('未走到')).length,short?2:3)
    }else{
      assert.equal(report.includes('没收到第 4 版'),['enforce','old'].includes(rule))
      assert.equal(report.includes('缺')&&report.includes('88 行撤销 H9')||report.includes('不能单独证明'),clip==='last')
      assert.equal(report.includes('没有留下 Q4'),history==='memo')
      if(valid)assert(report.includes('下一步只读查 Q4'))
      assert(report.includes('前面只有 5 千相同'))
    }
    n++
  }
  assert.equal(n,36)
  fire('cut-reset')
  assert(disabled('cut-undo'))
  assert.equal(result('before')+result('receipt'),'')
  assert.equal(one(field('history')).value,'log')
  inspect()
  return n
}
function sources(){
  assert(disabled('study-undo'))
  assert.match(result('compare'),/26\.0%.*高 0\.18/)
  assert.equal(all('.pc-ci').length,6)
  for(const [i,row] of all('[data-pc-beam]').entries()){
    const [score,lo,hi]=[[47,41,52],[62,53,69],[66,59,71],[65,58,72],[65,59,71],[47,43,52]][i]
    assert.equal(row.querySelector('.pc-ci b').style.left,score+'%')
    assert.equal(row.querySelector('.pc-ci i').style.left,lo+'%')
    assert.equal(row.querySelector('.pc-ci i').style.width,(hi-lo)+'%')
    assert(strip(row).includes('['+(lo/100).toFixed(2)+', '+(hi/100).toFixed(2)+']'))
  }
  for(const [k,re] of [['high',/28\.2%.*0\.033/],['mid',/19\.6%.*低 0\.01/],['low',/10\.8%.*精度相同/],['off',/主请求费相同.*高 0\.18.*回放轨迹/]]){
    fire('study-'+k)
    assert.equal(all('.pc-study button[aria-pressed="true"]').length,1)
    assert.match(result('compare'),re)
  }
  fire('study-undo')
  assert.equal(one(button('study-low')).getAttribute('aria-pressed'),'true')
  fire('study-reset')
  assert.equal(one(button('study-base')).getAttribute('aria-pressed'),'true')
  assert(disabled('study-undo'))
}
function otherJob(){
  const folded=()=>one('[data-pc-more]').hidden
  const test=()=>{fire('dome-check');return result('batch')}
  assert(folded()&&disabled('dome-undo'))
  assert.match(test(),/02 号.*压线/)
  for(let i=1;i<=5;i++)click(field('p0'+i))
  pick('route','a')
  assert.match(test(),/03 号.*04 号/)
  assert(folded())
  const tick=one(field('p03'))
  tick.focus()
  click(tick)
  assert.equal(document.activeElement,tick)
  assert.equal(result('batch'),'')
  click(field('p04'))
  pick('route','b')
  assert.match(test(),/45\.6.*一笔都不能抹去/)
  assert(folded())
  pick('route','stop')
  assert.match(test(),/至少三张/)
  pick('route','a')
  assert.match(test(),/345 ÷ 5 ＝ 69.*228 ÷ 3 ＝ 76/)
  assert(!folded())
  const trial=()=>{fire('dome-run');return result('rerun')}
  assert.match(trial(),/最多一位小数/)
  for(const value of ['-1','4.99','31']){pick('limit',value);assert.match(trial(),/最多一位小数/)}
  pick('after','b')
  pick('limit',6.4);assert.match(trial(),/13\.4 秒.*每张 76 点/)
  const limitInput=one(field('limit'))
  let keptInView=false
  limitInput.getBoundingClientRect=()=>({top:809,bottom:853,height:44})
  limitInput.scrollIntoView=options=>{keptInView=options.block==='center'}
  pick('limit',5.1);assert.match(trial(),/12\.1 秒.*每张 76 点/)
  assert(keptInView)
  delete limitInput.getBoundingClientRect
  delete limitInput.scrollIntoView
  pick('limit',4.9);assert.match(trial(),/12\.0 秒.*每张 57 点.*最慢/)
  pick('limit',5);pick('after','a');assert.match(trial(),/甲仍是 69 点/)
  pick('after','b');assert.match(trial(),/复测成立.*57 点.*03 号仍缺证/)
  click(field('p03'));assert(folded())
  assert.equal(result('batch')+result('rerun'),'')
  assert.equal(one(field('limit')).value,'')
  fire('dome-undo');assert(!folded())
  assert.match(result('rerun'),/复测成立/)
  assert.equal(one(field('limit')).value,'5')
  fire('dome-reset')
  assert.equal(document.activeElement,one('.pc-photo input'))
  assert(folded()&&disabled('dome-undo'))
  assert.equal(all('.pc-photo :checked').length,0)
  assert.equal(one(field('after')).value,'none')
  assert.equal(one(field('route')).value,'none')
}
const links=checkLinks(),runs=clocks(),cuts=handoff()
sources()
otherJob()
close()
console.log('2-2 passed:',runs,'schedules,',cuts,'handoffs, six original comparison rows, alternate proof and cutoff,',links,'anchors')
