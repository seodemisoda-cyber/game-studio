import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
class El{
 constructor(id=''){this.id=id;this.hidden=false;this.classList={toggle(){},add(){},remove(){}};this.dataset={};this.style={setProperty(){}};this.events={};this.firstElementChild={};this.lastElementChild={};this.open=false;this.innerHTML=''}
 addEventListener(n,f){this.events[n]=f}
 setAttribute(k,v){this[k]=v}
 querySelector(){return new El()}
 querySelectorAll(){return []}
 showModal(){this.open=true}close(){this.open=false}
 focus(){}blur(){}matches(){return false}
}
const elements=new Map()
const el=id=>{if(!elements.has(id))elements.set(id,new El(id));return elements.get(id)}
const document={getElementById:el,documentElement:new El(),body:new El(),addEventListener(){},activeElement:null,fullscreenEnabled:false}
class Audio{paused=true;play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}}
let stage,callbacks,storage={}
const sandbox={document,window:{addEventListener(){}},localStorage:{getItem:k=>storage[k]??null,setItem:(k,v)=>storage[k]=v},
 matchMedia:()=>({matches:false}),Audio,HTMLElement:El,setTimeout:()=>1,clearTimeout(){},console}
vm.createContext(sandbox)
vm.runInContext(fs.readFileSync('chapters.js','utf8'),sandbox)
sandbox.window.WolnamStage={asset:n=>'assets/'+n,create(_canvas,cb){callbacks=cb;return stage={x:192,positions:[620,1330,2080],get active(){return this.scene==='play'&&!this.busy},show(scene,index,l,x=192){this.scene=scene;this.index=index;this.x=x;this.light=l},stop(){},walk(i){this.x=this.positions[i];callbacks.inspect(i)},walkPerson(i){this.x=sandbox.window.WOLNAM.chapters[this.index].people[i].x;callbacks.meet(i)},key(){},jump(){}}}}
vm.runInContext(fs.readFileSync('game.js','utf8'),sandbox)
const click=(id='',dataset={})=>el('game').events.click({target:{closest:()=>({id,dataset})}})
const action=name=>click('',{action:name})
click('start')
assert.equal(el('game').dataset.scene,'play')
assert.ok(el('people').innerHTML.includes('이상재 선생'))
click('',{person:'0'})
assert.equal(el('panel').open,true)
assert.ok(el('panel-content').innerHTML.includes('꿈속 안내자'))
assert.ok(el('panel-content').innerHTML.includes('역사 인물'))
assert.equal(el('panel').className,'conversation')
action('close')
assert.equal(el('panel').open,false)
click('',{person:'1'})
assert.ok(el('panel-content').innerHTML.includes('종로를 지나는'))
assert.ok(el('panel-content').innerHTML.includes('꿈속의 대화'))
action('close')
for(let i=0;i<5;i++){
 click('goal');action('collect-0')
 click('goal');action('collect-1')
 click('goal')
 const choice=sandbox.window.WOLNAM.chapters[i].choices.findIndex(c=>c.lightDelta>0)
 action('answer-'+choice);action('advance')
}
assert.equal(el('game').dataset.scene,'ending')
assert.equal(el('ending').dataset.tone,'hope')
assert.equal(JSON.parse(storage['wolnam-dream.v2']).done,true)
action('title')
click('start')
action('new')
for(let i=0;i<5;i++){
 click('goal');action('collect-0')
 click('goal');action('collect-1')
 click('goal')
 const choice=sandbox.window.WOLNAM.chapters[i].choices.findIndex(c=>c.lightDelta<0)
 action('answer-'+choice);action('advance')
}
assert.equal(el('game').dataset.scene,'ending')
assert.equal(el('ending').dataset.tone,'retry')
assert.equal(JSON.parse(storage['wolnam-dream.v2']).done,true)
console.log('controller smoke passed — NPC intro, contextual dialogue, all mission interactions, bright and dark ending and saved state')
