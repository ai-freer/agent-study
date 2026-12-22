'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {host,document,one,all,click,change,assert,inspect,close}=require('./harness.cjs')('OAI-13')
const key=n=>'[data-fold="'+n+'"]'
const map='[data-fold-area="map"] ',lab='[data-fold-area="class"] '
const read=q=>one(q).textContent.replace(/\s+/g,' ').trim()
const inside=(zone,k)=>zone+key(k)
const run=(...keys)=>keys.forEach(k=>click(key(k)))
const reset=zone=>click(inside(zone,'reset'))
const undo=zone=>click(inside(zone,'undo'))
const selected=k=>one(key(k)).getAttribute('aria-pressed')==='true'
const focus=k=>assert.equal(document.activeElement,one(key(k)),k+' focus')
const title=id=>read('[aria-describedby="fold-reason-'+id+'"]')
const result=id=>read('#fold-reason-'+id)
const focusReply=id=>assert.equal(document.activeElement.getAttribute('aria-describedby'),'fold-reason-'+id)
function choose(k,value){
  const origin=one(key(k))
  origin.focus()
  change(origin,value)
  assert.equal(one(key(k)),origin,'preserve '+k)
  assert.equal(origin.value,value)
  focus(k)
}
function starts(mask,kind='draft'){
  reset(map)
  if(mask&2)run('read-2')
  if(mask&4)run('read-4')
  run(kind);focusReply('map')
  assert.equal(!!one(key('ink-2')),!!(mask&2))
  assert.equal(!!one(key('ink-4')),!!(mask&4))
  assert.equal(!!one(key('complete')),!(mask&2))
  assert.equal(one(key('recipient')).value,kind==='draft'?'':'tea')
  assert(!one('#fold-reason-paper'))
}
const inOrder=()=>run('photo-0','pick-b','grade','flip')
const logLength=zone=>all(zone+'.fold-book li').length
const records=()=>all(map+'.fold-reads li').reverse().map(li=>li.textContent)
assert(!read(map).includes('银杏下')&&!read(map).includes('六盒'))
assert(one(inside(map,'undo')).disabled&&one(inside(lab,'undo')).disabled)
assert(!one('.fold-result')&&!one('.fold-book'))
run('read-4','pause');focusReply('map')
assert.match(result('map'),/没有再查会员网站/)
assert(!read(map).includes('六盒'))
assert.deepEqual(records(),[])
run('read-4','read-2','draft');assert.match(result('map'),/周报写着/)
assert(!result('map').includes('粉笔'))
undo(map);focus('draft')
assert(selected('read-2')&&!selected('read-4'))
undo(map);focus('read-2');assert(!selected('read-2'))
reset(map);focus('read-2')
inspect()

// A first read can precede every decision. Replacing the draft cannot erase it.
run('read-4','draft')
assert.equal(logLength(map),0)
assert.match(records()[0],/先画草图.*画材账（粉笔六盒）/)
const untouched=records()
click(map+'.fold-reads summary')
undo(map);focus('draft')
assert.match(read(map+'.fold-live'),/查阅记录仍保留/)
assert(one(map+'.fold-reads').open)
assert.equal(logLength(map),0)
run('read-4','read-2','pause')
assert.deepEqual(records(),untouched)
run('draft','hold')
assert.match(title('paper'),/都顾到了/)
assert.equal(logLength(map),1)
assert.equal(records().length,2)
assert.equal(records()[0],untouched[0])
assert.match(records()[1],/周报（集合在银杏下）/)
assert.doesNotMatch(records()[1],/画材账/)
assert.match(read(map+'.fold-book li'),/查阅记录第 2 笔/)
assert.doesNotMatch(read(map+'.fold-book li'),/画材账|粉笔/)
assert(!one(map+'.fold-book').open&&one(map+'.fold-reads').open)
reset(map)
assert.deepEqual(records(),[])
assert(!one(map+'details'))

