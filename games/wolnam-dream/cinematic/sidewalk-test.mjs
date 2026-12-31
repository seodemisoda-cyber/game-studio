import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {loadCampaign} from './campaign.mjs'
import {walkData} from './walk-data.mjs'
const D=walkData(loadCampaign()),r=vm.createContext({WC_WALK:D})
vm.runInContext(readFileSync(new URL('./sidewalk.js',import.meta.url),'utf8'),r)
const W=r.WolnamSidewalk,frames=D.frames
assert.equal(Object.keys(D.routes).length,15);assert.equal(new Set(frames.map(f=>f.frame)).size,8)
for(const f of frames){const [x,y,w,h]=f.rect;assert.ok(x>=0&&y>=0&&x+w<=f.atlasW&&y+h<=f.atlasH)}
let total=0;const unique=new Set()
for(const [id,route] of Object.entries(D.routes)){
 assert.equal(route.gaitAsset,'walk-sd-hero');assert.equal(route.frames.length,8);assert.ok(route.frames.every(f=>route.chapter>=3?f.frame>=8:f.frame<8));assert.ok(route.points.filter(p=>p.kind==='talk').every(p=>p.sdIndex>=0&&p.sdIndex<8));
 const a=W.makeSimulation(route),start=a.getState()
 assert.equal(start.x,route.start);assert.equal(start.pose.idle,true);if(route.points[0]&&Math.abs(route.points[0].x-route.start)>5.2)assert.equal(a.interact(route.points[0].id),null)
 a.setInput('left',true);for(let i=0;i<400;i++)a.update(1/60);assert.equal(a.getState().x,3);a.clearInput()
 a.setInput('right',true);a.setInput('left',true);a.update(.1);assert.equal(a.getState().x,3);a.clearInput()
 for(const p of route.points){
  const n=W.makeSimulation(route),advance=Math.abs(p.x-route.start)/(38/route.world)
  n.setInput(p.x>=route.start?'right':'left',true);for(let i=0;i<Math.round(advance*60);i++)n.update(1/60);n.clearInput()
  assert.equal(n.getState().nearby?.id,p.id);assert.equal(n.interact('fake'),null);assert.equal(n.interact(p.id).id,p.id)
  assert.equal(n.getState().pose.idle,true);const same=n.getState().x;n.mark(p.id);assert.notEqual(n.getState().nearby?.id,p.id);assert.equal(n.getState().x,same)
  const restored=W.makeSimulation(route,{completed:[p.id]});restored.setInput('right',true);for(let i=0;i<Math.round(advance*60);i++)restored.update(1/60);assert.notEqual(restored.getState().nearby?.id,p.id)
  assert.ok(!unique.has(p.id));unique.add(p.id);total++
 }
 let reference,seen=new Set()
 for(const fps of [30,60,120]){
  const n=W.makeSimulation(route);n.setInput('right',true)
  for(let i=0;i<2*fps;i++){n.update(1/fps);seen.add(n.getState().pose.frame)}
  const v=n.getState();if(!reference)reference=v;else{assert.ok(Math.abs(v.x-reference.x)<1e-8);assert.ok(Math.abs(v.phase-reference.phase)<1e-8)}
  assert.ok(v.camera>=0);n.setInput('right',false);n.update(1/fps);const stopped=n.getState().x;for(let i=0;i<20;i++)n.update(1/fps);assert.equal(n.getState().x,stopped);assert.equal(n.getState().pose.idle,true)
  n.setInput('right',true);for(let i=0;i<20*fps;i++)n.update(1/fps);assert.equal(n.getState().arrived,false);assert.equal(n.getState().x,route.end);assert.equal(n.interact("exit").id,"exit");assert.equal(n.getState().arrived,true);assert.equal(n.interact(),null)
 }
 assert.ok(seen.size>=7,id+' uses most of the authored art frames')
}
assert.equal(total,32)
console.log('15 level simulations, 32 optional interactions, 8 authored walking frames per age, movement/camera/phase at 30/60/120Hz, proximity/restore and exit bounds passed.')
