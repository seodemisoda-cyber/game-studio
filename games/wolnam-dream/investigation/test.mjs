import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const raw=JSON.parse(fs.readFileSync('cases.ko.json','utf8'))
const eventData=JSON.parse(fs.readFileSync('events.ko.json','utf8'))
const logic=vm.createContext({})
vm.runInContext(fs.readFileSync('logic.js','utf8'),logic)
vm.runInContext(fs.readFileSync('movement.js','utf8'),logic)
vm.runInContext(fs.readFileSync('events.js','utf8'),logic)
const L=logic.WolnamLogic,W=logic.WolnamWalk,E=logic.WolnamEvents
const solve=c=>c.puzzle.type==='schedule'?c.puzzle.correct:c.puzzle.slots.map(s=>s.correct)
const fail=c=>c.puzzle.type==='schedule'?c.puzzle.rows.flatMap(r=>r.cells).find(x=>x.id!==c.puzzle.correct).id:c.puzzle.cards.filter(x=>!c.puzzle.slots.some(s=>s.correct===x.id)).slice(0,c.puzzle.slots.length).map(x=>x.id)
let paths=0
for(let mask=0;mask<(1<<raw.length);mask++){
 const state=L.empty(raw);assert.ok(L.validate(raw,state))
 for(let i=0;i<raw.length;i++){
   const c=raw[i],correct=Boolean(mask&(1<<i))
   assert.equal(L.finish(raw,state,solve(c)),null,'must collect evidence first')
   for(const e of c.evidence){assert.equal(L.collect(raw,state,e.id),true);assert.equal(L.collect(raw,state,e.id),false)}
   assert.ok(L.validate(raw,state))
   const before=L.summary(state).light,answer=correct?solve(c):fail(c),r=L.evaluate(c.puzzle,answer)
   assert.equal(r.restored,correct)
   if(!correct)assert.equal(L.finish(raw,state,answer),null,'wrong answer must be explicitly kept')
   assert.ok(L.finish(raw,state,answer,!correct));assert.ok(L.validate(raw,state))
   assert.equal(L.summary(state).light>=before,correct,'light reacts to outcome')
   assert.ok(L.next(raw,state));assert.ok(L.validate(raw,state))
 }
 const summary=L.summary(state)
 assert.equal(state.finished,true)
 assert.equal(summary.hope,summary.restored>=3)
 assert.equal(summary.found,15)
 paths++
}
const p=raw[0].puzzle,d=L.draft(p)
assert.ok(L.assign(p,d,0,'street'));assert.ok(L.assign(p,d,1,'street'));assert.equal(d[0],null);assert.equal(d[1],'street')
assert.equal(L.evaluate(p,d),null)
assert.equal(L.validate(raw,{...L.empty(raw),index:8}),false)
console.log('Logic passed: '+paths+' full outcome paths; evidence gates, unique cards, incomplete confirmation, light, endings, save validation')

// Movement: fixed floor line, frame-rate independent travel, no crouch/jump frames,
 // directional cancellation, proximity and auto-approach from either side.
 const walk=W.create(10)
 for(let i=0;i<30;i++)W.step(walk,1/60,1)
 assert.ok(Math.abs(walk.x-(10+W.SPEED*.5))<.001)
 assert.equal(walk.facing,1)
 assert.ok([1,2,3,4].includes(W.frame(walk)))
 for(let i=0;i<120;i++)W.step(walk,1/60,-1)
 assert.equal(walk.x,W.MIN)
 assert.equal(walk.facing,-1)
 W.go(walk,1000)
 for(let i=0;i<400;i++)W.step(walk,1/60)
 assert.equal(walk.x,W.MAX)
 assert.equal(W.frame(walk),0)
 assert.equal(W.approach(walk,raw[0].evidence,0),false)
 let arrival=null
 for(let i=0;i<400&&arrival===null;i++)arrival=W.step(walk,1/60)
 assert.equal(arrival,0);assert.equal(W.nearest(walk,raw[0].evidence),0)
 assert.equal(W.approach(walk,raw[0].evidence,0),true)
 W.approach(walk,raw[0].evidence,2)
 W.step(walk,.02,-1);assert.equal(walk.pending,null)
 W.go(walk,50,4)
 for(let i=0;i<200;i++)W.step(walk,1/60)
 assert.equal(walk.x,50);assert.equal(walk.depth,4)
 for(let i=0;i<180;i++)W.step(walk,1/60,0,1)
 assert.equal(walk.depth,W.DEPTH)
 for(let i=0;i<180;i++)W.step(walk,1/60,0,-1)
 assert.equal(walk.depth,0)
 console.log('Movement passed: two-axis bounds, walk frames, proximity, auto-approach, manual cancellation')
 // Exercise the real controller using simulated DOM events.
