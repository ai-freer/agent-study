;(()=>{
  const choices = {less:'少了',same:'没少',unknown:'暂时判不了'}
  const volumes = {a:'甲本',b:'乙本',c:'丙本',d:'丁本'}
  const data = edition => {
    const sales = Array.from({length:20},(_,i)=>{
      const id = i+1
      const last = 50+3*id
      const sent = last + (id===2 ? -2 : id===10 ? (edition==='c' ? -2 : 3) : id===18 ? 2 : 3+id%5)
      return {id,last,sent}
    })
    const returns = [[2,1],[7,2],[10,{a:5,b:1,c:5,d:3}[edition]],[14,1],[18,3],[19,1]]
      .map(([id,amount])=>({id,amount}))
    return {sales,returns}
  }
  const number = n => String(n).padStart(2,'0')
  const describe = row => `${number(row.id)}　${'sent' in row ? row.last+' → '+row.sent : row.amount+' 件'}`
  const flat = o => JSON.stringify(o)
  const copy = o => JSON.parse(flat(o))
  const refs = links => `<p class="ft-source">${links.map(([url,text])=>`<a href="#${url}">${text}</a>`).join('　')}</p>`
  const own = (a,name) => ['source/OAI-04/'+a,name]
  const rowMark = (r,i,len,limit) => {
    if(limit==='one')return r.id===10 ? 'kept':'unused'
    return i<Number(limit)/2 || i>=len-Number(limit)/2 ? 'kept':'cut'
  }
  function strip(rows,limit){
    const marks = rows.map((r,i)=>rowMark(r,i,rows.length,limit))
    const kept = rows.filter((r,i)=>marks[i]==='kept')
    const cut = marks.filter(x=>x==='cut').length
    const words = []
    rows.forEach((row,i)=>{
      if(marks[i]==='kept')words.push(`<span>${describe(row)}</span>`)
      if(marks[i]==='cut'&&marks[i-1]!=='cut')words.push(`<em>省去 ${cut} 行</em>`)
    })
    const stats = limit==='one' ? `只查 10 号，回 1 行，另 ${rows.length-1} 行未选` :
      `共 ${rows.length} 行，回 ${kept.length} 行${cut?'，省 '+cut+' 行':'，全到'}`
    const html = `<div class="o4-size">${stats}</div>
      <div class="o4-strip" aria-hidden="true">${marks.map(type=>`<i class="o4-${type}"></i>`).join('')}</div>
      <div class="o4-output">${words.join(' ')}</div>`
    return {html,kept,has:kept.some(r=>r.id===10),stats}
  }
  function audit(p){
    const {sales,returns} = data(p.vol)
    const a = strip(sales,p.a), b = strip(returns,p.b)
    const {sent,last} = sales.find(r=>r.id===10)
    const amount = returns.find(r=>r.id===10).amount
    const net = sent-amount
    const certain = a.has && (sent<last || b.has)
    const trueDirection = net<last ? 'less':'same'
    const sound = certain ? trueDirection:'unknown'
    const math = `${sent} − ${amount} = ${net} 件，${net===last?'与上季相同':`比上季${net<last?'少':'多'} ${Math.abs(net-last)} 件`}`
    const streams = flat([a.stats,a.kept,b.stats,b.kept])
    return {a,b,sent,last,amount,net,certain,trueDirection,sound,math,streams}
  }
  const initialTrial = ()=>({vol:'a',a:'4',b:'2',answer:'',open:false,held:null,note:''})
  function trialResult(p,r){
    if(!p.answer)return ''
    const ok = p.answer===r.sound
    const prefix = ok?'判断有据。':p.answer==='unknown'?'还有一步可以算。':'这句话还站不住。'
    if(!r.a.has)return prefix+(r.b.has?'B 报了退货量，A 没交这款的发货量和上季净销。':
      '两份回件都没有 10 号。'+(ok?'省去的地方仍可能有这款的记录。':'中间省去的那些行，能排除另一种结果吗？'))
    if(!r.b.has){
      if(r.sent<r.last)return prefix+`发货只有 ${r.sent} 件，退货最少为零。就算没人退，上季也卖了 ${r.last} 件。降了多少还不能填。`
      return prefix+`发货比上季净销多 ${r.sent-r.last} 件。退多少件才会把这点差额抵消？B 里没列 10 号。`
    }
    if(!ok)return prefix+`两路都交了 10 号。本季发货 ${r.sent} 件，退了 ${r.amount} 件。扣回退货后，严格低于上季的 ${r.last} 件吗？`
    return prefix+`两路都交了 10 号。${r.math}。${r.net===r.last?'持平算「没少」。':''}`
  }
  function compare(p){
    if(!p.held)return ''
    const old = audit(p.held)
    const line = (label,x,r) => `<div><b>${label} · ${volumes[x.vol]}</b><span>A ${r.a.stats}。B ${r.b.stats}。</span>
      <span>你选了「${choices[x.answer]}」。底账为 ${r.math}。</span></div>`
    const first = line('留底',p.held,old)
    if(!p.open)return `${first}<p>改一本账或一种读法，作答后翻开底单再比。</p>`
    const now = audit(p)
    const words = [
      old.streams===now.streams?'两路回件逐项相同。':'交给模型的材料变了。',
      old.trueDirection===now.trueDirection?'实际是否下滑的结论相同。':'底账对「是否下滑」给出了相反答案。',
      old.certain===now.certain ? (old.certain?'两次都能定方向。':'两次都缺证据。') :
        old.certain?'这一次已经不能凭回件定方向。':'这一次可以凭回件定方向。'
    ]
    return first+line('这次',p,now)+`<p>${words.join('')}</p>`
  }
  function trialView(){
    const x = audit(initialTrial())
    return `<section id="experiment">
      <h2>10 号笔记本，这季卖得少了吗？</h2>
      <p class="ft-intro">书店按净销量盘点。本季发货减去本季退货，和上季净销量比。退货数不会小于零。两份账都已查完，模型拿到了下面这些行。</p>
      <div class="ft-plate o4-trial" data-o4-unit="trial">
        <figure aria-label="交给模型的两份回件">
          <div class="o4-source" id="o4-letters" tabindex="-1"><b>A　店内销量表</b><span>货号　上季净销 → 本季发货（件）</span></div>
          <div id="o4-a-rows">${x.a.html}</div>
          <div class="o4-source"><b>B　退货汇总</b><span>货号　本季退货（每款一行）</span></div>
          <div id="o4-b-rows">${x.b.html}</div>
          <figcaption>每条带按本表顺序排列。每格一行。实框已回，斜线省去，点线框未选。两条带各用自己的刻度。</figcaption>
        </figure>
        <strong id="o4-question">甲本 · 只凭这两份回件，怎么答？</strong>
        <div class="ft-actions" role="group" aria-labelledby="o4-question">
          ${Object.entries(choices).map(([key,title])=>`<button id="o4-${key}" aria-pressed="false">${title}</button>`).join('')}
        </div>
        <p class="ft-status" id="o4-answer" role="status" hidden></p>
        <div id="o4-after" hidden>
          <button id="o4-open" class="ft-primary" aria-expanded="false" aria-controls="o4-bottom">翻开 10 号底单</button>
          <div id="o4-bottom" hidden>
            <p id="o4-math"></p>
            <button id="o4-save">把这次留作对照</button>
          </div>
        </div>
        <div id="o4-compare" class="o4-compare" hidden></div>
        <button id="o4-swap" hidden>对调两次盘点</button>
        <div class="o4-ticket">
          <div class="o4-pick">
            <label>重读哪本账<select id="o4-vol">${Object.entries(volumes).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
            <label>A 的读法<select id="o4-a"><option value="4">首尾各 2 行</option><option value="8">首尾各 4 行</option><option value="18">首尾各 9 行</option><option value="20">全 20 行</option><option value="one">只查 10 号</option></select></label>
            <label>B 的读法<select id="o4-b"><option value="2">首尾各 1 行</option><option value="4">首尾各 2 行</option><option value="6">全 6 行</option><option value="one">只查 10 号</option></select></label>
          </div>
          <p class="ft-note">四本账只在 10 号的数字上有差别。每次重读都给一位新接手的模型看。留底供你对照，不给它看。</p>
          <p class="o4-notice" role="status" id="o4-trial-note"></p>
          <div class="ft-actions">
            <button id="o4-again">回到两份回件</button>
            <button id="o4-trial-back" class="ft-text" disabled>退回一步</button>
            <button id="o4-trial-reset" class="ft-reset">重读甲本</button>
          </div>
        </div>
      </div>
      <p class="ft-note">书店、件数和每次回传的行数都是虚构的。这里只按行平分首尾，省略标记不占行。全页只在内存里推演，不调用模型、执行命令或访问商店。</p>
      <h3>两个「1,000」各在数什么？</h3>
      <p>2026 年 3 月 11 日，OpenAI 介绍了为 Responses API 配的计算机环境。文章问，哪几款商品本季销量下滑？我把它拆成两条各自有输出上限的查询。一条多读几行，另一条仍按原来的上限回传。</p>
      <p>文中模型为每条命令提出输出上限，平台保留开头和结尾，标出中间省了多少。正文举的是上限 1,000 字符，样例中的 1,000 却写在省略标记里。只看这个数，推不出原文多长、两端各留多少，也算不出 Token 费用。</p>
      <p>更省事的前提是知道去哪儿找。容器里放好文件，给模型看文件位置、SQLite 的列名和含义。若只问一款，模型可以请工具按货号取。若要抓出所有下滑商品，得把比较条件用到全表上。上一笔的读法还能用吗？</p>
      ${refs([own('s2-3','托管循环和输出上限'),own('s3-1','原文数值示例'),['learn/0/2/sec-2-4','全景 · 长输出和上下文']])}
    </section>`
  }
  const initialDesk = ()=>({
    type:'hosted',policy:'allow',stage:'idea',a:false,b:'waiting',run:1,win:1,rule:false,
    method:'sent',files:[],read:0,events:[],notice:'',place:'send'
  })
  const table = (method,run,version)=>{
    const {sales,returns} = data('a')
    const net = method==='net'
    const rows = sales.map(({id,last,sent})=>{
      const amount = net ? returns.find(r=>r.id===id)?.amount||0 : 0
      const value = sent-amount
      return {id,last,sent,amount,value,diff:value-last}
    }).filter(x=>x.diff<0)
    return {method,rows,src:net?'A1 + B'+run:'A1',name:'季报-'+version+'.csv',version,checked:0}
  }
  const methodText = f=>f.method==='net'?'本季净销':'本季发货'
  const ids = f=>f.rows.map(r=>number(r.id)).join('、')
  const fileText = f=>`${f.name} · ${methodText(f)} · ${f.src} · ${f.rows.length} 款${f.checked?' · 窗口 '+f.checked+' 已核准':''}`
  const tip = (s,place,text,log=false)=>{
    s.notice = text
    s.place = place
    if(log)s.events.push({win:s.win,text})
  }
  const record = (s,where,text)=>tip(s,where,text,true)
  const checkSheet = f => {
    const net = f.method==='net'
    return `<div class="o4-sheet">
      <b>${fileText(f)}</b>
      <p>逐款比较 20 行。以下只列 ${methodText(f)}低于上季净销的款，单位为件。</p>
      <ul>${f.rows.map(r=>`<li><strong>${number(r.id)} 号</strong>　上季 ${r.last}，${net?`本季 ${r.sent} − ${r.amount} = ${r.value}`:`本季发货 ${r.sent}`}，少 ${-r.diff}</li>`).join('')}</ul></div>`
  }
  function advance(s,k,value){
    const f = s.files.at(-1)
    const idle = s.stage==='idea',out = s.stage==='client'
    switch(k){
      case 'type':case 'policy':
        if(!idle)return
        s[k] = value
        tip(s,'send',k==='type'?(s.type==='hosted'?'平台负责调度 A、B。':'A、B 要等客户端接手。'):'这份条件随本次提议送出。还未向退货服务取数。')
        break
      case 'send':
        if(idle && s.type==='custom'){
          s.stage='client'
          record(s,'send','平台把两项提议交还客户端，尚无执行记录。')
        }else if(idle || out){
          s.stage='busy'
          record(s,'send',(out?'客户端接手，在本例的工作区':'平台在两个独立的容器会话')+'启动了 A1、B1。两路都还没有回执。')
        }else tip(s,'send','两项都已启动。分别收回执，避免重复启动。')
        break
      case 'get-a':case 'get-b':
        if(idle||out){
          tip(s,'send',idle?'还只是提议。先交给编排方。':'等客户端执行。平台这次只转交了提议。')
          break
        }
        if(k==='get-a'){
          if(s.a)tip(s,'send','A1 仍是同一张销量表，共 20 行，按货号列上季净销和本季发货。未重跑。')
          else{
            s.a=true
            record(s,'send','A1 核过销量表。20 行，列为货号、上季净销、本季发货。'+(s.b==='ready'?'两份数据齐了。':'目前还没有本季退货表。'))
          }
        }else if(s.b==='ready'){
          tip(s,'send',`B${s.run} 已入库，本季有 6 款发生退货。没有重复导入。`)
        }else if(s.b==='denied'){
          s.run=2
          s.b='waiting'
          record(s,'send','另一份已获准的请求 B2 单独启动。B1 仍为拒绝，B2 还没回。A1 保持原状。')
        }else if(s.policy==='block'&&s.run===1){
          s.b='denied'
          record(s,'send','B1 被出口策略挡下，未联系退货服务，没有 B 表。没有拿到数据，不能据此把退货记为零。')
        }else{
          s.b='ready'
          record(s,'send',`B${s.run} 经获准出口取回本季退货。6 款已按货号汇总入库。`+(s.a?'两份数据齐了。':'A1 还没回。'))
        }
        break
      case 'rule':
        if(s.rule)tip(s,'make','本窗口已经读过这份规则。')
        else {
          s.rule=true
          record(s,'make','读到 v2 正文。用本季发货扣除本季退货，严格低于上季净销才列入。退货汇总完整时，没列的款退货为零。')
        }
        break
      case 'method':
        s.method=value
        tip(s,'make',`下一份草表改用${methodText(s)}。`+(f?`现有的 ${f.name} 仍按${methodText(f)}算。`:'还没写文件。'))
        break
      case 'make':
        if(!s.a){
          tip(s,'make','还没收到 A1 核表回执。没有写新文件。')
        }else if(s.method==='net'&&s.b!=='ready'){
          tip(s,'make',`没有可用的退货表，B${s.run}${s.b==='denied'?' 已被拒绝。':' 还没回。'}没有写新文件。`)
        }else{
          const next = table(s.method,s.run,s.files.length+1)
          s.files.push(next)
          s.read=0
          record(s,'make',`写入 ${next.name}。按${methodText(next)}取出 ${next.rows.length} 款，返回文件名和行数。尚未核对新文件。`)
        }
        break
      case 'compact':
        s.win++
        s.rule=false
        s.read=0
        record(s,'verify',`换到窗口 ${s.win}，保留任务、技能路径${f?'和 '+f.name+' 的位置':''}。这次没有带入规则全文或回读行。工作区和已发请求未变。`)
        break
      case 'read':
        if(!f)tip(s,'verify','工作区还没有草表。')
        else{
          s.read=f.version
          record(s,'verify',`回读 ${f.name}，按${methodText(f)}列了 ${ids(f)} 号。来源 ${f.src}。`)
        }
        break
      case 'sign':
        if(!f)tip(s,'verify','还没有待核的工作表。')
        else if(s.read!==f.version)tip(s,'verify',(f.checked?`窗口 ${f.checked} 的签核仍有效。`:'')+`此窗没有 ${f.name} 的内容。只凭文件位置或行数，无法核对用的是哪种销量。`)
        else if(!s.rule)tip(s,'verify','看得见表里的数字，但此窗只有技能入口。先核对 v2 的原话。')
        else if(f.method!=='net'){
          const message = s.b==='ready'
            ? '退货表虽在，这版没有用它。再写一版，比对两份货号。'
            : '退货数据还没到。不能报成净销量。'
          tip(s,'verify',`${f.name} 的来源只有 A1。${message}`)
        }else if(f.checked)tip(s,'verify',`${f.name} 在窗口 ${f.checked} 已核准，沿用原记录。没有再签。`)
        else{
          f.checked=s.win
          record(s,'verify',`${f.name} 符合 v2。来源 ${f.src}，降幅对应 ${ids(f)} 号。已核准本地表，没有发给别人。`)
        }
        break
    }
  }
  function phase(s,channel){
    if(s.stage==='idea')return '待提议'
    if(s.stage==='client')return '等客户端'
    if(channel==='a')return s.a?'已核 20 行':'等核表'
    if(s.b==='waiting')return '等取数'
    return s.b==='ready'?'已入 6 行':'出口拒绝'
  }
  function lane(s,channel){
    const a=channel==='a'
    const active=s.stage==='busy'
    const heard=active && (a?s.a:s.b!=='waiting')
    const denied=!a && s.b==='denied'
    const label=a?'A1　销量':'B'+s.run+'　退货'
    return `<div class="o4-lane"><b>${label}</b><div aria-hidden="true" class="o4-path ${s.stage==='idea'?'':'o4-proposed'} ${active?'o4-began':''} ${heard?'o4-arrived':''} ${denied?'o4-denied':''}"><i></i><i></i><i></i></div><span>${phase(s,channel)}</span></div>`
  }
  function recordLines(s){
    return s.events.length?`<ol>${s.events.map(r=>`<li>窗口 ${r.win}　${r.text}</li>`).join('')}</ol>`:'尚无执行记录。'
  }
  function deskView(){
    const s=initialDesk()
    return `<section id="o4-desk">
      <h2>请把整本账做成一张表</h2>
      <p>另开一份委托。用甲本和书店的《商品季报》v2，列全比上季卖得少的款，附每款少了多少件。只存工作区。店内有二十款的销量表，退货表得从本季的退货服务取。</p>
      <p>三月原文里，模型可以提议调用 Shell，执行要交给平台。它说当时提示里要提到使用 Shell，模型得学过如何提出命令，举的是 GPT-5.2 及后续型号。这里假定这两点已经满足。换成自定义工具，平台把调用交还给客户端，客户端要有自己的程序接住。</p>
      <div class="ft-plate o4-desk" data-o4-unit="desk">
        <h3>接两路回件</h3>
        <div class="o4-pick">
          <label>核表和取数交给<select id="o4-type"><option value="hosted">托管工具</option><option value="custom">自定义工具</option></select></label>
          <label>B1 请求的目标<select id="o4-policy"><option value="allow">在获准范围内</option><option value="block">未获准</option></select></label>
        </div>
        <p class="ft-note">演练中两种工具共用工作区和出口策略。只有 A、B 这两项的执行方可选。你可以自己决定先收哪一路。两路的进度由应用记录，换窗时仍可查。</p>
        <div id="o4-rails">${lane(s,'a')}${lane(s,'b')}</div>
        <div class="ft-note">三点依次为提议、启动、回执。实线为已经走过的路，叉表示拒绝。</div>
        <div class="ft-actions">
          <button id="o4-send" class="ft-primary">提交这两项提议</button>
          <button id="o4-get-a">收 A1 回执</button>
          <button id="o4-get-b">收 B1 回执</button>
        </div>
        <p role="status" hidden class="ft-status" id="o4-send-note"></p>
        <h3>按哪一列取数？</h3>
        <p>书店把日常步骤和模板装在同一份技能包（Skill）里。平台按技能 ID 取到名称和说明，把 v2 包解到容器里，再把元数据和路径放入模型上下文。模型可以请 Shell 读正文、运行包里的脚本。本店签表前要在当前窗口核对规则和文件。</p>
        <div class="o4-folder">
          <strong>商品季报 v2</strong>　生成季度商品对照表
          <code>shop/v2/SKILL.md</code><span id="o4-skill">当前窗口只有技能入口。</span>
        </div>
        <div class="ft-actions">
          <button id="o4-rule">读 v2 正文</button>
          <label>和上季净销比<select id="o4-method"><option value="sent">本季发货</option><option value="net">本季净销</option></select></label>
          <button id="o4-make">查询并另存草表</button>
        </div>
        <p role="status" hidden class="ft-status" id="o4-make-note"></p>
        <h3>这个窗口里能核准吗？</h3>
        <p class="ft-note">可以先核，也可以中途换窗。这里故意让新窗口只带走任务和位置，试试少带几行有什么影响。原文没有指定压缩后保留哪几行。</p>
        <div id="o4-folder-list" class="o4-files">工作区尚无草表。</div>
        <div id="o4-window">窗口 1 · 未读 v2 正文 · 尚未回读草表</div>
        <div id="o4-preview" hidden></div>
        <div class="ft-actions">
          <button id="o4-compact">压缩后换窗</button>
          <button id="o4-read">回读最新草表</button>
          <button id="o4-sign" class="ft-primary">核准这版</button>
        </div>
        <p role="status" hidden class="ft-status" id="o4-verify-note"></p>
        <details id="o4-register"><summary>查值班记录和各版底稿</summary>
          <p class="ft-note">这份留档给读者查账。打开留档不会让模型重读。</p>
          <div id="o4-history">尚无执行记录。</div><div id="o4-drafts"></div>
        </details>
        <div class="ft-actions">
          <button id="o4-desk-back" class="ft-text" disabled>退回一步</button>
          <button id="o4-desk-reset" class="ft-reset">重开委托</button>
        </div>
        <p class="ft-note">退回只重演本例。换窗不清空工作区，现实中也不能靠重演撤回已经发生的事。</p>
      </div>
      <h3>两个会话，一份上下文</h3>
      <p>以前的 Code Interpreter 只跑 Python。文章里的 Shell 基于 Unix 工具，也能运行 Go 或 Java 程序，甚至启动服务。这里最有用的是，两件互不依赖的事可以一起提出来。</p>
      <p>Responses API 把用户要求、先前对话和工具说明组到一起。模型提议后，平台可让各条命令在独立会话中同时运行。各路边做边回，API 按来源整理成结构化结果，放进下一次请求。模型可以等、追加命令或收尾。它不再提出命令，循环就可以结束。至于交的表合不合要求，要另看表里的数字。</p>
      <p>上面的练习只截取两路各自的最终回执。查销量表时可以先读结构，作表时再在工作区里按货号合并两份数据。出口代理会查目的地和访问权限，留下可观察的流量记录。按文中的设计，模型和容器只见占位符，实际认证材料只在出口加给获准的目标。能取到数据，也还得分别核对季度和退货口径。</p>
      <p>取数失败怎么办？作者开头就提到超时和重试，后文没有给出超时阈值、重试次数或业务去重协议。本例 B1 明确被挡在出口，才有条件改用另一份已获准的请求。若只知道没等到回执，我会先找对端记录，尤其是可能重复记账的操作。</p>
      ${refs([own('s2-5','文件、数据库与网络'),own('s2-6','技能三步预载'),own('s2-7','从取数到交表'),['learn/2/1/sec-1-1','工程 · 运行环境与会话']])}
    </section>`
  }
  function windowView(){
    return `<section id="o4-context">
      <h2>压缩过一次，旧账还能去哪儿找？</h2>
      <p>先定位时间。命令刚返回时，<strong>输出上限</strong>决定哪些行能装进这一次回件。用过几轮工具，历史越来越长，<strong>Compaction</strong> 才处理已有的对话状态。假如某个数字从未回传，后面又没人补查，把对话压得再好也找不回那个数字。</p>
      <p>原文介绍两种入口。服务端可以按阈值自动压缩，压缩前容得下小幅超额。需要自己选时点的调用方也能单独请求 <code>/compact</code>。新窗口由加密的压缩项和先前窗口里有价值的片段组成。这篇文章没有给出容忍量或逐项保留率。</p>
      <p>开发时，一次 Codex 运行遇到压缩错误，团队会另开一个 Codex 来查。这个故事说明了他们怎样查错。要知道书店能不能放心交班，我会另做一次对照。保留同一批账与同一版规则，让两班各交一份表，只让其中一班中途换窗。按货号对照两份表，核对漏项和误报，再记补读次数与总耗时。若只是一次查一款，我会先试一条只读查询。</p>
      <h3>如果连容器都换了呢？</h3>
      <p>三月文章讲容器里的文件如何支持连续工作，没有承诺容器保留多久。四月，Anthropic 在 Managed Agents 里把会话日志放到执行环境和编排程序之外。程序重启后能再取一段旧事件。若日志只记过文件名，旧容器又已回收，调出日志仍不能验表。需要跨环境交接时，我会另存获准保留的表、来源批次和核对记录。</p>
      <p>九月 OpenAI 介绍 Agents API 公开测试版，平台维护编排程序，执行环境则可由 OpenAI、合作方或调用者提供。接手别人的流程时，我会先问由谁运行，再问那份表能从哪儿取回。只看产品名称推不出答案。</p>
      ${refs([own('s2-4','压缩项和触发时机'),own('s6','文章留下的空白'),['source/Anth-11/s2','会话日志如何支持恢复'],['source/OAI-12/s2','编排和执行分开选'],['learn/1/4/sec-4-4','产品 · 返回后再验一次']])}
    </section>`
  }
  const cases = {
    red:{label:'红厅',packed:true,limit:2},
    blue:{label:'蓝厅',packed:true,limit:3},
    gold:{label:'金厅',packed:false,limit:2}
  }
  const fixes = {pack:'申请修订封包',take:'按编号补取清点行',note:'改交接摘录',ok:'无需再补'}
  const pair = {pack:[1,2],take:[2,3],note:[3,4]}
  const allPrints = [17,24,31]
  const list = prints => prints.join('、')
  const fileIds = included => included ? allPrints : [17,31]
  function investigate(code,mutation=''){
    const orig = cases[code]
    const packed = mutation==='pack' ? !orig.packed : orig.packed
    const limit = mutation==='limit' ? 5-orig.limit : orig.limit
    const stock = fileIds(packed)
    const limited = stock.length>limit
    const receipt = limited ? [stock[0],stock.at(-1)] : stock
    const notes = mutation==='carry' ? receipt : [receipt[0],receipt.at(-1)]
    const fault = !stock.includes(24)?'pack':!receipt.includes(24)?'take':!notes.includes(24)?'note':'ok'
    const items = [
      `委托原件。三幅都要收入，编号 ${list(allPrints)}。`,
      `封包清点。逐一打开，实有 ${stock.length} 幅，编号 ${list(stock)}。`,
      `传给旧窗口。上限 ${limit} 行，收到 ${limited?'17、〔省 1 行〕、31':list(receipt)}。`,
      `交给新窗口。编目员的摘录写着 ${list(notes)}。`
    ]
    return {items,fault,stock,receipt,notes,limit,packed}
  }
  const initialAppeal = ()=>({batch:'red',marks:[],job:'',verdict:'',passed:false,twist:'',prediction:'',tested:false})
  function diagnose(s){
    const x=investigate(s.batch)
    const match=s.job===x.fault
    const needed=pair[x.fault], exact=s.marks.length===2 && needed.every(i=>s.marks.includes(i))
    if(!s.job)return '还差一项处理意见。'
    const feedback = {
      pack:'再比较委托和当时实际打开的图。重做封包会变更哪一幅？',
      take:'重取只能取到封包里有的图。旧窗口收到的那份回件，和当时的清点相差哪一幅？',
      note:'改交接摘录只能补回旧窗口实际拿到的编号。先看它收到什么。'
    }
    if(!match)return (exact?'两张记录夹住了第一处缺口。处理办法再查一遍。':'先查这项处理能改变什么。')+feedback[s.job]
    if(!exact){
      const sorted = [...s.marks].sort()
      if(s.marks.length!==2)return `处理方向对了。勾了 ${s.marks.length} 张，请只留紧挨着缺口的两张。`
      if(sorted[1]!==sorted[0]+1)return '处理方向对了。两张记录之间还隔着一步，那里会不会已经少了一幅？'
      if(sorted[0]<needed[0])return '处理方向对了。你挑的两张都还有 24 号。'
      return '处理方向对了。你挑的两张都没有 24 号，再往前找它最后出现在哪里。'
    }
    s.passed=true
    return `应先${fixes[s.job]}。${needed[0]} 号记录里还有 24，到 ${needed[1]} 号记录才缺。`+
      ({pack:'完整回传也补不出实物。',take:'封包有图，首次回传省掉了一行。',note:'旧窗口拿到了全部编号，交接时漏抄了中间一幅。'})[s.job]
  }
  function counterfactual(s){
    if(!s.twist||!s.prediction)return '先挑一项改动，再预测这次要做什么。'
    const before=investigate(s.batch), now=investigate(s.batch,s.twist)
    const compared = now.fault===before.fault ? '处理位置没有变。' : '这次要换一种处理。'
    const unchanged=s.prediction===now.fault?'处理办法判断对了，但这项改动没能让你改判。':'预测没有对上。'
    if(s.twist==='next')return unchanged+'三行的上限只管下一批，这一批没有任何一张记录改变。换个条件重试。'
    if(now.fault===before.fault)return unchanged+compared+(s.twist==='carry'?'摘录抄全了手上的编号，但旧窗口手里的材料已经缺图。':'只改传回的行数，不能改变已经封好的实物。')+'再试一个条件。'
    if(s.prediction!==now.fault)return compared+'预测还没对上。对照两条编号经过的路径，再找 24 号在何处消失。'
    return '预测成立。'+(now.fault==='ok'?'目录恢复了三幅，不用再补。':`现在要先${fixes[now.fault]}。`)+`原来那批依然要先${fixes[before.fault]}。`
  }
  const fixOptions=(allowOk=false)=>Object.entries(fixes).filter(([k])=>allowOk||k!=='ok').map(([k,title])=>`<option value="${k}">${title}</option>`).join('')
  function printed(x){
    return `<dl class="o4-proof"><div><dt>封包实物</dt><dd>${list(x.stock)}</dd></div>
      <div><dt>旧窗回件</dt><dd>${list(x.receipt)}${x.stock.length>x.receipt.length?'（中间省 1 行）':''}</dd></div>
      <div><dt>交接摘录</dt><dd>${list(x.notes)}</dd></div></dl>`
  }
  function appealView(){
    const x=investigate('red')
    return `<section id="o4-appeal">
      <h2>摄影展收到了一封申诉</h2>
      <p class="ft-intro">「我送来三幅照片，目录里怎么只有 17 和 31？」三间展厅都收到了同样的申诉。先挑一间，从交接摘录往回查，决定从哪里开始补救。</p>
      <p>每间展厅各有一个封好的图包，清点工具把每幅图的编号写成一行。编目员在换窗前只手抄回件的首尾，接班人按摘录印了目录。这里能取到当时的四份记录，顺序固定。手抄是馆方的做法。</p>
      <div class="ft-plate o4-appeal" data-o4-unit="appeal">
        <label>申诉来自<select id="o4-batch">${Object.entries(cases).map(([k,h])=>`<option value="${k}">${h.label}</option>`).join('')}</select></label>
        <fieldset class="o4-receipts">
          <legend>勾相邻的两张记录，夹住 24 号第一次消失的地方。</legend>
          ${x.items.map((item,i)=>`<label><input id="o4-proof-${i+1}" type="checkbox"><b>${i+1}</b><span id="o4-item-${i+1}">${item}</span></label>`).join('')}
        </fieldset>
        <div class="ft-actions">
          <label>先做什么<select id="o4-job"><option value="">选处理办法</option>${fixOptions()}</select></label>
          <button id="o4-judge" class="ft-primary">核对申诉</button>
        </div>
        <p id="o4-diagnosis" class="ft-status" role="status" hidden></p>
        <div id="o4-if" hidden>
          <h3>只改一处，能换个处理办法吗？</h3>
          <p>另演一遍。选一处能改变这次决定的条件，后面的记录随之重算。原批次留作对照。</p>
          <div class="o4-pick">
            <label>改哪一处<select id="o4-twist">
              <option value="">选一项</option>
              <option value="next">下批回传限三行</option>
              <option value="limit">本批改为三行</option>
              <option value="pack">封包不收 24 号</option>
              <option value="carry">照抄整份回件</option>
            </select></label>
            <label>这次先做什么<select id="o4-prediction"><option value="">先作预测</option>${fixOptions(true)}</select></label>
          </div>
          <button id="o4-play" class="ft-primary">重演这次交接</button>
          <p id="o4-replay" role="status" class="ft-status" hidden></p>
          <div class="o4-compare" id="o4-timeline" hidden></div>
        </div>
        <div class="ft-actions">
          <button id="o4-appeal-back" class="ft-text" disabled>退回一步</button>
          <button id="o4-appeal-reset" class="ft-reset">重新受理</button>
        </div>
      </div>
      <p>下次碰到一份少了几行的交付，先找两张能接起来的记录。一张还看得见要找的东西，紧接着的一张就看不见了。拿不到这两张时，先说明还缺哪份记录，别急着重做整批。</p>
      ${refs([own('s3-2','原文两处图示留下了什么'),own('s9','重读时要重测哪些前提'),['learn/0/4/sec-4-1','全景 · 选怎样的工具']])}
    </section>`
  }
  const snapshot = ({vol,a,b,answer})=>({vol,a,b,answer,open:true})
  function editTrial(s,key,value){
    if(key in choices){
      if(s.answer===key)return
      s.answer=key
      s.open=false
      s.note=''
    }else if(key==='open'){
      s.open=!s.open
    }else if(key==='save'){
      s.held=snapshot(s)
      s.note='已留下这次答复。改一次读法或换一本账。'
    }else if(key==='swap'){
      const was=snapshot(s)
      Object.assign(s,s.held,{held:was,note:'两份盘点已经对调。'})
    }else if(['a','b','vol'].includes(key)){
      s[key]=value
      s.answer=''
      s.open=false
      const {a,b}=audit(s)
      const current=x=>x.has?'，含 10 号':'，未见 10 号'
      s.note=`已重读${volumes[s.vol]}。A 回 ${a.kept.length} 行${current(a)}。B 回 ${b.kept.length} 行${current(b)}。${s.held?'留底不变。':''}`
    }
  }
  function editAppeal(s,key,value){
    if(key==='batch'){
      Object.assign(s,initialAppeal(),{batch:value})
    }else if(key==='job'||key.startsWith('proof-')){
      if(key==='job')s.job=value
      else{
        const mark = Number(key.at(-1))
        s.marks = value?[...new Set([...s.marks,mark])]:s.marks.filter(i=>i!==mark)
      }
      Object.assign(s,{passed:false,verdict:'',twist:'',prediction:'',tested:false})
    }else if(key==='judge'){
      s.verdict=diagnose(s)
    }else if(key==='twist'||key==='prediction'){
      s[key]=value
      s.tested=false
    }else if(key==='play')s.tested=true
  }
  function mount(host){
    const get = id=>host.querySelector('#o4-'+id)
    const html = (id,value)=>{get(id).innerHTML=value}
    const show = (id,visible)=>{get(id).hidden=!visible}
    const setText = (id,text)=>{
      if(get(id).textContent!==text)get(id).textContent=text
    }
    const notify=(id,text)=>{
      show(id,!!text)
      setText(id,text)
    }
    const pick = (s,keys)=>keys.forEach(k=>{
      if(get(k).value!==s[k])get(k).value=s[k]
    })
    function drawTrial(s){
      const a=audit(s)
      pick(s,['a','b','vol'])
      html('a-rows',a.a.html)
      html('b-rows',a.b.html)
      setText('question',`${volumes[s.vol]} · 只凭这两份回件，怎么答？`)
      for(const k of Object.keys(choices))get(k).setAttribute('aria-pressed',String(k===s.answer))
      notify('answer',trialResult(s,a))
      show('after',s.answer)
      show('bottom',s.open)
      setText('open',s.open?'收起 10 号底单':'翻开 10 号底单')
      get('open').setAttribute('aria-expanded',String(s.open))
      setText('math',s.open ? `底单 · A 第 10 行，上季 ${a.last} 件，本季发货 ${a.sent} 件。B 第 3 行，退货 ${a.amount} 件。${a.math}。`+
        (a.certain?'回件足以判断方向。':'只凭刚才的回件还不能定方向。'):'')
      const distinct = s.held && flat(s.held)!==flat(snapshot(s))
      show('compare',s.held)
      html('compare',compare(distinct?s:{...s,open:false}))
      show('swap',distinct && s.open)
      setText('trial-note',s.note)
    }
    function drawDesk(s){
      pick(s,['type','policy','method'])
      get('type').disabled=get('policy').disabled=s.stage!=='idea'
      get('send').setAttribute('aria-disabled',String(s.stage==='busy'))
      setText('send',s.stage==='client'?'由客户端接手执行':s.stage==='idea'?'提交这两项提议':'两项已启动')
      setText('get-a',s.a?'重看 A1 回执':'收 A1 回执')
      setText('get-b',s.b==='denied'?'另用已获准的 B2':(s.b==='ready'?'重看':'收')+' B'+s.run+' 回执')
      html('rails',lane(s,'a')+lane(s,'b'))
      setText('skill',s.rule?'已读。上季净销和本季净销比，后者扣除当季退货。只列严格下滑的商品。':'当前窗口只有技能入口。')
      const f=s.files.at(-1)
      html('folder-list',s.files.length?`<b>工作区 · 共 ${s.files.length} 份</b><span>最新 ${f.name}，${f.rows.length} 款${f.checked?`，窗口 ${f.checked} 已核准`:'，待核准'}。</span>`:'工作区尚无草表。')
      setText('window',`窗口 ${s.win} · ${s.rule?'已读 v2':'未读 v2 正文'} · ${s.read?'已回读 '+f.name:'尚未回读草表'}`)
      show('preview',s.read)
      html('preview',s.read?checkSheet(f):'')
      html('history',recordLines(s))
      html('drafts',s.files.map(checkSheet).join(''))
      for(const where of ['send','make','verify'])notify(where+'-note',s.place===where?s.notice:'')
    }
    function drawAppeal(s){
      const now=investigate(s.batch)
      const updateChoice = (key,text)=>{
        const option=get('twist').querySelector('[value='+key+']')
        if(option.textContent!==text)option.textContent=text
      }
      updateChoice('limit',now.limit===2?'本批改为三行':'本批改为两行')
      updateChoice('pack',now.packed?'封包不收 24 号':'封包补入 24 号')
      pick(s,['batch','job','twist','prediction'])
      now.items.forEach((text,i)=>{
        setText('item-'+(i+1),text)
        get('proof-'+(i+1)).checked=s.marks.includes(i+1)
      })
      notify('diagnosis',s.verdict)
      show('if',s.passed)
      const both = s.tested && s.twist && s.prediction
      notify('replay',s.tested?counterfactual(s):'')
      show('timeline',both)
      html('timeline',both?`<div><b>${cases[s.batch].label}原批</b>${printed(now)}</div>
        <div><b>另演一次</b>${printed(investigate(s.batch,s.twist))}</div>`:'')
    }
    const move = node=>{
      node.focus({preventScroll:true})
      node.scrollIntoView({block:'center',inline:'nearest'})
    }
    function fit(node,reply){
      const end=reply && !reply.closest('[hidden]') ? reply : node
      const a=node.getBoundingClientRect(),b=end.getBoundingClientRect()
      if(a.top<108 || a.bottom>window.innerHeight-12 || b.bottom>window.innerHeight-12){
        node.scrollIntoView({block:'center',inline:'nearest'})
      }
    }
    function listen(unit,init,update,draw,entry){
      const board=host.querySelector(`[data-o4-unit=${unit}]`)
      const undo=get(unit+'-back')
      const restored=host.ownerDocument.createElement('p')
      restored.className='o4-restored'
      restored.setAttribute('role','status')
      undo.parentElement.after(restored)
      let current=init()
      const past=[]
      function dispatch(e){
        const click=e.type==='click'
        const node=e.target.closest(click?'button':'select,input')
        if(!node || !board.contains(node) || node.closest('[hidden]') || node.disabled || node.getAttribute('aria-disabled')==='true')return
        const k=node.id.slice(3)
        const value=node.type==='checkbox'?node.checked:node.value
        if(node.tagName==='SELECT'&&node.selectedIndex<0){
          node.value=current[k]
          return
        }
        if(k==='again'){
          move(get('letters'))
          return
        }
        const reset=k===unit+'-reset',back=k===unit+'-back'
        if(reset){
          past.length=0
          current=init()
          board.querySelectorAll('details').forEach(el=>{el.open=false})
        }else if(back){
          if(!past.length)return
          current=past.pop()
        }else{
          const next=copy(current)
          update(next,k,value)
          if(flat(next)===flat(current))return
          past.push(current)
          current=next
        }
        draw(current)
        undo.disabled=past.length===0
        restored.textContent=reset?'本次推演已经重置。':back?(past.length?'已退回一步。':'已回到开头。'):''
        if(reset || back&&!past.length){
          move(get(entry))
          return
        }
        if(back){
          move(node)
          return
        }
        if(k==='save'||k==='swap'){
          move(get('compare'))
          return
        }
        const reply = unit==='desk'?current.place+'-note':k==='judge'?'diagnosis':k==='play'?'replay':
          k in choices?'answer':k==='open'?'math':unit==='trial'?'trial-note':''
        fit(node,reply?get(reply):null)
      }
      board.addEventListener('click',dispatch)
      board.addEventListener('change',dispatch)
    }
    for(const key of ['question','compare'])get(key).tabIndex=-1
    listen('trial',initialTrial,editTrial,drawTrial,'question')
    listen('desk',initialDesk,advance,drawDesk,'type')
    listen('appeal',initialAppeal,editAppeal,drawAppeal,'batch')
  }
  window.studyFeatures['OAI-04']={
    title:'两路回件都到了，10 号到底卖得怎样？',
    menu:[['experiment','10 号卖少了吗'],['o4-desk','做一张季报'],['o4-context','换窗后去哪儿查'],['o4-appeal','目录漏了一张图']],
    render(){return trialView()+deskView()+windowView()+appealView()},
    mount
  }
})()
