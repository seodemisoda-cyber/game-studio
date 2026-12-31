import assert from 'node:assert/strict'
import {loadCampaign} from './campaign.mjs'
import './engine.js'
import './relationships.js'
const E=globalThis.WolnamCinema,R=globalThis.WolnamRelationships,ep=loadCampaign({revision:17}),clone=s=>JSON.parse(JSON.stringify(s))
for(const [nid,opts] of Object.entries(R.rules)){
 const n=ep.nodes[nid];assert.ok(n?.choice||n?.action)
 for(const id of Object.keys(opts))assert.ok((n.choice||n.action).options.some(o=>o.id===id),nid+':'+id)
}
for(const id of Object.keys(R.beats)){const n=ep.nodes[id];assert.ok(n?.next&&!n.fact&&!n.chapterEnd,id)}
for(const id of Object.keys(R.stakes))assert.ok(ep.nodes[id].choice||ep.nodes[id].action)
function play(picks={},stop=''){let s=E.create(ep);while(!s.finished&&s.node!==stop){const n=ep.nodes[s.node],d=n.choice||n.action;assert.ok(d?E.choose(ep,s,picks[s.node]||d.options[0].id):E.advance(ep,s))}assert.ok(E.validateState(ep,s));return s}
const warm={'ym-author-choice':'relay','v9-minu-choice':'v9-minu-seat','ym-final-choice':'listen','y3-plan-choice':'propose','y3-urgent-choice':'acknowledge','v9-letter-choice':'v9-letter-visit','y4-evidence':'wait','y4-class-choice':'lesson','v9-class-choice':'v9-class-pair','y5-unity':'turns','v9-reunion-choice':'v9-reunion-share','y5-archive':'inherit'}
const wary={'ym-author-choice':'omit','v9-minu-choice':'v9-minu-ledger','ym-final-choice':'leave','y3-plan-choice':'impose','y3-urgent-choice':'guess','v9-letter-choice':'v9-letter-copy','y4-evidence':'rumor','y4-class-choice':'only','v9-class-choice':'v9-class-sheet','y5-unity':'unite','v9-reunion-choice':'v9-reunion-agree','y5-archive':'closed'}
const w=play(warm),c=play(wary);const a=R.epilogue(w),b=R.epilogue(c)
assert.equal(a.length,3);assert.equal(b.length,3);assert.ok(a.every(r=>r.tone==='warm'));assert.ok(b.every(r=>r.tone==='wary'));assert.ok(a.every((r,i)=>r.line!==b[i].line))
for(const [id,beat] of Object.entries(R.beats)){const wa=play(warm,id),ca=play(wary,id);assert.equal(wa.node,id);assert.equal(ca.node,id);assert.notEqual(R.line(wa,id,ep.nodes[id].line),R.line(ca,id,ep.nodes[id].line),id);assert.equal(R.line(w,id,ep.nodes[id].line),R.line(wa,id,ep.nodes[id].line),'past scene identical after later decisions');assert.equal(R.line(c,id,ep.nodes[id].line),R.line(ca,id,ep.nodes[id].line))}
for(const id of Object.keys(R.stakes)){const wa=play(warm,id),ca=play(wary,id);assert.notEqual(R.prompt(wa,id,'default'),R.prompt(ca,id,'default'),id)}
const cloneW=clone(w);R.epilogue(w);assert.deepEqual(w,cloneW);const rewind=E.rewindChoice(ep,w,'y3-plan-choice');assert.ok(E.validateState(ep,rewind));assert.equal(R.snapshot(rewind).ms.moments.length,0);assert.equal(R.snapshot(rewind).ns.moments.length,0);assert.ok(R.snapshot(rewind).nm.moments.length)
const legacy=E.migrateCampaign(ep,clone(w));assert.deepEqual(R.epilogue(legacy),R.epilogue(w));assert.equal(legacy.node,w.node)
console.log('v0.17: 12 authored pair-affecting decisions, 12 conditional dialogue beats, 3 changed dilemma prompts, 3 pair epilogues; chronological projection, migration, rewind, no mutation.')
