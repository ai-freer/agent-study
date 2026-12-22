;(()=>{
  'use strict'
  // All events, drafts and search results are fictional records in this tab.
  const menu=[
    ['experiment','给下一班留一张条'],
    ['dp-board','接过这张条'],
    ['dp-range','两次都是两条'],
    ['dp-versions','交班摘录改版'],
    ['dp-moon','同名的两件藏品']
  ]
  const btn=(key,label,cls='',attr='')=>`<button type="button" data-dp="${key}" class="${cls}" ${attr}>${label}</button>`
  const pick=(key,label,on,cls='')=>btn(key,label,cls,'aria-pressed="'+on+'"')
  const main=(key,label)=>btn(key,label,'ft-primary')
  const row=(...parts)=>'<div class="ft-actions dp-row">'+parts.join('')+'</div>'
  const group=(name,body)=>'<fieldset class="dp-group"><legend>'+name+'</legend>'+body+'</fieldset>'
  const fold=(key,title,copy)=>`<details class="dp-fold" data-dp-fold="${key}"><summary>${title}</summary>${copy}</details>`
  const focus=(key,title,desc='')=>`<div class="dp-head"><strong tabindex="-1" data-dp-head="${key}"${desc?' aria-describedby="dp-why-'+key+'"':''}>${title}</strong>${desc?'<div id="dp-why-'+key+'">'+desc+'</div>':''}</div>`
  const refs=(...parts)=>'<p class="ft-source">'+parts.map(([path,label])=>`<a href="#${path}">${label}</a>`).join('　')+'</p>'
  const here=(anchor,label,id='DS-10')=>['source/'+id+'/'+anchor,label]
  const list=items=>'<ul class="dp-list">'+items.map(x=>'<li>'+x+'</li>').join('')+'</ul>'
  const dl=rows=>'<dl class="dp-rows">'+rows.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'
  const note=text=>'<p class="dp-note">'+text+'</p>'
  const receipt=(title,rows)=>rows.length?fold('book',title+' · '+rows.length+' 条','<ol reversed class="dp-book">'+[...rows].reverse().map(x=>'<li>'+x+'</li>').join('')+'</ol>'):''
  const join=names=>names.join('、')||'无'
  const panelNames={home:'总览',source:'来源',thread:'触发',eval:'评估',work:'执行',settings:'设置'}
  const names={bell:'站台钟',horn:'渡船笛',rain:'屋檐雨',door:'铁门声',market:'早市'}
  const three=['bell','horn','rain']
  const labels=ids=>join(ids.map(k=>names[k]))
  const stateName={hold:'受阻，等人',miss:'输入未送达，等人',queue:'排队中',work:'正在处理',idle:'等新消息',end:'已由人停止'}
  const records={
    bell:['校对站台名','只改地名','库内点名校对','校对站台名称'],
    horn:['去掉开头的碰麦声','只剪掉碰麦声','库内点名剪辑','剪掉碰麦声'],
    rain:['记下两场雨的间隔','只记间隔','库内点名标注','标注间隔'],
    door:['整理老街铁门声','只归档原音','库内点名归档','整理原音'],
    market:['把清晨的叫卖声分段','只切分录音','群内点名剪辑','分段']
  }
  const filters=[
    {id:'clock',time:'昨 18:00',name:'挂钟照片',why:'只收声音素材，照片不在范围内'},
    {id:'flyer',time:'今 09:10',name:'展览海报',why:'只收声音素材，海报不在范围内'},
    {id:'logo',time:'今 18:00',name:'标志草稿',why:'只收声音素材，图稿不在范围内'}
  ]
  const dropped=[
    {id:'door',time:'昨 22:10',name:'铁门声的回信',why:'原讨论已消失'},
    {id:'tent',time:'今 14:00',name:'雨棚咨询的答复',why:'来源已停止监听这段讨论'}
  ]
  // Source counts are a census of immutable activity, independent of later decisions.
  const counted=(kind,old=false)=>kind==='dropped'?dropped:filters.slice(old?0:1,old?2:3)
  const windowLabel=old=>old?'昨 17:50 至今 17:50':'昨 18:00 至今 18:00'
  const blank=()=>({came:true,marked:[],empty:false,locked:false})
  const eventText=came=>({
    bell:came?'录音师补来站名，执行者已答「收到」。':'录音师还没补站名。没有新来信。',
    horn:'补给执行者的剪辑单投递失败。',
    rain:'没有新素材，也没有待答的问题。'
  })
  const previous={bell:'缺站名，报告受阻',horn:'剪掉碰麦声，正在做',rain:'等下一场雨的录音'}
  const marked=(draft,id)=>draft.marked.includes(id)
  const prediction=d=>d.empty?'一张也不放':d.marked.length?labels(d.marked):'还没选'
  function slip(d){
    if(d.locked)return `<div class="dp-paper"><b>第 ${d.round} 班 · 你留下的便笺</b>
      <p>${eventText(d.came).bell}渡船笛的剪辑单投递失败，屋檐雨等新素材。</p>
      <p>你圈了　<strong>${prediction(d)}</strong></p>
      ${row(btn('back-desk','回到这班的现场'),btn('again','另开一班重填','ft-text'))}</div>`
    const events=eventText(d.came)
    return `<div class="dp-paper">
      <p class="dp-stamp"><b>声景地图　交班便笺</b><span>17:50 待人 · 站台钟</span></p>
      ${group('18:00 哪些工单还要人处理？可多选。',`
        <div class="dp-listen">${three.map(k=>pick('mark-'+k,`
          <span class="dp-track"><b>${names[k]}</b><span>${marked(d,k)?'已圈':'圈选'}</span></span>
          <span class="dp-prior"><small>17:50</small>${previous[k]}</span>
          <span class="dp-update"><small>18:00</small>${events[k]}</span>`,marked(d,k),'dp-strip')).join('')}</div>
        ${row(pick('none','一张也不放',d.empty),btn('vary',d.came?'改演站名没送来的情况':'改演站名已补到的情况','ft-text'))}`)}
      <p class="dp-count">便笺上　<b>${prediction(d)}</b></p>
      ${row(main('take','带着便笺接班'),btn('clear','重填便笺','ft-reset'))}
      ${d.warn?focus('warn',d.warn):''}
    </div>`
  }

  const start=d=>({round:d.round,initialCame:d.came,came:d.came,ids:[...d.marked],tab:'home',target:'',retried:[],auto:false,used:false,
    recovered:false,evals:{},view:'current',draft:'',confirm:false,failed:false,saved:'',revision:7,old:true,extracts:[]})
  const tick=s=>['bell','horn','rain','door',...(s.evals.market==='done'?['market']:[])]
  function stage(s,k){
    if(k==='door')return 'end'
    if(s.retried.includes(k)||k==='market')return 'queue'
    if(k==='bell')return s.came?'work':'hold'
    if(k==='horn')return s.auto?'work':'miss'
    return 'idle'
  }
  const canRetry=(s,k)=>['miss','hold'].includes(stage(s,k))
  // In this set no Ticket needs an answer or review. Those would be person stages too.
  const selectTickets=(s,mode)=>tick(s).filter(k=>({
    all:true,person:canRetry(s,k),active:stage(s,k)==='work',open:k!=='door',end:k==='door'
  })[mode])
  const waiting=s=>selectTickets(s,'person')
  const recheck=s=>s.recovered&&!s.evals.market
  const status=s=>'等人的工单 · '+labels(waiting(s))+'。'+(!s.recovered?'采音群仍有缺页。':recheck(s)?'早市还有一条未完成的评估。':s.evals.market==='queued'?'早市正在等评估。':'早市已接单排队。')
  const branch=s=>s.initialCame?'接班时站名已补':'接班时站名未补'
  function reason(s,k){
    if(k==='door')return '采集者撤下这段录音，人已停止工单。'
    if(k==='rain')return '已标完第一段，等订阅的讨论再来一段素材。'
    if(k==='market')return '采音群的留言重评后获接单，等第一次分派开始。'
    if(s.retried.includes(k))return '上一次分派已经结束。新分派在排队，尚未交回成品。'
    if(k==='horn')return s.auto?'原分派等到了自动重投的剪辑单，继续剪辑。':'给执行者的输入没送到。执行者还没有拿到那张剪辑单。'
    return s.came?'缺站名的受阻报告还在。后来录音师补了站名，执行者已确认。':'原报告受阻，之后没有人的消息到达，仍缺站名。'
  }
  function compare(s){
    const misses=waiting(s).filter(x=>!s.ids.includes(x))
    const extra=s.ids.filter(x=>!waiting(s).includes(x))
    const claim=s.ids.length===waiting(s).length
    const first=misses.length||extra.length?(claim?'数目对上了，工单却换了。':'便笺与现在的工单有出入。'):'便笺和待人清单逐张相符。'
    const hint=extra.length?'你圈了'+names[extra[0]]+'。'+reason(s,extra[0]):
      misses.length?'便笺没有列到所有等人的工单。':'接班时的名单相符，试办前还要核对每张单的最新情况。'
    return [first,hint+'按便笺试办，再看还留下谁。']
  }
  const retry=(k)=>main('retry-'+k,'重试'+names[k])
  const panelJump=(k,title)=>btn('go-'+k,title,'dp-link')
  const tab=(k,title,on)=>pick('nav-'+k,title,on,'dp-nav')
  function home(s){
    const needs=waiting(s)
    const work=selectTickets(s,'active')
    return `<p class="dp-kicker">此刻谁在等你</p>
      ${panelJump('work-person','待人工单 · '+needs.length+' 张')}
      ${needs.length?list(needs.map(k=>`<b>${names[k]}</b>　${reason(s,k)}${row(retry(k),panelJump('work-'+k,'看这张工单'))}`)):note('本册暂时没有等人的工单。')}
      ${recheck(s)?`<p><b>早市 · 评估没完成</b>　还没有工单。</p>${row(main('eval-market','重新评估早市'),panelJump('eval-market','查评估记录'))}`:''}
      ${s.evals.market==='queued'?row(panelJump('eval-market','早市 · 查排队后的结果')):''}
      ${!s.recovered?`<p class="dp-issue">采音群只读到 17:53。接班前最后七分钟有没有新任务，尚不清楚。</p>${row(panelJump('source-gap','去来源查缺页'))}`:''}
      <p class="dp-kicker">运行与活动</p>
      ${row(panelJump('work-active','占用工作席 · '+work.length+' 张工单'),panelJump('work-all','查看全部工单'))}
      ${note('项目库 · 过去 24 小时，截止今天 18:00。以下两项只数这个来源。')}
      ${row(panelJump('source-current','已过滤 · '+counted('filter').length+' 条'),panelJump('source-dropped','回信已丢弃 · '+counted('dropped').length+' 条'))}
      <p class="dp-kicker">追查一件工作的来路</p>${row(panelJump('thread-bell',s.came?'谁管站名补录':'查站台钟还缺什么'),panelJump('settings','查看接单规则与摘录用语'))}`
  }
  const marketMessage='17:58　采音员问「能把早市的叫卖声分段吗？」'
  const marketSource='采音群 · 录音组成员 · 已点名助手'
  const activityTitle={current:'过滤记录',old:'旧班留底',dropped:'丢弃回信',gap:'采音群'}
  function source(s){
    const view=s.target||'current',old=view==='old',lost=view==='dropped'
    const items=counted(lost?'dropped':'filter',old)
    let content
    if(view==='gap'){
      content=s.recovered?`<p>已补到 18:00。${marketMessage}</p>${note(marketSource)}
        ${row(panelJump('thread-market','查早市来信'),panelJump('eval-market','查评估记录'))}`:
        `<p>采音群的记录停在 17:53。最后一段一直读不到，无法核清交班前七分钟。</p>
        ${row(main('recover','补读这七分钟'))}`
      content+=note('项目库 17:42 也断过一次，重读已收齐。那次插曲只记在这里。')
    }else{
      content=`<p><b>项目库 · ${activityTitle[view]} · ${items.length} 条</b></p>
        ${note(windowLabel(old)+'，不含起点，含终点。'+(old?'这是上一班保存的旧清单。':'与当前总览同窗。'))}
        <ul class="dp-list" data-dp-activity="${view}">${items.map(x=>`<li><b>${x.time}　${x.name}</b><br>${x.why}。
          ${row(panelJump((x.id==='door'?'work-':'thread-')+x.id,x.id==='door'?'查关联工单':lost?'无工单，查原讨论':'查这条触发记录'))}</li>`).join('')}</ul>
        ${lost?note('这里丢弃的是发往讨论的回信。工单内部的输入投递另查执行页。'):note('原来被过滤过的来信，后来即使得到评估，接班时的名单仍保留。')}`
    }
    return `${row(...Object.entries(activityTitle).map(([k,v])=>pick('src-'+k,v,k===view)))}
      ${content}`
  }

  function work(s){
    const k=s.target||'all'
    const groups={person:'等人',active:'占用工作席',open:'未结束',end:'已结束',all:'全部'}
    if(groups[k]){
      const keys=selectTickets(s,k)
      return `${row(...Object.entries(groups).map(([id,x])=>pick('view-'+id,x,k===id)))}
        <b>${groups[k]} · ${keys.length} 张</b>
        <ul class="dp-list" data-dp-tickets="${k}">${keys.map(id=>`<li>${panelJump('work-'+id,names[id]+' · '+stateName[stage(s,id)])}
          ${note(reason(s,id))}${canRetry(s,id)?row(retry(id)):''}</li>`).join('')}</ul>
        ${note('这是本次练习的查看范围。每张正在处理的工单占一席，排队和等待的都没占。')}`
    }
    const [origin,scope,,target]=records[k]
    const b=k==='bell',h=k==='horn'
    const moved=s.retried.includes(k)
    return `<p class="dp-kicker">${names[k]} · ${stateName[stage(s,k)]}</p>
      <p>${reason(s,k)}</p>
      ${canRetry(s,k)?row(retry(k),h?btn('auto','先等到自动重投成功'):btn('letter','让录音师补来站名')):''}
      ${dl([['起因',origin],['决策','接单 · '+records[k][2]],['范围',scope+'，策略第 7 版'],
        ['输入',h?(moved?'剪辑单等新分派接手':s.auto?'剪辑单已送到':'剪辑单投递失败'):b&&s.came?'已收到站名'+(s.evals.bell==='done'?'，后来又收到同一句':''):'没有待送的输入'],
        ['订阅',k==='door'?'已结束':'跟进本条讨论']])}
      ${row(panelJump('thread-'+k,'从来信查起'),panelJump('eval-'+k,'查接单理由'),panelJump('settings','核对策略'))}
      ${fold('assign-'+k,'分派记录',`<p>第一轮 · ${target}。${moved?'因重试结束。第二轮沿用原工单与会话，正在排队。':k==='door'?'已停止。':'没有替换分派。'}</p>`)}
      ${row(panelJump('work-all','看其他工单'))}`
  }
  const topic=k=>names[k]||filters.find(x=>x.id===k)?.name||'雨棚咨询'
  const topicKeys=s=>[...three,'door','tent',...filters.map(x=>x.id),...(s.recovered?['market']:[])]
  const topicList=(s,mode)=>row(...topicKeys(s).map(k=>panelJump(mode+'-'+k,topic(k))))
  const recorded=(s,k)=>s.evals[k]==='done'
  const isFilter=k=>filters.some(f=>f.id===k)
  const revisit=(s,k)=>((k==='bell'&&s.came)||k==='market'||isFilter(k))&&!s.evals[k]
  const rereadLabel=k=>k==='bell'?'把站名跟进送回评估':'重新评估'+topic(k)
  function evalLine(s,k){
    if(s.evals[k]==='queued')return '已排入新的评估队列，结果未到。'
    if(recorded(s,k))return k==='market'?'接单 · 群内成员点名，请求给录音分段。已建早市工单。':
      k==='bell'?'重新关联 · 这句明确指向站台钟的在办工单。执行者再次收到同一句。':
        '忽略 · 不属于声音素材，未创建工单。'
    if(k==='market')return '评估失败，记为未完成。这是本讨论最新决定，距今未满一天，未消除，也没再排队或评估。'
    if(k==='bell'&&s.came)return '已交给工单。执行者负责这句跟进并已确认，这句没有单独的评估。'
    if(isFilter(k))return '来源已过滤，未进入评估。'
    return ''
  }
  function thread(s){
    const k=s.target
    if(!k)return '<p>查一段讨论，新的来信列在前面。</p>'+topicList(s,'thread')
    if(k==='tent')return '<p><b>雨棚咨询</b>　来信只问录音格式，没有生成工单。原答复被丢弃。</p>'+row(panelJump('source-dropped','查丢弃原因'),panelJump('thread','其他讨论'))
    const extra=k==='bell'&&s.came
    const fresh=isFilter(k)||k==='market'
    const f=filters.find(x=>x.id===k)
    const text=f?f.time+'　'+f.name+'。'+f.why+'。':k==='market'?marketMessage:records[k][0]+'。原来已接单。'
    return `<p class="dp-kicker">${topic(k)} · ${tick(s).includes(k)&&k!=='door'?'工单订阅这段讨论':'没有在办订阅'}</p>
      ${extra?'<p><b>追加留言</b>　「站名是荷花桥。」'+evalLine(s,k)+'</p>':''}
      <p><b>${extra?'更早的请求':'来信'}</b>　${text}${fresh?evalLine(s,k):''}</p>
      ${k==='market'?note(marketSource):''}
      ${revisit(s,k)?row(main('eval-'+k,rereadLabel(k))):''}
      ${row(panelJump('eval-'+k,'看评估记录'),tick(s).includes(k)?panelJump('work-'+k,'查关联工单'):'',panelJump('thread','其他讨论'))}`
  }
  function evaluation(s){
    const k=s.target
    if(!k)return '<p>从讨论查决定和理由。过滤或直接交给执行者的来信也可以查去向。</p>'+topicList(s,'eval')
    if(k==='tent')return '<p>雨棚咨询的答复没有送到。本演练只收录了讨论和回信，没有提供更早的裁决。</p>'+row(panelJump('thread-tent','查原讨论'))
    const extra=evalLine(s,k)
    return `<p class="dp-kicker">${topic(k)} · 决定与理由</p>
      ${extra?'<p><b>'+(k==='bell'?'追加留言':'本次来信')+'</b>　'+extra+'</p>':''}
      ${s.evals[k]?note('送回评估之前 · '+(k==='market'?'最新决定为未完成。':k==='bell'?'执行者接管，已确认。':'由来源过滤。')):''}
      ${revisit(s,k)?row(main('eval-'+k,rereadLabel(k))):''}
      ${s.evals[k]==='queued'?row(main('result-'+k,'读取这次评估的结果')):''}
      ${records[k]&&k!=='market'?'<p><b>原始委托</b>　接单。'+records[k][2]+'，符合第 7 版策略。范围为'+records[k][1]+'。</p>':''}
      ${row(panelJump('thread-'+k,'查原讨论'),tick(s).includes(k)?panelJump('work-'+k,'看这张工单'):'',panelJump('settings','查策略与接收范围'),panelJump('eval','其他评估'))}`
  }

  const oldDefault='录音名、处理阶段'
  const team='录音名、处理阶段、剪辑要求'
  const newDefault='录音名、处理阶段、输入去向'
  const options={team:'保留我的文字',fresh:'采用新默认'}
  const phrase=key=>key==='fresh'?newDefault:team
  const excerpt=s=>'渡船笛 · '+stateName[stage(s,'horn')]+' · '+(s.saved==='fresh'?
    s.auto?'剪辑单已送到':s.retried.includes('horn')?'剪辑单等新分派接手':'剪辑单投递失败':'只剪掉碰麦声')
  function settings(s){
    const pending=!!s.draft&&!s.saved
    return `<p class="dp-kicker">提示词 · 给接班人摘录一行</p>
      <p>当前用语　<b>${phrase(s.saved)}</b></p>
      ${row(btn('print','按当前用语摘录渡船笛'))}
      ${s.extracts.length?dl(s.extracts.map((x,i)=>['摘录 '+(i+1)+' · 第 '+x.rev+' 版',x.text])):''}
      ${!s.saved?`<p><b>默认内容已更新</b>　团队曾改过这一段。</p>
        ${row(pick('old-yes','对照有底本的档案',s.old),pick('old-no','对照缺底本的档案',!s.old))}
        ${dl(s.old?[['旧默认',oldDefault],['新默认',newDefault],['团队文字',team]]:[['团队文字',team],['新默认',newDefault]])}
        ${note((s.old?'可核对默认用语改了什么。':'没有旧底本，不能断定哪些字是这次升级才改的。')+'另有一项「片尾署名」已移除，旧覆盖「录音组」会在下次保存时丢弃。')}
        ${row(...Object.entries(options).map(([k,v])=>pick('draft-'+k,v,s.draft===k)))}
        ${pending?`<div class="dp-save">${s.failed?'<b>上次保存失败。草稿还在。</b>':''}
          <p>草稿　${phrase(s.draft)}</p>
          ${s.confirm?'<p>保存后将清除已移除的片尾署名覆盖，继续吗？</p>'+row(main('commit','确认保存并清除'),btn('cancel','取消保存')):
            row(main('save',s.failed?'重试保存':'保存这一组'),btn('fail','模拟保存失败'),btn('discard','撤下草稿','ft-text'))}
        </div>`:''}`:
        note('第 '+s.revision+' 版已保存。'+options[s.saved]+'。已清除「片尾署名」的旧覆盖。')}
      ${fold('versions','提示词保存历史',dl([['第 7 版',team+'。旧片尾覆盖为「录音组」。'],...(s.saved?[['第 '+s.revision+' 版',phrase(s.saved)+'。片尾覆盖已清除。']]:[])]))}
      ${fold('rules','来源、评估、执行与部署 · 本班摘录',dl([
        ['来源','项目库接收声音素材。采音群收录音组来信。'],
        ['评估','第 7 版策略。先查接收范围、来信人是否属于录音组、是否点名助手。例中组员明确点名的声音任务可以接单。'],
        ['执行','四个工作席。这里只按本班已占用的席位列工单。'],
        ['部署','本地样本没有启动缺项。实际原型会把设置分组，各自保存历史。']
      ]))}`
  }
  const views={home,source,thread,eval:evaluation,work,settings}
  function station(s,entries,undo){
    if(!s)return `<p class="ft-note">现场按你交来的便笺开班。先圈出要交接的工单，空白也要明确留下。</p> ${row(btn('back-card','去填便笺'))}${receipt('历次交接与处理',entries)}`
    const title=panelNames[s.tab]+(s.target&&topicKeys(s).includes(s.target)?' · '+topic(s.target):'')
    const header=`<p class="dp-stamp"><b>第 ${s.round} 班 · ${branch(s)}</b><span>便笺　${labels(s.ids)}</span></p>
      ${s.reply?focus('reply',s.reply[0],s.reply[1]):''}
      ${s.tab==='home'&&!s.used?row(main('apply',s.ids.length?'按便笺逐张重试':'按空便笺交接')):''}`
    return `<div class="dp-panel">${header}
      <div class="dp-tabs" role="group" aria-label="监督面板的六个页面">${Object.entries(panelNames).map(([key,value])=>tab(key,value,key===s.tab)).join('')}</div>
      <div class="dp-page">
        <p class="dp-page-name" tabindex="-1" data-dp-head="page">${title}</p>
        ${views[s.tab](s)}
      </div>
      <div class="dp-bottom">${row(s.tab!=='home'?btn('go-home','回总览'):'',btn('undo','退回上一步','ft-text',undo?'':'disabled'),btn('again-board','换一班重填','ft-text'),btn('reset','重置交班','ft-reset'))}</div>
      ${receipt('历次交接与处理',entries)}
    </div>`
  }

  function tryOrder(s,k){
    const a=stage(s,k)
    if(!canRetry(s,k))return names[k]+'未重试。'+reason(s,k)
    s.retried.push(k)
    return names[k]+(a==='hold'?'的报告仍受阻，站名没有因此补上。':'的输入没送到。')+'原分派结束，另起一轮排队。'
  }
  function change(s,key,nextRevision){
    const [op,k,target]=key.split('-')
    const goto=(name,id='')=>{s.tab=name;s.target=id;s.reply=null}
    const report=(title,text)=>{s.reply=[title,text];return 'reply'}
    if(['nav','go','src','view'].includes(op)){
      if(op==='nav'||op==='go')goto(k,target)
      else goto(op==='view'?'work':'source',k)
      return 'page'
    }
    if(op==='apply'){
      s.used=true
      const outcomes=s.ids.map(id=>tryOrder(s,id))
      return report(s.ids.length?'按便笺逐项核过了。':'没有尝试重试。',outcomes.join('')+status(s))
    }
    if(op==='retry'){
      const text=tryOrder(s,k)
      return report(names[k]+' · '+stateName[stage(s,k)],text+status(s))
    }
    if(op==='auto'){
      s.auto=true
      return report('自动重投已送到。','仍是原来的分派，已有的便笺不会跟着改。'+status(s))
    }
    if(op==='letter'){
      s.came=true
      return report('补录已由原执行者确认。','旧受阻报告仍可查，原分派继续做。'+status(s))
    }
    if(op==='recover'){
      s.recovered=true
      return report('采音群补齐了，另有一件事要人看。','新收录一条早市留言。评估时发生错误，至今没有有效判断。项目库的过滤和丢弃清单都没变。')
    }
    if(op==='eval'){
      s.evals[k]='queued';goto('eval',k)
      return report(topic(k)+' · 已送回评估。','只把原来那条消息排进队列，还没有新决定。'+(k==='bell'?'此前的确认仍保留，没重启原来的执行。':'没有因此多出一张工单。'))
    }
    if(op==='result'){
      s.evals[k]='done'
      return report(topic(k)+' · 新决定已到。',evalLine(s,k)+(k==='bell'?'一条跟进可以到两次，工单还是一张。':''))
    }
    if(op==='old'){
      s.old=k==='yes';s.confirm=false
      return 'button'
    }
    if(op==='draft'||op==='discard'){
      s.draft=op==='discard'||s.draft===k?'':k;s.confirm=false;s.failed=false
      return 'button'
    }
    if(op==='save'){
      s.confirm=true;s.failed=false
      return 'confirm'
    }
    if(op==='cancel'){
      s.confirm=false
      return 'save'
    }
    if(op==='fail'){
      s.failed=true;s.confirm=false
      return report('本次没有存下草稿。','第 7 版仍在用，片尾署名的旧覆盖还在。')
    }
    if(op==='commit'){
      s.revision=nextRevision;s.saved=s.draft;s.failed=false;s.confirm=false;s.draft=''
      return report('提示词第 '+s.revision+' 版已保存。',options[s.saved]+'，片尾署名的旧覆盖已清除。再摘录一次，比较两行。工单事实和第 7 版接单策略都没变。')
    }
    if(op==='print'){
      const rev=s.revision
      s.extracts.push({rev,text:excerpt(s)})
      return report('按第 '+rev+' 版提示词摘录。',excerpt(s)+'。')
    }
  }

  // A separate object drawer. Search is a projection of a fixed message and its
  // subsequent dispositions. Changing the reader does not rerun the original work.
  const findNames={link:'交班条上的飞书链接',title:'题名《归舟》',id:'飞书消息号'}
  const actions={keep:'留给原执行者',retry:'重试原工单',eval:'送回评估'}
  const fresh=()=>({readers:[false,false],reader:0,lookup:'',event:'start',alarm:'',sawTitles:false,selected:null,vote:'',reply:null,passed:false,
    sequence:0,history:[],visited:[]})
  const versionName={start:'接手时',away:'投递告警',handoff:'新登记'}
  const markOf=s=>s.event==='handoff'?'续页':'原页'
  function drawers(s){
    const transfer=s.event==='handoff',other=s.event==='away'
    return {
      east:['木刻《归舟》','木刻组 · 说明校订。'+(other?'输入投递失败，等人处理。':'等下一次来信。')+'这行是工单摘要，未附原始追问。'],
      west:['石版《归舟》','石版组 · 说明校订。工单仍开着。这里只记校订任务，未附这次留言的处理经过。'],
      miss:['链接检索','当前进程没有搜到这个链接。'],
      letter:['原始留言 · 石版组','消息七四　「请加上版次。」'+(transfer?
        '原执行者查明自己只负责译名，把版次交回。没有其他工单接管，随后评估没有完成。它仍是讨论中最新决定，距今不到一天，未排队、未消除。':
        '已交给石版组的工单，执行者确认收到，正查版次。此句没有评估记录。')]
    }
  }
  function results(s){
    if(!s.lookup)return []
    if(s.lookup==='title')return ['east','west']
    return s.lookup==='link'&&!s.readers[s.reader]?['miss']:['letter']
  }
  const reader=s=>'进程'+['甲','乙'][s.reader]
  const targetFact=s=>s.event==='handoff'?'eval':'keep'
  const hasProof=s=>s.selected?.key==='letter'&&s.selected.stamp===markOf(s)
  function decide(s){
    const chosen=s.selected
    const ready=!!s.vote&&!!chosen&&!!(s.event!=='away'||s.alarm)
    const actionGood=s.vote===targetFact(s),proofGood=hasProof(s)
    let lead='',text=''
    if(s.event==='away'&&!s.alarm){
      lead='还没查清投递告警来自哪一件。'
      text='按题名查到两张工单后，标明哪一件发生了投递失败。原留言仍需单独核对。'
    }else if(!ready){
      lead=!chosen&&!s.vote?'还缺原始依据和处理意见。':!chosen?'还没夹一行记录。':'还没决定怎样处理。'
      text='先保留手上的选择。检索后，点需要引用的那一行。'
    }else if(s.event==='away'&&s.alarm!=='east'){
      lead=proofGood?'七四号留言的依据可以留，告警还要核对。':'请分别核对告警和留言。'
      text='你标了石版组。它的工单摘要没有输入投递失败的记录。留意两件藏品的制作方法。'
    }else if(proofGood&&actionGood){
      lead=s.event==='handoff'?'可以送回评估。':'这句先由原执行者处理。'
      text=s.event==='handoff'?'执行者已交回，随后评估没有完成。重评只把这句重新排队，不能声称已接单。':
        '石版组已接手这句，且回了确认。'+(s.event==='away'?'木刻组的投递失败另需处理，不改变石版组接手的那句。':'没给这一句另作评估，不能据此判断漏收。')
    }else{
      lead=!proofGood&&chosen.key!=='letter'?'这行无法核实七四号留言。':
        !proofGood?'夹的是之前的去向。': '原始记录找对了，处理意见再想一步。'
      if(!proofGood)text={
        east:'你夹的是木刻组的工单概况。它没有七四号留言，不能确定这条追问的去向。',
        west:'这行只有石版组的工单。开放的工单也可能把其中一句交还。',
        miss:'所夹记录只反映'+chosen.by+'在当时能见到的链接。一次空结果不能说明原留言丢了。',
        letter:'交班处又收到续页，原页只说当时由谁负责。'
      }[chosen.key]
      if(!proofGood){
        if(chosen.key==='letter')text+='请再查一次原留言。处理意见保留在纸上，还没被采用。'
        else text+='这次先核依据，尚未采纳处理意见。'
      }else if(s.vote==='retry')text='重试会替换原工单的分派。这条记录里没有投递失败，也没有等人的受阻或失败报告。'
      else if(s.vote==='eval')text='人可以另送评估。可执行者已经接手，再挂回原单可能让同一句到两次。'
      else text='这项补充已被原执行者交回。只把它留在那张仍在办的译名工单上，没人接着处理。'
    }
    return {lead,text,ok:ready&&proofGood&&actionGood&&(s.event!=='away'||s.alarm==='east'),ready}
  }
  function cabinet(s){
    const lines=drawers(s)
    const seen=results(s)
    const done=s.visited.includes('handoff')&&s.visited.includes('away')
    const choice=s.selected
    const current=s.event==='handoff'?'七四号留言下多了一页处理经过。':s.event==='away'?'收到一条「《归舟》输入投递失败」的告警。请按题名查清是哪张工单，再定这一句怎么处理。':'两件作品同名，七四号留言正文里没有这条链接。'
    return `<div class="dp-paper">
      <p class="dp-stamp" tabindex="-1" data-dp-head="drawer"><b>${versionName[s.event]}</b><span>${reader(s)}</span></p>
      <p>${current}</p>
      ${s.event!=='start'?note('从接手时的交班条另试这次变化。需要换掉哪一项，由你决定。'):''}
      ${group('用什么查？',row(...Object.entries(findNames).map(([k,v])=>pick('find-'+k,v,s.lookup===k))))}
      ${row(btn('read','让本进程补读链接','ft-text'),btn('switch','改由进程'+['乙','甲'][s.reader]+'查','ft-text'))}
      ${note(reader(s)+(s.readers[s.reader]?'读过这条链接。':'还没读过这条链接。')+'两个进程查同一册留言。')}
      ${s.lookup?`<div class="dp-found">
        ${focus('hits',findNames[s.lookup]+' · '+(seen[0]==='miss'?'未命中':s.lookup==='title'?'两张同名工单':'命中七四号留言'))}
        ${seen.map(k=>pick('clip-'+k,`<b>${lines[k][0]}</b><span>${lines[k][1]}</span><small>夹这一行</small>`,
          choice?.key===k&&choice.when===versionName[s.event]&&choice.text===lines[k][1]&&choice.from===s.lookup&&choice.reader===s.reader,'dp-slip')).join('')}
      </div>`:''}
      ${s.event==='away'&&s.sawTitles?group('告警来自哪张工单？',row(pick('alarm-east','木刻组',s.alarm==='east'),pick('alarm-west','石版组',s.alarm==='west'))):''}
      <div class="dp-tag">${choice?'<b>已夹 · '+choice.title+' · '+choice.when+' · '+choice.by+'</b><p>'+choice.text+'</p>':'还没有夹入查到的记录。'}</div>
      ${group('只处理七四号这句',row(...Object.entries(actions).map(([k,v])=>pick('vote-'+k,v,s.vote===k))))}
      ${row(main('judge','交给接班人核对'))}
      ${s.reply?focus('verdict',s.reply.lead,s.reply.text):''}
      ${s.passed?'<p class="dp-kicker">'+(done?'两次变化都复核过了':'还要试试变化之后的交接')+'</p>'+
        row(...['away','handoff'].filter(k=>!s.visited.includes(k)).map(k=>btn('next-'+k,k==='away'?'核对投递告警':'核对新登记')))+
        (done?note('同一个链接有时搜不到，同名的另一件也可能真的需要人。能翻转这句处理意见的，是它自己的去向变了。'):''):''}
      ${row(btn('drawer-undo','撤回一步','ft-text',s.sequence?'':'disabled'),btn('drawer-reset','重查藏品','ft-reset'))}
      ${receipt('历次核对',s.history)}
    </div>`
  }

  function searchAction(s,key){
    const [op,k]=key.split('-')
    s.reply=null
    if(op==='judge'){
      s.reply=decide(s)
      s.passed=s.reply.ok
      if(s.passed){
        if(!s.visited.includes(s.event))s.visited.push(s.event)
        if(s.event==='start')s.initial={selected:s.selected,vote:s.vote}
      }
      if(s.reply.ready){
        s.history.push('<b>'+versionName[s.event]+' · '+actions[s.vote]+'</b>'+(s.alarm?'　标记告警归'+(s.alarm==='east'?'木刻':'石版')+'组。':'')+'<br>所夹 · '+s.selected.title+'（'+s.selected.when+'、'+s.selected.by+'）　'+s.selected.text+'<br>'+s.reply.lead+s.reply.text)
      }
      return 'verdict'
    }
    if(op==='next'){
      s.event=k;s.alarm='';s.sawTitles=false;s.vote=s.initial.vote;s.selected=s.initial.selected;s.lookup='';s.passed=false
      return 'drawer'
    }
    if(op==='alarm'){
      s.alarm=s.alarm===k?'':k;s.passed=false
      return 'button'
    }
    if(op==='vote'){
      s.vote=s.vote===k?'':k;s.passed=false
      return 'button'
    }
    if(op==='clip'){
      const [title,text]=drawers(s)[k]
      s.selected={key:k,title,text,reader:s.reader,by:reader(s),from:s.lookup,when:versionName[s.event],stamp:markOf(s)}
      s.passed=false
      return 'button'
    }
    if(op==='switch')s.reader=1-s.reader
    if(op==='read'){s.readers[s.reader]=true;s.lookup='link'}
    if(op==='find'){s.lookup=k;if(k==='title')s.sawTitles=true}
    return s.lookup?'hits':'button'
  }
  const census=()=>`<figure class="dp-chart">
    <div class="dp-census"><div class="dp-cap"><b>过滤记录</b><b>前班<br>17:50</b><b>本班<br>18:00</b></div>
    ${filters.map(f=>`<div><span>${f.name}<small>${f.time}</small></span>
      ${[true,false].map(old=>counted('filter',old).includes(f)?'<b class="dp-in">计入</b>':'<span class="dp-out">窗外</span>').join('')}</div>`).join('')}
    <div class="dp-cap"><b>过去 24 小时</b><b>2 条</b><b>2 条</b></div></div>
    <figcaption>交班材料里的项目库。实框计入，虚框在窗口外。每列从前一天同一时刻之后算起，含本列的截止时刻。两列共用一条海报记录。</figcaption></figure>`
  function render(){
    return `<section id="experiment">
      <h2>换班了，等人的还是原来那张工单吗？</h2>
      <p class="ft-intro">城市声音地图每晚六点交班。十分钟前，只有「站台钟」在等人。下一班会照你圈的名字，逐张核对能否重试。把谁留在便笺上？</p>
      <div data-dp-slot="card">${slip(blank())}</div>
      <p class="ft-note">三个录音名各指一张工单。只看新情况发生的这一刻，后续的自动重投还没到。所有班次、来信、数字和回件都是虚构的，只在本页推演。</p>
    </section>
    <section id="dp-board">
      <h2>换你拿着便笺，能接着做吗？</h2>
      <p>先在总览试办，再从数字查到具体工单。留意采音群。等人的工单办完，接班人就能放心离开吗？</p>
      <div data-dp-slot="board">${station(null,[],false)}</div>
      <p class="ft-note">操作只推进选中的事件，时间不会自己走。退一步回到上次改动前，已用过的提示词版本号保留。换班另起一份，历次处理仍可查。重置交班会清空这些记录。</p>
      <h3>最容易混淆的两个入口</h3>
      <p><b>重试（Retry）处理工单。</b>它能结束卡住的那轮分派，在原会话另起一轮。适用情形是给执行者的输入投递失败，或工单因受阻、失败报告仍在等人。另起一轮并不能补出缺的站名。</p>
      <p><b>重新评估（Evaluate again）处理一条来信。</b>被来源过滤、评估未完成，或虽已送达却既无停止以外的决定、也无执行者确认，都可再交给评估。单是排上队，还不知道会不会接单。</p>
      <p>还有一条近路。人在原讨论追加的留言若仍由执行者负责，面板写「已交给工单」（Delivered to Ticket），这句可以没有单独的评估。人仍可从面板把它送回评估。若主会话又把它挂回同一张在办工单，执行者会再收一次。用站台钟的补录试一遍。</p>
      ${refs(here('s2-2','005 第 28–32 行 · 三种记录'),here('s2-2','002 · 谁接手了跟进','DS-07'),here('s2-7','003 · 重试换了什么','DS-08'))}
    </section>
    <section id="dp-range">
      <h2>两次都是两条，清单就没变吗？</h2>
      <p>打开来源里的旧班留底，再看现在的过滤记录。昨天傍晚的挂钟照片和今天傍晚的标志草稿，都恰好落在本班窗口的边上。</p>
      ${census()}
      ${row(btn('jump-current','回现场核这两条','ft-text'))}
      <p>005 要求总览和来源共用过去 24 小时，数字要等于点开后那份清单的长度。这里还把清单、来源和截止时刻一起留底。若只在点开时重新算一次「现在」，接班人可能拿两份各有两条的清单去找同一张照片。</p>
      <h3>六页围绕三个问题</h3>
      <p>这份 DeepSeek 原型说明来自版本 <code>8c32a9dc</code>。打开 Superagent，先问谁需要我，再看系统是否健康、做的事对不对，最后追一件工作的历史。仓库或账号没配好时，总览先列缺项，带人去相应设置。</p>
      <p>第 17–24 行的表把总览、来源、触发、评估、执行、设置分开。看一条被丢弃的回信，先在来源查原因。有工单就追工单，否则追讨论。看工单时先给当前动作，分派和内部编号可以折起来。把同一决定的理由到处抄一遍，后来人要改几遍才能对上？</p>
      ${fold('stages','为什么不能把五个筛选数字直接相加？',
        '<p>005 列出 Open、Pending、Working、Waiting for a Trigger、Ended。它没有给这五个筛选逐一写公式。007 把未结束的工单称作 open。003 又把每张未结束工单按第一个符合的条件分到一个阶段。</p>'+
        '<p>先看输入投递失败，再看等答复、等审阅、受阻或失败后仍等人，之后才看排队、等新消息和正在做。一个仍在做的项目也在未结束之内。本页演练只取其中几种情况。原型还有暂停处理、查看订阅等功能。</p>')}
      <h3>什么时候安静会误导下一班？</h3>
      <p>项目库短暂断开又补齐，来源页有记录，首页无需再占一行。采音群有七分钟读不到，下一班却得知道还能查什么。原型没有把偶发网络错误定成统一的报警次数。另看 002，最近一小时内尚未解决的未完成评估会影响健康记录。提示人处理时另看未满 24 小时、仍为该讨论最新决定、未消除，而且没在排队或评估。这两个数字也不能互换。</p>
      <p>Anthropic 的定时简报按每个来源的书签续读。若漏跑两天，今天面板的 24 小时活动仍可对得很准，靠它补前天的事就会漏。我的做法是分开检验「窗口里收了什么」和「哪儿还没读完」。让两组人拿同一批记录交班，同时记下误重试、漏掉的未读来源和找到首件待办所用时间。如果少提示反而多漏单，就要把范围提到总数旁。原型没有给出真人节省了多少时间。</p>
      ${refs(here('s2-1','005 · 六页职责表'),here('s2-5','005 · 七项原则'),here('s2-1','003 · 阶段判定','DS-08'),here('s2-6','002 · 评估未完成','DS-07'),here('s2-3','Anth-26 · 书签和缺口','Anth-26'),['learn/2/6/sec-6-3','工程 · 静默故障'])}
    </section>
    <section id="dp-versions">
      <h2>同一张剪辑单，换一句交班用语</h2>
      <p>去设置里先为渡船笛摘录一行，换成新默认再摘一次。接班人从哪一行看得出要剪掉哪段声音？哪一行点明了传递的是哪份输入？</p>
      ${row(btn('jump-settings','去本班设置摘录','ft-text'))}
      <p>第 41 行讲的是升级时如何显示差异。团队改过的部件碰上默认更新，标出「默认内容已更新」。有留档，就在团队文字上方比旧默认和新默认。没留档，就比团队文字和新默认，无法据此还原升级前的原话。保留团队文字与采用新默认，都要留意已经移除的部件，那些旧覆盖会在下一次保存时丢弃。</p>
      <p>本例把一行摘录拆成几个字段，方便检查哪些事实能传下去。真实原型可以编辑团队段落、内置部件和技能，对照组装全文并查历史。更改提示词不会代替策略授权。保存后用哪版文字，看下一次模型请求。已经做过的动作也不会随稿子改写。</p>
      ${fold('options','同一页的另外四组设置',
        dl([['来源','开关、接收项目和已验证事实。轮询及读取限制放在高级项。'],['评估','先列策略和规则。按来源把接收范围、成员身份、是否点名分开看。另有成员同步、接单方式、超时和模型。'],['执行','模型、并发和准备工作。在原型里，点变量可以插入准备命令。'],['部署','启动问题、状态目录与机器限制。保存机器限制后无需重启。']])+
        '<p>五组设置各留历史。有改动、正在保存或保存失败时，才显示这一组唯一的保存栏。破坏性操作要确认。练习只开放提示词对照，用本地记录模拟保存。</p>')}
      ${refs(here('s2-3','005 · 设置与升级'),here('s2-6','004 · 保存与生效','DS-09'),['learn/1/9/sec-9-1','产品 · 先让谁打断你'])}
    </section>
    <section id="dp-moon">
      <h2>两件《归舟》，哪一件在等人？</h2>
      <p class="ft-intro">展馆在整理两件同名藏品。有人追问「请加上版次」。交班条只留了这句的飞书链接和消息号七四。下一班只管这句，尽量不重复派活。</p>
      <p>查一条足以说明去向的记录，夹到交班条上，再定处理意见。核准后，从同一份留底分头试两种后续，看看哪一种会让你改口。</p>
      <div data-dp-slot="drawer">${cabinet(fresh())}</div>
      <p class="ft-note">检索只用本地虚构材料。甲乙代表两份进程内的搜索记录。切换检索人不重启执行者。两种后续各从最初的决定重新出发。</p>
      ${fold('search','查原文里的搜索边界',
        '<p>第 46、48 行。触发记录可按文字、编号、飞书消息号或已存链接查。飞书链接若不在消息原文里，要等宿主在本进程读到它以后才能按链接搜。讨论可凭引用或网址查，工单可凭标题或命中的讨论查。原文没说单靠同名就能认出同一句跟进。</p>')}
      ${refs(here('s2-4','005 · 能搜到哪些记录'),here('s6','仍待验证的边界'),here('s9-2','复读 · 哪些条件变了'),here('experiment','回到声景地图'))}
    </section>`
  }

  function mount(host){
    const area=name=>host.querySelector('[data-dp-slot="'+name+'"]')
    const card=area('card'),board=area('board'),drawer=area('drawer')
    const find=(where,key)=>where.querySelector('[data-dp="'+key+'"]')
    const heading=(where,key)=>where.querySelector('[data-dp-head="'+key+'"]')
    const live=host.ownerDocument.createElement('div')
    live.setAttribute('role','status');live.setAttribute('aria-atomic','true');live.className='dp-live'
    host.appendChild(live)
    let d=blank(),s=null,c=fresh(),round=0,lastRevision=7
    const stack=[],entries=[],trail=[]
    const clone=obj=>JSON.parse(JSON.stringify(obj))
    const paint=(el,html,keep=true)=>{
      const open=keep?[...el.querySelectorAll('details[open]')].map(x=>x.dataset.dpFold):[]
      el.innerHTML=html
      for(const key of open){
        const item=el.querySelector('[data-dp-fold="'+key+'"]')
        if(item)item.open=true
      }
    }
    const place=(node,say='',start=false)=>{
      live.textContent=say
      node.focus({preventScroll:true})
      const box=node.getBoundingClientRect()
      const top=host.ownerDocument.querySelector('header')?.getBoundingClientRect().bottom||98
      if(start||box.top<top+16||box.bottom>window.innerHeight-40){
        node.scrollIntoView({block:start?'start':'center',behavior:'instant',inline:'nearest'})
      }
    }
    const paintDesk=(retain=true)=>paint(board,station(s,entries,stack.length),retain)
    function draft(key){
      const [op,k]=key.split('-')
      if(op==='back'&&k==='card')return openSlip('查看本班现场')
      if(op==='back')return place(heading(board,'page'),'',true)
      if(op==='reset'||op==='again'){
        d=blank();stack.length=0;s=null
        if(op==='reset'){round=0;entries.length=0}
        paint(card,slip(d));paintDesk(false)
        return place(find(card,'mark-bell'),op==='reset'?'交班和记录已重置。':'另开一班。上一班的处理留在记录里。',true)
      }
      d.warn=false
      if(op==='take'){
        if(d.empty||d.marked.length){
          d.locked=true;d.round=++round;s=start(d);lastRevision=7
          s.reply=compare(s)
          entries.push('<b>第 '+round+' 班 · '+branch(s)+'</b>　便笺选了 '+labels(s.ids)+'。待人工单为 '+labels(waiting(s))+'。'+s.reply.join(''))
          paint(card,slip(d));paintDesk(false)
          return place(heading(board,'reply'),'',true)
        }
        d.warn='先圈出要交接的工单，或明确留空。'
      }else if(op==='clear')d=blank()
      else if(op==='vary')d.came=!d.came
      else if(op==='none'){d.empty=!d.empty;d.marked=[]}
      else if(op==='mark'){d.empty=false;d.marked=three.filter(x=>x===k?!marked(d,k):marked(d,x))}
      paint(card,slip(d))
      if(d.warn)return place(heading(card,'warn'))
      if(op==='vary')return place(find(card,'mark-bell'),'只改站名补录的情况，圈选仍保留。',true)
      place(find(card,op==='clear'?'mark-bell':key),'便笺上，'+prediction(d)+'。')
    }
    function openSlip(target){
      d.warn='还没有开班。'+(d.empty||d.marked.length?'便笺已填，点“带着便笺接班”':'先圈选工单或明确留空，再点“带着便笺接班”')+'，就能'+target+'。'
      paint(card,slip(d))
      return place(heading(card,'warn'),'',true)
    }
    function operate(key){
      if(key.startsWith('jump-')){
        if(!s)return openSlip(key==='jump-settings'?'查本班设置':'查来源记录')
        key=key==='jump-settings'?'go-settings':'go-source-current'
      }
      const op=key.split('-')[0]
      if(op==='undo'){
        if(!stack.length)return
        const before=stack.pop()
        s=before.state
        s.reply=['退回「'+before.what+'」之前。',status(s)+'这一步的记录仍可在下方查阅。']
        entries.push('<b>第 '+round+' 班 · 退回</b>　'+s.reply.join(''))
        paintDesk()
        return place(heading(board,'reply'),'',true)
      }
      if(op==='old'&&s.old===(key==='old-yes'))return place(find(board,key),'已在对照这份档案。')
      const what=find(board,key)?.textContent
      const before=clone(s)
      s.reply=null
      const action=change(s,key,op==='commit'?++lastRevision:lastRevision)
      if(!['nav','go','src','view'].includes(op)){
        stack.push({state:before,what})
        if(s.reply)entries.push('<b>第 '+round+' 班 · '+what+'</b>　'+s.reply.join(''))
      }
      paintDesk()
      const target=heading(board,action)||find(board,op==='discard'?'draft-'+before.draft:action==='save'?'save':action==='confirm'?'cancel':key)
      let say=''
      if(['button','save','confirm'].includes(action)){
        if(op==='old')say=s.old?'旧默认和新默认并列，团队稿在下方。':'只剩团队文字和新默认可比。'
        else if(op==='cancel')say='已取消。本次未保存，草稿仍在。'
        else if(op==='save')say='保存将清除已移除部件的旧覆盖。可以取消。'
        else say=s.draft?'草稿为'+phrase(s.draft)+'，尚未保存。':'已撤下草稿。'
      }
      place(target,say,action==='page'||action==='reply')
    }
    function collect(key){
      if(key==='drawer-reset'){
        c=fresh();trail.length=0
        paint(drawer,cabinet(c),false)
        return place(heading(drawer,'drawer'),'藏品记录已重置。',true)
      }
      if(key==='drawer-undo'){
        if(!trail.length)return
        const history=c.history
        c=trail.pop();c.history=history
        paint(drawer,cabinet(c))
        return place(heading(drawer,'drawer'),'撤回一步。此前提交的核对仍保留。',true)
      }
      const prev=clone({...c,history:[]})
      const action=searchAction(c,key)
      if(action!=='verdict'&&JSON.stringify(prev)===JSON.stringify({...c,history:[]})){
        return place(heading(drawer,action)||find(drawer,key),'记录未变。')
      }
      trail.push(prev);c.sequence=trail.length
      paint(drawer,cabinet(c))
      const target=heading(drawer,action)||find(drawer,key)
      const say=key.startsWith('clip-')?'已夹入'+c.selected.title+'，'+c.selected.when+'。':
        key.startsWith('alarm-')?(c.alarm?'标明告警来自'+(c.alarm==='east'?'木刻':'石版')+'组。':'已撤下告警标记。'):
        key==='switch'?reader(c)+'接手查询。':key.startsWith('vote-')?actions[c.vote]||'已撤下意见。':''
      place(target,say,action!=='button')
    }
    host.addEventListener('click',event=>{
      const el=event.target.closest('button[data-dp]')
      if(!el||el.disabled||!host.contains(el))return
      const key=el.dataset.dp
      if(drawer.contains(el))collect(key)
      else if(card.contains(el)||['back-card','again-board','reset'].includes(key))draft(key)
      else operate(key)
    })
  }
  window.studyFeatures['DS-10']={title:'交班时，等人的还是原来那张工单吗？',menu,render,mount}
})()
