'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {assert,one,all,click,change,inspect,close,document}=require('./harness.cjs')('Anth-17')
const get=id=>one('#ih-'+id)
const read=id=>get(id).textContent.replace(/\s+/g,' ').trim()
const pick=(id,val)=>change(get(id),val)
const tap=(...args)=>args.forEach(id=>click(get(id)))
const includes=(id,s)=>assert.ok(read(id).includes(s),id+' should show '+s+', got '+read(id))
const excludes=(id,s)=>assert.ok(!read(id).includes(s),id+' should not show '+s+', got '+read(id))
const reset=k=>{tap(k+'-reset');assert(get(k+'-undo').disabled);inspect()}
const fill=(cap,lean,guess)=>{pick('cap',cap);pick('route',lean);pick('guess',guess);tap('rerun')}

// Same class of interruption, different final answers. No information from a skipped stage.
includes('graph','交对 2/8，答错 2，中断 4')
includes('graph','1536 MiB');includes('graph','未执行')
excludes('graph','负号')
assert.equal(all('.ih-blocked').length,1)
assert.equal(all('.ih-wait').length,1)
assert.equal(get('receipt').textContent,'')
assert.equal(get('guess').value,'')
tap('rerun');includes('lab-msg','请先估');assert.equal(read('receipt'),'')
pick('cut',true);includes('ledger','2/4');includes('ledger','全算仍是 2/8 和 2/8')
pick('cut',false)
fill(1536,0,4)
includes('receipt','第 01 题中断 → 答错')
includes('receipt','第 02 题中断 → 交对')
includes('graph','负号')
pick('job',1);includes('graph','跨月的两天')
tap('keep')
const first=read('ledger')
pick('cap',2048)
assert.equal(read('ledger'),first)
pick('guess',3);tap('rerun')
includes('receipt','中断 2 → 1，交对 3/8 → 3/8')
includes('receipt','第 03 题中断 → 答错')
includes('ledger','参照 · 第 1 次推演')
tap('lab-undo');assert.equal(document.activeElement,get('rerun'))
assert.equal(read('ledger'),first)
assert.equal(get('guess').value,'3')
tap('rerun','keep')
fill(3072,0,3)
includes('receipt','逐题的交对、答错、中断三种结果都没变')
pick('job',3)
includes('graph','安装时申请 3584 MiB')
assert.equal(all('.ih-wait').length,2)
excludes('graph','用装好的')
tap('keep')
fill(3072,1,0);includes('receipt','只换了第 04 题')
includes('receipt','你猜 0 题，实际交对 4 题')
fill(4096,0,5)
includes('receipt','第 04 题中断 → 交对')
includes('receipt','第 05 题答错 → 交对')
tap('keep')
fill(0,0,6);includes('receipt','中断 0 → 0，交对 5/8 → 6/8')
includes('receipt','第 08 题答错 → 交对')
fill(0,0,6);includes('receipt','没有增加独立样本')
tap('keep')
fill(1024,1,2);includes('receipt','第 02 题交对 → 中断')
includes('receipt','不能把差异全算给内存')
excludes('receipt','第 04 题交对 →')
reset('lab')

// Independent outcome key, in the order printed on the eight test sheets.
const answers=[
  [1024,'SSSSWPPW','SSSPWPPW'],
  [1536,'W P S S W P P W','W P S P W P P W'],
  [2048,'WPWSWPPW','WPWPWPPW'],
  [3072,'WPWSWPPW','WPWPWPPW'],
  [4096,'WPWPPPPW','WPWPPPPW'],
  [0,'WPWPPPPP','WPWPPPPP']
]
for(const [cap,heavy,lean] of answers)for(const light of [0,1]){
  const expected=(light?lean:heavy).replace(/ /g,'')
  const count=k=>[...expected].filter(c=>c===k).length
  fill(cap,light,count('P'))
  includes('receipt','猜中了')
  includes('graph',`交对 ${count('P')}/8，答错 ${count('W')}，中断 ${count('S')}`)
  const codes=all('.ih-line:not(.ih-total)').map(e=>e.lastElementChild.textContent[0])
  assert.deepEqual(codes,[...expected].map(x=>({P:'✓',W:'○',S:'×'})[x]))
  pick('cut',true)
  includes('ledger',`当前 ${count('P')}/${8-count('S')}`)
  assert.equal(all('.ih-line:not(.ih-total)').filter(e=>e.lastElementChild.textContent==='剔除').length,count('S'))
  pick('cut',false)
  const native=get('job')
  for(let i=0;i<8;i++){
    pick('job',i)
    assert.equal(native,get('job'))
    includes('graph','· '+({P:'交对',W:'答错',S:'中断'})[expected[i]])
    assert.equal(all('.ih-blocked').length,Number(expected[i]==='S'))
    assert.equal(all('.ih-wait').length,expected[i]!=='S'?0:[1,1,0,2][i])
    assert.equal(all('.ih-ask,.ih-wait').length,3)
    assert.equal(all('.ih-ceil').length,Number(cap!==0))
    if(cap)assert.equal(parseFloat(one('.ih-ceil').style.bottom),cap/5120*100)
  }
}
reset('lab')
assert.equal(document.activeElement,get('job'))
assert.equal(get('cut').checked,false);assert.equal(get('cap').value,'1536')

