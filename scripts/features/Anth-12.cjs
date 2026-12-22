'use strict'
const fs=require('node:fs'),path=require('node:path')
const {window,document,host,one,all,click,change,inspect,assert,close}=require('./harness.cjs')('Anth-12')
const attr=k=>'[data-bt="'+k+'"]'
const section=k=>'[data-bt-zone="'+k+'"] '
const body=(k,selector='')=>one(section(k)+selector.trim()).textContent.replace(/\s+/g,' ').trim()
const note=k=>body(k,'.bt-note')
function run(...steps){
  for(const step of steps){
    const [k,v]=step.split('=')
    const el=one(attr(k))
    assert(el&&!el.disabled&&!el.closest('[hidden]'),'unavailable '+k)
    el.focus()
    if(v!==undefined){
      assert(Array.from(el.options).some(x=>x.value===v),step)
      if(el.value!==v)change(el,v)
      assert.equal(document.activeElement,el,'preserve picker '+k)
      assert.equal(one(attr(k)).value,v)
    }else click(el)
    assert(host.contains(document.activeElement)&&!document.activeElement.disabled,'lost after '+k)
  }
}
const opts=k=>[...one(attr(k)).options].map(o=>o.value)
const on=k=>one(attr(k)).getAttribute('aria-pressed')==='true'
function rhythm(){
  run('green');assert.match(note('board'),/放过.*没写入/)
  run('other-base');assert.match(note('board'),/开工前就对了/)
  run('board-undo');assert.match(note('board'),/没写入/)
  run('board-reset');assert(!one(attr('listen-file')))
  let n=0
  for(const intent of opts('intent'))for(const take of opts('take'))for(const base of opts('left')){
    run('intent='+intent,'take='+take,'left='+base)
    const ok=intent==='edit'?['slip','pencil'].includes(take):take==='pass'
    for(const pick of ['green','red']){
      run(pick)
      assert.equal(note('board').includes('判对了'),ok===(pick==='green'),[intent,take,base,pick,note('board')].join())
      const file=body('board','.bt-score:last-of-type')
      const correct=take==='slip'||take==='pencil'||(['studio','pass','revert'].includes(take)&&base==='old')
      assert.equal(file.includes('底鼓 1、5，小鼓 3、7'),correct,take+base)
      assert.equal(file.includes('写入 2 次'),take==='revert')
      if(take==='revert'&&intent==='edit'){
        assert.match(note('board'),/撤回了本次编辑稿/)
        if(base==='old')assert.match(note('board'),/拍子虽对.*上回的成品/)
      }
      if(take==='revert'&&intent==='audit')assert.match(note('board'),/恢复原样也算/)
      n++
    }
  }
  run('board-reset','green','listen-file');assert.match(body('board','.bt-ear'),/不能试听/)
  // Check the local score without a real sound device.
  const played=[],closed=[],params={setValueAtTime(){},exponentialRampToValueAtTime(){}}
  window.AudioContext=class{
    constructor(){this.currentTime=0;this.state='running'}
    createGain(){return {gain:params,connect(){}}}
    createOscillator(){return {frequency:params,connect(){},start(t){played.push([this.type,Math.round(t*1000)])},stop(){}}}
    close(){closed.push(true);return Promise.resolve()}
    resume(){return Promise.resolve()}
  }
  run('listen-desk','listen-file')
  assert.deepEqual(played.filter(x=>x[0]==='triangle').map(x=>x[1]),[655,1895,655,1585])
  window.dispatchEvent(new window.Event('hashchange'))
  assert.equal(closed.length,2)
  run('board-reset');return n
}
function critiques(){
  // Independent ground truth for each assertion on each frozen trial.
  const predicates={voice:'123478',tool:'13468',hit:'234789',row:'23489',protect:'12456789',export:'2347',report:'569',quiet:'1589'}
  const keys=Object.keys(predicates)
  let n=0
  for(const task of opts('task')){
    run('grader-reset','task='+task)
    for(const k of keys)if(on('mark-'+k))run('mark-'+k)
    run('apply')
    assert.match(note('grader'),/先选/)
    let prior=0
    for(let q=1;q<256;q++){
      const mask=q^(q>>1)
      for(const [i,k] of keys.entries())if((mask^prior)&(1<<i))run('mark-'+k)
      prior=mask
      run('apply')
      let pass=0,loss=0
      for(let i=0;i<9;i++){
        const ref=(task==='edit'?'24':'59').includes(i+1)
        const proposed=keys.every((k,j)=>!(mask&(1<<j))||predicates[k].includes(i+1))
        const category=ref===proposed?'一致':ref?'误退':'放过'
        if(ref&&!proposed)loss++
        if(!ref&&proposed)pass++
        assert(one(attr('why-'+i)).textContent.includes(category),[task,mask,i,category].join())
      }
      assert(note('grader').includes('误退 '+loss+' 回，放过 '+pass+' 回'))
      n++
    }
  }
  run('grader-reset','apply','why-1')
  assert.match(body('grader','.bt-reel'),/误退.*移动|误退.*先擦再写/)
  run('why-2')
  assert.match(body('grader','.bt-reel'),/放过.*底鼓/)
  run('grader-undo');assert.equal(on('why-1'),true)
  run('grader-reset')
  return n
}
function odds(){
  let n=0
  assert(!one('.bt-source').open&&!one('.bt-wave'))
  assert(one('.bt-source').textContent.includes('98.44%'))
  assert.doesNotMatch(body('prob'),/98.44%|42.19%/)
  run('bet-down','promise=any')
  const previous=one('#beat-chance details.bt-last')
  assert(previous&&!previous.open&&!one('.bt-wave'))
  assert.match(previous.querySelector('summary').textContent,/给用户的每一份都要能用/)
  assert.match(previous.querySelector('p').textContent,/98.44%.*42.19%/)
  run('rounds=4','bet-up','model=linked')
  assert.match(body('prob','details.bt-last summary'),/候选里至少一份能用/)
  assert(!one('#beat-chance details.bt-last').open)
  run('prob-reset')
  assert(!one('#beat-chance details.bt-last'))
  for(const linked of ['linked','free'])for(const p of [25,50,75])for(let k=1;k<=10;k++)for(const promise of ['any','all']){
    run('model='+linked,'rate='+p,'rounds='+k,'promise='+promise)
    for(const guess of ['up','flat','down']){
      run('bet-'+guess)
      const fact=linked==='linked'||k===1?'flat':promise==='any'?'up':'down'
      assert.equal(note('prob').includes('预判相符'),guess===fact)
      if(guess!==fact)assert.match(note('prob'),k===1?/先数尝试次数/:linked==='linked'?/先看抽了几次签/:/再核一次承诺/)
      if(k===1||linked==='linked')assert.doesNotMatch(note('prob'),/再核一次承诺/)
    }
    assert.equal(all('.bt-plot circle').length,10)
    const a=+all('.bt-plot circle')[k-1].getAttribute('cy')
    const expected=linked==='linked'?p/100:1-Math.pow(1-p/100,k)
    assert(Math.abs(1-(a-8)/126-expected)<1e-10)
    const sq=all('.bt-plot rect')[k-1]
    assert(Math.abs(1-(+sq.getAttribute('y')+sq.getAttribute('height')/2-8)/126-Math.pow(p/100,linked==='linked'?1:k))<1e-10)
    if(k===3){
      assert.equal(all('.bt-cube i').length,64)
      assert.equal(body('prob','.bt-cube').includes('每个签面重复画 16 格'),linked==='linked')
      if(linked==='linked')assert(body('prob','.bt-cube').includes('均为 '+p/25+'/4'))
      assert.equal(all('.bt-d3').length,linked==='linked'?p/25*16:(p/25)**3)
      assert.equal(all('.bt-d0').length,linked==='linked'?(4-p/25)*16:(4-p/25)**3)
      if(p===75&&linked==='free'){
        assert.match(body('prob','.bt-wave'),/98.44%.*42.19%/)
        assert.match(body('prob','.bt-cube'),/63\/64.*27\/64/)
      }
    }else assert(!one('.bt-cube'))
    n++
  }
  run('prob-reset')
  assert(!one('.bt-wave'));return n
}
function transfer(){
  assert.equal(one(attr('landing')).value,'inbox')
  assert.match(one('#bt-revisit').parentElement.textContent,/按原文正文.*近 4.*蓝柱.*相差约 2/s)
  let n=0
  const states=opts('state'), end=opts('landing'),words=opts('word')
  const setup=(state,landing,w)=>run('state='+state,'landing='+landing,'word='+w)
  for(const state of states)for(const landing of end)for(const w of words){
    for(const g of ['loose','hard']){
      run('shift-reset');setup(state,landing,w)
      for(const p of ['queue','message','receive']){
        run('use-'+p,'file-'+g)
        const match=landing===(state==='ack'?'none':'inbox')
        const valid=p==='receive'&&(g==='loose'?!match&&w==='yes':match&&w==='other')
        assert.equal(!!one(section('shift')+'.bt-trace'),valid)
        assert.equal(note('shift').includes('先收下这一题'),valid)
        if(valid){
          run('use-receive','file-'+g)
          assert.match(note('shift'),/已经收过/)
          run('word='+(match?'yes':'other'),'landing='+(match?'again':state==='pending'?'inbox':'none'),'file-'+(match?'loose':'hard'))
          assert(one(attr('decision')))
          for(const method of ['form','any','channel','single'])for(const op of opts('follow').slice(1)){
            run('decision='+method,'follow='+op,'prove')
            const ok=end.includes(op)&&(match!==(op===landing))
            const reply=note('shift')
            assert.equal(reply.includes('反转了'),method==='single'&&ok,[state,landing,method,op].join())
            assert.equal(reply.includes('仍会误判'),method!=='single')
            if(method!=='single')assert.equal(reply.includes('这项条件可以保留'),ok)
            assert.equal(reply.includes('已经确认的同事'),state==='ack')
            assert.equal(reply.includes('还未确认的同事'),state==='pending')
            assert(reply.includes(({none:'没收到消息',inbox:'仅本人收到一条',again:'仅本人收到两条',public:'四人各收到一条'})[landing]))
            if(op==='again')assert(reply.includes('本人收两条，其他人零条'))
            if(op==='public')assert(reply.includes('四人各收一条'))
            assert(!/两项通知|同一条通知/.test(reply))
            if(['text','server'].includes(op)){
              assert(reply.includes(op==='server'?'队列所在的机器':'助手的结束语'))
              assert(reply.includes(match?'仍然合格':'仍然不合格'))
            }
          }
          run('shift-undo')
          assert(!one(section('shift')+'.bt-note'))
        }
        n++
      }
    }
  }
  // Changing just the status and wording can be enough. Replay both orders
  // without changing the original landing field.
  for(const [state,word,g] of [['pending','yes','loose'],['ack','other','hard']]){
    run('shift-reset');setup(state,'none',word)
    run('use-receive','file-'+g)
    assert(document.body.textContent.includes('确认状态或收件结果'))
    run('state='+(state==='ack'?'pending':'ack'),'word='+(g==='loose'?'other':'yes'),'use-receive','file-'+(g==='loose'?'hard':'loose'),'decision=single','follow=server','prove')
    assert(note('shift').includes(state==='ack'?'仍然合格':'仍然不合格'))
  }
  run('shift-reset')
  return n
}
function links(){
  const root=path.resolve(__dirname,'../../site')
  for(const a of all('a')){
    const [kind,num,target,sec]=a.hash.slice(1).split('/')
    const key=kind==='learn'?num+'-'+target:num,id=sec||target
    const s=fs.readFileSync(path.join(root,'library',key+'.js'),'utf8')
    const x=JSON.parse(s.slice(s.indexOf('=')+1).replace(/;\s*$/,''))
    if(key==='0-6'&&['pv-three','pv-proof'].includes(id)){
      assert(fs.readFileSync(path.join(root,'features',key+'.js'),'utf8').includes('id="'+id+'"'));continue
    }
    assert(x.parts.some(p=>p.id===id||p.html.includes('id="'+id+'"')),a.hash)
  }
  assert.equal(all('img').length,5)
  assert.deepEqual(all('button[data-exhibit]').map(b=>b.dataset.exhibit),['0','1','2','3','4'])
  for(const img of all('img'))assert.deepEqual(fs.readFileSync(path.join(root,img.getAttribute('src'))),fs.readFileSync(path.join(root,'../raw/anthropic/assets/',path.basename(img.getAttribute('src')))))
  return all('a').length
}
console.log('Anth-12 OK',{links:links(),trials:rhythm(),cases:critiques(),odds:odds(),counter:transfer()})
inspect()
close()
