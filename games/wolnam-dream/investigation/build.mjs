import {readFileSync,writeFileSync,statSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=dirname(fileURLToPath(import.meta.url))
const read=name=>readFileSync(join(root,name),'utf8')
const cases=JSON.parse(read('cases.ko.json'))
const events=JSON.parse(read('events.ko.json'))
const story=JSON.parse(read('story.ko.json'))
const gait=JSON.parse(read('gait.json'))
if(!Number.isFinite(gait.cycleRatio)||gait.cycleRatio<.22||gait.cycleRatio>.6)throw Error('Invalid gait distance')
for(const [key,n] of [['side',24],['toward',12],['away',12]]){
 const c=gait[key];if(!c||c.frames.length!==n||new Set(c.frames.map(f=>f.frame)).size!==n||c.frames.some(f=>{
  const [x,y,w,h]=f.rect??[];return !Number.isInteger(f.frame)||f.frame<0||f.frame>=24||![x,y,w,h].every(Number.isInteger)||x<0||y<0||w<=0||h<=0||x+w>f.atlasW||y+h>f.atlasH||!Number.isFinite(f.width)||f.width<=0||f.factor<.8||f.factor>1||f.contactX<0||f.contactX>1||f.contactY<0||f.contactY>1||f.t<0||f.t>=1||Math.abs(f.dx)>6||Math.abs(f.dy)>8
 }))throw Error('Invalid gait: '+key)
}
const modes=['wind','blackout','rain','ink','threads']
if(story.length!==cases.length||story.some((s,i)=>{
  const f=s.field, residents=cases[i].ambient, c=s.continuity
  if(!c||!Number.isInteger(c.resident)||!residents[c.resident]||!['call','help','restored','down','thanks','carry'].every(k=>typeof c[k]==='string'&&c[k])||c.repair?.length!==3||c.repair?.some(x=>!x))return true
  if(!s.arrival||!s.bridge||!Number.isFinite(s.perspective)||s.perspective<.5||s.perspective>1.4||s.leadIns?.length!==3||s.leadIns.some((x,i)=>!Number.isInteger(x.after)||x.after<0||x.after>2||x.after===i||!x.line)||s.greetings?.length!==residents.length||s.after?.length!==residents.length||
     s.greetings.some(x=>!x)||s.after.some(x=>!x)||!Array.isArray(s.patrols)||s.patrols.length>1||
     s.patrols.some(p=>!residents[p.resident]||p.min<6||p.max>94||p.min>=p.max||
        residents[p.resident].x<p.min||residents[p.resident].x>p.max||p.speed<=0||!['rural','scholar'].includes(p.type)||![-1,1].includes(p.direction)))return true
  return s.id!==cases[i].id||s.dialogues.length!==3||s.depth<8||f.mode!==modes[i]||
    f.positions.length!==3||f.positions.some(([x,z])=>x<6||x>94||z<0||z>1)||
    f.pace<=0||!f.instruction||f.labels.length!==3||
    (['blackout','threads'].includes(f.mode)&&(!f.order||[...f.order].sort().join()!=='0,1,2'||f.steps.length!==3))||
    (f.mode==='rain'&&(!f.shelter||f.shelter[0]<6||f.shelter[0]>94||f.shelter[1]<0||f.shelter[1]>1))
}))throw Error('Invalid story data')
const original=JSON.parse(read('../content/chapters.ko.json'))
const {chapters,sources,epilogue,endings,readingGuide}=original
if(events.length!==cases.length||events.some((e,i)=>e.id!==cases[i].id||e.choices?.length!==4||new Set(e.choices.map(c=>c.id)).size!==4||e.choices.filter(c=>c.risk===true).length!==1||e.choices.some(c=>typeof c.risk!=='boolean'||!Number.isFinite(c.light)||!Number.isInteger(c.trust)||!c.reply||!c.result||!c.label)))throw Error('Invalid event data')
const src=new Set(sources.map(s=>s.id))
if(cases.length!==chapters.length)throw Error('Missing chapter data')
cases.forEach((c,i)=>{
  if(c.id!==chapters[i].id || !Number.isFinite(c.heroSize)||c.heroSize<35||c.heroSize>60||c.floor<5||c.floor+story[i].depth>30||c.evidence.length!==3 || new Set(c.evidence.map(e=>e.id)).size!==3)throw Error('Invalid case: '+c.id)
  for(const e of c.evidence){
    if(!e.title||!e.line||!e.text||e.sources.some(id=>!src.has(id))||
        !['person','object'].includes(e.kind)||e.frame<0||e.frame>=(e.kind==='person'?8:6))throw Error('Invalid evidence: '+e.id)
  }
  if(!c.ambient.every(a=>a.id&&a.name&&a.dialogue&&a.topic&&a.x>=0&&a.x<=100&&a.bottom>=c.floor&&a.bottom<=c.floor+story[i].depth+.1&&a.size>=16&&a.size<=60&&a.frame>=0&&a.frame<8)||new Set(c.ambient.map(a=>a.id)).size!==c.ambient.length)throw Error('Invalid residents: '+c.id)
  const p=c.puzzle
  if(p.type==='slots'){
    const cardIds=new Set(p.cards.map(x=>x.id))
    if(cardIds.size!==p.cards.length||new Set(p.slots.map(x=>x.correct)).size!==p.slots.length||p.slots.some(x=>!cardIds.has(x.correct)))throw Error('Invalid puzzle '+c.id)
  }else if(p.type==='schedule'){
    const ids=p.rows.flatMap(x=>x.cells.map(y=>y.id))
    if(new Set(ids).size!==ids.length||!ids.includes(p.correct))throw Error('Invalid schedule '+c.id)
  }else throw Error('Unknown puzzle type')
})
const encode=o=>JSON.stringify(o).replace(/</g,'\\u003c')
const data='// Generated from the shared history data and cases.ko.json by build.mjs\nwindow.WOLNAM_ARCHIVE = '+encode({cases,chapters,sources,epilogue,endings,readingGuide,events,story,gait})+'\n'
writeFileSync(join(root,'data.js'),data)
const target=process.argv.find(a=>a.startsWith('--standalone='))?.slice(13)
if(target){
  const assets={}
  const names=['bg-01.webp','bg-02.webp','bg-03.webp','bg-04.webp','bg-05.webp','lee-portrait.webp','player-portrait.webp','player-atlas.webp','npc-natural.webp','historical-cast.webp','hero-depth.webp','npc-motion.webp','hero-step-v12.webp','hero-step-depth-v12.webp','ui-atlas.webp','score.mp3']
  for(const name of names){
    const mime=name.endsWith('.webp')?'image/webp':'audio/mpeg'
    assets[name]='data:'+mime+';base64,'+readFileSync(join(root,['npc-natural.webp','historical-cast.webp','hero-depth.webp','npc-motion.webp','hero-step-v12.webp','hero-step-depth-v12.webp'].includes(name)?'assets':'../web/assets',name)).toString('base64')
  }
  let html=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>\n'+read('style.css')+'\n</style>')
  html=html.replace(/<script src="(\w+\.js)"><\/script>/g,(_,name)=>'<script>\n'+(name==='data.js'?data+'window.WOLNAM_ASSETS = '+encode(assets)+'\n':read(name)).replace(/<\/script/gi,'<\\/script')+'\n</script>')
  if(/<script src=|<link rel="stylesheet"/.test(html))throw Error('Non-standalone references')
  writeFileSync(target,html)
  console.log('Wrote '+target+' ('+statSync(target).size+' bytes; '+names.length+' embedded assets)')
}
console.log('Validated '+cases.length+' cases, '+cases.reduce((n,c)=>n+c.evidence.length,0)+' clues')
