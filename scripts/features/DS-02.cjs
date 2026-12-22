'use strict'
const open=require('./harness.cjs')
const {assert,one,all,change,click,document,close,inspect}=open('DS-02')
const zone=k=>`[data-dr-room="${k}"] `
const scope=(k,q)=>one(zone(k)+q)
const key=(k,name)=>scope(k,`[data-dr="${name}"]`)
const hit=(k,name)=>{
 const b=key(k,name)
 assert(b&&!b.disabled,k+' unavailable '+name)
 b.focus();click(b)
 assert(one(zone(k).trim()).contains(document.activeElement),k+' '+name+' lost focus')
}
const choose=(k,name,v)=>{
 const field=key(k,name)
 if(field.value===String(v))return
 field.focus();change(field,v)
 assert.equal(key(k,name),field,'replace focused native select '+k+' '+name)
 assert.equal(field.value,String(v))
}
const see=(k,q='.dr-result')=>scope(k,q).textContent.replace(/\s+/g,' ').trim()
const mail=k=>hit('mail',k),queue=k=>hit('queue',k),studio=k=>hit('watch',k),chess=k=>hit('chess',k)
let checked=0
for(const mode of ['on','off'])for(const member of ['solo','none','all']){
 choose('mail','mode',mode);choose('mail','member',member)
 const technical=mode==='off'?'desk':'draw'
 const review=mode==='off'||member==='none'?'desk':member==='solo'?'draw':'both'
 const stations=['desk',technical,review,'skip',technical,'desk',review]
 for(const [i,expected] of stations.entries()){
  choose('mail','card',i+1)
  mail('vote-'+(expected==='desk'?'draw':'desk'))
  assert.doesNotMatch(see('mail'),/猜中/)
  mail('vote-'+expected)
  assert.match(see('mail'),/猜中/)
  if(i===2){
   assert.doesNotMatch(see('mail','.dr-attachment'),/正式版/)
   mail('expand');assert.match(see('mail','.dr-attachment'),/正式版/)
   assert.equal(scope('mail','.dr-attachment').contains(document.activeElement),true)
   if(member==='solo')assert.match(see('mail','.dr-attachment'),/打包人还是没收到/)
   mail('collapse')
   assert.equal(document.activeElement,key('mail','expand'))
  }
  if(i===4&&mode==='on')assert.match(see('mail'),/半秒/)
  checked++
 }
 queue('copy')
 for(const prop of ['mode','member'])assert.equal(key('mail',prop).value,key('queue',prop).value)
 assert.equal(key('queue','view').value,'7')
 for(const pace of ['one','bundle'])for(const edge of ['after','now']){
  choose('queue','pace',pace);choose('queue','edge',edge)
  const required=mode==='off'?6:member==='none'?5:3
  const rows=all(zone('queue')+'.dr-runs>div')
  const ids=rows.flatMap(n=>n.querySelector('span').textContent.match(/\d\d/g))
  assert.equal(new Set(ids).size,required);assert.equal(ids.length,required)
  assert(!ids.includes('04'));assert(ids.includes('05'))
  if(pace==='one')assert.equal(rows.length,required)
  if(mode==='off'&&pace==='bundle'){
   assert.equal(rows.length,3)
   assert.match(rows[1].textContent,edge==='now'?/02、03、05 号/:/02、03 号/)
   assert.match(see('queue','.dr-summary'),/10.5 秒/)
  }
  choose('queue','view',4)
  assert.match(see('queue','[data-dr-watch]'),/排除/)
  choose('queue','view',5)
  if(mode==='on')assert.match(see('queue','[data-dr-watch]'),/3.5 秒交回来/)
  else assert.doesNotMatch(see('queue','[data-dr-watch]'),/交回来/)
 }
}
mail('reset');queue('reset')
queue('keep');choose('queue','mode','off')
assert.match(see('queue','.dr-held'),/3 个决定/);queue('undo')
assert.equal(key('queue','mode').value,'on')
queue('reset');assert(!scope('queue','.dr-held'))
inspect()
const raw={pass:['12.4','15.7',2323],no:['12.6','15.5',3177],normal:['20.4','29.5',605],prefer:['13.8','29.0',1082]}
for(const a in raw)for(const b in raw){
 choose('paper','base',a);choose('paper','test',b)
 const rows=all(zone('paper')+'.dr-metric')
 for(let i=0;i<3;i++)assert.deepEqual([...rows[i].querySelectorAll('strong')].map(n=>n.textContent),[String(raw[a][i]),String(raw[b][i])])
 const gap=raw[b][2]/raw[a][2]-1
 assert(see('paper','[data-dr-delta]').includes((gap<0?'−':gap>0?'+':'')+Math.abs(gap*100).toFixed(1)+'%'))
 if(a==='no'&&b==='pass')assert.match(see('paper','[data-dr-delta]'),/−26.9%/)
 if(a==='pass'&&b==='no')assert.match(see('paper','[data-dr-delta]'),/\+36.8%/)
 if(a==='normal'&&b==='pass')assert.match(see('paper','[data-dr-delta]'),/3.84 倍/)
 hit('paper','exchange')
 assert.equal(key('paper','test').value,a)
 assert.equal(key('paper','base').value,b)
}
for(const n of [10,20,30,35,50]){
 hit('paper','at-'+n)
 const guide=parseFloat(scope('paper','.dr-lens i').style.left)
 assert(Math.abs(guide*10.09-(85.5+17.9*n))<.2)
 assert.match(see('paper','[data-dr-reading]'),new RegExp('第 '+n+' 分钟'))
}
hit('paper','reset')
assert.match(see('paper','.dr-legend'),/蓝实线.*绿虚线.*红实线.*紫实线/)
assert.deepEqual(all('[data-exhibit]').map(n=>+n.dataset.exhibit),[13,12,11])
assert.deepEqual(all('img').map(n=>n.getAttribute('src').split('/').at(-1)),[
 '729241fc13b1e8afdc808a20.png','250d7391a2a75018d67a424e.png','6fe42fe704b5a19f884b4a56.png'
])
for(const k of ['post','launch','msg','advance','pulse','away','restart','pulse'])studio(k)
assert.match(see('watch'),/先查设备/)
assert(!key('watch','finish'))
studio('away');studio('finish');studio('post')
assert.match(see('watch'),/对不上/)
studio('launch');studio('advance');studio('pulse');studio('pulse')
assert.match(see('watch'),/两次检查/)
studio('finish');studio('post')
assert.match(see('watch'),/交出第 6 版/)
studio('undo');assert(key('watch','post'))
studio('reset')
for(const k of ['launch','finish','msg'])studio(k)
assert.match(see('watch'),/第 5 版已经回件/)
assert.doesNotMatch(see('watch'),/正在做|仍在做/)
studio('advance')
assert.match(see('watch'),/第 5 版已经回件/)
studio('post')
assert.match(see('watch'),/对不上/)
studio('reset')
for(const k of ['launch','away','msg'])studio(k)
assert.match(see('watch','.ft-note'),/须等设备重连/)
studio('advance')
assert.match(see('watch'),/是否做完还得查/)
assert.doesNotMatch(see('watch'),/先停下|仍在做/)
assert(!key('watch','stop'))
studio('away');assert.match(see('watch'),/还在运行/)
assert(key('watch','stop'))
studio('finish');studio('post')
assert.match(see('watch'),/对不上/)
studio('reset')
for(const k of ['launch','msg','advance','stop','launch','finish','advance','post'])studio(k)
assert.match(see('watch'),/交出第 6 版/)
studio('reset')
function answer(a,b,c,pass){
 choose('chess','choice',a);choose('chess','ground',b);choose('chess','flip',c);chess('submit')
 assert.equal(see('chess').includes('有据可查'),pass,[a,b,c])
}
assert(key('chess','submit').disabled)
answer('stay','r51','joint',false)
for(const id of ['s','n']){
 chess('open-'+id);chess('look');chess('original')
 answer('stay','r51','joint',id==='n')
}
answer('hold','r51','joint',false)
assert.match(see('chess'),/不必暂留搁置/)
assert.doesNotMatch(see('chess'),/把大家都拉进来/)
answer('desk','r51','joint',false)
assert.match(see('chess'),/不需要交入口协调两边/)
answer('both','r51','joint',false)
assert.match(see('chess'),/动到无关记录/)
answer('stay','r15','joint',false)
answer('stay','r51','again',false)
chess('next');assert(key('chess','submit').disabled)
answer('desk','r15','local',false)
for(const k of ['open-s','look','original'])chess(k)
answer('both','r15','local',false)
assert.match(see('chess'),/两份冲突版本/)
answer('stay','r15','local',false)
assert.match(see('chess'),/无法对齐总榜/)
answer('hold','r15','local',false)
assert.match(see('chess'),/不必继续搁置/)
answer('desk','r15','local',true)
chess('next')
answer('hold','heading','link',false)
assert.match(see('chess'),/单凭标题认不出归属/)
assert.doesNotMatch(see('chess'),/能翻到往事/)
answer('hold','r51','link',false)
assert.match(see('chess'),/旧原件只能说明/)
answer('stay','source','link',false)
assert.match(see('chess'),/只能先暂留待确认/)
answer('hold','source','link',true)
answer('hold','source','again',false)
chess('undo');chess('reset')
assert(!scope('chess','details'))
assert.deepEqual(all('a[href^="#source/"]').map(a=>a.getAttribute('href').slice(8)),
 ['DS-02/s2','DS-06','DS-02/s3-1','DS-02/s6','DS-02/s3-2','MiniMax/frontier','Anth-01','DS-02/s2','DS-08','OAI-06','DS-02/s2','DS-02/s9'])
close()
console.log('DS-02',checked,'deliveries, 24 queues, 16 paper pairs, five time markers, device recovery, late replies and three identical titles')
