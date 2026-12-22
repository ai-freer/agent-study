;(()=>{
  'use strict'
  const menu=[['experiment','消失的鼓点'],['oe-proof','验收同一份改动'],['oe-copy','下一次还要盯吗'],['oe-price','谁负担等待'],['oe-print','换到排印工坊']]
  const own=(id,label)=>`<a href="#source/OAI-02/${id}">${label}</a>`
  const ref=(id,label)=>`<a href="#source/${id}">${label}</a>`
  const btn=(key,label,style='',attrs='')=>`<button type="button" data-oe="${key}" class="${style}" ${attrs}>${label}</button>`
  const select=(key,label,items,current)=>`<label class="oe-field">${label}<select data-oe="${key}">${Object.entries(items).map(([k,title])=>`<option value="${k}"${String(current)===k?' selected':''}>${title}</option>`).join('')}</select></label>`
  const box=(kind,text)=>`<div class="oe-stamp ${kind}" tabindex="-1">${text}</div>`
  const action=(...args)=>`<div class="ft-actions">${args.join('')}</div>`
  const tail=(part,state)=>action(btn(part+'-undo','撤回一步','ft-text',state?'':'disabled'),btn(part+'-reset','从这节重来','ft-reset'))
  const clones=x=>JSON.parse(JSON.stringify(x))
  const fresh={
    reel:()=>({hit:8,patch:'A',cursor:2,prediction:'',checks:[],message:''}),
    proof:()=>({patch:'C',bind:'mixed',index:'old',intro:'cold',window:'four',opinion:'',message:'',tickets:[]}),
    branch:()=>({nodes:[['鼓机',true],['贝司',false]],index:false,lint:false,copy:"guide",fix:0,pr:null,log:[],message:''}),
    print:()=>({choice:'',doc:'',flip:'',base:null,addition:'other',action:'',cite:'',message:'',history:[]})
  }
  const variants={A:'甲稿',B:'乙稿',C:'丙稿'}
  const frames=['打开原谱','擦掉一拍','撤销','关掉再开']
  const taps=[1,4,6,8]
  function play(hit,route){
    // A saved deletion changes the file. Undo has two independent effects.
    let disk=taps.slice(), screen=disk.slice()
    const shots=[]
    const grab=()=>shots.push({disk:[...disk],screen:[...screen]})
    grab()
    screen=screen.filter(x=>x!==hit)
    disk=screen.slice()
    grab()
    if(route!=='old')screen=[...taps]
    if(route==='B'||route==='C')disk=[...screen]
    grab()
    screen=disk.slice()
    grab()
    return shots
  }
  function strip(tag,row,hit){
    return `<div class="oe-clip"><strong>${tag}</strong><span class="oe-sound">有声拍　${row.join('、')}</span>
      <div class="oe-steps" aria-hidden="true">${Array.from({length:8},(_,n)=>`<span class="${n+1===hit?'oe-pick':''} ${row.includes(n+1)?'oe-hit':''}"><i></i>${n+1}</span>`).join('')}</div></div>`
  }
  function reel(s,canUndo){
    const {hit,patch,cursor:i,prediction:guess,checks}=s
    const view=play(hit,patch),row=view[i]
    return `<figure class="oe-score">
      <figcaption>两次回放停在同一帧　·　${frames[i]}</figcaption>
      ${strip('原故障',play(hit,'old')[i].screen,hit)}
      ${strip(variants[patch],row.screen,hit)}
      <p class="oe-caption">圆点代表鼓声，框出第 ${hit} 拍。这里只读谱，不播放音频。</p>
      <div class="oe-frames">${frames.map((f,j)=>btn('cut'+j,f,'',`aria-pressed="${i===j}" ${j===3&&!guess?'disabled':''}`)).join('')}</div>
      </figure>
      <div class="oe-pair">${select('hit','擦掉哪一拍',Object.fromEntries(taps.map(v=>[v,'第 '+v+' 拍'])),hit)}
      ${select('patch','对照哪份改动',variants,patch)}</div>
      ${guess?`<p>你预判重开后，第 ${hit} 拍${guess==='yes'?'还在':'会丢'}。现在可以逐帧回看。</p>`:
      `<p>先只看前三帧。把这段录像再录一帧，重开后，${variants[patch]}的第 ${hit} 拍还在吗？</p>`}
      ${action(btn('yes','我猜还在，重开看','ft-primary'),btn('no','我猜会丢，重开看'))}
      ${guess?box('oe-show',`<b>${i===3?s.message:frames[i]+' · 本帧记录'}</b>
      <div>第 ${hit} 拍　屏幕${row.screen.includes(hit)?'有':'无'}　存盘${row.disk.includes(hit)?'有':'无'}</div>
      ${i===3?`<div>${patch==='A'?'擦除写进了文件。撤销只改画面，关闭编辑器后就只剩下擦过的谱。':patch==='B'?'撤销时画面直接改写文件，重开能读回。下节还要核对这条写入路径。':'撤销交给已有的编辑服务。服务改写文件，界面按新谱重绘。'}</div>`:''}`):''}
      ${checks.length?`<div class="oe-log"><b>你核过的回放</b><ol>${checks.map(t=>`<li>${t}</li>`).join('')}</ol></div>`:''}
      ${tail('reel',canUndo)}`
  }
  function replay(s,key,v){
    if(key.startsWith('cut'))s.cursor=+key.slice(3)
    if(key==='hit'||key==='patch'){
      s[key]=key==='hit'?+v:v
      s.prediction='';s.cursor=2;s.message=''
    }
    if(['yes','no'].includes(key)){
      const kept=play(s.hit,s.patch)[3].disk.includes(s.hit)
      s.prediction=key;s.cursor=3
      s.message=((key==='yes')===kept?'如你所料':'跟预想相反')+'，重开后第 '+s.hit+' 拍'+(kept?'还在。':'丢了。')
      s.checks.push(variants[s.patch]+' · 第 '+s.hit+' 拍，猜'+(key==='yes'?'还在':'会丢')+'，重开'+(kept?'还在':'丢失')+'。')
    }
  }
  const entries={old:'入口里的摘抄 · 上季',current:'按索引找到执行计划',broken:'跟随已迁走的页面'}
  const probes={mixed:'取最近一行，不分实例',one:'只取这次改动'}
  const starts={cold:'逐份预载音色',fast:'推迟载入备用音色'}
  const routes={A:'撤销动作 → 画面',B:'画面 → 文件仓库',C:'撤销动作 → 编辑服务 → 文件仓库'}
  const paths=['打开','试听','撤销','重开']
  const choose={none:'先选意见',allow:'交回评审',wait:'补齐证据',change:'改完再验'}
  const seen={four:'四条旅程',three:'前三条',late:'四条 · 模拟重开变慢'}
  // The values are teaching records. The largest recorded span per journey
  // suffices for this upper bound; a missing journey cannot establish a pass.
  function bundle(s){
    const valid=s.bind==='one'
    const startup=valid?(s.intro==='cold'?800:799):620
    const actual=s.window==='late'?2001:2000
    const spans=valid?[605,365,86,s.window==='three'?null:actual]:[580,150,70,350]
    const data=[startup,...spans]
    const readings=data.map((n,i)=>({name:i===0?'启动':paths[i-1],ms:n,bound:i===0?800:2000,
      state:!valid?'异版':n===null?'缺测':(i?n>2000:n>=800)?'越线':'满足'}))
    const known=s.index==='current',kept=play(8,s.patch)[3].disk.includes(8),direct=s.patch==='B'
    const fail=[],missing=[]
    if(!known)missing.push(s.index==='old'?'旧摘抄只验撤销当下。得先确认本期要求。':'点到的设计页已经迁走。还没拿到本期标准。')
    if(!kept&&known)fail.push('谱没有留住。沿撤销再走一步，第八拍就丢了。')
    if(direct)fail.push('结构检查退回。画面绕过编辑服务直写文件。请沿现有编辑入口提交，再让界面读结果。')
    if(!valid)missing.push('计时单写的是丁，属于隔壁改动。它的五个读数都不能签在本单上。')
    if(valid&&spans.includes(null))missing.push('只有三条旅程。没有重开记录，也没有它的上界。')
    for(const [i,r] of readings.entries())if(r.state==='越线')fail.push(i?'重开最慢一段超过 2 秒。':'启动恰好 800 ms，没能低于 800 ms。')
    const want=fail.length?'change':missing.length?'wait':'allow'
    return {readings,fail,missing,want,known,kept,direct,source:valid?variants[s.patch]:'丁稿'}
  }
  function timing(s,run){
    return `<figure class="oe-perf"><figcaption>${run.source}的记录 · 启动时间和每条旅程中最慢的一段</figcaption>
      ${run.readings.map(r=>`<div class="oe-lane"><span>${r.name}</span>
        <span class="oe-scale" aria-hidden="true">${r.ms===null?'—':`<i style="width:${r.ms/r.bound*80}%"></i>`}</span>
        <b>${r.ms===null?'未采集':r.ms+' ms'}</b></div>`).join('')}
      <p class="oe-caption">各行按各自边界画，竖线分别是 800 和 2,000 ms。靠得很近时请核右侧原数。丁稿有独立的完整记录。</p>
      </figure>`
  }
  function proof(s,canUndo){
    const run=bundle(s)
    const label=variants[s.patch]
    return `<div class="oe-tree"><strong>AGENTS.md</strong><div>谱面交付 → 当前计划 → 验收条款</div>
      ${select('index','这次循哪条路读',entries,s.index)}
      <div class="oe-sheet">${s.index==='old'?'上季摘录 · 撤销后，谱面立即恢复。摘录未标明保存方式。':s.index==='broken'?'旧址 · 文件已迁出，去向待核。':'执行计划 V3 → 谱面约定第 4 条。本次要在重开后仍有原来的鼓点。'}</div></div>
      <div class="oe-pair">${select('patch','验哪份改动',variants,s.patch)}
      ${select('intro','改动中的启动方式',starts,s.intro)}</div>
      <div class="oe-paper">
      <div class="oe-eyebrow">工单 37　·　第八拍　·　${label}　·　${starts[s.intro]}</div>
      <b>${routes[s.patch]}</b>
      <div>撤销后有第八拍。${run.known?'重开后'+(run.kept?'仍有。':'没有了。'):'这张单的验收脚本到此为止。'}</div>
      <div class="oe-caption">本项目另有结构约定。谱面改动统一由编辑服务写回，界面不能自己写文件。</div></div>
      <div class="oe-pair">${select('bind','从日志中取哪一组',probes,s.bind)}
        ${select('window','本次改动实际采样',seen,s.window)}</div>
      ${timing(s,run)}
      <p class="oe-rules">工单另要求启动低于 800 ms，四条旅程的任何一段都不能超过 2 秒。已能证明有错，优先退回。没发现错但缺证，先补证。齐备后才交回评审。</p>
      ${select('opinion','把哪条意见写给 '+label,choose,s.opinion||'none')}
      ${action(btn('stamp','核对这份工单','ft-primary'),btn('take','用上一节当前稿','ft-text'))}
      ${s.message?box('oe-show',s.message):''}
      ${s.tickets.length?`<div class="oe-log"><b>以前核过的单 · 意见只随当次配置</b><ol>${s.tickets.map(t=>`<li>${t}</li>`).join('')}</ol></div>`:''}
      ${tail('proof',canUndo)}`
  }
  function verify(s,key,v,reel){
    if(key==='take'){
      s.patch=reel.patch;s.message='沿用回放的'+variants[s.patch]+'，工单固定试第八拍。计时与入口仍按本节的设置，请重新核对。'
      s.opinion=''
      return
    }
    if(key!=='stamp'){
      s[key]=v
      s.message=''
      if(key!=='opinion')s.opinion=''
      return
    }
    if(!s.opinion||s.opinion==='none'){s.message='先选一条准备交给同事的意见。';return}
    const r=bundle(s),label=variants[s.patch],ok=r.want===s.opinion
    const title=ok?'证据支持这条意见。':s.opinion==='allow'?'现在交件还太早。':r.want==='allow'?'目前这份单没有待修项或缺项。':s.opinion==='wait'?'补齐材料也不会消除已知问题。':'还没有能指向这份改动的失败记录。'
    const issues=r.fail.concat(r.missing)
    const positive=`录下了重开后的第八拍。写入经过编辑服务，计时来自${label}。启动 799 ms，重开的 2,000 ms 恰在允许范围内。完成后还要请评审检查你没想到的情形。`
    s.message=`<b>${label} · ${title}</b>${issues.length?`<ul>${issues.map(x=>`<li>${x}</li>`).join('')}</ul>`:`<p>${positive}</p>`}`
    s.tickets.push(`${label} · ${starts[s.intro]}，${entries[s.index]}。采样 ${seen[s.window]}，取到${r.source} ${r.readings.map(x=>x.ms??'缺').join(' / ')} ms。你选“${choose[s.opinion]}” · ${ok?'有据':'待改判'}。`)
  }
const voices=['鼓机','贝司','钢琴','木琴','沙锤','铜铃']
  function genealogy(s,canUndo){
    const debt=s.nodes.filter(n=>n[1]).length
    const options=Object.fromEntries(s.nodes.map((n,i)=>[i,n[0]]))
    const queue=(s.pr||[]).map(i=>s.nodes[i][0])
    return `<div class="oe-spread">
      <div class="oe-days">${s.nodes.map(([instrument,own,origin],i)=>`<div class="oe-track ${own?'oe-custom':'oe-common'}">
        <b>${instrument}</b><span>${origin||'原有模块'}</span><strong>${own?'自带一份':'共用写回'}</strong></div>`).join('')}</div>
      <p class="oe-caption">${debt} 份自带写法还在用。${s.nodes.length-debt} 个模块已接到共用实现。模块只在交件时复制一次。</p>
      <div class="oe-pair">${select('copy','下一份参照',{'guide':'按入口推荐',...options},s.copy)}
      ${select('fix','单独改哪一份',options,s.fix)}</div>
      ${action(btn('build',s.nodes.length<voices.length?'加入'+voices[s.nodes.length]:'四份已交','ft-primary',s.nodes.length===voices.length?'disabled':''),btn('one','只修选中项'))}
      ${action(btn('guide',s.index?'入口已指向共用实现':'修订入口','',s.index?'disabled':''),btn('lint',s.lint?'新稿检查已启用':'启用新稿检查','',s.lint?'disabled':''))}
      <div class="oe-caption">入口现在放着${s.index?'共用编辑服务的链接':'上季摘抄的鼓机代码'}。选“按入口推荐”就用这份范例，直接选乐器则从那件乐器的当前稿取样。检查只管新稿，遇到自带写法就退回这次交件。</div>
      ${action(btn('scan','扫一遍存量'),btn('merge','验完，合入清理单','',queue.length?'':'disabled'))}
      <div class="oe-sheet">${s.pr?queue.length?'清理单覆盖　'+queue.join('、')+'。只包含扫描当时的偏离项。':'这次扫描没有发现自带实现。':'没有待合入的清理单。'}</div>
      ${s.message?box('oe-show',s.message):''}
      ${s.log.length?`<details><summary>查看这轮改动 · ${s.log.length} 次</summary><ol>${s.log.map(x=>`<li>${x}</li>`).join('')}</ol></details>`:''}
      ${tail('branch',canUndo)}
    </div>`
  }
  function branch(s,key,v){
    if(['copy','fix'].includes(key)){s[key]=v;s.message='';return}
    const old=s.nodes.filter(x=>x[1]).length
    let text
    if(key==='build'){
      if(s.nodes.length>=voices.length)return
      const name=voices[s.nodes.length],byGuide=s.copy==='guide'
      const guide=s.index?['共用入口',false]:['上季鼓机摘抄',true]
      const template=byGuide?guide:s.nodes[Number(s.copy)]
      if(s.lint&&template[1])text=`${name}照着${template[0]}写，检查退回。找到单独的写回逻辑，请引用共用编辑服务。存量没动。`
      else{
        s.nodes.push([name,template[1],'取自'+template[0]])
        text=`${name}已交，按${template[0]}${template[1]?'复制了独立写法。':'使用共用实现。'}`
      }
    }
    if(key==='guide'){s.index=true;text='以后按入口推荐会直接取共用实现。已经交出去的谱还在用原来的代码。'}
    if(key==='lint'){s.lint=true;text='结构检查会读每份新稿。之前交出去的模块还没有重查。'}
    if(key==='one'){
      const node=s.nodes[s.fix]
      text=node[0]+(node[1]?'改用共用写回。已经复制出去的代码要另查。':'已经在用共用写回，不需要再改。')
      node[1]=false
    }
    if(key==='scan'){
      s.pr=s.nodes.flatMap((node,i)=>node[1]?[i]:[])
      text=old?`按这次扫描开了清理单，待核 ${old} 项。改动还没有合入。`:'这次没有可改的模块。'
    }
    if(key==='merge'){
      const work=s.pr.filter(i=>s.nodes[i][1])
      for(const i of work)s.nodes[i][1]=false
      const fixed=s.pr.length-work.length
      text=`核对当前版本，改了 ${work.length} 项。${fixed?'有 '+fixed+' 项已经单独修过，跳过。':''}${old>work.length?'后来又增加了自带实现，清理单没有覆盖。':'当前没有剩余的自带实现。'}`
      s.pr=null
    }
    s.message=text
    s.log.push(text+' 自带写法 '+old+' → '+s.nodes.filter(x=>x[1]).length+' 份。')
  }
const orders={hold:'暂存，连内校也停',sample:'只给编辑看小样',press:'交印厂印整批'}
  const proofs={old:'第 6 版的骑缝章',sheet:'本版电脑拼页图',book:'第 7 版校样登记簿',speed:'昨晚的打印速度表'}
  const flips={
    count:'第 7 版折样页序对，编辑校讫',
    old:'第 6 版折样页序对，印厂准印',
    match:'第 7 版折样页序对，印厂准印',
    rerun:'第 7 版屏样页序对，印厂准印'
  }
  const courier={
    other:['夹在信封里的蓝联','第 6 版 · 双面折样，页序连续，签过字。','sample','rev'],
    blank:['缝里的红铅笔','第 7 版 · 双面折样，第 15 页后接 18。印厂留空待核。','hold','gap'],
    screen:['夜班的批注','第 7 版 · 编辑在电脑拼页图上写着“通过”。无纸样。','sample','mode'],
    good:['印厂的黄联','第 7 版 · 双面折样，逐页相接，印厂签了整批放行。','press','signed'],
    unsigned:['对页的铅字','第 7 版 · 双面折样，逐页相接。只有编辑的校对章。','sample','role']
  }
  const citations={rev:'核过的纸样属于另一版',mode:'本版只核过屏幕顺序',gap:'本版折样的页序有跳号',signed:'本版纸样和印厂放行签',role:'本版纸样仅有编辑的章'}
  const options=(key,label,d,v)=>select(key,label,{'':'还没决定',...d},v)
  const signed=(s)=>`第 7 版 · ${orders[s.choice]}，引${proofs[s.doc]}。改变意见需${flips[s.flip]}。`
  function pressroom(s,canUndo){
    return `<div class="oe-paper"><b>首批材料 · 画册第 7 版</b>
      <p>编辑交来电脑拼页图，屏幕上的页序连续。校样登记簿记着第 7 版已核完屏幕，尚未收到本版折样。信封里另有第 6 版的骑缝章。</p></div>
      ${options('choice','当前能走多远',orders,s.choice)}
      ${options('doc','引用哪一份才能同时说明已核和未核',proofs,s.doc)}
      ${options('flip','哪份材料足以把初判改成整批放行',flips,s.flip)}
      ${action(btn('first',s.base?'初判已存':'签下第一次意见','ft-primary',s.base?'disabled':''))}
      ${s.base?`<div class="oe-stamp"><b>初判已存</b>　${s.base}</div>
        <h3>换一份回件</h3><p>每次回到刚才的初判，信封里只多一份材料。旧签收不会替新材料作证。</p>
        ${select('addition','拆开哪一封',Object.fromEntries(Object.entries(courier).map(([k,r])=>[k,r[0]])),s.addition)}
        <div class="oe-sheet">${courier[s.addition][1]}</div>
        ${options('action','现在最多能交到哪里',orders,s.action)}
        ${options('cite','这封信能说明什么',citations,s.cite)}
        ${action(btn('again','核这封信','ft-primary'))}`:''}
      ${s.message?box('oe-show',s.message):''}
      ${s.history.length?`<div class="oe-log"><b>分别成立的意见</b><ol>${s.history.map(x=>`<li>${x}</li>`).join('')}</ol></div>`:''}
      ${tail('print',canUndo)}`
  }
  function processPrint(s,key,v){
    s.message=''
    if(['choice','doc','flip'].includes(key)){
      Object.assign(s,{[key]:v,base:null,addition:'other',action:'',cite:'',history:[]})
      return
    }
    if(key==='first'){
      if(s.base)return
      const {choice,doc,flip}=s
      if(!choice||!doc||!flip)s.message='先填完三栏，保留这次预判。'
      else if(choice!=='sample')s.message=choice==='press'?'一旦开印，改错要重印整批。信封里的实物能对应到哪一版？':'停掉内校会让编辑连稿子也看不到。手里的材料已能支持哪一步？'
      else if(doc!=='book')s.message='交付范围站得住。'+({old:'你引用的印章对应哪一版？',sheet:'拼页图记录了屏幕效果，谁还记着工坊收没收到后续材料？',speed:'速度只说明耗时，与这版的页序和来件无关。'})[doc]
      else if(flip!=='match')s.message='当前意见与依据相符。'+({count:'这张签字能证明校对完成。谁有权让机器开印？',old:'这张放行单对应的是哪一版？',rerun:'有了印厂的签字，屏幕上还是看不见折叠后正反面怎样相接。'})[flip]
      else s.base=signed(s)
      return
    }
    if(key==='addition'){s.addition=v;s.action=s.cite='';return}
    if(key!=='again'){s[key]=v;return}
    const [title,,decision,evidence]=courier[s.addition]
    const valid=s.action===decision
    if(!s.action||!s.cite){s.message='先记交付范围和这次的新依据。';return}
    const citeHint={
      rev:'蓝联签字时是第几版？和现在要印的版号对一下。',
      mode:'编辑把“通过”写在哪里？信封里有没有折过的纸？',
      gap:'翻到折样第 15 页。紧随其后的那一页，和你批注的一致吗？',
      signed:'黄联末尾谁签的，允许做什么？再核对上面的版次和实物。',
      role:'这次确实验过纸样。盖章的是编辑还是印厂，能代表谁作决定？'
    }[evidence]
    if(!valid){
      if(decision==='hold')s.message='第 15 页后面接哪页？发生在这一版的实物问题，电脑图无法消除。'
      else if(decision==='press')s.message='你留下了哪些待核项？把这一封的版次、介质、页序和签字逐一与条款比。'
      else if(s.action==='hold')s.message='材料还不足以多做一步，但它推翻了原先的屏幕验收吗？'
      else s.message=({other:'签字确实在。核一下对应的版次。',screen:'批注写在什么介质上？',unsigned:'页序已经核过。看看最后一栏谁盖了章。'})[s.addition]
      s.message+=s.cite===evidence?'这封信的依据可以保留。':'回执的解释也要再核。'+citeHint
      return
    }
    if(s.cite!==evidence){
      s.message='交付范围对了。'+citeHint
      return
    }
    const line=title+' · '+orders[decision]+'。'+citations[evidence]+'。'
    if(!s.history.includes(line))s.history.push(line)
    s.message='这封信支持你的判断。'+line+(decision==='sample'?'这次不用改变原意见，理由要随材料一起存。':'这次有足够证据改签。')
  }
const renderers={reel,proof,branch:genealogy,print:pressroom}
  const sheet=part=>`<div class="oe-lab" data-oe-part="${part}"><div class="oe-canvas">${renderers[part](fresh[part](),false)}</div><div class="oe-live" role="status" aria-atomic="true"></div></div>`
  function render(){
    return `<section id="experiment">
      <h2>按过撤销，鼓点就算回来了吗？</h2>
      <p class="ft-intro">工单 37。擦掉一拍，再撤销，鼓机把那一拍弄丢了。现在 Agent 附了修复录像，两段都停在撤销之后。你愿意在这里签字吗？</p>
      ${sheet('reel')}
      <p>你刚才做的事，比多看一遍修改说明更接近 OpenAI 在文中说的验收。把同一起点、同一段操作和可复查的结果交给下一位。只要重放终点选早一帧，就可能把两种修复看成同一回事。</p>
      <p>2026 年 2 月，Ryan Lopopolo 写这篇回顾时，团队已让 Codex 能在一次任务中复现问题、录下故障、动手修、驱动应用复验并再录一次。之后还有提改动、处理反馈和构建失败、遇到判断难题找人，再到合并。要把这些步骤交出去，人得先说清什么算修好。</p>
      <p class="ft-note">鼓谱与下文的工单、记录、数字和印刷任务都是本站设计的教学样本。鼓谱按操作逐帧计算，无音频或真实代码运行。原文讲的是另一款产品，没有报告鼓机实验。</p>
      <p class="ft-source">${own('s2-2','原文列出的 11 项能力')}　${own('s2-3','看应用、日志与指标')}</p>
    </section>
    <section id="oe-proof">
      <h2>交来五个好读数，先看是谁的</h2>
      <p>同事说所有指标都过了。你接手的是丙稿，另一位同事今早也在跑丁稿。先看单子来自哪一份，再决定是否退回。可以独立试这一节，也可以把上一节的改动选过来。</p>
      ${sheet('proof')}
      <h3>把人追问的事留在仓库</h3>
      <p>一张长长的 <code>AGENTS.md</code> 最难修的地方，可能是一个昨天还对的句子。它占着开头，读起来像现行标准，却不指向下一份决定。OpenAI 团队试过大手册，发现它挤压任务材料，轻重不分，容易过期，校验又困难。</p>
      <p>后来，他们只在开头给一张大约 100 行的目录。复杂工作的计划带着进展与决策入库。能找到哪份、是否过期、还有谁指向它，由检查任务持续核对。有人在群里改了交付约定，却没在这里留下可找的记录，下一个 Agent 就可能沿旧路验到底。</p>
      <figure class="oe-map">
        <div class="oe-root"><b>AGENTS.md</b>　从这里找</div>
        <dl><dt>要做到哪一步</dt><dd>docs/product-specs/　产品约定</dd>
        <dt>谁改了要求</dt><dd>docs/exec-plans/　计划和决策</dd>
        <dt>改动要穿过哪些层</dt><dd>ARCHITECTURE.md　分层与入口</dd>
        <dt>哪里还没跟上</dt><dd>docs/QUALITY_SCORE.md　逐域差距</dd></dl>
        <figcaption>按原文目录节选重排。左侧是我复查这张单时会问的问题。${own('s2-4','对照原目录与维护方式')}</figcaption>
      </figure>
      <p>每份改动用自己的工作副本（worktree）启动应用，带着临时的日志、指标和调用链，任务结束一起拆走。在这样的环境里，Agent 能自己还原这张工单。上面的两个时间边界借自原文的提示示例，文中没有给出实测达标率。</p>
      <h3>同样能写回，两条路都能用吗？</h3>
      <figure class="oe-layers">
        <div>${['Types','Config','Repo','Service','Runtime','UI'].map((v,i)=>`<span>${i+1}　${v}</span>`).join('')}</div>
        <p><b>Providers</b>　认证、连接器、遥测和功能开关等跨层能力从约定入口进来。</p>
        <figcaption>按原文第 163 行列出层次顺序。文字没有逐条列全合法依赖。鼓机的写回约定只属于本站例子。${own('s2-6','查原文的结构限制')}</figcaption>
      </figure>
      <p>这也是乙稿对照有用的地方。产品回放只看得到结果，结构检查能看见它走过的边界。把修复入口写进报错，下一轮就拿得到改法。原文还要求在边界解析数据，却把选哪一个解析库留给实现者。只要符合约定，编辑服务内部怎么写不必人人一样。</p>
    </section>
    <section id="oe-copy">
      <h2>修了一份，为什么又多出两份？</h2>
      <p>现在管整支乐队。公用的写回服务已经修好，但鼓机还留着自己的一份。团队希望多加四种乐器，又不想让同一处修改散落到更多地方。</p>
      <p>先只修鼓机。让钢琴按入口推荐交件，让木琴照着刚修好的鼓机写。两份会一样吗？重来一次，这次先扫存量，等钢琴交件再合入清理单。看它漏掉了谁。</p>
      ${sheet('branch')}
      <p>这里的复制规则是故意放大的。真实的 Agent 不一定照抄，但仓库里遇到一个现成样例，它就有机会把旧选择带进下一次。OpenAI 团队起初每周五花一天收拾这类偏差，约占一周的 20%。后来把优先共用工具等原则写进仓库，定期查偏差、更新质量记录、开小范围的重构单。作者说大多数这样的清理单不到一分钟就能审完，可以自动合入。</p>
      <p>我会把“入口还在不在指错地方”和“旧写法还在不在运行”分成两次查。只修入口不会改掉已经复制出去的实现。反过来，只修旧文件，也不能保证下一个新稿会走对路线。</p>
      <p class="ft-source">${own('s2-7','合并与持续清理')}　${own('s3-1','哪些数字有测量，哪些只有估计')}</p>
    </section>
    <section id="oe-price">
      <h2>谁负担等待，谁负担改错？</h2>
      <p>2025 年 8 月底，这个项目从空仓库开始。三名工程师驱动 Codex，约五个月开出并合入约 1,500 个 PR，仓库约百万行，包含测试和基础设施等内容。文章自报每人每天 3.5 个 PR，没有说明天数口径。后来团队扩到七人，作者说吞吐还在上升。</p>
      <p>“零手写”覆盖代码、测试、文档和工具。人排序、定验收条件、核结果。耗时约为手写的十分之一是这支团队的估计。没有另一组同样的人从头手写，也没有列全重试、返工和维护的账。一个改动拆成五个 PR，合并数也会变多。</p>
      <p>原团队的内部 Beta 有数百名内部用户，另有外部 Alpha 试用者。Agent 的交付速度远超人审，部分不稳定测试可以后续重跑。作者明说，低吞吐环境照搬会不负责任。即使提交很多，若发出后收不回，我仍会把这一步留给能承担后果的人。</p>
      <h3>年底再读，哪些值得自己做？</h3>
      <p>2 月的团队为接入自己的观测工具，重写过一个很小的并发辅助函数。9 月同一位讲者在 ${ref('Goog-07','Google Cloud 访谈')} 里建议沿用已有运行框架，把精力投给工具和上下文。两处问的是不同大小的决定。先让现成环境跑这张单。若它能分清实例，能记下最后一帧，就不用为同一个问题再组织一套运行时。</p>
      <p>另一个容易混的对照是 ${ref('Anth-21','Anthropic 的提示词减法')}。原团队在特定模型的编码评测里缩短的是系统提示词。移掉一句重复提醒以后，若旧入口、错误依赖和复发仍会被独立检查发现，就有理由删它。删掉检查本身要另找证据。OpenAI 这篇还没回答多年以后系统能否保持一致。</p>
      <p class="ft-source">${own('s6','回到原文局限')}　${own('s9-2','核对后续主张的适用范围')}</p>
    </section>
    <section id="oe-print">
      <h2>换到排印工坊，能交到哪一步？</h2>
      <p>屏幕拼页连续，就可给编辑看小样。有本版实物跳页的证据，连内校也暂停。整批开印另需本版双面折样逐页相接，并有印厂放行签。你要交到当前材料允许的最远一步。</p>
      ${sheet('print')}
      <p>回到自己的产品，找一张最近退回的单子。请接班人只凭现有入口找到交付约定，重放你见过的现象，指出哪份证据能让他改签。卡住的第一处，通常比再写一页提醒更值得先修。</p>
      <p class="ft-source">${own('s4','验收材料给谁看')}　<a href="#learn/2/4/sec-4-3">工程专题 · 仓库里的交接</a></p>
    </section>`
  }
function mount(host){
    const states={}
    const change={reel:replay,proof:verify,branch,print:processPrint}
    for(const lab of host.querySelectorAll('[data-oe-part]')){
      const part=lab.dataset.oePart,root=lab.querySelector('.oe-canvas')
      const picker=k=>root.querySelector(`[data-oe="${k}"]`)
      const stack=[]
      states[part]=fresh[part]()
      function go(e){
        const control=e.target.closest(e.type==='click'?'button[data-oe]':'select[data-oe]')
        if(!control||!root.contains(control)||control.disabled)return
        const key=control.dataset.oe,was=states[part],back=key===part+'-undo',reset=key===part+'-reset'
        if(back){
          if(!stack.length)return
          states[part]=stack.pop()
        }else if(reset){states[part]=fresh[part]();stack.length=0}
        else{
          if(control.matches('select')&&(control.selectedIndex===-1||String(was[key])===control.value))return
          const state=clones(was)
          change[part](state,key,control.value,states.reel)
          if(JSON.stringify(state)===JSON.stringify(was))return
          stack.push(was)
          states[part]=state
        }
        const s=states[part]
        featurePages.redraw(root,renderers[part](s,!!stack.length),control)
        const first=root.querySelector('button:not(:disabled),select')
        let focus=reset?first:picker(key)
        if(part==='print'&&!was.base&&s.base)focus=picker('addition')
        if(!focus||focus.disabled)focus=back?picker(part+'-reset'):first
        const status=root.querySelector('.oe-show')
        if(part==='branch'&&status&&!back&&!reset&&control.tagName==='BUTTON')focus=status
        const notice=reset?'本节已重置。':back?'已撤回上一步。':
          part==='reel'&&key.startsWith('cut')?frames[s.cursor]+'，当前有声拍 '+play(s.hit,s.patch)[s.cursor].screen.join('、'):
          status?.textContent||(key==='first'?'已签初判，可拆信。':'记录已更新。')
        lab.querySelector('.oe-live').textContent=focus===status?'':notice
        if(focus!==host.ownerDocument.activeElement)focus.focus({preventScroll:true})
        const rect=focus.getBoundingClientRect(),bottom=window.innerHeight
        const seeReply=control.tagName==='BUTTON'&&status&&!reset&&!back
        if(reset||rect.top<115||rect.bottom>bottom-12||seeReply&&status.getBoundingClientRect().bottom>bottom-12)
          focus.scrollIntoView({block:'center',inline:'nearest'})
      }
      lab.addEventListener('click',go);lab.addEventListener('change',go)
    }
  }
  window.studyFeatures['OAI-02']={
    title:'撤销之后，鼓点真的回来了吗？',menu,render,mount
  }
})()
