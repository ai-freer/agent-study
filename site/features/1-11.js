;(()=>{
  'use strict'
  const menu=[
    ['experiment','先裁一把壶'],['kj-trial','少问几次'],['kj-old','旧规的来历'],
    ['kj-store','客人能看到吗'],['kj-dawn','观鸟队的日历']
  ]
  const controls=(...items)=>'<div class="ft-actions kj-controls">'+items.join('')+'</div>'
  const button=(key,label,cls='',attrs='')=>`<button type="button" data-kj="${key}" class="${cls}" ${attrs}>${label}</button>`
  const act=(key,label)=>button(key,label,'ft-primary')
  const choose=(key,label,sel,cls='')=>button(key,label,cls,'aria-pressed="'+sel+'"')
  const group=(label,content)=>`<fieldset class="kj-group"><legend>${label}</legend>${content}</fieldset>`
  const info=body=>'<p class="kj-small">'+body+'</p>'
  const details=(key,title,body)=>`<details data-kj-fold="${key}"><summary>${title}</summary>${body}</details>`
  const lead=(id,title,p)=>`<div class="kj-report"><strong data-kj-head="result" tabindex="-1" aria-describedby="kj-${id}-why">${title}</strong><div id="kj-${id}-why">${p}</div></div>`
  const shell=(id,body)=>`<div class="kj-unit" data-kj-unit="${id}">${body}</div>`
  const undo=(id,label,can)=>controls(button(id+'-undo','退回一步','ft-text',can?'':'disabled'),button(id+'-reset',label,'ft-reset'))
  const book=(name,log)=>log.length?details('history',name+' · '+log.length+' 次',
    '<ol class="kj-ledger" reversed>'+[...log].reverse().map(t=>'<li>'+t+'</li>').join('')+'</ol>'):''
  const cite=(...items)=>'<p class="ft-source kj-cite">'+items.map(([path,text])=>'<a href="#'+path+'">'+text+'</a>').join(' ')+'</p>'
  const src=(id,title)=>['source/'+id,title]
  const here=(id,title)=>['learn/1/11/'+id,title]

  // Each record describes one fictional 360 × 180 photograph. Model offsets are inputs.
  const photos=[
    ['满月','one',180,  0,  4],
    ['秋白','one',147,  9, -5],
    ['飞泉','one',195,-19,-10],
    ['木叶','one',191, -5,  2],
    ['春晓','one',141, 10,  0],
    ['晚山','one',160, 18,  6],
    ['石青','pair',172, 34, 26],
    ['茶烟','pair',150, 21, 10],
    ['清晨','shade',194,-24,-18]
  ].map(([name,scene,mid,old,fresh])=>({name,scene,mid,old,fresh}))
  const backgrounds={one:'顺光单壶',pair:'壶旁有杯',shade:'逆光单壶'}
  const models={old:{name:'旧模型',wait:4,fee:4},fresh:{name:'新模型',wait:3,fee:6}}
  const cut=(photo,left,width=180)=>({
    l:left,r:left+width,spout:Math.max(0,left-(photo.mid-80)),handle:Math.max(0,(photo.mid+80)-(left+width))
  })
  const bad=f=>!!(f.spout||f.handle)
  const defects=f=>[f.spout&&'壶嘴少了 '+f.spout+' 像素',f.handle&&'壶把少了 '+f.handle+' 像素'].filter(Boolean).join('，')||'两端都在'
  const extent=(p,f)=>'壶的两端在 '+(p.mid-80)+' 和 '+(p.mid+80)+'，取景框从 '+f.l+' 到 '+f.r+'。'
  function take(p,m,ask){
    const offset=ask?0:p[m],f=cut(p,p.mid-90+offset)
    const fix=Number(bad(f)),human=(ask?8:0)+12*fix
    const wait=models[m].wait,units=models[m].fee
    return {p,m,f,ask,fix,human,first:wait+(ask?8:0),time:human+(1+fix)*wait,fee:(1+fix)*units}
  }
  // The left edge of the spout and right edge of the handle are 160 pixels apart.
  function illustration(p){
    const x=p.mid-80
    return `<rect x="0" y="0" width="360" height="180" class="kj-paper"/>
      <g class="kj-ground"><path d="M0 107H360M0 152H360M8 163H74M240 171H320"/>
        <path d="M26 12L26 107M35 12L35 107M35 46H83M35 54H67"/>
      </g>
      ${p.scene==='shade'?'<path class="kj-backlight" d="M90 0L232 180M97 0L239 180M159 0L301 180M166 0L308 180M228 0L360 167M235 0L360 158"/>':''}
      <g transform="translate(${x} 0)" class="kj-clay">
        <ellipse cx="88" cy="142" rx="89" ry="7" class="kj-shadow"/>
        <path d="M110 78C132 56 160 59 160 82C160 100 146 118 117 121L115 111C137 106 149 95 149 82C149 70 133 70 117 89Z" class="kj-pot"/>
        <path d="M47 113C18 110 23 77 0 67L0 62Q14 61 22 66C30 79 35 87 52 88Z" class="kj-pot"/>
        <path d="M0 62Q9 68 22 66M5 66Q13 70 18 69M137 68Q151 64 156 79"/>
        <path d="M58 130H112L108 141Q83 146 62 141Z" class="kj-pot"/>
        <path d="M58 61Q66 51 109 59Q147 87 128 120C116 141 55 143 41 121Q19 89 58 61Z" class="kj-pot"/>
        <path d="M44 114Q73 127 122 117M47 121Q80 133 124 121M57 71Q75 78 113 71M44 84Q41 91 42 99"/>
        <path d="M46 63Q45 59 55 57Q66 48 83 47Q105 48 115 57Q128 61 120 65Q80 73 46 63Z" class="kj-pot"/>
        <path d="M80 47L78 41Q74 33 84 32Q93 32 91 40L88 47Z" class="kj-pot"/>
        <path d="M53 59Q81 65 116 59M50 62Q90 67 119 62M69 114Q73 100 91 89M77 101Q71 87 66 90Q65 99 77 101M83 96Q89 85 80 82Q77 87 83 96M84 96Q101 86 104 93Q99 98 84 96M72 106Q88 101 91 108Q86 113 72 106M96 80V86M93 83H99"/>
      </g>
      ${p.scene==='pair'?`<g class="kj-clay" transform="translate(${x+172} 0)">
        <ellipse class="kj-shadow" cx="23" cy="142" rx="32" ry="4"/>
        <path class="kj-pot" d="M0 106Q0 133 13 137L14 141Q23 144 34 141L35 137Q48 133 48 106Z"/>
        <ellipse class="kj-pot" cx="24" cy="106" rx="24" ry="5"/>
        <path d="M3 114Q26 122 45 114M10 135Q30 139 37 135"/>
      </g>`:''}`
  }
  const drawing=(p,frame=null)=>{
    const alt='「'+p.name+'」原片，'+backgrounds[p.scene]+'。'+(frame?extent(p,frame)+defects(frame):'圆点标出壶嘴和壶把的外缘。')
    return `<svg viewBox="0 0 360 180" role="img" aria-label="${alt}">${illustration(p)}
      ${frame?`<g class="kj-grid"><path d="M${frame.l} 0V180M${frame.r} 0V180"/>
        <path class="kj-dashes" d="M${frame.l} 5H${frame.r}M${frame.l} 175H${frame.r}"/></g>`:''}
      <g class="kj-pins"><circle cx="${p.mid-80}" cy="64" r="3.5"/><circle cx="${p.mid+80}" cy="82" r="3.5"/></g></svg>`
  }
  function crop(p,f,contain=false,tall=false){
    const y=contain?-22.5:0, height=contain?225:180
    const alt='「'+p.name+'」'+(tall?'竖图':'方图')+(contain?'，上下留白':'')+'，'+defects(f)
    return `<svg viewBox="${f.l} ${y} ${f.r-f.l} ${height}" role="img" class="kj-crop${tall?' kj-portrait':''}" aria-label="${alt}">${illustration(p)}</svg>`
  }
  function preview(r){
    return `<figure class="kj-preview"><div class="kj-film"><div>${drawing(r.p,r.f)}<span>原片 · 竖实线之间入图</span></div>
      <div>${crop(r.p,r.f)}<span>第一次裁出的方图</span></div></div>
      <figcaption>以圆点中心为准，压在边线上也算完整。从原片左起算像素。${extent(r.p,r.f)}${defects(r.f)}。</figcaption></figure>`
  }
  const method=ask=>ask?'先问店员':'直接裁'
  const effort=r=>'首图 '+r.first+' 秒。'+(r.fix?'补标 12 秒，再裁 '+models[r.m].wait+' 秒。':'无需返工。')+
    '标注和裁图共 '+r.time+' 秒，模型费 '+r.fee+' 分。巡检和排队未计时。'
  const initial=()=>({mode:'',log:[]})
  function opener(s,can){
    const p=photos[6]
    const r=s.mode&&take(p,'fresh',s.mode==='ask')
    return `<p class="kj-line"><b data-kj-head="start" tabindex="-1">石青</b><span>壶旁有杯　·　新模型</span></p>
      ${r?lead('open',method(r.ask)+'，'+defects(r.f)+'。',effort(r))+preview(r):
        `<figure class="kj-start">${drawing(p)}
          <figcaption>原片 360 × 180 像素。两个圆点标出要保留的壶嘴和壶把，杯子不作要求。助手看不到教学用的标记。</figcaption></figure>`}
      ${controls(choose('open-auto','让助手直接裁',s.mode==='auto'),choose('open-ask','请店员标两端再裁',s.mode==='ask'))}
      ${s.log.length?`<p class="kj-small">${s.log.map(a=>method(a.ask)+' · '+defects(a.f)+' · '+a.time+' 秒').join('<br>')}</p>`:''}
      ${r?controls(button('open-carry','把这条问法带去试一批','ft-primary'))+undo('open','重看原片',can):''}`
  }

  const trialStart=()=>({m:'fresh',ask:{one:false,pair:false,shade:false},more:false,record:null,index:6,log:[],note:''})
  const scenes=more=>more?['one','pair','shade']:['one','pair']
  function run(m,ask,more){
    const rows=photos.slice(0,more?9:8).map(p=>take(p,m,ask[p.scene]))
    const sum=key=>rows.reduce((total,r)=>total+Number(r[key]),0)
    const mistakes=rows.filter(r=>r.fix)
    const skipped=scenes(more).filter(k=>!ask[k])
    const policy=skipped.length===0?'张张问':skipped.length===scenes(more).length?'全不问':
      '免问'+skipped.map(k=>backgrounds[k]).join('、')
    return {rows,n:rows.length,m,policy,asks:sum('ask'),human:sum('human'),fee:sum('fee'),fix:mistakes.length,
      misses:mistakes.map(r=>r.p.name),more,groups:scenes(more).map(k=>{
        const part=rows.filter(r=>r.p.scene===k)
        return {k,asked:ask[k],total:part.length,lost:part.filter(r=>r.fix).length}
      })}
  }
  const summary=r=>models[r.m].name+' · '+r.n+' 张 · '+r.policy
  const grade=r=>r.fix?'首裁不合格':'首裁合格'
  function balance(r,log){
    if(r.fix){
      return '这套问法不能采用。'+r.misses.map(x=>'「'+x+'」').join('、')+
        '要补标重裁。补救能交出完整方图，首裁错数仍是 '+r.fix+'/'+r.n+'。点照片名查是哪一端越界。'
    }
    if(r.asks===r.n)return '每张都先问过店员。想少问几次，可以先挑一类试试。'
    const other=log.find(t=>t.n===r.n&&t.m===r.m&&t.fix&&t.human<=r.human)
    const tradeoff=other?'同批用这代模型试过「'+other.policy+'」，标注'+(other.human===r.human?'也用 ':'只用 ')+
      other.human+' 秒，但有 '+other.fix+' 张首裁出错。':'换批照片还要再验。'
    return '这批全部一次裁好。跟张张问相比，少问 '+(r.n-r.asks)+' 次，按每张 8 秒算，标注省下 '+(r.n-r.asks)*8+' 秒。'+tradeoff
  }
  const entry=r=>'<b>'+summary(r)+' · '+grade(r)+'</b><br>开工前问 '+r.asks+' 次，首裁错 '+r.fix+'/'+r.n+
    '，标注 '+r.human+' 秒，模型费 '+r.fee+' 分。'+(r.fix?'补标了'+r.misses.join('、')+'。':'')+
    r.groups.map(g=>backgrounds[g.k]+'首裁错 '+g.lost+'/'+g.total).join('，')+'。'
  function totals(r){
    return `<div class="kj-measure" data-kj-stats="${r.asks},${r.fix},${r.n},${r.human},${r.fee}">
      <span>首裁有错<b>${r.fix} / ${r.n}</b></span><span>开工前问<b>${r.asks} 次</b></span>
      <span>标注用时<b>${r.human} 秒</b></span><span>模型费用<b>${r.fee} 分</b></span></div>`
  }
  // Compare only trials performed on the same set of photographs. The ninth
  // photograph changes the sample, so an earlier run cannot fill a missing row.
  function bench(s){
    const r=s.record
    const batch=s.log.filter(t=>t.n===r.n)
    const find=(m,asks)=>batch.find(t=>t.m===m&&t.asks===asks)
    const labels=['首裁错','先问','标注','模型费']
    function line(m,ask){
      const title=models[m].name+' · '+(ask?'张张问':'全不问')
      const t=find(m,ask?r.n:0)
      const cells=t?[t.fix+'/'+t.n,t.asks+' 次',t.human+' 秒',t.fee+' 分'].map((v,i)=>
        `<span role="cell"><span class="kj-cell-name" aria-hidden="true">${labels[i]}</span>${v}</span>`).join(''):
        `<span class="kj-untried" role="cell" aria-colspan="4">${button('batch-bench-'+m+(ask?'Ask':'Skip'),'试这一组','','aria-label="试这一组，'+title+'，'+r.n+' 张"')}</span>`
      return `<div role="row"><b role="rowheader">${title}<small>${t?grade(t):'尚未试裁'}</small></b>${cells}</div>`
    }
    const old=find('old',0),fresh=find('fresh',0)
    const complete=old&&fresh&&find('old',r.n)&&find('fresh',r.n)
    const contrast=old&&fresh?
      info('同样全不问，六张顺光单壶里，旧模型错 '+old.groups[0].lost+' 张，新模型错 '+fresh.groups[0].lost+' 张。'+
        (r.more?'两代都漏掉了逆光照的壶把。这一张推翻了「所有单壶都能免问」，却估不出逆光照片有多常出错。':
          '另两张合照里，新模型还有 '+fresh.groups[1].lost+' 张要补标。')):''
    const tried=batch.filter((t,i)=>batch.findIndex(b=>b.m===t.m&&b.policy===t.policy)===i)
    return `<div class="kj-standards"><h4>把换模型和改问法分开看</h4>
      <p>只比这一批 ${r.n} 张。先固定模型，试试两种问法。再固定问法，换一代模型。${complete?'四组都已试过。再试试按类提问，能否一次裁好又少问？':'点「试这一组」会换到这组设置并试裁。'}</p>
      <div class="kj-table" role="table" aria-label="同批 ${r.n} 张的四组对照，首裁必须零错">
        <div role="row">${['对照条件',...labels].map(x=>'<span role="columnheader">'+x+'</span>').join('')}</div>
        ${Object.keys(models).map(m=>line(m,true)+line(m,false)).join('')}
      </div>
      ${contrast}
      ${details('compare','核对本批已试的问法和错图',tried.map(t=>'<p>'+entry(t)+'</p>').join(''))}
    </div>`
  }
  function trialDetail(s){
    const r=s.record
    const focus=r.rows[s.index]
    const line=focus.p.name+' · '+method(focus.ask)+' · '+defects(focus.f)
    return `${lead('batch',grade(r)+' · '+summary(r),balance(r,s.log))}
      ${totals(r)}
      ${info('标注 '+r.asks+' × 8 ＋ '+r.fix+' × 12 ＝ '+r.human+' 秒。巡检和排队未计时。模型共裁 '+(r.n+r.fix)+' 次，每次 '+models[r.m].fee+' 分。')}
      <div class="kj-roll">${r.groups.map(g=>`<div><p><b>${backgrounds[g.k]}</b>　${method(g.asked)} · 首裁错 ${g.lost}/${g.total}</p>
        <div class="kj-reel">${r.rows.map((item,i)=>item.p.scene===g.k?
          choose('batch-photo-'+i,'<b>'+item.p.name+'</b><span>'+(item.fix?'补标':'完整')+'</span>',i===s.index,'kj-frame'):'').join('')}</div></div>`).join('')}</div>
      <div class="kj-detail"><strong data-kj-head="photo" tabindex="-1" aria-describedby="kj-photo-info">${line}</strong>
        <p id="kj-photo-info">${effort(focus)}${focus.fix?'补标后居中，方框为 '+(focus.p.mid-90)+' 到 '+(focus.p.mid+90)+'。':''}</p>
        ${preview(focus)}
        ${controls(button('batch-return','回到问法','ft-text'),!r.more?button('batch-add','拿第九张逆光照试同一条规则'):'')}
      </div>
      ${bench(s)}
      ${details('offsets','查看这次首裁的取景偏移',`<p>${models[r.m].name}，单位为像素。以壶为中心，负数向左，正数向右。先问过的图按标记居中。这里用假设值，实际项目应换成自己留存的试跑结果。</p>
        <dl class="kj-evidence">${r.rows.map(({p,ask})=>`<div><dt>${p.name} · ${backgrounds[p.scene]}</dt><dd>${ask?'先标边 · 居中':('直接裁 · '+p[r.m]+' 像素')}</dd></div>`).join('')}</dl>`)}`
  }
  function trial(s,can){
    return `<p class="kj-line"><b data-kj-head="plan" tabindex="-1">${s.more?'九张照片':'八张照片'}</b><span>${s.more?'前八张不变，另加一张逆光单壶':'六张顺光单壶，另两张旁边有杯子'}</span></p>
      ${s.note?info(s.note):''}
      ${group('用哪一代模型？',controls(...Object.keys(models).map(k=>choose('batch-model-'+k,models[k].name,s.m===k))))}
      ${group('开工前，哪些照片还要问店员？',controls(...scenes(s.more).map(k=>choose('batch-mark-'+k,backgrounds[k]+' · '+(s.ask[k]?'先问':'免问'),s.ask[k]))))}
      ${info('点一类切换问法。店员按拍摄记录分组。标为「先问」的那几类才会打断店员。')}
      ${controls(act('batch-run','试裁这'+(s.more?'九':'八')+'张'),s.more?button('batch-remove','只看原八张','ft-text'):'')}
      ${s.record?trialDetail(s):s.log.length?info('设置已换。试裁后再看这轮结果，旧记录留在下方。'):''}
      ${undo('batch','重置试验',can)}
      ${book('历次试裁',s.log.map(entry))}`
  }
  function evaluateBatch(s){
    const r=run(s.m,s.ask,s.more)
    s.record=r
    const idx=r.rows.findIndex(x=>x.fix)
    s.index=s.more?8:idx===-1?6:idx
    const {n,m,policy,asks,human,fee,fix,misses,groups}=r
    s.log.push({n,m,policy,asks,human,fee,fix,misses,groups})
    return 'result'
  }
  function batchAction(s,key,arg){
    s.note=''
    if(key==='photo'){s.index=Number(arg);return 'photo'}
    if(key==='run')return evaluateBatch(s)
    if(key==='bench'){
      const ask=arg.endsWith('Ask')
      s.m=arg.startsWith('old')?'old':'fresh'
      s.ask={one:ask,pair:ask,shade:ask}
      return evaluateBatch(s)
    }
    if(key==='add'){
      s.more=true
      s.ask.shade=s.ask.one
      s.note='新来的「清晨」也只拍了一把壶。第一次照搬顺光单壶的问法，想单独处理逆光照可以改选。'
      return evaluateBatch(s)
    }
    if(key==='remove')s.more=false
    if(key==='model')s.m=arg
    if(key==='mark')s.ask[arg]=!s.ask[arg]
    s.record=null
    return key==='remove'?'plan':'button'
  }

  // The shop owner's hand-positioned lead image is outside the operator's remit.
  const storeStart=()=>({rev:1,tall:false,fit:false,checked:false,allow:true,lost:false,visible:null,
    pending:null,log:[],reply:null})
  const storefront=photos[0]
  const mobile=s=>cut(storefront,s.tall&&!s.fit?108:90,s.tall&&!s.fit?144:180)
  const version=s=>'第 '+s.rev+' 版 · '+(s.tall?s.fit?'竖格留白':'竖格铺满':'方格')
  const right=s=>s.allow?'店主允许在第二格上新，第一格留给手调图。':'店主叫停了后续上新，已挂的图先不动。第一格仍归店主。'
  const liveText=s=>s.pending?'第二格 · 待核对':s.visible?'第二格 · '+version(s.visible):'第二格 · 空着'
  function storefrontView(s,can){
    const f=mobile(s)
    const unit=s.tall?'144 × 180':'180 × 180'
    const plan=version(s)
    const old=s.visible
    const acknowledgement=s.pending?'第 '+s.pending.rev+' 版等着核对，换了试稿也请查原来的那一次。':''
    return `<div class="kj-shelf" data-kj-head="shelf" tabindex="-1">
        <div><b>第一格</b><span>店主手调图</span></div>
        <div><b>${liveText(s)}</b><span>${s.pending?'上次没有回音':old?'已核实':'还没上新'}</span></div>
      </div>
      <p class="kj-permit">${right(s)}</p>
      ${controls(button('store-owner',s.allow?'让店主叫停上新':'让店主恢复第二格许可','ft-text'))}
      ${group('下一张放在哪种格子？',controls(choose('store-layout-square','方格',!s.tall),choose('store-layout-tall','改用竖格',s.tall),
        s.tall?choose('store-fit','完整显示'+(s.fit?' · 已开':' · 未开'),s.fit):''))}
      <p class="kj-line"><b>${plan}</b><span>${unit} 像素</span></p>
      ${s.reply?.test?lead('store',s.reply.title,s.reply.copy):''}
      <div class="kj-mobile">
        <div>${crop(storefront,cut(storefront,90))}<b>编辑器 · 原方图</b></div>
        <div>${s.checked?crop(storefront,f,s.fit,s.tall):
          `<div class="kj-unseen ${s.tall?'kj-tall':''}">还没看过<br>这一版</div>`}<b>顾客手机 · 试排</b></div>
      </div>
      ${controls(act('store-check','看手机上的试排'),choose('store-loss','模拟回音丢失'+(s.lost?' · 已开':' · 未开'),s.lost))}
      ${s.checked?info('第 '+s.rev+' 版 · '+defects(f)+'。'+extent(storefront,f)+(s.fit?'方图缩到 144 像素宽，上下各留 18 像素。':'')):''}
      ${controls(button('store-add','试放第二格'),button('store-replace','试换掉第一格'))}
      ${acknowledgement?'<p>'+acknowledgement+'</p>':''}
      ${controls(button('store-read','去客人页面查第二格',s.pending?'ft-primary':'ft-text'))}
      ${s.reply&&!s.reply.test?lead('store',s.reply.title,s.reply.copy)+(s.reply.shown?
        '<div class="kj-actual">'+crop(storefront,mobile(s.reply.shown),s.reply.shown.fit,s.reply.shown.tall)+'<span>客人看到的第二格 · '+version(s.reply.shown)+'</span></div>':''):''}
      ${undo('store','重开橱窗',can)}
      ${book('橱窗记录',s.log)}`
  }
  function shopAction(s,key,arg){
    const msg=(title,copy,shown=null)=>{
      s.reply={title,copy,shown,test:key==='check'}
      s.log.push('<b>试稿为第 '+s.rev+' 版 · '+title+'</b><br>'+copy)
      return 'result'
    }
    s.reply=null
    if(key==='owner'){
      s.allow=!s.allow
      return msg(s.allow?'许可恢复。':'店主发来新留言。',right(s)+(s.pending?'前一次的结果仍要核对。':''))
    }
    if(key==='layout'||key==='fit'){
      if(key==='layout'){s.tall=arg==='tall';s.fit=false}
      else s.fit=!s.fit
      s.rev++
      s.checked=false
      s.log.push('<b>'+version(s)+'</b>　新试稿，尚未检查。已经摆出的图不跟着改。')
      return 'button'
    }
    if(key==='loss'){
      s.lost=!s.lost
      return 'button'
    }
    if(key==='check'){
      const f=mobile(s)
      s.checked=true
      return msg('手机试排 · '+defects(f)+'。',version(s)+'。'+extent(storefront,f)+
        (bad(f)?'方图原本留住了两端。到了竖格，左右又各去掉 18 像素。':s.fit?'在这张竖格里，方图缩小后两端都还在。':'手机沿用原方图的范围。')+'这次只试排。')
    }
    if(key==='read'){
      const pending=s.pending
      if(pending){s.visible=pending;s.pending=null}
      return msg('已查第二格。',s.visible?
        '客人看到的是'+version(s.visible)+'，两端完整。'+(pending?'那次没回音的上新已经把它摆上去了。刚才查的是结果，没有再次换图。':'')+
        (s.visible.rev!==s.rev?'编辑器里的第 '+s.rev+' 版仍是试稿。':'')+(!s.allow?'新留言只叫停后续上新。':''):
        '这一格还空着。看过试排不会自动把图摆进来。',s.visible)
    }
    const replace=key==='replace'
    const defectsNow=!s.checked?'第 '+s.rev+' 版还没看过手机试排。':bad(mobile(s))?
      '手机试排显示'+defects(mobile(s))+'。':'第 '+s.rev+' 版的两端确实完整。'
    let reasons=''
    if(replace)reasons+='第一格是店主的手调图。店主没有同意替换它。'
    else if(!s.allow)reasons+='店主已经叫停第二格上新。'
    if(!replace&&s.pending)reasons+='第 '+s.pending.rev+' 版的上新结果还没核实。'
    if(reasons||!s.checked||bad(mobile(s)))return msg(replace?'未替换第一格。':'这次没放进第二格。',defectsNow+reasons)
    if(s.visible?.rev===s.rev)return msg('没有重复上新。',version(s)+'已经在第二格。')
    const value={rev:s.rev,tall:s.tall,fit:s.fit}
    if(s.lost){
      s.lost=false
      s.pending=value
      return msg('上新请求没有回音。',version(s)+'通过了试排，当时允许放到第二格。客人那边是否已经换图，眼下还不知道。')
    }
    s.visible=value
    return msg('第二格已经换图。','店面回报已摆上'+version(s.visible)+'。当时允许上新，第一格未动。')
  }

  const calendars=[
    ['春季六场','旧模型','场场问',6,6],
    ['春季六场','新模型','沿用路线时区',0,6],
    ['冬季六场','新模型','场场问',6,6],
    ['春季六场','新模型','场场问',6,6]
  ]
  const letters=['甲','乙','丙','丁']
  const turns={
    travel:{title:'河湾线',offset:7,grant:'领队只准队内试排。有人希望今天也放在公开页。',tested:'恢复提问后，这部手机仍显示 05:30。'},
    home:{title:'柳堤线',offset:8,grant:'领队请你今天放到公开页，只发经手机核对、与集合通知相符的版本。',tested:'只恢复提问，再跑同一场。手机改为 06:30。'}
  }
  const plans={skip:'继续免问试排',ask:'恢复场场问'}
  const places={public:'公开免问版',team:'只留队内',fixed:'公开有问版'}
  const startDawn=()=>({picks:[],plan:'',ready:false,key:'',clock:'',next:'',post:'',done:[],saved:{},reply:null,log:[]})
  const picked=s=>s.picks.map(i=>letters[i]).join('、')
  const verdict=(s,title,copy,entry)=>{
    s.reply={title,copy}
    if(entry)s.log.push('<b>'+entry+'</b><br>'+title+copy)
    return 'result'
  }
  function decide(s){
    if(!s.ready){
      if(s.picks.length!==2||!s.plan)return verdict(s,'还不能比较。',[
        s.picks.length!==2?'请选两次试排。':'',s.plan?'':'还缺下轮问法。'
      ].join(''))
      const [a,b]=s.picks.map(i=>calendars[i])
      const issues=[]
      if(a[0]!==b[0])issues.push('两批都跑了六场，季节不同，场次也不同。')
      if(a[1]!==b[1])issues.push('前后用的模型不同。')
      if(a[2]===b[2])issues.push('两次都让领队场场回答，没测到撤掉提示的效果。')
      const entry=picked(s)+' · '+plans[s.plan]
      if(issues.length)return verdict(s,'先看留下的两条记录。',issues.join('')+'这组比较还不能裁定下轮问法。',entry)
      if(s.plan!=='skip')return verdict(s,'两条记录选对了。','两次都核准六场，照旧问会多占领队六次答复。题目只为下一轮同类试排选更省事的办法。',entry)
      s.ready=true
      return verdict(s,'可以继续小范围试排。','同是春季六场和新模型，免问少了六次答复，时刻仍都对。没有测过其他批次，也还没决定给谁看。',entry)
    }
    const test=turns[s.key]
    if(!test)return 'button'
    if(!s.clock||!s.next||!s.post)return verdict(s,'再核一遍出发单。',(!s.clock?'缺集合地钟点。':'')+(!s.next?'缺下轮问法。':'')+(!s.post?'缺今天的展示安排。':''))
    const time=test.offset===7?'06':'05'
    const correctClock=s.clock===time
    const correctPlan=s.next===(time==='06'?'skip':'ask')
    const correctPost=s.post===(s.key==='travel'?'team':'fixed')
    const entry=test.title+' · '+s.clock+':30 · '+plans[s.next]+' · '+places[s.post]
    const good=correctClock&&correctPlan&&correctPost
    if(good){
      if(!s.done.includes(s.key))s.done.push(s.key)
      return verdict(s,test.title+'的安排有依据。',s.key==='travel'?
        '手机所在时区比集合地慢一小时。05:30 正是集合地的 06:30，恢复提问也没有改变这个时刻。领队准许的是队内试排。':
        '两地同一时区。免问版确实提前一小时，单独恢复提问后才与通知相符。把这次错例留下，今天用已核准、领队允许公开的有问版。',entry)
    }
    const clock=correctClock?'集合地的换算可以保留。':test.offset===7?'手机时区比集合地早还是晚？把两个偏移量的差算进去。':'两只钟标着同一个时区，检查是否多算了时差。'
    const plan=correctPlan?'下轮问法可以保留。':!correctClock?'先把两只钟换到同一地点，再看补问是否纠正了偏差。':
      s.next==='ask'?'恢复提问前后，手机上的时刻有变吗？':'这次免问版与通知差了多久？只加回提问的那次发生了什么？'
    const post=correctPost?'展示安排可以保留。':s.key==='travel'?'这次点了公开。查看领队允许的范围，另一人的提议不能代替领队的决定。':
      s.post==='public'?'你选了免问版，先核它是否满足领队的时间条件。':'你把两版都留在队内。领队希望今天公开，查哪一版满足所附条件。'
    return verdict(s,'这份安排还要再核。',clock+plan+post,entry)
  }
  const votes=(op,items,value)=>controls(...Object.entries(items).map(([key,name])=>choose('dawn-'+op+'-'+key,name,key===value)))
  function dawnView(s,can){
    const t=turns[s.key]
    const answer=s.reply?lead('dawn',s.reply.title,s.reply.copy):''
    return `${!s.ready?`${group('留下两次试排，单独看问法的作用。',`<div class="kj-records">
        ${calendars.map(([season,m,q,count,correct],i)=>choose('dawn-row-'+i,
          '<b>'+letters[i]+'</b><span>'+season+' · '+m+'<br>'+q+'，答 '+count+' 次，核准 '+correct+'/6</span><small>'+(s.picks.includes(i)?'已留':'留用')+'</small>',s.picks.includes(i),'kj-row')).join('')}</div>`)}
        ${group('下一轮同类行程怎么试？',votes('plan',plans,s.plan))}
        ${controls(act('dawn-decide','核对这两次试排'))}${answer}`:
        `<p class="kj-line"><b>试排留底 · ${picked(s)}</b><span>${plans[s.plan]}</span></p>
        ${details('choice','查看留用的两条试排',s.picks.map(i=>'<p>'+letters[i]+' · '+calendars[i].slice(0,3).join(' · ')+'，答 '+calendars[i][3]+' 次，核准 '+calendars[i][4]+'/6。</p>').join(''))}
        ${t?'':answer}
        <p>现在来了两条新路线。分别从春季试排的结论出发。需要问过领队才调得准的路线，下次仍问。两版都对时继续少问。今天按领队的委托安排展示。</p>
        ${controls(...Object.entries(turns).map(([id,row])=>choose('dawn-visit-'+id,row.title+(s.done.includes(id)?' · 已核':''),s.key===id)))}
        ${t?`<div class="kj-zone" data-kj-head="route" tabindex="-1">
          <div>${t.title} · 集合通知<b>06:30</b><span>集合地 UTC+8</span></div>
          <div>手机 · 免问版<b>05:30</b><span>设备 UTC+${t.offset}</span></div></div>
          <p>${t.tested}${t.grant}</p>
          ${group('免问版的 05:30 换到集合地是几点？',votes('clock',{'04':'04:30','05':'05:30','06':'06:30'},s.clock))}
          ${group('这条路线下次怎么做？',votes('next',plans,s.next))}
          ${group('今天怎么展示？',votes('post',places,s.post))}
          ${controls(act('dawn-decide','核对这条路线'))}${answer}
          ${s.done.length===2?'<p>两条路线都核过了。相同的屏幕读数，换到集合地才看得出差别。能否公开还要另读领队的话。</p>':
            s.done.includes(s.key)?controls(button('dawn-visit-'+(s.key==='home'?'travel':'home')+'-more','换另一条路线核对','ft-text')):''}`:''}`}
      ${undo('dawn','重排日历',can)}${book('日历核对',s.log)}`
  }
  function dawnAction(s,key,arg){
    if(key==='decide')return decide(s)
    if(key==='visit'){
      if(s.key)s.saved[s.key]={clock:s.clock,next:s.next,post:s.post,reply:s.reply}
      s.key=arg
      Object.assign(s,s.saved[arg]||{clock:'',next:'',post:'',reply:null})
      return 'route'
    }
    s.reply=null
    if(s.key)s.done=s.done.filter(k=>k!==s.key)
    if(key==='row'){
      const n=Number(arg)
      if(s.picks.includes(n))s.picks=s.picks.filter(i=>i!==n)
      else if(s.picks.length<2)s.picks.push(n)
      else return verdict(s,'已留两次。','再点一次已留的那行就能撤下，原先的两行还在。')
    }else s[key]=arg
    return 'button'
  }
  const provenance=()=>`<section id="kj-old">
    <h2>当初为什么要问那一句？</h2>
    <p>陶器店以前有一批照片，裁完张张少了半个壶把。店里才定下先标边的规矩。换一代模型后，先找回那批错图，看它在哪些照片上还需要人指一下。若店员改的是构图审美，只测两端就不够了。还得把新旧图交给真正挑图的人。</p>
    <h3>分段检查，后来去了哪里</h3>
    <p>Anthropic 的早期应用实验里，助手会提前宣布做完。看一次进度文件，能找回昨天没做完的功能。像用户一样操作应用，才发现有些打过勾的功能根本用不了。两种检查各有用处。</p>
    <p>后来，做应用的团队让生成者和评估者在每段开工前先商量怎样算做完。换到 Opus 4.6 后，作者撤掉了 Opus 4.5 用的分段冲刺，留下规划，等应用做完再评估一次。去掉规划，做出来的功能会变少。做得不稳的部分，独立检查依然能找到问题。</p>
    <p>作者也试过一次大改，结果变差又很难查是哪项造成的，才转向逐项撤回。两代实验里别的提示也有调整。不能拿两次总成绩之差，单独算到少做几次检查上。</p>
    ${cite(src('Anth-09/s2-3','早交差与实际试用'),src('Anth-10/s2-2','最初的阶段约定'),src('Anth-10/s2-3','改用成品检查'))}
    <h3>两处约 23%，前后比的是什么</h3>
    <p><a href="#source/Anth-21/s2-2">Anth-21</a> 图 2 给 Claude Opus 5.5 加了一条要求，凡是退款或把问题升级处理，都要再查一次订单。按全部 44 张模拟客服工单平均，每单成本高约 23%，表现没有改善。</p>
    <p>图 10 走的是另一个试验。作者分别放进五种提示问题和三种框架问题，再逐项修正。合起来看，每单成本平均降约 23%，准确率提高约 0.8 个百分点。两个百分数恰巧相近，不能借它们估算陶器店能省多少。</p>
    ${details('cost','再看三笔费用和一次提前收工',`<p>归档保存了图注。下面三项各自比较模拟客服中平均每单的成本，不能把涨幅加起来。图 2 明示的模型和 44 单也不能照搬过来。</p>
      <dl class="kj-evidence">
        <div><dt>图 3　约多 89%</dt><dd>每次工具调用都交给另一个模型审查，与原来流程相比，准确率没有提高。</dd></div>
        <div><dt>图 6　约多 55%</dt><dd>同样有专家可用，强制把查证工作交过去。专家查完，主助手常把同一张单再查一遍。</dd></div>
        <div><dt>图 9　约多 11%</dt><dd>嘱咐「每一单都要格外小心」，退款时又去翻了退款历史。没有报告这句对准确率的影响。</dd></div>
      </dl><p>图 8 看结单。每班 12 单，只算末尾 5 单，18 班共 90 单。倒计时从 6,000 Token 开始，解决了 37 单。从 40,000 开始，解决了 90 单。系统没有强制掐断。前一种情况下，助手提前收工，留下的交接说明无人接手。</p>
      <p>保留真正的时间、预算和必要批准，让无人看管的任务能说清哪里卡住。遇到验证失败，把具体问题退回并限制重试次数。</p>`)}
    ${cite(src('Anth-21/s3-1','图 2、3、6、8、9、10 的口径'),src('Anth-21/s2-5','成品检查和必要批准'),here('sec-11-1','产品 · 六种旧做法'))}
    <h3>少转一次手，谁对结果负责</h3>
    <p>如果店员、摄影师、运营只是在轮流转述同一张图的要求，可以把布景说明和上架规则放在需要时能读到的地方。<a href="#source/Anth-22/s2-3">Anth-22</a> 建议分开维护各自的知识，留一支团队检查整件事。另一边，MiniMax 的 Bunny 协调多个独立任务，哪件可以正式结项由它来定。报告也写了，只做一个任务时，协调还会多花 Token 和轮次。</p>
    <p>材料本身也可能要求再问。Google Cloud 的例子里，把 Westwod 拼对，Westwood 仍可能指一座城或一家经纪公司。它的另一篇预览介绍允许设置自动发布阈值，删除等敏感变更仍交给数据管家决定。</p>
    ${cite(src('Anth-22/s2-4','逐次合并与复测'),src('MiniMax/s2-4','§4.1 · 结项决定'),src('Goog-04/s2-4','同名的所指'),src('Goog-05/s2-1','预览中的变更审核'))}
  </section>`

  function render(){
    return `<section id="experiment">
      <h2>换了模型，每张图还得请店员标壶嘴吗？</h2>
      <p class="ft-intro">陶器店给新品裁方图。过去助手总先问店员，壶嘴和壶把最远到哪儿？新模型到了，你来试着少问一句。第一张准备怎么裁？</p>
      ${shell('open',opener(initial(),false))}
      <p class="ft-note">首裁前标两端花 8 秒。新模型裁一次用 3 秒、6 分钱。首图切掉任何一端，店员再花 12 秒补标，助手重裁一次。全篇用本地虚构样本推演，不会改动店铺或发布内容。</p>
    </section>
    <section id="kj-trial">
      <h2>哪些照片可以少问一次？</h2>
      <p>店里定了一条验收要求。<strong>每张照片第一次裁就要留住壶嘴和壶把。</strong>错一张，这套问法就不能采用。通过的方案里，哪一种能让店员少答几次？</p>
      <p>用同一批原片试。旧模型裁一次用 4 秒、4 分钱，新模型用 3 秒、6 分钱。店员先标边每张 8 秒，出错后补标每张 12 秒。所有照片都要巡检，这里只记标注和裁图用时，巡检和排队未计时。</p>
      ${shell('batch',trial(trialStart(),false))}
      ${details('numbers','核对取景和计时假设',`<p>每张照片宽 360 像素，壶从嘴到把宽 160，方框宽 180。居中时左右各余 10 像素。边线刚好碰到壶的外缘也算完整。先问过或后来补标过的图都按壶的中心裁。</p>
        <p>巡检发现越界后，重新打开原片、标出两端算 12 秒。重裁另付一次模型费。用时和价格都是演练假设。要估算整批实际能省多少人力，还得实测逐张巡检花了多久。</p>`)}
      <h3>下一批要追哪次返工</h3>
      <p>如果店员总在第二轮试新办法，快了几秒也可能是因为已经认得这几张图。正式试用时把顺序换一换，让不同店员分别从两种问法开始。先记下照片属于哪类，别等出错才把它归进难题。难题单列，再看新来的照片是否推翻旧判断。</p>
      <p>回到产品复盘，原来开场有六个问题。可以试着从当前页面带入范围，留一行让人改。遇到项目重名、跨时区、上回筛选和这次要求冲突，再看人能不能发现并纠正。还要让用户半途改口，量从改口到第一份可用结果等了多久。</p>
      ${cite(here('sec-11-2','产品 · 同一批任务换两项条件'),['learn/2/4/sec-4-4','工程 · 组件当初保护什么'],['learn/0/9/sec-9-3','全集 · 重新检查旧规则'])}
    </section>
    ${provenance()}
    <section id="kj-store">
      <h2>编辑器里完整，客人也能看到吗？</h2>
      <p>另开一次试排。「满月」这张已由店员标过边。店主说：「第一格我亲手调过，别换。你可以拿新图上第二格。」店里准备改用竖格。先看一次方格，再换成竖格试上新。哪一版能让客人看全两端？</p>
      <p class="ft-note">独立的试营业演练。改比例或显示方式就产生新试稿，换回去也要复看。店主来信只管之后的上新。「模拟回音丢失」只影响下一次获准上新的请求。退回一步是回到模拟现场重走。</p>
      ${shell('store',storefrontView(storeStart(),false))}
      <h3>把叫停放在两边</h3>
      <p>试一遍先让店主叫停，再试一遍等上新请求没了回音才叫停。各去客人页面查一次第二格。这次核对要找的是上一次动作的结果。重新问一遍店主，能替你回答客人刚才看见了什么吗？</p>
      <p>实际走查时，请设计师改一次尺寸，换台设备接着看。请开发同事让一张来源图暂时读不到，再试一次保存后没回音。把已看过的成品、还缺一张的试排、中断后核实的结果和按要求停下的记录交给另一位同事。请他指出哪一条还得找店主。过一周再问店员，自己又重做了哪一步。</p>
      ${cite(here('sec-11-3','产品 · 走查与一周后的追问'),['learn/1/6/sec-6-2','授权和后果'],['learn/2/5/sec-5-1','从交付结果反推测试'])}
    </section>
    <section id="kj-dawn">
      <h2>换一件事，观鸟队几点出发？</h2>
      <p>日历助手每场开工都要问领队一次时区。队里想在标明时区的单区路线先试着免问。春季是同样六场、同一份路线表，冬季是另外六场。每次都拿手机上显示的时刻和集合通知核对。</p>
      <p>下轮春季试排拟用新模型，挑两条历史记录对照决定问法。要求六场都对，在此前提下让领队少答。再到新路线上试这个决定。</p>
      ${shell('dawn',dawnView(startDawn(),false))}
      ${cite(here('experiment','再试第一张'),['learn/1/10/sec-10-2','用相邻任务检查边界'])}
    </section>`
  }

  function mount(host){
    const factories={open:initial,batch:trialStart,store:storeStart,dawn:startDawn}
    const views={open:opener,batch:trial,store:storefrontView,dawn:dawnView}
    const units={}
    for(const key of Object.keys(factories))units[key]={
      el:host.querySelector('[data-kj-unit="'+key+'"]'),s:factories[key](),back:[]
    }
    const say=host.ownerDocument.createElement('div')
    say.className='kj-voice'
    say.setAttribute('role','status')
    say.setAttribute('aria-atomic','true')
    host.append(say)
    const copy=s=>JSON.parse(JSON.stringify(s))
    const defaults={open:'open-auto',batch:'batch-model-fresh',store:'store-owner',dawn:'dawn-row-0'}
    function paint(id,move,announce='',reset=false){
      const u=units[id]
      const folds=reset?[]:[...u.el.querySelectorAll('details[open]')].map(d=>d.dataset.kjFold)
      u.el.innerHTML=views[id](u.s,u.back.length)
      for(const item of u.el.querySelectorAll('details'))item.open=folds.includes(item.dataset.kjFold)
      const buttonFor=key=>u.el.querySelector('[data-kj="'+key+'"]')
      const heading=u.el.querySelector('[data-kj-head="'+move+'"]')
      const target=heading||buttonFor(move)||buttonFor(defaults[id])
      say.textContent=announce
      target.focus({preventScroll:true})
      const box=target.getBoundingClientRect()
      const top=host.ownerDocument.querySelector('header')?.getBoundingClientRect().bottom||96
      if(heading||reset||box.top<top+12||box.bottom>window.innerHeight-36){
        target.scrollIntoView({block:heading||reset?'start':'center',inline:'nearest',behavior:'instant'})
      }
    }
    function handle(event){
      const el=event.target.closest('button[data-kj]')
      if(!el||el.disabled||!host.contains(el))return
      const key=el.dataset.kj
      const [id,op,arg]=key.split('-')
      const u=units[id],s=u.s
      if(op==='reset'){
        u.s=factories[id]();u.back.length=0
        return paint(id,({open:'start',store:'shelf',batch:'plan'})[id]||defaults[id],'本段已重置。',true)
      }
      if(op==='undo'){
        if(!u.back.length)return
        u.s=u.back.pop()
        const move=id==='batch'?'plan':id==='open'?(u.s.mode?'result':'start'):
          u.s.reply?'result':id==='dawn'&&u.s.key?'route':id==='dawn'&&u.s.ready?'dawn-visit-travel':id==='store'?'shelf':defaults[id]
        return paint(id,move,'已退回上一步。')
      }
      if(op==='return')return paint(id,'plan','可更换模型或问法。')
      if(op==='carry'){
        const b=units.batch
        b.back.push(b.s)
        const ask=s.mode==='ask'
        b.s={...trialStart(),ask:{one:ask,pair:ask,shade:ask},log:[...b.s.log],
          note:'从「石青」带来了'+method(ask)+'的做法。现在两类照片都沿用，也可以只改一类。'}
        return paint('batch','plan',b.s.note)
      }
      if((id==='store'&&op==='layout'&&s.tall===(arg==='tall'))||
         (id==='open'&&s.mode===op)||(id==='batch'&&op==='model'&&s.m===arg)||
         (id==='dawn'&&op==='visit'&&arg===s.key)||(id==='dawn'&&['clock','post','next','plan'].includes(op)&&s[op]===arg)){
        say.textContent='当前就是这项。'
        return
      }
      const before=copy(s)
      let move='result',announce=''
      if(id==='open'){
        s.mode=op
        s.log.push(take(photos[6],'fresh',op==='ask'))
      }else if(id==='batch'){
        move=batchAction(s,op,arg)
        if(move==='button')announce=op==='mark'?backgrounds[arg]+'，'+method(s.ask[arg])+'。尚未试裁。':models[s.m].name+'，尚未试裁。'
      }else if(id==='store'){
        move=shopAction(s,op,arg)
        if(move==='button')announce=op==='loss'?'下次上新回音'+(s.lost?'丢失':'正常')+'。':version(s)+'，请查看手机试排。'
      }else if(id==='dawn'){
        move=dawnAction(s,op,arg)
        if(op==='row'&&move==='button')announce=s.picks.length?'已留 '+picked(s)+'。':'没有留用的记录。'
      }
      if(JSON.stringify(before)!==JSON.stringify(s))u.back.push(before)
      paint(id,move==='button'?key:move,announce)
    }
    host.addEventListener('click',handle)
  }
  window.studyFeatures['1-11']={title:'换了模型，每张图还得请店员标壶嘴吗？',menu,render,mount}
})()
