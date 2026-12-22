;(()=>{
  'use strict'
  const menu=[
    ['experiment','图志少了一孔'],
    ['jg-restore','换工作台以后'],
    ['jg-judges','谁真的试过'],
    ['jg-prune','少验一步会怎样'],
    ['jg-reels','天文馆接班']
  ]
  const button=(k,text,kind='',disabled=false)=>`<button type="button" id="jg-${k}" data-jg="${k}" class="${kind}"${disabled?' disabled':''}>${text}</button>`
  const choose=(k,title,choices,v)=>`<label class="jg-choice">${title}<select id="jg-${k}" data-jg="${k}">${Object.entries(choices).map(([key,label])=>`<option value="${key}"${key===v?' selected':''}>${label}</option>`).join('')}</select></label>`
  const bar=(...items)=>`<div class="ft-actions">${items.join('')}</div>`
  const note=text=>text?`<div class="ft-status jg-response" tabindex="-1">${text}</div>`:''
  const source=(key,title)=>`<a href="#source/${key}">${title}</a>`
  const section=(n,title)=>`<a href="#learn/0/5/sec-5-${n}">${title}</a>`
  const links=(...items)=>`<p class="ft-source">${items.join('　')}</p>`
  const copy=o=>JSON.parse(JSON.stringify(o))
  const pair=(name,value)=>`<div class="jg-pair"><dt>${name}</dt><dd>${value}</dd></div>`
  const details=(key,title,contents)=>`<details data-jg-detail="${key}"><summary>${title}</summary>${contents}</details>`

  // Draw the linked image, independently of the caption the editor typed.
  function bridge(n){
    const pitch=280/n, x=i=>40+i*pitch, d=pitch/2-6
    const arches=Array.from({length:n},(_,i)=>{
      const l=x(i)+6,r=x(i+1)-6,c=(l+r)/2
      const crown=i===0||i===n-1?47:43
      const arc=`M${l} 94Q${c-d*.92} ${crown} ${c} ${crown}Q${c+d*.92} ${crown} ${r} 94`
      return `<path d="${arc}" class="jg-stone"/>
      <path d="M${l+3} 93Q${c-d*.88} ${crown+4} ${c} ${crown+4}Q${c+d*.88} ${crown+4} ${r-3} 93"/>
      <path d="M${c} ${crown-4}v8m-11 -6 2 5m19 -5 -2 5" class="jg-hair"/>
      <path d="M${l-4} 95h14m${pitch*.53} 0h10M${c-11} 111h22M${c-4} 115h9" class="jg-wave"/>
      <path d="M${l+4} 100q${d-4} 20 ${2*d-8} 0" class="jg-reflect"/>`
    }).join('')
    const posts=Array.from({length:15},(_,i)=>`M${40+20*i} ${28+Math.abs(7-i)*.9}v-10h2v10`).join('')
    return `<svg class="jg-bridge" viewBox="0 0 360 130" role="img" aria-label="柳桥侧影，${n} 个桥孔">
      <g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
        <path class="jg-wave" d="M6 94H354M19 99h18m15 0h8m237 0h19m5 0h24M3 106h43m270 0h34M10 110h17m260 11h24M69 123h12"/>
        <path class="jg-masonry" d="M40 94V34Q180 18 320 34V94Z"/>
        <path d="M26 36Q180 17 334 36M27 39Q180 22 333 39M40 25Q180 7 320 25"/>
        <path class="jg-hair" d="${posts}M46 44h22m220 0h20M117 36h30m21-1h18m10 1h27M42 68h9m255 0h12"/>
        ${arches}
        <path d="M0 83l14-3 4-9 22-4v27H0m360-22-15 2-9-8-16 5v23h40" class="jg-masonry"/>
        <path d="M25 68q5-26-9-40m8 26-14-9m14 1 5-15m311 36q-6-13 0-30m-3 16 12-12m-12 5-7-11" class="jg-hair"/>
        <path class="jg-wave" d="M98 104h12m12 0h20m23 0h36m10 0h13m25 0h16M157 123h49"/>
      </g>
    </svg>`
  }

  const oldPage=()=>({caption:3,ref:3,hasNew:false,ink:''})
  const master=()=>({caption:4,ref:4,hasNew:true,ink:''})
  const books={a:'甲本',b:'乙本',c:'丙本',d:'丁本'}
  const guesses={yes:'一定是四孔',no:'一定是三孔',open:'还判不了'}
  const actions={link:'只改插图链接',rewrite:'从总稿重抄',join:'请编辑合注'}
  const slips={
    a:'02:11　脚本有一处引号未闭合。读脚本时出错，尚未写入副本。',
    b:'02:11　已写入图签和新图。02:12　旧的插图链接仍留在 07 页上。程序正常退出。',
    c:'02:11　接到校者写在副本上的批注。02:12　工作中断，尚未写入总稿的改动。',
    d:'02:11　写入图签、新图与链接。02:12　工具已退出，未留读者复验记录。'
  }
  const digits=n=>n===4?'四':'三'
  const label=p=>`图签${digits(p.caption)}孔，连到图 ${p.ref}${p.ink?'，有校注「'+p.ink+'」':'，无校注'}`
  const meets=p=>p.caption===4&&p.ref===4&&p.hasNew
  const makeBook=k=>({
    v:1,page:k==='a'?oldPage():k==='b'?{...master(),ref:3}:k==='c'?{...oldPage(),ink:'西岸旧称月桥'}:master(),
    base:{p:oldPage(),v:0},added:false,seenInk:false,guess:'',peek:null,checked:null,opened:false,compared:null,receipts:[],first:'',events:[],msg:''
  })
  function sheet(p,title,folder=false){
    const n=folder?(p.hasNew?4:3):p.ref
    return `<figure class="jg-leaf"><figcaption><strong>${title}</strong><span>${folder?'图袋最新一张':'索引 07　柳桥'}</span></figcaption>
      ${bridge(n)}
      <div class="jg-caption">${folder?'无图签':`图签「柳桥，${digits(p.caption)}孔」`}<span>图 ${n} · ${digits(n)}孔</span></div>
      ${folder?'':`<div class="jg-margin">${p.ink?'校注　'+p.ink:'校注栏空白'}</div>`}</figure>`
  }
  function proof(s){
    const b=s.set[s.id],p=b.page,peek=b.peek
    const trail=Object.keys(books).filter(k=>s.set[k].first)
    const tooOld=peek&&peek.v!==b.v
    const proofAt=b.compared
    const nearby=b.msg&&['翻页','读图'].includes(b.place)
    const preview=peek?`<div class="jg-sheets">
        ${sheet(master(),'核定总稿')}${sheet(peek.p,`${books[s.id]} · 第 ${peek.v} 版`,peek.folder)}
      </div>
      <p class="jg-observation" id="jg-last">${tooOld?'这是上一次读到的旧页。':''}当前副本第 ${b.v} 版。${b.checked===b.v?'已从目录打开本版。':'本版还没从目录验过。'}${b.receipts.length?' 已签版本 '+b.receipts.join('、')+'。':''}</p>`:
      `<div class="jg-source">${sheet(master(),'核定总稿')}<div class="jg-seal"><b>02:10　夜班手记</b><q>07 图文已同步。</q><span>02:13　交班中断</span></div></div>`
    return `${choose('book','翻哪一份交班本',books,s.id)}
      ${preview}
      ${nearby?note(b.msg):''}
      ${!b.guess?`<p>只凭手记，能断定从副本目录点进 07 会见到几孔吗？先押一笔，再翻页。</p>
        ${bar(...Object.entries(guesses).map(([k,t])=>button('guess-'+k,t)))}`
      :`<p class="jg-first">封面同样写着「已同步」。你开封前选了「${guesses[b.guess]}」。${b.first}</p>
        ${bar(button('folder','单看图袋'),button('runlog','查夜班执行单'))}
        ${b.opened?`<p class="jg-slip">02:10　先写了手记。${slips[s.id]}</p>`:''}
        <div class="jg-check">
          <p><b>校对桌</b>　图 3 和图 4 是不同文件。底本取上次签字时的整页，最初是三孔。只动副本，校注的去留交给编辑。</p>
          ${bar(button('diff','调底本，逐项比'),button('later',b.added?'校者已添注':'此时校者添一行','',b.added))}
          ${proofAt?`<div class="jg-diff"><b>对照时的副本为第 ${proofAt.v} 版${proofAt.v===b.v&&proofAt.base.v===b.base.v?'':' · 已过期'}</b>
            <dl>${pair('底本',(proofAt.base.v?'第 '+proofAt.base.v+' 版，':'初稿，')+label(proofAt.base.p))}${pair('总稿',label(master()))}${pair('副本',label(proofAt.p))}${pair('图袋',proofAt.p.hasNew?'图 3、图 4':'只有图 3')}</dl></div>`:''}
          ${bar(...Object.entries(actions).map(([k,t])=>button(k,t)))}
          ${bar(button('peek','从目录点进 07','ft-primary'),button('sign','签本地校样'))}
        </div>`}
      ${nearby?'':note(b.msg)}
      ${trail.length?`<div class="jg-bookmarks"><b>各本开封时</b><ul>${trail.map(k=>`<li>${books[k]}　${s.set[k].first}${s.set[k].receipts.length?' 后来签过第 '+s.set[k].receipts.join('、')+' 版。':''}</li>`).join('')}</ul></div>`:''}
      ${b.events.length?details('proof',books[s.id]+'的改动与回读',`<ol>${b.events.map(x=>`<li>${x}</li>`).join('')}</ol>`):''}`
  }
  function editBook(s,k,v){
    if(k==='book'){s.id=v;return}
    const b=s.set[s.id],p=b.page
    b.place=k.startsWith('guess-')?'翻页':['folder','peek'].includes(k)?'读图':''
    function heard(m){b.msg=m}
    function remember(m){heard(m);b.events.push(`第 ${b.v} 版　`+m)}
    function read(folder){
      b.peek={v:b.v,p:copy(p),folder}
      if(!folder)b.checked=b.v
      const result=folder?`图袋最新是图 ${p.hasNew?4:3}。这次只翻图袋，不能替代从目录回读。`:
        `从目录读到${label(p)}。`
      remember(result)
      return result
    }
    if(k.startsWith('guess-')){
      b.guess=k.slice(6)
      b.first=read(false)
      const right=(b.guess==='yes')===(p.ref===4)
      heard((b.guess==='open'?'你保留了判断。':right?'这回数对了。手记能排除另一种结果吗？':'和预想不同。')+b.first+' 翻另一本，对照同一句手记。')
    }
    if(k==='runlog'){b.opened=true;heard(slips[s.id])}
    if(k==='peek'||k==='folder')read(k==='folder')
    if(k==='diff'){
      b.compared={v:b.v,p:copy(p),base:copy(b.base)}
      heard(`取下第 ${b.v} 版作对照。${label(p)}。图袋${p.hasNew?'已有图 4':'还没有图 4'}。${p.ink!==b.base.p.ink?'有校注与底本不同。':''}`)
    }
    if(k==='later'){
      p.ink+=(p.ink?'。':'')+'东堍有旧碑'
      b.added=true;b.seenInk=false;b.v++
      remember('校者在副本添了「东堍有旧碑」。总稿和以前的签字没有变。此刻应按新版核对。')
    }
    if(k in actions){
      if(!b.compared)return heard('还不知道副本和上次签过的底本差在哪儿。先把三张放在一起。')
      if(b.compared.base.v!==b.base.v)return heard('上一次比对后又签过稿了。底本已换，先重新比。')
      if(b.compared.v!==b.v)return heard(`对照的是第 ${b.compared.v} 版，手上是第 ${b.v} 版。先重比，刚才那张不能拿来改这一张。`)
      if(k==='link'){
        if(!p.hasNew)return heard('图袋里没有图 4。只换链接会指向一张缺失的图，未动原页。')
        if(p.ref===4)return heard('目录已经连到图 4，没改页。')
        p.ref=4
      }else if(k==='join'){
        if(!p.ink)return heard('副本没有待合的校注。请看图签、图袋和链接。')
        if(b.seenInk&&meets(p))return heard('编辑已核过这行校注。没有再合一遍。')
        b.page={...master(),ink:p.ink};b.seenInk=true
      }else{
        if(p.ink)return heard(`若整页重抄，副本独有的「${p.ink}」会被抹掉。已停笔。`)
        if(meets(p))return heard('图签、图和链接都相同。重抄不会有新内容，没改页。')
        b.page=master()
      }
      b.v++
      remember((k==='join'?'编辑把校注合入，并核定本版文字。':k==='link'?'只把链接改成图 4，没动图签。':'用核定总稿抄入图签、图和链接。')+`现在是第 ${b.v} 版。请再从目录走一次。`)
    }
    if(k==='sign'){
      if(b.receipts.includes(b.v))return heard(`第 ${b.v} 版已有签字，不重复签。`)
      if(b.checked!==b.v)return heard(`没有从目录打开第 ${b.v} 版的记录。文件名和旧页都不能代它验收。`)
      if(!meets(p))return heard(`本版从目录读到${label(p)}。${p.caption!==4?'图签不符。':'图签正确，读者看到的插图却仍是三孔。'}未签。`)
      if(p.ink&&!b.seenInk)return heard('图文相合，副本还有一行编辑未核的校注。未签。')
      b.receipts.push(b.v);b.base={v:b.v,p:copy(p)}
      remember('签下这版。图签、四孔图和校注已核，这一版已成为下次比对的底本。仅供项目内校读。')
    }
  }


  // A new controller can fetch a durable event. A new desk has only what
  // was actually deposited, regardless of what the event calls the file.
  const modes={path:'只记工作台上的路径',save:'另存图纸，记下档号'}
  const accidents={wipe:'只换模型窗口',loop:'只重启控制进程',bench:'只回收工作台',both:'同时更换进程和工作台'}
  const rGuess={keep:'能取回原图',draw:'得重新画'}
  function depot(state){
    const {mode,fault,trial:t}=state
    const inStore=mode==='save'
    const row=(domain,name,body,lost)=>`<div class="jg-lane jg-${domain}${lost?' jg-off':''}"><b>${name}</b><span>${body}</span></div>`
    const earlier=state.replays.map(rec=>`<li>${rec}</li>`).join('')
    return `<div class="jg-settings">
        ${choose('mode','收工前怎样留图',modes,mode)}
        ${choose('fault','随后发生了什么',accidents,fault)}
      </div>
      <figure class="jg-plant">
        <figcaption>${t?'交接后的现场':'交接前的现场'}　·　08 号拱脚详图</figcaption>
        ${row('session','会话簿',`第 86 条　${inStore?'档号 J8，已入资料库':'图在旧工作台 /画稿/08'}`,false)}
        ${row('brain','控制进程',!t?'甲 · 窗口读过第 86 条':!t.online?'甲已退出，等唤起':`${t.booted?'乙':'甲'} · ${t.knows?'窗口里有第 86 条':'窗口里没有第 86 条'}`,t&&!t.online)}
        ${row('desk','工作台',!t||t.desk==='old'?'甲 · 留有原图':!t.desk?'甲已回收':'乙 · '+(t.loaded?'已载入原图':'空白'),t&&!t.desk)}
        ${row('store','资料库',inStore?'J8 · 图纸可按号取回':'未收这张图',!inStore)}
        <p class="jg-small">一行代表一处存放或处理的位置。虚线为缺席或空缺。</p>
      </figure>
      ${t?`<p>刚才预测「${rGuess[t.guess]}」。换条件会另开一轮，已核实的结果留在下方。</p>
          ${bar(button('wake','唤起控制进程'),button('recall','把第 86 条取回窗口'),button('rebuild','开一张新工作台'),button('retrieve','按记录取图','ft-primary'))}`:
        `<p>按上面的条件中断一次。你觉得把进程和工作台都备齐以后，还能取回原图吗？</p>${bar(button('keep',rGuess.keep),button('draw',rGuess.draw))}`}
      ${note(state.msg)}
      ${earlier?`<div class="jg-bookmarks"><b>真正取过的结果</b><ul>${earlier}</ul></div>`:''}
      ${t&&t.log.length?details('restore','这一轮做过什么',`<ol>${t.log.map(e=>`<li>${e}</li>`).join('')}</ol>`):''}`
  }
  function restore(s,k,v){
    if(k==='mode'||k==='fault'){
      s[k]=v;s.trial=null
      s.msg='已回到交接前。'+modes[s.mode]+'。本轮准备'+accidents[s.fault]+'。'
      return
    }
    if(k in rGuess){
      const online=!['both','loop'].includes(s.fault)
      const desk=['both','bench'].includes(s.fault)?'':'old'
      s.trial={guess:k,online,desk,knows:online&&s.fault!=='wipe',loaded:false,booted:false,log:[],done:false}
      s.msg=`${accidents[s.fault]}。第 86 条还在会话簿。${online?'控制进程仍在。':'控制进程不在了。'}${desk?'旧工作台仍在。':'原工作台已回收。'}`
      return
    }
    const t=s.trial
    const mark=msg=>{t.log.push(msg);s.msg=msg}
    if(k==='wake'){
      if(t.online){s.msg='控制进程已经在运行。没有另开第二个。';return}
      t.online=t.booted=true
      mark('唤起乙进程。手里只有会话号，还没把旧事件放进窗口。')
    }
    if(k==='recall'){
      if(!t.online){s.msg='会话簿还在，尚没有控制进程接收。';return}
      if(t.knows){s.msg='窗口里已有第 86 条。重看同一行不会多出一张图。';return}
      t.knows=true
      mark('取回第 86 条。'+(s.mode==='save'?'留下的是资料库档号 J8。':'留下的是旧工作台上的路径。')+' 只读了记录，还没取图。')
    }
    if(k==='rebuild'){
      if(t.desk){s.msg='本轮已有工作台，保留现状。';return}
      t.desk='new'
      mark('备好乙工作台。纸面空白，会话簿没变。')
    }
    if(k==='retrieve'){
      if(!t.online){s.msg='还没有进程能发起这次查找。工作台不会自己查。';return}
      if(!t.knows){s.msg='这个窗口没见过目标路径或档号，尚未发起查找。';return}
      if(!t.desk){s.msg='读到了记录，尚无工作台接图。没取到和图已丢失是两回事。';return}
      const kept=t.desk==='old'||s.mode==='save'
      const why=t.desk==='old'?'原图仍在甲工作台，不必重画。':
        kept?'按 J8 从资料库把图装到乙工作台，省下重画。':'乙工作台没有甲的临时文件。资料库也没有副本，得重画 08 图。'
      if(t.done){s.msg='这轮已核实。'+(t.loaded?'乙工作台已有 J8，不重复装入。':why);return}
      t.loaded=t.desk==='new'&&kept;t.done=true
      const msg=((t.guess==='keep')===kept?'和预判相符。':'这次正好相反。')+why
      mark(msg)
      s.replays.push(modes[s.mode]+'，'+accidents[s.fault]+'。预判'+rGuess[t.guess]+'。'+why)
    }
  }

  // Anth-10, lines 222–243. Amounts are stored as the reported cents.
  const rounds=[
    ['规划','4.7 分钟',46],
    ['构建 1','127 分钟',7108],['QA 1','8.8 分钟',324],
    ['构建 2','62 分钟',3689],['QA 2','6.8 分钟',309],
    ['构建 3','10.9 分钟',588],['QA 3','9.6 分钟',406]
  ]
  const usd=c=>(c/100).toFixed(2)
  function rowBill(){
    const total=rounds.reduce((a,r)=>a+r[2],0)
    const qa=rounds.filter(([name])=>name.startsWith('QA')).reduce((a,r)=>a+r[2],0)
    return `<figure class="jg-bill">
      <figcaption>一次浏览器音乐工作站实验 · Opus 4.6</figcaption>
      <div class="jg-ticket jg-top"><span>阶段</span><span>历时</span><span>美元</span></div>
      ${rounds.map(([name,time,cents])=>`<div class="jg-ticket${name.startsWith('QA')?' jg-qa':''}"><b>${name}</b><span>${time}</span><span>${usd(cents)}</span></div>`).join('')}
      <div class="jg-ticket jg-total"><b>总计</b><span>约 230 分钟</span><b>${usd(total)}</b></div>
      <p>三次 QA 合计 <b>${usd(qa)} 美元</b>，约占 ${(qa/total*100).toFixed(1)}%。第一轮发现时间线上的片段拖不动，第二轮发现录音键会亮、麦克风却没在录。</p>
      <p class="ft-note">按 Anth-10 的 V2 阶段表换算。分项时间相加为 229.8 分钟，表中总时长写作 3 小时 50 分钟。只核对这次的 Token 费用。</p></figure>`
  }

  // Only the indicated control can change. Run the exact same material in
  // both copies. The reference observer knows about marginalia even when
  // the post-write inspection of the directory has no way to recover them.
  const guards=[
    ['echo','开工前重申同步要求','在这次手记开头写上「务必同步」。'],
    ['parse','启动前先查脚本','语法错就不把脚本交给队列。'],
    ['base','动笔前与底本比','发现副本在开工前多了校注就停笔。'],
    ['lock','落笔时重对版号','开工后有人改过，拒绝写到新版。'],
    ['look','写后循目录看图','按目录验图与签。此时只看成品。']
  ]
  const samples=[
    ['clean','无故障'],['syntax','脚本启动失败'],['before','开工前有校注'],['during','动笔后又添注'],['wrong','目录还连旧图']
  ]
  const intact=()=>Object.fromEntries(guards.map(([key])=>[key,true]))
  const badge=opts=>guards.filter(([key])=>!opts[key]).map(([,title])=>title).join('、')||'一项也没删'
  function trial(id,opts){
    const route=[]
    let p=oldPage(),rev=1,edits=0,queued=false
    const tagged=['before','during'].includes(id)
    const finish=(text,signed)=>{
      const loss=tagged&&edits>0&&!p.ink
      const bad=signed&&(!meets(p)||loss)
      const late=queued&&id==='syntax'
      return {route,loss,bad,late,signed,text}
    }
    if(id==='before')p.ink='西岸旧称月桥'
    if(opts.echo)route.push('重复提醒')
    if(opts.parse){
      route.push('试读脚本')
      if(id==='syntax')return finish('开工前报错',false)
    }
    queued=true
    if(id==='syntax'){
      route.push('脚本入队后未能启动')
    }else{
      const start=rev
      if(opts.base){
        route.push('对底本')
        if(p.ink)return finish('保留旧注，待合',false)
      }
      if(id==='during'){rev++;p.ink='东堍有旧碑';route.push('校者添注')}
      if(opts.lock){
        route.push('核版号')
        if(rev!==start)return finish('已换版，停笔',false)
      }
      p=master();edits++
      if(id==='wrong')p.ref=3
      route.push('抄整页')
    }
    if(opts.look){
      route.push('从目录验图签')
      if(!meets(p))return finish('终验退回',false)
    }
    return finish('签字',true)
  }
  function outcome(row){
    if(row.loss)return '错签，校注丢失'
    if(row.bad)return '错签，图文未齐'
    return row.text
  }
  function runTable(opts,n){
    const batch=samples.slice(0,n).map(([id,name])=>({id,name,...trial(id,opts)}))
    const sum=key=>batch.filter(x=>x[key]).length
    return {batch,bad:sum('bad'),loss:sum('loss'),late:sum('late'),signed:sum('signed')}
  }
  const report=r=>`${r.batch.length} 本，签 ${r.signed} 本，其中错签 ${r.bad} 本。丢注 ${r.loss} 本，坏脚本入队 ${r.late} 本。`
  const outcomeNote=r=>{
    const bad=r.bad?`错签的有${r.batch.filter(x=>x.bad).map(x=>`「${x.name}」`).join('、')}。`:'这批未见错签。'
    const script=!r.late?'':r.opts.look?
      '坏脚本入队后没启动。终验退回了这本，仍没守住「不入队」。':
      '坏脚本入队后没启动。这次又没验图，旧稿也被签了字。'
    const ink=!r.loss?'':r.opts.look?
      '被抹去的校注没有留在成品里。终验只核图签与图，没发现丢注。':
      '重抄把原注盖掉了。本轮没验图，签字也没有保护原注。'
    return bad+script+ink
  }
  function prune(s){
    const r=s.result
    return `<div class="jg-guards"><fieldset><legend>下一轮留哪几步？勾着的会执行。</legend>
      ${guards.map(([k,a,b])=>`<label><input id="jg-${k}" type="checkbox" data-jg="${k}"${s.opts[k]?' checked':''}><span><b>${a}</b><small>${b}</small></span></label>`).join('')}
      </fieldset></div>
      ${bar(button('normal','只跑无故障本'),button('batch','同跑五本','ft-primary'))}
      ${note(s.msg)}
      ${r?`<div id="jg-runs" class="jg-record">
         <p><b>上次实跑 · 省去的步骤</b>　${badge(r.opts)}</p>
         <div class="jg-ledger">
           <div class="jg-line"><b>副本</b><b>五步都在</b><b>你的做法</b></div>
           ${r.batch.map(item=>`<div class="jg-line" data-case="${item.id}"><span>${item.name}</span><span>${outcome(trial(item.id,intact()))}</span><strong>${outcome(item)}</strong></div>`).join('')}
         </div>
         <p>五步都在　${report(runTable(intact(),r.batch.length))}</p><p>你的做法　${report(r)}</p>
         ${details('route','逐本查动作和停笔位置',r.batch.map(item=>`<p><b>${item.name}</b><br>原来　${trial(item.id,intact()).route.join(' → ')} → ${trial(item.id,intact()).text}<br>这次　${item.route.join(' → ')} → ${item.text}</p>`).join(''))}
         ${s.prior?`<p class="jg-earlier">再前一轮 · 省去 ${badge(s.prior.opts)}。${report(s.prior)}</p>`:''}
        </div>`:''}`
  }
  function stripChecks(s,k,v){
    if(Object.hasOwn(s.opts,k)){
      s.opts[k]=v
      const dirty=s.result&&badge(s.result.opts)!==badge(s.opts)
      s.msg=dirty?'已改下一轮，下面仍是上回的实跑记录。':s.result?'已调回上回的配置。':'已经勾好，选择要跑的副本。'
      return
    }
    const r={opts:copy(s.opts),...runTable(s.opts,k==='batch'?5:1)}
    if(JSON.stringify(s.result)!==JSON.stringify(r)){s.prior=s.result;s.result=r}
    s.msg=report(r)+' '+(r.batch.length===1?'这一本没有故障，能说明哪些检查值得去掉吗？':
      outcomeNote(r)+(r.bad||r.late?'':' 五个样本以外仍须另测。')+
      (!s.opts.echo?' 少写了五次提醒。':''))
  }


  const reels=[
    {id:'甲',a:1,b:24,latest:1,ver:1,stored:true,checked:true},
    {id:'乙',a:25,b:48,latest:2,ver:2,stored:false,checked:true},
    {id:'丙',a:49,b:72,latest:2,ver:1,stored:true,checked:true},
    {id:'丁',a:73,b:96,latest:1,ver:1,stored:true,checked:false}
  ]
  const work={paint:'重算再验',test:'只补试映',keep:'直接沿用'}
  const evidence=[
    ['menu','01:20　底图清单','甲 1、乙 2、丙 2、丁 1。数字是各段应交的版次。'],
    ['library','01:24　存放清点','四段都在 A 机。片库逐份清点，只有甲、丙、丁存有副本。'],
    ['qa','01:26　试映单','甲 1、乙 2、丙 1 均已试映通过。丁还没试映。'],
    ['run','01:28　换班记录','A 机回收，临时片全清空。接班人在空白的 B 机工作。'],
    ['report','01:29　自动摘要','四段均算完，建议继续。']
  ]
  const changes={receipt:'乙的排队号迟到',reboot:'只重启控制进程',order:'试映单晚交',restore:'乙在回收前入库',late:'回收后去 A 机取乙'}
  const effects={
    receipt:'操作员拿到一个排队号。去片库复查，仍只有甲、丙、丁三份。',
    reboot:'A 机没有回收，四份文件都能原地打开。其余记录不变。',
    order:'试映单迟到五分钟，核过的影片、版次和结果都相同。',
    restore:'片库在 A 机回收前入库了同一份乙 2。今早从片库能完整读回。',
    late:'A 机回收以后才有人去取乙。旧机已空，片库仍只有甲、丙、丁。'
  }
  function reelsNow(twist=''){
    return reels.map(r=>({...r,found:r.stored||twist==='reboot'||twist==='restore'&&r.id==='乙'}))
  }
  function needed(r){
    return !r.found||r.ver!==r.latest?'paint':r.checked?'keep':'test'
  }
  function consequence(r,pick){
    if(pick===needed(r))return ''
    if(!r.found)return '交班后找不到这段影片。'+(pick==='test'?'要补试映，放映机里能装什么？':'直接沿用时，能从哪儿拿到要交的文件？')
    if(r.ver!==r.latest)return '试映过的是第 '+r.ver+' 版，清单写的是第 '+r.latest+' 版。'+(pick==='keep'?'直接沿用会交出旧底图。':'再放一次能把底图变成新版吗？')
    if(pick==='paint')return '这一段的成片和底图是同一版。重算这 24 帧能补上哪条新证据？'
    if(pick==='keep')return '片库能取回这一段，有没有同版试映记录？'
    return '同一段、同一版已经试映过。哪项变化让它失效了？'
  }
  function reelStrip(){
    return `<div class="jg-film">${reels.map((r,i)=>{
      // The arc of the stars identifies each reel. The printed ranges carry all facts.
      const sky=Array.from({length:10},(_,j)=>{
        const rad=10+5*j,angle=.15+i*.48+j*.62
        const pn=a=>[51+Math.cos(a)*rad,31+Math.sin(a)*rad*.57].map(x=>x.toFixed(1)).join(' ')
        return `<path d="M${pn(angle)} Q${pn(angle+.1)} ${pn(angle+.2)}"/>`
      }).join('')
      return `<div><svg viewBox="0 0 102 62" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
        <circle cx="51" cy="31" r="2"/>${sky}
        <path d="M1 55L12 48L27 51L40 43L63 52L82 50L90 52L102 50"/>
      </svg><b>${r.id} · 第 ${r.ver} 版</b><span>${r.a}–${r.b} 帧</span></div>`
    }).join('')}</div>`
  }
  function picture(s){
    const selected=s.slips
    const plan=s.plan
    const complete=!!s.agreed
    const log=s.history.map(x=>`<li>${x}</li>`).join('')
    return `<figure class="jg-cinema"><figcaption>渲染机留下的场记 · 24 帧一段，以下是实际算出的版本</figcaption>${reelStrip()}</figure>
      <fieldset class="jg-evidence"><legend>勾两份记录，说明换班后乙的成片还能不能从原地或片库取回。先只判文件在不在。</legend>
      ${evidence.map(([key,t,words])=>`<label><input type="checkbox" data-jg="cite-${key}" id="jg-cite-${key}"${selected.includes(key)?' checked':''}><span><b>${t}</b>${words}</span></label>`).join('')}
      </fieldset>
      <div class="jg-plan">${reels.map((r,i)=>choose('piece-'+i,'接手'+r.id+'段',{'':'选择工序',...work},plan[i])).join('')}</div>
      ${bar(button('submit-plan',complete?'初单已留底':'交给下一班','ft-primary',complete))}
      ${!complete?note(s.msg):`<div class="jg-approved" tabindex="-1"><b>第一份交班单已留底</b>
          ${s.agreed}</div>
        <h3>换一条记录，重新排乙段</h3>
        <p>每次都从同一份初单出发。试着找一个能减少重算的条件。只拿到新单号算不算？</p>
        ${choose('twist','把哪件事换掉',{'':'先选改动',...changes},s.twist)}
        ${s.twist?`<p class="jg-slip">${effects[s.twist]}</p>`:''}
        ${choose('redo','这次把乙交给哪道工序',{'':'先作预测',...work},s.redo)}
        ${bar(button('screen','排一次新工序','ft-primary'))}
        ${note(s.msg)}
        ${log?`<ol class="jg-trail">${log}</ol>`:''}
        <p class="jg-small">回改上方初单会重开这道题。撤回一步能取回改动前的记录。</p>`}`
  }
  function submitReels(s,k,v){
    if(k.startsWith('piece-')||k.startsWith('cite-')){
      if(k.startsWith('piece-'))s.plan[+k.slice(6)]=v
      else{
        const key=k.slice(5)
        s.slips=s.slips.filter(x=>x!==key)
        if(v)s.slips.push(key)
      }
      s.agreed='';s.twist='';s.redo='';s.msg='';s.history=[]
      return
    }
    if(k==='submit-plan'){
      if(!s.plan.every(Boolean)){s.msg='还有分段没排工序。已有选择保留。';return}
      const problems=reelsNow().map((r,i)=>consequence(r,s.plan[i])).map((d,i)=>d?reels[i].id+'段，'+d:'').filter(Boolean)
      const right=s.slips.length===2&&['library','run'].every(key=>s.slips.includes(key))
      const proof=s.slips.length!==2?'只选能说明乙去向的两张记录。':
        !s.slips.includes('library')?'这两张不能列清乙究竟存在哪几处。':'存放清点有了。哪份记录能证明换班时原机还在不在？'
      if(problems.length){
        s.msg=`${4-problems.length} 段安排恰当。${problems[0]} `+(right?'两张去向凭据成立。':proof)
        return
      }
      if(!right){s.msg='四段工序都对。'+proof;return}
      s.agreed='甲沿用，乙、丙重算再验，共 48 帧。丁只补试映。存放清点和换班记录合看，乙的唯一成片随 A 机回收而丢失。丙能取回，底图却已经换版。'
      s.msg=''
    }
    if(k==='twist'){s.twist=v;s.redo='';s.msg=''}
    if(k==='redo'){s.redo=v;s.msg=''}
    if(k==='screen'){
      if(!s.twist||!s.redo){s.msg='先换一条记录，再定乙段的工序。';return}
      const now=reelsNow(s.twist)
      const diff=now.filter((r,i)=>needed(r)!==s.plan[i])
      const why=consequence(now[1],s.redo)
      if(why){s.msg='乙段的安排还需核对。'+why;return}
      const frames=now.filter(r=>needed(r)==='paint').length*24
      const text=changes[s.twist]+'。'+(diff.length?
        '乙 2 可取，原试映有效。只需重算丙，合计 '+frames+' 帧。':
        '乙的唯一成片仍没留下，乙、丙仍要重算 '+frames+' 帧。')
      s.msg=(diff.length?'这条新证据可以改签。':'预测相符，但没省下重算。再试一种条件。')+text
      if(!s.history.includes(text))s.history.push(text)
    }
  }


  const desks={
    proof:{start:()=>({id:'a',set:Object.fromEntries(Object.keys(books).map(k=>[k,makeBook(k)]))}),render:proof,apply:editBook,reset:'重开四本'},
    depot:{start:()=>({mode:'path',fault:'both',trial:null,replays:[],msg:''}),render:depot,apply:restore,reset:'重新交图'},
    prune:{start:()=>({opts:intact(),result:null,prior:null,msg:''}),render:prune,apply:stripChecks,reset:'恢复五步'},
    film:{start:()=>({slips:[],plan:['','','',''],msg:'',agreed:'',twist:'',redo:'',history:[]}),render:picture,apply:submitReels,reset:'重排四段'}
  }
  function lab(name,label){
    const d=desks[name]
    return `<div class="jg-lab" data-jg-lab="${name}" role="group" aria-label="${label}">
      <div class="jg-panel">${d.render(d.start())}</div>
      <div class="jg-tail">${bar(button(name+'-back','撤回一步','ft-text',true),button(name+'-reset',d.reset,'ft-reset'))}
      <div class="jg-notice" role="status" aria-atomic="true"></div></div></div>`
  }
  function render(){
    return `<section id="experiment">
      <h2>接班时，先替读者翻一页</h2>
      <p class="ft-intro">《江湾桥录》第 07 页要把三孔改成四孔。总稿已经核定。校样存在另一个目录，要求从目录点进来，图和图签都对得上，还得保住校者写在页边的话。</p>
      ${lab('proof','校对柳桥页')}
      <p class="ft-note">四本各自独立，换本会保留已做的事。图志、时间和校对单都是虚构的，整页只在内存里试排，不会修改文件或向外发送。撤回用来换一种走法，真实改稿要另存底本。</p>
      <p>一条进度记录有两种读者。人想知道昨夜忙到了哪里。新接手的 Agent 要决定第一笔落在哪儿，落下去会不会盖住别人的字。前一问可以从夜班手记读起，后一问还得走到目标目录。</p>
      <p>设想要更新一套研究资料。先用篇目编号找漏项，再分别比对原文和附件，最后从交给读者的入口打开成品。只改了项目说明，就不用重新采集每篇原文。若上次同步的底本已找不到，先找双方都承认的那一版。仅凭今天两份文字不一样，分不清谁后来动过笔。</p>
      ${links(section(6,'原章 · 写在执行之前的「已同步」'),source('DS-19/s2-5','一桩只在真实入口出现的故障'))}

      <h3>第一次开工，该给下一班留什么？</h3>
      <p>2025 年 11 月，Anthropic 在一项 Web 应用实验里看到两个相反的毛病。上一班想一次做完，窗口用尽时功能只写了半截。下一班见文件不少，又过早收工。换班还可能把大半时间花在摸索怎么启动，或只跑了单元测试就把整项勾掉。</p>
      <p>他们给首轮一份特殊委托，列出两百多项可操作的功能，起初都未通过。留下启动脚本、工作日志和首笔提交。以后每班先对目录、提交史和清单，启动应用，走一次基础路径。发现旧功能坏了先修，再挑下一项。两种角色用的是同一套工具和运行框架，换的是起始任务。浏览器工具看不见的原生弹窗仍会漏验。</p>
      ${details('docs','另看一次跑了约 25 小时的 Codex 实验',`
        <p>2026 年 3 月，OpenAI 报告 GPT-5.3-Codex 在空仓库制作设计工具，约用 1,300 万 Token，生成约 3 万行代码。这是一次连续运行，作品可试用，未达到生产交付标准。四个问题分别由以下文件承接。</p>
        <dl class="jg-map">${pair('交什么','<code>docs/prompt.md</code>　目标、非目标和完成条件。')}${pair('分几段','<code>docs/plans.md</code>　里程碑、验收方法与选择理由。文章小标题写作 Plan.md。')}${pair('怎么做','<code>docs/implement.md</code>　约束改动范围，每段失败先修。')}${pair('做到哪','<code>docs/documentation.md</code>　已完成项、运行方法、剩余问题和决定。')}</dl>
        <p>今天若仅委托改一张图，我会把这四问写到一张可核实的工单上。若多人分头更改任务和标准，再把决策、产物和验收记录按版本分开。</p>`)}
      ${links(source('Anth-09/s2-5','四种接班失误'),source('Anth-09/s2-2','两次委托的差别'),source('OAI-05/s2-3','四份文件分别记什么'),section(1,'原章 · 跨窗口接力'))}
    </section>
    <section id="jg-restore">
      <h2>第 86 条记录还在，图还能取回来吗？</h2>
      <p>另接一张还没入册的 08 号详图。画图的工作台可以单独回收，控制进程可以重启，给模型看的窗口也能清空。会话簿总是保存，资料库只保存真正交进去的文件。这张图没有其他备份。</p>
      ${lab('depot','08 号图的交接与恢复')}
      <p>建应用时，编排框架可以先写好「画图、核图、入册」的顺序。任务真正跑起来以后，谁知道刚才在哪儿停下，谁能调回那张图？这些是运行框架（Harness）要解决的事。Google Cloud 的概念指南也给了一个轻量边界。只靠固定说明答一道问题，通常用不着这一整套。</p>
      <h3>为什么有两处都管「记住」？</h3>
      <p>2026 年 4 月，Anthropic 回顾 Managed Agents 的设计。早期把会话、控制循环与执行环境放在同一容器。事件流不再更新时，很难判断是哪儿断了。拆开以后，新控制进程能接着读旧事件，坏掉的容器也可以单独重建。</p>
      <p>会话簿保留已经记过的事。窗口只放这一次交给模型的部分，控制循环可以向前翻几条，换一种整理方法再交给模型。资料库管的是那张图的内容。上面的练习刻意把「唤起」和「取回一条记录」分开，便于逐步查验，实际系统可以连着做。</p>
      ${details('interfaces','对着原图查六个接口各管什么',`
        <dl class="jg-map">
          ${pair('会话','按序追加事件，同一条追加可去重。可取整段记录或尚待处理的事件。')}
          ${pair('调度','按会话号唤起控制循环，失败时可再试。')}
          ${pair('控制循环','提出操作，接收结果，把进展写回会话。')}
          ${pair('执行环境','依资源清单准备好环境，按工具名称和输入执行。')}
          ${pair('资源','由持久存储提供地址或引用，说明要挂到哪里。')}
          ${pair('工具','名称、说明和输入结构。可以由不同执行者提供。')}
        </dl><p>按 Anth-11 附图 11-01 重排。另图 11-02 画的是从会话取事件。作者报告，容器推迟到需要时再启动后，等待第一个响应 Token 的时间 p50 降约 60%，p95 降超 90%。这组数没有测整项任务节省了多少时间。</p>`)}
      ${links(source('Goog-02/s2-3','编排与运行'),source('Anth-11/s2-2','图 11-01 · 六个接口'),source('Anth-11/s2-5','图 11-02 · 窗口取事件'),source('Goog-06/s2-5','另一种选择 · 挂起计算环境'))}

      <h3>同一句「恢复了」，接下来做的事可能相反</h3>
      <dl class="jg-map">
        ${pair('继续派工','OpenAI 的 Symphony 重新看工单。退出活动范围就停相应工作。若只是刷新失败，现有工作先保持，到下一轮再核。')}
        ${pair('另起一次尝试','DeepSeek 的 Super-agent 原型把运行中断的尝试结束，在原工单下交给新尝试，并提醒先查目录、提交史和远端。若已等人答复且没有新输入，通常继续等。')}
        ${pair('只补汇报','MiniMax Code 报告写到，完成但尚未报出的结果会补报。中断的轮次只按失败汇报一次，不会静默重跑。')}
      </dl>
      <p>这些方案回答的问题不同。若换班前另有一项获准的寄送，工作单、待发记录和会话都可以完整保留，却还缺接收方是否受理的证据。先按原单查对端。查不到，也没有可靠的去重保证，就把结果标成未知，暂停重送。</p>
      ${links(source('OAI-06/s2-6','Symphony 的两段核对'),source('DS-08/s2-7','重启时怎样换人'),source('DS-12/s2-4','本地待发记录'),source('MiniMax/attention','MiniMax 报告 §4.1，第 22 页'),section(3,'原章 · 几种恢复策略'))}
      ${details('fit','如果图志已经有自己的编辑台',`
        <p>要让编辑留在原来的校样旁边，先看现有产品缺什么。OpenAI 示范过三种接法。一次性任务可交给 <code>codex exec</code>，要用程序发起和接续任务可用 SDK。若界面需要把会话、事件和审批放在同一处，可看 app-server 的客户端协议。</p>
        <p>若希望由平台维护控制循环，9 月介绍的 OpenAI Agents API 允许另选执行环境。Google Cloud 5 月介绍的开发入口则从工作台、托管接口到可自定义的 ADK。选哪一种，都要验证换机后哪个引用仍有效，谁还可以读取，谁能改稿。</p>
        ${links(source('OAI-07/s2-3','三种接法'),source('OAI-12','托管与执行'),source('Goog-08','Google Cloud 当时列出的入口'))}`)}
    </section>
    <section id="jg-judges">
      <h2>校者多看一遍，看的是什么？</h2>
      <p>一位校者只数图袋里的桥孔，另一位沿读者目录翻页。两个人的认真程度可能相同，能发现的错误不同。要请另一位 Agent 评审，先说明它要动手试什么、在哪个版本上试。</p>
      <p>Anthropic 在 2026 年 3 月写过两类评审。前端设计看整体、原创性、工艺和功能，用带分项说明的例子校准偏好，尤其看重前两项。评审用词也会反过来影响创作。只在标准里写了一句「博物馆级」，作品风格就开始趋同。</p>
      <p>全栈应用换成产品深度、功能、视觉和代码质量，单项不过也得返工。规划者定范围，生成者和评审先把每个阶段的完成条件写进文件，再让评审沿真实界面去试。一个例子很小。约定是拖出一整块矩形，实际却只有起点和终点两块着了色。只检查有无这个工具会放过它。</p>
      ${links(source('Anth-10/s2-1','前端设计的四项标准'),source('Anth-10/s2-2','分段约定与验收'),section(2,'原章 · 三种角色'))}
      <h3>两次拆掉的东西不同</h3>
      <p>早先 Sonnet 4.5 接近窗口上限时会过早收尾。团队曾换成全新窗口，用书面记录接班。Opus 4.5 已能改为连续会话与自动压缩，省掉强制重置。到 Opus 4.6 又拿掉分段开发（Sprint），仍保留规划者和评审。评审挪到构建末尾，下面这份账里仍然出现了三轮。</p>
      ${rowBill()}
      <p>评审在这次实验里也听不见声音。检查能否录到音和评价音乐好不好听，需要不同的证据。若要省去一轮 QA，得比较同一个任务删前删后的返工和漏项。这一张账只能回答当时实际花了多少。</p>
      <p>早一版 Opus 4.5 做的是游戏编辑器。独跑 20 分钟，花了 9 美元，屏幕上的实体不响应操作。用完整框架花了 6 小时、200 美元，终于能动，碰撞和关卡仍有缺陷。再拿 200 减去上表的 124.70，换掉了模型、任务和框架，算不出拆除分段的收益。</p>
      ${links(source('Anth-10/s3-1','两次实验与分轮账单'),source('Anth-10/s2-3','哪一步先退役'),source('Anth-11/s1','换模型后为何不用重置'))}
    </section>
    <section id="jg-prune">
      <h2>如果只能少做一步，你先拿走哪步？</h2>
      <p>编辑部准备让 Agent 批量抄页。希望少打扰一次，又有三条底线。坏脚本别进队列，校注不能丢，图文没齐别签字。试一份平常的，再把同一套做法交给五份校样。</p>
      <p class="ft-note">另开一组模拟。开工时记下副本版号，整页重抄。旧队列只报已排队，脚本没启动也不另报错。遇到检查失败就停，否则交班时自动签本地校样。每本至多一种故障，另有独立底稿供事后查缺。</p>
      ${lab('prune','图志五次对照')}
      <p>这五本只比较固定流程。换成真实模型，提醒或许会改变它的选择。复测时固定模型、工具、任务、终验标准和客户端版本，只换一项，再去看失败位置、补救次数、耗时和费用。别让同一段被测程序顺手把考卷也改了。</p>
      <h3>哪些麻烦值得留给工具？</h3>
      <p>OpenAI 团队 2 月回顾一个从空仓库起步的项目。开头约百行的 AGENTS.md 指向计划和规范。各份改动用自己的应用实例、日志和指标。结构检查报错时把修复入口写清，后台再查已经散出去的老写法。下一次编辑无需从聊天记录里重找那条意见。</p>
      <p>9 月，Ryan Lopopolo 在 Google Cloud 访谈里说，可以把反复提醒逐步移到仓库文档、静态检查、测试和更早的评估里。优先复用现有运行框架，把精力放在工具和上下文。对图志而言，我会先把「从目录点 07」留给下一班。在隔离的校样上复现过断链，再让独立检查替我走这条路。</p>
      ${links(source('OAI-02/s2-4','仓库入口与维护'),source('Goog-07/s2-3','检查移到哪里'),source('Anth-23/s2-4','测试和检查由谁验收'),section(4,'原章 · 让仓库可读'))}
      <h3>换模型时，要保留哪一组对照？</h3>
      <p>Anthropic 12 月的客服实验里，退款或升级处理后又查一遍订单，在 44 张模拟工单上平均每单多花约 23%。另一次每次调用都让模型审，单均成本约增 89%，没有测到准确率提升。两项分别测，不能相加。这里重查的是已有结果的工单，不能据此取消结果未知时的核对。</p>
      <p>同文还有一场交接失败。每班 12 张工单，显示 6,000 Token 的倒计时，倒数时模型提前写交接笔记，却没人接。只算 18 班各自最后 5 张，解决了 37/90。把倒计时改成 40,000 时是 90/90。两边都没有真正强制截断。这里的 90 和上文的 44 不是同一批计数。</p>
      <p>MiniMax Code 的表 14 给了另一种反例。打开参数修复，M3.1-Flash 调用错误率从 3.15% 降到 0.46%，DeepSeek-V4.1-Flash-1017 从 0.45% 到 0.51%，M4 从 0.41% 到 0.31%。后两项未达统计显著。换看压缩窗口内冻结工具目录，后两款模型在工具变更后的字节级一致前缀比例都从 0% 升至 100%。这里保护的是可复用前缀。报告还说明，部分 M3.1-Flash 历史行用的是早期客户端。</p>
      ${links(source('Anth-21/s3-1','图 2、3 与 8 的分母'),source('MiniMax/transfer','表 14 · 补丁和前缀'),source('MiniMax/exhibits','核对报告原表'),section(5,'原章 · 换模型后重新测'))}
      ${details('plugin','如果退役的是整个插件',`
        <p>DeepSeek Harness 早期预览把循环、工具与存储都做成能替换的插件。后来 v0.3.0-rc.3 的迁移说明移除内置 workflow 和 ralph，要求更新旧指令并用新会话核工具清单。</p>
        <p>假设它每夜更新图志。我还会查旧定时器是否已注销，昨天的记录能否读出，未完那一页归谁，以及换成新插件后，执行者是否还要先核页再签。原入口退役，这些先后关系仍要有人管。</p>
        <p>DSH 的复盘 0001 有个提醒。测试手工装配了插件，行覆盖率达到 100%。编辑器沿真实入口接进来却失败。0002 还记录了刷新快照时，工具缺失的信号混进了新预期。把交付入口和独立判据留在回归里，两次问题才能分别被发现。</p>
        ${links(source('DS-01','一切皆插件的早期方案'),source('DS-16','卸载与清理'),source('DS-19/s2-5','原始复盘'),source('DS-19/s2-1','迁移说明'))}`)}
    </section>
    <section id="jg-reels">
      <h2>天文馆今早要补算多少帧？</h2>
      <p>一条星影片分成四段，逐段独立渲染。沿用同版、能取回又试映通过的段。缺试映的可以补验。没有成片或底图过期才重算，每次重算后都要试映。拷贝不改版本，已通过的试映随同一份片子保留。请尽量少做重复工。</p>
      ${lab('film','接续星影片的四个分段')}
      <p>下一份交接记录，试着用一句话写清，在哪个入口读到了哪一版，谁动哪一个地方会让这次核对过期。再让没看过上一班对话的人试着继续。第一处不得不靠猜的地方，就是值得补证的地方。</p>
      ${links(section(6,'回到研究项目'),'<a href="#learn/2/1/experiment">工程 · 重启后能否再发</a>')}
    </section>`
  }


  function mount(host){
    const doc=host.ownerDocument
    for(const lab of host.querySelectorAll('[data-jg-lab]')){
      const name=lab.dataset.jgLab,d=desks[name]
      const panel=lab.querySelector('.jg-panel'),live=lab.querySelector('.jg-notice')
      const el=k=>lab.querySelector(`[data-jg="${k}"]`)
      const back=el(name+'-back'),start=el(name+'-reset')
      let state=d.start()
      const trail=[]
      function act(e){
        const origin=e.target.closest(e.type==='click'?'button[data-jg]':'select[data-jg],input[data-jg]')
        if(!origin||origin.disabled||!lab.contains(origin))return
        const key=origin.dataset.jg
        const undo=origin===back,reset=origin===start
        const saved=[...panel.querySelectorAll('details[open]')].map(x=>x.dataset.jgDetail)
        const was=state
        if(reset){
          state=d.start()
          trail.length=0
        }else if(undo){
          if(!trail.length)return
          state=trail.pop()
        }else{
          if(origin.matches('select')&&origin.selectedIndex<0)return
          const updated=copy(was)
          d.apply(updated,key,origin.type==='checkbox'?origin.checked:origin.value)
          if(JSON.stringify(updated)===JSON.stringify(state)){
            const reply=panel.querySelector('.jg-response')
            if(reply&&origin.matches('button'))live.textContent=reply.textContent
            return
          }
          trail.push(state)
          state=updated
        }
        const checkbox=origin.matches('input')
        featurePages.redraw(panel,d.render(state),origin)
        if(!reset)for(const a of saved){
          const found=panel.querySelector(`[data-jg-detail="${a}"]`)
          if(found)found.open=true
        }
        if(checkbox){
          const twin=el(key)
          if(twin){origin.checked=twin.checked;twin.replaceWith(origin)}
        }
        back.disabled=!trail.length
        const first=panel.querySelector('select,input,button:not(:disabled)')
        const reply=panel.querySelector('.jg-response')
        const photo=panel.querySelector('.jg-sheets')
        let focus=reset?first:undo?(back.disabled?start:back):el(key)
        const pre=key.startsWith('guess-')
        if(pre||['folder','peek'].includes(key))focus=photo
        if(key==='diff'&&panel.querySelector('.jg-diff'))focus=panel.querySelector('.jg-diff')
        if(key==='submit-plan'&&state.agreed)focus=panel.querySelector('.jg-approved')
        if(!focus||focus.disabled)focus=reply||first
        const box=focus.getBoundingClientRect()
        const out=box.top<110||box.bottom>window.innerHeight-12
        const hidden=reply&&reply.getBoundingClientRect().bottom>window.innerHeight-15
        if(!undo&&!reset&&origin.matches('button')&&reply&&(out||hidden)&&focus===el(key))focus=reply
        if(!focus.matches('button,select,input'))focus.tabIndex=-1
        if(doc.activeElement!==focus)focus.focus({preventScroll:true})
        const rect=focus.getBoundingClientRect()
        if(reset||pre||rect.top<110||rect.bottom>window.innerHeight-12||focus===reply)
          focus.scrollIntoView({block:rect.height>window.innerHeight-150?'start':'center',inline:'nearest'})
        live.textContent=reset?'本组已重置。':undo?'已撤回一步。':
          focus===reply||focus.matches('.jg-approved')?'':key==='book'?`已翻到${books[state.id]}。${state.set[state.id].first||'尚未开封。'}`:
          reply?.textContent||''
      }
      lab.addEventListener('click',act)
      lab.addEventListener('change',act)
    }
  }
  window.studyFeatures['0-5']={title:'夜班说图志已同步，第四个桥孔在哪儿？',menu,render,mount}
})()