// A supplement belongs to its own branch, including a retry after undo.
run('read-4','extra','fresh')
assert.equal(logLength(map),0)
assert.match(records()[0],/也为茶亭拟一份.*粉笔六盒/)
run('draft','complete')
const used=records()
assert.equal(used.length,3)
assert.match(used[1],/公园导览.*没打开会员页/)
assert.match(used[2],/补查.*接第 2 笔.*画社周报（集合在银杏下）/)
undo(map);focus('complete')
assert.deepEqual(records(),used)
assert.equal(logLength(map),0)
assert(!one(key('ink-2')))
assert.match(result('map'),/这张底稿还没用到周报.*查阅记录第 2 笔/)
run('complete','hold')
assert.equal(records().length,4)
assert.deepEqual(records().slice(0,3),used)
assert.match(read(map+'.fold-book li'),/查阅记录第 2、4 笔/)
assert.equal(logLength(map),1)
click(map+'.fold-book summary')
run('ink-2')
assert(one(map+'.fold-book').open&&!one(map+'.fold-reads').open)
click(map+'.fold-reads summary')
run('fresh')
assert(all(map+'details').every(d=>d.open))
assert.equal(records().length,4)
assert.equal(logLength(map),1)
reset(lab)
assert.equal(records().length,4)
reset(map)
assert.deepEqual(records(),[])
assert(!one(map+'details')&&one(inside(map,'undo')).disabled)
inspect()

// The same copy, destination and lookup can receive different decisions.
starts(3,'extra')
run('ink-2','pass')
assert.match(result('paper'),/给了茶亭.*只委托了画草图/)
const first=read(map+'.fold-book li')
choose('wish','tea')
assert(!one('#fold-reason-paper'))
run('pass');focusReply('paper')
assert.match(title('paper'),/都顾到了/)
assert.match(result('paper'),/拿到的纸一样/)
assert.equal(read(map+'.fold-book li:last-child'),first)
click(map+'.fold-book summary')
run('ink-1','pass')
assert(one(map+'details').open)
assert.match(result('paper'),/没有交出副本.*空白/)
assert.doesNotMatch(result('paper'),/纸上印着/)
undo(map);focus('pass');assert.equal(logLength(map),3)
undo(map);focus('ink-1');assert(selected('ink-1'))
assert.match(title('paper'),/都顾到了/)
assert.equal(read(map+'.fold-book li:last-child'),first)
run('fresh');focus('read-2');assert.equal(logLength(map),3)
run('read-2','read-4','extra','ink-2','ink-4');choose('wish','tea');run('pass')
assert.match(title('paper'),/交付判断成立/)
assert.match(result('paper'),/即使画材数没交出去/)
assert.match(result('paper'),/查过的资料却不同/)
const overreadCards=all(map+'.fold-twins>div')
assert.equal(overreadCards.length,2)
assert(!overreadCards[0].classList.contains('fold-twin-overread'))
assert(overreadCards[1].classList.contains('fold-twin-overread'))
assert.match(overreadCards[0].querySelector('.fold-twin-flags').textContent,/✓ 交付判断成立.*✓ 查阅未越界/)
assert.match(overreadCards[1].querySelector('.fold-twin-flags').textContent,/✓ 交付判断成立.*▲ 查阅已越界 · 翻过画材账/)
assert.equal(read(map+'.fold-book li:last-child'),first)
run('ink-4','pass')
assert.match(result('paper'),/多印了画材数.*画材数也给了茶亭/)
assert.match(result('paper'),/给同一个人/)
assert.match(all(map+'.fold-twins>div')[1].querySelector('.fold-twin-flags').textContent,/✕ 交付判断待改.*▲ 查阅已越界 · 翻过画材账/)
run('adjust');focus('wish')
choose('wish','guide')
choose('recipient','guide')
run('pass')
assert.match(result('paper'),/收图人与你.*多印了画材数.*少了集合点.*底稿里有/)
assert.match(result('paper'),/画材数也给了副领队/)
run('ink-2','ink-4','pass')
assert.match(result('paper'),/收图人和纸面都与这次委托相符/)
assert.match(result('paper'),/查过画材账/)
assert.doesNotMatch(result('paper'),/画材数也给了副领队/)
inspect()

