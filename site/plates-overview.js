/* Learning atlas · eleven original line plates. No text is embedded in the art.
   The drawing is in a 540 × 304 frame. Pattern names never cross instances. */
let overviewPlateSerial = 0
function overviewPlate(n) {
  const chapter = Number(n)
  if (!Number.isInteger(chapter) || chapter < 0 || chapter > 10) return ''
  const id = 'overview-' + chapter + '-' + ++overviewPlateSerial
  const ink='var(--ink)', blue='var(--tone-mid)', light='var(--tone-wash)', dark='var(--tone-ink)', paper='var(--surface)'
  const ref = key => `url(#${id}-${key})`
  const hatch=ref('hatch'), shade=ref('shade'), cross=ref('cross'), faint=ref('faint')
  const repeat=(count,draw)=>Array.from({length:count},(_,i)=>draw(i)).join('')
  const g=(transform,body,attrs='')=>`<g transform="${transform}" ${attrs}>${body}</g>`
  const p=(d,fill=paper,stroke=ink,width=1.6,extra='')=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" ${extra}/>`
  const l=(d,stroke=ink,width=1,attrs='')=>p(d,'none',stroke,width,attrs)
  const dash=(d,color=blue,span='3 5',width=1)=>l(d,color,width,`stroke-dasharray="${span}"`)
  const box=(x,y,w,h,fill=paper,r=2,stroke=ink,width=1.55)=>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
  const c=(x,y,r,fill=paper,stroke=ink,width=1.45)=>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
  const e=(x,y,a,b,fill=paper,stroke=ink,width=1.45)=>
    `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
  const pin=(x,y,r=4)=>c(x,y,r,light,ink,1.15)+l(`M${x-r*.51} ${y+r*.41}l${r} ${-.81*r}`,ink,1)
  const tick=(x,y,s=1,color=blue)=>g(`translate(${x} ${y}) scale(${s})`,p('M-10-2L-3 4L11-9L-3 9Z',color,color,1))
  const rules=(x,y,ww,color=ink,step=6)=>ww.map((w,i)=>l(`M${x} ${y+i*step}h${w}`,color,i===0?1.5:.9)).join('')
  const scale=(x,y,count,step,length,color=ink)=>repeat(count,i=>l(`M${x+i*step} ${y}v${length*(i%5===0?1:i%2?.44:.64)}`,color,.85))
  const teeth=(x,y,r,count,h,color=ink,span=360,angle=0)=>repeat(count,i=>g(`rotate(${angle+i*span/count} ${x} ${y})`,
      l(`M${x} ${y-r}v${i%5===0?h:h*.53}`,color,i%5===0?1.35:.78)))
  const foot=(x,y,w,h=7)=>e(x,y,w,h,faint,'none')
  let clips=''
  const mask=(key,shape,content)=>{
    clips+=`<clipPath id="${id}-${key}">${shape}</clipPath>`
    return `<g clip-path="${ref(key)}">${content}</g>`
  }

  // 00. A complete checklist and an empty receiving drawer.
  function receipt() {
    const tray = p('M245 134L325 49L508 76V170L423 254L245 226Z',hatch)+
      p('M245 134L325 49L508 76L423 161Z',light)+
      p('M257 131L328 58L495 81L421 153Z',shade)+
      p('M328 58L495 81L464 113L328 94Z',cross)+
      p('M328 94L464 113L421 153L294 136Z',light)+
      l('M328 58V94L292 136M501 79L424 157M432 163L503 92M432 237L503 166',ink,1)+
      dash('M311 132L339 103L425 115L395 143Z',dark,'4 4',1.2)+
      p('M245 134L423 161V254L245 226Z',paper)+
      g('matrix(1 .155 0 1 245 134)',
        box(6,6,166,79,light,2,ink,.95)+box(52,17,72,25,paper,2,ink,1.2)+
        box(57,22,62,15,paper,1,blue,.9)+
        p('M43 57H133V73H43Z',ink)+p('M43 57L49 52H137L133 57Z',blue)+
        l('M51 61H123M51 65H118',paper,.8)+pin(22,64)+pin(151,64)+
        l('M16 12H38M16 16H26M146 73H161',blue,.9))
    const list = g('translate(54 36) rotate(-9 81 108)',
      box(4,5,161,218,ink,9)+box(0,0,161,218,blue,9)+
      box(8,8,145,201,hatch,3)+box(12,8,139,194,paper,1)+
      box(17,14,129,190,paper,1)+
      p('M48 9V1H65C65-18 96-18 96 1H113V24H48Z',light)+
      c(80.5,-1,5,paper)+box(42,20,77,11,ink,4)+l('M48 23H113',paper,1)+
      rules(32,46,[94,56],blue,6)+
      repeat(4,i=>g(`translate(31 ${64+i*30})`,
        box(0,0,15,15,light,1,ink,1.1)+tick(9,6,.92,dark)+
        rules(29,2,[68,49+i%2*9,37+i*5],ink,5)))+
      l('M32 187h88',blue,.9)+l('M0 194h7M155 25v168',ink,.85))
    return foot(332,253,155,10)+foot(135,268,100,8)+
      dash('M170 27C295 4 333 35 356 74M356 74l-2-10m2 10l-9-4',blue,'4 4')+
      tray+list
  }

  // 01. Three independent records feed a single writing hand.
  function branches() {
    const slips=repeat(3,i=>g(`translate(36 ${31+i*84}) rotate(${(i-1)*5} 64 31)`,
      p('M1 6H118L133 21V69H1Z',hatch,blue,1)+
      p('M0 0H114L129 15V63H0Z',paper)+p('M114 0V15H129Z',light)+
      c(112,33,6,light)+c(112,33,2,ink)+
      (i===0?box(13,13,19,19,light,0)+tick(24,21,1,dark)+rules(42,17,[53,44,47])+rules(14,42,[74,61]):
       i===1?l('M13 12V50H97M17 38L38 24L57 35L76 17L94 23',ink,1.25)+
         [[38,24],[57,35],[76,17]].map(([x,y])=>c(x,y,3,blue,ink,.9)).join('')+
         dash('M18 17H93M18 33H93',blue,'1 4',.85):
       box(13,12,78,38,light,0,ink,1)+l('M13 24H91M13 36H91M36 12V50M62 12V50',ink,.9)+
       box(37,25,24,10,blue,0,'none')+rules(18,17,[12,12,12],dark,12))))
    const inkLines=[
      'M148 60C231 60 179 131 258 139',
      'M148 148H258',
      'M148 236C231 236 184 159 258 157'
    ].map(d=>l(d,ink,10)+l(d,light,7)+l(d,blue,2)).join('')
    const sheet = g('matrix(1 -.09 -.36 .82 298 187)',
      box(5,7,196,102,hatch,1)+box(0,0,196,102,paper,1)+rules(22,18,[39,75],ink,6)+
      rules(20,66,[149,119,132],blue,7)+
      l('M18 44Q35 54 58 49Q94 14 80 38T72 50Q102 19 95 41T109 41Q118 27 116 39T127 47Q142 31 143 41L169 44',dark,1.9)+
      l('M83 55L166 53',dark,.9))
    const nib=g('translate(401 130) rotate(-42)',
      box(11,-25,127,50,ink,24)+p('M12-25H109Q135-25 137-3H20Z',dark,ink,1)+
      l('M30-18H115Q126-17 130-12M53-13H108M54 16H118',paper,.9)+
      box(10,-28,18,56,blue,2)+box(-22,-22,32,44,light,3)+box(-27,-24,9,48,ink,1)+
      repeat(5,i=>l(`M${12+i*3}-25V25`,ink,.75))+
      p('M-27-15L-66-25C-80-13-110-4-137 0C-110 4-80 13-66 25L-27 15Z',paper)+
      p('M-28 9L-66 18L-112 4Q-87 11-66 25L-27 15Z',hatch,ink,.9)+
      l('M-137 0H-67M-111-4L-65-17L-31-10M-95 4L-65 12L-34 6',ink,1.1)+
      c(-65,0,5,blue)+c(-65,0,2,ink)+pin(-6,0,4.5))
    return foot(375,269,126)+dash('M223 89a64 64 0 1 1 13 124M256 43V248',blue,'2 5')+
      sheet+slips+inkLines+
      l('M251 148C322 145 335 79 407 92',ink,9)+l('M251 148C322 145 335 79 407 92',blue,6)+
      c(252,148,32,light)+teeth(252,148,29,24,6)+c(252,148,17,blue)+c(252,148,9,paper)+pin(252,148,4)+nib
  }

  // 02. A sliding window on a long strip of conversation.
  function windowFrame() {
    const sheet=
      p('M36 91H478Q514 91 514 121V190Q515 218 480 218H45Q23 218 23 191V124Q23 97 36 91Z',hatch)+
      p('M43 78H492Q512 78 512 105V186Q512 207 488 207H41Q22 207 25 185V104Q27 78 43 78Z',paper)+
      p('M54 78Q23 85 31 133T46 207L87 207Q60 181 67 116Q71 88 86 78Z',light)+
      p('M475 78Q454 120 487 207Q512 207 512 184V103Q512 78 475 78Z',hatch)+
      l('M42 79Q21 146 55 207M52 79Q31 141 62 207M491 81Q478 140 504 201',ink,.9)+
      repeat(27,i=>box(81+14.5*i,86,6,5,light,1,ink,.9)+box(81+14.5*i,194,6,5,light,1,ink,.9))+
      dash('M77 98H470M77 188H473',ink,'2 4',.85)+
      repeat(3,i=>g(`translate(${88+i*130} 111)`,rules(0,0,[34,98,81,94,56],ink,7)+
        p('M0 45H107V62H0Z',i===1?light:hatch,blue,1)+l('M7 51H56M7 56H80',dark,.9)))
    const frame=
      box(103,47,351,15,light,5)+scale(116,47,64,5,10)+
      box(103,224,350,12,ink,5)+scale(113,227,66,5,7,paper)+
      p('M185 50H342V237H185ZM203 72V213H324V72Z',blue)+
      p('M191 53H336V231H191ZM200 69V217H327V69Z',paper,ink,1.25)+
      l('M195 79V194M331 85V187',blue,.95)+
      p('M252 68H277L264 82Z',dark)+p('M252 219H277L264 205Z',dark)+
      repeat(2,i=>pin(196,60+164*i,3.4)+pin(331,60+164*i,3.4))+
      box(236,26,56,27,light,6)+repeat(13,i=>l(`M${241+i*3.8} 32v17`,ink,.95))+
      box(228,230,69,24,light,6)+box(236,236,53,12,ink,3)+
      l('M155 32H213m-8-5l8 5-8 5M314 32h59m-52-5l-7 5 7 5',dark,1.45)
    return foot(279,266,171)+g('rotate(-5 270 150)',sheet+frame)+
      dash('M34 63H134M423 237L498 229',blue,'2 4')+
      c(434,236,3,light,blue,1.1)
  }

  // 03. Two separate annotations retrieve different conditions in one source.
  function retrieval() {
    const source = g('translate(56 48) rotate(-6 101 108)',
      p('M-9 5L4-6H163L176 5H193V215H-9Z',blue)+
      box(5,-1,197,217,hatch,1)+box(10,5,197,215,light,1)+
      p('M18 0H177L210 30V210H18Z',paper)+p('M177 0V30H210Z',hatch)+
      l('M48 0V210',blue,1)+
      repeat(4,i=>c(32,35+i*48,4,light,ink,1.05))+
      l('M69 25V-5A10 10 0 0 1 89-5V39A6 6 0 0 1 77 39V-3',ink,2.3)+
      rules(104,22,[52,39],ink,7)+
      box(56,51,142,32,light,0,blue,1)+
      rules(65,59,[83,105,61],dark,8)+
      rules(65,97,[110,124,94],ink,8)+
      box(56,127,142,32,light,0,blue,1)+
      rules(65,135,[117,103,57],dark,8)+
      rules(65,174,[105,116,87],ink,8))
    const note = (x,y,angle,action)=>g(`translate(${x} ${y}) rotate(${angle})`,
      p('M7 50L31 8H179V95H31Z',shade)+p('M0 43L26 0H175V86H26Z',paper)+
      p('M0 43L26 0H41V86H26Z',light)+
      c(24,43,8,ink)+c(24,43,4,paper,'none')+
      action+rules(116,28,[41,29,44,34],ink,9)+
      l('M49 12H162M49 74H162',blue,.9))
    const skip=g('translate(81 43)',
      l('M-19-5A20 20 0 0 1 17-11M19 4A20 20 0 0 1-16 12',ink,2.1)+
      p('M9-10L19-8L19-19Z',ink)+p('M-9 10L-19 8L-19 19Z',ink)+
      l('M-22 21L21-22',paper,8)+l('M-22 21L21-22',dark,4))
    const keep=box(59,21,43,43,light,4)+tick(80,43,1.45,dark)
    const thread=(d,x,y)=>l(d,ink,5)+l(d,blue,2.8)+c(x,y,6,light)+pin(x,y,3)
    return foot(169,267,123)+foot(408,263,78)+
      dash('M25 193Q16 67 106 25M285 153H513',blue,'2 4')+
      source+note(322,31,4,skip)+note(315,179,-4,keep)+
      thread('M238 106C275 111 297 64 343 76',238,106)+
      thread('M245 182C301 176 302 231 342 220',245,182)
  }

  // 04. A keyed tool interface with three matching contacts.
  function coupling() {
    const barrel=(x,y,w,a,b,color)=>
      p(`M${x} ${y-b}h${w}a${a} ${b} 0 0 1 0 ${b*2}h-${w}a${a} ${b} 0 0 1 0 -${b*2}Z`,color)
    const sleeve=(x,w,face)=>g(`translate(${x} 0)`,
      barrel(0,0,w,12,33,ink)+repeat(5,i=>l(`M${i*7} -30q-15 30 0 60`,paper,1))+
      e(w,0,11,33,face)+l(`M9 21H${w-11}`,blue,.9))
    const cuff=(x,flip=1)=>g(`translate(${x} 0) scale(${flip} 1)`,
      barrel(0,0,24,30,74,blue)+e(24,0,30,74,light)+
      repeat(24,i=>{
        const a=(i+1)*Math.PI/25
        return l(`M${-30*Math.sin(a)+2} ${74*Math.cos(a)}h19`,ink,.9)
      }))
    const contact=(x,y)=>g(`translate(${x} ${y})`,
      e(0,0,5,10,ink)+p('M0-7H44Q52 0 44 7H0Q-7 0 0-7Z',light,ink,1.2)+
      e(44,0,3.2,7,blue,ink,1)+l('M4 4H41M2-3H35',blue,.95))
    const male=
      l('M-244 38Q-217 0-190 0H-137',ink,31)+l('M-244 38Q-217 0-190 0H-137',light,28)+
      repeat(4,i=>l(`M-242 ${30+i*4}Q-217 ${-8+i*4}-190 ${-8+i*4}H-137`,blue,.95))+
      sleeve(-189,49,ink)+barrel(-139,0,55,27,59,light)+
      l('M-155-40H-103M-161-27H-108M-164 17H-103',ink,.95)+
      p('M-164 23H-87L-83 58H-139Q-156 58-164 23Z',hatch,ink,1.05)+
      pin(-139,-7,6)+cuff(-101)+
      barrel(-72,0,19,25,57,paper)+e(-53,0,25,57,light)+
      p('M-88-56L-85-67H-46L-42-56L-49-48H-80Z',blue)+
      l('M-84-57H-44M-73-63H-50',ink,.9)+
      contact(-62,-22)+contact(-62,22)+contact(-45,0)
    const female=
      l('M158 0H206Q226 0 241-20',ink,30)+l('M158 0H206Q226 0 241-20',light,27)+
      repeat(4,i=>l(`M158 ${-8+4*i}H206Q226 ${-8+4*i} 241 ${-27+4*i}`,blue,.9))+
      g('translate(189 0) scale(-1 1)',sleeve(0,41,ink))+
      barrel(97,0,48,27,60,blue)+
      l('M106-46H161M107-32H162M100 40H159',paper,.95)+
      p('M105 12H170Q166 51 147 58H101Z',cross,ink,1)+pin(144,-5,6)+
      cuff(96,-1)+barrel(58,0,14,31,68,paper)+e(58,0,31,68,light)+
      e(58,0,25,57,ink)+e(63,0,21,52,paper)+
      p('M57-47L55-59L69-64L73-44L68-39Z',ink)+
      [[54,-22],[54,22],[71,0]].map(([x,y])=>e(x,y,5.3,11,ink)+e(x+1,y,2,6,blue,'none')).join('')+
      l('M39-40Q26-24 34 15M36 30Q40 48 52 56',paper,1.1)
    return foot(167,255,94)+foot(386,213,82)+
      g('translate(273 151) rotate(-14)',
        dash('M-205-78H205M-218 77H208M-101-96V96M95-96V96',blue,'2 5')+
        male+female+dash('M-16-22H53M-16 22H53M1 0H70M-42-56H58',dark,'3 4',1.1)+
        l('M-31-95H42M34-100L42-95L34-90',dark,1.6))
  }

  // 05. Progress is measured independently of a replaceable execution module.
  function restart() {
    const gear=(x,y,r)=>g(`translate(${x} ${y})`,
      repeat(12,i=>g(`rotate(${i*30})`,box(-2.7,-r-2,5.4,7,ink,.6,ink,.85)))+
      c(0,0,r-1,light)+c(0,0,r*.53,blue)+pin(0,0,r*.23))
    const dial=g('translate(148 132)',
      c(-6,5,97,ink)+c(0,0,97,blue)+c(0,0,89,paper)+c(0,0,83,light,ink,1)+
      c(0,0,58,paper,blue,1)+
      p('M-63 29A70 70 0 1 1 63 29L54 25A60 60 0 1 0-54 25Z',hatch,blue,.9)+
      teeth(0,0,80,51,16,ink,255,-125)+
      repeat(4,i=>g(`rotate(${-110+45*i})`,c(0,-52,2.6,dark,'none')))+
      gear(-21,42,18)+gear(9,53,13)+
      g('rotate(48)',p('M-6 26L-4-12L0-78L4-12L6 26Z',dark)+
        p('M0-60L3 9H0Z',paper,'none'))+
      c(0,0,12,ink)+pin(0,0,6)+
      repeat(4,i=>g(`rotate(${45+i*90})`,pin(0,-92,3.2)))+
      l('M-42-74A84 84 0 0 1-12-84M23 82A86 86 0 0 0 55 66',paper,1))
    const rack=
      box(62,242,57,20,ink,5)+box(405,242,57,20,ink,5)+
      p('M45 223L72 201H489V229L465 249H45Z',hatch)+
      p('M45 223L72 201H489L465 223Z',blue)+box(45,223,420,26,light,1)+
      box(102,231,287,9,ink,1)+scale(114,232,54,5,6,paper)+pin(59,237)+pin(449,237)+
      p('M100 219L119 176H171L190 219Z',ink)+
      p('M294 184L324 162H472V192L442 219H294Z',shade)+
      p('M294 184L324 162H472L442 184Z',light)+
      p('M313 180L330 168H450L432 180Z',ink)+
      box(294,184,148,35,paper,1)+box(342,195,56,13,blue,3)+
      pin(304,201)+pin(431,201)+l('M352 201H387',paper,1.2)
    const pack=
      dash('M318 139V175M431 139V175M344 119V148M455 119V165',dark,'3 4')+
      p('M318 53L341 36H456V121L431 140H318Z',hatch)+
      p('M318 53L341 36H456L431 53Z',light)+
      box(318,53,113,87,blue,1)+
      box(330,68,86,49,paper,3)+box(339,76,33,32,hatch,2,ink,1.1)+
      repeat(4,i=>l(`M380 ${80+i*7}h26`,ink,1.8))+
      repeat(8,i=>box(332+i*11,140,6,12,light,1,ink,1.25))+
      l('M339 46L421 46M443 75V113M448 70V106M332 126H414',ink,1)+pin(326,61,3)+pin(424,61,3)+
      l('M485 92V152M478 143L485 152L492 143',dark,1.65)
    return foot(257,263,207)+dash('M32 132H300M148 18V267M274 41H482',blue,'2 4')+rack+dial+pack
  }

  // 06. Eight source panels, one exported quotation, and a file check.
  function coverage() {
    const slide = (x,y,filled)=>g(`translate(${x} ${y})`,
      box(-26,-22,52,44,filled?blue:paper,4)+
      p('M-18-14H18V9H1L-8 16V9H-18Z',filled?paper:light,ink,1.2)+
      rules(-12,-7,[20,24,15],filled?dark:ink,5))
    const carousel = g('translate(156 151)',
      c(-4,6,122,ink)+c(0,0,122,light)+
      c(0,0,115,hatch,blue,1)+c(0,0,106,paper)+
      repeat(8,i=>g(`rotate(${45*i})`,
        p('M-21-52L-38-98Q0-115 38-98L21-52Q0-61-21-52Z',i===2?light:paper,ink,1.05)+
        slide(0,-82,i===2)+pin(0,-114,3)))+
      c(0,0,48,blue)+c(0,0,40,light)+teeth(0,0,38,32,7)+
      c(0,0,23,paper)+c(0,0,12,ink)+pin(0,0,6)+
      repeat(3,i=>g(`rotate(${120*i})`,pin(0,-18,2.5)))+
      l('M-128-12A130 130 0 0 1-48-119M-58-121L-45-120L-52-109',dark,1.25))
    const exportPage = g('translate(348 50) rotate(6 73 100)',
      p('M-6 8H111L142 40V207H-6Z',hatch)+
      p('M0 0H110L147 37V200H0Z',paper)+p('M110 0V37H147Z',light)+
      rules(15,19,[69,51],ink,7)+
      slide(41,65,true)+rules(79,56,[51,36,45],ink,6)+
      repeat(7,i=>dash(`M${14+31*(i%4)} ${105+Math.floor(i/4)*30}h23v21h-23Z`,blue,'3 2',.95))+
      rules(15,170,[87,54],ink,7)+
      c(128,178,29,paper,ink,1.25)+c(128,178,24,blue,blue,.9)+tick(128,178,1.4,paper))
    return foot(159,276,92)+foot(406,262,87)+
      dash('M155 17V283M22 151H523',blue,'2 5')+
      carousel+exportPage+
      p('M265 145C296 145 314 116 335 116L332 108L351 117L338 134L336 126C320 126 305 155 265 155Z',blue)+
      l('M271 150Q290 150 307 136',paper,1)
  }

  // 07. A visible document has no authority to release a physical lever.
  function permission() {
    const display=g('translate(42 34)',
      box(74,186,61,40,ink,3)+p('M44 228L65 213H147L170 228Z',blue)+
      box(37,228,140,10,light,2)+box(6,7,203,189,ink,6)+box(0,0,203,189,light,6)+
      box(9,9,185,171,paper,3,ink,1.1)+
      p('M37 25H141L169 53V164H37Z',paper)+p('M141 25V53H169Z',hatch)+
      rules(52,43,[54,38],ink,6)+rules(52,65,[100,96,78],ink,7)+
      box(46,88,109,33,light,1,blue,1.2)+
      rules(52,96,[92,74,88],dark,8)+rules(52,133,[57,88,98],ink,6)+
      p('M10 65L64 10H92L10 96ZM97 179L193 82V99L112 179Z',faint,'none')+
      pin(17,17,3)+pin(186,17,3)+pin(17,172,3)+pin(186,172,3))
    const machine=
      p('M302 223L334 194H504V233L472 262H302Z',hatch)+
      p('M302 223L334 194H504L472 223Z',light)+box(302,223,170,39,paper,1)+
      box(312,263,36,7,ink,2)+box(426,263,35,7,ink,2)+
      p('M372 217L390 200H449L431 217Z',ink)+
      repeat(8,i=>l(`M${380+8*i} 235v16`,ink,2))+pin(319,243)+pin(455,243)+
      g('translate(395 211) rotate(25)',
        box(-9,-157,18,156,light,2)+l('M4-141V-8',blue,2)+
        box(-15,-146,30,12,ink,3)+c(0,-173,32,blue)+
        p('M-30-180A31 31 0 0 0 29-163Q1-128-30-180Z',dark,ink,.9)+
        l('M-19-188Q-7-201 9-195M-20-182L-19-183',paper,3))+
      p('M373 226V209A23 23 0 1 1 419 209V226Z',ink)+c(396,209,16,light)+pin(396,209,6)
    const lock=
      p('M329 207V130Q329 124 337 124H422V140H348V207Z',shade)+
      pin(338,134)+pin(338,192)+
      l('M371 121V94a22 22 0 1 1 44 0V122',ink,13)+
      l('M371 121V94a22 22 0 1 1 44 0V122',light,9)+
      l('M374 119V95a19 19 0 0 1 16-20',blue,1)+
      box(354,112,82,61,ink,6)+box(350,108,82,60,blue,5)+
      box(356,114,70,48,hatch,2,ink,.9)+
      c(391,138,19,paper)+p('M385 150L388 139A7 7 0 1 1 394 139L397 150Z',ink)
    return foot(135,272,106)+foot(404,272,116)+
      dash('M158 137H344M285 45V241',blue,'3 5')+
      display+machine+lock+
      l('M265 124V151M273 124V151',ink,2)+c(286,137,3,paper,blue,1)
  }

  // 08. Three independent feeds. One gate is closed; two lanes keep moving.
  function sorting() {
    // A common oblique projection keeps packages and rollers on the same plane.
    const xy=(x,y,z=0)=>[161+x-.59*y,35+.13*x+.78*y-z]
    const plane=(x,y,z,body)=>g(`matrix(1 .13 -.59 .78 ${xy(x,y,z).join(' ')})`,body)
    const front=(x,y,z,body)=>g(`matrix(1 .13 0 1 ${xy(x,y,z).join(' ')})`,body)
    const side=(x,y,z,body)=>g(`matrix(-.59 .78 0 1 ${xy(x,y,z).join(' ')})`,body)
    const parcel=(x,y,w,d,h,pale)=>plane(x+4,y+3,0,box(0,0,w,d,faint,0,'none'))+
      front(x,y+d,h,box(0,0,w,h,paper,0)+
        box(w*.4,0,w*.22,h*.58,pale?light:blue,0,ink,1)+rules(6,h-8,[13,8],ink,3))+
      side(x+w,y,h,box(0,0,d,h,hatch,0)+l(`M4 ${h-5}h${d-8}`,ink,1))+
      plane(x,y,h,box(0,0,w,d,paper,0)+box(w*.4,0,w*.22,d,pale?light:blue,0,ink,1)+
        l(`M${w*.51} 0v${d}`,dark,.8)+box(4,6,w*.24,14,light,1,ink,.9)+
        repeat(3,i=>l(`M7 ${10+i*3}h${i===2?6:10}`,ink,.7)))
    const belt=x=>side(x+101,0,0,
        box(0,0,211,28,blue,0)+l('M4 23H205',ink,.9)+
        repeat(10,i=>e(9+i*21,12,6,7,paper,ink,1.2)+e(9+i*21,12,2,2,ink,'none')))+
      front(x,211,0,box(0,0,101,28,light,1)+box(8,2,85,19,ink,6)+
        scale(15,8,16,4.5,10,paper)+pin(4,22,2.5)+pin(97,22,2.5))+
      plane(x,0,0,box(0,0,101,211,light,0)+box(8,0,85,211,paper,1)+
        repeat(22,i=>l(`M9 ${7+i*9.4}h83`,blue,.8))+
        repeat(2,j=>repeat(9,i=>c(4+j*93,10+i*24,1.5,ink,'none'))))
    const arrow=(x,y)=>plane(x,y,0,p('M-6-12H6V0H13L0 16L-13 0H-6Z',dark,dark,.7))
    const arm=x=>front(x,128,34,
        box(-3,0,100,14,paper,1)+
        repeat(6,i=>p(`M${6+i*14} 1h7l-7 12h-7Z`,blue,'none'))+
        box(91,-8,15,42,ink,5)+pin(98,6,5.3)+
        l('M95 24H102M95 28H102',paper,.8))
    return foot(201,269,159,10)+
      dash('M153 16L520 65M20 231L370 278M30 164L126 36',blue,'3 5')+
      belt(0)+parcel(15,28,67,43,21,true)+arrow(50,89)+parcel(12,145,75,45,23,false)+
      belt(120)+parcel(134,47,72,54,27,false)+arm(120)+
      belt(240)+parcel(256,22,66,42,22,false)+arrow(290,90)+parcel(253,144,74,44,23,true)
  }

  // 09. Feed the same test input through both versions and compare the traces.
  function retest() {
    const samples=g('translate(34 87) rotate(-5 64 66)',
      box(-6,8,118,136,shade,3)+box(-1,4,118,136,light,3)+
      p('M4 0H109L123 14V136H4Z',paper)+p('M109 0V14H123Z',hatch)+
      rules(19,22,[55,37],ink,6)+
      repeat(5,i=>g(`translate(19 ${44+i*15})`,
        box(0,0,9,9,i===2?blue:light,1,ink,.8)+
        l(`M19 2h${49+i%3*6}M19 7h${41-i%2*8}`,ink,.9)))+
      scale(19,124,17,5,7,blue))
    const path=(d,color)=>l(d,ink,9)+l(d,color,6.4)
    const instrument= g('translate(312 54)',
      box(9,177,36,18,ink,3)+box(139,177,36,18,ink,3)+
      p('M0 0L18-18H203V157L185 176H0Z',hatch)+
      p('M0 0L18-18H203L185 0Z',light)+
      repeat(10,i=>l(`M${34+i*7} -4l9-10`,ink,2))+
      box(0,0,185,178,paper,6)+box(10,10,165,116,ink,15)+box(17,17,151,102,light,11)+
      mask('screen',box(17,17,151,102,paper,11),
        repeat(12,i=>l(`M${20+13*i} 17V119`,blue,.5))+
        repeat(8,i=>l(`M17 ${21+13*i}H168`,blue,.5))+
        l('M17 69H168',ink,.85)+
        l('M17 51H38L46 38L55 55L64 32L73 51H97V39H111V51H168',dark,2.6)+
        l('M17 102H38L46 89L55 106L64 83L73 102H97V90H111V102H125L130 80L139 103H168',ink,2.1)+
        c(131,91,16,'none',blue,1.5))+
      c(150,151,17,light)+teeth(150,151,15,20,5)+c(150,151,10,blue)+
      l('M150 151L155 145',ink,2)+
      repeat(2,i=>c(24+i*27,151,8,i?paper:blue)+pin(24+i*27,151,3.1))+
      box(74,140,45,20,ink,2)+scale(78,144,10,4,8,paper))
    const module=g('translate(198 45)',
      box(3,5,72,72,ink,5)+box(0,0,72,72,blue,5)+
      repeat(4,j=>g(`rotate(${j*90} 36 36)`,repeat(6,i=>l(`M${15+i*8} 7V17`,ink,.9))))+
      box(16,16,40,40,paper,3)+
      p('M24 48V27H41L48 34V48Z',light,ink,.9)+rules(29,37,[13,8],ink,5))
    return foot(411,251,93)+foot(80,239,71)+
      dash('M181 34V262M287 42V269M14 152H527',blue,'2 5')+
      path('M117 152H171V81Q171 80 180 80H321',blue)+
      path('M171 152V217Q171 224 180 224H320',light)+
      samples+c(171,152,9,ink)+pin(171,152,5)+
      module+dash('M198 188H270V260H198Z',dark,'5 4',1.2)+
      pin(193,224)+pin(277,224)+
      instrument
  }


  // 10. Calipers connect a claim with a specific entry in the source record.
  function compass() {
    const left='M45 79Q149 54 269 98V259Q154 214 29 238Z'
    const right='M269 98Q378 53 489 79L508 238Q394 214 269 259Z'
    const pages=
      p('M41 83Q152 65 270 105Q367 67 496 84L518 252Q393 230 283 272H253Q145 233 20 252Z',dark)+
      p('M43 86Q145 68 269 105Q399 60 491 78L513 245Q390 224 275 267H261Q155 228 24 246Z',hatch)+
      repeat(4,i=>g(`translate(${354+i*31} ${63+Math.pow(i-1,2)*1.9}) rotate(${-8+i*6})`,
        p('M0 9V-9Q0-12 3-12H22Q25-12 25-8V10Z',i===1?blue:light)))+
      p(left)+p(right)+
      p('M257 110L269 98L281 110V248L269 259L257 248Z',hatch,blue,.8)+
      l('M269 98V259M49 91Q150 69 246 103M290 103Q384 71 486 86',ink,.9)+
      g('rotate(2 145 145)',rules(72,106,[59,95],dark,6)+
        rules(71,131,[120,144,140,113],ink,7)+
        box(66,171,164,29,light,1,blue,1)+rules(74,180,[138,104],dark,8)+
        rules(66,213,[103,138],ink,7))+
      g('rotate(-3 390 148)',rules(354,104,[87,70],ink,6)+
        l('M311 139V218H466M316 146H467M316 169H467M316 193H467',blue,.9)+
        [20,47,32,63,72].map((h,i)=>box(325+i*27,217-h,19,h,i===2?blue:i%2?light:hatch,0,ink,1.05)).join('')+
        l('M311 139V218H466',ink,1.35))
    const leg=(a,metal)=>g(`translate(270 45) rotate(${a})`,
      p('M-10 9L-12 107L-6 138L-4 170L0 183L4 170L6 138L12 107L10 9Z',metal)+
      box(-5,30,10,69,light,4,ink,1)+l('M-2 36V91',blue,1)+
      box(-9,123,18,13,ink,1)+box(-9,145,18,11,blue,1)+
      repeat(4,i=>l(`M${-6+i*4} 125v9`,paper,.9))+
      pin(0,112,5)+l('M0 157V180',ink,1.4))
    return foot(266,269,190,9)+
      dash('M121 194A149 149 0 0 1 419 194M270 11V292',blue,'2 4')+
      pages+dash('M156 188Q267 302 384 188',dark,'4 5')+
      c(156,188,10,'none',dark,1.3)+c(384,188,10,'none',dark,1.3)+
      box(190,110,160,6,light,1)+scale(194,111,38,4,4)+
      box(261,97,18,33,ink,4)+scale(264,102,6,2.3,23,paper)+
      leg(38.5,paper)+leg(-38.5,blue)+
      box(258,14,24,28,light,3)+repeat(5,i=>l(`M${263+i*3.5} 17v11`,ink,.9))+
      c(270,45,22,ink)+c(270,45,17,blue)+pin(270,45,10)
  }

  const drawing=[receipt,branches,windowFrame,retrieval,coupling,restart,coverage,permission,sorting,retest,compass][chapter]()
  const lines=(key,angle,gap,color,bg='none',width=.9)=>
    `<pattern id="${id}-${key}" width="${gap}" height="${gap}" patternTransform="rotate(${angle})" patternUnits="userSpaceOnUse">
      ${box(0,0,gap,gap,bg,0,'none')}${l(`M1 0V${gap}`,color,width)}
    </pattern>`
  return `<svg xmlns="http://www.w3.org/2000/svg" class="finger" viewBox="0 0 540 304" aria-hidden="true">
    <defs>${clips}
      ${lines('hatch',34,4.1,blue,light)}${lines('shade',-39,3.6,ink,light,.8)}
      ${lines('cross',55,3.2,dark,blue,1)}${lines('faint',56,4.2,blue,'none',.7)}
      <pattern id="${id}-dots" width="14" height="14" patternUnits="userSpaceOnUse">${c(5,5,.8,blue,'none')}</pattern>
    </defs>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <rect x="12" y="12" width="516" height="280" fill="${ref('dots')}" opacity=".23"/>
      ${l('M13 29V13H29M511 13H527V29M13 275V291H29M511 291H527V275',blue,.8)}
      ${drawing}
    </g>
  </svg>`
}
