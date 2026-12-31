(() => {
  'use strict'
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
  const empty=cases=>({version:1,index:0,found:cases.map(()=>[]),results:cases.map(()=>null),finished:false})
  function validate(cases,s){
    if(!s||s.version!==1||!Number.isInteger(s.index)||s.index<0||s.index>=cases.length||
       typeof s.finished!=='boolean'||s.found?.length!==cases.length||s.results?.length!==cases.length)return false
    return cases.every((c,i)=>{
      const f=s.found[i],r=s.results[i],total=c.puzzle.type==='schedule'?1:c.puzzle.slots.length
      if(!Array.isArray(f)||new Set(f).size!==f.length||f.some(id=>!c.evidence.some(e=>e.id===id)))return false
      if(i<s.index&&r===null || i>s.index&&(r!==null||f.length!==0)||s.finished&&r===null)return false
      if(r===null)return true
      return f.length===c.evidence.length&&Number.isInteger(r.matched)&&r.matched>=0&&r.matched<=total&&r.total===total&&r.restored===(r.matched===total)
    })&&(!s.finished||s.index===cases.length-1)
  }
  function collect(cases,state,id){
    const i=state.index,c=cases[i]
    if(state.finished||state.results[i]!==null||!c.evidence.some(x=>x.id===id)||state.found[i].includes(id))return false
    state.found[i].push(id);return true
  }
  const draft=p=>p.type==='schedule'?null:p.slots.map(()=>null)
  function assign(p,values,slot,id){
    if(p.type!=='slots'||!Number.isInteger(slot)||slot<0||slot>=p.slots.length||!p.cards.some(c=>c.id===id))return false
    const old=values.indexOf(id);if(old>=0)values[old]=null
    values[slot]=id;return true
  }
  const ready=(p,values)=>p.type==='schedule'?p.rows.some(row=>row.cells.some(cell=>cell.id===values)):
    Array.isArray(values)&&values.length===p.slots.length&&new Set(values).size===values.length&&values.every(id=>p.cards.some(c=>c.id===id))
  function evaluate(p,values){
    if(!ready(p,values))return null
    const matches=p.type==='schedule'?[values===p.correct]:p.slots.map((slot,i)=>values[i]===slot.correct)
    return {matches,matched:matches.filter(Boolean).length,total:matches.length,restored:matches.every(Boolean)}
  }
  function finish(cases,state,values,acceptIncomplete=false){
    const i=state.index,c=cases[i]
    if(state.finished||state.results[i]!==null||state.found[i].length!==c.evidence.length)return null
    const r=evaluate(c.puzzle,values)
    if(!r||(!r.restored&&!acceptIncomplete))return null
    state.results[i]={matched:r.matched,total:r.total,restored:r.restored};return state.results[i]
  }
  function next(cases,state){
    if(state.finished||!state.results[state.index])return false
    if(state.index===cases.length-1)state.finished=true
    else state.index++
    return true
  }
  function summary(state){
    const found=state.found.reduce((sum,f)=>sum+f.length,0),done=state.results.filter(Boolean).length,
      restored=state.results.filter(r=>r?.restored).length,partial=done-restored
    return {found,done,restored,partial,light:clamp(.17+found*.025+restored*.11-partial*.09,.06,.95),hope:restored>=3}
  }
  globalThis.WolnamLogic={empty,validate,collect,draft,assign,ready,evaluate,finish,next,summary}
})()
