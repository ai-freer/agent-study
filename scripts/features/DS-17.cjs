'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {host,one,all,document,click,change,inspect,assert,close}=require('./harness.cjs')('DS-17')
const site=path.resolve(__dirname,'../../site')
const lab=name=>one('[data-kv17-lab="'+name+'"]')
const within=(name,selector)=>lab(name).querySelector(selector)
const key=(name,k)=>within(name,'[data-kv17="'+k+'"]')
const text=(name,selector)=>within(name,selector)?.textContent.trim().replace(/\s+/g,' ')||''
const report=name=>text(name,'.kv17-answer')
const entries=name=>lab(name).querySelectorAll('[data-kv17-log] li').length
function play(name,...steps){
  for(const pair of steps){
    const [k,v]=pair.split('=')
    const el=key(name,k)
    assert(el&&!el.disabled&&!el.closest('[hidden]'),name+' missing '+pair)
    el.focus()
    if(v!==undefined){
      assert([...el.options].some(o=>o.value===v))
      change(el,v)
      assert.equal(key(name,k),el,'changed select '+k)
      assert.equal(document.activeElement,el,'select lost focus '+k)
      assert.equal(el.value,v)
    }else{
      click(el)
      if(k==='reset'){
        assert.equal(document.activeElement,within(name,'[data-kv17-focus=start]'))
        assert(key(name,'undo').disabled)
        assert.equal(report(name),'')
        assert.equal(entries(name),0)
      }else if(k==='undo')assert(lab(name).contains(document.activeElement))
      else if(k.startsWith('vol-'))assert.equal(key(name,k),document.activeElement)
      else assert.equal(document.activeElement,within(name,'.kv17-answer strong'),k)
    }
  }
  return report(name)
}
const run=name=>(...steps)=>play(name,...steps)
const prefill=run('replay'),curve=run('curve'),cost=run('cost'),atlas=run('atlas')
function library(id){
  const src=fs.readFileSync(path.join(site,'library',id+'.js'),'utf8')
  return JSON.parse(src.slice(src.indexOf('=')+1).replace(/;\s*$/,''))
}
for(const a of all('a[href]')){
  const url=a.getAttribute('href')
  const match=/^#(source|learn)\/([^/]+)\/(?:([0-9]+)\/)?([^/]+)$/.exec(url)
  assert(match,url)
  const [,kind,p,q,anchor]=match
  const id=kind==='source'?p:p+'-'+q
  if(id==='DS-17'&&host.querySelector('[id="'+anchor+'"]'))continue
  if(['0-1','DS-04'].includes(id)&&!anchor.startsWith('s')){
    assert(fs.readFileSync(path.join(site,'features',id+'.js'),'utf8').includes('id="'+anchor+'"'),url)
    continue
  }
  assert(library(id).parts.some(part=>part.id===anchor||part.html.includes('id="'+anchor+'"')),url)
}
const media=library('DS-17').media
function links(){
  for(const n of all('[data-exhibit]')){
    const asset=media[+n.dataset.exhibit]
    assert(asset&&n.textContent.includes('第 '+asset.page+' 页'),n.outerHTML)
    assert(fs.existsSync(path.join(site,'local-media','DS-17',asset.file)))
  }
  for(const img of all('.kv17-paper image')){
    const f=img.getAttribute('href')
    const button=img.closest('figure').querySelector('[data-exhibit]')
    assert.equal(f,'local-media/DS-17/'+media[+button.dataset.exhibit].file)
  }
}
links()
const styles=document.createElement('style')
styles.textContent=fs.readFileSync(path.join(site,'features','DS-17.css'),'utf8')
document.head.append(styles)
assert(styles.sheet.cssRules.length>0)
assert(styles.textContent.includes('@media(forced-colors:active)'))
assert.equal(all('.kv17-layers i').length,40)
for(const [mode,num] of [['S',2],['F',4],['I',4],['r',30]])assert.equal(all('.kv17-cell-'+mode).length,num)
assert(!one('.kv17-answer'))
assert(!within('replay','.kv17-redo'))
assert(!within('replay','.kv17-tally'))
assert.equal(all('.kv17-strip').length,3)
assert.match(prefill('pass-none'),/再看.*两边都过.*只补局部.*重合 96/)
assert.match(text('replay','.kv17-tally'),/160 个位置.*128 个旧位置.*32 个新位置.*第 353 位/)
assert.match(prefill('local=kept','pass-d'),/判断相符.*只过解码器/)
assert.equal(entries('replay'),2)
click(within('replay','summary'))
prefill('undo')
assert(within('replay','details').open)
assert.equal(entries('replay'),1)
assert(!report('replay'))
assert.match(prefill('undo'),/重合 96/)
assert.match(prefill('hit=384','pass-both'),/新输入.*没有重合/)
assert.match(prefill('hit=512','pass-both'),/重合 128/)
assert.match(prefill('local=kept','pass-d'),/只过解码器/)
assert.match(text('replay','.kv17-tally'),/编码器经过 0 个位置/)
prefill('hit=0')
assert(key('replay','local').disabled)
assert.match(prefill('pass-both'),/新输入/)
assert.match(prefill('undo','undo'),/只过解码器/)
assert.equal(key('replay','local').value,'kept')
const hitOptions=[0,64,128,256,384,480,512],spots=[...key('replay','spot').options].map(e=>+e.value)
let boundaries=0
for(const hit of hitOptions)for(const kept of hit?[false,true]:[false]){
  prefill('reset','hit='+hit)
  if(kept)prefill('local=kept')
  const expected=512-hit+(kept?0:Math.min(128,hit))
  for(const pos of spots){
    const enc=pos>hit||(!kept&&hit-pos<128),dec=512-pos<128
    const mode=enc?(dec?'both':'e'):(dec?'d':'none')
    prefill('spot='+pos)
    assert(!report('replay'))
    const msg=prefill('pass-'+mode)
    assert.match(msg,/判断相符/)
    assert.equal(msg.includes('新输入'),pos>hit)
    assert.equal(msg.includes('只补局部'),pos<=hit&&enc)
    assert(text('replay','.kv17-tally').includes('编码器经过 '+expected+' 个位置'))
    assert.equal(within('replay','.kv17-strips .kv17-probe')!==null,true)
    boundaries++
  }
}
prefill('reset')
inspect()

