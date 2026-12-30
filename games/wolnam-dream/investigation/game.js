(() => {
  'use strict'
  const {cases,chapters,sources,epilogue,endings,readingGuide}=window.WOLNAM_ARCHIVE
  const L=window.WolnamLogic, W=window.WolnamWalk
  const app=document.getElementById('app'),dialog=document.getElementById('overlay'),inner=document.getElementById('dialog-inner')
  const ASSET=name=>window.WOLNAM_ASSETS?.[name]||(name==='npc-natural.webp'?'assets/':'../web/assets/')+name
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
      pen:'<path d="m3 21 5-1L21 7l-4-4L4 16zM14 6l4 4"/>'}
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||paths.book)+'</svg>'
  }
  const storageKey='wolnam-archive.v1'
  let state,screen='menu',currentDialog='',selection=null,activeSlot=0,lastEval=null,readEvidence=null,storageOK=true
  let musicEnabled=true
  const audio=new Audio(ASSET('score.mp3'));audio.preload='none';audio.loop=true;audio.volume=.25
  try{const raw=JSON.parse(localStorage.getItem(storageKey));if(L.validate(cases,raw))state=raw;musicEnabled=localStorage.getItem('wolnam-archive.music')!=='off'}catch{}
  if(!state)state=L.empty(cases)
  let selectionCase=-1
  let motion=W.create(cases[state.index].hero),motionCase=state.index
  const held=new Set()
  let lastTick=null
  const axis=()=>Number(held.has('arrowright')||held.has('d'))-Number(held.has('arrowleft')||held.has('a'))
  function halt(){held.clear();W.stop(motion);updateMotion()}
  function resetMotion(){motionCase=state.index;motion=W.create(current().hero);held.clear()}
  function moveTo(x){if(screen==='play'&&!dialog.open){held.clear();W.go(motion,x)}}
  function approach(i){
    if(screen!=='play'||dialog.open||!current().evidence[i])return
    held.clear()
    if(W.approach(motion,current().evidence,i)){updateMotion();inspect(i)}
  }
  function talk(){
    if(screen!=='play'||dialog.open)return
    const i=W.nearest(motion,current().evidence)
    if(i>=0)approach(i)
  }
  function updateMotion(){
    if(screen!=='play')return
    const actor=document.getElementById('player-actor'),spr=document.getElementById('player-sprite')
    if(!actor||!spr)return
    actor.style.setProperty('--x',motion.x.toFixed(2)+'%')
    actor.style.setProperty('--facing',motion.facing)
    let f=W.frame(motion)
    spr.style.backgroundPosition=(f%4)*100/3+'% '+(f>=4?'100%':'0%')
    const nearest=W.nearest(motion,current().evidence)
    for(let i=0;i<current().evidence.length;i++){
      document.getElementById('spot-'+i)?.classList.toggle('near',nearest===i)
    }
    const label=document.getElementById('walk-status'),interact=document.getElementById('interact')
    const status=nearest>=0?current().evidence[nearest].name+' · 가까이에서 조사 가능':motion.pending!==null?'단서에게 다가가는 중…':'방향키 또는 바닥을 눌러 이동'
    if(label&&label.textContent!==status)label.textContent=status
    if(interact){
      const text=nearest<0?'가까이 가서 조사':'E · '+current().evidence[nearest].name
      interact.disabled=nearest<0
      if(interact.textContent!==text)interact.textContent=text
    }
  }
  function tick(time){
    const dt=lastTick===null?0:(time-lastTick)/1000
    lastTick=time
    if(screen==='play'&&!dialog.open){
      const arrival=W.step(motion,dt,axis())
      updateMotion()
      if(arrival!==null){motion.facing=current().evidence[arrival].x<motion.x?-1:1;inspect(arrival)}
    }
    window.requestAnimationFrame(tick)
  }
  const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify(state));storageOK=true}catch{storageOK=false}}
  function sound(){if(musicEnabled&&screen!=='menu'){audio.play().catch(()=>{})}}
  function toggleSound(){musicEnabled=!musicEnabled;try{localStorage.setItem('wolnam-archive.music',musicEnabled?'on':'off')}catch{};if(musicEnabled)sound();else audio.pause();render()}
  const current=()=>cases[state.index]
  const historic=()=>chapters[state.index]
  const progress=()=>L.summary(state)
  const found=id=>state.found[state.index].includes(id)
  const count=()=>state.found[state.index].length
  const bg=i=>ASSET('bg-'+String(i+1).padStart(2,'0')+'.webp')
  const url=v=>"url('"+v+"')"
  document.documentElement.style.setProperty('--npc',url(ASSET('npc-natural.webp')))
  document.documentElement.style.setProperty('--hero',url(ASSET('player-atlas.webp')))
  document.documentElement.style.setProperty('--props',url(ASSET('ui-atlas.webp')))
  const button=(name,text,cls='secondary',extra='')=>'<button class="'+cls+'" data-action="'+name+'" '+extra+'>'+text+'</button>'
  const refs=ids=>ids?.length?'<details class="sources"><summary>역사 자료의 출처</summary>'+ids.map(id=>sources.find(s=>s.id===id)).filter(Boolean).map(s=>'<a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer"><span>'+esc(s.publisher)+' · '+esc(s.title)+'</span>'+icon('link')+'</a>').join('')+'</details>':''
  const spritePos=(frame,cols)=>`background-position:${(frame%cols)*100/(cols-1)}% ${frame>=cols?100:0}%`
  const sprite=(kind,frame)=>'<span class="sprite '+(kind==='object'?'prop':'npc')+'" style="'+spritePos(frame,kind==='object'?3:4)+'" aria-hidden="true"></span>'
  function header(){
    const pr=progress()
    return '<header class="topbar"><button data-action="home" class="brand"><span class="emblem">'+icon('lamp')+'</span><span><strong>월남의 꿈</strong><small>기억의 등불</small></span></button><div class="top-actions">'+
      '<div class="meter" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.round(pr.light*100)+'" aria-label="기억의 빛">'+icon('lamp')+'<span>기억의 빛<b><i style="width:'+Math.round(pr.light*100)+'%"></i></b></span></div>'+
      '<button class="icon-button" data-action="journal" aria-label="기록 수첩" title="기록 수첩">'+icon('book')+'</button><button class="icon-button" data-action="sound" aria-label="'+(musicEnabled?'음악 끄기':'음악 켜기')+'" title="'+(musicEnabled?'음악 끄기':'음악 켜기')+'">'+icon(musicEnabled?'sound':'mute')+'</button></div></header>'
  }
  function timeline(){
    return '<nav class="journey" aria-label="여정의 다섯 기록">'+cases.map((c,i)=>{
      const result=state.results[i]
      return '<button class="chapter '+(i===state.index?'current':'')+(result?.restored?' restored':result?' incomplete':'')+'" data-action="timeline" data-index="'+i+'" '+(i>state.index?'disabled':'')+' aria-label="'+chapters[i].year+'년 '+esc(c.mission)+'"><span class="chapter-dot">'+(result?.restored?icon('check'):result?'·':String(i+1).padStart(2,'0'))+'</span><span><strong>'+chapters[i].year+'</strong><small>'+esc(c.mission)+'</small></span></button>'
    }).join('')+'</nav>'
  }
  function menu(){
    const has=progress().found>0||state.index>0||state.finished||state.results[0]!==null
    app.innerHTML='<main class="menu" style="--menu-bg:'+url(bg(0))+';--portrait:'+url(ASSET('player-portrait.webp'))+'"><div class="menu-art"></div><div class="menu-content"><span class="seal">'+icon('lamp')+'<span>1898 — 1927</span></span><h1>월남의 꿈<span>기억의 등불</span></h1><p class="english">Log-인, He:story</p><p class="menu-intro">사라진 다섯 장의 역사 기록.<br>이상재 선생의 발자취를 따라 사람들의 목소리를 다시 잇는 여정을 시작합니다.</p><div class="menu-actions">'+(has?button('continue','이어하기 '+icon('arrow'),'primary'):button('start','여정 시작 '+icon('arrow'),'primary'))+(has?button('new','새 여정','quiet'):'')+'</div><button class="text-button" data-action="guide">'+icon('book')+' 게임 방법 · 역사와 창작</button></div><div class="menu-bottom"><span>2027 · 월남 이상재 서거 100주기</span><span>역사 탐험 어드벤처</span></div></main>'
  }
  function scene(){
    const c=current(),h=historic(),pr=progress()
    const art=(a)=>'<span class="ambient background-person" style="--x:'+a.x+'%;--bottom:'+a.bottom+'%;--size:'+a.size+'%;--facing:'+(a.facing||1)+';"><span class="contact"></span>'+sprite('person',a.frame)+'</span>'
    const actor='<span id="player-actor" class="ambient hero" style="--x:'+motion.x+'%;--bottom:'+c.floor+'%;--size:'+c.heroSize+'%;--facing:'+motion.facing+';"><span class="contact"></span><span id="player-sprite" class="sprite hero-sprite" aria-hidden="true"></span><span class="player-indicator" aria-label="주인공"></span></span>'
    const points=c.evidence.map((e,i)=>'<button id="spot-'+i+'" class="hotspot '+(e.kind==='object'?'object':'person')+(found(e.id)?' collected':'')+'" style="--x:'+e.x+'%;--bottom:'+e.bottom+'%;--size:'+e.size+'%;" data-action="inspect" data-index="'+i+'" aria-label="'+(i+1)+'번 '+esc(e.name)+(found(e.id)?' 다시 보기':' 조사')+'"><span class="contact"></span>'+sprite(e.kind,e.frame)+'<span class="hotspot-name"><b>'+ (found(e.id)?icon('check'):i+1)+'</b>'+esc(e.name)+'</span></button>').join('')
    return '<section class="scene-shell"><div class="scene-title"><div><p>'+h.year+'년 · '+esc(h.location)+'</p><h1>'+esc(c.mission)+'</h1></div><span class="scene-count">'+count()+' / '+c.evidence.length+' 조사</span></div>'+
      '<div class="scene" style="--bg:'+url(bg(state.index))+';--dark:'+(.62*(1-pr.light)).toFixed(2)+';--warm:'+(.10*pr.light).toFixed(2)+'"><div class="scene-bg"></div>'+
      c.ambient.map(art).join('')+points+actor+'<div class="scene-tone"></div><div class="scene-grain"></div><div class="scene-caption"><span>기록자</span><span>'+icon('search')+' 인물이나 단서를 누르면 걸어갑니다</span></div></div>'+
      '<div class="walk-controls"><div class="walk-directions">'+button('walk-left','←','walk-button','aria-label="왼쪽으로 걷기"')+button('walk-right','→','walk-button','aria-label="오른쪽으로 걷기"')+'</div><span id="walk-status" aria-live="off">방향키 또는 바닥을 눌러 이동</span>'+button('interact','가까이 가서 조사','walk-interact','id="interact" disabled')+'</div>'+
      '<div class="mission"><div class="mission-icon">'+icon('pen')+'</div><div><small>현재 임무</small><h2>'+esc(c.task)+'</h2><p>'+esc(c.lead)+'</p></div>'+button('puzzle',state.results[state.index]?'결과 확인 '+icon('arrow'):'기록 복원 '+icon('arrow'),'primary',count()!==c.evidence.length?'disabled':'')+'</div></section>'
  }
  function notebook(){
    const c=current(),pr=progress()
    return '<aside class="notebook"><div class="notebook-heading">'+icon('book')+'<div><h2>기록 수첩</h2><span>찾은 단서 '+count()+' / '+c.evidence.length+'</span></div></div><div class="evidence-list">'+c.evidence.map((e,i)=>'<button data-action="inspect" data-index="'+i+'" class="evidence-card '+(found(e.id)?'known':'unknown')+'"><span class="evidence-number">'+(found(e.id)?icon('check'):String(i+1).padStart(2,'0'))+'</span><span><strong>'+esc(found(e.id)?e.title:e.name)+'</strong><small>'+esc(found(e.id)?e.text:'현장에서 조사하기')+'</small></span>'+icon(found(e.id)?'book':'search')+'</button>').join('')+'</div><div class="notebook-foot"><span>복원한 기록 <b>'+pr.restored+' / '+cases.length+'</b></span><div class="record-marks">'+cases.map((_,i)=>'<i class="'+(state.results[i]?.restored?'done':state.results[i]?'partial':'')+'"></i>').join('')+'</div><button class="text-button" data-action="journal">전체 역사 기록 '+icon('arrow')+'</button></div></aside>'
  }
  function play(){
    if(motionCase!==state.index)resetMotion()
    app.innerHTML='<main class="game">'+header()+timeline()+'<div class="workspace">'+scene()+notebook()+'</div><div class="game-footer"><span>← → / A D: 걷기　·　E: 조사　·　1–3: 단서에게 이동　·　Esc: 닫기</span><span>'+ (storageOK?'자동 저장':'현재 창에서만 저장')+'</span></div></main>'
    updateMotion()
  }
  function ending(){
    const pr=progress(),hope=pr.hope,copy=hope?endings.hope:endings.retry
    app.innerHTML='<main class="final '+(hope?'hope':'retry')+'" style="--menu-bg:'+url(bg(4))+';--portrait:'+url(ASSET('lee-portrait.webp'))+'"><div class="final-art"></div><div class="final-content"><span class="seal">'+icon('lamp')+'<span>여정의 끝</span></span><h1>'+esc(hope?'기억의 등불을 잇다':'아직 어두운 기록실')+'</h1><p>'+esc(copy.text)+'</p><div class="final-stats"><strong>'+pr.restored+' / '+cases.length+'</strong><span>완전하게 복원한 기록</span></div><div class="final-history"><h2>실제 역사 · '+esc(epilogue.title)+'</h2><p>'+esc(epilogue.text)+' 한국은 1945년 8월 15일 광복을 맞았다. 꿈속의 결과는 실제 역사를 바꾸지 않는다.</p>'+refs(epilogue.sourceIds)+'</div><div class="menu-actions">'+button('journal','기록 수첩 '+icon('book'),'primary')+button('new','다시 탐험','quiet')+button('home','처음 화면','quiet')+'</div></div></main>'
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
  function close(){currentDialog='';if(dialog.open)dialog.close()}
  function modalHead(kicker,title,detail=''){return '<div class="modal-head"><span>'+esc(kicker)+'</span><h2 id="dialog-title" tabindex="-1">'+esc(title)+'</h2>'+(detail?'<p>'+esc(detail)+'</p>':'')+'</div>'}
  function inspect(i){
    if(screen!=='play'||!current().evidence[i])return
    const e=current().evidence[i];readEvidence=e
    open('evidence',modalHead(e.speaker,e.name)+
      '<div class="discovery"><div class="discovery-art">'+sprite(e.kind,e.frame)+'</div><div><p class="quote">'+esc(e.line)+'</p><article class="fact"><span>'+(e.sources.length?'역사 기록':'꿈속 단서')+'</span><h3>'+esc(e.title)+'</h3><p>'+esc(e.text)+'</p>'+refs(e.sources)+'</article></div></div>'+
      '<footer>'+button(found(e.id)?'close':'collect',found(e.id)?'돌아가기':'수첩에 기록하기 '+icon('check'),'primary')+'</footer>','reading-modal')
  }
  function prepare(){if(selectionCase!==state.index){selection=L.draft(current().puzzle);activeSlot=0;lastEval=null;selectionCase=state.index}}
  function puzzle(){
    if(screen!=='play'||count()!==current().evidence.length)return
    if(state.results[state.index])return result()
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
  function commit(allow){const r=L.finish(cases,state,selection,allow);if(!r)return;save();render();result()}
  function result(){
    const c=current(),r=state.results[state.index],h=historic()
    if(!r)return
    open('result',modalHead('기록 복원 · '+h.year+'년',r.restored?'등불이 다시 켜졌다':'기록의 일부가 희미해졌다')+
      '<div class="result-light '+(r.restored?'lit':'dim')+'"><span>'+icon('lamp')+'</span><div><strong>'+r.matched+' / '+r.total+' 복원</strong><p>'+esc(r.restored?c.complete:'이번 기록에는 빈틈이 남았어요. 아래 역사적 사실을 확인하고 다음 시대의 기록을 이어 보세요.')+'</p></div></div>'+
      '<article class="fact"><span>실제 역사</span><h3>'+esc(h.title)+'</h3><p>'+esc(h.historicalFact)+'</p>'+refs(h.sourceIds)+'</article><footer>'+button('advance',state.index===cases.length-1?'여정의 끝 '+icon('arrow'):'다음 시대 '+icon('arrow'),'primary')+'</footer>','reading-modal')
  }
  function journal(index=state.index){
    const c=cases[index],h=chapters[index]
    open('journal',modalHead('역사 기록 수첩',h.year+'년 · '+c.mission)+
      '<div class="journal-tabs">'+cases.map((_,i)=>button('journal-tab',String(chapters[i].year),'tab '+(i===index?'active':''),'data-index="'+i+'" '+(i>state.index?'disabled':''))).join('')+'</div>'+
      '<div class="journal-records">'+c.evidence.map(e=>'<article class="fact"><span>'+esc(e.name)+'</span><h3>'+esc(state.found[index].includes(e.id)?e.title:'아직 찾지 못한 단서')+'</h3>'+(state.found[index].includes(e.id)?'<p>'+esc(e.text)+'</p>'+refs(e.sources):'')+'</article>').join('')+'</div>'+
      '<footer>'+button('close','돌아가기','primary')+'</footer>','reading-modal')
  }
  function guide(){
    open('guide',modalHead('기억의 등불','여정을 시작하기 전에')+
      '<div class="guide"><p>'+esc(readingGuide)+'</p><ol><li><b>탐험</b> — 방향키 또는 A/D로 걷거나 바닥을 누르세요. 인물·물건을 누르면 가까이 다가가 조사합니다.</li><li><b>기록</b> — 세 단서를 수첩에 기록하면 퍼즐이 열립니다.</li><li><b>복원</b> — 조사한 사실을 연결하거나 실제 시간표의 수업을 고르세요.</li><li><b>이어짐</b> — 다섯 기록을 복원한 결과에 따라 꿈속의 등불과 결말이 달라집니다. 실제 역사적 사건 자체는 달라지지 않습니다.</li></ol><p>E로 가까운 단서를 조사하고, 숫자 1–3으로 해당 단서에게 걸어갈 수 있습니다. 화면의 이동 버튼도 사용할 수 있습니다. 진행은 이 브라우저에 저장됩니다.</p></div><footer>'+button('close','알겠어요 '+icon('check'),'primary')+'</footer>','reading-modal')
  }
  function start(reset=false){
    if(reset){state=L.empty(cases);selectionCase=-1;resetMotion();save()}
    close();screen=state.finished?'ending':'play';render();sound()
    if(!state.finished&&state.results[state.index])result()
  }
  function action(control){
    const a=control.dataset.action,idx=Number(control.dataset.index),id=control.dataset.id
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
      case 'interact':return talk()
      case 'collect':if(readEvidence){L.collect(cases,state,readEvidence.id);save();close();render()}return
      case 'puzzle':return puzzle()
      case 'slot':if(currentDialog==='puzzle'&&current().puzzle.type==='slots'&&idx>=0&&idx<selection.length){activeSlot=idx;if(selection[idx])selection[idx]=null;lastEval=null;return puzzle()}return
      case 'card':if(currentDialog==='puzzle'&&current().puzzle.type==='slots'){const p=current().puzzle;if(L.assign(p,selection,activeSlot,id)){const n=selection.indexOf(null);activeSlot=n>=0?n:activeSlot;lastEval=null}return puzzle()}return
      case 'schedule':if(currentDialog==='puzzle'&&current().puzzle.type==='schedule'){selection=id;lastEval=null;return puzzle()}return
      case 'clear':selection=L.draft(current().puzzle);activeSlot=0;lastEval=null;return puzzle()
      case 'check':lastEval=L.evaluate(current().puzzle,selection);if(lastEval?.restored)return commit(false);return puzzle()
      case 'accept':if(lastEval&&!lastEval.restored)return commit(true);return
      case 'advance':if(L.next(cases,state)){save();close();selectionCase=-1;screen=state.finished?'ending':'play';render()}return
    }
  }
  document.addEventListener('click',e=>{
    const control=e.target.closest?.('[data-action]')
    if(control){if(!control.disabled)action(control);return}
    const stage=e.target.closest?.('.scene')
    if(stage&&!dialog.open&&screen==='play'){
      const r=stage.getBoundingClientRect()
      if(r.width>0)moveTo((e.clientX-r.left)/r.width*100)
    }
  })
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&dialog.open){e.preventDefault();close();return}
    if(screen!=='play'||dialog.open)return
    const k=e.key.toLowerCase()
    if(['arrowleft','arrowright','a','d'].includes(k)){
      if(e.ctrlKey||e.metaKey||e.altKey)return
      e.preventDefault();held.add(k);motion.target=null;motion.pending=null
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
