'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {one,all,document,window,assert,host,change,click,inspect,close}=require('./harness.cjs')('Anth-10')
const get=k=>one('#fg-'+k), text=k=>get(k).textContent.trim()
const has=(k,p)=>assert.match(text(k),p,k+' '+text(k))
const wrong=(k,p)=>assert.doesNotMatch(text(k),p,k+' '+text(k))
function active(k){
  const x=get(k)
  assert(x&&!x.disabled&&!x.closest('[hidden]'),k)
  x.focus()
  return x
}
function hit(...keys){
  for(const k of keys){
    click(active(k))
    const e=document.activeElement
    assert(e&&host.contains(e)&&!e.disabled&&!e.closest('[hidden]'),'focus '+k)
    if(['ends','whole','take','sendback','sign','check'].includes(k)||k.startsWith('vote-')){
      assert(e.matches('span.fg-lead[tabindex="-1"]')&&e.textContent.length<=22,'short feedback '+k)
      assert(e.closest('[role="status"][aria-atomic="true"]'),'complete live feedback '+k)
    }
  }
}
function set(k,v){
  const original=active(k)
  change(original,v)
  assert.equal(get(k),original,'same native element '+k)
  assert.equal(document.activeElement,original,'focus '+k)
  assert.equal(original.value,String(v),k)
}
const arrow=(node,key)=>node.dispatchEvent(new window.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}))
const blank=(...keys)=>keys.forEach(k=>assert.equal(text(k),'',k))
const root=path.resolve(__dirname,'../../site')
const references=all('a[href]')
for(const a of references){
  const [next,p,u,section]=a.hash.split('/')
  assert(['#source','#learn'].includes(next))
  const id=next==='#source'?p:p+'-'+u,part=section||u
  const js=fs.readFileSync(path.join(root,'library',id+'.js'),'utf8')
  const page=JSON.parse(js.slice(js.indexOf('=')+1).trim().replace(/;$/,''))
  assert(page.parts.some(x=>x.id===part||x.html.includes('id="'+part+'"')),a.hash)
}
for(const img of all('img')){
  assert(img.alt)
  const raw=img.getAttribute('src')
  assert.match(raw,/^local-media\/Anth-10\//)
  assert(fs.existsSync(path.join(root,raw)))
}
assert.deepEqual(all('section').map(n=>n.id),Array.from(window.studyFeatures['Anth-10'].menu,m=>m[0]))
assert.equal(all('img').length,2)
assert.equal(all('#fg-grid [tabindex="0"]').length,1)
blank('tile-result','tile-old','tape-result','tape-old','cuts-result','cuts-old','first','letter','second','accepted')
assert(get('revision').hidden&&get('moreslips').hidden)
assert.equal(all('[data-tile=goal]').length,9)
assert.equal(get('tile-undo').disabled,true)
assert.equal(all('.fg-seen').length,0)
assert(!host.textContent.includes('第二轮报告说'))
assert(!host.textContent.includes('松开鼠标时'))

// Same drawing, opposite decisions. Verify the old receipt survives switching versions.
hit('ends')
has('tile-result',/核 2 格.*放行。实铺 2\/9 格/)
assert.equal(all('[data-tile=gap]').length,7)
assert.deepEqual(all('[data-tile=brick]').map(b=>b.id),['fg-point-0','fg-point-10'])
hit('whole')
has('tile-result',/核 9 格.*退回/)
has('tile-old',/放行。实铺 2\/9/)
hit('revision')
blank('tile-result')
has('tile-old',/原稿.*退回。实铺 2\/9/)
hit('whole')
has('tile-result',/修订稿.*放行。实铺 9\/9/)
has('tile-old',/原稿.*退回。实铺 2\/9/)
hit('tile-undo','tile-undo')
has('tile-result',/原稿.*退回。实铺 2\/9/)
hit('tile-reset')
assert(get('revision').hidden)
assert.equal(document.activeElement,get('point-0'))
for(const [k,i] of [['ArrowLeft',0],['ArrowDown',4],['End',7],['ArrowRight',7],['Home',4],['ArrowUp',0]]){
  arrow(document.activeElement,k)
  assert.equal(document.activeElement,get('point-'+i))
}
hit('point-15')
assert(get('whole').disabled&&get('ends').disabled)
hit('point-0','whole')
has('tile-result',/D4 → A1.*2\/16/)
hit('point-2','point-2','ends')
has('tile-result',/C1 → C1.*1\/1/)
hit('tile-undo','tile-undo')
assert(get('whole').disabled)
hit('point-3','whole')
has('tile-result',/2\/2/)
hit('tile-reset')
for(const [x,y] of [[0,1],[1,0],[0,3],[0,12],[10,15],[13,13],[15,3],[3,12],[12,3],[5,14]]){
  hit('point-'+x,'point-'+y,'whole')
  const size=(Math.abs((x%4)-(y%4))+1)*(Math.abs(Math.floor(x/4)-Math.floor(y/4))+1)
  assert.equal(all('[data-tile=gap]').length,Math.max(0,size-2))
  assert.equal(text('tile-result').includes('退回'),size>2)
}
hit('tile-reset')
inspect()

// Independent arithmetic from the original seven amounts, including exact penny boundaries.
const caps=[46,7154,7478,11167,11476,12064,12470]
const minutes=[4.7,131.7,140.5,202.5,209.3,220.2,229.8]
const qa=[0,0,324,324,633,633,1039]
const px=n=>(n/100).toFixed(2)
assert.equal(get('limit').value,'114.31')
assert.equal(all('.fg-brow').length,7)
for(let i=0;i<7;i++){
  const row=get('line-'+i)
  assert.equal(row.querySelector('span:last-of-type').textContent,px(caps[i]))
  const bar=row.querySelector('i')
  assert(Math.abs((parseFloat(bar.style.left)+parseFloat(bar.style.width))*124.7-caps[i])<1e-6)
}
hit('vote-no')
has('tape-result',/证据不足.*[\s\S]*111\.67.*3\.24.*202\.5.*0\.45/)
wrong('tape-result',/麦克风却没有采集|第三轮/)
set('limit','114.75')
blank('tape-result')
has('tape-old',/114\.31/)
hit('vote-unknown')
has('tape-result',/判断有据.*[\s\S]*0\.01/)
hit('more')
assert.equal(get('limit').value,'114.76')
hit('vote-no')
has('tape-result',/判断有据。第二轮.*有反证/)
has('tape-old',/差 3\.09 美元.*QA 相差 3\.09 美元.*改变了判断/)
hit('tape-undo','tape-undo')
has('tape-result',/0\.01/)
assert.equal(get('limit').value,'114.75')
for(const key of ['mic','clip','final','mix','ear']){
  set('claim',key)
  for(const cents of [0,...caps.flatMap(n=>[n-1,n]),999999]){
    const covered=caps.filter(n=>n<=cents).length
    const verdict=key==='mic'&&covered>=5||key==='clip'&&covered>=3?'no':key==='mix'&&covered===7?'yes':'unknown'
    set('limit',px(cents))
    hit('vote-'+verdict)
    has('tape-result',/判断有据/)
    const t=text('tape-result')
    assert(t.includes('累计 '+px(caps[covered-1]||0)+' 美元，含 QA '+px(qa[covered-1]||0)+' 美元，共 '+(minutes[covered-1]||0)+' 分钟'))
    assert.equal(all('.fg-seen').length,covered)
    assert.equal(t.includes('第一轮　时间轴'),covered>=3)
    assert.equal(t.includes('第二轮　录音键'),covered>=5)
    assert.equal(t.includes('第三轮　账上'),covered===7)
    assert.equal(t.includes('8.3%'),covered===7)
  }
}
for(const bad of ['','-5','12.345','0x99','1e3','10000','99,90','￥124']){
  set('limit',bad);hit('vote-yes');has('tape-result',/未签/)
  assert(get('less').disabled&&get('more').disabled)
}
set('limit','0.00');hit('more')
assert.equal(get('limit').value,'0.46')
hit('less')
assert.equal(get('limit').value,'0.00')
assert.equal(document.activeElement,get('limit'))
set('limit','124.69');hit('more')
assert.equal(get('limit').value,'124.70')
assert.equal(document.activeElement,get('limit'))
set('claim','mix');hit('vote-yes');has('tape-result',/证据|判断有据/)
set('claim','final');hit('vote-yes');has('tape-result',/证据不足/);has('tape-old',/同一处/)
set('claim','ear');hit('vote-unknown');has('tape-result',/当时的 Claude 听不到/)
hit('tape-reset')
blank('tape-old','tape-result')
assert.equal(get('limit').value,'114.31')
assert.equal(get('claim').value,'mic')
inspect()


// Caption pairs. Changing one factor and changing several have different interpretations.
hit('take')
has('cuts-result',/预判吻合。发行方收下/)
has('cuts-result',/第一次试跑.*只改一项/)
assert.doesNotMatch(text('cuts-result'),/再放一次/)
hit('take')
has('cuts-result',/设置与留稿相同.*再放一次/)
const pinned=text('cuts-old')
set('split','one')
blank('strips','cuts-result')
hit('sendback')
has('cuts-result',/你猜退回。发行方收下。[\s\S]*救回/)
assert.equal(text('cuts-old'),pinned)
has('strips',/乙句 12 秒[\s\S]*已重做[\s\S]*乙句 10 秒/)
hit('seal')
has('cuts-result',/改留当前稿.*只改一项/)
assert.doesNotMatch(text('cuts-result'),/再放一次/)
assert.equal(document.activeElement,get('engine'))
set('review','off');hit('sendback')
has('cuts-result',/后一句晚了 2 秒.*[\s\S]*改变了发行方/)
set('plan','raw');hit('take')
has('cuts-result',/晚了 2 秒，缺带时码的台词表[\s\S]*改了 2 处/)
hit('seal')
set('plan','full');hit('sendback')
has('cuts-result',/两版都因字幕错位被退/)
hit('cuts-undo','cuts-undo','cuts-undo')
has('cuts-result',/改了 2 处/)
hit('cuts-reset')
assert.equal(get('engine').value,'a')
assert.equal(get('split').value,'two')
blank('strips','cuts-result','cuts-old')
let cutCount=0
for(const engine of ['a','b'])for(const plan of ['raw','full'])for(const split of ['one','two'])for(const review of ['on','off']){
  for(const [k,v] of Object.entries({engine,plan,split,review}))set(k,v)
  const shifted=engine==='a'&&split==='one',late=shifted&&review==='off',missing=plan==='raw'
  hit(late||missing?'sendback':'take')
  has('cuts-result',/预判吻合/)
  assert.equal(text('cuts-result').includes('原因是后一句晚了'),late)
  assert.equal(text('cuts-result').includes('缺带时码的台词表'),missing)
  assert.equal(text('strips').includes('已重做'),shifted&&!late)
  assert.deepEqual(all('#fg-strips .fg-clip').map(i=>parseFloat(i.style.left)),[25,shifted?75:62.5,25,late?75:62.5])
  cutCount++
}
assert.equal(cutCount,16)
hit('cuts-reset')
inspect()

// The two matched records are necessary independently of the decision.
hit('sign')
has('first',/选两份/)
hit('record-1','record-3')
set('decision','wait');hit('sign')
has('first',/旧模型.*另一种设备/)
assert(get('moreslips').hidden)
hit('record-1','record-3','record-2','record-0')
for(const v of ['go','keep']){
  set('decision',v);hit('sign');has('first',/配对可以保留/)
  assert(get('moreslips').hidden)
}
set('decision','wait')
hit('sign')
assert.equal(get('moreslips').hidden,false)
assert.equal(get('sign').disabled,true)
has('first',/初判已存/)
hit('check')
has('second',/整数/)
set('maximum','1.5')
set('newcall','wait')
set('cause','unit')
hit('check')
has('second',/整数/)
set('maximum','7')
hit('check')
has('second',/茶白/)
const base=text('accepted')
set('envelope','cotton')
assert.equal(get('cause').value,'')
assert.equal(get('newcall').value,'')
assert.equal(text('accepted'),base)
set('newcall','keep');set('cause','both')
hit('check')
has('second',/决定可以保留.*尚不支持/)
set('cause','time');set('maximum','8');hit('check')
has('second',/决定可以保留.*依据与信件相符.*24 分钟/)
set('newcall','go');set('maximum','7');hit('check')
has('second',/决定还需复核.*依据与信件相符.*上限可以保留/)
set('newcall','keep');hit('check')
has('second',/与逐段组同为 24 分钟/)
const envelopes={ruby:['wait','unit'],cotton:['keep','time'],wax:['keep','miss'],hemp:['go','both']}
let allRight=0,mixed=0,allWrong=0
for(const [letter,[goal,why]] of Object.entries(envelopes)){
  set('envelope',letter)
  for(const answer of ['wait','go','keep'])for(const basis of ['unit','time','miss','both','code'])for(const minutes of [6,7,8]){
    set('newcall',answer);set('cause',basis);set('maximum',String(minutes))
    hit('check')
    const mask=[answer===goal,basis===why,minutes===7],ok=mask.every(Boolean)
    const t=text('second')
    assert.equal(t.includes('最多用 7 整分钟'),ok,t)
    if(ok)allRight++
    else{
      if(mask.some(Boolean))mixed++
      else allWrong++
      assert.equal(t.includes('决定可以保留'),mask[0],t)
      assert.equal(t.includes('依据与信件相符'),mask[1],t)
      assert.equal(t.includes('分钟上限可以保留'),mask[2],t)
    }
  }
}
assert.deepEqual([allRight,mixed,allWrong],[4,112,64])
assert.equal(all('#fg-accepted p').length,4)
has('accepted',/盲辨|7\/8/)
hit('record-2')
assert.equal(get('moreslips').hidden,true)
blank('accepted','letter','first','second')
hit('band-undo')
assert.equal(all('#fg-accepted p').length,4)
assert.equal(get('envelope').value,'hemp')
hit('band-reset')
assert.equal(document.activeElement,get('record-0'))
assert.equal(get('band-undo').disabled,true)
blank('accepted','letter','first','second')
assert.equal(get('decision').value,'')
assert.equal(get('maximum').value,'')
assert.equal(all('.fg-slip[aria-pressed=true]').length,0)

// Four separate histories must survive one another. A detached page can be reattached.
hit('whole')
set('limit','124.7')
hit('vote-no','take','record-2','record-0')
set('decision','wait')
hit('sign')
const container=host.parentElement
host.remove();container.append(host)
hit('tape-reset')
has('tile-result',/2\/9/)
has('cuts-result',/发行方收下/)
has('first',/初判已存/)
for(const k of ['tile','cuts','band'])hit(k+'-reset')
for(const k of ['tile','tape','cuts','band'])assert.equal(get(k+'-undo').disabled,true)
blank('tile-result','tape-result','cuts-result','first','second')
close()
console.log('Anth-10 OK · '+references.length+' anchors · 7 bill boundaries × 5 claims · 16 subtitle runs · 180 wristband checks')

