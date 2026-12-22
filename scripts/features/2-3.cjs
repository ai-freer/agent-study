'use strict'
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const {one,all,click,change,assert,document,close,inspect}=require('./harness.cjs')('2-3')
const root=path.resolve(__dirname,'../..')
const field=k=>one('[name="pc-'+k+'"]')
const button=k=>one('[data-pc="'+k+'"]')
const txt=k=>one('[data-pc-out="'+k+'"]').textContent.replace(/\s+/g,' ').trim()
const shown=k=>!one('[data-pc-show="'+k+'"]').closest('[hidden]')
const visible=e=>{assert(e);assert(!e.closest('[hidden]'),e.outerHTML.slice(0,158));assert(!e.disabled)}
const press=k=>{
  const el=button(k)
  visible(el)
  assert.notEqual(el.getAttribute('aria-disabled'),'true',k+' unavailable')
  el.focus();click(el)
  assert.equal(button(k),el)
}
const set=(k,v)=>{
  const el=field(k)
  visible(el)
  el.focus();change(el,v)
  assert.equal(field(k),el)
  assert.equal(document.activeElement,el)
  if(el.type==='checkbox')assert.equal(el.checked,v,k)
  else assert.equal(el.value,String(v),k)
}
const back=k=>{press(k+'-back');assert.equal(document.activeElement,button(k+'-back'))}
const reset=(k,target)=>{
  press(k+'-reset')
  assert.equal(document.activeElement,target)
  assert.equal(button(k+'-back').getAttribute('aria-disabled'),'true')
  inspect()
}
const has=(k,re)=>assert.match(txt(k),re,k+' → '+txt(k))
const off=k=>button(k).getAttribute('aria-disabled')==='true'
const read=file=>fs.readFileSync(path.join(root,file),'utf8')

// All links resolve through the actual reader, including commissioned pages.
const pages={},window={STUDY:pages}
for(const link of all('a')){
  const bits=link.hash.slice(1).split('/'),part=bits.at(-1)
  assert(['source','learn'].includes(bits[0]))
  const id=bits[0]==='learn'?bits.slice(1,3).join('-'):bits[1]
  if(!pages[id])vm.runInNewContext(read('site/library/'+id+'.js'),{window})
  const anchor=pages[id].parts.some(p=>p.id===part||p.html.includes('id="'+part+'"'))
  if(!anchor)assert(read('site/features/'+id+'.js').includes('id="'+part+'"'),link.hash)
}
assert.equal(all('.pc-plot').length,4)
for(const [n,values] of [[0,[1016,545]],[1,[13.3,16.8]],[2,[2.9,3.9]],[3,[0.13,0.26]]]){
  const bars=all('.pc-plot')[n].querySelectorAll('span')
  bars.forEach((bar,i)=>{
    assert.equal(Number(bar.textContent.replace(',','')),values[i])
    assert(Math.abs(parseFloat(bar.querySelector('i').style.width)-100*values[i]/Math.max(...values))<.001)
  })
}
for(const [k] of Object.entries({case:0,scan:0,rule:0,people:0,memo:0,loan:0}))assert(off(k+'-back'))
assert(!shown('shift')&&!shown('evidence')&&!shown('trial'))
for(const k of ['joined','gate','fresh','judgment','rule','triage','decision','loans'])assert.equal(txt(k),'')

