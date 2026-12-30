import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import './events.js'
import './movement.js'

const E=globalThis.WolnamEvents,W=globalThis.WolnamWalk
const read=file=>JSON.parse(readFileSync(new URL(file,import.meta.url),'utf8'))
const events=read('events.ko.json'),cases=read('cases.ko.json')
const saved=s=>JSON.parse(JSON.stringify(s))
const frame={active:true,found:1,dt:1/60,distance:W.SPEED/60}
const tick=(s,i,extra={})=>E.step(events,s,i,{...frame,...extra})
const summary=s=>E.summary(events,s)

assert.deepEqual(events.map(e=>e.id),cases.map(c=>c.id))
assert.deepEqual(events.map(e=>e.effect),['wind','blackout','rain','ink','threads'])
for(const e of events){
  assert.ok(e.label.includes('창작')&&e.notice&&e.title&&e.status&&e.text)
  assert.equal(e.choices.length,4)
  assert.equal(e.choices.filter(o=>o.risk===true).length,1)
  assert.equal(new Set(e.choices.map(o=>o.id)).size,e.choices.length)
  assert.equal(e.choices.filter(o=>o.safe).length,1)
  assert.ok(e.choices.some(o=>o.light>0&&o.trust===2))
  assert.ok(e.choices.some(o=>o.light>0&&o.trust===0))
  for(const o of e.choices){
    assert.ok(o.id&&o.label&&o.text&&o.result&&o.reply)
    assert.ok(typeof o.safe==='boolean'&&Number.isFinite(o.light)&&Number.isInteger(o.trust))
    if(o.risk)assert.ok(o.light<0&&o.trust<0&&!o.safe)
    else assert.ok(o.light>0&&o.trust>=0)
  }
}

// Use real walking distances for the same journey across frame rates and save boundaries.
function trigger(seed,i,fps,reload){
  let s=E.create(events,seed)
  const m=W.create(cases[i].hero)
  for(let n=0;n<2*fps;n++){
    if(reload&&n===Math.floor(fps/4))s=saved(s)
    const start=m.distance
    W.step(m,1/fps,1)
    const e=tick(s,i,{dt:1/fps,distance:m.distance-start})
    if(e){
      assert.equal(e,events[i])
      assert.ok(E.validate(events,s,i))
      return (n+1)/fps
    }
  }
  assert.fail('The encounter did not appear after walking')
}
for(let i=0;i<events.length;i++){
  const times=new Set()
  for(let seed=0;seed<20;seed++){
    const time=trigger(seed,i,60,false)
    assert.equal(trigger(seed,i,60,true),time)
    assert.ok(Math.abs(time-trigger(seed,i,30,false))<.04)
    times.add(time)
  }
  assert.ok(times.size>=5,'The seed should vary the encounter time')
}

// Readers can pause at any point with no automatic choice or penalty.
let state=E.create(events,0xffffffff)
const initial=saved(state)
for(let n=0;n<100;n++){
  assert.equal(tick(state,0,{found:0}),null)
  assert.equal(tick(state,0,{active:false,found:3,dt:600,distance:30}),null)
}
assert.deepEqual(state,initial)
assert.equal(E.resume(events,state,0),null)
assert.equal(E.choose(events,state,0,events[0].choices[0].id),null)
assert.equal(tick(state,0,{dt:120,distance:0}),null)
assert.equal(state.chapters[0].elapsed,.1)
assert.equal(tick(state,0,{found:2,distance:0}),events[0])
state=saved(state)
assert.equal(E.resume(events,state,0),events[0])
assert.equal(E.force(events,state,1),null)
assert.equal(E.choose(events,state,0,'unknown'),null)
assert.equal(E.defer(state,0),true)
assert.equal(E.defer(state,0),false)
const deferred=saved(state)
for(let n=0;n<500;n++)assert.equal(tick(state,0,{found:3}),null)
assert.equal(E.force(events,state,0),null)
assert.equal(E.choose(events,state,0,events[0].choices[0].id),null)
assert.deepEqual(state,deferred)
assert.deepEqual(summary(state),{light:0,trust:0,done:0})
assert.ok(E.validate(events,state,1),'Deferred encounters never block chapter progression')
assert.equal(E.resume(events,state,0),events[0])
assert.ok(E.validate(events,state,0))
assert.equal(E.validate(events,state,1),false)

// Check every outcome, including repeated clicks and reloading after each choice.
const routes=events.reduce((n,e)=>n*e.choices.length,1)
for(let route=0;route<routes;route++){
  let s=E.create(events,route),code=route,trust=0,points=0
  for(const [i,e] of events.entries()){
    const choice=e.choices[code%e.choices.length]
    code=Math.floor(code/e.choices.length)
    assert.equal(E.force(events,s,i),e)
    assert.ok(E.defer(s,i))
    s=saved(s)
    assert.equal(E.resume(events,s,i),e)
    assert.equal(E.choose(events,s,i,choice.id),choice)
    s=saved(s)
    assert.ok(E.validate(events,s,i))
    trust+=choice.trust
    points+=Math.round(choice.light*100)
    assert.equal(E.choose(events,s,i,e.choices[0].id),null)
    assert.equal(E.resume(events,s,i),null)
    assert.equal(E.force(events,s,i),null)
    assert.equal(tick(s,i,{found:3}),null)
    assert.deepEqual(summary(s),{light:points/100,trust,done:i+1})
  }
}

for(const malformed of [null,{},undefined,{...initial,version:2},{...initial,chapters:{}},
  {...initial,chapters:initial.chapters.slice(1)},{...initial,seed:-1},{...initial,seed:2**32}]){
  assert.equal(E.validate(events,malformed),false)
}
for(const change of [{id:'other'},{phase:'other'},{choice:'echo'},{phase:'resolved'},
  {phase:'resolved',choice:'imprint'},{elapsed:NaN},{distance:Infinity},{elapsed:2},{distance:-1}]){
  const s=saved(initial)
  Object.assign(s.chapters[0],change)
  assert.equal(E.validate(events,s),false)
}
const future=saved(initial)
future.chapters[2].distance=1
assert.equal(E.validate(events,future,1),false)
const duplicated=saved(state)
duplicated.chapters[1].phase='pending'
assert.equal(E.validate(events,duplicated),false)
console.log('Encounters passed: '+events.length+' scenes, '+routes+' outcomes, seeded timing, modal freeze, deferral, save and replay guards')
