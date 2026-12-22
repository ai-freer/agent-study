;(()=>{
  'use strict'
  const menu=[
    ['experiment','一笔铺满了吗'],
    ['forge-taste','从好看到能玩'],
    ['forge-tape','录音室的账单'],
    ['forge-cuts','再剪两条字幕'],
    ['forge-band','腕带试戴']
  ]
  const link=(part,t)=>`<a href="#source/${part}">${t}</a>`
  const own=(part,t)=>link('Anth-10/'+part,t)
  const refs=(...a)=>`<p class="ft-source">${a.join('　')}</p>`
  const btn=(k,title,style='',more='')=>`<button type="button" id="fg-${k}" class="${style}" data-fg="${k}" ${more}>${title}</button>`
  const field=(k,title,options)=>`<label class="fg-field"><span>${title}</span><select id="fg-${k}" data-fg="${k}">${Object.entries(options).map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select></label>`
  const slot=(id,cls='')=>`<div id="fg-${id}" class="${cls}"></div>`
  const actions=(...a)=>`<div class="ft-actions">${a.join('')}</div>`
  const reply=k=>`<div class="fg-reply" ${k==='aim'?'tabindex="-1"':''} id="fg-${k}" role="status" aria-atomic="true"></div>`
  // The live region holds the whole explanation. The focus target should fit on a narrow screen.
  const lead=t=>`<span class="fg-lead" tabindex="-1">${t}</span>`
  const leadSentence=t=>t.replace(/^([^。？！]+[。？！])/,lead)
  const undo=(k,title)=>`<div class="fg-foot">${btn(k+'-undo','退回一步','ft-text','disabled')}${btn(k+'-reset',title,'ft-reset')}</div>`
  const copy=v=>JSON.parse(JSON.stringify(v))

  // Test protocol and simulated implementation are independent.
  const col=i=>i%4, row=i=>Math.floor(i/4), cellName=i=>'ABCD'[col(i)]+(row(i)+1)
  const board=Array.from({length:16},(_,i)=>i)
  const tileState=()=>({from:0,to:10,fixed:false,found:false,run:null,last:null})
  function area(s){
    if(s.to==null)return [s.from]
    const between=(x,a,b)=>x>=Math.min(a,b)&&x<=Math.max(a,b)
    return board.filter(i=>between(col(i),col(s.from),col(s.to))&&between(row(i),row(s.from),row(s.to)))
  }
  const pen=s=>s.fixed?'修订稿':'原稿'
  const corner=s=>cellName(s.from)+' → '+(s.to==null?'…':cellName(s.to))
  function lay(s,wide){
    const promised=area(s),ends=[...new Set([s.from,s.to])]
    const bricks=s.fixed?promised:ends
    const tested=wide?promised:ends
    const holes=promised.filter(i=>!bricks.includes(i))
    const denied=tested.some(i=>holes.includes(i))
    return {corners:corner(s),version:pen(s),wide,bricks,holes,tested:tested.length,total:promised.length,denied}
  }
  function moveTile(s,k){
    if(k.startsWith('point-')){
      const point=Number(k.slice(6))
      if(s.run)s.last=s.run
      if(s.to==null)s.to=point
      else {s.from=point;s.to=null}
      s.run=null
    }else if(k==='revision'&&s.found&&s.to!=null){
      if(s.run)s.last=s.run
      s.fixed=!s.fixed
      s.run=null
    }else if(s.to!=null&&(k==='ends'||k==='whole')){
      const run=lay(s,k==='whole')
      if(s.run?.wide===run.wide)return
      s.last=s.run||s.last
      s.run=run
      if(run.holes.length)s.found=true
      return
    }
  }
  const tileReceipt=r=>`${r.version} · ${r.corners}，核 ${r.tested} 格（${r.wide?'整块':'两端'}），${r.denied?'退回':'放行'}。实铺 ${r.bricks.length}/${r.total} 格。`
  function tileMessage(r){
    if(!r)return ''
    const gap=r.holes.length
    const guide=gap?
      (r.denied?'这笔得退回。检查从头走到了区内的空格。':'这笔被放行了。下一位接到的地面却有空洞。')+
      ` 缺 ${gap} 格，包括 ${cellName(r.holes[0])}。松开鼠标时，填充函数没有按预期工作，只留下起点和终点。`:
      r.total<2?'这笔的起点和终点重合，只算一格。换一块含有别的格子的区域，再试一次。':
      r.total===2?'这次两端已经占满整块。换一块含有别的格子的区域，才能分辨两种画法。':
      (r.wide?'这一笔整块都查过了。换个方向、大小再验，别把一次成功写成所有笔画都可靠。':'独立清点发现整块都在。这次签收只核过两端，这套检查能拦住上个版本吗？')
    return `${lead(r.denied?'按约定退回。':gap?'放行了，却有缺砖。':'这一笔通过。')}<b>${tileReceipt(r)}</b><p>${guide}</p>`
  }
  function first(){
    return `<section id="experiment">
      <h2>拖出一块地面，你验哪几格？</h2>
      <p class="ft-intro">关卡编辑器有支矩形笔。选一种地砖，从一个角拖到另一个角，松手时应该整片铺满。开发者试过相邻两格，两格都有砖。现在换你签收。</p>
      <div class="fg-plate" data-fg-page="tile">
        <div class="fg-workbench">
          <div>
            <div id="fg-nib" class="fg-nib"></div>
            <div id="fg-grid" role="group" aria-label="铺砖试验，四列四行" aria-describedby="fg-map-help">
              ${board.map(i=>btn('point-'+i,cellName(i),'fg-square',`tabindex="${i===0?'0':'-1'}"`)).join('')}
            </div>
            <div class="fg-legend"><span>┄ 待铺</span><span>▤ 地砖</span><span>× 缺砖</span></div>
          </div>
          <div>
            <p id="fg-map-help">先试图上这笔。也可点两格改起点和终点，方向键移动、回车落点。</p>
            ${reply('aim')}
            <b>按哪条约定验这笔？</b>
            ${actions(btn('ends','两端有砖就交'),btn('whole','每格有砖才交'))}
          </div>
        </div>
        ${reply('tile-result')}
        ${btn('revision','换上修订稿','ft-text','hidden')}
        ${slot('tile-old','fg-old')}
        ${undo('tile','清空铺砖记录')}
      </div>
      <p class="ft-note">按原文第 186 行的故障重画。坐标、开发者的自测、两种检查和修订稿都是练习设定。每次从空地开始。全页在内存里推演，不运行外部程序，不接麦克风。</p>
      <h3>开工以前，先把“铺满”写给谁？</h3>
      <p>2026 年 3 月，Anthropic Labs 的 Prithvi Rajasekaran 写下自己怎样让 Claude 从一句要求做出一个完整应用。负责规划的 Planner 先扩写产品规格，交代用户想做什么、有哪些能力，给实现留出余地。过早定死细节，定错了，后面几轮都会跟着错。</p>
      <p>在第一版框架里，实现者 Generator 从规格取一段工作，先写好交什么、怎么验。评估者 Evaluator 读文件、补条件，双方谈拢后才开工。这样一段叫 Sprint。这里签约的是两个 Agent。请用户一个个批准内部步骤，是另一个产品决定。</p>
      <p>实现者先自查，再交给评估者做质量检查（QA）。后者用 Playwright MCP 操作运行中的应用，也查接口和数据库。产品深度、功能、视觉设计、代码质量各有底线，任一项不过就要返工。第 3 段仅关卡编辑器就列了 27 条标准。</p>
      <details><summary>再看两条报告，怎么把故障写到能动手修？</summary>
        <p>点中一个出生点，再按删除。选中的实体已有编号，删除逻辑还要求存在选区。作者摘录的报告指到 <code>LevelEditor.tsx</code> 第 892 行。只写“删不掉”，下一班还得猜点的是地块还是实体。</p>
        <p>给动画帧调序，服务竟返回 422。接口把调序用的固定词当成数字帧号，先匹配到了另一条路径。这回要查请求如何分派。三个例子是作者挑出来的发现，算不出漏报率。</p>
      </details>
      <p>作者见过独立评估者发现了真问题，又替实现者找理由放过。于是他逐条读日志，把与自己判断相左的样本找出来，反复改评估提示。拆开两个角色以后，他能单独校准评估者的判断。</p>
      ${refs(own('s2-2','规划、契约与验收'),own('s3-1','三份故障报告'),'<a href="#learn/1/3/sec-3-3">产品 · 谁来确认范围</a>')}
    </section>`
  }
  function paintTiles(s,ui){
    const {get,put,lock}=ui
    const scope=area(s),r=s.run
    for(const i of board){
      const cell=get('point-'+i),aim=scope.includes(i)
      const placed=r?.bricks.includes(i),missing=r?.holes.includes(i)
      const state=placed?'brick':missing?'gap':aim?'goal':'bare'
      const badge=i===s.from&&i===s.to?'起止':i===s.from?'起':i===s.to?'止':''
      const name=cellName(i),symbol=placed?'▤':missing?'×':''
      cell.dataset.tile=state
      cell.setAttribute('aria-label',[name,badge,({brick:'已铺',gap:'缺砖',goal:'待铺',bare:'区外'})[state]].filter(Boolean).join('，'))
      cell.innerHTML=`<span>${name}${symbol}</span>${badge?`<small>${badge}</small>`:''}`
    }
    put('nib',`<b>${pen(s)}</b><span>${corner(s)}</span>`)
    put('aim',s.to==null?'起点 '+cellName(s.from)+'。再选一格作终点。':`${corner(s)}，${scope.length===1?'起止重合，算 1 格':'含两角共 '+scope.length+' 格'}。${r?'':s.fixed?'已换修订稿，尚未复验。':'还没松手。'}`)
    lock('ends',s.to==null)
    lock('whole',s.to==null)
    get('revision').hidden=!s.found
    get('revision').textContent=s.fixed?'换回原稿':'换上修订稿'
    lock('revision',s.to==null)
    put('tile-result',tileMessage(r))
    put('tile-old',s.last?'上一次　'+tileReceipt(s.last):'')
  }


  function taste(){
    return `<section id="forge-taste">
      <h2>看到角色，能证明它听指挥吗？</h2>
      <p>两次都用 Opus 4.5，同一句话要一款复古游戏制作工具，能编关卡、画精灵、设实体行为，还能试玩。先看两张试玩截图。哪张能告诉你，按下方向键会发生什么？</p>
      <div class="fg-pair">
        <figure>
          <b>单独开发</b>
          <div class="fg-price">20 分钟　9 美元</div>
          <img src="local-media/Anth-10/10-03.webp" width="1999" height="757" alt="原图 10-03，试玩窗口里散落着青色和红色角色。" loading="lazy">
          <figcaption>10-03　暂停和重置按钮都在，画面里有六个角色。</figcaption>
        </figure>
        <figure>
          <b>完整框架</b>
          <div class="fg-price">6 小时　200 美元</div>
          <img src="local-media/Anth-10/10-08.webp" width="1994" height="1654" alt="原图 10-08，高墙左边有一枚方块，左上列出位置和速度。" loading="lazy">
          <figcaption>10-08　左上角能读位置与速度。截图定格时，速度为零。</figcaption>
        </figure>
      </div>
      <p>实际按键后，作者才知道单独做的那版根本不响应，实体定义没接上运行时。用完整框架做的那版能走能跳。跳上平台却和平台叠在了一起，往后又碰上一堵怎么也跳不过去的墙。两版都没教新手先建好精灵和实体再布置关卡。</p>
      <p>整套框架花了约 <strong>22.2 倍</strong>的钱、18 倍的时间。规划者还读了前端设计 Skill，把范围扩成 16 项功能、10 段开发，加入动画、音效、AI 辅助生成等。投入和任务范围都变了。不能把“会动了”单独记在评估者账上。附录也只展开了项目管理这一项。</p>
      <h3>如果验收的是一家美术馆</h3>
      <p>把创作与评判分开，灵感来自生成对抗网络。作者先在前端设计上试，让生成者和评估者共用四个问题。配色、排版和图像能不能合成一种气质？能不能认出设计者自己的选择？字阶、间距、对比做得怎样？第一次来的人找得到路吗？他给<strong>整体设计和原创性</strong>更大的分量，用附有分项说明的少量样本，让评估者熟悉他的偏好。</p>
      <p>评估者亲自逛网页、截图、写意见。生成者可以沿原案精修，也能换方向。荷兰美术馆的第九稿还是暗色首页，第十稿成了用 CSS 透视搭出的展厅。画挂在墙上，走过门洞才换房间。</p>
      <p>每次生成跑 5 到 15 轮，整次最长约 4 小时。可第一稿还没收到评语，作者已经觉得比没给准则时好。措辞本身会塑造结果，连“博物馆品质”都让作品风格趋同。他有时更喜欢中间稿。若由我来选，会留下转向前后的两稿，让访客分别找一件藏品，再问他们愿意多逛哪一间。</p>
      ${refs(own('s3-2','原图与美术馆录像'),own('s2-1','四项设计准则'),own('s6','对照和附录的局限'))}
      <h3>哪一次取消的是换班？</h3>
      <dl class="fg-lineage">
        <dt>Sonnet 4.5</dt><dd>模型有时以为窗口快满了，就匆匆收工。原地压缩把旧对话缩短，仍可能留下这种倾向。早期实验让新会话拿着结构化交接记录继续，代价是更多编排、Token 和等待。</dd>
        <dt>Opus 4.5</dt><dd>作者发现抢着收尾的现象大为缓解，游戏编辑器已经能连续工作，用 SDK 自动压缩。取消了强制重置，仍分 Sprint。</dd>
        <dt>Opus 4.6</dt><dd>这才试去掉 Sprint。去掉规划者时范围会缩小，于是保留规划者，把评估移到成品阶段。还专门调过提示，让应用内的 Agent 真能用工具操作应用。</dd>
      </dl>
      <p>这三次变化针对不同困难。一个模型能长时间写下去，仍可能把最要紧的按钮做成摆设。</p>
      ${refs(link('Anth-09/s2-2','早期交接'),own('s2-3','两版框架的变化'),'<a href="#learn/2/4/sec-4-4">工程 · 何时重测旧规则</a>')}
    </section>`
  }

  // Archival bill. All additions and comparisons are in cents and tenths of a minute.
  const rawBill=[
    ['规划',47,46],['构建一',1270,7108],['检查一',88,324],
    ['构建二',620,3689],['检查二',68,309],['构建三',109,588],['检查三',96,406]
  ]
  const money=cents=>(cents/100).toFixed(2)
  const minutes=m=>String(m/10)
  const bill=rawBill.reduce((list,[phase,time,price],i)=>{
    const prev=list.at(-1),check=i>0&&i%2===0
    list.push({phase,time,price,check,
      sum:(prev?.sum||0)+price,elapsed:(prev?.elapsed||0)+time,qa:(prev?.qa||0)+(check?price:0)})
    return list
  },[])
  const billTotal=bill.at(-1)
  const noQa=money(billTotal.sum-billTotal.qa)
  const claims={
    mic:'第二轮已能用麦克风录音',
    clip:'第一轮能拖动时间轴片段',
    mix:'成品能按提示编出一段歌',
    final:'成品已修好麦克风录音',
    ear:'这段音乐悦耳动听'
  }
  const calls={yes:'支持',no:'有反证',unknown:'证据不足'}
  const tapeState=()=>({limit:noQa,claim:'mic',signed:null,prior:null,invalid:false})
  function toCents(raw){
    if(!/^\d{1,4}(?:\.\d{1,2})?$/.test(raw.trim()))return null
    const [a,b='']=raw.trim().split('.')
    return Number(a)*100+Number(b.padEnd(2,'0'))
  }
  const readBill=n=>bill.filter(r=>r.sum<=n)
  function evidence(key,n){
    if(key==='mic'&&n>=5)return ['no','第二轮报告说，按键会切换状态，麦克风却没有采集声音。后面的返修也不能改写第二轮。']
    if(key==='clip'&&n>=3)return ['no','第一轮报告记下，时间轴上的片段不能拖动。后来是否能拖，是另一件事。']
    if(key==='mix'&&n===7)return ['yes','作者用提示做出一小段歌，Agent 设了速度和调性，还写鼓轨、调混音、加混响。这是作者对成品的体验。']
    if(key==='final'&&n===7)return ['unknown','第二轮确实没有采集。作者后来能编曲，但没有记下最终版麦克风的采集与回放测试。不能拿旧缺陷当作今天的反证，也不能把返工费当作修好证明。']
    if(key==='ear'&&n===7)return ['unknown','当时的 Claude 听不到声音。作者也觉得作曲能力还需提高。要回答听众是否喜欢，得把音频交给听众，约好谁听、怎么比。']
    if(key==='mic')return ['unknown',n===4?'已付到第二次构建。生成者把这一版交了出来，麦克风有没有采集，还要找这版的检查记录。':'没有第二轮的录音实测。别用另一轮或另一个功能代签。']
    if(key==='clip')return ['unknown','得找到第一轮对拖动动作的记录。有构建费用，也不能断定这次交互可用。']
    if(key==='ear')return ['unknown','目前的记录没有试听结果。再看检查者到底能接触哪种证据。']
    if(key==='final'&&n>=5)return ['unknown','已知第二轮没有采集，仍缺最终版的实录证据。']
    return ['unknown','问的是成品。眼下尚未读到作者用最终版本试做的记录。']
  }
  function judgeTape(s,k,v){
    if(k==='claim'||k==='limit'||k==='less'||k==='more'){
      let id=k
      if(k==='less'||k==='more'){
        const n=toCents(s.limit)
        if(n===null)return
        id='limit'
        v=money(k==='more'?(bill.find(r=>r.sum>n)?.sum??n):([...bill].reverse().find(r=>r.sum<n)?.sum||0))
      }
      if(s[id]===v)return
      if(s.signed)s.prior=s.signed
      s.signed=null
      s[id]=v
      s.invalid=false
      return
    }
    const cap=toCents(s.limit)
    if(cap===null){s.invalid=true;return}
    const n=readBill(cap).length,pick=k.slice(5)
    if(s.signed?.pick===pick)return
    if(s.signed)s.prior=s.signed
    s.signed={cap,n,key:s.claim,pick}
    s.invalid=false
  }
  function tapeProof(t){
    const {n,key,pick,cap}=t,paid=bill[n-1],next=bill[n]
    const [actual,reason]=evidence(key,n)
    const remaining=cap-(paid?.sum||0)
    const first=n>=3?'第一轮　时间轴片段拖不动，缺乐器面板和图形化效果编辑器。':''
    const second=n>=5?'第二轮　录音键切换却不采集，片段边缘不能拖长，不能切分，均衡器仍是数字滑块。':''
    const end=n===7?'第三轮　账上有这次 QA，正文未逐项刊出检查结论。作者另述成品能编排、混音和控制播放，能用提示试作一段歌，离专业工作站还有距离。':''
    return `${lead(pick===actual?'判断有据。':'你选了“'+calls[pick]+'”。')}<b>${claims[key]}　·　${calls[actual]}</b>
      <p>${reason}</p>
      <p>本次读到${paid?paid.phase:'第一笔之前'}，累计 ${money(paid?.sum||0)} 美元，含 QA ${money(paid?.qa||0)} 美元，共 ${minutes(paid?.elapsed||0)} 分钟。${next?'还余 '+money(remaining)+' 美元，读到'+next.phase+'还差 '+money(next.sum-cap)+' 美元。':'七行到齐。'}</p>
      ${[first,second,end].filter(Boolean).map(text=>`<p class="fg-log">${text}</p>`).join('')}
      ${n===7?`<p>三行检查占 ${(100*paid.qa/paid.sum).toFixed(1)}%，构建 ${money(paid.sum-paid.qa-bill[0].price)} 美元，规划 0.46 美元。去掉检查，后两次构建还会不会发生、会做些什么？这张账没有记录那条路线。</p>`:''}`
  }
  function moneyList(){
    return `<div class="fg-scale" aria-hidden="true"><span>0</span><span>62.35</span><span>124.70 美元</span></div>
    <div class="fg-bill" role="table" aria-label="音乐工作站各阶段时间和费用">
      <div class="fg-bhead" role="row"><span role="columnheader">环节</span><span role="columnheader">分钟</span><span role="columnheader">美元</span><span role="columnheader">累计美元</span></div>
      ${bill.map((p,i)=>`<div id="fg-line-${i}" class="fg-brow" role="row">
        <b role="rowheader">${p.phase}</b><span role="cell">${minutes(p.time)}</span><span role="cell">${money(p.price)}</span><span role="cell">${money(p.sum)}</span>
        <div class="fg-ruler" aria-hidden="true"><i style="left:${(p.sum-p.price)*100/billTotal.sum}%;width:${p.price*100/billTotal.sum}%" class="${p.check?'fg-check':'fg-build'}"></i></div>
      </div>`).join('')}
    </div>`
  }
  function studio(){
    return `<section id="forge-tape">
      <h2>给你 114.31 美元，能查到录音这一项吗？</h2>
      <p>Opus 4.6 接到一句话，用 Web Audio API 做一款浏览器音乐工作站。作者在框架概述里写了成品阶段评一次（<span lang="en">single pass</span>），可实际账单上构建与 QA 各出现三次。把检查放在哪里，与这次返工多少轮，要分开读。</p>
      <p>第一轮构建持续 127 分钟，生成者已经自行测试过才交稿。现在假设有人把 124.70 美元减掉三笔 QA，建议下次只批 114.31 美元。先别猜重跑会怎样。拿这笔钱沿<strong>原账</strong>往下读，到第一笔付不起的地方停手。只用读到的部分，给一句话签意见。</p>
      <div class="fg-plate" data-fg-page="tape">
        <figure>
          ${moneyList()}
          <figcaption>横轴从 0 到 124.70 美元。每行画出这一笔在总开销中的位置，单线为规划或构建，双线为 QA，极短的一笔至少画 1 像素。签完意见，行首打勾的是本次已读的记录。原表第 222–231 行，小时换成分钟，逐项相加 229.8 分钟，总计栏报 3 小时 50 分钟。</figcaption>
        </figure>
        <label class="fg-field"><span>本次累计上限（美元）</span>
          <input id="fg-limit" data-fg="limit" type="text" inputmode="decimal" autocomplete="off" value="${noQa}" aria-describedby="fg-money-note">
        </label>
        <small id="fg-money-note">输入 0 至 9999.99，最多两位小数。只计完整的一笔。</small>
        ${actions(btn('less','退到上一笔'),btn('more','加到下一笔'))}
        ${reply('remaining')}
        ${field('claim','要签的说法',claims)}
        ${actions(...Object.entries(calls).map(([k,t])=>btn('vote-'+k,t)))}
        ${reply('tape-result')}
        ${slot('tape-old','fg-old')}
        ${undo('tape','重读工作站账单')}
      </div>
      <p class="ft-note">按美分算。上限仅用来遮住后面的记录，退到前一笔也不会改变历史。读完最后一行再附上作者的成品体验。试着给两句话签意见，一句问第二次交稿，另一句问最终版本。</p>
      <p>游戏编辑器花了 200 美元，工作站花了 124.70 美元。两张账差 75.30 美元，连所做的应用、模型和提示都换了。若要问撤掉分段开发究竟省了多少，还缺哪一次运行？</p>
      ${refs(own('s3-1','逐笔成本与原报告'),own('s3-2','工作站演示录像'),own('s5','如何校准评估者'))}
    </section>`
  }
  function paintTape(s,ui){
    const {get,put,lock}=ui,cap=toCents(s.limit),p=s.prior,r=s.signed
    const n=cap===null?0:readBill(cap).length
    lock('less',cap===null||cap===0)
    lock('more',cap===null||n===7)
    get('limit').setAttribute('aria-invalid',String(cap===null))
    put('remaining',cap===null?'请用数字和小数点填写金额。':
      `${money(cap)} 美元可读 ${n}/7 笔。${n?'到'+bill[n-1].phase+'。':'尚不能读完第一笔。'}${r?'':'签下意见后查报告。'}`)
    for(let i=0;i<bill.length;i++){
      const line=get('line-'+i)
      line.classList.toggle('fg-seen',!!r&&i<r.n)
      line.querySelector('b').textContent=(r&&i<r.n?'✓ ':'')+bill[i].phase
    }
    put('tape-result',s.invalid?lead('未签。')+'请填写有效的累计上限。':r?tapeProof(r):'')
    let old=''
    if(p){
      const prev=bill[p.n-1]
      old=`上次　${claims[p.key]}。限 ${money(p.cap)} 美元，${p.n?('读至'+prev.phase):'未读完第一笔'}，含 QA ${money(prev?.qa||0)} 美元。你选“${calls[p.pick]}”，证据结论为“${calls[evidence(p.key,p.n)[0]]}”。`
      if(r&&r.n!==p.n){
        const current=bill[r.n-1]
        const delta=(current?.sum||0)-(prev?.sum||0)
        const deltaQA=(current?.qa||0)-(prev?.qa||0)
        old+=`<p>本次${delta>0?'多':'少'}读 ${Math.abs(r.n-p.n)} 笔，账面差 ${money(Math.abs(delta))} 美元，其中 QA 相差 ${money(Math.abs(deltaQA))} 美元。${r.key!==p.key?'连要判断的说法也换了。':evidence(r.key,r.n)[0]===evidence(p.key,p.n)[0]?'对这句话的结论没变。':'同一句话，读到的证据改变了判断。'}</p>`
      }else if(r&&p.key!==r.key)old+='<p>账单读到同一处，换了要查证的说法。</p>'
    }
    put('tape-old',old)
  }


  // Frozen classroom traces, not a prediction about any vendor's models.
  const settings={
    engine:['生成模型',{a:'甲型',b:'乙型'}],
    plan:['由谁列交付物',{full:'请规划者列单',raw:'直接交给生成者'}],
    split:['怎么处理两条字幕',{two:'分两段做',one:'连续做完'}],
    review:['交稿前的成品检查',{on:'按内部清单核并修',off:'不加这次检查'}]
  }
  const cutState=()=>({engine:'a',plan:'full',split:'two',review:'on',run:null,pin:null})
  const reportSetup=x=>Object.entries(settings).map(([k,[,v]])=>v[x[k]]).join(' · ')
  function subtitleRecord(s,pick){
    const setup=Object.fromEntries(Object.keys(settings).map(k=>[k,s[k]]))
    const list=s.plan==='full'
    const raw=s.engine==='a'&&s.split==='one'?[4,12]:[4,10]
    const inspected=s.review==='on',amended=inspected&&raw[1]!==10
    const final=amended?[4,10]:raw.slice()
    const errors=[]
    if(final[1]!==10)errors.push('后一句晚了 2 秒')
    if(!list)errors.push('缺带时码的台词表')
    return {setup,raw,inspected,amended,final,list,errors,pick}
  }
  function reviseCuts(s,k,v){
    if(k in settings){s[k]=v;s.run=null;return}
    if(k==='seal'){if(s.run){s.pin=copy(s.run);s.savedNow='change'}return}
    if(k==='take'||k==='sendback'){
      s.savedNow=s.pin?'':'first'
      s.run=subtitleRecord(s,k)
      if(!s.pin)s.pin=copy(s.run)
    }
  }
  function track(label,values,style=''){
    return `<div class="fg-track ${style}">
      <div><b>${label}</b><span>甲句 ${values[0]} 秒，乙句 ${values[1]} 秒</span></div>
      <div class="fg-bars" aria-hidden="true">
        ${[4,10].map(n=>`<i class="fg-expect" style="left:${100*n/16}%"></i>`).join('')}
        ${values.map(n=>`<i class="fg-clip" style="left:${100*n/16}%"></i>`).join('')}
      </div>
    </div>`
  }
  const oldCut=r=>`初稿 ${r.raw.join('、')} 秒，${r.inspected?(r.amended?'改回第二句':'检查未改动'):'无成品检查'}，交稿 ${r.final.join('、')} 秒。${r.list?'附台词表。':'没附台词表。'}发行方${r.errors.length?'退回':'收下'}。`
  function compareCuts(base,now){
    const diff=Object.keys(settings).filter(k=>base.setup[k]!==now.setup[k])
    if(!diff.length)return '设置与留稿相同。同一份固定记录再放一次，没试出某一步的作用。'
    const same=base.errors.length===0&&now.errors.length===0
    const changed=diff.map(k=>settings[k][0]).join('、')
    if(diff.length>1)return `一起改了 ${diff.length} 处（${changed}）。能比较两份交稿，不能把差别或相同归给其中一步。${base.raw[1]!==now.raw[1]?'两张初稿的第二句也不在同一秒。':''}`
    const intro=`只改了“${changed}”。`
    const early=base.raw[1]!==now.raw[1]
    if(diff[0]==='plan'){
      return intro+'字幕时点没变。'+(now.final[1]===10?'缺台词表的那版被退了。':'两版都因字幕错位被退，少一份台词表的那版多了一个退件理由。')+(now.inspected?'内部检查只核清单上的东西。':'两版都没有成品检查。')+'若用户已给出完整清单，另测能否省掉这次规划。'
    }
    if(diff[0]==='review')return intro+(now.raw[1]===10?
      '两版初稿的秒数都对，这次检查没改成品。'+(same?'这类样本可以试着少查，再找一条初稿容易出错的样本。':'台词表都不在清单里。先改核对范围。'):
      '两版初稿的第二句都在第 12 秒，只有做过成品检查的那一版回到了第 10 秒。'+(same?'':!now.list?'两版都没交台词表，单看退回次数看不出修正。':'换检查方式改变了发行方的决定。'))
    if(!early)return intro+(diff[0]==='split'?'两张初稿的时点已经一样，换回另一代再试一次。':'两张初稿的时点相同。分两段做可能遮住了差距，试试连续做完。')+(now.list?'':'两版都缺台词表。')
    return intro+(now.inspected?'交稿的时点完全相同，可一份初稿把第二句留在了第 12 秒。成品检查救回了它。对两边都撤掉检查，再比较一次。':'第二句从 '+base.raw[1]+' 秒变到 '+now.raw[1]+' 秒。没有成品检查，差异一直留到交稿。')+(now.list?'':'两稿还都缺台词表。')
  }
  function cutPage(){
    return `<section id="forge-cuts">
      <h2>两份都按时进字幕，哪份靠别人修过？</h2>
      <p>作者曾一口气删掉许多部件，又试了新点子，做不出之前的效果，也找不出哪一步出了问题。后来改为每次只撤一项。下面用两条字幕练这件事。</p>
      <p>导演剪掉开头两秒，说“把字幕一起往前挪”。发行方独立验收两件事，甲句和乙句都要准点，还要另交一份带时码的台词表。成品检查只能对照团队自己列的清单。它可以把错位的字幕修回去。</p>
      <div class="fg-plate" data-fg-page="cuts">
        <figure class="fg-trackbox">
          <div class="fg-axis" aria-hidden="true"><span>0</span><span>4</span><span>8</span><span>12</span><span>16 秒</span></div>
          ${track('剪前',[6,12],'fg-before')}
          ${track('发行要求',[4,10],'fg-target')}
          <figcaption>每句长 2 秒，虚线框是剪掉片头后应在的位置。实框是现有的字幕。</figcaption>
        </figure>
        <div class="fg-fields">${Object.entries(settings).map(([k,[label,o]])=>field(k,label,o)).join('')}</div>
        ${reply('saved')}
        <b>预测发行方会怎样处理</b>
        ${actions(btn('take','收下'),btn('sendback','退回'))}
        ${reply('cuts-result')}
        ${slot('strips')}
        ${btn('seal','改留这一稿作参照','ft-text','disabled')}
        ${slot('cuts-old','fg-old')}
        ${undo('cuts','清空两份字幕')}
      </div>
      <p class="ft-note">虚构的两组初稿，甲型、乙型不对应具体产品。各设置调取固定样本，独立验收不随之改动。第一稿自动保留。先只改分段方式，再把其中一稿留下，单独改成品检查。这里没测耗时或费用。</p>
      <h3>谁还得留在现场？</h3>
      <p>在这间剪辑室，我会让程序先比较时间码与清单，另请人看片，听一句话有没有压到下一镜。9 月 Google Cloud 访谈里，Ryan Lopopolo 讲过类似取舍。把反复出现的检查写进仓库、静态检查器和测试，能比每次重写提示更早发现问题。</p>
      <p>12 月 Anthropic 的模拟客服实验里，另一个模型检查每次工具调用，平均每单成本多约 89%，准确率没提高。这个数字的分母是客服单。它既算不出游戏编辑器多花的 191 美元中有多少用于评估，也不能替录音室决定取消哪次试听。</p>
      <p>换模型时我会留下那块曾经漏铺的地面、曾经错位的字幕和原来的交付要求。只撤一项，重跑不同难度的样本。若原来会漏的仍漏，先看这次检查有没有能力看见它。若旧缺陷不再出现，再扩大样本，连返工代价一起算。</p>
      ${refs(own('s9-2','哪些前提需要重测'),link('Goog-07/s2-3','把检验前移'),link('Anth-21/s3-1','模拟客服的比较口径'))}
    </section>`
  }
  function paintCuts(s,ui){
    const {put,lock}=ui,r=s.run,p=s.pin
    put('saved',!p?'第一份字幕会自动留作参照。':r?'已留参照　'+reportSetup(p.setup)+'。':'这组选择还没试。参照仍是'+reportSetup(p.setup)+'。')
    lock('seal',!r||reportSetup(r.setup)===reportSetup(p.setup))
    put('cuts-old',p?`<b>参照稿　${reportSetup(p.setup)}</b><br>${oldCut(p)}`:'')
    let replyHtml='',tracks=''
    if(r){
      const fail=!!r.errors.length,correct=fail===(r.pick==='sendback')
      replyHtml=`${lead((correct?'预判吻合':'你猜'+(r.pick==='take'?'收下':'退回'))+'。')}<b>发行方${fail?'退回':'收下'}。</b>
        ${fail?'原因是'+r.errors.join('，')+'。':'时点和台词表都核过了。'}
        <p>${s.savedNow?(s.savedNow==='first'?'第一次试跑，已自动留稿。':'这次改留当前稿，旧参照已换下。')+'保留这份结果，只改一项再试。':compareCuts(p,r)}</p>`
      tracks=`<p>内部清单　${r.list?'字幕、带时码的台词表':'只有字幕'}。</p>
        ${track('生成者初稿',r.raw)}
        <p class="fg-checklog">${r.inspected?(r.amended?'按清单检查　乙句还在原位，已重做。':'按清单检查　没有改动。'):'这次未做成品检查。'}</p>
        ${track('交给发行方',r.final)}
        <p>${r.list?'附台词表，时码与交稿一致。':'没附台词表。发行要求里有这件事，内部清单没有。'}</p>`
    }
    put('cuts-result',replyHtml)
    put('strips',tracks)
  }


  // A separate transfer. Each envelope is a different possible ending of the same trial.
  const tries=[
    ['甲','新','竹青','逐段',24,'8/8'],
    ['乙','旧','竹青','逐段',29,'8/8'],
    ['丙','新','竹青','成品',16,'待补'],
    ['丁','新','茶白','成品',17,'8/8']
  ]
  const decisions={'':'请选择',go:'改用成品检查',keep:'经比较，保留逐段',wait:'材料不足，暂缓决定'}
  const packets={
    ruby:['红绳','茶白','8/8',5,'wait','unit'],
    cotton:['棉线','竹青','8/8',8,'keep','time'],
    wax:['封蜡','竹青','7/8',6,'keep','miss'],
    hemp:['麻绳','竹青','8/8',7,'go','both']
  }
  const causes={'':'选一项依据',miss:'试戴有误认',both:'双项全对且更快',unit:'设备对不上',time:'没有节约时间',code:'电信号全对'}
  const bandState=()=>({rows:[],decision:'',base:false,one:false,envelope:'ruby',newcall:'',cause:'',maximum:'',two:false,history:[]})
  const allowedPair=s=>s.rows.length===2&&s.rows.includes(0)&&s.rows.includes(2)
  const validNum=s=>/^\d{1,3}$/.test(s.maximum.trim())
  const maxMinutes=tries[0][4]-tries[2][4]-1
  function gradeBand(s){
    const [name,unit,score,cost,call,cause]=packets[s.envelope]
    const passTime=validNum(s)&&Number(s.maximum)===maxMinutes
    const rightAction=call===s.newcall,rightCause=cause===s.cause
    const pass=passTime&&rightAction&&rightCause
    const total=tries[2][4]+cost
    const evidence=unit!==tries[2][2]?'试戴的是茶白，丙的佩戴记录仍缺。':
      `丙试戴 ${score}，共用 16 ＋ ${cost} ＝ ${total} 分钟。${score!=='8/8'?'一人次误认已经不合约定。':total===24?'与逐段组同为 24 分钟。':'比逐段组快 '+(24-total)+' 分钟。'}`
    return {name,pass,passTime,rightAction,rightCause,call,cause,evidence}
  }
  function updateBand(s,k,v){
    if(k.startsWith('record-')||k==='decision'){
      if(k==='decision')s.decision=v
      else{
        const i=Number(k.slice(7))
        s.rows=s.rows.includes(i)?s.rows.filter(n=>n!==i):[...s.rows,i]
      }
      Object.assign(s,{...bandState(),rows:s.rows,decision:s.decision})
    }else if(k==='sign'){
      s.one=true
      s.base=allowedPair(s)&&s.decision==='wait'
    }else if(k==='envelope'){
      s.envelope=v
      s.two=false
      s.cause=s.newcall=''
    }else if(k==='check'){
      s.two=true
      if(gradeBand(s).pass&&!s.history.includes(s.envelope))s.history.push(s.envelope)
    }else{
      s[k]=v
      s.two=false
    }
  }
  function firstOpinion(s){
    if(!s.one)return ''
    if(!s.decision||s.rows.length!==2)return '请选两份记录，再写交接决定。现在勾了 '+s.rows.length+' 份。'
    if(!allowedPair(s)){
      const warning=[s.rows.includes(1)?'乙用的是旧模型。':'',s.rows.includes(3)?'丁在另一种设备上跑。':''].join('')
      return warning+'你要给新模型在竹青上的两种检查安排作比较。先把其余条件对齐，再谈能不能换。'
    }
    if(!s.base)return '配对可以保留。'+(s.decision==='go'?'你准备直接换。两次仪器读数都对，能说明戴着它的人都认对了吗？':'要判新安排没达标，得先区分缺记录和试出了错。')
    return '初判已存。甲与丙只改检查安排。丙的电信号对了，谁实际辨对了方向还查不到，暂缓决定。'
  }
  function secondOpinion(s){
    if(!s.two)return ''
    const r=gradeBand(s)
    if(!s.newcall||!s.cause||!validNum(s))return lead('请补全签字。')+'请先写决定、依据和最多增加的分钟数。用 0 到 999 之间的整数。'
    if(r.pass){
      const both=s.history.includes('hemp')&&s.history.includes('ruby')
      const flip=s.newcall==='wait'?'这封没能改变初判。':s.newcall==='go'?'这一封支持换法。':'这一封支持保留原法。'
      return `${lead(flip)}${r.evidence}<p>只剩 8 分钟的差距，最多用 7 整分钟。${both?'红绳、麻绳都写满分，决定却不同。它们各自替谁作证？':'再换一封，看哪种证据会改变这个决定。'}</p>`
    }
    const hint={unit:'把腕带颜色与丙的记录放在一起看。',time:'加上试戴后，还比参照快吗？',miss:'对照仪器和佩戴者各答对了几次。',both:'把实测成绩与加总后的时长分别对一遍。'}[r.cause]
    const duration=r.passTime?'独立算出的分钟上限可以保留。':
      (Number(s.maximum)>maxMinutes?'用满你填的 '+Number(s.maximum)+' 分钟，丙共用 '+(16+Number(s.maximum))+' 分钟。还能严格快于参照吗？':'若再多给一分钟，总时长会是多少？是否已经不能换？')
    return lead(r.rightAction?'决定可以保留。':'决定还需复核。')+(r.rightCause?'这项依据与信件相符。':'这项依据尚不支持签字。')+
      (r.rightAction&&r.rightCause?'':hint)+duration
  }
  function band(){
    return `<section id="forge-band">
      <h2>腕带指路八次，访客认对几次？</h2>
      <p>博物馆用腕带给访客指路，左转振一下长的，右转振两下短的。团队想让新模型编写“竹青”腕带的导览程序，取消开发中的逐段检查，只在成品阶段查。另有独立的试验员为每版验收，始终保留。</p>
      <p>馆方约定，仪器读到的八段电信号都要正确，访客蒙住方向标记也必须八次全猜对。连试戴在内的总时间还得<strong>严格短于</strong>同设备、同模型的逐段方案，才试用新办法。先挑出要比较的两份记录。</p>
      <div class="fg-plate" data-fg-page="band">
        <p>同一批转弯指令、同一组访客，四次仪器结果都是 8/8。下列数字是已花时间和访客盲辨结果。</p>
        <div class="fg-roll">
          ${tries.map(([id,m,u,k,t,p],i)=>btn('record-'+i,`<b>${id}　${m}模型 · ${u}</b><span>${k}检查　${t} 分钟　盲辨 ${p}</span>`,'fg-slip','aria-pressed="false"')).join('')}
        </div>
        ${reply('chosen')}
        ${field('decision','现在怎样交班',decisions)}
        ${actions(btn('sign','签下初判','ft-primary'))}
        ${reply('first')}
        <div id="fg-moreslips" hidden>
          <h3>试戴处寄来了四封信</h3>
          <p>每次只拆一封，均从初判重新推演。试戴记录都写着新模型、成品检查，路线与人员相同，时间另计。核实它能不能改变你的判断。</p>
          ${field('envelope','拆哪一封',Object.fromEntries(Object.entries(packets).map(([k,v])=>[k,v[0]])))}
          ${reply('letter')}
          <div class="fg-fields">${field('newcall','按这一封怎么办',decisions)}${field('cause','依据是什么',causes)}</div>
          <label class="fg-field"><span>另算一次。若丙补回本机的盲辨满分，试戴最多还能多花几整分钟才能换法？</span>
            <input id="fg-maximum" data-fg="maximum" type="text" inputmode="numeric" autocomplete="off" maxlength="3">
          </label>
          ${actions(btn('check','复核签字','ft-primary'))}
          ${reply('second')}
          ${slot('accepted','fg-old')}
        </div>
        ${undo('band','重选腕带记录')}
      </div>
      <p class="ft-note">腕带和读数都是练习材料。改动第一批记录或初判会撤下后面的意见，退回一步可以找回。一次小样试用不能保证所有访客都能辨认。</p>
      <p>回到你最近接手的项目，找一条想删掉的检查。先让原来那次失败重新发生，留下它发生时的版本和一份独立证据。等下一代模型来了，拿同一件事再试。</p>
      ${refs(own('s8-3','换自己的任务试一次'),link('Anth-12/s2-2','程序、模型与人各能验什么'))}
    </section>`
  }
  function paintBand(s,ui){
    const {get,put,lock}=ui
    tries.forEach((_,i)=>get('record-'+i).setAttribute('aria-pressed',String(s.rows.includes(i))))
    put('chosen',s.rows.length?'选了 '+s.rows.map(i=>tries[i][0]).join('、')+'。':'还没有选记录。')
    put('first',leadSentence(firstOpinion(s)))
    get('moreslips').hidden=!s.base
    lock('sign',s.base)
    const [name,unit,score,cost]=packets[s.envelope]
    put('letter',s.base?`${name}　${unit}腕带，访客盲辨 ${score}，试戴另用 ${cost} 分钟。`:'')
    put('second',s.base?secondOpinion(s):'')
    put('accepted',s.history.length?'<b>按各自来件分别留存</b>'+s.history.map(envelope=>{
      const r=gradeBand({...s,envelope})
      return `<p>${r.name} · ${decisions[r.call]}。${r.evidence}</p>`
    }).join(''):'')
  }


  function mount(host){
    const get=k=>host.querySelector('#fg-'+k)
    const ui={
      get,put:(k,html)=>{const x=get(k);if(x.innerHTML!==html)x.innerHTML=html},
      lock:(k,value)=>{get(k).disabled=!!value}
    }
    function ensureVisible(x,center=false){
      const r=x.getBoundingClientRect()
      if(center||r.top<118||r.bottom>window.innerHeight-18)x.scrollIntoView({block:'center',inline:'nearest'})
    }
    function focus(x,center=false){
      if(!x||x.disabled||x.closest('[hidden]'))return
      if(x.closest('#fg-grid'))for(const node of x.parentElement.children)node.tabIndex=node===x?0:-1
      if(host.ownerDocument.activeElement!==x)x.focus({preventScroll:true})
      ensureVisible(x,center)
    }
    get('grid').addEventListener('keydown',e=>{
      const node=e.target.closest('.fg-square')
      if(!node||e.ctrlKey||e.metaKey||e.altKey)return
      const i=Number(node.dataset.fg.slice(6))
      const to={
        ArrowUp:Math.max(i-4,col(i)),ArrowDown:Math.min(i+4,12+col(i)),
        ArrowLeft:col(i)?i-1:i,ArrowRight:col(i)<3?i+1:i,
        Home:4*row(i),End:4*row(i)+3
      }[e.key]
      if(to==null)return
      e.preventDefault()
      focus(get('point-'+to))
    })
    const pages={
      tile:[tileState,moveTile,paintTiles,'point-0'],
      tape:[tapeState,judgeTape,paintTape,'limit'],
      cuts:[cutState,reviseCuts,paintCuts,'engine'],
      band:[bandState,updateBand,paintBand,'record-0']
    }
    for(const root of host.querySelectorAll('[data-fg-page]')){
      const page=root.dataset.fgPage
      const [init,apply,draw,home]=pages[page]
      let s=init()
      const stack=[]
      function paint(){
        for(const node of root.querySelectorAll('input,select')){
          const value=s[node.dataset.fg]
          if(value!==node.value)node.value=value
        }
        draw(s,ui)
        ui.lock(page+'-undo',!stack.length)
      }
      function handle(e){
        const node=e.target.closest('[data-fg]')
        if(!node||!root.contains(node)||node.disabled||node.closest('[hidden]'))return
        const key=node.dataset.fg
        const field=node.matches('input,select')
        if(field){
          if(node.matches('select')&&e.type!=='change'||node.matches('input')&&e.type!=='input')return
          if(node.matches('select')&&node.selectedIndex<0){node.value=s[key];return}
          if(s[key]===node.value)return
        }else if(e.type!=='click')return
        if(key===page+'-reset'){
          s=init();stack.length=0
          paint();focus(get(home),true)
          return
        }
        if(key===page+'-undo'){
          const before=stack.pop()
          if(!before)return
          s=before.s
          paint()
          const back=get(before.key)
          focus(back&&!back.disabled&&!back.closest('[hidden]')?back:get(home),true)
          return
        }
        const next=copy(s)
        apply(next,key,node.value)
        if(JSON.stringify(s)!==JSON.stringify(next)){
          stack.push({s,key})
          s=next
          paint()
        }
        if(field){
          if(host.ownerDocument.activeElement===node)ensureVisible(node)
          return
        }
        const showReply=id=>focus(get(id).querySelector('.fg-lead'),true)
        if(key.startsWith('vote-'))showReply('tape-result')
        else if(key==='ends'||key==='whole')showReply('tile-result')
        else if(key==='revision')focus(get('aim'),true)
        else if(key==='take'||key==='sendback')showReply('cuts-result')
        else if(key==='seal')focus(get('engine'),true)
        else if(key==='sign')showReply('first')
        else if(key==='check')showReply('second')
        else if(key==='more'||key==='less')focus(node.disabled?get('limit'):node)
        else focus(node)
      }
      for(const event of ['click','input','change'])root.addEventListener(event,handle)
      paint()
    }
  }
  window.studyFeatures['Anth-10']={
    title:'做完三轮验收，就能判断这段音乐好听吗？',
    menu,render:()=>first()+taste()+studio()+cutPage()+band(),mount
  }
})()
