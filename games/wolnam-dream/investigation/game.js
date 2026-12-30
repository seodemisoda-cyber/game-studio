(() => {
  'use strict'
  const {cases,chapters,sources,epilogue,endings,readingGuide,events,story}=window.WOLNAM_ARCHIVE
  const L=window.WolnamLogic, W=window.WolnamWalk, E=window.WolnamEvents, F=window.WolnamField, A=window.WolnamActors, C=window.WolnamContinuity, G=window.WolnamGait, D=window.WolnamDecision
  const app=document.getElementById('app'),dialog=document.getElementById('overlay'),inner=document.getElementById('dialog-inner')
  const ASSET=name=>window.WOLNAM_ASSETS?.[name]||(['npc-natural.webp','historical-cast.webp','hero-depth.webp','npc-motion.webp','hero-step-v12.webp','hero-step-depth-v12.webp'].includes(name)?'assets/':'../web/assets/')+name
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
  const icon=(name)=>{
    const paths={lamp:'<path d="M9 3h6l2 3H7zM6 7h12l-2 12H8zM7 21h10M12 10c-4 4-3 6 0 6s4-2 0-6Z"/>',
      book:'<path d="M12 6C8 3 4 4 2 5v15c4-1 7-1 10 1 3-2 6-2 10-1V5c-2-1-6-2-10 1zm0 0v15"/>',
      arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',check:'<path d="m5 12 4 4L19 6"/>',
      close:'<path d="m6 6 12 12M18 6 6 18"/>',search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
      sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9c2 2 2 4 0 6m3-9c4 4 4 8 0 12"/>',
      mute:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
      back:'<path d="M20 12H5m6-6-6 6 6 6"/>',lock:'<rect x="5" y="11" width="14" height="11" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
      link:'<path d="M13 5h6v6M19 5l-9 9M10 5H5v14h14v-5"/>',
      heart:'<path d="M12 21 4 13C-2 7 5 0 12 7c7-7 14 0 8 6Z"/>',
      alert:'<path d="M12 3 2 21h20L12 3zm0 6v5m0 3v1"/>',
      pen:'<path d="m3 21 5-1L21 7l-4-4L4 16zM14 6l4 4"/>'}
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||paths.book)+'</svg>'
  }
  const storageKey='wolnam-archive.v1'
  let state,screen='menu',currentDialog='',selection=null,activeSlot=0,lastEval=null,readEvidence=null,storageOK=true
  let musicEnabled=true,conversation=null,fieldFeedback=null,finishDelay=null
  let heroAction=null,arrivalLeft=0,travel=null,callLeft=0
  const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches??false
  const audio=new Audio(ASSET('score.mp3'));audio.preload='none';audio.loop=true;audio.volume=.25
  try{const raw=JSON.parse(localStorage.getItem(storageKey));if(L.validate(cases,raw))state=raw;musicEnabled=localStorage.getItem('wolnam-archive.music')!=='off'}catch{}
  if(!state)state=L.empty(cases)
  const emptySide=()=>cases.map(()=>[])
  function upgradeState(){
    if(!E.validate(events,state.events,state.index))state.events=E.create(events)
    if(!Array.isArray(state.sideVisited)||state.sideVisited.length!==cases.length||state.sideVisited.some((row,i)=>!Array.isArray(row)||new Set(row).size!==row.length||row.some(id=>!cases[i].ambient.some(a=>a.id===id))))state.sideVisited=emptySide()
    if(!Array.isArray(state.fieldTasks)||state.fieldTasks.length!==cases.length)state.fieldTasks=cases.map(()=>F.create())
    state.fieldTasks=state.fieldTasks.map((f,i)=>F.normalize(f,story[i].field))
    state.continuity=C.normalize(events,state.events,state.continuity,state.index)
  }
  upgradeState()
  let selectionCase=-1
  let motion=W.create(cases[state.index].hero,story[state.index].depth,story[state.index].perspective),motionCase=state.index,gait=G.create(cases[state.index].heroSize)
  const held=new Set(),pointerHeld=new Map()
  let suppressWalkClick=-1,lastTick=null,lastRenderedChapter=-1
  const pressed=(k,alt)=>held.has(k)||held.has(alt)||[...pointerHeld.values()].some(p=>p.key===k)
  const axis=()=>Number(pressed('arrowright','d'))-Number(pressed('arrowleft','a'))
  const depthAxis=()=>Number(pressed('arrowup','w'))-Number(pressed('arrowdown','s'))
  const releaseInputs=()=>{held.clear();pointerHeld.clear()}
  const allTargets=cases.map((c,i)=>[...c.evidence.map((e,j)=>({...e,name:j===0?story[i].person:j===2?'이상재 선생':e.name,depth:e.kind==='object'?story[i].depth-1:W.clampDepth(e.bottom-c.floor,story[i].depth),cast:j===0?i:j===2?story[i].leeFrame:null})),...c.ambient.map(a=>({...a,kind:'resident',depth:W.clampDepth(a.bottom-c.floor,story[i].depth)}))])
  let residents=A.create(cases[state.index],story[state.index]),castFlips=[1,1,1]
  const eventSites=story.map(s=>({x:64,depth:s.depth*.48}))
  const field=()=>state.fieldTasks[state.index]
  const currentStory=()=>story[state.index]
  const fieldDef=()=>currentStory().field
  const fieldActive=()=>!state.results[state.index]&&eventPhase()==='pending'&&field().started&&!F.complete(field())
  const fieldTargets=()=>F.targets(fieldDef(),field(),currentStory().depth,reducedMotion)
  const routeActive=()=>D.active(events[state.index],state.events.chapters[state.index],field(),state.results[state.index])
  const routeTargets=()=>D.targets(events[state.index],currentStory().depth)
  const visibleField=()=>fieldActive()||(field().started&&F.complete(field())&&['pending','resolved'].includes(eventPhase())&&['blackout','threads'].includes(fieldDef().mode))
  const fieldInstruction=()=>F.instruction(fieldDef(),field())
  const fieldOffset=()=>allTargets[state.index].length
  const chapterCondition=()=>C.condition(events,state.events,state.continuity,state.index)
  const continuity=()=>currentStory().continuity
  const firstMission=()=>state.index===0&&state.found[0].length===0&&eventPhase()==='idle'
  const needsRepair=()=>!state.results[state.index]&&chapterCondition()==='fractured'
  const repairIndex=()=>current().evidence.length+continuity().resident
  const exitTarget=()=>({x:90,depth:currentStory().depth*.18,kind:'exit',name:state.index===cases.length-1?'꿈에서 깨어나기':'다음 기억으로'})
  const exitIndex=()=>allTargets[state.index].length
  function nearIndex(){
    const list=targets()
    if(state.results[state.index]&&W.isNear(motion,exitTarget()))return exitIndex()
    if(needsRepair()&&W.isNear(motion,list[repairIndex()]))return repairIndex()
    if(fieldActive()||routeActive()){const n=W.nearest(motion,list.slice(fieldOffset()));if(n>=0)return n+fieldOffset()}
    return W.nearest(motion,list)
  }
  const localTargets=()=>allTargets[state.index].map((e,i)=>e.kind==='resident'?{...e,x:residents[i-current().evidence.length].x,depth:residents[i-current().evidence.length].depth}:e)
  const targets=()=>[...localTargets(),...(state.results[state.index]?[exitTarget()]:eventPhase()==='deferred'?[{...eventSites[state.index],kind:'event',name:events[state.index].title}]:routeActive()?routeTargets():fieldActive()?fieldTargets():[])]
  const visitCount=()=>state.sideVisited[state.index].length
  const eventPhase=()=>state.events.chapters[state.index].phase
  function halt(){releaseInputs();W.stop(motion);G.reset(gait,motion);updateMotion()}
  function resetMotion(){motionCase=state.index;motion=W.create(current().hero,currentStory().depth,currentStory().perspective);residents=A.create(current(),currentStory());castFlips=[1,1,1];releaseInputs();fieldFeedback=null;finishDelay=null;heroAction=null;arrivalLeft=0;gait=G.create(current().heroSize);callLeft=0;travel=null}
  function moveTo(x,depth=motion.depth){if(screen==='play'&&!dialog.open&&!travel){releaseInputs();heroAction=null;W.go(motion,x,depth)}}
  function approach(i){
    if(screen!=='play'||dialog.open||travel||!targets()[i]||targets()[i].inactive)return
    releaseInputs();heroAction=null
    if(W.approach(motion,targets(),i)){updateMotion();inspect(i)}
  }
  function talk(){
    if(screen!=='play'||dialog.open||travel)return
    const i=nearIndex()
    if(i>=0)approach(i)
  }
  function applyPose(actor,spr,pose){
    if(!actor||!spr)return
    const pos=A.position(pose)
    actor.style.setProperty('--facing',pose.flip)
    actor.style.setProperty('--actor-width',pose.width??A.width(pose.atlas))
    spr.style.setProperty('--pose-image','var(--'+pose.atlas+')')
    spr.style.setProperty('--pose-grid',pose.uv?pose.uv.sizeX+'% '+pose.uv.sizeY+'%':(pose.cols*100)+'% '+(pose.rows*100)+'%')
    spr.style.setProperty('--pose-height',((pose.height??1)*100)+'%')
    spr.classList.toggle('mirror-legs',!!pose.mirrorLegs)
    spr.style.setProperty('--pose-dx',(pose.dx??0)+'%')
    spr.style.setProperty('--pose-dy',(pose.dy??0)+'%')
    spr.style.backgroundPosition=pos.x+'% '+pos.y+'%'
  }
  function updateResidents(){
    for(const r of residents){
      const el=document.getElementById('spot-'+r.index),spr=document.getElementById('resident-sprite-'+r.index)
      if(!el||!spr)continue
      el.style.setProperty('--x',r.x.toFixed(2)+'%')
      applyPose(el,spr,A.residentPose(r,reducedMotion))
      el.classList.toggle('walking',r.moving)
      const featured=r.index===repairIndex()
      const calling=featured&&fieldActive()&&callLeft>0
      const repair=featured&&needsRepair()
      el.classList.toggle('greeting',calling||r.greet>0&&r.near&&!fieldActive())
      el.classList.toggle('calling',calling)
      el.classList.toggle('repair-needed',repair)
      const bubble=document.getElementById('greeting-'+r.index)
      if(bubble){const text=calling?continuity().call:repair?continuity().help:featured&&['connected','repaired'].includes(chapterCondition())?continuity().thanks:currentStory().greetings[r.index-current().evidence.length];if(bubble.textContent!==text)bubble.textContent=text}
    }
    for(const i of [0,2]){
      const e=allTargets[state.index][i]
      castFlips[i]=A.castFlip(e.cast,e.x,motion.x,castFlips[i],W.isNear(motion,e))
      document.getElementById('spot-'+i)?.style.setProperty('--cast-flip',castFlips[i])
    }
  }
  function updateMotion(){
    if(screen!=='play')return
    const actor=document.getElementById('player-actor'),spr=document.getElementById('player-sprite')
    if(!actor||!spr)return
    actor.style.setProperty('--x',motion.x.toFixed(2)+'%')
    actor.style.setProperty('--facing',motion.facing)
    const projection=W.project(motion,current().floor,current().heroSize)
    actor.style.setProperty('--bottom',projection.bottom.toFixed(2)+'%')
    actor.style.setProperty('--size',projection.size.toFixed(2)+'%')
    actor.style.setProperty('--layer',projection.layer)
    actor.style.setProperty('--depth',Math.round(motion.depth))
    const action=fieldActive()&&field().scan?'read':heroAction?.type||(fieldActive()&&field().carrying!==null?'hold':null)
    applyPose(actor,spr,A.heroPose(motion,action,reducedMotion,gait))
    actor.classList.toggle('walking',motion.moving)
    updateResidents()
    const nearest=nearIndex()
    for(let i=0;i<targets().length;i++){
      document.getElementById('spot-'+i)?.classList.toggle('near',nearest===i)
    }
    const label=document.getElementById('walk-status'),interact=document.getElementById('interact')
    const near=targets()[nearest],status=near?near.name+(near.kind==='resident'?' · 가까이에서 대화':near.kind==='event'?' · 상황 다시 살펴보기':near.kind==='field'||near.kind==='exit'||near.kind==='decision'?' · E 또는 클릭':' · 대화·조사'):motion.pending!==null?'가까이 다가가는 중…':'방향키 또는 바닥을 눌러 자유 탐험'
    if(label&&label.textContent!==status)label.textContent=status
    if(fieldActive())updateFieldVisuals()
    if(interact){
      const text=nearest<0?'가까이 가서 대화·조사':'E · '+near.name
      interact.disabled=nearest<0
      if(interact.textContent!==text)interact.textContent=text
    }
  }
  function updateFieldVisuals(){
    const stage=document.getElementById('world-scene')
    if(stage){
      stage.style.setProperty('--hero-x',motion.x+'%')
      stage.style.setProperty('--hero-y',(100-current().floor-motion.depth-current().heroSize*.22*W.scale(motion.depth,motion.maxDepth,motion.perspective))+'%')
      stage.style.setProperty('--lamps',field().items.length)
    }
    for(const e of fieldTargets()){
      const el=document.getElementById('spot-'+(fieldOffset()+e.item))
      if(!el||!e.show)continue
      if(e.moving){
        el.style.setProperty('--x',e.x.toFixed(2)+'%')
        el.style.setProperty('--bottom',(current().floor+e.depth).toFixed(2)+'%')
        el.style.setProperty('--layer',W.layer(current().floor+e.depth))
        el.style.setProperty('--size',(13*W.scale(e.depth,currentStory().depth,currentStory().perspective)).toFixed(2)+'%')
      }
      if(fieldDef().mode==='ink'){
        const visible=Math.abs(motion.x-e.x)<15&&Math.abs(motion.depth-e.depth)<6
        el.classList.toggle('revealed',visible)
        const scanning=field().scan?.item===e.item
        el.classList.toggle('scanning',scanning)
        el.style.setProperty('--scan',scanning?F.ratio(field()):0)
      }
    }
    const meter=document.getElementById('rush-meter')
    if(meter)meter.style.setProperty('--rush',Math.max(0,1-field().elapsed/fieldDef().pace))
    const scan=document.getElementById('scan-meter')
    if(scan){scan.style.setProperty('--scan',F.ratio(field()));scan.classList.toggle('active',!!field().scan)}
    const mission=document.getElementById('field-directive')
    if(mission&&mission.textContent!==fieldInstruction())mission.textContent=fieldInstruction()
  }
  function tick(time){
    const dt=lastTick===null?0:Math.max(0,Math.min(.10,(time-lastTick)/1000))
    lastTick=time
    if(travel){
      if(!document.hidden){travel.left-=dt;if(travel.left<=0)finishTravel()}
      window.requestAnimationFrame(tick);return
    }
    if(screen==='play'&&!dialog.open&&!document.hidden){
      const before=motion.distance,ax=axis(),dz=depthAxis()
      if(heroAction){heroAction.left-=dt;if(heroAction.left<=0||ax||dz||motion.target!==null)heroAction=null}
      if(callLeft>0)callLeft=Math.max(0,callLeft-dt)
      const attention=fieldActive()?fieldTargets().find(e=>!e.inactive):null
      A.tick(residents,dt,motion,{focus:motion.pending,urgent:fieldActive(),attention,settle:chapterCondition()==='connected'||chapterCondition()==='repaired',reduced:reducedMotion})
      let pursuing=null
      if(fieldActive()){
        F.clock(field(),dt)
        // Auto-approach follows the actual moving paper rather than its old spot.
        const p=motion.pending
        if(!ax&&!dz&&p!==null){
          const target=targets()[p]
          if(target?.kind==='field'&&target.moving&&!target.inactive){motion.target=target.x;motion.targetDepth=target.depth;pursuing=p}
        }
      }
      let arrival=W.step(motion,dt,ax,dz)
      if(pursuing!==null&&W.isNear(motion,targets()[pursuing])){arrival=pursuing;W.stop(motion)}
      if(arrival!==null){
        const target=targets()[arrival]
        if(target&&!target.inactive&&W.isNear(motion,target)){W.face(motion,target.x-motion.x,(target.depth??0)-motion.depth);inspect(arrival)}
      }
      if(fieldActive()&&!dialog.open&&field().scan){
        const e=fieldTargets()[field().scan.item]
        const outcome=F.stepScan(fieldDef(),field(),dt,!motion.moving&&W.isNear(motion,e))
        if(outcome&&outcome.type!=='cancel')fieldOutcome(outcome)
        else if(outcome){feedback('움직였어요. 다시 멈춰 복원해 보세요.',1.5);save()}
      }
      const footContacts=G.advance(gait,motion)
      updateMotion()
      if(footContacts>0)cue('footstep')
      if(arrivalLeft>0){arrivalLeft-=dt;if(arrivalLeft<=0)document.getElementById('arrival-caption')?.classList.add('faded')}
      if(fieldFeedback){fieldFeedback.left-=dt;if(fieldFeedback.left<=0){fieldFeedback=null;document.getElementById('field-feedback')?.classList.add('faded')}}
      if(finishDelay!==null&&eventPhase()==='pending'&&F.complete(field())&&!dialog.open){
        finishDelay-=dt
        if(finishDelay<=0){finishDelay=null;showEventChoices(events[state.index])}
      }
      if(!dialog.open&&!state.results[state.index]&&dt>0)maybeEvent(dt,motion.distance-before)
    }
    window.requestAnimationFrame(tick)
  }
  const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify(state));storageOK=true}catch{storageOK=false}}
  let fxAudio=null
  function initFx(){if(!musicEnabled)return;try{const C=window.AudioContext||window.webkitAudioContext;if(C){fxAudio??=new C();fxAudio.resume().catch(()=>{})}}catch{}}
  // Short aperiodic noise cues only: rustle, soft click, air release. No music.
  function cue(type){
    if(!musicEnabled||!fxAudio||fxAudio.state!=='running')return
    try{
      const ctx=fxAudio,now=ctx.currentTime
      const palette={
        wind:[.8,580,.105,'sweep'],blackout:[.38,170,.085,'drop'],rain:[.64,2600,.07,'rain'],
        ink:[.44,1800,.07,'scratch'],threads:[.36,800,.065,'sweep'],
        footstep:[.075,420,.027,'drop'],catch:[.16,2100,.065,'scratch'],carry:[.16,1600,.06,'scratch'],
        light:[.26,1000,.065,'sweep'],deliver:[.17,650,.066,'drop'],restore:[.28,1900,.065,'sweep'],
        relay:[.20,1300,.06,'sweep'],start:[.30,650,.07,'drop'],loss:[.52,240,.065,'drop'],
        success:[.52,1350,.08,'sweep'],travel:[.85,760,.09,'sweep']}
      const [duration,hz,level,shape]=palette[type]||[.10,1050,.06,'drop']
      const frames=Math.max(1,Math.floor(ctx.sampleRate*duration)),buffer=ctx.createBuffer(1,frames,ctx.sampleRate),samples=buffer.getChannelData(0)
      for(let i=0;i<frames;i++){
        const t=i/frames,env=shape==='sweep'?Math.sin(Math.PI*t):shape==='rain'?Math.sin(Math.PI*t)*(.25+.75*Math.pow(Math.random(),5)):shape==='scratch'?Math.sin(Math.PI*t)*(.55+.45*Math.sin(t*39)):Math.sin(Math.PI*t)*Math.exp(-3*t)
        samples[i]=(Math.random()*2-1)*env
      }
      const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
      filter.type=shape==='rain'||shape==='scratch'?'bandpass':'lowpass';filter.frequency.setValueAtTime(hz,now)
      if(shape==='sweep')filter.frequency.exponentialRampToValueAtTime(hz*2.1,now+duration*.7)
      gain.gain.setValueAtTime(level,now);gain.gain.exponentialRampToValueAtTime(.001,now+duration)
      src.buffer=buffer;src.connect(filter);filter.connect(gain);gain.connect(ctx.destination);src.start(now)
    }catch{}
  }
  function sound(){if(musicEnabled&&screen!=='menu'){audio.play().catch(()=>{});initFx()}}
  function toggleSound(){musicEnabled=!musicEnabled;try{localStorage.setItem('wolnam-archive.music',musicEnabled?'on':'off')}catch{};if(musicEnabled)sound();else audio.pause();render()}
  const current=()=>cases[state.index]
  const historic=()=>chapters[state.index]
  const progress=()=>{const pr=L.summary(state),es=E.summary(events,state.events),cs=C.summary(events,state.events,state.continuity);return {...pr,...cs,light:Math.max(.06,Math.min(.97,pr.light+es.light+cs.light)),trust:es.trust+cs.trust,encounters:es.done}}
  function maybeEvent(dt=0,distance=0,force=false){
    if(screen!=='play'||dialog.open||state.results[state.index])return false
    const ev=force?E.force(events,state.events,state.index):E.step(events,state.events,state.index,{active:!document.hidden,dt:Math.min(.1,dt),distance,found:count()})
    if(ev){callLeft=3.4;save();render();cue(fieldDef().mode);showEvent(ev);return true}
    return false
  }
  const found=id=>state.found[state.index].includes(id)
  const count=()=>state.found[state.index].length
  const bg=i=>ASSET('bg-'+String(i+1).padStart(2,'0')+'.webp')
  const url=v=>"url('"+v+"')"
  const bgPaint=i=>'var(--chapter-bg-'+i+')'
  cases.forEach((_,i)=>document.documentElement.style.setProperty('--chapter-bg-'+i,url(bg(i))))
  document.documentElement.style.setProperty('--npc',url(ASSET('npc-natural.webp')))
  document.documentElement.style.setProperty('--cast',url(ASSET('historical-cast.webp')))
  document.documentElement.style.setProperty('--hero',url(ASSET('player-atlas.webp')))
  document.documentElement.style.setProperty('--hero-depth',url(ASSET('hero-depth.webp')))
  document.documentElement.style.setProperty('--hero-step-v12',url(ASSET('hero-step-v12.webp')))
  document.documentElement.style.setProperty('--hero-step-depth-v12',url(ASSET('hero-step-depth-v12.webp')))
  document.documentElement.style.setProperty('--npc-motion',url(ASSET('npc-motion.webp')))
  document.documentElement.style.setProperty('--props',url(ASSET('ui-atlas.webp')))
  const button=(name,text,cls='secondary',extra='')=>'<button class="'+cls+'" data-action="'+name+'" '+extra+'>'+text+'</button>'
  const refs=ids=>ids?.length?'<details class="sources"><summary>역사 자료의 출처</summary>'+ids.map(id=>sources.find(s=>s.id===id)).filter(Boolean).map(s=>'<a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer"><span>'+esc(s.publisher)+' · '+esc(s.title)+'</span>'+icon('link')+'</a>').join('')+'</details>':''
  const spritePos=(frame,cols)=>`background-position:${(frame%cols)*100/(cols-1)}% ${frame>=cols?100:0}%`
  const sprite=(kind,frame)=>'<span class="sprite '+(kind==='object'?'prop':kind==='cast'?'cast':kind==='hero'?'hero-sprite':'npc')+'" style="'+spritePos(frame,kind==='object'?3:4)+'" aria-hidden="true"></span>'
  function header(){
    const pr=progress()
    return '<header class="topbar"><button data-action="home" class="brand"><span class="emblem">'+icon('lamp')+'</span><span><strong>월남의 꿈</strong><small>기억의 등불</small></span></button><div class="top-actions">'+
      '<div class="meter" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.round(pr.light*100)+'" aria-label="기억의 빛">'+icon('lamp')+'<span>기억의 빛<b><i style="width:'+Math.round(pr.light*100)+'%"></i></b></span></div>'+
      '<div class="trust-meter" title="꿈속 사람들과 쌓은 신뢰">'+icon('heart')+'<span>신뢰 <b>'+pr.trust+'</b></span></div><button class="icon-button" data-action="journal" aria-label="기록 수첩" title="기록 수첩">'+icon('book')+'</button><button class="icon-button" data-action="sound" aria-label="'+(musicEnabled?'음악 끄기':'음악 켜기')+'" title="'+(musicEnabled?'음악 끄기':'음악 켜기')+'">'+icon(musicEnabled?'sound':'mute')+'</button></div></header>'
  }
  function timeline(){
    return '<nav class="journey" aria-label="여정의 다섯 기록">'+cases.map((c,i)=>{
      const result=state.results[i]
      return '<button class="chapter '+(i===state.index?'current':'')+(result?.restored?' restored':result?' incomplete':'')+'" data-action="timeline" data-index="'+i+'" '+(i>state.index?'disabled':'')+' aria-label="'+chapters[i].year+'년 '+esc(c.mission)+'"><span class="chapter-dot">'+(result?.restored?icon('check'):result?'·':String(i+1).padStart(2,'0'))+'</span><span><strong>'+chapters[i].year+'</strong><small>'+esc(c.mission)+'</small></span></button>'
    }).join('')+'</nav>'
  }
  function menu(){
    const has=progress().found>0||state.index>0||state.finished||state.results[0]!==null||state.sideVisited.some(r=>r.length)||progress().encounters>0||eventPhase()!=='idle'
    app.innerHTML='<main class="menu" style="--menu-bg:'+bgPaint(0)+';--portrait:'+url(ASSET('player-portrait.webp'))+'"><div class="menu-art"></div><div class="menu-content"><span class="seal">'+icon('lamp')+'<span>1898 — 1927</span></span><h1>월남의 꿈<span>기억의 등불</span></h1><p class="english">Log-인, He:story</p><p class="menu-intro">사라진 다섯 장의 역사 기록.<br>사람들을 만나고, 예기치 못한 순간에 선택하면서 기억의 등불을 밝혀 보세요.</p><div class="menu-actions">'+(has?button('continue','이어하기 '+icon('arrow'),'primary'):button('start','여정 시작 '+icon('arrow'),'primary'))+(has?button('new','새 여정','quiet'):'')+'</div><button class="text-button" data-action="guide">'+icon('book')+' 게임 방법 · 역사와 창작</button></div><div class="menu-bottom"><span>2027 · 월남 이상재 서거 100주기</span><span>역사 탐험 어드벤처</span></div></main>'
  }
  function atmosphere(i){
    // Lightweight CSS-only particles, fixed pseudo-random arrangement, no asset download.
    const outdoor=i===0||i===2
    return '<div class="world-fx '+(outdoor?'outdoor':'indoor')+'" aria-hidden="true">'+Array.from({length:13},(_,j)=>'<i style="--px:'+((j*37+13)%99)+'%;--py:'+((j*23+7)%90)+'%;--delay:-'+(j*.71).toFixed(2)+'s;--dur:'+(7+j%5*1.6)+'s;--sz:'+(2+j%4)+'px"></i>').join('')+'</div>'
  }
  function fieldVisual(e){
    if(!e.show)return ''
    const c=current(),mode=fieldDef().mode,idx=fieldOffset()+e.item,active=!e.inactive
    const css='--x:'+e.x+'%;--bottom:'+(c.floor+e.depth)+'%;--layer:'+W.layer(c.floor+e.depth)+';--size:'+(13*W.scale(e.depth,currentStory().depth,currentStory().perspective))+'%;'
    const display=e.display
    let art=sprite('object',e.frame)
    if(mode==='wind')art='<span class="wind-sheet" aria-hidden="true"></span>'
    if(mode==='blackout')art=sprite('object',e.frame)+'<span class="lamp-light-halo" aria-hidden="true"></span>'
    if(mode==='rain'&&e.item===3)art='<span class="shelter-symbol">'+icon('book')+'</span>'
    if(mode==='ink')art='<span class="ink-sheet" aria-hidden="true"><i></i></span><span class="scan-ring"></span>'
    if(mode==='threads')art='<span class="thread-knot">'+icon('link')+'</span>'
    const label=display==='done'?'완료':display==='locked'?(mode==='blackout'?'다음 등잔':mode==='threads'?'기다리는 마음':'다음 기록'):display==='shelter-idle'?'마른 곳':e.name
    const tag=active?'button':'span'
    return '<'+tag+' id="spot-'+idx+'" class="field-item mode-'+mode+' '+display+'" '+(active?'data-action="inspect" data-index="'+idx+'" aria-label="'+esc(e.name)+'"':'aria-hidden="true"')+' style="'+css+'"><span class="field-glow"></span>'+art+'<span class="field-dot"></span><span class="field-label">'+esc(label)+'</span></'+tag+'>'
  }
  function routeVisual(e){
    const idx=fieldOffset()+e.item
    return '<button id="spot-'+idx+'" class="decision-place '+(e.risk?'decision-risk':'')+'" style="--x:'+e.x+'%;--bottom:'+(current().floor+e.depth)+'%" data-action="inspect" data-index="'+idx+'" aria-label="'+esc(e.label)+'" title="'+esc(e.label)+'"><span class="decision-glow" aria-hidden="true"></span><span class="decision-symbol">'+icon(e.icon)+'</span><span class="decision-label">'+esc(e.name)+'</span></button>'
  }
  function fieldDecor(){
    if(!visibleField())return ''
    if(fieldDef().mode==='blackout')return '<div class="field-darkness" aria-hidden="true"></div>'
    if(fieldDef().mode==='threads')return '<div class="thread-path '+(field().items.length>0?'first':'')+' '+(field().items.length>1?'second':'')+'" aria-hidden="true"><i></i><b></b></div>'
    return ''
  }
  function scene(){
    const c=current(),h=historic(),pr=progress(),ev=events[state.index],phase=eventPhase()
    const art=(a,i)=>{
      const r=residents[i],pose=A.residentPose(r,reducedMotion),pos=A.position(pose)
      return '<button id="spot-'+r.index+'" class="ambient background-person resident'+(state.sideVisited[state.index].includes(a.id)?' visited':'')+(needsRepair()&&r.index===repairIndex()?' repair-needed':'')+'" style="--x:'+r.x+'%;--bottom:'+a.bottom+'%;--layer:'+W.layer(a.bottom)+';--size:'+a.size+'%;--actor-width:'+A.width(pose.atlas)+';--facing:'+pose.flip+';" data-action="inspect" data-index="'+r.index+'" aria-label="'+esc(a.name)+' 대화"><span class="contact"></span><span id="resident-sprite-'+r.index+'" class="sprite npc live-sprite" aria-hidden="true" style="--pose-image:var(--'+pose.atlas+');--pose-grid:'+pose.cols*100+'% '+pose.rows*100+'%;background-position:'+pos.x+'% '+pos.y+'%"></span><span class="resident-name">'+esc(a.name)+' · 대화</span><span class="repair-marker" aria-hidden="true">'+icon('heart')+'</span><span class="greeting-bubble" id="greeting-'+r.index+'">'+esc(currentStory().greetings[i])+'</span></button>'
    }
    const pp=W.project(motion,c.floor,c.heroSize)
    const actor='<span id="player-actor" class="ambient hero" style="--x:'+motion.x+'%;--bottom:'+pp.bottom+'%;--size:'+pp.size+'%;--layer:'+pp.layer+';--facing:'+motion.facing+';"><span class="contact"></span><span id="player-sprite" class="sprite hero-sprite live-sprite" aria-hidden="true"></span>'+(fieldActive()&&field().carrying!==null?'<span class="carried-sheet" title="옮기는 기록">'+icon('book')+'</span>':'')+'<span class="player-indicator" aria-label="주인공"></span></span>'
    const points=allTargets[state.index].slice(0,3).map((e,i)=>'<button id="spot-'+i+'" class="hotspot '+(e.kind==='object'?'object':'person')+(found(e.id)?' collected':'')+(firstMission()&&i===0?' first-target':'')+'" style="--x:'+e.x+'%;--bottom:'+e.bottom+'%;--layer:'+W.layer(e.bottom)+';--size:'+e.size+'%;" data-action="inspect" data-index="'+i+'" aria-label="'+esc(e.name)+(found(e.id)?' 다시 대화':' 대화·조사')+'"><span class="contact"></span>'+sprite(e.cast!==null?'cast':e.kind,e.cast??e.frame)+'<span class="hotspot-name"><b>'+ (found(e.id)?icon('check'):e.kind==='person'?'…':icon('search'))+'</b>'+esc(e.name)+'</span>'+(firstMission()&&i===0?'<span class="starter-beacon">첫 만남</span>':'')+'</button>').join('')
    const items=routeActive()?routeTargets().map(routeVisual).join(''):visibleField()?fieldTargets().map(fieldVisual).join(''):''
    const effect=phase==='pending'&&!F.complete(field())?ev.effect:''
    const site=eventSites[state.index]
    const pin=!state.results[state.index]&&phase==='deferred'?'<button id="spot-'+allTargets[state.index].length+'" class="event-pin" style="--pin-x:'+site.x+'%;--pin-y:'+(c.floor+site.depth)+'%" data-action="inspect" data-index="'+allTargets[state.index].length+'" aria-label="'+esc(ev.title)+' 상황 다시 살펴보기">'+icon('alert')+'<span>'+esc(ev.title)+'</span></button>':''
    const exit=state.results[state.index]?'<button id="spot-'+exitIndex()+'" data-action="inspect" data-index="'+exitIndex()+'" class="memory-exit" style="--x:'+exitTarget().x+'%;--bottom:'+(c.floor+exitTarget().depth)+'%;--layer:'+W.layer(c.floor+exitTarget().depth)+'" aria-label="'+esc(exitTarget().name)+'"><span class="exit-light"></span><span class="exit-icon">'+icon('arrow')+'</span><span>'+esc(exitTarget().name)+'</span></button>':''
    const travelView=travel?'<div class="memory-crossing" role="status"><div class="crossing-light">'+icon('lamp')+'</div><small>'+esc(h.year)+'년</small><h2>'+esc(travel.to===null?'꿈에서 깨어나는 길':chapters[travel.to].year+'년 · '+chapters[travel.to].location)+'</h2><p>'+esc(continuity().carry)+'</p>'+button('travel-skip','계속 '+icon('arrow'),'crossing-skip')+'</div>':''
    const entering=lastRenderedChapter!==state.index
    lastRenderedChapter=state.index
    if(entering)arrivalLeft=4.8
    const intro=arrivalLeft>0?'<div id="arrival-caption" class="chapter-arrival" aria-live="polite"><span>'+h.year+'년 · '+esc(h.location)+'</span><strong>'+esc(currentStory().arrival)+'</strong></div>':''
    const eventFx=phase==='pending'?(effect?'<div class="encounter-effects '+esc(effect)+'" aria-hidden="true">'+Array.from({length:10},(_,i)=>'<i style="--p:'+((i*17+9)%97)+'%;--q:'+((i*29+5)%94)+'%;--d:-'+(i*.49).toFixed(2)+'s"></i>').join('')+'</div>':'')+'<div class="event-notice '+(fieldActive()?'active-field':'')+'">'+icon(F.complete(field())?'check':'alert')+' '+(fieldActive()?'<span>'+esc(fieldDef().name)+'</span><b>'+field().items.length+' / 3</b><span id="rush-meter" class="rush-meter" aria-label="빠른 해결 보너스" title="빠른 해결 보너스 · 시간 제한 아님" style="--rush:'+Math.max(0,1-field().elapsed/fieldDef().pace)+'"><i></i></span>':routeActive()?'종이 3/3 · 목소리를 전할 곳 선택':F.complete(field())?'현장 임무 완료':esc(ev.notice))+'</div>':''
    const feed='<div id="field-feedback" class="field-feedback '+(fieldFeedback?'':'faded')+'" aria-live="polite">'+esc(fieldFeedback?.text||'')+'</div>'
    const scan=fieldActive()&&fieldDef().mode==='ink'?'<div id="scan-meter" class="scan-meter '+(field().scan?'active':'')+'" style="--scan:'+F.ratio(field())+'"><span>글자 복원 중</span><i></i></div>':''
    return '<section class="scene-shell"><div class="scene-title"><div><p>'+h.year+'년 · '+esc(h.location)+'</p><h1>'+esc(c.mission)+'</h1></div><span class="scene-count">'+count()+' / '+c.evidence.length+' 조사</span></div>'+
      '<div id="world-scene" class="scene '+(entering?'scene-enter ':'')+(effect?'event-active':'')+(visibleField()?' field-mode-'+fieldDef().mode:'')+(F.complete(field())?' field-fulfilled':'')+(chapterCondition()==='fractured'?' memory-fractured':'')+(finishDelay!==null?' field-celebrate':'')+'" data-chapter="'+state.index+'" style="--bg:'+bgPaint(state.index)+';--dark:'+(.56*(1-pr.light)).toFixed(2)+';--warm:'+(.10*pr.light).toFixed(2)+';--lamps:'+field().items.length+'"><div class="scene-bg"></div>'+
      c.ambient.map(art).join('')+points+actor+items+pin+exit+atmosphere(state.index)+'<div class="scene-tone"></div><div class="scene-grain"></div>'+eventFx+fieldDecor()+scan+feed+intro+travelView+'<div class="scene-caption"><span>기록자</span><span>'+icon('search')+' 주변 사람들과도 대화할 수 있어요</span></div></div>'+
      '<div class="walk-controls"><div class="walk-directions">'+button('walk-left','←','walk-button','aria-label="왼쪽으로 걷기"')+button('walk-up','↑','walk-button','aria-label="안쪽으로 걷기"')+button('walk-down','↓','walk-button','aria-label="앞쪽으로 걷기"')+button('walk-right','→','walk-button','aria-label="오른쪽으로 걷기"')+'</div><span id="walk-status" aria-live="off">방향키 또는 바닥을 눌러 이동</span>'+button('interact','가까이 가서 조사','walk-interact','id="interact" disabled')+'</div>'+
      '<div class="mission"><div class="mission-icon">'+icon('pen')+'</div><div><small>'+(firstMission()?'첫 임무':'현재 임무')+'</small><h2 id="field-directive">'+esc(firstMission()?'서재필 선생에게 다가가 이야기하기':routeActive()?D.instruction:fieldActive()?fieldInstruction():state.results[state.index]?'빛이 이어지는 쪽으로 걸어가자.':needsRepair()?continuity().help:currentStory().hint)+'</h2>'+(firstMission()?'<p>방향키로 걸어가거나 인물을 클릭해 보세요.</p>':'')+'</div>'+(firstMission()?button('inspect','만나러 가기 '+icon('arrow'),'primary','data-index="0"'):routeActive()?button('route-list','선택지 보기','secondary'):button(state.results[state.index]?'advance':'advance-story',state.results[state.index]?'다음 기억 '+icon('arrow'):'기억을 잇기 '+icon('arrow'),'primary',count()!==c.evidence.length||eventPhase()==='pending'?'disabled':''))+'</div></section>'
  }
  function notebook(){
    const c=current(),pr=progress(),ev=events[state.index],phase=eventPhase()
    const encounter=state.results[state.index]&&phase==='deferred'?'<div class="encounter-card"><small>현장 이야기 · 미완성</small><strong>'+esc(ev.title)+'</strong></div>':phase==='idle'?'<div class="encounter-card waiting"><small>현장 이야기</small><p>자유롭게 탐험해 보세요.</p></div>':phase==='resolved'?(needsRepair()?'<div class="encounter-card urgent"><small>아직 남은 이야기</small><strong>'+esc(continuity().help)+'</strong>'+button('repair-return','사람을 찾아가기 '+icon('arrow'),'small-event')+'</div>':'<div class="encounter-card resolved"><small>현장 이야기 · '+(chapterCondition()==='repaired'?'화해':chapterCondition()==='fractured'?'미완성':'완료')+'</small><strong>'+esc(ev.title)+'</strong></div>'):'<div class="encounter-card urgent"><small>현장 이야기</small><strong>'+esc(ev.title)+'</strong><p>'+esc(ev.status)+'</p>'+(routeActive()?'<p>모은 종이를 전할 장소를 정해요.</p>'+button('field-pause','잠시 쉬기','small-event'):fieldActive()?'<p>'+esc(fieldInstruction())+' · '+field().items.length+' / 3</p>'+button('field-pause','잠시 쉬기','small-event'):button('event-resume','상황 살펴보기 '+icon('arrow'),'small-event'))+'</div>'
    return '<aside class="notebook"><div class="notebook-heading">'+icon('book')+'<div><h2>기록 수첩</h2><span>찾은 단서 '+count()+' / '+c.evidence.length+'</span></div></div><div class="evidence-list">'+c.evidence.map((e,i)=>'<button data-action="inspect" data-index="'+i+'" class="evidence-card '+(found(e.id)?'known':'unknown')+'"><span class="evidence-number">'+(found(e.id)?icon('check'):String(i+1).padStart(2,'0'))+'</span><span><strong>'+esc(found(e.id)?e.title:allTargets[state.index][i].name)+'</strong><small>'+esc(found(e.id)?'기록됨':'가까이 가서 만나기')+'</small></span>'+icon(found(e.id)?'book':'search')+'</button>').join('')+'</div><div class="resident-progress">'+icon('heart')+' 주변 인물 대화 <b>'+visitCount()+' / '+c.ambient.length+'</b></div>'+encounter+'<div class="notebook-foot"><span>복원한 기록 <b>'+pr.restored+' / '+cases.length+'</b></span><div class="record-marks">'+cases.map((_,i)=>'<i class="'+(state.results[i]?.restored?'done':state.results[i]?'partial':'')+'"></i>').join('')+'</div><button class="text-button" data-action="journal">전체 역사 기록 '+icon('arrow')+'</button></div></aside>'
  }
  function play(){
    if(motionCase!==state.index)resetMotion()
    app.innerHTML='<main class="game">'+header()+timeline()+'<div class="workspace">'+scene()+notebook()+'</div><div class="game-footer"><span>방향키 / WASD: 자유 탐험　·　E: 대화·조사　·　1–3: 단서에게 이동　·　Esc: 닫기</span><span>'+ (storageOK?'자동 저장':'현재 창에서만 저장')+'</span></div></main>'
    updateMotion()
  }
  function ending(){
    const pr=progress(),hope=pr.hope,copy=hope?endings.hope:endings.retry
    const ribbon='<div class="memory-ribbon" aria-label="지나온 다섯 시대">'+chapters.map((h,i)=>'<button data-action="timeline" data-index="'+i+'" class="memory-card '+(state.results[i]?.restored?'lit':'dim')+'" style="--memory-art:'+bgPaint(i)+'"><span>'+icon(state.results[i]?.restored?'lamp':'book')+'</span><strong>'+esc(h.year)+'</strong></button>').join('')+'</div>'
    app.innerHTML='<main class="final '+(hope?'hope':'retry')+'" style="--menu-bg:'+bgPaint(4)+';--portrait:'+url(ASSET('lee-portrait.webp'))+'"><div class="final-art"></div><div class="final-content"><span class="seal">'+icon('lamp')+'<span>여정의 끝</span></span><h1>'+esc(hope?'기억의 등불을 잇다':'아직 어두운 기록실')+'</h1><p>'+esc(copy.text)+'</p><div class="final-stats"><strong>'+pr.restored+' / '+cases.length+'</strong><span>완전하게 복원한 기록</span></div>'+ribbon+'<div class="final-encounters">'+icon('heart')+'<span>함께 결정한 순간 '+pr.encounters+' / '+events.length+' · 신뢰 '+pr.trust+(pr.repaired?' · 다시 이은 기억 '+pr.repaired:'')+'<br>'+esc(pr.trust>=6?'당신을 기억하는 사람들의 마음이 등불에 함께 담겼습니다.':'당신이 선택한 순간들이 기억의 등불에 담겼습니다.')+'</span></div><div class="final-history"><h2>실제 역사 · '+esc(epilogue.title)+'</h2><p>'+esc(epilogue.text)+' 한국은 1945년 8월 15일 광복을 맞았다. 꿈속의 결과는 실제 역사를 바꾸지 않는다.</p>'+refs(epilogue.sourceIds)+'</div><div class="menu-actions">'+button('journal','기록 수첩 '+icon('book'),'primary')+button('new','다시 탐험','quiet')+button('home','처음 화면','quiet')+'</div></div></main>'
  }
  function render(){if(screen==='menu')menu();else if(screen==='ending')ending();else play()}
  function open(name,html,cls=''){
    halt()
    currentDialog=name
    dialog.className=cls
    inner.innerHTML='<button class="modal-close" data-action="close" aria-label="닫기">'+icon('close')+'</button>'+html
    if(!dialog.open)dialog.showModal()
    dialog.scrollTop=0
    inner.querySelector('#dialog-title')?.focus()
  }
  function close(){
    const was=currentDialog
    clearSpeaker();currentDialog='';if(dialog.open)dialog.close();if(was==='conversation')conversation=null
    if(was==='encounter'&&routeActive()){render();return}
    if(['encounter','field-intro'].includes(was)&&eventPhase()==='pending'){
      E.defer(state.events,state.index);save();render()
    }
  }
  function showEvent(ev){
    if(F.complete(field())){
      finishDelay=null
      if(routeActive()){if(dialog.open){currentDialog='';dialog.close()}feedback(D.instruction,3.5);render();return}
      return showEventChoices(ev)
    }
    if(field().started){if(dialog.open){currentDialog='';dialog.close()}render();return}
    markSpeaker('person',{});open('field-intro','<div class="story-intro"><span class="dialogue-kicker">'+icon('alert')+' '+esc(ev.title)+'</span><h2 id="dialog-title" tabindex="-1">'+esc(currentStory().person)+'</h2><p>'+esc(currentStory().field.cue)+'</p><small class="pace-note">빠른 해결 보너스 · 시간 제한 없음</small></div><footer>'+button('close','잠시 후','quiet')+button('field-start','지금 도울게! '+icon('arrow'),'primary')+'</footer>','story-dialog field-intro')
  }
  function showEventChoices(ev){
    const choices=ev.choices.map(c=>button('event-choice',esc(c.label)+icon('arrow'),'dialogue-choice','data-id="'+esc(c.id)+'"')).join('')
    markSpeaker('person',{});open('encounter','<div class="story-intro"><span class="dialogue-kicker">'+icon('check')+' '+esc(fieldDef().name)+' 3/3'+(field().pace===true?' · 빠른 해결!':'')+'</span><h2 id="dialog-title" tabindex="-1">'+esc(currentStory().person)+'</h2><p>'+esc(routeActive()?'걸어서 한 곳을 고르거나 여기서 결정해도 좋아.':currentStory().field.done)+'</p></div><div class="dialogue-choices consequence-choices">'+choices+'</div>','story-dialog choice-dialog')
  }
  function feedback(message,duration=2.6){
    fieldFeedback={text:message,left:duration}
    const el=document.getElementById('field-feedback')
    if(el){el.textContent=message;el.classList.toggle('faded',false)}
  }
  function startField(){
    if(eventPhase()!=='pending')return
    field().started=true;callLeft=3.2;currentDialog='';if(dialog.open)dialog.close();clearSpeaker()
    feedback(fieldInstruction(),4);save();render()
    document.getElementById('world-scene')?.classList.add('field-started')
    cue('start')
  }
  function collectField(e){
    if(!fieldActive()||e.inactive||!W.isNear(motion,e))return
    const outcome=F.act(fieldDef(),field(),e)
    if(outcome)fieldOutcome(outcome)
  }
  function fieldOutcome(outcome){
    if(['catch','light','carry','deliver','relay'].includes(outcome.type)){heroAction={type:'reach',left:.46}}
    else if(outcome.type==='restore')heroAction={type:'hold',left:.55}
    const text={catch:'잡았다!',light:'등잔에 불이 돌아왔어.',carry:'기록 획득! 마른 곳으로 옮기자.',deliver:'소중한 기록을 지켰어.',scan:'움직이지 말고 잠시 기다려.',restore:'글줄이 돌아왔어!',relay:['내 마음을 전해 줘.','그 마음, 나도 함께하겠어.','두 사람이 함께 빛을 이었어.'][outcome.item===2?1:outcome.item===1?2:0]}[outcome.type]
    if(text)feedback(text)
    if(F.complete(field())){
      feedback(routeActive()?D.instruction:'현장 임무 완료!',routeActive()?3.5:2.6);finishDelay=routeActive()?null:.95;W.stop(motion)
    }
    save();render()
    document.getElementById('world-scene')?.classList.add('field-pickup')
    cue(outcome.type)
  }
  function chooseEvent(id,target=null){
    if(currentDialog!=='encounter'&&!(routeActive()&&target?.kind==='decision'&&target.id===id&&W.isNear(motion,target)))return
    const choice=E.choose(events,state.events,state.index,id)
    if(!choice)return
    const ev=events[state.index]
    currentDialog='';clearSpeaker();save();render()
    startConversation([['person',choice.reply||choice.result],['lee',choice.risk?'아직 늦지 않았단다. 놓친 사람의 이야기를 다시 들어 보렴.':currentStory().bridge]],{type:'event-reaction',target:{},reward:choice})
    cue(choice.risk?'loss':'success')

  }
  function resumeEvent(){
    if(screen!=='play'||state.results[state.index])return
    const ev=E.resume(events,state.events,state.index)
    if(ev){save();render();showEvent(ev)}
  }
  function modalHead(kicker,title,detail=''){return '<div class="modal-head"><span>'+esc(kicker)+'</span><h2 id="dialog-title" tabindex="-1">'+esc(title)+'</h2>'+(detail?'<p>'+esc(detail)+'</p>':'')+'</div>'}
  function inspect(i){
    if(screen!=='play'||!targets()[i]||targets()[i].inactive)return
    const target=targets()[i]
    if(target.kind==='exit')return beginTravel()
    if(target.kind==='event')return resumeEvent()
    if(target.kind==='field')return collectField(target)
    if(target.kind==='decision')return chooseEvent(target.id,target)
    if(target.kind==='resident'){
      const j=allTargets[state.index].findIndex(e=>e.id===target.id)-current().evidence.length
      if(needsRepair()&&i===repairIndex())return startConversation(continuity().repair.map((line,n)=>[n===1?'hero':'resident',line]),{type:'repair',target})
      const text=eventPhase()==='resolved'?currentStory().after[j]:target.dialogue
      return startConversation([['resident',text],['hero','들려줘서 고마워요. 기억할게요.']],{type:'resident',target})
    }
    const e=current().evidence[i];readEvidence=e
    if(e.kind==='object')heroAction={type:'read',left:.5}
    const lead=currentStory().leadIns[i]
    const lines=found(e.id)?[[i===0?'person':i===2?'lee':'hero',i===1?'이미 수첩에 기록해 두었어. 다시 확인할 수 있겠네.':i===2?currentStory().bridge:'기록을 잘 간직해 주렴.']]:lead&&found(current().evidence[lead.after].id)?[['hero',lead.line],...currentStory().dialogues[i]]:currentStory().dialogues[i]
    return startConversation(lines,{type:'clue',target:e})
  }
  function startConversation(lines,completion){
    conversation={lines,step:0,completion}
    showConversation()
  }
  let speakingElement=null
  function clearSpeaker(){speakingElement?.classList.toggle('speaking',false);speakingElement=null}
  function markSpeaker(who,target){
    clearSpeaker()
    const i=who==='person'?0:who==='lee'?2:who==='resident'?allTargets[state.index].findIndex(e=>e.id===target.id):-1
    speakingElement=document.getElementById(i>=0?'spot-'+i:'player-actor')
    speakingElement?.classList.toggle('speaking',true)
    if(i>=0){
      const e=localTargets()[i]
      if(e)W.face(motion,e.x-motion.x,(e.depth??0)-motion.depth)
    }
  }
  function showConversation(){
    if(!conversation)return
    const [who,line]=conversation.lines[conversation.step]
    const cast=currentStory(),target=conversation.completion.target
    const name=who==='person'?cast.person:who==='lee'?'이상재':who==='resident'?target.name:'기록자'
    const resident=who==='resident'?residents.find(r=>r.index===allTargets[state.index].findIndex(e=>e.id===target.id)):null
    const residentPortrait=resident?.route?(()=>{const p=A.position({frame:resident.route.type==='scholar'?9:8,cols:4,rows:3});return '<span class="sprite motion-portrait" style="background-position:'+p.x+'% '+p.y+'%" aria-hidden="true"></span>'})():who==='resident'?sprite('person',target.frame):''
    const portrait=who==='person'?sprite('cast',state.index):who==='lee'?sprite('cast',cast.leeFrame):who==='resident'?residentPortrait:sprite('hero',0)
    const last=conversation.step===conversation.lines.length-1
    const reward=conversation.completion.reward
    const footerCopy=reward?icon('lamp')+' 기억 '+(reward.light>=0?'+':'')+Math.round(reward.light*100)+'% · 신뢰 '+(reward.trust>=0?'+':'')+reward.trust:(conversation.step+1)+' / '+conversation.lines.length
    markSpeaker(who,target)
    open('conversation','<div class="dialogue-line"><div class="dialogue-portrait">'+portrait+'</div><div class="dialogue-copy"><div class="dialogue-kicker">꿈속 재현 · 창작 대사</div><h2 id="dialog-title" tabindex="-1">'+esc(name)+'</h2><p>'+esc(line)+'</p></div></div><footer><span class="dialogue-progress">'+footerCopy+'</span>'+button('dialogue-next',last?'계속 '+icon('check'):'다음 '+icon('arrow'),'primary')+'</footer>','story-dialog')
  }
  function dialogueNext(){
    if(currentDialog!=='conversation'||!conversation)return
    if(++conversation.step<conversation.lines.length)return showConversation()
    const {type,target}=conversation.completion;conversation=null;clearSpeaker();currentDialog='';dialog.close()
    if(['resident','repair'].includes(type)&&!state.sideVisited[state.index].includes(target.id))state.sideVisited[state.index].push(target.id)
    if(type==='clue'){const first=firstMission();if(L.collect(cases,state,target.id)&&first){feedback('첫 임무 완료 · 기억을 찾았다!',3.8);cue('success')}}
    if(type==='repair'&&needsRepair()&&C.repair(events,state.events,state.continuity,state.index)){
      feedback(continuity().restored,4);cue('success')
    }
    save();render()
    if(type==='repair')document.getElementById('world-scene')?.classList.add('repair-restored')
    if(type==='farewell'){return result()}
    if(type==='clue')maybeEvent(0,0,count()===current().evidence.length&&eventPhase()==='idle')
  }
  function storyAdvance(skip=false){
    if(screen!=='play'||count()!==current().evidence.length)return
    if(state.results[state.index])return result()
    if(eventPhase()==='idle'&&maybeEvent(0,0,true))return
    if(eventPhase()==='pending')return
    if(needsRepair()&&!skip)return open('repair-prompt','<div class="story-intro"><h2 id="dialog-title" tabindex="-1">이상재</h2><p>아직 이어지지 않은 이야기가 있단다. 돌아가서 그 사람의 목소리를 들어 볼까?</p></div><footer>'+button('story-skip','미완성으로 떠나기','quiet')+button('repair-return','다시 이야기하기 '+icon('arrow'),'primary')+'</footer>','story-dialog')
    if(eventPhase()==='deferred'&&!skip)return open('skip-action','<div class="story-intro"><h2 id="dialog-title" tabindex="-1">기록자</h2><p>아직 지켜야 할 기억이 남아 있어. 돌아가서 도울까?</p></div><footer>'+button('story-skip','미완성으로 떠나기','quiet')+button('resume-story','돌아가 돕기 '+icon('arrow'),'primary')+'</footer>','story-dialog')
    const p=current().puzzle,correct=p.type==='schedule'?p.correct:p.slots.map(s=>s.correct)
    // Unfinished narrative yields an incomplete record, not an incorrect historical claim.
    if(skip&&(eventPhase()==='deferred'||needsRepair())){
      const wrong=p.type==='schedule'?p.rows.flatMap(r=>r.cells).find(c=>c.id!==p.correct).id:p.slots.map((_,i)=>correct[(i+1)%correct.length])
      L.finish(cases,state,wrong,true)
    }else L.finish(cases,state,correct,false)
    save();render();startConversation(currentStory().farewell.map((line,i)=>[i?'hero':'lee',line]),{type:'farewell',target:{}})
  }
  function prepare(){if(selectionCase!==state.index){selection=L.draft(current().puzzle);activeSlot=0;lastEval=null;selectionCase=state.index}}
  function puzzle(){
    if(screen!=='play'||count()!==current().evidence.length)return
    if(state.results[state.index])return result()
    if(needsRepair())return storyAdvance()
    prepare()
    const c=current(),p=c.puzzle
    let board=''
    if(p.type==='schedule'){
      board='<div class="schedule"><div class="schedule-label">시간표</div><div class="schedule-label">첫 수업</div><div class="schedule-label">다른 수업</div>'+p.rows.map(r=>'<div class="time-label">'+esc(r.label)+'</div>'+r.cells.map(cell=>'<button class="schedule-cell '+(selection===cell.id?'selected':'')+'" data-action="schedule" data-id="'+cell.id+'"><strong>'+esc(cell.text)+'</strong><small>'+esc(cell.sub)+'</small>'+(selection===cell.id?'<span class="selected-mark">'+icon('check')+' 신청</span>':'')+'</button>').join('')).join('')+'</div>'
    }else{
      board='<div class="slots '+esc(p.theme)+'">'+p.slots.map((sl,i)=>{
        const chosen=p.cards.find(x=>x.id===selection[i]),mark=lastEval?(lastEval.matches[i]?' correct':' incorrect'):''
        return '<button class="slot '+(activeSlot===i?' active':'')+mark+'" data-action="slot" data-index="'+i+'"><small>'+esc(sl.label)+'</small><strong>'+esc(chosen?chosen.text:'빈 칸 · 카드 선택')+'</strong>'+(chosen?'<span>'+icon('close')+' 비우기</span>':'')+'</button>'
      }).join('')+'</div><div class="card-bank" aria-label="조사한 사실 카드">'+p.cards.map(card=>'<button class="fact-card '+(selection.includes(card.id)?'placed':'')+'" data-action="card" data-id="'+card.id+'" '+(selection.includes(card.id)?'disabled':'')+'>'+icon('book')+esc(card.text)+'</button>').join('')+'</div>'
    }
    const feedback=lastEval&&!lastEval.restored?'<div class="feedback"><strong>'+lastEval.matched+' / '+lastEval.total+' 기록이 맞아요.</strong><p>'+esc(p.type==='schedule'?p.hint:p.slots.filter((_,i)=>!lastEval.matches[i]).map(sl=>sl.hint).join(' '))+'</p></div>':''
    const evidence='<details class="evidence-review"><summary>수첩에 모은 단서 다시 보기</summary>'+c.evidence.map(e=>'<div><b>'+esc(e.title)+'</b><p>'+esc(e.text)+'</p></div>').join('')+'</details>'
    open('puzzle',modalHead('제 '+(state.index+1)+'장 · 기록 복원',p.title,p.description)+board+feedback+evidence+
      '<footer>'+button('clear','다시 배치','secondary')+(lastEval&&!lastEval.restored?button('accept','미완성 기록 남기기','quiet'):'')+button('check','복원 확인 '+icon('check'),'primary',L.ready(p,selection)?'':'disabled')+'</footer>','puzzle-modal')
  }
  function commit(allow){if(needsRepair())return storyAdvance();const r=L.finish(cases,state,selection,allow);if(!r)return;save();render();result()}
  function result(){
    const c=current(),r=state.results[state.index],h=historic()
    if(!r)return
    open('result',modalHead('기록 복원 · '+h.year+'년',r.restored?'등불이 다시 켜졌다':'기록의 일부가 희미해졌다')+
      '<div class="result-light '+(r.restored?'lit':'dim')+'"><span>'+icon('lamp')+'</span><div><strong>'+r.matched+' / '+r.total+' 복원</strong><p>'+esc(r.restored?(chapterCondition()==='repaired'?continuity().restored:c.complete):chapterCondition()==='fractured'?continuity().down:'이번 기록에는 빈틈이 남았어요. 아래 역사적 사실을 확인하고 다음 시대의 기록을 이어 보세요.')+'</p></div></div>'+
      '<details class="sources"><summary>실제 역사 · '+esc(h.title)+'</summary><p>'+esc(h.historicalFact)+'</p>'+refs(h.sourceIds)+'</details><footer>'+button('advance',state.index===cases.length-1?'꿈에서 깨어나기 '+icon('arrow'):'다음 기억으로 걸어가기 '+icon('arrow'),'primary')+'</footer>','reading-modal')
  }
  function journal(index=state.index){
    const c=cases[index],h=chapters[index],ev=events[index],status=state.events.chapters[index],choice=ev.choices.find(c=>c.id===status.choice)
    const side=state.sideVisited[index].map(id=>c.ambient.find(a=>a.id===id)).filter(Boolean)
    const note='<div class="journal-extra"><h3>현장 이야기 · 창작</h3>'+(choice?'<b>'+esc(ev.title)+'</b><p>'+esc(choice.result)+'</p>'+(C.condition(events,state.events,state.continuity,index)==='repaired'?'<p>'+esc(story[index].continuity.restored)+'</p>':''):status.phase==='deferred'||status.phase==='pending'?'<p>'+esc(ev.title)+' · 아직 결정하지 않은 이야기</p>':'<p>아직 만나지 않은 이야기</p>')+'<h3>관련 실존 인물</h3><p><b>'+esc(story[index].person)+'</b> · '+esc(story[index].role)+' (등장 장면과 대사는 창작) <a href="'+esc(story[index].source)+'" target="_blank" rel="noopener noreferrer">근거 자료</a></p><h3>만난 주변 인물 '+side.length+' / '+c.ambient.length+'</h3>'+side.map(a=>'<p><b>'+esc(a.name)+'</b> — '+esc(a.topic)+'</p>').join('')+'</div>'
    open('journal',modalHead('역사 기록 수첩',h.year+'년 · '+c.mission)+
      '<div class="journal-tabs">'+cases.map((_,i)=>button('journal-tab',String(chapters[i].year),'tab '+(i===index?'active':''),'data-index="'+i+'" '+(i>state.index?'disabled':''))).join('')+'</div>'+
      '<div class="journal-records">'+c.evidence.map(e=>'<article class="fact"><span>'+esc(e.name)+'</span><h3>'+esc(state.found[index].includes(e.id)?e.title:'아직 찾지 못한 단서')+'</h3>'+(state.found[index].includes(e.id)?'<p>'+esc(e.text)+'</p>'+refs(e.sources):'')+'</article>').join('')+'</div>'+note+
      '<footer>'+((index===state.index&&count()===3&&!state.results[state.index]&&eventPhase()!=='pending')?button('puzzle','선택형 기록 퍼즐','secondary'):'')+button('close','돌아가기','primary')+'</footer>','reading-modal')
  }
  function guide(){
    open('guide',modalHead('기억의 등불','여정을 시작하기 전에')+
      '<div class="guide"><p>'+esc(readingGuide)+'</p><ol><li><b>탐험</b> — 방향키 또는 WASD로 가까운 바닥을 자유롭게 걷거나 바닥을 누르세요. 인물·물건을 누르면 가까이 다가가 대화하거나 조사합니다.</li><li><b>돌발 상황</b> — 탐험 중 이야기가 예고 없이 펼쳐집니다. 선택하거나 잠시 미뤄도 됩니다. 주변 인물 대화도 자유예요.</li><li><b>기록</b> — 주요 인물과 대화하고 단서를 찾으면 기록됩니다. 수첩에서 선택형 퍼즐도 풀 수 있습니다.</li><li><b>복원</b> — 종이를 쫓아 잡거나 등잔을 밝히고, 기록을 안전한 곳으로 옮기고, 글자를 복원하고, 사람들의 마음을 이으세요. 빠른 해결 보너스는 있지만 제한 시간은 없습니다. 종로에서는 종이를 모은 뒤 원하는 장소까지 가서 결정을 내려요.</li><li><b>이어짐</b> — 선택으로 등불이 흐려져도 놓친 사람과 다시 대화해 회복할 수 있어요. 기억을 마치면 빛나는 길로 걸어 다음 시대에 가세요. 다섯 기록을 복원한 결과에 따라 꿈속의 등불과 결말이 달라집니다. 실제 역사적 사건 자체는 달라지지 않습니다.</li></ol><p>E로 가까운 단서를 조사하고, 숫자 1–3으로 해당 단서에게 걸어갈 수 있습니다. 화면의 이동 버튼도 사용할 수 있습니다. 진행은 이 브라우저에 저장됩니다.</p></div><footer>'+button('close','알겠어요 '+icon('check'),'primary')+'</footer>','reading-modal')
  }
  function start(reset=false){
    if(reset){state=L.empty(cases);upgradeState();selectionCase=-1;lastRenderedChapter=-1;resetMotion();save()}
    close();screen=state.finished?'ending':'play';render();sound()
    if(!state.finished&&state.results[state.index])result();else if(!state.finished&&eventPhase()==='pending')resumeEvent()
  }
  function walkExit(){
    if(screen!=='play'||!state.results[state.index]||travel)return
    close();render();approach(exitIndex())
  }
  function beginTravel(){
    if(travel||!state.results[state.index]||!W.isNear(motion,exitTarget()))return
    halt();travel={left:reducedMotion?.12:1.8,to:state.index===cases.length-1?null:state.index+1};cue('travel');render()
    document.getElementById('world-scene')?.classList.add('crossing-active')
    document.querySelector('[data-action=travel-skip]')?.focus?.()
  }
  function finishTravel(){
    if(!travel)return
    travel=null
    if(L.next(cases,state)){
      save();close();selectionCase=-1;screen=state.finished?'ending':'play';render()
    }
  }
  function action(control){
    const a=control.dataset.action,idx=Number(control.dataset.index),id=control.dataset.id
    if(travel&&a!=='travel-skip')return
    switch(a){
      case 'start':return start(true)
      case 'continue':return start()
      case 'new':return open('confirm',modalHead('새 여정','처음부터 다시 시작할까요?','지금까지 모은 기록과 복원 결과가 초기화됩니다.')+'<footer>'+button('close','취소','secondary')+button('reset','새 여정 시작','primary')+'</footer>','small-modal')
      case 'reset':return start(true)
      case 'home':halt();close();save();screen='menu';audio.pause();return render()
      case 'sound':return toggleSound()
      case 'guide':return guide()
      case 'close':return close()
      case 'journal':return journal()
      case 'timeline':if(idx<=state.index)return journal(idx);return
      case 'journal-tab':if(idx<=state.index)return journal(idx);return
      case 'inspect':return approach(idx)
      case 'walk-left':return moveTo(motion.x-14)
      case 'walk-right':return moveTo(motion.x+14)
      case 'walk-up':return moveTo(motion.x,motion.depth+2.5)
      case 'walk-down':return moveTo(motion.x,motion.depth-2.5)
      case 'event-resume':return resumeEvent()
      case 'field-start':return startField()
      case 'route-list':if(routeActive())return showEventChoices(events[state.index]);return
      case 'field-pause':if(fieldActive()||routeActive()){halt();F.cancelScan(field());E.defer(state.events,state.index);save();render()}return
      case 'dialogue-next':return dialogueNext()
      case 'advance-story':return storyAdvance()
      case 'story-skip':return storyAdvance(true)
      case 'resume-story':currentDialog='';if(dialog.open)dialog.close();return resumeEvent()
      case 'repair-return':if(needsRepair()){close();return approach(repairIndex())}return
      case 'travel-skip':return finishTravel()
      case 'event-choice':return chooseEvent(id)
      case 'interact':return talk()
      case 'collect':if(readEvidence){L.collect(cases,state,readEvidence.id);save();close();render();maybeEvent(0,0,count()===current().evidence.length&&eventPhase()==='idle')}return
      case 'puzzle':if(eventPhase()==='idle'&&count()===current().evidence.length){currentDialog='';if(dialog.open)dialog.close();if(maybeEvent(0,0,true))return}if(eventPhase()==='pending')return;return puzzle()
      case 'slot':if(currentDialog==='puzzle'&&current().puzzle.type==='slots'&&idx>=0&&idx<selection.length){activeSlot=idx;if(selection[idx])selection[idx]=null;lastEval=null;return puzzle()}return
      case 'card':if(currentDialog==='puzzle'&&current().puzzle.type==='slots'){const p=current().puzzle;if(L.assign(p,selection,activeSlot,id)){const n=selection.indexOf(null);activeSlot=n>=0?n:activeSlot;lastEval=null}return puzzle()}return
      case 'schedule':if(currentDialog==='puzzle'&&current().puzzle.type==='schedule'){selection=id;lastEval=null;return puzzle()}return
      case 'clear':selection=L.draft(current().puzzle);activeSlot=0;lastEval=null;return puzzle()
      case 'check':lastEval=L.evaluate(current().puzzle,selection);if(lastEval?.restored)return commit(false);return puzzle()
      case 'accept':if(lastEval&&!lastEval.restored)return commit(true);return
      case 'advance':return walkExit()
    }
  }
  const pointerKeys={'walk-left':'arrowleft','walk-right':'arrowright','walk-up':'arrowup','walk-down':'arrowdown'}
  document.addEventListener('pointerdown',e=>{
    const btn=e.target.closest?.('[data-action]')
    const key=pointerKeys[btn?.dataset.action]
    if(!key||screen!=='play'||dialog.open||travel||btn.disabled||e.button!==0)return
    suppressWalkClick=-1
    pointerHeld.set(e.pointerId,{key,start:e.timeStamp})
    heroAction=null;motion.target=null;motion.targetDepth=null;motion.pending=null
    try{btn.setPointerCapture?.(e.pointerId)}catch{}
  })
  function releasePointer(e){
    const p=pointerHeld.get(e.pointerId)
    if(!p)return
    pointerHeld.delete(e.pointerId)
    if(e.type!=='pointerup'||e.timeStamp-p.start>=170)suppressWalkClick=e.timeStamp+800
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,releasePointer)
  document.addEventListener('click',e=>{
    const control=e.target.closest?.('[data-action]')
    if(control){
      if(pointerKeys[control.dataset.action]&&e.timeStamp<=suppressWalkClick){suppressWalkClick=-1;return}
      if(!control.disabled)action(control);return
    }
    const stage=e.target.closest?.('.scene')
    if(stage&&!dialog.open&&screen==='play'){
      const r=stage.getBoundingClientRect()
      if(r.width>0){const depth=r.height>0&&Number.isFinite(e.clientY)?100-(e.clientY-r.top)/r.height*100-current().floor:motion.depth;moveTo((e.clientX-r.left)/r.width*100,depth)}
    }
  })
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&dialog.open){e.preventDefault();close();return}
    if(dialog.open&&currentDialog==='conversation'&&!e.repeat&&[' ','Enter'].includes(e.key)&&!e.target?.closest?.('button')){e.preventDefault();dialogueNext();return}
    if(screen!=='play'||dialog.open||travel)return
    const k=e.key.toLowerCase()
    if(['arrowleft','arrowright','arrowup','arrowdown','a','d','w','s'].includes(k)){
      if(e.ctrlKey||e.metaKey||e.altKey)return
      e.preventDefault();held.add(k);motion.target=null;motion.targetDepth=null;motion.pending=null
    }else if(!e.repeat&&['e','f'].includes(k)){e.preventDefault();talk()}
    else if(!e.repeat&&/^[123]$/.test(k)){e.preventDefault();approach(Number(k)-1)}
  })
  document.addEventListener('keyup',e=>held.delete(e.key.toLowerCase()))
  window.addEventListener('blur',halt)
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()})
  document.addEventListener('visibilitychange',()=>{if(document.hidden){halt();audio.pause();save()}else sound()})
  window.addEventListener('pagehide',save)
  render()
  window.requestAnimationFrame(tick)
})()
