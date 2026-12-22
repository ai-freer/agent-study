'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {host,document,one,all,assert,inspect,click,change,close}=require('./harness.cjs')('Anth-22')
const area=k=>'[data-fd-zone="'+k+'"]'
const ctl=(k,op)=>area(k)+' [data-fd="'+op+'"]'
const fld=k=>'[data-fd-field="'+k+'"]'
const txt=(k,sel)=>one(area(k)+' '+sel)?.textContent.replace(/\s+/g,' ').trim()||''
const result=k=>txt(k,'.fd-result')
const ledger=k=>txt(k,'.fd-log')
const stateOf=(k,op)=>one(ctl(k,op)).getAttribute('aria-pressed')==='true'
function go(k,...ops){
  for(const op of ops){
    const selector=ctl(k,op),node=one(selector)
    assert.equal(all(selector).length,1,selector)
    assert(!node.disabled&&!node.closest('[hidden],details:not([open])'),selector)
    click(node)
    assert(host.contains(document.activeElement)&&!document.activeElement.disabled,'focus after '+selector)
    assert(!document.activeElement.closest('[hidden],details:not([open])'))
  }
}
const set=(key,v)=>{
  const node=one(fld(key))
  assert(node,key)
  if(node.value===String(v))return
  node.focus()
  change(node,v)
  assert.equal(node.value,String(v))
  assert.equal(one(fld(key)),node,key+' must keep the same select')
  assert.equal(document.activeElement,node)
}
const reset=k=>{
  go(k,'reset')
  assert(!result(k)&&!ledger(k))
  assert.equal(document.activeElement.dataset.fdHead,'prompt')
  assert(one(ctl(k,'undo')).disabled)
}
const labels=all('a')
for(const link of labels){
  const [section,id,frag,chapter]=link.hash.slice(1).split('/')
  const book=section==='learn'?id+'-'+frag:id
  const point=chapter||frag
  const content=fs.readFileSync(path.resolve(__dirname,'../../site/library/',book+'.js'),'utf8')
  if(book==='Anth-22'&&point==='experiment')assert(one('#experiment'))
  else assert(content.includes('"id":"'+point+'"')||content.includes('id=\\"'+point+'\\"'),link.hash)
}
assert.equal(labels.length,19)
assert(!one('.fd-result,.fd-proof,.fd-path,.fd-staves'))
assert(!one('#experiment').textContent.includes('18:00'))
assert(!one('#fold-score').textContent.includes('第 2 节，笛'))
assert.equal(all('.fd-parcels svg').length,2)
assert.equal(all('.fd-dictionary dt').length,40)
assert.equal(all('.fd-excess').length,6)
const pass=(...ops)=>go('slip',...ops)
const paper=()=>result('slip')
pass('hand')
assert.match(paper(),/甲箱花枝.*14:00.*早 2 小时.*没交出去/)
const saved=ledger('slip')
pass('bare')
assert.match(paper(),/按花器.*14:00.*答错了.*时间没有箱号/)
pass('tag')
assert.match(paper(),/花器到场时间待查.*箱号是甲/)
const prior=ledger('slip')
pass('read')
assert.match(paper(),/乙箱花器预计周五 18:00.*晚 2 小时/)
assert(ledger('slip').endsWith(prior))
pass('undo')
assert.equal(ledger('slip'),prior)
assert(ledger('slip').endsWith(saved))
click(one(area('slip')+' summary'))
pass('clip-2')
assert(one(area('slip')+' details').open)
assert(!paper())
assert.equal(ledger('slip'),prior)
pass('undo')
assert.match(paper(),/花器到场时间待查/)
let slips=0
for(let mask=0;mask<8;mask++){
  reset('slip')
  for(let i=0;i<3;i++)if(stateOf('slip','clip-'+i)!==!!(mask&(1<<i)))pass('clip-'+i)
  const target=mask&4?'乙':mask&1?'甲':null
  for(const variant of ['hand','bare','tag']){
    pass(variant)
    const a=paper(),rec=txt('slip','.fd-proof')
    assert.equal(all('.fd-checked').length,target?1:0)
    if(target)assert.match(one('.fd-checked').textContent,new RegExp(target+'箱'))
    if(!target){
      assert.match(a,/问清.*还没查/)
      assert.doesNotMatch(a,/14:00|18:00|晚 2|早 2/)
      assert.match(rec,/本次没有查件.*还缺要查的箱号/)
    }else{
      const b=target==='乙'
      assert(rec.includes(b?'18:00':'14:00'))
      if(variant==='hand'){
        assert.equal(a.includes('截止时刻'),!(mask&2))
        assert.equal(a.includes(b?'晚 2 小时':'早 2 小时'),!!(mask&2))
        assert.equal(a.includes('照原话答全了'),b&&!!(mask&2))
      }else if(variant==='bare'){
        assert.equal(a.includes('碰巧答对了'),b)
        assert.match(a,/没有箱号/)
        assert(!rec.split('配送交回')[1].includes('箱'))
      }else{
        assert.equal(a.includes('待查'),!b)
        assert.equal(a.includes('18:00'),b)
      }
    }
    pass('read')
    assert.match(paper(),/乙箱花器.*晚 2 小时.*原话/)
    pass('undo')
    assert.equal(paper(),a)
    slips++
  }
  inspect()
}
reset('slip')

