;(()=>{
  'use strict'
  const menu=[
    ['experiment','回件留哪几栏'],['booth-batch','四张录音单'],['booth-cost','同一列，两个对照'],
    ['booth-skill','哪封信该读 Skill'],['booth-ledger','四次调用的账'],
    ['booth-archive','一次归档复核'],['booth-night','山顶的观测站']
  ]
  const copy=x=>JSON.parse(JSON.stringify(x))
  const num=x=>x.toLocaleString('en-US',{maximumFractionDigits:3})
  const signed=n=>n<0?'−'+num(-n):n>0?'+'+num(n):'0'
  const button=(key,name,cls='')=>`<button type="button" data-tb-act="${key}" class="${cls}">${name}</button>`
  const main=(k,t)=>button(k,t,'ft-primary')
  const actions=(...btns)=>`<div class="ft-actions tb-actions">${btns.join('')}</div>`
  const tick=(k,label,checked=false)=>`<label class="tb-check"><input type="checkbox" name="tb-${k}"${checked?' checked':''}><span>${label}</span></label>`
  const select=(k,label,options,val='')=>`<label class="tb-field"><span>${label}</span>
    <select name="tb-${k}">${Object.entries(options).map(([v,t])=>`<option value="${v}"${v===val?' selected':''}>${t}</option>`).join('')}</select></label>`
  const pair=(...content)=>`<div class="tb-pair">${content.join('')}</div>`
  const slot=(k,html='')=>`<div data-tb-out="${k}">${html}</div>`
  const live=k=>`<p class="tb-live" data-tb-out="${k}" role="status" aria-atomic="true"></p>`
  const foot=(z,name)=>`<div class="tb-foot">${button(z+'-undo','撤销一步','ft-text')+button(z+'-reset',name,'ft-reset')}
    <span data-tb-out="${z}-status" role="status" aria-atomic="true"></span></div>`
  const details=(key,title,body)=>`<details class="tb-fold" data-tb-fold="${key}"><summary>${title}</summary>${body}</details>`
  const link=(target,label)=>`<a href="#${target}">${label}</a>`
  const chapter=(n,label)=>link('learn/0/4/sec-4-'+n,label)
  const article=(id,part,label)=>link('source/'+id+'/s'+part,label)
  const refs=(...links)=>`<p class="ft-source tb-refs">${links.join(' ')}</p>`
  const cap=(left,right)=>`<div class="tb-cap"><b>${left}</b><span>${right}</span></div>`
  const exhibit=(z,body,again)=>`<div class="tb-table" data-tb-scope="${z}">${body}${foot(z,again)}</div>`
  const note=(title,text)=>`<div class="tb-notice"><b>${title}</b><p>${text}</p></div>`
  const records=(label,rows)=>`<dl class="tb-list" aria-label="${label}">${rows.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`
  // A row position belongs to one projection. Only a returned slip key can
  // address the other collection. Results are never inferred from the row.
  const clips=[
    {use:'资料版',frame:'00:18:04',key:'R31',words:'十月通车'},
    {use:'公映版',frame:'00:18:04',key:'R58',words:'十月通车'}
  ]
  const register={
    R31:{text:'十月通车',room:'甲棚'},R58:{text:'十一月通车',room:'乙棚'},
    R46:{text:'周五开航',room:'甲棚'},R62:{text:'沿着江岸',room:'甲棚'},R73:{text:'末班车九点',room:'丙棚'},
    R94:{text:'请走西门',room:'乙棚'}
  }
  const needs={edit:'核准公映版的台词',where:'给公映版标出修改时码',count:'只数两版一共出现几处'}
  const fields={use:'版别',frame:'时码',key:'录音单号'}
  const startSlip=()=>({need:'edit',use:false,frame:true,key:false,reverse:false,read:'',saved:null})
  const projection=s=>(s.reverse?[...clips].reverse():clips).map(o=>Object.fromEntries(
    Object.entries(o).filter(([k])=>k==='words'||s[k])))
  function film(s){
    const rows=projection(s)
    return `<ol class="tb-film">${rows.map((r,i)=>`<li>
        <span class="tb-spool" aria-hidden="true">${[10,18,9,23,34,17,12,27,20,10,17,31,14,8,15,25,13,6].map(v=>`<i style="height:${v}px"></i>`).join('')}</span>
        <div><small>第 ${i+1} 行</small><strong>${r.words}</strong></div>
        <div class="tb-sprockets">${Object.keys(fields).map(k=>`<span${r[k]?'':' class="tb-blank"'}>${r[k]||fields[k]+'未取'}</span>`).join('')}</div></li>`).join('')}</ol>
      <p class="tb-mini">共 ${rows.length} 行，已读完。每行${Object.keys(rows[0]).length===1?'只带回台词':'带回台词和 '+(Object.keys(rows[0]).length-1)+' 栏'}。齿孔旁的波形为示意。</p>`
  }
  function inspectSlip(s){
    if(!s.read)return null
    const list=projection(s)
    const result=(head,msg,valid=false)=>({head,msg,valid})
    if(s.read==='count')return s.need==='count'
      ?result('两版共 '+list.length+' 处。','回件已到末行。只数命中处数，不必读签字，其他三栏也可以去掉。',true)
      :result('能报两处。','次数回答不了这次委托，还要查公映版对应的签字。')
    const r=list[Number(s.read)]
    if(!r.key&&s.need==='count')return result('没有单号，录音室没接单。','此次只数字幕出现几处。清单已读完，不必补单号，按「报处数」即可。')
    if(!r.key)return result('录音室没法接单。','只接受录音单号，例如 R42。第几行只在本次排序里有意义，时码也可能重复。给检索回件加上单号，再核一次。')
    const signed=register[r.key],head=`${r.key}　签字台词「${signed.text}」`
    if(s.need==='count')return result(head,'多翻了一张原单。计数看两版字幕命中了几处，用上方的「报处数」即可。')
    if(!r.use)return result(head,'签字单上没有版别。单看这句话，不能说它属于公映版。把版别带回再查。')
    if(r.use!=='公映版')return result(head,'这是资料版的签字，不能拿去核准公映版。换另一行。')
    if(s.need==='where'&&!r.frame)return result(head,'已经能核实公映版的台词。要给剪辑师标位置，还要在检索回件里保留时码。')
    return result(head,`公映版${s.need==='where'?' '+r.frame:''}，建议把「${r.words}」改为「${signed.text}」。${s.need==='edit'&&r.frame?'本次没要求报位置，试试去掉时码。':'录音单可凭这个编号复查。'}未改片。`,true)
  }
  function slipMemo(s){
    if(!s.saved)return ''
    const a=s.saved
    return note('留下的回件 · '+needs[a.need]+(a.valid?' · 可交':' · 待核'),`${a.keys}。${a.head} ${a.msg}`)
  }
  function slipSection(){
    const s=startSlip()
    return `<section id="experiment">
      <h2>同一句字幕，剪辑师该改哪一处？</h2>
      <p class="ft-intro">短片《过桥》有公映版和资料版。两版都打出了「十月通车」。导演只问公映版，想核对录音室最后签字的那句话。你可以查单，不能改片。</p>
      <p>字幕库刚送来两行。先拿其中一行去问录音室。碰壁了，给回件添一栏再试。</p>
      ${exhibit('slip',`
        ${cap('《过桥》 · 字幕检索','两版合查')}
        <fieldset class="tb-form"><legend>台词以外，还给模型看什么？</legend><div class="tb-choices">
          ${Object.entries(fields).map(([k,v])=>tick(k,v,s[k])).join('')}
        </div></fieldset>
        ${slot('film',film(s))}
        ${actions(button('rowA','核第 1 行'),button('rowB','核第 2 行'),button('total','报处数','ft-text'))}
        ${live('slip-result')}
        ${actions(button('save-slip','留下这份回件'),button('turn','把两行倒过来','ft-text'))}
        ${select('need','换一句委托，再试着少带一栏',needs,s.need)}
        ${slot('slip-memo')}`,'重查字幕')}
      <p class="ft-note">短片、录音单和编辑室的做法都是虚构的。时码按分、秒、帧读。更动字段、次序或委托会重新检索，留下的回件仍记着当时的条件。各节独立推演，只在这页内存中操作。</p>
      <h3>一个给模型用的接口，要替它记住什么？</h3>
      <p>这里有两套查找办法。字幕库认台词，录音室认单号。两边都能读懂的那一栏，决定了助手能不能把工作做下去。设计这种交互界面（ACI）时，我会从第二次调用需要的证据，倒推第一次最少带回什么。</p>
      <p>2025 年，Anthropic 在 Slack 搜索示例里把详细回件换成简明回件，从 206 缩到 72 Token。只读消息省了不少。要接着查一条消息下面的回复，简明版恰好没留可定位那串对话的 ID。这个例子没有算追问后的总成本。</p>
      ${details('craft','给接手的人留一份能用的工具说明',`
        ${records('工具说明与对应的失败',[
          ['合并常用步骤','若每次都得跨库核准，提供「按片名和版别核签字」。保留查单入口，让遇到一条字幕多次改录的人能展开比较。'],
          ['让名字分得开','例如「字幕库 · 查台词」和「录音室 · 查签字」，都叫「查询」容易走错。用同一组来信试前缀和后缀。'],
          ['标明入参','录音单号与影片编号即使都是字符串，也要用两组例子指明谁认哪一种。'],
          ['允许追问','截断时带上总数、覆盖范围和下一页入口。Anthropic 的交易示例找到 2,847 笔，只展示前三笔，另给整体汇总和筛选方法。'],
          ['读一次失败记录','查看第一次出错的参数和实际回话。修订后另拿没参与修改的任务再试。']
        ])}
        <p>2024 年 Anthropic 的 SWE-bench 实践把易随当前目录变化的相对路径改为要求绝对路径。另一次内部测试比的是人工编写和 Claude 优化的 MCP 服务。Slack 准确率从 67.4% 到 80.1%，Asana 从 79.6% 到 85.7%。两图没有披露题数或置信区间，无法把差值归给某一项字段改动。</p>`)}
      ${refs(chapter(1,'全集 §4.1 · 工具粒度'),article('Anth-01','2-3','附录的路径例子'),article('Anth-05','2-3','工具怎么写'),article('Anth-05','3-2','查 Slack、Asana 和截断原图'))}
    </section>`
  }


  const batchInputs=[
    {key:'R46',words:'周三开航'},{key:'R62',words:'沿着江岸'},
    {key:'R73',words:'末班车八点'},{key:'R94',words:'请走西门'}
  ]
  const entries={all:'直接给全部工具定义',miss:'只用中文搜英文名',index:'查双语目录再搜工具名'}
  const examples={bare:'只写单号是字符串',given:'再给一例「R42」'}
  const ways={raw:'逐张交给模型',count:'程序只报修改总数',proof:'程序交回差异和缺件'}
  const startBatch=()=>({entry:'all',sample:'bare',via:'raw',unsigned:false,run:false,runId:0,saved:null})
  function batchRun(s){
    const named=s.entry!=='miss',searched=s.entry!=='all',error=s.sample==='bare'
    const desc=[entries[s.entry],examples[s.sample],ways[s.via],s.unsigned?'R73 未签':'四份已签'].join('，')
    const rows=[],steps=[]
    if(searched)steps.push(s.entry==='miss'?'用「查签字」搜英文名，没有匹配。':'从双语目录查到录音室的 read_take，按名字取回定义。')
    else steps.push('把录音室等服务的全部定义交给模型，其中包含 read_take。')
    if(!named)return {desc,rows,steps,payload:[],attempts:0,trips:1,ok:false,
      msg:'入口没找到，四份都没查。改处理程序解决不了名字不匹配。查双语目录，或直接提供这个常用入口。'}
    if(error)steps.push('第一次传了「46」。工具退回，提示单号须带 R，例如 R42。改成 R46，保留另三张的前缀。')
    else steps.push('参照 R42 的写法，第一次传 R46。')
    for(const {key,words} of batchInputs){
      const seen=register[key],missing=s.unsigned&&key==='R73'
      rows.push({key,words,room:seen.room,text:missing?'':seen.text,problem:missing?'未签':seen.text===words?'一致':'有改动'})
    }
    const missing=rows.filter(r=>r.problem==='未签'),diff=rows.filter(r=>r.problem==='有改动')
    const full=rows.map(r=>`${r.key} · ${r.room} · 字幕「${r.words}」 · ${r.text?'签字「'+r.text+'」':'尚无签字'}`)
    const summary=`查了 ${rows.length} 份，${rows.length-missing.length} 份有签字，确认 ${diff.length} 处改动。`
    const marked=rows.flatMap(r=>r.problem==='一致'?[]:[r.text?`${r.key} · 改为「${r.text}」`:`${r.key} · 待签，先不改`])
    const payload=s.via==='raw'?full:s.via==='count'?[summary]:[summary,...marked]
    const trips=Number(searched)+Number(error)+(s.via==='raw'?rows.length:1)
    steps.push(s.via==='raw'?'模型分四次请求四张单。':'模型交给程序一批已知单号。程序调用四次查单，按单号逐条比较，生成一份回件。')
    const ok=s.via!=='count'
    const msg=(s.via==='count'?'剪辑师不知道改哪一张，也没拿到签字台词。请把差异行交出来。':
      '可列出 '+diff.map(r=>r.key).join('、')+' 的修改意见。')+(missing.length?
      (s.via==='count'?'还有一份没签，连追哪一份也不知道。':'R73 没有签字，单列待核。'):'')+
      (ok?(missing.length?'可以交这份核对单，整卷尚未签齐。':'四份都已签字，可以交核对单。'):'')
    return {desc,rows,steps,payload,attempts:rows.length+Number(error),trips,ok,unsigned:s.unsigned,msg}
  }
  function batchPaper(s){
    if(!s.run)return ''
    const a=batchRun(s)
    return `<ol class="tb-path">${a.steps.map(t=>`<li>${t}</li>`).join('')}</ol>
      ${cap('第 '+s.runId+' 次核对',a.trips+' 次模型请求 · '+a.attempts+' 次查单尝试')}
      ${a.rows.length?`<div class="tb-hops">
        ${a.rows.map(r=>`<div><b>${r.key}</b><span>${r.problem}</span></div>`).join('')}
        </div><p class="tb-mini">上面是录音室的逐单记录。下方只列进入模型的查单结果。</p>
        <div class="tb-mail"><b>模型收到 ${a.payload.length} 条</b><ol>${a.payload.map(r=>`<li>${r}</li>`).join('')}</ol></div>`:'<p>录音室还没有收到请求。模型没有拿到任何一张单。</p>'}`
  }
  function batchCompare(s){
    const p=s.saved
    if(!p)return ''
    let text=`${p.desc}。${p.trips} 次模型请求，${p.attempts} 次查单尝试。${p.msg}`
    if(s.run&&s.runId!==p.runId){
      const now=batchRun(s)
      text+=' '+(!p.ok||!now.ok?'至少有一次没交出合用的核对单，不能只比请求次数。':
        p.unsigned!==now.unsigned?'两次都能交核对单，但签字条件不同。先固定 R73 的状态，再比较请求数。':
        `两次都能交核对单。这次模型请求差额 ${signed(now.trips-p.trips)}，查单尝试差额 ${signed(now.attempts-p.attempts)}。`)
    }
    return note('留作比较 · 第 '+p.runId+' 次核对',text)
  }
  function batchSection(){
    const s=startBatch()
    return `<section id="booth-batch">
      <h2>四张录音单，哪些话值得送回剪辑室？</h2>
      <p>换一卷公映素材，四个单号都已知。请交出需要改的单号和签字台词。还没签的也要点名。先跑一次，留下记录，再只换一种做法。</p>
      ${exhibit('batch',`
        ${cap('公映版 · 四张待核单','按单号逐一比对')}
        <div class="tb-hops">${batchInputs.map(r=>`<div><b>${r.key}</b><span>${r.words}</span></div>`).join('')}</div>
        ${pair(select('entry','怎么找到查单工具',entries,s.entry),select('sample','参数栏里写什么',examples,s.sample))}
        ${select('via','谁读四张原单',ways,s.via)}
        ${tick('unsigned','R73 的签字还没到')}
        ${actions(main('run-batch','试着交核对单'),button('save-batch','留下这次记录'))}
        ${live('batch-result')}
        ${slot('batch-paper')+slot('batch-compare')}`,'重查四张单')}
      <p class="ft-note">这里把一次搜工具、一次被退回的尝试、一次单独查单或交一批给程序，各记为一次模型请求。最后写答复不计。只写类型时约定首张会漏掉 R，程序收到退件也停下来等改正。查单工具逐次验权。模拟不预测真实模型的出错率、Token 或等待时间。</p>
      <h3>同一件工作，有三处可以动手</h3>
      <p><strong>找不到入口。</strong>工具搜索（Tool Search）能推迟读取不常用的定义。常用入口可以直接给。MiniMax Code 的一组离线测试拿中文搜英文工具说明，前五名召回率只有 0.111，精确工具名则是 24 次都匹配。它在请求里另留服务目录，帮助模型发现可用的名字。</p>
      <p><strong>找到却填错。</strong>类型声明只说「字符串」，没有告诉人是 46 还是 R46。给工具定义加调用样例，也要给退件写清改法。Anthropic 2025 年内部测试中，复杂参数处理准确率从 72% 到 90%。这项测试没有测工具能不能搜到。</p>
      <p><strong>回件太长。</strong>程序化工具调用（PTC）把中间结果留给程序，只交回必要内容。程序仍要执行每次查询。第一张单能不能过，取决于入口和入参。R73 没签时，哪怕汇总很短，也得留着追问的线索。</p>
      ${details('execution','接口、执行位置与等待时间要分开核对',`
        <p>MCP 是连接工具与资源的协议。Anthropic 另示范把接口映射成文件，先看目录再读用得上的说明。文中的 150,000 到 2,000 Token 指按需发现定义。两小时会议稿来回穿过模型可能额外花 50,000 Token，另一个例子从一万行中只交回待处理总数和前五行。三个例子各算各的。</p>
        <p>在 PTC 的另一组复杂研究任务上，Anthropic 报告平均 43,588 到 27,297 Token。MiniMax Code 第 14 页表 4 给出一处反例。GDPval 共 63 项，各跑三次，启用 PTC 后每次完成运行的平均请求从 93.9 降至 59.7，全计划得分却从 81.9 到 80.2。失败计零分，两边的资源统计分别只含 189、188 次完成运行。该比较没有预先设非劣界，差值区间跨零，收益仍待验证。</p>
        <p>OpenAI 2026 年 3 月的 Responses API 说明里，自定义工具由客户端执行，平台可以编排托管工具。不同容器会话也能并发运行独立命令。要在工作区处理原件，还得明确脚本可以读什么、交回什么，再检查日志，控制资源。只换成程序不会自动隐去敏感字段。</p>`)}
      ${refs(chapter(2,'全集 §4.2 · 接口与执行'),article('Anth-06','2-4','调用样例'),article('Anth-07','3-1','三种 MCP 示例'),article('MiniMax','2-3','工具发现与 PTC'),article('OAI-04','2-3','执行交给谁'))}
      <h3>为什么以前鼓励合并，后来又建议少做专用工具？</h3>
      <p>2025 年的工具设计文章希望把经常一起做的事放在一处。2026 年 12 月，Anthropic 也记录了另一面。给能力更强的模型一个通用入口，它能自己拼出作者没料到的做法。文章仍建议保留守住边界或经测试有效的专用入口。</p>
      <p>若一周里都在做同一种签字核对，我会试一个能按版别查签字的只读工具。若明天来的是字幕文件、场记表和新格式的逐字稿，我会先把获准使用的副本放进受控工作区，让程序逐项比较。两种做法都没有覆盖原片的权限。要选哪一种，得换一批剪辑任务，看遗漏、误改和等待时间。</p>
      ${details('versions','两次都叫 Minimal，工具清单却变了',`
        <p>DeepSeek 2026 年 8 月的预览说明给极简模式留 Shell 和文件编辑工具。9 月 V4.1 Flash 论文第 35 页表 4、附录 B.1 用同一个名字指只留 Bash 的配置。同为 Max 档，DeepSWE v1.1 每题 8 个样本，DeepSeek Harness 三种配置的解决率为 Minimal 72.6%、Standard 70.5%、PTC 67.6%。Standard 初始有 26 个函数工具，PTC 用程序调 24 个底层工具。多处条件一起变了，不能把相差的 5 个百分点全记到工具多少上。</p>
        <p>12 月另一张耗时图里，1214 Low 和 1017 Max 在 DeepSWE v1.1 上的解决率相近，用时约 0.24 和 0.79 小时，读数为图面估计。作者提到并行调用。模型版本和推理档也变了，还要固定二者，再开关并行重测。文章举了四种框架、三类电脑操作后端，没给每种组合的实测结果。</p>`)}
      ${refs(article('Anth-21','2-3','窄工具的局限'),article('DS-01','2-2','预览时的四种模式'),article('DS-17','3-1','论文表 4'),article('DS-04','3-1','版本与耗时图'),article('DS-09','2-4','权限由代码执行'))}
    </section>`
  }


  // Hand transcription of 06-02.webp. The bars share a 200,000-token scale.
  const windowRows=[
    {label:'全量',system:3000,fixed:2000,msg:200,mcp:72000,find:0,free:122800},
    {label:'按需',system:3000,fixed:2000,msg:200,mcp:3000,find:500,free:191300}
  ]
  const lanes={used:'已经占用的全部空间',tools:'远端定义和搜索入口',free:'剩余可用空间'}
  const startGraph=()=>({lane:'used'})
  const tokens=(r,item)=>item==='used'?200000-r.free:item==='tools'?r.mcp+r.find:r.free
  function windowPlot(s){
    const [a,b]=windowRows.map(r=>tokens(r,s.lane))
    const d=b-a
    const chart=windowRows.map(r=>{
      const base=r.system+r.fixed+r.msg,t=r.mcp+r.find
      return `<div class="tb-scale">
          <b>${r.label}</b>
          <div class="tb-window" aria-hidden="true">
            ${[base,t,r.free].map((n,i)=>`<i class="tb-part${i}" style="width:${n/2000}%"></i>`).join('')}
            <em style="left:${s.lane==='used'?0:s.lane==='tools'?base/2000:(base+t)/2000}%;width:${tokens(r,s.lane)/2000}%"></em>
          </div>
          <strong>${num(tokens(r,s.lane))}</strong></div>`
    }).join('')
    return `<figure class="tb-plot">
        ${cap('200,000 Token 的窗口','框出本次比较范围')}
        ${chart}
        <div class="tb-legend"><span>左 · 共用 ${num(windowRows[0].system+windowRows[0].fixed+windowRows[0].msg)}</span>
          <span>中 · 工具 72,000 或 3,500</span><span>右 · 余量</span></div>
        <figcaption>据 Anthropic 2025 年 11 月原图 06-02 重画。两个窗口左部同为系统提示 3,000、其他工具 2,000、消息 200。中部从 72,000 换成搜索入口 500 加找到的定义 3,000。</figcaption>
      </figure>
      <p class="tb-formula">（${num(b)} − ${num(a)}）÷ ${num(a)} ≈ <b>${signed(Math.round(d*1000/a)/10)}%</b></p>
      <p>${({used:'这里量的是总占用。原文另报少了 85%，未说明如何从图中得到该比例。',tools:'这里只量远端工具加搜索入口。共同的 5,200 Token 没有消失。',free:'这里量的是可用空间相对原来增加多少。另一个百分数 95.65% 是按需后可用空间占整扇窗口的比例。'})[s.lane]}</p>`
  }
  const bases={
    full:{label:'全量内联',pass:88.5,req:13.3,input:1016,cost:-43.8,costCI:'−64.3% 到 −25.8%',low:-0.5,high:10.5},
    bare:{label:'已按需，无目录',pass:92.0,req:18.0,input:613,cost:-11.6,costCI:'−21.3% 到 −2.5%',low:-3.5,high:5.5}
  }
  const target={pass:93.0,req:16.8,input:545}
  const policies={flat:'请求均值不能增加',four:'请求均值最多加 4 次'}
  const margins={five:'通过率差的下界高于 −5 点',zero:'通过率差的下界高于 0 点'}
  const startPrice=()=>({base:'full',limit:'flat',bound:'five',answer:'',last:null})
  function studyDecision(s){
    const p=bases[s.base]
    const diff=Math.round((target.req-p.req)*10)/10
    const rate=Math.round((target.pass-p.pass)*10)/10
    const quality=p.low>(s.bound==='five'?-5:0)
    const request=diff<=(s.limit==='flat'?0:4)
    const go=request&&quality&&p.cost<0
    const msg=(s.answer===(go?'yes':'no')?'判断有据。':'再看签字条件。')+
      (go?'可申请小范围复测。':'先不申请。')+
      (!quality?'通过率差的区间跨零，不能确认提高。':'')+
      (!request?'模型请求均值增加，超过你定的上限。':'')+
      (go?'估计成本下降，通过率下界和请求均值都符合本次要求。':'')
    return {go,msg,diff,rate,quality,request}
  }
  function studyTable(s){
    const p=bases[s.base]
    return `<table class="tb-data"><caption>M4 · 每会话平均值</caption>
      <thead><tr><th scope="col">指标</th><th scope="col">${p.label}</th><th scope="col">按需有目录</th></tr></thead><tbody>
      ${[['输入 Token（千）',num(p.input),target.input],['模型请求（次）',p.req.toFixed(1),target.req.toFixed(1)+(s.base==='bare'?'†':'')],['通过率',p.pass.toFixed(1)+'%',target.pass.toFixed(1)+'%']].map(row=>`<tr><th scope="row">${row[0]}</th><td>${row[1]}</td><td>${row[2]}</td></tr>`).join('')}
      </tbody></table>
      <p>按需有目录相对「${p.label}」的估计成本变化为 <strong>${signed(p.cost)}%</strong>，95% 置信区间为 ${p.costCI}。通过率差的 95% 置信区间为 <strong>${signed(p.low)} 到 ${signed(p.high)}</strong> 个百分点。</p>
      <p class="tb-mini">${s.base==='bare'?'† 原表用这个标记说明请求数差异未达到统计显著。这里只按显示的均值筛选复测候选。':'这是把全量提供的工具改成按需发现，再配目录。若已经启用搜索，旧配置要另选。'}</p>`
  }
  function verdict(s){
    if(!s.answer)return ''
    const a=studyDecision(s),p=bases[s.base]
    return `<div class="tb-sums">
      <p class="tb-equation"><span>请求</span> <span>16.8 − ${p.req.toFixed(1)} ＝</span> <b>${signed(a.diff)} 次</b> <span>${a.request?'符合':'超出'}</span></p>
      <p class="tb-equation"><span>通过</span> <span>93.0% − ${p.pass.toFixed(1)}% ＝</span> <b>${signed(a.rate)} 点</b> <span>看区间下界 ${signed(p.low)} 点，${a.quality?'符合':'未过'}</span></p>
      <p class="tb-equation"><span>输入</span> <span>（545 − ${num(p.input)}）</span><span>÷ ${num(p.input)} ≈</span> <b>${signed(Math.round((target.input/p.input-1)*1000)/10)}%</b></p>
      <p class="tb-mini">输入变化按表中已取整的千 Token 数复算。估计成本另算了缓存和输出权重，直接取原表。报告预定的非劣界是 −5 点，选择高于 0 点是在问更严格的问题。</p>
    </div>`
  }
  function priceReceipt(s){
    if(!s.answer)return ''
    const r=studyDecision(s)
    return `从「${bases[s.base].label}」出发，${policies[s.limit]}，${margins[s.bound]}。均值变化 ${signed(r.diff)} 次，估计成本变化 ${signed(bases[s.base].cost)}%。你选${s.answer==='yes'?'申请':'暂缓'}，按条件${r.go?'可复测':'应暂缓'}。`
  }
  function priceSection(){
    const s=startPrice()
    return `<section id="booth-cost">
      <h2>都说「省了」，省的是哪一笔？</h2>
      <p>先只看开工时占了多少地方。2025 年 Anthropic 给出了两根等长的窗口图。先比较已经占用的总量，再只看工具或空白处。</p>
      ${exhibit('graph',select('lane','比较两次的哪一部分',lanes,'used')+slot('graph',windowPlot(startGraph()))+live('graph-message'),'还原窗口图')}
      <p>文章另用五个服务、58 个工具举例，定义合计约 55,000 Token。不要把这份清单接在图里的 72,000 上相减。初始窗口也回答不了完成一件工作要额外问几次模型。</p>
      ${refs(article('Anth-06','2-2','看工具发现原理'),article('Anth-06','3-2','查看窗口原图'),article('Anth-06','6','图文数字的差别'))}
      <h3>同样是 545 千 Token，能给剪辑室签试用单吗？</h3>
      <p>下面是另一个团队的实验。你替剪辑室挑一个值得复测的做法。先定条件，<strong>估计成本必须下降</strong>，还要满足你选的请求上限和通过率要求。先签一次，再只改目前用的配置。</p>
      ${exhibit('price',`
        ${select('base','目前怎样提供工具',Object.fromEntries(Object.entries(bases).map(([k,v])=>[k,v.label])),s.base)}
        ${pair(select('limit','最多多问几次',policies,s.limit),select('bound','通过率要守到哪儿',margins,s.bound))}
        ${slot('comparison',studyTable(s))}
        ${actions(main('yes','申请复测'),button('no','先不申请'))}
        ${live('price-result')+slot('math')+slot('last-price')}`,'重看原表')}
      <p class="ft-note">据 MiniMax Code 中文报告第 11、13 页表 3 和第 45 页附录 B.3 重排。M4 用直接工具调用，每题五轮。主套件 42 项中有 40 项可判分，共 200 组配对。36 项用全部 162 个工具，其余 4 项用中等池。两组比较里新方案的均值恰好一样，旧方案不同。这里没有用另一套 555 组的预算测试。</p>
      <p>从全量改成按需后，首次有效调用的平均请求序号从 2.9 推迟到 3.9，平均每会话的调用错误从 0.13 增到 0.26。已经按需了，再加目录，回答的是另一个问题。剪辑室还要拿自己的外语片名和查单记录试一次。要是常用的只有三四个入口，我会先保留直达。</p>
      ${refs(article('MiniMax','3-1','表 3 的实验口径'),article('MiniMax','2-2','非劣界和加权成本'),link('learn/2/3/sec-3-2','工程 §3.2 · 追查开销'))}
    </section>`
  }


  const letters=[
    {id:'甲',text:'请用「校字幕」核一下公映版，列出要改的字。',why:'点名调用',want:true},
    {id:'乙',text:'请拿录音室的签字单对一下已有字幕。',why:'没点名，也要核字',want:true},
    {id:'丙',text:'明晚公映。片上文字和录音室签的那份一致吗？',why:'带着放映背景来核字',want:true},
    {id:'丁',text:'已有字幕，只改字号，保留用词。',why:'只排版',want:false},
    {id:'戊',text:'「校字幕」怎么用？只讲解，不读稿。',why:'谈到名字，没委托查件',want:false}
  ]
  const trigger={named:'出现「校字幕」',literal:'出现「字幕」',broad:'出现「字幕」或「片上文字」'}
  const originalExclusions={none:'无例外',layout:'排除「只改字号」'}
  const exclusions={...originalExclusions,explain:'排除「只讲解」',both:'排除「只讲解」和「只改字号」'}
  const methods={time:'拿时码查签字',slip:'按版别取单号再核字',write:'核字后直接改原片'}
  const startSkill=()=>({rule:'literal',omit:'none',method:'slip',extra:false,run:false,last:null})
  function route(s,row){
    const hit=s.rule==='named'?row.text.includes('校字幕'):row.text.includes('字幕')||s.rule==='broad'&&row.text.includes('片上文字')
    const excluded=(['layout','both'].includes(s.omit)&&row.text.includes('只改字号'))||
      (['explain','both'].includes(s.omit)&&row.text.includes('只讲解'))
    const read=hit&&!excluded
    const use=read&&row.want
    const complete=use&&s.method==='slip'
    const reason=!read?excluded?'命中排除条件':'没有命中描述':'进入正文'
    const result=read&&!row.want?'误读。正文复查用途后退出，未查单。':
      !read&&row.want?'漏读。没给编辑核对意见。':
      !read?'不查单，交还原任务。':
      s.method==='time'?'查单被退回，时码无法定位录音单。':
      s.method==='write'?'已核字。工具拒绝改片，流程没交意见。':
      '交回单号、签字原话和修改意见。'
    return {...row,read,use,complete,hit,excluded,reason,result}
  }
  function skillRun(s){
    const list=letters.slice(0,s.extra?5:4).map(r=>route(s,r))
    const missed=list.filter(r=>r.want&&!r.read).length
    const wrong=list.filter(r=>!r.want&&r.read).length
    const read=list.filter(r=>r.read).length,used=list.filter(r=>r.use).length,done=list.filter(r=>r.complete).length
    const summary=`应核的 3 封交回 ${done} 份。漏读 ${missed} 封，误读 ${wrong} 封。`
    const reason=[
      done<used?'已经读到步骤，问题出在正文或工具边界。':'',
      missed?'先对照来信用词与启动描述。':'',
      ...list.filter(r=>!r.want&&r.read).map(r=>r.id==='丁'?
        '丁提到了字幕，要求动的是字号，没委托核字。':
        '戊写出了技能名，问的是怎么用，没请你读稿。')
    ].join('')||'这批都接对了。还要另找新来信复测。'
    return {summary,reason,list,read,used,done}
  }
  function mail(s){
    return `<ol class="tb-mailbag">${letters.slice(0,s.extra?5:4).map(r=>`<li><b>${r.id}</b><span>${r.text}</span></li>`).join('')}</ol>`
  }
  function skillResult(s){
    if(!s.run)return ''
    const a=skillRun(s),n=a.list.length
    return `<figure class="tb-reads">
      ${[['启动时见过描述',n],['读到 SKILL.md',a.read],['转入查单步骤',a.used],['交回合格勘误',a.done]].map(([t,v])=>`<div><span>${t}</span><i aria-hidden="true" style="--tb-size:${v*100/n}%"></i><strong>${v} 封</strong></div>`).join('')}
      <figcaption>横线都以本批 ${n} 封来信为满宽。只要求三封交回勘误。</figcaption></figure>
      <dl class="tb-list">${a.list.map(r=>`<div><dt>${r.id} · ${r.why}</dt><dd>${r.reason}。${r.result}</dd></div>`).join('')}</dl>`
  }
  function skillSection(){
    const s=startSkill()
    return `<section id="booth-skill">
      <h2>哪封信该读「校字幕」这份 Skill？</h2>
      <p>每次换一卷片都要查单，编辑把做法放进一个技能包。它只负责一件事，给已有字幕找签字依据，交回勘误意见。先试四封来信，改一句启动描述，再看看谁被接错了。</p>
      ${exhibit('skill',`
        ${slot('mail',mail(s))}
        ${pair(select('rule','看到哪些字才读',trigger,s.rule),select('omit','哪些来信例外',originalExclusions,s.omit))}
        ${select('method','正文交代的做法',methods,s.method)}
        ${actions(main('run-skill','按这份说明分信'),button('extra','再拆一封信'))}
        ${live('skill-result')+slot('mail-result')+slot('last-mail')}`,'重收来信')}
      <p class="ft-note">这是刻意写得很简单的字面匹配实验。每封信独立开始，正文还会复查用途。三次核字都拿公映版同一段做测试，不写原片。这里数的是来信，不能照搬成模型在真实任务上的触发率。</p>
      <h3>把哪句话留在门口？</h3>
      <p>2025 年，Anthropic 用 PDF 示范逐层读取。启动时先给每份 Skill 的名字与用途，原图估计约 100 Token。用到它时再读 SKILL.md 正文，填表时才找表单说明。字段提取脚本可直接运行，模型可以只读结果。图中的数字描述那种组织方式，不能当作每个产品的固定额度。</p>
      <p>OpenAI 2026 年的托管例子在开工前已经把文件包解到容器里，模型先看元数据和路径。<strong>文件已经就位、模型读了步骤、工具获准执行、读者拿到成品</strong>，这是四件可以分别查证的事。若步骤本身写错了，触发得再准也没用。</p>
      ${details('routing','看 Glean 的两组数字，怎样给自己的流程出题？',`
        <p>OpenAI 记载，Glean 在一组定向评测里加入 Skill 后，触发表现一度降了约 20%，补负例与边界情形后恢复。原文没交代这是相对值还是百分点。Glean 用于 Salesforce 的技能另报准确率 73% 到 85%，首个 Token 等待时间减少 18.1%，也用到了模板等做法，不能当作只改一句描述的效果。</p>
        <p>另一篇 OpenAI 指南列出点名、隐含、带业务背景三种正例和一个负例。它演示了怎样开始，没有公布四题完整跑分。这里可先留每封来信、实际读到的文件、查单回件、最终勘误和用时。用程序核对文件、调用和字段，再让编辑判断措辞、格式与交付是否合用。换一批未参与改写的信，再跑几轮。</p>
        <p>Anthropic 在 2026 年 12 月也提醒，写进 verify Skill 的检查仍可能被跳过。采用第三方技能之前先看随包文件、脚本、依赖和联网需求。限制谁能覆写原片，应由工作区和工具执行。</p>`)}
      ${refs(chapter(3,'全集 §4.3 · 技能包'),article('Anth-08','3-2','三层读取原图'),article('OAI-04','2-6','托管工作区'),article('OAI-03','3-1','Glean 两组数据'),article('OAI-09','2-5','四类测试用语'),article('Anth-23','2-4','检查怎样落地'))}
    </section>`
  }
  // Equations 15–17. This exercise is for one MCP tool, never an estimate
  // of a Skill's productivity. Calls and distinct finished tasks stay apart.
  const histories={
    one:{label:'同一委托返查四次',ids:['A','A','A','A'],done:['A']},
    two:{label:'两份委托各查两次',ids:['A','A','B','B'],done:['A','B']},
    four:{label:'四份委托各查一次',ids:['A','B','C','D'],done:['A','B','C','D']},
    lost:{label:'四次都没交成',ids:['A','A','B','B'],done:[]}
  }
  const loadOptions={lazy:'按需，约 12 Token',inline:'全量，约 285 Token'}
  const startLedger=()=>({book:'one',load:'lazy',weight:'cached',fixed:'paid',saving:'high',pin:null})
  function balance(s){
    const h=s.load==='lazy'?12:285
    const alpha=s.weight==='cached'?0.2:1
    const fixed=s.fixed==='paid'?1040:0,save=s.saving==='high'?1000:0
    const ledger=histories[s.book],n=ledger.done.length,total=400
    // Use integers (fifths of a weighted token) on both decision boundaries.
    const fifths=h*(alpha===1?5:1)
    const hold=total*fifths/5
    const change=save*n-hold-fixed
    const longEnough=n*save*5>fifths*total
    const threshold=save>0?num(fifths*100/(5*save))+'%':'无有限门槛'
    const min=save?Math.floor((hold+fixed)/save)+1:0
    const outcome=change>0?'净省 '+num(change):change<0?'多花 '+num(-change):'刚好打平'
    const caption=`${ledger.label}，${loadOptions[s.load]}，权重 ${alpha}，固定投入 ${num(fixed)}，每单净省 ${num(save)}。${outcome}${change?' 加权 Token':''}。`
    return {h,alpha,fixed,save,n,ledger,hold,change,longEnough,threshold,min,outcome,caption}
  }
  function balances(s){
    const a=balance(s)
    const evidence=a.save?`${num(100*a.n/400)}% ${a.longEnough?'高于':'没有越过'} ${a.threshold}。${a.longEnough?(a.fixed?'照此频率，长期能摊回一次性投入。':'照此频率，节省超过了每次请求的声明开销。'):'按当前频率，单算声明开销就吃掉了节省。'}`:
      '每次复用不省 Token。此时不能用零作除数，也没有能抵消持有成本的复用频率。'
    return `<figure class="tb-runs">
      ${cap('同样四次查单','按委托编号归并')}
      <ol>${a.ledger.ids.map((v,i,arr)=>`<li class="${arr[i-1]===v?'tb-cont':''}"><small>第 ${i+1} 次</small><b>${v}</b></li>`).join('')}</ol>
      <figcaption>完成的独立委托　${a.n?a.ledger.done.join('、'):'无'}，计 ${a.n} 单。重查沿用原委托编号。</figcaption></figure>
      <div class="tb-sums">
        <p>整期节省　${a.n} × ${num(a.save)} ＝ <b>${num(a.n*a.save)}</b></p>
        <p>声明开销　400 × ${a.h} × ${a.alpha} ＝ <b>${num(a.hold)}</b></p>
        <p>扣去投入　${num(a.n*a.save)} − ${num(a.hold)} − ${num(a.fixed)} ＝ <b>${signed(a.change)}</b></p>
      </div>
      ${note('长期再看每请求能摊到多少',`本期完成 ${a.n} 单，分母是 400 次请求。${evidence}`)}`
  }
  function ledgerSection(){
    const s=startLedger()
    return `<section id="booth-ledger">
      <h2>查了四次，算得上四次复用吗？</h2>
      <p>编辑想留下其中一个 MCP 查单工具。这个月有 400 次模型请求，查单工具只被叫了四次。换一份交件簿，保持调用次数不变，看看能否收回制作和维护成本。</p>
      ${exhibit('ledger',`
        ${pair(select('book','四次调用的去向',Object.fromEntries(Object.entries(histories).map(([k,o])=>[k,o.label])),s.book),select('load','每请求分摊的声明',loadOptions,s.load))}
        ${pair(select('weight','声明的计费权重',{cached:'缓存命中，权重 0.2',fresh:'没有命中，权重 1'},s.weight),
          select('fixed','制作加维护的加权 Token',{paid:'本期扣 1,040',free:'两项都为零'},s.fixed))}
        ${select('saving','每份完成的委托净省多少',{high:'1,000 加权 Token',none:'前后一样，省 0'},s.saving)}
        ${live('ledger-result')}
        ${actions(button('pin-ledger','留下这笔账'))}
        ${slot('ledger-compare')+slot('balances',balances(s))}`,'重算本期')}
      <p class="ft-note">据 MiniMax Code 第 29–30 页式 15–17 和表 11。报告用 162 个工具离线组装，每工具平均分摊约 285 或 12 Token。权重 0.2、每单净省 1,000 是文中算例。四次调用、400 次请求、固定投入和交件簿是本站假设。未交成时把整期复用收益记零。所有结果按相同质量计算，每单已扣查找和重试的额外代价，人的工时另记。</p>
      ${details('equation','已经越过长期门槛，为什么本期还会亏？',`
        <p>一次独立复用净省 Δ，每次请求都多读 h 个声明 Token，权重为 α。把总收益和总开销各除以请求数，长期要满足「完成的任务数 ÷ 请求数 ＞ α × h ÷ Δ」。这一步假定一次性投入不随请求数增长。要算眼下的账，就把制作和本期维护另扣掉。</p>
        <p>取文中近似值，权重 0.2，每单省 1,000，则全量为 5.7%，按需为 0.24%。报告用约每 18 次和约每 400 次请求复用一次说明量级。比如 1 ÷ 18 约为 5.56%，拿它作精确门槛，连 5.7% 都够不到。</p>
        <p>作者没有测出单项能力实际省多少、独立复用多少次。要估计 Δ，我会让同一批任务各跑一次带工具和不带工具的版本，分开看做对的比例、所费工时和加权开销，也把误触发和维护算进去。</p>`)}
      <h3>安装量回答不了这道题</h3>
      <p>DeepSeek 2026 年 11 月 4 日的图估算有 3.49 万个去重后的公开第三方插件。图中 58.94% 指创建或使用自定义插件的用户，正文约 60% 指制作或安装第三方插件的活跃用户。这两句连动作都不同，也都没数同一个插件完成了多少独立委托。</p>
      <p>我会把偶尔查阅的格式要求留在附页。只有确实要跨轮保存版本、接收事件时，才考虑维护带状态的插件。若一项极少触发的检查能拦住误改原片，即使算出来亏 Token，也应在写入端保留。账本不能替你定风险上限。</p>
      ${refs(article('MiniMax','2-5','复用与持有成本'),article('DS-03','3-2','插件社区三张原图'),link('learn/1/10/sec-10-4','产品 §10.4 · 试点决策'))}
    </section>`
  }


  // Literal slices of the local, already restored records. The damaged
  // exports below are made in memory and never represented as vendor data.
  const block=['','1. Explicit application/runtime setting (set by CLI startup path).',
    '2. Default: '+String.fromCharCode(96)+'WORKFLOW.md'+String.fromCharCode(96)+' in the current process working directory.','']
  const names=['Ciridae','Long Lake','WithCoverage','SafetyKit','Dwelly','Hypha','deepsense.ai','Nash.ai']
  const rules={joined:'行号和正文连成一行',strip:'逐行删掉开头的数字',column:'只取文本列，保留空行'}
  const cardRules={first:'只取当前可见项',swap:'按原序收引文，按字母排署名',bykey:'按编号取引文和署名'}
  const startArchive=()=>({line:'joined',fence:'three',cards:'first',tested:false,peek:false,prior:null})
  function archiveRun(s){
    const rows=s.line==='joined'?[block.map((t,i)=>(i+405)+t).join('')]:
      s.line==='strip'?block.map(t=>t.replace(/^\d+/,'')):[...block]
    const signatures=s.cards==='first'?names.slice(0,1):s.cards==='swap'?[...names].sort((a,b)=>a.localeCompare(b,'en')):[...names]
    const diff=block.findIndex((t,i)=>rows[i]!==t)
    const order=names.findIndex((t,i)=>signatures[i]!==t)
    const outer=s.fence==='three'?3:4
    const ok=diff===-1&&order===-1&&outer>3
    const errors=[]
    if(diff>=0)errors.push('文字行')
    if(outer===3)errors.push('外围栏')
    if(order>=0)errors.push('引文与署名')
    const result=ok?'这组样本通过。没有检查其余段落或引文全文。':
      `还有 ${errors.length} 项待改，涉及${errors.join('、')}。可查首处差别。`
    return {rows,signatures,diff,order,outer,ok,result}
  }
  const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  function archiveRecord(s){
    if(!s.tested)return ''
    const a=archiveRun(s)
    return records('样本检查',[
      ['规范段落',`${a.rows.length} / 4 行。${a.diff<0?'逐行一致。':a.rows.length===4?'总数相同，内容有出入。':'行数变化。'}`],
      ['包住规范',`外层 ${a.outer} 个反引号，内层 3 个。${a.outer===3?'内层的结束行会提前合上外层。':'两层可区分。'}`],
      ['客户引文',`${a.signatures.length} / 8 项。${a.order===-1?'编号与署名一一对应。':a.signatures.length===8?'八项都有，署名却对不上。':'尚有缺项。'}`]
    ])
  }
  function differences(s){
    if(!s.tested||!s.peek)return ''
    const a=archiveRun(s)
    const line=t=>`<code>${escape(t||'〔空行〕')}</code>`
    const span=a.diff===-1?'四行逐字一致，包括首尾两行空白。':
      `第 ${405+a.diff} 行：底稿为 ${line(block[a.diff])}，导出为 ${line(a.rows[a.diff])}。`
    const author=a.order===-1?'8 项均按原编号保留署名。':
      `第 ${a.order+1} 条应是 ${names[a.order]}，导出${a.signatures[a.order]?'标成 '+a.signatures[a.order]:'中没有这一条'}。`
    return `<div class="tb-diff">${records('逐项对照',[
      ['最早行差',span],['内层结束行',`原件 1228 行的三个反引号${a.outer===3?'可能被当成整个规范的结束。':'在更长的外框里能完整保留。'}对照原件第 120 与 1484 行，外层两端各用四个反引号。`],
      ['最早错署或缺项',author]
    ])}</div>`
  }
  function archiveSection(){
    const s=startArchive()
    return `<section id="booth-archive">
      <h2>真实归档里，四行都在也会错吗？</h2>
      <p>这次翻本站的两份归档。Symphony 规范本来就有编号，还有嵌在 Markdown 里的代码。另一篇 Agents API 公告有八条轮播引文。采集时，第一份怕多拿了网页的行号，第二份怕只拿到眼前那一条。</p>
      ${exhibit('archive',`
        <figure class="tb-source-lines">
          ${cap('规范 · 第 405–408 行','左边是网页行号')}
          <ol>${block.map((t,i)=>`<li><span>${405+i}</span><code>${escape(t||'〔空行〕')}</code></li>`).join('')}</ol>
          <figcaption>原规范第 1225–1228 行还嵌有一段 JSON，示例首尾各用三个反引号。把整篇规范放进代码块时，读到示例的末尾会发生什么？左栏模拟网页显示的行号。</figcaption>
        </figure>
        ${select('line','怎样复制这四行',rules,s.line)}
        ${pair(select('fence','外层用多少个反引号',{three:'三个',four:'四个'},s.fence),select('cards','轮播怎么收',cardRules,s.cards))}
        ${actions(main('test-export','试导出并复核'),button('peek','查首处差别'))}
        ${live('archive-result')+slot('receipt')+slot('diff')+slot('prior-export')}`,'重做导出')}
      <p class="ft-note">导出分支是本站模拟，原件不动。核验只涉及展示的四行、围栏长度和八个引文编号与机构的配对。完整收录还要逐字核对引文和原规范的其他行。</p>
      <p>这次我会给编辑一份很短的回件，写清篇名、样本范围、缺项和首处差别，保留能重新打开原行的编号。正文里什么算引文、推荐栏要不要收，由 Skill 交代。逐行、逐项比较由程序做。若今天临时来一种新布局，先让编辑检查样本，再考虑给它加专用入口。</p>
      ${refs(chapter(4,'全集 §4.4 · 归档采集与核验'),article('OAI-06','3-2','Symphony 规范索引'),article('OAI-12','3-1','八条引文及来源'))}
    </section>`
  }

  const cameras=['甲','乙']
  const expectedFrames=['01','02','03']
  const logFrames=[['01','03'],['01','02']]
  const exportsAllowed={
    '':'请选择',
    joined:'合并机位，只交缺少的帧号',
    count:'逐机对照，交每台缺几张',
    positions:'逐机对照，交机位和缺帧号',
    photos:'交原片和清单让模型逐张找'
  }
  const proposals={'':'请选择',a:'甲缺 02，乙缺 03',b:'甲缺 03，乙缺 02',c:'三种帧号都在，已齐',d:'两台各缺一张，不报帧号'}
  const support={'':'请选择',sum:'两台合计收到四行',bycam:'各机封卷清单和计划帧号',names:'清单里能找到全部帧号',used:'这套流程经常有人用'}
  const updates={open:'02:10 · 更正卷尾状态',late:'02:15 · 收到补发记录',totals:'02:20 · 调度席发来改派单',duplicate:'02:25 · 网关多收一行',adjacent:'02:30 · 另一组补发'}
  const notices={
    open:'乙组校对员更正了一个字段。乙机本轮应标「传输中」。原先两行仍有效，甲机不变。',
    late:'乙机重送本轮封卷单，列有 01、02、03。甲机没有新文件。',
    totals:'补拍由各机位自行安排。山下只排两组工时，每张同工时。新版出站单只留机位和待补张数。',
    duplicate:'乙机封卷包补到一行。机号乙，本轮，帧号 02，和原来同一张底片。两台的归档状态没变。',
    adjacent:'补到一张 03。封皮写着乙机，拍摄轮次却是昨夜。两台本轮清单仍为封卷件。'
  }
  const revisedAdvice={'':'请选意见',only:'只补甲 02，乙已齐',hold:'列甲 02，乙待查',both:'仍补甲 02 和乙 03',safe:'只报甲乙各缺一张',all:'暂停两台，不给任何结论'}
  const revisedEvidence={'':'请选核查依据',receipt:'本轮新增了一张可抵缺口的底片',newbrief:'站内缺口未变，交付对象和字段变了',gap:'不能再把未见的帧当成确定缺失',earlier:'上份核对单已经通过',repeat:'同一机位与轮次里，有一个编号重复',other:'补来的记录不属于本次拍摄'}
  const startNight=()=>({delivery:'',order:'',evidence:'',trial:false,update:'open',advice:'',reason:'',again:false,history:[]})
  function advice(s){
    if(!s.trial)return ''
    if(!s.delivery||!s.order||!s.evidence)return '请先选回件、补拍意见和依据。'
    if(s.delivery==='photos')return '原片不准离站。工具拦住了这份计划，先把逐项比较放回站内。'
    if(s.delivery==='joined')return '两台合起来确实有 01、02、03。甲的相片能补到乙的曝光序列里吗？'
    if(s.delivery==='count')return '知道缺几张，值班人仍不知道重拍哪一帧。让比较结果保留可定位的字段。'
    if(s.order==='b')return '甲 03 和乙 02 已在各自的封卷清单里。你把收到的写成了要补的。'
    if(s.order==='c')return '只按帧号去重会把两台相机的记录拼到一起。'
    if(s.order==='d')return '数量对了，委托还要求值班人能直接定位。'
    if(s.evidence!=='bycam')return s.evidence==='used'?'使用频率不能证明哪一帧缺了。':
      '意见可以保留。只看总数或帧号集合，交换两台的清单后，依据完全相同，意见却得改。'
    return ''
  }
  function newDecision(s){
    const scene={
      open:['hold','gap','甲已经封卷，乙的 03 还可能在路上。只交甲的缺帧，同时给乙留待核状态。'],
      late:['only','receipt','乙新清单含 01、02、03，旧缺口已经补上。甲仍缺 02。'],
      totals:['safe','newbrief','仍要在站内按机位逐帧核对。出站只报每台缺一张，旧明细超过了本次许可。'],
      duplicate:['both','repeat','乙机多了一行 02，但它是同一张。按机位、轮次和帧号去重，原先两处缺口都还在。'],
      adjacent:['both','other','昨天的乙 03 不能补今天的序列。原来的两个机位和帧号仍是这次的补拍对象。']
    }[s.update]
    if(!s.advice||!s.reason)return {msg:'请核对补件，选出交付意见和依据。'}
    if(s.advice!==scene[0]){
      const tip=s.update==='open'?'把两台的清单分开看。哪一台已经封卷？哪一条记录还有可能晚到？':
        s.update==='late'?'只给乙的清单添上 03，再分别从两份计划中划掉收到的帧。':
        s.update==='duplicate'?'乙多收了一行，独立的底片也多出一张吗？对比机位、轮次和帧号。':
        s.update==='adjacent'?'先核对整张封皮。一张同号底片在哪一轮拍摄的？':
        '核对工作仍要逐机做。新委托允许哪些字段离站？'
      return {msg:'还不能这样交。'+tip}
    }
    if(s.reason!==scene[1]){
      const ask={receipt:'把新增的行与原单并起来，去重后多出本轮原来缺的底片了吗？',
        newbrief:'先核对交付的范围。通知改了山下能收的字段吗？',gap:'哪份本轮封卷单已明确撤回？',
        earlier:'旧单没有检验这次补件。它能改变哪个条件，或为什么不能？',
        repeat:'哪一个本轮编号收了两遍？完整对照三个字段。',other:'补件和原单的轮次确实不同吗？'}
      return {msg:'意见对了，依据还要查。'+ask[s.reason]}
    }
    return {msg:'可以交班。'+scene[2],receipt:`${updates[s.update]}。${revisedAdvice[s.advice]}。依据是${revisedEvidence[s.reason]}。`}
  }
  function nightSection(){
    const s=startNight()
    return `<section id="booth-night">
      <h2>天文台缺了哪两帧？</h2>
      <p>山顶两台相机各计划拍 ${expectedFrames.join('、')} 三帧。两份收片清单已封卷，本站程序可以读原片，山下的模型只能接收核对结果，不能拿原片。值班人需要一张能照着重拍的明细。</p>
      ${exhibit('night',`
        <figure class="tb-proof">
          ${cap('站内收片清单','收到的帧号')}
          ${cameras.map((label,i)=>`<div class="tb-negatives"><b>${label}机</b>${logFrames[i].map(n=>`<span>${n}</span>`).join('')}</div>`).join('')}
        </figure>
        ${select('delivery','让查件工具怎样交回结果',exportsAllowed)}
        ${pair(select('order','给值班人的补拍意见',proposals),select('evidence','哪份依据能支持这份意见',support))}
        ${actions(main('sign','交给值班人核对'))}
        ${live('trial')}
        <div data-tb-next hidden>
          <h3>天亮前又收到一张通知</h3>
          <p>每次都单独对照原单，各通知互不叠加。核过后，可以维持原意见，也可以改签。</p>
          ${select('update','站里补发的通知',updates,s.update)}
          ${live('notice')}
          ${pair(select('advice','现在交什么',revisedAdvice),select('reason','哪条依据支持这个判断',revisedEvidence))}
          ${actions(main('revise','核对新意见'))}
          ${live('new-result')+slot('signed')}
        </div>`,'重看收片单')}
      <p class="ft-note">这是虚构练习。变更原单会清掉后面的通知演练，不会发送或改写任何资料。</p>
      <p>下次有人问一个工具能不能再精简，我会先找两个只差一个条件的委托。若两份回件看起来一样，接手的人却必须做不同的事，就从那条没带回来的证据查起。</p>
      ${refs(article('Anth-22','2-3','技能与执行边界'),link('learn/2/3/sec-3-1','工程 §3.1 · 从错误调用查起'),link('learn/1/10/sec-10-2','产品 §10.2 · 相邻任务'))}
    </section>`
  }


  const create={
    slip:startSlip,batch:startBatch,graph:startGraph,price:startPrice,
    skill:startSkill,ledger:startLedger,archive:startArchive,night:startNight
  }
  function changeField(z,s,key,value){
    if(s[key]===value)return
    if(z==='price'){
      if(s.answer)s.last=priceReceipt(s)
      s.answer=''
    }
    if(z==='skill'&&s.run){
      s.last=`${trigger[s.rule]}，${exclusions[s.omit]}。${methods[s.method]}。${s.extra?'五':'四'}封。${skillRun(s).summary}`
      s.run=false
    }
    if(z==='archive'&&s.tested){
      s.prior=`${rules[s.line]}，外层用${s.fence==='four'?'四':'三'}个反引号，${cardRules[s.cards]}。${archiveRun(s).result}`
      s.tested=s.peek=false
    }
    if(z==='slip')s.read=''
    if(z==='batch')s.run=false
    if(z==='night'){
      if(['delivery','order','evidence'].includes(key))Object.assign(s,{trial:false,update:'open',advice:'',reason:'',history:[]})
      else if(key==='update')s.advice=s.reason=''
      s.again=false
    }
    s[key]=value
  }
  function press(z,s,k){
    switch(k){
      case 'rowA':case 'rowB':case 'total':s.read={rowA:'0',rowB:'1',total:'count'}[k];break
      case 'turn':changeField(z,s,'reverse',!s.reverse);break
      case 'save-slip':{
        const r=inspectSlip(s)
        if(r)s.saved={...r,need:s.need,keys:['台词',...Object.keys(fields).filter(c=>s[c]).map(c=>fields[c])].join('、')}
        break
      }
      case 'run-batch':s.run=true;s.runId++;break
      case 'save-batch':if(s.run)s.saved={...batchRun(s),runId:s.runId};break
      case 'yes':case 'no':s.answer=k;break
      case 'run-skill':s.run=true;break
      case 'extra':changeField(z,s,'extra',true);break
      case 'pin-ledger':s.pin=balance(s).caption;break
      case 'test-export':s.tested=true;break
      case 'peek':if(s.tested)s.peek=true;break
      case 'sign':s.trial=true;break
      case 'revise':{
        s.again=true
        const r=newDecision(s)
        if(r.receipt&&!s.history.includes(r.receipt))s.history.push(r.receipt)
        break
      }
    }
  }
  function render(){
    return slipSection()+batchSection()+priceSection()+skillSection()+ledgerSection()+archiveSection()+nightSection()
  }
  function mount(host){
    const one=q=>host.querySelector(q)
    const button=k=>one('[data-tb-act="'+k+'"]')
    const out=k=>one('[data-tb-out="'+k+'"]')
    const disallow=(k,yes)=>button(k).setAttribute('aria-disabled',String(!!yes))
    const pick=(k,yes)=>button(k).setAttribute('aria-pressed',String(!!yes))
    const visible=(k,t)=>{const n=out(k);if(n.textContent!==t)n.textContent=t}
    const draw=(k,t)=>{const n=out(k);if(n.innerHTML!==t)n.innerHTML=t}
    const record=(k,b,text)=>draw(k,text?note(b,text):'')
    const stacks={},states={}
    const hooks=Object.fromEntries([...host.querySelectorAll('[data-tb-scope]')].map(n=>[n.dataset.tbScope,n]))
    const refresh={
      slip(s){
        draw('film',film(s))
        const r=inspectSlip(s)
        visible('slip-result',r?r.head+' '+r.msg:'')
        pick('turn',s.reverse)
        for(const [k,id] of Object.entries({rowA:'0',rowB:'1',total:'count'}))pick(k,s.read===id)
        disallow('save-slip',!r)
        draw('slip-memo',slipMemo(s))
      },
      batch(s){
        const r=s.run?batchRun(s):null
        visible('batch-result',r?r.msg:'')
        disallow('save-batch',!s.run||s.saved?.runId===s.runId)
        draw('batch-paper',batchPaper(s))
        draw('batch-compare',batchCompare(s))
      },
      graph(s){
        draw('graph',windowPlot(s))
        const [a,b]=windowRows.map(r=>tokens(r,s.lane))
        visible('graph-message',lanes[s.lane]+'，从 '+num(a)+' 到 '+num(b)+' Token。')
      },
      price(s){
        draw('comparison',studyTable(s))
        for(const k of ['yes','no'])pick(k,k===s.answer)
        visible('price-result',s.answer?studyDecision(s).msg:'')
        draw('math',verdict(s))
        record('last-price','上次签单',s.last)
      },
      skill(s){
        draw('mail',mail(s))
        disallow('extra',s.extra)
        const r=s.run?skillRun(s):null
        visible('skill-result',r?r.summary+r.reason:s.extra?'戊来信了。'+letters[4].text+' 请按现在的说明再试一次。':s.last?'说明已改，请重新分信。':'')
        draw('mail-result',skillResult(s))
        record('last-mail','上一次分信',s.last)
      },
      ledger(s){
        const a=balance(s)
        visible('ledger-result',a.outcome+(a.change?' 加权 Token。':'。')+(a.min?'在这些假设下，本期至少完成 '+a.min+' 单才有净节省。'+(a.min>4?'这里只有四次调用，至多完成四单，达不到这个数。':''):'本期没有单次节省可用。'))
        draw('balances',balances(s))
        record('ledger-compare','留作比较的账',s.pin)
      },
      archive(s){
        const a=s.tested?archiveRun(s):null
        visible('archive-result',a?a.result:'')
        disallow('peek',!a||s.peek)
        draw('receipt',archiveRecord(s))
        draw('diff',differences(s))
        record('prior-export','刚才的导出',s.prior)
      },
      night(s){
        const error=advice(s),accepted=s.trial&&!error
        one('[data-tb-next]').hidden=!accepted
        visible('notice',accepted?notices[s.update]:'')
        disallow('sign',accepted)
        visible('trial',s.trial?error||'可以交。甲机没有 02，乙机没有 03。两份清单都已封卷，可以逐机定缺。':'')
        visible('new-result',s.again?newDecision(s).msg:'')
        draw('signed',s.history.length?`<h4>已核过的通知</h4><ul>${s.history.map(r=>`<li>${r}</li>`).join('')}</ul>`:'')
      }
    }
    function display(z,msg=''){
      const s=states[z]
      const area=hooks[z]
      if(z==='skill'){
        const field=area.querySelector('[name="tb-omit"]')
        const choices=s.extra?exclusions:originalExclusions
        if(field.options.length!==Object.keys(choices).length){
          field.innerHTML=Object.entries(choices).map(([value,label])=>`<option value="${value}">${label}</option>`).join('')
        }
      }
      for(const el of area.querySelectorAll('[name^="tb-"]')){
        const k=el.name.slice(3)
        if(el.type==='checkbox')el.checked=s[k]
        else if(el.value!==s[k])el.value=s[k]
      }
      disallow(z+'-undo',!stacks[z].length)
      refresh[z](s)
      visible(z+'-status',msg)
    }
    function center(el){
      el.focus({preventScroll:true})
      el.scrollIntoView({block:'center',inline:'nearest'})
    }
    function operate(el,key,value){
      const zone=el.closest('[data-tb-scope]')
      if(!zone||el.closest('[hidden]')||el.disabled||el.getAttribute('aria-disabled')==='true')return
      const z=zone.dataset.tbScope,stack=stacks[z],s=states[z]
      if(key===z+'-reset'){
        states[z]=create[z]()
        stack.length=0
        display(z,'本节已重置。')
        center(zone.querySelector('input,select,button'))
        return
      }
      if(key===z+'-undo'){
        if(!stack.length)return
        states[z]=stack.pop()
        display(z,'已撤销上一步。')
        center(el)
        return
      }
      const before=copy(s)
      if(value!==undefined)changeField(z,s,key,value)
      else press(z,s,key)
      if(JSON.stringify(before)!==JSON.stringify(s))stack.push(before)
      display(z)
      if(value===undefined){
        const r=el.getBoundingClientRect()
        if(r.top<60||r.bottom>window.innerHeight-160)center(el)
      }
    }
    host.addEventListener('change',event=>{
      const el=event.target
      if(!el.name?.startsWith('tb-'))return
      const k=el.name.slice(3)
      if(el.tagName==='SELECT'&&el.selectedIndex<0){
        el.value=states[el.closest('[data-tb-scope]').dataset.tbScope][k]
        return
      }
      operate(el,k,el.type==='checkbox'?el.checked:el.value)
    })
    host.addEventListener('click',event=>{
      const el=event.target.closest('button[data-tb-act]')
      if(el)operate(el,el.dataset.tbAct)
    })
    for(const z of Object.keys(create)){
      states[z]=create[z]()
      stacks[z]=[]
      display(z)
    }
  }
  window.studyFeatures['0-4']={title:'同一句字幕，回件里该留哪几栏？',menu,render,mount}
})()
