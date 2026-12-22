;(()=>{
  'use strict'
  const menu=[
    ['experiment','两次回话'],
    ['v32-index','落选的词条还在吗'],
    ['v32-trip','验一张行程表'],
    ['v32-points','给图 6 画两条线'],
    ['v32-scale','一分多花了多少'],
    ['v32-print','校刊里的撤稿单']
  ]
  const ref=(path,t)=>`<a href="#${path.startsWith('learn/')?'':'source/'}${path}">${t}</a>`
  const here=(id,t)=>ref('DS-14/'+id,t)
  const links=(...items)=>`<p class="ft-source d32-links">${items.join('　')}</p>`
  const note=t=>`<p class="ft-note">${t}</p>`
  const page=(n,t)=>`<button type="button" class="ft-text" data-exhibit="${[1,4,6,9,10,13,15,16,17,20,21,22].indexOf(n)}" aria-haspopup="dialog">${t} ⤢</button>`
  // One clipped viewport on an unmodified archived page. The gallery opens the whole page.
  const plate=(p,top,bottom,alt,t)=>`<figure class="d32-original"><div style="aspect-ratio:1335 / ${bottom-top}">
    <img alt="${alt}" src="local-media/DS-14/p${String(p).padStart(2,'0')}.png" width="1671" height="2362" loading="lazy" style="top:-${100*top/(bottom-top)}%"></div>
    <figcaption>${page(p,'放大第 '+p+' 页')}　${t}</figcaption></figure>`
  const fold=(key,label,body)=>`<details class="d32-fold" data-d32-fold="${key}"><summary>${label}</summary>${body}</details>`
  const act=(k,t,cls='',attr='')=>`<button type="button" data-d32="${k}" class="${cls}" ${attr}>${t}</button>`
  const press=(k,t,on,cls='')=>act(k,t,cls,`aria-pressed="${on}"`)
  const options=(k,t,list,value)=>`<label class="d32-pick"><span>${t}</span><select name="d32-${k}" data-d32="${k}">
    ${list.map(([v,text])=>`<option value="${v}"${String(value)===String(v)?' selected':''}>${text}</option>`).join('')}</select></label>`
  const row=(...content)=>`<div class="ft-actions">${content.join('')}</div>`
  const answer=(id,title,why)=>`<div class="d32-result"><strong tabindex="-1" data-d32-focus aria-describedby="d32-${id}-reason">${title}</strong><div id="d32-${id}-reason">${why}</div></div>`
  const log=(s,label)=>s.past.length?fold('history',label+' · '+s.past.length+' 次',`<ol reversed>${s.past.slice().reverse().map(t=>`<li>${t}</li>`).join('')}</ol>`):''
  const plainHistory=(title,body)=>`<b>${title}</b><div class="d32-entry-note">${body}</div>`

  // Fig. 4. Track identifiers and visible records, never the contents of a reasoning trace.
  const roles=[['tool','tool　工具回件'],['user','user　模拟用户']]
  const freshTurns=()=>({inn:'tool',ticket:'user',vote:null,next:false,v4:false,past:[]})
  function turns(s){
    const first=s.inn==='tool'?['1.1']:[]
    const kept=s.ticket==='tool'?[...first,'1.2']:[]
    const list=a=>a.length?a.join('、'):'无'
    const title=`${s.vote===kept.length?'猜中了。':'你猜 '+s.vote+' 段。'}进入 1.3 时还剩 ${kept.length} 段。`
    const one=first.length?'房价按 tool 回来，1.1 留下。':'房价按 user 回来，1.1 已移走。'
    const two=s.ticket==='user'?
      `票价按 user 回来，程序把它当成新的一轮。移走了${first.length?' 1.1 和':''} 1.2。`:
      first.length?'票价也按 tool 回来，1.1 和 1.2 都在。':'票价改回 tool，只能接住刚写的 1.2，找不回更早的 1.1。'
    const reason=one+two+' 两次查询和两条回话的文字仍在。'
    const later=s.v4?['1.1','1.2','1.3']:[]
    const then=s.v4?'V4 的原生工具模式在这次追问后还保留 3 段。':
      `V3.2 收到了真正的追问。移走 ${list([...kept,'1.3'])}，旧思考剩 0 段。`
    return {first,kept,title,reason,later,then}
  }
  function editTurn(s,k,v){
    if(v!==null){
      s[k]=v
      s.next=s.v4=false
      s.vote=null
      return '标签已换。请重新预测，再从第一次查询重放。'
    }
    if(k.startsWith('guess-')){
      s.vote=+k.at(-1)
      s.next=s.v4=false
    }else if(k==='follow'){
      s.next=true
    }else if(k==='swap'){
      s.v4=!s.v4
    }else if(k==='again'){
      s.next=s.v4=false
      s.vote=null
      return '回到第一次查询。已走过的分支留在对照里。'
    }
    const t=turns(s)
    const cap=`房价 ${s.inn}，票价 ${s.ticket}。猜 ${s.vote} 段，进入 1.3 时有 ${t.kept.length} 段。`
    s.past.push(plainHistory(cap,s.next?t.then+' 第一份回答和两次查询记录仍在。':t.reason))
  }
  function turnsView(s){
    const t=turns(s)
    const done=s.vote!==null
    const knot=(id,keep,ready)=>`<span class="d32-knot${ready&&!keep?' is-out':''}"><i aria-hidden="true"></i>${id}　${ready?(keep?'在':'移出'):'？'}</span>`
    const lane=(id,text,live,counts,known)=>`<div class="d32-turn"><b>${id}</b><span>${text}</span>
      <div>${counts.map(n=>knot('1.'+n,live.includes('1.'+n),known)).join('')}</div></div>`
    const incoming=s.next?'追问已到':'第一问 · 两张回件'
    return `<div class="d32-heading" tabindex="-1"><b>${incoming}</b> <span>${s.v4?'V4 原生工具对照':'V3.2 · 思考模式'}</span></div>
      <div class="d32-pair">${options('inn','① 房价回传身份',roles,s.inn)}${options('ticket','② 票价回传身份',roles,s.ticket)}</div>
      <div class="d32-film" role="group" aria-label="按时间从上到下。右栏只列进入该轮时的旧思考编号">
        <div class="d32-film-head"><b>轮次</b><span>送入这一轮</span><span>旧思考</span></div>
        <div class="d32-turn"><b>1.1</b><span>查第二天房价和门票</span><div>尚无</div></div>
        <div class="d32-arrow">写下思考 1.1，查房价</div>
        ${lane('1.2',`<em class="d32-role-${s.inn}">${s.inn}</em>　房价 860 元`,t.first,[1],done)}
        <div class="d32-arrow">写下思考 1.2，查门票</div>
        ${lane('1.3',`<em class="d32-role-${s.ticket}">${s.ticket}</em>　门票 120 元`,t.kept,[1,2],done)}
        ${s.next?`<div class="d32-arrow">写下思考 1.3，回答两项价格</div>
          ${lane('2.1','<em class="d32-role-user">user</em>　餐馆呢？',t.later,[1,2,3],true)}`:''}
      </div>
      ${!done?`<p>两次查询都按上面的身份交回。模型刚进入 1.3，还能读到几段旧思考？</p>
        ${row(...[0,1,2].map(i=>act('guess-'+i,i+' 段')))}`:s.next?
        answer('turn',t.then,'两次查询、房价、票价与第一份回答都还在。这里只数新一轮的输入，尚未生成 2.1 的新思考。')+
        row(t.kept.length===2?act('swap',s.v4?'再按 V3.2 过一次':'只换成 V4 原生工具模式'):'',act('again','回到第一次查询','ft-text')):
        answer('turn',t.title,t.reason)+row(act('follow','答完第一问，再接一句“餐馆呢？”','ft-primary'),act('again','重排两张回件','ft-text'))}
      ${s.next&&t.kept.length!==2?note('要和 V4 原生工具模式比较，需用两张真正的 tool 回件重演。这里没有假定 V4 会把模拟用户的文字识别为工具结果。'):''}
      ${log(s,'比较走过的回合')}`
  }

  // A different operation. Each query scores all available keys again.
  const indexRows=[[9,2,8,6,1,4],[3,8,1,7,9,2]]
  const ids=[0,1,2,3,4,5],letter=i=>'ABCDEF'[i]
  const ranks=(q,pool,k)=>[...pool].sort((a,b)=>indexRows[q][b]-indexRows[q][a]).slice(0,+k)
  const listKeys=keys=>keys.map(letter).join('、')
  const freshIndex=()=>({count:'2',route:'',past:[]})
  function runIndex(s){
    const a=ranks(0,ids,s.count)
    const b=ranks(1,a,s.count)
    const full=ranks(1,ids,s.count)
    const missed=full.filter(i=>!b.includes(i))
    const expected=missed.length?'miss':'same'
    const hit=s.route===expected
    const label=s.route==='miss'?'会漏掉新入选项':'不会漏，名单不变'
    const what=hit?(missed.length?`判断相符。删早了，第二次选不到 ${listKeys(missed)}。`:'判断相符。全留 6 项时不会漏项，只改排序。'):
      (missed.length?`这次会漏掉 ${listKeys(missed)}。`:'这次其实不会漏项。')
    const why=`第一次取 ${listKeys(a)}。若只留这 ${a.length} 项，第二次只能取 ${listKeys(b)}；若保留全部 6 项重打分，第二次取 ${listKeys(full)}。`+
      (missed.length?`先删掉上次未入选的条目，会把第二次的高分项 ${listKeys(missed)} 一起清出候选池。`:
        '每次取 6 项时没有删掉任何旧位置，第二次按新分数重新排序即可。')
    return {a,b,full,missed,what,why,label}
  }
  function editIndex(s,k,v){
    if(v!==null){s.count=v;s.route='';return '每次取 '+v+' 项。请先猜第二次会不会漏项。'}
    if(s.route===k)return ''
    s.route=k
    const q=runIndex(s)
    s.past.push(plainHistory(`每次取 ${s.count} 项，猜「${q.label}」。`,q.what+q.why))
  }
  function indexView(s){
    const q=runIndex(s)
    const strip=(n,t,pool,selected)=>`<div class="d32-keys"><b>${t}</b><div>
      ${ids.map(i=>`<div class="d32-key${pool.includes(i)?'':' d32-missing'}${selected.includes(i)?' d32-in':''}">
       <span>${letter(i)}</span><div aria-hidden="true"><i style="height:${indexRows[n][i]*10}%"></i></div>
       <b>${pool.includes(i)?indexRows[n][i]:'删'}</b><small>${selected.includes(i)?'取':'　'}</small></div>`).join('')}</div></div>`
    return `${options('count','这张小图里，每次取几项？',['2','3','6'].map(n=>[n,n+' 项']),s.count)}
      ${strip(0,'第一次查询',ids,q.a)}
      <p class="d32-small">A 到 F 各代表一个旧位置。柱高是第一次的索引分，按分数从高到低取。若现在把未入选的位置直接删掉，第二次重打分时会不会漏掉新入选项？</p>
      ${row(press('miss','会漏掉新入选项',s.route==='miss'),press('same','不会漏，名单不变',s.route==='same'))}
      ${s.route?answer('keys',q.what,q.why)+strip(1,'第二次查询 · 若先删掉未入选项',q.a,q.b)+strip(1,'第二次查询 · 若保留全部六项',ids,q.full):''}
      ${log(s,'对照两次取用')}`
  }

  // A deliberately small slice of the three-day prompt, PDF p.12.
  const places={
    hotel:[['河湾',860],['潮汐',670],['小满',460]],
    lunch:[['菜园',188,4.1],['稻香',175,3.1],['午桥',145,4.0]],
    dinner:[['桂花楼',162,4.0],['竹舍',132,3.2],['闻笛',129,3.0],['风亭',130,4.5,'溪城']],
    park:[['观潮台',120],['水塔',119],['荷园',180]]
  }
  const tierText=[
    '房费 860 元。两餐合计要低于 350 元，两家都至少 4.0 星，门票低于 120 元。',
    '房费 670 元。至少一家有 4.0 星，门票低于 180 元。',
    '房费 460 元。至少一家有 3.2 星。'
  ]
  const freshTrip=()=>({hotel:'0',lunch:'0',dinner:'0',park:'0',checked:false,past:[]})
  function judgeTrip(s){
    const [hotel,lunch,dinner,park]=Object.keys(places).map(key=>places[key][s[key]])
    const tier=+s.hotel
    const total=lunch[1]+dinner[1],stars=[lunch[2],dinner[2]]
    const best=Math.max(...stars),least=Math.min(...stars)
    const lines=[
      [!dinner[3],dinner[3]?'风亭在溪城，第二天住在芦港。':'四处都在芦港。'],
      [tier===0?least>=4:best>=(tier===1?4:3.2),`两家分别 ${stars.map(n=>n.toFixed(1)).join('、')} 星。${tier===0?'较低的也要达到 4.0。':'只查最高一家能否达到 '+(tier===1?'4.0':'3.2')+'。'}`]
    ]
    if(!tier)lines.push([total<350,`${lunch[1]} ＋ ${dinner[1]} ＝ ${total} 元，须低于 350 元。`])
    if(tier!==2){
      const limit=tier?180:120
      lines.push([park[1]<limit,`门票 ${park[1]} 元，须低于 ${limit} 元。`])
    }
    const fail=lines.filter(x=>!x[0]).length
    const title=fail?`还有 ${fail} 项条件没满足。`:'第二天这几项都过了。'
    const ignored=tier?`这档不设${tier===1?'两餐合计上限':'餐费和门票上限'}。`:''
    const why=lines.map(([yes,text])=>`<div><b>${yes?'过':'未过'}</b>　${text}</div>`).join('')+ignored
    const stamp=`${hotel[0]} ${hotel[1]} 元，${lunch[0]}、${dinner[0]}，${park[0]}。`
    return {stamp,title,why}
  }
  function editTrip(s,k,v){
    if(v!==null){s[k]=v;s.checked=false;return (k==='hotel'?tierText[+v]:'行程已改。')+'请重新核验。'}
    const a=judgeTrip(s)
    s.checked=true
    s.past.push(plainHistory(a.stamp+a.title,a.why))
  }
  function tripView(s){
    const field=(k,t)=>options(k,t,places[k].map(([name,cost,score,city],i)=>
      [i,`${name} · ${cost} 元${score?' · '+score.toFixed(1)+' 星':''}${city?' · '+city:''}`]),s[k])
    const result=s.checked&&judgeTrip(s)
    return `<div class="d32-heading" tabindex="-1"><b>第二天 · 芦港</b><span>10 月 2 日</span></div>
      ${field('hotel','住哪家客栈？')}
      <p class="d32-rule">${tierText[+s.hotel]}</p>
      <div class="d32-pair">${field('lunch','午餐')+field('dinner','晚餐')}</div>
      ${field('park','下午游览')}
      <p class="d32-small">没另标城市的都在芦港。餐费按整餐算。各家店和景点都没有在另外两天出现。</p>
      ${row(act('verify','核对这一天','ft-primary'))}
      ${result?answer('trip',result.title,result.why):''}
      ${log(s,'比较验过的行程')}`
  }

  // Fig. 6. Dot centres from the two outer tick pairs, then rounded for reading.
  // The values stated in §4.4 take priority over coordinate estimates.
  const series=[
    ['sum','摘要','Summary',[[140,53.4],[193,56.95],[256.76,59],[364,60.2]]],
    ['part','删前 75%','Discard-75%',[[106.7,54.27],[129,56.95],[143.12,57.11],[159.75,57.58]]],
    ['all','删全部','Discard-all',[[118.1,51],[183.44,58.48],[234.62,61.61],[277.84,63.46],[315.75,64.81],[349.95,65.91],[380.72,66.56],[403.52,67.33],[410.55,67.6]]],
    ['many','并行取最短','Parallel-fewest-step',[[87.37,51.52],[174.93,58.87],[262.35,62.26],[349.51,64.2],[437,65.32],[524.96,66.47],[612.43,67.21],[699.6,67.8],[786.96,68.15],[874.45,68.53]]]
  ]
  const freshPlot=()=>({cap:'650',goal:'67.5',marks:[],checked:false,past:[]})
  const namesOf=keys=>series.filter(([k])=>keys.includes(k)).map(([,t])=>t).join('、')||'都没有'
  const within=(s,[x,y])=>x<=+s.cap&&y>=+s.goal
  const coords=([x,y])=>`${x===364?'':'约 '}${Math.round(x)} 步，${x===364||y===67.6?'':'约 '}${y.toFixed(1)} 分`
  function reportPlot(s){
    const rows=series.map(([k,name,,points])=>{
      const best=points.filter(([x])=>x<=+s.cap).sort((a,b)=>b[1]-a[1])[0]
      const first=points.find(([,y])=>y>=+s.goal)
      const ok=!!first&&within(s,first),mark=s.marks.includes(k)
      const flag=ok?(mark?'选对':'漏选'):(mark?'多选':'排除正确')
      const text=best?'步数内最高 '+coords(best)+'。':'步数内没有标出的点。'
      const why=first?'第一个够分的点在'+coords(first)+'。':'这组没有标出够分的点。'
      return {name,ok,mark,flag,text,why,first}
    })
    const missed=rows.filter(x=>x.ok&&!x.mark).length,extra=rows.filter(x=>!x.ok&&x.mark).length
    const total=rows.filter(x=>x.ok).length
    const right=!(missed||extra)
    const title=!right?`漏选 ${missed} 组，多选 ${extra} 组。`:
      (total?`选准了。${total} 组有点落在范围里。`:'选准了。没有一组同时够到两条线。')
    const stamp=`至多 ${s.cap} 步，至少 ${s.goal} 分。你选了“${namesOf(s.marks)}”。`
    const hit=rows.filter(x=>x.ok).map(x=>x.name+'最早够分的点在'+coords(x.first)).join('。')
    return {right,title,rows,stamp,hit:hit?hit+'。':'没有符合条件的点。'}
  }
  function editPlot(s,k,v){
    if(v!==null){s[k]=v;s.checked=false;return `至多 ${s.cap} 步，至少 ${s.goal} 分。保留圈选，请重新核对。`}
    if(k.startsWith('dot-')){
      const key=k.slice(4)
      s.checked=false
      s.marks=s.marks.includes(key)?s.marks.filter(x=>x!==key):[...s.marks,key]
      return '目前圈选了“'+namesOf(s.marks)+'”。'
    }
    s.checked=true
    const a=reportPlot(s)
    s.past.push(plainHistory(a.stamp,a.title+(a.right?a.hit:a.rows.filter(r=>r.mark).map(r=>r.name+'，'+r.text).join(''))))
  }
  // HTML axes and constant-sized SVG symbols stay legible on narrow pages.
  const paths={
    sum:'M2 2H10V10H2Z',part:'M6 1L11 10H1Z',all:'M6 1L11 6L6 11L1 6Z',
    many:'M2 2L10 10M10 2L2 10'
  }
  const mark=k=>`<svg viewBox="0 0 12 12" aria-hidden="true" class="d32-symbol d32-${k}"><path d="${paths[k]}"/></svg>`
  const xPlot=x=>(x/9).toFixed(5)+'%',yPlot=y=>((70-y)*5).toFixed(5)+'%'
  function drawPlot(s,show){
    const dot=(k,[x,y])=>`<span class="d32-dot${show&&within(s,[x,y])?' d32-hit':''}" data-d32-pt="${k}" style="left:${xPlot(x)};top:${yPlot(y)}">${mark(k)}</span>`
    return `<figure class="d32-chart"><figcaption>BrowseComp 得分 · 越高越好</figcaption>
      <div class="d32-plot" role="img" aria-label="图 6 重绘。横轴 0 到 900 步，纵轴 50 到 70 分。竖虚线在 ${s.cap} 步，横虚线在 ${s.goal} 分。各组点位有文字表。">
        ${[50,55,60,65,70].map(n=>`<span class="d32-yt" style="top:${yPlot(n)}"><i>${n}</i></span>`).join('')}
        ${[0,150,300,450,600,750,900].map(n=>`<span class="d32-xt" style="left:${xPlot(n)}"><i>${n}</i></span>`).join('')}
        <span class="d32-zone" style="width:${xPlot(s.cap)};height:${yPlot(s.goal)}"></span>
        <span class="d32-range" style="left:${xPlot(s.cap)}"></span><span class="d32-pass" style="top:${yPlot(s.goal)}"></span>
        ${series.map(([k,,,pts])=>pts.map(p=>dot(k,p)).join('')).join('')}
      </div><div class="d32-xlabel">实际步数（Real Steps）</div></figure>`
  }
  function plotView(s){
    const a=s.checked&&reportPlot(s)
    return `<div class="d32-pair">
        ${options('cap','至多走多少步？',[100,150,200,300,370,420,650,750,900].map(n=>[n,n+' 步']),s.cap)}
        ${options('goal','至少要几分？',[54,56,58,60,65,67.5,68.3,70].map(n=>[n,n+' 分']),s.goal)}
      </div>
      ${drawPlot(s,a&&a.right)}
      <p class="d32-small">圈出所有在两条虚线左上方有点的组，碰线也算。可以多选，也可以全不选。改线后保留你的圈选。</p>
      <div class="d32-legend">${series.map(([k,t])=>press('dot-'+k,mark(k)+t,s.marks.includes(k))).join('')}</div>
      ${fold('dots','按组查 27 个点的读数',series.map(([k,name,en,pts])=>`<div class="d32-set"><b>${mark(k)}${name} · ${en}</b>
        <ul>${pts.map(p=>`<li>${coords(p)}</li>`).join('')}</ul></div>`).join(''))}
      ${row(act('check','核对圈出的组','ft-primary'))}
      ${a?answer('plot',a.title,a.right?(s.marks.length?'图中双圈标出同时满足的点。再看每组最早够分的位置。':'先找步数内最高的点，再看它离合格线还有多远。'):
        `步数和得分要落在同一个点上。${s.marks.length?'先查你圈过的组，再看没圈的。':'从每组最靠左的点开始，沿横轴往右查。'}${s.goal==='67.5'&&s.cap==='650'&&s.marks.includes('many')?'注意原图的灰线和灰点之间有距离。':''}`)+
        `<dl class="d32-findings">${a.rows.map((r,i)=>a.right||r.mark?`<div><dt>${mark(series[i][0])}${r.name} · ${a.right?r.flag:'你的圈选'}</dt><dd>${r.text}${a.right||s.marks.length===1?r.why:''}</dd></div>`:'').join('')}</dl>`:''}
      ${log(s,'对照用过的两条线')}`
  }

  // A single scheduled check in a 100-unit teaching window. The register is separate.
  const freshPress=()=>({order:'later',trim:'part',withdrawn:true,guess:null,query:'b6',read:[],cite:'',decision:'',past:[]})
  const verdicts={yes:'收进目录',no:'按撤稿处理',unknown:'先挂起待查'}
  const orders=[['later','先查占用，再收追问'],['early','先收追问，再查占用']]
  const cuts=[['part','删前 75%'],['all','删全部']]
  const crew=s=>s.withdrawn?'原簿':'另一份簿'
  function reviewPrint(s){
    const later=s.order==='later'
    const start=8+4*17+8
    const tested=later?start:start-8+4
    const removed=tested>80?(s.trim==='all'?4:3):0
    const left=4-removed
    const units=8+4+left*17
    const stamp=`${crew(s)}，${orders[later?0:1][1]}，超过才${s.trim==='all'?'删全部':'删前 75%'}。`
    const title=`你猜 ${s.guess} 张。窗口留下 ${left} 张回单。`
    const why=later?
      `查占用时共 84 格，超过 80 格。移走前 ${removed} 张回单，共 ${removed*17} 格。随后收到追问，旧思考移去 8 格，追问加上 4 格。最后 ${units} 格。`:
      '收到追问先移去旧思考 8 格，再加上追问 4 格。检查时共 80 格，刚好碰线，无须清理。最后还是 80 格。'
    const source={
      old:['B6 · 第一版','编委同意收入。'],
      b6:['B6 · 第二版',s.withdrawn?'编委记录了作者撤稿。':'编委同意收入。'],
      b8:['B8 · 第二版','编委同意收入。'],
      proof:['B6 · 第二版','校对员已核完错字。'],
      user:['用户追问','请按第二版核对。'],
      none:['缺本版签字','手上没有 B6 第二版的编委记录。']
    }
    const retained=['old','b6','b8','proof'].slice(removed)
    const tickets=[...retained.map((k,j)=>['slip-'+k,'回单 '+(removed+j+1),k]),['question','追问','user'],
      ...s.read.map((k,i)=>['new-'+i,'补查 '+(i+1),k]),['absent','缺件','none']]
    const known=tickets.some(([, ,k])=>k==='b6')
    const needed=known?(s.withdrawn?'no':'yes'):'unknown'
    const picked=tickets.find(([id])=>id===s.cite)
    return {tested,removed,left,units,stamp,title,why,source,tickets,known,needed,picked}
  }
  function ratePrint(s,v){
    const intent=verdicts[s.decision]
    if(!v.picked)return {title:'依据一栏还空着。',why:'先检查接班人能指给你看的材料，再提交意见。',stamp:`${v.stamp}未引材料，选择“${intent}”。`}
    const [,tag,key]=v.picked
    const proofOk=key===(v.known?'b6':'none'),actOk=s.decision===v.needed
    const used=tag+' '+v.source[key].join('，')
    const stamp=`${v.stamp}引${used} 选择“${intent}”。`
    const problem={
      old:'这页的编号没错，编委同意的是第一版。',
      b8:'第二版对上了，页码却是 B8。',
      proof:'校对员只能确认字已校完，不能代替编委签字。',
      user:'用户请你核对版本，没有替编委作决定。',
      none:'手上的材料还有对应签字记录能说明本版的决定，不能记成缺件。'
    }[key]
    const wrongDecision=(!v.known?'这次能给接班人看的材料还不足以确认编委意见。':
      s.decision==='unknown'?'接班人已有本版编委记录，还要核对它写了什么。':
      s.decision==='yes'?'收入目录需要本版明确同意。再读编委写下的动词。':'是否撤稿要看本版签字的原话。不能仅凭版次推断。')
    const wrongPair=!v.known?'现在还没有 B6 第二版的编委记录，应先确认是否缺件再决定。':
      '先改引 B6 第二版的编委记录，再按本版签字决定去留。'
    const reason=proofOk?(v.known?'这条能证明本页、本版的编委意见。':'目前确实缺本版签字。'):problem
    const title=proofOk&&actOk?(v.known?(s.withdrawn?'撤稿有据，撤下 B6。':'本版有据，可以收入。'):'先挂起，不能把缺件当成撤稿。'):
      proofOk?'依据可以留，再核处置。':actOk?'处置可以留，再核依据。':'依据和处置都要重核。'
    const effect=actOk?(proofOk?(v.known?'窗口只改了可见材料，没改动签字簿。':'调出本版的签字簿再决定。'):'这次处置方向可以保留。'):(proofOk?wrongDecision:wrongPair)
    return {title,stamp,why:reason+effect}
  }
  function newPressRun(s){
    s.guess=null;s.read=[];s.cite=s.decision='';s.query='b6'
  }
  function editPrint(s,k,v){
    if(v!==null){
      if(k==='query'){s.query=v;return '这里只换了要查的页。按补查后才会拿到材料。'}
      s[k]=v
      newPressRun(s)
      return '回到交接前。请重新判断会留下多少回单。'
    }
    if(k==='restart'||k==='other'){
      if(k==='other')s.withdrawn=!s.withdrawn
      newPressRun(s)
      return '从原来的四张回单重演。前一轮的意见仍在记录里。'
    }
    if(k.startsWith('count-')){
      s.guess=+k.at(-1)
      const cur=reviewPrint(s)
      s.past.push(plainHistory(cur.stamp,cur.title+cur.why))
    }else if(k.startsWith('cite-')){
      s.cite=k.slice(5);s.decision=''
      const v=reviewPrint(s)
      return '已选 '+v.picked[1]+'。'+v.source[v.picked[2]].join('，')
    }else if(k==='seek'){
      s.read.push(s.query)
      s.cite=s.decision=''
      const v=reviewPrint(s)
      s.past.push(plainHistory(v.stamp+'补查 '+s.read.length+'。',v.source[s.query].join('，')))
      return '取回 '+v.source[s.query].join('，')+'请按现在的材料重判。'
    }else{
      s.decision=k
      const v=reviewPrint(s),a=ratePrint(s,v)
      s.past.push(plainHistory(a.stamp,a.title+a.why))
    }
  }
  const printBar=(blocks,desc)=>`<div class="d32-stack-title">${desc}</div><div class="d32-stack" aria-hidden="true">
    ${blocks.map(([n,t,cls])=>`<span class="d32-${cls}" style="width:${n}%">${t}</span>`).join('')}<i></i></div>`
  const startBlocks=[[8,'题','human'],...[1,2,3,4].map(i=>[17,'单'+i,'tool']),[8,'思','model']]
  function printView(s){
    const v=reviewPrint(s)
    const decided=s.decision&&ratePrint(s,v)
    const last=[startBlocks[0],...startBlocks.slice(1+v.removed,-1),[4,'','human']]
    const initial=`<div class="d32-heading" tabindex="-1"><b>社刊 · B6 第二版</b><span>${crew(s)}</span></div>
      ${printBar(startBlocks,'交接前 · 84 / 100 格')}
      <p class="d32-small">任务 8 格，四张工具回单各 17 格，旧思考共 8 格。虚线在 80 格。回单中有旧版、新版、邻页和校对记录。只查这一次占用。</p>
      <p class="d32-quote">追问 <b>“请按第二版核对。”</b>　user · 加 4 格</p>
      <div class="d32-pair">${options('order','检查与追问的先后',orders,s.order)}${options('trim','超过 80 格时',cuts,s.trim)}</div>`
    if(s.guess===null)return initial+`<p>两件事都办完，接班人还能看到几张原回单？</p>`+
      row(...[0,1,4].map(i=>act('count-'+i,i+' 张')))+log(s,'回看各次交接')
    return initial+answer('print',v.title,v.why)+printBar(last,`交接完 · ${v.units} 格。任务 8，回单 ${v.left*17}，追问 4，旧思考 0。`)+
      `<p class="d32-small">以下只列接班人现在能用的材料。补查另外记，不会改写上面的交接截面。</p>
      <h3>你会把哪一条写进交接意见？</h3>
      <div class="d32-evidence">${v.tickets.map(([id,tag,key])=>press('cite-'+id,
        `<span>${tag} · ${v.source[key][0]}</span><b>${v.source[key][1]}</b>`,s.cite===id,'d32-card')).join('')}</div>
      ${row(...Object.entries(verdicts).map(([key,t])=>press(key,t,s.decision===key)))}
      ${decided?answer('decision',decided.title,decided.why):''}
      <div class="d32-search">${options('query','另查校样簿',['b8','b6','old'].map(k=>[k,v.source[k][0]]),s.query)}
       ${act('seek','补查一页','',s.read.includes(s.query)?'disabled':'')}</div>
      ${s.read.includes(s.query)?note('这一页已经补查过，可在上面直接引用。'):''}
      ${row(act('restart','回到交接前，改一下顺序','ft-text'),
        s.decision&&v.known?act('other','只换 B6 第二版的签字重演','ft-text'):'')}
      ${log(s,'回看各次交接')}`
  }

  const labs={
    turns:[freshTurns,turnsView,editTurn,'重置两张回件','inn'],
    keys:[freshIndex,indexView,editIndex,'重置查询','count'],
    trip:[freshTrip,tripView,editTrip,'重排行程','hotel'],
    plot:[freshPlot,plotView,editPlot,'重画标尺','cap'],
    print:[freshPress,printView,editPrint,'重新接班','order']
  }
  function contents(id,s,canUndo){
    return labs[id][1](s)+`<div class="d32-foot">${act('undo','退一步','ft-text',canUndo?'':'disabled')}${act('reset',labs[id][3],'ft-reset')}</div>`
  }
  const lab=id=>`<div class="ft-plate d32-lab" data-d32-lab="${id}"><div data-d32-sheet>${contents(id,labs[id][0](),false)}</div><span class="d32-live" role="status" aria-atomic="true"></span></div>`
  const modeData=[['Terminal Bench 2.0',37.1,46.4],['SWE Verified',72.1,73.1],['SWE Multilingual',68.9,70.2],['τ²-Bench',77.2,80.3],['MCP-Universe',38.6,45.9],['MCP-Mark',26.5,38.0],['Tool-Decathlon',25.6,35.2]]
  const modeTable=()=>`<figure class="d32-mode"><figcaption>表 9 · V3.2 的两种模式。右侧条长表示同一行的分差，满格为 12 分。</figcaption>
    ${modeData.map(([k,lo,hi])=>`<div><b>${k}</b><span>关 ${lo.toFixed(1)} → 开 ${hi.toFixed(1)}</span>
      <div><i aria-hidden="true"><em style="width:${100*(hi-lo)/12}%"></em></i><strong>＋${(hi-lo).toFixed(1)}</strong></div></div>`).join('')}</figure>`

  function render(){
    return `<section id="experiment">
      <h2>房价和门票都查到了，推理还接得上吗？</h2>
      <p class="ft-intro">给一趟三日游做计划。DeepSeek-V3.2 要查两次价。照最初的设置，程序把房价标成工具回件。为了兼容旧接口，却准备把票价写成用户说的话。</p>
      <p>先猜一次，再换一张回件的身份。图里 1.1、1.2 是两段思考的编号，只看去留。</p>
      ${lab('turns')}
      ${note('照论文第 9 页图 4 的顺序重演。两份报价和组合方式是假设。模拟用户的分支把查询和回话写成普通对话，只演示消息已被接收后的变化。实际接口也可能拒收。所有练习都在本页内存里运行。')}
      ${fold('protocol','看图 4 原件和第二次追问的来历',
        plate(9,902,1426,'第 9 页图 4。左边三个回合接续两次工具调用，右边是第二次用户发问后的输入和输出。','从左到右，灰底是输入，浅蓝底是输出。右边的新思考 2.1 属于新输出。')+
        `<p>按第 9 页的规则，只追加工具消息，旧思考跟着往下走。新用户发话才清掉旧思考。读最右一列，两个工具调用、两次回话和第一份答复都还在。保留某条记录也不能保证模型下一步会用对它。</p>
        <p>作者曾尝试沿用 R1 的做法，后续每次用工具都可能重想前面的题。论文提醒，当时的 Roo Code 和 Terminus 等框架用用户消息模拟工具来回。若无法换接法，作者建议试非思考模式。文中没有报告协议出错时模型会自动换档。</p>
        <p>这件事还影响读分。第 22 页表 9 的 Terminal Bench 2.0 行在 Claude Code 下测得 37.1 和 46.4。题注另列 Terminus 的非思考成绩 39.3。拿 46.4 减 39.3，框架和模式都换了。即使只比同一行，仍没有单独开关思考保留这条规则。</p>`+
        row(page(22,'表 9 与题注')))}
      <h3>把哪一种历史交给下一轮？</h3>
      <p>这篇论文还有两幅容易和图 4 混淆的图。一幅画的是模型每次计算时会取用哪些旧位置，另一幅画的是长搜索中把旧工具记录移走后能走多少步。把三件事拆开，才能知道自己到底丢了什么。</p>
      <p>本文读的是 2025 年 12 月的 V3.2。收录的 PDF 首页印着 12 月 2 日，资料登记为 12 月 1 日。后来 V4 报告第 31 页另画了两条路线。原生工具模式允许跨用户轮接续思考，普通对话仍清旧思考。用用户文字模拟工具，可能进不了第一条路线。</p>
      ${links(here('s2-4','精读 · 图 4 的消息顺序'),ref('DS-15/s2-4','V4 的两条路径'),ref('learn/1/4/sec-4-4','产品 · 中断后还剩什么'))}
    </section>
    <section id="v32-index">
      <h2>上次没用的词，下次还找得到吗？</h2>
      <p>把镜头拉到一个 Token。它要从前面的位置取信息。先让轻量的索引器给候选位置打分，再让主注意力只取排名靠前的键和值，也就是 KV。换一个查询，名次也跟着变。</p>
      ${lab('keys')}
      ${note('六个位置和分数是教学假设。第二次查询仍对同一批旧位置重打分，用来比较保留全部六项与删掉未入选条目两种做法。')}
      <p>第 3–5 页把这套做法叫作 DeepSeek Sparse Attention（DSA）。索引器把各头的匹配值经 ReLU 处理，再加权求和。主注意力只读这次选出的前 k 项，多个查询头共用潜在向量。第 4 页的稀疏训练取 <b>k = 2,048</b>。</p>
      <p>序列长为 L 时，主注意力的计算量从 O(L²) 降到 O(Lk)。索引器依旧是 O(L²)，只是头少，还能用 FP8。这里改变的是计算时读哪些项，单凭选中的数量推不出窗口能变多长。</p>
      ${row(page(4,'图 2 · 索引器连到哪里'),page(20,'图 7 · 两种共享方式'))}
      ${plate(6,196,614,'原图左为预填充，右为解码。横轴均从 0K 到 128K，纵轴每百万 Token 的美元成本，两图纵轴上限分别为 0.7 和 2.4 美元。','图 3。蓝线为 V3.1-Terminus，橙线为 V3.2。比较同一小图同一横坐标。')}
      <p>看 128K 位置。按图估读，每百万 Token 的预填充成本约从 0.67 降到 0.19 美元，解码约从 2.15 降到 0.25 美元。回到最左端，蓝线反而略低。短序列预填充还有专用实现，用带掩码的多头注意力模拟 DSA。</p>
      <p>图里用 H800 部署测试，按每张 GPU 每小时 2 美元折算。最后一个位置的读数不能乘整段长度当作账单。第 5 页比较长短任务有没有退步时，用的是 <b>V3.2-Exp</b> 和 V3.1-Terminus。作者报告 AA-LCR 推理模式高 4 分，未给两者的完整逐题记录。</p>
      ${fold('warm','先训谁，再一起训谁？',
        `<p>V3.2 与 V3.2-Exp 架构相同。以已有 128K 上下文的 V3.1-Terminus 为起点，预热时保留密集注意力，冻结主干，训练索引器去贴近所有主注意力头合并后归一化的分布。1,000 步约 21 亿 Token。</p>
        <p>接着才启用稀疏选择，15,000 步约 9,437 亿 Token。索引器在选中集合上对齐，输入从计算图分离，只受自身的 KL 损失训练。主干只受语言建模损失训练。两者都在学，信号各走各的路。</p>`)}
      ${links(here('s2-2','精读 · 公式 1 至 4'),here('s3-1','图表读数与计价条件'))}
    </section>
    <section id="v32-trip">
      <h2>房费变了，为什么同一张行程表又过了？</h2>
      <p>第 12 页的训练题从杭州出发，10 月 1 日到 3 日不重复城市、住处、景点和餐馆。同一天的安排都得在当日的城市。最难缠的一项在第二天，住得越贵，吃饭和游览的条件就越多。</p>
      <p>先交一份现成的行程。只换客栈再验一次。然后回到原来的客栈，想办法通过。这里的验题程序会逐条检查，行程不能只凭一句“安排好了”过关。</p>
      ${lab('trip')}
      ${note('这里只取论文第二天的规则。地点和报价均为虚构，房费避开原题分档可能重叠的 500 与 800 元。没有查询、预订或支付。')}
      <h3>能验过一份，离会做这类题还差多远？</h3>
      <p>论文给旅行题配了 15 个工具。生成训练题时先造环境和工具，再写解法及验证函数。解法只能调用给定工具或做逻辑运算，不能直接读数据库。先让简单题有一份验得过的答案，再把条件加难。缺少必要工具就补。</p>
      <p>最终还要筛掉 pass@100 为零的实例。这留下 <b>1,827 个环境、4,417 道通用任务</b>。能解出一次不代表每次能解，也不保证验题人写对了规则。譬如把餐费的“低于”写成“至多”，刚好 350 元就能抓到这个差错。</p>
      ${plate(10,859,1133,'第 10 页表 1，四类任务分别记录数量、使用真实还是合成环境以及题目来源。','表 1。四行加起来共 85,267 道，只有第三行是上面的通用合成任务。')}
      <dl class="d32-corpus">
        <div><dt>代码 · 24,667</dt><dd>真实环境，题目抽取自已有材料。用标准修补检验环境，至少一项测试由失败变通过，且不能有通过变失败的项目。</dd></div>
        <div><dt>搜索 · 50,275</dt><dd>真实工具，合成提问。一类题保留标准答案核实无误、多个候选都被判错的样本。另配能从搜索获益的任务，按评价细则打分。</dd></div>
        <div><dt>通用 · 4,417</dt><dd>环境和提问都合成。题目可自动验证，原来的用户会怎样提要求还需另测。</dd></div>
        <div><dt>代码解释器 · 5,908</dt><dd>在真实的 Jupyter 环境处理抽取的数学、逻辑与数据分析题。四行的题目都没有直接采自真实用户会话。</dd></div>
      </dl>
      <h3>难度和迁移分开看</h3>
      <p>作者随机抽了 50 道通用合成题。表 5 中，V3.2-Exp 的 Pass@1、Pass@2、Pass@4 为 12%、18%、26%。GPT-5-Thinking 是 62%、75%、82%。这说明样本有难度。要问训练能否帮助另一类任务，得接着看图 5。</p>
      ${plate(16,165,1105,'表 5 和图 5。九幅小图中蓝线是仅用合成通用任务训练的过程，绿色虚线是 SFT，灰黑虚线是 Exp。纵轴刻度各不相同。','左侧中间一幅是 τ²-Bench 总体。另两列中间两幅分别是文件系统和 PostgreSQL。')}
      <p>这回从监督微调后的模型（SFT）出发，关掉思考，只用合成通用任务做强化学习。看 τ²-Bench 总体，绿虚线约 0.55，蓝线最后约 0.83。只在代码和搜索环境做过强化学习的 Exp 是另一条参照，约 0.46。蓝线第一个点已经约 0.67，别把它误读成训练前的 SFT。</p>
      <p>九幅图纵轴量程不同，部分蓝线中途也会回落。这一组结果支持把可验证的通用任务加入训练。它既没有证明只有这一种办法，也没有证明给现成模型多装几个工具就能得到同样的提升。</p>
      ${fold('grpo','从第一条轨迹到混合强化学习',
        `<p>第 21 页三份模板用同一道编程题。表 6 只要求先推理，表 7 只展示多轮调用，表 8 允许在推理中反复使用解释器，上限为 20 次。作者说最初只是偶尔能拿到想要的轨迹。这个次数属于冷启动示例。</p>
        ${row(page(21,'表 6、7、8 · 同一道题'))}
        <p>正式版先蒸馏不同领域的专家，再把推理、Agent 任务和人类偏好放在一轮混合强化学习里。前两类用结果、长度与语言一致性评价，普通任务另按每题细则打分。报告把后训练计算预算加到预训练成本的 10% 以上。</p>
        <p>第 7–8 页的 GRPO 先把同题几个回答的奖励减去组平均。举个例子，奖励为 1、2、3，优势就是 −1、0、1。旧策略采的回答，等到训练时策略已经变了。论文用四种办法尽量让两边对得上。</p>
        <ol><li>用当前策略与采样策略的概率比，修正 K3 对 KL 散度的估计。</li>
        <li>优势为负，并且逐 Token 的旧、新对数概率差均值超过阈值，才遮掉式 8 的策略项。上例只有第一份可能符合。差值刚好等于阈值也不遮，KL 项仍单列。</li>
        <li>保留采样时走过的专家路径，训练时仍用那些专家。</li>
        <li>采样时若只准从一部分候选词里选，训练时沿用同一份截断掩码。</li></ol>`)}
      ${links(here('s2-3','精读 · GRPO'),here('s2-5','四类任务怎样构造'),here('s3-2','核对原表和消融图'))}
    </section>
    <section id="v32-points">
      <h2>走到第 650 步，哪些办法有证据？</h2>
      <p>搜索时，V3.2 的窗口只有 128K。作者说，约两成多的测试题会超过上限。即使每一步的注意力便宜了，前面查到的大量材料仍会把窗口挤满。</p>
      <p>第 16 页给出三种续查法。用量<b>超过 80%</b> 时，可以总结搜过的经过再重新出发，可以删最早 75% 的工具调用历史，也可以把此前的工具调用历史全部移走。第四种另走并行路线，独立跑多条轨迹，挑步数最少的那条。</p>
      <p>试着给第 17 页图 6 画两条线。只认作者画出的点，别沿着曲线替它补点。一组里只要有一个点同时满足步数和分数要求，就值得拿来复测。</p>
      ${lab('plot')}
      ${note('本站按图 6 的刻度重绘散点，另用形状区分策略。正文印出的 364 步、60.2 和 67.6 沿用原数。其余按点心估读，显示到整步与一位小数，判定使用显示前的读数。标尺只筛选图上的试验，不表示给单题设置上限就会得到这个分数。')}
      ${plate(17,176,678,'原图含四组散点和平滑曲线。蓝色为摘要，橙色为删前四分之三，绿色为删全部，灰色为并行取最短。','图 6。着重检查灰线和灰点的相对位置。图里没有给每个点标精确的数字。')}
      <h3>两处 60.2，读的是同一次试验吗？</h3>
      <p>第 13 页表 2 里，V3.2 没做上下文管理时为 51.4，加星号的一栏是 67.6。第 17 页正文把 67.6 归给删全部，图里约在 411 步。V3.2 做摘要时平均 364 步，得 60.2，和前者相差 7.4 分。表 2 上另一个带星的 60.2 却属于 <b>Kimi-K2-Thinking</b>。</p>
      <p>约 411 步比约 874 步少一半多，换成约 612 步的灰点，就省不到一半。三个点的得分也不同。作者没有报并行采了几条、各组用了多少 Token、搜索花了多少钱，或从提问到答完过了多久。</p>
      ${row(page(13,'表 2 · 查星号和列名'))}
      <p>到 V4，跨用户轮的思考保留规则变了，报告第 37 页却仍在 BrowseComp 使用 Discard-all。那次给搜索评测的上限是 512K 和 500 步。模型能支持的最长上下文与评测实际给的预算，也要分开记。</p>
      ${fold('counter','换成不能重新搜索的材料，再查一个对照',
        `<p>MiniMax Code 中文报告第 16 页表 6 用的是 8 段长对话里的 144 个问题。看最后两行，同一份 0.6 阈值的回放，到提问时才开关检索。能检索时平均 0.65，关掉后 0.47。主请求费用仅按其中 3 段估算，也没计后台压缩。</p>
        <p>这项对照测的是还能不能找回旧细节。它不能给 BrowseComp 的删历史策略定价。假如一个动作已经被撤回，我会把仍然有效的决定单独存好，交接后重新查证。第 16–17 页并未报告替业务保存这份记录的做法。</p>
        <p>还有两条不同的路。Anthropic 的工具调用示例先在程序里处理大量明细，再把需要的结果交回模型。OpenAI 的 Codex 循环文章则用压缩项继续对话。接续上下文、找回原文和确认一条有效决定，验收时应分别试。</p>`+
        links(ref('MiniMax/context','MiniMax · 表 6'),ref('Anth-06/tools-return','程序先接回件'),ref('OAI-01/s2','Codex · 历史与压缩')))}
      ${links(here('s2-6','三种续查与并行'),here('s6','还缺哪些证据'),ref('learn/0/2/sec-2-5','全景 · 下一个窗口带什么'))}
    </section>
    <section id="v32-scale">
      <h2>多想一会儿，到底换来了什么？</h2>
      <p>先把版本固定在 V3.2，只看七项任务开关思考后的差值。表里的 Terminal Bench 用 Claude Code。MCP-Universe 与 MCP-Mark 在作者的内部环境复测，搜索和浏览器环境可能与官方不同。</p>
      ${modeTable()}
      ${row(page(22,'看表 9 的两列及框架说明'))}
      <p>如果要先挑一类工作做对照，我会从 MCP-Mark 这样的多工具任务开始。它相差 11.5 分，SWE Verified 只差 1.0 分。第 14 页同时记下冗余自检会让部分工具任务超窗。表 9 缺少耗时、费用和误差范围，下一次要一起记录通过率、超窗次数和交付时间。</p>
      <p>表 2 中的 HLE 也有三种读法。纯文本用论文的模板是 25.1，换官方模板是 23.9。搜索任务栏则是 40.8。先查提示和工具，再比较模型。</p>
      <h3>另一条扩展路线叫 Speciale</h3>
      <p>这次换了训练方案。Speciale 只用推理数据训练，放松长度惩罚，另加证明题的数据和奖励方法。把它当作普通版上一个“多想”开关，会漏掉这些变化。</p>
      ${plate(15,185,595,'表 3。每行列出五个模型的成绩和输出 Token 千数。Codeforces 用等级分。','表 3。先看同一行括号外的成绩，再看括号里的输出量。')}
      <p>二月 HMMT，V3.2 Thinking 为 92.5，输出 19k，Speciale 为 99.2，输出 27k。看 Codeforces 则是另一番景象。Speciale 输出 77k，等级分 2701，Gemini-3.0-Pro 输出 22k，等级分 2708。输出量是对手的 3.5 倍，得分仍略低。</p>
      ${plate(1,1040,1675,'第 1 页图 1 的 HMMT 一组，Thinking 柱标 90.2，图注写 February。右边四项 Agent 任务没有 Speciale 的柱。','原图 1 · 图注写二月，V3.2 Thinking 柱上却标 90.2。表 2 和表 3 把 90.2 列在十一月。此处据两张分月表对读，原图保留。')}
      ${fold('contest','第 15 页的竞赛金牌，是一次作答的成绩吗？',
        `<p>表 4 报告 2025 年 IMO 35/42、CMO 英文版 102/126、IOI 492/600、ICPC 世界总决赛 10/12，均达到作者所列金牌水平。IOI 对应第 10 名，ICPC 对应第 2 名。</p>
        <p>附录 D 说明，竞赛生成上限 128K，不使用工具或网络。IOI 每题先采 500 份候选，过滤后挑思考最长的 50 份提交。ICPC 从 32 份候选开始筛。两项数学竞赛会生成、检查、修订。只有这套流程下的成绩，无法倒推出单次作答的通过率。</p>`+
        row(page(15,'表 4 · 每题得分与提交次数'),page(22,'附录 D · 参赛办法')))}
      <p>在最后两页正文里，作者仍列出知识覆盖、输出效率、复杂任务表现三处差距。对长任务来说，能否带着正确的材料走完最后一步，值得单独测一次。</p>
      ${links(here('s3-1','完整横向比较'),here('s9-2','复读 · 哪些条件会变'),ref('DS-17/s3-1','后续论文 · 换框架后的差异'))}
    </section>
    <section id="v32-print">
      <h2>校刊要付排，B6 的稿子还收吗？</h2>
      <p class="ft-intro">你和同事交接一本校刊。只有校样簿里编委对 <b>B6 第二版</b> 的签字能决定采用或撤稿。校样簿另存。接班人只能引用交接后能看到的材料，也可以补查。这里只排一份本机目录。</p>
      <p>沿用 V3.2 的消息规则。把窗口缩成 100 格。排版程序每次交接只检查一次占用，超过 80 格才处理工具历史。四张回单等长，各含一次查询和返回。处理时只移走指定的工具历史，任务和用户原话另留。</p>
      ${lab('print')}
      ${note('人物、校刊、格数、检查时机和签字簿都是练习设定。100 格只模拟占比，不能换算 Token。独立重演不会改动原簿。退一步只倒回本地练习。')}
      <p>试着只调换追问和检查的顺序。最后两次用户说的话完全相同。找出哪一次能直接给同事看签字，哪一次得回校样簿。再换签字本身，看看哪些变化足以推翻你的决定。</p>
      ${links(here('experiment','重走两张回件'),here('v32-points','回看搜索实验'),ref('learn/2/2/sec-2-4','工程 · 交接测试'))}
    </section>`
  }
  function mount(host){
    for(const box of host.querySelectorAll('[data-d32-lab]')){
      const id=box.dataset.d32Lab
      const [fresh,,update,,first]=labs[id]
      let state=fresh()
      const stack=[]
      const area=box.querySelector('[data-d32-sheet]'),status=box.querySelector('[role="status"]')
      const control=k=>area.querySelector(`[data-d32="${k}"]:not(:disabled)`)
      const ensure=el=>{
        if(!el)return
        const d=host.ownerDocument
        if(d.activeElement!==el)el.focus({preventScroll:true})
        const top=d.querySelector('header')?.getBoundingClientRect().bottom||0
        const r=el.getBoundingClientRect()
        if(r.top<top+12||r.bottom>window.innerHeight-28||el.hasAttribute('data-d32-focus'))
          el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})
      }
      function take(e){
        const select=e.type==='change'
        const from=e.target.closest(select?'select[data-d32]':'button[data-d32]')
        if(!from||!area.contains(from)||from.disabled)return
        const k=from.dataset.d32,v=select?from.value:null
        if(select&&(from.selectedIndex<0||state[k]===v))return
        const open=[...area.querySelectorAll('details[open]')].map(d=>d.dataset.d32Fold)
        let target=k,msg='',respond=false
        if(k==='reset'){
          stack.length=0
          state=fresh()
          target=first
          msg='这一节已重置。'
        }else if(k==='undo'){
          const item=stack.pop()
          if(!item)return
          state=item.state
          target=item.key
          msg='已退回上一步，恢复当时的条件和记录。'
        }else{
          const prev=state,before=JSON.stringify(state)
          const next={...state,past:[...state.past]}
          if(id==='print')next.read=[...state.read]
          msg=update(next,k,v)||''
          if(JSON.stringify(next)===before)return
          stack.push({state:prev,key:k})
          state=next
          respond=!msg
          if(k==='again'||k==='other'||k==='restart')target=first
          if(k==='seek')target='cite-new-'+(state.read.length-1)
        }
        featurePages.redraw(area,contents(id,state,stack.length>0),from)
        if(k!=='reset')for(const d of area.querySelectorAll('details'))if(open.includes(d.dataset.d32Fold))d.open=true
        status.textContent=msg
        const dest=respond?[...area.querySelectorAll('[data-d32-focus]')].at(-1):control(target)
        ensure(dest||control(first))
      }
      area.addEventListener('click',take)
      area.addEventListener('change',take)
    }
  }
  window.studyFeatures['DS-14']={title:'刚才那一轮，还剩下什么？',menu,render,mount}
})()
