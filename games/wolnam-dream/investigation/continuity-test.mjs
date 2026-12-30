import assert from 'node:assert/strict'
import fs from 'node:fs'
import './events.js'
import './continuity.js'
import './logic.js'
const events=JSON.parse(fs.readFileSync('events.ko.json','utf8'))
const cases=JSON.parse(fs.readFileSync('cases.ko.json','utf8'))
const {WolnamEvents:E,WolnamContinuity:C,WolnamLogic:L}=globalThis
const clean=E.create(events,5)
assert.deepEqual(C.normalize(events,clean,undefined,0),C.blank(events),'old saves upgrade without changes')
assert.deepEqual(C.normalize(events,clean,{version:1,repaired:events.map(()=>true)},4),C.blank(events),'non-risk cannot grant repair')
const paths=6**events.length // 3 constructive choices, leave risk, recover risk, defer
let hopeful=0,dim=0
for(let route=0;route<paths;route++){
 let e=E.create(events,route),j=C.blank(events),s=L.empty(cases),code=route,restored=0,repaired=0,fractured=0
 for(let i=0;i<events.length;i++){
  const step=code%6;code=Math.floor(code/6)
  const {choices}=events[i]
  assert.ok(E.force(events,e,i))
  if(step===5){assert.ok(E.defer(e,i));assert.equal(C.condition(events,e,j,i),'deferred')}
  else{
   const selected=choices[step>=3?3:step];assert.ok(E.choose(events,e,i,selected.id))
   if(step>=3){
    assert.equal(C.condition(events,e,j,i),'fractured')
    if(step===4){assert.equal(C.repair(events,e,j,i),true);assert.equal(C.repair(events,e,j,i),false);repaired++}
    else fractured++
   }else assert.equal(C.repair(events,e,j,i),false)
  }
  j=C.normalize(events,e,JSON.parse(JSON.stringify(j)),i)
  const connected=step<3||step===4
  assert.equal(C.resolved(events,e,j,i),connected)
  for(const clue of cases[i].evidence)L.collect(cases,s,clue.id)
  const p=cases[i].puzzle,correct=p.type==='schedule'?p.correct:p.slots.map(v=>v.correct)
  const wrong=p.type==='schedule'?p.rows.flatMap(r=>r.cells).find(c=>c.id!==p.correct).id:p.slots.map((_,i)=>correct[(i+1)%correct.length])
  assert.ok(L.finish(cases,s,connected?correct:wrong,!connected))
  if(connected)restored++
  assert.ok(L.next(cases,s))
 }
 const sum=C.summary(events,e,j)
 assert.equal(sum.repaired,repaired);assert.equal(sum.fractured,fractured)
 assert.equal(sum.trust,repaired*2);assert.equal(sum.light,repaired*.09)
 const outcome=L.summary(s)
 assert.equal(outcome.restored,restored)
 assert.equal(outcome.hope,restored>=3)
 if(outcome.hope)hopeful++;else dim++
}
assert.ok(hopeful>0&&dim>0)
console.log('Continuity passed: '+paths+' routes; '+hopeful+' hopeful and '+dim+' dim endings, choice repair exactly once, saved compatibility')
