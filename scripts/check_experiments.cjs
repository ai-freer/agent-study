/* Run with "node scripts/check_experiments.cjs". No network or browser required. */
'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const dir = path.resolve(__dirname, '..')
const code = fs.readFileSync(path.join(dir, 'site/experiments.js'), 'utf8')
const window = {}
// Inspect the private lesson definitions only in this process; the site's public
// API stays restricted to has, render and mount.
vm.runInNewContext(code.replace('window.studyExperiments =', 'window.test = {lessons,initial}; window.studyExperiments ='), {window})
const {has, render, mount} = window.studyExperiments
const {lessons, initial} = window.test
const ids = 'Anth-02 Anth-21 Anth-22 Anth-23 Anth-24 Anth-26 OAI-06 OAI-08 OAI-10 OAI-11 Goog-04 DS-12 DS-17 DS-19'.split(' ')
assert.deepEqual(Object.keys(lessons).sort(), ids.slice().sort())
assert.equal(render('OAI-01'), '')
assert.equal(has('constructor'), false)
assert.equal(render('__proto__'), '')
mount({querySelectorAll:()=>[],querySelector:()=>null})()

const articles = path.join(dir,'study/articles')
const files = fs.readdirSync(articles, {withFileTypes:true})
  .filter(d=>d.isDirectory()).flatMap(d=>fs.readdirSync(path.join(articles,d.name)).map(f=>path.join(articles,d.name,f)))
const docs = path.join(dir,'docs')
function checkRoute(href){
  const [kind,id,part,anchor]=href.split('/')
  if(kind==='#source'){
    const file=files.find(f=>path.basename(f).startsWith(id+'-'))
    assert.ok(file, href)
    const section=part.slice(1).split('-')
    const pattern=new RegExp('^'+'#'.repeat(section.length+1)+' +'+section.join('\\.')+'\\.?\\s','m')
    assert.match(fs.readFileSync(file,'utf8'),pattern,href)
  }else{
    assert.equal(kind,'#learn')
    const file=fs.readdirSync(docs).find(f=>f.startsWith('0'+(Number(id)+1)+'-'))
    assert.ok(anchor.startsWith('sec-'+part+'-'),href)
    // The reader assigns a stable slug to every subsection, including
    // headings that never had an explicit <a id> in the reading copy.
    const section=anchor.slice(4).replace('-','\\.')
    assert.match(fs.readFileSync(path.join(docs,file),'utf8'),new RegExp('^### '+section+'\\s','m'),href)
  }
}
let states=0,links=0
for(const id of ids){
  assert.ok(has(id),id)
  const html=render(id)
  assert.ok(html.includes('data-xlab="'+id+'"'),id)
  assert.ok(html.includes('role="status"')&&html.includes('data-xl-reset'),id)
  assert.doesNotMatch(html,/<h[123]|<script|\son\w+=|undefined|NaN|Infinity/i,id)
  for(const [,href] of html.matchAll(/href="([^"]*)"/g)){checkRoute(href); links++}
  const lesson=lessons[id]
  assert.equal(new Set(lesson.fields.map(f=>f.key)).size,lesson.fields.length,id)
  // Exercise valid visible states including boundary slider values. Each
  // conditional field refers only to controls listed earlier in the plate.
  const state=initial(lesson)
  function visit(index){
    if(index===lesson.fields.length){
      const {key,value,body,why}=lesson.read(state)
      for(const part of [key,value,body,why]){
        assert.equal(typeof part,'string',id)
        assert.ok(part.trim(),id)
        assert.doesNotMatch(part,/undefined|NaN|Infinity|<script|width:-/i,id)
      }
      states++
      return
    }
    const f=lesson.fields[index]
    let values
    if(f.show&&!f.show(state))values=[f.start]
    else if(f.check)values=[true,false]
    else if(f.choices)values=f.choices.map((_,i)=>i)
    else values=Array.from({length:1+Math.round((f.max-f.min)/f.step)},(_,i)=>Number((f.min+i*f.step).toFixed(4)))
    for(const v of values){
      state[f.key]=v
      visit(index+1)
    }
    state[f.key]=f.start
  }
  visit(0)
}
function get(id,changes={}){
  const lesson=lessons[id]
  return lesson.read({...initial(lesson),...changes})
}
function expect(id,changes,what){
  assert.equal(get(id,changes).value,what,id+' '+JSON.stringify(changes))
}
expect('Anth-02',{},'并行快 38 秒')
expect('Anth-02',{delay:45},'并行快 28 秒')
expect('Anth-02',{affected:1,delay:38},'同时交付')
expect('Anth-02',{affected:1,delay:45},'并行慢 7 秒')
;[11,23,55,89].forEach((d,extra)=>expect('Anth-21',{extra},'约增加 '+d+'%'))
assert.match(get('Anth-21',{budget:1}).body,/90 \/ 90/)
expect('Anth-22',{trials:1},'两次中漏查一次')
expect('Anth-23',{gate:2,revised:true},'先交文件负责人复核')
expect('Anth-24',{build:1},'57 / 57 条')
expect('Anth-24',{view:1,sessions:1},'组合比纯搜索高 8 个百分点')
expect('Anth-26',{stop:2},'送达待核实')
expect('Anth-26',{input:2,stop:2},'读取偏好失败，停止')
assert.match(get('Anth-26',{}).body,/书签移至周三 05:00.*?书签仍在周二 08:00/s)
assert.equal((get('Anth-26',{input:0,stop:2}).body.match(/书签仍在/g)||[]).length,2)
assert.equal((get('Anth-26',{input:0}).body.match(/书签移至/g)||[]).length,2)
expect('OAI-06',{terminal:true},'停止并清理')
expect('OAI-06',{column:0,blocked:true},'等依赖完成')
expect('OAI-06',{column:1,blocked:true,restart:false},'继续运行')
for(const [shared,expected] of [[1023,'0'],[1024,'1,024'],[1151,'1,024'],[1152,'1,152'],[2006,'1,920']])
  expect('OAI-08',{shared},expected+' tokens')
