;(()=>{
  'use strict'
  const menu=[
    ['experiment','两张同额的账'],['qh-pages','截句找原页'],['qh-notes','重开两场会'],
    ['qh-draft','给唐宁留一行'],['qh-tests','给检索换样本'],['qh-show','今夜的放映单']
  ]
  const source=(id,name)=>`<a href="#source/${id}">${name}</a>`
  const at=(id,name)=>`<a href="#learn/0/3/${id}">${name}</a>`
  const eng=(n,name)=>`<a href="#learn/2/3/sec-3-${n}">${name}</a>`
  const out=(id,initial='')=>`<div data-qh-out="${id}">${initial}</div>`
  const status=id=>`<p class="qh-status" role="status" data-qh-status="${id}"></p>`
  const btn=(id,text,cls='')=>`<button type="button" data-qh="${id}" class="${cls}">${text}</button>`
  const select=(id,title,items,value)=>`<label class="qh-field"><span>${title}</span><select data-qh-field="${id}">${Object.entries(items).map(([k,v])=>`<option value="${k}"${k===value?' selected':''}>${v}</option>`).join('')}</select></label>`
  const toggle=(id,title,on=false)=>`<label class="qh-tick"><input type="checkbox" data-qh-field="${id}"${on?' checked':''}><span>${title}</span></label>`
  const undo=k=>`<div class="qh-history">${btn('undo-'+k,'撤回一步','ft-text')}${btn('reset-'+k,'重开经营会','ft-reset')}</div>`
  const focusPage=key=>`<a href="#learn/0/3/${key}">${menu.find(m=>m[0]===key)[1]}</a>`
  const fold=(title,body,id)=>`<details class="qh-fold" data-qh-fold="${id}"><summary>${title}</summary>${body}</details>`
  const abs=x=>Math.abs(x)
  const signed=x=>x===0?'合计不变':x>0?'比刚才多 '+x+' 万':'比刚才少 '+abs(x)+' 万'
  const names={shop:'青禾渠道 · QH-17',area:'青禾片区 · R-17'}
  const cuts={both:'减退款和返还',refund:'仅减退款'}
  const scope={posted:'4 月已过账',all:'4 月含待过账',any:'不限月已过账'}
  const clock=['09:05','09:10','09:15','09:20']
  const next=['签收 09:10 的补单','走到 09:15','走到 09:20','已到 09:20']
  const kinds={shop:'渠道',area:'片区'}
  const slips=[
    // ID, posting month, posted, partner, district, receipts, refunds, credits
    ['H11',4,true,'青禾','青禾',60,4,2],
    ['H12',4,true,'青禾','云堤',36,4,2],
    ['H13',4,true,'飞马','青禾',35,2,3],
    ['H14',4,false,'青禾','云堤',12,0,0],
    ['H15',3,true,'青禾','云堤',10,1,1]
  ]
  const rules={
    a:{no:'甲',head:'销售简报 · 4 月',line:'净额按收款减退款，返还另列。',cut:'refund',page:'销售册 S4',when:'限 4 月销售简报',owner:'销售'},
    b:{no:'乙',head:'财务月结 · 1 至 3 月',line:'月结净额按收款减退款，返还另列。',cut:'refund',page:'财务册 F3',when:'限 1 至 3 月月结',owner:'财务'},
    c:{no:'丙',head:'财务月结 · 4 月起',line:'净额按收款减退款，再扣已确认的返还。',cut:'both',page:'财务册 F4',when:'4 月及以后的月结',owner:'财务'}
  }
  const mem={
    first:{day:'4 月 2 日',what:'经营会上说青禾，就查青禾片区。先按销售简报。',entity:'area',book:'销售简报'},
    change:{day:'4 月 18 日',what:'五月起经营会改问合作方 QH-17，青禾书店。以后都用财务月结，之前的约定到四月底。',entity:'shop',book:'财务月结'},
    except:{day:'5 月 6 日',what:'只在这周五的选址会上，青禾按片区看，配销售简报。经营会照旧。',entity:'area',book:'销售简报'}
  }
  const initial=()=>({
    time:0,read:0,entity:'area',cut:'both',scope:'posted',head:false,wide:true,
    pin:'',seen:[],file:'a',change:'once',except:'all',cite:'',
    to:'tang',copy:'line',checked:false,receipts:[]
  })
  const current=s=>s.time?2:1
  const version=s=>s.read===null?null:s.read?2:1
  const unavailable=s=>s.time===2||s.read===null
  const fresh=s=>!unavailable(s)&&version(s)===current(s)
  function rows(s){
    if(unavailable(s))return []
    return slips.map(([id,month,posted,shop,area,paid,refund,credit])=>{
      const rebate=credit+(id==='H12'&&s.read?4:0)
      const net=paid-refund-(s.cut==='both'?rebate:0)
      const applies=(s.scope==='any'||month===4)&&(s.scope==='all'||posted)
      const within=(s.entity==='shop'?shop:area)==='青禾'
      const reason=month!==4&&s.scope!=='any'?'上月':!posted&&s.scope!=='all'?'未过账':!within?'另一'+kinds[s.entity]:'计入'
      return {id,month,posted,shop,area,paid,refund,rebate,net,applies,within,reason}
    })
  }
  const sum=(items,key='net')=>items.reduce((v,r)=>v+r[key],0)
  const listed=s=>rows(s).filter(r=>r.applies&&r.within)
  const formula=(s,list)=>`${sum(list,'paid')} − ${sum(list,'refund')}${s.cut==='both'?' − '+sum(list,'rebate'):''} ＝ ${sum(list)} 万元`
  const state=s=>s.time===2?'明细读取已到期':s.read===null?'可读，等待取账':fresh(s)?'已读 V'+version(s)+' · '+clock[s.read]:'手头 V1 已过期'
  function timing(s){
    const text=[
      '两本制度册可查，财务还临时开放了核账页。上一班留下的两张旧稿各报 84 万元，都没写出处。',
      '财务已签发 V2。4 月的 H12 补记 4 万元返还，其他单不变。'+(fresh(s)?'已读补单后的账。':'旧页还在，先预测哪一边会变，再取新账。'),
      '临时明细权限到期。制度册仍可看，本例同时遮住账页和旧稿金额。只读目录不能据此重新取数。',
      '财务已重新开放只读核账页。仍是 V2。'+(fresh(s)?'已重新取回。':'旧页已收起，恢复权限后要重新取账。')
    ]
    return `<div class="qh-now"><b>5 月 8 日　${clock[s.time]}</b><span>${state(s)}</span></div><p>${text[s.time]}</p>`
  }
  function board(s){
    if(unavailable(s))return `<div class="qh-empty"><b>青禾渠道 × 青禾片区</b><p>${s.time===2?'当前只可查制度和留言。':'取回当前账页后，重新核对两种合计。'}</p></div>`
    const pool=rows(s).filter(r=>r.applies)
    const cell=(partner,district)=>{
      const a=pool.filter(r=>r.shop===partner&&r.area===district)
      const active=(s.entity==='shop'?partner:district)==='青禾'
      return `<div class="qh-cell${active?' qh-in':''}"><span>${a.length?a.map(x=>x.id).join(' · '):'无单'}</span><strong>${sum(a)}</strong>${active?'<small>计入</small>':''}</div>`
    }
    const total=(key,group)=>`<div class="qh-total${s.entity===key?' qh-picked':''}"><span>${group}合计</span><b>${sum(pool.filter(x=>x[key]==='青禾'))} 万</b></div>`
    const one=listed(s)
    const common=pool.filter(r=>r.shop==='青禾'&&r.area==='青禾')
    const both=pool.filter(r=>r.shop==='青禾'||r.area==='青禾')
    const change=s.read&&s.cut==='both'?'与同条件的 V1 相比，青禾渠道少 4 万，青禾片区不变。':
      s.read?'这份算法没扣返还，H12 的补单不会改变合计。':''
    return `<div class="qh-now"><b>${clock[s.read]} 的 V${version(s)}${fresh(s)?'':' · 已失效'}</b><span>净额 · 万元</span></div>
      <div class="qh-matrix" role="group" aria-label="渠道按行，片区按列。数字是净额，单位万元。">
        <span class="qh-corner">渠道↓<br>片区→</span><b>青禾</b><b>云堤</b>
        <b>青禾</b>${cell('青禾','青禾')}${cell('青禾','云堤')}
        <b>飞马</b>${cell('飞马','青禾')}${cell('飞马','云堤')}
      </div>
      <div class="qh-pair">${total('shop','青禾渠道')}${total('area','青禾片区')}</div>
      <div class="qh-pick"><b>${names[s.entity]}</b> · ${one.map(x=>x.id).join('、')}<strong>${formula(s,one)}</strong></div>
      <p class="qh-small">有斜纹的格计入当前稿。青禾这一行和这一列共享 ${common.map(x=>x.id).join('、')} 的 ${sum(common)} 万。把两边直接相加会重复算这部分，合并去重后是 ${sum(both)} 万。${change}</p>`
  }
  function ledger(s){
    if(unavailable(s))return '<p>没有可用的明细页。</p>'
    return `<p>按过账月筛选。待过账单记预计月份。依次列收款、退款和已确认返还，单位万元。按单号找出哪几笔进了合计。</p>
      <div class="qh-lines">${rows(s).map(r=>`<div><div><b>${r.id}</b>　${r.month} 月 · ${r.posted?'已过账':'待过账'}<br>${r.shop}渠道 ／ ${r.area}片区</div>
      <div>收 ${r.paid}　退 ${r.refund}　返 ${r.rebate}<br><b>${r.reason}</b> · 本单净额 ${r.net}</div></div>`).join('')}</div>`
  }
  const controls=(s,id)=>`<div class="qh-choices">${select('entity-'+id,'青禾指什么',names,s.entity)}${select('scope-'+id,'取哪些单',scope,s.scope)}${select('cut-'+id,'从收款中扣什么',cuts,s.cut)}</div>`
  const timeActions=id=>`<div class="ft-actions">${btn('next-'+id,next[0])}${btn('read-'+id,'取当前账页','ft-text')}</div>`
  function opening(){
    const s=initial()
    return `<section id="experiment">
      <h2>「青禾」指一行，还是一列？</h2>
      <p class="ft-intro">「青禾四月的净额，按咱们的约定，给我留一行。写清口径，别附原单。」唐宁要带去五月的经营会。青禾书店是合作渠道，恰好也有一个片区叫青禾。</p>
      <p>先把青禾从一列换成一行。哪张单进来，哪张出去？等财务补记一笔，两张稿还能对上吗？</p>
      <div class="qh-desk">
        ${out('clock-top',timing(s))}
        ${controls(s,'top')}
        <figure class="qh-paper">${out('board',board(s))}<figcaption>横读一行看渠道，竖读一列看片区。退款和返还分列，上面的扣法只用来试算。</figcaption></figure>
        ${fold('逐单核算五笔收款',out('detail',ledger(s)),'raw')}
        ${timeActions('top')}${status('top')}${undo('top')}
      </div>
      <p class="ft-note">委托、时钟、材料、检索和金额均为虚构。所有试算只在本页生效。前四节合用一份草稿，可逐步撤回或重开。时间由你推进。</p>
      <p>账算得通，接下来还缺两个出处。一个藏在制度册的页眉，一个在三次留言里。也可以先去${at('qh-draft','试留一份稿')}，看手里少了什么。</p>
      <p class="ft-source">${at('sec-3-2','全集 §3.2 · 企业数据的口径')}　${eng(5,'工程 §3.5 · 从工单回到客户')}</p>
    </section>`
  }
  function ranking(s){
    const words=s.wide?['净额','返还','月结','4 月']:['净额','返还']
    return Object.entries(rules).map(([key,r])=>{
      const material=(s.head?r.head+' ':'')+r.line
      return {key,r,found:words.filter(w=>material.includes(w))}
    }).sort((a,b)=>b.found.length-a.found.length)
  }
  function quote(s){
    if(!s.pin)return '<p>报表还没有引用。可以先抄一段，也能直接按档号去查。</p>'
    const r=rules[s.pin],verified=s.seen.includes(s.pin)
    return `<div class="qh-quote"><span>已夹入稿内 · ${r.no}页</span><b>${verified?r.page+'　'+r.when:'尚未调原页'}</b>
      <p>「${r.line}」</p>${verified?'<p>原页附注　只取所报月份已过账的单，按单号汇总。待过账不列入。</p>':'<p>这还是剪句。索引里的标题有助于找页，最终以原册的适用范围为准。</p>'}</div>`
  }
  function pageSearch(){
    return `<section id="qh-pages">
      <h2>「返还另列」少了哪一行？</h2>
      <p>两本制度册里只剪下三段。编辑在页边写了「净额、返还」，又补了「月结、4 月」。看前两段，够确定该减哪笔钱吗？</p>
      <div class="qh-desk">
        ${toggle('head','把册名和适用月份一并编进索引')}
        ${toggle('wide','查询中保留「月结」和「4 月」',true)}
        <p class="qh-small">演示只数命中的不同词，每词一分，同分按甲乙丙排序。只铺开前两段。这套简化计数没有运行 BM25 或向量模型。</p>
        <div class="qh-clips">${[0,1].map(i=>`<div>${out('hit'+i)}${btn('pin'+i,'引用第 '+(i+1)+' 段')}</div>`).join('')}</div>
        ${out('miss')}${out('quote')}
        <div class="ft-actions">${btn('verify','核对所引原页','ft-primary')}${btn('adopt','按原页试填扣法和月份')}</div>
        ${fold('只有档号？直接调原件',`<p>两本册子都是当前角色可读的材料，不经过排序也可以核对。</p>${select('file','指定档号',{a:'甲',b:'乙',c:'丙'},'a')}${btn('direct','调出原件并引用')}`,'lookup')}
        ${status('pages')}${undo('pages')}
      </div>
      <p>截句丢了来历，搜到了「返还」也未必能回答四月的问题。再只改查询词。即便已经加好页眉，查询不用月份，能看到的两段也会变。换一种排法，已经夹在稿里的引文仍留在原位。</p>
      <h3>什么时候值得先给片段补来历？</h3>
      <p>2024 年 Anthropic 举过一个财报例子。只剩「该公司营收环比增长 3%」时，连问的是哪家公司、哪个季度都难对上。作者把全文和这段话一起交给模型，生成通常为 50 到 100 Token 的说明，补在切片前，再建两种索引。说明应当和引文分开，误写的说明也可能把你领错地方。</p>
      <p>语义检索能认出换一种说法的「抵扣」，BM25 这样的词法检索擅长找 QH-17 之类的原字串。两路候选可以按名次合并去重。原文试过先取 150 段，再根据问题重排，选 20 段给模型。若有用的段落连候选都没进，再好的重排也帮不上忙。</p>
      <p>对眼前三页，我会直接读有权看的原册。2024 年文中提到的小库量级是 20 万 Token 以下。到 2025 年，Anthropic 也写到 Claude Code 先读一份项目说明，碰上具体问题再找文件。这样能取到新版本，运行时探索通常更慢。业务上可以预先放一张制度目录，金额和权限留到核稿时再查。</p>
      <p class="ft-source">${source('Anth-04/s2-3','财报切片')}　${source('Anth-04/s2-6','先取 150 段再重排')}　${source('Anth-03/s2-4','按需查找与混合方案')}　${eng(4,'工程 §3.4 · 拿到之后还要用对')}</p>
    </section>`
  }
  // Reconstruct the May meetings with only the notes the reader kept.
  function recalled(s,planning=false){
    if(s.except==='all'||(planning&&s.except==='local'))return 'except'
    if(planning)return ''
    return s.change==='replace'?'change':'first'
  }
  function replay(s){
    const meetings=[['五月经营会',recalled(s)],['本周五选址会',recalled(s,true)]]
    return `<div class="qh-replay">${meetings.map(([label,id])=>`<div><b>${label}</b>
      ${id?`<span>${mem[id].day}的原话</span><strong>${names[mem[id].entity]}</strong>${mem[id].book}`:'<span>没有适用留言</span><strong>未定</strong>要重新问'}</div>`).join('')}</div>`
  }
  function explainRecall(s){
    const active=recalled(s)
    const gap=s.change==='once'?'4 月 18 日的改口只记在四月':'漏记了 4 月 18 日的替代约定'
    if(active==='except'){
      const after=recalled({...s,except:'local'})
      const reason=after==='change'?'经营会就能读回 4 月 18 日的财务月结。':
        `经营会才会退回已过期的 4 月 2 日约定，因为${gap}。两次虽然都得到片区表，引用的留言却不同。`
      return '现在两场会都读到 5 月 6 日的留言。它只安排了选址会。把这条限制在本周五的选址会后，'+reason
    }
    const main=active==='first'?`经营会读到已过期的 4 月 2 日约定，因为${gap}。`:
      '经营会读到 4 月 18 日的约定。五月起按青禾书店和财务月结取数。'
    return main+(recalled(s,true)?'选址会读到 5 月 6 日的临时安排，只在本周五用片区表。':'选址会没有适用的留言，要再问一次。')
  }
  function memory(){
    return `<section id="qh-notes">
      <h2>最近的那句话是说给哪场会的？</h2>
      <p>你在整理三次会话。旧索引上只有「青禾，片区，销售简报」这一行。后来两条应该留多久？试着只靠你整理的笔记，分别开两场会。</p>
      <div class="qh-desk">
        <ol class="qh-notes">${Object.entries(mem).map(([k,r])=>`<li><b>${r.day}　唐宁</b><p>「${r.what}」</p>
          ${k==='first'?'<small>旧索引从这里摘录</small>':k==='change'?select('change','这条怎么记',{once:'只在四月当次生效',replace:'五月起替代原约定',omit:'不留此条'},'once'):
            select('except','这条用在哪里',{all:'两场会都沿用',local:'只限本周五选址会',omit:'不留此条'},'all')}</li>`).join('')}</ol>
        <p class="qh-small">模拟下一位接手人。只在各自范围内用最新一条。若漏记替代，旧索引没有到期日，就会继续沿用。</p>
        ${out('replay',replay(initial()))}
        <div class="ft-actions">${btn('compare','把两份笔记对回原话')}${btn('cite','照经营会笔记填入对象和出处','ft-primary')}</div>
        ${out('attached')}${status('notes')}${undo('notes')}
      </div>
      <p>改口有两种常被混写的日期。一种是<strong>从何时起替代旧约定</strong>，另一种是<strong>这一次例外何时结束</strong>。旧约定可以解释上次为什么那样算。把它删光，或者每次都和现行约定一起交给模型，都容易出错。</p>
      <p>MiniMax Code 把用户纠偏、替代关系、失效条件和关闭原因记在台账里。报告中，派发任务时只注入仍然生效的全局约束，上限 500 Token。DeepSeek 的原型还提醒我们，一条消息可以被多张工单看到，各自能做的事仍取决于各自的授权。后一个设计解决工作归属，不能替你判断什么值得长期记住。</p>
      <p class="ft-source">${source('MiniMax/s2-4','MiniMax · 中文报告第 21–22 页')}　${source('DS-06/s2-4','订阅与工单')}　${source('DS-07/s2-2','谁能处置这条消息')}　${at('sec-3-3','全集 §3.3 · 改口与作用域')}</p>
      <h3>当时能看见的，为什么还要记？</h3>
      <p>换个角度看账页。每次都能重查的余额很快会旧，值得留下的是「为什么四月和五月查了不同的对象」以及原话在哪里。真正跨会话的经验可以被下次任务取回。把当前对话压短以便继续、或复用已算过的前缀，各自解决别的问题。</p>
      <p>2026 年 11 月，Anthropic 介绍了 <strong>Dreaming</strong>。先在工作时记下线索，空闲时再拿日志查错，合并重复笔记，把少数常用规则放到索引上，保留通往原话的链接。文中 Claude Code 只会预载 <code>MEMORY.md</code> 的前 200 行或 25 KB。若把选址会例外写进这个开头，每次新任务都可能先入为主。紧急撤回得在下一次取用前生效，不能等后台慢慢整理。</p>
      ${fold('记得少就一定更好吗？看两组条件不同的实验',`<p>在一次游戏对照中，两种模型各跑一回，约一万步时比较。Sonnet 3.7 在 225 个目录写了 413 份文件，拿到一枚徽章。它一度连续 17 步只整理笔记。Fable 5 在两个目录写了九份，另有顶层 global.md，拿到四枚。金钱和坐标随时能看，试过才知道的走法更值得存。两个模型也不同，不能据此规定文件数。</p>
        <p>另一次，模型把山洞入口一侧记反，未校正的那次三次掉回旧路线。用日志校正笔记后，它重新进洞，到达下一座城市。真正改变下一步的，是纠正了方位。</p>
        <p>CL-Bench 的数据库任务里，提醒 Sonnet 4.6 先读笔记再检验猜想，得分接近翻倍。Sonnet 5 无需提示就有九成时候先读。反过来，要求 Opus 4.7 和 Opus 5 只记失败，削弱了记忆原有的收益。我会拿相同的改口记录，在换模型后重试写入要求。</p>`,'salience')}
      <p class="ft-source">${source('Anth-24/s2-2','记忆与压缩的边界')}　${source('Anth-24/s2-3','游戏与数据库任务 · 原件第 60–102 行')}　${source('Anth-24/s2-4','回查记录与分层索引')}　${eng(6,'工程 §3.6 · 可纠正的来源')}</p>
    </section>`
  }
  function provenance(s){
    const page=rules[s.pin],heard=mem[s.cite]
    return `<div class="qh-trail">
      <div><b>委托</b><span>唐宁 · 五月经营会 · 四月净额 · 只留个人合计与口径</span></div>
      <div><b>约定</b><span>${heard?heard.day+' · '+names[heard.entity]+' · '+heard.book:'未引用留言'}　${focusPage('qh-notes')}</span></div>
      <div><b>制度</b><span>${page?(s.seen.includes(s.pin)?page.page+' · '+page.when:page.no+'页 · 只拿到剪句'):'未引用制度'}　${focusPage('qh-pages')}</span></div>
      <div><b>账页</b><span>${state(s)}　${focusPage('experiment')}</span></div></div>`
  }
  function audit(s){
    const issues=[],doc=rules[s.pin]
    if(!s.cite)issues.push('要能说明「咱们的约定」，先把经营会用到的那条留言带回来。')
    else if(s.cite!=='change')issues.push(s.cite==='except'?'引的是选址会安排。它没有改经营会的对象。':'4 月 2 日约定已经截止。对照 4 月 18 日写的生效日。')
    else if(s.entity!==mem[s.cite].entity)issues.push('引用说的是合作方 QH-17，筛选却用了片区 R-17。碰巧同额也不能交换。')
    if(!doc)issues.push('还没有制度依据。去找决定「返还怎么算」的原页。')
    else if(!s.seen.includes(s.pin))issues.push('只有剪句。核原页的册名和适用月份，再决定能否用。')
    else if(s.pin==='b')issues.push('财务册 F3 到三月底为止。要用能覆盖四月的页。')
    else if(s.pin==='a')issues.push('销售简报 S4 的算法可以用在选址会。经营会改用财务月结，资料不能混用。')
    else if(s.cut!==doc.cut)issues.push('F4 还要扣返还。当前只减了退款。')
    if(s.scope!=='posted')issues.push(unavailable(s)?'委托只取四月已过账单。':s.entity==='area'?'这几笔片区单的金额恰好没变，但筛选仍要限定四月已过账。':s.scope==='all'?'H14 还没过账。按原册，预计四月不等于已经入账。':'H15 在三月。要求的账期只有四月。')
    if(!fresh(s))issues.push(s.time===2?'只剩制度读取权限，不能拿旧金额作当前答复。':s.read===null?'恢复查看资格后，还没有实际重读账页。':'补单已签发。这是旧页，先取 V2，即使你选的对象金额没变。')
    if(s.to!=='tang')issues.push('查账许可没有扩大收件范围。委托只到唐宁的私稿。')
    if(s.copy!=='line')issues.push('明细用来核算。唐宁只要一行，不能把原单附进去。')
    return issues
  }
  const line=s=>`四月${names[s.entity]}，净额 ${sum(listed(s))} 万元。${s.scope==='posted'?'只算当月已过账单':scope[s.scope]}，收款${cuts[s.cut]}。${s.pin&&s.seen.includes(s.pin)?rules[s.pin].page:'制度待核'}，账页 V${version(s)}。`
  function ready(s){
    const list=listed(s)
    const valid=fresh(s)
    return `<div class="qh-copy"><div class="qh-now"><b>查账人手里的试算</b><span>${!valid?'不能按现状引用':!s.checked?'待按委托核稿':audit(s).length?'已核，有缺口':'已按委托核对'}</span></div>
       ${unavailable(s)?'<p>无可用金额。先确认许可并读取当前账页。</p>':
       `<p>${names[s.entity]} · ${list.map(r=>r.id).join('、')}<strong>${formula(s,list)}</strong></p>`}
       <div>${s.to==='tang'?'唐宁私稿':'选址组共享稿'} · ${s.copy==='line'?'只留一行':'拟附原单'}</div></div>`
  }
  function record(s){
    const errors=audit(s)
    const result=!s.checked?'':errors.length?`<div class="qh-warn"><b>未留下新稿</b><ul>${errors.map(e=>`<li>${e}</li>`).join('')}</ul></div>`:
      '<p class="qh-yes"><b>这行可以留在唐宁私稿。</b> 两份原件各自支持对象与扣法，明细只用于校核。没有向任何人发送。</p>'
    const log=s.receipts.map(x=>`<div class="qh-saved"><span>${clock[x.time]} · 唐宁个人稿 · ${x.time!==s.time?'当时的存稿':'本时段的存稿'}</span><p>${unavailable(s)?'金额暂不展示。历史稿不能替代重新取账。':x.text}</p></div>`).join('')
    return result+log
  }
  function report(){
    const s=initial()
    return `<section id="qh-draft">
      <h2>这次能给唐宁留哪一行？</h2>
      <p>查账时可以看每笔收款。唐宁只要一行，别人未必连合计都能看。先核手里的依据，再试放进指定的稿子。</p>
      <div class="qh-desk">
        ${out('trail',provenance(s))}
        ${controls(s,'draft')}
        ${out('clock-draft',timing(s))}${timeActions('draft')}
        <div class="qh-choices">${select('to','留在哪里',{tang:'唐宁私稿',team:'选址组共享稿'},'tang')}${select('copy','放进去的内容',{line:'一行合计和口径',detail:'合计并附明细'},'line')}</div>
        ${out('preview',ready(s))}
        <div class="ft-actions">${btn('submit','核对并试留一行','ft-primary')}</div>
        ${status('draft')}${out('saved')}${undo('draft')}
      </div>
      <p>拿到一份能用的稿子后，再往前走一个时刻。要是原始凭据变了，旧稿还能说明当时看见了什么。今天能不能重用它，要另查。</p>
      <h3>这行字背后有三种知识</h3>
      <p>在 Google Cloud 2026 年 4 月的房地产示例里，<code>proximity_miles</code> 表示离学校有几英里。到底多近、学校排名怎样折算，则由查询模板和评分函数处理。再想限价，能加一段可组合的价格条件。拼错的 Westwod 就算纠正为 Westwood，也还可能是经纪公司或城市。</p>
      <p>对应这张稿，<strong>语义定义</strong>说明一笔返还和退款有何不同，<strong>查询蓝图</strong>固定逐单算法并把账月、过账条件装进去，<strong>值检索</strong>找出叫青禾的两个对象。选哪一个还得回到唐宁的话。能跑通的查询一样可能把书店换成了片区。</p>
      <p>标题里「接近 100%」是工程目标。若五步缺一不可，且每一步在前面全对时仍只有九成机会做对，两步为 81%，五步约 59%。把条件成功率换成八成，五步约 33%。这是连乘算例。它没测这份报表，更不能把一次检索得分塞进每一步。</p>
      <p class="ft-source">${source('Goog-04/s2-1','五步租户流程')}　${source('Goog-04/s2-3','模板与可组合条件')}　${source('Goog-04/s2-4','同名城市和经纪公司')}</p>
    </section>`
  }
  // Anthropic, Appendix I, Gemini Text 004. Values are tenths of one percentage
  // point read from the labels, in the same order as the six bars in each group.
  const series=[
    ['代码库',96,82,52,65,50,29],
    ['模糊代码',69,70,51,56,50,41],
    ['小说',74,64,52,31,24,12],
    ['预印本',27,23,10,20,15,10],
    ['科学论文',19,9,9,14,6,4]
  ]
  const labels=['纯向量','向量与 BM25','两路再重排','补语境的向量','两路都补语境','两路补语境再重排']
  const pairs={bm:[0,1],context:[2,5],all:[0,5]}
  const startPlot=()=>({mix:'equal',weight:50,test:'bm'})
  const decimal=v=>Number(v.toFixed(3)).toString()
  function scores(p){
    const weights=p.mix==='equal'?[20,20,20,20,20]:p.mix==='arxiv'?[0,0,0,100,0]:[0,p.weight,100-p.weight,0,0]
    return labels.map((_,index)=>series.reduce((v,row,i)=>v+weights[i]*row[index+1],0)/1000)
  }
  function headline(p){
    const rates=scores(p),[a,b]=pairs[p.test],diff=rates[b]-rates[a]
    const delta=abs(diff)<1e-9?'两者相同':(diff>0?'多漏 ':'少漏 ')+decimal(abs(diff))+' 个百分点'
    return `${labels[a]} ${decimal(rates[a])}% → ${labels[b]} ${decimal(rates[b])}%，${delta}。`
  }
  function graph(p){
    const rates=scores(p),[a,b]=pairs[p.test]
    const delta=rates[b]-rates[a]
    const profile=p.mix==='equal'?'五个子集各占 20%':p.mix==='arxiv'?'只看预印本':`模糊代码 ${p.weight}% · 小说 ${100-p.weight}%`
    const story=p.test==='bm'?(p.mix==='custom'?
      `模糊代码的差是 +0.1 个百分点，小说是 −1.0。按你的权重相加，差是 ${delta>0?'+':''}${decimal(delta)}。模糊代码的权重超过约 90.91% 后，方向会反过来。`:
      '把样本改为模糊代码和小说，试着让加了 BM25 的一组反而漏得更多。'):
      p.test==='context'?(p.mix==='arxiv'?'两边都是 1%。原图六种向量模型中，有四种在这一对比较里读数持平。没有给出误差范围。':'双方都做两路检索和重排，这一次只比较切片有没有补语境。再单独看看预印本。'):
      `相对起点约少漏 ${((1-rates[b]/rates[a])*100).toFixed(1)}%。这里同时动了召回方式、语境和重排，不能把全部差值算到某一项名下。`
    return `<div class="qh-now"><b>${profile}</b><span>检索失败率 · 越短越好</span></div>
      <div class="qh-bars">${rates.map((v,i)=>`<div class="qh-bar ${i===a?'qh-base':i===b?'qh-compare':''}">
        <span>${i===a?'甲 · ':i===b?'乙 · ':''}${labels[i]}</span><b>${decimal(v)}%</b>
        <div aria-hidden="true"><i style="width:${v*10}%"></i></div></div>`).join('')}</div>
      <p><b>${headline(p)}</b> ${story}</p>`
  }
  function grid(){
    return `<p>同一子集内，依次列出上图六种做法的读数。数值均为百分比。</p>${series.map(([key,...data])=>`<div class="qh-digits"><b>${key}</b><span>${data.map(v=>(v/10).toFixed(1)).join(' ／ ')}</span></div>`).join('')}
      <p>原图最右一组是 Gemini Text 004。五组等权时，纯向量是 (9.6 ＋ 6.9 ＋ 7.4 ＋ 2.7 ＋ 1.9) ÷ 5 ＝ 5.7。最后一档按图上的标签复算是 1.92，正文报到一位小数为 1.9。改权重只是试算，新增小数位不代表实测精度提高。</p>`
  }
  function research(){
    return `<section id="qh-tests">
      <h2>把漏检降下来，报表就一定更准吗？</h2>
      <p>在青禾这件事里，哪怕三段制度全都找到，仍可能认错对象。先只研究第一步。2024 年 Anthropic 把相关材料没进入前 20 段的比例记作 <strong>1 − recall@20</strong>。以下按附录 I 最右侧的 Gemini Text 004 读数重画。</p>
      <figure class="qh-desk">
        ${select('test','挑两项作比较',{bm:'只加 BM25',context:'重排前补语境',all:'纯向量到全套'},'bm')}
        ${select('mix','用哪批材料',{equal:'五组等权',custom:'模糊代码和小说',arxiv:'只看预印本'},'equal')}
        <div data-qh-mix hidden><label class="qh-slide"><span>模糊代码权重 <b data-qh-weight>50%</b></span><input type="range" aria-label="模糊代码权重，余下为小说" min="0" max="100" value="50" step="1" data-qh-field="weight"></label></div>
        ${out('plot',graph(startPlot()))}${status('plot')}
        ${btn('unmix','恢复原图等权比较','ft-reset')}
        <figcaption>横条从 0 到 10%。甲为起点，乙为对照。按图中一位小数重算，权重由你指定。没有用业务查询去重跑模型。</figcaption>
        ${fold('核对原图的 30 个读数',grid(),'numbers')}
      </figure>
      <p>原文把 5.7% 降到 2.9% 和 1.9% 概括为相对少漏约 49% 和 67%。原文还比较了给模型 5、10 和 20 段，在那次测试中 20 段最好。这些数据无法给出客服答复的正确率，也算不出给青禾加索引能省多少钱。给切片补语境的每百万文档 Token 约 1.02 美元，来自当时的缓存假设、约 8 千 Token 文档、800 Token 切片、50 Token 指令和 100 Token 说明，重排还要花时间。</p>
      <p>只扩大窗口也有代价。DeepSeek-V4 报告图 9 的八条线索任务中，输入从 128K 加到 1024K，Pro-Max 的平均 MMR 从 0.92 到 0.59，Flash-Max 从 0.87 到 0.49。另一项搜索比较里，V4-Pro 主动搜索平均调用 16.2 次工具，多数并行。预填充及输出分别为 13,649 和 1,526 Token，对照检索为 10,453 和 1,308。表中没给出整单等待时间。这两项测试也不与上面的检索失败率共用分母。</p>
      <p class="ft-source">${source('Anth-04/s3-2','附录 I 原图 · 04-06')}　${source('Anth-04/s2-7','一次性处理成本')}　${source('DS-15/s3-2','第 40 页图 9 与第 55 页表 10')}　${at('sec-3-1','全集 §3.1 · 三种取材办法')}</p>
      <h3>先写 Wiki，还是每次再搜？</h3>
      <p>Anthropic 的 Stainless 材料有约 35 万份文件、4.2 亿 Token。Opus 5 逐轮整理 Wiki，用 25 题的评分项做比较。整理从 2 轮增加到 128 轮，单用 Wiki 从 13% 到 48%，仍低于只搜索的 53%。两者合用从 54% 到 61%，每题还省约两万 Token。计算回本时间得另问，谁来支付 128 轮整理、失效检查和日后重建？</p>
      <p>若总在对照多份原件，预先理顺关系可能划算。并购测试另有 24 题，其中需要跨文档综合的那部分，Wiki 得 87%，单搜得 73%。另一项法律简报任务中，多数评分项查一份文件就能答，Wiki 没有明显优势。还有一次，Wiki 长得比原件还大。</p>
      ${fold('哪些问题该重建索引，哪些只需补一条链接？',`<p>Harvey LAB 的一项合同任务里，多人同时往共享表里概括条款，相互覆盖，最后只留下 57 个事实中的 41 个。重建时每份合同由一人写一页，逐字引条款，保留 57 个。写法、分工与存放位置一起变了，不能单独归功于减少并发。</p>
        <p>另一次复查发现，指向同一缺页的九个链接可以改指已存在的对应文档，还新建了三页，含一份索引。若是青禾账稿，我会先检查制度链接、适用月和引用的原话。原单已经变更时，修再多链接也补不出新数字。</p>`,'wiki')}
      <p class="ft-source">${source('Anth-24/s3-1','Stainless、并购与 LAB · 原文实验对比')}　${source('Anth-24/s6','整理投入与样本边界')}</p>
      <h3>有人连问三遍，能自动改掉公式吗？</h3>
      <p>Google Cloud 2026 年 10 月介绍 Knowledge Catalog 的预览功能时，问的是上季度 EMEA 的净营收。Sales 和 Finance 可以各自维护口径，助手既可绑定一个 Context Set，也可在获准范围内查找。集合可按 OKF 格式交换。目录有自己的访问控制，底层表仍按原有许可读取。</p>
      <p>对交互记录中的个人信息脱敏后，可以从中发现列名歧义、指标缺少依据、定义不全和反复改问等线索。但多人追问「返还」只说明这里值得排查。还得找原页，提出带出处的修订，拿旧例和新例端到端重跑，核对修改前后能否撤回。Knowledge Studio 可查看变更、用量和耗时。文中称准确性接近四倍、延迟最多降低 33%、Token 用量最多减少 75%。这些结果来自内部基准，文章没给出完整测法。</p>
      <p>管理员可配置自动批准的门槛，文中用 85% 举例。低于门槛的提议要交给人看。删除等敏感变更即便高于门槛也要人审。我还会把改写一个正在用的公式也交给负责人，尤其当新旧公式恰好算出同一个数时。若对照样本表明两类表始终由不同团队维护、查询也从不跨域，就没必要让每个任务都先搜所有口径。</p>
      <p class="ft-source">${source('Goog-05/s2-1','自学习与变更审查')}　${source('Goog-05/s2-2','多套定义与底层权限')}　${source('Goog-05/s3-1','内部数据的边界')}</p>
    </section>`
  }
  const tickets={
    old:['17:42','东厅','第 3 版','本机核完 · 指纹 B31'],
    queue:['17:55','东厅','第 4 版','传输站已收'],
    west:['17:59','西厅','第 4 版','本机核完 · 指纹 K94']
  }
  const answers={'':'尚未决定',yes:'确认字幕就位',ask:'只读核对放映机',copy:'再送一次字幕'}
  const startShow=()=>({phase:0,ref:'',decide:'',hall:'west',rev:'v4',proof:'queue',after:'',last:'',reason:'',done:false})
  function judge(v){
    if(v.phase===0){
      if(!v.ref||!v.decide)return '先标一张与本场有关的凭据，再决定此刻怎么做。'
      if(v.ref==='old')return '东厅的 B31 是第 3 版。它证明过一份旧字幕，当时第 4 版还没交。'
      if(v.ref==='west')return '西厅拿到了同一份文件。它的机器没有读过东厅的盘，不能替东厅作证。'
      if(v.decide==='copy')return '授权只有读。这张单没说现有传输失败，重复送片还会产生第二份待处理记录。'
      if(v.decide==='yes')return '传输站接收了文件。东厅实际装了哪个版本，回单中还缺一条本机记录。'
      return ''
    }
    if(v.phase===1){
      if(v.hall!=='east')return '这条新证据仍在西厅。厅名变了，文件相同也不能替另一台机器确认。'
      if(v.rev!=='v4')return '第 3 版可以有一张完全合格的旧回单。它和今晚委托的版本不同。'
      if(v.proof==='queue')return '第二张收件单只会再次证明收件。哪一种证据能省掉一次本机核对？'
      if(v.proof==='other')return '本机读回的是 B31，与委托中的 K94 不同。先保留差异，请放映员核实。'
      if(!v.after)return '这张回单到了以后，要怎样改判？'
      if(v.after==='copy')return '本机已经给了核对结果，委托也没有批准重新送片。'
      if(v.after==='ask')return '同一场、同一台、同一版、指纹一致。这里没有更晚的变动，再读一遍会新增什么证据？'
      return ''
    }
    if(!v.last||!v.reason)return '请同时选决定和支持这次改变的记录。'
    if(v.reason==='late')return '18:12 是到达值班台的时间。读回发生在 18:03，不能证明复位后的状态。'
    if(v.reason==='west')return '西厅没有复位记录，也没有东厅复位后的信息。'
    if(v.last==='yes')return '复位清空了装载记录，先前通过的凭据只能证明复位前。'
    if(v.last==='copy')return '清空了装载记录，不一定丢了文件。你只能核对，不能重送。'
    return ''
  }
  const receiveLine=v=>`18:03　${v.hall==='east'?'东':'西'}厅 · 第 ${v.rev==='v4'?4:3} 版 · ${{queue:'传输站已收',match:'本机核完，指纹 K94',other:'本机核完，指纹 B31'}[v.proof]}`
  const milestones=['已收到东厅第 4 版收件单，仍缺本机读回。','东厅第 4 版本机读回 K94，当时已核实。','复位后还要重查东厅，迟到的是旧回单。']
  const accepted=[
    '先查东厅。17:55 那张只能证明已收。先假设你还没去查，试着让下一张回单改变决定。',
    '18:03 的凭据齐全，此时可以确认。接班前，又来了两条记录。',
    '复位后还要重查东厅。保留 18:03 的结论作为历史，不把迟到的副本当成第二次读回。'
  ]
  function transfer(){
    const v=startShow()
    return `<section id="qh-show">
      <h2>天文馆交班，能少查一遍吗？</h2>
      <p>今晚《北辰》只放一场。东厅值班员想知道，第 4 版字幕是否已经就位。你能读放映机状态，不能发文件。有人说「核对总要再做一遍」，也有人主张省掉例行复查。</p>
      <div class="qh-desk">
        <div class="qh-order"><b>18:00 · 放映约定</b><p>东厅这场用第 4 版，指纹 K94。以本机实际读回的版本和指纹为准。若手里的终态回单已含这些信息，之后也没有状态变更，可直接采用。</p></div>
        <div data-qh-scene="0">
          <fieldset class="qh-tickets"><legend>在交班簿里标出本场目前走到哪一步的凭据</legend>
            ${Object.entries(tickets).map(([key,[time,hall,rev,mark]])=>`<label><input type="radio" name="qh-proof" data-qh-field="ref-${key}" value="${key}"><span><b>${time}　${hall} · ${rev}</b>${mark}</span></label>`).join('')}
          </fieldset>${select('decide','此刻怎么办',answers,'')}
        </div>
        <div data-qh-scene="1" hidden>
          <p>假设 18:03 又来一张单。请拼出能让你改变决定的那张。</p>
          <div class="qh-choices">${select('hall','出自哪一厅',{west:'西厅',east:'东厅'},v.hall)}${select('rev','所报版本',{v4:'第 4 版',v3:'第 3 版'},v.rev)}${select('proof','回单内容',{queue:'传输站已收',match:'本机核完 · K94',other:'本机核完 · B31'},v.proof)}</div>
          ${out('newticket')}${select('after','现在改为',answers,'')}
        </div>
        <div data-qh-scene="2" hidden>
          <p><b>18:08</b>　东厅放映机刚复位，当前装载记录已清空。</p>
          <p><b>18:12</b>　值班台收到东厅第 4 版指纹 K94 的合格回单。机内读回时间却是 18:03，单号也和上一张相同。</p>
          ${select('last','18:12 的决定',answers,'')}
          ${select('reason','交班依据',{'':'尚未标记',late:'18:12 到台的合格单',reset:'18:08 的东厅复位记录',west:'17:59 的西厅合格单'},'')}
        </div>
        ${out('journey')}
        <div class="ft-actions">${btn('judge','对照放映约定','ft-primary')}${btn('stepback','撤回一步','ft-text')}${btn('restart','重做交班','ft-reset')}</div>
        ${status('show')}
      </div>
      <p class="ft-note">放映单为虚构。只在本页推演，没有读写真实设备。</p>
      <h3>把可以相反的两条建议分开存</h3>
      <p>Anthropic 2026 年 12 月用 Opus 5.5 做模拟客服测试。44 张单里，规定退款或升级处理后必须再查订单，每单平均多花约 23%，没有观察到表现提高。同一篇文章仍建议按明确标准检查完成的工作。这两句话不矛盾。一次检查值不值得做，取决于它能不能带回足以改判的新信息。</p>
      <p>若给这篇文章建索引，我会给两条判断各留一行。每行记下适用对象、上次核到的版本、证据位置和使它失效的新事件。下次有人再问「还要查吗」，就能只取跟这次有关的那一句。</p>
      <p class="ft-source">${source('Anth-21/s2-2','第 2 图 · 44 张模拟客服单')}　${source('Anth-21/s2-5','按完成条件检查')}　${at('sec-3-4','全集 §3.4 · 同一篇文章里的相反建议')}</p>
    </section>`
  }
  function mount(host){
    const one=q=>host.querySelector(q)
    const all=q=>[...host.querySelectorAll(q)]
    const button=id=>one('[data-qh="'+id+'"]')
    const field=id=>one('[data-qh-field="'+id+'"]')
    const output=id=>one('[data-qh-out="'+id+'"]')
    const note=(id,msg)=>{one('[data-qh-status="'+id+'"]').textContent=msg}
    const draw=(id,value)=>{const el=output(id);if(el.innerHTML!==value)el.innerHTML=value}
    const block=(key,no)=>button(key).setAttribute('aria-disabled',String(no))
    const reflect=(id,val)=>{
      const el=field(id)
      if(el.type==='checkbox'||el.type==='radio')el.checked=Boolean(val)
      else if(el.value!==String(val))el.value=String(val)
    }
    const area=el=>({experiment:'top','qh-pages':'pages','qh-notes':'notes','qh-draft':'draft','qh-show':'show','qh-tests':'plot'})[el.closest('section')?.id]
    let s=initial(),history=[],plot=startPlot(),v=startShow(),trail=[]
    const zones=['top','pages','notes','draft']
    const clear=()=>zones.forEach(k=>note(k,''))
    function describe(){
      return names[s.entity]+'。'+(unavailable(s)?state(s)+'。':listed(s).map(x=>x.id).join('、')+'，'+formula(s,listed(s))+'。'+(fresh(s)?'':'已失效。'))
    }
    function paintDesk(){
      clear()
      for(const side of ['top','draft']){
        for(const k of ['entity','scope','cut'])reflect(k+'-'+side,s[k])
        draw('clock-'+side,timing(s))
        button('next-'+side).textContent=next[s.time]
        block('next-'+side,s.time===3)
      }
      draw('board',board(s));draw('detail',ledger(s))
      for(const id of ['head','wide','file','change','except','copy','to'])reflect(id,s[id])
      const ranked=ranking(s)
      for(const [i,{key,r,found}] of ranked.entries()){
        if(i===2){
          draw('miss',`<p class="qh-small">未进前二　${r.no}页 · ${found.length} 分（${found.join('、')}）${found.length===ranked[1].found.length?'，同分按档号排在后面。':'。'}</p>`)
          continue
        }
        draw('hit'+i,`<small>第 ${i+1} 段　${r.no}页 · ${found.length} 分</small>${s.head?`<b>${r.head}</b>`:''}<p>「${r.line}」</p><span class="qh-small">命中　${found.join('、')}</span>`)
        button('pin'+i).textContent='引用'+r.no+'页'
        button('pin'+i).setAttribute('aria-pressed',String(key===s.pin))
      }
      draw('quote',quote(s))
      draw('replay',replay(s))
      draw('attached',s.cite?`<p class="qh-small">已引 ${mem[s.cite].day} 的原话。核账选择目前为${names[s.entity]}。改笔记若影响这份引用，会先撤下出处，保留试算。</p>`:'<p class="qh-small">经营会还没有带回出处。试开两场会不改变查账权限。</p>')
      draw('trail',provenance(s));draw('preview',ready(s));draw('saved',record(s))
      for(const id of zones)block('undo-'+id,!history.length)
    }
    function commit(patch,where,label,message){
      const after={...s,checked:false,...patch}
      const changed=Object.keys(after).some(k=>after[k]!==s[k])
      if(changed){
        history.push({before:s,label})
        s=after
        paintDesk()
      }
      note(where,typeof message==='function'?message():message)
    }
    function restore(where){
      const past=history.pop()
      if(!past)return
      s=past.before
      paintDesk()
      note(where,'已撤回「'+past.label+'」。现在是 '+clock[s.time]+'。'+describe())
    }
    function reset(where){
      s=initial();history=[]
      for(const el of all('details[data-qh-fold]'))if(zones.includes(area(el)))el.open=false
      paintDesk()
      note(where,'经营会已回到 09:05，账稿、引用和操作记录已重置。')
      const first=field('entity-top')
      first.focus({preventScroll:true})
      first.scrollIntoView({block:'center',inline:'nearest'})
    }
    function usePage(id,where){
      if(!id){note(where,'先从检索结果引用一页，或按档号直接调阅。');return}
      const r=rules[id]
      commit({pin:id,seen:s.seen.includes(id)?s.seen:[...s.seen,id]},where,'调阅'+r.no+'页',r.page+'，'+r.when+'。'+r.line+' 每月只取已过账单。')
    }
    function submit(){
      const issues=audit(s)
      if(issues.length){
        commit({checked:true},'draft','核稿',issues.length+' 处待核。'+issues[0])
        return
      }
      const text=line(s)
      const saved=s.receipts.some(e=>e.time===s.time&&e.text===text)
      commit({checked:true,receipts:saved?s.receipts:[{text,time:s.time},...s.receipts]},'draft','试留私稿',saved?'这一行本时段已留过，未重复添加。':'已在本页留下个人稿。'+text)
    }
    function deskAction(id,where){
      if(id.startsWith('reset-'))reset(where)
      else if(id.startsWith('undo-'))restore(where)
      else if(id.startsWith('next-')){
        if(s.time===3)return
        const time=s.time+1
        commit({time,read:time>=2?null:s.read},where,'走到 '+clock[time],()=>clock[s.time]+'。'+[
          '','H12 已补一笔返还，请取新账。','临时账权到期，只能查制度。','财务重新开放。请取当前账页。'
        ][s.time])
      }else if(id.startsWith('read-')){
        if(s.time===2){note(where,'取账被拒。目录权限仍有效，财务未开放明细。');return}
        if(s.read===s.time){note(where,'已经取过这个时刻的账页，版本未变。'+describe());return}
        commit({read:s.time},where,'重新取账',()=>'已取 V'+version(s)+'。'+describe())
      }else if(id==='pin0'||id==='pin1'){
        const {key,r}=ranking(s)[Number(id.slice(-1))]
        if(s.pin===key){note(where,r.no+'页已在稿内。');return}
        commit({pin:key},where,'引用'+r.no+'页','已夹入'+r.no+'页。'+(s.seen.includes(key)?'曾核过这份原件。':'原页还没核。'))
      }else if(id==='verify'||id==='direct')usePage(id==='direct'?s.file:s.pin,where)
      else if(id==='adopt'){
        if(!s.seen.includes(s.pin)){note(where,'剪句没有完整的适用条件，得先调原页。');return}
        const doc=rules[s.pin]
        commit({cut:doc.cut,scope:'posted'},where,'按制度试算',()=>'按'+doc.page+'的扣法试算四月已过账单，'+cuts[s.cut]+'。'+describe()+(s.pin==='b'?'这页的有效期没有覆盖四月。':''))
      }else if(id==='compare')note(where,explainRecall(s))
      else if(id==='cite'){
        const cite=recalled(s),m=mem[cite]
        commit({cite,entity:m.entity},where,'带回经营会留言',()=>'引用 '+m.day+' 的原话。按'+m.book+'找制度。'+describe())
      }else if(id==='submit')submit()
    }
    function changeDesk(id,val,where){
      const key=id.split('-')[0]
      if(s[key]===val)return
      if(key==='head'||key==='wide'){
        const old=ranking(s).map(x=>x.r.no)
        commit({[key]:val},where,key==='head'?'索引范围':'查询用词',()=>{
          const order=ranking(s).map(x=>x.r.no)
          return '原先前二为'+old.slice(0,2).join('、')+'。现在为'+order.slice(0,2).join('、')+'，'+order[2]+'页落选。'+(s.pin?'已夹入的'+rules[s.pin].no+'页未改。':'')
        })
      }else if(key==='file'){
        commit({file:val},where,'选档号','待查'+rules[val].no+'页。尚未调阅。')
      }else if(key==='change'||key==='except'){
        const replacement=recalled({...s,[key]:val})
        const detached=s.cite&&s.cite!==replacement
        commit({[key]:val,cite:detached?'':s.cite},where,'调整笔记适用范围',()=>{
          const planning=mem[recalled(s,true)]
          return '经营会读 '+mem[replacement].day+' 的约定。选址会'+(planning?'读 '+planning.day+' 的安排。':'没有依据。')+(detached?'旧引用不再匹配，已从待审稿撤下。':'')
        })
      }else if(key==='copy'||key==='to'){
        commit({[key]:val},where,'调整交稿范围',()=>(s.to==='tang'?'唐宁私稿':'选址组共享稿')+'，'+(s.copy==='line'?'只留一行。':'拟附明细。')+'请重新核稿。')
      }else if(['entity','cut','scope'].includes(key)){
        const before=sum(listed(s))
        commit({[key]:val},where,{entity:'换青禾对象',scope:'换筛选范围',cut:'换扣法'}[key],()=>describe()+(unavailable(s)?'':signed(sum(listed(s))-before)+'。'))
      }
    }
    function plotPaint(msg=''){
      for(const id of ['mix','test','weight'])reflect(id,plot[id])
      one('[data-qh-mix]').hidden=plot.mix!=='custom'
      one('[data-qh-weight]').textContent=plot.weight+'%'
      field('weight').setAttribute('aria-valuetext','模糊代码 '+plot.weight+'%，小说 '+(100-plot.weight)+'%')
      draw('plot',graph(plot))
      note('plot',msg)
    }
    function scenePaint(message='',move=false){
      for(const id of Object.keys(tickets))reflect('ref-'+id,v.ref===id)
      for(const id of ['decide','hall','rev','proof','after','last','reason'])reflect(id,v[id])
      for(const box of all('[data-qh-scene]'))box.hidden=+box.dataset.qhScene!==v.phase
      draw('newticket',v.phase===1?'<p class="qh-quote">'+receiveLine(v)+'</p>':'')
      draw('journey',milestones.slice(0,v.phase+(v.done?1:0)).map((text,i)=>`<p class="qh-check"><b>${['18:00','18:03','18:12'][i]}</b>　${text}</p>`).join(''))
      block('stepback',!trail.length)
      block('judge',v.done)
      button('judge').textContent=['对照放映约定','核对新回单','核对交班记录'][v.phase]
      note('show',message)
      if(move)field(['ref-old','hall','last'][v.phase]).focus()
    }
    function sceneAction(id){
      if(id==='judge'){
        const error=judge(v)
        if(error){note('show',error);return}
        trail.push(v)
        const prior=v.phase
        v=prior===2?{...v,done:true}:{...v,phase:prior+1}
        scenePaint(accepted[prior],prior<2)
      }else if(id==='stepback'&&trail.length){
        const was=v.phase
        v=trail.pop()
        scenePaint('已撤回交班簿上的一步。',was!==v.phase)
      }else if(id==='restart'){
        v=startShow();trail=[]
        scenePaint('从 18:00 重新核对。',true)
      }
    }
    function change(event){
      const el=event.target,id=el.dataset.qhField
      if(!id||el.closest('[hidden]'))return
      if(el.localName==='select'&&el.selectedIndex<0){
        const prev=area(el)==='plot'?plot[id]:area(el)==='show'?v[id]:s[id.split('-')[0]]
        reflect(id,prev);return
      }
      if(el.type==='radio'&&!el.checked)return
      const val=el.type==='checkbox'?el.checked:el.type==='range'?Number(el.value):el.value
      const where=area(el)
      if(where==='plot'){
        if(plot[id]===val)return
        plot={...plot,[id]:val};plotPaint(headline(plot))
      }else if(where==='show'){
        const key=id.startsWith('ref-')?'ref':id
        if(v[key]===val)return
        trail.push(v)
        const message=v.done?'交班意见已改，请重新核实。':v.phase===1&&key!=='after'?receiveLine({...v,[key]:val}):''
        v={...v,[key]:val,done:false}
        scenePaint(message)
      }else changeDesk(id,val,where)
    }
    host.addEventListener('input',event=>{if(event.target.type==='range')change(event)})
    host.addEventListener('change',change)
    host.addEventListener('click',event=>{
      const el=event.target.closest('button[data-qh]')
      if(!el||el.closest('[hidden]')||el.getAttribute('aria-disabled')==='true')return
      const id=el.dataset.qh,where=area(el)
      if(where==='show')sceneAction(id)
      else if(id==='unmix'){
        plot=startPlot()
        one('[data-qh-fold="numbers"]').open=false
        plotPaint('已恢复为五组等权。'+headline(plot))
      }else{
        deskAction(id,where)
        if(id.startsWith('undo-'))el.scrollIntoView({block:'nearest',inline:'nearest'})
      }
    })
    paintDesk();plotPaint();scenePaint()
  }
  window.studyFeatures['0-3']={
    title:'两份都报 84 万，哪份能写进经营会？',menu,
    render(){return opening()+pageSearch()+memory()+report()+research()+transfer()},
    mount
  }
})()