// Recalculate paired intervals from an explicit sample of individual +/-1 differences.
function confidence(plus,minus){
  const x=[...Array(plus).fill(1),...Array(minus).fill(-1),...Array(1000-plus-minus).fill(0)]
  const mean=x.reduce((a,b)=>a+b)/x.length
  const variance=x.reduce((a,b)=>a+(b-mean)**2,0)/(x.length-1)
  return [-1,1].map(side=>100*(mean+side*1.96*Math.sqrt(variance/x.length)))
}
function checkBand(i,plus,minus){
  const [lo,hi]=confidence(plus,minus)
  const band=all('.ih-band')[i]
  const position=x=>(x+6)*10
  const closeTo=(x,y)=>assert(Math.abs(x-y)<1e-8,`${x} != ${y}`)
  closeTo(parseFloat(band.querySelector('i').style.left),position(lo))
  closeTo(parseFloat(band.querySelector('i').style.width),position(hi)-position(lo))
  closeTo(parseFloat(band.querySelector('b').style.left),position((plus-minus)/10))
}
checkBand(0,35,15)
assert.equal(all('.ih-band').length,1)
tap('large');includes('pair-msg','请先判断');assert.equal(read('breakdown'),'')
for(const order of [['large','small'],['small','large']]){
  reset('pair')
  for(const side of order){
    const small=side==='small'
    const node=get('pair-guess')
    pick('pair-guess',small?'new':'old');tap(side)
    assert.equal(node,get('pair-guess'))
    includes('pair-msg','结果和预判不同')
    includes('pair-msg',small?'630/1000':'670/1000')
    includes('breakdown',small?'在小机上换新版 −3':'在大机上换新版 +1')
    if(all('.ih-band').length===2)excludes('board',small?'670':'630')
  }
  assert.equal(all('.ih-band').length,3)
  checkBand(1,25,55);checkBand(2,35,25)
  includes('breakdown','只旧版交对 55 题，只新版交对 25 题')
  includes('breakdown','只旧版交对 25 题，只新版交对 35 题')
  includes('breakdown','旧版换机多 1 点，给新版换机多 5 点')
  const saved=read('breakdown')
  tap('pair-undo');assert.equal(document.activeElement,get(order[1]))
  assert.equal(all('.ih-band').length,2)
  tap(order[1]);assert.equal(read('breakdown'),saved)
  pick('pair-guess','old');tap('small')
  includes('pair-msg','猜中了');includes('pair-msg','样本没有增加')
  assert.equal(read('breakdown'),saved)
  pick('pair-guess','draw');tap('large');includes('pair-msg','结果和预判不同')
  assert.equal(read('breakdown'),saved)
}
reset('pair')

