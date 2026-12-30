import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const raw=readFileSync(new URL('./assets/hangeol.wcr',import.meta.url))
const sb={console,atob:s=>Buffer.from(s,'base64').toString('latin1'),WC_ASSETS:{hangeolRig:'data:application/octet-stream;base64,'+raw.toString('base64')}}
vm.createContext(sb);vm.runInContext(readFileSync(new URL('./travel.js',import.meta.url),'utf8'),sb)
const T=sb.WolnamTravel,rig=T.decodeRig(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength))
assert.equal(rig.jointCount,22);assert.equal(rig.frames,24)
assert.equal(rig.vertexCount,13290);assert.equal(rig.indexCount,76344)
const poses=Array.from({length:25},(_,i)=>T.skinRig(rig,i))
for(const p of poses){
 let minY=Infinity,maxY=-Infinity,maxX=0
 assert.ok(p.every(Number.isFinite))
 for(let i=0;i<p.length;i+=3){minY=Math.min(minY,p[i+1]);maxY=Math.max(maxY,p[i+1]);maxX=Math.max(maxX,Math.abs(p[i]))}
 assert.ok(minY>.014&&minY<.08&&maxY>1.6&&maxY<1.85&&maxX<.85,'plausible dimensions and contact floor')
}
assert.ok(poses[1].some((v,i)=>Math.abs(v-poses[13][i])>.2),'distinct opposite walking poses')
assert.throws(()=>T.skinRig(rig,25))
assert.throws(()=>T.decodeRig(raw.buffer.slice(raw.byteOffset,raw.byteOffset+16)))
// Capture indexed draw with data from actual packed rig (not procedural fallback).
const buffers=new Map,attributes=new Map,bindings=new Map;let indexed=0,nonindexed=0,newBuffers=0,deleted=0,interpolated=false
const gl={ARRAY_BUFFER:1,ELEMENT_ARRAY_BUFFER:2,STATIC_DRAW:3,DYNAMIC_DRAW:4,VERTEX_SHADER:5,FRAGMENT_SHADER:6,COMPILE_STATUS:7,LINK_STATUS:8,DEPTH_TEST:9,LEQUAL:10,CULL_FACE:11,COLOR_BUFFER_BIT:16,DEPTH_BUFFER_BIT:32,FLOAT:33,TRIANGLES:34,UNSIGNED_SHORT:35,
 createShader:()=>({}),shaderSource(){},compileShader(){},getShaderParameter:()=>true,deleteShader(){},createProgram:()=>({}),attachShader(){},linkProgram(){},getProgramParameter:()=>true,createBuffer:()=>({id:++newBuffers}),bindBuffer:(k,b)=>bindings.set(k,b),bufferData:(k,a)=>{assert.ok(a.every(Number.isFinite));buffers.set(bindings.get(k),a)},getAttribLocation:(_,k)=>k,getUniformLocation:(_,k)=>k,
 enable(){},depthFunc(){},disable(){},clearColor(){},viewport(){},enableVertexAttribArray(){},vertexAttribPointer(k,size,kind,norm,stride,off){attributes.set(k,{buffer:bindings.get(1),stride,off})},
 drawArrays(_,first,count){assert.equal(count%3,0);nonindexed++},
 drawElements(_,count,type,off){assert.equal(count,rig.indexCount);assert.equal(type,35);assert.equal(off,0);assert.equal(buffers.get(bindings.get(2)).length,rig.indexCount);for(const k of ['aPos','aNextPos','aRestPos']){const a=attributes.get(k);assert.equal(buffers.get(a.buffer).length,rig.vertexCount*a.stride/4,k)}indexed++},
 clear(){},useProgram(){},uniformMatrix4fv(){},uniform3fv(){},uniform1f(loc,v){if(loc==='uPoseMix'&&v>0&&v<1)interpolated=true},uniform1i(){},createTexture:()=>({}),activeTexture(){},bindTexture(){},texParameteri(){},texImage2D(){},deleteTexture(){},deleteBuffer(b){assert.ok(buffers.has(b));buffers.delete(b);deleted++},deleteProgram(){},isContextLost:()=>false}
const canvas={width:800,height:450,getContext:()=>gl,getBoundingClientRect:()=>({width:800,height:450}),addEventListener(){},removeEventListener(){}}
const game=T.create(canvas,{route:'federation'});assert.ok(game);assert.equal(indexed,1)
game.setInput('up',true);for(let i=0;i<25;i++)game.update(.1);assert.equal(indexed,26);assert.ok(nonindexed>=26*5&&interpolated)
game.dispose();assert.equal(buffers.size,0);assert.equal(newBuffers,deleted)
console.log('Original WCR1 rig: 13,290 indexed vertices, 22 joints, 25 finite poses, floor bounds, packed-file rendering path, skin interpolation & resource cleanup passed.')
