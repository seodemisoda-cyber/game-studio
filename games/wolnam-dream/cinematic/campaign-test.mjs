import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import './engine.js'
import {loadCampaign} from './campaign.mjs'
const E=globalThis.WolnamCinema,ep=loadCampaign({through:2}),base=JSON.parse(readFileSync(new URL('episode.json',import.meta.url),'utf8'))
const copy=o=>JSON.parse(JSON.stringify(o))
assert.equal(E.validateEpisode(ep),true)
let total=0;const reached=new Set(),ends={},memories=new Set()
function walk(s){s.visited.forEach(n=>reached.add(n))
 if(s.finished){assert.equal(E.validateState(ep,s),true);for(const fact of Object.keys(JSON.parse(readFileSync(new URL('episode2.patch.json',import.meta.url),'utf8')).facts))assert.ok(s.facts.includes(fact));ends[s.node]=(ends[s.node]||0)+1;total++;return}
 const n=E.current(ep,s),c=n.choice??n.action
 if(c)for(const o of c.options){const a=copy(s);assert.equal(E.choose(ep,a,o.id),true);if(o.memory){assert.deepEqual(a.history.at(-1).memory,o.memory);memories.add(o.memory.person)}walk(a)}
 else{assert.equal(E.advance(ep,s),true);walk(s)}
}
walk(E.create(ep))
assert.equal(total,6561);assert.equal(reached.size,93);assert.equal(Object.keys(ends).length,3);assert.equal(Object.keys(ends).length,3);assert.ok(memories.has('민우')&&memories.has('나래'))
let old=E.create(base)
while(!old.finished){const n=E.current(base,old),c=n.choice??n.action;if(c)E.choose(base,old,c.options[0].id);else E.advance(base,old)}
assert.equal(old.finished,true);const migrated=E.migrateFirstChapter(ep,old);assert.ok(migrated);assert.equal(migrated.finished,false);assert.equal(migrated.node,old.node);assert.equal(E.advance(ep,migrated),true);assert.equal(migrated.node,'ym-start');assert.ok(migrated.history[0].memory)
const corrupt=copy(old);corrupt.stats.light=99;assert.equal(E.migrateFirstChapter(ep,corrupt),null)
const bad=copy(migrated);bad.history[0].memory.text='위조';assert.equal(E.validateState(ep,bad),false)
console.log('Campaign: '+total+' paths, '+reached.size+' nodes, '+JSON.stringify(ends)+', '+memories.size+' remembered characters; chapter 1 save migration; all routes preserve 6 new facts.')
