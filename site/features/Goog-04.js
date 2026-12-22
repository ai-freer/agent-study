;(()=>{
  'use strict'
  const id='Goog-04'
  const menu=[
    ['experiment','一名值几英里'],['qd-rent','先限价还是先取两套'],
    ['qd-name','同名的两列'],['qd-cohort','五个九成'],['qd-studio','《夜航》的片单']
  ]
  const anchor=(key,text,article=id)=>`<a href="#source/${article}/${key}">${text}</a>`
  const slot=(name,body='')=>`<div data-qd-out="${name}">${body}</div>`
  const btn=(key,name,cls='')=>`<button type="button" class="${cls}" data-qd="${key}">${name}</button>`
  const select=(key,label,items,value='')=>`<label class="qd-field"><span>${label}</span><select name="qd-${key}">${
    items.map(([v,t])=>`<option value="${v}"${String(v)===String(value)?' selected':''}>${t}</option>`).join('')
  }</select></label>`
  const actions=(box,reset)=>`${btn('undo-'+box,'撤回一步','ft-text')}${btn('reset-'+box,reset,'ft-reset')}`
  const status=box=>`<p role="status" aria-atomic="true" class="qd-note" data-qd-status="${box}"></p>`
  const fold=(key,name,body)=>`<details class="qd-more" data-qd-more="${key}"><summary>${name}</summary>${body}</details>`
  const blank=['','先选一项']
  const tenth=n=>(n/10).toFixed(1)
  const ids=rows=>rows.map(r=>r.id).join('、')||'无'
  // Distances, score increments and tie comparisons all use integer tenths.
  const homes=[
    ['A','榆巷',3,5,2200,1],['B','河湾',13,1,2600,1],['C','茶园',7,3,2400,1],
    ['D','塘岸',21,1,2300,1],['E','晓街',2,1,2200,3],['F','松岗',4,2,2800,1],
    ['G','新桥',1,6,2300,1]
  ].map(([id,name,dist,rank,rent,day])=>({id,name,dist,rank,rent,day}))
  const homeDefault=()=>({weight:0,arrival:'move',cap:'two',price:'before'})
  const homeStart=()=>({...homeDefault(),kept:homeDefault(),checked:false})
  const homeCopy=({weight,arrival,cap,price})=>({weight,arrival,cap,price})
  const terms={
    arrival:{move:'6 月 1 日能住',posted:'今天已挂牌'},
    cap:{two:'离学校 ≤ 2 英里',any:'不限实际距离'},
    price:{before:'先限价，再取两套',after:'先取两套，再限价',none:'不看月租'}
  }
  function search(s){
    const rows=homes.map(h=>{
      const over=h.rent<2200||h.rent>2600
      const why=[]
      if(h.rank>5)why.push('学校排在前五以外')
      if(s.arrival==='move'&&h.day>1)why.push('要等到 6 月 3 日')
      if(s.cap==='two'&&h.dist>20)why.push('超过两英里')
      if(s.price==='before'&&over)why.push('月租不合')
      const penalty=(h.rank-1)*s.weight
      return {...h,over,why,penalty,score:h.dist+penalty}
    })
    const sorted=rows.filter(h=>!h.why.length).sort((a,b)=>a.score-b.score||a.dist-b.dist)
    sorted.forEach((r,i)=>{
      r.position=i+1
      if(i>1)r.why.push('未进前二')
      else if(r.over&&s.price==='after')r.why.push('截取后超预算')
    })
    const chosen=sorted.filter(r=>!r.why.length)
    return {rows,sorted,chosen}
  }
  function ruleLine(s){
    return [terms.arrival[s.arrival],terms.cap[s.cap],terms.price[s.price],s.weight?'每名折 '+tenth(s.weight)+' 英里':'只按距离排'].join('，')
  }
  function review(s){
    const faults=[]
    if(s.arrival==='posted')faults.push('E 今天能看见，6 月 3 日才可入住。只看挂牌会把它放进候选。')
    if(s.cap==='any')faults.push('D 离学校 2.1 英里。就算它没进前二，候选范围也已经偏了。')
    if(s.price==='none')faults.push('F 的月租是 2,800 元，超过上限。')
    if(s.price==='after')faults.push(search(s).sorted.slice(0,2).some(h=>h.over)?
      '价格放在取两套之后，F 占的名额就空了。':'恰好前两套都在预算里。把月租放在截取之后，超预算时就没有房子递补。')
    if(s.weight!==4)faults.push(`此刻每名折 ${tenth(s.weight)} 英里，委托里是 0.4。即使名单相同，换批房子再跑也可能排错。`)
    return faults
  }
  function orderNote(s,list,sorted){
    const before=search(s.kept)
    const past=before.chosen
    const same=ids(past)===ids(list)
    const added=list.filter(x=>!past.some(y=>x.id===y.id))
    const lost=past.filter(x=>!list.some(y=>x.id===y.id))
    const was=ids(before.sorted.slice(0,2)),now=ids(sorted.slice(0,2))
    const ranking=was===now?'':`截取时从 ${was} 变成 ${now}。`
    const unchanged=`${ranking}交出的名单没变。${list.length<2?'限价后只剩一套，空位没有递补。':'两稿的筛选条件或权重有变化。'}`
    return `<div class="qd-vs"><div><span>留底</span><strong>${ids(past)}</strong></div><div><span>现在</span><strong>${ids(list)}</strong></div></div>
      <p class="qd-diff">${same?(ruleLine(s.kept)===ruleLine(s)?'两稿条件相同。':unchanged):
        !added.length&&!lost.length?'仍是这两套，先后换了。':(added.length?ids(added)+' 进名单。':'')+(lost.length?ids(lost)+' 出名单。':'')}</p>`
  }
  function ruler(s){
    const {sorted,chosen}=search(s)
    const tied=sorted.find((h,i)=>i&&h.score===sorted[i-1].score)
    return `<div class="qd-ribbon">
      <span><i class="qd-real"></i>实际英里</span><span><i class="qd-extra"></i>排名折算</span><span>越短越靠前</span>
      </div>
      <ol class="qd-ranks">${sorted.map(h=>`<li data-qd-place="${h.id}">
        <div class="qd-address"><b>${h.position}　${h.id} ${h.name}</b><span>学校第 ${h.rank} 名</span></div>
        <div class="qd-scale">
          <div class="qd-track" aria-hidden="true"><i class="qd-real" style="width:${h.dist*2.5}%"></i><i class="qd-extra" style="width:${h.penalty*2.5}%"></i></div>
          <div class="qd-sum">${tenth(h.dist)} ＋ ${tenth(h.penalty)} ＝ <b>${tenth(h.score)}</b></div>
        </div>
        <span class="qd-mark${h.why.length?'':' qd-taken'}">${h.why.length?h.why.join('、'):'入选'}</span>
      </li>`).join('')}</ol>
      ${tied?`<p class="qd-tie">${sorted.filter(h=>h.score===tied.score).map(h=>h.id).join(' 和 ')} 都折成 ${tenth(tied.score)} 英里，实际近的排在前面。</p>`:''}
      ${orderNote(s,chosen,sorted)}`
  }
  function opening(s){
    return `<section id="experiment">
      <h2>学校排名往前一名，值得多走多远？</h2>
      <p class="ft-intro">“Riverside 的独栋，只看离学区学校两英里以内、学校排名前五的。学校排名每往前一名，我愿意多走 0.4 英里。挑两套给我。”</p>
      <p>同事把离学校最近的两套写在了纸上。把这句“愿意多走”也算进去，第一套还留得住吗？</p>
      <figure class="qd-frame">
        <div class="qd-knob"><label for="qd-weight">排名每差一名，多算多少英里</label><b data-qd-value>0.0</b></div>
        <input type="range" id="qd-weight" name="qd-weight" min="0" max="0.8" step="0.1" value="0" aria-describedby="qd-key">
        <p class="qd-mini" id="qd-key">从 0 到 0.8，每格 0.1。第一名不加，第三名加两份。同分先列实际近的。</p>
        ${slot('ruler',ruler(s))}
        <div class="ft-actions">${btn('keep','留下这一稿')}${btn('swap','和留底互换','ft-text')}${actions('desk','重开选房')}</div>
        ${status('desk')}
        ${slot('summary',summaries(s))}
        <figcaption>整条刻度为 4 英里。折算只影响排序，实际路程没变。起稿另按委托筛过入住日和月租，<a href="#source/Goog-04/qd-rent">七套房的原表</a>在下一节。两节共用这张纸。</figcaption>
      </figure>
      <p class="ft-note">房子、日期、月租、个人偏好和算法都是本站虚构的。全页只在内存演练，不连数据库，不发信。</p>
      <h3>换掉的是哪一句 SQL？</h3>
      <p>2026 年 4 月，Google Cloud 用查询工具 QueryData 讲解如何让模型读懂企业数据。文中给 Gemini 的问题短得多，只说要在 Riverside 找靠近好学校的房子。演示里，模型选了排名前五的学校，再把房子按距离从近到远列出来。</p>
      <div class="qd-fragments">
        <div><b>演示中的条件与顺序</b><code>school_ranking &lt;= 5</code><code>ORDER BY proximity_miles ASC</code></div>
        <div><b>作者给出的模板</b><code>school_ranking &lt;= 5</code><code>AND proximity_miles &lt;= 2</code><code>ORDER BY school_score(school_ranking, proximity_miles)</code></div>
      </div>
      <p>前五名这条线还在。作者又画了一条两英里的线，并让数据库里的 <code>school_score</code> 把两个数合成一个排序值。文中提到权重可以来自持续的 A/B 实验，没有给出公式和效果。上图一开始固定了半径，再让你改排序，方便单独看这一步。</p>
      <p class="ft-source">${anchor('s2-3','原件第 96–108 行 · Riverside 两段查询')}　${anchor('s3-1','哪些效果没有测过')}</p>
    </section>`
  }
  function summaries(s){
    return `<div class="qd-mini"><div>留底　${ruleLine(s.kept)}。</div><div>现在　${ruleLine(s)}。</div></div>`
  }
  function traceTable(s){
    const {rows,sorted,chosen}=search(s)
    const skipped=sorted.slice(2).find(h=>!h.over)
    const lost=sorted.slice(0,2).find(h=>h.over&&s.price==='after')
    const top=sorted.slice(0,2)
    return `<div class="qd-pad">
      <b>${sorted.length} 套参加排序　→　截取 ${ids(top)}　→　交出 ${ids(chosen)}</b>
      <p>${lost?`${lost.id} 被截下后才发现超出预算。${skipped?skipped.id+' 的月租合适，却已在前一步出局。':'没有可以递补的房子。'}`:
        s.price==='after'?'恰好前两套都在预算内。换一下排序再试，这个顺序一直保险吗？':
        s.price==='none'?'没有核对价格。看一眼 F 的月租。':'按月租先筛。2,200 和 2,600 两端都算。'}</p></div>
      <ol class="qd-homes">${rows.map(h=>`<li data-qd-home="${h.id}">
        <div><b>${h.id} ${h.name}</b><span>${tenth(h.dist)} 英里　学校第 ${h.rank} 名</span></div>
        <div><span>6 月 ${h.day} 日可住</span><span>月租 ${h.rent.toLocaleString('en-US')} 元</span></div>
        <div class="qd-result${h.why.length?'':' qd-taken'}">${h.position?'排第 '+h.position+' · ':''}${h.why.join('、')||'入选'}</div>
      </li>`).join('')}</ol>`
  }
  function blueprint(s){
    const price='T.price BETWEEN $2 AND $3'
    return `<div class="qd-blueprint">
      <p><b>这次怎样解释委托</b>　只找 Riverside 的独栋，${terms.arrival[s.arrival]}。学校排进前五，${terms.cap[s.cap]}。${terms.price[s.price]}。${s.weight?`实距加上（排名 − 1）× ${tenth(s.weight)}，从小到大排，同分取近。`:'按实际距离从近到远排。'}</p>
      <p>以下伪代码按本页的执行顺序写。T 指上面的独栋房源表，日期都在同一年。</p>
      <div class="qd-code">
        <code>FROM property T</code>
        <code>WHERE T.city_name = $1</code>
        <code>AND T.${s.arrival==='move'?'move_in_on':'listed_on'} ≤ 6 月 1 日</code>
        <code>AND T.school_ranking ≤ 5</code>
        ${s.cap==='two'?'<code>AND T.proximity_miles ≤ 2</code>':''}
        ${s.price==='before'?`<code class="qd-bound">AND ${price}</code>`:''}
        <code>ORDER BY ${s.weight?`(T.school_ranking − 1) × ${tenth(s.weight)} + T.proximity_miles, `:''}T.proximity_miles</code>
        <code>LIMIT 2</code>
        ${s.price==='after'?`<code class="qd-bound">取出两条后再检查 ${price}</code>`:''}
      </div>
      <p>$1 传入 Riverside${s.price==='none'?'。没有装入价格条件。':'，$2 和 $3 分别传入 2200 与 2600。'}</p>
    </div>`
  }
  function deskReport(s){
    if(!s.checked)return ''
    const faults=review(s)
    const {chosen}=search(s)
    return faults.length?`<div class="qd-feedback"><b>${ids(chosen)} 还不能交给经纪人</b>
      <ul>${faults.map(n=>`<li>${n}</li>`).join('')}</ul></div>`:
      `<div class="qd-feedback qd-pass"><b>内部看房单　${ids(chosen)}</b><p>B 离学校 1.3 英里，学校排第一。C 虽然近 0.6 英里，学校却低两名。委托人愿意为这两名多走 0.8 英里，所以先看 B。</p>
       <p>这张单说明为什么推荐这两套。要继续起草租约，还要核房源当时是否仍可租，确认选了哪套和获准做哪一步。</p></div>`
  }
  function desk(s){
    return `<section id="qd-rent">
      <h2>只给两套房留位，先看月租还是先截名单？</h2>
      <p>委托的下半句写着“6 月 1 日就能住，月租 2,200 到 2,600 元，含两头”。今天是 6 月 1 日。七套独栋都在 Riverside，都已挂牌。换个条件试试，看看哪个位置空出来了。</p>
      <div class="qd-frame">
        <div class="qd-fields">
          ${select('price','月租怎么用',Object.entries(terms.price),s.price)}
          ${select('arrival','怎样理解“能住”',Object.entries(terms.arrival),s.arrival)}
          ${select('cap','半径怎么量',Object.entries(terms.cap),s.cap)}
        </div>
        <p class="qd-mini">取排名前五的学校。<span data-qd-order></span>　${anchor('experiment','回去调排序')}</p>
        ${slot('homes',traceTable(s))}
        ${fold('query','展开这次实际用的条件和参数',slot('query',blueprint(s)))}
        <div class="ft-actions">${btn('check','对照整份委托','ft-primary')}${actions('rent','重开选房')}</div>
        ${status('rent')}${slot('report')}
      </div>
      <p>再把每名的折算调到 0.8 英里。把半径限制拿掉再装回去，观察 D。折算值超过 2 的房子，一定离学校太远吗？</p>
      <h3>“今天有这条记录”和“今天能住进去”</h3>
      <p>原文的 <strong>Schema Ontology</strong> 用自然语言解释库里有什么、表里是哪一类东西、一个字段量的是什么。房产库还有经纪人和社区资料。<code>property</code> 放当前挂牌，连土地也可以在里面。<code>proximity_miles</code> 量的是到所属学区学校的英里数。</p>
      <p>在这份练习里，E 已挂牌却要等两天。让生成的字段说明带上这样一组样本值，业务人员才有机会指出应该查可入住日。只抽到挂牌日和可入住日相同的房子，错误就不容易暴露。</p>
      <h3>一条主问题，加一段预算</h3>
      <p><strong>Query Blueprints</strong> 里有两种写法。模板（Template）把一句完整意图和一条参数化查询配在一起。换一座城，填进城市参数即可。原文说既能写 JSON，也能把示例问题和理想 SQL 交给 Gemini CLI 生成 JSON。对照问句再验结果这一步，我会留给懂业务的人。</p>
      <p>若客户还要限价，原文用一段可组合的条件（Facet）表达 <code>T."price" BETWEEN $1 AND $2</code>。这里的两个位置属于价格片段。拼进本页的写法时，第一位已经留给城市，所以两个价格移到第二、三位。实际工具怎样绑定参数，要看它的实现。表别名也得对准房源，别约束到别的表。</p>
      <p class="ft-source">${anchor('s2-2','原件第 76–92 行 · 库、表、列')}　${anchor('s2-3','第 102–112 行 · 模板与价格片段')}　${anchor('s5','核对工程实现')}</p>
    </section>`
  }
  const nameStart=()=>({visits:[],town:'Westwood',broker:'Westwood',date:'nov',column:'',guess:'',tested:false})
  const questions={
    find:['在两列里找近似名','值检索','相近的写法是 Westwood。城市列和经纪公司列都有这个值。'],
    spell:['问“拼作 Westwood 吗”','客户答复','“对，我少打了一个 o。”'],
    role:['问“按房子所在地，还是按经手方”','客户答复','“我查的是 Westwood 这家经纪公司。它经手的都算，城市不限。”']
  }
  function interview(n){
    return `<ol class="qd-witness">${n.visits.map(k=>`<li><b>${questions[k][1]}</b> ${questions[k][2]}</li>`).join('')}</ol>
      <p class="qd-mini">${n.visits.includes('role')?'客户交代了写法和所指对象。':n.visits.includes('spell')?'拼法已核，所指对象仍待确认。':n.visits.includes('find')?'找到了候选。客户想按哪一列筛还未知。':'还没有回访或调取候选。'}</p>`
  }
  function evaluateName(n){
    if(!n.tested)return ''
    const city=n.date==='nov'&&n.town==='Westwood'
    const broker=n.date==='nov'&&n.broker==='Westwood'
    const bad=[]
    if(!n.visits.includes('role'))bad.push('两套查询算得出答案。还得问客户按谁的身份查，才能知道哪套应该留下。')
    if(n.date!=='nov')bad.push('试单不在 11 月。日期先挡住了它，两种列名都会得到原来那一笔。')
    else if(city===broker)bad.push(city?'S2 又在两列都填了 Westwood。写反列名，照样会多一笔。':'S2 两列都没出现 Westwood。两种写法都会把它排除。')
    if(n.visits.includes('role')){
      if(!n.column)bad.push('还没决定用哪一列。')
      else if(n.column!=='broker')bad.push('客户关心谁经手。一家公司的业务可能跨城。')
      if(!n.guess)bad.push('请先判断 S2 应否出现在客户的清单中。')
      else if((n.guess==='yes')!==broker)bad.push(n.date!=='nov'?'按客户说的月份，这笔不应列入。':broker?'这笔在 11 月由 Westwood 经手，房子在别处也要列入。':'这笔的经手方是 Elm，不能因为房子在 Westwood 就算给那家同名公司。')
    }
    return `<div class="qd-feedback${bad.length?'':' qd-pass'}"><b>${bad.length?'两种写法的试查结果':'这条试单能查出筛错列的实现'}</b>
      <div class="qd-pair"><span>按城市　${city?'S1、S2':'S1'}</span><span>按经纪公司　${broker?'S1、S2':'S1'}</span></div>
      ${bad.length?`<ul>${bad.map(v=>`<li>${v}</li>`).join('')}</ul>`:
        `<p>${broker?'S2 是异地成交。误查城市会漏掉它。':'S2 由另一家公司经手。误查城市会多收它。'}把 S1 和这笔一起留在测试集。以后即便换了查询写法，也能核对应该返回的单号。</p>`}
    </div>`
  }
  function spelling(n){
    return `<section id="qd-name">
      <h2>两列都写着 Westwood，怎样查出筛错了列？</h2>
      <p>换到已成交的房子。12 月 1 日，客户要“Westwod 上个月的成交清单”。双方已约好取 11 月整月。照字面找，库里没有 Westwod。换成 Westwood，唯一一笔测试记录又同时命中两列。</p>
      <div class="qd-frame">
        <div class="qd-slip"><b>S1　11 月 12 日成交</b><span>城市　Westwood</span><span>经纪公司　Westwood</span></div>
        <div class="ft-actions">${Object.entries(questions).map(([k,q])=>btn(k,q[0])).join('')}</div>
        ${slot('answers',interview(n))}
        <p>可以先问客户，也可以先试数据。请编一笔 S2，让两种写法交出不同的结果。再按客户的意思，写下自己期望看到的结果。</p>
        <div class="qd-fields">
          ${select('town','S2 所在城市',[['Westwood','Westwood'],['Riverside','Riverside']],n.town)}
          ${select('broker','S2 经纪公司',[['Westwood','Westwood'],['Elm','Elm']],n.broker)}
          ${select('date','S2 成交日',[['oct','10 月 31 日'],['nov','11 月 30 日'],['dec','12 月 1 日']],n.date)}
        </div>
        <div class="qd-fields">
          ${select('column','客户那张表按哪列筛',[blank,['town','城市'],['broker','经纪公司']])}
          ${select('guess','客户那张表应有 S2 吗',[blank,['yes','列入'],['no','排除']])}
        </div>
        <div class="ft-actions">${btn('try','拿两种查询试一遍','ft-primary')}${actions('name','重做成交题')}</div>
        ${status('name')}${slot('nameTest')}
      </div>
      <p>原文的误拼和同名都在这个成交问题中出现。<strong>Value Searches</strong> 可以用文本和向量检索，告诉 Agent 库里有哪些近似值，它们分别扮演什么角色。客户的答复、日期和两笔记录是本页另编的。若委托书已经写明经纪公司编号，我会直接核编号，省下回访。</p>
      <p>回到这两张表。字段说明告诉你哪一列记录经手方。查询蓝图规定该怎样筛和排。值检索查到名字在这个库里有哪些用法。只有第一笔测试记录时，最后那张清单没法证明程序真的用了客户指定的那一列。</p>
      <p class="ft-source">${anchor('s2-4','第 114–116 行 · 成交问题')}　${anchor('s2-5','四个数据库入口')}　<a href="#learn/0/3/sec-3-2">全景 §3.2 · 业务定义</a></p>
    </section>`
  }
  const stages=['提取申请','接口背调','查可租房','起草租约','发邮件']
  const jobs=Array.from({length:10},(_,i)=>String(i+1).padStart(2,'0'))
  const shared=()=>({fail0:'01',fail1:'01',fail2:'01',fail3:'01',fail4:'01'})
  const apart=()=>({fail0:'01',fail1:'02',fail2:'03',fail3:'04',fail4:'05'})
  const batchStart=()=>({...apart(),fix:false})
  function analyze(b){
    const passing=stages.map(()=>0)
    const lines=jobs.map(no=>{
      const errors=stages.map((stage,i)=>b['fail'+i]===no&&!(b.fix&&i===2))
      const first=errors.indexOf(true)
      passing.forEach((_,i)=>{if(first<0||i<first)passing[i]++})
      return {no,first,errors}
    })
    const count=passing[4]
    const queryTarget=lines.find(l=>l.no===b.fail2)
    const overlap=stages.filter((stage,i)=>i!==2&&b['fail'+i]===queryTarget.no)
    return {passing,count,lines,overlap}
  }
  function batchChart(b){
    const {passing,count,lines,overlap}=analyze(b)
    return `<div class="qd-pad">
      <strong>整单通过 ${count} ／ 10</strong>
      <p>${b.fix?'查房单测全对，其余四项各对九份。':'五项单测各对九份。'}${b.fail2} 号${overlap.length?
        `在${overlap.join('、')}也有错，${b.fix?'查房修好后仍然没过。':'只修查房救不回这一单。'}`:
        b.fix?'已经因查房修好而过关。':'只错在查房。'}</p>
    </div>
    <table class="qd-matrix"><caption>各项单测的错号，按申请编号并排</caption>
      <thead><tr><th scope="col">单号</th>${['申请','背调','查房','起草','邮件'].map(x=>`<th scope="col">${x}</th>`).join('')}<th scope="col">全对</th></tr></thead>
      <tbody>${lines.map(r=>`<tr data-qd-case="${r.no}"><th scope="row">${r.no}</th>${
        r.errors.map((wrong,i)=>`<td class="${r.first===i?'qd-first':wrong?'qd-later':''}">${r.first===i?'首错':wrong?'错':'·'}</td>`).join('')
      }<td>${r.first<0?'是':'否'}</td></tr>`).join('')}</tbody>
      <tfoot><tr><th scope="row">过关</th>${passing.map((v,i)=>`<td>${v}/${i?passing[i-1]:10}</td>`).join('')}<td>${count}/10</td></tr></tfoot>
    </table>
    <p class="qd-mini">点表示单测正确。首错是这行最早的错。末行只看前面全对的申请。到查房时，${passing[1]} 份中有 ${passing[2]} 份通过。</p>`
  }
  function cohort(b){
    return `<section id="qd-cohort">
      <h2>五项单测各对九份，整单能对几份？</h2>
      <p>文章开头，房产公司先读申请，调接口做背调，再查可租房、起草租约、发邮件。如果第三步把城市认错，后两步就可能照着错误的地址一路办下去。</p>
      <p>作者算了这样一笔账。假设每一步都必须正确，第一步有九成机会做对，<strong>在前面全对的那批里</strong>，下一步仍有九成机会做对。两步全对是 81%，五步约 59%。换成八成，五步约 33%。本站再算一种情形。单把查房改成全对，其余四步的条件成功率仍是九成，整单也只有约 66%。</p>
      <p>换一组模拟数据。十份申请分五项单独测。每项都用事先备好的正确输入，各自只做错一份。现在合并这五张成绩单。把错误集中到同一份申请上，或者只移动查房的错误，结果会一样吗？</p>
      <div class="qd-frame">
        <p class="qd-mini">给每项选一份出错的申请。这里假设出错就停，不补救。后面各项即使有单测分，也没有替这份失败申请继续办事。</p>
        <div class="qd-errors">${stages.map((title,i)=>select('fail'+i,title,jobs.map(no=>[no,no]),b['fail'+i])).join('')}</div>
        <div class="ft-actions">${btn('gather','都错在 01 号')}${btn('scatter','分给五份申请')}</div>
        <label class="qd-checkbox"><input type="checkbox" name="qd-fix"><span>假设查房全对，暂时去掉这一处错</span></label>
        ${slot('matrix',batchChart(b))}
        <div class="ft-actions">${actions('cohort','重做单测')}</div>
        ${status('cohort')}
      </div>
      <p>这十份是故意编出来的对照。单独考一列，用的是十份申请。串起来算，分母一关关变。只要有每一步在前面全对时的成功率就能连乘，无须额外假设各步独立。生产中如果允许改稿、补查，就跟着同一批申请跑到交付，另记拦住了多少次错误、又救回了多少单。</p>
      <p>原文把接近 100% 作为 QueryData 追求的目标。它没有给出从多少升到多少、测了多少次，也没有报告代价。文末连到 AlloyDB、Cloud SQL for PostgreSQL、Cloud SQL for MySQL 和 Spanner 的 Context Sets 资料。四条入口能指路，换引擎后仍得拿自己的错例验一次。</p>
      <p class="ft-source">${anchor('s2-1','第 44–70 行 · 租户五步')}　${anchor('s3-3','第 122–127 行 · 四份文档')}　<a href="#learn/1/2/sec-2-2">产品 §2.2 · 整单结果</a></p>
      <h3>以后每种问法都要配一套模板吗？</h3>
      <p>2026 年 10 月，Google Cloud 在 Knowledge Catalog 的预览功能中谈到了怎样维护这些定义。用户反复改问，可以给维护者留下线索。系统从资料里找定义、提出修改，团队可以分开管理不同口径。目录写得再细，读底表还得有原来的权限。</p>
      <p>12 月，Anthropic 提醒开发者，过窄的工具可能限制能力更强的模型。它也建议留下守住边界或实测有用的工具。它没测试这套房源模板。我的做法是留住已确认的评分和日期定义，另拿同一批房子，对比逐句写模板和按需组合。先比错选的门牌、漏掉的房子和不必要的追问次数，再算维护时间。</p>
      <p>如果新增条件总让旧模板把先后次序弄反，就把那组条件放在一起核定。若换模型后，换种说法仍能查出同一批门牌，删掉重复的例句再跑一次。两列恰好同名的单子要和能区分两列的单子一起保留。</p>
      <p class="ft-source">${anchor('s2-1','Goog-05 · 变更怎么提出','Goog-05')}　${anchor('s2-2','不同团队的口径','Goog-05')}　${anchor('s2-3','Anth-21 · 窄工具','Anth-21')}　${anchor('s2-5','什么值得保留','Anth-21')}</p>
    </section>`
  }
  const songs=[
    ['11','逆光','夜航','栖鸟',94,true,false],
    ['12','逆光','夜航','栖鸟',116,true,true],
    ['21','岸线','夜航','浅巷',98,false,true],
    ['22','岸线','夜航','浅巷',102,true,false],
    ['31','汐声','夜航','夜航',112,true,true],
    ['32','汐声','夜航','夜航',109,true,true],
    ['41','白塔','清晨','夜航',90,true,true]
  ].map(([id,name,show,band,sec,audio,words])=>({id,name,show,band,sec,audio,words}))
  const studioStart=()=>({first:'',second:'',why:'',tried:false,repair:'',seconds:'',measured:false})
  const copies=[blank,...songs.map(h=>[h.id,h.id+' · '+h.name])]
  const edits=[blank,['11','为 11 补逐字稿'],['21','把 21 的录音存到本机'],['22','为 22 补逐字稿']]
  function playlist(edit=''){
    const pool=songs.filter(r=>r.show==='夜航'&&(edit===r.id||r.audio&&r.words)).sort((a,b)=>a.sec-b.sec)
    return pool.filter((r,i)=>pool.findIndex(h=>h.name===r.name)===i).slice(0,2)
  }
  function listen(st){
    if(!st.tried)return ''
    if(!st.first||!st.second||!st.why)return '请把先后两版和能证明误选的那一对都标出来。'
    const [first,second]=[st.first,st.second].map(k=>songs.find(h=>h.id===k))
    if(first.id===second.id)return '两次都选了 '+first.id+'。同一条录音只能占一个位置，请为另一个位置选一首不同的曲子。'
    for(const r of [first,second]){
      if(r.show!=='夜航')return r.id+' 是夜航乐队唱的，编在《清晨》栏目里。看一眼节目名。'
      if(!r.audio)return r.id+' 只有逐字稿。另一版有录音，也不能替这版在本机播放。'
      if(!r.words)return r.id+' 有录音，却没这版的逐字稿。连曲名一样也不能借用另一版的稿子。'
    }
    if(first.name===second.name)return '两版都能播，但曲名相同。每首只留一个版本。'
    const right=playlist()
    if([first,second].some(h=>!right.some(r=>r.id===h.id)))return '这两版都能播。再找一找同曲的另一版，有更短的能用吗？'
    if(right[0].id!==first.id)return '曲子选对了。比较留下的两版各有多少秒，先播短的。'
    if(st.why==='41')return '41 和 32 能说明节目和乐队有重名。这里要找的是同一首歌的两份记录。'
    if(st.why!=='21')return '这组里有完整可用的版本。要找的是两项条件分开看都能满足，合在同一版上却做不到的那首。'
    return ''
  }
  function release(st){
    if(!st.tried)return ''
    const error=listen(st)
    return error?`<p class="qd-feedback">${error}</p>`:
      '<div class="qd-feedback qd-pass"><b>排定 32、12</b><p>《汐声》的两版都能用，109 秒的 32 更短。《逆光》只能用 116 秒的 12。《岸线》有稿的是 21，有本机录音的是 22。按曲名把这两件事拼起来，会凭空多出一首能播的歌。</p></div>'
  }
  function revised(st){
    if(!st.measured)return ''
    if(!st.repair)return '<p class="qd-feedback">先选一件可以补做的事。</p>'
    const [a,b]=playlist(st.repair)
    const time=a.sec+b.sec
    const fail=a.name!=='岸线'?'开场仍然不是《岸线》。这次补救帮了另一首歌。':
      time>210?`《岸线》能开场，却多出 ${time-210} 秒。能不能让它更短的那版也具备两个条件？`:
      Number(st.seconds)!==time?'选的做法来得及。把这两版的秒数加起来，再填一次总时长。':''
    return `<div class="qd-feedback${fail?'':' qd-pass'}"><b>${fail?'复排结果':'可以排进节目单'}</b>
      <p>${a.id}《${a.name}》${a.sec} 秒，接 ${b.id}《${b.name}》${b.sec} 秒。</p>
      <p>${fail||`合计 ${time} 秒，还剩 ${210-time} 秒。若只能给 22 补稿，得有 211 秒才够。`}</p>
    </div>`
  }
  function studio(){
    return `<section id="qd-studio">
      <h2>今晚《夜航》先播哪两版？</h2>
      <p>电台要从《夜航》栏目里挑两首歌。恰好有支乐队也叫夜航。播出时，本机得有录音，编辑手里还得有同一版本的逐字稿。</p>
      <p>同一首歌只留能播的最短一版。把留下的歌从短到长排，只收前两首。下面是虚构的七份录音记录。</p>
      <div class="qd-frame">
        <ol class="qd-copies">${songs.map(r=>`<li>
          <div><b>${r.id}　${r.name}</b><span>${r.sec} 秒</span></div>
          <div><span>栏目　${r.show}</span><span>乐队　${r.band}</span></div>
          <div><span>${r.audio?'本机有录音':'本机缺录音'}</span><span>${r.words?'有逐字稿':'缺逐字稿'}</span></div>
        </li>`).join('')}</ol>
        <div class="qd-fields">${select('first','先播',copies)}${select('second','接着播',copies)}</div>
        <p>有人建议，同一曲名下只要找到本机录音，再找到一份稿，就算有一版能播。哪两条记录放在一起，能证明这样会误收？</p>
        ${select('why','交给值班编辑的反例',[blank,['11','11 和 12'],['21','21 和 22'],['31','31 和 32'],['41','32 和 41']])}
        <div class="ft-actions">${btn('listen','核对片单和反例','ft-primary')}</div>
        ${slot('listen')}
        <div data-qd-revised hidden>
          <h3>临时多了一句要求</h3>
          <p>编辑想让《岸线》开场。仍按原来的取法和顺序，两首合计最多 210 秒。播出前来得及补一项，你选哪项？</p>
          <div class="qd-fields">
            ${select('repair','可补做的一项',edits)}
            <label class="qd-field"><span>两首一共几秒</span><input type="number" min="1" step="1" inputmode="numeric" name="qd-seconds"></label>
          </div>
          <div class="ft-actions">${btn('measure','按新条件复排','ft-primary')}</div>
          ${slot('revised')}
        </div>
        ${status('studio')}
        <div class="ft-actions">${actions('studio','重排节目单')}</div>
      </div>
      <p>下次验收一条查询，我会给它一份很小的表，刻意让两种解释暂时都能算对。再加一行，只让其中一种解释成立。请维护者指出谁该进、谁要出、按什么顺序。这样，业务定义下次改动时，就知道该检查哪几行。</p>
      <p class="ft-source">${anchor('s8','换一张自己的表试试')}　<a href="#learn/2/3/sec-3-5">工程 §3.5 · 工单和客户怎样数</a></p>
    </section>`
  }
  function mount(host){
    const one=q=>host.querySelector(q)
    const field=k=>one(`[name="qd-${k}"]`)
    const button=k=>one(`[data-qd="${k}"]`)
    const update=(k,html)=>{
      const root=one(`[data-qd-out="${k}"]`)
      if(root.innerHTML!==html)root.innerHTML=html
    }
    const announce=(area,text)=>{one(`[data-qd-status="${area}"]`).textContent=text}
    const lock=(k,off)=>button(k).setAttribute('aria-disabled',String(off))
    const make={desk:homeStart,name:nameStart,cohort:batchStart,studio:studioStart}
    const state={},undo={}
    const areaOf=node=>({experiment:'desk','qd-rent':'rent','qd-name':'name','qd-cohort':'cohort','qd-studio':'studio'})[node.closest('section').id]
    const group=zone=>zone==='rent'?'desk':zone
    function reflect(s){
      for(const [k,v] of Object.entries(s)){
        const node=field(k)
        if(!node)continue
        if(node.type==='checkbox')node.checked=v
        else {
          const next=String(k==='weight'?v/10:v)
          if(node.value!==next)node.value=next
        }
      }
    }
    function render(key){
      const s=state[key]
      reflect(s)
      lock('undo-'+key,!undo[key].length)
      if(key==='desk'){
        lock('undo-rent',!undo[key].length)
        const same=ruleLine(s)===ruleLine(s.kept)
        lock('keep',same)
        lock('swap',same)
        one('[data-qd-value]').textContent=tenth(s.weight)
        one('[data-qd-order]').textContent=`现在每差一名折 ${tenth(s.weight)} 英里。`
        field('weight').setAttribute('aria-valuetext',tenth(s.weight)+' 英里')
        update('ruler',ruler(s))
        update('summary',summaries(s))
        update('homes',traceTable(s))
        update('query',blueprint(s))
        update('report',deskReport(s))
        announce('desk','')
        announce('rent','')
      }else if(key==='name'){
        for(const k of Object.keys(questions))lock(k,s.visits.includes(k))
        update('answers',interview(s))
        update('nameTest',evaluateName(s))
      }else if(key==='cohort'){
        field('fail2').disabled=s.fix
        update('matrix',batchChart(s))
      }else{
        update('listen',release(s))
        one('[data-qd-revised]').hidden=!s.tried||!!listen(s)
        update('revised',revised(s))
      }
    }
    function describe(zone){
      const s=state[group(zone)]
      if(zone==='desk'||zone==='rent')return `按当前条件，选出 ${ids(search(s).chosen)}。`
      if(zone==='cohort')return `整单通过 ${analyze(s).count} 份。`
      if(zone==='studio')return s.tried?listen(s)||'片单核对无误。':'等待核对片单。'
      return ''
    }
    function commit(zone,delta,notice=''){
      const key=group(zone),old=state[key],next={...old,...delta}
      if(JSON.stringify(old)!==JSON.stringify(next)){
        undo[key].push(old)
        state[key]=next
        render(key)
      }
      announce(zone,typeof notice==='function'?notice(next):notice)
    }
    function revise(node){
      if(!node.name?.startsWith('qd-')||node.disabled||node.closest('[hidden]'))return
      const k=node.name.slice(3),zone=areaOf(node),key=group(zone),s=state[key]
      if(node.localName==='select'&&node.selectedIndex<0){reflect(s);return}
      const val=node.type==='checkbox'?node.checked:k==='weight'?Math.round(Number(node.value)*10):node.value
      if(s[k]===val)return
      if(key==='desk'){
        const old=ids(search(s).chosen)
        commit(zone,{[k]:val,checked:false},now=>{
          const current=ids(search(now).chosen)
          return old===current?`两次名单相同，仍是 ${current}。`:`从 ${old} 改为 ${current}。`
        })
      }else if(key==='name')commit(zone,{[k]:val,tested:false},s.tested?'试单或判断已改，请再试一遍。':'')
      else if(key==='cohort')commit(zone,{[k]:val},()=>describe(zone))
      else if(k==='repair'||k==='seconds')commit(zone,{[k]:val,measured:false},s.measured?'新要求的答复已改，请复排。':'')
      else commit(zone,{[k]:val,tried:false,repair:'',seconds:'',measured:false},s.tried?'原片单已改，先重新核对。':'')
    }
    host.addEventListener('input',event=>{
      if(['range','number'].includes(event.target.type))revise(event.target)
    })
    host.addEventListener('change',e=>revise(e.target))
    host.addEventListener('click',event=>{
      const b=event.target.closest('button[data-qd]')
      if(!b||!host.contains(b)||b.closest('[hidden]')||b.getAttribute('aria-disabled')==='true')return
      const k=b.dataset.qd,zone=areaOf(b),key=group(zone),s=state[key]
      if(k.startsWith('undo-')){
        if(!undo[key].length)return
        state[key]=undo[key].pop()
        render(key)
        announce(zone,'已撤回一步。'+describe(zone))
      }else if(k.startsWith('reset-')){
        state[key]=make[key]()
        undo[key]=[]
        if(key==='desk')one('[data-qd-more=query]').open=false
        render(key)
        announce(zone,({desk:'选房两节已恢复起稿。',name:'只保留 S1，清空回访。',cohort:'还原每项各错一份。',studio:'回到最初的七个版本。'})[key]+describe(zone))
      }else if(k==='keep')commit(zone,{kept:homeCopy(s)},'已把现在的条件和名单留底。')
      else if(k==='swap')commit(zone,{...s.kept,kept:homeCopy(s),checked:false},()=>`两稿已互换。${describe(zone)}`)
      else if(k==='check')commit(zone,{checked:true},()=>review(s).length?`${review(s).length} 处与委托不符。`:'已核对。先看 B，再看 C。')
      else if(k in questions)commit(zone,{visits:[...s.visits,k],tested:s.tested&&k!=='role'},questions[k][2])
      else if(k==='try')commit(zone,{tested:true},()=>one('[data-qd-out=nameTest] b').textContent+'。')
      else if(k==='gather'||k==='scatter')commit(zone,k==='gather'?shared():apart(),()=>describe(zone))
      else if(k==='listen')commit(zone,{tried:true},now=>listen(now)?'片单或反例还需修订。':'核对通过，接着看编辑的新要求。')
      else if(k==='measure')commit(zone,{measured:true},()=>one('[data-qd-out=revised]').textContent)
      // Restoring the programme can insert a second form above the undo button.
      if(k.startsWith('undo-')||k.startsWith('reset-')){
        const target=k.startsWith('undo-')?b:field({desk:'weight',rent:'price',name:'town',cohort:'fail0',studio:'first'}[zone])
        target.focus({preventScroll:true})
        target.scrollIntoView({block:'center',inline:'nearest'})
      }else if(k==='listen'||k==='measure'||k==='try'||k==='check'){
        // Leave room below the triggering button for the first lines of feedback.
        if(b.getBoundingClientRect().bottom>window.innerHeight-144)b.scrollIntoView({block:'center',inline:'nearest'})
      }
    })
    for(const key of Object.keys(make)){state[key]=make[key]();undo[key]=[];render(key)}
  }
  window.studyFeatures[id]={
    title:'同样挑两套房，为什么第一套就挑错了？',menu,
    render(){
      const s=homeStart()
      return opening(s)+desk(s)+spelling(nameStart())+cohort(batchStart())+studio()
    },mount
  }
})()
