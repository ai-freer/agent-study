// A separate, native plate for concept A. Reuses the current edition’s two inks.
let actionSerial=0
function actionPlate(){
 const id='agency-'+(++actionSerial)
 const ink='var(--ink)',blue='var(--tone-mid)',paper='var(--surface)',light='var(--tone-wash)',deep='var(--tone-ink)'
 const pattern=s=>`url(#${id}-${s})`
 const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')
 const bearing=(x,y,r)=>`<g transform="translate(${x} ${y})">
   <circle r="${r}" fill="${light}"/><circle r="${r-3.5}" fill="${paper}" stroke-width=".85"/>
   <circle r="${r*.44}" fill="${ink}"/><path d="M-3 2L3 -2" stroke="${paper}" stroke-width="1.35"/>
   ${repeat(6,i=>`<circle transform="rotate(${60*i})" cy="${r-5.6}" r=".6" fill="${blue}" stroke="none"/>`)}
 </g>`
 const spar=(x,y,X,Y,thickness)=>{
  const len=Math.hypot(X-x,Y-y),angle=Math.atan2(Y-y,X-x)*180/Math.PI
  return `<g transform="translate(${x} ${y}) rotate(${angle})">
   <rect x="0" y="${4-thickness/2}" width="${len}" height="${thickness}" rx="6" fill="${ink}"/>
   <rect x="0" y="${-thickness/2}" width="${len}" height="${thickness}" rx="6" fill="${paper}"/>
   <rect x="21" y="-4.6" width="${len-42}" height="9.2" rx="4.5" fill="${light}" stroke-width="1.15"/>
   <path d="M26 -1.5h${len-52}" stroke="${blue}" stroke-width=".85"/>
   ${repeat(5,i=>`<path d="M${len-32-i*4} 6.5v${thickness/2-7}" stroke-width=".8" stroke="${blue}"/>`)}
  </g>`
 }
 const column=(x,y,h,held)=>`<g transform="translate(${x} ${y})">
   <path d="M0 0l34-3.3v-${h}l-34 3.3Z" fill="${held?blue:light}"/>
   <path d="M34 -3.3l10-14v-${h}l-10 14Z" fill="${held?deep:pattern('side')}"/>
   <path d="M0 -${h}l10-14 34-3.3-10 14Z" fill="${paper}"/>
   <path d="M3 -${h-3}l28-2.7" stroke="${held?paper:blue}" stroke-width=".85"/>
   ${held?'':`<path d="M0 0l34-3.3v-${h}l-34 3.3Z" stroke="none" fill="${pattern('fine')}"/>`}
 </g>`
 return `<svg role="img" aria-label="对话气泡连着机械夹臂，正把最后一根柱放进图表。" viewBox="0 0 540 304" xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round" stroke-linecap="round">
  <defs>
   <pattern id="${id}-dots" patternUnits="userSpaceOnUse" width="14" height="14"><circle cx="3" cy="3" r=".7" fill="${blue}"/></pattern>
   ${[['fine',4,blue,31],['side',3.1,ink,-27],['shade',3,blue,65]].map(([name,d,c,a])=>`<pattern id="${id}-${name}" patternUnits="userSpaceOnUse" width="${d}" height="${d}" patternTransform="rotate(${a})"><path d="M0 0v${d}" stroke-width="1.2" stroke="${c}"/></pattern>`).join('')}
   <path id="${id}-cloud" d="M69 175C40 160 24 139 24 109C24 67 64 31 126 31C190 31 237 65 237 109C237 156 191 191 131 191C119 191 108 190 98 188L43 217Q62 193 69 175Z"/>
  </defs>
  <rect x="9" y="8" width="522" height="288" fill="${pattern('dots')}" opacity=".28"/>
  <g fill="none" stroke="${blue}" stroke-width=".8">
   <path d="M12 30V12H30M510 12h18v18M12 274v18h18M510 292h18v-18"/>
   <path d="M48 109H491M206 17V265M417 20V249M116 15V225" stroke-dasharray="1 5"/>
   <path d="M273 10a118 118 0 0 1 157 122M44 63C80 16 159 6 212 42M253 159C233 201 180 216 138 211" stroke-dasharray="4 5"/>
   <circle cx="343" cy="53" r="31"/><circle cx="343" cy="53" r="42" stroke-dasharray="1 4"/>
   ${repeat(22,i=>`<path d="M0-33v-${i%5===0?5:2}" transform="translate(343 53) rotate(${i*9-94})"/>`)}
   <path d="M253 105C258 141 246 163 221 180M24 231h168" />
   <circle cx="264" cy="155" r="3" fill="${paper}"/><path d="M271 155h29M74 244h104" stroke-dasharray="1 3"/>
  </g>
  <g fill="none" stroke="${ink}" stroke-width="1.6">
   <g class="a-context">
    <use href="#${id}-cloud" x="5" y="6" fill="${ink}"/>
    <use href="#${id}-cloud" fill="${light}"/>
    <path d="M46 156C90 185 172 171 203 123C220 97 218 73 207 55C229 72 238 92 237 111C236 162 174 201 98 188L43 217Q63 191 69 175Q57 169 46 156Z" fill="${pattern('fine')}" stroke="none"/>
    <path d="M38 105C40 69 81 44 123 43M37 91C47 54 92 39 125 39M79 172C125 192 189 176 204 151" stroke="${blue}" stroke-width="1"/>
    ${[73,103,133].map((x,i)=>`<circle cx="${x}" cy="110" r="6.3" fill="${i===2?blue:ink}" stroke="${i===2?deep:ink}"/>`).join('')}
    <ellipse cx="131" cy="236" rx="67" ry="6.8" fill="${pattern('shade')}" stroke="none" opacity=".75"/>
   </g>
   <g class="a-document">
    <path d="M284 188L511 168L461 259L219 287Z" fill="${pattern('fine')}" stroke="${blue}" stroke-width=".8"/>
    <path d="M280 181L493 160L518 177L457 268L213 285Z" fill="${paper}"/>
    <path d="M272 172L479 152L508 173L446 262L208 285Z" fill="${paper}"/>
    <path d="M479 152L464 177L508 173Z" fill="${light}"/>
    <path d="M464 177L495 175L458 184Z" fill="${ink}" stroke="none"/>
    <path d="M285 187l30-3M281 193l22-2M416 250l22-2" stroke-width="1.1" stroke="${blue}"/>
    <path d="M252 246l201-19M256 241l34-50" stroke-width="1.4"/>
    ${repeat(5,i=>`<path d="M${255+i*7} ${242-i*10}l-5 .5" stroke-width=".9"/>`)}
    <path d="M265 228l175-17M274 213l178-17M284 198l172-17" stroke-width=".75" stroke-dasharray="2 4" stroke="${blue}"/>
    <path d="M268 260L401 247M265 265l66-6.5" stroke-width=".8" stroke="${blue}"/>
    ${column(288,242.6,24,false)}${column(341,237.6,39,false)}
    <path d="M394 232.5l34-3.3 10-14-34 3.3Z" fill="${light}" stroke="${deep}" stroke-width="1.3" stroke-dasharray="4 3"/>
    <path d="M394 224v-17m34 14V204" stroke-width=".9" stroke="${blue}" stroke-dasharray="2 3"/>
   </g>
   <g class="a-tool">
    <path d="M203 77h16a30 32 0 0 1 0 64h-16" fill="${pattern('side')}"/>
    <circle cx="206" cy="109" r="32" fill="${paper}"/><circle cx="206" cy="109" r="26.5" fill="${pattern('fine')}"/>
    <path d="M206 89h16a21 20 0 0 1 0 40h-16a20 20 0 0 1 0-40Z" fill="${light}"/>
    <path d="M208 85Q238 68 252 59L301 38Q330 25 346 40" stroke-width="1.1"/>
    <path d="M224 81L299 43Q326 29 345 44" stroke="${blue}" stroke-width=".9"/>
    ${spar(222,109,343,53,25)}
    ${spar(343,53,417,99,22)}
    ${bearing(222,109,16)}${bearing(343,53,19)}${bearing(417,99,14)}
    <path d="M408 107L379 128L381 154L394 162V149L390 145V134L420 112Z" fill="${paper}"/>
    <path d="M424 107L450 127L447 151L433 158V146L439 141L440 131L413 113Z" fill="${light}"/>
    <path d="M409 113l-24 18 1 15M427 114l17 15-1 12" stroke="${blue}" stroke-width="1.2"/>
    ${column(394,204,57,true)}
    <path d="M388 146l9 2v17l-9-3zM441 141l-10 3v15l10-6z" fill="${ink}"/>
    <path d="M391 151v7M435 146v7" stroke="${paper}" stroke-width=".9"/>
   </g>
  </g>
 </svg>`
}
