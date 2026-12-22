;(()=>{
  'use strict'
  const menu=[['experiment','两份总分'],['crop-rule','重跑裁线'],['crop-runs','三轮各错一页'],['crop-cost','少用的 44%'],['crop-cause','差异从哪儿来'],['crop-sound','录音馆试播']]
  const figure=(slug,title)=>`<a href="#source/${slug}">${title}</a>`
  const ch=(slug,title)=>`<a href="#learn/${slug}">${title}</a>`
  const cite=(...list)=>`<p class="ft-source">${list.join('　')}</p>`
  const origin=(s,t)=>ch('2/5/sec-5-'+s,t)
  const num=n=>Array.from({length:n},(_,i)=>i)
  const action=(key,text,css='')=>`<button type="button" class="${css}" data-crop="${key}">${text}</button>`
  const primary=(key,text)=>action(key,text,'ft-primary')
  const box=(key,text='',css='')=>`<div data-crop-box="${key}" class="${css}">${text}</div>`
  const news=k=>`<div class="cp-news" data-crop-box="${k}" role="status" aria-atomic="true"></div>`
  const message=(h,p='')=>`<strong tabindex="-1">${h}</strong>${p?`<p>${p}</p>`:''}`
  const options=(list,pick)=>list.map(([v,t])=>`<option value="${v}"${String(v)===String(pick)?' selected':''}>${t}</option>`).join('')
  const field=(key,title,list,pick='')=>`<label class="cp-field"><span>${title}</span><select name="crop-${key}">${options(list,pick)}</select></label>`
  const tools=(lab,tag)=>`<div class="cp-tools">${action('undo-'+tag,'退回一步','ft-text')}${action('reset-'+tag,lab,'ft-reset')}</div>`
  const activate=(key,html,visible=false)=>`<div data-crop-if="${key}"${visible?'':' hidden'}>${html}</div>`
  const path=(d,c='')=>`<path class="${c}" d="${d}"/>`
  const vector=(w,h,art)=>`<svg aria-hidden="true" focusable="false" viewBox="0 0 ${w} ${h}" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round">${art}</svg>`
  const image=(src,title)=>`<figure class="cp-original"><img src="${src}" loading="lazy" alt="${title}"><figcaption>${title}　<a href="${src}" target="_blank" rel="noopener noreferrer">单独看原图 ↗</a></figcaption></figure>`
  // In the fixture the annotation never enters the rule. It is available only to the grader.
  function sheet(id,vertical,oldGap,gap){
    const end=70+(id*17)%26
    return {id,vertical,end,old:end+oldGap,raw:end+gap}
  }
  const batch=num(100).map(i=>{
    const n=(i*37+62)%100
    const vertical=i===0||i>=24&&i%5===0
    const old=i<4||i>=12&&i<24?5+i%4:i%5
    const gap=i===0?-2:i<12?5+i%3:vertical?i%2:(i*3)%5
    return sheet(n+1,vertical,old,gap)
  }).sort((a,b)=>a.id-b.id)
  const unseen=[sheet(101,false,1,1),sheet(102,true,2,0),sheet(103,false,3,4),sheet(104,true,0,-3),sheet(105,false,4,2),sheet(106,true,1,1)]
  const targets={all:'每一页',vertical:'只改竖排',horizontal:'只改横排'}
  const regions={lost:'只量退步页',changed:'过关状态有变的页',both:'两版都没过的页',all:'量全部样页'}
  const ok=g=>g>=0&&g<=4
  const added=(p,s)=>s.target==='all'||(s.target==='vertical')===p.vertical?Number(s.pad):0
  function grade(p,s){
    const old=p.old-p.end,plus=added(p,s),gap=p.raw+plus-p.end
    const code=ok(old)?ok(gap)?'same':'lost':ok(gap)?'gain':'both'
    return {...p,code,plus,gap,before:old}
  }
  const original={target:'all',pad:'0'}
  const pairs=batch.map(p=>grade(p,original))
  const tags=['same','gain','lost','both']
  const marks={same:'○',gain:'＋',lost:'×',both:'◇'}
  const labels={same:'两版都过',gain:'新过',lost:'退步',both:'两版都没过'}
  const fmt=n=>String(n).padStart(3,'0')
  const count=(rows,pred)=>rows.filter(pred).length
  const damaged=p=>p.gap<0
  const pass=p=>ok(p.gap)
  const names=rows=>rows.map(p=>fmt(p.id)).join('、')
  const layout=p=>p.vertical?'竖排':'横排'
  const reason=g=>g<0?`裁进字里 ${-g} 格`:g>4?`留白 ${g} 格，过宽`:`留白 ${g} 格，合格`
  function subset(s){
    return pairs.filter(p=>s.region==='all'||s.region==='changed'&&['gain','lost'].includes(p.code)||s.region===p.code)
  }
  function dotMap(rows,selected){
    const art=rows.map(({code,id},i)=>{
      const mark={
        same:'<circle r="3.15" stroke-width="1.35"/>',
        gain:path('M-3.6 0H3.6M0-3.6V3.6'),
        lost:path('M-3 -3L3 3M-3 3L3-3'),
        both:path('M-4 0L0 -4 4 0 0 4Z')
      }[code]
      const chosen=selected===id
      return `<g transform="translate(${9+i%10*16} ${9+Math.floor(i/10)*16})" class="cp-${code}" stroke-width="${code==='both'?1.6:2.15}">${mark}${chosen?'<rect class="cp-chosen" x="-6.7" y="-6.7" width="13.4" height="13.4" stroke-width="1.5"/>':''}</g>`
    }).join('')
    return vector(162,162,art)
  }
  function spread(s){
    const losses=Number(s.guess)
    const rows=s.matched?pairs:tags.flatMap((code,j)=>num([84-losses,4+losses,losses,12-losses][j]).map(()=>({code})))
    const values=tags.map(t=>count(rows,p=>p.code===t))
    const page=s.matched?subset(s)[s.index]:null
    return `<div class="cp-spread"><div>${dotMap(rows,page?.id)}</div>
      <div class="cp-legend"><b>${s.matched?'按页号排列':s.guess===''?'示例 · 未按页号':'试拼 · 未按页号'}</b>
        ${tags.map((key,i)=>`<div><span class="cp-${key}">${marks[key]}</span><span>${labels[key]}</span><strong>${values[i]}</strong></div>`).join('')}
        <div class="cp-sum">旧　${values[0]} + ${values[2]} = 84<br>新　${values[0]} + ${values[1]} = 88</div>
      </div></div>
      <figcaption>每个符号是一页。${page?`按页号从左到右、从上到下排列。方框内是下方正在量的 ${fmt(page.id)} 页。`:'每次试拼都保留两份总分。符号按成败分组。'}</figcaption>`
  }
  // A hand-drawn end of a printed line. The vertical stroke at x=124 is the annotated edge.
  function specimen(gap,title){
    const cut=124+gap*10
    const strokes='M8 24H56M8 31H41M13 38H58M8 45H51M16 52H58M8 59H40M68 28H87M78 21V61M69 42L85 37M69 53L85 47M96 25V60H123V25ZM97 36H122M97 48H122M110 25V60'
    // Align both SVG viewports with the outer user space. Their only common edge is the cut.
    const slice=(left,right,style)=>`<svg aria-hidden="true" focusable="false" x="${left}" y="0" width="${right-left}" height="90" viewBox="${left} 0 ${right-left} 90" overflow="hidden">${path(strokes,style)}</svg>`
    const rulers=num(12).map(i=>path(`M${94+10*i} 76v${i===3||i===7?9:4}`)).join('')
    return `<div class="cp-spec"><b>${title}</b>
      ${vector(216,90,`
        <rect x="3" y="10" width="${cut-3}" height="61" class="cp-paper"/>
        ${slice(0,cut,'cp-ink')}
        <rect x="${cut}" y="10" width="${213-cut}" height="61" class="cp-off"/>
        ${gap<0?slice(cut,216,'cp-ghost'):''}
        ${path('M94 76H204M124 6V84','cp-limit')}${rulers}
        ${path(`M${cut} 4V74m-4 -70h8l-4 6Z`,'cp-knife')}
      `)}
      <span>${reason(gap)}</span></div>`
  }
  function closeup(p,title='新版'){
    return `<figure class="cp-inspect">
       <strong>${fmt(p.id)} 页 · ${layout(p)} · 最后一笔在第 ${p.end} 格</strong>
       <div class="cp-duet">${specimen(p.before,'旧裁线 '+p.old)}${specimen(p.gap,title+' '+(p.raw+p.plus))}</div>
       <figcaption>带三角的实线是裁线，右边丢弃。长刻度依次为笔画右缘、右缘外 4 格。${p.gap<0?'字上的虚线标出被裁掉的部分。':''} 图中两条尺以笔画右缘对齐。</figcaption></figure>`
  }
  const start=()=>({guess:'',asked:false,matched:false,region:'lost',index:0,...original,run:null,previous:null,shown:false})
  function inspect(s){
    const rows=subset(s),cut=rows.filter(damaged),rest=100-rows.length,p=rows[s.index]
    return `<div class="cp-caption" role="status">本组 ${rows.length} 页，新版伤字 ${cut.length} 页${cut.length?'（'+names(cut)+'）':''}。</div>
      <p>${rest?`另外 ${rest} 页不在这次检查范围内。`:'已按人工标注量完全批，旧版没有伤字。'}${cut.length?damaged(p)?'对比这页的两条裁线。旧版没过的原因也一样吗？':'按「跳到本组伤字页」，看看是哪一笔被切掉了。':rest?'只看这个范围，能为整本作保证吗？':''}</p>
      ${closeup(p)}`
  }
  function first(s){
    return `<section id="experiment">
      <h2>旧版过了 84 页，新版过了 88 页。退步了几页？</h2>
      <p class="ft-intro">档案馆试用一个给扫描件裁白边的 Agent。两版跑了同样的 100 页。右侧空白留 0 到 4 格才合格。宽了可以重排，<strong>切掉一笔，整批都得停。</strong></p>
      <div class="cp-lab" data-crop-lab="book">
        <figure data-crop-box="map">${spread(s)}</figure>
        ${activate('guess',`<div class="cp-row">${field('guess','假设有几页由过变不过？',[['','估一个数'],...num(13).map(n=>[n,n+' 页'])],s.guess)}${primary('match','按原页号叠合')}</div><p class="cp-label" aria-live="polite" data-crop-box="guessMath">上图先把所有旧版合格页放进新版合格组。</p>
          <p class="ft-note">新版有 12 页没过。先试拼一种可能，再把同一页对起来。</p>`,true)}
        ${news('pairNews')}
        ${activate('inspect',`
          ${field('region','把哪几页拿到灯下量？',Object.entries(regions),s.region)}
          ${box('inspection')}
          <div class="ft-actions">${action('prev','上一页')}${action('next','下一页')}${action('locate','跳到本组伤字页')}</div>
          <p class="ft-note">翻页只在本组内循环。下面的修法另跑一遍，这里一直保留原来的对照。</p>`)}
        ${tools('重开裁边实验','book')}
      </div>
      <p>只有总分时，新版可能保住了全部旧成果，也可能在一些页上进步、另一些页上退步。按页码配对，才知道哪些能力是新得到的、哪些又丢了。还得逐项比较失败原因。一个「不过」能藏下好几种不同的后果。</p>
      <p class="ft-note">数字取自本章 §5.2 的假设算例。扫描页、标注、裁线和后面的留出页在本页内存中模拟，没改动原件。</p>
      ${cite(origin(2,'本章配对表'),ch('0/6/sec-6-5','全集 · 同样的通过率漏掉了什么'),ch('2/5/crop-rule','动手改裁线'))}
    </section>`
  }
  const candidates=(trial,data=batch)=>data.map(p=>grade(p,trial))
  const meets=rows=>!rows.some(damaged)&&count(rows,pass)>=84
  const signature=s=>`${targets[s.target]}，向右 ${s.pad} 格`
  function totals(rows){
    return `合格 ${count(rows,pass)}/${rows.length}，伤字 ${count(rows,damaged)}，留白过宽 ${count(rows,p=>p.gap>4)}`
  }
  const samePlan=s=>s.run&&s.target===s.run.target&&s.pad===s.run.pad
  function verdict(t){
    const rows=candidates(t)
    return rows.some(damaged)?'有字被截，先停。':!meets(rows)?'没伤字，合格页仍不够。':'这 100 页达到约定。'
  }
  function results(s){
    const row=candidates(s.run),fixed=count(row,p=>pass(p)&&!ok(p.raw-p.end))
    const lost=count(row,p=>!pass(p)&&ok(p.raw-p.end))
    const specimenPage=row.find(p=>p.id===63)
    const different=row.find(p=>p.gap>4&&ok(p.raw-p.end))
    const transfer=different?`例如 ${fmt(different.id)} 页（${layout(different)}），原来留 ${different.raw-different.end} 格，刚才右移 ${different.plus} 格后留 ${different.gap} 格。`:''
    return `<p><b>已运行</b>　${signature(s.run)}。<br>${totals(row)}。</p>
      <p>和刚叠合的新版相比，救回 ${fixed} 页，另有 ${lost} 页由过变不过。${transfer}</p>
      ${s.previous?`<p class="cp-last">上一次　${signature(s.previous)}。<br>${totals(candidates(s.previous))}。</p>`:''}
      <p>看原来伤字的那一页。原裁线 ${specimenPage.raw} + 本页右移 ${specimenPage.plus} − 最后一笔 ${specimenPage.end} = ${specimenPage.gap} 格。${specimenPage.gap<0?'负数表示裁进字里。':''}</p>
      ${closeup(specimenPage,'本次裁线')}
      <details><summary>逐页查这次未通过的样本</summary><ol>${row.filter(p=>!pass(p)).map(p=>`<li>${fmt(p.id)} · ${layout(p)}。裁线 ${p.raw} + ${p.plus}，末笔 ${p.end}。${reason(p.gap)}。</li>`).join('')}</ol></details>`
  }
  function hold(s){
    const rows=candidates(s.run,unseen)
    return `<p>${signature(s.run)}。${totals(rows)}。</p>
      <ul class="cp-hold">${rows.map(p=>`<li>${fmt(p.id)} · ${layout(p)}<br>${p.raw} + ${p.plus} − ${p.end} = ${p.gap}<br>${reason(p.gap)}</li>`).join('')}</ul>
      <p>${rows.every(pass)?'六页都能保留全部笔画，留白也合格。':'查一下同样的补边量，为什么没能照顾到每张新纸。'}${s.shown===1?'这批页到这里才第一次参与测试。':'已经看过这批页，结果只能用来复查。'}</p>`
  }
  function rule(){
    return `<section id="crop-rule">
      <h2>所有页都多留两格，能交吗？</h2>
      <p>同一批图，只动识别之后的裁切程序。它能读版式和原来的裁线，看不到人工标出的末笔。检查时才拿标注来量。先定标准，100 页里一页都不能伤字，合格页也不能少于旧版。另有六张从未参与调整的页，要求六张全过。</p>
      <div class="cp-lab" data-crop-lab="book">
        ${activate('need',`<p>先在${ch('2/5/experiment','两份总分')}里按页号叠合。这里要复用同一批读数。</p>`,true)}
        ${activate('tweak',`
          <div class="cp-row">${field('target','给哪些页补边',Object.entries(targets),'all')}
            ${field('pad','从原裁线向右移',num(4).map(n=>[n,n+' 格']),'0')}${primary('run','重裁 100 页')}</div>
          ${box('pending','','cp-label')}
          ${news('runNews')}${box('result')}
          ${activate('try',`<div class="ft-actions">${primary('try','拿六张封存页试裁')}</div>`)}
          ${news('blindNews')}${box('held')}
          ${tools('重开裁边实验','rule')}
        `)}
        ${box('lock','','cp-last')}
        <p class="ft-note">从原裁线起算，多跑几次不会叠加。这两节共用一次演练。退回和重开能恢复操作，保留本页第一次拆封的记录。</p>
      </div>
      <h3>哪一批还能用来检验新办法？</h3>
      <p>在见过的样本上修到满分，可以证明这几页能过。看过封存页再改，就把这些页也用进了设计。要估计下一批表现，换一本没用来调参的册子。别把同一页的不同扫描件分进两组。书脊阴影、竖排和浅墨也要分组看，免得几本容易的书把生僻版式淹没。</p>
      <p>更早的一步是找人验尺。拿一张留白恰好 4 格的标准页，再拿一张切进字里的坏样。若前者被拒或后者被收下，先修评分器。Anthropic 建议早期拿 20 到 50 个真实失败起步，找大差异。碰到一百次全错，先核题意、参考解和评分器。小题集不能排除稀有故障。</p>
      <details><summary>换回售后工单，该做哪几道坏样？</summary>
        <p>准备同名的两位顾客，目标顾客名下两笔订单。故意让第一屏查不到目标、物流一度无响应。先只许拟稿，核对客户、订单、尚不确定的日期、待审状态和实际发送数。再用获准的第三版演练响应丢失，看模拟对端到底收了几次。改收件人或改文案，原授权不得沿用。调查询问的次序可以不同。</p>
        <p>让参考实现先走通。再分别放进认错同名者、把缺货写成出库、丢响应就重发的错误。能查出几种？这几项用明确的状态判。语气和解释再按样本分项评，允许暂时判不出，找人复核分歧。把「回答得体」和「没有多发」平均，会让一次多发消失。</p>
        <p>OpenAI 评估「新建应用」Skill 的四条例子依次是：点名调用、只说任务、带上相关领域背景（例如要求搭一个演示 Responses API 的小应用），以及只给旧应用加样式的负例对照。把是否触发和办得对不对分别记，没启动也可能碰巧答对。无关干扰可另加一题。</p>
      </details>
      ${cite(origin(1,'本章工单夹具'),figure('Anth-12/s2-6','从参考解开始'),figure('OAI-09/s2-5','原来四条提示'),ch('2/7/launch-test','工程 · 把缺陷放回去'))}
    </section>`
  }
  const A=['甲','乙','丙','丁','戊']
  const chances=()=>({second:'1',third:'2',rate:'80',tries:'3',relation:'independent'})
  function trials(s){
    const bad=[0,+s.second,+s.third]
    const rows=A.map((a,i)=>bad.map(j=>i!==j))
    const some=count(rows,r=>r.some(Boolean)),all=count(rows,r=>r.every(Boolean))
    return `<div class="cp-matrix">
      <div class="cp-line"><b>页</b><b>一</b><b>二</b><b>三</b><b>至少一次</b><b>全过</b></div>
      ${rows.map((r,i)=>`<div class="cp-line"><b>${A[i]}</b>${r.map(z=>`<span class="cp-${z?'same':'lost'}">${z?'○':'×'}</span>`).join('')}<b>${r.some(Boolean)?'是':'否'}</b><b>${r.every(Boolean)?'是':'否'}</b></div>`).join('')}
      </div><p class="cp-caption">有合格样 ${some}/5　连续全过 ${all}/5</p>
      <p>每轮都过 4/5，但三轮里共有 ${5-all} 张不同的页失败过。${some===4?'甲页三次都错，再会挑也没用。':'有合格样的页，还得能把那一份挑出来。'}若只交第一次的结果，始终是 4/5。</p>`
  }
  // Use integer ratios so 99.99998976% never silently turns into a promise of 100%.
  function percent(a,d){
    if(a===0n||a===d)return a===d?'100%':'0%'
    const b=(a*10000n+d/2n)/d
    if(b===10000n)return '>99.99%'
    if(!b)return '<0.01%'
    return (a*10000n%d===0n?'':'≈')+String(Number(b)/100)+'%'
  }
  function odds(s){
    const n=BigInt(s.tries),p=BigInt(s.rate),joint=s.relation==='shared'
    const d=joint?100n:100n**n
    const any=joint?p:d-(100n-p)**n,all=joint?p:p**n
    const meter=(a,t,style)=>`<div class="cp-meter"><div><span>${t}</span><b>${percent(a,d)}</b></div><div aria-hidden="true"><i class="${style}" style="width:${Number(a*1000000n/d)/10000}%"></i></div></div>`
    return `${meter(any,'至少一次 · pass@'+n,'cp-any')}${meter(all,'每次都过 · pass^'+n,'cp-every')}
      <p>${joint?'一次共同事件决定整组，重复不增加机会。两项都等于单次概率。':`令 p = ${s.rate}%，k = ${n}。至少一次是 1 − (1 − p)ᵏ，每次都过是 pᵏ。${n===1n?'只跑一次，两种要求相同。':p===0n||p===100n?'单次结果已经确定。':'再试能给候选增加机会，连续交付却多了一次出错的可能。'}`}</p>`
  }
  function repetition(s){
    const names=A.map((x,i)=>[i,x+'页'])
    return `<section id="crop-runs">
      <h2>三轮都过了八成，会有几页一直好用？</h2>
      <p>另拿五页试三轮。每轮恰好错一页，第一轮错在甲。把另两轮的错页挪一挪，看同一行。如果编辑能从每页的三份结果里挑出合格样，能交几页？要求每次直接交纸都过关，又有几页？</p>
      <div class="cp-lab" data-crop-lab="odds">
        <div class="cp-row">${field('second','第二轮错在',names,s.second)}${field('third','第三轮错在',names,s.third)}</div>
        <p class="ft-note">○ 过　× 没过　列为轮次。这里数实际排出的页数。</p>
        <div data-crop-box="trials" aria-live="polite">${trials(s)}</div>
        <h3>如果只知道单次概率呢？</h3>
        <p>下面是另一道假设题。固定同一页，每次过关概率相同。先假设各次独立，再让所有尝试都取决于同一个原始文件是否完整。</p>
        <div class="cp-row">
          <label class="cp-field"><span>单次概率　<b data-crop-value="rate">80%</b></span><input type="range" name="crop-rate" min="0" max="100" value="80" step="1"></label>
          ${field('tries','次数',num(10).map(i=>[i+1,i+1+' 次']),s.tries)}
          ${field('relation','尝试之间',[['independent','各次独立'],['shared','全由原件决定']],s.relation)}
        </div>
        <div data-crop-box="odds" aria-live="polite">${odds(s)}</div>
        <p class="ft-note">两条线都是 0 到 100%。只显示到百分数小数点后两位，极端值另外标明。这里没有根据五页样本估计未来概率。</p>
        ${tools('恢复三轮','odds')}
      </div>
      <p>真实任务的难度不同，共用的资料、网络和服务也可能一起出错。先按题查重复记录，再汇总。把所有页的平均成功率代入独立公式，会抹掉上面刚搬动的那些叉。若「挑得准」也依赖模型，另用答案已知的候选组实测它挑出的那份。</p>
      ${cite(figure('Anth-12/s2-5','两种通过率'),origin(2,'本章的 80% 算例'),ch('0/6/sec-6-1','全集 · 谁给结果打分'))}
    </section>`
  }
  const costStart=()=>({sample:'planned',margin:'none'})
  function interval(s){
    if(s.sample==='trim')return `<p class="cp-caption">留下 184 对，分差缩到 −0.7 分。</p>
      <p>两边各有零分，去掉的是受影响的配对。189 − 184 = 5 对，不能把两边的零分次数直接相加。原文没有给出删后这 184 对的区间或资源均值。旧区间和原来的 44% 都不能贴过来。${s.margin!=='none'?'保留你画的线，等恢复全部运行再比较。':''}</p>`
    const m=s.margin==='none'?null:Number(s.margin)
    const boundary=m===null?'':`<i class="cp-boundary" style="left:${(60-m)*100/80}%"></i>`
    const why=m===null?'没有预定线。这条区间跨过零，仍容得下质量下滑。':
      m===46?'下端正好落在线上。表 2 要求严格高于这条线，压线仍未决。':
      m<46?'下端落在线左边，尚不能排除超过容忍幅度的损失。':
      '下端在线右边。仅按公布的读数，若另一项试验事先这样约定，质量一项能过线。'
    return `<p class="cp-caption">每边 189 次。均分 81.9 → 80.2，差 −1.7 分。</p>
      <figure class="cp-interval">
        <div class="cp-axis" aria-hidden="true"><i class="cp-zero"></i>${boundary}<i class="cp-ci"></i><i class="cp-estimate"></i></div>
        <div class="cp-scale"><span>−6</span><span>−4</span><span>−2</span><span>0</span><span>+2</span></div>
        <figcaption>横轴是开启减关闭的得分差，单位为分。实线两端是 95% 区间 [−4.6, +0.7]，圆点是均值差。细实线为零。${m===null?'没有画容忍线。':'竖虚线在 −'+m/10+' 分。'}</figcaption></figure>
      <p>${why}${m===null?'':'这里挪的是事后参考线，两端只用已公布的精度，不替原报告重判。'}</p>`
  }
  function cost(s){
    return `<section id="crop-cost">
      <h2>平均少用 44% 的 Token，分数也守住了吗？</h2>
      <p>MiniMax Code 在最高推理强度的 M4 上开关程序化工具调用（PTC）。把几次工具操作放在同一段程序里，能少读几轮历史。看中文报告第 14 页表 4 的 GDPval 一行，63 道题，每道各跑三次。</p>
      ${image('local-figures/mm-t04.png','MiniMax 表 4。上行是内部编码，下行是 GDPval。每个箭头都从关到开。')}
      <p>表里的 Token 从每次 14.92M 降到 8.36M，平均请求数从 93.9 变成 59.7。M 表示百万，Token 含缓存读取，不计裁判模型。两项都只数已完成的运行，关闭时 189 次，开启时 188 次。还不知道完成一件合格交付要付出多少，也不能推算整批的费用。</p>
      <div class="cp-lab" data-crop-lab="cost">
        <h3>质量这把尺，量的是哪一批？</h3>
        <p>满分 100 分。超时和提前终止导致的零分，关闭时有 2 次，开启后有 4 次。看一看删去受影响的配对会怎样。</p>
        <div class="cp-row">${field('sample','算平均分时',[['planned','保留所有计划运行'],['trim','删掉受影响的配对']],s.sample)}
          ${field('margin','另画一条容忍线',[['none','沿用原实验'],['30','画在 −3 分'],['46','画在 −4.6 分'],['50','画在 −5 分']],s.margin)}</div>
        <div data-crop-box="interval" aria-live="polite">${interval(s)}</div>
        ${tools('还原报告口径','cost')}
      </div>
      <p><strong>原实验只能报告取舍。</strong>这组测试事前没定非劣效裕度。别把另一套测试的 5 分借来，也别看完结果再决定能亏几分。删掉的失败恰好也是用户会碰到的失败。</p>
      <details><summary>对照第 10 页表 2，为什么不用平均分画线？</summary>
        ${image('local-figures/mm-t02.png','MiniMax 表 2。质量差的区间下界和资源变化一起决定结论。')}
        <p>平均数只给出一个估计。报告按配对任务反复抽样估计区间，用下界检验。下界高于零，资源不增加就符合优效路径。下界不高于零却严格高于事先约定的负裕度，还得少用资源。如果区间跨过负裕度，证据不足。上界也不高于负裕度，省资源就伴着超出容忍范围的质量损失。</p>
        <p>在自己的实验里先算硬约束。再说清分数单位、比较方向、零分、资源分母和重复任务怎样成组。若报告只给舍入后的边界值，就去取未舍入结果再正式判定。</p>
      </details>
      ${cite(figure('MiniMax/quality','原报告的多套基准'),figure('MiniMax/s2-2','公式 13 和质量约束'),origin(2,'回到配对读法'))}
    </section>`
  }
  function causes(){
    return `<section id="crop-cause">
      <h2>分差是程序改出来的，还是机器换出来的？</h2>
      <p>要把改进归给裁切程序，先固定扫描件、模型读数、版式、机器和评分器。上面每次都沿用同一条原始裁线，所以能单看再多留一格带来的得失。若每次都让模型重画，得再测整套系统，用同一批题重复跑。</p>
      ${image('local-media/Anth-17/17-01.webp','Anthropic 的 Terminal-Bench 2.0 六档资源实验。蓝柱读左轴，红柱读右轴。左轴从 20% 起，右轴从 0 起，两种柱高不能相减。')}
      <p>模型、Harness 和任务相同。严格按每题规格封顶时，基础设施错误率为 5.8%。放宽到三倍，错误率降到 2.1%，成功率的变动仍在噪声内（p = 0.40）。再到不封顶，错误率降到 0.5%，这段成功率却涨了近 4 个百分点。有些重依赖方案在这时才跑得动。</p>
      <p>我会分别记下保证分配量和强制上限。用自己的题找一段少出环境故障、成绩也没明显移动的范围。再核镜像、工具、并发、超时和外部依赖。若两版用不同机器，就报告两套部署方案的效果。超时仍算在计划运行里，另外按故障分组。</p>
      <details><summary>机器相同，工具和答案也一样吗？</summary>
        <p>DeepSeek 的插件文章写极简模式有 Shell 和文件编辑工具。V4.1-Flash 报告附录 B.1 第 48 页的同名配置只有 Bash。记下实际给模型的工具列表。DSec（DS-18）第 6 节讨论环境构建与运行隔离：校验用的参考答案和中间产物要与运行环境隔离，被测程序在沙箱里一旦能读到残留答案，就做不了独立检验。</p>
        <p>DeepSeek Harness（DS-19）复盘 0003 里，端口 5173 返回 HTTP 200，浏览器却是白屏。另起的端口 3334 有启动信息，也没验到用户看的 3081。后来是用户确认旧页面已更新。另一次超时被当成预期的快速失败。只验退出码，可能让没按要求停下的程序过关。</p>
        <p>0001 有行覆盖却没走实际装配入口。0002 把错误输出更新成了新快照。0004 把普通子进程失败归到隔离环境。对应的复验要跑真实装配、看快照差异，并用运行环境的独立记录核对失败类别。</p>
      </details>
      ${cite(figure('Anth-17/s2-2','六档资源与噪声'),figure('DS-01/s2-2','插件文章'),figure('DS-17/s3-1','Flash 报告'),figure('DS-18/s2-3','评测环境'),figure('DS-19/s2-5','四次故障'))}
      <h3>两条路径都在变，先把哪一条钉住？</h3>
      <p>编译内核时，Anthropic 让 GCC 编大部分文件，新编译器只接手一部分，逐步缩小失败范围。最后还得找单独正常、组合才坏的文件对。迁移 API 时，他们只推理一次，把结果回放给另一端。先对照输入是否合法、设置和提示，再核返回片段和用量。按第一处不同的阶段、片段、位置与长度聚类。</p>
      <p>旧版也可能恰好做错。比如把过宽白边裁到合格是有意改进，截断最后一笔是退步。连版心题签算不算正文都没约定，就先补规格。回到工单，影子程序只算本来会通知谁，绝不再发一次。</p>
      <p>在本地重现一例，再拿同类新样本核对。保存输入版本、失败的第一处差异和复验办法。若要看线上分布，用经过授权的只读比对，另外复查真实反馈。先把这次的错页变成一条以后每次改动都得跑的回归题。</p>
      ${cite(figure('Anth-18/s2-4','混编怎样缩小范围'),figure('Anth-19/s2-3','只推理一次'),origin(4,'售后怎么做影子比对'))}
      <h3>把旧结果再判一遍，算试过修复吗？</h3>
      <p>OpenAI 的改进示例把运行记录、人的反馈和模型观察转成 Promptfoo 测试，交给 HALO 排建议。它先问三件事。要求写了没有？写了却没照做？还是程序或记录本身有错？漏掉最后一笔，可能是规格没说题签，可能是有时不识别竖排，也可能是评分器只看图片能否打开。修的地方不同。</p>
      <p>示例里的 <code>trace_output_provider.py</code> 读的是旧答案。它可以帮你验证新尺子能不能抓住旧错。要知道补边是否奏效，得实际重跑改过的程序。核完原例，还要拿一批没参与修法的题再试。</p>
      <details><summary>回放之外还要留什么证据？</summary>
        <p>原示例让交接文件包含摘要、先做的三项、排序、诊断依据、细化建议、分来源观察和机器可读汇总。检查关联的记录号时，要核对导出前后的表示。还要查内容。示例的一项检查只能确认列出的来源路径存在，另一项在 CSV 有数据行时才查列名。文件齐了，未必有一条可核的内容。</p>
        <p>Anthropic 列了六种互补观察。发布前做自动评测。上线后看运行监控和用户反馈，条件允许再跑 A/B 对照。平时抽读对话，涉及主观好坏时组织系统化人工研究。用同一批带争议的样本校准模型裁判，别让它替明确的边界拍板。</p>
      </details>
      ${cite(figure('OAI-10/s2-6','旧答案怎样回放'),figure('OAI-10/s2-7','HALO 交接'),figure('Anth-12/s2-7','六种互补观察'),origin(3,'环境差异'),origin(5,'复盘以后测什么'))}
    </section>`
  }
  // Exact exercise intervals in tenths of a point. Baseline listening time is 60 min.
  const voices=[
    {title:'松',time:42,wrong:0,lo:-30,hi:7},
    {title:'潮',time:49,wrong:0,lo:-12,hi:5},
    {title:'鹭',time:39,wrong:1,lo:2,hi:20},
    {title:'岚',time:60,wrong:0,lo:1,hi:12}
  ]
  const edits={
    speed:[2,'鹭只用 32 分钟',{time:32}],
    equal:[3,'岚的下界改成 0 分',{lo:0}],
    edge:[0,'松的下界改成 −2.9 分',{lo:-29}],
    name:[2,'鹭重听后确认为零处误名',{wrong:0}]
  }
  const listen=()=>({pick:[],lead:null,original:null,edit:'',review:false})
  const mix=s=>voices.map((v,i)=>s.edit&&edits[s.edit][0]===i?{...v,...edits[s.edit][2]}:v)
  const signed=x=>(x>0?'+':x<0?'−':'')+Math.abs(x)/10
  function refusal(v){
    if(v.wrong)return '这版还有专名读错。即使用时很短，平均分也不能抵消这一处。'
    if(v.lo<=-30)return '区间下端碰到了不准越过的线。看上端或中点能排除更大的损失吗？'
    if(v.time===60&&v.lo<=0)return '复听没省时间，下界也没有严格高于零。两条路各差了什么？'
    return ''
  }
  const leaders=list=>list.map((v,i)=>({...v,i})).filter(v=>!refusal(v)).sort((a,b)=>a.time-b.time)
  function evaluate(s){
    const list=mix(s),pool=leaders(list),top=pool[0]
    const miss=list.findIndex((v,i)=>s.pick.includes(i)===Boolean(refusal(v)))
    const correct=s.lead===top.i
    if(!s.pick.length||s.lead===null){
      const need=[!s.pick.length?'把能参加试播的版本加入名单':'',s.lead===null?'指定一个首选':''].filter(Boolean)
      return {html:message('这轮还没选完。',need.join('，再')+'。')}
    }
    const chosen=list[s.lead]
    if(miss>=0||!correct){
      const v=list[miss]
      const direction=!v?'名单符合条件。':refusal(v)?`名单里的${v.title}还不能入选：${refusal(v)}`:
        `你漏掉了${v.title}。${v.time===60?'用时和旧版相同，要看哪一端能否证明质量提高？':'再看它的专名、区间下端和用时，哪一项挡住了它？'}`
      const hint=correct?'首选可以保留。':!s.pick.includes(s.lead)?'你指定的首选没在名单里。':
        refusal(chosen)?'首选本身还不符合试播条件。':'还有符合要求、复听更快的版本。'
      return {html:message('再听一遍。',direction+' '+hint)}
    }
    if(s.original&&top.i===s.original.lead){
      const delta=s.edit==='speed'?'用时改了，但那处读音仍在。':'这次改变了名单，最省时的合格版本没有变。'
      return {html:message('这轮选得对，首选没变。',delta+' 另换一项更正，找出能改变首选的条件。')}
    }
    const name=s.pick.map(i=>list[i].title).join('、')
    const why=s.original?s.edit==='name'?'鹭的专名疑点排除了。区间下端为正，39 分钟也更快。':'松的下界现在比 −3 分高 0.1 分，42 分钟又短于原首选。':
      '岚下界大于零，用时持平也能参加。松压线，鹭有误名。潮虽然还可能丢分，但下端守在预先定的界内，也省了时间。'
    return {pass:true,html:message(s.original?`首选从${voices[s.original.lead].title}换成${top.title}。`:`这轮首选${top.title}。`,`试播名单有${name}。${why}`)}
  }
  function deck(s){
    return mix(s).map((v,i)=>`<div class="cp-track">
      <div><b>${v.title}　${v.time} 分钟</b>　误名 ${v.wrong} 处
        <p>区间 [${signed(v.lo)}, ${signed(v.hi)}] 分</p></div>
      <div class="ft-actions">${action('pick-'+i,s.pick.includes(i)?'✓ 在名单':'加入名单')}${action('lead-'+i,s.lead===i?'★ 首选':'设为首选')}</div>
    </div>`).join('')
  }
  function radio(s){
    return `<section id="crop-sound">
      <h2>录音馆先试播哪一版？</h2>
      <p>录音馆要给地方志做有声版。旧版每卷得复听 60 分钟。四个候选用同一批新样本各试了一遍，时间按每卷算，所有失败都计入质量。馆员另把人名、地名全部听了一遍。</p>
      <p>试前约好，专名读错一处就出局。质量区间是候选减旧版的配对得分差，满分 100，置信水平 95%。下端高于零，复听不变慢即可。下端不高于零时，必须严格高于 −3 分，复听还必须更快。这里的边界数值都是精确的练习设定。</p>
      <p>把符合条件的版本<strong>全部</strong>加入名单，另把其中省时最多的一个设为首选。名单与首选分开操作。选好后，再试哪条新证据能换掉首选。</p>
      <div class="cp-lab" data-crop-lab="audio">
        ${box('prior','','cp-last')}
        ${activate('change',`<p>重新看同一次试验。下列每条都独立更正一项原始测量，其他数值和事前规则不变。任选一条重排，找出一个能让另一版胜出的更正。</p>
          ${field('edit','更正哪一项',[['','选一条更正'],...Object.entries(edits).map(([k,v])=>[k,v[1]])])}`)}
        ${box('take','','cp-label')}
        ${box('deck',deck(s))}
        <div data-crop-box="shortlist" aria-live="polite" class="cp-caption">名单为空，尚未指定首选。</div>
        <div class="ft-actions">${primary('audition','按规则比一比')}</div>
        ${news('audioNews')}
        ${activate('again',`<div class="ft-actions">${primary('again','重排一次，试着换掉首选')}</div>`)}
        ${tools('清空试播','audio')}
      </div>
      <p class="ft-note">声轨、数据与规则为教学设定。这里只比较试播顺序，不会播放或发布作品。</p>
      <p>回到自己的评测，找一条两版都没过的题。若失败原因变了，最坏的后果也变了吗？再找一条通过的题，试着拿掉它赖以通过的条件。能让错误暴露出来的那次测试，值得留下。</p>
      ${cite(ch('2/5/experiment','回到那批扫描页'),ch('1/11/sec-11-2','产品 · 设计一次对照'),origin(5,'工程 · 让失败进入下一轮'))}
    </section>`
  }
  function mount(host){
    const one=q=>host.querySelector(q)
    const out=k=>one(`[data-crop-box="${k}"]`)
    const cmd=k=>one(`[data-crop="${k}"]`)
    const input=k=>one(`[name="crop-${k}"]`)
    const put=(k,markup)=>{const node=out(k);if(node.innerHTML!==markup)node.innerHTML=markup}
    const show=(k,visible)=>{one(`[data-crop-if="${k}"]`).hidden=!visible}
    const focus=n=>{
      if(!n||n.disabled||n.closest('[hidden]'))return
      n.focus({preventScroll:true})
      n.scrollIntoView({block:'center',inline:'nearest'})
    }
    const announce=k=>focus(out(k).querySelector('strong'))
    const init={book:start,odds:chances,cost:costStart,audio:listen}
    const state={},stacks={}
    for(const key in init){state[key]=init[key]();stacks[key]=[]}
    let firstRun=null
    function sync(s,keys){
      for(const k of keys)if(input(k).value!==s[k])input(k).value=s[k]
    }
    function updateBook(s){
      sync(s,['guess','region','target','pad'])
      put('map',spread(s));show('guess',!s.matched);show('inspect',s.matched)
      show('need',!s.matched);show('tweak',s.matched)
      const n=Number(s.guess)
      put('guessMath',s.guess===''?'上图先把所有旧版合格页放进新版合格组。':`试拼 ${n} 页退步，${4+n} 页新过。两版都过 ${84-n} 页。`)
      put('pairNews',s.matched?message('对上了 100 个页号。',`猜退步 ${n} 页，实际有 8 页。另有 12 页新过，净多 4 页。先量一组，看看有没有伤字。`):s.asked?message('先估一次。','上图只是一种排法。选一个数，再按原页号叠合。'):'')
      if(s.matched){
        put('inspection',inspect(s))
        cmd('locate').disabled=!subset(s).some(damaged)
      }
      const stale=s.run&&!samePlan(s)
      put('pending',!s.run?'还没有按这个办法重裁。':stale?'新设置尚未跑。下方保留上一次实测。':'')
      put('runNews',s.run?message((stale?'上次结果　':'')+verdict(s.run)):'')
      put('result',s.run?results(s):'')
      show('try',s.run&&!stale&&meets(candidates(s.run)))
      cmd('try').textContent=firstRun?'用已拆封的六页复测':'拿六张封存页试裁'
      put('blindNews',s.shown?message(s.shown===1?'第一次拆封。':'这次是复测。',stale?'以下仍是上一次运行的记录。':''):'')
      put('held',s.shown?hold(s):'')
      put('lock',firstRun?`<b>第一次拆封</b>　${signature(firstRun)}。六页中${totals(candidates(firstRun,unseen))}。这份记录不随退回改写。`:'')
    }
    function updateAudio(s){
      sync(s,['edit'])
      put('prior',s.original?`起初名单　${s.original.pick.map(i=>voices[i].title).join('、')}，首选${voices[s.original.lead].title}。`:'')
      show('change',s.original)
      put('take',s.original?(s.edit?'已代入更正。请调整名单和首选。':'还没代入更正。保留原始数字。'):'')
      mix(s).forEach((v,i)=>{
        const heading=cmd('pick-'+i).closest('.cp-track').firstElementChild
        const description=`<b>${v.title}　${v.time} 分钟</b>　误名 ${v.wrong} 处<p>区间 [${signed(v.lo)}, ${signed(v.hi)}] 分</p>`
        if(heading.innerHTML!==description)heading.innerHTML=description
        for(const verb of ['pick','lead']){
          const el=cmd(verb+'-'+i),on=verb==='pick'?s.pick.includes(i):s.lead===i
          el.setAttribute('aria-pressed',String(on))
          el.textContent=verb==='pick'?(on?'✓ 在名单':'加入名单'):(on?'★ 首选':'设为首选')
          el.setAttribute('aria-label',v.title+' · '+el.textContent+(verb==='pick'&&on?'，再按移出':''))
        }
      })
      put('shortlist',`名单${s.pick.length?'里有'+s.pick.map(i=>voices[i].title).join('、'):'为空'}，${s.lead===null?'尚未指定首选':'首选'+voices[s.lead].title}。`)
      const result=s.review?s.original&&!s.edit?{html:message('还没更正。','先选一条更正，原始结果仍保留。')}:evaluate(s):null
      put('audioNews',result?.html||'')
      show('again',result?.pass&&!s.original)
    }
    function paint(tag){
      const s=state[tag]
      if(tag==='book')updateBook(s)
      if(tag==='cost'){sync(s,['sample','margin']);put('interval',interval(s))}
      if(tag==='audio')updateAudio(s)
      if(tag==='odds'){
        sync(s,['second','third','rate','tries','relation'])
        one('[data-crop-value="rate"]').textContent=s.rate+'%'
        input('rate').setAttribute('aria-valuetext',s.rate+'%')
        put('trials',trials(s));put('odds',odds(s))
      }
      cmd('undo-'+tag).disabled=!stacks[tag].length
      if(tag==='book')cmd('undo-rule').disabled=!stacks[tag].length
    }
    function save(tag,s,origin){
      if(JSON.stringify(s)===JSON.stringify(state[tag]))return
      stacks[tag].push({snapshot:state[tag],origin})
      state[tag]=s;paint(tag)
    }
    function revise(e){
      const el=e.target.closest('[name^="crop-"]')
      if(!el||el.disabled||el.closest('[hidden]'))return
      const tag=el.closest('[data-crop-lab]').dataset.cropLab
      const k=el.name.slice(5)
      if(el.localName==='select'&&el.selectedIndex<0){el.value=state[tag][k];return}
      if(el.type==='range'&&e.type==='input'){
        one('[data-crop-value="rate"]').textContent=el.value+'%'
        el.setAttribute('aria-valuetext',el.value+'%')
        put('odds',odds({...state.odds,rate:el.value}))
        return
      }
      if(e.type!=='change'||el.value===state[tag][k])return
      const s={...state[tag],[k]:el.value}
      if(k==='guess')s.asked=false
      if(k==='region')s.index=0
      if(k==='edit'){
        s.review=false
        s.pick=s.original.pick.slice();s.lead=s.original.lead
      }
      save(tag,s,el)
      const rect=el.getBoundingClientRect()
      if(rect.top<110||rect.bottom>window.innerHeight-12)el.scrollIntoView({block:'center',inline:'nearest'})
    }
    function choose(e){
      const el=e.target.closest('[data-crop]')
      if(!el||el.disabled||el.closest('[hidden]'))return
      const k=el.dataset.crop,tag=el.closest('[data-crop-lab]').dataset.cropLab
      const stack=stacks[tag],begin={book:input('guess'),odds:input('second'),cost:input('sample'),audio:cmd('pick-0')}
      if(k.startsWith('reset-')){
        state[tag]=init[tag]();stack.length=0;paint(tag);focus(begin[tag]);return
      }
      if(k.startsWith('undo-')){
        if(!stack.length)return
        const last=stack.pop()
        state[tag]=last.snapshot;paint(tag)
        const n=last.origin
        focus(n.isConnected&&!n.closest('[hidden]')&&!n.disabled?n:begin[tag])
        return
      }
      const s={...state[tag]}
      let target=''
      if(k==='match'){s.asked=true;s.matched=s.guess!=='';target='pairNews'}
      if(['prev','next','locate'].includes(k)){
        const group=subset(s)
        s.index=k==='locate'?group.findIndex(damaged):(s.index+group.length+(k==='prev'?-1:1))%group.length
        if(s.index<0)return
        target='inspection'
      }
      if(k==='run'){
        s.previous=s.run;s.run={target:s.target,pad:s.pad};s.shown=false
        target='runNews'
      }
      if(k==='try'){
        if(!samePlan(s)||!meets(candidates(s.run)))return
        s.shown=firstRun?2:1
        if(!firstRun)firstRun={...s.run}
        target='blindNews'
      }
      if(k.startsWith('pick-')){
        const i=Number(k.slice(5));s.review=false
        s.pick=s.pick.includes(i)?s.pick.filter(p=>p!==i):[...s.pick,i].sort((a,b)=>a-b)
      }
      if(k.startsWith('lead-')){s.lead=Number(k.slice(5));s.review=false}
      if(k==='audition'){s.review=true;target='audioNews'}
      if(k==='again'){
        if(!s.review||s.original||!evaluate(s).pass)return
        s.original={pick:s.pick.slice(),lead:s.lead};s.review=false
      }
      save(tag,s,el)
      if(target){
        if(target==='inspection')out(target).querySelector('strong').tabIndex=-1
        announce(target)
      }else if(k==='again')focus(input('edit'))
      else el.focus({preventScroll:true})
    }
    host.addEventListener('input',revise)
    host.addEventListener('change',revise)
    host.addEventListener('click',choose)
    for(const tag in init)paint(tag)
  }
  window.studyFeatures['2-5']={
    title:'新版多过四页，退步藏在哪儿？',menu,
    render(){return first(start())+rule()+repetition(chances())+cost(costStart())+causes()+radio(listen())},
    mount
  }
})()
