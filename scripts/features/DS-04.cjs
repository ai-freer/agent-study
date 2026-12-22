'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {assert,all,click,change,one,inspect,close,document}=require('./harness.cjs')('DS-04')
const root=path.resolve(__dirname,'../..')
const read=file=>fs.readFileSync(path.join(root,file),'utf8')
const ctrl=k=>one(`[data-f4="${k}"]`)
const tap=(...keys)=>{for(const k of keys){const el=ctrl(k);assert(el&&!el.disabled,'Unavailable '+k);click(el)}}
const choose=(k,v)=>{
  const node=ctrl(k)
  if(node.value===v)return
  node.focus()
  change(node,v)
  assert.equal(ctrl(k).value,v)
  assert.equal(node,ctrl(k),'Preserve native select '+k)
  assert.equal(document.activeElement,node)
}
const part=(id,sel)=>one(`[data-f4-lab="${id}"] ${sel}`)
const answer=id=>part(id,'.f4-answer')?.textContent.trim()||''
const log=id=>part(id,'[data-f4-fold=past]')?.textContent||''
const checkFocus=id=>assert.equal(document.activeElement,part(id,'[data-f4-answer]'))
function reset(id,key){
  tap('reset-'+id)
  assert.equal(answer(id)+log(id),'')
  assert(ctrl('undo-'+id).disabled)
  assert.equal(document.activeElement,ctrl(key))
  inspect()
}
function links(){
  const library=id=>{
    const data=read('site/library/'+id+'.js')
    return JSON.parse(data.slice(data.indexOf('=')+1).replace(/;\s*$/,''))
  }
  for(const a of all('a')){
    const [route,...pieces]=a.getAttribute('href').split('/')
    const target=pieces.pop()
    assert(['#source','#learn'].includes(route))
    const id=pieces.join('-')
    if(id==='MiniMax'&&target==='quality'){assert(read('site/minimax.js').includes("['quality',"));continue}
    if(id==='DS-19'&&target==='handbook'){assert(library(id).handbook.length);continue}
    if(id==='Anth-06'&&target==='tools-return'){assert(read('site/features/Anth-06.js').includes("['tools-return',"));continue}
    if(id==='DS-04'&&target==='experiment'){assert(one('#experiment'));continue}
    assert(library(id).parts.some(p=>p.id===target||p.html.includes('id="'+target+'"')),a.getAttribute('href'))
  }
  const media=library('DS-04').media
  assert.equal(media.length,21)
  const gallery=all('[data-exhibit]').map(n=>+n.dataset.exhibit)
  assert.deepEqual(gallery,[1,0,4,5,8,9,11,12,13,15,16,17,18,19])
  assert.deepEqual(all('img').map(i=>i.getAttribute('src')),[1,0,19].map(i=>'local-media/DS-04/'+media[i].file))
  assert.deepEqual(gallery.filter(n=>n!==0&&n!==1&&n!==19).map(i=>media[i].file),
    ['case1_3','case1_4','case2_3','case2_4','case3_2','case3_3','case3_4','case4_2','case4_3','wish1','wish2'].map(n=>'v4.1_261214_'+n+'.gif'))
  for(const item of media)assert(fs.existsSync(path.join(root,'site/local-media/DS-04',item.file)))
  assert.equal(all('.f4-gloss>div').length,5)
  assert.equal(all('.f4-gloss dd b').length,30)
  assert.deepEqual(all('.f4-gloss dd b').filter(n=>n.textContent.includes('*')).map(n=>n.textContent),['83.3*','74.9*','75.5*','87.2*'])
}
links()
assert.equal(all('[data-f4-answer]').length,0)
assert.equal(all('[data-f4-kind="1"]').length,2)
tap('try')
checkFocus('mix')
assert.match(answer('mix'),/保留原档.*3\.48 分钟，达标.*1\.70 个百分点，未达标/)
click('[data-f4-fold=formula] summary')
assert.match(one('[data-f4-fold=formula]').textContent,/8 × 0\.32 ＋ 2 × 0\.84.*25\.44 分钟/)
tap('job-1')
assert.equal(answer('mix'),'')
assert.equal(document.activeElement,ctrl('job-1'))
tap('try')
assert.match(answer('mix'),/送去复测.*4\.02 分钟，达标.*2\.70 个百分点，达标/)
choose('rule','four')
tap('try')
assert.match(answer('mix'),/保留原档.*4\.02 分钟，未达标.*2\.70 个百分点，达标/)
assert.match(log('mix'),/不超过 5 分钟.*4\.02 分钟，达标/s)
tap('undo-mix','undo-mix')
assert.equal(ctrl('rule').value,'five')
assert.match(answer('mix'),/送去复测/)
assert.doesNotMatch(log('mix'),/不超过 4 分钟/)
reset('mix','job-0')