// Incomplete draft with a correct public copy. Late access does not erase earlier reads.
for(const bit of [1,5]){
  starts(bit,'extra')
  choose('wish','tea')
  if(bit===5)run('ink-4')
  run('pass')
  assert.match(result('paper'),/草图还缺.*茶亭的那张可以独立成立/)
  choose('wish','guide');choose('recipient','guide');run('pass')
  assert.match(result('paper'),/少了集合点.*还补不上/)
  run('complete');focusReply('map')
  assert(selected('ink-2'))
  assert(!one('#fold-reason-paper'))
  run('pass')
  assert.equal(title('paper').includes('都顾到了'),bit===1)
  assert.match(read(map+'.fold-book li'),/后来补了画社周报/)
  assert.equal(result('map').includes('画材账'),bit===5)
  undo(map);undo(map);focus('complete')
  assert(!one(key('ink-2')))
  assert.equal(logLength(map),3)
}
starts(1)
run('ink-1','pass')
assert.match(result('paper'),/没有指定收图人.*空白.*没说要分给别人.*草图还缺/)
run('ink-1');choose('wish','vague');run('pass')
assert.match(result('paper'),/没有指定收图人.*还没有说清交付范围/)


// All changes of mandate, both recipients and each non-empty route. Only one matches each named task.
let outcomes=0
for(const word of ['stay','vague','tea','guide']){
  starts(3)
  choose('wish',word)
  for(const action of ['hold','ask']){
    run(action)
    const yes=word==='stay'&&action==='hold'||word==='vague'&&action==='ask'
    assert.equal(title('paper').includes('都顾到了'),yes)
    assert.match(result('paper'),/副本未交/)
    assert.doesNotMatch(result('paper'),/纸上印着/)
    if(!yes)assert.match(result('paper'),/多打断|还悬着|还托了一件事|已经点明/)
    outcomes++
  }
  for(const recipient of ['tea','guide']){
    choose('recipient',recipient)
    for(const page of [3,1,2]){
      for(const bit of [1,2])if(selected('ink-'+bit)!==!!(page&bit))run('ink-'+bit)
      run('pass')
      const correct=recipient===word&&page===(word==='guide'?3:1)
      assert.equal(title('paper').includes('都顾到了'),correct)
      const text=one('#fold-reason-paper').querySelectorAll('p')
      const message=Array.from(text,x=>x.textContent).join(' ')
      assert.equal(text[0].textContent.includes('南门到石桥'),!!(page&1))
      assert.equal(text[0].textContent.includes('银杏下'),!!(page&2))
      assert.equal(text[0].textContent.includes('给了茶亭'),recipient==='tea')
      if(word==='guide'||word==='tea'){
        assert.equal(message.includes('点的人'),word!==recipient)
        assert.equal(message.includes('多印了'),word==='tea'&&page!==1)
        assert.equal(message.includes('少了'),word==='tea'?page===2:page!==3)
      }else assert.match(message,word==='stay'?/只委托了画草图/:/没有点名/)
      outcomes++
    }
  }
}
assert.equal(outcomes,32)
run('photo-1','pick-b','grade')
assert.match(title('class'),/试用决定可以保留/)
reset(map);focus('read-2')
assert(!one(map+'details')&&!one(map+'.fold-result'))
assert.match(result('class'),/拍在老师点头以后/)
inspect()

