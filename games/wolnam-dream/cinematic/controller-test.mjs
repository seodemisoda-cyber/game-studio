import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const episode=JSON.parse(readFileSync('episode.json','utf8'))
const key='wolnam-cinema.v1.episode1'
const single=process.argv.find(x=>x.startsWith('--standalone='))?.slice(13)
const scripts=single?[...readFileSync(single,'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]):['data.js','engine.js','game.js'].map(f=>readFileSync(f,'utf8'))
if(single){assert.equal(scripts.length,3);assert.ok(!/<script src=|<link rel="stylesheet"/.test(readFileSync(single,'utf8')))}
class Element{
 constructor(){this.innerHTML='';this.textContent='';this.dataset={};this.hidden=false;this.open=false;this.events={};this.style={setProperty:(k,v)=>{this.style[k]=v}};this.classes=new Set();this.classList={add:c=>this.classes.add(c),remove:c=>this.classes.delete(c),toggle:(c,b=!this.classes.has(c))=>b?this.classes.add(c):this.classes.delete(c)};this.attrs={};this.offsetWidth=50}
 addEventListener(k,v){this.events[k]=v}
 setAttribute(k,v){this.attrs[k]=v}
 showModal(){this.open=true}close(){this.open=false}querySelector(){return {focus(){}}}focus(){}
}
const launch=(data={})=>{
 const els=Object.fromEntries(['app','dialog','dialog-content','film','art','interact-area','storybox','endcard','location','notice','controls-hint','timer-bar','timer-seconds','journal-button','sound-button'].map(k=>[k,new Element()]))
 const doc={getElementById:id=>els[id],documentElement:new Element(),hidden:false,activeElement:new Element(),events:{},addEventListener(k,v){this.events[k]=v}}
 class Audio{play(){return Promise.resolve()}pause(){}}
 let raf,time=0
 const sb={document:doc,Audio,console,localStorage:{getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=v},requestAnimationFrame:f=>raf=f,matchMedia:()=>({matches:false})};sb.window=sb;vm.createContext(sb);for(const s of scripts)vm.runInContext(s,sb)
 if(single){assert.equal(Object.keys(sb.WC_ASSETS).length,9);assert.ok(Object.entries(sb.WC_ASSETS).every(([id,v])=>v.startsWith(id==='score'?'data:audio/mpeg;':'data:image/webp;')))}
 const click=(action,attrs={})=>doc.events.click({target:{closest:()=>({dataset:{action,...attrs},disabled:false})}})
 const s=()=>JSON.parse(data[key])
 const node=()=>episode.nodes[s().node]
 const step=()=>click('next',{node:s().node})
 const choose=id=>click('choose',{option:id,node:s().node})
 const advance=(sec)=>{for(let i=0;i<Math.ceil(sec*60);i++){const f=raf;time+=1000/60;f(time)}}
 const toDecision=()=>{for(let i=0;i<45&&node().next;i++)step();assert.ok(node().choice||node().action||node().end)}
 const keydown=k=>doc.events.keydown({key:k,repeat:false,target:{tagName:'BODY'},preventDefault(){}})
 return {data,doc,els,click,s,node,step,choose,advance,toDecision,keydown}
}
const h=launch();assert.match(h.els.app.innerHTML,/제1화 시작/)
h.click('new');assert.equal(h.s().node,'opening');assert.match(h.els.storybox.innerHTML,/누구의 목소리/)
h.keydown(' ');assert.equal(h.s().node,'narae-calls')
h.click('next',{node:'opening'});assert.equal(h.s().node,'narae-calls','stale input must be ignored')
h.toDecision();assert.equal(h.s().node,'trustchoice');h.keydown('1');assert.equal(h.s().history[0].id,'honest')
h.toDecision();assert.equal(h.s().node,'inspect');assert.match(h.els['interact-area'].innerHTML,/요구가 적힌 종이/);assert.equal((h.els['interact-area'].innerHTML.match(/class="hotspot"/g)||[]).length,3)
h.choose('paper');assert.equal(h.s().history[1].id,'paper');assert.equal(h.s().node,'paper')
h.toDecision();assert.equal(h.s().node,'urgency');assert.match(h.els.storybox.innerHTML,/선택할 시간/)
const initial=h.s().remaining;h.advance(2);assert.ok(h.s().remaining<initial-1)
h.click('settings');const paused=h.s().remaining;h.advance(20);assert.equal(h.s().remaining,paused);assert.equal(h.s().node,'urgency')
h.click('toggle',{key:'timed'});h.click('close');h.advance(20);assert.equal(h.s().node,'urgency');assert.equal(h.s().remaining,paused)
h.click('settings');h.click('toggle',{key:'timed'});h.click('close');h.doc.hidden=true;h.doc.events.visibilitychange();h.advance(20);assert.equal(h.s().remaining,paused)
h.doc.hidden=false;h.doc.events.visibilitychange();h.advance(16);assert.equal(h.s().history[2].id,'call');assert.equal(h.s().history[2].timedOut,true)
h.toDecision();h.choose('public');h.toDecision();assert.equal(h.s().finished,true);assert.equal(h.s().node,'together');assert.match(h.els.endcard.innerHTML,/함께 남긴 목소리/);assert.ok(h.s().facts.length>=3)
h.click('journal');assert.match(h.els['dialog-content'].innerHTML,/실제 역사 기록/);assert.match(h.els['dialog-content'].innerHTML,/https:\/\//);h.click('close')
h.click('home');assert.match(h.els.app.innerHTML,/지난 결말 보기/);h.click('continue');assert.match(h.els.endcard.innerHTML,/함께 남긴 목소리/)
const r=launch({...h.data});r.click('continue');assert.equal(r.s().node,'together');r.click('new-confirm');assert.match(r.els['dialog-content'].innerHTML,/새 여정/);r.click('new');assert.equal(r.s().node,'opening')
for(const [choices,expect] of [[['hide','paper','pages','reserve'],'preserved'],[['hide','lamp','pages','hurry'],'incomplete']]){
 const a=launch();a.click('new');for(const id of choices){a.toDecision();a.choose(id)}a.toDecision()
 assert.equal(a.s().finished,true);assert.equal(a.s().node,expect)
 assert.ok(a.els.endcard.innerHTML.includes(episode.nodes[expect].end.title))
}
const mid=launch();mid.click('new');mid.toDecision();mid.choose('promise');mid.toDecision();mid.choose('ink');mid.toDecision();mid.advance(4)
const snapshot=mid.s(),reload=launch({...mid.data});assert.match(reload.els.app.innerHTML,/이어하기/);reload.click('continue');assert.equal(reload.s().node,'urgency');assert.equal(reload.s().remaining,snapshot.remaining)
reload.choose('help');reload.toDecision();reload.choose('public');reload.toDecision();assert.equal(reload.s().finished,true)
console.log('Controller: menu, keyboard, 3 hotspots, 15-second timed choice, settings pause/off, hidden-tab pause, safe timeout, three endings, source journal, save/reload/restart passed.')
