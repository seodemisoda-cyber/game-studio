// Continuous 2D walking, autonomous residents, optional field incidents.
(() => {
'use strict'
const D=globalThis.WC_WALK,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),frac=v=>((v%1)+1)%1;
const nearestFrame=(phase,frames=D.frames)=>{const half=frames.length/2,p=frac(phase)*2,t=p%1,group=frames.slice(Math.floor(p)*half,(Math.floor(p)+1)*half);return group.reduce((best,f)=>Math.abs(f.t-t)<Math.abs(best.t-t)?f:best)}
const cycle=route=>route.heroHeight*(route.cycleRatio||D.cycleRatio)*(16/9)/route.world*100
const width=(route,f)=>route.heroHeight*f.width*(16/9)/route.world*100
const foot=(route,f,x,face)=>x+width(route,f)*((f.contactX-.5)*face+f.dx*face/100)
function makeField(f,{completed=[],timed=true}={}){
 let phase=f?(completed.includes(f.id)?'complete':'waiting'):'absent',age=0,seconds=f?.seconds||0,carrying=false,escortX=f?.targets[0]?.x||0,escortMoving=false;
 const collected=new Set(phase==='complete'?f.targets.map((_,i)=>i):[]);
 if(f?.type==='escort'&&phase==='complete')escortX=f.targets[1].x-1;
 const target=(t,i)=>({...t,index:i,id:'field-'+f.id+'-'+i,type:'field',x:t.x+(f.type==='wind'?(t.drift||0)*Math.sin(age*1.4+i*2.2):0)});
 function visible(){if(!f||phase==='waiting'||phase==='absent'||phase==='expired')return [];
  if(f.type==='escort')return [{...target(f.targets[0],0),x:escortX,following:carrying||phase==='complete',walk:escortMoving},target(f.targets[1],1)];
  return f.targets.map(target).filter(t=>f.type==='lantern'||!collected.has(t.index)&&(f.type!=='carry'||(carrying?t.index===1:t.index===0)));
 }
 function usable(t){return phase==='active'&&!collected.has(t.index)&&(f.type!=='escort'||t.index===0&&!carrying)}
 function nearby(x){return visible().filter(t=>usable(t)&&Math.abs(x-t.x)<=4.8).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0]||null}
 function finish(){phase='complete';carrying=false;escortMoving=false;f.targets.forEach((_,i)=>collected.add(i))}
 function update(x,dt){
  if(!f||phase==='complete'||phase==='expired')return;
  if(phase==='waiting'&&x>=f.trigger){phase='active';return;}
  if(phase!=='active')return;
  age+=dt;if(timed){seconds=Math.max(0,seconds-dt);if(!seconds){phase='expired';escortMoving=false;return}}
  if(f.type==='escort'&&carrying){
   const dest=x>=f.targets[1].x-2?f.targets[1].x-1:clamp(x-5.5,f.targets[0].x,f.targets[1].x-1),delta=dest-escortX;
   escortMoving=Math.abs(x-escortX)<=18&&Math.abs(delta)>.1;
   if(escortMoving)escortX+=Math.sign(delta)*Math.min(Math.abs(delta),dt*10.4)
   if(escortX>=f.targets[1].x-3.5&&Math.abs(x-escortX)<=9)finish();
  }
 }
 function interact(id,x){const t=nearby(x);if(!t||t.id!==id)return null;
  if(f.type==='escort'){carrying=true;collected.add(0)}
  else{collected.add(t.index);if(f.type==='carry')carrying=t.index===0;if(collected.size===f.targets.length)finish()}
  return t;
 }
 function status(x){if(!f)return null;return {id:f.id,title:f.title,type:f.type,phase,seconds:timed?seconds:null,secondsMax:f.seconds,targets:visible().map(t=>({...t,done:collected.has(t.index)})),count:collected.size,total:f.targets.length,carrying,age,wait:f.type==='escort'&&carrying&&Math.abs(x-escortX)>18,nearby:nearby(x)}}
 return {update,interact,nearby,status,setTimed:v=>{timed=!!v}};
}
function residentPose(p,time){
 const span=p.to-p.from,leg=span/p.speed,period=leg*2+3.2,t=((time+p.offset)%period+period)%period,going=t<leg,restR=t>=leg&&t<leg+1.6,back=t>=leg+1.6&&t<leg*2+1.6;
 const travel=going?t*p.speed:back?(t-leg-1.6)*p.speed:0;
 const x=going?p.from+travel:back?p.to-travel:restR?p.to:p.from;
 const frame=(going||back)?p.row*4+Math.floor(travel/1.15)%4:8+p.row;
 return {x,frame,flip:(going||restR)?1:-1};
}
function makeSimulation(route,{completed=[],timed=true}={}){
 let x=route.start,facing=1,phase=.25,anchor=null,moving=false,arrived=false,elapsed=0,destination=null,reduced=false
 const input=new Set(),done=new Set(completed),field=makeField(route.field,{completed,timed}),frames=route.frames||D.frames
 const clearInput=()=>{input.clear();moving=false;anchor=null;destination=null}
 const setInput=(dir,on)=>{if(dir==='left'||dir==='right'){if(on){destination=null;input.add(dir)}else input.delete(dir)}}
 const exitPoint={id:'exit',type:'exit',kind:'talk',label:route.exit,x:route.exitX,frame:route.cast,atlas:route.exitAtlas,sdIndex:route.exitSDIndex};
 const selectable=[...route.points,exitPoint];
 const distance=p=>Math.abs(p.x-x);
 const inRange=p=>distance(p)<=(p.id==='exit'?8:5.2);
 const options=()=>[...selectable.filter(p=>!done.has(p.id)&&inRange(p)),field.nearby(x)].filter(Boolean).sort((a,b)=>distance(a)-distance(b));
 const approach=id=>{if(arrived)return false;const p=selectable.find(o=>o.id===id&&!done.has(o.id));if(!p)return false;clearInput();destination=p;return true};
 const nearby=()=>options()[0]||null
 function update(dt){
  if(arrived)return
  dt=clamp(Number(dt)||0,0,.1);elapsed+=dt
  if(destination&&inRange(destination)){destination=null;moving=false;anchor=null;}
  const dir=destination?Math.sign(destination.x-x):Number(input.has('right'))-Number(input.has('left'))
  if(!dir||!dt){if(!dir){moving=false;anchor=null}field.update(x,dt);return}
  const old=x;x=clamp(x+dir*.38/route.world*100*dt,3,route.end)
  const dx=Math.abs(x-old)
  if(dx<1e-8){moving=false;anchor=null;field.update(x,dt);return}
  if(!moving||facing!==dir||anchor===null){phase=.17;anchor=foot(route,nearestFrame(phase,frames),old,dir)}
  const before=phase,after=phase+dx/cycle(route)
  if(Math.floor(after*2)>Math.floor(before*2)){
   const boundary=Math.floor(after*2)/2,fraction=(boundary-before)/(after-before)
   anchor=foot(route,nearestFrame(frac(boundary+.000001),frames),old+(x-old)*fraction,dir)
  }
  phase=frac(after);facing=dir;moving=true;field.update(x,dt)
  // Arrival is confirmed only by talking to the main NPC. Walking alone never changes story state.
 }
 function pose(){
  if(!moving){const rest=(!reduced&&elapsed%4.8>4.64?route.idleBlink:null)||route.idle;return rest?{...rest,dx:rest.dx*facing,idle:true,flip:facing}:{idle:true,flip:facing}}
  const f=nearestFrame(phase,frames),w=width(route,f);
  const offset=anchor===null?f.dx*facing:clamp(100*((anchor-x)/w-(f.contactX-.5)*facing),f.dx*facing-22,f.dx*facing+22)
  return {idle:false,frame:f.frame,rect:f.rect,atlasW:f.atlasW,atlasH:f.atlasH,flip:facing,dx:offset,dy:f.dy,height:f.factor}
 }
 const getState=()=>({x,facing,phase,moving,arrived,nearby:nearby(),elapsed,field:field.status(x),patrols:(route.patrols||[]).map(p=>residentPose(p,elapsed)),pose:pose(),camera:clamp(x-100/(route.world/(16/9))*.47,0,100-100/(route.world/(16/9)))})
 return {update,getState,setInput,clearInput,approach,setReducedMotion:v=>{reduced=!!v},setTimed:field.setTimed,mark:id=>done.add(id),
  interact:id=>{if(arrived)return null;const p=id?options().find(o=>o.id===id):nearby();if(!p)return null;facing=Math.sign(p.x-x)||facing;clearInput();if(p.type==='exit'){arrived=true;return p}return p.type==='field'?field.interact(p.id,x):p}}
}
const sdVars=(index)=>{
 const p=D.sdCast[index]||D.sdCast[7],[x,y,w,h]=p.rect;
 return {'--sprite-size':100*p.atlasW/w+'% '+100*p.atlasH/h+'%','--sprite-pos':100*x/(p.atlasW-w)+'% '+100*y/(p.atlasH-h)+'%','--sprite-ratio':w+'/'+h,'--sprite-image':'var(--walk-sd-cast)'};
}
const spriteMarkup=(index,flip=1)=>'<span class="walk-sprite walk-sd-sprite" style="'+Object.entries({...sdVars(index),'--flip':flip}).map(([k,v])=>k+':'+v).join(';')+'"></span>'
const html=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const residentCache=new WeakMap();
function residentDraw(el,frame,flip){if(!el)return;const key=frame+':'+flip;if(residentCache.get(el)===key)return;residentCache.set(el,key);const index=frame<8?8+frame:frame===8?9:13;for(const [k,v] of Object.entries(sdVars(index)))el.style.setProperty(k,v);el.style.setProperty('--flip',flip+'')}
function create(layer,route,options){
 const sim=makeSimulation(route,options),completed=new Set(options.completed||[])
 const root=options.document||document,el=id=>root.getElementById(id)
 const people=route.points.filter(p=>p.kind==='talk')
 const npc=(p,idx,ambient=false)=>{
  const height=p.height||.345,fall=ambient?2.8:0,flip=ambient&&idx%2?1:-1,isMain=p.id==='exit'
  return '<div class="walk-actor'+(ambient?' walk-ambient':isMain?' walk-main':p.crisis?' walk-talkable walk-crisis':' walk-talkable')+'" id="walk-npc-'+idx+'" style="--x:'+p.x+'%;--floor:'+(route.floor+fall)+'%;--height:'+(height*100)+'%;--breathe:'+(idx*.73)+'s"><span class="walk-shadow"></span>'+spriteMarkup(p.sdIndex,flip)+(ambient?'':'<button type="button" class="walk-target" data-action="walk-target" data-point="'+html(p.id)+'" aria-label="'+html(p.label)+'에게 다가가 대화하기"><span class="walk-person-name">'+html(p.label)+'</span><span class="walk-mark'+(completed.has(p.id)?' done':'')+'" id="walk-mark-'+idx+'">'+(completed.has(p.id)?'✓':isMain?'◆':p.crisis?'!':'·')+'</span></button>')+'</div>'
 }
 const exit={x:route.exitX,frame:route.cast,atlas:route.exitAtlas,label:route.exit,height:route.exitHeight||.355,sdIndex:route.exitSDIndex,id:'exit'}
 const all=[...people,...(route.ambient||[]).map(p=>({...p,height:p.height||.245})),exit]
 const patrols=(route.patrols||[]).map((p,i)=>'<div class="walk-actor walk-patrol" id="walk-patrol-'+i+'" style="--x:'+p.from+'%;--floor:'+(route.floor+5.5+i*1.5)+'%;--height:'+(p.height*100)+'%"><span class="walk-shadow"></span><span class="walk-resident-sprite" id="walk-patrol-sprite-'+i+'"></span></div>').join('');
 const eventProps=route.field?route.field.targets.map((t,i)=>'<div class="walk-field-prop field-'+t.kind+'" id="walk-field-'+i+'" hidden style="--x:'+t.x+'%;--floor:'+(route.floor+1)+'%">'+(t.kind==='escort'?'<span class="walk-resident-sprite" id="walk-escort-sprite"></span>':'<span class="field-item-art"></span>')+'<small>'+html(t.label)+'</small></div>').join(''):'';
 const fieldHud=route.field?'<div class="walk-field-hud" id="walk-field-hud" hidden><div><b id="walk-field-title"></b><span id="walk-field-count"></span></div><p id="walk-field-hint"></p><div class="walk-field-time" id="walk-field-time"><i></i></div></div>':'';
 layer.innerHTML='<div class="walk-world" id="walk-world" style="--world-width:'+(route.world/(16/9)*100)+'%;--floor:'+route.floor+'%;--walk-bg:var(--'+route.bg+')"><div class="walk-backdrop"></div><div class="walk-shade"></div>'+
 patrols+people.map((p,i)=>npc(p,i)).join('')+(route.ambient||[]).map((p,i)=>npc({...p,height:p.height||.245},people.length+i,true)).join('')+
 npc(exit,all.length-1)+'<div class="walk-exit-sign" style="--x:'+route.exitX+'%">주요 인물 · 대화 <span>E</span></div>'+
 route.points.filter(p=>p.kind==='inspect').map((p,i)=>'<button type="button" class="walk-object" data-action="walk-target" data-point="'+html(p.id)+'" aria-label="'+html(p.label)+' 살펴보기" style="--x:'+p.x+'%;--floor:'+(route.floor+9)+'%"><span id="walk-object-'+i+'" class="walk-object-gem'+(completed.has(p.id)?' done':'')+'">✧</span><small>'+html(p.label)+'</small></button>').join('')+
 eventProps+'<div id="walk-hero" class="walk-actor walk-hero" style="--x:'+route.start+'%;--floor:'+route.floor+'%;--height:'+(route.heroHeight*100)+'%"><span class="walk-shadow"></span><span id="walk-hero-sprite" class="walk-hero-sprite"></span><span class="walk-carry-badge" id="walk-carry-badge" hidden>공책</span></div></div>'+
 '<div class="walk-goal"><span>현재 목표</span><strong>'+html(route.goal)+'</strong></div>'+fieldHud+'<div id="travel-interaction" class="walk-interaction" hidden></div><div class="walk-touch"><button type="button" data-direction="left" aria-label="왼쪽으로 걷기">←</button><button type="button" data-direction="right" aria-label="오른쪽으로 걷기">→</button></div>'
 for(const [id,path] of Object.entries(D.assets))layer.style.setProperty('--'+id,'url("'+options.asset(id,path)+'")')
 const world=el('walk-world'),hero=el('walk-hero'),sprite=el('walk-hero-sprite')
 let lastFrame='',lastNear=null,lastField=completed.has(route.field?.id)?'complete':'waiting',sent=false
 function draw(){
  const s=sim.getState(),p=s.pose
  world?.style.setProperty('--camera',(-s.camera)+'%');hero?.style.setProperty('--x',s.x+'%')
  if(sprite){
   const key=(p.idle?'idle:':'walk:')+p.frame;
   if(lastFrame!==key){lastFrame=key;
    if(p.rect){const [x,y,w,h]=p.rect;sprite.style.setProperty('--sprite-image','var(--'+(p.atlas||route.gaitAsset||'walk-sd-hero')+')');sprite.style.setProperty('--sprite-size',(100*p.atlasW/w)+'% '+(100*p.atlasH/h)+'%');sprite.style.setProperty('--sprite-pos',(100*x/(p.atlasW-w))+'% '+(100*y/(p.atlasH-h))+'%');sprite.style.setProperty('--sprite-ratio',w+'/'+h);sprite.style.setProperty('--pose-height',(100*(p.height||p.factor))+'%')}
   }
   sprite.style.setProperty('--flip',String(p.flip));sprite.style.setProperty('--dx',(p.dx||0)+'%');sprite.style.setProperty('--dy',(p.dy||0)+'%')
  }
  people.forEach((p,i)=>{const actor=el('walk-npc-'+i);if(Math.abs(s.x-p.x)<9){const f=s.x<p.x?-1:1;actor?.style.setProperty('--face',String(f))} })
  s.patrols.forEach((p,i)=>{el('walk-patrol-'+i)?.style.setProperty('--x',p.x+'%');residentDraw(el('walk-patrol-sprite-'+i),p.frame,p.flip)});
  if(s.field){
   const f=s.field,hud=el('walk-field-hud'),active=f.phase==='active';
   if(hud){hud.hidden=!active;hud.dataset.kind=f.type}
   const title=el('walk-field-title'),count=el('walk-field-count'),hint=el('walk-field-hint'),time=el('walk-field-time');
   if(title)title.textContent=f.title;
   if(count)count.textContent=f.count+' / '+f.total;
   if(hint)hint.textContent=f.wait?'어르신이 따라오실 수 있게 돌아가서 기다려 주세요.':f.type==='carry'&&f.carrying?'공책을 들고 안쪽 책상까지 이동하세요.':route.field.hint;
   if(time){time.hidden=f.seconds===null;time.style.setProperty('--remaining',f.seconds===null?'100%':100*f.seconds/f.secondsMax+'%');time.dataset.urgent=f.seconds!==null&&f.seconds<7?'yes':'no'}
   route.field.targets.forEach((_,i)=>{const prop=el('walk-field-'+i),t=f.targets.find(t=>t.index===i);if(!prop)return;prop.hidden=!t||(!active&&f.type!=='lantern'&&!(f.type==='escort'&&f.phase==='complete'));if(t){prop.style.setProperty('--x',t.x+'%');prop.classList.toggle('field-done',t.done);prop.classList.toggle('field-near',f.nearby?.index===i);if(t.kind==='escort')residentDraw(el('walk-escort-sprite'),t.walk?4+Math.floor(s.elapsed*5)%4:9,t.following?1:-1)}});
   const badge=el('walk-carry-badge');if(badge)badge.hidden=!(active&&f.type==='carry'&&f.carrying);
   if(lastField!==f.phase){lastField=f.phase;options.onField?.(f)}
  }
  const next=s.nearby;
  [...people,exit].forEach((p,i)=>{const idx=p.id==='exit'?all.length-1:i;el('walk-npc-'+idx)?.classList.toggle('in-reach',next?.id===p.id)});
  if(lastNear!==next?.id){lastNear=next?.id;options.onStatus?.(s)}
  if(s.arrived&&!sent){sent=true;options.onArrive?.()}
 }
 draw()
 return {...sim,update(dt){sim.update(dt);draw()},clearInput(){sim.clearInput();draw()},interact(id){const p=sim.interact(id);draw();return p},mark(id){sim.mark(id);const index=people.findIndex(p=>p.id===id);if(index>=0){const mark=el('walk-mark-'+index);if(mark){mark.textContent='✓';mark.classList.add('done')}}else{const objectIndex=route.points.filter(p=>p.kind==='inspect').findIndex(p=>p.id===id);if(objectIndex>=0)el('walk-object-'+objectIndex)?.classList.add('done')}draw()},resize:draw,dispose:sim.clearInput}
}
globalThis.WolnamSidewalk=Object.freeze({makeSimulation,create,routeFor:id=>D.routes[id]||null,listInteractions:id=>(D.routes[id]?.points||[]).filter(p=>p.type==='observation'),nearestFrame,makeField,residentPose})
})()