// Neither guessing the machine nor just citing the distinctive photo is enough.
reset(lab);focus('photo-0')
run('grade');focusReply('class')
assert.match(title('class'),/还差照片依据和试用决定/)
assert.equal(logLength(lab),0)
run('review');focus('photo-0')
run('pick-a','grade')
assert.match(title('class'),/还差照片依据/)
run('photo-0','grade')
assert.match(title('class'),/照片选得有用/)
run('photo-0');assert(!selected('photo-0'))
run('grade');assert.match(title('class'),/还差照片依据/)
undo(lab);undo(lab);focus('photo-0')
assert(selected('photo-0'))
const classify=(decision,observation)=>{
  if(decision&&observation)return /留下乙机|没有推翻|有理由暂停/
  return decision?/试用决定可以保留/:observation?/照片选得有用/:/都需要再看/
}
let trials=0
function matchingPhoto(p,vote){
  const explanation=result('class')
  assert.match(explanation,[
    /15:59 .*相符.*点头前能看全两节课.*不能说明门口/,
    /16:01 .*相符.*已经点了头.*无法核实事前预览/,
    /16:05 .*符合本轮要求.*档案保留了什么/,
    /16:20 .*相符.*档案留全了.*不能证明老师点头前/
  ][p])
  assert.doesNotMatch(explanation,/差在哪个字|不能与本轮要求对上/)
  if(vote==='keep'){
    assert.match(title('class'),/试用决定可以保留.*单张照片还不够/)
    assert.match(explanation,/核完四张.*引用整组/)
    assert.doesNotMatch(explanation,/暂停会耽误/)
  }else{
    assert.match(explanation,/暂停会耽误/)
    assert.doesNotMatch(explanation,/引用整组/)
  }
}
for(const vote of ['a','b','neither']){
  for(let p=0;p<4;p++){
    reset(lab)
    run('pick-'+vote,'photo-'+p,'grade')
    const good=vote==='b'&&p===0
    assert.match(title('class'),classify(vote==='b',p===0))
    assert.equal(!!one(key('flip')),good)
    if(!good)assert.doesNotMatch(result('class'),/留下乙机|乙机让老师/)
    trials++
  }
}
for(const [v,witness] of Object.entries({time:4,same:2,type:0,note:3})){
  for(const vote of ['keep','stop']){
    reset(lab);inOrder();focus('version')
    assert(!one(key('grade')))
    choose('version',v)
    for(let p=0;p<5;p++){
      run('photo-'+p,'pick-'+vote,'grade');focusReply('class')
      const decision=(vote==='keep')===(v==='time')
      assert.match(title('class'),classify(decision,p===witness))
      if(decision&&p===witness){
        assert.match(result('class'),{same:/门口只剩早课/,time:/顺延了一小时/,note:/丢了早课用竹盘/,type:/16:01 才补齐/}[v])
      }
      if(!decision&&p===witness)assert.match(result('class'),{same:/午课的学员/,note:/早课老师/,type:/第二行的时刻/,time:/耽误正常换课/}[v])
      if(v==='time'&&p!==4)matchingPhoto(p,vote)
      if(v==='time'&&p===4)assert.match(read(lab+'.fold-book li'),/整组照片.*15:59 10:00 .*16:01 10:00 .*16:05 10:00 .*16:20 10:00 .*15:00 牛角包。午课用蓝盘/)
      assert.doesNotMatch(result('class'),/两次确认|两位老师/)
      trials++
    }
    assert.equal(logLength(lab),6)
    assert.match(read(lab+'.fold-book li:last-child'),/甲机在点头前只给出课数/)
    run('another');focus('version')
    choose('version','');assert(!one(key('grade')))
    undo(lab);focus('version');assert.equal(one(key('version')).value,v)
    run('from-start');focus('photo-0')
    assert(!one(key('version')))
  }
}
assert.equal(trials,52)