const lab=(...ops)=>go('lab',...ops)
const turn=n=>txt('lab','[data-fd-turn="'+n+'"]')
lab('trial')
assert.match(turn(1),/读了 40 项 · 584 字/)
assert(!turn(2)&&!one(ctl('lab','trial')))
lab('switch')
assert.match(turn(2),/到货要求、到货预报.*误答准时/)
const baseline=ledger('lab')
set('mode','find')
assert.equal(ledger('lab'),baseline)
assert(!turn(1))
lab('trial','stay')
assert.match(turn(1),/读了 1 项 · 20 字/)
assert.match(turn(2),/误答准时.*读了 2 项 · 38 字/)
assert.match(turn(2),/另做一次检索/)
lab('undo')
assert(!turn(2)&&turn(1))
lab('undo','undo')
assert.equal(ledger('lab'),baseline)
assert.match(turn(2),/误答准时/)
assert.match(txt('lab','.fd-chosen'),/新版.*准时.*订单要求/)
set('order','eta');lab('trial','switch')
assert.match(txt('lab','.fd-chosen'),/新版.*18:00.*赶不上/)
assert.match(turn(2),/到货预报、到货要求.*答对乙箱/)
set('order','wish');set('gate','strict');lab('trial','switch')
assert.match(txt('lab','.fd-chosen'),/新版.*待补/)
set('access','no');lab('trial','stay')
assert.match(txt('lab','.fd-chosen'),/旧版.*没权限/)
let variants=0
for(const size of ['4','5','40'])for(const name of size==='4'?['old']:['old','new'])
for(const order of size!=='4'&&name==='old'?['wish','eta']:['wish'])
for(const mode of ['all','find'])for(const strict of [false,true])for(const grant of [false,true]){
  reset('lab')
  set('size',size)
  if(size==='4')assert(!one(fld('name')))
  else set('name',name)
  if(size!=='4'&&name==='old')set('order',order)
  else assert(!one(fld('order')))
  set('mode',mode);set('gate',strict?'strict':'loose');set('access',grant?'yes':'no')
  const listed=all('.fd-dictionary>div')
  assert.equal(listed.length,Number(size))
  const n=listed.reduce((total,node)=>total+[...node.textContent].length,0)
  assert.equal(n,({4:62,5:80,40:584})[size])
  const duplicate=size!=='4'&&name==='old',confusable=duplicate&&order==='wish'
  lab('trial')
  const first=turn(1)
  assert(!turn(2))
  lab(grant?'stay':'switch')
  assert.equal(first,turn(1))
  assert.equal(txt('lab','.fd-chosen').includes('旧版'),grant)
  if(grant)assert.match(txt('lab','.fd-chosen'),/18:00 到，赶不上/)
  if(order==='eta'&&grant)assert.match(result('lab'),/仍会同时命中/)
  const second=turn(2)
  assert.equal(first.includes('答对乙箱'),grant)
  assert.equal(first.includes('无权读取'),!grant)
  assert.equal(second.includes('误答准时'),confusable&&!strict)
  assert.equal(second.includes('拦下错答'),confusable&&strict)
  assert.equal(second.includes('无权读取'),!confusable&&!grant)
  assert.equal(second.includes('答对乙箱'),!confusable&&grant)
  assert.equal(second.includes('专员请求配送预报，读取被拒'),!grant)
  assert(!second.includes('同样被拒'))
  assert.equal(second.includes('调用「到货要求」'),confusable)
  assert(second.includes('读了 '+(mode==='all'?size:duplicate?2:1)+' 项 · '+(mode==='all'?n:duplicate?38:20)+' 字'))
  assert.equal(result('lab').includes('两趟都拿到'),grant&&!confusable)
  if(!grant&&!confusable)assert.doesNotMatch(second,/18:00|晚于/)
  inspect();variants++
}
reset('lab')

