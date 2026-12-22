'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {host,window,document,one,all,click,change,assert,inspect,close}=require('./harness.cjs')('Anth-24')
const sel=k=>'[data-am="'+k+'"]'
const text=k=>one(k).textContent.replace(/\s+/g,' ').trim()
const checkFocus=s=>assert.equal(document.activeElement,one(s),s)
const go=k=>{const b=one(sel(k));assert(b&&!b.disabled,k+' unavailable');click(b)}
const batch=n=>assert.match(text('[data-am-verdict]'),new RegExp('入库 2/2 · 方向合格 '+n+'/2'))
const issue=i=>click('[data-am-issue="'+i+'"]')
const cite=i=>click('[data-am-cite="'+i+'"]')
const radio=(k,v)=>click('[name="am-'+k+'"][value="'+v+'"]')
const route=p=>JSON.parse(fs.readFileSync(path.resolve(__dirname,'../../site/library',p+'.js'),'utf8').split(/^[^=]+=/)[1].trim().replace(/;$/,''))
function unresolved(){
  checkFocus('[data-am-head]')
  assert.equal(all('.am-slip .am-cels svg').length,4)
  assert.equal(all('.am-slip .am-cels [transform]').length,0)
  assert.doesNotMatch(text('.am-slip'),/成品向|方向合格|底图向|方向反了|只有.*合格/)
  assert.equal(text('[data-am-verdict]'),'入库 2/2 · 朝向待验')
  assert(!one(sel('write'))&&!one(sel('new')))
}
function verify(n){
  go('inspect')
  checkFocus('[data-am-verdict]')
  batch(n)
  assert.equal(all('.am-slip .am-cels>div:last-child [transform]').length,2-n)
  assert.equal(all('.am-slip .am-result b').filter(x=>x.textContent==='方向合格').length,n)
  assert(!one(sel('inspect')))
}
function repeat(k,n){go(k);unresolved();verify(n)}
assert.equal(text('[data-am-lab]'),'')
assert.equal(one('section').id,'experiment')
assert.deepEqual(all('section').map(e=>e.id),Array.from(window.studyFeatures['Anth-24'].menu,x=>x[0]))
for(const link of all('a')){
  const p=link.getAttribute('href').split('/')
  const key=p[0]==='#learn'?p[1]+'-'+p[2]:p[1]
  const target=p.at(-1)
  assert(route(key).parts.some(x=>x.id===target||x.html.includes('id="'+target+'"')),link.outerHTML)
}
assert.equal(all('.am-samples .am-cels>div:first-child [transform]').length,1)
assert.equal(all('.am-samples .am-cels>div:last-child [transform]').length,0)
assert.equal(all('.am-facts i').length,114)
assert.equal(all('.am-facts i.am-hole').length,16)
assert.deepEqual(all('.am-bar i').map(x=>x.style.width),['53%','13%','54%','48%','61%'])
assert.deepEqual(all('.am-bar b').map(x=>x.textContent),['53%','13%','54%','48%','61%'])
const docs=host.parentNode
go('desk');unresolved()
host.remove();docs.appendChild(host)
verify(0)
const first=text('.am-slip')
assert(one(sel('undo')).disabled)
go('write')
assert.equal(text('.am-slip'),first)
assert.match(text('[data-am-note]'),/白点朝上/)
assert.match(text('[data-am-door]'),/甲台/)
checkFocus('[data-am-note]')
go('old');unresolved();click('.am-archive summary')
assert(one('.am-archive').open)
verify(0)
assert(one('.am-archive').open)
const saved=text('.am-archive p')
assert.match(saved,/03 甲台白点朝下，底图向右，左右翻转，成品向左/)
go('link');checkFocus('[data-am-door]')
repeat('old',2)
assert.match(text('.am-compare'),/方向合格 0\/2/)
assert.equal(text('.am-archive p:last-child'),saved)
assert.match(text('.am-read'),/链接.*白点朝上/)
repeat('new',0)
go('write')
assert.match(text('[data-am-note]'),/新版只翻朝下.*旧版只翻白点朝上/)
repeat('new',2)
repeat('old',2)
go('undo')
assert.equal(text('[data-am-note]'),'只翻白点朝上的片')
repeat('new',0)
go('write');go('copy');repeat('new',2)
go('off');repeat('new',1);go('undo');repeat('new',2)
assert.equal(text('.am-archive p:last-child'),saved)
inspect()
go('reset');checkFocus(sel('desk'))
assert.equal(text('[data-am-lab]'),'')
assert(!one('.am-begin button[aria-pressed]'))