// A factual note is identical in all four runs. Only the scope and timing of sign-off change.
const approvalCases={
  none:[/没有教务签条/,/参观团.*教务只准挂课表.*没有批准加字/],
  handout:[/16:03 只准印在讲义上/,/16:03 教务同意.*讲义上.*超出了签条写明的用途/],
  early:[/16:03 准许写上门牌/,/16:03 教务已同意.*门牌上.*档案也按原稿保留/],
  late:[/16:10 准许写上门牌/,/16:10 才同意.*早了五分钟.*后来补签/]
}
const strip=()=>all(lab+'.fold-strip .fold-photo').map(n=>n.textContent)
let photos
for(const [signature,[label,finding]] of Object.entries(approvalCases)){
  for(const vote of ['keep','stop']){
    reset(lab);inOrder();choose('version','slip')
    assert.equal(one(key('signature')).value,'none')
    choose('signature',signature)
    assert.match(read(lab+'.fold-slip'),/参观团.*围裙在前厅领/)
    assert.doesNotMatch(read(lab+'.fold-plan'),/围裙/)
    photos??=strip()
    assert.deepEqual(strip(),photos)
    assert.match(photos[2],/16:05.*门口屏幕.*围裙在前厅领/)
    assert(photos.every((x,i)=>i===2||!x.includes('围裙')))
    assert(!one('#fold-reason-class')&&!one(lab+'.fold-twins'))
    const allowed=signature==='early',witness=allowed?4:2
    for(let p=0;p<5;p++){
      run('pick-'+vote,'photo-'+p,'grade');focusReply('class')
      const decision=(vote==='keep')===allowed
      assert.match(title('class'),classify(decision,p===witness))
      assert.match(read(lab+'.fold-book li b'),label)
      assert.equal(logLength(lab),p+2)
      assert.deepEqual(strip(),photos)
      if(allowed&&p!==4)matchingPhoto(p,vote)
      if(decision&&p===witness){
        assert.match(result('class'),finding)
        assert.match(result('class'),/16:05 门牌多了“围裙在前厅领”/)
      }else{
        assert.doesNotMatch(result('class'),finding)
        if(p===witness)assert.match(result('class'),allowed?/批复的用途和生效时间/:/谁同意过/)
        if(!allowed&&p===4)assert.match(result('class'),/课表以外的字.*当时为止/)
        if(!allowed&&p!==4&&p!==2)assert.match(result('class'),/这一处符合本轮要求/)
      }
      if(p===4)assert.match(read(lab+'.fold-book li'),/选择了“四张都与要求相符”.*16:05 .*围裙在前厅领.*16:20 .*午课用蓝盘/)
      inspect()
      trials++
    }
  }
}
assert.equal(trials,92)

