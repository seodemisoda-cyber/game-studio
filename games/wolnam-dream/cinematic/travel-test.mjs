import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const sb={console};vm.createContext(sb);vm.runInContext(readFileSync(new URL('./travel.js',import.meta.url),'utf8'),sb)
const T=sb.WolnamTravel
assert.ok(T&&T.version===7)
const run=(s,dirs,seconds,dt=1/60)=>{
 for(const d of dirs)s.setInput(d,true)
 for(let t=0;t<seconds-1e-8;t+=dt)s.update(Math.min(dt,seconds-t))
 s.clearInput();return s.getState()
}
const st=T.makeSimulation('street'),initial=st.getState()
assert.equal(initial.progress,0);assert.equal(initial.arrived,false)
assert.equal(initial.crowd.length,3)
const moved=run(st,['up'],2)
assert.ok(moved.z<initial.z-2.7);assert.ok(moved.x===initial.x);assert.ok(moved.distance<initial.distance);assert.ok(moved.travelled>2.7&&moved.travelled<3.2);assert.ok(moved.phase>=0&&moved.phase<1)
assert.ok(moved.gaitWeight>.95);assert.ok(moved.crowd[0].travelled>.5&&moved.crowd[1].travelled>.5,'animated bystanders use distance-based routes')
const stopped=st.getState();for(let i=0;i<8;i++)st.update(.2);assert.equal(st.getState().z,stopped.z);assert.ok(st.getState().gaitWeight<.01,'stopped gait eases to idle')
const wall=run(st,['left'],8)
assert.ok(wall.x>=-4.35+.29-1e-8,'wall boundary');const blocked=wall.phase;run(st,['left'],1);assert.equal(st.getState().phase,blocked)
const dst=T.makeSimulation('street')
const finish=run(dst,['up'],20)
assert.equal(finish.arrived,true);assert.equal(finish.progress,1);assert.ok(finish.distance<1.02)
const old=dst.getState();run(dst,['right'],1);assert.equal(dst.getState().x,old.x)
const c=T.makeSimulation('courtyard')
run(c,['up'],11)
const before=c.getState();assert.ok(before.z<-7)
run(c,['right'],6)
const edge=c.getState();assert.ok(edge.x<=6.1-.29+1e-8)
run(c,['down'],1)
assert.ok(c.getState().z>edge.z)
const cBlocked=T.makeSimulation('courtyard')
run(cBlocked,['up'],7.5) // approaching the tree island along the left path
run(cBlocked,['right'],5)
assert.ok(cBlocked.getState().x<=-1.8-.29+1e-8,'tree island collision')
// Both courtyard routes can bypass the tree, stall & actors via the right lane.
for(const route of ['courtyard','federation','school','archive']){
 const cGoal=T.makeSimulation(route)
 run(cGoal,['right'],6.2);run(cGoal,['up'],13.6);run(cGoal,['left'],1.2)
 assert.equal(cGoal.getState().arrived,true,route+' reachable via alternate route')
 if(route==='federation')assert.equal(cGoal.getState().destination,'모임방')
 if(route==='school')assert.equal(cGoal.getState().destination,'배움터 교실')
 if(route==='archive')assert.equal(cGoal.getState().destination,'기록방')
 assert.equal(cGoal.interact(),null,'no optional interaction after arrival')
}
// Every route's optional points are reachable using actual movement/collision,
// including the two new chapter approaches. Freeze ambient locomotion only
// for reproducible coordinates; a separate test below exercises moving people.
function go(s,x,z){
 for(const [axis,target,neg,pos] of [['x',x,'left','right'],['z',z,'up','down']]){
  if(target===null)continue;
  const start=s.getState()[axis],dir=target<start?neg:pos;
  s.setInput(dir,true);
  for(let i=0;i<600;i++){
   const v=s.getState()[axis],delta=target-v;
   if(Math.abs(delta)<.09||(dir===neg?delta>0:delta<0))break;
   s.update(.035);
  }
  s.clearInput();
  assert.ok(Math.abs(s.getState()[axis]-target)<.12,'reachable '+axis+' target '+target+' at '+s.getState()[axis]);
 }
}
const approachCases={
 street:{
  'street-student':[[-1.35,6.1]],
  'street-vendor':[[-1.35,2.5]],
  'street-jars':[[null,-6.25],[2.5,null]]
 },
 courtyard:{
  'court-student':[[null,3.45]],
  'court-tree':[[null,-3.35]],
  'court-lantern':[[null,-11.8]]
 },
 federation:{
  'federation-visitor':[[.3,.2],[3.45,-2.58]],
  'federation-tree':[[null,-3.35]],
  'federation-entrance':[[null,-9.2],[2.35,-12.1]]
 },
 school:{
  'school-student':[[null,3.45]],
  'school-tree':[[null,-3.35]],
  'school-stall':[[5.6,3.0]]
 },
 archive:{
  'archive-visitor':[[.3,.2],[3.45,-2.58]],
  'archive-tree':[[null,-3.35]],
  'archive-entrance':[[null,-9.2],[2.35,-12.1]]
 }
}
const ids=new Set
for(const [route,cases] of Object.entries(approachCases)){
 const list=T.listInteractions(route);assert.equal(list.length,3);
 for(const p of list){assert.ok(p.id&&p.label&&p.speaker&&p.text&&['talk','inspect'].includes(p.kind));assert.ok(!ids.has(p.id));ids.add(p.id);}
 for(const [id,waypoints] of Object.entries(cases)){
  const s=T.makeSimulation(route);s.setReducedMotion(true);
  assert.equal(s.interact(id),null,'no remotely triggered interaction');
  assert.equal(s.getState().nearby,null);
  for(const [x,z] of waypoints)go(s,x,z);
  const before=s.getState(),point=before.interactions.find(p=>p.id===id);
  assert.ok(point.distance<=1.65&&point.distance>=.45,'in reachable interaction range '+id+' '+point.distance);
  const result=s.interact(id);assert.equal(result.id,id);assert.equal(result.completed,true);
  assert.equal(result.text,list.find(p=>p.id===id).text);
  assert.equal(s.interact(id),null,'point can be used only once per visit');
  assert.equal(s.getState().interactions.filter(p=>p.completed).length,1);
  assert.ok(s.getState().nearby?.id!==id);
  assert.equal(s.getState().moving,false);
  const next=T.makeSimulation(route,{completedInteractions:[id,'unrelated-id',id]});
  assert.equal(next.getState().interactions.filter(p=>p.completed).length,1,'per-route completion restoration');
  assert.equal(next.interact(id),null);
 }
}
assert.equal(ids.size,15);
const talk=T.makeSimulation('street');talk.setReducedMotion(true);go(talk,-1.35,6.1);
assert.equal(talk.getState().nearby?.id,'street-student');
const student=talk.getState().crowd.find(p=>p.id==='student');
talk.setInput('up',true);const chosen=talk.interact();
assert.equal(chosen.id,'street-student');
assert.ok(Math.abs(Math.sin(talk.getState().yaw-Math.atan2(student.x-talk.getState().x,-(student.z-talk.getState().z))))<1e-8,'face the selected person');
const posBefore=talk.getState();talk.update(.2);assert.equal(talk.getState().z,posBefore.z,'interaction cleared movement');
const aTalk=T.makeSimulation('street'),oldPoint=aTalk.getState().interactions[0];aTalk.update(.2);const freshPoint=aTalk.getState().interactions[0];
assert.notEqual(oldPoint.z,freshPoint.z,'talk markers follow moving people');
const a=T.makeSimulation('street'),b=T.makeSimulation('street'),d=T.makeSimulation('street')
run(a,['up'],2);run(b,['up'],2,1/30);run(d,['up','right'],2)
assert.ok(Math.abs(a.getState().travelled-b.getState().travelled)<.0001,'frame rate independence')
assert.ok(Math.abs(a.getState().travelled-d.getState().travelled)<.0001,'normalized diagonal speed')
const ambient=T.makeSimulation('street'),orig=ambient.getState().crowd
ambient.setReducedMotion(true);for(let i=0;i<20;i++)ambient.update(.2);assert.deepEqual(ambient.getState().crowd.map(n=>[n.x,n.z]),orig.map(n=>[n.x,n.z]));assert.ok(ambient.getState().crowd.every(n=>n.weight===0))
ambient.setReducedMotion(false);let prev=ambient.getState().crowd,maxJump=0,turned=false,gesture=false
for(let i=0;i<120;i++){ambient.update(.1);const now=ambient.getState().crowd;for(let j=0;j<now.length;j++){maxJump=Math.max(maxJump,Math.hypot(now[j].x-prev[j].x,now[j].z-prev[j].z));if(Math.abs(now[j].yaw-orig[j].yaw)>1.8)turned=true;}if(now[2].phase!==orig[2].phase)gesture=true;prev=now}
assert.ok(maxJump<.095&&turned&&gesture,'continuous crowd movement, turning and gesture cycle')
// Exact stance relation: with the body translating 1.20m per cycle, a stance
// foot in the model (+Z) travels .72m relative to the body, cancelling forward movement.
for(const side of [-1,1]){
 let p0=side===1?.55:.05;const p1=p0+.025,f0=T.gaitSample(p0,side),f1=T.gaitSample(p1,side)
 assert.ok(f0.stance&&f1.stance);assert.equal(f0.lift,0);assert.equal(f1.lift,0)
 assert.ok(Math.abs(f1.z-f0.z-(p1-p0)*1.20)<1e-8,'stance is non-sliding at full gait')
}
const noGL={getContext:()=>null};assert.equal(T.create(noGL),null,'WebGL unavailable fallback signal')
const throwing={getContext:()=>{throw Error('context disabled')}};assert.equal(T.create(throwing),null)
assert.equal(T.makeSimulation('unknown').getState().route,'street')

