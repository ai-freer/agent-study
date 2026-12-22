// A separate teaching example. These lengths do not describe a live API trace.
const loopCost = (() => {

  const capacity=16, reserve=2
  // Two thousand tokens per segment so that the columns share one scale.
  // These are hypothetical lengths after server assembly, not JSON bytes.
  const labels={system:'系统',tools:'工具',inst:'指令',perm:'权限',dir:'目录',past:'历史',
    reorder:'换序',compact:'压缩',new:'新增',cwd:'新址',policy:'新规'}
  const old=['system','tools','inst','perm','dir','past']
  const modes=['追加结果','工具换序','压缩历史','换序并压缩']
  const changes={
    keep:['保持原状','','没有变更目录或审批模式。'],
    dirAdd:['换目录，追加消息','cwd','用一条新的 user 消息通知工作目录变化。'],
    dirEdit:['换目录，回改原项','cwd','把第 9 格开头的原环境信息改成新目录。'],
    permAdd:['换审批模式，追加消息','policy','用一条新的 developer 消息通知审批模式变化。'],
    permEdit:['换审批模式，回改原项','policy','把第 7 格开头的原权限说明改成新设置。']
  }
  const number=n=>n.toLocaleString('en-US')
  const units=n=>number(n*1000)
  function compare(mode,change,cold){
    const swapped=mode===1||mode===3, compact=mode>=2
    const [,changed,detail]=changes[change]
    const patch=change.endsWith('Edit')
    const parts=old.slice()
    if(swapped)parts[1]='reorder'
    if(patch)parts[change==='dirEdit'?4:3]=changed
    if(compact)parts.splice(3,3,'compact')
    parts.push('new')
    if(changed&&!patch)parts.push(changed)
    let cut=0
    while(cut<old.length&&parts[cut]===old[cut])cut++
    const shared=cut*2,reused=cold?0:shared,total=parts.length*2
    const room=capacity-total,fresh=total-reused
    const cause=swapped?'第 3 格的工具顺序已经不同，后面即使相同也接不上。':
     compact?'第 7 格开始换成压缩后的列表。最前面三段没有动。':
     patch?'最先不同的是第 '+(shared+1)+' 格。后面没改过的部分也要重新算。':
     '前 12 格连续相同。新材料接在整段历史之后。'
    const note=[
     detail,compact?'假设把旧 input 的 6 格压到 2 格'+(patch?'，压缩结果已经反映本次改动。':'，然后再追加新内容。'):'',
     '另加 2 格工具往返。',cause,
     cold?'本次没有可用副本，连续相同的部分也得重算。':'本次假定连续相同的部分都能复用。'
    ].join('')
    return {mode,change,cold,parts,total,room,shared,reused,fresh,note}
  }
  function strip(parts,reused){
    const before=reused===undefined
    const total=parts.length*2
    const describe=parts.map((p,i)=>labels[p]+(before?'':2*i<reused?'可复用':'需计算')).join('，')
    return `<div class="lc-line"><b>${before?'上次输入':'本次草案'}</b><span>${units(total)} Tokens</span></div>
      <div class="lc-track" role="img" aria-label="每段两格。${describe}。剩余 ${capacity-total} 格">
       ${parts.map((p,i)=>`<span class="${before?'lc-before':2*i<reused?'lc-same':'lc-fresh'}" style="grid-column:span 2">${labels[p]}</span>`).join('')}
       ${total===capacity?'':`<span class="lc-room" style="grid-column:span ${capacity-total}">余量</span>`}
      </div>`
  }
  function result(a){
    const {parts,total,room,shared,reused,fresh,note}=a
    return `${strip(parts,reused)}
     <div class="lc-legend" role="group" aria-label="草案图例，单位为 Token">
      <span><i class="lc-same"></i>可复用 <b data-lc-reused>${units(reused)}</b></span>
      <span><i class="lc-fresh"></i>需计算 <b data-lc-fresh>${units(fresh)}</b></span>
      <span><i class="lc-room"></i>窗口余量 <b data-lc-room>${units(room)}</b></span>
     </div>
     <div class="lc-reading">
      <b>${room<reserve?'缺 '+(reserve-room)+' 格输出空间。这份草案还不能用。':room===reserve?'刚好留出 2 格给答复。':'留足 2 格给答复，还剩 '+(room-reserve)+' 格。'}</b>
      <p>按送入模型的 Token 量折算，拟由客户端提供 ${total-2} 格，服务端另加 2 格系统消息。从开头连续匹配 ${shared} 格。</p>
      <p>${note}</p>
     </div>`
  }
  function diff(before,after){
    if(!before)return ''
    const delta=n=>n===0?'不变':(n>0?'多 ':'少 ')+Math.abs(n)+' 格'
    return `<div class="lc-hold">
      <b>上次留样　${modes[before.mode]} · ${changes[before.change][0]} · ${before.cold?'无副本':'有副本'}</b>
      <p>当时连续匹配 ${before.shared} 格，可复用 ${before.reused} 格，需计算 ${before.fresh} 格，窗口还剩 ${before.room} 格。</p>
      <p>相较留样，当前输入${delta(after.total-before.total)}，需计算的输入${delta(after.fresh-before.fresh)}，窗口余量${delta(after.room-before.room)}。</p>
     </div>`
  }
  function cumulative(n) {
    const last = 4000+(n-1)*1000
    const sum = (4000+last)*n/2
    return `第 ${n} 次输入 <strong>${number(last)}</strong> tokens。前 ${n} 次合计 <strong>${number(sum)}</strong> tokens。假如每次都能完整复用上一份输入，累计需要新计算 <strong>${number(last)}</strong> tokens。`
  }

  function markup(){
    return `<p>回读的结果要进入下一次请求。此时项目恰好搬了家，新的工作目录该放在哪儿？试着把它追加在最后，再看一次输出空间。给答复留下两格，哪一种改动能帮上忙？</p>
     <figure class="lc-board" aria-label="前缀匹配与上下文窗口实验">
      <figcaption>独立算例。窗口 16,000 个 Token，输入和输出共用。每格 1,000 个 Token，每段输入占两格。两格输出是这里预留的量。</figcaption>
      <div class="lc-options" role="group" aria-label="这次怎样准备请求">
       ${modes.map((s,i)=>`<button type="button" data-lc-mode="${i}" aria-pressed="${i===0}">${s}</button>`).join('')}
      </div>
      <div class="lc-settings">
       <label>工作环境怎样变<select data-lc-change>${Object.entries(changes).map(([k,[t]])=>`<option value="${k}">${t}</option>`).join('')}</select></label>
       <label><input type="checkbox" data-lc-cold>旧缓存已清空</label>
      </div>
      ${strip(old)}
      <div data-lc-result aria-live="polite" aria-atomic="true">${result(compare(0,'keep',false))}</div>
      <small>实线底表示可复用，虚线底表示需计算，空框是余量。假设变动从该段第一位开始。所有读数只推算输入，没有发出请求。格数不能换成实际传输字节、开销或延迟。</small>
      <div class="lc-actions"><button data-lc-pin>留下这份对照</button><button data-lc-reset>还原算例</button></div>
      <div data-lc-diff role="status"></div>
     </figure>
     <p>原文第 315–330 行记下一个真实问题。MCP 工具还是那些工具，列出来的顺序却变了，团队因此遇到缓存未命中。收到工具清单变更通知也可能有相同代价。换模型还可能让第三段的指令变化，能否跨模型复用要另查。</p>
     <p>作者说，能追加时才追加。目录消息用 <code>user</code>，权限或审批变化用 <code>developer</code>。执行端仍要落实此刻有效的限制。模型能继续使用旧计算，不代表过期的设置仍然有效。</p>
     <details class="lc-sum"><summary>把循环拉长到 60 次，累计输入有多大？</summary>
      <p>这里另用<a href="#learn/0/2/sec-2-1">学习全集 2.1</a> 的教学算例，窗口足够大。首次输入 4,000 个 Token，此后每次增加 1,000，保留全部历史。每次都从头传入，复用只改变需要新算的量。</p>
      <label>请求次数 <input type="range" min="1" max="60" value="60" step="1" aria-label="请求次数"><output>60</output></label>
      <p data-lc-sum aria-live="polite">${cumulative(60)}</p>
      <p>单次长度随次数等量增加。把首尾相加，乘次数再除以二，才得到这段会话的累计输入。原文第 311 行讨论的是累计传输，没有给出本例的数字或固定折扣。</p>
     </details>`
  }
  function mount(){
    const board=document.querySelector('.cx-lesson .lc-board')
    if(!board)return
    const get=s=>board.querySelector(s),buttons=board.querySelectorAll('[data-lc-mode]')
    const change=get('[data-lc-change]'),cold=get('[data-lc-cold]'),pin=get('[data-lc-pin]')
    const sum=document.querySelector('.cx-lesson .lc-sum')
    const slider=sum.querySelector('input')
    let mode=0,pinned
    const current=()=>compare(mode,change.value,cold.checked)
    function draw(){
      const after=current()
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===mode))
      get('[data-lc-result]').innerHTML=result(after)
      get('[data-lc-diff]').innerHTML=diff(pinned,after)
      pin.textContent=pinned?'用当前草案替换留样':'留下这份对照'
    }
    function showHere(button,target){
      const t=button.getBoundingClientRect().top
      if(t<(document.querySelector('header')?.getBoundingClientRect().bottom||0)+8||target.getBoundingClientRect().bottom>innerHeight-12){
        button.scrollIntoView({block:'start',behavior:'instant'})
      }
    }
    buttons.forEach((b,i)=>b.onclick=()=>{mode=i;draw();showHere(b,get('.lc-legend'))})
    change.onchange=cold.onchange=e=>{draw();showHere(e.target,get('.lc-legend'))}
    pin.onclick=()=>{pinned=current();draw();showHere(pin,get('[data-lc-diff]'))}
    get('[data-lc-reset]').onclick=()=>{
      mode=0;pinned=null;change.value='keep';cold.checked=false
      draw()
      buttons[0].focus({preventScroll:true});showHere(buttons[0],get('.lc-legend'))
    }
    slider.oninput=()=>{
      sum.querySelector('output').textContent=slider.value
      sum.querySelector('[data-lc-sum]').innerHTML=cumulative(slider.valueAsNumber)
    }
  }
  return {markup,mount}
})()

function loopCostMarkup(){return loopCost.markup()}
function mountLoopCost(){loopCost.mount()}
