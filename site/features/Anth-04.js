;(()=>{
  'use strict'
  const menu=[
    ['experiment','谁找回了这句话'],['cr-index','前面多出的一句'],
    ['cr-pairs','少漏 67% 和谁比'],['cr-edition','只改了封面'],
    ['cr-records','唱片馆换索引']
  ]
  const names='甲乙丙丁戊己'
  const btn=(k,label,c='')=>`<button type="button" data-cr="${k}" class="${c}">${label}</button>`
  const ref=(loc,label)=>`<a href="#source/${loc}">${label}</a>`
  const here=(id,label)=>ref('Anth-04/'+id,label)
  const fig=(i,label)=>`<button type="button" class="ft-text" aria-haspopup="dialog" data-exhibit="${i}">${label}</button>`
  const field=(name,title,options,value)=>`<label class="cr-field"><span>${title}</span>
    <select name="cr-${name}">${Object.entries(options).sort(([a],[b])=>Number(b==='')-Number(a==='')).map(([k,t])=>`<option value="${k}"${String(value)===k?' selected':''}>${t}</option>`).join('')}</select></label>`
  const out=(id,body='')=>`<div data-cr-out="${id}">${body}</div>`
  const say=(id,body='')=>`<div data-cr-out="${id}" class="cr-say" role="status" aria-atomic="true">${body}</div>`
  const back=(id,label)=>`<div class="ft-actions cr-back"><button type="button" class="ft-text" data-cr="${id}-back" aria-disabled="true">撤回一步</button>${btn(id+'-reset',label,'ft-reset')}</div>`

  // The visible slip, the document it belongs to and its generated locator stay distinct.
  const clips=[
    ['ACME 2023 二季度 营收 环比 见附表','ACME 2023 年二季度营收环比变化见附表。','本页只有指向附表的提示，没写变化幅度。'],
    ['ACME 2023 二季度 营收 同比 8%','ACME 2023 年二季度营收同比增长 8%。','同比拿去年同期作比较。这里问的是和上一个季度比。'],
    ['同舟 2023 二季度 营收 环比 9%','同舟 2023 年二季度营收环比增长 9%。','这份季报属于同舟，和 ACME 无关。'],
    ['该公司 营收 比上季 3%','该公司营收比上一季度增长了 3%。','这一页给出了要找的环比增幅。'],
    ['本季 营收 环比 5%','本季营收环比增长 5%。','误贴的说明把它放到了二季度，不能照抄。'],
    ['ACME 2023 二季度 利润 环比 6%','ACME 2023 年二季度利润环比增长 6%。','这一页说的是利润，不能拿来报营收。']
  ]
  const query=['ACME','2023','二季度','营收','环比']
  const header=(i,swap=false)=>`${i===2?'同舟':'ACME'} 2023 ${i===(swap?3:4)?'一季度':'二季度'}`
  const headChoices={off:'不补说明',late:'交稿时才附说明',both:'建两种索引前都补',bad:'建库前补，但两季贴反'}
  const ways={both:'向量与 BM25 合并',vec:'只用向量',lex:'只用 BM25'}
  const take={1:'1 段',2:'2 段',3:'3 段',4:'4 段',5:'5 段',6:'6 段'}
  const initial=()=>({head:'off',way:'both',take:'3',code:false,rerank:false,decision:'',pin:null})
  const vecTerms=words=>[...new Set(words.map(t=>t==='比上季'?'环比':t)
    .filter(t=>query.includes(t)||['同舟','一季度','利润','同比'].includes(t)))]
  function search(s){
    const prep=s.head==='both'||s.head==='bad',depth=Number(s.take)
    const tokens=s.code?[...query,'F-17']:query
    const rows=clips.map(([text,body,reason],id)=>{
      const note=header(id,s.head==='bad')
      const label='F-'+(id+14)
      const words=[...(prep?note+' '+text:text).split(' '),label]
      const terms=vecTerms(words),matches=query.filter(x=>terms.includes(x)).length
      return {id,key:names[id],body,reason,words,terms,label,note:s.head==='off'?'':note,
        vec:matches/Math.sqrt(terms.length*query.length),check:matches*2+Number(body.includes('%'))+(s.code&&label==='F-17'?6:0)}
    })
    const length=rows.reduce((sum,row)=>sum+row.words.length,0)/rows.length
    const dfs=tokens.map(q=>rows.filter(r=>r.words.includes(q)).length)
    for(const r of rows){
      r.lex=tokens.reduce((sum,q,i)=>{
        const f=r.words.filter(w=>w===q).length
        return sum+Math.log((rows.length+1)/(dfs[i]+.5))*2.2*f/(f+1.2*(.25+.75*r.words.length/length))
      },0)
    }
    const sortBy=key=>rows.slice().sort((a,b)=>b[key]-a[key]||a.id-b.id)
    const vec=sortBy('vec'),lex=sortBy('lex')
    const lanes=[...(s.way!=='lex'?[vec]:[]),...(s.way!=='vec'?[lex]:[])]
    for(const r of rows){
      r.fusion=lanes.reduce((sum,lane)=>{
        const rank=lane.indexOf(r)+1
        return sum+(rank<=depth?1/(2+rank):0)
      },0)
    }
    const merged=sortBy('fusion').filter(r=>r.fusion>0)
    const pool=merged.slice(0,depth),sent=pool.slice()
    if(s.rerank)sent.sort((a,b)=>b.check-a.check)
    return {rows,vec,lex,merged,pool,sent,length,dfs,tokens,top:sent[0],target:rows[3],depth}
  }
  const sequences=arr=>arr.map(row=>row.key).join('、')
  const order=(arr,focus)=>arr.map(r=>`<b${r===focus?' class="cr-track"':''}>${r.key}</b>`).join(' ')
  function slip(r){
    return `<div class="cr-snip">
      <div class="cr-stub"><span>第 1 名</span><b>${r.top.key}</b></div>
      <div><small>${r.top.note?'附上的定位句　'+r.top.note:'没有附定位句'} · ${r.top.label}</small>
      <p>“${r.top.body}”</p></div></div>`
  }
  function proof(s,r){
    if(!s.decision)return ''
    const ok=r.top===r.target,adopt=s.decision==='use'
    const verdict=ok?(adopt?'这次可以写。':'可以再看一眼页眉。'):(adopt?'这句还交不了。':'退回有据。')
    const mismatch=s.head==='bad'&&r.top.note!==header(r.top.id)
    return `<b>${verdict}</b> ${r.top.key}（${r.top.label}）的原页抬头是「${header(r.top.id)}」。${r.top.reason}`+
      (ok&&mismatch?'原页找对了，附上的季度却写反了。先纠正定位句。':'')+
      (ok?'引用时同时带上原页抬头和段落。':mismatch?'对照丁、戊两页的抬头，再重建索引。':'沿下面的名单追查，含有上季对比和数字的原页在哪里落选？')
  }
  function explain(s,r){
    const {pool,target,merged,depth,sent}=r
    if(sent[0]===target)return pool[0]===target?(s.rerank?'初选就排第一，重排没有改变首位。':'初选就找到了丁，没用重排。'):`丁在初选排第 ${pool.indexOf(target)+1}，重排后才到了第一。`
    if(!merged.includes(target))return `丁没进${s.way==='both'?'任何一路':'这一路'}的前 ${depth} 段，${s.rerank?'重排没有读到它。':'后面看不到它。'}`
    if(!pool.includes(target))return `丁在合并后排第 ${merged.indexOf(target)+1}，只取 ${depth} 段时被截掉。`
    if(!s.rerank)return `丁在初选排第 ${pool.indexOf(target)+1}。只交一段，交的是${sent[0].key}。`
    return `重排读到了丁，给了 ${target.check} 分。${sent[0].key}有 ${sent[0].check} 分，排在了前面。`
  }
  function outcome(s,r){
    const code=s.code&&s.way==='vec'?'本页的手工向量认不出档号。'+(s.rerank?'重排另读档号，初选里匹配的段落能加 6 分。':''):''
    return `${r.top.key}排第一。${explain(s,r)}${code}${s.head==='late'?'说明只交给写稿人，没参与这次选段。':''}`
  }
  function trails(s,r){
    const lane=(name,rows,more='')=>`<div class="cr-lane"><span>${name}</span><div>${order(rows,r.target)}</div>${more?`<small>${more}</small>`:''}</div>`
    const v=r.vec.slice(0,r.depth),b=r.lex.slice(0,r.depth)
    return `<div class="cr-path">
      ${s.way!=='lex'?lane('向量',v):''}
      ${s.way!=='vec'?lane('BM25',b):''}
      ${s.way==='both'?lane('合并去重',r.merged,`${2*r.depth} 个名次，${r.merged.length} 段原文`):''}
      ${lane('初选',r.pool)}
      ${lane(s.rerank?'重排':'保持原序',r.sent,'只交第一段')}
      </div><p class="cr-caption">从左到右按名次读。同一段只留一份。丁出现时用双线框标出。</p>`
  }
  const describe=s=>`${s.code?'带 F-17':'不带档号'}，${headChoices[s.head]}，${ways[s.way]}，取 ${s.take} 段，${s.rerank?'重排':'不重排'}`
  function pinned(s,r){
    if(!s.pin)return '<p class="cr-caption">留下现在的排法，再只改一项。可以对调两次的结果。</p>'
    const p=s.pin,was=search(p)
    const changed=['head','way','take','code','rerank'].filter(k=>p[k]!==s[k]).length
    return `<div class="cr-before"><b>留底 · ${was.top.key}排第一</b><p>${describe(p)}。初选有${sequences(was.pool)}。${explain(p,was)}</p>
      <p>${p.decision?proof(p,was):'当时没有核原页。'}</p>
      <p>现在${changed?`改了 ${changed} 项`:'沿用同一排法'}。${r.top===r.target&&was.top!==was.target?'丁这次到了第一。':was.top.id===r.top.id?'第一名没换。':`第一名从${was.top.key}换成${r.top.key}。`}</p></div>`
  }
  function calculation(s,r){
    return `<p>每段先按原页核对，再看实际送进索引的词。用空格分词，略去助词。同一个词可以重复。</p>
      <div class="cr-rows">${r.rows.map(row=>`<div class="cr-row">
        <b>${row.key}</b><div><p>原页 · ${header(row.id)}　“${row.body}”</p><p>索引 · ${row.words.join(' ')}</p>
        <p class="cr-caption">向量 ${row.vec.toFixed(3)}（第 ${r.vec.indexOf(row)+1}） · BM25 ${row.lex.toFixed(3)}（第 ${r.lex.indexOf(row)+1}）</p>
        <p>${s.way==='both'?(row.fusion?'合并得分 '+row.fusion.toFixed(3):'两路均未选')+' · ':''}${!r.pool.includes(row)?'未进初选':s.rerank?'重排 '+row.check+' 分':'初选第 '+(r.pool.indexOf(row)+1)+'，未重排'}</p></div></div>`).join('')}</div>
      <p>两路都列出分数供查验。只开一路时，另一路不参与选段。</p>
      <p><b>向量。</b> 手工设九个词位。问题的五个基本词，加上同舟、一季度、利润、同比。把「比上季」并到「环比」。出现记 1，否则记 0。两边重合的词数除以各自词数乘积的平方根，就是余弦相似度。档号不在这九个词位里。</p>
      <p><b>BM25。</b> 按原词逐项计分，不合并同义词。按 ${r.tokens.join('、')} 的次序，含这个词的段数 d 分别为 ${r.dfs.join('、')}。全库平均段长 L 约为 ${Number(r.length.toFixed(2))} 个词。某词在当前段出现 f 次，段长为 l，则这一项是</p>
      <p class="cr-math">ln(7 ÷ (d + 0.5)) × 2.2f ÷ [f + 1.2 × (0.25 + 0.75l ÷ L)]</p>
      <p><b>合并。</b> 每路入选的段落，各记 1 ÷（2 ＋ 名次）分，同一段的分数相加。这里只取合并后的前 ${r.depth} 段。每路和合并时同分按甲至己排。</p>
      <p><b>重排。</b> 初选段落每对上一个基本词得 2 分，允许「比上季」这个同义说法。原句有百分数再加 1 分。若问题带了档号，完全对上另加 6 分。同分保留初选次序。打分时只看建索引用的字句，看不见原页。以上都是本页规则。</p>`
  }

  function opening(){
    const s=initial(),r=search(s)
    return `<section id="experiment">
      <h2>五个词都搜到了，能写进稿子吗？</h2>
      <p class="ft-intro">编辑只问一句，ACME 在 2023 年二季度，营收环比增长了多少？检索系统每次只交一段。先凭这段决定要不要用，再看它从哪一页来。</p>
      <div class="cr-desk" data-cr-panel="find">
        <div class="cr-query"><small>检索词</small> ${query.map(x=>`<span>${x}</span>`).join(' ')}<span data-cr-code hidden>F-17</span></div>
        ${out('slip',slip(r))}
        <div class="ft-actions">${btn('use','凭这段报数','ft-primary')}${btn('decline','退回去，再找')}</div>
        ${say('proof')}
        <p>库里还有一段，编号是丁。<b>“${r.target.body}”</b> 谁家的哪一季？先试着只开重排，再把补说明的时间提前。</p>
        <div class="cr-picks">
          ${field('head','什么时候补公司和季度',headChoices,s.head)}
          ${field('way','怎样找段落',ways,s.way)}
          ${field('take','每路和初选各取几段',take,s.take)}
          <label class="cr-tick"><input type="checkbox" name="cr-rerank">按问题重排初选</label>
        </div>
        <label class="cr-tick"><input type="checkbox" name="cr-code">编辑找到了附表档号，查询加上 F-17</label>
        ${say('fate',outcome(s,r))}
        ${out('trails',trails(s,r))}
        <div class="ft-actions">${btn('pin','留下这次搜索')}${btn('swap','对调两次搜索','ft-text')}${btn('review','回看第一名','ft-text')}</div>
        ${out('pinned',pinned(s,r))}
        ${back('find','重搜六段')}
        <details class="cr-fold"><summary>拆开六段，复算每一路的名次</summary>${out('numbers',calculation(s,r))}</details>
      </div>
      <p class="ft-note">问题改写自 Anthropic 的 ACME 示例，丁是原句译文。其余片段、档号、抬头、切词与排序参数为本站虚构。每段都编了一个档号。这里只在本地算六段，向量用手工词位，重排按字段打分，未调用模型。改条件会自动重新搜索。</p>
      <p>再试一条路。关掉说明，开着重排，每路取三段，查询带上档号。先只用向量，再合并 BM25。哪一路把丁送到了重排面前？</p>
      <p>试试让两季的说明贴反。即使两路都交出同一个档号，两路也可能读了同一行错话。核对时我会让编辑打开被引的那一页，分开看原有的抬头、正文和后来补的说明。</p>
      <p class="ft-source">${here('s2-3','ACME 的英文原句')}　${here('s2-2','双路检索与合并')}　${fig(1,'看传统检索原图')}</p>
    </section>
    <section id="cr-index">
      <h2>这句说明，究竟在哪一刻有用？</h2>
      <p>把说明留到交稿时，编辑可以多一条线索，检索用的还是旧目录。要让丁有机会凭公司名入围，得在编目录时就给它补上来历。2024 年 9 月，Anthropic 把这个做法叫作 Contextual Retrieval。</p>
      <figure class="cr-press">
        <div class="cr-bound"><b>建库时</b><span>整份季报 ＋ 丁的原句</span></div>
        <div class="cr-sheet"><small>由模型补写，不能当原话引</small>
          <p>ACME 2023 年第二季度的申报文件。上一季度的营收是 3.14 亿美元。</p>
          <small>原始摘句</small><p>该公司营收比上一季度增长了 3%。</p>
        </div>
        <div class="cr-split"><b>语义向量索引</b><b>BM25 词法索引</b></div>
        <div class="cr-bound"><b>有人问时</b><span>两路合并去重，取 150 段</span></div>
        <div class="cr-keep" aria-hidden="true">${'<i></i>'.repeat(15)}</div>
        <p>按问题重排，取 20 段交给写答复的模型。</p>
        <figcaption>按原文架构图与正文重绘。每格 10 段，左边加重的两格表示保留的数量。重排能让原先靠后的段落上来，留下的未必是原先的前 20 段。</figcaption>
      </figure>
      <p>3.14 亿美元只出现在示例补写的语境里。作者没附整份财报，不能仅凭补写的说明确认这笔金额。实际建库时，作者把全文放在前面，让 Claude 3 Haiku 读完，再针对每一段写通常 50 至 100 个 Token 的说明。同一份摘要贴在每一段上，作者说试过，收效有限。术语跨文档时，可以试着给写说明的模型附术语表。</p>
      <p>两路有各自的长处。向量能把「比上一季度」和「环比」拉近。原文另举了错误码 TS-999，按字面查这一串常能避开大堆泛谈报错的文章。BM25 会看词在库中有多稀有、段落有多长，重复出现的词每多一次贡献会变小。作者说按名次合并，没有公开具体公式。</p>
      <p>文中用 Cohere 重排，把问题和入围段落一起打分。虽然可以并行打分，重排仍然多了一步。扩大初选通常会增加开销，缩短最后给模型的材料又可能省时间。我会另测用户总共等了多久。交给模型的段数，作者试了 5、10、20 三档，在这批材料里选了 20。太多无关段落也会妨碍作答。</p>
      <p class="ft-source">${fig(2,'看建库原图')}　${fig(4,'看合并与重排原图')}　${here('s2-4','生成说明的提示词')}　${here('s2-5','另外三种做法')}　${here('s2-6','候选规模与模型')}</p>
    </section>`
  }

  // Appendix I. Integers are tenths of a percentage point, in the printed legend order.
  const appendix=[
    [[99,92,49,72,49,29],[77,81,56,62,53,21],[91,94,55,54,55,33],[101,105,54,82,56,29],[88,70,56,67,49,29],[96,82,52,65,50,29]],
    [[85,71,52,39,41,37],[76,66,52,62,46,42],[91,88,52,68,54,37],[79,72,52,77,51,42],[108,81,51,59,52,41],[69,70,51,56,50,41]],
    [[130,78,55,70,29,14],[131,68,48,78,28,11],[190,85,53,80,29,11],[179,97,59,79,33,17],[95,79,55,42,28,13],[74,64,52,31,24,12]],
    [[35,27,10,29,20,10],[22,23,10,20,16,10],[154,52,16,46,26,10],[142,46,15,44,19,10],[70,40,11,25,19,11],[27,23,10,20,15,10]],
    [[38,16,7,27,10,4],[32,14,9,23,9,3],[58,19,9,36,10,6],[47,16,7,33,8,5],[37,17,9,25,8,5],[19,9,9,14,6,4]]
  ]
  const models=['Voyage-2','Voyage Large-2','Cohere 多语 v3.0','Cohere 英语 v3.0','Gemini 001','Gemini Text 004']
  const short=['V2','VL','多语','英语','G1','G4']
  const sets=['代码库','模糊代码查询','小说','arXiv 论文','科学论文','五组等权均值']
  const recipes=['纯向量','向量加 BM25','混合后重排','补说明的向量','补说明的混合','补说明的混合再重排']
  const firstPair=()=>({set:'5',model:'5',left:'0',right:'5'})
  const numbers=(s,m=Number(s.model),d=Number(s.set))=>d===5?
    recipes.map((_,i)=>Math.round(appendix.reduce((sum,group)=>sum+group[m][i],0)/5)):appendix[d][m]
  const dec=n=>(n/10).toFixed(1)
  const delta=n=>n===0?'0.0':(n<0?'−':'+')+dec(Math.abs(n))
  const difference=(s,m,d)=>{const row=numbers(s,m,d);return row[s.right]-row[s.left]}
  function pairProof(s){
    const row=numbers(s),start=row[s.left],end=row[s.right],gap=end-start
    const modes=i=>[i>=3,i%3>=1,i%3===2]
    const a=modes(+s.left),b=modes(+s.right)
    const changes=['定位说明','BM25','重排'].filter((_,i)=>a[i]!==b[i])
    const test=changes.length===0?'两边用了同一行。换一边再比。':
      changes.length===1?`这对只改了${changes[0]}。`:`两边同时改了${changes.join('、')}，不能把差额只算给其中一项。`
    const fewer=gap<0?'下降':'上升'
    return `<b>${models[s.model]} · ${sets[s.set]}</b>
      <p>从 ${dec(start)}% 到 ${dec(end)}%。${gap?`${fewer} ${dec(Math.abs(gap))} 个百分点。相对${fewer}约 ${(Math.abs(gap)*100/start).toFixed(1)}%。`:'图上读数持平。'}</p>
      <p>${test}</p>`
  }
  function bars(s){
    return `<div class="cr-bars">${numbers(s).map((n,i)=>{
      const label=+s.left===i?(s.left===s.right?'两边':'起点'):+s.right===i?'改后':''
      return `<div class="cr-bar" data-cr-bar="${i}" data-cr-kind="${label}"><span>${label}</span><b>${recipes[i]}</b>
        <span aria-hidden="true" class="cr-axis"><i style="width:${n/2}%"></i></span><b>${dec(n)}%</b></div>`
    }).join('')}</div>`
  }
  function tally(s){
    const deltas=appendix.flatMap(group=>group.map(row=>row[s.right]-row[s.left]))
    const less=deltas.filter(n=>n<0).length,more=deltas.filter(n=>n>0).length
    const same=30-less-more
    if(s.left===s.right)return '<b>30 组都在和自己比。</b> 换掉一个方案，才能看出谁多漏了一页。'
    return `<strong>少漏 ${less} 组，持平 ${same} 组，多漏 ${more} 组。</strong>
      <p>同看「${recipes[s.left]}」换成「${recipes[s.right]}」。${more?'找一个带加号的格子，查查哪根柱子变高了。':same?'找一个持平的格子，看看是哪两根柱子一样高。':'按这对比较，30 组显示值的方向一致。再试试比较纯向量和向量加 BM25。'}</p>`
  }
  const cellLabel=(s,d,m)=>`${sets[d]}，${models[m]}，变化 ${delta(difference(s,m,d))} 个百分点`
  function matrix(s){
    return appendix.map((group,d)=>`<div class="cr-strip"><b>${sets[d]}</b><div>${group.map((_,m)=>
      `<button type="button" data-cr-cell="${d}-${m}" aria-label="${cellLabel(s,d,m)}" aria-pressed="false"><small>${short[m]}</small><span>${delta(difference(s,m,d))}</span></button>`).join('')}</div></div>`).join('')
  }
  function study(){
    const p=firstPair()
    return `<section id="cr-pairs">
      <h2>少漏 67%，和谁比？</h2>
      <p>你已经在用向量、BM25 和重排。现在要决定，是否再给每段写说明。把下面的起点换成你手里已有的做法。右端没动，少漏的幅度还一样吗？</p>
      <div class="cr-desk" data-cr-panel="pair">
        <div class="cr-picks">
          ${field('left','起点',recipes,p.left)}${field('right','改后',recipes,p.right)}
          ${field('set','语料',sets,p.set)}${field('model','向量模型',models,p.model)}
        </div>
        ${say('pair',pairProof(p))}
        <figure class="cr-figure">${out('bars',bars(p))}
          <figcaption>前 20 段的检索失败率，越低越好。每行从 0 到 20%。按行首的「起点」和「改后」两行比较。<span class="cr-key-normal">起点用斜纹，改后用实色。</span><span class="cr-key-contrast">起点用虚线框，改后用粗实线框。</span></figcaption></figure>
        <button type="button" data-cr="return-cell" class="ft-text" hidden>回到刚才那一格</button>
        <div class="cr-maphead"><h3>同一个改动，换批材料还管用吗？</h3><a href="#source/Anth-04/cr-edition">跳过对照表</a></div>
        ${out('tally',tally(p))}
        <p class="cr-caption">每格是改后减起点，单位为百分点。负数少漏，正数多漏。点任意格，回到上面的六根柱子。</p>
        <div class="cr-map">${matrix(p)}</div>
        <p class="cr-caption">V2 和 VL 是 Voyage-2 和 Voyage Large-2。多语、英语指 Cohere v3.0。G1 和 G4 是 Gemini 001 和 Gemini Text 004。</p>
        ${back('pair','恢复主图对照')}
        <div class="ft-actions">${fig(3,'看不重排的原图')}${fig(5,'看六根柱的原图')}${fig(6,'看附录 I 原图')}</div>
      </div>
      <p>读主图时，作者用 Gemini Text 004 的纯向量 5.7% 作起点。补说明后单用向量降到 3.7%，再合并补过说明的 BM25 降到 2.9%，最后重排是 1.9%。相对起点，分别约少漏 35%、49%、67%。原本就在做混合重排的团队，要从 3.5% 算起。两根柱相差 1.6 个百分点，拿 1.6 除以 3.5，约为 45.7%。</p>
      <p>对照 30 组时，留意两处。先比有无说明的混合重排，arXiv 一行有四格为零。另外两格是 Cohere 的两款模型，仍有下降。再比较补过说明的向量和混合检索，模糊代码查询里的 Voyage-2 从 3.9% 到 4.1%，加了词法检索反倒多漏了一点。原图未给这些差值的误差范围。持平只说明标出的数相同。</p>
      <p class="ft-note">这里的失败率是 1 − recall@20，衡量应召回的相关材料有多少没进入前 20 段。五组均值是把附录每组标出的数等权平均，先取一位小数对齐主图，再算差额。没有各组题数和逐题结果，无法知道哪些旧题被救回、哪些又漏掉，更推不出回答正确率是 98.1%。</p>
      <p class="ft-source">${here('s3-1','完整读数表')}　${here('s3-2','图表与附件')}　<a href="#learn/0/3/qh-tests">全景 · 换成自己的题量分布</a></p>
    </section>`
  }

  const firstBatch={ignore:'照旧提供',rebuild:'重建这 500 份',hold:'暂撤这 500 份'}
  const lastBatch={new:'只重建本批 300 份',all:'补齐所有落后版本',wait:'暂不处理'}
  const startEdition=()=>({early:'ignore',late:'new',overlap:'200',quoted:false})
  // Whole-document reprocessing, by group. Counts are disjoint, not probabilities.
  function revise(s){
    const common=Number(s.overlap)
    const groups=[
      ['两批都改',common,true,true],['只改过第一批',500-common,true,false],
      ['只改过第二批',300-common,false,true],['没有改动',200+common,false,false]
    ].filter(row=>row[1]>0)
    const labels={fresh:'现行',old:'仍供旧版',hold:'暂撤'}
    let first=0,second=0
    const changes=groups.map(([title,amount,a,b])=>{
      const then=!a||s.early==='rebuild'?'fresh':s.early==='hold'?'hold':'old'
      if(a&&s.early==='rebuild')first+=amount
      const refresh=(b&&s.late==='new')||((b||then!=='fresh')&&s.late==='all')
      if(refresh)second+=amount
      const now=refresh?'fresh':then==='hold'?'hold':b?'old':then
      return {title,amount,then,now}
    })
    const counts=k=>Object.fromEntries(Object.keys(labels).map(t=>[t,changes.reduce((n,r)=>n+(r[k]===t?r.amount:0),0)]))
    const at10=counts('then'),at12=counts('now'),n=first+second
    const summary=c=>`可查现行 ${c.fresh} 份，仍供旧版 ${c.old} 份，暂撤 ${c.hold} 份。`
    const stat=`10 点${summary(at10)}12 点${summary(at12)}`
    const text=`共重建 ${first} ＋ ${second} ＝ ${n} 份次，重写 ${(n*10).toLocaleString('en-US')} 段说明。${n?`按 ${n} × 8,000 ÷ 1,000,000 × 1.02 算，约 ${(n*.00816).toFixed(2)} 美元。`:'没有新增说明生成费。'}`
    const cost=`<b>${text}</b><p>${at10.old?'10 点查第一批仍可能读到错的抬头。':at10.hold?'10 点拿不到第一批，须提示缺档或另调原页。':'10 点已能查到更正后的第一批。'}${at12.old||at12.hold?'中午还要处理未同步的文件。':'中午已全部更新。'}${first&&second&&common?'两次都改的 '+common+' 份算了两遍。':''}</p>`
    // Compare only options with identical noon coverage. The overlap is a count of
    // documents, not a probability of receiving an obsolete answer.
    const extra=common*816
    const wave=`<div class="cr-wave" aria-hidden="true" style="--from:${(500-common)/10}%;--shared:${common/10}%">
        <span>9 点 · 500 份</span><span>11 点 · 300 份</span></div>
      <p>更正涉及 ${800-common} 份季报，${common?'其中 '+common+' 份先后改了两次。':'没有一份重复。'}</p>
      <p class="cr-surcharge">分两次做比等齐多花 <b>${(extra/1e5).toFixed(2)} 美元</b>（到美分）</p>`
    const atLimit=extra<=150000&&extra+816>150000
    const quote=!s.quoted?'':`<p>${common} 份 × 0.00816 美元 ＝ <b>${(extra/1e5).toFixed(5)} 美元</b>。${extra>150000?'按原数已经超出预算。把重叠量往下调。':atLimit?'恰好找到上限。再多一份，差价就是 '+((extra+816)/1e5).toFixed(5)+' 美元。':'还没到上限。试试让更多文件重复更正。'}</p>
      <div class="cr-limit" aria-hidden="true"><i style="width:${common/3}%"></i></div>
      <p class="cr-caption">横条表示重复更正的份数（0 到 300 份），竖线处是 1.50 美元的额外预算。</p>`
    const budget=`<p>中午全部更新，分两次重建要做 800 份次，等齐再做只用 ${800-common} 份次。${at12.fresh<1000?'你的排程还有 '+(1000-at12.fresh)+' 份没跟上，先补齐再比费用。':at10.fresh<1000?'你选的排程赶上了中午，没赶上 10 点。':'你选的排程两个时点都赶上了。'}</p>`
    const grid=`<div class="cr-edits">
      <div><b>季报</b><b>10 点</b><b>12 点</b></div>
      ${changes.map(row=>`<div><span>${row.title}<small>${row.amount} 份</small></span><span data-state="${row.then}">${labels[row.then]}</span><span data-state="${row.now}">${labels[row.now]}</span></div>`).join('')}
      </div>`
    return {grid,stat,cost,wave,budget,quote}
  }
  function edition(){
    const s=startEdition(),e=revise(s)
    return `<section id="cr-edition">
      <h2>一个字都没改的段落，为什么要再做一遍？</h2>
      <p>季报更正了封面上的季度，正文一字未动。假设每段的说明都抄了封面，改错季度会影响整份文件。现在有 1,000 份季报，原来都能查。上午更正两批，试试等两批到齐再一起更新，和分开做差多少钱。10 点来查的人会遇到什么？</p>
      <p class="ft-note">本页假设每份 8,000 个 Token，切 10 段，互不重叠。每次重建都重写整份的说明，同步两种索引，下一次读档前做完。每次改选都从早上重新推演。</p>
      <div class="cr-desk" data-cr-panel="edition">
        <p>中午都要更新完。为了让 10 点的读者查到新版，编辑愿意多花 1.50 美元。按未取整的总额算，两批最多可以重复更正多少份？</p>
        <label class="cr-field"><span>11 点的 300 份中，已有 <b data-cr-shared>200</b> 份在 9 点改过</span>
          <input name="cr-overlap" type="range" min="0" max="300" step="1" value="200"></label>
        ${out('wave',e.wave)}
        <div class="ft-actions">${btn('quote','按这个份数核对上限','ft-primary')}</div>
        ${say('quote')}
        <div class="cr-picks">${field('early','9 点 · 第一批',firstBatch,s.early)}
          ${field('late','11 点 · 第二批',lastBatch,s.late)}</div>
        ${out('grid',e.grid)}${say('stat',e.stat)}${out('cost',e.cost)}
        <h3>把自己的排程也算进去</h3>
        ${out('budget',e.budget)}
        ${back('edition','重过这一上午')}
      </div>
      <p>原文拿 8,000 Token 的文档、800 Token 的切片、50 Token 的指令和 100 Token 的生成说明举例。全文在提示词开头，分段处理时可以复用这段缓存。按当时的 Claude 3 Haiku 算例，每百万文档 Token 一次约 1.02 美元。首次做完这 1,000 份，按比例约 8.16 美元。上面只算后来重写说明的费用。向量、存储、线上重排、核错和停查的代价另计。</p>
      <h3>下次还要建这一套吗？</h3>
      <p>只有六段，我会直接读原页。2024 年那篇文章也建议，小于 20 万 Token 的库可以试着把全文交给模型。能否这样做，还要看可用窗口、实测漏读、更新频率和读者权限。不能把只有少数人能看的注释，补到人人都能查的段落里。</p>
      <p>2025 年，Anthropic 写到 Claude Code 先看一份项目说明，再按需找文件，少受索引落后的影响，现场探索通常更慢。要跨许多文档理关系，2026 年他们也试过先编 Wiki。并购问题中需要综合或推算的那部分得分上升，另一项多数标准只需单份文档的法律简报任务却没见明显收益。这是另外一组任务，不能拿来估算头注的回报。</p>
      <p>我会先让漏检、用错原话和读到旧版的题各自留档。Google Cloud 在 2026 年介绍过一种做法，给候选修改附出处，删条目等敏感变化交人复核。若查新文件和查预先补过说明的段落一样稳，耗时也可接受，我会先省下这笔重建费。</p>
      <p class="ft-source">${here('s2-7','原文算例')}　${ref('Anth-03/s2-4','按需查文件')}　${ref('Anth-24/s3-1','两种 Wiki 结果')}　${ref('Goog-05/s2-1','变更与审阅')}　<a href="#learn/1/7/sec-7-4">产品 · 整理值不值得</a></p>
    </section>`
  }

  const records=[
    ['Y-17','晓舟','母盘',18,147,24],
    ['L-32','微雨','再版',0,154,0],
    ['K-47','木窗','再版',20,156,0],
    ['R-83','岸边','母盘',12,110,17]
  ]
  const trials={
    '':'挑一份复测记录',lex:'按档号加强词法检索',a:'试用重排器甲',b:'试用重排器乙',draft:'只调整答复的写法'
  }
  const samples={
    lex:[[147,24],[154,0],[70,11],[110,17]],
    a:[[147,15],[154,0],[156,0],[110,23]],
    b:[[147,20],[154,0],[156,0],[110,17]],
    draft:records.map(r=>r.slice(4))
  }
  const startRecord=()=>({p0:false,p1:false,p2:false,p3:false,regained:'',choice:'',checked:false,test:'',after:'',file:'',signed:false})
  const qualified=s=>s.checked&&s.p0&&!s.p1&&s.p2&&!s.p3&&s.regained==='8'&&s.choice==='stay'
  function verdict(s){
    if(!s.checked)return ''
    const errors=[]
    if(!s.p0&&!s.p1&&!s.p2&&!s.p3)return '先勾出旧索引交到、这次却未交到的页。初选和交给模型的名额不同。'
    if(s.p1)errors.push('L-32 在旧方案也没找到，不能算作这次新丢的。')
    if(s.p3)errors.push('R-83 新排第 17，仍在交给模型的 20 页里。名次下降未必漏掉。')
    if(!s.p0)errors.push('还要看那些入了初选却被重排挤出去的页。')
    if(!s.p2)errors.push('旧排第 20，压线也算找到。再看新方案有没有交给模型。')
    if(errors.length)return errors.join(' ')
    if(s.regained!=='8')return '旧的 12 次漏检中有一部分被找回，同时又丢掉两页。拿 12 减去找回的题数，再加上这 2 题，才等于新的 6。'
    if(!s.choice)return '用馆方的两条条件判断能否换索引。'
    if(s.choice==='go')return '总数过了线。两份母盘中，有一份从原来的第 18 掉到了第 24。'
    if(s.choice==='stop')return '还在使用的旧索引能找到两份母盘。这里只判断要不要换成新的。'
    return '先用旧索引。新方案找回 8 题，另外漏掉 2 题，净少漏 6 题。母盘 Y-17 在初选内，重排后掉出前 20。K-47 连初选也没进。'
  }
  const position=x=>x?`第 ${x}`:'未入选'
  const delivered=row=>row[1]>0&&row[1]<=20
  const missedBy=rows=>6+samples.draft.filter(delivered).length-rows.filter(delivered).length
  function testCard(s){
    if(!s.test)return ''
    const data=samples[s.test],missed=missedBy(data)
    return `<p><b>重跑 100 题，漏 ${missed} 题。</b> 除下列四题外，其余题的命中情况没变。</p>
      <div class="cr-recheck">${data.map(([a,b],i)=>`<div><b>${records[i][0]} · ${records[i][2]}</b><span>合并第 ${a}</span><span>${b?'重排第 '+b:'没进初选'}</span></div>`).join('')}</div>`
  }
  function sign(s){
    if(!s.signed)return ''
    if(!s.test||!s.after||!s.file)return '选复测记录和处理意见，再选支持这份意见的原页。'
    const data=samples[s.test]
    const masters=records.map((r,i)=>r[2]==='母盘'?i:-1).filter(i=>i>=0)
    const missing=masters.find(i=>!delivered(data[i]))
    const gained=masters.find(i=>!delivered(samples.draft[i])&&delivered(data[i]))
    const go=12-missedBy(data)>=5&&missing===undefined
    const correct=(s.after==='go')===go
    const file=records[missing??gained][0],right=s.file===file
    const choice=correct?(!right?'处理意见对了。':go?'可以改签。':'保留旧索引，判断正确。')
      :go?'再核决定。第 20 名算在交付范围内。':'再核决定。漏检总数过关，还要逐份查两张母盘。'
    const evidence=right?'档号选对了。':`再核档号。${go?'对比复测前后，哪一页从前 20 以外回来了？':'逐份看重排名次，哪一份母盘还没交到？'}`
    if(!correct||!right)return choice+evidence
    const why={
      draft:'只改答复，模型仍然看不到 Y-17。它在第 24，答复阶段只读到前 20。',
      lex:'档号让 K-47 重新入选，母盘 Y-17 还在第 24。',
      a:'Y-17 回来了，另一份母盘 R-83 却从第 17 落到第 23。',
      b:'Y-17 从第 24 到第 20，正好压线。R-83 仍在第 17。100 题从漏 12 题到漏 5 题。'
    }[s.test]
    const next=go?'现在能进入答复测试了，馆员还要检查模型有没有抄对版次。':'再换一份复测，找出能同时交齐两份母盘的办法。'
    return choice+evidence+why+next
  }
  function archive(){
    return `<section id="cr-records">
      <h2>唱片馆要换索引吗？</h2>
      <p class="ft-intro">唱片馆拿同样的 100 个问题试新索引，每题都有唯一一页标准答案。旧索引漏了 12 题，给两路都补了说明后漏了 6 题。馆员问，有没有从前能找到、现在反倒丢了的那一页？</p>
      <p>两边都先按名次合并，前 150 页参加重排，每题只交前 20 页。新索引要进下一轮答复测试，必须比旧索引净少漏至少 5 题，而且馆方指定的两份母盘原页都要交到。旧索引仍能用。这是虚构的验收记录。</p>
      <div class="cr-desk" data-cr-panel="record">
        <fieldset class="cr-sheets"><legend>所有新丢的页都在这四题里，把它们勾出来</legend>
          ${records.map(([id,title,kind,old,a,b],i)=>`<label><input type="checkbox" name="cr-p${i}">
            <span><b>${id} 《${title}》</b>${kind}</span>
            <span>旧交付　${position(old)}</span><span>新合并　第 ${a}<br>${b?'新重排　第 '+b:'未参加重排'}</span></label>`).join('')}
        </fieldset>
        <div class="cr-picks">${field('regained','旧索引漏的题，新索引找回多少',{'':'选题数',4:'4 题',6:'6 题',8:'8 题',12:'12 题'},'')}
          ${field('choice','这次怎么安排',{'':'选意见',go:'换新索引试答',stay:'先用旧索引',stop:'两套都停用'},'')}</div>
        <div class="ft-actions">${btn('judge','核对找回与遗漏','ft-primary')}</div>
        ${say('verdict')}
        <div data-cr-more hidden>
          <h3>哪一份复测值得改签？</h3>
          <p>选一份复测，决定继续用旧索引，还是改签。拒签时指出哪份母盘还没交到，改签时指出哪份母盘回到了前 20。四次复测各自只动一项，题目和名额不变。</p>
          ${field('test','复测做了什么',trials,'')}${out('testCard')}
          <div class="cr-picks">${field('after','现在怎么签',{'':'选意见',stay:'仍用旧索引',go:'换新索引试答'},'')}
            ${field('file','支持你决定的原页',{'':'选档号',...Object.fromEntries(records.map(r=>[r[0],r[0]]))},'')}</div>
          <div class="ft-actions">${btn('sign','核对改签','ft-primary')}</div>
          ${say('signed')}
        </div>
        ${back('record','重新验收')}
      </div>
      <p>我会请馆员把每道题的原页编号也留下。下次换索引，既要数总共少漏多少，也要能回答「上次还找得到的那张，今天去哪儿了？」</p>
      <p class="ft-source"><a href="#learn/2/3/sec-3-4">工程 · 有没有拿到，有没有用对</a>　${here('s6','原文没有给出的数据')}</p>
    </section>`
  }

  const starts={find:initial,pair:firstPair,edition:startEdition,record:startRecord}
  const onlyQuery=s=>({head:s.head,way:s.way,take:s.take,code:s.code,rerank:s.rerank,decision:s.decision})
  function update(id,s,k,v){
    if(id==='find'){
      if(k==='pin')s.pin=onlyQuery(s)
      else if(k==='swap')Object.assign(s,s.pin,{pin:onlyQuery(s)})
      else if(k==='use'||k==='decline')s.decision=k
      else {s[k]=v;s.decision=''}
      return
    }
    if(id==='pair'&&k==='cell'){
      ;[s.set,s.model]=v.split('-')
      return
    }
    if(id==='edition'&&k==='quote'){s.quoted=true;return}
    if(id==='edition'&&k==='overlap')s.quoted=false
    if(id!=='record'){s[k]=v;return}
    if(k==='judge'){s.checked=true;return}
    if(k==='sign'){s.signed=true;return}
    if(k==='test'){s.test=v;s.after='';s.file='';s.signed=false;return}
    if(k==='file'||k==='after'){s[k]=v;s.signed=false;return}
    Object.assign(s,{[k]:v,checked:false,test:'',after:'',file:'',signed:false})
  }
  function mount(host){
    const q=selector=>host.querySelector(selector)
    const action=name=>q(`[data-cr="${name}"]`)
    const put=(key,value)=>{
      const el=q(`[data-cr-out="${key}"]`)
      if(el.innerHTML!==value)el.innerHTML=value
    }
    const focus=el=>{
      el.focus({preventScroll:true})
      el.scrollIntoView({block:'center',inline:'nearest'})
    }
    const map=[...host.querySelectorAll('[data-cr-cell]')]
    const pairResult=q('[data-cr-out="pair"]')
    pairResult.tabIndex=-1
    q('[data-cr-out="pinned"]').setAttribute('role','status')
    q('[data-cr-out="cost"]').setAttribute('role','status')
    function paint(id,s){
      if(id==='find'){
        const r=search(s)
        q('[data-cr-code]').hidden=!s.code
        put('slip',slip(r));put('proof',proof(s,r))
        put('trails',trails(s,r));put('fate',outcome(s,r));put('numbers',calculation(s,r))
        put('pinned',pinned(s,r))
        action('swap').setAttribute('aria-disabled',String(!s.pin))
        for(const k of ['use','decline'])action(k).setAttribute('aria-pressed',String(k===s.decision))
      }else if(id==='pair'){
        put('pair',pairProof(s));put('bars',bars(s));put('tally',tally(s))
        action('return-cell').hidden=s.set==='5'
        for(const cell of map){
          const [d,m]=cell.dataset.crCell.split('-').map(Number)
          const current=d===+s.set&&m===+s.model
          const gap=difference(s,m,d)
          cell.setAttribute('aria-pressed',String(current))
          cell.setAttribute('aria-label',cellLabel(s,d,m))
          cell.dataset.crSign=String(Math.sign(gap))
          cell.querySelector('span').textContent=delta(gap)
        }
      }else if(id==='edition'){
        const e=revise(s)
        q('[data-cr-shared]').textContent=s.overlap
        q('[name="cr-overlap"]').setAttribute('aria-valuetext',s.overlap+' 份')
        put('wave',e.wave);put('budget',e.budget);put('quote',e.quote)
        put('stat',e.stat);put('cost',e.cost);put('grid',e.grid)
      }else{
        put('verdict',verdict(s))
        q('[data-cr-more]').hidden=!qualified(s)
        put('testCard',testCard(s));put('signed',sign(s))
      }
    }
    for(const panel of host.querySelectorAll('[data-cr-panel]')){
      const id=panel.dataset.crPanel,inputs=[...panel.querySelectorAll('select,input')]
      let s=starts[id](),stack=[]
      function refresh(){
        for(const el of inputs){
          const x=s[el.name.slice(3)]
          if(el.type==='checkbox')el.checked=x
          else if(el.value!==x)el.value=x
        }
        action(id+'-back').setAttribute('aria-disabled',String(!stack.length))
        paint(id,s)
      }
      function dispatch(event){
        const button=event.type==='click'
        const el=event.target.closest(button?'button[data-cr],button[data-cr-cell]':'select,input')
        if(!el||!panel.contains(el)||el.closest('[hidden]')||el.getAttribute('aria-disabled')==='true')return
        const k=button?(el.dataset.cr||'cell'):el.name.slice(3)
        if(!button&&el.tagName==='SELECT'&&el.selectedIndex<0){el.value=s[k];return}
        const v=button?el.dataset.crCell:el.type==='checkbox'?el.checked:el.value
        if(k==='review'){focus(action('use'));return}
        if(k==='return-cell'){focus(q('[data-cr-cell][aria-pressed=true]'));return}
        if(k===id+'-reset'){
          s=starts[id]();stack=[]
          for(const fold of panel.querySelectorAll('details'))fold.open=false
        }else if(k===id+'-back'){
          if(!stack.length)return
          s=stack.pop()
        }else{
          if(!button&&s[k]===v)return
          const next={...s}
          update(id,next,k,v)
          if(JSON.stringify(next)!==JSON.stringify(s)){
            stack.push(s)
            s=next
          }
        }
        refresh()
        if(k==='cell'){
          pairResult.focus({preventScroll:true})
          pairResult.scrollIntoView({block:'start',inline:'nearest'})
        }else if(k==='swap'||k==='pin')focus(el)
        else if(k===id+'-reset')focus(inputs[0])
        else if(k===id+'-back')el.scrollIntoView({block:'nearest',inline:'nearest'})
      }
      panel.addEventListener('input',e=>{if(e.target.type==='range')dispatch(e)})
      panel.addEventListener('change',dispatch)
      panel.addEventListener('click',dispatch)
      refresh()
    }
  }
  window.studyFeatures['Anth-04']={
    title:'重排能找回被漏掉的那一句吗？',menu,
    render(){return opening()+study()+edition()+archive()},mount
  }
})()
