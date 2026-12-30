import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const raw=JSON.parse(fs.readFileSync('cases.ko.json','utf8'))
const logic=vm.createContext({})
vm.runInContext(fs.readFileSync('logic.js','utf8'),logic)
const L=logic.WolnamLogic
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

// Exercise the real controller using simulated DOM events.
class Element{
 constructor(){this.innerHTML='';this.open=false;this.className='';this.events={};this.style={setProperty(){}}}
 addEventListener(name,fn){this.events[name]=fn}
 showModal(){this.open=true}close(){this.open=false}
 querySelector(){return {focus(){}}}
}
const els=Object.fromEntries(['app','overlay','dialog-inner'].map(id=>[id,new Element()]))
let storage={}
const doc={getElementById:id=>els[id],documentElement:new Element(),hidden:false,events:{},addEventListener(name,fn){this.events[name]=fn}}
class Audio{play(){return Promise.resolve()}pause(){}}
const sandbox={document:doc,Audio,localStorage:{getItem:k=>storage[k]??null,setItem:(k,v)=>storage[k]=v},addEventListener(){},console}
sandbox.window=sandbox
vm.createContext(sandbox)
for(const file of ['data.js','logic.js','game.js'])vm.runInContext(fs.readFileSync(file,'utf8'),sandbox)
const click=(action,fields={})=>doc.events.click({target:{closest:()=>({dataset:{action,...fields},disabled:false})}})
function getSave(){return JSON.parse(storage['wolnam-archive.v1'])}
function collectAll(){
 for(let i=0;i<3;i++){click('inspect',{index:String(i)});assert.equal(els.overlay.open,true);assert.ok(els['dialog-inner'].innerHTML.includes('수첩에 기록하기'));click('collect');assert.equal(els.overlay.open,false)}
}
function fill(c,answer){
 if(c.puzzle.type==='schedule')click('schedule',{id:answer})
 else for(let i=0;i<answer.length;i++)click('card',{id:answer[i]})
}
assert.ok(els.app.innerHTML.includes('여정 시작'))
click('start')
for(let i=0;i<raw.length;i++){
 const c=raw[i]
 assert.ok(els.app.innerHTML.includes(c.mission))
 collectAll();assert.equal(getSave().found[i].length,3)
 click('puzzle');assert.ok(els['dialog-inner'].innerHTML.includes(c.puzzle.title))
 // Verify incomplete puzzle path, then retry on first chapter.
 if(i===0){fill(c,fail(c));click('check');assert.ok(els['dialog-inner'].innerHTML.includes('미완성 기록 남기기'));click('clear')}
 fill(c,solve(c));click('check')
 assert.ok(els['dialog-inner'].innerHTML.includes('등불이 다시 켜졌다'))
 click('advance')
}
assert.equal(getSave().finished,true);assert.ok(els.app.innerHTML.includes('기억의 등불을 잇다'))
click('journal');assert.ok(els['dialog-inner'].innerHTML.includes('역사 기록 수첩'));click('close')
click('new');click('reset')
for(let i=0;i<raw.length;i++){
 collectAll();click('puzzle');fill(raw[i],fail(raw[i]));click('check');click('accept')
 assert.equal(getSave().results[i].restored,false)
 click('advance')
}
assert.ok(els.app.innerHTML.includes('아직 어두운 기록실'))
assert.equal(getSave().finished,true)
click('home');click('continue');assert.ok(els.app.innerHTML.includes('아직 어두운 기록실'))
console.log('Controller passed: 15 evidence clicks, all five puzzles, retry, both endings, restart, journal, resume')
