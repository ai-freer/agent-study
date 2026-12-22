'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {host,one,all,document,click,change,inspect,assert,close}=require('./harness.cjs')('OAI-07')
const control=k=>one('[data-rt="'+k+'"]')
const txt=n=>n?.textContent.replace(/\s+/g,' ').trim()||''
const inArea=(id,query)=>one('[data-rt-area="'+id+'"] '+query)
const feedback=(id='dock')=>txt(inArea(id,'.rt-answer'))
const board=()=>txt(one('.rt-harbour strong'))
const price=()=>txt(one('.rt-harbour ul'))
const record=()=>txt(one('[data-rt-fold="events"] .rt-events'))
const bill=()=>all('.rt-forms b').map(txt)
const map=()=>feedback('city')
const focus=()=>document.activeElement
const idle=(k)=>!control(k)||control(k).disabled
const matches=(xs,s)=>xs.forEach(x=>assert.match(s,x))
function checkFocus(label){
  assert(host.contains(focus())&&!focus().disabled,'Lost focus at '+label)
  assert(!focus().closest('[hidden],details:not([open])'),'Focus concealed at '+label)
}
let checks=0
function action(...ks){
  for(const k of ks){
    const x=control(k)
    assert(x&&!x.disabled,k+' should be available')
    assert(!x.closest('[hidden],details:not([open])'))
    x.focus()
    click(x)
    checkFocus(k)
    if(++checks%20===0)inspect()
  }
}
function field(k,value){
  const x=control(k)
  assert(x&&x.matches('select')&&[...x.options].some(o=>o.value===value),k+' '+value)
  x.focus()
  change(x,value)
  assert.equal(control(k),x,'retain native picker')
  assert.equal(x.value,value)
  assert.equal(focus(),x)
}
function links(){
  for(const x of all('a')){
    const url=x.getAttribute('href')
    assert.match(url,/^#(?:source\/[\w-]+|learn\/\d+\/\d+)\/[\w-]+$/)
    const parts=url.slice(1).split('/')
    const id=parts[0]==='learn'?parts.slice(1,3).join('-'):parts[1],anchor=parts.at(-1)
    if(id==='OAI-07'&&one('#'+anchor))continue
    const raw=fs.readFileSync(path.join(__dirname,'../../site/library',id+'.js'),'utf8')
    const entry=JSON.parse(raw.slice(raw.indexOf('=')+1).replace(/;\s*$/,''))
    assert(entry.parts.some(p=>p.id===anchor||p.html.includes('id="'+anchor+'"')),url+' target missing')
  }
}
links()
matches([/13\.3% 到 38\.3%/,/7,000 份申报表/,/六分之一/,/12 月 19 日/,/7 月 7 日/,/逐条结构化事件/],txt(one('#rt-proof'))+' '+txt(one('#rt-layer')))
assert(idle('dock-undo')&&idle('city-undo'))
assert(!feedback()&&!map()&&!price()&&!record())
assert.match(board(),/周三停航.*第 4 版/)
const reset=()=>action('dock-reset')
function start(method,item,rush){
  reset()
  if(item==='print')action('cargo-print')
  assert.equal(control('cargo-'+item).getAttribute('aria-pressed'),'true')
  assert.equal(control('dock-undo').disabled,item==='case')
  action(method)
  if(method!=='file'){
    assert(!control('ask')&&!control('approve')&&!control('deliver'))
    assert.equal(!!control('stop'),method==='live')
    assert(!price().includes('17:00'))
    assert.doesNotMatch(feedback(),/建议|17:00/)
    action('rest')
  }else assert(!control('rest')&&!control('stop'))
  assert.match(feedback(),item==='case'?/建议周四早船.*晚 1 小时/:/建议周四晚船.*220 元/)
  if(rush){
    action('rush')
    assert.equal(!!control('rest'),method!=='file')
    if(method!=='file')action('rest')
    assert.match(feedback(),/建议周四早船.*晚 3 小时/)
    assert.match(record(),{file:/J1\.1.*另跑.*J1\.2/,task:/K1.*任务号恢复.*K1 · 第 2 次/,live:/T1.*仍用原线程.*T1 · 第 2 轮/}[method])
    assert(!control('rush'))
  }
  assert.match(board(),/周三停航.*第 4 版/)
  assert.match(record(),item==='case'?/017 展柜/:/019 画册/)
  assert(!control('approve')&&!control('deliver'))
  action('ask')
  assert.match(feedback(),method==='live'?/原会话.*等回应/:/货运台另开.*货运台接手/)
  assert(!control('deliver')&&!control('lost')&&!control('other'))
  assert.match(txt(one('.rt-order')),item==='print'&&!rush?/晚船.*40 元/:/早船.*260 元/)
}

// A turn can stop during collection or during review. Neither implies a write.
action('live','stop')
assert.match(feedback(),/本轮没等到晚船/)
assert(!control('ask')&&!control('approve')&&!control('deliver')&&!price().includes('17:00'))
action('restart','rest','ask','stop')
assert.match(record(),/第 1 轮 已中断.*原线程.*第 2 轮.*请求随这一轮撤回/)
assert(price().includes('17:00')&&!control('approve')&&!control('deliver'))
action('restart','rest','ask','decline')
assert.match(feedback(),/拒绝.*没有递交.*原会话已收到拒绝.*可留在原线程继续下一轮/)
assert(!control('deliver')&&!record().includes('改签工具'))
assert(control('restart')&&control('again'))
action('restart','rest','ask','decline')
assert.match(record(),/第 4 轮/)
action('dock-undo')
assert.equal(focus(),control('decline'))
action('dock-undo','dock-undo','dock-undo','dock-undo')
assert.equal(focus(),control('decline'))
action('approve','other','cancel')
assert.match(board(),/周五.*第 5 版/)
assert.match(record(),/同事.*撤回.*没有递交.*重读/)
assert.doesNotMatch(record(),/改签工具/)
action('again')
assert.match(board(),/周三停航.*第 4 版/)
assert.match(txt(one('[data-rt-fold="past"]')),/周五.*第 5 版/)
action('task','rest','keep')
assert(!control('approve')&&!record().includes('改签工具'))
action('again','file','ask','decline')
assert.match(feedback(),/拒绝留在货运台的改签单上.*已结束的脚本不会再收到/)
assert(!control('restart')&&control('again'))
action('again','task','rest','ask','decline')
assert.match(feedback(),/拒绝留在货运台的改签单上.*未回传给该次任务/)
assert(!control('restart')&&control('again'))
action('again')
assert.equal(all('.rt-previous').length,4)
assert.match(txt(one('.rt-previous')),/任务 K4/)
assert.match(txt(all('.rt-previous')[1]),/清单 J3\.1/)
assert.match(txt(all('.rt-previous')[2]),/任务 K2/)
action('dock-undo')
assert.equal(focus(),control('again'))
assert.equal(all('.rt-previous').length,3)

// Different routes to approval, one version check. Repeat the same observed
// itinerary with opposite writers, and check both orders of reconciliation.
let cases=0
for(const method of ['file','task','live'])for(const item of ['case','print']){
  for(const rush of [false,true])for(const interleave of ['', 'match','other']){
    start(method,item,rush)
    const target=item==='print'&&!rush?'17:00':'13:00'
    action('approve')
    assert.match(feedback(),/尚未递交/)
    assert(!control('stop')&&!control('rush')&&!control('ask'))
    if(interleave){
      action(interleave)
      assert(!control('match')&&!control('other'))
      assert.match(board(),/第 4 版/)
      assert.match(feedback(),/同事先把.*第 5 版.*第 4 版/)
    }
    const final=(interleave==='other'?'周五 10:00':'周四 '+target)+' · 第 5 版'
    const own=interleave?'版本已变，未写入':'写入第 5 版'
    const before=record()
    action('lost')
    const unknown=bill()
    assert.equal(unknown[1],'未取得本单处理结果')
    assert.match(unknown[2],/第 4 版/)
    assert.doesNotMatch(record().slice(before.length),/这次未写入|已写入|写入第|改成周四/)
    assert(!control('deliver')&&!control('lost')&&!control('again')&&!control('reprice'))
    action('refresh')
    assert.equal(bill()[2],final)
    assert.equal(bill()[1],unknown[1])
    assert.match(feedback(),/没有写这次改签单的处理结果/)
    action('ledger')
    assert.equal(bill()[1],own)
    const first=bill()
    assert.match(record(),/回报中断.*重读运单.*运单系统/)
    action('dock-undo','dock-undo')
    assert.deepEqual(bill(),unknown)
    action('ledger')
    assert.equal(bill()[2],unknown[2])
    assert.equal(bill()[1],own)
    assert.match(feedback(),/看板还停在第 4 版/)
    action('refresh')
    assert.deepEqual(bill(),first)
    assert.match(record(),/回报中断.*运单系统.*重读运单/)
    action('dock-undo','dock-undo','dock-undo')
    assert.equal(record(),before)
    action('deliver')
    assert.deepEqual(bill(),first)
    assert.equal(!!control('reprice'),interleave==='other')
    if(interleave==='other'){
      assert.match(feedback(),/只认单号.*第 6 版/)
      const saved=record()
      action('reprice')
      if(method!=='file')action('rest')
      action('ask')
      assert.match(txt(one('.rt-order')),/周五.*第 5 版/)
      assert(!control('deliver'))
      action('approve')
      assert(!control('other')&&control('match'))
      action('deliver')
      assert.deepEqual(bill().slice(1),['写入第 6 版','周四 '+target+' · 第 6 版'])
      assert(record().startsWith(saved))
    }
    cases++
  }
}
assert.equal(cases,36)
reset()
assert.equal(focus(),control('cargo-case'))
assert(idle('dock-undo')&&!one('.rt-previous')&&!record())
action('file')
click('[data-rt-fold="events"] summary')
action('ask')
assert(one('[data-rt-fold="events"]').open)
const preserved=record()

// Change the object, connection and approval point independently. The next
// operator inherits the layout but works on a fresh copy of edition seven.
const pick=(a,b,c)=>{action('spot-'+a);field('method',b);field('when',c)}
action('test')
assert.match(map(),/点一个对象.*选一个接法.*安放人工确认/)
action('city-reset')
let trials=0
for(let stage=0;stage<3;stage++){
  if(stage){
    action('show-next')
    assert(focus().hasAttribute('data-rt-brief'))
    assert.match(txt(one('.rt-city-art figcaption')),/第 7 版/)
    action('test')
    assert.match(map(),/还要改/)
  }
  const expectedMethod=['file','live','task'][stage]
  const expectedPlace=['outside','inline','outside'][stage]
  for(const site of ['rail','lane'])for(const method of ['file','task','live'])for(const when of ['before','outside','inline','late']){
    pick(site,method,when)
    action('test')
    const correct=site==='rail'&&method===expectedMethod&&when===expectedPlace
    assert.equal(!!control('retry-map')||!!control('map-yes'),correct)
    assert.equal(!!control('map-yes'),correct&&stage===1)
    assert.equal(map().includes('街道 18'),site==='lane')
    assert.match(txt(control('spot-rail')),/柳塘/)
    if(when==='late')assert.match(map(),/停在写入之前/)
    if(when==='before')assert.match(map(),/允许检查不能算批准落图/)
    action('city-undo')
    assert.equal(focus(),control('test'))
    trials++
  }
  pick('rail',expectedMethod,expectedPlace)
  action('test')
  if(stage===1){
    assert(!control('show-next'))
    action('map-stop')
    assert.match(map(),/停在预览.*没有送出拒绝.*第 7 版/)
    assert.match(txt(control('spot-rail')),/柳塘/)
    action('city-undo')
    action('map-no')
    assert.match(map(),/拒绝.*第 7 版/)
    assert.match(txt(control('spot-rail')),/柳塘/)
    action('city-undo','map-yes')
    assert.match(txt(control('spot-rail')),/柳桥/)
    assert.match(txt(control('spot-lane')),/柳塘/)
    assert.match(txt(one('.rt-city-art figcaption')),/第 8 版/)
    assert.match(one('.rt-mapface svg').getAttribute('aria-label'),/街道 18 叫柳塘，车站 81 叫柳桥/)
  }
}
assert.equal(trials,72)
assert(!control('show-next')&&control('from-west'))
action('from-west')
assert.match(map(),/16:20.*街道 18.*没有核对车站/)
action('from-north')
assert.match(map(),/15:35.*车站 81.*早一步/)
action('from-south')
assert.match(map(),/夜班找回.*16:08.*车站 81.*第 7 版/)
assert(!control('from-west'))
action('city-undo')
assert.equal(focus(),control('from-south'))
action('retry-map','test','from-south')
assert.match(map(),/夜班找回/)
action('city-reset')
assert(focus().hasAttribute('data-rt-brief'))
assert(!one('[data-rt-fold="plans"]')&&idle('city-undo'))
assert.equal(record(),preserved)
close()
console.log('OAI-07 · '+cases+' 组改签交错与回报双序、'+trials+' 份地图布置、交班时间与对象、回退重置和站内锚点通过')
