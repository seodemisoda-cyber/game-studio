import {readFileSync} from 'node:fs'
import {expandScenes} from './v06-scenes.mjs'
import {expandDilemmas} from './v06-dilemmas.mjs'
import {expandOpening} from './v07-opening.mjs'
import {expandEndings} from './v08-endings.mjs'
import {expandIncidents} from './v09-incidents.mjs'
import {expandJourneys} from './v13-journeys.mjs'
import {fieldEvents} from './v15-field.mjs'
import {crises} from './v18-crises.mjs'
const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'))
export function loadCampaign({through=5,expanded=through===5,revision=18}={}){
 if(![1,2,3,4,5].includes(through))throw Error('Invalid campaign chapter count')
 const ep=read('episode.json')
 const chapters={1:'목소리가 남는 밤'}
 const memory={
  honest:{person:'나래',tone:'warm',text:'나래는 당신의 솔직함에 마음을 열었습니다.'},
  hide:{person:'나래',tone:'wary',text:'나래는 당신이 걱정을 숨겼다는 것을 기억할 것입니다.'},
  promise:{person:'나래',tone:'warm',text:'나래는 당신과의 약속을 기억할 것입니다.'},
  help:{person:'나래',tone:'warm',text:'나래는 위험 속에서 당신이 곁에 와 준 일을 기억합니다.'},
  pages:{person:'나래',tone:'wary',text:'나래는 홀로 남겨졌던 순간을 기억할 것입니다.'},
  call:{person:'상인',tone:'warm',text:'상인은 당신이 함께 해결할 길을 찾은 일을 기억합니다.'},
  public:{person:'이상재',tone:'warm',text:'이상재 선생은 사람들의 이야기를 함께 기록하려는 마음에 감응합니다.'},
  reserve:{person:'이상재',tone:'neutral',text:'이상재 선생은 당신의 기록을 살피고 있습니다.'},
  hurry:{person:'나래',tone:'wary',text:'나래는 아직 전하지 못한 이야기를 기억할 것입니다.'}
 }
 for(const n of Object.values(ep.nodes)){
  n.chapter=1
  for(const o of (n.choice??n.action)?.options??[])if(memory[o.id])o.memory=memory[o.id]
 }
 // Build chapter patches independently. Older campaign fixtures remain reproducible
 // for validating and migrating saves from v0.2/v0.3.
 for(let chapter=2;chapter<=through;chapter++){
  const patch=read('episode'+chapter+'.patch.json')
  chapters[chapter]=patch.subtitle.replace(/^제[0-9]+화\s*·\s*/,'')
  for(const [id,r] of Object.entries(patch.recap)){
   if(!ep.nodes[id]?.end||ep.nodes[id].chapter!==chapter-1)throw Error('Invalid recap '+id)
   if(!r.chapterEnd||r.next!==patch.entry)throw Error('Recap must link to new chapter entry '+id)
   delete ep.nodes[id].end;Object.assign(ep.nodes[id],r)
  }
  for(const [id,n] of Object.entries(patch.nodes)){
   if(id in ep.nodes)throw Error('Duplicate chapter node '+id)
   ep.nodes[id]={...n,chapter}
  }
  for(const [id,f] of Object.entries(patch.facts)){if(id in ep.facts)throw Error('Duplicate chapter fact '+id);ep.facts[id]=f}
 }
 const result={...ep,subtitle:Object.entries(chapters).map(([i,title])=>'제'+i+'화 · '+title).join(' / '),chapters}
 if(!expanded||through!==5)return result
 const v06=expandDilemmas(expandScenes(result))
 if(revision===6)return v06
 const v07=expandOpening(v06)
 if(revision===7)return v07
 const v08=expandEndings(v07)
 if(revision===8)return v08
 const v09=expandIncidents(v08)
 if(revision===9)return v09;const v13=expandJourneys(v09)
 if(revision<=14)return v13;v13.fieldEvents=structuredClone(fieldEvents);if(revision>=18)v13.sidequests.push(...structuredClone(crises));return v13
}