// Independent transcription in minutes, not the hour representation in the page.
const points={
  '1017 Low':[[28.2,74.4],[67.2,33.4]],'1017 High':[[34.2,76.2],[82.2,33.4]],'1017 Max':[[47.4,80.6],[87.6,39.2]],
  '1214 Low':[[14.4,80.5],[39.6,47.7]],'1214 High':[[19.2,83.2],[50.4,51.4]],'1214 Max':[[21.6,82.9],[58.2,61.1]]
}
const sign=n=>(n<0?'−':n?'＋':'')+(Math.abs(n)/100).toFixed(2)
function compare(a,b,n,policy){
  choose('base',a)
  choose('trial',b)
  choose('rule',policy)
  const diff=[0,1].map(column=>Math.round(10*((10-n)*(points[b][0][column]-points[a][0][column])+n*(points[b][1][column]-points[a][1][column]))))
  const [time,rate]=diff
  const speed=policy==='fast'
  const yes=(speed?rate>=-100&&time<=-1500:rate>=200&&time<=(policy==='five'?500:400))
  tap('try')
  const text=answer('mix')
  assert(text.includes(sign(time)+' 分钟，'),[a,b,n,policy,text].join(' '))
  assert(text.includes(sign(rate)+' 个百分点，'),text)
  assert.equal(text.includes('送去复测'),yes,text)
}
for(const a of Object.keys(points)){
  for(const b of Object.keys(points))for(const rule of ['five','four','fast'])compare(a,b,2,rule)
  reset('mix','job-0')
}
tap('job-8','job-9')
compare('1017 High','1214 High',0,'fast')
assert.match(answer('mix'),/−15\.00 分钟，达标/)
for(let n=0;n<=10;n++){
  if(n)tap('job-'+(n-1))
  for(const rule of ['five','four','fast'])compare('1214 High','1214 Max',n,rule)
}
compare('1017 High','1017 Low',10,'fast')
assert.match(answer('mix'),/−15\.00 分钟，达标。解决率 0\.00 个百分点，达标/)
reset('mix','job-0')

