import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const ctx=vm.createContext({WOLNAM_ARCHIVE:{gait:JSON.parse(fs.readFileSync("gait.json","utf8"))}})
for(const file of ['movement.js','gait.js','actors.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx)
const {WolnamWalk:W,WolnamActors:A,WolnamGait:G}=ctx
const m=W.create(50,14)
for(const [x,z,dir,atlas,flip] of [[1,0,'right','hero-gait',1],[-1,0,'left','hero-gait',-1],[0,1,'away','hero-gait-depth',1],[0,-1,'toward','hero-gait-depth',1]]){
  m.x=50;m.depth=7;W.step(m,.06,x,z)
  assert.equal(m.heading,dir)
  const p=A.heroPose(m)
  assert.equal(p.atlas,atlas);assert.equal(p.flip,flip)
  const pos=A.position(p);assert.ok(pos.x>=0&&pos.x<=100&&pos.y>=0&&pos.y<=100)
}
const walker=W.create(50);walker.moving=true
const gait=G.create(48)
for(const [heading,count,first] of [['right',16,0],['left',16,0],['toward',8,0],['away',8,8]]){
 walker.heading=heading
 walker.facing=heading==='left'?-1:1
 const frames=new Set()
 for(let n=0;n<count;n++){
   gait.phase=(n+.25)/count
   const p=A.heroPose(walker,null,false,gait)
   assert.ok(p.frame>=first&&p.frame<first+count);assert.ok(Math.abs(p.dx)<=6&&Math.abs(p.dy)<=8)
   frames.add(p.frame)
 }
 assert.equal(frames.size,count)
 const reduced=A.heroPose(walker,null,true,gait).frame
 gait.phase=.88;assert.equal(A.heroPose(walker,null,true,gait).frame,reduced)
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
 assert.ok(r)
 for(const a of cases[i].ambient){
   const z=W.clampDepth(a.bottom-cases[i].floor,story[i].depth)
   const hero=cases[i].heroSize*W.scale(z,story[i].depth,story[i].perspective)
   assert.ok(a.size/hero>.73&&a.size/hero<1.36,'resident height must be plausible relative to projected hero')
 }
 for(const e of cases[i].evidence.filter(e=>e.kind==='person')){
   const hero=cases[i].heroSize*W.scale(e.bottom-cases[i].floor,story[i].depth,story[i].perspective)
   assert.ok(e.size>hero,'adult cast must be taller than young protagonist at same depth')
 }
 const distant=W.create(r.x>50?6:94,story[i].depth,story[i].perspective)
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
 const prev=r.x;A.tick(rs,.1,distant,{urgent:true,attention:{x:r.x-6}});assert.equal(r.x,prev);assert.equal(r.facing,-1)
 for(let n=0;n<1200;n++)A.tick(rs,1/60,distant,{settle:true})
 assert.ok(Math.abs(r.x-(r.route.min+r.route.max)/2)<.07)
 assert.equal(r.moving,false)
}
assert.equal(A.castFlip(0,50,40,1,true),-1)
assert.equal(A.castFlip(0,50,60,-1,true),1)
assert.equal(A.castFlip(0,50,60,-1,false),-1)
// Repeated cycles must take the same world distance, including diagonal and deep paths.
function cadence(dt,depth=0,axis=1,z=0){const p=W.create(40,14,1.15);p.depth=depth;const g=G.create(48),steps=[];for(let n=0;n<Math.round(1/dt);n++){W.step(p,dt,axis,z);if(G.advance(g,p))steps.push(p.stride)}return {p,g,steps}}
const near=cadence(1/60),far=cadence(1/60,14),slow=cadence(1/30),diagonal=cadence(1/60,4,1,1),depth=cadence(1/60,0,0,1)
for(const sample of [far,slow,diagonal,depth]){assert.ok(Math.abs(sample.p.stride-near.p.stride)<.08);assert.equal(sample.steps.length,near.steps.length);assert.ok(Math.abs(sample.g.phase-near.g.phase)<.01)}
const block=W.create(W.MAX),b=G.create(48);for(let n=0;n<60;n++){W.step(block,1/60,1);assert.equal(G.advance(b,block),0)}
const p=W.create(30),g=G.create(48);W.step(p,.05,1);G.advance(g,p);const phase=g.phase;W.stop(p);for(let n=0;n<10;n++)assert.equal(G.advance(g,p),0);assert.equal(g.phase,phase)
for(const c of Object.values(ctx.WOLNAM_ARCHIVE.gait)){for(const f of c.frames){assert.ok(Math.abs(f.ground+f.dy/100-.966)<.001);assert.ok(Math.abs(f.hip+f.dx/100-.5)<.001)}}
console.log('Gait passed: 16 side + 8 forward + 8 back, calibrated sole/hip, distance-matched cadence across depth/fps, planted stop and blocked movement')
console.log('Actors passed: four directions, action poses, tile bounds, stride consistency, five bounded patrols, proximity/target lock, urgent/reduced motion, cast facing')