/* Mock WebGL execution verifies shader pipeline, pose topology and compact
 * keyframe streams. Pixels require separate real GLES2 render verification. */
function fakeGL(){
 let data=[],calls={draw:0,viewport:0,deleted:0,shaderSources:[],poseMix:[],gaitWeight:[],textureUploads:0,actorTransforms:[],buffers:0,dynamicVertices:0},bound=null;
 const buffers=new Map,attributes=new Map;
 const gl={ARRAY_BUFFER:1,STATIC_DRAW:2,DYNAMIC_DRAW:3,VERTEX_SHADER:4,FRAGMENT_SHADER:5,COMPILE_STATUS:6,LINK_STATUS:7,DEPTH_TEST:8,LEQUAL:9,CULL_FACE:10,COLOR_BUFFER_BIT:16,DEPTH_BUFFER_BIT:32,FLOAT:33,TRIANGLES:34,
  createShader:()=>({}),shaderSource:(s,text)=>calls.shaderSources.push(text),compileShader(){},getShaderParameter:()=>true,deleteShader(){},createProgram:()=>({}),attachShader(){},linkProgram(){},getProgramParameter:()=>true,createBuffer:()=>{calls.buffers++;return {}},bindBuffer:(kind,b)=>bound=b,
  bufferData:(kind,v,mode)=>{assert.ok(v.length>0);buffers.set(bound,v.length);if(mode===3){assert.ok(v.every(Number.isFinite));calls.dynamicVertices=v.length/10;}if(mode===2||data.length<2)data.push({length:v.length,mode,finite:v.every(Number.isFinite)});},
  getAttribLocation:(p,k)=>k,getUniformLocation:(_,k)=>k,enable(){},depthFunc(){},disable(){},clearColor(){},viewport:()=>calls.viewport++,
  enableVertexAttribArray(){},vertexAttribPointer(k,size,kind,norm,stride,off){attributes.set(k,{buffer:bound,stride,off})},drawArrays:(_,first,count)=>{assert.ok(count>0&&count%3===0);for(const k of ['aPos','aNextPos','aRestPos']){const info=attributes.get(k);assert.ok(info&&buffers.get(info.buffer)===count*info.stride/4,k+' vertex topology mismatch')}calls.draw++;},clear(){},useProgram(){},
  uniformMatrix4fv:(loc,tr,m)=>assert.ok(m.length===16&&m.every(Number.isFinite)),uniform3fv(loc,v){if(loc==='uActor')calls.actorTransforms.push(Array.from(v));if(loc==='uIdleMotion')(calls.idle||(calls.idle=[])).push(Array.from(v))},uniform1f(loc,v){if(loc==='uPoseMix')calls.poseMix.push(v);if(loc==='uGaitWeight')calls.gaitWeight.push(v)},uniform1i(){},createTexture:()=>({}),activeTexture(){},bindTexture(){},texParameteri(){},texImage2D(){calls.textureUploads++},deleteTexture(){calls.deleted++},deleteBuffer(){calls.deleted++},deleteProgram(){calls.deleted++},isContextLost:()=>false
 }
 return {gl,calls,data}
}
const {gl,calls,data}=fakeGL();let n=0,status;
const canvas={width:800,height:450,getContext:()=>gl,getBoundingClientRect:()=>({width:800,height:450}),addEventListener(){},removeEventListener(){}}
const game=T.create(canvas,{route:'street',onArrive:()=>n++,onStatus:x=>{status=x}})
assert.ok(game&&game.resize&&game.dispose&&game.setReducedMotion)
assert.ok(calls.draw>=6&&data[0].length>10000&&data[0].finite&&data[1].finite)
game.setInput('up',true);for(let t=0;t<110;t++)game.update(.2)
assert.equal(n,1);assert.equal(status.arrived,true)
assert.ok(calls.poseMix.some(x=>x>0&&x<1),'continuous interpolation between gait poses')
assert.ok(calls.gaitWeight.some(x=>x>0&&x<1),'continuous start/stop blend')
assert.equal(calls.textureUploads,1,'safe texture fallback initialized even without Image')
assert.ok(calls.actorTransforms.some(x=>x[0]<-2&&x[1]>2)&&calls.actorTransforms.some(x=>x[0]>2&&x[1]>2),'three ambient draws')
assert.ok(data.filter(x=>x.mode===2).every(x=>x.finite),'all created pose buffers are finite')
assert.ok(calls.buffers<=2+3+24+12+8,'bounded shared cache of compact pose streams')
game.update(.2);assert.equal(n,1)
game.setReducedMotion(true);game.resize();game.dispose();let draw=calls.draw;game.update(.2);assert.equal(calls.draw,draw);assert.equal(calls.deleted,calls.buffers+2)
// Interaction through the actual renderer, its proximity-driven status callback,
// and the dynamic marker buffer. More than the destination glyph is drawn before.
const iGL=fakeGL();let iStatus=null,iReports=0;
const iCanvas={...canvas,getContext:()=>iGL.gl};
const iGame=T.create(iCanvas,{route:'street',reducedMotion:true,onStatus:s=>{iStatus=s;iReports++}});
const allMarkers=iGL.calls.dynamicVertices;
go(iGame,-1.35,6.1);
assert.equal(iStatus.nearby.id,'street-student','status delivered on newly nearby point');
let reports=iReports;
assert.equal(iGame.interact().id,'street-student');assert.ok(iReports>reports);
assert.equal(iStatus.interactions.find(p=>p.id==='street-student').completed,true);
assert.ok(iGL.calls.dynamicVertices<allMarkers,'completed point marker is removed from dynamic mesh');
iGame.dispose();assert.equal(iGame.interact(),null);
// New map variants also reach the WebGL geometry/marker rendering pipeline.
for(const route of ['school','archive']){
 const newGL=fakeGL(),g=T.create({...canvas,getContext:()=>newGL.gl},{route,reducedMotion:true});
 assert.ok(g&&newGL.calls.draw>=6&&newGL.data[0].finite&&newGL.calls.dynamicVertices>0);g.dispose();
}
console.log('Travel: 5 routes, 15 optional talk/inspect points, proximity, moving world markers, one-time and restored interactions, grounded stance, NPC walking/yield/turns/gestures, motion reduction, 3D mesh/render pipeline, collision, frame-rate independence, GPU pose blend and shared compact cache, fallback and disposal passed.')

