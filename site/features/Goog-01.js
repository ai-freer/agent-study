;(()=>{
  'use strict'
  const menu=[
    ['experiment','来信里的两个时刻'],['curtain-desk','今天谁来派人'],['curtain-draft','复核与回信'],
    ['curtain-read','把分工写成程序'],['curtain-sound','给鸟鸣编目']
  ]
  const link=(path,text)=>`<a href="#source/${path}">${text}</a>`
  const original=(id,text)=>link('Goog-01/'+id,text)
  const book=(path,text)=>`<a href="#learn/${path}">${text}</a>`
  const btn=(id,label,cls='',extra='')=>`<button type="button" data-cur="${id}" class="${cls}" ${extra}>${label}</button>`
  const pick=(id,label,options,selected)=>`<label class="cur-choice"><span>${label}</span><select data-cur-field="${id}">${Object.entries(options).map(([k,x])=>`<option value="${k}"${selected===k?' selected':''}>${x}</option>`).join('')}</select></label>`
  const group=(key,contents)=>`<div data-cur-box="${key}" class="cur-box"><div class="cur-sheet">${contents}</div><div class="cur-voice" role="status" aria-atomic="true"></div></div>`
  const controls=(undo,reset,title)=>`<div class="cur-end">${btn('undo','撤回一步','ft-text',undo?'':'disabled')}${btn(reset,title,'ft-reset')}</div>`
  const strip=(entries,kind='')=>`<dl class="cur-ledger ${kind}">${entries.map(([key,item])=>`<div><dt>${key}</dt><dd>${item}</dd></div>`).join('')}</dl>`

  // In this estimate, the person setting the budget can inspect an overrun
  // without spending the budget. Work performed by the model and code differs.
  const readPlans={pack:'一次填完',chain:'接力加批注',split:'各读一份原信'}
  const joins={agent:'再请模型汇总',tone:'程序按语气排队',rule:'程序核对现场条件'}
  const seats={one:1,two:2,four:4}
  const intake=()=>({need:'four',plan:'split',seats:'four',join:'agent'})
  const assignment={tag:'只交一个类别',four:'分开读四项，再给去向'}
  const parts=[
    ['语气','客气，没催回电'],['关键词','票 19:30，短信 19:00'],
    ['类别','票务 · 时间核实'],['紧急度','观众在门口，需当班核时']
  ]
  function estimate(p){
    const four=p.need==='four',split=p.plan==='split',pack=p.plan==='pack'
    const jobs=[],issues=[]
    const add=(who,begin,time,answer,isCode=false)=>jobs.push({who,begin,end:begin+time,answer,isCode})
    const due='立即交值班核时',bad=p.join==='tone'&&!pack
    const outcome=!four?'票务 · 时间核实':bad?'放入缓办队列':due
    if(pack){
      add(four?'通读':'分类',0,4,four?'客气，两个时刻，票务，现场待核。'+due:outcome)
    }else{
      parts.forEach(([name,x],i)=>{
        const batch=split?Math.floor(i/seats[p.seats]):i
        add(name,4*batch,4,x)
      })
      const at=jobs.at(-1).end
      add('汇合',at,p.join==='agent'?4:2,outcome,p.join!=='agent')
    }
    const seconds=jobs.at(-1).end,calls=jobs.filter(j=>!j.isCode).length
    if(four&&!split)issues.push(pack?'四个字段同出一份回答，交不出四份互不参考的读件。':'第二位已经看过第一位的批注。后来即使不同意，独立初读也无法补回。')
    if(four&&bad)issues.push('这套规则只听到了「不用急着回电」，把已经在门口的人排到了后面。')
    if(calls>4)issues.push(`模型超出 ${calls-4} 次。汇总也用了模型。`)
    if(seconds>8)issues.push(`过了交接点 ${seconds-8} 秒。第 8 秒结束时只完成了 ${jobs.filter(x=>x.end<=8).length} 项。`)
    const note=issues.length?issues.join(' '):!four?pack?'类别已够。一次普通调用就有了所需结果。':'拿到了类别。若只交这一项，另外三张判断和汇合能省掉。':
      '四份读件可分别复查。是否现在转交，取决于人在门口、同一场出现两个时刻。仍然不知道哪个是开演时间。'
    return {jobs,seconds,calls,outcome,issues,note}
  }
  const planLabel=p=>[assignment[p.need],readPlans[p.plan],...(p.plan==='split'?[seats[p.seats]+' 席']:[]),...(p.plan==='pack'?[]:[joins[p.join]])].join(' · ')
  const bill=v=>`${v.calls} 次模型调用，${v.seconds} 秒`
  const signed=n=>n>0?'多 '+n:n<0?'少 '+(-n):'相同'
  const stamp=v=>v.issues.length?'退回':'可接单'
  function comparison(fixed,p,r){
    if(!fixed)return '<p class="cur-small">留一份排法再改，能对照同一封信的两笔账。</p>'
    const a=estimate(fixed)
    const delta=(n,u)=>n?signed(n)+' '+u:'不变'
    return `<div class="cur-saved"><b>留存的方案 · ${stamp(a)}</b><p>${planLabel(fixed)}</p>
      <p>${bill(a)}。${a.outcome}。</p>
      <p>${p.need!==fixed.need?'交付要求也变了，不能用快慢判优。':'本次相对留存方案，'}模型调用${delta(r.calls-a.calls,'次')}，用时${delta(r.seconds-a.seconds,'秒')}。</p></div>`
  }
  function timeChart(r){
    // Fixed 20s scale across every arrangement. Labels stay in HTML so they
    // don't shrink along with the marks on a narrow screen.
    return `<figure class="cur-chart"><figcaption><b>收件排程</b><span>从收到原信起算 · 秒</span></figcaption>
      <div class="cur-axis" aria-hidden="true"><span></span><div>${[0,4,8,12,16,20].map(t=>`<i style="left:${t*5}%">${t}</i>`).join('')}</div><span>起止秒</span></div>
      ${r.jobs.map(j=>`<div class="cur-row"><b>${j.who}</b><div class="cur-track" aria-hidden="true"><i class="${j.isCode?'cur-code':'cur-model'}" style="left:${j.begin*5}%;width:${(j.end-j.begin)*5}%"></i></div><span>${j.begin}–${j.end}</span></div>`).join('')}
      <div class="cur-key"><span><i class="cur-model"></i>模型 4 秒</span><span><i class="cur-code"></i>程序 2 秒</span><span><i class="cur-limit"></i>第 8 秒交接</span></div></figure>`
  }
  function inboxView(state){
    const {plan:p,kept}=state
    const r=estimate(p)
    const readHint=p.plan==='pack'?'只调一次模型，答案写在同一份表里。':p.plan==='chain'?'每一位都能读原信和前一位的批注，等最后一位写完再汇合。':
      `四位各拿到原信，互不看批注。${seats[p.seats]===1?'只剩一席，四位排队，隔离仍然有效。':'空出一席就可以读下一项。'}`
    const joinHint=p.plan==='pack'?'':p.need==='tag'?'仍按这套排法跑完，交接时只取类别，去向作废。':p.join==='tone'?'程序只看语气。':p.join==='rule'?'程序核对是否当场有时间疑问。':'汇总者再读四份判断。'
    const same=kept&&planLabel(kept)===planLabel(p)
    return `<div class="cur-picks">
      ${pick('need','交付要求',assignment,p.need)}${pick('plan','怎样读这封信',readPlans,p.plan)}
      ${p.plan==='split'?pick('seats','同时可用的席位',{one:'1 席',two:'2 席',four:'4 席'},p.seats):''}
      ${p.plan!=='pack'?pick('join','谁来汇合',joins,p.join):''}</div>
      ${timeChart(r)}
      <div class="cur-result"><div><b>${stamp(r)}</b><strong>${bill(r)}</strong></div>
      <p>拟交　${r.outcome}</p><p>${r.note}</p></div>
      <div class="ft-actions">${btn('pin',same?'已留作对照':'留作对照','',same?'disabled':'')}${btn('restore','换回留存方案','ft-text',kept&&!same?'':'disabled')}</div>
      ${comparison(kept,p,r)}
      <p class="cur-small">${readHint}${joinHint}</p>
      ${strip(r.jobs.map(j=>[j.who,j.answer]),'cur-slips')}
      ${controls(state.undo.length,'reset','重新收信')}`
  }
  function receipt(){
    const dial=(m,h)=>`<svg viewBox="0 0 74 74" aria-hidden="true" fill="none" stroke="currentColor">
      <circle cx="37" cy="37" r="34" stroke-width="1.5"/><circle cx="37" cy="37" r="30" stroke-dasharray="1 2.142"/>
      ${Array.from({length:12},(_,i)=>`<path d="M37 7v${i%3?3:6}" transform="rotate(${i*30} 37 37)" stroke-width="2"/>`).join('')}
      <path d="M37 37V19" transform="rotate(${h} 37 37)" stroke-width="4" stroke-linecap="round"/>
      <path d="M37 40V12" transform="rotate(${m} 37 37)" stroke-width="2" stroke-linecap="round"/><circle cx="37" cy="37" r="2.5" fill="currentColor"/></svg>`
    return `<figure class="cur-letter">
      <div class="cur-mail"><span>小剧场 · 今晚的《潮汐》</span>
      <p>「谢谢，不用急着回电话。我已经在门口了。票和短信写的时间不一样，到底几点开演？先别帮我改票。」</p></div>
      <div class="cur-clocks"><div>${dial(180,225)}<span>票面 A17<b>19:30</b></span></div><div>${dial(0,210)}<span>短信 M9<b>19:00</b></span></div></div>
    </figure>`
  }


  // A separate commission. Keep archive contents out of the live markup until
  // someone actually opens them. A later, shorter reply cannot erase a source.
  const catalogs={move:'卷一',entry:'卷二',memo:'卷三',unsigned:'卷四'}
  const actors={pair:'程序 · 只查两处',rule:'程序 · 按编号追查',single:'一位 Agent 自查',hub:'协调员派给专岗',tree:'协调员派给组长',peers:'入口交给同伴接力'}
  const agencies={ticket:'票务',sms:'短信',seal:'场务'}
  const handover={full:'附字段与原句',short:'只报时刻'}
  const multi=mode=>['hub','tree','peers'].includes(mode)
  const isFixed=mode=>['pair','rule'].includes(mode)
  const newDesk=(volume='move',mode='pair',form='full')=>({volume,mode,form,events:[],answer:'',pending:''})
  const archive={
    move:{sms:'M9 · B6 · 今晚改为 19:00 开演。改时单 C7。',key:'C7',seal:'C7 · B6 · 已签。今晚改为 19:00 开演，原票仍有效。'},
    entry:{sms:'M9 · B6 · 19:00 入场。'},
    memo:{sms:'M9 · B6 · 19:00 开演。改时单号一栏空着。附言「临时换场，吴老师把签好的那页夹进交班本了。」',key:'交班本',seal:'交班本第 9 页 · B6 · 改时单 C9 已签。原票仍有效，今晚改为 19:00 开演。'},
    unsigned:{sms:'M9 · B6 · 今晚改为 19:00 开演。改时单 C8。',key:'C8',seal:'C8 · B6 · 待签。尚未核定开演时间。'}
  }
  const captions={ticket:'调票根 A17',sms:'读短信 M9',both:'并查 A17 和 M9'}
  const judgements={early:'按 19:00 核时',late:'按 19:30 核时',hold:'暂挂，请场务确认'}
  const guide={
    pair:'程序把两份原件一起调入。汇合后结束，没有再查其他材料的分支。',
    rule:'程序先并查票根和短信。若「改时单号」栏有编号，再按号查场务。',
    single:'你替一位 Agent 选工具。每次调一处，下一次能看到之前的全部回件。',
    hub:'你替协调员选专岗。可一回派两位，每次都由协调员拿回原件或摘要，再决定让谁查。',
    tree:'上级只派到部门。票务组长能分给票根岗和短信岗，场务组长分给值班岗。每次召集一组，组长还要派一次。',
    peers:'你替入口选第一人。此后由刚查完的同伴选择下一位，只能转给其他人。组内共用已交的凭据，入口不再派单。'
  }
  const deskBill=d=>{
    const calls=d.events.reduce((n,e)=>n+e.calls,d.pending?1:0)
    const tools=d.events.reduce((n,e)=>n+e.records.length,0)
    return `${d.events.length} 轮调取，${tools} 次读档，${calls} 次模型调用`
  }
  function facts(d){
    const seen=new Set(),brief=new Set()
    for(const e of d.events)for(const doc of e.records){
      if(doc.short)brief.add(doc.id)
      else seen.add(doc.id)
    }
    const ticket=seen.has('ticket'),sms=seen.has('sms'),seal=seen.has('seal')
    // Only the returned SMS can disclose a follow-up. No branch may infer
    // it from the catalogue number or a clock reading alone.
    const key=sms?archive[d.volume].key:''
    const need=key&&!seal
    const complete=ticket&&sms&&!need
    const result=!complete?'':!key?'late':d.volume==='unsigned'?'hold':'early'
    const unresolved=[...brief].filter(id=>!seen.has(id))
    const left=[]
    if(!ticket)left.push('票根的场次与字段')
    if(!sms)left.push('短信的场次与字段')
    if(need)left.push(key+(key==='交班本'?'里的':' 的')+'签字记录')
    const max=d.events.length>=3
    const stop=result?'done':max?'limit':d.events.length&&(d.mode==='pair'||d.mode==='rule'&&key==='交班本')?'fixed':''
    let message='票面和短信还没有核过。先决定第一轮调谁。'
    if(result==='late')message='A17 的开演和 M9 的入场属于同一场，两个字段不同。'
    else if(result==='early')message='两张纸写的都是开演。已取得同场次的签字改时单，可以核对新旧顺序。'
    else if(result==='hold')message='两个开演时间冲突，场务只留下一份待签记录。不能用短信代替签字。'
    else if(d.events.length){
      message=`还缺${left.join('、')}。`
      if(unresolved.length)message+=`${unresolved.map(k=>agencies[k]).join('、')}只交了摘要。换成附原句后，旧摘要不会自动补齐。`
      if(stop==='limit')message+='调取已满三轮，自动停下交人核对。'
      if(stop==='fixed')message+=d.mode==='pair'?'只读两处的排法到此结束。':'程序没有在编号栏读到索引，没读懂附言。'
    }
    if(d.pending)message='协调员已派到'+d.pending+'组，花了 1 次调用。组长还没有派人读档。'
    return {ticket,sms,seal,key,result,stop,message}
  }
  function offered(d,f=facts(d)){
    if(f.stop)return []
    if(isFixed(d.mode))return d.events.length?['seal']:['both']
    if(d.mode==='tree')return d.pending==='票务'?['both','ticket','sms']:d.pending==='场务'&&f.key?['seal']:[]
    const available=['ticket','sms']
    if(f.key)available.push('seal')
    if(d.mode==='peers')return available.filter(k=>k!==d.events.at(-1)?.which)
    if(d.mode!=='single')available.unshift('both')
    return available
  }
  const labelFor=(id,key)=>id==='seal'?(key==='交班本'?'找场务读交班本':'查场务单 '+key):captions[id]
  function sender(d){
    if(d.pending)return d.pending+'组长'
    if(d.mode==='peers')return d.events.length?agencies[d.events.at(-1).which]+'岗':'入口'
    return isFixed(d.mode)?'程序':d.mode==='single'?'同一位 Agent':'协调员'
  }
  function fetchDocs(d,which){
    const f=facts(d)
    if(!offered(d,f).includes(which))return false
    const ids=which==='both'?['ticket','sms']:[which]
    const short=multi(d.mode)&&d.form==='short'
    const row=archive[d.volume]
    const records=ids.map(id=>{
      const full=id==='ticket'?'A17 · B6 · 原定 19:30 开演。':row[id]
      const body=short?(id==='ticket'?'19:30':id==='sms'?'19:00':d.volume==='unsigned'?'时刻未报':'19:00'):full
      return {id,short,body,repeat:d.events.some(e=>e.records.some(x=>x.id===id&&x.short===short))}
    })
    const {mode}=d
    const destination=ids.map(id=>agencies[id]+'岗').join('、')
    const department=which==='seal'?'场务组长':'票务组长'
    let route=sender(d)+' → '+labelFor(which,f.key),counts='程序取数',calls=0
    if(mode==='single'){calls=1;counts='选工具 1'}
    if(mode==='hub'||mode==='tree'){
      route='协调员 → '+(mode==='tree'?department+' → ':'')+destination
      calls=1+(mode==='tree'?1:0)+ids.length
      counts='协调 1'+(mode==='tree'?' ＋ 组长 1':'')+' ＋ 专岗 '+ids.length
    }
    if(mode==='peers'){
      route=sender(d)+' → '+destination
      calls=d.events.length?1:2
      counts=(d.events.length?'':'入口 1 ＋ ')+'专岗 1'
    }
    d.events.push({which,records,calls,counts,route})
    d.pending=''
    d.answer=''
    return true
  }
  function ruling(d,f){
    if(!d.answer)return ''
    const q=d.answer
    if(q===f.result)return q==='hold'?'交场务核时，附上待签的 C8。没有依据挑一个时间告诉观众。':q==='early'?`采用${f.key==='交班本'?'交班本第 9 页 C9':' C7'} 的同场签字记录。19:00 开演，保留旧票。`:'19:00 是入场，19:30 才开演。原票无须改动。'
    if(!f.result){
      if(q==='hold')return f.stop?'交接时列出这份缺口，仍不能把空白当作确认。':'可以先停下，但这轮还有查证机会。'
      return '不能签这张核时单。即使碰巧猜中了，手上的材料也支持不了。'
    }
    if(f.result==='hold')return 'C8 没有签字。旧时刻和新时刻都不能确认为最终安排。'
    if(q==='hold')return '这里已经有足够材料。先核对是否同一场，再看时间字段或改时单。'
    return f.result==='early'?'仅看原票会把后来的同场签字改时单丢掉。':'把入场当作开演，观众会提前半小时等开场。'
  }
  function routeGlyph(d){
    const {mode}=d
    const node=(x,y,t,who='model')=>`<g class="cur-${who}-node" transform="translate(${x} ${y})">${who==='model'?'<circle r="13"/>':'<rect x="-13" y="-13" width="26" height="26" rx="2"/>'}<text y="0.5">${t}</text></g>`
    const line=(path,helper=false)=>`<path d="${path}" class="${helper?'cur-dotted':''}"/>`
    const fixed=isFixed(mode),single=mode==='single',peers=mode==='peers',tree=mode==='tree'
    const source=node(84,18,peers?'入':single?'查':fixed?'程':'协',fixed?'tool':'model')
    const bottom=(y,asTools=false)=>[24,84,144].map((x,i)=>node(x,y,['票','信','场'][i],asTools?'tool':'model')).join('')
    let edges='',marks='',label=''
    if(tree){
      edges=line('M84 18 54 56 24 96M54 56 84 96M84 18 144 56V96')
      marks=node(54,56,'组')+node(144,56,'组')+bottom(96)
      label='两级派单，组长再分'
    }else if(peers){
      const start=d.events[0]?.which
      edges=line(start==='ticket'?'M84 18 24 96':start?'M84 18V56':'M84 18 24 96M84 18V56',true)+line('M24 96 84 56 144 96Z')
      marks=node(24,96,'票')+node(84,56,'信')+node(144,96,'场')
      label=start?'虚线为首棒，三岗互通':'虚线可选首棒，三岗互通'
    }else if(fixed){
      edges=line('M84 18 24 56 84 96 144 56 84 18')
      marks=node(24,56,'票','tool')+node(144,56,'信','tool')+node(84,96,'合','tool')
      if(mode==='rule'){edges+=line('M84 96H144',true);marks+=node(144,96,'场','tool')}
      label=mode==='rule'?'有编号才走虚线':'两张合起来就停'
    }else{
      edges=line('M24 88 84 18 144 88M84 18V88')
      marks=bottom(88,single)
      label=single?'一人直查三种工具':'一层派单，三岗回报'
    }
    return `<figure class="cur-graph"><svg viewBox="0 0 168 114" aria-hidden="true" fill="none">${edges}${source}${marks}</svg><figcaption>${label}</figcaption></figure>`
  }
  function rounds(d){
    return `<ol class="cur-rounds">${d.events.map((e,i)=>`<li><div><b>第 ${i+1} 轮　${e.route}</b><small>${e.counts}，共 ${e.calls} 次模型调用</small></div>
      ${e.records.map(r=>`<p><b>${agencies[r.id]}${r.repeat?' · 重读':''}</b>　${r.short?'摘要仅存 · ':''}${r.body}</p>`).join('')}</li>`).join('')}</ol>`
  }
  function prior(d){
    const f=facts(d)
    return `<details class="cur-prev"><summary>前案 · ${catalogs[d.volume]} · ${actors[d.mode]}<span>${deskBill(d)}</span></summary>${rounds(d)}
      <p>${f.message}</p>${d.answer?`<p>${judgements[d.answer]}。${ruling(d,f)}</p>`:''}</details>`
  }
  function deskView(state){
    const d=state.desk,f=facts(d)
    const choices=offered(d,f)
    const needsTeam=d.mode==='tree'&&!f.stop&&!d.pending
    const prompt=needsTeam?'选择部门':d.mode==='peers'&&d.events.length?'决定下一棒':isFixed(d.mode)?'执行下一步':'选择下一步'
    const changed=multi(d.mode)&&!f.stop
    const title=f.stop==='done'?'材料已核完':f.stop?'交接时仍有缺口':sender(d)+prompt
    return `<div class="cur-picks">${pick('volume','案卷',catalogs,d.volume)}${pick('mode','怎么调取原件',actors,d.mode)}</div>
      <div class="cur-guide">${routeGlyph(d)}<div><p>${guide[d.mode]}</p><p class="cur-small">方框是程序或读档工具，圆圈是模型岗位。票、信、场分别指票务、短信、场务。连线表示可走的关系。</p></div></div>
      ${changed?pick('form','从下一次起，专岗交回',handover,d.form):''}
      <div class="cur-cue"><b>${title}</b><span>${deskBill(d)}</span></div>
      ${needsTeam?`<div class="ft-actions">${btn('send-box','交票务组长')}${f.key?btn('send-stage','交场务组长'):''}</div>`:''}
      ${choices.length?`<div class="ft-actions">${choices.map(k=>btn('read-'+k,labelFor(k,f.key),choices.length===1?'ft-primary':'')).join('')}</div>`:''}
      ${rounds(d)}
      <p class="cur-advice">${f.message}</p>
      ${d.events.length&&!d.pending?`<p class="cur-question">现在肯在核时单上写什么？</p>
        <div class="ft-actions">${Object.entries(judgements).map(([k,label])=>btn('judge-'+k,label,'',`aria-pressed="${d.answer===k}"`)).join('')}</div>
        ${d.answer?`<p class="cur-verdict"><b>${d.answer===f.result?'依据成立':d.answer==='hold'?'暂挂':'依据不足'}</b>　${ruling(d,f)}</p>`:''}
        <div class="ft-actions">${btn('repeat','另开同卷副本','ft-text')}</div>`:''}
      ${state.prev?prior(state.prev):''}
      ${controls(state.undo.length,'reset','重置案卷与对照')}`
  }


  // The critic and the duty manager have different inputs. Reviews are
  // append-only in one run. The rewind control starts a counterfactual branch.
  const draftText=n=>n===0?'今晚 19:00 开演，19:30 入场。':n===1?'您好！今晚 19:00 开演，19:30 入场。感谢您的耐心。':'您好，今晚 19:00 入场，19:30 开演。原票不动。'
  const newDraft=()=>({phase:'critique',scope:'digits',round:1,version:0,calls:1,letters:0,history:[['第 1 稿 · 生成',draftText(0)]],tip:''})
  const reviewChoices={digits:'摘要只留两个时刻',fields:'带入原件的字段名'}
  const phaseText={critique:'等模型复核',revise:'等修改下一稿',wait:'已暂停，等值班回函',done:'值班已批准，留存答复',limit:'达到上限，交给值班改写'}
  function draftAction(d,key){
    const first=d.version!==2
    const add=(name,value)=>{d.history.push([name,value]);d.tip=value}
    if(key==='propose'&&['critique','revise','wait'].includes(d.phase)){
      d.tip=d.phase==='wait'?'模型放行只把草稿送到了值班席。还没收到这版的人工回函。':d.phase==='revise'?'这一稿已退回。改稿后要重新送审。':'草稿还没核过，更没有值班批准。'
    }else if(key==='critic'&&d.phase==='critique'){
      d.calls++
      const pass=d.scope==='digits'||!first
      d.phase=pass?'wait':d.round===3?'limit':'revise'
      const reason=pass?d.scope==='digits'?'两个时刻都在，按摘要通过。摘要没保留入场和开演的对应关系。':'两组时间与字段逐项相符，复核通过。':'退回。把 19:00 标成开演，和 M9 的入场字段相反。'
      add(`第 ${d.round} 稿 · 模型复核`,reason)
      if(pass)add(`请示 H${d.round}`,`消息系统把第 ${d.round} 稿送给值班经理。等回信时停止生成，未答复观众。`)
    }else if(key==='reply'&&d.phase==='wait'){
      d.letters++
      d.phase=!first?'done':d.round===3?'limit':'revise'
      add(`回函 H${d.round}`,first?'退回。值班经理对过票根和短信，入场写成了开演。请保留字段，重新送审。':`值班经理核对 B6，批准第 ${d.round} 稿。只保留核准文本，未向观众发送。`)
    }else if(['polish','bind'].includes(key)&&d.phase==='revise'){
      d.calls+=2
      d.version=key==='polish'?1:2
      add('改写提示',key==='polish'?'语气再客气一些，时刻按上一版保留。':'从 M9 提取入场，从 A17 提取开演。分别保留字段名和对应时刻。')
      d.round++
      d.phase='critique'
      add(`第 ${d.round} 稿 · 生成`,draftText(d.version))
    }else return false
    if(d.phase==='limit')d.tip+=' 三稿额度已满。停止自动修改，带上原件移交，未获批准。'
    return true
  }
  function draftView(state){
    const d=state.draft
    const choices={
      critique:()=>pick('scope','这次给复核者看',reviewChoices,d.scope)+btn('critic','请模型核稿','ft-primary'),
      wait:()=>btn('reply',`拆开回函 H${d.round}`,'ft-primary'),
      revise:()=>btn('polish','让措辞更客气')+btn('bind','要求逐字段重写')
    }
    return `<div class="cur-proof"><p><b>卷二 · B6</b>　短信 M9 写「19:00 入场」，票根 A17 写「19:30 开演」。</p>
      <p class="cur-line"><b>第 ${d.round} 稿</b>　${draftText(d.version)}</p></div>
      <div class="cur-cue"><b>${phaseText[d.phase]}</b><span>${d.calls} 次模型调用 · ${d.letters} 封已收回函</span></div>
      ${choices[d.phase]?`<div class="ft-actions">${choices[d.phase]()}${btn('propose','直接当作获批')}</div>`:''}
      ${d.tip?`<p class="cur-advice">${d.tip}</p>`:''}
      <p class="cur-small">按每稿生成 1 次、每次模型复核 1 次、每次改写提示 1 次估算。人工等待另计，不折算成模型调用。</p>
      ${d.history.length>1?strip(d.history,'cur-edits'):''}
      ${controls(state.undo.length,'reset','从第一稿重试')}`
  }

  // Each slot takes its input at the start of a 4-second interval.
  // Recompute actual available outputs from receipt times, including failures.
  const slots={'':'未排','a':'第 1 段 · 0–4 秒','b':'第 2 段 · 4–8 秒','c':'第 3 段 · 8–12 秒'}
  const reasons={none:'请选择凭据',parallel:'封套给出站号，能直接查册',wait:'站号得从音轨末尾读出',capacity:'分到两席就能同时拿到结果'}
  const notices={none:'请选择一条来信',three:'工作台临时增加一个空席',label:'文件名改了，封套内容未变',lost:'封套缺站号，音轨末尾仍有口述'}
  const promises={none:'选择给馆员的答复',on:'第 8 秒给全卡',more:'申请把全卡改约到第 12 秒',extra:'加一个空席，按原时交全卡'}
  const tasks={listen:'听音',place:'查地',compose:'编目'}
  const newSound=()=>({second:false,listen:'',place:'',compose:'',reason:'none',notice:'none',promise:'none',report:null})
  function runSound(s){
    if(Object.keys(tasks).some(k=>!s[k]))return {events:[],errors:['每道工序都要有一段排期。']}
    const valid=new Set(),events=[],errors=[]
    let finish=0
    ;['a','b','c'].forEach((key,i)=>{
      const batch=Object.keys(tasks).filter(k=>s[k]===key)
      if(!batch.length)return
      const at=i*4
      if(batch.length>2){
        errors.push(`第 ${at} 秒同时要三席，工作台只能开两席。整批未启动。`)
        events.push([`${at}–${at+4} 秒`,'超过席位，未开工'])
        return
      }
      const passed=[]
      const notes=batch.map(k=>{
        const needs=k==='compose'?['listen','place']:k==='place'&&s.second?['listen']:[]
        const missing=needs.filter(dep=>!valid.has(dep))
        if(missing.length){
          const why=k==='place'?'没有站号，无法定位名册':`缺${missing.map(m=>tasks[m]).join('、')}回件`
          const source=missing.map(dep=>s[dep]===key?`${tasks[dep]}也在这一段，开头交不出结果。`:s[dep]>key?`${tasks[dep]}排在后面。`:`${tasks[dep]}之前没有完成。`).join('')
          errors.push(`第 ${at} 秒启动${tasks[k]}时，${why}。${source}`)
          return tasks[k]+'未完成'
        }
        passed.push(k)
        return (s.second?{listen:'听出一声长鸣，末尾报站 L6',place:'L6 对应石滩',compose:'成卡「石滩 · 一声长鸣」'}:
          {listen:'听出两声短鸣',place:'J4 对应苇塘',compose:'成卡「苇塘 · 两声短鸣」'})[k]
      })
      for(const k of passed)valid.add(k)
      if(passed.includes('compose'))finish=at+4
      events.push([`${at}–${at+4} 秒`,notes.join('。')+'。'])
    })
    if(!s.second&&finish>8)errors.push('成卡比约定晚了 4 秒。检查哪两个输入在开头就已经齐了。')
    if(s.reason==='none')errors.push('请选一条这次排班真正依赖的凭据。')
    else if(s.reason==='capacity')errors.push('席位只保证可以开工，缺的输入要看上一段的回件。')
    else if(s.reason!==(s.second?'wait':'parallel'))errors.push(s.second?'新封套已没有站号。这次得看音轨何时给出站号。':'这份封套已经写明 J4，启动查地不用先听完整段。')
    if(!s.second&&s.notice!=='lost')errors.push(({none:'还需要指出什么时候得重排。',three:'多一个空席没有改变任何输入。',label:'改名后 J4 仍在，查册的起点没有变。'})[s.notice])
    if(s.second&&s.promise!=='more')errors.push(({none:'还要告诉馆员，原来约定的时间能否保住。',extra:'多一席也不能提前读到下一道工序的输入。',on:'查地依赖站号，编目依赖查地。三道各用四秒，原时限留不下三段。'})[s.promise])
    return {events,errors}
  }
  function soundView(state){
    const s=state.sound,r=s.report,ok=r&&!r.errors.length
    return `<div class="cur-sound">
      ${s.second?'<p class="cur-history">上一次　0–4 秒听音与查地，4–8 秒编目，按时交全卡。</p><p><b>换来一盘散带。</b>封套缺站号，只有音轨末尾的口述报站还在。上一次的排期留在下面，馆员仍想八秒拿到全卡。</p>':'<p><b>第一盘 · K2 封套</b>　标有站号 J4。现场笔记只有「风大」，站名要用站号查名册。</p>'}
      <div class="cur-board">${Object.entries(tasks).map(([key,name])=>pick(key,name,slots,s[key])).join('')}</div>
      ${pick('reason','查地开工的依据',reasons,s.reason)}
      ${s.second?pick('promise','给馆员的交付承诺',promises,s.promise):pick('notice','哪封来信会使本来的排法失效',notices,s.notice)}
      <div class="ft-actions">${btn('check-sound','按这张表试排','ft-primary')}${ok&&!s.second?btn('next-sound','拿这张表接下一盘'):''}</div>
      ${r?`<div class="cur-check">${r.events.length?strip(r.events):''}
      ${ok?`<p class="cur-advice">${s.second?'第 12 秒才有全卡。只需按站号接着查，程序能写清先后。先约好新的交期，或在第 8 秒只交两份材料。若附回可信的站号索引，同样两席又能按原时交齐。':'第 8 秒刚好成卡。两份输入各自齐备，编目等两份回件。留住这张表，再用你选出的变化试试。'}</p>`:`<ul>${r.errors.map(e=>`<li>${e}</li>`).join('')}</ul>`}</div>`:''}
      ${controls(state.undo.length,'reset','从第一盘重做')}</div>`
  }


  const renderers={inbox:inboxView,desk:deskView,draft:draftView,sound:soundView}
  const empty=key=>({
    inbox:()=>({plan:intake(),kept:null}),
    desk:()=>({desk:newDesk(),prev:null}),
    draft:()=>({draft:newDraft()}),
    sound:()=>({sound:newSound()})
  })[key]()
  const fresh=key=>({...empty(key),undo:[]})
  const initial=key=>group(key,renderers[key](fresh(key)))
  function render(){
    return `<section id="experiment">
      <h2>一封来信，两个开演时间？</h2>
      ${receipt()}
      <p class="ft-intro">值班台有八秒钟决定把信交给谁。现场观众遇到时间疑问，立即转值班核对。起初要求分头读语气、关键词、类别、紧急度，谁也不能参考别人的判断。最后还要交一张去向单。</p>
      <p class="ft-note">每封信最多调用模型 4 次，交接最晚到第 8 秒。试改一处，让下面的排法能接单。剧场、时限、回件与耗时均为教学假设。只在本页估算，超出预算的排法也能对照。</p>
      ${initial('inbox')}
      <h3>汇合的人也要计一次吗？</h3>
      <p>Google Cloud 在 <strong>Parallel</strong> 一节用的正是客户反馈。四位专岗分别取情绪、关键词、类别、紧急度，原例还请最后一位 Agent 汇总。派出四路的流程预先写好，汇总时却可以有模型参与。这里假设每一位各调一次模型。原文没给出调用总数、单价或提速比例。</p>
      <p>试着只给一席。四份互不相看的读件现在得排队。再改为「接力加批注」。即使两张时间表完全一样，后面的人拿到的材料也变了。后者才有 <strong>Sequential</strong> 的输入依赖。像抽取、清洗、入库这样前一份产物直接交给下一岗，省了临时派单。若其中一道其实可以跳过，慢的那一道就会拖住全队。</p>
      <p>图中每次模型调用占 4 秒，程序汇合占 2 秒。分开读时，批次数是四除以可用席位向上取整。汇合一定等最后一份读件，不占前面四份的并行时间。只算这一封的关键路径，没加网络波动和其他来信排队。调用次数也不等于 Token 账单。</p>
      <p>把交付改成「只交一个类别」。这时连 Agent 都可以省下来，先试一次普通分类。<strong>这封信有四个字段，要求分别读才产生四份独立记录。</strong>即使四个窗口彼此隔离，同一模型仍可能犯相同的错。</p>
      <p class="ft-source">${original('s2-1','选型前四问 · 原件 38–47 行')}　${original('s2-4','串行与并行 · 73–91 行')}　${original('s3-1','原文有哪些数据')}　${original('s8-1','精读稿的反馈反例')}</p>
      </section>
      <section id="curtain-desk">
      <h2>要查清开演时间，轮到谁派人？</h2>
      <p>换一项委托。值班经理直接拿到上述来信和两个档号，收件的八秒预算到此结束。现在只查原件，不改票。每卷都是同一封信可能遇到的一种现场。先查卷一，看看两张原件够不够。</p>
      <p>剧场规定，核对同一场次的票根和短信，分清入场与开演。遇到改时，必须拿到相应的场务签字单。没有签字就留给人确认。取证最多三轮，证据齐了提前停。换案卷或分工会另开一个副本，上一份留作对照。</p>
      ${initial('desk')}
      <p class="ft-note">这一段只算取证。程序并查两份档案算一轮、两次读档，模型调用为零。单人每轮调一次模型选一件工具。多人时，协调、组内派单、专岗读件各算一次。接力由入口先调一次模型选人，专岗在一次调用中读件并决定移交。最终核时由你判断。轮数不能直接换算成秒。</p>
      <h3>同一处并行，有两种来路</h3>
      <p>在卷一，试试「程序 · 按编号追查」。再换协调员，头一轮也派两岗。两边可以在同一时刻收到相同的两张纸。有一边在收到任务之前，程序就知道该查哪两个档号。另一边花了一次模型调用，才挑出两岗。</p>
      <p>下一轮会分开得更明显。卷三保留了原话，编号栏却空着。只认编号的程序停下了。可以试着由一位 Agent 根据附言改查别处，再让几位同伴只报时刻。<strong>第二步取决于第一步带回什么。</strong>丢了线索，扩大并发也救不回来。若所有空编号都照同一条附言处理，给程序补一条规则也能走通。</p>
      <p>同是并行，指南里的 Parallel 指预先编排的多岗分读。这里程序同时调两份档案，只有并行读工具，没有另设两个推理者。<strong>Coordinator</strong> 可以临时拆题、串着派或同时派。原例让客服模型判断一条要求该交给订单、退货还是退款专岗。把拆题权再交给组长，才多出一层 <strong>Hierarchical task decomposition</strong>。在大型研究里，下一级可能真要重新规划。在这家剧场，若组长只会原样转告，每次就多了一笔交接。</p>
      <h3>有人接第一棒，就有人一直指挥吗？</h3>
      <p>试在卷一让同伴查票、读短信，再把问题交还票务。同一个问题绕了一圈。入口已经选过第一位，此后没有人在中央改派。Google 把这种允许任意同伴交流、互相交棒、经入口交回结果的协作叫 <strong>Swarm</strong>。原例让市场、工程与财务推敲同一套设计，彼此质疑可能找出新方案。核时只缺一张凭据，再争论一轮也造不出签字。</p>
      <p>原文 153–159 行一边允许同伴自行交接，一边提醒缺少模型统筹的代价。我的读法是缺一位持续掌舵的中心协调者，同伴仍能作决定。事先要定下共识、时限或交接次数等退出条件。这里把每一棒当作一轮，第三轮仍缺证据就停。三轮是本站给这封信的上限。</p>
      <p class="ft-source">${original('s2-2','模式之间的关系')}　${original('s2-4','协调、分层与蜂群 · 125–159 行')}　${book('0/1/sec-1-2','全景 §1.2 · 跨厂模式对照')}</p>
      <h3>先让一个人查到哪一步？</h3>
      <p>这份指南建议，决定要做 Agent 后，先给单个模型定义任务、操作条件和工具。如果同一位能根据票根、短信和附言选择下一步，就不急着拆岗。把已知材料、所选动作、工具新回件接成小循环，就是这里用到的 <strong>ReAct</strong>。原文的机器人走一段，看见新障碍，再选下一段。得到结论、达到上限或遇到无法继续的错误，都可以让它停下。</p>
      <p>工具回件若把入场误标成开演，记得再牢也只会把错误带给下一轮。排查时要能回到那张票和那条短信，逐项核对场次、来源和字段。文字解释再流畅，也补不出缺的凭据。</p>
      <p class="ft-source">${original('s2-3','单 Agent 与信息交接 · 51–69 行')}　${original('s2-5','ReAct 与工具观察 · 161–183 行')}　${link('Anth-01/s2-1','Anth-01 · 谁选下一步')}</p>
      </section>
      <section id="curtain-draft">
      <h2>两个时刻都写进去了，可以回信了吗？</h2>
      <p>另取卷二的一份固定副本，和上一段的取证进度分开。值班经理看过才可答复，最多出三稿。你替写信人选择给复核者的材料。复核者只能比对它看得见的内容。撤回只用于重新推演，真实回函不能这样收回。</p>
      ${initial('draft')}
      <h3>这里有三种不同的等待</h3>
      <p><strong>等核稿。</strong>生成者先写，另一个模型按标准通过、驳回或要求修改，这叫 Review and critique。即使第一稿就过，也至少多一次模型调用。让复核者只拿到两个时刻，检查得再严格也可能放过一封把两者写反的信。</p>
      <p><strong>等下一稿。</strong>让评估者指出问题，改写提示，再从会话里取回上一版继续打磨，这是 Iterative refinement 的一种写法。只要求客气一点，错误也能跟着上一稿留下来。这两种做法都是 <strong>Loop</strong> 的实现，可以用在同一条流程里。循环按预排步骤重做，途中也能检查是否退出。达到轮数上限，和改到合格，是两种结局。</p>
      <p><strong>等人批准。</strong>原文在 Human-in-the-loop 一节让系统暂停，通过外部消息渠道送出待审结果，再取回批准或修订意见。本例用 H 号把回信系到具体一稿。值班经理退回之后，要看下一稿再决定。这里没有真发消息，也没模拟对方要等多久。若要向观众承诺回复时间，这段等待也得计入。</p>
      <p class="ft-source">${original('s2-4','循环的两种实现 · 93–123 行')}　${original('s2-5','人工介入 · 185–193 行')}　${book('1/4/sec-4-1','产品 §4.1 · 离开页面后怎样等回信')}</p>
      </section>
      <section id="curtain-read">
      <h2>留下哪条边，换掉哪个岗位？</h2>
      <p>Google Cloud 把这篇指南的复核时间标为 2026 年 11 月 13 日。它给出四个起点。任务能否预先排好？人愿意等多久？一次请求能承担多少推理费？哪一步需要人作判断？这些问题可以在收件、取证、答复三处各问一次，答案往往不同。</p>
      <p>拿这家剧场来说，我会把高频来信先交给固定流程，核实附言才试单人追查。遇到选错工具、耗时上升或经常交不出结果，先查工具说明、上下文与岗位之间丢掉的字段。接着拿独立的旧案比一轮。限时相同，看哪一组能交出更多带原件的正确时刻。按同一费用上限再比一次，把超时、错场、送审后退回的都算进去。若单人总要翻许多互不相关的卷宗，分岗能稳定多查回可核证据，才值得加人。</p>
      <p>这个选择能被两份材料从相反方向检验。2025 年 6 月，Anthropic 的 Research 在广度研究中把不同公司的董事名单分开找，交回少量关键证据。2026 年 10 月，同一厂商在企业实践中建议把频繁互传上下文的工作收回，按需加载 Skills 和工具。需要共享每次改口的任务，转述会损失细节。两篇都没测过这家剧场。</p>
      <p class="ft-source">${link('Anth-02/s2-1','Anth-02 · 广度取证')}　${link('Anth-22/s2-1','Anth-22 · 哪些分工保留')}　${link('Anth-22/s2-3','按需加载')}　${book('2/4/sec-4-1','工程 §4.1 · 多个任务与同题协作')}</p>
      <h3>ADK 里的 Dynamic，谁在做决定？</h3>
      <p>原文最后介绍开源的 Agent Development Kit。把它的三种写法套回同一封信，能看出程序里的动态分支和模型临场选人之间的区别。</p>
      ${strip([
        ['Graph-based','把票根和短信各画成一个节点，两条边汇合到核时节点。图里还可以有条件分支和嵌套工作流。'],
        ['Dynamic','用程序写「有改时单号就按号查」，用循环限制重试。节点间可以直接传递带类型的结果，ADK 跟踪子节点执行并打检查点。这里可以完全不调用模型派单。'],
        ['Collaborative coordination','声明专岗，ADK 为每个子 Agent 生成委派工具。协调模型读懂请求，决定这次让哪几位去查。']
      ],'cur-adk')}
      <p>前面有三处信息要留心。四位分读时隔开上下文。来回改稿时保存稿号和原件。压缩回件时保留场次、时间的含义、签字状态和证据位置。哪怕恢复了所有节点的执行进度，也得另查这一稿有没有获批。</p>
      <p>指南建议用 Agent Gateway 管进出流量，Agent Identity 给每个工作负载绑定最小权限，Agent Registry 核对可用的工具和子 Agent。在剧场，先验证读件岗位没有改票权限，确认批准来自值班经理。2026 年 5 月的另一篇 Google 材料曾把 Managed Agents API 对 A2A 和平台治理安全的完整集成列为后续计划。那是当时特定入口的说明，接入时仍要按所用版本核验。</p>
      <p class="ft-source">${original('s2-6','ADK 的三种工作流 · 195–203 行')}　${original('s2-3','上下文与治理 · 67–69 行')}　${link('Goog-08/s2-3','Goog-08 · 归档时的集成范围')}</p>
      <p class="ft-note">原文谈到十一处示意图，本站收录的文字没有附图。上面的排程和岗位关系按文字另绘。${original('s3-2','核对图位')}　${original('s9-2','复读时需要重测的前提')}</p>
      </section>
      <section id="curtain-sound">
      <h2>换到声音档案馆，八秒能交一张卡吗？</h2>
      <p>馆员要一张鸟鸣卡。听音岗只读音轨，查地岗只按站号查名册，编目岗拿到两份回件才能写卡。每道工序各占一席、用 4 秒，只做一次。馆里有两席，从第 0 秒开始，第 8 秒要成卡。</p>
      <p class="ft-note">每段开头取输入，段尾才交出结果。把三道工序排进时间表，选出依据和会让你改动这张表的一封来信。</p>
      ${initial('sound')}
      </section>`
  }


  const field=k=>`[data-cur-field="${k}"]`
  const action=k=>`[data-cur="${k}"]`
  const copy=x=>JSON.parse(JSON.stringify(x))
  function edit(key,s,k,value){
    if(key==='inbox'){
      if(k==='pin'){
        if(s.kept&&planLabel(s.plan)===planLabel(s.kept))return false
        s.kept={...s.plan}
      }else if(k==='restore'&&s.kept)s.plan={...s.kept}
      else if(value&&Object.hasOwn(s.plan,k))s.plan[k]=value
      else return false
    }else if(key==='desk'){
      const d=s.desk
      if(k==='repeat'||k==='mode'||k==='volume'){
        if(d.events.length||d.pending)s.prev=d
        s.desk=newDesk(k==='volume'?value:d.volume,k==='mode'?value:d.mode,k==='repeat'?d.form:'full')
      }else if((k==='send-box'||k==='send-stage')&&d.mode==='tree'&&!d.pending&&!facts(d).stop){
        if(k==='send-stage'&&!facts(d).key)return false
        d.pending=k==='send-stage'?'场务':'票务'
        d.answer=''
      }else if(k==='form')d.form=value
      else if(k.startsWith('read-'))return fetchDocs(d,k.slice(5))
      else if(k.startsWith('judge-')){
        if(k.slice(6)===d.answer)return false
        d.answer=k.slice(6)
      }else return false
    }else if(key==='draft'){
      if(k==='scope'){s.draft.scope=value;s.draft.tip=''}
      else return draftAction(s.draft,k)
    }else if(key==='sound'){
      const a=s.sound
      if(k==='check-sound')a.report=runSound(a)
      else if(k==='next-sound'&&a.report&&!a.report.errors.length&&!a.second){
        a.second=true
        a.reason='none'
        a.report=null
      }else if(Object.hasOwn(a,k)){
        a[k]=value
        a.report=null
      }else return false
    }
    return true
  }
  function destination(key,s,k){
    if(k==='reset')return {inbox:field('need'),desk:field('volume'),draft:field('scope'),sound:field('listen')}[key]
    if(key==='desk'&&(k.startsWith('read-')||k.startsWith('send-')||k==='repeat'))
      return facts(s.desk).stop?action('judge-early'):'[data-cur^="read-"],[data-cur^="send-"]'
    if(k==='pin')return '.cur-saved'
    if(k==='next-sound')return field('listen')
    if(k==='check-sound'&&!s.sound.second&&!s.sound.report.errors.length)return action('next-sound')
    if(key==='draft'&&['reply','critic','bind','polish'].includes(k))
      return ({critique:field('scope'),wait:action('reply'),revise:action('polish')})[s.draft.phase]||'.cur-cue'
    return action(k)+':not(:disabled)'
  }
  function notice(key,s,k){
    if(k==='reset')return '本段已重置。'
    const lead=k==='undo'?'已撤回一步。':''
    if(key==='inbox'){
      const r=estimate(s.plan)
      return lead+(k==='pin'?'已保留对照。':'')+stamp(r)+'。'+bill(r)+'。'+r.note
    }
    if(key==='desk'){
      const f=facts(s.desk)
      if(k==='form')return '新回件将'+handover[s.desk.form]+'。先前的记录保持不变。'
      if(s.desk.answer)return lead+ruling(s.desk,f)
      const items=k.startsWith('read-')?s.desk.events.at(-1).records.map(x=>x.body).join(' '):''
      return lead+items+' '+deskBill(s.desk)+'。'+f.message
    }
    if(key==='draft')return lead+phaseText[s.draft.phase]+'。'+s.draft.tip
    if(k==='next-sound')return '第二盘缺站号，仍沿用刚才的排期。请重新判断。'
    if(s.sound.report){
      const delivery=s.sound.second?'全卡要到第 12 秒才能交，请先改约。':'第 8 秒按时交全卡。'
      return lead+(s.sound.report.errors.join(' ')||delivery)
    }
    return lead+'排期有改动，尚未重新试排。'
  }
  function mount(host){
    const state={inbox:fresh('inbox'),desk:fresh('desk'),draft:fresh('draft'),sound:fresh('sound')}
    function handle(e){
      const select=e.type==='change'
      const origin=e.target.closest(select?'select[data-cur-field]':'button[data-cur]')
      if(!origin||origin.disabled||!host.contains(origin))return
      const pane=origin.closest('[data-cur-box]')
      const key=pane.dataset.curBox,body=pane.querySelector('.cur-sheet')
      const s=state[key],k=select?origin.dataset.curField:origin.dataset.cur
      if(select&&(!origin.selectedOptions.length||origin.options[origin.selectedIndex].defaultSelected))return
      if(k==='reset')state[key]=fresh(key)
      else if(k==='undo'){
        if(!s.undo.length)return
        state[key]={...s.undo.pop(),undo:s.undo}
      }else{
        const {undo,...data}=s
        const next=copy(data)
        if(!edit(key,next,k,origin.value)||JSON.stringify(next)===JSON.stringify(data))return
        state[key]={...next,undo:[...undo.slice(-39),data]}
      }
      const current=state[key]
      featurePages.redraw(body,renderers[key](current),origin)
      if(!body.contains(origin)){
        const target=body.querySelector(destination(key,current,k))||body.querySelector('select,button:not(:disabled)')
        if(target){
          if(!target.matches('select,button'))target.tabIndex=-1
          target.focus({preventScroll:true})
          const box=target.getBoundingClientRect()
          if(box.height&&(box.top<104||box.bottom>window.innerHeight-10))target.scrollIntoView({block:'center'})
        }
      }
      pane.querySelector('.cur-voice').textContent=notice(key,current,k)
    }
    host.addEventListener('click',handle)
    host.addEventListener('change',handle)
  }
  window.studyFeatures['Goog-01']={title:'一封来信，哪一步还不能并行？',menu,render,mount}
})()