assert.match(curve('test-pass'),/推不翻.*82\.4%.*90\.6%/)
const origin=text('curve','[data-kv17-log] li')
assert.match(curve('a=90','test-pass'),/找到.*实线向下，虚线向上/)
assert.match(curve('test-out'),/推不翻.*实线向下，虚线向上/)
assert.equal(text('curve','[data-kv17-log] li:last-child'),origin)
assert.match(curve('a=75','b=80','test-out'),/找到.*54\.1 千.*45\.3 千.*虚线向下/)
assert.match(curve('a=80','test-pass'),/同一个点/)
assert.equal(lab('curve').querySelectorAll('.kv17-guide').length,1)
assert.match(curve('a=100','test-out'),/调低/)
assert.equal(lab('curve').querySelectorAll('.kv17-guide').length,2)
assert.match(curve('sheet=mean','a=80','b=90','test-pass'),/暂不判方向/)
assert.match(curve('a=75','b=80','test-out'),/不能检验.*虚线向下.*八项推理任务的均值.*不属于/)
assert.match(curve('a=25','b=100','test-pass'),/67\.1%.*76\.3%/)
assert.match(curve('sheet=mini','test-pass'),/66\.0%.*74\.2%/)
assert.match(curve('a=75','b=80','test-out'),/不能检验.*靠得太近.*每次回答.*右上/)
assert.match(curve('test-pass'),/找到.*实线向下/)
assert.match(curve('sheet=claude','test-pass'),/推不翻.*实线向上，虚线向下/)
assert.match(curve('test-out'),/找到/)
assert.match(curve('sheet=simple','a=40','b=50','test-pass'),/找到.*43\.6%.*41\.8%/)
assert.match(curve('test-out'),/不能检验.*SimpleQA-Verified/)
assert.match(curve('undo'),/找到/)
assert.match(curve('a=75','b=80','test-out'),/不能检验.*2\.3 千.*2\.3 千.*一位小数.*1\.3 个 PDF 点.*六组编码/)
assert.doesNotMatch(text('curve','.kv17-answer'),/找到.*反例/)
assert.match(curve('sheet=term','test-out'),/找到.*反例.*第 48 页 B\.2/)
for(const sheet of ['term','claude','mini','mean','simple']){
  curve('sheet='+sheet)
  links()
  const box=within('curve','svg').getAttribute('viewBox').split(' ').map(Number)
  for(const point of [25,30,40,50,60,70,75,80,90,100]){
    curve('b='+point)
    const markers=[...lab('curve').querySelectorAll('.kv17-guide')]
    for(const m of markers){
      const [,x,y,z]=m.getAttribute('d').match(/^M([\d.]+) ([\d.]+) V([\d.]+)$/)
      assert(+x>box[0]&&+x<box[0]+box[2]&&+y>box[1]&&+z<box[1]+box[3])
    }
  }
}
curve('reset')
inspect()

// Table 4 is now a static analytical comparison table marking both column peaks and tool/version caveats.
assert.equal(all('[data-kv17-lab="frame"]').length,0)
const staticRows=all('.kv17-tbl tbody tr')
assert.equal(staticRows.length,8)
assert.equal(all('.kv17-tbl td.kv17-peak').length,2)
assert.match(one('.kv17-tbl').textContent.replace(/\s+/g,' '),/mini-SWE.*74\.2 ▲.*DSH Minimal.*90\.6 ▲.*68\.4–69\.8/)

