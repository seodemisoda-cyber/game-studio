// Distance-matched hand-drawn walk clips. No jump frames or timer-based foot sliding.
// The atlas registration data is measured at the opaque hip and sole of each tile.
(() => {
  'use strict'
  const clips=globalThis.WOLNAM_ARCHIVE.gait
  const frac=n=>((n%1)+1)%1
  const cycleDistance=heroSize=>heroSize*(9/16)*.90*.76
  const create=(heroSize,stride=0)=>({cycle:cycleDistance(heroSize),phase:.20,previous:stride,active:false})
  function advance(g,m){
    const delta=Math.max(0,m.stride-g.previous)
    g.previous=m.stride
    if(!m.moving||delta<.00001){g.active=false;return 0}
    if(!g.active){g.phase=.20;g.active=true}
    const before=g.phase,after=before+delta/g.cycle
    const contacts=Math.floor(after*2)-Math.floor(before*2)
    g.phase=frac(after)
    return contacts
  }
  function pose(m,g,reduced=false){
    const dir=m.heading||'right',isDepth=dir==='toward'||dir==='away'
    const clip=clips[isDepth?dir:'side'],flip=isDepth?1:(m.facing<0?-1:1)
    const phase=reduced?.20:g?g.phase:frac(.20+m.stride/cycleDistance(48))
    const index=Math.min(clip.frames.length-1,Math.floor(frac(phase)*clip.frames.length))
    const f=clip.frames[index]
    return {atlas:clip.atlas,frame:f.frame,cols:clip.cols,rows:clip.rows,flip,width:clip.width,dx:f.dx*flip,dy:f.dy}
  }
  function reset(g,m){g.previous=m.stride;g.active=false;g.phase=.20}
  globalThis.WolnamGait={create,advance,pose,reset,cycleDistance}
})()