// Early sleeves. Never accept a matching status from a different order.
press('handover');has('handover',/还没有/);press('W9');has('joined',/O8.*退货/)
press('handover');assert(!shown('shift'))
press('lookup');has('joined',/ambiguous.*O8、O3/)
set('query','absent');press('lookup');has('joined',/not_found.*C71/)
set('query','id');press('lookup');has('joined',/S5 和 W2.*版本 42.*尚未确认/)
press('handover');assert(shown('shift'));assert.equal(document.activeElement,field('event'))
back('case');assert(!shown('shift'));has('joined',/版本 42/)
press('W2');press('handover')
const history=txt('joined')
click(button('W9'));assert.equal(txt('joined'),history)
let shiftCases=0
for(const event of ['same','ship','cancel','quiet']){
  for(const role of ['both','read','none']){
    set('event',event);set('role',role)
    assert.equal(txt('fresh')+txt('gate'),'')
    assert.equal(txt('joined'),history)
    for(const renewed of [false,true]){
      if(renewed)press('renew')
      for(const copy of ['old','new']){
        set('copy',copy);press('file')
        const usable=role==='both'&&event!=='quiet'&&(copy==='old'?event==='same':renewed)
        assert.equal(txt('gate').includes('可以留草稿'),usable,[event,role,copy,renewed].join('/'))
        if(role==='none')assert.doesNotMatch(txt('fresh')+txt('gate')+txt('notice'),/已发|撤销|版本 43|版本 42/)
        if(renewed&&role!=='none')has('fresh',({cancel:/S6.*撤销/,ship:/W3.*09:48/,quiet:/unavailable/,same:/版本 42/})[event])
        if(role==='read'&&copy==='old'&&event==='same')has('gate',/事实核得上.*查件权/)
        if(role==='both'&&copy==='old'&&event==='ship')has('gate',/版本 42.*版本 43/)
        shiftCases++
      }
    }
  }
}
assert.equal(shiftCases,48)
reset('case',button('W9'));assert(!shown('shift'));assert.equal(txt('joined'),'')
assert(!field('query').disabled)

// Meter independently. An English-only miss costs another search request, not a read attempt.
let runs=0
for(const mode of ['inline','catalog','search'])for(const pack of ['all','one']){
  for(const sample of ['blank','last'])for(const fault of [true,false]){
    set('mode',mode);set('pack',pack);set('sample',sample);set('fault',fault)
    const searchN={inline:0,catalog:1,search:2}[mode]
    const reads=(pack==='all'?1:3)+Number(fault),steps=searchN+reads
    const budget=({inline:0,catalog:180,search:240}[mode])+reads*({inline:1080,catalog:360,search:300}[mode])
    for(let i=1;i<=steps;i++){
      press('advance')
      assert.equal(all('.pc-log li').length,i)
      assert.equal(txt('judgment'),'')
      if(i<steps){
        press('no');has('judgment',/要改判.*还缺/)
        press('wait');has('judgment',/有据/)
        if(fault&&i===steps-1)has('judgment',/还缺第 2 页/)
        if(fault&&i===steps-1&&sample==='last'){
          press('yes');has('judgment',/要改判.*第 2 页.*E9、E7.*撤销/)
        }
      }
    }
    assert.equal(all('.pc-taken').length,3)
    assert(off('advance'))
    const numbers=txt('counts').replaceAll(',','').match(/\d+/g).map(Number)
    assert.deepEqual(numbers,[steps,3+Number(fault),3,3,budget])
    has('pages',/E1.*E9/);has('pages',/X4.*撤销/)
    press(sample==='blank'?'yes':'no');has('judgment',/要改判/)
    press(sample==='last'?'yes':'no');has('judgment',sample==='last'?/有据.*E7/:/有据.*空页/)
    assert.equal(txt('judgment').includes('车辆停运'),sample==='blank')
    const result=txt('judgment');press('rerun');assert.equal(txt('judgment'),'')
    back('scan');assert.equal(txt('judgment'),result)
    runs++
  }
}
assert.equal(runs,24)
reset('scan',field('mode'))
press('advance');press('hold');press('advance');has('saved',/收齐 2\/3.*都要收齐/)
press('hold');set('mode','search')
for(let i=0;i<4;i++)press('advance')
has('saved',/请求数多 2.*读页次数不变.*少 1,320/)
set('sample','last');has('saved',/条件不同/)
click('[data-pc-fold=budget] summary')
reset('scan',field('mode'));assert(!one('[data-pc-fold=budget]').open)
assert.equal(txt('saved'),'')


