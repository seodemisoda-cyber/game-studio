// Continuous 2D walking in scene-height units. Pure simulation, no WebGL,
// no point-and-click map. A sprite's pose is distance-driven, not wall-clock.
(() => {
'use strict'
const D=globalThis.WC_WALK,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),frac=v=>((v%1)+1)%1;
const native=[-1,1,-1,1,1,-1,1,1],nativeCast=[1,1,-1,-1,1,1,1,1]
const nearestFrame=phase=>{const half=D.frames.length/2,p=frac(phase)*2,t=p%1,group=D.frames.slice(Math.floor(p)*half,(Math.floor(p)+1)*half);return group.reduce((best,f)=>Math.abs(f.t-t)<Math.abs(best.t-t)?f:best)}
const cycle=route=>route.heroHeight*D.cycleRatio*(16/9)/route.world*100
const width=(route,f)=>route.heroHeight*f.width*(16/9)/route.world*100
const foot=(route,f,x,face)=>x+width(route,f)*((f.contactX-.5)*face+f.dx*face/100)
function makeSimulation(route,{completed=[]}={}){
 let x=route.start,facing=1,phase=.25,anchor=null,moving=false,arrived=false,elapsed=0
 const input=new Set(),done=new Set(completed)
 const clearInput=()=>{input.clear();moving=false;anchor=null}
 const setInput=(dir,on)=>{if(dir==='left'||dir==='right'){if(on)input.add(dir);else input.delete(dir)}}
 const nearby=()=>route.points.filter(p=>!done.has(p.id)&&Math.abs(p.x-x)<=5.2).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0]||null
 function update(dt){
  if(arrived)return
  dt=clamp(Number(dt)||0,0,.1);elapsed+=dt
  const dir=Number(input.has('right'))-Number(input.has('left'))
  if(!dir||!dt){if(!dir){moving=false;anchor=null}return}
  const old=x;
  x=clamp(x+dir*.38/route.world*100*dt,3,route.end)
  const dx=Math.abs(x-old)
  if(dx<1e-8){moving=false;anchor=null;return}
  if(!moving||facing!==dir||anchor===null){phase=.17;anchor=foot(route,nearestFrame(phase),old,dir)}
  const before=phase,after=phase+dx/cycle(route)
  if(Math.floor(after*2)>Math.floor(before*2)){
   const boundary=Math.floor(after*2)/2,fraction=(boundary-before)/(after-before)
   anchor=foot(route,nearestFrame(frac(boundary+.000001)),old+(x-old)*fraction,dir)
  }
  phase=frac(after);facing=dir;moving=true
  if(x>=route.end-1e-7){arrived=true;clearInput()}
 }
 function pose(){
  if(!moving)return {idle:true,flip:facing}
  const f=nearestFrame(phase),w=width(route,f);
  const offset=anchor===null?f.dx*facing:clamp(100*((anchor-x)/w-(f.contactX-.5)*facing),f.dx*facing-22,f.dx*facing+22)
  return {idle:false,frame:f.frame,rect:f.rect,atlasW:f.atlasW,atlasH:f.atlasH,flip:facing,dx:offset,dy:f.dy,height:f.factor}
 }
 const getState=()=>({x,facing,phase,moving,arrived,nearby:nearby(),elapsed,pose:pose(),camera:clamp(x-100/(route.world/(16/9))*.47,0,100-100/(route.world/(16/9)))})
 return {update,getState,setInput,clearInput,setReducedMotion:()=>{},mark:id=>done.add(id),
  interact:id=>{if(arrived)return null;const p=nearby();if(!p||(id&&p.id!==id))return null;facing=Math.sign(p.x-x)||facing;clearInput();return p}}
}
const spriteMarkup=(frame,atlas,flip=1)=>'<span class="walk-sprite" style="--frame-x:'+(frame%4)*100/3+'%;--frame-y:'+Math.floor(frame/4)*100+'%;--flip:'+flip+';--sprite-image:var(--'+atlas+')"></span>'
const html=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
function create(layer,route,options){
 const sim=makeSimulation(route,options),completed=new Set(options.completed||[])
 const root=options.document||document,el=id=>root.getElementById(id)
 const people=route.points.filter(p=>p.kind==='talk')
 const npc=(p,idx,ambient=false)=>{
  const atlas=p.atlas||'walk-npc',nativeFace=(atlas==='walk-cast'?nativeCast:native)[p.frame]||1
  const height=p.height||.45,fall=ambient?2.8:0,flip=(ambient&&idx%2?1:-1)/nativeFace
  return '<div class="walk-actor'+(ambient?' walk-ambient':'')+'" id="walk-npc-'+idx+'" style="--x:'+p.x+'%;--floor:'+(route.floor+fall)+'%;--height:'+(height*100)+'%;--breathe:'+(idx*.73)+'s"><span class="walk-shadow"></span>'+spriteMarkup(p.frame,atlas,flip)+(ambient?'':'<span class="walk-person-name">'+html(p.label)+'</span><span class="walk-mark'+(completed.has(p.id)?' done':'')+'" id="walk-mark-'+idx+'">'+(completed.has(p.id)?'✓':'·')+'</span>')+'</div>'
 }
 const exit={x:route.exitX,frame:route.cast,atlas:route.exitAtlas,label:route.exit,height:.50,id:'exit'}
 const all=[...people,...(route.ambient||[]).map(p=>({...p,height:.29})),exit]
 layer.innerHTML='<div class="walk-world" id="walk-world" style="--world-width:'+(route.world/(16/9)*100)+'%;--floor:'+route.floor+'%;--walk-bg:var(--'+route.bg+')"><div class="walk-backdrop"></div><div class="walk-shade"></div>'+
 people.map((p,i)=>npc(p,i)).join('')+(route.ambient||[]).map((p,i)=>npc({...p,height:.29},people.length+i,true)).join('')+
 npc(exit,all.length-1)+'<div class="walk-exit-sign" style="--x:'+route.exitX+'%">다음 이야기 <span>→</span></div>'+
 route.points.filter(p=>p.kind==='inspect').map((p,i)=>'<div class="walk-object" style="--x:'+p.x+'%;--floor:'+(route.floor+9)+'%"><span id="walk-object-'+i+'" class="walk-object-gem'+(completed.has(p.id)?' done':'')+'">✧</span><small>'+html(p.label)+'</small></div>').join('')+
 '<div id="walk-hero" class="walk-actor walk-hero" style="--x:'+route.start+'%;--floor:'+route.floor+'%;--height:'+(route.heroHeight*100)+'%"><span class="walk-shadow"></span><span id="walk-hero-sprite" class="walk-hero-sprite"></span></div></div>'+
 '<div class="walk-goal"><span>현재 목표</span><strong>'+html(route.goal)+'</strong></div><div id="travel-interaction" class="walk-interaction" hidden></div><div class="walk-touch"><button type="button" data-direction="left" aria-label="왼쪽으로 걷기">←</button><button type="button" data-direction="right" aria-label="오른쪽으로 걷기">→</button></div>'
 for(const [id,path] of Object.entries(D.assets))layer.style.setProperty('--'+id,'url("'+options.asset(id,path)+'")')
 const world=el('walk-world'),hero=el('walk-hero'),sprite=el('walk-hero-sprite')
 let lastFrame='',lastNear=null,sent=false
 function draw(){
  const s=sim.getState(),p=s.pose
  world?.style.setProperty('--camera',(-s.camera)+'%');hero?.style.setProperty('--x',s.x+'%')
  if(sprite){
   const key=p.idle?'idle':p.frame;
   if(lastFrame!==key){lastFrame=key;
    if(p.idle){sprite.style.setProperty('--sprite-image','var(--walk-hero)');sprite.style.setProperty('--sprite-size','400% 200%');sprite.style.setProperty('--sprite-pos','0% 0%');sprite.style.setProperty('--sprite-ratio','417/470');sprite.style.setProperty('--pose-height','100%')}
    else{const [x,y,w,h]=p.rect;sprite.style.setProperty('--sprite-image','var(--walk-gait)');sprite.style.setProperty('--sprite-size',(100*p.atlasW/w)+'% '+(100*p.atlasH/h)+'%');sprite.style.setProperty('--sprite-pos',(100*x/(p.atlasW-w))+'% '+(100*y/(p.atlasH-h))+'%');sprite.style.setProperty('--sprite-ratio',w+'/'+h);sprite.style.setProperty('--pose-height',(100*p.height)+'%')}
   }
   sprite.style.setProperty('--flip',String(p.flip));sprite.style.setProperty('--dx',(p.dx||0)+'%');sprite.style.setProperty('--dy',(p.dy||0)+'%')
  }
  // Close by, face the protagonist. Distant background actors stand naturally.
  people.forEach((p,i)=>{const actor=el('walk-npc-'+i);if(Math.abs(s.x-p.x)<9){const f=(s.x<p.x?-1:1)/(native[p.frame]||1);actor?.style.setProperty('--face',String(f))} })
  const next=s.nearby
  if(lastNear!==next?.id){lastNear=next?.id;options.onStatus?.(s)}
  if(s.arrived&&!sent){sent=true;options.onArrive?.()}
 }
 draw()
 return {...sim,update(dt){sim.update(dt);draw()},clearInput(){sim.clearInput();draw()},interact(id){const p=sim.interact(id);draw();return p},mark(id){sim.mark(id);const index=people.findIndex(p=>p.id===id);if(index>=0){const mark=el('walk-mark-'+index);if(mark){mark.textContent='✓';mark.classList.add('done')}}else{const objectIndex=route.points.filter(p=>p.kind==='inspect').findIndex(p=>p.id===id);if(objectIndex>=0)el('walk-object-'+objectIndex)?.classList.add('done')}draw()},resize:draw,dispose:sim.clearInput}
}
globalThis.WolnamSidewalk=Object.freeze({makeSimulation,create,routeFor:id=>D.routes[id]||null,listInteractions:id=>(D.routes[id]?.points||[]).filter(p=>p.type==='observation'),nearestFrame})
})()
