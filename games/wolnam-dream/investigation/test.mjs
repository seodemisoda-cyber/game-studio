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
 assert.ok(Math.abs(walk.x-19)<.001)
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
 for(let i=0;i<100;i++)W.step(walk,1/60,0,1)
 assert.equal(walk.depth,W.DEPTH)
 for(let i=0;i<100;i++)W.step(walk,1/60,0,-1)
 assert.equal(walk.depth,0)
 console.log('Movement passed: two-axis bounds, walk frames, proximity, auto-approach, manual cancellation')
 // Exercise the real controller using simulated DOM events.
class Element{
 constructor(){this.innerHTML='';this.open=false;this.className='';this.events={};this.style={setProperty:(k,v)=>{this.style[k]=v}};this.classList={toggle(){}};this.textContent=''}
 addEventListener(name,fn){this.events[name]=fn}
 showModal(){this.open=true}close(){this.open=false}
 querySelector(){return {focus(){}}}
}
const els=Object.fromEntries(['app','overlay','dialog-inner','player-actor','player-sprite','walk-status','interact','spot-0','spot-1','spot-2','spot-3','spot-4','spot-5'].map(id=>[id,new Element()]))
let storage={}
const doc={getElementById:id=>els[id],documentElement:new Element(),hidden:false,events:{},addEventListener(name,fn){this.events[name]=fn}}
class Audio{play(){return Promise.resolve()}pause(){}}
let raf,time=0; const sandbox={document:doc,Audio,localStorage:{getItem:k=>storage[k]??null,setItem:(k,v)=>storage[k]=v},addEventListener(){},requestAnimationFrame:fn=>{raf=fn},console}
sandbox.window=sandbox
vm.createContext(sandbox)
for(const file of ['data.js','logic.js','movement.js','events.js','game.js'])vm.runInContext(fs.readFileSync(file,'utf8'),sandbox)
const click=(action,fields={})=>doc.events.click({target:{closest:()=>({dataset:{action,...fields},disabled:false})}})
const advanceFrames=(num=1)=>{for(let i=0;i<num;i++){const f=raf;time+=1000/60;f(time)}}
const until=pred=>{for(let i=0;i<450&&!pred();i++)advanceFrames();assert.ok(pred(),'interaction timed out')}
const key=(type,k)=>doc.events[type]({key:k,preventDefault(){},repeat:false})
function getSave(){return JSON.parse(storage['wolnam-archive.v1'])}
function encounterVisible(){return els.overlay.open&&els.overlay.className==='encounter-modal'}
function chooseEvent(i,choice=2){
 assert.ok(encounterVisible(),'expected encounter')
 click('event-choice',{id:eventData[i].choices[choice].id})
 assert.ok(els['dialog-inner'].innerHTML.includes('선택이 남긴 기억'))
 click('close')
 assert.equal(els.overlay.open,false)
}
function collectAll(i){
 // Randomized order is independent of the historic record puzzle order.
 for(const j of [2,0,1]){
   let seen=false
   for(let retry=0;retry<3&&!seen;retry++){
     click('inspect',{index:String(j)});until(()=>els.overlay.open)
     if(encounterVisible()){
       if(i===0){
         click('close');assert.equal(getSave().events.chapters[i].phase,'deferred')
         click('event-resume');assert.ok(encounterVisible())
       }
       chooseEvent(i,i%3);continue
     }
     assert.ok(els['dialog-inner'].innerHTML.includes('수첩에 기록하기'))
     click('collect');seen=true
     if(encounterVisible())chooseEvent(i,i%3)
   }
   assert.ok(seen)
 }
 assert.equal(els.overlay.open,false)
}
function fill(c,answer){
 if(c.puzzle.type==='schedule')click('schedule',{id:answer})
 else for(let i=0;i<answer.length;i++)click('card',{id:answer[i]})
}
assert.ok(els.app.innerHTML.includes('여정 시작'))
click('start')
advanceFrames()
const x=()=>parseFloat(els['player-actor'].style['--x'])
assert.equal(x(),raw[0].hero)
key('keydown','ArrowRight');advanceFrames(45);key('keyup','ArrowRight')
assert.ok(x()>raw[0].hero+10)
key('keydown','ArrowLeft');advanceFrames(15);key('keyup','ArrowLeft')
assert.ok(x()<raw[0].hero+11)
click('walk-right');advanceFrames(65);assert.ok(x()>raw[0].hero+16)
click('inspect',{index:'0'});until(()=>els.overlay.open)
assert.ok(Math.abs(x()-raw[0].evidence[0].x)<=W.RANGE)
click('close')
// Manual E uses the nearby target and dialog freezes player position.
key('keydown','e');assert.equal(els.overlay.open,true)
const frozen=x();key('keydown','ArrowRight');advanceFrames(20);assert.equal(x(),frozen)
click('close')
doc.events.click({clientX:85,target:{closest:s=>s==='.scene'?{getBoundingClientRect:()=>({left:0,width:100})}:null}})
advanceFrames(250);assert.ok(Math.abs(x()-85)<.1)
const z=()=>parseFloat(els['player-actor'].style['--bottom'])-raw[0].floor
key('keydown','ArrowUp');advanceFrames(90);key('keyup','ArrowUp');assert.ok(z()>4)
key('keydown','ArrowDown');advanceFrames(90);key('keyup','ArrowDown');assert.ok(z()<.1)
click('inspect',{index:'3'});until(()=>els.overlay.open)
assert.ok(els['dialog-inner'].innerHTML.includes('현장 인물 · 창작'))
assert.equal(getSave().sideVisited[0].length,1)
click('close')
click('journal')
assert.ok(els['dialog-inner'].innerHTML.includes('시장에 온 주민'))
click('close')
for(let i=0;i<raw.length;i++){
 const c=raw[i]
 assert.ok(els.app.innerHTML.includes(c.mission))
 collectAll(i);assert.equal(getSave().found[i].length,3);assert.equal(getSave().events.chapters[i].phase,'resolved')
 click('puzzle');assert.ok(els['dialog-inner'].innerHTML.includes(c.puzzle.title))
 // Verify incomplete puzzle path, then retry on first chapter.
 if(i===0){fill(c,fail(c));click('check');assert.ok(els['dialog-inner'].innerHTML.includes('미완성 기록 남기기'));click('clear')}
 fill(c,solve(c));click('check')
 assert.ok(els['dialog-inner'].innerHTML.includes('등불이 다시 켜졌다'))
 click('advance')
}
assert.equal(getSave().finished,true);assert.ok(els.app.innerHTML.includes('기억의 등불을 잇다'));assert.equal(E.summary(eventData,getSave().events).done,5)
click('journal');assert.ok(els['dialog-inner'].innerHTML.includes('역사 기록 수첩'));click('close')
click('new');click('reset')
for(let i=0;i<raw.length;i++){
 collectAll(i);click('puzzle');fill(raw[i],fail(raw[i]));click('check');click('accept')
 assert.equal(getSave().results[i].restored,false)
 click('advance')
}
assert.ok(els.app.innerHTML.includes('아직 어두운 기록실'))
assert.equal(getSave().finished,true)
click('home');click('continue');assert.ok(els.app.innerHTML.includes('아직 어두운 기록실'))
console.log('Controller passed: two-axis keyboard/touch movement, resident dialogue, alternate evidence order, encounter trigger/defer/resume/choice, modal freeze, all puzzles, both endings, restart, journal, save/resume')
