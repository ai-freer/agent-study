;(()=>{
  'use strict'
  const menu=[['experiment','谁来补这个字'],['g8-modes','谁接下一句'],['g8-bridge','把样交给云端'],['g8-check','三条路值得画图吗'],['g8-radio','电台还在连线']]
  const button=(key,label,more='')=>`<button type="button" data-g8="${key}" ${more}>${label}</button>`
  const main=(k,t)=>button(k,t,'class="ft-primary"')
  const choose=(k,t,on)=>button(k,t,`aria-pressed="${on}"`)
  const bar=(...items)=>`<div class="ft-actions g8-actions">${items.join('')}</div>`
  const group=(id,caption,body)=>`<details data-g8-fold="${id}"><summary>${caption}</summary>${body}</details>`
  const links=(...items)=>'<p class="ft-source g8-sources">'+items.map(([h,t])=>`<a href="#${h}">${t}</a>`).join(' ')+'</p>'
  const src=(id,t)=>['source/Goog-08/'+id,t]
  const say=(s,h,t)=>{s.note=[h,t]}
  const reply=(s,id)=>s.note?`<div class="g8-note"><strong data-g8-result tabindex="-1" aria-describedby="g8-${id}-why">${s.note[0]}</strong>
    <div id="g8-${id}-why">${s.note[1]}</div></div>`:''
  const logbook=notes=>'<ol class="g8-log">'+notes.map(t=>'<li>'+t+'</li>').join('')+'</ol>'
  const modes=['chat','task','single-turn']
  const styles=['朱文','白文']
  const name=x=>'林'+(x.letter||'□')
  const describe=x=>name(x)+'藏书 · '+styles[+x.white]
  const sign=x=>x.no+' 号单 · 第 '+x.job+' 次排字'
  const clerk='柜台'
  const maker='排字师'
  const writing=x=>x.letter==='舟'?'小舟的舟':'绿洲的洲'
  // A proof in reading order: right column first. The printed caption
  // remains independent of fonts, contrast settings and the drawing.
  function impression(x){
    const label=x.letter?describe(x):'林字下空一格，左列藏书'
    const letters=['林',x.letter||'','藏','书']
    return `<svg class="g8-print${x.white?' g8-negative':''}" viewBox="0 0 156 156" role="img" aria-label="${label}">
      <path class="g8-field" d="M7 6 L48 7 71 6 103 7 149 6 150 48 149 83 150 121 149 149 112 150 81 149 35 150 6 149 7 106 6 78 7 34Z"/>
      <path class="g8-rim" d="M13 59V13H63M68 13H143V101M143 106V143H123M118 143H13V64"/>
      ${letters.map((ch,i)=>{
        const a=i<2?110:46,b=i%2?110:46
        return ch?`<text x="${a}" y="${b+20}" text-anchor="middle">${ch}</text>`:
          `<rect x="${a-24}" y="${b-24}" width="48" height="48" class="g8-gap"/>`
      }).join('')}
    </svg>`
  }
  const fresh=()=>({no:1,phase:'prep',letter:'',white:false,job:0,mode:'',held:null,checks:null,
    clerkQs:0,makerQs:0,hand:0,notes:[],past:[],note:null})
  const log=(s,t)=>s.notes.push(t)
  const counts=s=>`尝试排字 ${s.job} 次 · 补问 ${s.clerkQs+s.makerQs} 次（柜台 ${s.clerkQs}，排字师 ${s.makerQs}） · 手动交回 ${s.hand} 次`
  const current=s=>`第 ${s.job} 次 · ${s.mode}`
  const made=s=>({no:s.no,job:s.job,white:s.white,letter:s.letter})
  const owner=s=>s.phase==='talk'||s.phase==='asking'?maker:clerk
  const sample=s=>s.held?sign(s.held)+'，'+describe(s.held):'还没有印样'
  function handIn(s,manual){
    if(manual)s.hand++
    s.checks=null
    s.held=made(s)
    s.phase='back'
    log(s,`${current(s)}，${manual?'手动':'自动'}交回${describe(s)}。`)
    say(s,manual?'印样这才回到柜台。':'印样自动回到柜台。',
      `${describe(s)}。${s.mode==='single-turn'?'单上已有姓名，排字师没向顾客发问。':manual?'这一段对话结束了。':'这次委托已完成。'}下一句由柜台接。`)
  }
  function setType(s){
    if(s.mode!=='chat')return handIn(s,false)
    s.phase='talk'
    log(s,current(s)+'，排出'+describe(s)+'，仍在排字处。')
    say(s,'印样出来了，排字师还在听。',describe(s)+'。顾客现在可以请他换个印法。要结束这段对话，得明确交回柜台。')
  }
  function ask(s,person){
    const counter=person===clerk
    s.phase=counter?'counter':'asking'
    if(counter)s.clerkQs++
    else s.makerQs++
    log(s,person+'问顾客，名字里的 zhōu 写哪个字？')
    say(s,person+'问，“您名字里的 zhōu 怎么写？”',
      counter?'问题从柜台发出。收到字以后，还得把补好的单子交给排字师。':
        s.mode==='chat'?'顾客已经和排字师直接聊上了。':'排字师在核对这张单上缺的字。')
  }
  function missing(s,why){
    s.phase='gap'
    log(s,current(s)+'，'+why+'柜台只收到缺字说明。')
    say(s,'单子回来了，印样没回来。',why+'柜台可以自己补问，再把单子派出去。')
  }
  const verdict=(x,k)=>k==='book'?x.letter==='洲':x.white
  const checks={book:'核姓名',paper:'核印法'}
  const result=(x,k)=>k==='book'?
    '名册写林洲，印样是'+name(x)+'。':
    '样纸指定白文，收到的是'+styles[+x.white]+'。'
  function examine(s,k){
    s.checks.push(k)
    const good=verdict(s.held,k)
    const text=result(s.held,k)
    log(s,checks[k]+'回柜。'+text)
    const remaining=Object.keys(checks).find(i=>!s.checks.includes(i))
    if(remaining)return say(s,checks[k]+(good?'相符。':'不合。'),text+checks[remaining]+'还没回，先不下整单结论。')
    const wrong=s.checks.filter(i=>!verdict(s.held,i))
    const why=!wrong.length?'这张样符合书会的两条要求。顾客只要试样，不能据此开刻。':
      wrong.length===2?'名字和印法各有一处要核。先改哪处都可以。':
      wrong[0]==='book'?'印法相符。名字与名册不同，别替本人改字。':'姓名相符。印法还得再换。'
    say(s,wrong.length?'两路都回来了，还有'+(wrong.length===1?'一':'两')+'处不符。':'两路都回来了，这张能留作试样。',text+why)
    log(s,why)
  }
  function shopAct(s,k){
    if(k.startsWith('prefill-')){
      s.letter=k.slice(8)==='none'?'':k.slice(8)==='boat'?'舟':'洲'
      s.note=null
    }else if(modes.includes(k)){
      s.job++
      s.mode=k
      s.checks=null
      log(s,current(s)+'。柜台送来'+describe(s)+'。')
      if(s.letter)return setType(s)
      if(k==='single-turn')return missing(s,'排字师不能向顾客提问，按约定自动交回缺字说明。')
      ask(s,maker)
    }else if(k==='boat'||k==='land'){
      s.letter=k==='boat'?'舟':'洲'
      log(s,'顾客向'+(s.phase==='counter'?clerk:maker)+'说明，是'+writing(s)+'。')
      if(s.phase==='counter'){
        s.phase='prep'
        say(s,'柜台写下了“'+name(s)+'”。','手上是补过字的单子。请再派一次，看看这次还会不会有人补问。')
      }else setType(s)
    }else if(k==='skip'){
      log(s,'顾客暂不回答。')
      if(s.phase==='counter'){
        s.phase=s.held?'back':'gap'
        say(s,'顾客暂不答复。',s.held?'柜台保留原样和刚才的核对记录。':'缺字说明还在，没再派单。')
      }else{
        const manual=s.mode==='chat'
        if(manual)s.hand++
        missing(s,manual?'顾客没补字，这次手动结束了对话。':'顾客没有答复。本店约定到这里结束委托，自动交回。')
      }
    }else if(k==='clerk')ask(s,clerk)
    else if(k==='repeat'){
      s.phase='prep'
      say(s,'同一张缺字单，再派一次。','刚才的缺字说明和问话记录都保留。')
    }else if(k==='reverse'){
      s.white=!s.white
      if(s.phase==='talk'){
        log(s,'顾客直接请排字师改成'+styles[+s.white]+'。')
        setType(s)
      }else{
        s.phase='prep'
        s.checks=null
        log(s,'柜台接到新要求，另试'+styles[+s.white]+'。旧样仍在柜台。')
        say(s,'柜台接到了换印法的要求。','试'+styles[+s.white]+'得另派一次。先前交回的是'+describe(s.held)+'。')
      }
    }else if(k==='hand')handIn(s,true)
    else if(k==='inspect'){
      s.checks=[]
      log(s,'同时把'+describe(s.held)+'交给核名和核印法的两个助手，各用 single-turn。')
      say(s,'两项检查同时开始。','两位助手各看一件事，都不向顾客提问。你可以决定哪一路先回。')
    }else if(k==='book'||k==='paper')examine(s,k)
    else if(k==='another'){
      const record={no:s.no,tally:counts(s),sample:sample(s),notes:s.notes}
      Object.assign(s,fresh(),{no:s.no+1,past:[record,...s.past]})
    }
  }
  function facing(s){
    const old=s.held&&s.phase!=='back'&&s.phase!=='counter'
    const complete=s.phase==='back'||s.phase==='talk'
    const desc=complete?(s.phase==='talk'?'排字处的印样':'回柜的印样'):
      s.phase==='counter'&&s.held?'待核的原样':'待排的字面'
    return `<figure class="g8-impressions">
      <div class="g8-imprint">${impression(s)}<span>${desc}</span></div>
      ${old?`<div class="g8-imprint">${impression(s.held)}<span>柜台留样 · 第 ${s.held.job} 次</span></div>`:''}
      <figcaption><span>桥西印社 · ${s.no} 号单${s.job?' · '+(s.phase==='prep'?'上次用 '+s.mode:current(s)):''}</span>
        <b>${s.letter?describe(s):'林 zhōu 藏书 · '+styles[+s.white]}</b>
        <div>${s.letter?writing(s)+'。':'从右列向下读。虚框缺一字。'}${s.white?'实底，字留纸色。':'字和边框着墨。'}</div>
        ${old?`<div>柜台仍收着${describe(s.held)}。</div>`:''}
      </figcaption>
    </figure>`
  }
  function reception(s){
    const initial=!s.job
    if(s.phase==='prep')return `${initial?bar(choose('prefill-none','单上只有读音',!s.letter),
        choose('prefill-boat','已填舟',s.letter==='舟'),choose('prefill-land','已填洲',s.letter==='洲')):''}
      <p class="g8-prompt">${s.letter?'字齐了。换个接法，还会问吗？':'想让排字师自己问，办完直接回柜。你怎么派？'}</p>
      <div role="group" aria-label="委派排字">${bar(...modes.map(k=>button(k,k,'class="g8-command"')))}</div>`
    if(s.phase==='asking'||s.phase==='counter')return bar(button('boat','小舟的舟'),button('land','绿洲的洲'),
      button('skip',s.phase==='counter'?'暂不答复':s.mode==='chat'?'不答，手动交回':'不答，结束这次委托'))
    if(s.phase==='gap')return bar(main('clerk','让柜台追问'),button('repeat','原单再派'))
    const swap=button('reverse','再看一张'+styles[+!s.white])
    if(s.phase==='talk')return bar(swap,main('hand','手动交回柜台'))
    if(s.checks===null)return bar(main('inspect','并行核姓名和印法'),swap)
    const entries=Object.entries(checks).map(([k,t])=>{
      const idx=s.checks.indexOf(k)
      const outcome=verdict(s.held,k)?'相符':'不合'
      return `<div><b>${t}</b>${idx<0?button(k,'收'+t+'结果'):
        `<span>第 ${idx+1} 份 · ${outcome}</span><span>${result(s.held,k)}</span>`}</div>`
    }).join('')
    return `<div class="g8-arrivals">${entries}</div>${s.checks.length===2?
      bar(verdict(s.held,'book')?'':button('clerk','柜台再问本人'),swap):''}`
  }
  function shopView(s){
    const waiting=s.phase==='back'&&s.checks&&s.checks.length<2
    const canClose=s.phase==='gap'||s.phase==='back'&&!waiting||s.phase==='prep'&&s.job
    const last=s.past[0]
    const now=s.phase==='talk'?'还没交回这张样':s.phase==='asking'?'等顾客答复':s.phase==='counter'?'等顾客答复':
      s.phase==='gap'?'收到缺字说明':s.phase==='back'?'第 '+s.held.job+' 次印样已回柜':s.job?'等再次派单':'还没派单'
    return `${facing(s)}
      <div class="g8-turn"><span>正在接话　<b>${owner(s)}</b></span><span>${now}</span></div>
      ${reply(s,'shop')}${reception(s)}
      ${s.job?`<p class="g8-count">本单　${counts(s)}</p>`:''}
      ${last?`<p class="g8-count">上一单　${last.tally}<br>${last.sample}</p>`:''}
      ${s.notes.length?group('lines','本单逐句看 · '+s.notes.length+' 条',logbook(s.notes)):''}
      ${s.past.length?group('past','比较之前的 '+s.past.length+' 张单',s.past.map(x=>`<b>${x.no} 号单　${x.tally}</b><p>${x.sample}</p>${logbook(x.notes)}`).join('')):''}
      ${canClose?bar(button('another','留存这一单，换张空单')):''}`
  }

  // The service exercise records the specimen at import time. It never
  // reads later changes to the shop while replaying a previous request.
  const bridgeStart=()=>({configured:false,packet:null,payload:'id',via:'plain',trials:[],note:null})
  const example={no:0,job:1,letter:'舟',white:false}
  const payloads={id:'只给桌面会话号',copy:'附上这张印样'}
  const routes={plain:'只试独立核印',full:'要求完整 A2A 与治理集成'}
  const packetName=x=>x.no?sign(x):'练习样'
  const packetText=x=>packetName(x)+' · '+describe(x)
  const spec=x=>x.white?'样纸要求白文，印法相符。':'样纸要求白文，收到的是朱文。'
  function bridgeAct(s,k,v,shop){
    if(k==='config'){
      s.configured=true
      say(s,'已用 Managed Agents API 配好核印助手。','指令是“只核印法”，附书会的白文规程和读样工具。只做了配置，尚未拿任何一张样去核对。')
    }else if(k==='import'){
      if(!shop.held){
        say(s,'当前单还没有回柜样。',shop.phase==='talk'?'师傅正在展示，柜台还没收到它。这里仍是'+packetText(s.packet||example)+'。':'柜台没有可带入的印样。这里仍是'+packetText(s.packet||example)+'。')
        return
      }
      s.packet={...shop.held}
      say(s,'已从柜台拿来一份副本。',packetText(s.packet)+'。'+(shop.phase==='back'?'这张是刚才交回的。':'只取柜台已有的那张。')+'请另选调用时实际带什么。')
    }else if(k==='example'){
      s.packet=null
      say(s,'改用练习样。','已试过的记录按各自当时的印样保留。')
    }else if(k==='try'){
      const item=s.packet||example
      const direct=s.via==='plain'
      const attached=s.payload==='copy'
      const known=s.configured&&direct&&attached
      const issues=[]
      if(!s.configured)issues.push('这间试用室还没有配好核印助手。')
      if(!direct)issues.push('5 月 20 日的托管段落把这项完整集成列为即将推出。不能据此假定链路已通。')
      if(!attached)issues.push('只给了桌面会话号。文章没说云端能凭它取到这张样。')
      const title=known?'模拟核印助手收到了印样。':direct?'这次还没法核样。':'还不能承诺这项集成。'
      const explanation=known?packetText(item)+'。'+spec(item)+'这项工作没有查名字，也没批准开刻。':
        issues.join('')+(attached?'虽然附了印样，本次没有核对。':'')
      say(s,title,explanation)
      const record=[s.configured?'已配置':'未配置',routes[s.via],payloads[s.payload],
        '桌上的样　'+packetText(item),title+explanation]
      s.trials.unshift(record)
    }else{
      s[k]=v
      s.note=null
    }
  }
  function field(id,title,options,chosen){
    return `<label class="g8-field-row"><span>${title}</span><select name="g8-${id}" data-g8="${id}">
      ${Object.entries(options).map(([k,t])=>`<option value="${k}"${k===chosen?' selected':''}>${t}</option>`).join('')}</select></label>`
  }
  function bridgeView(s){
    const x=s.packet||example
    return `<figure class="g8-parcel">${impression(x)}<figcaption><b>${packetText(x)}</b><span>桌上备着这张样。发起调用时再选带什么。</span></figcaption></figure>
      ${bar(button('import','取印社当前单的回柜样'),s.packet?button('example','换回练习样'):'')}
      <div class="g8-setup"><span>云端助手 · ${s.configured?'只核印法，按书会的白文要求':'未配置'}</span>
        ${s.configured?'':button('config','用 Managed Agents API 配置')}</div>
      ${field('payload','调用时带什么',payloads,s.payload)}
      ${field('via','项目还要求什么',routes,s.via)}
      ${bar(main('try','用 Interactions API 试调'))}${reply(s,'bridge')}
      ${s.trials.length?group('attempts','逐次对照 · '+s.trials.length+' 次',logbook(s.trials.map(r=>r.slice(0,3).join(' · ')+'<br>'+r[3]+'<br>'+r[4]))):''}`
  }

  const script=[
    ['19:10','主播','今晚只连一位听众，交给资料员核实旧渡口的地名。'],
    ['19:11','资料员','听不清地名时，我可能要问两回。'],
    ['19:12','听众','地名核完我还想跟资料员聊一段摆渡往事。等我们道别，他再把线交给主播。'],
    ['19:13','导播','所有资料都留在节目组，今晚不对外发布录音。']
  ]
  const revisions={
    late:'节目推迟十分钟，其他安排照旧。',
    quick:'临时插播短讯。只许就地名补问，核完立即回主播，不留交接动作。',
    repeat:'多备一名资料员候场。原来那位仍负责地名和往事。',
    quiet:'改做录播核对。两位资料员同时查各自的稿，不准接通听众，结果直接回主播。'
  }
  const radioStart=()=>({first:'',cite:'',rewrite:'',second:'',tries:[],note:null})
  const modePick=(key,title,v)=>`<div class="g8-mode-row" role="group" aria-label="${title}"><b>${title}</b>
    ${bar(...modes.map(m=>choose(key+'-'+m,m,v===m)))}</div>`
  function radioAct(s,k,v){
    s.note=null
    if(k==='rewrite'){s.rewrite=v;return}
    if(k!=='air'){
      const dash=k.indexOf('-')
      s[k.slice(0,dash)]=k.slice(dash+1)
      return
    }
    if(!s.first||!s.second||!s.cite||!s.rewrite){
      const gaps=[!s.first?'原台本的接法':'',!s.cite?'你要引用的那句话':'',!s.rewrite?'一份改稿':'',!s.second?'改稿后的接法':''].filter(Boolean)
      say(s,'还没接齐。','还缺'+gaps.join('、')+'。')
      return
    }
    const proof=script[+s.cite-1]
    const first=s.first==='chat',evidence=s.cite==='3'
    const next={quick:'task',quiet:'single-turn'}[s.rewrite]
    const fit=s.second===next
    const initialEffect={chat:'资料员接过整段对话，核完地名仍能接着聊。',task:'地名核完就回主播。听众那段新故事没能接给原来的资料员。','single-turn':'资料员不能向听众确认地名，连补问这一段也做不到。'}[s.first]
    const clue={
      '1':'19:10 只说谁负责核地名，没说核完以后谁接着说。',
      '2':'问两回也可能都只是澄清。次数不能证明需要接走整段对话。',
      '3':'你选的原话确实交代了核完以后谁接着听。',
      '4':'录音能否发布，约束的是用途。它没有说明谁接着聊。'
    }[s.cite]
    let message
    if(!first||!evidence){
      message=initialEffect+' '+clue+' 先核原台本，改稿留到下次一起试。'
    }else if(!next){
      message='原安排和引用都成立。'+(s.rewrite==='late'?'推迟开播没有改变听众的约定。':'多一个候场的人，接话的人和约定都没变。')+
        (s.second===s.first?'这次照旧能接通，但还缺一份让旧接法失效的改稿。':'没有新要求迫使你换接法。')
    }else if(!fit){
      message='原安排和引用都成立。改稿也改变了约定。'+(s.rewrite==='quick'?
        s.second==='chat'?'现在还要多等一次手动交回，短讯会在这里停住。':'这条线不能补问，地名没听清就只能交回。':
        s.second==='chat'?'这条线能接走整场对话，录播组没有同意接通听众。':'这条线仍允许资料员直接补问。录播组连这项权限也没给。')
    }else{
      message='19:12 指定地名核完后还聊新话题，直到明确交回，原来用 chat。'+
        (s.rewrite==='quick'?'短讯保留澄清，核完自动回主播，改用 task。':'两份稿子可以并行核对，资料员没有接话权，改用 single-turn。')
    }
    const head=first&&evidence&&fit?'两版台本都接通了。':'这次接法还得再试。'
    say(s,head,message)
    s.tries.unshift(`${s.first} · 引 ${proof[0]} · ${revisions[s.rewrite]} 改用 ${s.second}。<br>${head}${message}`)
  }
  function radioView(s){
    return `<p class="g8-prompt">原台本 · 点一句作证，哪句最能排除另两种接法？</p>
      <div class="g8-script" role="group" aria-label="选一句原话作为依据">${script.map(([t,p,w],i)=>choose('cite-'+(i+1),`<span>${t} · ${p}</span> <span>${w}</span>`,s.cite===String(i+1))).join('')}</div>
      ${modePick('first','原台本怎么交给资料员',s.first)}
      ${field('rewrite','选一份必须换接法的改稿',{'':'还没选',late:'推迟开播',quick:'插播短讯',repeat:'多一人候场',quiet:'录播核对'},s.rewrite)}
      <p class="g8-change">${s.rewrite?revisions[s.rewrite]:'选定改稿后，在这里看新要求。'}</p>
      ${modePick('second','改稿后怎么交给资料员',s.second)}
      ${bar(main('air','试接这两版'))}
      ${reply(s,'radio')}
      ${s.tries.length?group('radio','回听试接记录 · '+s.tries.length+' 次',logbook(s.tries)):''}`
  }

  const desks={
    shop:[fresh,shopView,shopAct,'重开印社'],
    bridge:[bridgeStart,bridgeView,bridgeAct,'清空试用台'],
    radio:[radioStart,radioView,radioAct,'重排节目']
  }
  function draw(id,s,canUndo){
    const [,paint,,reset]=desks[id]
    return `<div class="g8-desk-top">${paint(s)}</div>
      <div class="g8-reset">${button(id+'-undo','退一步','class="ft-text" '+(canUndo?'':'disabled'))}
      ${button(id+'-reset',reset,'class="ft-reset"')}</div>`
  }
  const desk=id=>`<div class="ft-plate g8-unit" data-g8-unit="${id}">
    <div role="status" aria-atomic="true" class="g8-live"></div>
    <div data-g8-area>${draw(id,desks[id][0](),false)}</div></div>`
  function render(){
    return `<section id="experiment">
      <h2>一枚藏书章少了个字，谁来问顾客？</h2>
      <p class="ft-intro">书会订一枚“林 zhōu 藏书”。顾客在等样，柜台却只记下了读音。让一个 Agent 守柜台，另一个排字。你来定他们怎么交接，再替顾客答话。</p>
      ${desk('shop')}
      <p class="ft-note">这是按 ADK 的三种委派方式虚构的印社。补问只数向顾客核实姓名的次数，手动交回另记。只试样，不刻制。退一步只回看本区演练，别处已取走的副本不会跟着改。</p>
      <p>试着让两张单都只问一句“哪个字”。一次让柜台问，一次让排字师问。再比较两次都由排字师提问的情况。顾客接着说“换个印法”，他能直接接着做吗？</p>
      <p>样回柜后，可以让两位助手并行核对。要是名字与书会的名册不符，谁能替顾客认定哪个字才对？先留在试样这一步。哪怕两项都合，柜台也没接到开刻的委托。</p>
      ${links(src('s2-5','原件 97–101 行 · 三种委派'),['learn/1/6/sec-6-2','产品 · 这次同意管到哪一步'])}
    </section>
    <section id="g8-modes">
      <h2>字排完了，下一句话归谁听？</h2>
      <p>Google Cloud 在 2026 年 5 月 20 日的 I/O 博文里，用三行字说明 ADK 2.0 的 Python v2.0.0 协作方式。柜台相当于父 Agent，排字师是它委派的子 Agent。</p>
      <dl class="g8-definitions">
        <dt>chat</dt><dd>交出对话。排字师能直接跟顾客继续谈，明确交回以后才轮到柜台。</dd>
        <dt>task</dt><dd>交出一件工作。排字师可以问清这件事，办完自动交回。澄清可以不止一句。</dd>
        <dt>single-turn</dt><dd>像调用工具一样取结果。子 Agent 不和顾客交谈，可以并行工作，自动交回。</dd>
      </dl>
      <p>一个容易算错的数是打扰次数。原文给了谁能开口的规则，没说每派一个人就要问一次，也没指定手动交回得由谁点哪个按钮。缺字时交回说明、柜台补问、书会怎么核样，都由这家店另定。单子填全后，三种接法都可能没问一个字。</p>
      <p>还可以把排字留给柜台自己。假如顾客每说一句，都要把上文完整地再讲给排字师，我会先试在一个对话里按需取用排字规程。Anthropic 在 10 月谈过这类反复转述的代价。能各看一份材料的核名和核印法，则容易分开试。</p>
      ${links(src('experiment','换一张字齐的单'),['source/Anth-22','什么时候收回主对话'],['source/OAI-07','换个角度 · 把对话接进已有的应用'])}
    </section>
    <section id="g8-bridge">
      <h2>桌上有印样，云端就能核吗？</h2>
      <p>印社要把“核印法”做成可复用的服务。开发者在桌面上调好了规程，终端也看得见它。给云端留一个桌面会话号，能核到刚才那张样吗？</p>
      <p class="ft-note">以下按 5 月 20 日的文章判断接法。试用室不连接云服务。“带入”只复制当前单已经回柜的样。重开印社从 1 号单重新编号，试用室仍留着旧副本。跨次比对请认准印样的字和印法。</p>
      ${desk('bridge')}
      <h3>四种起点，可以一起用</h3>
      <p>原文把这组选择放在 Gemini Enterprise Agent Platform 上。它们解决的问题不同。业务同事做了原型，工程师仍可单独决定核印怎样运行、怎么分派。</p>
      <dl class="g8-definitions g8-ways">
        <dt>Agent Studio</dt><dd>先画出核印的原型。在可视化工作台里从 Model Garden 选模型，写提示、连工具。文章说可与其他入口共用运行时。</dd>
        <dt>Managed Agents API</dt><dd>把指令、Skills 和工具打包交给 Google 配置托管助手。要调用它，用 Interactions API。执行循环在服务端，每个 Agent 有自己的临时沙盒，可配技能、MCP 服务和服务端工具。</dd>
        <dt>Antigravity 2.0</dt><dd>写核印程序时，桌面与 CLI 共享认证、上下文、Skills 和配置。也能用 SDK 自建运行时。原文提到 Claude Code 等其他开发工具可以接入，没承诺各家的会话能原样搬过去。</dd>
        <dt>ADK 2.0</dt><dd>要把交接写进程序，可用图定义走向，选哪些决定由模型做。复杂分派也能用 Dynamic workflows，直接在代码里把节点当函数调用。上面的三种委派就出自这一节。</dd>
      </dl>
      <h3>把第 54 行和第 66 行放在一起读</h3>
      <p>第 54 行说 A2A 贯穿四种入口，举例说 Studio 做的 Agent 可以在 ADK 里被调用。第 66 行谈到托管 API 时，却把 A2A 和平台治理、安全的<b>完整集成</b>写作 <i>coming soon</i>。前例能说明互操作的方向，不能替这个具体组合验收。这里也不能反推当时所有接口都不可用。</p>
      <p>第 80 行说，Antigravity 桌面和 CLI 用 Cloud OAuth 登录，设好项目 ID 和区域后，可以走项目内的模型推理。要问印样去了哪里，还得查读样工具收到了什么、把副本放在哪儿。文章没有给出把本地会话直接变成托管实例的步骤。</p>
      ${links(src('s2-2','四种开发入口'),src('s2-3','配置、调用与临时沙盒'),src('s2-4','桌面和终端'),src('s6','文章没回答的事'),['learn/0/5/sec-5-3','全景 · 运行和保存分开看'])}
    </section>
    <section id="g8-check">
      <h2>多出第三条路，就值得画图吗？</h2>
      <p>作者自己会先试 Antigravity 桌面，再试托管配置和调用。需要明确控制分派或协调复杂工作时，把逻辑移到 ADK。他们觉得超过两条分支时，学图模型就值了。原文没有对照实验，也没给出接法之间的账单。</p>
      <p>给核姓名、核印法再加一条“量纸宽”，三样资料齐全，规则固定，写三个检查就能办。反过来，即使只有排字这一条路，若顾客随时能改口，就值得明确写下谁在接话、何时交回。11 月 13 日复核的 Google Cloud 设计指南也建议，工作高度固定时可以先看看普通程序够不够用。</p>
      <h3>把核印规程交给下一家店</h3>
      <p>照原文的建议，常用规程可放进当时处于公开预览的 Skill Registry。托管 API、平台 SDK 和 ADK 的 SkillToolset 都列作入口。它并入 Agent Registry 还是计划。另有 Agents CLI，把构建、评测、部署、观测和发布的经验打包给编码工具使用。</p>
      <p>先拿一张已填“洲”的单，再拿一张只有读音的单。模拟顾客中途要换印法，再让读样工具拿不到图。除了检查最后的字和印法，也记下哪次问了人、哪张样回了柜、工具实际读了哪张。就算最后都能排对，第二家店也可能一直在重问同一句。</p>
      <p>这是我给印社选的试法。5 月的原文建议模拟多轮用户和接口，用模型评分、按执行记录归并失败。9 月的另一篇访谈讲了工程师如何亲自看成品。放在一起，先核顾客拿到的样，再查错在补字、交接还是取错了副本。</p>
      <p>发文时 ADK Kotlin 标作 Beta。作者建议核查身份、网关、安全与登记，等 CodeMender 发布后再纳入开发流程。当时还写到 Starter Tier 无需绑定账单账户，前两次应用部署免费。它没给出生产费用或各项额度。今天采用前，要按目标版本和项目实测这些条件。</p>
      ${links(src('s2-6','原件 107–117 行 · 起步与试用'),['source/Goog-01','先判断是否要用 Agent'],['source/Goog-07','成品与测试'],['learn/2/1/sec-1-1','工程 · 需要留下什么'])}
    </section>
    <section id="g8-radio">
      <h2>渡口的名字查清了，节目还没完</h2>
      <p>电台在排练一档口述史节目。主播是父 Agent，资料员是子 Agent，听众是真人。先按原台本接线，再选一份迫使你换接法的改稿。只给资料员节目允许的对话范围，不另加转接程序。</p>
      <p class="ft-note">节目和台词均为虚构。点一句原话，再试两版。可以保留原来的接法，只改证据来复查。</p>
      ${desk('radio')}
      ${links(src('g8-modes','对照三种交接'),src('s9-2','换个项目要重测什么'),src('experiment','回印社试一单'))}
    </section>`
  }

  function mount(host){
    const sessions=Object.fromEntries(Object.entries(desks).map(([id,[initial]])=>[id,{s:initial(),stack:[]}]))
    function run(e){
      const node=e.target.closest(e.type==='change'?'select[data-g8]':'button[data-g8]')
      if(!node||!host.contains(node)||node.disabled)return
      const container=node.closest('[data-g8-unit]'),id=container.dataset.g8Unit
      const area=container.querySelector('[data-g8-area]'),live=container.querySelector('[role="status"]')
      const key=node.dataset.g8,state=sessions[id],stack=state.stack
      const [start,,step,label]=desks[id]
      const folds=[...area.querySelectorAll('details[open]')].map(el=>el.dataset.g8Fold)
      let focus='',announce='',atTop=false
      if(key===id+'-reset'){
        state.s=start()
        stack.length=0
        announce=label+'。本区已重新开始。'
        atTop=true
      }else if(key===id+'-undo'){
        if(!stack.length)return
        const old=stack.pop()
        state.s=old.s
        focus=old.key
        announce='已退一步。'+(state.s.note?.[0]||'')
      }else{
        const next=JSON.parse(JSON.stringify(state.s))
        step(next,key,node.value,sessions.shop.s)
        if(JSON.stringify(next)===JSON.stringify(state.s))return
        stack.push({s:state.s,key})
        state.s=next
        if(key==='another'){
          atTop=true
          announce='上一张单已留存。现在是 '+next.no+' 号单。'
        }else if(!next.note){
          focus=key
          announce=key==='rewrite'?(revisions[node.value]||'未选改稿。'):
            key.startsWith('prefill-')?(next.letter?'单上已写'+name(next)+'。':'单上只记读音。'):
            node.matches('select')?node.selectedOptions[0].textContent:'已选'+node.textContent.replace(/。$/,'')+'。'
        }
      }
      featurePages.redraw(area,draw(id,state.s,stack.length>0),node)
      if(key!==id+'-reset')for(const el of area.querySelectorAll('details')){
        if(folds.includes(el.dataset.g8Fold))el.open=true
      }
      const dest=(atTop?area.querySelector('button:not(:disabled)'):focus?
        area.querySelector(`[data-g8="${focus}"]:not(:disabled)`):area.querySelector('[data-g8-result]'))||
        area.querySelector('button:not(:disabled),select')
      live.textContent=announce
      if(dest!==host.ownerDocument.activeElement)dest.focus({preventScroll:true})
      const rect=dest.getBoundingClientRect()
      const top=host.ownerDocument.querySelector('header')?.getBoundingClientRect().bottom||0
      if(atTop||rect.top<top+16||rect.bottom>window.innerHeight-46||
        (dest.hasAttribute('data-g8-result')&&dest.parentNode.getBoundingClientRect().bottom>window.innerHeight-22))
        dest.scrollIntoView({block:'center',behavior:'instant'})
    }
    host.addEventListener('click',run)
    host.addEventListener('change',run)
  }
  window.studyFeatures['Goog-08']={title:'这枚藏书章缺一个字，谁来问顾客？',menu,render,mount}
})()
