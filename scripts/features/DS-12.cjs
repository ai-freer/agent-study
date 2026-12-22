'use strict'
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const {host,document,one,all,click,change,assert,inspect,close}=require('./harness.cjs')('DS-12')
const action=id=>'[data-d12="'+id+'"]'
const box=id=>'[data-d12-zone="'+id+'"]'
const text=s=>one(s).textContent.replace(/\s+/g,' ').trim()
const feedback=id=>text(box(id)+' [data-sp-focus="say"]')
const film=()=>text('.sp-film')
const counts=()=>all('[data-sp-side] strong').map(n=>n.textContent)
const record=id=>text('[data-sp-fold="'+id+'"]')
function tap(...args){
  for(const key of args){
    const el=one(action(key))
    assert(el&&!el.disabled,'control '+key)
    assert(!el.closest('[hidden], details:not([open])'),'hidden '+key)
    el.focus();click(el)
    assert(host.contains(document.activeElement),'no focus '+key)
    assert(!document.activeElement.closest('[hidden], details:not([open])'),'hidden focus '+key)
    assert(!document.activeElement.disabled,'disabled focus '+key)
  }
  inspect()
}
function setScheme(value){
  const selector=action('scheme'),n=one(selector)
  n.focus();change(n,value)
  assert.equal(document.activeElement,n)
  assert.equal(one(selector),n)
  assert.equal(n.value,value)
  inspect()
}
function checkMain(status,queue,attempts){
  const values=all('.sp-ledger dd').map(n=>n.textContent)
  assert.deepEqual(values,[status==='无'?'0 行':'1 行 · '+status,queue==='none'?'无待发':'1 项 · 失败 '+queue+' 次',attempts+' 次'])
}
function toggle(id){
  click('[data-sp-fold="'+id+'"] summary')
  inspect()
}
assert(one(action('undo-radio')).disabled)
assert(one(action('undo-queue')).disabled)
assert(one(action('undo-violin')).disabled)
assert.match(text('#experiment'),/pending.*sent.*dropped.*channelIgnored.*channelGone.*008-cookbook\.md 第 177 行.*message\.id/)
assert(all('#experiment a[href]').some(a=>a.getAttribute('href').endsWith('008-cookbook.md#L176-L179')))
assert(one('#spool-store '+action('jump-begin')))
const initial=film()
tap('jump-begin')
assert.equal(one('.sp-film').dataset.spStage,'begin')
checkMain('无','none',0)
assert(one('#experiment').contains(document.activeElement))
tap('undo-radio')
assert.equal(film(),initial)
assert.doesNotMatch(initial,/群里共|去向甲|去向乙|群已收/)
checkMain('pending',1,1)
assert.deepEqual(counts(),[])
for(const p of ['one','zero','either']){
  tap('guess-'+p)
  assert.match(feedback('radio'),({one:/看甲/,zero:/看乙/,either:/同一张本地记录/})[p])
  assert.deepEqual(counts(),['群里共 0 条','群里共 1 条'])
  tap('undo-radio')
  assert.equal(film(),initial)
}
tap('guess-one','duplicate','duplicate')
checkMain('pending',1,1)
assert.match(text('[data-sp-focus="extra"]'),/第 2 次.*原来的待发任务仍在/)
tap('undo-radio')
assert.match(text('[data-sp-focus="extra"]'),/第 1 次/)
toggle('log')
setScheme('valid');setScheme('expired');setScheme('plain')
assert(one('[data-sp-fold="log"]').open)
for(const [rule,other] of [['plain',2],['valid',1],['expired',2]]){
  setScheme(rule)
  tap('again')
  assert.deepEqual(counts(),['群里共 1 条','群里共 '+other+' 条'])
  checkMain('sent','none',2)
  if(rule!=='plain')assert.match(feedback('radio'),rule==='valid'?/60 秒.*6 秒.*原受理号/:/3 秒.*6 秒/)
  tap('duplicate')
  assert.match(text('[data-sp-focus="extra"]'),/sent.*原记录仍保留/)
  checkMain('sent','none',2)
  tap('another')
  assert.deepEqual(counts(),['群里共 0 条','群里共 1 条'])
  checkMain('pending',1,1)
}
toggle('past')
assert.equal(all('.sp-old>li').length,3)
assert.match(record('past'),/1 \/ 2.*1 \/ 1.*1 \/ 2/)
toggle('log-0')
assert.match(record('log-0'),/第 1 次试排.*每收一次就记一条/)
assert.match(record('log-0'),/第 2 次试排.*sent/)
assert.doesNotMatch(record('log-0'),/只保留 3 秒|60 秒/)
tap('search')
assert.match(feedback('radio'),/索引延迟或请求在途/)
assert.match(film(),/暂未查到.*C41/)
checkMain('pending',1,1)
tap('verify')
assert.match(film(),/未受理.*C41/)
assert.match(feedback('radio'),/没有补投/)
checkMain('pending',1,1)
assert.doesNotMatch(record('log-3'),/补到甲的终态/)
tap('undo-radio')
assert.doesNotMatch(film(),/已无在途请求/)
tap('verify','begin')
assert.equal(all('.sp-old>li').length,5)
checkMain('无','none',0)
assert(!one(action('duplicate')))
tap('rollback')
checkMain('无','none',0)
assert.match(film(),/没有收到消息/)
tap('undo-radio','early')
checkMain('无','none',1)
assert.match(film(),/群里收到 1 条/)
tap('begin','commit')
assert(!one(action('duplicate')))
assert.doesNotMatch(record('log'),/试排原号/)
checkMain('pending',0,0)
tap('restart','duplicate')
assert.match(record('log'),/处理前停机.*重启.*第 1 次试排原号/s)
tap('undo-radio','undo-radio')
assert(!one(action('duplicate')))
assert.doesNotMatch(record('log'),/重启|试排原号/)
tap('restart','duplicate','off','off')
assert.match(record('log'),/第 2 次推后 5 秒/)
assert.match(one('[data-d12-zone="radio"] [data-sp-focus="say"]').textContent,/第 2 次推后 5 秒.*累计等待 10 秒/)
assert.match(one('.sp-live').textContent,/第 2 次推后 5 秒.*累计等 10 秒/)
assert.doesNotMatch(one('[data-d12-zone="violin"]').textContent,/找出需要向渠道追查/)
checkMain('pending',0,0)
tap('on','ignored','duplicate')
checkMain('dropped','none',0)
assert.match(feedback('radio'),/channelIgnored/)
tap('undo-radio','undo-radio','gone','duplicate')
assert.match(feedback('radio'),/channelGone/)
checkMain('dropped','none',1)
tap('begin','commit','restart','sent')
checkMain('sent','none',1)
tap('undo-radio','late')
assert.equal(film(),initial)
tap('guess-zero','again','clear-radio')
assert.equal(film(),initial)
assert(!one('[data-sp-fold="past"]'))
assert(!one('[data-sp-fold="log"]').open)
assert(one(action('undo-radio')).disabled)

