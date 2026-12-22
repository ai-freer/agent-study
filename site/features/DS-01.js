;(()=>{
  'use strict'
  const menu=[['experiment','两张节目单'],['folio-modes','四种预设'],['folio-proof','查回那一步'],['folio-trials','同名的极简'],['folio-night','星图换班']]
  const cmd=(k,words,kind='')=>`<button type="button" class="${kind}" data-folio="${k}">${words}</button>`
  const cta=(k,words)=>cmd(k,words,'ft-primary')
  const field=(k,title,opts,value='')=>`<label class="fl-field"><span>${title}</span><select name="fl-${k}">${Object.entries(opts).map(([v,name])=>`<option value="${v}"${v===value?' selected':''}>${name}</option>`).join('')}</select></label>`
  const slot=(k,html='',live=false)=>`<div data-fl-slot="${k}"${live?' role="status" aria-atomic="true"':''}>${html}</div>`
  const actions=(...html)=>`<div class="ft-actions">${html.join('')}</div>`
  const undo=(area,label)=>`<div class="fl-back">${cmd(area+'-undo','退回一步','ft-text')+cmd(area+'-reset',label,'ft-reset')}</div>`
  const source=(id,label)=>`<a href="#source/${id}">${label}</a>`
  const own=(id,label)=>source('DS-01/'+id,label)
  const book=(id,label)=>`<a href="#learn/${id}">${label}</a>`
  const media=(n,label)=>`<button type="button" class="ft-text fl-media" data-exhibit="${n-1}" aria-haspopup="dialog">${label} <span aria-hidden="true">↗</span></button>`
  const cite=(...refs)=>`<p class="ft-source">${refs.join('　')}</p>`
  const note=words=>`<p class="fl-note">${words}</p>`

  // A is an immutable teaching transcript. Its playhead never dispatches an action on B.
  const archival=[
    ['委托','观众服务部','两场都印成了七点。只把大剧场《雾笛》改到 19:30。小剧场《潮汐》照旧。'],
    ['条件','当时送入的上下文','极简。持久 bash、str_replace_editor。准改甲稿。'],
    ['请求','模型请求','请 str_replace_editor 把《雾笛》那一行的 19:00 改成 19:30。'],
    ['回执','工具结果','甲稿改了 1 处。校样回读　《雾笛》19:30，《潮汐》19:00。'],
    ['交班','新的上下文','甲稿交存，改为只读。这条通知取代甲 2 的改稿许可，保留先前的结果。']
  ]
  function playback(n){
    const [,who,message]=archival[n-1]
    const caption=n===1?'未读到本次许可':n===5?'只读':'准改甲稿'
    return `<div class="fl-scrub"><b>甲 ${n}　${who}</b><span>${caption}</span></div>
      <p>${message}</p><small>回放至此，${n<4?'还没有改成的回执':'已有甲稿的回执'}。只在读旧记录。</small>`
  }
  const profiles={
    paper:['极简 · 论文样例',['bash']],
    preview:['极简 · 预览样例',['bash','str_replace_editor']],
    std:['标准 · 节选',['bash','edit']],
    ptc:['PTC · 节选',['run_code']],
    make:['创造 · 节选',['bash','edit','cordis_inspect']]
  }
  const requests={
    old:['照旧用专用编辑器','str_replace_editor'],
    shell:['改由 Shell 按片名校改','bash'],
    editor:['交给普通编辑工具','edit'],
    chain:['让程序组合读、改、查','run_code'],
    check:['只查已注册的工具','cordis_inspect']
  }
  const captions=map=>Object.fromEntries(Object.entries(map).map(([k,data])=>[k,data[0]]))
  const rights={edit:'准改副本',read:'只准读'}
  const services={up:'校样服务在岗',down:'撤下校样服务'}
  const freshDesk=()=>({
    head:3,profile:'paper',route:'old',right:'edit',service:'up',
    copy:1,changed:false,total:0,proof:null,queued:null,log:[],news:''
  })
  const program=(s)=>`<div class="fl-bill">
     <div class="fl-venue"><b>乙 ${s.copy}　今晚节目单</b><small>${s.changed?'已改一处':'原样'} · ${s.proof?(s.proof.good?'已核对 · 通过':'已核对 · 未通过'):'尚无校样'}</small></div>
     ${['雾笛','潮汐'].map((name,i)=>`<div class="fl-show"><span>${i?'小':'大'}剧场</span><strong>《${name}》</strong><i></i><b>${i||!s.changed?'19:00':'19:30'}</b></div>`).join('')}
     <div class="fl-caption">${s.proof?`乙 ${s.copy} 的校样见 B${s.proof.no}。${s.proof.good?'两行都与委托相符。':'《雾笛》仍要改。'}`:'请按委托核对两行。'}${s.copy>1?`　历次副本累计改动 ${s.total} 处。`:''}</div>
    </div>`
  function changesSince(s,q){
    const info=[]
    for(const [key,name] of [['profile','预设'],['right','副本许可']]){
      if(!q.changes.includes(key))continue
      const same=q[key]===s[key]
      const independent=q.route==='check'&&key==='right'
      info.push(name+'有过变化'+(same?'，即使后来切了回来，':'。')+(independent?'查工具清单不需要改稿许可。':same?'原请求也已作废，得重新排入。':'原请求已作废，得重新排入。'))
    }
    if(s.copy!==q.copy)info.push('这笔请求指向乙 '+q.copy+'。现在手里是乙 '+s.copy+'，没有把请求挪给另一份。')
    return info.join('')
  }
  function brief(s){
    const q=s.queued
    if(!q)return ''
    return `<div class="fl-queued"><b>已排入 B${q.no}　乙 ${q.copy}</b>
      <p>${profiles[q.profile][0]}，${rights[q.right]}。送入的声明为 <code>${profiles[q.profile][1].join('、')}</code>。</p>
      <p>本次请求使用 <code>${requests[q.route][1]}</code>。${q.changes.length?changesSince(s,q):'还没交给工具。要换做法，可以先撤下。'}</p></div>`
  }
  function logDesk(s){
    let text=''
    if(s.log.length)text=`<ol class="fl-log">${s.log.map((r,i)=>`<li><span>B${i+1}</span><div><b>手持乙 ${r.copy} · ${r.name}</b>　${r.text}</div></li>`).join('')}</ol>`
    return text||'<p>还没有乙稿记录。回放甲稿不会往这里写入。</p>'
  }
  function onDesk(s,k,v){
    if(k.startsWith('mark-')){s.head=Number(k.slice(5));return}
    const add=(name,text)=>{
      s.log=[...s.log,{name,text,copy:s.copy}]
      return s.log.length
    }
    const notify=(name,text)=>{
      const n=add(name,text)
      s.news=`B${n} · ${name}。${text}`
    }
    const verify=origin=>{
      const good=s.changed
      notify(origin,`乙 ${s.copy} 回读《雾笛》${good?'19:30':'19:00'}，《潮汐》19:00。${good?'符合委托。':'大剧场的时间还没改。'}`)
      s.proof={no:s.log.length,good}
    }
    if(k==='route'){s.route=v;return}
    if(k==='service'){
      s.service=v
      const msg=v==='up'?'核样插件重新接到了服务。它会接收此后的改稿通知。':'核样插件还装着，缺少依赖，暂停接收改稿通知。'
      notify('依赖变化',msg+(s.proof?'原有校样留存。':s.changed?'这份改过的副本还没有校样。':''))
    }else if(k==='profile'||k==='right'||k==='copy'){
      let update
      if(k==='copy'){
        s.copy++
        s.changed=false
        s.proof=null
        update=`另取乙 ${s.copy}，两场仍印作 19:00。之前的记录都保留。`
      }else{
        s[k]=v
        update=k==='profile'?`换用“${profiles[v][0]}”。`:`改为${rights[v]}。`
      }
      if(s.queued&&!s.queued.changes.includes(k))s.queued={...s.queued,changes:[...s.queued.changes,k]}
      notify('接单条件更新',update+(s.queued?`排队的 B${s.queued.no} · ${changesSince(s,s.queued)}`:'下一笔会按新条件准备。'))
    }else if(k==='queue'){
      const {copy,profile,route,right}=s
      const no=add('准备请求',`${profiles[profile][0]}，${rights[right]}。声明 ${profiles[profile][1].join('、')}。请求 ${requests[route][1]}。`)
      s.queued={copy,profile,route,right,changes:[],no}
      s.news=''
    }else if(k==='cancel'){
      if(!s.queued)return
      notify('撤下请求',`B${s.queued.no} 没有送到工具。乙 ${s.queued.copy} 没有因此改动。`)
      s.queued=null
    }else if(k==='run'){
      const q=s.queued
      if(!q)return
      s.queued=null
      const name=requests[q.route][1]
      const from=`B${q.no} 请求的 ${name}`
      const stop=text=>notify('未执行',text)
      if(!profiles[q.profile][1].includes(name)){
        stop(`${from} 不在当次声明里。当时列的是 ${profiles[q.profile][1].join('、')}。${changesSince(s,q)}${q.profile!==s.profile?'换用新预设，补不了那份声明。':''}没有调用工具。${q.profile==='ptc'?'剧场给 PTC 的直接入口是程序，读和改由程序组合。':q.route==='old'?'这只能判断原请求能否照办。还可以试另一种做法。':''}`)
      }else if(q.changes.some(key=>key==='profile'||key==='copy')){
        stop(`${from} 已列在声明里。${changesSince(s,q)}本次演练要求重新准备。`)
      }else if(q.route==='check'){
        notify('只读查询',`B${q.no} 查到 ${profiles[q.profile][1].join('、')}。${changesSince(s,q)}这次查了工具清单，没有校改，也没有核样。`)
      }else if(q.changes.includes('right')){
        stop(`${from} 已列在声明里。${changesSince(s,q)}本次演练要求重新准备。`)
      }else if(q.right==='read'){
        stop(`${from} 已列在声明里。乙 ${s.copy} 只准读，改稿请求未获许可。`)
      }else if(s.changed){
        notify('未重复修改',`B${q.no} 查到《雾笛》已是 19:30，找不到待改的原行。这次没有改稿通知，旧校样状态不变。`)
      }else{
        s.changed=true
        s.total++
        s.proof=null
        const how=q.route==='chain'?'程序先读两行，再只改《雾笛》，最后查到新时间 19:30。':`只改了《雾笛》，时间变为 19:30。`
        const saved=add('改稿回执',`${from} 已完成。${how}《潮汐》仍为 19:00。已发出一条改稿通知。`)
        const summary=`B${saved} · 乙 ${s.copy} 已改。${how}${q.route==='old'?'沿用了甲稿的入口。':'走了另一条路。'}`
        if(s.service==='up')verify('收到通知后核样')
        else notify('无人核样','通知发出时校样服务不在岗，核样插件没有接到。')
        s.news=summary+' '+s.news
      }
    }else if(k==='verify'){
      if(s.service==='down')notify('核样未启动','校样服务不在岗。副本和已有记录都没变。')
      else verify('另行核样')
    }
  }
  function desk(){
    const s=freshDesk()
    return `<section id="experiment">
      <h2>回执写着已改，怎么还是七点？</h2>
      <p class="ft-intro">今晚大剧场的《雾笛》推迟半小时，小剧场的《潮汐》照旧。昨晚有人用“极简”改好了甲稿。今天你拿到一份从改稿前分出来的乙稿，也选了“极简”。</p>
      <div class="fl-desk" data-fl-area="desk">
        <div class="fl-stamp"><b>甲稿 · 昨晚的会话</b><small>选一处回放</small></div>
        <div class="fl-strip" role="group" aria-label="按记录回放甲稿">
          ${archival.map(([word],i)=>`<button type="button" data-folio="mark-${i+1}" aria-pressed="${s.head===i+1}"><span>甲 ${i+1}</span> ${word}</button>`).join('')}
        </div>
        ${slot('archive',playback(s.head),true)}
        <div class="fl-fork"><span>从甲 1 的委托另起一份</span></div>
        ${slot('sheet',program(s))}
        <div class="fl-pair">
          ${field('profile','乙稿用哪种预设',captions(profiles),s.profile)}
          ${field('route','准备怎样接手',captions(requests),s.route)}
          ${field('right','排入时的许可',rights,s.right)}
        </div>
        ${actions(cta('queue','取本次声明，排入请求'))}
        ${slot('pending','',true)}
        ${field('service','办理时的校样服务',services,s.service)}
        ${actions(cta('run','办理这笔请求'),cmd('cancel','撤下请求'),cmd('verify','另行核样'),cmd('copy','换一份原稿'))}
        ${slot('news','',true)}
        <details class="fl-fold"><summary>逐笔查乙稿的声明、变化和结果</summary>${slot('log',logDesk(s))}</details>
        ${undo('desk','重开剧场')}
      </div>
      <p class="ft-note">节目单和请求都是内存演练，不会启动工具或读写文件。只借用原件里的模式差别。标准、PTC、创造只演其中几项，工具名与分工按剧场需要简化。两种极简分别取自预览菜单和论文评测。</p>
      <p>可以把同一个动作放在改稿前后各做一次。比如先撤下校样服务，改稿后再接回来。对着节目单和乙稿记录看，能否找到接手人要的两行校样？</p>
      <details class="fl-fold"><summary>剧场的接单规则</summary>
        <p>排入时保存当次声明、请求、许可和副本号。先查当时有没有这个入口。换过预设或另取副本，原请求就得重排。改稿还要看副本许可，许可一变，原改稿请求即作废，切回来也得重排。只查工具清单不受改稿许可影响。改过的行不会重复修改。</p>
        <p>每份副本都装了核样插件。它依赖校样服务，只接收在岗期间的新改稿通知。编辑工具自己读回一行与核样员逐行核对分开记录。服务的去留不会改动已排好的请求。</p>
        <p>这些是本站规定的时序与失效条件。“退回一步”让你重演另一个选择，现实中的回放不会抹掉已经发生的事。</p>
      </details>
      ${cite(own('s2-2','核对四种模式'),source('DS-17/s3-1','九月论文的评测'),book('2/5/sec-5-3','工程 · 先排查环境差异'))}
    </section>`
  }

  function anatomy(){
    return `<section id="folio-modes">
      <h2>换一个模式，到底换了什么？</h2>
      <p>2026 年 8 月 13 日，DeepSeek Harness 团队把 v0.1 开发者预览版按 MIT 许可开源。文章开头就说，核心插件和基础接口还会快速变化。读这篇短公告，最值得停下来的是两张相邻的截图。</p>
      <p>一张是设置。标题旁有个 <strong>132</strong>，那是这次部署已安装的插件数。能看见的 18 项里，负责热重载的 <code>hmr</code> 标着“已停用”。另一张让人选模式。选定以后，运行时默认加载一组插件。</p>
      ${cite(media(2,'图 2 · 找找停用的那一项'),media(3,'图 3 · 看原菜单'))}
      <figure class="fl-modes">
        <figcaption>按图 3 读四种模式。每种模式都附了一个可以在剧场试的问题。</figcaption>
        ${[
          ['标准','文件编辑、Shell、检索、技能、计划、目标、子代理和工作流。','换到普通编辑工具，能不能办到同一件事？'],
          ['PTC','保留标准模式的能力，通过 Code Mode SDK 呈现工具，让模型写 TypeScript 程序组合多步操作。','一次提出读、改、查，接到的会是哪几张回执？'],
          ['极简','只给持久 bash 和 str_replace_editor，供最小环境下的模型评测。','把同一条专用编辑器请求交给另一个极简，会停在哪一步？'],
          ['创造','在标准模式上增加运行时检查、内存插件试验和创建预设的指导。','只查已注册工具，能证明剧场已经改过稿吗？']
        ].map(([name,text,task])=>`<div><b>${name}</b><div>${text}<small>${task}</small></div></div>`).join('')}
      </figure>
      <p>文中把装卸与依赖关系交给 Cordis。模型、工具、技能、会话、沙箱、存储，连循环、调度和界面都由插件组合。插件能请求另一方提供的<strong>服务</strong>，也能在某件事发生时接收<strong>事件</strong>。开发者可从配置层替换组件，不必为每种组合重写主程序。</p>
      <p>拿核样员来说，排班册上有这个人是一回事，校样服务是否在岗是另一回事。若新改稿通知已经过去，随后才接通的服务会收到什么？这得看有没有保存、补送和去重的约定。公告没有规定这些细节。</p>
      <h3>能卸载插件，也能撤回它做过的事吗？</h3>
      <p>Cordis 论文第 59 页说，组件作者提供清理动作。运行时不会替作者证明它真能还原状态，也不保证同一个键上的操作能任意对调。第 71 页另提到，发到系统边界外的内容可能已经被别人读过。卸下排班插件，已经印出的节目单还得另行处理。</p>
      <p>十一月的社区文章把 <code>dsh-context</code> 当作一个例子，它让人看见上下文怎样随会话变化。文章提到的约 3.5 万个第三方插件属于整个生态。约 60% 指制作或安装过至少一款的活跃用户占比。两项都不能推算这台机器要装多少，更不能说明每个插件都值得保留。</p>
      <p class="ft-note">公告末尾“内测用户制作的部分插件”说的是上面的拼图。再往下是招聘海报。公告也给了 Node.js 快速体验和源码安装两种方式，两条命令都没有固定版本。</p>
      ${cite(media(5,'图 5 · 内测拼图'),own('s2-4','当时的启动方式'),source('DS-16/s2-5','Cordis 的还原边界'),source('DS-03/s3-1','社区数字'),book('1/10/sec-10-4','产品 · 插件值得保留吗'))}
    </section>
    <section id="folio-proof">
      <h2>一句“我能做”，要查到哪一步？</h2>
      <p>第一件附件是一段动图。用户问“请问你有哪些能力”。画面选了标准模式、Workspace Write 和 DeepSeek-V4-Flash High。助手列出文件操作、后台任务、子代理、JavaScript 工作流、Ralph 循环等做法。这段演示让我们看见它怎么回答，清单里的操作并没有逐个做一遍。</p>
      <p>再看图 4。这里选了创造模式，问题也换了。用户问有什么做不了。点进轨迹里的第 4 轮第 1 步，右侧可以查到一笔<strong>已经完成的只读查询</strong>。</p>
      <figure class="fl-detail">
        <div class="fl-stamp"><b>第 4 轮 · 第 1 步</b><small>创造模式</small></div>
        <dl>
          <dt>请求</dt><dd><code>cordis_inspect</code> 查询 <code>tools</code></dd>
          <dt>结果</dt><dd>开头可见 bash、read、write、edit、glob、grep …</dd>
          <dt>计时</dt><dd>11 ms，来自会话时间戳。</dd>
          <dt>另查</dt><dd>上下文里标了 <code>workspace-write</code> 文件策略。</dd>
        </dl>
        <figcaption>按图 4 节录。11 ms 计的是查工具的这一步。结果里能找到 write，仍须另查指定稿件的写入回执。</figcaption>
      </figure>
      ${cite(media(4,'图 4 · 打开轨迹和检查器'),media(1,'图 1 · 查看原动图'))}
      <p>图里还列了服务、活跃插件、已注册工具、临时插件几个查询范围。临时插件一项提到 <code>cordis_mount</code>，后半截说明没有显示完整。只看这个步骤，无法确认挂载结果，也不能把创造模式里的查询工具算到极简模式头上。</p>
      <p>读图时要认清两台时钟。图 1 只有一轮一步，界面显示模型用时 5.1 秒，平均首个 Token 等了 0.3 秒。图 4 是 DeepSeek-V4-Pro Max 的五轮十步，工具用时合计 4.9 秒。换了模型、任务和步数，拿这两条时间给模式排快慢就说不通了。</p>
      <h3>同一份记录，可以有几种读法？</h3>
      <p>公告在“每一次运行都有迹可循”一节，把系统提示词、思维链、工具调用与结果、子代理调度和每次上下文注入都列入仅追加的会话日志。Trajectory 可以按来源看，恢复、分叉、检索和回放共用这份事件流。图 4 能辨认系统、用户、上下文、助手和工具几类条目，没有单列全部思维链的画面。</p>
      <p>沿图中的上下文读，第一条运行时快照写明它取代先前的同类快照，下一条又有技能提示。查询当时可以做什么，得看请求发出前那一刻生效的记录。在剧场里，回放到甲 5 能看见“只读”。拨回甲 3，先前的许可仍可查。分出乙稿后，连原先的许可是否继续有效都要重新核对。</p>
      <p>十二月收录的 DSH 手册更具体。它用会话日志生成模型历史，实时界面还会先收到流式增量。若进程在这次尝试记完之前中断，屏幕上出现过的内容可能没有持久记录。Anthropic 的托管方案也允许先取一段会话记录，处理过再送进模型窗口。出了差错，我会分别找当时送出的请求、工具回执和成品。</p>
      ${cite(own('s2-3','日志与轨迹'),own('s3-2','六件附件'),source('DS-19/handbook','手册 · 架构与会话日志'),source('Anth-11/s2-5','日志和当前窗口'))}
    </section>`
  }

  // Transcribed from Table 4. Tenths of a percentage point, with no missing value encoded as zero.
  const rows={
    minimal:['DSH Minimal',726,906,'单一 bash 工具。'],
    standard:['DSH Standard',705,858,'完整 SDK 配置，起始有 26 个函数工具，包括网页搜索和抓取。'],
    ptc:['DSH PTC',676,858,'经 run_code 写 TypeScript 程序，可用 24 个底层工具。'],
    mini:['mini-SWE',742,903,'同样只用 bash。每轮要求一次工具调用，结束要给出提交标记。'],
    claude:['Claude Code',698,880,'表 4 使用 v2.1.251 和原生工具接口。'],
    codex:['Codex',656,841,'v0.147.0，标准 app-server 模式，适配过工具声明。'],
    open:['OpenCode',655,850,'v1.18.15，构建助手，带 Shell、文件工具与原生委派。'],
    pi:['Pi',662,861,'v0.84.2，RPC 模式，带 Shell、文件工具和搜索扩展。'],
    preview:['八月双工具极简',null,null,'预览版菜单中的持久 bash 和专用编辑器。'],
    make:['八月创造模式',null,null,'预览版菜单中的运行时检查和插件实验。']
  }
  const guesses={'':'先选你的预判',above:'两项都高',below:'两项都低',tie:'至少一项并列',flip:'两项高低相反',none:'这张表比不了'}
  const tests=[['DeepSWE v1.1','解决率','8'],['Terminal-Bench v2.1','Pass@1','3']]
  const startChart=()=>({base:'ptc',test:'standard',guess:'',record:null,prev:null,news:''})
  const pct=v=>(v/10).toFixed(1)+'%'
  const pts=v=>v?(v>0?'+':'−')+(Math.abs(v)/10).toFixed(1):'0.0'
  function pair(a,b){
    if(a===b)return 'same'
    if([rows[a][1],rows[b][1]].includes(null))return 'none'
    const d=rows[b][1]-rows[a][1],e=rows[b][2]-rows[a][2]
    return d*e===0?'tie':d*e<0?'flip':d>0?'above':'below'
  }
  function legend(s){
    return [s.base,s.test].map((id,i)=>`<div><b>${i?'比较':'基准'} · ${rows[id][0]}</b>　${rows[id][3]}</div>`).join('')
  }
  function chartLane(a,b,j){
    const [name,type,n]=tests[j]
    const v=rows[a][j+1],w=rows[b][j+1],d=w-v
    const length=Math.abs(d)*.5
    const pos=50+d*.5
    return `<div class="fl-lane">
      <div class="fl-stamp"><b>${name}</b><span>${type} · 每题采样 ${n} 次</span></div>
      <div class="fl-values"><span>基准 ${pct(v)}</span><span>比较 ${pct(w)}</span><b>${pts(d)} 个百分点</b></div>
      <div class="fl-axis" aria-hidden="true">
        <span style="left:0%">−10</span><span style="left:25%">−5</span><span style="left:50%">0</span><span style="left:75%">+5</span><span style="left:100%">+10</span>
        <i style="left:${Math.min(50,pos)}%;width:${length}%"></i>
        <b style="left:${pos}%" class="${d===0?'fl-zero':d<0?'fl-minus':'fl-plus'}"></b>
      </div></div>`
  }
  function chartBody(s){
    if(!s.record)return ''
    const {base:a,test:b}=s.record
    if(pair(a,b)==='none'){
      const missing=[a,b].filter(k=>rows[k][1]===null).map(k=>rows[k][0]).join('和')
      return `<p>表 4 没有单列${missing}。缺项应留空，不能填零，也不能借相近名字的成绩。</p>`
    }
    const bash=[a,b].includes('minimal')&&[a,b].includes('mini')
    const sdk=[a,b].includes('standard')&&[a,b].includes('ptc')
    return `<figure class="fl-plot">
      <div class="fl-stamp"><b>${rows[b][0]} 减 ${rows[a][0]}</b><small>差值 · 百分点</small></div>
      ${chartLane(a,b,0)+chartLane(a,b,1)}
      <figcaption>中线为零，向左较低，向右较高，菱形表示并列。按原表显示到一位小数的成绩相减，并列仅指显示值。</figcaption>
    </figure><p>${bash?'这两套都只列一个 bash，先后次序却随题目互换。再看附录给 mini-SWE 写的每轮约束和结束标记。':
      sdk?'网页搜索出现在标准版的声明里。Terminal-Bench 在断网条件下评测。有入口和能取到网页又是两件事。':
      '两项评测各有自己的任务与计分方法。表里没有给这组差值的不确定区间。'}</p>`
  }
  function chartSlip(record){
    const {base:a,test:b,guess}=record
    const answer=pair(a,b)
    const values=answer==='none'?'缺行，不能相减':tests.map(([name],i)=>name+' '+pts(rows[b][i+1]-rows[a][i+1])+' 个百分点').join('，')
    return `<p>上一次 · ${rows[b][0]} 减 ${rows[a][0]}。预判“${guesses[guess]}”。${values}。</p>`
  }
  function onChart(s,k,v){
    if(k==='plot'){
      const {base,test,guess}=s
      const answer=pair(base,test)
      if(answer==='same'){s.news='两边是同一套。选另一套，才能比较不同配置。';return}
      if(!guess){s.news='先预判这两套配置放在一起会怎样。';return}
      if(s.record)return
      s.record={base,test,guess}
      s.news=`你预判“${guesses[guess]}”，${answer===guess?'与表中证据相符。':'需要调整。表中情况是“'+guesses[answer]+'”。'}`
      return
    }
    if(s.record)s.prev=s.record
    s.record=null
    s.news=''
    if(k==='swap'){[s.base,s.test]=[s.test,s.base];s.guess=''}
    else {s[k]=v;if(k!=='guess')s.guess=''}
  }
  function scores(){
    const s=startChart()
    return `<section id="folio-trials">
      <h2>把两种“极简”放回各自的表里</h2>
      <p>八月的公告没有发布模式跑分。九月的 DeepSeek-V4.1-Flash 论文换了一个问题。同一模型放到几套不同的 Agent 框架里，解题表现还能保持吗？两项评测分别看 DeepSWE v1.1 解决率和 Terminal-Bench v2.1 的 Pass@1。</p>
      <p>翻到附录 B.1，论文中的 DSH Minimal 只有一个 bash。八月菜单多出来的那个专用编辑器，并不在这次评测的声明里。这两份材料没有说所有产品安装都换了工具。</p>
      <div class="fl-comparison" data-fl-area="chart">
        <div class="fl-pair">${field('base','基准配置',captions(rows),s.base)+field('test','比较配置',captions(rows),s.test)}</div>
        ${slot('legend',legend(s))}
        ${field('guess','比较配置比基准高还是低？',guesses)}
        ${actions(cta('plot','核对表 4'),cmd('swap','对调两边'))}
        ${slot('ruling','',true)+slot('plot')+slot('previous')}
        ${undo('chart','重开比较')}
      </div>
      <p>试试把只给一个 bash 的两套配置放在一起。再试标准和 PTC。若你要为编辑部保留专用编辑器，哪一组能单独告诉你去掉它会怎样？</p>
      <p>表 4 固定同一模型检查点、同一档推理力度和各自题集。换框架时保留了各家的原生提示、工具定义和轮次规则。它能比较整套方案，在这里拆不出少一个工具的独立影响。我会给节目单另做一组配对，只开关编辑器，预先约定哪些场次必须改、哪些不能动，再核对每次交回的副本和用时。</p>
      <details class="fl-fold"><summary>核对表注、版本和两项评测的分母</summary>
        <p>论文第 34–35 页 §5.3.4 和表 4，六类框架共八种配置。Max 档为 100。均在 Linux 容器中，温度 1.0，top-p 0.95，窗口 100 万 Token，每个 Agent 最多 500 轮模型生成。Terminal-Bench v2.1 断网评测。</p>
        <p>DeepSWE v1.1 报解决率，每题采样 8 次。Terminal-Bench v2.1 报 Pass@1，每题采样 3 次。采样次数不能读成题目总数或允许把三次里任意一次答对计作通过。</p>
        <p>第 47–48 页附录 B.1 的 <code>v0.1.1+custom.202609011522</code> 标给 Standard 与 PTC。不能把这个版本号也填给 Minimal。26 个初始函数工具与程序能用的 24 个底层工具处在不同层次。</p>
      </details>
      <p>可以对照 Anthropic 十二月给的一种做法。在 44 张模拟客服工单里，给 Opus 5.5 多加一项要求，退款或升级处理后都再查一次订单。平均每单成本约增 23%，表现没有提高。这个改动比换整套预设更容易追查。它也没有替剧场测过核样的价值。</p>
      ${cite(source('DS-17/s3-1','原表数据与论文图页'),source('Anth-21/s2-2','客服模拟的复查要求'),book('0/4/sec-4-1','全景 · 怎样划分工具'))}
    </section>`
  }

  // The receipt for a job and the latest independent reading of its output are different records.
  const slips=[
    ['档 1','迁移后打开旧会话。能看到 workflow 的原调用与结果。留存的是上一季 S5 的交件单。'],
    ['档 2','在旧会话的侧栏，找不到专用的工作流运行卡片。'],
    ['班 1','新会话的完整工具表只有 read 和 subagent。已启用馆方的编排插件。'],
    ['班 2','本班次的预设仍叫“星图”。'],
    ['班 3','馆方插件把 S7 交给 subagent。任务受理时，还没有成品回读。'],
    ['班 4','核样员读到另一批台签。标号 S6，天琴 05、天鹰 02。'],
    ['班 5','核样员签字，S7 本单第 1 次回读。天琴 05、天鹰 02。'],
    ['班 6','核样员更正，S7 第 2 次回读取代第 1 次。天琴 05、天鹰 01。']
  ]
  const sites={hall:'馆内接班机',tour:'巡展接班机'}
  const tourList='这台列有 read、subagent、workflow。最后一项由巡展方开发，只查排班。'
  const contract={'':'选一项',same:'旧档可读，原工具仍在',archived:'旧档可读，未列同名工具',namesake:'旧档可读，同名另有用途',gone:'旧档也无法查了'}
  const release={'':'选一项',revise:'退回改号',ready:'按样交件',wait:'等本版核样'}
  const amendments=[
    {
      note:'第一班',last:4,release:'wait',valid:'proof',
      options:{receipt:'S7 · 又收到一次受理单',proof:'S7 · 签字回读为 05、02',prior:'S6 · 更正回读为 05、01'}
    },{
      note:'第二班',last:6,release:'ready',valid:'revise',
      options:{prior:'S6 · 签字回读为 05、01',copy:'S7 · 重发上次核样单',revise:'S7 · 更正回读为 05、01'}
    },{
      note:'第三班',last:7,release:'revise',valid:'fixed',
      options:{fixed:'S7 · 修订后新核样为 05、02',copy:'S7 · 重送第一次的核样',receipt:'S7 · 改号要求已受理'}
    }
  ]
  const newNight=()=>({shift:0,site:'hall',contract:'',release:'',amend:'',clips:[],judged:false,kept:[]})
  const indices=s=>slips.map((_,i)=>i).slice(0,6+s.shift)
  function tickets(s){
    return indices(s).map(i=>`<button data-folio="clip-${i}" type="button" aria-pressed="${s.clips.includes(i)}">
      <span>${slips[i][0]}</span> <span>${i===2&&s.site==='tour'?tourList:slips[i][1]}</span><i aria-hidden="true">${s.clips.includes(i)?'✓':'＋'}</i>
    </button>`).join('')
  }
  const override=s=>field('amend','只补哪一件，就要改变交件意见？',{'':'按天琴、天鹰顺序读',...amendments[s.shift].options})
  function appraise(s){
    if(!s.judged)return null
    if(!s.contract||!s.release||!s.amend||s.clips.length!==3){
      const fields=!s.contract||!s.release||!s.amend?'请补齐两项意见和一项变化。':''
      const n=s.clips.length
      return {pass:false,html:note(fields+'已夹 '+n+' 张。'+(n>3?'请取下 '+(n-3)+' 张，只留三张。':n<3?'还需夹 '+(3-n)+' 张。':''))}
    }
    const task=amendments[s.shift],has=n=>s.clips.includes(n)
    const touring=s.site==='tour',old=s.contract===(touring?'namesake':'archived')
    const good=s.release===task.release,flip=s.amend===task.valid
    const proof=has(0)&&has(2)&&has(task.last)
    const pass=old&&good&&proof&&flip
    const checkOld=old?'对旧入口的判断可保留。':s.contract==='gone'?
      (has(1)?'缺一张专用卡片，就等于旧调用也读不到吗？':'你判定旧档不可查。回到迁移后打开旧会话的记录核对。'):
      touring?'逐个对照现在列的名称、谁提供它、它负责什么。':'这台机器列出了一个名叫 workflow 的工具吗？'
    const hint=[
      {
        ready:has(5)?'你夹了 S6。那两行能用来签署 S7 吗？':has(4)?'你夹的受理回执能证明成品上的两个号吗？':'你想交件，所夹记录中有谁读过 S7 的成品？',
        revise:has(5)?'你夹的 S6 与要退回的 S7 是同一版吗？':'要退回改号，哪一次 S7 核样读到了错号？'
      },
      {
        wait:'你还在等核样。回到本班全部材料，查 S7 有没有新签字。',
        revise:'你要退回改号。把 S7 的原要求与本班签字按同一顺序对一次，哪个号不符？'
      },
      {
        ready:has(7)?'你夹了最新的 S7 更正。天鹰那一行和委托相符吗？':has(6)?'你夹了第一次回读。回看全班材料，后面有没有更正？':'你要按样交件，请先查本班最后一张 S7 签字。',
        wait:has(7)?'你手上已有 S7 更正记录。它还没给出号码，还是给出的号码需要处理？':'你还在等核样。请在全部记录里查第二次回读是否已经到达。'
      }
    ]
    const checkNew=good?'交件意见成立。':hint[s.shift][s.release]
    const lacks=[]
    if(!has(0))lacks.push('哪一张记录显示实际打开过旧调用？')
    if(!has(2))lacks.push(has(3)?'预设名能说明这台机器现在有哪些工具吗？':'哪一张记录列出了这台机器现在的工具？')
    if(!has(task.last))lacks.push(has(5)?'核样的版号和委托相同吗？':s.shift===0?'哪一张说清本班实际办到了哪一步？':'哪一张是校对员对这版最后一次签字？')
    const hypothetical=flip?'这张补件会改判。':s.amend==='prior'?'这张补件属于哪一版星图？':s.amend==='copy'?'重发一次能让原来的签字变得更新吗？':'接下任务时，有人读到了两行成品吗？'
    const selected=s.clips.map(n=>slips[n][0]).join('、')
    const finding=touring?'巡展的 workflow 只能查排班，不能据此沿用旧调用。':'馆内这台没有列出 workflow。'
    const closing=pass?finding+[
      'S7 只走到了受理。S6 的数字恰好合适，也交不了这一版。',
      '班 5 第一次把本版两行的正确号码带回来。这条新路交出了样件，不代表旧入口恢复了。',
      '班 6 更正后，天鹰一行还是 01。只有取得修订后的新核样，确认 05 和 02 都对，才可以重新交件。'
    ][s.shift]:''
    return {pass,html:`<div class="fl-note"><b>${pass?'这次交接有记录支持。':'请再核对。'}</b>
      <p>${checkOld}${checkNew}</p><p>所夹记录　${selected}。${proof?'三处依据都能对上。':lacks.join('')}</p>
      <p>${hypothetical}${closing}</p></div>`}
  }
  function onNight(s,k,v){
    if(k==='site'){
      s.site=v
      s.contract=''
      s.clips=s.clips.filter(i=>i!==2)
      s.judged=false
      return
    }
    if(k==='review'){s.judged=true;return}
    if(k==='next'){
      if(!appraise(s)?.pass||s.shift>=2)return
      const now=amendments[s.shift]
      const record=`${now.note} · ${sites[s.site]}。${contract[s.contract]}，${release[s.release]}。夹了${s.clips.map(n=>slips[n][0]).join('、')}。补件为${now.options[s.amend]}。`
      Object.assign(s,newNight(),{shift:s.shift+1,site:s.site,kept:[...s.kept,record]})
      return
    }
    if(k.startsWith('clip-')){
      const id=Number(k.slice(5))
      s.clips=s.clips.includes(id)?s.clips.filter(n=>n!==id):[...s.clips,id].sort((a,b)=>a-b)
    }else s[k]=v
    s.judged=false
  }
  function night(){
    const s=newNight()
    return `<section id="folio-night">
      <h2>星图换了版，接班人该签哪一份？</h2>
      <p>天文馆换了两台接班机，能查同一份档案和核样单。往日有人用内置 <code>workflow</code> 组织校对，今天馆里换了一套做法。旧档能否查到、原工具还能否照用、新做法有没有交出东西，馆长想分别知道。</p>
      <p>今晚只收 <b>S7</b> 版台签。展位编号按天琴、天鹰的顺序应为 <b>05、02</b>。馆里接受换一种工具完成，须有核样员对本版的签字回读。若有更正，按同一版最新一次签字。纸样不符就退回，没核过就等。</p>
      <div data-fl-area="night" class="fl-night">
        ${slot('shift','<b>第一班 · S7</b>',true)}
        ${field('site','你在哪台机器核对？',sites,s.site)}
        <p>分别夹出能直接证明旧档、接班机工具表、本版进度的三张记录。再点一次可以放回。换机只需重查工具表，馆里的纸样不变。</p>
        <div data-fl-slot="slips" class="fl-slips" role="group" aria-label="星图交接记录">${tickets(s)}</div>
        ${slot('picked','已夹 0 张',true)}
        <div class="fl-pair">${field('contract','旧会话与原入口',contract)}${field('release','这班的交件意见',release)}</div>
        ${slot('amend',override(s))}
        ${actions(cta('review','核对意见和来件'))}
        ${slot('assessment','',true)}
        ${cmd('next','收下这张补件，交下一班再判','ft-primary')}
        <details class="fl-fold"><summary>查前面各班的交接记录</summary>${slot('kept')}</details>
        ${undo('night','重开天文馆')}
      </div>
      <p class="ft-note">这里的接班机、插件、预设、编号与回执均为本站虚构。每班从留存的原单和补件重新判断。没有调用真实工具或发出任何文件。</p>
      <details class="fl-fold fl-ending"><summary>对照手册里的两种反例</summary>
      <p>第一种可以在升级指南里找。收录于 2026 年 12 月的手册中，<code>v0.3.0-rc.3</code> 指南移除了内置的 <code>workflow</code>、<code>ralph</code> 及执行引擎。旧会话仍能显示原调用和结果，专用的运行卡片却没了。新插件可自己编排步骤，委派给 <code>subagent</code>，再等结果回来。同一手册仍记载 PTC 的 <code>run_code</code> 和子调用怎样通过工具执行流程。</p>
      <p>第二种更容易看走眼。事故复盘 0002 里，七个文件系统场景和一个混合编辑场景需要的工具没有注册。更新测试样本时，连“找不到工具”的结果也一起存成了预期。再跑一次，结果果然一模一样，测试也通过了。后来团队给这些场景单独核对配置，还会检查新跑的和已存的记录里有没有缺工具的错误。</p>
      <p>拿到一份“重放成功”的报告，我会先请对方指出记录里的那张回执。然后把今天交出的副本放在旁边，逐行核一次。哪一张能证明今天的工作做完了？</p></details>
      ${cite(source('DS-19/handbook','手册目录 · 工作流迁移'),source('DS-19/s2-5','事故复盘 0002'),own('s9-2','预览版之后的变化'),book('2/7/sec-7-2','工程 · 升级加验'))}
    </section>`
  }

  function mount(host){
    const q=s=>host.querySelector(s)
    const btn=k=>q(`[data-folio="${k}"]`),select=k=>q(`[name="fl-${k}"]`),box=k=>q(`[data-fl-slot="${k}"]`)
    const enable=(k,value)=>btn(k).setAttribute('aria-disabled',String(!value))
    const pushed=new Map()
    const put=(k,text)=>{
      if(pushed.get(k)===text)return
      box(k).innerHTML=text
      pushed.set(k,text)
    }
    const land=(el,block='center')=>{
      if(!el.matches('button,select'))el.tabIndex=-1
      el.focus({preventScroll:true})
      el.scrollIntoView({block,inline:'nearest'})
    }
    const paintDesk=s=>{
      for(let n=1;n<=5;n++)btn('mark-'+n).setAttribute('aria-pressed',String(s.head===n))
      put('archive',playback(s.head))
      put('sheet',program(s))
      put('pending',brief(s))
      put('news',s.news?note(s.news):'')
      put('log',logDesk(s))
      select('route').disabled=Boolean(s.queued)
      enable('queue',!s.queued)
      enable('run',!!s.queued)
      enable('cancel',!!s.queued)
    }
    const paintChart=s=>{
      put('legend',legend(s))
      put('ruling',s.news?note(s.news):'')
      put('plot',chartBody(s))
      put('previous',s.prev?chartSlip(s.prev):'')
      enable('plot',!s.record)
    }
    let previousShift=-1,previousSite
    const paintNight=s=>{
      const t=amendments[s.shift]
      if(previousShift!==s.shift||previousSite!==s.site){
        put('slips',tickets(s))
        previousSite=s.site
      }
      if(previousShift!==s.shift){
        put('amend',override(s))
        previousShift=s.shift
      }
      for(const i of indices(s)){
        const n=btn('clip-'+i),marked=s.clips.includes(i)
        n.setAttribute('aria-pressed',String(marked))
        n.querySelector('i').textContent=marked?'✓':'＋'
      }
      const result=appraise(s)
      put('shift',`<b>${t.note} · S7 · ${sites[s.site]}</b>${s.shift?'<span>已补入班 '+(s.shift+4)+'，请重新取证。</span>':''}`)
      put('picked',s.clips.length?`已夹 ${s.clips.length} 张 · ${s.clips.map(n=>slips[n][0]).join('、')}`:'已夹 0 张')
      put('assessment',result?.html||'')
      put('kept',s.kept.length?s.kept.map(line=>`<p>${line}</p>`).join(''):'<p>还没有上一班的签字。</p>')
      btn('next').hidden=!result?.pass||s.shift===2
    }
    const panels={desk:[freshDesk,onDesk,paintDesk],chart:[startChart,onChart,paintChart],night:[newNight,onNight,paintNight]}
    for(const panel of host.querySelectorAll('[data-fl-area]')){
      const area=panel.dataset.flArea
      const [init,update,paint]=panels[area]
      let state=init(),history=[]
      const refresh=()=>{
        paint(state)
        for(const el of panel.querySelectorAll('select')){
          const k=el.name.slice(3)
          if(el.value!==state[k])el.value=state[k]
        }
        enable(area+'-undo',history.length>0)
      }
      function handle(e){
        const change=e.type==='change'
        const el=e.target.closest(change?'select[name^="fl-"]':'button[data-folio]')
        if(!el||el.disabled||el.closest('[hidden]')||el.getAttribute('aria-disabled')==='true')return
        const k=change?el.name.slice(3):el.dataset.folio
        if(change&&(el.selectedIndex<0||el.value===state[k])){el.value=state[k];return}
        const isReset=k===area+'-reset',isUndo=k===area+'-undo'
        if(isReset){
          state=init()
          history=[]
          for(const fold of panel.querySelectorAll('details'))fold.open=false
        }else if(isUndo){
          if(!history.length)return
          state=history.pop()
        }else{
          const next={...state}
          update(next,k,el.value)
          if(!Object.keys(next).every(key=>next[key]===state[key])){
            history.push(state)
            state=next
          }
        }
        refresh()
        if(change)return
        if(isReset)land(area==='desk'?btn('mark-3'):area==='chart'?select('base'):btn('clip-0'))
        else if(isUndo)land(el,'nearest')
        else if(k==='next')land(box('shift'),'start')
        else if(k==='review')land(box('assessment'))
        else if(k==='plot')land(box('ruling'))
        else if(k==='swap')land(select('base'))
        else if(k==='queue')land(box('pending'))
        else if(['copy','cancel','verify','run'].includes(k))land(box('news'))
        else if(k.startsWith('mark-'))el.scrollIntoView({block:'center',inline:'nearest'})
      }
      panel.addEventListener('click',handle)
      panel.addEventListener('change',handle)
      refresh()
    }
  }

  window.studyFeatures['DS-01']={
    title:'回放看到了改稿，哪一份真的改过？',menu,
    render(){return desk()+anatomy()+scores()+night()},
    mount
  }
})()
