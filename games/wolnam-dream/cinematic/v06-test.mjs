import assert from 'node:assert/strict'
import {loadCampaign} from './campaign.mjs'
import './engine.js'
const E=globalThis.WolnamCinema,ep=loadCampaign({revision:6}),v05=loadCampaign({expanded:false}),v04=loadCampaign({through:3})
const copy=o=>JSON.parse(JSON.stringify(o)),endings={},reached=new Set,expectedFacts=Object.keys(ep.facts)
assert.equal(Object.keys(ep.nodes).length,235);assert.equal(expectedFacts.length,27)
assert.equal(Object.keys(v05.nodes).length,178);assert.equal(Object.keys(v05.facts).length,24)
assert.equal(E.validateEpisode(ep),true);assert.equal(E.validateEpisode(v05),true)
const findChoice=(e,s)=>{const n=E.current(e,s);return n.choice??n.action}
function run(e,preset,stop=()=>false){
 const s=E.create(e),checkpoints=[];let i=0;
 while(!s.finished&&!stop(s)){
  const c=findChoice(e,s);if(c){const o=c.options[preset[i++]??0];assert.ok(E.choose(e,s,o.id));}else assert.ok(E.advance(e,s))
  checkpoints.push(copy(s))
 }
 return {s,checkpoints}
}
// Cross 6 earlier choice histories with all 243 suffixes. Previous tests
// exhaust 59,049 possible chapter 1–3 choice combinations separately.
// This is not an exhaustive 14,348,907 route full-campaign test.
const prefixes=[Array(10).fill(0),Array(10).fill(1),Array(10).fill(2),[0,2,1,0,2,1,0,1,2,0],[2,0,2,1,0,2,1,0,1,2],[1,1,2,0,0,1,2,1,0,1]]
let total=0,replays=0;
for(const prefix of prefixes){
 const base=run(ep,prefix,s=>s.node==='y4-start').s;assert.equal(base.history.length,10);
 function walk(s){
  for(const k of s.visited)reached.add(k)
  while(!s.finished){const c=findChoice(ep,s);
   if(c){for(const o of c.options){const r=copy(s);assert.ok(E.choose(ep,r,o.id));walk(r)}return}
   assert.ok(E.advance(ep,s));reached.add(s.node)
  }
  for(const k of s.visited)reached.add(k);total++;assert.ok(expectedFacts.every(k=>s.facts.includes(k)));assert.equal(s.history.length,15)
  for(const node of ['v6-book-1','v6-hall-1','v6-class-1','v6-visit-1','v6-archive-1'])assert.ok(s.visited.includes(node))
  endings[s.node]=(endings[s.node]||0)+1;
  if(total%19===1){assert.equal(E.validateState(ep,s),true);replays++}
 }
 walk(base)
}
assert.equal(total,6*243);assert.equal(Object.keys(endings).length,4)
assert.ok(Object.keys(ep.nodes).filter(k=>ep.nodes[k].chapter>=4||ep.nodes[k].v06Added).every(k=>reached.has(k)))
// Old v0.4 end saves, and v0.5 saves at many exact pre/post-insertion nodes
// including the revised dilemmas, must restore with identical choice IDs
// and recomputed canonical effects. Corrupt old stats are rejected.
let migrations=0
for(const prefix of prefixes){
 const old4=run(v04,prefix).s,m4=E.migrateCampaign(ep,old4)||E.migrateRevised(ep,v05,old4)
 assert.ok(m4&&E.validateState(ep,m4));assert.equal(m4.finished,false);assert.ok(ep.nodes[m4.node].chapterEnd);assert.deepEqual(m4.history.map(x=>x.id),old4.history.map(x=>x.id));migrations++;
 const route=[...prefix,2,2,1,0,2],old5=run(v05,route)
 for(const saved of old5.checkpoints.filter((_,i)=>i%7===0).concat(old5.s)){
  const m=E.migrateCampaign(ep,saved)||E.migrateRevised(ep,v05,saved);assert.ok(m,'migration at '+saved.node);assert.ok(E.validateState(ep,m));assert.equal(m.finished,saved.finished);assert.deepEqual(m.history.map(x=>x.id),saved.history.map(x=>x.id));migrations++;
 }
 const corrupt=copy(old5.s);corrupt.history[0].label='invalid';assert.equal(E.migrateCampaign(ep,corrupt),null);assert.equal(E.migrateRevised(ep,v05,corrupt),null);
 const forged=copy(old5.s);forged.stats.light=(forged.stats.light+1)%101;assert.equal(E.migrateCampaign(ep,forged),null);assert.equal(E.migrateRevised(ep,v05,forged),null)
}
assert.equal(Object.values(ep.nodes).filter(n=>n.travel).length,5)
console.log('v0.6:',total,'chapter 4–5 suffix paths across 6 prior histories;',JSON.stringify(endings),';',replays,'save replays,',migrations,'legacy save migrations; 27 facts on all tested paths and all added scenes reachable.')
