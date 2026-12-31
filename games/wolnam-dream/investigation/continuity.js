// Branch state is separate from historical records and encounter choices.
// Only completed reconciliation is persisted; outcomes are derived from choices.
(() => {
  'use strict'
  const blank=events=>({version:1,repaired:events.map(()=>false)})
  function choice(events,encounters,i){
    const id=encounters?.chapters?.[i]?.choice
    return events[i]?.choices.find(c=>c.id===id)||null
  }
  function normalize(events,encounters,raw,index=events.length-1){
    const result=blank(events)
    if(raw?.version!==1||!Array.isArray(raw.repaired)||raw.repaired.length!==events.length)return result
    result.repaired=events.map((_,i)=>i<=index&&raw.repaired[i]===true&&choice(events,encounters,i)?.risk===true)
    return result
  }
  function condition(events,encounters,state,i){
    const c=choice(events,encounters,i)
    if(!c)return encounters?.chapters?.[i]?.phase==='deferred'?'deferred':'open'
    if(c.risk)return state?.repaired?.[i]===true?'repaired':'fractured'
    return 'connected'
  }
  function repair(events,encounters,state,i){
    if(condition(events,encounters,state,i)!=='fractured'||!Array.isArray(state?.repaired))return false
    state.repaired[i]=true
    return true
  }
  function summary(events,encounters,state){
    const values=events.map((_,i)=>condition(events,encounters,state,i))
    const repaired=values.filter(v=>v==='repaired').length
    const fractured=values.filter(v=>v==='fractured').length
    return {repaired,fractured,light:repaired*.09,trust:repaired*2}
  }
  const resolved=(events,encounters,state,i)=>['connected','repaired'].includes(condition(events,encounters,state,i))
  globalThis.WolnamContinuity={blank,normalize,choice,condition,repair,summary,resolved}
})()
