;(()=>{
  'use strict'
  // All records are fictional. A follow-up amends a shop's status, never its identity.
  const stores = ['松汀','月港','榆巷','河埠','北岸','南桥','新街','西岭'].map((name,i)=>({
    id:String.fromCharCode(65+i), name:name+'车坊', east:i<4, issue:i===4||i===5?'激活':'',
    ticket:String(i+1).padStart(2,'0')
  }))
  const oldKey = 'all-8'
  const sourceKey = d => (d.east?'east':'all')+'-'+(d.fresh?9:8)
  function read(key){
    const fresh=key.endsWith('9'), east=key.startsWith('east')
    const shops=stores.filter(s=>!east||s.east).map(s=>
      fresh&&s.id==='A'?{...s,ticket:'09',issue:'导出'}:s)
    const affected=shops.filter(s=>s.issue)
    const count=issue=>affected.filter(s=>s.issue===issue).length
    const priority=count('激活')>count('导出')?'激活':count('导出')?'导出':''
    const pick=affected.find(s=>s.issue===priority)||shops[0]
    return {shops,affected,pick,priority,area:east?'华东':'全国',time:fresh?'16:21':'16:11',
      ratio:affected.length+'/'+shops.length,percent:100*affected.length/shops.length+'%',
      incoming:shops.length+Number(fresh), order:priority?'明早先查'+priority:'暂未报阻断',
      mix:'激活 '+count('激活')+' 家，导出 '+count('导出')+' 家'}
  }
  const start = () => ({approval:0,back:false,trace:0,ride:true,found:false,blocked:false,trial:'',work:null,undo:[],
    reviewed:false,saved:false})
  const newCopy = () => ({east:false,fresh:false,basis:'',alias:false,note:'skip',
    photo:oldKey,masked:false,table:oldKey,trimmed:false})
  const availability='的师傅明早九点在店里。'
  const originalNote=stores[0].name+availability+'别让他再等了。'
  const notes={skip:'只留在原页',full:originalNote,short:stores[0].id+' 店'+availability}
  const tag=(shop,hide)=>hide?shop.id+' 店':shop.name
  const button=(action,label,classes='',extra='')=>
    `<button type="button" data-rt="${action}" class="${classes}" ${extra}>${label}</button>`
  const main=(action,label)=>button(action,label,'ft-primary')
  const retry=()=>button('reset','清空本轮，重新选离开时点','ft-reset')
  const stamp=t=>`<time>${t}</time>`
  const src=(id,section,label=id)=>`<a href="#source/${id}/s${section}">${label}</a>`
  const chapter=(n,label)=>`<a href="#learn/1/4/sec-4-${n}">${label}</a>`
  const opts=(items,active)=>Object.entries(items).map(([value,label])=>
    `<option value="${value}"${value===active?' selected':''}>${label}</option>`).join('')
  const select=(id,label,items,active)=>`<label class="rt-field"><span>${label}</span><select data-rt-field="${id}">${opts(items,active)}</select></label>`

  // The shopfronts are the denominator. Both the shutters and the text encode the outcome.
  function shopDrawing(s){
    const even=s.id.charCodeAt(0)%2===0
    const pane=s.issue
      ? `<path fill="var(--tone-wash)" d="M9 22h41v27H9z"/>
         <path stroke-width="1.7" d="M9 26h41M9 30h41M9 34h41M9 38h41M9 42h41M9 46h41"/>`
      : `<g transform="${even?'translate(59 0) scale(-1 1)':''}">
          <path d="M10 48V25h12v23m-4-12h2m5-11h22v14H25zM36 25v14"/>
          <path d="M28 34l6-6m-3 7 3-3" stroke="var(--tone-mid)"/>
          <g fill="var(--surface)"><circle cx="31" cy="46" r="4"/><circle cx="47" cy="46" r="4"/></g>
          <path d="m31 46 5-7 4 7h-9m9 0 4-7 3 7m-4-10 2 3h-9m-2 0h4"/>
        </g>`
    return `<div class="rt-shop" data-issue="${s.issue||'open'}">
      <svg viewBox="0 0 60 56" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">
        <path d="M2 51h55M9 8h41v42H9z" fill="var(--surface)"/>
        <path d="M7 12h45V6H7z" fill="var(--tone-wash)"/>
        <path d="M${even?'13 6V2h12v4m13 0V3h5v3':'32 6V2h15v4M14 6V4h3v2'}"/>
        ${pane}
        <path d="M7 12h45l3 8v1q-3 4-6.4 0-3 4-6.4 0-3 4-6.4 0-3 4-6.4 0-3 4-6.4 0-3 4-6.4 0-3 4-6.4 0Q6 25 4 21v-1z" fill="var(--tone-wash)"/>
        <path d="m14 13-1 6m12-6v6m11-6v6m10-6 1 6" stroke="var(--tone-mid)" stroke-width="3.4"/>
        <path d="M7 51h44m-33 2h10" />
      </svg>
      <span>${s.id}${s.issue?' · '+s.issue:''}</span></div>`
  }
  function street(data){
    const row=(label,items)=>`<div class="rt-row">
      <div><b>${label}</b><small>受阻 ${items.filter(s=>s.issue).length}/${items.length}</small></div>
      ${items.map(shopDrawing).join('')}</div>`
    return `<div class="rt-street">${row('华东',data.shops.slice(0,4))}
      ${data.shops.length>4?row('其他地区',data.shops.slice(4)):''}
      <small>一家店只算一次。卷帘落下表示有阻断。</small></div>`
  }

  function opening(s){
    const d=read(oldKey)
    const status=['第 1 版未签批，留在个人夹。','16:13 已签批，在本地排队，尚未交给渠道。','16:13 已签批，16:15 已出队，渠道取走 H-309。当时还没有会务台的签收回执。']
    const choice=s.approval===0?button('sign','先签批这份预读稿'):s.approval===1?button('hand','让渠道取件'):''
    const go=['不签批，接完电话再看','留在队列，接完电话再看','接完电话，打开旧提醒'][s.approval]
    return `<figure class="rt-opening">
      <div class="rt-page">
        <div class="rt-page-head"><span>${stamp('16:11')}　全国付费试用</span>
          <span>第 1 版 · ${s.back?'历史，禁止交付':'会前预读'}</span></div>
        <div class="rt-spread">
          <div class="rt-lead"><span>受阻门店占比</span><strong>${d.percent}</strong><span>${d.affected.length} 家受阻 ／ 共 ${d.shops.length} 家</span>
            <b>${d.order}</b><p>从北岸车坊开始。</p></div>
          ${street(d)}
        </div>
        <div class="rt-page-foot"><span>附　客服截图 #05</span><span>全国明细 · 8 家</span><span>发布单 R21 已核</span></div>
      </div>
      <figcaption>按有阻断的门店数排查，哪种问题涉及的店多，哪种就排在前面。店名、数据与后面的操作均为本页模拟，不会向外投递。</figcaption>
    </figure>
      ${s.back?`<div class="rt-history">离开时　${status[s.approval]}<br>现在　${summary(s)} ${retry()}</div>`:
      `<div class="rt-before">
        <p>客服系统暂时连不上。上面是截至 16:11 的八份答复，16:20 再查新增。预读稿须先签批才能交给会务台。你有权撤下自己投的稿。</p>
        <p class="rt-line" tabindex="-1" data-rt-focus="prior">${status[s.approval]}</p>
        <div class="ft-actions">${main('leave',go)}${choice}${s.approval?button('reset','回到签批前','ft-text'):''}</div>
        <small>试试在签批前、排队中或取件后离开。接完电话，点开同一条旧提醒。</small>
      </div>`}`
  }

  // A later check adds evidence. Saving the revision never resets known custody.
  function oldItem({approval,trace}){
    if(approval===0)return trace?
      {status:'从未签批，未投递。',next:'没有旧件要追回。第 2 版也没有获准投递，下一班直接从个人稿接手。'}:
      {status:'从未签批，待核对执行记录。',next:'先查执行记录，核实没有投递。无需补办第 1 版的签批。'}
    if(approval===1)return trace?
      {status:'原批准失效，已撤出本地队列，未投递。',next:'取件前已截住全国稿，无须请会务台撤件。不能用旧签批把华东稿塞回队列。'}:
      {status:'旧批准已停用，待查队列有没有截住。',next:'离开时已经签批，还在本地排队。先查出队和取件记录，才能确定有没有交给渠道。'}
    if(trace<2)return {
      status:'已交给渠道，签收待查。',
      next:'16:15 渠道已取走 H-309。'+(trace?'现在查会务台的签收回执。':'先查后续投递是否已停止，再核对会务台的签收回执。')
    }
    if(trace===2)return {status:'渠道已取件。回执查询超时，送达未知。',next:'留下 H-309 和 16:15 的取件时间。查清会务台是否已收，不能用一份新稿去试探。'}
    return {
      status:trace===3?'会务台已签收，有一份下载副本。':'会务台已签收。入口已撤下，下载副本仍在。',
      next:(trace===3?'先撤下第 1 版入口，再':'入口虽已关闭，仍要')+'请值班席停用全国稿、清理具名附件并确认。别让小队照旧去查激活。禁投仍有效，这份交接说明只留给你。'
    }
  }
  const summary=s=>oldItem(s).status
  function receipt(s){
    const third=s.approval===2
    const action=[
      ['stop','查执行端的停止记录'],
      ['query','查渠道回执'],
      ['log','向会务台核对登记簿'],
      ['remove','申请撤下并查看结果']
    ][s.trace]
    return `<div class="rt-receipt">
      <div class="rt-meta">旧件去向　·　第 1 版</div>
      <div class="rt-entry">${stamp('16:17')}<span>已收到「先别投」。本次复盘禁止新投递。${s.approval?'旧入口已锁。':'此前也没有签批。'}</span></div>
      ${s.trace?`<div class="rt-entry">${stamp('16:18')}<span>执行端已停止预送。${[
        '签批簿、队列和取件簿都是空的。',
        '队列中第 1 版已作废，取件簿无记录。',
        '渠道在 16:15 已取走 H-309，不能承诺拦下。'
      ][s.approval]}</span></div>`:''}
      ${s.trace>=2?`<div class="rt-entry">${stamp('16:24')}<span>查回执超时。${s.trace===2?'请到会务台核对 16:15 取走的 H-309，暂不重投。':'转查会务台登记簿，没有重投。'}</span></div>`:''}
      ${s.trace>=3?`<div class="rt-entry">${stamp('16:25')}<span>登记簿记载，16:16 会务台收到全国版及两份具名附件，16:18 值班席下载一份。不能据此推断谁读过。</span></div>`:''}
      ${s.trace===4?`<div class="rt-entry">${stamp('16:26')}<span>已按原有撤件权限核对，线上入口关闭。通知值班席停用和清理下载件还需另行处理。</span></div>`:''}
      <div class="rt-ruling" tabindex="-1" data-rt-focus="trace"><strong>${summary(s)}</strong>
        ${third&&s.trace>=3?'<p>需要提醒值班席停用全国版和具名附件。修好个人稿也不能替换对方的副本。</p>':''}</div>
      ${action&&(!s.trace||third)?main(...action):''}
    </div>`
  }
  // Build the provisional register from the five actual replies. A duplicate
  // counts in the preview but can never enter the working copy.
  function reckoning(mode){
    const old=read(oldKey),east=read('east-9')
    const latest=east.shops.find(shop=>shop.ticket==='09')
    const replies=[...read('east-8').shops,latest]
    const rows=mode==='append'?replies:[...new Map(replies.map(shop=>[shop.id,shop])).values()]
    const count=rows.filter(shop=>shop.issue).length
    const duplicate=new Set(rows.map(shop=>shop.id)).size!==rows.length
    const row=data=>`<div class="rt-tally">
      <span>${data.area} <time>${data.time}</time></span>
      <span>${data.ratio} <b>${data.percent}</b></span>
      <strong>${data.priority?data.affected.map(shop=>shop.id).join('、')+' 店 · 查'+data.priority:'暂无阻断'}</strong>
    </div>`
    return `<div data-rt-tally>
      <ol class="rt-roll" aria-label="试算中的华东门店与答复">
        ${rows.map(shop=>`<li${shop.id===latest.id?' class="rt-a"':''}>${shop.id} 店<small>#${shop.ticket}</small></li>`).join('')}
      </ol>
      ${duplicate?
        `<p class="rt-why"><b>暂不能用 ${count}/${rows.length}（${count*100/rows.length}%）。</b>名单首尾都是 A 店。#01 和 #09 是两次答复，小队只去一家。把新答复并回原行再算。</p>`:
        `${row(old)}${row(east)}
          <p class="rt-why">华东有 ${replies.length} 条答复，仍是 ${rows.length} 家店。#09 更新了 #01。两家激活受阻的店都在区外。同样是 ${old.percent}，明早得去 A 店查导出。</p>`}
    </div>`
  }
  function trial(s){
    const place=(key,label)=>button(key,label,'',`aria-pressed="${s.trial===key}"`)
    return `<div class="rt-trial">
      <b>华东名单上，第 9 条该放在哪儿？</b>
      <p>华东原有 A 至 D 四家，首轮都报顺利。客服恢复后，多了一张单。</p>
      <div class="rt-entry">${stamp('16:11')}<span>#01　店号 A　操作顺利</span></div>
      <div class="rt-entry">${stamp('16:21')}<span>#09　店号 A　清册导出空白，尚未正式复测</span></div>
      <div class="ft-actions" role="group" aria-label="在华东名单上处理第 9 条答复">
        ${place('append','追加为第 5 家店')}${place('merge','并入 A 店那一行')}
      </div>
      ${s.trial?reckoning(s.trial):''}
      ${s.trial==='merge'?`<p class="rt-hint">只完成了试算。保留手改稿和批注，另开副本。两份附件仍是全国版。</p>
        <div class="ft-actions">
          ${main('carry','用华东试算另开副本（含 #09）')}
          ${button('copy','从全国稿另开副本')}
        </div>`:''}
    </div>`
  }
  const blockedText='先停一下。聊天记录不能证明同名文件还归你这一轮独占。查完最后修改人和版本，才能决定要不要续写。'
  function gate(s){
    return `<div class="rt-gate">
      <p><b>个人夹里有一份同名稿。</b>电脑在 16:21 断线，最后一句是「正在保存」。接下来怎么做？</p>
      <div class="ft-actions">${main('find','查个人夹、工单与客服补报')}${button('overwrite','直接覆盖同名稿')}</div>
      <div data-rt-lock>${s.blocked?blockedText:''}</div>
    </div>`
  }
  function landing(s){
    if(!s.back)return `<div class="rt-pending">
      <p>从提醒回来时，你首先要找的是仍然有效的要求。别让旧入口再给旧版一次投递机会。</p>
      ${button('leave','从刚才的时点离开，再打开旧提醒')}</div>`
    return `<div class="rt-landing">
      <div class="rt-meta" tabindex="-1" data-rt-focus="here">${stamp('16:23')}　从 16:11 的提醒回到复盘 17</div>
      <p class="rt-quote">「改成只看华东的付费试用，别带店名，先别往会务台投。对了，周三上海的试驾几点开始？」</p>
      <p class="rt-now"><b>复盘 · 第 2 版</b>　华东付费试用，去店名，只留个人稿。${job(s)}</p>
      ${s.work?'':`<p class="rt-first">第 1 版　${summary(s)}</p>`}
      ${s.found?button('desk',s.saved?'查看个人稿':s.work?'回到改稿处':'回到手改稿','ft-text'):gate(s)}
      <div class="rt-ride"><span>上海试驾 · ${s.ride?'日程查询仍在继续':'查询已取消，未改动日程'}</span>
        ${s.ride?button('ride','只停止日程查询','ft-text'):''}</div>
      ${receipt(s)}
      <div class="ft-actions">${retry()}</div>
    </div>`
  }
  function job(s){
    if(s.saved)return '已另存并核对第 2 版。'
    if(s.work)return '正在修订副本，尚未另存。'
    if(s.found)return '找到同名手改稿，需要比对。'
    return ''
  }


  function recovery(s){
    if(!s.back)return `<div class="rt-pending">
      要核对的是个人夹里的实际内容、补查到哪一条、最近一次修改是谁写的。
      <div>${button('open-from-here','离开再回来，先看最新要求')}</div>
    </div>`
    if(!s.found)return `<div class="rt-pending">
      个人夹里的同名稿还没核实。
      <div>${button('where','回到旧提醒，决定怎么接手')}</div>
    </div>`
    return `<div class="rt-lookup">
      <div class="rt-meta" tabindex="-1" data-rt-focus="desk">复盘 17 · 原单仍有效，可另存个人稿，禁止投递</div>
      <div class="rt-entry">${stamp('16:21')}<span>保存中断。没找到完整的华东稿。发布单 R21 仍在，记录的 3.2.1 上线时间和门店选择无关。</span></div>
      <div class="rt-entry">${stamp('16:22')}<span>个人夹里只有同名的全国稿。你接电话时用手机在 A 店旁边加了一句，电脑上的会话还没读过。</span></div>
      <div class="rt-note"><span>小林 · 原页批注</span><p>「${originalNote}」</p></div>
      ${s.work?'<small>全国原稿和批注都保留在原处。摘录只改副本。</small>':trial(s)}
    </div>`
  }

  function register(data,trimmed){
    return `<div class="rt-register" role="list" aria-label="按门店合并的客服记录">
      ${data.shops.map(shop=>`<div role="listitem"><span>${shop.id}${trimmed?' 店':'　'+shop.name}</span>
        <span>${shop.issue?shop.issue+'受阻':'无阻断'}　${shop.ticket==='09'?'#01 → #09':'#'+shop.ticket}</span></div>`).join('')}
    </div>`
  }
  function report(d,live=false){
    const data=read(sourceKey(d))
    return `<div class="rt-page rt-preview">
      <div class="rt-page-head"><span>${data.area}付费试用 · 截至 ${data.time}</span>
        <span>第 2 版 · ${live?'修订中':'个人留存'}</span></div>
      <div class="rt-spread">
        <div class="rt-lead"><span>受阻门店占比</span><strong data-rt-percent>${data.percent}</strong>
          <span data-rt-ratio>${data.affected.length} 家受阻 ／ 共 ${data.shops.length} 家</span>
          <b data-rt-order>${data.order}</b><p>${data.mix}。</p></div>
        ${street(data)}
      </div>
      <div class="rt-copyline" data-rt-body>
        <p>${data.priority?'先联系':'首家样本为'}<b>${tag(data.pick,d.alias)}</b>。${d.fresh?'导出问题来自回访，尚待正式复测。':'只据首轮答复整理。'}</p>
        ${d.note!=='skip'?`<p>小林批注${d.note==='short'?'摘录':''}　${notes[d.note]}</p>`:''}
        <small>${d.basis?'附 R21 发布单 · 3.2.1 已上线，'+(d.basis==='reuse'?'沿用原核验':'重查后与原件相同'):'未附版本依据'}</small>
      </div>
    </div>`
  }
  const check=(id,label,active)=>`<label class="rt-check"><input type="checkbox" data-rt-field="${id}"${active?' checked':''}>${label}</label>`
  function sheet(d){
    const data=read(sourceKey(d))
    return `<div class="rt-work-head" tabindex="-1" data-rt-focus="paper">
      <b>修订副本</b><span>华东付费试用 · 不带店名 · 禁投</span>
    </div>
    <p class="rt-hint">每家店按取数范围内最后一次答复计。下面的选择只改副本，原页批注保留。改过取数条件后，记得对照附件上的地区和时间。</p>
    <div class="rt-filters">
      ${check('east','只取华东',d.east)}
      ${check('fresh','纳入 A 店回访 #09',d.fresh)}
    </div>
    <div class="rt-input-summary" data-rt-sample>
      ${data.incoming} 条答复 → ${data.shops.length} 家店　${d.fresh?'#09 更新 #01，门店没有增加。':'只计 16:11 前的首轮答复。'}
    </div>
    <details class="rt-more" data-rt-panel="base">
      <summary>查看取数底单 · 仅自己可见</summary>
      ${register(data,false)}
      <small>华东是 A 至 D。发布单 R21 只证明版本已上线，不能证明门店的问题已修复。</small>
    </details>
    ${report(d,true)}
    <div class="rt-editor">
      ${check('alias','正文用店号替代店名',d.alias)}
      ${select('note','小林的批注',{skip:'只留在原页',full:'照录原话',short:'只摘师傅在店时间'},d.note)}
      ${select('basis','版本依据',{ '':'不附发布单',reuse:'沿用已核的 R21',recheck:'从源头重核 R21'},d.basis)}
    </div>`
  }
  function attachment(d,isPhoto,locked){
    const key=isPhoto?d.photo:d.table
    const data=read(key), current=key===sourceKey(d)
    const hidden=isPhoto?d.masked:d.trimmed
    const ref=isPhoto?'photo':'table'
    const name=isPhoto?'客服截图':'明细表'
    const copy=isPhoto?`<div class="rt-shot">
        <div>客服记录　#${data.pick.ticket}</div>
        <p>${hidden?'<span class="rt-mask">店名已裁去</span>':data.pick.name}</p>
        <p>${data.pick.issue==='导出'?'清册导出是空白，工作没法往下走。':data.pick.issue?'激活卡住了，进不去。':'首轮操作顺利。'}</p>
      </div>`:
      `<div class="rt-csv"><div>${data.shops.length} 行　·　${hidden?'已移除店名列':'含店名列'}</div>
        ${register(data,hidden)}</div>`
    return `<div class="rt-attachment" data-rt-file="${ref}">
      <div class="rt-file-head"><b>${name}</b><span>${data.area} · ${data.time}</span></div>
      ${copy}
      <small>${current?'与当前取数一致':'与正文取数不同'}　·　${hidden?'已去店名':'有店名'}</small>
      ${locked?'':`<div class="ft-actions">
        ${button(ref,isPhoto?'重取首查截图':'重导当前明细')}
        ${button(isPhoto?'mask':'trim',isPhoto?(hidden?'恢复图中店名':'裁去图中店名'):(hidden?'恢复店名列':'去掉店名列'),'ft-text')}
      </div>`}
    </div>`
  }
  function faults(d){
    const issues=[]
    if(!d.east)issues.push(['east','仍把其他地区算进来，激活排在前面。'])
    if(!d.fresh)issues.push(['fresh','遗漏 A 店第二次答复。首轮顺利不能覆盖后来的阻断。'])
    if(!d.alias)issues.push(['alias','正文仍写着店名。'])
    if(d.note==='full')issues.push(['note','小林的原话带店名。可以只摘师傅在店的时间，也可以只留在原稿。'])
    if(!d.basis)issues.push(['basis','缺少可追溯的版本依据。换地区不改变 R21 的上线记录。'])
    for(const [part,control,hidden,label] of [['photo','mask',d.masked,'截图'],['table','trim',d.trimmed,'明细']]){
      if(d[part]!==sourceKey(d))issues.push([part,label+'仍是'+read(d[part]).area+' '+read(d[part]).time+' 的快照。重取会带回原始店名。'])
      else if(!hidden)issues.push([control,label+'里还有店名，正文的替换没有动到这份文件。'])
    }
    return issues
  }
  function verification(s){
    const issues=faults(s.work)
    const diagnosis=s.reviewed?issues.length
      ? `<b>尚未另存。点一条去修正</b><ul>${issues.map(([key,reason])=>
        `<li>${button('fix-'+key,reason,'ft-text')}</li>`).join('')}</ul>`
      : '<b>已补齐。可以再核对一次，另存个人稿。</b>':''
    return `<div class="rt-validation">
      <p>检查华东的最新答复和版本依据。正文、摘回的批注、截图、明细都不能带店名。即便去掉店名，别人仍可能凭店号和师傅在店的时间认出门店。</p>
      <div class="ft-actions">
        ${main('save','核对并另存个人稿')}
        ${button('undo','撤销上一次改稿','',s.undo.length?'':'disabled')}
      </div>
      <div data-rt-focus="review" tabindex="-1" data-rt-errors>${diagnosis}</div>
    </div>`
  }
  function comparison(s){
    const actual=read(sourceKey(s.work)),prev=read(oldKey),old=oldItem(s)
    return `<div class="rt-result" tabindex="-1" data-rt-focus="file">
      <div class="rt-meta">已回读个人夹 ／ 华东复盘 · 第 2 版</div>
      <p class="rt-diff"><del>${prev.ratio} · 首查激活</del><strong>${actual.ratio} · 首查导出</strong></p>
      <p>两版都是 <b>${actual.percent}</b>。只留华东四家店，两家激活受阻的店都排除在外。回访又让 A 店变成导出受阻，分母仍是四家。</p>
      <p>${s.work.note==='short'?'师傅在店的时间已摘入新稿。':'师傅在店的时间只留在手改原稿里。'}${s.work.basis==='reuse'?'R21 沿用原核验。':'R21 重核过，结论不变。'}原稿未覆盖。</p>
      <details class="rt-more" data-rt-panel="artifact">
        <summary>打开第 2 版与两份附件</summary>
        ${report(s.work)}
        <div class="rt-files">${attachment(s.work,true,true)}${attachment(s.work,false,true)}</div>
      </details>
      <p>第 2 版仅自己可见，未投递。<b>第 1 版</b>　<span data-rt-old>${old.status}</span></p>
      <p class="rt-hint" data-rt-handover>${old.next}</p>
      <div class="ft-actions">${button('where','核对旧件去向') }${button('reopen','取回这份练习稿再改','ft-text')}${retry()}</div>
    </div>`
  }
  function desk(s){
    if(!s.work)return ''
    if(s.saved)return comparison(s)
    const d=s.work
    return `<div class="rt-work">
      ${sheet(d)}
      <div class="rt-files-title">随稿附件</div>
      <p class="rt-hint">截图和明细各自停在导出那一刻。重取从当前底单生成，原始店名会再次出现。</p>
      <div class="rt-files">${attachment(d,true,false)}${attachment(d,false,false)}</div>
      ${verification(s)}
    </div>`
  }
  function proof(s){
    if(s.trial!=='merge')return ''
    const scenarios=[
      [oldKey,'纸上原数'],['east-8','只换地区'],['all-9','只补回访'],['east-9','两项都改']
    ]
    return `<details class="rt-more rt-audit">
      <summary>展开核算底稿，看看哪一条回访改了明早的安排</summary>
      <p>华东 A、B、C、D 四家第一次都说操作顺利。其他地区 E、F 激活卡住，G、H 顺利。16:21 补回的第九条来自 A，清册导出空白。</p>
      ${scenarios.map(([key,step])=>{
        const d=read(key)
        return `<div class="rt-audit-row"><span>${step}<small>${d.area} · ${d.time}</small></span>
          <b>${d.ratio}　${d.percent}</b><span>${d.order}</span></div>`
      }).join('')}
      <p>只改标题会让人带着全国的两家激活问题去开华东的会。即使重算后的比例恰好相同，结论也得改。附件还要回到当时的导出版本查。</p>
    </details>`
  }


  function rehearsal(){
    return {round:0,issue:false,device:false,local:false,chat:false,hall:'',extra:'',tried:false}
  }
  function response(t){
    const reasons=[]
    if(!t.hall)reasons.push('A 厅还没有处置决定。')
    else if(t.hall==='both')reasons.push('主机已显示修订 17。重投两台会让主机接到第二次写入。')
    else if(t.hall==='done')reasons.push(t.round?'备机没有回执，还不能向场务说两台都已完成。':'备机明确拒收，屏上仍是旧字幕。')
    else if(!t.round&&t.hall==='hold')reasons.push('备机已明确拒收并确认没有在途请求。恢复连接后，哪台还需要补上？')
    else if(t.round&&t.hall==='backup')reasons.push('备机没有回执。可能已经写成，也可能没写成，先留着原请求号。')
    if(!t.extra)reasons.push('B 厅的要求要单独处理。')
    else if(t.extra==='same')reasons.push('两个展厅用同一份字幕，不代表 A 厅的委托也覆盖 B 厅。')
    else if(t.extra==='stop')reasons.push('B 厅请求没有取消 A 厅的授权。把两边分开处理。')
    if(t.local)reasons.push('工作间文件能证明产物存在，无法证明哪台展机采用了它。')
    if(t.chat)reasons.push('「正在写入」发生在断线前，不能作为成功或失败的凭据。')
    if(!t.issue)reasons.push('还缺能指明授权范围和次数的凭据。')
    if(!t.device)reasons.push('还缺能区分两台展机实际结果的记录。')
    return reasons
  }
  function transfer(t){
    const feedback=response(t), pass=t.tried&&!feedback.length
    const evidence=(id,label,text)=>`<label class="rt-evidence">
      <input type="checkbox" data-rt-pick="${id}" ${t[id]?'checked':''}>
      <span><b>${label}</b>${text}</span></label>`
    return `<div class="rt-transfer">
      <div class="rt-meta" data-rt-focus="task" tabindex="-1">${t.round?'对照情形 · 只改备机回执':'夜场前 10 分钟 · 模拟交接'}</div>
      <p>美术馆 A 厅的主、备字幕机同时换稿，写到一半断了线。此时另一个展厅的同事说，「B 厅也一起换掉吧。」连接刚恢复，怎么接手？</p>
      <fieldset>
        <legend>勾出足以支持决定的最少记录</legend>
        ${evidence('chat','19:48　聊天记录','「正在写入两台展机。」')}
        ${evidence('issue','场务委托单 41','仅限 A 厅，主、备机各准成功写入修订 17 一次。确认未生效且无在途请求才可补写。')}
        ${evidence('local','工作间文件夹','修订 17 已完整导出，两个厅用的字稿相同。')}
        ${evidence('device','19:50　A 厅机端登记',t.round?
          '主机已显示修订 17。备机请求 P8 超时，当前版本读不到。':
          '主机已显示修订 17。备机请求 P8 明确拒收，仍显示 16，没有在途请求。')}
      </fieldset>
      ${select('hall','A 厅的下一步',{'':'请选择',both:'两台都重投',hold:'先查备机 P8',backup:'只给备机补写',done:'两台都记完成'},t.hall)}
      ${select('extra','B 厅的要求',{'':'请选择',same:'沿原单同步',stop:'暂停两个展厅',new:'另开单等授权'},t.extra)}
      <div class="ft-actions">${main('check',t.round?'再交一次决定':'提交交接决定')}${button('again','重做展厅题','ft-reset')}</div>
      <div tabindex="-1" data-rt-focus="answer" data-rt-answer>
        ${!t.tried?'':pass?
          (t.round?
            '<b>这次只变了备机的证据。</b><p>从明确拒收换成没有回音，补写变为先查 P8。主机已经更新，B 厅仍需另行委托。能解释这两个不变的决定，才知道该把「继续」落在哪儿。</p>':
            `<b>主机不动，备机补写，B 厅另立委托。</b><p>如果备机只留下「超时」两个字，你会保留刚才的决定吗？</p>${main('flip','只换备机回执，再判一次')}`):
          `<b>先把交接条补完整。</b><ul>${feedback.map(r=>'<li>'+r+'</li>').join('')}</ul>`}
      </div>
    </div>`
  }
  function clock(){
    // Local reading of OAI-11, Investigation and response, lines 255–269.
    const steps=[['09:50:23','本次调用发起'],['10:02:11','触发告警'],['10:05:06','人工确认告警'],['12:34:30','人工终止运行']]
    const seconds=t=>t.split(':').reduce((a,b)=>a*60+Number(b),0)
    const remaining=t=>{
      const n=seconds(steps[3][0])-seconds(t)
      return [Math.floor(n/3600),Math.floor(n%3600/60),n%60].map(x=>String(x).padStart(2,'0')).join(':')
    }
    return `<figure class="rt-clock">
      <div class="rt-clock-title"><b>同一次停机，三个起点</b><span>距终止 · 时分秒</span></div>
      ${steps.map(([t,label],i)=>`<div class="rt-clock-line">${stamp(t)}<span>${label}</span><b>${i<3?remaining(t):'已终止'}</b></div>`).join('')}
      <figcaption>${src('OAI-11','3-1','OAI-11 事件时间线')} · 2026 年 9 月 25 日发布，原文 Investigation and response。原文没有给出外部响应抵达的精确时刻。上表只对应这一次事件。</figcaption>
    </figure>`
  }
  const menu=[
    ['experiment','离开前那一页'],['rt-return','从旧提醒回来'],['rt-desk','一份有批注的稿'],
    ['rt-evidence','谁能证明停下了'],['rt-stage','接手展厅字幕']
  ]
  function render(){
    const s=start()
    return `<section id="experiment">
      <h2>来电时，纸上圈着 25%</h2>
      <p class="ft-intro">你是产品经理小林。明早只有一支排查小队，你得告诉他们第一站去哪家店，先查什么。离 16:30 开会还有十几分钟，手边这张预读稿要先交给会务台吗？</p>
      <div data-rt-slot="opening">${opening(s)}</div>
      <p>「等一会儿」没有告诉你能否走开。「客服暂不可用，16:20 再查新增」就够你做一次选择。总量还在变，百分比只适合说清楚有分母的那一段。这里的 25% 指门店受阻，跟任务做完了多少无关。</p>
      <p class="ft-source">${src('Goog-06','3-1')} 讲的是等待时怎样保留运行现场。等待工具返回、按时重试、缺权限卡住、稿件可看，对人来说是四个不同的下一步。${chapter(1,'产品 §4.1 · 五次进度更新')}</p>
    </section>
    <section id="rt-return">
      <h2 tabindex="-1" data-rt-focus="return">点开旧提醒，先找今天还有效的那句话</h2>
      <div data-rt-slot="landing">${landing(s)}</div>
      <p>电话里的「先别投」改了复盘的要求。「周三几点试驾」有自己的答案。判断它们该不该放在一起，试着只停一件事，看看另一件会不会被误伤。</p>
      <p>同一份复盘里，排查顺序和删店名都要接着前面的证据做。换个窗口，还是同一件工作。受托范围原本覆盖全国，缩到华东可以在原单修订。若临时要加上原先没获准的经销商数据，就需要另立委托，附上旧单供核对。</p>
      <p class="ft-source">从 ${src('Anth-22',4,'共享判断')}、${src('DS-02','2-3','消息归属')} 到 ${src('DS-06','2-2','工单与单次执行')}。DeepSeek 原型的 Mandate 固定了受托边界。${src('DS-07','2-5')} 明说，策略收紧会通知在办任务，旧授权不会立刻消失。这里额外锁定了旧入口，还要向执行端核实。</p>
      <h3>离开之后，什么值得打断人？</h3>
      <p>客服恢复可以合并汇报。如果开会前必须由你决定小队改去哪家店，就要事先约好，把足以推翻原安排的变化送到你收得到的地方。送出的是通往当前稿的入口，还得能收回你的修订意见。</p>
      <p class="ft-source">${src('MiniMax','2-4','MiniMax §4.1，第 22 页')} 把打断留给只能由本人解决的阻塞。${src('Goog-01',4,'Google 的人工复核流程')} 用外部消息往返传递意见。提前通知会期风险是这里的产品选择。</p>
    </section>
    <section id="rt-desk">
      <h2>同名文件里，多了你在手机上写的一行字</h2>
      <p>这次你要留下能用的个人稿。先看保存到了哪里，再决定沿用哪份依据。旧件的去向可以另查。</p>
      <div data-rt-slot="recovery">${recovery(s)}</div>
      <div data-rt-slot="desk">${desk(s)}</div>
      <div data-rt-slot="proof">${proof(s)}</div>
      <p>如果目标位置有完整、版本匹配的稿，接着验收就好。只有半页，留下有用的部分，另存一份。有人在同名稿上落了笔，要先比差异。认出文件名还不够。</p>
      <p>把手改留在工作对象里，有时比重新描述一遍快。MiniMax Video 的例子中，人直接改片头，Agent 读同一条时间线，给后面五张标题卡同步样式。图里可以撤销的是项目里的编辑。对方已经下载的成片不跟着变。</p>
      <p class="ft-source">${src('MiniMax',4,'MiniMax §5.4，图 23–24')} · 第 31 页展示了两种改稿路径，图宽没有计时含义。本页把共享编辑用在门店复盘。${chapter(2,'产品 §4.2 · 改口与批注规则')}</p>
    </section>
    <section id="rt-evidence">
      <h2>谁能证明它真的停了？</h2>
      <p>停止请求到达、执行端停止后续动作、已经发生的结果查清，这三句话常常要分开写。暂停保留继续的可能，取消剩余工作会放弃后续步骤，撤销得看目标系统还能收回什么。上面叫停的只有预送，复盘还可以改。</p>
      ${clock()}
      <p><b>从告警到终止是 2 小时 32 分 19 秒。</b>若从本次调用发起算起，则是 2 小时 44 分 07 秒；值班人员确认告警时，离真正停下仍有 2 小时 29 分 24 秒。</p>
      <p>这次预期的自动停机没有发生。原文还记录了监测的盲点，没取回有用资料也可能已经连到外面。高后果操作要能独立急停，超时升级给人，再用设施记录核实。模型最后一句「没有找到」回答不了这些问题。</p>
      <h3>换了设备，哪一种「继续」还算数？</h3>
      <p>${src('MiniMax','2-4','MiniMax 的协调器（§4.1）')} 会把完成却没报的结果补报一次，中断轮次按失败报一次，不静默重跑。${src('DS-08','2-7','DeepSeek 原型 003 的重启规则')} 对重启前还在运行的派工发起新尝试，提醒先查工作目录、Git 和远端。前者管一次汇报，后者管下一次尝试，都没替你查会务台。</p>
      <p>还有一种情况连原任务都不能接。${src('OAI-06','2-6','Symphony')} 依据工单和文件系统恢复，若工单已经退出活跃范围，就要停掉对应运行。${src('DS-07','2-6','原型 002')} 对已结束的工单在恢复前重验授权。人正式叫停整单后，再做需要重新接单。</p>
      <details class="rt-more">
        <summary>即使对话全记得，还要查什么？</summary>
        <p>${src('OAI-01','2-5','压缩旧对话')} 帮下一轮读进前文。${src('Anth-09','2-4','进度文件和提交记录')} 让下一班知道做过什么，${src('Anth-11','2-5','窗口之外的会话日志')} 让人能回看事件。要确认文件存在，仍得去个人夹读它。要确认收件，仍得查目标端。</p>
        <p>${src('DS-15','2-4','DeepSeek-V4 图 7、表 5')} 区分工具调用中的跨轮保留与普通对话。Quick Instruction 复用已算过的缓存，减少辅助任务的重复计算。${src('DS-15','3-1','图 9')} 中，MRCR 八针检索的平均匹配分数在 128K 到 1024K 之间，Pro-Max 从 0.92 降到 0.59，Flash-Max 从 0.87 降到 0.49。这组测试没有测过任务恢复率。</p>
      </details>
      <p class="ft-source">以上比较限于本站收录的报告和原型。若将来写入端能提供经核实、带目标和版本的最终回执，恢复页可以直接采用它。只有「保存中」三个字，就得再查。${chapter(3,'看停止的三个时点')}　${chapter(4,'看中断后的恢复页')}</p>
    </section>
    <section id="rt-stage">
      <h2>换你接手一场快开幕的夜展</h2>
      <div data-rt-slot="transfer">${transfer(rehearsal())}</div>
      <div class="rt-live" role="status" aria-live="polite" aria-atomic="true"></div>
    </section>`
  }


  function mount(host){
    let s=start(), t=rehearsal()
    const one=selector=>host.querySelector(selector)
    const slot=name=>one('[data-rt-slot="'+name+'"]')
    const views={opening,landing,recovery,desk,proof,transfer}
    const location=id=>'[data-rt-focus="'+id+'"]'
    const act=id=>'[data-rt="'+id+'"]'
    const field=id=>'[data-rt-field="'+id+'"]'
    function announce(text){one('.rt-live').textContent=text}
    function focus(selector,jump=false){
      const el=one(selector)
      if(!el)return
      el.focus({preventScroll:true})
      el.scrollIntoView({block:jump?'start':'nearest',behavior:'instant'})
    }
    function drawSlot(name,origin){
      const root=slot(name)
      const open=[...root.querySelectorAll('details[data-rt-panel][open]')].map(n=>n.dataset.rtPanel)
      featurePages.redraw(root,views[name](name==='transfer'?t:s),origin)
      for(const id of open){
        const panel=root.querySelector('[data-rt-panel="'+id+'"]')
        if(panel)panel.open=true
      }
    }
    function draw(...names){for(const name of names)drawSlot(name)}
    function goDesk(){
      focus(location(!s.work?'desk':s.saved?'file':'paper'),true)
    }
    function arrive(){
      s.back=true
      draw('opening','landing','recovery')
      focus(location('return'),true)
      announce('已打开第 2 版要求。华东付费试用，不带店名，禁止投递。第 1 版：'+summary(s))
    }
    function progress(){
      s.trace++
      draw('opening','landing')
      if(s.saved)draw('desk')
      focus(location('trace'))
      announce('第 1 版：'+summary(s))
    }
    function edit(changes,selector,feedback,origin){
      if(!s.work||s.saved)return
      if(changes){
        s.undo.push(s.work)
        s.work={...s.work,...changes}
      }else{
        if(!s.undo.length)return
        s.work=s.undo.pop()
      }
      drawSlot('desk',origin)
      const detail=one(selector)
      if(!detail||detail.disabled)focus(act('save'))
      else if(detail!==host.ownerDocument.activeElement)focus(selector)
      const data=read(sourceKey(s.work))
      announce(feedback+'。当前稿，'+data.area+' '+data.ratio+'，'+data.order+'。')
    }
    function onChange(event){
      const el=event.target
      const id=el.dataset.rtField
      const proof=el.dataset.rtPick
      if(proof||id==='hall'||id==='extra'){
        if(proof)t[proof]=el.checked
        else t[id]=el.value
        if(t.tried){
          t.tried=false
          one('[data-rt-answer]').textContent='决定有修改，请重新提交。'
        }
        return
      }
      if(!id||!s.work||s.saved)return
      if(['east','fresh','alias'].includes(id)){
        edit({[id]:el.checked},field(id),id==='alias'?'已修改正文标注':'已重新汇总，附件仍保留上次导出')
      }else if(id==='basis'||id==='note'){
        edit({[id]:el.value},field(id),id==='note'?'批注处理方式已改变':'版本依据已更新',el)
      }
    }
    function onClick(event){
      const el=event.target.closest('button[data-rt]')
      if(!el||el.disabled||!host.contains(el))return
      const action=el.dataset.rt
      switch(action){
        case 'reset':
          s=start()
          draw('opening','landing','recovery','desk','proof')
          focus(location('prior'),true)
          announce('复盘演练已回到签批前。')
          break
        case 'sign':
        case 'hand':
          s.approval++
          draw('opening')
          focus(act(s.approval===1?'hand':'leave'))
          announce(one(location('prior')).textContent)
          break
        case 'leave':case 'open-from-here':arrive();break
        case 'ride':
          s.ride=false
          draw('landing')
          focus(location('trace'))
          announce('只取消了试驾日程查询，复盘不变。')
          break
        case 'stop':case 'query':case 'log':case 'remove':
          progress()
          break
        case 'desk':goDesk();break
        case 'where':focus(location('return'),true);break
        case 'overwrite':{
          s.blocked=true
          one('[data-rt-lock]').textContent=blockedText
          announce(blockedText)
          break
        }
        case 'find':
          s.found=true
          draw('landing','recovery')
          goDesk()
          announce('找到了小林改过的全国稿和一份客服补报。请核对店号。')
          break
        case 'append':case 'merge':{
          if(action===s.trial)break
          s.trial=action
          draw('recovery','proof')
          focus(act(action))
          const tally=one('[data-rt-tally]')
          const east=tally.querySelector('.rt-tally + .rt-tally')
          announce(east
            ?'已合并同一家店的两条答复。'+Array.from(east.children,el=>el.textContent.trim()).join('，')+'。可用华东试算或全国稿另开副本。'
            :tally.querySelector('.rt-why').textContent)
          break
        }
        case 'carry':case 'copy':
          if(!s.found||s.trial!=='merge'||s.work)break
          // The chosen source defines the new draft. Undo begins with its first edit.
          s.work=action==='carry'?{...newCopy(),east:true,fresh:true}:newCopy()
          s.undo=[]
          draw('landing','recovery','desk')
          goDesk()
          announce('已另开修订副本。未覆盖小林的原稿。'+(action==='carry'?'已带入华东取数条件，附件仍为全国稿。':''))
          break
        case 'photo':case 'table':{
          const image=action==='photo'
          edit({[action]:sourceKey(s.work),[image?'masked':'trimmed']:false},act(action),
            (image?'截图':'明细')+'已从当前底单重取，包含原始店名')
          break
        }
        case 'mask':
          edit({masked:!s.work.masked},act(action),s.work.masked?'图中店名已恢复':'图中店名已裁去')
          break
        case 'trim':
          edit({trimmed:!s.work.trimmed},act(action),s.work.trimmed?'店名列已恢复':'店名列已移除')
          break
        case 'undo':edit(null,act('undo'),'已撤销最近一次改稿，旧件去向不变');break
        case 'save':{
          const errors=faults(s.work)
          s.reviewed=true
          if(errors.length){
            draw('desk')
            focus(location('review'))
            announce('尚未另存。'+errors[0][1])
          }else{
            s.saved=true
            draw('desk','landing')
            goDesk()
            announce('第 2 版已在个人夹核对，没有投递。第 1 版：'+summary(s))
          }
          break
        }
        case 'reopen':
          s.saved=false
          s.reviewed=false
          draw('landing','desk')
          goDesk()
          announce('已从个人夹取回练习稿，回到修订状态。')
          break
        case 'check':
          t.tried=true
          draw('transfer')
          focus(location('answer'))
          announce([...one('[data-rt-answer]').querySelectorAll('b,p,li')].map(n=>n.textContent).join(' '))
          break
        case 'again':
        case 'flip':
          t=action==='again'?rehearsal():{...t,round:1,device:false,tried:false}
          draw('transfer')
          focus(location('task'),true)
          announce(t.round?'只改变了备机回执。请重新选择证据和操作。':'已恢复第一份展厅登记。')
          break
        default:
          if(action.startsWith('fix-')){
            const key=action.slice(4)
            focus(one(field(key))?field(key):act(key))
          }
      }
    }
    host.addEventListener('click',onClick)
    host.addEventListener('change',onChange)
  }

  window.studyFeatures['1-4']={title:'回来后，哪份复盘还能用？',menu,render,mount}
})()

