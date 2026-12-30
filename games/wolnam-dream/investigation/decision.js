// Chapter 1's physical decision fork. All choices keep the existing encounter IDs
// and consequences. The fork itself is derived entirely from persisted progress.
// Positions use normalized world coordinates; no additional save schema or assets.
(() => {
  'use strict'
  const locations=Object.freeze([
    Object.freeze({id:'shelter',x:13,z:.18,name:'처마 아래 보관',icon:'lamp'}),
    Object.freeze({id:'gather',x:37,z:.20,name:'주민과 함께 읽기',icon:'heart'}),
    Object.freeze({id:'echo',x:64,z:.82,name:'기록 살펴보기',icon:'search'}),
    Object.freeze({id:'hurry',x:87,z:.33,name:'일부만 챙겨 떠나기',icon:'arrow'})
  ])
  const active=(event,entry,field,result)=>event?.id==='assembly'&&entry?.phase==='pending'&&field?.started===true&&[0,1,2].every(i=>field?.items?.includes(i))&&!result
  function targets(event,depth){
    if(event?.id!=='assembly')return []
    return locations.flatMap((p,i)=>{
      const c=event.choices.find(o=>o.id===p.id)
      if(!c)return []
      return [{...p,depth:p.z*depth,kind:'decision',item:i,risk:c.risk===true,label:c.label}]
    })
  }
  const instruction='종이 3장 확보! 목소리를 어떻게 전할까?'
  globalThis.WolnamDecision={active,targets,instruction}
})()
