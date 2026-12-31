// Perspective projection for a shallow 2.5D walkable corridor. Coordinates are
// percentages of the scene; depth changes apparent size and movement speed.
(() => {
  const MIN=6,MAX=94,DEPTH=14,SPEED=20,DEPTH_SPEED=8,RANGE=8,APPROACH=5.6
  const clamp=x=>Math.max(MIN,Math.min(MAX,x))
  const clampDepth=(z,max=DEPTH)=>Math.max(0,Math.min(max,z))
  const create=(x,maxDepth=DEPTH,perspective=.68)=>({x:clamp(x),depth:0,maxDepth,perspective,facing:1,heading:'right',distance:0,stride:0,target:null,targetDepth:null,pending:null,moving:false})
  const scale=(z,max=DEPTH,perspective=.68)=>1/(1+perspective*clampDepth(z,max)/max)
  const depthFactor=s=>.55+.45*s
  const layer=bottom=>Math.round(1000-bottom*10)
  const project=(m,floor,size)=>({bottom:floor+m.depth,size:size*scale(m.depth,m.maxDepth,m.perspective),layer:layer(floor+m.depth)})
  const stop=m=>{m.target=null;m.targetDepth=null;m.pending=null;m.moving=false}
  function go(m,x,depth=m.depth){m.target=clamp(x);m.targetDepth=clampDepth(depth,m.maxDepth);m.pending=null}
  const depthOf=(e,m)=>clampDepth(e.depth??0,m.maxDepth)
  const isNear=(m,e)=>!e.inactive&&Math.abs(e.x-m.x)<=(e.kind==='field'?5:RANGE)&&Math.abs(depthOf(e,m)-m.depth)<=(e.kind==='field'?2.4:3)
  function nearest(m,evidence){
    let best=-1,d=Infinity
    for(let i=0;i<evidence.length;i++){const e=evidence[i],delta=Math.abs(e.x-m.x)+Math.abs(depthOf(e,m)-m.depth)*1.5;if(isNear(m,e)&&delta<d){d=delta;best=i}}
    return best
  }
  // Pick the dominant direction in world units, not raw screen pixels.
  // Horizontal mirroring is preserved; front/back use their own artwork.
  function face(m,dx,dz=0){
    if(Math.abs(dx)<.001&&Math.abs(dz)<.001)return m.heading
    if(Math.abs(dz)*2.2>Math.abs(dx)){m.heading=dz>0?'away':'toward'}
    else {m.facing=dx<0?-1:1;m.heading=m.facing<0?'left':'right'}
    return m.heading
  }
  function approach(m,evidence,i){
    const e=evidence[i];if(!e||e.inactive)return false
    stop(m)
    if(isNear(m,e)){face(m,e.x-m.x,depthOf(e,m)-m.depth);return true}
    m.target=clamp(e.x+(m.x<e.x?-1:1)*(e.kind==='field'?2.5:APPROACH));m.targetDepth=depthOf(e,m);m.pending=i
    return false
  }
  function step(m,dt,axis=0,depthAxis=0){
    const old=m.x,z0=m.depth,elapsed=Math.max(0,Math.min(dt,.10)),viewScale=scale(m.depth,m.maxDepth,m.perspective),velocity=SPEED*viewScale,depthVelocity=DEPTH_SPEED*depthFactor(viewScale)
    if(axis||depthAxis){
      m.target=null;m.targetDepth=null;m.pending=null
      const norm=axis&&depthAxis?Math.SQRT1_2:1
      m.x=clamp(m.x+Math.sign(axis)*velocity*elapsed*norm)
      m.depth=clampDepth(m.depth+Math.sign(depthAxis)*depthVelocity*elapsed*norm,m.maxDepth)

    }else if(m.target!==null){
      const delta=m.target-m.x,dz=(m.targetDepth??m.depth)-m.depth

      const norm=Math.abs(delta)>.001&&Math.abs(dz)>.001?Math.SQRT1_2:1
      m.x=clamp(m.x+Math.sign(delta)*Math.min(Math.abs(delta),velocity*elapsed*norm))
      m.depth=clampDepth(m.depth+Math.sign(dz)*Math.min(Math.abs(dz),depthVelocity*elapsed*norm),m.maxDepth)
    }
    const dx=m.x-old,dz=m.depth-z0,moved=Math.hypot(dx,dz*1.5)
    m.moving=moved>.00001;m.distance+=moved
    if(m.moving){face(m,dx,dz);const s=scale((m.depth+z0)/2,m.maxDepth,m.perspective);m.stride+=Math.hypot(dx/s,dz*(SPEED/DEPTH_SPEED)/depthFactor(s))}

    let arrival=null
    if(m.target!==null&&Math.abs(m.x-m.target)<.001&&Math.abs(m.depth-(m.targetDepth??m.depth))<.001){arrival=m.pending;m.x=m.target;m.depth=m.targetDepth??m.depth;stop(m)}
    return arrival
  }
  const frame=m=>m.moving?[1,2,3,4][Math.floor(m.stride/1.9)%4]:0
  globalThis.WolnamWalk={MIN,MAX,DEPTH,SPEED,RANGE,create,clamp,clampDepth,scale,layer,project,stop,go,nearest,approach,step,frame,isNear,face}
})()