class Element{
 constructor(){this.innerHTML='';this.open=false;this.className='';this.events={};this.style={setProperty:(k,v)=>{this.style[k]=v}};this.classes=new Set();this.classList={toggle:(c,yes)=>yes?this.classes.add(c):this.classes.delete(c),add:c=>this.classes.add(c)};this.textContent=''}
 addEventListener(name,fn){this.events[name]=fn}
 showModal(){this.open=true}close(){this.open=false}
 querySelector(){return {focus(){}}}
}
const els=Object.fromEntries(['app','overlay','dialog-inner','player-actor','player-sprite','walk-status','interact','world-scene','rush-meter','scan-meter','field-feedback','field-directive','arrival-caption',...Array.from({length:12},(_,i)=>'resident-sprite-'+i),...Array.from({length:12},(_,i)=>'greeting-'+i),...Array.from({length:12},(_,i)=>'spot-'+i)].map(id=>[id,new Element()]))
let storage={}
const doc={querySelector:()=>new Element(),getElementById:id=>els[id],documentElement:new Element(),hidden:false,events:{},addEventListener(name,fn){this.events[name]=fn}}
class Audio{play(){return Promise.resolve()}pause(){}}
let raf,time=0; const sandbox={document:doc,Audio,localStorage:{getItem:k=>storage[k]??null,setItem:(k,v)=>storage[k]=v},addEventListener(){},requestAnimationFrame:fn=>{raf=fn},console}
sandbox.window=sandbox
vm.createContext(sandbox)
const single=process.argv.find(x=>x.startsWith('--standalone='))?.slice(13)
if(single){
 const html=fs.readFileSync(single,'utf8')
 assert.ok(!/<script src=|<link rel="stylesheet"/.test(html),'standalone may not rely on external game code or styles')
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
 assert.equal(scripts.length,7)
 for(const script of scripts)vm.runInContext(script[1],sandbox)
 assert.equal(Object.keys(sandbox.WOLNAM_ASSETS).length,14)
 console.log('Standalone: all 7 scripts and 14 game assets loaded from single file')
}else for(const file of ['data.js','logic.js','movement.js','actors.js','events.js','field.js','game.js'])vm.runInContext(fs.readFileSync(file,'utf8'),sandbox)
const click=(action,fields={})=>doc.events.click({target:{closest:()=>({dataset:{action,...fields},disabled:false})}})
const advanceFrames=(num=1)=>{for(let i=0;i<num;i++){const f=raf;time+=1000/60;f(time)}}
const until=pred=>{for(let i=0;i<1200&&!pred();i++)advanceFrames();assert.ok(pred(),'interaction timed out')}
const key=(type,k)=>doc.events[type]({key:k,preventDefault(){},repeat:false})
function getSave(){return JSON.parse(storage['wolnam-archive.v1'])}

