(() => {
'use strict'
const E=window.WolnamCinema,ep=window.WC_EPISODE
E.validateEpisode(ep)
const $=id=>document.getElementById(id),app=$('app'),dialog=$('dialog'),content=$('dialog-content')
const visuals=window.WC_VISUALS||{shots:[],cuts:{},framing:{},clips:{},moments:{},dialogueMotion:{},reactions:{}};
const ASSET=id=>window.WC_ASSETS?.[id]||(id==='score'?'../web/assets/score.mp3':'assets/'+id+(visuals.clips[id]?'.mp4':'.webp'))
const shots=['street','alley','lee','press','storm','choice','dawn','room','ymca-street','ymca-hall','ymca-lee','ymca-class','ymca-crisis','ymca-night','ymca-open','ymca-dawn','y3-street','y3-meeting','y3-crisis','y3-dawn','y4-march','y4-class','y5-meeting','y5-liberation','mentor-book','mentor-hall','mentor-class','mentor-last','mentor-archive','ending-true','ending-normal','ending-bad','ending-verybad','ending-classroom','ending-archives','ending-reconcile','ending-paths','incident-minu','incident-letter','incident-class','incident-reunion',...visuals.shots]
for(const id of shots)document.documentElement.style.setProperty('--shot-'+id,'url("'+ASSET(id)+'")')
// Camera targets are authored from our original illustrations, never from the reference video.
const framing={
 ...visuals.framing,
 'incident-minu':{'나래':[23,25,1.13],'한결':[40,19,1.13],'민우':[73,25,1.15],'상인':[37,49,1.11]},
 'incident-letter':{'한결':[15,26,1.12],'민우':[38,29,1.12],'수연':[66,34,1.14],'나래':[87,27,1.1]},
 'incident-class':{'한결':[24,22,1.11],'이상재':[49,29,1.14],'상인':[28,51,1.10],'학생':[65,50,1.11]},
 'incident-reunion':{'나래':[12,30,1.10],'한결':[32,25,1.12],'민우':[70,27,1.12],'수연':[91,23,1.10]},
 alley:{'나래':[32,39,1.23],'한결':[70,32,1.22]},
 choice:{'나래':[32,36,1.22],'한결':[77,30,1.20]},
 lee:{'이상재':[58,34,1.15]},
 'ymca-hall':{'나래':[14,31,1.20],'한결':[36,29,1.18],'김정식':[78,26,1.22]},
 'ymca-lee':{'이상재':[73,24,1.19],'한결':[24,29,1.15]},
 'ymca-class':{'나래':[44,28,1.17],'민우':[63,39,1.22],'한결':[84,28,1.18]},
 'ymca-night':{'나래':[28,23,1.20],'한결':[55,22,1.17],'민우':[85,29,1.20]},
 'ymca-open':{'나래':[25,26,1.16],'민우':[54,28,1.15],'한결':[83,24,1.15]},
 'y3-meeting':{'나래':[12,28,1.18],'한결':[26,27,1.18],'이상재':[58,26,1.18],'민우':[80,30,1.14],'수연':[94,31,1.13]},
 'y3-crisis':{'수연':[60,56,1.10],'한결':[25,26,1.13],'민우':[85,35,1.12],'나래':[51,17,1.11]},
 'y3-dawn':{'이상재':[59,33,1.12],'한결':[13,22,1.12],'나래':[30,39,1.11],'민우':[82,31,1.12],'수연':[93,41,1.11]},
 'y4-march':{'나래':[18,37,1.12],'한결':[32,27,1.12],'수연':[52,42,1.08]},
 'y4-class':{'민우':[33,34,1.12],'수연':[66,33,1.12],'나래':[54,37,1.08]},
 'y5-meeting':{'이상재':[47,29,1.12],'한결':[28,36,1.10],'수연':[70,38,1.10],'나래':[53,39,1.08]},
 'y5-liberation':{'나래':[83,32,1.10],'한결':[62,23,1.10]},
 'mentor-book':{'이상재':[70,27,1.15],'한결':[25,31,1.13]},
 'mentor-hall':{'이상재':[64,25,1.14],'한결':[30,33,1.15]},
 'mentor-class':{'이상재':[62,32,1.12],'한결':[35,30,1.10],'민우':[85,44,1.08],'나래':[20,38,1.07]},
 'mentor-last':{'이상재':[37,30,1.15],'한결':[76,30,1.14]},
 'mentor-archive':{'한결':[26,30,1.12],'나래':[76,29,1.12]}
}
const voices={'이상재':'lee','한결':'hangeol','나래':'narae','민우':'minu','수연':'suyeon','김정식':'kim','학생':'student','상인':'merchant','기록 안내':'guide'}
const voice=speaker=>voices[speaker]||'other'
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
const storageKey='wolnam-cinema.v2.campaign',legacyKey='wolnam-cinema.v1.episode1',settingsKey='wolnam-cinema.v1.settings',endingsKey='wolnam-cinema.v1.endings'
const defaults={sound:true,timed:true,cinematics:true,explore3d:false,motion:!(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)}
let settings={...defaults},state=null,screen='menu',storageOK=true,modal='',focusBefore=null,lastTime=null,lastSave=0,noticeLeft=0,lastShot=null,enteredNode=null,lastTimerBeat=null
const endingCatalog=ep.endings||Object.keys(ep.nodes).filter(id=>ep.nodes[id].end);
const discoveredEndings=new Set();
let gallerySelection=null,rewindSelection=null,restoredEndingChanged=false;
let reel=null,dialogueMotion=null,lastFocus=null,memorySelection=null;
let sideMap=null,sideScene=null,travel3DNode=null,travel2DNode=null;
function rememberEnding(id){if(!endingCatalog.includes(id))return;discoveredEndings.add(id);try{localStorage.setItem(endingsKey,JSON.stringify(endingCatalog.filter(k=>discoveredEndings.has(k))))}catch{}}
try{const found=JSON.parse(localStorage.getItem(endingsKey));if(Array.isArray(found))found.forEach(id=>{if(endingCatalog.includes(id))discoveredEndings.add(id)})}catch{}

let travelController=null,travelNode=null,travelReady=false,travelFallback=false,arrivalLinger=0,previewChapter=2,lastStepBeat=null,travelNearby=null,activeObservation=null
try{const saved=JSON.parse(localStorage.getItem(settingsKey));if(saved)for(const k of Object.keys(defaults))if(typeof saved[k]==='boolean')settings[k]=saved[k]
 const savedState=JSON.parse(localStorage.getItem(storageKey));
 const priorGraphs=[window.WC_V09_EPISODE,window.WC_V08_EPISODE,window.WC_V07_EPISODE,window.WC_V06_EPISODE,window.WC_LEGACY_EPISODE].filter(Boolean);
 const migrate=old=>E.migrateCampaign(ep,old)||priorGraphs.map(p=>()=>E.migrateRevised(ep,p,old)).reduce((value,fn)=>value||fn(),null);
 if(savedState){
  // Preserve the actual completed ending of a verified old save even if the
  // new ending criteria produce a different result on canonical replay.
  if(savedState.finished&&endingCatalog.includes(savedState.node)&&[ep,...priorGraphs].some(p=>E.validateState(p,savedState)))rememberEnding(savedState.node);
  state=migrate(savedState);restoredEndingChanged=!!(savedState.finished&&state?.finished&&state.node!==savedState.node)
 }else{const first=JSON.parse(localStorage.getItem(legacyKey));if(first){const old=E.migrateFirstChapter(window.WC_LEGACY_EPISODE,first);if(old)state=migrate(old)}}
}catch{storageOK=false}
const score=new Audio(ASSET('score'));score.loop=true;score.volume=.19;score.preload='none'
let soundContext=null
function audioStart(){if(settings.sound){score.play().catch(()=>{});try{const AC=window.AudioContext||window.webkitAudioContext;if(AC&&!soundContext)soundContext=new AC();soundContext?.resume().catch(()=>{})}catch{}}}
function audioStop(){score.pause()}
function cue(kind){
 if(!settings.sound||!soundContext||soundContext.state!=='running')return
 // Original short non-musical sound textures. The soundtrack is the studio's existing score.
 try{
 const ctx=soundContext,duration=kind==='storm'?.68:kind==='page'?.18:kind==='footstep'?.075:.09,buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate),a=buffer.getChannelData(0)
 let low=0;for(let i=0;i<a.length;i++){low=.9*low+.1*(Math.random()*2-1);a[i]=(kind==='storm'||kind==='footstep'?low:(Math.random()*2-1))*(1-i/a.length)**2}
 const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=buffer;f.type=kind==='storm'||kind==='footstep'?'lowpass':'bandpass';f.frequency.value=kind==='storm'?380:kind==='page'?1300:kind==='urgent'?430:kind==='footstep'?240:600;g.gain.value=kind==='storm'?.17:kind==='page'?.07:kind==='urgent'?.055:kind==='footstep'?.042:.035;src.connect(f);f.connect(g);g.connect(ctx.destination);src.start()
 }catch{}
}
function musicMix(node){if(!settings.sound)return;score.volume=['storm','ymca-crisis','y3-crisis','incident-letter'].includes(node?.shot)?.10:['dawn','ymca-dawn','y3-dawn','y5-liberation','mentor-class'].includes(node?.shot)?.23:.19}
function save(){if(!state)return;try{localStorage.setItem(storageKey,JSON.stringify(state));storageOK=true}catch{storageOK=false}}
function saveSettings(){try{localStorage.setItem(settingsKey,JSON.stringify(settings))}catch{storageOK=false}}
function applySettings(){app.classList.toggle('reduce-motion',!settings.motion);travelController?.setReducedMotion?.(!settings.motion);if(!settings.sound)audioStop();if(screen==='play'&&state)syncDialogueMotion();}
const nodeNow=()=>E.current(ep,state)
function locationOf(){for(let i=state.visited.length-1;i>=0;i--){const n=ep.nodes[state.visited[i]];if(n.location)return n.location}return '1898년 · 한성'}
const calmArt=()=>'<div id="art" class="art fresh" data-shot="street" aria-hidden="true"></div>'
const chapterMeta=[
 [1,'1898 · 종로','목소리가 남는 밤'],[2,'1904 · 인사동','누구에게나 열린 문'],[3,'1913–1914 · 경성·개성','멀리 닿는 불빛'],[4,'1919–1922 · 경성','꺼지지 않는 배움'],[5,'1927–1945 · 경성','오늘을 건네는 사람들']
]
// A short authored in-engine sequence at each era boundary. No network video,
// no story effects, and no waiting on external media. Every frame is skippable.
const chapterReels={
 1:[['street','1898 · 한성','나라의 앞날을 두고, 사람들이 거리에서 목소리를 내기 시작했다.',3.7],['cut-lee','월남 이상재','그 속에서 한 청년은 사람들의 이야기를 기록하기 시작한다.',3.8],['dawn','월남의 꿈','Log-인, He:story',3.4]],
 2:[['mentor-book','1904 · 한성','오랜 시간이 흐른 뒤, 다시 펼친 한 권의 책.',3.6],['cut-minu','제2화','누구에게나 열린 문',3.3]],
 3:[['y3-street','1913 · 경성','거리의 모습도, 사람들의 얼굴도 달라졌다.',3.6],['mentor-hall','제3화','멀리 닿는 불빛',3.3]],
 4:[['cut-march','1919 · 경성','거리로 나온 목소리, 그리고 달라진 세상.',3.6],['mentor-class','제4화','꺼지지 않는 배움',3.3]],
 5:[['cut-farewell','1927 · 경성','오랜 세월 함께 남긴 약속은 이제 다음 세대로 향한다.',3.6],['y5-meeting','제5화','오늘을 건네는 사람들',3.3]]
};
function renderReel(){
 const f=reel?.frames[reel.index];if(!f)return finishReel();
 const [shot,heading,subtitle,duration,clip]=f;
 const playMotion=!!(clip&&settings.motion);
 const movie=playMotion?'<video id="reel-video" class="reel-video" muted autoplay playsinline preload="auto" aria-hidden="true" src="'+esc(ASSET(clip))+'"></video>':'';
 app.innerHTML='<section class="game-shell reel-shell" aria-label="시대 전환 시네마틱"><div class="reel-frame" style="--reel-image:url(&quot;'+ASSET(shot)+'&quot;);--reel-duration:'+duration+'s"><div class="reel-image"></div>'+movie+'<div class="reel-grade"></div><div class="reel-bars"></div><div class="reel-caption" aria-live="polite"><p class="reel-date">'+esc(heading)+'</p><h2>'+esc(subtitle)+'</h2></div><div class="reel-toolbar"><span>월남의 꿈</span>'+button('reel-skip','건너뛰기 '+icon('arrow'),'reel-skip','aria-label="시네마틱 건너뛰기"')+'</div><div class="reel-progress" aria-hidden="true">'+reel.frames.map((_,i)=>'<i'+(i<reel.index?' class="done"':i===reel.index?' class="playing"':'')+'></i>').join('')+'</div></div></section>';
 applySettings();
 if(playMotion){
  const video=$('reel-video');
  if(video){
   // The still remains visible until playback actually starts. Unsupported
   // codecs, blocked autoplay or failed media need no special user action.
   video.addEventListener('playing',()=>{if($('reel-video')===video)video.classList.add('is-playing')});
   video.addEventListener('error',()=>video.classList.remove('is-playing'));
   try{video.muted=true;video.play?.()?.catch?.(()=>video.classList.remove('is-playing'))}catch{}
  }
 }
}
function pauseReelVideo(){try{$('reel-video')?.pause?.()}catch{}}
function startReelFrames(frames){
 stopDialogueMotion();stopTravel();closeDialog(false);screen='cinematic';reel={frames,index:0,elapsed:0};lastTime=null;
 renderReel();audioStart();
}
function startReel(chapter){
 if(!settings.cinematics||!chapterReels[chapter]){playShell();return;}
 startReelFrames(chapterReels[chapter]);
}
function finishReel(){
 if(screen!=='cinematic')return;
 pauseReelVideo();reel=null;lastTime=null;playShell();audioStart();
}
function menu(){
 stopDialogueMotion();stopTravel();screen='menu';pauseReelVideo();reel=null;lastTime=null;lastShot=null;audioStop();closeDialog(false)
 const migrated=state?.history?.some(h=>h.autoRestored===true&&ep.nodes[h.node]?.migrationDefault===h.id);
 const resume=state&&!state.finished
 app.innerHTML='<section class="game-shell menu-shell"><div class="menu">'+calmArt()+
 '<div class="menu-content"><div class="menu-kicker">이상재 서거 100주기 기념 역사 어드벤처</div><h1 class="title">월남의 꿈</h1><p class="title-en">Log-인, He:story</p><h2 class="episode-name">빛으로 이어진 다섯 시대</h2><p class="menu-blurb">1898년 종로에서 1945년 광복까지.<br>당신이 남긴 목소리가 다음 시대를 밝힙니다.</p><div class="menu-actions">'+
 (resume?button('continue','이어하기 '+icon('arrow'),'menu-btn')+button('new-confirm','처음부터 '+icon('replay'),'menu-btn secondary'):button('new','새 이야기 시작 '+icon('arrow'),'menu-btn')+(state?.finished?button('continue','지난 결말 보기 '+icon('book'),'menu-btn secondary'):''))+
 button('chapters','시대별 이야기 '+icon('book'),'menu-btn secondary')+button('gallery','기억의 서가 <span class="gallery-count">'+discoveredEndings.size+' / '+endingCatalog.length+'</span>','menu-btn secondary')+button('settings','게임 설정 '+icon('gear'),'menu-btn secondary')+'</div>'+(migrated?'<p class="migration-note">이전 저장을 이어갈 때 새로 추가된 선택은 기본값으로 적용되었습니다. 해당 시대를 다시 체험하거나 엔딩에서 선택을 되돌리면 직접 결정할 수 있습니다.</p>':'')+(restoredEndingChanged?'<p class="migration-note">이전 결말은 서가에 보존했습니다. 새 버전에서는 같은 선택이 다른 후일담으로 이어질 수 있습니다.</p>':'')+'</div><div class="menu-foot"><span>다섯 개의 에피소드 · v0.13</span><button type="button" data-action="about">역사와 창작</button></div></div></section>'
 applySettings()
}
function rainMarkup(){return '<div class="rain" aria-hidden="true">'+Array.from({length:42},(_,i)=>'<i style="--x:'+((i*31+9)%100)+'%;--h:'+(34+i%5*9)+'px;--t:'+(.65+i%6*.11).toFixed(2)+'s;--d:-'+(i*.13).toFixed(2)+'s"></i>').join('')+'</div><div class="loose-papers" aria-hidden="true">'+Array.from({length:7},(_,i)=>'<i style="--x:'+(16+i*12)+'%;--y:'+(34+(i*23)%43)+'%;--r:'+(i*53)+'deg;--d:-'+(i*.36)+'s"></i>').join('')+'</div>'}
function playShell(){
 stopDialogueMotion();stopTravel();screen='play';lastShot=null;lastFocus=null;enteredNode=null
 app.innerHTML='<section class="game-shell play-shell"><div id="film" class="film"><div class="visual-space"><div id="art" class="art" aria-hidden="true"></div><div id="dialogue-motion" class="dialogue-motion" aria-hidden="true"></div><div id="previous-shot" class="previous-shot" aria-hidden="true"></div>'+rainMarkup()+'<div class="shading"></div><div class="edge"></div><header class="topbar"><div class="episode-tag"><span class="mark"></span><span id="episode-label">EPISODE 01<strong>목소리가 남는 밤</strong></span></div><div class="top-actions">'+button('journal',icon('book')+' <span class="wide-label">기록</span>','utility','id="journal-button" aria-label="역사 기록 수첩"')+button('sound',icon(settings.sound?'sound':'mute'),'utility icon-only','id="sound-button" aria-label="'+(settings.sound?'소리 끄기':'소리 켜기')+'"')+button('settings',icon('gear')+' <span class="wide-label">설정</span>','utility','aria-label="설정 및 일시정지"')+'</div></header><div id="location" class="chapter-location"></div><div id="interact-area" class="interact-area" aria-label="장면 조사"></div><div id="travel-layer" class="travel-layer" hidden></div><div id="notice" class="notice" role="status" hidden></div></div><div id="storybox" class="storybox" aria-live="polite"></div><section id="endcard" class="endcard" hidden></section></div><footer class="underbar"><span id="controls-hint">대사 진행: 스페이스 · 선택: 1, 2, 3</span><div id="hope-meter" class="hope-meter" aria-label="이야기 희망"></div>'+button('about','역사적 사실과 창작의 구분','quiet')+'</footer></section>'
 applySettings();renderNode()
}
function stopDialogueMotion(){
 const old=dialogueMotion;dialogueMotion=null;
 if(old){try{old.video?.pause?.()}catch{}}
 const layer=$('dialogue-motion');if(layer){layer.innerHTML='';layer.classList.remove('is-playing')}
}
function syncDialogueMotion(){
 const clip=screen==='play'&&settings.motion?visuals.dialogueMotion?.[state?.node]:null;
 const layer=$('dialogue-motion');
 if(!clip||!layer){if(dialogueMotion)stopDialogueMotion();return}
 if(dialogueMotion?.node!==state.node){
  stopDialogueMotion();layer.innerHTML='<video id="dialogue-video" muted playsinline preload="auto" aria-hidden="true" src="'+esc(ASSET(clip))+'"></video>';
  const video=$('dialogue-video');if(!video)return;
  const active={node:state.node,video,ended:false,failed:false};dialogueMotion=active;
  const valid=()=>dialogueMotion===active&&screen==='play'&&state?.node===active.node;
  video.addEventListener('playing',()=>{if(valid()&&!active.failed&&!document.hidden&&!dialog.open)layer.classList.add('is-playing')});
  video.addEventListener('ended',()=>{if(valid())active.ended=true});
  const fail=()=>{if(valid()){active.failed=true;try{video.pause?.()}catch{}layer.classList.remove('is-playing')}};
  video.addEventListener('error',fail);active.fail=fail;video.muted=true;
 }
 const active=dialogueMotion;if(!active||active.failed||active.ended)return;
 if(document.hidden||dialog.open){try{active.video.pause?.()}catch{};return}
 try{active.video.play?.()?.catch?.(active.fail)}catch{active.fail()}
}
function motionPause(){
 app.classList.toggle('motion-paused',document.hidden||dialog.open);
 if(dialogueMotion&&!dialogueMotion.ended&&!dialogueMotion.failed){
  if(document.hidden||dialog.open){try{dialogueMotion.video.pause?.()}catch{}}
  else syncDialogueMotion();
 }
}
function setText(el,t){if(el&&el.textContent!==t)el.textContent=t}
function showNotice(text,title='관계의 변화',tone='neutral',person='',ripples=[]){
 if(!text)return;const el=$('notice');if(!el)return
 el.dataset.tone=tone;el.classList.remove('impulse');void el.offsetWidth;el.classList.add('impulse')
 el.innerHTML='<span class="memory-icon" aria-hidden="true">'+icon(person?'book':tone==='warm'?'check':tone==='wary'?'eye':'book')+'</span><div><strong>'+esc(title)+'</strong><span>'+esc(text)+'</span>'+(person?'<small>'+esc(person)+' · 관계에 남은 기억</small>':'')+(ripples.length?'<div class="notice-ripples">'+ripples.map(m=>'<small data-tone="'+esc(m.tone)+'"><b>'+esc(m.person)+'</b> · '+esc(m.text)+'</small>').join('')+'</div>':'')+'</div>'
 el.hidden=false;noticeLeft=ripples.length?8:5.5
 if(tone==='warm'||tone==='wary'){const f=$('film');if(f){f.dataset.consequence=tone;f.classList.remove('consequence');void f.offsetWidth;f.classList.add('consequence')}}
 if(tone==='warm'||tone==='wary')cue(tone==='warm'?'page':'storm')
}
function choiceNotice(h){
 if(!h)return;
 if(h.memory)showNotice(h.memory.text,h.timedOut?'망설이는 사이, 남겨진 기억':h.memory.person+'의 기억',h.memory.tone,h.memory.person,h.ripples||[])
 else if(h.feedback)showNotice((h.timedOut?'시간이 지나 · ':'')+h.feedback,'선택의 결과')
}
// Optional discoveries are separate from the historical story choices. Only
// canonical, authored IDs for visited travel nodes are restored from storage.
function travelPoints(n){return n?.travel?(window.WolnamTravel?.listInteractions?.(n.travel.route)||[]):[]}
function discoveryIds(nodeId){
 const n=ep.nodes[nodeId],allowed=new Set(travelPoints(n).map(x=>x.id));
 const ids=state?.exploration?.[nodeId];
 return Array.isArray(ids)?[...new Set(ids.filter(x=>allowed.has(x)))]:[];
}
function rememberDiscovery(point){
 if(!state||!nodeNow()?.travel||!travelPoints(nodeNow()).some(x=>x.id===point?.id))return false;
 const ids=discoveryIds(state.node);if(ids.includes(point.id))return false;
 if(!state.exploration||typeof state.exploration!=='object'||Array.isArray(state.exploration))state.exploration={};
 state.exploration[state.node]=[...ids,point.id];save();return true;
}
function updateTravelInteraction(v){
 const points=Array.isArray(v?.interactions)?v.interactions:travelPoints(nodeNow());
 const completed=discoveryIds(state.node);
 setText($('travel-discovered'),'주변 이야기 '+completed.length+' / '+points.length);
 const next=!travelReady&&!travelFallback&&v?.nearby&&!completed.includes(v.nearby.id)?v.nearby:null;
 const prompt=$('travel-interaction');
 if(prompt&&travelNearby?.id!==next?.id){travelNearby=next;prompt.innerHTML=next?button('travel-interact',icon(next.kind==='talk'?'book':'eye')+'<span>'+esc(next.label)+'</span><kbd>E</kbd>','travel-interact','data-point="'+esc(next.id)+'" aria-label="'+esc(next.label)+' · 상호작용"') :'';prompt.hidden=!next}
}
function openObservation(point){
 if(!point||!rememberDiscovery(point))return;
 activeObservation=point;travelController?.clearInput?.();cue('page');updateTravelInteraction(travelController?.getState?.());showModal('travel-observation');
}
function interactTravel(id){
 if(!state||!nodeNow()?.travel||travelReady||travelFallback||dialog.open)return;
 const point=travelController?.interact?.(id);if(point)openObservation(point);
}
function stopTravel(){
 travelController?.clearInput?.();travelController?.dispose?.();travelController=null;travelNode=null;travelReady=false;travelFallback=false;arrivalLinger=0;lastStepBeat=null;travelNearby=null;activeObservation=null
 const layer=$('travel-layer');if(layer){layer.hidden=true;layer.innerHTML='';layer.classList.remove('arrived')}
}
function localSidequests(){return state&&!state.finished?E.sideAt(ep,state.node):[];}
function sideMapButton(){const qs=localSidequests();return qs.length?button('side-map','주변 골목 둘러보기 '+icon('arrow'),'utility','aria-label="선택형 주변 이야기 둘러보기"'):'';}
function sideOutcome(q){return E.sideResults(ep,state).find(r=>r.quest.id===q.id)?.outcome||null;}
function sideSummary(chapter=null){
 const records=E.sideResults(ep,state).filter(r=>chapter===null||r.chapter===chapter);
 if(!records.length)return '';
 return '<section class="side-summary"><h3>사람들과 나눈 작은 이야기</h3>'+records.map(r=>'<div><strong>'+esc(r.quest.title)+'</strong><span>'+esc(r.outcome.echo)+'</span><small>+'+r.outcome.points+'</small></div>').join('')+'<p>인연 보너스 '+records.reduce((sum,r)=>sum+r.outcome.points,0)+'점 · 선택형 여정</p></section>';
}
function sideEcho(chapter){
 const prior=E.sideResults(ep,state).filter(r=>r.chapter===chapter-1).at(-1);
 return prior?'<p class="journey-echo"><span>지난 만남</span> '+esc(prior.outcome.echo)+'</p>':'';
}
function illustratedTravelPanel(n,layer,story,film){
 if(travelNode!==state.node||travelController){stopTravel();travelNode=state.node;}
 layer.hidden=true;film.classList.add('travel-mode','illustrated-route');travelFallback=true;travelReady=false;
 story.innerHTML='<div class="dialogue" data-voice="guide"><div class="speaker">다음 장소</div><p class="line">'+esc(n.line||n.travel.objective)+'</p><p class="travel-help">길을 곧장 이어가거나 주변의 작은 이야기를 만나세요.</p></div><div class="travel-actions illustrated-actions">'+sideMapButton()+button('travel-list','주변 사람·물건','utility')+button('travel-3d','3D로 직접 걷기','utility')+button('travel-arrive','목적지로 이동 '+icon('arrow'),'next','data-node="'+esc(state.node)+'"')+'</div>';
 setText($('controls-hint'),'선택형 2D 장소 탐색 · 3D는 필요할 때만');
}
function travelPanel(n){
 const layer=$('travel-layer'),story=$('storybox'),film=$('film')
 if(!layer)return
 const use3D=travel2DNode!==state.node&&(travel3DNode===state.node||settings.explore3d);
 if(!use3D){illustratedTravelPanel(n,layer,story,film);return}
 film.classList.remove('illustrated-route');layer.hidden=false;film.classList.add('travel-mode')
 if(travelNode!==state.node){
  stopTravel();travelNode=state.node;layer.hidden=false;film.classList.add('travel-mode')
  layer.innerHTML='<canvas id="travel-canvas" class="travel-canvas" aria-label="역사 속 장소 3D 이동"></canvas><div class="travel-hud"><div class="travel-objective"><span>새로운 목표</span><strong>'+esc(n.travel.objective)+'</strong><small id="travel-status" aria-live="polite">목적지의 등불을 따라가세요.</small><div class="travel-guide"><span id="travel-arrow" aria-hidden="true">↑</span> <span id="travel-progress" aria-hidden="true"></span></div><small id="travel-discovered">주변 이야기 0 / 3</small></div><div id="travel-interaction" class="travel-interaction" hidden></div><div class="travel-controls" aria-label="이동 방향"><button type="button" data-direction="up" aria-label="앞으로">▲</button><button type="button" data-direction="left" aria-label="왼쪽">◀</button><button type="button" data-direction="down" aria-label="뒤로">▼</button><button type="button" data-direction="right" aria-label="오른쪽">▶</button></div></div>'
  const canvas=$('travel-canvas')
  const expected=state.node
  const onArrive=()=>{
   if(state?.node!==expected||travelNode!==expected)return
   travelReady=true;arrivalLinger=settings.motion?1.2:0;layer.classList.add('arrived');travelController?.clearInput?.();setText($('travel-status'),'목적지에 도착했습니다.');updateTravelInteraction(null);cue('page');renderNode();showNotice('목표를 달성했습니다.','도착','warm')
  }
  const onStatus=v=>{if(state?.node!==expected)return;if(v?.unavailable){travelFallback=true;layer.classList.add('fallback');updateTravelInteraction(null);renderNode();setText($('travel-status'),'3D 연결이 끊겼습니다. 장면 계속을 눌러주세요.');return}const text=typeof v==='string'?v:v?.text??(Number.isFinite(v?.distance)?'목적지까지 약 '+Math.ceil(v.distance)+'m':'목적지로 이동 중');setText($('travel-status'),text);const arrow=$('travel-arrow'),bar=$('travel-progress');if(arrow&&Array.isArray(v?.target)){const angle=Math.atan2(v.target[0]-v.x,-(v.target[1]-v.z));arrow.style.setProperty('--heading',angle+'rad')}if(bar&&Number.isFinite(v?.progress))bar.style.setProperty('--progress',Math.max(0,Math.min(1,v.progress))+'');updateTravelInteraction(v)}
  try{travelController=window.WolnamTravel?.create(canvas,{route:n.travel.route,onArrive,onStatus,reducedMotion:!settings.motion,completedInteractions:discoveryIds(state.node)})||null}catch{travelController=null}
  travelFallback=!travelController
  if(travelFallback){layer.classList.add('fallback');setText($('travel-status'),'이 브라우저에서 3D를 사용할 수 없습니다. 아래 버튼으로 이동하세요.');updateTravelInteraction(null)}
  else layer.classList.remove('fallback')
 }
 story.innerHTML='<div class="dialogue" data-voice="guide"><div class="speaker">직접 이동</div><p class="line">'+esc(n.line||n.travel.objective)+'</p><p class="travel-help">'+(travelFallback?'3D 미지원 · 이야기 모드':travelReady?'도착했습니다. 다음 장면으로 이어집니다.':'WASD / 방향키 · 마름모 표시 가까이에서 E 또는 상호작용 버튼.')+'</p></div><div class="travel-actions">'+(travelFallback?button('travel-list','주변 이야기 '+icon('book'),'utility'):'')+sideMapButton()+button('travel-2d','그림으로 이동','utility')+(travelReady||travelFallback?button('travel-arrive','장면 계속 '+icon('arrow'),'next','data-node="'+esc(state.node)+'"'):button('travel-skip','이동 생략 (접근성)','utility','data-node="'+esc(state.node)+'"'))+'</div>'
 setText($('controls-hint'),travelFallback?'장면 계속 버튼을 누르세요.':'WASD / 방향키 · E 대화·조사 · 목적지의 등불')
}
function choicePanel(n){
 const c=n.choice||n.action,timer=E.timing(ep,state),isAction=!!n.action
 const optionHtml=c.options.map((o,i)=>button('choose','<span class="number">'+(i+1)+'</span><span>'+esc(o.label)+'</span>','choice','data-option="'+esc(o.id)+'" data-node="'+esc(state.node)+'"')).join('')
 const count=Object.values(ep.nodes).filter(x=>x.chapter===n.chapter&&(x.choice||x.action)).length;
 const progress='<p class="decision-progress">'+(n.chapter===1?'첫째 날':'제'+n.chapter+'화')+' · 결정 '+(state.history.filter(h=>ep.nodes[h.node]?.chapter===n.chapter).length+1)+' / '+count+'</p>';
 return '<div class="choice-panel'+(isAction?' action':'')+'">'+progress+'<p class="choice-prompt">'+esc(c.prompt)+'</p>'+
 (timer&&settings.timed?'<div class="timer-caption"><span>'+icon('clock')+' 선택할 시간</span><span id="timer-seconds">'+Math.ceil(state.remaining)+'초</span></div><div class="choice-timer" id="timer-bar" role="progressbar" aria-label="남은 선택 시간" aria-valuemin="0" aria-valuemax="'+timer.seconds+'" aria-valuenow="'+Math.ceil(state.remaining)+'"><i></i></div>':'')+
 (isAction?'<p class="action-help">장면 속 표시를 누르거나 아래에서 선택하세요.</p>':'')+'<div class="choice-options">'+optionHtml+'</div></div>'
}
function relationshipEnding(){
 const last=new Map();
 for(const h of state.history)for(const m of [...(h.memory?[h.memory]:[]),...(h.ripples||[])])if(['이상재','나래','민우','수연'].includes(m.person))last.set(m.person,m);
 if(!last.size)return '';
 return '<div class="end-relationships"><h3>함께한 사람들의 마지막 기억</h3>'+[...last.values()].map(m=>'<div data-tone="'+esc(m.tone)+'"><strong>'+esc(m.person)+'</strong><span>'+esc(m.text)+'</span></div>').join('')+'</div>';
}
function renderNode(callback=''){
 const n=nodeNow(),film=$('film'),art=$('art'),visual=$('interact-area'),story=$('storybox'),end=$('endcard')
 if(!n||!film||!art)return
 const previous=enteredNode,first=previous!==state.node;enteredNode=state.node
 const shot=visuals.cuts[state.node]||n.shot;
 film.dataset.shot=shot;film.dataset.speaker=n.speaker;film.classList.toggle('action-mode',!!n.action);film.classList.toggle('travel-mode',!!n.travel);if(!n.travel)film.classList.remove('illustrated-route')
 const focus=!n.travel&&!n.action&&!n.chapterEnd&&!n.end&&!visuals.dialogueMotion?.[state.node]?framing[shot]?.[n.speaker]:null;
 const previousArt=$('previous-shot'),dissolve=first&&lastShot&&lastShot!==shot&&settings.motion&&!n.travel&&!n.action&&!n.choice&&!n.end&&!n.chapterEnd&&!ep.nodes[previous]?.travel&&!ep.nodes[previous]?.action&&(!ep.nodes[previous]?.choice||!!visuals.reactions?.[state.node]);
 if(previousArt&&first){
  previousArt.classList.remove('dissolve');
  if(dissolve){
   previousArt.style.setProperty('--previous-image','var(--shot-'+lastShot+')');
   previousArt.style.setProperty('--previous-origin',lastFocus?lastFocus[0]+'% '+lastFocus[1]+'%':'50% 40%');
   previousArt.style.setProperty('--previous-scale',String(lastFocus?.[2]||1.015));
   void previousArt.offsetWidth;previousArt.classList.add('dissolve');
  }
  film.classList.toggle('cross-dissolve',!!dissolve);
 }
 lastFocus=focus||null;
 film.classList.toggle('speaker-focus',!!focus);
 if(focus){art.style.setProperty('--focus-x',focus[0]+'%');art.style.setProperty('--focus-y',focus[1]+'%');art.style.setProperty('--focus-scale',String(focus[2]));}
 // The 3D-to-illustration cut is a short dissolve, independent of story input.
 if(first&&previous&&ep.nodes[previous]?.travel&&!n.travel){film.classList.remove('travel-cut');void film.offsetWidth;film.classList.add('travel-cut');}else if(first)film.classList.remove('travel-cut');
 const chapter=n.chapter||1,epLabel=$('episode-label');if(epLabel)epLabel.innerHTML='EPISODE 0'+chapter+'<strong>'+esc(ep.chapters?.[chapter]||'목소리가 남는 밤')+'</strong>';if(!n.travel&&travelNode)stopTravel()
 // Preserve the image across spoken lines; camera cuts happen only on shot changes.
 if(lastShot!==shot){
  art.dataset.shot=shot;art.classList.remove('fresh');void art.offsetWidth;art.classList.add('fresh')
  if(['storm','ymca-crisis','y3-crisis'].includes(n.shot))cue('storm')
  lastShot=shot
 }
 const hope=Math.max(0,Math.min(100,state.stats.light));
 film.style.setProperty('--scene-light',String(.53+.78*hope/100));
 film.style.setProperty('--hope',String(hope/100));
 film.dataset.hope=hope<33?'dim':hope>70?'bright':'steady';
 const meter=$('hope-meter');if(meter)meter.innerHTML='<span>'+icon('lamp')+'<b>희망</b></span><div class="hope-track" role="meter" aria-label="이야기 속 희망" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+hope+'"><i style="width:'+hope+'%"></i></div><small>'+hope+'</small>';
 musicMix(n);setText($('location'),n.location||locationOf());if(first)lastTimerBeat=null
 visual.innerHTML=''
 if(n.action)visual.innerHTML=n.action.options.map(o=>{
  const edge=o.x>85?'right':o.y>75?'bottom':'';const markerIcon=({confirm:'check',acknowledge:'paper',guess:'ink'})[o.id]||o.id
  return '<button class="hotspot" type="button" aria-label="'+esc(o.label)+' 선택" data-action="choose" data-option="'+esc(o.id)+'" data-node="'+esc(state.node)+'" data-edge="'+edge+'" style="--x:'+o.x+';--y:'+o.y+'">'+icon(markerIcon)+'<span>'+esc(o.hotspotLabel||o.label)+'</span></button>'
 }).join('')
 if(n.travel){
  end.hidden=true;story.hidden=false;travelPanel(n)
 }else if(n.chapterEnd){
  story.hidden=true;end.hidden=false;const recap=n.chapterEnd
  const firstDecisions=chapter===1?state.history.filter(h=>['v7-duty-choice','v7-hear-choice','v7-repair-choice'].includes(h.node)):[];
  const bridge=chapter===1?'6년 뒤, 1904년 한성. 첫 여정의 기억을 가지고 다음 시대로 이동합니다.':chapter===2?'다시 시간이 흐릅니다. 1913년 경성, 새로 이어질 사람들의 목소리를 만납니다.':'다음 시대에도 사람들의 이야기는 이어집니다.'
  end.innerHTML='<div class="end-inner"><div class="episode-label">제'+chapter+'화 · 끝</div><h1>'+esc(recap.title)+'</h1><p class="end-desc">'+esc(n.line)+'<br>'+esc(recap.summary)+'</p>'+(firstDecisions.length?'<div class="end-log opening-summary" aria-label="첫째 날의 결정">'+firstDecisions.map(h=>'<div>'+icon('book')+'<span>'+esc(h.label)+(h.autoRestored?' · 이전 저장 기본값':'')+'</span></div>').join('')+'</div>':'')+sideSummary(chapter)+'<p class="end-note">'+esc(recap.bridge||bridge)+'</p><div class="end-buttons">'+button('next','제'+(chapter+1)+'화 계속 '+icon('arrow'),'next','data-node="'+esc(state.node)+'"')+button('journal','기록 살펴보기 '+icon('book'),'utility')+'</div></div>'
  setText($('controls-hint'),'제'+chapter+'화 완료 · 당신의 선택이 이어집니다.')
 }else if(n.end){
  story.hidden=true;end.hidden=false
  const justUnlocked=!discoveredEndings.has(state.node);
  if(state.finished&&E.validateState(ep,state))rememberEnding(state.node)
  end.innerHTML='<div class="end-inner"><div class="episode-label">전체 여정 · 끝'+(n.end.tier?' · '+esc(n.end.tier):'')+'</div><p class="ending-unlocked">'+(justUnlocked?'새로운 결말을 만났습니다':'기억의 서가에 보관된 결말')+' · '+discoveredEndings.size+' / '+endingCatalog.length+'</p><h1>'+esc(n.end.title)+'</h1><p class="end-desc">'+esc(n.line)+'<br>'+esc(n.end.summary)+'</p>'+(n.end.epilogue?'<p class="end-epilogue">'+esc(n.end.epilogue)+'</p>':'')+'<div class="end-log" aria-label="당신의 선택">'+state.history.filter(h=>ep.nodes[h.node]?.chapter===chapter).map(h=>'<div>'+icon('check')+'<span>'+esc(h.label)+(h.timedOut?' · 시간 종료':'')+'</span></div>').join('')+'</div>'+sideSummary()+'<p class="end-note">나의 역사 수첩 '+state.facts.length+' / '+Object.keys(ep.facts).length+'개 · 다섯 에피소드의 선택이 저장되었습니다.<br>실제 광복은 플레이 선택과 무관합니다. 결말은 가상 인물들의 기록과 관계를 보여줍니다.</p>'+relationshipEnding()+'<div class="end-buttons">'+button('journal','기록 살펴보기 '+icon('book'),'utility')+button('gallery','기억의 서가 '+icon('book'),'utility')+button('rewind','다른 선택으로 돌아가기 '+icon('replay'),'next')+button('chapters','시대별 이야기 '+icon('book'),'utility')+button('new-confirm','처음부터 다시 '+icon('replay'),'utility')+button('home','처음 화면 '+icon('home'),'utility')+'</div></div>'
  setText($('controls-hint'),'제'+chapter+'화 완료 · 자동 저장됨')
 }else{
  end.hidden=true;story.hidden=false
  const dramatized=n.dramatized?'<small class="dramatized-label">사료 기반 창작 장면</small>':'';
  const speak=n.speaker?'<div class="speaker">'+esc(n.speaker)+'</div>':''
  const line=n.line?'<p class="line'+(first?' arrive':'')+'">'+esc(n.line)+'</p>':''
  const prompt=n.action?'<p class="line arrive">필요한 물건을 살펴보자.</p>':''
  story.innerHTML='<div class="dialogue" data-voice="'+voice(n.speaker)+'">'+dramatized+speak+(line||prompt)+(state.node==='v13-bridge-'+chapter+'-1'?sideEcho(chapter):'')+'</div>'+
    (n.action||n.choice?choicePanel(n):'<div class="story-actions">'+sideMapButton()+button('next','계속 '+icon('arrow'),'next','data-node="'+esc(state.node)+'" aria-label="다음 대사"')+'</div>')
  setText($('controls-hint'),!storageOK?'저장할 수 없는 브라우저 환경 · 현재 플레이는 가능':n.action?'장면 표시 클릭 또는 1 · 2 · 3':n.choice?'선택지 클릭 또는 1 · 2 · 3':'스페이스 / 엔터 또는 계속')
 }
 if(callback)choiceNotice(callback)
 else if(first&&n.event){showNotice(n.event,'돌발 상황','wary');cue('page')}
 else if(first&&n.echo)showNotice(n.echo,'지난 선택의 기억','neutral')
 else if(first&&n.fact&&state.facts.includes(n.fact))showNotice(ep.facts[n.fact].title,'새로운 역사 기록')
 const count=$('journal-button');if(count)count.setAttribute('aria-label','역사 수첩 · '+state.facts.length+'개')
 syncDialogueMotion();updateTimer()
}
function updateTimer(){
 const t=E.timing(ep,state),bar=$('timer-bar'),sec=$('timer-seconds')
 if(t&&bar&&settings.timed){const value=Math.max(0,state.remaining||0),beat=Math.ceil(value);bar.style.setProperty('--fraction',String(value/t.seconds));bar.setAttribute('aria-valuenow',String(beat));bar.classList.toggle('urgent',beat<=5);setText(sec,beat+'초');if(beat<=5&&beat>0&&lastTimerBeat!==null&&beat!==lastTimerBeat)cue('urgent');lastTimerBeat=beat}
}
function updateSoundButton(){const b=$('sound-button');if(!b)return;b.innerHTML=icon(settings.sound?'sound':'mute');b.setAttribute('aria-label',settings.sound?'소리 끄기':'소리 켜기')}
function begin(fresh,chapter=fresh?1:0){
 closeDialog(false);sideMap=null;sideScene=null;travel3DNode=null;travel2DNode=null;if(fresh||!state){state=E.create(ep);restoredEndingChanged=false}
 save();if(chapter)startReel(chapter);else playShell();audioStart();lastTime=null
}
function transition(type,id,expected=state?.node){
 if(screen!=='play'||dialog.open||!state||state.finished)return
 if(nodeNow()?.travel&&(!travelReady&&!travelFallback))return
 const prior=state.node,ok=type==='next'?E.advance(ep,state,expected):E.choose(ep,state,id,false,expected)
 if(ok){save();cue(type==='choose'?(ep.nodes[prior].action?'page':'choose'):'next');const last=type==='choose'?state.history.at(-1):null;if(ep.nodes[prior].chapter!==nodeNow().chapter){startReel(nodeNow().chapter)}else if(settings.cinematics&&visuals.moments[state.node])startReelFrames(visuals.moments[state.node]);else renderNode(last||null);lastTime=null}
}
function heading(title){return '<div class="modal-heading"><h2>'+esc(title)+'</h2>'+button('close',icon('close'),'utility','aria-label="닫기"')+'</div>'}
function galleryCard(id,index){
 const n=ep.nodes[id],open=discoveredEndings.has(id);
 if(!open)return '<article class="gallery-entry locked"><div class="gallery-art locked-art" aria-hidden="true">'+icon('book')+'</div><div class="gallery-copy"><strong>아직 만나지 못한 결말</strong><p>'+esc(n.end.hint||'새로운 선택이 또 다른 이야기를 열어 줍니다.')+'</p></div></article>';
 return '<article class="gallery-entry"><div class="gallery-art" style="--gallery-art:var(--shot-'+n.shot+')" aria-hidden="true"></div><div class="gallery-copy"><small>'+esc(n.end.tier)+'</small><strong>'+esc(n.end.title)+'</strong>'+button('gallery-detail','후일담 다시 보기 '+icon('arrow'),'utility','data-ending="'+esc(id)+'"')+'</div></article>';
}
function endingBeats(id){
 const n=ep.nodes[id];if(!n?.end)return [];
 const list=[id];let next=id;
 while(list.length<20){
  const candidate=Object.entries(ep.nodes).filter(([key,node])=>node.next===next&&node.shot===n.shot&&node.chapter===5);
  if(candidate.length!==1||list.includes(candidate[0][0]))break;
  next=candidate[0][0];list.unshift(next)
 }
 return list.map(k=>ep.nodes[k]).filter(b=>b.line)
}
function replayOptions(){
 const groups=new Map;
 for(const h of state.history){
  const n=ep.nodes[h.node];if(!n?.choice&&!n?.action)continue;
  const chapter=n.chapter||1;
  if(!groups.has(chapter))groups.set(chapter,[]);
  groups.get(chapter).push(h)
 }
 return [...groups].map(([chapter,items])=>'<section class="rewind-group"><h3>제'+chapter+'화 · '+esc(ep.chapters?.[chapter]||'')+'</h3>'+items.map(h=>'<div class="rewind-row"><div><strong>'+esc((ep.nodes[h.node].choice||ep.nodes[h.node].action).prompt)+'</strong><small>이전 선택: '+esc(h.label)+(h.autoRestored?' · 이전 저장 기본값':'')+'</small></div>'+button('rewind-confirm','돌아가기','utility','data-decision="'+esc(h.node)+'"')+'</div>').join('')+'</section>').join('')
}
// Read-only memory scenes. Reconstruct from the engine's validated history
// and visited sequence, never from unselected branch destinations.
function memoryEntries(){
 const visited=state?.visited||[],history=state?.history||[];
 return history.flatMap(h=>{
  const n=ep.nodes[h.node],option=(n?.choice||n?.action)?.options.find(o=>o.id===h.id),start=visited.indexOf(h.node);
  if(!option||start<0||visited[start+1]!==option.next)return [];
  const response=visited.slice(start+1).find(id=>{
   const v=ep.nodes[id];return v&&(v.chapter||1)===(n.chapter||1)&&!v.branch;
  });
  const r=ep.nodes[response],usable=r&&!r.choice&&!r.action&&!r.travel&&!r.end&&!r.chapterEnd&&!!r.line;
  const chosen=usable?response:h.node;
  return [{h,n,option,response:usable?r:null,shot:visuals.cuts[chosen]||ep.nodes[chosen].shot,chapter:n.chapter||1}];
 });
}
function memoryCards(){
 const entries=memoryEntries();
 if(!entries.length)return '<p class="modal-note">선택을 마치면 여기에 지나온 장면이 남습니다.</p>';
 return [1,2,3,4,5].map(ch=>{
  const list=entries.filter(e=>e.chapter===ch);if(!list.length)return '';
  return '<h3 class="memory-chapter">'+esc(chapterMeta[ch-1][1])+' · '+esc(chapterMeta[ch-1][2])+'</h3><div class="memory-grid">'+list.map(e=>
   button('memory-detail','<span class="memory-card-art" aria-hidden="true" style="--gallery-art:var(--shot-'+esc(e.shot)+')"></span><span class="memory-card-info"><small>'+esc(e.h.memory?.person||e.response?.speaker||'한결')+(e.h.autoRestored?' · 이전 저장 기본값':e.h.timedOut?' · 시간 종료':'')+'</small><strong>'+esc(e.option.label)+'</strong></span>','memory-card','data-decision="'+esc(e.h.node)+'"')
  ).join('')+'</div>';
 }).join('');
}
function memoryDetail(){
 const e=memoryEntries().find(x=>x.h.node===memorySelection);if(!e)return '';
 const reactions=[...(e.h.memory?[e.h.memory]:[]),...(e.h.ripples||[])];
 return '<div class="memory-detail"><div class="gallery-detail-art" style="--gallery-art:var(--shot-'+esc(e.shot)+')" role="img" aria-label="지나온 장면 원화"></div><p class="memory-era">'+esc(chapterMeta[e.chapter-1][1])+' · '+esc(chapterMeta[e.chapter-1][2])+'</p><div class="memory-choice"><small>'+(e.h.autoRestored?'이전 저장에서 적용된 선택':e.h.timedOut?'시간이 지나 선택된 행동':'내가 선택한 말')+'</small><strong>'+esc(e.option.label)+'</strong></div>'+(e.response?'<div class="gallery-beat" data-voice="'+voice(e.response.speaker)+'">'+(e.response.speaker?'<strong>'+esc(e.response.speaker)+'</strong>':'')+'<p>'+esc(e.response.line)+'</p></div>':'')+(reactions.length?'<div class="memory-echoes">'+reactions.map(m=>'<div class="fact remembered" data-tone="'+esc(m.tone)+'"><h3>'+esc(m.person)+'의 기억</h3><p>'+esc(m.text)+'</p></div>').join('')+'</div>':'')+'</div>';
}
// Illustrated route: a compact navigable location path, not a cloned game
// map or a mandatory 3D loading scene. Move the marker, then approach an event.
function mapStops(){
 const qs=localSidequests();
 return [{title:'현재 길목',shot:nodeNow().shot},...qs.map(q=>({title:q.place,shot:q.shot,quest:q})),{title:nodeNow().travel?'목적지':'기록방',shot:nodeNow().shot}];
}
function openSideMap(reset=false){
 if(!localSidequests().length||state.finished)return;
 if(reset||!sideMap||sideMap.anchor!==state.node)sideMap={anchor:state.node,index:0,prior:0};
 sideScene=null;showModal('side-map');
}
function moveSideMap(index){
 if(modal!=='side-map'||sideMap?.anchor!==state.node)return;
 const stops=mapStops();if(!Number.isInteger(index)||index<0||index>=stops.length)return;
 sideMap.prior=sideMap.index;sideMap.index=index;cue('footstep');showModal('side-map');
}
function mapMarkup(){
 const stops=mapStops(),i=sideMap.index,prev=sideMap.prior,current=stops[i],percent=x=>8+84*x/(stops.length-1);
 const q=current.quest,found=q&&sideOutcome(q);
 const action=q?button('side-enter',found?'이야기 다시 보기':'다가가 이야기하기 '+icon('arrow'),'next','data-quest="'+esc(q.id)+'"'):i===stops.length-1?button('side-goal','본 이야기로 돌아가기 '+icon('arrow'),'next'):button('side-move','한 걸음 앞으로 '+icon('arrow'),'next','data-index="1"');
 return heading('주변 골목')+'<div class="side-panorama" style="--gallery-art:var(--shot-'+esc(current.shot)+');--pan:'+percent(i)+'%;--pan-from:'+percent(prev)+'%"><div class="side-location">'+esc(current.title)+'</div><div class="side-route-track" aria-label="한결의 이동 경로"><span class="side-track-line"></span>'+stops.map((stop,j)=>'<button type="button" class="side-route-stop'+(j===i?' active':'')+'" style="--pos:'+percent(j)+'%" data-action="side-move" data-index="'+j+'" aria-label="'+esc(stop.title)+'" aria-current="'+(j===i?'location':'false')+'">'+(stop.quest&&sideOutcome(stop.quest)?icon('check'):j===stops.length-1?icon('lamp'):'<i></i>')+'</button>').join('')+'<span class="side-player-marker" style="--to:'+percent(i)+'%;--from:'+percent(prev)+'%">한결</span></div></div><div class="side-route-caption"><div><small>'+esc(chapterMeta[nodeNow().chapter-1][1])+'</small><strong>'+esc(q?q.title:current.title)+'</strong><span>'+(q?(found?'이미 나눈 이야기':'다가가면 작은 사건이 시작됩니다.'):i===0?'왼쪽·오른쪽으로 걸으며 주변을 살펴보세요.':'다음 주요 장면으로 이어집니다.')+'</span></div>'+action+'</div><div class="side-walk-controls">'+button('side-move','← 왼쪽','utility','data-index="'+(i-1)+'"'+(i===0?' disabled':''))+button('side-move','오른쪽 →','utility','data-index="'+(i+1)+'"'+(i===stops.length-1?' disabled':''))+'</div><p class="modal-note">선택형 외전 · 필수 미션이 아닙니다. 방향키 또는 장소 표시로 이동하고, E로 이야기하세요.</p>';
}
function enterSideScene(id){
 if(modal!=='side-map'||sideMap?.anchor!==state.node)return;
 const q=mapStops()[sideMap.index]?.quest;if(!q||q.id!==id)return;
 sideScene={id:q.id,index:0,phase:sideOutcome(q)?'result':'intro'};
 showModal('side-scene');
}
function sideSceneMarkup(){
 const q=localSidequests().find(q=>q.id===sideScene?.id);if(!q)return '';
 const outcome=sideOutcome(q),result=sideScene.phase==='result'&&outcome,
 lines=result?outcome.response:q.intro,index=Math.min(sideScene.index,lines.length-1),[speaker,line]=lines[index];
 let controls;
 if(index<lines.length-1)controls=button('side-next','다음 대사 '+icon('arrow'),'next');
 else if(result)controls='<div class="side-earned"><strong>인연 보너스 +'+outcome.points+'</strong><span>'+esc(outcome.echo)+'</span></div>'+button('side-map-return','주변 길로 돌아가기 '+icon('arrow'),'next');
 else controls='<div class="side-options">'+q.options.map((o,i)=>button('side-choose','<span class="number">'+(i+1)+'</span><span>'+esc(o.label)+'</span>','choice','data-quest="'+esc(q.id)+'" data-option="'+esc(o.id)+'"')).join('')+'</div>';
 return heading(q.title)+'<div class="side-event-art" style="--gallery-art:var(--shot-'+esc(q.shot)+')"><small>'+esc(q.place)+' · 창작 외전</small></div><div class="side-event-dialogue" data-voice="'+voice(speaker)+'"><div class="speaker">'+esc(speaker)+'</div><p class="line">'+esc(line)+'</p></div>'+controls;
}
function showModal(kind){
 travelController?.clearInput?.();modal=kind;dialog.dataset.mode=kind;if(!dialog.open){focusBefore=document.activeElement;dialog.showModal()}motionPause();
 if(kind==='side-map'&&sideMap?.anchor===state.node&&localSidequests().length){
  content.innerHTML=mapMarkup();
 }else if(kind==='side-scene'&&sideScene&&localSidequests().length){
  content.innerHTML=sideSceneMarkup();
 }else if(kind==='journal'){
  const facts=state?.facts||[];const restored=state?.history?.filter(h=>h.autoRestored===true&&ep.nodes[h.node]?.migrationDefault===h.id)||[];
  content.innerHTML=heading('역사 기록 수첩')+'<p class="modal-note">플레이 중 발견한 실제 역사 기록입니다. 한결·나래·민우·수연과 구체적인 대화 및 사건은 교육적 창작입니다.</p>'+(memoryEntries().length?'<h3 class="journal-memory-title">사람들에게 남긴 말</h3>'+button('memory-list','<span>지나온 선택 '+memoryEntries().length+'개</span>'+icon('arrow'),'memory-open','aria-label="선택 장면 수첩 열기"'):'')+
   (facts.length?'<ul class="modal-list">'+facts.map(id=>{const f=ep.facts[id];return '<li class="fact"><h3>'+esc(f.title)+'</h3><p>'+esc(f.text)+'</p><a href="'+esc(f.source)+'" target="_blank" rel="noopener noreferrer">사료 해설 읽기 ↗</a></li>'}).join('')+'</ul>':'<p class="modal-note">아직 발견한 기록이 없습니다. 이야기를 진행하면 수첩에 기록됩니다.</p>')+
   (restored.length?'<p class="modal-note migration-note">이전 저장에서 새로 생긴 선택 '+restored.length+'개는 기본값으로 적용되었습니다.</p>':'')
  const discovered=(state?.visited||[]).flatMap(id=>{const points=travelPoints(ep.nodes[id]);return points.filter(p=>discoveryIds(id).includes(p.id)).map(p=>({point:p,chapter:ep.nodes[id].chapter}))});
  content.innerHTML+=sideSummary();
  if(discovered.length)content.innerHTML+='<h3 class="journal-memory-title">현장에서 만난 이야기</h3><ul class="modal-list">'+discovered.map(({point:p,chapter})=>'<li class="fact travel-entry"><h3>'+esc(p.label)+'</h3><p>'+esc(p.speaker)+' · 제'+chapter+'화</p><p>'+esc(p.text)+'</p><small>창작 대화·관찰</small></li>').join('')+'</ul>';
 }else if(kind==='memories'){
  content.innerHTML=heading('선택 장면 수첩')+'<div class="memory-nav">'+button('journal','역사 기록 수첩','utility')+'</div>'+memoryCards();
 }else if(kind==='memory-detail'&&memoryEntries().some(x=>x.h.node===memorySelection)){
  content.innerHTML=heading('지나온 장면')+memoryDetail()+'<div class="end-buttons">'+button('memory-list','선택 장면 수첩으로 '+icon('book'),'utility')+'</div>';
 }else if(kind==='travel-observation'&&activeObservation){
  const p=activeObservation;content.innerHTML=heading(p.label)+'<div class="observation dialogue" data-voice="'+voice(p.speaker)+'"><div class="speaker">'+esc(p.speaker||'기록 안내')+'</div><p class="line">'+esc(p.text)+'</p></div><p class="modal-note">현장에서 만난 이야기 · 창작 대화 또는 관찰 · 수첩에 저장했습니다.</p><div class="end-buttons">'+button('close','돌아가기 '+icon('arrow'),'next')+'</div>'
 }else if(kind==='travel-list'&&nodeNow()?.travel){
  const points=travelPoints(nodeNow()),ids=discoveryIds(state.node);
  content.innerHTML=heading('주변 이야기')+'<p class="modal-note">3D 이동 없이 주변 사람들의 말과 장소를 살펴보세요.</p><div class="chapter-map">'+points.map(p=>'<div class="chapter-item"><span class="chapter-dot">'+icon(p.kind==='talk'?'book':'eye')+'</span><div><strong>'+esc(p.label)+'</strong><small>'+esc(p.speaker)+'</small></div>'+button('travel-list-item',ids.includes(p.id)?'다시 읽기':'살펴보기','utility','data-point="'+esc(p.id)+'"')+'</div>').join('')+'</div>'
 }else if(kind==='gallery'){
  content.innerHTML=heading('기억의 서가')+'<p class="modal-note">한결의 여정에서 직접 만난 결말을 보관합니다. 다른 선택으로 돌아가도 발견한 후일담은 사라지지 않습니다.</p><div class="gallery-progress"><strong>'+discoveredEndings.size+' / '+endingCatalog.length+'</strong><div class="gallery-track" role="progressbar" aria-label="발견한 결말" aria-valuemin="0" aria-valuemax="'+endingCatalog.length+'" aria-valuenow="'+discoveredEndings.size+'"><i style="width:'+(discoveredEndings.size/endingCatalog.length*100)+'%"></i></div></div><div class="gallery-grid">'+endingCatalog.map(galleryCard).join('')+'</div>'+(state?.finished?'<div class="end-buttons">'+button('rewind','다른 선택으로 돌아가기 '+icon('replay'),'next')+'</div>':'')
 }else if(kind==='gallery-detail'&&discoveredEndings.has(gallerySelection)){
  const n=ep.nodes[gallerySelection];
  content.innerHTML=heading(n.end.title)+'<div class="gallery-detail-art" style="--gallery-art:var(--shot-'+n.shot+')" role="img" aria-label="'+esc(n.end.title)+' 일러스트"></div><p class="gallery-detail-tier">'+esc(n.end.tier)+'</p><p class="gallery-detail-summary">'+esc(n.end.summary)+'</p><div class="gallery-beats">'+endingBeats(gallerySelection).map(b=>'<div class="gallery-beat" data-voice="'+voice(b.speaker)+'">'+(b.speaker?'<strong>'+esc(b.speaker)+'</strong>':'')+'<p>'+esc(b.line)+'</p></div>').join('')+'</div><p class="modal-note">'+esc(n.end.epilogue||'')+'</p><div class="end-buttons">'+button('gallery','서가로 돌아가기 '+icon('book'),'utility')+'</div>'
 }else if(kind==='rewind'&&state?.finished){
  content.innerHTML=heading('다른 선택으로 돌아가기')+'<p class="modal-note">이전 선택 하나를 고르면 그 순간의 관계와 기록을 그대로 복원합니다. 이후의 선택은 직접 다시 시작합니다. 이미 만난 결말은 기억의 서가에 남습니다.</p>'+replayOptions()
 }else if(kind==='rewind-confirm'&&state?.finished&&state.history.some(h=>h.node===rewindSelection)){
  const n=ep.nodes[rewindSelection],h=state.history.find(x=>x.node===rewindSelection);
  content.innerHTML=heading('이 선택으로 돌아갈까요?')+'<p class="gallery-detail-summary">'+esc((n.choice||n.action).prompt)+'</p><p class="modal-note">이전 선택: '+esc(h.label)+'</p><p class="modal-note">선택 이후의 이야기 진행만 되돌아갑니다. 발견한 결말 수집 기록은 유지됩니다.</p><div class="end-buttons">'+button('rewind-start','이 순간으로 돌아가기 '+icon('replay'),'next')+button('rewind','취소','utility')+'</div>'
 }else if(kind==='chapters'){
  const current=state?ep.nodes[state.node]?.chapter:0;
  content.innerHTML=heading('시대별 이야기')+'<p class="modal-note">지금까지의 여정과 시대별 체험을 선택할 수 있습니다. 체험은 이전 시대의 기본 선택을 적용합니다.</p><div class="chapter-map">'+chapterMeta.map(([ch,date,title])=>'<div class="chapter-item"><span class="chapter-dot">'+(current>ch?icon('check'):ch)+'</span><div><small>'+esc(date)+'</small><strong>'+esc(title)+'</strong></div>'+button('preview-confirm',current===ch?'처음부터':'체험','utility','data-chapter="'+ch+'"')+'</div>').join('')+'</div>';
 }else if(kind==='settings'){
  content.innerHTML=heading('게임 설정')+'<p class="modal-note">이 화면을 보는 동안 제한 시간과 3D 이동은 멈춥니다.</p>'+
  [['sound','음악과 효과음','기존 제작 음악과 짧은 효과음'],['timed','긴박한 선택 시간','끄면 시간 제한 없이 선택할 수 있습니다.'],['motion','장면 움직임','끄면 대화 애니메이션·확대·흔들림·빗줄기 효과가 줄어듭니다.'],['cinematics','오프닝과 시대 전환 영상','끄면 곧바로 대화 장면으로 이동합니다.'],['explore3d','3D 이동을 기본으로','끄면 그림 장면에서 목적지로 바로 이동하거나 주변 외전을 선택합니다.']].map(([key,name,hint])=>'<div class="setting"><div><strong>'+name+'</strong><span>'+hint+'</span></div>'+button('toggle',settings[key]?'켜짐':'꺼짐','utility','data-key="'+key+'" aria-pressed="'+String(settings[key])+'" aria-label="'+name+' '+(settings[key]?'켜짐':'꺼짐')+'"')+'</div>').join('')+
  (screen==='play'?'<div class="setting">'+button('home','저장하고 처음 화면 '+icon('home'),'utility')+button('chapters','시대별 이야기 '+icon('book'),'utility')+'</div>':'')
 }else if(kind==='preview'){
  const previous=previewChapter===1?'제1화 처음부터 직접 시작합니다.':'제'+(previewChapter-1)+'화까지의 주요 선택을 기본값으로 적용합니다. 실제 나의 선택을 이어가려면 이어하기를 이용하세요.'
  const warning=state&&!state.finished?'지금 진행 중인 저장을 새 체험 내용으로 바꿉니다. 저장을 이어가려면 취소를 눌러주세요.':'직접 한 선택을 이어가려면 처음부터 플레이하세요.'
  content.innerHTML=heading('제'+previewChapter+'화 바로 시작')+'<p class="modal-note">'+esc(previous)+'</p><p class="modal-note">'+esc(warning)+'</p><div class="end-buttons">'+button('preview-start','제'+previewChapter+'화 체험 '+icon('arrow'),'next')+button('close','취소','utility')+'</div>'
 }else if(kind==='confirm'){
  content.innerHTML=heading('새 여정 시작')+'<p class="modal-note">지금까지의 이야기 진행 내용은 새로운 여정으로 바뀝니다. 이전 자유 탐험 버전의 저장에는 영향을 주지 않습니다.</p><div class="end-buttons">'+button('new','새 여정 시작 '+icon('arrow'),'next')+button('close','취소','utility')+'</div>'
 }else{
  content.innerHTML=heading('역사와 창작')+'<p class="modal-note">2027년 3월 29일, 월남 이상재 서거 100주기를 기념하는 교육용 역사 어드벤처입니다. 1898년의 실제 만민공동회와 이상재의 활동은 사료를 바탕으로 합니다.</p><p class="modal-note">한결과 나래, 빗속의 사건, 등장인물의 구체적 대사는 창작입니다. 당신의 선택은 창작 속 관계와 기록을 바꾸며, 실제 역사와 광복의 결과는 바꾸지 않습니다.</p><p class="modal-note">이 버전은 1898년부터 1945년까지 다섯 에피소드입니다. 게임의 대화, 배경 인물 및 사건은 창작이며 역사 기록은 수첩에 출처와 함께 담겨 있습니다. 장면 삽화는 시대를 표현한 창작 이미지로, 실제 거리·건물·태극기의 모습을 정확하게 복원한 자료는 아닙니다. 이동 구간은 실제 3D 공간이며 설정에서 제한 시간을 끌 수 있습니다.</p>'
 }
 lastTime=null;save()
 const b=content.querySelector?.('button');b?.focus()
}
function closeDialog(restore=true){
 if(dialog.open)dialog.close();modal='';lastTime=null;motionPause()
 if(restore)focusBefore?.focus?.();focusBefore=null
}
function handle(action,el){
 if(screen==='cinematic'){if(action==='reel-skip')finishReel();return}
 if(action==='preview-confirm'){previewChapter=Math.max(1,Math.min(5,Number(el.dataset.chapter)||2));showModal('preview');return}
 if(action==='preview-start'&&modal==='preview'){
  const fresh=E.create(ep),preset={trustchoice:'honest','v7-duty-choice':'v7-stay',inspect:'paper','v7-hear-choice':'v7-context',urgency:'call','v7-repair-choice':'v7-compare',sharechoice:'public','ym-minu-choice':'join','ym-author-choice':'own','ym-crisis-choice':'reassure','ym-final-choice':'listen','y3-plan-choice':'consult','y3-urgent-choice':'confirm','y4-evidence':'verify','y4-quiz':'peace','y4-class-choice':'circle'};
  while(ep.nodes[fresh.node].chapter<previewChapter){const n=ep.nodes[fresh.node];if(n.choice||n.action){const options=(n.choice||n.action).options;const wanted=preset[fresh.node];if(!E.choose(ep,fresh,options.find(o=>o.id===wanted)?.id||options[0].id))return}else if(!E.advance(ep,fresh))return}
  state=fresh;begin(false,previewChapter);return
 }
 if(action==='memory-list'&&['journal','memory-detail'].includes(modal)){showModal('memories');return}
 if(action==='memory-detail'&&modal==='memories'&&memoryEntries().some(e=>e.h.node===el.dataset.decision)){memorySelection=el.dataset.decision;showModal('memory-detail');return}
 if(action==='gallery'){showModal('gallery');return}
 if(action==='gallery-detail'&&modal==='gallery'&&discoveredEndings.has(el.dataset.ending)){gallerySelection=el.dataset.ending;showModal('gallery-detail');return}
 if(action==='rewind'&&state?.finished){showModal('rewind');return}
 if(action==='rewind-confirm'&&modal==='rewind'&&state?.finished&&state.history.some(h=>h.node===el.dataset.decision)){rewindSelection=el.dataset.decision;showModal('rewind-confirm');return}
 if(action==='rewind-start'&&modal==='rewind-confirm'&&state?.finished){
  const r=E.rewindChoice(ep,state,rewindSelection);if(!r)return;
  state=r;rewindSelection=null;restoredEndingChanged=false;begin(false);return
 }
 if(action==='new-confirm'){showModal('confirm');return}
 if(action==='new'){begin(true);return}
 if(action==='continue'){begin(false);return}
 if(action==='home'){save();menu();return}
 if(action==='settings'||action==='journal'||action==='about'||action==='chapters'){showModal(action);return}
 if(action==='side-map'&&screen==='play'&&!dialog.open&&localSidequests().length){openSideMap();return}
 if(action==='side-map-return'&&modal==='side-scene'){openSideMap();return}
 if(action==='side-move'&&modal==='side-map'){moveSideMap(Number(el.dataset.index));return}
 if(action==='side-enter'){enterSideScene(el.dataset.quest);return}
 if(action==='side-goal'&&modal==='side-map'&&sideMap.index===mapStops().length-1){closeDialog();if(nodeNow()?.travel){travelReady=true;transition('next',null,state.node)}return}
 if(action==='side-next'&&modal==='side-scene'&&sideScene){
  const q=localSidequests().find(q=>q.id===sideScene.id),lines=sideScene.phase==='result'?sideOutcome(q)?.response:q?.intro;
  if(lines&&sideScene.index<lines.length-1){sideScene.index++;cue('next');showModal('side-scene')}return
 }
 if(action==='side-choose'&&modal==='side-scene'&&sideScene?.phase==='intro'&&sideScene.id===el.dataset.quest){
  const q=localSidequests().find(q=>q.id===sideScene.id);
  if(q&&sideScene.index===q.intro.length-1&&E.chooseSide(ep,state,q.id,el.dataset.option,state.node)){sideScene.phase='result';sideScene.index=0;save();cue('page');showModal('side-scene')}return
 }
 if((action==='travel-3d'||action==='travel-2d')&&screen==='play'&&!dialog.open&&nodeNow()?.travel){
  travel3DNode=action==='travel-3d'?state.node:null;travel2DNode=action==='travel-2d'?state.node:null;stopTravel();renderNode();return
 }
 if(action==='travel-interact'){interactTravel(el.dataset.point);return}
 if(action==='travel-list'&&travelFallback&&nodeNow()?.travel){showModal('travel-list');return}
 if(action==='travel-list-item'&&modal==='travel-list'&&travelFallback&&nodeNow()?.travel){
  const point=travelPoints(nodeNow()).find(p=>p.id===el.dataset.point);if(point){rememberDiscovery(point);updateTravelInteraction(null);activeObservation=point;showModal('travel-observation');}return
 }
 if(action==='close'){closeDialog();return}
 if(action==='toggle'&&modal==='settings'&&Object.hasOwn(settings,el.dataset.key)){
  const key=el.dataset.key;settings[key]=!settings[key];saveSettings();applySettings();if(key==='sound'&&settings.sound&&screen==='play')audioStart()
  if(screen==='play'){updateSoundButton();if(key==='timed')renderNode();if(key==='explore3d'&&nodeNow()?.travel){travel3DNode=null;travel2DNode=null;stopTravel();renderNode()}}
  showModal('settings');return
 }
 if(action==='sound'){settings.sound=!settings.sound;saveSettings();applySettings();if(settings.sound)audioStart();updateSoundButton();return}
 if(action==='travel-arrive'||action==='travel-skip'){if(nodeNow()?.travel&&el.dataset.node===state.node){if(action==='travel-skip'){travelReady=true}transition('next',null,state.node)}return}
 if(action==='next'||action==='choose')transition(action,el.dataset.option,el.dataset.node)
}
document.addEventListener('click',ev=>{const b=ev.target.closest?.('[data-action]');if(b&&!b.disabled)handle(b.dataset.action,b)})
const directions={ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'}
let activePointers=new Map()
function directionFor(k){return directions[k]??directions[k?.toLowerCase?.()]}
document.addEventListener('pointerdown',ev=>{const b=ev.target.closest?.('[data-direction]');if(!b||!travelController||dialog.open)return;ev.preventDefault();b.setPointerCapture?.(ev.pointerId);activePointers.set(ev.pointerId,b.dataset.direction);b.classList.add('pressed');travelController.setInput(b.dataset.direction,true)})
function releasePointer(ev){const d=activePointers.get(ev.pointerId);if(d){activePointers.delete(ev.pointerId);if(![...activePointers.values()].includes(d))travelController?.setInput(d,false);ev.target.classList?.remove('pressed')}}
document.addEventListener('pointerup',releasePointer);document.addEventListener('pointercancel',releasePointer)
document.addEventListener('keyup',ev=>{const d=directionFor(ev.key);if(d&&travelController)travelController.setInput(d,false)})
window.addEventListener?.('blur',()=>{travelController?.clearInput?.();activePointers.clear()})
window.addEventListener?.('resize',()=>travelController?.resize?.())
document.addEventListener('keydown',ev=>{
 if(screen==='cinematic'){if(!ev.repeat&&['Escape','Enter',' '].includes(ev.key)){ev.preventDefault();finishReel()}return}
 if(screen==='play'&&nodeNow()?.travel&&!dialog.open){const d=directionFor(ev.key);if(d&&travelController){ev.preventDefault();travelController.setInput(d,true);return}}
 if(!ev.repeat&&dialog.open&&modal==='side-map'&&sideMap){const k=ev.key.toLowerCase();if(['arrowleft','a','arrowright','d'].includes(k)){ev.preventDefault();moveSideMap(sideMap.index+(['arrowleft','a'].includes(k)?-1:1));return}if(k==='e'){const q=mapStops()[sideMap.index]?.quest;if(q){ev.preventDefault();enterSideScene(q.id)}return}}
 if(ev.repeat||dialog.open||screen!=='play'||state?.finished)return
 const k=ev.key,n=nodeNow(),focused=ev.target?.tagName==='BUTTON'
 if(k==='Escape'){ev.preventDefault();showModal('settings');return}
 if(n.travel&&k.toLowerCase()==='e'){ev.preventDefault();interactTravel();return}
 if(/^[1-9]$/.test(k)&&(n.choice||n.action)){const o=(n.choice||n.action).options[Number(k)-1];if(o){ev.preventDefault();transition('choose',o.id,state.node)}}
 else if((k===' '||k==='Enter')&&n.next&&!n.travel&&!focused){ev.preventDefault();transition('next',null,state.node)}
})
dialog.addEventListener('cancel',ev=>{ev.preventDefault();closeDialog()})
document.addEventListener('visibilitychange',()=>{lastTime=null;save();motionPause();if(document.hidden){travelController?.clearInput?.();pauseReelVideo();audioStop()}else if(screen==='play'||screen==='cinematic'){audioStart();if(screen==='cinematic'){try{$('reel-video')?.play?.()?.catch?.(()=>{})}catch{}}}})
function tick(time){
 const dt=lastTime===null?0:Math.min(.25,Math.max(0,(time-lastTime)/1000));lastTime=time
 if(screen==='cinematic'&&reel&&!document.hidden){
  reel.elapsed+=dt;if(reel.elapsed>=reel.frames[reel.index][3]){pauseReelVideo();reel.elapsed=0;reel.index++;if(reel.index>=reel.frames.length)finishReel();else renderReel();}
 }else if(screen==='play'&&state&&!document.hidden&&!dialog.open){
  if(travelController&&!travelFallback&&(!travelReady||arrivalLinger>0)){
   travelController.update(dt)
   const gait=travelController?.getState?.();
   if(gait?.moving&&Number.isFinite(gait.phase)){
    const beat=gait.phase<.5?0:1;if(lastStepBeat!==null&&beat!==lastStepBeat)cue('footstep');lastStepBeat=beat
   }else lastStepBeat=null
   if(travelReady)arrivalLinger=Math.max(0,arrivalLinger-dt)
  }
  if(noticeLeft>0){noticeLeft-=dt;if(noticeLeft<=0&&$('notice'))$('notice').hidden=true}
  if(settings.timed&&E.timing(ep,state)){
   const moved=E.tick(ep,state,dt,true);lastSave+=dt
   if(moved){save();const h=state.history.at(-1);renderNode(h);lastTime=null}
   else{updateTimer();if(lastSave>.5){save();lastSave=0}}
  }
 }
 window.requestAnimationFrame(tick)
}
menu();window.requestAnimationFrame(tick)
})()
