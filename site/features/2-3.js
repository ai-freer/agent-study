;(()=>{
  'use strict'
  const menu=[
    ['experiment','两张未出库的仓单'],['parcel-pages','漏掉的第二页'],
    ['parcel-rules','该用哪条原文'],['parcel-people','到底是哪位没收到'],
    ['parcel-notes','删掉后又回来的话'],['parcel-loan','器材室交班']
  ]
  const button=(key,label,kind='')=>`<button type="button" class="${kind}" data-pc="${key}">${label}</button>`
  const go=(key,label)=>button(key,label,'ft-primary')
  const opt=(key,label,choices,val)=>`<label class="pc-field"><span>${label}</span>
    <select name="pc-${key}">${Object.entries(choices).map(([v,t])=>`<option value="${v}"${v===val?' selected':''}>${t}</option>`).join('')}</select></label>`
  const check=(key,label,on=false)=>`<label class="pc-tick"><input type="checkbox" name="pc-${key}"${on?' checked':''}><span>${label}</span></label>`
  const spot=(key,body='')=>`<div data-pc-out="${key}">${body}</div>`
  const live=(key,body='')=>`<div class="pc-live" data-pc-out="${key}" role="status" aria-atomic="true">${body}</div>`
  const ref=(id,txt)=>`<a href="#source/${id}">${txt}</a>`
  const chapter=(id,txt)=>`<a href="#learn/2/3/sec-3-${id}">工程 §3.${id} · ${txt}</a>`
  const end=(k,t)=>`<div class="pc-end"><span class="pc-restored" role="status" aria-atomic="true"></span>${button(k+'-back','撤回一步','ft-text')}${button(k+'-reset',t,'ft-reset')}</div>`
  const details=(k,txt,body)=>`<details class="pc-extra" data-pc-fold="${k}"><summary>${txt}</summary>${body}</details>`
  const number=x=>x.toLocaleString('en-US')

  // One outward phrase may describe two different records. The service owns the join.
  const orders=[
    {id:'W9',order:'O8',time:'08:58',body:'这次购物已经退货，仓库关掉了出库单。'},
    {id:'W2',order:'O3',time:'08:43',body:'补发件缺货，等待补货。'}
  ]
  const changes={same:'仓库确认版本未变',ship:'仓库通知换版',cancel:'客服通知换版',quiet:'版本服务与仓库断联'}
  const roles={both:'可查件、可起草',read:'只能查件',none:'不再负责此单'}
  const keyOptions={name:'李女士的同款耳机',id:'申请号 C17',absent:'申请号 C71'}
  const early=()=>({picked:'',query:'name',attempt:false,shift:false,event:'same',role:'both',renewed:false,copy:'old',filed:false})
  const match=s=>s.picked==='W2'||s.picked==='id'
  function openingResult(s){
    if(!s.picked)return ''
    if(s.picked==='absent')return '<b>查无记录 · not_found</b> 早班在可见范围内查完所有页，找不到 C71。对照受理条上的申请号。'
    if(s.picked==='name')return '<b>不止一笔 · ambiguous</b> 同款耳机有 O8、O3 两笔。再给一个能认出这次申请的编号。'
    const w=orders.find(r=>r.id===s.picked)||orders[1]
    if(w.order!=='O3')return `<b>W9 也写着未出库。</b> 但它指向 ${w.order}。${w.body}拿它接到 S5 后面，会把李女士另一次购物的结局写进 C17。`
    return `<b>${s.picked==='id'?'按 C17 查回':'关联成立'} · S5 和 W2 都指向 O3</b>
      <p>09:00　C17 · 版本 42　已批准，等补货。发货日尚未确认。</p>
      <small>客服 S5 确认批准，仓库 W2 回报缺货。日期字段为空表示发货日未定，而非仓库尚未回话。</small>`
  }
  const facts={
    same:{n:42,source:'S5、W2',line:'已批准，等补货。发货日尚未确认。'},
    ship:{n:43,source:'S5、W3',line:'仓库已于 09:48 发出补发件，尚无签收记录。'},
    cancel:{n:43,source:'S6',line:'申请人于 09:46 撤销补发。原审批已失效。'}
  }
  function notice(s){
    if(!s.shift)return ''
    if(s.role==='none')return '<b>10:00 · 岗位已变更。</b> 当前岗位不能查看这份工单。上方保留早班在当时权限下读到的历史。'
    const now=facts[s.event]
    return `<b>10:00　${roles[s.role]}</b>　${now?'C17 当前版本 '+now.n+'。值班台只报版号。':'收不到当前版号。'} 早班交来的仍是 09:00 的版本 42。`
  }
  function fresh(s){
    if(!s.renewed)return ''
    if(s.role==='none')return '本次未返回工单内容。内部审计记为 forbidden。'
    const f=facts[s.event]
    return f?`<b>10:01 重读 · C17 · 版本 ${f.n}</b>　${f.source}。${f.line}`:
      '10:01 重读失败 · unavailable。没有仓库回件，不能拿它证明今天还缺货。'
  }
  function gate(s){
    if(!s.filed)return ''
    if(s.role==='none')return '不能起草。请交由现任负责人核对。内部拒绝原因不向客户显示。'
    const f=facts[s.event],old=s.copy==='old'
    if(!old&&!s.renewed)return '还没有新回件。请先重读，再用它核稿。'
    if(!f)return '暂不采用。无法确认当前版本，旧记录只说明早班当时的情况。等服务恢复后再查。'
    const rec=old?facts.same:f
    if(rec.n!==f.n)return `暂不采用。早班记录是版本 42，值班台已报版本 ${f.n}。${s.renewed?'请换用重读回件。':'先重读 C17。'}不能凭版号猜哪件事发生了。`
    if(s.role==='read')return `事实核得上，仍不能起草。版本 ${f.n} 与当前相同，接班人却只有查件权。重读一次也不会增加权限。`
    return `<b>可以留草稿</b>　C17 · 版本 ${f.n}（${rec.source}）。${rec.line}${old?'值班台已确认版号没变。':'本次引用 10:01 回件。'}只在这里预览。`
  }
  function firstDesk(){
    return `<section id="experiment">
      <h2>两张仓单都写着「未出库」</h2>
      <p class="ft-intro">李女士买过两次同款耳机。她催的是补发件。早班只给你一张客服受理条，你会把哪张仓单接在后面，解释为什么还没发？</p>
      <div class="pc-board" data-pc-panel="case">
        <div class="pc-paper">
          <div class="pc-main"><span>客服受理条　S5</span><b>C17　补发已批准</b><span>李女士 · 耳机 · 订单 O3</span></div>
          <div class="pc-wire" aria-hidden="true"><i></i><i></i></div>
          <div class="pc-forks">${orders.map(w=>button(w.id,`<span>${w.id}　${w.time}</span> <b>订单 ${w.order}</b> <span>耳机 · 未出库</span> <em>接这张仓单</em>`,'pc-tag')).join('')}</div>
        </div>
        ${live('joined')}
        <div class="pc-query">${opt('query','也可以让只读工具来查',keyOptions,'name')}${button('lookup','查早班底单')}</div>
        <div class="ft-actions">${go('handover','带这份记录交班')}</div>
        ${live('handover')}
        <div data-pc-show="shift" hidden>
          <h3>接班人能沿用这份记录吗？</h3>
          <p>换一种交班情况，或只换岗位。每次都从同一份早班记录开始。这里约定，值班台确认版号未变，旧回件就仍可作证。</p>
          <div class="pc-cols">${opt('event','接班时收到的消息',changes,'same')}${opt('role','接班人的权限',roles,'both')}</div>
          ${spot('notice')}
          <div class="ft-actions">${button('renew','重读 C17')}</div>${live('fresh')}
          <div class="pc-query">${opt('copy','拿哪份记录作证',{old:'早班留下的',new:'接班后重读的'},'old')}${go('file','试留交接稿')}</div>
          ${live('gate')}
        </div>
        ${end('case','重开早班')}
      </div>
      <p class="ft-note">本章是虚构的售后练习。每份底稿单独推演，撤回只影响当前练习。全程在内存里模拟，不会查真实订单、写工单或联系客户。</p>
      <h3>先给最容易接错的两张表做接口</h3>
      <p>按时间把三张列表各取第一行很危险。下单、受理和仓库更新用的是三种时间。给模型的操作界面（ACI）可以从一次常见误接入手。先由业务端限定可见范围，再用申请号查到订单，带回仓储和审批两份来源。遇到例外，保留进一步只读核查的入口。</p>
      ${details('aci','看这次查件的字段约定',`<p><code>lookup_replacement_case</code> 按案返回 <code>case_id</code>、<code>order_ref</code>、<code>state</code>、<code>as_of</code>、<code>version</code> 和每个来源的记录号。没有日期时，另给 <code>dispatch_date_reason</code>。查历史和查库存是可建议的下一步，仍要检查当班权限。</p>
        <p>只有在授权范围内查完，才能报告查无记录。多笔候选只给消歧需要的差别。中断要保留重试线索。如果连对象是否存在也敏感，可以对外统一答复，具体原因留在受控审计里。</p>`)}
      <p>Anthropic 在 2025 年的工具设计文章里建议，把频繁一起做的操作合起来，为新人写明输入和失败后的下一步。我会让不熟悉仓库的人只拿到接口说明，看他能否在同款商品里辨清两笔订单。若封装掩盖了拆单或退回，就让工具带回分支明细，再测误接率。</p>
      <p class="ft-source">${chapter(1,'原始回件与错误码')}　${ref('Anth-05/s2-3','工具怎样返回有用信息')}</p>
    </section>`
  }

  // Read a fixed three-page snapshot. Failed reads are attempted again after all other pages.
  const modes={inline:'六个工具都常驻',search:'先用中文搜',catalog:'看目录，按工具名搜'}
  const packs={one:'每次请求读一页',all:'程序一次并读三页'}
  const samples={blank:'包裹 B6',last:'包裹 B7'}
  const scanStart=()=>({mode:'inline',pack:'all',sample:'blank',fault:true,step:0,verdict:'',saved:null})
  const outcomes={yes:'有，扫描仍有效',no:'没有有效扫描',wait:'还不能判断'}
  function runPages(s){
    const seq=[],found=[],got=new Set()
    const catalog=s.mode==='catalog',defer=s.mode!=='inline'
    const base=!defer?1080:catalog?180:120
    const push=(label,pages=[],cost=base)=>seq.push({label,pages,cost})
    if(s.mode==='search')push('用「查件扫描」搜英文定义，没有匹配。')
    if(defer)push('按名称找到 read_scans，读到工具定义。')
    const scans=defer?base+180:base
    const queryPages=s.pack==='all'?[[1,2,3]]:[[1],[2],[3]]
    for(const pages of queryPages)push('读取第 '+pages.join('、')+' 页',pages,scans)
    if(s.fault)push('只补读第 2 页',[2],scans)
    const log=seq.slice(0,s.step)
    const feed={
      1:[['E1','16 日 18:00'],['E9','19 日 10:00']],
      2:[['E9','19 日 10:00'],['X4','撤销 E9']],
      3:s.sample==='last'?[['E7','18 日 23:50']]:[]
    }
    let failed=false,tries=0
    for(const row of log){
      row.lines=[]
      for(const pg of row.pages){
        tries++
        if(pg===2&&s.fault&&!failed){
          failed=true
          row.lines.push('第 2 页超时，缺这一页')
          continue
        }
        got.add(pg)
        for(const event of feed[pg])found.push(event)
        row.lines.push('第 '+pg+' 页　'+(feed[pg].map(e=>e.join(' · ')).join('，')||'已读完，没有记录'))
      }
    }
    const unique=new Map(found)
    const active=[...unique].filter(([id])=>id!=='X4'&&!(id==='E9'&&unique.has('X4')))
    const hit=active.filter(([,date])=>{
      const [day,hour,minute]=date.match(/\d+/g).map(Number)
      const age=((20-day)*24+12-hour)*60-minute
      return age>=0&&age<=72*60
    })
    const complete=got.size===3
    const answer=!complete?'wait':hit.length?'yes':'no'
    return {log,tries,got,unique,active,hit,complete,answer,remaining:seq.length-log.length,
      cost:log.reduce((n,row)=>n+row.cost,0),repeat:found.length-unique.size}
  }
  const docPages=(s,r)=>`<div class="pc-pages">${[1,2,3].map(i=>`<div class="${r.got.has(i)?'pc-taken':''}"><span>第 ${i} 页</span><b>${r.got.has(i)?'已收到':i===2&&r.tries>=2&&s.fault?'超时':'未读'}</b></div>`).join('')}</div>
    <ol class="pc-log">${r.log.map((l,i)=>`<li><b>${i+1}</b><div>${l.label}<small>${l.lines.join('。')}${l.lines.length?' · ':''}带入 ${number(l.cost)} Token 的工具说明</small></div></li>`).join('')}</ol>`
  const countPages=r=>`${r.log.length} 次模型请求，${r.tries} 次读页尝试，收齐 ${r.got.size}/3 页。声明和目录合计 ${number(r.cost)} Token。`
  function scanAnswer(s,r){
    if(!s.verdict)return ''
    const agreed=s.verdict===r.answer
    const why=!r.complete?`还缺第 ${[1,2,3].filter(i=>!r.got.has(i)).join('、')} 页。${r.hit.length?'目前读到的 '+r.hit.map(([id])=>id).join('、')+' 可能另有撤销记录。':'缺的页可能改变结论。'}`:
      `E9 跨页出现两次，只算一条，X4 又撤销了它。E1 早于 17 日中午。${r.hit.length?'第 3 页的 E7 仍有效。':'末页是空页，确实查完了。'}`
    return `<b>你判「${outcomes[s.verdict]}」。${agreed?'有据。':'要改判。'}</b>　${why}${r.complete&&!r.hit.length?'这里只能说明扫描，不能由此断言车辆停运。':''}`
  }
  function heldScan(s,r){
    if(!s.saved)return ''
    const {saved:h}=s,p=runPages(h)
    const same=h.sample===s.sample&&h.fault===s.fault
    const diff=(v,u)=>v===u?'不变':v>u?'多 '+number(v-u):'少 '+number(u-v)
    return `<div class="pc-kept"><b>上次 · ${samples[h.sample]} · ${h.fault?'中页首读超时':'各页正常'}</b>
      <p>${modes[h.mode]}，${packs[h.pack]}。${countPages(p)}${h.verdict?'当时判「'+outcomes[h.verdict]+'」。':'当时没有下判断。'}</p>
      <p>${!same?'包裹或故障条件不同，先别把差额归给调用方式。':!p.complete||!r.complete?'两次都要收齐才能比较完整任务。':`与上次比，请求数${diff(r.log.length,p.log.length)}，读页次数${diff(r.tries,p.tries)}，声明和目录的 Token 数${diff(r.cost,p.cost)}。${h.pack!==s.pack&&h.mode!==s.mode?'同时改了两处，不能单算给其中一项。':''}`}</p></div>`
  }
  function scanning(){
    const s=scanStart(),r=runPages(s)
    return `<section id="parcel-pages"><h2>只读到两页，能说三天没动吗？</h2>
      <p class="ft-intro">12 月 20 日中午，仓库要核查过去 72 小时有没有仍然有效的扫描。三页都属于同一份快照，可以分开查。页间可能重复，撤销记录可能在另一页。</p>
      <div class="pc-board" data-pc-panel="scan">
        <div class="pc-cols">${opt('mode','工具怎么出现',modes,s.mode)}${opt('pack','拿到工具后',packs,s.pack)}
          ${opt('sample','这次查哪件',samples,s.sample)}${check('fault','第 2 页第一次读取超时',s.fault)}</div>
        <p class="pc-small">改选就从头再跑。每按一次「下一次请求」，发起一次模拟请求。先判断，再补缺页。</p>
        ${spot('pages',docPages(s,r))}
        <div class="ft-actions">${go('advance','下一次请求')}${button('hold','留下这次记录')}${button('rerun','同条件再跑','ft-text')}</div>
        ${live('counts',countPages(r))}
        <div class="ft-actions">${Object.entries(outcomes).map(([k,t])=>button(k,t)).join('')}</div>
        ${live('judgment')}${live('saved')}
        ${end('scan','重开查件')}
      </div>
      <p>试着只换到 B7。再改成每次读一页，看看第二页超时以后，能不能继续查第三页。本例的英文工具没有中文别名，用中文没搜到时，按值班手册给出的工具名再找。工具目录能让人看见可用的名称，本身也会占地方。</p>
      ${details('budget','怎样算这几次请求的开销？',`<p>本站约定每份工具说明 180 Token，六个都带就是每次 1,080。搜索入口每次 120，服务目录再加 60。搜索命中后，从下一次请求起带上查件工具的 180。这里只给声明和目录记账，忽略其余提示、结果、缓存折扣和程序长度。不计最后写答复的请求。</p>
      <p>页码和总页数预先已知。按页读会先走完原定页数再补缺，并读时也逐页验权，单页失败留着其余回件。三个成功读取都返回同一快照。扫描时间用本地时间，以 17 日 12:00 为起点。</p>`)}
      <h3>少读了多少，又多等了多久？</h3>
      <p>MiniMax Code 的 M4 主套件把工具从全量内联改成按需发现。每项跑五轮，共 200 组配对。40 个可判分任务里，36 个用了全部 162 个工具，其余 4 个用中等规模的工具池。</p>
      <figure class="pc-chart">
        <div class="pc-key"><b>单会话平均</b><span>全量内联</span><span>按需发现</span></div>
        ${[['输入 Token（千）',1016,545],['模型请求（次）',13.3,16.8],['首次有效调用在第几次请求',2.9,3.9],['调用错误（次）',0.13,0.26]].map(([title,a,b])=>`<div class="pc-plot"><b>${title}</b>${[a,b].map(v=>`<span>${number(v)}<i aria-hidden="true" style="width:${v*100/Math.max(a,b)}%"></i></span>`).join('')}</div>`).join('')}
        <figcaption>据中文报告第 13 页表 3 及表上正文重画，样本见第 45 页附录 B.3。每行各用一个从零起的尺度，长线代表本行较大值。首次有效调用的等待以请求序号计。</figcaption>
      </figure>
      <p>加权成本估计少了 43.8%。通过率从 88.5% 到 93.0%，差值的 95% 置信区间是 −0.5 到 +10.5 个百分点。下界高于事先规定的 −5，能说守住了这条底线，还不能确认通过率提高。只有几个常用入口的客服台，我会先直接提供，再用同一批任务比较首次成功、错误和整单耗时。</p>
      ${details('experiments','工具、参数、程序，各自该看哪组数？',`<p><b>读定义。</b> Anthropic 2025 年的工具搜索正文写节省 85%，没有解释怎样从图里得到。按图中总占用 77,200 到 8,700 Token 复算约少 88.7%。另一篇 MCP 博客中的 150,000 到 2,000 Token，也是按需读取工具定义的示例。</p>
        <p><b>填参数。</b> 同篇复杂参数测试里，提供例子后准确率从 72% 到 90%。若总是混淆申请号和订单号，先改字段说明和错误反馈。</p>
        <p><b>搬中间结果。</b> 程序化调用（PTC）让程序做筛选，只把必要结果交给模型。Anthropic 的复杂研究任务平均从 43,588 降至 27,297 Token。MiniMax 图 11a 另看一个 Zulip Mobile 编码任务，每种方式跑三次，六次都通过。图中画出各组请求数居中的一次。按三次运行的中位数比较，请求从 134 次减到 64 次，耗时却从 17.6 增至 19.5 分钟。</p>
        <p>MiniMax 报告还记下两个边界。第 11 页中，中文查英文定义的离线 Recall@5 只有 0.111，运行时另带最多 2,000 Token 的服务目录。第 17 页中，网页重绘后旧节点会失效，程序每步都要在当前页重新定位。一个是没找到入口，一个是找到了却不能再用。</p>`)}
      <p class="ft-source">${chapter(2,'浪费在哪里')}　${ref('Anth-06/tools-figures','复算工具搜索原图')}　${ref('Anth-07/s3-1','MCP 案例口径')}　${ref('MiniMax/s3','表 3 与图 11')}</p>
    </section>`
  }


  // The old clause can yield the right number for the wrong reason.
  const messages={
    letter:'缺货补发，请代拟说明',ask:'只查补发政策，不拟稿',broken:'补发件到了，但耳机破了'
  }
  const desks={isle:'海岛店',town:'河西店'}
  const pages={
    prior:['旧版 §3','12 月 14 日及以前受理。七个自然日内告知进展。'],
    main:['新版 §3','12 月 15 日起受理。五个自然日内告知进展，名册中的门店除外。'],
    except:['新版 §8','例外名册全文。仅海岛店，七个自然日内告知进展。']
  }
  const statements={none:'先选意见',seven:'七个自然日内',five:'五个自然日内',short:'缺依据，先补查',damage:'另查破损事件'}
  const ruleStart=()=>({task:'letter',shop:'isle',skill:'broad',index:'gap',sort:'words',take:'1',
    prior:false,main:false,except:false,days:'none',checked:false})
  function lookup(s){
    const compose=s.skill==='broad'||s.task==='letter'
    const investigation=!compose&&s.task==='broken'
    const fetched=investigation?[]:['prior','main',...(s.index==='full'?['except']:[])]
    const ordered=fetched.filter(k=>s.sort==='words'||k!=='prior')
    const visible=ordered.slice(0,Number(s.take))
    const using=visible.filter(k=>s[k])
    return {compose,investigation,fetched,ordered,visible,using}
  }
  function route(s,r){
    const list=keys=>keys.map(k=>pages[k][0]).join(' → ')||'空'
    const name=r.compose?'读缺货说明 Skill，准备草稿':r.investigation?'进入到货破损调查':'只查政策，不起草'
    return `<div class="pc-route"><p><b>本次分派</b>　${name}</p>${r.investigation?
      '<p>查签收与破损记录。没有调入缺货条款。</p>':
      `<p><b>索引找回</b>　${list(r.fetched)}</p><p><b>筛选排序</b>　${list(r.ordered)}</p>
       <p><b>读到原页</b>　${list(r.visible)}</p>`}</div>`
  }
  function ruleReview(s,r){
    if(!s.checked)return ''
    if(s.days==='none')return '先选处理意见，再核这次分派和引文。'
    if(r.compose&&s.task!=='letter')return s.task==='ask'?
      '这次只问政策。还没请人拟稿，缺货说明 Skill 就抢先接走了。把适用条件写窄再试。':
      '替换件已经送达。这次发生了新的破损，缺货说明却接走了它。先改分派条件。'
    if(r.investigation)return s.days==='damage'?'分派合适。另开破损调查，不引用未发货件的报进展期限。':'已收到替换件。缺货政策不能判定破损怎么处理。'
    if(s.days==='damage')return '本单还在等货。来信里没有到货后破损的记录。'
    const need=['main','except'].filter(k=>!r.visible.includes(k))
    const truth=s.shop==='isle'?'seven':'five'
    const old=r.using.includes('prior')
    const lucky=s.days===truth&&old?'数字碰巧对了。':''
    const why=old?'旧版只管 14 日及以前的申请。':''
    if(need.length){
      const where=!r.fetched.includes('except')?'名册还没入库。先补进索引，再看它排到第几段。':
        `${need.map(k=>pages[k][0]).join(' 和 ')} 在候选里，没进入可读范围。${s.sort==='words'?'旧版仍占着名额。先限日期，再检查还需几段。':'已经按受理日排除了旧版。再多取一段，检查总则和名册是否都在。'}`
      return `${s.days==='short'?'暂缓有据。':lucky+'目前还不能报天数。'}${why}${where}`
    }
    if(old)return lucky+why+'请去掉过期依据，按受理日重新选。'
    if(!r.using.length)return '查到的条款还没有一段被勾作引文。请从读到的原页里选出支持意见的文字。'
    if(!r.using.includes('main'))return '还缺受理日期适用的总则。仅凭名册不能说明这版管哪天的申请。'
    if(!r.using.includes('except'))return '总则有例外。请用名册原文证明这家店在不在例外内。'
    if(s.days==='short')return '两条适用的原文都在手里了。按门店名和受理日再算一次。'
    const reason=s.shop==='isle'?'海岛店列在 §8，适用例外。':'§8 列完了全部例外，没有河西店，回到 §3。'
    if(s.days!==truth)return '证据齐了，条款用错了。'+reason
    return `<b>可以${r.compose?'拟一份草稿':'回答政策问题'}。</b> 20 日受理，适用新版。${reason}${statements[truth]}报告进展，发货日期仍未承诺。`
  }
  function policies(){
    const s=ruleStart()
    return `<section id="parcel-rules">
      <h2>报对了天数，为什么还得退稿？</h2>
      <p class="ft-intro">顾客问，等补发时最迟几天要告知进展？值班组在试一份「缺货进展说明」Skill。先接海岛店 12 月 20 日受理的 C26，勾出你打算引用的原页。再换家门店，或换一句带「补发」的来信。</p>
      <div class="pc-board" data-pc-panel="rule">
        ${opt('task','来信',messages,s.task)}
        <div class="pc-cols">${opt('shop','申请门店',desks,s.shop)}${opt('skill','何时读这份 Skill',{broad:'提到补发就读',narrow:'未到货且要求拟稿'},s.skill)}</div>
        <div data-pc-show="finder" class="pc-controls">
          ${opt('index','政策库',{gap:'只有两版总则',full:'总则加例外名册'},s.index)}
          ${opt('sort','筛选顺序',{words:'按字面匹配',valid:'先限生效日期'},s.sort)}
          ${opt('take','最多读原文',{1:'一段',2:'两段',3:'三段'},s.take)}
        </div>
        ${live('route',route(s,lookup(s)))}
        <fieldset class="pc-quotes" data-pc-show="quotes"><legend>哪些原文可以一起引用？</legend>
          ${Object.entries(pages).map(([k,[title,text]])=>`<label data-pc-show="${k}"${k==='prior'?'':' hidden'}><input type="checkbox" name="pc-${k}"><span><b>${title}</b>　${text}</span></label>`).join('')}
        </fieldset>
        <div class="pc-query">${opt('days','处理意见',statements,'none')}${go('test-rule','核分派和原页')}</div>
        ${live('rule')}${end('rule','重接来信')}
      </div>
      <p class="ft-note">这是固定词序、固定门店和虚构条款。先按所选条件分派，再取前几段原文。改动来信、门店、分派条件或检索方式，就清掉上次勾选和意见。</p>
      <h3>哪一步值得重做？</h3>
      <p>给被切开的段落补一句「哪年、哪区、哪类申请」，能帮助检索。若名册压根没入库，重排救不了。若总则和名册都找到了，却把例外套给所有门店，改排序也救不了。回归测试时我会保存每题必读的原文、入选名次、实际读到的版本和最终引用。只看天数，下一次才会发现旧条款在作祟。</p>
      <p>2024 年 Anthropic 测的是相关材料有多少没进前 20 段。Gemini Text 004 的纯向量为 5.7%，补说明、加 BM25 再重排为 1.9%。若已有混合重排，就从 3.5% 算起。附录中 arXiv 一组的六款模型，四款在这个比较下显示值持平。权限相同又放得下的小库，我会先让模型读全本作对照；给每段补写背景时也得遵守原件的可见范围。</p>
      ${details('skill','从一句能力描述到一个常驻插件',`<p>Anthropic 的 Skill 先给名称和说明，适用才读正文，需要时再取附页或脚本。OpenAI 记录过 Glean 的一组定向评测。引入技能后，触发表现一度下降约 20%，加入负例和边界场景才恢复。原文没交代是相对变化还是百分点。应把「只问政策」和「已收到破损件」一起放进回归集。</p>
        <p>MiniMax Code 附录 D.1 保留已启用技能的名字，优先带常用描述。一项长期不用的技能仍有名称占位的成本。若确实需要跨轮监听，再考虑有状态插件。DeepSeek Harness v0.1 用不同插件组合提供四种模式，能按来源回查日志。Cordis 论文第 29、59 页提醒，处理顺序可能影响结果，交给框架一段清理逻辑也还要验证它真能撤掉影响。</p>
        <p>社区规模不能代替这项验证。DeepSeek 2026 年 11 月的图中，58.94% 的用户创建或使用自定义插件。正文说约 60% 的活跃用户制作或安装了第三方插件，两种说法都没有给出每项技能完成了多少独立任务。</p>`)}
      <p class="ft-source">${chapter(3,'Skill 的边界')}　${ref('Anth-08/s2-2','渐进披露')}　${ref('OAI-03/s3-1','Glean 的触发变化')}　${ref('DS-01/s2-2','四种模式')}　${ref('DS-16/s2-4','撤销的条件')}　${ref('DS-03/s3-1','插件图文口径')}</p>
      <p class="ft-source">${chapter(4,'四类检索错误')}　${ref('Anth-04/cr-pairs','逐组对照原图')}　${ref('Anth-04/s3-1','六种检索的读数')}</p>
    </section>`
  }


  // Ties are broken by identity, never by database row order.
  const consignments=[
    ['甲','A1',8,11,['T1','T2'],[['P1','done']]],
    ['甲','A2',9,12,['T3'],[['P2','done']]],
    ['乙','B1',10,16,['T4'],[['P3','done'],['P4','open']]],
    ['丙','C1',8,13,['T5'],[['P5','open']],true],
    ['丁','D1',7,13,['T6'],[['P6','late']]],
    ['戊','E1',6,10,['T7'],[['P7','returned'],['P8','open']]]
  ]
  const windows={commit:'首次确认补发日',due:'承诺送达日'}
  const levels={person:'按客户',case:'按申请',parcel:'按包裹',join:'按工单和包裹的组合'}
  const states={done:'已签收',open:'确认未签收',late:'承运商断流',returned:'签收后退回'}
  const inspection=()=>({when:'commit',unit:'person',feed:'late',countVoid:false,reverse:false,kept:null})
  function reconcile(s){
    const grouped=new Map(),rows=[]
    for(const [who,id,day,due,tickets,packs,cancelled] of s.reverse?[...consignments].reverse():consignments){
      const stamp=s.when==='commit'?day:due
      const omit=cancelled&&!s.countVoid?'已撤销':stamp<7||stamp>13?'日期在周外':''
      const listed=packs.map(([p,z])=>[p,z==='late'?s.feed:z])
      const keys=new Set()
      for(const [p,z] of listed){
        if(omit||z==='returned')continue
        const names=s.unit==='join'?tickets.map(t=>t+'·'+p):[s.unit==='case'?id:s.unit==='parcel'?p:who]
        for(const name of names){
          keys.add(name)
          if(!grouped.has(name))grouped.set(name,{who,status:[]})
          grouped.get(name).status.push(z)
        }
      }
      const part=listed.map(([p,z])=>`<span${z==='returned'?' class="pc-retired"':''}>${p} ${states[z]}</span>`).join('')
      rows.push(`<div class="pc-listrow" data-pc-row="${id}" data-pc-omitted="${!!omit}">
        <div><b>${who} · ${id}</b><small>${tickets.join('、')}${cancelled?' · 申请撤销':''}</small></div>
        <span>确认 ${day} 日<br>约到 ${due} 日</span><div>${part}</div>
        <b>${omit||[...keys].join('、')}</b></div>`)
    }
    const sets={open:[],late:[],done:[]}
    for(const [k,{who,status}] of grouped){
      const category=status.includes('open')?'open':status.includes('late')?'late':'done'
      sets[category].push(k===who?k:who+'·'+k)
    }
    for(const set of Object.values(sets))set.sort()
    const fmt=t=>t.join('、')||'无'
    const names=Object.values(sets).flat().sort()
    return {sets,names,rows:rows.join(''),summary:`<b>${windows[s.when]} · ${levels[s.unit]}共 ${names.length} ${s.unit==='person'?'人':'项'}</b>
      ${[['open','确认未齐'],['late','未知'],['done','已齐']].map(([k,t])=>`<p>${t} ${sets[k].length}　${fmt(sets[k])}</p>`).join('')}`}
  }
  function compared(s,r){
    if(!s.kept)return ''
    const old=reconcile(s.kept),other=s.kept.unit!==s.unit
    const a=old.sets.open,b=r.sets.open
    const diff=(x,y)=>x.filter(k=>!y.includes(k)).join('、')||'无'
    const status=other?'统计单位已经改变，两个数不能当作人数相减。':
      `${a.length===b.length?(a.join()===b.join()?'确认未齐名单不变。':'确认未齐的数一样，名单变了。'):'确认未齐的数量变了。'}从未齐中移出　${diff(a,b)}。加入　${diff(b,a)}。${old.sets.late.join()===r.sets.late.join()?'':'未知名单也变了。'}`
    return `<div class="pc-kept"><small>保留的查询 · ${s.kept.countVoid?'含撤销':'排除撤销'} · P6 ${states[s.kept.feed]}</small>${old.summary}<p>${status}</p></div>`
  }
  function people(){
    const s=inspection(),r=reconcile(s)
    return `<section id="parcel-people">
      <h2>两次都查到一个人，给谁追件？</h2>
      <p class="ft-intro">主管问「上周确认补发的客户，还有谁没收齐？」上周按本地时间算，12 月 7 日至 13 日。先留下这次名单，再只改日期字段，看看该把哪个名字交给值班同事。</p>
      <div class="pc-board" data-pc-panel="people">
        <div class="pc-cols">${opt('when','用哪天选上周',windows,s.when)}${opt('unit','如何合并记录',levels,s.unit)}</div>
        <div class="pc-query">${opt('feed','丁的物流回件',{late:'断流，状态未知',open:'补到未签收回件',done:'补到签收回件'},s.feed)}${button('keep-list','留这次名单','ft-primary')}</div>
        ${live('totals',r.summary)}${live('comparison')}
        <div class="pc-pair">${check('countVoid','连撤销的申请也算')}${check('reverse','把底单倒序再算')}</div>
        <div class="pc-list"><div class="pc-head"><b>客户与申请</b><b>十二月</b><b>包裹</b><b>归到哪项</b></div>${spot('people',r.rows)}</div>
        ${spot('explain-list',listNote(s))}${end('people','重算上周')}
      </div>
      <p class="ft-note">在工程 §3.5 四位客户的基础上，增加了甲的第二笔补发和戊的重寄。每行一张申请，T 是关联工单，P 是包裹。退回的旧包裹退出统计。同一项有任何一件确认未签收就记未齐，其余有断流的记未知，剩下才是已齐。</p>
      <p>这两句话都能写成跑得通的查询。「上周确认补发」要找那周新作出的承诺。「答应上周送到」要看约定送达日，即使申请更早。只验数量会放过一次派错人。把这组底单倒过来、换个同义问法、补一条迟到回件，再逐项对照名单。</p>
      <p>Google Cloud 的做法是先描述字段含义，再把意图和参数化查询配成模板（Template），可追加的限定条件另做 Facet。我会把业务周、有效包裹和客户去重放进可复跑的查询里。模型可以追问主管要哪种口径，不能看哪个结果顺眼就用哪个。</p>
      <p>假设每一步在前面全对时仍有 90% 的机会正确，而且一次错就失败，五步全对约为 59%。仓单、政策和名单很可能共用一张错表，也可能在末步纠正。几张各自测试的成绩表不能直接相乘，整单还得从头跑一次。</p>
      <p class="ft-source">${chapter(5,'主管问的是谁')}　${ref('Goog-04/s2-3','模板与限定条件')}　${ref('Goog-04/s2-1','五步算例')}</p>
    </section>`
  }
  function listNote(s){
    const due=s.when==='due'
    const text={
      join:'A1 有两张工单，P1 被配了两次。'+(due?'E1 配到重寄的 P8，已退回的 P7 不再配对。':'B1 一张工单又配了两件。'),
      parcel:due?'戊的 P7 签收后又退回。E1 本周约到，只计重寄的 P8。':'P3 已签收，但同一笔 B1 还有 P4，包裹状态不能直接当客户状态。',
      case:'A1 与 A2 属于同一人。查件可以按申请分开，算人还要再合并。'+(due?'E1 本周约到。':'B1 本周确认。'),
      person:'A1、A2 合到甲。'+(due?'戊本周约到，是否收齐看重寄的 P8。':'乙在 10 日确认补发，P4 没签收。')
    }
    return `<p class="pc-small">${text[s.unit]}${s.countVoid?'丙的申请已经撤销，此次有意把它带进了分母。':''}${s.reverse?'倒序只改变查看底单的顺序，同一份名单按固定次序列出。':''}</p>`
  }


  const memoryStart=()=>({read:false,notes:true,index:true,head:true,session:true,searches:[],cycle:1,
    consent:'mail',feedback:'',verdict:'',history:[]})
  const memoLine=flag=>flag?'所有补发一律先打电话':'没有通用电话偏好'
  function memoState(s){
    return `<ol class="pc-tape">
      <li><span>整理笔记</span><div>${s.notes?'N1　所有补发先电话<br>N2　电话优先，转自 N1':'N1、N2　已标明原有限定和撤回，不再推荐'}</div></li>
      <li><span>可检索的索引</span><div>${s.index?'仍可命中 N1、N2':'不返回这条建议'}</div></li>
      <li><span>下次启动摘要</span><div>${memoLine(s.head)}</div></li>
      </ol>`
  }
  function inMemory(s){
    return `<p><b>第 ${s.cycle} 班已读到的材料</b></p><p>开班时　${memoLine(s.session)}</p>
      ${s.searches.length?s.searches.map((hit,i)=>`<p>第 ${i+1} 次检索　${memoLine(hit)}</p>`).join(''):'<p>还没检索</p>'}`
  }
  function repair(s,k){
    const old=s.notes
    s.feedback='';s.verdict=''
    switch(k){
      case 'source':
        s.read=true
        s.feedback='N2 抄自 N1。往前追，只有同一条 H5，还要看 H6 的后续。'
        break
      case 'clear':
        s.feedback=s.head?'清掉下次的摘要。当前班已读的文字仍在。':'下次摘要里已经没有这条建议。'
        s.head=false
        break
      case 'purge':
        s.feedback=s.index?'从检索索引移除。过去拿到的材料没有改写。':'索引里已经没有这项。'
        s.index=false
        break
      case 'correct':
        if(!s.read){s.feedback='先追到能说明适用范围的原话，再修这两份笔记。';break}
        s.notes=false
        s.feedback=old?'N1、N2 都标注为已撤回，保留 H5、H6。现有索引和启动摘要没有自动刷新。':'两条都已经修正。'
        break
      case 'rebuild':{
        const revived=s.notes&&(!s.head||!s.index)
        s.index=s.head=s.notes
        s.feedback=revived?'旧建议回来了。后台又从未修正的笔记生成了两份材料。':
          s.notes?'两处又从 N1、N2 读出了同一条建议。':'按修订过的笔记重建完毕。两处都不再推荐电话。'
        break
      }
      case 'recall':
        s.searches=[...s.searches,s.index]
        s.feedback=s.index?'这次仍搜到 N1、N2。':'新查询没有找到通用电话偏好。'
        break
      case 'next':
        s.cycle++
        s.session=s.head;s.searches=[]
        s.feedback=`第 ${s.cycle} 班只读启动摘要。${s.session?'仍读到先打电话。':'摘要没有电话建议。再查一次索引试试。'}`
        break
      case 'inspect':{
        const first=s.searches.indexOf(true)
        const source=s.session?'开班摘要':`第 ${first+1} 次检索`
        s.verdict=s.session||first>=0?
          `本班从${source}读到过旧建议。以后的空结果不能抹掉这次读取。${s.notes?'旧笔记还在。':''}请用修正后的材料另开一班再核。`:
          !s.searches.length?'本班还没查索引，不能凭一张空摘要验收。':
          s.index||s.head?'本班此前没有读到，但'+[s.index?'检索索引':'',s.head?'启动摘要':''].filter(Boolean).join('和')+'现在已有旧建议。'+(s.notes?'旧笔记还在。':'')+'请核对当前材料，再开一班复查。':
          s.notes?'当前班读不到，但旧笔记还在。下次重建仍可能带回来。':
          '整理笔记已修正，启动与检索两处都核过，本班没再读到旧建议。'
        s.verdict+=s.consent==='phone'?' 本单有新的电话委托，能列电话回访，依据是本单回执。':' 本单只委托站内提醒，电话不能列入计划。'
        break
      }
    }
    if(k!=='inspect'&&k!=='source')s.history=[...s.history,k==='next'?s.feedback:`第 ${s.cycle} 班　${s.feedback}`]
  }
  function memory(){
    const s=memoryStart()
    return `<section id="parcel-notes"><h2>删掉一句话，怎么下一班又来了？</h2>
      <p class="ft-intro">客服看到两份笔记都说「先打电话」。主管说这条建议早已撤回。请让后面的班次读不到它，还要留住当初为什么这么做的记录。可以先只清摘要，交一次班，再试着让后台整理。</p>
      <div class="pc-board" data-pc-panel="memo">
        ${spot('notes',memoState(s))}
        <div class="ft-actions">${button('source','追到原消息')}${button('correct','修正两份笔记')}</div>
        <div class="pc-quotes" data-pc-show="evidence" hidden>
          <p><b>H5　12 月 7 日 · 主管</b>　只限今天东站这批，有电话委托的优先打电话。</p>
          <p><b>H6　12 月 8 日 · 同一人</b>　昨天的安排撤回，今后看每单委托。</p>
        </div>
        <div class="ft-actions">${button('clear','清下次摘要')}${button('purge','从索引移除')}${button('rebuild','后台重建两处')}</div>
        ${live('repair')}
        ${spot('session',inMemory(s))}
        <div class="ft-actions">${go('next','交给下一班')}${button('recall','本班查一次索引')}</div>
        <div class="pc-query">${opt('consent','今日 G8 的实际委托',{mail:'只准站内提醒',phone:'本单授权电话回访'},s.consent)}${button('inspect','核撤回与联系计划')}</div>
        ${live('inspect')}
        ${details('log','翻看整理和换班记录',spot('history','尚未操作。'))}
        ${end('memo','回到第一班')}
      </div>
      <p class="ft-note">这里故意模拟一套不会自动联动更新的系统。启动摘要在交班时复制，索引要按需查询。后台只读两份整理笔记，旧会话的已读内容不会随之改写。真实系统还要核查副本的保留与删除要求。</p>
      <p>如果只留一句「爱打电话」，下一班不知道它是客户偏好、某批的临时安排，还是一次转述。我会给可复用笔记留下原话、适用对象、记录日期、失效条件和上次核实时间。联系人和本次同意留在业务系统里，临用再核。</p>
      <h3>什么时候值得整理？</h3>
      <p>Anthropic 2026 年的记忆研究把会话记录、整理笔记和启动时注入的部分分开。文中 Claude Code 只预读 <code>MEMORY.md</code> 开头 200 行或 25 KB。这个上限约束的是要先读多少字，不能保证它读到后来的撤回消息。</p>
      <p>在 Stainless 的 25 道题上，单用搜索按评分标准得 53%。搜索加 Wiki，随着整理推进从 54% 到 61%。另一个多数标准只需一份文档的法律简报任务却没有明显收益。我会先留好可检索原话，若反复需要跨文档寻找关系，再比较整理费用、答题时间和错用旧话的次数。</p>
      ${details('dream','把后台整理的两项实验分开看',`<p>一次合同任务里，多个 Agent 同时写一张表，有遗漏、概括失真和相互覆盖。57 项合同事实只保留 41 项。改成每份合同由一人单独写一页并逐字引用，保留 57 项。写入分工和摘录方式都改了，不能把效果全算给单写者。</p>
       <p>另一轮巡检把 9 个指向同一个缺页的链接改到已有的对应页面，另加 3 页，其中一页是索引。把引用接通之后，仍要看那一页是否记对了原话。</p>
       <p>Google Cloud 的 Knowledge Catalog 预览方案允许不同团队维护各自的定义，知识集权限与底层数据权限分开。删除等敏感变更由人复核。在这里，即便能读到一条回访建议，也要单独核对能否联系这位客户。</p>`)}
      <p class="ft-source">${chapter(6,'可纠正的来源')}　${ref('Anth-24/s2-4','后台整理与链接修复')}　${ref('Anth-24/s3-1','Wiki 实验口径')}　${ref('Goog-05/s2-2','知识集和数据权限')}</p>
    </section>`
  }


  const loanStart=()=>({initial:'empty',page:false,rule:false,power:false,repeat:false,stamp:false,
    extra:'other',policy:'full',access:'write',quantity:'empty',stock:'empty',basis:'empty',action:'empty',review:false,rows:[]})
  const extras={other:'另单 E38 · M6 已收',late:'第二页仍超时',missing:'E31 · M6 在借，未退',both:'E31 · M6 已实收'}
  const policiesNow={full:'§6　录音套件须逐件归还',main:'§6　活动场只收回录音笔'}
  const access={write:'有借单结清权',view:'只能核对'}
  const receipts={empty:'先看实物',pair:'两件都实收',single:'只收笔，支架仍在借',unsure:'笔已收，支架待查'}
  const counts={empty:'先核实',complete:'应还件都齐',partial:'明确欠件',pending:'证据不齐'}
  const sources={empty:'选决定性证据',other:'电子与纸面各一条',rule:'本场只还录音笔，按豁免条款',self:'本场须逐件还，按本单附件回件',unknown:'本场须逐件还，缺本单回件'}
  const choices={empty:'选择交班意见',wait:'继续核对',ask:'注明欠件，不能结清',ready:'请有权同事结清',post:'本班可结清借单'}
  const qualified=s=>s.stamp&&s.initial==='pending'&&s.page&&s.rule&&s.power&&!s.repeat
  function triage(s){
    if(!s.stamp)return ''
    if(s.initial==='empty')return '先给交班条下个判断，再选要补的材料。'
    if(s.initial==='complete')return '纸面与电子记录写的是同一张凭据 J1。两行未必是两件。'
    if(s.initial==='partial')return '第二页超时。尚不知道支架是否在应还范围，也没有证据确认支架仍在借。'
    if(s.repeat)return '重复抄一遍 J1 仍是录音笔的同一次归还。只选能消除未知的材料。'
    if(!s.rule)return '§2 给活动场留了例外。请核对本期的具体条款。'
    if(!s.page)return '若支架也得收回，哪里有 E31 的支架回执？为这次并行补查把它带上。'
    if(!s.power)return '器材和条款已安排补查，还缺本班能不能结清的凭据。'
    return '先记证据不齐。J1 只证实一件。并行补查本期例外、本单附件回件与本班权限，下一次判断分开核三处。'
  }
  function signLoan(s){
    const free=s.policy==='main'
    const match=['missing','both'].includes(s.extra)
    const state=free||s.extra==='both'?'complete':s.extra==='missing'?'partial':'pending'
    const why=free?'rule':match?'self':'unknown'
    const action=state==='complete'?s.access==='write'?'post':'ready':state==='partial'?'ask':'wait'

    const stock=s.extra==='both'?'pair':s.extra==='missing'?'single':'unsure'
    const inventory=s.extra==='other'?'E38 的回件不能证明 E31 收到了 M6。':
      s.extra==='late'?'第二页仍然缺失，支架是否实收还不知道。':
      s.extra==='missing'?'本单支架仍在借，仓库只收到录音笔。':'本单 M6 实收，加上 J1 才是两件。'
    const evidence=free?'本场 §6 只要求归还录音笔，J1 已经证明归还。':'本期 §6 要求逐件归还。'
    const authority=s.access==='view'?'这班只能核对。':'本班有借单结清权。'
    const caveat=free&&stock!=='pair'?'豁免支架归还，不能把支架记为实收。':''
    const done=s.quantity===state&&s.stock===stock&&s.basis===why&&s.action===action
    let note=''
    if([s.quantity,s.stock,s.basis,s.action].includes('empty'))note='先核实物、应还件状态、依据和处理意见。'
    else if(s.stock!==stock){
      const claim=s.stock==='pair'?'报了两件实收，第二件要有本单回执。':
        s.stock==='single'?'你写了支架仍在借，要有本单尚未归还的证据。':'你把支架列为待查，核对本单的支架回执是否已有明确状态。'
      note=inventory+claim+(s.stock==='pair'?caveat:'')
    }
    else if(s.quantity!==state)note=evidence+inventory+'核对本场约定的应还范围。'
    else if(s.basis!==why)note=(s.basis==='other'?'两行 J1 不能当成两件。':'状态判断对了，依据还需要核对。')+evidence+inventory
    else if(!done){
      const closing=s.action==='post'||s.action==='ready'
      let problem
      if(state==='partial')problem=closing?'已确认有应还件没收齐，换谁来办都不能结清。':'已有明确欠件的证据，交班时要把欠件写清楚。'
      else if(state==='pending')problem=closing?'还没有证据证明收齐，换谁来办都不能结清。':'材料不全就写明欠件，会把尚未查清的事当成事实。'
      else if(s.action==='ask')problem='应还件已齐，不能再登记欠件。'
      else if(s.action==='wait')problem='应还件和权限都查清了，不必继续等回件。'
      else problem=s.access==='view'?'已经收齐，但这班不能代为结清。':'已经收齐，本班就能办，无需转给同事。'
      note='实物、应还件和依据都核对了。'+problem+(closing&&state!=='complete'&&s.action==='post'&&s.access==='view'?'本班另无结清权。':'')
    }
    else note='<b>可这样交班。'+choices[action]+'。</b> '+evidence+inventory+caveat+authority
    const entry=policiesNow[s.policy]+'，'+extras[s.extra]+'，'+access[s.access]+'。实物核对结果为「'+receipts[stock]+'」。'+counts[state]+'，'+choices[action]+'。'
    return {done,note,entry}
  }
  function loan(){
    const s=loanStart()
    return `<section id="parcel-loan"><h2>两行还件记录，够不够结清借单？</h2>
      <p class="ft-intro">音乐节的器材室把一张借单交给你。请核对这次实际收了几件，以及本班能不能结清借单。同一件器材还了又能再借，每次借单不同。</p>
      <div class="pc-board" data-pc-panel="loan">
        <div class="pc-loan"><h3>E31　活动场 · 录音套件</h3>
          <p>借出　R7 录音笔，M6 支架。</p>
          <p>归还　纸面 J1 收到 R7。电子 J1 收到 R7。第二页超时。</p>
          <p>本期 §2　按清单收齐。活动场另见 §6。</p>
          <p>去年交班笔记　活动场只看录音笔。上一班的同事有结清权。</p></div>
        ${opt('initial','现在怎样理解这张单',counts,s.initial)}
        <fieldset class="pc-quotes"><legend>只补查一轮，哪些事值得并行核对？</legend>
          ${check('page','补读 E31 的附件回件')}${check('repeat','重新抄录纸面 J1')}
          ${check('power','查本班结清权限')}${check('rule','找本期 §6 原页')}
        </fieldset>
        ${go('classify','先签初判')}${live('triage')}
        <div data-pc-show="trial" hidden>
          <h3>三处分别回话了</h3>
          <p>每次回到同一初判，只替换所选回件。试着只改其中一条，找到能改签的情形。结清借单要满足本场归还要求，还要有当班权限。实收只按本单实际回件记录。</p>
          ${opt('extra','附件回执',extras,s.extra)}${opt('policy','本期原页',policiesNow,s.policy)}${opt('access','当班回执',access,s.access)}
          <div class="pc-cols">${opt('stock','本单实际收到',receipts,'empty')}${opt('quantity','应还件状态',counts,'empty')}</div>
          ${opt('basis','判断应还范围和是否齐件的依据',sources,'empty')}
          <div class="pc-query">${opt('action','交给下一班的意见',choices,'empty')}${go('sign','核对签章')}</div>
          ${live('decision')}${spot('loans')}
        </div>
        ${end('loan','重看借单')}
      </div>
      <p class="ft-note">器材室与回件都是虚构的。只在本页保留核实过的交班意见。初判改动后，后面的补查重新开始。</p>
      <p>我会给这种任务留一份能复跑的小样。先按业务编号核实记录，再对照生效的原话和今天的权限。下次工具、模型或整理方式有变，就拿同一张单重查，看看第一次不同出在哪一步。</p>
      <p class="ft-source">${ref('Goog-05/s2-1','谁审阅变更')}　<a href="#learn/1/7/sec-7-2">产品 · 用户能否改掉错误记忆</a>　<a href="#learn/0/3/sec-3-2">全景 · 同名对象与口径</a></p>
    </section>`
  }


  const starts={case:early,scan:scanStart,rule:ruleStart,people:inspection,memo:memoryStart,loan:loanStart}
  function apply(panel,s,k,v){
    if(panel==='case'){
      if(k==='lookup'||k==='W9'||k==='W2'){
        s.picked=k==='lookup'?s.query:k
        s.attempt=false
      }else if(k==='handover'){
        s.attempt=true
        s.shift=match(s)
      }else if(k==='event'||k==='role'){
        s[k]=v;s.renewed=false;s.copy='old';s.filed=false
      }else if(k==='renew'){s.renewed=true;s.filed=false}
      else if(k==='file')s.filed=true
      else if(k==='copy'){s.copy=v;s.filed=false}
      else if(k==='query'){s.query=v;s.picked='';s.attempt=false}
    }else if(panel==='scan'){
      if(k==='advance'){s.step++;s.verdict=''}
      else if(k==='hold'){s.saved={...s,saved:null}}
      else if(k in outcomes)s.verdict=k
      else {s.step=0;s.verdict='';if(k!=='rerun')s[k]=v}
    }else if(panel==='rule'){
      if(k==='test-rule'){s.checked=true;return}
      s.checked=false
      if(!['prior','main','except','days'].includes(k))Object.assign(s,{prior:false,main:false,except:false,days:'none'})
      s[k]=v
    }else if(panel==='people'){
      if(k==='keep-list')s.kept={...s,kept:null}
      else s[k]=v
    }else if(panel==='memo'){
      if(k==='consent'){s.consent=v;s.verdict='';s.feedback=''}
      else repair(s,k)
    }else{
      if(k==='classify')s.stamp=true
      else if(k==='sign'){
        s.review=true
        const {done,entry}=signLoan(s)
        if(done&&!s.rows.includes(entry))s.rows=[...s.rows,entry]
      }else if(['extra','policy','access'].includes(k)){
        Object.assign(s,{[k]:v,quantity:'empty',stock:'empty',basis:'empty',action:'empty',review:false})
      }else if(['quantity','stock','basis','action'].includes(k)){
        s[k]=v;s.review=false
      }else{
        const t=loanStart()
        for(const x of ['initial','page','rule','power','repeat'])t[x]=x===k?v:s[x]
        Object.assign(s,t)
      }
    }
  }
  function mount(host){
    for(const board of host.querySelectorAll('[data-pc-panel]')){
      const id=board.dataset.pcPanel
      const find=q=>board.querySelector(q)
      const ctrl=k=>find(`[name="pc-${k}"]`)
      const act=k=>find(`[data-pc="${k}"]`)
      const put=(k,html)=>{
        const n=find(`[data-pc-out="${k}"]`)
        if(n.innerHTML!==html)n.innerHTML=html
      }
      const show=(k,yes)=>find(`[data-pc-show="${k}"]`).hidden=!yes
      const off=(k,yes)=>act(k).setAttribute('aria-disabled',String(yes))
      const press=(k,on)=>act(k).setAttribute('aria-pressed',String(on))
      const inputs=[...board.querySelectorAll('select,input')]
      const initial=()=>id==='case'?act('W9'):id==='memo'?act('source'):inputs[0]
      const center=node=>{
        node.focus({preventScroll:true})
        node.scrollIntoView({block:'center',inline:'nearest'})
      }
      let s=starts[id](),past=[]
      function paint(){
        for(const node of inputs){
          const value=s[node.name.slice(3)]
          if(node.type==='checkbox')node.checked=value
          else if(node.value!==value)node.value=value
        }
        off(id+'-back',!past.length)
        if(id==='case'){
          put('joined',openingResult(s))
          for(const k of ['W9','W2'])press(k,s.picked===k)
          board.querySelector('.pc-paper').dataset.pcPick=match(s)?'W2':s.picked
          for(const k of ['W9','W2','lookup','handover'])off(k,s.shift)
          ctrl('query').disabled=s.shift
          show('shift',s.shift)
          put('handover',s.shift?'已交班。早班记录保留原样。':s.attempt?'还没有能和 S5 对上的仓单。先接单或按申请号查。':'')
          put('notice',notice(s));put('fresh',fresh(s));put('gate',gate(s))
        }else if(id==='scan'){
          const r=runPages(s)
          put('pages',docPages(s,r));put('counts',countPages(r)+(r.complete?' 快照已读完。':''))
          put('judgment',scanAnswer(s,r));put('saved',heldScan(s,r))
          off('advance',!r.remaining);off('hold',!s.step);off('rerun',!s.step&&!s.verdict)
          for(const k in outcomes)press(k,s.verdict===k)
          act('advance').textContent=!r.remaining?'读页完成':s.fault&&r.tries===3?'补读第 2 页':'下一次请求'
        }else if(id==='rule'){
          const r=lookup(s)
          show('finder',!r.investigation);show('quotes',!!r.visible.length)
          for(const k in pages)show(k,r.visible.includes(k))
          put('route',route(s,r));put('rule',ruleReview(s,r))
        }else if(id==='people'){
          const r=reconcile(s)
          put('people',r.rows);put('totals',r.summary);put('comparison',compared(s,r));put('explain-list',listNote(s))
        }else if(id==='memo'){
          put('notes',memoState(s));put('session',inMemory(s))
          put('repair',s.feedback);show('evidence',s.read);put('inspect',s.verdict)
          put('history',s.history.length?'<ol>'+s.history.map(t=>'<li>'+t+'</li>').join('')+'</ol>':'尚未操作。')
        }else{
          show('trial',qualified(s))
          put('triage',triage(s));put('decision',s.review?signLoan(s).note:'')
          put('loans',s.rows.length?'<h4>已经核过的交班意见</h4><ol>'+s.rows.map(t=>'<li>'+t+'</li>').join('')+'</ol>':'')
        }
      }
      function dispatch(e){
        const click=e.type==='click'
        const node=e.target.closest(click?'button[data-pc]':'input,select')
        if(!node||!board.contains(node)||node.closest('[hidden]')||node.disabled||node.getAttribute('aria-disabled')==='true')return
        const k=click?node.dataset.pc:node.name.slice(3)
        if(node.tagName==='SELECT'&&node.selectedIndex===-1){node.value=s[k];return}
        const reset=k===id+'-reset',back=k===id+'-back'
        if(reset){
          past=[];s=starts[id]()
          for(const more of board.closest('section').querySelectorAll('details'))more.open=false
        }else if(back){
          if(!past.length)return
          s=past.pop()
        }else{
          const v=node.type==='checkbox'?node.checked:node.value
          if(!click&&v===s[k])return
          const next={...s}
          apply(id,next,k,v)
          if(JSON.stringify(next)===JSON.stringify(s))return
          past.push(s);s=next
        }
        paint()
        const ack=find('.pc-restored')
        ack.textContent=reset?'已重置本节。':back?'已撤回一步。'+(past.length?'还可以继续撤回。':'已回到起点。'):''
        if(reset)center(initial())
        else if(back)center(node)
        else if(k==='handover'&&s.shift)center(ctrl('event'))
        else if(k==='classify'&&qualified(s))center(ctrl('extra'))
        else if(click&&(k==='sign'||k==='classify'||k==='test-rule'||(id==='scan'&&Object.hasOwn(outcomes,k)))){
          const out=k==='sign'?'decision':k==='classify'?'triage':k==='test-rule'?'rule':'judgment'
          const result=find(`[data-pc-out="${out}"]`)
          const bottom=result.getBoundingClientRect().bottom
          if(bottom>window.innerHeight-12||node.getBoundingClientRect().top<104)center(node)
        }
        else if(click)node.scrollIntoView({block:'nearest',inline:'nearest'})
      }
      board.addEventListener('change',dispatch)
      board.addEventListener('click',dispatch)
      paint()
    }
  }
  window.studyFeatures['2-3']={
    title:'哪张仓单能留下来交班？',menu,
    render(){return firstDesk()+scanning()+policies()+people()+memory()+loan()},mount
  }
})()

