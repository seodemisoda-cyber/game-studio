import fs from 'node:fs';
import assert from 'node:assert/strict';
import './engine.js';
const E=globalThis.WolnamCinema;
const ep=JSON.parse(fs.readFileSync(new URL('episode.json',import.meta.url),'utf8'));
const copy=o=>JSON.parse(JSON.stringify(o));
assert.equal(E.validateEpisode(ep),true);
const start=E.create(ep);
assert.equal(start.node,ep.start);assert.deepEqual(start.visited,[ep.start]);
assert.equal(E.validateState(ep,start),true);
assert.deepEqual(start.stats,{trust:0,light:45,record:0});
assert.equal(E.choose(ep,start,'not-an-option'),false);
assert.equal(E.tick(ep,start,100),false);

// Exhaustive deterministic paths, with save validation after every visible node.
// Track hidden branches too, ensuring no node is dead and every option works.
const endings=new Map(),visited=new Set(),choiceCoverage=new Set();
let count=0,states=0,minLight=100,maxLight=0;
function walk(s){
  states++;
  assert.equal(E.validateState(ep,copy(s)),true,'save invalid at '+s.node);
  s.visited.forEach(id=>visited.add(id));
  minLight=Math.min(minLight,s.stats.light);maxLight=Math.max(maxLight,s.stats.light);
  if(s.finished){
    assert.ok(E.current(ep,s).end);
    assert.equal(E.advance(ep,s),false);assert.equal(E.choose(ep,s,'foo'),false);assert.equal(E.tick(ep,s,100),false);
    endings.set(s.node,(endings.get(s.node)||0)+1);count++;return;
  }
  const n=E.current(ep,s),c=n.choice??n.action;
  if(c){
    assert.equal(E.advance(ep,s),false);assert.equal(E.choose(ep,s,'missing-option'),false);
    for(const o of c.options){
      const next=copy(s),oldNode=next.node;
      assert.equal(E.choose(ep,next,o.id,false,oldNode),true);
      assert.equal(E.choose(ep,next,o.id,false,oldNode),false,'stale queued choice must be rejected');
      const h=next.history.at(-1);
      assert.deepEqual(h,{node:oldNode,id:o.id,label:o.label,feedback:o.feedback??'',timedOut:false});
      if(o.flag)assert.ok(next.flags.includes(o.flag));
      choiceCoverage.add(oldNode+':'+o.id);walk(next);
    }
  }else {
    const next=copy(s);
    assert.equal(E.advance(ep,next,s.node),true);
    assert.equal(E.advance(ep,next,s.node),false,'stale next must be rejected');
    walk(next);
  }
}
walk(start);
assert.equal(count,81);
assert.equal(visited.size,Object.keys(ep.nodes).length);
assert.deepEqual(Object.fromEntries([...endings].sort()),{incomplete:27,preserved:37,together:17});
assert.equal(choiceCoverage.size,12);
assert.equal(E.validateState(ep,{...start,stats:{...start.stats,trust:99}}),false);
assert.equal(E.validateState(ep,{...start,node:'together'}),false);
assert.equal(E.validateState(ep,{...start,flags:['fake']}),false);
assert.equal(E.validateState(ep,{...start,facts:['ymca']}),false);
assert.equal(E.validateState(ep,{...start,remaining:3}),false);
assert.equal(E.validateState(ep,{...start,visited:['opening','rain']}),false);

// First timed decision: timeout is optional, pauses and tab inactivity consume
// no time, save/reload preserves remaining time, default runs exactly once.
let timed=E.create(ep);
while(!E.timing(ep,timed)){
  const n=E.current(ep,timed),c=n.choice??n.action;
  if(c)E.choose(ep,timed,c.options[0].id);
  else assert.equal(E.advance(ep,timed),true);
}
const c=E.timing(ep,timed),node=timed.node;
assert.equal(timed.remaining,c.seconds);assert.equal(E.tick(ep,timed,100,false),false);
assert.equal(timed.remaining,c.seconds);
assert.equal(E.tick(ep,timed,0),false);assert.equal(E.tick(ep,timed,-5),false);
assert.equal(E.tick(ep,timed,NaN),false);
assert.equal(E.choose(ep,timed,c.default,true),false,'manually marking an early decision as timeout is invalid');
assert.equal(E.tick(ep,timed,2.25),false);assert.equal(timed.remaining,c.seconds-2.25);
const resumed=copy(timed);assert.equal(E.validateState(ep,resumed),true);
assert.equal(E.tick(ep,resumed,100,false),false);assert.equal(resumed.remaining,timed.remaining);
assert.equal(E.tick(ep,resumed,timed.remaining),true);assert.notEqual(resumed.node,node);
assert.equal(resumed.history.at(-1).id,c.default);assert.equal(resumed.history.at(-1).timedOut,true);
assert.equal(E.tick(ep,resumed,100),false);assert.equal(E.validateState(ep,resumed),true);
assert.equal(E.choose(ep,resumed,c.default,false,node),false);
const broken=copy(resumed);broken.history.at(-1).timedOut=false; // same option legal manually, still a possible route
assert.equal(E.validateState(ep,broken),true);
broken.history.at(-1).label='위조';assert.equal(E.validateState(ep,broken),false);
assert.equal(E.validateState(ep,{...resumed,finished:true}),false);
assert.deepEqual(E.restart(ep),start);

// Validation failures protect the build from incomplete scene graphs.
const badLink=copy(ep);badLink.nodes.opening.next='missing';assert.throws(()=>E.validateEpisode(badLink),/unknown target/);
const cycle=copy(ep);cycle.nodes.opening.next='opening';assert.throws(()=>E.validateEpisode(cycle),/cycle/);
const badDefault=copy(ep);badDefault.nodes[node].choice.default='missing';assert.throws(()=>E.validateEpisode(badDefault),/safe default/);
const badHotspot=copy(ep);badHotspot.nodes.inspect.action.options[0].x=-1;assert.throws(()=>E.validateEpisode(badHotspot),/hotspot/);
const badBranch=copy(ep);badBranch.nodes['endingsgate'].branch[0].if={random:1};assert.throws(()=>E.validateEpisode(badBranch),/predicate/);
assert.throws(()=>E.validateEpisode({...ep,nodes:{...ep.nodes,extra:{shot:'room',speaker:'',line:'',end:{title:'x',summary:'x'}}}}),/unreachable/);
console.log('Cinema engine: passed '+count+' paths; '+states+' reachable visible states; '+visited.size+'/'+Object.keys(ep.nodes).length+' nodes; '+JSON.stringify(Object.fromEntries(endings))+'; light '+minLight+'–'+maxLight+'; active time, pause, reload, safe default, stale input, save validation and graph guards.');