const story=JSON.parse(fs.readFileSync('story.ko.json','utf8'))
// Every scene has a safe, normalized corridor; size drops to ~60% with depth.
for(const s of story){
 const m=W.create(50,s.depth),front=W.project(m,11,44)
 m.depth=s.depth
 const back=W.project(m,11,44)
 assert.ok(back.size/front.size<.61&&back.size/front.size>.59)
 assert.ok(back.layer<front.layer)
 assert.equal(back.bottom,11+s.depth)
 assert.equal(W.isNear(m,{x:50,depth:0}),false)
 for(const [x,z] of s.field.positions){W.stop(m);const e={x,depth:z*s.depth,kind:'field'};if(!W.approach(m,[e],0)){let arr=null;for(let n=0;n<1200&&arr===null;n++)arr=W.step(m,1/60);assert.equal(arr,0)}assert.ok(W.isNear(m,e))}
 assert.equal(W.nearest(m,[{x:m.x,depth:m.depth,inactive:true}]),-1)
}
function conversationVisible(){return els.overlay.open&&els['dialog-inner'].innerHTML.includes('dialogue-next')}
function fieldIntro(){return els.overlay.open&&els.overlay.className.includes('field-intro')}
function finishConversation(){
 let n=0
 while(conversationVisible()&&n++<8)click('dialogue-next')
 assert.ok(n>0&&n<8,'conversation should progress')
}
function runField(i,{defer=false,skip=false}={}){
 assert.equal(getSave().events.chapters[i].phase,'pending')
 if(defer||skip){
   assert.ok(fieldIntro());click('close')
   assert.equal(getSave().events.chapters[i].phase,'deferred')
   if(skip)return
   click('event-resume');assert.ok(fieldIntro())
 }
 assert.ok(fieldIntro());click('field-start')
 assert.equal(els.overlay.open,false)
 const first=3+raw[i].ambient.length,def=story[i].field
 const order=def.order||[0,1,2]
 if(def.mode==='wind'){
   const old=els['spot-'+first].style['--x'];advanceFrames(60)
   assert.notEqual(els['spot-'+first].style['--x'],old,'paper must drift on the map')
 }
 if(def.order){
   click('inspect',{index:String(first+order[2])});advanceFrames(30)
   assert.equal(getSave().fieldTasks[i].items.length,0,'later objective must be locked')
 }
 for(let j=0;j<3;j++){
   const item=order[j]
   click('inspect',{index:String(first+item)})
   if(def.mode==='rain'){
     until(()=>getSave().fieldTasks[i].carrying===item)
     assert.equal(getSave().fieldTasks[i].items.length,j,'pickup is not delivery')
     if(j===0){
       click('field-pause');assert.equal(getSave().events.chapters[i].phase,'deferred')
       click('event-resume');assert.equal(getSave().fieldTasks[i].carrying,item)
     }
     click('inspect',{index:String(first+3)})
   }
   if(def.mode==='ink'&&j===0){
     until(()=>getSave().fieldTasks[i].scan?.item===item)
     key('keydown','ArrowRight');advanceFrames(10);key('keyup','ArrowRight')
     assert.equal(getSave().fieldTasks[i].scan,null,'moving interrupts the scan')
     assert.equal(getSave().fieldTasks[i].items.length,0)
     click('inspect',{index:String(first+item)})
   }
   until(()=>getSave().fieldTasks[i].items.length===j+1)
   assert.deepEqual(getSave().fieldTasks[i].items,order.slice(0,j+1))
   assert.equal(getSave().fieldTasks[i].carrying,null)
   if(j===0&&defer){
     click('field-pause');assert.equal(getSave().events.chapters[i].phase,'deferred')
     click('event-resume');assert.equal(els.overlay.open,false)
     assert.deepEqual(getSave().fieldTasks[i].items,[item])
   }
 }
 until(()=>els.overlay.open)
 assert.ok(els['dialog-inner'].innerHTML.includes('3/3'))
 click('event-choice',{id:eventData[i].choices[i%3].id})
 assert.equal(getSave().events.chapters[i].phase,'resolved')
 assert.ok(els['dialog-inner'].innerHTML.includes(story[i].person))
 click('dialogue-next');assert.ok(els['dialog-inner'].innerHTML.includes('이상재'));assert.ok(els['dialog-inner'].innerHTML.includes(story[i].bridge));click('dialogue-next')
 assert.equal(els.overlay.open,false)
}
function collectAll(i,skip=false){
 for(const j of [2,0,1]){
  let seen=false
  for(let retry=0;retry<3&&!seen;retry++){
   click('inspect',{index:String(j)});until(()=>els.overlay.open)
   if(fieldIntro()){runField(i,{defer:i===0,skip});continue}
   assert.ok(conversationVisible(),'expected conversation')
   finishConversation();seen=true
   if(fieldIntro())runField(i,{defer:i===0,skip})
  }
  assert.ok(seen)
 }
 assert.equal(els.overlay.open,false)
 assert.equal(getSave().found[i].length,3)
}
assert.ok(els.app.innerHTML.includes('여정 시작'))
click('start');advanceFrames()
const x=()=>parseFloat(els['player-actor'].style['--x'])
const z=()=>parseFloat(els['player-actor'].style['--bottom'])-raw[0].floor
const size=()=>parseFloat(els['player-actor'].style['--size'])
const layer=()=>Number(els['player-actor'].style['--layer'])
assert.equal(x(),raw[0].hero)
key('keydown','ArrowRight');advanceFrames(45);key('keyup','ArrowRight');assert.ok(x()>raw[0].hero+10)
key('keydown','ArrowLeft');advanceFrames(15);key('keyup','ArrowLeft')
const front=size(),frontLayer=layer()
key('keydown','ArrowUp');advanceFrames(120);key('keyup','ArrowUp');assert.ok(z()>9.9);assert.ok(size()<front*.61);assert.ok(layer()<frontLayer);assert.equal(els['player-sprite'].style['--pose-image'],'var(--hero-depth)')
key('keydown','ArrowDown');advanceFrames(120);key('keyup','ArrowDown');assert.ok(z()<.1);assert.ok(Math.abs(size()-front)<.01);assert.equal(els['player-sprite'].style['--pose-image'],'var(--hero-depth)')
const beforeHold=x();const btn={dataset:{action:'walk-right'},disabled:false};doc.events.pointerdown({target:{closest:()=>btn},button:0,pointerId:1,timeStamp:time});advanceFrames(30);doc.events.pointerup({pointerId:1,timeStamp:time,type:'pointerup'});const afterHold=x();assert.ok(afterHold>beforeHold+5);advanceFrames(15);assert.equal(x(),afterHold);doc.events.click({target:{closest:()=>btn},timeStamp:time});advanceFrames(20);assert.equal(x(),afterHold)
click('inspect',{index:'0'});until(()=>els.overlay.open)
assert.ok(els['dialog-inner'].innerHTML.includes(story[0].person));assert.ok(conversationVisible())
const frozen=x();key('keydown','ArrowRight');advanceFrames(20);assert.equal(x(),frozen);click('close')
key('keydown','e');assert.ok(conversationVisible());click('close')
doc.events.click({clientX:85,clientY:79,target:{closest:s=>s==='.scene'?{getBoundingClientRect:()=>({left:0,top:0,width:100,height:100})}:null}})
advanceFrames(500);assert.ok(Math.abs(x()-85)<.1);assert.ok(Math.abs(z()-7)<.1)
click('inspect',{index:'3'});until(()=>els.overlay.open)
finishConversation();assert.equal(getSave().sideVisited[0].length,1)
click('journal');assert.ok(els['dialog-inner'].innerHTML.includes('시장에 온 주민'));click('close')
for(let i=0;i<raw.length;i++){
 assert.ok(els.app.innerHTML.includes(raw[i].mission))
 collectAll(i)
 assert.equal(getSave().events.chapters[i].phase,'resolved')
 click('advance-story');finishConversation()
 assert.ok(els['dialog-inner'].innerHTML.includes('등불이 다시 켜졌다'))
 click('advance')
}
assert.equal(getSave().finished,true);assert.ok(els.app.innerHTML.includes('기억의 등불을 잇다'));assert.equal(E.summary(eventData,getSave().events).done,5)
click('journal');assert.ok(els['dialog-inner'].innerHTML.includes('역사 기록 수첩'));click('close')
click('new');click('reset')
for(let i=0;i<raw.length;i++){
 collectAll(i,true);click('advance-story')
 assert.ok(els['dialog-inner'].innerHTML.includes('미완성으로 떠나기'))
 click('story-skip')
 finishConversation()
 assert.equal(getSave().results[i].restored,false)
 click('advance')
}
assert.ok(els.app.innerHTML.includes('아직 어두운 기록실'));assert.equal(getSave().finished,true)
click('home');click('continue');assert.ok(els.app.innerHTML.includes('아직 어두운 기록실'))
console.log('Controller passed: 5 cast conversations, five distinct missions, 15 objectives (incl. pickup/delivery, ordered lamps, scan interruption, relay, dynamic chase), pause/resume with partial progress, perspective projection and sorting, keyboard/click, two endings, journal, save/resume')

await import('./actor-test.mjs')
await import('./field-test.mjs') // Existing CI runs this entry point.
