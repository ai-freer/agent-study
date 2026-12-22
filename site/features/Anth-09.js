;(()=>{
  'use strict'
  const menu=[
    ['experiment','换班试一遍'],['relay-opening','第一班留什么'],
    ['relay-frames','五帧里的欢迎页'],['relay-change','哪一步可以撤'],
    ['relay-listen','拿耳机接班']
  ]
  const btn=(act,text,kind='')=>`<button type="button" data-relay="${act}" class="${kind}">${text}</button>`
  const main=(act,text)=>btn(act,text,'ft-primary')
  const opts=options=>Object.entries(options).map(([v,t])=>`<option value="${v}">${t}</option>`).join('')
  const field=(id,title,options)=>`<label class="rl-field"><span>${title}</span><select name="rl-${id}">${opts(options)}</select></label>`
  const slot=(k,text='')=>`<div data-rl-box="${k}">${text}</div>`
  const back=(k,t)=>`<div class="rl-back">${btn(k+'-back','退回一步','ft-text')}${btn(k+'-reset',t,'ft-reset')}</div>`
  const link=(id,title)=>`<a href="#source/${id}">${title}</a>`
  const own=(k,t)=>link('Anth-09/'+k,t)
  const chapter=(k,t)=>`<a href="#learn/${k}">${t}</a>`
  const cite=(...refs)=>`<p class="ft-source">${refs.join('　')}</p>`
  const feedback=k=>`<div tabindex="-1" class="rl-answer" data-rl-box="${k}"></div>`
  const line=(head,tail)=>`<b>${head}</b><span>${tail}</span>`
  const num=n=>String(n).padStart(2,'0')
  const words=['收发','重名','置顶']
  const checks=['新开对话，发问后收到回复','改成已有的标题，见到原生提示，重开仍是原题','置顶《晚潮》，重开后它排在最前']
  const changes={'':'选择一处改动',reply:'修复收发',name:'修正重名处理',pin:'实现置顶',restore:'取回 07 版和当时清单'}
  const delivery={both:'交代码、清单和便笺',note:'只留便笺',git:'只交代码和清单'}
  const previous=()=>({rev:7,reply:true,guard:false,warn:false,pin:false,marks:[true,false,false]})
  const blank=()=>({smoke:false,tryName:false,alert:false,store:false,pin:false})
  const count=bits=>bits.filter(Boolean).length
  const labels=bits=>bits.map((b,i)=>b?num(i+1):'').filter(Boolean).join('、')||'无'
  const stamp=w=>num(w.rev)+' 版'
  const same=(a,b)=>a.rev===b.rev&&labels(a.marks)===labels(b.marks)
  const openingCopy=()=>({
    ...previous(),rev:8,reply:false,warn:true
  })
  function start(){
    const w=openingCopy()
    return {turn:1,last:8,work:w,commit:w,serial:2,seen:blank(),
      note:{rev:8,marks:w.marks,seen:blank(),text:'重名处理做完了。接口有响应，明早接着做置顶。'},
      changes:[],edits:'',send:'both',predict:'',check:'',revisit:false,log:[
        '首班　列出三条用户路径，全部未通过。留好启动脚本、进度本和初始提交。',
        '提交 1 · 07 版　接通新建和收发。当时 01 通过，02、03 未勾。',
        '提交 2 · 08 版　加入重名提示。清单照旧勾着 01。'
      ],news:'',stage:'home'}
  }
  // Observations are about a single code revision. The check marks are editable claims.
  // A repeated attempt starts its own pair of checks. Keep one earlier observation
  // intact, never combine two half-runs as proof of a complete attempt.
  function strongest(work,...attempts){
    const rank=r=>!r?.tryName?0:r.alert&&r.store?4:
      (r.alert&&!work.warn||r.store&&!work.guard)?3:r.alert||r.store?2:1
    const row=attempts.reduce((a,b)=>rank(b)>rank(a)?b:a,blank())
    return {tryName:row.tryName,alert:row.alert,store:row.store}
  }
  function evidence(s){
    const w=s.work,o=s.seen,prior=s.note.rev===w.rev?s.note.seen:blank()
    const local=[
      o.smoke?w.reply?'已收到回复':'没有回复':'这班还没试',
      o.tryName?[(o.alert?w.warn?'有提示':'没提示':'提示未查'),(o.store?w.guard?'保留原题':'原题已变':'重开未查')].join('，'):'这班还没试',
      o.pin?w.pin?'重开仍在首位':'重开没在首位':'这班还没试'
    ]
    const outcome=(saw,pass)=>saw?(pass?'过':'失'):'缺'
    const collision=strongest(w,o,o.saved,prior)
    const results=[
      outcome(o.smoke,w.reply),
      (collision.alert&&!w.warn||collision.store&&!w.guard)?'失':outcome(collision.alert&&collision.store,w.guard&&w.warn),
      outcome(o.pin||prior.pin,w.pin)
    ]
    if(!o.tryName&&(prior.store||prior.alert))local[1]='同版便笺 · '+(results[1]==='过'?'两处都对':results[1]==='失'?'重名有误':'只查一处')
    if(o.tryName&&(collision.alert&&!o.alert||collision.store&&!o.store)){
      local[1]+='。同版已有记录 · '+(results[1]==='过'?'两处都对':results[1]==='失'?'重名有误':'仅一项，不拼接')
    }
    if(!o.pin&&prior.pin)local[2]='同版便笺 · '+(w.pin?'置顶有效':'置顶无效')
    return {local,results,collision,prior}
  }
  function scene(s){
    const w=s.work,o=s.seen
    const rename=s.stage==='name',first=s.stage==='pin'&&w.pin
    const showsDuplicate=rename&&o.store&&!w.guard
    const title=showsDuplicate?'海风':'晚潮'
    const list=first?['晚潮','海风']:['海风',title]
    const index=list.map((t,i)=>`<span class="${s.stage!=='smoke'&&(first?i===0:i===1)?'rl-this':''}"><i>${(first?i===0:i===1)?'乙':'甲'}</i>${t}</span>`).join('')
    const body=s.stage==='smoke'?
      `<b>新对话</b><div class="rl-me">几点涨潮？</div><div class="rl-them">${w.reply?'傍晚六点。':'没有等到回复'}</div>`:
      `<b>乙 · ${title}</b><div class="rl-me">潮声近了。</div><div class="rl-them">${rename?(o.store?'重开后的标题':'改成《海风》后，页面未跳转'):first?'重开后排在首位':s.stage==='pin'?'重开后仍在第二位':'想留住这一段。'}</div>`
    return `<div class="rl-window">
        <div class="rl-top"><b>候潮</b><span>工作副本 · ${stamp(w)}</span></div>
        <div class="rl-chat"><div class="rl-index">${s.stage==='smoke'?'<span class="rl-this">新对话</span>':''}${index}</div>
        <div class="rl-bubble">${body}</div></div>
        <div class="rl-caption">${rename?'系统提示记录　'+(o.alert?w.warn?'“标题已存在”':'没有弹窗':'还没调取')+'　·　'+(o.store?'已重开':'未重开'):s.stage==='smoke'?'本次经过　新建 → 发问 → '+(w.reply?'收到答复':'没有回音'):'甲、乙是两段独立的会话。每次试用都从这版的原始样本开始。'}</div>
      </div>`
  }
  function sendNote(s){
    const {work:w,seen:o}=s
    const {prior,collision}=evidence(s)
    const seen={...o,...collision}
    delete seen.saved
    if(!o.pin&&prior.pin)seen.pin=true
    const readings=evidence({...s,seen}).local
    const edits=s.changes.length?'这班做了'+s.changes.join('、')+'。':'这班没改程序。'
    const text=edits+words.map((t,i)=>t+'，'+readings[i]).join('。')+'。'
    return {rev:w.rev,marks:w.marks,seen,text}
  }
  function papers(s){
    const outstanding=!same(s.work,s.commit)
    return `<div class="rl-paper"><div><b>第 ${s.turn} 班收到的便笺 · ${stamp(s.note)}</b><small>当时勾了 ${labels(s.note.marks)}</small></div>
      <p>${s.note.text}</p></div>
      <div class="rl-bound"><span>提交 ${s.serial} · ${stamp(s.commit)} · 勾选 ${labels(s.commit.marks)}</span>
      <span>${outstanding?'副本或清单有未交的改动':'副本与提交一致'}</span></div>`
  }
  function checklist(s){
    return `<div class="rl-register">
      <div class="rl-heading"><b>这班的功能清单</b>${slot('sum',count(s.work.marks)+' / 3 已勾')}</div>
      ${checks.map((rule,i)=>`<div class="rl-row">
        <button type="button" data-relay="mark-${i}" aria-pressed="${s.work.marks[i]}"><span aria-hidden="true">${s.work.marks[i]?'✓':'□'}</span> ${num(i+1)} ${words[i]}</button>
        <div><span>${rule}</span>${slot('test-'+i,evidence(s).local[i])}</div>
      </div>`).join('')}
      <p>点编号可勾上或撤下。清单不会替你做试验。</p></div>`
  }
  function opening(){
    const s=start()
    return `<section id="experiment">
      <h2>点了改名，标题没变，就能交班吗？</h2>
      <p class="ft-intro">你接手聊天应用《候潮》。甲对话叫《海风》，乙叫《晚潮》。上一班说，给乙取个重名，应用就会拦下。试着把乙也叫作《海风》。</p>
      <div data-rl-lab="work" class="rl-lab">
        ${slot('shift',papers(s))}${slot('screen',scene(s))}
        <div class="ft-actions rl-trials">${main('attempt','把乙改成《海风》')}${btn('smoke','新建并试收发')}${btn('pin','试置顶再重开')}</div>
        ${feedback('news')}
        <div class="ft-actions" data-rl-box="scopes" hidden>${btn('alert','调取这次的弹窗记录')}${btn('store','关页再开，查两条标题')}</div>
        <div data-rl-box="revisit" hidden>${btn('return','回到试用区','ft-text')}</div>
        ${checklist(s)}
        <div class="rl-tool"><div class="rl-together">${field('edits','要动哪一处？',changes)}${btn('patch','改出一版')}</div>
          <p>改代码会另起一版。前版的试验留在记录里。取回旧版会一起取回当时的清单。</p>
        </div>
        <div class="rl-handoff">
          <h3>让没看过这段对话的人接手</h3>
          <p>进度本单独传递。下一班从最近一次提交另开副本，程序和勾选一起带走。可以沿用同版便笺里的重名和置顶试验。重试到一半，先前的完整记录仍在。两次各查一处，不能拼出一次完整试验。每班都要亲自试收发。</p>
          <div class="rl-fields">${field('send','留下什么？',delivery)}${field('predict','预判下一班会打开哪版程序',{'':'先选版号','v7':'07 版','v8':'08 版'})}</div>
          <div class="ft-actions">${main('pass','交给下一班')}${btn('finish','现在能结项吗？')}</div>
          ${feedback('check')}
        </div>
        <details><summary>逐班查提交、试验和先前的勾选</summary>${slot('trail',trail(s))}</details>
        ${back('work','回到第一次接班')}
      </div>
      <p class="ft-note">《候潮》、三项约定和版本均为本站虚构。每次试用都先按同一份脚本启动测试副本。系统提示由另一位观察员记录。全部操作只在本页内存中复演。退回一步能换个选择，真实换班不会自动找回未交的代码。</p>
      <p>可以先做置顶，再试收发。也可以修好一处后只交便笺。退回换班前，改成代码与便笺都交，沿着同一条路径再走一次。哪件事曾经做过，哪件事接班人今天还能做成？</p>
      ${cite(own('s2-4','原文的接班开场'),chapter('2/4/sec-4-3','工程 · 怎样留下可复验的记录'))}
    </section>`
  }
  const trail=s=>`<ol>${s.log.map(t=>'<li>'+t+'</li>').join('')}</ol><p>这是读者的复演记录。新一班只能接到上面列出的提交和便笺。</p>`
  function checkWork(s){
    const w=s.work,{results}=evidence(s)
    const failed=words.filter((_,i)=>results[i]==='失')
    const missing=words.filter((_,i)=>results[i]==='缺')
    const unchecked=words.filter((_,i)=>!w.marks[i])
    const falseClaims=words.filter((_,i)=>w.marks[i]&&results[i]!=='过')
    const diff=!same(w,s.commit)
    const stale=!same(w,s.note)
    const carried=evidence({...s,seen:blank()}).results
    const noteGap=carried.slice(1).some((r,i)=>results[i+1]==='过'&&r!=='过')
    const facts=[]
    if(failed.length)facts.push('实测没通过的是'+failed.join('、')+'。')
    if(missing.length)facts.push('还缺本版的完整试验，涉及'+missing.join('、')+'。')
    if(falseClaims.length)facts.push(falseClaims.join('、')+'已经打勾，证据还撑不住。')
    if(unchecked.length)facts.push('仍未勾选的有'+unchecked.join('、')+'。')
    if(diff)facts.push('最新提交里还没有当前的全部改动。')
    if(stale)facts.push('便笺与当前代码版号或勾选不一致。')
    else if(noteGap)facts.push('这班补到了证据，便笺还没记全。')
    if(!facts.length)return line('三项都能对上。','这班收发正常，重名和置顶有同版试验可查，提交与清单相符。本练习可以结项。正式上线还要另验其他需求。')
    return line('这班还不能结项。',facts.join('')+(results[0]==='失'?'先修原来的收发，再看新功能。':''))
  }
  function work(s,k,v){
    const w=s.work,n=stamp(w),o=s.seen
    s.news='';s.check='';s.revisit=false
    const record=t=>{s.log=[...s.log,'第 '+s.turn+' 班 · '+n+'　'+t]}
    const say=(title,t)=>{s.news=line(title,t);record(title+t)}
    if(k==='edits'||k==='send'||k==='predict'){
      s[k]=v
      if(k==='send')s.predict=''
    }else if(k==='attempt'){
      s.stage='name';s.seen={...o,saved:strongest(w,o,o.saved),tryName:true,store:false,alert:false}
      say('页面上，乙还叫《晚潮》。','这次试改已结束。可以分别查系统提示和重新打开的会话。')
    }else if(k==='store'||k==='alert'){
      if(!o.tryName)return
      s.stage='name';s.seen={...o,[k]:true}
      const complete=s.seen.alert&&s.seen.store
      const result=complete?(w.warn&&w.guard?'提示和重开的标题都符合 02。':'两项要求还没同时做到。'):'这只回答了其中一问。'
      if(k==='alert')say(w.warn?'观察员记下了原生提示“标题已存在”。':'观察员确认没有出现原生提示。',result)
      else say(w.guard?'重开后，甲是《海风》，乙仍是《晚潮》。':'重开后，两条都叫《海风》。',w.guard?result:'原先的页面没动，存下来的标题却变了。'+result)
    }else if(k==='smoke'){
      s.stage='smoke';s.seen={...o,smoke:true}
      say('启动成功，新建后发出“几点涨潮？”',w.reply?'收到了“傍晚六点”。这次试到了回复。':'没有回信。服务启动了，旧功能却没走通。'+(w.marks[0]?'01 的勾还在。':''))
    }else if(k==='pin'){
      s.stage='pin';s.seen={...o,pin:true}
      say('试着置顶乙，再打开列表。',w.pin?'乙在甲前面。再查另外两项各有什么证据。':'甲还在最上方，乙没有置顶。')
    }else if(k.startsWith('mark-')){
      const i=Number(k.slice(5)),marks=[...w.marks]
      marks[i]=!marks[i];s.work={...w,marks}
      const r=evidence(s).results[i]
      say((marks[i]?'已勾上 ':'已撤下 ')+num(i+1)+' '+words[i]+'。',!marks[i]?'保留当时的试验记录。':r==='失'?'本版的实测与这笔勾选相反。':r==='缺'?'本版证据还不全。勾选只会改清单。':'这笔勾选有本版试验支持。')
    }else if(k==='patch'){
      const p=s.edits
      if(!p){s.news=line('还没选改动。','选一处要修改的地方。');return}
      if(p==='restore'&&w.rev===7&&same(w,previous())||p==='reply'&&w.reply||p==='pin'&&w.pin||p==='name'&&w.guard&&w.warn){
        s.news=line('这次没有发生改动。','副本已是这份实现，版号和试验记录不变。');return
      }
      if(p==='restore'){
        s.work=previous()
        s.changes=['取回 07 版和清单']
      }else{
        const fix=p==='reply'?{reply:true}:p==='name'?{warn:true,guard:true}:{pin:true}
        s.work={...w,...fix,rev:++s.last}
        s.changes=[...s.changes,changes[p]]
      }
      s.stage='home';s.seen=blank();s.predict='';s.edits='';s.revisit=true
      const msg=changes[p]+'。现在是 '+stamp(s.work)+'。'
      record(msg)
      s.news=line(msg,'旧试验留在原版下，勾选按清单保留。'+(p==='pin'&&o.smoke&&!w.reply?'这次没有改收发。':'先试试这版原来的功能。'))
    }else if(k==='pass'){
      if(!s.predict){s.check=line('交班前先猜一次。','选一个接班人会打开的程序版号。');return}
      const guess=Number(s.predict.slice(1)),handoff=s.send
      const updated=!same(w,s.commit),oldPaper=s.note,lost=s.changes.join('、')
      if(handoff!=='note'&&updated){
        s.commit=w;s.serial++
        record('提交 '+s.serial+' · '+(s.changes.join('、')||'只改清单')+'。勾选 '+labels(w.marks)+'。')
      }
      if(handoff!=='git')s.note=sendNote(s)
      record(delivery[handoff]+'。'+(handoff==='git'?'沿用'+stamp(oldPaper)+'便笺。':s.note.text)+' 预判下一班接到 '+num(guess)+' 版。')
      s.turn++;s.revisit=true;s.work=s.commit;s.seen=blank();s.stage='home';s.edits='';s.changes=[];s.predict=''
      const gap=s.commit.rev!==w.rev?'没提交的 '+n+'没有随便笺过来。'+(lost?'这次没带过来的改动有'+lost+'。':''):
        !same(s.commit,w)?'程序版号相同。没提交的勾选没有过来。':
        handoff==='git'?'进度本仍是上一份。':handoff==='note'?'提交本来就有这套程序和勾选。':'程序、清单和便笺都在。'
      const title='第 '+s.turn+' 班打开 '+stamp(s.work)+'，'+(guess===s.work.rev?'和预判相同。':'你猜的是 '+num(guess)+' 版。')
      s.news=line(title,gap+'新窗口里还没有亲自试收发。')
      s.log=[...s.log,title+gap]
    }else if(k==='finish'){
      s.check=checkWork(s)
    }
  }

  function reading(){
    return `<section id="relay-opening">
      <h2>第一班留下什么，第二班才能直接开工？</h2>
      <p>2025 年 11 月 26 日，Anthropic 的 Justin Young 记录了一次长任务实验。目标是做一个类似 claude.ai 的全栈应用。文章举了 Opus 4.5 的例子。给它一句总要求，让 Claude Agent SDK 在多个窗口里循环，哪怕有自动压缩，也可能在一个大改动中途停下来。后来的人看到界面已经颇有样子，又容易太早收工。</p>
      <p>第一轮先换一份委托，先把成品要做到的事写全。这个案例列了<strong>超过 200 项功能</strong>，最初一项也没勾。没有公布确切的最终通过数、会话数、耗时或账单。上面三行只为让你能亲手核到最后一项。</p>
      <figure class="rl-files">
        <figcaption>首轮留下的四件东西，分别交给下一轮用</figcaption>
        <div><b>怎样启动</b><span><code>init.sh</code> 让开发服务器跑起来。后续会话还要新建对话，发一条消息，等回信。启动成功只走了开头。</span></div>
        <div><b>还缺什么</b><span><code>feature_list.json</code> 写下用户路径。每项都从 <code>passes: false</code> 开始。先挑优先级最高的未完项。</span></div>
        <div><b>上次做了什么</b><span><code>claude-progress.txt</code> 记做过的修改和结果。我要接手时，还想看见哪里没试和怎样重现。</span></div>
        <div><b>从哪版继续</b><span>第一次 Git 提交记下起点。后续提交写清改动。若这版坏了，就有机会退回一个跑得通的版本。</span></div>
      </figure>
      <p>这里的 Initializer 和 Coding Agent 用了同一套系统提示、工具与 Harness。脚注说，区别只在起始的用户提示。后续每次专心推进一个功能，做完仔细验证，再写提交与摘要。留下的代码要有条理、有文档、没有重大故障，接班人才能直接开工。留下一条提交号只解决了定位问题。</p>
      <details><summary>照着原文的开场记录，实际读了哪几个文件？</summary>
        <p>第 118–128 行先用 <code>pwd</code> 确认工作目录。接着读进度本和 <code>feature_list.json</code>，再查最近 20 条提交，找启动脚本、开服务、走基本功能。20 是这个例子取的条数。正文的编号步骤把查提交排在读清单之前。</p>
        <p>工具在第 120 行读了 <code>feature_list.json</code>。第 127 行助手说接下来要看 <code>tests.json</code>，这段没有第二次读取的结果。两处文件名是否指同一份内容，得回项目里查。要抓住的是在写下一项前发现旧故障，先把它修好。</p>
      </details>
      ${cite(own('s2-5','四种失误与两班分工'),own('s1','核对脚注'),own('s3-3','配套 Quickstart'),chapter('0/5/sec-5-1','全景 · 跨窗口接力'))}
    </section>
    <section id="relay-frames">
      <h2>五张截图里的欢迎页，来得对吗？</h2>
      <p>原文第 63–76 行给的 JSON 示例，要求进入主界面，点“新建对话”，确认创建成功，检查聊天区显示欢迎状态，再查侧栏里有没有它。把作者附的动图按出现顺序展开，留意欢迎页和侧栏新增分别在哪儿。</p>
      <figure class="rl-reel">
        <div>${[
          ['欢迎页','还没有选中新对话','intro'],
          ['新对话','侧栏多了一条，聊天区空白','empty'],
          ['已输入','输入框里有一道编程题','input'],
          ['回答中','出现代码，发送键换成停止键','stream'],
          ['有了标题','侧栏显示斐波那契相关标题','title']
        ].map(([name,what,cls],i)=>`<div class="rl-frame rl-${cls}">
          <div class="rl-sketch" aria-hidden="true"><i></i><span></span><em></em></div>
          <div><b>${i}　${name}</b><span>${what}</span></div></div>`).join('')}</div>
        <figcaption>按原动图的 0–4 帧重画。左栏短线代表选中的会话，右边是聊天区。示意图省略了历史列表和大部分正文。</figcaption>
      </figure>
      <button type="button" class="ft-text" data-exhibit="0" aria-haspopup="dialog">对照原动图的五帧 <span aria-hidden="true">↗</span></button>
      <p>欢迎画面出现在第 0 帧。到第 1 帧，侧栏已经多出一条，聊天区却是空的。如果把这组图交给我核那条 JSON，我会留下“新建后欢迎状态待查”。中间可能还出现过别的画面，文章也没说动图专为这一条测试拍摄。凭空白一帧，还判不了这个功能有错。</p>
      <p>这轮观察能跟到输入、出现回答和侧栏改题。它没有演示关页重开，也没证明那段代码算得对。画面里的“Claude 3.5 Sonnet”是被测界面上的字，不能据此认定是哪一个模型开发了应用。</p>
      <h3>给清单打勾的人也能改清单</h3>
      <p>假如有人把“点完后显示欢迎”改成“曾经显示欢迎”，同一组图就容易过关。作者要求只改 <code>passes</code>。他们发现用 JSON 比 Markdown 更少遭到不当改写，没给出误改率。格式和提示都挡不住有写权限的人改题。我会另留一份原始验收文字，交班时对着检查修改。</p>
      <p>原文还提到，有些问题跑单元测试、用 <code>curl</code> 查开发服务都看不出来。明确要求 Claude 按用户的方式用浏览器操作后，这类错误更容易暴露。可在当时的 Puppeteer MCP 路径里，Claude 看不到浏览器原生的 <code>alert</code>。上面《候潮》多请了一位能看系统提示的观察员，还让人重开一次，核对最后保住了什么。</p>
      ${cite(own('s2-3','清单原例与测试方法'),own('s3-2','动图和原文对照表'),link('Anth-23/s2-4','后来怎样保护验收条件'),chapter('1/4/sec-4-4','产品 · 还剩什么证据'))}
    </section>
    <section id="relay-change">
      <h2>能连续工作了，还要每做一项就换班吗？</h2>
      <p>把四个选择分开看。一次做多少，何时清空窗口，谁来验收，哪些东西留在窗口外，都可以单独改。2025 年这篇只展示了一个办法。专职测试员会不会做得更好，移到其他领域是否合用，作者都留作了问题。</p>
      <p>2026 年 3 月的后续文章回忆，早期用 Sonnet 4.5 时，模型靠近窗口上限会急着收尾，团队用新窗口和书面交接缓解。旧文提到 Opus 4.5 的地方，讲的是仅给一句总要求会遇到的困难。两段记录没有给出同条件的模型对赛。</p>
      <p>新方案里，Opus 4.5 提前收尾的倾向已经大为减弱。作者取消强制定期换窗，让同一会话自动压缩，仍分段做、逐段验。后来用 Opus 4.6 又取消了分段开发，保留规划和末尾评审。看那次音乐工作站的账单，构建与 QA 来回了三轮。能一口气做得更久，依然可能留下按键会亮、麦克风却没录音的缺口。</p>
      <p>OpenAI 也记录过 GPT-5.3-Codex 做设计工具的一次约 25 小时连续运行，按里程碑验证和修错。到 12 月，Anthropic 在另一项 44 张模拟客服单的试验中，规定每次退款或升级处理后再查订单，平均每单成本多了约 23%，表现没有提高。这里反复查的是同一笔订单。给换过代码的《候潮》再发一条消息，查的已经是另一版。</p>
      <p>如果要简化流程，我会拿同一版模型、同一份任务、相同工具和验收文字，一边每做一项就换窗，一边让它连续工作。两边都在相同进度临时停一次，让没看过对话的人接手。记录首次跑通旧功能的时间、漏掉的需求、重做了几项和全部成本。若连续工作也能交出可接手的版本，且更少返工，就有理由减少固定换班。</p>
      ${cite(link('Anth-10/s2-2','连续会话与逐段检查'),link('Anth-10/s2-3','拿掉 Sprint 后的三轮'),link('OAI-05/s2-4','按里程碑验证'),link('Anth-21/s2-2','另一次多查订单的代价'),own('s2-6','原文留了哪些问题'))}
    </section>`
  }

  const batches=[
    {id:7,tag:'第一包 · 改过进度条',base:true,resume:false,choice:'fix',flip:'place',
      edits:{old:'6 版展柜机续播，听见“渡口”',same:'7 版外借机开播，听见“那年”',place:'7 版外借机续播，听见“渡口”',ui:'7 版外借机续播，显示 01:12'}},
    {id:8,tag:'第二包 · 换了播放模块',base:false,resume:false,choice:'base',flip:'sound',
      edits:{ui:'8 版外借机开播，显示 00:00',sound:'8 版外借机开播，听见“那年”',same:'8 版外借机开播，耳机仍无声',old:'7 版外借机开播，听见“那年”'}},
    {id:9,tag:'第三包 · 重做播放和续播',base:true,resume:true,choice:'next',flip:'zero',
      edits:{zero:'9 版外借机续播，听见“那年”',same:'9 版外借机开播，听见“那年”',ui:'9 版外借机续播，显示 01:12',old:'7 版外借机续播，听见“那年”'}}
  ]
  const views={screen:'外借机 · 读屏幕',display:'展柜机 · 听耳机',sound:'外借机 · 听耳机'}
  const decisions={'':'先写交接意见',next:'勾续播，转做字幕',base:'先修开播',done:'整套收工',fix:'先修续播'}
  const earStart=()=>({batch:0,view:'screen',slips:[],clips:[],choice:'',flip:'',review:false,kept:[],news:''})
  const shiftLabel=s=>`<b>${batches[s.batch].tag}</b><span>交到外借机的第 ${batches[s.batch].id} 版</span>`
  const flipOptions=s=>({'':'只改下列一件',...batches[s.batch].edits})
  const ticketLabel=t=>`${t.id} 版 · ${views[t.view]} · ${t.path==='head'?'从头开播':'重开续播'}`
  function recordTrial(s,k){
    const b=batches[s.batch],view=s.view
    const id=view==='display'?6:b.id
    const start=k==='head'
    if(!start&&view==='sound'&&!s.slips.some(t=>t.id===id&&t.view===view&&t.path==='head')){
      s.news=line('外借机还没有这版的开播单。','先从头听，确认耳机能发声。这次没建立断点，也没开续播单。')
      return
    }
    let result
    if(view==='screen')result=start?'游标从 00:00 向前走。':'重开后游标从 01:12 向前走。'
    else if(view==='sound'&&!b.base)result=start?'耳机里始终无声。':'这台机器从头就无声，没法建立听到 01:12 的断点。'
    else if(start)result='听到开场白“那年春天”。'
    else result=view==='display'||b.resume?'重新戴上耳机，第一句是“渡口还在”。':'游标显示 01:12，耳机里却是“那年春天”。'
    const slip={id,view,path:k,result}
    const index=s.slips.findIndex(t=>t.id===id&&t.view===view&&t.path===k)
    if(index<0)s.slips=[...s.slips,slip]
    const no=index<0?s.slips.length:index+1
    s.news=line('单 '+no+' · '+ticketLabel(slip),result+(index<0?'':' 同一项复试，保留原单。'))
  }
  function checkEar(s){
    if(!s.review)return null
    const b=batches[s.batch]
    if(!s.choice||!s.flip||!s.clips.length)return {ok:false,html:line('还没写完。','附上试机单，再选交接意见和一张会让你改判的复核单。')}
    const picked=s.clips.map(i=>s.slips[i])
    const wrongDevice=picked.some(t=>t.view==='display')
    const stale=picked.some(t=>t.view!=='display'&&t.id!==b.id)
    const onlyScreen=picked.some(t=>t.view==='screen')
    const ears=picked.filter(t=>t.view==='sound'&&t.id===b.id)
    const found=k=>ears.some(t=>t.path===k)
    const needed=b.base?2:1
    const adequate=found('head')&&(!b.base||found('again'))&&picked.length===needed
    const correct=b.choice===s.choice,turn=b.flip===s.flip
    let reason=''
    if(wrongDevice)reason='展柜机走的是 6 版。那张单能代表本次借出的机器吗？'
    else if(stale)reason='夹进了上一版外借机的记录。请核对单头的版号。'
    else if(onlyScreen)reason='游标在走。听众耳机里的第一句话，哪张单能作证？'
    else if(!found('head'))reason='这版能不能从头播放？请找独立的开播记录。'
    else if(!adequate)reason=b.base?'开场白已经有了。在哪一句停下，重开听到了哪一句？':'先看开头这一单。还没建立断点，能用后面的动作判续播吗？'
    if(!adequate)return {ok:false,html:line('先核对你夹的试机单。',reason+' 交接意见和复核单的选择已保留。')}
    const what=correct?'交接意见有依据。':s.choice==='done'?'原委托里还有什么没交？':
      !b.base?'从头播放的那一步已经有声音了吗？':
      s.choice==='base'?'开场白在哪一单里？':'对照两句原声，游标显示的时间和耳机里的起点相同吗？'
    const why=turn?'这张单能改变判断。':s.flip==='old'?'复核的程序和手里这包是同一版吗？':
      s.flip==='same'?'再听一次开头，结果和原来的开播单有何不同？':'只有画面一项，耳机里的声音变过吗？'
    const ok=correct&&turn
    const close=[
      '开播正常，续播却从开头响起。若更正为“渡口”，就能转做字幕。',
      '开播没有声音，续播还无从验证。若开场白确实能听见，下一步是补验续播。',
      '从头和续播都听对了。下一项是字幕。若续播实从头响起，就要撤下续播那一勾。'
    ][s.batch]
    return {ok,html:line(ok?'这份交班单可以留下。':'试机单选对了。',ok?close:what+why)}
  }
  function ear(s,k,v){
    s.review=false;s.news=''
    if(k==='head'||k==='again')recordTrial(s,k)
    else if(k.startsWith('slip-')){
      const i=Number(k.slice(5))
      s.clips=s.clips.includes(i)?s.clips.filter(n=>n!==i):[...s.clips,i]
    }else if(k==='judge')s.review=true
    else if(k==='next'){
      if(s.batch>=2||!checkEar({...s,review:true})?.ok)return
      const b=batches[s.batch]
      const copy=`${b.id} 版 · 单 ${s.clips.map(i=>i+1).join('、')}。当时决定“${decisions[s.choice]}”。假如改成「${b.edits[s.flip]}」，就会改判。`
      s.kept=[...s.kept,copy]
      s.batch++;s.choice='';s.flip='';s.clips=[]
    }else s[k]=v
  }
  function listening(){
    const s=earStart()
    return `<section id="relay-listen">
      <h2>耳机里，第一句应该是什么？</h2>
      <p>口述史馆在改外借播放器。录音《河埠》从“那年春天”讲起，01:12 正好是“渡口还在”。上一班把验收文字简写成了“重开后游标在 01:12”，交来的三包程序都把续播勾成了通过。</p>
      <p>馆里另存着原委托。若同版同一项的试机单有出入，以后来的复核单为准。每换一版，先给外借机做一次独立的开播检查，听见开场白再验续播。听到 01:12 处暂停，退出，重开，第一句要从“渡口”起。走通后才轮到字幕，三包的字幕都还没做。</p>
      <div class="rl-lab rl-listen" data-rl-lab="ear">
        ${slot('batch',shiftLabel(s))}
        <p>展柜机一直用第 6 版。选一处观察，按下试机键。屏幕和耳机由不同的人记录。</p>
        ${field('view','这次请谁记录？',views)}
        <div class="ft-actions">${btn('head','从头开播')}${btn('again','停在 01:12，重开续播')}</div>
        ${feedback('heard')}
        <p>只夹本版判断需要的试机单，开播、续播各取一张。开播已坏就只夹开播。再点可放回。</p>
        <div class="rl-slips" data-rl-box="tickets"><p>还没有试机单。</p></div>
        <div class="rl-fields">${field('choice','下一班该做什么？',decisions)}</div>
        ${field('flip','只补一张复核单，哪张会推翻决定？',flipOptions(s))}
        ${main('judge','核对这份交班单')}
        ${feedback('judgment')}
        <div data-rl-box="more" hidden>${main('next','换下一包，重新接手')}</div>
        <details><summary>翻看已交的意见</summary>${slot('past','还没换过程序。')}</details>
        ${back('ear','重回第一包')}
      </div>
      <p class="ft-note">播放器和录音均为虚构，只提供试机文字记录，不播放声音。复核单只作假设。换包保留历次原单，方便查对版本。</p>
      <p>下一次交班，挑一项你很有把握的“已完成”。让没读过这段对话的人，拿着你交出去的版本，从用户的第一步开始做。在哪一步他得回头问你？</p>
      ${cite(chapter('0/5/sec-5-6','全景 · 留给两种读者的记录'),chapter('1/11/sec-11-1','产品 · 升级后哪些步骤还要留'),own('s6','证据的边界'))}
    </section>`
  }

  function mount(host){
    const one=selector=>host.querySelector(selector)
    const box=k=>one('[data-rl-box="'+k+'"]')
    const act=k=>one('[data-relay="'+k+'"]')
    const input=k=>one('[name="rl-'+k+'"]')
    function put(k,html){
      const target=box(k)
      if(target.innerHTML!==html)target.innerHTML=html
    }
    function land(target,block='center'){
      if(!target.matches('button,select'))target.tabIndex=-1
      target.focus({preventScroll:true})
      target.scrollIntoView({block,inline:'nearest'})
    }
    function paintWork(s){
      put('shift',papers(s))
      put('screen',scene(s))
      box('scopes').hidden=!s.seen.tryName
      put('news',s.news)
      box('revisit').hidden=!s.revisit
      put('sum',count(s.work.marks)+' / 3 已勾')
      const {local}=evidence(s)
      for(let i=0;i<3;i++){
        const key=act('mark-'+i),a=s.work.marks[i]
        key.setAttribute('aria-pressed',String(a))
        key.querySelector('span').textContent=a?'✓':'□'
        put('test-'+i,local[i])
      }
      const predict=input('predict')
      if(predict.options.length!==s.last-5){
        const versions=Array.from({length:s.last-6},(_,i)=>['v'+(7+i),num(i+7)+' 版'])
        predict.innerHTML=opts({'':'先选版号',...Object.fromEntries(versions)})
      }
      put('check',s.check||'')
      put('trail',trail(s))
    }
    box('heard').setAttribute('role','status')
    box('heard').setAttribute('aria-atomic','true')
    function paintEar(s){
      put('batch',shiftLabel(s))
      put('heard',s.news)
      if(input('flip').dataset.batch!==String(s.batch)){
        input('flip').innerHTML=opts(flipOptions(s))
        input('flip').dataset.batch=String(s.batch)
      }
      const tickets=box('tickets')
      if(!s.slips.length)put('tickets','<p>还没有试机单。</p>')
      else{
        tickets.querySelector('p')?.remove()
        while(tickets.children.length>s.slips.length)tickets.lastElementChild.remove()
        for(const [i,slip] of s.slips.entries()){
          const k='slip-'+i,selected=s.clips.includes(i)
          if(!act(k)){
            const body=`<span aria-hidden="true"></span><span><b>单 ${i+1} · ${ticketLabel(slip)}</b><small>${slip.result}</small></span>`
            tickets.insertAdjacentHTML('beforeend',btn(k,body))
          }
          act(k).setAttribute('aria-pressed',String(selected))
          act(k).firstElementChild.textContent=selected?'✓':'＋'
        }
      }
      const result=checkEar(s)
      put('judgment',result?.html||'')
      box('more').hidden=!result?.ok||s.batch===2
      put('past',s.kept.length?s.kept.map(row=>'<p>'+row+'</p>').join(''):'还没换过程序。')
    }
    const labs={work:[start,work,paintWork],ear:[earStart,ear,paintEar]}
    for(const panel of host.querySelectorAll('[data-rl-lab]')){
      const tag=panel.dataset.rlLab
      const [init,apply,paint]=labs[tag]
      let s=init(),history=[]
      const draw=()=>{
        paint(s)
        for(const el of panel.querySelectorAll('select')){
          const v=s[el.name.slice(3)]
          if(el.value!==v)el.value=v
        }
        act(tag+'-back').disabled=!history.length
      }
      function route(e){
        const changing=e.type==='change'
        const el=e.target.closest(changing?'select[name^="rl-"]':'button[data-relay]')
        if(!el||el.disabled||el.closest('[hidden]'))return
        const k=changing?el.name.slice(3):el.dataset.relay
        if(changing&&(el.selectedIndex<0||s[k]===el.value)){el.value=s[k];return}
        if(k==='return'){land(act('attempt'));return}
        const reset=k===tag+'-reset',undo=k===tag+'-back'
        if(reset){
          history=[];s=init()
          panel.querySelectorAll('details').forEach(node=>{node.open=false})
        }else if(undo){
          if(!history.length)return
          s=history.pop()
        }else{
          const copy={...s}
          if(tag==='work'){
            const announce=k.startsWith('mark-')||k==='alert'||k==='store'
            box('news').setAttribute('aria-live',announce?'polite':'off')
            box('news').setAttribute('aria-atomic','true')
          }
          apply(copy,k,el.value)
          if(JSON.stringify(copy)!==JSON.stringify(s)){
            history.push(s);s=copy
          }
        }
        draw()
        if(changing)return
        if(reset)land(tag==='work'?act('attempt'):input('view'))
        else if(undo)land(el.disabled?act(tag+'-reset'):el,'nearest')
        else if(k==='next')land(box('batch'))
        else if(k==='judge')land(box('judgment'))
        else if(k==='head'||k==='again'){
          el.focus({preventScroll:true})
          box('heard').scrollIntoView({block:'nearest',inline:'nearest'})
        }
        else if(k.startsWith('slip-')||k.startsWith('mark-')||k==='alert'||k==='store'){
          el.focus({preventScroll:true})
          el.scrollIntoView({block:'center',inline:'nearest'})
        }
        else if(k==='finish'||k==='pass'&&s.check)land(box('check'))
        else land(box('news'))
      }
      panel.addEventListener('click',route)
      panel.addEventListener('change',route)
      draw()
    }
  }
  window.studyFeatures['Anth-09']={
    title:'上一班说改好了，交到你手里的是哪一版？',menu,
    render(){return opening()+reading()+listening()},mount
  }
})()
