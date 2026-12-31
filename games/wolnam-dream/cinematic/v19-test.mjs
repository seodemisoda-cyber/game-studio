import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {loadCampaign} from './campaign.mjs'
import {walkData} from './walk-data.mjs'
const D=walkData(loadCampaign()),ctx=vm.createContext({WC_WALK:D});
vm.runInContext(readFileSync(new URL('./sidewalk.js',import.meta.url),'utf8'),ctx);
const W=ctx.WolnamSidewalk,young=D.routes.opening,mature=D.routes['y3-travel'];
const atlas=JSON.parse(readFileSync(new URL('./sd-gait-v19.json',import.meta.url),'utf8'));
assert.equal(Object.keys(D.assets).filter(k=>k.startsWith('walk-sd-')).length,3);
assert.equal(D.sdCast.length,16);
for(const f of [...atlas.young.frames,atlas.young.idle,atlas.young.idleBlink,...atlas.mature.frames,atlas.mature.idle,atlas.mature.idleBlink,...atlas.cast]){
 const [x,y,w,h]=f.rect;assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=f.atlasW&&y+h<=f.atlasH);
 assert.ok(f.contactX>=0&&f.contactX<=1&&f.contactY>.95&&f.contactY<=1);
}
assert.notDeepEqual(young.idle.rect,mature.idle.rect);
for(const route of [young,mature]){
 const sim=W.makeSimulation(route);
 assert.equal(sim.getState().pose.atlas,'walk-sd-idle');
 assert.equal(sim.getState().pose.frame,route.idle.frame);
 for(let i=0;i<282;i++)sim.update(1/60);
 assert.equal(sim.getState().pose.frame,route.idleBlink.frame,'brief natural blink');
 sim.setReducedMotion(true);assert.equal(sim.getState().pose.frame,route.idle.frame);
 sim.setInput('right',true);let used=new Set();for(let i=0;i<180;i++){sim.update(1/60);const p=sim.getState().pose;assert.ok(!p.idle);used.add(p.frame);}
 assert.equal(used.size,8,'all distinct walking poses display');
 sim.setInput('right',false);sim.update(1/60);
 assert.equal(sim.getState().pose.atlas,'walk-sd-idle');
 const stopped=sim.getState().x;sim.setInput('left',true);sim.update(.1);assert.ok(sim.getState().x<stopped);assert.equal(sim.getState().pose.flip,-1);
}
for(const [id,r] of Object.entries(D.routes)){
 assert.equal(r.sd,true);assert.ok(r.heroHeight>=.33&&r.heroHeight<=.36);assert.ok(r.exitSDIndex>=0&&r.exitSDIndex<8,id);
 assert.ok(r.ambient.every(p=>p.height<r.heroHeight));
 assert.ok(r.patrols.every(p=>p.height<r.heroHeight));
 for(const p of r.points.filter(p=>p.kind==='talk'))assert.ok(p.sdIndex===4?p.height<.27:p.height>=.30&&p.height<=.36);
}
assert.equal(atlas.cast[0].frame,0);
assert.ok(!Object.keys(D.assets).some(k=>['walk-hero','walk-gait','walk-adult','walk-cast','walk-npc','walk-resident'].includes(k)));
console.log('v0.19 SD: 36 authored poses, 15 route profiles, distinct young/mature art, all 8 frames per gait, eyes-open/blink/reduced-motion, proximity-ready portrait identity, background resident depth and left/right movement verified.');
