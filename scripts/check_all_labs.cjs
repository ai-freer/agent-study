/*
 * node scripts/check_all_labs.cjs [--exhaustive] [--verbose]
 *
 * Pure Node regression suite for the shared experiment engine. It executes the
 * scripts in page order without fetching anything or requiring a DOM package.
 * The original four POCs and feature readers are tested in check_site.cjs
 * and scripts/features/. Here they remain valid link targets.
 */
'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const {createHash} = require('node:crypto')
const exhaustive = process.argv.includes('--exhaustive')
const verbose = process.argv.includes('--verbose')
const site = path.join(__dirname, '..', 'site')
const read = file => fs.readFileSync(path.join(site, file), 'utf8')
const context = vm.createContext({}, {codeGeneration:{strings:false, wasm:false}})
context.window = context
const run = (file, code=read(file)) => vm.runInContext(code, context, {filename:file,timeout:5000})
const scripts = Array.from(read('index.html').matchAll(/<script\b[^>]*\bsrc="([^"?]+)(?:\?[^"]*)?"/g), m=>m[1])
const stats = {chapters:0,articles:0,controls:0,visible:0,retained:0,events:0,resets:0,refs:0,chapterRefs:0,media:0}
const issues = []
const reminders = []
const watch = (ok,message) => {if(!ok)issues.push(message)}
const equal = (a,b) => JSON.stringify(a)===JSON.stringify(b)
const digest = s => createHash('sha256').update(s).digest('hex')
const series = (prefix,count) => Array.from({length:count},(_,i)=>prefix+'-'+String(i+1).padStart(2,'0'))
const sourceIds = [...series('Anth',26),...series('OAI',14),...series('Goog',8),...series('DS',19),'MiniMax']
const chapterIds = [11,11,7].flatMap((count,b)=>Array.from({length:count},(_,i)=>b+'-'+(i+Number(b>0))))
const features = scripts.filter(f=>/^features\/[\w-]+\.js$/.test(f))
run('features.js')
for(const file of features)run(file)
const authored = Object.keys(context.studyFeatures)
assert.deepEqual(authored.sort(),features.map(f=>path.basename(f,'.js')).sort())
const special = new Set(['1-6','Anth-01','OAI-01','MiniMax',...authored])
const expected = [...chapterIds,...sourceIds].filter(id=>!special.has(id))
assert.equal(expected.length+authored.length,93)
const labs = Object.create(null)
for(const file of scripts.filter(f=>/^(content|experiments|labs-[a-z-]+)\.js$/.test(f))){
  run(file)
  if(file==='content.js')continue
  context.studyExperiments.register(({lessons})=>{
    for(const [id,exercise] of Object.entries(lessons)){
      assert(!labs[id] || labs[id]===exercise,'Duplicate registration in '+file+' for '+id)
      labs[id]=exercise
    }
  })
}
assert.deepEqual(Object.keys(labs).sort(),expected.slice().sort())
const {has,render,title,mount} = context.studyExperiments
for(const id of [...special,'constructor','__proto__','unknown']){
  assert.equal(has(id),false)
  assert.equal(render(id),'')
  assert.equal(title(id),'')
}
const {sources,books,guides,versions}=context.LIB
const chapters=books.flatMap((b,index)=>b.chapters.map(c=>({...c,b:index})))
assert.deepEqual(Array.from(sources,s=>s.id).sort(),sourceIds.slice().sort())
assert.deepEqual(Array.from(chapters,c=>c.key).sort(),chapterIds.slice().sort())

