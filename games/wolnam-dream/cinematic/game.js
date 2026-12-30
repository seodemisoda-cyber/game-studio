(() => {
'use strict'
const E=window.WolnamCinema,ep=window.WC_EPISODE
E.validateEpisode(ep)
const $=id=>document.getElementById(id),app=$('app'),dialog=$('dialog'),content=$('dialog-content')
const ASSET=id=>window.WC_ASSETS?.[id]||(id==='score'?'../web/assets/score.mp3':'assets/'+id+'.webp')
const shots=['street','alley','lee','press','storm','choice','dawn','room']
for(const id of shots)document.documentElement.style.setProperty('--shot-'+id,'url("'+ASSET(id)+'")')
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const paths={
 arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
 book:'<path d="M12 6C8 3 4 4 2 5v15c4-1 7-1 10 1 3-2 6-2 10-1V5c-2-1-6-1-10 1zm0 0v15"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M4.9 4.9 7 7m10 10 2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
 sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9c2 2 2 4 0 6m2-10c4 4 4 10 0 14"/>',
 mute:'<path d="M3 9h4l5-5v16l-5-5H3zM16 10l5 5m0-5-5 5"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 eye:'<path d="M2 12S6 5 12 5s10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 check:'<path d="m5 12 4 4 10-10"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 replay:'<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
 home:'<path d="m3 10 9-7 9 7v10H3zM9 20v-6h6v6"/>',
 share:'<path d="m12 16 0-12m-5 5 5-5 5 5M5 14v6h14v-6"/>',
 paper:'<path d="M5 3h10l4 4v14H5zM14 3v5h5M8 12h8M8 16h8"/>',
 ink:'<path d="m5 19 10-15 4 3L9 22M5 19l4 3M12 16l6-8"/>',
 lamp:'<path d="M9 3h6l2 5H7zM8 8 6 19h12L16 8M5 21h14M12 11c-3 3-3 5 0 6 3-1 3-3 0-6Z"/>'
}
const icon=name=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||paths.eye)+'</svg>'
const button=(action,label,cls='utility',extra='')=>'<button type="button" class="'+cls+'" data-action="'+action+'" '+extra+'>'+label+'</button>'
const storageKey='wolnam-cinema.v1.episode1',settingsKey='wolnam-cinema.v1.settings'
const defaults={sound:true,timed:true,motion:!(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)}
let settings={...defaults},state=null,screen='menu',storageOK=true,modal='',focusBefore=null,lastTime=null,lastSave=0,noticeLeft=0,lastShot=null,enteredNode=null
try{const saved=JSON.parse(localStorage.getItem(settingsKey));if(saved)for(const k of Object.keys(defaults))if(typeof saved[k]==='boolean')settings[k]=saved[k]
 const savedState=JSON.parse(localStorage.getItem(storageKey));if(E.validateState(ep,savedState))state=savedState
}catch{storageOK=false}
const score=new Audio(ASSET('score'));score.loop=true;score.volume=.19;score.preload='none'
let soundContext=null
function audioStart(){if(settings.sound){score.play().catch(()=>{});try{const AC=window.AudioContext||window.webkitAudioContext;if(AC&&!soundContext)soundContext=new AC();soundContext?.resume().catch(()=>{})}catch{}}}
function audioStop(){score.pause()}
function cue(kind){
 if(!settings.sound||!soundContext||soundContext.state!=='running')return
 // Original short non-musical sound textures. The soundtrack is the studio's existing score.
 try{
 const ctx=soundContext,duration=kind==='storm'?.68:kind==='page'?.18:.09,buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate),a=buffer.getChannelData(0)
 let low=0;for(let i=0;i<a.length;i++){low=.9*low+.1*(Math.random()*2-1);a[i]=(kind==='storm'?low:(Math.random()*2-1))*(1-i/a.length)**2}
 const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=buffer;f.type=kind==='storm'?'lowpass':'bandpass';f.frequency.value=kind==='storm'?380:kind==='page'?1300:600;g.gain.value=kind==='storm'?.17:kind==='page'?.07:.035;src.connect(f);f.connect(g);g.connect(ctx.destination);src.start()
 }catch{}
}
function musicMix(node){if(!settings.sound)return;score.volume=node?.shot==='storm'?.10:node?.shot==='dawn'?.23:.19}
function save(){if(!state)return;try{localStorage.setItem(storageKey,JSON.stringify(state));storageOK=true}catch{storageOK=false}}
function saveSettings(){try{localStorage.setItem(settingsKey,JSON.stringify(settings))}catch{storageOK=false}}
function applySettings(){app.classList.toggle('reduce-motion',!settings.motion);if(!settings.sound)audioStop()}
const nodeNow=()=>E.current(ep,state)
function locationOf(){for(let i=state.visited.length-1;i>=0;i--){const n=ep.nodes[state.visited[i]];if(n.location)return n.location}return '1898년 · 한성'}
const calmArt=()=>'<div id="art" class="art fresh" data-shot="street" aria-hidden="true"></div>'
function menu(){
 screen='menu';lastTime=null;lastShot=null;audioStop();closeDialog(false)
 const resume=state&&!state.finished
 app.innerHTML='<section class="game-shell menu-shell"><div class="menu">'+calmArt()+
 '<div class="menu-content"><div class="menu-kicker">이상재 서거 100주기 기념 역사 어드벤처</div><h1 class="title">월남의 꿈</h1><p class="title-en">Log-인, He:story</p><h2 class="episode-name">목소리가 남는 밤</h2><p class="menu-blurb">1898년 종로. 한 장의 종이와 두 사람의 약속.<br>당신의 선택이 그날 남겨질 이야기를 바꿉니다.</p><div class="menu-actions">'+
 (resume?button('continue','이어하기 '+icon('arrow'),'menu-btn')+button('new-confirm','처음부터 '+icon('replay'),'menu-btn secondary'):button('new','제1화 시작 '+icon('arrow'),'menu-btn')+(state?.finished?button('continue','지난 결말 보기 '+icon('book'),'menu-btn secondary'):''))+
 button('settings','게임 설정 '+icon('gear'),'menu-btn secondary')+'</div></div><div class="menu-foot"><span>선택형 영화 어드벤처 · 데모</span><button type="button" data-action="about">역사와 창작</button></div></div></section>'
 applySettings()
}
function rainMarkup(){return '<div class="rain" aria-hidden="true">'+Array.from({length:42},(_,i)=>'<i style="--x:'+((i*31+9)%100)+'%;--h:'+(34+i%5*9)+'px;--t:'+(.65+i%6*.11).toFixed(2)+'s;--d:-'+(i*.13).toFixed(2)+'s"></i>').join('')+'</div><div class="loose-papers" aria-hidden="true">'+Array.from({length:7},(_,i)=>'<i style="--x:'+(16+i*12)+'%;--y:'+(34+(i*23)%43)+'%;--r:'+(i*53)+'deg;--d:-'+(i*.36)+'s"></i>').join('')+'</div>'}
function playShell(){
 screen='play';lastShot=null;enteredNode=null
 app.innerHTML='<section class="game-shell play-shell"><div id="film" class="film"><div class="visual-space"><div id="art" class="art" aria-hidden="true"></div>'+rainMarkup()+'<div class="shading"></div><div class="edge"></div><header class="topbar"><div class="episode-tag"><span class="mark"></span><span>EPISODE 01<strong>목소리가 남는 밤</strong></span></div><div class="top-actions">'+button('journal',icon('book')+' <span class="wide-label">기록</span>','utility','id="journal-button" aria-label="역사 기록 수첩"')+button('sound',icon(settings.sound?'sound':'mute'),'utility icon-only','id="sound-button" aria-label="'+(settings.sound?'소리 끄기':'소리 켜기')+'"')+button('settings',icon('gear')+' <span class="wide-label">설정</span>','utility','aria-label="설정 및 일시정지"')+'</div></header><div id="location" class="chapter-location"></div><div id="interact-area" class="interact-area" aria-label="장면 조사"></div><div id="notice" class="notice" role="status" hidden></div></div><div id="storybox" class="storybox" aria-live="polite"></div><section id="endcard" class="endcard" hidden></section></div><footer class="underbar"><span id="controls-hint">대사 진행: 스페이스 · 선택: 1, 2, 3</span>'+button('about','역사적 사실과 창작의 구분','quiet')+'</footer></section>'
 applySettings();renderNode()
}
function setText(el,t){if(el&&el.textContent!==t)el.textContent=t}
function showNotice(text,title='관계의 변화'){
 if(!text)return;const el=$('notice');if(!el)return
 el.innerHTML='<strong>'+esc(title)+'</strong>'+esc(text);el.hidden=false;noticeLeft=4.4
}
function choicePanel(n){
 const c=n.choice||n.action,timer=E.timing(ep,state),isAction=!!n.action
 const optionHtml=c.options.map((o,i)=>button('choose','<span class="number">'+(i+1)+'</span><span>'+esc(o.label)+'</span>','choice','data-option="'+esc(o.id)+'" data-node="'+esc(state.node)+'"')).join('')
 return '<div class="choice-panel'+(isAction?' action':'')+'"><p class="choice-prompt">'+esc(c.prompt)+'</p>'+
 (timer&&settings.timed?'<div class="timer-caption"><span>'+icon('clock')+' 선택할 시간</span><span id="timer-seconds">'+Math.ceil(state.remaining)+'초</span></div><div class="choice-timer" id="timer-bar" role="progressbar" aria-label="남은 선택 시간" aria-valuemin="0" aria-valuemax="'+timer.seconds+'" aria-valuenow="'+Math.ceil(state.remaining)+'"><i></i></div>':'')+
 (isAction?'<p class="action-help">그림 속 물건을 누르거나 아래에서 선택하세요.</p>':'')+'<div class="choice-options">'+optionHtml+'</div></div>'
}
function renderNode(callback=''){
 const n=nodeNow(),film=$('film'),art=$('art'),visual=$('interact-area'),story=$('storybox'),end=$('endcard')
 if(!n||!film||!art)return
 const previous=enteredNode,first=previous!==state.node;enteredNode=state.node
 film.dataset.shot=n.shot;film.dataset.speaker=n.speaker;film.classList.toggle('action-mode',!!n.action)
 // Preserve the image across spoken lines; camera cuts happen only on shot changes.
 if(lastShot!==n.shot){
  art.dataset.shot=n.shot;art.classList.remove('fresh');void art.offsetWidth;art.classList.add('fresh')
  if(n.shot==='storm')cue('storm')
  lastShot=n.shot
 }
 film.style.setProperty('--scene-light',String(.65+.56*state.stats.light/100))
 musicMix(n);setText($('location'),n.location||(!previous?locationOf():''))
 visual.innerHTML=''
 if(n.action)visual.innerHTML=n.action.options.map(o=>{
  const edge=o.x>85?'right':o.y>75?'bottom':''
  return '<button class="hotspot" type="button" aria-label="'+esc(o.label)+' 조사" data-action="choose" data-option="'+esc(o.id)+'" data-node="'+esc(state.node)+'" data-edge="'+edge+'" style="--x:'+o.x+';--y:'+o.y+'">'+icon(o.id)+'<span>'+esc(o.label)+'</span></button>'
 }).join('')
 if(n.end){
  story.hidden=true;end.hidden=false
  end.innerHTML='<div class="end-inner"><div class="episode-label">제1화 · 끝</div><h1>'+esc(n.end.title)+'</h1><p class="end-desc">'+esc(n.line)+'<br>'+esc(n.end.summary)+'</p><div class="end-log" aria-label="당신의 선택">'+state.history.map(h=>'<div>'+icon('check')+'<span>'+esc(h.label)+(h.timedOut?' · 시간 종료':'')+'</span></div>').join('')+'</div><p class="end-note">나의 기록 수첩 '+state.facts.length+'개 발견 · 다음 이야기: 청년회에서 피어난 배움 <br>이후 에피소드는 제작 예정입니다.</p><div class="end-buttons">'+button('journal','기록 살펴보기 '+icon('book'),'utility')+button('new-confirm','다시 플레이 '+icon('replay'),'next')+button('home','처음 화면 '+icon('home'),'utility')+'</div></div>'
  setText($('controls-hint'),'제1화 완료 · 자동 저장됨')
 }else{
  end.hidden=true;story.hidden=false
  const speak=n.speaker?'<div class="speaker">'+esc(n.speaker)+'</div>':''
  const line=n.line?'<p class="line'+(first?' arrive':'')+'">'+esc(n.line)+'</p>':''
  const prompt=n.action?'<p class="line arrive">필요한 물건을 살펴보자.</p>':''
  story.innerHTML='<div class="dialogue">'+speak+(line||prompt)+'</div>'+
    (n.action||n.choice?choicePanel(n):button('next','계속 '+icon('arrow'),'next','data-node="'+esc(state.node)+'" aria-label="다음 대사"'))
  setText($('controls-hint'),!storageOK?'저장할 수 없는 브라우저 환경 · 현재 플레이는 가능':n.action?'물건 클릭 또는 1 · 2 · 3':n.choice?'선택지 클릭 또는 1 · 2 · 3':'스페이스 / 엔터 또는 계속')
 }
 if(callback)showNotice(callback)
 else if(first&&n.fact&&state.facts.includes(n.fact))showNotice(ep.facts[n.fact].title,'새로운 역사 기록')
 const count=$('journal-button');if(count)count.setAttribute('aria-label','역사 수첩 · '+state.facts.length+'개')
 updateTimer()
}
function updateTimer(){
 const t=E.timing(ep,state),bar=$('timer-bar'),sec=$('timer-seconds')
 if(t&&bar&&settings.timed){const value=Math.max(0,state.remaining||0);bar.style.setProperty('--fraction',String(value/t.seconds));bar.setAttribute('aria-valuenow',String(Math.ceil(value)));setText(sec,Math.ceil(value)+'초')}
}
function updateSoundButton(){const b=$('sound-button');if(!b)return;b.innerHTML=icon(settings.sound?'sound':'mute');b.setAttribute('aria-label',settings.sound?'소리 끄기':'소리 켜기')}
function begin(fresh){
 closeDialog(false);if(fresh||!state)state=E.create(ep)
 save();playShell();audioStart();lastTime=null
}
function transition(type,id,expected=state?.node){
 if(screen!=='play'||dialog.open||!state||state.finished)return
 const prior=state.node,ok=type==='next'?E.advance(ep,state,expected):E.choose(ep,state,id,false,expected)
 if(ok){save();cue(type==='choose'?(ep.nodes[prior].action?'page':'choose'):'next');const last=type==='choose'?state.history.at(-1):null;renderNode(last?.feedback||'');lastTime=null}
}
function heading(title){return '<div class="modal-heading"><h2>'+esc(title)+'</h2>'+button('close',icon('close'),'utility','aria-label="닫기"')+'</div>'}
function showModal(kind){
 modal=kind;if(!dialog.open){focusBefore=document.activeElement;dialog.showModal()}
 if(kind==='journal'){
  const facts=state?.facts||[]
  content.innerHTML=heading('역사 기록 수첩')+'<p class="modal-note">플레이 중 발견한 실제 역사 기록입니다. 게임의 인물 한결·나래와 구체적인 대화 및 사건은 교육적 창작입니다.</p>'+
   (facts.length?'<ul class="modal-list">'+facts.map(id=>{const f=ep.facts[id];return '<li class="fact"><h3>'+esc(f.title)+'</h3><p>'+esc(f.text)+'</p><a href="'+esc(f.source)+'" target="_blank" rel="noopener noreferrer">사료 해설 읽기 ↗</a></li>'}).join('')+'</ul>':'<p class="modal-note">아직 발견한 기록이 없습니다. 이야기를 진행하면 수첩에 기록됩니다.</p>')
 }else if(kind==='settings'){
  content.innerHTML=heading('게임 설정')+'<p class="modal-note">이 화면을 보는 동안 제한 시간은 멈춥니다.</p>'+
  [['sound','음악과 효과음','기존 제작 음악과 짧은 효과음'],['timed','긴박한 선택 시간','끄면 시간 제한 없이 선택할 수 있습니다.'],['motion','카메라 움직임','끄면 확대·흔들림·빗줄기 효과가 줄어듭니다.']].map(([key,name,hint])=>'<div class="setting"><div><strong>'+name+'</strong><span>'+hint+'</span></div>'+button('toggle',settings[key]?'켜짐':'꺼짐','utility','data-key="'+key+'" aria-pressed="'+String(settings[key])+'" aria-label="'+name+' '+(settings[key]?'켜짐':'꺼짐')+'"')+'</div>').join('')+
  (screen==='play'?'<div class="setting">'+button('home','저장하고 처음 화면 '+icon('home'),'utility')+'</div>':'')
 }else if(kind==='confirm'){
  content.innerHTML=heading('새 여정 시작')+'<p class="modal-note">지금까지의 제1화 진행 내용은 새로운 여정으로 바뀝니다. 이전 자유 탐험 버전의 저장에는 영향을 주지 않습니다.</p><div class="end-buttons">'+button('new','새 여정 시작 '+icon('arrow'),'next')+button('close','취소','utility')+'</div>'
 }else{
  content.innerHTML=heading('역사와 창작')+'<p class="modal-note">2027년 3월 29일, 월남 이상재 서거 100주기를 기념하는 교육용 역사 어드벤처입니다. 1898년의 실제 만민공동회와 이상재의 활동은 사료를 바탕으로 합니다.</p><p class="modal-note">한결과 나래, 빗속의 사건, 등장인물의 구체적 대사는 창작입니다. 당신의 선택은 창작 속 관계와 기록을 바꾸며, 실제 역사와 광복의 결과는 바꾸지 않습니다.</p><p class="modal-note">이 버전은 제1화 데모입니다. 키보드와 마우스 또는 터치로 플레이할 수 있고, 설정에서 제한 시간을 끌 수 있습니다.</p>'
 }
 lastTime=null;save()
 const b=content.querySelector?.('button');b?.focus()
}
function closeDialog(restore=true){
 if(dialog.open)dialog.close();modal='';lastTime=null
 if(restore)focusBefore?.focus?.();focusBefore=null
}
function handle(action,el){
 if(action==='new-confirm'){showModal('confirm');return}
 if(action==='new'){begin(true);return}
 if(action==='continue'){begin(false);return}
 if(action==='home'){save();menu();return}
 if(action==='settings'||action==='journal'||action==='about'){showModal(action);return}
 if(action==='close'){closeDialog();return}
 if(action==='toggle'&&modal==='settings'&&Object.hasOwn(settings,el.dataset.key)){
  const key=el.dataset.key;settings[key]=!settings[key];saveSettings();applySettings();if(key==='sound'&&settings.sound&&screen==='play')audioStart()
  if(screen==='play'){updateSoundButton();if(key==='timed')renderNode()}
  showModal('settings');return
 }
 if(action==='sound'){settings.sound=!settings.sound;saveSettings();applySettings();if(settings.sound)audioStart();updateSoundButton();return}
 if(action==='next'||action==='choose')transition(action,el.dataset.option,el.dataset.node)
}
document.addEventListener('click',ev=>{const b=ev.target.closest?.('[data-action]');if(b&&!b.disabled)handle(b.dataset.action,b)})
document.addEventListener('keydown',ev=>{
 if(ev.repeat||dialog.open||screen!=='play'||state?.finished)return
 const k=ev.key,n=nodeNow(),focused=ev.target?.tagName==='BUTTON'
 if(k==='Escape'){ev.preventDefault();showModal('settings');return}
 if(/^[1-9]$/.test(k)&&(n.choice||n.action)){const o=(n.choice||n.action).options[Number(k)-1];if(o){ev.preventDefault();transition('choose',o.id,state.node)}}
 else if((k===' '||k==='Enter')&&n.next&&!focused){ev.preventDefault();transition('next',null,state.node)}
})
dialog.addEventListener('cancel',ev=>{ev.preventDefault();closeDialog()})
document.addEventListener('visibilitychange',()=>{lastTime=null;save();if(document.hidden)audioStop();else if(screen==='play')audioStart()})
function tick(time){
 const dt=lastTime===null?0:Math.min(.25,Math.max(0,(time-lastTime)/1000));lastTime=time
 if(screen==='play'&&state&&!document.hidden&&!dialog.open){
  if(noticeLeft>0){noticeLeft-=dt;if(noticeLeft<=0&&$('notice'))$('notice').hidden=true}
  if(settings.timed&&E.timing(ep,state)){
   const moved=E.tick(ep,state,dt,true);lastSave+=dt
   if(moved){save();const h=state.history.at(-1);renderNode('시간이 지나 '+(h?.feedback||'다음 행동으로 이어졌습니다.'));lastTime=null}
   else{updateTimer();if(lastSave>.5){save();lastSave=0}}
  }
 }
 window.requestAnimationFrame(tick)
}
menu();window.requestAnimationFrame(tick)
})()
