import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
const makeEl=()=>({hidden:false,style:{},classList:{toggle(){}},children:[]})
const objects=makeEl(),people=makeEl()
objects.children=Array.from({length:3},makeEl)
people.children=Array.from({length:5},makeEl)
let lastActorY=620, actorScale=0, draws=0, cur={x:0,y:0,sx:1},stack=[]
const gradient={addColorStop(){}}
const ctx=new Proxy({save(){stack.push({...cur})},restore(){cur=stack.pop()||cur},translate(x,y){cur.x=x;cur.y=y},
 scale(x){cur.sx=x},drawImage(i){if(i.src?.includes('player-atlas.webp')){lastActorY=cur.y;actorScale=Math.abs(cur.sx)}if(i.src?.includes('npc-atlas.webp'))draws++},
 createRadialGradient(){return gradient},createLinearGradient(){return gradient}},{get:(o,k)=>k in o?o[k]:()=>{}})
const canvas={width:1280,height:720,getContext:()=>ctx,getBoundingClientRect:()=>({left:0,width:1280})}
let frame
class Img{width=1672;height=941;set src(v){this._src=v;this.onload()}get src(){return this._src}}
const sandbox={window:{},document:{getElementById:id=>id==='objects'?objects:people,createElement:()=>canvas},
 Image:Img,innerWidth:1280,devicePixelRatio:1,requestAnimationFrame:fn=>{frame=fn}}
vm.createContext(sandbox)
vm.runInContext(fs.readFileSync('chapters.js','utf8'),sandbox)
vm.runInContext(fs.readFileSync('stage.js','utf8'),sandbox)
let inspected=-1,met=-1,clock=0
const stage=sandbox.window.WolnamStage.create(canvas,{inspect:i=>{inspected=i},meet:i=>{met=i},effect(){}})
function tick(){clock+=1000/60;frame(clock)}
stage.show('play',0,.22)
tick()
assert.ok(actorScale>=.63 && actorScale<.65,'player is enlarged')
assert.ok(draws>=3,'NPCs rendered')
assert.equal(people.hidden,false)
stage.jump()
const groundY=lastActorY
let peak=0
for(let i=0;i<50;i++){tick();peak=Math.max(peak,groundY-lastActorY)}
assert.ok(peak>=25&&peak<=50,'jump stays low: '+peak)
assert.equal(lastActorY,groundY)
stage.walkPerson(0)
for(let i=0;i<150&&met!==0;i++)tick()
assert.equal(met,0,'NPC arrival opens person')
stage.walk(0)
for(let i=0;i<150&&inspected!==0;i++)tick()
assert.equal(inspected,0,'standard clue arrival still works')
const floors=[620,624,615,630,636]
for(let i=0;i<5;i++){stage.show('play',i,.45);tick();assert.equal(people.hidden,false);assert.equal(lastActorY,floors[i],'calibrated floor '+i);assert.equal(sandbox.window.WOLNAM.chapters[i].people.length,5)}
stage.show('ending',4,.8)
tick();assert.equal(people.hidden,true)
console.log('stage smoke passed — scale',actorScale.toFixed(2),'jump peak',Math.round(peak),'px; NPC and clue arrival, all 5 chapter layouts')
