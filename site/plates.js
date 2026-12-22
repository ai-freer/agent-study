// Two-colour cover plates. Instances can coexist in the reader and in a preview.
let plateSerial = 0

function featureArt() {
  const id = 'review-' + ++plateSerial
  const ink = 'var(--ink)', clay = 'var(--tone-mid)', paper = 'var(--surface)', wash = 'var(--tone-wash)'
  const repeat = (n, draw) => Array.from({length:n}, (_,i) => draw(i)).join('')
  // The line of sight forks at the aperture. The upper path carries a signed
  // document while the second, interrupted path leads back to a private draft.
  return `<svg xmlns="http://www.w3.org/2000/svg" class="finger" viewBox="0 0 540 340" aria-hidden="true">
  <defs>
    <pattern id="${id}-dots" width="12" height="12" patternUnits="userSpaceOnUse">
      <circle cx="6" cy="6" r=".85" fill="${clay}"/>
    </pattern>
    <pattern id="${id}-stripe" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
      <path d="M2 0V4" stroke="${clay}" stroke-width=".85"/>
    </pattern>
  </defs>
  <rect width="540" height="340" fill="url(#${id}-dots)" opacity=".38"/>
  <g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="${ink}" stroke-width="1.5">
    <g stroke="${clay}" stroke-width=".85">
      <circle cx="171" cy="160" r="137" fill="${wash}"/>
      <path d="M35 204A143 143 0 0 1 267 54" stroke-dasharray="2 5"/>
      <circle cx="171" cy="160" r="109" fill="url(#${id}-stripe)"/>
      <path d="M60 67a143 143 0 0 1 162-40M335 244c39 57 98 71 163 37"/>
      <path d="M243 286c82-5 117-44 151-105S464 66 513 68" stroke-dasharray="2 5"/>
      <circle cx="105" cy="33" r="4" fill="${clay}"/><circle cx="486" cy="286" r="3" fill="${paper}"/>
    </g>
    <!-- The far route is still undecided. -->
    <path d="M305 159C340 171 342 252 424 251" stroke-dasharray="5 5"/>
    <path d="M307 164C321 213 346 263 399 262" stroke="${clay}" stroke-width=".85" stroke-dasharray="3 4"/>
    <g transform="translate(418 211) rotate(9 28 36)">
      <path d="M-5 5H46L57 17V77H-5Z" fill="${wash}" stroke-width=".9"/>
      <path d="M0 0H44L59 15V71H0Z" fill="${paper}"/>
      <path d="M44 0V15H59M10 14H30M10 25H48M10 31H40M10 37H44" stroke-width=".9"/>
      <path d="M10 51H22V61H10ZM28 56H47" stroke-dasharray="2 2" stroke-width="1"/>
    </g>
    <!-- A bundle of fine paths describes the approved branch. -->
    <path d="M291 160C332 136 312 41 413 56L413 79C342 61 354 159 295 171Z" fill="${paper}" stroke="${clay}"/>
    <g stroke="${clay}" stroke-width=".8">
      ${repeat(4, i => `<path d="M294 ${162+i*2}C${337+i*4} ${140+i*5} ${320+i*7} ${44+i*4} 412 ${60+i*5}"/>`)}
    </g>
    <g transform="translate(392 41) rotate(-8 48 62)">
      <path d="M-12 12H72L90 30V137H-12Z" fill="url(#${id}-stripe)" stroke="${clay}"/>
      <path d="M-6 6H72L96 30V131H-6Z" fill="${wash}"/>
      <path d="M0 0H78L102 24V125H0Z" fill="${paper}"/>
      <path d="M78 0V24H102Z" fill="${wash}"/>
      <path d="M13 15H39V19H13Z" fill="${ink}" stroke="none"/>
      <path stroke-width=".9" d="M13 28H62M13 33H47M13 45H88M13 52H88M13 59H79M13 79H55M13 85H39M13 112H54"/>
      <path d="M13 66H61V70H13Z" fill="${ink}" stroke="none"/>
      <path d="M13 108Q35 87 29 102T22 107Q43 94 35 104T44 103L52 104" stroke="${clay}"/>
      <g transform="translate(86 106)">
        <circle r="28" fill="${paper}" stroke="${clay}"/>
        <circle r="23.5" fill="${clay}" stroke="none"/>
        <path d="M-13 0L-4 8L14-9L-4 13Z" stroke="${paper}" fill="${paper}"/>
      </g>
    </g>
    <!-- Portrait in profile. -->
    <path d="M58 165C22 149 20 204 41 218C61 232 82 212 85 192C94 162 74 157 58 165Z" fill="${ink}"/>
    <path d="M51 160C17 146 12 211 47 220M63 164C37 139 12 184 33 210" stroke-width=".85"/>
    <path d="M38 205C29 179 43 162 56 167M39 215C31 190 45 171 59 172M45 215Q40 185 60 179" stroke="${paper}" stroke-width=".8"/>
    <path d="M119 207C106 238 89 258 61 272L177 308L200 291Q171 260 176 228L142 186Z" fill="${paper}"/>
    <path d="M141 219L177 231L177 270Q154 256 141 219" fill="${ink}"/>
    <path d="M95 195C72 145 78 78 148 64C191 55 229 77 237 117Q240 129 237 141Q236 146 242 153L259 174Q261 179 246 181L243 188Q243 191 248 194Q250 197 241 201Q249 206 240 210Q238 211 240 219C244 237 231 244 216 242L178 236Q160 233 148 214" fill="${paper}"/>
    <path d="M87 212C64 193 47 181 52 139C56 87 92 44 150 43C183 43 213 56 231 86Q240 101 235 111Q210 99 188 79C172 105 162 116 141 128L137 164Q121 147 112 164Q103 184 132 204Q119 216 108 231Z" fill="${ink}"/>
    <path d="M55 165C30 60 161-6 224 72M57 188Q45 173 40 185M150 45Q207 32 238 93M188 79Q217 92 231 118" stroke-width=".85"/>
    <g stroke="${paper}" stroke-width=".85">
      ${repeat(8,i=>`<path d="M${178-i*4} ${61+i*5}Q${93+i*3} ${47+i*12} ${61+i*2} ${163+i*3}"/>`)}
      <path d="M184 69C208 82 217 97 231 102M159 50Q198 52 222 84M118 130Q90 160 100 203M110 143Q88 182 111 212M112 199L114 213"/>
    </g>
    <path d="M142 172C135 146 105 148 110 175C112 187 122 200 132 199Q138 198 139 189" fill="${paper}"/>
    <path d="M118 174C112 156 135 156 134 173Q122 167 127 181Q136 184 129 190M238 176Q233 174 230 178M241 201Q233 198 225 202Q231 202 236 203M232 213Q235 211 238 213" stroke-width="1"/>
    <circle cx="131" cy="200" r="4" fill="${clay}" stroke="none"/>
    <path d="M196 139Q208 127 230 133Q222 132 196 139ZM202 153Q219 144 231 147Q219 151 202 153Z" fill="${ink}"/>
    <path d="M202 153Q214 159 225 157M203 146Q213 140 226 143" stroke-width=".9"/>
    <path d="M217 149Q213 157 221 157Q225 152 222 148" fill="${ink}"/>
    <circle cx="221" cy="151" r="1" stroke="none" fill="${paper}"/>
    <path d="M155 158Q177 171 201 170Q180 183 155 158" stroke="none" fill="url(#${id}-stripe)"/>
    <path d="M18 320Q22 277 95 251L120 246L190 285L223 286Q252 292 261 320Z" fill="${paper}"/>
    <path d="M71 320L86 276L52 290L91 254L116 245L202 320Z" fill="${clay}" stroke="${ink}"/>
    <path d="M90 250L110 232L188 274L171 305Z" fill="${paper}"/>
    <path d="M186 273L207 287L214 314Z" fill="${ink}"/>
    <path d="M35 320Q43 291 70 287M93 311L101 286L115 296M182 306L198 305M188 283L182 300" stroke-width=".9"/>
    <path d="M13 320H289"/>
    <!-- The point in focus. -->
    <path d="M231 151L304 151" stroke="${clay}" stroke-dasharray="2 4"/>
    <path d="M247 145L303 127M259 161L303 180" stroke-width=".8" stroke="${clay}"/>
    <g transform="translate(302 153)">
      <circle r="32" fill="${wash}" stroke="${clay}"/>
      <circle r="24" fill="${paper}"/>
      ${repeat(12,i=>`<path transform="rotate(${30*i})" d="M0-27v-5" stroke-width=".9"/>`)}
      <circle r="13" fill="${clay}" stroke="none"/>
      <circle r="5.5" fill="${paper}" stroke="none"/>
      <path d="M0-42V-28M0 28V42M-42 0H-28M28 0H42" stroke-width="1"/>
    </g>
  </g></svg>`
}

