'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {assert,one,all,host,window,document,click,change,inspect,close}=require('./harness.cjs')('DS-03')
const root=path.resolve(__dirname,'../..')
const read=name=>fs.readFileSync(path.join(root,name),'utf8')
const trim=node=>node.textContent.replace(/\s+/g,' ').trim()
const out=k=>trim(one('[data-tide-out="'+k+'"]'))
const btn=k=>one('[data-tide="'+k+'"]')
const pick=k=>one('[name="tide-'+k+'"]')
const land=k=>one('[data-tide-focus="'+k+'"]')
const active=()=>document.activeElement
const press=(...keys)=>{
  for(const key of keys){
    const b=btn(key)
    assert(b&&!b.closest('[hidden]')&&!b.disabled&&b.getAttribute('aria-disabled')!=='true','Unavailable '+key)
    b.focus()
    click(b)
  }
}
function set(key,value){
  const node=pick(key)
  node.focus()
  change(node,value)
  assert.equal(node,pick(key))
  assert.equal(active(),node)
  assert.equal(node.value,String(value))
}
function radio(key,value){
  const node=one('[name="tide-'+key+'"][value="'+value+'"]')
  assert(node&&!node.closest('[hidden]'))
  node.focus()
  click(node)
  assert.equal(active(),node)
  assert(node.checked)
}
function packet(key){
  const source=read('site/library/'+key+'.js')
  return JSON.parse(source.slice(source.indexOf('=')+1).trim().replace(/;$/,''))
}
function references(){
  const data=packet('DS-03')
  assert.equal(data.media.length,8)
  const doc=read('raw/deepseek/03-community/article.md').split('\n')
  assert.match(doc[16],/官方 API.*154 万.*约 92 万亿/)
  assert.match(doc[22],/约 60% 的活跃用户制作或安装了至少一款第三方插件/)
  assert.match(doc[74],/前期意向收集/)
  assert.match(doc[76],/内置功能同样可以被第三方插件替换/)
  assert.deepEqual([...new Set(all('[data-exhibit]').map(el=>Number(el.dataset.exhibit)))].sort(),[0,1,2,3,4,5,6,7])
  for(const [i,n] of [19,21,25,37,47,57,67,81].entries()){
    const file=data.media[i].file
    assert(doc[n-1].includes(file))
    assert(fs.existsSync(path.join(root,'site/local-media/DS-03',file)))
  }
  for(const a of all('a')){
    const [area,id,part,tail]=a.hash.slice(1).split('/')
    assert(['source','learn'].includes(area))
    const key=area==='source'?id:id+'-'+part,section=area==='source'?part:tail
    assert(packet(key).parts.some(p=>p.id===section||p.html.includes('id="'+section+'"')),a.hash)
  }
  assert.equal(land('press-result'),null)
  assert.equal(out('mix'),'')
  assert.equal(out('stage-result'),'')
  assert.match(trim(one('.td-clips')),/58\.94%.*用户创建或使用自定义插件.*约 60%.*活跃用户制作或安装至少一款第三方插件/)
  assert.match(trim(one('#tide-makers')),/219\.7k.*256\.9k.*16\.9%.*14\.5%/)
}
function printing(){
  const grid=()=>[0,1,2].map(i=>out('story-'+i))
  const base=grid()
  assert.equal(out('bill'),'')
  press('estimate-same')
  assert.match(out('bill'),/估对了.*0 ＋ 0 ＋ 0 × 4 ＋ 3 × 10 ＝ 30/)
  assert.deepEqual(grid(),base)
  press('press-undo')
  assert.equal(out('bill'),'')
  assert.equal(active(),btn('estimate-same'))
  press('print-0','estimate-less')
  assert.match(out('bill'),/10 ＋ 0 ＋ 1 × 4 ＋ 3 × 10 ＝ 44/)
  assert.match(grid()[0],/甲样.*第 1 张 · 还缺图源/)
  press('plus')
  assert.match(grid()[0],/甲样.*第 1 张 · 还缺图源/)
  assert.equal(out('bill'),'')
  assert.match(out('prior'),/甲样.*44 分钟/)
  const log=out('log')
  click(btn('plus'))
  assert.equal(out('log'),log)
  press('print-0','print-2','print-1','estimate-same')
  assert.match(out('bill'),/估对了.*10 ＋ 4 ＋ 4 × 4 ＋ 0 × 10 ＝ 30/)
  assert.equal(active(),land('press-result'))
  press('correction')
  assert.match(out('prior'),/江野.*3 稿.*30 分钟/)
  assert.match(grid()[0],/方明.*江野.*图源待改/)
  assert.match(grid()[2],/陶原.*第 3 张 · 采用/)
  assert.match(out('summary'),/4 张出样 · 2 稿采用/)
  press('estimate-more')
  assert.match(out('bill'),/交接 40 分钟.*渡口.*由原流程补齐/)
  press('press-undo','press-undo')
  assert.match(out('bill'),/江野.*交接 30 分钟/)
  assert.doesNotMatch(grid()[0],/方明/)
  press('press-reset','plus','print-0','print-0','print-0','estimate-more')
  assert.match(out('bill'),/交接 46 分钟.*3 张，插件交成 1 稿/)
  press('press-reset','correction','plus','print-2','print-0','print-1','estimate-less')
  assert.match(out('bill'),/交接 26 分钟.*3 张，插件交成 3 稿/)
  assert.match(grid()[0],/方明.*方明.*采用/)
  const saved=out('bill')
  press('press-back')
  assert.equal(active(),btn('print-0'))
  const panel=host.parentNode
  host.remove();panel.append(host)
  assert.equal(out('bill'),saved)
  click('[data-tide-details=log]>summary')
  press('press-reset')
  assert.deepEqual(grid(),base)
  assert(!one('[data-tide-details=log]').open)
  assert.equal(out('prior'),'')
  // All orders for a new edition, an attribution change and three proofs.
  let count=0
  const vary=(actions,remaining)=>{
    if(remaining.length){
      for(const k of remaining)vary([...actions,k],remaining.filter(a=>a!==k))
      return
    }
    const i=k=>actions.indexOf(k)
    const valid=1+Number(i('print-2')>i('plus'))+
      Number(i('print-0')>i('plus')&&i('print-0')>i('correction'))
    const expected=26+10*(3-valid)
    press(...actions,'estimate-'+(expected<30?'less':'more'))
    assert.match(out('bill'),/估对了/)
    assert(out('bill').includes('交接 '+expected+' 分钟'))
    assert(out('summary').includes('· '+valid+' 稿采用'))
    press('press-reset')
    count++
  }
  vary([],['plus','correction','print-0','print-1','print-2'])
  assert.equal(count,120)
  inspect()
}
function periods(){
  const people=[27.1,42.9,66.5,113,140,154],daily=[24.2,33.7,51.2,77.4,87.1,92.1]
  const length=i=>i===5?1:7
  const total=i=>Number((daily[i]*length(i)).toFixed(1))
  for(const [k,source,max] of [['users',people,160],['tokens',daily,100]]){
    const bars=all('.td-'+k+'>div>div')
    assert.equal(bars.length,6)
    bars.forEach((v,i)=>assert(Math.abs(parseFloat(v.style.height)-source[i]*100/max)<1e-6))
  }
  press('guess-more')
  assert.match(out('result'),/多约 5\.74%/)
  set('measure','span')
  assert.equal(out('result'),'')
  assert.match(out('previous'),/5\.74%/)
  press('guess-more')
  assert.match(out('result'),/再对一下.*少约 84\.89%.*609\.7 T/)
  set('measure','person')
  press('guess-less')
  assert.match(out('result'),/少约 3\.87%.*62\.21 M.*59\.81 M/)
  assert.match(out('result'),/每段分别计算.*该段的天数/)
  assert.doesNotMatch(out('result'),/两列都用同一段天数/)
  set('measure','repeat')
  assert(one('[data-td-make]').hidden)
  press('guess-less','split-40','split-80')
  assert.match(out('mix'),/多用 20 M.*40 M.*88\.1 T/)
  press('period-undo')
  assert.match(out('mix'),/少用 20 M/)
  set('next','4')
  assert.match(out('duplicate'),/同一段/)
  click(btn('guess-open'))
  assert.equal(out('result'),'')
  assert.equal(out('mix'),'')
  press('period-reset')
  const value=(i,k)=>k==='day'?daily[i]:k==='span'?total(i):daily[i]/people[i]
  let pairs=0
  for(let a=0;a<6;a++){
    set('base',a)
    for(let b=0;b<6;b++){
      set('next',b)
      if(a===b){
        assert.equal(btn('guess-more').getAttribute('aria-disabled'),'true')
        continue
      }
      for(const k of ['day','span','person','repeat']){
        set('measure',k)
        const rate=(value(b,k)/value(a,k)-1)*100
        press('guess-'+(k==='repeat'?'open':rate>0?'more':'less'))
        assert.match(out('result'),k==='repeat'?/判断对了.*还看不出.*不能认定同一批人/:/这个标题有依据/)
        if(k==='repeat')assert.doesNotMatch(out('result'),/这个标题有依据/)
        assert.equal(active(),land('period-result'))
        if(k!=='repeat'){
          const pct=Number(out('result').match(/约 ([\d,.]+)%/)[1].replace(/,/g,''))
          assert(Math.abs(pct-Math.abs(rate))<=.005001)
          continue
        }
        assert(!one('[data-td-make]').hidden)
        for(const n of [40,60,80]){
          press('split-'+n)
          const parts=all('.td-mixline')
          assert.equal(parts.length,2)
          for(const [idx,col] of [a,b].entries()){
            const nums=trim(parts[idx]).match(/核账\s*\(([\d.]+) ＋ ([\d.]+)\) × (\d+) 天 ＝ ([\d.]+) T/)
            assert.equal(Number(nums[3]),length(col))
            assert.equal(Number(nums[4]),total(col))
            assert.equal(Number(nums[1]),idx===0?6:n/10)
            assert(Math.abs(Number(nums[1])+Number(nums[2])-daily[col])<1e-8)
          }
        }
        pairs++
      }
    }
  }
  assert.equal(pairs,30)
  press('period-reset')
  assert.equal(pick('base').value,'4')
  assert.equal(pick('measure').value,'day')
  assert.equal(out('previous'),'')
  inspect()
}
function lists(){
  assert.equal(out('list-result'),'')
  for(const value of ['', '-1','1.86','0.001','NaN','半万','1e0']){
    set('common',value);press('overlap')
    assert.equal(out('list-result'),'')
    assert.match(out('warning'),/不能超过/)
    assert.equal(active(),pick('common'))
  }
  set('common','1.30');press('overlap')
  assert.match(out('list-result'),/恰好.*3\.49 万.*仅 GitHub 1\.64 万.*仅 npm 0\.55 万/)
  set('common','1.50')
  assert.match(out('list-last'),/1\.30 万.*恰合/)
  assert.equal(out('list-result'),'')
  press('overlap')
  assert.match(out('list-result'),/还差 0\.20 万/)
  press('list-undo','list-undo')
  assert.equal(pick('common').value,'1.30')
  assert.match(out('list-result'),/恰好/)
  for(let hundred=0;hundred<=185;hundred++){
    set('common',(hundred/100).toFixed(2));press('overlap')
    const found=out('list-result')
    assert.equal(active(),land('list-result'))
    assert(found.includes('＝ '+((479-hundred)/100).toFixed(2)+' 万'))
    assert.match(found,hundred<130?/超出总数/:hundred===130?/恰好排满/:/一截空位/)
    const bar=one('.td-npm')
    assert(Math.abs(parseFloat(bar.style.marginLeft)-(294-hundred)*100/479)<.0001)
    assert.equal(all('.td-shared').length,hundred?2:0)
    assert.equal(all('.td-limit').length,3)
  }
  press('list-reset')
  assert.equal(active(),pick('common'))
  assert.equal(pick('common').value,'0')
  assert.equal(out('list-result'),'')
  inspect()
}
function handoffs(){
  const checked=()=>out('stage-result')
  const next=()=>btn('next-scene')
  const rows=(...keys)=>press(...keys.map(k=>'charge-'+k))
  const submit=(m,f)=>{radio('move',m);radio('flip',f);press('check-stage')}
  const activeRows=()=>all('[data-tide^="charge-"][aria-pressed="true"]').map(b=>b.dataset.tide.slice(7))
  press('check-stage')
  assert.match(checked(),/还缺计时单、交接决定、改判条件/)
  rows('log','fit','east','west','fix')
  submit('ask','yes')
  assert.match(checked(),/30 分钟.*日报摘录.*没收齐.*决定可以保留/)
  assert(!next())
  rows('full','log')
  assert.equal(checked(),'')
  const ledger=['fit','full','east','west','fix']
  for(const [i,[right,changes]] of [['ask',['yes','more','people']],['new',['extra','rename','called']],['old',['base','release','cancel']]].entries()){
    if(i===1){
      rows('log','void')
      submit('new','extra')
      assert.match(checked(),/41 分钟.*不能用上面的勾选合计签字.*按有效工单.*按同一批有效工单复算/)
      assert.doesNotMatch(checked(),/30 分钟|确实足以改判|可以签下/)
      assert(!next())
      rows('log','void')
    }
    if(i===2){
      assert.deepEqual(activeRows(),ledger)
      submit('old','base')
      assert.match(checked(),/30 分钟.*改过/)
      assert(!next())
      rows('void')
      press('check-stage')
      assert.match(checked(),/34 分钟.*实耗还是预留/)
      rows('void','tail')
      ledger.push('tail')
    }
    for(const move of ['old','ask','new']){
      for(const flip of changes){
        submit(move,flip)
        assert.equal(active(),land('stage-result'))
        assert.equal(checked().includes('决定可以保留'),move===right)
        assert.equal(checked().includes('确实足以改判'),flip===changes[0])
        assert.equal(checked().includes('可以签下'),move===right&&flip===changes[0])
        assert.equal(!!next(),i<2&&move===right&&flip===changes[0])
      }
    }
    for(const k of ledger){
      rows(k)
      submit(right,changes[0])
      assert(!checked().includes('可以签下'))
      rows(k)
    }
    submit(right,changes[0])
    assert.match(checked(),/可以签下/)
    if(i<2){
      const before=checked()
      press('next-scene')
      assert.equal(active(),land('stage-top'))
      assert.equal(checked(),'')
      assert.equal(all('[name=tide-move]:checked,[name=tide-flip]:checked').length,0)
      assert.deepEqual(activeRows(),ledger)
      press('stage-undo')
      assert.equal(checked(),before)
      assert.equal(active(),next())
      press('next-scene')
    }
  }
  assert.match(out('archive'),/16:00.*30 分钟.*16:30.*30 分钟/)
  assert.doesNotMatch(out('archive'),/34 分钟/)
  assert.match(checked(),/34 分钟比 34 分钟.*36 分钟/)
  click('[data-tide-details=history]>summary')
  press('stage-reset')
  assert.equal(active(),land('stage-top'))
  assert(!one('[data-tide-details=history]').open)
  assert.equal(checked(),'')
  assert.equal(btn('charge-tail'),null)
  assert.equal(activeRows().length,0)
  assert.equal(all('[name=tide-move]:checked,[name=tide-flip]:checked').length,0)
  inspect()
}
references()
printing()
periods()
lists()
handoffs()
close()
console.log('DS-03 OK · 8 exhibits, local anchors, 120 printing orders, 30 date pairs × 4 measures, 90 cohort splits, 186 directory overlaps, three handoffs, reversals, focus and resets')