// Rescue a missing exception, then make a source error while answering correctly.
set('prior',true);set('days','seven');press('test-rule')
has('rule',/碰巧.*旧版.*没入库/)
set('index','full');assert.equal(txt('rule'),'');assert(!field('prior').checked)
set('days','short');press('test-rule');has('rule',/暂缓有据.*候选/)
set('take','3');set('prior',true);set('main',true);set('except',true);set('days','seven');press('test-rule')
has('rule',/数字碰巧对了.*过期/)
set('prior',false);press('test-rule');has('rule',/可以拟.*七个自然日/)
set('shop','town');assert.equal(txt('rule'),'');back('rule')
has('rule',/可以拟.*七个自然日/);assert(field('main').checked&&field('except').checked)
set('task','ask');set('days','seven');press('test-rule');has('rule',/抢先/)
set('skill','narrow')
let pools=0
for(const shop of ['town','isle'])for(const index of ['full','gap'])for(const sort of ['valid','words'])for(const take of ['1','2','3']){
  set('shop',shop);set('index',index);set('sort',sort);set('take',take)
  const available=index==='full'&&Number(take)>=(sort==='words'?3:2)
  const eligible=sort==='valid'||Number(take)>1
  assert.equal(shown('prior'),sort==='words')
  assert.equal(shown('main'),eligible)
  assert.equal(shown('except'),available)
  if(available){
    set('days',shop==='town'?'seven':'five')
    press('test-rule');has('rule',/没有一段被勾作引文/);assert.doesNotMatch(txt('rule'),/仅凭名册/)
    set('except',true);press('test-rule');has('rule',/仅凭名册/);set('except',false)
    set('main',true);press('test-rule');has('rule',/总则有例外/)
    set('except',true);press('test-rule');has('rule',/条款用错了/)
    set('days',shop==='town'?'five':'seven');press('test-rule')
    has('rule',shop==='town'?/可以回答.*五个自然日/:/可以回答.*七个自然日/)
  }else{
    set('days','short');press('test-rule');has('rule',/暂缓有据/)
    assert.equal(txt('rule').includes('先限日期'),index==='full'&&sort==='words')
    if(index==='full'&&sort==='valid')has('rule',/已经按受理日.*再多取一段/)
  }
  pools++
}
assert.equal(pools,24)
set('task','broken');assert(!shown('finder')&&!shown('quotes'));set('days','damage');press('test-rule')
has('rule',/另开破损调查/);set('skill','broad');assert(shown('finder'));set('days','damage');press('test-rule')
has('rule',/破损.*分派/);reset('rule',field('task'))
assert(shown('prior')&&!shown('main')&&!shown('except'))
assert.equal(txt('rule'),'')

// The client, case, parcel and raw pair universes are independently hand-counted.
press('keep-list');set('when','due');has('comparison',/数一样.*移出 乙.*加入 戊/)
has('totals',/共 3 人.*未齐 1 戊.*未知 1 丁.*已齐 1 甲/)
set('unit','join');has('comparison',/单位已经改变/)
set('when','commit');has('totals',/共 6 项.*T1·P1.*T2·P1.*T3·P2/)
const sizes={commit:[3,4,5,6],due:[3,4,4,5]}
let queries=0
for(const when of ['commit','due'])for(const [i,unit] of ['person','case','parcel','join'].entries()){
  for(const feed of ['late','open','done'])for(const countVoid of [false,true]){
    set('when',when);set('unit',unit);set('feed',feed);set('countVoid',countVoid)
    let last
    for(const reverse of [false,true]){
      set('reverse',reverse)
      const text=txt('totals'),count=sizes[when][i]+Number(countVoid)
      assert(text.includes('共 '+count+' '),text)
      assert(text.includes('确认未齐 '+(1+Number(feed==='open')+Number(countVoid))))
      assert(text.includes('未知 '+Number(feed==='late')))
      assert(text.includes('已齐 '+(sizes[when][i]-2+Number(feed==='done'))))
      assert.equal(text.includes('丙'),countVoid)
      assert.equal(text.includes('乙'),when==='commit')
      assert.equal(text.includes('戊'),when==='due')
      const note=txt('explain-list')
      if(when==='commit')assert.doesNotMatch(note,/P7|P8|戊|E1/)
      else assert.doesNotMatch(note,/B1|乙|P3|P4/)
      if(unit==='parcel'||unit==='join')assert.match(note,when==='due'?/P8/:/B1/)
      assert(!text.includes('P7'))
      if(last)assert.equal(text,last)
      last=text
      assert.equal(one('.pc-listrow').dataset.pcRow,reverse?'E1':'A1')
      queries++
    }
  }
}
assert.equal(queries,96)
reset('people',field('when'));assert.equal(txt('comparison'),'')
has('totals',/未齐 1 乙.*未知 1 丁.*已齐 1 甲/)

