;(()=>{
  'use strict'
  const menu=[['experiment','验一份离线目录'],['atlas-facts','四家留下什么'],['atlas-prune','新助手的短目录'],['atlas-dome','巡展的星图'],['atlas-next','从问题选下一章']]
  const button=(k,text,props='')=>`<button type="button" data-atlas="${k}" ${props}>${text}</button>`
  const main=(k,t)=>button(k,t,'class="ft-primary"')
  const line=(...a)=>`<div class="ft-actions">${a.join('')}</div>`
  const hold=(k,t,b)=>button(k,t,`aria-pressed="${b}"`)
  const select=(k,title,a,value)=>`<label class="atlas-control"><span>${title}</span><select name="atlas-${k}" data-atlas="${k}">${Object.entries(a).map(([v,n])=>`<option value="${v}"${value===v?' selected':''}>${n}</option>`).join('')}</select></label>`
  const link=(id,t)=>`<a href="#source/${id}">${t}</a>`
  const ch=(n,t,end='')=>`<a href="#learn/0/${n}${end}">${t}</a>`
  const cites=(...a)=>`<p class="ft-source">${a.join('　')}</p>`
  const say=(s,h,d)=>{s.reply={h,d}}
  const copy=v=>JSON.parse(JSON.stringify(v))
  const reply=(s,id)=>s.reply?`<div class="atlas-say"><strong tabindex="-1" aria-describedby="atlas-ex-${id}">${s.reply.h}</strong><div id="atlas-ex-${id}">${s.reply.d}</div></div>`:''
  const groups=['Anth','OAI','Goog','DS'],names={Anth:'Anthropic',OAI:'OpenAI',Goog:'Google Cloud',DS:'DeepSeek'}
  const totals={Anth:26,OAI:14,Goog:8,DS:19}
  const members=g=>Array.from({length:totals[g]},(_,i)=>g+'-'+String(i+1).padStart(2,'0'))
  const size=groups.flatMap(members).length
  const items={Anth:'Anth-21',DS:'DS-13',Goog:'Goog-06'}
  // Observations belong to a version of one vendor folder. An unchanged old
  // report remains useful even when a different folder is rebuilt.
  const empty=()=>({turn:1,wide:false,staged:false,touched:false,read:{},slip:null,which:'DS',changed:false,versions:{Anth:0,OAI:0,Goog:0,DS:0}})
  const defect=(s,g)=>(s.versions[g]===1&&['DS','Anth'].includes(g))||(g==='Goog'&&s.changed&&s.versions.Goog===2)
  function snapshot(s,g){
    if(!s.staged)return []
    return members(g).map(id=>{
      const trimmed=id===items[g]&&defect(s,g)
      return {slot:id,identity:trimmed&&g==='DS'?'DS-12':id,complete:!trimmed}
    })
  }
  function valid(s,g,r=s.read[g]){
    return r&&r.ver===s.versions[g]?r:null
  }
  const verified=(s,g)=>valid(s,g)?.level===2&&!s.read[g].fault
  const got=s=>groups.filter(g=>verified(s,g)).reduce((a,g)=>a+totals[g],0)
  const counts=s=>{
    const rows=groups.map(g=>valid(s,g))
    return {files:rows.every(Boolean)?rows.reduce((x,r)=>x+r.files,0):null,unique:rows.every(r=>r?.level>=1)?rows.reduce((x,r)=>x+r.unique,0):null}
  }
  const what=(s,g)=>{
    const r=valid(s,g)
    if(!r)return s.read[g]?'旧版记录':'未查看'
    if(!r.files)return '空目录'
    if(r.level===0)return r.files+' 份待查'
    if(r.fault)return '核对 '+items[g]
    return r.level===1?'只对了编号':'本组已核'
  }
  const reportState=(s,g)=>{
    const rec=s.slip?.read[g]
    if(!rec)return s.slip?'未留这组记录':''
    if(!valid(s,g,rec))return '第 '+rec.ver+' 版，已过期'
    return '第 '+rec.ver+' 版，'+what({...s,read:s.slip.read},g)
  }
  function check(s,g,level){
    const prev=valid(s,g)
    if(prev?.level>=level)return
    const batch=snapshot(s,g)
    const unique=new Set(batch.map(x=>x.identity)).size
    const fault=batch.length>0&&(level===2?batch.some(x=>x.slot!==x.identity||!x.complete):level===1&&unique!==totals[g])
    s.read[g]={level,ver:s.versions[g],files:batch.length,unique,fault}
  }
  const missing=(s,g)=>{
    if(g==='DS')return ['同一篇占了两格','第 12 格和第 13 格读出来都是 007 Architecture。第 13 格应为 008 Cookbook。按槽位计 19 份，按编号只有 18 份。',link('DS-12','比对 DS-12')+'　'+link('DS-13','比对 DS-13')]
    if(g==='Anth')return ['图注少了一半','Anth-21 图 8 的副本留下 37/90，裁掉了「18 班中每班最后 5 单」的说明。按全部工单解释，就换掉了分母。',link('Anth-21','比对 Anth-21 图 8')]
    return ['适用条件漏了','Goog-06 的副本只说可以挂起。原文还写到，执行环境会报告没有仍在运行的命令或后台任务。',link('Goog-06','比对 Goog-06')]
  }
  function apply(s,k,v){
    if(k==='which'){s.which=v;s.reply=null;return}
    const g=s.which
    if(k==='window'){
      s.wide=!s.wide
      say(s,s.wide?'可带入的对话扩大到十倍。':'换回原来的窗口。','读得下的文字变了。这个动作没有查看项目目录，也没有把一份材料送过去。')
    }else if(k==='inventory'||k==='titles'){
      const t=k==='titles'
      groups.forEach(g=>check(s,g,t?1:0));s.touched=true
      const c=counts(s)
      if(!s.staged){say(s,'交付目录里有 0 份原件。','还能读到同步说明和一份脚本。这里按约定的资料编号计数，这两件都不算。知识库的原件没有丢。');return}
      if(!t){say(s,'这次找到 '+c.files+' 个文件。','只能从这次清点确认数量。'+(c.unique===null?'要看重复，读出文件里的编号。':'已有的编号核查记录仍保留。'));return}
      const dup=valid(s,'DS')?.fault
      if(dup)s.which='DS'
      say(s,c.files+' 个位置，读到 '+c.unique+' 个不同编号。',dup?'DS-12 出现两次，DS-13 一次也没有出现。':'编号都在。这次比对本身没有逐段核正文，已做过的深查仍保留。')
    }else if(k==='bring'){
      s.staged=true;groups.forEach(g=>s.versions[g]++);s.which='DS'
      say(s,'四组材料送入了项目。','复制过程结束，四组都换成了第 1 版。把目录列出来，核对里面的编号和内容。')
    }else if(k==='inspect'){
      check(s,g,2)
      const info=valid(s,g)
      if(info.fault){const [h,p]=missing(s,g);say(s,h,p)}
      else say(s,names[g]+' 的 '+totals[g]+' 份对得上。','把这组的编号、标题、正文和图注逐一同底稿比过。只覆盖本组第 '+s.versions[g]+' 版，尚未评价原文结论是否正确。')
    }else if(k==='mend'){
      const id=items[g]
      s.versions[g]++
      say(s,'只重新取了 '+id+'。',names[g]+' 换成第 '+s.versions[g]+' 版。旧的检查结果留在原版，请在新副本上重新比对。其他组的检查仍有效。')
    }else if(k==='save'){
      const n=got(s)
      s.slip={turn:s.turn,read:copy(s.read)}
      say(s,'交接单写好了。','第 '+s.turn+' 班留下 '+n+' 份整组核过的记录。'+(n===size?'这只证明当前副本与底稿一致。':'未核的组不会凭这张单变成已核。'))
    }else if(k==='replace'){
      s.versions.Goog++;s.changed=true;s.which='Goog'
      say(s,'Google Cloud 收到一份重新排版的稿件。','目录位置没有变，这一组有了新版本。已经存下的交接单保持原样。')
    }else if(k==='relief'){
      s.turn++;s.wide=false;s.read=s.slip?copy(s.slip.read):{}
      s.which=groups.find(g=>!verified(s,g))||'DS'
      const n=got(s)
      const prior=s.slip?'第 '+s.slip.turn+' 班有交接单，只接收版本相符的记录。':'没有交接单，接手人只看到原来的同步说明。'
      say(s,'新对话 · 带过来 '+n+' 份已核记录。',prior+' 项目目录不会随着对话关闭而清空。'+(n===size?'可以接手这版副本。':'只需重查还没有当前证据的组。'))
    }else if(k==='pass'){
      const n=got(s)
      const outgoing=groups.filter(g=>verified(s,g)&&valid(s,g,s.slip?.read[g]||null)?.level===2&&!s.slip.read[g].fault)
      const signed=outgoing.reduce((a,g)=>a+totals[g],0)
      const gap=groups.filter(g=>!outgoing.includes(g)).map(g=>names[g])
      say(s,signed===size?'下一班有足够记录核对这次交付。':'下一班还不能签收。','当前核完 '+n+' 份。交接单与当前版本相符、可带走的有 '+signed+' 份。'+(gap.length?'请核对或补记 '+gap.join('、')+'。':'核的是离线原件。未检查摘要质量，也没有替你批准发布。'))
    }
  }
  function tray(s){
    const count=counts(s)
    const figure=(x,t)=>`<div><small>${t}</small><b>${x===null?'?':x}</b></div>`
    const short=g=>g==='Goog'?'Google Cloud':names[g]
    return `<div class="atlas-meter">
      ${figure(size,'约定')+figure(count.files,'文件')+figure(count.unique,'编号')+figure(got(s),'整组已核')}
      </div><figure class="atlas-shelves">
        ${groups.map(g=>{
          const r=valid(s,g),selected=s.which===g
          const dots=members(g).map(id=>{
            const state=!r?'void':!r.files?'empty':id===items[g]&&r.fault?'issue':verified(s,g)?'checked':'seen'
            return `<i class="atlas-dot" data-atlas-dot="${state}" aria-hidden="true"></i>`
          }).join('')
          const label=short(g)+' · '+totals[g]
          return `<div class="atlas-shelf" data-selected="${selected&&s.staged}">
            <div><strong>${label}</strong><span>${what(s,g)}</span></div>
            <div class="atlas-dots">${dots}</div></div>`
        }).join('')}
        <figcaption>每格一份。空框表示没看过或版本已变，短横是空目录，竖线是已见，叉号要查，勾号表示整组比过。问号表示还算不出本版的总数。单列的 MiniMax 报告不计入此架。</figcaption>
      </figure>`
  }
  function room(s){
    const g=s.which,r=valid(s,g)
    const broken=r?.fault
    return `<div class="atlas-tape">
      <span>第 ${s.turn} 班 · 对话容量 ${s.wide?'10':'1'} 倍</span><b>「四家 67 份，已同步。」</b>
      <small>第一班留下的说明，内容不会自行更新</small>
      ${s.wide?'<p>旧对话里还找得到「第一批 20 份」「三家基线 48 份」「第四家再加 19 份」和重建安排。这里没有交付端的读取记录。</p>':''}
      </div>${tray(s)}
      ${line(main('inventory','清点交付目录'),button('window',s.wide?'换回原窗口':'把窗口换大十倍'))}
      ${s.touched&&!s.staged?line(main('bring','从知识库重建副本')):''}
      ${s.staged?`<div class="atlas-verify">
        ${line(button('titles','通读四组的编号'))}
        ${select('which','对照知识库查一组',names,g)}
        <div class="atlas-now">${names[g]} · 第 ${s.versions[g]} 版 · ${what(s,g)}</div>
        ${line(main('inspect','逐份比对本组'),broken?button('mend','重取 '+items[g]):'')}
        ${broken?`<p class="ft-note">${missing(s,g)[2]}</p>`:''}
      </div>`:''}
      ${reply(s,'room')}
      ${s.staged?`<p class="atlas-next">下一班能拿到什么</p>
        ${s.slip?`<div class="atlas-report"><strong>第 ${s.slip.turn} 班 · 留下的记录</strong>
        ${groups.map(g=>`<div><span>${names[g]}</span><span>${reportState(s,g)}</span></div>`).join('')}</div>`:'<p class="ft-note">尚未存下核对记录。换班后只保留文件和原说明。</p>'}
        ${line(button('save','保存交接单'),button('relief','换人开新对话'),main('pass','试着交付'))}
        ${!s.changed?line(button('replace','插入一次排版变更','class="ft-text"')):''}
        <p class="ft-note">课堂里的交接单只在这次练习有效。新单覆盖旧单。可随时点下方「撤销一步」改试另一种做法。</p>`:''}`
  }
const habits={plain:'按指示才去查',look:'见到旧数就查'}
  const books={steps:'路径和必查指令',path:'只留目录路径',bare:'只留旧便笺'}
  const conditions={same:'仍是周一版',expanded:'新增第四家',moved:'扩充后路径改了'}
  const bets={wrong:'交来过时的数字',match:'写对，但缺新证据',ok:'有当前清单佐证',none:'没有拿到，停笔'}
  const compareStart=()=>({habit:'plain',guide:'steps',day:'expanded',bet:'',runs:[]})
  function tryRule(s,k,v){
    if(['habit','guide','day'].includes(k)){s[k]=v;s.reply=null;s.bet='';return}
    if(k==='erase'){s.runs=[];s.reply=null;s.bet='';return}
    if(!(k in bets))return
    s.bet=k
    const current=s.day==='same'?'三家 48 份':'四家 67 份'
    const road=s.guide!=='bare',asked=s.guide==='steps'||s.habit==='look'
    const attempted=road&&asked,found=attempted&&s.day!=='moved'
    const redundant=found&&s.guide==='steps'&&s.habit==='look'
    const queries=redundant?2:attempted?1:0
    const stuck=!found&&asked
    const result=found?'ok':stuck?'none':s.day==='same'?'match':'wrong'
    const source=redundant?'按必查指令读到本期清单（'+current+'），又因习惯复查了一次旧数，共查 2 次':found?'读到本期清单，'+current:!road&&asked?'手里没留下地址，无法发起查询':attempted?'按旧路径查找，清单已经移走':'没有发起查询，沿用了周一的数字'
    const draft=found?current:stuck?'暂不写数字':'三家 48 份'
    const verdict={ok:'清单、标题与约定范围一致。可提交内部目录。',none:'没有拿到当前清单，保留为未完成。',match:'没有本期读数。标题虽与清单一致，仍留在草稿。',wrong:'标题漏掉了第四家。检查挡住了旧数字。'}[result]
    const trace={
      guide:s.guide,habit:s.habit,day:s.day,bet:k,source,draft,result,
      asked:queries,current,verdict
    }
    const last=s.runs.at(-1)
    if(last){
      const labels={guide:'保留的内容',habit:'取数习惯',day:'本期清单状态'}
      const diff=Object.keys(labels).filter(x=>s[x]!==last[x])
      trace.change=diff.length===0?'条件没有变，同一套课堂规则会重现同一结果。':diff.length===1?
        '跟上轮相比只换了'+labels[diff[0]]+'。'+(last.result!==result?'出稿结果从「'+bets[last.result]+'」变成「'+bets[result]+'」。':
          last.asked!==trace.asked?(Math.min(last.asked,trace.asked)===0?
            '出稿结果同类，但查询次数从 '+last.asked+' 次变成 '+trace.asked+' 次，差别在于有无发起查询（是否具备目录路径或查找意图）。':
            diff[0]==='habit'?'出稿结果同类，但查询次数从 '+last.asked+' 次变成 '+trace.asked+' 次，说明同时具备主动查旧数与必查指令时会触发重复复查。':
            diff[0]==='day'?'出稿结果同类，但查询次数从 '+last.asked+' 次变成 '+trace.asked+' 次，现场条件改变影响了是否触发重复复查。':
            (trace.asked>last.asked?'出稿结果同类，但查询次数从 '+last.asked+' 次变成 '+trace.asked+' 次，说明增加必查指令后触发了重复复查。':
              '出稿结果同类，但查询次数从 '+last.asked+' 次变成 '+trace.asked+' 次，说明去掉必查指令后省去了一次重复复查。')):
          '出稿结果和查询次数都没有变化。'):
        '这次一起换了'+diff.map(x=>labels[x]).join('、')+'。只看这两轮，拆不开各自的作用。'
    }
    s.runs.push(trace)
    say(s,k===result?'预判相符 · '+bets[result]:'你选了「'+bets[k]+'」',source+'。'+verdict)
  }
  function strip(s){
    const last=s.runs.at(-1)
    const record=x=>`<li>${conditions[x.day]} · ${habits[x.habit]} · ${books[x.guide]}<br>发起查询 ${x.asked} 次。${x.source}。<br>写下「${x.draft}」。${x.verdict}</li>`
    const input=[['每轮都有','周一便笺　核心三家 48 份'],...(s.guide!=='bare'?[['目录地址','研究室 / 本期清单']]:[]),...(s.guide==='steps'?[['明确指令','写数字前必须打开本期清单']]:[])]
    return `<div class="atlas-twos">
      ${select('habit','两种取数习惯',habits,s.habit)}
      ${select('day','本期清单',conditions,s.day)}</div>
      ${select('guide','保留哪些内容',books,s.guide)}
      <div class="atlas-brief">
        ${input.map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join('')}
      </div>
      <b>猜这一次交回来什么</b>
      ${line(...Object.entries(bets).map(([k,v])=>hold(k,v,s.bet===k)))}
      ${reply(s,'prune')}
      ${last?`<div class="atlas-round">
        <b>${s.bet?'本轮记录':'上一轮记录'} · ${s.runs.length}</b>
        <p class="ft-note">${conditions[last.day]} · ${habits[last.habit]} · ${books[last.guide]}</p>
        <ol class="atlas-pass"><li>查询 ${last.asked} 次。${last.source}。</li>
        <li>助手写下「${last.draft}」。</li>
        <li>验收人看到「${last.current}」。${last.verdict}</li></ol>
        ${last.change?`<p>${last.change}</p>`:''}
        <p class="ft-note">课堂规则：有查找意图却拿不到资料就停笔，没有查找意图会抄便笺。既留必查指令又会主动查旧数，会多走一次复查。验收人要求写对并带本期凭据。</p></div>
        <details><summary>摊开历次记录 · ${s.runs.length} 次</summary><ol>${s.runs.map(record).join('')}</ol></details>`:''}`
  }

  // The two drawings use the same coordinate system. Every receipt includes
  // the device and the drawing version it attests to.
  const panels={dawn:'晨星',isle:'北岛',hook:'弯钩',sail:'帆影'}
  const coordinates={
    dawn:[[15,40],[39,16],[65,30],[90,12],[82,48]],
    isle:[[25,45],[35,16],[63,35],[86,25],[73,49]],
    hook:[[13,16],[38,21],[60,43],[83,37],[79,15]],
    sail:[[15,51],[40,42],[55,8],[60,43],[90,50]]
  }
  const atlasStart=()=>({panel:'dawn',place:'office',gen:1,pre:[],box:{},office:{},cite:'',recheck:'',permission:'',stamp:null})
  const sites={office:'制作机',box:'巡展盒'}
  const wrongSide=(s,p)=>p==='hook'&&s.gen===1
  function starGraphic(panel,bad,caption){
    const dots=coordinates[panel].map(([x,y])=>[bad?105-x:x,y])
    const points=dots.map(x=>x.join(',')).join(' ')
    const description='起点在'+(dots[0][0]<50?'左':'右')+'边，'+'第一个点的横坐标是 '+dots[0][0]+'。'
    return `<figure class="atlas-starchart">
      <figcaption>${caption}</figcaption>
      <svg viewBox="0 0 105 60" role="img" aria-label="${caption}，${description}">
        <path class="atlas-frame" d="M6 6v48h93M30 52v3M55 52v3M80 52v3"/>
        <polyline points="${points}"/>
        ${dots.map(([x,y],i)=>i===0?`<rect x="${x-3.4}" y="${y-3.4}" width="6.8" height="6.8"/>`:`<circle cx="${x}" cy="${y}" r="2.6"/>`).join('')}
      </svg>
      <small>${description}</small></figure>`
  }
  const countCharts=s=>Object.values(s.box).filter(x=>x.ok).length
  const chartChoices={skip:'先选证据',office:'制作机的成图',sum:'两边各四张',paper:'上一批验收单',device:'巡展盒逐张记录'}
  const recheckChoices={
    skip:'先选改动后的重查范围',
    changed:'只重读改动过的图；只有换设备或批量更新才重查全部',
    all:'只要换过一张图，盒里四张都必须重读，旧记录一律作废',
    none:'制作机已经看过，替换巡展盒文件后不必再读'
  }
  function readStar(s,k,v){
    const p=s.panel
    if(['panel','place','cite','recheck'].includes(k)){s[k]=v;s.reply=null;s.stamp=null;return}
    if(k==='load'){
      const bad=s.place==='box'&&wrongSide(s,p)
      const gen=s.place==='box'&&p==='hook'?s.gen:1
      const unchangedReread=s.gen===2&&s.place==='box'&&p!=='hook'&&(s.pre||[]).includes(p)
      s[s.place][p]={gen,ok:!bad}
      s.stamp=null
      say(s,sites[s.place]+' · '+panels[p]+' 第 '+gen+' 版',
        (bad?'起点与连线方向和底图相反。':'起点和全部连线与底图相同。')+
        (unchangedReread?'这张图刚才没有替换，重读结果与第 1 版一致。单图替换不会让未改动图的记录失效。':
          s.place==='box'?'验到了巡展盒里的这张图。':'离场演示用的是另一台设备。'))
    }
    if(k==='mirror'){
      s.pre=Object.keys(s.box).filter(id=>id!=='hook'&&s.box[id]?.ok)
      s.gen=2;delete s.box.hook;s.stamp=null
      say(s,'巡展盒里的弯钩已换成第 2 版。','另外三张没有替换。先判断哪些旧记录失效、哪些仍可沿用，再决定要重读哪几张。')
    }
    if(k==='stamp'){
      const ok=countCharts(s),has=s.box.hook&&!s.box.hook.ok
      if(!s.permission||!s.cite||s.cite==='skip'||!s.recheck||s.recheck==='skip'){s.stamp='pending';say(s,'还没填完整。','请选择交付或暂缓、支持判断的记录，以及改动后的重查范围。');return}
      const enough=ok===4
      const gate=s.cite==='device'
      const scopeOk=s.recheck==='changed'
      const release=s.permission==='ship'
      const ready=gate&&scopeOk&&(enough===release)&&(release||!!has)
      const unknown=Object.keys(panels).filter(id=>!s.box[id])
      const source={office:'你引用的是制作机，无法据此核实巡展盒。',sum:'张数看不出方向。',paper:'上一批的签字没有覆盖本批。',device:'你引用了巡展盒的逐张记录。'}[s.cite]
      const scope={changed:'重查边界清楚：只重验变动文件，设备或整批环境变化时才重查全部。',all:'仅替换单张文件不会推翻未改动图的核对记录，无需动辄全量重读。',none:'巡展盒文件替换后必须重读改动过的那一张，制作机记录不能代替巡展盒。'}[s.recheck]
      const observed=(has?'弯钩在巡展盒里确认反向。':'')+(unknown.length?'还有 '+unknown.length+' 张没查到当前版本。待核的有'+unknown.map(k=>panels[k]).join('、')+'。':'本批四张当前版本都比过了。')
      s.stamp=ready?(release?'finish':'hold'):'revise'
      const advice=release?(enough?(ready?'这台设备满足了四张图都相符的条件。':'四张图本身都相符，请先补正所引证据或重查范围再签收。'):has?'签收会放过已经查明的方向错误。':'交付需要四张当前版本的比对结果。'):
        enough?'你选了暂缓。当前四张都合格，再看有没有别的未决项。':has?'先处理确认过的反向图。':'暂缓有理由。还需要找到一张实际不符的图，或者把四张全部验完。'
      say(s,ready?(release?'可以把这台设备交给巡展员。':'有证据要求返工。'):'暂不签收这份判断。',source+' '+scope+' '+observed+' '+advice)
    }
    if(k==='ship'||k==='wait'){s.permission=k;s.stamp=null;s.reply=null}
  }
  function dome(s){
    const p=s.panel,r=s[s.place][p]
    return `<div class="atlas-desk">
      <div class="atlas-tab">${Object.entries(panels).map(([k,name])=>hold('panel-'+k,name,s.panel===k)).join('')}</div>
      ${select('place','在哪里读这一张',sites,s.place)}
      <div class="atlas-two-skies">
        ${starGraphic(p,false,'核对底图')}
        ${r?starGraphic(p,!r.ok,sites[s.place]+' · 第 '+r.gen+' 版'):`<div class="atlas-unseen">还没在${sites[s.place]}读过</div>`}
      </div>
      ${line(main('load','读取'+sites[s.place]+'里的'+panels[p]),s.place==='box'&&p==='hook'&&r&&!r.ok?button('mirror','只替换这一张'):'')}
      <div class="atlas-proof"><b>巡展盒 · 当前比对 ${countCharts(s)}/4 相符</b>
      ${Object.entries(panels).map(([id,name])=>`<div><span>${name}</span><span>${s.box[id]?'第 '+s.box[id].gen+' 版 · '+(s.box[id].ok?'相符':'方向相反'):'未核'}</span></div>`).join('')}</div>
      ${s.stamp===null?reply(s,'sky'):''}
      <div class="atlas-decision">
        ${line(hold('ship','交给巡展员',s.permission==='ship'),hold('wait','先留在这里',s.permission==='wait'))}
        ${select('cite','留下哪份证据',chartChoices,s.cite||'skip')}
        ${select('recheck','改动后的重查范围',recheckChoices,s.recheck||'skip')}
        ${line(button('stamp','递交判断','class="ft-primary"'))}
        ${s.stamp?reply(s,'sky'):''}
      </div>
    </div>`
  }
const map=[
    ['要不要再请一个 Agent？',[1,'按证据分工'],[5,'接力做完长任务']],
    ['换了会话，从哪里找回依据？',[2,'循环与上下文'],[3,'检索和记忆']],
    ['有脚本，怎么知道结果能用？',[4,'工具接口'],[6,'怎样验收']],
    ['能读这些资料，也能发给别人吗？',[7,'授权范围'],[8,'自动运行与恢复']],
    ['下一次换模型，该重做什么？',[9,'撤掉旧步骤'],[10,'找回原始证据']]
  ]
  const variants={
    room:[empty,room,apply,'回到第一班'],
    prune:[compareStart,strip,tryRule,'重做取数试验'],
    sky:[atlasStart,dome,readStar,'回到制作机']
  }
  const paint=(id,s,back)=>variants[id][1](s)+`<div class="atlas-controls">${button('back','撤销一步','class="ft-reset"'+(back?'':' disabled'))}${button('reset',variants[id][3],'class="ft-reset"')}</div>`
  const unit=id=>`<div data-atlas-zone="${id}" class="ft-plate atlas-lab"><div data-atlas-body>${paint(id,variants[id][0](),false)}</div><span class="atlas-whisper" role="status" aria-atomic="true"></span></div>`
  function render(){
    return `<section id="experiment">
      <h2>「67 份都齐了。」你会打开哪一个目录？</h2>
      <p class="ft-intro">昨晚的 Agent 读完一批资料，留下同步说明，随后对话中断。今天你来接班。知识库里有全部原件，你要交给下一班的，却是离开知识库仍然可读的项目副本。</p>
      <p>先试着让下一班顺利签收，再改动其中一组。下方的四家清单来自本站。文件状态、错放的编号和缺句都是模拟，练习不会改动真实材料。</p>
      ${unit('room')}
      <p>从一家 20 份，到三家 48 份，再加 DeepSeek 的 19 份，得到四家 67 份核心资料。MiniMax Code 技术报告单列，所以全站有 68 篇资料精读。计数之前，先写清验收的是哪一批。</p>
      <p>一条任务中可能同时有两种失败。旧窗口留下的线索太少，可以扩充上下文，或把复核记录保存在会话外。交付目录缺原件，则得有人去复制、读回和校对。只改其中一处，第二天仍可能听见同样的抱怨。</p>
      ${cites(ch(0,'§0.1　从中断看全程','/sec-0-1'),ch(10,'查四家清单'),link('MiniMax','另列的技术报告'))}
    </section>
    <section id="atlas-facts">
      <h2>同一次中断，四家材料能帮你查什么？</h2>
      <p>「继续」是个很短的请求。要继续的是谁的委托、哪次尝试、哪个版本？四份材料恰好从不同地方切进来。它们的证据强度也不同。</p>
      <dl class="atlas-library">
        <div><dt>对话结束，还记得做到了哪里吗？</dt>
          <dd>Anthropic 的长任务实践把进展文件、版本记录、功能清单和实际测试放在一起。Managed Agents 另把会话日志放到执行循环之外。研究助理写下「已经同步」，可以帮助下一位找到线索。哪份真的能读，要回交付目录验。</dd>
          <dd>${link('Anth-09','长任务实践')}　${link('Anth-11','会话与执行循环')}</dd></div>
        <div><dt>看见目录，就等于看见资料吗？</dt>
          <dd>OpenAI 团队把约百行的 AGENTS.md 用作地图，更深一层的资料才是项目依据。这个数描述他们的仓库。换到本站，入口能带你到第 13 格，正文标题才能告诉你那里放的究竟是哪篇。</dd>
          <dd>${link('OAI-02','仓库里的知识入口')}</dd></div>
        <div><dt>执行环境醒了，任务就交完了吗？</dt>
          <dd>Google Cloud 介绍的执行环境在确认没有活跃命令或后台任务后，可以挂起，等下一次调用再恢复。它解决的是等待时如何占用机器。接手人还得核对输出。选架构前，先把延迟、费用和谁参与判断列出来。</dd>
          <dd>${link('Goog-06','执行环境')}　${link('Goog-01','从约束选模式')}</dd></div>
        <div><dt>上一次执行结束，委托也结束了吗？</dt>
          <dd>DeepSeek 研究原型让工单持有自己的状态。最新报告就绪时，工单可能还在等人检查。输入未送达、等待审阅和排队，也有不同的下一步。这是一组原型里的规则，不保证别的系统也会替你续上。</dd>
          <dd>${link('DS-06','工单的定义')}　${link('DS-08','工单在等谁')}</dd></div>
      </dl>
      <p>固定清单逐件比对，可以交给确定的程序。若发现图注只剩半句，下一步要找哪一段、核谁的口径，才值得跟着证据调整。这也是 Anthropic 在 2024 年建议先试简单方案的理由之一。</p>
      ${cites(link('Anth-01','工作流与 Agent'),ch(0,'§0.3　四家六项对照','/sec-0-3'))}
    </section>
    <section id="atlas-prune">
      <h2>助手进步了，能删掉哪一行？</h2>
      <p>过了两年，Anthropic 提到 Claude Code 为 Opus 5、Fable 5 这类模型移除了超过 80% 的系统提示词，编码评测未测出损失。你手里的目录也能删八成吗？先把一条旧指令单独拿出来。</p>
      <p>让助手写下本期核心资料的家数与份数。周一是三家，扩充后是四家。试着只删必查指令，再只换助手。这里的两种习惯是为了看清差别而约定的行为，不能对应到实际型号。</p>
      ${unit('prune')}
      <p>保留那行文字的理由，可能是提醒旧助手，也可能是留下只有项目里才知道的入口。两种作用要分开验证。答案偶然写对、能指出最新来源、可以代你发布，是三个不同的判断。这个试验只检查内部目录。</p>
      <p>真要调整自己的系统，先留下失败过的样本。固定任务和工具，逐项删减，再拿陌生任务重测。记录完成质量、查错的原因、等待时间和代价。原文里的客服试验也要分开读。额外查单和审计流程里出现的两个 23%，对照并不相同。</p>
      ${cites(link('Anth-21','读四组成本与班末样本'),ch(0,'§0.2　升级后值得重测的做法','/sec-0-2'),ch(9,'一条旧规则如何退休'))}
    </section>
    <section id="atlas-dome">
      <h2>把下一站换成一台巡展盒</h2>
      <p>天文社要把四张练习星图带去巡展。制作机和离线巡展盒里各有四张。上一批交付也签过字。眼下这批，所有图都要从方点出发，与底图方向相同。设备能打开图片，但没有联网能力。</p>
      <p>你可以拿出一张反向图要求返工，或核完四张后签收。若修好了一张，哪份证据需要重取？坐标、星形和设备均为这道练习虚构。</p>
      ${unit('sky')}
      <p>实际交接时，可以请接手人替你把最后一句补完。「我在____上读过____版，看到____。如果____变了，先重查____。」能说清这个条件，才知道下一步该让助手做什么。</p>
    </section>
    <section id="atlas-next">
      <h2>下一次卡住，先读哪一章？</h2>
      <ol class="atlas-routes">${map.map(([title,a,b])=>`<li><strong>${title}</strong>
        <div>${[a,b].map(([i,t])=>ch(i,i+'　'+t)).join('')}</div></li>`).join('')}</ol>
    </section>`
  }
  function mount(host){
    for(const zone of host.querySelectorAll('[data-atlas-zone]')){
      const id=zone.dataset.atlasZone,[start,,op]=variants[id]
      const out=zone.querySelector('[data-atlas-body]'),whisper=zone.querySelector('[role=status]'),steps=[]
      let s=start()
      function process(e){
        const changing=e.type==='change',node=e.target.closest(changing?'select[data-atlas]':'button[data-atlas]')
        if(!node||!out.contains(node)||node.disabled)return
        const key=node.dataset.atlas,expanded=!!out.querySelector('details[open]')
        let focusKey='',message='',buttonOnly=false
        if(key==='reset'){s=start();steps.length=0;message='本节已重置。'}
        else if(key==='back'){
          if(!steps.length)return
          const b=steps.pop();s=b.s;focusKey=b.key;message='已撤销上一步。'
        }else{
          if(changing&&(node.selectedIndex<0||s[key]===node.value))return
          if(id==='sky'&&(key==='panel-'+s.panel||key===s.permission))return
          const before=s
          s=copy(before)
          if(key.startsWith('panel-'))op(s,'panel',key.slice(6))
          else op(s,key,node.value)
          if(JSON.stringify(s)===JSON.stringify(before)){s=before;return}
          steps.push({key,s:before})
          buttonOnly=changing||key.startsWith('panel-')||key==='wait'||key==='ship'
          if(buttonOnly){
            focusKey=key
            message='已选'+(changing?node.selectedOptions[0].textContent:node.textContent)+'。'
            if(key==='which')message+=what(s,s.which)+'。'
          }
        }
        featurePages.redraw(out,paint(id,s,steps.length>0),node)
        if(expanded&&key!=='reset'&&out.querySelector('details'))out.querySelector('details').open=true
        const find=k=>out.querySelector('[data-atlas="'+k+'"]:not(:disabled)')
        const result=out.querySelector('.atlas-say strong')
        const first=out.querySelector('button:not(:disabled),select')
        const next=key==='reset'?first:focusKey?find(focusKey)||first:result||find(key)||first
        whisper.textContent=message
        if(next!==host.ownerDocument.activeElement)next.focus({preventScroll:true})
        const box=next.getBoundingClientRect()
        if(next===result||box.top<112||box.bottom>window.innerHeight-32)next.scrollIntoView({block:'center',inline:'nearest'})
      }
      zone.addEventListener('click',process)
      zone.addEventListener('change',process)
    }
  }
  window.studyFeatures['0-0']={title:'接过一个写着「已同步」的资料目录',menu,render,mount}
})()
