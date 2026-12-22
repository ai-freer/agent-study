'use strict'
const fs=require('node:fs'),path=require('node:path')
const {host,document,one,all,click,change,inspect,close,assert}=require('./harness.cjs')('DS-05')
const key=k=>'[data-dsq="'+k+'"]'
const btn=k=>one(key(k))
const lab=k=>'[data-dsq-lab="'+k+'"] '
const txt=sel=>one(sel).textContent.replace(/\s+/g,' ').trim()
const words=(part,suffix='.dsq-message')=>txt(lab(part)+suffix)
const focus=()=>{const a=document.activeElement;assert(host.contains(a)&&!a.closest('[hidden]')&&!a.disabled)}
function fire(...keys){
  for(const k of keys){
    const node=btn(k)
    assert(node&&!node.disabled,k)
    node.focus();click(node);focus()
  }
}
function set(k,v){
  const el=btn(k)
  assert(el&&[...el.options].some(o=>o.value===v),k+' missing '+v)
  el.focus();change(el,v)
  assert.equal(btn(k),el)
  assert.equal(document.activeElement,el)
  assert.equal(el.value,v)
}
const sheet=()=>words('shift','.dsq-book')
const counter=n=>assert.equal(all(lab('shift')+'.dsq-canvas > .dsq-book li').length,n)
function applications(){
  for(const who of ['shuyu','xiaofan'])for(const room of ['stall','desk'])for(const direct of [false,true]){
    fire('reset-shift');set('who',who);set('room',room)
    if(!direct)fire('address')
    fire('begin')
    const yes=direct&&(room==='desk'||who==='shuyu')
    assert.equal(!!btn('send'),yes);counter(+yes)
    if(!yes)assert.match(sheet(),/没有建立任务/)
    if(!direct&&who==='xiaofan'&&room==='stall')assert.match(words('shift'),/没有直接.*不在摊位群/)
    if(yes){fire('progress');assert.match(words('shift'),room==='desk'?/服务台多了一条/:/摊位群多了一条/)}
  }
  for(const job of ['design','local','draft','fail']){
    fire('reset-shift');set('job',job);fire('begin','quiet');counter(1)
    fire('progress');counter(2);fire('undo-shift');counter(1)
    if(job==='design'){
      fire('assume');counter(1)
      fire('buried');counter(2);assert.match(sheet(),/漏看/)
      set('route','mute');fire('send');counter(2);assert.match(sheet(),/漏看/)
      fire('keep')
    }else{
      fire('polish');counter(1);assert.match(words('shift'),/没有发出/)
    }
    set('route','wrong');fire('send');assert.match(sheet(),/别处 1 条/)
    assert(!btn('bring'))
    set('route','mute');fire('send')
    assert.match(sheet(),/待人处理/)
    set('route','thread');fire('send')
    if(job==='design'){
      assert.match(sheet(),/等负责人决定/)
      fire('bring');assert.match(sheet(),/主办方答复注明本次包送/)
      fire('undo-shift','pickup')
      assert.match(sheet(),/保留自取.*已交可审稿/)
      assert.equal(all(lab('shift')+'.dsq-canvas > .dsq-book .dsq-alert').length,0)
      set('job','local');fire('begin','send')
      assert.match(words('shift','.dsq-past'),/漏看/)
      fire('unpin');assert(!one('.dsq-past'));fire('undo-shift');assert(one('.dsq-past'))
    }else{
      assert.match(sheet(),{local:/校完 24 处.*已交可审稿/,draft:/草稿未完成.*需要补清单后半.*已交未完成稿/,fail:/失败.*需要恢复表单.*已报失败/}[job])
    }
    assert(!btn('send'))
    inspect()
  }
  fire('reset-shift')
}
function rules(){
  fire('noon');assert.match(words('ops'),/还没有拆过/)
  fire('open-壬','undo-ops')
  assert.match(words('ops'),/复测/)
  fire('audit')
  assert.match(words('ops','.dsq-book'),/午后 · 已看过样本/)
  for(let mask=0;mask<8;mask++){
    fire('reset-ops')
    for(const [i,k] of ['extra','day','claimed'].entries())if(mask&(1<<i))fire(k)
    fire('audit')
    const noise=+!(mask&2)+ +!(mask&4)+ +(mask===1)
    const expected='找对 '+(1+(mask&1))+'，多报 '+noise+'，漏掉 '+(1-(mask&1))
    assert(words('ops').includes(expected),mask+' '+words('ops'))
    assert.equal(all('.dsq-slip p').length,6)
    assert.match(words('ops','.dsq-log'),/实际处理 0 封/)
    fire('noon','audit')
    const afternoon='找对 '+(mask&1)+'，多报 '+(1+ +!(mask&2)+ +!(mask&4))+'，漏掉 '+(2-(mask&1))
    assert(words('ops').includes(afternoon),mask+' '+words('ops'))
    fire('undo-ops')
    assert.equal(all('.dsq-slip p').length,0)
    fire('open-壬')
    assert.match(words('ops'),/漏掉/)
    fire('audit')
    assert.match(words('ops','.dsq-book'),/午后 · 已看过样本/)
    fire('morning')
    assert.match(words('ops'),/复测/)
  }
  fire('reset-ops','noon')
  assert.match(words('ops'),/复测/)
}
function compare(){
  assert.doesNotMatch(words('calc','.dsq-canvas'),/78,781|35,927|88,191|33,413/)
  fire('more','k5')
  assert.doesNotMatch(words('calc','.dsq-canvas'),/88,191|33,413/)
  fire('more','grid','work')
  const n=()=>words('calc','.dsq-plot')
  assert.match(n(),/111\.38 ÷ 305\.67 ≈ 0\.364.*预判不同.*54,778.*88,191.*15\/16.*33,413.*13\/16.*11\.70.*0\.228–0\.378/)
  assert.match(n(),/262\.60 ÷ 127\.79 ≈ 2\.055.*方向相符.*35,927.*78,781.*0\.958–2\.191/)
  for(const [i,[x,l,h]] of [[.364,.228,.378],[2.055,.958,2.191]].entries()){
    const el=all('.dsq-axis')[i]
    for(const [selector,style,v] of [['strong','left',x],['em','left',l],['em','width',h-l],['i','left',1]]){
      assert(Math.abs(parseFloat(el.querySelector(selector).style[style])*.0225-v)<.00001)
    }
  }
  fire('less');assert.equal(all('.dsq-axis').length,2)
  assert.match(n(),/先猜小于 1.*方向相符/)
  fire('undo-calc');assert.match(n(),/先猜大于 1.*预判不同/)
  const range=btn('share')
  for(let n=1;n<=100;n++){
    range.focus();change(range,n)
    assert.equal(btn('share'),range);assert.equal(document.activeElement,range)
    for(const [k,raw3,fixed,raw8] of [[3,35927,8.03,78781],[5,88191,11.70,33413]]){
      const expected=(raw8-raw3)*n-Math.round(fixed*30000)
      const receipt=txt('.dsq-model[data-count="'+k+'"]')
      assert(receipt.includes((expected<0?'少':'多')+'花 '+(Math.floor((Math.abs(expected)+150)/300)/100).toFixed(2)))
    }
  }
  fire('undo-calc');assert.equal(btn('share').value,'99')
  fire('reset-calc')
  assert(!one('.dsq-plot'))
}
function game(){
  const choices=['ask','all','inspect','wait']
  const cards=['blank','ready','roll','find','window']
  const check=(id,act,slip)=>{
    fire(id)
    for(let i=0;i<4;i++)for(let j=i+1;j<5;j++){
      const x='card-'+cards[i],y='card-'+cards[j]
      fire(x,y)
      for(const v of choices){
        set('choice',v);fire('sign')
        const ok=v===act&&i===2&&cards[j]===slip
        assert.equal(words('game').includes('存根已签'),ok,id+v+x+y)
        if(ok)fire('undo-game')
      }
      fire(y,x)
    }
    fire('card-roll','card-'+slip,'card-blank')
    assert.match(words('game'),/夹子已满/)
    set('choice',act);fire('sign')
  }
  check('dawn','inspect','find');check('mist','wait','find');check('dusk','inspect','window')
  const messages={older:['inspect','stamp'],west:['inspect','venue'],same:['inspect','gap'],recheck:['wait','clean'],request:['ask','issue']}
  const history=()=>all('.dsq-return .dsq-book p').length
  for(const [letter,[act,proof]] of Object.entries(messages)){
    set('letter',letter)
    if(letter==='west')assert.match(txt('.dsq-return .dsq-origin'),/丁馆.*确认两组撞台/)
    for(const x of choices)for(const [,y] of Object.values(messages)){
      set('response',x);set('basis',y)
      const n=history()
      fire('reopen')
      const reply=txt('.dsq-return .dsq-message')
      if(letter==='request'&&x==='wait')assert.match(reply,/已有人决定怎么安排/)
      if(letter==='request'&&y==='clean')assert.match(reply,/都无需处置吗/)
      assert.equal(history(),n+Number(x===act&&y===proof))
      if(y!==proof)assert.match(reply,({older:/写到 09:50/,west:/丁馆/,same:/依然看不清/,recheck:/第六行这次已读到/,request:/确认两组撞台/})[letter])
      if(y!==proof)assert.match(reply,({stamp:/你批的是时段不符/,venue:/你批的是另一馆的冲突/,gap:/你批的是取到却没读清/,clean:/你批的是全部无事/,issue:/你批的是要裁判决定/})[y])
      assert.equal(/维持。|改签。/.test(reply),x===act&&y===proof)
      assert.equal(/处置方向合适/.test(reply),x===act&&y!==proof)
      assert.equal(/旁批与信上所写相符/.test(reply),x!==act&&y===proof)
    }
  }
  assert.equal(history(),5)
  set('letter','same')
  assert.equal(btn('basis').value,'');assert.equal(btn('response').value,'')
  fire('reset-game');assert(!btn('letter'));assert(btn('undo-game').disabled)
}
function links(){
  for(const node of all('a')){
    const [id,part]=node.hash.slice(8).split('/')
    if(id==='MiniMax'){assert(['exhibits','attention'].includes(part));continue}
    const str=fs.readFileSync(path.resolve(__dirname,'../../site/library/'+id+'.js'),'utf8')
    const obj=JSON.parse(str.slice(str.indexOf('=')+1).trim().replace(/;$/,''))
    assert(obj.parts.some(p=>p.id===part||p.html.includes('id="'+part+'"')),node.hash)
  }
}
applications();rules();compare();game();links();close()
console.log('DS-05 · 8 admissions, four outcomes, both trays × 8 rules, two scales and 220 receipts OK')
