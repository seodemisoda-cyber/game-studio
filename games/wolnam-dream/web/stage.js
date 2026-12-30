// Rendering and movement use a fixed 1280 × 720 coordinate system.
// A chapter plate is cropped once, then tracked at a slower rate than the street.
(() => {
  'use strict'
  const W = 1280, H = 720, WIDTH = 2400
  // Calibrated against the actual illustrated ground/wooden floor in each plate.
  const scenes = [
    {floor:620,zoom:1.30,anchorY:.82,warm:.52,lampX:.20,kind:'outdoor'},
    {floor:624,zoom:1.25,anchorY:.84,warm:.74,lampX:.63,kind:'wood'},
    {floor:615,zoom:1.25,anchorY:.84,warm:.42,lampX:.52,kind:'outdoor'},
    {floor:630,zoom:1.25,anchorY:.84,warm:.68,lampX:.47,kind:'wood'},
    {floor:636,zoom:1.25,anchorY:.84,warm:.88,lampX:.81,kind:'wood'}
  ]
  const CAMERA_MAX = WIDTH - W
  const PLAYER_SCALE = .64, JUMP_SPEED = 430, GRAVITY = 2240
  const spots = [620, 1330, 2080]
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
  const mix = (from, to, delta) => from + (to - from) * delta
  const asset = path => window.WOLNAM_FILES ? window.WOLNAM_FILES[path] : 'assets/' + path
  const img = {}
  const fetchImage = name => {
    const path = asset(name)
    if (!path || img[name]) return
    const image = new Image()
    image.decoding = 'async'
    image.onload = () => { img[name] = image }
    image.src = path
  }
  const bg = n => 'bg-' + String(n + 1).padStart(2, '0') + '.webp'
  const atlas = 'player-atlas.webp'
  const hero = 'player-portrait.webp'
  const mentor = 'lee-portrait.webp'
  const props = [1,2,5,4,2]
  const ui = 'ui-atlas.webp'
  const npcAtlas = 'npc-atlas.webp'
  const spark = document.createElement('canvas')
  spark.width = spark.height = 256
  const s = spark.getContext('2d')
  const glow = s.createRadialGradient(128,128,0,128,128,128)
  glow.addColorStop(0, '#fff3bbd8')
  glow.addColorStop(.17, '#ffbe6882')
  glow.addColorStop(.42, '#ffa95436')
  glow.addColorStop(1, '#ff913000')
  s.fillStyle = glow
  s.fillRect(0,0,256,256)
  // Radial texture reused for contact shadows (soft, unlike flat black ellipses).
  const shadowTexture = document.createElement('canvas')
  shadowTexture.width=shadowTexture.height=128
  const sh=shadowTexture.getContext('2d')
  const shadowGradient=sh.createRadialGradient(64,64,1,64,64,64)
  shadowGradient.addColorStop(0,'rgba(8,12,18,.88)')
  shadowGradient.addColorStop(.36,'rgba(9,14,19,.55)')
  shadowGradient.addColorStop(.77,'rgba(10,15,20,.17)')
  shadowGradient.addColorStop(1,'rgba(10,15,20,0)')
  sh.fillStyle=shadowGradient
  sh.fillRect(0,0,128,128)
  function create(canvas, callbacks) {
    const ctx = canvas.getContext('2d', {alpha: false})
    const dpr = clamp(Math.max(1, innerWidth / W * devicePixelRatio), 1, 1.5)
    canvas.width = Math.floor(W*dpr)
    canvas.height = Math.floor(H*dpr)
    ctx.scale(dpr,dpr)
    ctx.imageSmoothingQuality = 'high'
    const keys = new Set()
    const markers = document.getElementById('objects')
    const peopleLayer = document.getElementById('people')
    const data = window.WOLNAM
    const p = {x: 192, vx:0, y:0, vy:0, facing:1, stride:0, camera:0}
    let time = 0, last = 0, scene = 'title', busy = false, slow = false
    let chapter = 0, light = .22, target = light, found = 0, pose = 0
    let destination = null, aim = null, flare = 0, reaction = 0
    const dust = []
    const cut = [227, 216, 207, 216, 212, 203, 192, 201]
    const baseline = [457,451,452,452,454,315,441,452]
    const npcCenter = [226,195,225,209,221,207,200,208]
    const npcFeet = [462,461,462,461,463,463,462,462]
    const sceneInfo=()=>scenes[chapter]||scenes[0]
    const floor=()=>sceneInfo().floor
    const localLight=(x)=>Math.exp(-Math.pow((x-W*sceneInfo().lampX)/410,2))
    function shadow(x,y,r,depth=0,air=0) {
      const radius=r*(1+Math.min(45,air)*.003)
      ctx.save()
      ctx.globalAlpha=(.72+localLight(x)*.12)*Math.max(.48,1-air*.009)
      ctx.drawImage(shadowTexture,x-radius,y-10-depth*.04,radius*2,25+depth*.09)
      if(air<2) {
        ctx.globalAlpha=.48
        ctx.drawImage(shadowTexture,x-r*.45,y-4,r*.9,10)
      }
      ctx.restore()
    }
    // The world as a whole receives a shared evening grade after foreground drawing.
    function grade() {
      const darkness=.23+.19*(1-light)
      ctx.fillStyle='rgba(7,18,35,' + darkness*(1-light) + ')'
      ctx.fillRect(0,0,W,H)
      const warm=sceneInfo().warm
      ctx.fillStyle='rgba(255,199,130,'+(.035+.065*light)*warm+')'
      ctx.fillRect(0,0,W,H)
      const edge=ctx.createRadialGradient(W*.51,H*.47,290,W*.51,H*.47,830)
      edge.addColorStop(0,'#09142400')
      edge.addColorStop(1,'rgba(3,11,20,'+(.35-.15*light)+')')
      ctx.fillStyle=edge
      ctx.fillRect(0,0,W,H)
    }
    function playerFilter(x) {
      const illumination=localLight(x)
      return 'brightness('+(.87+.08*illumination+.07*light)+') saturate('+(.83+.11*light)+') sepia('+(.035+.075*sceneInfo().warm)+')'
    }

    function shade(x,y,r,a) {
      if (a<=0) return
      ctx.save()
      ctx.globalAlpha = Math.min(1, a)
      ctx.globalCompositeOperation = 'screen'
      ctx.drawImage(spark, x-r, y-r, r*2, r*2)
      ctx.restore()
    }
    function background() {
      const title = scene === 'title'
      const picture = img[bg(chapter)] || img[bg(0)]
      if (picture) {
        const cover = Math.max(W / picture.width, H / picture.height)
        const rate = title ? 1.03 : sceneInfo().zoom
        const anchor = title ? .5 + .35*Math.sin(time*.11) : p.camera / CAMERA_MAX
        const w = picture.width * cover * rate, h = picture.height * cover * rate
        ctx.drawImage(picture, (W-w)*anchor, (H-h)*(title?.82:sceneInfo().anchorY), w,h)
      } else {
        const wash = ctx.createLinearGradient(0,0,0,H)
        wash.addColorStop(0,'#0a1c2c')
        wash.addColorStop(.7,'#6d6b68')
        wash.addColorStop(1,'#293035')
        ctx.fillStyle=wash
        ctx.fillRect(0,0,W,H)
      }
      const dim = title ? .22 : .16 * (1 - light)
      ctx.fillStyle = 'rgba(6,20,39,' + dim + ')'
      ctx.fillRect(0,0,W,H)
      if (!title) {
        const sunlight = .05 + Math.max(0,light-.25) * .49
        shade(W*sceneInfo().lampX,220,620,sunlight)
      }
      if(title) {
        const edge=ctx.createRadialGradient(640,335,230,640,335,815)
        edge.addColorStop(0,'#05102000');edge.addColorStop(1,'#020b16a8')
        ctx.fillStyle=edge;ctx.fillRect(0,0,W,H)
      }
    }
    function portrait() {
      const title = scene==='title'
      const art = img[title ? hero : mentor]
      if (!art) {
        if (title) drawActor(0, 945, 629, .82, -1)
        return
      }
      // Portraits are separate illustrations. Keep each intact and mask only its
      // lower edge into the grounding shadow.
      const h = title ? 648 : 602
      const w = h * art.width / art.height
      const x = (title ? 961 : 973) - w/2
      shade(x+w*.38,245,425, title ? .3 : .7*light)
      ctx.drawImage(art, x,H-h, w,h)
      if (!title && light < .4) {
        ctx.fillStyle = 'rgba(7,18,31,' + (.4-light) + ')'
        ctx.fillRect(0,0,W,H)
      }
      const wash = ctx.createLinearGradient(0,480,0,720)
      wash.addColorStop(0,'#07121f00')
      wash.addColorStop(1,'#08121fe6')
      ctx.fillStyle=wash
      ctx.fillRect(0,480,W,240)
    }
    function drawActor(frame,x,y,scale,facing,stretch=1) {
      const image = img[atlas]
      if (!image) return
      const w = image.width/4, h = Math.floor(image.height/2)
      ctx.save()
      ctx.translate(x,y)
      ctx.scale(scale*facing,scale*stretch)
      if(scene==='play') ctx.filter=playerFilter(x)
      ctx.drawImage(image,(frame%4)*w,frame>=4?h:0,w,h,-cut[frame],-baseline[frame],w,h)
      ctx.restore()
    }
    function actor() {
      const x = p.x-p.camera
      shadow(x,floor()+1,51,0,-p.y)
      const moving = Math.abs(p.vx)>12
      const airborne = p.y < -.5
      const frame = airborne ? (p.y < -18 && Math.abs(p.vy)<270 ? 5 : 4) : pose || (moving ? 1 + Math.floor(p.stride)%4 : 0)
      const y = floor() + p.y
      // Grounded idle breathing, restrained takeoff/landing compression.
      const stretch=airborne ? 1 : pose ? 1 : moving ? 1+Math.sin(p.stride*Math.PI)*.008 : 1+(slow?0:Math.sin(time*2.1)*.004)
      drawActor(frame,x,y,PLAYER_SCALE,p.facing,stretch)
    }
    function people() {
      const list = data.chapters[chapter].people || []
      const sheet = img[npcAtlas]
      // Back-to-front depth: both body and its contact shadow follow the floor.
      list.map((person,index)=>({person,index})).sort((a,b)=>b.person.depth-a.person.depth).forEach(({person,index}) => {
        const x = person.x-p.camera
        const y = floor()-person.depth
        const cast = data.cast[person.id]
        const button = peopleLayer.children[index]
        const visible=x>-135 && x<W+135
        if(button) {
          button.hidden=!visible
          if(visible) {
            const top = y - person.scale*449 - 26
            button.style.left=x/W*100+'%'
            button.style.top=top/H*100+'%'
            button.style.height=(y-top+12)/H*100+'%'
            button.style.zIndex=String(100-Math.round(person.depth))
            button.classList.toggle('near',Math.abs(p.x-person.x)<153)
          }
        }
        if(!visible || !sheet || !cast) return
        const cellW=sheet.width/4, cellH=Math.floor(sheet.height/2), frame=cast.frame
        const facing=Math.abs(p.x-person.x)<170?(p.x<person.x?-1:1):person.facing
        const breath=slow?0:Math.sin(time*1.5+index)*.004
        const glance=slow?0:Math.sin(time*.46+index*2.1)
        const turn=Math.abs(p.x-person.x)<170?facing:(glance<-.78?-person.facing:person.facing)
        shadow(x,y+1,42,person.depth)
        ctx.save()
        ctx.translate(x,y)
        ctx.scale(person.scale*turn,person.scale*(1+breath))
        ctx.filter=playerFilter(x)
        ctx.drawImage(sheet,(frame%4)*cellW,frame>=4?cellH:0,cellW,cellH,
          -npcCenter[frame],-npcFeet[frame],cellW,cellH)
        ctx.restore()
      })
    }
    function hotspot(index) {
      const x = spots[index]-p.camera
      const button = markers.children[index]
      const complete = !!(found & (1<<index))
      if (x < -112 || x > W+112) {
        if (button) button.hidden = true
        return
      }
      const gate = index === 2
      const ready = !gate || found===3
      const near = Math.abs(p.x-spots[index]) < 144
      const pulse = Math.sin(time*2.7+index)
      const ground=floor()-4
      const h=gate?100:78
      const y=ground-h*.43
      if (button) {
        button.hidden = false
        button.style.left = x/W*100+'%'
        button.style.top = (y - (gate ? 74 : 57))/H*100+'%'
        button.classList.toggle('near',near)
      }
      if (complete) return
      shadow(x,ground+1,35)
      shade(x,y,gate?132:82,ready ? .57+pulse*.09 : .18)
      if (ready) {
        for(let a=0;a<8;a++) {
          const phase = (time*.4 + a*.173)%1
          const px = x + Math.sin(a*26+time*1.4)*48
          const py = ground - phase*(gate?144:92)
          ctx.fillStyle='rgba(255,230,154,'+Math.sin(Math.PI*phase)+')'
          ctx.fillRect(px,py,2.1,2.1)
        }
      }
      const cell = gate ? 0 : index === 1 ? 3 : props[chapter]
      const item = img[ui]
      if (item) {
        const width = Math.floor(item.width/3), height = Math.floor(item.height/2)
        const w = h*width/height
        ctx.save()
        ctx.filter=playerFilter(x)
        const foot=[.94,.84,.95,.96,.91,.96][cell]
        ctx.drawImage(item,cell%3*width+2,cell>=3?height+2:2,width-4,height-4,x-w/2,ground-h*foot,w,h)
        ctx.restore()
      } else {
        ctx.save()
        ctx.translate(x,y)
        ctx.rotate(gate?0:-.17)
        ctx.fillStyle=gate?'#f2b25d':'#f3e2ba'
        ctx.strokeStyle='#61361f'
        ctx.lineWidth=3
        ctx.fillRect(-26,-33,52,66)
        ctx.strokeRect(-26,-33,52,66)
        for(let k=-19;k<20;k+=10) {
          ctx.fillStyle=gate?'#fff3a8':'#926c4d'
          ctx.fillRect(-16,k,29,3)
        }
        ctx.restore()
      }
    }
    function atmosphere() {
      for (let i=0;i<68;i++) {
        const front = i%7===0
        const size = front ? 3.3 : 1+i%3*.4
        const drift = time*(front?23:8)
        const px = ((241*i+drift-p.camera*(front?1.25:.29)+4200)%1400)-60
        const py = ((i*167+(front?1:-1)*drift+Math.sin(time+i)*9)%800+800)%800-40
        const alpha = (.65+.28*Math.sin(i+time*1.3))*(front?.6:.8)
        ctx.fillStyle='rgba(255,222,152,'+alpha+')'
        if(front){
          ctx.beginPath()
          ctx.ellipse(px,py,size*1.9,size*.56,Math.sin(i+time),0,2*Math.PI)
          ctx.fill()
        } else ctx.fillRect(px,py,size,size)
      }
      for (const speck of dust) {
        const age = time-speck.t
        ctx.fillStyle='rgba(250,217,154,' + Math.max(0,.64-age*1.4) + ')'
        ctx.beginPath()
        ctx.arc(speck.x-p.camera+age*speck.v,floor()-3-age*speck.h,2.2+age*3,0,Math.PI*2)
        ctx.fill()
      }
      while(dust.length && time-dust[0].t > .5) dust.shift()
    }
    function stop() {
      keys.clear()
      p.vx = 0
      aim = destination = null
    }
    function step() {
      callbacks.effect('step')
      if (slow || sceneInfo().kind==='wood') return
      for(let n=0;n<3;n++){
        dust.push({t:time,x:p.x-p.facing*18,v:-p.facing*(12+n*18),h:12+n*21})
      }
    }
    function move(dt) {
      let travel = Number(keys.has('right'))-Number(keys.has('left'))
      if(destination !== null){
        travel = Math.sign(destination-p.x)
        if(Math.abs(destination-p.x)<4) {
          p.x=destination
          p.vx=0
          travel=0
          if(!p.y){
            const arrived=aim
            destination=aim=null
            if(arrived!==null) {
              const person = arrived.kind==='person' ? data.chapters[chapter].people[arrived.index] : null
              p.facing = p.x<(person ? person.x : spots[arrived.index]) ? 1:-1
              if(person) callbacks.meet(arrived.index)
              else callbacks.inspect(arrived.index)
              return
            }
          }
        }
      }
      const speed = travel*278
      p.vx = mix(p.vx,speed,1-Math.exp(-dt*(travel ? 18 : 25)))
      if(Math.abs(p.vx)<.65) p.vx=0
      if(travel) p.facing=travel
      const dist = destination===null ? dt*p.vx :
        Math.sign(p.vx)*Math.min(Math.abs(destination-p.x),dt*Math.abs(p.vx))
      const before=p.x
      p.x=clamp(p.x+dist,58,WIDTH-58)
      if(p.x===before && (p.x<=58 || p.x>=WIDTH-58)) p.vx=0
      if(p.y || p.vy) {
        p.y += p.vy*dt + .5*GRAVITY*dt*dt
        p.vy += dt*GRAVITY
        if(p.y>=0){p.y=p.vy=0;step()}
      } else {
        const old = Math.floor(p.stride/2)
        p.stride += Math.abs(p.x-before)/44
        if(Math.floor(p.stride/2)!==old) step()
      }
      const next = clamp(p.x - W*.4,0,CAMERA_MAX)
      p.camera=slow ? next : mix(p.camera,next,1-Math.exp(-dt*8.8))
    }
    function frame(ms) {
      const dt = last ? clamp((ms-last)*.001,0,.05) : 1/60
      last = ms
      if (!slow && !busy) time+=dt
      if(scene==='play' && !busy) move(dt)
      light = slow ? target : mix(light,target,1-Math.exp(-dt*2.5))
      background()
      if(scene==='play'){
        people()
        for(let n=0;n<3;n++) hotspot(n)
        actor()
        grade()
      } else portrait()
      atmosphere()
      if(flare>0 && !slow) {
        shade(p.x-p.camera,floor()-86,240+(1-flare)*440,flare*.63)
        flare=Math.max(0,flare-dt*1.4)
      }
      if(reaction>0 && !slow){
        ctx.fillStyle='rgba(4,14,30,'+reaction*.4+')'
        ctx.fillRect(0,0,W,H)
        reaction=Math.max(0,reaction-dt*.95)
      }
      requestAnimationFrame(frame)
    }
    function show(view,index,level,x=192) {
      stop()
      scene=view
      chapter=index
      pose=flare=reaction=0
      target=light=level
      Object.assign(p,{x,vx:0,vy:0,y:0,stride:0,facing:1,camera:clamp(x-W*.4,0,CAMERA_MAX)})
      dust.length=0
      markers.hidden=view!=='play'
      peopleLayer.hidden=view!=='play'
    }
    for(const name of [bg(0),atlas,hero,mentor,ui,npcAtlas]) fetchImage(name)
    data.chapters.slice(1).forEach((_,i)=>fetchImage(bg(i+1)))
    requestAnimationFrame(frame)
    return {
      show, stop, positions:spots,
      get x(){ return Math.round(p.x) },
      get active(){ return scene==='play' && !busy },
      set busy(value){ busy=value; if(value) stop() },
      set reduced(value){ slow=value },
      set pose(value){ pose=value },
      set clues(mask){ found=mask },
      set light(level){
        if(level>target) flare=1
        if(level<target) reaction=1
        target=level
      },
      key(direction,on) {
        if(on){destination=aim=null;keys.add(direction)}
        else keys.delete(direction)
      },
      jump(){
        if(!busy && !p.y && !p.vy) {p.vy=-JUMP_SPEED;callbacks.effect('step')}
      },
      walk(index) {
        stop()
        aim={kind:'spot',index}
        destination=spots[index]+(p.x>spots[index] ? 112:-112)
      },
      walkPerson(index) {
        const person=data.chapters[chapter].people[index]
        if(!person) return
        stop()
        aim={kind:'person',index}
        destination=clamp(person.x+(p.x>person.x?127:-127),58,WIDTH-58)
      },
      walkAt(clientX) {
        stop()
        const rect=canvas.getBoundingClientRect()
        destination=clamp((clientX-rect.left)*W/rect.width+p.camera,58,WIDTH-58)
      }
    }
  }
  window.WolnamStage = {create,asset}
})()
