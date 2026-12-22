// The caller supplies an initial filing policy. A call's return, not its request,
// becomes the evidence for the next move. These records stay inside the tab.
const complaintStudy=(()=>{
  'use strict'
  const names={draw:'排版',send:'交付',archive:'旧任务'}
  const modes={route:'按字段分流',both:'固定并行',plan:'临时分工',agent:'逐次选路'}
  const samples=[
    {no:'17',hint:'纸样空白',field:'draw',memo:'第一张预览就是空白。',plan:['draw'],
      draw:['found','排版单 R17，正文框高度为零。'],send:['end','已交付 R17，收件与纸样相同。']},
    {no:'18',hint:'收件空白',field:'send',memo:'预览有字，下载后只有白纸。',plan:['send'],
      draw:['end','排版单 R18 有字，预览检查通过。'],send:['found','交付单 D18，传出的是占位页。']},
    {no:'19',hint:'收件空白',field:'send',memo:'重发过一次，下载还是空的。',plan:['send'],
      draw:['end','本次排版单 R19 有字。'],send:['archive','交付单 D19 用了旧任务。回件给出旧号 H6。'],archive:['found','打开 H6，旧任务漏嵌了正文字体。']},
    {no:'20',hint:'纸样空白',field:'draw',memo:'第一次猜是纸样。店员说也可能在重发时拿错了。',plan:['draw','send'],
      draw:['send','排版单 R20 有字。回件要求比对交付单。'],send:['found','交付单 D20，重发时错选了空白附件。']},
    {no:'21',hint:'收件空白',field:'send',memo:'转述自另一家店，只有一句「没字」。',plan:['send'],missing:true}
  ]
  const btn=(key,txt,extra='')=>`<button type="button" data-ab="${key}" ${extra}>${txt}</button>`
  const choose=(k,label,sel)=>btn(k,label,`aria-pressed="${sel}"`)
  const act=(k,label)=>btn(k,label,'class="ab-go"')
  const row=(...parts)=>`<div class="ab-row">${parts.join('')}</div>`
  const note=t=>`<p class="ab-note">${t}</p>`
  const entries=(o,f)=>Object.entries(o).map(f).join('')
  const options=(k,title,list,v)=>`<label class="ab-field">${title}<select data-ab="${k}">${entries(list,([id,label])=>`<option value="${id}"${String(v)===id?' selected':''}>${label}</option>`)}</select></label>`
  const box=(id,txt,contents,ok=true)=>`<div class="ab-response" data-tone="${ok?'ok':'wait'}"><b tabindex="-1" data-ab-note="${id}">${txt}</b>${contents}</div>`
  const start=()=>({mode:'route',limit:2,extra:false,slip:false,guesses:[],selected:'19',runs:[],test:null,story:'',criterion:'record',round:null})
  const tasks={
    route:'按登记字段走一条路。纸样查排版，收件查交付。',
    both:'每单预先分成排版、交付两项，一起查完再合并。',
    plan:'协调模型先读备注，现场列一份分工。各组同时查一次，再合并。',
    agent:'模型先看备注选一处。每拿到一份回件，再决定是否换地方。'
  }
  const fixed=m=>['route','both'].includes(m)
  const initial=(c,p)=>p.mode==='route'?[c.field]:p.mode==='both'?['draw','send']:
    p.slip&&c.no==='18'?['draw']:p.mode==='plan'?c.plan:[c.plan[0]]
  function follow(c,p){
    const res={no:c.no,steps:[],stop:'',where:'',proof:'',rounds:0,model:0}
    if(c.missing){res.stop='缺导出编号，校验未过。退回补号。';return res}
    const offer=initial(c,p)
    if(!fixed(p.mode))res.model++
    if(offer.length>p.limit){
      res.stop='计划要同时查两处，余额只够一处。整组没发出。'
      return res
    }
    function query(batch){
      res.rounds++
      let next=''
      for(const key of batch){
        const [code,text]=c[key]
        res.steps.push({key,text,n:res.rounds})
        if(code==='found'){res.where=key;res.proof=text}
        if(names[code])next=code
      }
      return next
    }
    let next=query(offer)
    while(!res.where){
      if(!next){
        if(c.no==='18'&&p.slip){
          res.stop='备注写着“预览有字，下载后只有白纸”。这次模型漏看了下载环节。'+(
            p.mode==='plan'?'分工已经结束，复盘时应重看原备注。':
            p.limit>res.steps.length?'还可以查 '+(p.limit-res.steps.length)+' 次，模型却提前停了。':'本次查询额度也用完了。')
        }else res.stop='本次没查出异常。请经办人补证。'
        break
      }
      if(p.mode!=='agent'&&!(fixed(p.mode)&&p.extra&&next==='archive')){
        res.stop='还要查'+names[next]+'。本次计划到此为止，留下线索。'
        break
      }
      if(res.steps.length>=p.limit){res.stop='额度已用完，留下待查项「'+names[next]+'」。';break}
      if(p.mode==='agent')res.model++
      next=query([next])
    }
    if(res.where)res.stop='有异常回件，停查。尚未复测。'
    return res
  }
  const count=items=>items.reduce((a,c)=>[a[0]+Number(!!c.where),a[1]+c.steps.length,a[2]+c.model],[0,0,0])
  const desc=p=>modes[p.mode]+' · 每单 '+p.limit+' 次'+(fixed(p.mode)?p.extra?' · 补了旧号规则':'':' · '+(p.slip?'误读 18':'按原备注'))
  function trial(s){
    const p={mode:s.mode,limit:s.limit,extra:fixed(s.mode)&&s.extra,slip:!fixed(s.mode)&&s.slip}
    const cases=samples.map(c=>follow(c,p)),guess=[...s.guesses]
    const wrong=cases.filter(c=>guess.includes(c.no)!==!!c.where).map(c=>c.no)
    return {p,cases,guess,wrong,n:count(cases)}
  }
  function tape(hit){
    const mark=hit.where?'有据':'待查'
    const branches=Array.from({length:hit.rounds},(_,i)=>hit.steps.filter(s=>s.n===i+1)
      .map(s=>`<span>${names[s.key]}</span>`).join('<em aria-label="并行">＋</em>'))
    return `<span class="ab-strip" data-found="${!!hit.where}"><b>${hit.no}</b><span class="ab-leg">${branches.join('<em>→</em>')||'未查询'}</span><strong>${mark}</strong></span>`
  }
  const tally=r=>`<dl class="ab-tally"><div><dt>异常有据</dt><dd>${r.n[0]} / 5</dd></div><div><dt>查询次数</dt><dd>${r.n[1]}</dd></div><div><dt>模型定路线</dt><dd>${r.n[2]} 次</dd></div></dl>`
  const control=(c,p)=>fixed(p.mode)?(p.mode==='both'?'两组预先排定':'程序只读登记字段')+(p.extra?'。有旧号再查一次':''):
    (p.mode==='agent'?'沿回件逐次选路':'读完备注一次拆分')+(p.slip&&c.no==='18'?'。这次把 18 的空白误读成了纸样问题':'')
  function detail(r,no){
    const c=samples.find(t=>t.no===no),hit=r.cases.find(t=>t.no===no)
    const asked=r.guess.includes(no)
    return `<div class="ab-detail"><b>${no} 号 · ${c.hint}　${asked?'预计查到':'预计待查'}</b>
      <p>“${c.memo}”</p>
      <ol class="ab-path"><li><strong>程序核验</strong>${c.missing?'无导出编号，无法匹配。':'导出编号与工单一致。'}</li>
      ${c.missing?'':`<li><strong>${modes[r.p.mode]}</strong>${control(c,r.p)}。</li>`}
      ${hit.steps.map(o=>`<li><strong>第 ${o.n} 轮 · ${names[o.key]}回件</strong>${o.text}</li>`).join('')}
      <li><strong>${hit.where?'能写进复盘':'留给接班人'}</strong>${hit.stop}</li></ol>
      ${note('模型选路 '+hit.model+' 次，查询 '+hit.steps.length+' 次。'+
        (hit.rounds?'分 '+hit.rounds+' 轮取回。':hit.model?'分工已经拟好，查询尚未开始。':
          c.missing?'编号核验把这张单拦在分工之前。':'程序计划没有发出。'))}</div>`
  }
  function difference(now,old){
    const delta=now.cases.map((c,i)=>[c,old.cases[i]]).filter(([a,b])=>!!a.where!==!!b.where)
    const samePath=now.cases.every((c,i)=>JSON.stringify(c.steps)===JSON.stringify(old.cases[i].steps))
    return `<div class="ab-before"><b>上一轮　${desc(old.p)}</b>${tally(old)}
      <p>${delta.length?delta.map(([a])=>a.no+(a.where?' 号这次能定位':' 号这次要待查')).join('，')+'。':
          !now.n[1]&&!old.n[1]?'两轮均未发出查询。先核对整组查询需要的额度。':
          samePath?'取回的记录和顺序都一样。对照上面的决策次数，看看是谁在选路。':'查明的工单相同。再对照两轮查了几次、由谁分工。'}</p>
      <details><summary>摊开上一轮的五张单</summary>${old.cases.map(tape).join('')}</details></div>`
  }
function trace(s){
    const latest=s.runs.at(-1)
    if(!latest)return ''
    const prev=s.runs.at(-2)
    const mismatch=latest.wrong.length?'有出入的是 '+latest.wrong.join('、')+' 号。选那张单，对照停在哪一步。':'五张单的预测都对得上。'
    const check=latest.n[1]===0?'一处都没查。先看并行组需要几次查询，再改分工或额度。':
      latest.wrong.length?'':latest.n[0]===4?'保留能查明的四张单，比较还有哪种路线能做到。':'挑一张仍待查的单子，改变一项设置，试试看能否再查明一张。'
    return `<div class="ab-ticket">
      <b class="ab-result" data-ab-note="run" tabindex="-1">第 ${s.runs.length} 次 · ${desc(latest.p)}</b>
      ${tally(latest)}
      <p>${mismatch}${check}</p>
      <figure class="ab-receipts"><figcaption>本次路线　＋ 同时查，→ 拿回件再查</figcaption>
      ${latest.cases.map(c=>btn('open-'+c.no,tape(c),`aria-pressed="${s.selected===c.no}" aria-controls="ab-receipt"`)).join('')}</figure>
      <div id="ab-receipt">${detail(latest,s.selected)}</div>
      ${prev?difference(latest,prev):note('再跑一轮，上一次的结果会留在这里。')}
      ${row(btn('tune','回去改路线'),btn('undo','撤掉这次运行'),btn('reset','整批重来'))}
      </div>`
  }
  function sheet(s){
    return `<h3>第一步写死以后</h3>
      <p>五张工单都说新版导出一张白纸。先核对编号，再找出第一处有回件证明的异常。登记的症状可能有误，你能先把调查路线写完吗？</p>
      <div class="ab-box"><div class="ab-config">
      ${options('mode','谁分配这批查询？',modes,s.mode)}
      ${options('limit','每单最多查几次？',{1:'1 次',2:'2 次',3:'3 次'},s.limit)}</div>
      <p class="ab-rule">${tasks[s.mode]}</p>
      ${fixed(s.mode)?choose('extra','加规则 · 回件给出旧号就追一次',s.extra):choose('slip','让模型误读 18 号的备注',s.slip)}
      ${note('编号核验不占次数。并行查两处算两次，余量不够就整组停下。只有回件给出旧号才能查旧任务。')}
      <b>猜一猜，哪些单子能查出异常？</b>
      ${note('先圈出你有把握的，也可以一张都不圈。工单号与导出编号是两回事。')}
      <div class="ab-stubs">${samples.map(c=>choose('pick-'+c.no,`<span>${c.no}</span><span>${c.hint}<small>${c.memo}${c.missing?'（未附导出编号）':''}</small></span>`,s.guesses.includes(c.no))).join('')}</div>
      ${row(act('run','按这条路查五张单'),btn('none','清空圈选'))}
      ${note('教学模拟。所有回件和模型选择都由本站预写。只数选路线的模型决策，不含撰稿、汇总、验收或等待时长。')}
      </div>${trace(s)}
      <p>对照 19 号和 20 号。一次拆分时可以决定分给谁。真正拿到结果后，还能不能临时加一个原来没安排的去处？再把有用的办法写成固定分支，看两种做法能否走出同一条路。</p>`
  }
  const claim={located:'已经找到一处异常',pending:'还缺异常证据',solved:'新版已修好'}
  function grade(hit,key,criterion){
    const proof=!!hit.where
    if(criterion==='nice')return {type:'blur',heading:'这把尺没有终点。',body:'“好一点”没有说明怎样才算通过。连续改三次语气，也不会多出一条查询记录。'}
    if(key==='solved')return {type:'retry',heading:'退回，谁复测过？',body:(proof?'有异常回件，':hit.steps.length?'只查到这里，':'还没发出查询，')+'记录里没有修复后的对照。改写之前，先检查这个动词需要什么证据。'}
    if(key==='located'&&!proof)return {type:'retry',heading:'退回，找不到能指认异常的回件。',body:hit.stop}
    if(key==='pending'&&proof)return {type:'retry',heading:'退回，这句把已查到的也抹掉了。',body:hit.proof+' 这条能支持多大的结论？'}
    const missing=hit.steps.length?' 这些回件不足以排除故障。':' 尚未查询，不能判断有无故障。'
    return {type:'pass',heading:'可留作内部复盘。',body:proof?hit.proof+' 仅限这张单，仍待复测。':hit.stop+missing}
  }
  function rewrite(s){
    const r=s.runs.at(-1)
    if(!r)return `<p class="ab-jump">上面还没有回件。<a href="#source/Anth-01/ab-trial">先查五张单</a>，再用其中一张改稿。</p>`
    const hit=r.cases.find(c=>c.no===s.selected)
    const answer=s.round
    return `<div class="ab-box"><b>拿这轮的工单改一句话</b>
      ${note('第 '+s.runs.length+' 次 · '+desc(r.p)+'。改过设置后，重新试跑才会更新这里的记录。')}
      ${row(...r.cases.map(c=>choose('paper-'+c.no,c.no+' 号',c.no===s.selected)))}
      <p class="ab-rule">${hit.proof||hit.steps.at(-1)?.text||hit.stop}</p>
      ${options('criterion','交给第二个模型的要求',{nice:'再写得漂亮一点',record:'结论准确，不删去已证实的异常'},s.criterion)}
      ${row(...Object.entries(claim).map(([k,v])=>choose('word-'+k,v,s.story===k)))}
      ${act('review','送去评一句')}
      ${answer?box('review',answer.heading,`<p>${answer.body}</p>`,answer.type==='pass'):''}
      ${s.test?note('前一次评语 · '+s.test):''}</div>
      ${note('这里用规则代演评审。真用模型时，先确认编辑的具体反馈能让稿子变好，再检验模型能否给出同样有用的意见。没有改善就要停。')}`
  }
  const week=()=>({batch:'first',way:'',reason:'',turn:'',last:null,past:[]})
  const notices={
    first:'来信只写着「借自南街」。每份回函都可能带出一个从未登记的出借人。馆内允许在已授权的馆藏中补查两次。',
    index:'旧回函已经补录。每张都有唯一馆藏号，同一张对照表给出来源。查不到就交还登记员，不准另找线索。',
    locked:'馆方暂时撤回全部调阅许可。柜上只有展品的俗称，登记员还没来。'
  }
  const ways={fixed:'查对照表，缺项退回',adapt:'读回函再择路，最多两次',stop:'先停查，找登记员'}
  const reasons={many:'展品多，最好分配给更多人',series:'下一处线索得等回函',known:'字段和缺项处置都已写明',access:'现在无法调阅原件'}
  const nexts={fast:'处理器快了一倍',complete:'补齐唯一编号、固定查表和缺项规则',ban:'调阅许可被收回',clues:'新来展品缺唯一编号，下一条线索只能从回函里找',ambiguous:'恢复授权，下一条线索只能从回函里找'}
  const facts={
    first:['adapt','series',['complete','ban'],'只查一张表会漏掉回函才提到的出借人。','馆内许可与次数上限仍然有效。'],
    index:['fixed','known',['ban','clues'],'完整的查表与退回规则已经覆盖了这批。','这张对照表可以由程序核验。'],
    locked:['stop','access',['ambiguous'],'未恢复许可，查表和另寻线索都会越界。','登记员接手前不再查询。']
  }
  function decide(s){
    if(!s.way||!s.reason||!s.turn)return {title:'判断还没写完。',body:'路线、依据和改判条件各选一项。',empty:true}
    const [w,c,flips,miss,hit]=facts[s.batch]
    const ok=s.way===w,why=s.reason===c,flip=flips.includes(s.turn)
    const a=ok?hit:s.way==='stop'?'这批有许可，直接停下会搁置本可核查的任务。':miss
    const b=why?'依据与来信相符。':s.reason==='many'?'件数没有说明每件的线索怎样到手。':'来信没有给出你选的这项前提。'
    const d=flip?'如果发生这项变化，当前批次的合适查法会改变。':
      s.turn==='fast'?'速度会影响等候，却没有改动可查范围和可用线索。':
      s.batch==='locked'?(s.turn==='ban'?'周五原本就已撤回调阅许可，再次收回并没有改变现状。':'这项变化还没恢复查阅许可。'):
      s.turn==='ambiguous'?'这一批原本就有调阅许可，不存在恢复授权的前提。':
      '假设的变化没有改变这批的选路条件。'
    const title=ok&&why&&flip?'交给下一班的安排有据可循。':
      ok&&why?'查法与依据成立，改判条件不对。':
      (ok?'查法可以，':'再想想查法，')+(why?'依据成立，':'核一下来信，')+(flip?'改判条件成立。':'改判条件不对。')
    return {ok,why,flip,title,body:[a,b,d].join('')}
  }
  const sceneNames={first:'周一',index:'周三',locked:'周五'}
  const format=s=>[sceneNames[s.batch],ways[s.way],reasons[s.reason],'改判条件是“'+nexts[s.turn]+'”'].join(' · ')
  function transfer(s){
    const a=s.last
    return `<div class="ab-box"><b>向博物馆借来六件展品</b>
      <p>外层清点永远按清单逐件做。你只安排里面的来源核查。按馆规完成任务，能预先写完步骤就先用简单程序。</p>
      ${row(...Object.entries(sceneNames).map(([k,t])=>choose('day-'+k,t,k===s.batch)))}
      <p class="ab-letter">${notices[s.batch]}</p>
      <b>来源怎么查？</b>${row(...Object.entries(ways).map(([k,t])=>choose('way-'+k,t,s.way===k)))}
      <b>来信里哪一点最关键？</b>${row(...Object.entries(reasons).map(([k,t])=>choose('why-'+k,t,s.reason===k)))}
      <b>哪件事会改变这批本来适合的查法？</b>${row(...Object.entries(nexts).map(([k,t])=>choose('if-'+k,t,s.turn===k)))}
      ${row(act('hand','对照馆规'),btn('clear','重新借展'))}
      ${a?box('hand',a.title,`<p>${a.body}</p>`,Boolean(a.ok&&a.why&&a.flip)):''}
      ${s.past.length?`<details><summary>当时的安排 · ${s.past.length} 次</summary><ol>${s.past.slice().reverse().map(t=>`<li>${t}</li>`).join('')}</ol></details>`:''}
      ${note('换日期时保留你的方案，再对照一次。馆规和来信是本站设计的练习。')}</div>`
  }
const renderers={trial:sheet,article:rewrite,visit:transfer}
  const slot=id=>`<div class="ab-study" data-ab-host="${id}">${renderers[id](id==='visit'?week():start())}</div>`
  const original=(id,txt)=>`<button class="ab-original" type="button" data-exhibit="${id}" aria-haspopup="dialog">${txt} ↗</button>`
  // No active services or timers. Rebuild the selected records and disclosures
  // from the saved data without replaying actions on a source detour.
  let saved=null
  function mount(){
    const article=document.querySelector('[data-source="Anth-01"] article')
    const work=article.querySelector('[data-ab-host="trial"]')
    const used=article.querySelector('[data-ab-host="article"]')
    const visit=article.querySelector('[data-ab-host="visit"]')
    let s=start(),v=week()
    const live=document.createElement('div')
    live.className='ab-a11y'
    live.textContent=saved?.announcement||''
    live.setAttribute('role','status')
    live.setAttribute('aria-live','polite')
    article.append(live)
    function setFocus(n){
      if(!n)return
      n.focus({preventScroll:true})
      const b=n.getBoundingClientRect(),head=document.querySelector('header').getBoundingClientRect().bottom
      if(b.top<head+18||b.bottom>window.innerHeight-14||n.hasAttribute('data-ab-note'))
        n.scrollIntoView({behavior:'instant',block:'center'})
    }
    const update=(host,html,key,node)=>{
      const keep=host.querySelector('details[open]')
      featurePages.redraw(host,html,node)
      if(keep&&host.querySelector('details'))host.querySelector('details').open=true
      if(key)setFocus(host.querySelector(`[data-ab-note="${key}"]`)||host.querySelector(`[data-ab="${key}"]`))
    }
    const wipe=()=>{s.story='';s.round=null;s.test=null;s.criterion='record'}
    function operate(node){
      const k=node.dataset.ab
      const isVisit=visit.contains(node)
      const isReview=used.contains(node)
      let target=k
      if(isVisit){
        if(k==='clear'){
          v=week();target='day-first'
          live.textContent='借展练习已重新开始。周一，'+notices.first
        }
        else if(k==='hand'){
          live.textContent=''
          v.last=decide(v)
          if(!v.last.empty)v.past.push(format(v)+'。'+v.last.title+' '+v.last.body)
        }else{
          const [key,val]=k.split('-')
          const prop={day:'batch',why:'reason',way:'way',if:'turn'}[key]
          if(v[prop]===val)return
          v[prop]=val
          v.last=null
          live.textContent=key==='day'?notices[val]:''
        }
        update(visit,transfer(v),target,node)
        return
      }
      if(k==='tune'){live.textContent='';setFocus(work.querySelector('select'));return}
      if(k==='mode'||k==='limit'){
        s[k]=k==='mode'?node.value:+node.value
        live.textContent=tasks[s.mode]+'每单最多 '+s.limit+' 次。'+(s.runs.length?'下方保留上次的结果。':'')
      }else if(k==='extra'||k==='slip'){
        s[k]=!s[k]
        live.textContent=s.runs.length?'设置已改变，下方仍是上次试跑的记录。':''
      }
      else if(k.startsWith('pick-')){
        const no=k.slice(5)
        s.guesses=s.guesses.includes(no)?s.guesses.filter(t=>t!==no):[...s.guesses,no]
        live.textContent='已圈选 '+s.guesses.length+' 张。'
      }else if(k==='none'){s.guesses=[];live.textContent='所有预测都已取消。'}
      else if(k==='run'){
        const r=trial(s)
        s.runs.push(r)
        s.selected=r.wrong[0]||'19'
        live.textContent='第 '+s.runs.length+' 轮试跑，五张单中 '+r.n[0]+' 张有据，查询 '+r.n[1]+' 次，模型选路 '+r.n[2]+' 次。'
        wipe()
      }else if(k==='reset'||k==='undo'){
        if(k==='reset'){
          s=start();target='mode'
          live.textContent='已回到第一批开单前。'
        }else if(s.runs.length===1){
          s.runs=[]
          target='run'
          live.textContent='已撤销本轮试跑，保留设置和圈选。'
        }else{
          s.runs.pop()
          const r=s.runs.at(-1)
          Object.assign(s,r.p)
          s.guesses=[...r.guess]
          target='run'
          live.textContent='回到第 '+s.runs.length+' 次的路线和圈选。'
        }
        wipe()
      }else if(k.startsWith('open-')||k.startsWith('paper-')){
        const id=k.split('-')[1]
        if(s.selected!==id){s.selected=id;wipe()}
        live.textContent=id+' 号。'+s.runs.at(-1).cases.find(c=>c.no===id).stop
      }else if(k==='review'){
        live.textContent=''
        const hit=s.runs.at(-1).cases.find(c=>c.no===s.selected)
        const done=s.story?grade(hit,s.story,s.criterion):{type:'blank',heading:'先拟一句话。',body:'选择最接近你会写下的那一句。'}
        s.round=done
      }else if(k.startsWith('word-')||k==='criterion'){
        const prop=k==='criterion'?'criterion':'story',val=k==='criterion'?node.value:k.slice(5)
        if(s[prop]===val)return
        if(s.round&&s.story)s.test=claim[s.story]+' · '+s.round.heading
        s[prop]=val
        s.round=null
        live.textContent=''
      }
      if(isReview){
        if(k.startsWith('paper-'))update(work,sheet(s),null,node)
        update(used,rewrite(s),target,node)
      }else{
        if(['run','reset','undo'].includes(k)||k.startsWith('open-'))update(used,rewrite(s),null,node)
        update(work,sheet(s),target,node)
      }
    }
    function handle(e){
      const node=e.target.closest(e.type==='change'?'select[data-ab]':'button[data-ab]')
      if(!node)return
      operate(node)
    }
    for(const el of [work,used,visit]){
      el.addEventListener('click',handle)
      el.addEventListener('change',handle)
    }
    if(saved){
      s=saved.s
      v=saved.v
      work.innerHTML=sheet(s)
      used.innerHTML=rewrite(s)
      visit.innerHTML=transfer(v)
      for(const id of saved.open){
        const n=article.querySelectorAll('.ab-study details')[id]
        if(n)n.open=true
      }
      saved=null
    }
    return ()=>{
      saved={s,v,announcement:live.textContent,open:Array.from(article.querySelectorAll('.ab-study details'),(d,i)=>d.open?i:-1).filter(i=>i>=0)}
    }
  }
  return {mount,slot,original}
})()
