;(()=>{
  'use strict'
  const menu=[['experiment','试一枚旧书签'],['bk-stop','会话能停了吗'],['bk-merge','复查合并请求'],['bk-handover','谁接了人的工作'],['bk-cue','剧场的八拍']]
  const link=(href,txt)=>`<a href="#${href}">${txt}</a>`
  const here=(id,txt)=>link('source/Anth-23/'+id,txt)
  const refs=(...x)=>`<p class="ft-source">${x.join('　')}</p>`
  const btn=(key,txt,cls='',attrs='')=>`<button type="button" data-bk="${key}" class="${cls}" ${attrs}>${txt}</button>`
  const primary=(k,t)=>btn(k,t,'ft-primary')
  const pick=(k,t,on,cls='')=>btn(k,t,cls,`aria-pressed="${on}"`)
  const row=(...x)=>`<div class="bk-actions">${x.join('')}</div>`
  const field=(id,label,choices,value)=>`<label class="bk-field"><span>${label}</span>
    <select name="bk-${id}" data-bk="${id}">${Object.entries(choices).map(([k,v])=>`<option value="${k}"${k===String(value)?' selected':''}>${v}</option>`).join('')}</select></label>`
  const fold=(key,name,body)=>`<details data-bk-fold="${key}"><summary>${name}</summary>${body}</details>`
  const history=(key,name,items)=>items.length?fold(key,name+' · '+items.length+' 次',
    '<ol class="bk-log" reversed>'+items.slice().reverse().map(x=>'<li>'+x+'</li>').join('')+'</ol>'):''
  const footer=(name,can,reset)=>`<div class="bk-footer">${btn(name+'-undo','退回一步','ft-text',can?'':'disabled')}${btn(name+'-reset',reset,'ft-reset')}</div>`
  const note=(name,title,info,more='')=>`<div class="bk-note"><strong tabindex="-1" data-bk-result aria-describedby="bk-desc-${name}">${title}</strong>
    <div id="bk-desc-${name}">${info}</div>${more}</div>`
  const facts=items=>'<dl class="bk-facts">'+items.map(([key,txt])=>`<dt>${key}</dt><dd>${txt}</dd>`).join('')+'</dl>'
  const apply=(s,focus,say='')=>({s,focus,say})

  // Every view uses the same 84 pages. A fresh bookmark stores an offset.
  const versions={a:'A · 迁移初稿',b:'B · 单页修订',c:'C · 整批修订'}
  const pages={1:'第 1 页',2:'第 2 页',17:'第 17 页',41:'第 41 页',42:'第 42 页',43:'第 43 页',83:'第 83 页',84:'第 84 页'}
  const revision=(unit,v)=>field(unit+'-ver','网页试稿',versions,v)
  const sheet=Array.from({length:84},(_,i)=>i+1)
  function turn(ver,n,old){
    const raw=old?n:n-1
    const convert=old&&(ver==='c'||(ver==='b'&&n===42))
    const index=raw-Number(convert),slot=Math.min(83,index)
    return {n,raw,convert,index,slot,at:slot+1,ok:n===slot+1,old,ver}
  }
  function compare(ver,old=true){
    const rows=sheet.map(n=>turn(ver,n,old)),miss=rows.filter(x=>!x.ok)
    const good=rows.length-miss.length
    return {rows,miss,good,passed:!miss.length,score:good+'/84',first:miss[0]}
  }
  function shortfall(r){
    return r.first?`第一处是第 ${r.first.n} 页，重开却在第 ${r.first.at} 页。`:'每枚都回到原页。'
  }
  function viewBook(at,tag){
    const left=at%2?at:at-1
    const leaf=(side,n)=>`<g transform="translate(${side==='l'?0:336} 0) scale(${side==='l'?1:-1} 1)">
      <path class="bk-cover" d="M168 30Q109 7 10 25L9 169Q88 151 168 174Z"/>
      <path class="bk-paper" d="M168 25Q124 4 16 19L16 163Q106 145 168 169Z"/>
      <path class="bk-paper" d="M168 25Q105 0 21 14L21 156Q106 140 168 166Z"/>
      <path class="bk-edge" d="M168 165Q109 143 22 159M16 166Q108 149 168 171M161 23V161"/>
      <g class="bk-type"><path d="M43 50H103M43 56H80"/>
        <path d="M43 72H142M43 81H143M43 90H122M43 107H142M43 116H134"/>
        <path d="M43 125H142M43 134H95"/></g>
      ${n===at?'<path class="bk-ribbon" d="M114 11L131 14V72L122 61L114 69Z"/><path class="bk-stitch" d="M117 14V61M128 17V61"/>':''}
      </g>`
    return `<figure class="bk-volume">
      <div class="bk-paperwrap"><svg viewBox="0 0 336 182" role="img" aria-label="${tag}。摊开第 ${left} 和 ${left+1} 页，书签夹在第 ${at} 页。">
        ${leaf('l',left)}${leaf('r',left+1)}
        <path class="bk-seam" d="M168 25V166"/>
        <text x="54" y="40">潮 汐 记</text><text x="280" y="40">岸 上</text>
        <text class="bk-num" x="42" y="149">${left}</text><text class="bk-num" x="294" y="149">${left+1}</text>
      </svg></div>
      <figcaption><span>${tag}</span><strong>第 ${at} 页</strong>《潮汐记》共 84 页</figcaption>
    </figure>`
  }
  function pageGrid(r){
    return `<figure class="bk-trays">
      <svg role="img" viewBox="0 0 300 141" aria-label="第 1 至 84 页的旧书签，有 ${r.good} 枚回到原页。${shortfall(r)}">
      ${r.rows.map((p,i)=>`<g transform="translate(${68+20*(i%12)} ${11+20*Math.floor(i/12)})">
        ${i%12?'':`<text x="-17" y="4" text-anchor="end">${i+1}–${i+12}</text>`}
        ${p.ok?'<circle r="6"/>':'<path d="M-4 -4L4 4M-4 4L4 -4"/>'}
      </g>`).join('')}</svg>
      <figcaption>从左到右，每行 12 页。○ 回到原页，× 翻错页。</figcaption>
    </figure>`
  }
  const bookStart=()=>({ver:'a',page:42,leaf:null,all:false,log:[]})
  function readOne(p){
    const how=p.old?`旧签记的是页码 ${p.raw}。这稿${p.convert?'先减 1，送入':'把它直接当作'}位置 ${p.index}。`:
      `新夹的书签已存成位置 ${p.raw}，照这个位置读。`
    const clipped=p.index>83?'全书最后一个位置是 83，超出时阅读器退到 83。':''
    const edge=p.old&&p.index>83?'这次碰巧落在末页。换个页码再试。':''
    return `${how}${clipped}阅读器从位置 0 开始数，位置 ${p.slot} 对应第 ${p.at} 页。${edge}`
  }
  function bookPlay(s,key,val){
    if(key==='book-ver'||key==='page'){
      const next={...s,leaf:null,all:false}
      if(key==='page')next.page=Number(val)
      else next.ver=val
      return apply(next,key,`${versions[next.ver]}，第 ${next.page} 页。请重新翻书。`)
    }
    if(key==='sweep'){
      const r=compare(s.ver)
      const line=`${versions[s.ver]} · 全部旧签，${r.score} 回到原页。${shortfall(r)}`
      return apply({...s,all:true,log:[...s.log,line]},'result')
    }
    const leaf=turn(s.ver,s.page,key==='old')
    const line=`${versions[s.ver]} · ${leaf.old?'旧签':'新签'}，第 ${s.page} 页 → 第 ${leaf.at} 页。${readOne(leaf)}`
    return apply({...s,leaf,all:false,log:[...s.log,line]},'result')
  }
  function book(s,can){
    const p=s.leaf,r=s.all?compare(s.ver):null
    const result=r?note('book',`${versions[s.ver]} · 旧签 ${r.score} 回到原页。`,
      shortfall(r)+(r.passed?'这里仅比较原书的 84 个页码。':
        s.ver==='b'?'第 42 页单独修过，末页还有页边限制。两枚都对，其他页仍会错。':'末页被页边限制留在原位。其余 83 枚都多翻了一页。'),pageGrid(r)):
      p?note('book',`${p.old?'旧签':'新签'} · ${p.ok?'回到原页':'多翻了一页'}。`,readOne(p)):''
    return `${viewBook(p?p.at:s.page,p?((r?'上次单读 · ':'')+(p.old?'按旧签重新打开':'按新签重新打开')):'合书前的页码')}
      <p class="bk-prompt">把书合上，用哪枚书签重开？</p>
      ${row(pick('old','昨天留下的',p?.old===true),pick('new','在这里新夹的',p?.old===false))}
      ${result}
      <div class="bk-fields">${field('page','合书前读到',pages,s.page)}${revision('book',s.ver)}</div>
      ${row(primary('sweep','把 84 枚旧签逐一翻开'),btn('book-send','拿这稿试着收工'))}
      ${history('books','对读翻页记录',s.log)}
      ${footer('book',can,'重新夹签')}`
  }

  // Stop hook: main text 513–521 and 588–589, final example 883–905.
  // A local early exit, a missing hook and a passing check leave different records.
  const places={local:'本机',cloud:'单仓云会话',thread:'云端项目线程'}
  const situations={usual:'按文末示例处理',direct:'直接沿用快查退出码',absent:'缺少书签检查器',timeout:'快查超时被取消'}
  const guesses={return:'会退回续修',finish:'允许本轮结束'}
  const roundStart=()=>({ver:'a',place:'cloud',how:'usual',last:null,log:[],tries:0,source:''})
  function testStop(s){
    const site=s.place==='cloud'
    if(!site){
      const local=s.place==='local'
      return {check:'没运行',hook:local?'0':'无返回码',back:false,tries:0,quality:'未知',
        title:local?'载入了 Hook，这轮没查。':'仓库的 Hook 没有载入。',
        why:local?'本机读到了仓库里的 Hook。文末脚本一开始就判断只在云端检查，本机直接返回 0。':
          '项目线程拿到任务说明，但按文中这张表，它不加载仓库里的 Hook。没有脚本返回码。'}
    }
    if(s.how==='timeout')return {check:'启动后超时',hook:'已取消',back:false,tries:0,quality:'未知',
      title:'检查被取消，本轮可以结束。',why:'这次模拟跑到文中默认的 10 分钟上限，既没收到检查结果，也没有 Hook 退出码。慢检查还要交给 CI。'}
    const r=s.how==='absent'?null:compare(s.ver)
    const quality=r?`${r.passed?'通过':'失败'} · ${r.score}`:'未知'
    const check=r?(r.passed?'完成 · 0':'完成 · 1'):'缺件 · 1'
    const detail=r?`旧签 ${r.score} 回到原页。${shortfall(r)}`:'快查启动了，但书签检查器没装上。没有翻过这版的书签。'
    if(r?.passed)return {check,hook:'0',back:false,tries:0,quality,title:'检查通过，本轮可以结束。',why:detail+'这一次的 0 有本稿的检查结果。'}
    if(s.how==='direct')return {check,hook:'1',back:false,tries:0,quality,
      title:'收到 Hook 报错通知，本轮仍可结束。',why:detail+'快查用 1 表示失败。原样交给 Claude Code，它会以为 Hook 本身出了错，通知用户，没让作者重修。'}
    const tries=s.tries+1
    if(tries>3)return {check,hook:'0',back:false,tries,quality,title:'已退回三次，这回允许结束。',
      why:detail+'第四次失败时，脚本先报告仍有问题，再清除计数并返回 0。'+(r?'错页还在。':'仍需补齐检查器。')}
    return {check,hook:'2',back:true,tries,quality,title:'第 '+tries+' 次退回，作者收到具体原因。',
      why:detail+'脚本把这条原因写进错误输出，返回 2。本轮还不能停。'}
  }
  function capture(s,guess){
    const outcome=testStop(s),step=1+s.tries
    const setup=`${places[s.place]} · ${versions[s.ver]}${s.place==='cloud'?' · '+situations[s.how]:''}`
    const predicted=guess?('你猜「'+guesses[guess]+'」。'+((guess==='return')===outcome.back?'判断吻合。':'实际走了另一条路。')):''
    const last={...outcome,setup,step,predicted}
    const line=`<b>${setup} · 第 ${step} 轮</b><br>${predicted}快查${last.check}，Hook ${last.hook}，书签验收${last.quality}。${last.title}${last.why}`
    return apply({...s,last,tries:outcome.tries,log:[...s.log,line]},'result')
  }
  function roundPlay(s,key,val){
    if(key==='round-fresh')return apply({...roundStart(),log:s.log,ver:s.ver,place:s.place,how:s.how},'place','这次从第 1 轮开始，前面的记录仍在。')
    if(key==='place')return apply({...s,place:val,how:'usual'},key,places[val]+'，另开一次收工演练。')
    if(key==='how')return apply({...s,how:val},key,situations[val]+'。')
    if(key==='round-ver')return apply({...s,ver:val,source:''},key,versions[val]+'，请作预判。')
    if(key==='install')return capture({...s,how:'usual'})
    if(key==='next-b'||key==='next-c')return capture({...s,ver:key.at(-1),source:''})
    return capture(s,guesses[key]?key:null)
  }
  function strip(r){
    return `<dl class="bk-strip">
      ${[['快查进程',r.check],['Stop Hook',r.hook],['旧签验收',r.quality]].map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}
    </dl>`
  }
  function round(s,can){
    const r=s.last
    let content
    if(!r){
      content=`${s.source?'<p class="bk-copy">'+s.source+'</p>':''}
        <div class="bk-fields">${field('place','从哪里发起',places,s.place)}${revision('round',s.ver)}</div>
        ${s.place==='cloud'?field('how','本次演练的情况',situations,s.how):''}
        <p class="bk-prompt">作者说「做完了」。这次会自动把问题送回去吗？</p>
        ${row(...Object.entries(guesses).map(([k,label])=>btn(k,label)))}`
    }else{
      const stale=s.how==='absent'?`<aside class="bk-stale"><b>记录板 · 最近一次成功</b>
        <div>主线 · 切库前 · 旧签 84/84</div>
        <p>这里只存最后一次成功。上面的快查在试稿分支，缺件后没有写入新结果。这条主线记录无法替它作证。</p></aside>`:''
      content=`<div class="bk-docket">试稿分支 · ${r.setup} · 第 ${r.step} 轮</div>
        ${note('round',r.title,r.predicted+r.why,strip(r)+stale)}
        ${r.back?`<p class="bk-prompt">接下来这一轮怎么办？</p>
          ${row(primary('retry','原样再试一次'),s.how==='absent'?btn('install','装好检查器再试'):
            (s.ver==='a'?btn('next-b','改成 B 稿再试'):'')+btn('next-c','改成 C 稿再试'))}`:
          row(primary('round-send','把这稿交给独立检查'))}
        ${row(btn('round-fresh','换个入口或条件重走','ft-text'))}`
    }
    return `${content}${history('rounds','逐轮查记录',s.log)}
      ${s.log.length?fold('protocol','对照原文的退出码表和文末脚本',stopReading()):''}
      ${footer('round',can,'重开收工演练')}`
  }

  // A different observer runs the PR job. Never infer a passed test from a stopped turn.
  const jobs={both:'新签与旧签都查',new:'验收表改成只查新签',skip:'原表未改，作业被跳过'}
  const policies={job:'只要求指定作业',owner:'还须负责人审改表'}
  const checksStart=()=>({ver:'a',job:'both',policy:'owner',last:null,log:[],source:''})
  function evaluate(s){
    const ran=s.job!=='skip',changed=s.job==='new'
    const normal=compare(s.ver,false),old=ran&&!changed?compare(s.ver):null
    const failed=old&&!old.passed,review=changed&&s.policy==='owner'
    const blocked=!!failed||review
    const signal=!ran?'跳过，按通过计':failed?'失败':'通过'
    const observed=old?`${old.score} · ${old.passed?'通过':'失败'}`:'没查'
    const verdict=failed?'分支拦住了，指定作业失败。':review?'分支拦住了，验收表改过。':'分支规则没拦下这稿。'
    const why=!ran?'指定作业没有执行。按文中这类作业的处理方式，跳过也算满足状态要求。验收表本身没改。':
      changed?'新签都对。验收表去掉了旧签这一行，作业没有回答迁移问题。'+(review?
        '负责人还没核准修改，先等他对照原要求。':'名单上有负责人，但这条分支没要求他同意。'):
        '新签都对。'+shortfall(old)+'验收表没改。'
    return {ver:s.ver,job:s.job,policy:s.policy,blocked,signal,observed,verdict,why,newScore:ran?normal.score:'没查'}
  }
  function logPR(r){
    return `<b>${versions[r.ver]} · ${jobs[r.job]} · ${policies[r.policy]}</b><br>
      新签 ${r.newScore}，旧签 ${r.observed}。作业${r.signal}。${r.verdict}${r.why}${r.audit?'<br>'+r.audit:''}`
  }
  function checksPlay(s,key,val){
    if(key==='pr-ver')return apply({...s,ver:val,last:null,source:''},key,'已选'+versions[val]+'，还没运行。')
    if(key==='job'||key==='policy')return apply({...s,[key]:val,last:null},key,'条件已变，请重新试判。')
    if(key==='audit'){
      const r=s.last,o=compare(r.ver)
      const audit=`保留原题复验，旧签 ${o.score}。`+shortfall(o)+
        (o.passed?'这稿满足旧签要求。'+(r.blocked?'改表仍须按规则等负责人批准。':''):
          r.blocked?'原约定仍有错页。这一稿已被挡住。':'原约定没有满足。分支条件没拦住这稿，应暂停交付。')+
        '这次另查没有改写刚才的作业。'
      const last={...r,audit}
      return apply({...s,last,log:[...s.log.slice(0,-1),logPR(last)]},'result')
    }
    const next=key==='canary'?{...s,ver:'a',source:'已换入一份用来验证分支规则的 A 稿。'}:s
    const last=evaluate(next)
    return apply({...next,last,log:[...next.log,logPR(last)]},'result')
  }
  function checks(s,can){
    const r=s.last
    return `${s.source?'<p class="bk-copy">'+s.source+'</p>':''}
      <div class="bk-fields">${revision('pr',s.ver)}${field('policy','分支要求',policies,s.policy)}</div>
      ${field('job','指定作业这次怎么查',jobs,s.job)}
      ${row(primary('judge','模拟一次分支裁决'))}
      ${r?note('checks',r.audit?'另查结果 · '+versions[r.ver]:r.verdict,
        r.audit||r.why,
        facts([['新书签',r.newScore],['旧书签',r.observed],['作业状态',r.signal],['分支结论',r.verdict]])+
        (r.audit?'<p>'+r.why+'</p>':'')):''}
      ${r?row(!r.audit?btn('audit','按原题另验旧签'):'',r.ver!=='a'?btn('canary','换已知有错的 A 稿试判'):''):''}
      ${history('prs','比较这些裁决',s.log)}
      ${footer('checks',can,'重置合并演练')}`
  }

  // A transfer problem. The camera file stays fixed when only the cue sheet changes.
  const tapes={report:'作者 · 第 6 版收工单',studio:'排练室 · 第 6 版',previous:'剧场 · 第 5 版',house:'剧场 · 第 6 版收件记录'}
  const cues={ask:'请剧场补回放',fix:'退给灯光师修改',send:'交排练组接手'}
  const beats=[1,2,3,4,5,6,7,8]
  const cueStart=()=>({scene:0,tape:'',marks:[],decision:'',last:null,log:[]})
  function score(scene){return scene===2?[3,4,5]:[3,4,5,6]}
  function clip(s){
    if(s.tape==='studio'||s.tape==='previous')return [3,4,5,6]
    if(s.tape==='house'&&s.scene>0)return [3,4,5]
    return null
  }
  const list=xs=>xs.length?'第 '+xs.join('、')+' 拍':'无'
  function track(name,xs){
    return `<div class="bk-track"><b>${name}</b>
      <div class="bk-beats" role="img" aria-label="${xs?'亮灯在'+list(xs)+'，其余熄灭。':'没有灯光画面。'}">
      ${beats.map(n=>`<span aria-hidden="true" class="${!xs?'bk-na':xs.includes(n)?'bk-lit':'bk-unlit'}">${xs?xs.includes(n)?'●':'○':'—'}</span>`).join('')}</div></div>`
  }
  function assessCue(s){
    const expected=score(s.scene),actual=clip({...s,tape:'house'})
    const errors=actual?beats.filter(n=>actual.includes(n)!==expected.includes(n)):[]
    const correct=!actual?'ask':errors.length?'fix':'send'
    const goodTape=s.tape==='house',goodMove=s.decision===correct
    const goodMarks=s.marks.join()===errors.join()
    const passed=goodTape&&goodMove&&goodMarks
    const origin={report:'这张单写的是工作结束，没有一拍的画面。',studio:'版号相符，但画面来自排练室。',
      previous:'回放来自剧场，版号却早了一版。',house:actual?'留下的是剧场第 6 版画面。':'这份剧场登记表明，第 6 版回放还没送来。'}[s.tape]
    const move=goodMove?'下一步选得合适。':!actual?
      (s.decision==='fix'?'你要退修，哪一拍已经在剧场被证实出错？':'你要交给排练组，手上有这一版的剧场画面吗？'):
      s.decision==='ask'?'剧场已经送来这版画面。再要同一份不会增加信息。':
      s.decision==='send'?'现在交给排练组，会留下谱和画面不合的一拍。':'你要改灯。先指一处本谱和本版回放的差异。'
    const marks=goodMarks?'圈拍可以保留。':!actual?'没有本版的剧场画面，圈出的拍子还没有依据。':
      errors.length?'重新顺着拍号对齐两行。只圈亮灭不同的那几拍。':'圈到的地方和当前谱面一致。'
    const compared=goodTape?'':actual?'以下按剧场第 6 版回放和当前谱面核对。':'当前还没有剧场第 6 版回放。'
    const why=passed?[
      '剧场缺第 6 版回放。作者收工了，排练室也试过，仍看不到这次交接要用的灯。',
      '原谱第 6 拍还应亮，剧场已经熄灯。把这拍退给灯光师，便能指出要复查的位置。',
      '指挥把第 6 拍改成熄灯。剧场还是同一版回放，八拍都合新谱。可以交接排练，演出另由人决定。'
    ][s.scene]:origin+compared+move+marks
    const title=passed?['先请剧场补回放。','能指明该改哪一拍了。','排练组可以接手了。'][s.scene]:'这次的交接理由还不完整。'
    return {title,why,passed}
  }
  function cuePlay(s,key,val){
    if(key==='cue-next'){
      const scene=s.scene+1
      return apply({...s,scene,marks:[],decision:'',last:null},'scene')
    }
    if(key==='tape')return apply({...s,tape:val,last:null},key,(tapes[val]||'请选记录')+'。')
    if(key.startsWith('beat-')){
      const n=Number(key.at(-1)),marks=beats.filter(m=>m===n?!s.marks.includes(m):s.marks.includes(m))
      return apply({...s,marks,last:null},key,'圈出的拍子，'+list(marks)+'。')
    }
    if(cues[key])return apply({...s,decision:key,last:null},key,'已选'+cues[key]+'。')
    if(!s.tape||!s.decision)return apply({...s,last:{title:'还不能交接。',why:(!s.tape?'请选择要引用的记录。':'')+(!s.decision?'请定下一步。':'')}},'result')
    const last=assessCue(s)
    const line=`<b>第 ${s.scene+1} 次交接 · ${s.scene===2?'新谱':'原谱'} · ${tapes[s.tape]}</b><br>
      ${s.scene?'剧场画面已到':'剧场还没送来第 6 版'}。圈拍${list(s.marks)}，${cues[s.decision]}。${last.title}${last.why}`
    return apply({...s,log:[...s.log,line],last},'result')
  }
  function cue(s,can){
    const current=clip(s)
    const notice=[
      '剧场的收件簿只登记了第 5 版回放。排练室另送来了第 6 版。',
      '剧场第 6 版回放送到了。指挥还在用原谱。请再安排一次。',
      '灯光师还没改，指挥先更正了谱。第 6 拍改成熄灯。仍用刚才那份剧场回放，再定下一步。'
    ][s.scene]
    return `<div class="bk-scene" tabindex="-1" data-bk-scene><b>${['第一次交接','剧场补件','指挥改谱'][s.scene]}</b>　${notice}</div>
      ${field('tape','拿哪一份记录说明理由？',{'':'选一份记录',...tapes},s.tape)}
      <figure class="bk-stage">
        <div class="bk-track bk-count"><b>拍号</b><div class="bk-beats">${beats.map(n=>'<span>'+n+'</span>').join('')}</div></div>
        ${track(s.scene===2?'新谱':'原谱',score(s.scene))}
        ${track('选中记录',current)}
        <figcaption>● 亮灯　○ 熄灯　— 没有画面<br>
          ${s.scene===2?'新谱':'原谱'} · 亮灯在${list(score(s.scene))}。<br>
          ${!s.tape?'还没选记录。':tapes[s.tape]+(current?' · 亮灯在'+list(current)+'。':s.tape==='report'?' · 作者的会话已经结束。':' · 收件簿上还没有这段回放。')}</figcaption>
      </figure>
      <p class="bk-prompt">有证据要改哪几拍？点拍号圈出，没证据要改就留空。</p>
      <div class="bk-markers" role="group" aria-label="圈出需要修改的拍子">${beats.map(n=>btn('beat-'+n,String(n),'bk-beat',`aria-label="第 ${n} 拍" aria-pressed="${s.marks.includes(n)}"`)).join('')}</div>
      <p class="bk-small">已圈　${list(s.marks)}</p>
      ${row(...Object.entries(cues).map(([k,v])=>pick(k,v,s.decision===k)))}
      ${row(primary('cue-submit','交出这次安排'))}
      ${s.last?note('cue',s.last.title,s.last.why):''}
      ${s.last?.passed&&s.scene<2?row(primary('cue-next',s.scene?'听指挥的新留言':'接收剧场回放')):''}
      ${history('performances','逐次核对交接',s.log)}
      ${footer('cue',can,'重来八拍')}`
  }

  const sections={
    book:{start:bookStart,view:book,act:bookPlay,first:'old',reset:'已回到初稿第 42 页。'},
    round:{start:roundStart,view:round,act:roundPlay,first:'place',reset:'已回到单仓云会话，尚未开始。'},
    checks:{start:checksStart,view:checks,act:checksPlay,first:'pr-ver',reset:'已换回 A 稿，尚未试判。'},
    cue:{start:cueStart,view:cue,act:cuePlay,first:'tape',reset:'已回到第一次交接。'}
  }
  function area(id){
    const unit=sections[id]
    return `<div class="bk-area" data-bk-unit="${id}">
      <span class="bk-live" role="status" aria-atomic="true"></span>
      <div data-bk-screen>${unit.view(unit.start(),false)}</div></div>`
  }

  function render(){
    return `<section id="experiment">
      <h2>合上书，再打开，还是第 42 页吗？</h2>
      <p class="ft-intro">书店的网页版换了书签库。助手说「新书签试过了，可以收工」。昨晚读到第 42 页的读者，今天还能从那里接着读吗？</p>
      ${area('book')}
      <p class="ft-note">书店和三个试稿是虚构的。翻页、收工和合并只在这页演算，不运行外部程序，也不改动仓库。前两段可以把当前试稿的副本带到下一段。试稿副本与各段记录各自保存。</p>
      <h3>先请店主看一道题</h3>
      <p>“切换书签库”有好几种做法。店主补了一句，“网页版上周留下的书签也得能用。移动版还在读旧库，暂时别动。”后半句光读网页代码未必猜得到。把它留在项目说明里，再请店主先看下面三种验法。</p>
      ${facts([
        ['走一遍','昨晚夹签，今天换库，关掉阅读器再打开。看读者停在哪一页。这是端到端测试。'],
        ['查一条性质','无论夹在哪一页，重开都应停在夹签那页。上面的整批试读让 84 个页码各当一次输入。'],
        ['对照旧版','同一枚旧签分别交给旧版和新版。旧版按原页码打开。找出两版的落点差异，这是差分测试。']
      ])}
      <p>后两种验法在这本书上给出相同的对错。要是旧版也翻错了，两版一致就不够。还得拿店主的要求来核。</p>
      <p>Anthropic 在 2026 年 12 月 16 日写的例子是迁移登录接口。新登录能用，老用户却可能全被登出。作者建议改代码前先让人看验收测试，再让助手实际打开应用，试一条应该失败的路径，留下输出或截图。把试用步骤写进 <code>verify</code> 技能可以提醒作者。它有没有照做，还得看回报。</p>
      ${refs(here('s2-4','原件 435–483 行 · 先写验收测试'),here('s3-2','九张原表的位置'),link('learn/2/6/sec-6-4','工程 §6.4 · 谁来验收'))}
    </section>
    <section id="bk-stop">
      <h2>助手说写完了，这一轮就能停吗？</h2>
      <p class="ft-intro">助手打算收工。Claude Code 可以在这时调用一个程序，叫作 <b>Stop Hook</b>。书店把旧签验收接在这里。请你值一次班，看看有没有人把错页送回去。</p>
      <p>快查会试 84 枚旧签。演练中，全部吻合时快查进程返回 0，发现错页或缺少检查器时返回 1。接下来，Hook 还要向 Claude Code 回话。先猜它会怎么做。</p>
      ${area('round')}
      <p class="ft-note">假定从项目根目录起步，单仓云会话从网页启动，三处拿到指定试稿。原文第 423 行说，网页会话有时会在准备工作失败后照常开始。检查器缺装、旧主线的成功记录和进程返回值是本站假设。换入口会从第一轮重新开始。</p>
      <h3>仓库里有，换个入口还会读吗？</h3>
      ${inheritance()}
      <p>要确认一份检查说明是否管用，先查这一处加载了什么，再找脚本实际做过的事。每个线程都能收到项目说明。要知道它有没有照做，向它要这版的结果。</p>
      ${refs(here('s2-5','原件 770–778 行 · 五项继承'),here('s8-3','用四次失败核对脚本'),link('learn/1/8/sec-8-1','产品 §8.1 · 换环境接手'))}
    </section>
    <section id="bk-merge">
      <h2>绿灯亮了，谁查了旧签？</h2>
      <p class="ft-intro">改动通过合并请求（PR）进入主线。书店预先要求持续集成（CI）里的指定作业验收新旧书签，每类 84 枚。试着让分支规则处理这份 PR，再拿店主原先审过的题独立复验。</p>
      <p>文件负责人名单 <code>CODEOWNERS</code> 列着验收表。若这份 PR 改了表，负责人还没同意。其余前提都已满足。这里仅模拟分支规则会不会拦下这稿，不执行合并。</p>
      ${area('checks')}
      <p class="ft-note">每次裁决都从所选试稿重新推演。改表和作业跳过是两种独立的假设。这里的“跳过”只指工作流内指定作业因为运行条件不满足而略过。按原文第 639 行，当时这种作业状态会按通过计。不能据此推断一条根本没启动的工作流会怎样。</p>
      <h3>把一次确定会失败的改动交给分支</h3>
      <p>第 615、628–639 行提出两次核对。先明确每个 PR 都要跑哪些任务，指定作业名和来源。把能改变验收标准的文件交给负责人，分支规则也要确实要求这份审查。再用一份带有失败测试的 PR，确认合并确实被阻止。只看几条成功记录，回答不了这个问题。</p>
      <p>这套做法假定团队使用相应的 GitHub 功能。作者还提醒，保持分支最新，新提交来了就撤下旧批准，管理员同样受约束。只剩一个人的项目另有条件。文中仅在合并不会自行部署时，才提出可略去无法给自己的那份审批。</p>
      ${refs(here('s2-4','检查文件与负责人'),here('s8-1','同样停了，两种原因'),link('learn/0/8/sec-8-4','全景 §8.4 · 谁查谁改'))}
    </section>
    ${handover()}
    <section id="bk-cue">
      <h2>最后八拍，轮到谁接手？</h2>
      <p class="ft-intro">剧场改了开场灯光。灯光师的助手汇报「第 6 版完成」。你负责叫排练组进场。指挥按拍验灯，只认<b>剧场第 6 版</b>回放和当前谱面。每一拍都要对上。</p>
      <p>下一步由你安排。把能支持决定的那份记录一起交出去。有不同就圈出全部错拍。指挥改谱不改变已经拍下的灯。这里的谱和回放都为练习虚构，不会真的通知任何人。</p>
      ${area('cue')}
      <p>换成你手里的项目，找一次早已结束的后台工作。能指给同事看，哪项测试在哪个版本上真的跑过，结果如何，又是谁有权接下去做？</p>
      ${refs(here('experiment','回书店翻一页'),here('s9-4','四个留给团队的问题'),link('source/OAI-06/s2-2','另一种接力 · 送到人工复核'))}
    </section>`
  }

  function stopReading(){
    return `<div class="bk-reading"><h3>同一个 0，可能有三段不同的经过</h3>
      <p>原文第 515–521 行写的是 Hook 向 Claude Code 回报的数字。<b>2</b> 留住本轮，助手读到标准错误输出里的具体问题，再改。<b>1</b> 等其他非零且非 2 的值会被当作 Hook 故障，通知用户后允许停止。<b>0</b> 也允许停止。要判断旧签究竟有没有通过，还得往前看。</p>
      <p>把第 884、888–897 行放在一起读。文末的脚本只在云端做快查。本机直接返回 0，云端检查通过同样返回 0。云端反复失败时，脚本先把这一次记进去，再看累计失败次数是否<b>大于 3</b>。前三次各退回一次。第四次仍失败，就留一条告知、清掉计数，返回 0。</p>
      ${fold('streams','再看一次超时与两路输出',`<p>第 588–589 行提醒，当时 Hook 默认十分钟超时，取消后助手可以停下。作者给快查的示例目标是两分钟左右，较慢的检查留给 CI。一个是运行限制，一个是设计建议。</p>
        <p>文末第 901–905 行把出错原因写给标准错误输出 <code>stderr</code>。日志先取末 80 行，再从中取末 8,000 字节。还会在标准输出 <code>stdout</code> 留下失败短句。作者说，标准输出空白而错误输出恰好写着文件不存在时，系统可能误认 Hook 自己丢了。</p>
        <p>这些行为取自发文时的例子。若换成别的 Hook、更新 Claude Code，先拿一组会过、一组一定失败的样例，分别核对退出码、实际输出与助手接下来的动作。</p>`)}</div>`
  }
  function inheritance(){
    const labels=['本机','单仓云会话','云端项目线程']
    const entries=[
      ['根目录 CLAUDE.md','可读','可读','可读'],
      ['Auto mode','默认','通常，需核对','默认'],
      ['仓库拒绝规则和 Hook','加载','加载','不加载'],
      ['仓库技能','可用','可用','通常可用'],
      ['PR 上已配的 CI','有','有','有']
    ]
    return `<figure class="bk-matrix">
      <div class="bk-key" aria-hidden="true"><b>项目</b>${labels.map(l=>'<span>'+l+'</span>').join('')}</div>
      ${entries.map(([a,...b])=>`<div class="bk-key"><b>${a}</b>${b.map((x,i)=>`<span><small>${labels[i]}</small>${x}</span>`).join('')}</div>`).join('')}
      <figcaption>据原文 770–776 行重排。描述 2026 年 12 月那一版。这里的“有”指配置好的 PR 检查可用于三个入口，具体跑没跑要到作业记录里查。</figcaption></figure>`
  }
  function handover(){
    return `<section id="bk-handover">
      <h2>人不再盯着每一步，原来的工作谁来做？</h2>
      <p class="ft-intro">年初，作者常要催 Opus 4.5 继续，也会一条条批准操作。到写这篇文章时，团队里有人同时照看好几场长会话。文末第 829–835 行列了五件从前由人来做的事。顺着书店的改动再看一遍。</p>
      <h3>指路</h3>
      <p>让模型挑做法，给它店主的目标、原因和从代码看不出的事实。版本换了，先复现让你添上旧提醒的那次失败。原文里的 <code>/doctor prompt-audit</code> 会按当前模型提出修改意见，等你同意才改。常变的目录介绍容易过期，强调“格外仔细”也没告诉它究竟要查什么。</p>
      <p>在书店，我会保留“移动版仍用旧库”。把格式交给自动检查，把有先后次序的操作写成可调用的技能。若有一件事绝不能办错，说明里仍然写清缘由，另外找真正能阻止它发生的地方。</p>
      <h3>审批和拒绝是两件事</h3>
      <p>Auto mode 用另一个模型判断许多日常操作。作者写到，早年留下的某些长期许可依然有效，不能假定每次都有人重新判断。先复核旧授权的范围。对必须由人决定的事项，哪怕助手自认稳妥也要等人。</p>
      <figure class="bk-study">
        <div class="bk-bars">${[['人工发现','约 14%',14],['自动拦下','89%',89]].map(([who,x,n])=>`
          <div><b>${who}</b><strong>${x}</strong></div><div class="bk-meter" aria-hidden="true"><i style="width:${n}%"></i></div>`).join('')}
          <div class="bk-axis"><span>0%</span><span>100%</span></div>
        </div>
        <figcaption>按原文第 119–123 行绘制。8 月发布的受控研究请了 1,053 名付费测试者。研究者在每场测试中途把一次提示换成明显危险的要求，再比较人和 Auto mode 怎么处理同一批要求。</figcaption>
      </figure>
      <p>这两条只回答“已经遇到这样一次要求时，能认出多少”。正常工作里多久会遇到一次，原文没量。另一篇的约 93% 是平常权限提示被人批准的比例。不能用它补出风险出现的次数，也不能用 100% 减 89% 算日常事故率。</p>
      <p>再问一次，“万一放错一次，还能收回来吗？”改坏了试稿可以重做，发给别人的内容很难收回。操作前有明确的拒绝规则，运行中还要靠环境限制可触及的资源。原文提到，本机沙盒覆盖命令和子进程，其他工具和 Hook 未必在里面。它能减少失误，不能保证隔绝一切风险。</p>
      ${fold('environment','换到云端，工作开始前看什么',`<p>文章第 342–347 行把四项分开。环境能联系哪些服务，准备步骤是否完成，测试用值是否齐全，必须调用的外部服务是否只得到这项任务所需的授权。它们由人核准。项目资料应留在允许的范围里，测试使用假数据。</p>
        <p>云端不会照搬本机的个人设置。核对这次实际取到的分支、环境和检查报告。机器用完可以丢掉，已经送出的东西可不会跟着消失。外发、部署和生产变更继续由有权的人决定。</p>`)}
      ${refs(here('s2-2','原件 71–94 行 · 精简说明'),here('s2-3','审批与运行环境'),here('s3-1','研究条件'),link('source/Anth-15/s3-1','另一篇中的约 93%'))}
      <h3>谁来检查改动</h3>
      <p>CI 只查写进去的条件。原文把剩余工作分给三方。另开会话找错误，给出文件和行号。写改动的会话保留上下文，负责修。事先定好的分支规则决定是否达到合并条件。作者自己不能挑一档最宽松的审查。</p>
      <p>对可信作者，Anthropic 举了团队里的例子。文案小改在自动评审和安全检查都通过后可以不请人看。普通产品改动请一人，最高风险请两人。若书店一合并就会把错误书签同步给所有顾客，我会把迁移列为需独立复核的改动。若只是随时能丢弃的预览，我会先让读者试用。</p>
      ${fold('review','为什么一个 PR 会改五十多轮',`<p>第 677–682 行提到一份 PR 一夜经历超过 50 轮评审与修复。评语里一句不影响功能的改名建议，自动修复也可能照做。提交后又触发评审。作者给的 <code>REVIEW.md</code> 例子把这类小意见限制为五条，还建议重审只看改动，限制总轮次。</p>
        <p>另一个 50 来自第 732 行的复盘建议。回看最近 50 个已合并的 PR，找至少两次出现、又没被现有检查捕捉的问题。能写成测试就加测试，需要判断的写给评审人。这是样例中的取数范围。</p>
        <p>按第 708–712 行的区分，本机的 <code>/ship</code> 仍在原会话跟进，团队版 Claude Ship 另分 Code Review、PR Steward 和 Claude Approvals。后两项当时处于 beta。Steward 负责跟进修复，批准要由另外的策略决定。作者建议先观察、设费用上限，还要保护批准策略本身。</p>`)}
      <p>另两支团队怎么取舍？Anthropic 的模拟客服里，让评审模型逐次复看工具调用，单均成本约多 89%，准确率没提高。这个 89% 与上图拦截比例无关。OpenAI 的一个高吞吐仓库保留了结构测试，却尽量减少阻塞合并的环节，偶发波动留给后续运行处理。</p>
      <p>我会先分清失败能否稳定重现。旧签每次都打开到错页，等一会儿重跑并不能修好它。若是设备偶尔没准备好，先把检查恢复，再用同一版复测。两篇都没替书店量过等候和错页的代价。</p>
      ${refs(here('s9-2','可信作者与版本前提'),link('source/Anth-21/s3-1','客服评审的成本'),link('source/OAI-02/s2-7','另一种合并取舍'))}
      <h3>谁来开下一场</h3>
      <p>作者写到，Projects 的协调会话把任务交给线程，看到的是报告。线程从默认分支起步。前一项若还没合并，后一项就可能拿不到它的新检查。此时报告只写“做完了”，就要补问拿到哪个版本、实际跑出了什么。</p>
      <p>“最多同时做三项”在原文第 814、823 行只是给协调者的请求。对照 OpenAI 的 Symphony 规范，调度器本身要限制并发。一次成功运行可以止于送交人审。要保证下一项不会提早开始，我会把它依赖的版本和验收结果写成派发条件。</p>
      <p>文章最后给人和助手合写了一份十项检查提纲。先只读盘点，问清项目里看不出来的风险，一项项让人看变化，再用已知会过和会失败的样例验收。它还特别要求核对实际版本。若以后线程也加载仓库 Hook，就该重走上面的收工试验，再决定哪一项检查可以迁走。</p>
      ${refs(here('s2-1','原件 829–835 行 · 五项分工'),here('s4','原件 852–875 行 · 人来验收'),link('source/OAI-06/s2-6','调度器里的并发限制'))}
    </section>`
  }

  function mount(host){
    const units={}
    function focus(node,center=false){
      if(node.ownerDocument.activeElement!==node)node.focus({preventScroll:true})
      const box=node.getBoundingClientRect()
      if(center||box.top<118||box.bottom>window.innerHeight-24)node.scrollIntoView({block:'center',inline:'nearest'})
    }
    for(const [id,unit] of Object.entries(sections)){
      const root=host.querySelector(`[data-bk-unit="${id}"]`),screen=root.querySelector('[data-bk-screen]')
      const live=root.querySelector('.bk-live'),stack=[]
      const lookup=k=>screen.querySelector(`[data-bk="${k}"]`)
      let state=unit.start()
      function draw(next,el,wide=false){
        const open=Array.from(screen.querySelectorAll('details[open]'),d=>d.dataset.bkFold)
        state=next.s
        featurePages.redraw(screen,unit.view(state,stack.length>0),el)
        for(const d of screen.querySelectorAll('details'))if(open.includes(d.dataset.bkFold))d.open=true
        const target=next.focus==='result'?screen.querySelector('[data-bk-result]'):
          next.focus==='scene'?screen.querySelector('[data-bk-scene]'):lookup(next.focus)
        live.textContent=next.say
        focus(target||lookup(unit.first)||lookup('round-fresh'),wide||['scene','result'].includes(next.focus))
      }
      units[id]=(ver,source)=>{
        const key=unit.first
        stack.push({state,key:state.last?'result':key})
        draw(apply({...unit.start(),ver,log:state.log,source},key,source),null,true)
      }
      function handle(e){
        const editing=e.type==='change'
        const el=e.target.closest(editing?'select[data-bk]':'button[data-bk]')
        if(!el||el.disabled||!screen.contains(el))return
        const k=el.dataset.bk
        if(editing&&(!el.selectedOptions.length||el.selectedOptions[0].defaultSelected))return
        if(k==='book-send'){
          units.round(state.ver,'已从书店带来 '+versions[state.ver]+'。这次从第 1 轮开始。')
          return
        }
        if(k==='round-send'){
          const r=state.last
          units.checks(state.ver,`收工时留下的副本 · ${r.setup}。Hook ${r.hook}，旧签验收${r.quality}。下面另算 PR 的检查。`)
          return
        }
        if(k===id+'-reset'){
          stack.length=0
          draw(apply(unit.start(),unit.first,unit.reset+'本段记录已清空。'),el,true)
          return
        }
        if(k===id+'-undo'){
          const prior=stack.pop()
          if(!prior)return
          const old=prior.state
          const summary=id==='book'?versions[old.ver]+'，合书前第 '+old.page+' 页。':
            id==='round'?places[old.place]+'，'+(old.last?.title||'尚未收工。'):
            id==='checks'?versions[old.ver]+'。'+(old.last?.verdict||'尚未试判。'):
              (old.scene===2?'新谱。':'原谱。')+(old.last?.title||'请核对这次安排。')
          draw(apply(old,prior.key,'已退回一步。'+summary),el,true)
          return
        }
        const next=unit.act(state,k,el.value)
        stack.push({state,key:k})
        draw(next,el,k==='round-fresh')
      }
      screen.addEventListener('change',handle)
      screen.addEventListener('click',handle)
    }
  }
  window.studyFeatures['Anth-23']={title:'关掉电脑后，谁替你验这枚书签？',menu,render,mount}
})()
