'use strict'
const fs=require('node:fs'),path=require('node:path')
const {document,host,one,all,click,change,inspect,assert,close}=require('./harness.cjs')('2-6')
const scope=(id,sel)=>'[data-bm-unit="'+id+'"] '+sel
const get=(id,k)=>one(scope(id,'[data-bm="'+k+'"]'))
const area=(id,sel)=>one(scope(id,sel))?.textContent.trim()||''
const reply=id=>area(id,'.bm-response')
const has=(id,t)=>assert(reply(id).includes(t),t+' in '+reply(id))
const wait=(id,t)=>area(id,'.bm-body').includes(t)
const step=(id,...items)=>{
  for(const x of items){
    const [k,v]=x.split('='),el=get(id,k)
    assert(el&&!el.disabled&&!el.closest('[hidden]'),id+' '+x)
    el.focus()
    if(v!==undefined){
      if(el.value===v)continue
      change(el,v)
      assert.equal(get(id,k),el,'native select replaced '+x)
      assert.equal(el.value,v);assert.equal(document.activeElement,el)
    }else{
      click(el)
      assert(host.contains(document.activeElement),'focus lost '+x)
      if(k!=='undo'&&k!=='reset'){
        const title=one(scope(id,'.bm-response strong'))
        assert(title&&title===document.activeElement,k+' result must receive focus')
        assert.equal(document.getElementById(title.getAttribute('aria-describedby')),title.nextElementSibling)
      }
    }
  }
}
const route=new Set()
for(const a of all('a')){
  const [type,key,n,part]=a.hash.slice(1).split('/')
  const k=type==='source'?key:key+'-'+n
  const anchor=part||n
  const data=fs.readFileSync(path.join(__dirname,'../../site/library/'+k+'.js'),'utf8')
  const built=JSON.parse(data.slice(data.indexOf('{')).replace(/;\s*$/,''))
  assert(built.parts.some(p=>p.id===anchor||p.html.includes('id="'+anchor+'"'))||data.includes('"'+anchor+'"')||
      fs.readFileSync(path.join(__dirname,'../../site/features/'+k+'.js'),'utf8').includes('id="'+anchor+'"'),a.hash)
  route.add(a.hash)
}
assert.equal(route.size,all('a').length)
const read=(...a)=>step('read',...a),post=(...a)=>step('post',...a)
const count=(...a)=>step('count',...a),code=(...a)=>step('code',...a)
const summary=()=>area('read','.bm-stack')
assert.equal(all('.bm-leaf svg').length,3)
assert.equal(all('.bm-pin').length,0)
post('take');has('post','没有可交')
read('later');has('read','还差 200 张')
read('repeat','repeat')
assert.match(summary(),/300 行，去重后 100 张/)
read('cursor','later');has('read','还差 100 张')
assert.equal(all('.bm-pin').length,1)
read('cursor');assert.equal(all('.bm-pin').length,2)
read('later');has('read','东库三页已经读齐')
read('cursor');has('read','末页后面没有下一页')
read('west','east');has('read','东 136 已补');has('read','东 284')
post('take','collect','submit');has('post','签字在第 1 版，当前是第 2 版')
post('undo','sign','submit')
read('item','both')
post('stop','retry','check')
has('post','甲 001');has('post','西库保留旧书签')
assert(!area('post','.bm-wire').includes('西 09'))
post('next','take','sign','collect','submit','check')
has('post','确认本次未受理')
post('next','collect','submit');has('post','东、西两库可推进')
assert(area('post','.bm-wire').includes('西 09'))
post('reset')
let windows=0
for(const pages of [1,2,3])for(const west of ['unchecked','west','quiet','item'])for(const date of ['shop','machine'])for(const claim of ['no','east','both']){
  read('reset')
  for(let i=1;i<pages;i++)read('cursor')
  if(west!=='unchecked')read(west)
  read('calendar='+date,claim)
  const complete=west==='quiet'||west==='item'
  const pass=pages===3&&date==='shop'&&claim===(complete?'both':'east')
  assert.equal(!!one(scope('read','.bm-ink')),pass,[pages,west,date,claim].join())
  assert.equal(reply('read').includes('还差'),pages!==3)
  assert.equal(reply('read').includes('与快照'),date==='machine')
  if(pass){
    assert(!area('read','.bm-ink').includes('东 136'))
    assert.equal(area('read','.bm-ink').includes('西 09'),west==='item')
  }
  windows++
}
read('reset','cursor','cursor','quiet','both')
assert(wait('read','当前签样'))
read('west','both');assert(!wait('read','当前签样'));has('read','读取失败')
read('undo','undo');assert(wait('read','当前签样'));inspect()
// A fresh source can supersede a frozen draft before, never after, submission.
for(const from of ['item','quiet','west'])for(const to of ['item','quiet','west']){
  read('reset','cursor','cursor',from,from==='west'?'east':'both')
  post('reset','take','collect','sign')
  read(to,to==='west'?'east':'both')
  post('submit')
  if(from!==to){
    has('post','旧稿是');has('post','没有提交')
    post('undo','take','sign','submit');has('post','回执超时')
  }else has('post','回执超时')
  read(to==='quiet'?'item':'quiet')
  post('check');has('post','可推进到这份副本的取数位置')
  assert.equal(area('post','.bm-wire').includes('西 09'),to==='item')
  assert.equal(area('post','.bm-wire').includes('西库保留旧书签'),to==='west')
}
read('reset','cursor','cursor','quiet','both')
post('reset','take','sign','collect');read('calendar=machine')
post('submit');has('post','回执超时')
post('undo');read('reset');post('submit');has('post','不可复核')
let dispatches=0
for(const envelope of [0,1,2])for(const moment of [0,1,2])for(const action of ['remove','stop','pause']){
  post('reset')
  for(let i=0;i<envelope;i++)post('next')
  if(moment===0)post(action)
  post('collect')
  if(moment===1)post(action)
  post('submit')
  const accepted=moment===2||action==='pause'
  if(!accepted){
    has('post','没有提交给渠道')
    has('post',action==='stop'?'委托已撤回':'不具备发布资格')
    assert(!get('post','check'))
  }else{
    if(moment===2)post(action)
    if(envelope!==2){
      assert(wait('post','未决'))
      post('retry');has('post','未再次提交')
      post('check')
    }
    const result=area('post','.bm-wire')
    assert.equal(result.includes('确认未受理'),envelope===1)
    assert.equal(result.includes('可推进'),envelope!==1)
    assert.equal(result.includes('已取消'),action==='pause')
    assert(!get('post','submit'))
  }
  dispatches++
}
post('reset','move','sign');has('post','晚班群不在')
post('move','collect','submit');has('post','当前是第 3 版')
post('undo','stop','remove','submit')
for(const t of ['不具备','委托已撤回','签字在第 1 版'])has('post',t)
post('reset','collect','submit')
const pending=area('post','.bm-wire').replace('甲班','')
post('next','collect','submit')
assert.equal(pending,area('post','.bm-wire').replace('乙班',''))
post('reset');inspect()