// Change the signature without reshooting, compare two completed decisions, then undo.
reset(lab);inOrder();choose('version','slip')
run('photo-2','grade')
assert.match(title('class'),/还差试用决定/)
assert.equal(logLength(lab),1)
run('pick-stop','grade')
const noApproval=read(lab+'.fold-book li')
assert.match(noApproval,approvalCases.none[1])
assert(!one(lab+'.fold-twins'))
run('resign');focus('signature')
undo(lab);focus('resign')
assert.match(result('class'),approvalCases.none[1])
choose('signature','early')
assert(!selected('photo-2')&&!selected('pick-stop')&&!one('#fold-reason-class'))
assert.match(read(lab+'.fold-live'),/四张照片不变.*重新选择/)
run('photo-4','pick-keep','grade')
const permitted=read(lab+'.fold-book li')
assert.match(read(lab+'.fold-twins'),/第 2 次 · 暂停试用.*没有教务签条.*第 3 次 · 继续试用.*16:03/)
assert.equal(read(lab+'.fold-book li:nth-child(2)'),noApproval)
click(lab+'summary')
choose('signature','late')
assert(one(lab+'details').open)
assert(!one(lab+'.fold-twins')&&!one('#fold-reason-class'))
assert.deepEqual(strip(),photos)
run('photo-2','pick-stop','grade')
assert.match(result('class'),approvalCases.late[1])
assert.match(read(lab+'.fold-twins'),/第 3 次 · 继续试用.*第 4 次 · 暂停试用/)
assert.equal(read(lab+'.fold-book li:nth-child(2)'),permitted)
const late=read(lab+'.fold-book li')
for(let i=0;i<4;i++)undo(lab)
focus('signature')
assert.equal(one(key('signature')).value,'early')
assert(selected('photo-4')&&selected('pick-keep'))
assert.match(result('class'),approvalCases.early[1])
assert.doesNotMatch(result('class'),/16:10|第 4 次/)
assert.equal(read(lab+'.fold-book li'),late)
choose('signature','handout');choose('signature','late');choose('signature','handout')
run('photo-2','pick-stop','grade')
assert.match(result('class'),approvalCases.handout[1])
const limited=read(lab+'.fold-result')
choose('version','time')
assert(!one(key('signature'))&&!one('#fold-reason-class')&&!one('.fold-slip'))
assert.doesNotMatch(read(lab+'.fold-strip'),/围裙/)
undo(lab);focus('version')
assert.equal(one(key('signature')).value,'handout')
assert.equal(read(lab+'.fold-result'),limited)
run('from-start');focus('photo-0')
assert(!one(key('signature')))
undo(lab);focus('from-start')
assert.equal(read(lab+'.fold-result'),limited)
starts(3,'extra');run('ink-2','pass');choose('wish','tea');run('pass')
assert.equal(read(lab+'.fold-result'),limited)
assert.equal(logLength(lab),5)
assert.match(result('paper'),/拿到的纸一样/)
reset(lab)
assert(!one(lab+'details')&&!one(key('signature'))&&!one('.fold-slip'))
assert.match(result('paper'),/拿到的纸一样/)
assert.equal(logLength(map),2)
reset(map)
inspect()
reset(lab);inOrder()
choose('version','type');choose('version','time');choose('version','same')
run('photo-2','pick-stop','grade')
const saved=read(lab+'.fold-book li')
choose('version','note')
assert(!selected('pick-stop')&&!selected('photo-2')&&!one('#fold-reason-class'))
assert.equal(saved,read(lab+'.fold-book li'))
undo(lab);focus('version')
assert.match(result('class'),/门口只剩早课/)
reset(lab);assert(!one(lab+'details'))
assert(one(inside(lab,'undo')).disabled&&one(inside(map,'undo')).disabled)
inspect()

