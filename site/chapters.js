// The short chapter titles are for the masthead. The map, search and citations
// retain the original full titles and section numbers from the manuscripts.
const chapterIntros={
 '0-0':[['接手一次','中断的研究'],'Picking up an interrupted investigation.','接班人只有十分钟。桌上有一段对话、一份写到一半的报告和几个链接。他怎么知道哪一步已经做完？'],
 '0-1':[['谁来决定','下一步怎么做'],'Choosing who decides the next step.','同一家厂商，一次把调查拆给多个 Agent，另一次却把专家收回主循环。接手这份研究，你会让谁去找证据，谁来下结论？'],
 '0-2':[['下一轮要带走','哪些上下文'],'What belongs in the next context window?','查阅过的材料越来越多。把整段工具输出留到下一轮，要重复读多少次？只留摘要，又有哪些判断将无法核对？'],
 '0-3':[['把证据找回来','让旧结论可以改'],'Retrieval, memory, and the right to revise.','一篇文章既主张少查几次，又要求写入后核对。检索只拿回前半句，Agent 会怎样处理下一次交付？'],
 '0-4':[['工具在手','怎样把事情做对'],'Tools that make the right action easier.','原网页里的代码块到了阅读版，关键缩进却丢了。工具明明返回了成功，为什么还不能把它交给读者？'],
 '0-5':[['研究跨过几天','进度靠什么接续'],'Keeping long-running work recoverable.','昨晚的任务停在同步前。今天，原稿和副本都变过了。下一位执行者需要看见哪些记录，才能继续而不覆盖他人的改动？'],
 '0-6':[['一次通过','能说明什么'],'Testing the outcome of each run.','文件全部对得上，原网页的轮播却漏掉了七段引文。测量对象变一点，验收结论就会不同。'],
 '0-7':[['同一句指令','谁有权交给 Agent'],'Separating instructions from evidence.','被归档的教程让读者改一份文件。如果 Agent 把这句话当成收到的委托，资料库就能间接改动你的工作区。'],
 '0-8':[['每周再来一篇','系统该更新什么'],'Managing recurring work at scale.','地址和标题都没变，原文却多了一句限制。一次自动化更新怎样才能找到受影响的判断，又不干扰其他内容？'],
 '0-9':[['换了模型','哪些规则可以退役'],'Retesting the scaffolding around a model.','一条昂贵的写后核验规则最近从未报错。换成新模型后，可以放心把它拿掉吗？先安排一次有对照的复测。'],
 '0-10':[['读懂数字背后的','证据与适用范围'],'Reading a result in its proper context.','两份报告里都有一个醒目的百分数。换了任务、分母和对照组，还能把它们并排写进结论吗？'],
 '1-1':[['从一个动作开始','判断是否值得做'],'Finding the work worth delegating.','做新品复盘时，排版很快，核对版本和投诉却很慢。第一版先帮用户完成哪一个动作，才会真正省下时间？'],
 '1-2':[['算清一次交付','要花多少时间'],'What does a usable result cost?','报告十二分钟就生成了。用户还要交代背景、等待、验收，偶尔整份返工。哪一笔时间最值得先处理？'],
 '1-3':[['第一轮对话','先把哪件事问清'],'Clarifying what would change the outcome.','用户说「明早给我一页结论」。哪些信息可以从现场找到，哪些差异会改变整份复盘，值得现在打断他？'],
 '1-4':[['让人敢于离开','也能回来接着做'],'Designing interruptions and returns.','会前临时改了口径，只看华东付费试用，还得去掉店名。点开旧提醒，哪些工作能接着做，哪份稿已经到了别人手里？'],
 '1-5':[['让证据跟着','结论走'],'Making every claim inspectable.','代码已经合入，客服又收到一次投诉。怎样让决策者一眼看懂实际状态，也让核查的人能打开证据？'],
 '1-6':[['把有限的注意力','留给真正需要授权的决定'],'When should an agent ask for permission?','用户说「把这份发复盘群」。工作区里有两个同名群，附件里还露着客户姓名。Agent 应该先做什么，又该在哪一步停下来等用户决定？','一位读者面对两份文件，只有核准的那份沿实线继续。'],
 '1-7':[['记忆的第一步','是允许用户改口'],'Letting people correct what an agent remembers.','这周只看灰度版本，下周却又默认排除了正式版。一次临时安排，怎么变成了永久偏好？'],
 '1-8':[['这一次能交付','下周还能吗'],'From one good run to a reliable routine.','每周五都要复盘。某天早上，客服接口断开，报告照常写着「没有新问题」。读者怎样分清安静的一周和失灵的系统？'],
 '1-9':[['同时推进十件事','人先看哪一件'],'Scheduling scarce human attention.','几个任务同时举手。一个即将对外发送，一个等你选版式，还有一个在后台自动恢复。把它们都推到眼前会怎样？'],
 '1-10':[['从一次失败','写出可验收的需求'],'Turning failures into acceptance criteria.','上周 Agent 把「已合入」写成「已上线」。如果只把这一个例子加进测试，下次更换版本、缺少证据或用户中途改口怎么办？'],
 '1-11':[['模型升级以后','再做一次取舍'],'Revisiting the product after a model upgrade.','旧助手要多次提醒才记得引用证据，新助手可能已经会了。上线前怎样把提示的价值和产品必须守住的责任分开？'],
 '2-1':[['客户为什么收到','两次补发通知'],'Recovering work without sending twice.','第一次通知送达了，写回工单时进程却崩溃了。接手的新进程读到「待通知」，下一步应该查哪一份记录？'],
 '2-2':[['把上下文、缓存','和延迟放在一起算'],'Accounting for repeated context and latency.','一次查单要跑多轮。删掉一段历史会让窗口更短，也可能让缓存里的旧前缀失效。什么时候反而会多花钱？'],
 '2-3':[['工具、检索和记忆','各该解决什么'],'Giving a model the right information and tools.','工单助手查到了客户的发货记录，却把一次例外当作常规政策。问题可能出在检索、适用范围，或者接口本身。'],
 '2-4':[['模型升级以后','谁来做判断'],'Choosing where to run each decision.','可以并行查库存、物流和历史记录。可一旦几条分支都想改写同一份承诺，怎样避免把节省的时间又交给核对？'],
 '2-5':[['一次改动','值不值得上线'],'Building a release decision from evidence.','两个方案都测出了 80% 成功率。一个在简单问答上失分，一个会重复发通知。用什么标准才能决定该放行哪一个？'],
 '2-6':[['让无人值守的系统','能够安全停下来'],'Stopping unattended work safely.','收件方权限在任务途中发生变化，旧会话仍保存着发信计划。是把备注写进提示里，还是让实际执行点重新验证？'],
 '2-7':[['上线演练','从只读到真实发送'],'Rehearsing a staged rollout.','查单、内部草稿、真实发送，三次放开能力分别需要哪些证据？回到第一章的断电现场，做一遍最后的验收。']
}
function chapterPlate(key){
 const [b,n]=key.split('-').map(Number)
 return [overviewPlate,productPlate,engineeringPlate][b](n)
}