assert.deepEqual(all('.bm-set .bm-rail b').map(x=>x.textContent),['8.5%','0.4%','6.6%','17%','1.8%','5.7%'])
assert.deepEqual(all('.bm-set small').map(x=>x.textContent.match(/[\d.]+/)[0]),['8.1','10.4','3.9'])
let streams=0
for(const operator of ['here','away'])for(let mask=0;mask<64;mask++){
  count('reset','person='+operator)
  let denied=0,continuous=0
  const ops=['good','false','stop','miss']
  for(let i=0;i<6;i++){
    const action=ops[(mask>>i&1)+2*(i%2)]
    const rejected=action==='false'||action==='stop'
    denied+=Number(rejected)
    continuous=rejected?continuous+1:0
    count(action)
    const stopped=denied===4||continuous===3
    assert.equal(all('.bm-pips .bm-dark').length,16+denied+continuous)
    assert.equal(!get('count','good'),stopped)
    if(action==='miss')has('count','独立收件限制挡下')
    if(stopped){
      has('count',operator==='here'?'转人工':'本轮终止')
      assert.equal(reply('count').includes('连续 3 次'),continuous===3)
      assert.equal(reply('count').includes('累计 20 次到线'),denied===4)
      count('undo');assert(get('count','stop'))
      break
    }
  }
  streams++
}
count('reset','stop','stop','stop')
has('count','连续 3 次到线');has('count','累计 19 次')
count('reset','false','good','stop','false','stop')
has('count','连续 3 次和累计 20 次到线')
count('reset','false','false','miss','stop','good','false')
has('count','连续拒绝 1 次');has('count','累计 20 次到线')
count('reset');inspect()

