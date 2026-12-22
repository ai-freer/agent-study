// Three technical vignettes drawn for the source readings. Vector strokes use
// the same paper, hatching and spot inks as the illustrated chapter headings.
let studyPlateSerial=0
function sourcePlate(key){
 const uid='study-print-'+ ++studyPlateSerial
 const ink='var(--ink)', spot='var(--tone-mid)', dark='var(--tone-ink)', pale='var(--tone-wash)', paper='var(--surface)'
 const hatch='url(#'+uid+'-t)', black='url(#'+uid+'-k)'
 const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 const group=(x,y,art,angle=0,s=1)=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})">${art}</g>`
 const path=(d,f=paper,c=ink,w=2,dash='')=>`<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${w}"${dash?' stroke-dasharray="'+dash+'"':''}/>`
 const line=(d,c=ink,w=1.45,dash='')=>path(d,'none',c,w,dash)
 const box=(x,y,w,h,f=paper,r=2,c=ink,b=2)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" stroke="${c}" stroke-width="${b}" fill="${f}"/>`
 const dot=(x,y,r,f=paper,c=ink,w=1.7)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${c}" stroke-width="${w}"/>`
 const screw=(x,y)=>dot(x,y,3.8,pale)+line(`M${x-2} ${y+1.5}l4-3`)
 const ticks=(x,y,r,len,c,n)=>many(n,i=>group(x,y,line(`M0 ${-r}v${i%5?len/2:len}`,c,1.5),i*360/n))
 const rules=(x,y,widths,gap=8,c=ink)=>many(widths.length,i=>line(`M${x} ${y+i*gap}h${widths[i]}`,c,i?1.35:2.4))
 const trace=(d)=>line(d,spot,1.5,'5 6')
 // A bank of tool drawers. Only one comes out. The magnified tool stands for
 // the tool schema that is selected for the current turn.
 function tools(){
  const tray=(x,y,fill)=>group(x,y,box(0,0,91,51,fill)+
   box(27,10,36,12,paper,1,ink,1.25)+line('M34 16h20',dark,1.6)+
   path('M27 38Q27 25 45 25Q64 25 64 38Z',black)+line('M30 34Q45 22 61 34',paper,1.2)+dot(9,25,2,ink)+dot(82,25,2,ink))
  const wrench=path('M-9-17Q-28-28-18-51L-5-37H6L18-51Q28-28 9-17L9 29A15 15 0 1 1-9 29Z',spot)+
   line('M-3-15V25',pale,2.8)+dot(0,41,6,paper)+line('M-15-37L-6-29H7L15-37',dark,1.5)
  return trace('M19 231H417M44 170V35H405M87 14V249')+
   path('M60 228H293L338 202H151Z',hatch,'none')+
   path('M67 65L121 33H332L279 65Z',pale)+path('M279 65L332 33V201L279 232Z',black)+
   line('M80 60L122 37H321M291 67L329 44',spot,1.5)+
   box(67,65,212,167,paper)+box(73,70,200,157,ink,0)+
   tray(76,72,pale)+tray(177,72,paper)+tray(76,124,paper)+tray(76,176,paper)+tray(177,176,pale)+
   path('M177 125H268V172H177Z',black)+path('M104 184L186 131H265L187 184Z',pale)+
   path('M187 184L268 132V169L187 226Z',hatch)+
   many(4,i=>group(128+i*15,169-i*10,path('M0 21V-5H5V-13H37L42-5H74V21Z',i===2?spot:paper,ink,1.3)+rules(8,0,[29,48,38],5,dark)))+
   tray(96,181,pale)+
   group(320,137,
    path('M-11 51H12V128Q10 141 0 141Q-11 141-11 128Z',black)+
    box(-14,66,28,16,pale,2)+line('M-6 86V128',paper,2.5)+
    dot(3,3,68,ink)+dot(0,0,68,pale)+dot(0,0,61,paper)+ticks(0,0,64,5,spot,40)+
    group(0,0,wrench,67)+line('M-51-10A52 52 0 0 1-16-49',spot,3),-43)+
   line('M354 55l12-18M369 68l22-10M337 44l3-17',spot,2.5)
 }
 // A local file stays in the filing case. The return slip crosses the boundary.
 function boundary(){
  const folder=path('M0 92V3Q0 0 4 0H47L63 13H133Q140 13 140 20V92Z',hatch)+
    group(29,-26,box(3,3,87,109,ink)+box(0,0,87,109)+rules(12,13,[26,56,37,63,34,52],8),-9)+
    group(62,-35,box(2,2,77,110,ink)+box(0,0,77,110)+box(10,11,19,15,spot,1,dark)+rules(36,13,[28,19],7)+rules(10,36,[52,41,46,35],8,dark),5)+
    path('M0 92L-9 34Q-10 29-5 29H123Q130 29 131 35L140 92Z',pale)+
    line('M-3 35H124M5 83H136',spot)+box(29,46,64,20,paper,1)+rules(36,52,[42,27],6)
  const receipt=path('M0 0H86V57L80 52L73 57L66 52L59 57L52 52L45 57L38 52L31 57L24 52L17 57L10 52L3 57L0 54Z')+
   dot(19,23,10,spot,dark)+line('M14 23l4 4l6-8',paper,2)+rules(36,17,[35,29,21],6)+line('M9 42H75',ink,1,'3 3')
  const cloud=path('M19 89A28 28 0 0 1 27 34A43 43 0 0 1 107 24A28 28 0 0 1 142 48A21 21 0 0 1 138 89Z',pale)
  return trace('M27 235H409M239 14V253M349 226V35M94 43H421')+
   group(269,29,group(3,4,cloud)+cloud+line('M36 32Q49 3 79 10M124 34l5 8',spot,2.5)+
    many(3,i=>box(44+4*i,33+12*i,67,13,i===1?hatch:paper,1)+dot(101+4*i,39+12*i,2,dark,dark,1)))+
   path('M191 57L233 28L253 35L213 66V239L191 231Z',hatch)+
   path('M213 66L253 35V207L213 239Z',pale)+
   path('M222 117L245 100V153L222 170Z',ink)+line('M224 106l18-14M224 179l18-14',spot,2)+
   group(36,128,folder)+line('M117 108Q135 77 175 95L224 135',dark,2,'5 5')+
   group(235,123,group(3,3,receipt)+receipt,14)+
   line('M327 171C367 181 390 163 381 140',dark,2,'5 4')+
   path('M374 144L379 132L388 142Z',dark,dark)+dot(380,206,4,spot,dark)+dot(393,206,4,paper,dark)+dot(406,206,4,paper,dark)
 }
 // The service timer can turn, but the physical disconnect opens the circuit.
 function stop(){
  const dial=dot(3,5,73,ink)+dot(0,0,73,hatch)+dot(0,0,66,paper)+ticks(0,0,61,10,ink,60)+
   line('M-39-32A50 50 0 0 1 44-24',spot,7)+dot(0,0,37,pale,spot,1.3)+
   path('M-8 5L-31-33L3-7L43-17L8 4L-2 14Z',ink)+dot(0,0,6,paper)+
   line('M-81-38A89 89 0 0 1-20-87',spot,2.4)+path('M-24-94L-11-89L-19-80Z',spot,spot)
  const contact=(x,y)=>group(x,y,box(-21,0,42,33,black)+box(-21,-12,42,32,pale)+dot(0,0,10,paper)+screw(0,0))
  return trace('M21 52H421M68 22V246M320 24V247M34 228H439')+
   line('M103 133H61V221H304V149M221 94H351V153',ink,5)+
   line('M103 133H61V221H304V149M221 94H351V153',paper,1.8)+group(126,126,dial)+
   path('M234 130H395L412 146V220H251L234 202Z',hatch)+
   box(234,130,161,73,paper)+line('M395 203L412 220',ink,2)+
   screw(245,141)+screw(383,141)+screw(245,191)+screw(383,191)+
   contact(351,152)+group(276,152,box(-8,-9,126,18,hatch,5)+
     path('M54-14H148Q161-14 161 0Q161 14 148 14H54Z',spot)+
     many(8,i=>line(`M${73+i*9} -12V12`,dark,1.6))+line('M64-8H145',pale,2),-49)+contact(276,152)+
   group(263,90,line('M0 0V39',ink,1.8)+
    path('M-31-39H31V5L19 17H-19L-31 5Z',paper)+
    dot(0,8,3,paper)+box(-14,-27,9,24,dark,1,dark)+box(5,-27,9,24,dark,1,dark),9)+
   trace('M334 127Q364 104 369 66')+line('M339 119L331 130L344 127',dark,2)
 }
 const draw={'Anth-06':tools,'OAI-12':boundary,'DS-11':stop}[key]
 if(!draw)return ''
 const pattern=(id,color,bg,d)=>`<pattern id="${uid}-${id}" width="${d}" height="${d}" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">${box(0,0,d,d,bg,0,'none',0)}${line(`M1 0V${d}`,color,1.1)}</pattern>`
 return `<svg viewBox="0 0 460 272" role="img" aria-label="${({'Anth-06':'从多格工具箱取出当前需要的扳手','OAI-12':'原件留在文件夹里，一张回单穿过边界抵达云端','DS-11':'定时器仍在走，挂着暂停标记的开关保持断开'})[key]}">
 <defs>${pattern('t',spot,pale,4.5)}${pattern('k',ink,paper,3.4)}</defs>
 <g stroke-linejoin="round" stroke-linecap="round">${draw()}</g></svg>`
}
