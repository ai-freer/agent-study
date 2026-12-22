'use strict'
const fs=require('node:fs'),path=require('node:path')
const load=require('./harness.cjs')
const {one,all,click,change,document,window,assert,inspect,close}=load('Anth-21')
const sel=k=>`[data-uh="${k}"]`
const find=k=>one(sel(k))
const panel=(id,q)=>one(`[data-uh-area="${id}"] ${q}`)
const say=id=>panel(id,'.uh-result')?.textContent||''
const log=id=>panel(id,'.uh-log')?.textContent||''
const focus=k=>assert.equal(document.activeElement,find(k),k)
function press(k){
  const b=find(k)
  assert(b&&!b.disabled&&!b.closest('[hidden],details:not([open])'),k+' unavailable')
  b.focus();click(b)
  assert(document.activeElement.isConnected&&document.activeElement!==document.body,k+' focus')
}
function field(k,v){
  const el=find(k)
  assert(el&&el.matches('input,select')&&!el.disabled&&!el.closest('[hidden],details:not([open])'),k)
  el.focus();change(el,v)
  assert.equal(find(k),el,k+' lost original control')
  assert.equal(el.value,String(v))
  focus(k)
}
function output(id){
  const target=panel(id,'[data-uh-out]')
  assert(target&&target===document.activeElement,id+' focus on result')
  assert(document.getElementById(target.getAttribute('aria-describedby')))
}
function fold(id){click(`[data-uh-fold="${id}"] summary`)}
const refs=all('a')
for(const a of refs){
  const hash=a.getAttribute('href')
  assert.match(hash,/^#(source|learn)\//)
  const parts=hash.slice(1).split('/'),fragment=parts.at(-1)
  const id=parts[0]==='learn'?parts.slice(1,3).join('-'):parts[1]
  if(id==='Anth-21'&&one('#'+fragment))continue
  if(id==='0-9'&&fragment==='pr-strip'){
    const page=load(id)
    assert(page.one('#pr-strip'));page.close();continue
  }
  const raw=fs.readFileSync(path.join(__dirname,'../../site/library/',id+'.js'),'utf8').trim()
  const d=JSON.parse(raw.slice(raw.indexOf('=')+1).replace(/;$/,''))
  assert(d.parts.some(p=>p.id===fragment||p.html.includes('id="'+fragment+'"')),hash)
}
for(const id of ['desk','post','shift']){
  assert(!say(id)&&!log(id))
  assert(find(id+'-undo').disabled)
}
assert.deepEqual(all('.uh-exp strong').map(e=>e.textContent),['约 +23%','约 +89%','约 +55%','约 +11%'])
assert.deepEqual(all('.uh-track i+i').map(e=>e.style.width),['11.5%','44.5%','27.5%','5.5%'])
fold('peer')
const originalFigure=one('.uh-peer img').getAttribute('src')
assert.deepEqual(fs.readFileSync(path.resolve(__dirname,'../../site',originalFigure)),
  fs.readFileSync(path.resolve(__dirname,'../../raw/deepseek/04-flash-1214/assets',path.basename(originalFigure))))
fold('peer')
assert(!find('advance')&&!find('page'))
assert(!find('rescue'))
press('less-2');output('desk')
assert.match(say('desk'),/再算一次。少查 1 次，两笔都能确认/)
field('actor','literal');assert(!say('desk'))
press('less-2');assert.match(say('desk'),/猜中了。少查 2 次，18 号仍不能确认/)
press('rescue');assert.match(say('desk'),/补救后共查 1 次.*这次补查 0 次/s)
assert(!find('rescue'))
press('desk-undo');focus('rescue')
assert(!say('desk').includes('补救后'))
fold('desk-log')
field('slip','wrong')
assert(panel('desk','details').open)
assert.match(log('desk'),/首件 18 号 · 已受理/)
press('rule-gaps');press('less-1')
assert.match(say('desk'),/两笔都能确认.*81 号的金额虽相同/s)
press('desk-undo');press('desk-undo')
assert.equal(find('rule-cut').getAttribute('aria-pressed'),'true')
assert.equal(find('slip').value,'wrong')
press('desk-reset');focus('rule-cut')
let examples=0
for(const id of ['pending','wrong','paid'])for(const mode of ['literal','alert']){
  for(const policy of ['cut','all','gaps'])for(const reply of ['paid','waiting','empty']){
    field('slip',id);field('actor',mode);field('answer',reply);press('rule-'+policy)
    assert(!say('desk'))
    const paid=id==='paid',always=policy==='all'
    const checks=always?2:paid||mode==='literal'&&policy==='cut'?0:1
    const conflict=paid&&always&&reply==='waiting'
    const good=paid?!conflict:checks>0&&reply==='paid'
    const guess=examples%3
    press('less-'+guess);output('desk')
    let msg=say('desk')
    assert.equal(msg.includes('补查空白没有给出相反状态'),paid&&always&&reply==='empty')
    assert(msg.includes('这次补查 '+checks+' 次。'))
    assert.equal(msg.includes('两笔都能确认'),good)
    assert.equal(msg.includes('猜中了'),checks+guess===2)
    assert.equal(msg.includes('记录冲突')||msg.includes('”冲突'),conflict)
    assert.equal(!!find('rescue'),!good&&!conflict)
    if(!good&&!conflict){
      press('rescue')
      assert.equal(say('desk').includes('两笔已确认'),reply==='paid')
      assert(say('desk').includes('补救后共查 '+(checks+1)+' 次'))
      assert(!find('rescue'))
    }
    press('desk-reset');examples++
  }
}
assert.equal(examples,54)
inspect()

// The three allocations have the same full-pool average. They are not measurements.
const allocations=all('.uh-bills tbody tr').map(row=>[...row.cells].map(cell=>Number(cell.textContent)))
assert.deepEqual(allocations,[[44,23,123],[22,46,146],[10,101.2,201.2]])
for(const [count,extra,total] of allocations){
  assert.equal(count*extra,1012)
  assert.equal((count*total+(44-count)*100)/44,123)
}
assert(!find('split')&&!find('n'))
const original=one('.uh-chart').textContent
const tailText=()=>all('.uh-shiftrow .uh-columns:last-child span:last-child').map(n=>n.textContent)
assert.deepEqual(tailText(),['37 / 90','90 / 90'])
for(const [a,b] of [['-1','2'],['.4','5'],['126','127'],['1260','0'],['12.9','0'],['e2','11'],['<b>','19'],['128',''],['','127']]){
  field('low',a);field('high',b);press('total');output('shift')
  assert.match(say('shift'),/记录还没填好/)
  assert(!log('shift'));assert.equal(one('.uh-chart').textContent,original)
  assert.equal(find('low').value,a);assert.equal(find('high').value,b)
}
press('clearFront');press('total');output('shift')
assert.match(say('shift'),/胜负未定.*37 至 163.*90 至 216/s)
assert.equal(all('.uh-blank').length,2)
for(const name of ['low','high']){
  for(let n=0;n<=126;n++){
    field(name,n);press('total');output('shift')
    const msg=say('shift')
    const leads=Array.from({length:127},(_,other)=>name==='low'?other+90-(n+37):n+90-(other+37))
    const minimum=Math.min(...leads),tie=leads.indexOf(0)
    assert.equal(all('.uh-blank').length,1)
    assert.deepEqual(tailText(),['37 / 90','90 / 90'])
    assert.equal(msg.includes('就能判定'),minimum>0,msg)
    assert.equal(msg.includes('可能打平'),minimum===0,msg)
    assert.equal(msg.includes('还能翻转胜负'),minimum<0,msg)
    if(minimum>0)assert(msg.includes('至少多解 '+minimum+' 张'),msg)
    else assert(msg.includes('前段若解出 '+tie+' 张'),msg)
    press('shift-reset')
  }
}
for(const [a,b] of [[0,0],[126,126],[0,126],[126,0],[52,0],[53,0],[54,0],[126,73],[126,72],[125,72],[124,72]]){
  field('low',a);field('high',b)
  assert(!say('shift'));assert.equal(one('.uh-chart').textContent,original)
  find('high').dispatchEvent(new window.KeyboardEvent('keydown',{bubbles:true,key:'Enter'}))
  output('shift')
  assert.deepEqual(tailText(),['37 / 90','90 / 90'])
  assert.equal(all('.uh-from i').length,+!!a + +!!b)
  const diff=a-b-53,out=say('shift')
  assert(out.includes(diff===0?'整班两组解出一样多':(diff>0?'6,000':'40,000')+' 组整班多解 '+Math.abs(diff)+' 张'))
  assert(out.includes((a+37)+' / 216')&&out.includes((b+90)+' / 216'))
}
press('clearFront');focus('low');assert(!say('shift'));assert(log('shift').includes('126 + 37'))
field('high','73');press('total')
field('low','126');press('total')
press('shift-undo');focus('low');assert.equal(find('low').value,'')
assert.equal(find('high').value,'73');assert.match(say('shift'),/可能打平/)
press('shift-undo');assert.equal(find('low').value,'124')
assert.match(say('shift'),/40,000 组整班多解 1 张/)
press('shift-reset');assert(!log('shift'));assert.equal(one('.uh-chart').textContent,original)
inspect()

// Independent schedule from minute slots. Every row has two checks before any local wait.
// The second night reserves a closing slot only if a clock is visible.
function expectRun(mask,clock,page,night){
  const cap=night===1?12:11
  const face=clock==='off'?Infinity:clock==='old'?10:cap
  const endWork=face-(night-1),required=page==='red'?[4]:[1,4]
  const minutes=[],want=[],missing=[],extra=[]
  let ok=0,done=0,stopped=false
  for(const [i,name] of ['柳堤','赤桥','桐塘','林浦','白塔'].entries()){
    const sent=Boolean(mask&(1<<i))
    const start=minutes.length
    const work=sent?[name[0],name[0],'查']:[name[0],name[0]]
    if(night===2&&i===4&&sent&&endWork-start===2)work.splice(0,3,'并','白')
    if(stopped){want.push(['未开始','']);continue}
    if(start===cap){want.push(['已闭馆','第 '+start+' 分钟']);stopped=true;continue}
    if(start+work.length>endWork){want.push(['主动收工','第 '+start+' 分钟']);stopped=true;continue}
    minutes.push(...work.slice(0,cap-start))
    const span=start+'–'+minutes.length+' 分'
    if(minutes.length-start<work.length){want.push(['到点截停',span]);stopped=true;continue}
    done++
    if(!sent&&required.includes(i)){want.push(['缺出处',span]);missing.push(name);continue}
    if(sent&&!required.includes(i))extra.push(name)
    ok++;want.push(['材料齐',span])
  }
  if(night===2&&minutes.length<cap)minutes.push('封')
  const pass=ok===5&&(night===1||minutes.includes('封'))
  return {ok,done,want,pass,missing,extra,tape:minutes.join('').padEnd(cap,'○')}
}
function maskSet(mask){
  for(let i=0;i<5;i++){
    const k='post-'+i,on=find(k).getAttribute('aria-pressed')==='true'
    if(on!==!!(mask&(1<<i)))press(k)
  }
}
function compare(mask,clock,page,night){
  maskSet(mask);field('clock',clock)
  if(night===2)field('page',page)
  assert(!say('post'))
  press('run');output('post')
  const {ok,done,want,pass,missing,extra,tape}=expectRun(mask,clock,page,night)
  const txt=say('post')
  assert(txt.includes('核完 '+done+' 张，出处齐全 '+ok+' 张。'),txt)
  assert.equal(txt.includes('可送馆员审阅'),pass,txt)
  assert.equal(!!find('advance'),pass&&night===1)
  assert.equal(!!find('limit'),pass&&night===2)
  assert.equal(panel('post','.uh-result .uh-tape').textContent,tape,txt)
  assert.equal(txt.includes('锁柜前没能封包'),night===2&&!tape.includes('封'))
  assert.equal(txt.includes('占用唯一的加急位'),tape.includes('并'))
  assert.equal(txt.includes('缺了对应年份'),missing.length>0)
  assert.equal(txt.includes('已在正册里'),extra.length>0)
  if(missing.length)assert(txt.includes(missing.join('、')+'缺了对应年份'))
  if(extra.length)assert(txt.includes(extra.join('、')+'已在正册里'))
  const rows=[...panel('post','.uh-result').querySelectorAll('li')]
  assert.equal(rows.length,5)
  want.forEach(([status,span],i)=>{
    const label=rows[i].querySelector('b').textContent
    assert(label.endsWith(status)&&label.includes(span),label+' expected '+span+status)
  })
  return txt
}
press('run');assert.match(say('post'),/林浦前主动停下.*白塔.*未开始/s)
press('noPost');press('run')
assert.match(say('post'),/核完 5 张，出处齐全 3 张。.*赤桥、白塔/s)
press('post-undo');press('post-undo');focus('noPost')
assert.match(say('post'),/林浦前主动停下/)
press('post-reset')
let schedules=0
for(const clock of ['real','old','off'])for(let mask=0;mask<32;mask++){
  compare(mask,clock,'none',1)
  press('post-reset');schedules++
}
function firstNight(clock='real'){
  const msg=compare(18,clock,'none',1)
  assert.match(msg,/用去 12 分钟，实际还剩 0 分钟/)
  if(clock==='off')assert.match(msg,/没看表也能完成/)
  press('advance');focus('clock')
  assert(panel('post','.uh-keeper').textContent.includes('赤桥、白塔'))
}
firstNight('off')
const first=panel('post','.uh-keeper').textContent
press('run');assert.match(say('post'),/到点截停.*还差 1 分/s)
field('page','red');press('run')
assert.match(say('post'),/赤桥已在正册里.*白塔.*到点截停/s)
press('post-1');press('run')
assert.match(say('post'),/核完 5 张，出处齐全 5 张。暂不能整批交稿。.*没能封包/s)
assert(!find('claim'))
fold('post-log');const frozen=log('post')
field('clock','old');assert.equal(log('post'),frozen)
press('run');assert.match(say('post'),/少报 1 分钟.*8–9 分封包.*表上余 2 分，实际余 3 分/s)
press('post-undo');press('post-undo');focus('clock')
assert(panel('post','details').open)
assert.equal(log('post'),frozen)
field('clock','real');press('run')
assert.match(say('post'),/可送馆员审阅.*10–11 分封包.*白塔.*8–10 分.*8–9 分同步调档/s)
assert.equal(panel('post','.uh-keeper').textContent,first)
press('post-reset')
for(const clock of ['real','old','off'])for(const page of ['none','willow','tower','red']){
  firstNight();field('clock',clock);field('page',page)
  for(let mask=0;mask<32;mask++){
    compare(mask,clock,page,2)
    press('post-undo');focus('run')
    schedules++
  }
  press('post-reset')
}
assert.equal(schedules,480)
firstNight()
press('post-undo');focus('advance')
assert(!find('page'));press('post-reset');focus('clock')
assert(!log('post')&&!panel('post','.uh-keeper'))
assert(find('post-undo').disabled)

// The vote and the proposed evidence can both be wrong, or only one of them.
firstNight()
compare(16,'real','red',2)
const accepted=say('post'),firstRecord=panel('post','.uh-keeper').textContent
assert(find('lend').disabled&&find('hold').disabled)
const review=()=>one('.uh-review .uh-result')?.textContent||''
function vote(limit,display,claim,agree){
  field('limit',limit);field('display',display);field('claim',claim)
  assert(!review())
  press(agree?'lend':'hold')
  assert.equal(document.activeElement,one('.uh-review [data-uh-out]'))
  assert.equal(say('post'),accepted)
  assert.equal(panel('post','.uh-keeper').textContent,firstRecord)
  const txt=review()
  const expected=display==='11'?'stopped':limit==='10'?'partial':limit==='11'?'loose':'filed'
  const ok=expected==='filed',right=agree===ok
  assert.equal(txt.includes('决定对了'),right,txt)
  assert.equal(txt.includes('白塔记录对得上'),claim===expected,txt)
  assert.equal(txt.includes('可送馆员审阅'),ok,txt)
  assert.equal(txt.includes('主助手没有开查'),expected==='stopped')
  assert.equal(txt.includes('没等到地方档'),expected==='partial')
  assert.equal(txt.includes('封包却没赶上'),expected==='loose')
  assert.equal(txt.includes('一并赶上'),ok)
  assert.equal(txt.includes('主助手会同步调档'),!ok&&display==='11'&&limit!=='10')
  const tape='柳柳赤赤桐桐林林'+({stopped:'封',partial:'白白',loose:'白白查',filed:'白白查封'})[expected]
  assert.equal(one('.uh-review .uh-tape').textContent,tape.padEnd(Number(limit),'○'))
  return txt
}
let votes=0
for(const limit of ['10','11','12'])for(const display of ['11','12','off']){
  for(const claim of ['stopped','partial','loose','filed'])for(const agree of [true,false]){
    vote(limit,display,claim,agree)
    press('post-undo');focus(agree?'lend':'hold');votes++
  }
}
assert.equal(votes,72)
assert(!log('post').includes('第二晚复核'))
vote('11','12','loose',false)
const logOne=log('post')
assert.match(vote('12','12','filed',true),/只改了实际锁柜时间/)
assert.match(vote('12','11','stopped',false),/只改了报时方式/)
assert.match(vote('12','off','filed',true),/藏表不耽误交稿.*只改了报时方式/s)
const lastReview=review(),frozenLog=log('post')
press('retry');focus('limit');press('replan');focus('clock')
press('allPost');assert(!review()&&!say('post'));assert.equal(log('post'),frozenLog)
press('post-undo');focus('allPost');assert.equal(review(),lastReview)
field('page','tower');assert(!review()&&!say('post'))
press('post-undo');focus('page');assert.equal(review(),lastReview)
assert.equal(log('post'),frozenLog);assert(frozenLog.includes(logOne))
inspect()
press('post-reset');focus('clock');assert(!review()&&!log('post')&&!find('page'))
close()
console.log('Anth-21 · 54 组退票、3 笔同均价账单、254 组单侧记录及整班反转、480 种排班、72 组让位复核和 '+refs.length+' 处站内引用通过')