// v0.11: turn-in pacing and independent subtle upper-body idle animation.
assert.equal(T.turnPace(0),1);assert.equal(T.turnPace(Math.PI/4),1);assert.ok(T.turnPace(Math.PI)<.15);
const reverse=T.makeSimulation('street');reverse.setInput('up',true);reverse.update(.2);reverse.setInput('up',false);reverse.setInput('down',true);const r0=reverse.getState();reverse.update(1/60);const r1=reverse.getState();assert.ok(r1.z-r0.z<.005,'first reversal step slows while yaw turns');assert.ok(r1.yaw>0&&r1.yaw<Math.PI);for(let i=0;i<40;i++)reverse.update(1/60);assert.ok(reverse.getState().yaw>3.05);
const idleA=T.idleMotion(0,0,0,false),idleB=T.idleMotion(1,0,0,false);assert.notDeepEqual(idleA,idleB);for(const x of [...idleA,...idleB])assert.ok(Math.abs(x)<.01);assert.ok(T.idleMotion(2,1,1).every(x=>Math.abs(x)===0));assert.ok(T.idleMotion(2,1,0,true).every(x=>Math.abs(x)===0));assert.ok(calls.idle.some(v=>v.some(x=>Math.abs(x)>0)));assert.ok(calls.shaderSources.some(s=>s.includes('smoothstep(.84,1.27,p.y)')));
console.log('v0.11 locomotion: sharp-turn pacing, frame-independent yaw, subtle upper-body idle shader, lower body held still, reduced motion.');

