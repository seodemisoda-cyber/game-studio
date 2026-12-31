import assert from 'node:assert/strict'
import {loadCampaign} from './campaign.mjs'
import './engine.js'
const E=globalThis.WolnamCinema,ep=loadCampaign({revision:17}),prior=loadCampaign({revision:9}),clone=s=>JSON.parse(JSON.stringify(s));
assert.ok(E.validateEpisode(ep));assert.equal(Object.keys(ep.nodes).length,356);assert.equal(ep.sidequests.length,10);assert.equal(ep.endings.length,8);assert.equal(Object.keys(ep.facts).length,27)
for(let ch=1;ch<=5;ch++){assert.equal(ep.sidequests.filter(q=>ep.nodes[q.anchor].chapter===ch).length,2);assert.equal(Object.keys(ep.nodes).filter(id=>id.startsWith('v13-bridge-'+ch+'-')).length,3)}
const near=[2,0,0,2,2,1,2,1,1,1,1,0,1,0,1,2,2,1,2,0,2,1];
function play(e,indices=near,side=()=>null,stop=()=>false){
 let s=E.create(e),i=0;const states=[];
 while(!s.finished&&!stop(s)){
  for(const q of E.sideAt(e,s.node)){const option=side(q,i,s);if(option!==null)assert.ok(E.chooseSide(e,s,q.id,option,s.node))}
  const n=e.nodes[s.node],c=n.choice||n.action;
  assert.ok(c?E.choose(e,s,c.options[indices[i++]??0].id):E.advance(e,s));states.push(clone(s));
 }
 return {s,states};
}
const skipped=play(ep).s,old=play(prior).s;
assert.equal(skipped.node,old.node);assert.equal(skipped.node,'y5-end-middle');assert.deepEqual(skipped.history,old.history);assert.deepEqual(skipped.stats,old.stats);assert.equal(E.sideBonus(ep,skipped),0);
const all=play(ep,near,q=>q.options[0].id).s;
assert.equal(E.sideBonus(ep,all),20);assert.equal(all.node,'y5-end-hope');assert.deepEqual(all.stats,skipped.stats);assert.deepEqual(all.history,skipped.history);
assert.ok(E.validateState(ep,all));assert.ok(E.validateState(ep,skipped));assert.equal(E.sideResults(ep,all).length,10);
const partial=n=>{const ids=ep.sidequests.slice(0,n).map(q=>q.id);return play(ep,near,q=>ids.includes(q.id)?q.options[0].id:null).s};
const bonus6=partial(3),bonus8=partial(4);assert.equal(E.sideBonus(ep,bonus6),6);assert.equal(bonus6.node,skipped.node);assert.equal(E.sideBonus(ep,bonus8),8);assert.equal(bonus8.node,all.node);
const zero=play(ep,near,q=>q.options[2].id).s;assert.equal(zero.node,skipped.node);assert.equal(E.sideResults(ep,zero).length,10);assert.equal(E.sideBonus(ep,zero),0);assert.ok(E.validateState(ep,zero));
for(const q of ep.sidequests){
 const s=play(ep,near,()=>null,s=>s.node===q.anchor).s;
 assert.ok(E.validateState(ep,s));assert.equal(E.chooseSide(ep,s,q.id,'invalid'),false);
 const other=ep.sidequests.find(p=>p.anchor!==q.anchor);
 assert.equal(E.chooseSide(ep,s,other.id,other.options[0].id),false,'unvisited side encounter blocked');
 for(const o of q.options){
  const a=clone(s);assert.ok(E.chooseSide(ep,a,q.id,o.id));assert.equal(E.chooseSide(ep,a,q.id,o.id),false);
  assert.equal(E.sideBonus(ep,a),o.points);assert.equal(E.sideResults(ep,a).at(-1).outcome.id,o.id);assert.ok(E.validateState(ep,a));
  const before=clone(a);assert.equal(E.chooseSide(ep,a,q.id,q.options[0].id),false);assert.deepEqual(a,before);
 }
}
for(const t of [clone(all),clone(all),clone(all)]){
 if(t.sidequests['child-letter']==='read')t.sidequests['child-letter']='invalid';
 assert.ok(!E.validateState(ep,t));
}
const future=play(ep,near,()=>null,s=>s.node==='errand').s;future.sidequests={'archive-box':'return'};assert.ok(!E.validateState(ep,future));
const fake=clone(skipped);fake.sideBonus=999;assert.equal(E.sideBonus(ep,fake),0);
const rewind=E.rewindChoice(ep,all,'ym-minu-choice');assert.ok(rewind&&E.validateState(ep,rewind));assert.equal(E.sideResults(ep,rewind).length,3);assert.equal(E.sideBonus(ep,rewind),6);assert.ok(!Object.hasOwn(rewind.sidequests,'archive-tea'));
let migrations=0;const priorRoute=play(prior);
for(const s of priorRoute.states.filter((s,i)=>i%3===0).concat(priorRoute.s)){
 const next=E.migrateCampaign(ep,s)||E.migrateRevised(ep,prior,s);
 assert.ok(next&&E.validateState(ep,next),'restore '+s.node);assert.deepEqual(next.history,s.history);assert.deepEqual(next.stats,s.stats);if(s.finished)assert.equal(next.node,s.node);migrations++;
}
let seed=1307,changed=0,set=new Set;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
for(let i=0;i<500;i++){
 const idx=Array.from({length:22},()=>Math.floor(rng()*3)),a=play(prior,idx).s,b=play(ep,idx).s,c=play(ep,idx,q=>q.options[0].id).s;
 assert.equal(a.node,b.node,'skipping all side events preserves prior ending');assert.deepEqual(b.history,a.history);assert.deepEqual(b.stats,c.stats);set.add(b.node);
 if(b.node!==c.node){assert.equal(b.node,'y5-end-middle');assert.equal(c.node,'y5-end-hope');changed++;}
 if(i%20===0)assert.ok(E.validateState(ep,c))
}
assert.ok(changed>0);
console.log('v0.13 journeys:',ep.sidequests.length,'optional events, 30 outcomes, 15 new bridge nodes;',migrations,'v0.12 save samples; 500 skip-route comparisons,',changed,'near-true upgrades with bonus, no override of independent endings; score, invalid/future/repeated input, rewind verified.');
