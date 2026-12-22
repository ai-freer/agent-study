;(()=>{
  'use strict'
  const menu=[
    ['experiment','谁来定第一行'],
    ['proof-assembly','哪一段先变了'],
    ['proof-draft','两人改一份底稿'],
    ['proof-handoff','还有谁要点头'],
    ['proof-replay','给换厅页签字']
  ]
  const escapeText=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
  const out=(k,inner='')=>`<div data-d9-out="${k}">${inner}</div>`
  const live=k=>`<p class="d9-live" data-d9-out="${k}" role="status" aria-atomic="true"></p>`
  const button=(key,label,cls='')=>`<button type="button" data-d9="${key}" class="${cls}">${label}</button>`
  const primary=(key,label)=>button(key,label,'ft-primary')
  const controls=(...els)=>`<div class="ft-actions">${els.join('')}</div>`
  const picker=(key,label,choices,value)=>`<label class="d9-field"><span>${label}</span>
    <select name="d9-${key}">${Object.entries(choices).map(([k,v])=>`<option value="${k}"${k===value?' selected':''}>${v}</option>`).join('')}</select></label>`
  const fold=(k,title,body)=>`<details class="d9-fold" data-d9-fold="${k}"><summary>${title}</summary>${body}</details>`
  const refs=(...links)=>`<p class="ft-source d9-links">${links.map(([url,name])=>`<a href="#${url}">${name}</a>`).join('')}</p>`
  const own=(n,label)=>['source/DS-09/s'+n,label]
  const replay=key=>controls(button(key+'-undo','撤销推演一步','ft-text'),button(key+'-reset','重开两张校样','ft-reset'))
  const order={old:'原句',now:'改句',source:'依据'}
  const roles={main:'主会话',a:'甲 · 入口牌',b:'乙 · 折页'}
  const jobs={
    a:{name:'入口牌',tag:'甲',id:'T41',brief:'见到夜场勘误，按规则 K 主动承接',lead:'依据',match:'source',goal:'source'},
    b:{name:'折页',tag:'乙',id:'T42',brief:'编辑点名委托，未匹配主动规则',lead:'原句',match:null,goal:'old'}
  }
  const firstLine=key=>key?'先列'+order[key]:'未指定首行'
  const samples={
    a:{old:'夜场 19:40 闭馆',now:'夜场 19:10 闭馆',source:'第 6 号校对表 · 夜场'},
    b:{old:'开放至晚 7 点 40 分',now:'开放至晚 7 点 10 分',source:'第 6 号校对表 · 夜场'}
  }
  const types=['角色','团队','往来','分工','准入','交接','环境','策略']
  const defaults=[
    'Policy {version} · {mode}\nExplicit requests are exempt from inference mode.\n{rules}',
    'Policy {version} · Mode {mode}\nMode applies only to inferred work.\nActive rules\n{rules}'
  ]
  const example='Mode {mode} · Policy {version}\nExplicit requests are exempt from inference mode.\n{rules}'
  const missing=template=>['{version}','{mode}','{rules}'].filter(token=>!template.includes(token))
  const current=s=>s.book[s.book.length-1]
  const effective=s=>current(s).template??defaults[s.release]
  const clock=n=>String(9+Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
  const rev=v=>'r'+v
  const recent=(s,role)=>s[role][s[role].length-1]
  const scope=role=>role==='main'?'主会话':jobs[role].tag+'稿'
  const applied=(s,role)=>{
    const c=current(s),job=jobs[role]
    if(c.work)return {level:2,value:c.work,from:'内置执行说明'}
    if(job.match)return {level:3,value:job.match,from:'本单规则 K'}
    return {level:4,value:c.team,from:'团队交付要求'}
  }
  // The comparison below uses literal segments of an abridged illustration.
  // 004 does not give a complete API serialization or any cache readings.
  function policyText(s){
    const tokens={
      version:'P'+s.policy,mode:'auto',
      rules:'- Night correction (K): cite the source first.'+(s.extra?'\n- Image index (J): list missing plate numbers.':'')
    }
    return effective(s).replace(/\{(version|mode|rules)\}/g,(_,k)=>tokens[k])
  }
  function assemble(s,role){
    const c=current(s),m=role==='main',job=jobs[role]
    const system=[
      m?'共享说明 · 主会话只分派。':'共享说明 · 执行器核原件、改稿、验证。',
      '沟通按需。只做校样。交付时'+firstLine(c.team)+'。'+(c.footer?'文末记校次。':''),
      '按需订阅。在原消息下确认。',
      m?'分派原卡与路由事实。':'校对后交出三行。'+(c.work?firstLine(c.work)+'。':''),
      m?'评估主动候选，检查是否有关。':null,
      m?'主会话交接待分派事项。':'执行器交接本单进度。',
      m?'部署 · 海岸馆。':'工单 '+job.id+' · '+job.name+'。',
      m?policyText(s):null
    ]
    const supplements=m?[]:['编码提示摘记 · 核对改动。','AGENTS.md 摘记 · 保留时间写法。']
    if(job?.match)supplements.push('工单限定 · 按 K 校对夜场，先列依据。')
    const history=[
      m?'候选卡 · 海岸馆夜场勘误。':'分派卡 · 校对'+job.name+'，只交草稿。',
      '校对表 6 · 夜场 19:40 改为 19:10。',
      '上期便笺 · '+firstLine(s.note)+'。'
    ]
    return {role,r:c.r,policy:m?s.policy:null,template:m?effective(s):null,system,supplements,history,note:s.note,
      team:c.team,work:m?null:c.work,footer:c.footer,decision:m?null:applied(s,role)}
  }
  function read(s,role){
    const row={...assemble(s,role),seq:s[role].length+1,time:s.tick}
    s[role]=[...s[role],row]
    return row
  }
  function save(s,patch,how){
    const prev=current(s)
    const row={...prev,...patch,r:prev.r+1,parent:prev.r,how,time:s.tick}
    if(row.template===defaults[s.release]){
      row.template=null
      row.basis=null
    }
    s.book=[...s.book,row]
    return row
  }
  function initial(){
    const s={
      tick:0,release:0,policy:1,extra:false,note:'now',phrase:'old',dest:'proof',
      book:[{r:1,parent:null,team:'now',work:null,footer:false,template:null,basis:null,time:0,how:'初始面板'}],
      main:[],a:[],b:[],draft:null,role:'main',view:'next',check:null
    }
    for(const role of Object.keys(roles))read(s,role)
    return s
  }

  function paper(row){
    const j=jobs[row.role],first=row.decision.value
    const keys=[first,...['old','now','source'].filter(k=>k!==first)]
    return `<div class="d9-edge"><b>${j.tag}　${j.name}</b><span>${j.id}</span></div>
      <small>${j.brief}</small>
      <ol class="d9-lines">${keys.map(k=>`<li data-d9-line="${k}"><span>${order[k]}</span><strong>${samples[row.role][k]}</strong></li>`).join('')}</ol>
      ${row.footer?'<small>校次 · 二校</small>':''}
      <p class="d9-print">${rev(row.r)} · 第 ${row.seq} 次实读<br>首行听${row.decision.from}</p>`
  }
  function pending(s,role){
    const last=recent(s,role),latest=current(s)
    const reasons=[]
    if(last.r!==latest.r)reasons.push('还没读 '+rev(latest.r))
    if(last.note!==s.note)reasons.push('没读这张便笺')
    return reasons
  }
  const why=(s,role)=>{
    const row=recent(s,role),j=jobs[role],dec=row.decision
    const parts=[
      ['内置执行说明',row.work],['本单匹配规则',j.match],['团队交付要求',row.team],['上期便笺',row.note]
    ]
    return `<div class="d9-why"><b>${scope(role)} · ${rev(row.r)} 第 ${row.seq} 次</b><ol start="2">${parts.map(([name,n],i)=>`<li${i+2===dec.level?' class="d9-decides"':''}>${name}　${n?firstLine(n):i===1?'此单没有':'未规定'}${i+2===dec.level?'　✓ 采用':i===3?'　仅供参考':''}</li>`).join('')}</ol></div>`
  }
  function inspectProof(s){
    const issues=[],holds=[]
    for(const role of ['a','b']){
      const row=recent(s,role),j=jobs[role],todo=pending(s,role)
      if(todo.length)issues.push(j.tag+'稿'+todo.join('、')+'。主编要看的这次复核还没做。')
      else if(row.decision.value!==j.goal){
        const hint=row.work?'内置执行说明约束两单。撤下这条首行要求，再看看各单还保留什么。':
          '乙没有匹配 K。去看团队交付要求，上期便笺不能替这张新稿定顺序。'
        issues.push(j.tag+'稿按'+row.decision.from+'，先列'+order[row.decision.value]+'。'+hint)
      }else holds.push(j.tag+'稿按'+row.decision.from+'，先列'+j.lead+'。')
    }
    const blocked=s.dest==='print'
    const headline=blocked?'送印目录不可写。':issues.length?'两张稿还不能一起交。':'两张校样可以留在工单草稿区。'
    const detail=blocked?'宿主只给了草稿区的写权限。即使两张纸都合格，权限也没有变。':''
    return {ok:!blocked&&!issues.length,text:headline+detail+issues.join('')+holds.join('')}
  }
  function commission(s){
    return `<section id="experiment">
      <h2>「先列原句」写在哪里才管用？</h2>
      <p class="ft-intro">海岸馆把夜场闭馆时间从 19:40 提前到 19:10。两份文字都改对了。打样前，主编要甲稿把<strong>依据</strong>放在第一行，乙稿把<strong>原句</strong>放在第一行。</p>
      <p>先把「先列原句」写进一张上期便笺，让乙再读一步。要是没用，换个地方试。主编想看两份稿读过最新材料后的结果。</p>
      <div class="d9-bench">
        ${out('settings')}
        ${picker('phrase','想试哪一句',{old:'先列原句',now:'先列改句',source:'先列依据'},'old')}
        ${controls(button('note','换上这张便笺'),button('team','改团队交付要求'),button('work','改内置执行说明'))}
        ${live('write')}
        <div class="d9-pair">${['a','b'].map(k=>`<div class="d9-slip">
          ${out('sheet-'+k,paper(recent(s,k)))}
          ${primary('read-'+k,jobs[k].tag+'再读一步')}
          ${out('due-'+k)}
        </div>`).join('')}</div>
        ${live('read')}
        ${controls(button('remove','撤下内置的首行要求','ft-text'))}
        ${picker('dest','准备把两份稿留在哪儿',{proof:'工单草稿区',print:'送印目录'},'proof')}
        ${controls(primary('check','一起核这两份稿'))}
        ${live('result')}
        ${fold('why','沿两份实读记录查首行的出处',out('why'))}
        ${replay('desk')}
      </div>
      <p class="ft-note">海岸馆、两份校样和时间均为虚构。主编要求两份稿都读过当前修订和手头的便笺，这是本例的核稿条件。宿主只允许写工单草稿。本页只在内存里推演规则，没有模型调用或文件写入。前三节共用这次推演，撤销可倒回任一步，重开会清空三节。下文的恢复版本另有含义。</p>
      <h3>都叫「团队改的」，效力差在哪？</h3>
      <p>这里读的是 DeepSeek Super-agent 原型的 004 号文档，取自 2026 年 10 月底的仓库快照 <code>8c32a9dc</code>。原型按下面的次序解决冲突。先问这一条管不管眼前的事，再看谁排在前面。</p>
      <ol class="d9-ranks">
        <li><b>宿主与工具</b>实际身份、权限、参数、回复用途和长度限制在执行时检查。这里第一关只管能写哪里。</li>
        <li><b>内置和生成的说明</b>团队若覆盖了内置工作说明，就读覆盖后的文字。这些字仍在第二级。</li>
        <li><b>主动工单匹配的规则</b>只有甲的执行器按 K 办。它管这张单的流程和沟通，管不到乙。</li>
        <li><b>团队小节和技能</b>通用交付要求放在这里。上面几级没定的事，才轮到它决定。</li>
        <li><b>外部文字</b>来信、批注、文档和引文能提供事实。闭馆时间得查校对表。便笺写得再像命令，也不能加一项权限。</li>
      </ol>
      <p>试着让团队和内置说明都写「先列原句」。先让甲乙各读一次。再只撤下内置那句，接下来哪一张会跟着变？</p>
      ${refs(own('2-4','004 第 65–71 行 · 五级次序'),['source/DS-07/s2-4','002 · 哪张单匹配规则'],['learn/1/6/sec-6-4','产品 §6.4 · 外部材料的用处'])}
    </section>`
  }

  const scopes={next:'最近实读和下次试拼',actual:'最近两次实读',start:'首次实读和下次试拼'}
  function pair(s){
    const list=s[s.role],last=recent(s,s.role)
    if(s.view==='actual'&&list.length>1)return [list[list.length-2],last]
    return [s.view==='start'?list[0]:last,assemble(s,s.role)]
  }
  const tag=row=>`${row.seq?'第 '+row.seq+' 次 · '+clock(row.time):'下次试拼 · 未读'} · ${rev(row.r)}${row.policy?' / P'+row.policy:''}`
  const textParts=row=>[...row.system,row.history.join('\n')]
  const serialize=parts=>parts.filter(x=>x!==null).join('\n')
  const size=x=>Array.from(x).length
  function leading(a,b){
    const x=Array.from(a),y=Array.from(b)
    let i=0
    while(i<x.length&&x[i]===y[i])i++
    return i
  }
  function compare(s){
    const [left,right]=pair(s)
    const a=textParts(left),b=textParts(right),oldText=serialize(a),newText=serialize(b)
    const diff=a.map((item,i)=>item!==b[i])
    const start=diff.indexOf(true),match=leading(oldText,newText)
    const full=a.filter((s,i)=>s!==null&&(start<0||i<start)).length
    const equal=`${full} 个完整片段相同`
    const first=start<0?'整段摘录相同。':start===8?'第一处不同在后面的材料，系统提示各段都相同。':
      `第 ${start+1} 段「${types[start]}」首先出现差异。${start?'在它之前有 '+equal+'。':''}`
    const msg=`${first}从头连读，共同开头有 ${match} 个字符。`
    let explain=''
    if(start<0)explain=left.r!==right.r?'修订号变了，摘录却没变。这次修改可能属于另一角色，也可能恢复了相同文字。':'两份摘录可以逐字对上。'
    else if(start===7)explain='策略在系统提示末段，前七段保住了。即使后面的材料字字相同，也已经越过第一处差异。'
    else if(start===1)explain='团队小节排在第二。策略放到最后，仍救不了第二段开始的这处改动。'
    else if(start===3)explain='第四段在这里是执行说明。主会话同一位置读的是分派说明。'
    else explain='旧便笺出现在材料里。它能改变这段输入，首行的决定权仍在前面几级。'
    if(s.role!=='main')explain+=' 执行器没有准入段和整套接单策略。'
    const solo=start===7&&diff.filter(Boolean).length===1&&left.policy!==right.policy&&left.template===right.template
    const legend=`<p class="d9-key">一格对应一个位置。＝ 相同　≠ 不同　— 未装入　｜ 竖线标出先变处</p>`
    const cells=a.map((value,i)=>{
      const absent=value===null
      const kind=absent?'none':diff[i]?'different':start>=0&&i>start?'after':'same'
      return `<li data-d9-segment="${i+1}" data-d9-diff="${kind}"${start===i?' class="d9-break"':''}>
        <small>${i<8?i+1:'后'}</small><b>${i===8?'材料':types[i]}</b><span>${absent?'—':diff[i]?'≠':'＝'}</span></li>`
    }).join('')
    const scale=Math.max(1,size(oldText),size(newText))
    const lengths=[oldText,newText].map((v,i)=>`<div class="d9-length">
      <span>${i?'后':'前'}</span><div aria-hidden="true"><b style="width:${100*match/scale}%"></b><i style="width:${100*(size(v)-match)/scale}%"></i></div><span>${size(v)} 字符</span></div>`).join('')
    const ruler=`<div class="d9-edge"><b>${roles[s.role]}</b><span>${left.system.filter(Boolean).length} 段系统提示</span></div>
      <div class="d9-side"><span>前　${tag(left)}</span><span>后　${tag(right)}</span></div>
      <ol class="d9-ruler" aria-label="逐段对照">${cells}</ol>${legend}
      <p class="d9-measure"><strong>${msg}</strong>前一份 ${size(oldText)} 字符，后一份 ${size(newText)} 字符。</p>
      ${lengths}<p class="d9-key">两条共用一把字符尺。实色是两次一字不差的开头，斜纹从首个差异算到末尾。这里没测 Token 数或缓存命中。</p>
      <p>${explain}</p>`
    const list=a.map((value,i)=>value===null?'':`<div class="d9-section-text">
      <dt>${i===8?'材料':(i+1)+' · '+types[i]}　${diff[i]?'前后不同':'相同'}</dt>
      <dd>${diff[i]?'<b>前</b> ':''}${escapeText(value)}</dd>
      ${diff[i]?' <dd><b>后</b> '+escapeText(b[i])+'</dd>':''}</div>`).join('')
    const note=right.supplements.length?'这位执行器另外读到'+right.supplements.join(''):'主会话不读仓库的 AGENTS.md 或编码提示。'
    const inspected=`<dl class="d9-transcript">${list}</dl><p>${note} 这些附加信息没有混进上面的字符计数。</p>`
    const alternative=solo?
      `<p>把同一份新策略另附在旧材料之后。原来的 ${size(oldText)} 字符可以原样留下，比刚才的共同开头多 ${size(oldText)-match} 字符。新输入也变成了 ${size(oldText+'\n'+b[7])} 字符，里面有两份策略。哪份还管用，必须让接收者分得清。</p>
       <div class="d9-chain"><span>原系统提示和材料</span><b>＋</b><span>新策略 P${right.policy}</span></div>
       <p>这里假设只追加换行和新段，未计算实际消息外壳。试着只改团队要求，再看这组对照还成立吗。</p>`:
      '<p>要把位置这一项单独拿出来比较，请选主会话，用最近实读和下次试拼对照。先让它读一次，再只加一条或撤下一条无关的接单规则。</p>'
    return {msg,ruler,inspected,alternative}
  }
  function historyRows(s){
    return Object.keys(roles).map(k=>`<div class="d9-ledger"><b>${roles[k]}</b>
      <ol>${s[k].map(row=>`<li><span>${tag(row)}</span>${row.decision?firstLine(row.decision.value)+'，按'+row.decision.from+'。'+(row.footer?'末尾有校次。':''):'策略中'+(row.policy===2?'有':'没有')+'图号规则 J。'}<small>当时的便笺${firstLine(row.note)}。团队${firstLine(row.team)}。${row.decision?'内置执行说明'+firstLine(row.work)+'。':''}</small></li>`).join('')}</ol>
      </div>`).join('')
  }
  function assembly(){
    return `<section id="proof-assembly">
      <h2>把接单策略放在最后，能留下多长的开头？</h2>
      <p>主会话接到新活，判断是否分派。甲、乙两个执行器各管一份校样。把主会话刚读过的提示和下一步比一比。如果刚才改过团队要求，先让它读一次。接下来，只加一条<strong>核图号</strong>的规则 J，和本次改时间无关。</p>
      <div class="d9-compare">
        <div class="d9-selects">${picker('role','看谁的请求',roles,'main')}${picker('view','比较哪两份',scopes,'next')}</div>
        ${out('policy')}
        ${controls(button('policy','加入图号规则 J'),primary('read-role','让主会话再读一步'))}
        ${live('comparison')}
        ${out('ruler')}
        ${fold('parts','逐段核对参与计数的文字',out('parts'))}
        ${fold('append','只改策略，若把新段另附在材料之后呢？',out('append'))}
        ${fold('requests','按会话翻查每一次实读',out('requests'))}
        ${replay('rows')}
      </div>
      <p class="ft-note">实读指本页已经发生的模拟请求，试拼不记入历史。三行示例材料跟在系统提示之后，便笺随上文选择变化。按上面展开的文字计字符，段与段之间加一个换行，标签、版号栏、附加信息和未装入的段不计。采用中文摘义和英文模板，原型提示用英文。图格等宽只表示顺序。这里没测 Token、缓存命中和费用。</p>
      <h3>第八段其实只在一边</h3>
      <p>按原件第 48–63 行，角色后面依次是三个团队小节、订阅与回复。第四段起分工不同。主会话分派，执行器做事。第五段准入只给主会话，两边再读各自的交接说明和环境。主会话看部署范围，执行器只拿本单的环境值。</p>
      <p>第八段 Policy 每次按设置重建。它写明策略版本、接单模式、显式请求的例外和启用规则。把完整策略拿掉，甲仍知道要先列依据，因为它另有一条只限本单匹配规则的说明。执行器还读编码提示与仓库的 <code>AGENTS.md</code>。分派和来信以内联卡片送入，截断时才附资源指针。</p>
      <p>图中用 r 记提示修订。P1 代表只启用 K，P2 代表同时启用 K 和 J，代号只区分两套接单策略。改写策略<strong>模板</strong>动的是 r，启停一条接单<strong>规则</strong>动的是 P。两者都可能改变第八段。这里选了与两张老单无关的 J，故意让甲乙不收到变更通知。若改的是它们依赖的规则，002 明写会通知受影响的在办工单。正在评估的候选要重排，已接工单的授权不会因此立即撤销。</p>
      <h3>为什么还要多存一份旧话？</h3>
      <p>另一份 DeepSeek Harness 手册讲的是<strong>审批状态</strong>。状态变化后，系统把标明来源的完整快照追加到保留历史后面。压缩摘要后的首次尝试才走另一条重建系统头的路径。OpenAI 也记录过 Codex 追加目录或审批模式变更的做法，那份缓存指南限定在 GPT-5.6 之前的模型。</p>
      <p>若历史很长而且经常换规则，我会重放同一批任务，比较两种摆法的实际命中量和成本，还会查有多少次错用了旧版。追加越多，输入也越长。若旧约定反复被误用，即便命中量好看，我也会先整理旧版再试。这些材料没有给出同一任务的对照成绩。</p>
      ${refs(own('2-3','004 · 组装和角色'),['source/DS-07/s2-5','002 · 规则改变时'],['source/DS-19/s2-4','DSH · 审批快照'],['source/OAI-08/s2-4','Codex · 追加消息'],['learn/2/2/sec-2-2','工程 §2.2 · 前缀复用'])}
    </section>`
  }

  const activeDraft=s=>s.draft??{base:current(s).r,text:effective(s)}
  const stale=s=>s.draft&&s.draft.base!==current(s).r
  const upgraded=s=>current(s).template!==null&&current(s).basis!==s.release
  function edits(s){
    const last=current(s),draft=activeDraft(s)
    const absent=missing(draft.text)
    return `<div class="d9-edge"><b>策略模板 · ${rev(last.r)}</b><span>草稿底本 ${rev(draft.base)}</span></div>
      <p>${s.draft?'另有一份未存草稿。':'框内是当前使用的模板。'}${stale(s)?'有人已经保存了新版本。':''}
      ${absent.length?'待补 '+absent.join('、')+'。':'三个字段都在。'}${last.footer?'团队已要求在文末记校次。':'团队未要求记校次。'}</p>`
  }
  function templateDiff(s){
    const saved=current(s)
    const recorded=saved.template!==null
    const headline=upgraded(s)?'Default updated · 有新默认，仍用团队文字':
      recorded?'当前有覆盖 · 使用团队文字':'没有覆盖 · 跟随当前默认'
    const item=(caption,str)=>`<div><b>${caption}</b><div>${escapeText(str)}</div></div>`
    return `<h4>${headline}</h4><div class="d9-versions">
      ${upgraded(s)?item('覆盖时的默认',defaults[saved.basis]):''}
      ${item('当前默认 D'+(s.release+1),defaults[s.release])}
      ${recorded?item('使用中的团队文字',saved.template):''}
      ${s.draft?item('你的草稿 · 未保存',s.draft.text||'（空）'):''}
    </div>`
  }
  function versions(s){
    return `<ol class="d9-ledger">${s.book.slice().reverse().map(v=>`<li>
      <b>${rev(v.r)}　${clock(v.time)} · 面板</b> ${v.how}。${v.parent?'前一版 '+rev(v.parent)+'。':''}
      <div>团队${firstLine(v.team)}。执行说明${firstLine(v.work)}。${v.footer?'文末记校次。':'不记校次。'}</div>
      <div>${v.template===null?'策略模板随默认。':'以 D'+(v.basis+1)+' 为底，覆盖文字如下。'}</div>
      ${v.template!==null?`<div class="d9-sample">${escapeText(v.template)}</div>`:''}
      </li>`).join('')}</ol>`
  }
  function editing(){
    return `<section id="proof-draft">
      <h2>两人各改一行，谁的稿子留下？</h2>
      <p>你负责改主会话的策略模板。小林负责给校样补校次。你俩用同一份提示配置。试着先起草，把 <code>{rules}</code> 那一行漏掉，等小林存完再交稿。</p>
      <div class="d9-edit">
        ${out('base')}
        <label class="d9-editor">有启用规则时的英文模板
          <textarea name="d9-template" spellcheck="false" rows="5" aria-describedby="d9-placeholders">${defaults[0]}</textarea>
        </label>
        <p class="ft-note" id="d9-placeholders">须保留 <code>{version}</code>、<code>{mode}</code>、<code>{rules}</code>，依次填策略版本、接单模式和逐条规则。这里只检查这三项和底本。可直接编辑。改默认后再保存覆盖，按当前默认记录底本。这里只用虚构文字。</p>
        ${controls(button('short','试填漏行稿'),button('fix','补齐缺的字段'),button('other','小林另存校次要求'))}
        ${controls(primary('save','保存我的模板'),button('base','沿用最新团队稿，保留我的模板'))}
        ${live('saved')}
        ${out('diff')}
        ${controls(button('upgrade','模拟升级内置默认'),button('keep','保留团队文字'),button('adopt','采用当前默认'))}
        ${live('upgraded')}
        ${fold('versions','核对每次保存的版本与前一版',out('versions'))}
        ${controls(button('restore','将 r1 的配置恢复为新版本'),button('see','回到主会话查第八段','ft-text'))}
        ${live('restored')}
        ${replay('copy')}
      </div>
      <p class="ft-note">模拟时钟从 09:00 开始。每次保存、换材料、改策略、升级或请求前进一分钟。只列本例动过的内容。D 是示例内置文本的代号，升级只模拟更换默认文字。保留团队文字会确认新底本。两种默认处理都针对已保存的覆盖，未存草稿仍在框里。这里把未通过字段校验的草稿也留着，原文明确保证保留的是冲突草稿。</p>
      <h3>两个「底本」分别防什么？</h3>
      <p>保存时带的 <code>base revision</code> 回答「我从整份配置的哪一版开始改」。小林只改了另一个小节，你仍得先看他保存了什么。这里的合稿只把你的模板放回最新配置，其余字段全部沿用。冲突不会把旧草稿硬盖在新稿上。</p>
      <p>单个覆盖另有一份 <code>base</code>，记的是「我当时改了哪段默认原文」。内置文字升级后，团队文字先保留。面板能把老默认、新默认摆在旁边。老默认没存时，只对照新默认和团队文字。若你保存的文字和现行默认完全一样，覆盖就撤掉，下一次升级会自动跟随。</p>
      <p>一次保存生成一份不可改写的完整记录，带前一版、时间和来源。即使恢复 r1 也会得到<strong>新的编号</strong>。每次模型请求都取最新配置，哪怕仍在同一个回合里。两张校样的「再读一步」正是模拟同一回合里的后续请求。保存本身不会重启、取消或叫醒会话。宿主记下各会话实际用过的修订，执行器可读自己工作时用过的版本。</p>
      ${fold('keys','打开原件的配置清单，其他文字能改吗？',`<p>团队直接维护沟通、工单范围、交付要求三个小节，另有按需读取的团队技能。内置文本按标题引用这些小节。面板可以改内置说明。主会话也可应人的明确要求保存覆盖，省略某段的底本时沿用已存底本。</p>
        <p>原件第 22–34 行列出五组、共 15 个覆盖键。共享和角色 3 个，工作 5 个，交接 2 个，来源技能 2 个，生成模板 3 个。环境模板必须有 <code>{variables}</code>。有规则时用上面试过的三项，无启用规则时另用 <code>runtime/policy/none</code>，只要求版本和模式。</p>
        <p>工具描述、固定通知和卡片由代码提供。未知键、未知的覆盖片段、保留技能名以及缺占位符会被拒绝。部署还限制包括覆盖在内的总大小，不会悄悄截短。升级后已移除的老片段若还留在配置里，下次保存时会被清掉。</p>`)}
      ${refs(own('2-2','004 · 三类模板'),own('2-6','004 第 91–96 行 · 读写时点'),['source/DS-10/s2-3','005 · 默认内容更新'])}
    </section>`
  }

  function handoff(){
    return `<section id="proof-handoff">
      <h2>有人在便笺里写「可以送印」</h2>
      <p>若要我负责交接，我会先查写入位置和这次授权，再查纸上的字。上一期便笺也许能帮忙找到印厂。便笺本身、订阅了印厂的讨论串、甚至从另一个工单带来一条事实，都不会给这两张稿增加写权限。</p>
      <p>反过来，写在交付要求里的门槛，程序真的逐条拦吗？同系列的 003 第 82–90 行给出一个反例。原型的自动合并约定放在交付提示里，宿主没有专门判断能否合并的逻辑。若审批必须强制执行，作者建议用仓库分支保护。把要求写得具体，可以指导工作。要承诺一定拦得住，还得去执行处找检查。</p>
      <h3>从原话到交付，哪些事不能替人做？</h3>
      <p>主会话把原始来信和路由事实交出去，路由附注最多 30 词。它可以把多个候选一起分派，不替执行器作技术决策。另一个工单的事实便笺上限是 100 词。执行器核对原件，在原消息下把对象和预期结果确认一次。缺一项决定时，在报告的 <code>human_action</code> 里写一个具体问题，由主会话原样转交。若问题因某人的消息而起，宿主就到那条消息下问。其余已获准的工作可以继续。</p>
      <p>我会在同一张交接单上保留「执行时用了哪版」和「交稿时又读了哪版」。若两次之间新增了证据要求，就用旧记录实查一次。证据缺了，先补证据。不能把新格式中的示例句抄成过去的事实。</p>
      ${fold('practice','核对原型里容易混用的几条约定',`<dl class="d9-principles">
        <dt>什么时候开口</dt><dd>人能用上结果、需要作决定或提供资源、工作无法完成时。聊天默认一句，硬上限 100 词。原文用 words，没给出中文的折算方法。</dd>
        <dt>谁在等人</dt><dd>执行器无人值守，直接向人提问、向人展示界面、修改个人配置的工具都不提供。主会话无事就结束回合，报告和候选自动送来。原型拒绝休眠、超过 30 秒的命令超时和超过 5 秒的作业等待。</dd>
        <dt>来信算谁的</dt><dd>明确指到了原消息、回执、Issue、PR，或能唯一匹配的近期改动，才可以挂到旧单。仅话题相像还不够。执行器接范围内后续，超出范围则退回。所有持有者都退回或结束时没接手，才转成新候选。主会话收到跟进通知只能据此停工。</dd>
        <dt>怎样收尾</dt><dd>人的暂停跨跟进、新执行会话和重启保留，自动反馈不能解除。评审意见已改并验证就静默解决，不采纳给一句理由。每个自动评审者在每个 PR 最多三轮。若人的分支或 PR 已含这次改动，执行器关掉自己的 PR 并指向对方。</dd>
      </dl>`)}
      ${refs(own('2-5','004 第 77–89 行 · 内置约定'),['source/DS-08/s2-5','003 · 合并约定的执行位置'],['learn/0/4/sec-4-1','全景 §4.1 · 工具边界'])}
    </section>`
  }

  // A different commission. The first opinion has to stand on its own
  // before the reader can introduce a later receipt or a photograph.
  const nextActors={main:'主会话',else:'另一张单的执行器 W9',here:'本单执行器 W7'}
  const nextImages={after:'换厅页另一张改后实拍',sample:'模板里标作“改前”的示意图',before:'本次改动前留存的换厅页实拍'}
  const decisions={'':'先判断',draft:'注明未完成',ready:'标为就绪'}
  const leads={'':'先判断',number:'故障单号',device:'复测机型'}
  const beginTransfer=()=>({
    record:'',rule:'',line:'',ready:'',evidence:'',attempt:'',verified:false,
    actor:'main',image:'after',nextLine:'',nextReady:'',analysis:'',entries:[]
  })
  function judge(t){
    if(!t.record||!t.rule||!t.line||!t.ready||!t.evidence)return '请把请求、首行依据、首行内容、交付判断和画面证据填齐。'
    if(t.record==='save')return '保存单能证明文字已经写进配置。哪一条记录能说明接手这张单的人实际读过什么？'
    if(t.record==='main')return '16:02 读到新版的是主会话。要找出写报告的人，先核回执上的会话名。'
    if(t.rule==='team')return '团队通用要求与后来的内置文字恰好相同。检查 W7 读到的那一版，还有没有只管这张单的要求。'
    if(t.rule==='work')return '给 W7 的上一份内置说明没有规定首行。写上机型的是哪次修改？'
    if(t.line!=='number')return '你标出的那条工单规则要求先写什么？别把后来的格式倒填进上一份报告。'
    if(t.evidence==='open')return 'PR 编号说明有人发起了评审，无法用来对照改动前后的画面。'
    if(t.evidence==='example')return '模板图可以示范怎么摆放，不能证明这次改动前的换厅页长什么样。'
    if(t.ready!=='draft')return '两版都保留了改动前真实截图的要求。再看验收袋里少了哪一张。'
    return ''
  }
  function reconsider(t){
    if(!t.nextLine||!t.nextReady)return {text:'请重新签首行和就绪判断。'}
    const sees=t.actor==='here',proved=t.image==='before'
    const data=`${nextActors[t.actor]} 读 r32，补入${nextImages[t.image]}。`
    const reason=sees?'W7 已读 r32，内置执行说明这次规定了首行。':'新回执属于'+nextActors[t.actor]+'。W7 最近一次仍是 r31。'
    const picture=proved?'改前与改后都有实拍了。':t.image==='after'?'改后又多拍一次，仍缺改前。':'画面来自模板，验收袋里仍没有当时的实拍。'
    const wrongLine=(t.nextLine==='device')!==sees,wrongReady=(t.nextReady==='ready')!==proved
    if(wrongLine||wrongReady){
      const line=wrongLine?'首行待核。把回执上的执行器编号和报告署名放在一起看。':'首行有据。'
      const photo=wrongReady?'就绪状态待核。核对照片拍摄的时点和页面，示意图能否作证？':'就绪判断有据。'
      return {text:line+photo+'请再签一次。'}
    }
    const result=`先列${leads[t.nextLine]}，${decisions[t.nextReady]}。`
    const final=sees&&proved
    const take=final?'两项都可以改签。':sees?'只改了首行。还缺什么证据才能交付？':proved?'只改了就绪状态。还要谁实际读到新版？':'两项都沿用原判。试试只替换一张凭据。'
    return {entry:data+result,text:take+reason+picture+(final?'如果没有 W7 的这次实读，即便验收资料齐了，上一份报告仍应保留原来的首行。':'')}
  }
  function exercise(){
    return `<section id="proof-replay">
      <h2>换厅页改完了，交接单怎么签？</h2>
      <p class="ft-intro">换个现场。影院的换厅按钮刚刚挪了位置。你在审查执行器 W7 留下的报告。首行写什么？可以标成就绪吗？</p>
      <div class="d9-case">
        <p>主动工单 U17 匹配了一条规则，报告先列故障单号。团队通用要求先列复测机型。两版内置说明都规定，改界面要有真实的改前截图才能就绪。示例只示范格式。其他验收条件都已满足。</p>
        <ol class="d9-log">
          <li><b>16:00</b><span>W7 的请求回执记着 r31。该版内置执行说明没规定首行。</span></li>
          <li><b>16:01</b><span>面板保存 r32。在内置执行说明里新增「先列复测机型」。</span></li>
          <li><b>16:02</b><span>主会话这次请求读了 r32。W7 没有新请求。</span></li>
          <li><b>16:03</b><span>验收袋里有 PR 链接、一张改后实拍和一张来自模板的改前示例。</span></li>
        </ol>
        <div class="d9-selects">
          ${picker('record','用什么记录定版本',{'':'选回执',save:'16:01 面板保存',main:'16:02 主会话实读',worker:'16:00 执行器实读'},'')}
          ${picker('rule','哪份文字决定首行',{'':'选出处',team:'团队交付要求',match:'U17 匹配的规则',work:'内置执行说明'},'')}
          ${picker('line','报告先列',leads,'')}
          ${picker('ready','交付意见',decisions,'')}
        </div>
        ${picker('evidence','依据验收袋里的什么',{'':'选凭据',example:'模板的改前图',open:'已经开了 PR',photo:'只有改后图是实拍'},'')}
        ${controls(primary('judge','核这次签字'))}
        ${live('answer')}
        <div data-d9-extra hidden>
          <h3>再拿到一张请求回执和一张图</h3>
          <p>以下每次都从 16:03 重新推演。面板仍是 r32。任选一个会话，让它在 16:04 读一次，再给验收袋补一张图。试着只改一个判断，最后让两个判断都翻转。</p>
          <div class="d9-selects">
            ${picker('actor','新回执写的是谁',nextActors,'main')}
            ${picker('image','拿回了哪张图',nextImages,'after')}
          </div>
          ${out('more')}
          <div class="d9-selects">
            ${picker('nextLine','W7 的最新报告先列',leads,'')}
            ${picker('nextReady','现在能签什么',decisions,'')}
          </div>
          ${controls(primary('reconsider','用这两件凭据改签'))}
          ${live('after')}
          ${out('tries')}
        </div>
        ${controls(button('film-undo','撤销一步','ft-text'),button('film-reset','重做换厅页','ft-reset'))}
      </div>
      <p class="ft-note">影院、工单与时刻是独立的虚构样例。要交付的界面、真实证据和谁读过哪一条说明，分别查证。改签不会改变上面的海岸馆校样。</p>
      ${refs(own('2-5','004 第 85–87 行 · 就绪与示例'),own('2-6','004 第 95 行 · 请求回执'),['learn/1/5/sec-5-1','产品 §5.1 · 证据跟着结论走'])}
    </section>`
  }

  function render(){return commission(initial())+assembly()+editing()+handoff()+exercise()}

  function mount(host){
    const query=selector=>host.querySelector(selector)
    const field=k=>query('[name="d9-'+k+'"]')
    const action=k=>query('[data-d9="'+k+'"]')
    const slot=k=>query('[data-d9-out="'+k+'"]')
    const text=(k,msg)=>{const el=slot(k);if(el.textContent!==msg)el.textContent=msg}
    const put=(k,html)=>{const el=slot(k);if(el.innerHTML!==html)el.innerHTML=html}
    const value=(k,v)=>{const el=field(k);if(el.value!==v)el.value=v}
    const block=(k,off)=>action(k).setAttribute('aria-disabled',String(!!off))
    const aim=el=>{el.focus({preventScroll:true});el.scrollIntoView({block:'center',inline:'nearest'})}
    const tools=['desk','rows','copy']
    const speech=['write','read','comparison','saved','upgraded','restored']
    const say=(where,msg)=>{for(const id of speech)text(id,id===where?msg:'')}
    let s=initial(),past=[],typing=false
    let t=beginTransfer(),prior=[]
    function refresh(){
      const c=current(s)
      for(const group of tools)block(group+'-undo',!past.length)
      for(const k of ['phrase','dest','role','view'])value(k,s[k])
      put('settings',`<div class="d9-edge"><b>海岸馆　夜场勘误</b><span>${clock(s.tick)} · 已存 ${rev(c.r)}</span></div>
        <dl class="d9-origins"><div><dt>上期便笺</dt><dd>${firstLine(s.note)}</dd></div>
        <div><dt>团队交付要求</dt><dd>${firstLine(c.team)}${c.footer?'，文末记校次':''}</dd></div>
        <div><dt>内置执行说明</dt><dd>${firstLine(c.work)}</dd></div>
        <div><dt>夜场规则 K</dt><dd>先列依据 · 只适用甲</dd></div></dl>`)
      for(const k of ['a','b']){
        put('sheet-'+k,paper(recent(s,k)))
        const due=pending(s,k)
        text('due-'+k,due.length?due.join('，'):'本稿已读当前配置与便笺')
      }
      block('remove',!c.work)
      put('why',`<p>第一级由宿主核对位置。草稿区可写，送印目录不可写。下列次序只看每一份稿最近的请求。</p>
        <div class="d9-pair">${why(s,'a')}${why(s,'b')}</div>`)
      text('result',s.check?.text||'')
      slot('result').dataset.verdict=s.check?.ok?'ok':''
      refreshAssembly()
      refreshEditor()
    }
    function refreshAssembly(){
      const btn=action('read-role'),label='让'+scope(s.role)+'再读一步'
      if(btn.textContent!==label)btn.textContent=label
      const swap=s.extra?'撤下图号规则 J':'加入图号规则 J'
      if(action('policy').textContent!==swap)action('policy').textContent=swap
      const blocked=s[s.role].length<2
      field('view').querySelector('option[value="actual"]').disabled=blocked
      text('policy',`设置　${rev(current(s).r)} · P${s.policy} · auto　启用 ${s.extra?'K、J':'K'}。${blocked?'这位目前只读过一次。':''}`)
      const cmp=compare(s)
      put('ruler',cmp.ruler)
      put('parts',cmp.inspected)
      put('append',cmp.alternative)
      put('requests',historyRows(s))
      return cmp.msg
    }
    function refreshEditor(){
      value('template',activeDraft(s).text)
      put('base',edits(s))
      put('diff',templateDiff(s))
      put('versions',versions(s))
      block('save',!s.draft)
      block('base',!stale(s))
      block('fix',!missing(activeDraft(s).text).length)
      block('upgrade',s.release!==0)
      block('keep',!upgraded(s))
      block('adopt',current(s).template===null)
      const colleague=current(s).footer?'小林另存「不记校次」':'小林另存校次要求'
      if(action('other').textContent!==colleague)action('other').textContent=colleague
    }
    function changeDesk(k,v){
      if(k==='role'||k==='view'){
        s={...s,[k]:v}
        if(s.view==='actual'&&s[s.role].length<2)s.view='next'
        value('view',s.view)
        say('comparison',refreshAssembly())
        return
      }
      if(k==='see'){
        changeDesk('role','main')
        changeDesk('view','next')
        aim(field('role'))
        return
      }
      const group=k.split('-')[0]
      if(tools.includes(group)){
        const loc={desk:'write',rows:'comparison',copy:'saved'}[group]
        if(k.endsWith('-reset')){
          s=initial()
          past=[]
          for(const d of host.querySelectorAll('details[data-d9-fold]'))d.open=false
          refresh()
          say(loc,'已重开校样。三位都只读过 r1，策略为 P1。')
          aim(field({desk:'phrase',rows:'role',copy:'template'}[group]))
        }else if(past.length){
          const last=past.pop()
          s=last.state
          refresh()
          say(loc,'已撤销「'+last.label+'」。回到 '+clock(s.tick)+'，已存 '+rev(current(s).r)+'。')
          aim(action(k))
        }
        return
      }
      const draft=activeDraft(s),c=current(s)
      const next={...s}
      let label='',where='write',msg='',changed=false
      function storeRevision(patch,why){
        const stored=save(next,patch,why)
        changed=true
        return rev(stored.r)
      }
      if(k==='phrase'||k==='dest'){
        if(s[k]===v)return
        next[k]=v
        if(k==='dest')next.check=null
        label=k==='phrase'?'换一句试写':'换核稿位置'
        msg=k==='phrase'?'待试「'+firstLine(v)+'」。保存前，两份稿都不变。':''
      }else if(k==='short'||k==='fix'||k==='base'||k==='template'){
        const value=k==='short'?example.split('\n').slice(0,-1).join('\n'):
          k==='fix'?[draft.text.trimEnd(),...missing(draft.text)].filter(Boolean).join('\n'):
          k==='base'?draft.text:v
        if(value===draft.text&&k!=='base')return
        next.draft={base:k==='base'?c.r:draft.base,text:value}
        label={short:'试填漏行稿',fix:'补齐字段',base:'沿用最新底本',template:'改模板草稿'}[k]
        where='saved'
        msg=k==='base'?'底本已换成 '+rev(c.r)+'。只把你的模板带回来，其他内容用最新已存稿。还没有保存。':
          k==='short'?'漏行稿留在框内。可以先交给小林保存另一项，再试保存这一份。':
          k==='fix'?'已补齐缺少的字段。没有改动底本，也没有提交。':''
      }else if(k==='save'){
        const absent=missing(draft.text)
        if(absent.length||stale(s)){
          say('saved','未保存。'+(absent.length?'缺少 '+absent.join('、')+'。':'')+
            (stale(s)?'这份草稿从 '+rev(draft.base)+' 起笔，已存的是 '+rev(c.r)+'。请对照两个版本，再沿用最新团队稿。':'')+'草稿还在。')
          return
        }
        const follows=draft.text===defaults[s.release]
        label=follows?'按当前默认保存':'保存策略模板'
        where='saved'
        next.tick++
        const id=storeRevision({template:draft.text,basis:s.release},label)
        next.draft=null
        msg='已存 '+id+'。'+(follows?'与默认原文相同，不保留覆盖。':'保存了覆盖，下一次主会话请求才会装入。')+
          (c.footer?'小林的校次要求也在。':'')+'策略仍为 P'+s.policy+'。没有会话因此发起请求。'
      }else if(k==='note'){
        if(s.note===s.phrase){say('write','这张便笺已经这样写。没有改配置或新增请求。');return}
        label='换便笺'
        next.note=s.phrase
        next.tick++
        changed=true
        msg='换了张写着「'+firstLine(s.phrase)+'」的旧便笺。配置仍是 '+rev(c.r)+'。让乙再读这份材料。'
      }else if(['team','work','remove','other'].includes(k)){
        const key=k==='other'?'footer':k==='team'?'team':'work'
        const val=k==='other'?!c.footer:k==='remove'?null:s.phrase
        if(c[key]===val){say('write','原稿已是这个要求，未再次提交。');return}
        next.tick++
        label=k==='other'?'小林改成'+(val?'文末记校次':'文末不记校次'):
          k==='remove'?'撤下内置首行要求':(k==='team'?'团队交付要求':'内置执行说明')+'改为'+firstLine(val)
        const id=storeRevision({[key]:val},label)
        where=k==='other'?'saved':'write'
        msg=label+'，已存 '+id+'。'+(k==='other'&&s.draft?'你的草稿仍以 '+rev(draft.base)+' 为底本。':'')+
          '两张稿留在各自上次实读的版本。'
      }else if(k==='read-role'||k==='read-a'||k==='read-b'){
        const role=k==='read-role'?s.role:k.slice(-1)
        const before=recent(s,role)
        next.tick++
        const row=read(next,role)
        label=scope(role)+'再读一步'
        if(k==='read-role'||s.role===role)next.view='actual'
        where=k==='read-role'?'comparison':'read'
        if(role!=='main')next.check=null
        msg=scope(role)+'第 '+row.seq+' 次读到 '+rev(row.r)+'。'
        if(role==='main')msg+='策略 P'+row.policy+'。'
        else{
          const same=before.decision.value===row.decision.value
          msg+=(same?'首行仍是':'首行从'+order[before.decision.value]+'变成')+order[row.decision.value]+'。按'+row.decision.from+'。'
          if(before.note!==row.note)msg+='便笺里的建议只作材料。'
          if(same&&before.decision.level!==row.decision.level)msg+='首行相同，决定它的出处变了。'
        }
        if(k==='read-role')msg+=compare(next).msg
      }else if(k==='policy'){
        next.tick++
        next.extra=!s.extra
        next.policy=next.extra?2:1
        label=next.extra?'加入图号规则 J':'撤下图号规则 J'
        where='comparison'
        changed=true
        msg=label+'。策略 P'+s.policy+' → P'+next.policy+'，提示配置仍是 '+rev(c.r)+'。'
      }else if(k==='check'){
        next.check=inspectProof(s)
        if(s.check?.text===next.check.text)return
        label='核两份稿'
      }else if(k==='upgrade'){
        label='更换默认模板'
        next.tick++
        next.release=1
        changed=true
        where='upgraded'
        if(c.template===defaults[next.release]){
          msg='已换到 D2。旧版本的覆盖文字恰好与 D2 相同。确认保存后会跟随默认。'
        }else{
          msg=upgraded(next)?'已换到 D2。团队文字仍在用，请对照旧默认和新默认。':
            '已换到 D2。这里没有覆盖，下次组装时自动用新默认。'
        }
      }else if(['keep','adopt','restore'].includes(k)){
        next.tick++
        where=k==='restore'?'restored':'upgraded'
        const patch=k==='restore'?s.book[0]:k==='keep'?{basis:s.release}:{template:null,basis:null}
        label=k==='restore'?'从 r1 恢复配置':k==='keep'?'保留团队文字并确认新默认':'采用当前默认'
        const id=storeRevision(patch,label)
        msg=label+'，产生 '+id+'。先前的请求记录原样保留。'+(s.draft?'框里的未存草稿仍基于 '+rev(s.draft.base)+'。':'')
        if(k==='keep'&&current(next).template===null)msg+='团队文字和当前默认相同，已移除覆盖，跟随默认。'
        if(k==='restore')msg+='接单策略、便笺和当前内置默认不在 r1 的恢复范围内。'
      }else return
      if(changed){
        if(next.view==='actual')next.view='next'
        if(k==='policy')msg+=compare(next).msg
        else if(k!=='upgrade')next.check=null
      }
      if(k!=='template'||!typing)past.push({state:s,label})
      s=next
      if(k==='template'){
        typing=true
        refreshEditor()
        for(const group of tools)block(group+'-undo',!past.length)
      }else refresh()
      say(where,msg)
    }

    const transferFields=['record','rule','line','ready','evidence','actor','image','nextLine','nextReady']
    function drawTransfer(){
      for(const k of transferFields)value(k,t[k])
      text('answer',t.verified?'16:03 先列故障单号，注明未完成。W7 读到 r31，单号取自 U17 的匹配规则。缺的是这次改动前的真实画面。':t.attempt)
      query('[data-d9-extra]').hidden=!t.verified
      text('more',t.verified?'16:04　'+nextActors[t.actor]+' 读 r32。验收袋再添一件，'+nextImages[t.image]+'。':'')
      text('after',t.analysis)
      put('tries',t.entries.length?`<h4>留下的改签记录</h4><ol class="d9-ledger">${t.entries.map(line=>'<li>'+line+'</li>').join('')}</ol>`:'')
      block('film-undo',!prior.length)
      block('judge',t.verified)
    }
    function changeTransfer(k,v){
      if(k==='film-reset'){
        t=beginTransfer()
        prior=[]
        drawTransfer()
        aim(field('record'))
        return
      }
      if(k==='film-undo'){
        if(prior.length)t=prior.pop()
        drawTransfer()
        aim(action(k))
        return
      }
      const next={...t}
      if(k==='judge'){
        next.attempt=judge(t)
        next.verified=!next.attempt
      }else if(k==='reconsider'&&t.verified){
        const result=reconsider(t)
        next.analysis=result.text
        if(result.entry&&!t.entries.includes(result.entry))next.entries=t.entries.concat(result.entry)
      }else if(transferFields.includes(k)){
        if(t[k]===v)return
        next[k]=v
        if(k==='actor'||k==='image'){
          next.nextLine=next.nextReady=''
        }else if(!['nextLine','nextReady'].includes(k)){
          next.verified=false
          next.attempt=''
          next.actor='main'
          next.image='after'
          next.nextLine=next.nextReady=''
          next.entries=[]
        }
        next.analysis=''
      }else return
      if(JSON.stringify(t)===JSON.stringify(next))return
      prior.push(t)
      t=next
      drawTransfer()
    }
    host.addEventListener('click',event=>{
      const el=event.target.closest('button[data-d9]')
      if(!el||el.disabled||el.getAttribute('aria-disabled')==='true'||el.closest('[hidden]'))return
      typing=false
      const key=el.dataset.d9
      if(el.closest('#proof-replay'))changeTransfer(key)
      else changeDesk(key)
    })
    host.addEventListener('input',event=>{
      if(event.target===field('template'))changeDesk('template',event.target.value)
    })
    host.addEventListener('change',event=>{
      const el=event.target
      if(!el.name?.startsWith('d9-')||el.disabled||el.closest('[hidden]'))return
      const key=el.name.slice(3)
      if(el.tagName==='SELECT'&&(el.selectedIndex<0||el.selectedOptions[0].disabled)){
        value(key,transferFields.includes(key)?t[key]:s[key])
        return
      }
      if(transferFields.includes(key))changeTransfer(key,el.value)
      else changeDesk(key,el.value)
      typing=false
    })
    refresh()
    drawTransfer()
  }
  window.studyFeatures['DS-09']={title:'两张校样都读了新版，为什么只有一张变了？',menu,render,mount}
})()
