import {readFileSync} from 'node:fs'
const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'))
export function loadCampaign(){
 const ep=read('episode.json'),patch=read('episode2.patch.json')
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
 for(const [id,r] of Object.entries(patch.recap)){
  if(!ep.nodes[id]?.end)throw Error('Invalid recap '+id)
  delete ep.nodes[id].end; Object.assign(ep.nodes[id],r)
 }
 for(const [id,n] of Object.entries(patch.nodes)){
  if(id in ep.nodes)throw Error('Duplicate chapter node '+id)
  ep.nodes[id]={...n,chapter:2}
 }
 for(const [id,f] of Object.entries(patch.facts)){if(id in ep.facts)throw Error('Duplicate chapter fact '+id);ep.facts[id]=f}
 return {...ep,subtitle:'제1화 · 목소리가 남는 밤 / 제2화 · 누구에게나 열린 문',chapters:{1:'목소리가 남는 밤',2:'누구에게나 열린 문'}}
}