// Use the production hash parser. These bindings describe its four kinds of
// record, without evaluating unrelated application boot or navigation code.
const entry=read('study.js')
const router=entry.match(/^function routeTarget\([^\n]*\{[\s\S]*?^\}/m)
assert(router,'Cannot locate the site route parser')
Object.assign(context,{
  allCh:chapters,findSrc:id=>sources.find(s=>s.id===id),guides,
  routes:['map','product','engineering'],
  readings:{'Anth-01':{},'OAI-01':{},MiniMax:{}}
})
run('study.js (routeTarget)',router[0])
const destination = hash => context.routeTarget(...hash.slice(1).split('?')[0].split('/'))
const anchors=new Map()
const mediaIndex=JSON.parse(read('local-media/index.json'))
const articleEdits=JSON.parse(read('article-edits.json'))
function asset(dir,file) {
  assert.match(file,/^[\w.-]+$/)
  const location=path.join(site,dir,file)
  const stat=fs.statSync(location)
  assert(stat.isFile()&&stat.size>0,dir+'/'+file+' is missing or empty')
}
for(const id of [...sourceIds,...chapterIds]){
  assert(versions[id],id+' missing data version')
  run('library/'+id+'.js')
  const data=context.STUDY[id]
  assert(data?.parts?.length,id+' missing reading content')
  const points=new Set(data.parts.map(p=>p.id))
  for(const part of data.parts){
    for(const [,anchor] of part.html.matchAll(/\sid="([^"]+)"/g))points.add(anchor)
  }
  if(has(id)||context.studyFeatures[id])points.add('experiment')
  points.add('checkpoint')
  const chapter=chapters.find(c=>c.key===id)
  if(chapter){
    points.add('sec-'+chapter.number)
    assert(equal(chapter.sections.map(p=>p[0]),data.parts.map(p=>p.id)),id+' chapter index does not match its sections')
  }else{
    const source=sources.find(s=>s.id===id)
    assert.equal(source.key,id)
    assert.match(source.url,/^https:\/\//)
    const rawFiles=mediaIndex[id]||[]
    const allow=articleEdits[id]?.figures
    const files=Array.isArray(allow)?allow.map(f=>rawFiles.find(m=>m.file===f)).filter(Boolean):rawFiles
    assert.equal(source.media,data.media.length,id+' count')
    assert(equal(data.media.map(m=>m.file),files.map(m=>m.file)),id+' unexpected gallery order or files')
    for(const item of data.media){
      assert(item.title?.trim(),id+' media label')
      asset('local-media/'+id,item.file)
      stats.media++
    }
  }
  anchors.set(id,points)
}
function link(hash,from){
  assert.match(hash,/^#(?:source|learn|topic)\//,from+' unexpected URL '+hash)
  const {data,jump,source,full}=destination(hash)
  assert(anchors.has(data),from+' unresolved page '+hash)
  if(jump){
    assert(!source||full||context.studyFeatures[data]?.menu.some(([anchor])=>anchor===jump),from+' referenced an anchor outside the long reading '+hash)
    assert(anchors.get(data).has(jump),from+' missing anchor '+hash)
  }
}
for(const s of sources)for(const {section,book} of s.refs){
  const chapter=section.split('.')[0]
  link('#learn/'+book+'/'+chapter+'/sec-'+section.replace('.','-'),s.id)
  stats.chapterRefs++
}
// Render the actual reader templates to prove the experiment can be reached.
// Stub only the surrounding toolbar, page decorations and unrelated footnotes.
run('reader.js')
run('chapters.js')
for(const src of scripts.filter(s=>/^plates-/.test(s)))run(src)
const blank=()=>''
Object.assign(context,{
  sources,books,areas:['全集','产品','工程'],history:{},esc:String,icon:blank,
  sourceHeader:blank,readerTools:blank,sectionList:blank,marginNote:()=>'-',
  studyLink:s=>'#source/'+s.id,chap:(b,n)=>'#learn/'+b+'/'+n,num:String,
  relatedTo:()=>[],connection:blank,indexReturn:blank,vendorGuide:blank,
  external:blank,issue:blank,themes:books[0].chapters.map(c=>[c.title])
})
function safe(html,id){
  assert.doesNotMatch(html,/<(?:script|iframe|object|foreignObject)\b|\son[a-z]+=|\b(?:NaN|Infinity|undefined)\b|\[object Object\]|width:\s*-/i,id+' invalid markup')
  if(/\bhref=/.test(html))for(const [,url] of html.matchAll(/\bhref="([^"]+)"/g))link(url,id)
  if(/\bsrc=/.test(html))for(const [,url] of html.matchAll(/\bsrc="([^"]+)"/g)){
    assert.match(url,/^local-(?:media\/[\w-]+|figures)\/[\w.-]+$/)
    asset(path.dirname(url),path.basename(url))
  }
}
function validatePage(id,lesson){
  const hash=(chapterIds.includes(id)?'#learn/'+id.replace('-','/'):'#source/'+id)+'/experiment'
  link(hash,id)
  assert.equal(destination(hash).data,id)
  assert(has(id)&&title(id)===lesson.title&&title(id).trim(),id+' missing title')
  const markup=render(id)
  safe(markup,id)
  assert.equal(render(id),markup,id+' unstable initial state')
  const {chapter,source}=destination(hash),data=context.STUDY[id]
  const page=chapter?context.chapterView(chapter,data):context.sourcePage(source,data,true)
  assert(page.includes('href="'+hash+'"'),id+' no jump from reader')
  assert.equal(page.split('id="experiment"').length,2,id+' missing/duplicate experiment anchor')
  assert.equal(page.split(markup).length,2,id+' plate did not render once')
  assert(markup.includes('data-xlab="'+id+'"')&&markup.includes('role="status"')&&markup.includes('data-xl-reset'),id)
  assert.doesNotMatch(markup,/<h[123]\b/,id)
  assert(lesson.intro.trim()&&lesson.refs.includes('href='),id+' introduction or references')
  stats.refs+=Array.from(lesson.refs.matchAll(/href=/g)).length
  if(chapterIds.includes(id))stats.chapters++
  else stats.articles++
  return markup
}

function choices(f){
  assert.match(f.key,/^[a-zA-Z][\w-]*$/)
  assert(f.label.trim(),f.key)
  if(f.check)return [false,true]
  if(f.choices){
    assert(f.choices.length>1&&new Set(f.choices).size===f.choices.length,f.key+' labels')
    return Array.from(f.choices,(_,i)=>i)
  }
  assert(f.max>f.min&&f.step>0,f.key)
  const values=Array.from({length:1+Math.round((f.max-f.min)/f.step)},(_,i)=>Number((f.min+i*f.step).toFixed(8)))
  assert.equal(values.at(-1),f.max)
  for(const v of f.presets)assert(values.includes(v),f.key+' unreachable preset '+v)
  return values
}
const visible = (f,state)=>!f.show||Boolean(f.show(state))
const initial = fields=>Object.fromEntries(fields.map(f=>[f.key,f.start]))
const output = (lesson,state)=>{
  const {key,value,body,why}=lesson.read(state)
  return [key,value,body,why]
}

// Explore each visible state and detect hidden options leaking into results.
// The visible set is computed after assigning ALL fields: a condition may
// depend on a later control, e.g. DS-12 changes "rule" based on "phase".
// We also try retained hidden values. Use --exhaustive for the full Cartesian
// product, including every hidden slider notch crossed with every other one.
function sweep(id,lesson){
  const {fields}=lesson
  assert(fields.length>=2 && new Set(fields.map(f=>f.key)).size===fields.length,id+' controls')
  const controls=Array.from(fields,f=>{
    const values=choices(f)
    assert(values.includes(f.start),id+' invalid initial value '+f.key)
    const retained=new Set(exhaustive||values.length<=12?values:
      [f.start,f.min,f.max,values[Math.floor(values.length/2)],...f.presets])
    return {f,values,retained,groups:new Map(),example:null}
  })
  stats.controls+=fields.length
  const state=initial(fields)
  const seen=new Map()
  const hits=new Set()
  function visit(i){
    if(i<controls.length){
      const {f,values}=controls[i]
      for(const value of values){state[f.key]=value;visit(i+1)}
      return
    }
    const mask=fields.map(f=>visible(f,state))
    let hiddenChanged=false
    for(let j=0;j<controls.length;j++){
      const {f,retained}=controls[j]
      if(mask[j]||state[f.key]===f.start)continue
      if(!retained.has(state[f.key]))return
      hiddenChanged=true
    }
    const visibleValues=fields.map((f,j)=>mask[j]?state[f.key]:null)
    const key=visibleValues.join('/')
    const parts=output(lesson,state)
    const sig=digest(parts.join('\u0000'))
    if(seen.has(key)){
      if(seen.get(key)!==sig&&!hits.has(key)){
        hits.add(key)
        if(hits.size<3)issues.push(id+' hidden inputs changed the visible output at '+JSON.stringify(state))
      }
    }else{
      seen.set(key,sig)
      for(const text of parts)assert(typeof text==='string'&&text.trim(),id+' empty outcome')
      safe(parts.join(' '),id)
      stats.visible++
    }
    if(hiddenChanged){stats.retained++;return}
    // Group by all OTHER controls. A control must have at least one pair of
    // otherwise identical settings for which the actual lesson output changes.
    for(let j=0;j<controls.length;j++){
      if(!mask[j])continue
      const c=controls[j],values=fields.map(f=>state[f.key])
      const value=values[j]
      values[j]=null
      const contextKey=values.join('/')
      const old=c.groups.get(contextKey)
      if(!old)c.groups.set(contextKey,{sig,value,mask:mask.join(''),count:1})
      else{
        old.count++
        if(old.sig!==sig){
          old.changed=true
          if(!c.example)c.example={from:{...state,[c.f.key]:old.value},to:value}
        }
        if(old.mask!==mask.join(''))old.reveals=true
      }
    }
  }
  visit(0)
  for(const {f,groups,example,values} of controls){
    watch(groups.size>0,id+' never shows '+f.key)
    watch(example,id+' '+f.label+' never changes any outcome')
    const neutral=Array.from(groups).filter(([,g])=>g.count===values.length&&!g.changed&&!g.reveals)
    if(neutral.length){
      const pos=neutral[0][0].split('/')
      const where=fields.flatMap((o,i)=>o!==f?[o.key+'='+pos[i]]:[]).join(', ')
      reminders.push(id+' '+f.key+' · '+neutral.length+'/'+groups.size+' contexts have no observable change. Example '+where)
    }
  }
  if(verbose)console.log(id,seen.size,'distinct visible configurations')
  return controls
}

// A narrow DOM double for this engine only. Read the actual markup from
// render(), wire it through the public mount() and test each control at a
// reachable state in which it changes the result. No application state is set
// directly, including during resets.
function eventTest(id,lesson,html,probes){
  const {fields}=lesson
  const listeners=new Map(), boxes=new Map()
  const hud=html.match(/class="xl-readout"[^>]*>\s*<span>(.*?)<\/span><strong>(.*?)<\/strong>/s)
  const outputs={
    '.xl-readout span':{textContent:hud[1]},
    '.xl-readout strong':{textContent:hud[2]},
    '.xl-picture':{innerHTML:html.split('<div class="xl-picture">')[1].split('</div>\n      <div class="xl-why">')[0]},
    '.xl-why':{innerHTML:html.split('<div class="xl-why">')[1].split('</div>\n      <div class="xl-from">')[0]}
  }
  const result=()=>Object.values(outputs).map(node=>node.textContent??node.innerHTML)
  const attrs={setAttribute(k,v){this[k]=String(v)}}
  const matches=html.split('<div class="xl-fields">')[1].split('<div class="xl-readout"')[0]
    .split(/(?=<div class="xl-field[ "])/).filter(x=>x.trim())
  assert.equal(matches.length,fields.length,id+' fields in markup')
  fields.forEach((f,i)=>{
    const raw=matches[i]
    const opening=raw.slice(0,raw.indexOf('>'))
    assert(opening.includes('data-xl-field="'+f.key+'"')&&raw.includes(f.label),id+' '+f.key+' label')
    const values=Array.from(raw.matchAll(/<button [^>]*data-xl-choice="([^"]+)" value="([^"]+)" aria-pressed="(true|false)">/g),
      ([,key,value,pressed])=>({
        ...attrs, dataset:{xlChoice:key},value,'aria-pressed':pressed,
        closest(sel){return sel==='[data-xl-choice]'?this:null}
      }))
    assert.deepEqual(values.map(x=>Number(x.value)),Array.from(f.choices?f.choices.keys():f.presets||[]),id+' '+f.key+' option values')
    const rawInput=raw.match(/<input [^>]+>/)?.[0]
    const input=rawInput?{
      ...attrs,
      type:rawInput.match(/type="([^"]+)"/)[1],
      dataset:{xlInput:rawInput.match(/data-xl-input="([^"]+)"/)[1]},
      checked:/ checked/.test(rawInput),value:rawInput.match(/ value="([^"]+)"/)?.[1],
      get valueAsNumber(){return Number(this.value)},
      'aria-valuetext':rawInput.match(/ aria-valuetext="([^"]+)"/)?.[1]
    }:null
    const output={textContent:raw.match(/<span data-xl-value>(.*?)<\/span>/)?.[1]}
    boxes.set(f.key,{
      hidden:/ hidden/.test(opening),values,input,output,
      querySelectorAll:sel=>sel==='[data-xl-choice]'?values:[],
      querySelector:sel=>sel==='input'?input:sel==='[data-xl-value]'?output:null
    })
  })
  const board={
    dataset:{xlab:id},
    querySelector(sel){return outputs[sel]||boxes.get(sel.match(/data-xl-field="([^"]+)"/)?.[1])},
    addEventListener(type,handler){assert(!listeners.has(type),'Repeated listener '+id);listeners.set(type,handler)},
    removeEventListener(type,handler){assert.equal(listeners.get(type),handler);listeners.delete(type)}
  }
  const root={querySelectorAll:sel=>sel==='[data-xlab]'?[board]:[],querySelector:()=>null}
  const dispose=mount(root)
  assert.equal(typeof dispose,'function')
  let current=initial(fields)
  function inspect(){
    assert.deepEqual(result(),output(lesson,current),id+' result after '+JSON.stringify(current))
    for(const f of fields){
      const {hidden,values,input,output:counter}=boxes.get(f.key),v=current[f.key],context=id+' '+f.key
      assert.equal(hidden,!visible(f,current),context+' visibility')
      for(const btn of values)assert.equal(btn['aria-pressed'],String(Number(btn.value)===v),context+' selection')
      if(f.check)assert.equal(input.checked,v,context+' checkbox')
      else if(!f.choices){
        assert.equal(input.valueAsNumber,v,context+' slider')
        assert.equal(input['aria-valuetext'],counter.textContent,context+' slider value')
        assert.equal(counter.textContent,v.toLocaleString('en-US',{maximumFractionDigits:2})+f.unit,context)
      }
    }
  }
  const dispatch=(type,target)=>{
    assert(listeners.has(type),id+' missing '+type)
    listeners.get(type)({type,target})
    stats.events++
  }
  function set(f,v,preset=false){
    const box=boxes.get(f.key)
    assert(!box.hidden,id+' unreachable field '+f.key)
    assert.notEqual(current[f.key],v)
    current[f.key]=v
    if(f.choices||preset)dispatch('click',box.values.find(x=>Number(x.value)===v))
    else{
      if(f.check)box.input.checked=!box.input.checked
      else box.input.value=String(v)
      dispatch(f.check?'change':'input',box.input)
    }
    inspect()
  }
  function reset(){
    dispatch('click',{closest:s=>s==='[data-xl-reset]'})
    current=initial(fields)
    stats.resets++
    inspect()
  }
  inspect()
  for(const {f,example} of probes){
    if(!example)continue
    const differs=x=>current[x.key]!==example.from[x.key]
    while(fields.some(differs)){
      const next=fields.find(x=>differs(x)&&visible(x,current))
      assert(next,id+' cannot reach '+JSON.stringify(example.from))
      set(next,example.from[next.key])
    }
    const before=result()
    set(f,example.to)
    assert(!equal(result(),before),id+' '+f.key+' ineffective event')
    if(f.presets)for(const v of f.presets)if(current[f.key]!==v)set(f,v,true)
    reset()
  }
  dispose()
  assert.equal(listeners.size,0,id+' listeners remain after unmount')
}
for(const id of expected){
  try{
    const lesson=labs[id]
    const html=validatePage(id,lesson)
    const probes=sweep(id,lesson)
    eventTest(id,lesson,html,probes)
  }catch(error){issues.push(id+' '+error.stack.split('\n').slice(0,6).join('\n'))}
}
console.log(stats)
if(reminders.length)console.log('Review these conditional no-ops (other conditions may deliberately take precedence):\n- '+reminders.join('\n- '))
if(issues.length){
  console.error(issues.length+' failures:\n- '+issues.join('\n- '))
  process.exitCode=1
}else{
  console.log('All '+expected.length+' lab IDs, control effects, resets, data and references passed.'+
    (exhaustive?' Tested every retained value.':' Retained hidden slider positions sampled; pass --exhaustive for every value.'))
}
