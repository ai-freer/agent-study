// Engineering series · a service ticket, seven views of its journey.
// Shared drafting tools keep the line weights consistent across the plates.
let engineeringPlateSerial = 0
function engineeringPlate(n) {
  if (!Number.isInteger(+n) || n < 1 || n > 7) return ''
  const id = 'engineering-plate-' + ++engineeringPlateSerial
  const ink = 'var(--ink)', paper = 'var(--surface)', teal = 'var(--tone-mid)'
  const light = 'var(--tone-wash)', deep = 'var(--tone-ink)'
  const hatch = 'url(#' + id + '-hatch)', fine = 'url(#' + id + '-fine)', dark = 'url(#' + id + '-dark)'
  const rep = (count, draw) => Array.from({length:count}, (_,i) => draw(i)).join('')
  const line = (d, colour=ink, width=1, dash='') =>
    `<path d="${d}" stroke="${colour}" stroke-width="${width}" fill="none"${dash?' stroke-dasharray="'+dash+'"':''}/>`
  const paint = (d, fill=paper, width=1.6, colour=ink) =>
    `<path d="${d}" fill="${fill}" stroke-width="${width}" stroke="${colour}"/>`
  const rect = (x,y,w,h,fill=paper,rx=0,weight=1.5,colour=ink) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke-width="${weight}" stroke="${colour}"/>`
  const circle = (x,y,r,fill='none',weight=1.45,colour=ink) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke-width="${weight}" stroke="${colour}"/>`
  const oval = (x,y,a,b,fill='none',weight=1.35,colour=ink) =>
    `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${fill}" stroke-width="${weight}" stroke="${colour}"/>`
  const g = (transform,contents) => `<g transform="${transform}">${contents}</g>`
  const at = (x,y,contents,angle=0) => g(`translate(${x} ${y}) rotate(${angle})`,contents)
  const sheen = (x,y,w,h) => oval(x,y,w,h,fine,0,'none')
  const pin = (x,y,r=4,angle=-35) => at(x,y,
    circle(0,0,r,paper,1.15)+line(`M${-r*.56} 0H${r*.56}`,ink,1.2),angle)
  const ticks = (x,y,r,count,len=5,colour=ink) => at(x,y,rep(count,i=>
    g('rotate('+i*360/count+')',line(`M0 ${-r}v${i%5?len*.53:len}`,colour,i%5 ? .78 : 1.18))))
  const check = (x,y,size,colour=deep) => g(`translate(${x} ${y}) scale(${size/40})`,
    paint('M-19-1L-15-5L-5 4L17-13L20-10L-5 15Z',colour,0,'none'))
  const refs = d => line(d,teal,.94,'4 5')
  const cross = (x,y,r=6) => line(`M${x-r} ${y}h${2*r}M${x} ${y-r}v${2*r}`,teal,.9)
  const plate = [receipt,budget,index,drive,scale,disconnect,dispatch][n-1]()
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 304" class="finger" aria-hidden="true">
    <defs>
      <pattern id="${id}-grid" patternUnits="userSpaceOnUse" width="18" height="18">
        <path d="M0 18V0H18" fill="none" stroke="${teal}" stroke-width=".68"/>
      </pattern>
      <pattern id="${id}-hatch" patternUnits="userSpaceOnUse" width="4.2" height="4.2" patternTransform="rotate(34)">
        <rect width="4.2" height="4.2" fill="${light}"/>
        <path d="M2 0V4.2" stroke="${teal}" stroke-width="1"/>
      </pattern>
      <pattern id="${id}-fine" patternUnits="userSpaceOnUse" width="3.6" height="3.6" patternTransform="rotate(56)">
        <path d="M1.8 0V3.6" stroke="${teal}" stroke-width=".87"/>
      </pattern>
      <pattern id="${id}-dark" patternUnits="userSpaceOnUse" width="3.8" height="3.8" patternTransform="rotate(-32)">
        <rect width="3.8" height="3.8" fill="${light}"/>
        <path d="M1.9 0V3.8" stroke="${ink}" stroke-width=".93"/>
      </pattern>
    </defs>
    <rect x="15" y="15" width="510" height="274" fill="url(#${id}-grid)" opacity=".24"/>
    <g stroke="${ink}" fill="none" stroke-linecap="round" stroke-linejoin="round">
      ${line('M15 38V15H38M502 15H525V38M15 266V289H38M502 289H525V266',teal,.95)}
      ${plate}
    </g>
  </svg>`

  // 01 · Match each action to a stamped, perforated receipt.
  function receipt(){
    const outline='M6 0H292Q298 0 298 6V75a9 9 0 0 0 0 18V162Q298 168 292 168H6Q0 168 0 162V93a9 9 0 0 0 0-18V6Q0 0 6 0Z'
    const edge=rep(20,i=>circle(11+i*14.45,10,1.7,teal,0,'none')+circle(11+i*14.45,158,1.7,teal,0,'none'))
    const mark=circle(0,0,41,light,2,deep)+circle(0,0,36,teal,1,deep)+circle(0,0,28,paper,1.25,deep)+
      ticks(0,0,34,40,4,paper)+check(0,0,45)
    const ticket=at(29,117,at(4,5,paint(outline,ink))+paint(outline)+edge+
      line('M8 18H290M8 150H290M79 18V150',teal,.85,'3 3')+
      rect(13,31,52,36,light,1,1.1)+line('M13 32L39 53L65 32M14 66L31 47M64 66L47 47',ink,1.3)+
      circle(49,59,5,teal,1)+line('M19 80h40M19 87h28M19 94h34',ink,1.3)+
      rep(11,i=>rect(17+i*4.1,113,i%4?1.1:2.1,i%3?22:24,ink,0,0,'none'))+
      rect(91,29,173,110,'none',1,1.15)+rect(91,29,173,24,light,0,1.1)+
      line('M91 78H264M91 101H264M91 121H264M144 53V139',teal,.95)+
      line('M102 40H159M103 65H133M103 88H118M103 111H130M103 130H126',ink,1.6)+
      line('M155 65H203M155 88H189M155 111H206M155 130H186',ink,1)+
      at(231,94,mark,-3),-10)
    const stamp=at(417,157,
      paint('M-74 1V35C-74 65 74 65 74 35V1Z',ink)+
      paint('M-77-7V19C-77 52 77 52 77 19V-7Z',teal)+
      rep(45,i=>{
        const a=(i+1)*Math.PI/46
        return line(`M${76*Math.cos(a)} ${-5+24*Math.sin(a)}v${i%4?12:17}`,i%4?deep:ink,.82)
      })+
      oval(0,-7,77,24,paper,1.65)+oval(0,-7,68,19,light,1)+
      line('M-68 42C-45 60 46 60 68 42',paper,.92)+
      paint('M-30-30L-39-11C-43 5 43 5 39-11L30-30Z',hatch)+
      oval(0,-30,30,9,teal)+
      paint('M-16-27C-13-49-21-66-30-87C-42-115-22-124 0-124C22-124 42-115 30-87C21-66 13-49 16-27Q0-19-16-27Z',deep)+
      line('M-23-91Q-34-116-5-117M-18-84Q-10-65-9-50M-20-113Q-28-106-23-97',paper,1.8)+
      line('M18-92Q7-59 9-31M15-93Q4-68 6-37M23-95Q12-61 13-35',teal,.85)+
      paint('M-23-34V-25Q0-15 23-25V-34Q0-25-23-34Z',light,1.35)+
      line('M-20-29Q0-22 20-29',teal,1),18)
    return refs('M19 276L379 212M41 59L314 19M300 93L507 162M346 271L484 229')+
      sheen(396,247,95,12)+
      at(28,66,paint(outline,hatch,1.3)+edge+rect(16,23,265,116,paper,0,1.1)+
        line('M16 45H281M32 34H122M260 24V138M217 24V138',ink,1.25),-6)+
      ticket+stamp+cross(343,254)+cross(503,55)
  }

  // 02 · Two punched records share the prefix between the long jaws.
  function budget(){
    const tape=(y,bottom)=>at(0,y,
      paint('M27 0H432L440 4L448 0L456 4L464 0V37L456 41L448 37L440 41L432 37H27Z')+
      rect(28,1,235,35,light,0,0,'none')+
      line('M29 7H462M29 30H462',teal,.8,'3 2')+
      rep(35,i=>{
        const x=35+i*12.2,t=(bottom&&i>=19?i*7+5:i*3+2)%9
        return circle(x,3.5,1.15,teal,0,'none')+circle(x,33.5,1.15,teal,0,'none')+
          rep(3,j=>t&(1<<j)?rect(x-2.6,10+j*6.25,5.2,4.6,i>=19&&bottom?ink:teal,1,0,'none'):'')
      }))
    const dial=at(267,7,circle(3,3,55,ink)+circle(0,0,55,hatch)+circle(0,0,50,paper)+
      circle(0,0,44,light,.8,teal)+ticks(0,0,47,60,9,ink)+circle(0,0,34,paper,.8,teal)+
      line('M-26-14A30 30 0 0 1 16-25',teal,3.8)+
      paint('M-6 2L28-27L2 6L-9 13L-13 9Z',ink,1.1)+circle(0,0,7,teal)+pin(0,0,3.8))
    return refs('M16 211L517 142M63 276L509 214M263 33L391 15')+
      at(28,116,
        tape(58,false)+tape(111,true)+
        line('M27 47V172M264 49V172M27 167H264',teal,.95,'3 4')+
        line('M27 168l8-4M27 168l8 4M264 168l-8-4M264 168l-8 4',ink,1.15)+
        rect(12,3,463,33,ink,1)+rect(14,0,461,32,paper,1)+
        rect(18,14,453,4,light,.6,.95)+
        rep(78,i=>line(`M${20+i*5.8} 1v${i%5?5:10}M${20+i*5.8} 31v${i%5?-4:-8}`,ink,.85))+
        paint('M1-52L24-74H30V-13L49 0V39L27 57V157L16 144L0 73Z',light)+
        paint('M1-52L24-74H30L9-45V71L23 143L16 144L0 73Z',hatch,1.1)+
        paint('M27 57V157L19 148L19 62Z',ink)+line('M13 43V-26L20-38M16 45l16-10',ink,1)+pin(20,8,5)+pin(20,26,5)+
        paint('M243-64H249L269-42L272-14H338V46H300V85L280 146L264 158V57L240 42V-8H243Z',teal)+
        paint('M272 57L293 54V79L280 135L272 142Z',hatch,1.2)+
        paint('M243-64H249V-24H243ZM264 57H271V151L264 158Z',ink)+
        rect(290,-8,101,43,light,4)+rect(316,0,69,25,paper,1)+
        rep(14,i=>line(`M${318+i*4.92} 1v${i%4?7:15}`,ink,.9))+
        rect(320,34,44,12,ink,3)+rep(10,i=>line(`M${324+i*4} 36v8`,paper,.8))+
        rect(302,-21,25,13,paper,2)+rep(6,i=>line(`M${305+i*3.7}-19v9`,ink,.85))+
        dial+
        line('M34 49H226M346 51H472M354 98H470',teal,.87,'2 5'),-8)
  }

  // 03 · A rotary index, divided cards and a lens on the matching order.
  function index(){
    const card=(left,top,tab,fill)=>paint(
      `M117 206L${left} ${top}l${tab} ${tab*.13}l5-12 48 6 3 13 ${179-tab} ${(179-tab)*.13}L312 231Z`,fill,1.4)
    const lens=at(353,129,
      at(0,0,rect(55,-11,52,22,light,4)+rect(96,-19,101,38,ink,16)+
        rect(90,-20,21,40,teal,3)+rect(91,-17,12,34,hatch,2,.9)+
        line('M115-11H180Q187-11 188-6M117 12H181',paper,1)+
        rep(5,i=>line(`M${123+i*4}-7V5`,teal,.9)),42)+
      circle(4,5,84,ink)+circle(0,0,84,hatch)+circle(0,0,78,paper)+
      circle(0,0,72,light,1.3)+
      line('M-61-18A64 64 0 0 1-24-59M-55-20A59 59 0 0 1-31-50M47 43Q32 60 8 64',teal,1)+
      paint('M-44 8V-7A44 44 0 0 1 44-7V8H36V-7A36 36 0 0 0-36-7V8Z',ink)+
      line('M-42-5A42 42 0 0 1 42-5',paper,.9)+
      [-1,1].map(s=>g('scale('+s+' 1)',rect(35,1,12,31,teal,5)+rect(24,-1,15,42,paper,5)+
        rect(19,3,9,34,ink,4)+line('M30 3V35',teal,1))).join(''))
    return refs('M34 222L400 269M62 100L497 160M363 17V254')+
      sheen(215,260,154,10)+
      paint('M37 217L88 158L307 181L360 220L330 258L48 229Z',hatch)+
      paint('M37 217L322 251L360 220L328 185L90 155Z',light)+
      paint('M53 216L81 140Q94 119 110 150L137 229Z',teal)+
      paint('M56 216L79 159L93 159L110 224Z',ink)+
      card(197,41,117,light)+card(169,39,81,hatch)+card(146,42,42,paper)+
      card(123,50,12,hatch)+card(98,62,92,light)+card(79,81,32,paper)+
      at(93,103,rect(0,0,185,96,paper,1,1)+rect(10,14,48,48,light,3,1)+
        line('M20 44V33a14 14 0 0 1 28 0V44',ink,3)+rect(18,37,9,15,teal,3)+rect(41,37,9,15,teal,3)+
        line('M73 15H135M73 25H162M73 35H137M73 50H115M73 60H151M10 77H171M10 85H134',ink,1.2)+
        line('M62 4V72M6 70H171',teal,.9),7.4)+
      paint('M102 201L298 226L271 252L75 226Z',light)+
      rep(4,i=>line(`M${98-i*5} ${204+i*5}l193 25`,teal,1.05))+
      [141,254].map(x=>g(`translate(${x} ${x*.13+179}) rotate(7.4)`,
        rect(-7,-12,14,25,ink,4)+rect(-4,-9,8,39,paper,3)+line('M-1-7V27',teal,.9))).join('')+
      at(74,163,oval(10,1,33,46,teal)+oval(0,0,33,46,ink)+
        g('scale(.71 1)',ticks(0,0,44,48,6,paper)+circle(0,0,33,hatch)+circle(0,0,22,teal)+pin(0,0,10)))+
      lens+cross(72,48)+cross(464,124)
  }

  // 04 · The forked transmission can pass work to either side. The two
  // belt edges touch circles of different radii at their common tangents.
  function drive(){
    const shaft=[142,151,108], high=[414,82,56], low=[424,221,51]
    const belt=([x,y,r],[a,b,s],offset=0)=>{
      r+=offset
      const d=Math.hypot(a-x,b-y),vx=(a-x)/d,vy=(b-y)/d
      const z=(r-s)/d,w=Math.sqrt(1-z*z)
      const contact=(k)=>{
        const nx=vx*z-k*vy*w,ny=vy*z+k*vx*w
        return `M${x+r*nx} ${y+r*ny}L${a+s*nx} ${b+s*ny}`
      }
      const lines=contact(1)+contact(-1)
      return line(lines,ink,10)+line(lines,paper,2.3)+line(lines,teal,.9,'3 4')
    }
    const wheel=([x,y,r],spokes,fill,offset)=>{
      const large=r>80,lip=large?14:9,inner=r-lip
      const hub=Math.round(r*.33),bearing=hub*.59
      const w=large?10:5
      const arms=rep(spokes,i=>at(0,0,
        paint(`M${-w} ${-hub+3}L${-w*.66} ${-inner-3}H${w*.66}L${w} ${-hub+3}Z`,fill,1.3)+
        line(`M${-w*.4} ${-hub}l${w*.15} ${hub-inner+3}`,fill===ink?paper:deep,1)+
        (large?circle(0,66,6,paper,1.1):''),
        i*360/spokes+offset))
      return at(x,y,
        circle(5,5,r+4,dark,1.35)+circle(0,0,r+4,ink,1.5)+circle(0,0,r-1,paper,1.6)+
        circle(0,0,r-5,light,1,teal)+circle(0,0,inner+2,paper,1.3)+circle(0,0,inner-2,fine,1.1)+
        arms+
        circle(0,0,inner+1,'none',1.7)+
        (large?ticks(0,0,r-7,90,4):'')+
        circle(0,0,hub+2,fill)+circle(0,0,hub-3,paper,1.1)+
        (large?rep(6,i=>at(0,0,pin(0,-27,2.7),i*60+15)):'')+
        circle(0,0,bearing,ink,1)+circle(0,0,bearing*.69,teal,1)+
        pin(0,0,bearing*.42,-24))
    }
    const bracket=paint('M389 80L401 226Q402 266 435 255Q461 248 457 220L448 77Z',hatch)+
      line('M445 118l4 63M398 118l3 50',teal,1.1)
    const lever=at(304,191,
      circle(3,2,23,ink)+circle(0,0,22,teal)+ticks(0,0,18,25,4)+
      paint('M-10 0L-6-98H6L10 0Z',paper)+
      line('M-5-13L-3-84M5-13L3-84',teal,.95)+pin(0,0,8.8)+
      rect(-13,-92,26,21,hatch,4)+circle(0,-104,19,deep)+
      line('M-13-108Q-11-119 1-118M-14-103v2',paper,2),-10)
    return refs('M19 151H509M120 23L187 277M401 19L448 279M333 21L508 148M50 238L247 36')+
      sheen(137,272,94,8)+sheen(424,285,54,5)+bracket+
      belt(shaft,low,-21)+belt(shaft,high)+
      wheel(shaft,7,teal,13)+wheel(high,5,light,21)+wheel(low,5,teal,-7)+
      line('M250 98A108 108 0 0 1 346 91M263 122A88 88 0 0 1 340 111',teal,.95,'2 4')+
      lever+
      line('M26 121A119 119 0 0 1 94 41M479 80A67 67 0 0 1 451 137M483 195A68 68 0 0 1 485 242',deep,1.3)+
      paint('M96 40L89 49L85 41Z M450 138L455 128L461 135Z M484 244L482 234L490 237Z',deep,0,'none')+
      cross(326,241)+cross(84,115)+cross(488,159)
  }

  // 05 · One good candidate versus three independent attempts. The pans
  // separate having a usable answer from consistently passing a test.
  function scale(){
    const ticket=(x,y,angle,pass)=>at(x,y,
      rect(-26,-55,52,67,pass?paper:light,3,1.3)+
      rect(-19,-48,38,30,pass?light:paper,2,1)+
      (pass?check(0,-33,30):line('M-9-42L9-24M9-42L-9-24',ink,2.8))+
      line('M-16-9H16M-16-2H7',ink,1.1),angle)
    const pan=(x,y,same)=>at(x,y,
      line('M0 4L-76 126M0 4L76 126',ink,1.5)+line('M0 6V115',teal,1.15)+
      circle(0,3,5.8,paper)+circle(0,3,2.6,teal,1)+
      oval(0,126,77,13,hatch)+
      ticket(-34,122,-17,same)+ticket(34,122,17,same)+ticket(0,114,0,true)+
      paint('M-77 126Q-66 155 0 156Q66 155 77 126Q0 151-77 126Z',teal)+
      line('M-66 133Q0 154 66 133',paper,1.25)+
      paint('M-15 155Q0 170 15 155Z',ink,1)+
      pin(-75,126,3)+pin(75,126,3))
    const support=at(270,260,
      paint('M-89-8V6C-89 26 89 26 89 6V-8Z',ink)+
      oval(0,-8,89,16,paper)+oval(0,-8,70,11,hatch)+
      paint('M-18-166L-24-37Q-24-19-49-14V-5Q0 8 49-5V-14Q24-19 24-37L18-166Z',light)+
      paint('M13-145L15-35Q17-15 45-11L45-6Q25-3 14-4L6-145Z',hatch,1)+
      line('M-9-128L-15-38M-15-32Q-16-21-31-16M-46-9Q0 2 46-9',ink,1.1)+
      rect(-24,-59,48,12,teal,4)+pin(-65,-9,3.1)+pin(65,-9,3.1))
    const beam=at(270,88,
      paint('M-170-7L-52-19Q0-46 52-19L170-7V7L57 14Q0 25-57 14L-170 7Z',light)+
      [-1,1].map(k=>g(`scale(${k} 1)`,
        paint('M40-11L147-3V3L40 9Z',paper,1.25)+line('M66-7H43V6',teal,1)+
        circle(168,0,11,teal)+pin(168,0,4))).join('')+
      ticks(0,0,37,50,5)+
      circle(0,0,32,ink)+circle(0,0,27,paper)+circle(0,0,11,teal)+pin(0,0,6)+
      paint('M-2-16L-6-22L0-57L6-22L2-16Z',deep,1),6.5)
    return refs('M28 88H509M270 16V281M27 226H511M187 49L352 131')+
      sheen(104,242,63,8)+sheen(437,282,62,7)+
      line('M214 54A65 65 0 0 1 326 54',teal,1.1)+
      at(270,88,rep(25,i=>at(0,0,line(`M0-65v${i%4?4:8}`,ink,.9),i*4.4-52.8)))+
      support+pan(103,69,false)+pan(437,107,true)+beam
  }
  // 06 · Both poles are open. The shared handle moves independently of
  // any message in the unattended task.
  function disconnect(){
    const wire=d=>line(d,ink,14)+line(d,teal,7)+line(d,paper,1.2)
    const terminal=(x,y,hinged)=>at(x,y,
      oval(0,3,36,14,ink)+oval(0,0,36,13,light)+pin(-27,1,3.5)+pin(27,1,3.5)+
      rect(-20,-32,40,33,hatch,6)+
      rep(3,i=>at(0,-6-i*8,
        paint('M-22-2V1Q-22 9 0 9Q22 9 22 1V-2Z',paper,1.2)+
        oval(0,-2,22,7,light,1.1)+line('M-17 2Q0 8 17 2',teal,.85)))+
      rect(-14,-33,28,9,ink,3)+
      (hinged?
        paint('M-16-29L-15-49Q0-70 15-49L16-29L0-23Z',teal)+
        circle(0,-48,10,light):
        paint('M-23-32L-8-43L21-38L6-26Z',light)+
        paint('M-23-32L6-26V-19L-23-25Z',teal)+
        paint('M6-26L21-38V-31L6-19Z',ink)+
        [-1,1].map(h=>at(h*8,-33-Math.max(0,h*6),
          paint('M0 6L-3-13Q-6-19-12-20L-2-27Q11-20 11-13L13 0Z',h<0?teal:light)+
          line('M-4-22Q6-18 6-13L8-1',ink,1))).join('')))
    const blade=(x,y)=>at(x,y,
      rect(-6,-6,241,22,ink,3)+rect(-8,-11,246,20,paper,3)+
      rect(12,-6,157,10,hatch,4,1.1)+line('M181-8V7M184-8V7M190-8V7',teal,.95)+
      circle(0,0,14,teal)+circle(0,0,9,paper)+pin(0,0,5)+pin(205,-1,4,36),-15)
    const handle=at(353,77,
      rect(-3,-17,82,37,ink,9)+rect(-5,-22,82,37,teal,9)+
      line('M2-14Q3-18 9-18H69M6 10H72',paper,1.25)+
      rep(10,i=>line(`M${14+i*4.6}-13V7`,deep,1.1))+
      pin(5,-4,4)+pin(67,-4,4),-34)
    const base=paint('M36 194L385 253L502 175V193L385 271L36 212Z',dark)+
      paint('M36 194L385 253V271L36 212Z',teal)+
      paint('M36 194L153 116L502 175L385 253Z',paper)+
      line('M51 191L155 122L485 178L383 246Z',teal,1.1)+
      at(61,189,oval(0,0,7,4,light)+line('M-3 2L3-2'))+
      at(381,240,oval(0,0,7,4,light)+line('M-3 2L3-2'))+
      line('M40 208L381 266',ink,1.1)+
      paint('M188 193L257 146L310 155L241 202Z',light,1.1)+
      rep(6,i=>line(`M${200+10*i} ${191-6.7*i}l35 6`,teal,1.05))+
      line('M89 219v7l27 5v-7M323 259v7l27 5v-7',ink,4)
    return refs('M48 132L448 199M65 249L438 56M22 186L380 93')+
      sheen(284,271,124,8)+
      wire('M108 193C9 182 5 77 71 67C123 67 123 107 186 130')+
      wire('M414 162C478 126 532 138 508 204C496 237 457 241 396 237')+
      base+terminal(189,147,true)+terminal(418,185,false)+
      refs('M413 39A232 232 0 0 1 418 139M359 75A232 232 0 0 1 364 175')+
      line('M368 157A233 233 0 0 0 364 87',teal,1.45)+
      paint('M360 83L368 92L360 94Z',deep,0,'none')+
      blade(189,99)+terminal(135,183,true)+terminal(364,221,false)+blade(135,135)+handle+
      cross(99,105)+cross(302,53)+cross(457,100)
  }

  // 07 · Close the case. A replacement headset, one shipping slip and
  // three observable stages: inspect, prepare a draft, release.
  function dispatch(){
    const board=at(356,32,
      rect(4,5,161,216,ink,9)+rect(0,0,161,216,teal,9)+
      rect(12,12,138,193,hatch,2)+rect(9,9,138,193,paper,2,1.3)+
      paint('M37 4H65Q68-13 80-13Q94-13 97 4H124V25H37Z',light)+
      circle(81,-4,3.6,paper,1.2)+
      rect(32,16,96,14,ink,3)+rect(38,17,84,6,hatch,2,.9)+pin(45,9,3)+pin(116,9,3)+
      line('M23 44H91M23 50H64',ink,1.8)+
      rep(3,i=>at(22,78+i*42,
        line('M0-18H112',teal,.9)+
        rect(88,-9,20,20,light,3,1)+check(99,1,17)+line('M35-5H76M35 1H64M35 7H71',ink,1)+
        [paint('M1 0Q12-16 26 0Q12 16 1 0Z',light,1.2)+circle(13,0,5,teal,1.1)+circle(13,0,2,ink,.8),
          paint('M3 11L5 3L19-11L25-5L11 9Z',teal,1.1)+line('M5 3L11 9M15-7L21-1M11 13H27',ink,1),
          rect(0,-7,26,18,light,2,1)+line('M1-6L13 4L25-6M1 10L9 1M25 10L17 1',ink,1.1)][i]))+
      line('M22 187H133',teal,.9),8)
    const carton=paint('M52 162L172 101L313 138L194 203Z',dark)+
      paint('M52 162L25 113L145 51L172 101Z',light)+
      paint('M172 101L207 58L349 96L313 138Z',hatch)+
      paint('M52 162L172 101L172 182L68 204Z',hatch)+
      paint('M172 101L313 138V205L172 182Z',deep)+
      line('M52 156L170 95M179 97L317 134M28 115L144 55',ink,.98)
    const headset=at(172,126,
      paint('M-85 8V-20A85 85 0 0 1 85-20V8L63 8V-20A63 63 0 0 0-63-20V8Z',ink)+
      paint('M-80 7V-20A80 80 0 0 1 80-20V7H70V-20A70 70 0 0 0-70-20V7Z',teal,1)+
      line('M-75-37A77 77 0 0 1 41-85M52-77Q65-65 69-54',paper,1.6)+
      [-1,1].map(s=>g('scale('+s+' 1)',
        rect(62,-26,25,18,hatch,3,1.4)+pin(75,-17,4.1)+
        at(70,27,rect(-5,-25,24,54,light,10)+
          rect(-20,-37,30,80,teal,13)+
          rect(-29,-40,24,85,ink,10)+
          line('M-22-33V31M-13-36V33',paper,.9)+
          oval(7,2,9,24,light,1)+
          oval(9,2,5,16,hatch,.8),12))).join(''),-11)
    const front=paint('M52 162L194 203V281L52 241Z',paper)+
      paint('M194 203L313 138V218L194 281Z',hatch)+
      paint('M161 193L194 203V281L161 271Z',teal)+
      line('M60 236L189 272M202 273L305 218',ink,1.05)+
      g('matrix(1 .284 0 1 74 193)',
        rect(0,0,68,40,light,1,1.1)+rect(4,4,60,32,paper,1,.85)+
        rep(12,i=>rect(9+i*3,10,i%3?1:2,18,ink,0,0,'none'))+
        check(54,19,13)+line('M9 32H56',teal,.85))+
      paint('M52 162L194 203L166 228L24 186Z',light)+
      paint('M194 203L313 138L347 162L227 226Z',paper)+
      line('M55 165L186 203M196 205L313 142M29 184L167 224M229 221L342 160',teal,1.1)
    return refs('M18 252L423 50M22 133L510 274M67 50L491 121')+
      sheen(357,269,119,11)+sheen(179,275,85,10)+board+carton+headset+front+
      cross(308,54)+cross(469,273)
  }
}
