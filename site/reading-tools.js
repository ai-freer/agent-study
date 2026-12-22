// Long-table comparison and source figures are local and opt-in.
function mountReadingTools(host, page, source, guide){
 const lens=host.querySelector('.time-lens')
 if(lens)lens.onclick=e=>{
  const choice=e.target.closest('[data-lens]')
  if(!choice)return
  lens.querySelectorAll('[data-lens]').forEach(btn=>btn.setAttribute('aria-pressed',choice===btn))
  lens.querySelectorAll('[data-side]').forEach(el=>el.hidden=el.dataset.side!==choice.dataset.lens)
 }
 const modal=document.createElement('dialog'),viewer=document.createElement('dialog')
 modal.className='reader-panel'
 viewer.className='reader-panel viewer'
 for(const el of [modal,viewer]){
  document.body.append(el)
  el.onclick=e=>{if(e.target===el||e.target.closest('[data-dismiss],a[href^="#"]'))el.close()}
  el.addEventListener('close',()=>{if(!el.open)el.replaceChildren()})
 }
 const head=(title,aside='')=>`<div class="panel-title"><h2>${esc(title)}</h2>${aside}<button type="button" data-dismiss aria-label="关闭" autofocus>${icon('close')}</button></div>`
 function display(target,title,layers,aside){
  target.setAttribute('aria-label',title)
  target.innerHTML=head(title,aside)+layers
  if(!target.open)target.showModal()
  target.scrollTop=0
 }
 function showFigure(start){
  const entries=page.media
  if(!entries?.[start]||!source)return
  let pos=start
  display(viewer,'原文对照',`<div class="media-layout">
   <div class="media-nav">
    <button type="button" data-prev aria-label="上一件">${icon('back',18)}</button>
    <select aria-label="跳转原文图表">${entries.map(({title,page},i)=>`<option value="${i}">${page?'第 '+page+' 页':String(i+1).padStart(2,'0')}　${esc(title)}</option>`).join('')}</select>
    <button type="button" data-next aria-label="下一件">${icon('arrow',18)}</button>
    <button type="button" data-zoom>放大</button>
   </div>
   <div class="media-view" tabindex="0" aria-label="图表内容"></div>
   <div class="media-caption" aria-live="polite"></div>
   </div>`,external(source))
  const container=viewer.querySelector('.media-view'),pick=viewer.querySelector('select')
  const prev=viewer.querySelector('[data-prev]'),next=viewer.querySelector('[data-next]'),zoom=viewer.querySelector('[data-zoom]')
  function update(nextIndex){
    pos=Math.max(0,Math.min(entries.length-1,nextIndex))
    const entry=entries[pos],isVideo=entry.file.endsWith('.mp4')
    const path=`local-media/${source.id}/${entry.file}`
    pick.value=pos
    prev.disabled=pos===0
    next.disabled=pos===entries.length-1
    zoom.textContent=entry.page?'整页':'放大'
    zoom.hidden=isVideo
    container.classList.remove('zoomed')
    container.classList.toggle('page-width',Boolean(entry.page))
    container.innerHTML=isVideo?
     `<video src="${path}" controls playsinline preload="metadata" aria-label="${esc(entry.title)}"></video>`:
     `<img src="${path}" alt="${esc(entry.title)}" decoding="async">`
    const figure=container.firstChild
    const focusPage=()=>{
     if(container.firstChild===figure&&container.classList.contains('page-width'))
      container.scrollTop=Math.round(figure.clientHeight*(entry.focus||0))
    }
    figure.onerror=()=>{if(figure===container.firstChild)container.innerHTML='<p>未能打开这个附件，请查看原文。</p>'}
    figure.onload=focusPage
    container.scrollTo(0,0)
    if(figure.complete)focusPage()
    zoom.onclick=()=>{
     container.scrollTo(0,0)
     if(entry.page){
      const fit=container.classList.toggle('page-width')
      zoom.textContent=fit?'整页':'适应宽度'
      focusPage()
     }else zoom.textContent=container.classList.toggle('zoomed')?'适应窗口':'放大'
    }
    const desc=[source.id,entry.page?'PDF 第 '+entry.page+' 页':'附件 '+(pos+1),entry.title].join(' · ')
    viewer.querySelector('.media-caption').innerHTML=`<strong>${esc(desc)}</strong>${entry.caption?'<p>'+esc(entry.caption)+'</p>':''}`
  }
  pick.onchange=()=>update(+pick.value)
  prev.onclick=()=>update(pos-1)
  next.onclick=()=>update(pos+1)
  container.onclick=e=>{if(e.target.tagName==='IMG')zoom.click()}
  viewer.onkeydown=e=>{
    if(e.target.closest('select,video,.zoomed'))return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      update(pos+(e.key==='ArrowRight'?1:-1))
    }
  }
  update(start)
 }
 function compare(table,title){
  const headers=[...table.tHead.rows[0].cells].map(h=>h.textContent.trim())
  const rows=[...table.tBodies[0].rows].map(tr=>[...tr.cells].map(td=>td.innerHTML))
  const count=rows.length
  const options=rows.map((row,i)=>{
   const keys=row.map(c=>textOf(c.replace(/<button .*?<\/button>/g,'')).trim())
   const label=keys[0].length<5?keys.slice(0,2).join(' '):keys[0]
   return `<option value="${i}">${i+1} · ${esc(label.slice(0,68))}</option>`
  }).join('')
  display(modal,'逐行对照',`<div class="table-compare">
   <p class="compare-name">${esc(title)}</p>
   <div class="compare-controls"><label>阅读行<select data-left aria-label="阅读行">${options}</select></label>
    <label>对照行<select data-right aria-label="对照行"><option value="">只读一行</option>${options}</select></label>
    <button data-direction="-1" aria-label="上一行">${icon('back',16)}</button><button data-direction="1" aria-label="下一行">${icon('arrow',16)}</button>
   </div>
   <div class="compare-cells" aria-live="polite"></div></div>`)
  const left=modal.querySelector('[data-left]'),right=modal.querySelector('[data-right]')
  const buttons=[...modal.querySelectorAll('[data-direction]')]
  const result=modal.querySelector('.compare-cells')
  function change(){
   const a=+left.value,compare=right.value!=='',b=+right.value
   buttons[0].disabled=a===0
   buttons[1].disabled=a===count-1
   result.classList.toggle('paired',compare)
   result.innerHTML=headers.map((name,i)=>`<div>
    <b>${esc(name)}</b><div class="comparison-row"><div>${rows[a][i]}</div>${compare?'<div>'+rows[b][i]+'</div>':''}</div></div>`).join('')
   result.scrollTop=0
   modal.scrollTop=0
  }
  left.onchange=right.onchange=change
  buttons.forEach(b=>b.onclick=()=>{left.value=Number(left.value)+Number(b.dataset.direction);change()})
  change()
 }
 function mediaClick(e){
  const btn=e.target.closest('[data-exhibit]')
  if(btn)showFigure(+btn.dataset.exhibit)
 }
 modal.addEventListener('click',mediaClick)
 host.addEventListener('click',mediaClick)
 for(const outer of host.querySelectorAll('.data-table')){
  const table=outer.querySelector('table'),rows=table.tBodies[0].rows.length
  const cols=table.tHead.rows[0].cells.length
  const headings=[...host.querySelectorAll('article h2,article h3,article h4')].filter(h=>h.compareDocumentPosition(outer)&Node.DOCUMENT_POSITION_FOLLOWING)
  const title=headings.at(-1)?.textContent||'数据表'
  const wrap=outer.querySelector('.tablewrap')
  wrap.setAttribute('aria-label',title)
  if(guide?.key==='launch'&&outer.closest('#s4')&&rows===24){mountChecklist(outer,table);continue}
  if(rows<2&&cols<4)continue
  const bar=document.createElement('div')
  bar.className='table-bar'
  bar.innerHTML=`<small>${rows} 行 · ${cols} 列</small><button type="button" aria-haspopup="dialog">${icon('list',15)}逐行对照</button>`
  bar.querySelector('button').onclick=()=>compare(table,title)
  outer.prepend(bar)
  // The same row may describe several figures or a multi-page algorithm.
  if(source?.kind==='paper'&&headings.at(-1)?.id==='s3-2'){
   page.media.forEach((v,i)=>{
    const btn=`<button class="media-link" type="button" data-exhibit="${i}" aria-haspopup="dialog">第 ${v.page} 页 ⤢</button>`
    for(const row of v.rows)table.tBodies[0].rows[row].cells[0].insertAdjacentHTML('beforeend','<br>'+btn)
    if(!v.rows.length)outer.insertAdjacentHTML('afterend',`<p class="minor">补充图表 · ${esc(v.title)}　${btn}　${esc(v.caption)}</p>`)
   })
  }
  if(cols>3)outer.classList.add('wide')
  if(rows>7)outer.classList.add('long')
 }
 if(page.handbook){
  const input=host.querySelector('#handbook input')
  input.oninput=()=>{
   const q=fold(input.value)
   let n=0
   for(const a of host.querySelectorAll('.manual-links a')){
    a.hidden=!fold(a.textContent).includes(q)
    if(!a.hidden)n++
   }
   $('.manual-count').textContent=n?'共 '+n+' 节':'没有符合条件的章节'
  }
 }
 const quick=document.createElement('button')
 quick.className='reader-index'
 quick.hidden=true
 quick.innerHTML=icon('list',16)+'目录'
 quick.setAttribute('aria-haspopup','dialog')
 quick.onclick=()=>{
  const links=host.querySelector('.rail .contents').innerHTML
  display(modal,'阅读目录','<div class="small-directory">'+links+'</div>')
 }
 host.querySelector('article').append(quick)
 return ()=>{
  host.removeEventListener('click',mediaClick)
  for(const el of [modal,viewer]){if(el.open)el.close();el.remove()}
 }
}
function mountChecklist(outer,table){
 const saved=load('launch-checks',[])
 const rows=[...table.tBodies[0].rows].map((tr,i)=>{
  const key=tr.cells[3].textContent.trim()
  return `<div class="accept-row">
   <label><input type="checkbox" ${saved.includes(key)?'checked':''} value="${esc(key)}"><small>${i+1} · ${tr.cells[1].textContent} · ${tr.cells[2].textContent}</small>${esc(key)}</label>
   <details><summary>核验方法</summary><dl>${[4,5,6].map(n=>`<dt>${table.tHead.rows[0].cells[n].textContent}</dt><dd>${tr.cells[n].innerHTML}</dd>`).join('')}</dl></details>
   </div>`
 }).join('')
 outer.className='acceptance'
 outer.innerHTML=`<div class="check-control"><strong role="status"></strong><label><input type="checkbox"> 只看未核对</label></div><small>勾选记录只保存在这台设备，勾完仍需核对实际验收证据。</small>${rows}`
 const only=outer.querySelector('.check-control input')
 const checks=[...outer.querySelectorAll('.accept-row input')]
 const mark=()=>{
  const done=checks.filter(e=>e.checked)
  outer.querySelector('[role=status]').textContent='已核对 '+done.length+' / '+checks.length
  checks.forEach(e=>e.closest('.accept-row').hidden=e.checked&&only.checked)
  return done.map(e=>e.value)
 }
 outer.onchange=()=>store('launch-checks',mark())
 mark()
}
