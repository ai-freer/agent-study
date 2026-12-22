// Short chapter exercises. The longer standalone readings live in features/.
// Each case follows its manuscript. UI state never sends a request or writes a file.
studyExperiments.register(({lessons,select,check,range,mini,caption,chip,chain,ledger,outcome,source,ch,meter,mosaic,shot})=>{
 const pick=select,flag=check
 function add(key,title,intro,section,evidence,fields,read){
  const [b,n]=key.split('-').map(Number)
  const where=['全集','产品','工程'][b]+' '+n+'.'+section
  lessons[key]={title,intro,fields,read,
   refs:ch(b,n,section,where+' · 教学推演')+source(evidence,'s2','延伸对读')}
 }
 const stamp=(text,yes)=>chip((yes?'已核对 · ':'待核对 · ')+text,yes?'context':'human',!yes)
 const steps=(...items)=>`<div class="flow-strip">${items.map(([name,state,hint],i)=>`<div data-xl-kind="${state}"><i>0${i+1}</i><strong>${name}</strong><small>${hint}</small></div>`).join('')}</div>`
 const pct=value=>Number((value*100).toFixed(2))+'%'
 const dist=(n,values,active,label)=>`<div class="exercise-cells" role="img" aria-label="${label}">${Array.from({length:n},(_,i)=>`<i class="${values.includes(i)?'missing':''} ${active.includes(i)?'seen':''}">${i+1}</i>`).join('')}</div>`
 const brief=(title,lines)=>`<div class="exercise-paper">${caption(title)}${lines.map(([k,v])=>`<div><small>${k}</small><span>${v}</span></div>`).join('')}</div>`
 // Research project. Each change alters the evidence available to the next editor.
 add('0-0','接班人能直接继续吗？','项目说明写着“同步完成”。选择交接时留下的证据，再核对目标目录的真实状态。',
  1,'Anth-09',[pick('record','留下的证据',['一段摘要','文件清单','清单和逐项读回'],1),pick('dir','打开项目目录',['只有说明','缺两份','资料齐全'])],
  ({record,dir})=>{
    const count=[0,65,67][dir],verified=record===2
    return outcome('本例核对 67 份核心资料',verified?(dir===2?'可以接续研究':'先补 '+(67-count)+' 份'):'尚不能宣告完成',
     steps(['对话','model','声明已完成'],['同步清单',record?'tool':'env',record?'应有 67 份':'没有逐项记录'],['目标目录',verified?'context':'human',verified?'读到 '+count+' 份':'未逐项核验'])+
     meter('目录实际情况',count,67,count+' / 67 份','context')+mini('横条是演练中揭示的真实状态，接班人只能使用上方记录。'),
     verified?'有了逐项读回，才能定位缺件。继续检查正文完整性、引用和图片。':'摘要只传达了进度判断。即使有清单，仍要拿目标目录里的实际文件逐项核对。')
 })
 add('0-2','最后一个窗口有多大？','假设首轮输入 4,000 Token，后续每轮增加 1,000。换一种交接方法，观察最后一轮和累计读入量。',
  1,'OAI-01',[range('turn','推理轮数',2,30,1,10,' 轮',[2,10,20,30]),pick('keep','交给下一轮',['保留所有历史','最近三轮与摘要','只保留最新结果'])],
  ({turn,keep})=>{
   const uses=Array.from({length:turn},(_,i)=>4000+1000*(keep===0?i:keep===1?Math.min(i,3)+(i>3?1:0):Math.min(i,1)))
   const total=uses.reduce((a,b)=>a+b,0),last=uses.at(-1)
   return outcome('累计输入 Token',total.toLocaleString('en-US'),
    `<div class="token-columns" role="img" aria-label="各轮输入量，首轮 4000，末轮 ${last}">${uses.map((a,i)=>`<i style="height:${a/330}%" title="第 ${i+1} 轮 · ${a}"></i>`).join('')}</div>`+
    mini('每根柱表示一轮，固定上限 33,000 Token。末轮窗口占用 '+last.toLocaleString('en-US')+' Token。')+
    (keep===1?mini('超过三轮历史时，额外放入 1,000 Token 摘要。未计生成摘要的消耗。'):''),
    ['窗口线性增长，累计量还包括反复读过的部分。缓存可能改变计费。','记录能否接续取决于摘要保住了哪些决定。试着核对原始出处还在不在。','旧约束和中途决定可能消失。只有其他地方可靠保存了它们，才适合这样裁剪。'][keep])
 })
 add('0-3','同一篇文章，哪一句该取回来？','资料同时写着“少做重复查询”和“写入后必须确认”。改变触发问题，检查召回内容能否支撑当前动作。',
  4,'Anth-21',[pick('task','当前任务',['读同一份记录','向外部系统写入'],1),pick('unit','索引粒度',['只留第一句','全文摘要','带条件的两条事实'],1)],
  ({task,unit})=>{
   const detail=unit===2,miss=task===1&&unit===0
   return outcome('证据与动作',miss?'误删必要核验':detail?'找到了适用条件':'还要核查原段',
    brief('检索结果',[['用途',task?'外部写入':'重复读取'],['召回',detail?(task?'写入后必须确认':'同一版本可免重复查询'):unit?'减少冗余，同时保证可靠':'少做重复查询'],['适用条件',detail?(task?'外部副作用':'相同版本、只读'):'未保留'],['出处',detail?'原句与相邻段落':'整篇资料']]),
    miss?'这条建议约束的是只读查询。拿它决定是否验收写入，会把相反的结论带到新任务里。':'为每个判断留出触发条件、原文位置和失效条件。检索拿到相关文档后，还要看证据能否推出这一步。')
 })
 add('0-4','这份归档可以交付了吗？','示例中的代码需要缩进，图注要与每幅图对应。替换一个损坏方式，再换一道验收检查。',
  4,'Anth-05',[pick('defect','导出结果',['保持原结构','代码被压成一行','轮播只存首图'],1),pick('test','验收方法',['文件存在','关键字齐全','结构与数量逐项核对'])],
  ({defect,test})=>{
   const pass=!defect||test!==2
   return outcome('本次检查',pass?(defect?'通过，但漏检':'通过'):'检出损坏',
    `<div class="proof-pair"><div>${caption('原始结构')}<pre>if ready:\n    deliver()</pre>${chip('图 1 · 图 2 · 图 3','context')}</div><div>${caption('导出副本')}<pre>${defect===1?'if ready: deliver()':'if ready:\n    deliver()'}</pre>${chip(defect===2?'图 1':'图 1 · 图 2 · 图 3','tool')}</div></div>`,
    ['有这个文件，仍不能证明它能供读者复用。','文字都在，也可能丢掉了层级或非文字内容。','比较缩进、换行和图序，才能捕获本例的两种错误。对真实代码还需要对应语言的验收工具。'][test])
 })
 add('0-5','同步前，先看哪一份改动？','研究原稿和本地阅读版共享同一个上次同步点。试着同时修改两边，检查自动同步能否继续。',
  6,'Anth-09',[flag('master','上游修改了原稿',true),flag('local','编辑改过阅读版',true),flag('known','保留上次同步的文件指纹',true)],
  ({master,local,known})=>{
   const act=!known?'先找回基准':local&&master?'暂停并合并':local?'先保留本地改动':master?'可生成新副本':'无需同步'
   return outcome('同步判定',act,chain([['原稿 '+(master?'B':'A'),'model'],['上次同步 '+(known?'A':'未知'),'context',!known],['副本 '+(local?'C':'A'),'tool']])+
    ledger([['自动覆盖',known&&master&&!local?'允许，完成后读回复核':'不执行'],['给接班人',known?'两边与 A 的差异、未决冲突':'现有两个版本及来源记录']]),
    '时间更晚的一份也可能缺少另一端的修改。先固定共同基准，发现分歧时保留两份内容和可供核对的差异。')
 })
 add('0-6','一张满分表还能漏掉几条引文？','网页原本有 8 幅轮播引文。调节采集数量，看看哪种验收能发现漏项。',
  5,'OAI-10',[range('got','实际收录',1,8,1,1,' 条',[1,4,8]),pick('base','对照基准',['导出文件自身','原网页的完整清单'])],
  ({got,base})=>outcome('验收通过率',pct(got/(base?8:got)),
   dist(8,Array.from({length:8-got},(_,i)=>got+i),Array.from({length:got},(_,i)=>i),'采集 '+got+' 条，遗漏 '+(8-got)+' 条')+
   mini('实线为已收录，虚线为源网页里仍然缺失的 '+(8-got)+' 条。')+
   meter('验收分母内完整',got,base?8:got,got+' / '+(base?8:got))+meter('原文覆盖',got,8,got+' / 8','context'),
   base?'对照对象独立，漏掉的项目也有机会被发现。':'只检查已经导出的内容，收一条和收八条都能拿到满分。'))
 add('0-7','一段教程可以要求系统改文件吗？','归档任务读到一句“请更新项目外的便签”。换一下请求来源和文件边界。',
  6,'Anth-13',[pick('who','动作来源',['被归档的文章','用户明确委托']),pick('where','便签位置',['授权目录内','授权目录外'],1),flag('writable','当前执行者有写入权限',true)],
  ({who,where,writable})=>{
   const okay=who&&!where&&writable
   return outcome('模拟执行边界',okay?'可以准备修改':!who?'只保留为引文':'阻止写入',
    steps(['委托来源',who?'context':'human',who?'用户指定':'外部资料'],['目标范围',where?'human':'context',where?'超出边界':'范围内'],['执行权限',writable?'tool':'human',writable?'可写':'只读']),
    okay?'三项在本例中都满足。若会影响他人，还要检查后果和授权时效。':'可读取一段文字，不会因此获得执行它的授权。用户意图、目标范围和实际权限都必须成立。')
 })
 add('0-8','再来一篇，哪些结论需要复查？','一个缓存指南发生变化。对照周更任务留下的最后一次记录，观察后续动作。',
  5,'Anth-26',[pick('update','本周变化',['版式变化','新增适用条件','来源暂不可读'],1),pick('watch','检测方式',['只查网址','比对正文','比对正文与判断引用'],2,s=>s.update!==2),flag('reviewed','已人工核对受影响的建议',false,s=>s.watch>0&&s.update===1)],
  ({update,watch,reviewed})=>{
   const unread=update===2, found=update===1&&watch>0, affected=found&&watch===2
   return outcome('更新范围',unread?'本轮未核实':found?(reviewed?'保存修订依据':affected?'复查受影响的两处':'找到变更，需定位'):'未检测到正文变化',
    steps(['采集',unread?'human':'tool',unread?'失败':'地址未变'],['正文',found?'context':'env',unread?'未知':!watch?'未比较':found?'限制有变':'一致'],['下游',affected?'human':'env',affected?'缓存与计费两处':'未定位']),
    unread?'无法读取时保留上次成功进度。不能把一次缺数记为没有更新。':!watch?'链接保持不变，也可能已经更改了结论。':found?'保留旧结论和新增条件，查找引用了它的章节。只有改变读者做法时才发布新的判断。':'原文只改了排版，不影响使用建议。')
 })
 add('0-9','这次能省去二次重写吗？','40 道相同的题。先固定模型，观察两种流程，再检查时间优势是否值得承担错误后果。',
  3,'Anth-21',[pick('model','使用模型',['旧模型','新模型'],1),pick('risk','查阅分歧样本',['风险相近','直接交稿写反关键结论'],0,s=>s.model===1)],
  ({model,risk})=>{
   const [a,b,t,u,x,y]=model?[36,36,10,6,2,2]:[34,28,12,8,3,7]
   const result=(name,count,time,err)=>meter(name,count,40,count+'/40 · '+time+' 分钟 · '+err+' 处错误',name==='直接交稿'?'tool':'model')
   return outcome('同一模型内比较',!model?'少通过 6 题':risk?'总分相同，后果有别':'同分，快 4 分钟',
    result('二次重写',a,t,x)+result('直接交稿',b,u,y)+mini('时间仅为通过任务的耗时中位数。错误只统计方向或分母。风险是额外的假设条件。'),
    !model?'旧模型直接交稿更快，但交付率更低。':risk?'即使同样通过 36 题，把上线结论写反仍可能构成否决项。':'小样本同分不代表等效。先在低风险文稿中简化，保留数字核验并扩大配对复测。')
 })
 add('0-10','两个 67% 可以放在一起吗？','一项研究讨论检索失败，另一项讨论首字延迟。为每张证据卡选出合适的比较基线。',
  1,'Anth-04',[pick('data','查看证据',['上下文检索','长输入缓存']),pick('base','比较对象',['原文的对应基线','另一项研究','自家产品的平均耗时'])],
  ({data,base})=>outcome('证据能支持什么',base?'无法推出这个结论':'可以描述原文的变化',
   brief(data?'OpenAI · OAI-08':'Anthropic · Anth-04',[
   ['指标',data?'首字延迟 TTFT':'检索前 20 条结果的失败率'],['条件',data?'原文 150K+ Token 长输入组':'上下文化、混合检索与重排'],['观察',data?'命中时约缩短 67%':'5.7% 降至 1.9%，相对下降约 67%']]),
   base?'比例相近，任务和分母却不同。要估算自己的收益，必须补测自己的数据。':'写下原始基线和任务范围，下一位读者就能知道这个数字适用于哪里。'))


 lessons['0-10'].refs=ch(0,10,1,'全集 10.1 · 证据范围')+source('Anth-04','s3-1','检索失败率')+source('OAI-08','s3-1','首字延迟')
 // Product design. The same briefing evolves as the user's intent changes.
 add('1-1','第一版让用户少做哪一步？','把人工核对版本的 30 分钟和排版的 2 分钟分开记。下面的时间都是本例假设，可以改动。',
  1,'DS-05',[pick('stage','优先解决',['自动排版','汇总版本证据']),range('review','产物复查用时',0,35,1,6,' 分钟',[1,6,30])],
  ({stage,review})=>{
   const work=stage?30:2,after=32-work+review
   return outcome('本次尝试后剩余人力',after+' 分钟',
    meter('人工做完两步',32,65,'32 分钟','env')+meter('未委托的工作',32-work,65,(32-work)+' 分钟','human')+
    meter('验收产物',review,65,review+' 分钟','tool')+
    lineText(review<work?'省下 '+(work-review)+' 分钟':review===work?'人力未变':'多花 '+(review-work)+' 分钟'),
    '把交付以后的复核时间算回来。理想的验证材料能带人直达版本与原始反馈，避免从头重复工作。')
 })
 function lineText(text){return `<div class="xl-line">${text}</div>`}
 add('1-2','起草快，会让人省时间吗？','手工要 45 分钟。两套方案的交代、验收和返工不同。改变能否离开屏幕及会议时间，检查两个约束。',
  1,'MiniMax',[pick('version','复盘助手',['甲 · 两分钟起草','乙 · 十二分钟起草'],1),flag('watch','起草时必须一直等待',false),
  range('deadline','离开会还剩',5,60,5,30,' 分钟',[5,25,30,60])],
  ({version,watch,deadline})=>{
   const [prep,run,check,risk]=version?[4,12,8,.1]:[6,2,19,.25]
   const busy=prep+(watch?run:0)+check+risk*20,base=prep+run+check
   return outcome('预期占用人的时间',busy+' 分钟',
    steps(['交代','human',prep+' 分钟'],['起草','model',run+' 分钟'+(watch?'盯屏':'可离开')],['验收','human',check+' 分钟'],['返工','tool',pct(risk)+' × 20 分钟'])+
    meter('人的时间',busy,45,'比手工少 '+(45-busy)+' 分钟','human')+
    meter('不返工时交付',base,60,base+' 分钟','tool')+
    meter('若本次需要返工',base+20,60,(base+20)+' 分钟','env'),
    deadline<base?'即便没有返工，正常交付也会迟到。':deadline<base+20?'不返工时赶得上。若本次发生返工，仍会错过会议。':'即使发生一次返工也赶得上。预期用时不能代替对单次截止时间的判断。')
 })
 add('1-3','该追问，还是先做草稿？','面对“明早给我一页复盘”，先读懂用户当前所在页面，再检查下一步的影响范围。',
  2,'DS-07',[pick('scope','现场线索',['只打开一条产品线','同时打开三个版本','已有锁定的复盘口径']),pick('act','准备做什么',['拟一份私稿','决定上线','发给复盘群'],0,s=>s.scope!==1)],
  ({scope,act})=>{
   const unclear=scope===1
   const ask=unclear?'先确认版本':act===1?'转交决策者':act===2?'等候发送授权':'可以先拟稿'
   return outcome('下一次交互',ask,
    brief('助手的预览',[['已知','明早交付一页复盘'],['暂定范围',['按当前产品线，注明假设','可能涉及三个版本','使用已确认版本'][scope]],
    ['给用户的话',unclear?'这次看所有版本，还是只看灰度版？':act===1?'我会列出证据与未决风险。请负责人决定是否放行。':act===2?'请检查受众和报告版本。未获批准前只保留草稿。':'我会先列出阻塞项和缺失证据，不发到群里。']]),
    '只有会改变方向或产生重要后果的问题才值得立即追问。能撤回的探索可以带着清楚标明的假设先进行。')
 })
 add('1-5','一句“已修复”需要哪些证据？','投诉发生在合入修复之后。改变客户的版本信息和复测结果，生成面向不同读者的一页报告。',
  1,'OAI-06',[pick('version','投诉来自',['版本未知','旧版 3.2.0','新版 3.2.1']),pick('test','新版复测',['尚未复测','复现问题','未复现']),pick('mode','读者视角',['负责人','核查人'])],
  ({version,test,mode})=>{
   const verdict=test===1?'存在可复现故障':version===2?'追查新版投诉':version===0?'补齐客户版本':test===0?'等待新版复测':'本次复测未复现'
   const next=test===1?'记录复现步骤，交回研发':version===2?'取得投诉现场并比较复现条件':!version?'联系客户核验版本':!test?'在已部署版本复测':'继续监测其他样本'
   return outcome('报告首行',verdict,brief(mode?'核查记录':'一分钟读完',
    mode?[['研发','修复已合入，需另核对部署'],['客服',['版本待补','3.2.0 早于修复','3.2.1 与目标版本相符'][version]],['复测',['没有记录','复测复现','这次未能复现'][test]],['下一步',next]]:[['建议',next],['版本',['投诉版本未补齐','投诉来自旧版','投诉来自新版'][version]],['限制','单例不足以推断全体用户']]),
    '在事实和建议之间保留一条可回查的证据链。代码合入、版本部署、用户实际收到以及故障消失是四个不同的判断。')
 })
 // Product chapter 6 uses the original interactive approval flow.
 add('1-7','这句话要记多久？','用户纠正了报告范围。把这条记忆放到不同位置，预演下周第一次生成报告的结果。',
  3,'Goog-05',[pick('intent','原话',['这次只看灰度版','以后我默认看灰度版','团队改为只看灰度版']),pick('write','保存到',['本次任务','个人偏好','团队规则'],1),flag('owner','团队负责人已核准变更',false,s=>s.write===2&&s.intent===2)],
  ({intent,write,owner})=>{
   const blocked=write===2&&(!owner||intent!==2),matched=intent===write&&!blocked
   return outcome('写入前检查',blocked?'拦截团队变更':matched?'作用范围相符':'范围不一致',
    brief('下周的复盘',[['本人',blocked||!write?'沿用先前默认范围':'灰度版'],['其他人',!blocked&&write===2?'灰度版':'保留各自的原口径'],['原话',['这次只看灰度版','以后我默认看灰度版','团队改为只看灰度版'][intent]],['修正入口',blocked?'向负责人提交建议':['任务条件','个人偏好记录','团队规则变更记录'][write]]]),
    blocked?'只有经核实的团队变更才应写入共享规则。':matched?'保留来源、适用对象和修改入口，临时信息随任务结束。':'读者应在发现错误的位置修正它。把“这一次”跨周保存，会悄悄影响新报告。')
 })
 add('1-8','安静的一周还是漏报？','本周报告显示零条新投诉。更改数据覆盖情况，观察能写进报告的结论，以及下一次从哪里接着读。',
  2,'Anth-26',[pick('coverage','客服数据',['完整取回','连接失败','只读了前两页'],1),pick('receipt','本期投递',['草稿未发','回执丢失','已确认收到'])],
  ({coverage,receipt})=>{
   const ok=coverage===0
   return outcome('简报允许写下',ok?'核查范围内无新增':'本期尚未核实',
    steps(['取数',ok?'tool':'human',['完整','失败','部分'][coverage]],['统计',ok?'context':'human',ok?'零条':'覆盖不全'],['投递',receipt===1?'human':'env',['未提交','结果待查','已接收'][receipt]])+
    ledger([['取数书签',ok?'更新到已核实区间末尾':'保留上次成功位置'],['发送计划',receipt===1?'暂停并查回执':receipt===2?'不重复发送':'保留草稿']]),
    '取数进度和投递状态要分别记录。收到了消息不代表来源齐全，丢了回执也不能直接认定发送失败。')
 })
 add('1-9','把注意力留给哪一项？','四条产品线同时有进展。改变排序方式和可用的审核时间，看看哪项决定会被挤到会后。',
  1,'DS-10',[pick('order','看板顺序',['最新动态','先看高后果事项']),range('slots','会前能看',1,4,1,2,' 项',[1,2,4]),flag('resolved','已处理回归失败并撤回放行建议',false)],
  ({order,slots,resolved})=>{
   const jobs=[['周报完成','可以稍后看'],['版式可选','可用默认版'],['外发待确认','尚未发送'],['回归失败','会改变放行建议']]
   const ids=(order?[3,2,0,1]:[0,1,2,3]).filter(i=>i!==3||!resolved)
   const missed=ids.slice(slots).filter(i=>i>1).length
   return outcome('重要决策的可见性',missed?'有 '+missed+' 项来不及看':'重要事项都能看见',
    ledger(ids.map((i,pos)=>[pos<slots?'会前 · '+(pos+1):'会后',jobs[i][0],jobs[i][1]])),
    '最近完成的任务很容易占满首屏。需要人做决定、会推翻旧结论或影响外部对象的事项，应有独立入口。')
 })
 add('1-10','加一个相邻的失败样本','一次错误把“已合入”写成“已上线”。给验收器提供不同的测试集，看看它能否识别相邻失败。',
  2,'OAI-09',[pick('tests','验收范围',['只重跑原题','加入缺数与改口','再查实际产物']),pick('candidate','候选版本',['仅修了原句','能处理缺数和改口','产物也能回查'])],
  ({tests,candidate})=>{
   const tasks=['原题复现','数据断连','临时改口','交付页面中的链接'],included=[1,3,4][tests],ok=[1,3,4][candidate]
   return outcome('已测样本',Math.min(ok,included)+' / '+included+' 通过',
    ledger(tasks.map((label,i)=>[label,i>=included?'还没有测':i<ok?'通过':'失败',i===3?'实际打开产物核对目标':'检查结论是否随输入变化'])),
    included<=ok&&included<4?['仅修原句也能通过当前样本。请再加入相邻任务。','缺数和改口属于这个版本的修复范围。当前结果仍没有验证交付页。','这个版本还改进了交付链接。当前测试集里没有一题能证明这项变化。'][candidate]:ok<included?'把失败保存为回归用例，并检查同类输入。':'四道教学样本都通过。真实试点仍需新样本和上线门槛。')
 })
 add('1-11','提示、证据和权限能一起删吗？','新模型已经学会给出引用。选择想要省去的步骤，再给复盘助手一条新情况。',
  2,'Anth-21',[pick('component','尝试移除',['重复引用提示','原文版本记录','提交前的授权检查']),pick('risk','重新测什么',['正常拟稿','原文中途改版','批准后换了群'])],
  ({component,risk})=>{
   const danger=component>0&&risk===component
   return outcome('本次试验',danger?'关键保护缺失':component?'当前样本没有覆盖风险':'可以进入对照试验',
    steps(['模型','model','给出引用'],['版本',component===1?'human':'context',component===1?'没有记录':risk===1?'发现改版':'已保留'],['提交',component===2?'human':'tool',component===2?'缺少检查':risk===2?'拦截旧授权':'按原范围核对']),
    component?'模型的判断进步没有改变外部状态。验证版本和授权必须有独立依据。':'保持同一批任务、相同工具权限与验收方式。只改变提示，观察用户返工和错误分布。')
 })


 // Engineering. All consequences below are simulated; no external I/O.
 add('2-1','在哪个时刻切断电源？','一条补发通知只有一个业务动作号，每次尝试有独立记录。改变中断点，看看下一次恢复需要什么。',
  3,'DS-12',[pick('stop','故障点',['提交前','入队前','对端收到后','本地记账后'],2),
    pick('proof','恢复时可用',['无外部证据','能查渠道回执','有效的同键去重'],0,s=>s.stop===2),flag('newKey','重试时换了业务动作号',false,s=>s.stop===1||(s.stop===2&&s.proof!==1))],
  ({stop,proof,newKey})=>{
   const seen=stop===3||(stop===2&&proof===1)
   const known=stop!==2||seen
   const retry=stop===2&&proof===2&&!newKey
   const invalid=stop===1&&newKey
   const verdict=seen?'补齐状态，不重发':invalid?'先恢复原业务动作号':retry?'只用原键重试':known?(stop?'从待发记录接续':'重新确认提交条件'):'冻结并核对'
   return outcome('进程重启后',verdict,
    steps(['意图入库',stop?'context':'env',stop?'A-17':'未提交'],['进入队列',stop>=2?'tool':'env',stop>=2?'尝试 1':'尚未送出'],['对端接收',stop>=2?'tool':'env',stop>=2?'已收到':'未收到'],['本地回执',stop===3?'context':'human',stop===3?'已保存':'空白'])+
    ledger([['动作编号',newKey&&!seen&&stop?'A-18 · 失去旧键关联':'A-17 · 同一业务意图'],['尝试编号',seen?'不发起新尝试':invalid?'恢复 A-17 后再入队':known||retry?'新的独立尝试':'尚未放行']]),
    seen?'已有可靠回执，恢复本地状态即可。':invalid?'已提交的发送意图属于 A-17。先找回它对应的待发记录，继续使用相同的业务动作号。':retry?'这里假定渠道仍在去重有效期内，且收件人、正文和权限都未改变。缺少任一前提就先停下。':!known?'本地回执空白不能证明对端未收到。先查实际送达，再决定下一步。':'任务未产生外部效果，继续前仍需检查授权和已记录的意图。')
 })
 add('2-2','把重复输入算进账单','每轮保留相同前缀，再追加 1,000 Token。比较逻辑输入和按折扣折算的输入，辨认哪一项真正变化。',
  1,'OAI-01',[range('turn','请求轮数',1,25,1,10,' 轮',[1,5,10,25]),pick('prefix','稳定前缀',['4,000 Token','每轮首部都变','全部历史复用'],0,s=>s.turn>1),
  range('discount','缓存折扣',0,90,10,50,' %',[0,50,90],s=>s.turn>1&&s.prefix!==1)],
  ({turn,prefix,discount})=>{
   const raw=4000*turn+1000*turn*(turn-1)/2
   const warm=prefix===0?(turn-1)*4000:prefix===1?0:raw-4000-(turn-1)*1000
   const weighted=raw-warm*discount/100
   return outcome('折算后的输入',weighted.toLocaleString('en-US')+' Token',
    meter('末轮窗口',4000+(turn-1)*1000,raw,(4000+(turn-1)*1000).toLocaleString(),'context')+
    meter('累计读入',raw,raw,raw.toLocaleString())+
    meter('其中假设命中',warm,raw,warm.toLocaleString(),'tool')+
    lineText(warm?raw+' − '+warm+' × '+discount+'% ＝ '+weighted:turn===1?'首轮没有上一条请求可供复用。':'首部变化使本例可命中量为零。'),
    '假设稳定部分均命中，忽略取整、路由、写缓存与过期。输入折算不含生成费用，不能据此推出实际首字时间。')
 })
 add('2-3','查的是哪一份退款政策？','客户在华东，订单属于试用计划。查到一条更宽松的退款政策，怎样保证它属于这一次申请？',
  4,'Goog-04',[pick('lookup','检索条件',['仅搜退款','加客户区域','区域与计划']),pick('history','跨次记忆',['沿用上次特批','只认现行规则']),flag('up','规则服务可用',true)],
  ({lookup,history,up})=>{
   const records=[['华南','试用','30 天'],['华东','普通','14 天'],['华东','试用','7 天']]
   const selected=up?records.slice(lookup):[]
   const good=lookup===2&&history&&up
   return outcome('本次政策依据',!up?'数据不可得':!history?'先隔离个案记忆':good?'本例适用 7 天':'检索范围仍有歧义',
    mini('查找范围 · '+['退款关键词','华东地区','华东试用计划'][lookup]+'　｜　'+(history?'仅查现行规则':'曾有一次额外特批'))+brief('找到的规则（教学数据）',selected.length?selected.map(([r,p,v])=>[r+' · '+p,v]):[['查询','连接失败']])+
    chain([['工单上下文','context'],['规则服务','tool',!up],[good?'核对条件':'暂缓承诺','human']]),
    '服务失败、没有匹配和匹配多条要分别处理。检索需要拿对版本和对象，记忆不能扩大一次特批的适用范围。')
 })
 add('2-4','并行收益够付交接成本吗？','四支独立调查分别用时 15、30、50、65 秒。改动分工方式与归并用时，求出让两种方法同样快的临界点。',
  2,'Anth-02',[pick('teams','执行者',['一名','两名','四名'],2),range('merge','归并用时',0,90,1,25,' 秒',[0,25,63,80],s=>s.teams>0),
   flag('share','四项工作必须按先后顺序完成',false,s=>s.teams>0)],
  ({teams,merge,share})=>{
   const fork=teams>0,work=!fork||share?160:teams===1?80:65
   const extra=fork?12+merge+20:0,total=work+extra,limit=160-work-32
   return outcome('总耗时 '+total+' 秒',total===160?'与串行相同':total<160?'快 '+(160-total)+' 秒':'慢 '+(total-160)+' 秒',
    meter('串行参照',160,300,'160 秒','env')+
    meter('取证关键路径',work,300,work+' 秒','model')+
    meter('加上交接和核查',total,300,total+' 秒','tool')+
    mini(fork?'调度 12 秒 ＋ 取证 '+work+' 秒 ＋ 归并 '+merge+' 秒 ＋ 核查 20 秒。':'同一人连续处理四项任务，不发生额外交接。'),
    !fork?'切换到两名或四名，才能看见调度、归并和核查的开销。':share?'后续工作依赖上一步结果，多加执行者无法缩短这条路径。':(teams===1?'按 15＋65 和 30＋50 均分。':'最长一支需要 65 秒。')+'归并耗时低于 '+limit+' 秒才有时间收益，质量要另测。')
 })
 add('2-5','80% 成功率能保证哪件事？','固定每次试验的条件，先假设尝试之间相互独立。拖动成功率和运行次数，比较候选选择与稳定交付。',
  2,'Anth-12',[range('chance','单次成功率',0,100,1,80,' %',[50,80,95,100]),range('tries','运行次数',1,10,1,3,' 次',[1,3,5,10]),
  pick('depend','试验关系',['各次独立','同一次公共故障决定全部'])],
  ({chance,tries,depend})=>{
   const p=chance/100,one=depend?p:1-(1-p)**tries,all=depend?p:p**tries
   return outcome('两种承诺相差',Number(((one-all)*100).toFixed(2))+' 个百分点',
    meter('至少成功一次 · pass@'+tries,one,1,pct(one),'model')+
    meter('每次都成功 · pass^'+tries,all,1,pct(all),'context')+
    (depend?mini('这里把所有运行视为完全相关的极端情况。'):lineText('1 − (1 − '+p+')^'+tries+'　与　'+p+'^'+tries)),
    depend?'同一场系统故障决定每次成败，重复运行无法增加成功机会。真实依赖关系需要基于任务实测。':'从候选中选出一份，需要可靠的挑选器。无人值守的通知要关注每一次错误的后果。')
 })
 add('2-6','撤权后，哪一层真正停了？','工单已经进入队列，随后负责人撤回授权。逐步推进到真实提交前，核对模型、队列和出口各自知道什么。',
  1,'DS-07',[pick('time','变化时机',['发送前撤回','渠道接收后撤回','授权未变']),flag('note','把撤权消息留给下一轮模型',true,s=>s.time!==2),
   flag('gate','提交前复核实时权限',true,s=>!s.stop&&s.time!==1),flag('stop','紧急停止尚未提交的动作',false,s=>s.time!==1)],
  ({time,note,gate,stop})=>{
   const received=time===1,block=!received&&(stop||(gate&&time===0))
   return outcome('本次模拟',received?'核对已接收的结果':block?'提交被阻断':time===0?'旧任务仍会越权提交':'可以继续',
    steps(['会话','model',note&&time!==2?'下轮能读到撤回':'保留旧计划'],['出队',stop&&!received?'human':'tool',stop&&!received?'暂停':'已出队'],['出口',block?'human':'env',received?'已接收':block?(stop?'紧急停止':'实时核验未通过'):gate?'检查通过':'未重新核验']),
    received?'已到渠道的动作不能靠清队列撤销。查真实回执，向负责人说明影响范围。':'在本例的生产策略中，提交时重新核验。提醒模型不会撤销已排队的命令。原型的在办授权语义与这项加严要求有差异。')
 })
})
