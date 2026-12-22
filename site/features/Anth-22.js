;(()=>{
  'use strict'
  const title='花器几点到，谁还记得客人改问了哪一箱？'
  const menu=[['experiment','剪一张交接单'],['fold-index','撤掉配送专员'],['fold-field','哪些经验能借用'],['fold-score','给三本谱分工']]
  const names=['花枝','花器'], box=['甲','乙'], due=16, eta=[14,18]
  const button=(key,label,css='',attributes='')=>`<button type="button" data-fd="${key}" class="${css}" ${attributes}>${label}</button>`
  const tap=(key,label)=>button(key,label,'ft-primary')
  const mark=(key,label,on,css='')=>button(key,label,css,`aria-pressed="${on}"`)
  const bar=(...buttons)=>`<div class="ft-actions fd-bar">${buttons.join('')}</div>`
  const select=(key,label,items,value)=>`<label class="fd-select"><span>${label}</span><select name="fd-${key}" data-fd-field="${key}">${items.map(([k,v])=>`<option value="${k}"${k===String(value)?' selected':''}>${v}</option>`).join('')}</select></label>`
  const note=text=>`<p class="fd-note">${text}</p>`
  const refs=(...items)=>`<p class="ft-source fd-links">${items.map(([id,name])=>`<a href="#${id}">${name}</a>`).join(' ')}</p>`
  const fold=(id,label,body)=>`<details data-fd-fold="${id}"><summary>${label}</summary>${body}</details>`
  const heading=(key,label)=>`<b class="fd-head" tabindex="-1" data-fd-head="${key}">${label}</b>`
  const result=(k,label,text)=>`<div class="fd-result"><strong tabindex="-1" data-fd-head="out" aria-describedby="fd-${k}-reason">${label}</strong><div id="fd-${k}-reason">${text}</div></div>`
  const history=(s,can,reset,name)=>bar(button('undo','退一步','ft-text',can?'':'disabled'),button('reset',reset,'ft-reset'))+
    (s.log.length?fold('book',name+' · '+s.log.length+' 次','<ol reversed class="fd-log">'+s.log.slice().reverse().map(x=>'<li>'+x+'</li>').join('')+'</ol>'):'')
  const times=h=>'周五 '+h+':00'
  const item=i=>box[i]+'箱'+names[i]
  const when=i=>item(i)+'预计'+times(eta[i])+' 到'
  const diff=i=>eta[i]>due?'比截止晚 '+(eta[i]-due)+' 小时':'比截止早 '+(due-eta[i])+' 小时'

  // One order, two packages. Each cutout retains its place in the original exchange.
  const lines=['云 17，先帮我问甲箱花枝。','周五 16:00 布展截止，来得及吗？','花枝借到了。改问乙箱花器，时间不变。']
  const clocks=['10:01','10:02','10:04']
  const methods={hand:'让配送直接回话',bare:'只要一个到场时间',tag:'连箱号一起回传',read:'主助手重查原始预报'}
  const freshSlip=()=>({keep:[true,true,false],last:null,log:[]})
  function crates(checked){
    return `<figure class="fd-parcels"><div class="fd-pair">
      ${names.map((name,i)=>`<div class="fd-package${checked===i?' fd-checked':''}">
        <svg viewBox="0 0 154 101" aria-hidden="true" class="fd-box">
          <g class="fd-wood"><path d="M18 45 80 33 138 48 72 62ZM18 45v38l54 15 66-15V48M72 62v36M23 57l44 12m10 0 56-13M23 75l44 12m10 0 56-13"/>
            <path d="M29 51v32m33-23v33m22-34v33m45-40v30M22 50l47 13m7 0 58-13"/></g>
          ${i===0?`<g class="fd-object"><path d="M72 57 40 12m36 43L75 8m5 45 28-36M54 31Q27 38 24 22q17-2 30 9ZM65 44Q43 50 40 41q20-3 25 3ZM82 24Q88 6 98 6q1 12-16 18ZM88 44q14-22 38-14-10 12-38 14Z"/>
            ${[[42,13],[75,10],[110,16]].map(([x,y])=>`<g transform="translate(${x} ${y})"><path d="M0-3C-9-14-12 2-4 2Q-12 12 0 7Q9 12 6 3Q15-7 3-4Q4-12 0-3Z"/><circle r="1.8"/></g>`).join('')}</g>`:
          `<g class="fd-object"><path class="fd-body" d="M61 8h34l-2 6-6 1q-2 15 9 21 13 8 8 19l-32 7-21-6q-4-14 8-20 13-9 10-21l-6-1Z"/>
          <path d="M64 14h29M69 19h18M52 43q24 8 49 0M51 48q26 7 53-1M62 38q5-5 6-10M58 41l3-2"/></g>`}
          <path class="fd-wood" d="M9 86H2m104 9h40M146 55h5"/>
        </svg>
        <span><b>${box[i]}箱</b> · ${name}</span>
        ${checked===null?'':'<small>'+(checked===i?'查了这一箱':'未查')+'</small>'}
      </div>`).join('')}
      </div><figcaption>云 17 · 两箱都已发出。订单页不显示到场时间。${checked===null?'':'查件标记只给你复盘用。'}</figcaption></figure>`
  }
  function relay(keep,route){
    const own=route==='read',full=route==='hand'
    const i=own||keep[2]?1:keep[0]?0:null
    const deadline=keep[1]
    const sent=own?'重读三句原话':keep.map((yes,n)=>yes?clocks[n]:'').filter(Boolean).join('、')||'只送了单号'
    const got=i===null?'还缺要查的箱号':route==='bare'?'预计'+times(eta[i])+' 到':when(i)
    const matched=i===1
    let verdict,explain
    if(i===null){
      verdict='配送要先问清是哪一箱。'
      explain='接手人只知道单号'+(keep[1]?'和截止时间':'')+'。这单分两箱，配送还没查任何一箱。'
    }else if(full){
      verdict=when(i)+'。'+(deadline?diff(i)+'。':'')
      explain=(matched?'接手人收到了改问花器的那句话。':'这条预报对花枝有用。改问花器的原话没交出去，配送还在答上一问。')+
        (deadline?'接手人知道布展截止时间。':'交接里没写截止时刻，接手人无法判断能否赶上。')
      if(matched&&deadline)explain+='这次照原话答全了，代价是另一位助手接管对话、重读材料。'
    }else if(route==='bare'){
      verdict='主助手暂按花器答复，预计'+times(eta[i])+' 到，'+diff(i)+'。'
      explain=(matched?'碰巧答对了。':'答错了。配送刚才查的是花枝。')+'回来的时间没有箱号。主助手记得客人改过口，却没法从这行字核实配送查的是哪一箱。'
    }else if(!matched){
      verdict='主助手停下来，花器到场时间待查。'
      explain='接回的箱号是甲。对照原话才发现，配送没有收到最后一句。这一次避免了误答，仍缺花器的预报。'
    }else{
      verdict=when(i)+'，'+diff(i)+'。'
      explain=own?'主助手保留了原话，直接按乙箱查到了带箱号的预报。先前的动作仍在记录里。':
        '主助手从原话里找到截止时间，拿回的乙箱预报也能核对。即使配送没读截止时间，这里也能算出差额。'
    }
    const audit=i===null?'本次没有查件':(own?'主助手':'配送')+'查了'+item(i)
    const outgoing=own?'主助手查看':full?'配送对客人说':'配送交回'
    return {route,i,sent,got,audit,outgoing,verdict,explain}
  }
  function slipView(s,can){
    const a=s.last
    return `${crates(a?a.i:null)}
      ${heading('prompt','摘给配送专员的话')}
      <p>单号随件。点一行就能抽掉或放回那句话。配送只按摘录中最后提到的目标查一箱。</p>
      <div class="fd-cut">${lines.map((line,i)=>mark('clip-'+i,
        '<time>'+clocks[i]+'</time><span>'+line+'</span><small>'+(s.keep[i]?'带去':'略去')+'</small>',s.keep[i],'fd-sentence')).join('')}</div>
      ${note('让配送回话，客人就转给它。若只请它查件，主助手仍保留原话，自己作答。')}
      ${bar(button('hand',methods.hand),button('bare',methods.bare),button('tag',methods.tag))}
      ${a?result('slip',a.verdict,`<p>${a.explain}</p>`)+
        `<div class="fd-proof"><span>查件记录　${a.audit}</span><span>${a.outgoing}　${a.got}</span></div>`+
        (a.route==='read'?'':bar(tap('read',methods.read)))+bar(button('back','回去改摘录','ft-text')):''}
      ${history(s,can,'重新交接','看当时交了哪些话')}`
  }
  function slipAction(s,key){
    if(key.startsWith('clip-')){
      const n=Number(key.slice(5))
      s.keep[n]=!s.keep[n];s.last=null
      return key
    }
    const a=relay(s.keep,key)
    s.last=a
    s.log.push(`<b>${methods[key]}</b> · ${a.sent}<br>${a.audit}。${a.outgoing}「${a.got}」。<br>${a.verdict}`)
    return 'out'
  }
  function opening(){
    return `<section id="experiment">
      <h2>${title}</h2>
      <p class="ft-intro">周五要布置花展。花店的主助手读到了客人三句话，转给配送专员时，旧模板只摘了头两句。你想照旧试一次，还是改一改？</p>
      ${slot('slip')}
      ${note('这批订单、目录和乐谱都是本页假设。只推演怎样答复，预报也不等于已经签收。')}
      <h3>一句话丢在了哪一程？</h3>
      <p>试着只带最后一句，先转给配送答，再试只请配送查件。客人问过什么、查件人查了什么、答复里能证明什么，分属三个地方。减少一道转述有用，前提是留下来的人能取得所需的事实。</p>
      <p>Anthropic 把拥有独立指令、工具和上下文的助手称为子 Agent。把它包成一个可调用的工具，主 Agent 就能接着跟客人谈，还可以要求统一返回格式。背后仍有另一轮模型工作，有人要维护它的指令和测试，发出与收回的摘要也都可能失真。遇到真要由专员和本人逐项商议的事，再考虑转交整场对话。</p>
      ${refs(['source/Anth-22/s2-4','原文 122–132 行 · 谁继续对话'],['learn/1/3/sec-3-4','产品 · 入口与责任'],['learn/2/4/sec-4-1','工程 · 同一件售后'])}
    </section>`
  }

  // Actual entries are counted, not a fitted model of tokens, speed or failure rates.
  const other=['展架','布景','摊位','海报','餐饮','停车','灯光'].flatMap(subject=>
    ['报价','清单','预约','借用','联系人'].map(verb=>[subject+verb,'只读'+subject+'的'+verb+'记录。']))
  const levels={
    size:['工具目录',[['4','4 项 · 常用'],['5','5 项 · 加一项订单查询'],['40','40 项 · 加展务查询']]],
    name:['订单查询怎么写',[['old','沿用老名称'],['new','按用途写清楚']]],
    order:['两个名称的先后',[['wish','到货要求排前面'],['eta','到货预报排前面']]],
    mode:['完整说明何时读',[['all','开场全部载入'],['find','只载入命中的项']]],
    gate:['答复前的要求',[['loose','允许拿订单要求作答'],['strict','核对箱号与配送来源']]],
    access:['本轮的使用人',[['yes','可读配送预报'],['no','只可读订单']]]
  }
  const freshLab=()=>({size:'40',name:'old',order:'wish',mode:'all',gate:'loose',access:'yes',stage:0,vote:'',log:[]})
  function entries(s){
    const rows=[['到货预报','按箱号读承运方最新预计到场时刻。','eta'],['寄件进度','看花店是否已经交寄。'],['订货明细','按单号列出每一件货物。'],['包装规格','按商品查外箱尺寸。']]
    if(s.size!=='4')rows.splice(s.name==='old'&&s.order==='eta'?1:0,0,[s.name==='old'?'到货要求':'客人约定','从订单取客人希望送达的时刻。','wish'])
    return s.size==='40'?rows.concat(other):rows
  }
  const chars=a=>a.reduce((sum,[name,body])=>sum+Array.from(name+body).length,0)
  function testQuery(s,tr){
    const word=['预报','到货'][tr]
    const all=entries(s),hits=all.filter(([name])=>name.includes(word))
    const [label,,kind]=hits[0]
    const blocked=kind==='eta'&&s.access==='no',wrong=kind==='wish'
    const stop=wrong&&s.gate==='strict'
    const reply=blocked?'配送拒绝读取，预报未知。':wrong?'订单只写了客人要求周五 16:00 前到场。':'配送返回乙箱预计周五 18:00 到场。'
    const status=blocked?'无权读取':stop?'拦下错答':wrong?'误答准时':'答对乙箱'
    const why=blocked?'选中了配送预报。工具按使用人拒绝，只能说明缺什么，不能当成查到了。':
      stop?'只有客人的要求，缺承运方给乙箱的预报。核对挡住了误答，这一单还没答完。':
      wrong?'拿 16:00 当作预报，答了能赶上。这里从未向配送查过时间。':
      '乙箱的预报晚于布展截止两小时。可以答预计赶不上。'
    const loaded=s.mode==='all'?all:hits
    return {word,hits:hits.map(t=>t[0]),label,kind,reply,status,why,count:loaded.length,n:chars(loaded),ok:!blocked&&!wrong,
      old:s.access==='yes'?'专员查乙箱，预计 18:00 到。':'专员请求配送预报，读取被拒，预报未知。'}
  }
  const labName=s=>s.size+' 项 · '+(s.size==='4'?'无额外订单项':s.name==='old'?(s.order==='wish'?'到货要求在前':'到货预报在前'):'客人约定')+
    ' · '+(s.mode==='all'?'全读':'按需')+' · '+(s.gate==='strict'?'核出处':'容许约定')+' · '+(s.access==='yes'?'能读预报':'只读订单')
  const catalogList=table=>'<dl class="fd-dictionary">'+table.map(([name,desc])=>`<div><dt>${name}</dt><dd>${desc}</dd></div>`).join('')+'</dl>'
  function routeLine(r,i,s){
    return `<div class="fd-path" data-fd-turn="${i+1}">
      <p class="fd-strip"><b>第 ${i+1} 趟</b><span>旧版　${r.old}</span></p>
      <ol>
        <li>新版用「${r.word}」找工具。<b>${r.hits.join('、')}</b>${r.hits.length>1?'都命中，取排在前面的一个。':'命中。'}</li>
        <li>调用「${r.label}」。${r.reply}</li>
        <li><b>${r.status}</b>　${r.why}</li>
      </ol>
      <p class="fd-meter"><span aria-hidden="true"><i style="width:${100*r.n/chars(entries(s))}%"></i></span>
        <b>新版读了 ${r.count} 项 · ${r.n} 字</b></p>
      ${note('本趟目录共 '+chars(entries(s))+' 字。'+(s.mode==='find'?'另做一次检索。':'开场全读，无额外检索。'))}
    </div>`
  }
  function review(s,runs){
    const [a,b]=runs
    let title,text
    if(!b){
      title='只看第一趟，'+a.status+'。'
      text='旧版'+a.old+'新版'+a.reply+' 第二趟让谁回话？另一个版本也会跑，留作对照。'
    }else{
      if(a.ok&&b.ok){
        title='这两趟都拿到了乙箱的预报。'
        text=(b.hits.length>1?'新版这次拿对了，两个名称却仍会同时命中。把它们的顺序换过来再看。':'这张单支持继续试。要决定以后都怎么做，还得看别的订单、改口和无权读取的情形。')
      }else if(b.kind==='wish'){
        title='新版'+b.status+'。'+(a.ok?'原来答得出的单子，换个找法就丢了。':'换了个找法，又出现另一种缺口。')
        text=(a.ok?'旧版两趟都查对了。第二趟新版没走到配送。':'第一趟两版都读不到预报。第二趟新版甚至没问配送。')+
          (s.gate==='strict'?'挡住误答以后，还得找到正确的工具并有权读取。':'先追“到货”命中了哪两个名字，再考虑怎样防止拿要求冒充预报。')
      }else{
        title='两版都没能取得配送预报。'
        text='两趟都找对了工具，使用人只能读订单。保留专员也不会多出读取权限。要请能核实的人接手，或如实说明缺口。'
      }
    }
    let shown=''
    if(b){
      let chosen=s.access==='yes'?'说乙箱预计 18:00 到，赶不上。':'说明没权限读预报，不能确认。'
      if(s.vote==='switch'&&b.kind==='wish')chosen=s.gate==='strict'?'停下，待补配送预报。':'说能准时到，实际拿的是订单要求。'
      shown='<p class="fd-chosen"><b>你选的'+(s.vote==='switch'?'新版':'旧版')+'给客人的答复</b>　'+chosen+'</p>'
    }
    return result('lab',title,shown+'<p>'+text+'</p>')+
      (!b?bar(button('switch','让新版接待，再跑一次'),button('stay','让旧版接待，再跑一次')):'')+
      runs.map((r,i)=>routeLine(r,i,s)).join('')+
      (b?note('每趟另开空白窗口。两趟载入的定义共 '+(a.n+b.n)+' 字。保留专员的旧版也要读说明，此处只数新版，不能拿这笔账宣布改版省钱。')+bar(button('back','回到目录，改一处','ft-text')):'')
  }
  function labView(s,can){
    const table=entries(s)
    const fields=Object.entries(levels).filter(([k])=>k==='order'?s.name==='old'&&s.size!=='4':k!=='name'||s.size!=='4')
    return `${heading('prompt','同一张云 17 · 两个版本')}
      <p>旧版把乙箱号交给配送专员，主助手收回带箱号的预报。新版让主助手从目录挑一个工具。两版都保留了三句原话，使用人的权限相同。</p>
      <div class="fd-fields">${fields.map(([k,[name,list]])=>select(k,name,list,s[k])).join('')}</div>
      ${note('同一张单每次试两趟，模拟主助手可能用不同的词寻找工具。每趟选一个词，在工具名里找它。命中多项就用第一项。这条故意简单的挑选规则对全读和按需都生效。按需时，目录保存在检索端，主助手只读命中项的完整说明。')}
      ${fold('list','摊开本轮目录 · '+table.length+' 项，共 '+chars(table)+' 字',
        note('只数下表工具名与说明，含标点。实际还要算检索入口、调用、返回值和维护。字数不能换算成 Token、秒数或费用。')+catalogList(table))}
      ${s.stage===1?'':bar(tap('trial',s.stage?'再从第一趟开始':'先跑一趟'))}
      ${s.stage?review(s,Array.from({length:s.stage},(_,i)=>testQuery(s,i))):s.log.length?note('新设置还没跑。之前的结果留在下方。'):''}
      ${history(s,can,'重置目录','对照试跑过的版本')}`
  }
  function labAction(s,key,value){
    if(Object.hasOwn(levels,key)){
      s[key]=value;s.stage=0;s.vote=''
      return key
    }
    s.stage=key==='trial'?1:2
    s.vote=s.stage===2?key:''
    const r=testQuery(s,s.stage-1)
    s.log.push(`<b>第 ${s.stage} 趟 · ${labName(s)}</b><br>${s.vote?s.vote==='switch'?'选择新版回话。':'选择旧版回话。':''}旧版${r.old}新版用「${r.word}」找到${r.hits.join('、')}，调用「${r.label}」，读 ${r.n} 字。结果为${r.status}。`)
    return 'out'
  }
  function lab(){
    return `<section id="fold-index">
      <h2>撤掉配送专员，让主助手自己找</h2>
      <p>两位专家合并后，原文中的客服只看订单就答了客人。接下来只改花店的查件方式。少了专员，主助手还有没有查到同样的事实？</p>
      ${slot('lab')}
      <h3>把三种改动拆开试</h3>
      <p>只改什么时候加载，再试只改工具名，最后试试把一条订单要求放到最前面。每次都记下答复、调用和读过的说明。读得少，可能只是少读了几十行从没打算用的功能。挑错工具，也可能只因为有两个很像的名字。</p>
      <p>原文第 148 行提到，系统提示里常驻的工具定义超过约 30–50 个时，助手往往更容易选错。这是经验范围。2025 年的 Anth-06 还建议在定义超过一万 Token、已有十来个工具或经常选错时考虑搜索。它也提醒检索要多走一步。一个讨论什么时候易错，一个讨论何时值得试用搜索。工具很少、又几乎每次都用，直接提供也合适。</p>
      <p>在自己的系统里，拿同样的请求和相同权限，再试一次只打乱目录次序。分别记找到了几种候选，实际用了哪一项，最后有没有答对那一箱。若两种目录都挑得准，再比较等待和实际输入量。这里没有测任何模型的选错率。</p>
      ${refs(['source/Anth-22/s2-5','原文 144–165 行 · 工具与团队'],['source/Anth-06/s2-2','工具搜索的额外一步'],['source/Anth-08/s2','Skill 先露出什么'])}
    </section>`
  }

  function fieldNotes(){
    return `<section id="fold-field">
      <h2>原文中，客服究竟漏了哪一步？</h2>
      <p>2026 年 10 月 22 日，Anthropic 写到一次客服样例测试。合并一名子 Agent 后，回复更快，原本能走完的流程却出了错。主助手查过订单，没向配送专员问送达日期就自行答复。这个错误在两次测试里只出现过一次。</p>
      <p>文章没说哪次在前、没报快了几秒，也没说为什么跳过。上面的两种找法和两箱花材只是为了找出一个可能的原因。两次已经足以否定“这条路每次都走对”，要估计今后多常出错，还得换新单、多跑几轮。</p>
      ${refs(['source/Anth-22/s3-1','案例表 · 原文 138–140 行'],['source/Anth-22/s6','没有报告的几件事'])}
      <h3>有三笔数，不能记到花店这张单上</h3>
      <dl class="fd-evidence">
        <div><dt>速度约 2 倍</dt><dd>第 66 行。一位客户对比自家的多 Agent 程序与单循环，后者运行更快。文中另一处提到有家公司用了十二位专家，等得久，答话也难统一。没有说明是同一家公司。</dd></div>
        <div><dt>删去超过 80%</dt><dd>第 75 行。Claude Code 给较新模型缩短了系统提示。按需提供工具和 Skill 是改动的一部分。没说每项任务总共少读这么多。</dd></div>
        <div><dt>每单多约 55%</dt><dd>同年 12 月的 Anth-21 图 6。模拟客服里，两边都能叫专家，强制把查证交出去的那边花得更多。主助手有时又查了同一笔。这个数只能比较这两种问法。</dd></div>
      </dl>
      ${refs(['source/Anth-22/s3-3','引用的原始文章'],['source/Anth-21/s3-1','图 6 · 强制和可选'])}
      <h3>把四个部门的活放回来，怎样避免照抄四本手册？</h3>
      <p>每个团队各造一个助手，可能重复造出一批同名工具。各测各的，订单组和配送组都可以交出高分，顾客等到的却是两句互相打架的话。直接把各组的提示拼在一起也会出问题。比如一边说“查到约定就回复”，另一边要求“见到承运方预报才答”。</p>
      <p>仍让花店客服组写 <b>Skill</b>，说明遇到改口怎样重新确定目标。配送团队维护<b>工具</b>，按箱号取实时预报，缺箱号就说明还要补什么，没权限就拒绝。场馆的临时卸货规定放在<b>知识库</b>里，用时再查。主助手先看简短说明，自己做计划、执行计划，发现新线索就改计划。整段对话留在这个循环里。单号已知时，两项互不依赖的查询可以同时发出。执行程序继续管预算、写入和必要的批准。</p>
      <p>原文第 42 行说，有些团队的提案用一份清楚的系统提示、四五个薄数据工具和明确的输出约束，就能覆盖大半需求。那是当时的设计反馈。作者还特别提到，从 Opus 4.5 起，模型在一个循环里能做的事情常比团队预期的多。换了模型，这笔取舍就值得重算。</p>
      <p>各组仍要用小样例检查自己负责的部分。再由一个小团队把关共同指令、新工具和整单质量。原文说十个好样例就能起步。选常在一起用的专家先试，测试集则要覆盖实际跑在一起的每种组合和不能违背的规则。难复现的改口，记下当时的时刻。看原先路由给谁，再看合并后选了哪个 Skill、查了什么。一次只改一处，按题复跑，特别翻出那些从答对变成答错的单子。</p>
      ${fold('kit','对照原文里的迁移工具包',`<p>作者建议先在模拟系统上试。工具包能协助建立任务集、找过时提示、调整描述、逐项分析成本。调过描述后，用没参与调整的新单再比。若只有一条重要的链路退步了，先保留那一支，回去找丢失的证据。</p>
        ${refs(['source/Anth-22/s5','工具包与四项工作'],['source/Anth-22/s2-3','同一窗口如何取材'])}`)}
      <h3>还会留下哪一位专员？</h3>
      <p>2025 年 6 月，Anthropic 写过如何分头查不同公司的董事名单。一家公司查到的原件，通常用不着塞进另一家公司的调查。那篇文章已提醒，很多步骤依赖同一份上下文时，来回协调会很吃力。2026 年 10 月的文章又把这套研究系统列作适合独立执行的例子。</p>
      <p>若一个窗口装进长材料后漏项显著增加，可以保留独立窗口。几路工作需要同时进行、各自查完就能放掉大批原件，或同一套工具和指令总让助手选错，也值得试试分开。先试清楚压缩成几行以后，下一位还做不做得成判断。若只需独立验证一个结果，也可以交给看不到草稿的核验者。</p>
      <p>MiniMax 报告里的 Bunny 把不同任务交给各自的会话，自己审交付、定结项。第 22 页也点出只有一件活时协调会多花 Token 和轮次。到底留下哪一层，要把少传了几次话和多读了多少材料分开记。</p>
      ${refs(['source/Anth-02/s2-1','广度研究的条件'],['source/Anth-22/s2-1','保留分工的理由'],['source/MiniMax/s2-4','协调器管到哪一步'],['learn/0/1/sec-1-4','全景 · 先合并哪一对'])}
    </section>`
  }

  // A bar has its own downbeat. Rests occupy one beat. The two short reports
  // carry disjoint observations about the very same four bars.
  const instruments=['笛','筝','鼓']
  const music=[
    ['x--x','-xx','--x-','-x-x'],
    ['x-xx','-x--','-xxx','-x-'],
    ['xx-','x--x','--xx','x---']
  ]
  const modes={none:'先空着',raw:'自己读原谱',count:'请人只数拍',start:'请人只查起音'}
  const prices={none:0,raw:4,count:1,start:1}
  const prompts=[
    ['彩排前','请圈出三部中有谱子不足四拍的小节。哪一部缺拍都算。'],
    ['指挥改了问题','鼓仍查少拍。笛和筝改查每小节第一次响在不在同一拍。鼓少拍或笛筝起音不同，都要圈。各小节独立起算。'],
    ['换大谱架','仍按上一轮查鼓少拍和笛筝起音不同。主谱架现在有十二行，尽量减少独立校谱的次数。']
  ]
  const freshScore=()=>({phase:0,reuse:false,plan:['raw','raw','raw'],loaded:false,picks:[],answer:null,log:[]})
  const capacity=s=>s.phase===2?12:6
  const numList=a=>a.length?a.map(x=>x+1).join('、'):'无'
  const beats=(mode,n)=>music[n].map(section=>mode==='count'?section.length:section.indexOf('x')+1)
  const needs=(s,i)=>s.phase>0&&i<2?'start':'count'
  const codeOf=s=>s.plan.map((p,i)=>instruments[i]+' · '+modes[p]).join('，')
  function sizeOf(s){
    const width=s.plan.reduce((n,v)=>n+prices[v],0)
    const count=s.plan.filter(p=>p==='count'||p==='start').length
    const min=Math.ceil((12-capacity(s))/3)
    return {width,count,min,ok:width<=capacity(s)}
  }
  function staff(line){
    const alt=line.replaceAll('x','响').replaceAll('-','休')
    return `<svg viewBox="0 0 128 28" class="fd-notes" role="img" aria-label="${alt}">
      <path class="fd-rule" d="M1 5H127M1 14H127M1 23H127M1 5V23M127 5V23"/>
      ${[...line].map((v,i)=>v==='x'?
        `<g transform="translate(${16+32*i} 0)"><ellipse cx="-2" cy="17" rx="5" ry="3.5" transform="rotate(-20 -2 17)"/><path d="M2 16V3"/></g>`:
        `<rect x="${10+32*i}" y="12" width="12" height="4"/>`).join('')}
      </svg>`
  }
  function received(s,i){
    const mode=s.plan[i]
    if(mode==='none')return '<p>'+instruments[i]+'　没有取谱。</p>'
    if(mode!=='raw')return `<p class="fd-fragment"><b>${instruments[i]} · ${mode==='count'?'各节拍数':'每节第几拍起音'}</b>　${beats(mode,i).join(' ／ ')}<small>一行回报</small></p>`
    return `<div class="fd-sheet"><b>${instruments[i]} · 原谱</b>
      ${music[i].map((line,n)=>`<div><small>第 ${n+1} 节</small>${staff(line)}<span>${line.split('').map(v=>v==='x'?'响':'休').join(' ')}</span></div>`).join('')}</div>`
  }
  function verifyScore(s){
    const {count,min}=sizeOf(s)
    const needed=s.plan.map((v,i)=>v==='raw'||v===needs(s,i)?'':instruments[i]+(v==='none'?'没有材料':needs(s,i)==='start'?'只报了拍数，没说哪拍先响':'只报了起音，没说这节共几拍')).filter(Boolean)
    if(needed.length)return {title:'这些材料还不能校完。',text:needed.join('。')+'。就算猜中小节，也不能据此交谱。先调换不适用的材料。'}
    if(!s.picks.length)return {title:'还没有留下判断。',text:'请圈小节。若四节都符合要求，可以留一条无误记录。'}
    const issues=music[0].map((_,n)=>{
      const defect=instruments.map((v,i)=>needs(s,i)==='count'&&beats('count',i)[n]<4?v+'只有 '+beats('count',i)[n]+' 拍':'').filter(Boolean)
      if(s.phase>0){
        const a=beats('start',0)[n],b=beats('start',1)[n]
        if(a!==b)defect.push('笛第 '+a+' 拍才响，筝第 '+b+' 拍就响了')
      }
      return defect.join('，')
    })
    const choice=issues.findIndex((reason,n)=>!!reason!==s.picks.includes(n))
    const extra=count>min
    if(choice!==-1){
      const why=issues[choice]?'漏了第 '+(choice+1)+' 节。'+issues[choice]+'。':
        '第 '+(choice+1)+' 节多圈了。'+(s.phase?'鼓有四拍，笛和筝都在第 '+beats('start',0)[choice]+' 拍起音。':'三部都写足了四拍。')
      return {title:'先核一小节。',text:why+(extra?'另看能否少请一位校对。':'分工可以保留，再核圈出的节号。')}
    }
    if(extra)return {title:'圈对了，还可以少转手。',text:'有 '+count+' 部请了别人校。把一条回报换成四行原谱，主谱架会多占三行。试着收回一些工作。'}
    return {ok:true,title:s.phase===2?'这一次，三部可以同读。':'这次分工能答指挥的话。',
      text:issues.map((reason,n)=>reason?'第 '+(n+1)+' 节，'+reason+'。':'').join('')+(s.phase===2?
        '十二行正好放下三本谱，比上一轮最少的分工少两次转述。若要求独立盲校，还要另外安排。':'三本原谱有十二行。改交一条回报，主架让出三行。要放进六行，至少得让两部各交一条。')}
  }
  function shelf(s){
    const cap=capacity(s),{width,ok}=sizeOf(s)
    const parts=s.plan.flatMap((mode,i)=>Array.from({length:prices[mode]},(_,n)=>[i,mode,n]))
    return `<figure class="fd-rack">
      <div class="fd-rowmarks" aria-hidden="true">
        ${Array.from({length:Math.max(width,cap)},(_,n)=>{
          const p=parts[n]
          return `<span class="${!p?'fd-empty':p[1]==='raw'?'fd-raw':'fd-summary'}${n>=cap?' fd-excess':''}">${p?instruments[p[0]]+(p[1]==='raw'?(p[2]+1):p[1]==='start'?'音':'拍'):'—'}</span>`
        }).join('')}
      </div>
      <figcaption>${s.loaded?'已取到':'预计占'} <b>${width} 行</b>，主谱架能放 ${cap} 行。${ok?'还余 '+(cap-width)+' 行。':'多了 '+(width-cap)+' 行。斜线标出放不下的行。'}</figcaption>
    </figure>`
  }
  function scoreView(s,can){
    const {width,count,ok}=sizeOf(s)
    const [name,task]=prompts[s.phase]
    const a=s.answer
    const prompt=`${heading('prompt',name+' · 主谱架 '+capacity(s)+' 行')}<p class="fd-ask">${task}</p>${s.reuse?note("仍用上次取到的谱和报告。要换材料，改好分工再取。"):""}`
    return `${prompt}
      <div class="fd-scores">${s.plan.map((v,i)=>select('part'+i,instruments[i]+'部',Object.entries(modes),v)).join('')}</div>
      ${shelf(s)}
      ${s.loaded?`
        ${heading('received','指挥现在能读到的材料')}
        ${note(count?'主谱架占 '+width+' 行，'+count+' 位独立校对各另读四行。所有人合计读 '+(width+4*count)+' 行，包含交回的报告。':'全部自己读，合计读 '+width+' 行。没有请人转述。')}
        <div class="fd-staves">${s.plan.map((_,i)=>received(s,i)).join('')}</div>
        ${note((count?'报告从左至右列第 1 至 4 节。':'')+(s.plan.includes('raw')?'原谱中，每个音符和短横都占一拍。':''))}
        <p><b>${task}</b></p>
        ${bar(...[0,1,2,3].map(n=>mark('bar-'+n,'第 '+(n+1)+' 节',s.picks.includes(n))),mark('bar-4','四节无误',s.picks.includes(4)))}
        ${bar(tap('judge','交给指挥核对'),button('back','重新分工','ft-text'))}
      `:bar(tap('fetch','按这份分工取谱'))}
      ${a?result('score',a.title,`<p>${a.text}</p>`):''}
      ${a?.ok&&s.phase<2?bar(tap('next',s.phase?'换十二行谱架':'听指挥的新要求')):''}
      ${a&&(!a.ok||s.phase===2)?bar(button('back2',ok&&s.loaded?'回去改分工或节号':'回去改分工','ft-text')):''}
      ${history(s,can,'从彩排开始','看前几次的分工')}`
  }
  function scoreAction(s,key,value){
    if(key==='next'){
      s.phase++;s.reuse=true
      s.answer=null;s.picks=[]
      return 'prompt'
    }
    if(key.startsWith('part')){
      s.plan[Number(key[4])]=value
      s.answer=null;s.picks=[];s.loaded=false;s.reuse=false
      return key
    }
    if(key==='fetch'){
      const {ok,width}=sizeOf(s)
      const error=width===0?'三部都没安排，尚未取谱。':'主谱架放不下，尚未取谱。'
      s.loaded=ok&&width>0
      if(!s.loaded){
        s.answer={title:error,text:width?'这次要放 '+width+' 行，最多容纳 '+capacity(s)+' 行。取谱前先换一份材料。没有人开始读谱。':'先安排谁读哪一部。'}
        s.log.push(`${prompts[s.phase][0]} · ${codeOf(s)}。<br>${error}`)
        return 'out'
      }
      s.answer=null
      return 'received'
    }
    if(key.startsWith('bar-')){
      const i=Number(key.slice(4)),on=s.picks.includes(i)
      s.picks=on?s.picks.filter(n=>n!==i):i===4?[4]:[...s.picks.filter(n=>n!==4),i].sort()
      s.answer=null
      return key
    }
    s.answer=verifyScore(s)
    if(s.picks.length){
      const marked=s.picks.includes(4)?'四节无误':'圈了第 '+numList(s.picks)+' 节'
      s.log.push(`<b>${prompts[s.phase][0]}</b> · ${codeOf(s)}。<br>${marked}。${s.answer.title}${s.answer.text}`)
    }
    return 'out'
  }
  function score(){
    return `<section id="fold-score">
      <h2>指挥要你圈出哪几小节？</h2>
      <p class="ft-intro">换到乐团。三部谱，每部四小节。你替指挥安排校谱，亲手圈出要重排的小节。先要有三部的依据，在此条件下，尽量少请人转述。</p>
      <p>自己拿一部原谱，四小节占四行。也可以让一位校对在独立窗口读完一部，交回一行，写四节各有几拍，或各在第几拍第一次响。每人只接一部。核对时三份材料必须同时放在主谱架上。</p>
      ${slot('score')}
      ${note('行数是这次演练的限制。校对按要求如实回报，未计算调谱、复听和沟通时间。换分工就重新取谱。每次合计只算那一次取到的材料。')}
      <h3>带回自己的任务</h3>
      <p>找一段经常来回转交的会话，把接手人最后问回来的那句话标出来。那句话如果一直留在主对话里，还需要转走整段工作吗？反过来，先给独立核验者看原件，只交一行结论和出处。再换一个追问，看看哪一行第一次不够用。</p>
      ${refs(['source/Anth-22/experiment','回到花店'],['source/Anth-22/s9-2','哪些条件还要重测'],['learn/1/11/sec-11-2','怎样试撤一个步骤'])}
    </section>`
  }

  const units={
    slip:[freshSlip,slipView,slipAction],
    lab:[freshLab,labView,labAction],
    score:[freshScore,scoreView,scoreAction]
  }
  function slot(key){
    const [initial,view]=units[key]
    return `<div class="fd-unit" data-fd-zone="${key}">${view(initial(),false)}</div>`
  }
  function render(){
    return opening()+lab()+fieldNotes()+score()+'<div role="status" aria-atomic="true" class="fd-announce"></div>'
  }
  function mount(host){
    const doc=host.ownerDocument,voice=host.querySelector('.fd-announce')
    for(const [key,[initial,view,action]] of Object.entries(units)){
      const el=host.querySelector('[data-fd-zone="'+key+'"]')
      const back=[]
      let state=initial()
      function update(target,field){
        const op=field?target.dataset.fdField:target.dataset.fd
        let move,say=''
        if(op==='reset'){
          state=initial();back.length=0;move='prompt';say='本节已重置。'
        }else if(op==='undo'){
          if(!back.length)return
          const prev=back.pop()
          state=prev.state;move=prev.move;say='已退一步。'
        }else if(op==='back'||op==='back2'){
          move='prompt'
        }else{
          const old=JSON.parse(JSON.stringify(state))
          move=action(state,op,target.value)
          if(JSON.stringify(old)!==JSON.stringify(state)){
            const restore=old.last||old.answer||old.stage?'out':old.loaded?'received':op.startsWith('clip-')?op:'prompt'
            back.push({state:old,move:restore})
          }
          if(field)say=key==='lab'?'下一趟按新设置运行。':'下一次安排要用 '+sizeOf(state).width+' 行，谱架共 '+capacity(state)+' 行。请重新取谱。'
          else if(op.startsWith('clip-'))say='带去 '+state.keep.filter(Boolean).length+' 句话，另附单号。'
          else if(op.startsWith('bar-'))say=!state.picks.length?'还没有圈小节。':state.picks.includes(4)?'暂记四节无误。':'已圈第 '+numList(state.picks)+' 节。'
        }
        if(op!=='back'&&op!=='back2'){
          const open=op==='reset'?[]:[...el.querySelectorAll('details[open]')].map(x=>x.dataset.fdFold)
          const html=view(state,back.length)
          if(field)featurePages.redraw(el,html,target)
          else el.innerHTML=html
          for(const item of el.querySelectorAll('details'))item.open=open.includes(item.dataset.fdFold)
        }
        voice.textContent=say
        if(field&&el.contains(target)&&doc.activeElement===target)return
        const find=(name,id)=>el.querySelector('[data-fd-'+name+'="'+id+'"]')
        const focus=find('head',move)||find('field',move)||el.querySelector('[data-fd="'+move+'"]')||find('head','prompt')
        if(doc.activeElement!==focus)focus.focus({preventScroll:true})
        const rect=focus.getBoundingClientRect()
        const top=doc.querySelector('header')?.getBoundingClientRect().bottom||96
        if(focus.dataset.fdHead||rect.top<top+12||rect.bottom>window.innerHeight-32)
          focus.scrollIntoView({block:focus.dataset.fdHead?'start':'center',inline:'nearest',behavior:'instant'})
      }
      el.addEventListener('click',e=>{
        const target=e.target.closest('button[data-fd]')
        if(target&&!target.disabled)update(target,false)
      })
      el.addEventListener('change',e=>{
        if(e.target.matches('select[data-fd-field]'))update(e.target,true)
      })
    }
  }
  window.studyFeatures['Anth-22']={title,menu,render,mount}
})()
