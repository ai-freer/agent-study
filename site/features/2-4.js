;(()=>{
  'use strict'
  const menu=[['experiment','谁改了运单'],['relay-clock','四条秒轴'],['relay-roles','三种分工'],['relay-model','试撤一次复核'],['relay-replay','带到另一间机房'],['relay-rain','雨量年报']]
  const anchor=(path,t)=>`<a href="#${path}">${t}</a>`
  const src=(path,t)=>anchor('source/'+path,t)
  const chapter=(n,t)=>anchor('learn/2/4/sec-4-'+n,'工程 §4.'+n+' · '+t)
  const local=(id,t)=>anchor('learn/2/4/'+id,t)
  const refs=(...items)=>`<p class="ft-source">${items.join('　')}</p>`
  const fold=(key,label,body)=>`<details data-rl-fold="${key}"><summary>${label}</summary>${body}</details>`
  const btn=(key,label,cls='')=>`<button type="button" data-rl="${key}" class="${cls}">${label}</button>`
  const primary=(k,t)=>btn(k,t,'ft-primary')
  const row=(...parts)=>`<div class="ft-actions">${parts.join('')}</div>`
  const out=(k,html='')=>`<div data-rl-out="${k}">${html}</div>`
  const status=k=>`<div data-rl-out="${k}" class="rl-note" role="status" aria-atomic="true"></div>`
  const group=(k,title,opts,val)=>`<label class="rl-field"><span>${title}</span><select name="rl-${k}">${Object.entries(opts).map(([v,t])=>`<option value="${v}"${String(val)===v?' selected':''}>${t}</option>`).join('')}</select></label>`
  const head=(key,t)=>`<strong tabindex="-1" data-rl-heading="${key}">${t}</strong>`
  const foot=(k,t)=>`<div class="rl-controls">${btn(k+'-undo','退回一步','ft-text')}${btn(k+'-reset',t,'ft-reset')}</div>`
  const copy=x=>JSON.parse(JSON.stringify(x))
  const tail=x=>x[x.length-1]

  // One plan feeds both the handover and the clock. A rerun preserves the previous receipt.
  const names=['前台','仓库','影厅','承运']
  const durations=[15,30,50,65]
  const routes={slip:'四路同开，沿交班单查 L6',after:'等仓库回号，再查这张运单',all:'四路同开，按 P18 取全部运单',line:'四组接力，依次交给下一组'}
  const choices={in:'预计能赶上',late:'预计赶不上',open:'还不能定'}
  const initial=()=>({route:'slip',wait:[false,false,false,false],merge:'25',extra:false,answer:'',past:null})
  function timing(s){
    const work=[]
    for(let i=0;i<4;i++){
      const parent=s.route==='line'&&i?i-1:s.route==='after'&&i===3?1:-1
      const ready=parent<0?12:work[parent].end
      const start=ready+(s.wait[i]?45:0)
      work.push({parent,ready,start,end:start+durations[i]})
    }
    const join=Math.max(...work.map(w=>w.end))
    // Latest permissible finish, accounting for the delay to the start of each child.
    for(let i=3;i>=0;i--){
      const w=work[i],children=work.filter(x=>x.parent===i)
      w.room=Math.min(join,...children.map(c=>c.ready+c.room))-w.end
    }
    const merged=join+Number(s.merge),checked=merged+20
    const end=checked+(s.extra?45:0)
    const latest=work[1].end>work[3].end?1:3
    const old=s.route==='slip'
    const complete=!old||s.extra
    return {work,join,merged,checked,end,old,latest,complete,correct:complete?'late':'open'}
  }
  function manifest(s){
    const plan=timing(s)
    const ended=plan.work.map(w=>w.end)
    const route=plan.old?'L6':s.route==='all'?'L6、L9':'L9'
    const eta=plan.old?'18:40':s.route==='all'?'18:40、19:20':'19:20'
    const stamp=(name,time,mark,body)=>`<div class="rl-stamp"><div><b>${name}</b><span>第 ${time} 秒</span></div><strong>${mark}</strong><span>${body}</span></div>`
    const short=s.extra?'补查　预计 19:20':plan.latest===1?'仓库　已换单':plan.old?'承运　预计 18:40':'承运　预计 19:20'
    return `<figure class="rl-folio">
      <div class="rl-memo"><b>交班簿 · P18</b><span>上一班留号 L6</span></div>
      <div class="rl-strip">
        ${stamp('前台',ended[0],'P18','灯泡补寄已批准')}
        ${stamp('仓库',ended[1],'L9','P18 改用这张单')}
        ${stamp('承运',ended[3],route,'预计 '+eta)}
      </div>
      <div class="rl-curtain">
        <svg viewBox="0 0 140 58" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <path d="M3 53h134M9 53V6h122v47M9 12h122M11 52l11-14h96l11 14M22 38V12m96 26V12M27 34h86V16H27zM9 13q1 14 12 19L10 51m120-38q-2 14-12 19l12 19M18 48h104M23 43h94"/>
          <circle cx="70" cy="25" r="5"/><path d="M70 20v10m-5-5h10"/>
        </svg>
        <div><b>北厅 · 第 ${ended[2]} 秒</b>今晚最迟 19:00 收件</div>
      </div>
      ${s.extra?`<div class="rl-add">补查 · 第 ${plan.end} 秒　L9 预计 19:20</div>`:''}
      <div class="rl-brief">交班栏仅留最后一句　<strong>${short}</strong></div>
      <figcaption>三张业务回件按岗位排。仓库和承运共写一栏，后到的摘要覆盖先到的，不抄单号。承运一次报两个时间时只摘末条。影厅另报截止时刻。秒数从派活开始算，钟点指今晚。</figcaption>
    </figure>`
  }
  function reason(s){
    if(!s.answer)return ''
    const r=timing(s)
    const proof=r.complete?'L9 预计 19:20，比北厅收件截止晚 20 分钟。'+(s.route==='all'?'同属 P18 的 L6 已被换掉，不能挑更早的那个时间。':s.extra?'第一次拿到的 18:40 仍属于 L6。':'承运组拿到仓库的回号后才开始查，查的是 L9。'):
      '仓库改用 L9，18:40 写在 L6 上。'+(r.latest===1?'「已换单」说对了仓库的动作，仍缺新单的到达时间。':'承运组最后回话，查的却还是交班簿上的旧号。')+'仅凭眼下三联，迟到和按时都有可能。'
    const title=s.answer===r.correct?'这句话有回件支持。':'你选了「'+choices[s.answer]+'」。再对一遍单号。'
    return `<div class="rl-reply">${head('reply',title)}<p>${proof}</p>
      <p>第 ${r.end} 秒。${r.complete?(s.answer===r.correct?'三联对上了，可以比较交付用时。':'材料已齐。先改正答复，再比较交付用时。'):'到这里只发现缺件，还不能把这个时间算成查清用了多久。'}</p></div>`
  }
  function lastCounter(s){
    if(!s.past)return ''
    const p=s.past
    return `<aside class="rl-archive"><b>上一次交班</b>　${routes[p.route]}${p.extra?'，已补查':''}。${p.wait.some(Boolean)?names.filter((_,i)=>p.wait[i]).join('、')+'各排队 45 秒。':'没有排队。'}归并 ${p.merge} 秒。第 ${p.end} 秒选「${choices[p.answer]}」，${p.answer===p.correct?'有据':'证据不支持'}。${p.complete?'查到 L9 预计 19:20。':'当时缺 L9 的时间。'}</aside>`
  }
  function commit(s){
    if(!s.answer)return
    const {end,complete,correct}=timing(s)
    s.past={route:s.route,extra:s.extra,wait:s.wait.slice(),merge:s.merge,answer:s.answer,end,complete,correct}
    s.answer=''
  }
  function changeDesk(s,k,v){
    if(k.startsWith('say-')){
      if(s.answer===k.slice(4))return
      commit(s)
      s.answer=k.slice(4)
      return
    }
    if(k==='repair'){
      if(!s.answer||s.extra||s.route!=='slip')return
      commit(s)
      s.extra=true
      return
    }
    commit(s)
    s.extra=false
    if(k.startsWith('wait-'))s.wait[Number(k.slice(5))]=!s.wait[Number(k.slice(5))]
    else if(k==='late-bin')s.wait[1]=!s.wait[1]
    else if(k==='route'||k==='clock-route')s.route=v
    else if(k==='merge')s.merge=v
  }
  function answerBar(key){
    return `<div class="rl-decide"><b>按目前的回件，灯泡赶得上吗？</b>
      ${row(...Object.entries(choices).map(([k,t])=>btn(key+'say-'+k,t)))}
      ${out(key+'answer')}${row(btn(key+'repair','用新单号补查并复核 · 45 秒'))}
      ${status(key+'desk-note')}${out(key+'reference')}${foot(key+'desk','重排这笔补寄')}</div>`
  }
  function first(){
    return `<section id="experiment">
      <h2>影厅等一只灯泡，谁来报到达时间？</h2>
      <p class="ft-intro">放映机坏了。售后助手换了新模型，四组同时查补寄单 P18，接手人只扫了一眼交班栏。你会怎样答复北厅？</p>
      <div class="rl-panel" data-rl-part="desk">
        ${out('paper',manifest(initial()))}
        ${answerBar('')}
        ${group('route','换一种分工再答',routes,'slip')}
        ${row(btn('late-bin','让仓库多排 45 秒'))}
        ${status('adjust')}
      </div>
      <p class="ft-note">虚构的售后演练。每次改分工或排队都从同一份原始资料重演，补查只算在那一次。下节的四条秒轴与这里是同一笔。退回只改演练记录，全程没有实际查件或发信。</p>
      <h3>换个模型能补上交班栏漏掉的东西吗？</h3>
      <p>要让接手人独立作答，我会把交班栏改成三个可以找回原件的字段。哪一笔补寄，仓库最后认哪张单，承运时间落在哪张单上。预计送到和已经送到还要分开。把同一段摘要交给再多的人复核，也不会凭空多出一张回单。</p>
      <p>遇到一张不断改口的工单，让一个主循环保管时间线。已知输入的几次查询仍可由程序同时发出。只有当后一步真要用到前一步的结果，才把两步接起来。下面让它们跑在同一把尺上。</p>
      ${refs(chapter(1,'一个判断者还是多个'),src('Anth-22/s2-2','按部门分工的代价'),src('Goog-01/s2-4','并行和动态分派'))}
    </section>`
  }

  const per=(v,cap)=>(v/cap*100).toFixed(5)+'%'
  function lanes(s){
    const r=timing(s),cap=Math.max(160,r.end)
    const span=(a,b,kind)=>b<=a?'':`<i class="rl-${kind}" style="left:${per(a,cap)};width:${per(b-a,cap)}"></i>`
    const track=marks=>`<div class="rl-track" aria-hidden="true">${marks}<i class="rl-ref" style="left:${per(160,cap)}"></i></div>`
    const bars=r.work.map((w,i)=>{
      const more=(w.parent>=0?'等'+names[w.parent]+'到 '+w.ready+' 秒。':'')+(s.wait[i]?'排队 45 秒。':'')
      return `<div class="rl-trackrow" data-rl-lane="${i}">
        <div><b>${names[i]}　${w.start}–${w.end} 秒</b> <span>${w.room?'余量 '+w.room+' 秒':'关键路径'}</span></div>
        ${track(span(12,w.ready,'upstream')+span(w.ready,w.start,'queue')+span(w.start,w.end,'work'))}
        <small>${more}工作 ${durations[i]} 秒。${w.parent>=0?'从上游交出后算起。':''}</small>
      </div>`
    }).join('')
    const saved=160-r.end
    const text=saved===0?'与单人持平':'比单人'+`${saved>0?'快':'慢'} ${Math.abs(saved)} 秒`
    const winning=r.work.flatMap((w,i)=>w.room?[]:[names[i]]).join('、')
    return `<figure class="rl-clock" data-rl-seconds="${r.end}" data-rl-complete="${r.complete}">
      <div class="rl-ticks"><span>0 秒</span><span>${cap} 秒</span></div>
      <b>一人依次核原件　160 秒</b>
      ${track(span(0,160,'base'))}
      <p class="rl-total">另开四组 · 分配 0–12 秒</p>
      ${track(span(0,12,'assign'))}
      ${bars}
      <div class="rl-trackrow"><b>归并 ${r.join}–${r.merged}，核查 ${r.merged}–${r.checked} 秒</b>
      ${track(span(r.join,r.merged,'merge')+span(r.merged,r.checked,'inspect')+span(r.checked,r.end,'queue'))}
      ${s.extra?`<small>第 ${r.checked}–${r.end} 秒，按 L9 补查并复核。</small>`:''}</div>
      <figcaption>各行都是从派活开始的同一把秒尺，竖线在 160 秒。实框是工作，点框是等上游，虚框是排队或补查。末行单框归并，双框核查。余量是该组还能多花几秒才会拖晚整单，下游用时不变。</figcaption>
      <div class="rl-equation">12 ＋ ${r.join-12} ＋ ${s.merge} ＋ 20${s.extra?' ＋ 45':''} ＝ ${r.end} 秒</div>
      <p><b>${winning}</b>决定什么时候开始归并。${!s.answer?'对照回件，这次能按交付计时吗？':!r.complete?'当前仍缺新单时间，不能报作交付速度。':s.answer===r.correct?'这次交付'+text+'。':'计时已停，答复还要更正。'}</p>
    </figure>`
  }
  function clockPage(){
    return `<section id="relay-clock">
      <h2>多等 45 秒，整单就晚 45 秒吗？</h2>
      <p>一人按顺序核原件，15、30、50、65 秒共 160 秒。分成四组，多花 12 秒派活，收齐后另花时间归并，再核查 20 秒。排队只发生在跨组交接，单人参照保持不变。</p>
      <div class="rl-panel" data-rl-part="desk">
        ${group('clock-route','承运组从哪里拿单号',routes,'slip')}
        <p class="rl-small">按 P18 查全是假设承运方能一次返回该笔名下所有运单。接力则严格按前台、仓库、影厅、承运的顺序，承运拿仓库的新号。每组工作时长都不变。</p>
        <fieldset class="rl-options"><legend>哪组开工前多排 45 秒？可多选</legend>
          ${row(...names.map((name,i)=>btn('wait-'+i,name)))}
        </fieldset>
        ${group('merge','归并用时',{'0':'0 秒','18':'18 秒','25':'25 秒','33':'33 秒','53':'53 秒','63':'63 秒','90':'90 秒'},'25')}
        ${status('elapsed')}
        ${out('clock',lanes(initial()))}
        ${out('serial')}${answerBar('clk-')}
      </div>
      <p class="ft-note">想只看等待的影响，先按 P18 取全。给前台和仓库各加一次，再撤下这两笔，改给承运一次。也可以把归并调到 0 秒，看四组接力还收不收交接费。</p>
      <h3>别把等人和等结果画成一条线</h3>
      <p>归并要等到最后一张必需的回件。某组多等一分钟，如果它原本早到两分钟，整单还能准时交。若下一组必须等它的结果，这点余量得连同下游一起算。只盯着最长的一根工作条，会把投递和等待漏掉。</p>
      <p>在这份 OpenAI Agents API 指南中，默认同时最多六名子代理，不含协调者。创建、等待这两类动作出现 <code>item.done</code>，仍要查子任务到底交出了什么。命令由谁执行要回看所属轮次。事件流可能缺消息正文，不能当作逐字稿。</p>
      <p>再看 DSH 的共享任务板。两人拿同一个旧版本号改任务，一次更新后另一次会遇到版本冲突。写入范围只是提示，不能替两个人锁住文件。改任务也不会把空闲成员叫醒。若要他接手，还得发明确的消息，再等可核对的回件。</p>
      ${refs(chapter(2,'四段分工的时间账'),src('OAI-14/s2','并发与完成记录'),src('DS-19/s2','共享任务板'),src('Anth-25/s2-4','什么时候须等齐'))}
    </section>`
  }
  function drawDesk(s,u){
    const r=timing(s)
    u.put('paper',manifest(s))
    u.put('clock',lanes(s))
    u.put('serial',`<div class="rl-arrivals"><b>P18 · 北厅最迟收至 19:00</b><br>仓单现为 L9。${!r.complete?'承运回的是 L6，预计 18:40。':s.route==='all'?'承运列了 L6 预计 18:40，L9 预计 19:20。':s.extra?'先收到 L6 的 18:40，再补得 L9 的 19:20。':'承运按 L9 回了 19:20。'}</div>`)
    const notice='本轮共用 '+r.end+' 秒。'
    const label='交班栏最后一笔来自'+(s.extra?'补查':names[r.latest])+'。'
    u.mark('late-bin',s.wait[1])
    u.button('late-bin').textContent=s.wait[1]?'撤下仓库的 45 秒排队':'让仓库多排 45 秒'
    names.forEach((n,i)=>u.mark('wait-'+i,s.wait[i]))
    for(const prefix of ['','clk-']){
      for(const key of Object.keys(choices))u.mark(prefix+'say-'+key,s.answer===key)
      u.put(prefix+'answer',reason(s))
      u.put(prefix+'reference',lastCounter(s))
      u.button(prefix+'repair').parentElement.hidden=!s.answer||!r.old||s.extra
      u.put(prefix+'desk-note',s.extra&&!s.answer?'补查完毕。新单 L9 预计 19:20，北厅最迟收至 19:00。请再判一次。':'')
    }
    const waiting=names.filter((_,i)=>s.wait[i])
    u.put('elapsed',notice+'第 '+r.join+' 秒等齐四组。'+(waiting.length?waiting.join('、')+'各排队 45 秒。':'本次无人排队。'))
    u.put('adjust',label+(s.answer?'仓单是 L9，承运回了'+(r.complete?(s.route==='all'?' L6、L9 两张单。':' L9。'):' L6。'):'')+notice)
  }

  function roles(){
    return `<section id="relay-roles">
      <h2>多开几个窗口，解决的是哪种等待？</h2>
      <h3>一份答复，散在很多地方的证据</h3>
      <p>Anthropic 举过一个研究任务，查标普 500 信息技术板块各家公司的董事。原文按公司分工。若由我来收件，我会请每组交回人名、任职时间和出处，主笔按公司名单排查重复与遗漏。这个任务可以靠更多人同时读，影厅那笔换单还要有人把两个编号接上。</p>
      <p>在团队内部研究评测上，Opus 4 主导、Sonnet 4 分工的系统比单个 Opus 4 高 90.2%，这是相对提升。另有一笔消耗比较，单 Agent 和多 Agent 通常分别用掉普通聊天约 4 倍、15 倍的 Token。不能把前一个数字读成准确率多了 90.2 个百分点，也不能把后一个当作相对单 Agent 的倍数。</p>
      <p>Anthropic 的 Applied AI 团队在企业项目里观察到另一种做法，把部分路由、规划和领域判断收回主循环。独立窗口要能交出主笔查得动的东西。若每次都得重述用户的例外条件，几个团队可以分别维护知识、工具和测试，把对外承诺交给一个人。</p>
      ${refs(src('Anth-02/s3-1','研究评测与用量'),src('Anth-22/s2-4','怎样试着合回去'),src('Anth-25/s2-3','分组未知的任务'))}
      <h3>同时涌来很多件委托</h3>
      <p>一件卡在仓库，其他件照走。DeepSeek 的 Super-agent 让常驻 Router 接新委托和跨任务消息，Worker 各做一件事。已经认出归属的后续消息可直达相应会话。</p>
      <p>试验把约 20 个工作请求混在约 300 条消息里，编码环节只模拟耗时。四种方案各跑 5 次。图里的时间从工作请求到结果消息，读缓存 Token 则合计一次实验的全部会话。</p>
      <figure class="rl-data">
        <div class="rl-data-key">从请求到回信　○ 中位数　◆ 第 95 百分位<br>统一横轴 0–30 分钟</div>
        ${[['双层，后续直达',12.4,15.7,2323],['双层，仍过路由',12.6,15.5,3177],['单会话，可自行委派',20.4,29.5,605],['单会话，优先委派',13.8,29,1082]].map(([name,p50,p95,n])=>`
          <div class="rl-datarow"><b>${name}</b><span>读缓存 ${n} 万 Token</span></div>
          <div class="rl-whisker" aria-hidden="true"><i style="left:${per(p50,30)};width:${per(p95-p50,30)}"></i></div>
          <small>○ ${p50} 分钟　◆ ${p95.toFixed(1)} 分钟</small>`).join('')}
        <figcaption>据 DS-02 §7.1 表重绘。两点间的线只连接同组读数。单会话的两组都提供了委派工具，区别在提示。</figcaption>
      </figure>
      <p>只比较前两行，省去一次路由没有让两种时间读数一起变小。把第一行和第三行放在一起，2323 ÷ 605 约为 3.84。这次花得更多的是读缓存 Token。至于用户等多久，得回到圆点和菱形去看。</p>
      ${fold('batch','每次请求更久，为什么每个决定却分得更少？',`<p>§7.2 单测 Router，Worker 用替身。触发量从每分钟约 1 条到约 40 条，平均每批从 1.0 条到 2.8 条，单次请求从 2.5 到 3.9 秒。原图另报每个决定分摊的推理时间从 6.4 到 1.6 秒。这是另一项统计，直接拿上面两个均数相除算不出该数，也不能拿它代替顾客等待时间。</p>`)}
      <h3>给同一道难题一段时间</h3>
      <p>DeepSeek 论文第 36 页图 10 用筛过的 172 道 ProgramBench 题比较单 Agent 和多 Agent。这份初步比较各取两边表现最好的可用配置，每题最多跑三次，每个配置计划 516 次。限时 8 小时，多 Agent 的 Almost@1 为 30.04%，单 Agent 为 20.39%。这里按单次作答得分至少 0.95 计，截止时只看已有成果。右图另测 FrontierSWE v2 的无 GPU 子集，最长期限 20 小时，指标为 Mean@5。它和上一张消息流试验回答的不是同一个问题。</p>
      <p>十二月的模型更新还展示了并行工具调用。按 DeepSWE v1.1 图读，1214 Low 和 1017 Max 的解题率都在 80% 左右，用时约 0.24 和 0.79 小时。模型版本和推理档位都换了，不能把差额全记在某一个开关头上。</p>
      ${refs(src('DS-02/s3-2','消息流与批处理原图'),src('DS-17/s2-6','论文第 36 页图 10'),src('DS-04/s2-2','模型更新的两幅图'))}
      <h3>该把更贵的模型放在哪个位置？</h3>
      <p>DeepSeek 的路由者主要管分派，原文建议优先给解题的 Worker 配强模型。MiniMax Code 的 Bunny 要核需求、查交付，还独占完结权。报告说委派场景约九成 Token 花在执行端，留住协调端、只换执行端就可能省下一大笔。</p>
      <p>按 MiniMax 表 10 的公开 API 价格，固定 M4 High 协调，执行者从 M4 Medium 换成 DeepSeek-V4.1-Flash-1017 High，每任务从 12.87 元到 3.63 元，均分从 0.700 到 0.688。再把协调者降到 M4 Medium，变成 2.97 元和 0.681。看得出差价，还不能承诺质量一样。</p>
      ${fold('quote','留意图 22 上最便宜的点和图外的一组反向搭配',`<p>图 22 共六点。M4 两档协调搭配 M3.1-Flash High 执行时，High 为 5.73 元、0.689，Medium 为 4.73 元、0.676。两边都用前述 DeepSeek，报 2.28 元、0.658。这一点保留原始分数，未做另外几组的 BrowseComp 交付提取重跑。</p>
        <p>第 27 页正文另报反向组合，DeepSeek 协调，M4 High 执行。超过 94% 的 Token 落在 M4 High 上，成本为原基准 1.08 倍，质量 0.654。附录第 50–51 页还说明反向组保留原始运行结果。互换岗位，不能按相同的分工估价。</p>
        <p>图 22 与表 10 的 111 题各计划四轮，每组 444 轮中保留 434–442 轮，执行失败算零，平台故障剔除。按报告当时的常规输入、缓存读取、输出价折算，DeepSeek 用高峰价，不计套餐折扣。图 21 固定执行者的 68 组行为评分是另一个样本。</p>`)}
      ${refs(src('DS-02/s2-2','Router 与 Worker'),src('MiniMax/s2-4','Bunny 的完结权'),src('MiniMax/s3-1','表 10 与评测口径'),anchor('learn/0/1/flow-cost','动手换搭档'))}
    </section>`
  }

  // Fictional replay, at a single 19:00 cutoff. Keep the raw predictions and
  // the external key separate. A human can review before delivery or at every read.
  const stock=[
    // job, current, minutes from 18:00, previous, previous minutes, dispatch flag, observed drafts
    ['P15','B2',18,'',0,false,'B2','B2'],
    ['P16','C3',60,'',0,false,'C3','C3'],
    ['P17','G7',73,'',0,false,'G7','G7'],
    ['P18','L9',80,'L6',40,true,'L6','L6'],
    ['P19','R4',24,'R1',71,true,'R1','R4'],
    ['P20','U8',69,'U5',32,false,'U8','U5']
  ].map(([job,id,t,old,early,flag,a,b])=>({job,id,t,old,early,flag,a,b}))
  const hours=n=>`${18+Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`
  const editions={a:'旧模型',b:'新模型'}
  const review={each:'每次读完都核',none:'不作当班复核',flag:'只核有标记的单',end:'每单答复前核一次'}
  const pairName=(m,k)=>editions[m]+' · '+review[k]
  const pair=(s,n)=>pairName(s['model'+n],s['plan'+n])
  const sourceModes={same:'照候选输出更新预期',mixed:'两份代码共用一条测试队列',fixed:'独立队列和封存的原单'}
  const startLab=()=>({model0:'a',plan0:'each',model1:'b',plan1:'none',why:'',previous:null,
    source:'same',start:'800',long:'2000',attempt:null,current:null,record:null})
  function run(s,n){
    const m=s['model'+n],k=s['plan'+n]
    const lines=stock.map(p=>{
      const checks=k==='each'?4:k==='end'||(k==='flag'&&p.flag)?1:0
      const draft=p[m],result=checks?p.id:draft
      return {...p,draft,checks,result,ok:result===p.id}
    })
    return {lines,cost:lines.reduce((v,p)=>v+p.checks,0),
      passed:lines.filter(p=>p.ok).length,errors:lines.filter(p=>!p.ok).map(p=>p.job)}
  }
  function compareLab(s){
    const a=run(s,0),b=run(s,1)
    const lost=b.errors.filter(x=>!a.errors.includes(x)),fixed=a.errors.filter(x=>!b.errors.includes(x))
    const result=b.cost>=a.cost?'cost':lost.length?'drop':'clean'
    return {a,b,lost,fixed,result}
  }
  const formats={clean:'复核更少，无新增错单',drop:'复核更少，有新增错单',cost:'复核次数没有减少'}
  const facts=(p,id)=>id+' · '+hours(id===p.id?p.t:p.early)
  function lineView(p){
    return `<span data-rl-grade="${p.ok?'ok':'miss'}"><b>${p.ok?'✓':'×'} ${p.result}</b> · 核 ${p.checks} 次</span>`
  }
  function evaluate(s){
    if(!s.why)return ''
    const {a,b,lost,fixed,result}=compareLab(s)
    const model=s.model0!==s.model1,policy=s.plan0!==s.plan1
    const explain=model&&policy?'模型和复核规则同时变了。要分清是谁起作用，先只换其中一项。':
      model?'两边复核相同。逐张比较送审前的初稿，还能看见被复核改掉的错单。':
      policy?'模型固定，只改复核规则。用同一批回件，逐张找新增错单。':'两边完全相同。这能校对重演结果，还没测到改动。'
    const score=(side,n,r)=>`<p><b>${side} · ${pair(s,n)}</b><br>普通单 ${r.lines.slice(0,3).filter(p=>p.ok).length}/3，换单 ${r.lines.slice(3).filter(p=>p.ok).length}/3。共核 ${r.cost} 次，交对 ${r.passed}/6。</p>`
    return `<div class="rl-reply">
      ${head('pair',s.why===result?'预判和逐单记录一致。':'你预判「'+formats[s.why]+'」。逐张看下方回件。')}
      ${score('甲',0,a)}${score('乙',1,b)}
      <div class="rl-change">乙相对甲　新增错单 ${lost.join('、')||'无'}　改对 ${fixed.join('、')||'无'}</div>
      <p>${explain}</p>
      <p class="rl-small">✓ 对上现单，× 留了旧单。展开任一行，看封存的依据和两份初稿。</p>
      ${a.lines.map((p,i)=>{
        const q=b.lines[i]
        const why=x=>x.draft===x.id?'初稿对单':x.ok?'当班改回 '+x.id:'交稿仍用旧单'
        return `<details data-rl-fold="${p.job}" data-rl-proof="${p.job}">
          <summary><span>${p.job}</span><span>甲 ${lineView(p)}</span><span>乙 ${lineView(q)}</span></summary>
          <div class="rl-proof">
          <b>原单　${p.old?'由 '+facts(p,p.old)+' 改为 ':''}${facts(p,p.id)}</b>
          <p>${p.flag?'接单时已标记换单。':p.old?'仓库改过号，但分派时没有换单标记。':'未换单，也没有标记。'}北厅最迟收至 19:00，按现单预计${p.t<=60?'赶得上':'赶不上'}。</p>
          <p>甲初稿 ${facts(p,p.draft)}。${why(p)}。<br>乙初稿 ${facts(q,q.draft)}。${why(q)}。</p>
          </div></details>`
      }).join('')}
      <p>${b.cost===a.cost?'两边复核次数相同':(b.cost<a.cost?'乙比甲少':'乙比甲多')+'核 '+Math.abs(a.cost-b.cost)+' 次'}。${b.errors.length?'乙还有答复指向旧件。先定位是哪一单，再检查该单有没有得到复核。':'这六单都能对上。要改真实流程，还要另测更多换单、缺件和分派漏标的情形。'}</p>
      ${row(btn('choose-again','只改一项再比','ft-text'),primary('take','带乙方案去复验'))}
    </div>`
  }
  function upgrade(){
    const pick=(n,label,m,k)=>`<fieldset class="rl-options"><legend>${label}</legend><div class="rl-pair">
      ${group('model'+n,'哪代模型',editions,m)}${group('plan'+n,'当班怎么核',review,k)}
    </div></fieldset>`
    return `<section id="relay-model">
      <h2>换了模型，能把四次复核都撤掉吗？</h2>
      <p>同一位接手人再走六单。每单读四份回件。前三单普通，后三单改过运单号。判断标准不变，交稿必须引用仓库当前的单号，才能据此报时间。</p>
      <p>先选两种安排，预测乙比甲怎样。<strong>新增错单</strong>指甲交对、乙却交错的那一单。就算另一单改对了，也不抵消。</p>
      <div class="rl-panel" data-rl-part="lab">
        ${pick(0,'甲 · 参照','a','each')}${pick(1,'乙 · 候选','b','none')}
        <p class="rl-small">逐次核每单共核四次，最后一次也核交稿。只核有标记的单时，每张带标记的单在答复前核一次。这里假设核到交稿就能纠正单号。运行后另用原单验收，验收只判对错，不改稿。</p>
        ${fold('source-slips','预判前翻看六张原单和两代初稿',`<p>核对桌上两栏。旧、新只指模型，甲、乙指你选的两种安排。这里只列交稿前的读数。</p>
          ${stock.map(p=>`<div class="rl-raw"><b>${p.job}　${p.old?p.old+' 改为 ':''}${p.id}</b>　${p.flag?'有换单标记':'无标记'}<br>旧模型初稿取 ${p.a}，新模型初稿取 ${p.b}。</div>`).join('')}`)}
        ${row(...Object.entries(formats).map(([k,v])=>btn('predict-'+k,v)))}
        ${status('pair-note')}${out('result')}${out('earlier')}${foot('lab','重开六单试验')}
      </div>
      <p class="ft-note">本站固定的两批模拟初稿，按单号取回相应承运时间。资料、四次读取与独立验收不变，复核不影响下一次读取。只比较当班复核次数，没有把一次折成钱或秒。重开会一同清除下一节的复验记录。</p>
      <h3>初稿里的错，终审后还看得见吗？</h3>
      <p>用相同的复核方式只换模型，再把两边都改成不作当班复核。哪张初稿的进步原本被终审遮住了？若打算把复核集中到难单，还要追问，谁先把它认作难单？</p>
      <p>Anthropic 从 Opus 4.5 换到 4.6 后试着撤掉 Sprint。Planner 留下，因为少了它，应用很容易少做功能。Evaluator 从逐段打分改到成品阶段。原文概述写了末尾评一次（single pass），音乐工作站的账单却列出三轮构建与 QA。评估放在哪里和实际返工几次，要分开读。新模型能连续工作两小时以上，音乐工作站里还有不能拖动的片段。继续做下去和把功能做完整，需要两种证据。</p>
      ${refs(chapter(4,'同一批题逐项撤掉旧补丁'),src('Anth-10/s2-3','Sprint 和末尾验收'),src('Anth-21/s3-1','客服基准与审计样本'))}
      ${fold('support','成本多 23%、多 89% 和少 23%，各在比什么？',`<p>Anth-21 图 2 在 44 张模拟客服工单里，要求退款或升级处理后再查订单。平均每单成本多约 23%，表现未提高。图 3 改成每次调用工具都由另一模型复核，比基准多约 89%，准确率没有提高。图 6 强制委派调查，相对允许自行决定是否委派，多约 55%。</p>
        <p>图 10 是另一个问题。作者把五种提示问题和三种运行框架问题分别植入，再各自做相应审计。平均每单成本少约 23%，准确率高约 0.8 个百分点。它不能把图 2 的增加直接抵消，更不能预测你会省多少钱。</p>
        <p>再看图 8 的分母。18 班，每班 12 单，统计的是每班最后 5 单。显示预算倒计时，6,000 Token 一组解决 37/90，40,000 Token 一组解决 90/90。换了预算，别把差异全归给模型。</p>`)}
    </section>`
  }

  function replay(){
    return `<section id="relay-replay">
      <h2>另一位工程师，能复现那一单吗？</h2>
      <p>代码放在不同的 Worktree 里，测试仍可能指向同一条队列。让一位没看过答卷的工程师接手。拿上一节的乙方案，在三种验法里挑一种。</p>
      <div class="rl-panel" data-rl-part="lab">
        ${out('carry')}
        <p>这里借用 OpenAI 文中的两个提示示例作本次约定。启动必须<strong>不到 800 毫秒</strong>，四条关键路径里的每个计时段<strong>都不能超过 2 秒</strong>。还须能独立证明六份交稿都对。三个条件都满足才能推荐试用。</p>
        ${group('source','用什么复验交稿',sourceModes,'same')}
        <div class="rl-pair">${group('start','启动耗时',{'799':'799 ms','800':'800 ms','801':'801 ms'},'800')}
        ${group('long','查件路径最慢一段',{'1999':'1999 ms','2000':'2000 ms','2001':'2001 ms'},'2000')}</div>
        <p class="rl-small">其余三条路径最长一段分别为 750、960、1300 毫秒。每次按原始整数毫秒判定。</p>
        ${row(primary('verify','复验这份乙稿'),btn('return-pair','回到两代对照','ft-text'))}
        ${status('re-note')}${out('re-report')}${out('re-prior')}${foot('re','重置机房条件')}
      </div>
      <p class="ft-note">记录只在本站模拟。复验默认使用上节最后一份已试过的候选。改上节的选项不会重写这封交接信，须再做一次预判。清空机房时保留已交来的候选。</p>
      <h3>仓库能替人记住哪些约定？</h3>
      <p>OpenAI 团队曾想把所有规矩挤进一份 <code>AGENTS.md</code>。后来把它压成约百行的目录，让说明、计划、架构边界和测试各归其位。各个工作区能各起一份应用，日志和指标也独立。这里的两个时间条件是他们用来说明可观测性的例子，别直接当成自己的生产承诺。</p>
      <p>反复写错的地方要留下能复现的检查。例如让仓库换号后旧车次的消息最后才到。若系统又用最近一条覆盖了现单，把两张回件、版本号和失败位置一起交还。还可以约束业务模块只从指定入口取现单，检查器报错时直接指出应该查哪一份测试。</p>
      <p>Google 的分享把同一种约束从提示移到仓库文档、静态检查、测试，最后交给上游评测。OpenAI 的团队还定期修文档、开小型清理 PR。原文说，多数这类 PR 能在一分钟内审完并可自动合并。这个时间说的是审核。</p>
      ${refs(chapter(3,'仓库里的复现入口'),src('OAI-02/s2','工作区、目录和架构约束'),src('Goog-07/s2-3','把检查往前移'))}
      ${fold('handover','下一班从哪里继续？',`<p>Anthropic 留下功能清单、初始化脚本、进度与版本记录。OpenAI 的长任务示例把计划和验证分到里程碑。接班人至少要知道手里的版本、哪一项还失败、从哪里重验和哪些事不能动。</p>
        <p>当工单持续进来，Symphony 把状态、独立工作区和仓库的 <code>WORKFLOW.md</code> 接起来。旧工单一旦关闭，就要按当前状态重新判断能否接单。只修这一张时，先留好可重现的失败样例就足够有用。</p>
        ${refs(src('Anth-09/s2-2','跨会话接力'),src('OAI-05/s2','里程碑计划'),src('OAI-06/s2','按工单调度'))}`)}
    </section>`
  }
  function verdict(s){
    const r=s.attempt
    const boot=Number(s.start)<800,longest=Number(s.long)<=2000
    const fixed=s.source==='fixed',echo=s.source==='same'
    const bad=r.errors.length
    const failed=!boot||!longest||(fixed&&bad>0)
    const summary=failed?'有确定不合格项。':!fixed?'性能符合，交稿仍缺独立证据。':'这份候选满足本次试用条件。'
    let line=''
    if(echo)line='测试显示 6/6。预期来自乙稿自身，同一张错单也会两边相等。'
    else if(!fixed)line='共用队列里混入另一轮的 P20，收了七条消息。无法把六张回件逐一归给本轮。'
    else line='六件都来自独立队列。对照封存原单，'+(bad?'有 '+bad+' 件仍用旧号，'+r.errors.join('、')+'。':'六个单号都合格。')
    return {version:r.version,label:r.label,errors:r.errors,source:s.source,start:s.start,long:s.long,
      boot,longest,line,summary,failed,proved:fixed&&bad===0,pass:fixed&&!failed}
  }
  function printReceipt(r,old=false){
    if(!r)return ''
    const title=r.version+' · '+r.label
    const terms=`启动 ${r.start} ms ${r.boot?'合格':'未达标'}，查件最慢一段 ${r.long} ms ${r.longest?'合格':'超过 2 秒'}。`
    if(old)return `<aside class="rl-archive"><b>上次复验 · ${title}</b><br>${sourceModes[r.source]}。${terms}${r.summary}</aside>`
    return `<div class="rl-reply" data-rl-proved="${r.proved}" data-rl-pass="${r.pass}">
      ${head('verified',r.summary)}<p>${title}。${terms}</p>
      <p>${r.start==='800'?'启动恰好 800 毫秒，没能低于上限。':''}${r.long==='2000'?'单段恰好 2000 毫秒，没有超出。':''}</p>
      <p><b>${sourceModes[r.source]}</b>　${r.line}</p>
      ${r.source==='fixed'?'':`<p>保留原试验结论。${r.errors.length?'六单对照里，乙曾错在 '+r.errors.join('、')+'。':'乙在原来六单里都对。'}本次记录还不能独立复现它。</p>`}
      ${r.pass?'<p>这六单能支持下一步试用。仍须保留真实执行端的权限、业务约束和独立验收。</p>':''}
    </div>`
  }
  function revise(s,k,v){
    if(k==='verify'){
      if(!s.attempt)return
      const r=verdict(s)
      if(JSON.stringify(s.current)===JSON.stringify(r))return
      if(s.current)s.record=s.current
      s.current=r
    }else if(['start','source','long'].includes(k)){
      if(s.current)s.record=s.current
      s.current=null
      s[k]=v
    }else if(k.startsWith('predict-')){
      const why=k.slice(8)
      if(s.why===why)return
      const {b}=compareLab(s)
      s.why=why
      const label=pair(s,1)
      if(!s.attempt||s.attempt.label!==label){
        const n=(s.attempt?.n||0)+1
        s.attempt={label,n,version:'乙 '+n,errors:b.errors}
        if(s.current)s.record=s.current
        s.current=null
      }
    }else if(['model0','model1','plan0','plan1'].includes(k)){
      if(s.why){
        const {a,b}=compareLab(s)
        s.previous=`甲 ${pair(s,0)}，核 ${a.cost} 次，错单 ${a.errors.join('、')||'无'}。乙 ${pair(s,1)}，核 ${b.cost} 次，错单 ${b.errors.join('、')||'无'}。`
      }
      s.why=''
      s[k]=v
    }
  }

  function outputLab(s,u){
    const a=s.attempt
    u.put('result',evaluate(s))
    u.put('earlier',s.previous?`<aside class="rl-archive"><b>上次对照</b>　${s.previous}</aside>`:'')
    for(const f of Object.keys(formats))u.mark('predict-'+f,s.why===f)
    u.put('pair-note',a&&!s.why?'改动尚未试过。机房仍留着 '+a.version+' · '+a.label+'。':'')
    u.put('carry',a?`<div class="rl-inbox">${head('batch',a.version+' · '+a.label)}六张交稿已收。${s.why?'':'上面的选择还没有再试，仍按旧交稿复验。'}</div>`:
      '<p>还没交来乙稿。先到上一节试一组对照，再收下六份答卷。</p>')
    u.lock('verify',!a)
    u.put('re-note',a&&!s.current?'待复验　'+a.version+'，'+sourceModes[s.source]+'。':'')
    u.put('re-report',printReceipt(s.current))
    u.put('re-prior',printReceipt(s.record,true))
  }

  const startRain=()=>({revised:false,kept:[],verdict:'none',switchAt:'',submitted:false,old:''})
  const summaries=[['甲','01','a',8],['乙','02','a',12],['丙','02','a',12],['丁','04','a',19]]
  const methods={none:'先选交接决定',use:'让新流程试用',stay:'保留旧流程'}
  function weather(s){
    const sheet={'01':'a','02':'a','03':'a','04':s.revised?'b':'a'}
    const seen=[]
    let expired=false,duplicate=false
    for(const k of s.kept){
      const [,site,version]=summaries[k]
      if(sheet[site]!==version)expired=true
      else if(seen.includes(site))duplicate=true
      else seen.push(site)
    }
    const missing=Object.keys(sheet).filter(id=>!seen.includes(id))
    const need=Object.keys(sheet).filter(id=>!summaries.some(([,k,v])=>k===id&&v===sheet[id]))
    const unit=s.revised?8:7
    const valid=!expired&&!duplicate&&missing.length===need.length
    const seconds=88+4+need.length*unit
    const move=seconds<108?'use':'stay'
    const limit=move==='use'?Math.ceil(16/need.length):Math.ceil(16/need.length)-1
    const costmatch=String(limit)===s.switchAt.trim().replace(/^0+(?=\d)/,'')
    return {expired,duplicate,missing,need,valid,unit,seconds,move,limit,costmatch,ok:valid&&move===s.verdict&&costmatch}
  }
  function markRain(s){
    if(!s.submitted)return ''
    const r=weather(s)
    if(!s.verdict||s.verdict==='none'||!/^\d{1,3}$/.test(s.switchAt.trim())){
      return `<div class="rl-reply">${head('rain-checked','请补全判断。')}<p>${!s.verdict||s.verdict==='none'?'还没选是否试用。':''}${!/^\d{1,3}$/.test(s.switchAt.trim())?'改判用时填 0 到 999 之间的整数秒。':''}</p></div>`
    }
    if(!r.ok){
      const hint=[
        !s.kept.length?'你把所有回件都放回了，原有工作会重复做。':'',
        r.expired?'留下的回件里，修订号和封存名册还一致吗？':'',
        r.duplicate?'两个岗位交回同一站，重复的那份应当怎么处理？':'',
        s.kept.length&&r.missing.length>r.need.length?'你打算补读的站中，已有能直接沿用的回件。':''
      ].join('')
      const sign=s.verdict===r.move?'用最少补读方案复算，交接决定可以保留。':
        r.move==='use'?'先按第一班的名册算最少补读。88 秒加复验和补读，是否严格少于旧流程的 108 秒？':
          '按更正后的名册算最少补读。和旧流程相同的秒数，够资格试用吗？'
      const probe=r.costmatch?'按同一方案，你填的改判时长可以保留。':'把你填的单站秒数乘上必须补读的站数。决定会翻转吗？往原来的时长靠近一秒，还翻转吗？'
      return `<div class="rl-reply">${head('rain-checked','还需重核这张交班单。')}<p>${hint||'选中的各站可以沿用。'}${!r.valid?'当前选单还不能证明用时。':''}</p><p>${sign}${probe}</p></div>`
    }
    return `<div class="rl-reply">${head('rain-checked','这次判断有原件和用时支持。')}
      <p>保留 ${s.kept.map(i=>summaries[i][0]).join('、')}，补读 ${r.need.join('、')} 站。88 ＋ 4 ＋ ${r.need.length} × ${r.unit} ＝ ${r.seconds} 秒。${methods[r.move]}。</p>
      <p>每站改为 ${r.limit} 秒，总共 ${92+r.limit*r.need.length} 秒。${s.revised?'再慢一秒就与旧流程打平，按约定保留旧流程。':'刚好追平，不能试用。少一秒仍可试。'}重复的两张 02 留其中一份就够。</p>
      ${s.revised?'':primary('correct-rain','接收第二封交班信')}</div>`
  }
  function takeRain(s,k,v){
    if(k==='rain-grade'){s.submitted=true;return}
    if(k==='correct-rain'){
      if(!s.submitted||!weather(s).ok||s.revised)return
      const r=weather(s)
      s.old=`首班按 R1 名册保留 ${s.kept.map(i=>summaries[i][0]).join('、')}，补读 ${r.need.join('、')}，${r.seconds} 秒。${methods[r.move]}。每站改为 ${r.limit} 秒才翻转。`
      s.revised=true
      s.verdict='none'
      s.switchAt=''
    }else if(k.startsWith('keep-')){
      const i=Number(k.slice(5))
      s.kept=s.kept.includes(i)?s.kept.filter(n=>n!==i):[...s.kept,i]
    }else if(k==='verdict'||k==='switchAt')s[k]=v
    s.submitted=false
  }
  function dispatchRain(s){
    return `<div class="rl-inbox">${head('rain-head',s.revised?'第二班 · 改用 R2 名册':'第一班 · R1 名册')}
      ${s.revised?'<p>站方更正了 04 站的修订号，读数没变。今天补读每站还要多等 1 秒。保留了你原来勾的回件，请逐份重核。</p>':''}
      <p>封存名册　01a、02a、03a、04${s.revised?'b':'a'}。末尾小写字母表示修订号。</p>
      <b>每补读一站 ${s.revised?8:7} 秒。</b></div>`
  }
  function drawRain(s,u){
    u.put('letter',dispatchRain(s))
    summaries.forEach((_,i)=>u.mark('keep-'+i,s.kept.includes(i)))
    u.put('picked',s.kept.length?'你留了 '+s.kept.map(k=>summaries[k][0]).join('、')+'。未勾的回件放回原处。':'目前没有留回件。')
    u.put('rain-log',s.old?`<aside class="rl-archive">${s.old}</aside>`:'')
    u.put('rain-result',markRain(s))
  }
  function transfer(){
    return `<section id="relay-rain">
      <h2>四张雨量回件，够做四站年报吗？</h2>
      <p>气象馆换了整理模型。先试年报里的一天。旧流程按封存名册查齐四站，用 108 秒交齐并通过独立复验。新流程同样要交这四站，已经花了 88 秒，收到四张回件。当日雨量合计恰好都为 51 毫米。馆方要逐站可查。</p>
      <p>按站号和修订号核对。同一站只留一份有效回件，能沿用的都要留下。没有可用回件的站由一人逐站补读原件。最后独立复验另用 4 秒。只有交齐而且<strong>严格快于</strong>旧流程，才试用新流程。</p>
      <div class="rl-panel" data-rl-part="rain">
        ${out('letter',dispatchRain(startRain()))}
        <fieldset class="rl-options"><legend>哪些回件可以直接装入年报？</legend>
          <div class="rl-tickets">${summaries.map(([item,site,revision,rain],i)=>btn('keep-'+i,`<b>${item} · ${site}${revision}</b>　${rain} 毫米`)).join('')}</div>
        </fieldset>
        ${status('picked')}
        ${group('verdict','按最少补读的做法，如何交接',methods,'none')}
        <label class="rl-field"><span>只改每站补读时长。调到多少秒就会改判？</span>
          <input type="text" autocomplete="off" inputmode="numeric" maxlength="3" name="rl-switchAt" aria-describedby="rl-units"></label>
        <small id="rl-units">填最接近当前值、又能改判的整数秒数。其余条件保持不变。</small>
        ${row(primary('rain-grade','试装年报，核对用时'))}
        ${out('rain-result')}${out('rain-log')}${foot('rain','重读第一封信')}
      </div>
      <p class="ft-note">气象馆、记录与秒数均为虚构。这里的合计只用来对账，不代表某一地点或区域的降雨量。不会改动真实资料。</p>
      <p>下次升级时，挑一项准备撤掉的检查，写下它曾经拦住的那次错误。让两代模型各做一次有检查和没检查的版本。若结果一样，继续问是谁提供了最新事实，谁独立验了成果，还有哪一层必须管住真正的操作。</p>
      ${refs(local('relay-model','重做六单对照'),anchor('learn/2/5/sec-5-1','下一章 · 怎样判交付结果'))}
    </section>`
  }

  function mount(host){
    const one=q=>host.querySelector(q)
    const action=k=>one('[data-rl="'+k+'"]')
    const field=k=>one('[name="rl-'+k+'"]')
    const target=k=>one('[data-rl-heading="'+k+'"]')
    const land=(n,block='center')=>{
      if(!n||n.closest('[hidden]'))return
      n.focus({preventScroll:true})
      n.scrollIntoView({block,inline:'nearest'})
    }
    const cache=new Map()
    const ui={
      button:action,
      put(k,html){
        const n=one('[data-rl-out="'+k+'"]')
        if(cache.get(k)===html)return
        if(n.innerHTML!==html)n.innerHTML=html
        cache.set(k,html)
      },
      mark(k,on){action(k).setAttribute('aria-pressed',String(on))},
      lock(k,on){action(k).setAttribute('aria-disabled',String(on))}
    }
    const desks={
      desk:{start:initial,apply:changeDesk,draw:drawDesk,foot:['desk','clk-desk'],home:()=>action('say-in')},
      lab:{start:startLab,apply:revise,draw:outputLab,foot:['lab','re'],home:()=>field('model0')},
      rain:{start:startRain,apply:takeRain,draw:drawRain,foot:['rain'],home:()=>target('rain-head')}
    }
    for(const [name,d] of Object.entries(desks)){
      const panels=Array.from(host.querySelectorAll('[data-rl-part="'+name+'"]'))
      let s=d.start()
      const stack=[]
      function paint(){
        d.draw(s,ui)
        for(const root of panels)for(const e of root.querySelectorAll('input,select')){
          const name=e.name.slice(3)
          const value=s[name==='clock-route'?'route':name]
          if(e.value!==String(value))e.value=String(value)
        }
        for(const prefix of d.foot)ui.lock(prefix+'-undo',stack.length===0)
      }
      function update(e){
        const entry=e.type!=='click'
        const origin=e.target.closest(entry?'input,select':'button[data-rl]')
        if(!origin||!host.contains(origin)||origin.closest('[hidden]')||origin.getAttribute('aria-disabled')==='true')return
        const k=entry?origin.name.slice(3):origin.dataset.rl
        if(entry){
          if(origin.localName==='select'&&e.type!=='change')return
          const prop=k==='clock-route'?'route':k
          if(origin.localName==='select'&&origin.selectedIndex<0){origin.value=s[prop];return}
          if(s[prop]===origin.value)return
        }
        if(k==='choose-again'||k==='return-pair'){land(field('model0'));return}
        if(k==='take'){land(target('batch'));return}
        if(k.endsWith('-undo')){
          const prev=stack.pop()
          if(!prev)return
          s=prev.s
          paint()
          const lastElement=prev.entry?field(prev.k):action(prev.k)
          land(lastElement&&!lastElement.closest('[hidden]')?lastElement:d.home())
          return
        }
        if(k.endsWith('-reset')&&k!=='re-reset'){
          stack.length=0
          s=d.start()
          for(const root of panels)for(const f of root.querySelectorAll('details'))f.open=false
          paint()
          land(k==='clk-desk-reset'?field('clock-route'):d.home())
          return
        }
        const next=copy(s)
        if(k==='re-reset'){
          const start=startLab()
          Object.assign(next,{source:start.source,start:start.start,long:start.long,current:null,record:null})
        }else d.apply(next,k.replace(/^clk-/,''),origin.value)
        if(JSON.stringify(s)!==JSON.stringify(next)){
          stack.push({s,entry,k})
          s=next
          paint()
        }
        if(entry){
          const rect=origin.getBoundingClientRect()
          if(rect.top<116||rect.bottom>window.innerHeight-16)origin.scrollIntoView({block:'center',inline:'nearest'})
          return
        }
        if(k.includes('say-'))land(origin.closest('.rl-decide').querySelector('[data-rl-heading=reply]'))
        else if(k.endsWith('repair'))land(action(k.startsWith('clk-')?'clk-say-in':'say-in'))
        else if(k.startsWith('predict-'))land(target('pair'))
        else if(k==='verify')land(target('verified'))
        else if(k==='re-reset')land(field('source'))
        else if(k==='rain-grade')land(target('rain-checked'))
        else if(k==='correct-rain')land(target('rain-head'))
        else land(origin)
      }
      for(const root of panels)for(const e of ['click','input','change'])root.addEventListener(e,update)
      paint()
    }
  }
  window.studyFeatures['2-4']={
    title:'模型升级了，交班时还要核哪一笔？',
    menu,
    render:()=>first()+clockPage()+roles()+upgrade()+replay()+transfer(),mount
  }
})()
