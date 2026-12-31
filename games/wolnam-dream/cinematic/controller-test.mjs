import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {loadCampaign} from './campaign.mjs'
import './engine.js'
const episode=loadCampaign()
const key='wolnam-cinema.v2.campaign'
const single=process.argv.find(x=>x.startsWith('--standalone='))?.slice(13)
const scripts=single?[...readFileSync(single,'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]):['data.js','engine.js','sidewalk.js','relationships.js','game.js'].map(f=>readFileSync(f,'utf8'))
if(single){assert.equal(scripts.length,5);assert.ok(!/<script src=|<link rel="stylesheet"/.test(readFileSync(single,'utf8')))}
class Element{
 constructor(){this.innerHTML='';this.textContent='';this.dataset={};this.hidden=false;this.open=false;this.events={};this.style={setProperty:(k,v)=>{this.style[k]=v}};this.classes=new Set();this.classList={add:c=>this.classes.add(c),remove:c=>this.classes.delete(c),toggle:(c,b=!this.classes.has(c))=>b?this.classes.add(c):this.classes.delete(c)};this.attrs={};this.offsetWidth=50}
 addEventListener(k,v){this.events[k]=v}
 setAttribute(k,v){this.attrs[k]=v}
 getContext(){return null}
 showModal(){this.open=true}close(){this.open=false}querySelector(){return {focus(){}}}focus(){}
 play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}
}
const launch=(data={},realTravel=false,cinematics=false)=>{
 const settingsKey='wolnam-cinema.v1.settings';if(!data[settingsKey])data[settingsKey]=JSON.stringify({cinematics})
 const els=Object.fromEntries(['app','dialog','dialog-content','film','art','interact-area','storybox','endcard','location','notice','controls-hint','timer-bar','timer-seconds','journal-button','sound-button','episode-label','travel-layer','travel-canvas','travel-status','travel-interaction','travel-discovered','hope-meter','travel-arrow','travel-progress','walk-world','walk-hero','walk-hero-sprite','walk-field-hud','walk-field-title','walk-field-count','walk-field-hint','walk-field-time','walk-field-0','walk-field-1','walk-field-2','walk-carry-badge','walk-escort-sprite','walk-patrol-0','walk-patrol-1','walk-patrol-sprite-0','walk-patrol-sprite-1','walk-npc-0','walk-npc-1','walk-npc-2','walk-npc-3','walk-npc-4','walk-mark-0','walk-mark-1','walk-mark-2','walk-mark-3','walk-mark-4','reel-video','dialogue-motion','dialogue-video','previous-shot'].map(k=>[k,new Element()]))
 const doc={getElementById:id=>els[id],documentElement:new Element(),hidden:false,activeElement:new Element(),events:{},addEventListener(k,v){this.events[k]=v}}
 class Audio{play(){return Promise.resolve()}pause(){}}
 let raf,time=0
 const sb={document:doc,Audio,console,localStorage:{getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=v},requestAnimationFrame:f=>raf=f,matchMedia:()=>({matches:false})};sb.window=sb;vm.createContext(sb);for(const s of scripts)vm.runInContext(s,sb)
 if(single){assert.ok(Object.keys(sb.WC_ASSETS).length>67);assert.ok(!sb.WC_ASSETS.hangeolRig&&!sb.WC_ASSETS.travelMaterials);assert.ok(Object.entries(sb.WC_ASSETS).every(([id,v])=>v.startsWith(id==='score'?'data:audio/mpeg;':id.startsWith('motion-')?'data:video/mp4;':'data:image/webp;')))}
 const click=(action,attrs={})=>doc.events.click({target:{closest:()=>({dataset:{action,...attrs},disabled:false})}})
 const s=()=>JSON.parse(data[key])
 const node=()=>episode.nodes[s().node]
 const step=()=>sb.WolnamSidewalk.routeFor(s().node)?exitWalk():click('next',{node:s().node})
 const choose=id=>click('choose',{option:id,node:s().node})
 const advance=(sec)=>{for(let i=0;i<Math.ceil(sec*60);i++){const f=raf;time+=1000/60;f(time)}}
 const toDecision=()=>{for(let i=0;i<70&&node().next&&!node().chapterEnd&&!node().travel;i++)step();assert.ok(node().choice||node().action||node().end||node().chapterEnd||node().travel)}
 const keydown=k=>doc.events.keydown({key:k,repeat:false,target:{tagName:'BODY'},preventDefault(){}})
 const keyup=k=>doc.events.keyup({key:k})
 const exitWalk=()=>{keydown('ArrowRight');advance(9);keyup('ArrowRight');click('travel-interact',{point:'exit'});advance(.1)};
 const position=()=>parseFloat(els['walk-hero'].style['--x']);
 const approach=id=>{const route=sb.WolnamSidewalk.routeFor(s().node),p=route.points.find(p=>p.id===id);assert.ok(p);const delta=p.x-position(),key=delta>0?'ArrowRight':'ArrowLeft';keydown(key);advance(Math.abs(delta)/(38/route.world));keyup(key);assert.ok(Math.abs(position()-p.x)<2);};
 return {data,doc,els,click,s,node,step,choose,advance,toDecision,keydown,keyup,exitWalk,position,approach}
}
const h=launch();assert.match(h.els.app.innerHTML,/새 이야기 시작/)
h.click('new');assert.equal(h.s().node,'opening');assert.match(h.els.storybox.innerHTML,/누구의 목소리/)
h.keydown(' ');assert.equal(h.s().node,'opening');h.exitWalk();assert.equal(h.s().node,'narae-calls')
h.click('next',{node:'opening'});assert.equal(h.s().node,'narae-calls','stale input must be ignored')
h.toDecision();assert.equal(h.s().node,'trustchoice');h.keydown('1');assert.equal(h.s().history[0].id,'honest')
h.toDecision();assert.equal(h.s().node,'v7-duty-choice');assert.match(h.els.storybox.innerHTML,/결정 2 \/ 7/);h.choose('v7-stay');assert.match(h.els.notice.innerHTML,/나래/);
h.toDecision();assert.equal(h.s().node,'inspect');assert.match(h.els['interact-area'].innerHTML,/요구가 적힌 종이/);assert.equal((h.els['interact-area'].innerHTML.match(/class="hotspot"/g)||[]).length,3)
h.choose('paper');assert.equal(h.s().history[2].id,'paper');assert.equal(h.s().node,'paper')
h.toDecision();assert.equal(h.s().node,'v7-hear-choice');h.choose('v7-context');h.toDecision();assert.equal(h.s().node,'urgency');assert.match(h.els.storybox.innerHTML,/선택할 시간/)
const initial=h.s().remaining;h.advance(2);assert.ok(h.s().remaining<initial-1)
h.click('settings');const paused=h.s().remaining;h.advance(20);assert.equal(h.s().remaining,paused);assert.equal(h.s().node,'urgency')
h.click('toggle',{key:'timed'});h.click('close');h.advance(20);assert.equal(h.s().node,'urgency');assert.equal(h.s().remaining,paused)
h.click('settings');h.click('toggle',{key:'timed'});h.click('close');h.doc.hidden=true;h.doc.events.visibilitychange();h.advance(20);assert.equal(h.s().remaining,paused)
h.doc.hidden=false;h.doc.events.visibilitychange();h.advance(16);assert.equal(h.s().history[4].id,'call');assert.equal(h.s().history[4].timedOut,true)
h.toDecision();assert.equal(h.s().node,'v7-repair-choice');h.choose('v7-compare');h.toDecision();h.choose('public');h.toDecision();assert.equal(h.s().finished,false);assert.equal(h.s().node,'together');assert.match(h.els.endcard.innerHTML,/함께 남긴 목소리/);assert.ok(h.s().facts.length>=3)
h.click('journal');assert.match(h.els['dialog-content'].innerHTML,/실제 역사 기록/);assert.match(h.els['dialog-content'].innerHTML,/https:\/\//);h.click('close')
const chapterOneSaved={...h.data};h.click('home');assert.match(h.els.app.innerHTML,/이어하기/);h.click('continue');assert.match(h.els.endcard.innerHTML,/함께 남긴 목소리/)
const r=launch({...h.data});r.click('continue');assert.equal(r.s().node,'together');r.click('new-confirm');assert.match(r.els['dialog-content'].innerHTML,/새 여정/);r.click('new');assert.equal(r.s().node,'opening')
for(const [choices,expect] of [[['hide','v7-divide','paper','v7-official','pages','v7-compare','reserve'],'preserved'],[['hide','v7-wait','lamp','v7-witness','help','v7-home','hurry'],'incomplete']]){
 const a=launch();a.click('new');for(const id of choices){a.toDecision();a.choose(id)}a.toDecision()
 assert.equal(a.s().finished,false);assert.equal(a.s().node,expect)
 assert.ok(a.els.endcard.innerHTML.includes(episode.nodes[expect].chapterEnd.title))
}
const mid=launch();mid.click('new');mid.toDecision();mid.choose('promise');mid.toDecision();mid.choose('v7-divide');mid.toDecision();mid.choose('ink');mid.toDecision();mid.choose('v7-witness');mid.toDecision();mid.advance(4)
const snapshot=mid.s(),reload=launch({...mid.data});assert.match(reload.els.app.innerHTML,/이어하기/);reload.click('continue');assert.equal(reload.s().node,'urgency');assert.equal(reload.s().remaining,snapshot.remaining)
reload.choose('help');reload.toDecision();reload.choose('v7-talk');reload.toDecision();reload.choose('public');reload.toDecision();assert.equal(reload.s().finished,false);assert.ok(episode.nodes[reload.s().node].chapterEnd)
const walk=launch({...chapterOneSaved},true)
walk.click('continue');walk.step();walk.toDecision()
assert.equal(walk.s().node,'ym-travel-street')
assert.match(walk.els['travel-layer'].innerHTML,/walk-hero/);
walk.click('next',{node:walk.s().node});assert.equal(walk.s().node,'ym-travel-street','next blocked before arrival')
walk.click('travel-skip',{node:walk.s().node});assert.equal(walk.s().node,'ym-travel-street','removed skip cannot advance')
const startX=walk.position();walk.keydown('ArrowRight');walk.advance(1);assert.ok(walk.position()>startX+10);
walk.click('settings');const pausedX=walk.position();walk.advance(25);assert.equal(walk.position(),pausedX);assert.equal(walk.s().node,'ym-travel-street')
walk.click('close');walk.keydown('ArrowLeft');walk.advance(.5);walk.keyup('ArrowLeft');assert.ok(walk.position()<pausedX)
walk.exitWalk();walk.toDecision();assert.equal(walk.s().node,'ym-minu-choice')
walk.choose('exclude');assert.match(walk.els.notice.innerHTML,/민우/);assert.equal(walk.els.notice.dataset.tone,'wary')
walk.toDecision();walk.choose('own');walk.toDecision();assert.equal(walk.s().node,'ym-travel-courtyard')
walk.exitWalk();walk.toDecision();assert.equal(walk.s().node,'ym-crisis-choice')
walk.choose('scold');walk.toDecision();assert.ok(walk.s().visited.includes('ym-return-hurt'));assert.equal(walk.s().node,'v9-minu-choice');assert.ok(walk.s().visited.includes('v9-minu-wary'));walk.choose('v9-minu-seat');walk.toDecision()
walk.choose('leave');walk.toDecision();assert.equal(walk.s().finished,false);assert.equal(walk.s().node,'ym-end-empty');assert.match(walk.els.endcard.innerHTML,/제3화 계속/)
walk.step();walk.toDecision();assert.equal(walk.s().node,'y3-travel');assert.match(walk.els['travel-layer'].innerHTML,/walk-hero/)
walk.exitWalk();walk.toDecision();assert.equal(walk.s().node,'y3-plan-choice');assert.ok(walk.s().visited.includes('y3-old-hurt'))
walk.choose('impose');assert.equal(walk.els.notice.dataset.tone,'wary');walk.toDecision();assert.equal(walk.s().node,'y3-urgent-choice')
assert.equal((walk.els['interact-area'].innerHTML.match(/class="hotspot"/g)||[]).length,3)
assert.match(walk.els['interact-area'].innerHTML,/수첩으로 재확인/);assert.match(walk.els.storybox.innerHTML,/선택할 시간/)
walk.choose('guess');walk.toDecision();assert.equal(walk.s().node,'v9-letter-choice');walk.choose('v9-letter-note');walk.toDecision();assert.equal(walk.s().finished,false);assert.equal(walk.s().node,'y3-end-lost')
assert.match(walk.els.endcard.innerHTML,/제3화 · 끝/);assert.match(walk.els['episode-label'].innerHTML,/멀리 닿는 불빛/)
// Proximity interaction is real simulation; touch button and E share the
// guarded action. Preserve discovery through reload and journal, not stats.
const explore=launch({...chapterOneSaved},true)
explore.click('continue');explore.step();explore.toDecision()
explore.click('settings');explore.click('toggle',{key:'motion'});explore.click('close')
explore.click('travel-interact',{point:'street-student'});assert.equal(explore.doc.getElementById('dialog').open,false,'out of range must do nothing')
explore.approach('street-student')
assert.match(explore.els['travel-interaction'].innerHTML,/책을 든 청년/)
const priorStats=explore.s().stats;explore.keydown('e');assert.equal(explore.els.dialog.open,true)
assert.match(explore.els['dialog-content'].innerHTML,/책을 든 청년/)
assert.deepEqual(explore.s().stats,priorStats);assert.deepEqual(explore.s().exploration['ym-travel-street'],['street-student'])
explore.click('close');explore.click('journal');assert.match(explore.els['dialog-content'].innerHTML,/현장에서 만난 이야기/);explore.click('close')
const recoveredExplore=launch({...explore.data},true);recoveredExplore.click('continue');assert.deepEqual(recoveredExplore.s().exploration['ym-travel-street'],['street-student'])
recoveredExplore.approach('street-student');assert.equal(recoveredExplore.els['travel-interaction'].hidden,true,'already completed observation stays completed');
const fallback=launch({...chapterOneSaved});fallback.click('continue');fallback.step();fallback.toDecision();assert.match(fallback.els['travel-layer'].innerHTML,/walk-world/);fallback.click('travel-list');assert.equal(fallback.els.dialog.open,false);fallback.approach('street-vendor');fallback.keydown('e');assert.match(fallback.els['dialog-content'].innerHTML,/창작 대화/);assert.deepEqual(fallback.s().exploration['ym-travel-street'],['street-vendor']);fallback.click('close');fallback.exitWalk();fallback.toDecision();assert.equal(fallback.s().node,'ym-minu-choice')
const preview=launch();preview.click('preview-confirm');assert.match(preview.els['dialog-content'].innerHTML,/기본값/);preview.click('preview-start');assert.equal(preview.s().node,'ym-start');assert.equal(preview.s().history.length,7);preview.click('journal');assert.match(preview.els['dialog-content'].innerHTML,/사람들에게 남긴 말/);preview.click('close')
const p3=launch();p3.click('preview-confirm',{chapter:'3'});assert.match(p3.els['dialog-content'].innerHTML,/제3화 바로 시작/);p3.click('preview-start');assert.equal(p3.s().node,'y3-start');assert.equal(p3.s().history.length,12)
p3.toDecision();assert.equal(p3.s().node,'y3-travel');p3.exitWalk();p3.toDecision();p3.choose('consult');p3.toDecision();const oldTimer=p3.s().remaining;assert.equal(oldTimer,16)
p3.advance(2);p3.click('settings');const held=p3.s().remaining;p3.advance(20);assert.equal(p3.s().remaining,held);p3.click('close');p3.advance(17);assert.equal(p3.s().history.at(-1).id,'confirm');assert.equal(p3.s().history.at(-1).timedOut,true)
p3.toDecision();assert.equal(p3.s().node,'v9-letter-choice');p3.choose('v9-letter-note');p3.toDecision();assert.equal(p3.s().node,'y3-end-connected')
const E=globalThis.WolnamCinema,oldEp=loadCampaign({through:2}),oldSave=E.create(oldEp)
while(!oldSave.finished){const n=E.current(oldEp,oldSave),c=n.choice??n.action;c?E.choose(oldEp,oldSave,c.options[0].id):E.advance(oldEp,oldSave)}
const fromOld=launch({[key]:JSON.stringify(oldSave)});assert.match(fromOld.els.app.innerHTML,/이어하기/);fromOld.click('continue');assert.equal(fromOld.s().finished,false);assert.ok(episode.nodes[fromOld.s().node].chapterEnd);assert.equal(fromOld.s().history.filter(h=>h.autoRestored).length,4);assert.match(fromOld.els.endcard.innerHTML,/제3화 계속/)
fromOld.step();assert.equal(fromOld.s().node,'y3-start');assert.equal(fromOld.s().history.length,12)
console.log('Chapter 3 controller: prior-memory callback, new route, direct scene hotspots, timer pause/default, both endings, preview, prior finished-save migration passed.')
console.log('Campaign controller: chapter 2 memory feedback, actual side-scrolling movement, pause, no skip, later consequences, ending passed.')
console.log('Controller: menu, keyboard, 3 hotspots, 15-second timed choice, settings pause/off, hidden-tab pause, safe timeout, three endings, source journal, save/reload/restart passed.')

const menu5=launch();menu5.click('chapters');assert.match(menu5.els['dialog-content'].innerHTML,/오늘을 건네는 사람들/)
menu5.click('preview-confirm',{chapter:'4'});menu5.click('preview-start');assert.equal(menu5.s().node,'y4-start')
menu5.toDecision();menu5.choose('verify');menu5.toDecision();menu5.choose('peace');menu5.toDecision();
assert.equal(menu5.s().node,'v6-class-1');assert.equal(menu5.node().travel.route,'school')
menu5.exitWalk()
let seenLee=false
while(menu5.node().next&&!menu5.node().chapterEnd){if(menu5.node().speaker==='이상재'){seenLee=true;assert.match(menu5.els.storybox.innerHTML,/data-voice="lee"/);assert.match(menu5.els.storybox.innerHTML,/사료 기반 창작 장면/)}menu5.step()}
assert.ok(seenLee);assert.equal(menu5.s().node,'y4-class-choice');menu5.choose('circle');menu5.toDecision();assert.equal(menu5.s().node,'v9-class-choice');menu5.choose('v9-class-turn');menu5.toDecision();menu5.step();menu5.toDecision();assert.equal(menu5.s().node,'y5-unity')
menu5.choose('unite');menu5.toDecision();assert.equal(menu5.s().node,'v6-archive-1');assert.equal(menu5.node().travel.route,'archive');menu5.exitWalk();menu5.toDecision();assert.equal(menu5.s().node,'v9-reunion-choice');menu5.choose('v9-reunion-agree');menu5.toDecision();menu5.choose('inherit');menu5.toDecision();assert.equal(menu5.s().finished,true);assert.equal(menu5.s().facts.length,27);assert.match(menu5.els.endcard.innerHTML,/실제 광복은 플레이 선택과 무관/)
console.log('controller: 2D interaction, E and proximity inspection, discovery journal/reload, 5 chapter selection, new art/speaker palette, school + archive and final ending passed.')

const reel=launch({},false,true);reel.click('new');assert.equal(reel.s().node,'opening');assert.match(reel.els.app.innerHTML,/시네마틱 건너뛰기/);reel.advance(4);assert.match(reel.els.app.innerHTML,/월남 이상재/);reel.advance(9);assert.match(reel.els.app.innerHTML,/storybox/);assert.equal(reel.s().node,'opening');
const skip=launch({},false,true);skip.click('new');skip.keydown('Escape');assert.match(skip.els.app.innerHTML,/storybox/);assert.equal(skip.s().node,'opening');
const stage=launch({},false,true);stage.click('preview-confirm',{chapter:'4'});stage.click('preview-start');assert.match(stage.els.app.innerHTML,/1919 · 경성/);stage.click('reel-skip');assert.equal(stage.s().node,'y4-start');assert.match(stage.els.app.innerHTML,/storybox/);
console.log('Cinematic reels: opening auto-play, keyboard skip, stage preview skip, unchanged story state.');

// New decision memories, explicit save migration, and progress in the first chapter.
const old6=loadCampaign({revision:6});const old6save=E.create(old6);
while(old6save.node!=='ym-start'){const n=E.current(old6,old6save),c=n.choice??n.action;c?E.choose(old6,old6save,c.options[0].id):E.advance(old6,old6save)}
const restored6=launch({[key]:JSON.stringify(old6save)});
assert.match(restored6.els.app.innerHTML,/기본값으로 적용/);restored6.click('continue');
assert.equal(restored6.s().node,'ym-start');assert.equal(restored6.s().history.filter(h=>h.autoRestored).length,3);
restored6.click('journal');assert.match(restored6.els['dialog-content'].innerHTML,/새로 생긴 선택 3개/);restored6.click('close');
console.log('First chapter: seven decision steps, new memories, choices restored explicitly, progress and recap.');

const galleryKey='wolnam-cinema.v1.endings'
const emptyGallery=launch();emptyGallery.click('gallery');assert.match(emptyGallery.els['dialog-content'].innerHTML,/0 \/ 8/);assert.equal((emptyGallery.els['dialog-content'].innerHTML.match(/아직 만나지 못한 결말/g)||[]).length,8);assert.doesNotMatch(emptyGallery.els['dialog-content'].innerHTML,/배움의 등불/);
emptyGallery.click('gallery-detail',{ending:'v8-end-classroom'});assert.match(emptyGallery.els['dialog-content'].innerHTML,/0 \/ 8/)
const beforeEnding=E.create(episode)
while(beforeEnding.node!=='v8-end-classroom-5'){const n=E.current(episode,beforeEnding),c=n.choice??n.action;assert.ok(c?E.choose(episode,beforeEnding,c.options[0].id):E.advance(episode,beforeEnding))}
const endingPlayer=launch({[key]:JSON.stringify(beforeEnding)});endingPlayer.click('continue');endingPlayer.step();assert.equal(endingPlayer.s().node,'v8-end-classroom');assert.match(endingPlayer.els.endcard.innerHTML,/새로운 결말을 만났습니다/);assert.deepEqual(JSON.parse(endingPlayer.data[galleryKey]),['v8-end-classroom'])
endingPlayer.click('gallery');assert.match(endingPlayer.els['dialog-content'].innerHTML,/1 \/ 8/);assert.match(endingPlayer.els['dialog-content'].innerHTML,/배움의 등불/);assert.doesNotMatch(endingPlayer.els['dialog-content'].innerHTML,/잊히지 않는 기록/)
endingPlayer.click('gallery-detail',{ending:'v8-end-classroom'});assert.match(endingPlayer.els['dialog-content'].innerHTML,/여기 적힌 글자들은 누구 이야기예요/);assert.equal(endingPlayer.s().node,'v8-end-classroom')
endingPlayer.click('gallery');endingPlayer.click('rewind');endingPlayer.click('rewind-confirm',{decision:'y5-archive'});assert.match(endingPlayer.els['dialog-content'].innerHTML,/이 선택으로 돌아갈까요/);endingPlayer.click('rewind');assert.equal(endingPlayer.s().node,'v8-end-classroom')
endingPlayer.click('rewind-confirm',{decision:'y5-archive'});endingPlayer.click('rewind-start');assert.equal(endingPlayer.s().node,'y5-archive');assert.equal(endingPlayer.s().history.length,21);endingPlayer.choose('repair');endingPlayer.toDecision();assert.equal(endingPlayer.s().node,'y5-end-hope');assert.deepEqual(JSON.parse(endingPlayer.data[galleryKey]),['y5-end-hope','v8-end-classroom'])
const reopened=launch({...endingPlayer.data});reopened.click('gallery');assert.match(reopened.els['dialog-content'].innerHTML,/2 \/ 8/);reopened.click('close');reopened.click('new');reopened.click('gallery');assert.match(reopened.els['dialog-content'].innerHTML,/2 \/ 8/)
const old7=loadCampaign({revision:7}),ended7=E.create(old7);while(!ended7.finished){const n=E.current(old7,ended7),c=n.choice??n.action;assert.ok(c?E.choose(old7,ended7,c.options[0].id):E.advance(old7,ended7))}
assert.equal(ended7.node,'y5-end-hope');const oldEnding=launch({[key]:JSON.stringify(ended7)});assert.match(oldEnding.els.app.innerHTML,/이전 결말은 서가에 보존/);assert.deepEqual(JSON.parse(oldEnding.data[galleryKey]),['y5-end-hope']);oldEnding.click('continue');assert.equal(oldEnding.s().node,'v8-end-classroom');assert.deepEqual(JSON.parse(oldEnding.data[galleryKey]),['y5-end-hope','v8-end-classroom'])
console.log('v0.8 controller: hidden gallery, actual unlock, detail, cancel/rewind, alternate ending, persistent discovery, prior completed ending preserved.')

// v0.9: incident notice, actual scene interaction, timer pause/timeout,
// later recall text, and four new decisions available through all input paths.
const stateBefore=(id,pick={})=>{const s=E.create(episode);while(!s.finished&&s.node!==id){const n=E.current(episode,s),d=n.choice||n.action;assert.ok(d?E.choose(episode,s,pick[s.node]||d.options[0].id):E.advance(episode,s))}assert.equal(s.node,id);return s};
const guest=launch({[key]:JSON.stringify(stateBefore('v9-door'))});guest.click('continue');assert.match(guest.els.notice.innerHTML,/늦게 도착한 손님/);assert.match(guest.els.notice.innerHTML,/돌발 상황/);assert.equal(guest.els.art.dataset.shot,'incident-minu');guest.toDecision();assert.equal(guest.s().node,'v9-minu-choice');assert.match(guest.els.storybox.innerHTML,/결정 4 \/ 5/);guest.keydown('2');assert.equal(guest.s().history.at(-1).id,'v9-minu-lead');assert.match(guest.els.notice.innerHTML,/민우/)
const echo=launch({[key]:JSON.stringify(stateBefore('v9-minu-return-lead',{'v9-minu-choice':'v9-minu-lead'}))});echo.click('continue');assert.match(echo.els.storybox.innerHTML,/손님을 소개하라고/);assert.match(echo.els.notice.innerHTML,/지난 선택의 기억/);assert.match(echo.els.notice.innerHTML,/1904년/);
const letter=launch({[key]:JSON.stringify(stateBefore('v9-letter-arrives'))});letter.click('continue');assert.match(letter.els.notice.innerHTML,/돌아온 편지/);letter.toDecision();assert.equal(letter.s().node,'v9-letter-choice');assert.equal(letter.s().remaining,18);assert.equal((letter.els['interact-area'].innerHTML.match(/class="hotspot"/g)||[]).length,3);letter.advance(3);letter.click('settings');const ltime=letter.s().remaining;letter.advance(24);assert.equal(letter.s().remaining,ltime);letter.click('close');letter.advance(20);assert.equal(letter.s().history.at(-1).id,'v9-letter-note');assert.equal(letter.s().history.at(-1).timedOut,true)
const classroom=launch({[key]:JSON.stringify(stateBefore('v9-class-door',{'v9-letter-choice':'v9-letter-visit'}))});classroom.click('continue');assert.match(classroom.els.notice.innerHTML,/마지막 배움의 자리/);classroom.toDecision();assert.ok(classroom.s().visited.includes('v9-class-visit'));classroom.choose('v9-class-pair');assert.match(classroom.els.notice.innerHTML,/민우/);
const reunion=launch({[key]:JSON.stringify(stateBefore('v9-reunion',{'v9-minu-choice':'v9-minu-lead','v9-letter-choice':'v9-letter-visit','v9-class-choice':'v9-class-pair'}))});reunion.click('continue');assert.match(reunion.els.notice.innerHTML,/오래된 약속의 무게/);reunion.toDecision();assert.ok(reunion.s().visited.includes('v9-reunion-mentor'));assert.ok(reunion.s().visited.includes('v9-reunion-visit'));reunion.choose('v9-reunion-share');reunion.toDecision();assert.equal(reunion.s().node,'y5-archive');reunion.choose('inherit');reunion.toDecision();assert.equal(reunion.s().finished,true);assert.equal(reunion.s().history.length,22)
const old8=loadCampaign({revision:8}),old8save=E.create(old8);while(!old8save.finished){const n=E.current(old8,old8save),d=n.choice||n.action;assert.ok(d?E.choose(old8,old8save,d.options[0].id):E.advance(old8,old8save))}
const restored8=launch({[key]:JSON.stringify(old8save)});restored8.click('continue');assert.equal(restored8.s().node,old8save.node);assert.equal(restored8.s().history.filter(h=>h.autoRestored).length,4);assert.deepEqual(restored8.s().stats,old8save.stats);restored8.click('journal');assert.match(restored8.els['dialog-content'].innerHTML,/새로 생긴 선택 4개/);
console.log('v0.9 controller: 4 incident alerts, 18-second interactive hotspots, delayed recall notice, 22 choices, neutral prior-save restoration.')

// v0.10 presentation-only close-ups and media reels. The actual MP4s are
// separately probed and decoded; this exercises the controller and fallback.
const naraeCut=launch({[key]:JSON.stringify(stateBefore('narae-calls'))});naraeCut.click('continue');assert.equal(naraeCut.els.art.dataset.shot,'cut-narae');naraeCut.toDecision();assert.equal(naraeCut.s().node,'trustchoice');assert.equal(naraeCut.els.art.dataset.shot,'alley');
const letterCut=launch({[key]:JSON.stringify(stateBefore('v9-letter-arrives'))});letterCut.click('continue');assert.equal(letterCut.els.art.dataset.shot,'cut-letter');letterCut.toDecision();assert.equal(letterCut.s().node,'v9-letter-choice');assert.equal(letterCut.els.art.dataset.shot,'incident-letter');assert.equal((letterCut.els['interact-area'].innerHTML.match(/class="hotspot"/g)||[]).length,3);
const stormSave=stateBefore('crowd'),storm=launch({[key]:JSON.stringify(stormSave)},false,true);storm.click('continue');storm.step();assert.equal(storm.s().node,'rain');assert.match(storm.els.app.innerHTML,/<video id="reel-video"/);assert.match(storm.els.app.innerHTML,/1898 · 종로/);assert.equal(storm.s().history.length,stormSave.history.length);
const vid=storm.els['reel-video'];vid.events.playing();assert.ok(vid.classes.has('is-playing'));vid.events.error();assert.ok(!vid.classes.has('is-playing'));
storm.doc.hidden=true;storm.doc.events.visibilitychange();assert.equal(vid.paused,true);storm.advance(30);assert.equal(storm.s().node,'rain');assert.match(storm.els.app.innerHTML,/시네마틱 건너뛰기/);storm.doc.hidden=false;storm.doc.events.visibilitychange();assert.equal(vid.paused,false);storm.click('reel-skip');assert.equal(vid.paused,true);assert.equal(storm.s().node,'rain');assert.match(storm.els.storybox.innerHTML,/빗줄기/);storm.step();assert.equal(storm.s().node,'urgency');assert.equal(storm.s().remaining,15)
const liberationSave=stateBefore('y5-years');const liberation=launch({[key]:JSON.stringify(liberationSave)},false,true);liberation.click('continue');liberation.step();assert.equal(liberation.s().node,'y5-liberation');assert.match(liberation.els.app.innerHTML,/<video id="reel-video"/);assert.match(liberation.els.app.innerHTML,/1945 · 8월 15일/);liberation.advance(7);assert.match(liberation.els.app.innerHTML,/storybox/);assert.equal(liberation.s().node,'y5-liberation');liberation.step();assert.equal(liberation.els.art.dataset.shot,'cut-liberation')
const reduced=launch({[key]:JSON.stringify(stormSave),'wolnam-cinema.v1.settings':JSON.stringify({cinematics:true,motion:false})});reduced.click('continue');reduced.step();assert.doesNotMatch(reduced.els.app.innerHTML,/<video id="reel-video"/);assert.match(reduced.els.app.innerHTML,/시네마틱 건너뛰기/);reduced.click('reel-skip');assert.equal(reduced.s().node,'rain');
const noMovies=launch({[key]:JSON.stringify(stormSave)},false,false);noMovies.click('continue');noMovies.step();assert.doesNotMatch(noMovies.els.app.innerHTML,/<video id="reel-video"/);assert.equal(noMovies.s().node,'rain');assert.match(noMovies.els.storybox.innerHTML,/빗줄기/);
console.log('v0.10 controller: 8 new close-up assets, preserved interactive hotspots, motion reels auto-start/skip/auto-finish, media error fallback, hidden-tab pause, reduced motion and disabled cinematics.')

const gesture=launch({[key]:JSON.stringify(stateBefore('v6-visit-2'))},false,true);gesture.click('continue');gesture.step();assert.equal(gesture.s().node,'v6-visit-3');assert.match(gesture.els.app.innerHTML,/<video id="reel-video"/);assert.match(gesture.els.app.innerHTML,/1927 · 이상재 선생님/);gesture.advance(3);assert.match(gesture.els.app.innerHTML,/storybox/);assert.equal(gesture.s().node,'v6-visit-3');assert.equal(gesture.els.art.dataset.shot,'cut-farewell');
console.log('v0.10 gesture clip: natural beat transition, 2.6-second auto-finish, unchanged story state.');

// v0.11: the character moves inside a normal dialogue beat; it never blocks
// input, replays on a timer, advances the graph, or overlays a choice.
const msave=stateBefore('ym-meet-minu'),m=launch({[key]:JSON.stringify(msave)});m.click('continue');assert.equal(m.s().node,'ym-meet-minu');assert.equal(m.els.art.dataset.shot,'cut-minu-animated');assert.match(m.els['dialogue-motion'].innerHTML,/<video id="dialogue-video"/);assert.match(m.els.storybox.innerHTML,/저 벽보/);assert.match(m.els.storybox.innerHTML,/다음 대사/);const mv=m.els['dialogue-video'];mv.events.playing();assert.ok(m.els['dialogue-motion'].classes.has('is-playing'));m.advance(4);assert.equal(m.s().node,'ym-meet-minu','motion never advances dialogue');m.click('settings');assert.equal(mv.paused,true);m.click('close');assert.equal(mv.paused,false);m.doc.hidden=true;m.doc.events.visibilitychange();assert.equal(mv.paused,true);m.doc.hidden=false;m.doc.events.visibilitychange();assert.equal(mv.paused,false);mv.events.ended();m.click('settings');m.click('close');assert.equal(m.s().node,'ym-meet-minu');const stale=mv.events.playing;m.step();assert.equal(m.s().node,'ym-minu-asks');assert.equal(m.els['dialogue-motion'].innerHTML,'');assert.equal(mv.paused,true);stale();assert.ok(!m.els['dialogue-motion'].classes.has('is-playing'));assert.ok(m.els['previous-shot'].classes.has('dissolve'));m.step();assert.equal(m.s().node,'ym-minu-choice');assert.ok(!m.els['previous-shot'].classes.has('dissolve'));assert.equal(m.s().history.length,msave.history.length);
const mf=launch({[key]:JSON.stringify(msave)});mf.click('continue');mf.els['dialogue-video'].events.playing();mf.els['dialogue-video'].events.error();assert.ok(!mf.els['dialogue-motion'].classes.has('is-playing'));mf.step();assert.equal(mf.s().node,'ym-minu-asks');
const mr=launch({[key]:JSON.stringify(msave),'wolnam-cinema.v1.settings':JSON.stringify({motion:false,cinematics:false})});mr.click('continue');assert.equal(mr.els['dialogue-motion'].innerHTML,'');assert.equal(mr.els.art.dataset.shot,'cut-minu-animated');mr.click('settings');mr.click('toggle',{key:'motion'});assert.match(mr.els['dialogue-motion'].innerHTML,/<video/);assert.equal(mr.els['dialogue-video'].paused,true);mr.click('close');assert.equal(mr.els['dialogue-video'].paused,false);mr.click('settings');mr.click('toggle',{key:'motion'});assert.equal(mr.els['dialogue-motion'].innerHTML,'');mr.click('close');mr.step();assert.ok(!mr.els['previous-shot'].classes.has('dissolve'));
console.log('v0.11 in-dialogue motion: same-beat controls, no auto-advance, modal/hidden pause, ended hold, error fallback, stale callback guards, motion setting, true outgoing-shot dissolve and choice safety.');

// v0.12: actual choice-dependent art and memory detail only for visited choices.
// Verify two different reactions from the same decision, plus neutral and delayed.
for(const [id,option,expected] of [
 ['trustchoice','honest','reaction-narae-relieved'],['trustchoice','hide','reaction-narae-concern'],['trustchoice','promise','reaction-narae-relieved'],
 ['v7-duty-choice','v7-stay','reaction-narae-relieved'],['v7-duty-choice','v7-wait','reaction-narae-concern'],
 ['ym-minu-choice','join','reaction-minu-relieved'],['ym-minu-choice','exclude','reaction-minu-hurt'],['ym-minu-choice','point','cut-minu'],
 ['v9-reunion-choice','v9-reunion-share','reaction-reunion-narae'],['v9-reunion-choice','v9-reunion-keeper','reaction-reunion-suyeon']
]){
 const p=launch({[key]:JSON.stringify(stateBefore(id))});p.click('continue');p.choose(option);
 assert.equal(p.els.art.dataset.shot,expected,id+' '+option);
 const before=JSON.stringify(p.s());const memory=p.s().history.at(-1);
 p.click('journal');assert.match(p.els['dialog-content'].innerHTML,/지나온 선택/);
 p.click('memory-list');assert.match(p.els['dialog-content'].innerHTML,/선택 장면 수첩/);assert.ok(p.els['dialog-content'].innerHTML.includes('data-decision="'+id+'"'));
 p.click('memory-detail',{decision:id});assert.match(p.els['dialog-content'].innerHTML,/지나온 장면/);
 assert.ok(p.els['dialog-content'].innerHTML.includes('--shot-'+expected),id+' actual memory shot');
 assert.ok(p.els['dialog-content'].innerHTML.includes(memory.label));assert.ok(p.els['dialog-content'].innerHTML.includes(memory.memory.text));
 p.advance(20);assert.equal(JSON.stringify(p.s()),before,'memory does not mutate story');
 p.click('memory-list');assert.match(p.els['dialog-content'].innerHTML,/선택 장면 수첩/);const gallery=p.els['dialog-content'].innerHTML;p.click('memory-detail',{decision:'y5-archive'});if(!p.s().history.some(h=>h.node==='y5-archive'))assert.equal(p.els['dialog-content'].innerHTML,gallery,'future choice unavailable');
 p.click('close');assert.equal(JSON.stringify(p.s()),before);
}
for(const [opts,shot,nid] of [
 [{'y3-plan-choice':'consult','y3-urgent-choice':'confirm'},'reaction-suyeon-trust','v9-letter-close'],
 [{'y3-plan-choice':'impose','y3-urgent-choice':'acknowledge'},'reaction-suyeon-guarded','v9-letter-wary'],
 [{'y3-plan-choice':'propose','y3-urgent-choice':'acknowledge'},'incident-letter','v9-letter-neutral']
]){
 const p=launch({[key]:JSON.stringify(stateBefore('v9-letter-arrives',opts))});p.click('continue');p.step();assert.equal(p.s().node,nid);assert.equal(p.els.art.dataset.shot,shot);
}
const memoryClock=launch({[key]:JSON.stringify(stateBefore('urgency'))});memoryClock.click('continue');memoryClock.advance(2);memoryClock.click('journal');memoryClock.click('memory-list');const clock=memoryClock.s().remaining;memoryClock.advance(25);assert.equal(memoryClock.s().remaining,clock);assert.equal(memoryClock.s().node,'urgency');memoryClock.click('close');memoryClock.advance(1);assert.ok(memoryClock.s().remaining<clock);
const savedReaction=launch({[key]:JSON.stringify(stateBefore('ym-minu-wary',{'ym-minu-choice':'exclude'}))});savedReaction.click('continue');assert.equal(savedReaction.els.art.dataset.shot,'reaction-minu-hurt');savedReaction.click('journal');savedReaction.click('memory-list');savedReaction.click('memory-detail',{decision:'ym-minu-choice'});assert.match(savedReaction.els['dialog-content'].innerHTML,/reaction-minu-hurt/);assert.doesNotMatch(savedReaction.els['dialog-content'].innerHTML,/reaction-minu-relieved/);
console.log('v0.12: 10 immediate choice-reactive cases, 3 delayed relationship-dependent cuts, read-only memories, no future branch leaks, timer pause, save reload and unchanged state.');

const completedMem=launch({...reunion.data});completedMem.click('continue');completedMem.click('journal');completedMem.click('memory-list');assert.equal((completedMem.els['dialog-content'].innerHTML.match(/data-decision="/g)||[]).length,22);const fullbefore=JSON.stringify(completedMem.s());
for(const h of completedMem.s().history){completedMem.click('memory-detail',{decision:h.node});assert.match(completedMem.els['dialog-content'].innerHTML,/지나온 장면/);assert.ok(completedMem.els['dialog-content'].innerHTML.includes(h.label));completedMem.click('memory-list')}
assert.equal(JSON.stringify(completedMem.s()),fullbefore);
restored8.click('memory-list');restored8.click('memory-detail',{decision:'v9-minu-choice'});assert.match(restored8.els['dialog-content'].innerHTML,/이전 저장에서 적용된 선택/);
console.log('v0.12: all 22 completed-route decisions available; saved prior-version defaults clearly marked.');

// v0.13: two distinct moving performances, chosen by the actual branch.
for(const [opt,id,clip] of [['join','ym-minu-warm','motion-minu-relieved'],['exclude','ym-minu-wary','motion-minu-hurt'],['point','ym-minu-neutral',null]]){
 const g=launch({[key]:JSON.stringify(stateBefore('ym-minu-choice'))});g.click('continue');g.choose(opt);assert.equal(g.s().node,id);
 const layer=g.els['dialogue-motion'],v=g.els['dialogue-video'];
 if(clip){
  if(single)assert.match(layer.innerHTML,/data:video\/mp4;base64,/);
  else assert.ok(layer.innerHTML.includes(clip+'.mp4'));
  assert.equal(v.paused,false);v.events.playing();assert.ok(layer.classes.has('is-playing'));
  const state=JSON.stringify(g.s());g.advance(4);assert.equal(JSON.stringify(g.s()),state);
  g.click('journal');assert.equal(v.paused,true);g.click('close');assert.equal(v.paused,false);
  v.events.ended();g.step();assert.equal(layer.innerHTML,'');assert.equal(v.paused,true);
 }else assert.equal(layer.innerHTML,'','neutral branch remains static');
 const reduced=launch({[key]:JSON.stringify(stateBefore('ym-minu-choice')),'wolnam-cinema.v1.settings':JSON.stringify({motion:false,cinematics:false})});reduced.click('continue');reduced.choose(opt);assert.equal(reduced.els['dialogue-motion'].innerHTML,'');
 if(clip)assert.equal(reduced.els.art.dataset.shot,clip==='motion-minu-relieved'?'reaction-minu-relieved':'reaction-minu-hurt');
}
console.log('v0.13: exact branch animation, neutral static, pause/end/skip, reduced motion with expressive still.');
// v0.14: no map or travel mode. Each side event is opened only at the
// actual character position. Completing one leaves root and branch in place.
for(const anchor of ['errand','ym-travel-street','ym-travel-courtyard','y3-travel','v6-class-1','v6-archive-1']){
 const g=launch({[key]:JSON.stringify(stateBefore(anchor))});g.click('continue');
 assert.equal(g.s().node,anchor);assert.match(g.els['travel-layer'].innerHTML,/walk-world/);
 assert.doesNotMatch(g.els['travel-layer'].innerHTML+g.els.storybox.innerHTML,/travel-canvas|side-player-marker|목적지로 이동|travel-3d|side-map/);
 const quests=episode.sidequests.filter(q=>q.anchor===anchor);
 for(const quest of quests){
  const before=g.s(),x=g.position();
  g.click('travel-interact',{point:quest.id});assert.equal(g.els.dialog.open,false);
  g.approach(quest.id);assert.match(g.els['travel-interaction'].innerHTML,/대화하기/);
  const near=g.position();g.keydown('e');assert.equal(g.els.dialog.dataset.mode,'side-scene');assert.ok(g.els['dialog-content'].innerHTML.includes(quest.intro[0][1]));
  g.keydown('ArrowRight');g.advance(10);assert.equal(g.position(),near,'dialogue freezes location');
  g.click('side-choose',{quest:quest.id,option:quest.options[0].id});assert.equal(g.s().sidequests?.[quest.id],undefined,'cannot choose before presented dialogue');
  for(let i=1;i<quest.intro.length;i++)g.click('side-next');
  assert.ok(g.els['dialog-content'].innerHTML.includes(quest.options[0].label));
  g.click('side-choose',{quest:quest.id,option:quest.options[0].id});
  assert.equal(g.s().sidequests[quest.id],quest.options[0].id);assert.deepEqual(g.s().stats,before.stats);assert.deepEqual(g.s().history,before.history);assert.equal(g.s().node,anchor);
  for(let i=1;i<quest.options[0].response.length;i++)g.click('side-next');
  assert.match(g.els['dialog-content'].innerHTML,/인연 보너스 \+2/);
  const result=JSON.stringify(g.s());g.click('close');assert.equal(g.position(),near);g.keydown('e');g.click('side-choose',{quest:quest.id,option:quest.options[0].id});assert.equal(JSON.stringify(g.s()),result,'cannot farm points');
  g.click('journal');assert.ok(g.els['dialog-content'].innerHTML.includes(quest.title));g.click('close');
  const re=launch({...g.data});re.click('continue');assert.equal(re.s().sidequests[quest.id],quest.options[0].id);
 }
 g.exitWalk();assert.equal(g.s().node,episode.nodes[anchor].next);
}
for(const anchor of ['opening','y4-start','v6-visit-1']){
 const g=launch({[key]:JSON.stringify(stateBefore(anchor))});g.click('continue');
 assert.match(g.els['travel-layer'].innerHTML,/walk-hero/);assert.match(g.els['travel-layer'].innerHTML,/주요 인물/);
 const start=g.position();const startCamera=g.els['walk-world'].style['--camera'];
 g.keydown('ArrowRight');g.advance(3.4);g.keyup('ArrowRight');
 assert.ok(g.position()>start+30);assert.notEqual(g.els['walk-world'].style['--camera'],startCamera);
 g.exitWalk();assert.equal(g.s().node,episode.nodes[anchor].next);
}
console.log('v0.14: continuous side-scrolling routes; ten physical optional events; proximity gates, freeze, return to same x, no double score, reload, camera tracking, and explicit arrival.');
const introWalk=launch();introWalk.click('new');
const touch={dataset:{direction:'right'},classList:{add(){},remove(){}},setPointerCapture(){},closest(){return this}}
introWalk.doc.events.pointerdown({target:touch,pointerId:1,preventDefault(){}})
introWalk.advance(.8);assert.ok(introWalk.position()>14)
introWalk.doc.events.pointerup({target:touch,pointerId:1});introWalk.advance(.1);const releaseX=introWalk.position();introWalk.advance(1);assert.equal(introWalk.position(),releaseX)
introWalk.exitWalk();assert.equal(introWalk.s().node,'narae-calls');assert.ok(!introWalk.els.film.classes.has('walk-conversation'));assert.equal(introWalk.els['travel-layer'].hidden,true);assert.match(introWalk.els.storybox.innerHTML,/한결아/);introWalk.step();assert.equal(introWalk.s().node,'errand');assert.ok(!introWalk.els.film.classes.has('walk-conversation'))
console.log('v0.14: pointer hold/release and illustrated main dialogue before the next route.')

// v0.15 physical incident controls: no action from a distant target, actual
// walk-to-target E/click, pause with settings, no duplicate reward, reload.
for(const f of episode.fieldEvents){
 const g=launch({[key]:JSON.stringify(stateBefore(f.anchor))});g.click('continue');
 const before=g.s(),ids=f.targets.map((_,i)=>'field-'+f.id+'-'+i);
 const go=x=>{const delta=x-g.position(),k=delta>0?'ArrowRight':'ArrowLeft';if(Math.abs(delta)>.1){g.keydown(k);g.advance(Math.abs(delta)/(38/2.62));g.keyup(k)}};
 g.click('travel-interact',{point:ids[0]});assert.equal(g.s().fieldEvents,undefined);
 const patrolStart=g.els['walk-patrol-0'].style['--x'];go(f.trigger+1);
 assert.equal(g.els['walk-field-hud'].hidden,false);assert.notEqual(g.els['walk-patrol-0'].style['--x'],patrolStart);
 const time=g.els['walk-field-time'].style['--remaining'];g.click('settings');g.advance(40);assert.equal(g.els['walk-field-time'].style['--remaining'],time);g.click('close');
 for(let i=0;i<f.targets.length;i++){
  if(f.type==='escort'&&i===1){go(53);g.advance(1.6);go(82);g.advance(3);break}
  let t=parseFloat(g.els['walk-field-'+i].style['--x']);go(t);
  if(f.type==='wind'){t=parseFloat(g.els['walk-field-'+i].style['--x']);go(t)}
  g.click('travel-interact',{point:ids[i]});
  if(f.type==='carry'&&i===0)assert.equal(g.els['walk-carry-badge'].hidden,false);
 }
 assert.equal(g.s().fieldEvents[f.id],'complete',f.id);assert.equal(E.sideBonus(episode,g.s()),1);assert.deepEqual(g.s().stats,before.stats);assert.deepEqual(g.s().history,before.history);assert.ok(E.validateState(episode,g.s()));
 assert.equal(g.els['walk-field-hud'].hidden,true);assert.match(g.els.notice.innerHTML,/인연 \+1/);
 const saved=JSON.stringify(g.s());g.click('travel-interact',{point:ids[0]});assert.equal(JSON.stringify(g.s()),saved);
 g.click('journal');assert.ok(g.els['dialog-content'].innerHTML.includes(f.memory));g.click('close');
 const reload=launch({...g.data});reload.click('continue');assert.equal(reload.s().fieldEvents[f.id],'complete');assert.equal(reload.els['walk-field-hud'].hidden,true);
 g.exitWalk();assert.equal(g.s().node,episode.nodes[f.anchor].next);
}
console.log('v0.15: all five playable incidents complete via physical input, asynchronous patrol, pause, one-time score, journal, reload and optional arrival.')
const newFlow=launch({[key]:JSON.stringify(stateBefore('errand'))});newFlow.click('continue')
const initialX=newFlow.position();newFlow.click('walk-target',{point:'child-letter'});newFlow.advance(2.8);
assert.ok(newFlow.position()>initialX+10);assert.equal(newFlow.els.dialog.open,false);newFlow.click('walk-target',{point:'child-letter'});assert.equal(newFlow.els.dialog.dataset.mode,'side-scene');assert.match(newFlow.els['dialog-content'].innerHTML,/encounter-stage/);assert.match(newFlow.els['dialog-content'].innerHTML,/encounter-child/)
newFlow.click('close');newFlow.keydown('ArrowRight');newFlow.advance(8);newFlow.keyup('ArrowRight');assert.equal(newFlow.s().node,'errand');newFlow.click('travel-interact',{point:'exit'});newFlow.advance(.1);assert.equal(newFlow.s().node,episode.nodes.errand.next)
const pairCases=[['v13-bridge-3-2',{'ym-author-choice':'relay','ym-final-choice':'listen'}, /민우가 수첩/],['v13-bridge-3-2',{'ym-author-choice':'omit','ym-final-choice':'leave'},/마음에 걸렸던 말/],['v13-bridge-4-2',{'y3-plan-choice':'propose','y3-urgent-choice':'acknowledge','v9-letter-choice':'v9-letter-visit'},/수연 씨가 글자/],['v13-bridge-4-2',{'y3-plan-choice':'impose','y3-urgent-choice':'guess','v9-letter-choice':'v9-letter-copy'},/다툰 게/]];
for(const [anchor,picks,re] of pairCases){const g=launch({[key]:JSON.stringify(stateBefore(anchor,picks))});g.click('continue');assert.match(g.els.storybox.innerHTML,re);g.click('journal');assert.match(g.els['dialog-content'].innerHTML,/사람들 사이에 남은 기억/);assert.match(g.els['dialog-content'].innerHTML,/relationship-network/)}
const alert=launch({[key]:JSON.stringify(stateBefore('y3-plan-choice'))});alert.click('continue');alert.choose('impose');assert.match(alert.els.notice.innerHTML,/민우 · 수연/);
console.log('v0.17: click-to-approach, explicit NPC interaction, close-up art, saved pair-dependent dialogue, relationship memory, distinct reactions verified.')
// v0.18: physical crisis scene: the same world interaction opens a genuinely
// different set of selectable actions depending on past history, not just text.
for(const [tone,picks] of [['warm',{'ym-minu-choice':'join','ym-author-choice':'own','ym-crisis-choice':'reassure','ym-final-choice':'listen'}],['wary',{'ym-minu-choice':'exclude','ym-author-choice':'omit','ym-crisis-choice':'scold','ym-final-choice':'leave'}]]){
 const s=stateBefore('y3-spring',picks),q=E.sideAt(episode,s.node,s).find(q=>q.id==='crisis-letter');assert.equal(q.tone,tone)
 const g=launch({[key]:JSON.stringify(s)});g.click('continue');assert.match(g.els['travel-layer'].innerHTML,/walk-crisis/);assert.match(g.els.notice.innerHTML,/빗속의 약속/);
 g.click('walk-target',{point:q.id});g.advance(4);g.click('walk-target',{point:q.id});assert.equal(g.els.dialog.dataset.mode,'side-scene');assert.match(g.els['dialog-content'].innerHTML,/crisis-letter-v18/);
 const x=g.position();g.keydown('ArrowLeft');g.advance(7);g.keyup('ArrowLeft');assert.equal(g.position(),x);
 for(let i=1;i<q.intro.length;i++)g.click('side-next');assert.ok(g.els['dialog-content'].innerHTML.includes(q.options[0].label));
 const other=episode.sidequests.find(q=>q.id==='crisis-letter').variants[tone==='warm'?'wary':'warm'].options[0];
 assert.ok(!g.els['dialog-content'].innerHTML.includes(other.label));g.click('side-choose',{quest:q.id,option:other.id});assert.equal(g.s().sidequests?.[q.id],undefined);
 g.click('side-choose',{quest:q.id,option:q.options[0].id});assert.equal(g.s().sidequests[q.id],q.options[0].id);assert.equal(E.sideBonus(episode,g.s()),2);assert.equal(g.s().node,'y3-spring');
 g.click('side-next');assert.match(g.els['dialog-content'].innerHTML,/인연 보너스 \+2/);g.click('close');assert.equal(g.position(),x);
 const re=launch({...g.data});re.click('continue');assert.equal(re.s().sidequests[q.id],q.options[0].id);g.click('journal');assert.match(g.els['dialog-content'].innerHTML,/빗속의 약속/);g.click('close');g.exitWalk();assert.equal(g.s().node,episode.nodes['y3-spring'].next);
}
console.log('v0.18 controller: optional urgent marker, walking then illustration, warm/refusing actions, cross-variant rejection, consequence, same location, save and journal verified.')
// v0.19: actual controller sprite styles and close-up transition in the same save.
const sd19=launch();sd19.click('new');
assert.equal(sd19.els['walk-hero-sprite'].style['--sprite-image'],'var(--walk-sd-idle)');
assert.match(sd19.els['travel-layer'].innerHTML,/walk-sd-sprite/);
assert.match(sd19.els['travel-layer'].innerHTML,/var\(--walk-sd-cast\)/);
sd19.keydown('ArrowRight');sd19.advance(.6);
assert.equal(sd19.els['walk-hero-sprite'].style['--sprite-image'],'var(--walk-sd-hero)');
sd19.keyup('ArrowRight');sd19.advance(.1);
assert.equal(sd19.els['walk-hero-sprite'].style['--sprite-image'],'var(--walk-sd-idle)');
sd19.exitWalk();assert.equal(sd19.s().node,'narae-calls');
assert.ok(!sd19.els.film.classes.has('sidewalk-mode'));
console.log('v0.19 controller: SD idle/walk atlases, matching NPC art and full illustrated main dialogue verified.');
