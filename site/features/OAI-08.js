;(()=>{
  'use strict'
  const menu=[
    ['experiment','两条字幕的开头'],['pc-rush','追查 48 条请求'],
    ['pc-price','哪一种命中率'],['pc-study','证据能走多远'],['pc-sound','配音棚的旧录音']
  ]
  const n=x=>x.toLocaleString('en-US',{maximumFractionDigits:4})
  const pct=x=>(x*100).toFixed(1)+'%'
  const serial=x=>String(x).padStart(2,'0')
  const src=(path,label)=>`<a href="#source/${path}">${label}</a>`
  const here=(part,label)=>src('OAI-08/'+part,label)
  const out=(k,tag='div',cls='',initial='')=>`<${tag} data-pc-out="${k}" class="${cls}">${initial}</${tag}>`
  const status=k=>`<p role="status" data-pc-note="${k}" class="pc-note"></p>`
  const btn=(k,name,cls='')=>`<button type="button" class="${cls}" data-pc="${k}">${name}</button>`
  const check=(k,label)=>`<label class="pc-check"><input type="checkbox" data-pc-field="${k}"><span>${label}</span></label>`
  const field=(k,title,opts,group=k)=>`<label class="pc-field"><span>${title}</span>
    <select data-pc-field="${k}" data-pc-group="${group}">${Object.entries(opts).map(([id,v])=>`<option value="${id}"${k==='same'&&id==='1024'?' selected':''}>${v}</option>`).join('')}</select></label>`
  const history=k=>`<div class="pc-history">${btn('back-'+k,'撤销一步','ft-text')}${btn('reset-'+k,'重置字幕实验','ft-reset')}</div>`
  const rates={
    'gpt-5.2':[1.75,.175,90],'gpt-4o':[2.5,1.25,50],'gpt-4.1':[2,.5,75],'gpt-5-nano':[.05,.005,90]
  }
  const tariff=k=>field('rate-'+k,'沿用指南的文字输入报价',Object.fromEntries(
    Object.entries(rates).map(([id,[,,off]])=>[id,id+' · 命中降 '+off+'%'])),'rate')
  const defaults=()=>({ordered:false,meta:false,same:'1024',rate:'gpt-5.2',key:'show',pace:'rush',keep:false})
  const quantize=len=>len<1024?0:128*Math.floor(len/128)
  const lengthOf=p=>2006+(p.meta?0:16)
  const item=i=>i%2?'甲':'乙'
  // The source gives totals only. This layout is one possible synthetic pair.
  function shared(p,i,j){
    const other=item(i)!==item(j)
    if(other&&!p.ordered)return {len:256,where:'工具顺序'}
    if(!p.meta)return {len:960,where:'查错时间'}
    if(other&&+p.same<1024)return {len:960+(+p.same),where:'两组词表'}
    return {len:1984,where:'本条字幕'}
  }
  function charge(p,total,cached){
    const [regular,discounted,off]=rates[p.rate]
    return {regular,discounted,off,full:(total*100-cached*off)/100,dollars:((total-cached)*regular+cached*discounted)/1e6}
  }
  const usd=c=>'$'+c.dollars.toFixed(9).replace(/0+$/,'').replace(/\.$/,'')
  const snapshot=p=>(p.ordered?'工具同序':'工具换序')+'、'+(p.meta?'时间不进输入':'时间在输入里')+'、词表从头相同 '+n(+p.same)
  function pair(p){
    const {len,where}=shared(p,1,2),total=lengthOf(p),hits=quantize(len),bill=charge(p,total,hits)
    return {len,where,total,hits,bill}
  }
  function strip(p,line,a){
    const glyph=(w,v,kind)=>`<span class="pc-seg pc-${kind}" style="flex:${w} 0 0">${v}</span>`
    // All lengths use the same x scale. Tiny regions are read in the caption.
    return `<div class="pc-film">
      <div class="pc-perfs"></div>
      <div class="pc-frames">
        ${glyph(256,'头','head')}${glyph(256,line===2&&!p.ordered?'年·词':'词·年','tools')}
        ${glyph(448,'说明','rules')}${p.meta?'':glyph(16,'','time')}
        ${glyph(1024,item(line)+'组词表','vocab')}${glyph(22,'','tail')}
      </div>
      <div class="pc-perfs"></div>
      <i class="pc-cut" style="left:${a.len*100/a.total}%"></i>
    </div>`
  }
  function frames(p){
    const a=pair(p),{len,total,hits}=a
    const receipt=`两条输入各 ${n(total)}。第 ${n(len+1)} 个 Token 开始不同，出在${a.where}。共同开头 ${n(len)}，可计 ${n(hits)}。`
    return `<div class="pc-slate"><b>影展字幕室</b><span>01 与 02　·　各 ${n(total)} Token</span></div>
      <div class="pc-reels" role="img" aria-label="${receipt}">
        <span>01</span>${strip(p,1,a)}<span>02</span>${strip(p,2,a)}
        <span>复用</span><div class="pc-meter">
          <i style="width:${len*100/total}%"></i><b style="width:${hits*100/total}%"></b>
        </div>
      </div>
      <div class="pc-key"><span><i class="pc-dash"></i>第一处不同</span><span><i class="pc-same"></i>连续相同</span><span><i class="pc-stripe"></i>计入复用</span></div>
      <p class="pc-cutline">第一处差异在${a.where}，第 <b>${n(len+1)}</b> 个 Token。${hits?'其中 '+n(hits)+' 个可复用。':'这次复用 0 个。'}</p>`
  }
  function pairResult(p,before){
    const {len,total,hits,bill,where}=pair(p)
    const prior=before&&pair(before)
    const why=!hits?'还没到 1,024。后面再有一整页相同的字，也接不上这个开头。':
      '从 1,024 起，每凑足 128 才多记一次。'+(len===hits?'这一段正好够整格。':'另有 '+n(len-hits)+' 个虽相同，还不满一格。')
    const plan=!p.ordered?'01 先列词库再列年表，02 正好颠倒。'+(!p.meta?'查错时间也不同，排在它后面。':''):
      !p.meta?'两次时间不同，整份词表都排在它后面。':
      (+p.same===1024?'两组沿用同一份词表。各自的末句只占 22 个 Token。':'词表开头相同的 '+n(+p.same)+' 个，要连同前面 960 个一起算。')
    return `<div class="pc-figureline"><div><span>从头相同</span><b>${n(len)}</b></div><div><span>可复用</span><b>${n(hits)}</b></div><div><span>新算</span><b>${n(total-hits)}</b></div></div>
      <p>${plan}${why}</p>
      <p class="pc-receipt">02 的输入费　${n(total-hits)} × ${bill.regular} ＋ ${n(hits)} × ${bill.discounted}，再除以一百万，约 <strong>${usd(bill)}</strong>。</p>
      ${prior?`<p class="pc-small">上次排法　${snapshot(before)}。首处是${prior.where}，可复用 ${n(prior.hits)}。按 ${before.rate} 算为 ${usd(prior.bill)}。</p>`:''}`
  }
  function opening(){
    return `<section id="experiment">
      <h2>两条字幕，为什么整页词表都要重算？</h2>
      <p class="ft-intro">甲组校「织机停了」，乙组校「灯又亮了」。开场时，两组共用一份 1,024 Token 的术语表，第二次请求却没省下一点输入费。查错时间和工具次序都变了。只修一处，能省多少？</p>
      <p class="ft-note">按 OpenAI 2026 年 3 月 25 日的指南推演，只适用于 GPT-5.6 之前的模型。字幕、分词长度、落点和费用均为本站模拟，不发送请求。</p>
      <figure class="pc-opening">
        ${out('films','div','',frames(defaults()))}
        <figcaption>同一台机器先读 01，再读 02，缓存还在。每条从左读起。「词」「年」是查词库、查年表两件工具。片尾细条是新字幕。</figcaption>
      </figure>
      <div class="pc-work">
        ${check('meta','把查错时间移到输入外的 metadata')}
        ${check('ordered','两组按相同次序列出工具')}
        ${field('same','甲乙词表从头相同的 Token 数',{'0':'0','63':'63','64':'64','191':'191','192':'192','959':'959','960':'960','1024':'1,024'})}
        ${tariff('pair')}${out('receipt','div','',pairResult(defaults()))}${status('pair')}${history('pair')}
        <p class="pc-small">字幕实验的前三节共用输入报价。前两节沿用同一排法。撤销和重置对这三节一起生效。</p>
      </div>
      <details class="pc-fold"><summary>打开两份发送记录，按位置复算</summary>
        ${out('fields')}
        <p>从 1 开始编号。固定头 256、工具 256、说明 448。时间若在正文占 16，词表各 1,024，尾句各 22。分词长度预先给定，没有用字数猜 Token。不同段的第一个 Token 就不同，词表按上面所选的长度分开。</p>
      </details>
      <h3>哪里复用，哪里还得算？</h3>
      <p>读过「她坐在河岸边」，再给这句话接上「天阴了」，模型仍要结合上文读新词。先前处理开头时，注意力层已经为它算过键和值，合称 <strong>KV</strong>。新词的查询向量可以用这些键找关联，再从值里取信息。省下的是那段开头的预填充计算。旧字仍占窗口，回答也还要生成。指南说缓存自动启用，不收额外的启用费。命中的输入仍按缓存价计费。</p>
      <p>原文 §3.1 的用量示例值得倒着读。输入 2,006，输出 300，总计 2,306。<code>usage.prompt_tokens_details.cached_tokens</code> 是 1,920。剩下的 86 个输入没有按缓存价算。单凭回执，能确定第 1,921 个 Token 不同吗？试着让上面的 02 也报出这个数字，看看虚线在哪里。</p>
      <p>这是归档示例的字段。接入时认准所用接口实际返回的输入和缓存明细。文字、图片、音频、工具和结构化输出格式都可能进入前缀。比对要按服务实际拼出的 Token 顺序，不能只看两句台词或把 JSON 字符偏移当成 Token 位置。</p>
      <p class="ft-source">${here('s1','版本范围')} · ${here('s2-2','原文 §2.1 的河岸例子')} · ${here('s2-3','门槛与用量')} · ${src('OAI-01/s2-3','Codex 的实际拼装次序')}</p>
    </section>`
  }
  function inputRows(p){
    const clock=p.meta?0:16
    const row=(start,end,first,second=first)=>`<div><b>${start}–${end}</b><span>${first}</span><span>${second}</span></div>`
    return `<div class="pc-ledger"><div><b>位置</b><b>01 · 甲</b><b>02 · 乙</b></div>
      ${row(1,256,'字幕校对')}
      ${row(257,512,'词库、年表',p.ordered?'词库、年表':'年表、词库')}
      ${row(513,960,'核对片名')}
      ${clock?row(961,976,'查错时间甲','查错时间乙'):''}
      ${row(961+clock,1984+clock,'甲组词表',+p.same===1024?'与甲组相同':'前 '+p.same+' 个相同')}
      ${row(1985+clock,2006+clock,'织机停了','灯又亮了')}</div>
      <p>${clock?'两组的查错时间都写在了输入里。':'查错时间在 metadata，不占用上述输入。'} 词表后面的台词每条都不同。</p>`
  }

  const keys={show:'全场用一个键',group:'甲、乙各用一个键',unique:'每条都用新键'}
  const paces={rush:'一分钟内发完 24 条',slow:'两分钟各发 12 条'}
  const labels={ordered:'工具次序',meta:'查错时间',same:'词表',rate:'报价',key:'分组键',pace:'发送节拍',keep:'跨场保留'}
  const captions=p=>keys[p.key]+'，'+paces[p.pace]+'，第二场'+(p.keep?'保留':'清空')+'旧缓存'
  const branch=p=>snapshot(p)+'。'+captions(p)+'。'+p.rate
  function traffic(p){
    const log=[]
    for(let i=1;i<=48;i++){
      const second=i>24,j=(i-1)%24
      const time=(second?'14:':'10:')+(p.pace==='slow'&&j>=12?'01':'00')+':'+serial(2*(p.pace==='slow'?j%12:j))
      const key=p.key==='group'?item(i):p.key==='unique'?'片'+serial(i):'全场'
      const shift=p.key==='show'&&p.pace==='rush'&&j>=15
      const host=p.key==='unique'?'机'+serial(i):p.key==='group'?(item(i)==='甲'?'机01':'机02'):(shift?'机02':'机01')
      // This is an explicit placement trace, not a model of a platform load balancer.
      let seen=0,len=0,source=null,where='',expired=false
      for(const prior of log){
        if(prior.host!==host)continue
        if(second&&!p.keep&&prior.i<=24){expired=true;continue}
        seen++
        const match=shared(p,i,prior.i)
        if(match.len>=len){len=match.len;where=match.where;source=prior.i}
      }
      log.push({i,time,key,host,shift,seen,expired,len,where,source,cached:quantize(len)})
    }
    const total=lengthOf(p)*log.length, count=log.filter(r=>r.cached>0).length
    const hits=log.reduce((v,r)=>v+r.cached,0)
    return {log,total,count,hits,bill:charge(p,total,hits)}
  }
  function traceRow(p,r){
    const {i,time,key,host,shift,seen,len,where,source,expired,cached}=r
    let why
    if(seen)why='这台机器还留着 '+seen+' 条记录。最长的共同开头可在 '+serial(source)+' 找到，连续 '+n(len)+' 个，从'+where+'开始分开。'+(cached?'':'长度不够计入。')
    else if(expired)why='这台机器在第一场处理过字幕。两场之间清掉了缓存，眼下没有可比的旧记录。'
    else why=i===1?'它是第一条，先前没有可读的记录。':
      p.key==='unique'?'这条用了新键，在本次排法里也恰好落到一台空机器。':
      shift?'在这份排班表上，从本分钟第 16 条起改派。前 15 条都在机01，机02 还没见过这个开头。':
      '另一组已在机01 上处理过。这里是机02 上的头一条。'
    const cross=i===1?null:shared(p,i,i-1)
    const outside=cross&&!seen&&quantize(cross.len)>0
    return `<div class="pc-logline"><b>第 ${serial(i)} 条 · ${item(i)}组</b><span>${time}　键「${key}」 → ${host}</span></div>
      <p>${why}${outside?'即使与上一条从头相同 '+n(cross.len)+' 个，也用不到那一份。':''}</p>
      <p class="pc-receipt">本条命中 <strong>${n(cached)}</strong> ／ ${n(lengthOf(p))} Token。新算 ${n(lengthOf(p)-cached)}。</p>`
  }
  function bars(run,pos){
    return [0,24].map(start=>`<div class="pc-wave"><div class="pc-axis"><b>${start?'14:00':'10:00'} 开场</b><span>第 ${serial(start+1)} 至 ${start+24} 条</span></div>
      <div class="pc-pulses" aria-hidden="true">${run.log.slice(start,start+24).map(r=>`<span class="${r.i===pos?'pc-at':''}">
        <i class="${r.cached?'':'pc-zero'}" style="height:${r.cached/1920*100}%"></i>
        <b>${r.host.slice(1)}</b></span>`).join('')}</div></div>`).join('')
  }
  function totals(run){
    return `<span>命中过 ${run.count} / 48 条</span><span>命中 ${n(run.hits)} / ${n(run.total)} Token</span><b>${usd(run.bill)}</b>`
  }
  function compare(p,held,a,b){
    const diff=Object.keys(labels).filter(k=>held[k]!==p[k])
    const change=a.bill.dollars-b.bill.dollars
    const delta=Math.abs(change)<1e-12?'两份输入费相同。':'本次'+(change>0?'多付 ':'少付 ')+usd({dollars:Math.abs(change)})+'。'
    const miss=a.log.filter(r=>!r.seen).length,short=a.log.filter(r=>r.seen&&!r.cached).length
    const story=!diff.length?'两份条件一样。改一项，看哪一条最先变样。':
      diff.length>1?'一起改了'+diff.map(k=>labels[k]).join('、')+'，不能据此把差额归给其中一项。':
      '只改了'+labels[diff[0]]+'。'+(diff[0]==='rate'?'这里按原记录换报价，命中量不变。':'')
    const changed=a.log.filter((r,i)=>r.cached!==b.log[i].cached)
    const first=changed[0]
    const example=first?'有 '+changed.length+' 条的命中量变了，最早是第 '+serial(first.i)+' 条，'+n(b.log[first.i-1].cached)+' → '+n(first.cached)+'。':
      diff.length?'48 条的命中量都没变。':''
    return `<div class="pc-summary"><div><b>本次</b>${totals(a)}</div><div><b>对照</b>${totals(b)}</div></div>
      <p>本次有 ${miss} 条找不到旧记录，另有 ${short} 条有记录却对不够 1,024 个。按输入量算，命中了 <strong>${pct(a.hits/a.total)}</strong>。</p>
      <p class="pc-small">对照沿用　${branch(held)}。</p>
      <p class="pc-reason">${story}${example} ${delta}</p>`
  }
  function route(){
    return `<section id="pc-rush">
      <h2>第 16 条到了，还能用上刚才的缓存吗？</h2>
      <p>试映和加映各校 24 条字幕，甲乙交替，都是新台词。把刚才两条的排法沿用到全场。这里把每条都跟<strong>同机上还留着的旧输入</strong>比一遍，找出最长的共同开头。第 03 条也许更像 01。</p>
      <div class="pc-work">
        ${out('setup','p','pc-small')}
        <div class="ft-actions">${btn('normalize','统一次序，移出查错时间')}${here('experiment','回去换词表')}</div>
        ${field('key','怎样给 prompt_cache_key 分组',keys)}
        ${field('pace','每场的发送节拍',paces)}
        ${check('keep','加映开始时，保留试映的缓存')}
        ${status('run')}${out('waves')}
        <p class="pc-small">一格一条，柱高为命中量，满格 1,920 Token，短横为零。数字是机器号，框线标出正在读的记录。分流和清空时机均为本例假设。</p>
        <label class="pc-track"><span>查第 <b data-pc-out="which"></b> 条</span><input type="range" data-pc-field="pos" min="1" max="48" step="1" value="16" aria-label="翻查字幕请求，按编号"></label>
        <div class="pc-seek">${btn('prev','上一条')}${btn('next','下一条')}${btn('show2','加映首条','ft-text')}</div>
        <div class="pc-detail">${out('single')}${out('then','p','pc-small')}</div>
        ${status('log')}${out('totals')}
        <div class="ft-actions">${btn('pin','留本次作对照','ft-primary')}${btn('follow','看命中量最早在哪条变化','ft-text')}</div>
        ${history('run')}
      </div>
      <details class="pc-fold"><summary>这 48 条是怎样排到机器上的？</summary>
        <p>这是一份指定落点的模拟日志。每场从整点开始，隔两秒一条。错峰时，后半场第 13 条从下一分钟开始。两场之间隔数小时，可以指定旧记录还在，也可以全部清空。场内假设不驱逐，前一条已经写好，最长匹配并列时举最近一条。</p>
        <p>共用一个键时，本例把一分钟内的前 15 条排给机01，其余给机02。分组时甲乙各占一台。逐条设键时故意选了最分散的一种落法，每条都去一台新机。所有分支都校同一批 48 条字幕。记录尽可能复用，共同开头不够长仍为零。</p>
        <p>真实调度会受负载影响。这里把机器号写出来便于解释，指南的用量回执没有提供这些落点，也没有规定第 16 条必定换机、不同键必定分开。排查线上问题，只能根据确实拿到的字段做对照。</p>
      </details>
      <h3>别急着给每条请求分一把键</h3>
      <p>旧指南说，路由会参考开头<strong>约 256 个 Token</strong> 的哈希和可选的 <code>prompt_cache_key</code>。本例的这 256 个始终相同。它能帮助选择去哪台机器，到了那里还要从头比，达到 1,024 才有机会复用。键不保证同机，也不能用来划分数据权限。</p>
      <p>同一前缀和键每分钟约 15 次，是文中当时的分流经验。一个编码客户加键后命中率从 60% 到 87%，其他流量未必如此。一个仓库的多次对话可试按用户分组，互不相关的并行任务可试按会话分组，请求很少时还可以试着把几位用户分到一组。</p>
      <p>试做一对反例。统一次序并移走查错时间。两组共用整张词表时，先错峰，把全场键留作对照，再改用甲乙两个键。接着让词表开头只相同 63 个 Token，重做这次比较。看一眼两台机器的头两条记录，哪次拆分增加了重算量？哪次只改变了未命中的理由？</p>
      <p class="ft-source">${here('s2-4','原文 §4.4 的分组建议')} · ${here('s3-1','客户例与批任务')} · <a href="#learn/2/2/sec-2-3">工程 §2.3 · 从现象安排对照</a></p>
    </section>`
  }

  const drift=(x,base)=>x===base?'费用持平':(x<base?'少付 ':'多付 ')+pct(Math.abs(x-base)/base)
  function estimate(p,hit){
    const cached=1024*hit,expected=1100*hit
    const base=charge(p,9000,0),actual=charge(p,11000,cached),ideal=charge(p,11000,expected)
    const needed=Math.floor(2000/(1024*(actual.off/100)))+1
    const count=hit<needed?'还要多 '+(needed-hit)+' 条有命中，才比短稿便宜。':'这批多给的词表已经抵回输入费。'
    return `<div class="pc-calc">
        <div><span>原来每条 900</span><strong>9,000</strong><small>${usd(base)} · 同价基准</small></div>
        <div><span>按这批记录</span><strong>${n(actual.full)}</strong><small>${usd(actual)} · ${drift(actual.full,9000)}</small></div>
        <div><span>若按 Token 占比</span>${hit===10?'<strong>不成立</strong><small>每条最多命中 1,024</small>':`<strong>${n(ideal.full)}</strong><small>${usd(ideal)} · ${drift(ideal.full,9000)}</small>`}</div>
      </div>
      <p class="pc-small">大数都折成普通输入 Token。每百万普通输入 ${actual.regular} 美元，缓存输入 ${actual.discounted} 美元。</p>
      <p><b>看这十条。</b> ${hit} 条有命中，合计 ${n(cached)} ／ 11,000 Token，按量占 ${pct(cached/11000)}。11,000 − ${n(cached)} × ${actual.off}% ＝ ${n(actual.full)}。${count}</p>
      <p><b>换一个分母。</b> ${hit===10?'十条都有命中，仍有 760 个输入要按原价算。单条 1,100 最多记 1,024，按量算到不了 100%。':`如果另一个大样本有 ${hit*10}% 的输入 Token 命中，每十条平均可按缓存价读 ${n(expected)} 个。折成普通输入是 ${n(ideal.full)} 个。${hit===0?'两种算法都没抵掉新增的 2,000 个。':'两种账单的差额来自命中请求末尾的 76 个。'}`}</p>`
  }
  function price(){
    return `<section id="pc-price">
      <h2>「一半命中」，到底是哪一半？</h2>
      <p>另一场短片展只有 10 条。每条原本 900 个 Token，校对员想把常用地名表也附上，变为 1,100。先假定质量一样，普通输入的报价不变。十条里五条有命中，能按原文算例少付约三分之一吗？</p>
      <div class="pc-work">
        ${tariff('price')}
        <label class="pc-track"><span>命中过 <b data-pc-out="fraction"></b> 条</span><input type="range" min="0" max="10" step="1" value="5" data-pc-field="count" aria-label="十条请求中有命中的条数"></label>
        <p class="pc-small">开场前可能已有缓存。每条有命中的都复用了 1,024 个，其余为零。旧稿不到门槛。改报价时也用它重算前两节，实际模型的分词和命中量仍需另测。</p>
        ${out('estimate')}${status('price')}${history('price')}
      </div>
      <p>§4.1 写的是命中 50% 省 33%，命中 70% 省 55%，没有写明分母和单价。一种能对上的算法是命中部分降价 90%，输入 Token 里分别有一半和七成命中。这样平均每条折成 605 和 407，相对 900 约省 32.8% 和 54.8%。若只便宜五成，第一笔就变成 825，只省约 8.3%。</p>
      <p>单条 1,100 既不能正好命中 550，也不能命中 770。要核算一段时间的输入费，就把同价的缓存量加起来，再对照总输入量。若附表没有用途，额外占用窗口和注意力的代价仍在。</p>
      <details class="pc-fold"><summary>回到原表，核对各档单价</summary>
        <div class="pc-rates"><div><b>模型</b><b>普通</b><b>缓存</b><b>降幅</b></div>
        ${['gpt-4o','gpt-4.1','gpt-5-nano','gpt-5.2'].map(id=>`<div><span>${id}</span><b>${rates[id][0]}</b><b>${rates[id][1]}</b><b>${rates[id][2]}%</b></div>`).join('')}
        <div><span>gpt-realtime 音频</span><b>32</b><b>0.40</b><b>98.75%</b></div></div>
        <p>原文 §2.2 的历史示例，每百万输入 Token 的美元价。导语概括为输入成本最多降低 90%，表内单列的音频有更高折扣，所以没有用音频价给文字算账。所有试算都排除了输出、工具、重试和人工复核。</p>
      </details>
      <p class="ft-source">${here('s3-1','原表与 900 → 1,100 算例')} · ${here('s6','原文没有说清的假设')} · <a href="#learn/2/2/sec-2-1">工程 §2.1 · 核对累计费用</a></p>
    </section>`
  }
  function study(){
    return `<section id="pc-study">
      <h2>明晚换一种排班，能省 23% 吗？</h2>
      <p>原文拿 10,000 个相同请求做过比较。那次 Flex 的缓存命中率比 Batch 高 8.5%，输入费少 23%。作者没交代前一个数是相对增幅还是百分点。更要紧的是，Flex 组还启用了扩展缓存和路由键。只换调度能省多少，原文没有单独测量。</p>
      <p>按那篇指南，Flex 通过 Responses API 调用，和 Batch 同有五折报价，可调发送速率。文中还提醒，Batch 当时对 GPT-5 之前模型不支持缓存。重测前我会先找两边都支持的同一模型。对单独能动的设置逐一做对照，先在 Flex 固定发送节拍试键，再固定键试保留策略。两边不能同配时，只报两套方案各花多少。</p>
      <p class="ft-source">${here('s2-4','原文 §4.4 与 §4.5')} · ${here('s9-2','复读时要重测的条件')} · <a href="#learn/0/10/sec-10-1">全景 §10.1 · 样本能支持什么</a></p>
      <h3>首字快了，交片能提早多久？</h3>
      <p>作者跑了 2,300 次，按文中说法，1,024 Token 的短输入命中后快 7%，15 万以上的输入首字快 67%。导语另说首字延迟最多改善约 80%。这几句话没有给出整条片子的交付时间。归档没有留下散点图，也没给模型、并发和延迟分位。把上面 24 条拆成两分钟发送，哪怕每条都更快开始输出，最后一条也要晚些才发出。</p>
      <p>§4.5 还转述内部基准，推理模型使用 Responses API 比 Chat Completions 的缓存利用率高 40% 到 80%。前者可用 <code>previous_response_id</code> 或原样回传加密推理项来接续先前的推理状态。原文说非推理模型没有这项增益。若换了推理强度，也要分开看回执。</p>
      <p class="ft-source">${here('s3-2','归档缺失的两幅图')} · ${src('OAI-01/s2-5','Codex 的无状态做法')} · <a href="#learn/1/2/sec-2-1">产品 §2.1 · 从开始等待到拿到成品</a></p>
      <h3>工具越多，越该把它们全留在开头吗？</h3>
      <p>在原文描述的顺序里，工具和输出 Schema 排在开发者指令之前。换字段名、颠倒顺序，甚至在早处多加一个空格，都值得查。小工具集可按 §4.3 固定定义，通过 <code>tool_choice</code> 的 <code>allowed_tools</code> 收窄本轮可选项。只供排障的时间可进 <code>metadata</code>。模型若要按当天日期校稿，仍得在输入里告诉它日期，例如放到当轮末尾。</p>
      <p>Codex 曾因工具枚举顺序不稳而失去复用。配置变化时它尽量追加一条说明。权限一旦撤销，执行端仍得马上拦住。再看另一个选择。Anthropic 在大工具库里按需取定义，减少开场负担。若定义太多，模型已经容易选错，我会记录漏选次数、补查次数和整单费用，再决定留哪些。</p>
      <p>2026 年 12 月的 MiniMax 报告表 14 给出了另一组对照。冻结工具目录后，M4 与 DeepSeek-V4.1-Flash-1017 两列的前缀字节一致比例从 0% 到 100%，未缓存输入都减少 95.9%。这两个数字都不能填进「整单费用降低」一栏。</p>
      <p class="ft-source">${src('OAI-01/s2-5','工具乱序')} · ${src('Anth-06/experiment','按需找工具')} · ${src('MiniMax/s3-1','MiniMax 表 14 的分母')} · <a href="#learn/2/2/sec-2-2">工程 §2.2 · 撤权与说明</a></p>
      <h3>保留 24 小时，和保留七成是一回事吗？</h3>
      <p>前者说计算结果能留多久。原文 §6 说，内存装不下时，扩展缓存可把 KV 转存到 GPU 本地存储。文中把 24 小时列为 gpt-5.5 和 gpt-5.5-pro 的默认策略，并说两者不支持 <code>in_memory</code>。即使这一段还写了后续模型，页首仍把整份指南限定在 GPT-5.6 之前。换代要另核规则。只说明这里转存 KV，推不出整套服务符合零数据留存要求。</p>
      <p>后者说新请求里还带着哪些话。删掉一段会改变后续开头，也可能让下一轮更容易读对。§4.6 的 100,000 是压缩示例的触发值。真要选时间点，旧开头还能用多久、缩短后少读多少、哪些任务因此答错，都要测。下一节换到配音棚，只考察原话会不会丢。</p>
      <p class="ft-source">${here('s2-5','排障、扩展缓存与 Realtime')} · ${src('Anth-03/bake-stamp','保留旧联和查询现状')} · <a href="#learn/0/2/cycle-cost">全景 · 清理时机</a></p>
    </section>`
  }

  // A different window and a different comparison rule. Each numbered take
  // differs at its first token. Only the immediately previous window is warm.
  function soundLog(end,dropped){
    const rows=[]
    let kept=Array.from({length:10},(_,i)=>i+1),cost=0
    for(let t=11;t<=end;t++){
      const removed=kept.length===10?kept.slice(0,dropped):[]
      const match=1024+(removed.length?0:kept.length*512)
      kept=kept.slice(removed.length).concat(t)
      const total=1024+kept.length*512,newly=total-match
      cost+=newly
      rows.push({t,kept,removed,total,match,newly,cost})
    }
    return rows
  }
  const newCut=(goal=12)=>({goal,now:goal-2,plan:'',proof:'',less:'',cue:goal===12?'3':'',locked:false,ok:false})
  function still(s,drop){
    const rows=soundLog(s.now,drop),last=rows.at(-1),head=last?.kept[0]||1
    const now=s.now,old=last?.removed||[],seek=+s.cue
    const proof=seek<head?'已移出':'仍在'
    const cells=Array.from({length:now},(_,j)=>j+1).map(i=>
      `<i class="${i<head?'pc-lost':''}${i===seek?' pc-wanted':''}">${serial(i)}</i>`).join('')
    return `<div class="pc-spool">
      <div class="pc-slate"><b>${drop===1?'逐段移出':'成批移出'}</b><span>原话 ${serial(seek)} ${proof}</span></div>
      <div class="pc-clips" aria-hidden="true">${cells}</div>
      <p>现有 ${serial(head)}–${serial(now)}。${!last?'两份窗口都已装满。':old.length?'刚移出 '+old.map(serial).join('、')+'，前一轮开头只沿用固定说明。':'这次能直接接在上一轮末尾。'}</p>
      ${last?`<div class="pc-metric">本轮 ${n(last.total)} − 复用 ${n(last.match)} ＝ 新算 ${n(last.newly)}。<br>从第 11 段起累计新算 <b>${n(last.cost)}</b>。</div>`:''}
    </div>`
  }
  function logBook(s){
    const single=soundLog(s.now,1),batch=soundLog(s.now,3)
    if(!single.length)return '<p>还没录入新段落。前十段两边都在，不重计先前的费用。</p>'
    return `<div class="pc-book"><div><b>段</b><b>逐段移出</b><b>成批移出</b></div>${single.map((r,i)=>
      `<div><b>${serial(r.t)}</b>${[r,batch[i]].map(row=>`<span>${serial(row.kept[0])}–${serial(row.t)}<br>新算 ${n(row.newly)}</span>`).join('')}</div>`).join('')}</div>`
  }
  function examine(s){
    const a=soundLog(s.now,1).at(-1),b=soundLog(s.now,3).at(-1),want=+s.cue
    const canA=a.kept.includes(want),canB=b.kept.includes(want)
    const best=canB&&b.cost<a.cost?'batch':canA?'single':'neither'
    if(s.goal===12){
      if(s.proof!=='single')return '按第 12 段在场的编号核对。如果 03 已经移出，命中别的录音也找不回它。'
      if(s.less!=='batch')return '两路都要移出开头吗？看第 12 段能否直接追加。请把第 11、12 段各自新算的量加起来。'
      if(s.plan!==best)return s.plan==='batch'?'你选的这路重算少，却已经没有导演指定的那句。原话是交片条件。':'第 03 段落在逐段移出的窗口边缘，边缘那一段仍看得见。'
      return ''
    }
    if(!canA&&!canB)return '两边都已移出 '+serial(want)+'。换一段两边都还留着的原话，再比较谁重算得少。'
    if(!canB)return '逐段移出还能复核 '+serial(want)+'。要改变上次的选择，另一条路也得留着这段。'
    if(s.plan!==best)return '两份都保留了 '+serial(want)+'。只算第 14 段，逐段新算 '+n(a.newly)+'，成批新算 '+n(b.newly)+'。从第 11 段累加，逐段是 '+n(a.cost)+'，成批是 '+n(b.cost)+'。两次比较都指向哪一份？'
    if(want>b.kept[0])return '可以改选这一条，但还有更早的一段也能交。沿录音编号往前找，刚好没被划掉的是哪句？'
    return ''
  }
  function sound(){
    return `<section id="pc-sound">
      <h2>配音棚要补听一句，哪份录音交得了？</h2>
      <p>导演在第 03 段亲口示范过片名「朝阳」的读法。录到第 12 段时，要让模型听着那句原话核音。没有备份，不能补录。若两份都能交，就选从第 11 段起累计<strong>新算输入更少</strong>的那份。</p>
      <p>十段录音刚好装满。新段放不下时，一份只移出最早的一段，另一份一次移出最早三段，保留原十段中的七段再追加。先做选择，再逐段验证。</p>
      <div class="pc-work">
        <p class="pc-small">本站缩小的窗口。开头固定说明 1,024 Token，另放十段各 512 Token 的录音。段与段从首个 Token 起不同。同机，只与紧邻的前一轮比，符合条件就复用。不计前十段和输出。</p>
        ${out('assignment','p','pc-brief')}
        <div data-pc-second hidden>
          <label class="pc-field"><span>改核哪一句原话</span>
            <select data-pc-field="cue"><option value="">先选一句</option>
              ${Array.from({length:10},(_,i)=>`<option value="${i+1}">第 ${serial(i+1)} 段</option>`).join('')}
            </select>
          </label>
        </div>
        ${field('plan','我打算交哪一份',{'':'先选一份',single:'逐段移出',batch:'成批移出',neither:'两份都交不了'})}
        <div data-pc-first>
          ${field('proof','交片时谁还留着第 03 段',{'':'核对原话',both:'两份都有',batch:'只有成批移出',single:'只有逐段移出',neither:'两份都丢了'})}
          ${field('less','从第 11 段起哪份新算得少',{'':'核对累计量',single:'逐段移出',same:'两份一样',batch:'成批移出'})}
        </div>
        <div class="ft-actions">${btn('commit-cut','记下预测，开始回放','ft-primary')}</div>
        ${status('sound')}
        <div data-pc-playback hidden>
          <div class="ft-actions">${btn('record','录入第 11 段','ft-primary')}${btn('rewind','退回一段','ft-text')}</div>
          ${out('spools','div','pc-spools')}
          <p class="pc-small">下划线标记要核的原话，划掉的编号已移出。每次同时推进两份副本。</p>
          <details class="pc-fold"><summary>回查每次留下的录音和新算量</summary>${out('book')}</details>
        </div>
        <div class="ft-actions">${btn('judge','核对交片意见','ft-primary')}${btn('reassign','接下一次委托')}${btn('edit-cut','修改预测','ft-text')}${btn('restart','重做配音题','ft-reset')}</div>
        ${status('judge')}
      </div>
      <h3>原指南能替你选七成吗？</h3>
      <p>它用 <code>truncation: auto</code> 和 <code>retention_ratio: 0.7</code> 说明取舍。前者刚够放下就停，频繁平移会话开头，仍可能保住固定说明。后者一次腾出更多空位，接下来有几轮能沿用较长开头，代价是一些原话更早消失。实务中我会重放不同长度的录音，既看每轮命中量，也验收最难找回的那句话。若两种都丢了必要证据，要另外安排可核验的回查。</p>
      <p>还有一道原件里算不平的减法。§7 把 32k 窗口、4,096 输出和 28,224 可用输入写在一起。若按 32,768 计算，减去 4,096 得 28,672，比原数多 448。原文没解释差额，归档也没留下对照图。上面的录音按自定容量算，不拿这组数字倒推真实窗口。</p>
      <p class="ft-source">${here('s2-5','原文 §7 的两种截断方式')} · ${here('s6','未说明的 448 Token')} · <a href="#learn/0/2/experiment">全景 · 换一个窗口还要带走什么</a></p>
    </section>`
  }

  function mount(host){
    const one=sel=>host.querySelector(sel)
    const attr=(k,id)=>one('[data-pc-'+k+'="'+id+'"]')
    const control=id=>attr('field',id)
    const button=id=>one('[data-pc="'+id+'"]')
    const write=(el,v)=>{if(el.textContent!==v)el.textContent=v}
    const text=(id,v)=>write(attr('out',id),v)
    const html=(id,v)=>{const el=attr('out',id);if(el.innerHTML!==v)el.innerHTML=v}
    const note=(id,v)=>write(attr('note',id),v)
    const block=(id,no)=>button(id).setAttribute('aria-disabled',String(no))
    function reflect(el,value){
      if(el.type==='checkbox')el.checked=Boolean(value)
      else if(el.value!==String(value))el.value=String(value)
    }
    const scoped={pair:['meta','ordered','same','rate-pair'],run:['key','pace','keep'],price:['count','rate-price']}
    const where=id=>Object.keys(scoped).find(area=>scoped[area].includes(id))
    const original=()=>({p:defaults(),held:defaults(),before:null,count:5})
    let session=original(),history=[],pos=16,now,prev,firstChange,s=newCut()
    const noteKeys=['pair','run','price','log']
    function inspect(announce){
      const {p,held}=session
      const row=now.log[pos-1],old=prev.log[pos-1]
      text('which',serial(pos))
      reflect(control('pos'),pos)
      control('pos').setAttribute('aria-valuetext','第 '+pos+' 条，'+item(pos)+'组')
      html('waves',bars(now,pos))
      html('single',traceRow(p,row))
      text('then','对照同一条　'+old.time+' 送到'+old.host+'，命中 '+n(old.cached)+' ／ '+n(lengthOf(held))+'。')
      block('prev',pos===1);block('next',pos===48)
      if(announce)note('log','第 '+serial(pos)+' 条，'+row.host+'，命中 '+n(row.cached)+'。'+
        (row.seen?'可与第 '+serial(row.source)+' 条比较。':'这台机器没有旧记录。'))
    }
    function paint(){
      const {p,held,before,count}=session
      for(const group of Object.values(scoped))for(const id of group){
        const el=control(id)
        reflect(el,id==='count'?count:p[el.dataset.pcGroup||id])
      }
      html('films',frames(p));html('receipt',pairResult(p,before));html('fields',inputRows(p))
      now=traffic(p);prev=traffic(held)
      text('setup','本次　'+snapshot(p)+'。每条 '+n(lengthOf(p))+' Token，按 '+p.rate+' 计。')
      inspect(false)
      html('totals',compare(p,held,now,prev))
      firstChange=now.log.find(r=>r.cached!==prev.log[r.i-1].cached)
      block('follow',!firstChange)
      block('normalize',p.ordered&&p.meta)
      block('pin',Object.keys(labels).every(k=>p[k]===held[k]))
      text('fraction',String(count))
      html('estimate',estimate(p,count))
      for(const id of Object.keys(scoped))block('back-'+id,!history.length)
      for(const k of noteKeys)note(k,'')
    }
    function summary(area,lead=''){
      const {p,count}=session
      if(area==='pair'){
        const a=pair(p)
        note('pair',lead+'第 '+n(a.len+1)+' 个开始不同，复用 '+n(a.hits)+'，本条 '+usd(a.bill)+'。')
      }else if(area==='run'){
        note('run',lead+'本次 '+now.count+' 条有命中，复用 '+n(now.hits)+' 个 Token。'+(firstChange?'最早变化在第 '+serial(firstChange.i)+' 条。':''))
      }else{
        note('price',lead+'这批实际命中 '+n(count*1024)+' 个 Token，'+drift(charge(p,11000,count*1024).full,9000)+'。')
      }
    }
    function commit(next,area,label,message=''){
      history.push({session,label})
      session=next
      paint()
      summary(area,message)
    }
    function changeSetup(patch,area,label){
      const p={...session.p,...patch}
      const changed=Object.keys(patch).filter(k=>p[k]!==session.p[k])
      if(!changed.length)return
      const newPair=changed.some(k=>['ordered','meta','same','rate'].includes(k))
      commit({...session,p,before:newPair?session.p:session.before},area,label)
    }
    function soundPaint(){
      const first=s.goal===12
      for(const id of ['plan','cue','proof','less']){
        reflect(control(id),s[id])
        control(id).disabled=s.locked
      }
      one('[data-pc-first]').hidden=!first
      one('[data-pc-second]').hidden=first
      one('[data-pc-playback]').hidden=!s.locked
      button('commit-cut').hidden=s.locked
      button('edit-cut').hidden=!s.locked
      button('judge').hidden=!s.locked||s.now!==s.goal
      text('assignment',first?'第一次委托　录到 12，核第 03 段。':
        '第二次委托　录到 14。导演同意改核前十段中的另一句。哪一份累计新算更少？请选出这份录音届时还能回听的最早一句。')
      write(button('record'),s.now===s.goal?'已录到第 '+s.goal+' 段':'录入第 '+(s.now+1)+' 段')
      block('record',s.now===s.goal)
      block('rewind',s.now===(first?10:12))
      html('spools',s.locked?still(s,1)+still(s,3):'')
      html('book',s.locked?logBook(s):'')
      button('reassign').hidden=!first||!s.ok
    }
    function predict(){
      const fields=s.goal===12?['plan','proof','less']:['cue','plan']
      const missing=fields.find(id=>!s[id])
      if(missing){
        note('sound','请先补上「'+control(missing).labels[0].querySelector('span').textContent+'」。')
        control(missing).focus()
        return
      }
      s.locked=true
      soundPaint()
      note('sound','预测已记下。先看第 '+s.now+' 段的起点，再逐段录入到第 '+s.goal+' 段。')
      button('record').focus()
    }
    function revise(){
      s.locked=false
      s.ok=false
      s.now=s.goal-2
      one('#pc-sound details').open=false
      note('judge','')
      note('sound','已退回起点。改好预测后，可再对照两条录音。')
      soundPaint()
      control(s.goal===12?'plan':'cue').focus()
    }
    function read(event){
      const el=event.target,id=el.dataset.pcField
      if(!id||el.disabled||el.closest('[hidden]'))return
      const key=el.dataset.pcGroup||id,area=where(id)
      if(el.tagName==='SELECT'&&el.selectedIndex<0){reflect(el,area?session.p[key]:s[id]);return}
      const val=el.type==='checkbox'?el.checked:el.value
      if(id==='pos'){
        if(+val!==pos){pos=+val;inspect(true)}
      }else if(id==='count'){
        if(+val!==session.count)commit({...session,count:+val},area,'短片展命中条数')
      }else if(area)changeSetup({[key]:val},area,labels[key])
      else if(s[id]!==val){s[id]=val;note('sound','')}
    }
    host.addEventListener('input',e=>{if(e.target.type==='range')read(e)})
    host.addEventListener('change',read)
    host.addEventListener('click',event=>{
      const el=event.target.closest('button[data-pc]')
      if(!el||el.closest('[hidden]')||el.getAttribute('aria-disabled')==='true')return
      const id=el.dataset.pc
      if(id.startsWith('back-')){
        if(!history.length)return
        const {session:saved,label}=history.pop()
        session=saved
        paint();summary(id.slice(5),'已撤销「'+label+'」。')
      }else if(id.startsWith('reset-')){
        session=original();history=[];pos=16
        for(const fold of host.querySelectorAll('details'))if(!fold.closest('#pc-sound'))fold.open=false
        paint();summary(id.slice(6),'前三节、对照和撤销记录已重置。')
      }else if(id==='normalize'){
        changeSetup({ordered:true,meta:true},'run','统一工具与时间排法')
      }else if(id==='pin'){
        commit({...session,held:session.p},'run','更换对照','已保留本次的 48 条回执。')
      }else if(['prev','next','follow','show2'].includes(id)){
        pos=id==='prev'?pos-1:id==='next'?pos+1:id==='show2'?25:firstChange.i
        inspect(true)
        if(id==='follow')control('pos').focus()
      }else if(id==='commit-cut'){
        predict()
      }else if(id==='edit-cut'){
        revise()
      }else if(id==='record'||id==='rewind'){
        s.now+=id==='record'?1:-1
        s.ok=false
        note('judge','')
        soundPaint()
        const a=soundLog(s.now,1).at(-1),b=soundLog(s.now,3).at(-1)
        note('sound','第 '+s.now+' 段。'+(a?'逐段移出累计新算 '+n(a.cost)+'，成批移出 '+n(b.cost)+'。':'回到装满十段的起点。'))
      }else if(id==='judge'){
        const error=examine(s)
        s.ok=!error
        soundPaint()
        note('judge',error?error+' 可修改预测再回放。':(s.goal===12?
          '可交逐段移出的那份。两轮新算 10,240，另一份只算 4,608，却在第 11 段就移走了 03。你可以接下一次委托了。':
          '改选成批移出。第 14 段它刚移走 04、05、06，07 还在。两路都留着 07，累计新算是 9,216 对 20,480。若仍要核 03，两路都得另找录音。'))
      }else if(id==='restart'||id==='reassign'){
        s=newCut(id==='restart'?12:14)
        one('#pc-sound details').open=false
        soundPaint();note('judge','')
        note('sound',id==='restart'?'已回到第 10 段，重新接第一份委托。':'沿用前两轮记录，从第 12 段继续。')
        control(id==='restart'?'plan':'cue').focus()
      }
    })
    paint();soundPaint()
  }
  window.studyFeatures['OAI-08']={
    title:'同一页词表，为什么又算了一遍？',menu,
    render(){return opening()+route()+price()+study()+sound()},mount
  }
})()
