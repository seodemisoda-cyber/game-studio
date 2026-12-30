import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const sb={console};vm.createContext(sb);vm.runInContext(readFileSync(new URL('./travel.js',import.meta.url),'utf8'),sb)
const T=sb.WolnamTravel
assert.ok(T&&T.version===4)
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
for(const route of ['courtyard','federation']){
 const cGoal=T.makeSimulation(route)
 run(cGoal,['right'],6.2);run(cGoal,['up'],13.6);run(cGoal,['left'],1.2)
 assert.equal(cGoal.getState().arrived,true,route+' reachable via alternate route')
 if(route==='federation')assert.equal(cGoal.getState().destination,'모임방')
}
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
 let data=[],calls={draw:0,viewport:0,deleted:0,shaderSources:[],poseMix:[],gaitWeight:[],textureUploads:0,actorTransforms:[],buffers:0},bound=null;
 const buffers=new Map,attributes=new Map;
 const gl={ARRAY_BUFFER:1,STATIC_DRAW:2,DYNAMIC_DRAW:3,VERTEX_SHADER:4,FRAGMENT_SHADER:5,COMPILE_STATUS:6,LINK_STATUS:7,DEPTH_TEST:8,LEQUAL:9,CULL_FACE:10,COLOR_BUFFER_BIT:16,DEPTH_BUFFER_BIT:32,FLOAT:33,TRIANGLES:34,
  createShader:()=>({}),shaderSource:(s,text)=>calls.shaderSources.push(text),compileShader(){},getShaderParameter:()=>true,deleteShader(){},createProgram:()=>({}),attachShader(){},linkProgram(){},getProgramParameter:()=>true,createBuffer:()=>{calls.buffers++;return {}},bindBuffer:(kind,b)=>bound=b,
  bufferData:(kind,v,mode)=>{assert.ok(v.length>0);buffers.set(bound,v.length);if(mode===2||data.length<2)data.push({length:v.length,mode,finite:v.every(Number.isFinite)});},
  getAttribLocation:(p,k)=>k,getUniformLocation:(_,k)=>k,enable(){},depthFunc(){},disable(){},clearColor(){},viewport:()=>calls.viewport++,
  enableVertexAttribArray(){},vertexAttribPointer(k,size,kind,norm,stride,off){attributes.set(k,{buffer:bound,stride,off})},drawArrays:(_,first,count)=>{assert.ok(count>0&&count%3===0);for(const k of ['aPos','aNextPos','aRestPos']){const info=attributes.get(k);assert.ok(info&&buffers.get(info.buffer)===count*info.stride/4,k+' vertex topology mismatch')}calls.draw++;},clear(){},useProgram(){},
  uniformMatrix4fv:(loc,tr,m)=>assert.ok(m.length===16&&m.every(Number.isFinite)),uniform3fv(loc,v){if(loc==='uActor')calls.actorTransforms.push(Array.from(v))},uniform1f(loc,v){if(loc==='uPoseMix')calls.poseMix.push(v);if(loc==='uGaitWeight')calls.gaitWeight.push(v)},uniform1i(){},createTexture:()=>({}),activeTexture(){},bindTexture(){},texParameteri(){},texImage2D(){calls.textureUploads++},deleteTexture(){calls.deleted++},deleteBuffer(){calls.deleted++},deleteProgram(){calls.deleted++},isContextLost:()=>false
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
console.log('Travel: 3 routes, grounded stance, NPC walking/yield/turns/gestures, motion reduction, 3D mesh/render pipeline, collision, frame-rate independence, GPU pose blend and shared compact cache, fallback and disposal passed.')
