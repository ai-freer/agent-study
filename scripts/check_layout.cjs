'use strict'
// Run from the project root with a local preview at 127.0.0.1:8417.
// The CLI starts a new ephemeral Chrome profile and never attaches to a desktop.
// A successful replay is evidence of behaviour. It does not award a score.
const {chromium}=require('playwright')
const {readFileSync,writeFileSync,mkdirSync,mkdtempSync,existsSync}=require('node:fs')
const {createHash}=require('node:crypto')
const path=require('node:path')
const assert=require('node:assert/strict')
const read=f=>readFileSync(f,'utf8'),obj=f=>JSON.parse(read(f))
const base='http://127.0.0.1:8417'
const file='quality/ledger.json',ledger=obj(file)
const ref=mkdtempSync(path.join(require('node:os').tmpdir(),'agent-study-layout-'))
console.log('Local measurements and screenshots:',ref)
const args=process.argv.slice(2)
const ids=args.filter(x=>!x.startsWith('--'))
const filter=args.find(x=>x.startsWith('--dims='))?.slice(7)||'012345'
assert(/^[0-5]+$/.test(filter),'--dims=012345')
const marks=args.find(x=>x.startsWith('--shots='))?.slice(8).split(',').map(Number)||[]
assert(marks.every(n=>Number.isInteger(n)&&n>=1),'--shots=1,2,3')
const details=args.find(x=>x.startsWith('--detail='))?.slice(9).split(',').map(Number)||[]
assert(details.every(n=>Number.isInteger(n)&&n>=1),'--detail=1,2,3')
assert(args.filter(x=>x.startsWith('--')).every(x=>x==='--figures'||/^--(dims|shots|detail)=/.test(x)),'Unknown option')
const positions=[[320,840,18],[375,840,18],[1280,900,18],[320,840,24],[320,840,24],[375,840,18]]
assert(ids.length&&ids.every(x=>/^[\w-]+$/.test(x)&&Object.hasOwn(ledger,x)&&existsSync('quality/paths/'+x+'.json')),'Pass one or more page IDs with quality/paths files')
const classics={'1-6':'#approval','Anth-01':'#scenario','OAI-01':'#loop',MiniMax:'#frontier'}
const url=k=>base+'/index.html#'+(k==='1-6'?'topic/lab':classics[k]?'source/'+k+'/'+classics[k].slice(1):(k[0].match(/\d/)?'learn/'+k.replace('-','/'):'source/'+k)+'/experiment')
const revision=files=>{
 const sha=createHash('sha256')
 for(const f of files)sha.update(f+'\0').update(readFileSync(f))
 return sha.digest('hex').slice(0,12)
}
async function scan(page,focus){
 return page.evaluate(check=>{
  const a=document.querySelector('article'),r=document.documentElement
  const w=r.clientWidth,h=r.clientHeight,top=Math.max(0,document.querySelector('header')?.getBoundingClientRect().bottom||0)
  const el=document.activeElement,box=el.getBoundingClientRect(),bad=[]
  const name=n=>String(n.getAttribute('aria-label')||n.innerText||n.name||n.id||n.tagName).trim().replace(/\s+/g,' ').slice(0,20)
  const v=[r.scrollWidth-w,a.scrollWidth-a.clientWidth]
  if(v.some(x=>x>1))bad.push('width '+v)
  // Printed figures are sometimes an inset of a full PDF sheet. Measure the
  // visible inset only when it is a dedicated, non-scrolling, image-only crop.
  // Its caption, zoom control and surrounding figure still get normal checks.
  const clips=new Set()
  for(const img of a.querySelectorAll('figure > div:only-of-type > img:only-child')){
   const frame=img.parentElement,style=getComputedStyle(frame)
   if(!['hidden','clip'].includes(style.overflowX)||!['hidden','clip'].includes(style.overflowY)
      ||getComputedStyle(img).position!=='absolute'||frame.textContent.trim()||img.hasAttribute('tabindex'))continue
   const crop=frame.getBoundingClientRect(),sheet=img.getBoundingClientRect()
   if(crop.width<2||crop.height<2)continue
   if(sheet.left>crop.left+1||sheet.right<crop.right-1||sheet.top>crop.top+1||sheet.bottom<crop.bottom-1)bad.push('incomplete crop '+img.alt)
   clips.add(img)
   clips.add(frame)
  }
  // A tick or a short ticket ID can split while its parent stays in bounds.
  // Measure the text itself, not the gridline that carries the label.
  for(const label of a.querySelectorAll(':is(figure,[role="img"],button,label) :is(i,b,span,em,strong)')){
   if(label.childElementCount||!/^[-+−]?\d[\d,.]+%?$/.test(label.textContent.trim())||!label.getClientRects().length)continue
   const range=document.createRange()
   range.selectNodeContents(label)
   const rows=Array.from(range.getClientRects()).filter(b=>b.height&&b.width)
   if(rows.some(b=>Math.abs(b.top-rows[0].top)>2))bad.push('split numeric label '+name(label))
  }
  let min=999
  for(const n of a.querySelectorAll('button,p,div,section,a,table,label,input,textarea,select,svg,summary,figure,td,th,li,img,pre')){
   const g=(clips.has(n)&&n.matches('img')?n.parentElement:n).getBoundingClientRect()
   if(g.width<2||g.height<2)continue
   if(n.closest('[data-feature]')&&n.matches('button,select,summary'))min=Math.min(min,g.height)
   const css=getComputedStyle(n)
   if(css.clipPath==='inset(50%)'&&css.overflow==='hidden')continue
   const delta=n.clientWidth&&!clips.has(n)?n.scrollWidth-n.clientWidth:0
   // The time line links adjacent markers across list-item boundaries.
   // Accept only the connector. Check the list, the text and every child.
   let linked=false
   if(delta>3&&n.matches('li')&&n.nextElementSibling){
     const after=getComputedStyle(n,'::after'),list=n.parentElement
     if(after.position==='absolute'&&after.content==='""'&&list.scrollWidth<=list.clientWidth+1&&
       parseFloat(after.borderTopWidth)>0&&g.right+delta<=n.nextElementSibling.getBoundingClientRect().right+1){
       const range=document.createRange()
       range.selectNodeContents(n)
       linked=Array.from(range.getClientRects()).every(b=>b.left>=g.left-1&&b.right<=g.right+1)
     }
   }
   if(g.left< -2||g.right>w+2||delta>3&&!linked&&!n.matches('textarea,input')){
     if(bad.length<12)bad.push(n.localName+'.'+String(n.className?.baseVal??n.className).slice(0,21)+' '+name(n)+' ['+[g.left,g.right,delta].map(Math.round)+']')
   }
  }
  if(check&&(!a.contains(el)||!box.height||box.top<top-2||box.bottom>h+2))bad.push('focus '+name(el)+' '+[box.top,box.bottom].map(Math.round)+' @'+top)
  return {bad,focus:[name(el),Math.round(box.top),Math.round(box.bottom)],min:Math.round(min*10)/10,v}
 },focus)
}
async function frozen(page){
 return page.locator('article [data-feature]').evaluate(n=>JSON.stringify([n.innerText,Array.from(n.querySelectorAll('input,select,textarea'),el=>[el.value,el.checked])]))
}
async function confirmMode(page,host){
 const before=await frozen(page)
 const link=page.locator('[aria-label="阅读方式"] a[href$="/full"]')
 assert.equal(await link.count(),1,'reading mode switch unavailable')
 const dest=await link.getAttribute('href')
 await link.press('Enter')
 await host.waitFor({state:'detached'})
 const full=await page.locator('article').evaluate(a=>[a.innerText.length,a.scrollWidth-a.clientWidth,document.documentElement.scrollWidth-document.documentElement.clientWidth])
 await page.locator('[aria-label="阅读方式"] a[href="'+dest.slice(0,-5)+'"]').press('Enter')
 await host.waitFor({state:'visible'})
 return {same:before===await frozen(page),full}
}
async function follow(page,host){
 const links=host.locator('a[href^="#source/"],a[href^="#learn/"]').filter({visible:true})
 const match=await links.evaluateAll(list=>list.findIndex(a=>/\/(?:s\d+(?:-\d+)?|sec-[\d-]+|full)$/.test(a.hash)))
 assert(match>=0,'Missing visible evidence link')
 const a=links.nth(match)
 const url=await a.getAttribute('href'),before=await frozen(page)
 await a.press('Enter')
 const target=url.split('/').at(-1)
 await page.waitForFunction(loc=>location.hash===loc,url)
 if(target==='full'||/^(s\d|sec-|table-)/.test(target))await host.waitFor({state:'detached'})
 if(/^(s\d|sec-|table-)/.test(target))await page.locator('[id="'+target+'"]').first().waitFor({state:'attached'})
 else await page.locator('article').waitFor({state:'visible'})
 await page.goBack({waitUntil:'commit'})
 await host.waitFor({state:'visible'})
 return {url,same:before===await frozen(page)}
}
// The product topic puts its lab in the manuscript. The other three early
// readers have a separate full-text tab. Track the whole article, including
// the original exercise, across the two types of return.
async function classicReturn(page,k,detour){
 const anchor=page.locator('article '+classics[k])
 const current=page.locator('article')
 const remember=()=>current.evaluate(n=>JSON.stringify([n.innerText,
   [...n.querySelectorAll('input,select,textarea')].map(el=>[el.value,el.checked]),
   [...n.querySelectorAll('button[aria-pressed]')].map(el=>el.getAttribute('aria-pressed')),
   [...n.querySelectorAll('details')].map(el=>el.open)]))
 const start=page.url()
 const link=detour?
  current.locator('a[href^="#source/"],a[href^="#learn/"],a[href^="#topic/"]').filter({visible:true}):
  k==='1-6'?current.locator('#ar-watch a[href="#topic/sec-6-5"]'):page.locator('.reading-modes a[href$="/full"]')
 const which=detour?await link.evaluateAll((ls,k)=>ls.findIndex(x=>!(k==='1-6'?x.hash.startsWith('#topic'):x.hash.startsWith('#source/'+k))&&
   /^#(learn|topic|source)\//.test(x.hash)),k):0
 assert(which>=0,'Missing link in classic reading '+k)
 const target=await link.nth(which).getAttribute('href')
 // Moving to the top reading switch can hide the floating Contents button.
 // Capture the article *at departure*, after that keyboard focus movement.
 const settle=()=>page.evaluate(()=>new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(()=>res(scrollY)))))
 await link.nth(which).focus()
 const exitY=await settle(),prev=await remember()
 await link.nth(which).press('Enter')
 await page.waitForFunction(hash=>location.hash===hash,target)
 if(detour||k!=='1-6')await anchor.waitFor({state:'detached'})
 else await page.locator('#sec-6-5').waitFor({state:'visible'})
 await current.waitFor({state:'visible'})
 const full=await current.evaluate(a=>[a.innerText.length,a.scrollWidth-a.clientWidth,document.documentElement.scrollWidth-document.documentElement.clientWidth])
 await page.goBack({waitUntil:'commit'})
 await page.waitForFunction(href=>location.href===href,start)
 await anchor.waitFor({state:'visible'})
 const backY=await settle(),after=await remember(),result={url:target,same:prev===after,full,exitY,backY}
 if(!result.same){
   const i=[...prev].findIndex((ch,i)=>ch!==after[i])
   result.diff=[prev,after].map(s=>s.slice(Math.max(0,i-40),i+75))
 }
 return result
}
async function seePictures(page,host){
 // Follow native disclosures before counting the available source figures.
 const folds=host.locator('details:not([open])').filter({has:page.locator('button[data-exhibit]')})
 const expanded=[]
 for(let i=0;i<50&&await folds.count();i++){
  const summary=folds.locator(':scope > summary').filter({visible:true}).first()
  if(!await summary.count())break
  expanded.push(await summary.textContent())
  await summary.press('Enter')
 }
 const all=host.locator('button[data-exhibit]').filter({visible:true})
 const pics=[]
 for(let i=0;i<await all.count();i++){
  const b=all.nth(i)
  const index=await b.getAttribute('data-exhibit')
  await b.press('Enter')
  const dlg=page.locator('dialog[open]')
  await dlg.waitFor({state:'visible'})
  const img=dlg.locator('img').first()
  if(await img.count()){
    await img.evaluate(async el=>{await el.decode()})
    const dims=await img.evaluate(el=>[el.naturalWidth,el.naturalHeight,Math.round(el.closest('dialog').getBoundingClientRect().width)])
    pics.push([index,...dims])
  }else pics.push([index,'no img'])
  await page.keyboard.press('Escape')
  await dlg.waitFor({state:'hidden'})
  if(!await b.evaluate(n=>n===document.activeElement))throw Error('gallery return '+index)
 }
 for(const title of expanded.reverse()){
  const heading=host.locator('details[open] > summary').filter({hasText:title}).first()
  if(await heading.isVisible())await heading.press('Enter')
 }
 return pics
}
async function run(browser,k,dim){
 const [width,height,font]=positions[dim]
 const key=k+' '+width+'/'+font+(dim===4?' forced-colors':dim===5?' night':'')
 const rec=ledger[k],rev=revision(rec.files)
 assert.equal(rev,rec.integration?.revision||rec.revision,k+' changed')
 const dir=path.join(ref,k,rev)
 mkdirSync(dir,{recursive:true})
 const trail=obj('quality/paths/'+k+'.json')
 assert(trail.length>1,'Empty trace: '+k)
 const target=path.join(dir,dim+'.json')
 const moments=marks.length?marks:[1,Math.round(trail.length/2),trail.length-1]
 const report={id:k,revision:rev,browser:browser.version(),width,height,font,dim,forcedColors:dim===4,traceHash:createHash('sha256').update(JSON.stringify(trail)).digest('hex').slice(0,12),planned:trail.length,actions:0,types:{},bad:[],boxes:[],errors:[],shots:[]}
 const add=(type,n=1)=>report.types[type]=(report.types[type]||0)+n
 report.scheme=dim===5?'dark':'light'
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,locale:'zh-CN',colorScheme:report.scheme,forcedColors:dim===4?'active':'none',reducedMotion:dim>=3?'reduce':'no-preference',serviceWorkers:'block'})
 await ctx.route('**/*',route=>{
  if(new URL(route.request().url()).origin===base)return route.continue()
  report.errors.push('nonlocal request blocked')
  return route.abort()
 })
 const page=await ctx.newPage()
 const modules=new Map()
 page.on('response',res=>{
  const url=new URL(res.url())
  if(url.origin===base&&/\.(?:js|css)$/.test(url.pathname)){
   modules.set(url.pathname, url.searchParams.get('v'))
  }
 })
 page.setDefaultTimeout(9500)
 page.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ABORTED'))report.errors.push('load '+new URL(r.url()).pathname+' '+r.failure()?.errorText)})
 page.on('pageerror',e=>report.errors.push(e.message.slice(0,145)))
 page.on('response',r=>{if(r.status()>=400)report.errors.push(r.status()+' '+new URL(r.url()).pathname)})
 const scene=page.locator(classics[k]?'article':'article [data-feature="'+k+'"]')
 const shot=async i=>{
  const name=dim+'-'+i+'.png'
  await page.screenshot({path:path.join(dir,name),animations:'disabled'})
  report.shots.push(name)
 }
 let step=0
 const check=async focus=>{
  const info=await scan(page,focus)
  report.boxes.push([step,...info.focus,...info.v,info.min])
  for(const x of info.bad)report.bad.push([step,x])
 }
 try{
  await page.goto(url(k),{waitUntil:'domcontentloaded'})
  await scene.waitFor({state:'visible'})
  await page.locator('#appearance').waitFor({state:'visible'})
  assert.equal(await page.locator('html').getAttribute('data-scheme'),report.scheme)
  const assets=classics[k]?rec.files.filter(f=>f.startsWith('site/')&&!f.startsWith('site/library/')&&/\.(?:js|css)$/.test(f)).map(f=>f.slice(4)):['/features/'+k+'.js','/features/'+k+'.css']
  for(const file of assets){
   const digest=createHash('sha256').update(readFileSync('site'+file)).digest('hex').slice(0,12)
   assert.equal(modules.get(file),digest,file+' preview version mismatch')
  }
  await page.evaluate(()=>document.fonts.ready)
  const current=await page.evaluate(()=>parseInt(getComputedStyle(document.documentElement).getPropertyValue('--text')))
  assert.equal(current,18)
  for(let n=current;n<font;n++)await page.locator('[data-font="1"]').first().press('Enter')
  assert.equal(await page.evaluate(()=>parseInt(getComputedStyle(document.documentElement).getPropertyValue('--text'))),font)
  if(font!==18)await page.locator('#toast.on').waitFor({state:'detached'})
  const start=scene.locator('button:visible:not([disabled]),select:visible,input:visible,summary:visible').first()
  await start.focus()
  await page.keyboard.press('Tab')
  const next=await scan(page,true)
  await page.keyboard.press('Shift+Tab')
  const returns=await start.evaluate(el=>el===document.activeElement)
  report.tab=[next.focus,returns,next.bad]
  await check(true)
  if(dim!==1)await shot(0)
  {
   for(const [i,s] of trail.entries()){
    step=i+1
    const [q,v]=Array.isArray(s)?s:[s]
    const element=scene.locator(q)
    const spec=await element.evaluate(n=>({tag:n.localName,type:n.type,checked:n.checked,disabled:n.disabled||n.matches('[aria-disabled="true"]'),visible:n.getBoundingClientRect().height>0}))
    if(spec.disabled||!spec.visible)throw Error('unavailable '+q+' '+JSON.stringify(spec))
    if(spec.tag==='select'){
      await element.focus()
      await element.selectOption({value:String(v)})
      add('select')
    }else if(['checkbox','radio'].includes(spec.type)){
      if(v===undefined||spec.checked!==Boolean(v)){await element.press('Space');add('Space')}
      else{await element.focus();add('already')}
    }else if(spec.type==='range'){
      const range=await element.evaluate(n=>[+n.value,+n.min,+n.max,+n.step||1])
      const n=Math.round((v-range[0])/range[3])
      if(Math.abs(n)>8){await element.fill(String(v));add('fill')}
      else{
       await element.focus()
       for(let j=0;j<Math.abs(n);j++)await element.press(n>0?'ArrowRight':'ArrowLeft')
       add('arrow',Math.abs(n))
      }
      assert(Math.abs(+await element.inputValue()-Number(v))<.00001,'range')
    }else if(spec.tag==='input'||spec.tag==='textarea'){
      await element.fill(String(v));add('fill')
      if(spec.tag==='input'){await element.press('Enter');add('Enter')}
      else {await element.press('Tab');add('Tab');await element.focus()}
    }else{await element.press('Enter');add('Enter')}
    if(k==='1-6'&&q.includes('data-step')&&q.includes('submit')){
      await page.locator('#approval[data-status="accepted"],#approval[data-status="blocked"]').waitFor({state:'visible'})
    }
    report.actions=step
    if(q.endsWith('summary')&&await element.evaluate(n=>n.parentElement.open&&!!n.parentElement.querySelector('img'))){
      report.references=await element.locator('..').locator('img').evaluateAll(async pics=>Promise.all(pics.map(async pic=>{await pic.decode();return [pic.naturalWidth,pic.naturalHeight,Math.round(pic.getBoundingClientRect().width)]})))
    }
    await check(true)
    if(moments.includes(step)&&[0,2,4,5].includes(dim))await shot(step)
    // Inspect geometry that can disappear after a subsequent reset. Keep the
    // focus and scroll for the next keyboard action and the two return checks.
    if(details.includes(step)&&[0,2,4,5].includes(dim)){
      const start=await page.evaluate(()=>[scrollX,scrollY])
      const panels=scene.locator('figure,.lm-clock,.cp-spec').filter({visible:true})
      for(const [index,panel] of (await panels.all()).entries()){
        const g=await panel.boundingBox()
        if(!g||g.height<1||g.height>height-125||g.width>width)continue
        const name=dim+'-detail-'+step+'-'+(index+1)+'.png'
        await panel.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
        await panel.screenshot({path:path.join(dir,name),animations:'disabled'})
        ;(report.details??=[]).push([name,Math.round(g.width),Math.round(g.height)])
      }
      await page.evaluate(([left,top])=>scrollTo({top,left,behavior:'instant'}),start)
    }
    if(step===Math.min(trail.length-1,15)&&dim===1)report.restore=classics[k]?await classicReturn(page,k,false):await confirmMode(page,scene)
    if(step===Math.min(trail.length-1,16)&&dim===2)report.link=classics[k]?await classicReturn(page,k,true):await follow(page,scene)
   }
   if(args.includes('--figures')&&[0,2,4,5].includes(dim)){
     report.figures=[]
     const figures=scene.locator('figure').filter({visible:true})
     for(const [index,fig] of (await figures.all()).entries()){
       const name=dim+'-figure-'+(index+1)+'.png'
       const data=await fig.evaluate(n=>{
         const b=n.getBoundingClientRect()
         return [Math.round(b.width),Math.round(b.height),(n.querySelector('figcaption')?.textContent||n.getAttribute('aria-label')||n.innerText||'').trim().slice(0,65)]
       })
       if(data[0]>0&&data[1]>0){
         await fig.screenshot({path:path.join(dir,name),animations:'disabled'})
         report.figures.push([name,...data])
       }
     }
   }
   if(dim===0)report.photos=await seePictures(page,scene)
   if(dim===1)assert(report.restore?.same&&report.restore.full[0]>0&&report.restore.full.slice(1).every(n=>!n),'mode round trip or manuscript width')
   if(dim===2)assert(report.link?.same,'evidence round trip')
   assert.equal(report.actions,trail.length)
  }
  assert.equal(revision(rec.files),rev,k+' changed while running')
 }catch(e){
   report.errors.push('step '+step+' '+String(e).slice(0,280))
   try{if(new URL(page.url()).origin===base)await shot('error')}catch{}
 }finally{
  await ctx.close()
  writeFileSync(target,JSON.stringify(report))
 }
 const issues=[...new Set(report.bad.map(([n,s])=>s))],ok=report.errors.length+report.bad.length===0&&report.restore?.same!==false&&report.link?.same!==false&&report.tab?.[1]&&!report.tab?.[2]?.length
 console.log(key,rev,report.actions+'/'+report.planned,issues.length+' layout',JSON.stringify(issues.slice(0,3)),report.errors.length?JSON.stringify(report.errors.slice(0,2)):'',!ok?JSON.stringify([report.tab,report.restore,report.link]):'ok')
 return ok
}
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true,args:['--disable-background-networking','--disable-sync','--disable-extensions','--no-first-run','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']})
 try{
  for(const k of ids){
   const dims=positions.map((_,i)=>i).filter(n=>!filter||filter.includes(n))
   assert(dims.length)
   const result=[];for(const d of dims)result.push(await run(browser,k,d))
   if(!result.every(Boolean))process.exitCode=1
  }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e.message.slice(0,650));process.exitCode=1})
