'use strict'
// Local-only integration check for embedded figures, including native disclosures.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const base='http://127.0.0.1:8417'
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'agent-study-plates-'))
// Ignore work in progress until it is reachable through the edition catalog.
const listed=JSON.parse(fs.readFileSync('site/feature-ids.json','utf8'))
const pilots=[...fs.readFileSync('site/index.html','utf8').matchAll(/src="features\/([\w-]+)\.js/g)].map(x=>x[1])
const ids=[...new Set([...listed,...pilots])].filter(k=>{
  const f='site/features/'+k+'.js'
  return fs.existsSync(f)&&fs.readFileSync(f,'utf8').includes('<img ')
})
const origin=k=>base+'/index.html#'+(/^\d/.test(k)?'learn/'+k.replace('-','/'):'source/'+k)+'/experiment'
const rows=[],errors=[]
console.log('Figure QA:',dir)
async function visit(ctx,id,width,theme,forced){
  const p=await ctx.newPage()
  try{
    p.on('pageerror',e=>errors.push([id,e.message]))
    await p.emulateMedia({colorScheme:theme,forcedColors:forced?'active':'none',reducedMotion:'reduce'})
    await p.setViewportSize({width,height:width>=1000?900:840})
    await p.goto(origin(id),{waitUntil:'domcontentloaded'})
    const lab=p.locator('article [data-feature="'+id+'"]')
    await lab.waitFor({timeout:10000})
    const closed=lab.locator('details:not([open]):has(img)>summary').filter({visible:true})
    for(let i=0;i<30&&await closed.count();i++){
      const link=closed.first()
      await link.scrollIntoViewIfNeeded()
      await link.focus()
      await p.keyboard.press('Enter')
    }
    assert.equal(await closed.count(),0,id+' closed figure')
    await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))))
    const images=lab.locator('figure img,details>img').filter({visible:true})
    const total=await images.count()
    let count=0,native=0
    const dialog=p.locator('dialog.plate-zoom[open]')
    for(let i=0;i<total;i++){
      const picture=images.nth(i),figure=picture.locator('xpath=ancestor::figure[1]')
      const own=figure.locator('[data-exhibit], [data-method],video')
      const button=(await figure.count()&&await figure.locator('img').count()===1)?
        figure.locator('button.plate-open'):picture.locator('xpath=following-sibling::*[1][self::button]')
      if(await own.count()){
        assert.equal(await button.count(),0,id+' duplication')
        native++;continue
      }
      if(!await button.count()){
        assert(await picture.evaluate(img=>!!img.closest('button,a,[data-no-zoom]')),id+' missing control '+i)
        continue
      }
      assert.equal(await button.count(),1)
      await picture.scrollIntoViewIfNeeded()
      await picture.evaluate(e=>e.decode())
      await button.focus()
      const y=await p.evaluate(()=>scrollY)
      await button.press('Enter')
      await dialog.waitFor({timeout:3000})
      const big=dialog.locator('img'),pan=dialog.locator('.plate-glass')
      await big.evaluate(el=>el.decode())
      await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(ok)))
      assert.equal(await big.getAttribute('src'),await picture.getAttribute('src'))
      assert.equal(await big.getAttribute('alt'),await picture.getAttribute('alt'))
      assert.equal(await dialog.evaluate(el=>el.scrollWidth-el.clientWidth),0,id+' dialog')
      const start=await big.boundingBox(),space=await pan.boundingBox()
      assert(start.width<=space.width+1&&start.height<=space.height+1,id+' not fitted')
      await dialog.locator('[data-plate=plus]').click()
      await p.keyboard.press('=')
      const scale=await big.boundingBox()
      assert(Math.abs(scale.width-start.width*2)<=2,id+' zoom')
      const dx=scale.width/space.width>scale.height/space.height
      assert(Math.abs(scale.x+scale.width/2-space.x-space.width/2)<3,id+' horizontal zoom center')
      assert(Math.abs(scale.y+scale.height/2-space.y-space.height/2)<3,id+' vertical zoom center')
      const prior=await pan.evaluate((g,h)=>h?g.scrollLeft:g.scrollTop,dx)
      await p.keyboard.press(dx?'ArrowRight':'ArrowDown')
      const after=await pan.evaluate((g,h)=>h?g.scrollLeft:g.scrollTop,dx)
      assert(after>prior,id+' pan '+[prior,after])
      if(!i&&['1-9','Anth-19'].includes(id))await p.screenshot({path:path.join(dir,id+'-'+width+'-'+theme+'.png')})
      await p.keyboard.press('0')
      const back=await big.boundingBox()
      assert.equal(start.width,back.width)
      await p.keyboard.press('Escape')
      await dialog.waitFor({state:'hidden'})
      assert(await button.evaluate(el=>el===document.activeElement),id+' focus lost')
      assert(Math.abs(y-await p.evaluate(()=>scrollY))<=1,id+' scroll lost')
      if(!i){
        await picture.click()
        await dialog.waitFor({timeout:3000})
        await big.evaluate(el=>el.decode())
        await big.click()
        assert.equal(await dialog.getAttribute('data-large'),'true')
        await dialog.locator('[data-plate=close]').click()
        await dialog.waitFor({state:'hidden'})
      }
      count++
    }
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,id+' overflow')
    rows.push({id,width,theme,forced,total,native,count})
    console.log(id,width,theme,forced,JSON.stringify({total,native,count}))
  }finally{await p.close()}
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,headless:true,args:['--disable-background-networking','--disable-sync','--disable-extensions','--no-first-run','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']})
 try{
   const ctx=await browser.newContext({locale:'zh-CN',serviceWorkers:'block'})
   await ctx.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():(errors.push(['offline']),r.abort()))
   for(const id of ids){
     await visit(ctx,id,320,'dark',false)
     await visit(ctx,id,1280,'light',false)
   }
   await visit(ctx,'1-9',320,'light',true)
   assert(rows.some(r=>r.id==='2-1'&&r.count>=2))
   assert(rows.some(r=>r.id==='1-9'&&r.count>=3))
   assert(rows.some(r=>r.id==='Anth-19'&&r.count>=2))
   assert.deepEqual(errors,[])
   await ctx.close()
 }finally{
   fs.writeFileSync(path.join(dir,'results.json'),JSON.stringify({rows,errors}))
   await browser.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1})