// Same observations, different delivery deadlines. Derive pass counts from the printed cells.
const shotCounts=t=>[0,1].map(i=>all('.ih-shot').filter((el,k)=>k%2===i&&el.textContent.includes('对')&&parseInt(el.textContent,10)<=t).length)
assert.deepEqual(shotCounts(6),[3,1]);assert.deepEqual(shotCounts(9),[3,3]);assert.deepEqual(shotCounts(12),[4,5])
const mark=(...cells)=>tap(...cells.map(k=>'shot-'+k))
const choose=(call,time)=>{pick('call',call);pick('time',time);tap('audit')}
tap('audit');includes('sky-msg','还缺原场胜负和试改时限')
mark(2,3)
choose('old',10)
includes('sky-msg','云隙的新版在第 8 秒');includes('sky-msg','两边都标了');includes('sky-msg','这个判断可以保留')
mark(3,11);tap('audit');includes('sky-msg','两边都没按时交对')
mark(11,0);tap('audit');includes('sky-msg','两边都合格')
mark(0);tap('audit');includes('sky-msg','还漏了 1 格')
mark(4);choose('new',9)
includes('sky-msg','请重新分开数');excludes('sky-msg','打平');includes('sky-msg','都标齐了')
choose('new',6);excludes('sky-msg','/7')
choose('new',10);excludes('sky-msg','赢家对调')
choose('old',9);includes('sky-msg','打平')
choose('old',12);includes('sky-msg','离原时限更近')
choose('old',6);includes('sky-msg','原时限没动')
choose('old',10);includes('sky-msg','底片、胜负和改约都对得上')
const quick=read('sky-msg')
pick('order',1);assert.equal(read('sky-msg'),'')
assert.equal(all('.ih-shot[aria-pressed=true]').length,0)
assert.equal(get('stars').style.getPropertyValue('--ih-clock'),'100%')
mark(7,9,12);choose('new',8)
includes('sky-msg','底片、胜负和改约都对得上')
includes('sky-msg','原来旧版 4/7，新版 5/7')
const slow=read('sky-msg')
pick('order',0);assert.equal(read('sky-msg'),quick)
tap('sky-undo');assert.equal(read('sky-msg'),slow)
assert.equal(document.activeElement,get('order'))
mark(7);assert.equal(read('sky-msg'),'')
tap('sky-undo');assert.equal(read('sky-msg'),slow);assert.equal(document.activeElement,get('shot-7'))
for(const mode of [0,1]){
  pick('order',mode)
  const nearest=mode?8:10
  for(let t=4;t<=12;t++){
    for(const choice of ['old','new','draw']){
      choose(choice,t)
      const [left,right]=shotCounts(t)
      const reveal=t!==(mode?12:6)&&choice===(mode?'new':'old')
      if(reveal)includes('sky-msg',`旧版 ${left}/7，新版 ${right}/7`)
      else assert.doesNotMatch(read('sky-msg'),/\/7|赢家对调|依旧领先|已经反转|也最少/)
      assert.equal(read('sky-msg').includes('底片、胜负和改约都对得上'),t===nearest&&choice===(mode?'new':'old'))
      assert.equal(read('sky-msg').includes('双方打平'),t===9&&reveal)
    }
  }
}
reset('sky')
assert.equal(get('order').value,'0')
assert.equal(all('.ih-shot[aria-pressed=true]').length,0)
assert.equal(read('sky-msg'),'')
assert.equal(get('call').value,'');assert.equal(get('time').value,'')
assert.equal(get('stars').style.getPropertyValue('--ih-clock'),'50%')
pick('order',1);assert.equal(read('sky-msg'),'');assert.equal(all('.ih-shot[aria-pressed=true]').length,0)
reset('sky')

const site=path.join(__dirname,'../../site')
for(const a of all('a')){
  const pathName=a.getAttribute('href')
  if(!pathName.startsWith('#')){assert(fs.existsSync(path.join(site,pathName)));continue}
  const [group,key,target,section]=pathName.slice(1).split('/')
  if(key==='Anth-17'&&get(target?.replace(/^ih-/,''))||key==='Anth-17'&&target==='experiment')continue
  assert(['source','learn'].includes(group))
  const id=group==='source'?key:key+'-'+target
  const anchor=group==='source'?target:section
  const source=fs.readFileSync(path.join(site,'library',id+'.js'),'utf8')
  assert(source.includes('"id":"'+anchor+'"')||source.includes('id=\\"'+anchor+'\\"'),'missing anchor '+pathName)
}
assert.equal(all('img').length,1)
assert.equal(all('a').find(x=>x.textContent.includes('MiniMax · 表 4')).getAttribute('href'),'#source/MiniMax/s3-1')
const img=one('img')
assert.deepEqual(fs.readFileSync(path.join(site,img.getAttribute('src'))),fs.readFileSync(path.join(site,'../raw/anthropic/assets/17-01.webp')))
close()
console.log('Anth-17 OK · 12 schedules, 96 traces, both matched comparisons, 54 deadline decisions and recovery')
