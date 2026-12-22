;(()=>{
  'use strict'
  const menu=[['experiment','叠两张校样'],['pr-strip','摘走一行数'],['pr-delivery','交接那一刻'],['pr-encore','明晚再演一次']]
  const button=(key,text,style='',attr='')=>`<button type="button" data-pr="${key}" class="${style}" ${attr}>${text}</button>`
  const run=(key,text)=>button(key,text,'ft-primary')
  const options=(k,name,items,v,disabled=false)=>`<label class="pr-option"><span>${name}</span><select name="proof-${k}" data-pr="${k}"${disabled?' disabled':''}>${Object.entries(items).map(([id,t])=>`<option value="${id}"${v===id?' selected':''}>${t}</option>`).join('')}</select></label>`
  const row=(...a)=>'<div class="ft-actions">'+a.join('')+'</div>'
  const fields=(...a)=>'<div class="pr-fields">'+a.join('')+'</div>'
  const proof=(p,n)=>`<a href="#source/${p}">${n}</a>`
  const chap=(p,n)=>`<a href="#learn/${p}">${n}</a>`
  const cite=(...a)=>'<p class="ft-source">'+a.join('　')+'</p>'
  const text=(s,h,p)=>{s.message={h,p}}
  const report=(s,k)=>!s.message?'':`<div class="pr-result"><strong tabindex="-1" aria-describedby="pr-${k}-after">${s.message.h}</strong><div id="pr-${k}-after">${s.message.p}</div></div>`
  const letters=['甲','乙','丙']
  const editionName=s=>s.pair==='AB'?'两份旧稿':letters[+s.edition]+'卷'
  const num=n=>String(n).padStart(2,'0')
  const ids=Array.from({length:40},(_,i)=>i+1)
  const list=a=>a.map(num).join('、')||'无'
  const titles={A:'旧模型 · 重写',B:'旧模型 · 直交',C:'新模型 · 重写',D:'新模型 · 直交'}
  const combos={CD:'新模型，撤掉重写',AB:'旧模型，撤掉重写',AD:'换模型，也撤重写',AC:'保留重写，换模型',BD:'保持直交，换模型'}
  const decisions={right:'全用右稿',split:'只在普通题用右稿',left:'全留左稿'}
  // An error index is a counterexample compatible with the margins, not archived trial data.
  const cases={
    3:['分母','把每页耗时当作每份耗时'],6:['方向','把等待变长写成变短'],7:['缺项','缺少修订日期'],
    8:['分母','把每周写成每天'],11:['方向','把排队缩短写成变长'],
    14:['分母','上线门槛按全部申请算，稿中只计已完成申请'],16:['缺项','没有页码'],
    19:['缺项','附表没有跟稿送到'],23:['分母','把每次整理写成每篇整理'],
    26:['缺项','没有来源署名'],30:['缺项','缺少时间范围'],
    32:['方向','回退条件已触发，稿中写成未触发'],37:['缺项','只交了提纲']
  }
  const keyQ=i=>i===14||i===32
  const isNum=i=>['方向','分母'].includes(cases[i]?.[0])
  const sheet=(key,version)=>{
    const a=[6,11,19,23,26,37],b=[3,6,7,8,11,14,16,19,23,26,32,37]
    const mild=[6,19,23,37],critical=[14,19,32,37]
    const bad={A:a,B:b,C:version==='2'?critical:mild,D:version==='0'?critical:mild}[key]
    return {key,bad,time:{A:12,B:8,C:10,D:6}[key],numbers:bad.filter(isNum),priority:bad.filter(keyQ)}
  }
  const paired=s=>{
    const left=sheet(s.pair[0],s.edition),right=sheet(s.pair[1],s.edition)
    const both=left.bad.filter(i=>right.bad.includes(i))
    const newBad=right.bad.filter(i=>!both.includes(i))
    const rescued=left.bad.filter(i=>!both.includes(i))
    const affected=ids.filter(i=>left.bad.includes(i)||right.bad.includes(i))
    return {left,right,both,newBad,rescued,affected}
  }
  function finalCopy(s,plan){
    const {left,right}=paired(s)
    const useLeft=i=>plan==='left'||plan==='split'&&keyQ(i)
    const errors=ids.filter(i=>(useLeft(i)?left:right).bad.includes(i))
    return {errors,harm:errors.filter(keyQ),count:ids.filter(useLeft).length}
  }
  function totals(s){
    const {left,right}=paired(s)
    return `<figure class="pr-proof">
      <div class="pr-stats">${[left,right].map((m,i)=>`<div>
        <span>${i?'右稿':'左稿'}<br>${titles[m.key]}</span>
        <b>${40-m.bad.length}<small> / 40</small></b>
        <div>核数错 ${m.numbers.length} 题</div><div>中位数 ${m.time} 分钟</div></div>`).join('')}</div>
      <figcaption>四组教学算例中的两组。核数错指方向或分母错误。相同 40 题，未交算错，每题只计一次。耗时从接题到验收，只取各自通过的题。${s.plan?'':'暂时封住题号。'}</figcaption></figure>`
  }
  function overlay(s,a){
    const {newBad,rescued,both,affected}=paired(s)
    return `<div class="pr-sheet">
      <div class="pr-legend"><span>− 新错 ${newBad.length}</span><span>+ 救回 ${rescued.length}</span><span>× 都错 ${both.length}</span><span>· 都过 ${40-affected.length}</span></div>
      <p class="ft-note">${editionName(s)} · 从左稿到右稿，双线框是上线题。点带符号的错题看校注，底部横线表示这期仍错。</p>
      <div class="pr-overlay" role="group" aria-label="按题号叠合，右稿新增错题 ${list(newBad)}，救回 ${list(rescued)}，都错 ${list(both)}。上线题为 14、32。">
        ${ids.map(i=>{
          const type=newBad.includes(i)?'loss':rescued.includes(i)?'gain':both.includes(i)?'same':'fine'
          const drawn=`<small>${num(i)}</small><b>${({loss:'−',gain:'+',same:'×',fine:'·'})[type]}</b>`
          const style=keyQ(i)?'pr-star':''
          if(type==='fine')return `<span data-ink="fine" class="${style}" aria-hidden="true">${drawn}</span>`
          const label='查看第 '+num(i)+' 题，'+(keyQ(i)?'上线题，':'')+({loss:'新错',gain:'救回',same:'都错'})[type]+(a.errors.includes(i)?'，选稿后仍错':'，选稿后通过')
          return button('q'+i,drawn,style,`data-ink="${type}" data-kept="${a.errors.includes(i)}" aria-pressed="${s.selected==='q'+i}" aria-label="${label}"`)
        }).join('')}
      </div></div>`
  }
  const reason=i=>cases[i][1]
  const memo=s=>{
    const j=finalCopy(s,s.plan),p=paired(s)
    const consequence=j.harm.length?'影响上线的 '+list(j.harm)+' 错了。':'两道上线题都过。'
    const changed=p.left.time-p.right.time
    const what=s.pair==='AD'?'同时换了模型和写法，没法单独归因。':['AC','BD'].includes(s.pair)?'这里只换了模型，没试撤掉重写。':'只改是否重写，可以在这批题里比较两种流程。'
    const mixed=s.plan==='split'
    const time='两套通过题的耗时中位数相差 '+Math.abs(changed)+' 分钟。'+(mixed?'拼起来的稿件没有整组计时。':'没有逐题用时，算不出同一道题省了多久。')
    return {h:editionName(s)+' · '+decisions[s.plan]+'，'+(40-j.errors.length)+'/40 通过',p:consequence+' '+(mixed?'按题号从左稿取两题、右稿取 38 题，假定拼接不添错。':'')+what+' '+time,errors:list(j.errors)}
  }
  function edit(s,k,v){
    if(k==='pair'||k==='edition'){
      s[k]=v;s.selected='';s.message=null
      if(s.plan)stamp(s)
      return
    }
    if(k==='selected'||/^q[0-9]+$/.test(k)){s.selected=k==='selected'?v:k;return}
    if(k==='forget'){s.plan='';s.selected='';s.message=null;return}
    if(k in decisions){s.plan=k;s.selected='';stamp(s)}
  }
  function stamp(s){
    const entry=memo(s)
    text(s,entry.h,entry.p)
    s.notes.push({pair:s.pair,...entry})
  }
  function plate(s){
    const {affected,left,right}=paired(s)
    const n=+s.selected.slice(1),caseText=m=>m.bad.includes(n)?'失手 · '+cases[n][0]:'通过'
    const a=s.plan&&finalCopy(s,s.plan)
    const edition=s.pair==='AB'?options('edition','旧模型不分卷',{fixed:'两份旧稿固定'},'fixed',true):
      options('edition','按原表补设的试卷',{0:'甲卷',1:'乙卷',2:'丙卷'},s.edition)
    return `${fields(options('pair','校对哪两组',combos,s.pair),s.plan?edition:'')}
      ${totals(s)}
      <p>${s.plan?'用当前试卷换一种取法。题号与错因均为课堂假设。':'两道题决定能否上线，其余 38 道是普通题。你会怎样取稿？下面的题号与错因均为课堂假设。'}</p>
      ${row(...Object.entries(decisions).map(([k,t])=>button(k,t,'',`aria-pressed="${s.plan===k}"`)))}
      ${report(s,'copy')}
      ${s.plan?`<div class="pr-keyline">选稿后仍错 · ${list(a.errors)}<br>其中上线题 · ${list(a.harm)}</div>
        ${overlay(s,a)}
        ${options('selected','打开一处校注',{'':'选题号',...Object.fromEntries(affected.map(i=>['q'+i,num(i)+(keyQ(i)?'　上线题':'　普通题')]))},s.selected)}
        ${n?`<div class="pr-slip" tabindex="-1">第 ${num(n)} 题 · ${keyQ(n)?'上线题':'普通题'}
          <p>${reason(n)}。</p>左稿${caseText(left)}，右稿${caseText(right)}。这期${a.errors.includes(n)?'仍留着这处错误。':'避开了这处错误。'}</div>`:''}
        <p class="ft-note">${s.pair==='AB'?'两份旧稿的错题位置固定。选含新模型的组时会用'+letters[+s.edition]+'卷。':'甲乙丙只改新模型的错题位置，都符合章末统计。换卷时沿用你的取稿方式。另两张旧稿保持不变。'}</p>
        ${button('forget','盖住题号，再选一次','ft-text')}`:''}
      ${s.notes.length?s.plan?`<details data-pr-log><summary>留在桌上的校样 · ${s.notes.length} 张</summary><ol>${s.notes.map(r=>`<li>${combos[r.pair]}<br><b>${r.h}</b>，错题 ${r.errors}</li>`).join('')}</ol></details>`:'<p class="ft-note">历次记录也已盖住。取稿后可以重新翻看。</p>':''}`
  }
  const cutNames={header:'只在页眉说明',stamp:'行内保留原模板',caption:'随行带一条短注'}
  const scopes={omit:'不写样本范围',all:'全部 44 张模拟工单',part:'只计触发检查的工单',unsaid:'图注未单列工单数'}
  const costCases={
    query:{fig:'图 2',name:'重复查单',index:123,scope:'all',context:'Opus 5.5 在退款或升级处理后再查订单。按全部 44 张模拟工单算平均成本，未见表现改善。'},
    inspect:{fig:'图 3',name:'逐次审查',index:189,scope:'unsaid',context:'让评审模型看每次工具调用，对照是未加这一步的流程。准确率没有提高。图注未单列工单数。'}
  }
  const compareNames={increase:'从基线加上检查',save:'从有检查退回基线'}
  function costPlate(s){
    const ref=costCases[s.figure]
    const ends=s.direction==='save'?[ref.name,'基线']:['基线',ref.name]
    return `<figure class="pr-bar">
      <div class="pr-index-title"><b>每单平均成本指数</b><span>各自的基线为 100</span></div>
      <div class="pr-scale" aria-hidden="true"><span>0</span><span>100</span><span>200</span></div>
      ${Object.entries(costCases).map(([key,d])=>`<div class="pr-comparison" data-source="${key}" data-selected="${key===s.figure}">
        <div class="pr-track" aria-hidden="true"><i></i><i style="width:${(d.index-100)/2}%"></i></div>
        <div class="pr-cost-key"><b>${d.fig} · ${d.name}</b><span>约 ${d.index}（涨约 ${d.index-100}%）</span></div>
        <p>${d.context}</p>
      </div>`).join('')}
      <figcaption>按 Anth-21 原文正文和图注重绘，刻度从 0 到 200。实线为各自的基线，双线为增量。两个 100 未必是同一笔钱，两项涨幅不能相加。</figcaption>
      <p class="pr-from">摘取${ref.fig} · ${ends[0]} → ${ends[1]}</p>
    </figure>`
  }
  function excerpt(s){
    const cut=s.clip,ref=costCases[cut.figure],back=cut.direction==='save'
    const a=back?ref.index:100,b=back?100:ref.index
    const divisor=cut.divisor==='base'?100:ref.index
    const rate=n=>String(+(Math.abs(b-a)*100/n).toFixed(1))+'%'
    const words=(back?'按图注涨幅倒算，':'')+'每单平均成本约'+(back?'降':'涨')+rate(divisor)
    const context='Anth-21 '+ref.fig+' · '+ref.name+' · '+a+' → '+b+'（基线为 100）'
    const scope=cut.layout==='caption'?cut.scope:cut.layout==='stamp'?ref.scope:'omit'
    const fragment=cut.layout==='header'?words:cut.layout==='stamp'?context+'。'+ref.context+words:
      words+'〔'+context+(scope==='omit'?'':' · '+scopes[scope])+'〕'
    const ok=a===divisor,here=cut.layout!=='header'
    const scoped=scope===ref.scope
    const correction=ok?'起点对得上。':'你除以 '+divisor+'，把'+(back?'撤掉前':'加上前')+'的成本换成了终点。'
    const trail=!here?'读者手上没有页眉。看不出指哪种检查，也查不到比较起点。':
      scoped?'读者能找回这次对照，也知道原文把样本交代到了哪一步。':
      scope==='omit'?'图号跟来了，样本范围没跟来。要回查这张图的说明，才能判断能否写出工单数。':
      cut.figure==='inspect'?'图 3 没单列样本数。'+(scope==='all'?'不能把图 2 的 44 张挪来。':'图注也没说只统计触发检查的工单。'):
      scope==='part'?'退款或升级决定哪些订单要重查。图 2 按全部工单算平均数，没说其中几张触发了重查。':
      '图 2 的图注写明了平均数覆盖多少张工单。短注丢了这项证据。'
    const title=!here?(ok?'算对了，但出处留在原页':'出处和算法都要再查'):
      !scoped?(ok?'算式成立，样本范围还得核对':'样本范围和分母都要再查'):
      ok?'这行可以单独引用':'摘到了出处，分母还得改'
    const different=['figure','direction','divisor','layout','scope'].some(k=>s[k]!==cut[k])
    return `<div class="pr-cut" data-complete="${ok&&here&&scoped}">
      <span>收件箱 · 第 ${s.copies} 份${different?' · 保留上一次截取的内容':''}</span>
      <div class="pr-ticket">${fragment}</div>
      <div class="pr-result"><strong tabindex="-1" aria-describedby="pr-calc">${title}</strong>
        <div id="pr-calc">${correction} ${trail} 本次应按 ${a} → ${b}，变化幅度约为 ${Math.abs(b-a)} ÷ ${a} ≈ ${rate(a)}。${back?'按图注的近似涨幅倒算，不能当作实测的节省比例。':'这里复算的是文中的约数。'}</div>
      </div></div>`
  }
  function clippings(s){
    return `${fields(options('figure','原文中的哪一次试验',{query:'图 2 · 重复查单',inspect:'图 3 · 逐次审查'},s.figure),options('direction','摘报方向',compareNames,s.direction))}
      ${costPlate(s)}
      ${fields(options('divisor','差额除以哪端的数',{base:'基线端',added:'有检查的一端'},s.divisor),options('layout','原稿里怎样放出处',cutNames,s.layout))}
      ${s.layout==='caption'?options('scope','短注里怎样交代样本',scopes,s.scope):''}
      ${row(run('snip','只摘出这一行'),s.clip?button('clear','收起摘报','ft-text'):'')}
      ${s.clip?excerpt(s):'<p class="ft-note">页眉不随行走。摘出后再改原稿，收件箱不会自动更新。</p>'}`
  }
  function cut(s,k,v){
    if(k==='snip'){
      const {figure,direction,divisor,layout,scope}=s
      s.clip={figure,direction,divisor,layout,scope};s.copies++
    }else if(k==='clear')s.clip=null
    else s[k]=v
  }

  const conditions={then:'提交时曾写全指定稿',now:'交接时目标处为指定完整稿'}
  const methods={accepted:'受理号',commit:'提交凭据',live:'交接时重读',both:'凭据和重读都要'}
  const trials=[
    {id:'normal',name:'普通同步',commit:'东馆 · 8 页',now:'东馆 · 8 页',past:true,present:true},
    {id:'double',name:'同名文件',commit:'西馆 · 8 页',now:'东馆 · 旧稿',past:false,present:false},
    {id:'halt',name:'同步中断',commit:'东馆 · 6 页',now:'东馆 · 6 页',past:false,present:false},
    {id:'next',name:'编辑接手',commit:'东馆 · 8 页',now:'东馆 · 新稿',past:true,present:false},
    {id:'repair',name:'他人补齐',commit:'东馆 · 6 页',now:'东馆 · 8 页',past:false,present:true}
  ]
  function sample(t,m,condition){
    const yes={accepted:true,commit:t.past,live:t.present,both:t.past&&t.present}[m]
    const trueAt=condition==='then'?t.past:t.present
    const result=yes?trueAt?'可报':'误报完成':trueAt?'挡下真结果':'正确拦下'
    const seen=m==='accepted'?'受理号':m==='commit'?t.commit:m==='live'?t.now:t.commit+' → '+t.now
    return {...t,yes,trueAt,result,seen}
  }
  function explainCheck(r,pass,block){
    if(r.size===1)return '受理、提交和交接恰好一致，这张单子区分不了任何两种办法。'
    if(r.method==='accepted')return pass.map(t=>'「'+t.name+'」').join('、')+'都被报成完成。08:50 的号码只说明接到了请求，无法证明后来哪一刻写全了指定稿。'
    if(!block.length&&!pass.length)return '这批没有误报或误拦。换个承诺再试同一批。证据的保证仅覆盖约定的时点与对象。'
    const then=r.promise==='then'
    const missed=then?'「编辑接手」在 09:00 已写全，09:10 的新稿不能抹掉这次提交。':
      '「他人补齐」到 09:10 已写全，09:00 缺的两页后来补上了。'
    if(r.method==='both')return '这批没有误报完成。'+missed+'多查一步并要求两次都通过，反而挡下了这张符合承诺的单。'
    const falseReport=then?'「他人补齐」在 09:10 有了 8 页，不能据此说 09:00 就已写全。':
      '「编辑接手」在 09:00 写全了，09:10 已经换稿。旧凭据不能证明交接时仍是第 8 版。'
    return '只查了'+(then?'交接':'提交')+'时的记录，查的时点和承诺错开了。'+falseReport+missed
  }
  function checks(s){
    const r=s.record
    if(!r)return ''
    const sampleSet=trials.slice(0,r.size).map(t=>sample(t,r.method,r.promise))
    const pass=sampleSet.filter(t=>t.yes&&!t.trueAt),block=sampleSet.filter(t=>!t.yes&&t.trueAt)
    const same=s.method===r.method&&s.promise===r.promise&&s.size===r.size
    const comment=explainCheck(r,pass,block)
    return `<div class="pr-result"><strong tabindex="-1" aria-describedby="pr-why-file">误报 ${pass.length} 单 · 误拦 ${block.length} 单</strong>
      <div id="pr-why-file">${same?'本轮':'上一轮'}用${methods[r.method]}判断「${conditions[r.promise]}」。${comment}</div></div>
      <ol class="pr-file">${sampleSet.map(t=>`<li><div><b>${t.name}</b><span data-error="${t.trueAt!==t.yes}">${t.result}</span></div>
        <div>提交时　${t.commit}</div><div>交接时　${t.now}</div>
        <div>只看见　${t.seen}　→　${t.yes?'报完成':'不报'}</div></li>`).join('')}</ol>
      <details data-pr-log><summary>对照各轮 · ${s.past.length} 轮</summary>
        <ol>${s.past.map(x=>`<li>${conditions[x.promise]}，按「${methods[x.method]}」判定 ${x.size} 单。误报 ${x.fp}，误拦 ${x.fn}。</li>`).join('')}</ol></details>`
  }
  function exchange(s){
    return `<div class="pr-schedule"><strong>东馆的第 8 版 · 共 8 页</strong>
        <div><b>08:50</b> 受理　每单都有号</div>
        <div><b>09:00</b> 提交　记录这次实际写了什么</div>
        <div><b>09:10</b> 交接　读取此时目标处的内容</div></div>
      <p class="ft-note">每单独立重放。「8 页」代指已比对完整内容和版次。旧稿和新稿都不算指定的第 8 版。交接时读的是东馆目标，不保证 09:10 以后的状态。</p>
      ${fields(options('promise','想对读者承诺什么',conditions,s.promise),options('method','满足哪种检查就报完成',methods,s.method))}
      <p class="ft-note">有受理号就算受理。提交凭据核对本次实际目标和完整内容，重读只核对交接时的东馆内容。两项都要时，缺任一项就不报。</p>
      ${row(run('plain','只跑正常单'),button('all','混入四张变故单'))}
      ${checks(s)}`
  }
  function send(s,k,v){
    if(k!=='plain'&&k!=='all'){s[k]=v;return}
    s.size=k==='plain'?1:5
    const {size,method,promise}=s
    const tests=trials.slice(0,size).map(t=>sample(t,method,promise))
    s.record={size,method,promise,fp:tests.filter(t=>t.yes&&!t.trueAt).length,fn:tests.filter(t=>!t.yes&&t.trueAt).length}
    s.past.push(s.record)
  }
  const stages={
    archive:{name:'排练室回看',rule:'同一台播放器。允许小范围试用。字幕错位超过一秒就停止试用。',index:'新播放器'},
    live:{name:'剧场直播',rule:'在两块舞台屏上验收。任一关键进场提示晚一秒以上就停。',index:'舞台屏'}
  }
  const plans={blank:'请决定',cut:'限本场试撤复校',keep:'保留复校这一步',all:'两场一起停复校'}
  const facts={blank:'取一份记录',draft:'十二行字稿',end:'本场同设备的两次输出',first:'旧机有复校，现机无复校'}
  const reversal={blank:'草拟一条交接条件',cue:'有超限错位时复校',run:'换机后加测通过再试',word:'字稿一直无错就停'}
  function judge(s){
    const isLive=s.stage==='live',context=stages[s.stage].name
    const a=s.act===(isLive?'keep':'cut'),b=s.basis==='end',c=s.flip===(isLive?'run':'cue')
    const cause=s.act==='all'?(isLive?'两处计时条件不同，跨场撤销会放过剧场里的两次迟到。':'这张记录只测了排练室。要把决定带去另一场，还缺那里的计时。'):s.act==='keep'?
      isLive?'剧场保留复校后，两次迟到都被纠正。':'保留复校没有新增错位，不过本场明明可以在监测下少做一步。':
      isLive?'试播时两条关键提示越过停止线了。':'这一台上撤掉复校，十二处仍按时。要留下对成品的观察。'
    const data=s.basis==='draft'?'字稿对了，只能说明台词内容相同。':s.basis==='first'?'播放设备和复校同时改变，看不出是哪一项起作用。':
      '配对记录在同一设备上只改复校，能回答这次的问题。'
    const when=s.flip==='word'?'这条交接条件在两处都会触发，却没看提示落在第几秒。':
      s.flip==='run'?isLive?'换机后需在目标屏上补测原故障和新片段，达标也只支持再试。':'这只谈下次换机，没告诉值班员正在试用时何时需要恢复。':
      isLive?'两条超限已经出现了，这只重复了今天的处置，没写何时可以再试。':'用播放器实测到的超限作为本场恢复条件。'
    s.verdict=a&&b&&c
    text(s,s.verdict?context+' · 可以交班':context+' · 还要改交接单',cause+' '+data+' '+when)
    s.next=s.verdict?(isLive?
      '第二天更换了右屏。在原来的两处故障上，复测都准时。可新片段里第 7 处仍晚了 1.3 秒。':
      '第二天加演一段。值班员发现一处字幕晚了 1.3 秒，字稿依旧全部正确。'):''
    s.follow=''
  }
  function decide(s,k,v){
    if(k==='pause'||k==='continue'){
      s.follow=k
      return
    }
    if(k==='deliver'){
      if(['act','basis','flip'].some(x=>s[x]==='blank')){s.verdict=null;text(s,'交接单还没填完','先替下一班留下动作、依据和一个会让决定改变的条件。');return}
      judge(s);return
    }
    if(k==='stage'){s.act='blank';s.basis='blank';s.flip='blank'}
    s[k]=v;s.message=null;s.verdict=null;s.next='';s.follow=''
  }
  function showPerformance(s){
    const x=stages[s.stage],flag=s.stage==='live'
    const ticks=(name,late)=>`<div class="pr-stage"><span>${name} · 超限 ${late?2:0} 处</span>
      <div aria-hidden="true">${ids.slice(0,12).map(i=>`<b data-late="${late&&[3,9].includes(i)}">${i}</b>`).join('')}</div></div>`
    return `${options('stage','你今晚负责哪一场',Object.fromEntries(Object.entries(stages).map(([k,r])=>[k,r.name])),s.stage)}
      <p>${x.rule} 结果能随时恢复到有人复校的那一版。</p>
      <figure class="pr-timing">
      <b>${x.index} · 12 处进场提示</b>
      ${ticks('有人复校',false)}${ticks('无人复校',flag)}
      <figcaption>${flag?'第 3 和 9 处都是关键提示，撤掉复校后，右屏各晚 1.4 和 1.7 秒。左屏没有超限。虚线框标出迟到位置。':'两次在同一台新播放器上都未超限。'} 两份字稿都一字未差。旧播放器只测过有人复校，12 处均准时。</figcaption>
      </figure>
      ${options('act','满足约定的前提下，尽量少做一步',plans,s.act)}
      ${options('basis','交给下一班的依据',facts,s.basis)}
      ${options('flip','什么情况让决定改变',reversal,s.flip)}
      ${row(run('deliver','让下一班照单试一次'))}
      <div data-pr-verdict="${s.verdict===null?'pending':s.verdict?'ready':'retry'}">${report(s,'stage')}</div>
      ${s.next?`<div class="pr-slip">
        <b>次日的新片段</b>
        <p>${s.next}${flag?'第 7 处是关键进场提示。':''}</p>
        ${row(button('continue',flag?'允许试撤复校':'保持试用'),button('pause',flag?'继续有人复校':'恢复人工复校'))}
        ${s.follow?`<div data-pr-next="${s.follow==='pause'?'stop':'go'}" class="pr-result">
          <strong tabindex="-1" aria-describedby="pr-next-result">${s.follow==='pause'?'暂缓放行，交回复校':'会放过一处超限'}</strong>
          <div id="pr-next-result">${s.follow==='pause'?'让人复校后，再次实测字幕与进场的时间差。':'照你的选择，这次越过了一秒的界线，先停下再查。'} ${flag?'只重测旧故障会漏掉第 7 处。':'原来的十二处都准时，也不能替这一处作证。'}</div>
        </div>`:''}
      </div>`:''}`
  }
  const parts={
    copy:[()=>({pair:'CD',edition:'0',selected:'',plan:'',notes:[]}),plate,edit,'重叠前'],
    clip:[()=>({figure:'query',direction:'save',divisor:'base',layout:'header',scope:'omit',clip:null,copies:0}),clippings,cut,'摘报前'],
    file:[()=>({method:'accepted',promise:'now',record:null,past:[],size:1}),exchange,send,'第一张单'],
    stage:[()=>({stage:'archive',act:'blank',basis:'blank',flip:'blank',verdict:null}),showPerformance,decide,'排练室']
  }
  const body=(id,s,n)=>parts[id][1](s)+row(button('undo','退一步','ft-reset',n?'':'disabled'),button('again','回到'+parts[id][3],'ft-reset'))
  const unit=id=>`<div class="ft-plate pr-bench" data-pr-zone="${id}"><div data-pr-body>${body(id,parts[id][0](),0)}</div><span class="pr-live" role="status" aria-atomic="true"></span></div>`
  function render(){
    return `<section id="experiment">
      <h2>快了四分钟，敢撤掉第二位作者吗？</h2>
      <p class="ft-intro">研究简报每晚发一次。旧流程先列提纲，再让另一位 Agent 重写。新模型上线后，主编拿来两组结果。两边各过了 36 题，直接交稿还更快。</p>
      ${unit('copy')}
      <p>一份总表可以配上几套完全不同的错题。试着用同一个决定读完三卷。两边都有四道失败时，有可能四道全重合，也有可能两边各救回两道。多对一道就挪动 2.5 个百分点，一次同分远不足以证明等效。</p>
      <p>让第二个人把全文再写一遍，有时只为捞出两处数字。下一轮可以把「独立核数」单列一组，量它能捞回几题、漏了几处缺页、又等了多久。上面拼两份稿只是一种设想，还没测过核数这条新流程。</p>
      ${cite(chap('0/9/sec-9-3','§9.3　四组算例和维护记录'),proof('Anth-12','同题多跑几次，怎样计数'),chap('2/5','按题配对，保留新题'))}
      <h3>先看这份稿会落到谁手里</h3>
      <p>只在编辑桌上试读，先把失败题和人工时间记全。开始交给别人用，就得让接手人看见缺页，有办法拿回旧版。等到简报能自动发往外馆，稿子写得好也不能替收件方作证。</p>
      <p>多馆合编时，先量谁在等谁。独立找原件可以分头做。若每一段都要问上一位作者「这个数和谁比」，拆成更多 Agent 只会多传几遍话。让改稿人和核数人各自看原图，才有机会发现共同底稿中的错。</p>
      ${cite(chap('0/9/sec-9-1','§9.1　四阶段'),proof('Anth-02','何时并行研究'),proof('Anth-22','何时共享上下文'),chap('0/1','先分证据，再分人'))}
    </section>
    <section id="pr-strip">
      <h2>同一个涨幅，倒过来写</h2>
      <p>下一条旧规要求每个数字套上固定格式，写全试验和基线。编辑想腾出版面，只在页眉写一次。可读者收到的，往往是从整页摘出来的一行。</p>
      <p>2026 年 12 月 8 日，Anthropic 在同一篇文章里给出两次客服试验。若把「加上检查贵了多少」改写成「撤掉检查能省多少」，哪一个数该放在分母？试着把出处缩成一条短注，再把它从图 2 移到图 3。收件人能看出平均数覆盖了哪些工单吗？</p>
      ${unit('clip')}
      <h3>另一处也写着「约降 23%」</h3>
      <p>从 ${proof('Anth-21','Anth-21')} 记录的代际变化看，Opus 4.5 需逐段评审与分阶段拆跑，Opus 4.6 把评测收束到终验，从 Opus 5 起模型开始自主复核，Claude Code 也针对 Opus 5 与 Fable 5 等模型精简了逾 80% 系统提示，过去替旧模型兜底的固定仪式逐渐变成额外开销。图 10 报告了另一项试验：作者刻意注入五种提示问题、三种框架问题，一次一种，再用审计工具定位修复，八种合成故障取平均每单成本约降 23%。这一口径起于人为故障基线，既不能填图 2 的倒算结果，也不能当作日常删规则的固定收益。</p>
      <p>回到第 9.2 节的两种症状，并结合跨厂商互证决定留什么。换模型后多花钱，先逐项撤掉旧要求，对照同一批任务的费用和结果；参照 ${proof('OAI-10/s2-7','OAI-10')} 第九步（高影响环节保留人工把关）与 ${proof('Anth-22','Anth-22')}（独立核查与共享上下文按依赖取舍），涉及外部状态、不可逆动作或成品可用性的验收不能一并省掉。若成品能打开却不能用，仍要按验收条件独立试一次。</p>
      ${cite(proof('Anth-21/s3-1','Anth-21　试验、基线与样本'),proof('Anth-21/s3-2','图 2、3、10 的图注'),proof('Anth-21/s2-5','成品检查的建议'),chap('0/9/sec-9-2','§9.2　从十种症状找证据'))}
    </section>
    <section id="pr-delivery">
      <h2>一张回执，能替谁作证？</h2>
      <p>第三条旧规最费等待。每次同步以后，交班人都得把目标处的文件再读一遍。存储端现在能出带目标与内容的提交凭据。换一份承诺试试，凭据能替你省掉哪一次读取？</p>
      ${unit('file')}
      <p>一百次顺利交稿，也可能全是同一张正常单。对报告完成的系统，至少问清三件事。回执说的是受理还是已提交，核对的是哪一个目标，承诺在哪一刻成立。这里假定凭据可信、读取能看见当时的完整状态。若只能读到旧副本，就得先补齐版本证据。</p>
      <p>因此「可以删」的记录还要写清何时恢复。可以写成这样——允许东馆内部周报只核提交凭据，前提是只承诺当次交付。若改为交接时仍可取，暂停这项简化，重新验证交接那一刻。</p>
      ${cite(chap('2/6','旧副本里的读数'),proof('OAI-10','Step 9　反馈如何进入下一轮'))}
    </section>
    <section id="pr-encore">
      <h2>明晚换你值班</h2>
      <p>剧团换了字幕模型，准备省下人工复校的时间。值班员把同一片段按两套流程各放一遍。用下面这份排练记录，决定明天能试到哪一步，再到另一场做一次相反检验。两场的播出设备和故障均为课堂假设。</p>
      ${unit('stage')}
      <p>把已见过的故障留作回归题，另找新片段验证。重复同一段能检查波动，不能把一段戏变成十二部新剧。若真的要长久撤掉一个环节，先约定可以接受的损失，在不同班次和新材料上重测，再记录适用范围、负责人和恢复条件。</p>
      ${cite(chap('0/9/sec-9-3','回到研究项目九'),chap('0/9/experiment','重看四组校样'),proof('Anth-21/s2-5','Anth-21　何时保留终验'))}
    </section>`
  }
  function mount(host){
    for(const zone of host.querySelectorAll('[data-pr-zone]')){
      const id=zone.dataset.prZone,[fresh,,apply]=parts[id]
      const dest=zone.querySelector('[data-pr-body]'),live=zone.querySelector('[role=status]')
      const stack=[]
      let s=fresh()
      function act(e){
        const changing=e.type==='change'
        const el=e.target.closest(changing?'select[data-pr]':'button[data-pr]')
        if(!el||el.disabled||!dest.contains(el))return
        const k=el.dataset.pr,keeping=dest.querySelector('details[open]')
        if(changing&&(el.selectedIndex<0||el.value===s[k]))return
        let returnTo='',words=''
        if(k==='again'){
          s=fresh();stack.length=0;words='这一节已重置。'
        }else if(k==='undo'){
          if(!stack.length)return
          const back=stack.pop()
          s=back.before;returnTo=back.k;words='已退回一步。'
        }else{
          stack.push({before:s,k});s=JSON.parse(JSON.stringify(s))
          apply(s,k,el.value)
          if(changing){
            returnTo=k
            words='已选'+el.selectedOptions[0].textContent+'。'
            if(id==='copy'&&s.plan)words+=k==='selected'&&s.selected?reason(+s.selected.slice(1))+'。':s.message.h+'。'+s.message.p
            if(id==='clip'&&s.clip)words+='收件箱仍保留上次摘报。'
            if(id==='file'&&s.record)words+='请再次运行，才能更新记录。'
            if(k==='stage')words+='交接单已清空。'
          }
        }
        featurePages.redraw(dest,body(id,s,stack.length),el)
        if(keeping&&k!=='again'&&dest.querySelector('details'))dest.querySelector('details').open=true
        const field=key=>dest.querySelector(`[data-pr="${key}"]:not(:disabled)`)
        const first=dest.querySelector('select,button:not(:disabled)')
        const feedback=/^q[0-9]+$/.test(k)?dest.querySelector('.pr-slip'):dest.querySelector('[data-pr-next] strong')||dest.querySelector('.pr-result strong')
        const next=k==='again'?first:returnTo?field(returnTo)||first:feedback||field(k)||first
        live.textContent=words
        if(next!==host.ownerDocument.activeElement)next.focus({preventScroll:true})
        const box=next.getBoundingClientRect()
        if(box.top<124||box.bottom>window.innerHeight-32||next===feedback)next.scrollIntoView({block:'center',inline:'nearest'})
      }
      zone.addEventListener('click',act)
      zone.addEventListener('change',act)
    }
  }
  window.studyFeatures['0-9']={title:'两边都过 36 题，可以撤掉二次重写吗？',menu,render,mount}
})()
