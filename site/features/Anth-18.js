;(()=>{
  'use strict'
  const menu=[
    ['experiment','十六层星图'],['cc-files','把印片换回文件'],
    ['cc-sample','哪一题又坏了'],['cc-limits','启动画面以外'],['cc-studio','末字去了哪里']
  ]
  const button=(key,label,cls='',more='')=>`<button type="button" data-cc="${key}" class="${cls}" ${more}>${label}</button>`
  const primary=(key,label)=>button(key,label,'ft-primary')
  const reset=(key,label)=>button(key,label,'ft-reset')
  const commands=(...items)=>`<div class="ft-actions cc-commands">${items.join('')}</div>`
  const live=name=>`<p class="cc-live" role="status" aria-atomic="true" data-cc-live="${name}"></p>`
  const out=(name,html='')=>`<div data-cc-out="${name}">${html}</div>`
  const cite=(...links)=>`<p class="ft-source cc-cite">${links.map(([id,title])=>`<a href="#${id}">${title}</a>`).join('')}</p>`
  const own=(id,title)=>['source/Anth-18/'+id,title]
  const gallery=(n,title)=>`<button type="button" class="ft-text cc-zoom" data-exhibit="${n}" aria-haspopup="dialog">${title} <span aria-hidden="true">⤢</span></button>`
  const block=(id,label,body)=>`<details class="cc-log" id="${id}"><summary>${label}</summary>${body}</details>`
  const timeline=rows=>rows.length?`<ol>${rows.map(t=>`<li>${t}</li>`).join('')}</ol>`:'<p>尚无记录。</p>'
  const num=n=>String(n).padStart(2,'0')
  const many=n=>Array.from({length:n},(_,i)=>i+1)
  const list=nums=>nums.map(num).join('、')
  const layers=many(16),full=65535
  const bit=i=>1<<(i-1)
  const parts=m=>layers.filter(i=>m&bit(i))
  const label=m=>m===0?'全旧':m===full?'全新':list(parts(m))+' 新'
  const charts=['鲸尾','鹿角']
  const result=bad=>bad?'压字':'清楚'
  const joinMasks=ms=>ms.map(m=>'〔'+label(m)+'〕').join('、')
  const startChart=()=>({
    mask:full,back:[],batch:null,last:null,known:new Map([[0,false],[full,true]]),
    owners:[null,null],log:[],round:0
  })
  // The drawing and the verdict share the same coordinates. Only the solid
  // stars are checked, and the sign is wide enough for the two-character name.
  function print(sheet,mask){
    const whale=sheet===0
    const left=whale?(mask&bit(11)?137:174):127
    const width=whale?83:93
    const points=whale?[[mask&bit(3)?150:117,55]]:[
      [mask&bit(4)?143:107,47],[mask&bit(12)?204:242,66]
    ]
    const inside=points.filter(([x])=>x>left&&x<left+width)
    return {points,left,width,bad:inside.length>0,count:inside.length}
  }
  function stellar(sheet,mask){
    const {points,left,width,bad,count}=print(sheet,mask)
    const dots=sheet===0?[[12,53],[31,20],[41,49],[65,77],[87,63],[96,23],[99,85],[55,99]]:
      [[17,18],[38,43],[70,60],[55,23],[48,68],[16,78],[76,89],[94,62]]
    const contour=sheet===0?'M12 53L31 20L41 49L12 53M41 49L65 77L87 63L96 23M87 63L99 85L55 99L65 77':
      'M17 18L38 43L55 23M38 43L70 60L48 68L16 78M48 68L76 89L94 62L70 60'
    const info=charts[sheet]+'，'+(bad?count+' 颗实心星压在题签里':'实心星都在题签外')
    return `<svg viewBox="0 0 276 114" class="cc-sky" role="img" aria-label="${info}">
      <g fill="none" stroke="currentColor" stroke-width="1.4">
        <path d="M5 8h9m-4.5-4.5v9M261 8h9m-4.5-4.5v9M5 106h9m-4.5-4.5v9M261 106h9m-4.5-4.5v9"/>
        <path d="${contour}"/>
        ${dots.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.5" class="cc-hollow"/>`).join('')}
        <rect class="cc-sign" x="${left}" y="32" width="${width}" height="47"/>
        <path class="cc-sign" d="M${left+6} 36h${width-12}M${left+6} 75h${width-12}"/>
      </g>
      <text class="cc-sign-text" x="${left+width/2}" y="63" text-anchor="middle" font-size="21">${charts[sheet]}</text>
      ${points.map(([x,y])=>`<path class="cc-star" transform="translate(${x} ${y})" d="M0 -10L2 -3L8 -5L4 0L8 5L2 3L0 10L-2 3L-8 5L-4 0L-8 -5L-2 -3Z"/>`).join('')}
    </svg>`
  }
  function knownPair(sheet){
    return `<div class="cc-side">${[0,full].map(m=>`<figure>${stellar(sheet,m)}<figcaption>${label(m)} · ${result(print(sheet,m).bad)}</figcaption></figure>`).join('')}</div>`
  }
  function layout(n){
    if(n===1)return [full]
    return many(n).map(i=>layers.filter(f=>(f-i)%n===0).reduce((m,f)=>m|bit(f),0))
  }
  const teamName=n=>n===1?'16 人重印全新':n+' 人分印'
  function markBatch(state,sheet,n){
    const masks=layout(n)
    const hits=[]
    for(const m of masks){
      const {bad}=print(sheet,m)
      state.known.set(m,bad)
      if(bad)hits.push(m)
    }
    const figures=n===1?16:n
    const facts=`${teamName(n)}。印 ${figures} 张，${masks.length} 种配法，${n===1?16:hits.length} 张压字。`
    const hint=n===1?'十六张的用片完全相同，能把范围缩到哪里？':
      !hits.length?'全新图仍压字。找一找，分开后有哪种搭配再也没有印过？':
      hits.some(m=>parts(m).length>1)?'点一叠压字的片，拿掉其中一层再印。':
      '这些层各自配上其余旧片，也能把问题印出来。'
    state.batch={n,masks,hits,facts}
    state.log.push(facts+(hits.length?'压字的配法 '+joinMasks(hits)+'。':'每张都清楚。'))
    return facts+hint
  }
  function pickTray(state){
    const b=state.batch
    if(!b)return '<p class="cc-small">桌上目前只有全旧和全新两张底样。</p>'
    return `<p class="cc-small">这里只写换新的层号。点一叠，把配法放到下方灯台。</p>
      <div class="cc-tray ${b.n===1?'cc-tray-one':''}">${b.masks.map((m,i)=>{
        const bad=state.known.get(m),ids=m===full?'全新 × 16':parts(m).map(num).join('＋')
        return button('pile-'+(i+1),`<span>${ids}</span><b>${result(bad)}</b>`,'cc-pile'+(bad?' cc-inked':''),`aria-label="取${label(m)}，${result(bad)}" aria-pressed="${state.mask===m}"`)
      }).join('')}</div>`
  }
  // A minimal witness requires every proper subset, including the original.
  // The notebook only uses printouts actually on the reader's desk.
  function proof(m,known){
    if(!known.has(m))return 'unknown'
    if(!known.get(m))return 'clear'
    let missing=false
    for(let subset=(m-1)&m;;subset=(subset-1)&m){
      if(known.get(subset))return 'smaller'
      if(!known.has(subset))missing=true
      if(!subset)break
    }
    return missing?'open':'minimal'
  }
  const minimal=st=>Array.from(st.known.keys()).filter(m=>proof(m,st.known)==='minimal')
  function notebook(st){
    const exact=minimal(st)
    const smallest=exact.length?exact.map(m=>{
      const ids=parts(m)
      const controls=ids.length===1?'其余配旧片，只换这一层就压字。':
        '两层合印压字，单换 '+num(ids[0])+'、单换 '+num(ids[1])+' 都清楚。'
      return `<p><b>${label(m)}</b>　${controls}</p>`
    }).join(''):'<p>还没有。压字的那张里，少用几层新片还会压字吗？</p>'
    return `<div class="cc-cert"><b>已证实的最小组合</b>${smallest}
      <p class="cc-small">计入全旧、全新底样，已见 ${st.known.size} 种配法。这里的“最小”指退回其中任意一层或多层都不再压字，尚未测过的搭配不算清楚。</p></div>`
  }
  function setDraft(st,next){
    if(st.mask===next)return false
    st.back.push(st.mask)
    st.mask=next
    return true
  }
  function showSheet(st,sheet,guess){
    const m=st.mask
    const {bad}=print(sheet,m)
    const same=st.known.has(m)
    st.known.set(m,bad)
    st.round++
    const mark=proof(m,st.known)
    const note=mark==='clear'?(m?'只说明这次搭配清楚。把拿掉的新片放回来，还能保持吗？':'全旧和底样相符。'):
      mark==='minimal'?'退回其中任何一部分都清楚，这一组已能单独交给人复查。':
      mark==='smaller'?'桌上已有用更少新片也压字的子集。':'还没查完更小的搭配。保留同一套旧片，少换一层试试。'
    const text=`灯台第 ${st.round} 张 · ${label(m)}。预判${result(guess)}，实印${result(bad)}。`
    st.last={m,text}
    st.log.push(text+(same?'复印已有配法。':'第一次试这组。'))
    return (guess===bad?'判断吻合。':'与预判不同。')+text+note
  }
  const crew=['阿星','小禾']
  function claim(st,who,release){
    const name=crew[who],m=st.mask,held=st.owners[who]
    let note=''
    if(release){
      if(held===null)note=name+'手上没有任务。'
      else{
        note=name+'交回〔'+label(held)+'〕。仍保留原样，尚未修图。'
        st.owners[who]=null
      }
    }else if(!st.known.has(m))note='这套配法还没印过。先确认它能否印出问题。'
    else if(!st.known.get(m))note='〔'+label(m)+'〕清楚，不能据此领走压字问题。'
    else if(held===m)note=name+'已领〔'+label(m)+'〕，没有重复开单。'
    else if(held!==null)note=name+'手上还有〔'+label(held)+'〕。这里每人一次只查一组。'
    else if(st.owners[1-who]===m)note=crew[1-who]+'先领了〔'+label(m)+'〕，'+name+'得换一组。'
    else {
      st.owners[who]=m
      note=name+'领走〔'+label(m)+'〕。'+(proof(m,st.known)==='minimal'?'已有最小复现。':'这张能重现，范围还可再查。')
    }
    st.log.push(note)
    return note
  }
  function claims(st){
    const [a,b]=st.owners
    let sentence='可先领全新图，再试试两个人领同一张。'
    if(a!==null&&b!==null){
      const overlap=a&b
      const witnessed=[...st.known.keys()].find(m=>st.known.get(m)&&(m&overlap)===m)
      sentence=witnessed?'两个任务名不同，里面都含有已经能压字的〔'+label(witnessed)+'〕。两人可能在查同一件事。':
        overlap&&st.known.has(overlap)?'两组重叠的〔'+label(overlap)+'〕已经单独印过，样张清楚。只能排除这种配法单独压字，不能断言原因不同。':
        overlap?'两组重叠的〔'+label(overlap)+'〕还没单独印过，现有样张还不能说明它能否独自复现。':
        '两人各有一张能复现的样张，换新的层没有重叠。可以分头查，仍不能断言原因不同。'
    }else if(a!==null||b!==null)sentence='另一人也能重印已领走的那张，但不能同时领走同一个任务。'
    return `<ul class="cc-pair">${crew.map((p,i)=>`<li>${p}　<b>${st.owners[i]===null?'空闲':label(st.owners[i])}</b></li>`).join('')}</ul><p>${sentence}</p>`
  }
  function bench(){
    const st=startChart()
    return `<section id="experiment">
      <h2>同一张星图，分几叠印？</h2>
      <p class="ft-intro">16 个 Claude 一起写 C 编译器。等到编译 Linux 内核，大家撞见同一个错误，写出的改动还会互相覆盖。怎样才能把一件查不清的事分给几个人？</p>
      <p>先试一张少年宫的星图。每张都叠满 16 层透明片。旧片全用时清楚，全换新片时，实心星落进了题签框。你觉得哪种排法能再印出这个问题？</p>
      <div class="ft-plate cc-desk">
        <div role="group" aria-label="选择虚构星图" class="cc-switch">${charts.map((name,i)=>button('chart-'+i,name+'图','','aria-pressed="'+(i===0)+'"')).join('')}</div>
        ${live('chart')}
        ${out('originals',knownPair(0))}
        <p class="cc-small">分印时依次轮流分片。每人只把拿到的层换新，其他层用旧片。星图和分法都是纸上推演，不运行编译器。</p>
        ${commands(primary('split-16','16 人各换一层'),button('split-8','8 人各换两层'),button('split-1','16 人都印全新'))}
        ${live('team')}${out('tray',pickTray(st))}
        <div class="cc-bench">
          <h3>在灯台上拼一次</h3>
          <p class="cc-small">点层号切换新旧。灯台和上方分印分开，换片不会改掉已印的图。</p>
          <div class="cc-mat" role="group" aria-label="选择要换新的层">${layers.map(i=>button('leaf-'+i,`<span>${num(i)}</span> <b>新</b>`,'cc-leaf','aria-pressed="true"')).join('')}</div>
          ${commands(button('old','全用旧片','ft-text'),button('new','全换新片','ft-text'),button('undo','撤回配片','ft-text'))}
          <p class="cc-plan" data-cc-plan>鲸尾 · 灯台上全新</p>
          ${live('sheet')}
          ${commands(button('clean','我猜清楚，印一张'),button('stain','我猜压字，印一张'))}
          ${live('press')}${out('last')}${out('proof',notebook(st))}
        </div>
        <h3>两人能不能各领一张？</h3>
        <p>每个任务按换新的层号命名。领走灯台上能重现压字的组合，看看下一位能接什么。每人一次领一张，交回后别人能再领。</p>
        ${out('claims',claims(st))}
        <p class="cc-small" data-cc-task>现在可试领鲸尾图 · 全新</p>
        ${commands(button('take-0','阿星领'),button('take-1','小禾领'),button('free-0','阿星交回','ft-text'),button('free-1','小禾交回','ft-text'))}
        ${live('claim')}
        ${block('cc-ledger','翻看本图的印样与分工',out('runs',timeline([])))}
        ${commands(reset('clear','重置本图'),button('return','回到分印处','ft-text'))}
        ${live('clear')}
      </div>
      <p class="ft-note">切换星图会保留各自的灯台和记录。重置只清空当前图。底样始终在桌上。</p>
      <p>比较两张图，先都分给八个人，再各试十六人。即便第一轮压字的张数一样，下一轮需要几个人查，答案会一样吗？</p>
      ${cite(own('s2-4','原文精读 · 混合编译'),['source/Anth-18/cc-files','把印片换回文件'],['source/Anth-18/cc-studio','去录音室试一次'])}
    </section>`
  }
  function files(){
    return `<section id="cc-files">
      <h2>把印片换回源文件</h2>
      <p>在 2026 年 2 月 5 日的文章里，Nicholas Carlini 写到，最初有几百个测试各自失败，大家很容易分头做。测试套件通过率到 99% 后，也能把 SQLite、Redis 这样的小项目分给不同的人。可一旦目标换成「让同一个内核跑起来」，每个会话最先看到的几乎都是同一件事。</p>
      <figure class="cc-source">
        <img src="local-media/Anth-18/18-00.webp" alt="三组网格里，橙色方块逐组减少，最后只剩一块。" loading="lazy" width="2000" height="1125">
        <figcaption>${gallery(0,'放大原文首图')}　把相邻的 2×2 个橙色小格算作一块，从左至右各有 10、6、1 块。中图有一块紧贴右边。可以借它想象寻找范围如何缩小。图上没有标注这些颜色代表什么，也没有给出逐次测试的文件数。</figcaption>
      </figure>
      <p>作者拿出一套已知可用的 C 编译器 GCC，像在灯台上保留旧片。<strong>每次仍检查整个内核。变的是哪些源文件交给新编译器。</strong>实际做法是随机把大部分文件交给 GCC，剩下一小部分用新编译器。若失败，再把其中一些换回 GCC。不同的会话终于有机会各查一处。</p>
      <p>这里的“参考”也叫 Oracle，意思是试验时手边有可比较的实现。开发期间 Claude 没有互联网访问。做出一套能工作的搭配，只能说明这次搭配没有重现问题。原文第 114 行末尾还补了一句，有些文件拆开时都能用，一起才出错。作者又用缩减失败样例的方法（delta debugging）找出这样的文件对。</p>
      <p>这和逐层拿掉新片相似。就算找到了能重现的最小一对，仍要看两者如何配合，不能据此认定两份代码各错了一处。真实工程中还可能有更多层相互影响。</p>
      ${cite(own('s2-4','第 110–114 行 · 混合编译与成对失败'),['learn/2/5/sec-5-4','工程 §5.4 · 参考也会错'],['source/Anth-18/experiment','回到灯台'])}
      <h3>一张任务单能挡住什么</h3>
      <p>这个原型没有负责分配工作的 Agent。各个 Claude 在自己的容器里保留工作副本，共用一个上游 Git 仓库。在 <code>current_tasks/</code> 写一份以任务命名的文件，表示「这件我来」。两人同时抢同一件，Git 同步时让后到的换题。做完再拉取其他人的改动，处理冲突、推回、释放任务。作者说，合并冲突经常出现。</p>
      <p>灯台上按层号领走组合，是为了看清这道限制。同名认领可以挡住，两个名字仍可能指向同一处错误。也可以按不同职责分工。合并重复实现、审视 Rust 结构、写文档都有人负责。就连“提速”也分两件，一人让编译器自己更快，另一人让编译出的程序更快。</p>
      <p>OpenAI 的 Symphony 从已有工单出发，能为每个事项开工作区。遇到编译器这样的难题，先要找出值得分别开单的失败。反过来，Anthropic 10 月那篇谈主循环的文章提醒，若下一步离不开刚才的细节，反复把上下文搬给新角色也有代价。</p>
      ${cite(own('s2-2','第 75–85 行 · 认领与合并'),own('s2-5','第 118 行 · 五种专职工作'),['source/OAI-06/s2-1','Symphony · 工单与工作区'],['source/Anth-22/s2-1','何时单开上下文'],['learn/0/8/sec-8-2','全集 §8.2 · 并行案例'])}
    </section>`
  }
  const exercises=many(20)
  const samples=[[4,9],[9,16],exercises]
  const versions=['昨日','今晨']
  const sampleNames=['甲','乙','全验']
  const tests=()=>({seen:[new Map(),new Map()],log:[]})
  const fail=(v,id)=>v===0?id===4:id===16||id===18
  const readMark=(seen,id)=>!seen.has(id)?'—':seen.get(id)?'错':'过'
  function judgeSample(t,call){
    const [old,now]=t.seen
    if(!now.size)return '今晨稿一道题都还没验。先让甲、乙或全验查过今晨稿，再决定是否收稿。'
    const bad=fault(t,1),bothBad=bad.filter(i=>old.has(i)&&!old.get(i)),unseenBad=bad.filter(i=>!old.has(i))
    if(call==='accept'){
      if(bad.length)return `不能收稿。今晨已查出第 ${list(bad)} 题未过，本馆要求 20 题全过才收。`
      if(now.size<20)return `现在还不能收稿。今晨只看了 ${now.size}/20 题，未查的 ${20-now.size} 题仍可能藏着失败。`
      return '收稿依据成立（本例无此情况）。'
    }
    if(call==='hold'){
      if(!bad.length)return `目前看过的 ${now.size} 题全过，尚未发现未过题；应该先补查剩余 ${20-now.size} 题，而不是凭空搁置。`
      const reg=bothBad.length?`第 ${list(bothBad)} 题昨日过、今晨错，可确认为新增失败。`:''
      const pend=unseenBad.length?`第 ${list(unseenBad)} 题昨日尚未查过，只能记为今晨未过，还不能断言是新增回归。`:''
      return `决定成立，先搁下今晨稿。${reg}${pend}`
    }
    if(call==='more'){
      if(bad.length)return `已经查出今晨第 ${list(bad)} 题未过，已足够先搁下今晨稿；补查昨日对照仅用于判断它是不是新增回归。`
      if(now.size===20)return '今晨 20 题已全验完，无需继续抽查。'
      return `判断准确。当前抽样只覆今晨 ${now.size}/20 题，还剩 ${20-now.size} 题未看，不能把局部通过当成整本可收。`
    }
    // call === 'regress'
    if(!bad.length)return '今晨还没查出未过题，谈不上新增回归。'
    if(bothBad.length&&!unseenBad.length)return `判断成立：第 ${list(bothBad)} 题昨日通过、今晨失败，两版可逐题对照。`
    if(bothBad.length&&unseenBad.length)return `只确认了一部分：第 ${list(bothBad)} 题昨日过、今晨错，可记为新增回归；但第 ${list(unseenBad)} 题昨日还没看过，需补查昨日对应题再定。`
    return `还不能断言是新增回归：今晨第 ${list(unseenBad)} 题在昨日稿中还没看过，先补查昨日对应题再定。`
  }
  function examGrid(t){
    return exercises.map(id=>`<div class="cc-case"><span>${num(id)}</span>${t.seen.map(s=>`<b class="${s.get(id)?'cc-fault':''}">${readMark(s,id)}</b>`).join('')}</div>`).join('')
  }
  const fault=(t,v)=>exercises.filter(i=>t.seen[v].get(i))
  function findings(t){
    const [old,now]=t.seen
    const both=exercises.filter(i=>old.has(i)&&now.has(i))
    const worse=both.filter(i=>!old.get(i)&&now.get(i))
    const better=both.filter(i=>old.get(i)&&!now.get(i))
    const odd=fault(t,1).filter(i=>!old.has(i))
    const report=`昨日已看 ${old.size}/20，今晨已看 ${now.size}/20。两版能逐题比的有 ${both.length} 道。`
    const pair=[better.length?'昨日错、今晨过：'+list(better)+'。':'',worse.length?'昨日过、今晨错：'+list(worse)+'。':'',
      odd.length?'今晨错、昨日未看：'+list(odd)+'。':''].join('')
    const status=now.size===0?'今晨稿尚未抽验。':fault(t,1).length?'今晨已查出的未过题：'+list(fault(t,1))+'。':
      now.size===20?'今晨 20 题已全验完且均通过。':'今晨已看的 '+now.size+' 题暂未见错，尚有 '+(20-now.size)+' 题未查。'
    return {report,pair,status}
  }
  function totals(t){
    const {report,pair,status}=findings(t)
    return `<p>${report}</p>${pair?`<p>${pair}</p>`:''}<p><strong>${status}</strong></p>`
  }
  function examine(st,v,agent){
    const selected=samples[agent],seen=st.seen[v]
    const more=selected.filter(i=>!seen.has(i))
    for(const i of selected)seen.set(i,fail(v,i))
    const wrong=selected.filter(i=>seen.get(i))
    const take=versions[v]+' · '+(agent===2?'全验 20 题':sampleNames[agent]+'抽 '+list(selected))+'。'
    const what=take+(wrong.length?wrong.map(i=>'ERROR '+num(i)+' '+({4:'缺图名',16:'漏页码',18:'图名重复'}[i])).join('，')+'。':'本次全过。')+'新看 '+more.length+' 题。'
    const {report,pair,status}=findings(st)
    st.log.push(what+report+pair+status)
    return what+(more.length===0?'重复看同一版的这些题，覆盖不变。':'')+report+(pair?' '+pair:'')
  }
  function sample(){
    const t=tests()
    return `<section id="cc-sample">
      <h2>换一位接班，哪一题又坏了？</h2>
      <p>作者每轮都让一个新会话接手，靠 README、进度和失败记录找回方向。外面的循环也曾被会话意外停掉。要让工作持续，先得让接手的人知道上回查了什么，眼下还差什么。</p>
      <p>上面换的是<strong>谁来编译哪些文件</strong>，现在换的是<strong>先跑哪些测试</strong>。原文的快速模式 <code>--fast</code> 抽 1% 或 10%。同一个 Agent 反复看到固定的一批，换虚拟机则随机抽。接班人说「我这儿过了」，你会收下今晨的稿吗？</p>
      <div class="ft-plate cc-exam">
        <p>另一本图录有 20 道校对题，本馆要今晨稿全过才收。甲乙各抽 10%，两份样本已抽好。先让甲对比两版，再让乙补查。调换次序也可以。</p>
        <div class="cc-test-actions">
        ${samples.map((s,i)=>`<div><span>${i===2?'全验':sampleNames[i]+' · '+list(s)}</span>
          ${versions.map((v,j)=>button('test-'+i+'-'+j,v,'','aria-label="'+sampleNames[i]+'查'+v+'"')).join('')}</div>`).join('')}
        </div>
        ${live('test')}
        <p class="cc-small">题号下方从左到右是昨日、今晨。「—」表示没看过。不同人重复看同一题，只算一次覆盖。</p>
        <div class="cc-cases" data-cc-out="cases">${examGrid(t)}</div>
        ${out('counts',totals(t))}
        <p class="cc-small"><b>按当前看到的覆盖，怎么判今晨稿？</b></p>
        ${commands(button('judge-accept','可以收稿'),button('judge-more','样本未全，先补查'),button('judge-hold','先搁下今晨稿'),button('judge-regress','确认是新增回归'))}
        ${live('judge')}
        ${block('cc-testlog','回看每次验了什么',out('reports',timeline([])))}
        ${commands(reset('reset-test','重做这次校对'))}
        ${live('exam-reset')}
      </div>
      <p class="ft-note">题号和收稿条件是教学假设。跨虚拟机随机抽样可能重合，某一轮未必覆盖全部用例。原文没有给出快测漏掉多少次失败。</p>
      <p>作者只往眼前送几行汇总，详细记录另存，错误标志和原因放在同一行。进度偶尔报一次，避免会话耗在反复跑测试上。后来加功能时常常破坏已有功能，他又收紧了持续集成（CI）检查。即便如此，文末仍有回归的记录。</p>
      ${cite(own('s2-1','第 51、66 行 · 会话如何接续'),own('s2-3','第 93–106 行 · 快测与日志'),own('s6','第 142 行 · 仍有回归'))}
    </section>`
  }
  function limits(){
    return `<section id="cc-limits">
      <h2>这张启动画面证明了多少？</h2>
      <figure class="cc-source">
        <img src="local-media/Anth-18/18-01.jpeg" alt="演示缩略图里能看到 riscv-pmu-sbi 字样和启动 /init 的一行，下方是命令提示符。" loading="lazy" width="1280" height="720">
        <figcaption>${gallery(1,'放大演示缩略图')}　找 <code>riscv-pmu-sbi</code> 和 <code>Run /init as init process</code>。内核版本、另外两种架构和汇编器的来源，要回到作者的 Evaluation 才知道。</figcaption>
      </figure>
      <p>作者从早期 Opus 开始就在做这项压测。按他的描述，4.5 已能通过大型测试套件，却还编不了真实的大项目。到 Opus 4.6，约 10 万行、用 Rust 写的 C 编译器能在 x86、ARM 和 RISC-V 上构建可启动的 Linux 6.9。还编过 QEMU、FFmpeg，甚至能编译并运行 Doom。多数编译器测试套件的通过率达到 99%，其中包括 GCC torture。这个比例的分母不是所有 C 项目。</p>
      <dl class="cc-budget">
        <div><dt>16 个 Agent</dt><dd>两周，近 2,000 次 Claude Code 会话</dd></div>
        <div><dt>输入 20 亿 Token</dt><dd>输出 1.4 亿 Token</dd></div>
        <div><dt>略低于 2 万美元</dt><dd>整个项目的 API 费用，缺少同预算单 Agent 对照</dd></div>
      </dl>
      <p>编译器本身只依赖 Rust 标准库，完整演示还借了别的工具。x86 启动要用的 16 位代码超过 60 KB，而限制是 32 KB，这一步仍调用 GCC。ARM 和 RISC-V 没有这项回退。演示也用了 GCC 的汇编器和链接器。即使打开全部优化，生成的程序仍不如 GCC 关闭优化后的产物高效。</p>
      <p>作者担心有人看见测试通过就部署自己没核验过的代码。若今天决定是否增加人手，我会给两队相同的验收条件，分别记下第一次能独立复现的时间、重复修过几次、整体验收结果和总用量。若只多出几份相同的失败记录，我会先改试验，再考虑增员。</p>
      ${cite(own('s3-1','第 124–144 行 · 规模、产物与限制'),own('s4','第 154 行 · 谁核验过结果'),['learn/1/9/sec-9-2','产品 §9.2 · 人还要核多久'],['source/DS-17/s2-6','另一种同题限时对照'])}
    </section>`
  }
  // Four edit combinations on recording 17. Rehearsal 71 has the same
  // words, but the singer's timing differs. Its result is a separate fact.
  const takes=[
    null,{src:17,a:false,b:false},{src:17,a:true,b:false},{src:71,a:false,b:true},
    {src:17,a:true,b:true},{src:17,a:false,b:true}
  ]
  const takeName=id=>'第 '+id+' 条'
  const takeMethods=id=>(takes[id].a?'新':'旧')+'降噪 ＋ '+(takes[id].b?'新':'旧')+'收尾'
  const lost=(id,variant)=>id===4||id===variant
  const evidenceName=(id,v)=>'引用'+takeName(id)+'，'+takes[id].src+' 号，'+takeMethods(id)+'，'+(lost(id,v)?'缺字':'保留')
  const work={old:'先查旧流程',a:'先查降噪',b:'先查收尾',pair:'合查两步怎样配合'}
  const draft=()=>({use:[],action:'',message:''})
  const studioStart=()=>({more:false,baseDone:false,variant:0,answers:[draft(),draft(),draft(),draft(),null,draft()],log:[]})
  const answer=s=>s.answers[s.variant]
  const tapeRow=id=>`<label data-cc-tape="${id}" ${id===5?'hidden':''}>
    <input type="checkbox" data-cc-proof="${id}" aria-label="${evidenceName(id,0)}">
    <span>${takeName(id)} · ${takes[id].src} 号 <small>${takeMethods(id)}</small></span>
    <b>${lost(id,0)?'缺字':'保留'}</b></label>`
  function addTake(s,n){
    const repeat=n!==5||s.more
    if(n===5)s.more=true
    const line='补听 17 号 · '+takeMethods(n)+'，'+(lost(n,0)?'末字缺了':'末字还在')+'。'+(repeat?'与'+takeName(n)+'相同，没有增加新的对照。':'已放进第 5 条。')
    s.log.push(line)
    return line
  }
  function checkTapes(s){
    const v=s.variant,entry=answer(s)
    const {action,use}=entry
    if(!action||!use.length)return !action&&!use.length?'还没选录音和分工。':!action?'已勾录音，分工尚未确定。':'先勾出能支持这项分工的录音。'
    if(!s.more){
      const extra3=use.includes(3)?'第 3 条的台词一样，原声却来自另一次录音。':''
      if(action==='old')return extra3+'眼前第 1 条（旧降噪＋旧收尾）已经显示末字保留，和「先查旧流程」直接矛盾；同时 17 号还缺一种组合未听，仍须先补听。'
      if(action==='a')return extra3+'眼前第 2 条（新降噪＋旧收尾）已经显示末字保留，仅凭现有记录不能归给「先查降噪」；同时 17 号还缺一种组合未听，仍须先补听。'
      if(action==='b')return extra3+'选「先查收尾」等于假定 17 号「旧降噪＋新收尾」会缺字，但这一条还没听过。先补听这一组合，再判断是否归给收尾。'
      return extra3+'17 号的处理组合还缺一种。先补听，不能把没听过的一条当成保留了末字。'
    }
    const target=v===1?'old':v===2?'a':v===5?'b':'pair'
    const must={old:[1],a:[1,2],b:[1,5],pair:[1,2,4,5]}[target]
    const extra=use.filter(i=>!must.includes(i)),short=must.filter(i=>!use.includes(i))
    const good=target===action,basis=!short.length&&!extra.length
    if(good&&basis){
      const facts={
        pair:'第 1 条用旧流程时末字还在。第 2、5 条各换一步也保留，只有第 4 条两步都换才丢字。',
        a:'第 1 条完整，第 2 条只换降噪就丢字，先让降噪师复查这一步。',
        b:'第 1 条完整，第 5 条只换收尾就丢字，先让收尾师复查这一步。',
        old:'第 1 条只用旧流程就丢字。17 号原声完整，得先查旧流程，不能把它当可靠对照。'
      }[target]
      if(!v){
        s.baseDone=true
        return '分工有据。'+facts+'合查这次配合，尚不能断定是哪一步写错了。再改一条录音试试。'
      }
      if(v===3)return '分工和证据仍然成立。变化只发生在 71 号，17 号的派法没有改变。另换一条试试。'
      return '这次可以改派。'+facts+'其余录音的结果没有被改写。'
    }
    const why=target==='old'?'先看不使用任何新工序时，参照还能不能用。':
      action==='old'?'第 1 条保留了末字，什么证据支持先查旧流程？':
      action==='pair'?'两步一起确实会丢字。有没有用更少的新工序也会丢字的一条？':
      '单换'+(action==='a'?'降噪':'收尾')+'的 17 号录音里，末字还在吗？'
    const hint=[]
    if(extra.includes(3))hint.push('第 3 条来自 71 号，唱词相同，停顿不同。')
    if(!short.length&&extra.some(i=>i!==3))hint.push('有多勾的录音。哪条拿掉也能说明先查哪里？')
    else if(short.length&&extra.some(i=>i!==3))hint.push('所勾记录里有非必需的 17 号录音，且仍缺必需对照，尚不支持该分工。')
    if(short.includes(1))hint.push('少了旧流程的对照。')
    if(short.some(i=>i!==1))hint.push('还少了能说明最少要换几步的记录。')
    if(good)return '分工可以保留，再查证据。'+hint.join('')
    return (basis?'录音选得有用，分工还要再看。':'分工和证据都要再看。')+why+hint.join('')
  }
  function studio(){
    return `<section id="cc-studio">
      <h2>《渡口》的最后一个字去了哪里？</h2>
      <p class="ft-intro">广播剧唱到「一叶小舟」。录音师换了降噪和收尾两道工序，新片里的「舟」听不见了。降噪师和收尾师各拿一段试听来，说自己单改这一步没问题。</p>
      <p>正片用 17 号原声。71 号是另唱的一遍，停顿略短。两份原声都唱全了。以下是虚构的听音记录，每条都按先降噪、再收尾处理。</p>
      <div class="ft-plate cc-studio">
        <p>只查 17 号。找出<strong>最少要换几道工序</strong>才会丢字。只换一步就丢字，先让那位师傅复查。连旧流程也丢字，先查旧流程。</p>
        <div id="cc-whatif" hidden>
          <p>第一份分工已经留底。让一条原来完整的录音也丢掉末字，其他不变。能不能让这次的分工改变？</p>
          <label class="cc-select">这次只改哪条<select id="cc-variant">
            <option value="0">原来的记录</option>${[1,2,3,5].map(i=>`<option value="${i}">${takeName(i)}改为缺字</option>`).join('')}
          </select></label>
          ${live('variant')}
        </div>
        <fieldset class="cc-tapes"><legend>勾出足以判断的最少几条，须含旧流程对照</legend>${many(5).map(tapeRow).join('')}</fieldset>
        <p class="cc-small" data-cc-selection>尚未勾选。</p>
        <div id="cc-listen">
          <label class="cc-select">资料不齐，可补听 17 号<select id="cc-request"><option value="">选择两步用哪一版</option>
            ${[1,2,5,4].map(id=>`<option value="${id}">${takeMethods(id)}</option>`).join('')}</select></label>
          ${commands(button('play','按这个组合补听'))}
          ${live('listen')}
        </div>
        <fieldset class="cc-work"><legend>先请谁来查？</legend>
          ${Object.entries(work).map(([id,t])=>`<label><input type="radio" name="cc-work" value="${id}">${t}</label>`).join('')}
        </fieldset>
        ${commands(primary('verify','核对分工'),reset('retry','重答本轮'))}
        ${live('review')}
        <div id="cc-next" hidden>${commands(button('switch','改一条记录再试'))}</div>
        ${block('cc-takelog','核对补听与历次分工',out('tapelog',timeline([])))}
        ${commands(reset('reset-studio','重置录音室'))}
        ${live('studio-reset')}
      </div>
      <p>这件事还有个前提。要是每次让演员重唱，差异可能来自唱法。2026 年 11 月，Anthropic 写到迁移 Messages API 时遇到的类似困难。他们让模型只推理一次，再把同一份输出给 Rust 端重放，才有条件比较前后两套处理过程。</p>
      ${cite(['source/Anth-19/s2-3','另一个案例 · 固定推理输出'],own('s9-2','回看分工的适用条件'),['source/Anth-18/experiment','回到两张星图'])}
    </section>`
  }
  function mount(host){
    const get=s=>host.querySelector(s)
    const all=s=>Array.from(host.querySelectorAll(s))
    const ctl=id=>get('[data-cc="'+id+'"]')
    const painted=new Map(),journals=new Map()
    function put(id,html){
      if(painted.get(id)===html)return
      get('[data-cc-out="'+id+'"]').innerHTML=html
      painted.set(id,html)
    }
    function journal(id,rows){
      const past=journals.get(id)
      const node=get('[data-cc-out="'+id+'"]')
      if(past?.rows===rows&&past.length===rows.length)return
      if(past?.rows===rows&&past.length>0){
        const line=node.ownerDocument.createElement('li')
        line.textContent=rows[rows.length-1]
        node.firstElementChild.append(line)
      }else node.innerHTML=timeline(rows)
      journals.set(id,{rows,length:rows.length})
    }
    const area=id=>get('[data-cc-live="'+id+'"]')
    const empty=(...ids)=>{for(const id of ids)area(id).textContent=''}
    const jump=el=>{
      el.focus({preventScroll:true})
      el.scrollIntoView({block:'center',behavior:'instant'})
    }
    function announce(target,id,message){
      const box=area(id)
      box.textContent=message
      const edge=window.innerHeight-18
      const rect=box.getBoundingClientRect()
      const active=target.getBoundingClientRect()
      if(rect.bottom>edge&&rect.top>active.top){
        const room=Math.max(0,active.top-98)
        const move=Math.min(room,rect.bottom-edge)
        if(move>0)window.scrollBy({top:move,behavior:'instant'})
      }
      if(active.top<104&&active.height)target.scrollIntoView({block:'center',behavior:'instant'})
    }
    let sheet=0,chartsState=charts.map(startChart),t=tests(),s=studioStart()
    const chosen=()=>chartsState[sheet]
    function displayChart(replace=false){
      const st=chosen()
      if(replace){
        charts.forEach((_,i)=>ctl('chart-'+i).setAttribute('aria-pressed',String(i===sheet)))
        put('originals',knownPair(sheet))
        put('tray',pickTray(st))
      }
      if(st.batch)st.batch.masks.forEach((m,i)=>ctl('pile-'+(i+1)).setAttribute('aria-pressed',String(st.mask===m)))
      for(const i of layers){
        const el=ctl('leaf-'+i),on=!!(st.mask&bit(i))
        el.setAttribute('aria-pressed',String(on))
        el.querySelector('b').textContent=on?'新':'旧'
      }
      get('[data-cc-plan]').textContent=charts[sheet]+' · 灯台上'+label(st.mask)
      get('[data-cc-task]').textContent='现在可试领'+charts[sheet]+'图 · '+label(st.mask)
      put('last',st.last?`<figure class="cc-last">${stellar(sheet,st.last.m)}<figcaption>上次亲手印的图<br>${st.last.text}</figcaption></figure>`:'')
      put('proof',notebook(st))
      put('claims',claims(st))
      journal('runs',st.log)
    }
    function actChart(target,key,n){
      const st=chosen()
      empty('chart','sheet','press','claim','clear')
      if(key==='chart'||key==='clear'){
        if(key==='clear'){
          chartsState[sheet]=startChart()
          get('#cc-ledger').open=false
        }else sheet=n
        displayChart(true)
        const next=chosen()
        area('team').textContent=next.batch?.facts||''
        const text=charts[sheet]+'图。'+(key==='clear'?'本图的印样和分工已重置，另一张图不变。':
          '灯台上'+label(next.mask)+'，已有 '+next.log.length+' 条记录。')
        announce(target,key,text)
      }else if(key==='return'){
        jump(ctl('split-16'))
      }else if(key==='split'){
        const message=markBatch(st,sheet,n)
        displayChart(true)
        announce(target,'team',message)
      }else if(key==='take'||key==='free'){
        const note=claim(st,n,key==='free')
        displayChart()
        announce(target,'claim',note)
      }else if(key==='clean'||key==='stain'){
        const note=showSheet(st,sheet,key==='stain')
        displayChart()
        announce(target,'press',note)
      }else{
        let message=''
        if(key==='undo'){
          if(st.back.length){st.mask=st.back.pop();message='撤回一步，灯台上'+label(st.mask)+'。印样和分工不变。'}
          else message='没有可撤的配片。已印记录保留。'
        }else{
          const m=key==='pile'?st.batch.masks[n-1]:key==='leaf'?st.mask^bit(n):key==='old'?0:full
          const changed=setDraft(st,m)
          message=(changed?'灯台已换成':'灯台已是')+label(m)+'。'+(key==='pile'?'这是上方分印的配法。':'还没另印。')
        }
        displayChart()
        if(key==='pile'){
          area('sheet').textContent=message
          const mat=get('.cc-bench h3')
          mat.tabIndex=-1
          jump(mat)
        }else if(key==='leaf'){
          // The toggle itself announces the value. Scrolling on each flip
          // would move the next layer out from under a finger.
          area('sheet').textContent='灯台上 '+parts(st.mask).length+' 层新片。还没另印。'
        }else announce(target,'sheet',message)
      }
    }
    function actTest(target,key,n,v){
      if(key==='judge'){
        const code=target.dataset.cc.slice(6)
        const msg=judgeSample(t,code)
        t.log.push('判读（'+target.textContent+'）：'+msg)
        journal('reports',t.log)
        empty('test','exam-reset','judge')
        announce(target,'judge',msg)
        return
      }
      const clear=key==='reset'
      if(clear){t=tests();get('#cc-testlog').open=false}
      const message=clear?'已清空两版的校对记录。':examine(t,v,n)
      put('cases',examGrid(t))
      put('counts',totals(t))
      journal('reports',t.log)
      empty('test','exam-reset','judge')
      announce(target,clear?'exam-reset':'test',message)
    }
    function showSelection(){
      const ids=answer(s).use
      get('[data-cc-selection]').textContent=ids.length?'已勾第 '+ids.join('、')+' 条。':'尚未勾选。'
    }
    function paintStudio(){
      const a=answer(s)
      get('#cc-whatif').hidden=get('#cc-next').hidden=!s.baseDone
      get('#cc-listen').hidden=s.baseDone
      if(s.baseDone)empty('listen')
      get('#cc-variant').value=String(s.variant)
      for(const i of many(5)){
        const row=get('[data-cc-tape="'+i+'"]')
        row.hidden=i===5&&!s.more
        row.querySelector('input').checked=a.use.includes(i)
        row.querySelector('input').setAttribute('aria-label',evidenceName(i,s.variant))
        row.querySelector('b').textContent=lost(i,s.variant)?(i===s.variant?'改为缺字':'缺字'):'保留'
      }
      showSelection()
      for(const el of all('[name="cc-work"]'))el.checked=el.value===a.action
      area('review').textContent=a.message
      journal('tapelog',s.log)
    }
    function actStudio(target,key){
      empty('variant','studio-reset')
      if(key==='switch'){
        jump(get('#cc-variant'))
        return
      }
      if(key==='reset'){
        s=studioStart()
        get('#cc-takelog').open=false
        get('#cc-request').value=''
        empty('listen')
        paintStudio()
        announce(target,'studio-reset','已回到最初四条录音。补听和分工记录已清空。')
        return
      }
      if(key==='play'){
        const n=Number(get('#cc-request').value)
        const text=n?addTake(s,n):'先选择这次降噪和收尾各用哪一版。'
        if(n){
          answer(s).message=''
          paintStudio()
        }
        announce(target,'listen',text)
        return
      }
      if(key==='retry'){
        s.answers[s.variant]=draft()
        paintStudio()
        announce(target,'review','清空本轮勾选和分工，试听与历次判断保留。')
        return
      }
      const a=answer(s)
      a.message=checkTapes(s)
      if(a.action&&a.use.length){
        s.log.push((s.variant?takeName(s.variant)+'改为缺字':'原记录')+' · '+(s.more?'已有 5 条':'只有 4 条')+
          '。选第 '+a.use.join('、')+' 条，'+work[a.action]+'。'+a.message)
      }
      paintStudio()
      announce(target,'review',a.message)
    }
    host.addEventListener('click',e=>{
      const el=e.target.closest('button[data-cc]')
      if(!el)return
      const [key,n,v]=el.dataset.cc.split('-')
      if(el.closest('#experiment'))actChart(el,key,Number(n))
      else if(el.closest('#cc-sample'))actTest(el,key,Number(n),Number(v))
      else if(el.closest('#cc-studio'))actStudio(el,key)
    })
    host.addEventListener('change',e=>{
      const el=e.target
      if(!el.closest('#cc-studio'))return
      empty('studio-reset','variant')
      if(el.id==='cc-variant'){
        s.variant=Number(el.value)
        paintStudio()
        area('variant').textContent=s.variant?takeName(s.variant)+'现在缺字。其余四条仍用原记录。':'返回原来的五条，改动另存。'
      }else if(el.id==='cc-request'){
        empty('listen')
      }else{
        const a=answer(s)
        if(el.name==='cc-work')a.action=el.value
        if(el.matches('[data-cc-proof]')){
          a.use=all('[data-cc-proof]:checked').map(t=>Number(t.dataset.ccProof))
          showSelection()
        }
        a.message=''
        empty('review')
      }
    })
  }
  window.studyFeatures['Anth-18']={
    title:'十六组各印一张星图，哪组能重现错误？',menu,
    render(){return bench()+files()+sample()+limits()+studio()},
    mount
  }
})()
