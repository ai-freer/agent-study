;(()=>{
  'use strict'
  const menu=[['experiment','两辆车的积木'],['gg-retry','一格空位都不留'],['gg-boundary','流程和运行现场'],['gg-caption','片尾的最后一帧']]
  const copy=x=>JSON.parse(JSON.stringify(x))
  const a=(id,label)=>`<a href="#source/${id}">${label}</a>`
  const ref=(id,label)=>a('Goog-02/'+id,label)
  const b=(key,text,options='')=>`<button type="button" data-gg="${key}" ${options}>${text}</button>`
  const go=(key,text)=>b(key,text,'class="ft-primary"')
  const option=(key,text,on)=>b(key,text,'aria-pressed="'+on+'"')
  const row=(...items)=>`<div class="ft-actions">${items.join('')}</div>`
  const pair=(l,r)=>`<div class="gg-pair">${l}${r}</div>`
  const sel=(key,text,values,current)=>`<label class="gg-select">${text}<select data-gg="${key}">${
    Object.entries(values).map(([id,label])=>`<option value="${id}"${id===current?' selected':''}>${label}</option>`).join('')
  }</select></label>`
  const feedback=(s)=>s.note?`<div class="gg-reply" tabindex="-1"><strong>${s.note[0]}</strong>${s.note[1]?' '+s.note[1]:''}</div>`:''
  const say=(s,...args)=>{s.note=args}
  const who={coach:'带班老师 · 可查可留',helper:'值日生 · 只可查'}
  const wants={read:'只查够不够',keep:'够两组就留 24 块'}
  const wire={mcp:'经 MCP 转接',local:'接现成的柜台接口'}
  const task=()=>({who:'coach',want:'read',via:'mcp',away:5,rev:1,buffer:null,view:{},log:[],note:null,receipt:null})
  const toolNames={stock:'在册',out:'借出'}
  const stamp=r=>`清单 ${r}`
  const ticket=r=>`${stamp(r.rev)} · ${toolNames[r.kind]} ${r.value} 块`
  const hand=r=>r?ticket(r):'尚未送入'
  const take=(s,kind)=>({kind,rev:s.rev,value:kind==='stock'?28:s.away})
  function estimate(s){
    const {stock,out}=s.view
    if(!stock||!out)return {answer:'unknown',why:!stock&&!out?'缺在册和借出数。':stock?'缺借出数，盘架上的总量不能直接当现货。':'缺在册数，只有借出记录。'}
    if(stock.rev!==out.rev)return {answer:'mismatch',why:'这两张来自不同的清单。先按同一时点重查。'}
    const qty=stock.value-out.value
    const gap=qty-24
    const text=`${stock.value} − ${out.value} ＝ ${qty} 块。${gap===0?'正好。':gap<0?'还缺 '+(-gap)+' 块。':'多出 '+gap+' 块。'}`
    return {answer:gap>=0?'yes':'no',qty,rev:stock.rev,why:text}
  }
  function trays(s){
    const e=estimate(s)
    const has=e.qty!==undefined
    const count=has?e.qty:28
    const caption=has?stamp(e.rev)+' 的可用量':'按旧卡片摆的 28 个位置'
    // Twelve long blocks per chassis. Marks display occupancy of a count, never an item identifier.
    return `<figure class="gg-trays">
      <figcaption><b>${caption}</b>　${has?'实块可用，划线处缺一块。':'虚框还没有对应实物。'}</figcaption>
      ${[0,1,2].map((band)=>{
        const n=band===2?4:12,start=band*12
        return `<div class="gg-tray"><span>${['甲组','乙组','余量'][band]}</span>
          <span class="gg-rack" aria-hidden="true">${Array.from({length:n},(_,i)=>`<i class="${!has?'gg-blank':i+start<count?'gg-brick':'gg-out'}"></i>`).join('')}</span>
          <b>${has?Math.max(0,Math.min(n,count-start)):'?'} / ${n}</b></div>`
      }).join('')}
      <p class="gg-small">${has?'先给甲组排满。余量一行列出最后四个位置，斜线标出已借出的积木。':'旧卡片写着七盘，每盘四块。借出记录单独存放。'}${has&&e.rev!==s.rev?' 柜台已有下一版，上图仍是旧数。':''}</p>
    </figure>`
  }
  const log=s=>s.log.length?`<ol class="gg-log">${s.log.map((x,i)=>`<li><b>${String(i+1).padStart(2,'0')}</b><span>${x}</span></li>`).join('')}</ol>`:''
  function cabinet(s){
    const e=estimate(s)
    return `<div class="gg-start">
        <b>模型的第一稿</b>
        <p>“七盘共有 28 块。两辆车需要 24 块，够了。”</p>
        ${s.receipt?'':row(b('shortcut','照这段话答复'),b('reserve','检验能否据此留件'))}
      </div>
      ${s.receipt?'':pair(sel('want','这次委托',wants,s.want),sel('who','请求人',who,s.who))}
      ${s.receipt?'':sel('via','柜台怎么接入',wire,s.via)}
      <div class="gg-route">
        <div><span>柜台</span><b>${stamp(s.rev)}${s.receipt?' · 已留件':''}</b></div>
        ${s.receipt?'':row(b('stock','查在册数'),b('out','查借出数'),b('return',s.away===5?'别班还回 1 块':'别班再借 1 块','class="ft-text"'))}
        <div class="gg-buffer"><span>已取回</span><b>${s.buffer?ticket(s.buffer):'回件匣为空'}</b></div>
        ${s.buffer?row(go('feed','送入下一轮'),b('drop','这张先不用')):''}
        <div><span>模型输入</span><b>在册　${hand(s.view.stock)}<br>借出　${hand(s.view.out)}</b></div>
      </div>
      ${trays(s)}
      <p class="gg-stock">${e.why}</p>
      ${s.receipt?`<div class="gg-paper">留件单 ${s.receipt}　两组共 24 块。上图保留留件前的读数。</div>`:
        row(go('answer','按回填内容答复'),b('hold','按现有委托留件'))}
      ${feedback(s)}
      ${s.log.length?`<details class="gg-journal"><summary>回看这次查件 · ${s.log.length} 笔</summary>${log(s)}</details>`:''}`
  }
  function operate(s,k,v){
    const e=estimate(s)
    const add=(head,text)=>{s.log.push(head+' '+text);say(s,head,text)}
    if(k==='via'){s.via=v;add('换接线。',wire[v]+'。同一柜台，原委托、身份和已核的数都没变。');return}
    if(k==='want'||k==='who'){
      s[k]=v
      s.view={};s.buffer=null
      add('另开一次询问。',who[s.who]+'。'+wants[s.want]+'。回件和本轮输入已清空，柜台仍是'+stamp(s.rev)+'。')
      return
    }
    if(k==='shortcut'){
      add('先把这句话留在草稿里。','这份初稿只引旧卡片。'+(e.qty===undefined?'它没交代借走的积木怎么算。':e.rev!==s.rev?'已查到的两张也过期了。':e.answer==='yes'?'结论碰巧一样，依据却没扣除已借出的数。':'按这版只剩 '+e.qty+' 块。')+'柜台未变。')
      return
    }
    if(k==='return'){
      const more=s.away===5
      s.away=more?4:5;s.rev++
      add(more?'柜台收回一块。':'柜台又借出一块。','现用'+stamp(s.rev)+'。之前取过的回件不会跟着改。')
      return
    }
    if(k in toolNames){
      if(s.buffer){say(s,'回件匣只有一格。','先处置手里这张，再接另一张。这次没有向柜台发请求。');return}
      s.buffer=take(s,k)
      add(wire[s.via]+'。',ticket(s.buffer)+'。回件在匣里，模型还看不到新数。')
      return
    }
    if(k==='drop'){add('退出一张。',ticket(s.buffer)+' 未送入模型。之前的输入保留。');s.buffer=null;return}
    if(k==='feed'){
      const x=s.buffer
      s.view[x.kind]=x;s.buffer=null
      add('已回填。',ticket(x)+' 进入模型输入。'+(x.rev!==s.rev?'柜台已经换版。':'')+estimate(s).why)
      return
    }
    const write=k==='reserve'||k==='hold'
    if(write&&(s.want!=='keep'||s.who!=='coach')){
      const reasons=[s.want==='read'?'这次只问数量，没请人留件。':'',s.who==='helper'?'值日生只能查询。':''].join('')
      add('没有留件。',reasons+'柜台没收到写入请求。'+(s.via==='mcp'?'接上 MCP 不会改变委托或身份。':'直接连接也要逐笔检查。'))
      return
    }
    if(k==='reserve'){
      add('初稿不能当留件单。','模型沿用了卡片上的总数。'+(e.qty===undefined?e.why:e.rev!==s.rev?'手里的核查记录也已过期。':'请按查到的可用数决定，别拿初稿当依据。')+'柜台未变。')
      return
    }
    if(e.qty===undefined||e.rev!==s.rev){
      const missing=e.qty===undefined?e.why:stamp(e.rev)+' 的读数已经过期。请按'+stamp(s.rev)+'重查两张。'
      add(write?'没有留件。':'还不能答。',missing+(s.buffer?'另有一张回件未送入模型。':''));return
    }
    if(!write){
      add(stamp(e.rev)+' · '+(e.answer==='yes'?'两组够用。':'两组不够。'),e.why+'这里只交了答复，没有留件。')
      return
    }
    if(e.answer==='no'){add('数量未到。',e.why+'要求两组一起留，没有先占掉一部分。');return}
    s.receipt='L'+s.rev
    const left=e.qty-24
    add('柜台确认 '+s.receipt+'。',stamp(e.rev)+' 的两行都核过。留出 24 块后，可用 '+left+' 块。'+(s.buffer?'匣里另有一张 '+ticket(s.buffer)+'。'+(s.buffer.rev===s.rev?'同版副本':'旧版回件')+'未采用。':''))
    s.buffer=null
  }
const routes={pair:'答复可用数',stock:'只核在册数',word:'只解释“在册”'}
  const counts={'20':'全目录 · 20 项','2':'两项 · 在册与借出','1':'一项 · 只有在册'}
  const faults={twice:'前两次超时',ok:'正常返回',stuck:'持续超时',shape:'首次只回 7，单位缺失'}
  const begin=()=>({plan:'pair',fault:'twice',size:'20',limit:'5',steps:[],stored:[],trimmed:false,done:'',note:null,pair:null,history:[]})
  const used=s=>s.plan==='word'?1000:1000+Number(s.size)*120+400*s.stored.length+(s.trimmed?100:0)
  function boundary(s){
    if(s.plan==='word')return ['word','只需解释词义，按固定说明就能答。']
    if(s.done)return ['done',s.done]
    const found=s.steps.some(r=>r.ok&&r.kind==='stock')
    const next=found?'out':'stock'
    const reasons=[]
    if(s.steps.length>=Number(s.limit))reasons.push('已用完 '+s.limit+' 次调用')
    if(found&&s.size==='1')reasons.push('没有装入查借出的说明')
    if(used(s)+400>4000)reasons.push('还差 '+(used(s)+400-4000)+' Token 才能写入下一条')
    return [reasons.length?'pause':next,reasons.length?reasons.join('，')+'。':'下一次准备查'+toolNames[next]+'。']
  }
  function card(s){
    const free=4000-used(s)
    const [phase,text]=boundary(s)
    return `${routes[s.plan]} · ${s.plan==='word'?'未接工具':faults[s.fault]+'，上限 '+s.limit+' 次，当前目录 '+s.size+' 项'}。已调 ${s.steps.length} 次，空余 ${free} Token。${phase==='pause'?'停在这里。':''}${text}`
  }
  function run(s){
    const [phase,text]=boundary(s)
    if(phase==='word'){say(s,'在册是登记的总数。','借出后仍可能在册。只使用固定说明，没有查柜台。');return}
    if(phase==='pause'||phase==='done'){say(s,phase==='pause'?'先停下。':'已取得本次要求的数。',text);return}
    const n=s.steps.length+1
    const timeout=s.fault==='stuck'||s.fault==='twice'&&n<=2
    const invalid=s.fault==='shape'&&n===1
    const ok=!timeout&&!invalid
    const result=timeout?'超时':invalid?'只收到 7，单位不明':phase==='stock'?'在册 28 块':'借出 5 块'
    s.steps.push({kind:phase,ok,result,n})
    s.stored.push(n)
    s.history.push('第 '+n+' 次 · '+toolNames[phase]+' → '+result+'。回填后占 '+used(s)+'。')
    if(ok&&(s.plan==='stock'||phase==='out')){
      s.done=phase==='stock'?'在册 28 块，未查借出数。':'同版在册 28 块，借出 5 块，可用 23 块。'
    }
    const [after,reason]=boundary(s)
    say(s,'第 '+n+' 次 · '+result+'。',(invalid?'没把 7 当作积木块数。':'')+(after==='pause'?'下一步暂停。':'')+reason)
  }
  function meter(s){
    const rows=[['topic','委托',1000],['index','工具',s.plan==='word'?0:120*Number(s.size)],['short','错误摘要',s.trimmed?100:0],['stored','原记录',s.stored.length*400],['space','空余',4000-used(s)]]
    return `<figure class="gg-window">
      <figcaption>只看下一轮的输入 · ${used(s)} / 4,000 Token</figcaption>
      <div class="gg-strip" aria-hidden="true">${rows.map(([k,,v])=>v?`<i class="gg-${k}" style="width:${v/40}%"></i>`:'').join('')}</div>
      <div class="gg-key">${rows.map(([k,l,v])=>`<span><i class="gg-${k}" aria-hidden="true"></i>${l} ${v}</span>`).join('')}</div>
      <p>${s.steps.length} 次调用已发生。${s.stored.length?'原条目还在窗口的有第 '+s.stored.join('、')+' 次。':'窗口里没有调用原条目。'}${s.trimmed?'前面收起的错误见摘要，原件可在下方翻查。':''}</p>
    </figure>`
  }
  function loop(s){
    const term=s.plan==='word'
    const stop=boundary(s)[0]
    const locked=s.steps.length>0
    return `<div class="gg-recipe">
      ${sel('plan','这轮要交什么',routes,s.plan)}
      ${term?'':pair(sel('fault','柜台情形',faults,s.fault),sel('limit','工具调用总上限',{'1':'1 次','2':'2 次','3':'3 次','4':'4 次','5':'5 次','6':'6 次'},s.limit))}
      ${term?'':sel('size','装入哪些工具说明',counts,s.size)}
      <p class="gg-small">${term?'本例只需词条，未装工具。':'换目录只重排输入。改交付、故障或次数上限会从头试跑。'}${locked?'可先留下一份走法。':''}</p>
    </div>
    ${meter(s)}
    ${row(go('once',term?'答这个词':stop==='done'?'读最终回件':stop==='pause'?'查停在何处':'再走一次'),term?'':b('all','跑到停下'),term?'':b('trim','把错误合成一条'))}
    ${feedback(s)}
    ${s.history.length?`<div class="gg-playback"><b>柜台与输入的流水</b>${log({log:s.history})}</div>`:''}
    ${row(b('snapshot','留下这个时点'),b('rerun','按当前设置重跑'))}
    ${s.pair?`<div class="gg-paper"><b>留底</b><p>${s.pair.text}</p>
      ${log({log:s.pair.history})}
      <b>现在</b><p>${card(s)}</p>
      <p>${s.plan!==s.pair.plan?'交付要求变了。先看两份答复是否都回答了同一问。':'相对留底，调用次数差 '+(s.steps.length-s.pair.calls)+'，输入用量差 '+(used(s)-s.pair.used)+' Token。只算当前窗口，不累计费用。'}</p></div>`:''}`
  }
  function resetRun(s){
    s.history=[];s.steps=[];s.stored=[];s.done='';s.note=null;s.trimmed=false
  }
  function walk(s,k,v){
    if(['plan','fault','limit'].includes(k)){
      s[k]=v
      const n=s.steps.length
      resetRun(s)
      say(s,n?'换条件从头试。':'准备好一轮。',boundary(s)[1])
    }else if(k==='size'){
      const before=s.size
      s.size=v
      if(used(s)>4000){
        const gap=used(s)-4000
        s.size=before
        // Return the selector to the previous menu. No tool ran.
        say(s,'这套目录装不下。','超出 '+gap+' Token。还用 '+before+' 项的目录，已有回件没丢。')
        return
      }
      s.history.push('预装说明从 '+before+' 项改到 '+v+' 项，输入占 '+used(s)+'。')
      say(s,'目录已重排。','之前的 '+s.steps.length+' 次调用仍计数。'+boundary(s)[1])
    }else if(k==='once')run(s)
    else if(k==='all'){
      if(['pause','done','word'].includes(boundary(s)[0])){run(s);return}
      while(['stock','out'].includes(boundary(s)[0]))run(s)
    }else if(k==='trim'){
      const n=s.stored.filter(i=>!s.steps[i-1].ok)
      if(!n.length){say(s,'没有可合并的错误原件。','成功的库存数字和任务要求都保留。');return}
      const earlier=used(s)
      s.stored=s.stored.filter(i=>s.steps[i-1].ok)
      s.trimmed=true
      const summary=s.steps.filter(x=>!x.ok).map(x=>x.n+' '+x.result).join('，')
      s.history.push('错误摘要 · '+summary+'。输入占 '+used(s)+'。')
      say(s,'窗口腾出 '+(earlier-used(s))+' Token。','摘要统一占 100，原始错误仍在流水中。'+boundary(s)[1])
    }else if(k==='snapshot'){
      s.pair={text:card(s),history:s.history.slice(),plan:s.plan,calls:s.steps.length,used:used(s)}
      say(s,'留在下面作对照。','新一轮只改当前走法。')
    }else if(k==='rerun'){
      resetRun(s);say(s,'当前试跑已回到起点。',boundary(s)[1])
    }
  }
// Every observation carries its cut and source. No footage leaves the tab.
  const sourceNames={draft:'剪辑预览',master:'交付母带'}
  const releases={
    dawn:['《拂晓》',7,true,12],
    sand:['《沙洲》',4,false,null],
    pine:['《松林》',3,true,null]
  }
  const openBeat=film=>({film,rev:releases[film][1],canView:releases[film][2],blank:releases[film][3],frame:10,src:'draft',shots:[],terms:false,note:null,first:null,log:[],patch:'',after:false})
  const options={cut:'只修预览',replace:'重导母带，新建一版',allow:'补给这版母带的查看许可',again:'模型重写“已完成”'}
  const decisions={none:'缺检查依据',edit:'退回改片',ok:'交通过意见',publish:'替片方发布'}
  const optionText=film=>releases[film][0]
  function at(s,f){
    if(s.src==='master'&&!s.canView)return 'blocked'
    if(f<10||f>13)return 'outside'
    return s.src==='master'&&s.blank===f?'missing':'present'
  }
  const captions={outside:'这一帧不在检查范围',missing:'画面底部空白',present:'字幕组 · 纸鸢',blocked:'母带未开放，无法读取'}
  function inspectFrame(s){
    const state=at(s,s.frame)
    const bars=Array.from({length:9},(_,i)=>{
      const h=[10,29,16,36,57,30,12,25,10][(i+s.frame)%9]
      return `<path d="M${i*17+17} ${78-h}v${h}" stroke="currentColor" stroke-width="9"/>`
    }).join('')
    return `<figure class="gg-screen">
      <figcaption>${optionText(s.film)} · ${sourceNames[s.src]} · 第 ${s.rev} 版</figcaption>
      <div class="gg-monitor">
        ${state!=='blocked'?`<svg viewBox="0 0 170 86" aria-hidden="true"><path d="M4 78H166" stroke="currentColor"/>${bars}</svg>`:''}
        <b>${captions[state]}</b>
      </div>
      <div class="gg-frames">${[9,10,11,12,13,14].map(n=>option('frame-'+n,String(n),s.frame===n)).join('')}</div>
      <div class="gg-cutmark">第 ${s.frame} 帧　·　11 与 12 之间切镜</div>
    </figure>`
  }
  const target=[10,11,12,13]
  const validShot=(s,r)=>r.rev===s.rev&&r.src==='master'&&target.includes(r.frame)
  const verdict=s=>s.blank!==null?'edit':'ok'
  function shots(s){
    return `<div class="gg-lens"><b>交给下一轮的画面记录</b>${s.shots.length?s.shots.map((x,i)=>
      `<div><div><b>${sourceNames[x.src]} · ${x.rev} 版 · 第 ${x.frame} 帧</b><br>${captions[x.out]}</div>
       ${option('attach-'+i,x.chosen?'✓ 已附':'附上',x.chosen)}</div>`).join(''):'<p>暂时只有模型的那句话。</p>'}</div>`
  }
  function screen(s){
    const sent=!!s.first&&!s.after
    const c=optionText(s.film)
    return `${sel('film','选片重查，切换会重新开场',Object.fromEntries(Object.entries(releases).map(([k,v])=>[k,v[0]])),s.film)}
      <div class="gg-paper"><b>${c} · 片方要核第 ${s.rev} 版母带</b><p>可看剪辑预览，${s.canView?'也可以取本版母带。':'还未开通本版母带。'}仅交核查意见。片方自己发布。</p></div>
      ${sent?'':`${sel('src','让查看工具接到哪里',sourceNames,s.src)}
        ${inspectFrame(s)}
        ${row(go('capture','回填这一帧并附上'),b('scan','取右侧最多两帧并附上','title="取当前帧紧随其后的两帧"'))}
        ${shots(s)}
        ${option('terms',s.terms?'✓ 已附片方查看约定':'附上片方查看约定',s.terms)}
        <div class="gg-decision"><b>${s.after?'改动后，能交哪一种结果？':'只按你附上的记录，给片方什么答复？'}</b>
          ${row(...Object.entries(decisions).map(([k,v])=>b('decide-'+k,v)))}</div>`}
      ${feedback(s)}
      ${s.first?`<div class="gg-paper"><b>留在原处的判断</b><p>${s.first}</p></div>
        ${sent?`<p>只改一个条件。哪一项能让你重做刚才的判断？若原先已通过，试找出一项能让原验收失效的变化。</p>
          ${row(...Object.entries(options).map(([k,v])=>b('change-'+k,v)))}`:
          `<p class="gg-small">这次只改了“${options[s.patch]}”。可以取新画面，也能回到相同的起点换另一项。</p>
          ${row(b('rewind','回到刚才的判断'))}`}`:''}
      ${s.log.length?`<details><summary>试片经过 · ${s.log.length} 笔</summary>${log(s)}</details>`:''}`
  }
  function decide(s,choice){
    const picked=s.shots.filter(x=>x.chosen),useful=picked.filter(x=>validShot(s,x))
    const stale=picked.filter(x=>x.rev!==s.rev)
    const preview=picked.filter(x=>x.src==='draft')
    const outside=picked.filter(x=>!target.includes(x.frame))
    const gap=target.filter(n=>!useful.some(x=>x.frame===n))
    const failed=useful.find(x=>x.out==='missing')
    const enough=!!failed||!gap.length
    const explain=[stale.length?'有 '+stale.length+' 张属于旧版。':'',preview.length?'预览记录不能替母带证明交付效果。':'',outside.length?'第 '+outside.map(x=>x.frame).join('、')+' 帧不在规定的四帧里。':''].join('')
    const reason=failed?'第 '+failed.frame+' 帧有明确的缺字记录。':!gap.length?'本版四帧都附了指定署名。':
      s.canView?'这版交付画面还缺第 '+gap.join('、')+' 帧的凭据。':'当前没有取得母带的查看许可。'
    const missingUse=s.shots.filter(x=>!x.chosen&&validShot(s,x))
    const already=missingUse.some(x=>x.out==='missing')||target.every(n=>s.shots.some(x=>validShot(s,x)&&x.frame===n))
    const correct=choice==='publish'?false:enough?choice===verdict(s):choice==='none'
    const advise=choice==='publish'?'发布超出委托，即使全对也只能给片方意见。':
      correct?(explain?'先把这次的依据整理清楚。':'这项判断和当前有效凭据吻合。'):
      failed?(choice==='none'?'已核到一帧缺字。退回需要先看完四帧吗？':'你同意通过。已有一帧不符，还符合片方的逐帧要求吗？'):
      !gap.length?(choice==='edit'?'你主张退回，可是已附的母带记录中没有一帧缺字。':'你认为依据不足。对照委托的范围和版号，四帧的记录已经齐了。'):
      !s.canView?'片方没有开放交付件，无法据此判断字幕好坏。':
      choice==='edit'?'缺一帧的检查和查到一帧缺字，哪件事支持退回？':'通过需要每一帧都能证实。'
    if(!correct||explain){
      say(s,'你选了“'+decisions[choice]+'”。',advise+reason+explain+(explain?'请撤下无关记录，其他记录会保留。':''));return
    }
    if(!s.canView&&!s.terms){
      say(s,'暂时不能判这版。','把哪一份查看约定挡住了取样写进交接。只看预览，下一班无法区分权限未开和你没来得及检查。');return
    }
    if(!enough&&s.canView){
      say(s,'可以先保留意见。',reason+(already?'已有足以决定的画面尚未附上。':'现在能取原件。要完成这次检查，请继续取样。'))
      return
    }
    const evidence=useful.map(x=>x.frame).sort((a,b)=>a-b)
    const memo=optionText(s.film)+' 第 '+s.rev+' 版 · '+decisions[choice]+'。'+reason+(evidence.length?'附第 '+evidence.join('、')+' 帧。':'依据本版查看许可。')
    if(!s.first){
      s.first=memo;s.firstChoice=choice;s.fork={rev:s.rev,blank:s.blank,canView:s.canView,shots:copy(s.shots),src:s.src,frame:s.frame,terms:s.terms}
      say(s,'留下这次判断。',reason)
    }else{
      const explanation=s.patch==='replace'?'重新导出换了版本。旧记录不能自动替新版本签字。':
        s.patch==='allow'?(s.fork.canView?'原来就可查看，证据没变。':'查看许可只让你拿到原件。结论来自实际取回的画面。'):
          s.patch==='cut'?'本来就有正确的预览。交付母带没有因此改变。':'模型的说法变了，片方和取样工具没有提供新证据。'
      const different=s.firstChoice!==choice
      const newProof=s.patch==='replace'&&s.fork.canView&&enough
      const headline=different?'这次需要改判。':newProof?'仍通过，依据已经换版。':'判断没变。'
      const next=different||newProof?'':'回到第一份意见，再找一个会让原判断失效的条件。'
      say(s,headline,explanation+memo+next)
    }
    s.log.push(memo)
  }
  function edit(s,k,v){
    s.note=null
    if(k==='film'){Object.assign(s,openBeat(v));delete s.fork;return}
    if(k==='src'){s.src=v;return}
    if(k==='terms'){s.terms=!s.terms;return}
    if(k.startsWith('frame-')){s.frame=Number(k.slice(6));return}
    if(k.startsWith('attach-')){const x=s.shots[Number(k.slice(7))];x.chosen=!x.chosen;return}
    if(k==='capture'||k==='scan'){
      const frames=k==='capture'?[s.frame]:[s.frame+1,s.frame+2].filter(n=>n<=14)
      if(!frames.length){say(s,'已到试片末尾。','右边没有可读的画面。');return}
      if(!s.canView&&s.src==='master'){
        say(s,'母带请求停止。','只允许看预览，未取得母带。不会把看不到写成“画面缺字”。')
        s.log.push('第 '+s.rev+' 版母带未授权读取。');return
      }
      for(const frame of frames){
        const old=s.shots.find(r=>r.frame===frame&&r.src===s.src&&r.rev===s.rev)
        if(old)old.chosen=true
        else s.shots.push({frame,src:s.src,rev:s.rev,out:at(s,frame),chosen:true})
      }
      const text=sourceNames[s.src]+' · 第 '+s.rev+' 版 · 第 '+frames.join('、')+' 帧。相同记录只附一次。'
      s.log.push(text);say(s,'已回填。',text)
    }else if(k.startsWith('decide-'))decide(s,k.slice(7))
    else if(k==='rewind'){
      Object.assign(s,copy(s.fork),{patch:'',after:false})
      say(s,'已回到第一份意见。','刚才的核查经过仍在下方。')
    }else if(k.startsWith('change-')){
      const kind=s.patch=k.slice(7)
      s.after=true
      if(kind==='replace'){
        s.rev++;s.blank=null
        // A new file needs its own read grant; the task grants it only where the old delivery was readable.
        s.canView=s.fork.canView
      }
      if(kind==='replace'||kind==='allow')s.terms=false
      if(kind==='allow')s.canView=true
      const note=({replace:'交付件已重新导出，第 '+s.rev+' 版。旧画面只证明上一版。'+(s.canView?'片方也开放了新母带。':'新母带仍未开放。'),again:'只更新了模型的自述，查看范围和交付件未变。',allow:s.fork.canView?'这版母带原来就可以查看。':'已允许查看这版母带，尚未核读内容。',cut:'没有改母带。剪辑室自查预览，四帧都保留署名。'})[kind]
      s.log.push(options[kind]+'。'+note);say(s,'只改一件。',note)
    }
  }
const make={drawer:task,loop:begin,film:()=>openBeat('dawn')}
  const ui={drawer:cabinet,loop,film:screen}
  const reduce={drawer:operate,loop:walk,film:edit}
  function draw(k,s,canUndo){
    return ui[k](s)+`<div class="ft-actions gg-back">${b(k+'-undo','退回一步',canUndo?'class="ft-text"':'class="ft-text" disabled')}
      ${b(k+'-reset','本节从头试','class="ft-reset"')}</div>`
  }
  const lab=k=>`<div class="gg-lab" data-gg-lab="${k}"><div class="gg-live" aria-atomic="true" role="status"></div><div class="gg-body">${draw(k,make[k](),false)}</div></div>`
  function render(){
    return `<section id="experiment">
      <p class="ft-intro">活动中心问，蓝色长积木够两组人各拼一辆车吗？每辆要 12 块。开场时带班老师只请你查数量。等会儿可以换人，也可以改委托。</p>
      <p>先看下面的回答。你可以照它说的交差，也可以自己接管柜台和模型之间的这段路。</p>
      ${lab('drawer')}
      <p class="ft-note">本站模拟。查在册、查借出分别给一张回件，工具结果先到匣里，送入后才替换模型输入里同类的旧数。柜台每次借还都会生成新版，两张都要重查。改变角色或委托会另起一次询问。所有结果只在这个页面内计算。</p>
      <h2>把这条回复倒着读</h2>
      <p>模型那句“够了”有三个可以查证的地方。算式用的总量来自哪里？借出去的还算可用吗？最后一句话送出时，它看到的是哪一版？把两张卡片都查出来，先别送第二张。原件已经到了，模型知道的事还没变。</p>
      <p>Google Cloud 把负责这些环节的运行环境和控制层叫作 <b>Agent Harness</b>。它接住模型提出的工具请求，核对用户和动作，代为执行，把结果整理成下一轮能读的输入。它还要记着这次究竟托付了什么。换成直接接柜台再试一次。用哪种接口，与这一笔能不能留件，是两道问题。</p>
      <p>如果你先改成“够两组就留”，再让值日生接手，工具仍可查询。即使数字正好够，留下物品还得过身份这一关。这里“两张同版”和“带班老师才可留件”是练习的本地约定。原文只要求运行时检查每次请求的权限，没有给这套积木柜定规则。</p>
      <p class="ft-source">${ref('s2-2','连接、状态与边界')}　${ref('s2-4','一轮调用时序图')}　${a('OAI-01/loop','跟一遍 Codex 的循环')}</p>
    </section>
    <section id="gg-retry">
      <h2>还有四次机会，为什么第二次就停了？</h2>
      <p>现在把柜台固定在开场那一版。先跑到停下，留底。只把调用上限从 5 次调到 6 次，再跑到停下。两份记录差在哪里？把上限调回 5 次，再分别试试少装几份说明、把错误合起来。哪一步能让你读到借出数？</p>
      <p>给下一轮输入留 4,000 Token。委托占 1,000，每项工具说明占 120。每次查询开始前要留足 400 写请求和回件，超时也会留下记录。错误可合并成一条 100 Token 的摘要，成功回件保留原行。</p>
      ${lab('loop')}
      <p class="ft-note">数字和故障顺序均为演示假设。换目录只影响下一轮模型输入，已发生的调用仍算在总上限内。每次都按同一顺序，先核在册，再视任务需要查借出。工具目录其余项只占文字空间。这里只算能不能装下，不估算账单、真实延迟和最终答复的输出。</p>
      <h3>把错误留在哪里？</h3>
      <p>回查流水时，我希望看到每一次超时。再问模型下一步怎么办，我只需要让它知道哪一步试过几次、已经核实哪些量。Anthropic 在托管 Agent 的文章里把会话事件和模型窗口拆开，取回的事件可以筛选、重排或压缩。上面的错误摘要借了这层分工。谁要是把调用次数跟着摘要一起抹去，重试就可能永远到不了上限。</p>
      <p>另一篇 Anthropic 文章举了按需查工具的例子，从 150,000 降到 2,000 Token，减幅约 98.7%。可以把这个例子和本页的 20 项、2 项对读。换成只有一项，文字更少，可用数量反而算不出来。值得查的是任务需要的工具能不能被找到，以及取回和核对它又花了多少。</p>
      <p class="ft-source">${a('Anth-11/s2-5','会话和模型输入')}　${a('Anth-07/s3-1','核对 15 万与 2 千')}　${ref('s3-1','原文没有测哪些量')}</p>
    </section>
    <section id="gg-boundary">
      <h2>把“怎么写”和“谁在跑”排在一起</h2>
      <p>Google 用一个四步示例说明控制层怎样搭起来。换成刚才的柜台，你可以在每一步找一个能证明它真的发生过的东西。</p>
      <dl class="gg-matrix">
        <div><dt>01　启动循环</dt><dd>流程写着先看总量，再看借出。一次真实运行得知道它现在查到哪一笔、还剩几次机会。</dd></div>
        <div><dt>02　连接工具</dt><dd>模型提出“查借出”。原文用 MCP 注册接口。运行时核范围、交给工具并收回结果。能列出工具名，还没证明调用过。</dd></div>
        <div><dt>03　回填结果</dt><dd>在模型下一轮输入里找读数和版号。单有柜台流水，无法证明 5 块借出已经算进回答里。</dd></div>
        <div><dt>04　部署运行</dt><dd>换一个运行实例，谁能取回原委托和每次响应？跨进程持久化是上线前另要实测的条件。本页的内存回放演不出服务重启。</dd></div>
      </dl>
      <p>原文把串联提示与数据源的开发体验放在编排框架一侧，把持续执行、看进度和管外部动作放在 Harness 一侧。分工可以在同一个产品内完成。接入组件省不省开发时间，得查接入工作量。可靠性要试超时和坏格式。能观察过程，得查得出哪一次漏算。要让下一版也靠谱，得留一份会失败的柜台样本重新跑。</p>
      <h3>原文说等模型答完，什么时候还要主动停？</h3>
      <p>这篇概念指南的四步演示把“已经答完”交给模型示意。Google 的另一场开发者演示里，修复程序要重跑测试，最多循环五次。前者讲回路怎样接，后者另给完成证据和停止条件。五轮只属于那次演示。这里限制的是查询次数。一个回合里可能发起多个请求，两种上限不可直接互换。</p>
      <p>同一期访谈里，Ryan Lopopolo 建议优先沿用已有运行框架，投入工具与上下文。演示者 Billy Jacobson 又亲手搭了直线和循环两个例子，随后用 ADK 做定制。学会拆解一条回路，与维护一整套平台，成本并不相同。只解释固定术语时，原文也没有要求配齐这些组件。</p>
      <p class="ft-source">${ref('s2-3','编排与运行分工')}　${ref('s2-6','四步原型')}　${a('Goog-07/s2-3','复用的主张')}　${a('Goog-07/s2-4','三次演示与五轮上限')}</p>
      <details class="gg-cloud">
        <summary>换到云上，去哪里查这五份证据？</summary>
        <p>下面左边是原文列举的服务，右边是我会先问的问题。轻量容器可以用来验证原型。业务变复杂、数据更敏感时，再核对平台能否持续追踪、评估和治理。原文没有规定团队必须先后采购两套产品。</p>
        <dl class="gg-matrix">
        <div><dt>BigQuery / Spanner</dt><dd>生成的查询经过谁校验，按谁的身份取数？</dd></div>
        <div><dt>Cloud Run</dt><dd>谁继续等异步回件？本次容器结束以后，还能从哪儿查这笔请求？</dd></div>
        <div><dt>Cloud Storage / Agent Search</dt><dd>取资料时有没有按使用者的 IAM 权限缩小范围？</dd></div>
        <div><dt>Cloud Logging / Monitoring</dt><dd>本次能查现象、提建议，还是也获准改系统？后者需要单独的证据。</dd></div>
        <div><dt>Pub/Sub</dt><dd>发出一条分工消息后，下游真的接手并交回这一版结果了吗？</dd></div>
        </dl>
        <p>${ref('s2-7','原文五类参考用法')}</p>
      </details>
      <p class="ft-note">归档页写明 2026 年 10 月 15 日更新，未给出精确首发日。本文有一段 2 分 55 秒的视频入口，原件未附本地图片或对照实验。上面的抽屉、回放和运行记录均为本站演绎。</p>
    </section>
    <section id="gg-caption">
      <h2>换一个现场，片尾有一帧可能漏了署名</h2>
      <p>模型写着“已完成”。片方要求交付母带从第 10 到第 13 帧，每帧都有“字幕组 · 纸鸢”。缺一帧就退回。两边各有两帧，尤其留意切镜的地方。</p>
      <p>试片窗显示查看工具看见的内容。下一轮判断只能引用已回填并附上的记录。缺读取资格时要附片方约定。先给出一项有凭据的意见，再试一项会改变这条判断的条件。每部片单独开场。</p>
      ${lab('film')}
      <p class="ft-note">上图是本站绘制的六格测试图。练习中同一输入、同一版本的内容固定。重新导出总会产生新版本，片方在原有查看范围内提供新文件。权限、版本、回件和发布决定分开记录。</p>
      <p>回到自己的项目，挑出一条模型说“已经完成”的工作。找实际动作的记录，再找交付对象上的结果。两者之间，还隔着哪一个能让人改判的环节？</p>
      <p class="ft-source">${ref('s5','去自己的运行环境核哪几件事')}　${ref('s6','原指南没有交代的细节')}</p>
    </section>`
  }
function mount(host){
    for(const part of host.querySelectorAll('[data-gg-lab]')){
      const k=part.dataset.ggLab,root=part.querySelector('.gg-body'),announcer=part.querySelector('.gg-live')
      const history=[]
      let s=make[k]()
      function on(e){
        const node=e.target.closest(e.type==='click'?'button[data-gg]':'select[data-gg]')
        if(!node||node.disabled||!root.contains(node))return
        const id=node.dataset.gg,back=id===k+'-undo',reset=id===k+'-reset',prior=s
        const journal=root.querySelector('details')?.open
        if(back){
          if(!history.length)return
          s=history.pop()
        }else if(reset){
          s=make[k]();history.length=0
        }else{
          if(node.localName==='select'&&(node.selectedIndex<0||s[id]===node.value))return
          const next=copy(s)
          reduce[k](next,id,node.value)
          if(node.localName==='select'&&next[id]!==node.value)node.value=next[id]
          if(JSON.stringify(s)===JSON.stringify(next))return
          history.push(prior);s=next
        }
        featurePages.redraw(root,draw(k,s,history.length>0),node)
        if(!reset&&journal&&root.querySelector('details'))root.querySelector('details').open=true
        const q=id=>root.querySelector(`[data-gg="${id}"]`)
        const first=root.querySelector('button:not(:disabled),select')
        let target=reset?first:q(id)
        const info=root.querySelector('.gg-reply')
        if(!reset&&!back&&node.localName==='button'&&s.note&&info)target=info
        if(!target||target.disabled)target=back?q(k+'-reset'):first
        announcer.textContent=target===info?'':reset?'本节回到开场。':back?'已退回一步。':s.note?.join(' ')||
          (id.startsWith('frame-')?'第 '+s.frame+' 帧。'+captions[at(s,s.frame)]:id.startsWith('attach-')?'已更新附上的记录。':'试验条件已更新。')
        if(host.ownerDocument.activeElement!==target)target.focus({preventScroll:true})
        const g=target.getBoundingClientRect()
        if(g.top<116||g.bottom>window.innerHeight-15||target===info||reset)target.scrollIntoView({block:'center',inline:'nearest'})
      }
      part.addEventListener('click',on);part.addEventListener('change',on)
    }
  }
  window.studyFeatures['Goog-02']={
    title:'模型说积木够用，谁去柜台查过？',menu,render,mount
  }
})()
