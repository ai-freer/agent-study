'use strict'
const fs=require('node:fs'),path=require('node:path')
const {document,one,all,assert,click,change,inspect,close}=require('./harness.cjs')('Anth-16')
const field=k=>one(`[data-folio="${k}"]`)
const press=k=>{
  const target=field(k)
  assert(target&&!target.disabled&&!target.closest('[hidden]'),'unavailable '+k)
  target.focus()
  click(target)
  assert(document.activeElement?.isConnected&&document.activeElement!==document.body,'lost focus after '+k)
}
const set=(k,v)=>{
  const target=field(k)
  assert(target?.matches('select'),k)
  target.focus()
  change(target,v)
  assert.equal(field(k),target,'changed native menu '+k)
  assert.equal(document.activeElement,target,k)
  assert.equal(target.value,v)
}
const focus=k=>assert.equal(document.activeElement,field(k),'expected focus on '+k)
const sel=(id,extra)=>`[data-folio-lab="${id}"] ${extra}`
const get=n=>n?.textContent.trim().replace(/\s+/g,' ')||''
const reply=id=>get(one(sel(id,'.folio-feedback')))
const paper=()=>reply('paper'),studio=()=>reply('story')
const records=id=>all(sel(id,'.folio-log li')).map(get)
const stop=k=>one(`[data-folio-stop="${k}"]`)
const now=k=>get(stop(k).querySelector('small'))
const receipt=()=>get(one('.folio-receipt'))
const overlap=()=>get(one('.folio-compare'))
const marked=k=>field(k)?.getAttribute('aria-pressed')==='true'
const reset=id=>{
  press(id+'-reset')
  assert.equal(reply(id),'')
  assert.equal(records(id).length,0)
  assert(field(id+'-undo').disabled)
  focus(id==='paper'?'fold-desk':'case-read')
}
const anchors=new Map()
for(const a of all('a')){
  const [type,x,y,z]=a.hash.split('/')
  assert(['#learn','#source'].includes(type),a.href)
  const key=type==='#learn'?x+'-'+y:x
  const slug=type==='#learn'?z:y
  if(key==='Anth-16'&&one('#'+slug))continue
  if(!anchors.has(key)){
    const raw=fs.readFileSync(path.resolve(__dirname,'../../site/library/'+key+'.js'),'utf8')
    anchors.set(key,JSON.parse(raw.slice(raw.indexOf('{')).replace(/;\s*$/,'')).parts)
  }
  assert(anchors.get(key).some(p=>p.id===slug||p.html.includes(`id="${slug}"`)),a.hash)
}
assert.equal(all('a').length,15)
assert(one('.folio-map svg.folio-map-wide'))
assert(one('.folio-map .folio-map-main')&&one('.folio-map .folio-map-reply')&&one('.folio-map .folio-map-weights'))
assert(one('.folio-map .folio-map-reply path[d*="M222 82"]'))
assert(one('.folio-map .folio-map-stack'))
assert(one('.folio-map-stack .folio-lane-main')&&one('.folio-map-stack .folio-lane-reply')&&one('.folio-map-stack .folio-lane-weights'))
assert.equal(all('.folio-map-stack .folio-lane-steps li').length,4)
const stackText=get(one('.folio-map-stack'))
assert.match(stackText,/用户来稿.*接口 API Server.*推理服务主体.*可信加载器.*中途可读吗.*模型权重.*不经接口/)
const css16=fs.readFileSync(path.resolve(__dirname,'../../site/features/Anth-16.css'),'utf8')
assert.match(css16,/@container\(max-width:550px\)[\s\S]*?\.folio-map-wide\{display:none\}[\s\S]*?\.folio-map-stack\{display:grid\}/)
assert.match(css16,/@container\(max-width:31em\)[\s\S]*?\.folio-map-wide\{display:none\}[\s\S]*?\.folio-map-stack\{display:grid\}/)
assert.match(css16,/\.folio-map-stack\{[\s\S]*?--reading-size/)
assert.match(css16,/@media\(forced-colors:active\)[\s\S]*?\.folio-map-stack/)
assert.match(get(one('#folio-proof')),/Goog-06.*112–121 行.*重测/)
assert(!one('iframe,img,audio,video,script,form'))
assert(!one('.folio-feedback,.folio-routes,.folio-log,.folio-saved,.folio-slip,.folio-receipt'))
assert(!field('caseId')&&!field('review'))
assert(marked('fold-show')&&!field('again'))
assert.equal(field('timing').value,'early')
assert.match(get(one('#experiment .ft-note')),/假设编辑能先等到拟题端获准解密/)
assert.match(get(one('#folio-proof')),/同一份证明.*隔离.*调试功能已关闭.*正在运行的代码.*复核与签署.*密钥服务/)
assert.doesNotMatch(get(one('#folio-proof')),/让环境相符/)

function pathCheck(fold,sent,used,closed){
  assert(one('.folio-side [data-folio-stop="weights"]')&&!one('.folio-routes ol [data-folio-stop="weights"]'))
  const hasName=sent&&fold!=='desk'
  const names=all('.folio-routes .folio-made').map(n=>n.dataset.folioStop)
  assert.deepEqual(names,used?['api','relay','core','weights']:sent?['api','relay']:[])
  assert.equal(now('api'),sent?hasName?'正文和署名':'只有正文':closed?'本轮未到':'还没到')
  assert.equal(now('relay'),sent?'转交密文':closed?'本轮未到':'还没到')
  assert.equal(now('core'),used?fold==='show'?'正文和署名':'只有正文':closed?'本轮未用':'尚未用稿')
  assert.equal(now('weights'),used?'加载器内使用':closed?'本轮未用':'尚未用')
  assert.equal(now('reply'),used?'中途可读吗？':closed?'没有题名':'还没题名')
  assert.equal(stop('reply').classList.contains('folio-unknown'),used)
  assert.equal(receipt().includes('密钥服务已放行'),used)
  assert.equal(!!field('again'),closed)
  assert.equal(!!field('stop'),!closed)
  assert.equal(!!field('reject'),!!field('finish'))
  assert.doesNotMatch(get(one('#experiment')),/环境已核准|环境相符|没有说明拟用的程序/)
  if(!sent){
    assert.match(get(stop('api')),/稿纸留在本地/)
    assert.match(get(stop('relay')),/没有收到这份稿件/)
    assert.doesNotMatch(paper(),/接口已经读过|接口读过正文|接口先读了整页/)
  }
  if(closed){
    const current=records('paper')[0]
    assert(current.includes(receipt()))
    assert.equal(current.includes('已送稿'),sent)
    assert.equal(current.includes('未送稿'),!sent)
    assert.equal(current.includes('仅接口'),hasName&&!(used&&fold==='show'))
    assert.equal(current.includes('接口、加载器'),used&&fold==='show')
    assert.equal(current.includes('服务端无'),!hasName)
    assert.equal(current.includes('本轮未用权重，没有题名'),!used)
    assert(!field('agree')&&!field('finish')&&!field('reject')&&!field('review'))
  }
  if(used){
    assert.match(get(stop('reply')),/以前已加密.*经由接口.*是否又解密过.*没有交代/)
    assert.match(get(stop('weights')),/不交给接口/)
  }
}
let passages=0
for(const fold of ['desk','api','show'])for(const timing of ['early','late'])for(const guess of ['yes','no'])for(const program of ['ready','gap']){
  reset('paper')
  press('fold-'+fold)
  assert(marked('fold-'+fold))
  assert.equal(!!one('.folio-detached'),fold==='desk')
  set('timing',timing)
  assert.equal(paper(),'')
  press('guess-'+guess)
  assert.equal(document.activeElement,one(sel('paper','.folio-feedback')))
  const early=timing==='early',already=early&&fold!=='desk'
  assert.equal(paper().includes('预判相符'),(guess==='yes')===already)
  assert.equal(paper().includes('接口已经读过署名'),already)
  assert.equal(paper().includes('服务端还没读到署名'),!already)
  if(!early)assert.match(paper(),/稿纸还在桌上/)
  else if(fold==='desk')assert.match(paper(),/只|没有落款/)
  else if(fold==='api')assert.match(paper(),/读了整页，再拆下落款/)
  assert(!field('timing')&&!field('fold-api'))
  pathCheck(fold,early,false,false)
  set('review',program)
  assert.match(receipt(),/回单还没到.*尚未放行/)
  assert.doesNotMatch(receipt(),/签审版本/)
  assert(!field('finish')&&!field('reject'))
  pathCheck(fold,early,false,false)
  for(const end of ['stop','deny']){
    press(end)
    pathCheck(fold,early,false,true)
    assert.equal(paper().includes('这次没有送稿'),!early)
    assert.equal(paper().includes('接口已经读过“青禾”'),already)
    assert.equal(paper().includes('回单还没来'),end==='stop')
    assert.equal(paper().includes('隔离或调试设置不符'),end==='deny')
    if(end==='stop'){
      assert.match(receipt(),/放弃时还没收到回单/)
      assert.doesNotMatch(records('paper')[0],/签审版本|拒绝放行/)
    }else{
      assert.match(receipt(),/隔离、关闭调试两项中有不符.*拒绝放行/)
      assert.match(receipt(),program==='ready'?/回单已确认运行的是签审版本/:/还没核实/)
    }
    assert.match(paper(),/没有处理来稿.*没有用权重/)
    assert.equal(records('paper').length,1)
    assert(!field('agree')&&!field('finish')&&field('again'))
    press('paper-undo');focus(end);assert.equal(field('review').value,program)
    assert.equal(records('paper').length,0)
    assert.match(receipt(),/回单还没到/)
    passages++
  }
  press('agree')
  if(program==='gap'){
    pathCheck(fold,early,false,false)
    assert.match(paper(),/只核实了两项.*尚未放行.*签审版本/)
    assert.equal(paper().includes('整份稿子还在编辑桌上'),!early)
    assert.equal(paper().includes('接口已经读过“青禾”'),already)
    assert.match(receipt(),/两项都符合要求.*还没核实.*尚未放行/)
    assert.match(get(stop('core')),/程序待核，尚未获准解密/)
    assert(!field('agree')&&!field('deny')&&field('finish')&&field('reject'))
    const pending=paper(),original=receipt()
    for(const end of ['stop','reject']){
      press(end)
      pathCheck(fold,early,false,true)
      assert.equal(paper().includes('这次没有送稿'),!early)
      assert.equal(paper().includes('接口已经读过“青禾”'),already)
      if(end==='stop'){
        assert.match(paper(),/程序尚待确认时.*放弃/)
        assert.match(receipt(),/还没核实.*放弃时未获放行/)
        assert.doesNotMatch(records('paper')[0],/拒绝放行|版本不符/)
      }else{
        assert.match(paper(),/程序与签审版本不符.*拒绝放行/)
        assert.match(receipt(),/两项都符合要求.*补件显示.*签审版本不符.*拒绝放行/)
        assert.doesNotMatch(records('paper')[0],/放弃|还没核实/)
      }
      press('paper-undo');focus(end)
      pathCheck(fold,early,false,false)
      assert.equal(paper(),pending);assert.equal(receipt(),original)
      assert.equal(records('paper').length,0)
      passages++
    }
    press('finish')
    assert.match(receipt(),/补件确认运行的是签审版本/)
  }else assert.match(receipt(),/回单已确认运行的是签审版本/)
  pathCheck(fold,true,true,true)
  assert.match(receipt(),/两项都符合要求.*签审版本.*密钥服务已放行/)
  assert.match(paper(),/小船过冬/)
  assert.match(paper(),early?/放行前，接口就收到了稿子/:/密钥服务放行后，编辑才把稿子交给接口/)
  assert.match(paper(),fold==='desk'?/署名留在桌上/:fold==='api'?/接口先处理了整页/:/都处理过署名/)
  assert.equal(records('paper')[0].includes('当时接口读过署名'),already)
  press('paper-undo');focus(program==='gap'?'finish':'agree')
  pathCheck(fold,early,false,false)
  if(program==='gap'){
    assert.match(receipt(),/还没核实/)
    press('paper-undo');focus('agree')
  }
  assert.match(receipt(),/回单还没到/)
  assert.equal(field('review').value,program)
  inspect()
  passages++
}
assert.equal(passages,96)

// Two late drafts end without a title for different reasons. Only a real
// change of schedule can move the input to the API while proof is pending.
reset('paper')
press('fold-api');set('timing','late');press('guess-no');set('review','gap')
press('agree');press('stop')
const held=records('paper')[0]
assert.match(held,/等程序确认时放弃.*还没核实.*未送稿.*服务端无/)
press('again')
assert.equal(receipt(),'')
assert.deepEqual(records('paper'),[held])
press('guess-yes');press('agree');press('reject')
const refused=records('paper')[0]
assert.match(refused,/版本不符.*拒绝放行.*未送稿.*服务端无/)
assert.match(overlap(),/两份都留在编辑桌上.*等程序确认时放弃.*版本不符/)
press('again');set('timing','early');press('guess-no');press('agree')
pathCheck('api',true,false,false)
assert.equal(overlap(),'')
assert.deepEqual(records('paper'),[refused,held])
press('stop')
const sentFirst=records('paper')[0]
assert.match(sentFirst,/等程序确认时放弃.*当时接口读过署名.*已送稿.*仅接口/)
assert.match(overlap(),/两次都没有题名.*一份到了接口，另一份没送出去/)
press('again');set('timing','late');press('guess-no');press('agree');press('finish')
assert.match(overlap(),/只有一份出了题名.*回单到来前.*等到放行才送/)
assert.deepEqual(records('paper').slice(1),[sentFirst,refused,held])
press('paper-undo');focus('finish')
pathCheck('api',false,false,false)
assert.equal(overlap(),'')
press('paper-undo');focus('agree')
set('review','ready');press('agree')
assert.match(receipt(),/回单已确认运行的是签审版本/)
assert.doesNotMatch(records('paper')[0],/补件/)
press('paper-undo');focus('agree');press('paper-undo');focus('review')
assert.equal(field('review').value,'gap')
press('paper-undo');focus('guess-no');assert.equal(field('timing').value,'late')
press('paper-undo');focus('timing');assert.equal(field('timing').value,'early')
assert.deepEqual(records('paper'),[sentFirst,refused,held])
press('paper-undo');focus('again')
assert.equal(records('paper')[0],sentFirst)
assert.match(overlap(),/一份到了接口/)
inspect()

// Same result under two schedules. The next draft never changes the earlier one.
reset('paper')
press('guess-no');press('deny')
const first=records('paper')[0]
click(one(sel('paper','summary')))
press('again');focus('fold-desk')
assert(one(sel('paper','details')).open)
set('timing','late');press('guess-yes');press('deny')
assert.equal(records('paper')[1],first)
assert.match(get(one('.folio-compare')),/两次都没有题名.*一份到了接口/)
press('again');press('paper-undo');focus('again')
assert.equal(records('paper')[1],first)
press('again');press('fold-api');press('guess-no');press('agree')
const middle=records('paper')[0]
assert.match(middle,/仅接口/)
press('again');press('fold-desk');press('guess-no');press('agree')
assert.equal(records('paper')[1],middle)
assert.equal(records('paper')[3],first)
assert.match(get(one('.folio-compare')),/展签上一样.*两份都到了接口/)
press('again');press('fold-api');press('guess-no');press('agree')
press('again');press('fold-show');press('guess-no');press('agree')
assert.match(get(one('.folio-compare')),/只有一次把它带进了加载器/)
const saved=records('paper')
assert.equal(saved[5],first)

const routes=['read','keep','raw','sealed']
const opinions=['opened','closed','unknown']
let groups=0
for(let bits=0;bits<16;bits++)for(const call of opinions){
  reset('story')
  routes.forEach((k,i)=>{if(bits&(1<<i))press('case-'+k)})
  assert.equal(studio(),'')
  press('judge-'+call)
  const solved=bits===9&&call==='unknown'
  assert.equal(!!field('caseId'),solved)
  if(solved)assert.equal(document.activeElement,one('.folio-saved'))
  else if(!bits)assert.match(studio(),/先留下/)
  else if(bits&6){
    assert.equal(studio().includes('明文交付'),!!(bits&4))
    assert.equal(studio().includes('仍留一份'),!!(bits&2))
  }else if(bits===9)assert.match(studio(),/两种经过/)
  else if((bits===1&&call==='closed')||(bits===8&&call==='opened')){
    assert.match(studio(),/直接冲突.*自相矛盾/)
    assert.match(studio(),bits===1?/要求一定要核字/:/每一刻/)
  }else{
    assert.match(studio(),/还可以再问一句/)
    assert.doesNotMatch(studio(),/直接冲突/)
    assert.match(studio(),bits===1?/要求一定要核字/:/每一刻/)
  }
  press('story-undo');focus('judge-'+call)
  assert.equal(studio(),'')
  routes.forEach((k,i)=>assert.equal(marked('case-'+k),!!(bits&(1<<i))))
  groups++
}
assert.deepEqual(records('paper'),saved)
reset('story')
press('case-sealed');press('case-read');press('judge-unknown')
assert(!field('reviewCase')&&!field('call-closed'))
let revisions=0
for(const [file,expected,allowed,why] of [
  ['notice','unknown','public',/新增的是使用许可/],
  ['proof','opened','private',/校对员拿到/],
  ['previous','unknown','private',/属于 17 号/],
  ['carried','closed','private',/整段中转/],
  ['later','unknown','private',/明早才生效/]
]){
  set('caseId',file);assert.equal(studio(),'')
  assert.equal(all(sel('story','button[aria-pressed=true]')).length,0)
  press('reviewCase');assert.match(studio(),/缺两项判断/)
  press('air-public');press('reviewCase');assert.match(studio(),/缺中转判断/)
  press('air-public');press('call-opened');press('reviewCase');assert.match(studio(),/缺今晚/)
  assert.equal(records('story').length,revisions)
  for(const call of opinions)for(const use of ['private','public']){
    if(!marked('call-'+call))press('call-'+call)
    if(!marked('air-'+use))press('air-'+use)
    press('reviewCase')
    const result=studio(),right=call===expected,auth=use===allowed
    assert.match(result,why)
    if(!right&&!auth)assert.match(result,/两项都要再看/)
    else if(!right)assert.match(result,/用途判断保留/)
    else if(!auth)assert.match(result,/中转判断保留/)
    else assert.match(result,expected==='unknown'?/中转仍有疑问/:/让中转有了定论/)
    if(!auth&&use==='public'){
      if(['proof','carried'].includes(file)){
        assert.match(result,/这份记录仅涉中转\/校对过程，并未授予公播许可/)
        assert.doesNotMatch(result,/查清准许公播的稿号和时段/)
      }else{
        assert.match(result,/查清准许公播的稿号和时段/)
      }
    }
    assert.equal(document.activeElement,one(sel('story','.folio-feedback')))
    assert.equal(records('story').length,++revisions)
    assert(records('story')[0].includes(result))
  }
  inspect()
}
const prior=records('story')
set('caseId','')
assert(!field('reviewCase'))
press('story-undo');focus('caseId');assert.deepEqual(records('story'),prior)
press('reopen');focus('case-read')
assert(marked('case-read')&&marked('case-sealed'))
press('story-undo');focus('reopen')
assert.deepEqual(records('story'),prior)
reset('paper')
assert.deepEqual(records('story'),prior)
reset('story')
assert(!one('.folio-log,.folio-feedback,.folio-routes,.folio-slip,.folio-saved'))
close()
console.log(`Anth-16 · ${passages} manuscript outcomes, ${groups} sets of possible paths, ${revisions} independent rulings, history, focus, reset, 15 links OK`)
