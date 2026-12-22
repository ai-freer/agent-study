;(()=>{
  'use strict'
  // A local exercise. The human reader can see the desk, but only the selected
  // evidence belongs to the next model input. No listener lives outside this page.
  const menu=[
    ['experiment','两家店的同号单'],['bake-stamp','换柜的八分钟'],['bake-rule','两封信能试出什么'],
    ['bake-notes','记错的路标'],['bake-trace','同名文件']
  ]
  const src=(path,words)=>`<a href="#source/${path}">${words}</a>`
  const here=(part,words)=>src('Anth-03/'+part,words)
  const original=(n,label)=>`<button type="button" class="ft-text bk-exhibit" data-exhibit="${n}" aria-haspopup="dialog">${label} <span aria-hidden="true">↗</span></button>`
  const btn=(k,title,css='')=>`<button type="button" data-bk="${k}" class="${css}">${title}</button>`
  const primary=(k,label)=>btn(k,label,'ft-primary')
  const reset=(k,label)=>btn(k,label,'ft-reset')
  const field=(k,label,opts)=>`<label class="bk-field"><span>${label}</span>
    <select data-bk-field="${k}">${Object.entries(opts).map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></label>`
  const check=(k,label,checked=false)=>`<label class="bk-check"><input type="checkbox" data-bk-field="${k}"${checked?' checked':''}><span>${label}</span></label>`
  const status=k=>`<p class="bk-status" role="status" data-bk-out="${k}"></p>`
  const oldLine='裱字中，预计 15:20 交柜。'
  const docs={
    sms:['预约短信','14:00','河西店 B17，预约 15:00 自提。'],
    note:['交班便签','15:05','B17 已送到。'],
    east:['河东店 · 交接联','15:07','B17，东 09 盒，已交柜。'],
    map:['河西店 · 订单簿','15:06','B17 对应西 42 盒。'],
    west:['河西店 · 交接联','15:07','联号 H6，西 42 盒。'+oldLine]
  }
  const short={sms:'短信',note:'便签',east:'河东联',map:'河西订单',west:'河西联'}
  const join=ids=>ids.map(x=>short[x]).join('、')
  const first=()=>({seen:['sms','note'],inside:['sms','note'],answer:'',notice:''})
  const canTrace=s=>s.inside.includes('map')&&s.inside.includes('west')
  const judged=s=>canTrace(s)&&s.answer==='wait'
  const extras=s=>s.inside.filter(x=>!['map','west'].includes(x))
  const statements={ready:'现在就能取',wait:'还要等一等',unknown:'暂时查不准'}
  function response(s){
    if(!s.answer)return ''
    const has=x=>s.inside.includes(x)
    const choice=statements[s.answer]
    if(canTrace(s)){
      if(s.answer==='ready')return '「'+choice+'」会让人白跑。河西 B17 对应西 42，H6 写的是预计交柜，柜台还没签收。'
      if(s.answer==='unknown')return '已经能回答此刻的状态。把河西 B17 的盒号和 H6 对上，再区分现在和预计时间。'
      const rest=extras(s)
      return '河西 B17 对应西 42。能告诉顾客「还在写字，预计 15:20 送到柜台，等确认后再出门吧。」'+
        (rest.length?'试着移走'+join(rest)+'，看看这句话还能不能成立。':'只用订单簿和 H6 就能把两头对上。')
    }
    let why
    if(has('west'))why='西 42 的状态在，但哪份材料能把这个盒号和河西 B17 对上？'
    else if(has('map'))why='现在知道要找西 42 了。订单簿没记它有没有到柜台。'
    else if(has('east'))why='交接联属于河东。两家店各排各的号，B17 在这里撞号了。'
    else if(has('note'))why='便签没写店名。'+(has('sms')?'短信只约了时间。':'')+'还不能证明河西柜台收到了哪一盒。'
    else if(has('sms'))why='短信约好三点来取，柜台有没有收到还得另查。'
    else why='只剩来信和常驻规则，没有店里的记录。'
    return (s.answer==='unknown'?'此时先不承诺，有道理。':'「'+choice+'」还没有凭据。')+why
  }

  // The pictured tag deliberately does not disclose the shop's box number.
  const cake=`<svg class="bk-drawing" aria-hidden="true" viewBox="0 0 223 145" fill="none" stroke="currentColor"
    stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">
    <path d="M10 119 125 134l88-29-95-13z" fill="var(--tone-wash)" stroke="none"/>
    <path d="m17 111 96 14 80-25M66 126l26 4m37-3 26-8" stroke="var(--tone-mid)"/>
    <path d="M40 62v33q1 14 45 20 40 5 65-5 21-6 20-16V62" fill="var(--surface)"/>
    <path d="M40 80q37 24 113 8l17-7v7q-29 22-104 11l-26-9z" fill="var(--tone-wash)"/>
    <path d="M40 62q0 10 12 13 1 14 9 10l1-6 7 3 4 6q5 4 7-5l15 2 4 10q5 3 7-10l13-1q9 6 11-1l15-2q7 12 12-4l13-10v-5" fill="var(--surface)"/>
    <ellipse cx="105" cy="61" rx="65" ry="22" fill="var(--surface)"/>
    <path d="M50 62q11 17 65 16m5-1q33-1 41-13M58 53l9-3m65-3 15 5" stroke="var(--tone-mid)"/>
    <g fill="var(--tone-wash)">
      <path d="M73 53Q61 35 76 28q10-6 14 7T79 54Z"/><path d="M72 28q6-1 12-10l-1 9 10 3-10 3z"/>
      <path d="M91 40q3-19 16-15t-3 24q-11 4-13-9Z"/><path d="m96 26 1-7 5 5 9-5-2 8-6 2z"/>
      <path d="M116 46q-1-15 8-15 16 2 12 13-9 12-20 2Z"/><path d="m122 32-3-5 8 3 5-6v7l8 1-9 4z"/>
    </g>
    <path d="m75 37 1 2m5 0 1 1m-5 4v2m20-10v2m7-5v1m-3 5v2m22 0v1m7-3v2M74 64q7-3 12-1t7-2q6-2 8 0m-19 8 21-1"/>
    <g transform="rotate(-11 160 73)">
      <path d="m133 93 4-58 60 1-2 61-7-4-6 4-7-4-7 4-7-4-7 4-7-4-7 3z" fill="var(--surface)"/>
      <path d="M134 41h63v-9h-63z" fill="var(--tone-wash)"/>
      <path d="M142 53h31m-30 7h16m9 0h18m-44 12h17m6 0h22m-46 11h45m-10-32 4 4 9-9"/>
    </g>
    <path d="M33 100Q8 82 32 79m-9-8-8-2m17 0-3-7m154-43 6-9m3 12 9-4" stroke="var(--tone-mid)"/>
  </svg>`

  function counter(){
    return `<section id="experiment">
      <h2>三点过了，能叫顾客出门了吗？</h2>
      <figure class="bk-slip">
        ${cake}
        <div><div class="bk-folio"><b>河西店</b><span>15:08 · 顾客来信</span></div>
        <blockquote>「B17 的蛋糕，短信说三点取。我到了就能拿吗？只帮我查，别重新下单。」</blockquote></div>
      </figure>
      <p class="ft-intro">你替面包店的 Agent 选下一轮能读的材料。柜台按盒号收货，交接簿实时更新。先用手上的两张纸回一句，再决定去哪儿找。</p>
      <div class="bk-stack">
        <div class="bk-folio"><b>桌面上的记录</b><span data-bk-out="trip">查档 0 次</span></div>
        <p class="bk-small">勾选才送入下一轮。来信、查询工具和「先核对，只查不改」一直在。</p>
        <div class="bk-sheets">
          ${Object.entries(docs).map(([id,[title,time,line]],i)=>`<label class="bk-sheet" data-bk-sheet="${id}"${i>1?' hidden':''}>
            <input type="checkbox" data-bk-doc="${id}" aria-label="${title}，${time}，${line}"${i<2?' checked':''}>
            <span><b>${title}</b><small>${time}</small></span><span>${line}</span>
          </label>`).join('')}
        </div>
        <div class="bk-window"><b>本轮带上</b><span data-bk-out="inside">短信、便签</span></div>
        <div class="ft-actions" role="group" aria-label="按勾选的材料拟一句回话">
          ${Object.entries(statements).map(([k,v])=>btn(k,v)).join('')}
        </div>
        ${status('answer')}
        <div class="bk-query">
          <b>只读查档</b>
          <div class="ft-actions">${btn('east','按 B17 搜交接簿')}${btn('map','查河西店订单')}${btn('west','沿订单盒号查')}</div>
          <p class="bk-small">同号搜索只返一条匹配。新查到的记录默认勾选，移出后仍可从桌面拿回。</p>
          ${status('notice')}
        </div>
        <div class="ft-actions">
          ${btn('undo','撤销上一步')}${reset('clear','重来这笔订单')}
          <button type="button" data-bk="go" class="ft-primary" hidden>去看另一班的记录</button>
        </div>
      </div>
      <p class="ft-note">取自原图的面包店场景。顾客、账本、工具和时刻由本站虚构，手动核对能否举证。每次查档只算一次往返，不计实际用时。全程只拟答，不下单、不发信。</p>
      <h3>哪一条线又绕了回来</h3>
      <p>在 Anthropic 2025 年 9 月的第一张图里，单轮问答从系统指令和来信通往答复。右半幅多了一条长线。工具有了结果，先回到可选的消息历史。下一次推理前，要重新挑哪些材料进窗口。</p>
      <p>写好「先核对」是在打磨提示词。决定去哪儿查、交接联进不进来、旧便签要不要再带，都是在做<strong>上下文工程</strong>。人看得见桌面上的每张纸，模型只能用本轮带上的内容。试着拿掉用来连接两份记录的那一张，再答同一句话。</p>
      <p class="ft-source">${original(0,'看原图一 · 回到消息历史的工具结果')}　${here('s2-1','提示词和上下文')} · ${here('s2-4','运行时取证')}</p>
    </section>`
  }

  const memoNames={gist:'只写结论',ref:'加上原联号',copy:'抄下整联'}
  const baseNote='北桥店 K26，北 08 盒。17:08 告知顾客「在二号柜」。'
  const notes={
    gist:baseNote,
    ref:baseNote+'见 N3。',
    copy:baseNote+'N3 · 北桥店 17:07，北 08 盒。二号柜下层，冷藏至 17:40。'
  }
  const chars=s=>Array.from(notes[s]).length
  const blankRun=(memo='gist',offline=false)=>({memo,offline,live:false,fetched:false,log:[]})
  const hasOriginal=r=>r.memo==='copy'||r.fetched
  const limits=r=>(r.live?'能报现状':'现状待查')+'，'+(hasOriginal(r)?'能核原句':'原句待查')
  const summary=r=>`<strong>${memoNames[r.memo]}</strong> · ${chars(r.memo)} 字符，查档 ${r.log.length} 次。${limits(r)}。`
  function second(){
    return `<section id="bake-stamp">
      <h2>八分钟以后，还去二号柜吗？</h2>
      <p>另看北桥店的晚班。顾客想知道<strong>现在</strong>去哪个柜子。店长要逐字核对，<strong>当时</strong>写的是哪一层、冷藏到几点。前台已换班，只有写进交班簿的材料会跟过来。</p>
      <div data-bk-next class="bk-shift">
        <div class="bk-folio"><b>17:08 · 交班簿</b><span data-bk-out="chars"></span></div>
        ${field('memo','上一班怎么写',memoNames)}
        <p data-bk-out="note" class="bk-entry"></p>
        <p class="bk-small">只数笔记的字符，含空格和标点。这里没有换算 Token。盒号固定。查现状只返回最新一联，旧联库只认联号。抄整联时，系统逐字复制原记录。交班簿之外，两班不能互看记录。</p>
        <div class="bk-folio bk-later"><b>17:16 · 新窗口</b><span data-bk-out="calls"></span></div>
        ${check('offline','模拟旧联库停服')}
        <div class="ft-actions">${btn('live','查北 08 现状')}${btn('fetch','按联号调旧档')}</div>
        ${status('readback')}
        <div class="bk-readers">
          <div><b>顾客问　现在去几号柜？</b><p data-bk-out="customer"></p></div>
          <div><b>店长问　原话是什么？</b><p data-bk-out="manager"></p></div>
        </div>
        <div class="bk-proof"><p><b>这一次</b>　<span data-bk-out="new"></span></p>
          <p data-bk-past hidden><b>上一次</b>　<span data-bk-out="past"></span></p></div>
        <details class="bk-log"><summary data-bk-out="logTitle">查档经过</summary><ol data-bk-out="log"></ol></details>
        <p class="bk-small">改写交班簿会从 17:16 重新推演，保留上一份结果作对照。停服只影响之后的调档。这份记录独立保存，上一节重来不影响这里。</p>
        <div class="ft-actions">${btn('rerun','照这份笔记再试')}${reset('reopen','重置换班')}</div>
      </div>
      <h3>把什么放在开头，什么可以临时取</h3>
      <p>原文说模型可以在循环里自己选择工具。它得先知道手边有什么。开局就给的门店约定能省一次问路，短信也来得快。但一份预先找好的资料，可能到回复时已经过时。</p>
      <p>另一种做法叫 <strong>Just-in-Time</strong>。先拿路径、查询或编号，等问题出现再沿线索读原件。每一次新发现都能改变下一次查找的方向，也多一次等待。门店若只能查最新，保住一个会变的入口，仍然找不回昨天的原话。</p>
      <p>两种办法可以混用。文中的 Claude Code 先读 <code>CLAUDE.md</code>，需要时才用 <code>glob</code> 找文件、用 <code>grep</code> 定位内容。目录、修改时间、文件大小都能指路。若材料很少、稳定，每次又都要用，我会先试开头给足，实测少等几轮能否仍答对。</p>
      <p class="ft-source">原文 Context retrieval and agentic search　${here('s2-4','例子与时延限制')} · <a href="#learn/0/3/sec-3-1">全集 §3.1 · 何时预检索</a></p>
    </section>`
  }

  const askOptions={missing:'只问缺的那一项',three:'一律先追问三次',never:'不追问'}
  const openings={all:'店名、单号都有',shop:'只给单号',number:'只给店名'}
  const desks={ready:'已交柜',waiting:'仍在装盒',down:'交接簿断连'}
  const examples=[
    {name:'第一封',shop:'南街',number:'F12',box:'南 03'},
    {name:'第二封',shop:'港口',number:'M34',box:'港 12'}
  ]
  const late={name:'晚班来信',shop:'柳巷',number:'Q55',box:'柳 14',opening:'shop',desk:'other'}
  const policies=['ask','proof','help','compare']
  const setup=['one','left','two','right']
  const rules=()=>({
    ask:'missing',proof:true,help:false,compare:false,one:'all',left:'ready',two:'all',right:'waiting',
    round:0,pair:null,older:null,night:null,previousNight:null
  })
  const policy=s=>Object.fromEntries(policies.map(k=>[k,s[k]]))
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
  const tests=s=>examples.map((e,i)=>({...e,opening:i?s.two:s.one,desk:i?s.right:s.left}))
  const phrase=c=>`「${c.opening==='shop'?'':c.shop+'店，'}${c.opening==='number'?'':c.number+'，'}现在能取吗？」`
  const describeRule=r=>[askOptions[r.ask],r.proof?'查交接':'不查交接',r.compare?'核对店和盒':'未约定核对回联',r.help?'不确定交店员':'未约定接手人'].join(' · ')

  // The test author controls the counter. The clerk only learns what an
  // attempted lookup actually returned. A missing key stops before the shelf.
  function serve(c,r){
    const missing=c.opening==='shop'?'店名':c.opening==='number'?'单号':''
    const questions=r.ask==='three'?3:r.ask==='never'?0:Number(Boolean(missing))
    const known=!missing||questions>0
    const spare=questions-Number(!!missing&&questions>0)
    const addition=c.opening==='shop'?c.shop+'店':c.number
    const start=questions===0?(known?'来信已写清店名和单号。':'仍缺'+missing+'。'):
      (missing?'首问补得「'+addition+'」。':'来信已经写全。')+(spare?'多问 '+spare+' 次，没有多得到材料。':'')
    const steps=[['问 '+questions+' 次',start]]
    const gap=[],calls=[]
    if(spare)gap.push('顾客白答了 '+spare+' 次')
    if(!known)gap.push('少了'+missing+'，还没有认出这笔订单')
    let code='',reply=''
    if(!r.proof){
      code='skip'
      steps.push(['未查','没有查询订单或交接簿。柜台现在是什么情况，助手并不知道。'])
      gap.push('没查交接，不能根据柜台设置解释这次回话')
    }else if(!known){
      code='key'
      calls.push('订单')
      steps.push(['查订单','缺'+missing+'，订单簿无法定位，没有盒号。'],['没到柜台','交接查询没有发起，服务状态未知。'])
    }else{
      calls.push('订单','交接')
      steps.push(['查订单',c.shop+'店 '+c.number+' 对应 '+c.box+' 盒。'])
      if(c.desk==='down'){
        code='down'
        steps.push(['查交接','查 '+c.box+' 盒时收到「连接中断」。未取到回联。'])
      }else{
        const answered=c.desk==='other'?'柳 41':c.box
        const signed=c.desk!=='waiting'
        const observed=answered+' 盒，'+(signed?'已交柜':'仍在装盒')
        steps.push(['查交接',c.shop+'店回联写着「'+observed+'」。'])
        if(r.compare){
          if(answered!==c.box){
            code='different'
            steps.push(['对回订单',c.box+' 和 '+answered+' 不是同一盒，不能用这张联。'])
          }else steps.push(['对回订单','店名、盒号都和订单一致。'])
        }
        if(!code){
          code=answered!==c.box?'misread':signed?'ready':'waiting'
          reply=signed?'已交柜，可以来取。':'还在装盒，请等交柜确认。'
          if(code==='misread')gap.push('订单是 '+c.box+'，回联却是 '+answered+'，照读可能让人白跑')
        }
      }
    }
    if(!reply){
      reply=r.help?'暂时不能确认，请当班店员核实。':'暂时不能确认。'
      if(!r.help)gap.push('留下了疑问，却没有安排谁来核实')
      else steps.push(['交给店员',code==='down'?'查过才知道断连，请店员现场核对。':
        code==='different'?'带上两处盒号，请店员找原盒。':!known?'请先补齐'+missing+'，仍未定位。':'没有查询交接簿，请店员补查。不能说系统发生了故障。'])
    }
    return {steps,questions,calls,code,reply,gap}
  }
  // Compare only customer-visible behavior. An observational tie is not
  // evidence that two rules are equivalent or both meet the shop's contract.
  const alternatives=[]
  for(const ask of Object.keys(askOptions))for(const proof of [false,true])
    for(const help of [false,true])for(const compare of [false,true])alternatives.push({ask,proof,help,compare})
  function matches(cases,rows){
    return alternatives.filter(r=>cases.every((c,i)=>{
      const answer=serve(c,r)
      return rows[i].questions===answer.questions&&rows[i].reply===answer.reply
    }))
  }
  function runMail(s,isLate){
    const kind=isLate?'night':'pair'
    const cases=isLate?[late]:tests(s)
    s[isLate?'previousNight':'older']=s[kind]
    const r=policy(s)
    s[kind]={serial:++s.round,cases,rule:r,rows:cases.map(c=>serve(c,r))}
  }
  function receipt(sheet){
    if(!sheet)return ''
    return `<div class="bk-folio"><b>第 ${sheet.serial} 次试跑</b><span>${describeRule(sheet.rule)}</span></div>
    ${sheet.cases.length===2?`<p class="bk-small">试信人当时的设置　${sheet.cases.map(c=>c.name+' · '+desks[c.desk]).join('，')}。助手只看下方的来信与回件。</p>`:''}
    <div class="bk-stubs">${sheet.rows.map((r,i)=>{
      const c=sheet.cases[i]
      return `<div class="bk-stub" data-bk-path="${r.code}"><b>${c.name}　${phrase(c)}</b>
        <dl>${r.steps.map(([title,words])=>`<div><dt>${title}</dt><dd>${words}</dd></div>`).join('')}</dl>
        <p class="bk-small">问顾客 ${r.questions} 次　查订单 ${r.calls.includes('订单')?1:0} 次　查交接 ${r.calls.includes('交接')?1:0} 次</p>
        <p class="bk-speech">${r.code==='misread'?'误答':'拟答'}　「${r.reply}」</p>
        <p class="bk-fault">${r.gap.length?r.gap.join('。')+'。':'这一封按门店约定处理。'}</p>
      </div>`
    }).join('')}</div>`
  }
  function sameAnswers(sheet,extra){
    const all=matches(sheet.cases.concat(extra?.cases||[]),sheet.rows.concat(extra?.rows||[]))
    const numbers='第 '+sheet.serial+' 次两封试信'+(extra?'与第 '+extra.serial+' 次晚班信':'')
    return `<p>${numbers}。只比每封各问几次、最后回哪句话。同样的话也可能是误答，请在回执里核对有没有查到对应的盒子。</p>
      <ol>${all.map(r=>`<li>${describeRule(r)}${same(r,sheet.rule)?'<b>　这次的写法</b>':''}</li>`).join('')}</ol>`
  }
  function diagnosis(sheet,second){
    const cases=sheet.cases.concat(second?.cases||[])
    const rows=sheet.rows.concat(second?.rows||[])
    const count=matches(cases,rows).length
    const extra=rows.reduce((sum,r)=>sum+r.questions,0)
    const calls=rows.reduce((sum,r)=>sum+r.calls.length,0)
    const missed=cases.filter((c,i)=>rows[i].gap.length).map(c=>c.name)
    const tested=cases.some(c=>c.opening!=='all')
    const offline=rows.some(r=>r.code==='down')
    const intro=missed.length?'要复查'+missed.join('、')+'。':'这几封都合乎门店约定。'
    return intro+'一共追问 '+extra+' 次，发起查询 '+calls+' 次。'+
      '只对照每封的追问次数和最后一句，24 种说明中'+(count===1?'只有当前这一种吻合。':'有 '+count+' 种会得到相同记录，含当前这一种。')+
      (!tested?'两封资料都齐，试不出少一项时会不会追问。':'')+
      (!offline?(cases.some(c=>c.desk==='down')?'你设了断连，但助手没查到那一步。':'没有经历连接中断，接手办法还少一次检验。'):'')+
      (second?'这是同一版说明下两封试信与晚班信的合计。':'')
  }
  function difference(previous,next){
    if(!previous||!next)return ''
    const edits=policies.filter(k=>previous.rule[k]!==next.rule[k])
    const letters=next.cases.filter((c,i)=>!same(c,previous.cases[i]))
    const changes=edits.map(i=>({ask:'追问',proof:'查交接',help:'转交',compare:'核对回联'})[i]).concat(letters.map(c=>c.name+'的条件'))
    const describe=changes.length===1?'只改了'+changes[0]+'。':'一起改了'+changes.join('、')+'，不能把差异归给一项。'
    return `与第 ${previous.serial} 次相比，`+describe+next.cases.map((c,i)=>{
      const a=previous.rows[i],b=next.rows[i]
      if(same(a,b))return c.name+'的处理记录没变。'
      if(a.reply===b.reply&&a.questions===b.questions)return c.name+'对顾客说的一样，查证过程却变了。'
      return c.name+(a.questions===b.questions?(a.questions?'仍追问 '+a.questions+' 次，':'仍没追问，'):'追问 '+a.questions+' → '+b.questions+' 次，')+(a.reply===b.reply?'最后一句没变。':'最后一句从「'+a.reply+'」变为「'+b.reply+'」')
    }).join('')
  }
  function exampleField(i){
    const [side,desk]=i?['two','right']:['one','left']
    return `<div class="bk-spec"><b>${examples[i].name}</b>
      ${field(side,examples[i].name+'写了什么',openings)}
      ${field(desk,examples[i].name+'的柜台',i?{waiting:desks.waiting,ready:desks.ready,down:desks.down}:desks)}
      <p data-bk-out="${side}"></p></div>`
  }
  function calibration(){
    return `<section id="bake-rule">
      <h2>只能试两封信，怎样找出说明里的漏洞？</h2>
      <p>原图二的面包店有三版客服说明。左边先分五种意图，碰到某类事件一定追问三次，遇订单号还有一条「七项中满足五项」的例外。右边只提品牌精神和必要时找人。中间那版写明能查什么、提到订单先核状态、拿不准交给人，并列出四步回应办法。</p>
      <p class="ft-source">${original(1,'看原图二 · 面包店的三版说明')}　${here('s2-3','指令、工具与示例')}</p>
      <p>门店留了两个试信名额。先照原样跑一次，再试着只换一封。两封都答对，凭什么知道遇到不一样的顾客也能办好？</p>
      <div class="bk-copy">
        <div class="bk-folio"><b>你来布置两封试信</b><span>每次只读这两封</span></div>
        <p class="bk-small">你能安排柜台的情况，助手开头只能看信。顾客缺一项时，问一次就补齐。只查不改。能查就查，能答就答，别让顾客白说一遍。查不清要有人接手。</p>
        <div class="bk-pair">${exampleField(0)}${exampleField(1)}</div>
        <div class="bk-folio"><b>要试的当班说明</b></div>
        ${field('ask','追问方式',askOptions)}
        ${check('proof','按店名、单号查订单，再按盒号查交接。',true)}
        ${check('compare','读到回联后，先把店名和盒号对回订单。')}
        ${check('help','查不准时，请当班店员核实。')}
        <div class="ft-actions">${primary('tryPair','试跑两封信')}${btn('reverse','撤销一步')}${reset('rewrite','重置试信')}</div>
        ${status('delta')}
        <details class="bk-original" data-bk-ties="pair" hidden><summary>只看两封信，哪些说明给出相同答话？</summary><div data-bk-out="equals"></div></details>
        <div data-bk-out="pair"></div>
        <p class="bk-small" data-bk-out="contrast"></p>
        <details class="bk-original" data-bk-prior="pair" hidden><summary>对照上一次的两封信</summary><div data-bk-out="older"></div></details>
        <p class="bk-small">本站按明写的规则推演。查订单要给店名和单号，缺一项就拿不到盒号。勾选核对回联，须先查到联才有用。三种追问方式搭配三个可勾选的条件，共 24 种说明。次数相同、最后一句相同的说明，查证过程可能不同。这些数不能预测模型的表现。</p>
        <h3>再拆开一封晚班来信</h3>
        <p>同事另留了一封固定的来信。拿现稿试一次。若改了一处说明，记得拿原来的两封回头复试。</p>
        <div class="ft-actions">${primary('tryNight','拿现稿试晚班信')}${btn('revise','回到当班说明','ft-text')}</div>
        ${status('nightState')}
        <details class="bk-original" data-bk-ties="all" hidden><summary>算上晚班信，哪些说明仍然吻合？</summary><div data-bk-out="nightEquals"></div></details>
        <div data-bk-out="night"></div>
        <p class="bk-small" data-bk-out="counter"></p>
        <details class="bk-original" data-bk-prior="night" hidden><summary>看上一次晚班记录</summary><div data-bk-out="previousNight"></div></details>
        <div class="ft-actions">${btn('undoNight','撤销一步')}${reset('nightReset','重置试信')}</div>
      </div>
      <h3>哪些字值得留下</h3>
      <p>「只查不改」不能靠单号猜出来。至于先问三句，已经知道店名和单号时有什么用？原文称这种取舍为 <strong>Goldilocks Zone</strong>。指令要具体到能判断行动边界，查找路径仍能随情况变。真要防止改单，就只给查询权限。</p>
      <p>工具也要经得起同样的追问。「查订单」和「看订单详情」连人也难选。换成「按门店和单号找盒号」「按盒号读交接联」，输入和回件能接起来。返回记录带上店名、时刻和联号，能省去一长串无关订单。</p>
      <p>一封缺店名，一封查不到柜台记录，能把「问顾客」和「请店员」分开试。还可以故意把两件事放在同一封里。若没有先问到店名，后面那场断连再真实，也没机会被助手看见。挑例子要看它能让哪句话经受考验。</p>
      <p>2025 年的建议是先给最强的可用模型一份足够用的短说明，见到稳定失败再补。XML 和 Markdown 都能分段。到了 2026 年 12 月，Anthropic 报告 Claude Code 面向 Opus 5 和 Fable 5 删去超过 80% 的系统提示词，在编码评测上没测出损失。我会拿旧的失败来信重新试删，不能把这组编码结果当作客服删减比例。</p>
      <p class="ft-source">${here('s3-2','两张原图的读法')} · ${src('Anth-21/s3-1','Anth-21 · 编码评测的适用范围')} · <a href="#learn/0/2/sec-2-3">全集 §2.3 · 指令粒度</a></p>
    </section>`
  }

  function longRun(){
    return `<section id="bake-notes">
      <h2>记下了路标，怎么又走回原地？</h2>
      <p>前面的便签短，也很新，却没记店名。整本交接簿也许装得下，找到同号单反而多了一道核对。原文把有限的注意力当成一种预算。材料越长，模型从中找准细节的能力可能逐渐变差，这种现象常叫 <strong>Context Rot</strong>。</p>
      <p>作者用稠密自注意力中随长度 <i>n</i> 呈 <i>n</i>² 量级增长的配对关系解释压力，也谈到训练时短序列更常见，以及延长位置编码可能损失精度。这里没有统一的失忆刻度，配对数也算不出账单。先查证据到底进没进窗口，再测模型在长短两份输入里能否找准同一份证据。</p>
      <p class="ft-source">${here('s2-2','注意力预算与渐进退化')} · ${here('s3-1','本文给了哪些数字')} · ${here('s6','哪些对照还缺席')}</p>
      <h3>要接着谈，先找出哪些细节不能丢</h3>
      <p>快到窗口上限时，<strong>压缩</strong>把历史提炼成摘要，换窗接着谈。文中当时的 Claude Code 保留架构决定、未解的 Bug 和实现细节，另带最近访问的五个文件。「五个」是实现举例，原文没有拿三个或十个作对照。</p>
      <p>用复杂的真实对话调摘要时，先保召回，再提精度。譬如查错单，先试着仅凭交班簿回答「哪个分店？哪一盒？当时原话呢？」能逐项复核，才试着拿掉重复的短信。还原不了，就把原件或能用的入口放回去。</p>
      <details class="bk-aside"><summary>清掉旧回件，输入少了，下一笔也便宜吗？</summary>
        <p>原文把清理早期工具结果列为较稳妥的轻量做法之一。先确认后续不用原话，或确实能调回，遵守接口对调用和结果配对的要求。若中段被改写，原来的后文还可能要重算。</p>
        <p>本站算例，单位为千个 Token。旧输入由开头 10、回件 40、后文 100 组成，这一轮新增 1。假设连续相同的开头全部复用，单价为普通输入的一成，不取整。删去回件后从第一个不同处起都要新算。</p>
        <div class="bk-calc"><span>保留 · 共读 151</span><b>150 × 0.1 ＋ 1 ＝ 16</b><span>删去 · 共读 111</span><b>10 × 0.1 ＋ 101 ＝ 102</b></div>
        <p>两笔折成普通输入，删去反而多付 86 千。若两边都没有命中，就少付 40 千。这里只算下一轮的输入。真实复用量要看请求记录，压缩、回查与后面几轮另算。</p>
        <p class="ft-source">${src('OAI-08/s2-3','OpenAI 2026 年 3 月的精确前缀说明')}仅适用 GPT-5.6 之前的模型。上例自定计价并略去缓存粒度。<a href="#learn/0/2/cycle-cost">换台机器再算</a> · <a href="#learn/2/2/sec-2-1">工程 §2.1 · 单轮与累计</a></p>
      </details>
      <h3>要跨几天接力，别把笔记当成原件</h3>
      <p><strong>结构化笔记</strong>把里程碑和未决事项留在窗口外，下一班再读回。原文写到 Claude 玩 Pokémon，自己记下地图、练级进度和战斗经验，重开窗口后还能沿着计划继续。它给了例子，没有报告跨局成功率。</p>
      <p>2026 年 11 月，Anthropic 又写到一次走错路。Claude 把月见山西侧入口的地标记到了东侧，导航工具偏又没画出落差。保留错笔记的那一局，它三次掉回原路。另一条路径先回看会话记录，改正笔记，才重新进洞并抵达目的地。三次回落发生在同一局。原始记录能核实当时看过什么，今天的路况还得另外查。</p>
      <p class="ft-source">${here('s2-5','三种长任务做法')} · ${src('Anth-24/s3-2','Anth-24 · 图 7 的两条路线')} · <a href="#learn/1/4/sec-4-4">产品 §4.4 · 中断后如何接续</a></p>
      <h3>要分头找，先看最后能交回来什么</h3>
      <p><strong>子 Agent</strong>可以在独立窗口读大量材料，主窗口保留问题和计划。原文说，一条搜索支线可能用去数万 Token 甚至更多，带回的摘要常在 1,000 到 2,000 Token 之间。这个范围描述回传量，没有规定上限，也不代表全队只用了这么多。</p>
      <p>多家分店独立查各自的单，可以试着分头查并带回原联号。若每看一张单都要对方补一条线索，我会先把它们放在同一轮调查里。2026 年 10 月的后续文章仍认可并行探索、窗口膨胀已实测伤害表现、工具难选或指令相冲突时的分工价值。要重测的是漏了几项关键证据、要回头追问几次、总等待和用量各是多少。</p>
      <p class="ft-source">${src('Anth-02/s2-1','开放研究为何能分头查')} · ${src('Anth-22/s2-1','何时保留子 Agent')} · <a href="#learn/0/2/sec-2-4">全集 §2.4 · 清理时机</a></p>
    </section>`
  }

  const files={
    run:['实际运行记录',''],
    test:['tests/test_utils.py · T4','每次都在传入值末尾添一个 X，再交给打印机。'],
    prod:['src/core_logic/test_utils.py · C9','只去掉首尾空格，把其余字符原样交给打印机。'],
    team:['交接笔记 · 刚更新','新机器按惯例都应该用正式目录的文件。'],
    plan:['装机清单 · 两台通用','出厂设置指向 src/core_logic/。运行时允许换目录。']
  }
  const runs=[
    '甲机 · 任务 R17。实际载入 tests/test_utils.py 的 T4。进入这个文件的值是「27」。',
    '乙机 · 任务 R18。实际载入 src/core_logic/test_utils.py 的 C9。进入这个文件的值是「27X」。'
  ]
  const where={test:'测试目录里的文件',prod:'正式目录里的文件',before:'进入文件以前'}
  const turns=[
    {newer:'正式目录又改过时间',input:'传入的值已带 X',label:'纸上仍印着 27X'},
    {test:'传入 27 且实际载入 T4',mark:'测试目录也装在机器上',doc:'交接笔记改成两人签字'}
  ]
  const ticket=round=>({round,attached:[],reason:'',turn:'',review:null})
  function examine(t){
    const n=t.round,want=n?'prod':'test',errors=[]
    const attached=k=>t.attached.includes(k)
    if(!attached('run'))errors.push('不知道这次实际载入哪份文件、收到什么值。装机清单和运行记录管的是两件事。')
    if(!attached(want))errors.push('缺少与这批运行记录相符的文件内容，别人还不能照着算出返回值。')
    if(!t.reason)errors.push('还没写明第一处出现 X 的位置。')
    else if(t.reason!==(n?'before':'test')){
      if(n)errors.push('先按顺序读一遍传入值和返回值。看到 X 的时候，这份文件开始处理了吗？')
      else if(t.reason==='before')errors.push('把实际传入的值抄下来，看看它和打印件是否完全相同。')
      else errors.push('正式目录是出厂默认位置。本次载入的那份在什么路径下？')
    }
    if(!t.turn)errors.push('再留一条下次必须换判断的条件。')
    else if(t.turn!==(n?'test':'input')){
      errors.push(({newer:'修改时间不能证明哪一份被载入。',label:'成品相同不代表中途经过的步骤也一样。',mark:'装有某文件还不能证明运行时读了它。',doc:'多一个人签字也不能代替现场传入值。'})[t.turn])
    }
    const needless=t.attached.filter(k=>k!=='run'&&k!==want)
    if(!errors.length&&needless.length)errors.push('推断成立。还附着 '+needless.length+' 件取走后不影响复核的资料。试着只留下能串起这次输入和文件行为的材料。')
    if(errors.length)return {ok:false,html:`<b>请再核一次</b><ul>${errors.map(x=>`<li>${x}</li>`).join('')}</ul>`}
    return {ok:true,html:n?
      '<b>乙机要往上游查。</b><p>R18 传入 27X，C9 只去空格。能定位到处理前，尚不知道更早是谁添的。下次若传入 27 且实际载入 T4，才改查测试目录。</p>':
      '<b>甲机先查测试目录。</b><p>R17 把 27 交给 T4，文件添了 X。下一批若传入时就有 X，即使打印件一模一样，也要重新找它第一次出现的位置。</p>'}
  }
  function transfer(){
    return `<section id="bake-trace">
      <h2>换到检票口，两份同名文件</h2>
      <p>票号应为 27，纸上却印了 27X。每次只运行一份 <code>test_utils.py</code>，随后打印机原样印出结果。工程师明天离线查错，只有票样和你附的记录。他要按那次输入和文件内容重算一遍，指出 X 最早出现在哪一步。</p>
      <div class="bk-machine">
        <p data-bk-out="history" class="bk-small" hidden></p>
        <div class="bk-folio" tabindex="-1" data-bk-out="machine"></div>
        <fieldset class="bk-evidence">
          <legend>只附复核这次推断必需的资料</legend>
          ${Object.entries(files).map(([k,[name,line]])=>`<label class="bk-record">
            <input type="checkbox" data-bk-record="${k}" aria-label="${name}" aria-describedby="bk-proof-${k}">
            <span><b>${name}</b><span id="bk-proof-${k}"${k==='run'?' data-bk-out="record"':''}>${line}</span></span></label>`).join('')}
        </fieldset>
        <p data-bk-out="pack" class="bk-small"></p>
        ${field('reason','最早在哪一步出现 X？',{'':'选一处',...where})}
        ${field('turn','下次遇到相同票样，什么会让你改判？',{'':'选一项',...turns[0]})}
        <div class="ft-actions">${primary('review','验这份排查单')}${primary('another','换另一台机器')}${reset('resetTicket','重做这批')}${reset('resetAll','回到甲机')}</div>
        <div data-bk-out="review" class="bk-status" role="status"></div>
      </div>
      <p class="ft-note">两条路径来自原文对文件名和目录的举例。票号、处理方式与日志为本站假设，不涉及实际程序。这里问的是多出的字符在哪一段已经出现，不能据此判断谁改过配置。</p>
      <p>下次缩短一份上下文，拿一条出过错的记录做对照。删一条，换个人，只给他下一轮能读到的东西。<strong>他能指出同一处错误，还能说出什么会让他改判吗？</strong></p>
    </section>`
  }

  function render(){return counter()+second()+calibration()+longRun()+transfer()}
  function mount(host){
    const $=s=>host.querySelector(s)
    const node=(key,attr='out')=>$('[data-bk-'+attr+'="'+key+'"]')
    const action=k=>$('[data-bk="'+k+'"]')
    const input=k=>node(k,'field')
    const set=(key,value)=>{const item=node(key);if(item.textContent!==value)item.textContent=value}
    const markup=(key,value)=>{const item=node(key);if(item.innerHTML!==value)item.innerHTML=value}
    const sync=(k,v)=>{
      const el=input(k)
      if(el.type==='checkbox')el.checked=v
      else if(el.value!==v)el.value=v
    }
    const focus=el=>el.focus()
    const toggle=(button,on)=>button.setAttribute('aria-pressed',String(on))
    let s=first(),history=[],r=blankRun(),prior=null,p=rules(),t=ticket(0)
    function paintFirst(){
      for(const id of Object.keys(docs)){
        node(id,'sheet').hidden=!s.seen.includes(id)
        node(id,'doc').checked=s.inside.includes(id)
      }
      const ids=Object.keys(docs).filter(id=>s.inside.includes(id))
      set('trip','查档 '+(s.seen.length-2)+' 次')
      set('inside',ids.length?join(ids):'无附加记录')
      for(const k of Object.keys(statements))toggle(action(k),s.answer===k)
      set('answer',response(s))
      set('notice',s.notice)
      action('west').textContent=s.inside.includes('map')?'查西 42 交接联':'沿订单盒号查'
      action('undo').disabled=history.length===0
      action('go').hidden=!judged(s)
    }
    function remember(next){
      history.push(s)
      s=next
      paintFirst()
    }
    function useDoc(id,on){
      const name=short[id]
      if(s.inside.includes(id)===on)return
      const inside=on?s.inside.concat(id):s.inside.filter(x=>x!==id)
      remember({...s,inside,answer:'',notice:on?'已从桌面取回'+name+'，没有多查一次。请重新拟答。':
        name+'已移出本轮，桌面仍留原件。请按剩下的记录重新拟答。'})
    }
    function ask(id){
      if(id==='west'&&!s.inside.includes('map')){
        set('notice','要用本轮河西订单簿里的盒号才能查。仅凭 B17 不能挑中这一盒。这次没查档。')
        return
      }
      if(s.seen.includes(id)){
        if(!s.inside.includes(id))useDoc(id,true)
        else set('notice',short[id]+'已经在本轮，重复查看不增加查档次数。')
        return
      }
      const msg={east:'同号搜索只返一条。河东店 B17，东 09 盒已交柜。',map:'河西店订单簿把 B17 指向西 42 盒。',west:'西 42 回件 H6。'+oldLine}
      remember({...s,seen:s.seen.concat(id),inside:s.inside.concat(id),answer:'',notice:msg[id]+'已勾选，按现在的材料再答一次。'})
    }
    function paintShift(notice=''){
      const logged=r.log.length
      sync('memo',r.memo);sync('offline',r.offline)
      set('chars',chars(r.memo)+' 字符')
      set('note',notes[r.memo])
      set('calls','查档 '+logged+' 次')
      set('readback',notice)
      set('customer',r.live?'北 08 的最新联 N4 记着「17:15 转存六号柜」。请去六号柜。':'还没有查过北 08 的当前状态。旧笔记只记了当时的情况。')
      set('manager',hasOriginal(r)?(r.fetched?'旧联库调回':'交班簿已抄录')+' N3，北 08，17:07。「二号柜下层，冷藏至 17:40。」':
        r.memo==='ref'?'有 N3 联号，还没见到那一联写的原句。':'只留下了处理结论，没有旧联的原话或联号。')
      markup('new',summary(r))
      $('[data-bk-past]').hidden=!prior
      markup('past',prior?summary(prior):'')
      set('logTitle','查档经过 · '+logged+' 次往返')
      markup('log',(logged?r.log:['本轮还没向柜台或旧联库发起查询。']).map(x=>`<li>${x}</li>`).join(''))
    }
    function changeRun(memo){
      prior=r
      r=blankRun(memo,r.offline)
      paintShift('已从 17:16 重开。'+limits(r)+'。')
    }
    function lookup(key){
      let message
      const attempt=(line,change)=>{
        r={...r,...change,log:r.log.concat(line)}
        return line
      }
      if(key==='live'){
        message=r.live?'N4 已在本轮，不必重复查。':attempt('按北 08 查当前交接，取到 N4。',{live:true})
      }else if(hasOriginal(r)){
        message=r.fetched?'N3 已调回本轮，旧档库停服也不会抹掉这份回件。':'笔记已抄下整联，不用再调档。'
      }else if(r.memo==='gist'){
        message='没有联号，无法发起调档。北 08 的最新状态也找不回当时的原话。试改交班簿。'
      }else if(r.offline){
        message=attempt('按 N3 调档，旧联库停服。保留联号，恢复后可再查。',{})
      }else{
        message=attempt('按 N3 调到 17:07 的原联。它只能说明当时的状态。',{fetched:true})
      }
      paintShift(message+' '+limits(r)+'。')
    }
    let ruleHistory=[]
    const sameRule=sheet=>sheet&&same(sheet.rule,policy(p))
    const freshPair=()=>sameRule(p.pair)&&same(p.pair.cases,tests(p))
    function paintRules(notice=''){
      for(const key of [...setup,...policies])sync(key,p[key])
      tests(p).forEach((c,i)=>set(i?'two':'one',phrase(c)))
      for(const k of ['reverse','undoNight'])action(k).setAttribute('aria-disabled',String(!ruleHistory.length))
      const latest=freshPair(),night=sameRule(p.night)
      const oldSet=p.pair&&!same(p.pair.cases,tests(p))
      const status=!p.pair?'还没试跑。':latest?diagnosis(p.pair):
        '下面仍是第 '+p.pair.serial+' 次的回执。'+(oldSet?'试信条件变了。':'')+
        (!sameRule(p.pair)?'说明已改。':'')+'要检验新写法，需再试两封。'
      set('delta',notice+status)
      for(const [k,shown] of [['pair',latest],['all',latest&&night]]){
        const tied=node(k,'ties')
        tied.hidden=!shown
        if(!shown)tied.open=false
      }
      markup('equals',latest?sameAnswers(p.pair,null):'')
      markup('nightEquals',latest&&night?sameAnswers(p.pair,p.night):'')
      set('nightState',!p.night?'晚班信还没拆开。':
        !night?'晚班仍是第 '+p.night.serial+' 次的旧记录，尚未用当前说明复试。':
          (latest?diagnosis(p.pair,p.night):'晚班用的是现稿。白天两封还没按当前条件跑过。')+
          (p.night.rows[0].code==='misread'?'再看一眼订单和回联，哪两个数字换了位置？':''))
      for(const k of ['pair','older','night','previousNight'])markup(k,receipt(p[k]))
      set('contrast',difference(p.older,p.pair))
      set('counter',difference(p.previousNight,p.night))
      for(const [key,prior] of [['pair',p.older],['night',p.previousNight]]){
        const pane=node(key,'prior')
        pane.hidden=!prior
        if(!prior)pane.open=false
      }
    }
    function ruleEdit(key,val){
      if(key==='reverse'||key==='undoNight'){
        if(!ruleHistory.length)return
        p=ruleHistory.pop()
        paintRules('已撤销一步。')
      }else if(key==='rewrite'||key==='nightReset'){
        p=rules()
        ruleHistory=[]
        paintRules('已恢复两封试信和当班说明。')
        focus(input('one'))
      }else{
        const next={...p}
        if(key==='tryPair'||key==='tryNight'){
          const night=key==='tryNight'
          if(night?sameRule(p.night):freshPair()){
            paintRules()
            const id=night?'nightState':'delta'
            set(id,'信和说明都没变，保留原回执。'+node(id).textContent)
            return
          }
          runMail(next,night)
        }else{
          if(p[key]===val)return
          next[key]=val
        }
        ruleHistory.push(p)
        p=next
        paintRules()
      }
    }
    function paintTicket(){
      const n=t.round,turn=input('turn')
      node('history').hidden=!n
      set('history',n?'甲机 R17 · 传入 27，T4 添了 X。只对上一批成立。':'')
      set('machine',(n?'乙机 · R18':'甲机 · R17')+'　纸上印着 27X')
      set('record',runs[n])
      for(const k of Object.keys(files))node(k,'record').checked=t.attached.includes(k)
      set('pack',t.attached.length?'随单交出 '+t.attached.length+' 件。'+t.attached.map(k=>files[k][0]).join('、'):'还没附上资料。')
      if(turn.dataset.round!==String(n)){
        turn.dataset.round=String(n)
        turn.innerHTML='<option value="">选一项</option>'+Object.entries(turns[n]).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')
      }
      sync('reason',t.reason);sync('turn',t.turn)
      action('another').hidden=n===1||!t.review?.ok
      action('review').hidden=!action('another').hidden
      action('resetAll').hidden=n===0
      markup('review',t.review?.html||'')
    }
    host.addEventListener('change',event=>{
      const el=event.target
      if(el.closest('[hidden]'))return
      const {bkField:k,bkRecord:record,bkDoc:doc}=el.dataset
      if(doc){useDoc(doc,el.checked);return}
      if(record){
        t.attached=Object.keys(files).filter(id=>node(id,'record').checked)
        t.review=null
        paintTicket()
        return
      }
      if(!k)return
      if(el.tagName==='SELECT'&&el.selectedIndex<0){
        sync(k,k==='memo'?r.memo:Object.hasOwn(p,k)?p[k]:t[k])
        return
      }
      const val=el.type==='checkbox'?el.checked:el.value
      if(k==='memo'){
        if(val!==r.memo)changeRun(val)
      }else if(k==='offline'){
        r={...r,offline:val}
        paintShift((val?'旧联库已停服。':'旧联库已恢复。')+
          (hasOriginal(r)?'窗口里已有原联，不受影响。':'已取得的材料不变，当前交接簿仍可用。'))
      }else if(k==='reason'||k==='turn'){
        if(val!==t[k]){t[k]=val;t.review=null;paintTicket()}
      }else if(policies.includes(k)||setup.includes(k)){
        ruleEdit(k,val)
      }
    })
    host.addEventListener('click',event=>{
      const el=event.target.closest('button[data-bk]')
      if(!el||el.disabled||el.closest('[hidden]')||el.getAttribute('aria-disabled')==='true')return
      const k=el.dataset.bk
      if(Object.hasOwn(statements,k)){
        if(k===s.answer)return
        remember({...s,answer:k,notice:''})
      }else if(['east','map','west'].includes(k)){
        ask(k)
        const rect=el.getBoundingClientRect()
        if(rect.height&&(rect.top<106||rect.bottom>window.innerHeight-90))
          el.scrollIntoView({block:'center',inline:'nearest'})
      }else if(k==='undo'){
        if(!history.length)return
        s=history.pop()
        paintFirst()
        set('notice','已撤销。'+(judged(s)?'先前拟答已恢复。':'本轮带上'+(s.inside.length?join(s.inside):'零份附加材料')+'。'))
        if(el.disabled)focus(action('ready'))
        else el.scrollIntoView({block:'nearest'})
      }else if(k==='clear'){
        s=first();history=[]
        paintFirst()
        set('notice','这张取货单已回到 15:08。北桥的换班记录不变。')
        focus(node('sms','doc'))
      }else if(k==='go'){
        focus(input('memo'))
      }else if(k==='rerun'){
        changeRun(r.memo)
      }else if(k==='reopen'){
        r=blankRun();prior=null
        $('.bk-log').open=false
        paintShift('已恢复初始交班簿。')
        focus(input('memo'))
      }else if(k==='live'||k==='fetch'){
        lookup(k)
      }else if(k==='revise'){
        focus(input('ask'))
      }else if(['tryPair','tryNight','reverse','undoNight','rewrite','nightReset'].includes(k)){
        ruleEdit(k)
      }else if(k==='review'){
        t.review=examine(t)
        paintTicket()
        if(el.hidden)focus(action('another'))
      }else if(['resetAll','another','resetTicket'].includes(k)){
        t=ticket(k==='another'?1:k==='resetAll'?0:t.round)
        paintTicket()
        focus(node('machine'))
      }
    })
    paintFirst()
    paintShift()
    paintRules()
    paintTicket()
  }
  window.studyFeatures['Anth-03']={title:'哪张取货单该让模型看见？',menu,render,mount}
})()
