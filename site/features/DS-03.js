;(()=>{
  'use strict'
  const menu=[['experiment','给小刊做同款'],['tide-days','校对两张增长图'],['tide-list','重叠的两份名录'],['tide-makers','四位作者留下了什么'],['tide-stage','剧场的交接班']]
  const link=(to,title)=>`<a href="#${to}">${title}</a>`
  const read=(to,title)=>link('source/'+to,title)
  const own=(to,title)=>read('DS-03/'+to,title)
  const sources=(...items)=>`<p class="ft-source">${items.join('　')}</p>`
  const exhibit=(n,title)=>`<button type="button" class="ft-text td-original" data-exhibit="${n-1}" aria-haspopup="dialog">${title} <span aria-hidden="true">↗</span></button>`
  const slot=(name,html='')=>`<div data-tide-out="${name}">${html}</div>`
  const message=name=>`<div role="status" aria-atomic="true" class="td-note" data-tide-out="${name}"></div>`
  const button=(name,label,cls='')=>`<button type="button" data-tide="${name}" class="${cls}">${label}</button>`
  const row=(...items)=>`<div class="ft-actions td-row">${items.join('')}</div>`
  const primary=(name,label)=>button(name,label,'ft-primary')
  const title=(name,label)=>`<strong data-tide-focus="${name}" tabindex="-1">${label}</strong>`
  const fold=(name,label,html)=>`<details data-tide-details="${name}"><summary>${label}</summary>${html}</details>`
  const end=(key,label)=>`<div class="td-end">${button(key+'-undo','退回一步','ft-text')}${button(key+'-reset',label,'ft-reset')}</div>`
  const select=(name,label,opts,value)=>`<label class="td-pick"><span>${label}</span>
    <select name="tide-${name}">${Object.entries(opts).map(([k,t])=>`<option value="${k}"${String(value)===k?' selected':''}>${t}</option>`).join('')}</select></label>`
  const formula=s=>`<div class="td-sum">${s}</div>`
  const last=a=>a[a.length-1]
  const copy=x=>JSON.parse(JSON.stringify(x))
  const number=(x,d=1)=>Number(x.toFixed(d)).toLocaleString('en-US',{maximumFractionDigits:d})

  // A print fixes the byline at that moment. The issue's requirements can change later.
  const stories=[
    {title:'渡口',author:'南星',photo:'江野'},
    {title:'修伞人',author:'林夏',photo:''},
    {title:'潮落以后',author:'叶蓉',photo:'陶原'}
  ]
  const currentPhoto=(s,i)=>i===0&&s.correction?'方明':stories[i].photo
  const byline=(i,photo)=>'文 / '+stories[i].author+(photo?'　图 / '+photo:'')
  const id=i=>'0'+(i+1)
  const article=i=>'《'+stories[i].title+'》'
  const edition=plus=>plus?'乙样':'甲样'
  const pressStart=()=>({plus:false,correction:false,prints:[],events:[],note:'',bill:null,prior:null})
  const latestPrint=(s,i)=>s.prints.findLast(p=>p.i===i)
  const accepted=(s,i)=>{
    const p=latestPrint(s,i)
    return !!p&&p.photo===currentPhoto(s,i)
  }
  function tally(s){
    const jobs=stories.map((_,i)=>({i,p:latestPrint(s,i),ok:accepted(s,i)}))
    const makeup=jobs.filter(x=>!x.ok).map(x=>x.i)
    const n=s.prints.length
    const costs=[n||s.plus?10:0,s.plus?4:0,n*4,makeup.length*10]
    const minutes=costs.reduce((a,b)=>a+b,0)
    return {n,costs,minutes,adopted:jobs.length-makeup.length,makeup,
      stage:s.events.length,plus:s.plus,correction:s.correction,
      used:jobs.map(j=>id(j.i)+' '+(j.ok?'第 '+j.p.n+' 张':'原流程')).join('，')}
  }
  const signs={less:'更少',same:'一样',more:'更多'}
  const verdict=n=>n===30?'same':n<30?'less':'more'
  const markBill=b=>`第 ${b.stage} 步 · ${edition(b.plus)} · 《渡口》图源应为${b.correction?'方明':'江野'}`
  function workStrip(label,amounts,max){
    return `<div class="td-duration"><b>${label}　${amounts.reduce((a,b)=>a+b,0)} 分钟</b>
      <div class="td-time" aria-hidden="true">${amounts.map((v,i)=>v?`<i data-td-cost="${amounts.length===1?4:i}" style="width:${100*v/max}%"></i>`:'').join('')}</div></div>`
  }
  function billView(b){
    if(!b)return ''
    const diff=b.minutes-30
    const amount=diff?(diff>0?'多用':'少用')+' '+Math.abs(diff)+' 分钟':'用时相同'
    const keys=['本期启用','改样','全部出样','原流程补齐']
    const max=Math.max(30,b.minutes)
    const right=b.guess===verdict(b.minutes)
    return `<div class="td-result">
      ${title('press-result',(right?'估对了。':'你估的是“'+signs[b.guess]+'”。')+'三稿交齐，'+amount+'。')}
      <small>${markBill(b)}。这是试算，补齐动作没有写进工作记录。</small>
      <figure class="td-account">
        ${workStrip('全用原流程',[30],max)}${workStrip('此刻交接',b.costs,max)}
        <div class="td-breakdown">${keys.map((key,i)=>`<span><i data-td-cost="${i}" aria-hidden="true"></i>${key} ${b.costs[i]}</span>`).join('')}</div>
        <figcaption>两条时间带均从 0 到 ${max} 分钟。同一批 3 稿，原流程 3 × 10 分钟。</figcaption>
      </figure>
      ${formula(`${b.costs[0]} ＋ ${b.costs[1]} ＋ ${b.n} × 4 ＋ ${b.makeup.length} × 10 ＝ ${b.minutes} 分钟`)}
      <p>出了 ${b.n} 张，插件交成 ${b.adopted} 稿。${b.makeup.length?'剩下的'+b.makeup.map(article).join('、')+'由原流程补齐。':'三个稿号都有合格卡片，不用补排。'}${b.n>b.adopted?'同稿重做、缺项或过期的样张照计工时。':''}</p>
      <small>按稿号核对　${b.used}。每份最终采用的稿平均用 ${number(b.minutes/3,2)} 分钟，显示到小数点后两位以内。</small>
      ${row(button('press-back','回到样张','ft-text'))}
    </div>`
  }
  function pastBill(s){
    const p=s.prior
    if(!p)return ''
    return `<div class="td-archive"><b>上次试算</b>　${markBill(p)}<br>出了 ${p.n} 张，插件交成 ${p.adopted} 稿。合计 ${p.minutes} 分钟。<br>${p.used}。${s.bill?'本次比上次'+(s.bill.minutes===p.minutes?'用时相同。':(s.bill.minutes>p.minutes?'多':'少')+'用 '+Math.abs(s.bill.minutes-p.minutes)+' 分钟。'):'材料已变，请按现在的稿件重新估。'}</div>`
  }
  function poster(){
    return `<div class="td-imprint">
      <small>深 潮　·　上期作品</small>
      <b>夜航</b>
      <svg viewBox="0 0 232 72" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round">
        <circle cx="173" cy="18" r="13"/>
        <path d="M1 38q19 -16 38 -7t36 -4q22 -18 44 3t52 4q21 -12 60 0M0 42h53m68 1h111M54 42l7 7h35l9 -7zM77 41V3l-18 34h18m4 -24 16 24H81Z"/>
        <path d="M0 51h59m40 -1h91m8 0h34M36 56h77m44 -1h26M8 61h47m9 0h32m51 0h43m16 0h21M58 66h40m59 0h22M74 70h17" stroke-width="1"/>
      </svg>
      <div>文 / 岑星　图 / 海岬</div>
    </div><figcaption>上期成品的图源是编辑手填的。点“做同款”时，插件只照本期样张的规则排。</figcaption>`
  }
  function plate(s){
    return `<b>本期用${edition(s.plus)}</b><div class="td-line">标题</div><div class="td-line">署名</div>
      <div class="td-line td-photo">${s.plus?'有图时加图源':'没有图源栏'}</div>`
  }
  function storyView(s,i){
    const p=latestPrint(s,i)
    return `<div class="td-target">${id(i)}　<b>${article(i)}</b> · ${stories[i].photo?'摄影稿':'随笔'}</div>
      <small>要求　${byline(i,currentPhoto(s,i))}</small>
      ${p?`<div class="td-proof">${edition(p.plus)}　${byline(i,p.photo)}<br><strong>第 ${p.n} 张 · ${accepted(s,i)?'采用':p.photo?'图源待改':'还缺图源'}</strong></div>`:'<div class="td-empty">等出样</div>'}`
  }
  function workLog(s){
    return s.events.length?`<ol>${s.events.map(e=>`<li>${e}</li>`).join('')}</ol>`:'<p>还没有出样，也没有改样。上期花费不计入本期。</p>'
  }
  function pressAction(s,k){
    if(k.startsWith('estimate-')){
      const guess=k.slice(9)
      s.bill={...tally(s),guess}
      return
    }
    const activation=!s.plus&&!s.prints.length
    let note='',prefix=''
    if(k==='plus'){
      if(s.plus)return
      s.plus=true
      note='改为乙样，花 4 分钟。此后套摄影稿时会带上图源。'+(s.prints.length?'已经出的卡片没变。':'还没有出过卡片。')
    }else if(k==='correction'){
      if(s.correction)return
      const was=accepted(s,0),p=latestPrint(s,0)
      s.correction=true
      note='校对员更正了《渡口》的图源，江野改为方明。'+(was?'第 '+p.n+' 张仍写江野，已撤下。':p?'第 '+p.n+' 张原来就缺图源，仍不能采用。':'《渡口》还没出样。')+'另外两稿不变。'
    }else if(k.startsWith('print-')){
      const i=Number(k.slice(6)),prior=latestPrint(s,i)
      const p={i,n:s.prints.length+1,photo:s.plus?currentPhoto(s,i):'',plus:s.plus}
      s.prints.push(p)
      note='第 '+p.n+' 张 · '+article(i)+'，'+edition(p.plus)+'，'+byline(i,p.photo)+'。出样 4 分钟。'+
        (accepted(s,i)?'这张可用。':'图源没有排进去。')+
        (prior?'它替下了同稿第 '+prior.n+' 张，稿号仍是 '+id(i)+'。':'')
    }else return
    if(activation&&k!=='correction')prefix='本期首次启用，花 10 分钟。'
    if(s.bill)s.prior=s.bill
    s.bill=null
    s.note=prefix+note
    s.events.push(s.note)
  }
  function press(){
    const s=pressStart()
    return `<section id="experiment">
      <h2>做了三次同款，省了三份排版吗？</h2>
      <p class="ft-intro">小刊《深潮》要交三张题图卡。编辑从上期作品里挑了《夜航》，想用插件的“做同款”赶完这一期。先试出一张，看卡片底下印了谁的名字。</p>
      <div class="td-lab" data-tide-panel="press">
        <div class="td-block">
          <figure>${poster()}</figure>
          <div class="td-template">
            ${slot('plate',plate(s))}
            ${button('plus','给样张加图源栏 · 4 分钟')}
          </div>
        </div>
        <p class="td-fine">本期第一次改样或出样，启用插件另花 10 分钟，只算一次。每出一张花 4 分钟。同一稿号只看最后一张，署名与图源都合要求才采用。</p>
        <div class="td-proofs">${stories.map((_,i)=>`<div class="td-story">
          ${slot('story-'+i,storyView(s,i))}${button('print-'+i,'给 '+id(i)+' 做同款')}
        </div>`).join('')}</div>
        ${slot('summary','<b>0 张出样 · 0 稿采用</b>')}
        ${row(button('correction','接一条《渡口》图源勘误','ft-text'))}
        ${message('press-note')}
        ${fold('log','逐次查版次与工时',slot('log',workLog(s)))}
        <h3>如果现在交班</h3>
        <p>原流程用现成的排版 Skill，每稿 10 分钟。凡插件没交好的稿，都由原流程补齐。已经投入的工时照算。交齐同样三稿，比从头全走原流程，用的人手会怎样？</p>
        ${row(...Object.entries(signs).map(([key,text])=>button('estimate-'+key,text)))}
        ${slot('bill')}${slot('prior')}
        ${end('press','重排这一期')}
      </div>
      <p class="ft-note">本站虚构小刊，借用原文第 43–47 行的“我的作品”和“做同款”。样张规则、图源勘误和时间是练习设定。只算编辑动手与核对的分钟数，机器等待和 Token 另记。补齐只作试算，退回一步只改本页的演练记录。</p>
      <p>2026 年 11 月 5 日，DeepSeek 产品部介绍了四个社区插件。歸藏把常用的设计和润色 Skill 放在一起，让旧作品、专栏和语气都能留下来。编辑换一篇稿还能找到那张样式。这也带来一个问题，改过一次的东西，哪些作品会跟着变？</p>
      <p>我会请编辑挑出一份真正采用的作品，沿着稿号往回查。查出稿时沿用的模板、谁补了哪一栏，也查那些做过却没采用的卡片。若只是每次对一下署名，一页说明就可能够用。要跨期找回作品、并排改样，才有理由试这样的工作台。</p>
      ${sources(exhibit(5,'看歸藏的做同款'),own('s2-2','四款插件的记录'),link('learn/1/10/sec-10-4','产品 §10.4 · 试点'))}
    </section>`
  }
  function drawPress(s,u){
    u.put('plate',plate(s))
    stories.forEach((_,i)=>u.put('story-'+i,storyView(s,i)))
    u.put('summary',`<b>${s.prints.length} 张出样 · ${tally(s).adopted} 稿采用</b>`)
    u.lock('plus',s.plus)
    u.lock('correction',s.correction)
    u.text('plus',s.plus?'样张已有图源栏':'给样张加图源栏 · 4 分钟')
    u.text('correction',s.correction?'已接勘误 · 《渡口》图源方明':'接一条《渡口》图源勘误')
    u.put('press-note',s.note)
    u.put('log',workLog(s))
    u.put('bill',billView(s.bill))
    u.put('prior',pastBill(s))
    Object.keys(signs).forEach(key=>u.mark('estimate-'+key,s.bill?.guess===key))
  }

  // Published chart values kept in tenths (万 people, T Token). Use exact integer
  // cross-products for comparisons, not the rounded figures shown on the axes.
  const windows=[
    ['9/30','10/6',271,242],['10/7','10/13',429,337],['10/14','10/20',665,512],
    ['10/21','10/27',1130,774],['10/28','11/3',1400,871],['11/4','11/4',1540,921]
  ].map(([start,stop,users,tokens],i)=>({
    label:i===5?'11/4 单日':start+'–'+stop,start,users,tokens,days:i===5?1:7
  }))
  const dateChoices=Object.fromEntries(windows.map((w,i)=>[i,w.label]))
  const metrics={day:'平均每天的 Token',span:'整段的 Token 总数',person:'每个活跃人日的 Token',repeat:'同一批人每天平均的 Token'}
  const predictions={more:'更多',less:'更少',same:'持平',open:'图上看不出'}
  const periodStart=()=>({base:'4',next:'5',measure:'day',view:null,earlier:null,mix:null,before:null})
  function ruler(key,cap){
    return `<div class="td-ruler td-${key}" aria-hidden="true">
      ${windows.map(w=>`<div><div style="height:${100*w[key]/cap}%"></div></div>`).join('')}
    </div>`
  }
  function scaleNumbers(key){
    return `<div class="td-ticks">${windows.map(w=>`<span>${w[key]/10}</span>`).join('')}</div>`
  }
  function timeline(){
    return `<figure class="td-timeline">
      <div class="td-axis"><b>日均活跃用户数</b><span>0–160 万</span></div>
      ${scaleNumbers('users')}${ruler('users',1600)}
      <div class="td-dates">${windows.map((w,i)=>`<b data-td-period="${i}">${w.start} <small>${i===5?'单日':'起 7 天'}</small></b>`).join('')}</div>
      <div class="td-axis"><b>日均 Token 用量</b><span>0–100 万亿</span></div>
      ${scaleNumbers('tokens')}${ruler('tokens',1000)}
      <figcaption>按图 1、图 2 的标数重画，上排单位为万人，下排为万亿 Token（T）。前五列各从所列日期算起，连续七天取日均。末列两根虚线柱只算 11 月 4 日。日期下方实线标基准段，虚线标对比段，重合时标双线。</figcaption>
      ${fold('data','逐行核对日期与数值',`<ol>${windows.map(w=>`<li>${w.label}　日均 ${w.users/10} 万人，${w.tokens/10} T。</li>`).join('')}</ol>`)}
    </figure>`
  }
  function amount(w,k){
    if(k==='person')return [100*w.tokens,w.users]
    return [w.tokens*(k==='span'?w.days:1),10]
  }
  function mathLine(w,k){
    const num=w.tokens/10
    const formatted=k==='person'?
      num+' T ÷ '+w.users/10+' 万人 ≈ '+number(num*1000/w.users,2)+' M / 人日':
      k==='span'?num+' T × '+w.days+' 天 ＝ '+number(num*w.days)+' T':
        num+' T / 天'
    return `<div><b>${w.label}</b>　${formatted}</div>`
  }
  const summaryLine=v=>windows[v.next].label+' 对 '+windows[v.base].label+'，'+metrics[v.measure]
  function compare(v){
    const a=windows[v.base],b=windows[v.next],k=v.measure
    if(k==='repeat')return {dir:'open',value:'不能认定同一批人的变化'}
    const [x,p]=amount(a,k),[y,q]=amount(b,k)
    const change=y*p-x*q
    const rate=100*change/(x*q)
    return {dir:change>0?'more':change<0?'less':'same',
      value:change?(change>0?'多':'少')+'约 '+number(Math.abs(rate),2)+'%':'持平'}
  }
  function showPeriod(v){
    if(!v)return ''
    const a=windows[v.base],b=windows[v.next],k=v.measure,c=compare(v)
    const match=v.pick===c.dir
    const mixed=a.days!==b.days
    const explain={
      day:'图里已经除过天数。此时比较各段平均一天的用量。',
      span:'把各自的日均乘回天数。用的是图上标数，合计是估算。'+(mixed?'两段天数不一样，别把这一下的增减写成每天都如此。':''),
      person:'总量除以活跃人日。每段分别计算，日均用量和日均活跃人数都乘回该段的天数，比值不变。M 代表百万 Token。每天来的人数可能不同，不能一概把每天的人均值等权平均。',
      repeat:'数得出有多少人次，认不出哪位连续来了两期。你可以在下面把同样的总量分给两群人，看看还能拟出几种标题。'
    }[k]
    return `<div class="td-result">
      ${title('period-result',match?(c.dir==='open'?'判断对了。单看这两张图，还看不出。':'这个标题有依据。'):'你选了“'+predictions[v.pick]+'”。再对一下。')}
      <p><b>${summaryLine(v)}，${c.value}。</b></p>
      ${k==='repeat'?'':formula(mathLine(a,k)+mathLine(b,k))}
      <p>${explain}</p>
      ${mixed&&k!=='span'?'<small>其中一段只有一天。这次对比不能代表完整两周的变化。</small>':''}
      ${k==='repeat'?'':row(button('period-back','换一句标题','ft-text'))}
    </div>`
  }
  function splitGroup(w,per){
    // 10 万人 × per 百万 Token/人日 = per / 10 T per day.
    const remain=w.tokens-per
    const days=w.days
    return `<div class="td-mixline">
      <b>${w.label} · 日均 ${w.tokens/10} T</b>
      <div class="td-split" aria-hidden="true"><i style="width:${per*100/w.tokens}%"></i><i style="width:${remain*100/w.tokens}%"></i></div>
      <div>熟客 10 万人 × ${per} M ＝ ${per/10} T</div>
      <div>其他人日均 ${number((w.users-100)/10)} 万人，共 ${number(remain/10)} T</div>
      <small>核账　(${per/10} ＋ ${number(remain/10)}) × ${days} 天 ＝ ${number(w.tokens*days/10)} T</small>
    </div>`
  }
  function mixes(s){
    if(!s.view||s.view.measure!=='repeat'||!s.mix)return ''
    const v=s.view,a=windows[v.base],b=windows[v.next]
    return `<figure class="td-mixes">
      <div role="status" aria-atomic="true"><p><strong>同一批熟客每天平均${s.mix===60?'没变':s.mix===40?'少用 20 M':'多用 20 M'}。</strong>两张图上的读数一个也不用改。</p></div>
      ${splitGroup(a,60)}${splitGroup(b,s.mix)}
      <figcaption>实线框是熟客，虚线框是其余人。每条带各表示本段日均总量的 100%，带长只用来看组成。</figcaption>
      ${s.before?`<small>上次分配　${b.label} 熟客每人每天 ${s.before} M，其他人合计 ${number((b.tokens-s.before)/10)} T / 天。全体仍是 ${b.tokens/10} T / 天。</small>`:''}
    </figure>`
  }
  function periodAction(s,k,v){
    if(['base','next','measure'].includes(k)){
      if(s.view)s.earlier=s.view
      s[k]=v
      s.view=s.mix=s.before=null
    }else if(k.startsWith('guess-')){
      if(s.base===s.next)return
      s.view={base:s.base,next:s.next,measure:s.measure,pick:k.slice(6)}
    }else if(k.startsWith('split-')&&s.view?.measure==='repeat'){
      const n=Number(k.slice(6))
      if(n!==s.mix){s.before=s.mix;s.mix=n}
    }
  }
  function periods(){
    return `<section id="tide-days">
      <h2>“大家每天用得更多了”，这句能印吗？</h2>
      <p class="ft-intro">小刊要报道 DeepSeek Harness 的增长。原文第 17 行将使用官方 API 的用户列入统计。下面是截至 2026 年 11 月 4 日的两张图。先选一句标题，再挪动日期，或只换掉主语。</p>
      <div class="td-lab" data-tide-panel="period">
        ${timeline()}
        <div class="td-pair">
          ${select('base','拿哪段作基准',dateChoices,'4')}
          ${select('next','拿哪段来比',dateChoices,'5')}
        </div>
        ${select('measure','小标题里说的是',metrics,'day')}
        ${slot('lead',summaryLine(periodStart())+'……')}
        ${row(...Object.entries(predictions).map(([k,t])=>button('guess-'+k,t)))}
        ${message('duplicate')}
        ${slot('result')}
        <div data-td-make hidden>
          <h3>能给相同的图编出相反的故事吗？</h3>
          <p>只作假设。两段里每天都有同样的 10 万位熟客，其余人另算。基准段每位熟客每天用 60 M（百万）Token。让他们在对比段每天用多少？剩下的量全分给其他人。</p>
          ${row(...[40,60,80].map(n=>button('split-'+n,n+' M')))}
          ${slot('mix')}
          ${button('mix-return','换一句标题','ft-text')}
        </div>
        ${slot('previous')}
        ${end('period','重拟图题')}
        <p class="td-fine">一人活跃一天算一个活跃人日。同一人来了七天，就记七个人日。百分比用原图标数计算，以基准段作分母，最多显示两位小数。</p>
      </div>
      <h3>标题里有一天，曲线上却找不到</h3>
      <p>图 1 顶部写日均活跃用户数增长 545%，图 2 写日均 Token 用量增长 306%。两张图都拿 <strong>9 月 29 日</strong>桌面端发布时作比较。最左边的点从第二天才开始算。10 月 17 日发布 V4.1-Flash-1017，正落在 10 月 14 日起的那一周里。这组图没法把那周拆成升级前后两段。</p>
      ${fold('launch','试着从标题反推发布时的量级','<p>若两处都以 11 月 4 日作终点，增长 545% 意味着终点约为基准的 6.45 倍。154 万 ÷ 6.45 ≈ 23.9 万，92.1 T ÷ 4.06 ≈ 22.7 T。它们是按图中舍入值倒推的量级。首点的 27.1 万和 24.2 T 则是另一段时间的日均。</p>')}
      <p>图脚还给了月活 548 万、人均每日请求 261 次。前一项没指出哪些人从上月留到本月，后一项没标一件工作发几次请求。11 月 4 日那 92.1 万亿 Token 里，哪些是重复读入的材料、哪些是新写出的内容，原文也没有拆。</p>
      ${sources(exhibit(1,'图 1 · 用户增长'),exhibit(2,'图 2 · Token 用量'),own('s3-1','逐项看统计口径'))}
    </section>`
  }
  function drawPeriod(s,u){
    const twin=s.base===s.next
    u.put('lead','<b>'+summaryLine(s)+'……</b>')
    u.put('duplicate',twin?'两边是同一段。请换一个日期再拟标题。':'')
    for(const k of Object.keys(predictions)){
      u.lock('guess-'+k,twin)
      u.mark('guess-'+k,s.view?.pick===k)
    }
    u.findAll('[data-td-period]').forEach((el,i)=>{
      const a=i===Number(s.base),b=i===Number(s.next)
      el.dataset.tdKind=a&&b?'both':a?'a':b?'b':''
    })
    u.put('result',showPeriod(s.view))
    u.find('[data-td-make]').hidden=s.view?.measure!=='repeat'
    for(const n of [40,60,80])u.mark('split-'+n,n===s.mix)
    u.put('mix',mixes(s))
    const p=s.earlier
    u.put('previous',p?`<div class="td-archive">上一次核对　${summaryLine(p)}，${compare(p).value}。${p.measure==='repeat'?'':'当时估计“'+predictions[p.pick]+'”。'}</div>`:'')
  }

  // All counts in this reconstruction are in hundreds. No assumption that the
  // two named sources exhaust the published estimate unless their union fits.
  const listStart=()=>({common:'0',run:null,previous:null,warning:''})
  const wan=n=>(n/100).toFixed(2)+' 万'
  function readCount(v){
    const value=v.trim()
    if(!/^(?:\d{1,2}(?:\.\d{0,2})?|\.\d{1,2})$/.test(value))return null
    const [whole,fraction='']=value.split('.')
    const count=Number(whole)*100+Number(fraction.padEnd(2,'0'))
    return count>185?null:count
  }
  function overlapAction(s,k,v){
    if(k==='common'){
      if(s.run)s.previous=s.run
      s.run=null
      s.common=v
      s.warning=''
    }else if(k==='overlap'){
      const both=readCount(s.common)
      if(both===null){
        s.warning='重合数请填 0 到 1.85 之间的数，最多两位小数，单位是万。它不能超过较小的 npm 一栏。'
        return
      }
      s.warning=''
      s.run={both,unique:479-both,gap:both-130}
    }
  }
  const pct=n=>(n*100/479).toFixed(5)+'%'
  function directoryArt(r){
    const n=r?.both||0,offset=r?294-n:0
    const strip=(label,key,start,length)=>`<div class="td-band">
        <b>${label}　${wan(length)}</b>
        <div aria-hidden="true"><i class="td-${key}" style="margin-left:${pct(start)};width:${pct(length)}"></i>
        ${n&&key!=='capacity'?`<i class="td-shared" style="left:${pct(294-n)};width:${pct(n)}"></i>`:''}
        ${r?`<i class="td-limit" style="left:${pct(349)}"></i>`:''}</div>
      </div>`
    return `<figure class="td-register">
      <div class="td-spans">
        ${strip('图上去重总数','capacity',0,349)}
        ${strip('GitHub','git',0,294)}
        ${strip('npm','npm',offset,185)}
      </div>
      <figcaption>各条同尺，满长 4.79 万。按图 3 三条线的终点数量重画。 ${r?'竖虚线标出总数边界。'+(n?'npm 与 GitHub 重叠的部分有双线。':'两边首尾相接，没有重叠。'):'还没拼接，三条各自从零起算。'}</figcaption>
    </figure>`
  }
  function listResult(r){
    if(!r)return ''
    const status=r.gap<0?'这两份合起来，已经超出总数。':r.gap===0?'两份恰好排满总数。':'两份合起来，仍有一截空位。'
    const reason=r.gap<0?'多出 '+wan(-r.gap)+'。把两边都当成去重总数的一部分，这种重数解释不通。':
      r.gap===0?'如果只有这两个来源，按这组三个标数就能合上。这还不能证明原作者只查了这两处。':
      '还差 '+wan(r.gap)+'。若有这么多条在两边都没出现，也能得到图上的总数。是否另有来源，须看原始名录。'
    return `<div class="td-result">
      ${title('list-result',status)}
      ${formula('2.94 ＋ 1.85 − '+(r.both/100).toFixed(2)+' ＝ '+wan(r.unique))}
      <p>仅 GitHub ${wan(294-r.both)}，两边都有 ${wan(r.both)}，仅 npm ${wan(185-r.both)}。${reason}</p>
      ${button('list-back','再拼一次','ft-text')}
    </div>`
  }
  function directory(){
    return `<section id="tide-list">
      <h2>两份名录，拼得出图上的总数吗？</h2>
      <p>社区图说，截至 11 月 4 日，公开的第三方插件已有约 3.49 万个。这是团队根据公开资料估算、去重的结果。图里还标出 GitHub 和 npm 各有多少。同一个插件，两边都可能记下。</p>
      <div class="td-lab" data-tide-panel="list">
        ${slot('directory',directoryArt(null))}
        <div class="td-match">
          <label class="td-pick"><span>假定两边都收了多少万个？</span>
            <input type="text" name="tide-common" inputmode="decimal" maxlength="8" autocomplete="off" value="0" aria-describedby="tide-unit"></label>
          ${primary('overlap','按这个重数拼接')}
        </div>
        <small id="tide-unit">0 到 1.85 万，最小一格 0.01 万（100 个）。暂按图上写出的精度算，假定两栏各自去重，都算入总数。</small>
        ${message('warning')}${slot('list-result')}${slot('list-last')}
        ${end('list','拆开名录')}
      </div>
      <h3>再校一次图脚</h3>
      <dl class="td-clips">
        <div><dt>图 3 · 58.94%</dt><dd><b>用户</b>创建或使用<b>自定义插件</b>。</dd></div>
        <div><dt>正文第 23 行 · 约 60%</dt><dd><b>活跃用户</b>制作或安装至少一款<b>第三方插件</b>。</dd></div>
      </dl>
      <p>有人给自己做了私用插件，可能符合上句。有位新用户安装了别人写的插件，一次也没开过，若属于活跃用户，也可能符合下句。原文没有给两组人的对应表，也没说这里的分母是日活还是月活。</p>
      <p>所以我会保留各自的原话。要问“多少人下周还会用这一个插件”，得记下这一周谁用它完成了哪件事，等下一周再查同一组人。图中的两个百分数都没有这层记录。</p>
      ${sources(exhibit(3,'图 3 · 公开插件与用户'),own('s6','哪些问题还没回答'),own('s8-2','再核一则原文判断'))}
    </section>`
  }
  function drawList(s,u){
    u.put('directory',directoryArt(s.run))
    u.put('warning',s.warning)
    u.find('[name=tide-common]').setAttribute('aria-invalid',String(!!s.warning))
    u.put('list-result',listResult(s.run))
    const old=s.previous
    u.put('list-last',old?`<div class="td-archive">上次假设重合 ${wan(old.both)}，两边合计 ${wan(old.unique)}。${old.gap===0?'恰合图上总数。':(old.gap>0?'还差 ':'超过 ')+wan(Math.abs(old.gap))+'。'}</div>`:'')
  }
  function makers(){
    return `<section id="tide-makers">
      <h2>关掉对话，明天还能接着做什么？</h2>
      <p>DeepSeek 从社区挑了四个例子。它们让人看清专业工作怎样进入一个通用产品。把每段演示再多想一天，就能替试用列出四个具体问题。</p>
      <dl class="td-makers">
        <div><dt>蜗牛的创作台　<span>dsh-media-desk</span></dt>
          <dd>灵感、封面、脚本和分镜在一个工作台上。换掉第三个镜头，再看其余五格与原脚本还能否对上。 ${exhibit(4,'图 4 · 分镜')}</dd></div>
        <div><dt>歸藏的设计间　<span>dsh-guizang-design</span></dt>
          <dd>在侧栏找“我的作品”“语气档案”和“做同款”。作者说积累这些东西能让质量更稳定。我会让另一位编辑接手旧作，查他还要手补几处。 ${exhibit(5,'图 5 · 做同款')}</dd></div>
        <div><dt>博文的上下文洞察　<span>dsh-context</span></dt>
          <dd>同一会话能看上下文怎样变，也能看几个 Agent 怎样分工。换班后，能否找到某段内容在哪一步进了窗口？ ${exhibit(6,'图 6 · 上下文与编队')}</dd></div>
        <div><dt>Phil Fan 的论文书桌　<span>agentero-dsh</span></dt>
          <dd>一边是对话，另一边打开论文和笔记。试着从改过的笔记找回当初选中的段落，看看引文和自己的判断还能否分清。 ${exhibit(7,'图 7 · 论文与笔记')}</dd></div>
      </dl>
      <p class="ft-note">图 4–7 分别在原文第 37、47、57、67 行。上面的追问是本站拟的试用办法。四个例子没有给全社区做随机抽样。</p>
      <h3>把一帧停在 256.9k</h3>
      <p>图 6 的上下文浏览器有一帧写着“估算合计 ≈ 219.7k”和“实际 256.9k”。相差约 37.2k。拿估算作分母，实际高约 16.9%。拿实际作分母，估算低约 14.5%。这里只能对照界面上的两行数。没有账单能说明差额怎么收费，也不能把一次会话的缓存读数推到全体用户。</p>
      <h3>谁负责让旧作品明天还能用？</h3>
      <p>8 月 13 日的开发者预览把模型、工具、会话乃至循环都列入可组合的插件。11 月这篇回顾更关心分工。团队希望 Harness 像操作系统那样提供基础能力和通用功能，专业作者可以接手特定工作，也可以替换内置功能。两篇合起来才看得出它想把哪些事交给谁。</p>
      <p>文章当时说可以在安装页输入包名。提升 API 稳定性和兼容性、完善安全机制、建设官方市场，都写在下一步。Token 激励、技术交流和作品推荐还在筹备，报名先收意向。文末列出招聘岗位，也看不出哪个版本已经通过审核。</p>
      ${sources(read('DS-01/s2-1','8 月的插件架构'),own('s2-3','11 月的计划'),exhibit(8,'附件 8 · 招聘海报'),link('learn/0/5/sec-5-5','全景 §5.5 · 替换组件'))}
      <p>到 12 月重读，我会先请维护者和编辑一起试一次升级。只给工作副本所需的权限，保留一份旧作品，换版本后核对能否打开、导出、退回。DeepSeek 后来的手册把沙箱和审批分开说明。不同组件有自己的运行边界，不能从一处设置推出所有插件受到同样限制。</p>
      <p>Anthropic 的 Skill 目录也能装参考资料和脚本。先用现成工具加一页规程试一次，看还缺什么。若每期都要反复找旧作、预览、切换版式，再让工作台和原流程做同一批稿。MiniMax Code 报告第 29–30 页还提醒，插件没被调用时，常驻说明也可能随请求反复进入上下文。要核机器开销，另外记录每次请求、缓存与实际交成的独立任务。报告没有测出某个插件的回本率。</p>
      ${sources(read('Anth-08/s2-2','Skill 能放什么'),read('DS-19/s2-4','手册里的权限分工'),read('MiniMax/s2-5','核对持有成本'),link('learn/0/4/sec-4-3','全景 §4.3'),link('learn/2/3/sec-3-3','工程 §3.3'))}
    </section>`
  }

  // Independent handoff. An excerpt, a bill and a rehearsal record can share
  // a show title without representing the same kind of evidence.
  const workRows=[
    ['fit','周一','两出共用的装台与适配',8],
    ['full','周二','《长明》两幕排完',7],
    ['log','周二','《长明》日报小计，转抄排幕单',7],
    ['east','周三','《云桥》上半场录入',4],
    ['west','周三','《云桥》下半场录入',5],
    ['fix','周四','《长明》两幕改时码，复核通过',6],
    ['void','周五','预留的加演字幕，开工前取消',4]
  ]
  const newReceipt=['tail','周五','补单 · 《云桥》校尾，已做，未计入录入单',4]
  const stageChoices={old:'下轮仍用原流程',ask:'暂缓，等证据再定',new:'下轮采用新台'}
  const scenes=[
    {stamp:'16:00',what:'交接从这里开始',
      proof:'演出机 1.9 版和排练机 2.0 版都能退回。演出机 2.0 版已约好核验，还没收到结果。',
      change:{more:'再发来一份排练机 2.0 的通过单',yes:'演出机 2.0 回退核验通过',people:'装过插件的人又多了一倍'},
      right:'yes',move:'ask',next:'收取演出机的回单'},
    {stamp:'16:30',what:'第一封回信',
      proof:'演出机 2.0 版刚刚实测，退回旧台后，两出戏仍可打开原来的时间轴。其他记录照旧。',
      change:{rename:'《云桥》换了剧名，剧目号不变',called:'启动次数比预期多一倍，用时照旧',extra:'新台漏记了 4 分钟实际校尾'},
      right:'extra',move:'new',next:'收取补记的工单'},
    {stamp:'16:50',what:'会计补来一张工单',
      proof:'演出机 2.0 版的回退核验仍有效。会计补来《云桥》校尾单，已列在本次记录末尾。',
      change:{base:'旧方法还漏算了 2 分钟校尾',release:'演出机同版再做一次回退，仍通过',cancel:'那场取消的加演改名，仍未开工'},
      right:'base',move:'old'}
  ]
  const stageStart=()=>({round:0,chosen:[],move:'',flip:'',checked:false,archive:[]})
  const records=s=>s.round===2?[...workRows,newReceipt]:workRows
  const billable=k=>k!=='log'&&k!=='void'
  const stageMath=s=>{
    const r=records(s),scenario=scenes[s.round]
    const picked=r.filter(([k])=>s.chosen.includes(k))
    const extra=picked.filter(([k])=>!billable(k))
    const missing=r.filter(([k])=>billable(k)&&!s.chosen.includes(k))
    const sum=rows=>rows.reduce((total,v)=>total+v[3],0)
    const total=sum(picked),actual=sum(r.filter(([k])=>billable(k)))
    const move=s.move===scenario.move,flip=s.flip===scenario.right
    return {total,actual,extra,missing,move,flip,pass:!extra.length&&!missing.length&&move&&flip}
  }
  function stageHead(i){
    const c=scenes[i]
    return `<div class="td-post">
      ${title('stage-top',c.stamp+' · '+c.what)}
      <p>当班使用演出机 2.0 版。两出字幕内容都验收过了。</p>
      <p>${c.proof}</p>
    </div>`
  }
  function tickets(s){
    return records(s).map(([k,day,desc,n])=>`<button type="button" data-tide="charge-${k}" aria-pressed="${s.chosen.includes(k)}">
      <b>${day} </b><span>${desc} </span><i>${n} 分</i><span class="td-ink" aria-hidden="true">${s.chosen.includes(k)?'✓':'＋'}</span>
    </button>`).join('')
  }
  function options(key,label,items){
    return `<fieldset class="td-options"><legend>${label}</legend>
      ${Object.entries(items).map(([k,t])=>`<label><input type="radio" name="tide-${key}" value="${k}"><span>${t}</span></label>`).join('')}
    </fieldset>`
  }
  const stageFlip=i=>options('flip','只改下面一件事，哪件会改变决定？',scenes[i].change)
  function stageFeedback(s){
    if(!s.checked)return ''
    if(!s.chosen.length||!s.move||!s.flip)return title('stage-result','还缺'+[!s.chosen.length?'计时单':'',!s.move?'交接决定':'',!s.flip?'改判条件':''].filter(Boolean).join('、')+'。')
    const f=stageMath(s),v=scenes[s.round]
    const mistake=[]
    if(f.extra.some(x=>x[0]==='log'))mistake.push('日报摘录能证明又做了一遍吗？')
    if(f.extra.some(x=>x[0]==='void'))mistake.push('加演那一行写的是实耗还是预留？')
    if(f.missing.some(x=>x[0]==='fit'))mistake.push('两出共用的准备时间在哪一单？')
    if(f.missing.some(x=>['tail','fix'].includes(x[0])))mistake.push('初版完成后，谁还动手改过？')
    if(f.missing.some(x=>['full','east','west'].includes(x[0])))mistake.push('有一出戏的排幕或录入工单没收齐。')
    const decision=f.move?'交接决定可以保留。':[
      '回退记录的机器和版本要同时相符。等不到回单与已经试过却退不回去，能下同样的结论吗？',
      '这封回信补上了哪台机器的哪一版？对齐本期实耗再看还有没有条件待核。',
      '校尾补单有没有抵消原来的差额？把“严格少于”放回约定。'
    ][s.round]
    const shift=f.flip?'这项变化确实足以改判。':{
      more:'另一台机器上的通过单，能接替演出机的回单吗？',
      people:'新装的这些人接了本次字幕工作吗？',
      rename:'题名变了，是否又多出一份工作？',
      called:'开机次数和本期人工是同一个数吗？',
      release:'同版再确认一次，会改变两边的用时吗？',
      cancel:'取消的加演实际做了几分钟？'
    }[s.flip]
    const endnote=[
      '新台少用 4 分钟，还缺演出机 2.0 的回退结果。排练机和旧版的记录都不能替它作证。',
      '回单对上了，30 分钟低于 34 分钟。再补 4 分钟会抹平这个差额。',
      '34 分钟比 34 分钟，没省人手，按约定用原流程。若旧法另有 2 分钟实耗，旧法便是 36 分钟，同版核验仍有效时判断才翻转。'
    ][s.round]
    const basis=mistake.length?
      '先纠正所选记录。下面只看核过的实耗，不能用上面的勾选合计签字。'+
        (f.move?'按有效工单，交接决定可以保留。':decision)+
        (f.flip?'按同一批有效工单复算，这一变化才足以改判。':shift):decision+shift
    return `<div class="td-result">
      ${title('stage-result',f.pass?'这次可以签下交班意见。':'请再看一次交班单。')}
      <p>按你勾的记录，新台合计 ${f.total} 分钟。${mistake.join('')||'这组明细可以保留。'}</p>
      <p>${basis}</p>
      ${f.pass?`${formula(records(s).filter(([k])=>billable(k)).map(r=>r[3]).join(' ＋ ')+' ＝ '+f.actual+' 分钟')}<p>${endnote}</p>`:''}
      ${f.pass&&v.next?primary('next-scene',v.next):button('stage-back','回看当班记录','ft-text')}
    </div>`
  }
  function stageAction(s,k,v){
    if(k==='check-stage'){s.checked=true;return}
    if(k==='next-scene'){
      if(!s.checked||!stageMath(s).pass||!scenes[s.round].next)return
      const c=scenes[s.round]
      s.archive.push({stamp:c.stamp,proof:c.proof,total:stageMath(s).total,move:stageChoices[s.move],flip:c.change[s.flip]})
      s.round++
      s.move=s.flip=''
    }else if(k.startsWith('charge-')){
      const id=k.slice(7)
      s.chosen=s.chosen.includes(id)?s.chosen.filter(k=>k!==id):[...s.chosen,id]
    }else if(k==='move'||k==='flip')s[k]=v
    s.checked=false
  }
  function drawStage(s,u){
    u.put('stage-head',stageHead(s.round))
    u.put('charges',tickets({...s,chosen:[]}))
    for(const [k] of records(s)){
      const pin=u.mark('charge-'+k,s.chosen.includes(k))
      pin.querySelector('.td-ink').textContent=s.chosen.includes(k)?'✓':'＋'
    }
    u.put('flips',stageFlip(s.round))
    u.put('stage-result',stageFeedback(s))
    u.put('archive',s.archive.length?
      s.archive.map(a=>`<div class="td-archive"><b>${a.stamp} · ${a.move}</b><br>${a.proof}<br>新台 ${a.total} 分钟。会改判的条件是“${a.flip}”。</div>`).join(''):
      '签完再收新消息，这里会保留上一班的记录。')
  }
  function stage(){
    return `<section id="tide-stage">
      <h2>今晚，剧团换字幕台吗？</h2>
      <p class="ft-intro">《长明》和《云桥》都要排双语字幕。新插件能保存每出戏的时间轴，换人也能接着改。下轮要做同样的两出，剧团今天就按这次试排决定是否采用。</p>
      <p>约定有两条。两出都交齐后，新台人工必须<strong>严格少于</strong>旧流程的 34 分钟。还要在当班机器、当班版本上验证能退回旧台。已有一条确定不满足就用旧法。尚无确定不合格项，仍缺证据时就暂缓。</p>
      <div class="td-lab" data-tide-panel="stage">
        ${slot('stage-head',stageHead(0))}
        <h3>请圈出应计入新台人工的每一笔</h3>
        <p>用实际工单逐笔相加，每笔只算一次。点一下就圈上，再点撤下。下次来信会保留你已圈的工单。</p>
        <div class="td-tickets">${slot('charges',tickets(stageStart()))}</div>
        ${options('move','交班单上写什么？',stageChoices)}
        ${slot('flips',stageFlip(0))}
        ${row(primary('check-stage','核对交班意见'))}
        ${slot('stage-result')}
        ${fold('history','翻看前一班的判断',slot('archive','签完再收新消息，这里会保留上一班的记录。'))}
        ${end('stage','重回 16:00')}
      </div>
      <p class="ft-note">剧团、工时与回退记录均为本站虚构。每次只按当时能看到的材料判断。退回可以重演，实际没有改动设备。</p>
      <p>回到你的工作。找一件上周交出去的成品，问问接手的人，哪一步真用到了插件留下的东西？下一次换版，他要花多久把同一件事重新办妥？</p>
      ${sources(own('s9-2','再看判断的前提'),own('s3-2','回看八件原始材料'),read('OAI-09/s2-2','怎样预先约定验收条件'))}
    </section>`
  }

  function mount(host){
    const panels={
      press:[pressStart,pressAction,drawPress,'[data-tide=print-0]'],
      period:[periodStart,periodAction,drawPeriod,'[name=tide-base]'],
      list:[listStart,overlapAction,drawList,'[name=tide-common]'],
      stage:[stageStart,stageAction,drawStage,'[data-tide-focus=stage-top]']
    }
    for(const root of host.querySelectorAll('[data-tide-panel]')){
      const name=root.dataset.tidePanel
      const [start,action,draw,home]=panels[name]
      let state=start()
      const stack=[]
      const one=q=>root.querySelector(q)
      const get=k=>one('[data-tide="'+k+'"]')
      const cache=new Map()
      const ui={
        find:one,findAll:q=>root.querySelectorAll(q),
        put(k,html){
          if(cache.get(k)===html)return
          one('[data-tide-out="'+k+'"]').innerHTML=html
          cache.set(k,html)
        },
        mark(k,on){
          const el=get(k)
          el.setAttribute('aria-pressed',String(on))
          return el
        },
        lock(k,on){get(k).setAttribute('aria-disabled',String(on))},
        text(k,t){const el=get(k);if(el.textContent!==t)el.textContent=t}
      }
      function land(node,block='center'){
        if(!node||node.closest('[hidden]'))node=one(home)
        node.focus({preventScroll:true})
        node.scrollIntoView({block,inline:'nearest'})
      }
      function paint(){
        draw(state,ui)
        for(const e of root.querySelectorAll('input,select')){
          const value=state[e.name.slice(5)]
          if(e.type==='radio')e.checked=value===e.value
          else if(e.value!==value)e.value=value
        }
        ui.lock(name+'-undo',!stack.length)
      }
      function update(e){
        const field=e.type!=='click'
        const node=e.target.closest(field?'input,select':'button[data-tide]')
        if(!node||!root.contains(node)||node.closest('[hidden]')||node.getAttribute('aria-disabled')==='true')return
        const key=field?node.name.slice(5):node.dataset.tide
        if(field){
          if(e.type==='input'&&node.type!=='text')return
          if(node.type==='radio'&&!node.checked)return
          if(node.localName==='select'&&node.selectedIndex===-1){node.value=state[key];return}
          if(node.value===state[key])return
        }
        if(key===name+'-reset'){
          stack.length=0
          state=start()
          for(const fold of root.querySelectorAll('details'))fold.open=false
          paint()
          land(one(home))
          return
        }
        if(key===name+'-undo'){
          const old=stack.pop()
          if(!old)return
          state=old.state
          paint()
          land(one(old.back))
          return
        }
        if(key.endsWith('-back')||key==='mix-return'){land(one(home));return}
        const draft=copy(state)
        action(draft,key,node.value)
        const change=JSON.stringify(state)!==JSON.stringify(draft)
        if(change){
          const back=field?'[name="'+node.name+'"]'+(node.type==='radio'?'[value="'+node.value+'"]':''):'[data-tide="'+key+'"]'
          stack.push({state,back})
          state=draft
          paint()
        }
        if(field)return
        const aim=k=>land(one('[data-tide-focus="'+k+'"]'))
        if(key.startsWith('estimate-'))aim('press-result')
        else if(key.startsWith('guess-'))aim('period-result')
        else if(key==='overlap')state.warning?land(one(home)):aim('list-result')
        else if(key==='next-scene')aim('stage-top')
        else if(key==='check-stage')aim('stage-result')
        else land(node,key.startsWith('charge-')?'nearest':'center')
      }
      root.addEventListener('click',update)
      root.addEventListener('input',update)
      root.addEventListener('change',update)
      paint()
    }
  }
  window.studyFeatures['DS-03']={
    title:'出了三张卡，究竟省了几份工？',menu,
    render(){return press()+periods()+directory()+makers()+stage()},mount
  }
})()
