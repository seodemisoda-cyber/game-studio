/* Wolnam Cinema: deterministic, saveable narrative state (no DOM, I/O or clocks).
 * All timers consume explicit active-play seconds supplied by the controller.
 * All mutations enter one validated node at a time; hidden branches resolve atomically.
 */
(() => {
  'use strict';
  const VERSION = 1;
  const SHOTS = new Set(['street','alley','lee','press','storm','choice','dawn','room','ymca-street','ymca-hall','ymca-lee','ymca-class','ymca-crisis','ymca-night','ymca-open','ymca-dawn','y3-street','y3-meeting','y3-crisis','y3-dawn','y4-march','y4-class','y5-meeting','y5-liberation','mentor-book','mentor-hall','mentor-class','mentor-last','mentor-archive','ending-true','ending-normal','ending-bad','ending-verybad','ending-classroom','ending-archives','ending-reconcile','ending-paths','incident-minu','incident-letter','incident-class','incident-reunion','crisis-letter-v18']);
  const STAT_KEYS = ['trust','light','record'];
  const STAT_RANGE = { trust:[-20,20], light:[0,100], record:[0,100] };
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  const obj = v => !!v && typeof v==='object' && !Array.isArray(v);
  const str = v => typeof v==='string' && v.trim().length>0;
  const finite = v => typeof v==='number' && Number.isFinite(v);
  const mode = n => ['next','choice','action','branch','end'].filter(k=>own(n,k));
  const fail = msg => { throw new Error('Episode: '+msg); };
  const choiceOf = n => n?.choice ?? n?.action ?? null;
  const inRange = (n,a,b) => finite(n) && n>=a && n<=b;
  const clip = (n,[min,max]) => Math.min(max,Math.max(min,n));
  function effectsValid(v) {
    return obj(v) && Object.entries(v).every(([key,n])=>STAT_KEYS.includes(key)&&inRange(n,-100,100));
  }
  function validateEpisode(ep) {
    if (!obj(ep)||!str(ep.title)||!str(ep.subtitle)||!obj(ep.nodes)||!obj(ep.facts)) fail('missing title, subtitle, nodes or facts');
    const nodes=ep.nodes,facts=ep.facts,nodeIds=Object.keys(nodes);
    if(!nodeIds.length||!str(ep.start)||!own(nodes,ep.start)) fail('invalid start');
    for(const [id,f] of Object.entries(facts)) {
      if(!str(id)||!obj(f)||!str(f.title)||!str(f.text)||!str(f.source)||!/^https?:\/\//.test(f.source)) fail('invalid fact '+id);
    }
    if(own(ep,'endings')){
      const actual=nodeIds.filter(id=>nodes[id]?.end);
      if(!Array.isArray(ep.endings)||ep.endings.length!==actual.length||new Set(ep.endings).size!==actual.length||ep.endings.some(id=>!actual.includes(id)||!str(nodes[id].end.hint)))fail('invalid ending gallery');
    }
    if(own(ep,'sidequests')){
      const seen=new Set(),lines=v=>Array.isArray(v)&&v.length>0&&v.length<=6&&v.every(l=>Array.isArray(l)&&l.length===2&&l.every(str));
      if(!Array.isArray(ep.sidequests)||ep.sidequests.length>40)fail('invalid optional journeys');
      for(const q of ep.sidequests){
        if(!obj(q)||!str(q.id)||!/^[a-z0-9-]+$/.test(q.id)||seen.has(q.id)||!own(nodes,q.anchor)||!nodes[q.anchor].next||nodes[q.anchor].chapterEnd||
          !str(q.title)||!str(q.place)||!str(q.person)||!SHOTS.has(q.shot)||!lines(q.intro)||!Array.isArray(q.options)||q.options.length!==3)fail('invalid optional journey '+q?.id);
        seen.add(q.id);const opts=new Set();
        const checkOptions=v=>{if(!Array.isArray(v)||v.length!==3)fail('invalid optional variants '+q.id);for(const o of v){if(!obj(o)||!str(o.id)||!/^[a-z0-9-]+$/.test(o.id)||opts.has(o.id)||!str(o.label)||!Number.isInteger(o.points)||!inRange(o.points,0,2)||!lines(o.response)||!str(o.echo))fail('invalid optional outcome '+q.id);opts.add(o.id);}};
        checkOptions(q.options);
        if(own(q,'support')){
          const r=q.support;
          if(!q.crisis||!inRange(q.worldX,15,82)||!obj(r)||!str(r.person)||!Number.isInteger(r.warm)||!Number.isInteger(r.wary)||r.warm<=r.wary||!inRange(r.warm,-8,8)||!inRange(r.wary,-8,8)||!obj(q.variants)||Object.keys(q.variants).length!==2)fail('invalid crisis support '+q.id);
          for(const tone of ['warm','wary']){const v=q.variants[tone];if(!obj(v)||!lines(v.intro))fail('invalid crisis scene '+q.id);checkOptions(v.options);}
          if(r.previous){const prev=ep.sidequests.find(x=>x.id===r.previous.id), ids=new Set([...(prev?.options||[]),...Object.values(prev?.variants||{}).flatMap(v=>v.options)].map(o=>o.id));
            if(!prev||nodes[prev.anchor].chapter>=nodes[q.anchor].chapter||!Array.isArray(r.previous.positive)||!Array.isArray(r.previous.negative)||[...r.previous.positive,...r.previous.negative].some(id=>!ids.has(id))||new Set([...r.previous.positive,...r.previous.negative]).size!==r.previous.positive.length+r.previous.negative.length)fail('invalid prior crisis '+q.id);}
        }else if(own(q,'variants'))fail('unconditional variants '+q.id);
      }
    }
    if(own(ep,'fieldEvents')){
      if(!Array.isArray(ep.fieldEvents)||ep.fieldEvents.length>12)fail('invalid field events');
      const seen=new Set(),anchors=new Set();
      for(const f of ep.fieldEvents){
        if(!obj(f)||!str(f.id)||!/^[a-z0-9-]+$/.test(f.id)||seen.has(f.id)||anchors.has(f.anchor)||!nodes[f.anchor]?.next||
          !['wind','carry','search','lantern','escort'].includes(f.type)||!['title','speaker','call','hint','success','memory'].every(k=>str(f[k]))||
          !inRange(f.trigger,8,55)||!inRange(f.seconds,10,90)||f.points!==1||!Array.isArray(f.targets)||f.targets.length<2||f.targets.length>4||
          f.targets.some(t=>!obj(t)||!str(t.label)||!['paper','book','desk','envelope','lantern','escort'].includes(t.kind)||!inRange(t.x,20,83)||own(t,'drift')&&!inRange(t.drift,0,5)))fail('invalid field incident '+f?.id);
        seen.add(f.id);anchors.add(f.anchor)
      }
    }
    const links=new Map();
    for(const [id,n] of Object.entries(nodes)){
      const at=id+': ';
      if(!str(id)||!obj(n)) fail(at+'invalid node');
      const types=mode(n);
      if(types.length!==1) fail(at+'exactly one of next/choice/action/branch/end is required');
      const type=types[0];
      if(!SHOTS.has(n.shot)||typeof n.speaker!=='string'||typeof n.line!=='string') fail(at+'invalid shot, speaker or line');
      if(n.v06Added&&(type!=='next'||own(n,'set')||!n.dramatized))fail(at+'inserted legacy-migration beat must be deterministic');
      if(own(n,'chapter')&&![1,2,3,4,5].includes(n.chapter))fail(at+'invalid chapter');
      if(own(n,'travel')&&(type!=='next'||!obj(n.travel)||!['street','courtyard','federation','school','archive'].includes(n.travel.route)||!str(n.travel.objective)))fail(at+'invalid travel route');
      if(own(n,'chapterEnd')&&(type!=='next'||!obj(n.chapterEnd)||!str(n.chapterEnd.title)||!str(n.chapterEnd.summary)))fail(at+'invalid chapter recap');
      if(own(n,'echo')&&(!str(n.echo)||type!=='next'))fail(at+'invalid memory echo');
      if(own(n,'event')&&(!str(n.event)||type!=='next'))fail(at+'invalid incident entry');
      if(own(n,'location')&&!str(n.location))fail(at+'location must be nonempty');
      if(own(n,'fact')&&(!str(n.fact)||!own(facts,n.fact))) fail(at+'unknown fact '+n.fact);
      if(own(n,'set')&&!effectsValid(n.set))fail(at+'invalid stat deltas');
      const targets=[];
      if(type==='next') targets.push(n.next);
      if(type==='choice'||type==='action'){
        const c=n[type];
        if(!obj(c)||!str(c.prompt)||!Array.isArray(c.options)||!c.options.length)fail(at+'missing prompt or options');
        const seen=new Set();
        for(const o of c.options){
          if(!obj(o)||!str(o.id)||seen.has(o.id)||!str(o.label))fail(at+'invalid or duplicate option id');
          seen.add(o.id);targets.push(o.next);
          if(own(o,'effects')&&!effectsValid(o.effects))fail(at+'invalid option effects '+o.id);
          if(own(o,'flag')&&!str(o.flag))fail(at+'invalid option flag '+o.id);
          if(own(o,'feedback')&&!str(o.feedback))fail(at+'invalid option feedback '+o.id);
          if(own(o,'ripples')&&(!Array.isArray(o.ripples)||o.ripples.length>3||o.ripples.some(m=>!obj(m)||!str(m.person)||!['warm','wary','neutral'].includes(m.tone)||!str(m.text))||new Set(o.ripples.map(m=>m.person)).size!==o.ripples.length))fail(at+'invalid secondary memory '+o.id);
          if(own(o,'memory')&&(!obj(o.memory)||!str(o.memory.person)||!['warm','wary','neutral'].includes(o.memory.tone)||!str(o.memory.text)))fail(at+'invalid memory '+o.id);
          if(type==='action'&&(!inRange(o.x,0,100)||!inRange(o.y,0,100)))fail(at+'invalid action hotspot '+o.id);
          if(own(o,'hotspotLabel')&&(type!=='action'||!str(o.hotspotLabel)))fail(at+'invalid hotspot label '+o.id);
        }
        if(own(c,'seconds')&&(!inRange(c.seconds,0.01,600)||!seen.has(c.default)))fail(at+'timed decision requires valid seconds and a safe default');
        if(own(c,'default')&&!seen.has(c.default))fail(at+'invalid default');
        if(own(n,'migrationDefault')&&(!seen.has(n.migrationDefault)||!str(n.migrationAfter)||!own(nodes,n.migrationAfter)||n.migrationAfter===id))fail(at+'invalid legacy decision default');
      }
      if(type==='branch'){
        if(!Array.isArray(n.branch)||!n.branch.length||!own(n,'fallback'))fail(at+'branch requires cases and fallback');
        for(const b of n.branch){
          if(!obj(b)||!obj(b.if)||!Object.keys(b.if).length)fail(at+'invalid branch predicate');
          for(const [k,v] of Object.entries(b.if)){
            if(k==='flag'||k==='flagNot'){if(!str(v))fail(at+'invalid flag predicate');}
            else if(k==='flagsAll'||k==='flagsAny'){if(!Array.isArray(v)||v.length<1||v.length>12||v.some(x=>!str(x))||new Set(v).size!==v.length)fail(at+'invalid multi-flag predicate');}
            else if(k==='bondGte'||k==='bondLte'){if(!obj(v)||!str(v.person)||!finite(v.value)||Math.abs(v.value)>100)fail(at+'invalid relationship predicate');}
            else if(k==='trustGte'||k==='lightGte'||k==='recordGte'){if(!finite(v))fail(at+'invalid stat predicate');}
            else if(k==='sideBonusGte'){if(!Array.isArray(ep.sidequests)||!Number.isInteger(v)||!inRange(v,1,ep.sidequests.length*2+(ep.fieldEvents||[]).length))fail(at+'invalid optional journey threshold');}
            else fail(at+'unknown branch predicate '+k);
          }
          targets.push(b.next);
        }
        targets.push(n.fallback);
      }else if(own(n,'fallback'))fail(at+'fallback without branch');
      if(type==='end'&&(!obj(n.end)||!str(n.end.title)||!str(n.end.summary)))fail(at+'invalid ending');
      for(const target of targets)if(!str(target)||!own(nodes,target))fail(at+'unknown target '+target);
      links.set(id,targets);
    }
    // The episode is finite; no unreachable or cycling node can silently trap a player.
    const active=new Set(),done=new Set();
    function visit(id){
      if(active.has(id))fail('cycle detected at '+id);
      if(done.has(id))return;
      active.add(id);for(const next of links.get(id))visit(next);
      active.delete(id);done.add(id);
    }
    visit(ep.start);
    if(done.size!==nodeIds.length) fail('unreachable node(s): '+nodeIds.filter(id=>!done.has(id)).join(', '));
    return true;
  }
  function apply(s,d){
    if(!d)return;
    for(const k of STAT_KEYS)if(own(d,k))s.stats[k]=clip(s.stats[k]+d[k],STAT_RANGE[k]);
  }
  function bond(s,person){let value=0;for(const h of s.history)for(const m of [...(h.memory?[h.memory]:[]),...(h.ripples||[])])if(m.person===person)value+=m.tone==='warm'?1:m.tone==='wary'?-1:0;return value;}
  // Resolve a crisis from what had actually happened at its location, never
  // from later decisions. Its variant-specific option IDs are canonical.
  function resolveQuest(ep,s,q){
    if(!q?.support||!s)return q;
    const ix=s.visited.indexOf(q.anchor);if(ix<0)return q;
    const past=new Set(s.visited.slice(0,ix)),r=q.support;
    let score=bond({history:s.history.filter(h=>past.has(h.node))},r.person),priorEcho='';
    if(r.previous){
      const prev=(ep.sidequests||[]).find(p=>p.id===r.previous.id);
      if(prev&&past.has(prev.anchor)){
        const previous=resolveQuest(ep,s,prev),id=s.sidequests?.[prev.id];
        const outcome=previous.options.find(o=>o.id===id);if(outcome){score+=r.previous.positive.includes(id)?1:r.previous.negative.includes(id)?-1:0;priorEcho=outcome.echo;}
      }
    }
    const tone=score>=r.warm?'warm':score<=r.wary?'wary':'neutral';
    return {...q,...(q.variants[tone]||{}),tone,priorEcho};
  }
  function sideAt(ep,node,s=null){return (ep.sidequests||[]).filter(q=>q.anchor===node).map(q=>resolveQuest(ep,s,q));}
  function sideResults(ep,s){
    return (ep.sidequests||[]).flatMap(base=>{
      if(!s.visited.includes(base.anchor)||!obj(s.sidequests)||!own(s.sidequests,base.id))return [];
      const q=resolveQuest(ep,s,base),outcome=q.options.find(o=>o.id===s.sidequests[q.id]);
      return outcome?[{quest:q,outcome,chapter:ep.nodes[q.anchor].chapter}]:[];
    });
  }
  function fieldAt(ep,node){return (ep.fieldEvents||[]).find(f=>f.anchor===node)||null;}
  function fieldResults(ep,s){return (ep.fieldEvents||[]).filter(f=>s.visited.includes(f.anchor)&&obj(s.fieldEvents)&&s.fieldEvents[f.id]==='complete').map(f=>({event:f,chapter:ep.nodes[f.anchor].chapter}));}
  function completeField(ep,s,id,expectedNode=s.node){
    if(s.finished||s.node!==expectedNode||fieldAt(ep,s.node)?.id!==id||obj(s.fieldEvents)&&own(s.fieldEvents,id))return false;
    if(!obj(s.fieldEvents))s.fieldEvents={};s.fieldEvents[id]='complete';return true;
  }
  function validField(ep,s){return !own(s,'fieldEvents')||obj(s.fieldEvents)&&Object.keys(s.fieldEvents).length<=(ep.fieldEvents||[]).length&&Object.entries(s.fieldEvents).every(([id,v])=>v==='complete'&&(ep.fieldEvents||[]).some(f=>f.id===id&&s.visited.includes(f.anchor)));}
  function sideBonus(ep,s){return sideResults(ep,s).reduce((sum,r)=>sum+r.outcome.points,0)+fieldResults(ep,s).reduce((sum,r)=>sum+r.event.points,0);}
  function chooseSide(ep,s,id,option,expectedNode=s.node){
    if(s.finished||s.node!==expectedNode)return false;
    const q=sideAt(ep,s.node,s).find(q=>q.id===id);
    if(!q||!q.options.some(o=>o.id===option)||obj(s.sidequests)&&own(s.sidequests,id))return false;
    if(!obj(s.sidequests))s.sidequests={};
    s.sidequests[id]=option;return true;
  }
  function validSide(ep,s){
    if(!own(s,'sidequests'))return true;
    if(!obj(s.sidequests)||Object.keys(s.sidequests).length>(ep.sidequests||[]).length)return false;
    return Object.entries(s.sidequests).every(([id,option])=>(ep.sidequests||[]).some(q=>q.id===id&&s.visited.includes(q.anchor)&&resolveQuest(ep,s,q).options.some(o=>o.id===option)));
  }
  // Replay optional decisions precisely when their location was visited. Never
  // trust a stored numerical bonus, nor allow an unvisited / repeated encounter.
  function replaySide(ep,replay,saved){
    for(const q of sideAt(ep,replay.node)){
      if(obj(saved.sidequests)&&own(saved.sidequests,q.id)&&!chooseSide(ep,replay,q.id,saved.sidequests[q.id],replay.node))return false;
    }
    const field=fieldAt(ep,replay.node);if(field&&obj(saved.fieldEvents)&&own(saved.fieldEvents,field.id)&&!completeField(ep,replay,field.id,replay.node))return false;
    return true;
  }
  function matches(ep,s,p){
    return Object.entries(p).every(([k,v])=>{
      switch(k){
        case 'flag':return s.flags.includes(v);
        case 'flagNot':return !s.flags.includes(v);
        case 'flagsAll':return v.every(f=>s.flags.includes(f));
        case 'flagsAny':return v.some(f=>s.flags.includes(f));
        case 'trustGte':return s.stats.trust>=v;
        case 'recordGte':return s.stats.record>=v;
        case 'bondGte':return bond(s,v.person)>=v.value;
        case 'bondLte':return bond(s,v.person)<=v.value;
        case 'lightGte':return s.stats.light>=v;
        case 'sideBonusGte':return sideBonus(ep,s)>=v;
        default:return false;
      }
    });
  }
  function enter(ep,s,id){
    const n=ep.nodes[id];
    s.node=id;s.visited.push(id);s.remaining=null;s.finished=false;
    apply(s,n.set);
    if(n.fact&&!s.facts.includes(n.fact))s.facts.push(n.fact);
    if(n.branch){
      const next=n.branch.find(b=>matches(ep,s,b.if))?.next??n.fallback;
      // Validated acyclic graph bounds recursion by episode size.
      return enter(ep,s,next);
    }
    if(n.end)s.finished=true;
    else if(finite(choiceOf(n)?.seconds))s.remaining=choiceOf(n).seconds;
  }
  function create(ep){
    validateEpisode(ep);
    const s={version:VERSION,node:null,stats:{trust:0,light:45,record:0},
      facts:[],flags:[],history:[],visited:[],remaining:null,finished:false};
    enter(ep,s,ep.start);return s;
  }
  const current=(ep,s)=>ep.nodes[s.node];
  function timing(ep,s){
    const c=choiceOf(current(ep,s));
    return c&&finite(c.seconds)?c:null;
  }
  function advance(ep,s,expectedNode=s.node){
    if(s.finished||s.node!==expectedNode)return false;
    const n=current(ep,s);
    if(!n||!n.next)return false;
    enter(ep,s,n.next);return true;
  }
  function choose(ep,s,id,timedOut=false,expectedNode=s.node){
    if(s.finished||s.node!==expectedNode||typeof timedOut!=='boolean')return false;
    const n=current(ep,s),c=choiceOf(n);
    if(!c)return false;
    const o=c.options.find(o=>o.id===id);
    if(!o)return false;
    if(timedOut&&(!timing(ep,s)||id!==c.default||s.remaining!==0))return false;
    const node=s.node;
    apply(s,o.effects);
    if(o.flag&&!s.flags.includes(o.flag))s.flags.push(o.flag);
    s.history.push({node,id:o.id,label:o.label,feedback:o.feedback??'',timedOut,...(o.memory?{memory:{...o.memory}}:{}),...(o.ripples?{ripples:o.ripples.map(m=>({...m}))}:{})});
    enter(ep,s,o.next);return true;
  }
  function tick(ep,s,deltaSeconds,enabled=true){
    if(!enabled||s.finished||!finite(deltaSeconds)||deltaSeconds<=0)return false;
    const c=timing(ep,s);
    if(!c||!finite(s.remaining))return false;
    s.remaining=Math.max(0,s.remaining-deltaSeconds);
    return s.remaining===0?choose(ep,s,c.default,true,s.node):false;
  }
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  function validateState(ep,s){
    try{
      if(!obj(s)||s.version!==VERSION||!str(s.node)||!own(ep.nodes,s.node)||!obj(s.stats)||typeof s.finished!=='boolean')return false;
      if(Object.keys(s.stats).length!==STAT_KEYS.length||STAT_KEYS.some(k=>!own(s.stats,k)||!inRange(s.stats[k],...STAT_RANGE[k])))return false;
      if(!Array.isArray(s.visited)||!s.visited.length||s.visited.length>Object.keys(ep.nodes).length||new Set(s.visited).size!==s.visited.length||!s.visited.every(id=>own(ep.nodes,id)))return false;
      if(!Array.isArray(s.history)||s.history.length>s.visited.length||!Array.isArray(s.flags)||!Array.isArray(s.facts)||!validSide(ep,s)||!validField(ep,s))return false;
      // Replay the saved route, not untrusted fields. This checks every earlier
      // choice, flag, stat delta, unlocked fact, ending and visited branch.
      const replay=create(ep);
      let hi=0;
      const prefix=()=>replay.visited.length<=s.visited.length&&replay.visited.every((id,i)=>id===s.visited[i]);
      if(!prefix())return false;
      while(replay.visited.length<s.visited.length){
        if(!replaySide(ep,replay,s))return false;
        const n=current(ep,replay),c=choiceOf(n);
        if(c){
          const h=s.history[hi++];
          if(!obj(h)||h.node!==replay.node||typeof h.timedOut!=='boolean')return false;
          if(h.timedOut)replay.remaining=0;
          if(!choose(ep,replay,h.id,h.timedOut,replay.node))return false;
        }else if(!advance(ep,replay,replay.node))return false;
        if(!prefix())return false;
      }
      if(!replaySide(ep,replay,s)||!eq(Object.entries(replay.sidequests||{}).sort(),Object.entries(s.sidequests||{}).sort())||!eq(Object.entries(replay.fieldEvents||{}).sort(),Object.entries(s.fieldEvents||{}).sort()))return false;
      if(hi!==s.history.length||replay.node!==s.node||replay.finished!==s.finished||
        !STAT_KEYS.every(k=>replay.stats[k]===s.stats[k])||!eq(replay.facts,s.facts)||!eq(replay.flags,s.flags)||
        replay.history.length!==s.history.length)return false;
      for(let i=0;i<replay.history.length;i++){
        const a=replay.history[i],b=s.history[i];
        if(!obj(b)||Object.keys(a).some(k=>!eq(a[k],b[k])))return false;
      }
      const c=timing(ep,replay);
      return c?inRange(s.remaining,0,c.seconds):s.remaining===null;
    }catch{return false;}
  }
  function migrateFirstChapter(ep,legacy){
    try{
      if(!obj(legacy)||legacy.version!==1||!Array.isArray(legacy.visited)||!Array.isArray(legacy.history))return null;
      const migrated=JSON.parse(JSON.stringify(legacy));
      if(!migrated.visited.every(id=>ep.nodes[id]?.chapter===1))return null;
      for(const h of migrated.history){
        const option=choiceOf(ep.nodes[h.node])?.options?.find(o=>o.id===h.id);
        if(option?.memory)h.memory={...option.memory};
      }
      if(ep.nodes[migrated.node]?.chapterEnd)migrated.finished=false;
      return validateState(ep,migrated)?migrated:null;
    }catch{return null;}
  }
  // v0.6 inserted only deterministic, zero-effect story beats. Reconstruct the
  // exact canonical state from older choice IDs, then verify the OLD path and
  // every saved field after removing only explicitly marked new beats/facts.
  // This preserves v0.4 and v0.5 progress without trusting user-supplied stats.
  function migrateExpanded(ep,legacy){
    try{
      if(!obj(legacy)||legacy.version!==VERSION||!own(ep.nodes,legacy.node)||ep.nodes[legacy.node].v06Added||
        !Array.isArray(legacy.visited)||!Array.isArray(legacy.history)||!Array.isArray(legacy.facts)||!Array.isArray(legacy.flags)||typeof legacy.finished!=='boolean'||!obj(legacy.stats))return null;
      if(legacy.visited.some(id=>!own(ep.nodes,id)||ep.nodes[id].v06Added))return null;
      const replay=create(ep);let hi=0,steps=0;
      while(replay.node!==legacy.node&&steps++<Object.keys(ep.nodes).length){
        const n=current(ep,replay),c=choiceOf(n);
        if(c){const h=legacy.history[hi++];if(!obj(h)||h.node!==replay.node||typeof h.timedOut!=='boolean')return null;
          if(h.timedOut)replay.remaining=0;if(!choose(ep,replay,h.id,h.timedOut,replay.node))return null;
        }else if(!advance(ep,replay,replay.node))return null;
      }
      if(replay.node!==legacy.node||hi!==legacy.history.length||
        !eq(replay.visited.filter(id=>!ep.nodes[id].v06Added),legacy.visited)||
        !eq(replay.facts.filter(id=>!ep.facts[id].v06Added),legacy.facts)||!eq(replay.flags,legacy.flags)||
        !eq(replay.stats,legacy.stats)||replay.finished!==legacy.finished&&!(legacy.finished&&ep.nodes[legacy.node].chapterEnd))return null;
      for(let i=0;i<replay.history.length;i++){
        const a=replay.history[i],b=legacy.history[i],option=choiceOf(ep.nodes[a.node])?.options.find(o=>o.id===a.id);
        const previous={...a,...(option?.legacyFeedback?{feedback:option.legacyFeedback}:{}),...(option?.legacyMemoryText&&a.memory?{memory:{...a.memory,text:option.legacyMemoryText}}:{})};
        if(!obj(b)||!Object.keys(a).every(k=>eq(a[k],b[k]))&&!Object.keys(previous).every(k=>eq(previous[k],b[k])))return null;
      }
      const c=timing(ep,replay);if(c?!inRange(legacy.remaining,0,c.seconds):legacy.remaining!==null)return null;
      replay.remaining=legacy.remaining;
      // Optional exploration IDs are filtered against the canonical route at
      // render time. They cannot affect campaign stats, history, or endings.
      if(obj(legacy.exploration))replay.exploration=JSON.parse(JSON.stringify(legacy.exploration));
      return validateState(ep,replay)?replay:null;
    }catch{return null;}
  }
  function migrateCampaign(ep,legacy){
    // Old completed endpoints become chapter recaps. If the old route crossed
    // an inserted scene, reconstruct it from the prior decisions and verify.
    try{
      if(validateState(ep,legacy))return JSON.parse(JSON.stringify(legacy));
      if(obj(legacy)&&legacy.finished===true&&ep.nodes[legacy.node]?.chapterEnd){
        const migrated=JSON.parse(JSON.stringify(legacy));migrated.finished=false;
        if(validateState(ep,migrated))return migrated;
      }
      return migrateExpanded(ep,legacy);
    }catch{return null;}
  }
  function migrateRevised(ep,priorEp,legacy){
    try{
      if(!priorEp)return null;
      const old=migrateCampaign(priorEp,legacy);if(!old)return null;
      const s=create(ep);let index=0,steps=0;
      while(steps++<Object.keys(ep.nodes).length){
        const n=current(ep,s),c=choiceOf(n),allChoices=index===old.history.length;
        if(allChoices&&s.node===old.node){if(c&&finite(old.remaining)&&finite(s.remaining))s.remaining=Math.min(s.remaining,old.remaining);break;}
        if(allChoices&&!old.finished&&old.visited.includes('y5-ending-gate')&&s.visited.includes('y5-ending-gate')&&n.shot.startsWith('ending-')&&!old.visited.includes(s.node))break;
        if(s.finished||allChoices&&n.chapterEnd&&(!old.finished&&priorEp.nodes[old.node]?.chapterEnd))break;
        if(allChoices&&n.chapter>priorEp.nodes[old.node].chapter)break;
        if(c){
          // Fill newly inserted decisions only when their old continuation
          // has already been visited. Retain old option IDs and identify
          // defaults in the journal.
          if(n.migrationDefault&&old.visited.includes(n.migrationAfter)&&old.history[index]?.node!==s.node){
            if(!choose(ep,s,n.migrationDefault,false,s.node))return null;
            s.history.at(-1).autoRestored=true;
            continue;
          }
          if(allChoices)break;
          const h=old.history[index++];if(h.node!==s.node||!c.options.some(o=>o.id===h.id))return null;
          if(h.timedOut){if(!timing(ep,s)||c.default!==h.id)return null;s.remaining=0;}
          if(!choose(ep,s,h.id,h.timedOut,s.node))return null;
          if(h.autoRestored===true&&n.migrationDefault===h.id)s.history.at(-1).autoRestored=true;
        }else if(!advance(ep,s,s.node))return null;
      }
      if(index!==old.history.length||!validateState(ep,s))return null;
      // Discovery IDs are separately canonicalized by the controller.
      if(obj(old.exploration))s.exploration=JSON.parse(JSON.stringify(old.exploration));
      return s;
    }catch{return null;}
  }
  function rewindChoice(ep,saved,target){
    try{
      if(!validateState(ep,saved)||!saved.history.some(h=>h.node===target)||!choiceOf(ep.nodes[target]))return null;
      const replay=create(ep);let hi=0,steps=0;
      while(replay.node!==target&&steps++<Object.keys(ep.nodes).length){
        if(!replaySide(ep,replay,saved))return null;
        const n=current(ep,replay),c=choiceOf(n);
        if(c){const h=saved.history[hi++];if(!h||h.node!==replay.node)return null;
          if(h.timedOut)replay.remaining=0;
          if(!choose(ep,replay,h.id,h.timedOut,replay.node))return null;
          if(h.autoRestored===true&&n.migrationDefault===h.id)replay.history.at(-1).autoRestored=true;
        }else if(!advance(ep,replay,replay.node))return null;
      }
      if(replay.node!==target||!validateState(ep,replay))return null;
      if(obj(saved.exploration))replay.exploration=Object.fromEntries(Object.entries(saved.exploration).filter(([id])=>replay.visited.includes(id)).map(([id,points])=>[id,JSON.parse(JSON.stringify(points))]));
      return replay;
    }catch{return null;}
  }
  globalThis.WolnamCinema=Object.freeze({
    VERSION,validateEpisode,create,restart:create,current,timing,bond,resolveQuest,sideAt,sideResults,sideBonus,chooseSide,fieldAt,fieldResults,completeField,validateState,migrateFirstChapter,migrateCampaign,migrateRevised,rewindChoice,advance,choose,tick
  });
})();
