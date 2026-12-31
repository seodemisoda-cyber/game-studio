import assert from 'node:assert/strict'
import {loadCampaign} from './campaign.mjs'
import './engine.js'
const E=globalThis.WolnamCinema,ep=loadCampaign({revision:8}),old=loadCampaign({revision:7})
const clone=s=>JSON.parse(JSON.stringify(s)),c=(e,s)=>e.nodes[s.node].choice||e.nodes[s.node].action
const walk=(e,indices,stop=()=>false)=>{let s=E.create(e),i=0,steps=0,states=[];while(!s.finished&&!stop(s)){const q=c(e,s);assert.ok(q?E.choose(e,s,q.options[indices[i++]??0].id):E.advance(e,s));assert.ok(++steps<Object.keys(e.nodes).length);states.push(clone(s))}return {s,states}}
assert.ok(E.validateEpisode(ep));assert.equal(Object.keys(ep.nodes).length,289);assert.equal(Object.keys(old.nodes).length,265);assert.equal(ep.endings.length,8)
const prefixes=[Array(13).fill(0),Array(13).fill(1),Array(13).fill(2),[0,2,1,0,2,1,0,1,2,0,2,1,0],[2,0,2,1,0,2,1,0,1,2,0,2,1],[1,1,2,0,0,1,2,1,0,1,2,1,0],[1,0,0,1,1,0,0,0,0,0,0,0,0]]
const counts={},samples={},newNodes=new Set;let total=0,checked=0
function explore(s){while(!s.finished){const q=c(ep,s);if(q){for(const o of q.options){const t=clone(s);assert.ok(E.choose(ep,t,o.id));explore(t)}return}assert.ok(E.advance(ep,s))}
 assert.equal(s.history.length,18);assert.equal(s.facts.length,27);counts[s.node]=(counts[s.node]||0)+1;s.visited.filter(id=>id.startsWith('v8-end-')).forEach(id=>newNodes.add(id));samples[s.node]??=clone(s);if(total++%23===0){assert.ok(E.validateState(ep,s));checked++}}
for(const p of prefixes)explore(walk(ep,p,s=>s.node==='y4-start').s)
assert.equal(total,1701);assert.deepEqual(Object.keys(counts).sort(),ep.endings.slice().sort());assert.equal(newNodes.size,24)
for(const s of Object.values(samples)){
 assert.ok(E.validateState(ep,s));let replay=E.rewindChoice(ep,s,'y5-archive');assert.ok(replay);assert.equal(replay.node,'y5-archive');assert.equal(replay.finished,false);assert.deepEqual(replay.history,s.history.slice(0,-1));assert.ok(E.validateState(ep,replay));
 const other=c(ep,replay).options.find(o=>o.id!==s.history.at(-1).id);assert.ok(E.choose(ep,replay,other.id));while(!replay.finished)assert.ok(E.advance(ep,replay));assert.ok(E.validateState(ep,replay))
 const first=E.rewindChoice(ep,s,'trustchoice');assert.equal(first.history.length,0);assert.ok(E.validateState(ep,first))
 const urgency=E.rewindChoice(ep,s,'urgency');assert.equal(urgency.remaining,15)
 assert.equal(E.rewindChoice(ep,s,'opening'),null)
 const forged=clone(s);forged.stats.record+=1;assert.equal(E.rewindChoice(ep,forged,'trustchoice'),null)
}
const all0=walk(ep,Array(18).fill(0)).s;assert.equal(all0.node,'v8-end-classroom')
all0.exploration={'ym-travel-street':['street-student'],'v6-archive-1':['archive-box']}
const back=E.rewindChoice(ep,all0,'y5-archive');assert.deepEqual(back.exploration,all0.exploration)
assert.ok(E.choose(ep,back,'repair'));while(!back.finished)assert.ok(E.advance(ep,back));assert.equal(back.node,'y5-end-hope');assert.ok(E.validateState(ep,back))
assert.deepEqual(E.rewindChoice(ep,all0,'trustchoice').exploration,{})
let migrations=0
for(const p of prefixes){const {s,states}=walk(old,p);for(const v of states.filter((x,i)=>i%9===0||old.nodes[x.node].shot.startsWith('ending-')).concat(s)){const r=E.migrateCampaign(ep,v)||E.migrateRevised(ep,old,v);assert.ok(r,'migration '+v.node);assert.ok(E.validateState(ep,r));assert.equal(r.finished,v.finished);assert.deepEqual(r.history,v.history);migrations++}}
console.log('v0.8:',total,'sampled paths;',JSON.stringify(counts),';',checked,'canonical saves;',migrations,'v0.7 migrations; all 8 ending rewinds, alternate ending, reset timer and exploration verified.')