function describeSeries(book,start,labels){
 labels.forEach((text,i)=>{if(text)chapterIntros[book+'-'+(i+start)][3]=text})
}
describeSeries(2,1,['盖有核验印章的工单回执与背后的原始记录','卡尺量出两条打孔纸带上连续相同的前缀','放大镜从旋转卡片架中找出匹配的耳机订单','主轮通过可调传动带把动力分给两个从轮','天平比较三次中通过一次和三次都通过的测试记录','双刀开关抬起，两处触点同时断开','待补发的耳机包裹与核对、拟稿、发送三项验收记录'])
describeSeries(1,1,['放大镜从多条反馈中找出尚未验证的一步','天平两端分别托着秒表和通过验收的报告','两位同事对照样例，澄清哪一步才算完成','人离开工位，屏幕上的书签保留了上次进度','一条细线串起结论、逐条依据和底层记录',null,'铅笔在索引盒里修正一张个人记录','周历把上周漏查的一格接到下周补查','审阅者从多封来信中挑出一封待决邮件','相邻两格胶片里，起草获准，发送暂停','剪刀裁去重复检查，下方带锁的流程仍然保留'])
describeSeries(0,0,['打勾的清单与没有放入资料的抽屉','多路独立取证，最终由一支笔汇合','滑动窗口只圈出纸带中的一段记录','放大镜在索引卡中找出匹配的证据','带有定位键的工具接口与对应的插头','可以更换的执行模块与保留下来的进度记录','轮播盘的八段引文只导出一段，文件检查仍显示通过','锁住的操作杆需要授权才能改变位置','三路输送线将不同材料送入各自的归档位置','同一份样本送入两条流程，移除一项规则后，示波器读数出现分歧','圆规跨页比对两组证据的口径'])
