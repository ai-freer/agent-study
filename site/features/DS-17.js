;(()=>{
  'use strict'
  const menu=[
    ['experiment','第 401 位还算吗'],
    ['kv17-bytes','890 字节在哪里'],
    ['kv17-curve','到原图找反例'],
    ['kv17-frame','两列第一能拼吗'],
    ['kv17-cost','同一时限的两本账'],
    ['kv17-atlas','市志交印前的四卷索引']
  ]
  const exhibitPages=[1,5,7,10,11,16,24,25,27,28,30,33,35,36,48,49,50]
  const paper=(n,t)=>`<button type="button" class="ft-text" data-exhibit="${exhibitPages.indexOf(n)}" aria-haspopup="dialog">${t} · 第 ${n} 页 <span aria-hidden="true">⤢</span></button>`
  const source=(path,t)=>`<a href="#${path}">${t}</a>`
  const here=(key,t)=>source('source/DS-17/'+key,t)
  const refs=(...items)=>'<p class="ft-source kv17-links">'+items.join(' ')+'</p>'
  const note=t=>'<p class="ft-note">'+t+'</p>'
  const row=(...items)=>'<div class="ft-actions">'+items.join('')+'</div>'
  const bt=(key,label,attrs='')=>`<button type="button" data-kv17="${key}" ${attrs}>${label}</button>`
  const options=(key,label,values,value,disabled=false)=>`<label class="kv17-field"><span>${label}</span>
    <select data-kv17="${key}" name="kv17-${key}"${disabled?' disabled':''}>${values.map(item=>{
      const [v,t]=Array.isArray(item)?item:[item,item]
      return `<option value="${v}"${String(v)===String(value)?' selected':''}>${t}</option>`
    }).join('')}</select></label>`
  const group=(...fields)=>'<div class="kv17-group">'+fields.join('')+'</div>'
  const top=t=>'<strong tabindex="-1" class="kv17-head" data-kv17-focus="start">'+t+'</strong>'
  const history=(s,t)=>s.book.length?`<details data-kv17-log><summary>${t} · ${s.book.length}</summary>
    <ol reversed>${s.book.slice().reverse().map(r=>`<li><b>${r.trial}</b><p>${r.title} ${r.note}</p></li>`).join('')}</ol></details>`:''
  function finish(s,trial,title,explain){
    s.reply={trial,title,note:explain}
    s.book.push(s.reply)
    return 'reply'
  }
  const answer=(s,lab)=>s.reply?`<div class="kv17-answer"><strong tabindex="-1" data-kv17-focus="reply" aria-describedby="kv17-${lab}-reply">${s.reply.title}</strong><p id="kv17-${lab}-reply">${s.reply.note}</p></div>`:''
  const crop=(n,box,alt,guide='')=>`<svg class="kv17-paper" viewBox="${box.join(' ')}" role="img" aria-label="${alt}">
    <image href="local-media/DS-17/p${String(n).padStart(2,'0')}.png" width="595.276" height="841.89" preserveAspectRatio="none"/>${guide}</svg>`
  const fold=(title,html)=>`<details class="kv17-fold"><summary>${title}</summary>${html}</details>`

  // All positions are one-based and both ends are included. The encoder and
  // decoder discounts refer to different prefixes, even on the same request.
  const pickLayer={e:'只过编码器',d:'只过解码器',both:'两边都过',none:'两边都不过'}
  const boundaries=[0,64,128,256,384,480,512]
  const spots=[1,64,128,129,256,257,352,353,384,385,401,480,481,512]
  const replayStart=()=>({hit:480,local:'lost',spot:401,reply:null,book:[]})
  function spans(s){
    const n=s.hit,point=s.spot
    const replay=n>0&&s.local==='lost'?Math.min(n,128):0
    const from=n-replay+1
    const enc=point>=from,dec=point>=385
    return {n,replay,from,enc,dec,overlap:Math.max(0,n-Math.max(from,385)+1),
      actual:enc?(dec?'both':'e'):(dec?'d':'none')}
  }
  const range=(a,b)=>a===b?'第 '+a+' 位':'第 '+a+'–'+b+' 位'
  const condition=s=>!s.hit?'冷启动':('全局命中到 '+s.hit+'，编码器窗口'+(s.local==='lost'?'没留下':'也命中'))
  function tryReplay(s,k,v){
    if(['hit','spot','local'].includes(k)){
      if(String(s[k])===v)return k
      s[k]=k==='local'?v:Number(v)
      if(!s.hit)s.local='lost'
      s.reply=null
      return k
    }
    const guess=k.slice(5)
    const {actual,n,enc,dec,from,replay,overlap}=spans(s)
    const target=s.spot
    const reason=target>n?'它是新输入，编码器同时生成全局和局部 KV。':
      enc?'它在命中前缀末端要重放的那一段。编码器只补局部 KV，原来的全局 KV 仍在。':
      replay?'它在重放起点之前，编码器可以跳过。':'编码器在命中处已有局部状态，不用回头补算。'
    const tail=dec?'它在整份提示的末 128 位内，所以解码器要算它的局部 KV。':
      '解码器这次从第 385 位开始补局部 KV，没经过它。'
    const compared=replay?'两段重放'+(overlap?'重合 '+overlap+' 个位置。':'没有重合的位置。'):'本次只有解码器做窗口重放。'
    return finish(s,condition(s)+' · 查 '+target+' · 猜'+pickLayer[guess],
      (actual===guess?'判断相符。':'再看两处起点。')+'第 '+target+' 位'+pickLayer[actual]+'。',
      reason+tail+compared)
  }
  function strip(start,end,skin){
    if(start>end)return ''
    return `<i class="kv17-${skin}" style="left:${(start-1)/5.12}%;width:${(end-start+1)/5.12}%"></i>`
  }
  function replayChart(s){
    const {n,replay,from}=spans(s)
    const visible=!!s.reply
    const received=n===0?'512 位都新到':n===512?'512 位都命中':n+' 位命中，末 '+(512-n)+' 位新到'
    const recovered=(replay?range(from,n)+' 重放':'')+(replay&&n<512?'，':'')+
      (n<512?range(n+1,512)+' 新算':replay?'':'本轮无须计算')
    const track=(legend,msg,pieces)=>`<div class="kv17-key"><b>${legend}</b><span>${msg}</span></div>
      <div class="kv17-strip" aria-hidden="true">${pieces}<span class="kv17-probe"></span></div>`
    const newpart=strip(n+1,512,'fresh')
    return `<figure class="kv17-strips" style="--kv17-probe:${(s.spot-.5)/5.12}%">
      <div class="kv17-ruler" aria-hidden="true"><span>1</span><span>128</span><span>256</span><span>384</span><span>512</span></div>
      ${track('全局 KV',received,strip(1,n,'held')+newpart)}
      ${track('编码器 · 局部',visible?recovered:'待推演',visible?strip(from,n,'redo')+newpart:'')}
      ${track('解码器 · 局部',visible?'第 385–512 位重放':'待推演',visible?strip(385,512,'redo'):'')}
      <figcaption><span><i class="kv17-pin"></i>查第 ${s.spot} 位</span><span><i class="kv17-held"></i>复用</span>
        <span><i class="kv17-fresh"></i>新算</span>${visible?'<span><i class="kv17-redo"></i>窗口重放</span>':''}</figcaption></figure>`
  }
  function replayView(s){
    const {n,from,replay}=spans(s)
    return `${top('同一份提示 · 共 512 个 Token')}
      ${group(options('hit','全局 KV 命中到',boundaries.map(h=>[h,h?'第 '+h+' 位':'没有命中']),n),
        options('local','编码器局部状态',n?[['lost','没留下'],['kept','在同一处命中']]:[['lost','无前缀可复用']],s.local,!n),
        options('spot','检查哪一位',spots.map(p=>[p,'第 '+p+' 位']),s.spot))}
      ${replayChart(s)}
      <p class="kv17-ask">本次预填，要在哪一边计算第 ${s.spot} 位的局部 KV？</p>
      ${row(...Object.entries(pickLayer).map(([k,t])=>bt('pass-'+k,t)))}
      ${answer(s,'replay')}
      ${s.reply?`<div class="kv17-tally">
        <b>编码器经过 ${replay+512-n} 个位置</b>
        <span>${replay} 个旧位置重放，${512-n} 个新位置正常处理。</span>
        <b>解码器经过 128 个位置</b>
        <span>从整份提示的末尾倒数，留给接下来的生成使用。</span>
        ${replay&&from>1?`<p>看重放的第一步。第 ${from} 位原可在局部看到第 ${Math.max(1,from-127)}–${from} 位。现在从自己开始，局部只看得到自己。全局分支另算。</p>`:''}
        </div>`:''}
      ${history(s,'逐次比较位置')}`
  }

  // Positions in PDF points on the archived v1 pages. Store page-space
  // ordinates, not unpublished benchmark scores. The two axes differ.
  const efforts=[25,30,40,50,60,70,75,80,90,100]
  const papers={
    term:{
      name:'终端题 · DSH Minimal',panel:'图 11 下排中图',set:'Terminal-Bench v2.1',p:49,box:[230,207,132,109],
      x:[257.83,333.35],y:[236.19,294.51],left:[80,94],right:[0,100],
      pass:[284.53,278.29,281.41,265.81,279.85,261.13,256.44,262.69,245.52,250.20],
      out:[284.29,281.01,278.76,279.33,276.05,271.13,262.94,268.08,266.80,243.28]},
    claude:{
      name:'修代码 · Claude Code',panel:'图 11 左上',set:'DeepSWE v1.1',p:49,box:[96,98,132,109],
      x:[124.10,199.63],y:[128.30,186.62],left:[64,71],right:[60,140],
      pass:[154.88,147.51,161.33,150.27,162.25,168.71,177.92,161.33,165.02,138.29],
      out:[175.86,174.30,174.63,176.35,172.66,169.49,167.71,169.83,165.86,135.63]},
    mini:{
      name:'修代码 · mini-SWE',panel:'图 9 中图',set:'DeepSWE v1.1',p:35,box:[222,101,148,103],
      x:[252.14,336.32],y:[111.12,179.15],left:[64,76],right:[75,230],
      pass:[167.58,161.31,153.79,160.06,166.96,148.77,144.38,151.28,135.60,121.18],
      out:[173.55,169.52,168.32,168.90,165.28,159.45,154.77,154.79,152.57,118.54]},
    mean:{
      name:'八项推理均值',panel:'图 9 左图',set:'八项推理任务',p:35,box:[72,91,149,111],
      x:[101.42,185.59],y:[111.12,179.15],left:[64,78],right:[8,36],
      pass:[164.23,155.36,143.03,144.31,137.88,131.32,129.88,128.20,128.30,119.33],
      out:[170.15,165.70,156.66,155.25,149.79,138.99,132.99,136.45,134.49,121.59]},
    simple:{
      name:'推理题 · SimpleQA-Verified',panel:'图 12 右下',set:'SimpleQA-Verified',p:50,box:[407.6,187,109,75],
      x:[433.93,493.98],y:[197.26,243.49],left:[41.5,44.5],right:[1,3.5],
      pass:[234.25,225.77,211.13,238.87,208.82,220.38,225.00,213.06,212.67,212.67],
      out:[237.72,235.40,232.59,230.02,225.83,221.41,218.74,220.04,216.64,205.60]}
  }
  const chartStart=()=>({sheet:'term',a:25,b:100,book:[],reply:null})
  const claims={pass:'本图的通过率从不降',out:'图 11 各组平均输出从不减'}
  const units=p=>p.p===49?'每条轨迹':'每次回答'
  function pair(s){
    const p=papers[s.sheet]
    const ia=efforts.indexOf(s.a),ib=efforts.indexOf(s.b)
    const mapY=(axis,y)=>{
      const [base,end]=axis
      return (base+(end-base)*(p.y[1]-y)/(p.y[1]-p.y[0])).toFixed(1)
    }
    const cell=i=>({pass:mapY(p.left,p.pass[i]),out:mapY(p.right,p.out[i])})
    const displacement=axis=>p[axis][ib]-p[axis][ia]
    return {p,left:cell(ia),right:cell(ib),displacement}
  }
  const reading=r=>r.pass+'%，'+r.out+' 千 Token'
  function tryChart(s,k,v){
    if(k==='sheet'||k==='a'||k==='b'){
      if(String(s[k])===v)return k
      s[k]=k==='sheet'?v:Number(v)
      s.reply=null
      return k
    }
    const what=k.slice(5)
    const {p,left,right,displacement}=pair(s)
    const trial=p.panel+' · '+s.a+' → '+s.b+' · 检查“'+claims[what]+'”'
    if(s.a===s.b)return finish(s,trial,'两次指着同一个点。','还没有改变力度。换一个读数再比。')
    if(s.b<s.a)return finish(s,trial,'这次调低了力度。','你选的起点比终点高。要检验调高时会怎样，请把起点放在左边。')
    const change=key=>Math.abs(displacement(key))<1?'靠得太近':displacement(key)>0?'向下':'向上'
    const verdict=displacement(what)
    const lines='实线'+change('pass')+'，虚线'+change('out')+'。'
    const which=what==='pass'?'实线对应的通过率':'虚线对应的平均输出量'
    const rounded=left[what]===right[what]&&Math.abs(verdict)>=1?
      '两数显示到一位小数时相同，原线相差约 '+Math.abs(verdict).toFixed(1)+' 个 PDF 点。这里只判图上的方向。':''
    const observed='约为 '+reading(left)+' → '+reading(right)+'。'+lines+rounded
    if(what==='out'&&p.p!==49){
      const other=s.sheet==='mini'?'图 9 中图虽也用 mini-SWE 跑 DeepSWE，图注按每次回答计。若要核对附录中的每条轨迹，请打开图 11 右上。':
        (s.sheet==='mean'?'八项推理任务的均值':'SimpleQA-Verified 这一项推理题')+'不属于那六组编码实验。这里按每次回答计。'
      return finish(s,trial,'这组点不能检验图 11 那句话。',observed+other+'第 48 页 B.2 指三套框架各跑两项编码任务。换到终端题或 Claude Code 那一幅，再查右轴。')
    }
    const scope=what==='out'?'第 48 页 B.2 谈的是图 11 的六组编码轨迹。':
      p.p===49?'这是对本幅实线的假设。第 48 页 B.2 已说明通过率有起伏。':
      s.sheet==='simple'?'这只检验单项的走势，不能据此判定八项均值。':
        s.sheet==='mean'?'这里检验的是八项均值，不能推到每一项。':'这只检验当前题集、框架和图面。'
    const detail=verdict>=1?which+'随力度调高反而减少。这个区间足以推翻所选的“从不”。':
      verdict<=-1?which+'在所选两点间上升。换一段或换个框架，仍要重新检查。':
        which+'在纸面上的高度差不到 1 个 PDF 点。换一段更清楚的试试。'
    return finish(s,trial,verdict>=1?'找到了反例。':verdict<=-1?'这两个点推不翻它。':'暂不判方向。',
      observed+detail+scope)
  }
  function chartView(s){
    const {p,left,right}=pair(s)
    const x=value=>p.x[0]+(value-25)*(p.x[1]-p.x[0])/75
    const guides=[...new Set([s.a,s.b])].map(v=>{
      const u=x(v),[y,z]=p.y
      return `<path class="kv17-guide" d="M${u} ${y} V${z}"/><path class="kv17-tip" d="M${u-1.65} ${z-3} h3.3 l-1.65 3 Z"/>`
    }).join('')
    const lines='按力度 '+s.a+' 与 '+s.b+' 选点。图上估读分别是 '+reading(left)+' 与 '+reading(right)+'。'
    const tags=efforts.map(e=>[e,e+({50:' · low',75:' · high',100:' · max'}[e]||'')])
    const item=(value,read)=>`<div><b>b = ${value}</b><span>约 ${read.pass}%</span><span>约 ${read.out} 千</span></div>`
    return `${top('检验一句话 · 只看同一幅图的两个点')}
      ${options('sheet','题集与运行框架',Object.entries(papers).map(([k,o])=>[k,o.name]),s.sheet)}
      ${group(options('a','起点 b',tags,s.a),options('b','终点 b',tags,s.b))}
      <figure class="kv17-cut">
        ${crop(p.p,p.box,p.panel+'，'+p.set+'。'+lines,guides)}
        <figcaption>${p.panel} · ${p.set}　${paper(p.p,'看整张图')}</figcaption>
      </figure>
      <div class="kv17-read">
        <div><b>图面估读</b><span>● 实线 · 左轴</span><span>○ 虚线 · 右轴</span></div>
        ${item(s.a,left)}${item(s.b,right)}
      </div>
      ${note('实线为单次通过率，虚线为'+units(p)+'的平均输出 Token，单位为千。帮助定位的两道竖线由本站加上。同一位置只画一条。')}
      <p class="kv17-ask">能检验哪一句，又能推翻哪一句？</p>
      ${row(...Object.entries(claims).map(([k,t])=>bt('test-'+k,t)))}
      ${answer(s,'curve')}
      ${history(s,'每一次举证')}`
  }

  // Tenths are the exact displayed table entries, not underlying run counts.
  const frames=[
    ['mini-SWE',742,903,'单命令工具，另有每轮调用与提交结束约定'],
    ['DSH Minimal',726,906,'单命令极简工具（同厂另文极简模式含文件编辑）'],
    ['DSH Standard',705,858,'26 个初始函数'],
    ['Claude Code 2.1.251',698,880,'表 5 四版波动：DeepSWE 68.4–69.8，终端 87.3–88.4'],
    ['DSH PTC',676,858,'程序化调用 24 个底层工具'],
    ['Pi 0.84.2',662,861,'各自框架默认提示、模板与交互方式'],
    ['Codex 0.147.0',656,841,'各自框架默认提示、模板与交互方式'],
    ['OpenCode 1.18.15',655,850,'各自框架默认提示、模板与交互方式']
  ]
  const pct=v=>(v/10).toFixed(1)
  function staticFrameTable(){
    return `<div class="kv17-static-frame"><table class="kv17-tbl">
      <caption>表 4 · 同一模型八套配置对照（DeepSWE v1.1 采样 8 次，Terminal-Bench v2.1 采样 3 次；▲ 标出单列最高分）</caption>
      <thead><tr><th scope="col">配置</th><th scope="col">DeepSWE (%)</th><th scope="col">终端题 (%)</th><th scope="col">工具与版本差异（§B.1 / 表 5）</th></tr></thead>
      <tbody>${frames.map(([name,d,t,diff])=>`<tr><th scope="row">${name}</th>
        <td data-col="DeepSWE (%)"${d===742?' class="kv17-peak"':''}>${pct(d)}${d===742?' ▲':''}</td>
        <td data-col="终端题 (%)"${t===906?' class="kv17-peak"':''}>${pct(t)}${t===906?' ▲':''}</td>
        <td data-col="差异">${diff}</td></tr>`).join('')}</tbody>
    </table></div>`
  }

  // Scale printed scores by 100. No numeric interpolation of Figure 10.
  const deadlines={
    p1:['ProgramBench · 1 小时',1279,1359],
    p8:['ProgramBench · 8 小时',2039,3004],
    p12:['ProgramBench · 12 小时',null,null],
    f1:['FrontierSWE v2 · 1 小时',1050,1350],
    f20:['FrontierSWE v2 · 20 小时',2820,3290]
  }
  const costStart=()=>({deadline:'p8',spend:840,recheck:0,book:[],reply:null})
  const winners={team:'团队更高',single:'单人更高',even:'持平',missing:'还算不准'}
  const money=n=>(n/100).toFixed(2)
  function quote(s){
    const [label,single,team]=deadlines[s.deadline]
    const pb=s.deadline[0]==='p'
    const live=single!==null
    const total=s.spend+s.recheck
    return {label,single,team,pb,live,total}
  }
  function tryCost(s,k,v){
    if(['deadline','spend','recheck'].includes(k)){
      if(String(s[k])===v)return k
      s[k]=k==='deadline'?v:Number(v)
      s.reply=null
      return k
    }
    const guess=k.slice(4)
    const {label,single,team,live,total}=quote(s)
    const trial=label+' · 团队 '+s.spend+' ＋ '+s.recheck+' 点 · 估计'+winners[guess]
    if(!live&&total===600)return finish(s,trial,(guess==='team'?'判断相符。':'两边花得一样多。')+'团队每点得分更高。',
      '同样花 600 点，12 小时读两条线的高低就能比较。团队在上方，领先的确切幅度仍未给出。')
    if(!live)return finish(s,trial,(guess==='missing'?'判断相符。':'缺一对确数。')+'先保留图上的方向。',
      '12 小时的两个点都比 8 小时低，团队仍在单人上方。正文没列这一对具体数值。这一题只接受正文数字，不能拿 8 小时的得分代填。')
    const a=team*600,b=single*total
    const outcome=a>b?'team':a<b?'single':'even'
    const op=a>b?'＞':a<b?'＜':'＝'
    const ratio=a/b
    const check=money(team)+' ÷ '+money(single)+' ÷（'+total+' ÷ 600）'+(a===b?'＝ ':'≈ ')+ratio.toFixed(2)+'。'
    const close=a!==b&&ratio.toFixed(2)==='1.00'?'显示的 1.00 只保留两位小数。':''
    return finish(s,trial,(guess===outcome?'判断相符。':'分母也要跟着换。')+'每点得分，'+winners[outcome]+'。',
      '同一时限团队高出 '+money(team-single)+' 个百分点。每点得分比为 '+check+close+
      '把两组印刷分数同时乘 100，交叉相乘核对，'+team+' × 600 '+op+' '+single+' × '+total+'。这笔账没有改变原图的成绩。')
  }
  function costView(s){
    const {label,single,team,pb,live,total}=quote(s)
    const box=pb?[103,112.6,191,112]:[307,112.6,192,112]
    const set=pb?'ProgramBench · Almost@1':'FrontierSWE v2 无 GPU 子集 · Mean@5'
    const read=live?'单人 '+money(single)+'%，团队 '+money(team)+'%。':'12 小时只读图。正文没有给这一对确数。'
    const alt=pb?'ProgramBench。两条线从 1 小时到 8 小时上升，12 小时都回落，团队始终在上。':
      'FrontierSWE v2 无 GPU 子集。两条线从 1 小时到 20 小时都在上升，团队始终在上。'
    const points=ns=>ns.map(n=>[n,n+' 点'])
    return `${top('图 10 · 一次运行的实际时限')}
      ${options('deadline','选一对结果',Object.entries(deadlines).map(([id,d])=>[id,d[0]]),s.deadline)}
      <figure class="kv17-cut kv17-team">
        ${crop(36,box,alt)}
        <figcaption>${set}。实线为团队，虚线为单人。横轴为小时，按对数排布。${paper(36,'对照两幅图')}</figcaption>
      </figure>
      <p class="kv17-result">${label}　<b>${read}</b></p>
      <p>另算一笔假设账。同样一批题，单人包干 600 点。团队按运行和复核分开记。每点的价值相同。</p>
      ${group(options('spend','团队运行',points([600,630,690,700,840,900,1200,1800]),s.spend),options('recheck','团队另付复核',points([0,10,20,30,40,43,44,60,180]),s.recheck))}
      <div class="kv17-quote">
        <span>单人　600 点</span><b>团队　${s.spend} ＋ ${s.recheck} ＝ ${total} 点</b>
      </div>
      <p class="kv17-ask">谁的每点得分更高？</p><p class="ft-note">花费相同可直接按原图比较高低。花费不同，须用正文列出的数核算，不用估读值入账。</p>
      ${row(...Object.entries(winners).map(([k,m])=>bt('bet-'+k,m)))}
      ${answer(s,'cost')}
      ${history(s,'比较限时和开支')}`
  }

  // A new, fictional contract. Each cell is the latest submitted copy at
  // the cut. A missing copy stays in the four-volume denominator.
  const editions=['河流','街巷','桥梁','物产']
  const editors=['独编','合编']
  const scores=[
    [[96,95,94,null],[95,96,98,null]],
    [[96,95,96,92],[94,96,97,92]]
  ]
  const at=['16:00','16:30']
  const clauses=['按合格卷数','按每百点的合格卷数']
  const invoices=['未查复核费','常规单 · 另付 10 点','加急单 · 另付 20 点']
  const books={alone:'选独编',joint:'选合编',tie:'同样好',wait:'暂不定'}
  const atlasStart=()=>({cut:0,basis:0,fee:0,picks:[[],[]],book:[],reply:null,anchor:null})
  const summary=s=>at[s.cut]+' · '+clauses[s.basis]+' · '+invoices[s.fee]
  const chosen=arr=>arr.length?[...arr].sort().map(i=>editions[i]).join('、'):'没有圈卷'
  function tryAtlas(s,k,v){
    if(['cut','basis','fee'].includes(k)){
      if(+v===s[k])return k
      s[k]=+v;s.reply=null
      return k
    }
    if(k.startsWith('vol-')){
      const [,side,i]=k.split('-')
      const marked=s.picks[side]
      s.picks[side]=marked.includes(+i)?marked.filter(n=>n!==+i):marked.concat(+i)
      s.reply=null
      return k
    }
    const vote=k.slice(5)
    const list=scores[s.cut]
    const counts=list.map(values=>values.filter(n=>n>=95).length)
    const total=140+10*s.fee
    const unknown=s.basis===1&&s.fee===0
    const a=counts[0]*(s.basis?total:100),b=counts[1]*100
    // The fee cannot be negative. A strict lead over the joint plan's
    // upper bound settles the comparison without an invoice.
    const held=unknown&&a<=b
    const actual=held?'wait':a===b?'tie':a>b?'alone':'joint'
    const good=vote===actual
    const mistakes=[]
    for(const [j,values] of list.entries()){
      const wrong=s.picks[j].filter(i=>values[i]===null||values[i]<95)
      const lost=values.filter((x,i)=>x>=95&&!s.picks[j].includes(i))
      if(wrong.length){
        const why=wrong.some(i=>values[i]===null)?'还有没交的卷':'有当时不到 95 分的卷'
        mistakes.push(editors[j]+'圈进了不合格项，'+why+'。')
      }
      if(lost.length)mistakes.push(editors[j]+'漏圈了达线的卷。')
    }
    const evidence=mistakes.length===0
    const call=good&&evidence?'决定和圈选对得上。':good?'决定可留，重查圈选。':evidence?'圈选可留，重看决定。':'决定和圈选都要复核。'
    const qty='独编 '+counts[0]+'/4，合编 '+counts[1]+'/4。'
    const math=held?'合编只查到 140 点运行费。复核费可能改变排序，不能当作零。':
      unknown?'独编每百点有 '+counts[0]+' 卷。合编光运行就要 140 点，只交出 '+counts[1]+' 卷合格稿。复核再便宜也赶不上。':
      s.basis?'独编每百点 '+counts[0]+' 卷，合编 '+counts[1]+' × 100 ÷ '+total+' ≈ '+(counts[1]*100/total).toFixed(2)+' 卷。按未舍入的商比较。':
        '这份委托只比当刻合格卷数，复核报价不改计分。'
    let explain=evidence?qty+math:mistakes.join('')+
      (good?'保留你的选择，重新按这次交印时的稿子圈。':held?'另看合编总价是否已经查齐。':unknown?'先算合编最多能有多少卷合格稿摊到每百点。':s.basis?'还要按含复核的总价折算。':'这次先数到点达标的卷。')
    if(evidence&&good&&!held){
      const first=s.anchor
      if(!first){
        explain+=' 这次作参照。只改一项，看看原来的推荐是否还成立。'
      }else{
        const changed=['cut','basis','fee'].filter(name=>s[name]!==first[name])
        const next=changed.length===0?'仍是参照条件。':changed.length>1?'同时改了 '+changed.length+' 项。先固定其余条件，再解释是哪一项改变了决定。':
          vote===first.vote?'只改了一项，原来的结论仍成立。':changed[0]==='cut'?
          '改变了交印时刻。对比 16:00 和 16:30，晚稿里独编《桥梁》越过门槛，合编《河流》反而跌破了。':
          changed[0]==='basis'?'换了计分办法。两组交的卷都没变，差别在于是否按费用折算。':
            '只换复核报价，合格卷没变，每百点产出却变了。'
        explain+=' 上次有据的推荐是“'+books[first.vote]+'”。'+next
      }
      s.anchor={cut:s.cut,basis:s.basis,fee:s.fee,vote}
    }
    return finish(s,summary(s)+'。'+s.picks.map((arr,j)=>editors[j]+'圈选 · '+chosen(arr)).join('，')+'。'+books[vote],call,explain)
  }
  function atlasView(s){
    const choices=arr=>arr.map((a,i)=>[i,a])
    const line=(values,j)=>`<div class="kv17-volumes">
      <b>${editors[j]}</b>
      ${values.map((v,i)=>{
        const on=s.picks[j].includes(i)
        const prev=scores[0][j][i]
        const word=n=>n===null?'未交':n+' 分'
        const text=word(v)
        const hint=s.cut&&v!==prev?'原稿 '+word(prev):s.cut?'未换稿':''
        return bt('vol-'+j+'-'+i,`<span>${on?'✓ ':''}${editions[i]}</span><b>${text}</b>${hint?'<small>'+hint+'</small>':''}`,
          'aria-pressed="'+on+'" aria-label="'+editors[j]+'《'+editions[i]+'》'+text+' '+hint+'"')
      }).join('')}
      </div>`
    return `${top('交印时采用的最后一份稿')}
      ${group(options('cut','交印时刻',choices(at),s.cut),options('basis','本次委托怎么比',choices(clauses),s.basis))}
      <p class="kv17-ask">点出两边所有合格卷。换时间后原圈选还在，请重新核对。</p>
      <div class="kv17-sheets">${scores[s.cut].map(line).join('')}</div>
      ${options('fee','合编的复核费',choices(invoices),s.fee)}
      <p class="kv17-bill">独编共 100 点。合编 140 点${s.fee?' ＋ '+s.fee*10+' 点，共 '+(140+s.fee*10)+' 点。':'，另有一项费用没查。'}</p>
      <p class="kv17-ask">按这次委托，你向编辑部推荐哪一种？</p>
      ${row(...Object.entries(books).map(([k,t])=>bt('vote-'+k,t)))}
      ${answer(s,'atlas')}
      ${s.anchor?`<p class="kv17-reference">下次对照这份推荐　${summary(s.anchor)} · <b>${books[s.anchor.vote]}</b></p>`:''}
      ${history(s,'翻看交印意见')}`
  }

  const studios={
    replay:[replayStart,replayView,tryReplay,'重新预填'],
    curve:[chartStart,chartView,tryChart,'重看曲线'],
    cost:[costStart,costView,tryCost,'重算开支'],
    atlas:[atlasStart,atlasView,tryAtlas,'重新交印']
  }
  const draw=(id,state,hasPrevious)=>studios[id][1](state)+
    `<div class="kv17-nav">${bt('undo','退一步',hasPrevious?'':'disabled')}${bt('reset',studios[id][3],'class="ft-reset"')}</div>`
  const lab=id=>`<div class="kv17-lab"><div data-kv17-lab="${id}">${draw(id,studios[id][0](),false)}</div>
    <div class="kv17-live" role="status" aria-atomic="true"></div></div>`
  function mount(host){
    const doc=host.ownerDocument
    const local=Object.fromEntries(Object.entries(studios).map(([id,[start]])=>[id,{s:start(),undo:[]}]))
    function show(node,focus){
      const target=node.querySelector('[data-kv17-focus="'+focus+'"],[data-kv17="'+focus+'"]:not(:disabled)')||
        node.querySelector('[data-kv17-focus="start"]')
      if(doc.activeElement!==target)target.focus({preventScroll:true})
      const rect=target.getBoundingClientRect(),top=(doc.querySelector('header')?.getBoundingClientRect().bottom||0)+15
      if(rect.top<top||rect.bottom>doc.defaultView.innerHeight-(focus==='reply'?150:25)){
        target.scrollIntoView({block:focus==='start'?'start':'center',inline:'nearest',behavior:'instant'})
      }
    }
    function update(e){
      const select=e.type==='change'
      const el=e.target.closest(select?'select[data-kv17]':'button[data-kv17]')
      if(!el||el.disabled||!host.contains(el)||select&&el.selectedIndex<0)return
      const panel=el.closest('[data-kv17-lab]'),id=panel.dataset.kv17Lab
      const [fresh,,act,name]=studios[id]
      const item=local[id],k=el.dataset.kv17
      const logOpen=panel.querySelector('[data-kv17-log]')?.open
      let destination,announce=''
      if(k==='reset'){
        item.s=fresh();item.undo=[]
        destination='start'
        announce=name+'。本区的记录已清空。'
      }else if(k==='undo'){
        const last=item.undo.pop()
        if(!last)return
        item.s=JSON.parse(last.text);destination=last.k
        announce='退回上一步。'+(item.s.reply?.title||'')
      }else{
        const before=JSON.stringify(item.s)
        destination=act(item.s,k,el.value)
        if(JSON.stringify(item.s)===before)return
        item.undo.push({k,text:before})
        if(select){
          announce=el.selectedOptions[0].textContent+'。'
          if(id==='curve')announce+=panelHint(item.s)
          if(id==='replay')announce=condition(item.s)+'，查第 '+item.s.spot+' 位。'
          if(k==='cut')announce+='沿用之前的圈选，按新时间复核。'
        }
        if(k.startsWith('vol-'))announce=item.s.picks.map((arr,j)=>editors[j]+'，'+chosen(arr)).join('。')
      }
      featurePages.redraw(panel,draw(id,item.s,!!item.undo.length),el)
      const log=panel.querySelector('[data-kv17-log]')
      if(log&&logOpen)log.open=true
      panel.nextElementSibling.textContent=announce
      show(panel,destination)
    }
    function panelHint(s){
      const {p,left,right}=pair(s)
      return p.set+'，从 '+reading(left)+' 到 '+reading(right)+'。'
    }
    host.addEventListener('click',update)
    host.addEventListener('change',update)
  }

  function render(){
    return `<section id="experiment">
      <h2>只添了 32 个 Token，为什么还要翻回前面？</h2>
      <p class="ft-intro">模型刚读过一份表。原来的 480 个位置一个字也没改，在末尾多问了一句。现在检查第 401 位。这一轮开始写答案前，它还要经过哪一半模型？</p>
      <p>每个位置算一个 Token。模型会把读过的内容存成供注意力查询的键和值，简称 KV。这款模型的前半部叫编码器，后半部叫解码器。开始时，全局 KV 还能取回前 480 位，编码器用来查看近邻的那份局部状态已经过期。</p>
      ${lab('replay')}
      ${note('按 2026 年 9 月 17 日 DeepSeek-V4.1-Flash 技术报告第 19–20 页推演。512 是练习长度，前缀位置从 1 起算。每次改条件都是另试一次，只在本页演算。')}
      <h3>把两个窗口分别往回数</h3>
      <p>预填（prefill）是模型开始输出前读取提示的过程。第 20 页用了两次“最近 128 个 Token”。<b>编码器从缓存命中的位置往前数。</b>只有局部状态丢了才补算这一段。新添的部分照常处理。<b>解码器从整份提示末尾往前数。</b>它的局部状态不存入前缀缓存，每次预填都得重建。窗口不足 128 个位置时，最多追到开头。</p>
      <p>把前缀改成 384，仍查第 401 位。再把命中点调回 480，让编码器的窗口也命中。两次看到的是同一段文字，做的工作一样吗？</p>
      <p>还要留意重放从哪里开始。逐层传递会使有效依赖越过一个窗口。为精确恢复 L 层，论文按 L × 128 个位置估算回看范围。现在只重放末尾一窗，局部注意力在重放起点截断。这就是<b>有界重放</b>（SWA Bounded Replay）。</p>
      <p>第 20 页说，旧的全局 KV 会复用，不被补算覆盖。未命中后缀新算出的两类 KV 却可能随命中位置改变。作者在所测场景观察到的质量影响很小。第 37 页仍保留两类不确定性，长文中可能选漏相关位置，接续处的近似重建也可能影响结果。</p>
      ${refs(here('s2-4','重放与两级存储'),here('s6','在哪些输入上还要复查'),source('source/OAI-08/s2','另一种问题 · 怎样让前缀命中'))}
    </section>`+
    `<section id="kv17-bytes">
      <h2>同一份报告，为什么既说剩四分之一，也说剩八分之一？</h2>
      <p>先把输入长度固定。第 1 页右图比较的是运行时全局 KV 占高带宽显存（HBM）的字节数。存下来供下轮复用的那一份，另算。</p>
      <figure class="kv17-raw">
        ${crop(1,[303,507,224,169],'图 1 右图。全局 KV 每 Token 的字节数，V1 为 389,120，V3.2 为 48,068，V4-Flash 为 3,514，V4.1-Flash 为 890。')}
        <figcaption>图 1(b) · 从上到下每个 Token 依次占 389,120、48,068、3,514、890 字节。${paper(1,'看原图和首页日期')}</figcaption>
      </figure>
      <p>拿一百万个 Token 估算，按十进制 MB 计，V4-Flash 需要 3,514 MB，V4.1-Flash 需要 890 MB，约为原来的 25.3%。这里只乘了全局 KV 的平均数，模型权重、局部窗口和运行中间量都没算。</p>
      <h3>四十层里，哪几层真要另存一份？</h3>
      <p>按原图 3 的计算次序展开，从第 1 层排到第 40 层。每个格子对应一层。</p>
      <figure class="kv17-layers">
        <b>编码器　1–20</b>
        <div aria-hidden="true">${layerCells('SS'+'Frrrrr'.repeat(3))}</div>
        <b>解码器　21–40</b>
        <div aria-hidden="true">${layerCells('Frrr'+'Irrr'.repeat(4))}</div>
        <figcaption>S 仅局部，F 新建全局条目，I 重排候选，短横沿用上一次的选择。两组一共 4 个 F、4 个 I、30 个短横、2 个 S。每层仍算自己的查询和局部 KV。${paper(7,'原图 3')}</figcaption>
      </figure>
      <p><b>按组复用。</b>编码器前两层只有滑动窗口注意力（SWA）。往后每六层一组，首层用 Full 模式存主 KV 和索引键，每两处合一项。解码器只有第一层用 Full 模式，每处一项。其余层复用，四层 Reindex 只重新挑选要读的条目。按长序列整组折算，每个输入位置平均留下 3 ÷ 2 ＋ 1 ＝ 2.5 份全局条目。</p>
      <p><b>挑哪些位置读。</b>长输入下，解码器的首层给全部可见位置打分，自己选 512 项。它还按每块最高分挑最多 2,048 块，每块 8 个位置。后面的重排层只在这至多 16,384 个位置中另挑 512 项。若某块没进候选池，光靠后面的重排找不回来。Reuse 层沿用最近一次选出的下标。</p>
      <p><b>每项占多少。</b>第 14 页把主 KV 在位置旋转后量化成 FP4，每 16 个通道另记一个八位缩放值。局部 KV 对量化敏感，仍用 FP8。</p>
      ${fold('能从 890 反算到哪一步？',`<p>第 4 页说全局 KV 包括主 KV 和索引键。按第 14、22 页，一份主 KV 的 512 个通道用 256 字节，另加 32 个缩放字节，共 288 字节。平均每个输入位置的这部分约 2.5 × 288 ＝ 720 字节。</p>
        <p>用图 1 的 890 倒推，余下 170 字节，平均每份还差 68 字节。这个余数可用来检查索引键等开销有没有漏记。它来自本站倒算，原图没有列出每一段的内存布局。</p>
        <p>第 9 页的因果编码器和解码器（CED）让解码器的全局 KV 直接从编码器末层投影出来，长输入的大部分位置只需经过前半部。局部 KV 仍靠各层自己生成，所以预填还要走最后那一窗。</p>`)}
      ${refs(paper(10,'图 4 · 三种模式'),paper(11,'图 5 · 整块入选'),here('s2-2','压缩稀疏注意力 CSA2'),here('s2-3','主 KV 的精度'))}
      <h3>持久缓存还省了哪一半？</h3>
      <p>第 19 页说，在旧部署里，局部窗口就占了持久缓存的近一半。它的复用多在同一活跃会话的几分钟里。新部署只把编码器的局部窗口短存到每台主机拿出 10% 内存组成的池里。全局 KV 仍保留至少 72 小时。池里找不到局部状态时，就会遇到开头的情形。</p>
      <p>把旧持久存储记作约 8 份，移走约 4 份局部状态，余下 4 份全局状态再压到约 1 份。这是相同负载下长存空间的变化。内存池仍要占空间。用它去算整台机器、每次请求的价格，都会漏项。</p>
      ${fold('计算量、训练量与任务得分也各有单位',`<p>第 7、22 页记录 552B 骨干参数，另有 196B Engram 参数，预填和生成每个 Token 分别激活 8B 和 16B。图 2 把 BF16、FP8、FP4 运算按 1、0.5、0.25 加权，上下文从 4K 拉到 1M，单个输出 Token 的加权运算量只增加约四分之一。图里没有首字等待时间。</p>
        <p>45 万亿 Token 的图文预训练后，表 1 的基座模型在 MMLU-Pro 上从前代 Flash 的 68.3 到 74.1，MGSM 却从 85.7 到 80.2。图 6 的内部留出材料看每字节的比特数，越低越好，不能替代任务通过率。</p>
        ${refs(paper(5,'图 2'),paper(16,'算法 1 · 训练更新'),paper(24,'表 1 · 基座'),paper(25,'图 6 · 留出材料'))}`)}
    </section>`+
    `<section id="kv17-curve">
      <h2>调高力度，分数和输出都会一直涨吗？</h2>
      <p>第 34 页概括了准确率随力度单调上升的趋势。先把它当成一个假设，试试当前这幅图的实线能否逐段成立。另一句话有指定的样本。第 48 页 B.2 说图 11 的六组编码实验中，各组按轨迹计算的平均输出都随力度单调增长。先试 25 到 100，再找一小段。</p>
      ${lab('curve')}
      ${note('每幅图保留论文原来的双轴。起点和终点取自折线上实际画出的十个横坐标，不做插值。纵轴读数从 PDF 折线位置换算，显示到一位小数，属于估读。练习把同一条线上竖直距离不足 1 个 PDF 点的两点暂作难分，约合纸面 0.35 毫米。这条读图规则不能替代统计检验。')}
      <h3>正文说的走势，纸面上的测点</h3>
      <p>第 34 页列了三组端点。力度从 25 到 100，八项推理均值从 67.1% 到 76.3%，DeepSWE v1.1 配 mini-SWE 从 66.0% 到 74.2%，Terminal-Bench 2.1 配 DSH Minimal 从 82.4% 到 90.6%。端点都向上，足以保证中间不跌吗？</p>
      ${fold('对读第 34、48 页的概括和三个局部',`<p>图 11 下排中图，终端题配 DSH Minimal，90 到 100 的实线向下、虚线向上。回到 75 到 80，虚线也下降。图 12 右下的 SimpleQA-Verified，从 40 到 50 的实线明显向下。第 48 页附录 B.3 对八项推理题的概括也不能逐点套用。</p>
        <p>第 34 页用约 2.5 倍概括从 25 到 100 的输出量，还说 60–80 的预算不到最高档一半。回查图 9，左图在 75 和 100 约为 27 千、32 千。右图终端题从 25 到 100 约为 18 千到 88 千。把作者的概括当成每幅图的换算系数，和纸面读数对不上。</p>
        <p>这些局部足以推翻对<b>已画测点</b>的绝对说法。原图没给各点的不确定区间，单个下探也不足以保证下次必然降分。图 9 中图和表 4 的标题还分别写作 Pass@1 与 Resolved，记读数时要保留原指标名。</p>
        ${refs(paper(35,'图 9'),paper(48,'附录 B.2、B.3'),paper(49,'图 11'),paper(50,'图 12'))}`)}
      <p>第 30 页表 2 记录的是 <b>2026 年 9 月</b>的公开档位。low、high、max 各对应 50、75、100。25 是实验点。训练时，同一题同一力度的一组回答彼此比较。力度越高，每个推理 Token 的惩罚系数越小，总扣分有上限。这允许多想一会儿，没有规定一定要生成多少字。</p>
      <p>附录 C 的线性趋势还依赖一个局部假设，额外思考的边际收益大致按指数衰减，并且惩罚没有封顶。第 50–51 页明确提醒，实际轨迹长度可以偏离。若想给用户承诺五分钟内交稿，需要另测完整用时。</p>
      ${refs(paper(30,'表 2 · 三档映射'),here('s2-5','长度惩罚的条件'),source('learn/1/2/sec-2-3','产品 · 什么时候值得深查'))}
    </section>`+
    `<section id="kv17-frame">
      <h2>两列最高分，能写进同一份配置说明吗？</h2>
      <p>第 35 页的表 4 固定模型检查点、题目、解码设置和最大力度，列出六个框架家族共八种配置。两列最高分落在不同行（mini-SWE 的 74.2 与 DSH Minimal 的 90.6），而且每套配置同时改变了提示、工具与交互约定，直接用静态表对照原数与差异，避免把全表展开的行数统计做成多余控件。</p>
      ${staticFrameTable()}
      <p>各框架都用 Linux 容器、1M 上下文，最多 500 轮模型生成，温度 1.0，top-p 为 0.95。终端题不联网。深挖成绩时要回到第 47–48 页，团队没有额外加统一系统提示，各框架带来的提示、任务模板、工具定义和交互方式都可能不同。</p>
      <p>同样只给一个命令工具，mini-SWE 另有每轮调用和提交结束的约定。DSH Standard 有 26 个初始函数，PTC 让程序调用 24 个底层工具。另一篇 <a href="#source/DS-01/s2-2">插件文章</a>写的极简模式还包括文件编辑。要判断减工具是否有效，我会先固定版本、提示、任务和交互方式，只换工具表，再看具体哪些题翻了结果。</p>
      ${fold('少写一个版本号，会漏掉多大的差别？',`<p>表 4 的 Claude Code 用 2.1.251。表 5 给了四个版本。DeepSWE 解决率从 68.4 到 69.8，终端题通过率从 87.3 到 88.4。原表均值 68.9、87.8 由未舍入的成绩算出。仅凭这张表无法把浮动全部归因到版本更新。</p>
        ${paper(48,'看表 5 和工具说明')}`)}
      <h3>换一道题，领先还在吗？</h3>
      <p>第 33 页表 3 比较不同模型。Terminal-Bench 2.1 上 Flash 得 90.6，Opus-5 得 89.1。在 Terminal-Bench 4.0 上，两者为 31.2 和 51.8。第 6 页所称能完成现实中超过 95% 的任务，没有配套给出这批现实任务的抽样和分母。要估算自家的通过率，我会先留出一批有代表性的任务，事先定好怎样算完成。</p>
      <p>十二月的 <a href="#source/DS-04/f4-scale">Flash-1214 公告</a>另测了 Terminal-Bench 4.1，强调并行工具调用省下等待时间。它与这里的九月模型、2.1 和 4.0 分开读，无法把三个版本接成一条涨跌曲线。</p>
      ${refs(paper(35,'表 4 · 两列原数'),paper(33,'表 3 · 换题集'),here('s3-1','查看实验条件'))}
    </section>`+
    `<section id="kv17-cost">
      <h2>限时八小时，领先多少才够多付一笔复核费？</h2>
      <p>第 36 页图 10 让一个 Agent 和一个团队各做同一道题，按每次运行截止时已有的结果计分。下文用“单人”简称单个 Agent。试着保持时限不动，只给团队加复核费。</p>
      ${lab('cost')}
      ${note('纸面分数保留到两位小数，练习用这些公开读数作为计算输入。每点得分比显示到两位小数，比较用交叉相乘的原数。这里的点数全是假设，论文没有公布两边的总费用。')}
      <h3>先弄清百分号下面数的是什么</h3>
      <p><b>ProgramBench。</b>第一道 95% 用来选题。参考解通过至少 95% 的隐藏测试，才保留这道题，共 172 题。每题最多跑三次，计划每套配置 516 次。第二道门槛用来算 Almost@1，统计单次运行得分至少 0.95 的比例。每次运行单独计分。计划次数不能当作实收次数来倒推成功数。</p>
      <p><b>FrontierSWE v2。</b>从公开任务中去掉需要 GPU 的题，用另一个指标 Mean@5。最长时限 20 小时。每个题集各和自己的单人基线比较，不能把两个百分数相减来衡量题目难度。</p>
      <p>作者称这是初步实验，比较各自能找到的强配置。图中每个时限团队都领先。ProgramBench 到 12 小时两条线又都比 8 小时低。没有逐次过程，不能判定是否晚交改坏了早稿。用上面的假设账只能看结论对价格有多敏感。要回答<b>同预算谁交得更多</b>，还要固定总预算再看实际收回的成果，把失败、等待和人工复核都记进去。</p>
      <h3>这支团队练过什么？</h3>
      <p>第 35–36 页，组长能让队友只拿到委托（fresh），也能给一份已结束轮次的快照（fork）。两者都看同一份工作区。任务板更新会检查版本，建议写入范围没有给文件上锁。发消息能叫起空闲队友。只有组长能打断队友的当前轮次，组长还要合并、复查和测试。</p>
      <p>训练奖励既看任务结果，也鼓励委派和沟通。另一个扣分项按依赖图中最长的用时路径估算，用固定速率折算读写 Token 的时间，再加实测工具时间。这会减弱排队波动的影响。图 10 真正截稿时看的是经过了几小时。作者没有单独拿掉协作训练来比，不能断言只要多开几个会话就能复现。</p>
      ${fold('回看训练现场 · 为什么有些曲线中间断开？',`<p>第 25–27 页仍按监督微调、强化学习、在策略蒸馏推进。作者把主要改进归于数据和环境，造一道题得同时备好问题、可操作的环境与验证办法，收回轨迹后还要复核题目。运行框架和工具在沙盒里，工作容器把记录整理成统一格式。</p>
        <p>图 7 和图 8 中的断线标出合并不同训练结果后重新开始的一轮。横轴是累计强化学习步数。第 28–31 页还讨论了计时干扰、样本先后和版本差异。短回答先回来会使早期批次偏短。异步调度按收齐的样本数继续派题，另用分数据集并发限制等办法控制偏差。过旧检查点产生的 Token 可以在训练损失中排除。</p>
        <p>我会把验证材料与答题权限分开，在相同负载下复查超时，另记每道题用的版本和核验方式。训练时筛选样本的做法，不能直接用来删掉评测里没做完的题。</p>
        ${refs(paper(27,'图 7 · 单框架训练'),paper(28,'图 8 · 合并前后'),here('s2-5','任务、验证器与调度'))}`)}
      <p>换到经常要互相补上下文的工作，我会先试一个主循环。Anthropic 在客服例子中合并了助手，等待缩短，也出现了原来能通过、合并后却出错的流程。若有可独立核查的长任务，再比较同限时和同成本的两组结果。还得亲自检查消息何时送到。十二月的 DSH 手册明确说，只改任务板不会唤醒空闲同事。</p>
      ${refs(here('s2-6','九月实验的消息箱'),source('source/DS-19/s2-4','十二月的任务板'),source('source/Anth-22/s2','何时合回主循环'),source('learn/0/1/flow-cost','换个组合查总成本'),source('learn/1/9/sec-9-2','并行之后谁来复核'))}
    </section>`+
    `<section id="kv17-atlas">
      <h2>市志交印，四卷索引交给谁？</h2>
      <p class="ft-intro">编辑部拿同样四卷试了独编和合编两种做法，想为下一批选方案。索引核对分至少 95 才算一卷合格。每组都算四卷，没交的仍占一卷。</p>
      <p>印厂只取交印时的最新稿。两种交印时刻用同一套报价。独编包干，合编另收复核费，费用不会为负。先给出一次有依据的推荐，再找一个能让你改口的条件。费用未查时，只有排名仍可能改变才暂缓。</p>
      ${lab('atlas')}
      ${note('虚构的编辑部试印。按最新稿取舍是这家印厂的约定。切换交印时间和复核报价，是拿另一种条件重读同一组记录，不会交出文件。')}
      <p>回到你自己的工作，哪一项最容易被漏掉？一段以为不用再算的输入，一次没赶上截止的尝试，还是接手人最后半小时的核对？把它单列出来，再看原来的决定。</p>
      ${refs(here('experiment','再查旧输入'),here('kv17-curve','换两点检验'),here('kv17-cost','回到两组限时结果'),here('s9-2','哪些条件要重测'))}
    </section>`
  }
  function layerCells(letters){
    return [...letters].map(c=>'<i class="kv17-cell-'+c+'">'+(c==='r'?'–':c)+'</i>').join('')
  }
  window.studyFeatures['DS-17']={title:'只添了 32 个 Token，哪一段还得重算？',menu,render,mount}
})()
