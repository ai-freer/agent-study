'use strict'
const fs=require('node:fs'),path=require('node:path')
const open=require('./harness.cjs')
const site=path.resolve(__dirname,'../../site')
const tap=(k,v)=>'[data-'+k+'="'+v+'"]'
const field=(k,v)=>['[data-'+k+']',v]
const vote=b=>tap('press-vote',b?'use':'keep')
const proof=i=>tap('sleeve',i)
const numeric=n=>Number(n.replace(/[^\d.]/g,''))
;(async()=>{
 const c=await open('MiniMax')
 const {act,series,one,all,text,assert,document,window,go}=c
 const pressed=q=>one(q)?.getAttribute('aria-pressed')==='true'
 const expectFocus=q=>assert.equal(document.activeElement,one(q),'focus '+q)
 const markers=()=>all('[data-sleeve][aria-pressed=true]').map(n=>+n.dataset.sleeve)
 const calc=()=>text('.mmq-outcome')
 const reply=()=>text('.mm-proof-result')
 const charge=()=>text('.mma-calculation')
 const run=async(...steps)=>{await series(...steps);return reply()}
 const yes=vote(true),no=vote(false)
 const allLinks=()=>[...new Set(all('.mm-lesson a[href^="#"]').map(a=>a.hash))]
 const near=(a,b)=>assert(Math.abs(a-b)<.001,`${a} should match ${b}`)
 // Check chart coordinates against the printed ticks, independent of screen width.
 const scale=(selector,values)=>{
  const ticks=all(selector)
  assert.deepEqual(ticks.map(n=>Number(n.textContent.replace('−','-'))),values)
  const start=parseFloat(ticks[0].style.left),end=parseFloat(ticks.at(-1).style.left)
  assert(start>=5&&end<=95&&end>start,'outer labels need space inside the axis')
  const x=v=>start+(end-start)*(v-values[0])/(values.at(-1)-values[0])
  ticks.forEach((n,i)=>near(parseFloat(n.style.left),x(values[i])))
  return x
 }
 try{
  const intro=one('.mm-lesson')
  const ids=all('.mm-lesson>section').map(s=>s.id)
  for(const id of ['frontier','quality','context','pair','attention','reuse','transfer','decision','press','exhibits']){
   assert(ids.includes(id)&&one('a[href="#source/MiniMax/'+id+'"]'),'missing section '+id)
  }
  assert.equal(all('.mm-list [data-exhibit]').length,54)
  assert.equal(all('.mm-plot button[data-point]').length,7)
  assert(!text('.mm-offer-result')&&!calc()&&!reply())
  assert.match(text('.mm-compared'),/−57\.1%.*−0\.59/)
  const af=async(...steps)=>{await series(...steps);return text('.mm-offer-result')}
  assert.match(await af('[data-offer=yes]'),/只有用量/)
  assert.match(await af(field('final',true),field('mm-saving',56),'[data-offer=yes]'),/判断相符.*−0\.43/)
  assert.match(await af('[data-metric=w]','[data-offer=no]'),/判断相符.*只有均分/)
  assert.match(await af('[data-metric=r]','button[data-point=codex]',field('mm-saving',3),'[data-offer=yes]'),/再算.*2\.956%.*3\.0%/)
  assert.match(await af('[data-offer=no]'),/判断相符.*只有均分/)
  assert.match(await af('button[data-point=pi]','[data-offer=no]'),/负数.*多用/)
  expectFocus('.mm-offer-result strong')
  await act('[data-offer-reset]')
  assert(!text('.mm-offer-result')&&!one('[data-final]').checked)
  expectFocus('[data-metric=r]')
  assert.equal(one('[data-baseline]').value,'claude')
  // Every cell in table 15. Keep the cost fixed when using D.2's final Q.
  const printed={claude:[58.18,48.23,11.16],omp:[57.64,23.82,6.14],open:[56.96,25.70,6.04],
   codex:[56.90,21.31,5.03],ds:[56.87,24.01,6.03],pi:[54.19,17.35,4.21],hermes:[53.89,23.62,5.62]}
  for(const metric of ['r','w'])for(const full of [false,true]){
   const raw=metric==='r',cost=raw?20.68:5.01
   await series(tap('metric',metric),field('final',full))
   const x=scale('.mm-vgrid',raw?[15,20,25,30,35,40,45,50]:[4,5,6,7,8,9,10,11,12])
   near(parseFloat(one('.mm-node.is-target').style.left),x(cost))
   for(const [id,[q,r,w]] of Object.entries(printed)){
    await act('button'+tap('point',id))
    assert.equal(one('[data-baseline]').value,id)
    near(parseFloat(one('.mm-node.is-base').style.left),x(raw?r:w))
    const a=all('.mm-compared .mm-delta span').map(n=>n.textContent)
    assert.deepEqual(a,[(raw?r:w).toFixed(2)+'M → '+cost.toFixed(2)+'M',(full&&id==='pi'?53.99:q).toFixed(2)+'% → '+(full?'57.75':'57.59')+'%'])
    assert.equal(pressed('button'+tap('point',id)),true)
    if(full)assert.match(text('.mm-compared'),id==='claude'?/−3\.47, \+2\.61/:/没有给出/)
   }
  }
  await series(field('baseline','pi'),'[data-offer=no]','#frontier .mm-attempts > summary','#frontier .mm-more:first-of-type > summary')
  assert.match(text('.mm-compared'),/\+19\.0%.*\+3.76/)
  const rows=all('#frontier tbody tr'),columns=all('#frontier th[scope=col]').map(n=>n.textContent)
  assert.deepEqual(columns,['Harness','版本','得分 %','总量 B','原始 M','加权 M'])
  assert.equal(rows.length,8)
  const snapshots=rows.map(row=>{
   const data=Array.from(row.querySelectorAll('td'))
   assert.deepEqual(data.map(td=>td.querySelector('.mm-field').textContent),columns.slice(1))
   return [row.querySelector('th[scope=row]').textContent,...data.map(td=>td.lastChild.textContent)]
  })
  assert.deepEqual(snapshots[2],['MiniMax Code','0.8.0','57.59*','4.755','20.68','5.01'])
  assert.deepEqual(snapshots[5],['DeepSeek Harness','0.2.0-rc.2','56.87','5.522','24.01','6.03'])
  assert.deepEqual(snapshots[6],['pi','0.80.7','54.19*','3.991','17.35','4.21'])
  const axis=scale('.mmq-axis>div>span',[-6,0,6,12])
  near(parseFloat(one('figure.mmq').style.getPropertyValue('--mmq-zero')),axis(0))
  for(let i=0;i<4;i++){
   await act(tap('mmq-row',i))
   const [lo,point,hi,floor]=[[-.5,4.5,10.5,-5],[-1.1,2.7,7.9,-3],[-.2,2,4.7],[-4.6,-1.7,.7]][i]
   const row=one(tap('mmq-row',i)),ci=row.querySelector('.mmq-ci').style
   near(parseFloat(ci.left),axis(lo));near(100-parseFloat(ci.right),axis(hi))
   near(parseFloat(row.querySelector('.mmq-point').style.left),axis(point))
   if(floor!=null)near(parseFloat(row.querySelector('.mmq-limit').style.left),axis(floor))
   else assert(!row.querySelector('.mmq-limit'))
   assert.match(text('.mmq-summary'),i<2?/通过预设/:/质量未决/)
   assert(text('.mmq-reading').includes(['−5.0','−3.0','−0.2','−4.6'][i]))
  }
  assert.match(text('.mmq-reading'),/189 和 188.*完成/)
  await act('#quality > details:first-of-type > summary')
  // A shortcut that works on the complete WebArena run fails on OSWorld.
  for(const sheet of ['web','desk']){
   await act(field('sheet',sheet))
   for(let num=0;num<4;num++)for(let den=0;den<3;den++){
    await series(field('times',num),field('over',den),'[data-total]')
    expectFocus('.mmq-outcome strong')
    const n=sheet==='web'?num<3:num===2
    assert.match(calc(),n?(den===1?/算回了/:/乘数可留/):(den===1?/除数可留/:/都要重查/))
    if(n&&den===1)assert.match(calc(),sheet==='web'?/2\.44M.*1\.44M/:/201\.75M.*101\.92M.*93 题/)
    if(num===3)assert.match(calc(),sheet==='web'?/202 项.*M3\.1/:/189 轮/)
   }
  }
  assert.equal(all('.mmq-sheet li').length,24)
  await act('[data-total-reset]');expectFocus('[data-sheet]')
  assert(!calc()&&!all('.mmq-sheet li').length)
  await series(field('times',2),field('over',1),'[data-total]','.mmq-sheet summary')
  for(const full of [false,true]){
   await act(field('mm-background',full))
   for(let i=0;i<6;i++){
    await act(tap('replay',i))
    const bars=all('.mm-result .mm-bar b').map(n=>n.textContent)
    const expected=(full?['1.00×','未列','未列','未列','0.77×','0.77×†']:['1.00×','1.03×','0.92×','0.83×','0.74×','0.74×†'])[i]
    assert.equal(bars[1],expected)
    assert.equal(bars[2],['0.47','0.62','0.66','0.65','0.65','0.47'][i])
    assert.equal(all('.mm-result .mm-bar i').length,expected==='未列'?2:3)
    if(i===5)assert.match(text('.mm-result'),/答题阶段.*没有再次测量/)
   }
  }
  // Every integer step of the original model selector, both scoring rules.
  const candidates=[[658,228],[681,297],[688,363],[676,473],[689,573],[700,1287]]
  for(const permit of [true,false]){
   await act(field('allow',permit))
   const fieldQ=one('#mm-threshold')
   for(let t=650;t<=700;t++){
    fieldQ.value=t
    fieldQ.dispatchEvent(new window.Event('input',{bubbles:true}))
    const [wanted,cost]=candidates.find(([q],i)=>q>=t&&(permit||i>0))
    assert.equal(+one('.mm-costline.is-pick').dataset.q,wanted)
    assert.equal(text('.mm-pairing output'),(t/1000).toFixed(3))
    assert.equal(numeric(text('.mm-choice strong').split(' ')[0]),cost/100)
    assert.equal(all('.mm-costline.is-pick').length,1)
   }
  }
  await series(tap('q',658),field('allow',true),'#pair details summary')
  assert.match(text('.mm-choice'),/2\.28.*不同/)
  await act(tap('mm-extra',74))
  assert.match(charge(),/178\.06更少.*13\.70更多.*73 个整分钟/)
  await act(['#mma-add',73]);assert.match(charge(),/分钟 \/ 通过.*更少/)
  await act('.mma-flip')
  assert.match(text('.mma-details'),/35,927.*78,781/)
  await act('.mma-flip');assert.match(text('.mma-details'),/少通过 2 题/)
  const pairs=[[2,5],[4,6],[4,7],[6,7],[3,8]]
  const base={3:[[17071,14],[19033,14],[19033,14],[15275,13],[12779,15]],
              5:[[24668,14],[20443,15],[20443,15],[13634,13],[30567,15]]}
  const trial={3:[[6001,13],[15275,13],[11415,14],[11415,14],[26260,15]],
               5:[[7804,13],[13634,13],[10406,13],[10406,13],[11138,13]]}
  for(const k of [3,5]){
   await act(tap('mma-k',k))
   for(const [i,[before,after]] of pairs.entries()){
    await act(tap('mma-pair',i))
    assert.match(charge(),new RegExp('G'+before+' → G'+after))
    for(const t of [0,74,180]){
     await act(['#mma-add',t])
     const [minutes,num]=base[k][i],[now,count]=trial[k][i]
     const sign=v=>v<0?'更少':v>0?'更多':'相同'
     const keys=all('.mma-calculation>div>b').map(n=>n.textContent)
     assert.deepEqual(keys,[sign(now+t*100-minutes),sign((now+t*100)*num-minutes*count)])
    }
   }
  }
  await act('[data-mma-reset]');assert.equal(one('#mma-add').value,'0');expectFocus('[data-mma-k="5"]')
  await series('.mma-flip','[data-mm-extra="74"]','.mma-method summary')
  for(const n of [0,24,25,570,571,1000]){
   await act(['#mm-rate',n])
   for(const [i,h] of [285,12].entries()){
    const sum=all('.mm-reuse-result strong')[i].textContent
    assert.equal(Number(sum.replace('−','-').replaceAll(',','').split(' ')[0]),n*1000-h*2000)
   }
  }
  // Treat the integer comparison as authoritative even at visually close rates.
  for(const [n,d,side] of [[6,4000,'恰好打平'],[6,4100,'已经超过'],[5,4900,'已经超过'],[5,4700,'还没达到'],[600,1000,'已经超过'],[570,1000,'已经超过']]){
    await series(['#mm-rate',n],['#mm-saving',d])
    const notes=all('.mm-rate-check')
    assert.equal(notes.length,2)
    assert(notes[1].textContent.includes(side))
    for(const [i,h] of [285,12].entries()){
      const carry=h*2000
      const label=n*d===carry?'恰好打平':n*d>carry?'已经超过':'还没达到'
      assert(notes[i].textContent.includes(label))
      assert(notes[i].textContent.includes('第 '+(Math.floor(carry/d)+1).toLocaleString('en-US')+' 次'))
    }
    if(d===4100){
      assert.match(notes[1].textContent,/0\.05854%/)
      assert.equal(all('.mm-reuse-result strong')[1].textContent,'+600 τ')
      await act(['#mm-fixed',5000])
      assert.match(all('.mm-rate-check')[1].textContent,/已经超过/)
      assert.equal(all('.mm-reuse-result strong')[1].textContent,'−4,400 τ')
      await act(['#mm-fixed',0])
    }
  }
  await series(['#mm-rate',25],['#mm-saving',1800],['#mm-fixed',35000])
  for(let i=0;i<4;i++)await act(tap('mechanism',i))
  await series(tap('claim',0)+tap('kind',2),tap('claim',1)+tap('kind',1),tap('claim',2)+tap('kind',2))
  assert.match(text('.mm-count'),/3 \/ 3.*2 项/)
  await act('[data-rejudge]');assert.match(text('.mm-count'),/0 \/ 3/)
  for(let i=0;i<3;i++)await act(tap('claim',i)+tap('kind',i))
  assert.match(text('.mm-count'),/3 \/ 3.*3 项/)
  const reset='[data-press-reset]',undo='[data-press-undo]'
  assert(one(undo).disabled)
  assert.match(await run(yes),/都要重查.*2 张不符/)
  assert.doesNotMatch(reply(),/候鸟|晚车/)
  assert.match(await run(no),/建议可留.*重查/)
  assert.match(await run(proof(0),proof(1),no),/1 张不符.*1 张初样/)
  // Reproduce the 91 px proof at the lower edge. jsdom itself has no layout.
  const fifth=one(proof(4)),scrolls=[]
  fifth.getBoundingClientRect=()=>({top:window.innerHeight-89,bottom:window.innerHeight+2})
  fifth.scrollIntoView=opts=>scrolls.push(opts.block)
  await act(proof(4));expectFocus(proof(4))
  assert.deepEqual(scrolls,['center'])
  delete fifth.getBoundingClientRect;delete fifth.scrollIntoView
  assert.match(await run(yes),/建议和返工.*白花了 500/)
  assert.match(await run(proof(0),no),/校样改对了.*2\.4 τ/)
  assert.match(await run(yes),/校样和建议.*14,997\.6.*28 分钟/)
  assert.match(await run(tap('volume',1),no),/打平.*只改了全部请求数.*改变了建议/)
  assert.match(await run(tap('volume',1),no),/多用 2\.4 τ.*建议没变/)
  await series(undo,undo,undo,undo)
  assert.equal(one('#mm-volume').value,'999')
  assert.match(reply(),/14,997\.6/)
  assert.match(await run(field('press-prep',8),yes),/人工正好踩线.*建议没变/)
  assert.match(await run(field('press-prep',9),no),/人工超出 1.*改变了建议/)
  await act(field('press-edition',1))
  assert.deepEqual(markers(),[])
  assert.match(await run(proof(0),proof(3),proof(5),field('press-prep',6),['#mm-volume',791],yes),/节省|机器省下/)
  assert.match(reply(),/机器省下 1\.6 τ.*人工正好踩线.*同时动了/)
  assert.match(await run(tap('volume',1),no),/多用 0\.8 τ.*改变了建议/)
  await act('#press summary')
  assert.match(text('#press .mm-attempts'),/首版.*999 次请求/)
  for(const variant of [0,1]){
   await act(field('press-edition',variant))
   assert.deepEqual(markers(),variant?[0,3,5]:[1,4])
  }
  await act(yes)
  expectFocus('.mm-proof-result strong')
  const exhibits=all('.mm-list [data-exhibit]').map(n=>n.dataset.exhibit)
  for(const [i,id] of exhibits.entries()){
   const label=i<28?'表 '+(i+1):'图 '+(i-27)
   await act('.mm-list '+tap('exhibit',id))
   assert(one('dialog.mm-viewer').open)
   assert(text('.mm-viewer h2').startsWith(label+' '))
   const filename='local-figures/mm-'+id+'.png'
   assert.equal(one('.mm-viewer img').getAttribute('src'),filename)
   assert(fs.existsSync(path.join(site,filename)))
   const img=fs.readFileSync(path.join(site,filename))
   assert(img.toString('ascii',1,4)==='PNG'&&img.includes(Buffer.from('第 '+text('.mm-viewer .mm-vbar small').match(/第 (\d+) 页/)[1]+' 页')))
   one('.mm-viewer [data-dismiss]').click()
   assert(!one('dialog.mm-viewer').open)
  }
  for(const [method,area] of Object.entries({'29':'reuse','38':'decision',b2:'quality .mmq-reading',b3:'transfer',b4:'context','47':'frontier','50':'pair'})){
   await act('#'+area+' '+tap('method',method))
   for(const img of all('.mm-viewer img'))assert(fs.existsSync(path.join(site,img.getAttribute('src'))))
   one('.mm-viewer [data-dismiss]').click()
  }
  await series('[data-filter="f"]',['.mm-find input','表 7'])
  assert.equal(all('.mm-list button').length,0)
  await act('[data-clear]')
  await series('[data-filter="t"]',['.mm-find input','表１０'])
  assert.equal(all('.mm-list button').length,1)
  await act('.mm-list [data-exhibit=t10]')
  const panel=one('.mm-viewer')
  assert.equal(panel.querySelector('.mm-ref-link').hash,'#source/MiniMax/pair')
  panel.querySelector('[data-turn="1"]').click()
  assert.match(text('.mm-viewer h2'),/^表 11 /)
  panel.dispatchEvent(new window.KeyboardEvent('keydown',{key:'ArrowLeft'}))
  assert.match(text('.mm-viewer h2'),/^表 10 /)
  panel.querySelector('[data-z=more]').click()
  assert.equal(panel.querySelector('img').style.width,'150%')
  panel.querySelector('[data-dismiss]').click()
  await act('#connections details:first-of-type summary')
  const readState=()=>({
   text:text('.mm-lesson'),details:all('article details:not(.mobi)').map(n=>n.open),
   fields:all('.mm-lesson input,.mm-lesson select').map(n=>[n.value,n.checked,n.getAttribute('aria-valuetext')]),
   states:all('.mm-lesson [aria-pressed]').map(n=>n.getAttribute('aria-pressed'))
  })
  const before=readState(),links=allLinks()
  for(const url of ['#source/MiniMax/full',...links.filter(url=>!ids.includes(url.split('/').at(-1)))]){
   await go(url);assert(!one('.mm-viewer'))
   if(!url.endsWith('/full'))assert(document.getElementById(url.split('/').at(-1)),url)
   await go('#source/MiniMax/press')
   assert(one('.mm-lesson')===intro)
   assert.deepEqual(readState(),before,'round trip '+url)
   assert.equal(all('.mm-viewer').length,1)
  }
  await act('.mm-recent')
  assert.equal(one('.mm-viewer img').style.width,'150%')
  one('.mm-viewer [data-dismiss]').click()
  await act(undo)
  assert(!reply())
  await act(reset);expectFocus('[data-press-edition]')
  assert(one(undo).disabled&&!reply()&&!all('#press .mm-attempts li').length)
  assert.deepEqual(markers(),[])
  await series('[data-restart]','[data-clear]')
  assert.equal(one('#mm-rate').value,'100')
  assert.equal(all('.mm-list button').length,54)
  console.log('MiniMax OK · 28 组横评、24 条算式、12 次回放、102 个配对条件、30 项复查、两批校样、54 张展品与 7 处摘录、跨篇恢复')
 }finally{c.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
