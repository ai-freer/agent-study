
'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {one,all,click,change,assert:A,document,close,inspect}=require('./harness.cjs')('Anth-07')
const text=el=>el.textContent.replace(/\s+/g,' ').trim()
const out=n=>text(one(`[data-ip-out="${n}"]`))
const button=n=>one(`[data-ip="${n}"]`)
const field=n=>one(`[name="ip-${n}"]`)
const hidden=n=>one(`[data-ip-zone="${n}"]`).hidden
const has=(name,re)=>A.match(out(name),re,name+' '+out(name))
const go=(...keys)=>keys.forEach(n=>{
  const el=button(n)
  A(el&&!el.closest('[hidden]')&&!el.disabled,n+' unavailable')
  A.notEqual(el.getAttribute('aria-disabled'),'true',n+' blocked')
  el.focus()
  click(el)
  A(document.activeElement.isConnected&&!document.activeElement.closest('[hidden]'),n+' focus')
})
const set=(n,v)=>{
  const el=field(n)
  A(!el.disabled&&!el.closest('[hidden]'),n+' disabled/hidden')
  A([...el.options].some(x=>x.value===v))
  el.focus();change(el,v)
  A.equal(field(n),el,n+' recreated');A.equal(field(n).value,v)
  A.equal(document.activeElement,el,n+' focus changed')
}
const cite=(...numbers)=>numbers.forEach(n=>{
  const check=one(`[name=ip-cite][value="${n}"]`)
  A(check&&!check.closest('[hidden]'),'missing receipt '+n)
  check.focus();click(check)
  A.equal(document.activeElement,check)
})
const copied=()=>all('[name=ip-cite]:checked').map(el=>+el.value)
const read=filename=>fs.readFileSync(path.join(__dirname,'../..',filename),'utf8')
const book=key=>JSON.parse(read('site/library/'+key+'.js').trim().replace(/^[^=]*=/,'').replace(/;$/,''))
const anchors=all('a')
for(const el of anchors){
  const [,id,part,deep]=el.hash.split('/')
  const name=deep?id+'-'+part:id,k=deep||part
  const parts=book(name).parts
  A(parts.some(p=>p.id===k||p.html.includes('id="'+k+'"'))||name==='MiniMax'&&k==='exhibits'&&read('site/minimax.js').includes('<section id="exhibits">')&&read('site/mm-catalog.js').includes('n:11, page:15'),el.hash)
}
A.equal(book('Anth-07').media[+one('[data-exhibit]').dataset.exhibit].file,'07-01.webp')
const raw=read('raw/anthropic/07-code-execution-with-mcp.md')
for(const s of ['additional 50,000 tokens','150,000 tokens to 2,000 tokens','pendingOrders.slice(0, 5)','setTimeout(r, 5000)','[EMAIL_1]','SKILL.md'])A(raw.includes(s),s)
const mm=read('study/extracts/minimax-code-zh.txt')
for(const s of ['17.6 →19.5 min','21.0 →13.9 min','189/188','1,016k 降至545k','36 项全量162 工具任务'])A(mm.includes(s),s)
all('.ip-rowtime i').forEach((el,i)=>A(Math.abs(parseFloat(el.style.width)*.24-[17.6,19.5,21,13.9][i])<1e-7))

// Same five slips, different truth. Never fill in evidence for the new run before signing.
A(hidden('audit')&&!out('reason')&&!out('audit'))
A(!text(one('#experiment')).includes('9864'))
const initial=out('invoice')
go('pass','keep')
has('reason',/不能签.*9864/);has('kept',/底单应交 9864/)
A(!out('kept').includes('两份模型回件'));A.equal(button('restore').getAttribute('aria-disabled'),'true')
go('revisit');A.equal(document.activeElement,field('sheet'))
set('sheet','b');A.equal(out('invoice'),initial);A(hidden('audit')&&!out('reason'))
go('return');has('reason',/恰好/);has('kept',/回件相同.*变化/)
go('restore');A.equal(field('sheet').value,'a');A.equal(button('pass').getAttribute('aria-pressed'),'true')
go('orders-undo');A.equal(field('sheet').value,'b')
go('orders-reset');A.equal(document.activeElement,button('pass'));A.equal(out('kept'),'')
let sheets=0
for(const [key,pending,due] of [['a',6,['9864']],['b',6,[]],['five',5,[]],['none',0,[]],['full',10000,['0008','0102','4329','9864']]]){
  set('sheet',key)
  for(const [form,rows,can] of [
    ['sample',Math.min(5,pending),pending<=5],['slice',0,pending<=5],['count',0,!due.length],
    ['due',due.length,true],['pending',pending,true],['direct',10000,true]
  ]){
    set('format',form)
    A(!out('reason'));has('invoice',new RegExp('明细 '+rows.toLocaleString('en-US')+' 行'))
    go('pass')
    A.equal(out('reason').includes('实际还要防漏读'),rows===10000)
    A.equal(out('reason').startsWith('可以交。'),can,key+' '+form+' '+out('reason'))
    A.equal(all('.ip-map rect').length,100)
    A.equal(all('.ip-map circle').length,due.length)
    if(can)A.equal(text(one('.ip-draft b')),due.join('、')||'无')
    go('return')
    A.equal(out('reason').startsWith('退回补查有理由。'),!can)
    sheets++
  }
}
go('orders-reset');inspect()

