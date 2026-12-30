import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const ctx=vm.createContext({})
for(const file of ['movement.js','actors.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx)
const {WolnamWalk:W,WolnamActors:A}=ctx
const m=W.create(50,14)
for(const [x,z,dir,atlas,flip] of [[1,0,'right','hero',1],[-1,0,'left','hero',-1],[0,1,'away','hero-depth',1],[0,-1,'toward','hero-depth',1]]){
  m.x=50;m.depth=7;W.step(m,.06,x,z)
  assert.equal(m.heading,dir)
  const p=A.heroPose(m)
  assert.equal(p.atlas,atlas);assert.equal(p.flip,flip)
  const pos=A.position(p);assert.ok(pos.x>=0&&pos.x<=100&&pos.y>=0&&pos.y<=100)
}
W.stop(m);assert.equal(A.heroPose(m).frame,8)
W.face(m,0,5);assert.equal(A.heroPose(m).frame,9)
assert.equal(A.heroPose(m,'reach').frame,10)
assert.equal(A.heroPose(m,'hold').frame,11)
assert.equal(A.heroPose(m,'read').frame,7)
assert.equal(A.width('hero-depth'),.5625)
function walk(dt){const p=W.create(30);for(let n=0;n<Math.round(1/dt);n++)W.step(p,dt,1);return p}
assert.ok(Math.abs(walk(1/60).stride-walk(1/30).stride)<1e-6)
const cases=JSON.parse(fs.readFileSync('cases.ko.json','utf8'))
const story=JSON.parse(fs.readFileSync('story.ko.json','utf8'))
for(let i=0;i<cases.length;i++){
 const rs=A.create(cases[i],story[i]),r=rs.find(r=>r.route)
 assert.ok(r);const distant=W.create(r.x>50?6:94,story[i].depth)
 const initial=r.x
 for(let n=0;n<200;n++)A.tick(rs,1/60,distant)
 assert.notEqual(r.x,initial)
 assert.ok(r.x>=r.route.min&&r.x<=r.route.max)
 const before=r.x
 distant.x=r.x-2;distant.depth=r.depth
 A.tick(rs,.1,distant)
 assert.equal(r.x,before);assert.equal(r.moving,false);assert.equal(r.facing,-1);assert.ok(r.greet>0)
 assert.equal(A.residentPose(r).atlas,'npc-motion')
 distant.x=r.x>50?6:94
 for(let n=0;n<20;n++)A.tick(rs,.1,distant,{focus:r.index})
 assert.equal(r.x,before)
 for(let n=0;n<20;n++)A.tick(rs,.1,distant,{urgent:true})
 assert.equal(r.x,before)
 for(let n=0;n<20;n++)A.tick(rs,.1,distant,{reduced:true})
 assert.equal(r.x,before)
 for(let n=0;n<1200;n++){A.tick(rs,1/60,distant);assert.ok(r.x>=r.route.min&&r.x<=r.route.max)}
}
assert.equal(A.castFlip(0,50,40,1,true),-1)
assert.equal(A.castFlip(0,50,60,-1,true),1)
assert.equal(A.castFlip(0,50,60,-1,false),-1)
console.log('Actors passed: four directions, action poses, tile bounds, stride consistency, five bounded patrols, proximity/target lock, urgent/reduced motion, cast facing')