const inbox=()=>text('.sp-inbox')
const startQ=text('.sp-queue')
tap('edit-new','step')
assert.match(feedback('queue'),/没取到/)
assert.match(inbox(),/暂时没有/)
tap('step')
assert.match(inbox(),/东厅/)
tap('step','step')
assert.match(inbox(),/N1.*东厅.*N2.*开场.*N3.*西厅/)
tap('undo-queue')
assert.doesNotMatch(inbox(),/西厅/)
tap('step','return','edit-same')
assert.equal(all('.sp-queue li').length,2)
assert.doesNotMatch(text('.sp-queue'),/东厅/)
tap('step')
assert.match(inbox(),/N1.*西厅/)
assert.match(text(box('queue')+' .sp-heading'),/第 1 秒/)
tap('step','return','edit-stay','step','step','step')
assert.match(inbox(),/N1.*东厅.*N2/)
assert.doesNotMatch(inbox(),/西厅/)
assert.equal(all('[data-sp-fold="queue-log"] li').length,3)
tap('clear-queue')
assert.equal(text('.sp-queue'),startQ)
assert(!one('[data-sp-fold="queue-log"]'))

tap('say-check')
assert.match(feedback('violin'),/还没选/)
tap('line-east','line-east','say-yes')
assert.match(feedback('violin'),/还没选/)
for(const item of ['off','west','inside','east']){
  tap('line-'+item)
  assert(!one(action('channel')))
  for(const n of ['no','yes','check']){
    tap('say-'+n)
    assert.equal(Boolean(one(action('channel'))),item==='east'&&n==='check')
    const t=feedback('violin')
    if(item==='east'&&n!=='check')assert.match(t,/请求找对了/)
    if(item!=='east'&&n==='check')assert.match(t,/方向可以留/)
    if(item==='west')assert.match(t,/发往西馆/)
    if(item==='inside')assert.match(t,/执行会话/)
    if(item==='off')assert.match(t,/停止监听/)
    if(item==='east'&&n==='no'){
      assert.match(t,/超时.*不等于东馆没收/)
      assert.doesNotMatch(t,/撤下/)
    }
    if(item==='off'&&n==='no')assert.match(t,/撤下只会挡住下一次发送/)
  }
}
tap('channel')
assert(!one('.sp-slips [aria-pressed=true]'))
assert.match(text('.sp-slips'),/H38/)
assert.doesNotMatch(record('violin-log'),/H38/)
tap('say-book')
assert.match(feedback('violin'),/还没选/)
const invalidRemote={}
for(let trial=0;trial<2;trial++){
  const right=trial?'fresh':'book'
  for(const item of ['blank','wrong','old','actual']){
    tap('line-'+item)
    for(const a of ['same','wait','book','fresh']){
      tap('say-'+a)
      const ok=item==='actual'&&a===right,v=feedback('violin')
      assert.equal(Boolean(one(action('flip'))),ok)
      if(a==='same')assert.match(v,/M64 已撤下/)
      if(item==='actual'&&!ok)assert.match(v,/终态选对/)
      if(item!=='actual'){
        assert.doesNotMatch(v,/处理方向可留|这项处理可以保留/)
        const slot=item+':'+a
        if(!trial)invalidRemote[slot]=v
        else assert.equal(v,invalidRemote[slot],'invalid record feedback must not leak hidden outcome: '+slot)
      }
      if(item==='wrong')assert.match(v,/H16 属于西馆/)
      if(item==='old')assert.match(v,/H11.*旧版本/)
      if(item==='blank')assert.match(v,/索引还在更新/)
      if(item==='blank'&&(a==='fresh'||a==='book'))assert.match(v,/搜索索引滞后不等于.*必须查渠道原记录终态/)
      if(!trial&&item==='actual'&&a==='same')assert.match(v,/H38 受理.*不应重发.*M64 已撤下/)
      if(!trial&&item==='actual'&&a==='fresh')assert.match(v,/H38 受理.*收到两份/)
      if(trial&&item==='actual'&&a==='same')assert.match(v,/确认未受理.*M64 已撤下.*另开一单/)
    }
  }
  tap('say-'+right)
  assert.match(feedback('violin'),trial?/未受理.*没有提交新单/:/已收.*保留本地撤下/)
  tap('flip')
  assert(!one('.sp-slips [aria-pressed=true]'))
  assert(!one(action('flip')))
  if(!trial){
    assert.doesNotMatch(text('.sp-slips'),/H38/)
    assert.match(record('violin-log'),/H38/)
    tap('undo-violin')
    assert.match(text('.sp-slips'),/H38/)
    tap('flip')
  }
}
tap('undo-violin','clear-violin')
assert(!one('[data-sp-fold="violin-log"]'))
assert(one(action('undo-violin')).disabled)
assert.equal(film(),initial)
assert.equal(text('.sp-queue'),startQ)

