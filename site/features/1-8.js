;(()=>{
  'use strict'
  const menu=[['experiment','两个安静的周四'],['qw-clock','迟到的十七小时'],['qw-proof','下周从哪儿读'],['qw-stage','巡演团的借还单']]
  const button=(key,title,cls='')=>`<button type="button" id="qw-${key}" data-qw="${key}" class="${cls}">${title}</button>`
  const main=(key,title)=>button(key,title,'ft-primary')
  const row=(...v)=>`<div class="ft-actions">${v.join('')}</div>`
  const select=(key,label,options)=>`<label class="qw-field">${label}<select id="qw-${key}" data-qw="${key}">${Object.entries(options).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>`
  const status=k=>`<p class="qw-reply" id="qw-${k}" tabindex="-1" role="status" aria-atomic="true"></p>`
  const sources=(...v)=>`<p class="ft-source">${v.map(([url,label])=>`<a href="#${url}">${label}</a>`).join('　')}</p>`
  const own=(n,label)=>['learn/1/8/sec-8-'+n,label]
  const controls=(key,title)=>`<div class="qw-tail">${button(key+'-undo','退回一步','ft-text')}${button(key+'-reset',title,'ft-reset')}</div>`
  const entry=(key,value)=>`<div><dt>${key}</dt><dd>${value}</dd></div>`
  const trial=(key,label,html)=>`<div class="ft-plate qw-lab" data-qw-lab="${key}" role="group" aria-label="${label}">${html}</div>`
  const copy=x=>JSON.parse(JSON.stringify(x))
  const joined=x=>x.length?x.join('、'):'无'

  // Two empty group histories. The owner has a different view.
  const guesses={both:'两期都写',first:'只写 19 日',second:'只写 26 日',wait:'先不写，查底单'}
  const routes={
    '':'选一项交班安排',file:'归入已核记录',service:'请客服值班人补查',lead:'提醒试用负责人复核旧单',
    schedule:'请排程值班人查启动记录',owner:'请规则主人补齐偏好',budget:'请预算负责人处理暂停',skip:'照原计划等下周'
  }
  const runs={
    page:['值班簿甲','16:00 已启动','工单、发布都已核完。客服翻到第 2 页，共 3 页。前两页没见新投诉。','service','第 3 页有一条 15:48 的投诉。补入个人稿，标明发现时间，提醒试用负责人查原单。'],
    back:['值班簿乙','16:00 已启动','三处都查完，新编号 0。上周已关闭的 K08 在 15:12 重新打开。','lead','给负责人看 K08 重开的原单。新编号仍为 0，明早要讨论的风险却多了一项。'],
    paused:['值班簿丙','16:00 已启动','16:03 已取工单，随后记录 budget_reached。发布与客服尚未读。','budget','带上已查范围和暂停原因。先决定是否续跑，不要再开一份相同的任务。'],
    absent:['值班簿丁','16:20 仍未见启动记录','本期应在 16:00 开始。没有跳过登记，运行记录也没有新条目。','schedule','先核排程和运行记录是否正常。查清有没有在途任务前，不补开第二份。'],
    skip:['值班簿戊','本期未运行','林岚于周三登记跳过这一次。下一次为 12 月 3 日 16:00。','skip','保留操作人和下次时间。按计划跳过的这一期没有检查结论。'],
    prefs:['值班簿己','16:00 已启动','新会话没读到最新版偏好，16:01 已停。三处都还没取数。','owner','由规则主人确认有效偏好，再决定是否重开。旧聊天里的口径可能已经过期。'],
    clear:['值班簿庚','16:00 已启动','工单和发布都到期末。客服共 3 页，已读 3 页。没有新增，也没有状态变化。','file','两期都核过了。记下核对范围即可，不需要提醒群里的人。']
  }
  const initialMail=()=>({guess:'',sample:'page',route:'',answer:'',archive:[]})
  function calendar(day,log){
    const weeks=['五','六','日','一','二','三','四']
    return `<div class="qw-leaf">
      <div class="qw-week"><b>11 月 ${day} 日</b><span>周四</span></div>
      <div class="qw-days" aria-hidden="true">${weeks.map((n,i)=>`<span>${n}<b>${day-6+i}</b></span>`).join('')}</div>
      <div class="qw-quiet">
        <svg viewBox="0 0 88 58" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="2">
          <path d="M5 48h78M12 48V28L24 9h40l12 19v20M12 28h20v6h24v-6h20"/>
          <path d="M19 23h49M24 17h40" stroke-dasharray="3 4"/>
          <path d="M32 41h24" stroke-width="3"/>
        </svg><span>群内新公告 <strong>0</strong></span>
      </div>
      ${log?`<div class="qw-under"><b>${log[1]}</b><p>${log[2]}</p></div>`:''}
    </div>`
  }
  function calendars(s){
    return calendar(19,s.guess&&['','16:00 已启动','工单、发布查到期末。客服 3 页全到。没有新增，也没有状态变化。'])+
      calendar(26,s.guess&&runs[s.sample])
  }
  function mailPage(){
    return `<section id="experiment">
      <h2>两个周四，复盘群里都没消息</h2>
      <p class="ft-intro">新品试用每周四下午四点盘一次。助手查工单、发布记录和客服回访，写给负责人。要不要在群里说，由负责人决定。你来接班，会上能把哪期写成「已核，没有新风险」？</p>
      ${trial('mail','两周公告和个人底单',`
        <div class="qw-calendar" id="qw-calendar">${calendars(initialMail())}</div>
        <div id="qw-guesses"><p>先凭群里的记录猜一回。选完就能翻到负责人那一面。</p>
          ${row(...Object.entries(guesses).map(([k,v])=>button('guess-'+k,v)))}</div>
        <div id="qw-log" hidden>
          <p id="qw-pred"></p>
          ${select('sample','把 26 日换成另一份运行记录',Object.fromEntries(Object.entries(runs).map(([k,r])=>[k,r[0]])))}
          <p class="qw-brief" id="qw-glance" role="status"></p>
          ${row(select('route','26 日，交给谁接着办',routes),main('pass','交班'))}
          ${status('mail-reply')}
          <ol id="qw-archive" class="qw-list"></ol>
        </div>
        ${controls('mail','合上底单重来')}
        ${status('mail-restored')}`)}
      <p class="ft-note">日期采用 2026 年上海时间。人物、记录和后面的回执都是练习样本。全页只在内存里推演，不接入群聊、不创建排程。退回一步只供重演。</p>
      <p>群里的一行空白，可能替大家省下了一次打扰，也可能让接班人整整晚一周才发现问题。产品上，我会把「有没有新编号」和「原有问题还算解决吗」分两行写，再给出每个来源查到了哪里。</p>
      <p>Anthropic 在 2026 年 10 月的简报案例里提醒过，某个 MCP 服务失联，会话还可能照常启动，只是少了一套工具。另一个容易看漏的信号是 <code>budget_reached</code>。任务已经跑过，触到预算后暂停了。如果只能在本应收到的简报里读到故障说明，一旦简报本身停了，谁会知道？</p>
      <p>我会在负责人的任务页另外列下次应跑时间、最近一次启动与最后读完的来源。若迟到，值班人不用等下一封简报来证明上一封出了事。原文没有测量这种提醒能减少多少漏报。</p>
      ${sources(own(2,'产品 §8.2 · 安静的一周'),['source/Anth-26/s2-3','简报的读取与预算'],['source/Anth-26/s6','原例没有交代的告警'])}
    </section>`
  }
  function actMail(s,k,v){
    if(k.startsWith('guess-')){s.guess=k.slice(6);return}
    if(k==='sample'||k==='route'){
      if(k==='sample')s.route=''
      s[k]=v;s.answer=''
      return
    }
    const [title,,detail,expected,note]=runs[s.sample]
    if(!s.route){s.answer='先写一项交班安排。';return}
    if(s.route!==expected){
      const base={
        page:'客服尚有一页没看。',back:'K08 的状态变了，编号没变。',paused:'日志写明已停在预算限制上。',
        absent:'到 16:20，仍没有本应启动的记录。',skip:'有人登记主动跳过，本周三处来源都没查。',
        prefs:'这周没取得最新版偏好。',clear:'三处已核到期末，旧单也没变。'
      }
      const question={
        page:{file:'能用前两页代表整期吗？',lead:'未读部分与旧单重开是同一件事吗？',schedule:'确认启动，能补上第 3 页吗？',owner:'底单提到偏好缺失了吗？谁能补齐最后一页？',budget:'有没有撞到预算的记录？',skip:'缺的这一页到下周才看会耽搁什么？'},
        back:{file:'只看新增编号会漏掉哪一条？',service:'回访已经读完。重开的那项由谁判断影响？',schedule:'启动记录能判断 K08 为何重开吗？',owner:'改偏好能替代对这件旧事的判断吗？',budget:'这里有停在预算上的迹象吗？',skip:'明早就开会，K08 要等到下周再说吗？'},
        paused:{file:'发布和客服还没读，归档会把哪两处写成已核？',service:'只有一处缺页，还是两处都没开始？',lead:'看得到旧问题重开的证据吗？',schedule:'这次有启动记录，再开一份能解除暂停吗？',owner:'修改阅读偏好能恢复这一轮吗？',skip:'等到下周，谁来接这次没做完的工作？'},
        absent:{file:'你要依据哪份底单宣布无事？',service:'能确认只有客服这一处没取到吗？',lead:'连这期有没有跑都不知道，如何认定旧单复发？',owner:'有证据表明停在读取偏好这一步吗？',budget:'能找到预算用完的记录吗？',skip:'哪里能查到这期是按计划跳过的？'},
        skip:{file:'主动跳过能当作查完没有发现吗？',service:'这次是客服漏读一页，还是整期免跑？',lead:'跳过登记里写了哪一笔旧单重开？',schedule:'这次按登记就不应启动，还要按排程故障处理吗？',owner:'只跳过一次，哪项长期偏好需要改？',budget:'本期没有运行，哪一笔耗光了预算？'},
        prefs:{file:'三处还未取数，凭什么归档？',service:'只补客服能确定本期要求的范围吗？',lead:'还没有旧单的状态，能判断复发吗？',schedule:'已经在 16 点启动，为什么又停在 16:01？',budget:'偏好缺失与预算耗尽是同一种暂停吗？',skip:'不找人补齐规则，下周读到哪一版？'},
        clear:{service:'请客服再查，能补上哪一页？',lead:'你想提醒负责人的是哪一笔变化？',schedule:'已有启动和读完的记录。还缺哪一次排程？',owner:'这里有哪项偏好没拿到？',budget:'底单有停在预算上限的迹象吗？',skip:'下周再查，能替本周留下这份结论吗？'}
      }
      s.answer='你选了「'+routes[s.route]+'」。'+base[s.sample]+question[s.sample][s.route]+'再对一次底单。'+runs[s.sample][1]+'。'+detail
      return
    }
    s.answer=note
    if(!s.archive.some(a=>a.id===s.sample))s.archive.push({id:s.sample,text:title+' · '+routes[s.route]+'。'+note})
  }

  // Hours after 26 November 16:00, Shanghai. Each query interval is (start,end].
  const until=[168,336],now=[185,336],dates=['12 月 3 日','12 月 10 日']
  const times={0:'11/26 16:00',4:'11/26 20:00',17:'11/27 09:00',168:'12/03 16:00',172:'12/03 20:00',185:'12/04 09:00',334:'12/10 14:00',336:'12/10 16:00'}
  const modes={solo:'仅留个人草稿',whole:'授权群发，缺源留稿',part:'授权群发，缺项须注明'}
  const hosts={ready:'项目账号，检查齐备',mask:'缺少脱敏检查',prefs:'读不到偏好',closed:'试用看板已归档',unknown:'看板状态暂时查不到'}
  const cuts={week:'从开跑时往回七天',actual:'从各自书签到开跑',due:'从各自书签到截止'}
  const care={all:'翻完全部回访',half:'只读了第一页',none:'连接中断'}
  const freshness={open:'仍需处理',done:'刚刚解决',missing:'暂时核不实'}
  const replies={blank:'只有同名标题',other:'邻群的同版回执',old:'本群另一版回执',noid:'成功标记，缺消息号',yes:'完整接收凭证',no:'明确拒收的终单'}
  const issues=[
    {at:4,id:'C17',src:'c',name:'重连后批注不见了'},
    {at:168,id:'T28',src:'t',name:'导出文件缺页'},
    {at:172,id:'C31',src:'c',name:'夜间录音没有保存'},
    {at:334,id:'K08',src:'t',name:'旧工单重新打开',reopen:true}
  ]
  const sourceName={t:'工单',c:'客服'}
  const freshDesk=()=>({
    week:0,mode:'solo',env:'ready',cut:'week',care:'all',fresh:'open',live:true,skipped:false,
    file:null,checked:false,counter:0,pin:null,attempts:[],marks:{t:0,c:0},ledger:[],reply:'blank',
    notice:'',where:'read',preview:false,notes:[],change:'',lastRead:null,lastCheck:''
  })
  const last=s=>s.attempts.at(-1)
  const pending=s=>['posting','maybe posted'].includes(last(s)?.stage)
  const locked=s=>last(s)?.week===s.week&&last(s).stage!=='rejected'
  const fileName=f=>dates[f.week]+' · 第 '+f.n+' 版'
  const readHere=s=>s.lastRead?.week===s.week
  const refusedHere=s=>last(s)?.week===s.week&&last(s).stage==='rejected'
  function stopLine(s){
    if(!readHere(s))return '负责人已跳过本期。没有本期检查结果。'
    const prior=refusedHere(s)?last(s).id+' 已经提交，渠道确认拒收。':'本期没有提交。'
    return '本期停止投递。'+prior+'保留 '+fileName(s.lastRead)+'的取数记录，不能再用它交件。'
  }
  const modeLine=s=>`当前约定 · ${s.live?'每周四 16:00':'已停用'} · ${modes[s.mode]} · ${hosts[s.env]}`
  function schedule(s){
    if(!s.live)return '规则已停用，不启动新一期。'+(pending(s)?'在途件还要单独核对。':'')
    if(s.skipped)return stopLine(s)+'下一周照常排。'
    if(s.env==='closed')return '3.2 看板已归档。暂停这条委托，找负责人决定是否改跟下一版。'
    if(s.env==='unknown')return '暂未查明 3.2 是否仍在试用。先核看板，不能把查不到写成已归档。'
    if(s.env==='prefs')return '没拿到这期的只读偏好。已停在取数前，不套用上周的范围。'
    return ''
  }
  function collect(s){
    const end=until[s.week], start=end-168, ran=now[s.week]
    const stop=s.cut==='due'?end:ran
    const channels={}
    for(const src of ['t','c']){
      const from=s.cut==='week'?ran-168:s.marks[src]
      const full=src==='t'||s.care==='all'
      const absent=src==='c'&&s.care==='none'
      channels[src]={from,stop,absent,full,gap:!absent&&from>s.marks[src]}
    }
    const received=issues.filter(r=>{
      const a=channels[r.src]
      return !a.absent&&r.at>a.from&&r.at<=a.stop&&(a.full||r.id==='C31')
    })
    const usable=received.filter(r=>channels[r.src].full&&r.at<=end)
    const listed=usable.filter(r=>r.at>start&&!r.reopen)
    const older=usable.filter(r=>r.at<=start)
    const after=received.filter(r=>r.at>end)
    const changed=usable.filter(r=>r.reopen)
    const gap=Object.values(channels).some(x=>x.gap)
    return {marks:{...s.marks},channels,received,usable,listed,older,after,changed,gap,partial:!channels.c.full,week:s.week,
      n:s.counter,cut:s.cut,care:s.care,mode:s.mode,env:s.env}
  }
  const ids=items=>joined(items.map(r=>r.id))
  const span=(a,b)=>`${times[a]} 之后至 ${times[b]}`
  const percent=h=>(h/336*100).toFixed(5)+'%'
  function stripe(title,a,b,kind,text){
    const bar=b>a?`<i class="qw-band qw-${kind}" style="left:${percent(a)};width:${percent(b-a)}"></i>`:''
    return `<div class="qw-track"><b>${title}</b><div class="qw-rule" aria-hidden="true">${bar}</div><small>${text}</small></div>`
  }
  function plot(s,f){
    const end=until[f.week]
    return `<figure class="qw-plot"><figcaption>${dates[f.week]}封账 · ${times[now[f.week]]} 开跑</figcaption>
      <div class="qw-ruler" aria-hidden="true"><span>11/26</span><span>12/03</span><span>12/10</span></div>
      ${stripe('应计',end-168,end,'target',span(end-168,end))}
      ${Object.entries(f.channels).map(([key,q])=>{
        const text=q.absent?'没连上，未读取':span(q.from,q.stop)+(q.full?'，读完':'，只到第一页')
        return stripe(sourceName[key],q.from,q.absent?q.from:q.stop,q.full?'read':'incomplete',text)
      }).join('')}
      <figcaption>三根竖线各在周四 16 点。双线框是统计期，实框是查过的时段，虚框表示页没翻完。无框表示没读到。起点不计，终点计入。</figcaption>
    </figure>`
  }
  function receiptStrip(s){
    return `<figure class="qw-plot"><figcaption>下次从哪儿查 · 只认渠道确认的范围</figcaption>
      <div class="qw-ruler" aria-hidden="true"><span>11/26</span><span>12/03</span><span>12/10</span></div>
      ${Object.entries(s.marks).map(([src,time])=>`<div class="qw-track"><b>${sourceName[src]}</b><div class="qw-rule" aria-hidden="true">
         <i class="qw-pin" style="left:${percent(time)}"></i></div><small>书签在 ${times[time]}</small></div>`).join('')}
      <figcaption>菱形是各来源的书签。已报告的编号及变化按期保留在下面。底账从 11 月 26 日结清后算起。</figcaption></figure>`
  }
  function itemText(r,f){
    const reason=!f.channels[r.src].full?'仅是线索，缺页':r.at>until[f.week]?'截止后':r.at<=until[f.week]-168?'补录':r.reopen?'状态变化':'本期新增'
    return `<li><time>${times[r.at]}</time><span><b>${r.id}</b> ${r.name}</span><em>${reason}</em></li>`
  }
  function heading(f){
    const intro='本期'+(f.gap||f.partial?'已核范围内':'')+'新增 '+f.listed.length+' 条'
    return intro+(f.listed.length?'（'+ids(f.listed)+'）':'')+'。'+
      (f.older.length?'补录 '+ids(f.older)+'。':'')+(f.changed.length?'旧单变化 '+ids(f.changed)+'。':'')
  }
  function issueNote(f,internal=true){
    const messages=[]
    if(f.gap){
      for(const [src,a] of Object.entries(f.channels)){
        if(a.gap)messages.push(sourceName[src]+'从 '+times[a.from]+' 之后才查，漏看了开头 '+(a.from-f.marks[src])+' 小时。')
      }
    }
    if(f.partial)messages.push('客服'+(f.care==='none'?'连接中断':'只到第一页，后页未核')+'。本稿只报工单，请客服值班人补查。')
    if(internal&&f.after.length)messages.push(ids(f.after)+' 在封账之后，这次不计。下期仍需核这一条。')
    return messages.join('')
  }
  function paper(f){
    return `<div class="qw-paper"><b>${fileName(f)}</b><p>${cuts[f.cut]} · ${care[f.care]}</p>
      <ul class="qw-rows">${f.received.map(r=>itemText(r,f)).join('')||'<li>这次查询没有返回匹配项。</li>'}</ul>
      <p>${heading(f)}</p><p>${issueNote(f)}</p></div>`
  }
  function revision(f,fresh){
    const has=f.usable.some(r=>r.id==='T28')
    const active=f.usable.filter(r=>r.id!=='T28'||fresh==='open')
    let note='已逐项复核。'
    if(has)note+=fresh==='done'?'T28 已解决，撤掉催办。':fresh==='missing'?'T28 状态查不到，撤掉催办并记入删减清单。':'T28 仍待处理。'
    return note+(active.length?'当前提醒 '+ids(active)+'。':'暂无待办提醒。')+'已发生的条数不变。'
  }
  function chart(s){
    const f=s.file
    if(!f)return ''
    return paper(f)+(s.checked?`<p class="qw-recheck">${revision(f,s.fresh)}</p>`:'')
  }
  function compare(s){
    if(!s.pin)return ''
    const a=s.pin,b=s.file
    const old=`<p class="qw-stash"><b>留底 · ${fileName(a)}</b>　${cuts[a.cut]}，${care[a.care]}。取到 ${ids(a.received)}。${heading(a)}</p>`
    if(!b||b.n===a.n)return old
    const missing=a.received.filter(x=>!b.received.some(y=>y.id===x.id))
    const added=b.received.filter(x=>!a.received.some(y=>y.id===x.id))
    const diff=[missing.length?'少了 '+ids(missing):'',added.length?'多了 '+ids(added):''].filter(Boolean).join('，')||'两次取到的编号也一样'
    return old+`<p>和留底相比，本次取回的记录${a.received.length===b.received.length?'条数相同':'从 '+a.received.length+' 条变成 '+b.received.length+' 条'}。${diff}。两张纸都按各自的截止时刻算。</p>`
  }
  function record(s,where,message){
    s.where=where;s.notice=message
  }
  function confirm(s,a,recovered){
    a.stage='posted'
    a.msg='M'+(701+s.attempts.length)
    const f=a.file
    for(const [src,channel] of Object.entries(f.channels)){
      if(channel.full&&!channel.gap)s.marks[src]=until[f.week]
    }
    s.ledger.push(`${fileName(f)} · ${a.msg}。${heading(f)}${f.partial?'客服缺项已注明。':''}${a.verdict}`)
    a.history.push((recovered?'补记':'收到')+'接收凭证 '+a.msg+'。')
    let next=''
    if(a.week!==s.week){
      if(s.file)next='新一期草稿基于旧书签，已撤下。请按新起点重查。'
      s.file=null;s.checked=false
    }
    record(s,'send',(recovered?'找回原件的':'已收到')+'接收凭证 '+a.msg+'。'+(f.partial?'只推进工单书签，客服留在原处。':'两处书签都结到期末。')+'不知道谁看过。'+next)
  }
  function dispatch(s){
    const say=t=>record(s,'send',t)
    if(pending(s))return say('已提交 '+last(s).id+'，结果仍未核清。先查原件，不能再交一份。')
    if(locked(s))return say('本期已有接收凭证。没有重复提交。')
    if(schedule(s))return say(schedule(s))
    const f=s.file
    if(!f)return say('本期还没有草稿。先回上一节取数。')
    if(f.mode==='solo')return say('规则只准保存个人草稿。上周手动发过一次，不能据此发本期。')
    if(f.env==='mask')return say('项目账号缺脱敏检查记录。本期只留个人草稿，请规则主人补核。')
    if(f.gap)return say('取数起点晚于书签，有一段被跳过去了。先找回那段，不能用缺源说明代替。')
    if(f.partial&&f.mode!=='part')return say('客服未读完，现行约定遇到缺项只留草稿。已请客服值班人补查。')
    if(!s.checked)return say('草稿里的待办可能已经解决。请先回到原单，按交件时的状态核一次。')
    const a={id:'W'+(s.week+1)+'-'+(s.attempts.length+1),week:s.week,file:copy(f),stage:'posting',
      verdict:revision(f,s.fresh),history:['查本期交付登记，未见接收凭证。先记 posting，再提交。']}
    s.attempts.push(a);s.preview=false
    s.reply='blank'
    say(a.id+' 已交给渠道，等回执。现在还不能把书签往后移。')
  }
  const stamp=a=>`${fileName(a.file)} · 试用复盘群 · ${a.id}`
  function investigate(s){
    const a=last(s)
    const result={
      blank:'只在群里看到相同标题，没查到动作编号。',
      other:'动作编号相似，但回执写的是设计群，目标不符。',
      old:'回执是同一期另一版，版号对不上。',
      noid:'只见成功标记，缺消息号。',
      yes:'期次、版号、目标群和动作都相符。渠道给出成功标记和消息号。',
      no:'渠道出具本动作未接收的最终记录。旧请求不会再生效。'
    }[s.reply]
    a.history.push(result)
    if(s.reply==='yes')return confirm(s,a,true)
    if(s.reply==='no'){
      a.stage='rejected'
      if(a.week===s.week){s.file=null;s.checked=false}
      const next=!s.live?'规则已停用，不补发。':a.week!==s.week?'旧期不再投递，下一期按原书签补查。':
        s.mode==='solo'?'现在只准留个人稿。':'如仍需交件，按现在的约定重新取数、核稿。'
      return record(s,'send',result+'书签没动。'+next)
    }
    record(s,'send',result+'仍待核对。查渠道的原单，暂不重送。')
  }
  function deskAction(s,k,v){
    const quick=t=>record(s,'setup',t),tell=t=>record(s,'read',t),send=t=>record(s,'send',t)
    const free=()=>{s.file=null;s.checked=false}
    if(['mode','env','cut','care'].includes(k)){
      const old=s.file
      s[k]=v;s.preview=false
      free()
      const rule=k==='env'||k==='mode'
      const words=rule?modeLine(s)+'。'+(schedule(s)||''):'下次取数用「'+cuts[s.cut]+'」，客服设为「'+care[s.care]+'」。'
      return (rule?quick:tell)(words+(old?'原稿已撤下，请重新取数。':''))
    }
    if(k==='preview'){
      s.preview=!s.preview
      return quick(s.preview?'只看 11 月 26 日样本。正式草稿、书签和投递记录不变。':'已收起预演，正式记录没动。')
    }
    if(k==='skip'){
      if(s.skipped||locked(s)||!s.live)return
      s.skipped=true;s.preview=false;free()
      const f=s.lastRead
      s.notes.push(dates[s.week]+' · 林岚登记。'+stopLine(s)+'书签未动。'+
        (readHere(s)?'当时取回 '+ids(f.received)+'。'+heading(f)+issueNote(f)+s.lastCheck:''))
      return quick(schedule(s))
    }
    if(k==='run'){
      s.preview=false
      if(locked(s))return tell('本期已经提交，原稿封存，不能改写。')
      if(schedule(s))return tell(schedule(s))
      s.counter++
      s.file=collect(s)
      s.lastRead=copy(s.file);s.lastCheck=''
      s.checked=false
      const f=s.file
      return tell(`${fileName(f)}。取回 ${f.received.length} 条，${heading(f)}${f.gap?'起点有缺口。':''}${f.partial?'客服还没核完。':''}${pending(s)?'这是对账草稿，上一期的结果仍待核。':''}`)
    }
    if(k==='pin'){
      if(!s.file)return tell('先取数写一版草稿。')
      s.pin=copy(s.file)
      return tell('已留下这一版的日期和编号。换个取数起点，再取一次。')
    }
    if(k==='fresh'){
      s.fresh=v;s.checked=false
      return record(s,'verify','交件前又收到消息。先把本版的行动提醒核一遍。')
    }
    if(k==='check'){
      if(locked(s))return record(s,'verify','已提交的原文不能随新消息改动。')
      if(!s.file)return record(s,'verify','还没有这期的草稿。先在上一节取数。')
      s.checked=true
      s.lastCheck='当时的复核意见　'+revision(s.file,s.fresh)
      return record(s,'verify',revision(s.file,s.fresh))
    }
    if(k==='post')return dispatch(s)
    if(k==='lost'&&last(s)?.stage==='posting'){
      last(s).stage='maybe posted'
      last(s).history.push('回执中断。记 maybe posted。')
      return send('回执中断。还不知道渠道是否接收。交付账本和两处书签都保留原样。')
    }
    if(k==='hit'&&last(s)?.stage==='posting')return confirm(s,last(s),false)
    if(k==='reply'){
      s.reply=v
      return send('准备按 '+last(s).id+' 查原件。还没有把这份材料写入记录。')
    }
    if(k==='audit'&&last(s)?.stage==='maybe posted')return investigate(s)
    if(k==='stop'){
      s.live=!s.live;s.mode='solo';s.preview=false
      if(!locked(s)&&s.file){s.notes.push(fileName(s.file)+' 只存个人记录。'+heading(s.file));free()}
      const note=s.live?'已恢复，默认仅留个人稿。不会补发停用期的旧稿。':'后续排程与群发授权已停。'
      s.notes.push(dates[s.week]+' · '+note)
      return send(note+(pending(s)?last(s).id+' 已提交，仍要查结果。':'已有记录保留。'))
    }
    if(k==='next'&&s.week===0){
      if(!s.file&&!s.skipped&&!schedule(s)&&!last(s))return send('先取一次本期记录，或登记跳过本期。')
      if(!locked(s)&&!s.skipped)s.notes.push(s.file?fileName(s.file)+' 未交付。':dates[s.week]+' · '+(schedule(s)||'未交付。'))
      s.week=1;s.preview=false;s.skipped=false;free()
      s.care='all'
      s.change='12 月 10 日的排程没有延误，假设客服已恢复。能否开跑仍按现行约定。'
      return send('已翻到 12 月 10 日。'+(schedule(s)|| (pending(s)?'前期回执待核，只能先看对账草稿。':'从取数处查本期和漏项。')))
    }
  }
  function deskPages(){
    const s=freshDesk()
    return `<section id="qw-clock">
      <h2>晚了十七小时，该往回查几天？</h2>
      <p class="ft-intro">另接一条已经结清到 11 月 26 日的委托。12 月 3 日周四 16 点该出的复盘，拖到周五 9 点才开跑。上期全国底账已核，负责人临时筛了华东，自己点过一次发送。散会前她说「以后每周都这么来」。</p>
      <p>你接手这条规则。先看清下周让谁跑、算到几点，再定什么情况只留草稿。再试两次，一次查开跑前七天，另一次按书签查到周四。即便取回的条数相同，会上还会讨论同一批问题吗？</p>
      ${trial('desk','试用规则与两次查询',`
        <div class="qw-mast"><b id="qw-date">12 月 3 日</b><span>全国 · 试用版 3.2</span></div>
        <dl class="qw-spec">
          ${entry('结账','上海时间，上周四 16 点之后到本周四 16 点。')}
          ${entry('执行','项目账号，读工单和客服回访。看板只用来确认试用资格。')}
          ${entry('范围','固定 3.2。上周的临时地区筛选不带过来。')}
          ${entry('投递','群发仅限试用复盘群，需有后台脱敏检查。')}
        </dl>
        <div class="qw-fields">${select('mode','以后每周如何交稿',modes)}${select('env','后台开工条件',hosts)}</div>
        ${row(button('preview','预演 11 月 26 日样本'),button('skip','跳过这期'))}
        ${status('setup-note')}
        <div class="qw-paper" id="qw-sample-card" hidden>
          <b>预演 · 11 月 26 日样本</b>
          <p>本例样本里，华东、华北各有一张试用工单。临时筛选时只见华东 1 张，按新规则看全国有 2 张。</p>
          <p>这张只演示地区范围，不读取本周数据，不投递，不记录进度。</p>
        </div>
        <h3 id="qw-work" tabindex="-1">把查到的和该算的摊在一起</h3>
        <p id="qw-guide">周四 16 点封账，周五 09 点开跑。两处都已交清到 11 月 26 日 16 点。</p>
        <div class="qw-fields">${select('cut','取数办法',cuts)}${select('care','本次客服记录',care)}</div>
        ${row(main('run','取数写一版'),button('pin','留下这版对照'))}
        ${status('read-note')}
        <div id="qw-picture"></div>
        <div id="qw-file"></div>
        <div id="qw-compare" tabindex="-1"></div>
        <p class="ft-note">回访按新到旧翻页，另有不计入的日常回访。若只读首页，这次读到的投诉只能当线索。本例约定，整份来源读完再列入正式数字。</p>
        ${row(button('to-proof','拿本期草稿去核对','ft-text'))}
        ${controls('desk','从 12 月 3 日重来')}
        ${status('desk-restored')}`)}
      <p>本章完整稿（§8.1）的规则卡按周一到开跑时统计。这里为了让两期首尾相接，改用相邻两个周四封账。起点归上一期，终点归这一期。排程用哪个时区，报告里「昨天」指哪一天，都要告诉接班人。</p>
      <p>若按滚动七天取数，晚到时开头会少一段，下期恢复准时又可能读到重复记录。另一种办法是先从各处上次确认的位置补齐，再按事件实际发生的时间放回对应期次。这样能指出哪一条是补录，也能看见刚过截止就出现的新问题。</p>
      <h3>换成后台账号，原来的检查还在吗？</h3>
      <p>2026 年 12 月，Anthropic 列过三种 Claude Code 入口。仓库里同一条规则，换一个入口就可能不再生效。</p>
      <figure class="qw-matrix">
        <div><b>入口</b><b>仓库拒绝规则和 Hook</b><b>PR 上的 CI</b></div>
        <div><span>本机</span><span>读取</span><span>运行</span></div>
        <div><span>单仓云会话</span><span>读取</span><span>运行</span></div>
        <div><span>云端 Project 线程</span><strong>不读取</strong><span>运行</span></div>
        <figcaption>按 <a href="#source/Anth-23/s2-5">Anth-23</a>〈Check what a thread gets from your repo〉一节原表摘录；个人设置留在本机见原文〈Limit what can leave the machine〉一节。表里说的 CI 是项目本来配置好的检查。</figcaption>
      </figure>
      <p>写下「外发前会脱敏」以后，我还会找一份后台实际执行的记录。上面的项目账号和脱敏约定是本例的设计。若平台能证明各入口都有等效检查，就不必把同一条规则抄到每个窗口。</p>
      ${sources(own(1,'产品 §8.1 · 每周确认卡'),['source/Anth-23/s2-5','三种入口原表'],['source/Anth-26/s2-4','每次运行重读偏好'])}
    </section>
    <section id="qw-proof">
      <h2>这份稿交出去，下周从哪里读？</h2>
      <p>接上面的委托。取数后，统计表回答「当时发生过几件事」，行动提醒回答「现在还要找谁」。核稿前让一张工单结案，看看哪一行会消失。</p>
      ${trial('desk','核稿、投递与两期书签',`
        <div id="qw-current" tabindex="-1"></div>
        ${row(button('to-work','回到取数处','ft-text'))}
        <div id="qw-before">
          <div id="qw-latest">${select('fresh','临交件时，T28 怎么了',freshness)}</div>
          ${row(button('check','复核当前待办'),main('post','按规则提交'))}
          ${status('verify-note')}
        </div>
        <div id="qw-current-slip" class="qw-slip"></div>
        <div id="qw-channel" hidden>${row(button('hit','收到完整回执'),button('lost','回执中断'))}</div>
        <div id="qw-investigate" hidden>${row(select('reply','渠道能给哪份材料',replies),main('audit','查原件'))}</div>
        ${status('send-note')}
        <div id="qw-marks">${receiptStrip(s)}</div>
        <div id="qw-balance"></div>
        <details id="qw-trail"><summary>核对每一次尝试和规则变更</summary><div id="qw-attempts"></div></details>
        ${row(button('stop','停用后续排程'),main('next','翻到 12 月 10 日'))}
        ${status('move-note')}
        ${row(button('to-rule','调整授权或后台条件','ft-text'))}
        ${controls('delivery','两期一起重来')}
        ${status('delivery-restored')}`)}
      <p class="ft-note">上面两节共用一本账。只演练一个提交者。翻到下一期时，假定客服恢复。你可以换回缺页或断连。已提交的稿按当时的版号封存，停用只影响后续执行，不撤回在途请求。</p>
      <h3>找到群里那条消息以前</h3>
      <p>2026 年 10 月的 Anthropic 样例按纽约时间在周一到周五向一个 Slack 频道发简报。它先查当天标题，准备提交时记 <code>posting</code>。成功标记和消息时间戳都到了才记 <code>posted</code>。结果不明先写 <code>maybe posted</code>，已报告清单和各处书签都不动。收到确认只能证明渠道接收，不能说每位读者都看过。</p>
      <p>样例用各来源最新读到的条目时间作书签，某处读不到就注明缺项。本练习另假定来源能出具读完一个时段的证明，交付后只把完整来源结到期末。就算提前读到下一期，也要把那一段留给下一次。若来源会补写旧日期的记录，仅靠时间仍会漏，得保留稳定编号，回查重叠期再去重。</p>
      <p>书签和偏好也要分开。用户指定读谁、投给谁、何时停。每次重新读这些约定，Agent 只写自己的进度和修改建议。这样能保住规则原文。错误的笔记仍可能带偏下一期，涉及行动的状态还要回原单核实。</p>
      ${sources(['source/Anth-26/s2-3','原简报的查重、复核和回执'],['source/Anth-26/s6','不确定性和同时提交的风险'],own(3,'产品 §8.3 · 丢回执怎么办'))}
      <h3>停用以后的最后一张单</h3>
      <p>OpenAI 的 Symphony 规范有个很实用的次序。每轮先核在途工单，再看能不能派新活。查明工单已经退出活动范围就停下来。仅仅刷新失败，原有工作还会继续，留到下轮再核。</p>
      <p>借到复盘产品里，我会把三个决定分开。看板归档了，还要不要再排下周？上一份已交渠道，谁去追回执？负责人休假回来，哪几条旧事值得放在下一份补录里？重新登录只能证明身份恢复。除非用户另有约定，我不会把积下的几份旧周报连续发出去。</p>
      <p>这套练习允许渠道出具「这次肯定没收」的终单。真实渠道若只有一张暂时搜不到的消息列表，就没有这个结论。两个任务也可能同时查重又同时提交。遇到这种环境，不能把一张标题清单当成绝不会重复的保证。</p>
      ${sources(['source/OAI-06/s2-6','Symphony 的派工与复核'],['learn/2/1/sec-1-3','工程 · 在途请求怎样恢复'],['learn/1/9/sec-9-1','下一章 · 哪条要先给人看'])}
    </section>`
  }
  const scenes={
    south:{name:'南场',hour:8,kind:'elsewhere',doc:'D46 · 第 1 版 · 南场库，接收号 72。'},
    west:{name:'西场',hour:7,kind:'yes',doc:'D47 · 第 2 版 · 西场库，接收号 84。'},
    east:{name:'东场',hour:9,kind:'no',doc:'D47 · 第 2 版 · 东场库，拒收终单。此前请求已结束，未入库。'}
  }
  const returns=[
    ['琴架','12/07 00:00',0],['鼓架','12/13 23:58',10078],['灯架','12/14 00:00',10080],['谱架','12/14 00:02',10082]
  ]
  const jobs={'':'选后续动作',wait:'保留待核，查原件',post:'复核后交一份',note:'记下接收号，结束',ask:'登记撤权，结束核单'}
  const evidence={'':'挑一项依据',report:'交班话和库房回联',slip:'库房回联和交单存根',list:'归还票和交单存根',count:'本期票数和库房回联'}
  const options={'':'选一项变化',notice:'晚到一张群聊截图',expire:'领队现在撤销补交许可',paper:'取得更正后的库房回联',clock:'接班人晚到两小时'}
  const startStage=()=>({scene:'south',picks:[],job:'',cite:'',report:'',done:false,swap:'',revision:'',verdict:'',trials:[]})
  function marked(s){
    const begin=(scenes[s.scene].hour-8)*60
    return returns.map((a,i)=>a[2]>begin&&a[2]<=10080+begin?i:-1).filter(i=>i>=0)
  }
  const decision={elsewhere:'wait',yes:'note',no:'post'}
  function firstStage(s){
    const scene=scenes[s.scene]
    if(!s.job||!s.cite)return '先给库房一条意见，还要写明依据。'
    const correct=marked(s)
    const mismatch=returns.findIndex((r,i)=>s.picks.includes(i)!==correct.includes(i))
    const job=s.job===decision[scene.kind],doc=s.cite==='slip'
    if(mismatch!==-1){
      const [name,time]=returns[mismatch]
      return (job?'交单处理方向可以保留。':'')+name+'这张仍需核对。库房写的是 '+time+' UTC，换到上海再比较两个周一的边界。'
    }
    if(!job){
      const mistakes={
        wait:scene.kind==='yes'?'西场的接收回联已有编号。还缺哪项核实？':'东场已有拒收终单。还需要等这笔旧请求吗？',post:'如果库房早已接收，再交一次就多了一张单。',
        note:'对一下库房回联，能给这个动作填上接收号吗？',ask:'交班前到底有没有人撤过补交许可？'
      }
      return '归期对了。'+(doc?'两张记录也找对了。':'')+mistakes[s.job]
    }
    if(!doc)return '归期和处理方向都对。'+({report:'只有交班话，能确认本期要找的是哪张单吗？',list:'归还票证明器材回来了，存根证明提交过。谁能证明库房有没有接收？',count:'两张单总数相同，可能属于两次不同的提交。'})[s.cite]
    s.done=true
    const why={elsewhere:'旧版 D46 有回联，本版 D47 仍无定论。',yes:'D47 与接收号 84 相符。',no:'终单排除了旧件入库，补交许可仍在。'}
    return scene.name+'，本期收 '+joined(correct.map(i=>returns[i][0]))+'。'+why[scene.kind]+jobs[s.job]+'。'
  }
  function reissue(s){
    const scene=scenes[s.scene]
    if(s.swap==='paper')return scene.kind==='yes'?'库房更正，84 属于 D46。D47 的记录还在找。':
      scene.kind==='no'?'原来那张拒收单勾错了版次。库房正式更正，拒收的是 D46，D47 还没查到。':
        '库房补了一张正式回联。南场库接收 D47 第 2 版，接收号 91。'
    return {notice:'有人发来一张「已提交」的截屏，看不到库房的接收结果。',expire:'补交许可现在撤销。仍可查询旧单、补登记。',clock:'领队已将核对时间延后两小时。统计时区、封账时间和补交许可都没变。'}[s.swap]||''
  }
  function stageAction(s,k,v){
    if(k==='scene'){Object.assign(s,startStage(),{scene:v});return}
    if(k==='judge'){
      s.report=firstStage(s)
      return
    }
    if(k==='swap'||k==='revision'){
      s[k]=v
      if(k==='swap')s.revision=''
      s.verdict=''
      return
    }
    if(k==='again'){
      if(!s.swap||!s.revision){s.verdict='先换一张记录，再预测该做什么。';return}
      const {kind}=scenes[s.scene]
      const job=s.swap==='paper'?(kind==='elsewhere'?'note':'wait'):s.swap==='expire'&&kind==='no'?'ask':s.job
      if(s.revision!==job){
        const old={elsewhere:'收到的是 D46 的回联，不能证明 D47 的去向。',yes:'D47 已有接收号 84。',no:'D47 已有拒收终单，旧件没有入库。'}[kind]
        const changed=s.swap==='paper'?{
          elsewhere:'补的回联有新编号。对一下版次与场地，D47 的去向还不明吗？',
          yes:'原来填写的 84 改属 D46。还能把它填在 D47 名下吗？',
          no:'拒收单改属 D46。它还能排除 D47 已被接收吗？'
        }[kind]:s.swap==='expire'?old+{
          elsewhere:'撤回的是再交一次的许可。对旧件的查询也被撤销了吗？',
          yes:'撤销补交许可，会取消原来入库的事实吗？',
          no:'补交许可也已经撤销，不能再投递。你选的动作能否同时尊重终单和现在的许可？'
        }[kind]:old+(s.swap==='notice'?'截屏只记了提交，提供了新的接收凭证吗？':'核对延后，封账、回联和授权有哪项跟着变了？')
        s.verdict='你选了「'+jobs[s.revision]+'」。'+changed
        return
      }
      const text=options[s.swap]+'。'+jobs[job]+'。'+(job===s.job?'处理不变，再找一个能改判的条件。':'这次需要改判。原交班单仍按当时的证据留存。')
      s.verdict=text
      if(!s.trials.includes(text))s.trials.push(text)
      return
    }
    if(k.startsWith('pick-')){
      const i=+k.at(-1)
      s.picks=s.picks.filter(x=>x!==i)
      if(v)s.picks.push(i)
    }else s[k]=v
    Object.assign(s,{report:'',done:false,swap:'',revision:'',verdict:'',trials:[]})
  }
  function theatre(s){
    const m=scenes[s.scene]
    return `<p><b>${m.name} · 上海时间</b>　12 月 7 日周一 ${m.hour} 点之后，到 14 日周一 ${m.hour} 点整，含终点。</p>
      <dl class="qw-spec">
        ${entry('交班话','「表已经交出去了，应该好了。」')}
        ${entry('存根','D47 · 第 2 版 · '+m.name+'库，已提交，回执中断。')}
        ${entry('库房回联',m.doc)}
      </dl>`
  }
  function stagePage(){
    return `<section id="qw-stage">
      <h2>巡演团还了几件器材？</h2>
      <p class="ft-intro">剧团每周交一份归还清单。各场封账时间不同。换你接班，先用原票还原本期清单，再判断还要不要交一次。领队只授权在库房明确拒收后，复核本期原单并补交一次。</p>
      ${trial('stage','巡演器材的返还与交单',`
        ${select('scene','哪一场的交班单',Object.fromEntries(Object.entries(scenes).map(([k,x])=>[k,x.name])))}
        <div id="qw-theatre">${theatre(startStage())}</div>
        <fieldset id="qw-tickets"><legend>勾出本期归还的器材。票上全是 UTC，上海快 8 小时。</legend>
          ${returns.map(([name,time],i)=>`<label><input type="checkbox" data-qw="pick-${i}" id="qw-pick-${i}"><b>${name}</b><time>${time}</time></label>`).join('')}
        </fieldset>
        <div class="qw-fields">${select('job','现在怎么处理 D47',jobs)}${select('cite','用什么证明这次交单的结果',evidence)}</div>
        ${row(main('judge','留一张交班单'))}
        ${status('result')}
        <div id="qw-replay" hidden>
          <h3>什么会让你改签？</h3><p>每次从刚才那一刻重新推演。回改原单会清掉推演，撤回一步可以找回。</p>
          ${select('swap','只换一件事',options)}
          <p id="qw-difference"></p>
          ${row(select('revision','这一次怎么处理',jobs),main('again','核对改签'))}
          ${status('verdict')}
          <ol id="qw-revisions" class="qw-list"></ol>
        </div>
        ${controls('stage','重排巡演单')}
        ${status('stage-restored')}`)}
      <p>回到自己常收的那一份周报，挑一条「没有变化」。请接班人找出这句话成立的时间范围、最后查完的来源、上一份真正交到的版本。若三样东西散在不同地方，下一版界面就从最难找到的那一项改起。</p>
      ${sources(own(2,'产品 §8.2 · 按哪一天算'),own(3,'产品 §8.3 · 确认到哪一步'))}
    </section>`
  }
  function mount(host){
    const get=k=>host.querySelector('#qw-'+k)
    const put=(k,v)=>{if(get(k).innerHTML!==v)get(k).innerHTML=v}
    const say=(k,v)=>{if(get(k).textContent!==v)get(k).textContent=v}
    const show=(k,b)=>{get(k).hidden=!b}
    const block=(k,b)=>{get(k).disabled=!!b}
    const selectAll=(s,...fields)=>fields.forEach(k=>{if(get(k).value!==s[k])get(k).value=s[k]})
    const list=(k,a)=>put(k,a.map(t=>`<li>${t}</li>`).join(''))
    function drawMail(s){
      selectAll(s,'sample','route')
      put('calendar',calendars(s))
      show('guesses',!s.guess);show('log',s.guess)
      say('pred',s.guess?'你最初选了「'+guesses[s.guess]+'」。只看群记录，即使猜中了，也还缺两次核对的依据。现在按底单处理 26 日。':'')
      say('glance',s.guess?'26 日 · '+runs[s.sample][1]+'。'+runs[s.sample][2]:'')
      say('mail-reply',s.answer)
      list('archive',s.archive.map(a=>a.text))
    }
    function drawStage(s){
      selectAll(s,'scene','job','cite','swap','revision')
      returns.forEach((r,i)=>{get('pick-'+i).checked=s.picks.includes(i)})
      put('theatre',theatre(s));say('result',s.report)
      show('replay',s.done);block('judge',s.done)
      say('difference',reissue(s));say('verdict',s.verdict)
      list('revisions',s.trials)
    }
    function drawDesk(s){
      const a=last(s),f=s.file,closed=locked(s)
      selectAll(s,'mode','env','cut','care','fresh','reply')
      ;['mode','env','care','cut'].forEach(k=>block(k,closed||!s.live||s.skipped))
      block('skip',closed||!s.live||s.skipped)
      say('skip',readHere(s)?'停止本期投递':'跳过这期')
      block('run',closed||!s.live||s.skipped)
      block('pin',!f)
      say('date',dates[s.week]+(s.skipped?(readHere(s)?' · 已停止投递':' · 已跳过'):!s.live?' · 停用中':closed?' · 已封存':''))
      say('preview',s.preview?'收起样本':'预演 11 月 26 日样本')
      show('sample-card',s.preview)
      const guide=s.change||'周四 16 点封账，周五 09 点开跑。两处都已交清到 11 月 26 日 16 点。'
      say('guide',guide+(s.week||s.marks.t||s.marks.c?'当前工单书签 '+times[s.marks.t]+'，客服书签 '+times[s.marks.c]+'。':''))
      put('picture',f?plot(s,f):'');put('file',chart(s))
      put('compare',compare(s));show('compare',s.pin)
      const nowTitle=f?fileName(f)+' · '+(closed?'封存稿':pending(s)?'对账草稿':'个人稿'):dates[s.week]+' · 没有草稿'
      put('current',`<b>${nowTitle}</b><p>${modeLine(s)}。</p>`+(f?`<p>${heading(f)} ${issueNote(f)}</p>`:
        `<p>${schedule(s)||'在上一节取数，稿件就会出现在这里。'}</p>`))
      show('latest',f?.usable.some(r=>r.id==='T28')&&!closed)
      block('check',!f||closed)
      say('post',closed?(pending(s)?'再次尝试提交':'再交这一期'):'按规则提交')
      put('current-slip',a?`<b>${a.week!==s.week?'上期提交':'这次提交'} · ${stamp(a)}</b>
        <p>${modes[a.file.mode]}。${a.stage==='posting'?'已提交，等回执':a.stage==='maybe posted'?'待核对 · maybe posted':a.stage==='posted'?'已接收 · '+a.msg+'，未核实读者是否看过':'已确认拒收'}。</p>`:'')
      show('current-slip',a)
      show('channel',a?.stage==='posting')
      show('investigate',a?.stage==='maybe posted')
      put('marks',receiptStrip(s))
      put('balance',s.ledger.length?`<ol class="qw-list">${s.ledger.map(t=>`<li>${t}</li>`).join('')}</ol>`:'<p>这两期还没有可以登记的接收凭证。</p>')
      put('attempts',s.attempts.map(item=>`<div class="qw-slip"><b>${stamp(item)}</b>
        <p>${modes[item.file.mode]}。${heading(item.file)}${issueNote(item.file,false)}</p>
        <p>${item.verdict}</p><ol>${item.history.map(x=>`<li>${x}</li>`).join('')}</ol></div>`).join('')+
        (s.notes.length?`<ul>${s.notes.map(x=>`<li>${x}</li>`).join('')}</ul>`:'')+
        (!s.attempts.length&&!s.notes.length?'尚无提交和排程变更。':''))
      block('next',s.week===1)
      say('next',s.week?'已在 12 月 10 日':'翻到 12 月 10 日')
      say('stop',s.live?'停用后续排程':'恢复后续排程')
      for(const area of ['setup','read','verify','send','move'])say(area+'-note',s.where===area?s.notice:'')
      if(s.checked&&f&&s.where!=='verify')say('verify-note',revision(f,s.fresh))
    }
    function focusOn(el,force=false){
      if(!el||el.closest('[hidden]')||el.disabled)return
      if(host.ownerDocument.activeElement!==el)el.focus({preventScroll:true})
      const r=el.getBoundingClientRect()
      if(force||r.top<116||r.bottom>window.innerHeight-12){
        el.scrollIntoView({block:r.height>window.innerHeight-156?'start':'center',inline:'nearest'})
      }
    }
    function feedback(el,output){
      if(!output||!output.textContent||output.closest('[hidden]'))return focusOn(el)
      const rect=output.getBoundingClientRect(),first=el.getBoundingClientRect()
      if(el.disabled||el.closest('[hidden]')||rect.top<116||rect.bottom>window.innerHeight-12||first.top<116||first.bottom>window.innerHeight-12)focusOn(output,true)
      else focusOn(el)
    }
    function bind(name,initial,action,draw,start){
      const boards=[...host.querySelectorAll('[data-qw-lab="'+name+'"]')]
      const keys=name==='desk'?['desk','delivery']:[name]
      let cur=initial()
      const past=[]
      const undoState=()=>keys.forEach(key=>block(key+'-undo',!past.length))
      function dispatchEvent(e){
        const node=e.target.closest(e.type==='click'?'button[data-qw]':'input[data-qw],select[data-qw]')
        if(!node||node.disabled||node.closest('[hidden]')||!e.currentTarget.contains(node))return
        const k=node.dataset.qw,selecting=node.tagName==='SELECT'
        if(selecting&&node.selectedIndex<0){node.value=cur[k];return}
        if(k.startsWith('to-')){
          const nav={'to-rule':'date','to-work':'work','to-proof':'current'}
          return focusOn(get(nav[k]),true)
        }
        const area=k.split('-')[0],reset=k.endsWith('-reset'),undo=k.endsWith('-undo')
        let origin
        keys.forEach(key=>say(key+'-restored',''))
        if(reset){
          past.length=0;cur=initial()
          boards.forEach(b=>b.querySelectorAll('details').forEach(d=>{d.open=false}))
        }else if(undo){
          if(!past.length)return
          const previous=past.pop();cur=previous.data;origin=get(previous.key)
        }else{
          const v=node.type==='checkbox'?node.checked:node.value
          if(selecting&&cur[k]===v)return
          const next=copy(cur)
          action(next,k,v)
          if(k==='stop'||k==='next')next.where='move'
          if(JSON.stringify(next)!==JSON.stringify(cur)){
            past.push({key:k,data:cur})
            cur=next
          }
        }
        draw(cur);undoState()
        if(reset||undo){
          say(area+'-restored',reset?(name==='desk'?'两期已重置，回到 12 月 3 日。':'本节已重置。'):'已退回一步。')
          return focusOn(undo&&origin&&!origin.disabled&&!origin.closest('[hidden]')?origin:get(start),true)
        }
        if(k.startsWith('guess-'))return focusOn(get('calendar'),true)
        if(k==='judge'&&cur.done)return focusOn(get('result'),true)
        if(k==='pin'&&cur.pin)return focusOn(get('compare'),true)
        if(k==='sample'||k==='scene'){
          const card=get(k==='scene'?'theatre':'calendar')
          if(card.getBoundingClientRect().top<116)node.scrollIntoView({block:'center',inline:'nearest'})
          return
        }
        if(selecting||node.type==='checkbox')return
        const reply=name==='desk'?cur.where+'-note':name==='mail'?'mail-reply':k==='again'?'verdict':'result'
        feedback(node,get(reply))
      }
      boards.forEach(b=>{
        b.addEventListener('click',dispatchEvent)
        b.addEventListener('change',dispatchEvent)
      })
      draw(cur);undoState()
    }
    for(const key of ['date','calendar','theatre'])get(key).tabIndex=-1
    bind('mail',initialMail,actMail,drawMail,'guess-both')
    bind('desk',freshDesk,deskAction,drawDesk,'mode')
    bind('stage',startStage,stageAction,drawStage,'scene')
  }
  window.studyFeatures['1-8']={
    title:'两个周四，复盘群里为什么都没消息？',menu,
    render(){return mailPage()+deskPages()+stagePage()},mount
  }
})()