const music=(...ops)=>go('score',...ops)
const verdict=()=>result('score')
const take=(...modes)=>{modes.forEach((m,i)=>set('part'+i,m));music('fetch')}
const circle=(...codes)=>music(...codes.map(n=>'bar-'+(n-1)),'judge')
const parts=['none','raw','count','start']
let arrangements=0
for(const a of parts)for(const b of parts)for(const c of parts){
  reset('score')
  const plan=[a,b,c],width=plan.reduce((n,t)=>n+(t==='raw'?4:t==='none'?0:1),0)
  take(a,b,c)
  assert.equal(all('.fd-excess').length,Math.max(0,width-6))
  if(!width||width>6){
    assert.match(verdict(),/尚未取谱/)
    assert(!one('.fd-staves,.fd-notes'))
    assert(!one(ctl('score','judge')))
  }else{
    assert(one('.fd-staves'))
    assert.equal(all('.fd-notes').length,plan.filter(k=>k==='raw').length*4)
    circle(1,2,4)
    if(plan.includes('none')||plan.includes('start')){
      assert.match(verdict(),/材料还不能校完/)
      assert(!one(ctl('score','next')))
      assert.doesNotMatch(verdict(),/只有 3 拍|圈对了|漏了第/)
    }else if(width===3)assert.match(verdict(),/圈对了，还可以少转手/)
    else {assert.equal(width,6);assert(one(ctl('score','next')))}
  }
  inspect()
  arrangements++
}
reset('score')
music('fetch')
assert.match(verdict(),/要放 12 行.*容纳 6 行/)
take('count','count','raw')
assert.match(txt('score','.fd-staves'),/笛.*4 ／ 3 ／ 4 ／ 4.*筝.*4 ／ 4 ／ 4 ／ 3.*鼓.*第 1 节 响 响 休/)
assert.match(one(area('score')).textContent,/合计读 14 行/)
music('judge')
assert.match(verdict(),/还没有留下判断/)
circle(5)
assert.match(verdict(),/漏了第 1 节/)
circle(1,2,3,4)
assert(!stateOf('score','bar-4'))
assert.match(verdict(),/第 3 节多圈了/)
circle(3)
assert.match(verdict(),/这次分工能答.*第 4 节，筝只有 3 拍/)
const firstStaff=txt('score','.fd-staves')
const originalLog=ledger('score')
music('next')
assert.equal(firstStaff,txt('score','.fd-staves'))
assert.equal(ledger('score'),originalLog)
assert.equal(all('#fold-score [aria-pressed=true]').length,0)
assert(one(area('score')).textContent.includes('仍用上次取到'))
circle(1,3)
assert.match(verdict(),/笛只报了拍数.*筝只报了拍数/)
assert(!one(ctl('score','next')))
set('part0','start')
assert(!one('.fd-staves'))
music('undo')
assert.match(verdict(),/筝只报了拍数/)
take('start','count','raw')
circle(1,3)
assert.match(verdict(),/筝只报了拍数/)
assert(!verdict().includes('笛只报了拍数'))
take('start','start','raw')
assert.match(txt('score','.fd-staves'),/1 ／ 2 ／ 3 ／ 2.*1 ／ 2 ／ 2 ／ 2/)
circle(1,2,4)
assert.match(verdict(),/第 2 节多圈了.*第 2 拍起音/)
circle(2,4)
assert.match(verdict(),/漏了第 3 节.*笛第 3 拍.*筝第 2 拍/)
circle(3)
assert.match(verdict(),/分工能答/)
music('next')
circle(1,3)
assert.match(verdict(),/圈对了.*少转/)
take('raw','start','raw')
circle(1,3)
assert.match(verdict(),/圈对了.*1 部请了别人/)
take('raw','raw','raw')
assert.equal(all('.fd-notes').length,12)
assert.match(one(area('score')).textContent,/合计读 12 行/)
circle(1,3)
assert.match(verdict(),/三部可以同读/)
assert(!one(ctl('score','next')))
const concluded=ledger('score')
music('bar-3')
assert(!verdict())
music('undo')
assert.match(verdict(),/三部可以同读/)
assert.equal(ledger('score'),concluded)
inspect()
reset('score')

// After a change of question the short report for the drum must still say how
// many beats it contains. The other two reports may only attest to the onset.
for(const raw of [0,1,2]){
  const plan=['count','count','count'];plan[raw]='raw'
  take(...plan);circle(1,2,4);music('next')
  const next=['start','start','count'];next[raw]='raw'
  take(...next)
  circle(1,3)
  assert.match(verdict(),/这次分工能答/)
  if(raw!==2){
    const bad=next.slice();bad[2]='start'
    take(...bad);circle(1,3)
    assert.match(verdict(),/鼓只报了起音/)
  }
  reset('score')
}
pass('tag');lab('trial','switch')
const hold=ledger('lab')
reset('slip')
assert.equal(ledger('lab'),hold)
reset('lab')
assert(!one('.fd-result,.fd-proof,.fd-path,.fd-staves,.fd-log'))
close()
console.log('Anth-22 · '+slips+' 种交接与补查，'+variants+' 组工具目录和权限，'+arrangements+' 种初始分谱，三条换题路径与 '+labels.length+' 个站内链接通过。')
