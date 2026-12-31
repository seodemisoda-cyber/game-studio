(() => {
  'use strict'
  const $ = id => document.getElementById(id)
  const {chapters, sources, endings, readingGuide, epilogue} = window.WOLNAM
  const {create, asset} = window.WolnamStage
  const panel = $('panel')
  const icon = name => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`
  const esc = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;')
    .replaceAll('>','&gt;').replaceAll('"','&quot;')
  const picture = (index,cls='picture') => `<span class="${cls}" aria-hidden="true" style="background-position:${index%3*50}% ${index>=3?100:0}%"></span>`
  const action = (name, text, cls='secondary') =>
    `<button class="${cls}" data-action="${name}">${text}</button>`
  const labels = ['거리의 편지','접힌 시간표','전시대의 단서','신문철의 단서','책장의 단서']
  const saveKey='wolnam-dream.v2', prefsKey='wolnam-preferences.v2'
  const load = key => {
    try { return JSON.parse(localStorage.getItem(key)) }
    catch { return null }
  }
  const write = (key,value) => {
    try { localStorage.setItem(key,JSON.stringify(value)); return true }
    catch { return false }
  }
  const defaults = {
    audio:true, large:false, contrast:false,
    reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    keys:{left:'KeyA',right:'KeyD',jump:'Space',inspect:'KeyE',talk:'KeyF',journal:'KeyJ'}
  }
  const prefs = {...defaults, ...load(prefsKey)}
  prefs.keys = {...defaults.keys, ...prefs.keys}
  const stage = create($('world'),{inspect,effect,meet})
  document.documentElement.style.setProperty('--art',`url("${asset('ui-atlas.webp')}")`)
  document.documentElement.style.setProperty('--cast',`url("${asset('npc-atlas.webp')}")`)
  const song = new Audio()
  song.preload = 'none'
  song.loop = true
  song.volume = .26
  if(asset('score.mp3')) song.src = asset('score.mp3')
  let ac=null, noise=null, started=false
  function sound() {
    if (!prefs.audio || document.hidden) return
    try {
      if (!ac && window.AudioContext) {
        ac = new AudioContext()
        noise=ac.createBuffer(1, Math.round(ac.sampleRate*.2),ac.sampleRate)
        const waveform=noise.getChannelData(0)
        for(let k=0;k<waveform.length;k++) waveform[k]=Math.random()*2-1
      }
      if(ac?.state==='suspended') ac.resume().catch(()=>{})
      if(started && screen!=='title' && !(screen==='play' && ['settings','help','restart','pause'].includes(modal)) && song.src && song.paused) song.play().catch(()=>{})
    } catch { /* Narration and visual prompts work without sound. */ }
  }
  // Filtered paper and footstep noise. The authored soundtrack is a separate asset.
  function effect(kind) {
    if(!prefs.audio || !ac || !noise || ac.state!=='running') return
    const t=ac.currentTime
    const buffer=ac.createBufferSource(), gain=ac.createGain(), filter=ac.createBiquadFilter()
    const step=kind==='step', paper=kind==='paper', length=step?.092:paper?.18:.054
    buffer.buffer=noise
    filter.type=step?'lowpass':'bandpass'
    filter.frequency.value=step?330:paper?2700:1350
    filter.Q.value=step?.8:1.3
    gain.gain.setValueAtTime(.0001,t)
    gain.gain.exponentialRampToValueAtTime(step?.15:paper?.052:.085,t+.006)
    gain.gain.exponentialRampToValueAtTime(.0001,t+length)
    buffer.connect(filter).connect(gain).connect(ac.destination)
    buffer.start(t)
    buffer.stop(t+length)
  }
  function blank() {
    return {version:2,index:0,x:192,done:false,found:chapters.map(()=>0),answers:chapters.map(()=>null)}
  }
  function valid(save) {
    return save?.version===2 && typeof save.done==='boolean' &&
      Number.isInteger(save.index) && chapters[save.index] &&
      Number.isFinite(save.x) && save.x>=58 && save.x<=2342 &&
      Array.isArray(save.found) && save.found.length===chapters.length &&
      Array.isArray(save.answers) && save.answers.length===chapters.length &&
      chapters.every((chapter,i)=>{
        const choice=save.answers[i], mask=save.found[i]
        if(!Number.isInteger(mask) || mask<0 || mask>3) return false
        if(choice===null) return !save.done && i>=save.index
        return Number.isInteger(choice) && chapter.choices[choice] && mask===3
      })
  }
  const stored=load(saveKey)
  let save = valid(stored) ? stored : null
  let screen='title', state, modal='', rebinding='', journalPage=0, storageOK=true
  let returnTo='', promptTimer
  const current = ()=>chapters[state.index]
  const entry = (i)=>chapters[i].choices[state.answers[i]]
  const score = ()=>state.answers.reduce((sum,_,i)=>sum+(entry(i)?.lightDelta||0),0)
  const readings = ()=>state.found.reduce((n,m)=>n+(m===3?2:m>0?1:0),0)
  const light = ()=>Math.max(.04,Math.min(1,.22+readings()*.008+score()*.07))
  const hopeful = ()=>score()>=5
  const place = (index)=>`${chapters[index].year}년 · ${esc(chapters[index].location)}`
  const objective = ()=>[0,1,2].find(i=>!(state.found[state.index] & (1<<i)))
  function persist() {
    if (!state || screen==='title') return
    if (screen==='play') state.x=stage.x
    save=JSON.parse(JSON.stringify(state))
    const success=write(saveKey,save)
    if(storageOK && !success) notice('저장 공간을 사용할 수 없어 이 창에서만 이어갈 수 있어요.')
    storageOK=success
  }
  function notice(text) {
    clearTimeout(promptTimer)
    $('notice').textContent=text
    $('notice').classList.add('visible')
    promptTimer=setTimeout(()=>$('notice').classList.remove('visible'),2400)
  }
  function applyPrefs() {
    stage.reduced=prefs.reduced
    for (const name of ['large','contrast','reduced']) {
      document.body.classList.toggle(name,prefs[name])
    }
    $('sound').innerHTML=icon(prefs.audio?'sound':'mute')
    $('sound').title=prefs.audio?'소리 끄기':'소리 켜기'
    $('sound').setAttribute('aria-label',$('sound').title)
    song.muted=!prefs.audio
    if(!prefs.audio) song.pause()
    $('left').title=`왼쪽 이동 (← / ${keyLabel('left')})`
    $('right').title=`오른쪽 이동 (→ / ${keyLabel('right')})`
    $('jump').title=`점프 (${keyLabel('jump')})`
    $('inspect').title=`살피기 (${keyLabel('inspect')} / Enter)`
    $('journal').title=`기록장 (${keyLabel('journal')})`
    $('game').dataset.talkKey=keyLabel('talk')
  }
  function keyLabel(name) {
    const code=prefs.keys[name]
    return typeof code==='string' ? code.replace(/^Key|^Digit/,'') : '?'
  }
  function setScreen(to) {
    hideModal()
    screen=to
    $('game').dataset.scene=to
    $('title-screen').hidden=to!=='title'
    $('play-screen').hidden=to!=='play'
    $('ending').hidden=to!=='ending'
    $('utility').hidden=to==='play'
    $('notice').classList.remove('visible')
    if(!prefs.reduced) $('transition').animate?.([{opacity:.85},{opacity:0}],{duration:550,easing:'ease-out'})
  }
  function title() {
    setScreen('title')
    song.pause()
    stage.show('title',0,.22)
    $('continue').hidden=!save
    $('continue').firstElementChild.textContent=save?.done?'결말 다시 보기':'이어하기'
    $('start').className=save?'quiet':'primary'
    $('start').innerHTML=save?'처음부터':'이야기 시작'+icon('next')
  }
  function play(resume) {
    state=resume?JSON.parse(JSON.stringify(save)):blank()
    started=true
    sound()
    if(state.done) return ending()
    openChapter(state.index,resume?state.x:192)
  }
  function openChapter(index,x=192) {
    state.index=index
    state.done=false
    setScreen('play')
    sound()
    stage.show('play',index,light(),x)
    $('subtitle').textContent=`제${index+1}장   ·   ${chapters[index].year}년   ·   ${chapters[index].location}`
    $('chapter-title').textContent=current().title
    $('intro-text').textContent=current().intro
    $('intro').hidden=state.found[index]!==0
    $('people').innerHTML=(current().people||[]).map((person,i)=>{
      const c=window.WOLNAM.cast[person.id]
      return `<button class="person${c.sources.length?' historic':''}" data-person="${i}" aria-label="${esc(c.name)} 만나기"><span>${icon('book')} ${esc(c.name)}</span></button>`
    }).join('')
    update()
    persist()
    if(document.activeElement instanceof HTMLElement) document.activeElement.blur()
  }
  function update() {
    const {found,index}=state, mask=found[index], next=objective()
    stage.clues=mask
    stage.light=light()
    const value=Math.round(light()*100)
    $('light').style.width=value+'%'
    $('light-meter').setAttribute('aria-valuenow',value)
    $('light-meter').title='기록의 빛 '+value+'%'
    const names=[labels[index],'역사 기록','선택의 등불']
    $('goal').innerHTML=`${icon(next===2?'lamp':'search')}${next===2?'등불 앞에서 선택하기':names[next]+' 찾기'} <span>${mask===3?2:mask===0?0:1} / 2</span> ${icon('next')}`
    $('objects').innerHTML=names.map((name,i)=>{
      const found=!!(mask&(1<<i)), ready=i!==2 || mask===3
      return `<button class="marker${found?' found':''}${ready?'':' locked'}" data-spot="${i}" aria-label="${name}${found?' 다시 읽기':''}">
        <span>${icon(found?'check':i===2?'lamp':'star')}${found?'다시 읽기':name}</span>
      </button>`
    }).join('')
    $('timeline').innerHTML=chapters.map((ch,i)=>`<span class="${i===index?'now':entry(i)?'visited':''}">
      <i></i>${ch.year}</span>`).join('')
    $('timeline').setAttribute('aria-label',`전체 ${chapters.length}장 중 ${index+1}장`)
    $('inspect').lastElementChild.textContent=next===2?'선택하기':'살피기'
  }
  function meet(index) {
    if(!stage.active) return
    const person=current().people?.[index]
    if(!person) return
    const c=window.WOLNAM.cast[person.id]
    const position=(c.frame%4)*100/3
    const vert=c.frame>=4?100:0
    const extra=person.id==='lee'?'<p><b>이 장에서 살펴볼 기록</b><br>'+esc(current().historicalFact)+'</p>':''
    const speaking=person.line&&!c.sources.length
    stage.pose=7
    show('person',speaking?'꿈속의 대화 · 창작':'기록 속 인물',esc(c.name),
      `<section class="reading"><span class="cast-portrait" style="background-position:${position}% ${vert}%"></span><div>
        <span class="cast-role">${esc(c.role)}</span>
        ${speaking?`<p class="spoken">${esc(person.line)}</p>`:`<p>${esc(c.bio)}</p>${extra}`}</div></section>
        ${c.sources.length?references(c.sources):''}
        <p class="subtle">꿈속 인물과 만남은 교육을 위한 창작 장면입니다.</p>`,
      action('close','계속 걷기 '+icon('check'),'primary'),'conversation')
  }
  function visitPerson(index) {
    if(!stage.active || !current().people?.[index]) return
    $('intro').hidden=true
    const person=current().people[index]
    if(Math.abs(stage.x-person.x)<=153) {stage.stop();meet(index)}
    else stage.walkPerson(index)
  }
  function talkNearby() {
    if(!stage.active) return
    let nearest=-1,distance=Infinity
    ;(current().people||[]).forEach((person,i)=>{
      const d=Math.abs(stage.x-person.x)
      if(d<distance){distance=d;nearest=i}
    })
    if(nearest>=0 && distance<=180) return visitPerson(nearest)
    notice('인물에게 가까이 다가가 대화하세요.')
  }
  function travel(index=objective()) {
    if(!stage.active) return
    $('intro').hidden=true
    if (index===2 && state.found[state.index]!==3) {
      notice('먼저 반짝이는 단서와 역사 기록을 모아 주세요.')
      index=objective()
    }
    if(Math.abs(stage.x-stage.positions[index])<=137) {
      inspect(index)
    } else stage.walk(index)
  }
  function interact() {
    if(!stage.active) return
    const close = stage.positions.findIndex((x,i)=>Math.abs(stage.x-x)<=137 &&
      !(state.found[state.index]&(1<<i)))
    travel(close<0?objective():close)
  }
  function sourceList(ids) {
    const rows = ids ? ids.map(id=>sources.find(s=>s.id===id)).filter(Boolean) : sources
    return `<div class="references">${rows.map(s=>
      `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer"><span><small>${esc(s.publisher)}</small>${esc(s.title)}</span> ${icon('external')}</a>`).join('')}</div>`
  }
  const references = ids=>`<details><summary>참고 자료 ${ids.length}건</summary>${sourceList(ids)}</details>`
  function show(name,kicker,title,html,actions='',type='') {
    modal=name
    rebinding=''
    stage.busy=true
    panel.className=type
    $('panel-content').innerHTML=`<header><small>${kicker}</small><h2 id="panel-title" tabindex="-1">${title}</h2></header>
      ${html}${actions?'<footer>'+actions+'</footer>':''}`
    if(!panel.open) panel.showModal()
    $('panel-title').focus({preventScroll:true})
    panel.scrollTop=0
    panel.querySelector('.paper').scrollTop=0
  }
  function hideModal() {
    modal=rebinding=''
    if(panel.open) panel.close()
    stage.pose=0
    stage.busy=false
    if(started) sound()
  }
  function close() {
    if(rebinding) { rebinding=''; settings(); return }
    if(modal==='settings' && screen==='play') return pause()
    if(modal==='help' && screen==='play') return pause()
    if(modal==='sources' && returnTo==='journal') return journal(journalPage)
    if(modal==='review') return journal(journalPage)
    if(modal==='review-result') return ending()
    if(modal==='restart' && returnTo==='pause') return pause()
    hideModal()
  }
  function inspect(i) {
    if(!stage.active) return
    const n=state.index, chapter=current()
    if(i===2) {
      if(state.found[n]!==3) return travel(objective())
      if(entry(n)) return result(false)
      return question(false)
    }
    effect('paper')
    stage.pose=i===0?6:7
    const already=!!(state.found[n]&(1<<i))
    const sub=i===0?'꿈속의 단서':'역사 기록'
    show('record',place(n),i===0?labels[n]:chapter.title,
      `<section class="reading">${picture(i===0?[1,2,5,4,2][n]:3)}
        <div><b>${sub}</b><p>${esc(i===0?chapter.clue:chapter.historicalFact)}</p></div></section>
        ${i===1?references(chapter.sourceIds):'<p class="subtle">꿈속의 물건은 이야기를 위해 만든 소품이에요.</p>'}`,
      already?action('close','돌아가기','primary'):
        action('collect-'+i,'기록장에 담기 '+icon('book'),'primary'))
  }
  function collect(i) {
    state.found[state.index]|=(1<<i)
    hideModal()
    update()
    persist()
    effect('paper')
    notice(objective()===2?'두 기록을 모았어요. 등불을 찾아가세요.':'기록장에 담았어요. 다음 기록을 찾아가세요.')
  }
  function question(review) {
    const n=review?journalPage:state.index, ch=chapters[n]
    stage.pose=7
    show(review?'review':'question','꿈속의 선택   ·   '+place(n),esc(ch.question),
      `<p class="recap">${esc(ch.intro)}</p><div class="choices">${ch.choices.map((option,i)=>
        action('answer-'+i,`<span>${i+1}</span>${esc(option.text)}`,'choice')
      ).join('')}</div><details><summary>단서와 역사 기록 다시 읽기</summary>
      <p>${esc(ch.clue)}</p><p><b>역사 기록</b> ${esc(ch.historicalFact)}</p></details>`,'','wide')
  }
  function answer(i) {
    const review=modal==='review'
    if(!review && modal!=='question') return
    state.answers[review?journalPage:state.index]=i
    if(!review) update()
    else stage.light=light()
    persist()
    effect('paper')
    result(review)
  }
  function result(review) {
    const n=review?journalPage:state.index, chosen=entry(n), change=chosen.lightDelta
    const title=change>0?'등불이 밝아졌어요':change<0?'등불이 어두워졌어요':'등불이 그대로예요'
    stage.pose=7
    show(review?'review-result':'result','꿈속의 선택   ·   '+place(n),title,
      `<section class="reading">${picture(0,'picture lamp')}<div>
      <b>${esc(chosen.text)}</b><p>${esc(chosen.feedback)}</p></div></section>
      <details><summary>역사 기록 확인하기</summary><p>${esc(chapters[n].historicalFact)}</p></details>`,
      action('again',icon('repeat')+' 다시 선택')+
      action('advance',(review?'결말 확인':n===chapters.length-1?'결말 보기':'다음 장으로')+icon('next'),'primary'),
      'feedback '+(change>0?'warm':change<0?'cool':''))
  }
  function advance() {
    if(modal==='review-result' || state.index===chapters.length-1) ending()
    else openChapter(state.index+1)
  }
  function journal(index=state.index) {
    if(!Number.isInteger(index) || index < 0 || index>state.index) return
    journalPage=index
    const chapter=chapters[index], mask=state.found[index], choice=entry(index)
    const tab=(ch,i)=>`<button data-action="page-${i}" ${i>state.index?'disabled':''}
        aria-current="${i===index?'page':'false'}" aria-label="제${i+1}장 ${ch.year}년">${ch.year}</button>`
    const section=(title,value)=>`<section class="note"><b>${title}</b>
        <p class="${value?'':'subtle'}">${esc(value || '아직 찾지 못했어요.')}</p></section>`
    show('journal','나의 기록장   ·   '+readings()+' / '+chapters.length*2+'건',esc(chapter.title),
      `<nav class="tabs" aria-label="연도별 기록">${chapters.map(tab).join('')}</nav>
       <div class="notes">
         ${section('꿈속의 단서',mask&1?chapter.clue:'')}
         ${section('역사 기록',mask&2?chapter.historicalFact:'')}
         ${choice?section('나의 선택',choice.text+' '+choice.feedback):''}
       </div>
       ${mask&2?references(chapter.sourceIds):''}`,
      action('sources',icon('source')+' 역사 자료실')+
       (state.done?action('review',icon('repeat')+' 다시 선택','primary'):action('close','돌아가기','primary')),
      'wide journal')
  }
  function library() {
    returnTo=modal
    show('sources','역사와 이야기','역사 자료실',
      `<p class="recap">${esc(readingGuide)}</p>
       <p class="subtle">누르면 새 창에서 원문을 열어요. 외부 자료를 보려면 인터넷 연결이 필요해요.</p>
       ${sourceList()}`,
       action('close',returnTo==='journal'?'기록장으로':'닫기','primary'),'wide sources')
  }
  function ending() {
    state.done=true
    setScreen('ending')
    sound()
    const hope=hopeful(), finale=hope?endings.hope:endings.retry
    stage.show('ending',chapters.length-1,light())
    const end=$('ending')
    end.dataset.tone=hope?'hope':'retry'
    end.innerHTML=`<div class="end-block">
        <div class="end-mark">${icon('lamp')}${hope?'다섯 장의 기록을 완성했어요':'기록의 빛이 부족해요'}</div>
        <h2 tabindex="-1">${esc(finale.title)}</h2>
        <p>${esc(finale.text)}</p>
        <div class="history"><b>${esc(epilogue.title)}</b>
          <p>${esc(epilogue.text)}</p>
          <button data-action="epilogue">${icon('source')} 참고 자료 ${icon('next')}</button>
        </div>
        <div class="end-actions">${action('journal',icon('book')+(hope?' 나의 기록장':' 기록장에서 다시 선택'),'primary')}${action('title','처음 화면','quiet')}</div>
      </div>`
    end.querySelector('h2').focus({preventScroll:true})
    persist()
  }
  function help() {
    const keys = names=>names.map(n=>`<kbd>${esc(keyLabel(n))}</kbd>`).join(' ')
    show('help','기록의 빛을 따라서','놀이 방법',
      `<div class="guide">
        <p>${esc(readingGuide)}</p>
        <h3>두 기록을 찾아 등불 앞에서 선택하세요.</h3>
        <p>반짝이는 물건을 누르면 그곳으로 걸어가요. ‘살피기’를 누르면 다음 물건을 찾아가요. 인물이나 이름표를 누르면 가까이 다가가 그 인물의 이야기를 읽을 수 있어요. 가까이에서는 대화 키로 만날 수 있어요. 각 장에서 단서와 역사 기록을 모으고, 두 기록을 바탕으로 답을 골라 보세요.</p>
        <p>기록에 잘 맞는 답을 고르면 등불이 밝아져요. 다섯 번의 선택이 결말을 바꿔요. 결말을 본 뒤 기록장에서 선택을 바꿀 수 있어요.</p>
        <div class="key-guide">
          <span>이동</span><span>← → 또는 ${keys(['left','right'])}</span>
          <span>뛰어오르기</span><span>${keys(['jump'])}</span>
          <span>살피기</span><span>${keys(['inspect'])} 또는 <kbd>Enter</kbd></span>
          <span>인물과 대화</span><span>${keys(['talk'])}</span>
          <span>기록장</span><span>${keys(['journal'])}</span>
          <span>선택지</span><span><kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd></span>
          <span>멈춤 · 닫기</span><span><kbd>Esc</kbd></span>
        </div>
        <p class="subtle">진행 상황은 이 브라우저에 자동 저장돼요. 브라우저의 저장 기능이 꺼져 있으면 창을 닫을 때 기록이 사라져요.</p>
      </div>`,action('close','알겠어요 '+icon('check'),'primary'),'wide')
  }
  const keyNames={left:'왼쪽',right:'오른쪽',jump:'뛰기',inspect:'살피기',talk:'인물 대화',journal:'기록장'}
  function settings(note='') {
    const options=[['audio','배경 음악과 효과음'],['large','읽기 글자 크게'],['contrast','높은 명암 대비'],['reduced','움직임 줄이기']]
    show('settings','화면 · 소리 · 조작','환경 설정',
      `<div class="options">${options.map(([name,label])=>
        `<button role="switch" aria-checked="${prefs[name]}" data-action="toggle-${name}">${label}<i></i></button>`).join('')}</div>
       <h3>조작 키 변경</h3>
       <div class="key-list">${Object.entries(keyNames).map(([name,label])=>
         `<button data-action="bind-${name}">${label}<kbd>${esc(keyLabel(name))}</kbd></button>`).join('')}</div>
       <p id="key-msg" class="subtle" role="status">${note || '바꿀 항목을 누른 뒤 원하는 영문 키나 스페이스 바를 눌러 주세요.'}</p>`,
       action('reset-keys','기본 키로')+action('close',icon('check')+' 완료','primary'),'wide')
  }
  function changePrefs() {
    applyPrefs()
    write(prefsKey,prefs)
    sound()
  }
  function toggle(name) {
    if(!['audio','contrast','large','reduced'].includes(name)) return
    prefs[name]=!prefs[name]
    changePrefs()
    const item=panel.querySelector('[data-action="toggle-'+name+'"]')
    item?.setAttribute('aria-checked', String(prefs[name]))
  }
  function pause() {
    stage.stop()
    persist()
    show('pause','제'+(state.index+1)+'장   ·   '+esc(current().title),'잠시 멈춤',
      `<p class="subtle">${storageOK?'이 브라우저에 진행 상황을 저장했어요.':'이 창을 닫으면 기록이 사라져요.'}</p>
       <div class="pause-list">
        ${action('resume',icon('play')+' 계속하기','primary')}
        ${action('settings',icon('settings')+' 환경 설정')}
        ${action('help',icon('book')+' 놀이 방법')}
        ${document.fullscreenEnabled?action('full',icon(document.fullscreenElement?'small':'full')+(document.fullscreenElement?' 전체 화면 닫기':' 전체 화면')):''}
        ${action('restart',icon('repeat')+' 처음부터')}
        ${action('title',icon('back')+' 처음 화면')}
       </div>`,'','pause')
    song.pause()
  }
  function restart() {
    returnTo=modal
    show('restart','처음부터','새 이야기를 시작할까요?',
       '<p>지금까지 모은 기록과 선택이 사라져요.</p>',
       action('close','취소')+action('new','새로 시작','primary'))
  }
  async function fullscreen() {
    try {
      if(document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch { notice('이 브라우저에서는 전체 화면을 사용할 수 없어요.') }
  }
  document.addEventListener('fullscreenchange',()=>{
    const on=!!document.fullscreenElement
    $('full').innerHTML=icon(on?'small':'full')
    $('full').title=on?'전체 화면 닫기':'전체 화면'
    $('full').setAttribute('aria-label',$('full').title)
    if(modal==='pause') pause()
  })
  function dispatch(name) {
    if(name.startsWith('collect-') && modal==='record') return collect(Number(name.slice(-1)))
    if(name.startsWith('answer-')) return answer(Number(name.slice(-1)))
    if(name.startsWith('page-')) return journal(Number(name.slice(5)))
    if(name.startsWith('toggle-')) return toggle(name.slice(7))
    if(name.startsWith('bind-')) {
      rebinding=name.slice(5)
      panel.querySelectorAll('.key-list button').forEach(row=>row.classList.toggle('binding',row.dataset.action===name))
      $('key-msg').textContent=keyNames[rebinding]+' 동작에 사용할 영문 키나 스페이스 바를 눌러 주세요. Esc로 취소할 수 있어요.'
      return
    }
    switch(name) {
      case 'reset-keys': prefs.keys={...defaults.keys}; changePrefs(); return settings('기본 키로 바꿨어요.')
      case 'again': return question(modal==='review-result')
      case 'advance': return advance()
      case 'title': return title()
      case 'settings': return settings()
      case 'sources': return library()
      case 'epilogue': return show('epilogue','역사 기록',esc(epilogue.title),
        `<p>${esc(epilogue.text)}</p>${sourceList(epilogue.sourceIds)}`,action('close','닫기','primary'))
      case 'help': return help()
      case 'full': return fullscreen()
      case 'journal': return journal(hopeful()?0:state.answers.findIndex((_,i)=>entry(i).lightDelta<2))
      case 'review': return question(true)
      case 'close': case 'resume': return close()
      case 'restart': return restart()
      case 'new': return play(false)
    }
  }
  // Pointer capture lets the player hold a direction with one thumb and jump
  // with the other. Modal transitions and focus loss also release held keys.
  for (const direction of ['left','right']) {
    const control=$(direction)
    let held=null
    control.addEventListener('pointerdown',e=>{
      if(e.button!==0 || !stage.active || held!==null) return
      e.preventDefault()
      sound()
      held=e.pointerId
      control.setPointerCapture(held)
      stage.key(direction,true)
      control.classList.add('held')
    })
    const release=e=>{
      if(held!==e.pointerId) return
      held=null
      stage.key(direction,false)
      control.classList.remove('held')
    }
    for(const event of ['pointerup','pointercancel','lostpointercapture']) control.addEventListener(event,release)
    control.addEventListener('contextmenu',e=>e.preventDefault())
    control.addEventListener('click',e=>{
      if(e.detail!==0 || !stage.active) return
      const rect=$('world').getBoundingClientRect()
      stage.walkAt(direction==='left'?rect.left:rect.right)
    })
  }
  $('world').addEventListener('click',e=>{
    if(stage.active) {
      sound()
      stage.walkAt(e.clientX)
    }
  })
  $('game').addEventListener('click',e=>{
    const control=e.target.closest('button')
    if(!control || control.disabled) return
    sound()
    effect('tap')
    if(control.dataset.spot!==undefined) return travel(Number(control.dataset.spot))
    if(control.dataset.person!==undefined) return visitPerson(Number(control.dataset.person))
    if(control.dataset.action) return dispatch(control.dataset.action)
    switch(control.id) {
      case 'start': return save?restart():play(false)
      case 'continue': return play(true)
      case 'settings': return settings()
      case 'sound': return toggle('audio')
      case 'full': return fullscreen()
      case 'help': return help()
      case 'library': return library()
      case 'close-panel': return close()
      case 'intro-close': $('intro').hidden=true; return
      case 'goal': return travel()
      case 'inspect': return interact()
      case 'jump': return stage.jump()
      case 'pause': return pause()
      case 'journal': return journal()
    }
  })
  function command(code) {
    if(code==='ArrowLeft') return 'left'
    if(code==='ArrowRight') return 'right'
    if(code==='ArrowUp') return 'jump'
    if(code==='Enter' || code==='NumpadEnter') return 'inspect'
    return Object.keys(prefs.keys).find(name=>prefs.keys[name]===code)
  }
  panel.addEventListener('cancel',e=>{e.preventDefault();close()})
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return
    const {code}=e
    if(rebinding) {
      if(code==='Tab') return
      e.preventDefault()
      if(e.repeat) return
      if(code==='Escape') return close()
      if(!/^(Key[A-Z]|Space)$/.test(code)) {
        $('key-msg').textContent='영문 키나 스페이스 바만 사용할 수 있어요.'
        return
      }
      const previous=command(code)
      if(previous) prefs.keys[previous]=prefs.keys[rebinding]
      prefs.keys[rebinding]=code
      changePrefs()
      return settings(keyNames[rebinding]+' 키를 '+keyLabel(rebinding)+'(으)로 바꿨어요.')
    }
    if(e.repeat && ['Enter','NumpadEnter','Space','Escape'].includes(code)) {
      e.preventDefault()
      return
    }
    if(modal && code==='Escape') {e.preventDefault();return close()}
    if((code==='Enter' || code==='NumpadEnter' || code==='Space') &&
       document.activeElement?.matches('button,a,summary') &&
       document.activeElement.matches(':focus-visible')) return
    const op=command(code)
    if(modal) {
      if(e.repeat) return
      if((modal==='question' || modal==='review') && /^(?:Digit|Numpad)[123]$/.test(code)) {
        e.preventDefault()
        return answer(Number(code.slice(-1))-1)
      }
      if(modal==='journal' && op==='journal') return close()
      if(modal==='journal' && (code==='ArrowLeft' || code==='ArrowRight')) {
        e.preventDefault()
        return journal(journalPage+(code==='ArrowLeft'?-1:1))
      }
      if(op==='inspect' && ['result','review-result','record','person','pause','help','epilogue'].includes(modal)) {
        e.preventDefault()
        panel.querySelector('button.primary')?.click()
      }
      return
    }
    if(screen==='title' && (code==='Enter' || code==='NumpadEnter')) {
      e.preventDefault()
      return $(save?'continue':'start').click()
    }
    if(screen==='ending' && op==='journal') {
      e.preventDefault()
      if(!e.repeat) dispatch('journal')
      return
    }
    if(!stage.active) return
    if(code==='Escape') {e.preventDefault();return pause()}
    if(!op) return
    e.preventDefault()
    if(e.repeat) return
    sound()
    if(op==='left' || op==='right') {
      $(op).classList.add('held')
      stage.key(op,true)
    } else if(op==='jump') stage.jump()
    else if(op==='inspect') interact()
    else if(op==='talk') talkNearby()
    else if(op==='journal') journal()
  })
  document.addEventListener('keyup',e=>{
    const op=command(e.code)
    if(op==='left' || op==='right') {
      $(op).classList.remove('held')
      stage.key(op,false)
      if(stage.active) persist()
    }
  })
  window.addEventListener('blur',()=>{
    stage.stop()
    for(const id of ['left','right']) $(id).classList.remove('held')
    persist()
  })
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden) {
      if(stage.active) pause()
      song.pause()
      persist()
    } else sound()
  })
  window.addEventListener('pagehide',persist)
  $('full').hidden=!document.fullscreenEnabled
  applyPrefs()
  title()
})()