// The path needs the right files. A saved value from the day shift cannot be submitted at night.
go('load-0','load-2','read');has('readNotice',/表格行/)
go('file');has('writeNotice',/草稿/)
go('load-1','read','file');has('writeNotice',/正式记录/)
go('load-3','print');has('readNotice',/内线_1/);has('catalog',/已读 4 份定义.*已取定义 4 次/)
set('target','other');go('file');has('writeNotice',/单号与 8264 不符/)
set('target','shared');go('file');has('writeNotice',/不在获准去向/)
set('target','match');go('shift','file');has('writeNotice',/到期/);has('bill',/实写 0 次.*拦下 3 次/)
go('read','file');has('bill',/晚班回执 D2-8264/);has('writeNotice',/内线_2.*706/)
go('file');has('writeNotice',/没有再写/)
go('desk-undo','desk-undo');has('bill',/实写 0 次/)
go('desk-reset');A.equal(document.activeElement,button('load-0'))
go('load-all','file');has('writeNotice',/缺内线/);has('catalog',/已取定义 1 次/)
go('desk-reset','load-1','load-3');has('catalog',/已取定义 2 次/)
set('mode','plain');go('read','brief');has('bill',/回件中还没有内线原值/)
set('mode','alias');go('print');has('readNotice',/8264 · 604/)
go('read','brief','file','shift','file');has('bill',/日班回执.*换班后仍是原来/);has('bill',/原值曾回到模型/);has('log',/8264 · 604.*查询返回 1 行.*写入/)
go('desk-reset');A(!out('log').includes('604'))
let routes=0
for(const mode of ['plain','alias'])for(const target of ['other','shared','match'])for(const toModel of ['print','brief'])for(const shift of [false,true]){
  go('load-3','load-1')
  set('mode',mode);set('target',target);go('read',toModel)
  if(shift)go('shift')
  go('file')
  const wrote=!shift&&target==='match'
  A(out('bill').includes('实写 '+Number(wrote)+' 次'))
  A.equal(out('bill').includes('披露事故'),mode==='plain'&&toModel==='print')
  A.equal(out('log').includes('调度卡 8264 收到'),wrote)
  go('desk-reset')
  routes++
}
inspect()


// A cancel is a stop, not a zero-result MCP reply. Changing the report does not fetch new messages.
go('deliver');has('relay',/先让程序停下/)
go('cancel','deliver');has('relay',/尚未查询/);A(hidden('signature'))
go('audio-reset');A.equal(document.activeElement,field('rule'))
go('tick');has('tape',/1 次查询.*P11/);has('progress',/提前停查/)
go('deliver');has('receipts',/本期共 1 条/)
set('sign','yes');go('judge');has('opinion',/还签不了/)
has('opinion',/只有 1 条.*不够三轨.*没有指明/)
A(!out('opinion').includes('重复通知'))
set('sign','more');go('judge');has('opinion',/暂缓有据.*不够三轨/)
set('rule','three');A(hidden('signature'));go('tick');has('tape',/2 次查询/);go('deliver')
has('receipts',/本期共 3 条/);set('sign','yes');go('judge');has('opinion',/重复通知/)
set('rule','each');go('cancel','deliver');set('sign','more');go('judge');has('opinion',/已取消/)
go('audio-undo','audio-undo','audio-undo','audio-undo')
A(!field('rule').disabled)
go('tick','deliver');has('tape',/3 次查询，5 条/);A(field('rule').disabled)
set('sign','more');go('judge');has('opinion',/重新编报/)
set('box','tail');go('deliver');set('sign','wait');go('judge');has('opinion',/还缺本期的人声、配乐/)
set('box','all');go('deliver');cite(31,33,34,35);set('sign','wait');go('judge')
A(hidden('extra'));has('opinion',/上一期/);A(!out('opinion').includes('音效还在处理'))
cite(31,33,32);go('judge');has('opinion',/更新的编号/)
cite(32,33);go('judge');A(!hidden('extra'));has('opinion',/暂缓登记/)
go('extend');has('extend',/先选一封/);A(!hidden('extra'))
for(const [variant,ids,ok]of [['prior',[33,34,35],false],['repeat',[33,35,37],false],['last',[33,34,38],true]]){
  set('more',variant);go('extend')
  has('tape',/4 次查询，6 条/);A.deepEqual(copied(),[]);A.equal(field('sign').value,'')
  cite(...ids)
  set('sign',ok?'wait':'yes')
  go('judge');has('opinion',/再读每轨/);A(!out('opinion').includes('音效这一张'))
  set('sign',ok?'yes':'wait');go('judge')
  has('opinion',ok?/可以登记/:/没有补齐/)
  if(ok){set('box','sum');A(hidden('signature'));go('deliver');A(!hidden('signature'))}
  go('again');A(!hidden('extra'));A.equal(document.activeElement,field('more'))
  A.deepEqual(copied(),[33,34,35]);A.equal(field('box').value,'all')
  has('tape',/3 次查询，5 条/);has('opinion',/暂缓登记/)
}
go('audio-reset')
set('rule','each');set('box','track');go('tick','tick','tick','deliver')
A.equal(all('[name=ip-cite]').length,3)
cite(33,34,35);set('sign','wait');go('judge')
set('more','last');go('extend')
A(!out('receipts').includes('#35'))
cite(33,34,38);set('sign','yes');go('judge')
has('opinion',/可以登记/);go('audio-reset')
A(!out('opinion')&&!out('receipts'));A(hidden('signature')&&hidden('extra'))
A.equal(out('invoice'),initial)
close()
console.log(`Anth-07 · ${sheets} 张表与格式组合（各签、退两路），${routes} 条内线流向，三次限额、取消、补报与三种追加，${anchors.length} 个站内锚点通过。`)

