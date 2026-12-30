// Independent, deterministic field-mission rules. No DOM or audio dependencies.
// 0..2 are persistent objective IDs; rain adds stationary drop-off ID 3.
(() => {
  'use strict'
  const MODES=['wind','blackout','rain','ink','threads']
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
  const finite=(value,fallback=0)=>Number.isFinite(value)?value:fallback
  const scanTime=1.25
  const mode=def=>def.mode
  const create=()=>({started:false,items:[],elapsed:0,carrying:null,scan:null,pace:null})
  function normalize(raw,def){
    const a=create()
    a.started=raw?.started===true
    a.items=Array.isArray(raw?.items)?[...new Set(raw.items.filter(i=>Number.isInteger(i)&&i>=0&&i<3))]:[]
    a.elapsed=clamp(finite(raw?.elapsed),0,999)
    if(mode(def)==='rain'&&Number.isInteger(raw?.carrying)&&raw.carrying>=0&&raw.carrying<3&&!a.items.includes(raw.carrying))a.carrying=raw.carrying
    // Old v0.7 saves had no timing reward. Keep all collected records and resume
    // an interrupted scan from its start, never silently grant an objective.
    if(a.items.length===3)a.pace=typeof raw?.pace==='boolean'?raw.pace:null
    return a
  }
  const complete=s=>s.items.length===3
  const next=(def,s)=>def.order?.find(i=>!s.items.includes(i))??-1
  const clock=(s,dt)=>{s.elapsed=clamp(s.elapsed+clamp(finite(dt),0,.10),0,999)}
  function targets(def,s,depth,reduceMotion=false){
    const current=next(def,s),m=mode(def)
    const arr=def.positions.map(([baseX,baseZ],i)=>{
      let x=baseX,z=baseZ*depth
      let display=s.items.includes(i)?'done':'active'
      if(display!=='done'&&(m==='blackout'||m==='threads')&&i!==current)display='locked'
      if(display!=='done'&&m==='rain'&&s.carrying!==null)display=i===s.carrying?'carried':'locked'
      if(m==='wind'&&display==='active'&&!reduceMotion){
        const phase=s.elapsed*(.72+i*.08)+i*1.9
        x=clamp(baseX+Math.sin(phase)*8.8+Math.sin(phase*2.1)*1.15,8,92)
        z=clamp(z+Math.sin(phase*.88+1.1)*1.05,.35,depth-.35)
      }
      const show=display!=='carried'&&(display!=='done'||['blackout','threads'].includes(m))
      return {x,depth:z,kind:'field',name:def.labels?.[i]||def.verb,frame:def.frame,item:i,
        inactive:display!=='active',display,show,moving:m==='wind'&&!reduceMotion}
    })
    if(m==='rain'){
      arr.push({x:def.shelter[0],depth:def.shelter[1]*depth,kind:'field',name:'마른 곳에 기록 건네기',frame:3,item:3,
        inactive:s.carrying===null,display:s.carrying===null?'shelter-idle':'shelter-active',show:true,moving:false})
    }
    return arr
  }
  function award(def,s,item){
    if(!s.items.includes(item))s.items.push(item)
    if(complete(s))s.pace=s.elapsed<=def.pace
  }
  // Returns an explicit outcome; controller owns near-check and effects.
  function act(def,s,target){
    if(!s.started||complete(s)||!target||target.inactive)return null
    const id=target.item,m=mode(def)
    if(m==='rain'){
      if(id===3){
        if(s.carrying===null)return null
        const delivered=s.carrying;s.carrying=null;award(def,s,delivered)
        return {type:'deliver',item:delivered}
      }
      if(s.carrying!==null||s.items.includes(id))return null
      s.carrying=id;return {type:'carry',item:id}
    }
    if(id<0||id>2||s.items.includes(id))return null
    if((m==='blackout'||m==='threads')&&id!==next(def,s))return null
    if(m==='ink'){
      if(s.scan?.item===id)return null
      s.scan={item:id,elapsed:0};return {type:'scan',item:id}
    }
    award(def,s,id)
    return {type:m==='blackout'?'light':m==='threads'?'relay':'catch',item:id}
  }
  function cancelScan(s){if(!s.scan)return false;s.scan=null;return true}
  function stepScan(def,s,dt,stillNear){
    if(!s.scan)return null
    if(!stillNear){s.scan=null;return {type:'cancel'}}
    s.scan.elapsed=Math.min(scanTime,s.scan.elapsed+clamp(finite(dt),0,.10))
    if(s.scan.elapsed<scanTime)return null
    const item=s.scan.item;s.scan=null;award(def,s,item);return {type:'restore',item}
  }
  function instruction(def,s){
    if(complete(s))return def.done
    if(mode(def)==='rain'&&s.carrying!==null)return '기록을 품에 안고 마른 곳으로!'
    if(mode(def)==='ink'&&s.scan)return '그대로 멈춰 있어. 글자가 돌아오고 있어…'
    if(mode(def)==='blackout'||mode(def)==='threads')return def.steps[next(def,s)]||def.verb
    return def.instruction
  }
  const ratio=s=>s.scan?Math.min(1,s.scan.elapsed/scanTime):0
  globalThis.WolnamField={MODES,create,normalize,complete,targets,act,clock,cancelScan,stepScan,instruction,ratio,scanTime}
})()
