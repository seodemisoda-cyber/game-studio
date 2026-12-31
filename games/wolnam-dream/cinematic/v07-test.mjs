import assert from 'node:assert/strict'
import {loadCampaign} from './campaign.mjs'
import './engine.js'
const E=globalThis.WolnamCinema,e=loadCampaign({revision:7}),old6=loadCampaign({revision:6}),old5=loadCampaign({expanded:false})
const clone=s=>JSON.parse(JSON.stringify(s)),choice=(ep,s)=>{const n=ep.nodes[s.node];return n.choice||n.action}
const advanceTo=(ep,s,until,defaultIndex=0)=>{
 let safety=0;
 while(!s.finished&&!until(s)){
  const c=choice(ep,s);assert.ok(c?E.choose(ep,s,c.options[defaultIndex].id):E.advance(ep,s));assert.ok(++safety<Object.keys(ep.nodes).length);
 }return s
}
assert.equal(Object.keys(e.nodes).length,265);
assert.equal(Object.keys(e.nodes).filter(id=>e.nodes[id].chapter===1).length,59);
assert.equal(Object.keys(e.facts).length,27);
assert.equal(E.validateEpisode(e),true);assert.equal(E.validateEpisode(old6),true)
const chapterOneStats={},firstNodes=new Set,callbacks=new Set,allChoices=new Set;
let total1=0,verified1=0;
function exploreFirst(s){
 while(!e.nodes[s.node].chapterEnd){
  const c=choice(e,s);
  if(c){for(const o of c.options){const q=clone(s);assert.ok(E.choose(e,q,o.id));exploreFirst(q)}return}
  assert.ok(E.advance(e,s))
 }
 total1++;assert.equal(s.history.length,7);assert.equal(s.finished,false);
 assert.equal(s.facts.length,4);assert.ok(['association','assembly','citizens','ymca'].every(k=>s.facts.includes(k)))
 s.visited.forEach(k=>firstNodes.add(k));s.history.forEach(h=>allChoices.add(h.id))
 chapterOneStats[s.node]=(chapterOneStats[s.node]||0)+1;
 if(total1%17===1){assert.ok(E.validateState(e,s));verified1++}
 // 1904 callbacks should react to the actual first-chapter flags on every route.
 const next=advanceTo(e,clone(s),q=>q.node==='ym-release');
 const plan=s.flags.find(f=>f.startsWith('v7-duty-')).replace('v7-duty-','v7-cb-');
 const hear=s.flags.find(f=>f.startsWith('v7-hear-')).replace('v7-hear-','v7-cb-');
 assert.ok(next.visited.includes(plan));assert.ok(next.visited.includes(hear));
 callbacks.add(plan);callbacks.add(hear);
}
exploreFirst(E.create(e))
assert.equal(total1,2187);assert.equal(firstNodes.size,59);assert.equal(allChoices.size,21);assert.equal(callbacks.size,6);
assert.equal(Object.keys(chapterOneStats).length,3);
// Every choice has a distinct advantage / disadvantage somewhere in trust,
// light, recording, relationship memory, or a subsequent dialogue.
for(const [id,n] of Object.entries(e.nodes).filter(([,n])=>n.chapter===1&&(n.choice||n.action))){
 const options=(n.choice||n.action).options;assert.equal(options.length,3);
 assert.equal(new Set(options.map(o=>JSON.stringify(o.effects))).size,3,id);assert.ok(options.every(o=>o.memory&&o.feedback));
}
const endings={},fullReached=new Set;let total=0,checked=0;
const prefixes=[Array(13).fill(0),Array(13).fill(1),Array(13).fill(2),[0,2,1,0,2,1,0,1,2,0,2,1,0],[2,0,2,1,0,2,1,0,1,2,0,2,1],[1,1,2,0,0,1,2,1,0,1,2,1,0]];
const chooseSequence=(ep,preset,until=()=>false)=>{let i=0,s=E.create(ep),states=[];while(!s.finished&&!until(s)){let c=choice(ep,s);assert.ok(c?E.choose(ep,s,c.options[preset[i++]??0].id):E.advance(ep,s));states.push(clone(s))}return {s,states}};
function exploreFinal(s){
 while(!s.finished){
  const c=choice(e,s);if(c){for(const o of c.options){let q=clone(s);assert.ok(E.choose(e,q,o.id));exploreFinal(q)}return}
  assert.ok(E.advance(e,s))
 }
 total++;assert.equal(s.history.length,18);assert.equal(s.facts.length,27);
 const target=s.flags.find(f=>f.startsWith('v7-repair-')).replace('v7-repair-','v7-cb-');
 assert.ok(s.visited.includes(target));fullReached.add(target);
 endings[s.node]=(endings[s.node]||0)+1;
 if(total%23===1){assert.ok(E.validateState(e,s));checked++}
}
for(const p of prefixes){const {s}=chooseSequence(e,p,q=>q.node==='y4-start');assert.equal(s.history.length,13);exploreFinal(s)}
assert.equal(total,1458);assert.equal(Object.keys(endings).length,4);assert.equal(fullReached.size,3);
// Verify the new chapter branches have not silently removed the previous
// save restoration contract. New decisions entered only if their old
// continuation was reached; after migration all old choices are preserved.
let migrations=0;
for(const legacy of [old6,old5]){
 for(const p of [Array(15).fill(0),Array(15).fill(1),Array(15).fill(2),[1,2,0,2,1,0,0,1,2,1,1,0,2,1,0]]){
  const {s,states}=chooseSequence(legacy,p);
  for(const saved of states.filter((x,i)=>legacy.nodes[x.node].chapter===1||i%9===0).concat(s)){
   const restored=E.migrateCampaign(e,saved)||E.migrateRevised(e,legacy,saved);
   assert.ok(restored,'migration at '+saved.node);assert.ok(E.validateState(e,restored),'valid '+saved.node);
   assert.deepEqual(restored.history.filter(h=>!h.autoRestored).map(h=>[h.node,h.id,h.timedOut]),saved.history.map(h=>[h.node,h.id,h.timedOut]));
   const defaults=restored.history.filter(h=>h.autoRestored);
   for(const h of defaults){const n=e.nodes[h.node];assert.equal(h.id,n.migrationDefault);assert.ok(saved.visited.includes(n.migrationAfter));}
   if(legacy.nodes[saved.node].chapter>1){assert.equal(defaults.length,3);assert.equal(e.nodes[restored.node].chapter,legacy.nodes[saved.node].chapter)}
   assert.equal(saved.finished,restored.finished);
   migrations++;
  }
  const forged=clone(s);forged.stats.record=(forged.stats.record+1)%101;assert.equal(E.migrateRevised(e,legacy,forged),null);
 }
}
console.log('v0.7 first chapter:',total1,'complete routes;',JSON.stringify(chapterOneStats),'; all 59 chapter nodes and 21 options reached;',verified1,'canonical replays; 6 later callbacks.');
console.log('v0.7 campaign:',total,'sampled later paths;',JSON.stringify(endings),';',checked,'canonical replays;',migrations,'legacy save migrations; 3 long-term recovery callbacks.');
