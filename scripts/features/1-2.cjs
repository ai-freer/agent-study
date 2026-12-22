
'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {one,all,click,change,assert,document,inspect,close}=require('./harness.cjs')('1-2')
const button=k=>one(`[data-um="${k}"]`)
const field=k=>one('#um-'+k)
const area=k=>one(`[data-um-out="${k}"]`)
const txt=n=>n.textContent.replace(/\s+/g,' ').trim()
const view=k=>txt(area(k))
assert.match(txt(one('#experiment').parentElement),/444 轮.*434 至 442 轮.*执行失败按零分.*未重跑 BrowseComp/)
const shown=n=>n&&!n.closest('[hidden]')&&!n.disabled
function go(...actions){
  for(const a of actions){
    const pair=Array.isArray(a)
    const el=pair?field(a[0]):button(a)
    assert(shown(el),'Missing or disabled '+a)
    el.focus()
    if(pair){
      change(el,a[1])
      assert.equal(document.activeElement,el)
      assert.equal(el.type==='checkbox'?el.checked:el.value,el.type==='checkbox'?a[1]:String(a[1]))
    }else click(el)
    assert(document.activeElement.isConnected&&!document.activeElement.closest('[hidden]'),'hidden focus '+a)
  }
}
const headline=k=>txt(area(k).querySelector('strong[tabindex]'))
const focus=k=>assert.equal(document.activeElement,area(k).querySelector('strong[tabindex]'))
const hh=x=>String(Math.floor(x/60)).padStart(2,'0')+':'+String(x%60).padStart(2,'0')
const ref=path.resolve(__dirname,'../../site')
const links=all('a[href]')
for(const a of links){
  const hash=a.getAttribute('href')
  const m=hash.match(/^#(?:source\/([A-Za-z0-9-]+)|learn\/(\d+)\/(\d+))\/([a-z0-9-]+)$/)
  assert(m,hash)
  const id=m[1]||m[2]+'-'+m[3],anchor=m[4]
  if(id==='1-2'&&one('#'+anchor))continue
  if(id==='MiniMax'){
    assert(fs.readFileSync(path.join(ref,'minimax.js'),'utf8').includes("['"+anchor+"',"))
    continue
  }
  const file=fs.readFileSync(path.join(ref,'library',id+'.js'),'utf8')
  const parts=JSON.parse(file.slice(file.indexOf('=')+1).trim().replace(/;$/,'')).parts
  assert(parts.some(p=>p.id===anchor||p.html.includes('id="'+anchor+'"')),hash)
}
assert.equal(all('img').length,3)
for(const img of all('img')){
  assert.match(img.getAttribute('src'),/^local-(media|figures)\//)
  assert(fs.existsSync(path.join(ref,img.getAttribute('src'))))
  assert(img.alt&&img.closest('figure')&&img.width&&img.height)
}
assert(!view('shift')&&!view('picked')&&!view('audit')&&!view('shop'))
assert(one('[data-um-options]').hidden&&one('[data-um-takeaway]').hidden)
go('start-a')
focus('shift')
assert.match(view('shift'),/还差 2 分钟.*稿子 09:02.*占你 27 分钟.*平均占人 32 分钟.*09:22/)
assert(button('undo-shift').disabled)
go(['watch','free'])
assert.equal(view('shift'),'')
assert(!shown(button('alt-plan')))
go('plan')
assert.match(view('shift'),/平均占人 30 分钟.*稿子核完 两次都是 09:02/)
go('alt-plan')
assert.match(view('shift'),/稿子 08:59.*平均占人 14 分钟.*09:19.*90%/)
go(['call','gap'],'plan')
assert.match(view('shift'),/回访 08:39–08:47.*完整落在起草里.*共占你 20 分钟/)
go(['watch','middle'],'plan')
const fragments=view('shift')
assert.match(fragments,/还差 7 分钟.*08:59–09:07.*08:39–08:44.*08:46–08:51.*合计 10 分钟，最长连续 5 分钟.*平均占人 16 分钟/)
go(['due',32],'plan')
assert.match(headline('shift'),/正好/)
go('undo-shift')
assert.equal(view('shift'),fragments)
assert.equal(field('due').value,'25')
assert(view('shiftLog').includes('09:07 开会'))
go('reset-shift')
assert(!view('shift')&&view('shiftLog')==='还没有记录。')
assert.equal(document.activeElement,button('start-a'))
let shifts=0
for(const k of ['a','b']){
  for(const watch of ['all','free',...(k==='b'?['middle']:[])]){
    for(const call of ['none','first','gap'])for(const delayed of [true,false])for(const proof of [1,k==='a'?19:8,20]){
      const standard=k==='a'?8:16
      const wait=watch==='all'?(k==='a'?2:12):watch==='middle'?2:0
      const overlap=call==='gap'&&k==='b'&&watch==='free'
      const plus=call!=='none'&&!overlap?8:0
      const ready=standard+proof+(delayed?20:0)+(call==='first'?8:0)
      const end=standard+proof+(delayed?20:0)+plus
      const expected=(k==='a'?11:6)+wait+proof
      go('start-'+k,['watch',watch],['call',call],['redo',delayed],['check',proof])
      for(const due of new Set([5,60,...[end-1,end,end+1].filter(n=>n>=5&&n<=60)])){
        go(['due',due],'plan')
        const t=view('shift')
        assert(t.includes(`稿子 ${hh(515+ready)} 通过`),t)
        assert(t.includes('平均占人 '+expected+' 分钟'),t)
        assert(t.includes(`横轴从 08:35 到 ${hh(end>60?585:575)}`))
        assert(headline('shift').includes(due<end?'还差 '+(end-due):due===end?'正好':'还剩 '+(due-end)))
        const axis=end>60?70:60
        assert(Math.abs(parseFloat(one('.um-guide i').style.left)/100*axis-due)<1e-6)
        for(const i of all('.um-lane i'))assert(parseFloat(i.style.left)+parseFloat(i.style.width)<=100.0001)
        assert.equal(!!one('.um-phone'),call!=='none')
        assert.equal(!!one('.um-fix'),delayed)
        assert.equal(!!one('.um-wait'),wait>0)
        shifts++
      }
      go('reset-shift')
    }
  }
}
inspect()

const rows=['again','bad','one','six','late','stop']
const target=['cost','cost','both','both','cost','cost']
const write=(i,v)=>go(['post-'+rows[i],v])
function fill(){target.forEach((s,i)=>write(i,s))}
assert.match(txt(one('[data-um-sum]')),/107.00 元，99 份/)
go('check-bill','fix-line')
assert.equal(document.activeElement,field('post-again'))
go(['post-again','cost'],'undo-bill')
assert.equal(field('post-again').value,'both')
assert.equal(document.activeElement,field('post-again'))
for(let i=0;i<6;i++)for(const mark of ['skip','both','cost']){
  if(mark===target[i])continue
  fill()
  write(i,mark)
  go('check-bill')
  assert.match(headline('audit'),/还有 1 行/)
  assert(one('[data-um-extra]').hidden)
  go('fix-line')
  assert.equal(document.activeElement,field('post-'+rows[i]))
}
fill()
go('check-bill')
focus('audit')
assert.match(view('audit'),/80 ÷ 100 = 0.80.*120 ÷ 100 = 1.20.*80 ÷ 60 ≈ 1.33.*120 ÷ 96 = 1.25/)
assert(rows.every(id=>field('post-'+id).disabled))
let quotes=0
for(const [cut,good] of [[524,0],[525,89],[537,89],[538,90],[540,96],[544,97]]){
  for(const fee of [799,800,801]){
    const rank=sum=>!good?'乙没有按时件，算不出每份价格。':sum*60===8000*good?'两版每份同价。':sum*60>8000*good?'甲每份更省。':'乙每份更省。'
    go(['cut',cut],['bid',fee],'open-quote','book')
    assert.equal(headline('quote'),rank(12000))
    assert.match(view('quote'),/另付 0.00 元。乙累计 120.00 元/)
    assert(button('revise').disabled&&button('open-quote').disabled&&field('cut').disabled&&field('bid').disabled)
    go('cancel')
    assert.match(view('quote'),/未发生补查费.*预留 0.00 元，另付 0.00 元/)
    assert(!shown(button('charge')))
    for(const done of ['end','close-run']){
      go('open-quote','book','charge')
      assert(!shown(button('cancel')))
      assert(view('quote').includes('结果未回'))
      go(done)
      assert.equal(headline('quote'),rank(12000+fee))
      assert(view('quote').includes('按时 '+good+' 份'))
      assert(view('quote').includes('另付 '+(fee/100).toFixed(2)+' 元'))
      assert(!shown(button('charge')))
      if(good===96)assert.match(view('quote'),/≈ 1.33 元／份.*≈ 1.33 元／份/)
      if(!good)assert.doesNotMatch(view('quote'),/÷ 0|Infinity|NaN/)
      quotes++
    }
  }
}
const prior=view('moneyLog')
go('revise',['post-six','cost'],'check-bill')
assert(view('moneyLog').includes(prior))
assert.equal(view('quote'),'')
go('reset-bill')
assert(!shown(button('open-quote'))&&field('cut').value==='540'&&field('bid').value==='800')
assert.equal(view('moneyLog'),'还没有记录。')
inspect()


// Two ledgers can be read in either order. Late proof cannot certify an earlier pick.
let picks=0
for(const early of [false,true]){
  for(const order of [['forms','prior'],['prior','forms']]){
    go('reset-pick')
    if(early)go('switch-arrival')
    for(let n=0;n<=2;n++){
      if(n)go('read-'+order[n-1])
      for(const answer of [0,1,2]){
        go('choose-'+answer)
        focus('picked')
        assert.equal(button('choose-'+answer).getAttribute('aria-pressed'),'true')
        const t=view('picked')
        if(n<2){
          assert.match(t,/还没法核实你选的数字/)
          assert.doesNotMatch(t,/剩 13 个账号|已核到了|两项都核到/)
        }else{
          assert(t.includes(early?'08:59':'09:01'))
          assert(t.includes('剩 13 个账号'))
          assert(t.includes(answer!==1?'选的数还要核':early?'九点可以用':'挑中了，会上仍然用不了'))
        }
        picks++
      }
    }
    assert(view('pickLog').includes('未查材料，用去 0 分钟'))
    go('switch-arrival','undo-pick')
    assert.match(view('picked'),/灰稿的 15 个账号/)
    go('undo-pick')
    assert.match(view('picked'),/白稿的 13 个账号/)
  }
}
go('reset-pick')
assert(!view('picked')&&!shown(button('undo-pick')))
assert.equal(view('pickLog'),'还没有记录。')

const craft=(a,b,by,offer)=>go(['sample',a],['name',b],['by',by],['offer',offer],'test')
go('test')
assert.match(view('shop'),/还没排完/)
craft(10,19,'orders','name')
assert.match(view('shop'),/推荐可以留.*机器.*没能按时领到/)
assert(!shown(button('next')))
craft(7,5,'good','sample')
assert.match(view('shop'),/工时与口径可以留.*师傅的时间不够/)
go('undo-shop')
assert.equal(view('shop'),'')
assert.equal(field('offer').value,'sample')
let looms=0
for(const period of ['start','more','rush']){
  if(period!=='start')go('next')
  const borrowing=period==='more'
  assert.equal(!!shown(field('add')),borrowing)
  for(const add of borrowing?[0,1,2,3,4,5]:[0]){
    if(borrowing)go(['add',add])
    for(const [a,b] of [[7,5],[3,5],[7,19],[10,12]]){
      for(const basis of ['orders','runs','good'])for(const offered of ['sample','name','none']){
        craft(a,b,basis,offered)
        const valid=a===7&&b===5&&basis==='good'&&(
          period==='start'?offered==='name':
          period==='rush'?offered==='none':offered==='sample'&&add===2)
        assert.equal(!!shown(button('edit-shop')),valid,[period,add,a,b,basis,offered].join(' '))
        assert.equal(!one('[data-um-takeaway]').hidden,valid&&period==='rush')
        if(!valid){
          assert(!shown(button('next')))
          if(period==='rush'&&offered==='name')assert.match(view('shop'),/过了上机时刻/)
          if(period==='rush'&&offered==='sample')assert.match(view('shop'),/师傅的时间不够/)
          if(borrowing&&add<2)assert.match(view('shop'),/改不了推荐/)
          if(borrowing&&add>2)assert.match(view('shop'),/少借一分钟/)
          if(borrowing&&add>=2&&offered==='name')assert.match(view('shop'),/两款都能做/)
          if(basis!=='good')assert.match(view('shop'),/30 单|过关的小样/)
        }else{
          focus('shop')
          go('edit-shop')
        }
        looms++
      }
    }
  }
  if(borrowing)go(['add',2])
  craft(7,5,'good',period==='start'?'name':borrowing?'sample':'none')
  if(borrowing)assert.match(view('shop'),/39 ÷ 26 = 1.50 元.*36 ÷ 20 = 1.80 元/)
}
assert.match(view('shop'),/对名晚一分钟/)
go('undo-shop')
assert(one('[data-um-takeaway]').hidden)
assert(view('shopLog').includes('借时间，14:00 上机，7 分钟人工'))
// The previous 288 trials are still in the undo stack. Check the boundary on a fresh shift.
go('reset-shop')
craft(7,5,'good','name')
go('next',['add',2],['offer','sample'],'test','next',['offer','none'],'test')
go('undo-shop')
assert.equal(field('offer').value,'none')
assert(!view('shop'))
go('undo-shop')
assert.match(headline('shop'),/多借两分钟/)
assert.equal(field('add').value,'2')
assert(field('offer').disabled)
go('reset-shop')
assert(!view('shop')&&!shown(button('undo-shop'))&&!shown(field('add')))
assert.equal(view('shopLog'),'还没有记录。')
assert.equal(document.activeElement,one('[data-um-task]'))
close()
console.log('1-2',shifts,'schedules, 12 statement errors,',quotes,'stopped/finished quotes,',picks,'readers,',looms,'workshop combinations,',links.length,'links, 3 sources')

