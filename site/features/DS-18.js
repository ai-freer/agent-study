;(()=>{
  'use strict'
  const menu=[['experiment','蓝线高，谁先结束'],['dg-package','一次更新牵动几份'],['dg-memory','峰值和面积'],['dg-recover','训练让出算力'],['dg-observe','给星图排班']]
  const btn=(k,v,attrs='')=>`<button type="button" data-dg="${k}" ${attrs}>${v}</button>`
  const fire=(k,v,ok=true)=>btn(k,v,'class="ft-primary"'+(ok?'':' disabled'))
  const press=(k,v,on)=>btn(k,v,'aria-pressed="'+!!on+'"')
  const actions=(...items)=>'<div class="ft-actions">'+items.join('')+'</div>'
  const radio=(name,choices,value)=>actions(...Object.entries(choices).map(([k,v])=>press(name+'-'+k,v,k===value)))
  const pick=(key,title,choices,value)=>`<label class="dg18-pick"><span>${title}</span><select name="dg18-${key}" data-dg="${key}">${Object.entries(choices).map(([k,v])=>`<option value="${k}" ${k===value?'selected':''}>${v}</option>`).join('')}</select></label>`
  const hint=v=>'<p class="ft-note">'+v+'</p>'
  const src=(id,v)=>`<a href="#source/DS-18/${id}">${v}</a>`
  const refs=(...list)=>'<div class="ft-source dg18-refs">'+list.join('')+'</div>'
  const open=(i,v)=>`<button class="ft-text" type="button" data-exhibit="${i}" aria-haspopup="dialog">${v} ⤢</button>`
  const outcome=(s,h,t)=>{s.result={h,t}}
  const verdict=(s,id)=>s.result?`<div class="dg18-verdict"><strong tabindex="-1" aria-describedby="dg18-${id}-reason">${s.result.h}</strong><p id="dg18-${id}-reason">${s.result.t}</p></div>`:''
  const record=(s,title)=>s.notes.length?`<details><summary>${title} · ${s.notes.length}</summary><ol>${s.notes.map(v=>'<li>'+v+'</li>').join('')}</ol></details>`:''
  const roll=(s,line)=>s.notes.push(line.replace(/。$/,'')+'。'+s.result.h+' '+s.result.t)
  const sum=list=>list.reduce((x,y)=>x+y,0)
  // Windows into *the original plates*. All coordinates measured in the
  // same 1335 by 1887 reference plane, no digitised time series.
  const plate=(page,box,label,pointer=null)=>{
    const guide=!pointer?'':pointer.map(([x,y,y2])=>`<line x1="${x}" x2="${x}" y1="${y}" y2="${y2}" stroke="#fff" stroke-width="5"/>
      <line x1="${x}" x2="${x}" y1="${y}" y2="${y2}" stroke="#32334c" stroke-width="2.5" stroke-dasharray="7 5"/>
      <path d="M${x-7} ${y-5}h14l-7 9Z" fill="#32334c"/>`).join('')
    return `<svg viewBox="${box}" role="img" aria-label="${label}" class="dg18-crop">
       <image href="local-media/DS-18/p${String(page).padStart(2,'0')}.png" x="0" y="0" width="1335" height="1887" preserveAspectRatio="none"/>
       ${guide}</svg>`
  }
  const legend10=`<div class="dg18-key"><b>图 10</b><span>蓝 · 整包冷拉</span><span>红 · 按需</span><span>黄 · 已缓存</span></div>`
  const frames={
    '5':['红黄都在高位，蓝线刚上来。','冷拉的实线已经很高。','看同一时刻的三条虚线，起点后的写入才开始累积。','两组都在跑，挂载的 CPU 已经更高。'],
    '20':['蓝线刚过高点，红黄线已在下降。','蓝线仍接近每秒两万次。','蓝虚线已超过红黄两条。','红线 CPU 更高，写盘的红线却在下方。'],
    '35':['红黄线回到约零，蓝线还留有在运行的容器。','红黄线的写操作已接近零，蓝线还在波动。','实线接近零后，虚线保留了全部写入。','上下两张图的红线都还没有降下来。图 11 重新开始计时，红色在这里代表直接挂载层。'],
    '50':['红黄线已在零附近收住，蓝线还有一段很低的尾巴。','蓝线仍有零星写入。','按需约 700 GB，缓存约 600 GB，冷拉超过 1,600 GB。','挂载组已结束，逐份解包的工作还没做完。'],
    '80':['','','','逐份解包组（Tar）于约 79 分钟收尾，此时 CPU 与写盘吞吐曲线均已回落到零附近，完整时长与写盘对比见下方独立解读卡。']
  }
  const gauges={alive:'正在运行',rate:'每秒写几次',volume:'累计写多少',layers:'换成图 11'}
  const checks={blue:'冷拉先结束',red:'按需与缓存接近，都早于冷拉',unknown:'凭已留读数还不能排先后'}
  const batchInit=()=>({minute:'20',gauge:'alive',vote:'',seen:[],notes:[]})
  function batchAct(s,k){
    const [part,v]=k.split('-')
    s.result=null
    if(part==='pin'){
      s.vote=''
      const pt=s.minute+' / '+s.gauge
      if(!s.seen.includes(pt))s.seen.push(pt)
      else s.seen=s.seen.filter(x=>x!==pt)
      return
    }
    if(part==='vote'){
      s.vote=v
      const has=x=>s.seen.includes(x)
      const evidence=['35','50'].filter(m=>has(m+' / alive'))
      const cite='你留的图 10 第 '+evidence.join('、')+' 分钟，冷拉还有容器在跑，红黄两组已接近零。'
      if(!evidence.length){
        const why=[]
        if(!s.seen.length)why.push('现在还没有留读数。')
        if(s.seen.some(x=>x.endsWith('layers')))why.push('图 11 换了实验，蓝线代表逐份解包。')
        if(s.seen.some(x=>x.endsWith('rate')||x.endsWith('volume')))why.push('写操作停止后还可能继续计算。')
        if(s.seen.some(x=>x.endsWith('alive')))why.push('早期在跑的数量高，既可能启动快，也可能积压多。')
        const prompt=s.gauge==='alive'&&+s.minute>=35?'把眼前这张运行截面留作依据。':'回到“正在运行”，找较晚的截面留作依据。'
        outcome(s,v==='unknown'?'你保留了判断。':'你的读数还支撑不了这个结论。',why.join('')+' '+prompt)
      }else if(v==='red'){
        outcome(s,'再用完成记录核对。',cite+' §8.2 记载按需和缓存约 35 分钟结束，冷拉超过 60 分钟。作者给出的耗时之比为 1.71 倍。约数不能重算出更精确的倍率。')
      }else{
        outcome(s,v==='blue'?'这条依据支持不了冷拉先结束。':'你谨慎地保留了判断。',cite+(v==='blue'?'仍在运行的数目不能用作已经交付的数目。':'截面能看出哪组还在跑，单看归零不能排除任务被取消。打开下面的 §8.2 完成记录核实。'))
      }
      roll(s,'选“'+checks[v]+'”。留下 '+(s.seen.map(mark).join('、')||'零条依据'))
      return
    }else{
      s[part]=v
      if(part==='gauge'&&v!=='layers'&&s.minute==='80')s.minute='50'
    }
    s.vote=''
  }
  const mark=t=>{const [m,g]=t.split(' / ');return (g==='layers'?'图 11 · 挂载与解包':'图 10 · '+gauges[g])+' '+m+' 分'}
  function batchView(s){
    const n=+s.minute,at=s.gauge
    const pos=Object.keys(gauges).indexOf(at)
    const later=at==='layers',line11=409+6.69*n
    const art=at==='alive'?plate(22,'160 245 465 260','图 10 左侧的运行容器数。第 '+n+' 分钟附近，'+frames[s.minute][0],[[260.5+5.565*n,259,435]]):
       later?plate(22,'308 996 728 409','图 11 的 CPU 与写盘吞吐。挂载更早结束，CPU 峰值更高，写盘吞吐较低。',[[line11,1013,1152],[line11,1201,1341]]):
       plate(22,'645 230 535 271','图 10 右半，实线左轴是每秒写入次数，虚线右轴是累计 GB。',[[752+5.554*n,261,435]])
    const minuteKeys=later?['5','20','35','50','80']:['5','20','35','50']
    const cursors=minuteKeys.map(v=>press('minute-'+v,v+' 分',s.minute===v))
    const part=later?'图 11 · 上图 CPU，下图写盘 MB/s':at==='alive'?'左图 · 每节点运行中的容器数量':at==='rate'?'右图 · 读实线，左轴 IOPS':'右图 · 读虚线，右轴累计 GB'
    const moment=s.minute+' / '+at,seen=s.seen.includes(moment)
    const fig11Note=later?`<div class="dg18-slip dg18-fig11-note" data-dg-fig11-note><b>图 11 独立解读 · 工作区与工具包准备（§8.3，独立于图 10 投票）</b>
      <p>图 11 是独立于图 10 的第二组实验（用预录确定性工具调用替代模型生成），对比「逐沙箱解包 Tar（蓝线）」与「直接挂载 EROFS 只读层（红线）」的 CPU 与写盘吞吐。直接挂载 45 分钟完成，逐份解包约 79 分钟收尾（加速约 1.76 倍）；解包总写盘量约为挂载的 5.5 倍、峰值写盘吞吐约 3.4 倍。</p>
      <p>挂载组前段 CPU 峰值更高，是因为更多沙箱更早并行进入工具调用阶段，不能单凭这个峰反推纯准备阶段耗费更多 CPU。未点下方图 10 投票也可直接移动 5–80 分刻度阅读本图。</p></div>`:''
    return `<div class="dg18-lab" data-dg-frame="${at}">
      <p class="dg18-q">${later?'<b>图 11 · 直接挂载 vs 逐份解包（§8.3）</b>　独立于图 10 投票，可直接移动 5–80 分读线并看紧贴图面的独立说明。':'<b>图 10 里谁先结束？</b>　移动时间读线并留作依据，再在下方按图 10 读数判断。'}</p>
      ${actions(...cursors)}
      <figure>
        ${later?'<div class="dg18-key"><b>图 11</b><span>蓝 · 各自解包</span><span>红 · 直接挂载</span></div>':legend10}
        ${art}
        <figcaption>${part}。虚竖线是本站加的读数标记。</figcaption>
      </figure>
      <div data-dg-time><b>第 ${n} 分钟附近</b>　${frames[s.minute][pos]}</div>
      ${fig11Note}
      ${radio('gauge',gauges,at)}
      ${actions(press('pin',seen?'撤下这个读数':'留作依据',seen),open(9,'查看第 22 页'))}
      <div class="dg18-evidence"><b>已留</b>　${s.seen.length?'<ul>'+s.seen.map(t=>{const [m,g]=t.split(' / ');return '<li>'+mark(t)+' · '+frames[m][Object.keys(gauges).indexOf(g)]+'</li>'}).join('')+'</ul>':'尚无'}</div></div>
      <div class="dg18-vote-box" data-dg-fig10-vote>
        <p class="dg18-vote-head"><b>图 10 先猜投票</b>　仅判定图 10（8,192 容器）哪组先结束，与图 11 独立解读解耦。</p>
        ${actions(...Object.entries(checks).map(([k,v])=>press('vote-'+k,v,s.vote===k)))}
        ${verdict(s,'batch')}
      </div>
      ${record(s,'核对当时留的读数')}`
  }
const files={
    cpp:['C++',49,87],go:['Go',41,133],java:['Java',121,92],
    js:['JavaScript',96,42],py:['Python',60,60]
  }
  const fileBytes=k=>files[k][1]*files[k][2] // tenths of GB × tenths of percent, in 0.1 MB
  const inventory=[
    ['穹顶','A','JavaScript','T1'],
    ['拱门','A','Go','T1'],
    ['石桥','B','Java','T2'],
    ['河谷','B','C++','T1'],
    ['南楼','A','Python','T2']
  ]
  const packages={'A':'基础 A','B':'基础 B',T1:'工具 T1',T2:'工具 T2'}
  const guesses={js:'JavaScript 更大',py:'Python 更大',tie:'两者差不多'}
  const packInit=()=>({guess:'',selected:[],changed:['T1'],predFull:'',pred:'',notes:[]})
  const toggle=(list,key)=>list.includes(key)?list.filter(k=>k!==key):[...list,key]
  function packAct(s,k){
    const [part,id]=k.split('-')
    s.result=null
    if(part==='guess'){
      s.guess=id
      if(!s.selected.length)s.selected=['js','py']
      outcome(s,id==='js'?'先看比例容易错判，这次你判断对了。':'比例低不等于读得少。',
        'JavaScript 9.6 GB × 4.2% ≈ 0.403 GB，Python 6.0 GB × 6.0% ≈ 0.360 GB。JavaScript 比例更低，实际读到的文件体积反而更大，因为镜像分母大出 60%。下面已展开五种语言的估算体积，可以任意组合核对加权比例。')
      roll(s,'先猜「'+guesses[id]+'」')
      return
    }
    if(part==='sample')s.selected=toggle(s.selected,id)
    if(part==='patch'){s.changed=toggle(s.changed,id);s.predFull='';s.pred=''}
    if(part==='full')s.predFull=id
    if(part==='pred')s.pred=id
    if(part==='check'){
      const affected=inventory.filter(([,b,,t])=>s.changed.includes(b)||s.changed.includes(t))
      const picked=s.changed.map(x=>packages[x]).join('、')
      const delta=affected.length-s.changed.length
      const fullGuess=+s.predFull,layerGuess=+s.pred,rebuild=s.changed.length,verify=affected.length
      const fullOk=fullGuess===verify,layerOk=layerGuess===rebuild
      const lead=fullOk&&layerOk?'两项预判都对上了：整包需重建 '+verify+' 份，分层需重建 '+rebuild+' 层（仍要复核 '+verify+' 份工作区）。':
        fullOk?'整包份数对上了（'+verify+' 份），分层层数再核：实际只需重建 '+rebuild+' 层，仍要复核 '+verify+' 份工作区。':
        layerOk?'分层层数对上了（'+rebuild+' 层），整包份数再核：共有 '+verify+' 份工作区受影响须整套重建。':
        '两项预判都要再核：整包需重建 '+verify+' 份，分层只需重建 '+rebuild+' 层（仍要复核 '+verify+' 份工作区）。'
      outcome(s,lead,
        (delta?'按重建对象计，分层比整包少 '+delta+' 个。':'按件数相同。')+'更新 '+picked+'。受影响的工作区共 '+verify+' 份（'+affected.map(x=>x[0]).join('、')+'），每份最多计一次；受影响的工作区并没有随重建次数一起消失。')
      roll(s,picked+' · 预判整包 '+fullGuess+' 份 / 分层 '+layerGuess+' 份')
    }
  }
  function fileView(s){
    const keys=Object.keys(files).filter(k=>s.selected.includes(k))
    const r=sum(keys.map(k=>files[k][1])),v=sum(keys.map(fileBytes))
    // Round the integer 0.1 MB counts before formatting, including ties.
    const fmt=x=>(Math.round(x/10)/1000).toFixed(3)
    const ratio=r?(Math.round(v/r)/10).toFixed(1):''
    if(!s.guess){
      const preview=Object.entries(files).map(([,[name,size,part]])=>`<div><span><strong>${name}</strong></span><span>整份 ${(size/10).toFixed(1)} GB</span><span>运行时访问 ${(part/10).toFixed(1)}%</span></div>`).join('')
      return `<b>表 3 · 五种语言镜像大小与访问比例</b>
       ${hint('先不展示算好的体积。只看大小和比例，JavaScript（9.6 GB、4.2%）与 Python（6.0 GB、6.0%）哪一个实际读到的文件体积更大？')}
       <div class="dg18-preview">${preview}</div>
       ${actions(...Object.entries(guesses).map(([k,v])=>press('guess-'+k,v,false)))}
       ${open(7,'看原表和扇出曲线 · 第 13 页')}`
    }
    const rows=Object.entries(files).map(([k,[name,size,part]])=>{
      const x=part/10
      return btn('sample-'+k,`<span><strong>${name}</strong> · ${(size/10).toFixed(1)} GB</span><span>读了 ${x.toFixed(1)}%</span>
       <span class="dg18-imgline" aria-hidden="true"><i style="width:${100*size/121}%"><b style="width:${x}%"></b></i></span>
       <span>约 ${fmt(fileBytes(k))} GB</span><b>${keys.includes(k)?'✓ 已计入':'＋ 加入'}</b>`,'class="dg18-stock" aria-pressed="'+keys.includes(k)+'"')
    }).join('')
    let detail='挑两份看百分比和体积的顺序是否相同。'
    if(keys.length>=2){
      const higher=keys.find(k=>keys.some(q=>files[k][2]<files[q][2]&&fileBytes(k)>fileBytes(q)))
      const lower=keys.find(q=>higher&&files[higher][2]<files[q][2]&&fileBytes(higher)>fileBytes(q))
      if(higher)detail=files[higher][0]+' 的访问比例比 '+files[lower][0]+' 低，访问体积却更大。分母差在镜像本身。'
      else detail='当前几份的高低次序一致。换一份体积相差更大的试试。'
    }
    return `<b>表 3 · 每行各取一个样本</b>
     ${actions(...Object.entries(guesses).map(([k,v])=>press('guess-'+k,v,s.guess===k)))}
     ${verdict(s,'files')}
     ${hint('点一行加入或移出。长条是整份镜像，实心段是估算访问量，共用 12.1 GB 满格。')}
     <div class="dg18-catalog">${rows}</div>
     <div class="dg18-slip" data-dg-sum>${keys.length?`<b>${keys.length} 份合计 ${(r/10).toFixed(1)} GB，约访问 ${fmt(v)} GB</b>
      <p>合并后约 ${ratio}%，先求访问体积之和，再除以镜像总体积。${detail}</p>`:'尚未选择镜像，暂不计算比例。'}</div>
     ${hint('用论文已舍入的大小与比例相乘，体积保留三位小数。每份各用一次是课堂假设，文件访问量不能直接当网络下载量或写盘量。')}
     ${record(s,'核对先猜与组合')}${open(7,'看原表和扇出曲线 · 第 13 页')}`
  }
  function packView(s){
    const included=k=>s.changed.includes(k)
    const revealed=Boolean(s.result)
    const body=inventory.map(([title,b,language,t])=>{
      const d=[b,t].filter(included)
      const badge=revealed?(!d.length?'沿用':d.length===1?'换 '+d[0]:'两处都换'):'待核对'
      return `<li><span><b>${title}</b> · ${language}</span><span class="dg18-version">
        <i data-changed="${revealed&&included(b)}">${b}</i>＋<i data-changed="${revealed&&included(t)}">${t}</i></span>
        <strong${revealed?'':' data-pending="true"'}>${badge}</strong></li>`
    }).join('')
    return `<b>五组独立项目 · 这次改哪一层？</b>
      ${actions(...Object.entries(packages).map(([k,v])=>press('patch-'+k,v,included(k))))}
      <ul class="dg18-build">${body}</ul>
      ${s.changed.length?`<p class="dg18-q"><b>先预判 1</b>　若改用整包方案，这次需重建几份镜像？</p>
      ${actions(...['1','2','3','4','5'].map(n=>press('full-'+n,n+' 份',s.predFull===n)))}
      <p class="dg18-q"><b>先预判 2</b>　若按分层组合，这次只需重建几份层制品？</p>
      ${actions(...['1','2','3','4','5'].map(n=>press('pred-'+n,n+' 份',s.pred===n)))}`:''}
      ${actions(fire('check','核对重建与复核份数',!!(s.changed.length&&s.predFull&&s.pred)),open(5,'图 4 与图 5'))}
      ${s.changed.length?'':hint('没有变化，沿用全部制品。')}
      ${verdict(s,'pack')}${record(s,'对照几次更新')}`
  }
  // Synthetic minute buckets. Only the duplicate read-only pages are
  // shareable. FPR can return idle pages, not live or shared pages.
  const occupied=[2,4,3,1,2,1]
  const quiet=[0,0,1,3,2,3]
  const momentLabels=['开始','生成中','等候','停笔','修订','复查']
  const windowInit=()=>({share:false,give:false,minute:'2',reserve:'6',frozen:null})
  function tally(s){
    const values=occupied.map((n,i)=>[n,s.share?1:3,s.give?0:quiet[i]])
    const overall=values.map(sum)
    return {values,overall,total:sum(overall),peak:Math.max(...overall),over:overall.filter(n=>n>+s.reserve).length}
  }
  const variant=s=>s.share?s.give?'两者都用':'只合并重复页':s.give?'只交回空闲页':'最初安排'
  function memoryAct(s,k,v){
    if(k==='share'||k==='give')s[k]=!s[k]
    else if(k==='store')s.frozen={share:s.share,give:s.give}
    else if(k==='clear')s.frozen=null
    else if(k.startsWith('tick-'))s.minute=k.slice(5)
    else s[k]=v
  }
  const diff=(v,unit)=>v?'比上次'+(v>0?'多':'少')+Math.abs(v)+' '+unit:'与上次相同'
  function memory(s){
    const p=tally(s),q=s.frozen&&tally({...s.frozen,reserve:s.reserve})
    const i=+s.minute-1
    const t=+s.reserve
    const capLine=`<span class="dg18-capline" data-dg-cap="${t}" aria-hidden="true" style="bottom:calc(${t} * 1.56em - 0.08em)"></span>`
    const plot=p.values.map((ns,j)=>{
      const full=p.overall[j]
      const nodes=ns.flatMap((n,k)=>Array.from({length:n},()=>`<i data-dg-page="${k}">${['用','读','闲'][k]}</i>`)).join('')
      const name='第 '+(j+1)+' 分钟，'+momentLabels[j]+'。工作 '+ns[0]+'、只读 '+ns[1]+'、空闲 '+ns[2]+'，共 '+full+' 格'
      return btn('tick-'+(j+1),`<b>${full}${full>t?'↑':''}</b><span class="dg18-stem">${capLine}${nodes}</span><span>${j+1}</span>`,
       'class="dg18-min" aria-label="'+name+'" aria-pressed="'+(i===j)+'"')
    }).join('')
    const [work,shared,idle]=p.values[i]
    return `<b>六分钟 · 每格占用一个单位内存</b>
      ${actions(press('share','三份只读页合用一份',s.share),press('give','交回空闲页',s.give))}
      <figure class="dg18-grid">
        <div>${plot}</div>
        <figcaption>顶端是当分钟总占用，↑ 表示越过容量，横虚线对应当前 ${t} 格容量。底端是分钟。点一列查三种页。</figcaption>
      </figure>
      <p data-dg-cell><b>第 ${s.minute} 分 · ${momentLabels[i]}</b>　工作 ${work} + 只读 ${shared} + 空闲 ${idle} = ${work+shared+idle} 格，${work+shared+idle>t?'超出 '+(work+shared+idle-t)+' 格。':work+shared+idle===t?'刚好用满。':'还空 '+(t-work-shared-idle)+' 格。'}</p>
      ${pick('reserve','本机容量',{'4':'4 格','5':'5 格','6':'6 格','7':'7 格'},s.reserve)}
      <div class="dg18-slip" data-dg-numbers>
        <b>${variant(s)} · ${p.over?'有 '+p.over+' 分钟超出':'都能放下'}</b>
        <div class="dg18-compare">
          <div>峰值　<strong>${p.peak} 格</strong>${q?'<small>'+diff(p.peak-q.peak,'格')+'</small>':''}</div>
          <div>累计　<strong>${p.total} 格·分钟</strong>${q?'<small>'+diff(p.total-q.total,'格·分钟')+'</small>':''}</div>
        </div>
        ${q?`<p>在同一容量下重算上次的“${variant(s.frozen)}”。原来峰值 ${q.peak} 格，累计 ${q.total} 格·分钟，越界 ${q.over} 分钟。</p>`:''}
      </div>
      ${actions(btn('store',s.frozen?'用这一版作对照':'记下这一版作对照'),q?btn('clear','撤下对照'):'')}`
  }
  const conditions={base:'基线',pm:'共享映射',fpr:'只用 FPR',together:'同时用'}
  const memGoals={peak:'必须压低启动峰值内存',area:'重点压低整轮累计内存',both:'峰值和整轮累计都要压'}
  const cpuRooms={tight:'宿主机 CPU 余量紧（忌前几分钟短峰）',ok:'宿主机 CPU 余量充裕'}
  const stepCaps={'250':'250 ms 以内','280':'280 ms 以内','340':'340 ms 以内'}
  const scheds={none:'无保护',prio:'只降后台优先级',core:'降优先级 + 核心调度'}
  const fig12View={mem:'图 12 左 · 宿主机内存',cpu:'图 12 右 · 瞬时 CPU 峰'}
  const chessTimes={'10':[242,238,230],'20':[261,255,239],'30':[282,275,249],'40':[306,296,260],'50':[334,323,270]}
  // Error-bar upper bounds measured on p24.png Figure 13 (y-axis 0.20s–0.34s).
  const chessHigh={'10':[246,240,233],'20':[266,258,244],'30':[286,279,254],'40':[312,302,263],'50':[342,345,276]}
  const probeInit=()=>({goal:'area',headroom:'tight',load:'50',budget:'280',pane:'mem',arm:'',sched:'',noplan:false,notes:[]})
  function probeAct(s,k,v){
    if(k.startsWith('pane-')){s.pane=k.slice(5);return}
    s.result=null
    if(k==='noplan'){s.noplan=!s.noplan;if(s.noplan){s.arm='';s.sched=''}}
    else if(k.startsWith('arm-')){s.noplan=false;s.arm=k.slice(4)}
    else if(k.startsWith('sched-')){s.noplan=false;s.sched=k.slice(6)}
    else if(k==='eval'){
      const cap=+s.budget,tight=s.headroom==='tight'
      const minMs=chessTimes[s.load][2],minHi=chessHigh[s.load][2]
      const ref50=s.load==='50'?'50% 负载下正文给出无保护 +45.2%、加核心调度 +17.3%，只降优先级最多改善 3.4%（未单列该点值）。':'这一档为图 13 估读（无混部灰线约 230 ms），不能把 50% 负载的增幅照搬过来。'
      if(s.noplan){
        const memConflict=tight&&(s.goal==='peak'||s.goal==='both')
        const latConflict=minMs>cap
        const latBorder=minMs<=cap&&minHi>cap
        if(memConflict||latConflict){
          const parts=[]
          if(memConflict)parts.push('图 12 内存与 CPU 约束冲突：压低启动峰值须用共享映射，但右图前段瞬时 CPU 峰值会从 26.5% 冲到 41.4%（+14.9 个百分点），与 CPU 余量紧冲突，需放宽余量或改为仅压累计面积。')
          if(latConflict)parts.push(`${s.load}% 负载下即便启用「${scheds.core}」，图 13 估读均值仍约 ${minMs} ms（试验区间误差线上沿约 ${minHi} ms），已超过 ${cap} ms 上限，必须降低后台负载、放宽上限或取消混部。${ref50}`)
          outcome(s,'判断准确：当前前提无可行解，须先改前提。',parts.join(' '))
        }else if(latBorder){
          outcome(s,'当前并非绝对无解，但延迟落入压线须实测区间。',`${s.load}% 负载下「${scheds.core}」均值约 ${minMs} ms 仍在 ${cap} ms 内，但图 13 试验区间误差线上沿约 ${minHi} ms 已越过上限（误差线代表试验区间分布而非单步硬上限）。应选定对应策略并做本机实测，或进一步降载/放宽上限。${ref50}`)
        }else{
          outcome(s,'当前前提存在可行方案，不必直接判无解。',`图 12 与图 13 在当前条件下仍有可行组合（${s.load}% 负载下「${scheds.core}」均值约 ${minMs} ms、误差线上沿约 ${minHi} ms，落在 ${cap} ms 内；图 12 也有满足目标的内存方案）。请重新挑一组内存与调度策略核对。`)
        }
        roll(s,`${memGoals[s.goal]} / ${tight?'CPU 紧':'CPU 足'} / 负载 ${s.load}% / 上限 ${cap} ms → 判无解，需改前提`)
        return
      }
      const idx={none:0,prio:1,core:2}[s.sched]
      const ms=chessTimes[s.load][idx],hi=chessHigh[s.load][idx]
      const lowPeak=s.arm==='pm'||s.arm==='together'
      const lowArea=s.arm==='fpr'||s.arm==='together'
      const hasSpike=s.arm==='pm'||s.arm==='together'
      let memOk=false,memMsg=''
      if(s.goal==='peak'){
        if(tight){
          memMsg=lowPeak?'共享映射能把峰值宿主机内存比基线压低 40.2%，但图 12 右图瞬时 CPU 峰值会从 26.5% 冲到 41.4%（+14.9 个百分点），与 CPU 余量紧的条件冲突；须先实测本机前几分钟 CPU 余量。':
            '只用 FPR 或基线能避开共享映射的 CPU 短峰，但图 12 左图开头峰值变化不大，满足不了压低启动峰值的目标。当前两条约束存在取舍，四组方案无两全解。'
        }else{
          memOk=lowPeak
          memMsg=s.arm==='pm'?'命中内存约束。仅用共享映射峰值内存比基线低 40.2%，余量充裕时可承接 26.5%→41.4%（+14.9 个百分点）的前段 CPU 尖峰。':
            s.arm==='together'?'命中内存约束。合用兼压峰值与整体内存消耗，余量充裕时可承接前段 CPU 短峰；注意 40.2% 与 21.2% 口径不同，不能相加。':
            '未命中启动峰值目标。基线峰值约 4,000 GB（左图估读），只用 FPR 对峰值变化不大，压峰值需要共享映射。'
        }
      }else if(s.goal==='area'){
        if(tight){
          memOk=s.arm==='fpr'
          memMsg=s.arm==='fpr'?'命中内存与 CPU 约束。只用 FPR 让内存随时间累计用量比基线少 21.2%，且避开共享映射的 26.5%→41.4% 瞬时 CPU 尖峰（图里不能证明永远无尖峰，仍须实测）。':
            hasSpike?'图 12 右图显示含共享映射的方案会把瞬时 CPU 峰值从 26.5% 推到 41.4%（+14.9 个百分点），CPU 余量紧时作者建议先试只用 FPR。':
            '基线不回收空闲页，整轮累计内存面积最大，无法压低保留成本。'
        }else{
          memOk=lowArea||s.arm==='pm'
          memMsg=s.arm==='together'?'命中内存约束。合用整体内存消耗最低；注意 40.2%（峰值）和 21.2%（累计面积）不能相加。':
            s.arm==='fpr'?'命中内存约束。只用 FPR 累计内存比基线少 21.2%，峰值变化不大。':
            s.arm==='pm'?'可降低前半段内存（峰值 -40.2%），但原文未给出共享映射单独的累计面积精确降幅，且会抬高前段 CPU 峰值到 41.4%。':
            '基线不省累计内存，整段等待都会留占宿主机内存。'
        }
      }else{
        if(tight){
          memMsg=s.arm==='together'?'合用整体内存消耗最低，但共享映射把瞬时 CPU 峰值从 26.5% 推到 41.4%（+14.9 个百分点），与 CPU 余量紧冲突，需先放宽 CPU 约束或实测短峰。':
            '同时压峰值和累计面积需要合用，但 CPU 余量紧时共享映射的 26.5%→41.4% 短峰与约束冲突；单开 FPR 压面积（-21.2%）却几乎不动峰值，单开共享映射未给累计精确降幅。'
        }else{
          memOk=s.arm==='together'
          memMsg=s.arm==='together'?'命中双目标。合用兼压峰值与整体内存消耗（注意 40.2% 与 21.2% 口径不同，不能相加），余量充裕时可承接 26.5%→41.4% 前段短峰。':
            s.arm==='pm'?'仅用共享映射把峰值压低 40.2%，但未释放空闲页，原文未给累计面积精确降幅；双目标应合用。':
            s.arm==='fpr'?'只用 FPR 把累计内存压低 21.2%，但图 12 左图开头峰值变化不大；双目标应合用。':
            '基线既不压峰值也不省累计面积。'
        }
      }
      const latClean=hi<=cap
      const latEdge=ms<=cap&&hi>cap
      const latMsg=latClean?`${s.load}% 负载下「${scheds[s.sched]}」均值约 ${ms} ms、误差线上沿约 ${hi} ms，均落在 ${cap} ms 参考上限内（图 13 误差线代表试验区间分布而非单步硬上限，单步尾延迟仍须实测）。${ref50}`:
        latEdge?(s.sched!=='core'&&minHi<=cap?
          `${s.load}% 负载下「${scheds[s.sched]}」均值约 ${ms} ms 虽在 ${cap} ms 内，但原图误差线上沿约 ${hi} ms 已越过上限，属压线须实测。同负载改用「${scheds.core}」可将均值与上沿分别压回约 ${minMs} ms、${minHi} ms。${ref50}`:
          `${s.load}% 负载下「${scheds[s.sched]}」均值约 ${ms} ms 虽贴近 ${cap} ms，但原图误差线上沿约 ${hi} ms 已越过上限，不能直接判过，属压线须实测（或下调后台负载）。${ref50}`):
        minMs>cap?`${s.load}% 负载下即使「${scheds.core}」均值仍约 ${minMs} ms（上沿约 ${minHi} ms），超过 ${cap} ms 上限。这组条件不能靠调策略硬塞，必须降低后台负载或取消混部。${ref50}`:
        minHi>cap?`${s.load}% 负载下「${scheds[s.sched]}」均值约 ${ms} ms、误差线上沿约 ${hi} ms，超出 ${cap} ms 上限。同负载改用「${scheds.core}」均值约 ${minMs} ms，但误差线上沿约 ${minHi} ms 仍越过上限，属压线须实测。${ref50}`:
        `${s.load}% 负载下「${scheds[s.sched]}」均值约 ${ms} ms、误差线上沿约 ${hi} ms，超出 ${cap} ms 上限。同一负载改用「${scheds.core}」可压回约 ${minMs} ms（上沿约 ${minHi} ms）。${ref50}`
      const headline=memOk&&latClean?'这套选型在图 12 与图 13 试验区间内同时满足当前约束。':
        memOk&&latEdge?'内存约束已满足，前台延迟压线须实测。':
        !memOk&&latEdge?'内存或 CPU 余量约束未满足，前台延迟也属压线须实测。':
        !memOk&&!latClean?'内存与前台延迟两项都未满足当前约束。':
        !memOk?'内存或 CPU 余量约束未满足。':'前台延迟超出当前上限。'
      outcome(s,headline,memMsg+' '+latMsg)
      roll(s,`${memGoals[s.goal]} / ${s.headroom==='tight'?'CPU 紧':'CPU 足'} / 负载 ${s.load}% / 上限 ${cap} ms → 选 ${conditions[s.arm]} + ${scheds[s.sched]}`)
    }else{
      s[k]=v
      if(k==='goal'||k==='headroom'||k==='load'||k==='budget'){s.arm='';s.sched='';s.noplan=false}
    }
  }
  function probe(s){
    const v=chessTimes[s.load],hi=chessHigh[s.load],isCpu=s.pane==='cpu'
    const labels=['无保护','只降后台优先级','再加核心调度']
    const box=isCpu?'669 415 522 299':'150 415 495 299'
    return `<b>图 12 与图 13 · 按预算和余量选型</b>
      ${hint('先设定机房的内存目标、CPU 余量、后台负载与前台步时上限，再挑一组内存策略和调度保护，核对原图能否成立（含无解冲突场景）。')}
      <div class="dg18-pair">
        ${pick('goal','内存目标',memGoals,s.goal)}
        ${pick('headroom','宿主机 CPU 余量',cpuRooms,s.headroom)}
      </div>
      <div class="dg18-pair">
        ${pick('load','后台 CPU 负载（图 13）',Object.fromEntries(Object.keys(chessTimes).map(x=>[x,x+'%'])),s.load)}
        ${pick('budget','前台延迟参考上限',stepCaps,s.budget)}
      </div>
      ${radio('pane',fig12View,s.pane)}
      <figure>
        <div class="dg18-key">灰圆点 · 基线　蓝方块 · 共享映射　绿三角 · FPR　红菱形 · 合用</div>
        ${plate(23,box,isCpu?'四种配置最初几分钟的 CPU 有明显尖峰，此后接近。':'基线和 FPR 的前段内存较高，两条共享映射曲线较低。')}
        <figcaption>${isCpu?'右图横轴前 10 分钟展开，随后 40 分钟压缩，不能按纸面宽度估计总量。':'左图 0 到 50 分钟等距，纵轴为宿主机内存 GB。'} ${open(10,'对照图 12 原页 · 第 23 页')}</figcaption>
      </figure>
      <figure>
        ${plate(24,'301 185 748 351','图 13。灰色水平虚线为没有后台负载时约 230 毫秒，三条曲线随负载上升。',[[281.8+14.095*(+s.load),202,474]])}
        <figcaption>图 13 点位约数，纵轴从 0.20 秒起，误差线代表重复试验的区间分布而非单步硬上限（不保证单步尾延迟永不越线）。当前读线在 ${s.load}% 负载。${open(11,'查看图 13 · 第 24 页')}</figcaption>
      </figure>
      <dl class="dg18-latency">${v.map((n,j)=>`<div><dt>${['蓝圆点','绿三角','红方块'][j]} · ${labels[j]}</dt><dd>约 ${n} ms（上沿约 ${hi[j]} ms）</dd></div>`).join('')}</dl>
      <p class="dg18-q"><b>选择你的组合，或判定当前前提无解</b></p>
      ${radio('arm',conditions,s.arm)}
      ${radio('sched',scheds,s.sched)}
      ${actions(press('noplan','无解，须调整目标或放宽前置约束',s.noplan))}
      ${actions(fire('eval','按图 12 与图 13 核对选型',!!(s.noplan||(s.arm&&s.sched))))}
      ${verdict(s,'study')}${record(s,'核对不同约束下的选型')}`
  }
  const backends={
    fn:['FnCall','一批独立算术题，每题只要一次结果。','常驻的轻量环境，适合短小独立调用。'],
    co:['Container','保留同一个代码工作区，分几次核对改动。','容器保留工作区和进程，适合多轮工具交互。'],
    vm:['MicroVM','运行不受信代码与独立内核任务，既要兼容 Linux 又不能与宿主机共享内核。','提供独立内核隔离边界并保留 Linux 兼容性，启动和内存有额外代价。'],
    full:['Full VM','核对移动端完整操作系统里的字体与图形渲染。','依赖完整操作系统和图形能力，资源开销较高。']
  }
  const products=Object.fromEntries(Object.entries(backends).map(([k,[name]])=>[k,name]))
  const waitWindows={
    short:'短时等待（未超抢占窗口）',
    over:'超抢占等待窗（节点资源压力强收）'
  }
  const stopInit=()=>({case:'co',chosen:'',wait:'short',stage:'fit',alive:false,step:0,log:[],notes:[]})
  const status={fit:'尚未开始',busy:'轮到训练作业',off:'GPU 作业让出资源',back:'训练端已连回',fresh:'另起工作区',done:'处理完这次中断'}
  function stopAct(s,k,v){
    s.result=null
    const target=backends[s.case]
    const isVM=s.case==='vm'
    const save=t=>{s.log.push(t)}
    if(k==='case'||k==='another'){
      const notes=s.notes,wait=s.wait
      Object.assign(s,stopInit(),{case:k==='case'?v:s.case,wait,notes})
    }else if(k==='wait'){
      s.wait=v
      if(['back','fresh','done'].includes(s.stage)){
        s.stage='off';s.step=0;s.alive=true;s.log=s.log.slice(0,2)
        outcome(s,'已切换抢占等待条件。','当前条件为「'+waitWindows[s.wait]+'」。请重新选择暂停保留现场、留在原地等待或超过时间上限清理，观察第 8 步与资源占用分流。')
      }
    }else if(k.startsWith('engine-')){
      const proposal=k.slice(7);s.chosen=proposal
      if(proposal!==s.case){
        outcome(s,products[proposal]+' 常用在哪？',backends[proposal][2]+' 再看看委托里最特别的要求。表 1 列的是典型搭配，其他环境也可能做得到。')
      }else if(!['vm','co'].includes(s.case)){
        outcome(s,'这和表 1 的例子吻合。',target[2]+' §6.3 只分别描述容器和 microVM 的暂停细节。要练习中断，换到这两种任务之一。')
      }else{
        s.stage='busy';s.alive=true
        save(isVM?'第 8 步。独立客户机内核内文件已写到第 3 版，核对进程与客户机内存处于活跃态。':'第 8 步。容器工作区文件已写到第 3 版，核对进程与共享内核下的页缓存处于活跃态。')
        outcome(s,'用 '+target[0]+' 接下这项工作。',target[2]+' 本例已经写入一半，现在把训练资源让出来。')
      }
      roll(s,target[1]+' 选用 '+products[proposal])
    }else if(k==='preempt'){
      s.stage='off';save('训练作业被抢占，GPU 池释放算力，等待窗口开启。')
      outcome(s,'训练停在第 8 步。','工作进程与环境在训练资源池之外。当前条件为「'+waitWindows[s.wait]+'」，抢占等待窗口内须决定如何处置常驻内存与算力槽位。')
    }else if(k==='pause'||k==='hold'||k==='expire'){
      const isOver=s.wait==='over'
      const isShortHold=k==='hold'&&!isOver
      const isConflict=k==='hold'&&isOver
      s.step=k;s.alive=k==='pause'||isShortHold
      const text=k==='pause'?isVM?'已发 pause（'+waitWindows[s.wait]+'）：保存客户机执行状态与内存快照并停止原进程，宿主机内存与 vCPU 算力全数释放，仅留快照存储，避开抢占等待期的节点资源压力强收；但暂停并不免疫系统 TTL 到期清理，一旦超过作业 TTL 上限，实例同样会被清理，须凭外部检查点重开新环境（对应独立的超过时间上限清理路径）。':'已发 pause（'+waitWindows[s.wait]+'）：冻结原容器进程树并回收可释放空闲内存，仅保留容器元数据与共享内核侧状态，避开抢占等待期的节点资源压力强收；但暂停并不免疫系统 TTL 到期清理，一旦超过作业 TTL 上限，实例同样会被清理，须凭外部检查点重开新环境（对应独立的超过时间上限清理路径）。':
        isShortHold?(isVM?'短时等待（未超抢占窗口）下未发送 pause：MicroVM 在整段等待期保持运行态，客户机内存与预留 vCPU 槽位全程被锁住、未能释放给其他任务，也未落盘快照。':'短时等待（未超抢占窗口）下未发送 pause：容器在整段等待期保持运行态，宿主机内存与活跃计算槽位全程被锁住、未能释放给其他任务。'):
        isConflict?(isVM?'超抢占等待窗（节点资源压力强收）下原地不暂停：MicroVM 一直占着客户机内存与预留 vCPU 槽位且未落盘快照，超过抢占等待窗后触发节点资源压力强制回收（并非系统 TTL 到期清理），原进程被终止，第 8 步执行现场中断。':'超抢占等待窗（节点资源压力强收）下原地不暂停：容器一直占着宿主机内存与活跃槽位，超过抢占等待窗后触发节点资源压力强制回收（并非系统 TTL 到期清理），原容器进程被中止，第 8 步内存态与核对进程中断。'):
        '超过时间上限清理（系统 TTL 到期，暂停同样不免疫）：宿主机内存与算力全数释放，本例只另存过开工时的文件模板，须凭外部检查点重开新环境。'
      s.stage='back';save(text)
      if(isConflict){
        save('训练作业重新得到 GPU，连回任务控制端时检测到原环境因超抢占等待窗持续留占资源已被节点资源压力强制回收。')
        outcome(s,'等待期资源冲突，原环境已被强制回收。',text+' 现在去查原环境已无法直接续跑第 8 步，必须退回改用“暂停保留现场”，或从模板另开并核对已落盘工作区。')
      }else if(isShortHold){
        save('训练作业在抢占窗口内重新得到 GPU，连回任务控制端；原环境全程未释放内存与计算槽位。')
        outcome(s,'训练端在窗口内回来了，但等待期全程锁占资源。',text+' 原环境虽未触发强收，内存与计算槽位却整段被锁住；还要向原环境请求进度确认继续位置。')
      }else{
        save('训练作业重新得到 GPU，连回任务控制端。')
        outcome(s,'训练端回来了。',text+' 还要读一次现场才能确认恢复路径与继续位置。')
      }
    }else if(k==='reopen'){
      s.stage='done'
      const isShortHold=s.step==='hold'&&s.wait==='short'
      const isConflict=s.step==='hold'&&s.wait==='over'
      if(s.step==='pause'){
        const evidence=isVM?'已拉起新进程并读回内存与执行状态快照（非原进程实例），客户机工作区见到第 3 版，核对进程继续等原结果。':'原容器进程直接解冻（同一进程号、无需重拉快照），工作区见到第 3 版，核对进程仍在等原结果。'
        const trade=isVM?'等待期释放了宿主机内存与 vCPU 算力、避开抢占等待期的节点资源冲突强收，并换取独立内核边界，代价是快照落盘与恢复启动开销高于容器。但暂停并不免疫系统 TTL 到期清理：一旦超过作业 TTL 上限，实例同样会被清理，须凭外部检查点重开新环境（对应独立的超过时间上限清理路径）；外部结果仍须另查。':'等待期回收了可释放空闲内存并让出活跃计算槽位、避开抢占等待期的节点资源冲突强收，恢复路径更轻、无虚拟机快照落盘与重载开销，但隔离仍停留在共享内核层。但暂停并不免疫系统 TTL 到期清理：一旦超过作业 TTL 上限，实例同样会被清理，须凭外部检查点重开新环境（对应独立的超过时间上限清理路径）；外部结果仍须另查。'
        save(evidence)
        outcome(s,isVM?'可以接着第 8 步核对（MicroVM 读快照重拉）。':'可以接着第 8 步核对（容器直接解冻原进程）。',evidence+' '+trade)
      }else if(isShortHold){
        const evidence=isVM?'原 MicroVM 进程仍在运行（未停机也未读快照重拉），客户机工作区见到第 3 版，核对进程仍在等原结果。':'原容器进程一直在线运行（未冻结也无需解冻），工作区见到第 3 版，核对进程仍在等原结果。'
        const trade=isVM?'短时等待虽允许直接续跑第 8 步，但整段等待期客户机内存与预留 vCPU 槽位持续被锁住、未能释放给其他任务；对比“暂停保留现场”，MicroVM 暂停会落盘快照并停止原进程以释放宿主机内存与 vCPU 算力（恢复须拉起新进程读快照、保留独立内核边界）。若等待超窗则会转为强收阻断；外部结果仍须另查。':'短时等待虽允许直接续跑第 8 步，但整段等待期宿主机内存与活跃计算槽位持续被锁住、未能释放给其他任务；对比“暂停保留现场”，容器暂停会先冻结进程树并回收可释放空闲内存，恢复时直接解冻原进程继续跑（共享内核隔离）。若等待超窗则会转为强收阻断；外部结果仍须另查。'
        save(evidence)
        outcome(s,isVM?'可以接着第 8 步核对（MicroVM 短等原地续跑，但等待期全程锁占内存与 vCPU 槽位）。':'可以接着第 8 步核对（容器短等原地续跑，但等待期全程锁占内存与计算槽位）。',evidence+' '+trade)
      }else if(isConflict){
        const evidence=isVM?'原 MicroVM 因原地不暂停、一直占着客户机内存与预留 vCPU 槽位且未做快照，超过抢占等待窗后已被节点资源压力强制回收（并非系统 TTL 到期清理），找不到第 3 版内存态与当时的进程。':'原容器因原地不暂停、一直占着宿主机内存与活跃槽位，超过抢占等待窗后已被节点资源压力强制回收（并非系统 TTL 到期清理），找不到第 3 版内存态与当时的进程。'
        save(evidence)
        outcome(s,'等待期资源冲突，原现场已被强制回收而无法直接续跑。',evidence+' 对比“暂停保留现场”，原地不暂停超过抢占等待窗既未释放节点内存与槽位又触发资源压力强收；请退回改用暂停保留现场（仅在作业 TTL 上限内有效），或另开模板后核对外部检查点与已落盘工作区再决定重做范围。')
      }else{
        const evidence='原工作环境已按寿命回收，找不到第 3 版和当时的进程。'
        save(evidence)
        outcome(s,'没有足够证据直接续做。',evidence+' 外部结果仍须另查。')
      }
      roll(s,target[0]+'（'+waitWindows[s.wait]+'）。'+s.log.join(' '))
    }else if(k==='new'){
      s.stage='fresh';save('从开工模板另开一份。只有第 1 版，进程为空。')
      const isShortHold=s.step==='hold'&&s.wait==='short'
      const isConflict=s.step==='hold'&&s.wait==='over'
      const newMsg=isShortHold?'原环境在短时等待窗口内仍存活且持续锁占内存与计算槽位，新模板只有开工时的第 1 版。可以回到原环境查进度继续第 8 步。':
        s.alive?'另起环境不改动原来的现场。可以回去读原件。':
        isConflict?'原环境因原地不暂停超过抢占等待窗、在节点资源压力下已被强制回收（并非 TTL 到期清理），新模板只有开工时的第 1 版。可回查原环境强收记录，核对外部检查点与已落盘产物后再重做，或退回改用“暂停保留现场”。':
        '本例没有另存中间结果。要查清已完成的工作再决定重做范围。'
      outcome(s,'这份模板没有第 8 步。',newMsg)
      roll(s,target[0]+'（'+waitWindows[s.wait]+'）。'+s.log.join(' '))
    }
  }
  function stopView(s){
    const stage=s.stage
    const isVM=s.case==='vm'
    const isShortHold=s.step==='hold'&&s.wait==='short'
    const isConflict=s.step==='hold'&&s.wait==='over'
    const slipState=isConflict?' data-dg-state="conflict"':isShortHold?' data-dg-state="locked"':''
    const waitCost={
      pause:isVM?'等待期与恢复状态 · 原进程已停，宿主机内存与 vCPU 算力已释放，仅留快照存储，可避开抢占等待期的节点资源冲突强收；但暂停并不免疫系统 TTL 到期清理，一旦超过作业 TTL 上限实例同样会被清理，届时须凭外部检查点重开新环境（对应独立的超过时间上限清理路径）。恢复须拉起新进程并载入内存/执行快照，换取独立内核强隔离但快照读写与恢复代价高于容器。':
        '等待期与恢复状态 · 进程冻结不占活跃算力，可释放空闲内存已回收，仅保留容器状态，可避开抢占等待期的节点资源冲突强收；但暂停并不免疫系统 TTL 到期清理，一旦超过作业 TTL 上限实例同样会被清理，届时须凭外部检查点重开新环境（对应独立的超过时间上限清理路径）。恢复直接解冻原容器进程，无虚拟机快照读写开销，但隔离停留在共享内核层。',
      hold:isShortHold?(isVM?'等待期与锁占代价 · 短时等待未超抢占窗口，第 8 步仍可原地续跑，但整段等待期客户机内存与预留 vCPU 槽位全程被锁住、未能释放给其他任务（未落盘快照，区别于暂停释放）。':
        '等待期与锁占代价 · 短时等待未超抢占窗口，第 8 步仍可原地续跑，但整段等待期宿主机内存与活跃计算槽位全程被锁住、未能释放给其他任务（区别于暂停冻结与空闲内存回收）。'):
        (isVM?'等待期与冲突后果 · 超抢占等待窗（节点资源压力强收）下原地不暂停且未落盘快照，MicroVM 一直占着客户机内存与预留 vCPU 槽位超过抢占等待窗后遭节点资源压力强制回收（并非系统 TTL 到期清理），第 8 步现场中断（须退回改用暂停保现场或另开模板核对工作区）。':
        '等待期与冲突后果 · 超抢占等待窗（节点资源压力强收）下原地不暂停，容器一直占着宿主机内存与活跃槽位超过抢占等待窗后遭节点资源压力强制回收（并非系统 TTL 到期清理），第 8 步现场中断（须退回改用暂停保现场或另开模板核对工作区）。'),
      expire:'等待期与回收状态 · 超过时间上限清理（系统 TTL 到期，暂停同样不免疫），全数释放宿主机内存与算力，第 8 步现场与进程同步丢失，须凭外部检查点重开新环境。'
    }
    const metrics=s.step===''||!s.step?'':(()=>{
      const rows=s.step==='pause'?[
        ['等待期内存',isVM?'宿主机内存全数释放，仅留快照存储':'可释放空闲内存已回收（memory.reclaim + swap）'],
        ['等待期计算槽位',isVM?'Firecracker 进程已停，vCPU 槽位已释放':'进程树冻结（docker pause），不占活跃算力'],
        ['第 8 步与恢复',isVM?'可续跑 · 启新进程读回快照（独立内核隔离）':'可续跑 · 直接解冻原进程（共享内核，路径更轻）'],
        ['TTL 到期边界','不免疫系统 TTL 到期清理 · 超过作业 TTL 上限实例同样会被清理，须凭外部检查点重开（见超过时间上限清理路径）']
      ]:isShortHold?[
        ['等待期内存',isVM?'客户机内存全程锁占，未能释放给其他任务':'宿主机内存全程锁占，未能释放给其他任务'],
        ['等待期计算槽位',isVM?'预留 vCPU 槽位全程锁住，未能让出':'活跃计算槽位全程锁住，未能让出'],
        ['第 8 步与恢复',isVM?'可续跑 · 原客户机一直在跑（无暂停释放，超窗即转强收）':'可续跑 · 原容器一直在跑（无暂停释放，超窗即转强收）']
      ]:isConflict?[
        ['等待期内存','原地不暂停持续占着节点内存，超抢占等待窗后被资源压力强收（非 TTL 回收）'],
        ['等待期计算槽位',isVM?'持续留占 vCPU 槽位，超抢占等待窗后遭节点资源压力强收终止':'持续留占活跃槽位，超抢占等待窗后遭节点资源压力强收终止'],
        ['第 8 步与恢复','强收阻断 · 无法直接续跑，须改用暂停或另开核对']
      ]:[
        ['等待期内存','超过时间上限清理（系统 TTL 到期），全数释放'],
        ['等待期计算槽位','进程终止，算力槽位全数释放'],
        ['第 8 步与恢复','已丢失 · 仅剩开工第 1 版模板，须凭外部检查点重开']
      ]
      return '<dl class="dg18-metrics" data-dg-metrics>'+rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')+'</dl>'
    })()
    const stateText=stage==='fit'?'选一种在表 1 里最合适的环境。':
      stage==='busy'?`${products[s.case]} · ${status[stage]}（${isVM?'独立客户机内核运行中':'共享内核容器运行中'}）`:
      stage==='off'?`${products[s.case]} · ${status[stage]} · ${waitWindows[s.wait]}`:
      stage==='back'?`${products[s.case]} · ${s.step==='pause'?(isVM?'原进程已停 · 仅留快照存储':'原进程已冻结 · 等待解冻'):isShortHold?'短等窗口内仍存活 · 内存与槽位全程锁占':isConflict?'等待期资源冲突 · 原环境已被强收':'TTL 到期已回收'}`:
      stage==='fresh'?`${products[s.case]} · ${status[stage]}（仅第 1 版）`:
      `${products[s.case]} · ${s.step==='pause'?(isVM?'新进程读回快照续跑第 8 步':'原容器进程解冻续跑第 8 步'):isShortHold?'短等原地续跑第 8 步 · 等待期内存与槽位未释放':isConflict?'强收阻断 · 须改用暂停或另开重核':'已回收 · 无法直接续做'}`
    const buttons=stage==='fit'?radio('engine',products,s.chosen):stage==='busy'?actions(fire('preempt','模拟一次抢占')):
      stage==='off'?actions(btn('pause','暂停保留现场'),btn('hold','留在原地等待'),btn('expire','超过时间上限清理')):
      stage==='back'?actions(fire('reopen',isConflict?'查原环境强收状态':'向原环境请求进度'),btn('new','从模板另开')):
      stage==='fresh'&&s.step!=='expire'?actions(btn('reopen',isConflict?'回查原环境强收记录':'回到原环境查进度')):''
    return `<div class="dg18-pair">${pick('case','换一份委托',{fn:'独立算术批测',co:'多轮代码改测',vm:'不受信代码与内核隔离',full:'移动端图形核对'},s.case)}${pick('wait','抢占等待条件',waitWindows,s.wait)}</div>
      <div class="dg18-slip"${slipState}><b>${backends[s.case][1]}</b>
       <div>${stateText}</div>
       ${s.step?`<p data-dg-cost>${waitCost[s.step]}</p>`:''}${metrics}</div>
      ${buttons}
      ${verdict(s,'stop')}
      ${s.log.length?'<ol class="dg18-log">'+s.log.map(t=>'<li>'+t+'</li>').join('')+'</ol>':''}
      ${stage!=='fit'?actions(btn('another','同一份委托再试')):''}
      ${record(s,'环境选择和继续位置')}`
  }
// The reader annotates an independent set of measurements by minute.
  // A citation to the first minute does not justify a cumulative total.
  const planNames={a:'甲 · 集中合成',b:'乙 · 顺次合成'}
  const plans={a:[8,2,2,2],b:[5,5,4,3]}
  const limits={6:'小机 · 6 GB',9:'大机 · 9 GB'}
  const held={clear:'校准文件已释放',keep:'前两分钟各多 1 GB'}
  const budgets={a:'交给甲',b:'交给乙',none:'两份都先退回'}
  const annotate={peak:'某一分钟放不下',total:'整轮用量超过配额',cheaper:'两份都合格，选总用量少的',separate:'两份分别卡在不同限制'}
  const flipRules={
    capOnly:'只有把机器容量调到另一档（6 GB ↔ 9 GB）才会改判',
    holdOnly:'只有改变前两分钟旧校准是否留占（释放 ↔ 留占）才会改判',
    eitherChange:'把机器容量调到另一档，或改变旧校准是否留占，任改一项都会改判',
    bothNeeded:'必须同时改变机器容量与旧校准留占状态，才会改判',
    neverFlip:'改机器容量或改旧校准留占状态，都不会改变本次结论'
  }
  const skyInit=()=>({machine:'6',hold:'clear',minute:'1',marked:[],choice:'',basis:'',flip:'',notes:[]})
  function skyRows(s){
    return Object.entries(plans).map(([k,base])=>{
      const cells=base.map((v,i)=>v+(i<2&&s.hold==='keep'?1:0))
      const total=sum(cells),peak=Math.max(...cells)
      return {k,cells,total,peak,ok:total<=18&&peak<=+s.machine}
    })
  }
  function skyAct(s,k,v){
    s.result=null
    if(k==='machine'||k==='hold'){
      s[k]=v
      s.choice=s.basis=s.flip='';s.marked=[]
    }else if(k.startsWith('stamp-')){
      s.marked=toggle(s.marked,k.slice(6))
    }else if(k.startsWith('choice-'))s.choice=k.slice(7)
    else if(k==='submit'){
      const [a,b]=skyRows(s),use=[a,b].filter(x=>x.ok)
      const candidate=use.sort((x,y)=>x.total-y.total)[0]
      const expected=candidate?.k||'none'
      const right=use.length===2?'cheaper':use.length===0?'separate':a.ok?'total':'peak'
      const rightFlip=s.machine==='6'?'eitherChange':'capOnly'
      const counts=[a,b].map(({k,total,peak})=>planNames[k][0]+' 最高 '+peak+' GB，整轮 '+total+' GB·分').join('。')
      const selected=s.choice==='a'?a:s.choice==='b'?b:null
      const text=selected?selected.peak>+s.machine?'第 1 分钟就放不下你选的任务。':
        selected.total>18?'每分钟可以启动，整轮却会超过配额。':
        expected!==s.choice?'能跑。再核另一份能否用得更少。':'这一份可以排入。':
        expected==='none'?'两份都暂留。':'两份全退会错过现在能跑的安排。'
      const hasReq=s.marked.includes('1')&&s.marked.includes('sum')
      const exactMarks=hasReq&&s.marked.length===2
      const good=s.choice===expected&&s.basis===right&&s.flip===rightFlip&&exactMarks
      let basisHint=''
      if(s.basis!==right){
        if(s.basis==='cheaper')basisHint='这两份并没有都合格，还轮不到只比总用量。'+(right==='total'?'乙整轮超过 18 GB·分配额，已经被淘汰。':right==='peak'?'甲第 1 分钟超过整机容量，已经放不下。':'两份分别卡在不同限制，目前都不能直接排入。')
        else if(s.basis==='separate')basisHint='这次并没有两份同时越线，至少有一份两项都合格，先核对能跑的那一份。'
        else if(s.basis==='peak')basisHint=right==='total'?'单看每分钟容量还不够解释这次结果：两份每分钟都放得下，实际拦住乙的是整轮 18 GB·分配额。':right==='cheaper'?'两份每分钟都放得下且未超配额，应按整轮总用量更少者排入。':'甲确实卡在第 1 分钟峰值，但乙每分钟放得下，拦住乙的是整轮配额。'
        else basisHint=right==='peak'?'单看整轮配额还不够解释这次结果：甲整轮用量反而更少，实际拦住甲的是第 1 分钟峰值容量。':right==='cheaper'?'两份都没有超过整轮 18 GB·分上限，应在合格方案里选总用量更少的。':'乙确实卡在整轮配额，但甲未超配额，拦住甲的是第 1 分钟峰值。'
      }
      const flipHint=s.flip===rightFlip?'':
        s.flip==='neverFlip'?'再核改判条件：当前排班严格依赖机器容量与旧校准占用，改动边界条件会直接改变可执行集合与排班结论。':
        s.flip==='bothNeeded'?'再核改判条件：不必同时改动两项，单改其中一项关键条件就足以改变本次排班结论。':
        s.flip==='holdOnly'?'再核改判条件：单把机器容量调到另一档（6 GB ↔ 9 GB）就会直接改变甲是否越过第 1 分钟峰值，从而改判。':
        rightFlip==='eitherChange'?(s.hold==='clear'?
          '再核改判条件：在 6 GB 小机下未留旧校准时，升到 9 GB 会解开甲的峰值限制使结论改判，而改留旧校准又会让乙超 18 GB·分配额而改判，两项任改其一都会改判。':
          '再核改判条件：当前两份分别卡在峰值与配额不同限制上，升到 9 GB 解开甲的峰值、释放旧校准解开乙的配额，两项任改其一都会改判。'):
        (s.hold==='clear'?
          '再核改判条件：在 9 GB 大机下未留旧校准时，单把旧校准改为留占后甲第 1 分钟升至 9 GB 仍合格、乙超配额，结论不变；只有降到 6 GB 小机才会改判。':
          '再核改判条件：在 9 GB 大机下留占旧校准时，单把旧校准改为释放虽让乙合格，但乙累计仍高于甲，结论不变；只有降到 6 GB 小机才会改判。')
      const issues=[]
      if(!hasReq)issues.push('核对行：你需要同时留下整轮用量和包含最高占用的那一分钟。')
      else if(!exactMarks)issues.push(s.marked.includes('2')&&s.marked.length===3?'核对行：乙在第 1、2 分钟峰值并列，只保留同时覆盖甲乙峰值的第 1 分钟与整轮合计两行即可，无需再勾第 2 分钟。':'核对行：只勾能直接支撑判定的两行（第 1 分钟峰值与整轮合计），不要把无关分钟一并勾上充数。')
      if(s.choice!==expected)issues.push('排班选择：'+text+(s.basis===right?'这份安排和你写的理由还对不上。':''))
      if(s.basis!==right)issues.push('判定依据：'+basisHint)
      if(s.flip!==rightFlip)issues.push(flipHint)
      if(good){
        const passDetail=right==='separate'?'给甲换一台能容下 9 GB 的机器可以解除峰值限制，单给乙换机却补不了整轮配额。':
          right==='cheaper'?'甲的最高点更高，累计用量却较少。两份都装得下时，才轮到比较累计。':
          right==='peak'?'甲的累计用量虽少，仍越过小机上限。如果再保留旧校准，记得把两分钟追加入账。':
          '乙的累计用量越线。取消旧校准会让乙也能排入，但还要照原要求比较总用量。'
        outcome(s,'可以交给值班人复核。',text+' '+passDetail+' '+counts+'。')
      }else{
        const prefix=s.choice===expected?text+' ':''
        const head=issues.length===1?'排班单还缺一处核对。':`排班单还有 ${issues.length} 处待改项。`
        const body=issues.length===1?issues[0]:issues.map((item,idx)=>`（${idx+1}）${item}`).join(' ')
        outcome(s,head,prefix+body+' '+counts+'。')
      }
      roll(s,limits[s.machine]+'，'+held[s.hold]+'。选“'+budgets[s.choice]+'”，理由是“'+annotate[s.basis]+'”，改判条件“'+flipRules[s.flip]+'”。标出 '+(s.marked.map(k=>k==='sum'?'合计':k+' 分').join('、')||'无'))
    }else s[k]=v
  }
  function skyView(s){
    const [a,b]=skyRows(s)
    const column=(k,h,l,r)=>btn('stamp-'+k,`<span>${s.marked.includes(k)?'✓ ':''}${h}</span><b>${l}</b><b>${r}</b>`,
        `class="dg18-mark" aria-label="${h}，甲 ${l}，乙 ${r}" aria-pressed="${s.marked.includes(k)}"`)
    return `<div class="dg18-pair">${pick('machine','整机容量',limits,s.machine)}${pick('hold','同时保留的旧校准',held,s.hold)}</div>
      <div class="dg18-schedule">
       <div><span>留下依据</span><span>甲</span><span>乙</span></div>
       ${a.cells.map((n,i)=>column(String(i+1),'第 '+(i+1)+' 分',n,b.cells[i])).join('')}
       ${column('sum','整轮',a.total,b.total)}
      </div>
      ${hint('逐分钟读 GB，末行读 GB·分。上表已经加上这次选的旧校准。按行留下交接时要指给别人看的读数。')}
      ${radio('choice',budgets,s.choice)}
      ${pick('basis','按什么作决定',{'':'还未填写',...annotate},s.basis)}
      ${pick('flip','什么条件变化会改判这份排班',{'':'还未填写',...flipRules},s.flip)}
      ${actions(fire('submit','交出本轮排班',!!(s.choice&&s.basis&&s.flip)))}
      ${verdict(s,'sky')}${record(s,'核对条件改变前的排班')}`
  }
  const lessons={
    batch:[batchInit,batchView,batchAct,'重读原图'],
    files:[packInit,fileView,packAct,'还原样本'],
    packs:[packInit,packView,packAct,'还原版本'],
    mem:[windowInit,memory,memoryAct,'重排内存'],
    study:[probeInit,probe,probeAct,'还原两图'],
    stop:[stopInit,stopView,stopAct,'重开委托'],
    sky:[skyInit,skyView,skyAct,'清空排班']
  }
  function paint(name,s,back){
    const [,view,,title]=lessons[name]
    return view(s)+`<div class="dg18-reset">${btn('undo','退回一步',back?'':'disabled')}${btn('reset',title,'class="ft-reset"')}</div>`
  }
  const sandbox=name=>`<div class="ft-plate dg18-kit">
    <div data-dg-kit="${name}">${paint(name,lessons[name][0](),false)}</div>
    <span class="dg18-speak" role="status" aria-atomic="true"></span>
  </div>`
  function render(){
    return `<section id="experiment">
      <h2>蓝线还在上面，谁先结束？</h2>
      <p class="ft-intro">一起调起 8,192 个容器。到第 20 分钟，整包下载的蓝线高于按需读取的红线。能直接说蓝色这组做得快吗？</p>
      <p>DeepSeek 在独立的十台机器上跑了这批工作。Docker 冷拉要先把镜像拉全、展开。全缓存提前把所需层放到本地。EROFS 按需读取，把只读层挂上，要用某块数据时再去共享存储 3FS 取。</p>
      ${sandbox('batch')}
      <details class="dg18-check"><summary>用 §8.2 的完成记录核对判断</summary>
        <p>按需与全缓存大约 35 分钟结束，冷拉超过 60 分钟。左侧的低位，可能表示还没有启动，也可能已经跑完，取决于它前面走过哪段路。</p>
        <p>右图实线量每秒写几次，虚线看累计写入多少 GB。按需最后写了约 700 GB，比冷拉的每节点超过 1,600 GB 少约 57%。缓存组约 600 GB，本就比按需更低。图中的数字不能直接改写成整集群的节省额。</p>
      </details>
      <p>8,192 个容器这次，作者说各组 CPU 和内存用量差别很小，所以图 10 没有画这两项。</p>
      <h3>同一页下面的图，另跑了一次</h3>
      <p>图 11 是独立于图 10 的 §8.3 实验，改用预录确定性工具调用，对比「直接挂载 EROFS 只读层」与「逐沙箱解包 Tar」在工作区与工具包准备阶段的 CPU 和写盘表现。在上方切到“换成图 11”后，完整数字解读与 5–80 分刻度会紧贴图面展示，无需先做图 10 投票。</p>
      <details class="dg18-check dg18-check-11"><summary>用 §8.3 的图 11 记录核对挂载与解包机制</summary>
        <p>完整耗时与写盘倍率见上方切到“换成图 11”后的独立解读卡。核对本图机制可抓两条线索：直接挂载省去逐沙箱解包复制，从而同时压低累计写盘量与峰值写盘吞吐；挂载组前段 CPU 峰值更高，是因更多任务提早并行进入工具调用阶段，单看这个峰不能反推纯准备阶段多花或少花了多少 CPU。</p>
      </details>
      ${refs(src('s3-1','四项独立实验'),src('s3-2','按图号回查原页'))}
    </section>
    <section id="dg-package">
      <h2>镜像读得少，搬得就少吗？</h2>
      <p>容器启动前，镜像像一套备齐的材料。原文表 3 记了五种语言各自的大小和运行时访问比例。先比 JavaScript 和 Python，哪一个实际读到的内容更多？</p>
      ${sandbox('files')}
      <p>访问比例只能告诉你工作实际碰过哪些文件数据。完整下载与提前缓存都可能搬来远比这更多的内容。图 8 还统计同一任务中有几个沙箱复用同一镜像。容器中位数 3，microVM 为 1。换成所有任务都用同一份材料的环境，提前备好就可能很合算。</p>
      <h3>同一份工具包改了，哪些要重做？</h3>
      <p>下面另设五个项目，A、B 是基础环境，T1、T2 是共用工具。试着一起更新 A 和 T1。整包发布要重建几套？各自发版要重建几层？</p>
      ${sandbox('packs')}
      <p>论文表 2 中一周就有超过十万份容器工作区，这里的五行只为说明组合关系。把构建对象拆成独立层，可以缩减重复构建，却不会消除受影响工作区的兼容复核。</p>
      <details class="dg18-check dg18-check-pack"><summary>用图 4 核对整包与分层的取舍</summary>
        <p>打成整包时，每个含变更组件的组合都要整套重建；分层发布只需重建变更的层制品，但所有依赖这些层的工作区仍须逐份验证能否配合。</p>
      </details>
      ${refs(src('s2-2','回看分层与访问机制'),src('s6','换存储时还要量什么'))}
    </section>
    <section id="dg-memory">
      <h2>同样交还三页，能救最挤的那一分钟吗？</h2>
      <p>训练中的 Agent 大部分时间在等。按图 5，约九成容器和 microVM 的平均 CPU 用量不超过各自申请值的 5%。但图 7 里两类环境的 p99 存活时间都过了三小时。执行间歇里，内存仍可能被占用。</p>
      <p>先记下这一版，再“交回空闲页”。对照最高的一分钟和整段的格数。再让三份只读页合用一份。</p>
      <p class="ft-note">课堂数据。每格代表一个单位内存，保留一分钟算一格·分钟。每列是当分钟所需的量，超过容量的部分也画出来，便于看出缺口。这里只模拟重复和空闲两类页面。</p>
      ${sandbox('mem')}
      <p>“交回空闲页”要等页面空闲才能起作用。“合用一份”在同时有多个副本时就能省。一个可以改变面积而几乎不动最高点，另一个可能在启动高峰就有用。</p>
      <h3>再去看真实的四组曲线</h3>
      <p>原件 §8.4 的物理量是 GB。共享映射用 virtio-pmem 和 DAX 减少宿主机与客户机之间的重复缓存。FPR 让客户机把空闲页交还宿主机。下面读原始图面与正文，不把上面六分钟的比例代进去。</p>
      ${sandbox('study')}
      <p>后台只改优先级，仍可能在同一个物理核心上和棋局争资源。再做核心调度，单步等待仍会受频率、内存带宽和缓存影响。换一类任务，请重新测它能容忍的延迟。</p>
      ${refs(src('s3-1','四组配置和棋局延迟'),src('s9-2','怎样设计下一轮测量'))}
    </section>
    <section id="dg-recover">
      <h2>让出训练资源，工作接得上吗？</h2>
      <p>在第 8 步，文件改过了，进程还在等核对。用表 1 先挑一个环境，再尝试三种处置。开工时的模板和中断时的现场，能恢复到同一步吗？</p>
      <figure class="dg18-standalone">${plate(5,'149 183 1045 371','表 1 原图，四类后端适合的工作不同。圆点表示各项需求或开销的相对程度。')}<figcaption>圆点给相对程度，各行含义不同。${open(1,'读表 1 · 第 5 页')}</figcaption></figure>
      ${sandbox('stop')}
      <p>示例把交接结果做成可逆的推演。原文 §6 在 GPU 训练池外同时保留管理任务的 worker 和 Agent 执行环境。训练作业被抢占时，框架请求暂停，后续请求可以唤起环境。这里的环境模板只含起步文件，另存的执行快照可以多留进程与内存。</p>
      <div class="dg18-slip" data-dg-suspend-compare><b>容器与 microVM 的暂停 / 恢复代价对照（§6.3）</b>
        <p><b>容器（Container）</b>：暂停时冻结原进程并回收可释放空闲内存，恢复时直接解冻原进程继续跑，没有虚拟机快照落盘与重载开销，恢复路径更轻；代价是隔离停留在共享内核层，且容器元数据与不可回收内核状态仍在宿主机保留。</p>
        <p><b>轻量虚拟机（MicroVM）</b>：暂停时保存客户机执行状态与内存快照并停止原进程，等待期可释放宿主机内存与 vCPU 算力（仅留快照存储）；恢复时需拉起新进程并读回快照，换取虚拟机级强隔离边界，但快照保存、存储 I/O 与恢复启动代价高于容器。第 8 节没有单独实测两者的恢复耗时对照，核对工作成果仍要回到执行端。</p>
      </div>
      <div class="dg18-slip" data-dg-boundary><b>样本时点、硬件前提、相反来源对照与可推翻条件</b>
        <p><b>样本与硬件前提</b>：表 2 与图 2/5/7/8 来自 2026 年初单生产周内部训练负载（图 6 为单日采样）；图 10–13 运行于独立 10 节点 CPU 测试集群（§8.1，图 11 用预录确定性工具调用，图 13 用国际象棋延迟敏感应用）。按需只读与镜像共享依托自有分布式存储 3FS（每台存储服务器配置 20×15 TB SSD 与 2×400 Gbps RDMA 网卡），迁到通用云对象存储或低带宽 TCP 网络时须重测尾延迟。</p>
        <p><b>相反来源对照</b>：Goog-06（Agent Compute Engine，ACE）每会话坚持单租户内存安全 microVM、Titan/Titanium IPU 硬件信任根与无标准网卡架构，依托预热快照配合 DAX 与 CoW 直接映射宿主机只读页，并经 virtio-vsock 到离节点 Agent Gateway 换票以隔离不可信代码与凭据，但强绑定专有硬件与云端网关，与本文容器优先加 3FS 自有存储的高密训练混部路线分叉；Anth-11（Managed Agents）则把状态外置到会话追加日志（session log）并按需延迟建箱、随时销毁重放，优先无状态重建与跨任务容错，而不是保留长寿命执行现场与压榨宿主机内存密度。三者路线取舍不同，性能数字不能互换。</p>
        <p><b>可推翻条件</b>：若实测出现以下任一情形，本文的收益结论即会被推翻或缩水——① 迁往普通云对象存储或高延迟 TCP 网络后，按需挂载（EROFS）的小文件随机读尾延迟高于本地预热缓存；② 业务镜像复用度极高（如几乎全部任务共用单一镜像）或运行时文件访问比例远高于表 3 水平，提前全缓存反而更省读取与耗时；③ 宿主机前段 CPU 余量紧张导致共享映射（virtio-pmem/DAX）初始化尖峰击穿前台 SLO，或混部开启核心调度后 P99 单步尾延迟仍超出业务硬上限。</p>
      </div>
      ${refs(src('s2-3','回查训练状态归属'),'<a href="#source/Goog-06">对读另一种环境挂起</a>','<a href="#source/Anth-11">对读托管任务的恢复</a>')}
    </section>
    <section id="dg-observe">
      <h2>天文台只给四分钟</h2>
      <p>给观测站选一份星图合成排班。甲集中处理，乙逐段做，四分钟都能交同样的成品。任选一份，首先要让机器每分钟都装得下，整轮累计也不得超过 <b>18 GB·分</b>。两份都可用才优先选累计更少的。不能拆开执行。</p>
      <p class="ft-note">全新例子，使用四段等长的假设测量。换机器只改容量。旧校准是否留在内存，会改变任务和校准合计的用量。先按当前条件试一次，再留两分钟旧校准，最后换一台机器。</p>
      ${sandbox('sky')}
      <p>再加一个条件，如果中间要把计算让给另一轮观测，先查星图处理到哪一步，原始数据、现场状态、交付记录是否还能逐一核对。四行内存数据回答不了这部分。</p>
      ${refs(src('s8','再辨别一处对照'),src('s9','带走哪些判断'))}
    </section>`
  }
function mount(host){
    const state=Object.fromEntries(Object.entries(lessons).map(([name,[make]])=>[name,{s:make(),stack:[]}]))
    function update(e){
      const from=e.target.closest('[data-dg]')
      if(!from||from.disabled||from.matches('select')!==(e.type==='change')||!host.contains(from))return
      const wrap=from.closest('[data-dg-kit]'),name=wrap.dataset.dgKit
      const [make,,act,label]=lessons[name]
      const item=state[name],k=from.dataset.dg
      let say='',step=false
      if(k==='undo'||k==='reset'){
        if(k==='undo'&&!item.stack.length)return
        item.s=k==='reset'?make():item.stack.pop()
        if(k==='reset')item.stack.length=0
        say=k==='reset'?label+'，本节已重置。':'已退回上一步。'
        step=true
      }else{
        const before=JSON.stringify(item.s)
        act(item.s,k,from.value)
        if(before!==JSON.stringify(item.s))item.stack.push(JSON.parse(before))
      }
      const folded=wrap.querySelector('details')?.open&&k!=='reset'
      featurePages.redraw(wrap,paint(name,item.s,!!item.stack.length),from)
      const find=q=>wrap.querySelector(q)
      if(folded&&find('details'))find('details').open=true
      let dest=find('[data-dg="'+k+'"]')
      if(step||k==='another')dest=find('select,button:not(:disabled)')
      else if(item.s.result&&!from.matches('select')&&!k.startsWith('pane-'))dest=find('.dg18-verdict strong')
      else if(k==='clear')dest=find('[data-dg="store"]')
      else if(k==='pin')dest=find('.dg18-evidence b')
      if(!dest||dest.disabled)dest=find('select,button:not(:disabled)')
      if(!dest.matches('button,select'))dest.tabIndex=-1
      const doc=host.ownerDocument
      if(doc.activeElement!==dest)dest.focus({preventScroll:true})
      const rect=dest.getBoundingClientRect()
      if(rect.top<(doc.querySelector('header')?.getBoundingClientRect().bottom||0)+12||
        rect.bottom>doc.defaultView.innerHeight-15)dest.scrollIntoView({block:'center',behavior:'instant'})
      const feedback={
        batch:'[data-dg-time]',mem:k.startsWith('tick-')?'[data-dg-cell]':'[data-dg-numbers]',
        files:'[data-dg-sum]',study:'.dg18-latency',stop:'.dg18-slip',
        packs:'.dg18-build',sky:'.dg18-schedule'
      }
      if(!say&&!item.s.result)say=k==='pin'?'':find(feedback[name])?.textContent
      if(k==='store')say='已记下。'+say
      wrap.nextElementSibling.textContent=say||''
    }
    host.addEventListener('click',update)
    host.addEventListener('change',update)
  }
  window.studyFeatures['DS-18']={title:'在跑的容器更多，整批工作就能更早结束吗？',menu,render,mount}
})()
