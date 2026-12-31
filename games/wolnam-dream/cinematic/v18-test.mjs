import assert from 'node:assert/strict'
import {loadCampaign} from './campaign.mjs'
import {walkData} from './walk-data.mjs'
import './engine.js'
const E=globalThis.WolnamCinema,ep=loadCampaign(),old=loadCampaign({revision:17}),clone=s=>JSON.parse(JSON.stringify(s))
assert.ok(E.validateEpisode(ep));assert.equal(ep.sidequests.length,13);assert.equal(ep.endings.length,8);assert.deepEqual(ep.nodes,old.nodes);assert.deepEqual(ep.facts,old.facts)
const crises=ep.sidequests.filter(q=>q.crisis);assert.equal(crises.length,3)
for(const q of crises){assert.equal(walkData(ep).routes[q.anchor].points.find(p=>p.id===q.id).quest,q.id);assert.equal(new Set([...q.options,...q.variants.warm.options,...q.variants.wary.options].map(o=>o.id)).size,9)}
const map=new Map(),seen=new Set();let seed=187619,changed=0,valid=0,skips=0
const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
function play(e,picks,policy=()=>null,stop=''){let s=E.create(e),i=0;while(!s.finished&&s.node!==stop){
  for(const q of E.sideAt(e,s.node,s)){const o=policy(q,s);if(o)assert.ok(E.chooseSide(e,s,q.id,o,s.node))}
  const d=e.nodes[s.node].choice||e.nodes[s.node].action;assert.ok(d?E.choose(e,s,d.options[picks[i++]].id):E.advance(e,s))
 }return s}
for(let i=0;i<500;i++){
 const picks=Array.from({length:22},()=>Math.floor(rng()*3)),oldEnd=play(old,picks),skipped=play(ep,picks);assert.deepEqual(skipped,oldEnd);skips++;
 const newEnd=play(ep,picks,(q,s)=>{
  if(!q.crisis)return null;const tone=q.tone;seen.add(q.id+':'+tone);
  if(!map.has(q.id+':'+tone))map.set(q.id+':'+tone,{q,s:clone(s),picks});
  const id=q.options[i%3].id;assert.ok(id);
  return id
 });
 if(i%10===0){assert.ok(E.validateState(ep,newEnd));valid++}
 assert.equal(E.sideResults(ep,newEnd).length,3);assert.deepEqual(newEnd.history,skipped.history);assert.deepEqual(newEnd.stats,skipped.stats);
 if(newEnd.node!==skipped.node){assert.equal(skipped.node,'y5-end-middle');assert.equal(newEnd.node,'y5-end-hope');changed++}
 for(const q of crises){const live=E.sideResults(ep,newEnd).find(r=>r.quest.id===q.id);assert.equal(E.resolveQuest(ep,newEnd,q).tone,live.quest.tone);assert.ok(live.outcome.id.startsWith(q.id.split('-')[1]+'-'))}
}
assert.equal(seen.size,9,'all variant tones reachable');
for(const {q,s,picks} of map.values()){
 const base=crises.find(x=>x.id===q.id),wrong=[...base.options,...base.variants.warm.options,...base.variants.wary.options].find(o=>!q.options.some(a=>a.id===o.id));
 assert.equal(E.chooseSide(ep,clone(s),q.id,wrong.id),false,'cannot choose an unavailable character response');
 for(const o of q.options){const a=clone(s);assert.ok(E.chooseSide(ep,a,q.id,o.id));assert.equal(E.chooseSide(ep,a,q.id,o.id),false);assert.ok(E.validateState(ep,a));assert.equal(E.sideResults(ep,a).find(r=>r.quest.id===q.id).outcome.id,o.id);
   const bad=clone(a);bad.sidequests[q.id]=wrong.id;assert.ok(!E.validateState(ep,bad));
 }
}
let claimed=map.get('crisis-letter:warm');assert.ok(claimed);
const earlierState=play(ep,claimed.picks,q=>q.crisis?q.options[0].id:null),rewind=E.rewindChoice(ep,earlierState,'y3-plan-choice');assert.ok(rewind&&E.validateState(ep,rewind));assert.equal(E.sideResults(ep,rewind).filter(r=>r.quest.crisis).length,0);
let shift=null;
for(let i=0;i<500&&!shift;i++){
 const picks=Array.from({length:22},()=>Math.floor(rng()*3)),a=play(ep,picks,q=>q.id==='crisis-letter'?q.options[0].id:null,'y4-lee-news'),b=play(ep,picks,()=>null,'y4-lee-news'),qa=E.sideAt(ep,a.node,a).find(q=>q.id==='crisis-ledger'),qb=E.sideAt(ep,b.node,b).find(q=>q.id==='crisis-ledger');
 if(qa.tone!==qb.tone){shift={qa,qb};assert.ok(qa.priorEcho);assert.notEqual(qa.options[0].id,qb.options[0].id)}
}
assert.ok(shift,'earlier voluntary incident actually changes later available actions');
const save17=play(old,claimed.picks,()=>null,'y5-singan'),restore=E.migrateCampaign(ep,save17);assert.ok(restore&&E.validateState(ep,restore));assert.deepEqual(restore,save17);
console.log('v0.18: 3 crises / 9 distinct variational paths / 27 selectable outcomes,',skips,'identical skip routes,',valid,'canonical replays,',changed,'near-true changes; prior incident switches later option set; forbidden actions, repeat rewards, rewind and v0.17 save compatibility passed.')
const near=[2,0,0,2,2,1,2,1,1,1,1,0,1,0,1,2,2,1,2,0,2,1]
const partial=play(ep,near,q=>q.id==='child-letter'?q.options[0].id:null)
const bonus=play(ep,near,q=>q.id==='child-letter'||q.crisis?q.options[0].id:null)
assert.equal(partial.node,'y5-end-middle');assert.equal(E.sideBonus(ep,partial),2);assert.equal(E.sideBonus(ep,bonus),8);assert.equal(bonus.node,'y5-end-hope')
assert.equal(E.sideBonus(ep,play(ep,near,q=>q.options[0].id)),26)
console.log('v0.18: three crises plus one earlier deed turn the known near-true path into the optimistic ending without changing historical decisions.')