assert.match(cost('bet-single'),/分母.*团队更高.*9\.65/)
assert.match(cost('recheck=43','bet-team'),/相符.*团队更高.*1\.00.*＞.*883/)
assert.match(cost('recheck=44','bet-single'),/相符.*单人更高.*1\.00.*＜.*884/)
assert.match(cost('undo','undo'),/相符.*团队更高.*883/)
assert.match(cost('recheck=0','spend=1800','bet-single'),/相符.*0\.49/)
assert.match(cost('deadline=p1','bet-single'),/0\.80 个百分点/)
assert.match(cost('deadline=p12','bet-missing'),/相符.*没列/)
assert.doesNotMatch(report('cost'),/9\.65|20\.39|30\.04/)
assert.match(cost('spend=600','bet-team'),/相符.*更高.*幅度/)
assert.match(cost('deadline=f20','spend=690','recheck=10','bet-even'),/相符.*持平.*4\.70.*＝ 1\.00/)
assert.match(cost('recheck=0','bet-team'),/相符.*团队更高/)
assert.match(cost('recheck=20','bet-single'),/相符.*单人更高/)
assert.match(cost('deadline=f1','bet-team'),/相符.*3\.00 个百分点/)
links()
cost('reset')
inspect()

// Both evidence masks and each decision are evaluated independently.
const early=['vol-0-0','vol-0-1','vol-1-0','vol-1-1','vol-1-2']
const late=['vol-0-0','vol-0-1','vol-0-2','vol-1-1','vol-1-2']
assert.match(atlas('vote-joint'),/决定可留.*漏圈/)
assert.doesNotMatch(report('atlas'),/2\/4|3\/4|桥梁/)
assert.match(atlas('vol-0-3','vote-alone'),/决定和圈选都要复核.*没交/)
assert.match(atlas('vol-0-3',...early,'vote-alone'),/圈选可留.*独编 2\/4，合编 3\/4/)
assert.match(atlas('vote-joint'),/决定和圈选对得上.*这次作参照/)
const archive=text('atlas','[data-kv17-log] li:first-child')
assert.match(atlas('cut=1','vote-joint'),/都要复核.*独编漏圈.*合编圈进/)
assert.equal(text('atlas','[data-kv17-log] li:nth-child(2)'),archive)
assert.match(atlas('vote-alone'),/决定可留.*独编漏圈.*合编圈进/)
assert.match(atlas('vol-0-2','vol-1-0','vote-alone'),/上次.*选合编.*晚稿里独编/)
assert.match(atlas('basis=1','vote-wait'),/圈选可留.*运行就要 140 点/)
assert.match(atlas('vote-alone'),/决定和圈选对得上.*仍成立/)
assert.match(atlas('cut=0','vol-0-2','vol-1-0','vote-wait'),/决定和圈选对得上.*不能当作零/)
assert.match(atlas('fee=1','vote-tie'),/合编 3 × 100 ÷ 150.*2\.00/)
assert.match(atlas('fee=2','vote-alone'),/上次.*同样好.*只换复核报价/)
assert.match(atlas('basis=0','vote-joint'),/上次.*选独编.*是否按费用/)
assert.match(atlas('undo','undo'),/上次.*同样好.*只换复核报价/)
assert.equal(key('atlas','basis').value,'1')
assert.match(atlas('cut=1','vol-1-0','vol-0-2','fee=1','vote-alone'),/同时改了 2 项/)
assert.match(atlas('cut=0','vol-0-2','vol-1-0','vote-tie'),/上次.*选独编.*晚稿里独编/)
atlas('reset')
assert(!within('atlas','.kv17-reference'))
let calls=0
for(const cut of [0,1])for(const basis of [0,1])for(const fee of [0,1,2]){
  const right=!basis?(cut?'alone':'joint'):cut?'alone':['wait','tie','alone'][fee]
  atlas('reset','cut='+cut,'basis='+basis,'fee='+fee,...(cut?late:early))
  for(const vote of ['alone','joint','tie','wait']){
    const msg=atlas('vote-'+vote)
    assert.equal(msg.startsWith('决定和圈选对得上'),vote===right)
    assert.equal(msg.startsWith('圈选可留'),vote!==right)
    if(!fee)assert.doesNotMatch(msg,/÷ 14[0]|÷ 15[0]|÷ 16[0]/)
    if(cut&&basis&&!fee)assert.match(msg,/赶不上/)
    atlas('undo','vol-0-1')
    const bad=atlas('vote-'+vote)
    assert.equal(bad.startsWith('决定可留'),vote===right)
    assert.equal(bad.startsWith('决定和圈选都要复核'),vote!==right)
    assert.match(bad,/独编漏圈/)
    atlas('undo','undo')
    calls+=2
  }
}
atlas('reset')
for(const name of ['replay','curve','cost','atlas']){
  assert(!report(name))
  assert.equal(entries(name),0)
}
links()
close()
console.log('DS-17 OK · '+boundaries+' 组命中位置，五幅原图与双轴，静态表 4 极值与差异，等价与舍入，'+calls+' 组交印判断，撤销、焦点及证据入口')

