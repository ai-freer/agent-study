;(()=>{
  'use strict'
  const menu=[['experiment','开场前六分钟'],['sq-desk','哪几项该打断你'],['sq-review','省下的时间去哪了'],['sq-book','先拿一张分表'],['sq-trip','写生队要加订吗']]
  const action=(id,label,cls='')=>`<button type="button" data-sq="${id}" class="${cls}">${label}</button>`
  const main=(id,label)=>action(id,label,'ft-primary')
  const reset=(id,label)=>action(id,label,'ft-reset')
  const field=(id,label,options)=>`<label class="sq-field">${label}<select id="sq-${id}">${Object.entries(options).map(([key,value])=>`<option value="${key}">${value}</option>`).join('')}</select></label>`
  const slot=(id,content='')=>`<div data-sq-view="${id}">${content}</div>`
  const keys=(...items)=>`<div class="ft-actions sq-keys">${items.join('')}</div>`
  const unit=(id,content)=>`<div data-sq-unit="${id}">${content}<p role="status" aria-atomic="true" class="sq-feedback"></p></div>`
  const sources=(...pairs)=>`<p class="ft-source sq-sources">${pairs.map(([url,text])=>`<a href="#${url}">${text}</a>`).join('　')}</p>`
  const src=(id,text)=>['source/'+id,text]
  const own=(n,text)=>['learn/1/9/sec-9-'+n,text]
  const fold=(id,label,body)=>`<details class="sq-fold" id="sq-${id}"><summary>${label}</summary>${body}</details>`
  const two=v=>String(v).padStart(2,'0')
  const sceneName=['早场','午场']
  const clock=(scene,t)=>two((scene?13:8)+Math.floor((54+t)/60))+':'+two((54+t)%60)
  const deadline=(scene,hall)=>({1:2,2:4,3:scene?4:3}[hall]||6)
  const plan=()=>({events:[],eligible:[7,8]})
  const newBank=()=>({now:plan(),back:[],still:null})
  const fresh=()=>({minute:0,seen:[],replacement:false,frames:[],approved:{},log:[]})
  const copy=object=>JSON.parse(JSON.stringify(object))
  const hallNames={1:'改用备用字幕',2:'改场',3:'核外联版',4:'核通版',5:'核通版',6:'核通版',7:'核手改版'}
  const decision=(hall,s)=>hall===2&&s.replacement?'保留本场':hallNames[hall]
  const record=(hall,s)=>hall===2&&s.replacement?'S8':'S7'
  const accepted=(s,scene,h)=>(h===2&&s.locked)||(s.approved[h]&&s.approved[h].time<=deadline(scene,h))
  const list=x=>x.join('、')
  const halls=[1,2,3,4,5,6,7]
  function count(s,scene){
    const on=halls.filter(h=>accepted(s,scene,h))
    const missed=halls.filter(h=>!accepted(s,scene,h)&&s.minute>=deadline(scene,h))
    return `已按时核完 ${on.length} 个厅${missed.length?' · 误点厅号 '+list(missed):''} · 第 8 厅待查`
  }
  function frame(s,label,kind){
    s.frames.push({label,kind})
    s.minute++
  }
  // After the retest, S7 and S8 are separate reads. A batch has one
  // deadline and earns three decisions. Late opinions earn none.
  const needsRead=(s,h)=>h<=2&&!s.seen.includes(record(h,s))
  const duration=(s,h)=>needsRead(s,h)?2:1
  const tooLate=(s,scene,h)=>s.minute+duration(s,h)>deadline(scene,h)
  function windowAfterRetest(s,scene,extra){
    const done=halls.filter(h=>accepted(s,scene,h)).length
    const jobs=[1,2,3,4,7].filter(h=>!s.approved[h]&&!(h===2&&s.locked)&&!tooLate(s,scene,h))
    const order=[...jobs].sort((a,b)=>deadline(scene,a)-deadline(scene,b))
    // Among jobs that could each finish on their own, find the largest
    // feasible set. For any chosen subset, earliest deadline first suffices.
    function most(withReturns){
      const at=Array(7).fill(-Infinity)
      at[s.minute]=done
      for(const h of order){
        const cost=duration(s,h)+(h===4&&withReturns?1:0)
        for(let t=deadline(scene,h);t>=s.minute+cost;t--){
          at[t]=Math.max(at[t],at[t-cost]+(h===4?3:1))
        }
      }
      return Math.max(...at)
    }
    if(!jobs.length)return '已按时核完 '+done+' 个厅。余下的都赶不上各自的期限。'
    const minutes=items=>items.reduce((sum,h)=>sum+duration(s,h),0)
    const required=minutes(jobs)
    const over=required-(6-s.minute)
    const names=jobs.map(h=>h===4?'4–6 厅合批':h+' 厅单核')
    const lock=deadline(scene,2)
    const early=jobs.filter(h=>deadline(scene,h)<=lock)
    const conflict=over<=0&&early.length&&minutes(early)>lock-s.minute?
      list(early)+' 厅共需 '+minutes(early)+' 分钟，到 '+clock(scene,lock)+' 只有 '+(lock-s.minute)+' 分钟。':''
    const tally=done?'计入已按时核完的 '+done+' 个厅，':'按各厅期限排，'
    const selected=jobs.includes(4)&&extra.length?
      '若带上 '+list(extra)+' 厅，批核含退件要 2 分钟，最多 '+most(true)+' 个厅按时。':''
    const pending=jobs.length===1?names[0]:list(names)+'，单看每项都赶得上。合计'
    return pending+'还要 '+required+' 分钟'+(over>0?'，超出 '+over+' 分钟':'')+
      '。'+conflict+tally+'最多 '+most(false)+' 个厅按时。'+selected
  }
  // Each run is the projection of its own agenda. Earlier log entries are
  // never regenerated using the version at the END of the run.
  function advance(s,scene,entry){
    const {key,extra=[]}=entry
    const when=t=>clock(scene,t)
    const time=s.minute
    const due=h=>deadline(scene,h)
    const opened=h=>record(h,s)
    const finish=story=>{
      const missed=halls.filter(h=>!s.approved[h]&&time<due(h)&&due(h)<=s.minute)
      for(const t of [...new Set(missed.map(due))].sort()){
        const ids=missed.filter(h=>due(h)===t)
        const what=t===6?'开场':ids.map(h=>({1:'换轨窗口',2:'场次锁定',3:'送印'}[h])).join('和')
        story+=`${list(ids)} 厅到 ${when(t)} 仍未核，错过${what}。`
      }
      s.log.push({at:when(time)+(s.minute===time?'':'–'+when(s.minute)),story})
      return {s,story}
    }
    if(key==='retake'){
      if(s.replacement)return {story:'这场的 2 厅已收到 S8。没有第二份复测。'}
      if(time>=6)return {story:'本场审核已经结束。要看复测早到会怎样，可撤回一步再试。'}
      const old=s.approved[2]
      s.replacement=true
      // Decisions become effective at the deadline. A later measurement
      // is a separate observation and cannot unmake the actual screening.
      if(old&&old.time<=due(2)&&time>=due(2))s.locked=old
      delete s.approved[2]
      const prior=s.locked?when(old.time)+' 的 S7 改场决定已在 '+when(due(2))+' 锁定，仍然有效。':
        old?when(old.time)+' 的 S7 '+(old.time>due(2)?'补审意见':'改场决定')+'已撤下，原记录还在。':''
      const retest=time>=due(2)?(s.locked?'':'2 厅已错过锁场。')+'S8 只能补审，另需 2 分钟'+(time+2>6?'，开场前排不下。':'。'):
        tooLate(s,scene,2)?'距锁场只剩 1 分钟，读 S8 再签需 2 分钟，只能补审。':'2 厅单核含读 S8，共 2 分钟。'
      return finish('2 厅 S8 复测显示字幕同步。'+prior+retest+windowAfterRetest(s,scene,extra))
    }
    const pair=key==='duo'
    const batch=key==='batch'
    const target=batch?[4,5,6]:pair?[1,2]:[Number(key)]
    if(target.some(h=>s.approved[h])){
      if(pair)return {story:'连核要从两厅都未核时开始。已办的决定留在原位。'+(target.every(h=>s.approved[h])?'两厅都已核过。':'剩下的一厅要单核，过期只能补审。')}
      return {story:`${batch?'4、5、6':key} 厅已经核过。本次未重复占时，也没有增补范围。`}
    }
    const checks=target.filter(h=>h<=2)
    const reads=[...new Set(checks.filter(h=>needsRead(s,h)).map(opened))]
    const minutes=reads.length+(batch?(extra.length?2:1):target.length)
    if(time+minutes>6)return {story:`还剩 ${6-time} 分钟，${key==='2'&&s.replacement?'补审':'这一项'}要 ${minutes} 分钟${reads.length?'，含读 '+list(reads):batch&&extra.length?'，含一分钟退件':''}。没开始，原排程不动。`}
    const outcomes=[]
    if(batch&&extra.length)frame(s,'退件','read')
    if(batch)frame(s,'通版','sign')
    for(const h of target){
      let id=''
      if(h<=2){
        id=opened(h)
        if(!s.seen.includes(id)){
          frame(s,id,'read')
          s.seen.push(id)
          outcomes.push(`${when(s.minute)} 读完 ${id}`)
        }else outcomes.push(`${h} 厅沿用 ${id}，省一次读单`)
      }
      if(!batch)frame(s,h+'厅','sign')
      s.approved[h]={time:s.minute,result:decision(h,s),id}
      if(!batch)outcomes.push(`${when(s.minute)} ${h} 厅${decision(h,s)}${s.minute>due(h)?'（补审意见，已过 '+when(due(h))+'，不执行）':'（按时）'}${h===2&&s.locked?'。仍按 S7 改场':''}`)
    }
    if(batch){
      const exceptions=extra.map(h=>s.approved[h]?`${h} 厅保留先前的独审`:({3:'3 厅外联，须单独核字',7:'7 厅改过，须另核',8:'8 厅未取到本场文件，先查来源'}[h]))
      return finish(`送核 ${list([4,5,6,...extra].sort())} 厅。${exceptions.length?when(time+1)+' 退件。'+exceptions.join('，')+'。':''}${when(s.minute)} 核完通版，4、5、6 厅各记一笔通过。`)
    }
    return finish(outcomes.join('。')+'。')
  }
  function play(p,scene){
    const s=fresh()
    for(const e of p.events)advance(s,scene,e)
    return s
  }
  function reel(s,scene){
    const frames=Array.from({length:6},(_,i)=>{
      const item=s.frames[i]
      const end=clock(scene,i+1)
      const due=[1,2,3].filter(h=>deadline(scene,h)===i+1)
      const cue=i===5?'开场':due.length?'限 '+list(due)+' 厅':''
      return `<div class="sq-frame sq-${item?.kind||'vacant'}"><b>${item?.label||'空'}</b><time>${end}</time><small>${cue}</small></div>`
    })
    return `<div class="sq-caption"><strong>${sceneName[scene]} · ${clock(scene,s.minute)}</strong><span>余 ${6-s.minute} 分钟</span></div>
      <div class="sq-film">${frames.join('')}</div>
      <div class="sq-total">${count(s,scene)}</div>`
  }
  const lines=(pairs,kind='')=>`<dl class="sq-list ${kind}">${pairs.map(([tag,t])=>`<div><dt>${tag}</dt><dd>${t}</dd></div>`).join('')}</dl>`
  function titles(s,scene){
    const by=h=>clock(scene,deadline(scene,h))
    const cue=(h,text)=>{
      const r=s.approved[h]
      if(h===2&&s.locked)return '2 厅 · S7 已锁定改场。S8 '+(r?'补审建议保留原场，未执行。':'只能补审，不能改场次。')
      if(!r&&h===2&&s.replacement&&tooLate(s,scene,h))return '2 厅'+(s.minute>=deadline(scene,h)?'已错过锁场':'锁场前来不及读单再签')+'，S8 只能补审。'
      if(!r&&s.minute<deadline(scene,h)&&tooLate(s,scene,h))return h+' 厅读 S7 再签需 2 分钟，赶不上期限。'
      if(!r)return s.minute>=deadline(scene,h)?h+' 厅错过期限，尚未核。':text
      return `${h} 厅${r.id?' · '+r.id:''} · ${r.time>deadline(scene,h)?'仅留补审意见':'已核'} · ${r.result}`
    }
    return `<div class="sq-headline"><b>S7</b><span>${s.replacement?'1 厅仍用这份试映单。':'两厅共用的试映单。'}字幕比对白慢 4 秒。</span></div>
      ${lines([
        [by(1),cue(1,'1 厅有备用字幕，等你确认换轨。')],
        [by(3),cue(3,'3 厅外联提示交印，须逐字单核。')],
        [by(2),cue(2,s.replacement?'2 厅新单 S8 显示字幕同步，要重定场次。':'2 厅也用 S7，没有备用，等你确认改场。')]
      ])}`
  }
  function results(s,scene){
    const rows=halls.map(h=>{
      const r=s.approved[h],end=deadline(scene,h)
      if(h===2&&s.locked){
        const late=r?clock(scene,r.time)+' '+r.result+' · S8 · 补审意见，未执行':'S8 待补审'+(s.minute+2>6?'，开场前已排不下':'')
        return ['2 厅',clock(scene,s.locked.time)+' 改场 · S7 · 按时，已锁定。'+late]
      }
      if(h===2&&!r&&s.replacement&&tooLate(s,scene,h))return ['2 厅',(s.minute>=end?'误点':'赶不上锁场')+' · S8 待补审'+(s.minute+2>6?'，开场前已排不下':'')]
      if(!r&&s.minute<end&&tooLate(s,scene,h))return [h+' 厅','赶不上期限 · S7 待补审']
      const status=r?`${clock(scene,r.time)} ${r.result}${r.id?' · '+r.id:''} · ${r.time>end?'补审意见，未执行':'按时'}`:s.minute>=end?'误点 · 未核':'待核'
      return [h+' 厅',status]
    })
    return lines([...rows,['8 厅',`最后取到昨日 ${clock(scene,0)}。未核，值班员查断线。`]],'sq-results')
  }
  function history(s){
    return s.log.length?`<ol class="sq-log">${s.log.map(e=>`<li><time>${e.at}</time> ${e.story}</li>`).join('')}</ol>`:'<p class="ft-note">暂时没有审过的文件。</p>'
  }
  function cinema(){
    const s=fresh()
    return `<section id="experiment">
      <h2>八个厅，开场前只剩六分钟</h2>
      <p class="ft-intro">影展的助手把八个厅的材料送到了。耳机里先响起一句「一厅二厅是同一件事，一起过吧」。你是唯一的审片人。先让谁开口？</p>
      <div class="ft-plate sq-cinema" role="group" aria-label="映前排程推演">
        ${slot('reel',reel(s,0))}
        ${slot('head',titles(s,0))}
        <p class="sq-fine">一格一分钟，钟点是办完的期限，踩点算赶上。S 编号表示读单，占一分钟。同一份单子回看不另计时。每厅做决定再花一分钟。3 厅只需一分钟。2 厅到点先锁场，再收新单。锁场前复测会撤下待执行的旧决定，锁场后只能补审。</p>
        ${unit('hear',keys(main('duo','连核 1、2 厅'),action('1','单核 1 厅'),action('2','单核 2 厅'),action('3','核 3 厅外联稿')))}
        ${unit('rewind',keys(action('back','撤回上一步','ft-text'),action('restart','重排本场','ft-text'),action('swap','换到午场','ft-text')))}
        <div class="sq-rule"></div>
        <h3>其余五份都叫「入场提示」</h3>
        <p>4、5、6 厅的原件相同，都是内部通版，样张写着「从东侧门入场」。7 厅手改成了西侧门。8 厅取数断了一天，值班员正在查。</p>
        <p class="sq-fine">通版一批用一分钟。若混进外联、手改或缺文件的例外，先花一分钟统一退件，已经独审的重复件也算。7 厅另审一分钟。都在开场时截止。</p>
        ${unit('range',`<fieldset class="sq-batch"><legend>送进同一批的有 4、5、6 厅，另外带上</legend>
          ${[3,7,8].map(h=>`<label><input type="checkbox" data-sq-extra="${h}"${h!==3?' checked':''}>${h} 厅</label>`).join('')}</fieldset>
          ${keys(action('batch','按样张批核'),action('7','单核 7 厅'))}`)}
        ${slot('outcome',results(s,0))}
        ${unit('later',keys(action('retake','此刻收到 2 厅复测'),action('pin','留一张对照片'),reset('clear','清空两场')))}
        ${slot('deskline','<p class="sq-fine">午场开场前也有六分钟，3 厅交印宽限一分钟。两场分开记录。</p>')}
        ${slot('log',history(s))}
        ${slot('saved')}
      </div>
      <p class="ft-note">影院班次、工时和处置均为教学假设。只在这里排演，撤回能让模拟时钟倒走。误点后的补审只记录意见，真正错过的送印时间无法追回。</p>
    </section>`
  }
  function reading(){
    return `<section id="sq-desk">
      <h2>同一件事，要打断你几次？</h2>
      <p>把胶片换成复盘助手的首页。八条产品线都在更新。「昨晚回归失败，昨天的放行建议要改」和「华东的外部版还露着姓名」得各占一行。负责人不同，动作不同。两行若引的是同一份故障单，就让第二个人顺着编号读原件。</p>
      <p>看板和简报在这里能共用一张桌子。<strong>看板留下谁该做什么，简报省去重复讲述。</strong>要是看完简报还得把八份原件挨个翻开，就去找摘要裁掉的那一列。是收件群、手改痕迹，还是取数的截止时间？</p>
      <h3>让人等，还是让报告等</h3>
      <p>OpenAI 的 Symphony 团队在 2026 年 4 月写道，多数人同时照看三到五个会话还算从容。他们改用工单组织工作，一张工单能产出多份 PR，也可能只交一份调查。部分团队前三周合入的 PR 数增长了 500%。文章没给基数，还说团队更敢做试验了。要知道审核有没有变快，得另量从交稿到人能用的时间。</p>
      <p>模糊的探索仍可让人留在对话里，尽早纠偏。成熟的重复工作则可以等到下一次合报。MiniMax 的 Bunny 在主会话汇总进度、隔离各项执行，只为必须由本人决定的阻塞打断用户。新报告也不会抢占当前轮次。若三分钟后就要送印，光设一个「下一轮再看」的规则还不够。</p>
      ${sources(src('OAI-06/s1','Symphony · 会话与工单'),src('OAI-06/s3','部分团队的 PR 变化'),src('MiniMax/s2-4','Bunny · 中文报告第 21–22 页'),own(1,'产品 §9.1'))}
      <h3>一条消息消失后，谁还能查到它</h3>
      <p>Anthropic 的每日简报按「今天会改变什么行动」筛选，还在发出前复查。确认不了的条目从简报拿掉，记入本轮删减记录。若你负责整条产品线，持续一天的取数中断本身就会改变行动。此时该把最后读到的时刻、缺了哪一段、由谁追查放到眼前。</p>
      <p>DeepSeek 的原型 005 先问有没有事找人，再看系统是否健康、做的事对不对，最后沿触发、评估、工单追一件事。放到这里，8 厅的空白先交给值班员，主管看得见缺口，无需把其他正常进程再巡一遍。</p>
      ${sources(src('Anth-26/s2-3','每日简报 · Decide 与 Verify'),src('DS-05/s2-3','原型 000 · 等人处理'),src('DS-10/s2-1','原型 005 · 监督三问'))}
      ${fold('upgrade','同一个「正常」，还会藏住什么？',`
        <p>原型 008 的示例消息源一页读完会推进游标。即使有一条读不出，它也能报告 <code>ready</code>，在详情里列出不可读数。这与影院整天断线是两种缺口，前者还要追那一条，不宜直接把整天写成中断。</p>
        <p>原型 005 在团队改过的默认规则升级时会标出 <strong>Default updated</strong>。旧默认和新默认摆在团队文本上方。没有旧默认时，只能比较团队文本和新默认。此时能决定保留团队文本或采用新默认，不能断言差异都由这次升级造成。原型 006 又说明，本机管理接口保存设置用的是面板权限。谁能批准这项变更，也要跟着看。</p>
        <p>Anthropic 团队仍逐单看变更意图。评审工具可以按语义条件区分只改注释和触及敏感逻辑的请求。文章介绍了 Antique，但没给这类区分的误判率。把收件范围、数量、样例和逐项处理结果摆出来，是这里对批审的建议。</p>
        ${sources(src('DS-13/s2-11','原型 008 · 消息源'),src('DS-10/s2-3','原型 005 · 升级提示'),src('DS-11/s2-7','原型 006 · 保存权限'),src('Anth-20/s2-4','Scion 团队 · 按意图审查'))}`)}
    </section>`
  }

  // Table 9 columns: illustrative hundredths of a minute, first-read tokens,
  // binary count, GDPval mean, raw solver Mtok. Table 26 gives the ratio
  // directly. Do not recompute it from the rounded Table 9 minutes.
  const pairs=[
    {k:3,from:'G3',to:'G8',type:'共享批处理',a:[12779,35927,15,'0.8200','33.61'],b:[26260,78781,15,'0.7886','39.49'],range:[0.958,2.055,2.191]},
    {k:5,from:'G3',to:'G8',type:'共享批处理',a:[30567,88191,15,'0.8191','33.26'],b:[11138,33413,13,'0.8110','33.17'],range:[0.228,0.364,0.378]},
    {k:3,from:'G2',to:'G5',type:'Bunny 协调',a:[17071,46688,14,'0.8409','46.55'],b:[6001,18003,13,'0.8280','93.23'],range:[0.131,0.352,0.386]},
    {k:5,from:'G2',to:'G5',type:'Bunny 协调',a:[24668,68954,14,'0.8408','67.58'],b:[7804,22333,13,'0.8138','153.12'],range:[0.137,0.316,0.363]},
    {k:3,from:'G4',to:'G6',type:'Bunny · 纯 M4',a:[19033,52748,14,'0.8571','52.55'],b:[15275,45825,13,'0.7804','58.75'],range:[0.328,0.803,0.869]},
    {k:5,from:'G4',to:'G6',type:'Bunny · 纯 M4',a:[20443,58404,15,'0.8321','49.27'],b:[13634,40902,13,'0.8124','70.66'],range:[0.350,0.667,0.700]},
    {k:3,from:'G4',to:'G7',type:'Bunny · 混合',a:[19033,52748,14,'0.8571','52.55'],b:[11415,34246,14,'0.8380','63.64'],range:[0.245,0.600,0.649]},
    {k:5,from:'G4',to:'G7',type:'Bunny · 混合',a:[20443,58404,15,'0.8321','49.27'],b:[10406,31219,13,'0.8028','53.95'],range:[0.267,0.509,0.535]}
  ]
  const fixed=amount=>(amount/100).toFixed(2)
  const ratio=value=>value.toFixed(3)
  const pct=value=>(100*value/2.25).toFixed(4)+'%'
  function rowPlot(p,i){
    const [lo,v,hi]=p.range
    return `<button class="sq-pair" type="button" data-sq="pair-${i}" aria-pressed="${i===0}">
      <span class="sq-pair-name">${p.type} · K=${p.k}<small>${p.to} / ${p.from}</small></span>
      <span class="sq-axis" aria-hidden="true"><i class="sq-extent" style="left:${pct(lo)};width:${pct(hi-lo)}"></i><i class="sq-spot" style="left:${pct(v)}"></i></span>
      <span class="sq-values">${ratio(v)} 倍<small>${ratio(lo)}–${ratio(hi)}</small></span>
    </button>`
  }
  function proof(i){
    const p=pairs[i]
    const values=(v,field)=>field===0?fixed(v):field===1?v.toLocaleString('en-US'):v
    const labels=['折算分钟','首次阅读 Token','二值通过 / 16','GDPval 均分 / 8 项','求解 Token（百万）']
    return `<div class="sq-compare">
      <div><span>并发上限 ${p.k}</span><b>对照 ${p.from}</b><b>候选 ${p.to}</b></div>
      ${labels.map((l,k)=>`<div><span>${l}</span><span>${values(p.a[k],k)}</span><span>${values(p.b[k],k)}</span></div>`).join('')}
    </div>`
  }
  function extraTime(i,n,rate=8){
    const p=pairs[i],original=p.a[0]-p.b[0],unit=rate*100,now=original-n*unit
    const diff=now>0?'少用 '+fixed(now):now<0?'多用 '+fixed(-now):'相差 0.00'
    const q=p.b[2]-p.a[2]
    const limit=original>0?Math.floor(original/unit):0
    const breakeven=original>0?(limit>=24?`（按每项 ${rate} 分钟计，全查 24 项仍未反超对照，约需 ${limit+1} 项才反超）`:`（按每项 ${rate} 分钟计，多查超过 ${limit} 项即反超对照）`):''
    return `<strong>${p.to} 比 ${p.from} ${diff} 分钟</strong>
      <p>候选 ${fixed(p.b[0])} ＋ 回查 ${rate*n} ＝ ${fixed(p.b[0]+unit*n)} 分钟。对照仍是 ${fixed(p.a[0])} 分钟。${breakeven}</p>
      <p>${original<0?'哪怕没有回查，候选的折算负担就更高。':now>=0?'原来省下的 '+fixed(original)+' 分钟，够这次回查。':'回查已经吃掉原来省下的 '+fixed(original)+' 分钟。'}二值任务${q?'少通过 '+(-q)+' 项':'通过数相同'}，GDPval 均分较低。这里没有假定补读能修好交付。</p>`
  }
  function research(){
    return `<section id="sq-review">
      <h2>少翻几个窗口，会不会多翻几十页？</h2>
      <p>MiniMax Code 0.8.0 比过两种合并。G8 把任务交给一个 M4 共享会话，对照是 M4 Medium 独立会话 G3。Bunny 协调器下，G5（Flash）对照同款 Flash High 独立会话 G2，G6（纯 M4）与 G7（Flash+M4 混合）均对照 M4 High 独立会话 G4。<strong>K 是并发上限。每行两边都做同一套 24 项。</strong></p>
      <div class="ft-plate sq-trial">
        <figure>
          <figcaption>折算注意力倍数 · 候选除以本行对照。点为示例 A，线为 45 组参数的最小到最大值。虚线代表一样费时。</figcaption>
          <div class="sq-scale" aria-hidden="true"><span>0</span><span>1</span><span>2.25</span></div>
          ${pairs.map(rowPlot).join('')}
        </figure>
        <p class="sq-fine">点一行核对原数，再把多出来的回查加回去。</p>
        ${slot('proof',proof(0))}
        <div class="ft-actions" role="group" aria-label="单次净回查时长">${[4,8,12].map(m=>`<button type="button" data-sq="rate-${m}" aria-pressed="${m===8}">每项 ${m} 分钟</button>`).join('')}</div>
        <label class="sq-price" for="sq-times">假设每项另花 <b id="sq-rate">8</b> 分钟，候选比对照多查 <b id="sq-n">0</b> 项</label>
        <input type="range" min="0" max="24" step="1" value="0" id="sq-times" aria-valuetext="每项 8 分钟，多查 0 项">
        <div class="sq-ends"><span>0 项</span><span>24 项</span></div>
        <div id="sq-cost" role="status" aria-atomic="true">${extraTime(0,0,8)}</div>
        ${keys(reset('costreset','重置对照和回查'))}
        <p class="sq-fine">加回的工时是教学假设，对八行用同一设置。按表 9 展示到小数点后两位的分钟数相加。上图仍画原始比值，表里的通过数、得分和用量也不随假设改变。</p>
      </div>
      <p>K 为 3 时，共享会话把回复串成长文，首次阅读从 35,927 增至 78,781 Token。K 为 5 的那轮压成一份摘要，降到 33,413。对照也变了，G3 这一轮要读 88,191。仅凭这两轮，不能给团队定一条「第五项开始合并」的规则。</p>
      <p>G5 的折算负担在两档的全部参数下都低于 G2，求解 Token 却约为对照的 2.00 和 2.27 倍。两档各少通过一道二值题。要不要用协调器，得再问省下的时间能否抵过补审，质量和用量是否都能接受。</p>
      ${fold('sources','摊开图 20、表 9 和表 26',`
        <p>固定模拟用户，每个条件跑一轮。16 道二值题按通过数计，另 8 道 GDPval 取连续分的均值。表 26 中 6 组协调器对独立对照（G5/G2、G6/G4、G7/G4，各两档）的 ΔW 均在 −2 至 0 之间；其中 K 为 3 时 G7 与独立会话对照 G4 持平（14/16，ΔW = 0，G6 与 G7 同属 Bunny 协调器），不能笼统把所有协调器都说成必然少过题。</p>
        ${[['f20','图 20 · 第 25 页 · 两档并发的预设配对'],['t09','表 9 · 第 26 页 · 分钟、首次阅读、用量和质量'],['t26','表 26 · 第 50 页 · 敏感性范围与质量差']].map(([id,label])=>`<figure><img loading="lazy" src="local-figures/mm-${id}.png" alt="MiniMax 中文报告${label}"><figcaption>${label}</figcaption></figure>`).join('')}
        <p class="sq-fine">在下方的「全部配对与原图放大」可继续放大原件。</p>`)}
      <p class="ft-note">中文报告 §4.2–4.3、§8.2 和附录 F.1。示例 A 的阅读与输入速率分别为每分钟 300 和 30 Token，切回一次算 5 秒，机器等待不算。这是模拟记录的折算，未给真人计时。45 组参数用来检查换速率会不会翻转结论，不能当成置信区间。单轮实验也没有预设质量非劣界。</p>
      ${sources(src('MiniMax/attention','全部配对与原图放大'),src('MiniMax/s2-4','折算方法 · 表 8、27、28'),src('MiniMax/exhibits','中文报告图表索引'))}
    </section>`
  }
  const east=['A2','B4','C6']
  const bookStart=()=>({n:0,who:false,north:false,run:1,foreign:'wait',note:false,taken:[],signed:[],log:[]})
  const codeList=a=>a.join(' · ')
  const eastNote=b=>b.note?'华东批注「C6 也在华北第一页」':'未加批注'
  function coverage(b,scope){
    const north=b.north?['C6','D8','E1']:['C6','D8']
    const abroad=b.foreign==='ready'?['E1','F3']:[]
    const all=scope==='three'
    const rows=east.concat(north,all?abroad:[])
    const ids=[...new Set(rows)]
    const repeated=ids.filter(id=>rows.indexOf(id)!==rows.lastIndexOf(id))
    const problems=[]
    if(!b.north)problems.push('华北还少第 2 页')
    if(all&&b.foreign!=='ready')problems.push(b.foreign==='stop'?'海外这轮已经取消':b.run===1?'海外只有等待动作结束，名单尚未到':'海外 H'+b.run+' 仍在查询，分表未到')
    return {north,abroad,rows,ids,repeated,problems,base:all?6:4,name:all?'三地':'华东和华北'}
  }
  function register(b,{scope,method}){
    const c=coverage(b,scope)
    const wrong=method==='sum'
    const missing=c.problems.length
    const note=wrong?`直接相加是 ${c.rows.length} 行，${list(c.repeated)} ${c.repeated.length>1?'各':''}出现两次。`:`已见 ${c.ids.length} 个不同会员号。`
    if(missing||wrong)return {story:`未写入。${note}${missing?c.problems.join('，')+'，还不能和上周同期比。':''}${wrong?'同一位会员买两地的票仍算一人。':''}`}
    const delta=c.ids.length-c.base
    const row=`${c.name} · ${c.ids.length} 人（${codeList(c.ids)}），上周同范围 ${c.base} 人，${delta===0?'持平':delta>0?'多 '+delta+' 人':'少 '+(-delta)+' 人'}。`
    if(b.signed.some(r=>r.body===row))return {story:'这份范围和名单已经写过，本次没有覆盖旧表。'}
    b.signed.push({n:b.n+1,body:row})
    return {story:'已写入。'+row,changed:true}
  }
  function bookAction(b,key,inputs){
    let story=''
    if(key==='note'){
      if(b.note)return {story:'C6 的批注已经在华东稿上。'}
      b.note=true
      story='批注留在华东原稿。'+(b.taken.length?'此前取出的副本不回填。':'')
    }else if(key==='take'){
      if(b.taken.some(r=>r.body===eastNote(b)))return {story:'相同的华东稿已取出，可在下方查看。'}
      b.taken.push({n:b.n+1,body:eastNote(b)})
      story='已取出华东 3 人分表，'+eastNote(b)+'。其余两地的进度不变。'
    }else if(key==='north'){
      if(b.north)return {story:'华北的两页都到了。没有重复计入第 2 页。'}
      b.north=true
      story='华北第 2 页补到 E1，标明这是末页。华东和华北均已齐页。'
    }else if(key==='who'){
      if(b.who)return {story:'已经查过 H1 的命令 T88。仍只说明由谁执行。'}
      b.who=true
      story='T88 属于海外第一轮 H1，执行者为子 Agent 海鸥。命令归属不会给名单增加一行。'
    }else if(key==='stop'){
      if(b.foreign==='ready')return {story:'海外已经交了分表，没有在途查询可取消。若只要两地，可在下方另选范围。'}
      if(b.foreign==='stop')return {story:'本轮已取消，华东与华北没有变化。'}
      b.foreign='stop'
      story=`已确认取消 H${b.run}。华东的原稿、批注状态和已取出的副本不动。${b.north?'两地已齐，可用上周两地数比较。':'华北还缺一页，两地合计也要等。'}`
    }else if(key==='again'){
      if(b.foreign!=='stop')return {story:b.foreign==='ready'?'海外已有完整分表。':'海外还在查，不再并开一轮。'}
      b.run++
      b.foreign='wait'
      story=`另开 H${b.run}。上轮取消记录保留，新一轮还没有交件。`
    }else if(key==='foreign'){
      if(b.foreign==='stop')return {story:`H${b.run} 已取消，没有取到分表。若仍需海外结果，可另开一轮。`}
      if(b.foreign==='ready')return {story:'海外分表已到。重复查看不增加人数。'}
      b.foreign='ready'
      story=`H${b.run} 交回已结页的名单 E1、F3。${b.north?'E1 也见于华北。':'华北仍少一页。'}`
    }else if(key==='sign')return register(b,inputs)
    return {story,changed:true}
  }
  function registerRows(b){
    const c=coverage(b,'three')
    const state=b.foreign==='stop'?'取消已确认':b.foreign==='wait'?(b.run===1?'wait 的 item.done 已到 · 分表未到':'查询中 · 还没有分表'):'已齐页'
    return lines([
      ['华东',`<b>${codeList(east)}</b>　已齐页<br>${eastNote(b)}`],
      ['华北',`<b>${codeList(c.north)}</b>　${b.north?'已齐页':'仅第 1 页，共 2 页'}`],
      ['海外',`<b>H${b.run} ${codeList(c.abroad)}</b>　${state}<br>H1 命令 T88 · ${b.who?'海鸥执行':'归属未查'}`]
    ],'sq-register')
  }
  function slips(b){
    const note=b.taken.map(t=>[t.n,`华东副本 · 3 人（${codeList(east)}）<br>${t.body}`])
    const total=b.signed.map(t=>[t.n,'总表 · '+t.body])
    return note.length+total.length?lines(note.concat(total).sort((a,b)=>a[0]-b[0]).map(([n,text])=>['第 '+n+' 步',text])):'<p class="sq-fine">还没取走分表，也没写过总表。</p>'
  }
  function book(){
    const b=bookStart()
    return `<section id="sq-book">
      <h2>等三地交齐，会耽误谁？</h2>
      <p>发行部同时查三地本周购票会员。华东早上就要自己的分表。下午，只有你能写入总表，跨区购票的同一会员只算一人。上周华东和华北合计 4 人，三地合计 6 人，均已按会员号去重。</p>
      <div class="ft-plate sq-pages" role="group" aria-label="购票会员复核">
        <p class="sq-fine">教学名单 · 字母数字组合是会员号。同号指同一个人。</p>
        ${slot('zones',registerRows(b))}
        ${unit('east',keys(main('take','先取华东分表'),action('note','在华东稿圈注 C6'),action('north','补华北末页')))}
        ${unit('foreign',keys(action('who','查 T88 归属'),action('foreign','等海外交件'),action('stop','取消海外查询'),action('again','另开海外查询')))}
        <div class="sq-rule"></div>
        <h3>总表打算写哪一行</h3>
        ${unit('write',`<div class="sq-choices">${field('scope','本周与上周的范围',{three:'三地',two:'华东和华北'})}${field('method','人数算法',{sum:'各区行数相加',id:'按会员号去重'})}</div>
          ${keys(main('sign','由我核对并写入'),action('undo-book','撤回上一步'),reset('reset-book','重开三地查询'))}`)}
        ${slot('copies',slips(b))}
        ${fold('journal','逐步核查取件、取消和写表',slot('booklog','<p>尚无记录。</p>'))}
      </div>
      <p>交给三个人去查，最后要有人对同一行负责。先写明覆盖范围，保留会员号与批注。临时改成两地，只有上周也能取到同口径的两地数，才有资格说增减。即使海外后来补齐，也不该悄悄改掉先前取走的版本。</p>
      <p>归档的 OpenAI Agents API 指南把协调动作和业务结果分开。创建或等待的 <code>item.done</code> 只确认那次动作结束。查某条命令是谁执行的，要按该命令的回合取 <code>subagent_id</code>，主 Agent 对应空值。要查交了什么，再看主 Agent 汇总、已存记录和文件。事件流没有完整逐字稿。</p>
      <p>该版子 Agent 不支持 function tools。共享环境里的文件也会互相影响。分开查票、由一名负责人写表，以及这里的取消确认，都是本例的约定，接口没有替产品做完这些决定。</p>
      ${sources(src('OAI-14/s2-2','什么工作能分开'),src('OAI-14/s2-4','工具边界'),src('OAI-14/s2-5','协调动作'),src('OAI-14/s2-6','命令归属'),own(2,'产品 §9.2'))}
      <h3>下一次试用，先给谁计时</h3>
      <p>DeepSeek 的 Super-agent §7.1 让约 300 条合成消息涌进来，约 20 条是工作请求，编码用耗时工具代替。V4.1-Flash 论文图 10 则让一队 Agent 做同一道题，比较不同时限下的得分。调度省时、答案变好，都没测发行业务员要花多久查清一位重号会员。</p>
      <p>拿同一批脱敏任务，交替用独立工单和合并简报。记录第一份能单用的结果何时到手、最终核对花了多久、多少次还得找回原件。另查错放、漏审和总用量。若只早拿到摘要，复核反而更慢，就把最常回查的字段放回首页再试。</p>
      ${sources(src('DS-02/s3','Super-agent · 多事调度'),src('DS-17/s2-6','V4.1-Flash · 同题协作，第 35–36 页'))}
    </section>`
  }

  const trips=[
    {name:'周三',ids:['07','10','11'],done:true,move:'enough',flip:'new'},
    {name:'周五',ids:['07','10'],done:true,move:'buy',flip:'leave'},
    {name:'周六',ids:['07','10','11'],done:false,move:'hold',flip:'end'}
  ]
  const tripAnswers=()=>({move:'',proof:'',flip:'',report:''})
  const moves={'':'选择安排',buy:'先报补订量',enough:'先签班车改线',hold:'先保留补订时段'}
  const reasons={'':'选择依据',owner:'代查人的姓名',pages:'西校的缺页标记',rows:'两个校区的行数相加',both:'两校结页名单和重号'}
  const changes={'':'选择一件变化',end:'西校确认当前页为末页',new:'新来一位从未登记的学生',leave:'一位只报东校的学生退出',worker:'西校换了一位核对人'}
  function tripPrompt(i){
    const t=trips[i]
    return `<div class="sq-manifest"><b>${t.name}写生队</b>${lines([
      ['东校','12 行，已结页。'],['西校',`已见 11 行，${t.done?'已结页':'标记为还有下一页'}。`],
      ['两边都见过','学号 '+codeList(t.ids)+'。']
    ])}</div>`
  }
  function mark(i,a){
    const t=trips[i]
    if(!a.move||!a.proof||!a.flip)return '还缺'+list(['move','proof','flip'].flatMap((key,j)=>a[key]?[]:[['安排','依据','变化'][j]]))+'，补完再核。'
    const amount=23-t.ids.length
    const need=t.done?'both':'pages'
    const miss=[]
    if(a.move!==t.move){
      miss.push('安排需要改。'+(!t.done?(a.move==='enough'?'签完改线已到 14:59。西校还留着下一页，缺多少没定，供应商也来不及留时段了。':'西校还留着下一页，现在报不出准确份数。'):
        a.move==='hold'?'两边都给了末页，供应商不再留时段。':
        a.move==='buy'?'这份补订没有缺额。检查一个学号在两处登记了几次。':'签完改线已到 14:59，有人领不到，补订也来不及了。'))
    }
    if(a.proof!==need){
      const why={owner:'知道谁查过，无法证明页数或人数。',rows:'行数包含跨校重号，不能给出应备份数。',both:'西校还没结页，所谓两张结页名单并不存在。',pages:'这次西校已经结页，没有缺页标记。'}
      miss.push('依据要重选。'+why[a.proof])
    }
    if(a.flip!==t.flip){
      const why={worker:'核对人变了，人数和页数没变。',end:'原件已经标明末页，再确认一次不改变名单。',new:t.done?'加一位只会改变补订量，第一件事不变。':'多一人也补不齐缺页，仍算不准订量。',leave:t.done?'少一人只会增加余量，第一件事不变。':'退一人也补不齐缺页，仍算不准订量。'}
      miss.push('这项变化不足以改判。'+why[a.flip])
    }
    if(miss.length)return miss.join('')
    const calc='12 ＋ 11 − '+t.ids.length+' ＝ '+amount
    return `三项吻合。${t.name}${t.done?calc+' 人，'+(amount===20?'刚好够，14:59 签好改线。新来一位就要先报补订。':'14:59 补订一份，15:00 签好改线。东校独有的一人退出后刚好够用，可先签改线。'):'目前看见 '+calc+' 人，西校尚未齐页。14:59 留下时段，15:00 签好改线。若确认现有页就是末页，20 份够用，可以先签改线。'}`
  }
  function trip(){
    return `<section id="sq-trip">
      <h2>写生队马上出发，先办哪一件？</h2>
      <p>每天 14:58，你要在班车出发前安排写生材料。每天各有 20 份，不跨天调拨。同一学号跨校报名只领一份，两校各自没有重号。</p>
      <p>办一件要一分钟，班车改线最晚 15:00 签完。供应商只等到 14:59，缺材料要报确切的补订量。仅在名单不全时可以先保留补订时段。材料够用就不用找供应商。</p>
      <div class="ft-plate" role="group" aria-label="写生队备料练习">
        ${keys(...trips.map((t,i)=>`<button type="button" data-sq="trip-${i}" aria-pressed="${i===0}">${t.name}</button>`))}
        ${slot('trip',tripPrompt(0))}
        <p class="sq-fine">先排第一分钟。再找一件会让你改办另一件事的变化，其他记录不变。只改数量，仍算同一件事。</p>
        ${field('move','第一分钟办什么',moves)}
        ${field('proof','你依据的是',reasons)}
        ${field('flip','哪件事会改变应做的安排',changes)}
        ${keys(main('verify','核对这一天'),reset('retry','重答当天'),reset('reset-trip','重置三天'))}
        <p class="sq-feedback" role="status" aria-atomic="true" id="sq-reply"></p>
      </div>
    </section>`
  }

  function mount(host){
    const get=selector=>host.querySelector(selector)
    const all=selector=>[...host.querySelectorAll(selector)]
    const byId=id=>get('#sq-'+id)
    const put=(id,markup)=>{get('[data-sq-view="'+id+'"]').innerHTML=markup}
    const button=id=>get('[data-sq="'+id+'"]')
    const active=(prefix,i)=>all('[data-sq^="'+prefix+'-"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sq===prefix+'-'+i)))
    let banks=[newBank(),newBank()],scene=0
    let row=0
    let b=bookStart(),back=[]
    let day=0,answers=trips.map(tripAnswers)

    // Keep native fields and their focus. Only the small output for this
    // action is live. Avoid jumping through several controls on a phone.
    function keepInView(trigger,feedback){
      const a=trigger.getBoundingClientRect(),f=feedback.getBoundingClientRect()
      const height=window.innerHeight
      if(f.bottom>height-10&&f.bottom-a.top<height-124)feedback.scrollIntoView({block:'nearest'})
    }
    function clearFeedback(target){
      for(const node of target.closest('section').querySelectorAll('.sq-feedback'))node.textContent=''
    }
    function respond(target,message){
      clearFeedback(target)
      const messageNode=target.closest('[data-sq-unit]').querySelector('.sq-feedback')
      messageNode.textContent=message
      keepInView(target,messageNode)
    }
    function printCinema(){
      const bank=banks[scene],s=play(bank.now,scene)
      put('reel',reel(s,scene))
      put('head',titles(s,scene))
      put('outcome',results(s,scene))
      put('log',history(s))
      button('swap').textContent='换到'+sceneName[1-scene]
      for(const input of all('[data-sq-extra]'))input.checked=bank.now.eligible.includes(Number(input.dataset.sqExtra))
      const other=play(banks[1-scene].now,1-scene)
      put('deskline',`<p class="sq-fine">${sceneName[1-scene]}停在 ${clock(1-scene,other.minute)}。午场的 3 厅交印比早场宽限一分钟。两场分开记录。</p>`)
      let saved=''
      if(bank.still){
        const photo=play(bank.still,scene)
        saved=`<div class="sq-print"><h3>${sceneName[scene]}对照片 · 留照时</h3>${reel(photo,scene)}${history(photo)}</div>`
      }
      put('saved',saved)
      return s
    }
    function cinemaAction(target,key){
      const bank=banks[scene]
      const now=bank.now
      let message=''
      if(key==='back'){
        if(!bank.back.length)return respond(target,'这是本场的起点，暂无可撤的排程。')
        bank.now=bank.back.pop()
        message='已撤回一步。'
      }else if(key==='swap'){
        scene=1-scene
        message=`回到${sceneName[scene]}。1 厅换轨限 ${clock(scene,2)}，3 厅交印限 ${clock(scene,deadline(scene,3))}，2 厅锁场限 ${clock(scene,4)}。`
      }else if(key==='pin'){
        if(!now.events.length)return respond(target,'排过一次再来留照。')
        bank.still=copy(now)
        message='已留在本场记录下方。重排和撤回都保留它，再次留照会替换它。'
      }else if(key==='clear'){
        scene=0
        banks=[newBank(),newBank()]
        message='两场排程和对照片均已清空。'
      }else if(key==='restart'){
        if(!now.events.length&&String(now.eligible)==='7,8')return respond(target,'本场还在起点。')
        bank.back.push(copy(now))
        bank.now=plan()
        message='本场回到起点，可以撤回这次重排。'
      }else{
        const entry={key,extra:key==='batch'||key==='retake'?[...now.eligible]:[]}
        const out=advance(play(now,scene),scene,entry)
        if(!out.s)return respond(target,out.story)
        bank.back.push(copy(now))
        bank.now.events.push(entry)
        message=out.story
      }
      const s=printCinema()
      respond(target,`${message}${sceneName[scene]} ${clock(scene,s.minute)}，余 ${6-s.minute} 分钟。`)
    }
    let rate=8
    function cost(resetAll=false){
      if(resetAll){row=0;rate=8;byId('times').value='0'}
      active('pair',row)
      for(const m of [4,8,12])host.querySelector(`[data-sq="rate-${m}"]`)?.setAttribute('aria-pressed',String(m===rate))
      const n=Number(byId('times').value)
      put('proof',proof(row))
      byId('rate').textContent=rate
      byId('times').setAttribute('aria-valuetext','每项 '+rate+' 分钟，多查 '+n+' 项')
      byId('n').textContent=n
      byId('cost').innerHTML=extraTime(row,n,rate)
    }
    function printBook(){
      put('zones',registerRows(b))
      put('copies',slips(b))
      put('booklog',b.log.length?`<ol class="sq-log">${b.log.map(x=>`<li>${x}</li>`).join('')}</ol>`:'<p>尚无记录。</p>')
    }
    function workBook(target,key){
      let message=''
      if(key==='reset-book'){
        b=bookStart()
        back=[]
        byId('scope').value='three'
        byId('method').value='sum'
        byId('journal').open=false
        message='已回到华北第 1 页，清空本次批注、副本和总表。'
      }else if(key==='undo-book'){
        if(!back.length)return respond(target,'暂无可撤回的记录。')
        b=back.pop()
        message=`查询和留稿回到第 ${b.n} 步，当前试填选项保留。海外 H${b.run} ${b.foreign==='stop'?'已取消':b.foreign==='ready'?'已交件':'仍未交件'}。`
      }else{
        const previous=copy(b)
        const result=bookAction(b,key,{scope:byId('scope').value,method:byId('method').value})
        message=result.story
        if(result.changed){
          back.push(previous)
          b.log.push(message)
          b.n++
          message='第 '+b.n+' 步。'+message
        }
      }
      printBook()
      respond(target,message)
    }
    function printTrip(){
      active('trip',day)
      put('trip',tripPrompt(day))
      for(const key of ['move','proof','flip'])byId(key).value=answers[day][key]
      byId('reply').textContent=answers[day].report
    }
    function task(target,key){
      if(key==='reset-trip'){
        day=0
        answers=trips.map(tripAnswers)
      }else if(key==='retry')answers[day]=tripAnswers()
      else if(key==='verify')answers[day].report=mark(day,answers[day])
      else day=Number(key.slice(5))
      printTrip()
      if(key==='verify')keepInView(target,byId('reply'))
    }
    host.addEventListener('click',event=>{
      const target=event.target.closest('button[data-sq]')
      if(!target)return
      const key=target.dataset.sq
      if(target.closest('#experiment'))cinemaAction(target,key)
      else if(target.closest('#sq-review')){
        if(key.startsWith('pair-'))row=Number(key.slice(5))
        if(key.startsWith('rate-'))rate=Number(key.slice(5))
        cost(key==='costreset')
      }else if(target.closest('#sq-book'))workBook(target,key)
      else if(target.closest('#sq-trip'))task(target,key)
    })
    host.addEventListener('input',e=>{
      if(e.target.id==='sq-times')cost()
    })
    host.addEventListener('change',e=>{
      const el=e.target
      if(el.matches('[data-sq-extra]')){
        const bank=banks[scene]
        const chosen=all('[data-sq-extra]:checked').map(t=>Number(t.dataset.sqExtra))
        if(String(bank.now.eligible)===String(chosen))return
        bank.back.push(copy(bank.now))
        bank.now.eligible=chosen
        const used=bank.now.events.some(t=>t.key==='batch')
        const updated=!used&&bank.now.events.some(t=>t.key==='retake')?windowAfterRetest(play(bank.now,scene),scene,chosen):''
        respond(el,used?'本场通版已核。勾选只改试排范围，已审记录不变。':'拟送核 '+list([4,5,6,...chosen].sort())+' 厅，预计 '+(chosen.length?2:1)+' 分钟。还没占用时间。'+updated)
      }else if(el.closest('#sq-trip')){
        answers[day][el.id.slice(3)]=el.value
        answers[day].report=''
        byId('reply').textContent=''
      }else if(el.closest('#sq-book'))clearFeedback(el)
    })
  }
  window.studyFeatures['1-9']={
    title:'八个厅只剩六分钟，先审哪一份？',
    menu,
    render(){return cinema()+reading()+research()+book()+trip()},
    mount
  }
})()
