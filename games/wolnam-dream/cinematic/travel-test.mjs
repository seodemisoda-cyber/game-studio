import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const sb={console};vm.createContext(sb);vm.runInContext(readFileSync(new URL('./travel.js',import.meta.url),'utf8'),sb)
const T=sb.WolnamTravel
assert.ok(T&&T.version===2)
const run=(s,dirs,seconds,dt=1/60)=>{
 for(const d of dirs)s.setInput(d,true)
 for(let t=0;t<seconds-1e-8;t+=dt)s.update(Math.min(dt,seconds-t))
 s.clearInput();return s.getState()
}
const st=T.makeSimulation('street'),initial=st.getState()
assert.equal(initial.progress,0);assert.equal(initial.arrived,false)
const moved=run(st,['up'],2)
assert.ok(moved.z<initial.z-4);assert.ok(moved.x===initial.x);assert.ok(moved.distance<initial.distance);assert.ok(moved.travelled>4);assert.ok(moved.phase>=0&&moved.phase<1)
const stopped=st.getState();st.update(2);assert.equal(st.getState().z,stopped.z)
const wall=run(st,['left'],8)
assert.ok(wall.x>=-4.35+.29-1e-8,'wall boundary');const blocked=wall.phase;run(st,['left'],1);assert.equal(st.getState().phase,blocked)
const dst=T.makeSimulation('street')
const finish=run(dst,['up'],20)
assert.equal(finish.arrived,true);assert.equal(finish.progress,1);assert.ok(finish.distance<1.02)
const old=dst.getState();run(dst,['right'],1);assert.equal(dst.getState().x,old.x)
const c=T.makeSimulation('courtyard')
run(c,['up'],7)
const before=c.getState();assert.ok(before.z<-7)
run(c,['right'],5)
const edge=c.getState();assert.ok(edge.x<6.1-.29+1e-8)
run(c,['down'],1)
assert.ok(c.getState().z>edge.z)
const cBlocked=T.makeSimulation('courtyard')
run(cBlocked,['up'],4.7) // approaching the tree island along the left path
run(cBlocked,['right'],4)
assert.ok(cBlocked.getState().x<=-1.8-.29+1e-8,'tree island collision')
// Walk around the tree island via the right side of the courtyard.
const cGoal=T.makeSimulation('courtyard')
run(cGoal,['right'],3.6)
run(cGoal,['up'],8.45)
 run(cGoal,['left'],1);assert.equal(cGoal.getState().arrived,true,'courtyard reachable via alternate route')
const a=T.makeSimulation('street'),b=T.makeSimulation('street'),d=T.makeSimulation('street')
run(a,['up'],2);run(b,['up'],2,1/30);run(d,['up','right'],2)
assert.ok(Math.abs(a.getState().travelled-b.getState().travelled)<.0001,'frame rate independence')
assert.ok(Math.abs(a.getState().travelled-d.getState().travelled)<.0001,'normalized diagonal speed')
const noGL={getContext:()=>null};assert.equal(T.create(noGL),null,'WebGL unavailable fallback signal')
const throwing={getContext:()=>{throw Error('context disabled')}};assert.equal(T.create(throwing),null)
assert.equal(T.makeSimulation('unknown').getState().route,'street')

/* Mock WebGL execution verifies shader pipeline calls, real nonempty geometry data,
 * route arrival callback only once, resize and disposal. Does not verify pixels. */
function fakeGL(){
 let data=[],calls={draw:0,viewport:0,deleted:0,shaderSources:[],poseMix:[],textureUploads:0}
 const gl={ARRAY_BUFFER:1,STATIC_DRAW:2,DYNAMIC_DRAW:3,VERTEX_SHADER:4,FRAGMENT_SHADER:5,COMPILE_STATUS:6,LINK_STATUS:7,DEPTH_TEST:8,LEQUAL:9,CULL_FACE:10,COLOR_BUFFER_BIT:16,DEPTH_BUFFER_BIT:32,FLOAT:33,TRIANGLES:34,
  createShader:()=>({}),shaderSource:(s,text)=>calls.shaderSources.push(text),compileShader(){},getShaderParameter:()=>true,deleteShader(){},createProgram:()=>({}),attachShader(){},linkProgram(){},getProgramParameter:()=>true,createBuffer:()=>({}),bindBuffer(){},
  bufferData:(kind,v,mode)=>{assert.ok(v.length>0&&v.length%10===0);if(mode===2||data.length<2)data.push({length:v.length,mode,finite:v.every(Number.isFinite)});},
  getAttribLocation:(p,k)=>['aPos','aColor','aNormal','aMaterial','aNextPos'].indexOf(k),getUniformLocation:(_,k)=>k,enable(){},depthFunc(){},disable(){},clearColor(){},viewport:()=>calls.viewport++,
  enableVertexAttribArray(){},vertexAttribPointer(){},drawArrays:(_,first,count)=>{assert.ok(count>0&&count%3===0);calls.draw++;},clear(){},useProgram(){},
  uniformMatrix4fv:(loc,tr,m)=>assert.ok(m.length===16&&m.every(Number.isFinite)),uniform3fv(){},uniform1f(loc,v){if(loc==='uPoseMix')calls.poseMix.push(v)},uniform1i(){},createTexture:()=>({}),activeTexture(){},bindTexture(){},texParameteri(){},texImage2D(){calls.textureUploads++},deleteTexture(){calls.deleted++},deleteBuffer(){calls.deleted++},deleteProgram(){calls.deleted++},isContextLost:()=>false
 }
 return {gl,calls,data}
}
const {gl,calls,data}=fakeGL();let n=0,status;
const canvas={width:800,height:450,getContext:()=>gl,getBoundingClientRect:()=>({width:800,height:450}),addEventListener(){},removeEventListener(){}}
const game=T.create(canvas,{route:'street',onArrive:()=>n++,onStatus:x=>{status=x}})
assert.ok(game&&game.resize&&game.dispose&&game.setReducedMotion)
assert.ok(calls.draw>=2&&data[0].length>10000&&data[0].finite&&data[1].finite)
game.setInput('up',true);for(let t=0;t<80;t++)game.update(.2)
assert.equal(n,1);assert.equal(status.arrived,true)
assert.ok(calls.poseMix.some(x=>x>0&&x<1),'continuous interpolation between gait poses')
assert.equal(calls.textureUploads,1,'safe texture fallback initialized even without Image')
const actorFrames=data.filter(x=>x.mode===2&&x.length!==data[0].length);
assert.ok(actorFrames.length>=12&&actorFrames.length<=25);
assert.ok(actorFrames.every(x=>x.length===actorFrames[0].length&&x.finite),'matching vertex topology across gait keyframes')
game.update(.2);assert.equal(n,1)
game.setReducedMotion(true);game.resize();game.dispose();let draw=calls.draw;game.update(.2);assert.equal(calls.draw,draw);assert.ok(calls.deleted>=5&&calls.deleted<=29)
console.log('Travel: true 3D mesh/render pipeline mock, 2 walkable routes, collision, normalized diagonal speed, frame-rate independence, distance-driven phase, goal/status once, WebGL fallback, resize and disposal passed.')
