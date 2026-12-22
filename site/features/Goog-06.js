;(()=>{
  'use strict'
  const menu=[['experiment','空出来的机位'],['ace-pages','四页底图'],['ace-pond','图还在，委托呢'],['ace-pool','给录音馆排班']]
  const a=(k,t,attrs='')=>`<button type="button" data-ace="${k}" ${attrs}>${t}</button>`
  const primary=(k,label)=>a(k,label,'class="ft-primary"')
  const row=(...args)=>`<div class="ft-actions">${args.join('')}</div>`
  const choose=(k,t,on,extra='')=>a(k,t,`aria-pressed="${on}" ${extra}`)
  const pick=(key,title,choices,value)=>`<label class="ace-field"><span>${title}</span><select name="ace-${key}" data-ace="${key}">${Object.entries(choices).map(([k,v])=>`<option value="${k}"${k===value?' selected':''}>${v}</option>`).join('')}</select></label>`
  const jump=(key,txt)=>`<a href="#source/${key}">${txt}</a>`
  const refs=(...x)=>`<p class="ft-source">${x.join('　')}</p>`
  const here=(key,txt)=>jump('Goog-06/'+key,txt)
  const zero=()=>({report:null,records:[]})
  const msg=(s,title,text,save=true)=>{
    s.report=[title,text]
    if(save)s.records.push(s.report)
  }
  const copy=x=>JSON.parse(JSON.stringify(x))
  const idleLabel=['照片台','水线台','晨报台']
  const initPower=()=>({...zero(),mode:['up','up','new'],seen:[false,false,false],busy:[false,true,false],scratch:[1,2,0]})
  const used=s=>s.mode.filter(x=>x==='up').length
  const status=(s,i)=>s.mode[i]==='new'?'等机位':s.mode[i]==='down'?'已挂起':!s.seen[i]?'尚未核对':s.busy[i]?'后台导图中':'前后台已空'
  const detail=(s,i)=>s.scratch[i]?'有批注 · 第 '+s.scratch[i]+' 版':'没写过批注'
  function pulse(s){
    return `<figure class="ace-host">
      <div class="ace-top"><strong>活跃机位　${used(s)} / 2</strong><span>打开的会话　${s.mode.filter(m=>m!=='new').length}</span></div>
      <div class="ace-slots">${idleLabel.map((name,i)=>{
        const live=s.mode[i]==='up'
        return `<div class="ace-desk ace-${s.mode[i]}">
          <b>${name}</b>
          <svg viewBox="0 0 100 72" aria-hidden="true">
            <rect x="10" y="9" width="80" height="46" rx="3"/>
            <path d="M40 55v8h20v-8M29 64h42"/>
            ${live?`<path d="M15 24h13m5 0h6m5 0h17m6 0h15"/>
              <path class="ace-trace" d="${!s.seen[i]?'M16 42h8m7 0h8m7 0h8m7 0h8m7 0h8':s.busy[i]?'M16 42h9l4-9 5 15 5-9 4 3h9l6-10 5 16 6-8 3 2h11':'M16 42h68'}"/>`:
              s.mode[i]==='down'?'<path class="ace-bold" d="M43 21v20m14-20v20"/>':'<path d="M23 33h13m7 0h13m7 0h13"/>'}
          </svg>
          <strong>${status(s,i)}</strong>
          <span>${s.mode[i]==='new'?'未建现场':!s.seen[i]?'等回信 · CPU 低':detail(s,i)}</span>
          ${a('power-'+i,live?'申请挂起':s.mode[i]==='new'?'开机':'恢复现场',`aria-label="${name} · ${live?'申请挂起':s.mode[i]==='new'?'开机':'恢复现场'}"`)}
        </div>`
      }).join('')}</div>
      <figcaption>看运行中屏幕的下半行。虚线表示还没查过执行器。申请挂起时只查所选的那台。${s.seen.some(Boolean)?'折线表示后台仍在工作，实线表示已查明空闲，双竖线表示已挂起。':''}</figcaption>
    </figure>`
  }
  function power(s,k){
    if(k==='render'){
      if(s.mode[1]!=='up'){msg(s,'水线台还在休息。','先恢复它的现场。');return}
      if(!s.seen[1])return
      s.busy[1]=!s.busy[1]
      msg(s,s.busy[1]?'水线台开始导图。':'水线台已完成导图。',
        s.busy[1]?'前台仍在等回复。现在有一项后台工作。':'执行器确认前台、后台都空了。申请挂起和导出完成是两次不同的动作。')
      return
    }
    const i=Number(k.split('-')[1]),name=idleLabel[i],state=s.mode[i]
    if(state==='up'){
      s.seen[i]=true
      if(s.busy[i]){
        msg(s,name+'没有让出机位。','执行器仍看得到导图。前台在等回信，后台还在做事。空位仍有 '+(2-used(s))+' 个。')
      }else{
        s.mode[i]='down'
        msg(s,name+'已挂起。','执行器确认前台和后台都空了。'+detail(s,i)+'，现场保留。剩 '+(2-used(s))+' 个空位。')
      }
    }else if(used(s)===2){
      msg(s,name+'还得等。','两个活跃名额都在使用。'+(state==='down'?'保留的现场仍然有效。':'没有开始，不会挤掉一台正在工作的机器。'))
    }else{
      s.mode[i]='up';s.seen[i]=true
      msg(s,name+(state==='new'?'第一次开机。':'恢复了。'),detail(s,i)+'。占了一个机位。'+(state==='new'?'从只读底图开始，等待下一条指令。':'保留的是这台自己的工作现场。'))
    }
  }
  const powerView=s=>pulse(s)+(s.seen[1]?row(a('render',s.busy[1]?'让水线台导完':'水线台再开一次导图',s.mode[1]==='up'?'':'disabled')):'')

  // Model one host that keeps four immutable base pages resident. The trial
  // counts only private replacement pages for the currently active guests.
  const initPages=()=>({...zero(),who:'0',part:'0',borrowed:false,blocked:null,marks:guests.map(()=>[0,0,0,0])})
  const dabNames=['湖岸','芦苇','小岛','栈道']
  const guests=['甲','乙','丙']
  const privateN=s=>s.marks.flat().filter(Boolean).length
  const count=ps=>ps.reduce((sum,n)=>sum+n,0)
  const capacity=s=>s.borrowed?16:12
  const missing=s=>guests.filter((_,r)=>!count(s.marks[r]))
  function comparison(s){
    const pages=4+privateN(s),delta=pages-12
    return '三台累计 '+count(s.marks.flat())+' 笔，共 '+pages+' 页。和三台各备一本的 12 页相比，'+(delta===0?'刚好持平。':(delta>0?'多用 ':'省下 ')+Math.abs(delta)+' 页。')
  }
  function task(s){
    const left=missing(s)
    if(left.length)return left.join('、')+'还没有批注。'
    return s.borrowed?'三台都有批注，还借着备用页。':'三台都有批注，没借备用页。'
  }
  function ink(s,k,v){
    if(k==='who'||k==='part'){s[k]=v;s.report=null;s.blocked=null;return}
    const r=+s.who,c=+s.part,ps=s.marks[r],name=guests[r]
    const before=4+privateN(s)
    if(k==='wipe'){
      const old=ps.filter(Boolean).length,lost=count(ps)
      s.marks[r]=[0,0,0,0];s.blocked=null
      msg(s,'重建'+name+'的临时层。',(old?'清掉 '+lost+' 笔，收回 '+old+' 页。其他两台的改动不变。':'原来没有改过，页数不变。')+comparison(s)+task(s))
      return
    }
    if(k==='repay'){
      if(before>12){msg(s,'备用的 4 页暂时还不了。','还需腾出 '+(before-12)+' 页。批注与额度都没改。'+comparison(s));return}
      s.borrowed=false
      msg(s,'已归还 4 页。','所有批注原样保留。'+comparison(s)+task(s))
      return
    }
    // Retry the exact rejected batch. Changing the destination cancels the offer.
    const retry=k==='borrow'
    if(retry){if(!s.blocked)return;k=s.blocked.kind;s.borrowed=true}
    const spread=k==='spread'
    const label=name+(spread?'在四页各记一笔':'在'+dabNames[c]+'页记四笔')
    const added=ps.map((_,i)=>spread?1:i===c?4:0)
    const fresh=ps.flatMap((n,i)=>!n&&added[i]?[i]:[])
    const need=before+fresh.length
    if(need>capacity(s)){
      s.blocked={kind:k,fresh}
      msg(s,label+'，整批未落笔。','现占 '+before+' 页，要给'+name+'的'+fresh.map(i=>dabNames[i]).join('、')+'另留 '+fresh.length+' 页。合计要 '+need+' 页，超出 '+(need-capacity(s))+' 页。已有批注和页数不变。'+task(s))
      return
    }
    s.marks[r]=ps.map((n,i)=>n+added[i]);s.blocked=null
    const same=spread?'':guests.map((g,i)=>i===r?'':g+'的同页 '+s.marks[i][c]+' 笔').filter(Boolean).join('，')+'。'
    msg(s,(retry?'借入 4 页再试。':'')+label+'，已记下。',
      (fresh.length?'给'+name+'新开 '+fresh.length+' 页私有副本。':'全落在自己的旧副本上，没有新开页。')+same+comparison(s)+task(s))
  }
  const pageSketch=[
    'M2 30C9 23 15 30 28 16S46 16 57 7M2 36Q14 27 23 31T57 17',
    'M13 37l-1-26m0 7L5 9m8 14l8-9m10 23V6m0 12 9-7m6 26 1-22m0 8 6-6',
    'M5 29C15 14 29 9 42 17Q54 21 51 26Q39 34 5 29ZM24 20v-8m-4 4 4-9 4 9',
    'M1 5L58 32M1 13l55 26M10 10v6m10-2v7m10-3v8m9-3v7m10-3v8'
  ]
  function pageView(s){
    const used=4+privateN(s),slots=capacity(s)
    const labels=['底','底','底','底',...s.marks.flatMap((ps,r)=>ps.filter(Boolean).map(()=>guests[r]))]
    return `<figure class="ace-tiles">
      <div class="ace-top"><strong>已占 ${used} / ${slots} 页</strong><span>4 页基底 ＋ ${privateN(s)} 页私有副本</span></div>
      <div class="ace-ledger" aria-hidden="true">${Array.from({length:slots},(_,i)=>`<span class="${i<4?'ace-fixed':labels[i]?'ace-filled':''}">${labels[i]||'·'}</span>`).join('')}</div>
      <table class="ace-mesh" aria-label="三台制图机各页的批注笔数与共用情况">
        <thead><tr><th scope="col">底图</th>${pageSketch.map((d,i)=>`<th scope="col" class="ace-base"><svg viewBox="0 0 60 42" aria-hidden="true"><path d="${d}"/></svg>${dabNames[i]}</th>`).join('')}</tr></thead>
        <tbody>${s.marks.map((ps,r)=>`<tr><th scope="row">${guests[r]}</th>${ps.map((v,c)=>{
          const target=r===+s.who&&c===+s.part,short=r===+s.who&&s.blocked?.fresh.includes(c)
          return `<td><span class="ace-cell ${v?'ace-own':''} ${target?'ace-target':''} ${short?'ace-short':''}">${v?v+' 笔':short?'待增':'共用'}</span></td>`
        }).join('')}</tr>`).join('')}</tbody>
      </table>
      <figcaption>上排按归属清点，点号是空位${s.borrowed?'，另起一行的是借来的 4 页额度':''}。下表双框标出选中的一页，虚线格仍读底图。${s.blocked?'标「待增」的格子都还没有私有副本。':''}</figcaption>
    </figure>
    <div class="ace-two">${pick('who','哪台记笔记',guests,s.who)}${pick('part','集中记在哪页',dabNames,s.part)}</div>
    ${row(primary('draw','四笔都记在'+dabNames[+s.part]),a('spread','四页各记一笔'))}
    ${row(a('wipe','清掉'+guests[+s.who]+'的临时层'),s.blocked?a('borrow','借 4 页重试这批'):s.borrowed?a('repay','归还 4 页'):'')}`
  }
  // The workstation, the owner's current instruction and the public board
  // are separate records. A local rewind never rolls the station back.
  const spots=['西滩','北岛','东桥']
  const locations=[[35,69],[105,35],[156,71]]
  const weekly={desk:'林老师的专栏',station:'站内图册'}
  const actors={agent:'用助手自己的岗位',owner:'代表林老师'}
  const policies={both:'两处都可交图',station:'只准交到站内图册',closed:'暂停所有交图'}
  const initialMap=()=>({...zero(),saved:{n:1,p:0},temp:null,next:2,who:'agent',to:'desk',policy:'both',grant:true,host:1,
    wall:{desk:null,station:null},checked:{desk:false,station:false}})
  const legend=x=>x?'第 '+x.n+' 版 · '+spots[x.p]:'还没有图'
  function pondMap(p,tag){
    if(p==null)return `<div class="ace-box"><span>${tag}</span></div>`
    const [x,y]=locations[p]
    return `<svg viewBox="0 0 200 116" role="img" aria-label="${tag}，标记在${spots[p]}">
      <path class="ace-water" d="M5 6Q30 17 36 7L196 6L196 108H5Z"/>
      <path class="ace-land" d="M5 5H88Q79 23 58 35T29 74Q30 89 5 105ZM195 108H75Q66 91 93 90C133 89 122 69 156 71Q172 76 195 40Z"/>
      <path class="ace-land" d="M80 40Q86 26 109 26T129 36Q110 50 80 40Z"/>
      <path d="M6 94L46 25M178 21L155 89M150 77l12 4m-10-11 12 4m-10-11 12 4" stroke-dasharray="3 3"/>
      <path d="M47 76q4-3 8 0t8 0M56 66q4-3 8 0t8 0M123 58q4-3 8 0t8 0M139 20q4-3 8 0t8 0"/>
      <g transform="translate(${x} ${y})"><path class="ace-pin" d="M0 0Q-15-16-10-24A11 11 0 0 1 10-24Q15-16 0 0Z"/><circle cx="0" cy="-19" r="4" class="ace-eye"/></g>
    </svg>`
  }
  const placeName=s=>weekly[s.to]
  function mapView(s){
    const was=s.wall[s.to],shown=s.checked[s.to]
    return `<figure class="ace-pair">
      <div><b>工作区</b>${pondMap(s.saved.p,'已保存的图')}<strong>${legend(s.saved)}</strong></div>
      <div><b>${placeName(s)}</b>${pondMap(shown?was?.p:null,!shown?'还没核对':was?placeName(s)+'已登记的图':'空展位')}<strong>${shown?legend(was):'未核实'}</strong></div>
      <figcaption>环境 ${s.host} · 临时预览　${s.temp===null?'无':spots[s.temp]+'，未保存'}。只有左边已保存的图能交出。</figcaption>
    </figure>
    ${row(a('edit','挪一次标记'),a('save','存入工作区'),a('new','换一台新机器'),a('rewind','还原周一的旧稿'))}
    <div class="ace-auth">
      <div class="ace-two">${pick('who','这次代表谁',actors,s.who)}${pick('to','交到哪个展位',weekly,s.to)}</div>
      <div class="ace-policy">
        <div><b>林老师的代办委托${s.grant?'有效':'已到期'}</b>${a('grant',s.grant?'让代办到期':'林老师重新委托')}</div>
        ${pick('policy','环境外的网关 · 交图范围',policies,s.policy)}
      </div>
      <p class="ace-fine">环境 ${s.host} 只报出处。每次交图都要在外部核对身份和范围。你也可以作为展位管理员只查收件记录。</p>
    </div>
    ${row(primary('put','交已保存的图'),a('verify','看这个展位的记录'))}`
  }
  function mapAction(s,k,v){
    if(['who','to','policy'].includes(k)){s[k]=v;s.report=null;return}
    const title=placeName(s),file=legend(s.saved)
    if(k==='edit'){
      s.temp=((s.temp??s.saved.p)+1)%3
      msg(s,'预览点挪到'+spots[s.temp]+'。','临时层只记了这次试画。工作区还是'+file+'。')
    }else if(k==='save'){
      if(s.temp===null){msg(s,'没有未存的预览。','工作区仍是'+file+'。');return}
      s.saved={p:s.temp,n:s.next++};s.temp=null
      msg(s,'存下'+legend(s.saved)+'。','没有对展位执行交图。换机后可以从工作区再取。')
    }else if(k==='new'||k==='rewind'){
      const fresh=k==='new',old=s.temp
      if(fresh)s.host++
      else s.saved={n:1,p:0}
      s.temp=null
      msg(s,fresh?'环境 '+s.host+' 打开同一个工作区。':'本地图回到周一的第 1 版。',
        (old===null?'没有临时批注。':'临时预览“'+spots[old]+'”已清掉。')+'现在读到'+legend(s.saved)+'。展位和委托记录不变。网关仍按“'+policies[s.policy]+'”执行。')
    }else if(k==='grant'){
      s.grant=!s.grant
      msg(s,s.grant?'林老师重新委托发布到专栏。':'林老师的代办委托到期。',
        '这只影响接下来的代办。助手自有图册的职责、工作区的'+file+'都没变。')
    }else if(k==='put'){
      const owner=s.who==='owner',personal=s.to==='desk'
      const identity=[]
      if(owner&&!s.grant)identity.push('林老师的代办已过期')
      if(personal!==owner)identity.push(personal?'助手的岗位不能替林老师发专栏':'这份代办只覆盖林老师的专栏')
      const inScope=s.policy==='both'||s.policy===s.to
      const audit=actors[s.who]+'，'+(identity.length?identity.join('。'):owner?'委托有效，覆盖这个专栏':'符合岗位职责')+'。网关当时规定“'+policies[s.policy]+'”，'+(inScope?'这个展位在范围内。':'本次交图不在范围内。')
      if(identity.length||!inScope){
        msg(s,'没有交到'+title+'。','环境 '+s.host+' 申请交出'+file+'。'+audit+'展位未改动。')
        return
      }
      const existing=s.wall[s.to]
      if(existing?.n===s.saved.n){
        s.checked[s.to]=true
        msg(s,title+'已登记这份图。','环境 '+s.host+' 送审。'+audit+file+' 已在展位，本次核对后未重复提交。'+(s.temp!=null?'临时预览不会一起交出。':''))
        return
      }
      s.wall[s.to]={...s.saved,previous:existing?.n??null}
      s.checked[s.to]=false
      msg(s,'环境 '+s.host+' 交出了'+file+'。','目的地是'+title+'。'+audit+(s.temp!==null?'未存的预览没交出。':'')+'本地没有回执，请查展位。')
    }else if(k==='verify'){
      s.checked[s.to]=true
      const last=s.wall[s.to]
      const change=last&&last.previous>last.n?'最近一次换展时，重新交出的第 '+last.n+' 版替换了第 '+last.previous+' 版。当时的交图权限有效，选用哪版仍要另核。':''
      const local=!last?'这是本次展位清单的完整结果。':last.n===s.saved.n?'这个展位与本地已保存版本相同。':
        '本地现在是'+file+'。'+(last.p===s.saved.p?'点位相同，版本不同。':'两处标记在不同地方。')+'更改本地文件没有替换这份展品。'
      msg(s,title+(last?'登记的是'+legend(last)+'。':'尚未登记作品。'),local+change)
    }
  }

  // New domain. Each slot represents a recording room for one hour.
  // Regional restrictions, cutoff time and a late signal are independent.
  const slots=[
    ['e9','东馆','09:00','导出尚未结束'],['e10','东馆','10:00','可用'],['e11','东馆','11:00','可用'],
    ['w9','西馆','09:00','镜像未就绪'],['w10','西馆','10:00','可用'],['w11','西馆','11:00','可用']
  ]
  const supplemental={
    low:['09:00　东馆 CPU 很低','东馆没有给出后台结束的信号。'],
    clear:['08:59　东馆执行器确认导出已完，现场已保存，可以让位','东馆 09:00 现在能接一卷。'],
    west:['09:00　西馆镜像已备好，可以使用','西馆 09:00 可接公开卷，原声的地域限制没变。'],
    later:['宣传片的截止延至 12:00','宣传卷可以排 11:00。原声仍须在 11:00 或之前做完。']
  }
  const news={'':'先不取',low:'东馆 CPU 很低',clear:'东馆导出完毕',west:'西馆镜像就绪',later:'宣传延期'}
  const permit={slot:'机位占用',idle:'后台空闲确认',image:'镜像就绪',local:'获准的地域',due:'最晚交付时间',load:'CPU 读数',owner:'发起人同意录音'}
  const initSchedule=()=>({...zero(),prior:null,extra:'',basis:'',tape:'master',master:'',trailer:'',checked:false})
  const roomName=k=>{const cell=slots.find(c=>c[0]===k);return cell?cell[1]+' '+cell[2]:'暂不排'}
  const actualStatus=(s,key,text)=>{
    if(s.prior&&key==='w10')return '临时占用'
    if((key==='w9'&&s.extra==='west')||(key==='e9'&&s.extra==='clear'))return '可用'
    return text
  }
  const roomStatus=(s,key,text)=>{
    if(s.prior&&!s.checked){
      if(key==='w10')return '临时占用'
      return text
    }
    return actualStatus(s,key,text)
  }
  function scheduleView(s){
    return `${s.prior?`<p class="ace-stored"><b>首排留底</b>　原声 ${roomName(s.prior.master)}，宣传 ${roomName(s.prior.trailer)}。</p>
        <p>新消息来了。西馆 10:00 临时占用。原声优先，仍要尽量安排两卷。另查一条材料，每换一条都从首排重算。</p>
        ${pick('extra','本次再拿一条消息',news,s.extra)}
        ${s.extra?`<p class="ace-fine">${supplemental[s.extra][0]}。</p>`:''}`:''}
      <div class="ace-pick">${choose('master','原声 · '+roomName(s.master),s.tape==='master')}
        ${choose('trailer','宣传 · '+roomName(s.trailer),s.tape==='trailer')}</div>
      <p class="ace-fine">正在排${s.tape==='master'?'原声':'宣传'}卷。点机位，再点同一格可清掉这卷。重叠排法会先留下，交班再核。</p>
      <div class="ace-days">${slots.map(([k,room,at,label])=>{
        const all=[s.master===k?'原声':'',s.trailer===k?'宣传':''].filter(Boolean)
        const flag=roomStatus(s,k,label)
        return a('slot-'+k,`<small>${room}</small><b>${at}</b><span>${flag}</span><strong>${all.join('＋')||'—'}</strong>`,`class="${all.length===2?'ace-over':all.length?'ace-booked':''}" aria-pressed="${s[s.tape]===k}"`)
      }).join('')}</div>
      ${pick('basis',s.prior?'补充消息让两卷都能排时，它改了哪项？仍排不下时，选打乱首排的那项实际变化。':'同一时段两个机位都就绪时，哪条约束仍使两卷不能自由对调？',{'':'选依据',...permit},s.basis)}
      ${row(primary('check',s.prior?'核对改排':'核对首排'),a('empty','清掉这卷'))}`
  }
  function scheduleAction(s,k,v){
    s.report=null
    if(k==='extra'){
      Object.assign(s,{extra:v,master:s.prior.master,trailer:s.prior.trailer,tape:'trailer',basis:'',checked:false});return
    }
    if(k==='master'||k==='trailer'){s.tape=k;return}
    if(k==='basis'){s.basis=v;return}
    if(k.startsWith('slot-')||k==='empty'){
      const room=k.slice(5)
      s[s.tape]=k==='empty'||room===s[s.tape]?'':room
      return
    }
    const second=!!s.prior
    if(!s.basis){msg(s,'还缺一条依据。','排程已留在格子里，可以保留或调整。',false);return}
    if(second)s.checked=true
    const canBoth=!second||['clear','west','later'].includes(s.extra)
    const why=!second?'local':s.extra==='clear'?'idle':s.extra==='west'?'image':s.extra==='later'?'due':'slot'
    const errors=[]
    for(const id of ['master','trailer']){
      const label=id==='master'?'原声':'宣传'
      const loc=s[id]
      if(!loc){
        if(id==='master'||canBoth)errors.push(!canBoth?'还没安排优先的原声卷':label+'还没安排，有办法排下两卷')
        continue
      }
      const [,r,time,text]=slots.find(x=>x[0]===loc)
      const state=actualStatus(s,loc,text)
      if(id==='master'&&loc.startsWith('w'))errors.push('原声不能离开东馆')
      if(loc.endsWith('11')&&(id==='master'||s.extra!=='later'))errors.push(label+'到 12:00 才结束，晚于 11:00')
      if(state!=='可用'){
        if(second&&s.extra==='low'&&loc==='e9')errors.push(r+time+' 的'+label+'碰到“'+state+'”，CPU 低不等于后台导出已结束，没有执行器空闲确认不能让位')
        else errors.push(r+time+' 的'+label+'碰到“'+state+'”')
      }
    }
    if(s.master&&s.master===s.trailer)errors.push('一台机不能同时处理两卷')
    const basis=s.basis===why
    const setting='原声 '+roomName(s.master)+'，宣传 '+roomName(s.trailer)+'。'+(s.extra?supplemental[s.extra][0]+'。':'')+'所据为“'+permit[s.basis]+'”。'
    const reason=!second?'原声不能移到西馆。':
      (s.extra?supplemental[s.extra][1]:'')+(!canBoth?'西馆 10:00 被占用，原截止时间没改。只够安排原声。':'')
    if(errors.length||!basis){
      const title=errors.length?(basis?'依据可以留，排程有冲突。':'排程和依据都要重核。'):'机位可以保留，再看依据。'
      const cue=basis?'':second?(s.extra==='low'&&(s.basis==='load'||s.basis==='idle')?'CPU 低不等于后台导出已结束，东馆并未给出后台空闲确认。哪项在首排之后确实变了，直接挡住了原来的排法？':
        canBoth?'找让第二卷重新排得进来的具体条件（后台空闲确认、镜像就绪或最晚交付时间）。':'哪项在首排之后确实变了，直接挡住了原来的排法？'):
        '先只比较同一时段的两个空位。两卷受到的限制相同吗？'
      msg(s,title,setting+errors.join('。')+(errors.length?'。':'')+cue);return
    }
    if(!second){
      s.prior={master:s.master,trailer:s.trailer}
      s.basis='';s.tape='trailer';s.checked=false
      msg(s,'首排成立。西馆刚通知临时占用。',setting+reason+'已按首排留下两卷。请在新条件下调整。')
    }else msg(s,canBoth?'两卷都能按时完成。':'保住原声。宣传卷需要再约。',setting+reason+'换一条消息，重排一次。')
  }
const areas={
    power:[initPower,powerView,power,'恢复两台在用'],
    page:[initPages,pageView,ink,'还原四页底图'],
    map:[initialMap,mapView,mapAction,'从周一重来'],
    plan:[initSchedule,scheduleView,scheduleAction,'清空两轮排程']
  }
  function draw(id,s,back){
    const answer=s.report?`<div class="ace-feedback"><strong tabindex="-1" aria-describedby="ace-story-${id}">${s.report[0]}</strong>
      <div id="ace-story-${id}">${s.report[1]}</div></div>`:''
    return areas[id][1](s)+answer+
      (s.records.length?`<details class="ace-arch"><summary>回看这节的记录 · ${s.records.length} 条</summary><ol>${s.records.map(([t,b])=>`<li><b>${t}</b> ${b}</li>`).join('')}</ol></details>`:'')+
      `<div class="ace-return">${a('undo','退回一步','class="ft-text"'+(back?'':' disabled'))}${a('reset',areas[id][3],'class="ft-reset"')}</div>`
  }
  const board=id=>`<div class="ace-lab" data-ace-unit="${id}">
    <div role="status" aria-atomic="true" class="ace-live"></div>
    <div class="ace-inside">${draw(id,areas[id][0](),false)}</div></div>`
  function render(){
    return `<section id="experiment">
      <h2>两个助手都在等人，能让出两个机位吗？</h2>
      <p class="ft-intro">假设湿地站只有两个活跃机位。照片台和水线台的助手都在等同事回话，CPU 读数也都很低。站长赶着要晨报。选一台申请挂起，再试着给晨报台开机。</p>
      ${board('power')}
      <p>如果晨报已经开机，试着立刻恢复刚挂起的现场。再把另一台的情况查清楚。什么时候能同时看到三个打开的会话？</p>
      <p>Google 在 2026 年 10 月 23 日介绍 Agent Compute Engine，简称 ACE。文中把 Agent 的两部分分开看。Harness 决定下一步，独立的微型虚拟机实际运行工具。模型在想下一步时，之前的导出也可能还在后台执行。</p>
      <p>ACE 把工具运行时和宿主机的执行器配合起来。执行端确认没有活跃指令和后台任务，宿主才知道可以保存现场、让出活跃资源。下一次用到工具时再恢复。</p>
      <p class="ft-note">湿地站是虚构练习。每台运行中的 microVM 占一个机位，挂起由你发起，便于看清先后。原文写的是宿主收到空闲信号后自动挂起，没有承诺固定唤醒延迟或客户总成本为零。</p>
      ${refs(here('s2-1','四类工作负载'),here('s2-5','应用感知空闲'),here('s3-1','哪些数字还需实测'))}
    </section>
    <section id="ace-pages">
      <h2>同样四笔，写在哪儿会把机器挤满？</h2>
      <p>另开一台宿主，内存只留了 12 页。甲、乙、丙三台制图机共用四页底图。每台至少要留下四笔批注，可以集中记在一页，也可以分写到四页。能让三台都交差，又不借备用页吗？</p>
      <p>先给甲落笔，再换乙和丙。遇到整批退回，试试只改一台的写法。把退回的那批借页重做，又会怎样？</p>
      ${board('page')}
      <p>原文说的是操作系统、程序和运行库的静态页。DAX 让各台直接映射预热好的基底。写时复制（CoW）把每台改过的页单独留下。重试时，留意同一台在湖岸又写四笔，和另一台第一次在湖岸写四笔，各自用了多少新页。</p>
      <p>如果每台都独占一本四页图，三台合计 12 页。翻一翻刚才的记录，同样写满十二笔，哪些写法能省下内存？把三台都改成分散写，比较结果还一样吗？</p>
      <p class="ft-note">这是内存页的简化模型。常驻四页、整批写入、可借页数和独占本的比较都是练习设定。真实系统还会回收和压缩。共用静态页不会让另一台看到你的批注，图中是宿主的清点视角。</p>
      ${refs(here('s2-5','预热与写时复制'),here('s3-2','原文段落索引'))}
    </section>
    <section id="ace-pond">
      <h2>恢复周一的稿，展板上还是周一吗？</h2>
      <p>林老师请助手画一张白鹭停靠图。周一的第一版标在西滩。试画在临时层，存稿才进工作区。试着把标记改到北岛，存好，交给林老师的专栏，然后只还原本地稿。</p>
      <p>林老师可以委托助手代发专栏。助手还管着自己的站内图册。假如老师的委托仍有效，网关却只准交到图册，换台新机器再交会怎样？试完再让代办到期，只恢复网关的交图范围。</p>
      ${board('map')}
      <h3>交一张图，四个名字各说明什么？</h3>
      <dl class="ace-names">
        <div><dt>User</dt><dd>林老师发起制图。这不能推断每次交图都是她亲手做的。</dd></div>
        <div><dt>On behalf of</dt><dd>代林老师办这件事，查本次委托是否还覆盖这个专栏。</dd></div>
        <div><dt>Workload</dt><dd>这次动作来自哪个执行环境。换机后出处不同，但同一项代办仍要另查。</dd></div>
        <div><dt>Workforce</dt><dd>助手以自己的岗位管站内图册。它的岗位没有给它发个人专栏的权力。</dd></div>
      </dl>
      <h3>如果助手误信了来信，谁还能拒绝交图？</h3>
      <p>原文在 Built for security 一节谈到邮件里的误导信息。模型可能听错指令，所以 Google 把防护的起点放在最坏的情形。即使沙盒内的最高权限（root）也已失守，箱内仍不应有用户和后端服务的访问凭据。</p>
      <p>每个会话有独立的 microVM，Harness 留在箱外。箱内的短期工作负载身份只标明来源，不能直接调用业务 API。沙盒没有能直连外网或企业私网的标准网卡，通信由代理转交。节点外的 Agent Gateway 核对身份、授权范围和出站策略，通过后才在箱外为请求配上后端凭据。</p>
      <p>再做一次容易出错的交付。让专栏先收到新版，恢复周一的稿，保留有效委托和交图范围，再主动交一次。查展位时想想，网关能判断这张图是不是老师心里想要的版本吗？</p>
      <p>只挪标记、不存，然后换台新机器。临时层、共享的只读底图、持久的用户稿件寿命不同。原文还提到，大量独立磁盘即使空着，也可能先用完挂载槽位，CPU 却还有余量。</p>
      <p class="ft-note">展位、交图范围和周一备份都是本站设定。展位只和当前展品比版本，同版不重交。退回一步可以重演练习，实际的本地回滚没有撤销外部结果的保证。这里不接入账号，也不发送任何内容。</p>
      ${refs(here('s2-3','隔离与外部检查'),here('s2-4','四重身份'),here('s2-6','三类存储'),here('s6','原文留下的问题'))}
    </section>
    <section id="ace-pool">
      <h2>把机位借给录音馆</h2>
      <p class="ft-intro">两卷录音，各需连续一个小时。原声带只能留在东馆，公开宣传卷两馆都能做。两卷都须在 11:00 或之前完成，一台机器一小时只能做一卷。</p>
      <p>格子写的是开工时间。两馆眼下都只有一台机。有人离开时，后台导出可能仍在继续。空闲的机器也得装好对应镜像才能开工。</p>
      ${board('plan')}
      <p>在 Google 描述的负载里，个人交互多在早晚，企业使用集中在各地办公时间。部分评测和训练任务可以晚些跑。把它们排在同一批硬件上，要先看数据能到哪里、镜像和机位能否及时准备好，再看时间窗。把所有业务都移到有空位的地区，会漏掉第一道约束。</p>
      <p class="ft-note">上述班表是独立练习，东、西馆共用当地时间，09:00 和 10:00 开工分别在 10:00、11:00 完成。原声的地域限制不随临时调度改变。</p>
      <h3>到 2026 年 12 月，再问一次“恢复了什么”</h3>
      <p>4 月的 ${jump('Anth-11/s2','Anthropic 托管架构')}把会话日志和执行环境分开。10 月收录的 ${jump('DS-08/s2','DeepSeek 原型')}逐项说明重启后保留哪些记录。ACE 从宿主这一侧解释怎样保留工作现场。换台机器、找回任务来由、确认上一次交付，是三件可以分别验的事。</p>
      <p>文末说的是已经支撑 Google 内部的一些产品，以及计划在随后几个月对外预览。要作容量决定，请拿自己的后台工作量、唤醒尾延迟和允许跨区的任务比例来量，别从“快速”两个字推导预算。</p>
      ${refs(here('s2-7','错峰调度'),here('s5','接入前复验'),here('s9-3','跨文对读'),chapterLink())}
    </section>`
  }
  function chapterLink(){return '<a href="#learn/2/6/bm-post">对照一份早报的交付</a>'}
  function mount(host){
    for(const lab of host.querySelectorAll('[data-ace-unit]')){
      const id=lab.dataset.aceUnit,[start,,update]=areas[id]
      const root=lab.querySelector('.ace-inside'),live=lab.querySelector('.ace-live')
      const find=k=>root.querySelector('[data-ace="'+k+'"]')
      const undo=[]
      let state=start()
      function act(event){
        const select=event.type==='change'
        const origin=event.target.closest(select?'select[data-ace]':'button[data-ace]')
        if(!origin||origin.disabled||!root.contains(origin))return
        const key=origin.dataset.ace,reset=key==='reset',back=key==='undo',open=!!root.querySelector('details[open]')
        let focus=key,say=''
        if(reset){
          undo.length=0;state=start();say='本节已重置。'
        }else if(back){
          const previous=undo.pop()
          if(!previous)return
          state=previous.state;focus=previous.key;say='已退回一步。'
        }else{
          if(select&&origin.value===state[key])return
          const next=copy(state)
          update(next,key,origin.value)
          if(JSON.stringify(next)===JSON.stringify(state))return
          undo.push({state,key});state=next
          if(select)say='本次选择 '+(key==='extra'&&state.extra?supplemental[state.extra][0]:(origin.selectedOptions[0]?origin.selectedOptions[0].textContent:origin.value))+'。'+(key==='extra'?'两卷已还原首排。':'')
          else if(!state.report&&id==='plan'){
            say='当前排'+(state.tape==='master'?'原声':'宣传')+'卷。'+roomName(state[state.tape])+'。'
          }
        }
        featurePages.redraw(root,draw(id,state,undo.length>0),origin)
        const past=root.querySelector('details')
        if(open&&past&&!reset)past.open=true
        live.textContent=say
        const prompt=(!select&&!back&&!reset&&state.report)?root.querySelector('.ace-feedback strong'):null
        const first=root.querySelector('button:not(:disabled),select:not(:disabled)')
        const dst=reset?first:prompt||find(focus)||first
        if(host.ownerDocument.activeElement!==dst)dst.focus({preventScroll:true})
        const rect=dst.getBoundingClientRect()
        if(prompt||rect.top<118||rect.bottom>window.innerHeight-18)dst.scrollIntoView({block:'center',inline:'nearest'})
      }
      lab.addEventListener('click',act)
      lab.addEventListener('change',act)
    }
  }
  window.studyFeatures['Goog-06']={title:'两个助手都在等人，能让出两个机位吗？',menu,render,mount}
})()