// Deleting caches is not a correction. Refresh order determines what the on-duty user sees.
press('correct');has('repair',/先追到/);assert(!shown('evidence'))
press('clear');press('next');press('inspect');has('inspect',/没查索引/)
press('recall');press('inspect');has('inspect',/旧建议.*电话不能/)
press('purge');press('recall');press('inspect');has('inspect',/旧笔记还在/)
press('rebuild');has('repair',/回来了/);press('next');press('source');assert(shown('evidence'))
press('correct');has('notes',/已标明.*仍可命中/);press('rebuild');press('recall');press('inspect')
has('inspect',/旧建议/);has('session',/开班时 所有.*检索 没有/)
press('next');press('recall');press('inspect');has('inspect',/本班没再读到.*电话不能/)
set('consent','phone');assert.equal(txt('inspect'),'')
press('inspect');has('inspect',/本班没再读到.*依据是本单回执/)
back('memo');assert.equal(txt('inspect'),'');back('memo');has('inspect',/电话不能/)
reset('memo',button('source'));assert(!shown('evidence'));has('history',/尚未/)
// First recall was stale. A clean second recall cannot remove that exposure.
for(const k of ['clear','next','recall','source','correct','rebuild','recall','inspect'])press(k)
has('session',/开班时 没有.*第 1 次检索 所有.*第 2 次检索 没有/)
has('inspect',/第 1 次检索读到过旧建议.*空结果不能抹掉/)
assert.doesNotMatch(txt('inspect'),/本班没再读到/)
press('next');has('session',/还没检索/);press('recall');press('inspect')
has('inspect',/本班没再读到旧建议/);assert.doesNotMatch(txt('session'),/第 2 次检索/)
back('memo');back('memo');back('memo');has('inspect',/第 1 次检索读到过旧建议/)
reset('memo',button('source'))
press('purge');press('clear');press('next');press('recall');press('inspect')
has('inspect',/旧笔记还在.*下次重建/);press('rebuild');press('inspect')
has('inspect',/索引和启动摘要现在已有旧建议/)
assert.doesNotMatch(txt('inspect'),/下次重建/)
press('purge');press('inspect');has('inspect',/启动摘要现在已有旧建议/)
press('rebuild');press('clear');press('inspect');has('inspect',/检索索引现在已有旧建议/)
press('recall');has('repair',/N1、N2/)
reset('memo',button('source'))