// Compare the same scanner under both alignments. A correction changes the
// next batch only if that batch reads it. Keep the run order immaterial.
let runs=0
for(const [candidate,startScore] of [['desk',0],['dot',2],['empty',1]]){
  for(const door of ['copy','link','off']){
    for(const before of [true,false]){
      go(candidate);unresolved();verify(startScore)
      const use=()=>{if(!one(sel(door)).disabled)go(door)}
      if(before)use()
      go('write')
      if(!before)use()
      const n=door==='off'?1:door==='copy'&&before?startScore:2
      repeat('old',n)
      repeat('new',n===2?0:1)
      go('write')
      repeat('new',door==='link'?2:n===2?0:1)
      if(door!=='link')go('link')
      repeat('new',2)
      repeat('old',2)
      go('reset')
      runs+=6
    }
  }
}
// Patch the new version first. Editing the old rule afterwards must not
// erase the exception. Undoing both after further scans keeps all receipts.
go('empty');verify(1)
assert.match(text('.am-sheet'),/目前没有口诀，启动页也没有入口/)
go('link')
assert.match(text('.am-sheet'),/链接能打开，但笔记里还没有口诀/)
repeat('new',1);go('write')
assert.doesNotMatch(text('.am-sheet'),/笔记里还没有口诀/)
go('off')
assert.match(text('.am-sheet'),/笔记还在原处，开工时不查它/)
go('undo')
repeat('new',2);repeat('old',1)
go('write');repeat('old',2);repeat('new',2)
go('undo');go('undo');go('undo')
assert(one(sel('undo')).disabled)
assert.equal(all('.am-archive p').length,5)
assert.equal(text('[data-am-note]'),'无口诀')
assert.equal(text('[data-am-door]'),'空白')
go('dot')
assert.equal(all('.am-archive').length,0)
verify(2);go('reset')
for(const b of [100,400,1000]){
  for(const q of [25,200,300,500]){
    const select=one('[data-am-budget]')
    select.focus()
    change(select,b)
    checkFocus('[data-am-budget]')
    change('[data-am-queries]',q)
    const p=text('[data-am-balance]')
    assert(p.includes((b/2)+' 次现行页才抵消'))
    assert(p.includes(2*q===b?'净省 0':2*q<b?'多用 '+(b-2*q)+' 万':'节省 '+(2*q-b)+' 万'))
  }
}
let budgets=0
for(const b of [100,400,1000])for(const q of [25,200,300,500]){
  change('[data-am-budget]',b);change('[data-am-queries]',q)
  assert.equal(+one('[data-am-stale]').max,q)
  for(const u of [0,7,20,40]){
    change('[data-am-saving]',u)
    const limit=Math.floor((q*u-b*10)/(u+10))
    for(const lost of new Set([0,q,1,limit,limit+1].filter(v=>v>=0&&v<=q))){
      change('[data-am-stale]',lost)
      const p=text('[data-am-balance]'),delta=((q-lost)*u-b*10-lost*10)/10
      assert(p.includes(delta===0?'净省 0':delta>0?'节省 '+delta+' 万':'多用 '+(-delta)+' 万'),p)
      if(limit>=0)assert(p.includes('最多允许 '+limit+' 次'),p)
      else assert(p.includes(u?'不够':'无法摊回'))
      const widths=all('.am-costs i').map(n=>parseFloat(n.style.width))
      assert.equal(Math.sign(widths[0]-widths[1]),Math.sign(delta))
      budgets++
    }
  }
}
change('[data-am-queries]',25)
assert.equal(one('[data-am-stale]').value,'25')
go('bill')
assert.equal(one('[data-am-stale]').value,'0')
assert.equal(one('[data-am-saving]').value,'20')
assert.equal(one('[data-am-budget]').value,'400')
assert.equal(one('[data-am-queries]').value,'25')
go('test')
assert.match(text('[data-am-out]'),/暂未重放/)
cite(0);cite(1);cite(2)
assert(!text('[data-am-out]'))
assert.equal(all('[data-am-cite][aria-pressed=true]').length,2)
assert.match(text('[data-am-count]'),/撤下/)
cite(0);cite(2);radio('fix','pages');radio('turn',0);go('test')
const previous=text('[data-am-out]')
assert.match(previous,/修好了.*还要再核.*这条变化仍要修原处/)
issue(2);assert(!one('[data-am-choice]:checked'))
radio('fix','title');issue(0)
assert.equal(text('[data-am-out]'),previous)
assert.equal(one('[name="am-fix"]:checked').value,'pages')
radio('turn',1);assert.equal(text('[data-am-out]'),'')
go('test');assert.match(text('[data-am-out]'),/都能成立/)
go('clear');checkFocus('[data-am-cite="0"]')
assert.equal(all('[data-am-cite][aria-pressed=true]').length,0)
assert(!one('[data-am-choice]:checked'))
const solutions=[['pages',1,2,1],['index',2,3,2],['title',0,1,0]]
let combinations=0,passes=0
for(const [i,[right,u,v,flip]] of solutions.entries()){
  issue(i)
  for(const fix of ['title','index','pages']){
    for(const turn of [0,1,2]){
      for(let x=0;x<4;x++)for(let y=x+1;y<4;y++){
        go('clear');cite(y);cite(x);radio('fix',fix);radio('turn',turn)
        assert.equal(text('[data-am-out]'),'')
        go('test')
        checkFocus('[data-am-out]')
        const result=text('[data-am-out]')
        assert.equal(result.includes('重放后 2/2'),fix===right)
        assert.equal(result.includes('两联能定位'),x===u&&y===v)
        assert.equal(result.includes('中间跳过了'),y>x+1)
        if(x===0&&y===3)assert.match(result,/中间跳过了提交、入库/)
        assert.equal(result.includes('改判有据'),turn===flip)
        const passed=fix===right&&turn===flip&&x===u&&y===v
        assert.equal(result.includes('本期要对读'),passed)
        if(!passed)assert.doesNotMatch(result,/要隔开写入|只需重接索引|这时要补录|改链接就够了|要对读/)
        assert.equal(result.includes('都能成立'),passed)
        if(passed)passes++
        combinations++
      }
    }
  }
  inspect()
}
assert.equal(passes,3)
close()
console.log('Anth-24 · '+runs+' matrix scans, '+budgets+' budgets, '+combinations+' catalog checks, history, anchors, focus and reset OK')
