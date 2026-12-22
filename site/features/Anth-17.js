;(()=>{
  'use strict'
  const menu=[['experiment','四次内存中断'],['ih-six','六档原始读数'],['ih-pair','补跑哪一格'],['ih-brief','怎样报这两分'],['ih-sky','星图的截止时间']]
  const series=n=>Array.from({length:n},(_,i)=>i)
  const fmt=n=>String(n).padStart(2,'0')
  const sign=(x,digits=0)=>(x<0?'−':x>0?'+':'')+Math.abs(x).toFixed(digits)
  const link=(slug,t)=>`<a href="#source/${slug}">${t}</a>`
  const here=(slug,t)=>link('Anth-17/'+slug,t)
  const book=(slug,t)=>`<a href="#learn/${slug}">${t}</a>`
  const refs=(...items)=>`<p class="ft-source">${items.join('　')}</p>`
  const button=(id,t,css='',attrs='')=>`<button type="button" class="${css}" id="ih-${id}" ${attrs}>${t}</button>`
  const field=(id,t,opts,value='')=>`<label class="ih-field"><span>${t}</span><select id="ih-${id}">${opts.map(([v,w])=>`<option value="${v}"${String(v)===String(value)?' selected':''}>${w}</option>`).join('')}</select></label>`
  const message=(id,content='')=>`<div id="ih-${id}-msg" role="status" aria-atomic="true" class="ih-message">${content}</div>`
  const tools=(key,label)=>`<div class="ih-tools">${button(key+'-undo','退回一步','ft-text','disabled')}${button(key+'-reset',label,'ft-reset')}</div>`
  const range=(first,last)=>series(last-first+1).map(i=>first+i)
  const capName=v=>v?v/1024+'×':'不限'
  const styleName=lean=>lean?'只用标准库':'先装工具包'
  const config=r=>`${capName(r.cap)} · 拟合${styleName(r.lean)}`
  const same=(a,b)=>a.cap===b.cap&&a.lean===b.lean
  const names=['找零','跨月','补空值','拟合','物料','温度','去重','排程']
  const initial=()=>({cap:1024,lean:false,guess:null,round:0})
  const labStart=()=>({ref:initial(),run:initial(),cap:1536,lean:false,guess:'',row:0,cut:false,msg:''})
  const outcome={stop:'中断',pass:'交对',wrong:'答错'}
  const record=r=>r.round?'第 '+r.round+' 次推演':'初次记录'

  // These are requests, not observations of stages following a failed allocation.
  function exercise(r){
    const can=n=>!r.cap||n<=r.cap
    const rows=[
      ['读数 计算 验算',[512,1536,768],false,'把找零金额的负号漏了。'],
      ['读数 计算 验算',[512,1536,1024],true,'跨月的两天都计入了。'],
      ['读表 补值 验算',[512,768,2048],false,'空白被当成了零，均值偏低。'],
      r.lean?['读表 拟合 验算',[512,1024,896],true,'用标准库直接计算，拟合通过。']:['安装 拟合 验算',[3584,1024,2048],true,'用装好的工具包完成拟合。'],
      can(3584)?['读表 展开 验算',[768,3584,768],true,'逐层展开，找到了嵌套的零件。']:['读表 简算 验算',[768,768,768],false,'只算表层，漏了嵌套的零件。'],
      ['读数 换算 验算',[1024,1024,1024],true,'温标换算通过。'],
      ['读表 去重 验算',[512,768,512],true,'同名的两个人都保留了。'],
      can(4608)?['读表 全查 验算',[512,4608,3072],true,'全查发现一处撞期。调开冲突的两场，再验已不撞期。']:['读表 抽查 验算',[512,512,768],false,'只抽查了几组，漏掉一次撞期。']
    ].map(([labels,need,ok,detail],index)=>{
      const stop=need.findIndex(n=>!can(n)),steps=labels.split(' ')
      return {index,steps,visible:need.map((n,i)=>stop>=0&&i>stop?null:n),stop,
        code:stop>=0?'stop':ok?'pass':'wrong',
        detail:stop>=0?`${steps[stop]}时申请 ${need[stop]} MiB，超过 ${r.cap} MiB 上限。${stop===2?'没有验算结果。':'后面的步骤没有执行。'}`:detail}
    })
    const count=tag=>rows.filter(x=>x.code===tag).length
    return {rows,pass:count('pass'),stop:count('stop'),wrong:count('wrong')}
  }
  function profile(s){
    const r=s.run,t=exercise(r),job=t.rows[s.row],cap=r.cap
    const limit=cap===1024?'实线上限和保障量同为 1 GiB，两线重合':cap?'虚线是 1 GiB 保障量，实线是 '+cap+' MiB 上限':'虚线是 1 GiB 保障量，本次未设硬上限'
    const cells=job.visible.map((n,i)=>`<div><b>${job.steps[i]}</b><span>${n===null?'未执行':n+' MiB'}</span>${i===job.stop?'<strong>× 超限</strong>':''}</div>`).join('')
    return `<p class="ih-head"><b>${record(r)} · ${config(r)}</b><span>交对 ${t.pass}/8，答错 ${t.wrong}，中断 ${t.stop}</span></p>
      <div class="ih-axis" aria-hidden="true"><div class="ih-ruler">${[0,1,3,5].map(n=>`<span style="bottom:${20*n}%">${n}</span>`).join('')}</div>
      <div class="ih-plot">
       ${job.visible.map((n,i)=>`<div>${n?`<i class="ih-ask${i===job.stop?' ih-blocked':''}" style="height:${100*n/5120}%"></i>`:'<i class="ih-wait"></i>'}</div>`).join('')}
       <i class="ih-floor"></i>${cap?`<i class="ih-ceil" style="bottom:${100*cap/5120}%"></i>`:''}
      </div></div>
      <div class="ih-steps"><span>GiB</span>${cells}</div>
      <p class="ih-key">柱高为申请量，虚框表示超限。${limit}。1 GiB = 1024 MiB。</p>
      <p class="ih-reason"><b>${fmt(s.row+1)} ${names[s.row]} · ${outcome[job.code]}</b>　${job.detail}</p>`
  }
  function mark(x,cut){
    return x.code==='stop'?(cut?'剔除':'× '+x.steps[x.stop]+'中断'):x.code==='pass'?'✓ 交对':'○ 答错'
  }
  const ratio=(t,cut)=>`${t.pass}/${cut?8-t.stop:8}`
  function sheet(s){
    const left=exercise(s.ref),right=exercise(s.run),cut=s.cut
    const cells=left.rows.map((x,i)=>{
      const y=right.rows[i],different=x.code!==y.code
      return `<div class="ih-line${different?' ih-moved':''}"><span>${fmt(i+1)} ${names[i]}</span><span>${mark(x,cut)}</span><span>${mark(y,cut)}</span></div>`
    }).join('')
    const stamp=(name,r)=>`<div><b>${name} · ${record(r)}</b><br>${config(r)}</div>`
    return `<div class="ih-stamps">${stamp('参照',s.ref)}${stamp('当前',s.run)}</div>
      <div class="ih-line ih-total"><b>${cut?'只算跑完':'全算'}</b><b>参照 ${ratio(left,cut)}</b><b>当前 ${ratio(right,cut)}</b></div>
      ${cells}<p class="ih-key">${cut?`参照去掉 ${left.stop} 题，当前去掉 ${right.stop} 题。实际交对数没变，全算仍是 ${left.pass}/8 和 ${right.pass}/8。两边剩下的题也可能不同。`:'中断和答错都计零分。左边有粗线的行，结果与参照不同。'}</p>`
  }
  function delta(a,b){
    const groups=new Map()
    a.rows.forEach((x,i)=>{
      const y=b.rows[i]
      if(x.code===y.code)return
      const key=outcome[x.code]+' → '+outcome[y.code]
      if(!groups.has(key))groups.set(key,[])
      groups.get(key).push(fmt(i+1))
    })
    return [...groups].map(([key,list])=>`第 ${list.join('、')} 题${key}。`).join('')||'逐题的交对、答错、中断三种结果都没变。'
  }
  function report(s,previous){
    const a=exercise(s.ref),b=exercise(s.run),g=s.run.guess
    const both=s.ref.cap!==s.run.cap&&s.ref.lean!==s.run.lean
    const changed=both?'上限和第 04 题的做法一起变了，不能把差异全算给内存。':
      s.ref.lean!==s.run.lean?'只换了第 04 题的做法，内存上限没变。':
      same(s.ref,s.run)?'与参照用的是同一套条件。':'相对参照，只改了上限。'
    const again=same(previous,s.run)?'和上一次的条件相同，重演没有增加独立样本。':''
    return `<b>${record(s.run)}留档 · 你猜 ${g} 题，实际交对 ${b.pass} 题。${g===b.pass?'猜中了。':''}</b>
      <p>这次用${config(s.run)}。当时的参照是${record(s.ref)}（${config(s.ref)}）。中断 ${a.stop} → ${b.stop}，交对 ${a.pass}/8 → ${b.pass}/8。</p>
      <p>${delta(a,b)}${changed}${again}</p>`
  }
  function lab(){
    const s=labStart()
    return `<section id="experiment">
      <h2>四道题被内存上限拦住，救回来能多对几道？</h2>
      <p>八道编程题，每题给容器预留 1 GiB 内存。第一轮，申请量一超过这个数，容器就停了。先看第 01 题停在哪一步，再给八道题一起松一松上限。</p>
      <div class="ih-lab">
        <div class="ih-scope">
          ${field('job','查看哪一题的内存申请',names.map((n,i)=>[i,fmt(i+1)+' '+n]),0)}
          <div id="ih-graph">${profile(s)}</div>
        </div>
        <p class="ih-key">本站模拟。只看每一步需要的总内存，等于上限仍能运行。保障量不动，机器有足够空闲内存供临时使用。每轮都从头做同样八题。</p>
        <div class="ih-fields">
          ${field('cap','下轮硬上限',[1024,1536,2048,3072,4096,0].map(n=>[n,n?capName(n)+' · '+n+' MiB':'不限']),s.cap)}
          ${field('route','第 04 题的做法',[[0,styleName(false)],[1,styleName(true)]],0)}
          ${field('guess','预估交对几题',[['','请先估计'],...range(0,8).map(n=>[n,n+' 题'])])}
        </div>
        <p class="ih-key" id="ih-pending">计划是${config(s)}。图和表仍是初次记录的结果。</p>
        <div class="ft-actions">${button('rerun','按计划重跑八题','ft-primary')}${button('keep','把当前结果留作参照')}</div>
        ${message('lab')}<div id="ih-receipt"></div>
        ${tools('lab','回到初次记录')}
        <h3>那几道跑完的题，结果去了哪里？</h3>
        <label class="ih-check"><input id="ih-cut" type="checkbox">试着从两边各自剔除中断的题</label>
        <div id="ih-ledger">${sheet(s)}</div>
        <p class="ih-key">第 05 和 08 题会先看上限，再决定展开多少数据。回到图上逐题看，试试能不能让中断数不变，交对数却增加。</p>
        ${refs(here('experiment','回看内存申请图'),here('s2-1','保障和上限'),here('s2-3','拟合任务原型'))}
      </div>
      <p>把上限设在保障量上，一次短促的内存峰值也可能断掉整道题。放宽一点，有的程序能交卷了，原先的计算错误还在。再宽一些，连程序选择的路都可能变。上面八题的数值和选择规则都是虚构的。真实实验有没有这样的分岔？</p>
    </section>`
  }
  function original(){
    return `<section id="ih-six">
      <h2>同一份推荐配置，两处却跑出不同的分数</h2>
      <p>2026 年 2 月 5 日，Gian Segato 记录了 Anthropic 和 Terminal-Bench 2.0 榜单对不上分的经历。每题虽写了推荐 CPU 和内存，Anthropic 的 GKE 集群把推荐量同时当作保障和上限，起初有多达约 6% 的题因容器组出错而失败。榜单使用的另一家服务允许短暂超配。文中没有给出那家服务的实际倍率。</p>
      <p>团队固定 Claude 型号、运行框架（Harness）和任务集，只改资源限制，跑了六档。图里两种柱子各读一根轴。先沿着环境报错看，再回来单看平均得分。</p>
      <figure class="ih-source">
        <img src="local-media/Anth-17/17-01.webp" width="1920" height="1080" loading="lazy" alt="Terminal-Bench 2.0 六组双轴柱。1、1.5、2、3、4 倍和不限。每组右柱的环境错误率逐档下降，左柱平均得分整体上升，部分相邻柱几乎一样高。">
        <figcaption>原图 17-01。每组左边蓝柱是平均得分，读左轴 20% 至 80%。右边红柱是环境错误率，读右轴，从 0 起。柱顶没有数字，不能把两个高度直接相减。<a href="local-media/Anth-17/17-01.webp" target="_blank" rel="noopener noreferrer">放大看原图 ↗</a></figcaption>
      </figure>
      <div class="ih-parts">
        <div><b>1× → 3×</b><p>环境错误率从 5.8% 降至 2.1%，少了 <strong>3.7 个百分点</strong>（p &lt; 0.001）。成功率的波动仍在噪声内（p = 0.40）。作者检查了记录，多数原先崩掉的尝试本来也做不对。p = 0.40 不能证明两档等效。</p></div>
        <div><b>3× → 不限</b><p>环境错误率降到 0.5%，只再少 <strong>1.6 个百分点</strong>，成功率却涨了<strong>近 4 个百分点</strong>。大依赖、耗内存的测试和昂贵的子进程都可能派上用场。仅有汇总差，无法给每道新增成功指定一个原因。</p></div>
        <div><b>1× → 不限</b><p>成功率合计高 <strong>6 个百分点</strong>（p &lt; 0.01）。这是整段的差。不能再把前后两段加上去，也不能把 6 点当成下一次换机器的补偿值。</p></div>
      </div>
      <p class="ft-note">以上按原文第 46–54 行。若按左轴目测，3× 和不限的蓝柱约在 67% 和 69% 附近，看起来相差约 2 点，与正文写的近 4 点并不吻合。原文未附逐档精确得分、试跑次数和原始表，无法查明差异。图用来认趋势，定量结论保留作者正文的口径。</p>
      <h3>代码还没写，路线已经分开了</h3>
      <p>在贝叶斯网络拟合题 <code>bn-fit-modify</code> 上，有些模型习惯先装 pandas、networkx、scikit-learn。机器紧时，第一行解题代码还没写，安装就耗尽了内存。另一些模型会直接用标准库实现。在宽松条件下，大工具包也能用。原文还点到 <code>rstan-to-pystan</code> 和 <code>compile-compcert</code> 两题受益，没给逐题的前后分数。</p>
      <p>如果你的用户只能用小机器，装不上就是交付失败。如果要测谁更会用大机器，也值得把整套工具开放给双方。要测哪一种本领，应先跟部署条件对齐。</p>
      <p>作者建议按题分别公布保障量和硬上限。为了减少偶发中断，可以逐档放宽，寻找环境出错明显下降、得分变化仍在噪声内的区间。3× 是这轮实验的取舍。换到 <strong>SWE-bench 的 227 题，每题采样 10 次</strong>，可用内存从 1× 加到 5×，得分只高 1.54 个百分点。两个题集和调整范围都不同。</p>
      <p class="ft-note">Terminal-Bench 这轮没有拆开 CPU 与内存各自的贡献。多款 Claude 的变化方向相同，幅度不同。作者说明其他模型还没有经过严格验证。</p>
      ${refs(here('s2-2','六档实验'),here('s3-2','图表出处'),here('s6','还有哪些未知'),book('0/6/sec-6-3','全景 · 评测条件'))}
    </section>`
  }

  // One paired sample. Columns are old/small, new/small, old/large and new/large.
  const strata=[[605,1,1,1,1],[25,0,1,0,1],[40,1,0,1,1],[15,1,0,1,0],[10,0,0,1,0],[10,0,0,0,1],[295,0,0,0,0]]
  const n=strata.reduce((sum,[m])=>sum+m,0)
  function compare(a,b){
    let old=0,fresh=0,both=0
    for(const row of strata){
      old+=row[0]*row[a];fresh+=row[0]*row[b];both+=row[0]*row[a]*row[b]
    }
    const d=(fresh-old)/n,q=(fresh+old-2*both)/n
    const width=1.96*Math.sqrt((q-d*d)/(n-1))*100
    const diff=(fresh-old)*100/n
    return {old,fresh,both,diff,lo:diff-width,hi:diff+width}
  }
  const pairStart=()=>({seen:{},guess:'',msg:''})
  const machines={small:'小机',large:'大机'}
  function tally(x){
    return `只旧版交对 ${x.old-x.both} 题，只新版交对 ${x.fresh-x.both} 题，两版都对 ${x.both} 题，都没交对 ${n-x.old-x.fresh+x.both} 题。`
  }
  function bar(tag,pair){
    const {diff,lo,hi}=pair
    const pos=v=>(v+6)*100/10
    return `<div class="ih-interval"><p><b>${tag}　${sign(diff)} 点</b><span>[${sign(lo,2)}，${sign(hi,2)}]</span></p>
      <div class="ih-band" aria-hidden="true"><i style="left:${pos(lo)}%;width:${pos(hi)-pos(lo)}%"></i><b style="left:${pos(diff)}%"></b></div></div>`
  }
  function paired(s){
    const a=compare(1,4),b=compare(1,2),c=compare(3,4)
    return `<div class="ih-square">
        <b>交对数</b><b>旧版</b><b>新版</b>
        <span>小机</span><strong>${a.old}</strong><strong class="ih-gap">${s.seen.small?b.fresh:'待跑'}</strong>
        <span>大机</span><strong class="ih-gap">${s.seen.large?c.old:'待跑'}</strong><strong>${a.fresh}</strong>
      </div>
      <div class="ih-ticks"><span>−6</span><span>−4</span><span>−2</span><span>0</span><span>+2</span><span>+4</span></div>
      ${bar('原快报 · 混用',a)}
      ${s.seen.small?bar('都用小机',b):''}
      ${s.seen.large?bar('都用大机',c):''}
      <p class="ih-key">新版减旧版，单位为百分点。圆点是平均差，横线是配对差的近似 95% 置信区间，竖虚线是零。端点保留两位小数。</p>`
  }
  function decomposition(key,guess){
    const small=key==='small',machine=machines[key],p=small?compare(1,2):compare(3,4)
    const fixed=small?compare(2,4):compare(1,3)
    const model=`在${machine}上换新版 ${sign(p.diff)}`
    const resource=`${small?'新':'旧'}版换大机 ${sign(fixed.diff)}`
    const path=small?[model,resource]:[resource,model]
    return `<div class="ih-route"><b>${machine}同场 · ${p.old}/1000 → ${p.fresh}/1000</b>
      <p>最初预判是“${forecast[guess]}”。${tally(p)}${p.lo<0&&p.hi>0?'这条区间跨过零，无法确定优势方向。':'这条区间完全在零以下，样本支持新版在这套条件下退步。'}</p>
      <p>沿这条路读原快报，${path.join('，再')}，合起来仍是 +2 个百分点。</p></div>`
  }
  function pairReadout(s){
    const keys=Object.keys(s.seen)
    if(!keys.length)return ''
    return keys.map(key=>decomposition(key,s.seen[key])).join('')+(keys.length===2?`<p>同一份快报可以拆出两种机器差。给旧版换机多 1 点，给新版换机多 5 点。只知道多了 2 点，不能用一个通用的扣分值找回模型差。</p>
      <details><summary>核对四格是怎样从同一千题算出来的</summary>
        <p>按小机旧、小机新、大机旧、大机新排列。1 表示交对，0 表示失败。每题只属于一组。</p>
        <div class="ih-strata">${strata.map(([m,...bits])=>`<span><code>${bits.join(' ')}</code>　${m} 题</span>`).join('')}</div>
      </details>`:'')
  }
  function bridge(){
    const s=pairStart(),a=compare(1,4)
    return `<section id="ih-pair">
      <h2>快报说新版领先两点，你会补跑哪一格？</h2>
      <p>同一千道题，旧版在小机交对 660 道，新版在大机交对 680 道。连抽样区间都在零右边。现在只能先补一次。如果明天交付的是小机，你会先把哪个版本搬过去试？也可以先替大机用户问。</p>
      <p class="ft-note">本站另设的配对样本，和前面八题、原文六档各自独立。每格都从头跑全部一千题，中断计零。除了模型版本和机器规格，其他条件固定。</p>
      <div class="ih-pair">
        <div id="ih-board">${paired(s)}</div>
        <details><summary>快报里的区间是怎么算的？</summary>
          <p>${tally(a)}每题用新版的 0 或 1 减旧版的 0 或 1。这一千个差的均值 d = 0.02，只有一方交对的比例 q = 0.05。</p>
          <p>假设题目独立、同分布。用配对差的样本标准差估计均值的标准误，得到 √((q − d²) / 999)。近似区间取 d 加减 1.96 倍标准误，再乘 100 换成百分点。补跑后各行重算自己的 d 和 q。</p>
          <p>这个区间描述从同类任务中抽样的波动。它没有替我们测过另外两格缺失的配置。若题目成组相关，按独立题估计可能过于乐观。</p>
        </details>
        ${field('pair-guess','先猜这次同机比较的交对数',[['','请先选'],['old','旧版多'],['draw','一样多'],['new','新版多']])}
        <div class="ft-actions">${button('small','让新版跑小机')}${button('large','让旧版跑大机')}</div>
        ${message('pair')}${tools('pair','只留原快报')}
        <div id="ih-breakdown"></div>
      </div>
      <p>这也是我会追问部署地点的原因。要替小机用户选版本，就比较同一行。要买模型加机器的整套方案，快报可以回答一部分问题，还得另算两套机器的成本。</p>
      ${refs(book('1/11/sec-11-2','产品 · 怎样补对照组'),book('2/5/sec-5-3','工程 · 失败算在哪一边'))}
    </section>`
  }
  function reading(){
    return `<section id="ih-brief">
      <h2>给这两分写一行能复测的注脚</h2>
      <p>Anthropic 原文第 92 行提到，适度调整资源时，分差略低于 2 个百分点。朴素二项置信区间本身已有 1 至 2 点的跨度。前者来自运行条件，后者刻画抽样波动。条件没对齐，区间画得再窄也消不掉这层偏差。把两个跨度直接相加，同样得不到一条新的 95% 置信区间。</p>
      <p>作者建议，在资源执行方式尚未标准化时，对<strong>低于 3 个百分点</strong>的榜单差距先查配置。高过这条线也要核对条件。文中还观察到时段不同，通过率会波动。API 延迟是可能的原因，影响有多大尚未正式测量。</p>
      <h3>到 2026 年 12 月，再查两份材料</h3>
      <p><strong>同一台机器也要认框架版本。</strong>DeepSeek V4.1-Flash 报告第 48 页表 5 用四个 Claude Code 版本，在 Max 推理强度下，DeepSWE v1.1 的解题率从最低 68.4% 到最高 69.8%，差 1.4 点。Terminal-Bench v2.1 的 Pass@1 则是 87.3% 至 88.4%，差 1.1 点。这里换的是框架版本，基准也不是前文的 2.0。它提醒我们多记一项条件，不能拿来验证 3× 或 3 点。</p>
      <p><strong>失败也要进账。</strong>MiniMax 中文报告第 14 页在 GDPval 比较程序化工具调用。63 题各跑 3 次，关闭和开启时，超时或提前终止导致的零分各有 2 次和 4 次。按 189 次计划运行计，得分从 81.9 降至 80.2，差 −1.7 点。事后去掉受影响的配对，剩 184 组，差值缩到 −0.7 点。后一个数字有助于排查，却少算了交付失败。</p>
      <p>我会随成绩附上每题的 CPU 和内存保障量、硬上限和超限处理，再记下镜像、依赖、网络带宽、时限、并发、机器和推理服务、集群状况、框架版本与运行时段。先报计划运行的总数和交对数，再按原因列出中断和答错。公开比较时，双方交错排到多天、多时段，保留同条件复测的逐题记录。</p>
      ${refs(here('s2-6','原文怎样看小分差'),link('DS-17/s3-1','DeepSeek · 表 5'),link('MiniMax/s3-1','MiniMax · 表 4'),here('s9','回看原文的适用范围'))}
    </section>`
  }

  // Seconds are absolute. An incorrect image never counts, however early it arrived.
  const skyRows=[
    ['弱星',[3,true],[4,true]],['云隙',[4,true],[8,true]],['背景',[6,true],[9,true]],
    ['光晕',[5,false],[10,true]],['飞迹',[7,false],[11,true]],['双星',[6,false],[11,false]],['焰心',[12,true],[6,false]]
  ]
  const skyJobs=[{title:'快报',limit:6},{title:'细览',limit:12}]
  const forecast={old:'旧版多',new:'新版多',draw:'一样多'}
  const blank=()=>({marks:[],call:'',time:'',msg:''})
  const skyStart=()=>({job:0,records:[blank(),blank()]})
  function skyScore(limit){
    let old=0,fresh=0
    const wins=[],hits=[]
    for(const [i,[,a,b]] of skyRows.entries()){
      const ok=([sec,correct])=>correct&&sec<=limit
      const left=ok(a),right=ok(b)
      old+=+left;fresh+=+right
      hits.push(left,right)
      if(left!==right)wins.push(i*2+Number(right))
    }
    return {old,fresh,wins,hits,call:old===fresh?'draw':old>fresh?'old':'new'}
  }
  const cellName=k=>skyRows[Math.floor(k/2)][0]+'的'+(k%2?'新':'旧')+'版'
  function describeCell(k,limit){
    const [sec,ok]=skyRows[Math.floor(k/2)][1+k%2]
    return `${cellName(k)}在第 ${sec} 秒交图，${sec===limit?'恰好压线':sec<limit?'赶上了':'已迟到'}，图${ok?'正确':'有误'}。`
  }
  function verifySky(s){
    const {title,limit}=skyJobs[s.job],{marks,call,time}=s.records[s.job]
    if(!call||!time)return `<b>${title} · 还缺${!call&&!time?'原场胜负和试改时限':!call?'原场胜负':'试改时限'}。</b>已标出的 ${marks.length} 格保留，仍可改动。`
    const now=skyScore(limit),next=skyScore(+time)
    const reverse=next.call!=='draw'&&next.call!==now.call
    const closest=range(4,12).filter(t=>{const result=skyScore(t);return result.call!=='draw'&&result.call!==now.call})
      .sort((a,b)=>Math.abs(a-limit)-Math.abs(b-limit))[0]
    const extra=marks.find(k=>!now.wins.includes(k))
    const missing=now.wins.filter(k=>!marks.includes(k))
    const okCall=call===now.call,okMarks=extra===undefined&&!missing.length,okTime=reverse&&+time===closest
    const all=okCall&&okMarks&&okTime
    const status=`<b>${title} · ${limit} 秒　${all?'底片、胜负和改约都对得上。':'还要再核一处或几处。'}</b>`
    const picked=`你选“${forecast[call]}”，${okCall?'这个判断可以保留。':'请重新分开数两版按时交对的底片。'}`
    let evidence=''
    if(extra!==undefined){
      const other=extra^1
      evidence=describeCell(extra,limit)+describeCell(other,limit)
      evidence+=now.hits[extra]?'两边都合格，不能算这一版独得。':
        now.hits[other]?'这一行只有另一边按时交对。':'两边都没按时交对。'
      if(marks.includes(other))evidence+='你把这一行的两边都标了。'
    }else if(missing.length){
      evidence=`已标 ${marks.length} 格${marks.length?'，这些都符合条件':''}。还漏了 ${missing.length} 格。核对两边的成图时刻，压线也计入。`
    }else evidence='单独按时交对的格子都标齐了。'
    if(+time===limit||!okCall||!okMarks){
      const retry=+time===limit?'原时限没动。另选一个整秒，再比较改变前后。':
        !okCall?'试改时限保留为 '+time+' 秒。先核对原时限的胜负，再看能否反转。':
        '先核对原时限内只有一边得分的格子。试改的 '+time+' 秒留着，核完再比。'
      return status+`<p>${picked}${evidence}</p><p>${retry}</p>`
    }
    let flip=`试改到 ${time} 秒，旧版 ${next.old}/7，新版 ${next.fresh}/7。`
    if(next.call==='draw')flip+='双方打平，还没有交换赢家。'
    else if(!reverse)flip+='原先领先的一方依旧领先。'
    else if(!okTime)flip+='已经反转。再找一个离原时限更近的整秒。'
    else flip+='赢家对调，改动的秒数也最少。'
    const proof=all?`<p>原来旧版 ${now.old}/7，新版 ${now.fresh}/7。把时限改成 9 秒时，两版各交对 3 张。${limit===6?'到第 10 秒，新版的光晕才赶上。':'收紧到 8 秒，新版的背景才赶不上。'}两版都要按同一条线重数。</p>`:''
    return status+`<p>${picked}${evidence}</p><p>${flip}</p>`+proof
  }
  function skyCells(){
    return skyRows.map(([label,...pair],i)=>`<div class="ih-skyrow"><b>${label}</b>${pair.map(([time,ok],j)=>{
      const k=i*2+j
      return button('shot-'+k,`<span>${time} 秒 · ${ok?'对':'错'}</span><i aria-hidden="true"><em style="width:${time/12*100}%"></em></i>`,'ih-shot',`aria-pressed="false" aria-label="${cellName(k)}，${time} 秒，图${ok?'正确':'有误'}"`)
    }).join('')}</div>`).join('')
  }
  const skyPrompt=i=>`<b>${skyJobs[i].title} · 共同截止 ${skyJobs[i].limit} 秒</b>　${i?'原片可等到最后一秒。':'原片过了第六秒就不再收图。'}`
  function sky(){
    return `<section id="ih-sky">
      <h2>天文台换一条截止线，拼图冠军会换人吗？</h2>
      <p>新旧两版软件各拼同样七块底片，机器相同。天文台只收每块的第一次成图。<strong>图对且按时</strong>才得 1 分，压线算，迟交和错图都得零。下表是整段实测的模拟记录。改截止线只影响收片，不会改变软件做图的过程。</p>
      <div class="ih-sky">
        ${field('order','选一份任务书',skyJobs.map(({title,limit},i)=>[i,title+' · '+limit+' 秒']),0)}
        <p id="ih-deadline">${skyPrompt(0)}</p>
        <p>请点出<strong>只有这一版按时交对</strong>的格子。两版都得分或都没得分，这一行就留空。再点一次取消。</p>
        <p class="ih-key">“对、错”只指图是否正确。横线从 0 走到成图时刻，每格最右是 12 秒。竖虚线是任务书的截止时间。选中的格子右上角有菱形。</p>
        <div id="ih-stars" style="--ih-clock:50%">
          <div class="ih-skyrow ih-skyhead"><b>底片</b><b>旧版</b><b>新版</b></div>${skyCells()}
        </div>
        <p id="ih-picked" class="ih-key" role="status">未标出单独得分的底片。</p>
        <div class="ih-fields">
          ${field('call','原时限下，哪版交对得多？',[['','请选择'],...Object.entries(forecast)])}
          ${field('time','另试一个共同截止时间',[['','请选择'],...range(4,12).map(t=>[t,t+' 秒'])])}
        </div>
        <p class="ih-key">在 4 到 12 整秒中，试着用最小改动让落后的一版严格领先。打平不算。上表仍按原时限标记。</p>
        ${button('audit','核对底片和改约','ft-primary')}${message('sky')}${tools('sky','清空两份任务书')}
        <p class="ih-key">这两份任务书各自保留选择。练习只根据七对虚构记录排先后，不能据此预言下一批的胜率。</p>
      </div>
      <p>下次再见到“新版多赢两分”，先在旁边添两行。双方遇到的是哪条硬限制？把限制拉齐后，多交对的究竟是哪几份？</p>
      ${refs(here('experiment','重做八道题'),here('ih-pair','补跑同一行'),here('s5','复测时还要记录什么'))}
    </section>`
  }
  function mount(host){
    const node=id=>host.querySelector('#ih-'+id)
    const setText=(id,text)=>{if(node(id).textContent!==text)node(id).textContent=text}
    const value=(id,v)=>{if(node(id).value!==String(v))node(id).value=String(v)}
    const rendered=new Map()
    const html=(id,v)=>{
      if(rendered.get(id)===v)return
      node(id).innerHTML=v
      rendered.set(id,v)
    }
    const initializers={lab:labStart,pair:pairStart,sky:skyStart}
    const states={lab:labStart(),pair:pairStart(),sky:skyStart()}
    const histories={lab:[],pair:[],sky:[]}
    const first={lab:'job',pair:'pair-guess',sky:'order'}
    function draw(key){
      const s=states[key]
      if(key==='lab'){
        value('job',s.row);value('cap',s.cap);value('route',Number(s.lean));value('guess',s.guess)
        node('cut').checked=s.cut
        html('graph',profile(s))
        html('ledger',sheet(s))
        setText('pending',same(s,s.run)?'计划与图上条件相同。':`计划是${config(s)}。图和表仍是${record(s.run)}的结果。`)
        html('receipt',s.receipt||'')
      }else if(key==='pair'){
        value('pair-guess',s.guess)
        html('board',paired(s))
        html('breakdown',pairReadout(s))
        setText('small',s.seen.small?'重查新版小机':'让新版跑小机')
        setText('large',s.seen.large?'重查旧版大机':'让旧版跑大机')
      }else{
        const r=s.records[s.job]
        value('order',s.job);value('call',r.call);value('time',r.time)
        html('deadline',skyPrompt(s.job))
        node('stars').style.setProperty('--ih-clock',skyJobs[s.job].limit/12*100+'%')
        for(const k of series(skyRows.length*2))node('shot-'+k).setAttribute('aria-pressed',String(r.marks.includes(k)))
        setText('picked',r.marks.length?'已标 '+r.marks.length+' 格，'+r.marks.map(cellName).join('、')+'。':'未标出单独得分的底片。')
      }
      const notice=key==='sky'?s.records[s.job].msg:s.msg
      html(key+'-msg',notice)
      node(key+'-undo').disabled=!histories[key].length
    }
    function focus(target,space=0){
      if(!target||target.disabled)return
      if(host.ownerDocument.activeElement!==target)target.focus({preventScroll:true})
      const rect=target.getBoundingClientRect()
      if(rect.top<116||rect.bottom>window.innerHeight-space-20)target.scrollIntoView({block:'center',inline:'nearest'})
    }
    function changeLab(s,id,v){
      if(id==='job')s.row=Number(v)
      else if(id==='cut')s.cut=node('cut').checked
      else if(id==='cap')s.cap=Number(v)
      else if(id==='route')s.lean=v==='1'
      else if(id==='guess')s.guess=v
      else if(id==='keep'){
        if(s.ref.round===s.run.round){s.msg='这份记录已经是参照。还没跑的计划不会写进去。';return}
        s.ref={...s.run}
        s.msg=`${record(s.ref)}已留底，${config(s.ref)}。对照表两边现在是同一份。下次推演会保留左边的结果。`
        return
      }else if(id==='rerun'){
        if(s.guess===''){s.msg='请先估一估有几道题交对。图、表和参照都没有改。';return}
        const previous=s.run
        s.run={cap:s.cap,lean:s.lean,guess:Number(s.guess),round:previous.round+1}
        s.guess=''
        s.msg=`${record(s.run)}完成。中断 ${exercise(s.run).stop} 题，交对 ${exercise(s.run).pass} 题。`
        s.receipt=report(s,previous)
        return
      }
      s.msg=''
    }
    function changePair(s,id,v){
      if(id==='pair-guess'){s.guess=v;s.msg='';return}
      if(!s.guess){s.msg='请先判断同机时哪一版交对得多，再选一格补跑。';return}
      const already=Boolean(s.seen[id])
      const p=id==='small'?compare(1,2):compare(3,4)
      const answer=p.diff>0?'new':p.diff<0?'old':'draw'
      const lead=answer===s.guess?'猜中了。':'结果和预判不同。'
      s.msg=`<b>${machines[id]} · 你猜${forecast[s.guess]}。${lead}</b>
        <p>旧版 ${p.old}/1000，新版 ${p.fresh}/1000，相差 ${sign(p.diff)} 个百分点。近似 95% 区间 [${sign(p.lo,2)}，${sign(p.hi,2)}]。${already?'重查同一组，样本没有增加。':''}</p>`
      if(!already)s.seen[id]=s.guess
      s.guess=''
    }
    function changeSky(s,id,v){
      if(id==='order'){s.job=Number(v);return}
      const r=s.records[s.job]
      if(id==='audit'){r.msg=verifySky(s);return}
      if(id==='call'||id==='time')r[id]=v
      else{
        const k=Number(id.slice(5))
        if(r.marks.includes(k))r.marks=r.marks.filter(i=>i!==k)
        else r.marks.push(k)
      }
      r.msg=''
    }
    function dispatch(e){
      const target=e.target.closest(e.type==='change'?'select,input':'button')
      if(!target||target.disabled||!target.id.startsWith('ih-'))return
      const id=target.id.slice(3)
      const key=target.closest('.ih-lab')?'lab':target.closest('.ih-pair')?'pair':'sky'
      const history=histories[key]
      if(id===key+'-undo'||id===key+'-reset'){
        const undo=id===key+'-undo'
        const previous=undo?history.pop():null
        states[key]=previous?previous.before:initializers[key]()
        if(!undo)history.length=0
        draw(key)
        focus(node(previous?previous.id:first[key]),64)
        return
      }
      const before=states[key]
      const s=JSON.parse(JSON.stringify(before))
      const apply=key==='lab'?changeLab:key==='pair'?changePair:changeSky
      apply(s,id,target.value)
      if(JSON.stringify(before)!==JSON.stringify(s)){
        history.push({before,id})
        states[key]=s
        draw(key)
      }
      if(e.type==='click')focus(target,id.startsWith('shot-')?8:105)
    }
    host.addEventListener('click',dispatch)
    host.addEventListener('change',dispatch)
  }
  window.studyFeatures['Anth-17']={
    title:'少了几次中断，能多交对几题？',menu,
    render(){return lab()+original()+bridge()+reading()+sky()},mount
  }
})()
