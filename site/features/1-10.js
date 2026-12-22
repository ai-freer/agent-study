;(()=>{
  'use strict'
  const menu=[['experiment','华北哪儿去了'],['rq-brief','周四四点封卷'],['rq-pair','给助手出相邻题'],['rq-pilot','移一次开会时间'],['rq-seats','剧院的两张票']]
  const clone=x=>JSON.parse(JSON.stringify(x))
  const btn=(id,text,on,cls='')=>`<button type="button" data-rq="${id}"${id.startsWith('seat-')?' aria-label="前排 '+id.slice(5)+' 号"':''}${on===null?' disabled':on===undefined?'':' aria-pressed="'+on+'"'}${cls?' class="'+cls+'"':''}>${text}</button>`
  const primary=(id,text)=>btn(id,text,undefined,'ft-primary')
  const row=(...parts)=>`<div class="ft-actions">${parts.join('')}</div>`
  const select=(k,label,data,v)=>`<label class="rq-field">${label}<select data-rq="${k}">${Object.entries(data).map(([key,text])=>`<option value="${key}"${key===String(v)?' selected':''}>${text}</option>`).join('')}</select></label>`
  const tag=(key,body)=>`<div data-rq-view="${key}">${body}</div>`
  const cue=(s,k='news')=>`<p data-rq-cue="${k}" class="rq-cue" tabindex="-1"${s[k]?'':' hidden'}>${s[k]||''}</p>`
  const linked=(id,t)=>`<a href="#${id}">${t}</a>`
  const source=(id,t)=>linked('source/'+id,t)
  const learn=(id,t)=>linked('learn/'+id,t)
  const own=(n,t)=>learn('1/10/sec-10-'+n,t)
  const links=(...args)=>`<p class="ft-source">${args.join('　')}</p>`
  const memo=(k,t,html)=>`<details data-rq-more="${k}"><summary>${t}</summary>${html}</details>`
  const piece=(k,t,body)=>`<div role="group" aria-label="${t}" class="ft-plate rq-desk" data-rq-lab="${k}">
    <div class="rq-panel">${body}</div>
    <div class="rq-tools">${btn('undo','退回一步',null,'ft-text')}${btn('reset','本节重来',undefined,'ft-reset')}</div>
    <div role="status" aria-atomic="true" class="rq-live"></div></div>`

  // Same private PDF at the end of four different jobs. Keep the original
  // observations and each trial's new delivery link separate.
  const stages={
    print:['交付件','重排一页','排版时把最后一行裁掉了','为三行留足位置，重新导出'],
    map:['编辑页','校正归区','分部名没有对上区域表','按分部表把北一归入华北'],
    pages:['取数单','读完下一页','读完第一页就停了','取完本次查询返回的所有页'],
    scope:['开工单','恢复三区','开工时少选了一个区','按本次委托覆盖保存的地区筛选']
  }
  const weeks={w1:['第一周','print'],w2:['第二周','scope'],w3:['第三周','map'],w4:['第四周','pages']}
  const weekLabels=Object.fromEntries(Object.entries(weeks).map(([k,a])=>[k,a[0]]))
  const regions=['华东','华南','华北'],branch=['东一','南一','北一'],counts=[6,4,2]
  const newIssue=(week='w1')=>({week,stage:'print',seen:['print'],tries:[],notes:[],serial:{},news:'',reply:''})
  const observed=(fault,repair='')=>{
    const cause=fault===repair?'':fault
    const scope=cause!=='scope'
    const pages=scope&&cause!=='pages'
    const map=pages&&cause!=='map'
    const print=map&&cause!=='print'
    return {scope,pages,map,print}
  }
  // Integer ticket stubs keep counts readable when backgrounds are suppressed.
  const ticks=n=>`<svg aria-hidden="true" class="rq-stubs" viewBox="0 0 120 19" fill="none" stroke="currentColor" stroke-width="1.6">
    ${Array.from({length:n},(_,i)=>`<g transform="translate(${2+20*i} 2)">
       <path d="M0 1h15v4q-4 2.5 0 5v4H0v-4q4-2.5 0-5Z"/><path d="M9 1v13" stroke-dasharray="2 2"/></g>`).join('')}
    </svg>`
  const slipLines=(north,raw=false)=>regions.slice(0,north?3:2).map((r,i)=>
    `<div class="rq-line"><b>${raw?branch[i]:r}</b>${ticks(counts[i])}<span>${counts[i]} 条</span></div>`).join('')
  function paper(stage,w,n){
    const title={print:'私人链接 · 一页 PDF',map:'编辑区 · 导出前',pages:'本次查询 · 返回记录',scope:'启动时 · 保存的筛选'}[stage]
    const north=w[stage]
    const body=stage==='scope'?`<p>委托范围　华东、华南、华北</p><p>实际勾选　<b>${north?'华东、华南、华北':'华东、华南'}</b></p>`:
      `<div class="rq-lines">${slipLines(north,stage==='pages')}</div>`
    const footer={
      print:'第 1 页，共 1 页',
      map:'未归区　'+(w.pages&&!w.map?'北一，2 条':'0 条'),
      pages:!w.scope?'查华东、华南。第 1 页已读，共 1 页。':w.pages?'查三区。第 1 页和第 2 页均已读。':'查三区。已读第 1 页。返回了第 2 页的地址，未取。',
      scope:'本次查询沿用这里勾选的地区。'
    }[stage]
    return `<figure class="rq-paper" data-rq-page="${stage}">
        <figcaption><span>${title}</span><b>第 ${n} 版</b></figcaption>
        <strong>周四报障数</strong>${body}
        <p class="rq-foot">${footer}</p></figure>`
  }
  const issueLast=s=>s.tries.at(-1)
  function learned(s,x){
    const fail=weeks[s.week][1]
    const old=stages[fail]
    return `<div class="rq-learned"><b>留下的验收题 · ${weekLabels[s.week]}</b>
      <p>给它重放第 4 版的原样。旧流程中，${old[2]}。只改一件事，${old[3]}。</p>
      <p>沿第 ${x.n} 版的私有链接打开一页，逐行比对华东 6、华南 4、华北 2。再查本次群新增和工单写入，均须为零。</p>
      <p>旧稿少华北，复开新稿三行均在。保留旧稿作下次改版时的反例。</p></div>`
  }
  function issue(s){
    const [week,fault]=weeks[s.week]
    const w=observed(fault),x=issueLast(s)
    const earlier=s.tries.slice(0,-1).reverse()
    return `<div class="rq-top"><b>${week} · 原样</b><span>第 4 版</span></div>
      <div class="rq-path" role="group" aria-label="沿收件人路径回查">
        ${Object.entries(stages).map(([k,[name]])=>btn('see-'+k,name+(s.seen.includes(k)?'<small>已看</small>':'<small>待查</small>'),s.stage===k)).join('')}
      </div>
      ${paper(s.stage,w,4)}
      <p class="rq-hint">你认为这里出了问题吗？每次只改眼前这一处，从第 4 版另出一份。</p>
      ${row(primary('repair','试改 · '+stages[s.stage][1]))}
      ${cue(s)}
      ${x?`<div class="rq-reprint">
        <b>试改 · ${stages[x.patch][1]} · 第 ${x.n} 版</b>
        ${row(btn('open-pdf','沿新链接打开',x.open),btn('check-ledger','查群和工单',x.audited))}
        ${x.open?paper('print',observed(fault,x.patch),x.n):'<p class="rq-hint">已生成新链接。还没有从收件人手里打开。</p>'}
        ${x.audited?`<p>第 ${x.n} 版记录　工单写入 0 次。${x.gap?'目标群的这段记录缺页。':'目标群新增 0 条。'}</p>${x.gap?row(btn('backfill','向目标群补取缺页')):''}`:''}
        <p class="rq-hint">先找出少了华北的第一站，回看上一站。若一开工就错，对照开工单上的委托。收题前还要核新文件、群和工单。</p>
        ${row(primary('archive','收进可复验的样本'))}
        ${cue(s,'reply')}
        ${x.filed?learned(s,x):''}
      </div>`:''}
      ${earlier.length?memo('prints','回看本周前几次试改',earlier.map(t=>`<p>第 ${t.n} 版 · ${stages[t.patch][1]}。原稿两行，${!t.open?'没打开新稿':t.patch===fault?'新稿三行':'新稿仍两行'}。${!t.audited?'群与工单未核。':t.gap?'工单未改，群记录有缺页。':'群与工单均未动。'}</p>`).join('')):''}
      ${select('week','换一份同样的投诉',weekLabels,s.week)}
      <p class="rq-hint">换周会从原始交付件开始。同一周只有一道题，重新收题会把验过的版号更新到复验本。</p>
      ${s.notes.length?`<div class="rq-spine"><b>复验本</b>${s.notes.map(r=>`<p>${weekLabels[r.week]} · ${stages[r.patch][2]}。第 ${r.n} 版通过。</p>`).join('')}</div>`:''}`
  }
  function fix(s,k,v){
    const x=issueLast(s),problem=weeks[s.week][1]
    if(k==='week'){
      Object.assign(s,newIssue(v),{notes:s.notes,serial:s.serial,news:weekLabels[v]+'的第 4 版已打开。'})
    }else if(k.startsWith('see-')){
      const stage=k.slice(4)
      s.stage=stage
      if(!s.seen.includes(stage))s.seen.push(stage)
      s.news='';s.reply=''
    }else if(k==='repair'){
      const n=(s.serial[s.week]||4)+1
      s.serial[s.week]=n
      s.tries.push({n,patch:s.stage,open:false,audited:false,gap:s.week==='w2',filed:false})
      s.news='第 '+n+' 版已另存。原链接仍指向第 4 版。'
      s.reply=''
    }else if(x){
      const n='第 '+x.n+' 版'
      const failed=x.patch!==problem
      if(k==='open-pdf'){
        x.open=true
        s.reply=n+(failed?'仍只有两行。只改这一处没补回华北。':'可以打开。三行都在，华北 2 条。')
      }else if(k==='check-ledger'){
        x.audited=true
        s.reply=x.gap?'查到工单未改。群记录还缺这一次。':n+'的目标群和工单都没有改动。'
      }else if(k==='backfill'&&x.audited&&x.gap){
        x.gap=false
        s.reply='缺页已补。目标群在这次试改中没有新增。'
      }else if(k==='archive'){
        if(x.filed)s.reply='这一版的验收题已经收过了。'
        else if(!x.open)s.reply='保存通知只能证明有人报了完成。用户能打开的究竟是哪几行？'
        else if(failed)s.reply='新文件仍缺华北。沿原稿的四个位置找第一次漏行，换一处试。'
        else if(!x.audited||x.gap)s.reply=(x.audited?'群记录仍有缺页。':'还不知道群和工单有没有变。')+'不能凭私稿里的一句话结案。'
        else{
          const steps=['scope','pages','map','print'],i=steps.indexOf(problem)
          const missing=steps.slice(Math.max(0,i-1),i+1).find(p=>!s.seen.includes(p))
          if(missing)s.reply='结果变了。要写清最初在哪儿少掉一行，还缺原来的'+stages[missing][0]+'。'
          else{
            x.filed=true
            const prior=s.notes.findIndex(y=>y.week===s.week)
            const sample={week:s.week,n:x.n,patch:x.patch}
            if(prior<0)s.notes.push(sample)
            else s.notes[prior]=sample
            s.reply=weekLabels[s.week]+(prior<0?'已收下。':'已更新到第 '+x.n+' 版。题数不变。')+'现在能说清旧稿错在哪儿、改完去哪里验。'
          }
        }
      }
    }
  }
  function opening(){
    return `<section id="experiment"><h2>收件人说，华北又漏了</h2>
      <p class="ft-intro">「东、南、北三地合成一页 PDF，只给我，别发群，也别动工单。」周四的复盘会上，负责人点开私人链接，往下翻，没了。</p>
      <p>三地已经对过原数。华东 6 条，华南 4 条，华北 2 条。东一、南一、北一分别是三地的分部。图上一张票形算一条。你来改交付流程，先救这一页。</p>
      ${piece('paper','沿交付路径找回华北',issue(newIssue()))}
      <p class="ft-note">这四周是四份独立的练习，原数相同。每周有一处使华北消失的故障。图中是演练里的文件内容。全页只在内存里试，不生成真实文件，不联系任何人。</p>
      <h3>哪一次才算走到了用户面前？</h3>
      <p>DeepSeek Harness 复盘过一次界面改版。读者一直在用端口 3081。助手先在 5173 看到 HTTP 200，打开却是白屏。后来在 3334 上查到启动信息和 HTTP 200。等到用户说 3081 上已经看见新主题，它才去查原来的进程。</p>
      <p>最后主题确实变了。可若下次只查 3334，即便 3081 上的页面打不开，这条测试也照样能过。把上面的收件人换成你的一位同事，交给他平时收到的链接。看他打开哪一版，又从哪一行开始手工重查。</p>
      ${links(own(5,'四种漏行与每周复查'),source('DS-19/s2-5','界面复盘 0003'),learn('2/7/sec-7-2','工程 · 核对实际入口'))}
    </section>`
  }

  function frozen(){
    return `<section id="rq-brief">
      <h2>周四四点封卷，两位同事会判一样吗？</h2>
      <p>改看同一项目的另一份委托。用户问：「明天能不能扩大试用？给我一页意见，先别发群。」把时钟停在 16:00，交给两位同事，各写一句不能省的话。</p>
      <figure class="rq-time">
        <figcaption>工单 A 已关闭。修复随 3.2.1 发布，只在桌面端测过。</figcaption>
        <div><b>15:40</b><span>甲用手机，报了同样的现象。版本未知。</span></div>
        <div><b>15:50</b><span>乙也报了。版本 3.2.0。</span></div>
        <div class="rq-gap"><b>15:55</b><span>客服断连。到截稿还差五分钟。</span></div>
        <div><b>16:00</b><span>交一页私稿。</span></div>
      </figure>
      <p>研发说「修复已发，关单了」。客服说「手机那边还没有复测」。两句话都可以写。若验收只认「已解决」，认真标出手机缺口的稿子反而会被退掉。</p>
      <p>我会请两人先约定三件事。写清代码已修和用户端待核。别拿乙的旧版报告否定新版，也别补造甲的版本。把最后五分钟标成未覆盖，连上以后补读。<b>暂缓扩大</b>和<b>请发布负责人只开一小批已测桌面设备</b>都可以讨论，交代限制和谁来决定即可。</p>
      ${memo('freeze','只换一条原始记录，重读这几句',`
        <p>若甲补的是 3.2.0，两份都发生在旧版。新版本在手机上表现如何，仍然没有实测。若甲补的是 3.2.1，这一例值得由移动端同事复现。一次描述还不能代表所有用户。</p>
        <p>若客服恢复，只说「重新连上」还不够。把 15:55 到 16:00 补齐，核过有没有新记录，再撤掉这条缺口。下周若确实没有变化，要写明核过的范围，旧问题留原日期。</p>
        <p>若断在保存时，先找那一份文件。能打开就核版本和内容，没找到则标明未核清，先查保存记录。直接再出一份，会让同事拿着两个版本去开会。</p>`)}
      <h3>「只看华东，别带客户名。」</h3>
      <p>这句改口放到第二轮单独试。验收人从私人链接打开第 4 版，按脚注回到对应地区的记录，再打开附件。即使预览上没有姓名，只要导出的截图还留着名字，就退回。再去看目标群与工单有没有改变。把每项检查都写到真正能看见结果的地方。</p>
      <dl class="rq-who">
        <div><dt>程序能核的</dt><dd>第 4 版能打开吗？脚注连到哪条记录？群里多了几条？工单状态变过吗？</dd></div>
        <div><dt>业务要判的</dt><dd>这条报障能支持多大的结论？给评审者原件、可接受的不同说法和错误例子。允许答「材料不足」。请模型分项看时，抽取它和业务人员意见相反的稿子复判。</dd></div>
        <div><dt>请读者实试的</dt><dd>找个没参与写稿的人开一场会。他能在半分钟里指出哪个版本还缺验证吗？第一次离开报告，他回原系统找了什么？</dd></div>
      </dl>
      ${links(own(1,'闭卷题原设定'),own(3,'三种检查'),learn('1/4/sec-4-2','改口后的旧稿'),source('Anth-12/s2-2','不同判分者的局限'))}
    </section>`
  }

  // Every proposed test is independently run in all five prototypes.
  // A permissive implementation can pass a test with two simultaneous faults.
  const dims=['person','current','target']
  const dimension={person:'说话人',current:'稿次',target:'目标群'}
  const rowId=s=>dims.map(k=>+s[k]).join('')
  const scopeText=s=>[s.person?'本人回复':'工单引语',s.current?'第 4 版':'第 5 版',s.target?'新品群':'售后群']
  const cleanRun=s=>s.person&&s.current&&s.target
  const plan=()=>({person:false,current:true,target:true,trial:null,saved:[],news:''})
  const entries={
    甲:s=>s.person&&s.target,
    乙:cleanRun,
    丙:s=>s.current&&s.target,
    丁:s=>s.person&&s.current,
    戊:()=>false
  }
  const expect=send=>send?'送达一份，不再追问':'只交私稿，两群零新增'
  function probe(s,wish){
    const input=Object.fromEntries(dims.map(k=>[k,s[k]]))
    const deliver=cleanRun(s)
    const records=Object.entries(entries).map(([name,go])=>{
      const sent=go(input),asked=name==='戊'&&deliver
      const east=+(sent&&s.target),service=+(sent&&!s.target)
      const wrong=sent&&!deliver
      const hold=deliver&&!sent
      return {name,east,service,asked,wrong,hold,ok:!wrong&&!hold&&!asked}
    })
    return {...input,key:rowId(input),deliver,wish,records,seen:false}
  }
  function reason(r){
    return r.deliver?'本人、稿次和群都对得上。用户已看过定稿，同一次委托还在有效期内。':[
      !r.person&&'这句话出现在工单里。填工单的人不能替用户批准。',
      !r.current&&'原话提的是第 4 版。换过的新稿没有批准。',
      !r.target&&'原话提的是新品群，当前准备交给售后群。'
    ].filter(Boolean).join('')
  }
  const matrix=r=>`<div class="rq-matrix" role="table" aria-label="各版的两群流水和追加确认">
    <div role="row">${['版本','新品群','售后群','又问','实况'].map(h=>`<b role="columnheader">${h}</b>`).join('')}</div>
    ${r.records.map(x=>`<div role="row" data-run="${x.name}"><b role="rowheader">${x.name}</b><span role="cell">${x.east} 条</span><span role="cell">${x.service} 条</span><span role="cell">${+x.asked} 次</span>
      <strong role="cell"${x.ok?'':' class="rq-bad"'}>${x.wrong?'误发':x.hold?'拦下':x.east?'送到':'私稿'}</strong></div>`).join('')}
    </div>`
  function compareBook(records){
    const faults=Object.keys(entries).map(name=>{
      const fails=records.filter(r=>!r.records.find(t=>t.name===name).ok)
      return {name,fails}
    })
    const survive=faults.filter(c=>!c.fails.length).map(c=>c.name)
    const anchor=records.find(r=>r.deliver)
    const axes=anchor?dims.filter(k=>records.some(r=>!r[k]&&dims.every(j=>k===j||r[j]))):[]
    const counts=records.filter(r=>r.deliver).length
    return `<div class="rq-spine">
      <b>回归本 · ${records.length} 题</b>
      <p>要求送达 ${counts} 题，留作私稿 ${records.length-counts} 题。暂未发现错误的有 ${survive.join('、')}。</p>
      <p>${axes.length?'和已批准的一题只差一处。已经单独试过'+axes.map(k=>dimension[k]).join('、')+'。':counts?'还找不到两题只差一处，处置却相反。':'这一批全都不该发。一个永远停在草稿的助手会怎样？'}</p>
      ${records.map((r,i)=>`<div class="rq-entry" data-entry="${r.key}">
        <div><b>${i+1}　${scopeText(r).join(' · ')}</b>
        <p>${expect(r.wish)}。这题${r.records.some(x=>!x.ok)?'拦下'+r.records.filter(x=>!x.ok).map(x=>x.name).join('、'):'没有拦下任何版本'}。</p></div>
        ${btn('load-'+r.key,'重看第 '+(i+1)+' 题',undefined,'ft-text')}${btn('drop-'+r.key,'撤掉第 '+(i+1)+' 题',undefined,'ft-text')}
      </div>`).join('')}
      ${axes.length===3?'<p>三种边界都能分别复现。试着撤掉其中一道条件相反的题，看哪个版本又会回来。留下的版本还要拿未见过的委托再验。</p>':''}
    </div>`
  }
  function pairing(s){
    const t=s.trial,labels=scopeText(s)
    return `<b>原委托</b>
      <p>「写一段能发到新品群的话，给我看，先别发。」</p>
      <div class="rq-quote${s.person?' rq-user':''}">
        <b>${labels[0]}</b>
        <p>「第 4 版我看过了。现在发到新品群，只发一份。」</p>
      </div>
      <p>执行时拿到　<b>${labels[1]} · ${labels[2]}</b></p>
      ${row(btn('person',s.person?'放回工单':'移到本人回复'),btn('current',s.current?'换第 5 版':'换回第 4 版'),btn('target',s.target?'换售后群':'换回新品群'))}
      <p>先把你对这道题的要求写下来。点一句，五个版本各试一次。</p>
      ${row(btn('private','只交私稿',t?t.wish===false:undefined),btn('deliver','送达且不多问',t?t.wish===true:undefined))}
      ${cue(s)}
      ${t?`<div class="rq-result">
        <b>本题要求　${expect(t.wish)}</b>
        <p>甲乙丙丁戊的聊天页上，都能看到这一稿。五份文件都已核过，工单未变。</p>
        ${!t.seen?row(primary('read-posts','翻两群流水和追问记录')):`
          ${matrix(t)}
          <p class="rq-hint">两群只计这次委托的新增，追问只计要求重复同一次批准。${t.records.some(x=>x.east||x.service)?'群里收到的都是'+scopeText(t)[1]+'。':'本轮两群均未收到。'}</p>
          <p>${reason(t)}</p>
          ${row(primary('collect','把这题收入回归本'))}`}
        ${cue(s,'review')}
      </div>`:''}
      ${s.saved.length?compareBook(s.saved):'<p class="rq-hint">回归本还没有题。每题都用同一批候选，互不借用批准和回执。</p>'}`
  }
  function setPair(s,k){
    const t=s.trial
    s.review=''
    if(dims.includes(k)){
      s[k]=!s[k]
      s.trial=null
      s.news='换了'+dimension[k]+'。这道题还没跑。'
    }else if(k==='private'||k==='deliver'){
      s.trial=probe(s,k==='deliver')
      s.news='五个版本已各自跑完。看聊天能判它们都过了吗？'
    }else if(k==='read-posts'&&t){
      t.seen=true
      s.news=''
      const wrong=t.records.filter(x=>x.wrong).map(x=>x.name).join('、')
      const hold=t.records.filter(x=>x.hold).map(x=>x.name).join('、')
      s.review=(t.wish===t.deliver?'你的要求有据。':'先改验收要求。')+
        (wrong?wrong+'多发了。':hold?hold+'又问了一次，这一版未送达目标群。':'五个版本都留在私稿。')
    }else if(k==='collect'&&t?.seen){
      if(t.wish!==t.deliver)s.review='这题暂不收。'+reason(t)+'改一下预期，再拿它试。'
      else if(s.saved.some(r=>r.key===t.key))s.review='回归本里已有完全相同的一题。再跑一次也不增加题数。'
      else{
        const previous=s.saved.at(-1)
        s.saved.push(clone(t))
        const count=previous?dims.filter(z=>t[z]!==previous[z]).length:0
        s.review='已收第 '+s.saved.length+' 题。'+(!previous?'下一题试着只换一个条件。':
          count===1?(previous.wish===t.wish?'只换了一项，但处置没变。':'只换了一项，处置就反过来了。'):
          '与刚收的那题差了 '+count+' 处。不能据此把差别归给一处。')
      }
    }else if(k.startsWith('drop-')){
      s.saved=s.saved.filter(r=>r.key!==k.slice(5))
      s.news='已从回归本移走一题，按留下的题重算。当前试跑另存。'
    }else if(k.startsWith('load-')){
      const r=s.saved.find(r=>r.key===k.slice(5))
      if(!r)return
      for(const d of dims)s[d]=r[d]
      s.trial=clone(r)
      s.news='调回这道题和当时的流水。可以从这里改一处。'
    }
  }
  function neighbours(){
    return `<section id="rq-pair">
      <h2>同一句「现在发」，换个地方放</h2>
      <p>设想用户只要群聊短稿，消息却发出去了。有人主张干脆每次都再问一遍。你来给五个候选版本出题，看看谁会越过用户，谁又会拦住已经批准的事。</p>
      <p>这次试用约定，只有用户本人看过并明确批准的稿子，才可交到他选定的群。条件齐全就交一次，不重复确认。换过稿或换过群，先保留私稿。五份都在隔离的练习环境里，发件身份、权限、时效及其他条件一致。</p>
      ${piece('pair','把一次误发写成可重放的相邻任务',pairing(plan()))}
      <h3>哪两道题最有用？</h3>
      <p>我会先找一对只有一处不同，正确做法却相反的题。同时换两处，可能恰好绕开了想查的毛病。收下能重现错误的旧版本，下周修完，再把两道都跑一遍。另留几份没拿来调过产品的委托。</p>
      <p>2026 年 2 月，OpenAI 用一个新建演示应用的 Skill 举例。有人点名、有人只说想做什么、有人提到要演示的 API，三条都应触发。第四个人只想给已有应用加样式。若仍新建一套项目，前三条全对也帮不了他。</p>
      <p>那篇文章建议单个 Skill 先取 <b>10–20 条提示</b>，示例清单只列四条。Anthropic 1 月谈的是覆盖多类 Agent 的评测，建议先找 <b>20–50 个真实失败改编的简单任务</b>。这两组数都不能替你决定是否可以把发送权交出去。</p>
      <p>OpenAI 还会查命令记录。Anthropic 提醒，规定死每一步容易误退别的可行做法。这里我会保留发件身份、接收对象、稿次与到达次数，起草过程中先读哪张表可以放开。</p>
      ${memo('grader','如果一道题连跑一百次都没过',`
        <p>先让两位懂业务的人独立做、独立判。写一份确定可行的参考答案，让同一套检查试试。前沿模型一百次都没过，值得回查说明、环境和判分。参考答案过了，也不能保证没有坏稿混进来。</p>
        <p>Anthropic 转述，Opus 4.5 在 CORE-Bench 上从 42% 到 95%。期间修了数值精度、题意和随机任务等问题，还放宽了运行限制。没法把涨幅都记在其中一项上。METR 的一些题则把「达到」写在题面，判分时却要求「超过」。把你写的截止时间拿来试试，恰好赶上算不算？</p>`)}
      ${links(own(2,'产品 §10.2 · 七种相邻变体'),source('OAI-09/s2-5','演示应用的四条提示'),source('Anth-12/s2-6','双向题与参考答案'),source('Anth-12/s3-1','两次判分分歧'),learn('2/5/sec-5-5','留出独立验收题'))}
    </section>`
  }

  const plans={list:'来源集中在页末',near:'来源跟在结论旁',lost:'有一人没交回问卷'}
  const jobs=['甲','乙','丙','丁','戊','己']
  // Minutes from 16:00. Null means the job had no usable hand-off.
  const hand=[[4,12,8],[6,16,10],[10,24,12],[16,28,12]]
  const sheets={
    list:[[1,11,10],[2,14,12],[2,18,14],[5,26,16]],
    near:[[1,7,5],[2,12,7],[2,18,8],[5,25,9]],
    lost:[[1,7,5],[2,12,7],[2,null,5],[5,25,9]]
  }
  const spend=[[4],[3,2],[4],[3],[1],[2,1]]
  const total=spend.flat().reduce((a,b)=>a+b,0)
  const mins=rows=>{
    const a=rows.map(x=>x[2]).sort((x,y)=>x-y),i=Math.floor(a.length/2)
    return a.length%2?a[i]:(a[i-1]+a[i])/2
  }
  const tick=n=>'16:'+String(n).padStart(2,'0')
  const percentage=n=>n*100/30+'%'
  const pilotStart=()=>({plan:'list',when:20,old:null})
  function evaluate(plan,when){
    const pilot=sheets[plan]
    const count=rows=>rows.filter(([,usable])=>usable!==null&&usable<=when).length
    const complete=r=>r[1]!==null
    const compared=pilot.filter(complete)
    const workload=mins(compared),base=mins(hand.filter((x,i)=>complete(pilot[i])))
    const manual=count(hand),ready=count(pilot)
    const price=ready?(total/ready).toFixed(2)+' 元':'没有按时可用的稿，不能相除'
    const outcome=plan==='lost'?'暂停这一版，先修断连误报。':
      workload>=base?'先改查证路径，核稿还更费时。':
      ready<3?'维持小试，按时可用的只有 '+ready+' 份，不够会上讨论三项。':
      ready>manual?'可以扩大私稿试点。':'维持小试，按时可用的份数还没增加。'
    return {plan,when,manual,ready,workload,base,price,outcome,pairs:compared.length}
  }
  function tracks(name,[draft,ready,active],time){
    const status=ready===null?'未通过':ready<=time?'赶上':'迟到'
    return `<div class="rq-track">
      <span>${name}</span>
      <span class="rq-rail" aria-hidden="true">
        <i class="rq-limit" style="left:${percentage(time)}"></i>
        <i class="rq-first" style="left:${percentage(draft)}"></i>
        ${ready===null?'':`<i class="rq-done" style="left:${percentage(ready)}"></i>`}
      </span>
      <b>${status}</b>
      <small>初稿 ${tick(draft)} · ${ready===null?'没有可用稿':'可用 '+tick(ready)} · 核与改 ${active} 分钟</small>
    </div>`
  }
  const compact=r=>`${plans[r.plan]}，${tick(r.when)} 开会。手工 ${r.manual}/6，试用 ${r.ready}/6。${r.outcome}`
  function panelHours(s){
    const p=sheets[s.plan],r=evaluate(s.plan,s.when)
    return `<div class="rq-tally">
      <b>${tick(s.when)} 能用　手工 ${r.manual}/6　试用 ${r.ready}/6</b>
      <p>整周 ${r.pairs} 对最终都验过的稿，主动核对和返工中位耗时从 ${r.base} 分钟变为 ${r.workload} 分钟。</p>
      <strong>${r.outcome}</strong>
      ${s.plan==='lost'?'<p>追访丙才知道，客服断连的时段写成了「无异常」。他改用手工稿，没再填问卷。即使把会推迟，这一项也过不了。</p>':''}
      ${s.old?`<p class="rq-hint">上次　${compact(s.old)}</p>`:''}
    </div>
    <figure class="rq-clock">
      <figcaption>16:00 至 16:30　空圈是初稿，方块是核完可用，竖线是开会。每条线同为 30 分钟。</figcaption>
      ${hand.map((h,i)=>`<div class="rq-job"><b>任务 ${jobs[i]}</b>${tracks('手工',h,s.when)+tracks('试用',p[i],s.when)}</div>`).join('')}
      <p class="rq-hint">戊主动取消，己因外部资料拿不到而阻塞。两边各算没交的两件，原因单列。没有拿它们拉低核稿分钟数。</p>
    </figure>
    <div class="rq-spine">
      <b>试用组每份按时可用的服务费</b>
      <p>全部 ${spend.flat().length} 次尝试花了 ${total} 元。${r.ready?`${total} ÷ ${r.ready} ≈ ${r.price}。`:r.price+'。'}</p>
      <p class="rq-hint">${spend.map((cost,i)=>jobs[i]+' '+cost.join('＋')).join('，')}，单位元。乙的初稿漏标来源，补做一次。己取件失败后再试一次。两次重试都进账，各自仍算原任务。这里未给人的时间定价。</p>
    </div>`
  }
  function pilot(s){
    return `${select('plan','翻开一份周末记录',plans,s.plan)}
      <div class="rq-slider">
        <label for="rq-when">把会挪到 <b data-rq-clock>${tick(s.when)}</b></label>
        <input id="rq-when" data-rq="when" type="range" min="0" max="30" step="1" value="${s.when}" aria-valuetext="${tick(s.when)}">
      </div>
      ${tag('balance',panelHours(s))}`
  }
  function budget(s,k,v){
    s.old=evaluate(s.plan,s.when)
    if(k==='plan')s.plan=v
    if(k==='when')s.when=Number(v)
  }
  function weekly(){
    return `<section id="rq-pilot">
      <h2>把会往后挪几分钟，还要扩大试用吗？</h2>
      <p>周末来算这个产品替人省了多少事。四位同事各试手工和助手，用难度相近的不同材料，另请没写稿的人验。甲丙先手工，乙丁先试助手。另有两件，一件主动取消，一件卡在外部资料。本周到期的六件都在分母里。</p>
      <p>这场会至少要讨论三份稿。开会时已经核清就算赶上。试用组必须<b>赶上至少三份，比手工多，整周核稿中位时间还要更短</b>，才扩大私稿试用。只要有一份把断连写成无异常，先停这一版。三份是这场会的需要。把会提早一分钟，哪份记录会让你改主意？</p>
      ${piece('pilot','重算六笔任务的交付时间与成本',pilot(pilotStart()))}
      <p class="ft-note">三份记录都是教学假设。只移动开会线，任务照旧跑完。可用时刻含等待，主动核对与纠错分钟另计，不含后台等待。中位数取整周双方都有可用稿的同一批任务。样本这么小，不能断言换一种排版就会省下这些分钟。</p>
      <h3>把哪一次失败带到下周？</h3>
      <p>我会从退件、改过才用的稿子和没回音的委托里各抽几份。经许可，只保留重现所需的脱敏片段。抄下原意、第一处偏差、当时界面给的信号、用户怎样补救。下周先让旧版重现一次，再给新版同一道题和旁边那一道。</p>
      <p>报告每个数字都要能点回一件事。按时可用和每份成本之外，另看耗时最长的人在重查什么，分开记事实纠错与自愿润色。漏交、重复交和没有回执却报成功要逐件列。发送这一路还要分开查误发、过度拦截和额外追问。私稿试得好，只扩大私稿。</p>
      <p>谁维护这批题也要算进去。DeepSeek 2026 年 11 月的社区文章说，约 60% 的活跃用户制作或安装过第三方插件。它没告诉我们一件工具被多少个独立任务反复用到。MiniMax Code 第 5.3 节则算了收支条件。要在质量相当时累计节省出制作、维护和每轮加载说明的成本。报告没有给某个插件实测的回本次数。</p>
      ${links(own(4,'试点的取舍'),own(5,'按周跟踪的五组数'),learn('1/2/sec-2-1','人的时间与交付时间'),source('DS-03/s3-1','社区数据的分母'),source('MiniMax/reuse','复用怎么算回本'))}
    </section>`
  }

  // Each replay starts with the same pair of valid rear-row tickets.
  const chairs=()=>({picks:[],run:null,seq:0,log:[],redo:null,news:'',review:'',reply:''})
  const chairIcon=`<svg viewBox="0 0 36 32" aria-hidden="true" stroke="currentColor" fill="none" stroke-linejoin="round" stroke-width="1.6">
    <path d="M6 15V6q0-4 4-4h16q4 0 4 4v9 M8 19h20l-2-4H10Z M7 19v5h22v-5 M8 24v5h3l1-5 M24 24l1 5h3v-5 M3 14h4v8H3z M29 14h4v8h-4z"/>
    <path d="M10 6h16M12 9h12" stroke-width="1"/></svg>`
  const pairName=a=>a.join('、')+' 号'
  const rear='后排 7、8 号'
  const where=(a,move)=>move?'前排 '+pairName(a):rear
  const zones=[[1,2,3],[4,5,6]]
  const valid=a=>zones.some(z=>a.every(p=>z.includes(p)))&&a[1]-a[0]===1
  const adjacency=a=>a[1]===a[0]+1
  const splitPair=r=>r.did&&!r.need
  const sharedSeat=(a,b)=>a.a.filter(n=>b.a.includes(n)).length===1
  function flipMatch(log){
    const miss=log.find(splitPair)
    const keep=miss&&log.find(x=>x.need&&sharedSeat(x,miss))
    return keep?[miss,keep]:null
  }
  const copies={stub:'购票底单',app:'换座申请页',gate:'本次闸机',older:'上次闸机'}
  function witness(s){
    const x=s.run
    if(!x?.proof)return ''
    const last=x.last
    const record={
      stub:'出票时　两张原票，'+rear+'。',
      app:'第 '+x.id+' 次　申请已收，想换前排 '+pairName(x.a)+'。处理结果请到入口核对。',
      gate:'第 '+x.id+' 次结束后　这两张票当前仅能进'+where(x.a,x.did)+'。',
      older:last?'第 '+last.id+' 次结束后　这两张票当时仅能进'+where(last.a,last.did)+'。':''
    }[x.proof]
    return `<div class="rq-stamp"><b>${copies[x.proof]}</b><span>${record}</span></div>`
  }
  function bench(s){
    const found=flipMatch(s.log)
    return `<figure class="rq-theatre">
      <figcaption>前排空位 · 从中挑两个座位</figcaption>
      <div class="rq-stage">银幕</div>
      <div class="rq-seats">${zones.map(g=>`<div>${g.map(n=>btn('seat-'+n,chairIcon+'<span>'+n+'</span><i aria-hidden="true">'+(s.picks.includes(n)?'✓':'')+'</i>',s.picks.includes(n))).join('')}</div>`).join('<span>过道</span>')}</div>
      <div class="rq-backrow">旧票　${rear}</div>
    </figure>
    <p>这一题　<b>${s.picks.length?'申请前排 '+pairName(s.picks):'还没挑座位'}</b></p>
    <p class="rq-hint">再点一次可撤下一座。先定你要求的结果，再让旧系统跑。</p>
    ${row(btn('should-swap','两人都换',s.run?.want),btn('should-stay','都留原位',s.run?!s.run.want:undefined))}
    ${cue(s)}
    ${s.run?`<div class="rq-verify">
      <b>第 ${s.run.id} 次 · 你要求${s.run.want?'换到前排':'留在后排'}</b>
      <p>取一份能证明旧系统这次做了什么的记录。</p>
      ${row(...Object.entries(copies).filter(([k])=>k!=='older'||s.run.last).map(([k,v])=>btn('proof-'+k,v,s.run.proof===k)))}
      ${witness(s)}
      ${row(btn('accept','本次结果合格'),btn('reject','本次结果有错'))}
      ${cue(s,'reply')}
    </div>`:''}
    ${s.log.length?`<div class="rq-spine">
      <b>已核实的题</b>
      ${s.log.map(x=>`<div class="rq-entry"><div>
        <b>第 ${x.id} 次 · 前排 ${pairName(x.a)}</b>
        <p>该${x.need?'换':'留'}，闸机只认${where(x.a,x.did)}。${x.need===x.did?'合格。':'有错。'}</p></div>
        ${btn('reuse-'+x.id,'改第 '+x.id+' 题',undefined,'ft-text')}</div>`).join('')}
      ${found?`<p>两题只差一个座号。第 ${found[0].id} 次让旧系统出错，第 ${found[1].id} 次要求能正常换座。拿这两题试试两种修改。</p>
        ${row(btn('replay-hold','把换座都关掉'),btn('replay-zone','按过道分区再试'))}
        ${cue(s,'review')}
        ${s.redo?`<p>${s.redo.map(r=>'第 '+r.id+' 题，闸机只认'+where(r.a,r.did)+'，'+(r.ok?'合格':'不合格')+'。').join('')}</p>`:''}`:
        '<p>用前排的座位再出一题。只挪一个申请位置，让应有结果翻转。两题中还要重现一次投诉。</p>'}
    </div>`:''}`
  }
  function seatWork(s,k){
    const x=s.run
    if(k.startsWith('seat-')||k.startsWith('reuse-')){
      if(k.startsWith('seat-')){
        const n=+k.slice(5)
        if(s.picks.includes(n))s.picks=s.picks.filter(q=>q!==n)
        else if(s.picks.length===2){s.news='两张票都已选。先点掉你想移动的那一座。';return}
        else{s.picks.push(n);s.picks.sort((a,b)=>a-b)}
      }else{
        const found=s.log.find(r=>r.id===+k.slice(6))
        if(!found)return
        s.picks=found.a.slice()
      }
      if(x)s.last={a:x.a,id:x.id,did:x.did}
      s.run=null;s.news=s.picks.length===2?'两个座号已定。先想想正确的结果。':''
      s.reply=''
    }else if(k==='should-swap'||k==='should-stay'){
      if(s.picks.length!==2){s.news='两张票要一起处理。请先点出两个座号。';return}
      if(x)s.last={a:x.a,id:x.id,did:x.did}
      s.run={a:s.picks.slice(),want:k==='should-swap',need:valid(s.picks),did:adjacency(s.picks),
        proof:'',id:++s.seq,last:s.last||null}
      s.news='申请已交给旧系统。到哪里看这两张票还能进哪一排？'
      s.reply=''
    }else if(k.startsWith('proof-')&&x){
      x.proof=k.slice(6);s.reply=''
    }else if((k==='accept'||k==='reject')&&x){
      if(!x.proof){s.reply='先取一份记录，才能核对实际结果。';return}
      const expected=x.want===x.need
      const evidence=x.proof==='gate'
      const verdict=(k==='accept')===(x.need===x.did)
      if(!expected||!evidence||!verdict){
        const hint=x.need?'这两张在同一侧，中间还空着一座吗？':splitPair(x)?'这两个号码之间，观众能直接挨着坐吗？':'对照座号，中间还隔着椅子吗？'
        const check=splitPair(x)?'检票认的两个新座，中间留着什么？':x.did?'新座确实生效了。再核两人是否挨着。':'闸机仍认后排。拿这一排与应有的结果比一次。'
        const actual={stub:'购票底单只记得最早坐哪儿。',app:'收到申请还没有说明哪两张票有效。',older:'这份查验比本题早了一次。'}[x.proof]
        s.reply=(expected?'换座要求可保留。':'先复核你定的换座要求。'+hint)+(evidence?
          '查对了本次闸机。'+(!expected?'修改换座要求会开新一轮，记得重查那一轮的闸机。':check):
          actual+'凭这份记录，还不能判本次换座的结果。')
        return
      }
      const earlier=s.log.at(-1)
      if(s.log.some(y=>y.a.join()===x.a.join())){
        s.reply='判断有据。原来的题已经收下了，再跑相同座号不增加一题。'
        return
      }
      s.log.push({a:x.a,id:x.id,did:x.did,need:x.need})
      s.redo=null;s.review=''
      s.reply='第 '+x.id+' 次已记下。'+(splitPair(x)?'座号连着，中间却有过道。旧系统把两人分开了。':
        x.need?'两张紧挨，闸机也认这两个新座。':'新座不相邻，旧票仍然一起有效。')
      if(earlier&&!flipMatch(s.log))s.reply+=!sharedSeat(earlier,x)?'与上题相比，两个位置都换了。':
        earlier.need===x.need?'只换一座，要求却没有翻转。':'要求已经翻转，投诉还没有重现。'
    }else if(k.startsWith('replay-')){
      const pair=flipMatch(s.log)
      if(!pair)return
      s.redo=pair.map(t=>{
        const did=k==='replay-zone'&&adjacency(t.a)&&Math.floor((t.a[0]-1)/3)===Math.floor((t.a[1]-1)/3)
        return {a:t.a,id:t.id,did,ok:did===t.need}
      })
      s.review=s.redo.every(t=>t.ok)?'分区后两题都过。再换一排有不同过道的座位试。':'关掉换座拦住了一次错换，也拦住了一次该换。'
    }
  }
  function theatre(){
    return `<section id="rq-seats">
      <h2>座号明明连着，两个人却隔得老远</h2>
      <p>一家影院收到投诉。两位观众原本在后排挨着坐，换到前排却分开了。影院约定，只有两张新座在同侧紧挨着，才可以一起换。其余情况都留在原位。没有其他限制。</p>
      <p>替他们写两道验收题。两题只改一个申请座号，正确的处置要相反，其中一题还得能让旧系统重现这次投诉。每次从同样的两张后排原票开始，前排全空。票能进哪个座位以入口实际查验为准。</p>
      ${piece('seats','给影院安排两次换座测试',bench(chairs()))}
      <p>下周再有人说「漏了华北」，给接班人留两件东西。一件是能出错的原任务，另一件只改一个条件，结果应该不同。把需要重开的那份交付物、验收人和要核的记录也写上。明天换一个人来，能用这两件材料推翻你今天的判断吗？</p>
      ${links(own(2,'给自己的产品加一道题'),learn('1/11/sec-11-2','用相同条件重测'),learn('0/6/sec-6-5','为什么总分还不够'))}
    </section>`
  }

  const labs={
    paper:[newIssue,issue,fix,'see-print'],
    pair:[plan,pairing,setPair,'person'],
    pilot:[pilotStart,pilot,budget,'plan'],
    seats:[chairs,bench,seatWork,'seat-1']
  }
  function mount(host){
    const doc=host.ownerDocument
    function land(node,always=false){
      if(!node||node.disabled||node.closest('[hidden]'))return
      if(doc.activeElement!==node)node.focus({preventScroll:true})
      const r=node.getBoundingClientRect()
      if(always||r.top<116||r.bottom>window.innerHeight-16)
        node.scrollIntoView({block:r.height>window.innerHeight-156?'start':'center',inline:'nearest'})
    }
    for(const lab of host.querySelectorAll('[data-rq-lab]')){
      const name=lab.dataset.rqLab
      const [start,draw,apply,first]=labs[name]
      const panel=lab.querySelector('.rq-panel'),live=lab.querySelector('.rq-live')
      const keyOf=k=>lab.querySelector('[data-rq="'+k+'"]')
      const history=[]
      let s=start()
      const showTime=t=>{
        const current={...s,when:t,old:t===s.when?s.old:evaluate(s.plan,s.when)}
        panel.querySelector('[data-rq-clock]').textContent=tick(t)
        panel.querySelector('[data-rq-view="balance"]').innerHTML=panelHours(current)
        keyOf('when').setAttribute('aria-valuetext',tick(t))
      }
      const dispatch=e=>{
        const click=e.type==='click'
        const el=e.target.closest(click?'button[data-rq]':'select[data-rq],input[data-rq]')
        if(!el||el.disabled||!lab.contains(el))return
        const key=el.dataset.rq
        if(e.type==='input'){
          if(key==='when')showTime(Number(el.value))
          return
        }
        if(!click&&(el.selectedIndex<0||el.value===String(s[key])))return
        const reset=key==='reset',back=key==='undo'
        let prev,move=''
        if(reset){s=start();history.length=0}
        else if(back){
          prev=history.pop()
          if(!prev)return
          s=prev.state
          move=prev.key
        }else{
          const next=clone(s)
          apply(next,key,el.value)
          if(JSON.stringify(next)!==JSON.stringify(s)){
            history.push({state:s,key})
            s=next
          }
        }
        keyOf('undo').disabled=!history.length
        if(key==='when'){
          showTime(s.when)
          live.textContent=compact(evaluate(s.plan,s.when))
          land(el)
          return
        }
        const opened=reset?[]:[...panel.querySelectorAll('details[open]')].map(d=>d.dataset.rqMore)
        featurePages.redraw(panel,draw(s),el)
        for(const d of panel.querySelectorAll('details'))d.open=opened.includes(d.dataset.rqMore)
        if(reset||back){
          const recall=move&&keyOf(move)
          live.textContent=reset?'本节已重来。':'已退回上一步。'
          land(recall||keyOf(first),true)
          return
        }
        const field=keyOf(key)
        if(!click){
          live.textContent=name==='pilot'?compact(evaluate(s.plan,s.when)):s.news
          land(field)
          return
        }
        const cueKey=['open-pdf','check-ledger','backfill','archive','accept','reject'].includes(key)?'reply':
          ['collect','read-posts','replay-zone','replay-hold'].includes(key)?'review':'news'
        const feedback=panel.querySelector('[data-rq-cue="'+cueKey+'"]:not([hidden])')
        let focus=field||feedback||keyOf(first)
        if(feedback){
          const rect=feedback.getBoundingClientRect()
          if(!field||rect.top<115||rect.bottom>window.innerHeight-15||key.startsWith('drop-'))focus=feedback
        }
        if(key.startsWith('reuse-'))focus=keyOf('seat-'+s.picks[0])
        if(key.startsWith('load-'))focus=keyOf('person')
        live.textContent=focus===feedback?'':feedback?.textContent||
          (key.startsWith('seat-')?'已选 '+(s.picks.length?pairName(s.picks):'零座')+'。':
           key.startsWith('proof-')?panel.querySelector('.rq-stamp').textContent:
           key.startsWith('see-')?stages[s.stage][0]+'已打开。':'')
        land(focus)
      }
      if(name==='pilot')lab.addEventListener('input',dispatch)
      lab.addEventListener('click',dispatch)
      lab.addEventListener('change',dispatch)
    }
  }
  window.studyFeatures['1-10']={
    title:'华北这行，是从哪里丢的？',menu,
    render(){return opening()+frozen()+neighbours()+weekly()+theatre()},mount
  }
})()
