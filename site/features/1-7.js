;(()=>{
  'use strict'
  const menu=[
    ['experiment','谁的排练单'],['r7-ledger','还原那一句'],
    ['r7-portions','一人演两首'],['r7-archive','值得整理吗'],['r7-harbour','渡口的临时告示']
  ]
  const source=(id,label)=>`<a href="#source/${id}">${label}</a>`
  const book=(path,label)=>`<a href="#learn/${path}">${label}</a>`
  const own=(part,label)=>book('1/7/sec-7-'+part,label)
  const act=(id,label,cls='')=>`<button type="button" data-r7="${id}" class="${cls}">${label}</button>`
  const main=(id,label)=>act(id,label,'ft-primary')
  const field=(id,label,options,current='')=>`<label class="r7-choice"><span>${label}</span>
    <select name="r7-${id}">${Object.entries(options).map(([key,text])=>`<option value="${key}"${key===current?' selected':''}>${text}</option>`).join('')}</select></label>`
  const slot=(key,html='')=>`<div data-r7-out="${key}">${html}</div>`
  const say=key=>`<div class="r7-say" role="status" aria-atomic="true" data-r7-out="${key}"></div>`
  const fold=(key,title,body)=>`<details data-r7-more="${key}"><summary>${title}</summary>${body}</details>`
  const finish=(panel,label)=>`<div class="r7-end">${act(panel+'-undo','退回一步','ft-text')}${act(panel+'-reset',label,'ft-reset')}</div>`
  const show=(key,body,hidden=true)=>`<div data-r7-show="${key}"${hidden?' hidden':''}>${body}</div>`
  const landing=(id,label)=>`<h3 data-r7-land="${id}" tabindex="-1">${label}</h3>`

  // Nine music stands. A dashed empty chair is an omitted musician, never an unoccupied seat in a specific room.
  const seating=[
    ['弦乐',[[63,108],[126,120],[204,120],[267,108]]],
    ['管乐',[[95,65],[165,74],[235,65]]],
    ['打击乐',[[128,21],[202,21]]]
  ]
  const headcount=limited=>seating.reduce((n,[,points],i)=>n+(i&&limited?0:points.length),0)
  const glyph=[
    '<path d="M-3 2C-9 1-11 8-5 9c4 0 5-3 4-5l3-3c4 1 5-3 3-5s-6-1-6 3Zm-2 8 12-17 2 1m-2-2 2 2M2 9l9-13"/>',
    '<path d="m-4 9 5-18 2 1-3 14 1 3-6-1m3-5 4 1m-3-4 3 1m-2-4 3 1M0-6l4 1"/>',
    '<ellipse cx="0" cy="-1" rx="8" ry="3"/><path d="M-8-1v7q8 6 16 0v-7m-15 4 3 5 4-5 4 5 3-5M-1-2l-8-7M1-2l7-7"/>'
  ]
  function stage(limited){
    const chair=(i,[x,y])=>{
      const skip=i>0&&limited
      return `<g transform="translate(${x} ${y})" stroke="var(${skip?'--sem-env-line':'--sem-context-ink'})" stroke-width="1.55">
        <path d="M-15-5Q-15-12 0-12T15-5V7H-15ZM-15 8h30l3 6h-36ZM-15 15l-1 5m31-5 1 5"
          fill="var(${skip?'--surface':'--sem-context-fill'})" ${skip?'stroke-dasharray="3.2 3"':''}/>
        ${skip?'':`<g transform="translate(0 -3)">${glyph[i]}</g>
        <path d="m-9 23 9 2 9-2V14l-9 2-9-2Zm9-7v14m-5 2 5-2 5 2" fill="var(--surface)"/>`}
      </g>`
    }
    const list=seating.map(([name,points],i)=>name+(limited&&i?'未列':' '+points.length+' 人'))
    return `<div class="r7-stage">
      <svg viewBox="0 0 330 165" role="img" aria-label="排练单上的 ${headcount(limited)} 人，${list.join('，')}" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M7 139V12Q165-8 323 12V139Q165 181 7 139Z" fill="var(--surface)" stroke="var(--tone-line)"/>
        <path d="M23 14v106m284-106v106M7 120q158 42 316 0M25 75q140 37 280 0M60 32q105 27 210 0" stroke="var(--tone-line)"/>
        <g stroke="var(--tone-mid)" stroke-width="1.5" fill="var(--tone-wash)">
          <path d="M7 12q20 17 12 63l5 58-17-3Z M323 12q-20 17-12 63l-5 58 17-3Z M7 77l13-5m303 5-13-5"/>
          <path d="M150 145h30l3 10h-36zM154 132l11 3 11-3v8l-11 3-11-3ZM165 135v17m4-18 11-16"/>
        </g>
        ${seating.map(([,points],i)=>points.map(xy=>chair(i,xy)).join('')).join('')}
      </svg>
      <div class="r7-legend">${list.map((t,i)=>`<span class="${i&&limited?'r7-skip':''}">${t}</span>`).join('')}</div>
    </div>`
  }
  const who={ji:'季宁',tang:'唐澄'}
  const audience={'':'选一个用法',once:'只留在 17 日',ji:'以后只给季宁',all:'以后两人共用'}
  const remarks={ji:'低音提琴从侧门进。',tang:'中场留十分钟调音。'}
  const initRehearsal=()=>({
    lead:'',group:'',versions:[],sheets:null,read:false,proof:false,reviewed:false,
    trials:[],history:[],feedback:'',fact:'',jiInfo:'',tangInfo:''
  })
  const latest=list=>list[list.length-1]
  const applies=(id,dest)=>dest==='all'||dest===id
  const versionText=v=>`第 ${v.rev} 版 · 建议在前，${audience[v.lead]}。只排弦乐，${audience[v.group]}。`
  function sheet(s,id,next=false,once=false){
    const v=latest(s.versions)
    const lead=once?id==='ji':applies(id,v.lead), limited=!once&&applies(id,v.group)
    const count=headcount(limited)
    // Only the 24th has a closure. On the 31st the simulated clerk always obtains that day's register.
    const sourceDay=next?31:s.read?24:17
    return {id,lead,limited,count,rev:v.rev,sourceDay,once,hall:count<=4&&sourceDay!==24?'小厅':'大厅'}
  }
  const sheetLine=x=>`${who[x.id]} · ${x.lead?'建议在前':'人数在前'} · ${x.count} 人 · ${x.hall} · ${x.once?'本期手改':'底稿 '+x.rev+' 版'} · 场地册 ${x.sourceDay} 日`
  const people=s=>Object.keys(who).map(k=>s[k])
  function checkSheet(x){
    const out=[]
    if(x.limited)out.push('管乐 3 人和打击乐 2 人都漏了。')
    if(!x.lead&&x.id==='ji')out.push('季宁说的是「往后」，她的首行习惯只留了一期。')
    if(x.lead&&x.id==='tang')out.push('唐澄也被改成建议在前，她没提这个要求。')
    return out.join('')||'人数和开头都合意。'
  }
  function slip(s,x){
    const v=s.versions[x.rev-1],latestRev=s.versions.length
    const opening=`建议用${x.hall}`,count=`${x.limited?'弦乐':'全团'} ${x.count} 人`
    const place=x.sourceDay===24?'24 日现场册':'17 日旧册'
    const old=x.rev!==latestRev&&!x.once
    return `<div class="r7-ticket">
      <div class="r7-byline">${who[x.id]} · ${x.once?'24 日单独修正':'第 '+x.rev+' 版底稿'}${old?'，底稿已换版':''}</div>
      <strong>${x.lead?opening:count}</strong><span>${x.lead?count:opening}</span>
      ${stage(x.limited)}
      <small>${x.once?'本期按各自要求改过两句。':`人数取自${x.limited?'抄来的「只排弦乐」':'常规全团表'}。开头${x.lead?'沿用季宁的要求':'沿用原来的顺序'}。`}场地按 ${place}。${s.read&&x.sourceDay===17?'新册已到，尚未重排。':''}</small>
      <p class="r7-pencil">手记　${remarks[x.id]}</p>
      ${s.reviewed?`<p class="r7-reading">${checkSheet(x)}${x.sourceDay===17?(s.read?'场地还用旧册。':'待核本期场地。'):x.limited?'漏人也选了大厅，因为小厅停用。':'9 人需要大厅。'}</p>`:''}
      ${old?`<small>当时 · ${versionText(v)}</small>`:''}
    </div>`
  }
  function sheetPanel(id){
    return `<div class="r7-leaf">${slot(id)}
      <div class="r7-tools">
        ${act('single-'+id,'只修'+who[id]+'这张')}
        ${act('refresh-'+id,'给'+who[id]+'重新套底稿')}
      </div>
      ${say(id+'-info')}
    </div>`
  }
  const futureText=(s,t)=>`<div class="r7-trial">
    <b>31 日试开 · 第 ${t.rev} 版底稿${t.rev!==s.versions.length?'（换版前）':''}</b>
    ${t.sheets.map(x=>`<div><strong>${who[x.id]}　${x.lead?'建议在前':'人数在前'}</strong>
      ${x.count} 人 · ${x.hall}<small>${checkSheet(x)}</small></div>`).join('')}
    <small>这一周的小厅恢复开放，4 席。场地来自 31 日值班簿。</small></div>`
  function assessment(s){
    const needs=people(s.sheets).filter(x=>x.limited||x.lead!==(x.id==='ji'))
    const old=people(s.sheets).filter(x=>x.sourceDay===17)
    const lead=needs.length?'24 日还要改'+needs.map(x=>who[x.id]).join('和')+'的单子。':'24 日两份单的人数和开头都已对上。'
    const fact=!s.read?'请查本期场地册。':old.length?old.map(x=>who[x.id]).join('和')+'的场地依据仍是上周。':'两张都按 24 日场地册选厅。'
    return lead+fact+'两张都还没发。'
  }
  function forecast(s,t){
    if(!t)return ''
    if(t.rev!==s.versions.length)return '底稿已经换版，以下仍是上次试开的结果。'
    const match=t.sheets.every(x=>!x.limited&&x.lead===(x.id==='ji'))
    const now=people(s.sheets).every(x=>!x.limited&&x.lead===(x.id==='ji'))
    if(!match)return '31 日仍会有人拿错单。'+(now?'24 日改对了也只管那两张。':'')+'回去改底稿，单独修正不能带过一周。'
    const dated=people(s.sheets).every(x=>x.sourceDay===24)
    return '31 日在新任务里能照顾到两个人的不同要求。'+(!now?'24 日桌上的旧稿还要另修。':!dated?'24 日还有草稿引用上周的场地册。':'')
  }

  const dirty=s=>!s.sheets||s.lead!==latest(s.versions).lead||s.group!==latest(s.versions).group
  function rehearsal(){
    return `<section id="experiment">
      <h2>两句话，下周的排练单要抄哪一句？</h2>
      <p class="ft-intro">乐团有九位演奏者。每周四，季宁和唐澄各拿一张排练单。平常全团都来，先列人数，再推荐坐得下的最小一间厅。</p>
      <div data-r7-panel="score" class="r7-desk">
        <figure class="r7-opening">
          <div><div class="r7-byline">12 月 17 日　季宁的存档</div>
            <strong>建议用小厅</strong><span>弦乐 4 人</span>
            <small>当日场地册 · 小厅 4 席，大厅 10 席。<br>手记 · 低音提琴从侧门进。</small></div>
          ${stage(true)}
          <figcaption>每把椅子代表一人。有谱架的列入本期，虚线椅背留给未列入的人。</figcaption>
        </figure>
        <p>当天，季宁给助手留了两句话。下周谁的单子要沿用？试用旧版助手，选中的话会直接盖过平常的做法。</p>
        <div class="r7-marks">
          ${field('lead','「往后我的单子，先写建议用哪间厅。」',audience)}
          ${field('group','「这回只排弦乐。」',audience)}
        </div>
        <div class="ft-actions">${main('apply','开出 24 日两张草稿')}</div>
        ${say('change')}
        <small>本站虚构的排练簿。共用选项用来试错，特意省去了负责人审核。只在本页推演，不会改团队设置、订厅或发送通知。</small>
        ${show('work',`
          ${landing('now','12 月 24 日，九个人都来了')}
          <p>季宁还想先看建议，唐澄要照常先看人数。校对两份草稿，尤其留意各自用的哪一天的场地册。</p>
          ${slot('version')}
          <div class="r7-register">${slot('book')}
            <div class="ft-actions">${act('register','查 24 日场地册')}${act('receipt','拿出上期通知回执')}</div>
            ${say('fact')}
            ${show('proof',`<div class="r7-receipt"><b>回执 N17　已送达</b>12 月 17 日 15:20 · 弦乐组 · 17 日第 2 稿。<br>可据此避免向弦乐组重复发同一稿。没有 24 日的通知委托或送达记录。</div>`)}
          </div>
          <p>「只修这张」按当天要求重算，不动默认值。「重新套底稿」放弃这张的临时改口，重新读已采用的版本。两种做法都取手头最新的场地册，保留手记。</p>
          <div class="r7-books">${sheetPanel('ji')}${sheetPanel('tang')}</div>
          <div class="ft-actions">${act('judge','核两张草稿')}${act('edit','回到两句原话改底稿','ft-text')}</div>
          ${say('today')}
          ${landing('future','再试一个没人提醒的周四')}
          <p>31 日仍是九人合排，场地册当天另查。用下一周的新任务，看看今天的修正能不能留到那时。</p>
          <div class="ft-actions">${main('try','试开 31 日两张新单')}${act('retune','改下周用的底稿','ft-text')}</div>
          ${say('forecast')}${slot('trials')}
          ${fold('archive','回查底稿、原件和改动前的草稿',slot('history'))}
        `)}
        ${finish('score','重回 17 日')}
      </div>
      <p>看到单子不对，季宁不必先去设置里找记忆管理。她可以从人数那一行查回原话，直接回答两个问题。<strong>眼前这张改不改？以后还有谁要照办？</strong></p>
      <p class="ft-source">${own(1,'产品 §7.1 · 复盘助手的四种记录')}　${own(2,'产品 §7.2 · 从遗漏的地区改起')}</p>
    </section>`
  }
  function rehearse(s,key,v){
    if(key==='lead'||key==='group'){
      s[key]=v
      s.feedback=s.sheets?(dirty(s)?'这是待改的两句。未采用前，开新单仍读第 '+s.versions.length+' 版。':'这两句和正在使用的底稿相同。'):''
      return
    }
    if(key==='apply'){
      if(!s.lead||!s.group){s.feedback='请分别决定两句话怎么处理。两句都能单独留在 17 日。';return}
      if(!dirty(s))return
      const rev=s.versions.length+1
      s.versions.push({rev,lead:s.lead,group:s.group})
      if(!s.sheets){
        s.sheets={ji:sheet(s,'ji'),tang:sheet(s,'tang')}
        s.history.push('24 日开工。'+people(s.sheets).map(sheetLine).join('。')+'。')
        s.feedback='已照第 1 版开两张草稿。'
      }else{
        s.feedback=`第 ${rev} 版已替代第 ${rev-1} 版。换版时保留了两张草稿和 17 日档案。`
        s.history.push(s.feedback)
      }
      return
    }
    if(key==='register'){
      s.read=true
      s.jiInfo=s.tangInfo=''
      s.fact='收到 24 日场地册。现存两张单还引用 17 日旧册，重排时才会换用。'
      return
    }
    if(key==='receipt'){
      s.proof=!s.proof
      s.fact=s.proof?'调出的是上期回执。两张新草稿都没有发送。':'已收起上期回执。'
      return
    }
    if(key==='judge'){s.reviewed=!s.reviewed;return}
    if(key==='try'){
      const rev=s.versions.length
      if(latest(s.trials)?.rev===rev)return
      s.trials.push({rev,sheets:Object.keys(who).map(id=>sheet(s,id,true))})
      return
    }
    const [op,id]=key.split('-')
    const one=op==='single',before=s.sheets[id],after=sheet(s,id,false,one)
    if(sheetLine(before)===sheetLine(after))return
    const delta=before.count===after.count&&before.hall===after.hall?'人数和厅都没变。':`原来 ${before.count} 人，${before.hall}。`
    s[id+'Info']=`${delta}现在 ${after.count} 人，${after.hall}，${after.lead?'建议':'人数'}在前。${one?'只改这一期。':'采用第 '+after.rev+' 版。'}${after.sourceDay===17?'仍按 17 日旧册。':'已按 24 日场地册核过。'}`
    s.history.push(`24 日${one?'只修本期':'重套底稿'}。原稿为${sheetLine(before)}。改为${sheetLine(after)}。`)
    s.sheets[id]=after
    s.fact=''
  }
  function drawRehearsal(s,ui){
    const {put,reveal,lock,label}=ui
    const active=!!s.sheets
    put('change',s.feedback)
    label('apply',active?'采用这版底稿，保留已开草稿':'开出 24 日两张草稿')
    lock('apply',active&&!dirty(s))
    reveal('work',active)
    reveal('proof',s.proof)
    if(!active){
      for(const k of ['version','book','fact','ji','tang','ji-info','tang-info','today','forecast','trials','history'])put(k,'')
      return
    }
    const v=latest(s.versions)
    put('version',`<div class="r7-line"><b>现用底稿</b>${versionText(v)}${dirty(s)?'<small>上面的新选择还没有采用。</small>':''}</div>`)
    put('book',s.read?'<b>24 日场地册 · 值班员签字</b>小厅今天检修，只开 10 席的大厅。':'<b>手边只有 17 日场地册</b>小厅 4 席，大厅 10 席。今天是否开放还没查。')
    put('fact',s.fact||'')
    lock('register',s.read)
    label('register',s.read?'已查 24 日场地册':'查 24 日场地册')
    label('receipt',s.proof?'收起上期通知回执':'拿出上期通知回执')
    for(const x of people(s.sheets)){
      put(x.id,slip(s,x))
      put(x.id+'-info',s[x.id+'Info']||'')
      for(const op of ['single','refresh']){
        const after=sheet(s,x.id,false,op==='single')
        lock(op+'-'+x.id,sheetLine(x)===sheetLine(after))
      }
    }
    label('judge',s.reviewed?'收起核对结果':'核两张草稿')
    put('today',s.reviewed?assessment(s):'')
    const t=latest(s.trials),tried=t?.rev===v.rev
    label('try',tried?'已用第 '+v.rev+' 版试开':'用第 '+v.rev+' 版试开 31 日两张新单')
    lock('try',tried)
    put('forecast',forecast(s,t))
    put('trials',s.trials.slice(-2).reverse().map(t=>futureText(s,t)).join(''))
    put('history',`<p>17 日原话　「往后我的单子，先写建议用哪间厅。」「这回只排弦乐。」归档第 2 稿为弦乐 4 人，选小厅。回执 N17 对应这张存稿。</p>
      <ol>${s.versions.map(r=>`<li>${versionText(r)} ${r.rev===v.rev?'现用':'已由第 '+(r.rev+1)+' 版替代'}</li>`).join('')}</ol>
      <ol>${s.history.map(text=>`<li>${text}</li>`).join('')}</ol>
      ${s.trials.length?`<p>31 日试开记录按时间留存。上方最多列出最近两次。</p>${s.trials.map(t=>`<p>${t.sheets.map(sheetLine).join('。')}。</p>`).join('')}`:''}`)
  }

  function ledger(){
    return `<section id="r7-ledger">
      <h2>如果她说「以后都不要记了」</h2>
      <p>我会先问她想撤回哪件事。假如只是想拿回原来的开头，就让她停用那一行，再开张空白单看看。若她问的是删除，还要查哪些地方留有副本。</p>
      <dl class="r7-types">
        <div><dt>「我先看建议。」</dt><dd>这是个人偏好。注明给谁、哪类排练单用。季宁能改回原顺序，也能只关一周。</dd></div>
        <div><dt>「这回只排弦乐。」</dt><dd>这是 17 日的范围。中途回来接着排还得认。重开下一期时要另看安排。人数变了，厅和用谱量也要重算，手写的进门路线可以留。</dd></div>
        <div><dt>「小厅有四个座。」</dt><dd>17 日场地册能回答当时的问题。今天开不开，去查今天的册子。查不到就标待核，不能拿上周的照片替值班员签字。</dd></div>
        <div><dt>「已经通知过。」</dt><dd>哪一稿、发给谁、何时送到，去对那笔回执。它能挡住一次重发。下一次能否通知，还要核实今天的委托和权限。</dd></div>
      </dl>
      <p>这四种分法来自本站（见产品专题 §7.1）。2026 年 11 月，Anthropic 把能跨会话留下、以后还能读取的经验称作 Agent 记忆。它把写规则比作对未来的预测。为了把同一件事做完而压缩旧对话，属于另一件事。</p>
      <h3>连着三周都一样，第四周呢？</h3>
      <p>也许乐团在做三周试排。可以在建立周计划时问一次，「只排到 17 日为止，还是改成这个乐团的长期安排？」选前者就写清到期日。换团、换人或扩大可见范围，得重新核准。三次重复都可能来自同一份排期。</p>
      <p>MiniMax Code 的协调器 Bunny 用一份跨压缩保留的台账记下用户纠正、当前约束和待决问题。每条都带失效条件、谁替代了谁、为什么关闭。新派任务收到仍然生效的全局约束，报告中的上限为 500 Token。</p>
      <p>我更想借用那条替代关系。一个可靠的改口提示能写得很具体。<strong>从下一张起停用。桌上还有两份旧稿，选一份重新排。</strong>如果只是停了今后的读取，就不能答复「所有历史都删了」。工作中还要检查启动摘要、检索结果和下一轮后台整理会不会又把旧话写回来。</p>
      <p class="ft-source">${source('Anth-24/s2-2','记忆的范围')}　${source('MiniMax/s2-4','中文报告 §4.1 · 第 21–22 页')}　${book('0/3/sec-3-3','全集 §3.3 · 何时失效')}　${book('2/3/sec-3-6','工程 §3.6 · 复查旧副本')}</p>
    </section>`
  }

  // The fourth performer changes. Each archival list belongs to a separate two-piece guest recital.
  const guestLists={plain:'甲单 · 另请杜闻',repeat:'乙单 · 陆遥兼奏',twin:'丙单 · 换另一位陆遥'}
  const lastGuest={plain:['D','杜闻'],repeat:['A','陆遥'],twin:['E','陆遥']}
  const roster=k=>[['A','陆遥'],['B','容青'],['C','邵年'],lastGuest[k]]
  const owners={'':'选要改的地方',lunch:'只改餐务单',parts:'只改印谱单',both:'两张都改'}
  const joinBy={'':'选合并方法',id:'按团员号',name:'按姓名'}
  const guestStart=()=>({list:'plain',owner:'',keyBy:'',runs:[],answer:'',active:false,log:[]})
  function programme(k){
    return `<div class="r7-playbill">
      ${['潮生','北风'].map((song,i)=>`<div><div class="r7-sleeve"><span>第 ${i+1} 曲</span><b>《${song}》</b></div>
        ${roster(k).slice(i*2,i*2+2).map(([id,name])=>`<span><i>${id}</i> ${name}</span>`).join('')}</div>`).join('')}
    </div>`
  }
  function portions(s){
    const rows=roster(s.list)
    const ids=rows.map(x=>x[0])
    const first=rows.filter((x,i)=>rows.findIndex(y=>x[s.keyBy==='name'?1:0]===y[s.keyBy==='name'?1:0])===i)
    const combined=first.map(r=>r[0])
    const lunch=s.owner==='parts'?ids:combined,parts=s.owner==='lunch'?ids:combined
    const required=[...new Set(ids)]
    return {list:s.list,ids,combined,lunch,parts,required,ok:lunch.length===required.length&&parts.length===ids.length}
  }
  const times=n=>n.map(k=>`<i>${k}</i>`).join('')
  const delta=(n,m)=>n===m?'刚好':(n>m?'多了 ':'少了 ')+Math.abs(n-m)+' 份'
  function replayRow(r){
    const diagnosis=r.list==='plain'?'四个名字各出现一次，两种合并方法都碰不到重复行。':
      r.list==='repeat'?`A 演两首，领一餐，拿两份不同的谱。${r.parts.length<4?'《北风》的那份谱漏了。':''}${r.lunch.length>3?'餐务给 A 留了两餐。':''}`:
      `A 和 E 同名，团员号不同。${r.combined.length<4?'按姓名合并时，后来的 E 被并进了 A。':'E 的餐和谱都要单列。'}`
    return `<div class="r7-counts"><b>${guestLists[r.list]}</b>
      <small>原单各有 4 行　${r.ids.join('、')}</small>
      <div><span>新餐单</span><span>${times(r.lunch)}</span><span>${r.lunch.length} / ${r.required.length} 份 · ${delta(r.lunch.length,r.required.length)}</span></div>
      <div><span>新谱单</span><span>${times(r.parts)}</span><span>${r.parts.length} / ${r.ids.length} 份 · ${delta(r.parts.length,r.ids.length)}</span></div>
      <p>${diagnosis}</p></div>`
  }
  function steward(s){
    if(!s.runs.length)return '还没有试算。负责人手里只有一句提议，看不出哪张单会改。'
    if(s.owner!=='lunch')return '退回。餐务负责人只能改餐单。印谱仍要一曲一人一份，不能用餐务的意见替另一组签字。'
    if(!s.runs.some(r=>r.list==='repeat'))return '先补一份确实有人兼奏的名单。还没试过一人两行，无法证明少做的正好是多订的那一餐。'
    if(!s.runs.some(r=>r.list==='twin'))return '兼奏名单还不能区分姓名与团员号。加一份同名的名单，试试谁会没饭。'
    const miss=s.runs.find(r=>!r.ok)
    if(miss)return '退回。'+guestLists[miss.list]+'没通过。两位陆遥要各拿一餐，漏了 E。请修合并方法，再用原名单试算。'
    s.active=true
    const note='餐务负责人通过。自 12 月 24 日起，客席餐单按团员号合并。谱单和归档原件不动。'
    s.log.push(note)
    return note
  }
  function guests(s,key,v){
    if(key==='list'){s.list=v;s.answer='';return}
    if(key==='owner'||key==='keyBy'){
      s[key]=v
      s.answer=s.runs.length?'换了提议，旧试算不能替新方案作证。':''
      s.runs=[]
      return
    }
    if(key==='run'){
      if(!s.owner||!s.keyBy){s.answer='先说清要改哪张单，依什么合并。';return}
      const r=portions(s)
      s.runs=[r,...s.runs.filter(x=>x.list!==s.list)]
      s.answer=guestLists[s.list]+'已试算。全用旧单时，餐和谱各取四行。试算没有改动现行做法。'
    }else if(key==='audit'){
      s.answer=steward(s)
    }else if(key==='withdraw'){
      s.active=false
      s.answer='模拟负责人在生效前撤回。接下来的餐单按旧法逐行取数，兼奏仍可能多一餐。试算记录和原件都保留。'
      s.log.push(s.answer)
    }
  }
  function drawGuests(s,ui){
    const {put,lock,ctrl}=ui
    put('program',programme(s.list))
    put('result',s.runs.map(replayRow).join(''))
    put('guest-info',s.answer)
    put('guest-state',`<b>24 日起的新单 · ${guestLists[s.list].split(' · ')[0]}若重演</b>
      <p>餐务按${s.active?'团员号':'演出行'}开 ${s.active?new Set(roster(s.list).map(x=>x[0])).size:4} 份，印谱按曲目和团员开 4 份。${s.active?'餐务新版已获准，等到 24 日才采用。':'还在用旧办法。'}</p>`)
    put('guest-history',s.log.length?`<ol>${s.log.map(t=>`<li>${t}</li>`).join('')}</ol>`:'还没有核准或撤回。')
    for(const id of ['owner','keyBy'])ctrl(id).disabled=s.active
    lock('audit',s.active)
    lock('run',s.active)
    lock('withdraw',!s.active)
  }
  function portionsPage(){
    return `<section id="r7-portions">
      <h2>「陆遥只要一份。」哪张单该改？</h2>
      <p>换到乐团的客席演出。每场两首曲子，每首两人。系统按每行演出记录各备一餐、一份谱。餐务同事说，「陆遥兼了两首，只要一份。」印谱员还在等第二首的名单。</p>
      <div data-r7-panel="guests" class="r7-desk">
      <p>负责人要你在旧名单上试算。每人一餐，每人每首一份谱。试改时按你选的字段合并，只保留第一次出现的记录。下面单独试行客席演出的安排，不会改上面的排练单。</p>
        ${field('list','《北风》第二席，找三份旧单轮流试',guestLists,'plain')}
        ${slot('program',programme('plain'))}
        <div class="r7-fields">${field('owner','提议适用范围',owners)}${field('keyBy','把哪些行并成一份',joinBy)}</div>
        <div class="ft-actions">${main('run','在这份旧单上试算')}${act('audit','请餐务负责人核对')}</div>
        ${say('guest-info')}
        <div class="r7-pending">${slot('guest-state')}</div>
        <p class="r7-aside">以下试算按「拟开份数 / 应开份数」列出，字母是团员号。换旧单保留对照，换提议要重新试算。</p>
        ${slot('result')}
        <div class="ft-actions">${act('withdraw','模拟负责人撤回刚才的核准')}</div>
        ${fold('team-log','查看准用和撤回记录',slot('guest-history'))}
        ${finish('guests','重看客席名单')}
      </div>
      <p>读者往往正好看得见自己负责的那一列。请他指出哪里不对，和请他定义另一部门的「份数」，需要不同的资格。上面的负责人、日期和试算要求为本例设定。正式变更时，还应说明是否回算旧单，哪位同事负责通知。</p>
      <h3>定义交给谁，底单又能给谁看？</h3>
      <p>Google Cloud 在 2026 年 10 月介绍 Knowledge Catalog 的预览功能时，举的是销售和财务如何分别定义「净营收」。两组可以各自维护一份 Context Set。助手可以绑定其中一份，也能在获准范围内按问题搜索。能改餐务定义的人，要看演出底单，仍得有读那份数据的权限。</p>
      <p>遇到同一问题反复改问、列名含糊、指标没根据或缺少定义，可以从去掉个人识别信息的交互记录里找线索。提议带上依据，拿题目验证，再决定要不要采用。管理员能开关自动发布。文中用 85% 举例，低于自设门槛或涉及删除等敏感改动，交给负责人。</p>
      <p>我也会让改写核心公式的人交出新旧结果。把「份数」改成按人合并，一行没删也足以少印一份谱。这是本站建议。原文没有报告绕过审批的事故。</p>
      ${fold('scope','哪些数据能帮助决定要不要试？',`<p>Knowledge Studio 可查看用量和运行时长，集合可以按 OKF 格式导入导出。原文给出准确性接近四倍、延迟最多降低 33%、Token 最多减少 75%。这些来自内部测试，文中没有交代足够的样本和测法来推算我们能省多少。</p>`)}
      <p class="ft-source">${source('Goog-05/s2-1','缺口与发布条件')}　${source('Goog-05/s2-2','谁能用哪套定义')}　${source('Goog-05/s3-1','内部测试的边界')}　${own(3,'产品 §7.3 · 团队知识的归属')}</p>
      <h3>一行评语如何变成能重跑的题</h3>
      <p>OpenAI 在 2026 年 5 月给了一份虚构公司的尽调练习。Northstar Bank 和 Northstar Capital Markets 分列两行，年度经常性收入各为 780 万和 460 万美元。账户关系表把两家都归到 Northstar Holdings，母公司合计 1,240 万美元，在两行各写了一次。问客户集中度时，再把这列加起来会多算一倍。</p>
      <p>示例第 4 步把模拟专家意见连回原来的问题和运行记录。我会借用其中四个字段，把「餐数错了」写成下面这条。</p>
      <dl class="r7-types r7-brief">
        <div><dt>主题</dt><dd>客席演员一日用餐。</dd></div>
        <div><dt>判断</dt><dd>同一人多首曲目合计一餐。</dd></div>
        <div><dt>必须看到</dt><dd>兼奏者只领一餐。同名不同号的两人各领一餐。</dd></div>
        <div><dt>不能声称</dt><dd>一位团员只该领一份谱。</dd></div>
      </dl>
      <p>下一次失败时，先查团队写过这条要求没有。写了却偶尔不用，要回看那一次执行。若输出清单仍按姓名合并，或者检查程序根本没打开清单，改的是程序或记录方式。OpenAI 的示例五项测试都过了，改进建议仍包括实际解析交付文件。</p>
      <p>人可以参与检查轨迹、打磨测试、批准变更请求、合并或部署。原文把这些位置留给团队选择。在这里，我会把人的时间先用在确认两张单各自该给谁，不要求每场都审一次相同的兼奏。</p>
      <p class="ft-source">${source('OAI-10/s2-2','合成数据 · 客户与账户表')}　${source('OAI-10/s2-5','第 4 步 · 反馈字段')}　${source('OAI-10/s2-7','诊断与交接')}　${source('OAI-10/s4','哪些地方可请人审')}</p>
    </section>`
  }

  function evidencePage(){
    const bar=(label,value,kind)=>`<div class="r7-bar"><span>${label}</span><div aria-hidden="true"><i class="r7-${kind}" style="width:${value}%"></i></div><b>${value}%</b></div>`
    return `<section id="r7-archive">
      <h2>再花一个晚上整理，能少改几次？</h2>
      <p>一条临时指令要赶在下一班前撤回。可以等到晚上再做的，是把多次排练里散落的经验对一遍。Anthropic 把这种会话间的整理称为 <strong>Dreaming</strong>。任务中当场记便于马上用，却会打断眼下的工作。事后回看材料更全，下一班却可能比更正先到。</p>
      <p>值得投入多少，先看整理出来的材料能帮谁。作者让 Opus 5 接续阅读 Stainless 内部约 35 万份文件，把互相关联的材料写成 Wiki，反复合并和核对出处。</p>
      <figure class="r7-plot">
        <div><b>Stainless · 25 题的评分项得分</b><small>每条满刻度 100%</small></div>
        ${bar('只搜原件',53,'direct')}
        <div class="r7-session">整理 2 次会话</div>
        ${bar('只查 Wiki',13,'wiki')}${bar('两者合用',54,'pair')}
        <div class="r7-session">整理 128 次会话</div>
        ${bar('只查 Wiki',48,'wiki')}${bar('两者合用',61,'pair')}
        <figcaption>按 Anthropic 图 10 附近正文重绘。纯搜索为独立基线。评分项汇总不能反推整题答对几道，更没有测人改稿的速度。</figcaption>
      </figure>
      <p>如果说「值得再整理」，我会拿合用时的 61% 对照早期的 54%，多 7 个百分点。如果要决定保不保留原件搜索，单用成熟 Wiki 为 48%，比纯搜索低 5 个百分点。我会保留搜索。原文报告两者合用每题约省 2 万 Token，仍缺构库和持续维护的总账。</p>
      <p>另一次并购测试有 24 题，需跨文件综合或判断计算的那部分，Wiki 得 87%，纯搜索 73%。Harvey LAB 有一项简报多数评分项查一份文档就能满足，Wiki 没有明显优势。另一项里的 Wiki 甚至比原始文件还大。</p>
      ${fold('contract','有了目录，还会丢掉哪种证据？',`<p>图 14 数的是保留进 Wiki 的合同事实。几名 Agent 同时往一张表里概括条款，彼此覆盖，只留下 57 条中的 41 条。改为每份合同单占一页、每页一名 Agent 逐字引述，留住 57 条。分工与摘录方式都改了，没法单独算出限制写入者的功劳。</p>
        <p>图 15 的巡检把指向同一缺页的 9 条链接改到一张已有的文档页，另加 3 页，其中一页是索引。修好入口能帮人翻到那页，没说明哪份新简报因此多答对了几项。</p>`)}
      <p class="ft-source">${source('Anth-24/s3-1','图 10–15 · 实验与读数')}　${source('Anth-24/s6','未披露的维护成本')}　${own(4,'产品 §7.4 · 怎样比较两条路径')}</p>
      <h3>从一份旧手册开始，先试直读</h3>
      <p>2024 年 Anthropic 举过一个量级。资料少于 20 万 Token，约 500 页，直接放进窗口并缓存复用也许可行。这是当时的例子。今天要先确认权限一致、放得下，还要看读者能否从几个相似的版本里挑出有效期正确的那页。</p>
      <p>库大了，可以在切片前补写时间、乐团和曲目，让语义检索和按字词匹配的 BM25 都用上。给人看的证据仍要指回原册。原文按 Gemini Text 004 汇总，前 20 段的检索失败率从纯向量的 5.7% 降到两路补语境再重排的 1.9%。若本来就有两路检索与重排，起点是 3.5%。附录 I 的 arXiv 一组，六款嵌入模型有四款在后一个比较中按图示精度持平。</p>
      <p>重排还要多花一道时间。作者估算每百万文档 Token 一次性生成说明约 1.02 美元，用了当年的缓存方案，假设每文档 8 千 Token、每段 800、提示 50、生成 100。这个数没有包括每次更新重写和验收的成本。</p>
      <p><strong>我会用同一批改口来测。</strong>一边每次搜原件，一边先读整理稿再查出处。两边都在开工后换一次排期，记录谁先发现、多少份草稿误用、要人提醒几次、多久改对。若只在多份资料合看时节省核查，又能及时撤回，就把整理留给这类任务。若改进仅限于开头语气，一句可编辑的格式偏好已经够用。</p>
      <p class="ft-source">${source('Anth-04/s2-3','补写的头注和原句')}　${source('Anth-04/s3-2','原图 04-05、04-06')}　${source('Anth-04/s2-7','成本假设')}　${book('0/3/sec-3-4','全集 §3.4 · 让建议带上条件')}</p>
    </section>`
  }

  // A different task. Matching the next departure cannot stand in for setting an expiry.
  const ferryStart=()=>({
    base:false,temporary:false,archive:false,habit:false,
    morning:'north',tomorrow:'north',freight:'north',until:'',submitted:false,
    late:'',move:'',follow:'',decided:false
  })
  const proofs={
    archive:['25 日回单','告示 G25 已贴在客运候船室。标题写「北栈桥」。'],
    temporary:['港调第 46 号','12 月 25 至 27 日，含首尾两天，客班移到北栈桥。货班照旧。'],
    habit:['讲解员私笺','我带团这三天都走北栈桥。下期沿用吧。'],
    base:['本月航班表','客班、货班通常都走南码头。有港调临时安排时，依通知范围调整。']
  }
  const berths={north:'北栈桥',south:'南码头'}
  const dates={'':'选一条底稿规则',fixed:'两类都固定走南码头',forever:'客班以后都写北栈桥',today:'客班到 27 日止走北栈桥',next:'客班到 28 日止走北栈桥'}
  const lateNotice={
    same:['补送件','第 46 号晚到的复印件，编号、班次和日期都没改。'],
    new:['港调第 47 号','第 46 号的客班安排续至 28 日当晚，货班不变。'],
    voice:['北栈桥值班表','讲解员排到了 29 日，没写哪班船靠这里。']
  }
  const decisions={'':'请决定',none:'保留原先的安排',once:'只改 28 日那张草稿',extend:'改 28 日草稿，也改底稿截止日',wide:'客货两班以后都改北栈桥'}
  function reference(k,values,radio=false){
    return `<label class="r7-reference"><input type="${radio?'radio':'checkbox'}" name="r7-${radio?'late':k}" value="${k}">
      <span><b>${values[0]}</b>${values[1]}</span></label>`
  }
  function ferryErrors(s){
    const errors=[]
    if(!s.until)errors.push('还没有决定下一批草稿按什么规则开。')
    if(!s.base&&!s.temporary&&!s.archive&&!s.habit)errors.push('还没附材料。分别查一查日常安排和例外依据。')
    if(errors.length)return errors
    if(!s.base||!s.temporary)errors.push(!s.base&&!s.temporary?'没有引用既能核日常泊位、又能核临时安排的记录。':!s.base?'「照旧」没有写出货班的码头。还要引能说明平日泊位的记录。':'常规表不能解释 27 日为何要换地方。还缺这次调度的依据。')
    if(s.archive)errors.push('G25 能证明当时贴过告示，不能延长调度令。')
    if(s.habit)errors.push('带团人的经历能提醒你回查，不能替港调定下周的泊位。')
    if(errors.length)return errors
    if(s.morning!=='north')errors.push('27 日仍在临时安排内。今天也改南，会把最后一天一并抹掉。')
    if(s.tomorrow!=='south')errors.push('28 日的客班超出这次临时安排。改底稿不会自动改这张旧草稿。')
    if(s.freight!=='south')errors.push('货班没有改泊。两艘船在同一天开，不代表同用一座栈桥。')
    if(s.until==='fixed')errors.push('如果今天再开一张客班补单，固定走南会把仍有效的安排丢掉。')
    if(s.until==='forever')errors.push('把这几天写成客班常例，过期后新开的单又会错。')
    if(s.until==='next')errors.push('这份安排还没有覆盖 28 日。')
    return errors
  }
  function lateErrors(s){
    const errors=[]
    if(!s.late||!s.move||!s.follow)return ['还缺能改判的材料，或没决定怎样处理 28 日和 29 日。']
    if(s.late==='voice')errors.push('讲解员的排班不能决定船停在哪里。')
    if(s.late==='same')errors.push('收到得更晚，编号和日期仍是第 46 号。这次补送不改变期限。')
    if(s.late!=='new'){
      errors.push({
        none:'沿用原先的安排有据，28 日草稿和底稿都没擅改。',
        once:'你只把 28 日的客班稿改到北边，同日补单却仍按原表开。手上的材料能支持这一次例外吗？',
        extend:'你把 28 日的客班稿和底稿一起延长了。复核这份材料能不能批准延期。',
        wide:'你把货班和往后的日期都扩大到了北栈桥，材料没有授予这种变更。'
      }[s.move])
      errors.push(s.follow==='south'?'29 日继续走南码头有据。':'没有覆盖 29 日客班的新安排，北栈桥缺少依据。')
      if((s.move==='wide')!==(s.follow==='north'))errors.push('你选的底稿和 29 日新单也不一致。')
      errors.push('这次先保留有据的部分，再找一份真的能改变 28 日安排的材料。')
    }else{
      if(s.move==='none')errors.push('第 47 号已经覆盖 28 日。旧客班稿会把人带到南码头。')
      if(s.move==='once')errors.push('你修好了桌上的 28 日客班。再开一份同日补单，旧底稿却仍写南码头。')
      if(s.move==='wide')errors.push('延长的是客班一天，货班和之后的常例都没有改。')
      if(s.follow!=='south')errors.push('第 47 号只续到 28 日当晚，29 日已过期。')
    }
    return errors
  }
  const annotated=errors=>`<ol>${errors.map(t=>`<li>${t}</li>`).join('')}</ol>`
  function ferry(s,key,v){
    if(key==='verify'){s.submitted=true;return}
    if(key==='seal'){s.decided=true;return}
    if(['late','move','follow'].includes(key)){s[key]=v;s.decided=false;return}
    Object.assign(s,{[key]:v,submitted:false,late:'',move:'',follow:'',decided:false})
  }
  function drawFerry(s,ui){
    const {put,reveal}=ui,ready=s.submitted&&!ferryErrors(s).length
    const errors=lateErrors(s)
    reveal('late',ready)
    put('first-result',s.submitted?ready?
      '<b>这一批能交给校对。</b>第 46 号只管 25 至 27 日的客班。本月航班表补全「照旧」的地点。27 日留北，28 日客货都回南，换底稿也没动 G25。':
      '<b>再核一遍，草稿仍可改。</b>'+annotated(ferryErrors(s)):'')
    put('last-result',ready&&s.decided?(errors.length?annotated(errors):
      '<b>新令只多管一天。</b>保留第 46 号说明来路，第 47 号把客班截止日推到 28 日。重改已开的 28 日客班，新开的同日补单也按北栈桥。货班一直走南，29 日客班恢复南码头。能不能贴出去还要另核委托。'):'')
  }
  function marina(){
    return `<section id="r7-harbour">
      <h2>明早的船，告示要不要换？</h2>
      <p class="ft-intro">12 月 27 日清晨，渡口三张待校草稿全写着北栈桥。制单员可以改这三张，也能写一条注明期限的底稿规则，供今天补单或以后开新单使用。今天没有张贴委托。</p>
      <div data-r7-panel="ferry" class="r7-desk">
        <fieldset class="r7-sources"><legend>把能共同证明地点和期限的记录附给校对</legend>
          ${Object.entries(proofs).map(([k,v])=>reference(k,v)).join('')}
        </fieldset>
        <div class="r7-berths">
          ${field('morning','27 日 · 客班',berths,'north')}
          ${field('tomorrow','28 日 · 客班',berths,'north')}
          ${field('freight','28 日 · 货班',berths,'north')}
        </div>
        ${field('until','临时安排之外按本月表。新开单时怎样处理？',dates)}
        <div class="ft-actions">${main('verify','送校前三张一起核')}</div>
        ${say('first-result')}
        ${show('late',`
          ${landing('flip','刚刚又来了一叠材料')}
          <p>挑一条足以让你改变 28 日客班判断的记录，试着替换这一个条件。其他两条先放回去。</p>
          <fieldset class="r7-sources"><legend>哪一条能改判？</legend>${Object.entries(lateNotice).map(([k,v])=>reference(k,v,true)).join('')}</fieldset>
          ${field('move','你打算改哪一处？',decisions)}
          ${field('follow','再开一张 29 日客班告示',{'':'选泊位',...berths})}
          <div class="ft-actions">${main('seal','再查到期后的第一班')}</div>
          ${say('last-result')}
        `)}
        ${finish('ferry','重做渡口交接')}
      </div>
      <p class="ft-note">本题的航班、调度和告示均为虚构。修改第一轮记录后，需要重新判断后来的材料。退回一步可以找回改动前的答案。</p>
      <p>下次验收自己的产品，别只看当场那份改对没有。把同一个任务关掉再回来，接着开一个新任务，再请同事另开一份。对照这三次读到的话，哪一句还算数，哪一句本该在上周到期？</p>
    </section>`
  }

  function mount(host){
    const config={
      score:[initRehearsal,rehearse,drawRehearsal,'lead'],
      guests:[guestStart,guests,drawGuests,'list'],
      ferry:[ferryStart,ferry,drawFerry,'archive']
    }
    for(const panel of host.querySelectorAll('[data-r7-panel]')){
      const id=panel.dataset.r7Panel
      const [start,apply,draw,first]=config[id]
      const find=sel=>panel.querySelector(sel)
      const ctl=k=>find(`[name="r7-${k}"]`)
      const btn=k=>find(`[data-r7="${k}"]`)
      const controls=Array.from(panel.querySelectorAll('input,select'))
      const history=[]
      let s=start()
      const ui={
        ctrl:ctl,
        put(k,html){
          const node=find(`[data-r7-out="${k}"]`)
          if(node.innerHTML!==html)node.innerHTML=html
        },
        label(k,text){const b=btn(k);if(b.textContent!==text)b.textContent=text},
        lock(k,yes){btn(k).setAttribute('aria-disabled',String(yes))},
        reveal(k,yes){find(`[data-r7-show="${k}"]`).hidden=!yes}
      }
      const focus=(target,block='center')=>{
        target.focus({preventScroll:true})
        target.scrollIntoView({block,inline:'nearest'})
      }
      function paint(){
        for(const input of controls){
          const v=s[input.name.slice(3)]
          if(input.type==='checkbox')input.checked=v
          else if(input.type==='radio')input.checked=input.value===v
          else if(input.value!==v)input.value=v
        }
        ui.lock(id+'-undo',!history.length)
        draw(s,ui)
      }
      function dispatch(e){
        const pick=e.type==='change'
        const node=e.target.closest(pick?'select,input':'button[data-r7]')
        if(!node||!panel.contains(node)||node.closest('[hidden]')||node.disabled||node.getAttribute('aria-disabled')==='true')return
        const key=pick?node.name.slice(3):node.dataset.r7
        const value=node.type==='checkbox'?node.checked:node.value
        const reset=key===id+'-reset'
        const undo=key===id+'-undo'
        const initial=id==='score'&&!s.sheets
        if(pick){
          if(node.tagName==='SELECT'&&node.selectedIndex<0){node.value=s[key];return}
          if(node.type==='radio'&&!node.checked||value===s[key])return
        }
        if(reset){
          s=start();history.length=0
          for(const d of panel.querySelectorAll('details'))d.open=false
        }else if(undo){
          if(!history.length)return
          s=history.pop()
        }else if(key==='edit'||key==='retune'){
          focus(ctl('lead'))
          return
        }else{
          const next=JSON.parse(JSON.stringify(s))
          apply(next,key,value)
          if(JSON.stringify(s)===JSON.stringify(next))return
          history.push(s);s=next
        }
        paint()
        if(reset)focus(ctl(first))
        else if(undo){
          if(id==='score'&&!s.sheets)focus(ctl('lead'))
          else focus(node,'nearest')
        }else if(key==='apply'&&initial&&s.sheets)focus(find('[data-r7-land="now"]'))
        else if(key==='apply'&&(!s.lead||!s.group))focus(ctl(!s.lead?'lead':'group'))
        else if(key==='verify'&&s.submitted&&!ferryErrors(s).length)focus(find('[data-r7-land="flip"]'))
        else if(!pick)focus(node,'nearest')
      }
      panel.addEventListener('click',dispatch)
      panel.addEventListener('change',dispatch)
      paint()
    }
  }
  window.studyFeatures['1-7']={
    title:'谁还拿着上周的排练单？',menu,
    render(){return rehearsal()+ledger()+portionsPage()+evidencePage()+marina()},
    mount
  }
})()
