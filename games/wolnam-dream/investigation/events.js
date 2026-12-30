// Dream encounters have their own save data. Only the choice ID is saved, never rewards.
(() => {
  'use strict'
  const phases=['idle','pending','deferred','resolved']
  const between=(value,max)=>Number.isFinite(value)&&value>=0&&value<=max
  const entry=(s,i)=>Number.isInteger(i)&&i>=0?s?.chapters?.[i]:null
  const pending=s=>s.chapters.some(c=>c.phase==='pending')
  function create(events,seed=Math.floor(Math.random()*0x100000000)){
    return {version:1,seed:seed>>>0,chapters:events.map(e=>({
      id:e.id,phase:'idle',choice:null,elapsed:0,distance:0
    }))}
  }
  function validate(events,s,index){
    if(!s||s.version!==1||!Number.isInteger(s.seed)||!between(s.seed,0xffffffff)||
       !Array.isArray(s.chapters)||s.chapters.length!==events.length||
       (index!==undefined&&(!Number.isInteger(index)||!between(index,events.length-1))))return false
    let awaiting=false
    return events.every((e,i)=>{
      const c=s.chapters[i]
      if(!c||c.id!==e.id||!phases.includes(c.phase)||!between(c.elapsed,1)||!between(c.distance,22))return false
      if(index!==undefined&&i>index&&(c.phase!=='idle'||c.elapsed||c.distance))return false
      if(c.phase==='pending'){
        if(awaiting||(index!==undefined&&i!==index))return false
        awaiting=true
      }
      return c.phase==='resolved'?e.choices.some(o=>o.id===c.choice):c.choice===null
    })
  }
  // Use force before entering a puzzle, so the encounter remains optional after deferral.
  function force(events,s,i){
    const c=entry(s,i)
    if(c?.phase!=='idle'||events[i]?.id!==c.id||pending(s))return null
    c.phase='pending'
    return events[i]
  }
  // The frame supplies seconds and distance travelled since the previous active frame.
  // Seeded thresholds only control the entrance. No deadline ever decides a choice.
  function step(events,s,i,{active,dt=0,distance=0,found=0}={}){
    const c=entry(s,i)
    if(active!==true||c?.phase!=='idle'||events[i]?.id!==c.id||!Number.isInteger(found)||found<1||
       !Number.isFinite(dt)||dt<0||!Number.isFinite(distance)||distance<0||pending(s))return null
    const roll=Math.imul(s.seed+i,0x9e3779b1)>>>0
    const walk=7+(roll>>>28),delay=.25+((roll>>>24)&15)*.04
    c.elapsed=Math.min(1,c.elapsed+Math.min(dt,.1))
    c.distance=Math.min(22,c.distance+distance)
    if(found>=2||(c.distance>=walk&&c.elapsed>=delay))return force(events,s,i)
    return null
  }
  function defer(s,i){
    const c=entry(s,i)
    if(c?.phase!=='pending')return false
    c.phase='deferred'
    return true
  }
  function resume(events,s,i){
    const c=entry(s,i)
    if(!c||events[i]?.id!==c.id)return null
    if(c.phase==='deferred'&&!pending(s))c.phase='pending'
    return c.phase==='pending'?events[i]:null
  }
  function choose(events,s,i,id){
    const c=entry(s,i)
    if(c?.phase!=='pending'||events[i]?.id!==c.id)return null
    const choice=events[i].choices.find(o=>o.id===id)
    if(!choice)return null
    c.phase='resolved'
    c.choice=id
    return choice
  }
  function summary(events,s){
    let light=0,trust=0,done=0
    events.forEach((e,i)=>{
      const c=entry(s,i)
      if(c?.phase!=='resolved'||c.id!==e.id)return
      const choice=e.choices.find(o=>o.id===c.choice)
      if(choice){light+=choice.light;trust+=choice.trust;done++}
    })
    return {light:Math.round(light*100)/100,trust,done}
  }
  globalThis.WolnamEvents={create,validate,step,force,defer,resume,choose,summary}
})()
