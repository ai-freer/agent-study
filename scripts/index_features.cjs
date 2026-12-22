// Render the authored initial state for offline search. No package dependencies.
// Pages register locally. Mounting a page or reading a user's state is unnecessary.
'use strict'
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const ids=JSON.parse(fs.readFileSync(0,'utf8'))
const result={}
for(const id of ids){
  if(!/^(?:[0-2]-\d+|(?:OAI|Goog|Anth|DS)-\d\d)$/.test(id))throw Error('Unrecognised ID '+id)
  const file=path.join(__dirname,'..','site','features',id+'.js')
  const context={window:{studyFeatures:Object.create(null)}}
  vm.runInNewContext(fs.readFileSync(file,'utf8'),context,{filename:file})
  const lesson=context.window.studyFeatures[id]
  if(!lesson?.title?.trim()||!lesson.menu?.length||lesson.menu[0][0]!=='experiment'||typeof lesson.mount!=='function')throw Error('Incomplete feature '+id)
  result[id]={title:lesson.title,menu:lesson.menu,html:lesson.render()}
}
process.stdout.write(JSON.stringify(result))
