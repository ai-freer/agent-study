'use strict'
// Isolated in-memory cabinet. The window is recomputed in this test from the cost assumptions.
const {inspect,host,document,all,one,click,change,assert,close}=require('./harness.cjs')('Goog-02')
const fs=require('node:fs'),path=require('node:path')
const q=k=>one('[data-gg="'+k+'"]')
const tag=id=>'[data-gg-lab="'+id+'"] '
const content=n=>n.textContent.replace(/\s+/g,' ').trim()
const text=(id,sel='.gg-reply')=>content(one(tag(id)+sel))
const match=(k,re,sel)=>assert.match(text(k,sel),re)
function run(...items){
  for(const item of items){
    const [k,v]=item.split('=')
    const el=q(k)
    assert(el&&!el.disabled&&!el.closest('[hidden]'),item)
    el.focus()
    if(v===undefined)click(el)
    else{
      assert([...el.options].some(o=>o.value===v),item)
      change(el,v)
      assert.equal(document.activeElement,el,k+' retains focus')
      assert.equal(el,q(k))
    }
    const active=document.activeElement
    assert(host.contains(active)&&!active.disabled&&!active.closest('[hidden]'),item)
  }
}
const count=(sel,n)=>assert.equal(all(sel).length,n)
function cabinet(){
  const say=re=>match('drawer',re)
  count('.gg-blank',28)
  run('shortcut');say(/旧卡片/)
  run('reserve');say(/只问数量/)
  run('out','stock');say(/没有向柜台发/)
  run('answer');say(/还不能答.*未送入/)
  run('drop','stock','feed','out','answer');say(/缺借出数/)
  run('return','feed','answer');say(/过期/)
  count('.gg-brick',23)
  run('stock','feed','answer');say(/不同的清单/);count('.gg-blank',28)
  run('out','feed','answer');say(/两组够用/);count('.gg-brick',24)
  run('hold');say(/没请人留件/)
  run('want=keep','hold');say(/缺在册和借出数/)
  run('stock','feed','out','feed','out','reserve');say(/初稿不能当留件单/)
  run('hold');say(/同版副本未采用/);assert.doesNotMatch(text('drawer'),/旧回件/)
  let n=0
  for(const via of ['mcp','local'])for(const role of ['coach','helper'])for(const want of ['read','keep'])
    for(const returns of [false,true])for(const step of ['stock','out']){
      run('drawer-reset','via='+via,'who='+role,'want='+want)
      if(returns)run('return')
      run(step,'feed',step==='stock'?'out':'stock','feed','answer')
      count('.gg-brick',returns?24:23)
      count('.gg-out',returns?4:5)
      say(returns?/正好/:/还缺 1 块/)
      run(via==='local'?'via=mcp':'via=local','hold')
      const permitted=want==='keep'&&role==='coach'
      if(permitted&&!returns){run('reserve');say(/初稿不能当留件单/);run('hold')}
      if(permitted&&returns){say(/柜台确认 L2.*可用 0/);assert(!q('reserve'));run('drawer-undo');assert(q('reserve'))}
      else if(permitted)say(/数量未到/)
      else{
        assert.equal(text('drawer').includes('值日生只能查询'),role==='helper')
        assert.equal(text('drawer').includes('这次只问数量'),want==='read')
      }
      n++
    }
  run('drawer-reset');inspect();return n
}
function budget(){
  let n=0
  run('all')
  match('loop',/差 200 Token/)
  match('loop',/3800/ ,'.gg-window')
  run('snapshot','limit=6','all')
  match('loop',/差 200 Token/);match('loop',/3800/ ,'.gg-window')
  run('limit=5','all','trim');match('loop',/腾出 300/)
  run('all');match('loop',/还差 300 Token/)
  run('size=2','all');match('loop',/可用 23/)
  match('loop',/调用次数差 3/ ,'.gg-paper')
  run('size=20');match('loop',/装不下/);assert.equal(q('size').value,'2')
  run('loop-reset','plan=word','once')
  match('loop',/没有查柜台/);assert(!q('size'));match('loop',/1000/ ,'.gg-window')
  for(const plan of ['pair','stock'])for(const size of [1,2,20])for(const fault of ['twice','shape','ok','stuck'])for(let limit=1;limit<=6;limit++){
    run('loop-reset','plan='+plan,'size='+size,'fault='+fault,'limit='+limit,'all')
    const fail=({twice:2,shape:1,ok:0,stuck:Infinity})[fault]
    const max=Math.min(limit,Math.floor((3000-120*size)/400))
    const calls=Math.min(fail+(plan==='stock'||size===1?1:2),max)
    const complete=calls>fail&&(plan==='stock'||calls===fail+2)
    assert.equal(all(tag('loop')+'.gg-playback li').filter(el=>/第 \d+ 次/.test(el.textContent)).length,calls)
    const final=text('loop')
    assert.equal(/可用 23|未查借出数/.test(final),complete,[plan,size,fault,limit,final].join())
    const sum=all('.gg-strip i').reduce((v,el)=>v+parseFloat(el.style.width),0)
    assert.equal(sum,100)
    assert(text('loop','.gg-window').includes((1000+size*120+calls*400)+' /'))
    if(fault==='shape')match('loop',/单位不明/,'.gg-playback')
    if(!complete&&size===1&&calls>fail)match('loop',/没有装入/)
    const last=text('loop','.gg-window')
    run('trim')
    if(fail>0){
      match('loop',new RegExp('腾出 '+(Math.min(calls,fail)*400-100)))
      run('loop-undo');assert.equal(text('loop','.gg-window'),last)
    }
    n++
  }
  run('loop-reset','size=2','limit=2','all','trim','once')
  match('loop',/用完 2 次调用/)
  run('loop-reset');inspect();return n
}
function film(){
  run('capture','decide-ok');match('film',/预览记录/)
  run('src=master','frame-12','capture','decide-edit')
  match('film',/预览记录/);assert(!q('change-replace'))
  run('attach-0','decide-edit');match('film',/留下这次判断/)
  run('change-cut','decide-edit');match('film',/判断没变.*没有因此改变.*退回改片.*再找/)
  run('rewind','change-allow','decide-edit');match('film',/判断没变.*原来就可查看.*再找/)
  run('rewind','change-replace','decide-edit')
  match('film',/属于旧版/)
  run('attach-1','frame-9','scan','frame-11','scan','decide-ok')
  match('film',/需要改判.*第 8 版/)
  run('film-undo','decide-publish');match('film',/发布超出委托/)
  run('film=sand','src=master','capture','decide-none')
  match('film',/查看约定/)
  run('terms','decide-none','change-again','decide-none');match('film',/判断没变.*再找/)
  run('rewind','change-replace','terms','decide-none');match('film',/判断没变.*再找/)
  run('rewind','change-allow','decide-ok')
  match('film',/还缺第 10、11、12、13/)
  run('frame-9','scan','frame-11','scan','decide-ok');match('film',/需要改判.*实际取回/)
  run('film=pine','src=master','frame-14','scan');match('film',/已到试片末尾/)
  run('frame-9','scan','frame-11','scan','decide-ok','change-replace')
  run('attach-0','attach-1','attach-2','attach-3','frame-9','scan','frame-11','scan','decide-ok')
  match('film',/仍通过，依据已经换版.*第 4 版/)
  let n=0
  for(const film of ['dawn','pine'])for(let mask=0;mask<16;mask++){
    run('film-reset','film='+film,'src=master')
    for(let i=0;i<4;i++)if(mask&(1<<i))run('frame-'+(10+i),'capture')
    const sawBlank=film==='dawn'&&!!(mask&4)
    for(const choice of ['edit','ok','publish','none']){
      run('decide-'+choice)
      const valid=sawBlank?choice==='edit':mask===15&&choice==='ok'
      assert.equal(!!q('change-replace'),valid,[film,mask,choice].join())
      if(!valid&&mask===15&&!sawBlank&&choice!=='publish'){
        sayFilm(choice==='edit'?/没有一帧缺字/:/记录已经齐了/)
        assert.doesNotMatch(text('film'),/没查到|缺一帧的检查/)
      }
      if(!valid&&sawBlank&&choice!=='publish')sayFilm(/已有一帧不符|已核到一帧缺字/)
      if(valid)run('film-undo')
      n++
    }
  }
  run('film-reset');inspect();return n
  function sayFilm(pattern){match('film',pattern)}
}
function links(){
  const anchors=all('a')
  for(const link of anchors){
    const [root,id,section]=link.hash.slice(1).split('/')
    assert.equal(root,'source')
    if(id==='OAI-01'){assert.equal(section,'loop');continue}
    const file=fs.readFileSync(path.resolve(__dirname,'../../site/library/'+id+'.js'),'utf8')
    const data=JSON.parse(file.slice(file.indexOf('=')+1).trim().replace(/;$/,''))
    assert(data.parts.some(row=>row.id===section||row.html.includes('id="'+section+'"')),link.hash)
  }
  return anchors.length
}
console.log('Goog-02',{cabinet:cabinet(),budget:budget(),film:film(),links:links()})
close()
