// Product chapter plates · two inks on paper. Chapter 6 keeps its original portrait.
let productPlateSerial=0
function productPlate(n){
  n=Number(n)
  if(n===6)return featureArt()
  if(!Number.isInteger(n)||n<1||n>11)return ''
  const id='product-plate-'+(++productPlateSerial)
  const ink='var(--ink)',paper='var(--surface)',clay='var(--tone-mid)',wash='var(--tone-wash)',dark='var(--tone-ink)'
  const ref=key=>'url(#'+id+'-'+key+')'
  const hatch=ref('clay'),shade=ref('ink'),silk=ref('silk')
  const repeat=(count,draw)=>Array.from({length:count},(_,i)=>draw(i)).join('')
  const group=(matrix,content)=>'<g transform="'+matrix+'">'+content+'</g>'
  const at=(x,y,content,r=0,s=1)=>group('translate('+x+' '+y+') rotate('+r+') scale('+s+')',content)
  const paint=(f,c,w)=>' fill="'+f+'" stroke="'+c+'" stroke-width="'+w+'"'
  const path=(d,f='none',c=ink,w=1.55,dash='')=>'<path d="'+d+'"'+paint(f,c,w)+(dash?' stroke-dasharray="'+dash+'"':'')+'/>'
  const stroke=(d,c=ink,w=.9,dash='')=>path(d,'none',c,w,dash)
  const solid=(d,f=ink)=>path(d,f,'none')
  const circle=(x,y,r,f=paper,c=ink,w=1.45)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"'+paint(f,c,w)+'/>'
  const oval=(x,y,a,b,f=paper,c=ink,w=1.35)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'"'+paint(f,c,w)+'/>'
  const box=(x,y,a,b,r=0,f=paper,c=ink,w=1.45)=>'<rect x="'+x+'" y="'+y+'" width="'+a+'" height="'+b+'" rx="'+r+'"'+paint(f,c,w)+'/>'
  const dot=(x,y,r=2.1,f=clay)=>circle(x,y,r,f,'none')
  const plus=(x,y)=>at(x,y,stroke('M-4 0H4M0-4V4',clay,.9))
  const tick=(x,y,r=12,f=clay)=>at(x,y,circle(0,0,13,paper,f,1)+circle(0,0,11,f,'none')+
    path('M-6 0L-1.8 4L6-5','none',paper,2.1),0,r/13)
  const ring=(x,y,r)=>circle(x,y,r,wash,clay,.8)+circle(x,y,r-9,hatch,'none')
  const rules=(x,y,widths,gap=6,color=ink,w=1)=>stroke(widths.map((len,i)=>'M'+x+' '+(y+i*gap)+'h'+len).join(''),color,w)
  const clockTicks=(r,count,maj=5)=>repeat(count,i=>at(0,0,stroke('M0 '+(-r)+'v'+(i%maj?3:7),
    i%maj?ink:dark,i%maj ? .85 : 1.7),i*360/count))
  const defs='<defs><pattern id="'+id+'-dots" patternUnits="userSpaceOnUse" width="12" height="12">'+dot(6,6,.77)+'</pattern>'+
    [['clay',clay,4,32],['ink',ink,3.5,-28],['silk',paper,4,57]].map(([key,c,d,a])=>
      '<pattern id="'+id+'-'+key+'" width="'+d+'" height="'+d+'" patternUnits="userSpaceOnUse" patternTransform="rotate('+a+')">'+
        stroke('M1 0V'+d,c,.86)+'</pattern>').join('')+'</defs>'
  let art=''

  const pen=(x,y,angle,scale=1)=>at(x,y,
    path('M0 0L36-10H203Q208-9 208-4V5Q208 10 205 10H36Z',paper)+
    solid('M0 0L13-4L14 4Z')+
    path('M36-10H177V10H36Q38 6 31 4Q37 1 33-4Q38-5 36-10Z',clay)+
    solid('M33-4L177-4V5H31Q37 2 33-4')+
    stroke('M37 6H176M38-7H175',paper,.8)+
    box(176,-11,18,22,1,wash)+repeat(5,i=>stroke('M'+(178+i*3)+' -9v18',ink,.8))+
    solid('M194-10H202Q208-9 208-4V4Q208 10 204 10H194Z')+
    stroke('M196-6H203M196 7H201',paper,.9),angle,scale)

  // The lens pinpoints the one missing verification in a stream of feedback.
  if(n===1){
    const message=(x,y,t,s,r)=>at(x,y,
      path('M-6 5H128V59H20L4 69L6 59H-6Z',hatch,clay,.7)+
      path('M0 0H134V53H28L11 64L13 53H0Z',paper)+
      circle(24,24,14,wash,ink,1)+dot(24,21,5,t)+solid('M15 33C16 24 32 24 33 33Q24 42 15 33',t)+
      box(48,13,s,3,0,t,'none')+rules(48,24,[74,62,69],5,ink,.9),r)
    const grip=at(263,132,
      path('M83-12H119L125-9H233Q245 0 233 10H119L114 13H83Z',ink)+
      path('M81-9H110V10H81Z',wash)+box(91,-11,22,22,2,paper)+
      box(95,-10,13,20,0,shade,'none')+box(106,-12,11,24,2,clay)+
      path('M119-12H230Q247-1 231 12H119Q114 0 119-12Z',ink)+
      stroke('M125-8H229M126-4H220M126 9H228',paper,.92)+
      repeat(5,i=>stroke('M'+(127+i*4)+' -8q-4 8 0 16',paper,.75))+
      box(221,-11,8,22,1,clay)+stroke('M224-9V7',paper,.8),32)
    const lens=at(263,132,
      circle(2,6,96,ink)+circle(0,0,96,wash)+circle(0,0,92,paper)+
      circle(0,0,88,clay)+circle(0,0,83,wash)+circle(0,0,79,paper,ink,.9)+
      stroke('M-71-21A74 74 0 0 1 23-70M-55-42A68 68 0 0 1-22-65',clay,.9)+
      path('M-68-24H66V30H-68Z',wash)+
      stroke('M-68-16H66M-68 29H66',clay,1)+
      path('M-68-16H66V24H-68Z',paper)+
      stroke('M-43 4H43',ink,1.3)+tick(-43,4,12,ink)+tick(-2,4,12,ink)+
      circle(41,4,18,wash,clay,1.5)+circle(41,4,11,paper,clay,1.3)+
      stroke('M41-27V-17M41 25V35M16 4H21M62 4H72',clay,1.4)+
      path('M-25 48L6 25L3 57L-6 47L-11 63L-17 60L-12 45Z',ink)+
      stroke('M-17 44L2 30V47',paper,.9))
    art=ring(258,142,120)+
      stroke('M139 181A131 131 0 0 0 380 191M202 22A128 128 0 0 1 387 127',clay,.85,'3 5')+
      stroke('M120 65C178 45 193 86 245 106M102 212C149 229 181 217 241 164M306 79C390 130 398 39 483 52',clay,1.2)+
      stroke('M317 83C406 116 407 54 481 58M128 222Q174 237 243 178',clay,.8,'3 4')+
      dot(131,217,3.1)+plus(429,113)+dot(399,98,2.1)+plus(179,256)+
      message(42,52,ink,30,-9)+message(29,124,clay,52,3)+message(56,202,ink,39,9)+
      at(408,44,box(0,0,87,68,1,wash)+box(5,-4,87,68,2,paper)+
        box(15,7,24,3,0,ink,'none')+rules(15,18,[66,42],5)+
        box(15,34,17,15,0,hatch)+rules(39,36,[43,36,22],5,ink,.9),10)+
      oval(283,275,115,8,hatch,'none')+grip+lens
  }

  // A calibrated balance, one stopwatch opposite an accepted deliverable.
  if(n===2){
    const pan=(x,y,t)=>at(x,y,
      stroke('M0 0L-75 138M0 0L75 138M0 0V138',ink,1.15)+
      circle(0,0,5,paper)+dot(0,0,2,ink)+
      t+oval(0,139,78,7,wash,ink,1.1)+
      path('M-78 139Q0 150 78 139Q47 169 0 166Q-47 169-78 139Z',clay)+
      path('M-76 142Q-39 154 0 154Q42 154 76 142Q46 169 0 166Q-46 169-76 142',hatch,'none')+
      solid('M-53 155Q0 169 53 155Q1 179-53 155')+
      stroke('M-48 150Q-12 156 12 154',paper,1.15))
    const timer=at(0,93,
      box(-6,-56,12,16,2,ink)+box(-12,-61,24,8,2,wash)+
      repeat(8,i=>stroke('M'+(-9+i*2.5)+' -59v4',ink,.7))+
      at(0,0,box(-5,-50,10,9,1,paper)+box(-8,-54,16,5,1,ink),38)+
      circle(0,3,45,ink)+circle(0,0,45,wash)+circle(0,0,41,paper)+
      path('M0-34A34 34 0 0 1 29 18L0 0Z',clay,'none')+circle(0,0,34,'none',ink,.8)+
      clockTicks(38,60)+path('M-4 7L23-25L3 5Z',ink)+
      stroke('M-20-10L0 0',ink,2.7)+circle(0,0,4,paper)+
      circle(0,18,9,wash,ink,.9)+stroke('M0 10V18L5 19',ink,1.2))
    const report=at(-2,99,
      at(-28,-48,box(-7,6,66,82,0,hatch),-10)+
      path('M-34-48H17L33-33V41H-34Z',paper)+path('M17-48V-33H33Z',wash)+
      box(-24,-37,22,4,0,ink,'none')+rules(-24,-22,[46,40,29],5)+
      stroke('M-24 24H16M-24 28H5',ink,1)+tick(12,11,20),9)
    art=ring(270,142,110)+
      stroke('M147 150A123 123 0 0 1 374 74M362 220A123 123 0 0 0 391 118',clay,.8,'3 4')+
      plus(54,97)+plus(481,51)+dot(375,74,3.3)+dot(143,93)+
      oval(268,275,148,9,hatch,'none')+
      path('M263 71L250 240H290L277 71Z',paper)+
      path('M269 71L280 241H290L277 71Z',ink)+
      stroke('M265 107L258 231',clay,1.2)+
      path('M231 239H307L315 253H223Z',wash)+
      path('M219 252H319Q334 252 338 267H201Q207 252 219 252Z',paper)+
      box(196,265,147,9,3,ink)+rules(233,257,[71,70],4,clay,.8)+
      stroke('M215 52Q270 7 325 52',ink,1.1)+
      repeat(17,i=>at(270,109,stroke('M0-78V-'+(i%4?73:67),clay,i%4 ? .85 : 1.6),(i-8)*5))+
      solid('M266 83L265 36L274 83Z')+
      path('M102 72L270 68L438 38L445 48L270 91L98 82Z',ink)+
      path('M102 66L270 63L438 34L447 42L270 78L96 77Z',paper)+
      stroke('M122 71L266 69L428 40',clay,1.4)+
      circle(270,74,19,ink)+circle(270,71,17,paper)+circle(270,71,11,clay)+dot(270,71,4,paper)+
      pan(106,72,timer)+pan(435,40,report)+
      stroke('M22 274H516',ink,1.2)+stroke('M90 280H190M362 280H426',clay)
  }

  // A sample helps two colleagues agree on which case counts as resolved.
  if(n===3){
    const left=
      path('M65 168Q74 210 53 229L131 272L140 243Q119 230 122 195Z',paper)+
      solid('M83 176L123 198L124 224Q101 216 83 176')+
      path('M58 128Q47 93 80 66Q123 40 154 79C166 92 171 109 166 127Q165 134 170 141L183 160Q186 165 181 166L169 167L168 175L173 180L167 184Q172 188 168 191L165 193Q170 216 151 215Q122 211 110 203Q94 194 87 180L63 177Z',paper)+
      solid('M82 169C96 185 95 186 135 194Q149 197 165 193Q170 212 156 215L118 210Q91 200 82 169',shade)+
      stroke('M146 161Q136 156 133 167M166 184Q155 183 152 184M166 191L157 191M165 158Q160 155 158 160',ink,1.05)+
      solid('M125 121Q137 111 156 119L158 123Q141 118 125 123ZM135 135Q145 127 156 133L148 134Q150 142 143 139L142 135Z')+
      stroke('M133 137Q144 143 152 141',ink,.85)+
      path('M85 175L67 193Q35 163 43 110Q25 96 42 76Q49 57 74 55C90 31 135 37 146 48C169 43 172 72 157 84C146 92 119 83 102 91Q90 100 94 116L88 141L77 140Z',ink)+
      path('M88 148C83 122 60 129 65 148Q71 169 83 168L88 162',paper)+
      stroke('M72 147Q69 137 78 139L83 146Q75 145 78 154Q83 154 80 161',ink,.9)+
      repeat(5,i=>stroke('M'+(50+i*3)+' '+(94+i*7)+'C'+(63+i*3)+' '+(52+i*8)+' 128 '+(89+i*4)+' 156 '+(57+i*5),paper,.85))+
      stroke('M52 76Q91 46 136 60M69 62Q91 43 127 49M53 105Q43 145 65 166M58 110Q49 144 63 157M94 87L83 121',paper,.86)+
      stroke('M53 56Q23 67 36 102M44 142Q32 159 58 183M92 43Q118 26 144 44Q167 38 172 60',ink,.85)+
      stroke('M87 134L131 129Q157 120 174 127M88 137L126 135',ink,1.8)+
      path('M126 129Q142 124 163 127Q166 153 151 154Q130 156 126 129Z','none',ink,1.9)+
      stroke('M132 131L142 149M136 130L146 148',clay,.78)+
      path('M19 287C23 253 36 240 65 224L126 243L152 252Q182 256 200 287Z',wash)+
      path('M60 213L129 237L149 253L150 286L109 262L87 252Z',paper)+
      path('M60 213L118 254L150 287H44L57 270L34 274Q37 256 60 213Z',clay)+
      stroke('M57 240L88 260L74 263L104 282M126 241L114 251M146 268L137 257M167 270Q179 277 181 287',ink,.95)+
      solid('M131 250L142 250L149 261L146 275Z')
    const right=
      path('M447 67Q488 67 486 133Q493 197 506 220Q455 238 398 216L378 82Z',ink)+
      path('M407 175L402 217Q400 232 379 246L454 243L447 187Z',paper)+
      solid('M444 175L401 195L401 222Q421 214 444 175')+
      path('M455 125C464 95 430 53 394 77Q368 87 369 117Q370 135 365 139L351 157Q349 161 355 163L365 164L364 173L360 178L365 181Q359 187 367 189L368 192Q364 212 386 208L412 200Q432 190 437 176',paper)+
      solid('M405 119Q389 107 375 117Q385 115 405 122ZM395 136Q383 128 375 134H379Q378 139 383 140Q386 140 387 135ZM368 180Q378 178 382 182Q376 181 366 184')+
      stroke('M393 139Q383 144 376 138M396 133L401 130M366 157Q373 157 374 161M370 190L376 190M385 130Q389 128 398 130',ink,.94)+
      solid('M381 153Q399 154 421 141Q410 160 381 153',hatch)+
      path('M392 80Q374 93 370 109Q360 99 367 80Q387 35 435 46C496 54 507 114 501 160Q492 200 517 219L478 224L433 218Q461 175 433 133Q428 110 392 80Z',ink)+
      path('M434 143Q451 122 455 144Q457 157 442 166L435 165',paper)+
      stroke('M439 145C453 130 451 153 443 154Q437 157 441 159',ink,1)+
      dot(439,167,4.3,clay)+path('M439 173Q428 191 439 195Q450 191 439 173Z',clay,paper,1)+
      repeat(7,i=>stroke('M'+(384+i*5)+' '+(75-i*3)+'C'+(460+i*6)+' '+(93-i*10)+' '+(447+i*8)+' 163 '+(476+i*5)+' '+(208-i),paper,.88))+
      stroke('M371 90Q388 53 425 53M382 94Q400 43 446 57M426 88Q467 107 465 168M464 192L469 212',paper,.9)+
      stroke('M400 53C439 21 504 66 505 122M507 174Q500 202 523 210M361 95Q366 56 395 52',ink,.92)+
      path('M341 287Q348 256 389 239Q432 212 471 222Q509 235 516 287Z',clay)+
      path('M365 287L377 252L406 234L444 226L411 256L399 287Z',paper)+
      path('M377 252Q411 230 451 212L465 222L427 254Q396 250 377 252Z',ink)+
      stroke('M389 248Q424 239 453 220M405 248Q434 243 458 222',paper,.93)+
      stroke('M468 235Q494 259 495 286M431 272L463 240L445 240',ink,.92)
    const question=at(189,46,
      path('M0 0H139V76H27L1 93L9 76H0Z',ink)+
      path('M-3-5H136V71H25L1 87L7 71H-3Z',paper)+
      circle(29,32,17,wash,ink,1.1)+circle(101,32,17,paper,clay,1.5)+
      stroke('M29 24V34L36 39M50 32H77M57 26L77 32L57 38',ink,1.1)+
      stroke('M101 20V44M89 32H113',clay,1),-4)
    const answer=at(220,153,
      path('M0 0H98V16L119 26L98 30V72H0Z',clay)+
      path('M11 15H84V54H11Z',paper)+circle(30,34,10,wash,ink,1)+
      stroke('M23 32H36M23 36H33',clay)+rules(48,25,[27,19,24],6)+
      tick(84,54,17,ink),6)
    art=ring(266,142,114)+
      stroke('M201 236Q279 312 371 202M181 74Q224 8 340 47',clay,.9,'3 5')+
      plus(196,157)+dot(320,138)+dot(211,216,2.4)+plus(318,249)+left+right+
      stroke('M174 136L228 109M389 135L322 181',clay,1,'2 4')+
      question+answer+stroke('M12 287H213M324 287H525',ink,1.55)
  }

  // An empty chair, an open workstation, one saved place to return to.
  if(n===4){
    const desk=path('M100 195L478 167L520 221L149 253Z',paper)+
      path('M149 253L520 221V230L149 261Z',wash)+
      solid('M149 258L520 227V232L149 263Z')+
      path('M464 233L481 232V281H469Z',paper)+stroke('M474 235V279',clay,1.1)+
      stroke('M198 241L480 216M403 228L442 224',clay,.8)
    const screen=group('matrix(1 .01 -.07 1 220 60)',
      box(7,-4,174,133,8,ink)+box(0,0,174,134,8,wash)+
      box(8,10,158,113,2,paper)+stroke('M9 29H165M50 29V122',ink,1)+
      dot(17,20,2,ink)+dot(25,20)+dot(33,20,2,ink)+dot(85,5,1.4,ink)+
      repeat(4,i=>box(16,40+i*20,25,12,1,i===2?hatch:i?wash:clay,ink,.92))+
      box(61,41,86,70,0,paper,ink,1.2)+box(71,52,32,4,0,ink,'none')+
      rules(71,64,[53,40,42],6,ink,.95)+
      stroke('M76 94H136',ink,1.1)+dot(76,94,4,ink)+dot(94,94,4,ink)+dot(112,94,4)+
      circle(132,94,4,paper,ink,1)+
      path('M126 3H148V69L137 58L126 69Z',clay)+
      stroke('M129 5V61M145 5V62',paper,.85,'2 3')+
      stroke('M20 128H150',ink,2))
    const keyboard=group('matrix(1 .01 -.72 .55 211 192)',
      box(0,10,175,65,3,ink)+box(0,0,175,65,3,paper)+
      box(11,4,152,32,3,wash,ink,1)+
      repeat(4,j=>repeat(13,i=>box(15+i*11,7+j*7,8.5,4.2,.6,(i+j)%6?ink:clay,'none')))+
      box(63,42,49,17,2,paper,ink,.9))
    const cup=at(455,198,
      oval(3,5,36,5,hatch,'none')+
      path('M14-32C44-39 43-6 16-9L16-15C36-12 36-31 14-26Z',paper)+
      path('M-22-39L-17-4Q0 6 17-4L22-39Z',clay)+
      path('M7-2Q15-5 16-12L19-37H8Z',hatch,'none')+
      oval(0,-39,22,6,paper)+oval(0,-38,17,3,ink)+
      stroke('M-17-30L-14-8',paper,1.4)+
      stroke('M-8-49C-19-69 8-65-7-86M4-52C-5-67 18-76 6-93',clay,1.1))
    const chair=
      path('M101 242H134V286H101Z',ink)+box(111,249,9,34,1,paper,ink,.8)+
      path('M65 217Q94 203 192 206Q224 208 230 225L230 236Q228 254 132 254L71 248Z',ink)+
      path('M63 215Q89 199 175 201C210 201 232 206 231 224Q221 244 134 243L63 237Z',wash)+
      stroke('M165 246Q210 243 229 231M195 254L193 260L207 263',ink,1)+
      stroke('M154 237Q223 237 224 218',clay,1.1)+
      path('M144 235L148 188Q149 176 155 175H211V185H166L162 232Z',ink)+
      box(143,173,79,10,4,paper)+
      path('M28 117Q22 96 40 88C74 73 112 75 139 84Q152 88 154 105L169 211Q170 232 153 238Q109 251 67 241Q51 236 48 220Z',ink)+
      path('M30 119Q25 92 43 87Q100 70 137 90Q147 98 148 109L163 211Q164 231 146 236Q113 245 67 237Q54 231 50 209Z',clay)+
      stroke('M34 117Q30 100 47 94Q99 80 131 94C143 102 137 174 152 190Q166 226 140 231Q70 240 60 220',paper,.95,'3 3')+
      stroke('M101 153L113 230M122 115L132 172M69 198L65 132',dark,1.1)+
      path('M38 111Q29 93 44 84Q82 53 111 83Q126 95 138 93C120 109 123 128 127 159L143 258Q103 277 45 258Q53 222 48 172Z',wash)+
      path('M44 85Q74 103 99 103Q86 122 95 145L105 231L87 267L55 263Q69 226 63 186Q57 114 44 85Z',hatch,'none')+
      path('M40 107Q54 119 52 147C50 180 49 213 28 249L41 263Q63 247 72 204Q81 157 68 132Z',paper)+
      stroke('M34 238L48 253M49 97L65 130Q80 110 104 115M67 110Q88 93 110 101M91 128Q78 156 91 189M103 142L116 213M110 193Q126 237 139 250M110 239L101 261M48 254Q83 266 141 253',ink,.95)+
      solid('M104 85Q118 96 132 94Q121 105 122 127Q113 99 104 85')
    art=ring(321,142,119)+stroke('M179 124C203 24 361-14 438 51',clay,.85,'2 5')+
      dot(189,85,3.5)+plus(484,96)+plus(102,42)+
      stroke('M19 286H514M157 279H453',ink,1.1)+oval(117,284,82,6,hatch,'none')+
      desk+screen+keyboard+cup+chair
  }

  // A common point links a decision, its evidence and the underlying log.
  if(n===5){
    const sheet=(depth,contents)=>group('matrix(1 .19 -.77 .42 202 '+(20+depth*76)+')',
      path('M-1 9H281L296 23V167H-1Z',ink)+
      path('M-4 3H281L294 20V163H-4Z',wash)+
      path('M0 0H270L291 25V159H0Z',paper,ink,1.8)+
      path('M270 0V25H291Z',wash)+
      stroke('M9 151H282',clay,1.05)+contents+
      circle(24,128,11,paper,ink,1.3)+circle(24,128,6,clay,ink,1))
    const process=sheet(2,
      box(19,17,50,6,0,ink,'none')+
      box(43,72,228,65,2,wash)+
      repeat(5,i=>stroke('M43 '+(82+i*11)+'h228',ink,.85))+
      repeat(7,j=>stroke('M'+(71+j*29)+' 72v65',ink,.85))+
      repeat(6,j=>box(48+j*32,76+(j%4)*11,16,4,0,j%2?clay:ink,'none'))+
      box(47,119,78,4,0,clay,'none')+rules(130,122,[35,53],9,ink,1.2))
    const proof=sheet(1,
      box(19,17,50,6,0,ink,'none')+
      repeat(3,i=>at(40+i*80,76,box(0,0,68,63,0,i===1?wash:paper)+
        box(7,9,23,4,0,i===1?clay:ink,'none')+
        rules(7,22,[55,40,47,52],7,ink,1)+
        (i===1?box(8,53,47,4,0,clay,'none'):stroke('M9 54H28',clay,1.2)))) )
    const summary=sheet(0,
      circle(77,72,47,ink)+
      path('M77 72L77 25A47 47 0 0 1 118.4 94Z',clay,paper,2.7)+
      path('M77 72L118 95A47 47 0 0 1 40 101Z',wash,paper,2.5)+
      circle(77,72,25,paper,ink,1.2)+
      stroke('M57 72H97M77 62V82',clay,1.1)+dot(77,72,4,clay)+
      box(139,28,94,7,0,ink,'none')+rules(139,46,[82,111,92,100],7,ink,1.35)+
      box(139,83,124,11,0,wash,clay,1.2)+rules(139,89,[108],7,clay,1.4)+
      rules(139,105,[104,76,93],8,ink,1.2)+
      stroke('M34 128H103Q122 128 132 100L138 89',clay,2))
    const point=[202+24-.77*128,20+.19*24+.42*128]
    art=ring(278,149,113)+
      stroke('M74 75V239M493 103V233M202 27V187M373 138V294',clay,1,'3 5')+
      stroke('M48 188C22 91 109 38 203 25M494 185Q511 205 498 234',clay,.86,'2 5')+
      plus(54,64)+dot(46,169,2.8)+plus(453,62)+plus(107,252)+
      group('matrix(1 .19 -.77 .42 200 185)',box(0,0,294,146,0,hatch,'none'))+
      process+proof+summary+
      at(point[0],point[1],
        stroke('M0 0C-65-31-105 22-90 81C-79 118-46 157 0 152M0 76C-36 68-65 45-55 21Q-48-1 0 0',clay,2.7)+
        repeat(3,i=>at(0,i*76,oval(0,0,15,8,wash,ink,1.2)+oval(0,0,9,4.5,clay,ink,.9)+dot(-1,0,2,paper)))+
        stroke('M0 0Q-33-7-46-30M0 0Q-6-35-32-39',clay,1.5)+
        path('M-50-29Q-75-56-35-54Q-10-52-23-33Q-32-21-50-29Z',clay)+
        oval(-39,-46,17,7,paper)+oval(-39,-46,11,4,hatch,clay,.9))
    art=at(9,3,art,0,.966)
  }

  // Preserve the older record. Amend one specific card in its original file.
  if(n===7){
    const slip=(x,y,j)=>group('matrix(1 .1 0 1 '+x+' '+y+')',
      path('M0 128V4Q0 0 5 0H'+(j*44+12)+'l6-10h33l6 10H221Q226 0 226 5V127Z',j%2?wash:paper,ink,1.3)+
      stroke('M0 7H225',clay,.95)+
      '<path d="M'+(j*44+12)+' 0l6-10h33l6 10" fill="'+(j%2?ink:clay)+'"/>')
    const record=group('matrix(1 .065 -.06 1 116 44)',
      box(-5,5,222,136,7,hatch,clay,1)+
      path('M0 131V-4Q0-9 5-9H63L75 0H216Q222 0 222 6V147Z',paper)+
      box(12,-1,29,3,0,ink,'none')+stroke('M0 14H222M0 116H222',clay)+
      circle(41,55,22,wash)+dot(41,50,8,ink)+
      solid('M25 68C26 56 56 56 57 68Q41 85 25 68Z')+
      box(83,32,49,5,0,ink,'none')+rules(83,48,[116,93,111],6,ink,1.1)+
      stroke('M76 49L189 61M86 64L191 45',clay,2.25)+
      path('M84 87C96 79 103 70 99 84S124 74 124 83Q122 94 136 82Q141 76 143 83Q145 86 165 82','none',clay,2.5)+
      rules(14,104,[33,51],5,ink,.9)+
      stroke('M78 96H172M180 87H203',clay,.95)+tick(200,94,11,ink))
    const front=group('matrix(1 .1 0 1 70 158)',
      box(0,0,260,100,3,wash)+box(8,8,243,84,1,paper)+
      box(10,10,239,80,0,hatch,'none')+
      box(66,24,125,52,4,ink)+box(66,20,125,50,4,clay)+
      box(74,27,110,34,1,paper)+rules(91,39,[62,73,49],6,ink,1.1)+
      dot(70,45,1.9,paper)+dot(187,45,1.9,paper)+
      path('M104 63H153L159 77Q129 81 98 77Z',ink)+
      path('M104 63H153L159 71H98Z',paper)+
      stroke('M103 73H153',clay,1)+
      repeat(4,i=>circle(i%2?245:15,i>1?83:17,2,paper,ink,.8)))
    art=ring(262,149,119)+oval(265,272,170,15,hatch,'none')+
      stroke('M45 150Q13 52 127 45M439 253Q453 242 490 239M54 277H513',clay,.9,'3 5')+
      dot(44,147,3.2)+plus(66,91)+plus(473,150)+
      path('M71 158L188 79L448 105V205L329 284L70 258Z',ink)+
      slip(193,75,4)+slip(180,85,3)+slip(158,97,2)+slip(150,111,1)+record+
      slip(101,135,4)+slip(87,146,0)+
      path('M328 183L449 104V205L328 284Z',clay)+
      path('M338 190L441 121V200L338 270Z',shade,'none')+
      stroke('M340 191L439 126M342 260L439 196M342 265L439 201',paper,.95)+
      stroke('M327 190L448 111M331 278L448 200',ink,.95)+front+
      pen(275,137,-26,1.2)+
      stroke('M252 20H337M265 25H319',clay,.9)
  }

  // A seven-day page turns, the previous gap is carried forward.
  if(n===8){
    const page=group('matrix(1 .06 -.13 1 161 39)',
      path('M264 22H303L370 188L291 218L247 194Z',ink)+
      path('M307 93L352 185L303 204Z',paper)+
      path('M317 138L342 178L310 197Z',hatch,clay,1.1)+
      path('M0 209H303L315 204V8H-10V218H306L315 206',clay)+
      path('M0 0H301V209H0Z',paper)+
      path('M0 0H301V40H0Z',clay)+
      stroke('M8 34H293',paper,1,'3 4')+
      repeat(7,i=>at(30+i*40,9,
        circle(0,3,5,ink,paper,.9)+path('M0 5C-15 4-16-31 0-31Q15-31 14-9L9-9Q10-26 0-26C-9-26-8-1 0-1Z',ink)+
        stroke('M-2 1C-12-1-12-30 1-29Q11-28 11-13',paper,.85)))+
      repeat(7,j=>box(14+j*40,52,30,5,1,j<5?ink:clay,'none'))+
      repeat(21,i=>at(13+i%7*40,68+Math.floor(i/7)*45,
        box(0,0,32,36,1,i%7>=5?wash:paper,ink,.95)+
        (i===10?path('M2 2H30V34H2Z',hatch,clay,1.1)+circle(16,18,10,paper,clay,1.65):
        i===17?circle(16,18,10,paper,clay,1.2):i<15?stroke('M8 19L14 25L24 12',i===3?clay:ink,2.1):'')
      ))+
      stroke('M3 213H298M307 19V196',ink,.85)+
      path('M300 180L273 208H300Z',ink)+path('M300 180Q281 182 273 208L270 183Z',wash))
    const leaf=at(18,107,
      path('M7 5Q88 26 127 8L133 130Q102 142 63 127Q25 103 7 5Z',wash)+
      path('M7 5Q81 21 114 2L125 83Q70 105 38 80Z',paper)+
      stroke('M18 17Q72 32 109 15M31 63Q80 81 120 59',clay,.95)+
      repeat(4,i=>stroke('M'+(25+i*4)+' '+(29+i*8)+' q48 13 81-3',ink,.85))+
      path('M38 80Q63 92 85 88Q91 112 123 106L119 115Q64 132 38 80Z',hatch,ink,1.1),-12)
    art=ring(234,145,114)+
      stroke('M72 83C104 9 191 1 312 17M34 91Q60 40 109 35',clay,.9,'4 5')+
      stroke('M30 82Q48 49 81 39M32 62L46 47',clay,.95)+
      plus(110,62)+plus(488,128)+dot(75,81)+
      oval(281,268,205,14,hatch,'none')+
      leaf+page+
      path('M288 183C264 184 243 199 249 217Q253 231 275 230L275 222Q261 222 258 214Q255 201 288 192Z',clay,paper,2)+
      path('M273 222L274 213L291 226L273 239Z',clay,paper,1.6)
  }

  // A person seeing the one marked item in a crowd of incoming reviews.
  if(n===9){
    const note=(x,y,angle,s=1,chosen=false)=>at(x,y,
      path('M4 52V7H84V60H4Z',chosen?ink:hatch,chosen?ink:clay,1)+
      box(0,0,80,52,2,chosen?clay:paper)+
      path('M0 0L40 31L80 0',chosen?wash:paper)+
      stroke('M1 50L30 24M79 50L50 24',ink,.95)+
      (chosen?circle(39,28,11,ink)+circle(39,28,8,ink,paper,.8)+dot(39,28,4,clay):''),angle,s)
    const eye=(x,y)=>at(x,y,
      solid('M-26 1Q-9-13 15-8L29-15L24-7L33-9Q27-3 16-4Q-5-8-26 1')+
      stroke('M-26 2Q-3 9 19 2M-22-4Q-3-18 18-12M-22-9Q-6-20 16-15',ink,1)+
      path('M-10-5Q-14 5-3 6Q6 5 3-7Z',ink)+dot(-4,-3,1.7,paper))
    const person=
      path('M303 171C244 121 268 43 319 29Q383 3 428 49Q457 72 457 125Q460 159 439 207L474 233L423 269L303 243Z',ink)+
      path('M333 175L329 226L304 238Q348 275 423 239L393 216L392 165Z',paper)+
      path('M333 203L356 223L393 192L399 216L383 243L344 236Z',hatch,'none')+
      path('M311 120Q297 109 294 127Q293 145 306 158Q314 162 318 149M422 124C439 101 443 128 428 146Q425 157 416 150',paper)+
      stroke('M305 127Q295 122 303 143L306 139Q302 132 309 137M424 130Q436 115 429 138L425 139',ink,.88)+
      path('M304 101C310 140 300 171 331 198Q350 219 365 215C381 211 403 194 412 173Q423 147 424 97Q416 54 381 49Q331 37 304 101Z',paper)+
      solid('M286 119C267 57 341 12 390 41Q424 40 441 82L426 124Q392 112 372 64C340 106 302 86 312 131L302 119Q297 105 286 119')+
      stroke('M303 110Q312 94 330 89Q374 70 380 44M390 56Q400 89 437 113',ink,.87)+
      repeat(6,i=>stroke('M'+(295-i*3)+' '+(106-i*3)+' Q'+(324-i*5)+' '+(68-i*8)+' '+(351-i*2)+' '+(78-i*8)+' Q'+(377-i*2)+' '+(64-i*5)+' '+(379+i*2)+' '+(39-i*2),paper,.83))+
      repeat(4,i=>stroke('M'+(381+i*4)+' 41Q'+(395+7*i)+' 74 '+(426+i*6)+' '+(110-i*8),paper,.88))+
      stroke('M306 39Q341 8 389 23Q450 34 457 92M438 65Q474 106 452 169Q445 191 461 202',ink,.85)+
      solid('M313 116Q328 107 348 120L345 123Q326 115 313 116M373 116Q396 102 409 111Q389 110 374 121Z')+
      at(332,135,eye(0,0),-1,.66)+at(389,131,eye(0,0),-4,.7)+
      stroke('M357 134Q356 146 350 158Q352 163 359 163M366 161Q362 159 359 162M347 178Q359 172 374 176M354 183Q361 185 368 182',ink,1.05)+
      solid('M342 178Q351 173 360 175Q370 171 379 176Q360 181 342 178')+
      solid('M317 146Q332 151 344 145Q338 164 317 146M376 146Q396 147 408 137Q401 157 376 146',hatch)+
      path('M300 128Q326 119 351 128Q352 157 323 156Q303 155 300 128ZM367 126Q401 117 420 122Q419 151 393 153Q372 153 367 126ZM351 130Q358 127 368 129M419 125L429 112M303 130L297 115','none',ink,2)+
      dot(307,154,4,clay)+dot(425,152,4,clay)+
      path('M217 287Q228 244 292 234L325 221Q367 246 397 219L439 225Q487 221 506 287Z',clay)+
      path('M313 222Q351 253 402 220L384 287H327Z',paper)+
      path('M323 210L360 240L338 272L299 230ZM402 208L360 240L383 268L421 229Z',wash)+
      path('M299 230L267 253L298 254L281 270L307 287M425 225L464 242L432 249L452 259L419 287','none',ink,1.2)+
      stroke('M296 238L318 282M426 236L406 284M360 246V288M417 220L385 259',ink,.95)+
      circle(366,268,3,paper,ink,.95)+circle(366,280,3,paper,ink,.95)
    art=ring(364,144,124)+
      stroke('M49 127Q106 107 213 161M154 94Q202 137 231 180M89 230Q129 202 210 202',clay,1,'4 4')+
      note(36,83,-19,.86)+note(139,37,8,.88)+note(37,201,13,.9)+
      note(76,140,-6,.8)+note(146,248,-8,.68)+
      person+stroke('M300 141L261 167M282 138L262 139M290 169L263 189',clay,1,'3 4')+
      stroke('M155 138Q191 93 231 117M183 227Q208 241 252 211',clay,1.1)+
      note(142,141,-9,1.48,true)+plus(49,51)+plus(186,102)+plus(253,92)+
      stroke('M206 287H514',ink,1.5)
  }

  // Two adjacent frames change a single condition: compose or actually send.
  if(n===10){
    const row=repeat(22,i=>box(15+i*17,8,9,6,1,paper,'none'))
    const frame=group('matrix(1 -.105 0 1 94 93)',
      box(3,8,395,186,0,hatch,clay,.8)+
      box(0,0,395,186,0,ink)+row+at(0,163,row)+
      box(16,22,176,141,3,wash,ink,.8)+box(202,22,176,141,3,paper,ink,.9)+
      repeat(2,i=>at(i*186,0,
        circle(105,91,57,paper,clay,1)+circle(105,91,52,hatch,'none')+
        path('M53 72L107 42L157 72V134H53Z',wash)+
        path('M68 87V52H129L142 65V123H68Z',paper)+path('M129 52V65H142Z',wash)+
        box(78,61,23,4,0,ink,'none')+rules(78,72,[45,52,34,45],6)+
        path('M53 72L102 106L157 72V134H53Z',paper)+
        path('M53 134L90 99L105 109L118 99L157 134Z',wash)+
        stroke('M59 131L92 100M152 130L117 99',clay,.8)))+
      pen(99,99,-44,.45)+
      at(297,43,
        path('M0 18L75-8L52 46L30 29L19 42L14 25Z',ink)+
        path('M0 15L75-8L52 42L30 25L19 40L14 21Z',clay)+
        path('M14 21L69-5L25 23L19 40Z',paper)+
        stroke('M35 23L55 14M27 28L22 35',paper,1))+
      at(186,0,stroke('M29 46H96M65 39H118M75 32H88',clay,1.1))+
      tick(162,141,22,clay)+at(347,141,
        circle(0,0,22,paper,ink,1)+circle(0,0,19,ink)+
        stroke('M-6-8V8M6-8V8',paper,4))+
      stroke('M18 23L190 23M207 23H376',paper,1))
    const roll=at(95,93,
      path('M0 0Q-34 0-51-19C-82-56 9-78 67-65Q90-55 96-30V-10L0 0Z',ink)+
      path('M64-24V-49Q49-64 27-55L7-33V-11Z',wash)+
      path('M-66-21Q-66-55-22-58L-18-2L0 0V186Q-56 181-66 157Z',clay)+
      path('M-66-30Q-43-5 0 0V187Q-39 184-66 153Z',ink)+
      path('M-66-6Q-44 17 0 22V163Q-40 162-66 128Z',paper)+
      solid('M-66-6Q-50 4-38 11V149Q-54 142-66 128Z',hatch)+
      repeat(4,i=>at([0,-15,-31,-46][i],[-2,-5,-10,-18][i],
        group('skewY('+(i*9)+')',box(-11,8,8,6,1,paper,'none')+box(-11,171,8,6,1,paper,'none'))))+
      oval(15,-34,81,30,ink,ink,1)+
      repeat(8,i=>oval(15,-34,81-i*8,29-i*2.8,'none',i%2?paper:clay,.9))+
      oval(15,-34,19,8,paper,ink,1)+oval(15,-34,13,5,ink)+
      stroke('M-64 7Q-37 31-20 30M-61 122Q-38 149-9 153',clay,.9))
    art=ring(299,146,126)+
      stroke('M493 43Q525 66 510 121M103 288L401 262M195 58Q262-1 372 29',clay,.9,'2 5')+
      plus(175,34)+dot(489,42,3)+plus(476,264)+dot(439,271)+
      roll+frame
  }

  // Trim a redundant review. The execution boundary stays in place.
  if(n===11){
    const blades=
      path('M-174-31Q-176-40-150-42L3-12Q15-8 11 0L6 7L-38-1Z',wash)+
      solid('M-174-31L-35-5L-19-13L22 2L3 12L-29 1Z')+
      stroke('M-160-37L-26-12M-133-27L-35-8',ink,.85)
    const shears=
      path('M-172 40Q-176 47-145 49L12 9Q29 4 54-9L135-21L155-38L122-62L81-53L36-27Q12-17-4-13Z',paper)+
      path('M-172 40L-47 10L-29-2L-3-8L-13 4L-29 11Z',shade,ink,.8)+
      stroke('M-152 45L-23 13L-18 2M-128 36L-31 11',clay,.9)+
      path('M-2-11L76 11Q119 5 149 26Q175 51 152 69Q118 87 76 63L29 22L-4 11Z',wash)+
      path('M9 3L66 19L60 33L36 20L27 13Z',shade,ink,.76)+
      path('M18-17Q48-26 75-51C118-90 169-70 167-48Q160-19 113-18L67-15Q44-9 29-4Z',ink)+
      path('M78-42C101-57 134-70 146-52C155-35 121-31 85-31Q66-31 78-42Z',paper,clay,2)+
      stroke('M55-32C102-78 157-74 160-49M65-37Q99-69 138-64M95-24Q135-23 154-39M28-18L52-26',paper,.95)+
      path('M37 17Q58 4 86 7C154 6 191 56 156 75Q116 99 70 64Z',ink)+
      path('M80 24C109 17 165 41 146 58Q126 72 92 54C83 49 67 29 80 24Z',paper,clay,2)+
      stroke('M55 15Q81 9 102 15M139 25C178 49 167 72 135 76Q98 83 64 48M107 69Q135 80 157 62',paper,.95)+
      circle(0,2,20,ink)+circle(0,0,19,paper)+circle(0,0,14,clay)+circle(0,0,9,ink)+
      stroke('M-4 4L4-4',paper,2)
    const stamp=stroke('M-6 0L-1 6L7-6',paper,1.7)
    const upper=path('M27 92C65 79 135 91 175 113L207 131L191 138L198 155L172 152L173 170C117 142 84 134 28 144Z',wash)+
      solid('M29 134C75 125 121 132 173 159L173 170C117 142 84 134 28 144Z',hatch)+
      stroke('M39 98Q99 81 190 133M40 137Q103 125 169 161',clay,.92)+
      repeat(3,i=>at([61,107,150][i],[111,115,129][i],circle(0,0,13,paper)+dot(0,0,6,ink)))+
      path('M206 168L222 168L218 144L248 148C303 158 342 165 387 143L402 168C376 206 323 227 211 195L200 185Z',wash)+
      stroke('M214 190Q291 217 367 191',clay,1)+
      at(264,175,circle(0,0,14,ink)+stamp,17)+at(316,180,circle(0,0,14,ink)+stamp,-9)
    const lower=path('M31 218Q174 185 263 222C332 246 397 218 464 198L471 249C376 276 301 291 241 267Q157 239 42 263Z',clay)+
      solid('M39 249Q162 228 259 258Q324 283 466 237L471 249Q302 299 237 265Q160 238 42 263Z',silk)+
      stroke('M45 228Q157 198 259 231Q321 256 444 215M48 253Q158 231 251 256Q329 284 449 242',paper,1)+
      repeat(5,i=>at([71,130,193,254,323][i],[234,228,231,245,254][i],circle(0,0,11,paper,ink,1)+
        path('M-4-4L4 0L-4 4','none',ink,1.5)))+
      at(444,225,
        path('M-24-11V-29A24 24 0 0 1 24-29V-11H14V-29A14 14 0 0 0-14-29V-11Z',ink)+
        stroke('M-20-19V-29A20 20 0 0 1 20-29V-15',paper,1)+
        box(-36,-14,68,56,6,ink)+box(-33,-17,68,54,5,paper)+
        box(-29,-13,60,46,3,wash,ink,.8)+circle(0,6,7,ink)+
        solid('M-3 7L-5 23H5L3 7Z')+
        repeat(4,i=>dot(i<2?-22:24,i%2?-6:26,1.35,ink)),-11)
    art=ring(285,143,111)+
      stroke('M175 85Q253-30 390 63M53 179Q114 151 189 193M376 187Q422 175 455 132',clay,.9,'3 5')+
      dot(152,59,3)+plus(99,46)+plus(477,168)+plus(276,288)+
      at(333,97,blades,-4,.99)+upper+
      at(333,97,shears,-4,.99)+
      stroke('M190 114L180 92M173 102L161 89M203 111L199 93M178 178L165 185M191 180L190 190',clay,1.7)+lower
  }

  return '<svg class="finger" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 304">'+
    defs+'<g fill="none" stroke-linejoin="round" stroke-linecap="round">'+
    '<rect x="6" y="6" width="528" height="292" fill="'+ref('dots')+'" opacity=".34"/>'+art+'</g></svg>'
}