function engineeringArt() {
  const id = 'proof-' + ++plateSerial
  const ink = 'var(--ink)', teal = 'var(--tone-mid)', paper = 'var(--surface)', wash = 'var(--tone-wash)'
  const repeat = (n, draw) => Array.from({length:n}, (_,i) => draw(i)).join('')
  // Along the bed a unit advances by (1, .24). Across it a unit advances
  // by (1, -.84), so an axle projects onto (1, -1.08) before the shear.
  const drum = (x,y,w,r,paint,spool=false) => {
    const a = r*.734, b = r*.679
    return `<g transform="translate(${x} ${y})">
      <path d="M${-a} ${-b}l${w} ${-w*1.08}a${r} ${r} 0 0 1 ${2*a} ${2*b}l${-w} ${w*1.08}Z" fill="${paint}"/>
      <g stroke-width=".8" stroke="${paint===ink?paper:ink}">
        ${repeat(4,i=>`<path d="M${-a+1+i*2.3} ${-b+2+i*2.5}l${w} ${-w*1.08}"/>`)}
      </g>
      <circle r="${r}" fill="${spool?paper:teal}"/>
      ${spool?repeat(6,i=>`<circle r="${r-3-i*3.5}" fill="none" stroke-width=".8" stroke="${i%3?teal:ink}"/>`):''}
      <circle r="${r*.39}" fill="${ink}"/>
      <circle r="${r*.18}" fill="${wash}" stroke="none"/>
    </g>`
  }
  const pin = (x,y) => `<g transform="translate(${x} ${y})"><circle r="4" fill="${wash}"/><path d="M-1.4 1.4L1.4-1.4" stroke-width="1"/></g>`
  const guide = (x) => `<g transform="translate(${x} 0)">
    <path d="M-8-15l92-99 11 10-86 97Z" fill="${wash}"/>
    ${drum(-5,-13,89,13,ink)}
    <path d="M-21 28v-40a16 16 0 1 1 32 0v40z" fill="${wash}"/>
    <circle cx="-5" cy="-12" r="11" fill="${paper}"/>
    <circle cx="-5" cy="-12" r="6" fill="${teal}"/>
    <path d="M-8-12h6M-17 4H7" stroke-width=".9"/>
    ${pin(-5,17)}
  </g>`
  const record = x => `<g transform="translate(${x} -14)" stroke-width="1">
    <rect width="42" height="56" y="-56" rx="1"/>
    <path d="M0-41H42M0-30H42M0-19H42M0-8H42M12-41V0" stroke="${teal}"/>
    <path d="M6-48H24M16-35H33M16-24H26M16-13H35"/>
    <path d="M4-36h4M4-25h4M4-14h4"/>
  </g>`
  return `<svg xmlns="http://www.w3.org/2000/svg" class="finger" viewBox="0 0 540 340" aria-hidden="true">
    <defs>
      <pattern id="${id}-grid" width="20" height="20" patternUnits="userSpaceOnUse">
        <path d="M0 20V0H20" fill="none" stroke="${teal}" stroke-width=".8"/>
      </pattern>
      <pattern id="${id}-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
        <rect width="4" height="4" fill="${wash}"/>
        <path d="M2 0V4" stroke="${teal}" stroke-width="1"/>
      </pattern>
    </defs>
    <rect x="20" y="20" width="500" height="300" fill="url(#${id}-grid)" opacity=".33"/>
    <g stroke="${ink}" stroke-width="1.5" fill="none" stroke-linejoin="round" stroke-linecap="round">
      <g stroke="${teal}" stroke-width=".9">
        <path d="M20 49V20H49M20 291V320H49M491 20H520V49M491 320H520V291"/>
        <path d="M52 232L404 317M127 63L499 152" stroke-dasharray="3 5"/>
      </g>
      <g transform="matrix(1 .24 0 1 0 147)">
        <!-- Feed roll, base casting, recessed edge and back rail. -->
        ${drum(65,40,78,40,paper,true)}
        <path d="M125 34V4L213-91H467L466-54L376 43H135Z" fill="url(#${id}-hatch)"/>
        <path d="M125 4L213-91H467L379 4Z" fill="${teal}"/>
        <path d="M131 37V50H159V38M335 39V50H363V37" fill="${ink}"/>
        <path d="M125 4H379V42H125Z" fill="${paper}"/>
        <path d="M186 14H305V30H186Z" fill="${ink}"/>
        <g stroke="${paper}" stroke-width=".9">${repeat(20,i=>`<path d="M${193+i*5.6} 18v${i%5?4:8}"/>`)}</g>
        <path d="M218 36H273" stroke-width=".8"/>
        ${pin(134,32)}${pin(370,32)}
        <path d="M65 33L125 18V33L65 47Z" fill="${teal}"/>
        <circle cx="65" cy="40" r="8" fill="${paper}"/>${pin(65,40)}
        ${[159,349].map(x=>`<g transform="translate(${x+84} -109)">
          <path d="M-16 18V0a16 16 0 1 1 32 0v18Z" fill="${teal}"/>
          <path d="M-16 0a16 16 0 1 1 32 0" stroke-width="1"/>
        </g>`).join('')}
        <!-- The inspection head is carried by the rear post. -->
        <path d="M292-90V-179L306-194H333V-102L319-89Z" fill="${wash}"/>
        <path d="M319-89V-179L333-194V-102Z" fill="${teal}"/>
        <path d="M292-179H319L333-194H306Z" fill="${paper}"/>
        <path d="M300-95V-173M312-95V-173" stroke-width="1"/>
        <!-- Continuous tractor paper. The output turns over the exit roller. -->
        <path d="M65 0L143-84.24H487Q507-84.24 509-62L516-19L438 65L431 22Q429 0 409 0Z" fill="${paper}"/>
        <g transform="matrix(1 0 -.926 1 0 0)">
          <path d="M65-10H409M65-74H409" stroke-width=".8" stroke-dasharray="2 3"/>
          ${repeat(32,i=>`<g fill="${teal}" stroke="none"><circle cx="${73+i*10.6}" cy="-5" r="1.8"/><circle cx="${73+i*10.6}" cy="-79" r="1.8"/></g>`)}
          ${record(79)}${record(153)}${record(211)}${record(269)}${record(329)}
          <path d="M390-54l14 12-14 12V-37H377V-47H390Z" fill="${teal}" stroke="none"/>
        </g>
        <path d="M425 7L503-77M430 17L508-67" stroke-width=".8" stroke="${teal}"/>
        <g transform="matrix(1 -1.08 .16 1 431 22)">
          <path d="M9 0V42M69 0V42" stroke-dasharray="2 3" stroke-width=".8"/>
          ${repeat(4,i=>`<g stroke="none" fill="${teal}"><circle cx="4" cy="${7+i*10}" r="1.8"/><circle cx="74" cy="${7+i*10}" r="1.8"/></g>`)}
          <rect x="15" y="3" width="47" height="32" fill="${wash}"/>
          <path d="M24 17L34 26L52 9L34 30Z" fill="${teal}" stroke="${teal}"/>
        </g>
        ${guide(159)}${guide(349)}
      </g>
      <!-- Optical path. The projected ring isolates one row of the form. -->
      <path d="M205 95L231 174A51 22 0 0 0 333 174L359 95Z" fill="${teal}" fill-opacity=".14" stroke="${teal}" stroke-dasharray="4 4" stroke-width="1"/>
      <ellipse cx="282" cy="174" rx="51" ry="22" fill="${paper}" stroke="${teal}"/>
      <ellipse cx="282" cy="174" rx="44" ry="17" fill="${wash}" stroke-width=".9" stroke="${teal}"/>
      <path d="M259 171L275 180L306 162L275 186Z" fill="${teal}" stroke="${teal}"/>
      <path d="M282 143V161M282 188V205M224 174H245M319 174H340" stroke-width="1"/>
      <g transform="translate(282 81)">
        <path d="M-62 8V28A62 24 0 0 0 62 28V8Z" fill="${ink}"/>
        <path d="M-61 22A62 24 0 0 0 61 22" stroke="${paper}" stroke-width=".85"/>
        <path d="M-79-7V9A79 31 0 0 0 79 9V-7Z" fill="${teal}"/>
        ${repeat(37,i=>{
          const a = Math.PI*(i+1)/38
          return `<path d="M${77*Math.cos(a)} ${-4+31*Math.sin(a)}v${i%4?6:10}" stroke-width=".85"/>`
        })}
        <ellipse cy="-7" rx="79" ry="31" fill="${paper}"/>
        <ellipse cy="-7" rx="66" ry="25" fill="${wash}"/>
        <g transform="translate(0 -7) scale(1 .38)">
          ${repeat(9,i=>`<path d="M-17-12L-51 35A62 62 0 0 1 -60-16L-20-4Z" transform="rotate(${i*40})" fill="${i%3===1?teal:paper}" vector-effect="non-scaling-stroke"/>`)}
          <circle r="23" fill="${ink}"/>
        </g>
      </g>
    </g>
  </svg>`
}
