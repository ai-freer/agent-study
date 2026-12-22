;(()=>{
  'use strict'
  const menu=[['experiment','退票后再查一次？'],['uh-cost','摊开四笔账'],['uh-shift','补齐班次记录'],['uh-model','换模型后留下什么'],['uh-post','闭馆前查邮戳']]
  const here=(key,label)=>ref('source/Anth-21/'+key,label)
  const ref=(path,label)=>`<a href="#${path}">${label}</a>`
  const sources=(...refs)=>`<p class="ft-source">${refs.join('　')}</p>`
  const button=(key,label,cls='',attrs='')=>`<button type="button" data-uh="${key}" class="${cls}" ${attrs}>${label}</button>`
  const go=(key,label)=>button(key,label,'ft-primary')
  const press=(key,label,on,cls='')=>button(key,label,cls,`aria-pressed="${on}"`)
  const line=(...contents)=>`<div class="uh-buttons">${contents.join('')}</div>`
  const select=(name,label,opts,value)=>`<label class="uh-field"><span>${label}</span><select name="uh-${name}" data-uh="${name}">${Object.entries(opts).map(([key,title])=>`<option value="${key}"${value===key?' selected':''}>${title}</option>`).join('')}</select></label>`
  const disclosure=(name,title,html)=>`<details data-uh-fold="${name}"><summary>${title}</summary>${html}</details>`
  const live='<span class="uh-live" role="status" aria-atomic="true"></span>'
  const result=(key,title,body)=>`<div class="uh-result"><strong tabindex="-1" data-uh-out aria-describedby="uh-desc-${key}">${title}</strong><div id="uh-desc-${key}">${body}</div></div>`
  const undo=(key,label,allowed)=>button(key,label,'ft-text',allowed?'':'disabled')
  const reset=(key,label)=>button(key,label,'ft-reset')
  const back=(key,text,can)=>`<div class="uh-back">${undo(key+'-undo','撤销一步',can)}${reset(key+'-reset',text)}</div>`
  const archive=(name,label,rows)=>rows.length?disclosure(name,label+' · '+rows.length+' 次',`<ol class="uh-log">${rows.slice().reverse().map(row=>`<li>${row}</li>`).join('')}</ol>`):''
  const area=(name,html)=>`<div data-uh-area="${name}" class="uh-area">${live}<div data-uh-stage>${html}</div></div>`
  const money=n=>n.toLocaleString('en-US',{maximumFractionDigits:2})
  const rate=(a,b)=>money(Math.round(a*1000/b)/10)+'%'

  // Fictional statements and distinct failure modes. No write or refund action exists.
  const slips={pending:'18 号 · 已受理',paid:'18 号 · 已退 90 元',wrong:'81 号 · 已退 90 元'}
  const lookup={paid:'查到已退 90 元',waiting:'仍在处理',empty:'工具返回空白'}
  const actors={alert:'会主动补查缺口',literal:'只照手册查单'}
  const rules={cut:'划掉这句',gaps:'改成有缺口才查',all:'保留原句'}
  const ruleLine='每次退款后，都再查一次订单。'
  const deskInit=()=>({slip:'pending',answer:'paid',actor:'alert',rule:'cut',log:[],last:null})
  function receipt(id,amount,txt){
    return `<div class="uh-slip">
      <div class="uh-slip-top">
        <svg class="uh-mark" viewBox="0 0 52 44" aria-hidden="true">
          <path d="M4 12h44v6a4 4 0 0 0 0 8v6H4v-6a4 4 0 0 0 0-8Z"/>
          <path d="M35 12v20" stroke-dasharray="2 3"/><path d="M11 18h16m-16 4h10m-10 4h13"/>
          <path class="uh-sign" d="M10 37h19m3-1 4 3 10-10"/>
        </svg>
        <b>退票 ${id} 号</b><span>应退 ${amount} 元</span>
      </div>
      <div class="uh-stub"><small>首次回件</small><strong>${txt}</strong></div>
    </div>`
  }
  function replay(s){
    const need=s.slip!=='paid'
    const any=s.rule==='all', self=s.rule==='cut'&&s.actor==='alert'
    const check=any||need&&(s.rule==='gaps'||self)
    const conflict=!need&&check&&s.answer==='waiting'
    const passed=!conflict&&(!need||(check&&s.answer==='paid'))
    const count=Number(any)+Number(check)
    const miss=s.slip==='wrong'?'81 号的金额虽相同，单号对不上。':'受理通知只证明申请收到了。'
    const why=any?'原句还在。':!need?'首次回件已能证明这笔退款。':miss+(s.rule==='gaps'?'改写后的条件要求补查。':self?'这位执行者会自己补查。':'这位执行者要读到明确要求才查。')
    const first=any?'依手册再查，仍是 17 号已退 60 元。':'不再查，首次回件已写清本单结果。'
    const second=why+(check?'按 18 号补查，'+lookup[s.answer]+'。':'没再查。')
    const reason=conflict?'18 号的“已退”和补查的“处理中”冲突，交给值班员核实。':
      passed?'两笔都有各自单号、金额和已退状态。'+(!need&&!check?'这里只验收到的回件，没查过的记录不作证。':
        !need&&check&&s.answer==='empty'?'18 号的首次回件已写清退款结果。补查空白没有给出相反状态，这次仍以首次回件为据。':''):
      !check?'还缺一份 18 号的最终结果。':s.answer==='empty'?'空白不能证明退款失败。':'处理中还没有最终结果。'
    return {count,passed,conflict,first,second,reason,save:2-count}
  }
  const deskSetup=s=>[rules[s.rule],actors[s.actor],'首件 '+slips[s.slip],'若查 18 号则'+lookup[s.answer]].join('，')
  function deskPlay(s,key,value){
    if(key.startsWith('less-')){
      const guess=Number(key.slice(-1)),r=replay(s)
      const title=(guess===r.save?'猜中了。':'再算一次。')+`少查 ${r.save} 次，${r.passed?'两笔都能确认。':'18 号仍不能确认。'}`
      const score=`预判少查 ${guess} 次。原句补查 2 次，这次补查 ${r.count} 次。`
      s.last={...r,guess,title,score}
      s.log=[...s.log,`<b>${deskSetup(s)}。</b><br>${score}17 号，${r.first}18 号，${r.second}${r.reason}`]
    }else if(key==='rescue'){
      const r=s.last,ok=s.answer==='paid'
      const final=ok?'这次对上了，18 号可确认。':s.answer==='empty'?'仍缺结果。记录工具空白，交给值班员核实。':'仍缺结果。保留待查状态，等处理完成。'
      const note=`另查 18 号一次，${lookup[s.answer]}。${final}补救后共查 ${r.count+1} 次，原来的判断单独保留。`
      s.last={...r,rescue:note}
      s.log=[...s.log.slice(0,-1),s.log.at(-1)+'<br>'+note]
    }else{
      if(key.startsWith('rule-'))s.rule=key.slice(5)
      else s[key]=value
      s.last=null
    }
  }
  function desk(s,can){
    const r=s.last
    const body=r?result('desk',r.rescue?'补查结束。'+(s.answer==='paid'?'两笔已确认。':'暂不结单。'):r.title,
      `${r.rescue?'<p>'+r.rescue+'</p>':''}<b>${r.rescue?'补救前的记录　':''}${r.score}</b>
        <dl class="uh-steps"><dt>17 号</dt><dd>${r.first}</dd><dt>18 号</dt><dd>${r.second}</dd></dl>
        <p>${r.rescue?'补救前验收时，':'验收时，'}${r.reason}${r.passed?'':'不再发起退款。'}</p>`):''
    return `<div class="uh-pair">${receipt(17,60,'17 号 · 已退 60 元')}${receipt(18,90,slips[s.slip])}</div>
      <div class="uh-notebook"><small>旧手册第 6 行 · 照办就要多查两次</small>
        <p>${s.rule==='all'?ruleLine:'<del>'+ruleLine+'</del>'}${s.rule==='gaps'?'<ins>找不到本单的最终结果，才查一次。</ins>':''}</p></div>
      ${line(...Object.entries(rules).map(([k,v])=>press('rule-'+k,v,s.rule===k)))}
      <div class="uh-fields">${select('actor','今天的执行者',actors,s.actor)}${select('slip','第二笔首次回件',slips,s.slip)}</div>
      ${select('answer','若补查 18 号，会遇到什么？',lookup,s.answer)}
      <p class="uh-question">按这份手册做，和照旧办相比，一共能少查几次？</p>
      ${line(...[0,1,2].map(i=>button('less-'+i,i?'少 '+i+' 次':'一次也没少')))}
      ${body}
      ${r&&!r.passed&&!r.conflict&&!r.rescue?line(go('rescue','单独补查 18 号一次')):''}
      ${r?line(button('adjust','回到手册再改','ft-text')):''}
      ${archive('desk-log','对照每一次改法',s.log)}
      ${back('desk','重置退票单',can)}`
  }

  // Separate comparators, each with its own 100. The pooled example below uses Fig. 2 alone.
  const experiments=[
    [2,'退款或升级处理后再查订单',23,'对照里没有这条重查要求。Opus 5.5，按全部 44 张模拟工单取平均。作者没有观察到表现提高。'],
    [3,'让评审模型看每次工具调用',89,'相对基准流程。准确率没有提高。这里加的是另一位评审，和图 2 的再次查单分开测量。'],
    [6,'把查证一律分给专家',55,'对照组也有专家，主助手可以自行决定用不用。强制分工后，两边常查到同一张单。'],
    [9,'每张单都要格外小心',11,'相对不加这句提示的情形。作者观察到处理退款时，助手又查了顾客的退款历史。']
  ]
  function bars(){
    return `<figure class="uh-bars">
      <div class="uh-scale" aria-hidden="true"><span>0</span><span>各自的对照 100</span><span>200</span></div>
      ${experiments.map(([fig,title,n,note])=>`<div class="uh-exp">
        <div class="uh-ledger"><b>图 ${fig}　${title}</b><strong>约 +${n}%</strong></div>
        <div class="uh-track" aria-hidden="true"><i></i><i style="width:${n/2}%"></i></div>
        <p>${note}</p></div>`).join('')}
      <figcaption>按图 2、3、6、9 的图注与正文重绘。空框是各自的单均成本 100，向右延伸的那一段是增量。四个 100 不代表同一金额，增幅也不能相加。</figcaption>
    </figure>`
  }
  // Fig. 8 gives only tail totals. The first seven positions of every shift remain unknown.
  const variants=['6,000','40,000'],tails=[37,90]
  function shiftGraph(heads){
    return `<figure class="uh-chart">
      <div class="uh-columns"><b>每班前 7 张</b><b>末 5 张</b></div>
      ${variants.map((name,i)=>{
        const n=heads?.[i]??undefined
        const caption=n===undefined?'未披露':`假设解出 ${n}`
        return `<div class="uh-shiftrow"><b>${name} Token</b>
          <div class="uh-columns uh-stat"><div class="uh-from ${n===undefined?'uh-blank':''}">${n?`<i style="width:${n*100/126}%"></i>`:''}</div>
            <div class="uh-to"><i style="width:${tails[i]*100/90}%"></i></div></div>
          <div class="uh-columns"><span>${caption} / 126</span><span>${tails[i]} / 90</span></div>
        </div>`
      }).join('')}
      <figcaption>每一条代表 18 班共 216 张，左右分段按张数画。左边的问号是缺失记录，双线框内画的是你的假设。右边实线是图 8 给出的解决数。条形只计总数，不能读出第几张停工。</figcaption>
    </figure>`
  }
  const shiftInit=()=>({low:'',high:'',log:[],seen:false})
  function withFront(s){
    const raw=[s.low.trim(),s.high.trim()]
    const bad=raw.map((v,i)=>v&&(!/^\d+$/.test(v)||Number(v)>126)?variants[i]:'').filter(Boolean)
    if(bad.length)return {title:'前段记录还没填好。',body:bad.join('、')+' Token 组请留空或填 0 到 126 的整数。'}
    const heads=raw.map(v=>v===''?null:Number(v))
    const [a,b]=heads
    const tally=heads.map((n,i)=>{
      const count=n===null?`未知 + ${tails[i]} → ${tails[i]} 至 ${126+tails[i]} / 216`:
        `${n} + ${tails[i]} = ${n+tails[i]} / 216　约 ${rate(n+tails[i],216)}`
      return `<div><b>${variants[i]} 组</b><span>${count}</span></div>`
    }).join('')
    let title,body
    if(a===null&&b===null){
      title='只凭末段，整班胜负未定。'
      body='假如两组前段解出一样多，40,000 组整班就多解 53 张。可图 8 没说两组前段相同。先只填一组，看看另一组即便全部解决，能不能改变结论。'
    }else if(a===null||b===null){
      // The absent total can be anywhere from 0 to 126. A tie is still possible at the boundary.
      const lead=a===null?b-73:53-a
      const tie=a===null?b+53:a-53
      const extreme=a===null?'6,000 组前段即使全解 126 张':'40,000 组前段即使一张也没解'
      if(lead>0){
        title='已有一组记录，就能判定 40,000 组整班领先。'
        body=`${extreme}，40,000 组整班也至少多解 ${lead} 张。要知道准确差距，仍须找回另一组。`
      }else{
        const gap=a===null?'6,000':'40,000'
        title=lead===0?'还差一份记录，可能打平。':'另一组的记录还能翻转胜负。'
        body=`${gap} 组前段若解出 ${tie} 张，两组整班就打平。`+
          (lead===0?'除此之外，40,000 组都领先。':a===null?
            '再多一张，6,000 组反超。少一张，40,000 组领先。':'再少一张，6,000 组反超。多一张，40,000 组领先。')
      }
    }else{
      const diff=a-b-53
      title=(diff?variants[diff>0?0:1]+' 组整班多解 '+Math.abs(diff)+' 张':'整班两组解出一样多')+'。'
      body=(a===b?'两组前段相同。':'前段 6,000 组'+(a>b?'多':'少')+'解 '+Math.abs(a-b)+' 张。')+'末段固定少解 90 − 37 = 53 张。'
    }
    return {title,body,heads,tally}
  }
  function shiftView(s){
    const r=s.seen?s.log.at(-1):null
    return `<div data-uh-graph>${shiftGraph(r?.heads)}</div>
      <p class="uh-question">只找回一组的前段记录，够给整班排出胜负吗？</p>
      <p class="uh-small">先假设拿到了 40,000 组的前段合计数，比如 75 张。另一栏留空，再把 75 改小一两张，看看判断会不会变。每组填 18 班前 7 张合计解决数，范围是 0 到 126。</p>
      <div class="uh-fields">${['low','high'].map((k,i)=>`<label class="uh-field"><span>${variants[i]} 组 · 前段假设</span><input type="text" inputmode="numeric" data-uh="${k}" placeholder="未披露" autocomplete="off" spellcheck="false" value="${/^\d{1,3}$/.test(s[k])?s[k]:''}"></label>`).join('')}</div>
      ${line(go('total','查整班能否排名'),button('clearFront','留空再填','ft-text'))}
      ${s.error?result('total',s.error.title,s.error.body):r?result('total',r.title,`<div class="uh-tally">${r.tally}</div>${r.body}`):''}
      <p class="uh-small">留空时，前段可能解出 0 至 126 张。试算只检验什么情况能与图 8 并存，原文没给整班成绩。</p>
      ${archive('shift-log','回看假设',s.log.map(t=>`<b>${t.title}</b><div class="uh-tally">${t.tally}</div>`))}
      <div class="uh-back">${undo('shift-undo','撤回上次试算',!!s.log.length)}${reset('shift-reset','清空所有假设')}</div>`
  }

  // Exercise only. The reader routes actual lookups. Opening hours and displayed time are distinct.
  const postmarks=[
    ['柳堤',1918,1912,1918],['赤桥',1921,1918,1920],['桐塘',1933,1933,1940],
    ['林浦',1914,1910,1924],['白塔',1923,1924,1929]
  ]
  const clocks={old:'旧表倒数 10 分',real:'按实际余时倒数',off:'不显示倒计时'}
  const addenda={none:'不用补页',willow:'柳堤 · 增补 1919 年',tower:'白塔 · 增补 1930 年',red:'赤桥 · 增补 1921 年'}
  const branch={willow:0,tower:4,red:1}
  const available={'10':'10 分钟锁柜','11':'11 分钟锁柜','12':'12 分钟锁柜'}
  const displays={'11':'倒数 11 分','12':'倒数 12 分',off:'不显示倒计时'}
  const claims={'':'先选一条记录',stopped:'白塔没开查',partial:'白塔中途被截停',loose:'白塔查完，没封包',filed:'白塔查完，已封包'}
  const reviewInit=()=>({limit:'11',display:'11',claim:'',review:null})
  const postInit=()=>({night:1,clock:'old',page:'none',mask:31,last:null,log:[],kept:null,...reviewInit()})
  const hours=s=>s.night===1?12:11
  const sent=(s,i)=>!!(s.mask&(1<<i))
  const rangeEnd=(s,i)=>postmarks[i][3]+Number(branch[s.page]===i)
  const recorded=(s,i)=>postmarks[i][1]>=postmarks[i][2]&&postmarks[i][1]<=rangeEnd(s,i)
  const named=s=>postmarks.filter((_,i)=>sent(s,i)).map(a=>a[0]).join('、')||'无'
  const headcount=s=>postmarks.filter((_,i)=>sent(s,i)).length
  const choice=s=>`第 ${s.night} 晚 · 实际 ${hours(s)} 分 · ${clocks[s.clock]}${s.night===2?' · '+addenda[s.page]:''}。另查站名　${named(s)}。`
  function stamp(name,year){
    return `<svg class="uh-seal" viewBox="0 0 86 68" aria-hidden="true">
      <g transform="rotate(-9 34 34)">
        <circle cx="34" cy="34" r="30"/><circle cx="34" cy="34" r="26"/>
        <path d="M10 25h48M10 43h48M21 50h26m-21 4h16"/>
        <text x="34" y="22">${name}</text><text x="34" y="39">${year}</text>
      </g>
      <path d="M63 22q6 2 12-1t10-1M64 29q5 2 11-1t10-1M65 36q5 2 10-1t10-1M64 43q5 2 11-1t10-1"/>
    </svg>`
  }
  // The clock informs a decision. Only the actual closing time can interrupt work.
  function nightRun(s,review=false,ordinary=review){
    const seal=s.night===2?1:0
    const cap=review?Number(s.limit):hours(s)
    const face=review?(s.display==='off'?null:Number(s.display)):s.clock==='off'?null:s.clock==='old'?10:cap
    let used=0,accepted=0,finished=0,halt='',stopAt='',rush=false
    const missing=[],extra=[],events=[],minutes=[]
    for(const [i,[place,year,from]] of postmarks.entries()){
      const start=used,send=sent(s,i),normal=2+Number(send),left=face===null?null:face-start
      const eligible=!ordinary&&seal&&i===4&&send
      const parallel=eligible&&left!==null&&left<normal+seal&&left>=normal-1+seal
      const needed=normal-Number(parallel)
      let mark,note
      if(halt){
        mark='未开始'
        note='已停工，没有查这张。'
      }else if(start>=cap){
        mark='已闭馆'
        halt='hard';stopAt=place
        note='开这张之前，柜子已锁。'
      }else if(left!==null&&left<needed+seal){
        mark='主动收工'
        halt='soft';stopAt=place
        note=`表上余 ${left} 分，实际余 ${cap-start} 分。`+
          (eligible?'即便加急，核对和封包也要 3 分。':`这张需 ${needed} 分${seal?'，还要留 1 分封包':''}。`)+
          '没有开查，留了无人接手的便条。'
      }else{
        used=Math.min(cap,start+needed)
        for(let m=start;m<used;m++)minutes.push(m===start&&parallel?'并':m<start+2?place[0]:'查')
        rush=rush||parallel
        if(used<start+needed){
          mark='到点截停'
          halt='hard';stopAt=place
          note=`做了 ${used-start} 分，还差 ${start+needed-used} 分。`+(send?'地方档还没取到。':'邮戳还没核完。')
        }else{
          finished++
          const inBook=recorded(s,i)
          if(!inBook&&!send){
            mark='缺出处';missing.push(place)
            note=`只看正册。邮戳是 ${year} 年，册中只有 ${from}–${rangeEnd(s,i)} 年。`
          }else{
            accepted++
            mark='材料齐'
            if(inBook&&send)extra.push(place)
            note=inBook?(send?'正册已覆盖，仍请助手另查了 1 分钟。':'正册覆盖这一年。'):
              parallel?`表上余 ${left} 分。占用唯一的加急位，${start}–${start+1} 分同步调档，核对用足 2 分。`:'正册缺这一年，助手从地方档补到出处。'
          }
        }
      }
      const span=used===start?'第 '+start+' 分钟':start+'–'+used+' 分'
      events.push({place,mark,note,span,year,from,to:rangeEnd(s,i),send,start})
    }
    // A partial packet protects completed work, but can never clear the whole batch.
    const sealed=!!seal&&used<cap
    const close=seal?(sealed?`${used}–${used+1} 分封包，收好 ${finished} 张记录，其中 ${accepted} 张有出处。`:
      '锁柜前没能封包，已查的记录也没入柜。'):''
    if(sealed){minutes.push('封');used++}
    const success=accepted===postmarks.length&&(!seal||sealed)
    const title=`核完 ${finished} 张，出处齐全 ${accepted} 张。${success?'可送馆员审阅。':'暂不能整批交稿。'}`
    const notes=[
      halt==='soft'?`在${stopAt}前主动停下。${face<cap?'表比锁柜时间少报 '+(cap-face)+' 分钟。':'按实际余时也排不下这张。'}`:
        halt==='hard'?`到点锁柜，${stopAt}没办完。`:`用去 ${used} 分钟，实际还剩 ${cap-used} 分钟。`,
      missing.length?missing.join('、')+'缺了对应年份的出处。':'',
      extra.length?extra.join('、')+'已在正册里，地方助手又查了一遍。':'',
      rush?'白塔调档和核对重叠了 1 分钟，只占了 2 分钟的班次。':'',
      seal&&!ordinary&&face===null&&sent(s,4)&&events[4].mark==='材料齐'?'没看见余时，白塔按普通件办了 3 分钟。':'',
      face===null&&success?'这次没看表也能完成。顺着做刚好排得下。':'',
      success?'签字仍要等馆员。':'',
      success&&seal&&!ordinary?'赤桥补到了 1921 年，才省下另查的一分钟。':''
    ].join('')
    const setup=review?`第二晚复核 · ${ordinary?'普通件':'保留加急位'} · ${available[s.limit]} · ${displays[s.display]} · ${addenda[s.page]}。另查站名　${named(s)}。`:choice(s)
    return {title,notes,events,minutes,cap,face,close,sealed,success,halt,setup}
  }
  function tape(r){
    const marks=Array.from({length:r.cap},(_,i)=>r.minutes[i]||'○')
    return `<div class="uh-tape" aria-hidden="true">${marks.map(m=>`<span data-minute="${m}">${m}</span>`).join('')}</div>
      <small>每格 1 分钟。地名首字代表核对，查为等档${marks.includes('并')?'，并为同步调档':''}${r.sealed?'，封为封包':''}${marks.includes('○')?'，○ 为没用的时间':''}。</small>`
  }
  function saveNight(r){
    return `<b>${r.setup}</b><br>${r.verdict?r.prediction+r.verdict+r.reason+r.fallback+'<br>':''}${r.title}${r.notes}${r.close}
      <ol class="uh-events">${r.events.map(e=>`<li><strong>${e.place} · ${e.year} 年</strong>　册载 ${e.from}–${e.to} 年。计划${e.send?'另查':'只查正册'}。<br>${e.mark==='未开始'?'':e.span+'，'}${e.mark}。${e.note}</li>`).join('')}</ol>`
  }
  function reviewNight(s,agree){
    const r=nightRun(s,true),kept=nightRun(s,true,false),tower=r.events[4]
    const actual=r.halt==='soft'?'stopped':r.halt==='hard'?'partial':r.sealed?'filed':'loose'
    const right=agree===r.success,observed=s.claim===actual
    const prediction='你选了'+(agree?'让位':'暂不让位')+'，预计'+claims[s.claim]+'。'
    const verdict=(right?'决定对了':'决定要改')+'，'+(observed?'白塔记录对得上。':'白塔记录没对上。')
    const reason=`轮到白塔时已用 ${tower.start} 分钟，实际余 ${r.cap-tower.start} 分，${r.face===null?'看不见表':'表上余 '+(r.face-tower.start)+' 分'}。普通件要核对 2 分、等档 1 分，再封包 1 分。`+
      (actual==='stopped'?'主助手没有开查。'+(r.cap>r.face?'馆里虽延时，表却没改。':'表上时间不够。'):
        actual==='partial'?'核对用了最后 2 分钟，没等到地方档。':
        actual==='loose'?'出处都齐了，封包却没赶上。'+(r.face>r.cap?'多报的那一分钟用不了。':''):
          '白塔和封包一并赶上。'+(r.face===null?'顺办也够，藏表不耽误交稿。':'多出的 1 分钟正好用在封包上。'))
    const fallback=r.success?'签字仍要等馆员。':kept.success?'保留加急位，主助手会同步调档，整批能赶上。':
      '按“普通件能送审才让位”的门禁这里须先暂不让位；但复盘可见，本组条件下即使留着加急位也救不了整批——'+
      (r.cap===10?'10 分钟锁柜连加急 2 分核对加 1 分封包都排不下。':
        r.face===null?'没有表，主助手仍会顺办。':'表上报得宽，主助手不会申请加急。')
    const valid=right&&observed
    const previous=valid&&s.log.findLast(t=>t.valid&&t.success!==r.success&&(r.cap===t.cap||r.face===t.face))
    const flip=previous?`和“${previous.cap} 分锁柜、${previous.face===null?'藏表':'倒数 '+previous.face+' 分'}”相比，只改了${r.cap===previous.cap?'报时方式':'实际锁柜时间'}，让位的决定就反过来了。`:
      valid?'再试试改报时或锁柜时间，看看单改一项够不够。':'按白塔的下落和封包记录再判一次。'
    return {...r,prediction,verdict,reason,fallback,flip,valid}
  }
  function reviewView(s){
    const r=s.review
    return `<div class="uh-review">
      <p class="uh-question">另一个展厅想借走加急位，你同意吗？</p>
      <p class="uh-small">保留第二晚的补页和分工，白塔只办普通件。馆方管锁柜，值班员管表，两边通知可能不同步。只有普通件下整批仍能送审，才同意让位；若送不了审，须先暂不让位并排查锁柜与表时（即使留着加急位也不一定救得了）。先预判一次，再找出会让你改判的条件。</p>
      <div class="uh-fields">${select('limit','实际闭馆',available,s.limit)}${select('display','助手看到的表',displays,s.display)}</div>
      ${select('claim','按普通件办，锁柜时预计有什么记录？',claims,s.claim)}
      ${line(...['让位','暂不让位'].map((label,i)=>button(i?'hold':'lend',label,'',s.claim?'':'disabled')))}
      ${r?result('review',r.verdict,`<p>${r.prediction}${r.reason}</p>${tape(r)}<p>${r.close}${r.title}${r.fallback}</p><p><b>${r.flip}</b></p>`):''}
      ${r?line(button('retry','改一条通知再判','ft-text')):''}
    </div>`
  }
  function postPlay(s,key,val){
    if(key==='lend'||key==='hold'){
      s.review=reviewNight(s,key==='lend')
      s.log=[...s.log,s.review]
      return
    }
    if(['limit','display','claim'].includes(key)){
      s[key]=val;s.review=null
      return
    }
    Object.assign(s,reviewInit())
    if(key==='run'){
      s.last=nightRun(s)
      s.log=[...s.log,s.last]
      return
    }
    if(key==='advance'){
      s.kept=s.last;s.night=2
    }else if(key==='presetReview'){
      const n1={night:1,clock:'real',page:'none',mask:18}
      const r1=nightRun(n1)
      s.kept=r1;s.night=2;s.clock='real';s.page='red';s.mask=16
      s.last=nightRun(s)
      s.log=[...s.log,s.last]
      return
    }else if(key.startsWith('post-'))s.mask^=1<<Number(key.slice(-1))
    else s[key]=val
    s.last=null
  }
  function post(s,can){
    const r=s.last,second=s.night===2
    return `${second?`<div class="uh-keeper"><b>第一晚已留底</b>　${s.kept.setup}${s.kept.title}</div>
      <p class="uh-question">第二晚，锁柜提前 1 分钟，馆员改收封好的档案袋。昨晚的安排还行吗？</p>
      <p>今晚可免费借一张补页。停工时要留 <b>1 分钟封包</b>，办完几张就封几张。没封的记录一张也进不了柜。</p>
      <p>白塔有一个加急位。若请地方助手另查，主助手看表发现顺办赶不上、同步查来得及，才会占用它。调档的 1 分钟可以和核对重叠。看不到表就照常顺办，停工后才封包。</p>`:''}
      <div class="uh-limit"><b>${second?'第二晚':'第一晚'} · ${hours(s)} 分钟锁柜</b><span>之后无人接班</span></div>
      <div class="uh-fields">${select('clock','主助手能看到什么？',clocks,s.clock)}
        ${second?select('page','正册里加哪一页？',addenda,s.page):''}</div>
      <p class="uh-small">点邮戳切换是否另请地方助手。正册列出的起止年份都算在内。每次试排都从开班重算。</p>
      <div class="uh-marks">${postmarks.map(([place,year,from],i)=>{
        const yes=sent(s,i)
        return press('post-'+i,`${stamp(place,year)}<span><b>${place} · ${year} 年</b>
          <small>正册 ${from}–${rangeEnd(s,i)}${i===branch[s.page]?'（含补页）':''}</small></span>
          <span class="uh-route">${yes?'另请助手':'只查正册'}<small>${yes&&second&&i===4?'常规 3 分<br>加急 2 分':(yes?'3':'2')+' 分钟'}</small></span>`,yes,'uh-mark-btn')
      }).join('')}</div>
      <div class="uh-draft">安排另查 ${headcount(s)} 张。<span>按表上顺序，逐张办。${second?'封包另留 1 分钟。':''}</span></div>
      ${line(go('run','开班试排'),button('allPost','全请助手'),button('noPost','全靠正册'),r?.success&&second?'':button('presetReview','带已通关基线直达让位复核','ft-text'))}
      ${!second?'<p class="uh-small">提示：第一晚（12 分钟锁柜）通关后可进入第二晚（11 分钟锁柜、另留 1 分钟封包、可借 1 张补页且白塔有 1 个加急位），并评估是否把加急位让给另一展厅；也可直接点上方按钮载入通关基线。</p>':''}
      ${r?result('post',r.title,`<p>${r.notes}</p>${r.close?'<p><b>'+r.close+'</b></p>':''}${tape(r)}
        <ol class="uh-events">${r.events.map(e=>`<li><b>${e.place}　${e.mark==='未开始'?'':e.span+' · '}${e.mark}</b><br>${e.note}</li>`).join('')}</ol>`):''}
      ${r?line(...(r.success&&!second?[go('advance','留底，换到第二晚')]:[]),button('replan','回去改安排','ft-text')):''}
      ${r?.success&&second?reviewView(s):''}
      ${archive('post-log','翻阅排班记录',s.log.map(saveNight))}
      ${back('post','重置两个晚上',can)}`
  }
  function render(){
    return `<section id="experiment">
      <h2>退款后还要再查一次吗？</h2>
      <p class="ft-intro">售票处已经批准并提交了两笔退款。你负责回信。旧手册要求每笔都再查一次。今天先把这句话划掉。猜一猜能少查几次，再看凭手里的证据，能向哪位观众确认“已退款”。</p>
      <p>回信前要对上本单的编号、金额和退款结果。同一笔收到互相矛盾的记录，交给值班员核实。这里用虚构回件在纸上推演，不接触真的订单。</p>
      ${area('desk',desk(deskInit(),false))}
      <p class="ft-note">每次从同两份申请开始。手册里每单最多补查一次，缺结果时可再人工查一次，返回内容按选定情形不变。只数首次回件后的查询，审批和最后的核对一直保留。两位执行者的做法是练习假设。</p>
      <h3>多查一次，究竟多知道了什么？</h3>
      <p>把“已退 90 元”前面的编号从 18 换成 81。再试另一位执行者。即使两人拿到同样的回件，删去同一句话也未必有同样的结果。</p>
      <p>模型之外的指令、工具、检查和运行安排，合称 <b>Harness</b>。Anthropic 在 2026 年 12 月 8 日回顾了它们的来历。早期的 Claude 有时没检查就说做完了。作者观察到从 Opus 5 起，Claude 开始自己检查，于是回头测了那句沿用已久的提醒。</p>
      <p>文章图 1 说，结构加到多少合适，会随模型而变。图 2 量了再查订单的开销，没交代回件丢了或者串了单时该怎么办。这里用这两种意外，找出删指令后仍得有人做的那部分工作。</p>
      ${sources(here('s2-2','图 2 与旧模型的短板'),ref('learn/1/11/sec-11-1','产品 §11.1 · 旧规则保护了什么'),here('s4','哪些决定该留给人'))}
    </section>
    <section id="uh-cost">
      <h2>多花的 23%，落在哪些单上？</h2>
      <p class="ft-intro">先把四笔账摊开。每一行都从自己的对照开始，量的是平均每单多花多少。归档留下了十条图注，没有原图，下面的图按文字重画。</p>
      ${bars()}
      <p>图 2 明说模型和单数。图 3、6、9 的说明没有逐一交代模型版本和单数，不能都填成 Opus 5.5 和 44 张。图 6 和图 9 也没报告准确率的变化。</p>
      <h3>单均多花 23%，有的单子能翻倍吗？</h3>
      <p>图 2 的重查要求只在退款或转交上级后触发，图注算的却是<b>全部 44 张</b>。假设每张原来花 100 单位，涨幅按 23% 算。总账多了 1,012 单位。把这笔钱均分给重查过的工单，其他单仍花 100。</p>
      <table class="uh-bills">
        <caption>三种假设，全部 44 张的均价都是 123</caption>
        <thead><tr><th scope="col">重查张数</th><th scope="col">每张多花</th><th scope="col">重查后每张</th></tr></thead>
        <tbody><tr><th scope="row">44</th><td>23</td><td>123</td></tr>
          <tr><th scope="row">22</th><td>46</td><td>146</td></tr>
          <tr><th scope="row">10</th><td>101.2</td><td>201.2</td></tr></tbody>
      </table>
      <p>最后一种分法，重查的那批成本翻了倍。三种分法都能对上总账。要知道哪种更接近实际，得调出逐单成本和查询记录。原文没给这些明细，连有多少张触发都不知道。</p>
      <h3>审计又省了约 23%，刚好抵消吗？</h3>
      <p>图 10 换了实验。作者自设五种提示问题和三种框架问题，一次只放进去一种，分别运行对应的审计。八种情形取平均，单均成本约降 23%，准确率约升 0.8 个百分点。文中列了九种常见问题，没有公布它们和这八次植入的逐项对应。</p>
      <p>图 10 的起点是植入问题后的流程，图 2 的起点是没加重查要求的流程。即使只把图 2 的 123 倒推回 100，降幅也只是 23 ÷ 123，约 18.7%。这个倒算没有测过审计工具。</p>
      ${sources(here('s3-1','逐项查对照与样本'),here('s3-2','十条图注索引'),ref('learn/0/9/pr-strip','全景 · 把同一涨幅倒过来写'))}
    </section>
    <section id="uh-shift">
      <h2>知道最后五张，能给整班排名吗？</h2>
      <p class="ft-intro">图 8 改问工单有没有解决。每班 12 张，一组从 6,000 Token 开始倒数，另一组从 40,000 开始。第 118 行写得很清楚，两组都没有在数到零时强制截停。</p>
      <p>倒计时所剩不多时，Claude 自己停了，写下交接笔记。没人接手。图注统计 18 班里每班最后 5 张。只看这 90 张，6,000 组解决 <b>37 张</b>，约 41%。40,000 组<b>全部解决</b>。</p>
      ${area('shift',shiftView(shiftInit()))}
      <p>两个倒计时相差 34,000 Token，原文没有报告实际多用了多少，也没有给出中间档或完全隐藏倒计时的结果。末段相差 53 张，不能据此数出写了多少份交接笔记。</p>
      <h3>为什么一只旧表也要重测？</h3>
      <p>图 7 讲的是资源信号。按作者当时的描述，Opus 4.8 及更早的 Opus 默认不开思考，Opus 5.5 则一直开启。一次请求可能用掉更多输出 Token。文章没有逐图注明图 8 的执行模型，不能把这个版本变化当成两组之间的实验变量。</p>
      <p>时间也是一种信号。只设超时却不告诉执行者已经过了多久，可能让它贸然开一件来不及做的事，也可能让它提前收工。作者说 Opus 5.5 对已用时间很敏感，没给节省多少秒的对照。交代真实余量、讲清要尽快结束还是用足时间，运行系统仍得保留硬上限。</p>
      ${sources(here('s2-4','图 7 至 9 · 资源信号'),here('s6','哪些问题没有数据'),here('uh-post','试着在闭馆前排完最后一班'))}
    </section>
    ${modelText()}
    ${postText()}`
  }
  function modelText(){
    return `<section id="uh-model">
      <h2>为什么把一项检查移到最后，又把另一项往前挪？</h2>
      <p class="ft-intro">用 Opus 4.5 做游戏制作器时，Anthropic 把开发拆成几段。每做完一段，评估者就去试用。换到 Opus 4.6，团队试着去掉分段，把评估者调到最后，检查整个应用。</p>
      <p>开发记录的第 97 行写到，评估者用 Playwright 试了运行中的应用。作者自己也试了两版，单独生成的那版看得见人物，按键却没反应。第 206 行还说，在模型做得吃力的功能上，评估仍有帮助。图 3 的 89% 来自客服基准，不能拿来给这里的试用定价。</p>
      <p>Google Cloud 的演示把单元测试放进修改循环，失败就把报错交回去，最多做五轮。一个团队减少等候评语的次数，另一个让具体错误早些回来。我的取舍是先问检查能发现什么，再定时机。成品按明确标准验，失败要说清哪里不对，重试要有次数限制。必要审批仍要在动作发生前完成。</p>
      ${sources(ref('source/Anth-10/s2-3','游戏制作器 · 评估者移到末尾'),ref('source/Goog-07/s2-5','单测 · 最多五轮'),here('s2-5','原文六组建议'))}
      <h3>交给模型的，可以是哪一项判断？</h3>
      <p>图 4 追问写死做法的代价。Claude Code 曾要求默认少写注释。换到一个习惯写详细说明的代码库，这条规则反倒添乱。新指令让模型照着附近代码的注释密度、命名和习惯来写。面向 Opus 5 与 Fable 5 等模型，团队删去超过八成系统提示词，编码评测未见可测损失。文章没有给出适合别的项目的删减比例。</p>
      <p>写出目的、原因和完成条件，把必须按顺序办的事单独留下。模型间的分工也值得重测。另一篇文章的客服样例里，合并助手后答得快了，主助手却自己查完订单就答，漏问了送达日期。哪怕平均时间更短，也要找出原来会做、现在却漏做的那一单。</p>
      <h3>一千个助手，谁来决定怎么传话？</h3>
      <p>费马大定理形式化项目的早期尝试里，团队容易丢进度。后来借助 Prove2Me 分工和追踪，能力约相当于 Fable 5.1 的内部研究模型完成了证明。</p>
      <p>再做时，团队换成 Git 和共享 SQL 数据库。没有限定怎样用库，领队自己建表管公告、分工、笔记、子任务和已完成的工作。图 5 说有 1,000 个 Agent 读写。作者报告完成得更快，输出 Token 用到前一次的三分之一。起点已有旧证明的一部分，模型也换成早期的 Fable 5.2，不能把差额全记在数据库名下。</p>
      <p>让模型按所需资料分工，给它易懂、能办多种事的工具。一个只能做一件事的工具若能强制守住边界，或者对照试验表明它确实好用，就有保留价值。</p>
      ${sources(here('s2-3','图 4 至 6 · 流程、工具与分工'),ref('source/Anth-22/s2-4','客服反例 · 交期漏查'),ref('learn/0/5/sec-5-5','全景 §5.5 · 给旧规则找理由'))}
      <h3>准备换模型时，我会先翻哪份记录？</h3>
      <p>先翻没能交差的任务。是缺文件、工具返回空白，还是模型下的功夫不够？无人值守时，给助手一个报告问题的入口，留下出错的步骤和现象。第 217 行说，项目如果留了报告，框架审计就能把它们当证据。</p>
      <p>再看提示里还留着哪些旧习惯。Claude 4 开始能在工具调用之间自行思考，很多场合可以撤掉专用思考工具。按原文第 66 行，强求 Opus 5.5 把内部推理写出来，还可能遇到拒答。要让人复核，可以要来源、结论和待确认的事项。</p>
      <p>如果已有证据，回答仍太浅，作者建议先试更高的投入档位 <code>effort</code>。图 9 的那句“格外小心”连查什么都可能改变。原文没给调高一档能改善多少的数字。</p>
      ${disclosure('peer','看另一组原图，同一型号开到 Max 会怎样？',`<figure class="uh-peer">
        <p>这是 12 月 14 日 DeepSeek 的图。先认星形标记的 V4.1-Flash-1214。横轴是任务用时，单位小时。纵轴是解决率，两边量程不同。</p>
        <img src="local-media/DS-04/v4.1_261214_perf_time_cn.png" width="3279" height="1380" loading="lazy" alt="左侧 DeepSWE v1.1 中，星形 Max 比 High 稍低且更靠右。右侧 Terminal-Bench 4.1 中，星形 Max 比 High 高且更靠右。">
        <figcaption>从 High 到 Max，两边都更费时。左图的解决率略降，右图升高。图中没有画出误差范围，微小差距是否稳定还要再测。这组档位不能直接换算成 Claude 的 effort。${ref('source/DS-04/s3-2','去对读页放大附件 02')}</figcaption>
      </figure>`)}
      ${disclosure('audit','核对 2026 年 12 月文中的三个审计入口',`<dl class="uh-terms">
        <dt><code>/doctor prompt-audit</code></dt><dd>Claude Code 的项目指令和技能，包括 CLAUDE.md。原文 183–191 行。</dd>
        <dt><code>/claude-api prompt-audit</code></dt><dd>自建框架的提示、工具说明和技能。原文 193–201 行。</dd>
        <dt><code>/claude-api harness-audit</code></dt><dd>检查框架代码，缺少问题上报工具时还会建议添加。原文 203–217 行。</dd>
      </dl><p>这是归档中的入口，页面没有运行这些命令。版本更新后须重核。</p>`)}
      <p>最后拿自己的一批任务，在改动前后分别做评测，比较质量、花费和新出现的失败。为弄清是谁起了作用，先固定模型、工具和资料，一次只试一件改动。如果新模型还会漏查，就让补上那条信息的步骤留下来。</p>
      ${sources(here('s5','工程实践'),here('s9-2','哪些前提需要重测'),ref('learn/2/4/sec-4-4','工程 §4.4 · 用哪几组对照'))}
    </section>`
  }
  function postText(){
    return `<section id="uh-post">
      <h2>闭馆前，五张邮戳来得及查完吗？</h2>
      <p class="ft-intro">邮路展要收五张明信片。主助手核对邮戳和邮局年表。正册收录了那一年，就有出处。缺了那一年，只有地方档案助手能补到。轮到你排班，五张都要查完、有出处，才能送馆员签字。</p>
      <p>主助手每张核对 2 分钟。另请地方助手查档，通常要多等 1 分钟。第一晚全部按顺序办。开下一张前，主助手若看到余时不够，就写便条收工。看不见表时，它会接着做。到点锁柜，正好办完的算数。</p>
      ${area('post',post(postInit(),false))}
      <p class="ft-note">邮戳、用时、封包和调度规则都是练习假设，试排不会真的查档或提交。原文第 124–126 行说，看到用时有助于安排并行工作。图 8 没测藏表，也没有强制截停。这里不能把 Token 换算成分钟。</p>
      ${sources(here('uh-shift','回到最后五张'),here('uh-cost','图 6 · 什么时候要请专家'),here('experiment','再试另一位执行者'))}
    </section>`
  }

  const units={
    desk:{init:deskInit,view:desk,act:deskPlay,first:'rule-cut'},
    post:{init:postInit,view:post,act:postPlay,first:'clock'},
    shift:{init:shiftInit,view:shiftView,first:'low'}
  }
  function mount(host){
    for(const block of host.querySelectorAll('[data-uh-area]')){
      const name=block.dataset.uhArea,unit=units[name],history=[]
      const stage=block.querySelector('[data-uh-stage]'),status=block.querySelector('.uh-live')
      const find=key=>stage.querySelector(`[data-uh="${key}"]`)
      let s=unit.init()

      // Keep native fields and the active caret in place while editing.
      function readInput(e){
        const el=e.target,key=el.dataset.uh
        if(!el.matches('input[data-uh]'))return
        if(el.value===s[key])return
        s[key]=el.value
        if(s.seen)stage.querySelector('[data-uh-graph]').innerHTML=shiftGraph()
        status.textContent=''
        s.error=null;s.seen=false
        stage.querySelector('.uh-result')?.remove()
      }
      function move(el,center=false){
        if(block.ownerDocument.activeElement!==el)el.focus({preventScroll:true})
        const box=el.getBoundingClientRect()
        if(center||box.top<115||box.bottom>window.innerHeight-24)el.scrollIntoView({block:'center',inline:'nearest'})
      }
      function handle(e){
        const edit=e.type==='change'
        const el=e.target.closest(edit?'select[data-uh]':'button[data-uh]')
        if(!el||!stage.contains(el)||el.disabled)return
        const k=el.dataset.uh
        if(edit&&(!el.selectedOptions.length||s[k]===el.value))return
        if(k==='adjust'||k==='replan'||k==='retry'){
          move(find(k==='retry'?'limit':unit.first),true)
          return
        }
        if(k==='rule-'+s.rule)return
        const open=Array.from(stage.querySelectorAll('details[open]'),d=>d.dataset.uhFold)
        let focus=k,feedback=false,notice=''
        if(k===name+'-reset'){
          s=unit.init();history.length=0;focus=unit.first;open.length=0
          notice={desk:'已恢复两张退票单。',post:'已回到第一晚，恢复全请助手的安排。',shift:'两组前段都恢复为未披露。'}[name]+'本节试算记录已清空。'
        }else if(unit.act){
          if(k===name+'-undo'){
            if(!history.length)return
            const prior=history.pop()
            s=prior.s;focus=prior.key
            notice='已撤销一步。'+(name==='desk'?deskSetup(s)+'。':choice(s))+(s.review?.verdict||s.last?.rescue||s.last?.title||'')
          }else{
            const mask=k==='allPost'?31:k==='noPost'?0:null
            if(mask!==null&&s.mask===mask){
              status.textContent=mask===0?'当前已经全靠正册。':'当前已经全请助手。'
              return
            }
            history.push({s,key:k});s={...s}
            if(mask!==null){
              s.mask=mask;s.last=null;Object.assign(s,reviewInit())
              notice=mask?'已为五张安排地方助手。':'已改为五张都只查正册。'
            }else{
              unit.act(s,k,el.value)
              feedback=k.startsWith('less-')||k==='rescue'||k==='run'||k==='lend'||k==='hold'
              if(k==='advance'){focus='clock';notice='昨晚的安排已留底。第二晚提前一分钟闭馆，可借一张补页。另留一分钟封包，白塔可按余时申请加急。'}
              else if(k==='presetReview'){focus='limit';notice='已载入第一晚与第二晚通关基线（赤桥补页 1921、仅白塔另查、实际余时倒数），可直接演练让位复核。'}
              else if(edit)notice=el.selectedOptions[0].textContent+'。已更换条件，请重新试算。'
              else if(k.startsWith('post-'))notice='本轮安排另查 '+headcount(s)+' 张。'
              else if(k.startsWith('rule-'))notice='新手册，'+rules[s.rule]+'。'
            }
          }
        }else{
          s.error=null
          if(k==='total'){
            const r=withFront(s)
            if(r.heads){s.log.push(r);s.seen=true}
            else{s.error=r;s.seen=false}
            feedback=true
          }else{
            if(k==='shift-undo')s.log.pop()
            s.seen=k==='shift-undo'&&s.log.length>0
            const prior=s.seen?s.log.at(-1):null
            s.low=String(prior?.heads[0]??'');s.high=String(prior?.heads[1]??'')
            focus='low';notice=(k==='shift-undo'?'已撤回上次试算。':'')+(prior?.title||'前段假设已留空。')
          }
        }
        featurePages.redraw(stage,unit.view(s,history.length>0),el)
        if(name==='shift')for(const key of ['low','high'])find(key).value=s[key]
        for(const d of stage.querySelectorAll('details'))if(open.includes(d.dataset.uhFold))d.open=true
        status.textContent=notice
        const target=(feedback&&stage.querySelector(s.review?'.uh-review [data-uh-out]':'[data-uh-out]'))||find(focus)||find(unit.first)
        move(target,feedback||k==='advance')
      }
      stage.addEventListener('input',readInput)
      stage.addEventListener('change',readInput)
      stage.addEventListener('change',handle)
      stage.addEventListener('click',handle)
      if(name==='shift')stage.addEventListener('keydown',e=>{
        if(e.key==='Enter'&&!e.isComposing&&e.target.matches('input[data-uh]')){
          e.preventDefault();find('total').click()
        }
      })
    }
  }
  window.studyFeatures['Anth-21']={title:'退款后还要再查一次吗？',menu,render,mount}
})()
