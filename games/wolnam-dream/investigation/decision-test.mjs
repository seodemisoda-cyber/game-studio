import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import './decision.js'
import './movement.js'
import './events.js'
import './field.js'

const D=globalThis.WolnamDecision,W=globalThis.WolnamWalk,E=globalThis.WolnamEvents,F=globalThis.WolnamField
const read=file=>JSON.parse(readFileSync(new URL(file,import.meta.url),'utf8'))
const events=read('events.ko.json'),stories=read('story.ko.json'),event=events[0]
const targets=D.targets(event,stories[0].depth)
assert.deepEqual([...new Set(targets.map(t=>t.id))].sort(),event.choices.map(c=>c.id).sort())
assert.equal(targets.filter(t=>t.risk).length,1)
assert.ok(targets.every(t=>t.x>W.MIN&&t.x<W.MAX&&t.depth>=0&&t.depth<=stories[0].depth&&t.label&&t.name))
for(const other of events.slice(1))assert.equal(D.targets(other,10).length,0)
for(const target of targets){
  const s=E.create(events,123),f=F.create()
  E.force(events,s,0)
  const entry=s.chapters[0]
  assert.equal(D.active(event,entry,f,null),false)
  f.started=true;f.items=[2,0,1]
  assert.equal(D.active(event,entry,f,null),true)
  assert.equal(D.active(event,entry,f,{}),false)
  E.defer(s,0);assert.equal(D.active(event,entry,f,null),false)
  E.resume(events,s,0)
  // Resolve through real movement and the normal proximity gate, reachable
  // from each edge and at both front/back of the corridor.
  for(const x of [W.MIN,W.MAX])for(const depth of [0,stories[0].depth]){
    const m=W.create(x,stories[0].depth,stories[0].perspective);m.depth=depth
    if(!W.approach(m,[target],0)){
      let arrival=null
      for(let i=0;i<1800&&arrival===null;i++)arrival=W.step(m,1/60)
      assert.equal(arrival,0)
    }
    assert.ok(W.isNear(m,target))
  }
  const loaded=JSON.parse(JSON.stringify({events:s,field:f}))
  assert.equal(D.active(event,loaded.events.chapters[0],loaded.field,null),true)
  assert.equal(E.choose(events,loaded.events,0,target.id)?.id,target.id)
  assert.equal(D.active(event,loaded.events.chapters[0],loaded.field,null),false)
  assert.equal(E.choose(events,loaded.events,0,target.id),null)
}
console.log('Decision fork passed: four original world destinations, reachable from both scene edges/depths, pending/deferred/reload, existing choice consequences and repeat guard')