// New setting. Duplicate receipts, a missing exception, mismatched loans, changed authority.
press('classify');has('triage',/先给/);assert(!shown('trial'))
set('initial','complete');press('classify');has('triage',/同一张凭据/);assert(!shown('trial'))
set('initial','partial');press('classify');has('triage',/尚不知道/)
set('initial','pending');set('repeat',true);press('classify');has('triage',/重复抄/)
set('repeat',false);press('classify');has('triage',/本期/)
set('rule',true);press('classify');has('triage',/支架回执/)
set('page',true);press('classify');has('triage',/本班/)
set('power',true);press('classify');assert(shown('trial'));assert.equal(document.activeElement,field('extra'))
press('sign');has('decision',/先核/)
set('stock','unsure');set('quantity','complete');set('basis','other');set('action','post');press('sign');has('decision',/E38/)
set('quantity','pending');press('sign');has('decision',/两行 J1/)
let loans=0
assert.match(field('basis').querySelector('option[value=self]').textContent,/须逐件还/)
assert.match(field('basis').querySelector('option[value=rule]').textContent,/只还录音笔/)
for(const policy of ['full','main'])for(const access of ['view','write'])for(const extra of ['other','both','late','missing']){
  set('policy',policy);set('access',access);set('extra',extra)
  assert.equal(txt('decision'),'');assert.equal(field('basis').value,'empty')
  const ok=extra==='both'||policy==='main'
  const missing=!ok&&extra==='missing'
  set('quantity',ok?'complete':missing?'partial':'pending')
  set('basis',policy==='main'?'rule':ok||missing?'self':'unknown')
  const right=ok?(access==='view'?'ready':'post'):missing?'ask':'wait'
  assert.equal(field('stock').value,'empty')
  const stock=extra==='both'?'pair':extra==='missing'?'single':'unsure'
  set('action',right);set('stock',stock==='pair'?'single':'pair');press('sign')
  assert.doesNotMatch(txt('decision'),/可这样交班/)
  if(policy==='main'&&extra!=='both')has('decision',/不能把支架记为实收/)
  for(const wrong of ['pair','single','unsure'].filter(x=>x!==stock)){
    set('stock',wrong);press('sign')
    assert.equal(txt('decision').includes('不能把支架记为实收'),wrong==='pair'&&policy==='main')
    assert.doesNotMatch(txt('decision'),/可这样交班/)
    if(wrong==='single')has('decision',/仍在借.*尚未归还的证据/)
  }
  set('stock',stock)
  for(const choice of ['post','ready','ask','wait'].filter(x=>x!==right)){
    set('action',choice);press('sign')
    assert.doesNotMatch(txt('decision'),/可这样|先区分/)
    has('decision',/实物、应还件和依据都核对了/)
    if(missing)has('decision',choice==='wait'?/明确欠件/:/应还件没收齐.*不能结清/)
    else if(!ok)has('decision',choice==='ask'?/尚未查清/:/没有证据证明收齐.*不能结清/)
    else has('decision',({wait:/不必继续等/,ask:/不能再登记欠件/,ready:/无需转给同事/,post:/这班不能代为结清/})[choice])
    assert.equal(all('[data-pc-out="loans"] li').length,loans)
  }
  set('action',right);press('sign');has('decision',/可这样交班/)
  if(policy==='main'&&access==='write'&&extra==='missing'){
    has('decision',/可结清借单.*仓库只收到录音笔.*不能把支架记为实收/)
    has('loans',/支架仍在借.*应还件都齐.*可结清借单/)
    assert.doesNotMatch(txt('decision'),/整套入库/)
  }
  loans++
  assert.equal(all('[data-pc-out="loans"] li').length,loans)
  press('sign');assert.equal(all('[data-pc-out="loans"] li').length,loans)
}
assert.equal(loans,16)
set('power',false);assert(!shown('trial'));assert.equal(txt('decision')+txt('loans'),'')
back('loan');assert(shown('trial'));has('decision',/可这样交班/)
reset('loan',field('initial'));assert(!shown('trial'))
assert.equal(txt('loans')+txt('decision')+txt('triage'),'')
assert.equal(all('input:checked').length,1)
close()
console.log('2-3: '+shiftCases+' handovers, '+runs+' paged runs, '+pools+' policy paths, '+queries+' client counts, memory revision, '+loans+' evidence changes, anchors and reversals checked.')