// Check the actual generated local sections and line ranges, offline.
const lib={window:{STUDY:{}}}
const read=f=>fs.readFileSync(path.resolve(__dirname,'../../',f),'utf8')
for(const n of all('a[href]')){
  const link=n.getAttribute('href')
  if(link[0]==='#'){
    const arr=link.slice(1).split('/'),anchor=arr.at(-1)
    const key=arr[0]==='source'?arr[1]:arr[1]+'-'+arr[2]
    if(key==='DS-12'&&anchor==='experiment'){assert(one('#experiment'));continue}
    if(key==='DS-08'&&anchor==='take-mail'){
      const sample=require('./harness.cjs')('DS-08')
      assert(sample.one('#take-mail'));sample.close();continue
    }
    if(!lib.window.STUDY[key])vm.runInNewContext(read('site/library/'+key+'.js'),lib)
    const count=lib.window.STUDY[key].parts.filter(p=>p.id===anchor||p.html.includes('id="'+anchor+'"')).length
    assert.equal(count,1,link)
  }else{
    const m=link.match(/\/blob\/8c32a9dc5d72c033816c6a8110b37f40cf94fba4\/docs\/([\w-]+\.md)#L(\d+)-L(\d+)$/)
    assert(m,link)
    assert(+m[2]>0&&+m[2]<=+m[3]&&+m[3]<=read('raw/deepseek/prototype/docs/'+m[1]).trimEnd().split('\n').length)
  }
}
close()
console.log('DS-12 verified: local vs external, repeated ID, commit and rollback, three retry policies, notice order, two receipt histories and all anchors.')

