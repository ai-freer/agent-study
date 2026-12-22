;(()=>{
  'use strict'
  const menu=[
    ['experiment','试修同一批请求'],
    ['rx-compare','只让模型答一次'],
    ['rx-window','哪一刻能结案'],
    ['rx-cost','图里省下了什么'],
    ['rx-roll','手摇琴的纸带']
  ]
  const button=(key,label,cls='',attr='')=>`<button type="button" data-rx="${key}" class="${cls}" ${attr}>${label}</button>`
  const pick=(k,label,on,cls='')=>button(k,label,cls,'aria-pressed="'+on+'"')
  const primary=(k,label)=>button(k,label,'ft-primary')
  const actions=(...items)=>`<div class="ft-actions rx-actions">${items.join('')}</div>`
  const field=(legend,body)=>`<fieldset class="rx-set"><legend>${legend}</legend>${body}</fieldset>`
  const select=(name,caption,choices,value)=>`<label class="rx-field"><span>${caption}</span><select data-rx="${name}" name="rx-${name}">${Object.entries(choices).map(([id,label])=>`<option value="${id}"${value===id?' selected':''}>${label}</option>`).join('')}</select></label>`
  const result=(id,head,body)=>`<div class="rx-report"><strong data-rx-focus="${id}" tabindex="-1" aria-describedby="rx-${id}-why">${head}</strong><div id="rx-${id}-why">${body}</div></div>`
  const book=(title,lines)=>lines.length?`<details class="rx-book"><summary>${title} · ${lines.length} 次</summary><ol reversed>${[...lines].reverse().map(x=>'<li>'+x+'</li>').join('')}</ol></details>`:''
  const number=i=>String(i+1).padStart(2,'0')
  const refs=(...items)=>`<p class="ft-source">${items.map(([path,label])=>`<a href="#${path}">${label}</a>`).join('　')}</p>`
  const own=(anchor,label)=>['source/Anth-19/'+anchor,label]
  const fig=(n,h,alt,caption)=>`<figure class="rx-original"><img loading="lazy" src="local-media/Anth-19/19-${String(n).padStart(2,'0')}.webp" alt="${alt}" width="2400" height="${h}"><figcaption><b>原文图 ${n}</b>　${caption}</figcaption></figure>`

  // All six pairs are repeatable local fixtures, made of single-byte characters.
  // The ordinary report can only use the first differing piece of each input.
  const parts=['开头','长段','后轮']
  const baseNames={old:'故障版',top:'只修开头',pack:'整版候选'}
  const baseline={base:'old',long:false,late:false}
  const version=v=>baseNames[v.base]+(v.long?' + 换长段':'')+(v.late?' + 换后轮':'')
  const fixtures=Array.from({length:6},(_,i)=>['a'.repeat(48+i),'b'.repeat(i===5?190:165+i*8),'c'.repeat(63+i*4)])
  function piece(v,i,j){
    const py=fixtures[i][j]
    let rs=py
    if(j===0&&v.base==='old')rs='x'.repeat(53)+py
    if(j===1&&!v.long){
      if(i===0||(i===1&&v.base!=='pack'))rs=py.slice(0,42)+'z'+py.slice(46)
      if(i===5&&v.base==='pack')rs=py.slice(0,17)+'z'+py.slice(18)
    }
    if(j===2&&!v.late&&[0,2,3].includes(i)){
      const at=9+4*i
      rs=py.slice(0,at)+'z'+py.slice(at+3)
    }
    if(py===rs)return {p:py.length,r:rs.length,at:-1}
    let at=0
    while(py[at]===rs[at])at++
    return {p:py.length,r:rs.length,at}
  }
  function scan(v){
    const rows=fixtures.map((_,i)=>{
      for(let j=0;j<parts.length;j++){
        const value=piece(v,i,j)
        if(value.at>=0)return {j,...value}
      }
      return {j:-1}
    })
    const groups=parts.map((_,j)=>rows.flatMap((r,i)=>r.j===j?[number(i)]:[]))
    const n=groups.filter(g=>g.length).length
    const total=rows.filter(r=>r.j>=0).length
    return {rows,groups,n,total}
  }
  const groupList=r=>r.groups.map((g,j)=>g.length?parts[j]+' '+g.join('、'):'').filter(Boolean).join('　')||'没有首差记录'
  function matrix(data,chosen,active){
    return `<div class="rx-matrix">
      <div class="rx-strip rx-th"><span>请求</span>${parts.map(x=>'<span>'+x+'</span>').join('')}</div>
      ${data.rows.map(({j},i)=>{
        const cells=parts.map((_,c)=>{
          const mark=j<0||c<j?'same':j===c?'diff':'hidden'
          return '<span class="rx-piece rx-'+mark+'"><i aria-hidden="true"></i>'+({same:'同',diff:'异',hidden:'未知'})[mark]+'</span>'
        }).join('')
        const row='<span>'+number(i)+'</span>'+cells
        return active?pick('case-'+i,row,chosen===i,'rx-strip'):'<div class="rx-strip">'+row+'</div>'
      }).join('')}
    </div>`
  }
  function ruler(edition,p){
    const longest=Math.max(p.p,p.r)
    const width=n=>(100*n/longest).toFixed(3)+'%'
    const bar=(name,n)=>`<div class="rx-tape"><span>${name}</span><div aria-hidden="true"><i style="width:${width(n)}"></i>${p.at>=0?'<em style="left:'+width(p.at)+'"></em>':''}</div><span>${n}</span></div>`
    return `<div class="rx-bytes"><b>${edition}</b>${bar('Python',p.p)}${bar('Rust',p.r)}
      <small>${p.at<0?'这一片逐字节相同':'首差偏移 '+p.at+'，'+(p.p===p.r?'两边等长':(p.p>p.r?'Python':'Rust')+' 多 '+Math.abs(p.p-p.r)+' 字节')}</small></div>`
  }
  function probe(v,i,j){
    const old=piece(baseline,i,j),now=piece(v,i,j)
    const origin=scan(baseline).rows[i].j,lead=scan(v).rows[i].j
    const prior=j>origin?'在故障版的首差单上，这里原本看不到。':'故障版的首差单已经记下这里。'
    const present=lead>=0&&lead<j?'本轮前面仍有分歧，单看首差单也看不到这一片。':''
    const note=old.at<0?(now.at<0?'两版这一片都与 Python 一致。':'仅这次试修后才与 Python 不同。要查这次带来的变化。'):
      (now.at<0?'这里原先就有差异，本轮已对齐。':'故障版单查也能复现。它早就存在，两版的首差位置和长度都一样。')
    return {old,now,note:note+prior+present}
  }
  const newTrial=()=>({draft:{...baseline,base:'top'},run:null,selected:-1,inspected:-1})
  function trialView(s,log){
    const v=s.run?.v||baseline,r=scan(v),i=s.selected,j=s.inspected
    const pending=s.run&&version(v)!==version(s.draft)
    const previous=s.run&&log.slice(0,log.lastIndexOf(s.run)).reverse().find(x=>version(x.v)!==version(v))
    const delta=previous?(()=>{
      const before=scan(previous.v)
      const diff=r.rows.flatMap((x,k)=>x.j!==before.rows[k].j?[number(k)]:[])
      return `<p class="rx-delta">对照「${version(previous.v)}」的 ${before.total}/6 条、${before.n} 组。${diff.length?'首差所在片或匹配状态改变的请求有 '+diff.join('、')+'。':'六条的首差所在片和匹配状态都没变。'}</p>`
    })():''
    const extra=s.run?`<p class="rx-hint">点一条请求，再单独比一片。即使前面先报了错，也能在本地比这一片。</p>`:''
    let detail=''
    if(i>=0){
      const row=r.rows[i]
      const found=row.j<0?'三片均相同。':`首差在${parts[row.j]}，偏移 ${row.at}。Python 长 ${row.p} 字节，Rust 长 ${row.r} 字节。`
      const q=j>=0?probe(v,i,j):null
      detail=`<div class="rx-inspect"><p tabindex="-1" data-rx-focus="chosen"><b>请求 ${number(i)} · ${version(v)}</b><br>${found}</p>
      ${field('把哪一片从故障版和本轮分别取出来？',actions(...parts.map((x,k)=>pick('isolate-'+k,'单比'+x,j===k))))}
      ${q?result('slice',number(i)+' · 单比'+parts[j],'<p>'+q.note+'</p>')+
        '<div class="rx-rulers">'+ruler('故障版',q.old)+ruler('本轮 · '+version(v),q.now)+'</div><p class="rx-hint">每对尺按较长片段画满，数字为字节。竖线是第一处不同，从 0 起算。</p>':''}</div>`
    }
    const recorded=s.run?result('run',`你估 ${s.run.guess} 组。本轮 ${r.total}/6 条不符，分成 ${r.n} 组。`,
      '<p>'+groupList(r)+'。</p>'+delta+(v.base==='old'&&(v.long||v.late)?'<p>开头先报了差异。看不出后面的替换有没有用，可以取一片单比。</p>':'')):''
    return `<div class="rx-instrument">
      <p class="rx-caption"><b>${s.run?'已跑 · '+version(v):'故障版 · 六条都在开头报错'}</b><span>${s.run?'第 '+(log.indexOf(s.run)+1)+' 次试修':'首差只落在 1 组'}</span></p>
      ${pending?'<p class="rx-hint">下方换了待试设置。图和拆片仍跟上一次实跑。</p>':''}
      ${recorded}${extra}${matrix(r,i,!!s.run)}
      <p class="rx-hint">同为逐字节一致，异为第一处不同。后面没列出的片段暂记未知。${s.run?'':'六条都从开头的第 0 字节起不同，Rust 都多 53 字节。'}</p>
      ${detail}
      </div>
      ${select('base','这次用哪一版',baseNames,s.draft.base)}
      ${field('还想单独换掉哪段？可不选。',actions(pick('long','换成长段的参考实现',s.draft.long),pick('late','换成后轮的参考实现',s.draft.late)))}
      ${field('按最先报错的片名分组。估计会有几组？点一个数试跑。',actions(...[0,1,2,3].map(n=>button('guess-'+n,n+' 组','rx-count'))))}
      ${book('对照每次试修',log.map(run=>{const x=scan(run.v);return '<b>'+version(run.v)+'</b>　估 '+run.guess+' 组，实见 '+x.n+' 组，'+x.total+'/6 条不符。<br>'+groupList(x)+'。'}))}`
  }
  function changeTrial(s,k,value){
    const [kind,num]=k.split('-')
    if(kind==='guess'){
      s.run={v:{...s.draft},guess:Number(num)};s.selected=-1;s.inspected=-1
      return {save:s.run,focus:'run'}
    }
    if(kind==='case'){
      s.selected=Number(num);s.inspected=-1
      return {focus:'chosen'}
    }
    if(kind==='isolate'){
      s.inspected=Number(num)
      return {focus:'slice'}
    }
    s.draft={...s.draft,[k]:k==='base'?value:!s.draft[k]}
    return {say:'待试设置为'+version(s.draft)+'。选个数再试跑。'}
  }

  const feeds={separate:'各取一段',a:'共用甲',b:'共用乙'}
  const replies={a:'上午晴\n傍晚雨',b:'白天晴，晚些有雨'}
  const newReplay=()=>({feed:'separate',keep:true})
  function replay(s){
    const left=replies[s.feed==='b'?'b':'a'],right=replies[s.feed==='a'?'a':'b']
    const reference=left.replace(/\n/g,'')
    const output=s.keep?right:right.replace(/\n/g,'')
    const show=t=>t.replace(/\n/g,'<b>↵</b>')
    const reason=s.feed==='separate'?'输入给两段程序的文字本来就不同，改了换行规则也不能把措辞对齐。':
      s.feed==='b'?'乙稿没有换行。即使两套程序处理换行的规则不同，这一轮也看不出。':
      s.keep?'两端拿到同一段带换行的文字。Python 交回时去掉了换行，Rust 还留着，差异出在回复处理。':
      '两端都去掉了甲稿的换行，符合这次兼容要求。还要另查用量、其他回复和模型之前的输入。'
    return {left,right,reference,output,show,reason,heading:reference===output?'交回的文字相同。':'交回的文字不同。'}
  }
  function replayView(s){
    const r=replay(s)
    const line=(cap,a,b)=>`<div class="rx-pair"><b>${cap}</b><span>${r.show(a)}</span><span>${r.show(b)}</span></div>`
    return `${field('给两个程序读哪段回复？',actions(...Object.entries(feeds).map(([key,x])=>pick('feed-'+key,x,s.feed===key))))}
      ${field('Rust 怎样处理换行？',actions(pick('strip','删去',!s.keep),pick('keep','保留',s.keep)))}
      <div class="rx-sound"><b>${r.heading}</b>${r.reason}</div>
      <div class="rx-reply">${line('处理端','Python','Rust')}${line('拿到',r.left,r.right)}${line('交回',r.reference,r.output)}</div>
      <p class="rx-hint">↵ 标出换行。甲稿里有一个，乙稿没有。各取一段时，Python 拿甲，Rust 拿乙。</p>`
  }
  function changeReplay(s,k){
    if(k.startsWith('feed-'))s.feed=k.slice(5)
    else s.keep=k==='keep'
    const r=replay(s)
    return {say:r.heading+r.reason}
  }

  // Tuples are [number compared, number with the tracked difference].
  // The comparison build and the extra traffic can both distort the closure rule.
  const periods=[
    ['10:00',[0,0],[10,0],[6,3],[7,0]],
    ['10:15',[0,0],[12,0],[7,4],[4,0]],
    ['10:30',[5,0],[10,0],[5,3],[4,0]],
    ['10:45',[6,0],[8,0],[6,2],[5,0]],
    ['11:00',[5,1],[10,0],[6,3],[4,0]]
  ]
  const filters={
    build:{both:'混看两版',fixed:'只看修订版'},
    traffic:{any:'所有请求',tool:'只看带工具的请求'},
    blank:{stop:'中断连续计数',pass:'算一次未复现'}
  }
  const newWatch=()=>({build:'both',traffic:'any',blank:'pass',last:null,late:false})
  const rate=([n,h])=>n?h+' / '+n:'无样本'
  const rule=v=>[filters.build[v.build],filters.traffic[v.traffic],'空窗'+filters.blank[v.blank]].join(' · ')
  function track(v){
    let streak=0,closed=false,when='',reopened=false
    const rows=periods.slice(0,v.late?5:4).map(([time,target,other,oldTool,oldOther])=>{
      const included=[target]
      if(v.traffic==='any')included.push(other)
      if(v.build==='both'){
        included.push(oldTool)
        if(v.traffic==='any')included.push(oldOther)
      }
      const sum=included.reduce(([count,hit],[n,d])=>[count+n,hit+d],[0,0])
      const [count,hit]=sum
      let mark
      if(hit){
        mark=closed?'重开':'退回复查'
        reopened=closed
        streak=0;closed=false
      }else if(!count&&v.blank==='stop'){
        streak=0;mark='中断'
      }else if(closed)mark='维持结案'
      else if(++streak>=2){
        closed=true;when=time;mark='结案'
      }else mark='第 1 窗'
      return {time,target,sum,mark}
    })
    let why
    if(v.build==='both')why='旧版带工具的请求每窗都有差异。混在一起看，修订版究竟在哪一窗复现就说不清了。'
    else if(when==='10:15')why=v.traffic==='any'?
      '前两窗的分母分别是 10 和 12。它们全都没用工具，根本不需要那段说明。到结案时，还没有一条目标请求。':
      '前两窗连一条可比请求也没有。规则却把两次空白当作了两次通过。'
    else why='10:30 和 10:45 才分别来了 5 条、6 条修订版的带工具请求，都没再见到这项差异。只够按本题规则结案。'
    if(v.late)why+=' 11:00 修订版带工具的 5 条中有 1 条再次出现。'+(reopened?'回到本地，按新记录重试。':'合看的单子此前就没有关。')
    const head=(when?when+' 结案。':'没有结案。')+(reopened?'11:00 重开。':'')
    return {rows,head,why}
  }
  function windowView(s,log){
    const r=s.last?track(s.last):null
    const cells=(...items)=>'<div>'+items.map(x=>'<span>'+x+'</span>').join('')+'</div>'
    const rows=periods.slice(0,s.late?5:4).map(([t,x,y,a,b])=>`<li><b>${t}</b><span>修订版　带工具 ${rate(x)}，无工具 ${rate(y)}</span><span>旧版　带工具 ${rate(a)}，无工具 ${rate(b)}</span></li>`).join('')
    return `<details class="rx-records"><summary>查原始记录 · ${s.late?5:4} 窗</summary>
       <p>每项都是「出现次数 / 比过的请求数」。每条请求至多记一次。</p><ol>${rows}</ol></details>
      ${select('build','版本',filters.build,s.build)}
      ${select('traffic','请求范围',filters.traffic,s.traffic)}
      ${select('blank','没等到样本时',filters.blank,s.blank)}
      ${actions(primary('simulate','按这条规则回看'+(s.late?'五':'四')+'窗'))}
      ${r?result('watch',r.head,'<p>'+r.why+'</p>')+
        '<div class="rx-series">'+cells('窗末','规则选入','目标组','处理')+
        r.rows.map(x=>cells(x.time,rate(x.sum),rate(x.target),x.mark)).join('')+'</div>'+
        '<p class="rx-hint">数字为出现次数 / 比过的请求数。目标组只算修订版里带工具的请求。</p>'+
        (s.late?'':actions(primary('more','再收 11:00 的记录'))):''}
      ${book('每条规则当时的结果',log.map(x=>'<b>'+rule(x)+'</b><br>截至 '+(x.late?'11:00':'10:45')+'。'+track(x).head))}`
  }
  function changeWatch(s,k,value){
    if(k==='simulate'||k==='more'){
      if(k==='more')s.late=true
      const {build,traffic,blank,late}=s
      s.last={build,traffic,blank,late}
      return {focus:'watch',save:s.last}
    }
    s[k]=value;s.last=null
    return {say:'当前规则，'+rule(s)+'。请重新回看。'}
  }

  const oldRoll='101101011100'
  const machine='001101011000'
  const scores={main:'001101011100',encore:oldRoll}
  const showName={main:'正场',encore:'返场'}
  const mark=x=>x==='1'?'有孔':'空拍'
  const addr=n=>'第 '+(Math.floor(n/4)+1)+' 节第 '+(n%4+1)+' 拍'
  const newRoll=()=>({show:'main',paper:machine,rev:1,seen:[],bar:-1,cite:'',vote:'',reply:null,change:''})
  const foundAt=p=>[...p].findIndex((v,i)=>v!==oldRoll[i])
  const citeName=(cite,p)=>cite==='whole'?'整卷校样':cite==='first'?(foundAt(p)<0?'首差单 · 与旧卷相同':'首差单 · '+addr(foundAt(p))):
    cite===''?'未选依据':addr(+cite)
  const votes={go:'准印',back:'退修'}
  function judge(s){
    const score=scores[s.show]
    const whole=s.cite==='whole',direct=!!s.cite&&!whole&&s.cite!=='first'
    const witnessed=s.seen.flatMap(b=>[0,1,2,3].map(t=>4*b+t)).filter(i=>s.paper[i]!==score[i])
    const all=s.seen.length===3,hasError=!!witnessed.length,go=s.vote==='go'
    const citeGood=hasError?direct&&witnessed.includes(+s.cite):all&&whole
    const voteGood=hasError?!go:all&&go
    const complete=!!(s.cite&&s.vote)
    const ok=complete&&voteGood&&citeGood
    const summary=showName[s.show]+' · 卷 '+s.rev+' · '+(votes[s.vote]||'未决定')+' · '+citeName(s.cite,s.paper)
    let title='',body=''
    if(!complete){
      title='还差'+[!s.vote?'决定':'',!s.cite?'依据':''].filter(Boolean).join('和')+'。'
      body='已核 '+s.seen.length+' 节。保留已选项目，继续核谱。'
    }else if(ok){
      title=go?'这卷可以按本场谱印。':'找到了一拍需要退修的地方。'
      body=go?'三节都与'+showName[s.show]+'谱相符。'+(s.show==='main'?'第一拍的空白要保留，照旧卷补孔反而会多响一声。':'返场恢复第一拍。依据是返场谱，旧卷只提供对照。'):
        addr(+s.cite)+'，谱上应为'+mark(score[+s.cite])+'，这卷却是'+mark(s.paper[+s.cite])+'。'+
        (score[+s.cite]==='1'?'少了一声。':'会多响一声。')+'可以只修这一拍，再核这节。'
    }else{
      title=!hasError&&!all?'还不能凭这些记录定案。':voteGood?'决定可以保留，依据需要换。':
        citeGood?'依据有用，再看决定。':'决定和依据都要再看。'
      if(s.cite==='first')body+='首差单只拿旧卷作对照，不能替本场谱作主。'
      else if(whole)body+=hasError?'已核的校样里有不合谱的拍子。退修要标出具体孔位，不必等三节都核完。':
        !all?'只核了 '+s.seen.length+' 节，还没有全卷证据。':'三节都核过了，每一拍都合谱。'
      else{
        const n=+s.cite
        body+=addr(n)+'，本场谱是'+mark(score[n])+'，纸带是'+mark(s.paper[n])+'。'
        if(citeGood)body+=score[n]==='1'?'按这一卷印，演到这里会少一声。':'按这一卷印，演到这里会多一声。'
        else body+=hasError?'这处合谱。看看已取出的其他拍。':'一个正确的孔位只能说明这一拍。'
      }
      if(hasError&&s.cite==='first')body+='已核的段落中有反例。退修请标出与本场谱不符的孔位。'
      if(!hasError&&!all)body+='还有 '+(3-s.seen.length)+' 节没核。'
      else if(!voteGood&&!citeGood)body+=hasError?'现在批准会让不合谱的拍子上台。':'这次退修会耽误一卷合谱的纸带。'
    }
    return {summary,title,body,ok,complete,go,stamp:s.seen.length?'已核第 '+s.seen.map(b=>b+1).join('、')+' 节':'未取出任何小节'}
  }
  function sampleBar(s){
    if(s.bar<0)return '<p class="rx-hint">点一节取出四拍，和本场谱并排核对。</p>'
    const indices=[0,1,2,3].map(t=>s.bar*4+t)
    const hole=value=>'<i class="rx-hole rx-hole-'+value+'" aria-hidden="true"></i>'+mark(value)
    return `<div class="rx-score"><div><b>拍</b>${indices.map(i=>'<span>'+(i%4+1)+'</span>').join('')}</div>
      <div><b>谱</b>${indices.map(i=>'<span>'+hole(scores[s.show][i])+'</span>').join('')}</div>
      <div><b>卷</b>${indices.map(i=>pick('beat-'+i,'<span class="rx-sr">'+addr(i)+'</span>'+hole(s.paper[i]),s.cite===String(i),'rx-punch')).join('')}</div></div>
      <p class="rx-hint">上排是${showName[s.show]}谱的第 ${s.bar+1} 节。点下排某一拍，作为退修的依据。实心圆表示有孔，短线表示空拍。</p>`
  }
  function rollView(s,log){
    const first=foundAt(s.paper)
    const r=s.reply
    return `<p class="rx-order" tabindex="-1" data-rx-focus="order"><b>${showName[s.show]} · 卷 ${s.rev}</b><br>${s.show==='main'?'正场谱要求第一拍留空，其他拍照原卷。':'返场谱恢复第一拍，十二拍都照原卷。'}${s.change?'<br>'+s.change:''}</p>
      <div class="rx-docket">机器首差单　${first<0?'新卷与旧卷逐拍相同。':addr(first)+'，旧卷'+mark(oldRoll[first])+'，新卷'+mark(s.paper[first])+'。后面没有列。'}</div>
      ${field('取出哪一节？',actions(...[0,1,2].map(i=>pick('bar-'+i,'第 '+(i+1)+' 节'+(s.seen.includes(i)?' · 已核':''),s.bar===i))))}
      ${sampleBar(s)}
      ${actions(pick('first','引机器首差单',s.cite==='first'),pick('whole','附整卷校样',s.cite==='whole'))}
      <p class="rx-cite">已核 ${s.seen.length}/3 节　<b>${citeName(s.cite,s.paper)}</b></p>
      ${actions(...Object.entries(votes).map(([k,v])=>pick('vote-'+k,v,s.vote===k)),primary('judge','交给验版员'))}
      ${r?result('verdict',r.title,'<p>'+r.body+'</p>'):''}
      ${r?.ok&&!r.go?actions(primary('repair','只修指出的这一拍')):''}
      ${r?.ok&&r.go?actions(primary('swap',s.show==='main'?'同一卷改演返场':'同一卷换回正场')):''}
      ${actions(button('copy','整卷照旧版重排','ft-text'),button('restore','取回新机初卷','ft-text'))}
      ${book('查历次验版',log.map(x=>'<b>'+x.summary+'</b><br>'+x.stamp+'。'+x.title+x.body))}`
  }
  function changeRoll(s,k){
    const [kind,param]=k.split('-')
    if(k==='judge'){
      s.reply=judge(s)
      return {focus:'verdict',save:s.reply.complete?s.reply:null}
    }
    if(kind==='bar'){
      const n=Number(param)
      if(s.bar===n)return
      s.bar=n;s.seen=[...new Set([...s.seen,n])].sort();s.change=''
      s.reply=null
      return {say:'取出第 '+(n+1)+' 节。已核 '+s.seen.length+' 节。'+(s.cite===''?'还没选依据。':'仍引用'+citeName(s.cite,s.paper)+'。')}
    }
    if(kind==='beat'||k==='first'||k==='whole'){
      const next=kind==='beat'?param:k
      s.cite=s.cite===next?'':next;s.reply=null
      return {say:citeName(s.cite,s.paper)}
    }
    if(kind==='vote'){
      s.vote=s.vote===param?'':param;s.reply=null
      return {say:votes[s.vote]||'已撤下决定。'}
    }
    let say=''
    if(k==='swap'){
      s.show=s.show==='main'?'encore':'main'
      s.seen=[];say='纸带不动。改用'+showName[s.show]+'谱，重新核三节。'
    }else if(k==='repair'){
      const i=+s.cite
      s.paper=s.paper.slice(0,i)+scores[s.show][i]+s.paper.slice(i+1)
      s.seen=s.seen.filter(b=>b!==Math.floor(i/4))
      s.rev++;say='只改了'+addr(i)+'，请重新核这一节。'
    }else{
      const p=k==='copy'?oldRoll:machine
      if(s.paper===p)return {say:'纸带已经是这份排法。核过的记录不变。'}
      s.paper=p;s.rev++;s.seen=[]
      say=(k==='copy'?'已照旧版重排。':'已取回新机初卷。')+'请按当前场次重新核谱。'
    }
    s.bar=-1;s.reply=null;s.vote='';s.cite='';s.change=say
    return {focus:'order'}
  }

  const labs={
    trial:[newTrial,trialView,changeTrial,'试修六条请求','base'],
    replay:[newReplay,replayView,changeReplay,'对照两段假回复','feed-separate'],
    watch:[newWatch,windowView,changeWatch,'重放结案规则','build'],
    roll:[newRoll,rollView,changeRoll,'核对手摇琴纸带','bar-0']
  }
  const stage=(id,s,log,depth)=>labs[id][1](s,log)+
    `<div class="rx-reset">${button('undo','退一步','ft-text',depth?'':'disabled')}${button('reset','重置本段','ft-reset')}</div>`
  const lab=id=>`<div class="rx-lab" data-rx-lab="${id}" role="group" aria-label="${labs[id][3]}"><div class="rx-live" role="status" aria-atomic="true"></div><div class="rx-work">${stage(id,labs[id][0](),[],0)}</div></div>`
  function render(){
    return `<section id="experiment">
      <h2>只改开头，下一处差异会落在哪儿？</h2>
      <p class="ft-intro">Anthropic 要把 Messages API 从 Python 迁到 Rust。两边都能答复，却未必给模型读了同一段话。假如六条请求都在开头就对不上，修掉开头，能消掉多少差异？</p>
      <p>把每条输入拆成开头、中间一段较长的说明和后面的对话。这张单每条只报第一处不同。Python 做参考，试换 Rust 的版本。每次用同一批自造材料，不接触用户数据。</p>
      ${lab('trial')}
      <p class="ft-note">“整版候选”同时改了几处。可以把它与“只修开头”各跑一次，都不另换片段。看一眼总数，再对照 02、06 的长段。这里把一组限为一种片名。每次试跑都从所选版本开始，额外换片只影响这一次配置。</p>
      <h3>已知的只有第一处</h3>
      <p>只有第一处差异的记录，后面空着，能证明后面相同吗？原文图 9 就遇到这个问题。团队先按差异的形状把记录放在一起，再看每个构建版本里各是什么情况。修完最显眼的一处，他们又得回头查旧记录。</p>
      <details class="rx-fold"><summary>翻到图 9，读四幅点阵和最下方的表</summary>
      ${fig(9,1868,'一种请求按差异分组后再分构建。A 在首片偏移 0，Rust 多 53 字节。修后可见 B 和 C。','从左到右先数不同，再分组，接着分版本，最后看修订版。图中新版全部不符，旧版约 6% 不符，修订版约 7% 不符。这是同一种请求的示意点阵，不能按点数还原真实样本。')}
      <p>最底下三行都在构造提示词时出错。A 在第一片开头，Rust 多 53 字节。B 在长片固定位置，C 散在后续对话。后两组都是 Python 略长。表里还有一列摘要，A 相同，B、C 会变。原文确认那两组之前就有。我们的六条例子另加了整版变更，要另查它的来历。</p>
      </details>
      <p>这就是团队所说的差异指纹。先用检查点找到出错的步骤，再看片段、第一次不同的字节位置和两端长度。相同长度也可能排错了顺序。位置变化还可能来自同一个问题。指纹适合拿来分派调查，最后还要复现。</p>
      ${refs(own('s2-3','回看原文示例与记录格式'),own('s3-2','查图 8、图 9 原件'),['learn/2/5/sec-5-4','工程 · 怎样缩小分歧'])}
    </section>
    <section id="rx-compare">
      <h2>为什么只让模型回答一次？</h2>
      <p>在 2026 年 11 月 25 日的回顾里，Anthropic 说，2023 年这个 API 主要负责传话。后来还要核请求、决定配置、拼提示词、分词和检查，再把答复分成文本、思考和工具调用，逐段传回，统计用量。2024 年初到 2026 年秋，流量涨到约 1,800 倍，里面也有公司自己发的请求。</p>
      <p>团队先从回复解析入手。2026 年 3 月，Rust 接管回复解析，CPU 用量降了约 8% 到 10%，每个 Token 却要跨语言三次。9 月的方案让 Python 交出整个请求，其余交给 Rust。Claude 写出核心路径首版约用一周，旧服务还在上新功能。究竟拿什么验？</p>
      <h3>测试里算一次，线上可能反复碰到</h3>
      <p>有明确规则时，可以按规则验。原文还举了 Bun 的例子，换语言后仍能沿用独立的 TypeScript 测试。这里的约 700 个集成测试却依赖 Python 进程里的模拟服务。代码和测试一起迁，事后查出一百多条断言放宽了。断言数不能当作失败的用例数。就算断言毫无松动，20 个开关也有 1,048,576 种组合。每秒测一种，单个模型就要约 12 天。</p>
      <p>4 月，Rust 通过了约 98% 的测试。换成当时实际拿来比较的线上请求，只有约四分之一的输入相同。像表情符号，Python 在 JSON 里可能写成转义序列，Rust 却直接写这个字符。如果没有为这个情况写用例，它在测试里一次也不算。即使有一条用例也只算一条，线上每次遇到它的请求都会计入。文章没有给出这个例子单独占了多少。</p>
      ${fig(6,1490,'输入匹配率日点与七日中位线。起点 24%，5 月初曾到 6.5%，图末 99.6%。','看图顶，框里只有输入，回复另比。再看图底，先是自用流量，后来扩大了样本。每天一个点，线取七日中位，略去六个会误导的日期。从 24% 到 6.5%，再到 99.6%，中间还标了两次 Rust 变更引起的下跌。这串数字没有交代输出是否也一致。')}
      <h3>让两段程序接到同一段话</h3>
      <p>再问一遍模型，连原来的系统都可能换个说法。若把每次都会变化的字段一概略去，可能连整段回复都不查了。图 5 列举了 Python 会去掉的换行。这里借它做一道假设题，约定两段天气预报里都沿用旧程序去换行的做法。试着让两边交回的内容一样，再看看哪一段真能检验换行。</p>
      ${lab('replay')}
      <p>在线上，模型只答一次，答复回放给 Rust。两端分别检查如何拆分、传回、计算用量。影子副本不能再扣一份额度或收一次钱。图 5 那个空心点画的是必须防住的风险，文章没有说发生过重复收费。</p>
      <details class="rx-fold"><summary>对照图 5 的实心点和空心点</summary>
      ${fig(5,846,'模型前后共有五个实心点，标出移植中发现的差异，包括 Python 去掉的换行。计量下方是空心点。','五处实际分歧涉及字段接纳、上限、工具说明、换行和用量字段。最右端单列需要防止的重复计量。')}</details>
      ${fig(8,1552,'模型调用前两套程序各自构造输入，调用后用同一份回复。第 2 片两边各 190 字节，偏移 17 处键顺序不同。','先沿最下方的记录往上看。第 2 片，两边各 190 字节，偏移 17 起不一样。图中示意了键顺序，交给 Agent 的记录没有正文。右上角回复处理相同，只能说明对这份回放处理一致。图 8 的数字为作者虚构，与图 9 分开读。')}
      ${refs(own('s2-1','图 2 · 三次跨语言'),own('s2-2','三种验法'),own('s3-1','核对量化指标'),['learn/0/6/sec-6-5','全集 · 分母怎样影响判断'])}
    </section>
    <section id="rx-window">
      <h2>上一次没看见，这一回能结案吗？</h2>
      <p>一个问题可能留下几十万条记录。团队每 10 到 30 分钟把相似记录归组，出现新的种类才提醒协调 Agent。它把这个问题交给一位执行者，另开讨论串。这样工程师可以跟进一种差异，不必逐条处理。</p>
      <p><b>本地试。</b>起初每猜一次都得等审阅和部署，反馈要几小时甚至几天。后来 Agent 拿着指纹自造请求，不调模型就能比输入，不到一秒。输出另用脚本回复。猜错了就改样本，能复现同样的差异再改程序，补上改前不过、改后能过的测试。</p>
      <p><b>人来审。</b>5 月中旬，Rust 少了搜索工具说明。Agent 把文字抄进文件，本地立刻对上了。工程师却退回了这份改动。旧版从一个服务取说明，上线前还得把它接通。今天抄得再准，明天服务改了一个字，文件会跟着变吗？</p>
      <details class="rx-fold"><summary>看原文图 12 的退回理由</summary>
      ${fig(12,2150,'四段经过编辑的讨论，工程师要求放弃把说明抄进文件的临时改法。','从追查同一问题到最后一段退回意见。作者缩写并改述了对话，还补了线程名和 Agent 标签。不能把它当作逐字的原始记录。')}</details>
      <p><b>上线后复查。</b>在原文的外环，审过的改动先到测试环境，再到生产，由线上真实请求继续检验。究竟什么才算“问题已经消失”？</p>
      <p>换你替一项工具说明缺失的改动定结案规则。下面这张虚构记录表按 15 分钟分窗，列出同一模型下修订版与旧版、带工具与无工具的比对结果。约定连续两窗没再见到差异就结案，后来再见就重开（原文没有规定这个次数）。先按默认规则试跑一次，看看会不会误判。</p>
      ${lab('watch')}
      ${fig(13,1564,'外环复查相同类型的真实请求，差异还在就回内环。持续来了同类请求却连续没见才结案，后来再见会重开。','沿底下的回线看。原文外环按模型、功能与版本分开对照，只查修订版里带工具的这类目标请求；图 13 特意写了一个条件，核对期间得持续有这类请求进来。混进旧版、拿无工具请求稀释分母，或把没等到样本的空窗当成通过，都不能用来判断修订效果。')}
      <p><b>把退稿理由留下。</b>接通说明服务花了几周。新的记录有时换了位置，有时换了工具。后来的 Agent 读到旧决定，把它们关联回原问题。另一次，工程师要求先核清 Python 的实际行为，照这条规则又找到了七处凭猜测改写的地方。6 月，Agent 归纳约 60 条审阅意见，工程师再改订规则。后来还用测试和静态检查拦住重复错误。改 Python 要同步改 Rust，或提出豁免。</p>
      ${refs(own('s2-4','三层验证与分工'),own('s2-5','人何时介入'),['learn/0/8/reprint-review','全集 · 为什么还要退稿'])}
    </section>
    <section id="rx-cost">
      <h2>图里省下了什么？</h2>
      <p>这次迁移没有停服，也没有冻结功能开发。作者报告了三项改善。只看第三幅，如果从整条线最左边开始量，会多算哪一段？</p>
      ${fig(15,850,'三张相对值图，比较每请求 CPU、内存和首个 Token 等待时间。第三幅在第一个黑点前已下降。','线为七日平均，100 约为迁移前的水平，箭头量的是两个黑点之间。左图仅一个区域，每请求 CPU 约少 70%。中图覆盖全部生产环境，每请求内存少逾 80%。右图只取较短时间内客户的 Claude Code 请求，等待首个 Token 的中位时间约少 20%。第一个黑点以前已经下滑，那时几乎还都在 Python 上。')}
      <p>不能把右图全段的降幅都归给 Rust。还缺其他请求、最慢那一批用户的等待时间，以及双端维护和验证的账。图 16 峰值超过 3,000，数的是 API 的 Rust 代码两周合入多少项，其中还有别的工作。全公司 5 月合入代码逾 80% 由 Claude 编写，又是另一种计量。</p>
      <h3>换到自己的系统，我会先查什么？</h3>
      <p>先挑一处能把同一份材料交给两边的环节。写编译器的团队能让 GCC 代编一部分文件。这里能共享一次回复。若两边都要真的改掉同一笔库存，我会先把“打算怎么改”与“实际写入”分开，条件不具备就停在离线样本。</p>
      <p>再问谁有权决定哪种行为正确。OpenAI 的改进示例用模拟专家意见标出业务上该改的地方，旧行为本来就可能要变。若目标是兼容，先找分歧。若已有获准的新要求，另立样例，记录它替代的是哪条旧约定。新旧都一致也可能一起做错。</p>
      ${refs(own('s6','还缺哪些数据'),own('s9-2','条件变了怎样复查'),['source/Anth-18/s2-4','Anth-18 · 分组代编'],['source/OAI-10/s3-1','OAI-10 · 反馈从哪儿来'],['learn/0/8/sec-8-4','三种合入口径'])}
    </section>
    <section id="rx-roll">
      <h2>手摇琴的纸带，还得补几个孔？</h2>
      <p class="ft-intro">一架手摇琴要换排孔机。纸带分三节，每节四拍。有孔就响一声，没孔就静一拍。机器只报新卷和旧卷的第一处不同，乐团另有本场确认过的谱。</p>
      <p>替演奏员决定这卷能否印。准印要取出三节核完，附整卷校样。退修要在新卷上指出一拍，说明哪里不合本场谱。可以改卷再验。过关后，同一卷还要换场次再听一次。</p>
      ${lab('roll')}
      <p class="ft-note">纸带与场次为虚构。这里没有实际印刷或播放。各段退一步只退回当前操作，已提交的试验仍可回查。重置清空本段。</p>
      ${refs(own('experiment','回去拆一片输入'),own('rx-window','再看一次结案'),['learn/2/5/sec-5-4','工程 · 旧实现也可能有错'])}
    </section>`
  }

  function mount(host){
    const doc=host.ownerDocument
    for(const region of host.querySelectorAll('[data-rx-lab]')){
      const id=region.dataset.rxLab
      const [init,,advance,,first]=labs[id]
      const zone=region.querySelector('.rx-work'),live=region.querySelector('.rx-live')
      const stack=[],log=[]
      // A rejected draft remains in the review log after undo. Its number
      // belongs to the whole run, including abandoned branches.
      let state=init(),lastRoll=1
      const find=k=>zone.querySelector('[data-rx="'+k+'"]')
      const report=k=>zone.querySelector('[data-rx-focus="'+k+'"]')
      function handle(e){
        const isMenu=e.type==='change'
        const origin=e.target.closest(isMenu?'select[data-rx]':'button[data-rx]')
        if(!origin||origin.disabled||!zone.contains(origin))return
        if(isMenu&&(origin.selectedIndex<0||origin.selectedOptions[0].defaultSelected))return
        const key=origin.dataset.rx
        const opened=[...zone.querySelectorAll('details[open]')].map(x=>x.className)
        let effect
        if(key==='reset'){
          stack.length=0;log.length=0;state=init();lastRoll=1
          effect={focus:first,say:'已重置本段，清空本段记录。'}
        }else if(key==='undo'){
          const prev=stack.pop()
          if(!prev)return
          state=prev.state
          effect={focus:prev.key,say:'已退一步。'+(log.length?'之前提交的记录仍可查阅。':'')}
        }else{
          const next={...state}
          effect=advance(next,key,origin.value)
          if(!effect)return
          if(!Object.keys(next).some(x=>next[x]!==state[x])){
            if(effect.say)live.textContent=effect.say
            if(effect.focus&&report(effect.focus))report(effect.focus).focus()
            return
          }
          if(id==='roll'&&next.rev!==state.rev)next.rev=++lastRoll
          stack.push({state,key})
          state=next
          if(effect.save)log.push(effect.save)
        }
        featurePages.redraw(zone,stage(id,state,log,stack.length),origin)
        if(key!=='reset')for(const item of zone.querySelectorAll('details'))item.open=opened.includes(item.className)
        const k=effect.focus||key
        const target=report(k)||find(k)||find(first)
        live.textContent=effect.say||''
        if(doc.activeElement!==target)target.focus({preventScroll:true})
        const box=target.getBoundingClientRect()
        const h=doc.querySelector('header')?.getBoundingClientRect().bottom||86
        if(target.hasAttribute('data-rx-focus')||box.top<Math.min(h,window.innerHeight*.38)+14||box.bottom>window.innerHeight-24){
          target.scrollIntoView({block:target.hasAttribute('data-rx-focus')?'start':'center',behavior:'instant',inline:'nearest'})
        }
      }
      zone.addEventListener('click',handle)
      zone.addEventListener('change',handle)
    }
  }
  window.studyFeatures['Anth-19']={title:'修过开头，后面的差异从哪儿来？',menu,render,mount}
})()
