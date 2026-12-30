// Distance-driven gait with projected support-foot anchors.
// The simulation root / interactions never move because of artwork correction.
(() => {
 'use strict'
 const W=globalThis.WolnamWalk,meta=globalThis.WOLNAM_ARCHIVE.gait
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),frac=n=>((n%1)+1)%1
 const cycleDistance=heroSize=>heroSize*meta.cycleRatio
 const create=(heroSize,stride=0)=>({heroSize,cycle:cycleDistance(heroSize),phase:.17,previous:stride,active:false,heading:null,anchor:null,last:null,contact:0})
 const direction=m=>m.heading==='toward'||m.heading==='away'?m.heading:'side'
 const flipOf=m=>direction(m)==='side'&&m.facing<0?-1:1
 function sample(dir,phase){
  const c=meta[dir],half=c.frames.length/2,p=frac(phase)*2,i=Math.floor(p),t=p-i
  const frames=c.frames.slice(i*half,(i+1)*half)
  let f=frames[0],best=Infinity
  for(const a of frames){const error=Math.abs(a.t-t);if(error<best){best=error;f=a}}
  return f
 }
 const position=m=>({x:m.x,depth:m.depth,maxDepth:m.maxDepth,perspective:m.perspective,heading:m.heading,facing:m.facing})
 function dims(g,m,f){
  const size=g.heroSize*W.scale(m.depth,m.maxDepth,m.perspective)
  return {w:size*f.width,h:size*f.factor}
 }
 // Forward transform of the marked sole point in scene percentages; y is
 // measured from the bottom of the world (same as the depth coordinate).
 function foot(g,m,f,dx=f.dx*flipOf(m),dy=f.dy){
  const {w,h}=dims(g,m,f)
  return {x:m.x+w*((f.contactX-.5)*flipOf(m)+dx/100),y:m.depth+h*(1-f.contactY-dy/100)}
 }
 function plant(g,m,phase){g.anchor=foot(g,m,sample(direction(m),phase));g.contact++}
 function advance(g,m){
  const delta=Math.max(0,m.stride-g.previous),prev=g.last
  g.previous=m.stride;g.last=position(m)
  if(!m.moving||delta<.00001){g.active=false;g.anchor=null;return 0}
  const sameDirection=g.heading===m.heading
  if(!g.active||!sameDirection||!g.anchor||!prev){
   g.phase=.17;g.active=true;g.heading=m.heading;plant(g,m,g.phase)
   return 0
  }
  const before=g.phase,after=before+delta/g.cycle,contacts=Math.floor(after*2)-Math.floor(before*2)
  if(contacts>0){
   // Anchor the newly planted foot at the *interpolated* instant of contact,
   // not the end of a render frame. Cadence remains independent of frame rate.
   const cross=Math.floor(after*2)/2,ratio=clamp((cross-before)/(after-before),0,1)
   const at={...position(m),x:prev.x+(m.x-prev.x)*ratio,depth:prev.depth+(m.depth-prev.depth)*ratio}
   plant(g,at,frac(cross+.000001))
  }
  g.phase=frac(after);return contacts
 }
 function pose(m,g,reduced=false){
  const dir=direction(m),c=meta[dir],flip=flipOf(m)
  const phase=reduced?.17:g?g.phase:frac(.17+m.stride/cycleDistance(48))
  const f=sample(dir,phase),{rect,atlasW,atlasH}=f,[x,y,w,h]=rect
  let dx=f.dx*flip,dy=f.dy
  if(g?.active&&g.anchor&&g.heading===m.heading&&!reduced){
   const d=dims(g,m,f)
   const lockX=100*((g.anchor.x-m.x)/d.w-(f.contactX-.5)*flip)
   const lockY=100*(1-f.contactY-(g.anchor.y-m.depth)/d.h)
   // Dominant contact is exact within a safe correction envelope; on diagonals
   // respect body anatomy rather than dragging the whole sprite off the root.
   const horizontal=dir==='side'
   dx=clamp(lockX,dx-(horizontal?22:8),dx+(horizontal?22:8))
   dy=clamp(lockY,dy-(horizontal?8:15),dy+(horizontal?8:15))
  }
  return {atlas:c.atlas,frame:f.frame,flip,width:f.width,height:f.factor,dx,dy,mirrorLegs:f.mirrorLegs,
   uv:{x:x*100/(atlasW-w),y:y*100/(atlasH-h),sizeX:100*atlasW/w,sizeY:100*atlasH/h},contactX:f.contactX,contactY:f.contactY}
 }
 function measure(g,m,p){return foot(g,m,{width:p.width,factor:p.height,contactX:p.contactX,contactY:p.contactY},p.dx,p.dy)}
 function reset(g,m){g.previous=m.stride;g.active=false;g.phase=.17;g.anchor=null;g.heading=null;g.last=position(m)}
 globalThis.WolnamGait={create,advance,pose,reset,cycleDistance,sample,measure}
})()
