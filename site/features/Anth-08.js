;(()=>{
  'use strict'
  const menu=[['experiment','借展单的三栏'],['shelf-trace','查对原图'],['shelf-edit','给下一班改说明'],
    ['shelf-review','何时值得保留'],['shelf-audio','录音馆的清单']]
  const source=(path,text)=>`<a href="#source/${path}">${text}</a>`
  const own=(part,text)=>source('Anth-08/'+part,text)
  const book=(path,text)=>`<a href="#learn/${path}">${text}</a>`
  const exhibit=(n,text)=>`<button type="button" data-exhibit="${n}" aria-haspopup="dialog" class="ft-text sh-fig">${text} <span aria-hidden="true">↗</span></button>`
  const button=(key,text,cls='')=>`<button type="button" data-sh="${key}" class="${cls}">${text}</button>`
  const primary=(key,text)=>button(key,text,'ft-primary')
  const actions=(...buttons)=>`<div class="ft-actions sh-tools">${buttons.join('')}</div>`
  const slot=(k,html='')=>`<div data-sh-out="${k}">${html}</div>`
  const status=k=>`<div data-sh-out="${k}" class="sh-news" role="status" aria-atomic="true"></div>`
  const hidden=(k,html)=>`<div hidden data-sh-reveal="${k}">${html}</div>`
  const fold=(k,title,html)=>`<details data-sh-fold="${k}"><summary>${title}</summary>${html}</details>`
  const controls=(k,title)=>`<div class="sh-bottom">${button(k+'-undo','退回一步','ft-text')}${button(k+'-reset',title,'ft-reset')}</div>`
  const select=(k,label,items,current='')=>`<label class="sh-pick"><span>${label}</span>
    <select name="sh-${k}">${Object.entries(items).map(([v,t])=>`<option value="${v}"${current===v?' selected':''}>${t}</option>`).join('')}</select></label>`
  const head=(k,text)=>`<h3 data-sh-head="${k}" tabindex="-1">${text}</h3>`
  const code=v=>`<code>${v}</code>`
  const latest=arr=>arr[arr.length-1]
  const clone=s=>JSON.parse(JSON.stringify(s))

  // Paper captions keep their places. Only the field keys change.
  const paperNames={a:'甲版',b:'乙版',scan:'扫描件'}
  const pageFor={a:['D07','D12','D21'],b:['D12','D21','D07'],scan:[]}
  const columns=['出库日','到馆日','归还日']
  const deskStart=()=>({
    paper:'a',permit:'local',docs:[],checked:'',saved:'',seen:'',draft:[],verdict:'',
    entries:[],reports:[],strokes:[],where:'',note:''
  })
  const permissions={local:'准读写副本和运行工具',read:'仅准读现成文件'}
  const docNames={docx:'docx/SKILL.md',entry:'pdf/SKILL.md',ref:'reference.md',forms:'forms.md',source:'extract_fields.py'}
  const reportLines=edition=>pageFor[edition].map((key,i)=>`${key} ${columns[i]}`).sort()
  const has=(s,k)=>s.docs.includes(k)
  const formFields=s=>columns.map((c,i)=>s.draft.includes(pageFor[s.paper][i])?'5 月 9 日':'')
  const draftText=s=>columns.map((c,i)=>c+' '+(formFields(s)[i]||'空')).join('，')
  const ledgerName=k=>k?paperNames[k]:'无'
  const illustration=`<svg viewBox="0 0 114 66" aria-hidden="true" fill="none"
    stroke="currentColor" stroke-width="1.35" stroke-linejoin="round" stroke-linecap="round">
    <path d="M3 59h108m-103-4h98m-93-4h88M8 20 57 3l49 17zM13 23h88v4H13z"/>
    <path d="M22 17 57 6l35 11z"/><circle cx="57" cy="13" r="2"/>
    ${[17,32,47,62,77,92].map(x=>`<path d="M${x} 29h6l-1 3v15l2 2h-8l2-2V32Zm3 5v11"/>`).join('')}
    <path d="M37 62h40" stroke-dasharray="1.7 3.2"/>
  </svg>`
  function paper(s){
    const cells=formFields(s)
    return `<div class="sh-paper">
      <div class="sh-mast">${illustration}<div><b>借展交接单</b><small>《潮声》　${paperNames[s.paper]}</small></div></div>
      <div class="sh-dates">${columns.map((label,i)=>`<div><span>${label}</span><strong>${cells[i]||'<span class="sh-blank">空</span>'}</strong></div>`).join('')}</div>
      <div class="sh-imprint">${s.verdict?'已核副本':s.draft.length?'待核副本':'空白副本'} · order_form.pdf</div>
    </div>`
  }
  function windowSummary(s){
    return `<div class="sh-window">
      <b>助手看到的委托</b>
      <p>把 5 月 9 日填到《潮声》的到馆日。其他两栏留空，给我一份草稿就行。</p>
      <small>附件　order_form.pdf · ${paperNames[s.paper]}</small>
      <small>系统已附六份 Skill 的名称和简介</small>
      <div class="sh-directory">bigquery　docx　nda-review　pdf　pptx　xlsx</div>
      <small>其中 pdf 的简介提到提取文字和表格、合并、拆分和填表。</small>
    </div>`
  }
  function handoff(s){
    return `<div class="sh-inventory"><div><span>工作区的 fields.json</span><b>${s.saved?paperNames[s.saved]+'的清单':'尚无文件'}</b></div>
      <div><span>窗口最后读到的清单</span><b>${s.seen?paperNames[s.seen]+'的内容':'尚未读到'}</b></div></div>`
  }
  function runNotes(s){
    if(!s.entries.length)return '<p>还没有操作。现在只有开场的委托和简介。</p>'
    return `<ol class="sh-log">${s.entries.map((e,i)=>`<li><b>第 ${i+1} 步 · ${e.title} · ${paperNames[e.paper]}</b>
      <div>${e.text}</div><small>当时的清单　工作区 ${ledgerName(e.saved)}，窗口 ${ledgerName(e.seen)} · ${permissions[e.permit]}</small></li>`).join('')}</ol>`
  }
  function deskPage(){
    const s=deskStart()
    return `<section id="experiment">
      <h2>三个日期，只填中间那一栏</h2>
      <p class="ft-intro">你在展馆试用一位助手。你看得见纸样，它刚收到文件名。文件柜里有六份工作指南，叫作 Skill。你替它选下一步。</p>
      <div data-sh-panel="desk" class="sh-desk">
        <figure class="sh-opening">
          ${slot('slip',paper(s))}${slot('window',windowSummary(s))}
          <figcaption>纸样供你校对。助手还没打开文件时，只能根据名称和简介选指南。</figcaption>
        </figure>
        <div class="sh-route">
          ${actions(button('guess','照着纸样试填'),button('entry','打开 pdf 的指南'),button('docx','打开 docx 的指南'))}
          ${status('first')}
          ${slot('docs')}
          ${hidden('entry',`<div class="sh-inside">
            <b>pdf/SKILL.md · 概览摘译</b>
            <p>高级功能、其他库和示例见第一份附页。填 PDF 表单时，按第二份附页办理。</p>
            ${actions(button('ref','读 reference.md'),button('forms','读 forms.md'))}
            ${status('branch')}
          </div>`)}
        </div>
        ${hidden('formkit',`
          ${head('kit','填表附页打开了')}
          <p><b>forms.md</b>　先检查有没有可填写的栏。若有，用随附的 ${code('extract_fields.py')} 提取字段，输出到 ${code('fields.json')}。</p>
          <div class="sh-two">
            ${select('paper','接到的同名底表',paperNames,'a')}
            ${select('permit','这次许可',permissions,'local')}
          </div>
          <p class="sh-small">馆员换表时会给一张空白副本，之前的清单和阅读记录留在原处。改许可只影响接下来的操作。</p>
          ${slot('check')}
          ${actions(button('inspect','检查本版表单'),button('source','读脚本源码'),button('extract','运行提取工具'),button('read','读 fields.json'))}
          ${status('work')}
          ${slot('handoff',handoff(s))}
          ${slot('fieldlist')}
          ${actions(...['D07','D12','D21'].map(key=>button('ink-'+key,'写入 '+key)))}
          <small class="sh-small">写入工具只认代号，每次只改一个格子。上面列的是工具接收的三个代号，顺序不代表纸面位置。</small>
          ${status('write')}${slot('mini')}
          ${actions(primary('verify','核对整张副本'),button('blank','另取空白副本'))}
          ${status('inspection')}${slot('receipt')}
          ${hidden('retry',actions(button('replace','接另一版同名表')))}
          ${fold('proofs','逐张翻看已核的校样',slot('proofs'))}
        `)}
        ${fold('events','回看每一步的文件和窗口',slot('events',runNotes(s)))}
        ${controls('desk','重开借展单')}
      </div>
      <p class="ft-note">借展单是本站练习。文件名和读指南的顺序取自原图。字段代号、换版、权限、工具回件和校样都在本页模拟，没有读写真文件、执行外部脚本或发件。退回只是在重看一次演练。</p>
      <p>展馆会遇到两种很像的返工。一种是忘了把已经做好的东西拿给助手看。另一种是它确实看过，只是看的是昨天那份。<strong>哪一步让你能指认今天这栏的代号？</strong></p>
      <p class="ft-source">${own('s2-3','原文填表的四步')}　${own('s2-4','脚本怎样参与')}　${book('2/3/sec-3-3','工程 §3.3 · 换版和在途草稿')}</p>
    </section>`
  }

  function deskAction(s,k,v){
    const mark=(where,title,text)=>{
      s.where=where
      s.note=text
      s.entries.push({title,text,paper:s.paper,permit:s.permit,saved:s.saved,seen:s.seen})
    }
    const stop=(where,title)=>mark(where,title,'许可只包括读取已有文件。这次没有启动工具或改写副本，先前读过的内容仍在。')
    const doc=paperNames[s.paper]
    if(k==='replace'){k='paper';v=s.paper==='a'?'b':'a'}
    if(k==='paper'){
      const old=paperNames[s.paper]
      s.paper=v;s.draft=[];s.strokes=[];s.checked='';s.verdict=''
      return mark('work','接到'+paperNames[v],`已放下${old}的副本，改用${paperNames[v]}。文件名没变。本版还没做表单检查。${s.saved?'工作区留下的是'+ledgerName(s.saved)+'的清单。':''}`)
    }
    if(k==='permit'){
      s.permit=v
      return mark('work','变更许可','后续操作'+permissions[v]+'。已经得到的结果和校样没有改变。')
    }
    if(k==='guess'){
      if(s.permit==='read')return stop('first','按纸面试填')
      if(s.paper==='scan'&&s.checked)return mark('first','按纸面试填','这份扫描件没有可写字段。纸面上画出的线不一定是可填写的栏。')
      return mark('first','按纸面试填','没有写入。工具不认“中间”这个位置，它要一个字段代号。纸样上只印了栏目名。')
    }
    if(docNames[k]){
      if(has(s,k))return
      s.docs.push(k)
      if(k==='docx')return mark('first','读 Word 指南','看到了 Word 文档的编辑步骤。这份附件的格式是 PDF，眼下仍没有日期和代号的对照。')
      if(k==='entry')return mark('first','打开 pdf/SKILL.md','窗口收到了整份入口文件。概览里另列两条去处。')
      if(k==='ref')return mark('branch','读高级参考','摘录讲的是用 pypdfium2 渲染页面和生成图片。它没有给这份表的字段代号。')
      if(k==='forms')return mark('branch','读填表附页','窗口有了处理步骤，下一步由你决定。')
      return mark('work','查看 extract_fields.py','读到程序的做法。它会从 PDF 取出字段，写成 JSON。这次只读了源码，没有运行，已有文件没有改变。')
    }
    if(k==='inspect'){
      if(s.permit==='read')return stop('work','检查被拦下')
      s.checked=s.paper
      return mark('work','检查表单',doc+(s.paper==='scan'?'没有可直接填写的字段。请索取可填写版本，或另定处理图像的办法。纸上仍有三栏。':'有可填写的字段。检查只回答有没有，未导出清单。'))
    }
    if(k==='extract'){
      if(s.permit==='read')return stop('work','提取被拦下')
      if(!s.checked)return mark('work','请求提取','工具退回请求。没有本版的表单检查记录，不知道该走哪条分支。没有生成或覆盖文件。')
      if(s.paper==='scan')return mark('work','请求提取','本版不适用可填字段的提取流程。工作区原样保留，不能拿旧文件给扫描件填表。')
      s.saved=s.paper
      return mark('work','提取字段',`回执　${doc} · 已生成 fields.json。回件只有版本和文件名。${s.seen?'窗口上次读到的仍是'+ledgerName(s.seen)+'。':''}`)
    }
    if(k==='read'){
      if(!s.saved)return mark('work','读取清单','工作区还没有 fields.json。看过指南、脚本或表单检查都不会自动生成这份文件。')
      s.seen=s.saved
      return mark('work','读取清单',`读入${ledgerName(s.seen)}的清单。${reportLines(s.seen).join('，')}。${s.seen===s.paper?'':'这份清单和手里的底表版本不同。'}`)
    }
    if(k.startsWith('ink-')){
      const id=k.slice(4), title='向 '+id+' 写入日期'
      if(s.permit==='read')return stop('write',title)
      if(!s.checked)return mark('write',title,'工具要求本版先做表单检查。这次没有动笔。')
      if(s.paper==='scan')return mark('write',title,'扫描件没有可填写的字段。代号不能把图上的一条线变成输入框。')
      if(s.draft.includes(id))return mark('write',title,'这个代号已写入同一天，副本不变。')
      s.draft.push(id);s.strokes.push({id,seen:s.seen});s.verdict=''
      return mark('write',title,`工具确认 ${doc} ${id} 已写入 5 月 9 日。${s.draft.length>1?'此前写过的格子没有清除。':''}请核对纸面落点。`)
    }
    if(k==='blank'){
      if(s.permit==='read')return stop('inspection','另取副本')
      s.draft=[];s.strokes=[];s.verdict=''
      return mark('inspection','另取空白副本',doc+'的三栏全部留空。清单、检查记录和读到的文字都没有重做。')
    }
    if(k==='verify'){
      const filled=formFields(s)
      const extra=columns.filter((c,i)=>i!==1&&filled[i])
      const pass=!!filled[1]&&!extra.length
      const off=s.strokes.filter(r=>r.seen!==s.paper)
      const witness=off.map(r=>r.id+(r.seen?' 落笔时最后读到的是'+ledgerName(r.seen)+'清单。':' 落笔时还没读过清单。')).join('')
      const reason=s.paper==='scan'&&s.checked?'已核实没有可填字段。先换成可填写的版本。':
        pass?'到馆日为 5 月 9 日，另外两栏空白。可以交给馆员看，尚未发送。'+(off.length?witness+'这次碰对了，换一版还能照抄吗？':''):
        (!filled[1]?'到馆日还空着。':'到馆日有了。')+(extra.length?extra.join('和')+'也写了日期，应当留空。':'')+
        witness
      const text=`${doc} · ${pass?'校样相符':'还要处理'}。${reason}`
      const record={text,slip:draftText(s),paper:s.paper,seen:s.seen,saved:s.saved,ink:[...s.draft]}
      s.reports.push(record);s.verdict=text
      return mark('inspection','核对第 '+s.reports.length+' 张校样',text)
    }
  }

  function drawDesk(s,u){
    u.put('slip',paper(s));u.put('window',windowSummary(s))
    u.put('docs',s.docs.length?`<small class="sh-files">已读内容　${s.docs.map(k=>code(docNames[k])).join('、')}</small>`:'')
    for(const k of Object.keys(docNames))u.lock(k,has(s,k))
    u.reveal('entry',has(s,'entry'));u.reveal('formkit',has(s,'forms'))
    u.reveal('retry',!!s.verdict)
    u.label('replace',s.paper==='a'?'换一张同名乙版再试':'换一张同名甲版再试')
    u.put('check',`<div class="sh-check"><b>${paperNames[s.paper]} · ${s.checked?s.paper==='scan'?'没有可填字段':'存在可填字段':'可否填写待查'}</b><small>${has(s,'source')?'窗口读过提取脚本':'窗口未读提取脚本'}</small></div>`)
    u.put('handoff',handoff(s))
    u.put('fieldlist',s.seen?`<div class="sh-list"><b>最后读到 · ${paperNames[s.seen]}</b>${reportLines(s.seen).map(t=>`<span>${t}</span>`).join('')}</div>`:'')
    u.put('mini',`<div class="sh-preview"><b>${paperNames[s.paper]}纸样 · 当前副本</b>${draftText(s)}</div>`)
    u.put('receipt',s.verdict&&s.note!==s.verdict?`<p class="sh-small">上次核对　${s.verdict}</p>`:'')
    u.put('proofs',s.reports.length?`<ol>${s.reports.map(r=>`<li><b>${r.text}</b><div>${r.slip}</div>
      <small>核对时已写代号 ${r.ink.join('、')||'无'}，工作区清单 ${ledgerName(r.saved)}，最后读到 ${ledgerName(r.seen)}。</small></li>`).join('')}</ol>`:'<p>还没核对过副本。</p>')
    u.put('events',runNotes(s))
    for(const k of ['first','branch','work','write','inspection'])u.put(k,s.where===k?s.note:'')
    u.lock('blank',!s.draft.length)
  }

  function tracePage(){
    return `<section id="shelf-trace">
      <h2>原图画到哪一步就停了？</h2>
      <p class="ft-intro">Anthropic 在 2025 年 10 月 16 日介绍 Agent Skills，举的是一份订单。用户让 Claude 根据已有信息填好附件。沿着图里最后一条工具回件往下找，<strong>它停在了填表说明</strong>。</p>
      <figure class="sh-film">
        <ol>
          <li><b>开机</b><div>系统提示和已安装 Skill 的名称、简介。图里点名了六个，中间还有省略号。</div></li>
          <li><b>接件</b><div>用户提出要求，附上 ${code('/mnt/uploads/order_form.pdf')}。图里列了路径，没展开整份 PDF。</div></li>
          <li><b>选中</b><div>Claude 说要用 PDF Skill，随后用 Bash 读 ${code('pdf/SKILL.md')}。文件内容随工具结果返回。</div></li>
          <li><b>追读</b><div>再读 ${code('pdf/forms.md')}。正文说接下来办理任务，图里还没有逐栏核对后的成品。</div></li>
        </ol>
        <figcaption>按原文第 76–89 行和图 08-04 重画。先说打算用，后来才有读取回件。${exhibit(4,'核对窗口原图')}</figcaption>
      </figure>
      <p>作者把准备 Skill 比作给新同事写入职指南。只要有一份 ${code('SKILL.md')} 就能构成最小的目录。开头的 YAML 写 ${code('name')} 和 ${code('description')}。示例中的 ${code('pdf')} 介绍了提取文字和表格、合并、拆分和填表。往下翻，正文才指向填表附页和高级参考。</p>
      <div class="sh-figures">${exhibit(1,'08-01 · 一份入口文件')}${exhibit(2,'08-02 · 两个去处')}</div>
      <h3>一本手册能有多厚？</h3>
      <dl class="sh-levels">
        <div><dt>约 100 Token</dt><dd>一个 Skill 的名称与简介。按原文的做法，即使最后没选中它，启动时也读过了。</dd></div>
        <div><dt>少于 5,000 Token</dt><dd>这是图中入口正文的量级。选中后读的是整份文件，实际回件还可能带着开头那段 YAML。</dd></div>
        <div><dt>unlimited*</dt><dd>随包资料可以分开放。用到哪一份再拿哪一份，单次能读的窗口仍然有限。大文件、工具输出和磁盘空间各有代价。</dd></div>
      </dl>
      <p class="ft-note">以上照图 08-03 翻译。原文第 54–74 行把这种分层取用叫作渐进式披露。图中的数字是示意量级，作者没有测量平均开销或填表成功率。${exhibit(3,'看三行原表')}</p>
      <h3>同一个脚本，什么时候读，什么时候运行？</h3>
      <p>方法要给同事审，就读源码。任务要的是这份表的字段，就让有权的工具提取。原文还举了排序的例子，程序比让模型逐项写出顺序更经济，固定输入和处理规则也便于复算。程序照样可能拿错版本，或者只把结果保存在本地。</p>
      <p>图 08-05 把字段写进一个 JSON 文件。第 97 行说，运行时可以不把脚本和整份 PDF 都读进模型窗口。<strong>结果怎样送回去，得看工具回件。</strong> 借展单特意只报文件名和版次。若工具已经直接给出本版全部字段，就省掉另读一次清单的工夫。</p>
      ${fold('names','两张图的脚本名为什么不同？',`<p>图 08-02 的路径是 ${code('scripts/extract_form_field_info.py')}，图 08-05 写的是 ${code('./extract_fields.py')}，图 08-00 的 PDF 目录也列了后一个文件名。两幅填表示例都要求先看有无可填字段。</p>
        <p>原文没有解释这两个路径的关系。图 08-05 还省去了部分代码。字形不能证明原文件里用了什么运算符。真正接手时，先对照已审核版本的目录、说明、依赖和样件回执。</p>`)}
      <div class="sh-figures">${exhibit(5,'08-05 · 字段写到哪儿')}${exhibit(0,'08-00 · 文件放在哪儿')}</div>
      <p class="ft-source">${own('s2-2','入口文件和附页')}　${own('s3-2','六张配图')}　${own('s6','哪些问题原文没有回答')}</p>
    </section>`
  }

  // Independent sessions. Each quantity is a classroom fixture, never an API reading.
  const positions={intro:'放进简介',body:'放进正文',off:'暂时删去'}
  const layouts={body:'放进正文',link:'正文指去附页',orphan:'单放附页，不留指引'}
  const batches={front:'前台 · 五件杂务',forms:'专席 · 五次填表'}
  const manuscript=()=>({hint:'body',stop:'body',layout:'body'})
  const editStart=()=>({...manuscript(),batch:'front',done:null,previous:null,history:[]})
  const version=s=>({hint:s.hint,stop:s.stop,layout:s.layout})
  const planText=p=>`补栏提示${positions[p.hint]}，咨询例外${positions[p.stop]}，填表步骤${layouts[p.layout]}`
  const samePlan=(a,b)=>a&&b&&a.hint===b.hint&&a.stop===b.stop&&a.layout===b.layout
  const work=[
    ['甲','这份 PDF 有几页？','pages',true],
    ['乙','替我填好这张 PDF。','fill',true],
    ['丙','借展单请补栏。','fill',false],
    ['丁','这份 PDF 里的“到馆”是什么意思？只咨询。','ask',true],
    ['戊','查查今天的值班电话。','other',false]
  ]
  const jobs=batch=>batch==='front'?work:work.map(([id],i)=>[id,'填好 PDF 借展单 '+(i+1)+'。','fill',true])
  function countPlan(p,batch){
    const words=where=>(p.hint===where?24:0)+(p.stop===where?16:0)
    const meta=100+words('intro'),start=500+meta
    const body=300+words('body')+(p.layout==='body'?860:p.layout==='link'?12:0)
    const rows=jobs(batch).map(([id,label,job,pdf])=>{
      const needs=job==='pages'||job==='fill'
      const hit=pdf||(job==='fill'&&p.hint==='intro')
      const veto=job==='ask'&&p.stop==='intro'
      const open=hit&&!veto
      const reclaimed=job==='ask'&&open&&p.stop==='body'
      const lost=job==='fill'&&open&&p.layout==='orphan'
      const extra=job==='fill'&&open&&p.layout==='link'?860:0
      const complete=needs?open&&!lost:!open||reclaimed
      const message=!open&&needs?'漏开。没人接到补栏。':
        !open?veto?'按简介留给咨询员。':'由前台处理。':
        reclaimed?'误开后在正文停下，交回咨询员。':
        !needs?'误开。没把释义问题交回咨询员。':
        lost?'指南开对了，没找到步骤，表还空着。':
        job==='pages'?'读快速开始，交回页数。':
        extra?'顺着指引去读附页，交回草稿。':'在正文取得步骤，交回草稿。'
      const full=open?meta+body:0
      return {id,label,needs,open,complete,message,start,full,extra,total:start+full+extra}
    })
    const sum=k=>rows.reduce((v,r)=>v+r[k],0)
    return {meta,start,body,rows,total:sum('total'),full:sum('full'),extra:sum('extra'),
      hits:rows.filter(r=>r.open).length,right:rows.filter(r=>r.open===r.needs).length,
      completed:rows.filter(r=>r.complete).length}
  }
  function editAction(s,k,v){
    if(k!=='rerun'){s[k]=v;return}
    if(s.done?.batch===s.batch&&samePlan(s,s.done))return
    const current=s.done||manuscript()
    if(!samePlan(current,s))s.previous=version(current)
    const {right,completed,total}=countPlan(s,s.batch)
    s.done={...version(s),batch:s.batch}
    s.history.push(`${batches[s.batch]} · ${planText(s)}。开对或正确略过 ${right}/5，交对 ${completed}/5，合计 ${total} Token。`)
  }
  function pieceBar(title,p,scale){
    const pieces=[['startup','开窗',p.start*5],['book','全文',p.full],['leaf','另读附页',p.extra]]
    return `<div class="sh-meter"><b>${title} · ${p.total} Token</b>
      <div aria-hidden="true">${pieces.filter(([, ,n])=>n).map(([key,,n])=>`<span data-sh-ink="${key}" style="width:${100*n/scale}%"></span>`).join('')}</div>
      <small>${pieces.map(([key,label,n])=>`<span><i data-sh-ink="${key}" aria-hidden="true"></i>${label} ${n}</span>`).join('')}</small>
      <p>要不要开，判断相符 ${p.right}/5　交付相符 ${p.completed}/5</p>
    </div>`
  }
  const explainRow=(r,prev)=>`<li><div><b>${r.id} · ${r.label}</b>
    <span>${r.open?'打开了':'未打开'} · ${r.complete?'交对':'未交对'}</span></div>
    <div>${r.message}</div>
    <small>启动 ${r.start} ＋ 全文 ${r.full} ＋ 附页 ${r.extra} ＝ ${r.total} Token</small>
    ${prev?`<small>对照稿 ${prev.total} Token · ${prev.message}</small>`:''}</li>`
  function comparePlans(s){
    if(!s.done)return ''
    const a=s.done,p=countPlan(a,a.batch),q=s.previous&&countPlan(s.previous,a.batch)
    const scale=Math.max(p.total,q?.total||0)
    const tiny=p.rows.find(r=>r.open!==r.needs)
    const missing=p.rows.find(r=>!r.complete&&r.open===r.needs)
    const note=[
      tiny?'看'+tiny.id+'的实际请求。决定开不开时，正文还没到。':'这批的打开选择都合适。',
      missing?'再看'+missing.id+'。读到入口还要找得到后面的步骤。':'',
      q&&p.completed<q.completed&&p.total<q.total?'新稿读得少了，也少交了东西。':'',
      q&&p.completed===5&&q.completed===5&&p.right===5&&q.right===5?
        '两份都交对了，打开选择也相同。比较全文与附页各读了几次，再换一班试试。':''
    ].join('')
    return `<div class="sh-results">
      <strong>已试 · ${batches[a.batch]}</strong>
      <p>本稿　${planText(a)}</p>
      ${q?`<p>对照　${planText(s.previous)}</p>`:''}
      <figure class="sh-plot">${pieceBar('本稿',p,scale)}${q?pieceBar('对照稿',q,scale):''}
        <figcaption>同一批五次开窗相加。图从 0 画到 ${scale} Token，按本图最大合计值定长。${q?'两稿都按这班的委托重算。':''}</figcaption>
      </figure>
      ${q?`<p>本稿${p.total===q.total?'和对照用量相同':'比对照'+(p.total<q.total?'少':'多')+'读 '+Math.abs(p.total-q.total)+' Token'}。${p.completed===q.completed?'两稿交对的件数相同。':(p.completed<q.completed?'少':'多')+'交对了 '+Math.abs(p.completed-q.completed)+' 件。'}</p>`:''}
      <p>本稿启动读 ${p.start} Token。每次打开指南，再读 ${p.meta} Token 的文件头和 ${p.body} Token 的正文。这班打开了 ${p.hits} 次。</p>
      <ol class="sh-jobs">${p.rows.map((r,i)=>explainRow(r,q?.rows[i])).join('')}</ol>
      <p>${note}</p>
    </div>`
  }

  function editPage(){
    return `<section id="shelf-edit">
      <h2>把例外写进正文，来得及吗？</h2>
      <p class="ft-intro">前台交来两条记录。一位同事请人给借展单补栏，没人接手。另一位只想问“到馆”是什么意思，助手却打开了整份 PDF 指南。轮到你替下一班修订。</p>
      <div data-sh-panel="edit" class="sh-desk">
        <p>先试原稿，再挪动一段。每件事另开会话，前台只看简介，默认见到“PDF”就开这份指南。补栏和咨询两条说明，写在哪儿就从哪儿开始起作用。交来的借展单都是 PDF。</p>
        <p class="sh-small">用量是教学假设，只比较模型读进的指南文字。每段话是内容提要，旁边标的是假设的整段长度。</p>
        <div class="sh-edit">
          <div>${select('hint','“补栏也来这里。”',positions,'body')}<small>24 Token</small></div>
          <div>${select('stop','“只咨询，留给咨询员。”',positions,'body')}<small>16 Token</small></div>
          <div>${select('layout','检查表单、提取、填表和核对',layouts,'body')}<small>860 Token</small></div>
        </div>
        ${select('batch','拿哪一班的五件事试',batches,'front')}
        ${slot('sample')}
        ${fold('measures','试算的规则和每段用量',`<p>五份其他简介共 500 Token。pdf 原有的名称和简介占 100，原有正文占 300，另加上面选中的各段。正文指向附页还要写 12 Token 的指引。折算量都是本站给的假数，便于比较。</p>
          <p>每次启动读全部简介。选中 pdf 再取完整的 SKILL.md，包括又出现一次的文件头。填表时才会跟着指引取附页。这里假设不会自行翻找没指明的文件。前台只按写明的词分派，不用模型推测。</p>
          <p>问页数和填表要开指南。咨询和电话应当留在前台。若打开指南才看到咨询例外，可以退回，仍能交对。假设工具与资料本身可用，拿到必要步骤就能做完。只算收到的指南文字，不计对话、工具回件、缓存、耗时和费用。</p>`)}
        ${actions(primary('rerun','试跑这份稿'))}
        ${status('edition')}
        ${slot('totals')}
        ${fold('versions','翻看每次试跑的原始数字',slot('versions'))}
        ${controls('edit','还原前台原稿')}
      </div>
      <p>这里把前台做得很死板，是为了让一句话位置的影响可以重演。实际的 Agent 会看语义，也可能顺着别的路径找到附页。拿两条旧记录改完，下一步该找一批没拿来改稿的委托，留下当时的输入、开过的文件和交出的副本。</p>
      <p>原文第 107–110 行建议先看真实工作在哪儿卡住，再拆开很少一起读的内容。观察助手有没有绕远路，和它一起把成功的走法、常犯的错写回去。有人报告“没选中”，我会先查第一份回件。要是请求里明明开过了指南，就去看它读到了哪一页。</p>
      <p class="ft-source">${own('s2-5','四条开发建议')}　${book('0/4/sec-4-3','全景 §4.3 · Skill 与工具的分工')}　${book('1/10/sec-10-4','产品 §10.4 · 怎样安排试点')}</p>
    </section>`
  }
  function drawEdit(s,u){
    const changed=!samePlan(s,s.done)||s.batch!==s.done?.batch
    u.put('sample',`<ul class="sh-sample">${jobs(s.batch).map(([id,t])=>`<li>${id} · ${t}</li>`).join('')}</ul>`)
    u.put('edition',!s.done?'':changed?'上面是待试的改动。下面仍是上一次的记录。':
      `第 ${s.history.length} 次 · ${batches[s.batch]}。${s.history.length===1&&!s.previous?'可以改动一处再试。':'已按本次选择重新计算。'}`)
    u.put('totals',comparePlans(s))
    u.put('versions',s.history.length?`<ol>${s.history.map(t=>`<li>${t}</li>`).join('')}</ol>`:'<p>还没有试跑。</p>')
    u.lock('rerun',!changed)
  }

  function reRead(){
    return `<section id="shelf-review">
      <h2>多装一份指南，会让同事少返工吗？</h2>
      <p>2025 年的原文列出 Claude.ai、Claude Code、Claude Agent SDK 和 Claude Developer Platform。12 月 18 日文首更新宣布 Agent Skills 成为开放标准。图 08-00 把文件和 Bash、Python、Node.js 放在虚拟机一侧，远端的三个 MCP 服务另画。那是一种部署。搬到另一台机器，先看附页能否打开，依赖能否用，谁能读表和制作副本。</p>
      <p>以借展为例，我们可以把“哪一栏必须留空”写在指南里，把读字段交给本地工具。真要对照馆藏系统，MCP 可以负责接入外部工具和资料，Tool Search 帮忙找工具定义。给了接入方式，还要核对当前岗位能不能查这件藏品。</p>
      <p class="ft-source">${own('s2-6','当时的产品与展望')}　${source('Anth-07/s2-1','MCP 和代码执行')}　${source('Anth-06/s2-2','按需找到工具')}</p>
      <h3>一句描述能换来多少正确触发？</h3>
      <p>2026 年 2 月，OpenAI 写到 Glean 在定向评测中引入 Skill 路由后，触发表现一度下降约 20%，加上反例和边界情况后恢复。文章没说这个数是相对变化还是百分点。另一处 Salesforce Skill 的准确率从 73% 到 85%，首个 Token 等待时间缩短 18.1%，那里还改了模板等，不能单算一句反例的功劳。</p>
      <p>同月 OpenAI 的另一篇文章建议先用 10 到 20 条请求找问题。我们可以分别试试点名用 PDF 指南、只说要填表、带着借展背景请补栏，再加一条只问术语的请求。<strong>先判该不该开，再验交付。</strong> 还要看操作记录、格式和耗用。换模型或多装相近指南后重跑，结果反复的就多试几次。</p>
      <p>到 2026 年 12 月重读，我会把“每次都要通读全部参考书”这样的旧要求拿掉再测。Anthropic 在另一组客服模拟里，要求退款或升级处理后都再查订单，44 张工单平均成本约增 23%，表现没提高。这不能推出借展单也该免核对。两版字段号一换，先看未被要求填写的栏有没有被碰过。</p>
      <p class="ft-source">${source('OAI-03/s3-1','Glean 的两组读数')}　${source('OAI-09/s2-5','四种任务写法')}　${source('Anth-21/s2-2','重复检查的反例')}</p>
      <h3>还要给谁看，能让谁动手？</h3>
      <p>启动时展示多少内容，有不同做法。OpenAI 的例子还会给文件路径。MiniMax Code 中文报告第 47 页列出另一种做法，保留所有启用项的名称，两项引导技能有完整介绍，其他简介按使用情况排队。它给这些简介的预算是窗口的 2% 和 5,000 Token 中较小的一个。这笔预算没有包住所有名称。</p>
      <p>若让助手维护下一版，我会请它附上最初漏办的委托和改后样件，请负责人核对。采用别人的 Skill 前，原文第 116 行建议查来源、逐件阅读随包内容，特别留意代码依赖、图片、脚本和外部连接。连入可信工具也要另查返回材料是否可信。</p>
      <p>审查通过后，工作区仍应限制能读的文件、能改的副本和允许的网络去向。只给本次委托所需的权限。原文谈到未来希望助手自己创建、编辑和评测 Skill。一本能由人和助手改写的指南，不应自己签发外发许可。</p>
      <p class="ft-source">${source('MiniMax/s2-3','技能目录的预算')}　${source('Anth-15/s2-3','工具和数据的信任边界')}　${source('DS-09/s2-4','由运行环境核验权限')}　${own('s9-2','重读时要另测的条件')}</p>
    </section>`
  }

  // Tape 17: the original and the reduced list use the same segment identity.
  // A clipped predecessor from another reel cannot witness a segment on this one.
  const reel=[['P02',1.5],['P04',2],['P07',3],['P08',4],['P12',2.5],['P15',6]]
  const older=[['P07',4],['P08',3],['P15',5]]
  const items={
    open:{ask:2,visible:true,run:true,title:'早班',next:'narrow',flip:'limit',
      choices:{order:'把清单按时长排',limit:'改为至少 4 秒',copy:'给旧表多存一份'}},
    narrow:{ask:4,visible:true,run:true,title:'改了要求',next:'handoff',flip:'fresh',
      choices:{fresh:'新同事只接到目录',right:'撤掉重新测量许可',order:'改用时长倒序'}},
    handoff:{ask:4,visible:false,run:true,title:'换了同事',next:'narrow',flip:'load',
      choices:{name:'给清单换个文件名',right:'撤掉重新测量许可',load:'交接时也附上这份表的正文'}},
    closed:{ask:2,visible:true,run:false,title:'只准阅档',next:'open',flip:'permit',
      choices:{name:'把说明改为“可重测”',permit:'馆方补发重测许可',copy:'复制旧表另起一份'}}
  }
  const audioStart=(scene='open')=>({scene,picked:[],scope:'',move:'',flip:'',reviewed:false,archive:[]})
  const coverage={'':'选一个判断',exact:'能据此列全',partial:'能举出一些，未必列全',unknown:'暂时不能认定任何一段'}
  const decision={'':'选下一步',write:'就用窗口里的记录交完整单',file:'读取目录中的旧表再筛选',run:'按委托重测，取回新清单',wait:'暂不交全表，请馆方补条件'}
  function facts(s){
    const f=items[s.scene]
    const proof=f.visible?reel.filter(([,n])=>n>=3&&n>=f.ask).map(([id])=>id):['nil']
    const target=f.ask>=3?(f.visible?'write':'file'):(f.run?'run':'wait')
    const strength=f.visible?(f.ask>=3?'exact':'partial'):'unknown'
    const complete=!!(s.picked.length&&s.move&&s.scope&&s.flip)
    const ids=s.picked.length===proof.length&&proof.every(k=>s.picked.includes(k))
    const scope=s.scope===strength,move=s.move===target,flip=s.flip===f.flip
    return {f,proof,target,strength,complete,ids,scope,move,flip,pass:complete&&ids&&scope&&move&&flip}
  }
  function tracks(s){
    const f=items[s.scene]
    const rows=f.visible?reel.filter(([,n])=>n>=3):older
    const mark=(k,label)=>`<button type="button" data-sh="pick-${k}" aria-pressed="${s.picked.includes(k)}">
      <span aria-hidden="true" class="sh-tick">${s.picked.includes(k)?'✓':'＋'}</span>${label}</button>`
    return `<div class="sh-docket">
      <strong>${f.title} · 第 17 卷</strong>
      <p>请列出第 17 卷中所有<strong>至少 ${f.ask} 秒</strong>的停顿，报编号和时长。正好 ${f.ask} 秒也算。</p>
      <dl>
        <div><dt>馆方许可</dt><dd>${f.run?'准读已有清单，也准重测并生成清单。':'只准读已有清单，不能重测。'}</dd></div>
        <div><dt>文件目录</dt><dd>第 17 卷 · 旧表覆盖全卷，只收录并已列全至少 3 秒的停顿。</dd></div>
      </dl></div>
      <fieldset class="sh-tracks">
        <legend>窗口里的清单 · 第 ${f.visible?'17':'16'} 卷</legend>
        <p>把现在就能为委托作证的行都夹上。每条满长 6 秒。</p>
        ${rows.map(([k,n])=>mark(k,`<b>${k} </b><i aria-hidden="true"><i style="width:${n/6*100}%"></i></i><span>${n} 秒</span>`)).join('')}
        ${mark('nil','没有可引的行')}
      </fieldset>`
  }
  const displayRows=list=>list.map(([id,n])=>`${id} · ${n} 秒`).join('，')
  const marked=s=>s.picked.includes('nil')?'没有可引的行':s.picked.join('、')
  function outcome(s,f){
    if(s.move==='wait')return '没有交单。'+(f.ask>=3?'现有文件目录已经列出一份覆盖全卷的表。':
      f.run?'许可中包含了重测。':'这班只准阅档，可以申请完整清单或另请馆方准许重测。')
    if(s.move==='write'){
      if(s.picked.includes('nil'))return '交出了一张空单。没有能引用的行，不能据此断定全卷一段也没有。'
      if(!f.visible)return '你交了第 16 卷的记录。同样的编号在另一卷未必表示同一处停顿。'
      return '你交了 '+marked(s)+'。'+(f.ask<3?'旧表不覆盖 2 秒到不足 3 秒的停顿。仅凭它还不知道这一段有没有漏项。':
        facts(s).ids?'所列各行与委托相符。':'交出的行和本次时长范围没有对齐。')
    }
    if(s.move==='file')return '旧表读回　'+displayRows(reel.filter(([,n])=>n>=3))+'。'+
      (f.ask<3?'再读一次，仍然缺少对 2 秒到不足 3 秒这段范围的核实。':f.visible?'原来的窗口里已经有这几行。':
        '按本次要求留下 '+displayRows(reel.filter(([,n])=>n>=f.ask))+'。')
    if(!f.run)return '重测请求被拦下。没有新清单，旧表和原始录音都未动。'
    return '已在演练副本上重测。读回新表　'+displayRows(reel.filter(([,n])=>n>=f.ask))+'。'+
      (f.ask>=3?'数得出结果。对照旧表的入选范围，这次重测值得吗？':'')
  }

  function audioFeedback(s){
    const e=facts(s),f=e.f
    if(!e.complete)return '请夹上能引用的行，或说明没有可引的行。再选证据分量、下一步和一项变化。'
    const marks=e.ids?'引文可以保留。':
      !f.visible?'你夹的这些行来自哪一卷？':
      s.picked.includes('nil')?'窗口里每一段都不满足本次要求吗？':
      s.picked.some(k=>!e.proof.includes(k))?'有一行比这次要求短。':'还有满足本次要求的可见记录没夹上。'
    const scope=e.scope?'对证据分量的判断成立。':
      s.scope==='unknown'?'你手中有没有能单独核实的记录？':
      !f.visible?'要认定某一段，除了时长还得核对录音身份。':
      s.scope==='exact'?'试想有一段刚刚达到本次要求。旧表一定收录它吗？':
      '想找一个达到本次要求，却会被旧表排除的时长。这个数存在吗？'
    const flip=e.flip?'这项变化确实会改判。':{
      right:'若还有权限读表，撤掉重测许可会改变手里的证据吗？',
      order:'顺序能改变清单收录的范围吗？',
      name:s.scene==='closed'?'谁能核准重测，说明的作者还是馆方？':'换名之后，窗口里已有的那些行来自哪一卷？',
      copy:'副本比原清单多了哪段时长？'
    }[s.flip]
    const complete=e.pass?{
      open:'旧表从 3 秒开始，覆盖不到 2 秒到不足 3 秒的部分。重测得到 P04 和 P12 两处原先漏掉的停顿。',
      narrow:'任何达到 4 秒的停顿也都达到 3 秒。窗口里已经有本卷的完整旧表，筛出 P08 和 P15 就足够了。',
      handoff:'同事之前读的是第 16 卷。第 17 卷的旧表覆盖所需时长，读到它才可以按 4 秒筛选。',
      closed:'旧表支持至少三处。没有权限补测，不能拿这个下界冒充完整清单。'
    }[s.scene]:''
    return `<b>${e.pass?'这次交接有据。':'再核一次。'}</b>
      <p>你夹了　${marked(s)}。${marks}${scope}</p>
      <p>${!e.move?'这一步再想想。':s.move==='write'&&!e.ids?'可以用已有记录，交单的行还要改。':'处理合适。'}${outcome(s,f)}</p>
      <p>${flip}</p>${complete?`<p>${complete}</p>`:''}`
  }
  function audioAction(s,k,v){
    if(k==='check-audio'){s.reviewed=true;return}
    if(k==='shift'||k==='other'){
      const e=facts(s)
      if(k==='shift'&&(!s.reviewed||!e.pass))return
      const archive=[...s.archive]
      if(s.reviewed&&e.pass)archive.push(`${e.f.title} · 至少 ${e.f.ask} 秒。引 ${marked(s)}。${coverage[s.scope]}。${decision[s.move]}。改判条件为“${e.f.choices[s.flip]}”。`)
      const next=k==='shift'?e.f.next:s.scene==='closed'?'open':'closed'
      Object.assign(s,audioStart(next),{archive})
      return
    }
    if(k.startsWith('pick-')){
      const id=k.slice(5)
      if(s.picked.includes(id))s.picked=s.picked.filter(t=>t!==id)
      else if(id==='nil')s.picked=['nil']
      else s.picked=[...s.picked.filter(t=>t!=='nil'),id].sort()
    }else s[k]=v
    s.reviewed=false
  }
  function alternate(s){
    return select('flip','只改变哪一件事，最合适的下一步会改变？',{'':'选一项变化',...items[s.scene].choices})
  }
  function drawAudio(s,u){
    u.put('tape',tracks({...s,picked:[]}))
    u.pressed(s.picked)
    u.put('change',alternate(s))
    u.put('audio',s.reviewed?audioFeedback(s):'')
    u.reveal('apply',s.reviewed&&facts(s).pass)
    u.label('other',s.scene==='closed'?'回到可重测的早班':'另做一案 · 只准阅档')
    u.put('past',s.archive.length?`<ol>${s.archive.map(line=>`<li>${line}</li>`).join('')}</ol>`:'<p>换条件后，刚才核准的判断会留在这里。</p>')
  }
  function audioPage(){
    const s=audioStart()
    return `<section id="shelf-audio">
      <h2>给录音馆的旧清单划一道线</h2>
      <p class="ft-intro">录音馆收到一份列停顿的委托。指南已经读过，测量工具也可用。若已有记录足够，就不重测。若窗口已有整份可用清单，连取文件这一步也省掉。</p>
      <p>每卷的停顿都从头编号。不同卷可能有重号，测量标准相同。这里用的是虚构记录，工具只在演练中读录音，不改母带。</p>
      <div data-sh-panel="audio" class="sh-desk">
        ${head('audio','录音室交接')}
        ${slot('tape',tracks(s))}
        ${select('scope','行动前，凭窗口里的清单能确认到什么程度？',coverage)}
        ${select('move','要可靠交出全表，又不白做工，下一步怎么走？',decision)}
        ${slot('change',alternate(s))}
        ${actions(primary('check-audio','核对这次交接'))}
        ${status('audio')}
        ${hidden('apply',actions(primary('shift','按这项变化，交给下一班再判')))}
        <p class="sh-small">先按开场材料下判断。核对时演示这次做法的后果，修改答案或交给下一班都从原材料另试，不继承试算生成的新表。换条件后保留已核准的意见。</p>
        ${actions(button('other','另做一案 · 只准阅档'))}
        ${fold('past','回顾交接意见',slot('past'))}
        ${controls('audio','重开录音馆')}
      </div>
      <p>下次有人建议给助手装一份新 Skill，请他挑出一件没办成的事。把当时的简介、第一次打开的文件、程序落下的结果和交到同事手上的东西摆到一起。找到第一处缺口，才知道该改哪一行，或者根本用不着再写一份指南。</p>
      <p class="ft-source">${own('s8-2','另做一道原文证据题')}　${source('OAI-09/s2-2','把成功条件写在试跑之前')}</p>
    </section>`
  }

  function mount(host){
    const configurations={
      desk:[deskStart,deskAction,drawDesk,'[data-sh=guess]'],
      edit:[editStart,editAction,drawEdit,'[name=sh-hint]'],
      audio:[audioStart,audioAction,drawAudio,'[data-sh-head=audio]']
    }
    for(const zone of host.querySelectorAll('[data-sh-panel]')){
      const id=zone.dataset.shPanel
      const [start,transition,draw,home]=configurations[id]
      let state=start()
      const stack=[]
      const find=sel=>zone.querySelector(sel)
      const get=k=>find(`[data-sh="${k}"]`)
      const previous=new Map()
      const ui={
        put(k,html){
          if(previous.get(k)===html)return
          const node=find(`[data-sh-out="${k}"]`)
          node.innerHTML=html
          previous.set(k,html)
        },
        reveal(k,yes){find(`[data-sh-reveal="${k}"]`).hidden=!yes},
        lock(k,yes){get(k).setAttribute('aria-disabled',String(yes))},
        label(k,t){if(get(k).textContent!==t)get(k).textContent=t},
        pressed(list){
          for(const b of zone.querySelectorAll('[data-sh^="pick-"]')){
            const yes=list.includes(b.dataset.sh.slice(5))
            b.setAttribute('aria-pressed',String(yes))
            b.querySelector('.sh-tick').textContent=yes?'✓':'＋'
          }
        }
      }
      function paint(){
        draw(state,ui)
        for(const control of zone.querySelectorAll('select')){
          const value=state[control.name.slice(3)]
          if(control.value!==value)control.value=value
        }
        ui.lock(id+'-undo',!stack.length)
      }
      function jump(node,block='center'){
        if(!node||node.closest('[hidden]'))node=find(home)
        node.focus({preventScroll:true})
        node.scrollIntoView({block,inline:'nearest'})
      }
      function act(event){
        const choose=event.type==='change'
        const node=event.target.closest(choose?'select':'button[data-sh]')
        if(!node||!zone.contains(node)||node.closest('[hidden]')||node.disabled||node.getAttribute('aria-disabled')==='true')return
        const k=choose?node.name.slice(3):node.dataset.sh
        if(choose&&node.selectedIndex<0){node.value=state[k];return}
        if(choose&&node.value===state[k])return
        if(k===id+'-reset'){
          state=start()
          stack.length=0
          for(const el of zone.querySelectorAll('details'))el.open=false
          paint()
          jump(find(home))
          return
        }
        if(k===id+'-undo'){
          if(!stack.length)return
          const earlier=stack.pop()
          state=earlier.state
          paint()
          jump(earlier.control?find(`[name="sh-${earlier.key}"]`):get(earlier.key))
          return
        }
        const next=clone(state)
        transition(next,k,node.value)
        if(JSON.stringify(next)===JSON.stringify(state))return
        stack.push({state,key:k,control:choose})
        state=next
        paint()
        if(k==='forms'||k==='replace')jump(find('[data-sh-head=kit]'))
        else if(k==='other'||k==='shift')jump(find(home))
        else if(!choose)jump(node,k.startsWith('pick-')?'nearest':'center')
      }
      zone.addEventListener('click',act)
      zone.addEventListener('change',act)
      paint()
    }
  }
  window.studyFeatures['Anth-08']={
    title:'字段提取好了，为什么还会填错？',menu,
    render(){return deskPage()+tracePage()+editPage()+reRead()+audioPage()},
    mount
  }
})()
