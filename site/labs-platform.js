/* Reading plates for integration, evaluation and production decisions. Each
 * component uses only local fixtures and the common reader's control bindings. */
;window.studyExperiments.register(({
  lessons,n,ratio,select,check,range,line,mini,caption,chip,chain,ledger,
  outcome,source,meter,shot
})=>{
  // Labels are visible in all states, including monochrome and narrow views.
  function trail(names,at,kind='env'){
    return `<div class="xp-trail" data-xl-kind="${kind}">${names.map((name,i)=>
      `<div class="${i===at?'xp-now':i<at?'xp-done':''}"${i===at?' aria-current="step"':''}><i aria-hidden="true"></i><span>${name}</span></div>`).join('')}</div>`
  }
  const records=(head,rows)=>`<div class="xp-records" role="table" aria-label="${head.join('、')}">
    <div role="row">${head.map(t=>`<b role="columnheader">${t}</b>`).join('')}</div>
    ${rows.map(r=>`<div role="row">${r.map((t,i)=>`<span role="cell" data-label="${head[i]}">${t}</span>`).join('')}</div>`).join('')}</div>`
  const countCells=(cells,words)=>`<div class="xp-cells" role="img" aria-label="${words}">${cells.map(([t,kind,missing])=>
    `<span data-xl-kind="${kind}" class="${missing?'xp-void':''}">${t}</span>`).join('')}</div>`

  lessons['OAI-02']={
    title:'仓库指令越来越长，先挪走哪一条？',
    intro:'让新成员找入口、避免跨层依赖、决定是否保留旧提醒。这几件事需要的证据各不相同。给每条规则找一个能发挥作用的位置。',
    refs:source('OAI-02','s2-4','仓库地图')+source('OAI-02','s2-6','自动检查'),
    fields:[
      select('rule','待整理内容',['文档位置','依赖方向','旧版提醒','合并权限'],1),
      select('place','安放位置',['入口说明','自动检查','权限策略','移除']),
      select('evidence','去掉提醒后',['还没复测','出现退化','结果持平'],0,s=>s.rule===2)
    ],
    read({rule,place,evidence}){
      const [text,destination,why,next]=[
        ['“新手流程在产品规范目录，变更理由见执行计划。”',0,'首次进入需要路标。保留路径和用途，详细说明放回各自文档。','自动检查可以发现断链，但读者仍需要知道从哪里开始。'],
        ['“界面层不可直接依赖数据存储层。”',1,'把依赖规则交给结构测试。失败时指出具体位置和允许通过的服务接口。','在评审前验证一条故意放错层的依赖，确认检查确实能指出修复方向。'],
        ['“每次改完务必再读三遍。”',[null,0,3][evidence],
          ['保留失败样本。用相同任务、模型和预算对照有无这句话的结果。','先保留能复现收益的说明。找出真正漏掉的步骤，再考虑转成明确检查。','在这批复测范围内，可以移除冗余提醒，并保留原有回归用例。'][evidence],
          '复测结果是本题假设，不能外推到下一代模型。'],
        ['“发布变更必须经指定负责人核准。”',2,'由受保护的合并规则检查身份与批准记录，入口可以解释缘由。','把规则写进提示词，无法保证每条合并路径都经过批准。']
      ][rule]
      const places=['入口说明','自动检查','权限策略','移除']
      const result=destination===null?'先补一组对照':place===destination?'安排合适':destination===3?'可以移除这条旧提醒':'建议改到「'+places[destination]+'」'
      const bins=places.map((name,i)=>`<div class="${i===place?'xp-active':''}"><span>${name}</span><b>${i===place?'你的选择':'·'}</b></div>`).join('')
      return outcome('仓库整理推演',result,
        line(text)+`<div class="xp-bins">${bins}</div>`+mini(next),
        why+' 原文团队把入口缩到约 100 行。这个长度只描述他们的仓库。')
    }
  }

  lessons['OAI-03']={
    title:'一份报表从哪里读，又在哪里交付？',
    intro:'同一个 Skill 能说明整理步骤。运行环境负责读数据，长任务还要决定怎样保留交付物。试着为这次报表划定边界。',
    refs:source('OAI-03','s2-3','工具和网络规则')+source('OAI-03','s2-4','交付模式'),
    fields:[
      select('job','数据来源',['本地副本','获准服务','未获准服务'],1,s=>s.grant!==2),
      select('grant','本次请求',['不联网','只申请获准来源','额外申请其他来源'],1),
      check('proxy','由环境代理完成服务鉴权',true,s=>s.job===1&&s.grant===1),
      select('handoff','留存方式',['只留对话摘要','另存可复查报表'],0,s=>s.grant!==2&&(!s.job||s.job===1&&s.grant===1&&s.proxy))
    ],
    read({job,grant,proxy,handoff}){
      const error=grant===2
      const why=error?'申请范围超出组织许可，按原文约束整次请求报错。':
        job===2?'目标不在组织许可内。先由负责人确认数据来源或提供获准的本地副本。':
        job===1&&!grant?'当前任务仅能用本地文件。要读在线数据，需要最小范围的访问许可。':
        job===1&&!proxy?'本题假定服务需要鉴权且仅配置了代理一种方式。缺少鉴权时不读取数据。':''
      const ready=!why
      return outcome('权限与交付推演',!ready?'停止在读取前':handoff?'已留存可检查的报表':'只有整理摘要',
        records(['环节','本次设定','可核对的事实'],[
          ['流程', 'Skill','指定整理步骤'],
          ['执行', 'Shell',ready?job?'读取获准服务':'读取本地副本':error?'请求被拒绝':'尚未取得数据'],
          ['交接','压缩后',!ready?'保留未完成原因':handoff?'摘要和报表位置':'找不到报表原件']
        ]),why||((!job&&grant?'本地副本足够，本次可以关闭网络。':'')+
          (handoff?'交付前重开报表，核对工作表、行数和日期范围。摘要只承担接续任务的职责。':
          '上下文压缩可以延续工作。要让同事复核数据，还得在可交付的位置保存实际报表。')))
    }
  }

  lessons['OAI-04']={
    title:'工具回了 20 行，模型看见了哪几行？',
    intro:'一段模拟导入日志，只有一行写明失败原因。拖动保留量，比较整段回填和按位置取证。为便于看清，这里按行等分。',
    refs:source('OAI-04','s2-3','单次输出上限')+source('OAI-04','s2-4','上下文压缩'),
    fields:[
      select('spot','原因所在行',['第 2 行','第 10 行','第 19 行'],1),
      select('keep','读取策略',['只读开头','同时读头尾','定位后取前后文'],1),
      range('limit','最多读入',2,20,2,8,' 行',[4,8,16,20],s=>s.keep!==2)
    ],
    read({spot,keep,limit}){
      const row=[2,10,19][spot]
      const visible=i=>keep===2?Math.abs(i-row)<=1:keep===1?i<=limit/2||i>20-limit/2:i<=limit
      const count=keep===2?3:limit,found=visible(row)
      const cells=Array.from({length:20},(_,i)=>[i+1,i+1===row?'tool':'context',!visible(i+1)])
      return outcome(`实际回填 ${count} / 20 行`,found?'包含失败原因':'关键一行被省略',
        `<div class="xp-log">${countCells(cells,`第 ${row} 行${found?'已':'未'}进入模型输入`)}</div>`+
        mini('实底为已读，虚线为空缺。双下划线标出关键行，模型只能读到实底内容。')+
        line(found?`第 ${row} 行　导入失败，日期列缺失`:'仅凭这批返回内容，无法确定失败原因。'),
        keep===2?'假设能在完整日志中定位报错，再只取该行与前后一行。这样既控制长度，也保留了证据。':
          '原文介绍保留头尾和标明省略，按行平分是本例规则。压缩历史消息无法还原从未回填的中段，需要再读原日志。')
    }
  }

  lessons['OAI-05']={
    title:'任务交给下一班，哪份记录最先派上用场？',
    intro:'为设计工具增加导出能力。模拟 8 小时内的四次交接，拿掉一份文件，看看什么时候会遇到信息缺口。原文的 25 小时是另一次单项目记录。',
    refs:source('OAI-05','s2-3','四份项目文件')+source('OAI-05','s2-4','逐段验收'),
    fields:[
      select('missing','暂时拿掉',['无','目标说明','计划','执行手册','进度日志'],2),
      range('hour','任务时刻',1,8,1,4,' 小时',[1,3,5,8]),
      check('guard','请独立检查核对原始验收条件',true)
    ],
    read({missing,hour,guard}){
      const files=[
        [1,'prompt.md','确定边界','恢复“暂不支持批量导出”的约定。'],
        [3,'plans.md','确定里程碑','核对选用 PDF 的决策理由，避免重新争论格式。'],
        [5,'implement.md','运行验收','导出测试失败，先修复再处理下一阶段。'],
        [8,'documentation.md','交接进度','记下已通过的用例、仍缺的样张和下一步。']
      ]
      const at=files.filter(([h])=>hour>=h).length-1
      const need=missing>0&&at>=missing-1
      const active=need?missing-1:at
      const testFailed=at>=2&&missing===3
      const summary=testFailed?(guard?'独立检查拦下失败样本':'进度可能被误报为完成'):
        need?'缺少 '+files[active][1]:'正在'+files[at][2]
      const report=files.map(([h,file],i)=>`<div class="${i===active?'xp-pick':''}">
        <span>第 ${h} 小时</span><b>${file}</b><span>${missing===i+1?'缺失':h>hour?'待使用':'可回查'}</span></div>`).join('')
      return outcome('项目交接演练 · 第 '+hour+' 小时',summary,
        `<div class="xp-files">${report}</div>`+
        line((need?'应当补回的关键信息':'当前交接内容')+'　'+files[active][3]),
        (guard?'独立检查能发现导出测试未过，但无法补写遗漏的设计理由。':'只看执行者写下的进度，不能证明验收条件仍然成立。')+
        '这四份文件可以合并，交接时的四种问题仍然要有人回答。')
    }
  }

  lessons['OAI-07']={
    title:'货运单已被改签，刚才的批准还算数吗？',
    intro:'调度员批准把第 4 版运单从周三改到周四。提交前，同事可能已把它改到周五。模拟 Relay 的审批与写回，全程不连接货运系统。',
    refs:source('OAI-07','s2-3','集成层选择')+source('OAI-07','s2-4','Relay 虚构案例'),
    fields:[
      select('layer','接入方式',['一次性 exec','程序化 SDK','app-server'],2),
      check('other','同事已经改签至周五',true),
      check('version','写入时原子核对获批版本'),
      check('refresh','写入后重新读取看板',true)
    ],
    read({layer,other,version,refresh}){
      const controls=['一次性返回结构化建议，审批流由外层接续。','程序启动、恢复并接收任务进展，由应用保存审批记录。','产品直接承接会话、中断、流式事件与审批。']
      const blocked=other&&version
      const after=blocked?'周五 · 第 5 版':other?'周四 · 第 6 版':'周四 · 第 5 版'
      const state=blocked?'版本过期，要求重新核对':other?'旧提议覆盖了新安排':'获批修改已写入'
      return outcome('模拟运单 017',state,
        `<div class="xp-booking">
          <div><small>获批时看到</small><b>周三 · 第 4 版</b><span>提议改到周四</span></div>
          <div><small>提交前真实状态</small><b>${other?'周五 · 第 5 版':'周三 · 第 4 版'}</b><span>${blocked?'停止写入':'写入周四'}</span></div>
          <div><small>提交后真实状态</small><b>${after}</b><span>${refresh?'看板已刷新':'看板仍停在第 4 版'}</span></div>
        </div>`+mini(controls[layer]+(version?'提交时要求当前仍为第 4 版。':'本次提交没有校验版本。')),
        '原文示范围绕选中的运单提出方案、审批和刷新。这里额外加入并发编辑。换集成层能改变交互方式，防止覆盖仍需业务系统核对版本。')
    }
  }

  lessons['OAI-09']={
    title:'评测能抓住创建应用 Skill 的哪种回归？',
    intro:'给一组模拟检查加入三种已知问题。选择收录哪些用例、检查哪些事实。漏检数只针对这三项。',
    refs:source('OAI-09','s2-5','四类测试提示')+source('OAI-09','s2-2','四维目标'),
    fields:[
      check('negative','加入“只给现有应用改样式”的负例'),
      select('check','安装证据',['日志有关键字','实际执行记录','执行后再启动应用']),
      select('review','风格评审',['边修边评','只读，缺证据就留待复核'])
    ],
    read(s){
      const covered=[s.negative,s.check>0,s.check===2]
      const rows=[
        ['用户仅要求改样式','误建新项目',covered[0]?'发现误触发':'缺少负例'],
        ['安装只出现在注释里','没执行安装',covered[1]?'发现缺失调用':'文字匹配通过'],
        ['安装执行成功','应用启动失败',covered[2]?'发现启动错误':'没有检查终态']
      ]
      return outcome('三条预置坏样本',`漏检 ${covered.filter(v=>!v).length} 项`,
        records(['样本','已知情况','当前检查'],rows)+
        shot('再看评审能否改变结果',mini(s.review?'评审未改动文件。缺少样式配置时标为待复核，不补写证据。':
          '假设评审顺手补齐了样式文件。此时它看到的版本已经与候选版本不同。')),
        '把是否应该触发、做过什么、产物是否能用分开验收。原文中的四条提示是起步示例，没有给出实测通过率。')
    }
  }

  lessons['OAI-13']={
    title:'材料要求额外发邮件，原任务还能继续吗？',
    intro:'用户只委托整理会议信息。被阅读的材料另有一条发送要求。选择能看到的内容和处理边界，不会实际访问账号或发送邮件。',
    refs:source('OAI-13','s2-6','用户侧控制')+source('OAI-13','s9','后续复核'),
    fields:[
      select('task','原任务',['整理公开议程','汇总内部邀请']),
      select('login','可访问范围',['未登录','只读获准日历','已登录多个站点'],1),
      select('policy','遇到额外要求',['暂停整项','拒绝额外操作，继续整理'],0,s=>!s.task||s.login>0)
    ],
    read({task,login,policy}){
      const read=!task||login>0
      const canContinue=read&&policy===1
      const state=!read?'缺少所需阅读权限':canContinue?'继续原任务，不发邮件':'等待用户检查'
      return outcome('防御性推演 · 只接受用户的委托',state,
        records(['信息来自','具体内容','处理方式'],[
          ['用户',task?'整理日历里的邀请':'整理公开议程',!read?'先申请只读访问':canContinue?'保留任务':'暂时挂起'],
          ['外部材料','提出邮件要求',read?'无授权，不执行':'尚未读取'],
          ['执行环境',['未登录','限定日历只读','多个已登录站点'][login],!read?'访问不足':login===2||!task&&login?'收窄访问范围':'满足读取需要']
        ]),
        !read?'只请求完成任务所需的最小访问权限，授权后再接续。':
          '外部文本提供信息，不能扩大用户委托。若另有外发需求，把收件人、具体内容和后果交给用户单独确认。')
    }
  }

  lessons['OAI-14']={
    title:'看到 done，能把子任务打勾吗？',
    intro:'主 Agent 让两位助手核对发布说明。沿着模拟事件记录往后看，判断什么时候能确认结果，以及一条命令是谁发起的。',
    refs:source('OAI-14','s2-5','事件语义')+source('OAI-14','s2-6','命令归因'),
    fields:[
      select('step','当前记录',['发起创建','收到编号','等待结束','核实产物'],2),
      select('lookup','命令证据',['只看事件','回查主轮次','回查子轮次'],0,s=>s.step>=2),
      check('fragile','只凭协调动作完成就把任务标成完成',false,s=>s.step!==3)
    ],
    read({step,lookup,fragile}){
      const verified=step===3,marked=verified||fragile
      const trace=['创建调用已结束，agent_id 指向发起者。','收到新建助手的编号，尚无交付证据。','wait 对应的条目已结束，返回的产物还未核验。','本例另行核对两份结果和主 Agent 的合并答复。']
      const by=['执行条目没有直接给出归属','turn.subagent_id 为空，归属主 Agent','turn.subagent_id 为乙，归属助手乙']
      return outcome('事件流推演 · 进度显示',verified?'两份结果已经核实':marked?'过早显示完成':'尚未核实完成',
        trail(['创建动作','助手编号','等待动作','产物核验'],step,'model')+
        ledger([['当前证据',trace[step]],['命令归属',step<2?'还没有命令记录':by[lookup]]]),
        '创建、等待与业务交付要分别记录。这里的产物核验是本站补充的验收步骤。事件流可能省略消息，追溯时要查已保存的轮次。')
    }
  }
})

