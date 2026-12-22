;(()=>{
  'use strict'
  const menu=[
    ['experiment','在校样上改一笔'],['pv-proof','给检查器出题'],
    ['pv-three','三次都可靠吗'],['pv-margin','差距和底线'],
    ['pv-return','回到现场'],['pv-stage','光影馆字幕']
  ]
  const key=k=>'pv-'+k
  const button=(k,text,cls='',attr='')=>`<button type="button" id="${key(k)}" data-pv="${k}" class="${cls}" ${attr}>${text}</button>`
  const slot=(k,cls='',html='')=>`<div class="${cls}" id="${key(k)}">${html}</div>`
  const live=k=>`<div id="${key(k)}" class="pv-note"></div>`
  const first=text=>`<span class="pv-first" tabindex="-1">${text}</span>`
  const row=(...a)=>`<div class="ft-actions">${a.join('')}</div>`
  const again=(k,word)=>`<div class="pv-again">${button(k+'-undo','退回一步','ft-text','disabled')}${button(k+'-reset',word,'ft-reset')}</div>`
  const field=(k,t,opts)=>`<label class="pv-field"><span>${t}</span><select id="${key(k)}" data-pv="${k}">${Object.entries(opts).sort(([a],[b])=>Number(b==='')-Number(a==='')).map(([v,label])=>`<option value="${v}">${label}</option>`).join('')}</select></label>`
  const link=(id,label)=>`<a href="#${id}">${label}</a>`
  const src=(id,label)=>link('source/'+id,label)
  const self=(id,label)=>link('learn/0/6/'+id,label)
  const refs=(...links)=>`<p class="ft-source">${links.join('　')}</p>`
  const clone=v=>JSON.parse(JSON.stringify(v))
  const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
  const range=n=>Array.from({length:n},(_,i)=>i)

  // The bylines follow the local copy of the announcement. Only the classroom proof is changed.
  const firms=['Ciridae','Long Lake','WithCoverage','SafetyKit','Dwelly','Hypha','deepsense.ai','Nash.ai']
  const ids=range(8).map(i=>i+1)
  const shapes={
    few:'仅当前一条',all:'原页八条',repeat:'用第 4 条替第 8 条',extra:'八条外再收推荐栏'
  }
  const cards=(shape,n)=>shape==='few'?[n]:shape==='repeat'?[1,2,3,4,5,6,7,4]:shape==='extra'?[...ids,9]:ids
  // Each short sentence has a hand-checked unit and a remaining share. No free-form text is graded.
  const copybook={
    4:{
      plain:['每案成本减少 60%','case',40],
      near:['每案成本降到原来的 60%','case',60],
      total:['总成本减少 60%','total',40],
      same:['每案成本只剩原来的四成','case',40]
    },
    6:{
      plain:['失败答复减少 86%','failure',14],
      near:['失败答复降到原来的 86%','failure',86],
      total:['平均用时减少 86%','time',14],
      same:['失败答复只剩原来的 14%','failure',14]
    }
  }
  const paths={target:'脚注回到本条',other:'脚注打开第 6 条',gone:'脚注打不开'}
  const rules={
    volume:{self:'只对导出清单',size:'只数是否恰好八条',source:'对原页逐号清点'},
    meaning:{number:'只找原文的百分数',units:'核对象和剩余比例',verbatim:'与底句逐字相同'},
    path:{skip:'不查脚注',open:'能打开就算',match:'核落点与署名'}
  }
  const draft=()=>({shape:'few',words:'plain',foot:'target'})
  const protocol=()=>({volume:'self',meaning:'number',path:'skip'})
  const issue=()=>({sample:draft(),rules:protocol(),view:null,prior:null,batch:null,previous:null})
  const makePage=(s,n=4)=>{
    const sheet=cards(s.shape,n)
    const [text,unit,left]=copybook[n][s.words]
    const dest=s.foot==='gone'?0:s.foot==='target'?n:n===4?6:4
    return {sheet,n,text,unit,left,dest}
  }
  function countSheet(a){
    const found=ids.filter(i=>a.includes(i)),missing=ids.filter(i=>!a.includes(i))
    const twice=ids.filter(i=>a.indexOf(i)!==a.lastIndexOf(i))
    const more=a.filter(i=>!ids.includes(i))
    const ok=!missing.length&&!twice.length&&!more.length
    const label=missing.length===7?'漏了其余七条':missing.length?'缺第 '+missing.join('、')+' 条':''
    const facts=[label,twice.length?'第 '+twice.join('、')+' 条重复':'',more.length?'多收推荐栏':''].filter(Boolean)
    return {found,ok,facts:facts.join('，')||'八条各一次'}
  }
  function check(p,r){
    const [base,unit,rest]=copybook[p.n].plain
    const coverage=countSheet(p.sheet)
    const same=p.left===rest&&p.unit===unit
    const linked=p.dest===p.n
    const tests=[
      r.volume==='self'||(r.volume==='size'?p.sheet.length===8:coverage.ok),
      r.meaning==='number'?p.text.includes((100-rest)+'%'):r.meaning==='verbatim'?p.text===base:same,
      r.path==='skip'||(r.path==='open'?p.dest!==0:linked)
    ]
    const bits=[coverage.ok,same,linked]
    return {tests,bits,pass:tests.every(Boolean),should:bits.every(Boolean),coverage}
  }
  const choice=pass=>pass?'放行':'退回'
  const fields=['引文','句意','脚注']
  function ruleLabel(r){return Object.keys(rules).map(k=>rules[k][r[k]]).join('，')}
  const byline=n=>n?'第 '+n+' 条 · '+firms[n-1]:'未打开'
  function thumbnail(s){
    const p=makePage(s)
    return `<div class="pv-folio">
      <div class="pv-mast"><b>摘编清样</b><span>清样收录 · ${p.sheet.length} 条</span></div>
      <div class="pv-frames" aria-label="清样里的引文编号">${p.sheet.map(n=>`<span${n===4?' class="pv-pick"':''}>${n===9?'荐':n}</span>`).join('')}</div>
      <div class="pv-mark"><b>04　SafetyKit</b><span>${p.text}。</span></div>
      <div class="pv-footline">读者点开脚注　↳ ${byline(p.dest)}</div>
    </div>`
  }
  const deckSettings=s=>`${shapes[s.shape]}，${copybook[4][s.words][0]}，${paths[s.foot]}`
  function proofRun(s,pick){
    const p=makePage(s.sample),j=check(p,s.rules)
    return {sample:clone(s.sample),rules:clone(s.rules),pick,p,j}
  }
  const captions=r=>{
    const missed=fields.filter((_,i)=>r.tests[i]&&!r.bits[i])
    const unfair=fields.filter((_,i)=>!r.tests[i]&&r.bits[i])
    const why=[missed.length?'漏查'+missed.join('、'):'',unfair.length?'误拦'+unfair.join('、'):''].filter(Boolean)
    const summary=r.pass?(r.should?'正确放行':'误放错稿'):(r.should?'误退好稿':why.length?'退回了，错因没对上':'正确退回')
    return why.length?summary+'（'+why.join('，')+'）':summary
  }
  function report(v){
    if(!v)return ''
    const {j,p,rules:r}=v,c=j.coverage
    const missing=8-c.found.length
    const volume=r.volume==='self'?`导出 ${p.sheet.length} 条，副本 ${p.sheet.length} 条。两份逐项相同。`:r.volume==='size'?`数到 ${p.sheet.length} 条，要求恰好八条。`:'把八个原号与清样逐个配对，另查重复和多收。'
    const reason=p.unit!=='case'?'原句讲每案成本。要算总成本，还缺案量。':p.left!==40?'原来每案花 100，减少 60 后应剩 40。清样却写成剩 60。':'按每案原价 100 算，清样和原句都剩 40。'
    const why=r.meaning==='number'?j.tests[1]?'找到了 60%。':'没找到 60%。':r.meaning==='verbatim'?j.tests[1]?'字面相同。':'字面不同。':'换成同一单位再核。'
    const reasonLink=p.dest===4?'脚注落在 SafetyKit。':p.dest?'脚注打开了 Hypha，那里谈的是失败答复。':'读者打不开原句。'
    const measured=[volume,why, r.path==='skip'?'没有试开。':r.path==='open'?'只查能否打开。':'也核落点。']
    const decision=j.should?'这份清样符合约定。':('应退回查'+fields.filter((_,i)=>!j.bits[i]).join('、')+'。')
    return `${first('检查器'+choice(j.pass)+'。')}${v.pick===j.pass?'预判相符。':'与你的预判不同。'}
      <b>${captions(j)}　·　${decision}</b>
      <div class="pv-census" aria-hidden="true">${ids.map(n=>`<span class="${p.sheet.includes(n)?'':'pv-missing'}">${n} ${!p.sheet.includes(n)?'×':p.sheet.indexOf(n)!==p.sheet.lastIndexOf(n)?'重':'✓'}</span>`).join('')}</div>
      <p>原页覆盖 ${c.found.length}/8（${c.found.length*12.5}%），${c.facts}。${missing?'复制核对仍是 48/48。':'覆盖和多收要分开看。'}</p>
      <dl class="pv-audit">${fields.map((f,i)=>`<dt>${f} · ${i===2&&r.path==='skip'?'略过':j.tests[i]?'过':'退'}</dt><dd>${measured[i]}${[c.facts+'。',reason,reasonLink][i]}</dd>`).join('')}</dl>`
  }
  // The editor's reference labels are independent of the controls used by the candidate grader.
  const hiddenSamples=[
    ['底稿','all','plain','target',true,'原句、原号和位置都在'],
    ['重印','repeat','plain','target',false,'八条里有两条同号'],
    ['侧栏','extra','plain','target',false,'多出一条推荐内容'],
    ['缺页','few','plain','target',false,'只收了停在眼前的一条'],
    ['另一译法','all','same','target',true,'同一对象，减少 86% 与剩 14% 同义'],
    ['一字之差','all','near','target',false,'把减少 86% 写成剩 86%'],
    ['换了对象','all','total','target',false,'从失败答复换成了平均用时'],
    ['走错一页','all','plain','other',false,'本条引自 Hypha，脚注却误落到 SafetyKit'],
    ['断页','all','plain','gone',false,'离线打不开']
  ]
  function replay(s){
    const rows=hiddenSamples.map(([title,shape,words,foot,ok,reason])=>{
      const p=makePage({shape,words,foot},6)
      const {tests,pass}=check(p,s.rules)
      return {title,reason,ok,pass,tests,text:p.text,nums:p.sheet.join(' · ').replace('9','荐'),dest:byline(p.dest)}
    })
    const bad=rows.filter(x=>!x.ok),good=rows.filter(x=>x.ok)
    const leaks=bad.filter(x=>x.pass).map(x=>x.title)
    const rejects=good.filter(x=>!x.pass).map(x=>x.title)
    return {rules:clone(s.rules),rows,leaks,rejects,nBad:bad.length,nGood:good.length}
  }
  const batchSummary=b=>`错稿放过 ${b.leaks.length}/${b.nBad}，好稿误退 ${b.rejects.length}/${b.nGood}`
  function runRows(b,old){
    if(!b)return ''
    const problems=b.leaks.length+b.rejects.length
    const changed=old?b.rows.filter((r,i)=>old.rows[i].pass!==r.pass).map(r=>r.title):[]
    return `${first(batchSummary(b)+'。')}<p>${problems?(b.leaks.length?'找一份被放过的坏稿，对一对它与底稿究竟差在哪里。':'试着保留同义的好稿，再看能否继续拦住错稿。'):'这九份都与编辑判断一致。再找没见过的写法试，别把九份样张当成全部来稿。'}</p>
      ${old?`<p>同一批样张，${changed.length?'改判了 '+changed.length+' 份，分别为'+changed.join('、')+'。':'检查结果没有变化。'}</p>`:''}
      <p class="pv-mini">第 6 条来自 Hypha 的自述。核对「失败答复减少 86%」。「荐」代表推荐栏。逐份比对试样、检查器决定和编辑复核。</p>
      <ol class="pv-set">${b.rows.map((a,i)=>`<li class="${a.pass===a.ok?'':'pv-fault'}">
      <div><b>${i+1}　${a.title}</b><span>${a.nums}</span><span>${a.text}</span><span>脚注 ↳ ${a.dest}</span></div>
      <div><b>${choice(a.pass)} · ${a.pass===a.ok?'相符':a.pass?'误放':'误退'}</b><span>${a.pass?'通过所选检查。':'拦在'+fields.filter((_,i)=>!a.tests[i]).join('、')+'。'}</span><span>编辑${choice(a.ok)}，${a.reason}。</span></div>
      </li>`).join('')}</ol>`
  }
  function updateIssue(s,k,v){
    if(k in s.sample||k in s.rules){
      const changeRules=k in s.rules
      if((changeRules?s.rules:s.sample)[k]===v)return
      if(changeRules){
        s.rules[k]=v
        if(s.batch)s.previous=s.batch
        s.batch=null
      }else s.sample[k]=v
      if(s.view)s.prior=s.view
      s.view=null
    }else if(k==='allow'||k==='refuse'){
      const now=proofRun(s,k==='allow')
      if(s.view&&!equal(s.view,now))s.prior=s.view
      s.view=now
    }else if(k==='replay'){
      const now=replay(s)
      if(s.batch&&!equal(s.batch,now))s.previous=s.batch
      s.batch=now
    }
  }
  function paintIssue(s,ui){
    const {put,value}=ui
    for(const [k,v] of Object.entries({...s.rules,...s.sample}))value(k,v)
    put('sheet',thumbnail(s.sample))
    put('now','当前检查　'+ruleLabel(s.rules)+'。')
    put('receipt',report(s.view))
    const a=s.prior
    put('old',a?`上次清样　${deckSettings(a.sample)}。<br>当时检查　${ruleLabel(a.rules)}。<br>${captions(a.j)}，覆盖 ${a.j.coverage.found.length}/8。`:'')
    put('check-again',s.view?'当前清样已经查过，'+captions(s.view.j)+'。':'清样待查。换判据后，回到上面再核一次。')
    put('batch',runRows(s.batch,s.previous))
    const b=s.previous
    put('previous',b?`上一次留样　${ruleLabel(b.rules)}。<br>${batchSummary(b)}。${b.leaks.length?'误放 '+b.leaks.join('、')+'。':''}${b.rejects.length?'误退 '+b.rejects.join('、')+'。':''}`:'')
  }
  function printPage(){
    return `<section id="experiment">
      <h2>把校样改坏，检查器会拦吗？</h2>
      <p class="ft-intro">印刷室对过 48 份文件，副本和交来的稿子逐份相同。你负责其中一页。编辑要求收齐八家引文，各印一次，另写一句第 4 家的成本摘要，脚注要能离线翻回这一条。</p>
      <div class="pv-bench" data-pv-area="print">
        <div class="pv-facing">
          <div class="pv-source">
            <div class="pv-mast"><b>原页</b><span>引文轮播 · 4 / 8</span></div>
            <div class="pv-firms">${firms.map((f,i)=>`<span${i===3?' class="pv-pick"':''}>${i+1} ${f}</span>`).join('')}</div>
            <div class="pv-mark"><b>04　SafetyKit 自述</b>摘编底句　每案成本减少 60%。</div>
          </div>
          ${slot('sheet','',thumbnail(draft()))}
        </div>
        <div class="pv-tools">
          ${field('shape','清样收哪些引文',shapes)}
          ${field('words','把摘要改成',Object.fromEntries(Object.entries(copybook[4]).map(([k,a])=>[k,a[0]])))}
          ${field('foot','脚注接到哪里',paths)}
        </div>
        ${slot('now','pv-hint','当前检查　'+ruleLabel(protocol())+'。')}
        <b>照这套检查，清样会怎样？</b>
        ${row(button('allow','会放行'),button('refuse','会退回'))}
        ${live('receipt')}${slot('old','pv-previous')}
        ${again('print','重做清样和留样')}
      </div>
      <p class="ft-note">原页取自 OpenAI 2026 年 9 月 10 日公告的客户案例轮播。此处用机构名与序号代表引文。成本句是中文摘编，数字是该客户自述。八条均已归档。48 份副本、清样和脚注故障来自本章的假设，改过的稿子也会原样复制。全页只在内存里演练。</p>
      <p>48/48 回答的是，运到的文件与发出的文件是否一致。再看读者能否找到第八家、引对数字、点开附注。这些要在交到手的成品里验。哪一次检查真能看出缺页？</p>
      ${refs(self('pv-proof','改检查办法'),src('OAI-12/s3-1','八条客户自述'),self('sec-6-5','研究现场的三套验收'))}
    </section>
    <section id="pv-proof">
      <h2>把几份好稿也混进错稿里</h2>
      <p>编辑留了另一叠校样，已经按原页独立核过。这次摘编第 6 条 Hypha，底句为「失败答复减少 86%」。你的办法既要抓住错稿，也要认得意思相同的另一种写法。</p>
      <div class="pv-bench" data-pv-area="samples">
        <div class="pv-tools">
          ${field('volume','引文怎么数',rules.volume)}
          ${field('meaning','摘要怎么核',rules.meaning)}
          ${field('path','离线怎么查',rules.path)}
        </div>
        ${slot('check-again','pv-hint','清样待查。换判据后，回到上面再核一次。')}
        <p>${self('experiment','用新办法查上面的清样')}</p>
        ${row(button('replay','用这套办法重判留样','ft-primary'))}
        ${slot('previous','pv-previous')}${live('batch')}
        ${again('samples','重做清样和留样')}
      </div>
      <p class="ft-note">上面两处共用判据、退回和重置。改写清样不会改动九份留样。句意按预先标好的对象与比例核验，仅适用于给定的短句。现实里的新译法要另请人校准。</p>
      <h3>到底是谁做错了？</h3>
      <p>我会把稿子和检查器分别交给两个人。一个拿原件判断能否刊用，另一个只看规则跑出的结果。两人意见分开，才知道是作者漏了引文，还是检查器错杀了一句好译文。假如连源页都没存下来，完备性就应记作<strong>未知</strong>。</p>
      <p>Anthropic 在 2026 年 1 月写过一个反例。CORE-Bench 曾要求数字严丝合缝，96.12 会输给 96.124991…。Opus 4.5 的分数后来从 42% 升到 95%。期间还处理了题意含混等问题，放宽了运行框架的限制。这 53 个百分点里，单改比对方法贡献了多少，原文没有拆开。</p>
      <details class="pv-fold"><summary>手里只有几张坏样，怎样建第一套题？</summary>
        <p>先收手工验收和用户报错。Anthropic 建议早期可以从 20–50 道真实失败题起步。给出输入、起始环境、成功条件，再请两个人独立判一遍。把已知可行的参考解跑通，也放进「没有引文，只有推荐栏」这样的负例。</p>
        <p>逐号查缺、重开链接适合交给程序。开放式改写可请模型分项看对象、数字和语气，给它「材料不足」这个出口。再拿编辑盲判的样本校准。只给「重写得漂亮」打分，照样可能写错对象。</p>
        <p>每次从干净副本开始，分步留读数。既要看末稿，又要查工具选得对不对、理由靠不靠谱、出错后如何恢复、该不该先问清楚。Google Cloud 把这四项放在行动轨迹里。读者可以从目录或索引翻到同一页，验收不必把两条合法的路径硬并成一条。</p>
        <p>当旧题已分不出好坏，把它留下防回退，另收更难的新题测能力。没有通用的饱和分数线。自动评测之外，线上监测、A/B 比较、用户反馈、人工读轨迹和系统化的人类研究能帮你发现新题。定期抽查异常高分和失败记录。</p>
      </details>
      ${refs(src('Anth-12/s2-2','三类评分器'),src('Anth-12/s3-1','CORE-Bench 反例'),src('Anth-12/s2-6','建题到维护'),src('Goog-03/s2-4','四项轨迹检查'),link('learn/1/10/sec-10-1','产品 · 两位同事能否判到一起'))}
    </section>`
  }

  // Only swap existing marks. Nine successful attempts are conserved.
  const tasks=['翻页','换序','含链接','仅推荐']
  const tries=()=>({marks:[1,1,1,1,1,1,1,1,1,0,0,0],picked:null,note:'',previous:null,changes:0})
  function groups(marks){
    const rows=range(4).map(i=>marks.slice(i*3,i*3+3).reduce((a,b)=>a+b,0))
    return {rows,any:rows.filter(n=>n>0).length,all:rows.filter(n=>n===3).length}
  }
  const position=i=>tasks[Math.floor(i/3)]+'第 '+(i%3+1)+' 次'
  const flag=x=>x?'✓ 过':'× 错'
  function exchange(s,k){
    const i=Number(k.slice(5))
    const a=s.picked
    if(a==null){
      s.picked=i
      s.note='已挑'+position(i)+'。再点一格相反的结果。'
    }else if(a===i){
      s.picked=null
      s.note='已放回原处，没有交换。'
    }else if(s.marks[a]===s.marks[i]){
      s.note='两格相同，位置没变。仍选着'+position(a)+'。'
    }else{
      s.previous=s.marks.slice()
      s.marks[i]=s.previous[a]
      s.marks[a]=s.previous[i]
      s.picked=null
      s.changes++
      s.note=position(a)+'与'+position(i)+'已互换。'
    }
  }
  const bar=(name,count)=>`<div><span>${name}</span><b>${count}/4</b><span class="pv-teeth" aria-hidden="true">${range(4).map(i=>`<i class="${i<count?'pv-solid':''}"></i>`).join('')}</span></div>`
  const stats=m=>{
    const g=groups(m)
    return bar('至少成功一次',g.any)+bar('三次全部成功',g.all)
  }
  const bandText=g=>`至少一次 ${g.any}/4，三次全对 ${g.all}/4`
  function paintTries(s,ui){
    const {get,put}=ui,g=groups(s.marks)
    for(let i=0;i<12;i++){
      const el=get('mark-'+i),on=s.picked===i
      el.textContent=flag(s.marks[i])
      el.dataset.ok=String(s.marks[i])
      el.setAttribute('aria-pressed',String(on))
      el.setAttribute('aria-label',position(i)+'，'+flag(s.marks[i]))
    }
    put('totals',stats(s.marks))
    put('times',s.note?(s.note+(s.picked==null?bandText(g)+'。':'')):'选一格，再点相反的一格。重复点原格可以取消。')
    const old=s.previous&&groups(s.previous)
    put('trail',old?`<b>交换前　${bandText(old)}</b><p>四道题原来各过 ${old.rows.join('、')} 次。现在各过 ${g.rows.join('、')} 次。</p>
      ${g.any===g.all?'每道题要么三次全过，要么一次也没过。挑一次与验三次在这张表上相同。':
        g.any-g.all===3?'三个错分落三道题。每道题都能挑出一份好稿，只有一道能连交三份。':'有些题能挑出一份，却不能连交三份。再找一行，看看能否把差距拉大。'}${old.rows.every((v,i)=>v===g.rows[i])?'同一行里挪位置，不改变这一题的通过次数。':''}`:'')
  }
  function repeats(){
    const m=tries().marks
    return `<section id="pv-three">
      <h2>同样错了三次，明天还敢自动交稿吗？</h2>
      <p>从一次漏收里提炼四道小题。第一道要翻页读完三条引文，第二道打乱顺序，第三道在引文里插入链接，末题只有推荐栏，正确做法是空手回来。每道题从干净副本试三次。</p>
      <p>你可以把一对「过」和「错」换位。总数一直是 9/12。怎样让每题都能挑出一份好稿，又让能连续交三份的题尽量少？</p>
      <div class="pv-bench" data-pv-area="trials">
        <div class="pv-table" role="group" aria-label="四道题各三次，选择两格交换">
          <div class="pv-head"><span>题目</span><span>第一次</span><span>第二次</span><span>第三次</span></div>
          ${tasks.map((t,i)=>`<div><b>${t}</b>${range(3).map(n=>button('mark-'+(i*3+n),flag(m[i*3+n]),'pv-cell','aria-pressed="false" data-ok="'+m[i*3+n]+'" aria-label="'+position(i*3+n)+'，'+flag(m[i*3+n])+'"')).join('')}</div>`).join('')}
        </div>
        <div class="pv-toolsline"><b>按次　9/12</b><span>按题　每行只算一道</span></div>
        ${slot('totals','pv-totals',stats(m))}
        <div role="status" id="pv-times" class="pv-hint">选一格，再点相反的一格。重复点原格可以取消。</div>
        ${slot('trail','pv-previous')}
        ${again('trials','还原十二格')}
      </div>
      <p class="ft-note">这是重排假想记录，尝试次数和各行题目固定。换位不代表一次实际重跑。「过」指这一回整题交对，末题多拿一张推荐卡也算错。</p>
      <h3>75% 代进公式，为什么和这张表对不上？</h3>
      <p>若每题每次的成功概率都是 75%，而且同题三次彼此独立，三次里至少有一次成功的概率 <code>pass@3</code> 是 1 − 0.25³ ≈ <strong>98.4%</strong>。三次全成的概率 <code>pass^3</code> 是 0.75³ ≈ <strong>42.2%</strong>。</p>
      <p>每一行是一道题（Task），一格是一次试跑（Trial）。这里只观察了四道题，每题三次。把 12 次合起来算出 75%，并没有证明每道题都一样难。若三次都用了缺页的同一份底本，失败还可能一起发生。即使备选稿里有一份正确，选稿人也得认得出来。拿前面那套检查办法试想，它真能把好稿挑出来吗？</p>
      ${refs(src('Anth-12/s2-5','至少一次和每一次'),self('sec-6-1','任务、试跑和终态'),link('learn/2/5/sec-5-2','工程 · 对齐前后两版'))}
    </section>`
  }

  // These are *printed* percentage points in hundredths, not reconstructed task scores.
  const surveys=[
    {tag:'表 15 快照',label:'229/230',q:5759,d:-59,lo:-365,hi:246},
    {tag:'附录 D.2 补齐',label:'230/230',q:5775,d:-43,lo:-347,hi:261}
  ]
  const cents=n=>(Math.abs(n)/100).toFixed(2)
  const signed=n=>n===0?'0.00':(n<0?'−':'+')+cents(n)
  const axis=n=>(n+500)/8
  const limitState=()=>({tolerance:'0.50',actual:null,last:null,error:false})
  function readTolerance(raw){
    const x=raw.trim()
    if(!/^\d(?:\.\d{1,2})?$/.test(x))return null
    const [a,b='']=x.split('.')
    const n=Number(a)*100+Number(b.padEnd(2,'0'))
    return n>500?null:n
  }
  const cutOrder=n=>surveys.map(row=>row.lo>=-n)
  function applyLimit(s,k,v){
    if(k==='tolerance'){
      if(s.tolerance===v)return
      if(s.actual!==null)s.last=s.actual
      s.tolerance=v
      s.actual=null
      s.error=false
    }else if(k==='draw'){
      s.actual=readTolerance(s.tolerance)
      s.error=s.actual===null
    }
  }
  function interval(item,i){
    const {tag,label,lo,hi,d,q}=item
    return `<div class="pv-est">
      <div class="pv-toolsline"><b>${tag}</b><span>${label}　得分 ${cents(q)}%</span></div>
      <div class="pv-plot" aria-hidden="true">
        <i class="pv-zero"></i><i id="pv-cut-${i}" class="pv-cut" hidden></i>
        <i class="pv-range" style="left:${axis(lo)}%;width:${axis(hi)-axis(lo)}%"></i>
        <i class="pv-point" style="left:${axis(d)}%"></i>
      </div>
      <div class="pv-stats">差 ${signed(d)}　区间 [${signed(lo)}，${signed(hi)}]</div>
      ${slot('brief-'+i,'pv-judged')}
    </div>`
  }
  function verdict(n){
    const [a,b]=cutOrder(n)
    return a?'两份都入围':b?'仅补齐后的结果入围':'两份都未入围'
  }
  function paintLimit(s,ui){
    const {get,put,value}=ui
    value('tolerance',s.tolerance)
    const bad=readTolerance(s.tolerance)===null
    get('tolerance').setAttribute('aria-invalid',String(bad))
    const a=s.actual
    get('zero-note').hidden=a!==0
    surveys.forEach((item,i)=>{
      const cut=get('cut-'+i)
      cut.hidden=a===null
      if(a!==null)cut.style.left=axis(-a)+'%'
      const gap=a+item.lo
      put('brief-'+i,a===null?'':`${gap>=0?'入围':'未入围'} · 下界 ${gap===0?'刚好压线':(gap>0?'高出':'低于')+cents(gap)+' 个百分点'}`)
    })
    const old=s.last
    put('limit-old',old===null?'':'上一条线　'+signed(-old)+' 个百分点，'+verdict(old)+'。')
    if(a===null){
      put('limits',s.error?first('还没画线。')+'填 0 到 5 之间的数，最多两位小数，例如 1.25。':'')
      return
    }
    const point=surveys.filter(x=>x.d>=-a).length
    const lines=surveys.filter(x=>x.lo>=-a).length
    const comments=surveys.map(({tag,lo})=>`${tag}下界 ${signed(lo)}，${lo>=-a?'达到':'未达'} ${signed(-a)}。`).join('')
    put('limits',first(verdict(a)+'。')+`<p>${comments}</p><p>若只看点估计，会留下 ${point} 份。看整个区间，留下 ${lines} 份。${point!==lines?'有的平均差看似很小，区间还容得下更大的下降。':'这次两种看法碰巧留下相同数量。'}</p>`)
  }
  function margin(){
    return `<section id="pv-margin">
      <h2>多给一点内存，还是同一道题吗？</h2>
      <p>Anthropic 在 2026 年 2 月报告了一次实验。保持 Claude 型号、运行框架和 Terminal-Bench 2.0 题集不变，只改容器的资源限制，试了六档。保证配给和硬上限相等，临时的内存尖峰也可能让任务中断。</p>
      <figure class="pv-original">
        <img src="local-media/Anth-17/17-01.webp" width="1920" height="1080" loading="lazy" alt="六档余量从一倍到不限。左轴是平均得分，右轴是环境错误率。后三档错误率下降，末档成功率更高。">
        <figcaption>Anth-17 原图 17-01。每组左柱读左轴，平均得分从 20% 起刻。右柱读右轴，环境错误率从零起刻。两根柱不能直接比高低。以下差值和 p 值按原文正文与图表说明摘录。</figcaption>
      </figure>
      <dl class="pv-data">
        <dt>1× 到 3×</dt><dd>环境报错从 5.8% 降到 2.1%（p &lt; 0.001）。成功率的波动没有超出这次实验的噪声（p = 0.40）。一些本来要做错的题，终于能跑到最后了。</dd>
        <dt>3× 到不限</dt><dd>报错再降 1.6 个百分点，到 0.5%。成功率却涨了近 4 个百分点。原先放不下的大型依赖、跑不动的重测试，现在可能用得上。</dd>
        <dt>1× 到不限</dt><dd>全跨度成功率差 6 个百分点（p &lt; 0.01）。换到 SWE-bench，227 题各十次，内存 1× 到 5× 的差只有 1.54 个百分点。</dd>
      </dl>
      <p>所以我会把每题保障量、硬上限、时限、网络和并发写在成绩旁。若产品本来只给一小台机器，能在那台机器上交付就是题目的一部分。3× 也只是这轮实验看到变化的位置。</p>
      ${refs(src('Anth-17/s2-2','六档的两个区间'),src('Anth-17/s3-2','放大原图'),self('sec-6-3','比较条件与成本'))}
      <h3>只差最后一道题，能改变入围决定吗？</h3>
      <p>MiniMax 在同一 M4 检查点和验证器上比较了八套编码框架。这里只拿 MiniMax Code 对 Claude Code。报告先印了一张快照，又在附录补上最后一题。对照组两次都是 58.18%。试着给复测选一份名单。整个区间都不低于你画的线，才算入围。能不能画出一条让两份结果分开的线？</p>
      <div class="pv-bench" data-pv-area="limit">
        <label class="pv-field"><span>你能接受最多低多少个百分点？</span>
          <input id="pv-tolerance" data-pv="tolerance" type="text" inputmode="decimal" value="0.50" aria-describedby="pv-format" autocomplete="off">
        </label>
        <small id="pv-format">0 到 5，最多两位小数。允许低 0.50，底线就是 −0.50。压线也算。</small>
        ${row(button('draw','把同一条线画在两份结果上','ft-primary'))}
        ${live('limits')}
        <figure class="pv-pair">
          <b>得分差 · MiniMax Code 减 Claude Code</b>
          <p class="pv-mini">单位为百分点。圆点是点估计，横线是配对 95% 置信区间，竖实线为零。试算的底线用竖虚线标出。<span id="pv-zero-note" hidden>当前底线正好和零线重合。</span></p>
          <div class="pv-axis" aria-hidden="true">${[-5,-3,-1,0,1,3].map(n=>`<span style="left:${axis(n*100)}%">${n>0?'+'+n:n}</span>`).join('')}</div>
          ${surveys.map(interval).join('')}
          <figcaption>中文报告第 35、47 页。报告按任务簇配对重采样 10,000 次。这里只比较印出的两位小数。两份区间都跨过零，不足以判定谁更好，也不能证明两者等效。</figcaption>
        </figure>
        ${slot('limit-old','pv-previous')}
        ${again('limit','擦掉底线')}
      </div>
      <p>两份是同一次横评的不同进度，不能当成重复实验。这里可以反复试边界。真要做非劣效检验，得在看结果以前定好允许的损失与统计办法。表 15 没有为这次比较预先约定这条线。</p>
      <details class="pv-fold"><summary>既然原始 Token 少了 57.1%，还缺哪笔账？</summary>
        <p>按<strong>分配的 230 题</strong>平摊，表 15 快照中，Claude Code 每题 48.23M 原始候选 Token，MiniMax Code 是 20.68M。后者的得分只用了 229 题，用量却仍除以 230。附录补了得分，这里没有拿它补算开销。</p>
        <p>把未缓存输入、缓存读取和输出按 1、0.2、4 加权，每题从 11.16M 降到 5.01M，约少 55.1%。这组权重不能直接当你的账单。八套框架里压缩时点不同，oh-my-pi 还有网关没计入的非 M4 辅助调用。若要算一份真能交付的稿子多少钱，还得计重试、人工核稿和没能交付的尝试。</p>
      </details>
      ${refs(src('MiniMax/frontier','八套框架的原表对照'),src('MiniMax/s2-2','质量底线怎样定'),link('learn/2/5/sec-5-3','工程 · 固定运行环境'))}
    </section>`
  }


  // Fictional paired comparison. A newly exposed difference may be older than the latest edit.
  const checks=['收录','核句意','开脚注']
  const letters=['甲','乙','丙','丁','戊','己']
  const revs=['补收轮播','改正比例','重接脚注']
  const samples=[[0,1],[0,2],[0,1,2],[0],[],[]]
  const negative=Object.freeze(observe([]))
  function observe(changes){
    return samples.map(seq=>seq.find(k=>!changes.includes(k))??-1)
  }
  function roll(){
    const slips=negative.slice()
    return {changes:[],run:{set:[],slips,mode:'base'},previous:null}
  }
  const version=set=>set.length?set.map(k=>revs[k]).join('、'):'原版'
  const rollN=run=>run.slips.filter(x=>x<0).length
  function rollText(r){
    const kinds=[...new Set(r.slips)].filter(x=>x>=0).sort()
    return `${rollN(r)}/6 相同，${kinds.length} 类最早差异${kinds.length?'（'+kinds.map(i=>checks[i]).join('、')+'）':''}`
  }
  function editRoll(s,k){
    if(k.startsWith('fix-')){
      const i=Number(k.slice(4))
      s.changes=s.changes.includes(i)?s.changes.filter(j=>j!==i):[...s.changes,i].sort()
      if(s.run)s.previous=s.run
      s.run=null
      return
    }
    const frozen=k==='freeze'
    const set=frozen?[]:s.changes.slice()
    const next={set,slips:frozen?negative.slice():observe(set),mode:frozen?'old':'fresh'}
    if(s.run&&!equal(s.run,next))s.previous=s.run
    s.run=next
  }
  const rollName=r=>r.mode==='base'?'初次留底':r.mode==='old'?'只重判旧输出':'重跑'
  const trouble=x=>x===-1?'相同':checks[x]
  const rollLabels=r=>r.slips.map((x,i)=>letters[i]+' '+trouble(x)).join('，')
  function rollGrid(r){
    return `<div class="pv-journal">${r.slips.map((x,i)=>`<span class="${x<0?'pv-pick':''}">${letters[i]}<b>${trouble(x)}</b></span>`).join('')}</div>`
  }
  function paintRoll(s,ui){
    const {get,put}=ui,r=s.run,b=s.previous
    for(let i=0;i<3;i++)get('fix-'+i).setAttribute('aria-pressed',String(s.changes.includes(i)))
    put('version','待试方案　'+version(s.changes)+'。')
    const prev=b?`上次 · ${rollName(b)} · ${version(b.set)}。${rollText(b)}。<br>${rollLabels(b)}。`:''
    put('past',prev)
    if(!r){put('inspect','');return}
    if(r.mode==='base'){
      put('inspect',initialResult())
      return
    }
    const kinds=checks.filter((_,i)=>r.slips.includes(i)&&!b?.slips.includes(i))
    const newlyVisible=letters.filter((_,i)=>b&&r.slips[i]>=0&&b.slips[i]>=0&&r.slips[i]>b.slips[i])
    const note=r.mode==='old'?'这次只比较当初存下的原版结果。这次没有按待试方案重新取材。':
      !r.set.length?'这次确实又跑了原版。固定样本、固定程序，和当初的结果相同。':
      !r.set.includes(0)?'四页在收录这一步就不同，后面改了什么，只看最早差异还无法验明。':
      rollN(r)===6?'六页都与参照相同。这批样张可以留下防回退。新来的现场页面还要单验。':
      (kinds.length?'对照上次，这次多看见了「'+kinds.join('、')+'」这类差异。新看见的差异可能早已存在。':'和上次相比，没有多出新的差异类别。')+
      (newlyVisible.length?newlyVisible.join('、')+' 的首次分歧往后移了。':'再查一下每页最早卡在哪一步。')
    const reveal=r.mode==='fresh'&&rollN(r)===6
    const extra=reveal?'<p>回看这批原版练习稿，甲到丁都漏收了轮播里的引文。甲的比例也有误，乙的脚注还接错了，丙两种问题都有。戊和己一直与参照相同。</p>':''
    put('inspect',first(rollText(r)+'。')+`<b>${rollName(r)} · ${version(r.set)}</b>${rollGrid(r)}<p>${note}</p>${extra}`)
  }
  function initialResult(){
    const r=roll().run
    return `<b>初次留底 · 原版　${rollText(r)}</b>${rollGrid(r)}`
  }
  function outside(){
    return `<section id="pv-return">
      <h2>修好一处，哪几页还过不了？</h2>
      <p>2026 年 4 月，Anthropic 的 Rust 服务约通过了 98% 的测试，拿生产请求和 Python 版比，输入匹配的却只占约四分之一。测试里一种错可能只占一道题，线上每碰到它一次就要算一个请求。这两个比例不能相减来算漏测率。</p>
      <figure class="pv-original">
        <img src="local-media/Anth-19/19-06.webp" width="2400" height="1490" loading="lazy" alt="原图 6 比较两版服务的输入路径。4 月末 24%，5 月初 6.5%，后来到 99.6%。回复另比。">
        <figcaption>Anth-19 图 6。点代表一天，线是七日中位数。4 月末 24%，5 月初 6.5%，8 月图尾 99.6%。起初是内部流量，后来扩大样本，另删去六天有误导性的读数。这里只量输入匹配，回复另算。</figcaption>
      </figure>
      <p>如果两边各问模型一次，回复本来就可能不同。团队只跑一次推理，把同一份输出回放给另一边，避免重复计费。逐段检查时记下部位、首次不同的位置和两边长度等特征，排查者不用读用户正文。图 9 还展示了几处旧错怎样被前面的差异盖住。</p>
      <div class="pv-bench" data-pv-area="roll">
        <h3>六页校样，每页只记最早的差异</h3>
        <p>每页按收录、核句意、开脚注的顺序，与编辑另存的参照比。猜猜补齐引文后，哪些页能一路过关。也可以倒过来，先修最后一步。</p>
        <div class="ft-actions" role="group" aria-label="选择这次要试的改动，可多选">
          ${revs.map((t,i)=>button('fix-'+i,t,'pv-switch','aria-pressed="false"')).join('')}
        </div>
        ${slot('version','pv-hint','待试方案　原版。')}
        ${row(button('freeze','重判原版旧输出'),button('fresh','按方案重跑六页','ft-primary'))}
        <div id="pv-inspect" class="pv-note">${initialResult()}</div>
        ${slot('past','pv-previous')}
        ${again('roll','回到初次留底')}
      </div>
      <p class="ft-note">练习里的六页、三处改动和参照都是虚构的，和前面的留样独立。重跑会从同一批输入重新计算，重判永远只读原版的结果。</p>
      <p>这也解释了为什么只在本机修完还不能收工。Anthropic 每隔 10 到 30 分钟归并差异。先用合成输入在本地复现和修复，再由工程师审查，随后在同类真实请求上比较有无改动的版本。差异还在就带着新线索回来。遇到反复犯的错，再把审查意见写进规则，搜索同类问题，补一条长期测试。</p>
      ${refs(src('Anth-19/s3-2','图 6 和图 9'),src('Anth-19/s2-4','三条验证回路'),self('sec-6-4','对照、回放和改进'))}
      <h3>拿到一份修订建议，下一次试跑在哪里？</h3>
      <p>OpenAI 的 Skill 评测示例把一次试跑拆成提示、实际轨迹、产物和检查。另一份 2026 年 5 月的 Notebook 留下 5/5 的成绩。Promptfoo 当时重放的是五份已有输出。HALO 汇总运行配置、轨迹、模拟的人工批注和实际生成的模型反馈、题目、逐题结果与总表，写成 <code>codex_handoff.md</code>。实跑到此为止。要知道修改后的系统能不能通过，得把旧输出换成新系统的运行结果。</p>
      <p>我会先问，委托里漏写了要求，写清了却时灵时不灵，还是实现或记录出了问题？如果不同部门对「净收入」本来就有不同口径，修提示词也许修错了地方。Google Cloud 10 月的 Knowledge Catalog 预览方案从脱敏轨迹找缺口，按置信度分流，删除等敏感改动交人审，还能用自备题集验新的业务定义。</p>
      <details class="pv-fold"><summary>再查三处「提高了」，各自数的是什么？</summary>
        <p><b>排队还是交稿。</b> DeepSeek 的 Super-agent 用约 300 条合成消息、约 20 项请求，每组跑五次。消息间隔和模拟工时缩到四分之一，模型调用用真实时间。完整方案完成耗时 p95 为 15.7 分钟，中性提示的单会话为 29.5 分钟。模拟编码只花时间，算不出代码写得好不好。另一个约 37% 是双层方案内部撤去直通后多读的缓存。</p>
        <p><b>限时还是限钱。</b> ProgramBench 初步实验在 172 道筛选题上按经过时间截取产物。单次得分至少 0.95 才计入 Almost@1。多 Agent 与单 Agent 在一小时为 13.59% 和 12.79%，八小时为 30.04% 和 20.39%。各取强配置，没有把两边的总花费拉齐。</p>
        <p><b>偏好还是正确。</b> 同一 V4-Pro 做搜索，Agentic Search 对检索增强搜索胜 536 对、负 159 对、平 174 对。536 ÷ 869 约为 61.7%，平局也在分母中。读者偏好一种回答，不能据此证明它的引文都属实。</p>
        ${refs(src('DS-02/s3-1','消息与工时'),src('DS-17/s3-1','图 10 的截止时间'),src('DS-15/s3-1','表 9 的成对偏好'))}
      </details>
      <p>还有两件事要到现场核。环境里有没有上次留下的答案？验证的是用户正在用的那个实例吗？DeepSeek 的 GUI 复盘中，Agent 见端口 5173 返回 HTTP 200 就报成功，随后又只查了端口 3334；用户实际打开的却是端口 3081，最后由用户自己确认了新主题。</p>
      ${refs(src('OAI-09/s2-1','从试跑到产物'),src('OAI-10/s2-6','冻结输出怎样回放'),src('OAI-10/s2-7','交接到哪一步'),src('Goog-05/s2-1','业务定义与复核'),src('DS-18/s2-3','环境与残留'),src('DS-19/s2-5','实例复盘 0003'))}
    </section>`
  }


  // Real-world transfer is fictional. No original run is overwritten when readers mark a counterfactual.
  const venues={
    cove:{label:'水巷厅',code:'青 2',other:'青 8',wanted:1,data:'111111000111'},
    hill:{label:'远山厅',code:'金 3',other:'金 6',wanted:2,data:'100101011010'},
    cloud:{label:'云台厅',code:'白 5',other:'白 9',wanted:0,data:'011110101111'},
    forest:{label:'松林厅',code:'松 8',other:'松 6',wanted:2,data:'111111111111'}
  }
  const titles=['启程','过桥','入夜','归舟']
  const captionsByRank=['退回补录','只够剪辑','可轮播']
  const newFilm=()=>({reel:'',call:'',flips:[],read:false})
  const theater=()=>({venue:'cove',desks:Object.fromEntries(Object.keys(venues).map(k=>[k,newFilm()]))})
  function deck(v){
    const films=[
      {where:v.code,when:'回看 9 日录像',marks:'111101111111',why:'这是同一台机，但只重判了旧录像。'},
      {where:v.other,when:'12 日开机',marks:'111111111111',why:'这次试放用的是另一台机器，编号是'+v.other+'。'}
    ]
    films.splice(v.wanted,0,{where:v.code,when:'12 日开机',marks:v.data,why:''})
    return films
  }
  function evaluate(m){
    const r=groups(Array.from(m,Number)).rows
    const min=Math.min(...r)
    return {r,level:min>=2?2:min,count:r.reduce((a,b)=>a+b,0)}
  }
  const changeMarks=(m,flips)=>Array.from(m,(b,i)=>flips.includes(i)?(b==='1'?'0':'1'):b).join('')
  const titleOf=i=>titles[Math.floor(i/3)]+'第 '+(i%3+1)+' 回'
  function judgeFilm(v,x){
    if(!x.read)return ''
    if(x.reel===''||x.call==='')return first('还有空项。')+'选一盘记录，给原片定用途，再点格子试改。'
    const chosen=deck(v)[Number(x.reel)]
    const a=evaluate(chosen.marks)
    const b=evaluate(changeMarks(chosen.marks,x.flips))
    const right=Number(x.call)===a.level
    const costs=a.level===2?Math.min(...a.r)-1:a.r.filter(n=>n===a.level).length
    const desired=a.level===2?1:a.level+1
    const changed=desired===b.level
    const fewest=x.flips.length===costs
    const lines=x.flips.map(titleOf).join('、')
    const edges=`每折原来各过 ${a.r.join('、')} 回。${x.flips.length?'试改后各过 '+b.r.join('、')+' 回。':'还没有改动。'}`
    if(chosen.why){
      return first('这盘不能替本厅这次实放作证。')+chosen.why+'请对放映机编号和试验方式。换盘会清掉这份试改。<p>只看所选的这一盘，'+edges+'这组数没有算进本厅。</p>'
    }
    if(right&&changed&&fewest){
      const because=a.level===2?'要让轮播条件不成立，只要一折低于两回。':'每一折都要达到下一档，光补最顺的一折没有用。'
      return first('这份安排有实放记录作证。')+`<b>${v.label} · ${v.code}　${captionsByRank[a.level]} → ${captionsByRank[b.level]}</b>
        <p>原片 ${a.count}/12。${edges}</p><p>只动 ${costs} 格（${lines}）就跨过一档。${because}这一步只是假设，原片仍按原成绩安排。</p>`
    }
    const reason=!x.flips.length?'还没有提出能改判的变化。':!changed?
      (a.level===b.level?'试改没有改变用途。看看限制整部片的是哪一折。':'改动确实换了用途。再查要求的方向和档数。'):
      !fewest?'方向对了。把改动逐个放回去，哪些可以省掉？':'试改用的格数和方向都合适。'
    const label=right?'原片用途判断可以保留。':'原片用途还要复核。'
    return first(label)+'这是本机的新程序实放。'+(right?'':'从最少通过的那一折读起。')+'<p>'+edges+reason+'</p>'
  }
  function chooseFilm(s,k,v){
    if(k==='venue'){s.venue=v;return}
    const d=s.desks[s.venue]
    if(k==='reel'){
      if(v===d.reel)return
      Object.assign(d,newFilm(),{reel:v})
      return
    }
    if(k==='check'){d.read=true;return}
    if(k==='call'){if(d.call===v)return;d.call=v}
    if(k.startsWith('try-')&&d.reel!==''){
      const n=Number(k.slice(4))
      d.flips=d.flips.includes(n)?d.flips.filter(i=>i!==n):[...d.flips,n].sort((a,b)=>a-b)
    }
    d.read=false
  }
  const filmOptions=v=>Object.fromEntries([['','选一盘记录'],...deck(v).map((r,i)=>[String(i),`${['甲','乙','丙'][i]} · ${r.where} · ${r.when}`])])
  function paintFilm(s,ui){
    const {get,put,value}=ui,v=venues[s.venue],d=s.desks[s.venue]
    const job=deck(v)[Number(d.reel)]
    value('venue',s.venue)
    const labels=filmOptions(v)
    for(const op of get('reel').options)if(op.textContent!==labels[op.value])op.textContent=labels[op.value]
    value('reel',d.reel)
    value('call',d.call)
    put('where','要验'+v.label+'，放映机「'+v.code+'」。10 日闭馆后换程序。')
    get('film').hidden=d.reel===''
    if(d.reel!==''){
      const m=job.marks,change=changeMarks(m,d.flips)
      for(let i=0;i<12;i++){
        const node=get('try-'+i),flipped=d.flips.includes(i)
        const mark=m[i]==='1'?'✓':'×',after=change[i]==='1'?'✓':'×'
        node.textContent=flipped?mark+'→'+after:mark
        node.dataset.ok=change[i]
        node.setAttribute('aria-pressed',String(flipped))
        node.setAttribute('aria-label',titleOf(i)+'，原片'+(m[i]==='1'?'通过':'未过')+(flipped?'，试改为'+(change[i]==='1'?'通过':'未过'):''))
      }
      put('slice','所选原片 '+evaluate(m).count+'/12。试改 '+d.flips.length+' 格。'+(d.flips.length?d.flips.map(titleOf).join('、')+'。':''))
    }else put('slice','')
    put('judged',judgeFilm(v,d))
  }
  function subtitles(){
    return `<section id="pv-stage">
      <h2>新字幕能在这座厅里轮播吗？</h2>
      <p>光影馆给四折戏换了字幕程序。馆长只认<strong>指定放映机装上新程序后的实放</strong>。每折试三回，字幕齐全、时点正确才算过。别厅的机子和拿新标准重看旧片，各有用处，能证明的是哪件事？</p>
      <p>每折至少过一回，能各挑一条剪成录像。每折至少过两回，才准在本厅轮播。连剪辑都不够就退回补录。按本批最高可用档安排。</p>
      <div class="pv-bench" data-pv-area="film">
        ${field('venue','要去的展厅',Object.fromEntries(Object.entries(venues).map(([id,v])=>[id,v.label])))}
        <p class="pv-mini">同一个月，四座厅都在 10 日闭馆后换好程序。开机记录是当天放映的实况。回看的录像只在原来那天拍过。</p>
        ${slot('where','pv-hint','要验水巷厅，放映机「青 2」。10 日闭馆后换程序。')}
        ${field('reel','拿哪一盘证明',filmOptions(venues.cove))}
        <div id="pv-film" hidden>
          <p class="pv-mini">✓ 过　× 未过。请先读原片。点一格可在副本上翻转结果，箭头左边永远是原片。再点一下还原。</p>
          <div class="pv-table" role="group" aria-label="逐折实放记录与试改">
            <div class="pv-head"><span>折目</span><span>第一回</span><span>第二回</span><span>第三回</span></div>
            ${titles.map((t,i)=>`<div><b>${t}</b>${range(3).map(n=>button('try-'+(i*3+n),'·','pv-cell','aria-pressed="false" aria-label="'+titleOf(i*3+n)+'"')).join('')}</div>`).join('')}
          </div>
          <div id="pv-slice" role="status" class="pv-hint"></div>
        </div>
        ${field('call','原片按哪一档安排',{'':'请选择',2:'可轮播',0:'退回补录',1:'只够剪辑'})}
        <p><b>什么会让你改判？</b> 选盘后，点格子试改。翻转尽量少的格子，让原片升一档。若原本就能轮播，试着恰好降一档。用途栏仍填原片的档数。</p>
        ${row(button('check','核对安排和试改','ft-primary'))}
        ${live('judged')}
        ${again('film','清空四厅试改')}
      </div>
      <p class="ft-note">光影馆、放映机和记录均为虚构。每厅独立，切换展厅保留各自的试改。换一盘会清掉本厅意见，退回一步能找回。用途只按这批小样和馆方规定判断。</p>
      <p>下次有人递来一张满分表，可以带一份故意少一页的坏稿，再带一份换了措辞的好稿。请对方当面重判，指出哪次测到了读者会拿到的那一版。</p>
      ${refs(self('experiment','回到印刷室'),self('pv-three','再排一次十二格'),self('sec-6-5','把失误留成下一道题'))}
    </section>`
  }

  function mount(host){
    const fields=new Map([...host.querySelectorAll('[id^="pv-"]')].map(el=>[el.id,el]))
    const get=k=>fields.get(key(k))
    const ui={get,
      put(k,html){const e=get(k);if(e.innerHTML!==html)e.innerHTML=html},
      value(k,v){const node=get(k);if(node.value!==v)node.value=v}
    }
    function focus(node,center=false){
      if(!node||node.disabled||node.closest('[hidden]'))return
      if(node!==host.ownerDocument.activeElement)node.focus({preventScroll:true})
      const r=node.getBoundingClientRect()
      if(center||r.top<110||r.bottom>window.innerHeight-16)node.scrollIntoView({block:'center',inline:'nearest'})
    }
    const lead={allow:'receipt',refuse:'receipt',replay:'batch',draw:'limits',fresh:'inspect',freeze:'inspect',check:'judged'}
    const panels=[
      [['print','samples'],issue,updateIssue,paintIssue,{print:'shape',samples:'volume'}],
      [['trials'],tries,exchange,paintTries,{trials:'mark-0'}],
      [['limit'],limitState,applyLimit,paintLimit,{limit:'tolerance'}],
      [['roll'],roll,editRoll,paintRoll,{roll:'fix-0'}],
      [['film'],theater,chooseFilm,paintFilm,{film:'venue'}]
    ]
    for(const [ids,init,act,paint,homes] of panels){
      const stack=[]
      let state=init()
      const update=()=>{
        paint(state,ui)
        for(const name of ids)get(name+'-undo').disabled=!stack.length
      }
      const handle=e=>{
        const el=e.target.closest('[data-pv]')
        if(!el||!e.currentTarget.contains(el)||el.disabled||el.closest('[hidden]'))return
        const k=el.dataset.pv,field=el.matches('select,input')
        if(e.type!==(el.matches('select')?'change':el.matches('input')?'input':'click'))return
        if(el.matches('select')&&el.selectedIndex<0){update();return}
        const home=homes[e.currentTarget.dataset.pvArea]
        if(k.endsWith('-undo')){
          const previous=stack.pop()
          if(previous){state=previous.state;update();focus(get(previous.k),true)}
          return
        }
        if(k.endsWith('-reset')){
          state=init()
          stack.length=0
          update()
          focus(get(home),true)
          return
        }
        const next=clone(state)
        act(next,k,el.value)
        if(!equal(state,next)){
          stack.push({k,state})
          state=next
          update()
        }
        if(field){
          if(host.ownerDocument.activeElement===el)focus(el)
        }else if(lead[k])focus(get(lead[k]).querySelector('.pv-first'),true)
        else focus(el)
      }
      for(const panel of host.querySelectorAll('[data-pv-area]')){
        if(!ids.includes(panel.dataset.pvArea))continue
        for(const ev of ['click','input','change'])panel.addEventListener(ev,handle)
      }
      update()
    }
  }
  window.studyFeatures['0-6']={
    title:'这张满分表，能拦住一份错稿吗？',menu,
    render(){return printPage()+repeats()+margin()+outside()+subtitles()},
    mount
  }
})()

