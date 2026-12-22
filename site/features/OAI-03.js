;(()=>{
  'use strict'
  const menu=[
    ['experiment','向导拿到哪张图'],['lo3-window','改口在压缩前后'],
    ['lo3-choice','两份相似的技能'],['lo3-report','Glean 的三处记录'],['lo3-score','合唱团的曲序单']
  ]
  const a=(key,title,style='')=>`<button type="button" data-lo3="${key}"${style?' class="'+style+'"':''}>${title}</button>`
  const primary=(key,title)=>a(key,title,'ft-primary')
  const textBtn=(key,title)=>a(key,title,'ft-text')
  const options=(values,value)=>Object.entries(values).map(([v,n])=>`<option value="${v}"${v===value?' selected':''}>${n}</option>`).join('')
  const select=(key,label,values,value)=>`<label class="lo3-select">${label}<select name="lo3-${key}">${options(values,value)}</select></label>`
  const check=(key,label,on=false)=>`<label class="lo3-check"><input type="checkbox" name="lo3-${key}"${on?' checked':''}><span>${label}</span></label>`
  const tag=(k,extra='')=>`<div data-lo3-${k} ${extra}></div>`
  const status=k=>tag(k,'class="lo3-result" tabindex="-1"')
  const live=k=>tag(k,'class="lo3-live" role="status" aria-atomic="true"')
  const back=(k,reset)=>`<div class="lo3-back ft-actions"><button type="button" data-lo3="${k}-undo" class="ft-text" disabled>撤销一步</button>${a(k+'-reset',reset,'ft-reset')}</div>`
  const fold=(key,title,html)=>`<details data-lo3-fold="${key}"><summary>${title}</summary>${html}</details>`
  const src=(id,title)=>`<a href="#source/${id}">${title}</a>`
  const here=(id,title)=>src('OAI-03/'+id,title)
  const chapter=(area,n,p,title)=>`<a href="#learn/${area}/${n}/sec-${n}-${p}">${title}</a>`
  const copy=x=>JSON.parse(JSON.stringify(x))
  const joined=xs=>xs.join('、')
  const opening=[1,3,5]
  const notices={first:{name:'甲单',time:'06:00',shut:5},last:{name:'乙单',time:'06:20',shut:1}}
  const marked=rule=>opening.filter(i=>i!==notices[rule].shut)
  const pools=f=>joined(f.cells)+' 号池'
  const fileTag=f=>f?'图 '+f.no:'空'
  const docket=f=>f?fileTag(f)+' · '+notices[f.rule].name+' · '+pools(f):'空'
  const inTray=s=>{
    const f=s[s.space].served
    return f?.no===1&&!s.inspected?'图 1 · 内容待核':docket(f)
  }
  const file=(rule,no)=>({no,rule,cells:marked(rule)})
  const turns={end:'接到 06:20 的回复',early:'接到 06:00 的回复',fresh:'另开对话，只交任务名'}
  const spaces={A:'A · 第一班的容器',B:'B · 备用容器'}
  const initialDesk=()=>({
    turn:'end',space:'A',added:false,imported:null,obs:false,office:false,extra:false,
    A:{data:true,draft:null,served:file('first',1)},B:{data:false,draft:null,served:null},
    viewer:null,previous:null,serial:1,trail:[],heading:'',message:'',inspected:false
  })
  const instruction=s=>s.added?'last':s.turn==='end'?'last':s.turn==='early'?'first':s.turn==='carry'?s.imported?.rule:null
  const picker=s=>s.turn==='carry'?'推演副本 · '+s.imported.label:turns[s.turn]
  const briefing=s=>{
    const r=instruction(s)
    return r?(s.added?'另读园务室 · ':'')+notices[r].name+'，停 '+notices[r].shut+' 号池':'只知要排图，缺停开池号'
  }

  // Each icon is a pond, not an amount. The same six fixed positions are
  // used for the keeper's notes and the returned file, including omissions.
  function pond(open,i){
    const petal=(rotation,inner)=>`<path transform="rotate(${rotation} 42 30)" d="${inner?'M42 31Q34 26 42 17Q50 26 42 31Z':'M42 31C32 26 34 17 42 8C50 17 52 26 42 31Z'}" fill="${inner?'var(--sem-tool-fill)':'var(--surface)'}"/>`
    return `<svg viewBox="0 0 84 58" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <g class="lo3-water" transform="${i%2?'translate(84 0) scale(-1 1)':'translate(0 0)'}">
        <path d="M5 39q4 1 9 0M66 42q6-1 12 0M17 48h15m11 3h17M62 17h10M9 24h6"/>
        <path d="M47 40C35 49 9 43 11 34C13 25 37 24 46 31L32 35Z" fill="var(--sem-context-fill)"/>
        <path d="m32 35-15 1m15-1-6 5m6-5-10-4"/>
        <path d="M52 33C45 23 66 18 72 27Q75 33 64 35L61 29Z" fill="var(--sem-context-fill)"/>
      </g>
      ${open?`<g class="lo3-bloom">${[-62,62,-31,31,0].map(n=>petal(n,false)).join('')}
        <path d="M42 34Q27 39 19 25Q37 24 42 34Q47 24 65 25Q57 39 42 34Z" fill="var(--surface)"/>
        ${[-48,48,0].map(n=>petal(n,true)).join('')}<path d="M38 32Q42 27 46 32Q42 37 38 32Z" fill="currentColor"/></g>`:
        '<path class="lo3-water" d="M36 20h9m-17-4h5"/>'}
    </svg>`
  }
  function drawing(cells,field=false){
    return `<div class="lo3-ponds${field?' lo3-survey':''}">${[1,2,3,4,5,6].map(i=>{
      const open=cells.includes(i)
      return `<div class="${open?'lo3-shown':''}">${pond(open,i)}<span>${i}　${field?open?'开花':'未开':open?'标花':'留空'}</span></div>`
    }).join('')}</div>`
  }
  function row(label,value){return `<div><dt>${label}</dt><dd>${value}</dd></div>`}
  function deskState(s){
    const b=s[s.space]
    return `<dl class="lo3-custody">
      ${row('助手手里',briefing(s))}
      ${row('容器 '+s.space,b.data?'有晨检单 · '+pools({cells:opening})+'开花':'没有晨检单')}
      ${row('工作稿',docket(b.draft))}
      ${row('取件夹',inTray(s))}
      ${row('应用副本',s.viewer?s.viewer.box+' 取回的'+docket(s.viewer):'尚未取到图')}
    </dl>`
  }
  function compare(f,g,update=false){
    const lost=g.cells.filter(n=>!f.cells.includes(n)),gain=f.cells.filter(n=>!g.cells.includes(n))
    if(!lost.length)return '池号相同。'
    return update?'撤下 '+joined(lost)+' 号池，添上 '+joined(gain)+' 号池。':'少标 '+joined(lost)+' 号池，多标 '+joined(gain)+' 号池。'
  }
  function displayFile(s){
    const f=s.viewer
    if(!f)return ''
    const b=s[s.space],good=f.rule==='last'
    return `<figure class="lo3-copy"><div class="lo3-caption"><b>应用当前拿着${fileTag(f)}</b><span>来自 ${f.box} · ${notices[f.rule].name} · 标花 ${f.cells.length} 池</span></div>
      ${drawing(f.cells)}
      <figcaption>${good?'与乙单和晨检单相符，可以交给向导审阅。':'对照乙单，'+compare(f,file('last',0))+'暂不交。'}
      ${b.served?.no!==f.no?'手上这份与当前容器取件夹里的内容要分开看。':''}</figcaption>
      ${s.previous?`<div class="lo3-prev"><b>上次取到</b>　${s.previous.box} 的${docket(s.previous)}。<br>这次与它相比，${compare(f,s.previous,true)}</div>`:''}</figure>`
  }
  function deskLog(s){
    return s.trail.map((h,i)=>`<li><b>第 ${i+1} 步 · ${h.head}</b>
      <small>${h.from}</small>${h.description}
      <small>${h.end}</small></li>`).join('')
  }
  function useDesk(s,key){
    const b=s[s.space],rule=instruction(s)
    const from=picker(s)+' · '+briefing(s)+' · 容器 '+s.space+(b.data?' 有晨检单':' 无晨检单')
    function finish(head,description){
      s.heading=head
      s.message=description
      s.trail.push({head,description,from,end:'工作稿 '+fileTag(b.draft)+' · 取件夹 '+fileTag(b.served)+' · 应用 '+fileTag(s.viewer)})
    }
    if(key==='take'){
      if(!b.served)return finish('没取到图','容器 '+s.space+' 的取件夹是空的。'+(b.draft?'工作稿还在原处。':'')+(s.viewer?'应用保留此前的'+fileTag(s.viewer)+'。':'应用也没有副本。'))
      const f=b.served
      if(f.no===1)s.inspected=true
      s.previous=s.viewer
      s.viewer={...f,box:s.space}
      const verdict=f.rule==='last'?'晨检单和乙单都对得上。可以审图，尚未发布。':
        '它按甲单画成。对照乙单，'+compare(f,file('last',0))+(b.draft?.rule==='last'?'工作稿已经变了，取件夹还没换。':'两池这个总数分不出差别。')
      return finish('应用从 '+s.space+' 取回'+fileTag(f),pools(f)+'标花。'+verdict)
    }
    if(key==='draw'){
      if(!rule||!b.data){
        const missing=[!rule?'本轮要避开的池号':'',!b.data?'容器 '+s.space+' 的晨检单':''].filter(Boolean)
        return finish('这次没排成','缺'+joined(missing)+'。可换接续起点、换容器，或从下方按需补查。'+(b.draft?'保留此前的'+docket(b.draft)+'，那张没重画。':'没有生成工作稿。'))
      }
      const f=file(rule,++s.serial)
      b.draft=f
      return finish('在 '+s.space+' 排了'+fileTag(f),'晨检开花 '+joined(opening)+'，按'+notices[rule].name+'去掉 '+notices[rule].shut+'，工作稿标出 '+pools(f)+'。'+
        (rule==='first'?'这轮沿用了较早的指示。':'')+'取件夹'+(b.served?'还是'+fileTag(b.served):'仍为空')+'。')
    }
    if(key==='save'){
      if(!b.draft)return finish('没有工作稿可放','容器 '+s.space+' 里还没排图。'+(b.served?'原有的'+fileTag(b.served)+'仍在取件夹。':'取件夹仍空。'))
      const f=b.draft,old=b.served
      if(old?.no===f.no)return finish('取件夹已有'+fileTag(f),'没有重复写入。'+docket(f)+'。应用也没有自动重取。')
      b.served=f
      return finish('取件夹现在是'+fileTag(f),'容器 '+s.space+' 将'+notices[f.rule].name+'的工作稿放到约定位置。'+
        (f.rule==='first'?'这份工作稿还沿用甲单，换了对话也不会重画它。':'')+
        (old?'原来这里是'+fileTag(old)+'。':'')+(s.viewer?'应用拿的仍是'+fileTag(s.viewer)+'。':'应用还没取图。'))
    }
    const places=[s.obs?'观察室':'',s.office?'园务室':'',s.extra?'园外画社':''].filter(Boolean)
    if(!places.length)return finish('本次没有申请资料','保持离线。已有的文件和指示都能继续用。')
    if(s.extra)return finish('整次申请被退回','申请了'+joined(places)+'。园外画社不在园方许可内。此次没有读取任何一处，已有资料不变。')
    const notes=[]
    if(s.obs){
      notes.push('观察室把晨检单'+(b.data?'再次送到':'送到')+'容器 '+s.space)
      b.data=true
    }
    if(s.office){
      s.added=true
      notes.push('园务室给本轮补了乙单，停 1 号池')
    }
    return finish('本次取得 '+places.length+' 份资料',notes.join('。')+'。'+(!b.data?'仍缺晨检单。':'')+
      (!instruction(s)?'仍缺停开的池号。':instruction(s)==='first'?'对话仍用甲单。':'')+'没有重排或取图。')
  }
  function garden(){
    const d=initialDesk()
    return `<section id="experiment">
      <h2>两张图上都有两池睡莲，向导该拿哪张？</h2>
      <p class="ft-intro">睡莲园每天清早做一张赏花图。只标<strong>开了花、今天又能到</strong>的池子。第一班留过一张图。换班后，园务室临时改了主意。</p>
      <figure class="lo3-field">
        <div class="lo3-caption"><b>05:40　园丁的晨检单</b><span>六池，按池号排列</span></div>
        ${drawing(opening,true)}
        <div class="lo3-slip"><b>06:00　甲单</b><span>今天只停 5 号池。</span></div>
        <div class="lo3-slip"><b>06:20　乙单</b><span>5 号恢复。改为只停 1 号池。</span></div>
        <figcaption>这是你核稿用的原件。助手能读到哪一份，取决于下面选的对话和容器。</figcaption>
      </figure>
      <p>助手接上了最后一轮，说“还是两池”。先让应用取图，或者先让助手重排。看看到了向导手上的会是哪一份。</p>
      <div class="lo3-desk">
        <div class="lo3-pair">${select('turn','对话从哪里继续',turns,d.turn)}${select('space','工作容器',spaces,d.space)}</div>
        <div data-lo3-desk-state>${deskState(d)}</div>
        <div class="ft-actions lo3-tools">
          ${primary('take','应用取图核对')}${a('draw','排一张工作稿')}${a('save','把工作稿放入取件夹')}
        </div>
        ${status('desk-out')}${live('desk-note')}${tag('viewer')}
        ${fold('fetch','缺了资料？去两间办公室补查',`
          <p>园方允许申请观察室和园务室。勾选这一次要读的来源，试试多列一处。勾选会留下，每次补查都要重新核准。</p>
          <div class="lo3-list">
            ${check('obs','观察室 · 取晨检单到当前容器')}
            ${check('office','园务室 · 给当前对话补最新指示')}
            ${check('extra','园外画社 · 另取一幅插画')}
          </div>
          ${a('fetch','按勾选范围补查')}${status('fetch-out')}
        `)}
        ${fold('trace','翻开交接簿，查每一步用了哪份材料','<ol data-lo3-trail><li>尚未操作。第一班把图 1 留在 A 的取件夹。</li></ol>')}
        ${back('desk','重做睡莲图')}
      </div>
      <p class="ft-note">本站虚构演练，只改本页内存。两处容器都装有同一份排图 Skill 和工具。A 已有晨检单，B 起初没有。每次切换对话都从所选记录重新接续，补读的指示只留在刚才那轮。换容器不搬文件。两处都用 <code>/mnt/data/lotus.svg</code> 取件，不联网、不运行命令、不发布。</p>
      <h3>接上了哪一部分？</h3>
      <p>2026 年 2 月 11 日，OpenAI 用三个词拆解长任务。<strong>Skill</strong> 记录每天照着做的步骤和模板。<strong>Shell</strong> 让工具在工作环境里处理文件、生成图稿。<strong>Compaction</strong> 压缩对话历史，给接下来的工作留出上下文。最后一件事没有搬动前面的文件。</p>
      <p>原文第 4 条建议把三件事一起安排。需要延续对话就用 <code>previous_response_id</code> 接续相应回复。要接着用装好的依赖、缓存和中间稿，就复用合适的容器。历史会越来越长，从一开始就要考虑何时压缩。</p>
      <p>第 7 条把 <code>/mnt/data</code> 作为托管 Shell 的交接位置。工具写文件，模型可以回读，应用再来取件。园里另设工作稿和图号，方便比较。换一张同名图，已经取走的那一份还得单独核查。</p>
      ${fold('permission','补查为什么会整单退回？本地也一样吗？',`
        <p>第 6、8、9 条针对托管环境。组织列出允许的目的地，本次请求的 <code>network_policy</code> 只能从中选。多列一个未批准的目的地，这次请求就报错。图桌把两间办公室当作两个获准目的地。只用手边副本就能交件时，我会让工作区保持离线。</p>
        <p>需要身份核验时，文中让环境代理只为批准的目的地完成这一步，模型接触占位符。工具返回的文字仍须核对。能读到一份材料，不能由此推断已获准发布。面对需要本人确认的动作，还应让执行端查验批准记录。</p>
        <p>第 10 条说本地与托管可以沿用同一份 Skill。本地由调用方执行 <code>shell_call</code>，用 <code>shell_call_output</code> 交回结果，也可在 Agents SDK 接自己的执行器。先本地调试，再移入托管容器时，工作目录、可访问资源和授权仍得各测一次。文章没有说本地自动继承同一套隔离措施。</p>
      `)}
      <p class="ft-source">${here('s2-1','三种能力')}　${here('s2-3','原文十条建议')}　${src('OAI-04/s2-5','托管环境的分工')}　${chapter(0,7,3,'全景 §7.3 · 执行边界')}</p>
    </section>`
  }

  // A ruler for reasoning about order. The three arbitrary lengths and
  // preservation stress test are deliberately independent of the two APIs.
  const moments=['06:00　甲单','06:20　乙单','06:30　交班']
  const method={auto:'超过 6 格时自动压缩',before:'读完甲单就单独压缩',after:'读完乙单再单独压缩'}
  const memory={name:'只留任务名，省去池号',full:'保留当时最新的指示'}
  const early={five:'连同闲谈占 5 格',four:'少一格闲谈，占 4 格'}
  const predicted={a:'读完甲单后',b:'读完乙单后',c:'交班记录后'}
  const possible={first:'按甲单排',last:'按乙单排',none:'得先补读池号'}
  const freshWindow=()=>({method:'auto',memory:'name',early:'five',when:'',rule:'',view:null,last:null})
  function simulate(w){
    const amounts=[w.early==='five'?5:4,2,2]
    let size=0,held=null,point=null
    const rows=amounts.map((len,i)=>{
      if(i<2)held=i?'last':'first'
      const start=size,sum=start+len
      const compact=w.method==='auto'?sum>6:w.method==='before'?i===0:i===1
      size=compact?2:sum
      if(compact){point=i;if(w.memory==='name')held=null}
      return {start,len,sum,compact,size,held}
    })
    const when=['a','b','c'][point]
    return {rows,point,when,rule:held,label:[method[w.method],early[w.early],'压缩段'+memory[w.memory]].join(' · '),
      timeOK:w.when===when,ruleOK:w.rule===(held||'none'),guess:predicted[w.when]+'，'+possible[w.rule]}
  }
  function ruler(n,delta=0){
    return `<div class="lo3-ruler" aria-hidden="true">${Array.from({length:10},(_,j)=>
      `<i class="${j<n?(j<n-delta?'lo3-held':'lo3-add'):''}"></i>`).join('')}</div>`
  }
  const sources=w=>`<div class="lo3-strip">${[w.early==='five'?5:4,2,2].map((len,i)=>`<div><b>${moments[i]}</b><span>${i?'另加 ':'起初 '}${len} 格</span></div>`).join('')}</div>`
  function reveal(w){
    const run=w.view
    if(!run)return ''
    const ok=run.timeOK&&run.ruleOK
    const reason=run.point===0?'甲单先压。乙单随后到达，仍能直接看见新的池号。':
      run.rule?'压缩时乙单已到。这次保留了当时最新的指示。':'压缩时乙单已经在历史里。这次没有带出池号，也没有理由恢复旧的甲单。'
    return `<strong tabindex="-1">${ok?'判断与记录相符。':'请再试一遍。'}</strong>
      <p>你估计在${run.guess}。</p>
      ${ok?`<p>${reason}</p>`:`<p>${run.timeOK?'时点判断对了。':w.method==='auto'?'从第一行找首次超过 6 格的位置。':'单独压缩的时点是谁定的？'}${run.ruleOK?'对池号的判断可以保留。':'请分清哪些话压进了记录，哪些话后来才到。'}</p>`}
      <figure class="lo3-meter">
        <div class="lo3-caption"><b>每段读完时的占用</b><span>最多画 10 格</span></div>
        ${run.rows.map((r,i)=>`<div class="lo3-step">
          <div class="lo3-caption"><b>${moments[i]}</b><span>${r.start} ＋ ${r.len} ＝ ${r.sum} 格</span></div>
          ${ruler(r.sum,r.len)}
          ${r.compact?`<div class="lo3-cut">在这里压成 2 格 · ${memory[w.memory]}</div>${ruler(2)}`:
            `<small>${w.method==='auto'&&r.sum===6?'正好 6 格，尚未超过。':'沿用这 '+r.size+' 格。'}</small>`}
        </div>`).join('')}
        <figcaption>逐行相接。实线格为前段留下的内容，斜纹虚线格为新增，空格没用到。第 6 格右边的竖线是自动模式的阈值。</figcaption>
      </figure>
      ${ok?primary('carry','把这次对话交给上方助手'):textBtn('predict','回到我的估计')}`
  }
  function memoryStory(){
    return `<section id="lo3-window">
      <h2>哪一次压缩会把改口也算进去？</h2>
      <p>把同一早晨重放一次。甲单说停 5 号，乙单改停 1 号。最后的交班记录只说“请继续排图”。试着把压缩移到乙单之前，再把两种安排对照。</p>
      <p>原文第 63–64 行给出两种做法。服务端可以在跨过阈值时随流处理，不用再发一次压缩请求。需要自己定时，可以单独调用 <code>/responses/compact</code>。</p>
      <div class="lo3-sim">
        <div data-lo3-source>${sources(freshWindow())}</div>
        <p class="lo3-hint">这里每次都把当时的整段历史缩到 2 格。自动模式须<strong>超过</strong> 6 格才压，单独压缩只按指定时点做一次。设定的保留效果只作用于当时已经出现的文字。</p>
        <div class="lo3-list">
          ${select('method','什么时候压缩',method,'auto')}
          ${select('early','第一段有多长',early,'five')}
          ${select('memory','假设压完能读到什么',memory,'name')}
        </div>
        <div data-lo3-last-window></div>
        <div class="lo3-pair">
          ${select('when','估计压在哪一段之后',{'':'先估时点',...predicted},'')}
          ${select('rule','交班时只看对话',{'':'再判断能否排图',...possible},'')}
        </div>
        ${primary('test-window','核对每段占用')}
        ${live('window-note')}${status('window-out')}
        ${back('window','重排这三段')}
      </div>
      <p class="ft-note">长度、压成两格以及丢失池号都为演练设定。格子不代表 Token，不预测真实压缩率。你可以把判断通过的那一份交接记录复制到上方。文件不会随行，之后改这里的设定也不会改动已交去的副本。</p>
      <h3>原话找不到时，去哪里查？</h3>
      <p>OpenAI 在 3 月的说明里写到，下一扇窗口包含压缩项和保留的高价值内容。它没承诺每一句都能逐字找回。3 月另一篇 Codex 实践把规格、计划、约束与状态写在可以重读的文件中。</p>
      <p>到 12 月，Anthropic 记下另一种产品里的风险。只在对话中说过的“先给我看”可能在压缩后消失。这不能说明 OpenAI 的压缩必然弄丢乙单。换成这座园子，我会让园务室保留原单和生效时间，涉及对外发布则让应用单独核准。能继续做图和能直接发布，各有自己的依据。</p>
      <p class="ft-source">${here('s6','压缩的未知项')}　${src('OAI-04/s2-4','托管压缩')}　${src('OAI-05/s2-3','把状态写进文件')}　${src('Anth-23/s2-3','对话里的边界')}　${chapter(0,2,5,'全景 §2.5 · 交接记录')}</p>
    </section>`
  }

  const placements={body:'写在排图正文里',cover:'移到排图描述里',omit:'删掉这句'}
  const boundary={broad:'提到“几池”就转数池',specific:'写了“只问几池”才转数池'}
  const sample='日期｜开放池号｜观赏位置图｜可看池数'
  const letters=[
    ['甲','入口缺一张花讯图。请画好给我。','map'],
    ['乙','看今早花讯，只问几池可以赏花？一句话就行。','count'],
    ['丙','只解释“花讯图”这三个字，不要做图。','talk'],
    ['丁','请排花讯图，图上也要写几池可看。','map']
  ]
  const tasks={map:'排图',count:'数池',talk:'直接讲解'}
  const freshChoice=()=>({place:'body',edge:'broad',shared:false,more:false,named:false,current:null,prior:null})
  const sentence=s=>boundary[s.edge]+'。写了“只解释”就直接讲解。'
  function skillTrace(s){
    // The three visible literal tests are an invented router. A delegated
    // retry opens a second playbook, not a second simulated user request.
    const rows=letters.slice(0,s.more?4:3).map(([id,msg,expected])=>{
      const asked=id==='丁'&&s.named
      const count=msg.includes('几池')
      const exception=msg.includes('只解释')?'talk':msg.includes(s.edge==='specific'?'只问几池':'几池')?'count':null
      const first=asked?'map':msg.includes('花讯')?(s.place==='cover'&&exception?exception:'map'):count?'count':'talk'
      const last=first==='map'&&s.place==='body'&&exception?exception:first
      const reason=asked?'本次点名排图':s.place==='cover'&&exception?'描述把这封信分出去':
        count?'两份描述都能接，排图在前':'按“花讯”选排图'
      const path=[first,...(last===first?[]:[last])]
      const loads=path.filter(k=>k!=='talk').length
      const used=s.shared||path.includes('map')
      return {id,msg,first,last,path,reason,loads,used,expected}
    })
    const right=rows.filter(r=>r.first===r.expected).length
    const done=rows.filter(r=>r.last===r.expected).length
    const reads=rows.reduce((n,r)=>n+r.loads,0)
    const copies=rows.filter(r=>r.used).length
    return {rows,right,done,reads,copies,stamp:[placements[s.place],...(s.place==='omit'?[]:[boundary[s.edge]]),s.shared?'图样全局可见':'图样在正文',s.more?(s.named?'丁点名':'丁自动'):'前三封'].join(' · ')}
  }
  function choiceDescription(s){
    const negative=s.place==='omit'?'':sentence(s)
    return `<div class="lo3-book">
      <div><b>排图</b>　<code>lotus/map</code>
        <p><strong>描述</strong>　见“花讯”，用晨检单和园务单画出游客能到的开花池，并标池数。${s.place==='cover'?negative:''}</p>
        <p><strong>正文</strong>　${s.place==='body'?negative:''}按最新指示剔除停开的池子，排图后送审。${s.shared?'':'图样见本页。'}</p>
      </div>
      <div><b>数池</b>　<code>lotus/count</code><p><strong>描述</strong>　见“几池”，用相同的单据报可看池数，交一句话。</p></div>
      <small>图样 · ${s.shared?'每次打开对话时都读':'读到排图正文时才读'}<br>${sample}</small>
    </div>`
  }
  const signatures=run=>`首选合适 ${run.right}/${run.rows.length}，交对 ${run.done}/${run.rows.length}，共读 ${run.reads} 份正文，图样读 ${run.copies} 次。`
  function reportSkill(s){
    const t=s.current
    if(!t)return ''
    return `<strong tabindex="-1">${signatures(t)}</strong>
      <div class="lo3-routes">${t.rows.map(r=>`<div>
        <div class="lo3-caption"><b>${r.id} · ${r.path.map(k=>tasks[k]).join(' → ')}</b>
          <span>${r.last!==r.expected?'交付不符':r.first!==r.expected?'改道后交对':'首选就对'}</span></div>
        <span>${r.reason}${r.first!==r.last?'，读完正文才改道':''}。${r.last===r.expected?{map:'图上标了池号和池数。',talk:'只讲解，没有做图。',count:'交回一句话，没有做图。'}[r.last]:
          r.expected==='map'?'只报了池数，缺要交的图。':r.expected==='talk'?'这封只让讲解，多画了图。':'要的是一句话，却做了图。'}</span>
        <small>读正文 ${r.loads} 份 · ${r.used?'见过图样':'未读图样'}</small>
      </div>`).join('')}</div>
      <p>这句图样按可见字符计，${[...sample].length} × ${t.copies} ＝ ${[...sample].length*t.copies} 字符。只计图样，没把名称、描述、路径或其他步骤算进去。</p>
      ${t.done===t.rows.length&&t.right<t.done?'<p>交付全部合格，第一步仍选错过。若只检查成品，这一段折返会被漏掉。</p>':''}`
  }
  function skillStory(){
    const s=freshChoice()
    return `<section id="lo3-choice">
      <h2>同一句提醒，为什么写进正文还会走错？</h2>
      <p>园里把每日的排图和数池做成两份 Skill。早上收了三封信。先按现有写法跑一次，再把那句提醒挪到描述里，看哪封信少绕了一步。</p>
      <div class="lo3-sim">
        <ul class="lo3-envelopes">${letters.map(([id,msg],i)=>`<li${i===3?' data-lo3-fourth hidden':''}><b>${id}</b><span>${msg}</span></li>`).join('')}</ul>
        <p class="lo3-hint">本页用字面匹配模拟选择。两份都能接就先读排图。描述里的例外在选择前生效，正文里的例外要打开后才改道。点名排图时直接打开正文，仍会读其中的例外。每封信分开处理。</p>
        <div data-lo3-descriptions>${choiceDescription(s)}</div>
        <div class="lo3-pair">
          ${select('place','提醒放在哪里',placements,s.place)}
          ${select('edge','什么话该转交',boundary,s.edge)}
        </div>
        ${check('shared','把图样放到每次开场的提示里')}
        <div data-lo3-explicit hidden>${check('named','只在丁信点名用排图 Skill')}</div>
        <div class="ft-actions">${primary('try-skill','按这份说明分信')}${a('unseal','再看一封来信')}</div>
        ${live('skill-note')}${status('skill-out')}${tag('prior-skill')}${back('skill','重做分信')}
      </div>
      <p class="ft-note">名称、路径、来信和顺序由本站设定。图样与正文在同一页，每次读正文就能见到。字数包含分隔线，不是 Token。真实模型会判断语义，也可能在不同轮次选得不一样。</p>
      <h3>放进容器，模型就读过了吗？</h3>
      <p>2 月的文章说，模型先看到名字、用途和路径，选中后才读 <code>SKILL.md</code> 的完整步骤。把什么时候用、什么时候转给别人、输入和验收标准写进描述。模板和范例放到技能包里，可以不让无关问题反复带上那一大段。入口本身仍有开销。</p>
      <p>3 月，OpenAI 把托管过程写得更细。平台先取元数据，把版本化的技能包复制到容器并解开，再把元数据和路径交给模型。文件已经就位，助手读了哪一页、有没有照做，还要看后续记录。</p>
      <p>第 5 条建议在流程明确时直接点名。我的取舍是，固定的开园制图可以点名。询问花情的自由来信仍要试相似问法。点名缩小了第一步的选择范围，后面的证据和交件要求照旧。</p>
      <p class="ft-source">${here('s2-3','第 1–5 条')}　${src('OAI-04/s2-6','平台怎样备好文件')}　${src('OAI-09/s2-5','怎样检验触发')}　${chapter(2,3,3,'工程 §3.3 · 适用边界')}</p>
    </section>`
  }
  function readings(){
    return `<section id="lo3-report">
      <h2>Glean 说的“恢复”，能填成 85% 吗？</h2>
      <p>这篇工程博客没有给出逐题记录。把客户 Glean 的三处陈述分开读，才知道哪些数字能放到同一张图上。</p>
      <div class="lo3-evidence">
        <h3>何时读 Skill · 第 91 行</h3>
        <p>在针对性的评测中，引入 Skill 路由后，正确触发一度下降约 <b>20%</b>。加上负例和边界情况后恢复。原文没写起点和恢复后的绝对值，也没说降幅按相对比例还是百分点算。无法据此画出三个高度，更不能推算少了多少误触发。</p>
        <h3>模板何时出现 · 第 109 行</h3>
        <p>Glean 把模板和例子留在技能包里，用时才读。团队称这带来了很大的质量和延迟收益，这里没有报秒数。</p>
        <h3>面向 Salesforce 的 Skill · 第 219–223 行</h3>
        <figure class="lo3-accuracy">
          <div class="lo3-caption"><b>评测准确率</b><span>同一刻度，0 到 100%</span></div>
          ${[73,85].map((n,i)=>`<div class="lo3-percent"><span>${i?'改后':'原来'}</span><div aria-hidden="true"><i style="width:${n}%"></i></div><b>${n}%</b></div>`).join('')}
          <figcaption>按博客的两个数重画。85% − 73% ＝ 12 个百分点。文中没有交代样本数、重复次数或置信区间。</figcaption>
        </figure>
        <p>同一段还说，等到第一个 Token 的时间（TTFT）缩短了 <b>18.1%</b>。要知道向导能不能提前拿到图，得从交代任务计到应用取件。原文没给这段总时间，也无法从一组打包做法里单独算出移动那句提醒的收益。</p>
      </div>
      <h3>何时值得把这套做法留下来？</h3>
      <p>原文列出三种组合。偶尔做一张图，备好工具、取材料、交出可检查的文件就够了。每天都做，才值得把规则、模板和检查装入 Skill，看看换种问法还能否交对。多个部门共用时，谁来维护生效日期、谁有权确认新版本，也得列入日常规程。原文的企业例子包括客户计划和升级分诊。</p>
      <p>我会固定同一批来信和资料，各跑一遍现有做法与新方案。逐封对照触发记录、取回的图、格式和全过程时间。若本来只要讲解的来信开始出图，先改适用条件。若入口选得都对，却还交着旧稿，回到取件记录去查。</p>
      <p class="ft-source">${here('s3-1','两组数字的出处')}　${here('s2-4','三种组合')}　${src('OAI-09/s2-2','四类检查')}　${chapter(1,10,2,'产品 §10.2 · 相邻任务')}</p>
    </section>`
  }

  // Independent transfer. The copies, not the words on the runtime card,
  // determine what the tablet can actually receive.
  const scoreTitle={5:'第 5 版 · 末两首《渡口》《归潮》',6:'第 6 版 · 末两首《归潮》《渡口》'}
  const actionLabels={keep:'保留平板上的副本',get:'从甲的取件夹再取一次',stage:'把甲的工作稿放好再取',new:'按签单在甲重排、放好再取',other:'从乙的取件夹再取一次'}
  const noticesQuiz=[
    {served:6,draft:6,flip:'desk',changes:{app:'乙的对话也读到了第 6 版',desk:'甲的取件夹其实为空，工作稿照旧',name:'排曲序的技能包从今天起换了名字'}},
    {served:null,draft:6,flip:'draft',changes:{draft:'甲的工作稿仍是第 5 版',memo:'交接记录多写了一遍曲名',source:'甲重新连接了同一轮对话'}},
    {served:null,draft:5,flip:'cancel',changes:{memo:'甲多留了一份第 5 版工作稿',source:'排曲序的 Skill 换成再次点名',cancel:'指挥撤回第 6 版，重新签定第 5 版'}}
  ]
  const blankQuiz=(round=0)=>({round,cited:[],decision:'',turnover:'',checked:false,passed:[]})
  const topic=q=>noticesQuiz[q.round]
  function evidence(q){
    const {served,draft}=topic(q)
    return {
      log:['对话记录','点名读过排曲序的 Skill。压缩后，助手说“第 6 版已排”。'],
      A:['甲 · 实物复核','工作稿是'+scoreTitle[draft]+'。取件夹'+(served?'有同版 PDF。':'空。')],
      B:['乙 · 实物复核','取件夹有'+scoreTitle[5]+'。'],
      tablet:['平板回读','实际收到乙的 PDF。'+scoreTitle[5]+'。']
    }
  }
  const shortest=q=>topic(q).served===6?'get':topic(q).draft===6?'stage':'new'
  function play(q){
    const {served,draft}=topic(q)
    const action=q.decision
    const outcome={keep:5,get:served,stage:draft,new:6,other:5}[action]
    const steps={keep:0,get:1,stage:2,new:3,other:1}[action]
    const enough=outcome===6,least=action===shortest(q)
    const proof=q.cited.includes('A')&&q.cited.includes('tablet')
    const flip=q.turnover===topic(q).flip
    return {outcome,steps,enough,least,proof,flip,ok:least&&proof&&flip}
  }
  function quizReport(q){
    if(!q.checked)return ''
    if(!q.decision||!q.turnover||q.cited.length!==2)return '请先引两行记录，再选处理方法和会推翻原办法的更正。'
    const r=play(q)
    const after=r.outcome?'平板拿到'+scoreTitle[r.outcome]+'。':'这一次取件夹没交出文件。平板仍留第 5 版。'
    const act=r.least?'这一步安排合适。':r.enough?'版本对了。对照甲的实物记录，哪一步可以省？':'这次没把签单指定的顺序交到平板上。'
    const proof=r.proof?'两行留下。能对照手里的工作材料和已经交出去的副本。':
      q.cited.includes('log')?'助手复述了什么，能证明哪份 PDF 已经写进哪个位置吗？':
      !q.cited.includes('tablet')?'你引用了工作区里的记录。哪一行能证明指挥眼前实际看到的曲序？':'已知平板上的版本。还缺哪一处实物记录，才能决定要不要重排？'
    const flip=r.flip?'这份更正确实会改变最少步骤。':q.round===0?'这项更正会改变今天能取到的东西吗？':q.round===1?'这份更正改变了实际能拿来交的稿件吗？':'这条变化能减少从签单到平板的步骤吗？'
    return `<strong>${r.ok?'可以交代清楚这次换稿了。':'再核一下这份交接。'}</strong>
      <p>你的做法共 ${r.steps} 步。${after}${act}</p><p>${proof}</p><p>${flip}</p>
      ${r.ok?q.round<2?primary('flip','接受这条更正，再处理一次'):'<p>若真的撤回第 6 版，平板已有的第 5 版才重新符合要求。先核对新签单，再决定是否保留。这里做的是几种假设，平板上没有发生真实写入。</p>':textBtn('again','回看四行记录')}`
  }
  const choices=(key,title,list,selected)=>`<fieldset class="lo3-radios"><legend>${title}</legend>
    ${Object.entries(list).map(([k,v])=>`<label><input type="radio" name="lo3-${key}" value="${k}"${k===selected?' checked':''}><span>${v}</span></label>`).join('')}
  </fieldset>`
  function quizControls(q){
    const row=topic(q)
    return `<div class="lo3-heading" tabindex="-1" data-lo3-problem>
        <b>${['彩排前 · 第一次查件','收到第一条更正','再核一次工作稿'][q.round]}</b>
        <p>${q.round?'刚收到更正，'+topic({...q,round:q.round-1}).changes[topic({...q,round:q.round-1}).flip]+'。':'指挥已签第 6 版。'}平板上要按《归潮》《渡口》的顺序收尾。</p>
      </div>
      <div class="lo3-records" role="group" aria-label="选两条实物证据">
        ${Object.entries(evidence(q)).map(([k,[n,t]])=>`<button type="button" data-lo3="cite-${k}" class="lo3-cite" aria-pressed="${q.cited.includes(k)}"><strong>${n}</strong><span>${t}</span><small>${q.cited.includes(k)?'已引':'引用'}</small></button>`).join('')}
      </div>
      ${live('cite-note')}
      ${choices('decision','怎样让平板拿到签定的曲序，步骤最少？',actionLabels,q.decision)}
      ${choices('turnover','另收到哪一条更正时，最少步骤会变？',row.changes,q.turnover)}
      ${primary('score-check','试一遍并核对依据')}
      ${status('score-out')}
      ${q.passed.length?fold('archive','查看更正前的判断',q.passed.map(p=>`<p><b>${p.version}</b>　${p.fact}<br>${p.action}。随后收到更正，${p.change}。</p>`).join('')):''}`
  }
  function scoreStory(){
    return `<section id="lo3-score">
      <h2>合唱团就要彩排，还用重做曲序单吗？</h2>
      <p>合唱团要把四首歌的曲序单交到指挥的平板上。甲负责按签单排 PDF，乙只留上次的版本。两个容器内约定的取件文件同名。请找出最省事的补救办法。每次都从下方原记录出发，只有收到更正才改原记录。</p>
      <p>引用两行，一行证明平板<strong>实际收到什么</strong>，另一行证明<strong>能否省去重排或放稿</strong>。重排、放进取件夹、取到平板各算一步。工作稿不能直接送到平板。</p>
      <div class="lo3-sim"><div data-lo3-quiz>${quizControls(blankQuiz())}</div>${back('score','回到第一次查件')}</div>
      <p class="ft-note">合唱团与曲目为虚构。每次试交完成后回到题面，不保留那次模拟写入。改动任意一项，可带着另外两项复试。</p>
      <p>下一次助手说“已经做好”，可以请接手的人只看他能拿到的那份，读出一个改过的细节。答不出来，就沿着这份副本往回找，看看从哪一步起，两人手里的已经是不同版本。</p>
      <p class="ft-source">${here('s4','怎样设计审阅')}　${here('s8','再看原文证据题')}　${here('s9-4','回到最初的问题')}　${chapter(0,2,4,'全景 §2.4 · 上下文')}</p>
    </section>`
  }

  function mount(host){
    const one=sel=>host.querySelector(sel)
    const field=k=>one('[name="lo3-'+k+'"]')
    const part=k=>one('[data-lo3-'+k+']')
    const button=k=>one('[data-lo3="'+k+'"]')
    const note=(k,t)=>{part(k).textContent=t}
    const paint=(k,html)=>{part(k).innerHTML=html}
    const land=(el,block='center')=>{
      el.focus({preventScroll:true})
      el.scrollIntoView({block})
    }
    const initial={desk:initialDesk,window:freshWindow,skill:freshChoice,score:blankQuiz}
    const states={},history={}
    for(const k of Object.keys(initial)){states[k]=initial[k]();history[k]=[]}
    function remember(k){
      history[k].push(copy(states[k]))
      button(k+'-undo').disabled=false
    }
    function sync(keys,s){
      for(const key of keys){
        const el=field(key)
        if(el.type==='checkbox')el.checked=s[key]
        else if(el.value!==s[key])el.value=s[key]
      }
    }
    const showDesk=()=>{
      const s=states.desk
      const fieldTurn=field('turn')
      const old=fieldTurn.querySelector('option[value="carry"]')
      if(s.imported&&!old)fieldTurn.insertAdjacentHTML('beforeend',options({carry:'采用下节的交接副本'},''))
      else if(!s.imported)old?.remove()
      sync(['turn','space','obs','office','extra'],s)
      paint('desk-state',deskState(s))
      paint('viewer',displayFile(s))
      paint('trail',deskLog(s)||'<li>尚未操作。第一班把图 1 留在 A 的取件夹。</li>')
      paint('desk-out',s.heading&&!s.fetchResult?'<strong>'+s.heading+'</strong>　'+s.message:'')
      paint('fetch-out',s.fetchResult?'<strong>'+s.heading+'</strong>　'+s.message+'<div>'+textBtn('desk-top','回到图桌')+'</div>':'')
      note('desk-note','')
    }
    const showWindow=()=>{
      const w=states.window
      sync(['early','method','memory','when','rule'],w)
      paint('source',sources(w))
      paint('window-out',reveal(w))
      paint('last-window',w.last?'<div class="lo3-prior"><b>上次推演</b>　'+w.last.label+'。<br>上次估计在'+w.last.guess+'。'+
        (w.last.ruleOK&&w.last.timeOK?'与上次记录相符。':'上次仍有待核的地方。')+'</div>':'')
      note('window-note','')
    }
    const showChoice=()=>{
      const s=states.skill
      sync(['place','edge','shared','named'],s)
      field('edge').disabled=s.place==='omit'
      part('fourth').hidden=part('explicit').hidden=!s.more
      button('unseal').hidden=s.more
      paint('descriptions',choiceDescription(s))
      paint('skill-out',reportSkill(s))
      let prev=''
      if(s.prior){
        const p=s.prior,t=s.current
        prev='<div class="lo3-prior"><b>上次分信</b>　'+p.stamp+'。<br>'+signatures(p)
        if(t&&t.rows.length===p.rows.length){
          const changed=t.rows.filter((r,i)=>r.path.join()!==p.rows[i].path.join())
          prev+='<br>'+(changed.length?changed.map(r=>r.id+'原来走“'+p.rows.find(i=>i.id===r.id).path.map(k=>tasks[k]).join(' → ')+'”').join('，')+'。':'各封信走的路线没变。')+
            (t.copies!==p.copies?'图样阅读次数从 '+p.copies+' 变成 '+t.copies+'。':'')
        }else if(t)prev+='<br>这次多了丁信，比较前请先看两次共有的来信。'
        prev+='</div>'
      }
      paint('prior-skill',prev)
      note('skill-note','')
    }
    function showScore(){
      paint('quiz',quizControls(states.score))
      paint('score-out',quizReport(states.score))
    }
    function restore(k,undo){
      if(undo&&!history[k].length)return
      if(undo)states[k]=history[k].pop()
      else{
        history[k].length=0
        states[k]=initial[k]()
        const root=one('#'+({desk:'experiment',window:'lo3-window',skill:'lo3-choice',score:'lo3-score'})[k])
        root.querySelectorAll('details[open]').forEach(n=>{n.open=false})
      }
      button(k+'-undo').disabled=history[k].length===0
      const msg=undo?'已撤销上一步。':'本节已恢复初始状态。'
      if(k==='desk'){
        showDesk()
        note('desk-note',msg+briefing(states.desk)+'。容器 '+states.desk.space+'。')
        land(field('turn'))
      }else if(k==='window'){
        showWindow()
        note('window-note',msg)
        land(field('method'))
      }else if(k==='skill'){
        showChoice()
        note('skill-note',msg)
        land(field('place'))
      }else{
        showScore()
        note('cite-note',msg)
        land(part('problem'))
      }
    }
    function deskAction(key){
      const s=states.desk
      if(key==='desk-top'){land(field('turn'));return}
      remember('desk')
      if(key==='carry'){
        const run=states.window.view
        s.turn='carry'
        s.added=false
        s.imported={rule:run.rule,label:run.label}
        s.heading='已接到这次推演的副本'
        s.message=run.label+'。'+briefing(s)+'。容器 '+s.space+' 和已取的图保持原样。'
        s.trail.push({head:s.heading,from:run.label,description:briefing(s),end:'只换对话，保留容器 '+s.space+'。'})
      }else useDesk(s,key)
      s.fetchResult=key==='fetch'
      showDesk()
      land(part(s.fetchResult?'fetch-out':'desk-out'))
    }
    function choiceAction(key){
      const s=states.skill
      remember('skill')
      if(s.current)s.prior=s.current
      if(key==='unseal'){
        s.more=true
        s.current=null
        showChoice()
        note('skill-note','丁信到了。保留前三封，重新分一次。')
        part('fourth').tabIndex=-1
        land(part('fourth'))
      }else{
        s.current=skillTrace(s)
        showChoice()
        land(part('skill-out').firstElementChild,'start')
      }
    }
    function scoreAction(key){
      const q=states.score
      if(key==='again'){land(part('problem'));return}
      if(key.startsWith('cite-')){
        const id=key.slice(5),chosen=q.cited.includes(id)
        if(!chosen&&q.cited.length===2){
          note('cite-note','已引用两行。先撤下一条再换。')
          return
        }
        remember('score')
        q.cited=chosen?q.cited.filter(v=>v!==id):[...q.cited,id]
        button(key).setAttribute('aria-pressed',String(!chosen))
        button(key).querySelector('small').textContent=chosen?'引用':'已引'
        q.checked=false
        paint('score-out','')
        note('cite-note',q.cited.length?'已引 '+q.cited.map(n=>evidence(q)[n][0]).join('、')+'。':'尚未引证。')
      }else if(key==='score-check'){
        if(!q.checked){remember('score');q.checked=true}
        paint('score-out',quizReport(q))
        land(part('score-out'))
      }else if(key==='flip'&&q.round<2&&q.checked&&play(q).ok){
        remember('score')
        const next=blankQuiz(q.round+1)
        next.passed=[...q.passed,{version:'第 '+(q.round+1)+' 次',fact:evidence(q).A[1]+' 平板收到乙的第 5 版。',action:actionLabels[q.decision],change:topic(q).changes[q.turnover]}]
        states.score=next
        showScore()
        land(part('problem'))
      }
    }
    host.addEventListener('click',e=>{
      const el=e.target.closest('button[data-lo3]')
      if(!el||el.disabled||el.closest('[hidden]'))return
      const key=el.dataset.lo3
      const step=/^(desk|window|skill|score)-(undo|reset)$/.exec(key)
      if(step){restore(step[1],step[2]==='undo');return}
      if(el.closest('#experiment')||key==='carry'){deskAction(key);return}
      if(key==='predict'){land(field('when'));return}
      if(key==='test-window'){
        const w=states.window
        if(!w.rule||!w.when){
          note('window-note','请先估计时点和交班时的做法。')
          land(field(w.when?'rule':'when'))
          return
        }
        if(!w.view){
          remember('window')
          w.view=simulate(w)
          showWindow()
        }
        land(part('window-out').firstElementChild,'start')
      }else if(el.closest('#lo3-choice'))choiceAction(key)
      else if(el.closest('#lo3-score'))scoreAction(key)
    })
    host.addEventListener('change',e=>{
      const el=e.target
      if(!el.name?.startsWith('lo3-')||el.disabled||el.closest('[hidden]')||(el.type==='radio'&&!el.checked))return
      const k=el.name.slice(4)
      const value=el.type==='checkbox'?el.checked:el.value
      const area=el.closest('#experiment')?'desk':el.closest('#lo3-window')?'window':el.closest('#lo3-choice')?'skill':'score'
      const s=states[area]
      if(s[k]===value)return
      remember(area)
      s[k]=value
      if(area==='desk'){
        if(k==='turn')s.added=false
        s.heading=s.message=''
        s.fetchResult=false
        showDesk()
        if(k==='turn'||k==='space')note('desk-note',briefing(s)+'。容器 '+s.space+' 的取件夹'+(s[s.space].served?'里是'+inTray(s):'为空')+'。没有重新排图或取件。')
        else note('desk-note','仅更改申请范围，还没补查。')
      }else if(area==='window'){
        const plan=k!=='when'&&k!=='rule'
        if(plan){
          if(s.view)s.last=s.view
          s.when=s.rule=''
        }
        s.view=null
        showWindow()
        if(plan)note('window-note','已换条件。请为这次交接重新估计。')
      }else if(area==='skill'){
        if(s.current)s.prior=s.current
        s.current=null
        showChoice()
        note('skill-note','说明已改，尚未重新分信。')
      }else{
        s.checked=false
        paint('score-out','')
      }
    })
  }
  window.studyFeatures['OAI-03']={
    title:'图已经排好了，向导拿到的是哪一版？',menu,
    render(){return garden()+memoryStory()+skillStory()+readings()+scoreStory()},
    mount
  }
})()
