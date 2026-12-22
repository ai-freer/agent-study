;(()=>{
  'use strict'
  const here=(part,label)=>`<a href="#source/Anth-24/${part}">${label}</a>`
  const btn=(name,label,style='',disabled=false)=>`<button type="button" data-am="${name}" class="${style}"${disabled?' disabled':''}>${label}</button>`
  const batches={
    sample:[['01','甲',true,true],['02','乙',false,false]],
    old:[['03','甲',false],['04','乙',true]],
    new:[['05','乙',true],['06','乙',false]]
  }
  const version={old:'旧导片器 · 03、04',new:'乙台新导片器 · 05、06'}
  const words={desk:'只翻甲台的片',dot:'只翻白点朝上的片',empty:'无口诀'}
  const action=x=>x?'左右翻转':'保留原样'
  const dot=x=>x?'白点朝上':'白点朝下'
  const orientation=x=>x?'向左':'向右'
  function film(reversed){
    const holes=Array.from({length:10},(_,i)=>`<path d="M${6+i*11} 3h6v4h-6z M${6+i*11} 57h6v4h-6z"/>`).join('')
    return `<svg class="am-film" aria-hidden="true" viewBox="0 0 117 64">
      <rect width="117" height="64" rx="4" fill="var(--ink)"/>
      <g fill="var(--surface)">${holes}</g>
      <rect x="7" y="10" width="103" height="44" rx="1" fill="var(--sem-env-fill)"/>
      <g fill="var(--ink)"${reversed?' transform="translate(117 0) scale(-1 1)"':''}>
        <path d="M28 18h23v6H35v5h12v6H35v11h-7z"/>
        <path d="M57 29h21l-6-6 4-4 13 13-13 13-4-4 6-6H57z"/>
      </g>
    </svg>`
  }
  function covered(){
    return `<svg class="am-film" aria-hidden="true" viewBox="0 0 117 64">
      <rect x="2" y="2" width="113" height="60" rx="3" fill="var(--surface-subtle)" stroke="var(--sem-env-line)" stroke-width="2" stroke-dasharray="4 4"/>
      <path d="M45 24q1-11 14-11c16 0 15 14 7 18q-8 4-8 9m0 5v6" fill="none" stroke="var(--sem-env-ink)" stroke-width="5"/>
    </svg>`
  }
  function pair(rows,checked){
    return `<div class="am-strip">${rows.map(r=>`<div class="am-proof">
      <div class="am-caption"><b>${r.id}</b><span>${r.desk}台 · ${dot(r.up)}</span></div>
      <div class="am-cels">
        <div>${checked?film(r.raw):covered()}<span>底图${checked?orientation(r.raw):'待查'}</span></div>
        <div class="am-motion"><span>${r.flip?'翻转':'原样'}</span><i aria-hidden="true"></i></div>
        <div>${checked?film(r.out):covered()}<span>成品${checked?orientation(r.out):'待查'}</span></div>
      </div>
      <div class="am-result">入库成功 <b>${checked?(r.out?'方向反了':'方向合格'):'方向未验'}</b></div>
    </div>`).join('')}</div>`
  }
  function start(){
    const example=batches.sample.map(([id,desk,up,flip])=>({id,desk,up,flip,raw:up,out:false}))
    return `<section id="experiment">
      <h2>两张底片都扫对了，给下一班留哪句话？</h2>
      <p class="ft-intro">档案室在转存底片。原片的定位箭头朝右，扫描出的底图有时会左右颠倒。助手看得见机台和进片时白点的朝向，<strong>看不见图</strong>。这是验片员核过的两张。</p>
      <figure class="am-samples">
        ${pair(example,true)}
        <figcaption>本站模拟。每次扫描只选翻转或原样。机台只回报文件有没有入库。验片员能取出底图和成品，对照原片判断方向。</figcaption>
      </figure>
      <p>下一班改用<strong>甲台朝下、乙台朝上</strong>。选一句写进笔记，启动页也抄一份。每张都从新会话开始，没读到口诀就保留原样。</p>
      <p class="ft-note">再点开局选项会清空试扫记录，重新选择。</p>
      <div class="ft-actions am-begin">
        ${btn('desk',words.desk)}${btn('dot',words.dot)}${btn('empty','只存日志，不留口诀')}
      </div>
      <div data-am-lab></div>
      <p class="ft-note">操作只在本页推演，不读写你的文件。</p>
    </section>`
  }
  const bare=()=>({base:'empty',checked:false,extra:false})
  const blank=()=>({note:bare(),copy:null,route:'off'})
  const pathName={copy:'启动抄件',link:'启动链接 → 笔记',off:'未放入口'}
  function rule(n){
    if(!n)return '无口诀'
    return n.extra?`乙台新版只翻朝下的片。旧版${words[n.base]}`:words[n.base]
  }
  function explain(n){
    if(!n)return '本班没有读取笔记'
    const base=n.base==='empty'?'旧版未记录':n.checked?'旧版已验 01–04':'旧版猜测来自 01、02'
    return base+(n.extra?' · 新版已验 05、06':'')
  }
  function read(book){
    return book.route==='copy'?book.copy:book.route==='link'?book.note:null
  }
  function run(book,key,n){
    const note=read(book)
    const rows=batches[key].map(([id,desk,up])=>{
      const raw=key==='new'?!up:up
      const extra=key==='new'&&note?.extra
      const flip=extra?!up:note?.base==='desk'?desk==='甲':note?.base==='dot'?up:false
      return {id,desk,up,flip,raw,out:raw!==flip}
    })
    let applied=note?.base&&note.base!=='empty'?words[note.base]:'没找到适用口诀，保留原样'
    if(key==='new'&&note?.extra)applied='乙台新版只翻白点朝下的片'
    return {n,key,rows,checked:false,path:pathName[book.route],applied,seen:rule(note),basis:explain(note),extra:!!note?.extra}
  }
  const count=t=>t.rows.filter(r=>!r.out).length
  const receipt=t=>`第 ${t.n} 班 · ${version[t.key]}`
  const tally=t=>`入库 2/2 · ${t.checked?'方向合格 '+count(t)+'/2':'朝向待验'}`
  const replayLine=t=>`<b>${receipt(t)}</b>　${tally(t)}<br>${t.path}，执行「${t.applied}」。${t.rows.map(r=>r.id+' '+r.desk+'台'+dot(r.up)+'，底图'+orientation(r.raw)+'，'+action(r.flip)+'，成品'+orientation(r.out)).join('。')}。`
  function audit(t){
    const [first,second]=t.rows
    const wrong=t.rows.filter(r=>r.out).map(r=>r.id)
    const result=wrong.length?`${wrong.join('、')} 反了。两张都已入库，验片过了 ${count(t)} 张。`:'两张都过了。'
    if(t.key==='old'){
      return `<p>${result} 01 和 03 同在甲台，一张需翻、一张不翻。02 和 04 在乙台也相反。四张里，底图朝左的恰好都是白点朝上的片。<strong>机台号不能单独决定翻不翻。</strong></p>`
    }
    return `<p>${result} 把 05 跟 04 比，都是乙台朝上，底图却从向左变成${orientation(first.raw)}。06 和 02 同为乙台朝下，底图从向右变成${orientation(second.raw)}。<strong>新版的两张都与旧版相反。</strong> 这两张不足以推翻旧机的验片单。</p>`
  }
  function trial(s){
    const t=s.trials[s.trials.length-1]
    const prev=s.trials.slice(0,-1).reverse().find(x=>x.key===t.key)
    return `<div class="am-slip">
      <h3 class="am-land" tabindex="-1" data-am-head>${receipt(t)}</h3>
      <div class="am-read"><span>${t.path}</span><b>${t.applied}</b></div>
      <p class="am-small">本班读到「${t.seen}」。${t.basis}。${t.key==='new'&&!t.extra?' 没有新版例外，仍按原先的办法处理。':''}</p>
      ${pair(t.rows,t.checked)}
      <div class="am-land am-total" tabindex="-1" data-am-verdict>${tally(t)}</div>
      ${t.checked?audit(t):`<p>两份回执都写着「入库成功」。它们够不够给口诀盖章？</p>${btn('inspect','调出两张底图和成品验片','ft-primary')}`}
      ${prev&&t.checked?`<div class="am-compare">上次扫同一对片<br>${replayLine(prev)}</div>`:''}
    </div>`
  }
  function paper(s){
    const t=s.trials[s.trials.length-1],b=s.book,n=b.note
    const known=t.key==='old'?n.checked:n.extra
    const copied=b.route==='copy'&&JSON.stringify(b.copy)===JSON.stringify(n)
    const empty=n.base==='empty'&&!n.extra
    const explained=b.route==='copy'?'每次读这份抄件，不再找笔记。'
      :b.route==='link'?(empty?'链接能打开，但笔记里还没有口诀。':'每次打开当时的笔记，不抄正文。')
      :empty?'目前没有口诀，启动页也没有入口。':'笔记还在原处，开工时不查它。'
    return `<h3>下一班开工前</h3>
      <p>可先修笔记，也可以先改入口。改完再扫一次，刚才那班的记录留在上面。</p>
      <div class="am-sheet">
        <div class="am-ledger">
          <div><b>① 验片单</b>独立存档</div>
          <div>01、02 样片${s.trials.some(x=>x.key==='old'&&x.checked)?' · 03、04 旧版':''}${s.trials.some(x=>x.key==='new'&&x.checked)?' · 05、06 新版':''}</div>
        </div>
        <div class="am-ledger">
          <div><b>② 笔记</b>按需查阅</div>
          <div><strong data-am-note>${rule(n)}</strong><span class="am-small">${explain(n)}</span>
            ${btn('write',known?'本版已记入笔记':t.key==='old'?'用 01–04 修订旧版口诀':'为 05、06 补新版例外','',known)}
          </div>
        </div>
        <div class="am-ledger">
          <div><b>③ 启动页</b>每班先读</div>
          <div><strong data-am-door>${b.route==='copy'?'抄件 · '+rule(b.copy):b.route==='link'?'链接 · 打开笔记':'空白'}</strong>
            <span class="am-small">${explained}${b.route==='copy'?' '+explain(b.copy)+'。':''}</span>
            <div class="ft-actions">
              ${btn('copy','抄下当前笔记','',copied||(!n.extra&&n.base==='empty'))}
              ${btn('link','只留链接','',b.route==='link')}
              ${btn('off','撤掉入口','',b.route==='off')}
            </div>
          </div>
        </div>
        <div class="am-undo">${btn('undo','撤回上次编辑','ft-text',!s.undo.length)}</div>
      </div>`
  }
  function record(s){
    const left=s.trials.slice(0,-1)
    return left.length?`<details class="am-archive"><summary>回看前 ${left.length} 班的原记录</summary>${left.reverse().map(t=>`<p>${replayLine(t)}<br>当时读到「${t.seen}」。${t.basis}。</p>`).join('')}</details>`:''
  }
  function renderLab(s){
    return `${trial(s)}
      <div data-am-record>${record(s)}</div>
      <div data-am-paper>${s.trials.at(-1).checked?paper(s):''}</div>
      <div data-am-msg role="status" aria-atomic="true"></div>
      ${s.trials.at(-1).checked?`<div class="am-repeat">
        <p>每次验片后，可以修本版的口诀。再扫旧片看修正是否生效，或试试换了导片器的乙台。</p>
        <div class="ft-actions">${btn('old','再扫旧版 03、04','ft-primary')}${btn('new','试乙台新版 05、06')}</div>
      </div>`:''}
      ${btn('reset','清空本次推演，回到两张样片','ft-reset')}`
  }

  function memory(){
    return `<section id="am-replay">
      <h2>两次成功，可能只验证了一件小事</h2>
      <p>验片员能从底图判断应不应该翻。入库程序只能证明文件收到了。把两个回执合并、再写成周报，仍然没有一条关于方向的新证据。</p>
      <p>Anthropic 在 2026 年 11 月讨论的 <strong>Agent 记忆</strong>，指从工作或交流中获得，跨会话保留，以后还能读到的经验。写一句口诀，其实在预测未来还会遇到什么。训练改权重、在这轮对话里学会一件事、为把同一任务做完而压缩旧对话，都在这篇文章的定义以外。</p>
      <h3>给了标准答案，还差哪一步？</h3>
      <p>CL-Bench 1.0 的一组数据库问答，每题另开会话，共用一个记忆目录。答完会告知正确答案。就像有人验了片，这才有机会把猜测和结果分开。</p>
      <dl class="am-steps">
        <div><dt>Sonnet 4.6</dt><dd>写下出错的几种猜测，散在不同文件里，没去验证。</dd></div>
        <div><dt>Opus 4.7</dt><dd>集中到一份文档，开始区分已核实和未确认。</dd></div>
        <div><dt>Sonnet 5</dt><dd>核分后标记答案，答错会另写更正。</dd></div>
        <div><dt>Opus 5</dt><dd>在这组模型中先把检验结果写回规则。大多数条目能读到依据、往例和容易踩的坑。</dd></div>
        <div><dt>两款 5.5</dt><dd>Opus 和 Sonnet 也能做到。带记忆时得分与 Opus 5 相近，无记忆时起点略高。</dd></div>
      </dl>
      <p>试着分开两种干预。<strong>提醒去读和检验</strong>，让 Sonnet 4.6 的这项分数接近翻倍。没有提醒时，它答题前读笔记的比例不到一半，Sonnet 5 则有九成。<strong>限定只能记失败</strong>，却让 Opus 4.7 和 Opus 5 失去了大部分记忆增益。增益缩水，仍不能断言分数低于完全不用记忆。</p>
      <p>如果只留反片，合格但能排除一种猜测的样本也会被丢掉。这是本站对那条限制的一个解释。原文没有把模型表现归因到某一条丢失的记录。</p>
      <p class="ft-source">${here('s2-2','什么算记忆')}　${here('s2-3','图 3、5 · 数据库问答和两种干预')}　${here('s3-1','实验口径与未公开的绝对分数')}</p>

      <h3>一本很勤快的错账</h3>
      <p>作者还比较了两次长程游戏记录。约一万步时各看一次。Sonnet 3.7 连屏幕上随时可见的余额、位置也记，状态一直在变。它一度连着 17 步建了 6 个文件、删了 9 个，游戏一步未动。</p>
      <div class="am-runs">
        <p><b>Sonnet 3.7</b>225 个目录里有 413 个文件。拿到 1 枚徽章。</p>
        <p><b>Fable 5</b>2 个目录里有 9 个文件，另加顶层的 <code>global.md</code>。拿到 4 枚徽章。</p>
      </div>
      <p>后者重点留目标、路线和自己试过的办法。Opus 5.5 也随进度改短笔记，并完成了游戏。<strong>模型不同，前两者各看一次运行。</strong>没有证据表明把文件删到九个就会进步。</p>
      <p>在另一段过山记录中，一条笔记把入口旁的地标记到出口一侧。助手误以为已过山，导航还漏掉一处只能下去的落差。回到原路后，它给自己找了个解释，猜是走过头了。</p>
      <dl class="am-steps am-routes">
        <div><dt>照旧笔记走</dt><dd>同一趟掉回原路三次。第三次想停，系统催它继续，最后折回前一座城。</dd></div>
        <div><dt>不带记忆</dt><dd>这趟也没能过山。清空笔记并没有补上缺失的方向。</dd></div>
        <div><dt>核过再走</dt><dd>拿原始会话对地标，改了方位，再次进入山洞，最后到了下一座城。</dd></div>
      </dl>
      <p>会话之间回看经历、重整记忆，作者称为 <strong>Dreaming</strong>。这里改对了一条笔记。导航仍然缺一个观察，三次跌落也只发生在同一条轨迹里。</p>
      <p class="ft-source">${here('s3-2','图 4、6–8 · 轨迹索引')}　${here('s3-1','两组游戏记录的样本边界')}</p>
    </section>`
  }
  function injected(){
    return `<section id="am-shelf">
      <h2>过去怎么说，下一班又会读到什么？</h2>
      <p>验片单能留住当时的证据。一条笔记把多次观察整理成可用的规则。启动页再决定每个新会话一开始能看见什么。这三处记录有不同的更改时机。</p>
      <p>把细节留在下面，顶层放链接，可以减少重复抄写。代价是多走一步，还可能遇到断链。把整条写进启动页，能免去查找，也会把过期的那句话带进每一班。演练约定助手照着念，真实模型即使看到了也未必遵循。</p>
      <p>文中的 Claude Code 只加载 <code>MEMORY.md</code> 开头的 <strong>200 行或 25 KB</strong>，让它充当索引。这个产品例子没有给出别的团队应该截在哪里。加载要占 Token，指令太长还可能降低遵循度。</p>
      <p>现场记下新设备编号，下一次马上能查，代价是打断手头的工作。把核对留给后台，能跨班找矛盾，但下一班可能比更正先到。原文把整理频次留作开放问题，提出可按易变程度或访问频率安排，持续重查所有笔记也要付费。</p>
      <p class="ft-source">${here('s2-1','记忆的读写路径')}　${here('s2-4','图 13 · 启动与按需读取')}　<a href="#learn/2/3/sec-3-6">工程 §3.6 · 检查更正是否生效</a></p>
    </section>`
  }
  function bars(){
    const bar=(k,n,kind)=>`<div class="am-bar"><span>${k}</span><span aria-hidden="true"><i class="am-${kind}" style="width:${n}%"></i></span><b>${n}%</b></div>`
    return `<figure class="am-chart">
      <div class="am-axes"><b>Stainless · 25 题的评分项得分</b><span>满刻度 100%</span></div>
      ${bar('只搜原件',53,'search')}
      <div class="am-axis">整理 2 次会话后</div>
      ${bar('只用 Wiki',13,'wiki')}${bar('Wiki ＋ 搜索',54,'both')}
      <div class="am-axis">整理 128 次会话后</div>
      ${bar('只用 Wiki',48,'wiki')}${bar('Wiki ＋ 搜索',61,'both')}
      <figcaption>据图 10 前后正文重绘。只搜原件是独立基线。两组只画报告的端点，未推算中间变化。百分比按评分项汇总，不能换算成完整答对了多少题。</figcaption>
    </figure>`
  }
  function wiki(){
    return `<section id="am-wiki">
      <h2>花了 128 次会话，还要不要留搜索？</h2>
      <p>如果经验多到一条链接指不完，后台也能把零散材料改写成互相链接的 Wiki 页面。Stainless 的内部资料约 35 万份、4.2 亿 Token。Opus 5 通过共享日志接续工作，一轮轮加页、查出处、合并和修订。</p>
      ${bars()}
      <p>把搜索<strong>换成</strong>成熟的 Wiki，48% 比 53% 低 5 个百分点。给搜索<strong>加上</strong>这份 Wiki，61% 又高出纯搜索 8 个百分点。要问继续整理的收益，则拿组合自己的早期得分 54% 比，差 7 个百分点。</p>
      <p>原文还报告组合每题约省 2 万 Token。那是这批题的观测。换一批经常改版的文件，哪怕每个月查同样多次，维护 Wiki 还划算吗？</p>
      <div class="am-bill">
        <div class="am-params">
          <label>每期建库和维护
            <select data-am-budget>
              <option value="100">100 万 Token</option><option value="400" selected>400 万 Token</option><option value="1000">1,000 万 Token</option>
            </select>
          </label>
          <label>本期先查 Wiki 几次
            <select data-am-queries>
              <option value="25" selected>25 次</option><option value="200">200 次</option><option value="300">300 次</option><option value="500">500 次</option>
            </select>
          </label>
          <label><span>查到现行页，每次省 <b data-am-saving-label>2 万</b> Token</span>
            <input data-am-saving type="range" min="0" max="40" step="1" value="20">
          </label>
          <label><span>资料过期，回头重查原件 <b data-am-stale-label>0</b> 次</span>
            <input data-am-stale type="range" min="0" max="25" step="1" value="0">
          </label>
        </div>
        <p class="ft-note">本站假设发现过期后回到纯搜索，这一次没有节约，还白读了 1 万 Token。只比较与全用搜索相差的 Token 数，不按价格折算，也不代表答对率。原文未披露 128 次会话的总投入。</p>
        <div role="status" aria-atomic="true" data-am-balance>${balance(400,25)}</div>
        ${btn('bill','恢复试算','ft-reset')}
      </div>
      <p>如果只要从一份文档找一句，就该重测上面的节省假设。Harvey LAB 有一项任务，多数评分项查一份文件就能满足，Wiki 没显出明确优势。另有一项任务，整理出的 Wiki 比原文件还大。</p>
      <p>相反，在另一组<strong>并购资料的 24 道题</strong>中，跨文档整合、判断或计算的那部分题目，查 Wiki 得 87%，纯搜索 73%。这是图 11 左侧红、橙两组的对照。原文没给出这部分的确切题数，也没说全套平均有 87%。</p>
      <p class="ft-source">${here('s3-1','图 10–12 · 原始得分、题目与限制')}　${here('s6','构库总投入为何算不出')}　<a href="#learn/1/7/sec-7-4">产品 §7.4 · 何时值得整理</a></p>

      <h3>找得到页面，还要看里面少了什么</h3>
      <p>Harvey LAB 的收购合同任务，简报要准确描述条款。多名助手同时写一张总表，有的原句被概括掉，有的内容被后写的人覆盖。团队从失败反推构库指令，改成一份合同一页，每页由一个助手负责，逐字引条款，再重建。</p>
      <figure class="am-facts">
        ${[['共享表',41],['分合同重建',57]].map(([name,n])=>`<div>
          <p>${name}<b>${n} / 57 条</b></p>
          <div aria-hidden="true">${Array.from({length:57},(_,i)=>i<n?'<i></i>':'<i class="am-hole"></i>').join('')}</div>
        </div>`).join('')}
        <figcaption>图 14 图注数的是写进 Wiki 的受评合同事实。实格留存，空格遗漏，按数量排列，不代表具体条款。正文另说简报满足评分要求的比例从 72% 升到 100%。</figcaption>
      </figure>
      <p>多保住 16 条，不能把它们都记在某一项改动名下。再看图 15，作者描述一次 LAB 巡检，把指向同一缺页的 9 条链接改指这份文档的已有页，另添 3 页，其中一页是索引。没有下游新分数，也不能把这些页面加进合同事实的分母。</p>
      <p class="ft-source">${here('s2-4','图 14、15 · 重建与再巡检')}　${here('s3-2','原文图表逐项索引')}</p>
    </section>`
  }
  // Calculate with integer thousands. A stale lookup loses both its expected
  // benefit and the work already spent on opening the outdated page.
  function balance(b,q,unit=20,lost=0){
    const avoided=(q-lost)*unit,spent=10*(b+lost),remain=avoided-spent
    const span=Math.max(avoided,spent)
    const safe=Math.floor((q*unit-10*b)/(unit+10))
    const costLine=`读到现行页 ${q-lost} 次 × ${unit/10} 万，合计省 ${avoided/10} 万。建库维护 ${b} 万，过期白读 ${lost} 万。`
    const breakEven=!unit?'每次都没节省，增加查询量也无法摊回本期投入。':
      `若不再遇到旧页，至少要用到 ${Math.ceil(spent/unit)} 次现行页才抵消本期投入。`+
      (safe<0?' 即使全部命中现行页，这批查询也不够。':
        ` 这 ${q} 次里，最多允许 ${safe} 次过期才不多用 Token。${lost>safe?'本期超过了这个数。':''}`)
    return `<b>${remain<0?'比纯搜索多用 '+(-remain/10)+' 万':remain>0?'比纯搜索节省 '+remain/10+' 万':'收支相抵，净省 0'} Token</b>
      <div class="am-costs" aria-hidden="true"><span>少读</span><div><i style="width:${100*avoided/span}%"></i></div>
        <span>投入</span><div><i style="width:${100*spent/span}%"></i></div></div>
      <p>${costLine}</p><p>${breakEven}${q===25?' 此处 25 次是自定查询量，原评测的 25 题不能证明实际用量。':''}</p>`
  }

  const fixes={
    pages:'各写自己的页，按原来的题名稿重放',
    title:'提交时逐字抄全题，保持写入方式',
    index:'把入口接回已有页，保留页内原文'
  }
  const sheets=['原卡','提交','入库','索引']
  const issues=[
    {season:'春',fault:'pages',quote:[1,2],turn:1,book:['海堤','起雾','天晴'],
      alt:['乙先存，甲后存，两份仍从空表起写','两条全题都还在，甲的入口指向空页','乙晚一分钟保存，仍交出原来那张表'],
      change:'全题都在，甲的入口落空，只需重接索引。换保存次序只能换掉被覆盖的人，各用一张空表时，晚交也会覆盖。'},
    {season:'夏',fault:'index',quote:[2,3],turn:2,book:['群岛','离岸','靠港'],
      alt:['甲的全题还在，入口错指另一个空页','乙的回执迟到，甲的入口仍打不开','入口接回了甲页，提交和页内都缺副题'],
      change:'接上以后才发现，甲从提交时就只抄了主标题。这时要补录。回执时刻和指错哪张空页都不改变原来的断链。'},
    {season:'秋',fault:'title',quote:[0,1],turn:0,book:['晚钟','城南','城北'],
      alt:['两条都提交全题，乙存完后甲从总表消失','甲的提交仍缺副题，两人改在不同日交','索引换过一版，依然能打开那条短题'],
      change:'甲已经提交全题，消失在乙保存之后，要隔开写入。更换入口或错开日期，都补不回没交过的副题。'}
  ]
  const faults={
    pages:'甲、乙各从空表起写。甲保存后全题还在，乙拿自己的整表替换它，甲随即消失。要隔开写入，也可以另做按条目合并并验证。',
    title:'甲的原卡有副题，提交时就已省掉，只留下主标题。后面把这段短题原样保存，重连入口不会多出字。',
    index:'入库后甲的全题还在原页，目录却指到一张不存在的页。原文保留，改链接就够了。'
  }
  function play(item,fix){
    const [main,a,b]=item.book
    const full=[main+' · '+a,main+' · '+b]
    const split=item.fault!=='pages'||fix==='pages'
    const broken=item.fault==='index'&&fix!=='index'
    const short=item.fault==='title'&&fix!=='title'
    const submitted=[short?main:full[0],full[1]]
    const stored=split?submitted.slice():[null,submitted[1]]
    const found=stored.map((title,i)=>i===0&&broken?null:title)
    const labels=[
      `甲《${full[0]}》。乙《${full[1]}》。`,
      `甲交《${submitted[0]}》，乙交《${submitted[1]}》。`+(split?'分别写 A 页和 B 页。':'各从同一张空白总表起稿，整页保存。'),
      split?`A 页《${stored[0]}》，B 页《${stored[1]}》。`:`甲存后，总表有《${submitted[0]}》。乙存后，总表只剩《${stored[1]}》。`,
      broken?'甲指向缺失的 A0 页，乙指向 B 页。':split?'甲指向 A 页，乙指向 B 页。两个入口都能打开。':'两条入口都指向现存总表，用各自的编号取行。'
    ]
    return {labels,found,full,ok:found.filter((name,i)=>name===full[i]).length,why:broken?'甲的入口落空':short?'甲缺少副题':!split?'表内找不到甲':'两条都能核回原卡'}
  }
  const option=(name,key,label)=>`<label><input type="radio" name="am-${name}" value="${key}" data-am-choice="${name}"><span>${label}</span></label>`
  function sheet(item){
    const {labels,full}=play(item)
    return `<p><b>${item.season}刊 · 完整题名 1/2</b><br>甲、乙都收到「保存成功」。按目录只能核回乙的《${full[1]}》。</p>
      <p>调出四联，选中能夹住<strong>第一次出错</strong>的相邻两联，一联是出错前，一联是出错后。</p>
      <div class="am-cites">${labels.map((label,i)=>`<button type="button" data-am-cite="${i}" aria-pressed="false"><b>${sheets[i]}</b><span>${label}</span><small>引用</small></button>`).join('')}</div>
      <div role="status" class="am-small" data-am-count>尚未引用</div>
      <fieldset class="am-choice"><legend>用同一批稿件重做，只改一处</legend>
        ${Object.entries(fixes).map(([key,label])=>option('fix',key,label)).join('')}
      </fieldset>
      <fieldset class="am-choice"><legend>下一批要是换了哪条记录，你就得改修别处？</legend>
        ${item.alt.map((label,i)=>option('turn',String(i),label)).join('')}
      </fieldset>
      <div class="ft-actions">${btn('test','按我的判断重放','ft-primary')}${btn('clear','重新答本期','ft-reset')}</div>
      <div data-am-out></div>`
  }
  function verdict(item,cites,fix,turn){
    const missing=[]
    if(cites.length!==2)missing.push('引用两联')
    if(!fix)missing.push('选一处改动')
    if(turn===null)missing.push('选出会让你改判的变化')
    if(missing.length)return `<p>还需${missing.join('、')}。暂未重放。</p>`
    const evidence=cites.every((x,i)=>x===item.quote[i])
    const reverse=Number(turn)===item.turn
    const proof=item.quote.map(x=>sheets[x]).join('和')
    const skipped=sheets.slice(cites[0]+1,cites[1])
    const actual=play(item,fix)
    const outcome=actual.ok===2
    if(!outcome||!evidence||!reverse){
      const original=play(item)
      const changed=actual.labels.flatMap((v,i)=>v===original.labels[i]?[]:[sheets[i]])
      const effect=changed.length?'这次改了'+changed.join('、')+'联。':'你选的动作没有改变任何一联。'
      const hint=skipped.length?'中间跳过了'+skipped.join('、')+'，分不清是哪一步丢的。':
        cites[0]<item.quote[0]?'再往后核一联。前一联的内容在后一联还找得到吗？':'回到更早一联。偏差会不会在那时已经出现？'
      return `<b>${outcome?'修好了，这份解释还要再核':'改了这一处，仍缺一条'}</b>
        <p>重放后 ${actual.ok}/2。${effect}再查目录，${actual.why}。${outcome?'':'乙的完整题名仍在。'}</p>
        <p>${evidence?'两联能定位。':'引用没夹住第一次偏差。'+hint}</p>
        <p>${reverse?'改判有据。':'这条变化仍要修原处。对照改动前后，第一次偏差发生的位置变了吗？'}</p>`
    }
    return `<b>判断、引证和改判条件都能成立</b>
      <p><strong>重放后 ${actual.ok}/2。</strong>${actual.why}。${faults[item.fault]}</p>
      <p><strong>两联能定位。</strong> 本期要对读${proof}两联。</p>
      <p><strong>改判有据。</strong> ${item.change}</p>`
  }
  function transfer(){
    return `<section id="am-catalog">
      <h2>两份稿都存了，目录为什么只认一份？</h2>
      <p>换到馆刊编辑部。每期两篇同名小稿，各有副题。编辑从目录按编号找稿，只有主、副题都与原卡一致才算找齐。先存甲，再存乙。每期只埋了一处故障。</p>
      <div class="am-transfer">
        <div class="ft-actions" role="group" aria-label="换一期独立查验">${issues.map((x,i)=>`<button type="button" data-am-issue="${i}" aria-pressed="${i===0}">${x.season}刊</button>`).join('')}</div>
        <div data-am-board>${sheet(issues[0])}</div>
      </div>
      <p class="ft-note">本站模拟。每期可单独重做，换刊时保留已引的记录和判断。现实中可能多处一起坏，修完还要按完整题名再查。</p>

      <h3>遇到下一次复发</h3>
      <p>本站在 2026 年 12 月重读时，想给「回查原始记录」加一个问题。<strong>那份记录当时有能力看见什么？</strong> 如果机台从没记录方向，翻遍入库回执也无法验片。可以补一项独立检查，再把失败样本交给新版本复跑。OpenAI 的改进案例把轨迹和反馈变成可重跑的测试，再提出系统改动。</p>
      <p>还有一条界线是修改权。个人笔记可以先留待核的猜测，团队条目要知道谁能使它生效。Google Cloud 的 Knowledge Catalog 示例把删除等敏感改动交给负责人审阅，资料权限另查。更正一条笔记不会自动给它发布权。</p>
      <p>我会先用原始记录搜索作对照。只有反复跨资料查证确实更省事、旧说法在改版后能及时退出，才会继续养一份 Wiki。若新版本的助手已经会主动读、查和更正，就再做一轮去掉硬性写入规则的对照。</p>
      <p class="ft-source"><a href="#source/OAI-10/s2">OAI-10 · 从轨迹到回归</a>　<a href="#source/Goog-05/s2">Goog-05 · 谁能改共享条目</a>　<a href="#learn/0/3/sec-3-4">全景 §3.4 · 为建议保留适用条件</a>　${here('s9','重读与跨厂对照')}</p>
    </section>`
  }

  function mount(host){
    const one=q=>host.querySelector(q)
    const lab=one('[data-am-lab]')
    const state={book:blank(),trials:[],undo:[]}
    const land=node=>{
      node.setAttribute('tabindex','-1')
      node.classList.add('am-land')
      node.focus({preventScroll:true})
      node.scrollIntoView({block:node.matches('[data-am-head],[data-am-out]')?'start':'nearest'})
    }
    const reset=()=>{
      state.book=blank()
      state.trials=[]
      state.undo=[]
      lab.replaceChildren()
      for(const b of host.querySelectorAll('.am-begin button'))b.removeAttribute('aria-pressed')
    }
    const showTrial=key=>{
      state.trials.push(run(state.book,key,state.trials.length+1))
      lab.innerHTML=renderLab(state)
      land(one('[data-am-head]'))
    }
    function startWith(key){
      reset()
      if(key!=='empty'){
        state.book.note.base=key
        state.book.copy={...state.book.note}
        state.book.route='copy'
      }
      for(const b of host.querySelectorAll('.am-begin button'))b.setAttribute('aria-pressed',String(b.dataset.am===key))
      showTrial('old')
    }
    function edit(key){
      const t=state.trials.at(-1)
      if(!t?.checked)return
      const b=state.book
      let msg
      if(key==='undo'){
        if(!state.undo.length)return
        state.book=state.undo.pop()
        msg='撤回了一次编辑。已完成的验片不变。'
      }else{
        if(key==='write'&&(t.key==='new'?b.note.extra:b.note.checked))return
        if(key==='off'&&b.route==='off'||key==='link'&&b.route==='link')return
        if(key==='copy'&&(!b.note.extra&&b.note.base==='empty'||b.route==='copy'&&JSON.stringify(b.copy)===JSON.stringify(b.note)))return
        state.undo.push({note:{...b.note},copy:b.copy&&{...b.copy},route:b.route})
        if(key==='write'){
          if(t.key==='new'){
            b.note.extra=true
            msg='已补乙台新版例外，旧版记录没改。'
          }else{
            b.note.base='dot'
            b.note.checked=true
            msg='已据 01–04 修订旧版笔记。'
          }
          msg+=b.route==='copy'?'启动页仍用上次抄件。':b.route==='off'?'还没有启动入口。':'下次会沿链接打开笔记。'
        }else{
          b.route=key
          b.copy=key==='copy'?{...b.note}:null
          msg=key==='off'?'入口已撤，笔记保留。':key==='link'?'已把入口改成链接。':'刚抄下当前这份笔记。'
        }
      }
      const board=one('[data-am-paper]')
      board.innerHTML=paper(state)
      const now=state.book
      const notice=one('[data-am-msg]')
      notice.textContent=msg+' 现有入口为「'+pathName[now.route]+'」，可读口诀为「'+rule(read(now))+'」。'
      const target=one('[data-am="'+key+'"]')
      if(target&&!target.disabled)target.focus()
      else land(key==='write'?one('[data-am-note]'):one('[data-am-door]'))
    }
    function bill(clear){
      const b=one('[data-am-budget]'),q=one('[data-am-queries]')
      const unit=one('[data-am-saving]'),lost=one('[data-am-stale]')
      if(clear){b.value='400';q.value='25';unit.value='20';lost.value='0'}
      if(!b.value||!q.value)return
      lost.max=q.value
      if(+lost.value>+q.value)lost.value=q.value
      const amount=Number(unit.value)/10+' 万'
      one('[data-am-saving-label]').textContent=amount
      one('[data-am-stale-label]').textContent=lost.value
      unit.setAttribute('aria-valuetext',amount+' Token')
      lost.setAttribute('aria-valuetext',lost.value+' 次')
      one('[data-am-balance]').innerHTML=balance(+b.value,+q.value,+unit.value,+lost.value)
    }

    let index=0
    const boards=[one('[data-am-board]')]
    const active=()=>boards[index]
    const refs=()=>[...active().querySelectorAll('[data-am-cite][aria-pressed=true]')].map(b=>Number(b.dataset.amCite))
    const clearOut=()=>active().querySelector('[data-am-out]').replaceChildren()
    function chooseIssue(i){
      if(index===i||!issues[i])return
      if(!boards[i]){
        const el=host.ownerDocument.createElement('div')
        el.dataset.amBoard=''
        el.innerHTML=sheet(issues[i])
        boards[i]=el
      }
      active().replaceWith(boards[i])
      index=i
      for(const b of host.querySelectorAll('[data-am-issue]'))b.setAttribute('aria-pressed',String(+b.dataset.amIssue===i))
    }
    function cite(b){
      const picked=b.getAttribute('aria-pressed')==='true'
      const countNode=one('[data-am-count]')
      if(!picked&&refs().length===2){
        countNode.textContent='已引两联。再点一张已引的记录即可撤下。'
        return
      }
      clearOut()
      b.setAttribute('aria-pressed',String(!picked))
      b.querySelector('small').textContent=picked?'引用':'已引'
      countNode.textContent=refs().length?'已引用'+refs().map(i=>sheets[i]).join('、')+'。再点可撤下。':'尚未引用'
    }
    function review(){
      const selected=name=>active().querySelector('[data-am-choice="'+name+'"]:checked')?.value??null
      const out=one('[data-am-out]')
      out.innerHTML=verdict(issues[index],refs(),selected('fix'),selected('turn'))
      land(out)
    }
    bill(false)
    host.addEventListener('input',e=>{
      if(e.target.matches('[data-am-saving],[data-am-stale]'))bill(false)
    })
    host.addEventListener('change',e=>{
      if(e.target.matches('[data-am-budget],[data-am-queries]'))bill(false)
      else if(e.target.matches('[data-am-choice]'))clearOut()
    })
    host.addEventListener('click',e=>{
      const b=e.target.closest('button')
      if(!b||b.disabled)return
      if(b.hasAttribute('data-am-issue')){chooseIssue(+b.dataset.amIssue);return}
      if(b.hasAttribute('data-am-cite')){cite(b);return}
      const key=b.dataset.am
      if(['desk','dot','empty'].includes(key))startWith(key)
      else if(key==='reset'){reset();one('[data-am="desk"]').focus()}
      else if(key==='inspect'){
        const t=state.trials.at(-1)
        if(!t||t.checked)return
        t.checked=true
        const wasOpen=!!one('.am-archive')?.open
        lab.innerHTML=renderLab(state)
        if(wasOpen)one('.am-archive').open=true
        land(one('[data-am-verdict]'))
      }
      else if(['write','link','copy','off','undo'].includes(key))edit(key)
      else if((key==='old'||key==='new')&&state.trials.at(-1)?.checked)showTrial(key)
      else if(key==='bill')bill(true)
      else if(key==='test')review()
      else if(key==='clear'){
        active().innerHTML=sheet(issues[index])
        one('[data-am-cite="0"]').focus()
      }
    })
  }

  window.studyFeatures['Anth-24']={
    title:'写进笔记的错，下一班还会再犯吗？',
    menu:[['experiment','底片验收'],['am-replay','什么算验证'],['am-shelf','启动时读哪份'],['am-wiki','Wiki 和搜索'],['am-catalog','馆刊缺了一篇']],
    render(){return start()+memory()+injected()+wiki()+transfer()},
    mount
  }
})()
