// Isolate the real offline loader. Complete resource callbacks out of order,
// including races and partial failures which are hard to reproduce manually.
'use strict'
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const assert=require('node:assert/strict')
const read=n=>fs.readFileSync(path.resolve(__dirname,'../site',n),'utf8')
const src=read('library.js').split('const domains=')[0]
const id='0-2'
function setup(){
 const waiting=[]
 const window={studyFeatures:{},STUDY:{},LIB:{versions:{[id]:'v1',search:'s'},features:{[id]:{title:'课',js:'j',css:'c'}}}}
 const document={
  head:{append:n=>waiting.push(n)},
  createElement:tag=>({tag,remove(){this.removed=true}})
 }
 const lib=vm.runInNewContext(src+'\nstudyLibrary',{window,document})
 const handle=(file,fail=false)=>{
  const i=waiting.findIndex(n=>(n.src||n.href)===file)
  assert(i>=0,file)
  const n=waiting.splice(i,1)[0]
  if(!fail&&file.startsWith('library/'))window.STUDY[id]={key:id}
  if(!fail&&file.endsWith('.js?v=j'))window.studyFeatures[id]={title:'课',render(){},mount(){}}
  if(fail)n.onerror()
  else n.onload()
  return n
 }
 return {lib,window,handle,waiting}
}
async function main(){
 const files=['library/0-2.js?v=v1','features/0-2.css?v=c','features/0-2.js?v=j']
 for(const failed of [null,...files]){
  const {lib,window,handle,waiting}=setup()
  assert.equal(window.studyFeatures[id].title,'课')
  assert.equal(waiting.length,0)
  await assert.rejects(lib.get('../outside'))
  await assert.rejects(lib.get('constructor'))
  const requests=Promise.allSettled([lib.get(id),lib.get(id)])
  assert.equal(waiting.length,3)
  for(const f of files.slice().reverse()){
   const node=handle(f,f===failed)
   assert.equal(!!node.removed,f===failed||!f.endsWith('css?v=c'))
  }
  for(const result of await requests)assert.equal(result.status,failed?'rejected':'fulfilled')
  const retry=lib.get(id)
  if(failed){assert.equal(waiting.length,1);handle(failed)}
  assert.equal((await retry).key,id)
  assert.equal(await lib.get(id),window.STUDY[id])
  assert.equal(waiting.length,0)
  assert.equal(typeof window.studyFeatures[id].render,'function')
 }
 console.log('Concurrent reads, local key allow-list, CSS/JS/document failure, retry, asset reuse OK')
}
main().catch(error=>{console.error(error);process.exitCode=1})
