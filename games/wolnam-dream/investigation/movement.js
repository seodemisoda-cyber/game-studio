// Percent-of-scene movement; independent of frame rate and display size.
// Only the shallow walkable foreground strip is navigable; no jumping.
(() => {
  const MIN=6,MAX=94,DEPTH=5,SPEED=18,DEPTH_SPEED=6,RANGE=9,APPROACH=6.8
  const clamp=x=>Math.max(MIN,Math.min(MAX,x))
  const clampDepth=z=>Math.max(0,Math.min(DEPTH,z))
  const create=x=>({x:clamp(x),depth:0,facing:1,distance:0,target:null,targetDepth:null,pending:null,moving:false})
  const stop=m=>{m.target=null;m.targetDepth=null;m.pending=null;m.moving=false}
  function go(m,x,depth=m.depth){m.target=clamp(x);m.targetDepth=clampDepth(depth);m.pending=null}
  const depthOf=e=>clampDepth(e.depth??0)
  const isNear=(m,e)=>Math.abs(e.x-m.x)<=RANGE&&Math.abs(depthOf(e)-m.depth)<=3.4
  function nearest(m,evidence){
    let best=-1,d=Infinity
    for(let i=0;i<evidence.length;i++){const e=evidence[i],delta=Math.abs(e.x-m.x)+Math.abs(depthOf(e)-m.depth)*1.1;if(isNear(m,e)&&delta<d){d=delta;best=i}}
    return best
  }
  function approach(m,evidence,i){
    const e=evidence[i];if(!e)return false
    stop(m)
    if(isNear(m,e)){m.facing=e.x<m.x?-1:1;return true}
    m.target=clamp(e.x+(m.x<e.x?-APPROACH:APPROACH));m.targetDepth=depthOf(e);m.pending=i
    return false
  }
  function step(m,dt,axis=0,depthAxis=0){
    const old=m.x,z0=m.depth,elapsed=Math.max(0,Math.min(dt,.10))
    if(axis||depthAxis){
      m.target=null;m.targetDepth=null;m.pending=null
      const norm=axis&&depthAxis?Math.SQRT1_2:1
      m.x=clamp(m.x+Math.sign(axis)*SPEED*elapsed*norm)
      m.depth=clampDepth(m.depth+Math.sign(depthAxis)*DEPTH_SPEED*elapsed*norm)
      if(axis)m.facing=Math.sign(axis)
    }else if(m.target!==null){
      const delta=m.target-m.x,dz=(m.targetDepth??m.depth)-m.depth
      if(Math.abs(delta)>.0001)m.facing=Math.sign(delta)
      m.x=clamp(m.x+Math.sign(delta)*Math.min(Math.abs(delta),SPEED*elapsed))
      m.depth=clampDepth(m.depth+Math.sign(dz)*Math.min(Math.abs(dz),DEPTH_SPEED*elapsed))
    }
    const moved=Math.hypot(m.x-old,(m.depth-z0)*1.5);m.moving=moved>.00001;m.distance+=moved
    let arrival=null
    if(m.target!==null&&Math.abs(m.x-m.target)<.001&&Math.abs(m.depth-(m.targetDepth??m.depth))<.001){arrival=m.pending;stop(m)}
    return arrival
  }
  const frame=m=>m.moving?[1,2,3,4][Math.floor(m.distance/1.9)%4]:0
  globalThis.WolnamWalk={MIN,MAX,DEPTH,SPEED,RANGE,create,clamp,clampDepth,stop,go,nearest,approach,step,frame,isNear}
})()
