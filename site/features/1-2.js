;(()=>{
  'use strict'
  const title='两分钟出稿，九点能用吗？'
  const menu=[['experiment','排出会前的时间'],['um-cost','对一周的账'],['um-pick','从三稿里挑一份'],['um-depth','补查能承诺什么'],['um-loom','替绣坊定接单规则']]
  const tag=(id,label,style='',attr='')=>`<button type="button" data-um="${id}" class="${style}" ${attr}>${label}</button>`
  const primary=(id,label)=>tag(id,label,'ft-primary')
  const reset=(id,label)=>tag(id,label,'ft-reset')
  const act=(...parts)=>`<div class="ft-actions">${parts.join('')}</div>`
  const field=(id,label,opts,current='')=>`<label class="um-field"><span>${label}</span>
    <select id="um-${id}">${opts.map(([v,text])=>`<option value="${v}"${String(v)===String(current)?' selected':''}>${text}</option>`).join('')}</select></label>`
  const area=(key,content='')=>`<div data-um-out="${key}">${content}</div>`
  const result=(key,headline,content)=>`<div class="um-reply"><strong tabindex="-1" aria-describedby="um-${key}-reason">${headline}</strong>
    <div id="um-${key}-reason">${content}</div></div>`
  const record=(key,label)=>`<details class="um-log" data-um-book="${key}"><summary>${label}</summary>${area(key+'Log','还没有记录。')}</details>`
  const refs=(...links)=>`<p class="ft-source">${links.map(([to,label])=>`<a href="#${to}">${label}</a>`).join('　')}</p>`
  const pad=n=>String(n).padStart(2,'0')
  const at=t=>pad(Math.floor(t/60))+':'+pad(t%60)
  const morning=t=>at(515+t)
  const span=(a,b)=>`${morning(a)}–${morning(b)}`
  const amounts=n=>Math.floor(n/100)+'.'+pad(n%100)
  const rate=(cents,n)=>n?amounts(Math.floor((2*cents+n)/(2*n))):'—'
  const row=(k,v)=>`<div><dt>${k}</dt><dd>${v}</dd></div>`
  const split=(...items)=>`<dl class="um-lines">${items.join('')}</dl>`

  const plates={
    tries:['local-media/Anth-12/12-02.webp',2560,1440,'Anth-12 附图 12-02','两线从略低于 75% 的同一点分开。图框写三次中至少一次成功 97%，三次全成 39%。'],
    effort:['local-media/DS-17/p49.png',1671,2362,'DS-17 第 49 页，图 11','同一模型的六组编码任务曲线。实线看左轴单次通过率，虚线看右轴每次平均输出的千 Token 数。右下图最后一段实线向下、虚线向上。'],
    pairs:['local-figures/mm-t10.png',1740,557,'MiniMax 中文报告第 28 页，表 10','六种协调器与工作节点搭配。固定 M4 High 协调，工作节点用 M4 Medium 时每任务 12.87 元、均分 0.700，改用 DeepSeek-V4.1-Flash-1017 High 时为 3.63 元、0.688。']
  }
  function figure(k,text){
    const [url,w,h,name,alt]=plates[k]
    return `<figure class="um-plate um-${k}"><div class="um-paper"><img width="${w}" height="${h}" src="${url}" loading="lazy" alt="${alt}"></div>
      <figcaption>${name}。${text}</figcaption></figure>`
  }
  // Only complete open intervals can host a phone call.
  const plans={
    a:{name:'甲',brief:6,draft:2,check:19,odds:25,watch:'all'},
    b:{name:'乙',brief:4,draft:12,check:8,odds:10,watch:'free'}
  }
  const duty={all:'全程在场',free:'全程可离开',middle:'第 5 分钟后确认 2 分钟'}
  const calls={none:'不安排回访',first:'先回访，再交代',gap:'先找起草空档'}
  const base=k=>({k,watch:plans[k].watch,call:'none',check:plans[k].check,due:25,redo:false})
  function schedule(p){
    const option=plans[p.k],{brief,draft,odds}=option
    const begin=p.call==='first'?8:0
    const run=begin+brief,review=run+draft,checked=review+p.check
    const ready=checked+(p.redo?20:0)
    const held=p.watch==='all'?draft:p.watch==='middle'?2:0
    const openings=p.watch==='all'?[]:p.watch==='middle'?[[run,run+5],[run+7,review]]:[[run,review]]
    const slot=openings.find(([lo,hi])=>hi-lo>=8)
    const startCall=p.call==='none'?null:begin?0:slot?slot[0]:ready
    const endCall=startCall===null?0:startCall+8
    const total=Math.max(ready,endCall)
    const usual=review+p.check+(p.call==='gap'&&!slot?8:0)
    const occupied=brief+held+p.check
    const watchFrom=run+(p.watch==='middle'?5:0)
    return {option,begin,run,review,checked,ready,watchFrom,held,openings,startCall,endCall,total,usual,
      work:occupied+(p.redo?20:0),expected:occupied+odds/5}
  }
  function strip(p,s){
    const horizon=s.total>60?70:60
    const band=(start,len,style)=>`<i class="um-${style}" style="left:${start/horizon*100}%;width:${len/horizon*100}%"></i>`
    const {begin,run,review,checked,watchFrom,held,startCall,option}=s
    const track=(name,bars)=>`<div class="um-lane"><span>${name}</span><div>${bars}</div></div>`
    return `<figure class="um-gantt">
      <div aria-hidden="true">
        <div class="um-scale"><span>08:35</span><span>${morning(horizon/2)}</span><span>${morning(horizon)}</span></div>
        <div class="um-tape">
          ${track('你',band(begin,option.brief,'person')+(held?band(watchFrom,held,'wait'):'')+band(review,p.check,'person')+(p.redo?band(checked,20,'fix'):''))}
          ${track('助手',band(run,option.draft,'model'))}
          ${startCall===null?'':track('回访',band(startCall,8,'phone'))}
          <div class="um-guide"><i style="left:${p.due/horizon*100}%"></i></div>
        </div>
      </div>
      <figcaption>横轴从 08:35 到 ${morning(horizon)}，竖虚线是 ${morning(p.due)} 的会议。你的实线是交代与核验${held?'，细框加底部虚线是盯等':''}${p.redo?'，空框是返工':''}。双线是起草${startCall===null?'':'，点线另记你接电话的时段'}。</figcaption>
    </figure>`
  }
  function calendar(p,s,number){
    const {option,work,expected,ready,total,startCall,endCall}=s
    const tagLine=ready>p.due?`稿子晚了 ${ready-p.due} 分钟。`:ready===p.due?'稿子踩点交。':`稿子提前 ${p.due-ready} 分钟。`
    const conflict=endCall>p.due?`回访要到 ${morning(endCall)} 才结束。`:''
    const missed=total>p.due
    const verdict=missed?`会前做不完，还差 ${total-p.due} 分钟。`:
      total===p.due?'正好排到开会。':`开会前还剩 ${p.due-total} 分钟。`
    const readTime=s.held?`${span(s.watchFrom,s.watchFrom+s.held)}，占 ${s.held} 分钟`:'能离开，占 0 分钟'
    const free=s.openings.map(([lo,hi])=>`${span(lo,hi)}（${hi-lo} 分钟）`).join('、')
    const gaps=s.openings.map(([lo,hi])=>hi-lo)
    const space=free?`空档为 ${free}。`+(gaps.length>1?`合计 ${gaps.reduce((a,b)=>a+b,0)} 分钟，最长连续 ${Math.max(...gaps)} 分钟。`:''):'起草时没有空档。'
    const phone=startCall===null?'':`<p>${p.call==='first'?'先打完电话，交代也就推迟八分钟。':space+(startCall===s.ready?'放不下连续八分钟，电话排在稿子核完以后。':'电话完整落在起草里。')}回访另占你 8 分钟，今天两件事共占你 ${work+8} 分钟。</p>`
    const head=`第 ${number} 次 · ${option.name}　${verdict}`
    const summary=`${morning(p.due)} 开会，${duty[p.watch]}，核验 ${p.check} 分钟，${p.redo?'返工 20 分钟':'没有返工'}，${calls[p.call]}。`
    const memo=`${summary}稿子 ${morning(ready)} 通过，这一份占你 ${work} 分钟${startCall===null?'':`。回访 ${span(startCall,endCall)}`}。`
    return {head,memo,html:result('shift',head,`
      <p>${memo}${tagLine}${conflict}</p>
      ${strip(p,s)}
      ${split(row('交代',span(s.begin,s.run)),row('起草',span(s.run,s.review)),row('人在等',readTime),
        row('核验',span(s.review,s.checked)),row('返工',p.redo?span(s.checked,ready):'这份不需要'))}
      ${phone}
      <p><b>同类复盘平均占人 ${expected} 分钟</b>，比人工 45 分钟少 ${45-expected} 分钟。按交代、盯等、核验和返工来算，${option.brief} + ${s.held} + ${p.check} + ${option.odds}% × 20 = ${expected}。回访单算。</p>
      <p>按这张班表${startCall===null?'交稿':'把两件事都做完'}，常规到 ${morning(s.usual)}，返工一回到 ${morning(s.usual+20)}。${p.due<s.usual?'两种情况都会迟。':p.due<s.usual+20?'按假设，只有不返工的 '+(100-option.odds)+'% 能按时。':'这两种情况都赶得上。'}</p>`)}
  }
  function opening(){
    return `<section id="experiment">
      <h2>${title}</h2>
      <p class="ft-intro">周四早上，会上要用一页新品试用复盘。你交代口径，助手起稿，最后由你核验。九点整核完也算。先排一份不用返工的，你让谁开工？</p>
      <div class="um-desk">
        <div class="um-heading">
          <svg viewBox="0 0 92 92" class="um-face" aria-hidden="true">
            <circle cx="46" cy="46" r="42" fill="none" stroke="currentColor" stroke-width="1.5"/>
            <path d="M27 78.9 A38 38 0 0 1 46 8" fill="none" stroke="currentColor" stroke-width="5"/>
            ${Array.from({length:12},(_,i)=>`<path d="M46 14v4" transform="rotate(${i*30} 46 46)" stroke="currentColor" stroke-width="1.6"/>`).join('')}
            <path d="M46 46V25" transform="rotate(257.5 46 46)" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>
            <path d="M46 46V15" transform="rotate(210 46 46)" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            <circle cx="46" cy="46" r="3.4" fill="currentColor"/>
          </svg>
          <div><span>第一场会 · 08:35 开始准备</span><b>到 09:00 还有 25 分钟</b></div>
        </div>
        <div class="um-slip">
          <div><b>甲</b><span>交代 6 分钟，起草 2 分钟，核验 19 分钟<small>起草时要在场。每四份约一份要返工。</small></span>${tag('start-a','先排甲')}</div>
          <div><b>乙</b><span>交代 4 分钟，起草 12 分钟，核验 8 分钟<small>起草时能离开。每十份约一份要返工。</small></span>${tag('start-b','先排乙')}</div>
        </div>
        <p class="ft-note">需要返工时，再占你 20 分钟，手工做完一份要 45 分钟。复盘、账单和绣坊都是假设，操作只在本页推演。</p>
        <div data-um-options hidden>
          <h3>把这班重排一遍</h3>
          <p>客户还想和你通话八分钟，不能拆开。核验接到稿就开始，返工紧跟核验。起草时塞不下整通电话，就放在报告通过后。若要回访，两件事都得赶在会前做完。</p>
          <div class="um-fields">
            ${field('kind','复盘助手',[['a','甲 · 起草 2 分钟'],['b','乙 · 起草 12 分钟']])}
            ${field('watch','起草时需要你吗',Object.entries(duty))}
            ${field('check','这次核验用时',Array.from({length:20},(_,i)=>[i+1,(i+1)+' 分钟']),19)}
            ${field('call','八分钟回访怎样排',Object.entries(calls))}
          </div>
          <label class="um-check"><input id="um-redo" type="checkbox">这份需要返工 20 分钟</label>
          <label class="um-ruler"><span>改到 <b data-um-hour>09:00</b> 开会</span><input type="range" id="um-due" min="5" max="60" step="1" value="25" aria-label="从准备到开会的分钟数"></label>
          <div class="um-range"><span>08:40</span><span>每格 1 分钟</span><span>09:35</span></div>
          <p class="ft-note">切换助手会恢复该版的默认盯等和核验用时。中途确认只适用于乙。修改的是下一次排班，之前的留底不变。</p>
          ${act(primary('plan','按这张表再排'),tag('undo-shift','退回前一次'),reset('reset-shift','重置排班'))}
          <div class="um-note" data-um-pending role="status"></div>
        </div>
        ${area('shift')}
        <div data-um-retry hidden>${act(tag('alt-plan','换一版'),tag('edit-plan','回去改排班','ft-text'))}
          ${record('shift','翻看排过的班次')}
        </div>
      </div>
      <h3>能离开，还得问能离开多久</h3>
      <p>排过第一班，再试试多加一通八分钟的回访。让乙独立起草，再试中途回来确认两分钟。两次都在图上找找，哪里放得下整通电话？缩短核验又会改变哪一段？</p>
      <p>设计助手时，我会把「可以离开，预计何时回来验收」写在进度旁。若每隔几分钟就要确认一次，试用时得记录人被叫回来几次、每次停多久，还要问他原本想用空档做什么。上面的算例没计来回切换的损耗。</p>
      ${refs(['learn/1/2/sec-2-1','产品 §2.1 · 四笔人力时间'],['learn/1/4/sec-4-1','离开后如何接着做'],['source/MiniMax/attention','对照阅读、干预和切换的估算'])}
    </section>`
  }


  // Initial statement, in cents. The duplicate runs have already been accepted once.
  const lines=[
    ['again','012、013','08:53，改版后又通过',200,2,'both','cost','这两次改版都已收费。','同一委托已记过一次成品。'],
    ['bad','090–096','08:50，初稿都被退回',700,7,'skip','cost','七份初稿都已经计费。','第一次没有通过，后面两行才是重做。'],
    ['one','090','08:58，重做通过',200,1,'both','both','090 已经为第二次运行付费。','核一下 090 号第一次通过的时刻。'],
    ['six','091–096','09:00，重做通过',1200,6,'both','both','这一批的重做也已收费。','复核截止时刻，正点通过也算。'],
    ['late','097','09:04，第一次通过',200,1,'both','cost','迟到仍有实际开销。','开会时还没有这张通过记录。'],
    ['stop','098–100','08:57，098 放弃，另两单失败',600,3,'skip','cost','停下之前三单都已经产生费用。','三单都没有通过记录。']
  ]
  const baseBill=()=>Object.fromEntries(lines.map(([id,,,,,value])=>[id,value]))
  function audit(bill){
    let cost=8900,count=89
    const misses=[]
    for(const [id,n,what,fee,qty,,target,unpaid,wrong] of lines){
      const mark=bill[id]
      if(mark!=='skip')cost+=fee
      if(mark==='both')count+=qty
      if(mark!==target)misses.push([id,n,mark==='skip'?unpaid:wrong])
    }
    return {cost,count,misses}
  }
  function billRows(){
    return lines.map(([id,n,what,cost,qty,value])=>`<div class="um-item">
      <div><b>${n}</b>　<span>${what}</span><small>已收 ${cost/100} 元</small></div>
      ${field('post-'+id,`${n} 如何记`,[['skip','都不记'],['cost','只记费用'],['both','记费用和 '+qty+' 份']],value)}
    </div>`).join('')
  }
  const initialCount=b=>`你的乙账　${amounts(b.cost)} 元，${b.count} 份，约 ${rate(b.cost,b.count)} 元／份。`
  const bound=[[524,'08:44'],[525,'08:45'],[537,'08:57'],[538,'08:58'],[540,'09:00'],[544,'09:04']]
  const bids=[[799,'7.99 元'],[800,'8.00 元'],[801,'8.01 元']]
  const costLabels={
    estimate:'还没预约',booked:'已预留，尚未开跑',cancel:'开跑前已撤回',started:'已开跑，结果未回',ended:'运行中已停止',closed:'查完了，补到一份材料'
  }
  const newQuote=()=>({cut:540,bid:800,stage:'estimate'})
  function invoice(q){
    const n=89*Number(q.cut>=525)+Number(q.cut>=538)+6*Number(q.cut>=540)+Number(q.cut>=544)
    const paid=['started','ended','closed'].includes(q.stage)?q.bid:0
    const hold=q.stage==='booked'?q.bid:0
    const total=12000+paid
    const diff=total*60-8000*n
    const rank=!n?'乙没有按时件，算不出每份价格。':!diff?'两版每份同价。':diff>0?'甲每份更省。':'乙每份更省。'
    const extra={
      estimate:'旧账尚未加项。',booked:'预留占用额度，还没花出去。',cancel:'额度已释放，未发生补查费。',
      started:'已经扣款。即使现在停止，也退不回这笔钱。',ended:'停止后没有补查结果，开跑时的费用仍在。',
      closed:'补到材料时，离最晚的截止时刻也已经过去了。098 没有新增按时件。'
    }[q.stage]
    const order=`${at(q.cut)} 截止，098 补查报价 ${amounts(q.bid)} 元。${costLabels[q.stage]}。`
    const value=`预留 ${amounts(hold)} 元，另付 ${amounts(paid)} 元。乙累计 ${amounts(total)} 元，按时 ${n} 份。`
    const summary=`${order}${value}${rank}`
    const comparison=n?`甲 80.00 ÷ 60 ≈ 1.33 元／份，乙 ${amounts(total)} ÷ ${n} ≈ ${rate(total,n)} 元／份。`:'甲有 60 份，乙的分母为零。'
    const math=n?`费用先换算成分。乙 ${total} × 60 ${diff===0?'=':diff>0?'＞':'＜'} 甲 8000 × ${n}。`:'最早一批乙稿在 08:45 通过。'
    const counts=`${q.cut>=525?89:0} 份首批 + ${q.cut>=538?1:0} 份 090 + ${q.cut>=540?6:0} 份 091–096 + ${q.cut>=544?1:0} 份 097。`
    return {n,total,rank,summary,html:result('quote',rank,`<p>${order}${extra}</p><p>${value}${counts}</p><p>${comparison}${math}</p>`)}
  }
  function costs(){
    return `<section id="um-cost">
      <h2>再做一版，该多记几份？</h2>
      <p>另取一周，两版各收到 100 张独立委托。所有记录都来自同一场周会当天，09:05 回头核账。服务商按实际运行收费，咱们要比的是每拿到一份按时通过的成品，累计要花多少服务费。同号只领一份，正好 09:00 通过也算。</p>
      <p class="ft-note">这批账独立于上一节的排班。不按返工概率推算通过数。这里暂不折算人的工资。</p>
      <div class="um-desk">
        <div class="um-statement">
          <p><b>甲　已核平</b>　合计 80 元。60 张 08:40 已过，另外 40 张始终没过。</p>
          <p><b>乙　待核</b>　001–089 在 08:45 全部通过。先记 89 元和 89 份。</p>
        </div>
        <p>下面六行由旧表代填。它看到「通过」就同时记钱、记成品，其他行一概略过。试着先核一次旧表，再把错行改回来。</p>
        <div class="um-bill">${billRows()}</div>
        <p class="um-sum" data-um-sum role="status">${initialCount(audit(baseBill()))} 尚未核对。</p>
        ${act(primary('check-bill','核对这张账'),tag('undo-bill','撤销一行','ft-text','disabled'),reset('reset-bill','重置周账和试算'))}
        ${area('audit')}
        <div data-um-extra hidden>
          <h3>同一批委托，换一份试算单</h3>
          <p>现在可以换截止时刻，只重算哪些件能用。另有人想在 09:05 以后补查 098。先选报价，预约只留额度，开跑就一次扣完，不能退。各试一次开跑前撤回和开跑后停止。</p>
          <p class="ft-note">这是原账的副本。每一笔另加的费用都摊回这批委托。变更截止或报价后要另算，动过的单据保留在下面。价格显示到分，比较用未取整的数。</p>
          <div class="um-fields">${field('cut','试算截止时刻',bound,540)}${field('bid','098 补查报价',bids,800)}</div>
          ${act(primary('open-quote','试算一张新单'),tag('book','预约补查'),tag('charge','开跑并扣费'),tag('cancel','撤回预约'),tag('end','运行中停止'),tag('close-run','等到查完'))}
          ${area('quote')}
          ${act(tag('revise','重新核原账','ft-text'))}
        </div>
        ${record('money','翻看对账和试算记录')}
      </div>
      <p>知道预计有多少张委托，平均每张的服务费就能帮你估出一周的预算。每份按时成品的服务费更接近使用者的要求。要让团队比较两版，我还会单列没过的原因、占人的时间和最严重的一次错误。若有一页发给了错误的客户，就先停下外发、处理那一页。别拿另外九十九页节省的分钟来抵。</p>
      ${refs(['learn/1/2/sec-2-1','产品 §2.1 · 同一周的两种分母'],['learn/1/10/sec-10-4','从样本到试点决策'])}
    </section>`
  }


  const slips=[
    ['青稿',18,'报名流水还含重复提交。'],
    ['白稿',13,''],
    ['灰稿',15,'本周报名的账号里，还有以前就试用过的。']
  ]
  const newRead=early=>({early,seen:[],picked:null})
  const originals={
    forms:['报名流水',1,'18 行报名。同一个账号重复提交，多出来的行合计 3 行。'],
    prior:['往期对照',2,'本周报名的账号中，有 2 个过去已试用过。这两个账号本周都只交了一次。']
  }
  const used=r=>r.seen.reduce((sum,k)=>sum+originals[k][1],0)
  const now=r=>(r.early?536:538)+used(r)
  function examine(r){
    const selected=slips[r.picked]
    const stamp=at(now(r))
    const missed=now(r)>540
    const names=r.seen.map(k=>originals[k][0]).join('、')||'未查材料'
    const report=`${r.early?'08:56':'08:58'} 收稿，${names}，用去 ${used(r)} 分钟。${stamp} 选${selected[0]}的 ${selected[1]} 个账号。`
    let headline,reason
    if(r.seen.length<2){
      headline='这份还不能作为已核数字。'
      reason=!r.seen.length?'选稿时只有三个数字，还没看见登记记录。':
        r.seen[0]==='forms'?'已查到本周有多少个不同账号，还没核过哪些是老账号。':
          '知道有几个老账号了，本周报名行里有没有重复，还没查。'
      reason+=' 只凭这些材料还没法核实你选的数字。'
    }else{
      headline=r.picked!==1?'查齐了，选的数还要核。':missed?'挑中了，会上仍然用不了。':'九点可以用这一稿。'
      reason=(selected[2]||'两项都核到了。')+'18 行减去 3 条重复，再排除 2 个老账号，剩 13 个账号。三份里有一份对，另外两份都不能直接用。'
    }
    reason+=missed?` 此时已经晚了 ${now(r)-540} 分钟。`:
      now(r)===540?' 现在正好九点。':` 距开会还剩 ${540-now(r)} 分钟。`
    return {memo:report+headline,html:result('pick',headline,`<p>${report}</p><p>${reason}</p>`)}
  }
  function pick(){
    return `<section id="um-pick">
      <h2>三份里有一份对，你能及时挑出来吗？</h2>
      <p>同一份材料跑了三遍。会议只要一个数字，<strong>本周报名、以前从没参加过试用的不同账号数</strong>。三份都已送到。你能直接挑，也能先查两本登记。会上只用两本都核过、且数字正确的稿子。</p>
      <div class="um-desk">
        <p>九点开会，正点也算。两本登记得由你顺着查，选稿本身不计时。点一次查完一本，查过的原件会留在眼前。</p>
        <p class="um-sum" data-um-reading role="status">08:58 收稿　还剩 2 分钟。</p>
        ${act(...Object.entries(originals).map(([id,[label,m]])=>tag('read-'+id,`查${label} · ${m} 分钟`)))}
        ${area('facts','<p>还没翻过登记。</p>')}
        <div class="um-samples">${slips.map(([name,n],i)=>tag('choose-'+i,`<span>${name}</span><b>${n} 个</b>选这份`,'','aria-pressed="false"')).join('')}</div>
        ${area('picked')}
        ${act(tag('switch-arrival','把三份提前两分钟备好'),tag('undo-pick','退一步','ft-text','disabled'),reset('reset-pick','重置选稿'))}
        <p class="ft-note">这里可以退回重排。另试收稿时间会从没翻过登记时开始。以往选稿时见过什么，留在当次记录里。</p>
        ${record('pick','回看每次挑选')}
      </div>
      <h3>「有一份能用」是哪种成功？</h3>
      <p>Anthropic 用 <code>pass@k</code> 表示同一任务试 k 次，至少成功一次的概率。若想每次都成，看 <code>pass^k</code>。按正文的单次成功率 75%，再假设三次独立且同分布，可以算出两个答案。</p>
      ${split(row('至少一次','1 − 0.25³ = 63/64，约 98.4%。三次全错才落空。'),row('三次全成','0.75³ = 27/64，约 42.2%。一次失手就不满足。'))}
      ${figure('tries','图里标的是 97% 和 39%，两线的共同起点略低于 75%。原文正文算例取的是 75%，两套数要分开读。')}
      <p>给人三个备选，还要看他实际选中了哪张、花了多久。交给系统自动挑，也得把挑选算进验收。三次沿用同一张错名册，很可能一起错。拿同一周跑三遍，还测不出未来三个周四遇到节假日、权限过期或数据迟到会怎样。</p>
      <p>Google Cloud 的五步例子又是另一回事。同一份交付要连续做对五步。如果每到下一步，在前面全对的那批里仍有九成过关，五步全对就是 0.9⁵，约 59%。若最后一次核验能追回第一步的错误，五步全对和最终交对也会分开。试用时记两处，哪一步最先出错，哪一步应该拦下它。</p>
      ${refs(['source/Anth-12/s2-5','Anth-12 · 两个指标'],['source/Goog-04/s2-1','Goog-04 · 条件算例'],['learn/1/2/sec-2-2','产品 §2.2 · 有人挑与无人值守'])}
    </section>`
  }
  function depth(){
    return `<section id="um-depth">
      <h2>给「补查遗漏」定个价之前</h2>
      <p>假如上面的三稿都能在一秒内开始出字，负责核名册的人仍可能赶不上会。我会先把两档服务写成读者看得懂的约定。</p>
      <div class="um-offer">
        <p><b>快速查看</b>　只查已经关联的工单，列出缺记录的版本。没查到的地方留空，不写「没有问题」。</p>
        <p><b>补查遗漏</b>　多看未关联的反馈和旧版本。第一次先查一个版本，给你看已花的费用和还没查的范围。没有同类记录，暂不报全程用时。到会前约定时刻交已核部分，下一笔可能超出额度就先停下。</p>
      </div>
      <p>等有了一批相似委托，再把等待区间、超时件数和追加费用放在入口旁。固定开会时刻试一次，看届时能带进去什么。固定每单服务费再试一次，看同样的钱能买到多少份合格件。两轮都记录人的验收时间。</p>
      <h3>它会先说话，还是先把事情查完？</h3>
      <p>2026 年 3 月，OpenAI 在一组共 2,300 次的请求中比较缓存命中和未命中。输入 1,024 Token 时，命中后约快 7%，150,000 Token 以上约快 67%。两端测的是等到第一个 Token 的时间（TTFT）。原文没报告用户的主观感受，也不能据此推算一份复盘何时可用。</p>
      <details class="um-aside"><summary>语音里为了快一点，容易丢掉哪段交代？</summary>
        <p>当时的 Realtime 示例中，默认方式每次只删够用的旧消息。对话满了以后，旧开头可能反复移动，减少缓存复用。把 <code>retention_ratio</code> 设为 0.7，触发截断时会保留约七成，让新开头能多用几轮，也可能一次丢掉更多早先的约定。若最初交代过「先别发」，我会保留单独的发送限制，并让用户能看见、补回仍有效的要求。</p>
        <p>原例写 32k 窗口、4,096 输出、28,224 可用上下文。若 32k 按 32,768 算，相减应得 28,672，比原例写的可用上限高出 448；这 448 Token 扣在哪里，原件没说。</p>
      </details>
      ${refs(['source/OAI-08/s3-1','OAI-08 · 2,300 次请求延迟对比'],['source/OAI-08/s2-5','Realtime 批量截断（§7）'])}
      <h3>愿意等久一点，会多查对几件？</h3>
      <p>DeepSeek-V4.1-Flash 的 2026 年 9 月 17 日论文把推理力度写成 1 到 100 的整数。当时接口的 low、high、max 对应 50、75、100。把它当作一种投入意愿，仍要另外限定费用。</p>
      ${figure('effort','看右下角的 Terminal-Bench v2.1 与 mini-SWE。最后两个点之间，右轴的平均输出量增加，左轴的单次通过率下降。横轴是实验力度，最右两个点并非两个相邻的接口档位。')}
      <p>正文 §5.3.3 结合图 9 概括整体增益。换到附录 B.2，三套工具环境各跑两项编码基准，单次通过率会持平或回落。作者称六图的平均输出量都单调增加，但细看右下图，倒数第三点到倒数第二点的虚线也有下降。可以说投入总体增加，不能据此保证每一格都涨。</p>
      <p>同文第 36 页换了一个问题。作者从 ProgramBench 筛出 172 道题，试了多组时限。只看每次限八小时的一组，多 Agent 方案有 30.04% 的单次运行得分至少 0.95，单 Agent 为 20.39%。这是初步比较，两边取各自较强的配置。每题最多跑三次，每组计划 516 次。截止时间一样，花费未必一样。</p>
      ${refs(['source/DS-17/s2-5','DS-17 · 第 29–30 页与表 2'],['source/DS-17/s3-1','图 9–11 · 计分条件'])}
      <h3>钱花在读原件，还是合稿？</h3>
      <p>2025 年 6 月，Anthropic 在内部研究评测中让 Claude Opus 4 领队、Sonnet 4 分查，相对单个 Opus 4 的表现提高 90.2%。题量和基线绝对分没有公开。另据日常用量估计，单 Agent 约用普通聊天的 4 倍 Token，多 Agent 约 15 倍。一个比研究成绩，一个比聊天用量。把两数相除算不出复盘的回报。</p>
      <p>若只需按固定字段查三地工单，先把三次查询同时发起。若漏读了日志里一句「只在旧版复现」，我会先让更强的模型读原件。DeepSeek 的 Router 负责对外交互和跨任务分派，负责执行的 Worker 通常配最强模型。</p>
      <p>若三地读对了，合稿时却把「尚未核验」写成「已解决」，值得交换配置再测。MiniMax 的 Bunny 收到任务报告，核对目标、标准和产物，只有它能正式结束任务。这里要测的是谁守得住最后一句。</p>
      ${figure('pairs','固定 M4 High 协调，把工作节点从 M4 Medium 换为 DeepSeek-V4.1-Flash-1017 High，按报告价格每任务从 12.87 元到 3.63 元，基准均分从 0.700 到 0.688。')}
      <p>MiniMax Code 0.8.0 的比较覆盖 111 个任务。每组计划每题四轮，共 444 轮。剔除平台故障后，每组保留 434 至 442 轮，执行失败按零分算。六组搭配按 API 刊例价和 DeepSeek 高峰费率估算，不含套餐折扣。</p>
      <p>两组均分只是点估计，不能据此断定质量相同，也不能拿 0.688 当作 68.8% 的按时交付率。附录第 50–51 页还说明，表 10 首行的全 DeepSeek 组合未重跑 BrowseComp 交付提取评分；对调协调与执行模型的反向配对组也保留了原始运行结果。</p>
      <p>OpenAI 的 Agents API 指南还提醒，指令里提议一个子模型，主 Agent 仍可以改选。预算要靠每次实际记账和下一次开跑前的检查。若执行时连最高可能费用都不知道，就先别许下包价。</p>
      ${refs(['source/Anth-02/s3-1','Anth-02 · 两个参照'],['source/Goog-01/s2-4','Goog-01 · 并行的代价'],['source/DS-02/s2-2','DS-02 · 哪一层读细节'],['source/MiniMax/pair','MiniMax · 逐行比较'],['source/OAI-14/s2-3','OAI-14 · 子模型偏好'],['learn/1/2/sec-2-3','产品 §2.3 · 补查遗漏'])}
    </section>`
  }


  // Different craft, same product promise. Hours and trial records are invented.
  const shop=[
    {key:'sample',name:'三样',order:1,run:3,proof:2,n:3,cost:3900,passes:46,good:26},
    {key:'name',name:'对名',order:2,run:14,proof:3,n:1,cost:3600,passes:24,good:20}
  ]
  const ticket={
    start:'今天师傅能给你 5 分钟，14:00 上机。接单页该推荐哪款？',
    more:'还是 14:00 上机。能否向师傅再借一点时间，让另一款在同样规则下胜出？请试出最少要借几分钟。',
    rush:'上机时间临时改到 13:58。师傅要去备线，额外时间一分也借不到，仍只有 5 分钟。现在开哪款？'
  }
  const titles={start:'原排班',more:'借时间',rush:'提前上机'}
  const modes={orders:'按委托数',runs:'按通过的样张数',good:'按准时领到的份数'}
  const offers={sample:'三样',name:'对名',none:'都不接'}
  const shopBase=()=>({phase:'start',sample:'',name:'',by:'',add:'',offer:''})
  const hands=t=>t.order+t.proof*t.n
  const finish=t=>hands(t)+t.run
  const load=(d,t)=>Number(d[t.key])
  const latest=d=>d.phase==='rush'?18:20
  const available=d=>5+(d.phase==='more'?Number(d.add):0)
  const minute=x=>at(820+x)
  function inspectShop(d){
    if(!d.sample||!d.name||!d.by||!d.offer||(d.phase==='more'&&!d.add))
      return {empty:true,headline:'这班还没排完。',body:'请填齐两款的人工、计价口径和推荐。借时间时，也要写明借几分钟。'}
    const delay=latest(d),labor=available(d)
    const fits=t=>hands(t)<=labor&&finish(t)<=delay
    const can=shop.filter(fits)
    const [a,b]=shop
    const won=can.length===2?(a.cost*b.good<b.cost*a.good?a:b):can[0]
    const right=d.offer===(won?won.key:'none')
    const enough=d.phase!=='more'||labor>=hands(a)
    const minimal=d.phase!=='more'||labor===hands(a)
    const errors=[]
    for(const t of shop){
      if(load(d,t)===hands(t))continue
      const tip=load(d,t)===finish(t)?'等机器出样时，师傅可以去做别的。':
        t.n===3?'三张都要对照，收到委托时也要人在场。':'比对名字要用师傅，交代姓名也算。'
      errors.push(`${t.name}留了 ${load(d,t)} 分钟人工，和工序不符。${tip}`)
    }
    if(d.by!=='good'){
      errors.push(d.by==='orders'?'每款都接了 30 单，有人没能按时领到。':'一个人可以有几张过关的小样，也可能过了时间才来领。')
    }
    const badBasis=errors.length>0
    if(!enough)errors.push(`这次共排了 ${labor} 分钟人工。照这个安排，三张都核完会超出师傅的工时，改不了推荐。`)
    else if(!minimal)errors.push(`这次给了 ${labor} 分钟人工。少借一分钟，三样仍能全部核完。`)
    if(!right){
      const t=shop.find(t=>t.key===d.offer)
      if(!t)errors.push('至少有一款同时赶得上机器，也没超出师傅的可用时间。')
      else if(!fits(t)){
        if(hands(t)>labor)errors.push('选了'+t.name+'，师傅的时间不够。')
        if(finish(t)>delay)errors.push('选了'+t.name+'，核完就过了上机时刻。')
      }else errors.push('两款都能做。再看上周付出的钱，分别换来几份按时交到手的纸样。')
    }
    const memo=`${titles[d.phase]}，${minute(delay)} 上机，${labor} 分钟人工。填了三样 ${d.sample} 分钟、对名 ${d.name} 分钟，${modes[d.by]}，推荐「${offers[d.offer]}」。`
    if(errors.length){
      const headline=right?(!minimal?(badBasis?'这组条件下推荐成立，借时和依据都要再核。':'这组条件下推荐成立，借时还要改。'):'推荐可以留，依据再核。'):
        badBasis?'推荐和依据都要再核。':!minimal?'排班和推荐仍有出入。':'工时与口径可以留，再看推荐。'
      return {memo,headline,body:errors.join('')}
    }
    const prices=shop.map(t=>`${t.name} ${t.cost/100} ÷ ${t.good} = ${rate(t.cost,t.good)} 元`).join('，')
    const times=shop.map(t=>`${t.name}占人 ${hands(t)} 分钟，${minute(finish(t))} 核完`).join('。')+'。'
    return {ok:true,memo,headline:{start:'先开「对名」。',more:'多借两分钟，换「三样」。',rush:'两款都先关掉。'}[d.phase],
      body:times+({start:'两款都赶得上机器，只有对名排得下师傅。',more:`两款都够用。按上周每份准时领到的纸样算，${prices}。`,rush:'三样缺师傅，对名晚一分钟。机器空着和师傅空着要分开问。'}[d.phase])}
  }
  function workshop(){
    const opts=[['','请选择'],...Array.from({length:20},(_,i)=>[i+1,i+1+' 分钟'])]
    return `<section id="um-loom">
      <h2>给绣坊留一张接单表</h2>
      <p class="ft-intro">周末市集，绣坊给书包绣名字。每个客人只领一张合格纸样。现在是 13:40，师傅亲自接单、验样，中间机器自己出样。验完才算交到客人手上，交到手就能上机。</p>
      <p>今天材料齐，两款按流程都能做出合格样。先看师傅有多少时间，再看纸样能否在开机前交付，正点也算。若两款都满足，推荐上周每份准时交付的服务费更低的那款。都做不到就关掉接单。以下均为模拟。</p>
      <div class="um-desk">
        <div class="um-cloth">
          ${shop.map(t=>`<div><div class="um-pattern" aria-hidden="true">${'<i>青</i>'.repeat(t.n)}</div>
            <b>${t.name}</b>
            <p>接单 ${t.order} 分钟，机器用 ${t.run} 分钟${t.n===3?'一起出三张。每张核 2 分钟，三张都核完才能让客人选一张。':'出一张。照登记簿核这张要 3 分钟。'}</p>
            <p class="um-small">上周接了 30 单，服务费共 ${t.cost/100} 元。${t.passes} 张小样通过，${t.good} 人准时领到。</p></div>`).join('')}
        </div>
        <p class="um-brief" data-um-task tabindex="-1">${ticket.start}</p>
        <div class="um-fields">
          ${field('sample','三样要师傅在场多久',opts)}
          ${field('name','对名要师傅在场多久',opts)}
          ${field('by','两款都能做时，费用怎样摊',[['','请选择'],...Object.entries(modes)])}
          <div data-um-more hidden>${field('add','另外借多少人工',[['','请选择'],...[0,1,2,3,4,5].map(n=>[n,n+' 分钟'])])}</div>
          ${field('offer','推荐哪款',[['','请选择'],...Object.entries(offers)])}
        </div>
        ${act(primary('test','试接这一单'),tag('next','换排班试试','ft-primary','hidden'),tag('edit-shop','返回重填','ft-text','hidden'))}
        ${area('shop')}
        <div data-um-takeaway hidden>
          <h3>交给接班人的话</h3>
          <p>从 13:40 开始，三样要留给师傅 7 分钟、给客人留 10 分钟。对名分别要留 5 和 19 分钟。先看两项时间都够不够。都够，才拿上周的账选三样。重新报价或按时率变了，就重算，别把上周的均价许给下一位客人。</p>
          <p>换成你的产品，把下面的空格换成现场的数字，交给没参与设计的人试排一次。</p>
          <blockquote>交一份，算到＿＿验收完。人要在场＿＿分钟，最长可连续离开＿＿分钟。开会在＿＿点，常规交稿在＿＿点，返工后在＿＿点。上周花费＿＿元，按时通过的独立委托有＿＿张。碰到＿＿，即使省钱也先停。</blockquote>
        </div>
        ${act(tag('undo-shop','退回一步','ft-text','disabled'),reset('reset-shop','重排绣坊'))}
        ${record('shop','回看接单意见')}
      </div>
      ${refs(['learn/1/2/experiment','再排一场会'],['learn/1/2/um-cost','回去核服务费'],['learn/1/3/sec-3-3','下一章 · 先让用户确认什么'])}
    </section>`
  }


  function mount(host){
    const one=sel=>host.querySelector(sel)
    const button=id=>one(`[data-um="${id}"]`)
    const input=id=>one('#um-'+id)
    const out=id=>one(`[data-um-out="${id}"]`)
    const section=k=>one(`[data-um-${k}]`)
    const put=(id,html)=>{out(id).innerHTML=html}
    const show=(el,on)=>{el.hidden=!on}
    const handle=(id,fn)=>button(id).addEventListener('click',fn)
    const focus=el=>{
      if(el.ownerDocument.activeElement!==el)el.focus({preventScroll:true})
      el.scrollIntoView({block:'center',behavior:'instant',inline:'nearest'})
    }
    const look=k=>focus(out(k).querySelector('strong[tabindex]'))
    const log=(k,text)=>{
      const box=out(k+'Log')
      if(!box.childElementCount)box.textContent=''
      const p=host.ownerDocument.createElement('p')
      p.textContent=text
      box.prepend(p)
    }
    const clearLog=k=>{
      put(k+'Log','还没有记录。')
      one(`[data-um-book="${k}"]`).open=false
    }
    const listen=(ids,fn)=>ids.forEach(id=>input(id).addEventListener('change',fn))
    const history=[]
    let shiftNo=0
    const readPlan=()=>({k:input('kind').value,watch:input('watch').value,check:+input('check').value,
      call:input('call').value,redo:input('redo').checked,due:+input('due').value})
    function syncClock(){
      const n=+input('due').value
      section('hour').textContent=`${morning(n)}（${n} 分钟后）`
      input('due').setAttribute('aria-valuetext',`${n} 分钟后，${morning(n)}`)
    }
    function editGuard(){
      input('watch').querySelector('[value="middle"]').disabled=input('kind').value==='a'
    }
    function showPlan(entry){
      show(section('options'),true)
      show(section('retry'),true)
      show(button('alt-plan'),true)
      show(button('edit-plan'),true)
      const {p,card}=entry
      for(const key of ['watch','call','check','due'])input(key).value=p[key]
      input('kind').value=p.k
      editGuard()
      input('redo').checked=p.redo
      syncClock()
      button('alt-plan').textContent=`改排${p.k==='a'?'乙':'甲'}，用该版默认时长`
      button('undo-shift').disabled=history.length<2
      section('pending').textContent=''
      put('shift',card.html)
      look('shift')
    }
    function runPlan(p){
      const s=schedule(p)
      const card=calendar(p,s,++shiftNo)
      const item={p,card,s,number:shiftNo}
      const prior=history.at(-1)
      if(prior){
        const pair=(a,b)=>a===b?'两次都是 '+a:a+' → '+b
        card.html+=`<p class="um-diff">对照第 ${prior.number} 次与这次，稿子核完 ${pair(morning(prior.s.ready),morning(s.ready))}，全部排完 ${pair(morning(prior.s.total),morning(s.total))}。复盘平均占人 ${pair(prior.s.expected,s.expected)} 分钟。</p>`
      }
      history.push(item)
      log('shift',card.head+card.memo+`复盘平均占人 ${s.expected} 分钟，全部排完 ${morning(s.total)}。`)
      showPlan(item)
    }
    for(const k of ['a','b'])handle('start-'+k,()=>{
      for(const id of ['a','b'])button('start-'+id).textContent=`按开场排${plans[id].name}`
      runPlan(base(k))
    })
    const pending=()=>{
      const p=readPlan(),old=history.at(-1).p
      const changed=Object.keys(old).some(k=>old[k]!==p[k])
      section('pending').textContent=changed?'待排的是'+plans[p.k].name+'。原班次留在记录里。':''
      put('shift',changed?'':history.at(-1).card.html)
      show(button('alt-plan'),!changed)
      show(button('edit-plan'),!changed)
    }
    input('kind').addEventListener('change',()=>{
      const spec=plans[input('kind').value]
      input('watch').value=spec.watch
      input('check').value=spec.check
      editGuard()
      pending()
    })
    listen(['watch','call','check','redo'],pending)
    for(const ev of ['input','change'])input('due').addEventListener(ev,()=>{syncClock();pending()})
    handle('plan',()=>runPlan(readPlan()))
    handle('edit-plan',()=>focus(input('kind')))
    handle('alt-plan',()=>{
      const p=history.at(-1).p
      runPlan({...base(p.k==='a'?'b':'a'),call:p.call,due:p.due,redo:p.redo})
    })
    handle('undo-shift',()=>{
      if(history.length<2)return
      history.pop()
      showPlan(history.at(-1))
    })
    handle('reset-shift',()=>{
      history.length=0
      shiftNo=0
      put('shift','')
      clearLog('shift')
      section('pending').textContent=''
      show(section('options'),false)
      show(section('retry'),false)
      for(const k of ['a','b'])button('start-'+k).textContent='先排'+plans[k].name
      focus(button('start-a'))
    })

    let bill=baseBill(),quote=null
    const changes=[]
    const lineInput=id=>input('post-'+id)
    function displayBill(){
      for(const [id] of lines){
        const el=lineInput(id)
        if(el.value!==bill[id])el.value=bill[id]
      }
      button('undo-bill').disabled=!changes.length
      section('sum').textContent=initialCount(audit(bill))+' 尚未核对。'
      put('audit','')
    }
    function lockBill(lock){
      for(const [id] of lines)lineInput(id).disabled=lock
      button('check-bill').disabled=lock
      button('undo-bill').disabled=lock||!changes.length
      show(section('extra'),lock)
    }
    function quoteButtons(){
      const step=quote?.stage
      const locked=step==='booked'||step==='started'
      for(const id of ['cut','bid'])input(id).disabled=locked
      button('open-quote').disabled=locked
      for(const [id,stage] of [['book','estimate'],['charge','booked'],['cancel','booked'],['end','started'],['close-run','started']]){
        show(button(id),stage===step)
      }
      button('revise').disabled=locked
    }
    function clearQuote(){
      quote=null
      put('quote','')
      quoteButtons()
    }
    for(const [id] of lines)lineInput(id).addEventListener('change',()=>{
      const value=lineInput(id).value
      if(value===bill[id])return
      changes.push({id,previous:bill[id]})
      bill[id]=value
      displayBill()
    })
    handle('undo-bill',()=>{
      const prior=changes.pop()
      if(!prior)return
      bill[prior.id]=prior.previous
      displayBill()
      focus(lineInput(prior.id))
    })
    handle('check-bill',()=>{
      const b=audit(bill)
      const figures=initialCount(b)
      section('sum').textContent=figures
      if(b.misses.length){
        const [id,n,why]=b.misses[0]
        const head=`还有 ${b.misses.length} 行对不上。先看 ${n}。`
        put('audit',result('audit',head,`<p>${why} 其余行先别动，改完再核。</p>${tag('fix-line','回到 '+n,'ft-text')}`))
        handle('fix-line',()=>focus(lineInput(id)))
        log('money',figures+head+why)
      }else{
        const head='这张账核平了。'
        put('audit',result('audit',head,`<p>乙把 89 + 1 + 6 份按时交到了手，实际付了 89 + 2 + 7 + 2 + 12 + 2 + 6 = 120 元。</p>
          ${split(row('每张委托','甲 80 ÷ 100 = 0.80 元，乙 120 ÷ 100 = 1.20 元。甲低。'),
            row('每份按时成品','甲 80 ÷ 60 ≈ 1.33 元，乙 120 ÷ 96 = 1.25 元。乙低。'))}
          <p>同号改版付了钱，没多交一份。退回重做付两次，按时交到手才添一份。</p>`))
        log('money',figures+head+'甲每张委托更低，乙每份按时成品更低。')
        lockBill(true)
        clearQuote()
      }
      look('audit')
    })
    handle('revise',()=>{
      clearQuote()
      lockBill(false)
      displayBill()
      focus(lineInput('again'))
    })
    handle('reset-bill',()=>{
      bill=baseBill()
      changes.length=0
      clearQuote()
      input('cut').value='540'
      input('bid').value='800'
      lockBill(false)
      displayBill()
      clearLog('money')
      focus(lineInput('again'))
    })
    listen(['cut','bid'],clearQuote)
    function post(q){
      quote=q
      quoteButtons()
      const r=invoice(q)
      put('quote',r.html)
      log('money','试算。'+r.summary)
      look('quote')
    }
    handle('open-quote',()=>post({...newQuote(),cut:+input('cut').value,bid:+input('bid').value}))
    for(const [id,stage] of [['book','booked'],['charge','started'],['cancel','cancel'],['end','ended'],['close-run','closed']]){
      handle(id,()=>post({...quote,stage}))
    }
    quoteButtons()
    remaining({one,section,button,input,out,handle,listen,show,put,look,focus,log,clearLog})
  }


  function remaining({one,section,button,input,out,handle,listen,show,put,look,focus,log,clearLog}){
    let read=newRead(false)
    const backs=[]
    function updateRead(){
      const left=540-now(read)
      const when=read.early?'08:56':'08:58'
      section('reading').textContent=when+' 收稿，当前 '+at(now(read))+'。'+(left>0?'还剩 '+left+' 分钟。':left===0?'正好开会。':'已过会期 '+(-left)+' 分钟。')
      for(const k of Object.keys(originals))button('read-'+k).disabled=read.seen.includes(k)
      button('undo-pick').disabled=!backs.length
      button('switch-arrival').textContent=read.early?'换回 08:58 收稿':'把三份提前两分钟备好'
      const covered=read.seen.map(k=>row(originals[k][0],originals[k][2])).join('')
      put('facts',covered?split(covered):'<p>还没翻过登记。</p>')
      slips.forEach((_,i)=>button('choose-'+i).setAttribute('aria-pressed',String(read.picked===i)))
      put('picked',read.picked===null?'':examine(read).html)
    }
    function rememberRead(key){backs.push({key,read})}
    for(const k of Object.keys(originals))handle('read-'+k,()=>{
      rememberRead('read-'+k)
      read={...read,picked:null,seen:[...read.seen,k]}
      updateRead()
      const node=out('facts').querySelector('dl>div:last-child')
      node.tabIndex=-1
      focus(node)
    })
    for(let i=0;i<slips.length;i++)handle('choose-'+i,()=>{
      if(read.picked!==i)rememberRead('choose-'+i)
      read={...read,picked:i}
      const r=examine(read)
      log('pick',r.memo)
      updateRead()
      look('picked')
    })
    handle('switch-arrival',()=>{
      rememberRead('switch-arrival')
      read=newRead(!read.early)
      updateRead()
      focus(button('read-forms'))
    })
    handle('undo-pick',()=>{
      const old=backs.pop()
      if(!old)return
      read=old.read
      updateRead()
      focus(button(old.key))
    })
    handle('reset-pick',()=>{
      read=newRead(false)
      backs.length=0
      clearLog('pick')
      updateRead()
      focus(button('read-forms'))
    })

    let d=shopBase()
    const shopBack=[]
    const shopKeys=['sample','name','by','add','offer']
    function refreshShop(){
      const locked=!!d.response?.ok
      for(const k of shopKeys){
        const el=input(k)
        if(el.value!==d[k])el.value=d[k]
        el.disabled=locked
      }
      section('task').textContent=ticket[d.phase]
      show(section('more'),d.phase==='more')
      show(button('test'),!locked)
      show(button('next'),locked&&d.phase!=='rush')
      show(button('edit-shop'),locked)
      button('next').textContent=d.phase==='start'?'试借师傅的时间':'换到提前上机的班次'
      show(section('takeaway'),locked&&d.phase==='rush')
      button('undo-shop').disabled=!shopBack.length
      put('shop',d.response?result('shop',d.response.headline,`<p>${d.response.body}</p>`):'')
    }
    listen(shopKeys,e=>{
      const el=e.currentTarget
      d={...d,[el.id.slice(3)]:el.value,response:null}
      put('shop','')
    })
    handle('test',()=>{
      const r=inspectShop(d)
      if(!r.empty){
        log('shop',r.memo+r.headline+r.body)
        shopBack.push(d)
      }
      d={...d,response:r}
      refreshShop()
      look('shop')
    })
    handle('next',()=>{
      shopBack.push(d)
      d={...d,phase:d.phase==='start'?'more':'rush',add:'',offer:'',response:null}
      refreshShop()
      focus(section('task'))
    })
    handle('edit-shop',()=>{
      shopBack.push(d)
      d={...d,response:null}
      refreshShop()
      focus(input('sample'))
    })
    handle('undo-shop',()=>{
      const old=shopBack.pop()
      if(!old)return
      d=old
      refreshShop()
      if(d.response)look('shop')
      else focus(section('task'))
    })
    handle('reset-shop',()=>{
      d=shopBase()
      shopBack.length=0
      clearLog('shop')
      refreshShop()
      focus(section('task'))
    })

  }
  window.studyFeatures['1-2']={
    title,menu,mount,render:()=>opening()+costs()+pick()+depth()+workshop()
  }
})()