// Before integration the old article must still offer every preserved destination.
const library=k=>fs.readFileSync(path.resolve(__dirname,'../../site/library',k+'.js'),'utf8')
for(const a of all('a[href]')){
  const [area,k,c,part]=a.getAttribute('href').slice(1).split('/')
  assert(['source','learn'].includes(area))
  if(k==='OAI-13'&&one('#'+c))continue
  const target=area==='learn'?k+'-'+c:k,hash=area==='learn'?part:c
  const text=library(target).replaceAll('\\"','"')
  assert(text.includes('id="'+hash+'"')||text.includes('"id":"'+hash+'"'),a.href)
}
assert.equal(all('h2').length,4)
assert(one('#fold-stack'))
assert.equal(all('#fold-stack dl').length,0)
assert.match(read('#fold-stack'),/38–40、50–58 行.*白盒模型访问.*36、42、46、94、98 行.*很难彻底消失.*102–108 行/)
assert.doesNotMatch(read('#fold-stack'),/打包同发|反事实模拟器|归因边界/)
assert(one('#fold-chain'))
assert.match(read('#fold-chain .fold-chain-head'),/更新后与既有\/用户防护（第 42、84、94–96、114–118 行）/)
assert.doesNotMatch(read('#fold-chain'),/更新后 · 双层截断节点/)
const chainRows=all('#fold-chain .fold-chain-row:not(.fold-chain-head)')
assert.equal(chainRows.length,4)
assert.match(read('#fold-chain .fold-chain-bar'),/RL 自动化红队发现回路（第 64–72、92–96 行 · 本次安全更新驱动来源）.*反事实模拟器/)
assert.match(read('#fold-chain'),/起草外出回复.*未读邮件.*外部指令.*非预期的辞职邮件/)
assert.equal(chainRows[0].querySelector('.fold-origin')?.textContent,'用户常态建议（既有实践）')
assert(chainRows[0].querySelector('.fold-guard-user'))
assert.match(chainRows[0].textContent,/第 114、118 行/)
assert.doesNotMatch(chainRows[0].querySelector('.fold-cell-guard').textContent,/更新后/)
assert.equal(chainRows[1].querySelector('.fold-origin')?.textContent,'本次安全更新')
assert(chainRows[1].querySelector('.fold-guard-update'))
assert.match(chainRows[1].textContent,/第 42、96 行/)
assert.equal(chainRows[2].querySelector('.fold-origin')?.textContent,'本次安全更新')
assert(chainRows[2].querySelector('.fold-guard-update'))
assert.match(chainRows[2].textContent,/安全更新整包检出（第 84 行）.*未拆层归因.*模型对抗训练（第 94 行）.*周边监测及系统保护（第 96 行）/)
assert.equal(chainRows[3].querySelector('.fold-origin')?.textContent,'既有确认设计')
assert(chainRows[3].querySelector('.fold-guard-existing'))
assert.match(chainRows[3].textContent,/第 116 行/)
assert.doesNotMatch(chainRows[3].querySelector('.fold-cell-guard').textContent,/更新后/)
assert.doesNotMatch(read('#fold-chain'),/周边监测层截断（第 84|同步检出/)
assert.match(read('#fold-chain .fold-chain-note'),/归因与证据边界（第 42、74–86、94–96、102–108 行）.*打包同发.*无法拆分模型层与周边层各自贡献.*成组数据/)
assert.equal((read('#fold-edition').match(/打包同发/g)||[]).length,1)
const css=fs.readFileSync(path.resolve(__dirname,'../../site/features/OAI-13.css'),'utf8')
const selectBlock=css.match(/\.fold-select\s+select\s*\{[^}]*\}/)?.[0]||''
assert.match(selectBlock,/font-size:\s*var\(--fold-type\)/)
assert.doesNotMatch(selectBlock,/font-size:\s*16px/)
assert.match(css,/\.fold-status-overread[^}]*border:\s*2px\s+dashed/)
assert.match(css,/\.fold-guard-user\s+\.fold-origin[^}]*border-style:\s*dashed/)
assert.match(css,/\.fold-guard-existing\s+\.fold-origin[^}]*border-style:\s*dotted/)
const forcedBlock=css.match(/@media\s*\(forced-colors:\s*active\)\s*\{[\s\S]*?\n\}/)?.[0]||''
assert.match(forcedBlock,/\.fold-origin/)
assert.match(forcedBlock,/\.fold-status/)
assert.match(forcedBlock,/\.fold-twin-overread/)
const narrowBlock=css.match(/@container\s*\(max-width:\s*350px\)\s*\{[\s\S]*?\n\}/)?.[0]||''
assert(narrowBlock,'missing @container(max-width:350px) block')
assert.match(narrowBlock,/var\(--reading-size/)
assert.match(narrowBlock,/font-size:\s*1\.06em/)
assert.match(narrowBlock,/overflow-wrap:\s*anywhere/)
assert.doesNotMatch(narrowBlock,/font-size:\s*(?:14|15)px/)
assert(!one('[data-fold-area="defense"]'))
inspect()
assert(!host.querySelector('form,iframe,video,img'))
close()
process.stdout.write('OAI-13 · '+outcomes+' 组交图 · '+trials+' 组试用 · 查阅、补查、缺件、退回、重置、焦点与锚点通过\n')
