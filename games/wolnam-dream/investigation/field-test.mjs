import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import './field.js'
import './movement.js'
const F=globalThis.WolnamField,W=globalThis.WolnamWalk
const story=JSON.parse(readFileSync(new URL('story.ko.json',import.meta.url),'utf8'))
const copy=v=>JSON.parse(JSON.stringify(v))
for(const c of story){
 const def=c.field,s=F.create();s.started=true
 let active=()=>F.targets(def,s,c.depth).filter(t=>!t.inactive)
 assert.equal(F.complete(s),false)
 const old=F.normalize({started:true,items:[2,0,2,4],elapsed:10},def)
 assert.deepEqual(old.items,[2,0]);assert.equal(old.carrying,null)
 if(def.mode==='wind'){
   const initial=active().map(e=>e.x);for(let n=0;n<60;n++)F.clock(s,1/60)
   assert.notDeepEqual(active().map(e=>e.x),initial)
   for(let t=0;t<400;t++){
     F.clock(s,.1);for(const e of active()){assert.ok(e.x>=8&&e.x<=92);assert.ok(e.depth>=0&&e.depth<=c.depth)}
   }
   const frozen=F.targets(def,s,c.depth,true);F.clock(s,.1);assert.deepEqual(F.targets(def,s,c.depth,true),frozen)
 }
 if(def.mode==='blackout'||def.mode==='threads'){
   assert.equal(active().length,1)
   for(const id of def.order){
     const t=F.targets(def,s,c.depth).find(x=>x.item===id)
     assert.equal(t.inactive,false)
     const locked=F.targets(def,s,c.depth).find(x=>x.display==='locked')
     if(locked)assert.equal(F.act(def,s,locked),null)
     assert.ok(F.act(def,s,t))
     assert.ok(F.targets(def,s,c.depth).find(x=>x.item===id).show)
     assert.equal(F.normalize(copy(s),def).items.length,s.items.length)
   }
 }else if(def.mode==='rain'){
   let resumed=s
   for(let id=0;id<3;id++){
     let t=F.targets(def,resumed,c.depth).find(x=>x.item===id)
     assert.equal(F.act(def,resumed,t).type,'carry')
     assert.equal(resumed.items.length,id)
     resumed=F.normalize(copy(resumed),def);assert.equal(resumed.carrying,id)
     const options=F.targets(def,resumed,c.depth).filter(x=>!x.inactive);assert.equal(options.length,1);assert.equal(options[0].item,3)
     assert.equal(F.act(def,resumed,options[0]).type,'deliver')
     assert.equal(resumed.items.length,id+1)
   }
   Object.assign(s,resumed)
 }else if(def.mode==='ink'){
   for(let id=0;id<3;id++){
     const t=active().find(x=>x.item===id)
     assert.equal(F.act(def,s,t).type,'scan')
     for(let n=0;n<10;n++)assert.equal(F.stepScan(def,s,1/60,true),null)
     assert.ok(F.ratio(s)>0)
     assert.equal(F.stepScan(def,s,1/30,false).type,'cancel');assert.equal(s.items.length,id)
     F.act(def,s,t)
     const reload=F.normalize(copy(s),def);assert.equal(reload.scan,null);assert.equal(reload.items.length,id)
     let result=null
     for(let n=0;n<100&&!result;n++)result=F.stepScan(def,s,1/60,true)
     assert.equal(result.type,'restore');assert.equal(s.items.length,id+1)
   }
 }else{
   for(const t of active())assert.equal(F.act(def,s,t).type,'catch')
 }
 assert.ok(F.complete(s));assert.equal(F.act(def,s,active()[0]),null)
 assert.equal(typeof s.pace,'boolean');assert.deepEqual(F.normalize(copy(s),def),s)
}
for(const fps of [30,60,120]){
 const c=story[0],s=F.create(),m=W.create(10,c.depth);s.started=true
 for(let id=0;id<3;id++){
   let reached=false
   for(let n=0;n<fps*24;n++){
     F.clock(s,1/fps)
     const e=F.targets(c.field,s,c.depth)[id]
     W.go(m,e.x,e.depth);W.step(m,1/fps)
     if(W.isNear(m,e)){F.act(c.field,s,e);reached=true;break}
   }
   assert.ok(reached,'automatic approach should catch at '+fps+'fps')
 }
 assert.ok(F.complete(s))
}
console.log('Field rules passed: deterministic drift/reduced motion, frame rates, ordered objectives, carrying + save/reload, stationary scan/cancel, relay, optional pace, v0.7 migration')
