// Six entry points to the same readings, never a second copy of the lesson.
function selectionPage(id){
 const edition=editions.find(e=>e.id===id)||currentEdition
 const sel=edition.selection||currentEdition.selection
 const row=({key,area,section,question,note})=>{
  const item=items.find(v=>v.key===key)
  return `<a class="sel-story" data-area="${area}" href="${item.href}">
   <div class="sel-art" aria-hidden="true">${/^\d/.test(key)?chapterPlate(key):sourcePlate(key)}</div>
   <div class="sel-detail"><small>${esc(section)}</small><h2><span>${esc(question).split(/(?<=，)/).map(phrase=>`<span>${phrase}</span>`).join('')}</span> ${icon('arrow',18)}</h2><p>${esc(note)}</p></div>
  </a>`
 }
 const archive=editions.length>1?`<div class="sel-archive"><small>往期选读</small>${editions.filter(e=>e.selection).map(e=>`<a href="#selection/${esc(e.id)}" ${e.id===edition.id?'aria-current="page" class="active"':''}>${esc(e.name||e.label)} · ${esc(e.id)}</a>`).join('')}</div>`:''
 return `<div class="frame selection">
  <div class="crumb"><a href="#home">首页</a>　/　<a href="#practice">互动实验</a>　/　${edition===currentEdition?'本期选读':esc(edition.name||edition.id)+'选读'}</div>
  <div class="sel-head"><h1>${esc(sel.title)}</h1>
    <p>${esc(sel.note)}</p>
  </div>
  <div class="sel-grid">${sel.items.map(row).join('')}</div>
  <div class="sel-foot"><a href="#practice">查看全部互动实验 ${icon('arrow',16)}</a><a href="#sources">查找原始资料 ${icon('arrow',16)}</a></div>
  ${archive}
 </div>`
}