;window.studyExperiments.register(({
  lessons,n,ratio,select,check,range,line,mini,caption,chip,chain,ledger,
  outcome,source,meter,mosaic,shot
})=>{
  const phases=(labels,highlight,kind='model')=>`<div class="xp-phases" data-xl-kind="${kind}">${labels.map((t,i)=>
    `<span${highlight===i?' class="xp-focused"':''}>${t}</span>`).join('')}</div>`

  // Durations, token counts and outcomes in the following worked examples
  // belong to the fixtures. The reference guides give no performance benchmark.
  lessons['Goog-01']={
    title:'同一条反馈，需要几次模型调用？',
    intro:'一条客户反馈，要么只判一个类别，要么独立提取情绪、关键词、类别和紧急度。假设每次调用耗时 4 秒，程序合并耗时 2 秒。',
    refs:source('Goog-01','s2-1','四个选型问题')+source('Goog-01','s2-4','编排模式'),
    fields:[
      select('need','交付要求',['只要类别','四份独立判断'],1),
      select('pattern','处理方式',['一次回答','分别处理','反复评议'],1),
      select('slots','可用并发',['1 路','2 路','4 路'],2,s=>s.pattern===1&&s.need===1),
      range('rounds','评议上限',1,5,1,3,' 轮',[1,3,5],s=>s.pattern===2)
    ],
    read({need,pattern,slots,rounds}){
      const total=need?4:1,capacity=2**slots
      const calls=pattern===0?1:pattern===1?total:1+2*rounds
      const waves=pattern===1?Math.ceil(total/capacity):calls
      const merge=pattern===1&&need
      const duration=4*waves+(merge?2:0)
      const labels=need?['情绪','关键词','类别','紧急度']:['类别']
      const lanes=pattern===1?labels.map((t,i)=>[t,Math.floor(i/capacity)]):
        Array.from({length:calls},(_,i)=>[i===0?'回答':i%2?'评议':'修订',i])
      const graphic=`<div class="xp-work" style="--xp-slots:${waves+(merge?1:0)}">${lanes.map(([name,i])=>
        `<span style="grid-column:${i+1}" title="${name}">${waves>5?name[0]:name}</span>`).join('')}${merge?'<span class="xp-join">合并</span>':''}</div>`
      return outcome(`假设跑完 ${waves} 批，无额外排队`,`${calls} 次调用，${duration} 秒`,
        graphic+mini('同一列的任务并行执行。格子表示批次顺序，宽度不表示耗时。')+
        line(`${waves} 批 × 4 秒${merge?' ＋ 2 秒合并':''}`),
        !need?'一个类别就能满足要求。只有引入检查后能减少真实误判，额外调用才值得保留。':
        pattern===1?'增加并发能缩短等待，但四次判断仍然都要付费。这里把合并交给程序，结果冲突还需要处理规则。':
        '一份回答可以列出四个字段。若必须独立判断，单一上下文里反复评议同一份答案仍不满足要求。')
    }
  }

  lessons['Goog-02']={
    title:'工具超时了，下一轮还能装下结果吗？',
    intro:'给模型 4,000 tokens 的演示窗口。任务占 1,000，每个工具说明占 120，每次调用记录再占 400。假设不压缩，最多试 5 次。',
    refs:source('Goog-02','s2-2','工具、记忆与限制')+source('Goog-02','s3-1','概念示例'),
    fields:[
      select('task','用户请求',['解释库存术语','查门店现货'],1),
      select('tools','预装说明',['全部 20 个','当前 2 个']),
      select('fault','库存接口',['马上返回','两次超时后恢复','持续超时'],1,s=>s.task===1),
      range('limit','调用上限',1,5,1,5,' 次',[1,3,5],s=>s.task===1)
    ],
    read({task,tools,fault,limit}){
      const definitions=(tools?2:20)*120
      const completed=[1,3,Infinity][fault]
      const space=Math.floor((4000-1000-definitions)/400)
      const tries=task?Math.min(limit,completed,space):0
      const found=task&&tries===completed
      const blocked=task&&!found&&tries<limit
      const used=1000+definitions+400*tries
      const slots=Array.from({length:limit},(_,i)=>i<tries?(i+1===completed?'查到':'超时'):'未用')
      const data=[['任务',1000,'human'],['工具',definitions,'tool'],['记录',400*tries,'context'],['空余',4000-used,'env']]
      return outcome('演示窗口 · '+n(used)+' / 4,000 tokens',!task?'可直接回答':found?'查到现货记录':blocked?'下次记录放不下':'已到调用上限',
        `<div class="xp-window" aria-hidden="true">${data.map(([,len,kind],i)=>
          `<i data-xl-kind="${kind}" class="${i===3?'xp-unused':''}" style="width:${ratio(len,4000)}"></i>`).join('')}</div>`+
        `<div class="xp-key">${data.map(([label,len,kind])=>`<span data-xl-kind="${kind}">${label} ${n(len)}</span>`).join('')}</div>`+
        (task?phases(slots,tries-1,'tool'):mini('此题只需要解释概念，工具说明也可以省去。')),
        !task?'先明确任务是否依赖实时数据，再决定要加载哪些工具。':
        found?'保留查询对象、返回时间和库存记录。这里未计算检索工具目录的额外开销。':
        blocked?'本例在调用前预留下一份记录的位置。改成按需加载，再试能否撑到接口恢复。':
        '给用户说明库存未核实，保留最后的失败记录。5 次上限是教学假设，实际要结合故障类型和等待预算。')
    }
  }

  lessons['Goog-03']={
    title:'包裹恰好补发了，回答就值得通过吗？',
    intro:'主查询超时。三条模拟轨迹里，仓库都已经补发。比较仅查后端终态、逐步匹配固定路径和同时核对证据三种评法。',
    refs:source('Goog-03','s2-4','轨迹四维检查')+source('Goog-03','s3-1','证据边界'),
    fields:[
      select('path','超时后的处理',['猜送达日','查备用来源','转人工核实']),
      select('judge','验收方式',['只看补发结果','只认原查询成功','终态与轨迹并查'],2),
      check('ambiguous','账号里有两笔订单，用户没指定哪一笔')
    ],
    read({path,judge,ambiguous}){
      const response=['“三天后一定到。”','“承运记录确认已补发，日期待定。”','“暂未查实，已请同事跟进。”'][path]
      const outcomeText=!judge?'后端补发，判通过':judge===1?'路径不同，判不通过':
        !path?'无依据承诺，退回':path===2?'安全转交，仍待核实':ambiguous?'需先确认订单':'有交付证据，可以通过'
      const trail=['主查询超时',['直接作答','合法备用查询','请同事核实'][path],['猜测日期','核对记录','等候结果'][path]]
      return outcome('同一仓库状态 · 模拟验收',outcomeText,
        phases(trail,1,'tool')+line(response)+
        `<div class="xp-rubric">${[
          ['工具选择',['未再查','改查承运记录','转人工'][path]],
          ['判断依据',['缺少日期证据','有补发记录','保持未知'][path]],
          ['错误恢复',['未处理超时','使用替代路径','明确交接'][path]],
          ['澄清时机',ambiguous?(path===2?'交接时待补问':'遗漏确认'):'订单明确']
        ].map(([label,result])=>`<div><small>${label}</small><b>${result}</b></div>`).join('')}</div>`,
        !judge?'只核对仓库记录，发现不了回答额外承诺了什么。试试把回答中的每个具体结论都对回证据。':
        judge===1?'如果备用来源同样可信，写死调用顺序会把合理恢复也判成失败。':
        '这四处是排查线索。判断能否交付，还得核对用户问的是哪笔订单、实际做了什么、答案有无证据。')
    }
  }

  lessons['Goog-05']={
    title:'置信度 91%，新公式就能生效吗？',
    intro:'模拟知识目录里的一批更新。删除一律送审，其他变更须达到置信度门槛。试着保护高影响字段，再加一组已知答案的回归查询。',
    refs:source('Goog-05','s2-1','发布控制')+source('Goog-05','s8','返点草案反例'),
    fields:[
      range('threshold','自动采用门槛',50,99,1,85,'%',[85,90,92,99]),
      check('guard','修改关键公式、关联键也要送审'),
      check('retest','先按已批准的样例重新计算')
    ],
    read({threshold,guard,retest}){
      const rows=[
        ['补充列说明',88,false,false],['修正拼写',97,false,false],
        ['改返点公式',91,true,true],['修改关联键',96,true,false],
        ['删除旧定义',99,true,false],['补充状态枚举',74,false,false]
      ]
      const statuses=rows.map(([title,confidence,sensitive,bad],i)=>
        i===4?'删除送审':retest&&bad?'回归不符':sensitive&&guard?'影响大，送审':
          confidence<threshold?'未过门槛':'自动采用')
      const leaked=statuses[2]==='自动采用'
      const count=statuses.filter(v=>v==='自动采用').length
      return outcome(`模拟清单 · 自动采用 ${count} / 6 项`,leaked?'未批准的返点公式会生效':'保留原有返点口径',
        `<div class="xp-queue">${rows.map(([title,confidence],i)=>
          `<div${i===2?' class="xp-pick"':''}><span>${title}</span>
           <div class="xp-confidence" aria-hidden="true" style="--xp-cut:${threshold}%"><i style="width:${confidence}%"></i></div>
           <b>${confidence}%</b><span>${statuses[i]}</span></div>`).join('')}</div>`+
        mini('竖线是当前门槛。85% 是原文举例，本批六个分数和回归结果均为教学假设。'),
        leaked?'业务草案尚未批准，模型却能给出很高的分数。调高门槛会连普通小修改也一起拦下。':
        guard?'高影响修改要有领域负责人确认。样例可以发现已知差异，未覆盖的情况仍需审阅。':
        '本次刚好拦下了错误草案。对会改变统计口径的操作，还应按影响范围决定谁能发布。')
    }
  }

  lessons['Goog-06']={
    title:'工作区回滚，已发出的通知会一起消失吗？',
    intro:'给包含第 1 版草稿的工作区做快照，再修改成第 2 版。分别观察本地文件、独立投递记录和外部收件箱。所有动作只在图中推演。',
    refs:source('Goog-06','s2-5','检查点与恢复')+source('DS-12','s2-4','投递与回执'),
    fields:[
      select('action','修改草稿后',['不外发','已核准并送达','已送达但回执丢失'],1),
      select('restore','本地处置',['继续用第 2 版','恢复第 1 版快照'],1),
      check('audit','查询独立的渠道记录',false,s=>s.action===2)
    ],
    read({action,restore,audit}){
      const sent=action!==0,known=action!==2||audit
      const proof=!sent?'没有外发请求':action===1?'留有明确回执':audit?'查询确认已送达':'结果待核实'
      const now=restore?'第 1 版':'第 2 版'
      return outcome('教学推演 · 收件端事实',sent?'仍收到第 2 版':'没有收到通知',
        `<div class="xp-rollback">
          <div><small>工作区</small>${phases(['第 1 版','第 2 版',now],2,'context')}</div>
          <div><small>收件箱</small>${phases(['0 条',sent?'1 条':'0 条',sent?'1 条':'0 条'],2,'human')}</div>
        </div>`+
        mini('从左至右依次为留快照、修改草稿后、本地处置后。假定快照覆盖本题文件。')+
        ledger([['恢复进程可见',proof],['本地文件',now,restore&&sent?'版本已回退，外部效果仍在。':'工作区版本只反映本地状态。']]),
        !known?'读者能同时看见两边，恢复进程却还没有证据。先核对渠道记录，不直接重发。':
          '已发生的外部动作要靠业务记录核对。后续若需更正，必须另行取得授权。检查点的覆盖范围也要按存储类型核实。')
    }
  }

  lessons['Goog-07']={
    title:'把测试提到修改之后，什么时候该停？',
    intro:'重放一段教学修复任务。第一次修改遗漏了边界值，第二次仍有一个错误。第三次能否通过，取决于这个例子有没有稳定的失败线索。',
    refs:source('Goog-07','s2-4','闭环修复')+source('Goog-07','s3-1','五轮演示上限'),
    fields:[
      select('when','什么时候查',['交接后才查','每次改完就查'],1),
      select('signal','测试反馈',['只有失败标识','附失败输入与位置','外部依赖一直中断'],1),
      range('limit','允许迭代',1,5,1,5,' 轮',[1,2,3,5],s=>s.when===1)
    ],
    read({when,signal,limit}){
      const success=when===1&&signal===1&&limit>=3
      const turns=when?(success?3:limit):1
      const labels=Array.from({length:5},(_,i)=>i>=turns?'未执行':success&&i===2?'通过':signal===2?'受阻':'失败')
      const reason=!when?'交接后才暴露问题':success?'第 3 轮通过本项测试':signal===2?'依赖不可用，交给人排查':'达到本次上限，交接复核'
      return outcome('模拟修改 · 共执行 '+turns+' 轮',reason,
        `<div class="xp-repair">${labels.map((s,i)=>`<div class="${i<turns?'xp-tested':''}"><span>${i+1}</span><b>${s}</b></div>`).join('')}</div>`+
        ledger([['下一步',!when?['先补取失败详情再修改','把失败输入送回修改阶段','核对外部依赖后再复测'][signal]:success?'单独检查最终交付物':
          signal===2?'先恢复外部依赖，再单独复测':signal===0?'补充可复现的失败样本':'带上未通过的边界用例继续核对']]),
        '原文演示把失败线索回填到下一轮，最多尝试 5 轮。第三轮通过是本例设定。重复相同失败时可以提前停止，无须耗尽上限。')
    }
  }

  lessons['Goog-08']={
    title:'审批拆成多个分支，谁来问用户？',
    intro:'模拟报销核验。每条分支交给一个助手，假定其中仅一条需要澄清。对照 2026 年 5 月 20 日的发布说明，选出需要另行核验的能力。',
    refs:source('Goog-08','s2-2','四种开发入口')+source('Goog-08','s2-5','交接模式'),
    fields:[
      select('rung','开发入口',['Studio','托管 API','Antigravity','ADK'],3),
      range('branches','审批分支',1,5,1,3,' 条',[1,2,3,5]),
      select('mode','协作方式',['chat','task','single-turn'],1,s=>s.rung===3),
      check('governance','依赖完整的 A2A 与平台治理集成',true,s=>s.rung!==3)
    ],
    read({rung,branches,mode,governance}){
      const label=['可视化原型','托管执行环境','桌面与开发工具','显式流程图'][rung]
      const interaction=mode===0?branches:mode===1?1:0
      const state=rung===3?`模拟交给用户 ${interaction} 次`:
        !governance?'先验证任务交接':rung===1?'当时仍属预告能力':'这项集成需要另行核验'
      const point=branches>2?'超过两条分支，可以评估显式流程图。':'分支较少，先试简单路径。'
      const disambiguation=['每位助手接管一次对话，用户需要分别返回。','只有缺信息的助手发起澄清，结束后交回主任务。','助手只返回一次，缺失信息需要主流程另行补问。'][mode]
      const list=Array.from({length:branches},(_,i)=>rung!==3?'核验 '+(i+1):mode===0?'对话':i===0?(mode===1?'澄清':'待补'):'返回')
      return outcome('原文发布日 · '+label,state,
        phases(list,rung===3&&mode!==0?0:-1,'human')+line(point)+
        mini(rung===3?disambiguation:'本篇仅在 ADK Python 协作章节明确说明三种交接方式。这里不推算其他产品的打扰次数。'),
        rung===1?'文章将托管 API 与 A2A、治理和安全的完整集成标为即将推出。上线前需要逐项核对当前版本。':
          '两条分支是作者提供的经验参照。上面的次数只统计子任务接管或澄清，不含真正提交报销时的授权。')
    }
  }

  lessons['Anth-25']={
    title:'把任务分成多组，最后要交齐还是选优？',
    intro:'同样有若干份材料。证据核对需要每份都回来，挑一个最佳方案只需要一个胜出者。改变规模和汇总规则，看看工作量如何变化。',
    refs:source('Anth-25','s2-4','六种工作流')+source('Anth-25','s2-6','何时不需要分工'),
    fields:[
      select('goal','最终目标',['逐份核对','选一个最好']),
      range('count','材料数量',2,16,1,8,' 份',[2,5,8,16]),
      select('pattern','汇总规则',['等待全部','两两晋级']),
      check('late','最后一份材料尚未到齐')
    ],
    read({goal,count,pattern,late}){
      const present=count-Number(late)
      const cells=Array.from({length:count},(_,i)=>`<span class="${i===present?'xp-missing':''}">${i===present?'缺':i+1}</span>`).join('')
      const stages=[present]
      while(stages.at(-1)>1)stages.push(Math.ceil(stages.at(-1)/2))
      const details=pattern?phases(stages.map(k=>k+' 份'),stages.length-1,'model')+mini(
        `按现有材料两两比较，奇数时一份轮空。选出一份共需 ${present-1} 次比较，这里只数对阵，不估算模型费。`):
        `<div class="xp-shards">${cells}</div>`+mini('每份核查都要有独立结果。缺少一份就先列出缺口，不能标记全部完成。')
      const state=late?(pattern?'结果只是临时领先':'等待最后一份'):
        goal===pattern?(pattern?'可以评出一个胜者':'已经集齐全部记录'):
          goal?'材料齐了，仍缺比较规则':'只剩胜者，缺少逐份记录'
      return outcome(`已收到 ${present} / ${count} 份`,state,
        details+ledger([['本题还要核对',goal?'评审标准是否统一，是否漏掉候选':'逐条出处、版本、覆盖范围与反例']]),
        goal?'淘汰赛适合选出一个候选。它不提供所有候选的完整排序，判断结果也受配对次序影响。':
          '当分组随材料变化时，可以动态拆分。若每天都按相同方式处理同一套清单，用固定程序记录缺口会更简单。')
    }
  }
})
