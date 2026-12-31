import assert from 'node:assert/strict'
import {loadCampaign} from './campaign.mjs'
import {readFileSync} from 'node:fs'
import './engine.js'
const E=globalThis.WolnamCinema,ep=loadCampaign({through:3}),oldEp=loadCampaign({through:2}),patch=JSON.parse(readFileSync(new URL('episode3.patch.json',import.meta.url),'utf8'))
const cp=x=>JSON.parse(JSON.stringify(x)),facts=Object.keys(patch.facts),reached=new Set(),endings={},sampled=new Set(),prior={};let total=0,saveChecks=0
assert.equal(E.validateEpisode(ep),true)
function walk(s){
 // Every real route must be reachable, terminate and receive all common facts.
 for(const id of s.visited)reached.add(id)
 while(!s.finished){
  const n=E.current(ep,s),c=n.choice??n.action
  if(c){for(const o of c.options){const r=cp(s);assert.ok(E.choose(ep,r,o.id));assert.deepEqual(r.history.at(-1).memory,o.memory);walk(r)}return}
  assert.ok(E.advance(ep,s));for(const id of s.visited.slice(-2))reached.add(id)
 }
 total++
 assert.ok(facts.every(id=>s.facts.includes(id)),'common history on all branches')
 endings[s.node]=(endings[s.node]||0)+1
 // Replay all distinct final and earlier memory variants plus a deterministic
 // spread of route saves, without needlessly replaying every full branch here.
 if(!sampled.has(s.node)||total%311===1){assert.equal(E.validateState(ep,s),true);sampled.add(s.node);saveChecks++}
 for(const id of ['y3-old-hurt','y3-old-wait','y3-old-trust'])if(s.visited.includes(id))prior[id]=(prior[id]||0)+1
}
walk(E.create(ep))
assert.equal(total,59049);assert.equal(reached.size,Object.keys(ep.nodes).length);assert.equal(Object.keys(ep.nodes).length,127)
assert.deepEqual(Object.keys(endings).sort(),['y3-end-connected','y3-end-lost','y3-end-waiting'])
assert.equal(Object.keys(prior).length,3)
assert.ok(endings['y3-end-lost']===19683,'guessing always has the intended fictional failure')
const old=E.create(oldEp)
while(!old.finished){const n=E.current(oldEp,old),c=n.choice??n.action;c?E.choose(oldEp,old,c.options[0].id):E.advance(oldEp,old)}
const original=cp(old),m=E.migrateCampaign(ep,old);assert.ok(m&&E.validateState(ep,m));assert.equal(old.finished,true);assert.equal(m.finished,false)
assert.deepEqual(m.history,original.history);assert.deepEqual(m.stats,original.stats);assert.deepEqual(m.facts,original.facts);assert.deepEqual(m.visited,original.visited)
assert.ok(E.advance(ep,m));assert.equal(m.node,'y3-start')
const bad=cp(old);bad.stats.light=98;assert.equal(E.migrateCampaign(ep,bad),null)
const forged=cp(old);forged.history[0].label='forged';assert.equal(E.migrateCampaign(ep,forged),null)
console.log('Chapter 3:',total,'routes;',reached.size,'reachable nodes;',JSON.stringify(endings),';',facts.length,'new facts on every route;',saveChecks,'sampled save replays; three prior-memory callbacks; v0.3 finished-save migration passed.')