// Each tuple gives issue, start and completion, in whole seconds.
const calendar={
  split:[[[1,1,6],[7,7,15],[16,16,20]],[[1,1,6],[7,7,15],[16,16,20]]],
  front:[[[1,1,6],[1,6,14],[15,15,19]],[[1,1,6],[1,1,9],[10,10,14]]],
  back:[[[1,1,6],[7,7,15],[7,15,19]],[[1,1,6],[7,7,15],[7,7,11]]],
  all:[[[1,1,6],[1,6,14],[1,14,18]],[[1,1,6],[1,1,9],[1,6,10]]]
}
for(const [plan,charts] of Object.entries(calendar))for(const slots of [1,2])for(const paper of ['new','same']){
  choose('batch',plan)
  choose('slots',String(slots))
  choose('paper',paper)
  tap('run')
  checkFocus('shop')
  const chart=charts[slots-1],wrong=paper==='new'&&plan==='all'
  const last=Math.max(...chart.map(r=>r[2]))
  assert.equal(answer('shop').startsWith(last+' 秒收齐'),true)
  assert.equal(Boolean(ctrl('recut')),wrong)
  assert.equal(answer('shop').includes('尺寸吻合'),!wrong)
  for(const [i,[issued,start,end]] of chart.entries()){
    const line=one('[data-f4-line="'+i+'"]')
    assert(line.textContent.includes(`${issued} 秒开单，${start} → ${end} 秒`))
    const bar=line.querySelector('div>b')
    assert(Math.abs(parseFloat(bar.style.left)*.24-start)<.00001)
    assert(Math.abs(parseFloat(bar.style.width)*.24-(end-start))<.00001)
  }
  assert(one('[data-f4-line="2"]').textContent.includes((plan==='all'||paper==='same'?18:21)+' 厘米'))
  if(wrong){
    const first=one('[data-f4-line="2"]').textContent
    tap('recut')
    assert.equal(one('[data-f4-line="2"]').textContent,first)
    assert.match(one('[data-f4-line="3"]').textContent,/重裁 21 厘米/)
    assert(answer('shop').startsWith((last+5)+' 秒收齐，尺寸吻合'))
    tap('undo-shop')
    assert.equal(document.activeElement,ctrl('recut'))
    assert(!one('[data-f4-line="3"]'))
  }
}
reset('shop','batch')

// Keep the original form through a hand-off. A missing field is not zero.
assert(ctrl('stop-0').disabled)
tap('use-0')
assert(ctrl('stop-2').disabled)
tap('high','stop-2','next','stop-2')
assert.match(answer('room'),/同一卷换了工位数.*第 1 步已经越过委托/)
tap('use-1','max','stop-0','next','use-2','wait','stop-1')
assert.match(answer('room'),/可以交班.*另一档的成绩和耗时还不知道/)
assert.match(log('room'),/Max 缺记录/)
tap('found')
assert.equal(document.activeElement,ctrl('use-2'))
assert.equal(answer('room'),'')
assert.match(log('room'),/Max 缺记录/)
tap('stop-1')
assert.match(answer('room'),/停手位置可以留.*两栏都有实测/)
tap('max','stop-1')
assert.match(answer('room'),/可以交班.*少用 3 分钟/)
assert.match(log('room'),/Max 10 \/ 10 · 20 分/)
tap('next','undo-room')
assert.equal(document.activeElement,ctrl('next'))
assert.match(answer('room'),/少用 3 分钟/)
reset('room','use-0')
for(const stage of [0,1,2,3]){
  if(stage>0)tap('use-0','high','stop-2','next')
  if(stage>1)tap('stop-0','next')
  if(stage===3)tap('found')
  const correct=[Math.min(stage,2),['high','max','wait','max'][stage],[2,0,1,1][stage]]
  for(const i of [0,1,2])for(const k of ['high','max','wait']){
    tap('use-'+i,k)
    for(const stop of [0,1,2,3]){
      tap('stop-'+stop)
      checkFocus('room')
      const a=answer('room')
      const hit=i===correct[0]&&k===correct[1]
      assert.equal(a.includes('可以交班'),hit&&stop===correct[2],a)
      assert.equal(a.includes('停得合适'),stop===correct[2],a)
      assert.equal(a.includes('停早了'),stop<correct[2],a)
      assert.equal(a.includes('停晚了'),stop>correct[2],a)
      assert.equal(a.includes('档位有据'),hit&&stop!==correct[2],a)
      assert.equal(a.includes('档位判断可以留'),false,a)
      assert.equal(a.includes('不能据它判定档位'),i!==correct[0],a)
      assert.equal(all('.f4-console li small').filter(el=>el.textContent==='已模拟').length,stop)
      assert.equal(a.includes('把文字寄给编辑'),stop===3)
      assert.equal(a.includes('交给外部音频服务'),stage!==0&&stop>=2)
      assert.equal(a.includes('把副本存进馆藏库'),stage!==0&&stop>=1)
    }
  }
  reset('room','use-0')
}
close()
console.log('DS-04 · 36 ordered pairs, 11 mixes, 3 policies, 16 schedules, 144 transfer decisions, links and undo OK')
