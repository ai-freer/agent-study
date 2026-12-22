'use strict'
// Standalone UI regression. Uses only a fresh Chrome profile on the local site.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'agent-study-themes-'))
const base='http://127.0.0.1:8417'
const full=process.argv.includes('--all')
const ids=Object.keys(JSON.parse(fs.readFileSync('quality/ledger.json','utf8')))
const result={layouts:[],pages:[],issues:[],network:[],errors:[],readers:[],manuscripts:[]}
console.log('Theme QA:',dir)
const url=k=>/^\d/.test(k)?k==='1-6'?'topic':'learn/'+k.replace('-','/'):'source/'+k
const scheme=(p,m)=>p.emulateMedia({colorScheme:m,reducedMotion:'reduce'})
const waitMode=(p,mode,effective)=>p.waitForFunction(([a,b])=>document.documentElement.dataset.appearance===a&&document.documentElement.dataset.scheme===b&&getComputedStyle(document.documentElement).colorScheme===b,[mode,effective])
async function move(p,hash,file='index'){
  await p.goto(base+'/'+file+'.html#'+hash,{waitUntil:'domcontentloaded'})
  await p.waitForFunction(()=>new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(()=>res(!document.getElementById('app').hasAttribute('aria-busy')&&document.querySelector('main h1')!==null)))))
  await p.evaluate(()=>document.fonts.ready)
  assert.equal(new URL(p.url()).hash,'#'+hash)
}
async function snap(p,tag){
 const file=tag+'.png'
 await p.screenshot({path:path.join(dir,file),animations:'disabled'})
}
async function header(p,width,height=842){
  await p.setViewportSize({width,height})
  const state=await p.evaluate(()=>{
    const active=[...document.querySelectorAll('header .brand,header nav a,#appearance,#saved,#search,.reader-index')].map(n=>{
      const {left,right,top,bottom,width,height}=n.getBoundingClientRect()
      return {n:n.id||n.textContent.trim(),left,top,right,bottom,width,height}
    }).filter(r=>r.width&&r.height)
    const bad=[]
    for(const [i,a] of active.entries()){
      if(a.left<0||a.right>innerWidth+1||a.top<0||a.bottom>document.querySelector('header').getBoundingClientRect().bottom+1)bad.push([a.n,'outside'])
      for(const b of active.slice(i+1))if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)bad.push([a.n,b.n])
    }
    const dx=document.documentElement.scrollWidth-innerWidth
    if(dx>1)bad.push(['viewport',dx])
    return {width:innerWidth,height:innerHeight,hash:location.hash,items:active.length,bad}
  })
  result.layouts.push(state)
  if(state.bad.length)result.issues.push(state)
}
async function record(p,k){
 // Read resolved colours, including inherited tokens and nested backgrounds.
 const probe=await p.evaluate(()=>{
   const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
   const cache=new Map()
   function rgb(s){
     if(!cache.has(s)){
       ctx.clearRect(0,0,1,1);ctx.fillStyle=s;ctx.fillRect(0,0,1,1)
       cache.set(s,[...ctx.getImageData(0,0,1,1).data])
     }
     return cache.get(s)
   }
   const lum=rgb=>rgb.slice(0,3).reduce((a,n,i)=>a+[.2126,.7152,.0722][i]*(n<=10.31475?n/3294.6:((n/255+.055)/1.055)**2.4),0)
   const bg=new Map()
   function paper(n){
     if(bg.has(n))return bg.get(n)
     const style=getComputedStyle(n),color=rgb(style.backgroundColor)
     const under=color[3]===255?null:n.parentElement?paper(n.parentElement):[255,255,255]
     const value=!under?color:color[3]===0?under:under.slice(0,3).map((v,i)=>v+(color[i]-v)*color[3]/255)
     bg.set(n,value);return value
   }
   let min=21,count=0
   const low=[]
   const roots=[document.querySelector('main'),document.querySelector('header'),document.querySelector('dialog[open]')].filter((n,i,a)=>n&&!a.some(m=>m&&m!==n&&m.contains(n)))
   for(const top of roots)for(const n of top.querySelectorAll('*')){
     if(!n.offsetWidth||!n.offsetHeight||n.namespaceURI.includes('svg')||n.closest('button:disabled,[aria-disabled=true],.reader-index[hidden],option'))continue
     const t=[...n.childNodes].filter(e=>e.nodeType===3&&e.textContent.trim()).map(e=>e.textContent.trim()).join('')
     if(!t)continue
     const st=getComputedStyle(n)
     const ink=rgb(st.color),bgColor=paper(n)
     const a=lum(bgColor.slice(0,3).map((v,i)=>v+(ink[i]-v)*ink[3]/255)),b=lum(bgColor)
     const contrast=(Math.max(a,b)+.05)/(Math.min(a,b)+.05)
     min=Math.min(min,contrast);count++
     const size=parseFloat(st.fontSize)
     if(contrast<(size>=24||size>=18.66&&+st.fontWeight>=700?2.99:4.49)&&low.length<18)
       low.push([n.tagName+' '+n.className,t.slice(0,21),+contrast.toFixed(2),st.color,paper(n).slice(0,3)])
   }
   return {count,min:+min.toFixed(2),low,dx:document.documentElement.scrollWidth-innerWidth,hash:location.hash,dark:document.documentElement.dataset.scheme==='dark'}
 })
 result.pages.push({k,...probe})
 if(!probe.count||!probe.dark||probe.dx>1||probe.low.length)result.issues.push([k,probe.min,probe.dx,probe.low.slice(0,1)])
}
async function test(browser){
 const ctx=await browser.newContext({viewport:{width:1280,height:880},reducedMotion:'reduce',colorScheme:'light',locale:'zh-CN',serviceWorkers:'block'})
 await ctx.route('**/*',route=>{
   if(new URL(route.request().url()).origin===base)return route.continue()
   result.network.push('blocked external request')
   return route.abort()
 })
 const watch=p=>{
   p.setDefaultTimeout(11000)
   p.on('pageerror',e=>result.errors.push(e.message.slice(0,160)))
   p.on('response',r=>{if(r.status()>=400)result.network.push([r.status(),new URL(r.url()).pathname])})
   p.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ABORTED'))result.network.push([r.failure()?.errorText,new URL(r.url()).pathname])})
 }
 const page=await ctx.newPage();watch(page)
 await move(page,'home')
 const btn=page.locator('#appearance'),panel=page.locator('#appearance-panel')
 const point=async el=>{
   const {x,y,width,height}=await el.boundingBox()
   assert(width>0&&height>0)
   await page.mouse.click(x+width/2,y+height/2)
 }
 const choose=async opt=>{
   await point(btn)
   await point(panel.locator('[data-choice='+opt+']'))
   assert(!await panel.isVisible())
   assert(await btn.evaluate(n=>n===document.activeElement))
 }
 await waitMode(page,'system','light')
 await snap(page,'home-day')
 await scheme(page,'dark');await waitMode(page,'system','dark')
 await snap(page,'home-night');await record(page,'home')
 await btn.press('Enter')
 assert(await panel.locator('[data-choice=system]').evaluate(n=>n===document.activeElement))
 await page.keyboard.press('ArrowUp')
 assert(await panel.locator('[data-choice=dark]').evaluate(n=>n===document.activeElement))
 await page.keyboard.press('Escape')
 assert(!await panel.isVisible())
 await choose('light');await page.reload()
 await waitMode(page,'light','light')
 await choose('dark')
 await scheme(page,'light');await waitMode(page,'dark','dark')
 await page.reload();await waitMode(page,'dark','dark')
 await btn.click();await snap(page,'panel')
 await page.locator('.mast .brand').click();assert(!await panel.isVisible())
 const other=await ctx.newPage();watch(other)
 await move(other,'home','preview-a')
 await waitMode(other,'dark','dark')
 await choose('system')
 await waitMode(page,'system','light')
 await waitMode(other,'system','light')
 assert.equal(await other.evaluate(()=>localStorage.getItem('study-appearance')),null)
 await other.close()
 await scheme(page,'dark')
 await move(page,'learn/0/4/experiment')
 const val=await page.locator('.feature select').first()
 const values=await val.locator('option').evaluateAll(list=>list.map(n=>n.value))
 await val.selectOption(values.at(-1))
 await val.evaluate(n=>n.scrollIntoView({block:'center'}))
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
 const before=await page.evaluate(()=>[location.hash,scrollY,document.querySelector('.feature').innerText])
 await choose('light');await waitMode(page,'light','light')
 await choose('system');await waitMode(page,'system','dark')
 assert.equal(await val.inputValue(),values.at(-1))
 const after=await page.evaluate(()=>[location.hash,scrollY,document.querySelector('.feature').innerText])
 assert.equal(before[0],after[0]);assert.equal(before[2],after[2])
 result.readingPosition=[before[1],after[1]]
 if(Math.abs(before[1]-after[1])>2)result.issues.push(['reading position',result.readingPosition])
 for(const w of [320,340,350,351,355,356,360,375,390,414,520,630,760,761,768,812,870,871,900,960,961,980,1050,1120,1280,1440]){
   await header(page,w)
   if([320,375,761,871,961].includes(w))await snap(page,'reader-'+w)
 }
 await header(page,320,570)
 await btn.click();await snap(page,'menu-320')
 await page.keyboard.press('Escape')
 await page.locator('#search').click()
 await page.locator('#palette[open]').waitFor()
 await snap(page,'search-320');await record(page,'search')
 await page.keyboard.press('Escape')
 const widths=[320,375,768,1280]
 for(const [i,loc] of ['home','map','product','engineering','sources','practice','selection','research'].entries()){
   await move(page,loc)
   for(const w of widths)await header(page,w)
   await record(page,loc)
   if(['product','engineering','sources'].includes(loc))await snap(page,loc)
 }
 const list=full?ids:['Anth-01','OAI-01','MiniMax','1-6','1-4','0-4','1-7','2-3','Anth-06','OAI-02','OAI-04','DS-11']
 for(const k of list){
   await move(page,url(k))
   await record(page,k)
   result.readers.push(k)
   if(['Anth-06','OAI-01','MiniMax','1-6','DS-11','OAI-02'].includes(k))await snap(page,'lesson-'+k)
   if(full){
     await header(page,320);await header(page,1280)
     const switcher=page.locator('.reading-modes [href$="/full"]')
     assert.equal(await switcher.count(),k==='1-6'?0:1,k+' missing reading switch')
     if(k!=='1-6'){
       assert.equal(await switcher.getAttribute('href'),'#'+url(k)+'/full')
       await move(page,url(k)+'/full')
       await header(page,320);await header(page,1280)
       await record(page,k+'-full')
       result.manuscripts.push(k)
     }
   }
 }
 // Exercise the local editorial HTML in the same private origin without
 // exposing the project directory or opening a second local HTTP server.
 const dashboard=fs.readFileSync('quality/index.html','utf8').replaceAll('../site/','/')
 await ctx.route(base+'/qa-quality.html',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:dashboard}))
 await page.goto(base+'/qa-quality.html')
 await waitMode(page,'system','dark')
 assert.equal(await page.locator('#list .review-row:not(.head)').count(),ids.length)
 for(const w of [320,375,768,850,851,1280]){
   await header(page,w)
   await btn.click()
   const box=await panel.boundingBox()
   assert(box&&box.x>=0&&box.x+box.width<=w+1,'dashboard menu outside viewport '+w)
   await page.keyboard.press('Escape')
 }
 await page.locator('#pilot').click()
 assert.equal(await page.locator('#list .review-row:not(.head)').count(),6)
 await page.locator('#list .review-row:not(.head) button').first().click()
 await record(page,'quality');await snap(page,'quality')
 await choose('light');await waitMode(page,'light','light')
 await choose('system');await waitMode(page,'system','dark')
 assert.equal(await page.locator('#list .review-row [aria-expanded=true]').count(),1)
 await ctx.close()
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,headless:true,args:['--disable-background-networking','--disable-sync','--disable-extensions','--no-first-run','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']})
 try{
   await test(browser)
   assert.deepEqual(result.errors,[])
   assert.deepEqual(result.network,[])
   assert.deepEqual(result.issues.slice(0,3),[])
 }finally{
   fs.writeFileSync(path.join(dir,'results.json'),JSON.stringify(result))
   console.log('pages',result.pages.length,'layouts',result.layouts.length,'issues',result.issues.length)
   await browser.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1})
