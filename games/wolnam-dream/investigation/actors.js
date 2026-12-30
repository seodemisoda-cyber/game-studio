// Animation and resident simulation. The game owns interactions and story state.
// All route/pose calculations run deterministically without the DOM.
(() => {
  'use strict'
  const W=globalThis.WolnamWalk
  const nativeNPC=[-1,1,-1,1,1,-1,1,1]
  const nativeCast=[1,1,-1,-1,1,1,1,1]
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
  const phase=(m,size=3.2)=>Math.floor(m.stride/size)%4
  function heroPose(m,action=null,reduced=false){
    const dir=m.heading||'right',flip=m.facing<0?-1:1
    if(!m.moving){
      if(action==='reach')return {atlas:'hero-depth',frame:10,cols:4,rows:3,flip}
      if(action==='hold')return {atlas:'hero-depth',frame:11,cols:4,rows:3,flip}
      if(action==='read')return {atlas:'hero',frame:7,cols:4,rows:2,flip}
      if(dir==='toward'||dir==='away')return {atlas:'hero-depth',frame:dir==='toward'?8:9,cols:4,rows:3,flip:1}
      return {atlas:'hero',frame:0,cols:4,rows:2,flip}
    }
    if(dir==='toward'||dir==='away')return {atlas:'hero-depth',frame:(dir==='away'?4:0)+(reduced?0:phase(m)),cols:4,rows:3,flip:1}
    return {atlas:'hero-walk',frame:reduced?0:Math.floor(m.stride/1.6)%8,cols:4,rows:2,flip}
  }
  const width=atlas=>({'hero-walk':.5,'hero-depth':.5625,'npc-motion':.422,hero:.5,npc:.5}[atlas]??.5)
  const position=(p)=>({x:(p.frame%p.cols)*100/(p.cols-1),y:Math.floor(p.frame/p.cols)*100/(p.rows-1)})
  function create(caseData,story){
    const defs=story.patrols||[]
    return caseData.ambient.map((e,i)=>{
      const cfg=defs.find(p=>p.resident===i)
      const depth=W.clampDepth(e.bottom-caseData.floor,story.depth)
      const dir=cfg?.direction===-1?-1:1
      return {id:e.id,index:caseData.evidence.length+i,x:e.x,baseX:e.x,depth,bottom:e.bottom,size:e.size,frame:e.frame,
        native:nativeNPC[e.frame]||1,facing:nativeNPC[e.frame]*(e.facing||1),dir,baseFacing:nativeNPC[e.frame]*(e.facing||1),
        route:cfg?{min:cfg.min,max:cfg.max,speed:cfg.speed,type:cfg.type}:null,
        stride:0,moving:false,wait:cfg?.delay??1.5,greet:0,near:false}
    })
  }
  function tick(residents,dt,hero,{focus=null,active=true,urgent=false,reduced=false,attention=null,settle=false}={}){
    if(!active||dt<=0)return
    dt=clamp(dt,0,.1)
    for(const r of residents){
      const dx=hero.x-r.x,dz=hero.depth-r.depth,near=Math.abs(dx)<=8.6&&Math.abs(dz)<=3.5,lock=focus===r.index
      const engage=near||lock
      if(near&&!r.near)r.greet=2.3
      r.near=near;r.greet=Math.max(0,r.greet-dt)
      if(engage||urgent||reduced||!r.route){
        r.moving=false
        if(engage&&Math.abs(dx)>1.25)r.facing=dx>0?1:-1
        else if(urgent&&attention&&Math.abs(attention.x-r.x)>1.25)r.facing=attention.x>r.x?1:-1
        else if(!engage&&r.route&&!urgent&&!reduced)r.facing=r.dir
        else if(!engage&&!r.route)r.facing=r.baseFacing
        if(engage)r.wait=.55
        continue
      }
      // After the incident, walkers return to a meeting point within their established route.
      // When the player approaches, engagement always wins over movement.
      const meeting=(r.route.min+r.route.max)/2
      if(settle){const delta=meeting-r.x;if(Math.abs(delta)<.06){r.x=meeting;r.moving=false;continue}r.dir=delta<0?-1:1}
      else if(r.wait>0){r.wait=Math.max(0,r.wait-dt);r.moving=false;r.facing=r.dir;continue}
      const old=r.x,goal=settle?meeting:r.dir>0?r.route.max:r.route.min,
        speed=r.route.speed*W.scale(r.depth,hero.maxDepth,hero.perspective)
      r.x=clamp(r.x+r.dir*Math.min(Math.abs(goal-r.x),speed*dt),r.route.min,r.route.max)
      const moved=Math.abs(r.x-old)
      r.stride+=moved/W.scale(r.depth,hero.maxDepth,hero.perspective)
      r.moving=moved>.0001;r.facing=r.dir
      if(Math.abs(goal-r.x)<.001){if(!settle){r.dir*=-1;r.wait=1.1}r.moving=false}
    }
  }
  function residentPose(r,reduced=false){
    if(!r.route)return {atlas:'npc',frame:r.frame,cols:4,rows:2,flip:r.facing===r.native?1:-1}
    const scholar=r.route.type==='scholar'
    const f=r.moving&&!reduced?(scholar?4:0)+phase(r,1.25):r.greet>1.35?(scholar?11:10):(scholar?9:8)
    return {atlas:'npc-motion',frame:f,cols:4,rows:3,flip:r.facing<0?-1:1}
  }
  function castFlip(frame,actorX,heroX,previous=1,close=true){
    if(!close||Math.abs(heroX-actorX)<1.25)return previous
    const direction=heroX<actorX?-1:1
    return direction===(nativeCast[frame]||1)?1:-1
  }
  globalThis.WolnamActors={heroPose,position,width,create,tick,residentPose,castFlip,nativeNPC,nativeCast}
})()
