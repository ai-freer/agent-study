;(()=>{
  'use strict'
  const menu=[['experiment','两个 67%'],['margin-clock','串回十二次请求'],['margin-check','五列都九成'],['margin-shortlist','两道预选门槛'],['margin-ledger','回到资料总账']]
  const act=(k,t,extra='')=>`<button type="button" data-mg="${k}" ${extra}>${t}</button>`
  const choose=(k,t,on)=>act(k,t,`aria-pressed="${on}"`)
  const primary=(k,t)=>act(k,t,'class="ft-primary"')
  const choice=(k,l,a,current)=>`<label class="mg-field"><span>${l}</span><select data-mg="${k}" name="mg-${k}">${Object.entries(a).map(([key,t])=>`<option value="${key}"${current===key?' selected':''}>${t}</option>`).join('')}</select></label>`
  const actions=(...els)=>'<div class="ft-actions">'+els.join('')+'</div>'
  const pair=(...els)=>'<div class="mg-pair">'+els.join('')+'</div>'
  const msg=(s,h,t)=>{s.feedback=[h,t]}
  const result=(id,s)=>!s.feedback?'':`<div class="mg-response">
      <strong id="mg-head-${id}" tabindex="-1" aria-describedby="mg-note-${id}">${s.feedback[0]}</strong><div id="mg-note-${id}">${s.feedback[1]}</div></div>`
  const refs=(...a)=>`<p class="ft-source mg-refs">${a.map(([route,name])=>`<a href="#${route}">${name}</a>`).join('　')}</p>`
  const n2=i=>String(i).padStart(2,'0')
  const fmt=x=>String(+x.toFixed(1))
  const seq=n=>Array.from({length:n},(_,i)=>i+1)
  const shown=a=>a.map(n2).join('、')||'无'
  const plate=(key,what,file,w,h,alt,explain)=>`<details class="mg-origin" data-mg-fig="${key}"><summary>${what}</summary><figure><img src="local-media/${file}" width="${w}" height="${h}" loading="lazy" alt="${alt}"><figcaption>${explain}</figcaption></figure></details>`
  const strategies={simple:'纯向量',mix:'普通混合',rerank:'普通混合再重排',context:'语境向量',both:'语境混合'}
  // Units here are tenths of a percentage point. Never round before subtracting.
  const start={simple:57,mix:50,rerank:35,context:37,both:29}
  const lengths={big:'15 万 Token 以上',short:'1,024 Token'}
  const first=()=>({base:'simple',prompt:'big',choice:'',feedback:null})
  function readings(s){
    const a=start[s.base],b=19
    return {before:fmt(a/10),points:fmt((a-b)/10),percent:Math.round((a-b)/a*1000)/10,quote:s.prompt==='short'?7:67}
  }
  function measure(s,k,v){
    if(k==='base'||k==='prompt'){s[k]=v;s.feedback=null;s.choice='';return}
    const {points,percent,quote}=readings(s)
    const trial=100-19/start[s.base]*(100-quote)
    const unit='相差 '+points+' 个百分点，相对少漏约 '+percent+'%。'
    const a=`${strategies[s.base]} → 语境混合再重排，前 20 段${unit}`
    const b=`在 ${lengths[s.prompt]} 的输入上，OpenAI 作者报告命中缓存后首字快 ${quote}%。`
    if(k==='join')msg(s,'连乘得到约 '+fmt(trial)+'%，却找不到对应的量。','这是假定两项都在依次缩短同一份耗时。第一项的分子是少漏的相关材料，第二项比较缓存命中前后的首字等待。连第一段原始毫秒数都没有。')
    if(k==='point')msg(s,'这句话会把百分点说大。',a+' 说「少漏 '+percent+' 个百分点」相当于从原始漏检率直接减去 '+percent+' 个百分点，结果会小于零。')
    if(k==='separate')msg(s,'可以分开写，附上两条适用范围。',a+' '+b+' 这是两套试验。检索用 Gemini Text 004 的跨领域均值。缓存指南限定在 GPT-5.6 之前的模型，摘录未给原始耗时。')
    s.choice=k
  }
  function seen(s){
    const {before,points,percent,quote}=readings(s)
    return `<div class="mg-spread">
      <div><span>Anthropic　检索</span><b>约 ${percent}%</b><strong>相关材料少漏</strong>
        ${choice('base','从哪组起算',strategies,s.base)}
        <p>${before}% → 1.9%</p>
        <div class="mg-bars" role="img" aria-label="漏检率以 6% 为满格，起点 ${before}%，终点 1.9%">
          <i style="width:${start[s.base]/60*100}%"></i><i style="width:${19/60*100}%"></i></div>
        <small>相差 ${points} 个百分点。${points} ÷ ${before} 约为 ${percent}%。</small></div>
      <div><span>OpenAI　缓存</span><b>${quote}%</b><strong>命中后首字更快</strong>
        ${choice('prompt','输入有多长',lengths,s.prompt)}
        <p>未命中 → 命中</p>
        <div class="mg-absence">没有给出两端的毫秒数</div>
        <small>沿用作者的「快 ${quote}%」。未给原始测量值，不反推毫秒。</small></div>
    </div>
    <p>给这两项结果拟一句话。你会怎样写？</p>
      ${actions(choose('join','连乘，报总省时',s.choice==='join'),choose('point','少漏 '+percent+' 个百分点',s.choice==='point'),choose('separate','分开报两个变化',s.choice==='separate'))}
    ${result('quotes',s)}`
  }

  const cases=seq(12)
  const setups={plain:'旧检索',find:'只改检索',warm:'只预热缓存',duo:'两项同开'}
  const minutes={t35:'3.5 秒',t40:'4 秒',t50:'5 秒',t90:'9 秒',t100:'10 秒'}
  const at=s=>+s.gate.substring(1)/10
  const warm=s=>s.setup==='warm'||s.setup==='duo'
  const upgraded=s=>s.setup==='find'||s.setup==='duo'
  const shifts={normal:'原先的次序',swap:'只对调 05 与 09'}
  const preview=()=>({setup:'plain',gate:'t40',zone:'normal',active:5,pin:null,feedback:null})
  function rowData(s,i){
    const find=upgraded(s),cache=warm(s)
    const index=cache&&s.zone==='swap'?(i===5?9:i===9?5:i):i
    const retrieve=find?1.5:.5
    const token=cache?(index<=8?1.5:3):(i<=4?2:8)
    const tail=.5,end=retrieve+token+tail
    const cited=!(find?[5]:[2,5,9]).includes(i)
    const onTime=end<=at(s)
    const mark=cited?onTime?'过':'迟':onTime?'缺':'两'
    return {i,retrieve,token,tail,end,cited,onTime,mark,ok:cited&&onTime}
  }
  function runData(s){
    const rows=cases.map(i=>rowData(s,i))
    const ids=rows.filter(x=>x.ok).map(x=>x.i)
    return {rows,ids,token:rows.reduce((a,x)=>a+x.token,0)/12,miss:rows.filter(x=>!x.cited).length}
  }
  function explain(s,x){
    const title='第 '+n2(x.i)+' 问 · '+(x.ok?'合格':x.mark==='两'?'缺依据且超时':x.mark==='迟'?'有依据，超时':'准时，缺依据')
    const end='检索 '+x.retrieve+' 秒，再等 '+x.token+' 秒看到首字，收尾 '+x.tail+' 秒。共 '+x.end+' 秒，'+(x.end===at(s)?'正好压线，时间合格。':x.onTime?'没有超时。':'晚了 '+fmt(x.end-at(s))+' 秒。')
    return [title,end+(x.cited?'规定的那段材料在回复里。':'回复中缺指定段落，交得再早也不算。')]
  }
  function useClock(s,k,v){
    s.feedback=null
    if(k==='gate'||k==='zone'){s[k]=v;return}
    if(k in setups){s.setup=k;return}
    if(k==='pin'){
      s.pin={setup:s.setup,gate:s.gate,zone:s.zone}
      msg(s,'留下了这一轮。','下面的差值始终与这轮比较。切换方案、时限或等待次序试试。')
    }else if(k==='unpin')s.pin=null
    else if(k.startsWith('ask-')){
      s.active=+k.slice(4)
      const x=rowData(s,s.active)
      msg(s,...explain(s,x))
    }
  }
  const describe=s=>setups[s.setup]+' · '+minutes[s.gate]+(warm(s)?' · '+shifts[s.zone]:'')
  function comparison(s,now){
    const p=s.pin
    if(!p)return ''
    const prev=runData(p)
    const newly=now.ids.filter(i=>!prev.ids.includes(i))
    const lost=prev.ids.filter(i=>!now.ids.includes(i))
    const diff=now.ids.length-prev.ids.length
    const delta=[warm(p)!==warm(s),upgraded(p)!==upgraded(s),s.gate!==p.gate,warm(s)&&warm(p)&&s.zone!==p.zone].filter(Boolean).length
    const bothBad=[...now.rows,...prev.rows].some(r=>r.mark==='两')
    const anyLate=[...now.rows,...prev.rows].some(r=>r.mark==='迟'||r.mark==='两')
    const warning=s.gate!==p.gate?'时限也参与判定。要比较方案的效果，先固定验收条件。':delta>1?'配置不止一项变了，不能把差额单独算给其中一项。':
      delta===0?'两次条件相同。':now.token===prev.token&&now.miss===prev.miss?(bothBad?'均值和漏项数没变，检查 05 与 09 谁同时踩了两条线。':anyLate?'均值和漏项数没变，对照 05 与 09 的耗时与依据，看看哪一问跨过了时限。':'均值和漏项数没变；这一档时限下 05 与 09 均未超时，对调不改变合格份数。'):'对照相同题号，看哪一段发生变化。'
    return `<div class="mg-delta"><b>留样 · ${describe(p)} · ${prev.ids.length}/12</b>
       <div>这一轮相差 ${diff>0?'+':''}${diff} 份</div><div>新过 ${shown(newly)}　退回 ${shown(lost)}</div>
       <small>${warning}</small></div>`
  }
  const offsets=x=>`<i style="width:${x.retrieve*10}%"></i><i style="width:${x.token*10}%"></i><i style="width:${x.tail*10}%"></i>`
  function clock(s){
    const d=runData(s),r=d.rows[s.active-1]
    const alt={'过':'合格','迟':'只有超时','缺':'只缺依据','两':'缺依据且超时'}
    const previous=s.pin?rowData(s.pin,s.active):null
    return `<div class="mg-modes">${Object.keys(setups).map(k=>choose(k,setups[k],k===s.setup)).join('')}</div>
      ${pair(choice('gate','合格时限，压线算过',minutes,s.gate),warm(s)?choice('zone','命中后各题等待',shifts,s.zone):'<p class="ft-note">预热后，可以对调两问的首字等待。</p>')}
      <div class="mg-stats">
        <span>平均等首字<b>${d.token} 秒</b></span><span>缺依据<b>${d.miss}/12</b></span><span>按时且有依据<b>${d.ids.length}/12</b></span>
      </div>
      ${actions(primary('pin',s.pin?'用当前轮替换留样':'记下这一轮'),s.pin?act('unpin','移走留样'):'')}
      ${s.feedback&&!s.feedback[0].startsWith('第 ')?result('clock',s):''}
      ${comparison(s,d)}
      <figure class="mg-times">
        <figcaption><b>点开一问，拆开时间。</b> 每条满格 10 秒。按先后分成检索、模型首字等待和收尾。竖线是 ${at(s)} 秒的时限。</figcaption>
        <div class="mg-key"><span>过　合格</span><span>迟　超时</span><span>缺　缺依据</span><span>两　两项都错</span></div>
        ${d.rows.map(x=>act('ask-'+x.i,`<span>${n2(x.i)}</span><span class="mg-track" aria-hidden="true" style="--mark:${at(s)*10}%">${offsets(x)}</span><b>${x.end} 秒</b><em>${x.mark}</em>`,
          `class="mg-line" data-grade="${x.mark}" aria-pressed="${s.active===x.i}" aria-label="第 ${n2(x.i)} 问，${x.end} 秒，${alt[x.mark]}。查看过程"`)).join('')}
      </figure>
      ${s.feedback&&s.feedback[0].startsWith('第 ')?result('clock',s):`<div class="mg-mini"><b>${explain(s,r)[0]}</b><div>${explain(s,r)[1]}</div></div>`}
      ${previous?`<p class="ft-note">留样的同一问 · ${previous.end} 秒，${alt[previous.mark]}。${previous.cited?'有':'无'}依据，首字等待 ${previous.token} 秒。</p>`:''}
    `
  }
const studies=['人名','地名','年代','单位','原件']
  const bands=Object.fromEntries(seq(10).map(n=>['p'+n,n2(n*2-1)+'、'+n2(n*2)]))
  const scan=()=>({columns:['p1','p1','p1','p1','p1'],feedback:null})
  const intersection=s=>{
    let remaining=seq(20)
    const stages=s.columns.map((choice,i)=>{
      const missed=[+choice.slice(1)*2-1,+choice.slice(1)*2]
      const before=remaining.length
      remaining=remaining.filter(n=>!missed.includes(n))
      return {name:studies[i],missed,before,after:remaining.length}
    })
    return {stages,remaining}
  }
  function proof(s,k,v){
    if(k==='apart')s.columns=['p1','p2','p3','p4','p5']
    else if(k==='same')s.columns=studies.map(()=>'p1')
    else if(k.startsWith('col-'))s.columns[+k.slice(4)]=v
    s.feedback=null
  }
  function proofTable(s){
    const {stages,remaining}=intersection(s)
    const chain=stages.map(x=>x.after+'/'+x.before).join(' × ')
    return `<b>二十张校对单，分别检查五个字段</b>
      <p>每项都对 18 张、错 2 张。你决定每项错在哪两张。先试试让五项都错在同一对，再逐项挪开。</p>
      ${actions(act('same','叠在同一对'),act('apart','分到五对'))}
      <div class="mg-columns">${stages.map((r,i)=>`<div>
        ${choice('col-'+i,r.name+'错在',bands,s.columns[i])}
        <div class="mg-checkset">
          <div role="img" aria-label="${r.name}检查，第 ${shown(r.missed)} 张有错，其他通过">${seq(20).map(n=>`<span aria-hidden="true" data-cross="${r.missed.includes(n)}">${r.missed.includes(n)?'×':'·'}</span>`).join('')}</div>
          <span>沿用上一步的 ${r.before} 张，还有 ${r.after} 张全对</span>
        </div></div>`).join('')}</div>
      <div class="mg-mini"><b>五项都对 · ${remaining.length}/20，${5*remaining.length}%</b>
        <div class="mg-chain">${chain} = ${remaining.length}/20</div>
        <p>消去每一步的中间项，剩下的正是最后过关的张数除以 20。${remaining.length===18?'第一次就把那两张筛掉了。剩下的四项，在仍过关的 18 张上全对。':remaining.length===10?'每步都剔除两张不同的单子，最后只剩一半。':'同一张错两项，也只从整批合格数里扣一次。'}</p></div>`
  }

  // DS-02 §7.1. Tenths of a minute and ten thousand cached-read tokens.
  const arms={
    route:['双层，保留直通',124,157,2323],
    all:['双层，去掉直通',126,155,3177],
    neutral:['单会话，中性提示',204,295,605],
    delegate:['单会话，优先委派',138,290,1082]
  }
  const rounds={
    fair:[160,2500,'首轮',['quality']],
    short:[156,2500,'缩到 15.6 分钟',['relax']],
    roomy:[156,3200,'仍限 15.6 分钟，放宽用量',['quality','relax']],
    cheap:[300,800,'场地甲 · 30 分钟',['quality']],
    edge:[290,1100,'场地乙 · 29 分钟',['quality','relax']]
  }
  const options={...Object.fromEntries(Object.entries(arms).map(([k,t])=>[k,t[0]])),zero:'本轮没有合格项'}
  const evidence={median:'中位数与读缓存量',tail:'P95 与读缓存量',payer:'P95 与每单总费用'}
  const letter={team:'选它做下一轮试验',promise:'保证今后都按时',stop:'先不选，修改条件再试'}
  const caveats={
    quality:'真实代码仓实测后，交付质量、返工或总账单落到基线以下',
    relax:'业务放宽超限的等待或缓存上限，或逐次分布证实尾部差距不成立',
    median_ok:'换用典型耗时更慢的样本，但慢端等待与读缓存仍落在两条上限内',
    cache_all:'另换读缓存更低但未核真实交付质量与总账单的合成样本'
  }
  const begin=()=>({where:'fair',pick:'none',basis:'none',claim:'none',caveat:'none',feedback:null,report:null,kept:[]})
  function makeDecision(s){
    const [mins,reads,tag,wantCaveats]=rounds[s.where]
    const cards=Object.entries(arms).map(([id,[label,p50,p95,cost]])=>{
      const late=p95>mins,expensive=cost>reads
      const outcome=[late?'P95 超 '+fmt((p95-mins)/10)+' 分钟':'',expensive?'读缓存超 '+(cost-reads)+' 万 Token':''].filter(Boolean)
      return {id,label,p50,p95,cost,ok:!late&&!expensive,description:outcome.join('，')||'两条都满足'}
    })
    const eligible=cards.filter(x=>x.ok)
    const correct=eligible.map(x=>x.id).includes(s.pick)||!eligible.length&&s.pick==='zero'
    const supported=s.basis==='tail',bounded=s.claim===(eligible.length?'team':'stop')
    const grounded=wantCaveats.includes(s.caveat)
    const record=cards.find(x=>x.id===s.pick)
    const a=record?record.label+'，P95 为 '+record.p95/10+' 分钟，读缓存 '+record.cost+' 万 Token，'+record.description+'。':
      eligible.length?'有候选通过了两条线，「没有合格项」不能成立。':'这次四项都至少卡住一条。'
    const b=s.basis==='payer'?'原表只有全会话读缓存量，没有每单总费用。':s.basis==='median'?'典型任务的时间不能回答尾部问题。':'对照了任务 P95 和每次实验的读缓存量。'
    const c=s.claim==='promise'?'五次场景重放无法保证下一次，更不能保证每一单。':
      s.claim==='team'&&!record?'你写了要试一项，却没有选哪一项。':
      s.claim==='team'&&!record?.ok?'这项没过预选，应先处理超出条件的那一笔。':
      s.claim==='stop'&&record?('你一边勾选了「'+record.label+'」，一边又写先不选。'+(eligible.length?'本轮已有满足两项上限的候选，应核对合规项并安排复测，不要自相矛盾。':'既然本轮没有合格项，候选应选「本轮没有合格项」。')):
      s.claim==='stop'&&eligible.length?'本轮已有满足两项上限的候选，应安排复测，不必直接搁置。':
      s.claim==='stop'?'把放宽哪条约束交回负责人，暂不推进。':'保留为待验证方案，在实际负载下重新测。'
    const d=s.caveat==='median_ok'?(eligible.length?'中位数变化不推翻按慢端与缓存上限做出的预选，只要两条约束仍成立。':'本轮四项已超慢端或缓存上限，单换中位数更慢的样本不会改变全员超限的结论。'):
      s.caveat==='cache_all'?(eligible.length?'单靠更低的读缓存合成样本不足以推翻预选，正式选型必须补测交付质量与总账单。':'本轮并无合规候选，另换未核质量与总账单的合成样本不能直接放行，仍须先决定是否放宽条件或补充逐次分布。'):
      grounded?(!eligible.length?'已写明放宽门槛或补逐次分布会推翻「本轮暂不选」。':
        s.caveat==='relax'?(s.where==='roomy'?'已写明若放宽等待上限，或逐次分布证实 15.5 与 15.7 分钟的尾部差距不成立，会推翻本轮预选并把保留直通重新拉回复测。':
          '已写明本轮 29.0 分钟压线，若放宽等待上限或逐次分布证实尾部差距不成立，会推翻本轮预选。'):
        '已写明真实代码仓实测后，交付质量、返工或总账单落到基线以下会推翻预选。'):
      !eligible.length?'本轮尚未选出候选，要先说明哪种条件松动或分布证据会推翻暂缓决定。':'本轮已有预选候选，应盯住真实代码仓交付质量、返工与总账单。'
    return {cards,pass:correct&&supported&&bounded&&grounded,tag,notes:a+' '+b+' '+c+' '+d,title:options[s.pick],basis:evidence[s.basis],claim:letter[s.claim],caveat:caveats[s.caveat]}
  }
  function ballot(s,k,v){
    s.feedback=s.report=null
    if(k==='submit'){
      if([s.pick,s.basis,s.claim,s.caveat].includes('none')){
        msg(s,'还缺一部分意见。','把候选、依据、下一步和推翻条件写全，再对照两条门槛。')
        return
      }
      const r=makeDecision(s)
      s.report=r
      s.kept.push({tag:r.tag,pass:r.pass,title:r.title,basis:r.basis,claim:r.claim,caveat:r.caveat})
      msg(s,r.pass?'这份预选意见有依据。':'这份意见还不能交。',r.notes)
    }else if(k==='where'){
      s.where=v;s.pick=s.basis=s.claim=s.caveat='none'
    }else s[k]=v
  }
  function shortlist(s){
    const [mins,cap]=rounds[s.where]
    const q={none:'请选择'}
    return `${choice('where','负责人给的条件',Object.fromEntries(Object.entries(rounds).map(([k,v])=>[k,v[2]])),s.where)}
      <div class="mg-notice"><b>较慢的那一端等待不超过 ${mins/10} 分钟</b><b>单次实验缓存读取预算不超过 ${cap.toLocaleString('en-US')} 万 Token</b>
        <span>两项上限都含等号。请结合四组记录，分别写明候选、依据、下一步与推翻条件。</span></div>
      <div class="mg-options">
        ${Object.entries(arms).map(([k,[name,m,t,q]])=>{
          const rec=s.report?.cards.find(x=>x.id===k)
          return `<div><b>${name}</b><p>中位 ${m/10} 分钟　P95 ${t/10} 分钟</p>
          <span>读缓存 ${q.toLocaleString('en-US')} 万 Token</span>
          ${rec?`<strong data-clear="${rec.ok}">${rec.description}</strong>`:''}</div>`
        }).join('')}
      </div>
      ${pair(choice('pick','哪项能进下一轮',{...q,...options},s.pick),choice('basis','根据哪两列',{...q,...evidence},s.basis))}
      ${pair(choice('claim','写给负责人',{...q,...letter},s.claim),choice('caveat','什么边界会推翻这份预选',{...q,...caveats},s.caveat))}
      ${actions(primary('submit','按两条门槛核对'))}
      ${result('choice',s)}
      ${s.kept.length?`<details><summary>翻看历次意见 · ${s.kept.length} 份</summary><ol>${s.kept.map(x=>`<li>${x.tag} · ${x.title}。依据为${x.basis}。${x.claim}。推翻边界为${x.caveat}。${x.pass?'有依据':'需修正'}。</li>`).join('')}</ol></details>`:''}`
  }
  const modules={
    quotes:[first,seen,measure,'还原两组读数'],
    clock:[preview,clock,useClock,'清除留样，回到旧检索'],
    check:[scan,proofTable,proof,'回到原检查单'],
    choice:[begin,shortlist,ballot,'回到首轮']
  }
  function body(id,s,can){
    return modules[id][1](s)+`<div class="mg-reset">${act('undo','退一步','class="ft-reset"'+(can?'':' disabled'))}${act('reset',modules[id][3],'class="ft-reset"')}</div>`
  }
  const lab=id=>`<div class="ft-plate mg-lab" data-mg-zone="${id}"><div data-mg-body>${body(id,modules[id][0](),false)}</div><span role="status" aria-atomic="true" class="mg-speak"></span></div>`
  function render(){
    return `<section id="experiment">
      <h2>两个 67% 能合成一句话吗？</h2>
      <p class="ft-intro">城市档案馆要做一个问答台。方案里用了两篇文章，一篇让检索少漏 67%，另一篇说首字快了 67%。负责人问，读者到底能少等多久？</p>
      ${lab('quotes')}
      ${plate('search','核对检索原图 · 六个起点和终点','Anth-04/04-05.webp',2560,1440,'原图六根柱依次为 5.7%、5%、3.5%、3.7%、2.9%、1.9%。','Anth-04 第 136、179 行与重排原图。漏检率为 1 − recall@20。前 20 段里漏了多少相关材料，和答错多少个问题不能画等号。')}
      <p>Anthropic 在 2024 年 9 月用 Gemini Text 004 在多个领域取平均。原文同时写明，知识库低于 20 万 Token 时可以直接放进提示词缓存，不必先上检索。对照起点如果已经会混合检索和重排，就从 3.5% 算。按图面的一位小数复算，纯向量到最后一组少漏 66.7%，文章写成 67%。从 2024 到 2026 年，长上下文窗口与缓存容量继续扩大，何时仍需分块检索，要看语料规模、更新频率与单次开销。</p>
      <p>OpenAI 作者在 2026 年 3 月总共跑了 2,300 次，报告短输入和长输入的两端。他没有说每个长度都跑了 2,300 次，更没有给每个问题交付答案的时刻。指南限定在 GPT-5.6 之前的模型。另一段的 60% 到 87% 是一位客户的缓存命中率。</p>
      ${refs(['source/Anth-04/cr-pairs','Anth-04 · 换检索起点'],['source/OAI-08','OAI-08 · 首字与命中'],['learn/0/10/sec-10-1','§10.1 · 查看其他基准'])}
    </section>
    <section id="margin-clock">
      <h2>把等待和漏项接回同一个问题</h2>
      <p>这次有自己的记录了。读者问「旧街何时改名」，答复必须附上指定的档案段落，并在约定时间内完整显示。问答台按顺序检索、等模型给出首字、写完余下内容。少了依据，即使交得很快也不算。</p>
      <p>下面十二问是专门构造的教学数据。新检索少漏两问，命中缓存时平均首字等待从 6 秒缩到 2 秒。两项相对降幅都约 67%。先记下只预热缓存的结果，再把检索也换掉，猜能多交几份。</p>
      ${lab('clock')}
      <p>要追到差异，先看第 5 问。把它和第 9 问的首字等待对调，平均值没动，超时和缺依据却可能落在了同一道题上。再把时限改成五秒，看看这笔额外的检索时间何时值得花。</p>
      <p class="ft-note">每问只指定一段必需材料，按是否附齐计数，分母始终是十二问。新旧检索用时分别为 1.5 和 0.5 秒，收尾固定 0.5 秒。预热组假定都能命中。没有队列、失败重试与费用数据，也没有验证附上原文就一定答对。</p>
      ${refs(['source/OAI-01/loop','逐轮看一次请求'],['learn/1/2','回到用户还要等多久'],['source/MiniMax/frontier','对照同一批任务的质量与代价'])}
    </section>
    <section id="margin-check">
      <h2>五列都是九成，能有多少张全对？</h2>
      <p>另一种误读发生在连乘时。Google Cloud 在 2026 年 4 月举过五步流程的例子。如果每一步在前面都做对的那批里，仍有九成机会做对，走到最后就是 0.9 的五次方，约 59%。如果降到八成，就只剩约 33%。</p>
      <p>你手里的可能是另一种表。校对员分开给二十张单子的五个字段打分，每列都检查全部二十张。把检查顺序固定，叉号是本列的错项。找出一种能超过 59%、另一种达不到 59% 的排法。</p>
      ${lab('check')}
      <p>上一个算例固定的是逐步条件，这张表固定的是各列单独的通过率。把同一列的 18/20 连乘五次，就偷偷换了「哪些单子还在里面」。</p>
      ${refs(['source/Goog-04','Goog-04 · 业务词义与五步举例'],['source/Anth-12','Anth-12 · 同题多次尝试'])}
    </section>
    <section id="margin-shortlist">
      <h2>拿一张陌生的表，替团队做预选</h2>
      <p>DeepSeek 在 2026 年 10 月对照了四种处理多件工作的方式。每轮约 300 条消息，约 20 条是工作请求。一个只消耗时间的工具代替了写代码。每种设置各跑五次，消息间隔和工作时长缩到四分之一，模型调用保留实际耗时。</p>
      <p>任务时间从发出工作请求算到收到结果消息。读缓存这一列加总单次实验所有会话的缓存读取。这份记录能用来比较调度，衡量不了真实代码质量。</p>
      ${plate('dispatch','核对 DS-02 原表 · 任务时间与单次实验用量','DS-02/250d7391a2a75018d67a424e.png',1080,494,'四组 P50 与 P95 的单位为分钟，读缓存 Token 以万计。下方逐行列出原数。','DS-02 §7.1。双层与中性提示单会话相除，2,323 ÷ 605 约为 3.84 倍。读缓存只是用量的一部分，这个比例不能直接用在总费用上。')}
      <p>现在预算和等待上限由你所在的团队给定。以下门槛是练习假设。提交一份意见，再改一项条件，看前一次建议还能不能用。</p>
      ${lab('choice')}
      <details class="mg-note-fold"><summary>核对完再看 · 边界差异与实验外推提醒</summary><p>15.5 与 15.7 分钟相差 0.2 分钟。表中没有逐次的完整分布，不足以判断这一差异是否稳定。用精确的线做预选时，应把靠近边界的候选留给复测。正式选型还要测交付质量、总费用与真实消息节奏。</p></details>
      ${refs(['source/DS-02','DS-02 · 看编排成本与直通'],['learn/0/6','如何设计一轮能推翻自己的验收'])}
    </section>
    <section id="margin-ledger">
      <h2>回到四家 67 份原件</h2>
      <p>眼下需要回答的问题，决定要回哪张表。读到一个百分比，先补全一句话。谁在什么版本上拿哪组作对照，用什么单位量了哪些样本？留给下一位同事的问题是，缺哪份记录就不能把这个结论写进自己的产品？</p>
      <div class="mg-index">
        ${refs(['learn/0/10/sec-10-1','按问题查汇总读数'],['learn/0/10/sec-10-2','按编号查 67 份来源'])}
        <p>Anthropic 26 份，OpenAI 14 份，Google Cloud 8 份，DeepSeek 19 份。打开下方厂商索引，点资料标题看站内研读，用旁边的原文链接直接对照原件。MiniMax 单列。</p>
        ${refs(['sources/0','Anthropic'],['sources/1','OpenAI'],['sources/2','Google Cloud'],['sources/3','DeepSeek'],['source/MiniMax','另查 MiniMax'])}
      </div>
    </section>`
  }
  function mount(host){
    for(const zone of host.querySelectorAll('[data-mg-zone]')){
      const id=zone.dataset.mgZone,[init,,run]=modules[id],out=zone.querySelector('[data-mg-body]')
      const live=zone.querySelector('[role=status]'),history=[]
      let s=init()
      const first=()=>out.querySelector('button:not(:disabled),select')
      const field=k=>out.querySelector(`[data-mg="${k}"]:not(:disabled)`)
      function handle(e){
        const select=e.type==='change',el=e.target.closest(select?'select[data-mg]':'button[data-mg]')
        if(!el||el.disabled||!out.contains(el))return
        const k=el.dataset.mg
        if(select&&(el.selectedIndex<0||(k.startsWith('col-')?s.columns[+k.slice(4)]:s[k])===el.value))return
        const opened=out.querySelector('details[open]')
        let target='',words=''
        if(k==='reset'){
          s=init();history.length=0;words='这部分已还原。'
        }else if(k==='undo'){
          if(!history.length)return
          const prev=history.pop();s=prev.state;target=prev.key;words='已撤回一步。'
        }else{
          const prev=s,prevJson=JSON.stringify(s)
          const next=JSON.parse(prevJson)
          run(next,k,el.value)
          if(JSON.stringify(next)!==prevJson)history.push({state:prev,key:k})
          s=next
          if(select||!s.feedback){
            target=k
            words=select?'选中'+el.selectedOptions[0].textContent+'。':el.textContent+'。'
            if(id==='clock'){
              const d=runData(s);words+=describe(s)+'，缺依据 '+d.miss+' 问，按时且有依据 '+d.ids.length+' 问。'
            }
            if(id==='check')words+='五项都过 '+intersection(s).remaining.length+' 张。'
          }
        }
        featurePages.redraw(out,body(id,s,history.length),el)
        if(opened&&k!=='reset'&&out.querySelector('details'))out.querySelector('details').open=true
        const feedback=out.querySelector('.mg-response strong')
        const next=k==='reset'?first():target?field(target)||first():feedback||first()
        live.textContent=words
        if(next!==host.ownerDocument.activeElement)next.focus({preventScroll:true})
        const r=next.getBoundingClientRect()
        if(next===feedback||r.top<116||r.bottom>window.innerHeight-34)next.scrollIntoView({block:'center',inline:'nearest'})
      }
      zone.addEventListener('change',handle)
      zone.addEventListener('click',handle)
    }
  }
  window.studyFeatures['0-10']={title:'两个 67% 怎样落到同一个读者身上？',menu,render,mount}
})()
