// Percent-of-scene movement; independent of frame rate and display size.
(() => {
  const MIN=6,MAX=94,SPEED=18,RANGE=9,APPROACH=6.8
  const clamp=x=>Math.max(MIN,Math.min(MAX,x))
  const create=x=>({x:clamp(x),facing:1,distance:0,target:null,pending:null,moving:false})
  const stop=m=>{m.target=null;m.pending=null;m.moving=false}
  function go(m,x){m.target=clamp(x);m.pending=null}
  function nearest(m,evidence){let best=-1,d=RANGE;for(let i=0;i<evidence.length;i++){const delta=Math.abs(evidence[i].x-m.x);if(delta<=d){d=delta;best=i}}return best}
  function approach(m,evidence,i){
    const e=evidence[i];if(!e)return false
    stop(m)
    if(Math.abs(e.x-m.x)<=RANGE){m.facing=e.x<m.x?-1:1;return true}
    m.target=clamp(e.x+(m.x<e.x?-APPROACH:APPROACH));m.pending=i
    return false
  }
  function step(m,dt,axis=0){
    const old=m.x,elapsed=Math.max(0,Math.min(dt,.10))
    if(axis){m.target=null;m.pending=null;m.x=clamp(m.x+Math.sign(axis)*SPEED*elapsed);m.facing=Math.sign(axis)}
    else if(m.target!==null){
      const delta=m.target-m.x
      if(Math.abs(delta)>.0001)m.facing=Math.sign(delta)
      m.x=clamp(m.x+Math.sign(delta)*Math.min(Math.abs(delta),SPEED*elapsed))
    }
    const moved=Math.abs(m.x-old);m.moving=moved>.00001;m.distance+=moved
    let arrival=null
    if(m.target!==null&&Math.abs(m.x-m.target)<.001){arrival=m.pending;stop(m)}
    return arrival
  }
  const frame=m=>m.moving?[1,2,3,4][Math.floor(m.distance/1.9)%4]:0
  globalThis.WolnamWalk={MIN,MAX,SPEED,RANGE,create,clamp,stop,go,nearest,approach,step,frame}
})()