// v0.13 dynamic short steps: display phase can progress while turning with
// absolutely no root translation, and settles rather than sliding at key-up.
const pivot=T.makeSimulation('street');pivot.setInput('up',true);
for(let i=0;i<80;i++)pivot.update(1/60);
pivot.setInput('up',false);pivot.setInput('down',true);
const p0=pivot.getState();pivot.update(1/60);const p1=pivot.getState();
assert.equal(p1.x,p0.x);assert.equal(p1.z,p0.z,'root does not slide backwards before facing the new direction');
assert.notEqual(p1.posePhase,p0.posePhase,'pivot steps advance independent of root distance');
assert.equal(p1.phase,p0.phase,'root gait metric is unchanged');
for(let i=0;i<100;i++)pivot.update(1/60);
const p2=pivot.getState();assert.ok(p2.strideScale>.95&&p2.gaitWeight>.95&&p2.lean[2]<-.025);
pivot.clearInput();const stop=pivot.getState();
for(let i=0;i<90;i++)pivot.update(1/60);
const rest=pivot.getState();assert.equal(stop.x,rest.x);assert.equal(stop.z,rest.z);
assert.equal(rest.gaitWeight,0);assert.ok([.05,.55].includes(rest.posePhase));assert.ok(Math.hypot(...rest.lean)<1e-6);
assert.ok(rest.strideScale>=.33&&rest.strideScale<.35);
const fixed=T.newLocomotion(0);for(let i=0;i<120;i++)T.advanceLocomotion(fixed,1.55/60,0,1/60);
assert.ok(fixed.strideScale>.999&&fixed.gaitWeight>.999);
const short=T.newLocomotion(0);for(let i=0;i<120;i++)T.advanceLocomotion(short,.3/60,0,1/60);
assert.ok(short.strideScale<.55&&short.gaitWeight<.65);
assert.ok(calls.shaderSources.some(s=>s.includes('uStrideScale')&&s.includes('uLocomotionLean')));
console.log('v0.13 motion: short gait at acceleration, no root drift in sharp initial turn, independent pivot steps, double-support stop and subtle lean.');
