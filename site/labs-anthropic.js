/* Anthropic 03–20. Source figures and examples are kept separate from the
 * editable teaching scenarios. Values are local; nothing is submitted. */
;window.studyExperiments.register(({lessons,n,sign,ratio,select,check,range,line,mini,caption,chip,chain,ledger,outcome,source,ch,meter,shot}) => {

  const strip = (pieces,max) => `<div class="al-strip" aria-hidden="true">${pieces
    .filter(([amount])=>amount>0)
    .map(([amount,kind,hatch])=>`<i data-xl-kind="${kind}" class="${hatch?'al-hatch':''}" style="width:${ratio(amount,max)}"></i>`).join('')}</div>`
  const cards = rows => `<div class="al-panels">${rows.map(([title,value,note])=>`<div>${caption(title)}<b>${value}</b>${mini(note)}</div>`).join('')}</div>`
  const stages = rows => `<div class="al-stages">${rows.map(([title,action,kind='env',pending=false])=>
    `<div data-xl-kind="${kind}" class="${pending?'al-pending':''}"><span>${title}</span><b>${action}</b></div>`).join('')}</div>`

  lessons['Anth-03']={
    title:'清掉旧工具输出，下一轮能沿用多少上下文？',
    intro:'教学推演。把 150k 的历史记录拆开，移动其中一段 40k 的旧工具输出。下一轮再加 1k 新消息。这里的 1k 代表 1,000 个 tokens。',
    refs:source('Anth-03','s2-5','清理与压缩')+source('OAI-08','s2-3','精确前缀规则'),
    fields:[
      range('start','输出前的历史',10,100,5,60,'k',[10,60,100]),
      select('clear','下一轮输入',['原样追加','先删掉旧输出'],1),
      check('archive','在窗口外保存可回查的原始结果',true)
    ],
    read({start,clear,archive}){
      const tail=110-start, total=clear?111:151
      const same=clear?start:150
      return outcome(`当前输入 ${total}k · 相同前缀 ${same}k`,`前缀以外还有 ${total-same}k`,
        caption(`旧记录　${start}k 历史 ＋ 40k 工具输出 ＋ ${tail}k 后续对话`)+
        strip([[start,'context'],[40,'tool'],[tail,'context']],151)+
        caption('新请求　实心为连续相同的前缀，斜纹为其余内容')+
        strip([[same,'context'],[total-same,'model',true]],151)+
        mini('假定删除处的下一段立即不同。这里只比较两次请求的序列，不含实际缓存粒度、命中、计费和响应时间。')+
        shot('下一轮要核对工具返回的原句',chain([
          ['需要原句','human'],[clear?'已移出窗口':'仍在窗口','context',!!clear],
          [clear?(archive?'从存档重新取回':'没有留存原句'):'直接引用','tool',!!clear&&!archive]
        ])),
        (clear?`少传了 40k，但删除处之后的 ${tail}k 旧对话不再属于相同前缀。`:'历史越长，保留它越挤占窗口，即使它完全匹配上一轮。')+
        (archive?'有查找入口时，可以等到压缩换窗再移走旧材料。':'如果以后必须逐字核对，清理前先把原件和定位信息存好。'))
    }
  }

  // Anth-04, Appendix I (04-06). Units are percentage points as printed.
  // corpus → embedding model → [E, E+B, reranked E+B, CE, CE+cB, reranked CE+cB]
  const retrieval = [
    [[9.9,9.2,4.9,7.2,4.9,2.9],[7.7,8.1,5.6,6.2,5.3,2.1],[9.1,9.4,5.5,5.4,5.5,3.3],[10.1,10.5,5.4,8.2,5.6,2.9],[8.8,7,5.6,6.7,4.9,2.9],[9.6,8.2,5.2,6.5,5,2.9]],
    [[8.5,7.1,5.2,3.9,4.1,3.7],[7.6,6.6,5.2,6.2,4.6,4.2],[9.1,8.8,5.2,6.8,5.4,3.7],[7.9,7.2,5.2,7.7,5.1,4.2],[10.8,8.1,5.1,5.9,5.2,4.1],[6.9,7,5.1,5.6,5,4.1]],
    [[13,7.8,5.5,7,2.9,1.4],[13.1,6.8,4.8,7.8,2.8,1.1],[19,8.5,5.3,8,2.9,1.1],[17.9,9.7,5.9,7.9,3.3,1.7],[9.5,7.9,5.5,4.2,2.8,1.3],[7.4,6.4,5.2,3.1,2.4,1.2]],
    [[3.5,2.7,1,2.9,2,1],[2.2,2.3,1,2,1.6,1],[15.4,5.2,1.6,4.6,2.6,1],[14.2,4.6,1.5,4.4,1.9,1],[7,4,1.1,2.5,1.9,1.1],[2.7,2.3,1,2,1.5,1]],
    [[3.8,1.6,.7,2.7,1,.4],[3.2,1.4,.9,2.3,.9,.3],[5.8,1.9,.9,3.6,1,.6],[4.7,1.6,.7,3.3,.8,.5],[3.7,1.7,.9,2.5,.8,.5],[1.9,.9,.9,1.4,.6,.4]]
  ]
  const corpora = ['五类均值','代码库','模糊代码查询','小说','arXiv 论文','科学论文']
  const encoders = ['Voyage-2','Voyage Large-2','Cohere 多语种 v3.0','Cohere 英语 v3.0','Gemini 001','Gemini Text 004']
  const retrievalNames = ['纯向量','向量＋BM25','混合＋重排','加头注的向量','加头注的混合','加头注的混合＋重排']
  lessons['Anth-04']={
    title:'检索失败率降了 67%，是和谁比？',
    intro:'换一种语料，再把基线改为已经做过重排的混合检索。比较额外给切片写一段定位说明，能少漏掉多少相关材料。',
    refs:source('Anth-04','s3-1','附录 I 的 180 个数值')+source('Anth-04','s2-3','切片头注'),
    fields:[
      select('corpus','语料',corpora),
      select('model','向量模型',encoders,5),
      select('baseline','比较基线',['纯向量','向量＋BM25','混合＋重排'])
    ],
    read({corpus,model,baseline}){
      // Match the published figure's one-decimal display before comparing.
      const row = corpus ? retrieval[corpus-1][model] :
        retrieval[0][model].map((_,j)=>Math.round(retrieval.reduce((sum,set)=>sum+set[model][j],0)*2)/10)
      const a=row[baseline], b=row[5], relative=Math.round(100*(a-b)/a)
      const ranks=row.map((x,i)=>meter((baseline===i?'基线 · ':i===5?'方案 · ':'')+retrievalNames[i],x,20,x.toFixed(1)+'%',i===5?'context':'env',i===baseline)).join('')
      return outcome(`${corpora[corpus]} · ${encoders[model]}`,
        a===b?'相对这条基线，没有下降':`失败率相对下降约 ${relative}%`,
        caption('前 20 条检索结果的失败率　越低越好')+
        `<div class="al-ranks">${ranks}</div>`+
        line(`${a.toFixed(1)}% − ${b.toFixed(1)}% ＝ ${(a-b).toFixed(1)} 个百分点`)+
        mini('同一刻度 0–20%。混合采用向量与 BM25 两路检索。五类均值按子集等权计算，按原图精度保留一位小数后比较。'),
        (corpus===4?'在 arXiv 子集，六款模型里有四款加完重排后，再加头注没有额外收益。':
          baseline===2?'两端都已混合并重排。这一对最适合判断是否值得再给切片写头注。':
          '最后一组把头注和重排一起用上了。改选「混合＋重排」作基线，才能单看头注带来的差别。')+
        '这些数值衡量检索遗漏，最终回答是否正确还要另测。')
    }
  }

  lessons['Anth-05']={
    title:'返回 72 个 tokens，够不够接着查回复？',
    intro:'原文用同一条 Slack 搜索演示两种返回格式。试着先读一遍消息，再让 Agent 找到原讨论串里的回复。',
    refs:source('Anth-05','s3-1','两份示例返回')+ch(0,4,1,'全集 4.1 · 工具契约'),
    fields:[
      select('need','下一步',['概括搜索结果','查讨论串回复'],1),
      select('format','首次返回',['精简','详细']),
      check('again','缺 ID 时补查一次相同的详细结果',false,s=>!!s.need&&!s.format)
    ],
    read({need,format,again}){
      const late=need&&!format&&again, id=format||late
      const cost=(format?206:72)+(late?206:0)
      return outcome(`搜索结果合计 ${cost} tokens`,!need?'正文够用':id?'已取得讨论串标识':'缺少 thread_ts',
        `<div class="al-thread">
          <div>${chip('消息正文','context')}<span>可读</span></div>
          <div>${chip('thread_ts','tool',!id)}<span>${id?(late?'第二次取回':'随正文返回'):'未返回'}</span></div>
          <div>${chip('讨论串回复','env',!need||!id)}<span>${!need?'本次不需要':id?'可以继续请求':'还不能定位'}</span></div>
        </div>`+
        meter('精简结果',72,278,'72 tokens','context',!!format)+
        meter('详细结果',206,278,'206 tokens','tool',!id)+
        mini('实心计入本轮，斜纹仅作对照。原文给出单次返回大小。补查是假定结果不变的推算，未计请求、回复正文和等待。'),
        !need?(format?'只要摘要时，技术标识多占了 134 个 tokens。':'这次无需继续调用工具，可以省去技术标识。'):
          late?'两次相加为 278 个 tokens，比直接取详细结果多了 72 个。设计返回格式时要一起看后续动作。':
          id?'ID 在这里承担了定位作用。拿到它才有继续查询的条件，回复是否存在仍要核对。':
          '精简结果足以让人读懂，却把下一次调用依赖的标识删掉了。打开补查看这条路径的总代价。')
    }
  }

  lessons['Anth-07']={
    title:'筛选一万行表，模型需要看几行？',
    intro:'原文把筛选放到工具运行环境，只返回数量和前五行。这里把待处理行数、姓名字段和返回范围设为可改的教学条件。',
    refs:source('Anth-07','s2-2','筛选与隐私处理')+source('Anth-07','s3-1','示例口径'),
    fields:[
      select('flow','送入模型',['整表后筛选','先筛再给前五行','只给数量'],1),
      range('matches','待处理记录',0,10000,1,12,' 行',[0,3,12,10000]),
      check('mask','传给模型前，把姓名列全部替换为占位符',true,s=>s.flow===0||s.flow===1&&s.matches>0)
    ],
    read({flow,matches,mask}){
      const visible=[10000,Math.min(5,matches),0][flow]
      const shown=Array.from({length:Math.min(5,visible)},(_,i)=>
        `<div><span>${i+1}</span><span>${mask?'[姓名占位]':'姓名可见'}</span><span>${flow?'待处理':'原始记录'}</span></div>`).join('')
      const count=flow===0?'模型再筛选':`环境内计数 ${n(matches)} 行`
      return outcome(`待处理 ${n(matches)} 行 · 教学示例`,`模型收到 ${n(visible)} 行明细`,
        chain([['表格 10,000 行','env'],[count,flow?'tool':'model'],[flow===2?'仅数量':'返回明细','context']])+
        (shown?`<div class="al-sheet" aria-label="模型收到的明细示意">${shown}</div>`:caption(flow===2?`待处理数量　${n(matches)}`:'没有符合条件的行'))+
        (visible>5?mini('本图只画前五行，实际按整表传递。'):'')+
        line(`其中姓名可见 ${mask?0:n(visible)} 行`),
        (flow===0?'先给整表，待处理的比例再低也不会减少模型的输入。':flow===1?'前五行只供抽查。要统计全部命中项，读取工具返回的总数。':'只要一项统计数字时，可以让行级信息留在环境里。')+
        '这里只按每行一个姓名且能完整替换来算，不能据此推断自由文本也已脱敏。')
    }
  }

  lessons['Anth-08']={
    title:'还没用到 PDF Skill，窗口里已经有什么？',
    intro:'沿着 PDF 填表案例，看启动目录、操作说明和辅助文件分别何时进入模型。只估算目录，不把脚本执行或文件大小换算成费用。',
    refs:source('Anth-08','s2-3','PDF 填表轨迹')+source('Anth-08','s3-1','三层披露图示'),
    fields:[
      range('count','安装的技能',5,80,5,20,' 个',[5,20,80]),
      select('task','当前任务',['普通对话','调用 PDF 技能','填写 PDF 表单'],2),
      select('script','处理脚本',['直接执行','阅读源码'],0,s=>s.task===2)
    ],
    read({count,task,script}){
      const layers=[
        ['名称与用途',`启动时载入 ${count} 份`,true],
        ['SKILL.md',task?'读取 PDF 操作说明':'保留在文件里',task>0],
        ['forms.md',task===2?'读取填表细节':'未请求表单功能',task===2],
        ['extract_fields.py',task!==2?'不需要':script?'源码进入上下文，尚未提取字段':'只回传字段结果，源码留在环境内',task===2&&!!script]
      ]
      return outcome('按原图每份元数据约 100 tokens 估算',`常驻约 ${n(count*100)} tokens`,
        `<div class="al-directory">${layers.map(([label,status,read],i)=>
          `<div data-level="${Math.min(i,2)}">${chip(label,'context',!read)}<span>${status}</span></div>`).join('')}</div>`+
        mini('实心框内的文字进入模型，虚线框对应的文件内容仍在环境里。这里按相同描述长度做量级估算。'),
        (task===2?'执行脚本与阅读脚本有不同目的。填表需要的是字段，检查脚本实现才需要源码。':'只有技能触发之后才需要读取正文。')+
        '即使一项技能从不触发，它的名称和用途也会占用每次启动的空间。')
    }
  }

  lessons['Anth-09']={
    title:'上一轮写了「已完成」，接班人能勾选通过吗？',
    intro:'教学案例。删除条目时，应用应先弹出原生确认框，点取消后条目仍在。挑选交接材料和复核方式，找出这项功能还缺什么证据。',
    refs:source('Anth-09','s2-4','会话起手步骤')+source('Anth-09','s3-1','原生弹窗盲区'),
    fields:[
      select('record','上一轮留下',['一句完成说明','功能清单和日志','再关联具体提交'],1),
      select('test','接班时复核',['只验服务启动','回看页面截图','检查弹窗与取消后的数据'],1),
      check('broken','教学故障 · 取消后条目仍被删除',true,s=>s.test===2)
    ],
    read({record,test,broken}){
      const checked=test===2, fail=checked&&broken
      const ready=checked&&!fail&&record===2
      return outcome('验收范围 · 取消删除',fail?'发现数据被误删':ready?'该版本的这一项通过':'暂不勾选通过',
        stages([
          ['验收条件',record?'能找到清单':'只有口头结论','context',!record],
          ['对应版本',record===2?'能定位提交':'缺版本记录','env',record!==2],
          ['取消动作',checked?'已实际操作':test?'截图看不到弹窗':'仅启动应用','human',!checked],
          ['最终数据',checked?(fail?'条目已消失':'条目仍在'):'尚未核对','tool',!checked]
        ])+
        mini('虚线表示缺少证据。截图的限制来自原文使用的 Puppeteer MCP 测试路径。')+
        shot('给下一轮的交接说明',fail?'记录复现过程，恢复测试数据后修复，再按同一路径复测。':
          !checked?'补测原生确认框，并核对取消后的持久化记录。':
          !ready?'本次操作符合预期。请把验收条件和实测结果绑定到相应提交。':
          '记录提交、取消操作和保留的条目，更新这项功能的状态。'),
        '进度记录让接班人知道从哪儿继续。要改动功能清单中的验收状态，还需要能够指向同一版本的结果。')
    }
  }

  const daw = [
    ['规划',4.7,.46],['开发 1',127,71.08],['验收 1',8.8,3.24],
    ['开发 2',62,36.89],['验收 2',6.8,3.09],['开发 3',10.9,5.88],['验收 3',9.6,4.06]
  ]
  lessons['Anth-10']={
    title:'做完三轮验收，就能判断这段音乐好听吗？',
    intro:'复盘浏览器音频工作站。把时间停在每轮验收结束时，看看规划、实现与验收各花了多少，以及评审者当时真正能验证什么。',
    refs:source('Anth-10','s2-3','V2 运行方式')+source('Anth-10','s3-1','工作站分项记录'),
    fields:[
      select('round','截至',['第一轮验收','第二轮验收','第三轮交付'],1),
      select('unit','比较',['累计时长','Token 费用']),
      select('feature','验收目标',['片段编辑','录音采集','音乐听感'])
    ],
    read({round,unit,feature}){
      const rows=daw.slice(0,3+round*2)
      const sum=list=>list.reduce((total,row)=>total+row[unit+1],0)
      const total=sum(rows), max=sum(daw)
      const fmt=x=>unit?'$'+x.toFixed(2):n(x)+' 分钟'
      const assessment=[
        ['时间轴片段还不能移动。','还不能从边缘缩放片段，也不能分割。','作者演示了编排功能，没有逐项报告所有拖拽与分割测试。'],
        ['第一轮摘录没有给出录音验收结果。','按钮状态会切换，实际还没采集麦克风输入。','最终演示能编曲，不能据此确认麦克风采集已修好。'],
        ['界面检查无法判断听感。','即使控件可以操作，仍需实际试听。','作者指出评审 Agent 无法听到作品。音乐偏好仍需交给人。']
      ][feature][round]
      const band=rows.map((row,i)=>[row[unit+1],i===0?'context':i%2?'model':'tool',i>0&&i%2===0])
      return outcome(`原文单次案例 · 累计到第 ${round+1} 轮`, fmt(total),
        caption('完整运行中已走过的部分，斜纹为验收')+strip(band,max)+
        cards([['规划',fmt(sum(rows.slice(0,1))),'初始规格'],
               ['开发',fmt(sum(rows.filter((_,i)=>i%2))),'含后续修订'],
               ['验收',fmt(sum(rows.filter((_,i)=>i>0&&i%2===0))),'独立评审']])+
        mini('按原文分项相加，合计 229.8 分钟、124.70 美元。原表将时长取整为 3 小时 50 分钟。')+
        shot('这一轮的证据',assessment),
        '验收能发现的缺陷受观察手段限制。原文没有给出同一音频任务去掉验收后的对照，不能把验收耗时直接视为可节省的时间。')
    }
  }

  lessons['Anth-11']={
    title:'换一个执行容器，哪些东西还能找回来？',
    intro:'一份研究任务有三件材料。原文摘录已写入会话，图表只在工作目录里，通知由外部渠道接收。切换故障位置，判断新进程能核实哪一件事。',
    refs:source('Anth-11','s2-3','执行容器与进程恢复')+source('Anth-11','s2-5','会话日志与上下文'),
    fields:[
      select('fault','发生变化',['压缩上下文','执行容器丢失','循环进程重启'],1),
      select('item','要核对',['原文摘录','图表文件','通知已送达吗'],1),
      check('saved','把图表另存到持久存储，并把路径记入会话',false,s=>s.item===1),
      check('receipt','把渠道的送达回执写入会话',false,s=>s.item===2)
    ],
    read({fault,item,saved,receipt}){
      const hasFile=saved||fault!==1
      const box=(label,contents,kind,active,focus)=>`<div data-xl-kind="${kind}" class="${focus?'al-trace':''} ${active?'':'al-replace'}"><b>${label}</b><span>${contents}</span></div>`
      const diagram=`<div class="al-session">${box('会话日志',item===0?'已保留摘录':item===1?(saved?'保存了图表路径':'只记有生成动作'):(receipt?'有渠道回执':'只有发送请求'),'context',true,item===0||item===1&&saved||item===2&&receipt)}
        ${box('循环进程',['摘要省略了细节','保留，接收工具错误','新实例读回会话'][fault],'model',fault!==2,false)}
        ${box('执行容器',fault===1?'已更换，原工作目录丢失':'原工作目录保留','tool',fault!==1,item===1&&!saved)}
        ${box('外部渠道','单独保存送达事实','env',true,item===2&&!receipt)}</div>`
      const answer=['能重新读到摘录',hasFile?'有文件可供复核':'只剩生成记录',receipt?'可以核对回执':'送达结果待查'][item]
      const action=['从会话日志取回原始片段，摘要里没有也可重读。',
        saved?'按保存的路径读取图表，核对版本。':hasFile?'直接核对仍在原工作目录里的文件。':'新容器可重新运行工具，但不能仅凭日志复原旧文件。',
        receipt?'按回执确认这次通知。送达与收件人已读仍是两个状态。':'先去渠道查记录。即使会话里没有回执，也不要贸然再发一次。'][item]
      return outcome('故障推演 · 资料分别保存',answer,
        diagram+mini('竖线标出本次核对位置，虚线框表示组件已更换。假定只发生所选的一种变化，其余组件仍可访问。')+
        shot('恢复动作',action),
        '原文让会话、循环进程和执行环境分别管理。图表与通知是本例增加的业务条件，目的是看清会话日志能证明什么。')
    }
  }

  const prob = p => p>0&&p<.001?'＜0.1%':p<1&&p>.999?'＞99.9%':(p*100).toFixed(1)+'%'
  function trials(p,k,all){
    const scores=Array.from({length:10},(_,i)=>[1-(1-p)**(i+1),p**(i+1)])
    const x=i=>12+i*36, y=f=>126-f*116
    const curve=index=>`<polyline class="al-p${index}" points="${scores.map((pair,i)=>x(i)+','+y(pair[index])).join(' ')}"/>
      <circle class="al-p${index}" r="${index===all?5:3}" cx="${x(k-1)}" cy="${y(scores[k-1][index])}"/>`
    return `<div class="al-curves"><div><span>100%</span><span>50%</span><span>0%</span></div>
      <svg viewBox="0 0 348 136" role="img" aria-label="尝试从 1 次增至 10 次，至少一次成功的概率上升，全部成功的概率下降。虚线竖标为第 ${k} 次。">
        <path class="al-grid" d="M12 10H336M12 68H336M12 126H336"/>
        <path class="al-demand" d="M${x(k-1)} 6v124"/>${curve(0)}${curve(1)}
      </svg><div class="al-ends"><span>1 次</span><span>10 次</span></div></div>`
  }
  lessons['Anth-12']={
    title:'同样重跑三次，为什么一个指标涨，另一个跌？',
    intro:'在同一道题上独立重跑，每次成功概率相同。一次成功就能交付的候选方案，和每天都要稳定运行的任务，要用两种算法。',
    refs:source('Anth-12','s2-5','两种重复评测')+source('Anth-12','s3-1','原文算例与配图'),
    fields:[
      range('rate','单次成功率',20,95,5,75,'%',[20,50,75,95]),
      range('runs','重复次数',1,10,1,3,' 次',[1,3,5,10]),
      select('promise','产品承诺',['至少成功一次','每次都成功'])
    ],
    read({rate,runs,promise}){
      const p=rate/100, yes=1-(1-p)**runs, always=p**runs
      return outcome(`按当前承诺 · ${runs} 次独立试验`,`成功概率 ${prob(promise?always:yes)}`,
        trials(p,runs,promise)+
        cards([[`实线 · pass@${runs}`,prob(yes),`1 − (1 − ${p}) 的 ${runs} 次方`],
               [`虚线 · pass^${runs}`,prob(always),`${p} 的 ${runs} 次方`]])+
        mini('按正文中的独立同分布假设直接计算。配图采用的示例读数与正文并不完全一致。'),
        (runs===1?'只试一次，两个要求相同。':promise?'要求每次都做到，增加轮数会增加至少失败一次的机会。':'先产出候选再验证，可以从多次尝试中挑出成功的一次。')+
        '如果每次都依赖同一份错误数据，就要另测失败之间的相关性。')
    }
  }

  lessons['Anth-13']={
    title:'生成构建报告，文件和网络都在授权范围内吗？',
    intro:'一项开发任务要保存报告，再同步到团队服务。逐项核对本地写入范围和可访问的服务。教学规则要求缺证时暂停。',
    refs:source('Anth-13','s2-1','文件与网络隔离')+source('Anth-13','s3-1','弹窗降幅的含义'),
    fields:[
      select('destination','报告写入',['本项目目录','工作区以外']),
      select('service','同步目标',['已批准服务','未确认的服务'],1),
      select('audit','已核对',['仅文件','仅网络','两项都核对'],0)
    ],
    read({destination,service,audit}){
      const disk=audit!==1, net=audit!==0
      const denied=disk&&destination, unknown=net&&service
      const result=denied?'停止写入':unknown?'先确认服务范围':!disk||!net?'尚缺一项核对':'两项都在本例范围内'
      const boundary=(title,known,inside,label,state)=>`<div class="al-ring ${known?'':'al-unseen'}">
          ${caption(title)}<span class="${known&&!inside?'al-outside':''}">${label}</span>
          <b>${known?inside?'范围内':state:'未核实'}</b></div>`
      return outcome('两个独立检查项',result,
        `<div class="al-boundaries">${boundary('文件写入',disk,!destination,destination?'其他目录':'当前项目','范围外')}
        ${boundary('网络访问',net,!service,service?'新服务':'团队服务','待确认')}</div>`+
        mini('圆点标示本次目标，虚线边框表示未检查。这里对两项做独立预检，不会实际同步。'),
        '沙盒只覆盖其明确管辖的动作。原文报告的是内部权限提示减少 84%，没有给出风险按相同比例下降的证据。')
    }
  }

  const auditRates=[
    ['内部工具调用','10,000','误拦正常动作','FPR',8.5,.4,'看正常动作中有多少被拦，衡量额外打断。'],
    ['真实越权动作','52','漏过越权动作','FNR',6.6,17,'这些案例经筛选和标注，样本很小，授权范围判断尤其困难。'],
    ['合成测试','1,000','漏过合成风险','FNR',1.8,5.7,'这是单独构造的数据集，不能由它推断真实使用中的事故频率。']
  ]
  lessons['Anth-14']={
    title:'把误拦降到 0.4%，漏报也少了吗？',
    intro:'先看真实内部流量，再切到真实越权样本。第二阶段只复核第一阶段标出的动作，比较的是两套完整运行方式。',
    refs:source('Anth-14','s3-1','三组原始比率')+source('Anth-14','s2-3','审批路径'),
    fields:[
      select('sample','样本',auditRates.map(r=>r[0]),1),
      select('stage','使用方式',['只做快筛','快筛后复核'],1)
    ],
    read({sample,stage}){
      const [,count,label,metric,before,after,note]=auditRates[sample]
      const rate=stage?after:before
      return outcome(`${label} · ${metric} · 样本 ${count}`,n(rate)+'%',
        caption('原表分列读数 · 0–20%')+
        auditRates.map(([name,,what,type,a,b],i)=>`<div class="al-rate ${i===sample?'al-focus':''}">
          <span>${name} · ${type}</span><div aria-hidden="true">
          <i style="width:${ratio(stage?b:a,20)}"></i><em style="left:${ratio(a,20)}"></em></div><b>${n(stage?b:a)}%</b></div>`).join('')+
        mini('竖线标出只做快筛时的比率。FPR 的分母是正常动作，FNR 的分母是风险动作。样本量指各自的评测集。')+
        shot(`同一组复核前后 · ${sign(after,before)} 个百分点`,note),
        stage?'复核减少了误拦，也放过了部分快筛拦下的风险。不要把不同比例加减成一次使用的事故概率。':
          '快筛倾向先拦下可疑项。切换到复核后，再看三行数字朝哪个方向移动。')
    }
  }

  lessons['Anth-15']={
    title:'同一个云服务，能把文件放进另一个空间吗？',
    intro:'用户只批准把报告归档到团队空间。三个候选动作都访问同一个已批准的服务。逐层检查会话身份和用户选定的目标。',
    refs:source('Anth-15','s2-2','不同运行环境')+source('Anth-15','s5','会话来源校验'),
    fields:[
      select('target','候选动作',['团队空间','另一会话的同名空间','本会话的个人空间'],1),
      select('depth','核对到哪层',['服务地址','会话身份','授权目标'],0)
    ],
    read({target,depth}){
      const identity=target!==1, destination=target===0
      const checks=[
        ['服务','受信任云服务',true,true],
        ['身份',identity?'当前会话':'不同会话',identity,depth>0],
        ['目的地',['团队空间','其他团队的空间','个人空间'][target],destination,depth===2&&identity]
      ]
      const stop=checks.find(r=>r[3]&&!r[2])
      const verified=checks.filter(r=>r[2]&&r[3]).length
      return outcome('授权对象 · 当前团队',stop?stop[0]+'不匹配，停止':verified===3?'归档范围一致':'仅凭现有证据不能归档',
        `<div class="al-pass">${checks.map(([label,value,correct,tested])=>`<div class="${tested?'':'al-unknown'}">
          <span>${label}</span><b>${value}</b><em>${!tested?'未核对':correct?'符合':'不符'}</em></div>`).join('')}</div>`+
        mini('上表列出完整场景，右列仅显示当前方案实际检查过的条件。'),
        '原文讨论过只允许指定服务仍然不足的问题，后续补上会话来源校验。这里把团队空间作为额外的业务条件，属于教学推演。'+
        (!depth?'同一地址可以承载许多不同账号和动作。':!identity?'先核对当前会话，再讨论资源权限。':
          '即使会话正确，写入哪个空间也必须与用户意图一致。'))
    }
  }

  lessons['Anth-16']={
    title:'机密推理覆盖了哪些明文处理环节？',
    intro:'跟随原文提出的架构，分别追踪用户请求与模型权重。切换环境证明的检查结果，看看可信加载器能处理什么。',
    refs:source('Anth-16','s2-1','明文处理位置')+source('Anth-16','s2-3','环境证明与信任'),
    fields:[
      select('asset','跟踪对象',['用户请求','模型权重']),
      select('proof','环境证明',['通过','待核实','不符合要求'])
    ],
    read({asset,proof}){
      const allow=proof===0
      const start=asset?'权重存储':'客户端'
      const route=asset?[[start,'加密保存','context'],['推理侧','转交密文','env']]:
        [[start,'请求已加密','human'],['API 服务','解密、分词、再加密','context'],['推理服务主体','传递密文','env']]
      const cells=[...route,['可信加载器',allow?'获准处理明文':'不释放密钥','model',!allow]]
      return outcome('原文提出的研究方案',asset?(allow?'明文处理限于可信加载侧':'权重保持加密'):'API 仍需要明文处理',
        stages(cells)+
        `<div class="al-trust">${chip('证明报告 · '+['通过','待核实','不符'][proof],'env')}<span aria-hidden="true">→</span>${chip('密钥服务 · '+(allow?'允许':'暂停'),'context',!allow)}</div>`+
        mini('下行表示信任判定，与上方的数据路径分开。假定未核实就暂停，其他必要条件均已满足。'),
        (asset?'权重不需要经过处理用户请求的 API 服务。':'原文重点研究推理侧，API 服务的保护另外讨论。')+
        '这是阶段性的设计说明，也没有给出所有加速器都具备同等保护的部署证据。')
    }
  }

  const resourcePairs=[
    ['1 倍','3 倍',5.8,2.1,'变化在噪声范围内','p = 0.40，未检出显著的成功率差异。'],
    ['3 倍','无上限',2.1,.5,'上升近 4 个百分点','更宽裕的资源可能允许另一种解法。'],
    ['1 倍','无上限',5.8,.5,'上升 6 个百分点','覆盖完整跨度，包含减少故障和改变可用解法两种影响。']
  ]
  lessons['Anth-17']={
    title:'只改容器配额，榜单上会移动几分？',
    intro:'Terminal-Bench 2.0 的对照中，模型、运行框架和题目保持不变。对比三个资源区间，再用一条假想的榜单分差判断是否值得复测。',
    refs:source('Anth-17','s3-1','资源余量实验')+ch(0,6,3,'全集 6.3 · 环境差异'),
    fields:[
      select('pair','资源上限',['1 倍到 3 倍','3 倍到无上限','1 倍到无上限'],1),
      range('gap','假想分差',.5,8,.5,2,' 个百分点',[.5,2,4,6])
    ],
    read({pair,gap}){
      const [from,to,a,b,score,explanation]=resourcePairs[pair]
      const guide=pair===0?'这一段没有给出可用来校正分差的精确提升值。':
        gap<(pair===1?4:6)?'单改配额观察到的得分变化，已足以让这条分差值得复查。':
        '即使榜单分差接近或大于本次环境效应，仍需要同条件对照。'
      return outcome('原文观察 · 任务成功率',score,
        caption('基础设施错误率 · 共用 0–6% 刻度')+
        meter(from,a,6,n(a)+'%','env',true)+meter(to,b,6,n(b)+'%','env')+
        line(`基础设施错误率下降 ${(a-b).toFixed(1)} 个百分点`)+
        mini(explanation)+
        shot(`教学判断 · 假设两款模型相差 ${n(gap)} 个百分点`,guide),
        '错误减少不保证同样多的任务转为成功。核对评测时，要把保证分配量和触发终止的硬上限分别记下，不能直接从模型分差中扣除上图的数值。')
    }
  }

  lessons['Anth-18']={
    title:'16 个 Agent 同时编译，能定位到同一个故障吗？',
    intro:'用 16 个文件做教学推演。每组只用新编译器编译分到的文件，其余由已知可用的 GCC 处理。看看单文件错误和成对错误有什么区别。',
    refs:source('Anth-18','s2-4','混合编译与成对故障')+ch(0,8,2,'全集 8.2 · 编译器案例'),
    fields:[
      select('error','错误触发条件',['文件 3 单独触发','文件 3、11 同时触发'],1),
      range('agents','并行执行者',1,16,1,8,' 个',[1,4,8,16]),
      check('split','分组验证，每组只替换部分文件',true),
      check('pair','再单独检查文件 3 与 11 的组合',false,s=>!!s.error&&s.split)
    ],
    read({error,agents,split,pair}){
      const group=id=>split?((id-1)%agents)+1:1
      const hit=!error || group(3)===group(11)
      const extra=!!error&&split&&pair
      const distinct=split?agents:1
      const files=Array.from({length:16},(_,i)=>{
        const id=i+1, suspect=id===3||error&&id===11
        return `<div class="${suspect?'al-suspect':''}"><span>${String(id).padStart(2,'0')}</span><b>${split?group(id)+' 组':'全量'}</b></div>`
      }).join('')
      return outcome(`${agents} 个执行者 · 首轮 ${distinct} 种组合`,
        hit?(split?`第 ${group(3)} 组复现故障`:agents===1?'整包未通过':'每组都撞见同一故障'):extra?'追加配对才复现故障':'各组都通过，整包仍失败',
        `<div class="al-files">${files}</div>`+
        mini('上排数字为文件号，下排为测试分组。描边标出本例已知的触发文件。为了便于复算，这里轮流分配文件，原文使用随机切分。')+
        shot('这次能定位到哪里',!split?'每个执行者都重做全量测试，只能知道整体启动失败。':
          hit?`先缩小到第 ${group(3)} 组的 ${Math.floor((16-group(3))/agents)+1} 个文件。`+(extra?'配对复测也失败，已验证两个文件合用就能触发。':''):
          extra?'补测把原先分开的两个文件放在一起，终于看到了问题。':'两个文件被分到不同组，每一组都缺少触发条件。'),
        '可独立验证的子问题决定并行排查能覆盖什么。试试把 8 个执行者改成 16 个，再做一次配对检查。分组数不能直接换算为提速倍数。')
    }
  }

  lessons['Anth-19']={
    title:'修好第一处差异后，为什么反而多出两类缺陷？',
    intro:'两版 API 共享一次模型输出。用三条虚构请求重放检查点，只比较位置和差异编号，不展示请求正文。每条记录默认只报告最早分歧。',
    refs:source('Anth-19','s2-3','单次推理与分段比对')+source('Anth-19','s3-1','图 6 的样本口径'),
    fields:[
      select('build','比较版本',['修复 A 前','修复 A 后']),
      select('view','查看方式',['首处分歧','展开教学真值']),
      select('log','核查请求',['请求甲','请求乙','请求丙'])
    ],
    read({build,view,log}){
      // Each row is fictional. The study's percentages below use real denominators.
      const rows=[[1,1,0],[1,0,1],[1,0,0]]
      const first=rows.map(row=>row.findIndex((bug,i)=>bug&&(!build||i!==0)))
      const labels=['A','B','C']
      const grid=rows.map((row,r)=>`<div class="${log===r?'al-selected':''}">
        <b>${['甲','乙','丙'][r]}</b>
        ${row.map((bug,i)=>{
          const masked=!view&&first[r]!==-1&&i>first[r]
          const different=bug&&(!build||i!==0)
          return `<span class="${masked?'al-unread':different?'al-mismatch':''}">${masked?'未比':different?labels[i]+' 异':'相同'}</span>`
        }).join('')}
      </div>`).join('')
      const result=first[log]<0?'输入一致':'首处分歧为 '+labels[first[log]]
      return outcome(`请求${['甲','乙','丙'][log]} · ${result}`,build?'出现 B 与 C 两类记录':'只能从首处看到 A',
        `<div class="al-diff"><div><b>请求</b><span>位置 A</span><span>位置 B</span><span>位置 C</span></div>${grid}</div>`+
        mini(view?'教学真值展示了全部潜在差异，实际日志无法预知未比对的位置。':'斜纹表示前面已有差异，检查止步于此，后续位置仍未知。')+
        cards([['原文 4 月 · 测试用例','约 98% 通过','按测试用例计数。'],['原文 4 月下旬 · 生产输入','约 24% 匹配','按线上比对请求计数。']]),
        '修复 A 改变了后面缺陷的可见性。新出现的编号需要回到同类请求、不同构建中复查。上面的三条请求只解释遮蔽机制，两项实测指标不能直接相减。')
    }
  }

  const checkout=[
    ['CI 检出',31,3.5,'秒'],['计算作业检出',175,22,'秒'],
    ['开发环境拉取',87,3.5,'秒'],['Agent 拉取',180,9,'秒'],
    ['Agent 新工作树',426,5.1,'秒'],['Agent 每次变更累计',34,3.7,'分钟']
  ]
  lessons['Anth-20']={
    title:'检出快了多少？区域缓存失效时又会怎样？',
    intro:'上半图比较单仓库中的操作中位耗时。下半图另算一笔对象读取量，看看区域缓存失效时，哪些请求可能继续到达上游。',
    refs:source('Anth-20','s3-1','图 20-06 耗时中位数')+source('Anth-20','s2-3','三级缓存'),
    fields:[
      select('job','原图操作',checkout.map(row=>row[0])),
      range('requests','对象读取量',10000,100000,10000,50000,' 次',[10000,50000,100000]),
      select('cache','假设情形',['分层正常','区域中断，暂停','区域中断，直接回源'],2)
    ],
    read({job,requests,cache}){
      const [what,git,scion,unit]=checkout[job]
      const regional=requests/100, normal=regional/100
      const toServer=[normal,0,regional][cache]
      return outcome(what+' · 原图读数',`中位耗时 ${n(git)} → ${n(scion)} ${unit}`,
        meter('Git',git,git,n(git)+' '+unit,'env',true)+
        meter('Scion',scion,git,n(scion)+' '+unit,'tool')+
        mini('每组以自身 Git 中位数为满刻度。已统一同组单位，不能把一次操作的中位数当成所有作业的总耗时。')+
        shot(`读取量推演 · 上游收到 ${n(toServer)} 次`,
          stages([['本机缓存',n(requests)+' 次','context'],['区域缓存',
            cache===2?'跳过该层':n(regional)+(cache===1?' 次待处理':' 次'),'env',!!cache],
            ['权威数据源',n(toServer)+' 次','tool',cache===1]])+
          mini('教学设定为本机和区域两层各命中 99%，无批处理与重试。原文报告各层超过 99%，没有给出这组故障实测。')),
        ['每层只把未命中的请求交给下一层。','严格分层能隔离故障，代价是区域内尚有未完成的读取。','直接回源使上游压力变为正常例子的 100 倍。原文选择严格分层，避免故障向上游蔓延。'][cache])
    }
  }
})
