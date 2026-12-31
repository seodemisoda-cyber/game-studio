import assert from 'node:assert/strict'
import {loadCampaign} from './campaign.mjs'
import './engine.js'
const E=globalThis.WolnamCinema,ep=loadCampaign({revision:9}),old=loadCampaign({revision:8}),clone=s=>JSON.parse(JSON.stringify(s)),c=(e,s)=>e.nodes[s.node].choice||e.nodes[s.node].action
assert.ok(E.validateEpisode(ep));assert.equal(Object.keys(ep.nodes).length,341);assert.equal(ep.endings.length,8);assert.equal(Object.keys(ep.facts).length,27)
const incidents=['v9-minu-choice','v9-letter-choice','v9-class-choice','v9-reunion-choice']
const routes=[Array(18).fill(0),[...Array(17).fill(0),1],[...Array(16).fill(0),2,1],[...Array(15).fill(0),2,0,1],[...Array(13).fill(1),0,0,0,0,0],[...Array(13).fill(1),0,0,0,2,0],[...Array(13).fill(2),0,0,0,1,2],[1,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0],
Array(18).fill(1),Array(18).fill(2),[0,2,1,0,2,1,0,1,2,0,2,1,0,2,0,1,2,0],[2,0,2,1,0,2,1,0,1,2,0,2,1,1,0,2,0,1]]
function play(e,base,extra=[],stop=()=>false,timeout=false){let s=E.create(e),i=0,j=0,steps=0,states=[];while(!s.finished&&!stop(s)){let q=c(e,s);if(q){if(incidents.includes(s.node)){const k=extra[j++]??0;if(timeout&&s.node==='v9-letter-choice')assert.ok(E.tick(e,s,18,true));else assert.ok(E.choose(e,s,q.options[k].id))}else assert.ok(E.choose(e,s,q.options[base[i++]??0].id))}else assert.ok(E.advance(e,s));assert.ok(++steps<Object.keys(e.nodes).length);states.push(clone(s))}return {s,states}}
const count={},all=new Set(),echoes=new Set(),samples=new Map();let total=0,valid=0,changed=0
for(const base of routes){
 const prior=play(old,base).s;
 const neutral=play(ep,base,[0,0,0,0]).s;assert.equal(neutral.node,prior.node);assert.deepEqual(neutral.stats,prior.stats);for(const who of ['민우','수연','나래','이상재','학생'])assert.equal(E.bond(neutral,who),E.bond(prior,who));
 for(let i=0;i<81;i++){
  const opts=Array.from({length:4},(_,j)=>Math.floor(i/3**j)%3),{s}=play(ep,base,opts);
  assert.equal(s.history.length,22);assert.equal(s.facts.length,27);assert.deepEqual(s.history.filter(x=>!incidents.includes(x.node)),prior.history);
  assert.deepEqual(s.history.filter(x=>incidents.includes(x.node)).map(x=>x.node),incidents);
  count[s.node]=(count[s.node]||0)+1;total++;if(s.node!==prior.node)changed++;
  s.visited.filter(id=>id.startsWith('v9-')).forEach(id=>all.add(id));s.visited.filter(id=>ep.nodes[id].echo).forEach(id=>echoes.add(id));
  if(!samples.has(s.node))samples.set(s.node,s);
  if(i%11===0){assert.ok(E.validateState(ep,s));valid++}
 }
}
assert.equal(total,972);assert.equal(Object.keys(count).length,8);assert.equal(all.size,52,JSON.stringify(Object.keys(ep.nodes).filter(id=>id.startsWith('v9-')&&!all.has(id))));assert.equal(echoes.size,13);assert.ok(changed>0)
for(const s of samples.values())for(const id of incidents){const rew=E.rewindChoice(ep,s,id);assert.ok(E.validateState(ep,rew));assert.equal(rew.node,id);assert.equal(rew.history.length,s.history.findIndex(x=>x.node===id));assert.ok(!rew.flags.includes(s.history.find(x=>x.node===id).id));if(id==='v9-letter-choice')assert.equal(rew.remaining,18)}
const timed=play(ep,routes[0],[1,2,1,1],()=>false,true).s;
assert.equal(timed.history.find(h=>h.node==='v9-letter-choice').id,'v9-letter-note');assert.equal(timed.history.find(h=>h.node==='v9-letter-choice').timedOut,true);assert.ok(E.validateState(ep,timed));
const pause=play(ep,routes[0],[],s=>s.node==='v9-letter-choice').s;assert.equal(pause.remaining,18);assert.equal(E.tick(ep,pause,100,false),false);assert.equal(pause.remaining,18);assert.equal(E.tick(ep,pause,5,true),false);assert.equal(pause.remaining,13);assert.ok(E.validateState(ep,pause))
let migrations=0
for(const base of routes){
 const {s,states}=play(old,base);
 for(const v of states.filter((x,i)=>i%8===0||old.nodes[x.node].shot.startsWith('ending-')).concat(s)){
  const restored=E.migrateCampaign(ep,v)||E.migrateRevised(ep,old,v);assert.ok(restored,'restore '+v.node);assert.ok(E.validateState(ep,restored));assert.equal(restored.finished,v.finished);assert.deepEqual(restored.history.filter(h=>!h.autoRestored),v.history.filter(h=>!h.autoRestored));assert.deepEqual(restored.stats,v.stats);
  const defaults=restored.history.filter(h=>incidents.includes(h.node));assert.ok(defaults.every(h=>h.autoRestored===true&&h.id===ep.nodes[h.node].migrationDefault));
  if(v.finished)assert.equal(restored.node,v.node);migrations++
 }
}
console.log('v0.9:',total,'routes,',JSON.stringify(count),';',changed,'changed old outcome; all 52 new nodes and 13 echoes reached;',valid,'canonical saves,',migrations,'v0.8 migrations; 4 neutral defaults, 32 ending rewind checks and safe timed pause/timeout.')
