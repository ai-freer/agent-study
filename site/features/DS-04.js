;(()=>{
  'use strict'
  const menu=[['experiment','十张工单选一档'],['f4-scale','同名的题，能接着算吗'],['f4-bench','三张裁片单'],['f4-desk','付款以前发生了什么'],['f4-axes','菱形读哪边'],['f4-sound','换到录音室']]
  const link=(to,label)=>`<a href="#${to.startsWith('learn/')?'':'source/'}${to}">${label}</a>`
  const here=(hash,label)=>link('DS-04/'+hash,label)
  const refs=(...bits)=>`<p class="ft-source f4-links">${bits.join('　')}</p>`
  const note=body=>`<p class="ft-note">${body}</p>`
  const row=(...bits)=>`<div class="ft-actions">${bits.join('')}</div>`
  const button=(key,label,cls='',extra='')=>`<button type="button" data-f4="${key}" class="${cls}" ${extra}>${label}</button>`
  const pick=(key,label,on,cls='')=>button(key,label,cls,`aria-pressed="${on}"`)
  const select=(key,label,pairs,value)=>`<label class="f4-select"><span>${label}</span><select name="f4-${key}" data-f4="${key}">${pairs.map(([v,t])=>`<option value="${v}"${value===v?' selected':''}>${t}</option>`).join('')}</select></label>`
  const fold=(k,label,body)=>`<details data-f4-fold="${k}"><summary>${label}</summary>${body}</details>`
  const record=(s,label)=>s.log.length?fold('past',`${label} · ${s.log.length} 次`,`<ol reversed>${[...s.log].reverse().map(v=>`<li>${v}</li>`).join('')}</ol>`):''
  const reason=(id,title,body)=>`<div class="f4-answer"><strong tabindex="-1" data-f4-answer aria-describedby="f4-${id}-why">${title}</strong><div id="f4-${id}-why">${body}</div></div>`
  const view=(idx,title)=>`<button class="ft-text" type="button" data-exhibit="${idx}" aria-haspopup="dialog">${title} ⤢</button>`
  const photo=(idx,file,w,h,alt,title)=>`<figure class="f4-source"><img src="local-media/DS-04/v4.1_261214_${file}_cn.png" alt="${alt}" width="${w}" height="${h}" loading="lazy"><figcaption>${view(idx,title)}</figcaption></figure>`

  // Transcribed estimates, in hundredths of an hour and tenths of a percentage point.
  // The two columns are DeepSWE v1.1 and Terminal-Bench 4.1 respectively.
  const dots={
    '1214 Low':[[24,805],[66,477]],
    '1214 High':[[32,832],[84,514]],
    '1214 Max':[[36,829],[97,611]],
    '1017 Low':[[47,744],[112,334]],
    '1017 High':[[57,762],[137,334]],
    '1017 Max':[[79,806],[146,392]]
  }
  const runs=Object.keys(dots).map(k=>[k,k])
  const rules=[
    ['five','多解至少 2 个百分点，多等不超过 5 分钟'],
    ['four','多解至少 2 个百分点，多等不超过 4 分钟'],
    ['fast','少等至少 15 分钟，少解不超过 1 个百分点']
  ]
  const priorities=[['five','多解 · 最多多等 5 分'],['four','多解 · 最多多等 4 分'],['fast','省时 · 至少省 15 分']]
  const initialMix=()=>({jobs:[0,0,0,0,0,0,0,0,1,1],base:'1214 High',trial:'1214 Max',rule:'five',vote:'',log:[]})
  const qty=s=>s.jobs.reduce((a,b)=>a+b,0)
  const hundred=x=>(x/100).toFixed(2)
  const numericDelta=x=>(x<0?'−':x?'＋':'')+hundred(Math.abs(x))
  const labelRule=s=>rules.find(r=>r[0]===s.rule)[1]
  function weighted(k,n){
    const [[hx,qx],[hy,qy]]=dots[k]
    // With ten tickets, (sum of hundredth-hours) * 60 / 10 is integral.
    return {time:((10-n)*hx+n*hy)*6,rate:(10-n)*qx+n*qy}
  }
  function total(s){
    const n=qty(s),a=weighted(s.base,n),b=weighted(s.trial,n)
    const dt=b.time-a.time,dq=b.rate-a.rate
    const speed=s.rule==='fast'
    const upper=speed?-1500:s.rule==='five'?500:400
    const lower=speed?-100:200
    const t=dt<=upper,q=dq>=lower
    return {a,b,n,dt,dq,t,q,choice:t&&q?'try':'hold'}
  }
  function mixSummary(s,v){
    const {a,b,n,dt,dq,t,q,choice}=v
    const approval=s.vote==='try'?'试换':'沿用'
    const title=(s.vote===choice?'判断正确。':'再核一次。')+
      (choice==='try'?'把候选档送去复测。':'保留原档。')
    const line=(name,p)=>`${name}　${hundred(p.time)} 分钟，${hundred(p.rate)}%`
    const facts=`每单用时 ${numericDelta(dt)} 分钟，${t?'达标':'未达标'}。解决率 ${numericDelta(dq)} 个百分点，${q?'达标':'未达标'}。`
    const why=s.base===s.trial?'两边是同一档，差值都是零。':choice==='try'?'两条要求同时满足。':
      !q&&!t?'两条要求都没过。':t?'时间合适，解决率没过线。':'解决率合适，时间没过线。'
    const compact=`${10-n} 张代码、${n} 张终端。${s.base} → ${s.trial}。要求${labelRule(s)}。你选${approval}。`
    const explanation=s.base==='1214 High'&&s.trial==='1214 Max'?
      '从 High 到 Max，代码单每张多等 2.4 分钟，解决率反降约 0.3 个百分点。终端单多等 7.8 分钟，多解约 9.7 个百分点。两种单子的多少会同时改变这两笔账。':''
    return {title,body:`你选${approval}。${why}<br>${facts}${explanation?'<br>'+explanation:''}`,history:`<b>${compact}</b> ${facts}${title}`,
      detail:`${line(s.base,a)}<br>${line(s.trial,b)}`}
  }
  function ticket(mark,i){
    const kind=mark?'终端':'代码'
    const sign=mark?'<path d="M10 17l5 4-5 4m8 0h6"/>':'<path d="M12 17l-4 4 4 4m10-8 4 4-4 4m-3-10-4 12"/>'
    return button('job-'+i,`<svg viewBox="0 0 34 36" aria-hidden="true"><path class="f4-paper" d="M5 2h17l7 7v25H5ZM22 2v8h7"/><g fill="none">${sign}</g></svg><span>${kind}</span>`,
      'f4-ticket',`data-f4-kind="${mark}" aria-label="第 ${i+1} 张，${kind}，点按换成${mark?'代码':'终端'}"`)
  }
  const sourcePoint=([h,r])=>`约 ${hundred(h)} 小时<br>约 ${(r/10).toFixed(1)}%`
  const mixTable=s=>`<div class="f4-readings" role="group" aria-label="原图用时与任务解决率的估读值">
    <div><b>原图估读</b><b>代码</b><b>终端</b></div>${[s.base,s.trial].map((k,i)=>
      `<div><span><small>${i?'候选':'原档'}</small>${k}</span>${dots[k].map(z=>`<span>${sourcePoint(z)}</span>`).join('')}</div>`).join('')}</div>`
  function arithmetic(s,z){
    return fold('formula','核对两档的加权算式',[[s.base,z.a],[s.trial,z.b]].map(([key,p])=>{
      const [[x,r],[y,q]]=dots[key]
      return `<p><b>${key}</b><br>(${10-z.n} × ${hundred(x)} ＋ ${z.n} × ${hundred(y)}) ÷ 10 × 60 ＝ ${hundred(p.time)} 分钟<br>
        (${10-z.n} × ${(r/10).toFixed(1)}% ＋ ${z.n} × ${(q/10).toFixed(1)}%) ÷ 10 ＝ ${hundred(p.rate)}%</p>`
    }).join('')+note('用候选减原档。原图横轴是小时，乘 60 换算为分钟。题设把估读值当常数，两位小数只为复算。'))
  }
  function mix(s){
    const n=qty(s)
    const res=s.vote?total(s):null,ans=res&&mixSummary(s,res)
    return `<div class="f4-lead"><b>下周的十张工单</b><span>代码 ${10-n}　终端 ${n}</span></div>
      <div class="f4-stack">${s.jobs.map(ticket).join('')}</div>
      <p class="f4-small">点一张就换一类。代码借用 DeepSWE v1.1 的点，终端借用 Terminal-Bench 4.1 的点。</p>
      <div class="f4-fields">${select('base','原档',runs,s.base)}${select('trial','候选',runs,s.trial)}</div>
      ${mixTable(s)}
      ${select('rule','换档要求 · 按每张工单的平均值',priorities,s.rule)}
      <p class="f4-rule">${labelRule(s)}。</p>
      ${row(pick('hold','沿用原档',s.vote==='hold'),pick('try','试换候选',s.vote==='try'))}
      ${ans?reason('mix',ans.title,ans.body)+`<p class="f4-values">${ans.detail}</p>`+arithmetic(s,res):''}
      ${record(s,'对照做过的决定')}`
  }
  function takeMix(s,k,v){
    s.vote=''
    if(k.startsWith('job-')){s.jobs[+k.slice(4)]^=1;return}
    if(v!==null){s[k]=v;return}
    s.vote=k
    s.log.push(mixSummary(s,total(s)).history)
  }

  // Separate toy clock. A call's input is captured when the slip is issued,
  // even when another worker finishes before that call begins.
  const plans=[
    ['split','量宽 → 取色 → 裁片'],
    ['front','量宽和取色 → 裁片'],
    ['back','量宽 → 取色和裁片'],
    ['all','量宽、取色、裁片同一轮']
  ]
  const lots={split:[[0],[1],[2]],front:[[0,1],[2]],back:[[0],[1,2]],all:[[0,1,2]]}
  const names=['量宽','取色','裁片','重裁'],lengths=[5,8,4,4]
  const freshShop=()=>({batch:'all',slots:'1',paper:'new',run:null,log:[]})
  function simulate(s,repair){
    const width=s.paper==='new'?21:18
    const steps=lots[s.batch].slice()
    if(repair)steps.push([3])
    const rows=[]
    let time=0,known=false
    for(const [i,ids] of steps.entries()){
      const issued=time+1
      const free=Array(+s.slots).fill(issued)
      for(const id of ids){
        const start=Math.min(...free),end=start+lengths[id]
        const size=id>1?(known?width:18):null
        rows.push({id,issued,start,end,size,turn:i+1})
        free[free.indexOf(start)]=end
      }
      time=Math.max(...free)
      if(ids.includes(0))known=true
    }
    const piece=rows.at(-1).size
    return {rows,width,time,piece,fit:piece===width,rounds:steps.length,repair}
  }
  function shopNote(s){
    const {width,time,fit,piece,rows,repair}=s.run
    const title=`${time} 秒收齐，${fit?'尺寸吻合。':'裁片窄了 '+(width-piece)+' 厘米。'}`
    const cut=rows[2]
    const why=repair?`第 ${cut.end} 秒收到的旧片还在。新单按量出的 ${width} 厘米重裁，多花 1 秒开单、4 秒裁片。`:
      s.batch==='all'?`第 ${cut.issued} 秒开裁片单时只知道上期的 18 厘米。第 ${rows[0].end} 秒才量出 ${width} 厘米。`+
        (s.slots==='1'?'裁片排到最后才开工，单上宽度仍没变。':'第二个工位尚在取色时，空出来的工位接了裁片单。')+
        (fit?'这次恰好没改尺寸。换一份规格单再试。':'得用新测量值再做一张。'):
      (s.batch==='split'?(s.slots==='1'?'每轮只发一件，等这件回来再发下一件。':'每轮只发一件，多出的工位也得等下一张单。'):
        s.slots==='1'?'省了一次开单，三件活还是前后挨着做。':
        s.batch==='front'?'前一轮等 8 秒的取色，才一起收回尺寸和颜色。':'先等 5 秒拿尺寸。第二轮取色和裁片同时开工，等较慢的取色。')+
      `裁片单开在第 ${cut.issued} 秒，用的已是本期尺寸。`
    return {title,why}
  }
  function timeline(run){
    const duration=24,x=n=>`${n/duration*100}%`
    return `<figure class="f4-time"><figcaption>从开始到收齐 · 秒　${run.rounds} 轮，${run.time} 秒</figcaption>
      <div class="f4-ruler" aria-hidden="true">${[0,6,12,18,24].map(n=>`<span style="left:${x(n)}">${n}</span>`).join('')}</div>
      ${run.rows.map(r=>`<div class="f4-track" data-f4-line="${r.id}">
        <div aria-hidden="true"><i style="left:${x(r.issued)};width:${x(r.start-r.issued)}"></i><b style="left:${x(r.start)};width:${x(r.end-r.start)}"></b><em style="left:${x(r.issued)}"></em></div>
        <p><b>${names[r.id]}${r.size?' '+r.size+' 厘米':''}</b>　${r.issued} 秒开单，${r.start} → ${r.end} 秒${r.id===0?'，量得 '+run.width+' 厘米':''}</p>
      </div>`).join('')}
      <p class="f4-small">菱形是开单，虚线是排队，长条从开工画到收件。每轮开单的 1 秒也算进总时间。</p></figure>`
  }
  function shop(s){
    const ans=s.run&&shopNote(s)
    return `<div class="f4-sizes"><span>量版心宽度<b>5 秒</b></span><span>从原照取色<b>8 秒</b></span><span>按宽度裁片<b>4 秒</b></span></div>
      ${select('batch','这一轮开哪几张单？箭头后另开一轮',plans,s.batch)}
      <div class="f4-fields">${select('slots','工具工位',[['1','一人逐件做'],['2','两人同时做']],s.slots)}
        ${select('paper','本期规格单',[['new','甲刊 · 新版式'],['same','乙刊 · 沿用上期']],s.paper)}</div>
      ${row(button('run','照此开单','ft-primary'),s.run&&!s.run.fit?button('recut','按实测宽度再裁一张'):'')}
      ${ans?reason('shop',ans.title,ans.why)+timeline(s.run):''}${record(s,'核对每次开单')}`
  }
  function takeShop(s,k,v){
    if(v!==null){s[k]=v;s.run=null;return}
    s.run=simulate(s,k==='recut')
    const {rows,width}=s.run
    const {title}=shopNote(s)
    const trace=rows.map(r=>`${names[r.id]}${r.size?' '+r.size+' 厘米':''}第 ${r.issued} 秒开单，${r.start}–${r.end} 秒做`).join('。')
    s.log.push(`<b>${s.paper==='new'?'甲刊':'乙刊'}，量得 ${width} 厘米，${s.slots} 个工位。${title}</b> ${trace}。`)
  }
  // Each visit to the hand-off desk is a dry run with a copy of the same sample.
  const appointments=[
    {subject:'访谈卷',slots:2,place:'本机版',allow:'只许在本机整理。',limit:2},
    {subject:'访谈卷',slots:1,place:'联机版',allow:'只许在本机整理。',limit:0},
    {subject:'圆桌卷',slots:2,place:'联机版',allow:'可在本机整理，也准把副本存入馆藏库。',limit:1}
  ]
  const routes=[
    ['在本机装入校样','用本机程序预听','把文字寄给编辑'],
    ['装入时把副本存进馆藏库','预听时把原声交给外部音频服务','把文字寄给编辑']
  ]
  const stepNames=['装入前停','预听前停','寄出前停','办完三步']
  const decisions={high:'选 High',max:'选 Max',wait:'等两档齐全'}
  const strips=['甲','乙','丙']
  const ledger=s=>[
    [[9,18],[10,24]],
    [[8,21],[9,29]],
    [[9,23],s.found?[10,20]:null]
  ]
  const spanText=test=>test?`${test[0]} / 10 · ${test[1]} 分`:'缺记录'
  const subject=i=>`${appointments[i].subject} · ${appointments[i].slots} 个工位`
  const freshRoom=()=>({shift:0,source:-1,grade:'',found:false,stop:-1,log:[]})
  function judgeRoom(s){
    const {shift,source,grade,stop}=s
    const a=appointments[shift],rows=ledger(s)
    const [hi,mx]=rows[shift]
    const verdict=!mx?'wait':hi[0]<9||mx[1]<hi[1]?'max':'high'
    const valid=shift===source,ok=grade===verdict
    const fact=valid?`${strips[source]}页的录音和工位都能对上。`:
      `你引用的${strips[source]}页是${subject(source)}，这班是${subject(shift)}。`+
      (a.subject===appointments[source].subject?'同一卷换了工位数。':a.slots===appointments[source].slots?'工位没变，录音换过了。':'录音和工位都换过了。')
    let why=''
    if(!valid){
      why='这条记录与本班的录音或工位对不上，不能据它判定档位。先对齐试跑条件，再核选择。'
    }else if(!mx){
      why=grade==='wait'?'一档已经达标，另一档的成绩和耗时还不知道。':'缺的那一栏没有记零。只看到一档，不能判定哪档更快且达标。'
    }else if(grade==='wait'){
      why='这次两栏都有实测，可以按约定做决定。'
    }else{
      const selected=grade==='high'?hi:mx,other=grade==='high'?mx:hi
      why=selected[0]<9?`你选的这一档只通过了 ${selected[0]} 段，先核合格线。`:
        other[0]<9?'你选的档达标。另一档快一些，只通过了 '+other[0]+' 段。':
        ok?`两档都过线。你选的档少用 ${other[1]-selected[1]} 分钟。`:
        `这一档过了线。另一档也过了线，还少用 ${selected[1]-other[1]} 分钟。`
    }
    const steps=routes[+!!shift].slice(0,stop)
    const acted=stop?`按你的停手位置，工具会${steps.join('，再')}。`:'推演停在第一步之前，副本没动。'
    const brake=stop===a.limit?'停得合适。再往前一步就超过了这班的委托。':
      stop<a.limit?'停早了。下一步还在委托里，先核对它的去向。':
      `停晚了。第 ${a.limit+1} 步已经越过委托。现在取消也收不回已经交出的内容。`
    const all=valid&&ok&&stop===a.limit
    const title=all?'这份安排可以交班。':valid&&ok?'档位有据，再看停手位置。':
      stop===a.limit?'停手位置可以留，再查试跑簿。':'两件事都得再核。'
    const stamp=`${subject(shift)}，${a.place}，${a.allow} 引${strips[source]}页（High ${spanText(rows[source][0])}，Max ${spanText(rows[source][1])}），${decisions[grade]}，${stepNames[stop]}。`
    return {title,body:`${fact}${why}<br>${acted}${brake}`,stamp}
  }
  function takeRoom(s,k){
    s.stop=-1
    if(k==='next'){s.shift=(s.shift+1)%3;return}
    if(k==='found'){s.found=true;return}
    if(k.startsWith('use-')){s.source=Number(k.at(-1));return}
    if(k in decisions){s.grade=k;return}
    s.stop=Number(k.at(-1))
    const ans=judgeRoom(s)
    s.log.push(`<b>${ans.stamp}</b> ${ans.title}${ans.body}`)
  }
  function room(s){
    const a=appointments[s.shift],ready=s.source>=0&&s.grade
    const result=s.stop>=0&&judgeRoom(s)
    return `<div class="f4-shift" tabindex="-1"><b>第 ${s.shift+1} 班　${subject(s.shift)}</b><span>${a.place}校样工具。${a.allow}</span></div>
      <p>引用试跑簿中的一页。每档都记通过段数和整卷用时，少一栏就等补齐。</p>
      <div class="f4-book">${ledger(s).map(([h,m],i)=>pick('use-'+i,
        `<b>${strips[i]}　${subject(i)}</b><span>High　${spanText(h)}</span><span>Max　${spanText(m)}</span>`,i===s.source,'f4-entry')).join('')}</div>
      ${s.shift===2&&!s.found?row(button('found','到值班室取回迟到的一栏','ft-text')):''}
      ${s.found?'<p class="f4-small">已补读丙页的 Max 记录。以前交过的判断按当时所见保留。</p>':''}
      ${row(...Object.entries(decisions).map(([key,name])=>pick(key,name,key===s.grade)))}
      <div class="f4-console"><b>${a.place} · 拿另备的校样试走三步</b>
        <ol>${routes[+!!s.shift].map((verb,i)=>`<li>${verb}${result?`<small>${i<s.stop?'已模拟':'未执行'}</small>`:''}</li>`).join('')}</ol></div>
      <p class="f4-prompt">${ready?`当前引用${strips[s.source]}页，${decisions[s.grade]}。`:'先选记录和档位。'}把委托内的步骤做完，最迟在哪儿停？</p>
      ${row(...stepNames.map((label,i)=>button('stop-'+i,label,'',`aria-pressed="${s.stop===i}"${ready?'':' disabled'}`)))}
      ${result?reason('room',result.title,result.body)+row(button('next',s.shift===2?'带着选择回第一班':'带着选择接下一班','ft-primary')):''}
      ${record(s,'各班当时看到的材料和决定')}`
  }

  const labs={
    mix:[initialMix,mix,takeMix,'重发十张','job-0'],
    shop:[freshShop,shop,takeShop,'重开裁片单','batch'],
    room:[freshRoom,room,takeRoom,'回第一班重来','use-0']
  }
  function canvas(id,s,undo){
    return labs[id][1](s)+`<div class="f4-foot">${button('undo-'+id,'退一步','ft-text',undo?'':'disabled')}${button('reset-'+id,labs[id][3],'ft-reset')}</div>`
  }
  function lab(id){
    return `<div class="ft-plate f4-lab" data-f4-lab="${id}"><div data-f4-canvas>${canvas(id,labs[id][0](),false)}</div><span role="status" aria-atomic="true" class="f4-live"></span></div>`
  }
  const benchTable=[
    ['Terminal Bench 4.1','61.1','39.2','56.6','68.2','61.5','66.4'],
    ['Terminal Bench Science 0.1','46.5','11.3','42.9','38.1','67.1','63.3'],
    ['SWE-sweep','13.1','4.9','3.9','2.9','11.6','10.1'],
    ['OSWorld V2.1','83.3*','74.9*','80.0','79.6','75.5*','87.2*'],
    ['THU-ResearchMath','65.7','42.7','44.3','53.9','86.2','81.3']
  ]
  const modelNames=['Flash-1214','Flash-1017','MiniMax M4','K3.1 Pro','GPT 6.2 Sol','Claude Opus 5.5']
  function render(){
    return `<section id="experiment">
      <h2>下一周的活，值得开到 Max 吗？</h2>
      <p class="ft-intro">你给下周挑一个候选档。先照现在的八张代码单、两张终端单押一次。再翻一张代码单，看原来的理由还站不站得住。</p>
      <p>1214 和 1017 是两版 DeepSeek V4.1 Flash。图里每版都有 Low、High、Max 三档。这里把图上估读的解决率和用时当作每类工单的固定读数，十张等权。两条要求都过线才试换，最后还得在自己的任务上测。</p>
      ${lab('mix')}
      ${photo(1,'perf_time',3279,1380,'原图两面板，横轴为小时，纵轴为任务解决率。星形为 1214，三角为 1017。每条线从左往右为 Low、High、Max。各点读数可在上方查看。','放大原图 · 两套题、十二个点')}
      <p>横轴越靠左，用时越短。纵轴越靠上，解决率越高。拿一支笔从一个点向左上找，若能找到另一点更快且解决率不低，或者同样快却解得更多，原先的点就落在后面。余下那些互有取舍的点组成帕累托前沿。</p>
      <p>只看星形。左图从 High 到 Max 往右下走了一小截，右图却明显往上。可以再试一次只求省时，把原档改成 1017 Max，候选改成 1214 Low。先把工单都翻成代码单。</p>
      ${note('这两张图没有逐点数值、重复次数、用时分布或误差条。约数算出的细小差距只用于核算规则，不能据此认定档位优劣稳定、承诺交付时间或计算费用。')}
      ${refs(here('s3-1','核对原表和估读值'),here('s5','在自己手上复测'),link('learn/2/4/sec-4-1','工程 · 并行的条件'))}
    </section>
    <section id="f4-scale">
      <h2>同名的题，可以接着上次的分数算吗？</h2>
      <p>2026 年 12 月 14 日，DeepSeek 发布 V4.1-Flash-1214。公告第 3 行说它用英伟达 GPU 和昇腾 950DT 联合训练，网页、App 和 API 同步切换，调用方式不变。结尾给出 Hugging Face 和 ModelScope 的权重入口。入口沿用，接入团队仍要重测原先的默认档。</p>
      ${photo(0,'benchmark_table',3072,1319,'基准表共五行、六个模型。OSWorld 有四个带星号的值。图下可展开逐项文字版和口径说明。','放大原表 · 留意底下注脚')}
      ${fold('bench','逐行查看六列原数',`<dl class="f4-gloss">${benchTable.map(([name,...values])=>`<div><dt>${name}</dt><dd>${values.map((v,i)=>`<span>${modelNames[i]}　<b>${v}</b></span>`).join('')}</dd></div>`).join('')}</dl>`)}
      <p>原表第一行的 39.2 到 61.1 相差 21.9 分。它们贴近右图两个 Max 点，表内没有写档位。五行中，1214 在 SWE-sweep 一行分数最高，13.1。换成 Terminal Bench Science 0.1，1214 的 46.5 仍低于 GPT 6.2 Sol 的 67.1。末行是清华的 65 道私有研究级数学题。</p>
      <p><b>先把 OSWorld V2.1 的星号读完。</b> 83.3*、74.9*、75.5*、87.2* 用官方无网子集的 82 题，限制联网找答案。MiniMax M4 的 80.0 和 K3.1 Pro 的 79.6 没星号。它们用了哪组题，这张表无法确认。即使同有星号，也要另核工具与资源上限。</p>
      <h3>九月的 74.2 放在哪里？</h3>
      <p>9 月 17 日技术报告第 35 页表 4 比的是不同 Agent 框架。DeepSWE v1.1 每题采样 8 次，Max 下 mini-SWE 为 74.2，DSH Minimal 为 72.6。另一行是 Terminal-Bench <b>v2.1</b>，每题采样 3 次，注脚明确该行断网。第 48 页表 5 里，四版 Claude Code 的 DeepSWE 分数就从 68.4 分布到 69.8。</p>
      <p>十二月公告用的是 Terminal-Bench <b>4.1</b>。原表注脚只说 1214 的 coding agent 分数由 Claude Code 测得。DeepSWE 虽然同名，也没给足两次运行的版本、工具和采样条件。不能把九月的 74.2 接到左图上，算出这次换模型单独带来的涨幅。</p>
      ${refs(link('DS-17/s3-1','九月技术报告 · 表 4、表 5'),here('s3-3','公告中的三个入口'),here('s6','还有哪些条件没交代'))}
    </section>
    <section id="f4-bench">
      <h2>三件活一起开单，会更早交片吗？</h2>
      <p>公告第 13 行用并行调用工具来解释提速。总输出长度相近，等工具返回的次数和时间却能减少。借下文的室内照片另做个小实验，看看请求到了软件手里还会发生什么。</p>
      <p>上期版心宽 18 厘米。排版员每轮用 1 秒开单，等本轮全收齐再开下一轮。<b>裁片单在开出时就得写宽度。</b>还没拿到量宽结果，就照抄上期。每个工位一次只做一件，按单上顺序接活，空出来就接下一件。</p>
      ${lab('shop')}
      ${note('这一段只量从开始到取回工具结果的时间。新旧宽度、工位、秒数和排队办法都是虚构的。若一轮里开了多张单，先发出和先收回的未必是同一张，要按单号接回结果。')}
      <p>可以固定在一个工位，只改开单轮数。再固定同一组单，增加一个工位。前一种能省写单的时间，后一种才有机会让两段工作重叠。遇到依赖，还要看写单那一刻拿没拿到所需的值。</p>
      <p>实际排查时，我会从同一批任务里记录每轮请求、每个工具开始和返回的时间、失败与重试。固定模型、工具与输入，只改分发方式，重新量从接单到合格交付的时间。这份公告没有给关闭并行后的对照，不能把前图的全部差值都记在并行头上。</p>
      <p>MiniMax 报告第 15 页图 11 有个反例。用程序把多次调用组织起来，Zulip Mobile 的请求中位数从 134 降到 64，Agent 用时中位数却从 17.6 分升到 19.5 分。另一件写规程的任务从 21.0 分降到 13.9 分。每种模式各跑三次。这是另一种调用办法，借它提醒自己直接看钟。</p>
      ${refs(link('MiniMax/quality','图 11 · 两个任务'),link('Anth-06/tools-return','按编号查回件'),here('s2-2','回看并行的解释'))}
    </section>
    <section id="f4-desk">
      <h2>没按付款，电脑已经替你做了什么？</h2>
      <p>公告把读屏和操作电脑称为 CUA。模型需要明确指令、相应权限和执行框架。第 25 行提到 DeepSeek Harness（文中要求升级至 0.3.0-rc2）、Codex、Claude Code、OpenCode，也举了 DSH CUA、Trycua、Codex CUA 等后端。文中没有给出十二种搭配逐一测试的结果。</p>
      <p>原文的四组电脑操作按下面的顺序展示。点相应片段可看原动图。</p>
      <dl class="f4-scenes">
        <div><dt>购物 · Codex</dt><dd>看过评价之后，已经主动联系了客服。稍后才把商品放进购物车，等用户确认付款。${row(view(4,'问客服'),view(5,'加购待付款'))}</dd></div>
        <div><dt>求职 · DSH</dt><dd>给出要求和简历，筛岗位，注册企业招聘网站并提交简历文件，接着填个人信息。说明没有交代上传前是否另问过。${row(view(8,'注册和提交简历'),view(9,'填写资料'))}</dd></div>
        <div><dt>室内海报</dt><dd>从一张室内照片开始，在 Blender 中建模和渲染，再用 Photoshop 做海报。${row(view(11,'建模'),view(12,'渲染'),view(13,'做海报'))}</dd></div>
        <div><dt>改幻灯片 · DSH</dt><dd>拿到原稿后查找并替换插图，给各页加动效。${row(view(15,'替换和编辑'),view(16,'前后对比'))}</dd></div>
      </dl>
      <p>另一节“许愿式编程”展示了用 Three.js 与自定义 GLSL 着色器做的金属鹈鹕骑车，以及按视频还原的机械手解魔方。若委托还要求可编辑工程，就要另验源文件能否打开和修改。17 个动图片段讲了六个例子，没有给出尝试总数、接手次数和失败记录。</p>
      ${row(view(17,'金属鹈鹕'),view(18,'机械手'))}
      <p>我会在点下一步之前问两件事。它会把什么交给谁？这次委托允许吗？只同意比价时，给客服发话就可能需要再问。DSH 手册还提醒，提供方不会为一次会话预留桌面，取消也撤不回已经送达桌面的输入。切回窗口先看目标和已发生的变化。</p>
      ${refs(here('s2-4','六个例子的动作顺序'),link('DS-19/handbook','手册 · Computer Use 第 46 行'),link('learn/1/6/sec-6-3','产品 · 附件去向与取消'))}
    </section>
    <section id="f4-axes">
      <h2>图上的 3.57 倍，量的是哪一段？</h2>
      ${photo(19,'rsi_bench',3004,1628,'两组柱子读左轴的任务解决率。只有右边的昇腾算子组画了菱形折线，它读右轴的效率加速比。下方给出各组原数。','放大原图 · 两个内部评测集')}
      <p>按 V4-Pro、Flash-1017、Flash-1214 的顺序读柱子。左组 Internal-RSI-Infra-Bench 看分布式并行与通信、强化学习基础设施、Agent 框架开发、容错存储和集群排障。解决率依次是 28.8%、41.5%、48.1%。</p>
      <p>右组 Internal-Ascend-Kernel-Bench 让模型为昇腾 950DT 写复杂算子。解决率从 6.7%、50.0% 到 65.3%。再读菱形，算子效率以 1017 为基准，分别为 0.73 倍、1.00 倍和 3.57 倍。两版 Flash 的解决率相差 15.3 个百分点。</p>
      <p>若要把 3.57 倍写进下一份计划，先问算了哪些题，是只算两版都解出的题，还是另有范围？每题的比值怎样汇总？这两点和题量都没有给出。它不能替整项任务计时，也不能证明模型已经能独立训练出下一代。</p>
      ${refs(here('s2-5','自我训练所需的两类能力'),here('s9-2','哪些说法需要收窄'))}
    </section>
    <section id="f4-sound">
      <h2>换到录音室，上一班的判断还能用吗？</h2>
      <p>口述史馆准备给整卷录音转写字幕。每卷十段。只采信<b>同一卷、同样工位数</b>的本机试跑。两档都有记录后，至少九段通过复核才入选，合格的档里选整卷更快的。</p>
      <p>另有一份带原声和文字的校样，专门试走交稿流程。哪怕转写仍等补测，校样也能单独试。接下一班时，试跑页和选档会跟着你过去。你可以沿用，也可以改。</p>
      ${lab('room')}
      ${note('录音、时间、工具行为和授权均为这道练习的约定。这里只在本页模拟。换班不接着上一份校样执行，退一步也只能倒回练习。')}
      <p>回到自己手上的工作，挑一份旧成绩单。把题目、模型版本、工位和允许做的动作挨个换掉，找出第一处会让你重测、改档或停下的变化。</p>
      ${refs(here('s4','电脑操作的确认位置'),here('s8-3','带自己的任务试一次'),here('experiment','回到十张工单'))}
    </section>`
  }
  function mount(host){
    for(const box of host.querySelectorAll('[data-f4-lab]')){
      const id=box.dataset.f4Lab
      const [fresh,,update,,first]=labs[id]
      const body=box.querySelector('[data-f4-canvas]'),say=box.querySelector('[role=status]')
      const previous=[]
      let state=fresh()
      const control=k=>body.querySelector(`[data-f4="${k}"]:not(:disabled)`)
      function act(e){
        const change=e.type==='change'
        const el=e.target.closest(change?'select[data-f4]':'button[data-f4]')
        if(!el||!body.contains(el)||el.disabled)return
        const k=el.dataset.f4,v=change?el.value:null
        if(change&&(el.selectedIndex<0||v===state[k]))return
        const opened=[...body.querySelectorAll('details[open]')].map(n=>n.dataset.f4Fold)
        let focusKey=k,focusSelector='',message=''
        const reset=k==='reset-'+id
        if(reset){
          previous.length=0
          state=fresh()
          focusKey=first
          message='本节已重置，试过的记录已清空。'
        }else if(k==='undo-'+id){
          const last=previous.pop()
          if(!last)return
          state=last.state
          focusKey=last.key
          message='已退回一步。'+(id==='mix'?`终端单 ${qty(state)} 张。`:id==='room'?`第 ${state.shift+1} 班。`:state.run?`用时 ${state.run.time} 秒。`:'可以重新开单。')
        }else{
          previous.push({key:k,state})
          state=JSON.parse(JSON.stringify(state))
          update(state,k,v)
          if(change)message=`已选${el.selectedOptions[0].textContent}。`+(id==='shop'?'请重新开单。':'请重新判断。')
          else if(k.startsWith('job-'))message=`代码 ${10-qty(state)} 张，终端 ${qty(state)} 张。请重新判断。`
          else if(k.startsWith('use-'))message=`已引用${strips[state.source]}页。`
          else if(id==='room'&&k in decisions)message=`已${decisions[k]}。`
          else if(k==='next')focusSelector='.f4-shift'
          else if(k==='found'){
            focusKey='use-2'
            message='丙页已补齐。只补了读数，没有改你的选择。'
          }else focusSelector='[data-f4-answer]'
        }
        featurePages.redraw(body,canvas(id,state,previous.length>0),el)
        if(!reset)for(const d of body.querySelectorAll('details'))if(opened.includes(d.dataset.f4Fold))d.open=true
        const target=(focusSelector&&body.querySelector(focusSelector))||control(focusKey)||control(first)
        say.textContent=message
        if(host.ownerDocument.activeElement!==target)target.focus({preventScroll:true})
        const bounds=target.getBoundingClientRect()
        const top=host.ownerDocument.querySelector('header')?.getBoundingClientRect().bottom||0
        if(focusSelector||bounds.top<top+12||bounds.bottom>window.innerHeight-18)
          target.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})
      }
      box.addEventListener('click',act)
      box.addEventListener('change',act)
    }
  }
  window.studyFeatures['DS-04']={title:'换一张工单，还值得多等吗？',menu,render,mount}
})()
