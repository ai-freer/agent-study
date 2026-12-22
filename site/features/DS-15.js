;(()=>{
  'use strict'
  const menu=[
    ['experiment','前缀多一个位置'],
    ['v4-machinery','一张图的两种基线'],
    ['v4-fork','追问能借到哪一段'],
    ['v4-mix','重排图 9 的样本'],
    ['v4-trials','三种不能互换的成绩'],
    ['v4-exhibit','海边画展的八张签']
  ]
  const media=[1,6,9,11,14,15,22,28,29,30,31,32,38,39,40,41,43,44,55,56,57,58]
  const page=(n,t)=>`<button type="button" class="ft-text" data-exhibit="${media.indexOf(n)}" aria-haspopup="dialog">${t||'放大第 '+n+' 页'} ⤢</button>`
  const source=(path,t)=>`<a href="#source/${path}">${t}</a>`
  const own=(part,t)=>source('DS-15/'+part,t)
  const book=(part,t)=>`<a href="#learn/${part}">${t}</a>`
  const refs=(...items)=>`<div class="ft-source v4-refs">${items.join(' ')}</div>`
  const aside=t=>`<p class="ft-note">${t}</p>`
  const fold=(k,t,html)=>`<details data-v4-fold="${k}"><summary>${t}</summary>${html}</details>`
  const pairs=rows=>`<dl class="v4-pairs">${rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`
  const fmt=n=>n.toLocaleString('en-US')
  const button=(key,t,cls='',props='')=>`<button type="button" data-v4="${key}" class="${cls}" ${props}>${t}</button>`
  const toggle=(k,t,on,cls='')=>button(k,t,cls,`aria-pressed="${on}"`)
  const group=(...items)=>`<div class="ft-actions v4-actions">${items.join('')}</div>`
  const field=(k,t,options,v,disabled=false)=>`<label class="v4-field"><span>${t}</span><select name="v4-${k}" data-v4="${k}"${disabled?' disabled':''}>${options.map(([key,label])=>`<option value="${key}"${String(v)===String(key)?' selected':''}>${label}</option>`).join('')}</select></label>`
  const grid=(...items)=>`<div class="v4-fields">${items.join('')}</div>`

  // The original PNG stays unmodified. Crop coordinates refer to the A4 PDF in points.
  const plate=(n,[left,top,right,bottom],alt,caption,max=760)=>{
    const width=right-left,height=bottom-top
    return `<figure class="v4-paper" style="max-width:${max}px">
      <div style="aspect-ratio:${width}/${height}">
        <img src="local-media/DS-15/p${String(n).padStart(2,'0')}.png" alt="${alt}" width="1671" height="2362" loading="lazy" style="width:${595.276*100/width}%;left:-${left*100/width}%;top:-${top*100/height}%">
      </div><figcaption>${page(n)}　${caption}</figcaption>
    </figure>`
  }
  function record(s,context,title,body){
    s.note={title,body}
    s.log=[{context,title,body},...s.log]
  }
  const result=(s,id)=>s.note?`<div class="v4-reply"><strong tabindex="-1" data-v4-answer aria-describedby="v4-reply-${id}">${s.note.title}</strong><div id="v4-reply-${id}">${s.note.body}</div></div>`:''
  const base=()=>({note:null,log:[]})

  // Figure 6 uses the minimum common block. Count positions in a single
  // layer, not bytes, FLOPs or end-to-end inference time.
  const marks=[8191,8192,8063,8190,8447,9215]
  const policies={p1024:'每 1,024 个位置存一份',p256:'每 256 个位置存一份',p2048:'每 2,048 个位置存一份',full:'Full · 全存',zero:'Zero · 不存滑窗'}
  const models={pro:'Pro · 61 层',flash:'Flash · 43 层'}
  const guesses={more:'要多算',same:'一样多',less:'能少算'}
  const initCache=()=>({...base(),hit:8191,policy:'p1024',model:'pro'})
  function ledger(n,s){
    const p=s.policy.startsWith('p')?Number(s.policy.slice(1)):0
    const layers=s.model==='pro'?61:43
    const cut=p?Math.floor(n/p)*p:s.policy==='full'?n:Math.max(0,n-layers*128)
    const writes=p?cut/p*128:s.policy==='full'?n:0
    return {n,p,cut,writes,redo:n-cut,layers,csa:Math.floor(n/4),hca:Math.floor(n/128),ct:n%4,ht:n%128}
  }
  // Eight groups show the 1,024-position block containing the last token.
  // A double rim marks an actual stored SWA checkpoint.
  function tape(a,tag){
    const begin=Math.ceil(a.n/1024)*1024-1024
    const bars=Array.from({length:8},(_,i)=>{
      const from=begin+i*128,to=from+128
      const loaded=Math.max(0,Math.min(128,a.cut-from))
      const replay=Math.max(0,Math.min(a.n,to)-Math.max(a.cut,from))
      const line=a.p&&to<=a.n&&to%a.p===0
      const x=i*132+2
      return `<rect x="${x}" y="6" width="128" height="52" class="v4-blank"/>
        ${loaded?`<rect x="${x}" y="6" width="${loaded}" height="52" class="v4-done"/>`:''}
        ${replay?`<rect x="${x+loaded}" y="6" width="${replay}" height="52" class="v4-redo" fill="url(#v4-ink-${tag})"/>`:''}
        ${line?`<rect x="${x+5}" y="12" width="118" height="40" class="v4-mark"/>`:''}`
    }).join('')
    return `<div class="v4-axis"><span>${fmt(begin+1)}</span><span>${fmt(begin+1024)}</span></div>
      <svg class="v4-tape" viewBox="0 0 1056 64" preserveAspectRatio="none" aria-hidden="true">
        <defs><pattern id="v4-ink-${tag}" width="21" height="21" patternUnits="userSpaceOnUse"><path d="M-1 1L1 -1 M0 21L21 0 M20 22L22 20"/></pattern></defs>
        ${bars}
      </svg>`
  }
  function windowRow(a,tag){
    const sw=a.p?'最近快照到 '+fmt(a.cut):a.writes?'只读最后 128 个滑窗位置':'按 '+a.layers+' 层，重算最后 '+fmt(a.redo)+' 个位置'
    return `<div class="v4-date" data-v4-snapshot="${tag}">
      <div class="v4-head"><b>${tag==='old'?'原':'新'}前缀　${fmt(a.n)}</b><span>${sw}</span></div>
      ${tape(a,tag)}
      <div class="v4-totals"><span>每层已存位置 <b data-v4-write>${fmt(a.writes)}</b></span><span>需重算位置 <b data-v4-redo>${fmt(a.redo)}</b></span></div>
    </div>`
  }
  function compressed(a){
    return `<div class="v4-blocks" data-v4-blocks="${a.n}">
      <b>前缀 ${fmt(a.n)} 个 Token</b>
      ${[['CSA',a.csa,a.ct,4],['HCA',a.hca,a.ht,128]].map(([k,total,tail,size])=>`<div>
        <span>${k}　${fmt(total)} 项</span><span>尾部 ${tail} / ${size}</span>
        <div class="v4-track" aria-hidden="true"><i style="width:${100*tail/size}%"></i></div>
      </div>`).join('')}
    </div>`
  }
  function cacheView(s){
    const a=ledger(s.hit,s)
    const b=s.note?ledger(s.hit+1,s):null
    return grid(field('hit','共享前缀长度（Token）',marks.map(n=>[n,fmt(n)]),s.hit),field('policy','滑窗怎样写进 SSD',Object.entries(policies),s.policy),
      field('model','模型',Object.entries(models),s.model))+
      `<figure class="v4-roll">
        ${windowRow(a,'old')}${b?windowRow(b,'new'):''}
        <figcaption>${a.p?'内框是已经写下的快照。':''}每格 128 个位置。斜线段需要重算，实底段无须重算，空白在前缀外。图只画末位所在的 1,024 个位置，读数按整个前缀算。${b&&a.n%1024===0?'新增一位进入下一区间，请看两行端点。':''}</figcaption>
      </figure>
      ${result(s,'cache')}
      ${s.note?group(button('cache-again','回到前一位')):`<p class="v4-q">前缀再多 1 个 Token，恢复滑窗的重算长度会怎样？</p>${group(...Object.entries(guesses).map(([k,t])=>button('guess-'+k,t)))}`}
      <div class="v4-cut"><b>另看压缩分支</b><span>每种各取一层。进度条只画还没凑齐的一组。</span></div>
      <div class="v4-joined">${compressed(a)}${b?compressed(b):''}</div>`
  }
  function cacheAct(s,k,v){
    if(!k.startsWith('guess-')){
      if(k!=='cache-again')s[k]=k==='hit'?Number(v):v
      const a=ledger(s.hit,s)
      return '共享前缀 '+fmt(s.hit)+'。恢复滑窗重算 '+fmt(a.redo)+' 个位置。'
    }
    const a=ledger(s.hit,s),b=ledger(s.hit+1,s),guess=k.slice(6)
    const delta=b.redo-a.redo
    const right=guess===(delta<0?'less':delta>0?'more':'same')
    const reason=a.p?(
      b.cut!==a.cut?'多出的一个位置刚好够存新快照。每层多写了 128 个位置，恢复时能从 '+fmt(b.cut)+' 接着读。':
        '还没到下一个快照。两次都从 '+fmt(a.cut)+' 往后算，多走了一个位置。'
    ):a.writes?'每个位置都存，末尾 128 个都能读到。多写 1 个位置，滑窗仍无须重算。':
      '两份前缀都长于 '+a.layers+' × 128。按论文给的充分长度，各自从末尾往前数 '+fmt(a.redo)+' 个位置。换层数会改变这个数。'
    record(s,models[s.model]+'，'+policies[s.policy]+'，'+fmt(a.n)+' → '+fmt(b.n)+'。猜“'+guesses[guess]+'”。',
      (right?'猜中了。':'看两次的起点。')+'滑窗重算从 '+fmt(a.redo)+' 变成 '+fmt(b.redo)+' 个位置。',
      reason+' 每层累计存下的滑窗位置从 '+fmt(a.writes)+' 变成 '+fmt(b.writes)+'。'+
      'CSA 尾部 '+a.ct+' → '+b.ct+'，HCA 尾部 '+a.ht+' → '+b.ht+'。'+(b.ht===0?'这次也凑齐了一个 128 位的压缩块。':'压缩分支还留有尾部。'))
  }

  // Figure 7. The numbers are a local counterexample, not measured tokens.
  // Each fragment is treated atomically; a changed fragment differs from its first token.
  const clips={
    u:['第一问',8192,'human'],one:['思考 1.1',32,'model'],t1:['调用和回件 1',256,'tool'],
    two:['思考 1.2',64,'model'],t2:['调用和回件 2',128,'tool'],three:['思考 1.3',32,'model'],
    a:['第一答',128,'model'],g:['思考 1',64,'model'],q:['追问',32,'human']
  }
  const paths={native:'图 7a · 工具调用',chat:'图 7b · 普通对话',sim:'回件写成用户消息'}
  const copies={hot:'上一轮已缓存',cold:'缓存已清空'}
  const initFork=()=>({...base(),route:'native',copy:'hot',remove:false,inspected:false})
  const volume=list=>list.reduce((n,k)=>n+clips[k][1],0)
  const isTool=k=>clips[k][2]==='tool'
  const endpoint=k=>k==='none'?'没有可借的片段':k==='unknown'?'资料还不够':clips[k][0]
  function streams(s){
    const simulated=s.route==='sim'
    const old=s.route==='native'?['u','one','t1','two','t2','three','a']:simulated?['u','t1','t2','three','a']:['u','g','a']
    let current=s.route==='native'?old.filter(k=>!s.remove||!isTool(k)):
      simulated?(s.inspected?['u','t1','t2','a']:null):['u','a']
    if(current)current=[...current,'q']
    const unsure=!current&&s.copy==='hot'
    let count=0
    if(s.copy==='hot'&&current)while(count<old.length&&old[count]===current[count])count++
    const key=unsure?'unknown':count?old[count-1]:'none'
    const kept=unsure?null:volume(old.slice(0,count))
    return {old,current,key,kept,count,extra:current?volume(current)-kept:null}
  }
  function clipName(k,sim){
    return sim&&isTool(k)?'用户代述 '+k.slice(1):clips[k][0]
  }
  const endpointName=(k,sim)=>clips[k]?clipName(k,sim):endpoint(k)
  function forkView(s){
    const a=streams(s),sim=s.route==='sim',pick=s.pick
    const fragment=(k,i,answer)=>{
      const [_,size,color]=clips[k],name=clipName(k,sim)
      const role=sim&&isTool(k)?'human':color
      const cls='v4-fragment v4-'+role+(answer&&i<a.count?' v4-used':'')
      const tag=`<span>${name}</span> <b>${fmt(size)} 位</b>`
      return answer?`<div class="${cls}">${tag}</div>`:toggle('end-'+k,tag,pick===k,cls)
    }
    return grid(field('route','上轮的对话方式',Object.entries(paths),s.route),field('copy','旧的计算结果',Object.entries(copies),s.copy))+
      (s.route==='native'?group(toggle('trim',s.remove?'恢复两组工具记录':'下轮移走两组工具记录',s.remove))+
        aside('这里另做一次删减假设。只移出调用和回件，两者之间的思考标签仍在。没有启用时，整串按图 7a 接续。'):
        sim?aside('这份模拟记录里，两次回话都标成 user。旧记录实际只见最后一段思考。'+(s.inspected?'补到的记录写着，这次追问清了上一轮的思考，保留两条用户代述。':'下一轮采用什么规则还要核对。')):
          aside('图 7b 的对话没有调用工具。这里把图中的首问、首答和第二问拿来对照。'))+
      `<p class="v4-q">到哪一段为止，还能直接借上轮的计算？点最后一段，或选下方的例外。</p>
      <div class="v4-stream-title"><b>上一轮实际输入和输出</b><span>段长共 ${fmt(volume(a.old))} 个 Token</span></div>
      <div class="v4-stream">${a.old.map((k,i)=>fragment(k,i,false)).join('')}</div>
      ${group(toggle('end-none',endpoint('none'),pick==='none'),toggle('end-unknown',endpoint('unknown'),pick==='unknown'))}
      ${result(s,'fork')}
      ${s.note&&a.current?`<div class="v4-stream-title"><b>接入追问时的输入</b><span>双线段沿用缓存</span></div>
        <div class="v4-stream">${a.current.map((k,i)=>fragment(k,i,true)).join('')}</div>`:''}
      ${sim&&!s.inspected?group(button('inspect','补查这次追问的实际输入')):''}`
  }
  function forkAct(s,k,v){
    s.pick=''
    if(k==='route'){
      s.route=v
      s.inspected=false
      s.remove=false
      return paths[v]+'。已换一份练习记录。'
    }
    if(k==='copy'){
      s.copy=v
      return copies[v]+'。重新选择前缀。'
    }
    if(k==='trim'){
      s.remove=!s.remove
      return s.remove?'下轮移走两组工具记录。':'下轮保留两组工具记录。'
    }
    if(k==='inspect'){
      s.inspected=true
      return '补到这一例的输入。旧思考被清掉，两条用户代述还在。请再判断一次。'
    }
    const a=streams(s),sim=s.route==='sim',guess=k.slice(4)
    s.pick=guess
    const name=id=>endpointName(id,sim)
    const context=paths[s.route]+'，'+copies[s.copy]+(s.remove?'，另移走工具记录':'')+(sim?s.inspected?'，已查下轮':'，未查下轮':'')+'。选“'+name(guess)+'”。'
    if(a.key==='unknown'){
      record(s,context,guess==='unknown'?'确实还不能定到哪一段。':'单凭代述的身份，定不了最后一段。',
        '报告只说这类框架可能错过工具路径。最后一段思考若移出，第一答就会提前。请补查送入下一轮的片段。')
      return
    }
    const match=guess===a.key
    let why=''
    if(s.copy==='cold')why='旧副本已经清空。即使两轮文字完全相同，也没有现成的计算可借。'
    else if(s.route==='chat')why='第一问后直接接第一答，原来的思考 1 不在新输入里。'
    else if(sim)why='补查时仍看到了两条用户代述。之后直接接第一答，与旧串从思考 1.3 处开始不同。'
    else if(s.remove)why='第一问和思考 1.1 没动。旧串接调用，新串接思考 1.2。后面的文字即使相同，也接不上旧前缀。'
    else why='工具模式按图 7a 保留三段思考和两组工具记录，接上第一答，再追加追问。'
    if(a.extra==null){
      record(s,context,(match?'判断相符。':'先看副本。')+'可借 0 个 Token。',why+' 这次还没有核实下轮输入的长度，不能报出要补算的数。')
      return
    }
    record(s,context,(match?'判断相符。':'对齐两份输入。')+(a.count?'可借到“'+name(a.key)+'”。':'没有可借的片段。'),
      why+' 新输入 '+fmt(volume(a.current))+'，可借 '+fmt(a.kept)+'，余下 '+fmt(a.extra)+' 个 Token。三项辅助工作若各自补一遍，共 '+fmt(a.extra*3)+'。先共用一次再分开，只补 '+fmt(a.extra)+'。这里不计各自追加的指令与输出。')
  }


  // Figure 9 prints two decimal places. Work in hundredths of MMR on
  // each of ten slots so that 0.794 and 0.795 have different outcomes.
  const lengths=[8,16,32,64,128,256,512,1024]
  const scores={pro:[90,85,94,90,92,82,66,59],flash:[91,84,87,85,87,76,60,49]}
  const curve={pro:'Pro-Max',flash:'Flash-Max'}
  const proposals={both:'两款都留',pro:'只留 Pro',flash:'只留 Flash',none:'两款都不留'}
  const initMix=()=>({...base(),volumes:[0,0,0,0,7,1,1,1],from:-1,line:800,floor:0,plan:''})
  const decimal=n=>(n/100).toFixed(2)
  const mean=n=>(n/1000).toFixed(3)
  const vector=s=>lengths.map((n,i)=>s.volumes[i]?n+'K×'+s.volumes[i]:'').filter(Boolean).join('、')
  function measure(s,kind){
    let sum=0,low=Infinity
    const parts=[]
    lengths.forEach((n,i)=>{
      if(!s.volumes[i])return
      const score=scores[kind][i]
      sum+=score*s.volumes[i]
      low=Math.min(low,score)
      parts.push(decimal(score)+'×'+s.volumes[i])
    })
    return {sum,low,pass:sum>=s.line&&low>=s.floor,formula:'（'+parts.join(' ＋ ')+'）÷ 10'}
  }
  function mixView(s){
    const pro=measure(s,'pro'),flash=measure(s,'flash')
    const revealed=Boolean(s.plan&&s.note)
    const lines=lengths.map((n,i)=>{
      const v=s.volumes[i]
      const caption=s.from===i?'撤回选择':s.from===-1?(v?'移出一份':'空档'):'移到这档'
      return `<div class="v4-bucket">
        <b>${n}K</b><span>${decimal(scores.pro[i])}</span><span>${decimal(scores.flash[i])}</span>
        ${button('bucket-'+i,`<i aria-hidden="true">${Array.from({length:v},()=>'<u></u>').join('')}</i><b>${v} 份</b>`,
          'v4-move',`aria-label="${n}K，${v} 份，${caption}" aria-pressed="${s.from===i}" ${!v&&s.from===-1?'disabled':''}`)}
      </div>`
    }).join('')
    return `<p class="v4-q">安排十份复测。点有份数的一行，再点另一行，就能转移一份。</p>
      <div class="v4-bucket v4-key"><b>长度</b><b>Pro</b><b>Flash</b><b>计划份数</b></div>
      ${lines}
      <p class="v4-track-note">${s.from<0?'合计 10 份。两款都用 Max 档，数值为图 9 的平均 MMR。':'已挑中 '+lengths[s.from]+'K 的一份。再点本行取消，点其他行移入。'}</p>
      <p class="v4-measure" data-v4-live-mean>${revealed?`本轮加权均值　Pro-Max <b>${mean(pro.sum)}</b>　Flash-Max <b>${mean(flash.sum)}</b>`:'提交判断后公布两款加权均值与逐档下限核对。'}</p>
      ${group(button('mix-short','全部改成 8K'),button('mix-long','全部改成 1024K'))}
      ${grid(field('line','加权均值至少为',[600,750,780,800,850,900].map(v=>[v,mean(v)]),s.line),
        field('floor','每个有份数的档位',[0,50,60,75].map(v=>[v,v?'最低 '+decimal(v):'不另设下限']),s.floor))}
      <p class="v4-q">按份数加权，碰线也算。哪些型号值得进下一轮复测？</p>
      ${group(...Object.entries(proposals).map(([id,t])=>button('plan-'+id,t,'',`aria-pressed="${id===s.plan}" ${s.from>=0?'disabled':''}`)))}
      ${result(s,'mix')}`
  }
  function mixAct(s,k,v){
    s.plan=''
    if(k.startsWith('bucket-')){
      const pos=Number(k.slice(7)),origin=s.from
      if(origin<0){
        s.from=pos
        return '从 '+lengths[pos]+'K 移出一份。请选择目标。'
      }
      s.from=-1
      if(origin===pos)return '已取消移动。分布没变。'
      s.volumes=s.volumes.map((n,i)=>n+(i===pos?1:i===origin?-1:0))
      return '转移了一份。现在是 '+vector(s)+'。'
    }
    const cancelled=s.from>=0?'原定的移动已取消。':''
    s.from=-1
    if(k==='mix-short'||k==='mix-long'){
      s.volumes=lengths.map((_,i)=>i===(k==='mix-short'?0:7)?10:0)
      return cancelled+'现在是 '+vector(s)+'。'
    }
    if(k==='line'||k==='floor'){
      s[k]=Number(v)
      return cancelled+'已换筛选条件。份数没变。'
    }
    const pro=measure(s,'pro'),flash=measure(s,'flash')
    s.plan=k.slice(5)
    const ok=s.plan===(pro.pass?flash.pass?'both':'pro':flash.pass?'flash':'none')
    const cutoff='均值至少 '+mean(s.line)+(s.floor?'，各档至少 '+decimal(s.floor):'，不另设逐档下限')
    const floorTag=a=>s.floor?(a.low>=s.floor?'（已过下限）':'（低于下限 '+decimal(s.floor)+'）'):'（未另设逐档下限）'
    const detail=(tag,a)=>`<p><b>${curve[tag]}</b>　${a.formula} ＝ <b>${mean(a.sum)}</b>。用到的最低档分数为 ${decimal(a.low)}${floorTag(a)}。</p>`
    const diagnose=(tag,a)=>{
      const picked=s.plan==='both'||s.plan===tag
      if(picked===a.pass)return ''
      const meanOK=a.sum>=s.line,floorOK=!s.floor||a.low>=s.floor
      if(picked){
        if(!meanOK&&!floorOK)return curve[tag]+' 加权均值 '+mean(a.sum)+' 低于门槛 '+mean(s.line)+'，且所用最低档 '+decimal(a.low)+' 低于下限 '+decimal(s.floor)+'（需逐档查最低分）。'
        if(!floorOK)return curve[tag]+' 加权均值 '+mean(a.sum)+' 已过线，但所用最低档 '+decimal(a.low)+' 低于下限 '+decimal(s.floor)+'，算过均值还要逐档查最低分。'
        return curve[tag]+(s.floor?' 所用各档最低 '+decimal(a.low)+' 都已过下限 '+decimal(s.floor)+'，但':' ')+'加权均值 '+mean(a.sum)+' 低于门槛 '+mean(s.line)+'（按三位小数比较）。'
      }
      if(a.sum===s.line){
        return curve[tag]+(s.floor?' 所用各档都已过下限 '+decimal(s.floor)+'，且':' ')+'加权均值 '+mean(a.sum)+' 恰好达到门槛 '+mean(s.line)+'（碰线也算），不应淘汰。'
      }
      return curve[tag]+' 均值 '+mean(a.sum)+' 达标'+(s.floor?'且所用各档最低 '+decimal(a.low)+' 都已过下限 '+decimal(s.floor)+'，属于双达标，':'，')+'被误判淘汰。'
    }
    const hint=ok?'只筛到下一轮，仍要换真实材料验证。':[diagnose('pro',pro),diagnose('flash',flash)].filter(Boolean).join('')
    record(s,vector(s)+'。'+cutoff+'。选“'+proposals[s.plan]+'”。',
      ok?'这一份计划与门槛相符。':'圈选和门槛没有对上。',
      detail('pro',pro)+detail('flash',flash)+'<p>'+hint+'</p>')
  }

  // A paired, fictional test. Identifiers are literal inventory codes.
  // V4 exact prefix reuse preserves identical outputs; V4.1 bounded replay
  // approximates the suffix and can alter visible answers even without edits.
  const catalog=['北馆 12','东馆 27','南馆 08','西馆 30','北馆 21','东馆 72','南馆 80','西馆 03']
  const runs={
    shared:{title:'仅复用旧计算',warm:true,notes:false},
    guide:{title:'仅补出处索引',warm:false,notes:true},
    both:{title:'复用并补索引',warm:true,notes:true}
  }
  const cacheModes={
    v4:'V4 精确复用（逐位一致）',
    v41:'V4.1 有界近似回放'
  }
  const findings={keep:'按此改法进入试用',recheck:'暂缓试用，保留复核',pair:'拆分变量，另做对照'}
  const wallReasons={
    exact:'原样续算：只省计算，不修原错',
    warmup:'熟读前文：复用可顺带修掉串号',
    approx:'近似恢复：后缀会漂移，须逐行重核',
    approxSame:'复用均只省时：输出不变免重核',
    confound:'同改两项：结果无法归因到单项',
    single:'冷读本卷全对：换卷仍须另验',
    partial:'冷读本卷仍串号：未达八幅全对',
    crossVol:'本卷过关即通用：其余画卷可沿用'
  }
  const initWall=()=>({...base(),folder:'a',mode:'v4',variant:'both',trial:null,marked:[],basis:'',opinion:''})
  const rowCode=i=>'第 '+(i+1)+' 幅'
  const folderLabel=a=>a==='a'?'春潮 · 甲卷':'春潮 · 乙卷'
  const misses=a=>a.map((val,i)=>val===i?-1:i).filter(i=>i>=0)
  function replay(folder,id,mode='v4'){
    const a=folder==='a'
    const wrong=a?[0,1,6,3,4,5,2,7]:[4,1,2,3,0,5,6,7]
    if(!id)return wrong
    const r=runs[id]
    if(!r.notes){
      if(r.warm&&mode==='v41')return a?[0,1,6,3,7,5,2,7]:[4,1,2,6,0,5,6,7]
      return wrong
    }
    if(r.warm&&mode==='v41')return a?[0,1,2,3,7,5,6,7]:[0,1,2,3,0,5,6,7]
    return a?[0,1,2,3,4,5,6,7]:[0,1,2,3,0,5,6,7]
  }
  function wallView(s){
    const baseAnswers=replay(s.folder),r=s.trial&&runs[s.trial]
    const warm=runs[s.variant].warm
    const out=r?replay(s.folder,s.trial,s.mode):null
    const headings=`<div class="v4-works v4-key"><b>画序</b><b>馆藏簿</b><b>原做法</b>${r?'<b>改后</b>':''}</div>`
    const rows=catalog.map((val,i)=>{
      const left=`<b>${i+1}</b> <span>${val}</span> <span>${catalog[baseAnswers[i]]}</span>`
      return r?button('row-'+i,left+` <span>${catalog[out[i]]}</span>`,'v4-works v4-work',
        `aria-pressed="${s.marked.includes(i)}" aria-label="${rowCode(i)}，馆藏簿 ${val}，原做法 ${catalog[baseAnswers[i]]}，改后 ${catalog[out[i]]}"`):
        `<div class="v4-works">${left}</div>`
    }).join('')
    return grid(field('folder','复查哪一卷',[['a',folderLabel('a')],['b',folderLabel('b')]],s.folder),
      field('mode','复用采用哪一代机制',warm?Object.entries(cacheModes):[['cold','冷读整卷（未启用复用）']],warm?s.mode:'cold',!warm))+
      field('variant','这次怎样改',Object.entries(runs).map(([k,x])=>[k,x.title]),s.variant)+
      (r?'':group(button('run','取出配对结果','ft-primary')))+
      `<p class="v4-measure">原做法　冷读整卷，没有索引。${r?'改后　'+(r.warm?cacheModes[s.mode]:'冷读整卷')+'，'+(r.notes?'有索引。':'没有索引。'):''}</p>
        <div class="v4-sheet ${r?'v4-running':''}">${headings}${rows}</div>`+
      (r?`<p class="v4-track-note">${s.marked.length?'圈了'+s.marked.map(rowCode).join('、')+'。':'还没有圈出串号。'}只圈改后仍与馆藏簿不符的行。若全对，保持空白。</p>
        ${field('basis','按哪条原文机制与条件作判断',[['','先选一条依据'],...Object.entries(wallReasons)],s.basis)}
        <p class="v4-q">你会怎么处理这次对照？</p>
        ${group(...Object.entries(findings).map(([k,t])=>button('decide-'+k,t,'',`aria-pressed="${s.opinion===k}" ${s.basis?'':'disabled'}`)))}
        ${result(s,'wall')}`:aside('上表是原做法。选择改法，取两次回答来比。'))
  }
  function wallAct(s,k,v){
    s.opinion=''
    if(k==='folder'||k==='variant'||k==='mode'){
      if(k==='mode'&&!runs[s.variant].warm)return '当前改法冷读整卷，不涉及复用机制。'
      s[k]=v
      s.trial=null
      s.marked=[];s.basis=''
      return '已换条件，尚未核对改后的回答。旧对照留在下方。'
    }
    if(k==='basis'){
      s.basis=v
      return v?'已选依据「'+wallReasons[v]+'」。再选处理决定。':'已清空依据。'
    }
    if(k==='run'){
      s.trial=s.variant
      s.marked=[];s.basis=''
      return '调出改后八条回答。请按馆藏簿逐行核对。'
    }
    if(k.startsWith('row-')){
      const pos=Number(k.slice(4)),on=s.marked.includes(pos)
      s.marked=on?s.marked.filter(i=>i!==pos):[...s.marked,pos].sort((a,b)=>a-b)
      return (on?'撤下':'圈出')+rowCode(pos)+'。已圈 '+s.marked.length+' 行。'
    }
    const test=runs[s.trial],output=replay(s.folder,s.trial,s.mode),bad=misses(output)
    const dual=test.warm&&test.notes
    const correct=dual?'pair':bad.length?'recheck':'keep'
    const rightBasis=dual?'confound':!test.notes?(s.mode==='v41'?'approx':'exact'):bad.length?'partial':'single'
    const extra=s.marked.find(i=>!bad.includes(i)),missing=bad.filter(i=>!s.marked.includes(i))
    const evidenceOK=extra===undefined&&!missing.length
    s.opinion=k.slice(7)
    const decisionOK=s.opinion===correct
    const basisOK=s.basis===rightBasis
    const allOK=decisionOK&&evidenceOK&&basisOK
    const keepParts=[evidenceOK?'圈选':'',basisOK?'依据':'',decisionOK?'处置':''].filter(Boolean)
    const fixParts=[evidenceOK?'':'圈选',basisOK?'':'依据',decisionOK?'':'处置'].filter(Boolean)
    const title=allOK?'这次核对有据。':keepParts.length?keepParts.join('与')+'可留，再核'+fixParts.join('与')+'。':'圈选、依据和处置都要再核。'
    const evidence=evidenceOK?(bad.length?'改后仍串号的是'+bad.map(rowCode).join('、')+'。':'改后的八条和馆藏簿相符。'):
      (extra!==undefined?rowCode(extra)+'改后和馆藏簿都写着“'+catalog[extra]+'”，这一圈得再看。':'')+
      (missing.length?'还有 '+missing.length+' 处改后串号没圈出。':'')
    const basisNote=basisOK?'':(
      s.basis==='warmup'?'复用旧计算只跳过前缀重算，不会让模型更熟悉正文，也不会顺带修掉原有串号。':
      s.basis==='approxSame'?'只有精确前缀复用才保持输出逐位一致，按有限窗口近似回放可能改变后缀输出，不能跳过逐行重核。':
      s.basis==='crossVol'?'这一卷过关不代表乙卷或更长文本同样过关，不能据此跳过换卷复验。':
      dual?(s.mode==='v41'&&s.basis==='approx'?(bad.some(i=>!misses(replay(s.folder)).includes(i))?'即便改后出现了原做法没有的新串号，本组同时改了复用与补索引两个变量，先核对是否存在混杂变动。':'本组同时改了复用与补索引两个变量，不能直接归因给单一近似回放机制，先核对是否存在混杂变动。'):'先看本组一共同时改动了几个变量，能否归因给单项机制。'):
      !test.notes?((s.basis==='partial'||s.basis==='single'?'本组启用了前缀复用且未补索引，不属于冷读仅补索引分支。':'')+(s.mode==='v41'?'对比 V4.1 改后与原做法的八行输出：有没有新增或变化的串号？':'对比 V4 改后与原做法的八行输出：输入文字和结果是否完全一致？')):
      bad.length?'先确认本组只改了哪一项，以及八幅是否全部对齐。':'先确认本组是否只改了一项，以及八幅是否全部对齐。'
    )
    const verdict=!allOK?(decisionOK?'':'再把圈出的实测结果与本组改动项数对应到处置决定。'):
      dual?'复用前缀和补索引同时变了。要单独评价一种改法，须另取一组只改一项的结果。'+
        (bad.length?'这次也没有找齐。':'即使全对，也分不清是哪项带来的变化。'):
      bad.length?(test.warm?(s.mode==='v41'?'V4.1 有界近似回放可能改变后缀输出，这次甚至新增了串号，不能沿用 V4 精确复用不改输出的假设。':'V4 精确复用不改送入文字，只省计算，原本串号的行仍与原做法相同。'):'这一卷补过索引，仍有编号对不上。')+
        '按约定，八幅都能核对才可试用。':
        '只补了出处索引。原来串号的两幅都已对齐。这一卷满足试用条件，换到乙卷、更长文本或改用近似回放后仍要另验。'
    const snap=folderLabel(s.folder)+(test.warm?'，'+cacheModes[s.mode]:'')+'，'+test.title+'。改后依次为 '+output.map(i=>catalog[i]).join('、')+
      '。'+(s.marked.length?'圈了'+s.marked.map(rowCode).join('、'):'没圈串号')+'。依据「'+wallReasons[s.basis]+'」，选“'+findings[s.opinion]+'”。'
    record(s,snap,title,[evidence,basisNote,verdict].filter(Boolean).join(' '))
  }


  const labs={
    cache:[initCache,cacheView,cacheAct,'重读这一段','比较前缀'],
    fork:[initFork,forkView,forkAct,'重新接入追问','核对各次借用'],
    mix:[initMix,mixView,mixAct,'还原十份计划','对照各批门槛'],
    wall:[initWall,wallView,wallAct,'重新试排','翻看旧试卷']
  }
  function paint(id,s,canUndo){
    const [,view,,reset,title]=labs[id]
    const history=s.log.length?fold('log-'+id,title+' · '+s.log.length,`<ol class="v4-log">${s.log.map(e=>`<li><div>${e.context}</div><b>${e.title}</b> ${e.body}</li>`).join('')}</ol>`):''
    return view(s)+history+`<div class="v4-footer">${button(id+'-back','退一步','ft-text',canUndo?'':'disabled')}${button(id+'-reset',reset,'ft-reset')}</div>`
  }
  const lab=id=>`<div class="ft-plate v4-lab" data-v4-lab="${id}">
    <span class="v4-sr" role="status" aria-atomic="true"></span><div data-v4-view>${paint(id,labs[id][0](),false)}</div></div>`

  function render(){
    return `<section id="experiment">
      <h2>多读一个 Token，恢复滑窗要多算多少？</h2>
      <p class="ft-intro">两个人校对同一卷画册。前一份请求已经算好，下一份可以沿用开头的 8,191 个 Token。DeepSeek-V4 要接着读，先得找回最近 128 个位置的细节。</p>
      <p>这段近处的记忆叫滑动窗口（SWA）。先试一种存法。每过 1,024 个 Token，就在磁盘上留下最近 128 个位置的快照。下次读回最近一份，从那里接着算。</p>
      ${lab('cache')}
      ${aside('第 23 页给出三种存法。练习假设从起点顺序写一次，所选前缀都命中，压缩条目可用。只数每层已写的滑窗位置与需要重算的 Token 范围。它们都不能直接换成费用或秒数。各项操作都在本页模拟。')}
      <h3>三个 128，各在管什么？</h3>
      <p>KV 是供注意力使用的键和值。V4 把较早的内容压成少量条目，再给近处的文字留一条保有细节的路。看上面进度条，试着把起点换成 8,063，让它也多读一个位置。</p>
      ${pairs([
        ['压成几项','CSA 每前进 4 个位置产出一项。HCA 每 128 个位置产出一项。到 8,064 时，前者刚好有 2,016 项，后者有 63 项。这里分别数一层，模型按层交替使用。'],
        ['怎样放进同一个块','图 6 取 4 和 128 的最小公倍数。一个块对应原文 128 个 Token，CSA 层有 32 项，HCA 层有 1 项。第 23 页也允许按它的整数倍放大。'],
        ['近处留下多少','两路各带一扇 128 个位置的滑窗。即使压缩块还没填完，最近的细节仍然可用。快照间隔由你另选，压缩刚好成块时，磁盘未必刚拍过快照。']
      ])}
      ${plate(22,[69,82,528,236],'图 6 左边的状态缓存按请求保留滑窗和未压缩尾部，右边的分块缓存按层装下 CSA 和 HCA 条目。','图 6。左边每个请求有一份定长状态，右边的块数随前缀增长。CSA 的主 KV 与索引器各有位置。')}
      <h3>省掉的工作也要说清归谁</h3>
      <p>压缩条目都写盘。命中时能读到最后一个完整压缩组，没凑齐的尾巴还得重算。两个分支可能涉及同一批位置，不能把两个尾数相加当成总工作量。</p>
      <p>全量存下每层的滑窗 KV，体积约为两种压缩 KV 合计的 8 倍。Full 存每个位置，每次只读末尾 128 个，免掉滑窗重算。选择 Zero，这部分完全不写盘。上一层的近邻还依赖更早一层的近邻，逐层往前数，最后 128 × 层数个 Token 足以恢复。这里展示这个够用的范围，不声称它是最短路径。</p>
      <p>后来的 V4.1-Flash 第 19–20 页换了取舍。局部状态短存于每台主机划出的 10% 内存池，缺失时编码器只回算最近一扇窗。作者明确说这是近似恢复，后缀的计算结果可能随命中位置变化。</p>
      ${refs(own('s2-3','图 6 与磁盘策略'),source('DS-17/s2-4','V4.1 的有限重放'),source('OAI-08/s3-1','另一种问题，怎样提高前缀命中机会'))}
    </section>
    <section id="v4-machinery">
      <h2>压成八分之一，还是四分之一？</h2>
      <p>沿着图 3 从最下面往上读。CSA 一次可以合并相邻两组，每组 4 个位置。为什么上面还按每 4 个算一项？</p>
      ${plate(9,[70,78,526,310],'图 3，左边的滑窗直接进拼接，压缩后的 KV 由右侧索引器和中部 Top-k 选择器筛选。','CSA 压缩后再筛。图中的虚线框给压缩条目打分。')}
      <p>第 10 页公式 11 和 12 让相邻两项共享一组位置。第二项用第 1–4 和 5–8 位，第三项用第 5–8 和 9–12 位，各自有权重。第一项没有更早的一组，那里用填充处理。算到第 12 位已有三项。</p>
      <p>Pro 的索引器每次最多选 1,024 个压缩条目，Flash 最多选 512 个。入选条目同时当键和值。另一种 HCA 用不重叠的长组，压得更小，查询会看此前所有完整的 HCA 压缩组。两种都只用此前的压缩块，所以要加上刚才那扇近邻窗口。</p>
      ${fold('hca','展开图 4，找出少掉的部件',
        plate(11,[142,77,460,256],'HCA 的压缩器接入拼接，无稀疏选择器。旁边仍有滑窗。','图 4。和图 3 对读，找不到打分后再取前几名的那条支路。')+
        '<p>第 24–25 页还给了两个例外。最前两层，Flash 只用滑窗，Pro 用 HCA。两款后续才交替使用 CSA 和 HCA。</p>')}
      <h3>百万位置的两个分母</h3>
      <div class="v4-two">
        ${plate(1,[350,466,535,720],'图 1 右上是单 Token 运算量，右下是累计 KV 大小。基线均为 V3.2。','图 1 右侧。上图看当前位置，下图看累计量。',322)}
        <div><p>第 5 页把 V3.2 在同一位置的量各设为 100。到 1M，Pro 生成一个 Token 的等效 FP8 运算量约为 27，累计 KV 约为 10。Flash 分别约为 10 和 7。</p>
        <p>图上写的倍数分别是 3.7、9.8 和 9.5、13.7。用 100 ÷ 9.5 得到约 10.53。图文都是估算，别把末位当成硬预算。</p>
        <p>第 13 页还出现约 2%。那里把基线换成了 BF16、头维 128 的 GQA8。不能拿 2% 再乘上面的 10%。</p></div>
      </div>
      <p>比例还包含存储精度的影响。旋转位置编码所在的维度用 BF16，其余用 FP8。第 33 页另说索引分数从 FP32 量化到 BF16，前几名的选择器加速 2 倍，保有 99.7% 的 KV 条目召回。这里数的是条目。你要找的那句画作题跋能否被正确抄出，还没测到。</p>
      ${fold('train','从训练稳定性到中断后续算',
        pairs([
          ['训练底座','第 7–8、14、24–26 页。Pro 的 1.6T 参数每个 Token 激活 49B，Flash 的 284B 激活 13B。mHC 把残差扩成四路，用行列归一约束残差混合。大部分权重交给 Muon，嵌入等仍用 AdamW。两款从 4K 逐渐延长到 1M，分别预训练 33T、32T Token。'],
          ['工程代价','图 5 里把专家分批，让通信和计算重叠。1.92 倍是 Flash 配置的理论加速。第 18–19 页另用固定累加次序等措施，尽量让同一输入换一批邻居后仍能逐位复现。第 44 页承认架构复杂，部分稳定训练技巧的原理仍未弄清。'],
          ['合到一个模型','第 29–34 页。先在各领域用监督微调和强化学习培养专家。学生自己生成轨迹，再学十多个教师的完整词表分布。为了不为每一位教师都存下全套分数，只缓存末层隐藏状态，按需用各自的预测头恢复。'],
          ['训练任务被抢占','第 34–36 页。若总把中断的长回答换成一份新采样，短回答更容易留下。预写日志（WAL）逐个记下已生成的 Token。正常抢占可接着用保存的 KV，故障丢了 KV 还能用日志重做预填充。满足批不变、确定性和同一采样种子时也可以重算，但要重走解码。'],
          ['已经做过什么','执行环境另记有序的操作与结果，恢复时取回已完成的结果。DSec 报告第 18 页说明，V4.1 起把工作进程与执行环境移出易被抢占的 GPU 池，训练端重新连接。不能把这次变化理解为所有日志都消失了。']
        ])+refs(page(6,'图 2 · 结构'),page(14,'算法 1 · Muon'),page(15,'图 5 · 理论加速'),page(28,'表 1 · 基础模型'),source('DS-18','后续的恢复设计')))}
      ${refs(own('s2-2','精读 · 两种压缩'),own('s2-5','训练与恢复'),book('0/2/sec-2-4','全景 · 续读与裁剪'))}
    </section>

    <section id="v4-fork">
      <h2>校对员又问了一句，上次能用到哪里？</h2>
      <p>第一问查画作题跋，第二问要找出处。给第二问准备三件事，拟检索词、判断需要多权威的来源、识别领域。表 5 让它们在同一份输入末尾各加一条短指令，共用前面的计算。</p>
      <p>先看首问的记录。按图 7，V4 的工具路径在用户追问后保留旧思考。普通对话会清掉上一轮的思考。旧缓存可以沿用的部分还要从头逐段相同。中间有变化，后面相同的段也要从变化处重算。</p>
      ${lab('fork')}
      ${aside('段长和缓存条件是教学设定。首问已含固定前缀。相异片段从第一位就不同。只算逻辑上还要处理多少输入 Token，不计上一节的块对齐与物理恢复。思考只标段号。')}
      ${fold('turns','展开第 31 页图 7，沿两条路径追到第二问',
        plate(31,[145,76,449,452],'图 7a 的 2.1 轮输入里有三段思考、两组工具调用及回件。图 7b 的第二问输入不含第一轮思考。','看每幅最右一列的输入。工具例有三段 Thinking，普通对话接着用先前的问答。',485)+
        '<p>V3.2 遇到新用户消息要清旧思考。V4 的改动限在工具路径。第 31–32 页特意提醒，模拟用户回话的框架可能走不到这条路径。一次会话保有推理段，也没有承诺永久保存或一定答对。</p>')}
      <h3>标题要等到哪里？</h3>
      <p>Quick Instruction 中，拟检索词、判权威度、识别领域都接在用户问题后。是否需要搜索另有自己的格式。判断是否读取某个链接还得带上提取的地址。生成会话标题则在第一份回答之后。它们并不共用一个发起时刻。</p>
      <p>表 4 的工具调用另用 DSML 标记。字符串原样传，其余参数用 JSON 表示。论文说这样能减少转义错误，未单列降低了多少。表 5 消除的是重复读入同一前缀的工作，附加指令和生成结果还要算。</p>
      <p>第 37 页又有个容易忽略的条件。作者评测代码和搜索 Agent 时最多走 500 步，上下文上限是 512K。BrowseComp 沿用清掉此前工具调用历史的 Discard-all。该页没有逐段给出清理后的输入。练习里移走两组工具记录的例子不能替它补出实现细节。</p>
      ${refs(page(30,'表 4 · 工具参数'),page(32,'表 5 · 六种追加位置'),own('s2-4','思考管理与后训练'),source('DS-14/experiment','V3.2 · 两张回件'),book('1/4/sec-4-4','产品 · 接续的依据'))}
    </section>
    <section id="v4-mix">
      <h2>同一款 Pro，为什么既有 83.5 又有 0.59？</h2>
      <p>第 39 页表 7，MRCR 1M 一行的 Pro-Max 读数为 83.5，Flash-Max 为 78.7。翻一页，图 9 标着 <b>8-needle</b>，只看八条相似线索这一组。请沿最右边找两个点。</p>
      ${plate(40,[102,311,482,519],'MRCR 八线索，横轴从 8K 到 1024K 逐档翻倍，纵轴为平均 MMR。1024K 的 Pro-Max 为 0.59，Flash-Max 为 0.49。','图 9。深色星号是 Pro-Max，浅色三角是 Flash-Max。下方逐档抄出原数。')}
      <p>横轴每前进一步，长度翻倍，最右一档是 1024K。沿 Pro 的曲线从 128K 读到这里，平均 MMR 从 0.92 落到 0.59。这项分数不能解释为八条中找回了几条。报告没有给出把这八档换算成表 7 那一行的权重和完整构成。</p>
      <p>给画册馆另做一次纸面筛选。按馆里预想的工作分布给图上八档加权。每份先取所在档的分数，十份合计再除以十。先只看均值，再给用到的每一档都设一道下限。</p>
      ${lab('mix')}
      ${aside('权重和门槛由练习指定。按图上两位小数计算，十份的均值显示到三位。最后一位是算术结果，不代表实验测得更精细。试试只换掉最长的一份，再撤回，看看哪种判据最容易漏掉长卷。')}
      <p>表 6 用另一行 CorpusQA 检查从材料中回答问题的能力。Pro-Max 为 62.0，Opus 4.6 Max 为 71.7，Gemini 3.1 Pro High 为 53.8。第 37 页说明，给 GPT-5.4 的许多请求没有响应，作者没做这组长文评估。空白不能记零。</p>
      ${refs(page(38,'表 6 · 跨模型'),page(39,'表 7 · 规格与档位'),own('s3-1','完整数据表'),book('0/3/sec-3-1','全景 · 何时回查原文'))}
    </section>
    <section id="v4-trials">
      <h2>让模型多想、再多搜，怎么核对收益？</h2>
      <p>固定为 Pro，先在表 7 对读 High 和 Max。BrowseComp 从 80.4 到 83.4，MCPAtlas Public 却从 74.2 到 73.6。图 10 换成 HLE 和 Terminal Bench 2.0，把两项测试的总 Token 也画出来。先看上升了多少，再看横向走了多远。</p>
      ${plate(41,[69,73,527,274],'图 10。左边 HLE，右边 Terminal Bench 2.0。横轴是总 Token，纵轴是 Pass@1。右图 Flash 的 High 与 Max 相差很小。','图 10。两张图的横纵刻度都不同。右图 Flash 的通过率从 56.6 到 56.9，差 0.3 个百分点，时间还得另测。')}
      <p>第 36 页给知识与推理任务设置的窗口，Non-think、High、Max 分别是 8K、128K、384K。作者还调了训练时的长度惩罚，部分数学题换了提示。不能把成绩变化全归给多用几个 Token。</p>
      <h3>一张搜索表里，谁和谁在比较？</h3>
      ${plate(55,[66,254,532,488],'表 9 是同一款 V4-Pro 两种搜索方法的胜、负、平。表 10 单独列工具调用、预填充和输出均值。','第 55 页。先找表 9 的 869，再找表 10 的横线。')}
      <p>第 42 页说，当时产品的非思考模式用检索增强搜索（RAG），思考模式可以反复搜索和读取材料。表 9 用同一款 V4-Pro 比两条路线。869 对里，Agent 搜索胜 536、负 159、平 174。61.7% 含全部平局作分母。困难主观题胜 126 / 184，简单客观题胜 110 / 196。这些都是成对比较，无法从中推出多少事实回答正确。</p>
      <p>表 10 每题平均调用工具 16.2 次，多数并行。RAG 的调用次数没有填。平均预填充从 10,453 增到 13,649 个 Token，输出从 1,308 增到 1,526。作者认为成本仅略高。要判断自己的总开销，我还会另查工具费用、等候时间和每份合格答案的重试次数。</p>
      <p>再往下看表 11，双方已换成做 RAG 的 V4-Pro 和 V3.2，956 对里有 588 对打平。别把这个平局率拿去解释表 9。</p>
      ${fold('office','再查一处冲突，表 13 的题数加得上吗？',
        plate(58,[65,181,538,445],'表 13 左边为各类创意写作的题数，中间和右边分别是遵循指令、写作质量的胜负平。第一行标 836，中间的 504、323、5 合计 832。','表 13。请对照前三行的题数和各行的三项计数。')+
        '<p>小说故事一行写 836，两组的胜、负、平各自加起来都是 832。泛小说故事写 662，计数合到 661。同人文写 410，计数合到 406。各行题数合计 2,846，表底总计和两组胜负平合计都是 2,837。差 9 项的原因文中未交代。</p>'+
        '<p>按总计行，V4-Pro 对 Gemini 3.1 Pro 的指令遵循胜 1,703 次，写作质量胜 2,198 次。表 14 另考 196 项复杂指令与多轮写作，对手换成 Opus 4.5，V4-Pro 胜 90、负 102、平 4。没法单独归因于难度。</p>')}
      ${fold('internal','办公室的 30 项和研发的 30 项',
        plate(43,[65,243,531,383],'办公任务图 11 总胜、平、负比例为 53%、10%、37%。图 12 指令遵循维度 V4-Pro-Max 87.76，Opus 4.6 Max 88.88。','图 11 和 12。63% 把赢和平合在了一起。')+
        '<p>第 42–43 页的人工盲评有 30 项中文办公任务、13 个行业，V4-Pro-Max 对 Opus 4.6 Max。总计 53% 胜，10% 平，合计不败率 63%。指令遵循略低，长文压缩和演示文稿的版面也是作者点出的难处。报告没有列出逐项评分次数和汇总权重，别把百分比反推成每项得票数。</p>'+
        '<p>第 44 页表 8 的 30 项来自内部约 200 个研发任务。V4-Pro-Max 的通过率是 67%，Opus 4.6 Thinking 为 80%。同页另问了 85 位使用过 V4-Pro 的内部同事，52% 愿意用作默认编码模型。三份读数不能互换。</p>'+
        refs(page(44,'表 8 · 研发'),page(56,'图 14、15 · 部分输出'),page(57,'表 12 · 实用写作')))}
      ${refs(page(29,'表 2、3 · 思考档位'),page(39,'表 7 · 同模型比较'),own('s6','评测限制'),book('0/6/sec-6-4','全景 · 搜索的分母'))}
    </section>
    <section id="v4-exhibit">
      <h2>同叫《春潮》的八幅画，哪几张展签还串着号？</h2>
      <p>海边画展要从一卷旧图录查八幅同名作品的馆藏号。有人提议沿用前缀缓存，另一人主张给每幅画补一条出处索引。两人都说自己能减少串号。你来给馆员安排一轮复验。</p>
      <p>同一卷内，用同一个模型和八道原题，依照馆藏簿核对。对照 V4 精确前缀复用与 V4.1 有界近似回放的差别，先逐行标出改后仍串号的行，再选明依据与本卷处置，决定能否进入试用。</p>
      ${lab('wall')}
      ${aside('馆藏、图录和配对结果均为虚构。甲乙两卷的正确编号相同，正文顺序不同。索引只指明出处。练习里的复用都已命中，不改变送入的文字。这里只在本机核一张表。')}
      <p>把甲卷的办法带去乙卷。两次都比原来好，就能说两卷都找齐了吗？若下一批画作换了顺序、换了问法或材料更长，怎样区分一次节省的计算和一次确实改正的展签？</p>
      ${refs(own('experiment','回看磁盘快照'),own('v4-mix','重排图 9'),book('2/2/sec-2-4','工程 · 压缩前的交接测试'))}
    </section>`
  }


  function mount(host){
    const sessions=Object.fromEntries(Object.entries(labs).map(([id,[init]])=>[id,{value:init(),history:[]}]))
    function handler(e){
      const origin=e.target.closest((e.type==='change'?'select':'button')+'[data-v4]')
      if(!origin||origin.disabled||!host.contains(origin))return
      const wrapper=origin.closest('[data-v4-lab]'),id=wrapper.dataset.v4Lab,k=origin.dataset.v4
      const root=wrapper.querySelector('[data-v4-view]'),live=wrapper.querySelector('[role=status]')
      const [init,,act,label]=labs[id],session=sessions[id]
      const open=[...root.querySelectorAll('details[open]')].map(n=>n.dataset.v4Fold)
      const reset=k===id+'-reset',undo=k===id+'-back'
      let focus=k,spoken=''
      if(reset){
        session.value=init()
        session.history=[]
        focus=''
        spoken=label+'。这项练习已重置。'
      }else if(undo){
        const item=session.history.pop()
        if(!item)return
        session.value=item.old
        focus=item.key
        spoken='已退回一步。'+(session.value.note?.title||'恢复当时的设置。')
      }else{
        const old=session.value
        const fresh={...old,note:null}
        spoken=act(fresh,k,origin.value)||''
        session.history.push({key:k,old})
        session.value=fresh
        if(fresh.note)focus='answer'
        if(k==='run')focus='row-0'
        if(k==='inspect')focus='end-u'
        if(k==='cache-again')focus='guess-more'
      }
      featurePages.redraw(root,paint(id,session.value,session.history.length>0),origin)
      if(!reset)for(const d of root.querySelectorAll('details'))if(open.includes(d.dataset.v4Fold))d.open=true
      const byKey=key=>root.querySelector('[data-v4="'+key+'"]:not(:disabled)')
      const target=(focus==='answer'?root.querySelector('[data-v4-answer]'):byKey(focus))||
        (id==='mix'&&byKey('bucket-'+session.value.from))||root.querySelector('button:not(:disabled),select')
      live.textContent=spoken
      if(!target)return
      const doc=host.ownerDocument
      if(target!==doc.activeElement)target.focus({preventScroll:true})
      const h=doc.querySelector('header')?.getBoundingClientRect().bottom||0
      const box=target.getBoundingClientRect()
      if(reset||box.top<h+16||box.bottom>window.innerHeight-56||
        (focus==='answer'&&target.parentElement.getBoundingClientRect().bottom>window.innerHeight-16))
        target.scrollIntoView({block:'center',behavior:'instant'})
    }
    host.addEventListener('click',handler)
    host.addEventListener('change',handler)
  }
  window.studyFeatures['DS-15']={title:'百万 Token 的画册，算过一遍就能找对吗？',menu,render,mount}
})()

