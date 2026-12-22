// Apply the stored choice before the first stylesheet paints, including offline.
;(()=>{
  'use strict'
  const root=document.documentElement
  const key='study-appearance'
  const scheme=window.matchMedia?.('(prefers-color-scheme: dark)')
  const names={system:'跟随系统',light:'日间',dark:'夜间'}
  const drawings={
    system:'<circle cx="12" cy="12" r="8.1"/><path d="M12 3.9a8.1 8.1 0 0 0 0 16.2Z" fill="currentColor" stroke="none"/>',
    light:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    dark:'<path d="M20.7 14.5A9 9 0 0 1 9.5 3.3 9 9 0 1 0 20.7 14.5Z"/>',
    tick:'<path d="m5 12 4.5 4.5L19 7"/>'
  }
  const symbol=name=>`<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7">${drawings[name]}</svg>`
  function choice(){
    try{
      const value=JSON.parse(localStorage.getItem(key))
      if(value==='light'||value==='dark')return value
    }catch{}
    return 'system'
  }
  let mode=choice(),trigger,panel
  function apply(){
    const effective=mode==='system'?scheme?.matches?'dark':'light':mode
    root.dataset.appearance=mode
    root.dataset.scheme=effective
    root.style.colorScheme=effective
    if(!trigger)return
    const title=names[mode]+(mode==='system'?'（'+names[effective]+'）':'')
    trigger.title='阅读外观 · '+title
    trigger.setAttribute('aria-label','切换日夜模式，当前'+title)
    trigger.innerHTML=symbol(mode)
    for(const el of panel.querySelectorAll('[data-choice]')){
      el.setAttribute('aria-pressed',String(el.dataset.choice===mode))
    }
    panel.querySelector('small').textContent=names[effective]
  }
  apply()
  const reflect=()=>{if(mode==='system')apply()}
  if(scheme?.addEventListener)scheme.addEventListener('change',reflect)
  else scheme?.addListener?.(reflect)
  window.addEventListener('storage',event=>{
    if(event.key!==key&&event.key!==null)return
    mode=choice()
    apply()
  })
  function ready(){
    const slot=document.querySelector('.mast .actions')
    if(!slot||trigger)return
    const outer=document.createElement('div')
    outer.className='appearance'
    outer.innerHTML=`<button id="appearance" type="button" aria-expanded="false" aria-controls="appearance-panel"></button>
      <div id="appearance-panel" role="group" aria-label="阅读外观" hidden>
        <div class="appearance-top">阅读外观 <small></small></div>
        ${Object.entries(names).map(([id,name])=>`<button type="button" data-choice="${id}">${symbol(id)}${name}${symbol('tick')}</button>`).join('')}
      </div>`
    trigger=outer.querySelector('#appearance')
    panel=outer.querySelector('#appearance-panel')
    slot.append(outer)
    apply()
    function close(restore=false){
      if(panel.hidden)return
      panel.hidden=true
      trigger.setAttribute('aria-expanded','false')
      if(restore)trigger.focus({preventScroll:true})
    }
    const choices=Array.from(panel.querySelectorAll('button'))
    trigger.addEventListener('click',()=>{
      if(!panel.hidden){close(true);return}
      panel.hidden=false
      trigger.setAttribute('aria-expanded','true')
      choices.find(b=>b.dataset.choice===mode).focus({preventScroll:true})
    })
    panel.addEventListener('click',event=>{
      const option=event.target.closest('[data-choice]')
      if(!option)return
      mode=option.dataset.choice
      try{
        if(mode==='system')localStorage.removeItem(key)
        else localStorage.setItem(key,JSON.stringify(mode))
      }catch{}
      apply()
      close(true)
    })
    outer.addEventListener('keydown',event=>{
      if(panel.hidden)return
      if(event.key==='Escape'){event.preventDefault();close(true);return}
      const i=choices.indexOf(document.activeElement)
      const next={ArrowDown:(i+1)%3,ArrowUp:(i+2)%3,Home:0,End:2}[event.key]
      if(Number.isInteger(next)){event.preventDefault();choices[next].focus()}
    })
    for(const name of ['pointerdown','focusin']){
      document.addEventListener(name,e=>{if(!panel.hidden&&!outer.contains(e.target))close()},true)
    }
    window.addEventListener('hashchange',()=>close())
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true})
  else ready()
})()