expect('OAI-08',{reorder:true},'0 tokens')
expect('OAI-08',{mode:1,off:0},'节省 8.3%')
expect('OAI-08',{mode:1,off:1},'节省 32.8%')
expect('OAI-10',{scope:0,report:true,rows:true,trend:true},'5 / 5 条通过')
expect('OAI-10',{scope:1},'0 / 3 项符合')
expect('OAI-10',{scope:1,report:true,rows:true,trend:true},'3 / 3 项符合')
assert.match(get('OAI-11',{point:3}).key,/2 时 44 分 7 秒/)
assert.match(get('OAI-11',{}).body,/检测 11 分 48 秒，响应 2 分 55 秒，确认后至终止 2 时 29 分 24 秒/)
expect('OAI-11',{mode:1,reaction:0},'缩短 2 时 32 分 19 秒')
expect('Goog-04',{place:2},'排第一的是甲房源')
expect('Goog-04',{place:2,available:true,rank:true},'排第一的是丙房源')
expect('DS-12',{phase:0},'客户收到 1 条')
expect('DS-12',{phase:1},'客户收到 2 条')
expect('DS-12',{phase:1,rule:1},'客户收到 1 条')
expect('DS-12',{phase:1,rule:2},'客户收到 1 条')
assert.match(get('DS-12',{phase:1,rule:1}).body,/向右发送 2 次。首次回执丢失。客户收到 1 条通知/)
assert.match(get('DS-12',{phase:1,rule:2}).body,/向右发送 1 次。首次回执丢失。客户收到 1 条通知/)
expect('DS-17',{pb:1},'团队高 9.65 个百分点')
expect('DS-17',{suite:1,swe:1},'团队高 4.70 个百分点')
assert.doesNotMatch(get('DS-17',{pb:2}).body,/[0-9]+%/)
expect('DS-17',{view:2,benchmark:0},'最高为 mini-SWE')
expect('DS-17',{view:2,benchmark:1},'最高为 DSH Minimal')
expect('DS-19',{path:1,meta:true},'恢复会话找不到服务')
expect('DS-19',{path:1,meta:true,service:true},'两项检查通过')
expect('DS-19',{caseId:1,policy:1,signal:2},'归因待核实')
console.log(ids.length+' experiments, '+states+' control combinations, '+links+' source anchors passed')
