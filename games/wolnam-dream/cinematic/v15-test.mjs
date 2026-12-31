import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import {loadCampaign} from './campaign.mjs'
import {walkData} from './walk-data.mjs'
import './engine.js'
const E=globalThis.WolnamCinema, ep=loadCampaign({revision:17}), prior=loadCampaign({revision:14}), clone=s=>JSON.parse(JSON.stringify(s))
const near=[2,0,0,2,2,1,2,1,1,1,1,0,1,0,1,2,2,1,2,0,2,1]
function play(e,fields=false,side=0,until=null){
 let s=E.create(e),i=0,count=0
 while(!s.finished&&s.node!==until){
  const f=E.fieldAt(e,s.node)
  if(fields&&f){assert.ok(E.completeField(e,s,f.id));assert.equal(E.completeField(e,s,f.id),false)}
  for(const q of E.sideAt(e,s.node))if(count++<side)assert.ok(E.chooseSide(e,s,q.id,q.options[0].id))
  const n=e.nodes[s.node],c=n.choice||n.action
  assert.ok(c?E.choose(e,s,c.options[near[i++]??0].id):E.advance(e,s))
 }
 assert.ok(E.validateState(e,s));return s
}
assert.equal(ep.fieldEvents.length,5)
assert.ok(E.validateEpisode(ep))
const old=play(prior),skip=play(ep),two=play(ep,false,2),all=play(ep,true,2),max=play(ep,true,10)
assert.deepEqual(skip.history,old.history);assert.equal(skip.node,old.node)
assert.deepEqual(skip.stats,all.stats);assert.equal(E.sideBonus(ep,two),4);assert.equal(E.sideBonus(ep,all),9);assert.equal(E.sideBonus(ep,max),25)
assert.equal(two.node,'y5-end-middle');assert.equal(all.node,'y5-end-hope')
assert.equal(E.fieldResults(ep,max).length,5)
const start=E.create(ep),bad=clone(start)
assert.equal(E.completeField(ep,start,'archive-escort'),false);assert.equal(E.completeField(ep,start,'fake'),false)
bad.fieldEvents={'archive-escort':'complete'};assert.ok(!E.validateState(ep,bad))
const rewind=E.rewindChoice(ep,max,'ym-minu-choice');assert.ok(rewind&&E.validateState(ep,rewind));assert.ok(E.fieldResults(ep,rewind).length<5)
const migrated=E.migrateCampaign(ep,old)||E.migrateRevised(ep,prior,old);assert.ok(migrated&&E.validateState(ep,migrated));assert.equal(migrated.node,old.node)
const D=walkData(ep), ctx=vm.createContext({WC_WALK:D})
vm.runInContext(readFileSync(new URL('./sidewalk.js',import.meta.url),'utf8'),ctx)
const W=ctx.WolnamSidewalk
assert.equal(Object.values(D.routes).reduce((n,r)=>n+(r.patrols||[]).length,0),18)
for(const f of ep.fieldEvents){
 const a=W.makeField(f);a.update(f.trigger,0);assert.equal(a.status(f.trigger).phase,'active')
 a.update(f.trigger,f.seconds+.1);assert.equal(a.status(f.trigger).phase,'expired');assert.equal(a.interact('field-'+f.id+'-0',f.targets[0].x),null)
 const b=W.makeField(f,{timed:false});b.update(f.trigger,0);b.update(f.trigger,300);assert.equal(b.status(f.trigger).phase,'active');assert.equal(b.status(f.trigger).seconds,null)
 const c=W.makeField(f,{completed:[f.id]});assert.equal(c.status(f.trigger).phase,'complete')
}
console.log('v0.15: 5 field events, 18 patrols, timer accessibility and expiry, 25-point cap, legacy ending, near-true upgrade, state validation and rewind verified.')
