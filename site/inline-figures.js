// Local source plates embedded outside the page's own source gallery.
// Keep the gallery and all original file links intact.
;(()=>{
  'use strict'
  const root=document.getElementById('app')
  if(!root||!window.HTMLDialogElement)return
  const selector='article .feature :is(figure img[src],details>img[src])'
  const local=img=>/^local-(?:media\/[\w-]+\/|figures\/)[\w.-]+\.(?:webp|png|jpeg|jpg|svg)$/i.test(img.getAttribute('src')||'')
  let panel,opener
  const enhance=img=>{
    if(img.hasAttribute('data-inline-plate')||!local(img)||img.closest('a,button,[role="button"],[data-no-zoom]'))return
    const f=img.closest('figure')||img.closest('details')
    if(!f||f.querySelector('[data-exhibit],video,[data-method]'))return
    const caption=f.matches('figure')&&f.querySelectorAll('img').length===1?f.querySelector('figcaption'):null
    img.dataset.inlinePlate=''
    const link=caption?.querySelector('a,button')
    const trigger=document.createElement('button')
    trigger.type='button'
    trigger.className='plate-open'
    trigger.setAttribute('aria-haspopup','dialog')
    trigger.setAttribute('aria-label','放大原图 · '+(img.alt||caption?.textContent||'资料插图').trim())
    trigger.textContent=link?'放大':'放大原图'
    if(caption)caption.append(trigger)
    else img.after(trigger)
    trigger.addEventListener('click',()=>display(img,trigger))
    img.addEventListener('click',()=>display(img,trigger))
  }
  function scan(node){
    if(node.nodeType!==1)return
    if(node.matches(selector))enhance(node)
    else if(node.localName!=='svg'&&node.querySelector('img'))node.querySelectorAll(selector).forEach(enhance)
  }
  scan(root)
  new MutationObserver(records=>{
    for(const record of records)for(const node of record.addedNodes)scan(node)
  }).observe(root,{childList:true,subtree:true})
  function release(){
    if(panel?.open)panel.close()
  }
  window.addEventListener('hashchange',release)
  function display(original,button){
    if(panel?.open||!local(original))return
    opener=button
    const d=document.createElement('dialog')
    d.className='reader-panel plate-zoom'
    d.setAttribute('aria-label','原图阅读')
    d.innerHTML=`<div class="plate-tools">
      <b>原图</b><button type="button" data-plate="minus" aria-label="缩小原图">−</button>
      <button type="button" data-plate="fit" aria-label="适应窗口">适窗</button>
      <button type="button" data-plate="plus" aria-label="放大一级">＋</button>
      <button type="button" data-plate="close" autofocus aria-label="关闭原图">×</button>
    </div><div class="plate-glass" tabindex="0" aria-label="可用方向键滚动原图">
      <img draggable="false" alt="">
    </div><div class="plate-foot"><span role="status" aria-atomic="true"></span><p></p></div>`
    const glass=d.querySelector('.plate-glass'),big=glass.querySelector('img')
    const control=k=>d.querySelector('[data-plate="'+k+'"]')
    const say=d.querySelector('[role=status]')
    const levels=[1,1.5,2,3,4,6,8]
    let level=0,start
    big.alt=original.alt
    d.querySelector('.plate-foot p').textContent=original.alt||'文中插图'
    const resize=(next=level,x=glass.clientWidth/2,y=glass.clientHeight/2)=>{
      if(!big.naturalWidth||!d.open)return
      const ww=glass.clientWidth,hh=glass.clientHeight
      const before=big.getBoundingClientRect(),view=glass.getBoundingClientRect()
      const across=(view.left+x-before.left)/Math.max(before.width,1)
      const down=(view.top+y-before.top)/Math.max(before.height,1)
      level=Math.min(levels.length-1,Math.max(0,next))
      const fit=Math.min(ww/big.naturalWidth,hh/big.naturalHeight)
      big.style.width=Math.max(1,Math.floor(big.naturalWidth*fit*levels[level]))+'px'
      glass.scrollLeft=level?big.offsetWidth*across-x:0
      glass.scrollTop=level?big.offsetHeight*down-y:0
      for(const [dir,limit]of [['minus',0],['plus',levels.length-1]]){
        control(dir).setAttribute('aria-disabled',String(level===limit))
      }
      d.dataset.large=String(level!==0)
      control('fit').textContent=level?Math.round(levels[level]*100)+'%':'适窗'
      say.textContent=level?'点百分比还原。放大后可拖动或用方向键。':'点图放大，按 Esc 关闭。'
    }
    const redraw=()=>resize()
    d.addEventListener('close',()=>{
      window.removeEventListener('resize',redraw)
      if(opener?.isConnected&&opener===button)opener.focus({preventScroll:true})
      d.remove()
      if(panel===d){panel=null;opener=null}
    },{once:true})
    d.addEventListener('click',event=>{
      const target=event.target
      if(target===d||target===control('close'))return release()
      if(target===control('minus'))resize(level-1)
      if(target===control('plus'))resize(level+1)
      if(target===control('fit'))resize(0)
      if(target===big){
        if(start?.moved){start=null;return}
        const r=big.getBoundingClientRect(),g=glass.getBoundingClientRect()
        // Center the selected position even when the fitted image had gutters.
        const u=(event.clientX-r.left)/r.width,v=(event.clientY-r.top)/r.height
        resize(level===0?3:0)
        if(level){
          glass.scrollLeft=big.offsetWidth*u-g.width/2
          glass.scrollTop=big.offsetHeight*v-g.height/2
        }
      }
    })
    d.addEventListener('keydown',event=>{
      if(event.ctrlKey||event.metaKey||event.altKey)return
      const key=event.key
      if(['+','=','-','0'].includes(key)){
        event.preventDefault()
        resize(key==='0'?0:level+(key==='-'?-1:1))
      }
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(key)){
        event.preventDefault()
        glass.scrollBy({left:key==='ArrowRight'?72:key==='ArrowLeft'?-72:0,top:key==='ArrowDown'?72:key==='ArrowUp'?-72:0})
      }
    })
    big.addEventListener('pointerdown',event=>{
      start=null
      if(!level||event.pointerType!=='mouse'||event.button!==0)return
      start={x:event.clientX,y:event.clientY,left:glass.scrollLeft,top:glass.scrollTop,moved:false}
      big.setPointerCapture(event.pointerId)
    })
    big.addEventListener('pointermove',event=>{
      if(!start||!event.buttons)return
      const x=start.x-event.clientX,y=start.y-event.clientY
      if(Math.abs(x)+Math.abs(y)>4)start.moved=true
      if(start.moved){glass.scrollLeft=start.left+x;glass.scrollTop=start.top+y}
    })
    big.addEventListener('pointercancel',()=>{start=null})
    window.addEventListener('resize',redraw)
    d.setAttribute('aria-modal','true')
    document.body.append(d);panel=d
    d.showModal()
    big.addEventListener('load',redraw,{once:true})
    big.addEventListener('error',()=>{say.textContent='未能加载这幅原图。请关闭后查看原图出处。'},{once:true})
    big.src=original.getAttribute('src')
    if(big.complete)redraw()
  }
})()