let judgements=0
const make=(a,b)=>{
  code('reset')
  for(const edit of [a,b])if(edit)code('rule='+edit,'edit')
}
function decide(expected,reason){
  // Test the correct pair and two one-sided mistakes.
  for(const [d,w] of [[expected,'done'],[expected==='wait'?'merge':'wait',reason],[expected,reason]]){
    code('decision='+d,'why='+w,'decide')
    const result=reply('code')
    if(w==='done')assert.match(result,/意见可用，依据对不上.*作者结束会话只说明他停手了/)
    else if(d!==expected)assert.match(result,/依据可以留/)
    else assert.match(result,expected==='merge'?/已经合并/:/交班可以成立/)
    judgements++
  }
}
for(const a of ['','cursor','distinct','polish'])for(const b of (a?['','cursor','distinct','polish']:[''])){
  make(a,b)
  code('test','review')
  decide('wait','version')
  code('finish')
  const patch=[b,a].find(x=>x&&x!=='polish')||'minute'
  const normal=patch==='minute'?100:300,retry=patch==='cursor'?400:patch==='minute'?200:normal
  assert(area('code','.bm-revs').includes('正常 '+normal+' 张　恢复后 '+retry+' 行 / '+normal+' 个单号'),JSON.stringify([a,b,patch,area('code','.bm-revs')]))
  decide(patch==='distinct'?'merge':b?'human':'revise',patch==='minute'?'pages':patch==='cursor'?'repeat':'both')
}
make('')
code('test','finish');decide('revise','repeat')
has('code','只读了 100 张');has('code','多写了 100 行')
make('distinct')
code('test','review','rule=polish','edit','finish')
has('code','报告留给旧版')
decide('wait','version')
code('test','finish')
decide('wait','review')
code('review')
decide('merge','both')
code('undo')
assert(get('code','decide'));assert(get('code','test').disabled)
code('reset','test','rule=cursor','edit','test','rule=distinct','edit','test','finish')
has('code','第 12 版');code('finish');has('code','第 13 版');code('finish');has('code','第 14 版')
decide('wait','review')
code('reset');read('reset')
code('decision=merge','why=done','decide')
has('code','不能证明试跑通过，也不能代替同事核准')
const reuse=(...a)=>step('reuse',...a)
let exceptions=0
for(const [proof,n] of Object.entries({word:0,old:0,some:1,both:2}))for(const owner of ['7','8']){
  for(const plan of ['none','one','two'])for(const call of ['hold','join']){
    reuse('reset','proof='+proof,'owner='+owner,'plan='+plan,'call='+call,'file')
    const msg=reply('reuse')
    const ready=proof==='both'&&owner==='8'
    const exact=plan===['none','one','two'][n]
    const ok=exact&&ready===(call==='join')
    assert.equal(msg.includes('这份交班单成立'),ok)
    if(ok){
      assert.equal(msg.includes('还不能合并'),!ready)
      assert.equal(msg.includes('只核准了第 7 版'),owner==='7')
      assert.equal(msg.includes('还缺 '+(2-n)+' 项'),n<2)
      assert.match(msg,{old:/没对照第 8 版/,word:/缺少本次独立对照/,some:/第 80 张/,both:/两项对照都覆盖了本版/}[proof])
    }else{
      assert.doesNotMatch(msg,/还不能合并|可以合并|多跑 [12] 项|两项对照都覆盖了本版|还缺 [12] 项/)
      const clash=plan!=='two'&&call==='join'
      const voteOk=!clash&&ready===(call==='join')
      if(voteOk)assert.match(msg,/合并决定可以保留/)
      else if(clash){
        assert.match(msg,/待跑的检查结果没回来.*一边重跑一边现在合并/)
        assert.doesNotMatch(msg,/合并决定可以保留/)
      }else if(call==='join'){
        assert.match(msg,/现在出库/)
        if(owner==='8'){
          assert.match(msg,/同事已核准第 8 版.*缺少本版独立试跑依据/)
          assert.doesNotMatch(msg,/谁对这次第 8 版签过字/)
        }else if(n===2){
          assert.match(msg,/两项对照已齐.*只核准了第 7 版.*谁对这次第 8 版签过字/)
        }else{
          assert.match(msg,/谁对这次第 8 版签过字.*只核准了第 7 版.*独立试跑/)
        }
      }else assert.match(msg,/先等会让稿件/)
      assert.match(msg,exact?/处理范围可以保留/:['none','one','two'].indexOf(plan)>n?/找不到对应证明/:/重复跑已有证明/)
      if(proof==='some'&&plan==='none'){
        assert.match(msg,/翻页的程序、配置和样本都没变.*不必连翻页一起重跑/)
        assert.doesNotMatch(msg,/旧卷的中断位置/)
      }
      if(proof==='some'&&plan==='two')assert.match(msg,/旧卷的中断位置.*恢复样本/)
      if(exact)assert.doesNotMatch(msg,/把单据上的输入逐项对回/)
    }
    const old=area('reuse','.bm-history')
    reuse('owner='+(owner==='8'?'7':'8'))
    assert.equal(get('reuse','call').value,'');assert.equal(get('reuse','plan').value,'')
    reuse('file');has('reuse','未签单')
    assert.equal(area('reuse','.bm-history'),old)
    reuse('undo','undo')
    assert.equal(reply('reuse'),msg)
    exceptions++
  }
}
reuse('reset')
assert.equal(exceptions,48)
inspect()
close()
console.log('2-6 OK',{windows,dispatches,streams,judgements,exceptions,links:route.size})
