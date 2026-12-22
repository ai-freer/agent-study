;(()=>{
  'use strict'
  const menu=[
    ['experiment','追一份文件'],['sc-scale','一天拿多少份'],
    ['sc-clock','能早几秒交班'],['sc-booth','哪一版能放映'],['sc-ferry','离岸前装什么']
  ]
  const btn=(k,t,cls='',extra='')=>`<button type="button" data-scn="${k}" class="${cls}" ${extra}>${t}</button>`
  const actions=(...buttons)=>`<div class="ft-actions scn-actions">${buttons.join('')}</div>`
  const choose=(key,t,items)=>`<label class="scn-field"><span>${t}</span><select id="scn-${key}">${Object.entries(items).map(([v,s])=>`<option value="${v}">${s}</option>`).join('')}</select></label>`
  const out=(key,body='')=>`<div data-scn-view="${key}">${body}</div>`
  const live=k=>`<div class="scn-live" role="status" aria-atomic="true" data-scn-live="${k}"></div>`
  const archive=(k,t)=>`<details class="scn-log" data-scn-journal="${k}"><summary>${t}</summary>${out(k+'History','<p>还没有记录。</p>')}</details>`
  const feedback=(k,lead,text)=>`<div class="scn-answer"><strong tabindex="-1" aria-describedby="scn-${k}-why">${lead}</strong><div id="scn-${k}-why">${text}</div></div>`
  const local=(k,title)=>`<a href="#source/Anth-20/${k}">${title}</a>`
  const links=(...arr)=>`<p class="ft-source scn-links">${arr.join('　')}</p>`
  const sizes=[[2000,1125],[2560,1440],[2560,825],[2560,1996],[2560,1145],[2560,1440],[2560,3122]]
  const original=(n,title)=>`<button type="button" class="ft-text scn-open" data-exhibit="${n}" aria-haspopup="dialog">${title} <span aria-hidden="true">⤢</span></button>`
  const fig=(n,title,alt,caption)=>`<figure class="scn-source">
    <img loading="lazy" width="${sizes[n][0]}" height="${sizes[n][1]}" src="local-media/Anth-20/20-0${n}.webp" alt="${alt}">
    <figcaption>${original(n,'放大 '+title)}　${caption}</figcaption></figure>`
  const copy=x=>JSON.parse(JSON.stringify(x))
  const paths={
    app:['src/app.rs','src','app'],legacy:['src/legacy.rs','src',null],
    guide:['docs/guide.md','docs','guide'],build:['tools/build.sh','tools','build']
  }
  const objNames={
    root:'根目录 · 5c0e…d1a9',src:'src/ · 77f0…e9b4',docs:'docs/（示意）',tools:'tools/（示意）',
    app:'app.rs · c5d2…0e77',guide:'guide.md · 3e1f…a2c4',build:'build.sh · 9b07…5d18'
  }
  const stations={ci:'CI 节点',compute:'计算节点',dev:'开发机'}
  const fileChoices=Object.fromEntries(Object.entries(paths).map(([k,[path]])=>[k,path]))
  const initialRead=()=>({
    file:'app',station:'ci',online:true,regional:['src','guide'],nodes:{ci:['root'],compute:['root']},
    local:{ci:[],compute:[],dev:[]},last:null,log:[]
  })
  // One visit is one object. A blocked visit never populates any cache.
  function getObject(s,id){
    const local=s.local[s.station],node=s.nodes[s.station],steps=[]
    const finish=(where,copyTo)=>{
      for(const cache of copyTo)cache.push(id)
      steps.push(where)
      return {id,steps,ok:true}
    }
    if(local.includes(id))return finish('本地有',[])
    steps.push('本地缺')
    if(node){
      if(node.includes(id))return finish('节点有',[local])
      steps.push('节点缺')
    }
    if(!s.online)return {id,steps:[...steps,'区域停用'],ok:false}
    const copies=node?[node,local]:[local]
    if(s.regional.includes(id))return finish('区域有',copies)
    steps.push('区域缺')
    return finish('服务端给回',[s.regional,...copies])
  }
  function request(s,method){
    const [path,folder,blob]=paths[s.file]
    const r={path,station:s.station,online:s.online,method,steps:[],fileRead:false}
    const target=stations[s.station]+' · '+path+' · 区域'+(s.online?'可用':'停用')
    if(method==='delta'){
      r.title=({app:'本次清单没列它。',legacy:'本次明确删了它。',guide:'清单记了普通文件。',build:'清单记了可执行文件。'})[s.file]
      r.reason='向 scion-server 查了这次改动，没取目录或正文。'+
        (s.file==='app'?'这张单只写相对第一父版本的变化。现在能判定它被删了吗？':
          blob?'有内容指针不等于手上有文件。':'Deleted 记录本次删除，旧版本另查。')
    }else{
      for(const id of ['root',folder,...(method==='read'&&blob?[blob]:[])]){
        const step=getObject(s,id)
        r.steps.push(step)
        if(!step.ok)break
      }
      const last=r.steps[r.steps.length-1]
      if(!last.ok){
        r.title='没能取全，停在 '+objNames[last.id]+'。'
        if(r.steps.length===1)r.title='第一项就停了，缺'+objNames[last.id]+'。'
        r.reason='区域缓存不可达。这一项没有交给上游。'+
          (r.steps.length>1?'前面拿到的对象仍在本地。':'这次没有读到任何对象。')+
          (last.id===blob?'已经有目录，仍缺文件内容。':'还没走完目录，不能按这次读取判定文件是否存在。')
      }else if(!blob){
        r.title='这个版本的 src/ 里没有 legacy.rs。'
        r.reason='读到目录即停止，没有要文件内容。改动清单也把它标成了 Deleted。'
      }else if(method==='tree'){
        r.title='目录里有 '+path+'。'
        r.reason='指向 '+objNames[blob]+'。这一次只读目录，没有请求正文。'
      }else{
        r.fileRead=true
        r.title='已读到 '+path+'。'
        r.reason=(s.file==='app'?'它没出现在改动清单里，却在这个版本的目录树上。':'这次沿目录找到的内容编号与改动清单一致。')+
          (r.steps.every(step=>step.steps.length===1)?'三项本地都有，不必再向外取。':'本次取到的对象可以留给下一次。')
      }
    }
    r.target=target
    s.last=r
    s.log.push(target+'，'+({delta:'查变更',tree:'查目录',read:'取文件'})[method]+'。'+r.title+
      r.steps.map(step=>objNames[step.id]+'（'+step.steps.join(' → ')+'）').join('。')+' '+r.reason)
  }
  function records(){
    const drawing=`<svg aria-hidden="true" class="scn-branch" width="100%" height="100%">
      <g stroke="currentColor" stroke-width="2">
        <line x1="10" y1="6" x2="10" y2="83.333%"/>
        <line x1="10" y1="16.667%" x2="82%" y2="16.667%"/>
        <line x1="10" y1="50%" x2="82%" y2="50%" stroke-dasharray="3 3"/>
        <line x1="10" y1="83.333%" x2="82%" y2="83.333%"/>
      </g><circle cx="10" cy="6" r="5"/>
      <circle cx="82%" cy="16.667%" r="5"/><circle cx="82%" cy="83.333%" r="5"/>
      <circle cx="82%" cy="50%" r="5" stroke="currentColor" stroke-width="2" fill="none"/></svg>`
    return `<figure class="scn-change">
      <div class="scn-head"><b>改动单　9f2c…7ab0</b><span>父版本　d41c…88e2</span></div>
      <div class="scn-paper">${drawing}<div>
      <div><code>docs/guide.md</code> <span>3e1f…a2c4</span></div>
      <div><code>src/legacy.rs</code> <span>已删除</span></div>
      <div><code>tools/build.sh</code> <span>9b07…5d18</span></div>
      </div></div>
      <figcaption>从附件 20-03 抄出的 file_changes 全部三行。编号缩写沿用原图。</figcaption>
    </figure>`
  }
  function inventory(s){
    const held=s.local[s.station]
    const names=held.map(id=>objNames[id].split(' · ')[0]).join('、')
    return `<p class="scn-stock"><b>${stations[s.station]}本地</b>　${held.length} 个对象${names?' · '+names:''}。区域缓存${s.online?'可用':'停用'}。</p>`
  }
  function lastRun(s){
    const r=s.last
    if(!r)return ''
    const route=r.steps.map(({id,steps,ok})=>`<li class="${ok?'':'scn-wait'}"><b>${objNames[id]}</b><div>${steps.map(t=>`<span>${t}</span>`).join('')}</div></li>`).join('')
    return feedback('fetch',r.title,`<p class="scn-sub">上次操作　${r.target}</p>${route?`<ol class="scn-hop">${route}</ol>`:''}<p>${r.reason}</p>`)+
      (r.fileRead?btn('toTiming','去原图对照'+stations[r.station]+'的检出时间','ft-text'):'')
  }
  function desk(){
    const s=initialRead()
    return `<section id="experiment">
      <h2>改动里没有 app.rs，还能拿到它吗？</h2>
      <p class="ft-intro">负责打包的同事要 <code>src/app.rs</code>。他拿到下面这张单，说这个版本可能已经把文件删了。你会先查哪儿？</p>
      <div class="scn-desk">
        ${records()}
        <div class="scn-fields">${choose('file','要查的文件',fileChoices)}${choose('station','从哪里发问',stations)}</div>
        ${actions(btn('delta','只查本次改动'),btn('tree','看所在目录'),btn('read','取这个文件','ft-primary'))}
        ${out('inventory',inventory(s))}${live('fetch')}
        ${out('route')}
        ${actions(btn('outage','停用区域缓存','','aria-pressed="false"'),btn('backToFile','返回选文件','ft-text'),btn('backRead','撤销一步','ft-text','disabled'),btn('resetRead','清空这次演练','ft-reset'))}
        ${archive('fetch','回看每条请求走过的路')}
        <p class="scn-sub">纸上推演。开局三台本地都空。两个作业节点各有根目录快照，区域预存 src/ 和指南正文。开发机不经节点。每取到一项就在沿路留一份，暂不淘汰。图里未给出的目录只标名称。</p>
      </div>
      <p>试着先停掉区域缓存，在一台还没读过文件的机器上拿它。再问同一台机器，这次改动了什么。两次都需要服务，为什么只有一次等在半路？恢复后拿齐文件，再停一次，换台机器重读。</p>
      <h3>从一条变化，找到一棵树</h3>
      <p>Anthropic 的版本控制系统叫 Scion。服务端把一次改动写进预写日志，称为 Changeset。它列出相对第一个父版本发生变化的文件，附上指向压缩内容的编号。Git 的提交则指向一棵目录树。两种方式都能保留历史。</p>
      ${fig(3,'改动单原图','Spanner 保存改动单，右下虚线框从根目录连到 src/，app.rs 指向 Cloud Storage 的 c5d2…0e77。','先看三行 file_changes，再沿虚线框找 app.rs。作者时间和可选的提交时间也在上半幅。哪一格写着合入主干的时刻？')}
      <p>沿父记录递推，就能求出某个版本的目录，或建起逐行归属、路径历史、祖先关系等索引。Scion 把这些统称为派生数据。可以预先计算，也可以有人问时再算。索引换了，客户端仍然问原来那个问题。</p>
      <p>合并时选第一父版本作比较基准，是这支团队重视主干历史的取舍。文章在 2026 年 10 月 13 日发表，15 日补记了先例，包括 Google 的 Piper、Meta Sapling 的服务端 Mononoke 和它的 Bonsai 数据模型。</p>
      ${links(local('s2-2','精读 · 改动单和派生数据'),local('s3-3','技术先例'),local('sc-booth','去核合入时间'))}
    </section>`
  }

  function scale(){
    return `<section id="sc-scale">
      <h2>一天要拿两千五百万份代码</h2>
      <p>CI 是持续集成，很多任务会先把一份代码取到工作目录，叫作检出。只想知道两版有何差异时，服务端能直接作答。真要跑程序，才有必要把读到的文件放到机器上。</p>
      ${fig(4,'两条请求路径','上方控制请求直达 scion-server。下方 CI 经过节点与区域，开发机从区域开始，只有未命中才往上取。','只看灰色上沿，所有客户端都能问历史、差异和分支。再看橙线，作业和开发机向不同的第一站取目录与内容。')}
      <p>在集群里，同一节点的作业共用 scion-daemon。它以定期快照起步，缺的对象才向本区的 scion-cache 取。区域正常却没有该对象，才向 scion-server 要。目录和内容按编号固定不变，能从缓存原样给出。客户端从根开始逐层查缺，接着取正文，不必把手上全部存货报给服务器。</p>
      <p>三层对这套对象请求用相同的 RPC 接口。团队仍规定逐层走，免得某一区域出故障，把负载一下转给整个系统共用的服务端。上面的实验在故障处暂停，恢复后可重试，原文没有规定统一的等待时间。</p>
      <h3>为什么值得改到这一层？</h3>
      <p>2026 年 5 月，Anthropic 的单一大仓平均每天合入约 2,500 次变更。作者说到 9 月每天已超过 30,000 次。主干历史接近 100 GB，单份工作副本压缩后还超过 25 GB。单是 CI，每天就有约 2,500 万次检出。</p>
      ${fig(1,'全仓日合入图','2026 年 1 至 9 月，蓝柱为 Pull requests，橙柱为 Antique 变更请求，黑线为七日均值。','9 月 9 日那根柱是 30,401 次，黑线约 1.8 万。一个点能证明当天的量，不能把这根柱子当成 9 月平均。')}
      <p>按每次 25 GB 粗算，2,500 万次就是每天 6.25 亿 GB，折成十进制约 625 PB。原文的“超过 600 PB”说的是每次全取的假设。团队早已用过浅克隆、稀疏检出、快照和数百台内部镜像。</p>
      ${fig(2,'旧检出架构','作业经 Packfile 缓存找镜像，另一路通过快照给节点预备副本。','合入越来越快，快照刚刷新就会落后。只拿部分历史又要让差异和逐行归属查询继续工作。')}
      <p>当时几乎所有调用方都是在线作业和 Agent。团队先把历史等查询做成服务，后来才有自己的客户端和对象协议。客户端只留有限缓存、铺工作文件、监控修改。服务端也不必在某一台机器上摆齐整仓，各部分可以分别扩容。</p>
      <p class="ft-note">原件第 110 行报告每层命中率超过 99%，Scion 基础设施所需 CPU 和内存约为原 Git 镜像系统的 1/200。另报的 25% 是 CI 腾出的 CPU 容量。三项的分母不同，不能从练习的几次命中反推它们。</p>
      ${links(local('s2-1','六项设计取舍'),local('s2-3','控制面与对象面'),original(0,'查看原文题图'),local('experiment','换台机器重读'))}
    </section>`
  }
  // Durations use integer tenths of a second. Multipliers are labels copied
  // from the source figure, not a quotient of rounded durations.
  const jobs={
    ci:{name:'CI 作业内检出',git:310,scn:35,ratio:'8.8',quote:'约省 195,000 机器小时／天'},
    compute:{name:'计算作业开工检出',git:1750,scn:220,ratio:'8.0',quote:'约省 85,000 机器小时／天'},
    dev:{name:'开发环境检出',git:150,scn:11,ratio:'14',quote:'未标每天节省量'}
  }
  const seconds=n=>n/10+' 秒'
  const profile=k=>{
    const t=jobs[k]
    return `<div class="scn-numbers"><div><span>Git</span><b>${seconds(t.git)}</b></div>
      <div><span>scn</span><b>${seconds(t.scn)}</b></div><div><span>原图倍率</span><b>×${t.ratio}</b></div></div>
      <p class="scn-sub">${t.name}的中位耗时。原图${t.quote}。${k==='ci'?'按显示值 31 ÷ 3.5 约为 8.86，保留图中标注的 8.8。':''}</p>`
  }
  function compare(k,review,early){
    const {git,scn,name}=jobs[k]
    const old=Math.max(git,review),now=Math.max(scn,review)
    const saved=old-now,stops=n=>n===review?'同时结束':n>review?'等检出':'等复核'
    const guess=early?'能提前':'同一刻'
    const row=(label,duration,cls)=>`<div class="scn-bar"><span>${label}</span>
      <div><i class="${cls}" style="width:${duration/old*100}%"></i></div><b>${seconds(duration)}</b></div>`
    const lead=(early===(saved>0)?'猜中了。':'再对一下。')+(saved?'交班提前 '+seconds(saved)+'。':'两边同一刻交班。')
    const reasoning=review<=scn?'复核在两次检出结束时都已做完，节省的时间全部带到了交班。':
      review>=git?'复核花的时间至少和旧检出一样长。两边交班都要等它。':'新检出先完成，余下还要等复核，交班只省了一部分。'
    const readout=`<p class="scn-sub">${name}，预判“${guess}”。从同一时刻起算。</p>
      <figure class="scn-race">${row('Git',git,'scn-git')}${row('scn',scn,'scn-fast')}${row('人复核',review,'scn-person')}
      <figcaption>横轴从 0 到 ${seconds(old)}。单实线为 Git，双实线为 scn，虚线为同时开始的一次复核。</figcaption></figure>
      <p>原来 ${seconds(old)}（${stops(git)}），改后 ${seconds(now)}（${stops(scn)}）。检出本身省 ${seconds(git-scn)}。${reasoning}</p>`
    return {html:feedback('time',lead,readout),text:`${name}，复核 ${seconds(review)}，猜“${guess}”。交班从 ${seconds(old)} 到 ${seconds(now)}，省 ${seconds(saved)}。`}
  }
  function clock(){
    return `<section id="sc-clock">
      <h2>检出省的时间，交班都能省下吗？</h2>
      <p>试一次并行交班。一个人拿着评审系统里的差异复核，另一台机器同时检出文件。两件事都做完才交班。用原图两列中位数各演一次，复核时间由你定。</p>
      <div class="scn-desk">
        ${choose('job','拿原图哪一行作假设',Object.fromEntries(Object.entries(jobs).map(([k,t])=>[k,t.name])))}
        ${out('brought')}${out('numbers',profile('ci'))}
        <label class="scn-field scn-slider"><span>人复核了 <b data-scn-seconds>40 秒</b></span>
          <input id="scn-review" type="range" min="0" max="180" step="0.1" value="40" aria-label="复核秒数" aria-valuetext="40 秒"></label>
        <div class="scn-ends"><span>0 秒</span><span>180 秒</span></div>
        <p class="scn-sub">方向键每次调 0.1 秒。${btn('tie','把复核调到旧检出时长','ft-text')}</p>
        <p><b>改用 scn，交班会怎样？</b></p>
        ${actions(btn('earlier','能提前交班'),btn('same','同一刻交班'))}
        ${live('time')}${out('time')}${archive('time','对照刚才几班')}
        ${actions(btn('resetTime','重新试算','ft-reset'))}
      </div>
      <p>现在把复核调到旧检出时长，再缩短 0.1 秒。这个边界能帮你决定下一步去量哪一段。模拟只把两个固定数取较大值。要知道真实交班时间的中位数，得把每次作业的两条记录配对，再做统计。</p>
      ${fig(6,'命令与耗时原图','灰色为 Git，橙色为 scn，横轴为中位时间，各组时间单位和量程不同。计算检出 175 到 22 秒，CI 检出 31 到 3.5 秒。','图最下方标 ×8.0 和 ×8.8。第 110 行把 CI 与研究作业的检出概括成“快两个数量级”。这里两行的中位数不能证实百倍，文中也没给出能解释差距的分布。')}
      <h3>先找行名，再读倍数</h3>
      <dl class="scn-notes">
        <div><dt>开发者</dt><dd>Status 从 3.9 秒到 19 毫秒，图中标 ×207。Commit 从 1.4 秒到 1.1 秒，图中标 ×1.3。同一环境也没有统一倍率。</dd></div>
        <div><dt>Agent</dt><dd>建工作树从 7.1 分钟到 5.1 秒，图中标 ×84。Status 的新读数是小于 0.2 秒，只给了上界。</dd></div>
        <div><dt>一份变更</dt><dd>Agent 在版本控制上总共花的时间从 34 分钟到 3.7 分钟，图中标 ×9.2，每天约省 11,000 个 Agent 小时。它不含整段交付时间，也不能和末两行机器小时直接相加。</dd></div>
      </dl>
      <p class="ft-note">原表没有给样本量、缓存冷热、尾延迟或每天节省量的完整算法。用前一节的环境选中某一行，只是选取对照情境。读取三个对象并没有在这里测出一次检出的耗时。</p>
      ${links(local('s3-1','精读 · 逐项数据'),local('s6','还缺哪些对照'),'<a href="#learn/2/6/sec-6-4">工程 §6.4 · 交付卡在哪儿</a>')}
    </section>`
  }

  // Separate timelines for two requests with similar summaries. No real
  // repository or release action is involved. Times belong to this lesson.
  const filmName=k=>k==='timing'?'甲稿':'乙稿'
  const stamp=t=>'09:'+String(t).padStart(2,'0')
  const newBooth=k=>({
    kind:k,main:{id:'R0',end:'15:00',close:'16:00'},tick:0,hall:false,
    draft:{id:k==='timing'?'A1':'B1',at:0,parent:'R0',edit:k,review:'',landed:null},
    running:null,results:[],log:[],note:null
  })
  function patch(edit){
    if(edit==='comment')return ['注释','最后一场结束','末场散场时刻']
    return ['执行值 · 散场',...(edit==='fix'?['15:40','15:20']:['15:00','15:40'])]
  }
  const needsStage=d=>d.edit!=='comment'&&d.review==='编辑'
  function actFilm(s,key){
    const d=s.draft,m=s.main
    const say=(title,text)=>{
      s.note={title,text}
      s.log.push('主干 '+s.main.id+'，当前来稿 '+s.draft.id+'。'+title+text)
    }
    if(key==='arrival'){
      s.hall=true
      s.main={id:'H',end:m.end,close:'15:20'}
      s.tick++
      say('场馆先改了闭馆时间。','另一张已审的闭馆单把 main 从 R0 推到 H，闭馆改到 15:20。'+d.id+' 的父版本仍是 R0。')
    }else if(key==='editor'||key==='staff'){
      const logic=d.edit!=='comment'
      if(logic&&key==='editor'){
        d.review='编辑'
        say('已记下编辑意见。','这次动了执行值，实际散场时刻会变。'+d.id+' 还缺场务复核。')
        return
      }
      d.review=key==='editor'?'编辑':'编辑和场务'
      say(d.id+' 的意图已由'+d.review+'复核。',logic?'记录了要改的散场时间。能否和闭馆表同时成立，还得看一起运行的版本。':
        '这次只改注释，执行值没动。'+(key==='staff'?'多请了场务，按馆规可以省这一步。':''))
    }else if(key==='land'){
      if(needsStage(d)){say('还缺场务复核。',d.id+' 已有编辑意见，主干仍是 '+m.id+'。');return}
      if(!d.review){say('这份变更还没审。','服务端已经有 '+d.id+'，它还没有通过本馆的意图复核。');return}
      if(m.id!==d.parent){
        say('移动主干失败。','这次只允许从 '+d.parent+' 前进，可 main 已是 '+m.id+'。旧候选和它的审查仍在，不能拿它覆盖新主干。')
        return
      }
      d.landed=++s.tick
      s.main={id:d.id,close:m.close,end:d.edit==='comment'?m.end:patch(d.edit)[2]}
      say('main 已指向 '+d.id+'。','分支指针从 '+m.id+' 移到 '+d.id+'。'+(s.running?'正在测试的仍是 '+s.running.id+'。':'这个版本还没有测试结果。'))
    }else if(key==='rebuild'||key==='repair'){
      const isFix=key==='repair'
      const next={id:isFix?'A3':d.id[0]+'2',at:++s.tick,parent:m.id,edit:isFix?'fix':d.edit,review:'',landed:null}
      s.draft=next
      say('写下新候选 '+next.id+'。','它以 '+m.id+' 为父版本，'+(isFix?'把散场调回闭馆时刻。':'把同一修改放到新主干上。')+
        next.id+' 还未复核。'+(d.review?d.review+'的意见只属于 '+d.id+'。':d.id+' 也没有复核记录。'))
    }else if(key==='dated'){
      say('提交簿只给出 '+d.id+' 的登记时间 '+stamp(d.at)+'。','这项查询没有取评审台的合入事件。即便现在 main 已经变了，登记时间也不会跟着改。')
    }else if(key==='antique'){
      say('评审台 · '+d.id+(d.landed===null?' 尚未合入。':' 于 '+stamp(d.landed)+' 合入。'),
        '登记时间为 '+stamp(d.at)+'。'+(d.landed===null?'此刻查到的是待合入状态。':'两次事件分别记录。'))
    }else if(key==='test'){
      if(!s.running){
        s.running={...m}
        say('锁定测试样本 '+m.id+'。','测试读到散场 '+m.end+'、闭馆 '+m.close+'。不会锁住主干。')
      }else{
        const sample=s.running
        const ok=sample.end<=sample.close
        s.results.push({...sample,ok})
        s.running=null
        say(sample.id+(ok?' 通过。':' 没通过。'),'这版 '+sample.end+' 散场，'+sample.close+' 闭馆。'+
          (m.id!==sample.id?'主干已到 '+m.id+'，这次结果只属于 '+sample.id+'。':ok?'散场没有晚于闭馆。':'最后一场还没散，场馆就要关门了。'))
      }
    }else if(key==='checkShow'){
      const inspected=s.results.find(x=>x.id===m.id)
      if(!d.landed)say('还不能采用 '+d.id+'。','这份候选还没合入。当前主干是 '+m.id+'。')
      else if(!inspected)say('还缺 '+m.id+' 自己的测试。',s.running?.id===m.id?'这一版正在测，结果还没回来。':
        '请核对样本编号。'+(s.results.length?'已有读数都属于其他版本。':'目前没有已完成的测试。'))
      else if(!inspected.ok)say('先停下，'+m.id+' 超时。','散场晚于闭馆。可以按闭馆时刻写一份修订，再走复核与测试。')
      else say(m.id+' 满足本馆放映条件。','部署前又核对了主干编号和时刻。'+m.end+' 散场，'+m.close+' 闭馆。这里只核对条件，不发布片单。')
    }
  }
  const isStale=s=>s.draft.landed===null&&s.main.id!==s.draft.parent
  function filmView(s){
    const m=s.main,d=s.draft,[field,before,after]=patch(d.edit)
    const result=s.results.length?s.results.map(r=>r.id+(r.ok?' 通过':' 未过')).join('、'):'暂无结果'
    return `<div class="scn-board">
      <div class="scn-strip"><b>主干　${m.id}</b><span>散场 ${m.end}</span><span>闭馆 ${m.close}</span></div>
      <div class="scn-strip scn-candidate"><b>${filmName(s.kind)}　${d.id}</b><span>父版本 ${d.parent}</span><span>${d.landed?'已合入':'未合入'}</span></div>
      <div class="scn-edit"><b>${field}</b><span><del>${before}</del> → <ins>${after}</ins></span></div>
      <p>${d.id}　${needsStage(d)?'编辑已复核，还缺场务复核':d.review?d.review+'已复核':'还未复核'}。${isStale(s)?'主干已不在这张单的起点。':''}</p>
      <p>测试　${result}。${s.running?'还在测 '+s.running.id+'。':''}</p>
    </div>`
  }
  function booth(){
    return `<section id="sc-booth">
      <h2>两个时刻，哪个能写进合入记录？</h2>
      <p>回到${original(3,'附件 20-03')}。同一天，作者时间为 01:25:09，提交时间为 01:31:40，都是 UTC。原图没有给出这次改动何时进入主干。要回答后一个问题，Scion 团队做过一次很具体的取舍。</p>
      <p>文章第 126 行说，迁移时好几个系统想逐条读提交日志来查合入时刻。工程师叫停了这种做法，让它们去问代码评审工具。另一次，审查意见把内部协作里一个假想的问题放得太大，带来了多余校验，工程师也要叫停。</p>
      <p>在 Scion，提交、合并与变基都在服务端进行，没有随后推送的步骤。写下一份 Changeset 就能让别处看到它。移动 main 这样的分支指针另算一次，在 Spanner 的一行上比较原值，符合预期才改。这让写改动时不用争一把全仓锁，不代表每次推进都能成功。</p>
      <h3>给临时放映室改片单</h3>
      <p>试一份题为“修订散场说明”的来稿。值班编辑要看每份改动。只改注释可由编辑复核，改实际时刻还须场务一起看。能否放映另查，片单必须已合入，当前主干测试通过，散场不能晚于闭馆。</p>
      <p class="ft-note">以下编号、馆规和时刻都为练习而设。甲、乙两份同题来稿在两次独立推演中处理，切换后各自保留进度。任何时候都能先启动一次测试，收结果之前还可以改动主干。</p>
      <div class="scn-desk">
        <div class="scn-tabs" role="group" aria-label="切换放映室来稿">${btn('timing','甲稿','','aria-pressed="true"')}${btn('comment','乙稿','','aria-pressed="false"')}</div>
        ${out('film',filmView(newBooth('timing')))}
        <div class="scn-pair">
          <div><b>审实际改动</b>${actions(btn('editor','编辑复核'),btn('staff','编辑和场务复核'))}</div>
          <div><b>看主干会不会动</b>${actions(btn('arrival','让闭馆单先合入'),btn('land','尝试合入来稿','ft-primary'),btn('rebuild','按新主干重建','','hidden'),btn('repair','写一份修订','','hidden'))}</div>
          <div><b>查这份来稿的时刻</b>${actions(btn('dated','看提交簿'),btn('antique','查评审台'))}</div>
          <div><b>核对放映条件</b>${actions(btn('test','开始测当前主干'),btn('checkShow','做部署前核对'))}</div>
        </div>
        ${live('film')}${out('filmReport')}
        ${actions(btn('backToFilm','回看片单','ft-text'),btn('undoFilm','撤销上一步','ft-text','disabled'),btn('resetFilm','重来这一稿','ft-reset'))}
        ${archive('film','查看本稿的变更和测试记录')}
      </div>
      <p>如果先让场馆提前闭馆，再把改过的片单放上去，两份各自能用的安排可能撞在一起。即使它们改的是不同文件，按旧主干跑出来的通过记录也得对一下版号。</p>
      <h3>七个人能省掉什么工作？</h3>
      <p>七个人在五个月里建起 Scion、评审工具 Antique 和一批关联系统，完成单仓迁移。用早期 Claude Mythos Preview 重写一条导入流水线时，相对手写原型，作者报告内存用到约 1/20，速度约为 4 倍。这项对照只有那条原型流水线。</p>
      ${fig(5,'开发周量图','2026 年 1 至 9 月，scm/ 与 antique/ 两目录的周合入量，图中标出一月以来共有 12,257 次改动。','这里数两个目录，每根柱代表一周。12,257 是图中一月以来的累计，和前面全公司单仓的 9 月 9 日单日量不可互换。')}
      <p>Scion 团队仍由人逐份审查变更意图。评审工具能按含义区分注释和敏感逻辑，目录权限另有约束。原文没有介绍分类算法或误判率。放映室的馆规只在这里生效。12 月的<a href="#source/Anth-23/s2-4">另一篇实务文章</a>为可信作者举过按风险请零、一或两人批准的例子。不能据此推断 10 月的 Scion 团队跳过了某些变更。</p>
      <p>跑一轮 CI 时主干可能又进了数百甚至数千次变更。团队很难维持全局锁，于是加强合入后和部署前的自动测试，另做隔离模拟、限流等工作。各个组件还有专门盯日志和曲线的 Claude，称作 Superfans，传统告警照常保留。文中没报冲突率、修复时间分布或值守误报率。</p>
      ${links(local('s2-4','精读 · 团队的取舍'),'<a href="#learn/0/8/sec-8-4">全景 §8.4 · 审核分工</a>',local('s9-2','哪些条件需要重测'))}
    </section>`
  }

  const bag={
    picture:['当天定稿','带文件和这次提交的日期',1],
    repo:['版本库','含历次文件和提交日期，可比较任意两版',8],
    desk:['评审档案','变更单的处理记录，无文件正文',2]
  }
  const channel={none:'仍无航行通信',port:'码头拷贝提速',history:'途中能问两版差异',journal:'途中能问变更处理记录'}
  const verdict={x:'请选择批次',first:'上午批',second:'下午批',unknown:'现在不能定'}
  const fact={x:'选择你依据的记录',write:'作者写下的时刻',create:'登记版本的时刻',land:'主干接纳的时刻',missing:'缺少决定批次的记录'}
  const startShip=()=>({take:[],signal:'none',read:null,choice:'x',why:'x',prior:null,note:null,log:[]})
  const mass=s=>s.take.reduce((a,k)=>a+bag[k][2],0)
  const loadName=s=>s.take.map(id=>bag[id][0]).join('、')||'不带资料'
  function manifest(s){
    const diff=s.take.includes('repo')?'所带版本库':s.signal==='history'?'差异服务':''
    const intake=s.take.includes('desk')?'所带评审档案':s.signal==='journal'?'岸上评审台':''
    const meta=s.take.includes('picture')||s.take.includes('repo')
    const log=`${channel[s.signal]}，${loadName(s)}（${mass(s)} GB）。`
    const lines=[
      diff?'随机抽两版，'+diff+'能给出差异。':'两版对照缺一项来源，无法完成。',
      meta?'纸鸢图 · 作者 11:38，提交登记 11:52。':'本船没带作者和提交日期。',
      intake?intake+' · 纸鸢图于 12:00 整合入主干。':'没有读到纸鸢图的合入事件。'
    ]
    s.read={diff,intake,meta,lines,log}
    s.log.push('试读 · '+log+lines.join(''))
  }
  function assess(s){
    const r=s.read
    if(!r)return ['先在船上试读。','还没有当前装载方案的记录，不能凭猜测填写批次。']
    if(s.choice==='x'||s.why==='x')return ['交接单还缺一项。','请把批次和判断依据都填好。']
    const correct=s.choice===(r.intake?'second':'unknown')
    const valid=s.why===(r.intake?'land':'missing')
    const reasons=[]
    if(!valid){
      if(s.why==='write'||s.why==='create')reasons.push(r.meta?'这项日期属于文件版本。拿它当批次依据，谁能证明当时已在主干上？':'本船没有带来你勾的这项日期。')
      else if(r.intake)reasons.push('试读里有一条主干接纳记录。')
      else reasons.push('这次没读到你引用的合入事件。')
    }
    if(!correct)reasons.push(r.intake?'把记录时刻和正午整的归属逐字对一下。':'本次没查到合入记录，不能推断它落在哪个批次。')
    if(!r.intake&&correct&&valid)reasons.push('承认缺记录是对的。交接要求查清批次，还得补资料。')
    if(!r.diff)reasons.push('船上还不能回答临时抽出的两版相差什么。')
    if(!s.prior&&r.intake&&r.diff&&mass(s)>bag.repo[2]+bag.desk[2])reasons.push('两件事都有来源。还有一份资料拿掉后仍能办到。')
    if(s.prior&&mass(s)>2)reasons.push('本次带了 '+mass(s)+' GB，小船只装得下 2 GB。')
    if(s.prior&&s.signal!=='history')reasons.push(s.signal==='port'?'在岸上能更快拷完，船舱却没有变大。':
      s.signal==='journal'?'恢复了处理记录的查询，再核对那两版文件靠什么比。':'小船容量不够照搬首航。试着改一条出航条件。')
    if(reasons.length){
      const title=correct&&valid?'判断和依据可以保留，装载还要改。':
        correct?(r.intake?'批次可以留，再看依据。':'暂不定批次是对的，再查依据。'):
        valid?(r.intake?'找对了记录，再看批次。':'确实缺合入记录，批次要再看。'):'还不能交班。'
      return [title,reasons.join('')]
    }
    const evidence='纸鸢图正午整合入，算下午批。'+r.diff+'负责两版对照，'+r.intake+'证明合入时刻。'
    if(!s.prior){
      s.prior=r.log+evidence
      return ['首航核对完成。',evidence+'再试小船，改一项条件，看看哪份资料能留在岸上。']
    }
    return ['小船也能交班。',evidence+'船上只占 2 GB。若途中服务再次中断，就不能保证随时回答两版差异。']
  }
  function ship(){
    return `<section id="sc-ferry">
      <h2>离岸前，该把什么带上船？</h2>
      <p class="ft-intro">海岛馆要交接一批图册。首航全程离线，船上要能随时比较临时点名的任意两版。还有一幅《纸鸢图》，得核实它属于哪个批次。正午前合入主干的算上午批，正午整起算下午批。</p>
      <p>出航后馆藏冻结。三份资料都更新到当天 14:00，全部使用馆内当地时间。找出能办完两件事的<strong>最小装载量</strong>，再用你实际查到的记录交接。容量和班次均为练习假设。</p>
      <div class="scn-desk">
        <div id="scn-small" hidden>
          ${out('prior')}
          <p>换成只能带 2 GB 的小船。两项任务不变。另选一条消息，让交接仍能完成。每条消息只在它自己的试航生效。</p>
          ${choose('signal','这次唯一的新条件',channel)}
        </div>
        <fieldset class="scn-bag"><legend>要带哪几份？</legend>
          ${Object.entries(bag).map(([k,[name,line,gb]])=>`<label><input type="checkbox" data-scn-bag="${k}"><span><b>${name}</b>${line}</span><span>${gb} GB</span></label>`).join('')}
        </fieldset>
        ${out('weight','<p>已选 0 GB</p>')}
        ${actions(btn('sail','按当前装载试读','ft-primary'))}
        ${live('ship')}${out('reading','<p>尚未试读。</p>')}
        <div class="scn-fields">${choose('choice','纸鸢图在哪一批',verdict)}${choose('why','依据是哪一条',fact)}</div>
        ${actions(btn('handoff','核对这份交接'),btn('retryShip','重填判断','ft-text'))}
        ${out('shipNote')}
        ${actions(btn('smallBoat','换小船再试','ft-text','hidden'),btn('resetShip','重置两次航行','ft-reset'))}
        ${archive('ship','回看试航和交接记录')}
      </div>
      <h3>2026 年 12 月复读，先量哪一个等待？</h3>
      <p>在 2 月的<a href="#source/Anth-18/cc-files">编译器实验</a>里，任务可以在各自的 Git 工作副本里推进。OpenAI 的 <a href="#source/OAI-06/s2-1">Symphony</a> 给每张工单安排工作区。两者都要分清谁在做哪件事。写清负责人并不能让上千万次检出变便宜，检出提速也不会帮两个人把同一件工作拆开。</p>
      <p>有人离线工作，先保留能在本地回答的问题。若作业只查历史和差异，按原文第 98、148 行，可以先提供服务端查询，或配合稀疏检出。若拿掉检出仍赶不上下一轮审核，先改变复核安排，再计一次端到端用时。</p>
      <p>作者强调，超大单仓、常在线的客户和内部可投入的大量 Token 都很特殊。另造一套系统还牵动搜索、评审和 CI。文章没有给出一条达到多少次合入就该换掉 Git 的线。</p>
      ${links(local('s5','工程实践'),local('s9-3','跨团队对照'),'<a href="#learn/0/8/sec-8-5">全景 §8.5 · 先测哪一段</a>',local('experiment','回到改动单'))}
    </section>`
  }

  function mount(host){
    const get=selector=>host.querySelector(selector)
    const button=key=>get('[data-scn="'+key+'"]')
    const field=k=>get('#scn-'+k)
    const view=k=>get('[data-scn-view="'+k+'"]')
    const render=(k,html)=>{view(k).innerHTML=html}
    const say=(k,t)=>{get('[data-scn-live="'+k+'"]').textContent=t}
    const journal=(k,items,reset=false)=>{
      if(reset)get('[data-scn-journal="'+k+'"]').open=false
      render(k+'History',items.length?'<ol>'+items.map(t=>'<li>'+t+'</li>').join('')+'</ol>':'<p>还没有记录。</p>')
    }
    const look=node=>{
      if(host.ownerDocument.activeElement!==node)node.focus({preventScroll:true})
      node.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})
    }
    const see=k=>look(view(k).querySelector('strong[tabindex]'))
    const click=(k,fn)=>button(k).addEventListener('click',fn)
    const readBack=[]
    let read=initialRead()
    function showRead(reset=false){
      for(const key of ['file','station'])if(field(key).value!==read[key])field(key).value=read[key]
      button('outage').setAttribute('aria-pressed',String(!read.online))
      button('outage').textContent=read.online?'停用区域缓存':'恢复区域缓存'
      button('backRead').disabled=!readBack.length
      render('inventory',inventory(read))
      render('route',lastRun(read))
      journal('fetch',read.log,reset)
    }
    function editRead(key){
      readBack.push({key,state:copy(read)})
      const pick=key==='file'||key==='station'
      if(pick)read[key]=field(key).value
      else if(key==='outage'){
        read.online=!read.online
        read.log.push('区域缓存'+(read.online?'恢复。':'停用。')+'没有重发请求。')
      }else request(read,key)
      say('fetch','')
      showRead()
      if(pick||key==='outage'){
        say('fetch',stations[read.station]+'，'+paths[read.file][0]+'。区域'+(read.online?'可用':'停用')+'，尚未重发。')
        if(key==='outage')look(button(key))
      }else see('route')
    }
    for(const key of ['delta','tree','read','outage'])click(key,()=>editRead(key))
    for(const key of ['file','station'])field(key).addEventListener('change',()=>editRead(key))
    click('backToFile',()=>look(field('file')))
    click('backRead',()=>{
      const old=readBack.pop()
      if(!old)return
      read=old.state
      showRead()
      say('fetch','已退回一步。'+stations[read.station]+'，'+paths[read.file][0]+'。')
      look(field(old.key)||button(old.key))
    })
    click('resetRead',()=>{
      readBack.length=0
      read=initialRead()
      showRead(true)
      say('fetch','已恢复三台机器的起始状态。')
      look(field('file'))
    })
    const meter=field('review'),job=field('job')
    const timed=[]
    function refreshTime(){
      const t=seconds(Math.round(meter.valueAsNumber*10))
      meter.setAttribute('aria-valuetext',t)
      get('[data-scn-seconds]').textContent=t
      render('time','')
      say('time','')
    }
    function showJob(k,context=''){
      if(job.value!==k)job.value=k
      render('numbers',profile(k))
      render('brought',context?' <p class="scn-sub">'+context+'</p>':'')
      refreshTime()
    }
    view('route').addEventListener('click',e=>{
      if(!e.target.closest('[data-scn="toTiming"]'))return
      const r=read.last
      showJob(r.station,'沿用上次读 '+r.path+' 的'+stations[r.station]+'。下方只借用原表中同类环境的检出读数。')
      look(job)
    })
    job.addEventListener('change',()=>showJob(job.value))
    meter.addEventListener('input',refreshTime)
    meter.addEventListener('change',refreshTime)
    click('tie',()=>{
      meter.value=String(jobs[job.value].git/10)
      refreshTime()
      look(meter)
    })
    for(const key of ['earlier','same'])click(key,()=>{
      const r=compare(job.value,Math.round(meter.valueAsNumber*10),key==='earlier')
      timed.push(r.text)
      render('time',r.html)
      journal('time',timed)
      see('time')
    })
    click('resetTime',()=>{
      timed.length=0
      meter.value='40'
      showJob('ci')
      journal('time',timed,true)
      say('time','已回到 CI 检出，人复核 40 秒。')
      look(job)
    })

    const booths={timing:newBooth('timing'),comment:newBooth('comment')}
    const backs={timing:[],comment:[]}
    let deskKey='timing'
    function showFilm(reset=false){
      const s=booths[deskKey],d=s.draft
      for(const k of Object.keys(booths))button(k).setAttribute('aria-pressed',String(k===deskKey))
      render('film',filmView(s))
      button('editor').disabled=!!d.review
      button('staff').disabled=!!d.review&&!needsStage(d)
      button('arrival').disabled=s.hall||d.landed!==null
      button('land').disabled=d.landed!==null
      button('rebuild').hidden=!isStale(s)
      button('repair').hidden=!(d.landed&&s.results.some(r=>r.id===s.main.id&&!r.ok))
      button('test').textContent=s.running?'收取 '+s.running.id+' 的结果':'开始测当前主干'
      button('undoFilm').disabled=!backs[deskKey].length
      render('filmReport',s.note?feedback('film',s.note.title,s.note.text):'')
      journal('film',s.log,reset)
    }
    for(const key of ['timing','comment'])click(key,()=>{
      deskKey=key
      showFilm()
      say('film',filmName(key)+'。'+view('film').textContent)
    })
    for(const key of ['editor','staff','arrival','land','rebuild','repair','dated','antique','test','checkShow'])click(key,()=>{
      const s=booths[deskKey]
      backs[deskKey].push({key,state:copy(s)})
      actFilm(s,key)
      showFilm()
      say('film','')
      see('filmReport')
    })
    click('backToFilm',()=>look(button(deskKey)))
    click('undoFilm',()=>{
      const old=backs[deskKey].pop()
      if(!old)return
      booths[deskKey]=old.state
      showFilm()
      say('film','已撤销一步。当前主干 '+old.state.main.id+'，来稿 '+old.state.draft.id+'。')
      look(button(old.key))
    })
    click('resetFilm',()=>{
      booths[deskKey]=newBooth(deskKey)
      backs[deskKey].length=0
      showFilm(true)
      say('film','已重置'+filmName(deskKey)+'，另一份不变。')
      look(button(deskKey))
    })

    const bags=[...host.querySelectorAll('[data-scn-bag]')]
    let boat=startShip()
    function clearCall(){
      boat.choice='x'
      boat.why='x'
      boat.note=null
    }
    function showShip(reset=false){
      const wait=!!boat.prior&&!boat.second
      field('small').hidden=!boat.second
      render('prior',boat.second?'<p class="scn-first"><b>首航留底</b>　'+boat.prior+'</p>':'')
      for(const item of bags){
        item.checked=boat.take.includes(item.dataset.scnBag)
        item.disabled=wait
      }
      for(const k of ['signal','choice','why'])if(field(k).value!==boat[k])field(k).value=boat[k]
      for(const el of [field('choice'),field('why'),button('handoff'),button('sail'),button('retryShip')])el.disabled=wait
      button('smallBoat').hidden=!wait
      const used=mass(boat)
      render('weight','<p>已选 '+used+' GB'+(boat.second?'，限 2 GB。'+(used>2?'超出 '+(used-2)+' GB，此时只能演练试读。':''):'')+'</p>')
      render('reading',boat.read?feedback('reading','试读　'+boat.read.log,boat.read.lines.map(t=>'<p>'+t+'</p>').join('')):'<p>尚未试读当前方案。</p>')
      render('shipNote',boat.note?feedback('ship',...boat.note):'')
      journal('ship',boat.log,reset)
    }
    function reload(){
      boat.read=null
      clearCall()
      showShip()
      say('ship','已选 '+mass(boat)+' GB，当前方案需要再试读。')
    }
    bags.forEach(item=>item.addEventListener('change',()=>{
      boat.take=bags.filter(el=>el.checked).map(el=>el.dataset.scnBag)
      reload()
    }))
    field('signal').addEventListener('change',()=>{
      boat.signal=field('signal').value
      reload()
    })
    for(const key of ['choice','why'])field(key).addEventListener('change',()=>{
      boat[key]=field(key).value
      boat.note=null
      render('shipNote','')
      say('ship','')
    })
    click('sail',()=>{
      manifest(boat)
      boat.note=null
      showShip()
      say('ship','')
      see('reading')
    })
    click('handoff',()=>{
      boat.note=assess(boat)
      boat.log.push((boat.second?'小船':'首航')+' · '+(boat.read?boat.read.log:'没试读。')+verdict[boat.choice]+'，'+fact[boat.why]+'。'+boat.note.join(''))
      showShip()
      say('ship','')
      see('shipNote')
    })
    click('retryShip',()=>{
      clearCall()
      showShip()
      say('ship',boat.read?'可以重新填写判断，保留本次试读。':'已清空判断，当前方案还没试读。')
      look(field('choice'))
    })
    click('smallBoat',()=>{
      boat.second=true
      reload()
      look(field('signal'))
    })
    click('resetShip',()=>{
      boat=startShip()
      showShip(true)
      say('ship','已回到首航，两轮试航记录已清空。')
      look(bags[0])
    })
  }
  window.studyFeatures['Anth-20']={
    title:'改动里没有 app.rs，还能拿到它吗？',menu,
    render:()=>desk()+scale()+clock()+booth()+ship(),mount
  }
})()
