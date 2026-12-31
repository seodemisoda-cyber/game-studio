/* Wolnam's independent 3D travel scenes: original rig, procedural scenery, local assets only.
 * World units are metres, right-handed Y-up, forward -Z. The visual design is a
 * stylised historic approximation, not a reconstruction of a particular 1904 building.
 * All locomotion and collision rules are independent from WebGL and the story controller.
 */
(() => {
'use strict'
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
// Distances are metres. A complete left-right gait spans 1.20m; stance occupies
// 60 percent of the cycle so each grounded sole moves .72m relative to the pelvis.
const STRIDE=1.20,STANCE=.60,HALF_STEP=STRIDE*STANCE/2,PACE=1.55;
const ROUTES={
 street:{start:[-.7,11],target:[0,-15.25],name:'청년회 입구',bounds:[-4.35,4.35,-16,13],obstacles:[[-4.5,-3.25,1.6,3.4],[3.4,4.5,-7.5,-5.5]],width:10},
 courtyard:{start:[-3.35,8.3],target:[4.1,-12.3],name:'배움터',bounds:[-6.1,6.1,-15,10],obstacles:[[-1.8,1.65,-5.5,-1.75],[-5.9,-4.2,-8.1,-5.4],[2.6,4.7,2.1,3.75]],width:14},
 federation:{start:[-3.35,8.3],target:[4.1,-12.3],name:'모임방',bounds:[-6.1,6.1,-15,10],obstacles:[[-1.8,1.65,-5.5,-1.75],[-5.9,-4.2,-8.1,-5.4],[2.6,4.7,2.1,3.75]],width:14},
 school:{start:[-3.35,8.3],target:[4.1,-12.3],name:'배움터 교실',bounds:[-6.1,6.1,-15,10],obstacles:[[-1.8,1.65,-5.5,-1.75],[-5.9,-4.2,-8.1,-5.4],[2.6,4.7,2.1,3.75]],width:14},
 archive:{start:[-3.35,8.3],target:[4.1,-12.3],name:'기록방',bounds:[-6.1,6.1,-15,10],obstacles:[[-1.8,1.65,-5.5,-1.75],[-5.9,-4.2,-8.1,-5.4],[2.6,4.7,2.1,3.75]],width:14}
};
const routeName=route=>Object.hasOwn(ROUTES,route)?route:'street';
const isHall=route=>route==='federation'||route==='archive';
const INTERACTION_RANGE=1.65;
// These optional conversations and objects belong to the fictional scene, never
// archival quotations, historical fact tokens, or prerequisites to the route goal.
// Dynamic talk markers follow actual ambient characters without teleporting them.
const INTERACTIONS={
 street:[
  {id:'street-student',label:'책을 든 청년',kind:'talk',npc:'student',speaker:'지나가던 청년',text:'낮에는 일하고 저녁에 배울 곳을 찾고 있지요. 한결 씨도 함께 오실래요?'},
  {id:'street-vendor',label:'가게 앞 상인',kind:'talk',npc:'vendor',speaker:'상인',text:'오늘도 길에서 만난 사람들의 이야기를 듣는구나. 조심해서 다녀오렴.'},
  {id:'street-jars',label:'담장 곁 항아리',kind:'inspect',at:[3.3,-6.25],height:1.05,speaker:'한결',text:'가게와 집을 오가는 사람들의 손길이 묻은 물건이다. 이야기에는 이런 평범한 하루도 담겨야겠다.'}
 ],
 courtyard:[
  {id:'court-student',label:'배우러 온 청년',kind:'talk',npc:'student',speaker:'청년',text:'저는 셈을 조금 배웠어요. 글을 잘 아는 분과 서로 가르치면 좋겠지요?'},
  {id:'court-tree',label:'마당의 나무',kind:'inspect',at:[-2.45,-3.35],height:1.25,speaker:'한결',text:'나무 그늘 아래서도 이야기를 나눌 수 있겠다. 누구에게나 앉을 자리가 있으면 좋겠어.'},
  {id:'court-lantern',label:'배움터 등불',kind:'inspect',at:[-4.85,-11.8],height:2.22,speaker:'한결',text:'해가 저물어도 빛이 남아 있다. 늦게 오는 사람도 문을 찾을 수 있겠어.'}
 ],
 federation:[
  {id:'federation-visitor',label:'다른 고을에서 온 청년',kind:'talk',npc:'visitor',speaker:'모임에 온 청년',text:'처음 만나는 분들이 많아요. 서로 다른 곳의 이야기를 듣고 돌아가고 싶습니다.'},
  {id:'federation-tree',label:'나무 아래 긴 의자',kind:'inspect',at:[-2.45,-3.35],height:1.15,speaker:'한결',text:'함께 앉아 이야기할 곳이다. 편지를 보내기 전 생각을 모으기에 알맞겠어.'},
  {id:'federation-entrance',label:'벽돌 회관의 입구',kind:'inspect',at:[2.35,-13.35],height:1.62,speaker:'한결',text:'회관에 불이 켜져 있다. 오늘은 만날 사람들의 이야기를 먼저 듣고 싶다.'}
 ],
 school:[
  {id:'school-student',label:'배울 것을 적는 청년',kind:'talk',npc:'student',speaker:'공부하러 온 청년',text:'학교 문이 모두에게 열리면 얼마나 좋을까요? 저는 오늘 배운 글을 집에서도 읽어 드릴 거예요.'},
  {id:'school-tree',label:'나무 아래 작은 책상',kind:'inspect',at:[-2.45,-3.35],height:1.15,speaker:'한결',text:'펼친 공책 두 권이 나란히 있다. 서로 아는 것을 나누며 배우는 모습이 떠오른다.'},
  {id:'school-stall',label:'나눔 책 상자',kind:'inspect',at:[4.95,2.95],height:1.20,speaker:'한결',text:'책과 종이를 조금씩 모은 상자가 있다. 작은 물건도 다음 사람의 배움에 도움이 되겠지.'}
 ],
 archive:[
  {id:'archive-visitor',label:'기록을 나누러 온 청년',kind:'talk',npc:'visitor',speaker:'모임에 온 청년',text:'생각이 다르다고 해서 기록에서 지우면 안 되겠지요. 오늘 들은 말을 꼼꼼히 남기겠습니다.'},
  {id:'archive-tree',label:'마당의 기록 책상',kind:'inspect',at:[-2.45,-3.35],height:1.15,speaker:'한결',text:'빈 종이들이 놓여 있다. 서로 다른 이야기도 함께 기록할 수 있도록 자리를 마련한 모양이다.'},
  {id:'archive-entrance',label:'기록방 입구의 등불',kind:'inspect',at:[2.35,-13.35],height:1.62,speaker:'한결',text:'문 너머 사람들이 기다리고 있다. 오늘 어떤 말을 기록하게 될까?'}
 ]
};
const DIR=['up','down','left','right'];
const smoothstep=t=>t*t*(3-2*t);
const angleDelta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
// Preserve normal forward/diagonal pace, but settle body orientation before
// starting a sharp sideways/backward step. No physical inertia after key-up.
const turnPace=error=>1-.88*smoothstep(clamp((Math.abs(error)-Math.PI/4)/(Math.PI*.55),0,1));
// Small asymmetrical breathing and weight shifts; the vertex mask leaves both
// feet unchanged. Values are metres, not global actor motion.
function idleMotion(time,index,weight,reduced=false){
 const amount=reduced?0:1-clamp(weight,0,1),phase=time*TAU/(3.8+index*.41)+index*1.79;
 return [amount*.008*Math.sin(phase*.57),amount*.006*Math.sin(phase),amount*.007*Math.sin(phase+1.05)];
}
// Separate the root travel metric from the presentation clip phase. Short
// strides during acceleration/turns and a brief double-support settle prevent
// full-length strides on tiny translations. Turning contributes virtual foot
// travel but NEVER moves the world root or advances the destination.
const wrap01=v=>((v%1)+1)%1;
const newLocomotion=phase=>({posePhase:wrap01(phase),strideScale:.36,gaitWeight:0,lean:[0,0,0]});
function advanceLocomotion(m,delta,rotation,dt,preferred=PACE,scale=1){
 const speed=delta/dt,angular=rotation/dt,actual=clamp(speed/preferred,0,1);
 // Approximate short pivot steps; the walk palette is reused rather than
 // claiming a dedicated captured turn animation.
 const turn=clamp(Math.abs(angular)/5,0,1),activity=Math.max(clamp(speed/.48,0,1),turn*.72);
 const targetStride=clamp(.34+.66*actual,.34,1);
 m.strideScale=lerp(m.strideScale,targetStride,1-Math.exp(-dt*15));
 m.gaitWeight=lerp(m.gaitWeight,activity,1-Math.exp(-dt*(activity>m.gaitWeight?16:10)));
 if(delta>1e-7||Math.abs(rotation)>1e-5){
  const effective=delta+Math.abs(rotation)*.18*scale*(1-actual*.55);
  m.posePhase=wrap01(m.posePhase+Math.min(dt*2.1,effective/(STRIDE*scale*m.strideScale)));
 }else if(m.gaitWeight>.012){
  // Finish the current lift toward the next interval where both feet are
  // down (0.05 or 0.55) as the stride is shortened to idle.
  const goal=Math.ceil((m.posePhase-.05-1e-8)*2)/2+.05;
  const gap=Math.max(0,goal-m.posePhase);
  m.posePhase=wrap01(m.posePhase+Math.min(gap,dt*1.8));
 }
 if(activity===0&&m.gaitWeight<.006){m.gaitWeight=0;m.posePhase=m.posePhase<.30||m.posePhase>=.80?.05:.55;}
 const leanTarget=[clamp(angular*.006,-.024,.024),0,-actual*.032];
 m.lean=m.lean.map((v,i)=>lerp(v,leanTarget[i],1-Math.exp(-dt*12)));
 return m;
}
const CROWD={
 street:[
  {id:'student',a:[-2.42,6.3],b:[-2.22,3.65],offset:.12,heading:1,pace:.76,scale:.98,model:'walker'},
  {id:'visitor',a:[2.38,-.8],b:[2.28,6.8],offset:.64,heading:1,pace:.86,scale:1.05,model:'walker'},
  {id:'vendor',at:[-2.83,2.5],yaw:1.32,scale:1.01,model:'merchant'}],
 courtyard:[
  {id:'student',a:[-4.77,.05],b:[-4.77,5.9],offset:.58,heading:-1,pace:.77,scale:.98,model:'walker'},
  {id:'visitor',a:[2.35,-9.5],b:[2.40,.1],offset:.76,heading:-1,pace:.82,scale:1.05,model:'walker'},
  {id:'vendor',at:[3.68,4.47],yaw:-1.45,scale:1.01,model:'merchant'}],
 federation:[
  {id:'student',a:[-4.77,.05],b:[-4.77,5.9],offset:.58,heading:-1,pace:.78,scale:.98,model:'walker'},
  {id:'visitor',a:[2.35,-9.5],b:[2.40,.1],offset:.72,heading:-1,pace:.84,scale:1.05,model:'walker'},
  {id:'vendor',at:[3.68,4.47],yaw:-1.45,scale:1.01,model:'merchant'}]
};
// Choreographed, continuous ambient motion. Walkers yield at close range and
// turn in place at route ends: no teleporting, no immersion-breaking sliders.
function makeCrowd(route){
 const npcs=(CROWD[route==='school'?'courtyard':route==='archive'?'federation':route]||CROWD.street).map((n,i)=>{
  const len=n.a?Math.hypot(n.b[0]-n.a[0],n.b[1]-n.a[1]):0,u=n.a?n.offset:0,
   dx=n.a?n.b[0]-n.a[0]:0,dz=n.a?n.b[1]-n.a[1]:0;
  return {...n,baseYaw:n.yaw,index:i,len,dist:u*len,dx,dz,x:n.a?lerp(n.a[0],n.b[0],u):n.at[0],z:n.a?lerp(n.a[1],n.b[1],u):n.at[1],yaw:n.a?Math.atan2(dx*n.heading,-dz*n.heading):n.yaw,phase:i*.29,travelled:0,velocity:0,weight:0,turnPause:0,lookYaw:null,clock:i*1.33,motion:newLocomotion(i*.29)};
 });
 function step(dt,x,z,reduced){for(const n of npcs){
  if(!reduced)n.clock+=dt;
  if(!n.a){
   const range=Math.hypot(x-n.x,z-n.z),target=range<2.4?Math.atan2(x-n.x,-(z-n.z)):n.baseYaw;
   if(!reduced)n.yaw+=angleDelta(target,n.yaw)*(1-Math.exp(-dt*2.4));
   // A restrained beckoning/working gesture, not constant repetitive waving.
   n.phase=(n.clock/6.5)%1;n.weight=reduced?0:1;continue;
  }
  const near=Math.hypot(x-n.x,z-n.z),turning=n.turnPause>0,oldYaw=n.yaw;
  n.turnPause=Math.max(0,n.turnPause-dt);
  const target=turning&&n.lookYaw!==null?n.lookYaw:Math.atan2(n.dx*n.heading,-n.dz*n.heading);
  if(!turning)n.lookYaw=null;
  if(!reduced)n.yaw+=angleDelta(target,n.yaw)*(1-Math.exp(-dt*5.4));
  const wanted=reduced||turning?0:n.pace*smoothstep(clamp((near-.77)/.63,0,1));
  n.velocity=reduced?0:lerp(n.velocity,wanted,1-Math.exp(-dt*(wanted>n.velocity?4.8:8.5)));
  if(n.velocity<.012)n.velocity=0;
  let advance=n.velocity*dt;
  const candidate=clamp(n.dist+n.heading*advance,0,n.len),px=lerp(n.a[0],n.b[0],candidate/n.len),pz=lerp(n.a[1],n.b[1],candidate/n.len);
  // Do not walk through the player, even if he stops directly ahead.
  if(Math.hypot(px-x,pz-z)<.65&&Math.hypot(px-x,pz-z)<near)advance=0;
  const before=n.dist;n.dist=clamp(n.dist+n.heading*advance,0,n.len);
  const delta=Math.abs(n.dist-before);
  n.x=lerp(n.a[0],n.b[0],n.dist/n.len);n.z=lerp(n.a[1],n.b[1],n.dist/n.len);
  n.travelled+=delta;n.phase=(n.travelled/(STRIDE*n.scale)+n.index*.29)%1;
  if(!turning&&(n.heading===1?n.dist>=n.len-1e-6:n.dist<=1e-6)){
   n.heading*=-1;n.turnPause=.78;n.velocity=0;
  }
  if(reduced)n.motion=newLocomotion(n.phase);else advanceLocomotion(n.motion,delta,angleDelta(n.yaw,oldYaw),dt,n.pace,n.scale);
  n.weight=n.motion.gaitWeight;
 }}
 function face(id,x,z){const n=npcs.find(a=>a.id===id);if(!n)return;
  n.yaw=Math.atan2(x-n.x,-(z-n.z));n.lookYaw=n.yaw;n.weight=0;n.motion=newLocomotion(n.phase);n.velocity=0;n.turnPause=Math.max(n.turnPause,1.10);
 }
 return {step,face,get:()=>npcs.map(({id,index,model,x,z,yaw,phase,velocity,weight,travelled,scale,motion})=>({id,index,model,x,z,yaw,phase,velocity,weight,travelled,scale,posePhase:model==='merchant'?phase:motion.posePhase,strideScale:model==='merchant'?1:motion.strideScale,lean:motion.lean.slice()})),canMove:(a,b,x,z)=>npcs.every(n=>{
   const d=Math.hypot(a-n.x,b-n.z);return d>=.48||d>=Math.hypot(x-n.x,z-n.z)-1e-7;
  })};
}
function gaitSample(phase,side=1){
 const p=((phase+(side===1?.5:0))%1+1)%1,stance=p<STANCE,u=stance?p/STANCE:(p-STANCE)/(1-STANCE);
 return {stance,z:stance?lerp(-HALF_STEP,HALF_STEP,u):lerp(HALF_STEP,-HALF_STEP,smoothstep(u)),lift:stance?0:.115*Math.sin(Math.PI*u),portion:u};
}
function listInteractions(route='street'){
 return INTERACTIONS[routeName(route)].map(({at,npc,height,...p})=>({...p,completed:false}));
}
function makeSimulation(route='street',{completedInteractions=[]}={}){
 route=routeName(route);
 const map=ROUTES[route],crowd=makeCrowd(route),points=INTERACTIONS[route];
 const completed=new Set(Array.isArray(completedInteractions)?completedInteractions.filter(id=>points.some(p=>p.id===id)):[]);
 let x=map.start[0],z=map.start[1],yaw=0,phase=0,travelled=0,velocity=0,arrived=false,moving=false,gaitWeight=0,reduced=false;
 const motion=newLocomotion(.05);
 const totalDistance=Math.hypot(map.start[0]-map.target[0],map.start[1]-map.target[1]);
 let pressed=new Set;
 const radius=.29,baseSpeed=PACE;
 function free(a,b){
  const [minX,maxX,minZ,maxZ]=map.bounds;
  if(a<minX+radius||a>maxX-radius||b<minZ+radius||b>maxZ-radius)return false;
  return !map.obstacles.some(([l,r,t,d])=>a>l-radius&&a<r+radius&&b>t-radius&&b<d+radius)&&crowd.canMove(a,b,x,z);
 }
 const distance=()=>Math.hypot(x-map.target[0],z-map.target[1]);
 function interactions(npcs=crowd.get()){
  return points.map(({at,npc,height,...p})=>{
   const actor=npc&&npcs.find(a=>a.id===npc),pos=actor?[actor.x,actor.z]:at;
   return {...p,x:pos[0],z:pos[1],height:actor?1.85*actor.scale+.15:height,distance:Math.hypot(x-pos[0],z-pos[1]),completed:completed.has(p.id)};
  });
 }
 function nearest(entries){return arrived?null:entries.filter(p=>!p.completed&&p.distance<=INTERACTION_RANGE).sort((a,b)=>a.distance-b.distance)[0]||null;}
 function interact(id){
  if(arrived)return null;
  const entries=interactions(),point=id===undefined?nearest(entries):entries.find(p=>p.id===id&&!p.completed&&p.distance<=INTERACTION_RANGE);
  if(!point)return null;
  completed.add(point.id);pressed.clear();velocity=0;moving=false;gaitWeight=0;Object.assign(motion,newLocomotion(.05));
  if(point.distance>.02)yaw=Math.atan2(point.x-x,-(point.z-z));
  const def=points.find(p=>p.id===point.id);if(def.npc)crowd.face(def.npc,x,z);
  return {...point,completed:true};
 }
 function getState(){
  const npcs=crowd.get(),entries=interactions(npcs);
  return {route,x,z,yaw,phase,posePhase:motion.posePhase,strideScale:motion.strideScale,lean:motion.lean.slice(),gaitWeight,crowd:npcs,velocity:pressed.size?velocity:0,moving,distance:distance(),totalDistance,arrived,target:[...map.target],destination:map.name,travelled,progress:arrived?1:clamp(1-distance()/totalDistance,0,1),text:arrived?map.name+'에 도착했습니다':map.name+'까지 약 '+Math.ceil(distance())+'m',interactions:entries,nearby:nearest(entries)};
 }
 function update(seconds){
  if(!Number.isFinite(seconds)||seconds<=0||arrived)return false;
  let left=Math.min(seconds,.2),moved=0;
  const dx=Number(pressed.has('right'))-Number(pressed.has('left')),
   dz=Number(pressed.has('down'))-Number(pressed.has('up')),mag=Math.hypot(dx,dz);
  while(left>1e-8){
   const dt=Math.min(1/60,left);left-=dt;const ox=x,oz=z,oldYaw=yaw;
   crowd.step(dt,x,z,reduced);
   velocity=lerp(velocity,mag?baseSpeed:0,1-Math.exp(-dt*(mag?8.5:22)));
   if(mag){
    const desired=Math.atan2(dx,-dz),error=angleDelta(desired,yaw),pace=turnPace(error)*clamp((Math.PI/2-Math.abs(error))/(Math.PI/4),0,1);
    // Yaw turns even while movement is gated, so abrupt reversals cannot stall.
    yaw+=error*(1-Math.exp(-dt*12));
    const vx=dx/mag*velocity*dt*pace,vz=dz/mag*velocity*dt*pace;
    const [minX,maxX,minZ,maxZ]=map.bounds;
    let nx=clamp(x+vx,minX+radius,maxX-radius),nz;
    for(const [l,r,t,d] of map.obstacles)if(z>t-radius&&z<d+radius){
     if(vx>0&&x<=l-radius&&nx>l-radius)nx=l-radius;
     else if(vx<0&&x>=r+radius&&nx<r+radius)nx=r+radius;
    }
    if(free(nx,z))x=nx;
    nz=clamp(z+vz,minZ+radius,maxZ-radius);
    for(const [l,r,t,d] of map.obstacles)if(x>l-radius&&x<r+radius){
     if(vz>0&&z<=t-radius&&nz>t-radius)nz=t-radius;
     else if(vz<0&&z>=d+radius&&nz<d+radius)nz=d+radius;
    }
    if(free(x,nz))z=nz;
    const d=Math.hypot(x-ox,z-oz);moved+=d;
    const target=Math.atan2(x-ox,-(z-oz));
    if(d>1e-7&&Math.abs(angleDelta(target,desired))>.2)yaw+=angleDelta(target,yaw)*(1-Math.exp(-dt*8));
   }
   const delta=Math.hypot(x-ox,z-oz);
   advanceLocomotion(motion,delta,angleDelta(yaw,oldYaw),dt);gaitWeight=motion.gaitWeight;
   if(distance()<1.02){arrived=true;pressed.clear();velocity=0;gaitWeight=0;break;}
  }
  moving=moved>1e-6&&!arrived;travelled+=moved;phase=(travelled/STRIDE)%1;
  return arrived;
 }
 return {update,setInput:(direction,on)=>{if(!DIR.includes(direction))return;if(on)pressed.add(direction);else pressed.delete(direction);},
  clearInput:()=>{pressed.clear();velocity=0;moving=false;},setReducedMotion:value=>{reduced=!!value;},getState,interact,map};
}
const hex=s=>[parseInt(s.slice(0,2),16)/255,parseInt(s.slice(2,4),16)/255,parseInt(s.slice(4,6),16)/255];
const mul=(c,v)=>c.map(n=>clamp(n*v,0,1));
const C={
 ground:hex('827164'),stone:hex('a49585'),rim:hex('59564a'),rock:hex('77716b'),earth:hex('8e725a'),
 plaster:hex('c7ad8c'),plasterDark:hex('a28b7b'),wood:hex('523b30'),woodLight:hex('866647'),roof:hex('424855'),roofTile:hex('646572'),
 roofEdge:hex('3b3732'),green:hex('485949'),leaf:hex('62715b'),leafGold:hex('9a9361'),
 gold:hex('d9b96b'),paper:hex('d7c5a0'),shadow:hex('5b5849'),skin:hex('c7a07d'),
 blue:hex('536c70'),coat:hex('454955'),trouser:hex('504137'),shoe:hex('443831'),hair:hex('332a28'),white:hex('e7d8b9'),
 glow:hex('ffe0a0'),bag:hex('795337'),blossom:hex('c59791'),brick:hex('93665a'),mortar:hex('c7b69a')
};
// Art-direction palettes rather than a claim to reproduce specific historical sites.
// Each route keeps the same walkable geometry contract, with a date-appropriate
// wardrobe palette, ground material, daylight, and distinct building silhouette.
const ERA={
 street:{fog:'a8968e',horizon:'c7a185',zenith:'525b75',cloud:'b4a1a0',grade:[1.08,1.00,.92],cloth:[1.04,.96,.91],ground:'877463',path:'ad9a82',age:0},
 courtyard:{fog:'b39e8c',horizon:'e1c1a1',zenith:'737d84',cloud:'ddc9b0',grade:[1.08,1.03,.93],cloth:[1.03,1.01,.96],ground:'91836d',path:'b2a38a',age:0},
 federation:{fog:'a5afb7',horizon:'aebec7',zenith:'546c83',cloud:'b6c6cd',grade:[.98,1.03,1.08],cloth:[.86,1.04,1.20],ground:'8b8880',path:'b6b3a7',age:.10},
 school:{fog:'b5b69d',horizon:'d5d1ae',zenith:'799ba1',cloud:'dfd8be',grade:[1.09,1.08,.95],cloth:[.97,1.08,.96],ground:'96876a',path:'c1b79a',age:.29},
 archive:{fog:'9c9da8',horizon:'c0a9a5',zenith:'465772',cloud:'aaa7b6',grade:[.95,.96,1.06],cloth:[1.17,1.02,.87],ground:'8d8581',path:'aba59c',age:.40}
};
const eraFor=route=>ERA[route]||ERA.street;
const vadd=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],vsub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],vmul=(a,t)=>a.map(n=>n*t);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{let l=Math.hypot(...a)||1;return a.map(n=>n/l);};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const tint=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
const sun=norm([-.66,.75,.23]);
// The texture atlas is a separate original painted asset; ids map to the 4x2 grid.
// Surface categories are carried per vertex; triplanar UVs keep metres consistent.
const MAT={stone:0,wood:1,tile:2,plaster:3,cloth:4,ceramic:5,bark:6,leaf:7,plain:8,glow:9,brick:11};
const VERTEX_SIZE=10,GAIT_POSES=24,NPC_POSES=12;
const materialPalette=[
 [MAT.stone,C.ground,C.stone,C.rim,C.rock,C.earth,C.shadow],
 [MAT.wood,C.wood,C.woodLight,C.bag],
 [MAT.tile,C.roof,C.roofTile,C.roofEdge],
 [MAT.plaster,C.plaster,C.plasterDark,C.paper],
 [MAT.cloth,C.blue,C.coat,C.trouser,C.white],
 [MAT.leaf,C.green,C.leaf,C.leafGold,C.blossom],
 [MAT.plain,C.skin,C.hair,C.shoe,C.gold],
 [MAT.glow,C.glow]
];
function materialFor(col){
 let best=MAT.plain,err=Infinity;
 for(const [mat,...samples] of materialPalette)for(const q of samples){
  const e=col.reduce((v,n,i)=>v+(n-q[i])**2,0);if(e<err){err=e;best=mat;}
 }
 return best;
}
class Mesh {
 constructor(positionsOnly=false){this.data=[];this.mat=null;this.positionsOnly=positionsOnly}
 face(a,b,c,col,shade=true,normals=null,material=this.mat??(this.positionsOnly?MAT.plain:materialFor(col))){
  if(this.positionsOnly){this.data.push(...a,...b,...c);return;}
  const n=norm(cross(vsub(b,a),vsub(c,a)));
  [a,b,c].forEach((p,i)=>{
   const N=normals?.[i]||n,k=shade?.62+.38*Math.max(0,dot(N,sun)):1;
   this.data.push(...p,...mul(col,k),...N,material);
  });
 }
 quad(a,b,c,d,col,shade=true){this.face(a,b,c,col,shade);this.face(a,c,d,col,shade);}
 box(x,y,z,w,h,d,col){
  const a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c=[x+w/2,y,z+d/2],e=[x-w/2,y,z+d/2],
   A=[a[0],y+h,a[2]],B=[b[0],y+h,b[2]],C1=[c[0],y+h,c[2]],E=[e[0],y+h,e[2]];
  this.quad(a,A,B,b,col);this.quad(b,B,C1,c,col);this.quad(c,C1,E,e,col);this.quad(e,E,A,a,col);this.quad(A,E,C1,B,col);this.quad(a,b,c,e,col);
 }
 cylinder(a,b,r1,r2,col,segments=10){
  const axis=norm(vsub(b,a)),p=norm(cross(axis,Math.abs(axis[1])>.94?[1,0,0]:[0,1,0])),q=cross(axis,p);
  const radial=t=>vadd(vmul(p,Math.cos(t)),vmul(q,Math.sin(t)));
  const point=(v,r,n)=>vadd(v,vmul(n,r));
  for(let i=0;i<segments;i++){let t=i/segments*TAU,s=(i+1)/segments*TAU;
   const nt=radial(t),ns=radial(s),A=point(a,r1,nt),B=point(a,r1,ns),D=point(b,r2,nt),E=point(b,r2,ns);
   this.face(A,B,E,col,true,[nt,ns,ns]);this.face(A,E,D,col,true,[nt,ns,nt]);
   this.face(a,B,A,col);this.face(b,D,E,col);
  }
 }
 ellipsoid(x,y,z,rx,ry,rz,col,segments=12,rings=8,yaw=0){
  const co=Math.cos(yaw),si=Math.sin(yaw);
  const vertex=(t,p)=>{let nx=Math.sin(p)*Math.cos(t),ny=Math.cos(p),nz=Math.sin(p)*Math.sin(t),
    xx=rx*nx,zz=rz*nz,nnx=nx/rx,nnz=nz/rz;
   return {p:[x+xx*co-zz*si,y+ry*ny,z+xx*si+zz*co],n:this.positionsOnly?null:norm([nnx*co-nnz*si,ny/ry,nnx*si+nnz*co])};};
  for(let i=0;i<segments;i++)for(let j=0;j<rings;j++){const t=i/segments*TAU,T=(i+1)/segments*TAU,p=j/rings*Math.PI,P=(j+1)/rings*Math.PI;
   const a=vertex(t,p),b=vertex(T,p),c=vertex(T,P),d=vertex(t,P);
   this.face(a.p,b.p,c.p,col,true,[a.n,b.n,c.n]);this.face(a.p,c.p,d.p,col,true,[a.n,c.n,d.n]);}
 }
 oval(x,z,rx,rz,color,y=.012){
  const center=[x,y,z];for(let i=0;i<24;i++){const a=i/24*TAU,b=(i+1)/24*TAU;
   this.face(center,[x+rx*Math.cos(b),y,z+rz*Math.sin(b)],[x+rx*Math.cos(a),y,z+rz*Math.sin(a)],color,false,null,MAT.plain);}
 }
}
function seedRandom(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function pave(m,x,z,w,d,c,r){
 // Offset, irregular worn slabs: no repeated rectangular "checkerboard".
 m.mat=MAT.stone;const h=.020+r()*.016,center=[x,h,z],points=[];
 for(let i=0;i<7;i++){
  const a=(i+.19)*TAU/7,variation=.75+r()*.24;
  points.push([x+Math.cos(a)*w*.56*variation,h,z+Math.sin(a)*d*.61*variation]);
 }
 for(let i=0;i<7;i++){const a=points[i],b=points[(i+1)%7];m.face(center,b,a,c);m.quad(a,b,[b[0],.009,b[2]],[a[0],.009,a[2]],mul(c,.84));}
 m.mat=null;
}
function roof(m,x,y,z,w,d,col){
 // A shallow Korean-style curved tile roof: ridge along X, upward lift on eave ends.
 m.mat=MAT.tile;const depth=d/2+.47,width=w/2+.5;
 const roofY=(u,v)=>y+.93*(1-Math.pow(Math.abs(v),.67))+.12*Math.pow(Math.abs(u),6);
 const point=(u,v)=>[x+u*width,roofY(u,v),z+v*depth];
 for(let side of [-1,1])for(let k=0;k<12;k++){
  const u=-1+2*k/12,U=-1+2*(k+1)/12;
  for(let j=0;j<6;j++){const v=j/6*side,V=(j+1)/6*side;
   m.quad(point(u,v),point(u,V),point(U,V),point(U,v),mul(col,.92+.11*((k+j)%3)/2),false);}
 }
 // tile ribs and ridge; tapered tubes are batched into the static mesh.
 for(let k=0;k<=Math.ceil(w/.26);k++){
  const u=-1+2*k/Math.ceil(w/.26);
  for(let side of [-1,1])for(let j=0;j<4;j++){
   const a=point(u,j/4*side),b=point(u,(j+1)/4*side);a[1]+=.036;b[1]+=.036;
   m.cylinder(a,b,.036,.036,C.roofTile,5);}
 }
 m.cylinder([x-width,y+1.05,z],[x+width,y+1.05,z],.125,.125,C.roofEdge,8);
 for(let side of [-1,1]){
  for(let k=0;k<12;k++){const a=point(-1+2*k/12,side),b=point(-1+2*(k+1)/12,side);m.cylinder(a,b,.075,.075,C.roofEdge,5);}
 }
 m.mat=MAT.wood;
 // Under-eave shadow and end gables.
 for(let side of [-1,1]){const a=point(side,-1),b=point(side,0),c=point(side,1);
  m.face(a,b,c,C.wood,false);}
 m.mat=null;
}
function house(m,x,z,w,d,height,r,{front=1,lit=false,screen=true}={}){
 const base=.22;
 m.box(x,0,z,w+.18,base,d+.18,C.rock);
 m.mat=MAT.plaster;m.box(x,base,z,w,height-base,d,mul(C.plaster,.9+r()*.13));m.mat=null;
 const facez=z+front*d/2;
 // Dark timber grid, entry doors, paper lattice, kick plinth.
 m.box(x,.22,facez,w,.20,.085,C.woodLight);
 m.box(x,height-.20,facez,w,.18,.13,C.wood);
 const n=Math.max(2,Math.round(w/1.15));
 for(let i=0;i<=n;i++){m.box(x-w/2+w*i/n,.2,facez,.13,height-.16,.16,C.wood);}
 for(let i=0;i<n;i++){
  const u=x-w/2+w*(i+.5)/n;
  m.box(u,.44,facez+front*.035,w/n-.23,1.4,.10,lit?C.glow:mul(C.paper,.83));
  if(screen){
   for(let j=-1;j<=1;j++)m.box(u+j*(w/n-.25)/3,.44,facez+front*.10,.035,1.4,.045,C.woodLight);
   for(let j=1;j<4;j++)m.box(u,.44+j*.35,facez+front*.10,w/n-.22,.04,.044,C.woodLight);
  }
 }
 // Visible side timber supports on exterior.
 for(let side of [-1,1]){
  m.box(x+side*w/2,.2,z-d*.33,.15,height-.08,.17,C.wood);
  m.box(x+side*w/2,.2,z+d*.33,.15,height-.08,.17,C.wood);
  m.box(x+side*w/2,height-.25,z,.14,.18,d,C.wood);
  const N=Math.max(2,Math.round(d/1.3)),fx=x+side*(w/2+.023);
  for(let k=0;k<N;k++){
   const Z=z-d/2+(k+.5)*d/N;
   m.box(fx,.58,Z,.075,1.12,d/N-.25,lit?C.glow:mul(C.paper,.72));
   for(let j=-1;j<=1;j++)m.box(fx+side*.046,.58,Z+j*(d/N-.25)/3,.038,1.12,.043,C.woodLight);
   for(let j=1;j<4;j++)m.box(fx+side*.045,.58+j*.28,Z,.043,.037,d/N-.25,C.woodLight);
  }
  for(let k=0;k<=N;k++)m.box(x+side*w/2,.2,z-d/2+k*d/N,.15,height-.08,.13,C.wood);
 }
 roof(m,x,height+.06,z,w,d,C.roof);
}
function wall(m,x,z,w,d,h,r,cap=true){
 m.box(x,0,z,w,h,d,C.plasterDark);
 // Two offset courses of rock masonry; variations keep a slightly painted appearance.
 for(let j=0;j<3;j++){
  const row=h/3,n=Math.max(1,Math.round((w>d?w:d)/.55));
  for(let i=0;i<n;i++){
   const q=(i+.5)/n;
   let color=mul(C.rock,.85+r()*.32);
   if(w>d)m.box(x-w/2+w*q,row*j,z,w/n-.028,row-.035,d+.04,color);
   else m.box(x,row*j,z-d/2+d*q,w+.04,row-.035,d/n-.028,color);
  }
 }
 if(cap){m.box(x,h,z,w+.14,.09,d+.14,C.roofEdge);m.box(x,h+.09,z,w+.24,.075,d+.24,C.roof);}
}
function gate(m,x,z,w=3.5,sign=true){
 for(let s of [-1,1]){
  m.box(x+s*w/2,0,z,.43,.18,.55,C.rock);
  m.box(x+s*w/2,.18,z,.26,2.6,.32,C.wood);
 }
 m.box(x,2.46,z,w+.42,.31,.43,C.woodLight);
 roof(m,x,2.76,z,w+.65,1.15,C.roof);
 if(sign){m.box(x,2.16,z+.25,1.42,.36,.09,C.wood);m.box(x,2.20,z+.304,1.28,.28,.035,C.gold);
 // hand-painted sign impression: three grouped strokes, not invented text.
 for(let i=0;i<3;i++){const a=x+(i-1)*.36;m.box(a,2.245,z+.331,.035,.155,.01,C.wood);m.box(a,2.298,z+.332,.22,.026,.01,C.wood);m.box(a+.07,2.365,z+.332,.14,.022,.01,C.wood);}
 }
}
function tree(m,x,z,s=1,bloom=false){
 m.mat=MAT.bark;const bark=mul(C.woodLight,.76);
 m.cylinder([x,0,z],[x+.06*s,2.7*s,z],.19*s,.065*s,bark,8);
 for(let k=0;k<7;k++){let a=k*2.399,rad=(.65+k%3*.2)*s,j=1.85*s+k%2*.64*s;
  const b=[x+Math.cos(a)*rad,j+.85*s,z+Math.sin(a)*rad];m.cylinder([x,j,z],b,.075*s,.024*s,bark,6);}
 m.mat=MAT.leaf;for(let k=0;k<19;k++){
  let a=k*2.399,h=(2.60+(k%4)*.23)*s,r=(.54+k%5*.18)*s;
  const hue=bloom?(k%4===0?C.leaf:mul(C.blossom,.72+k%4*.105)):(k%3===0?C.leafGold:k%3===1?C.green:C.leaf);
  const radius=(.57+(k%5)*.066)*s;
  m.ellipsoid(x+Math.cos(a)*r,h,z+Math.sin(a)*r,radius,.36*s+(k%4)*.04*s,radius*.85,hue,10,6);
 }
 m.mat=null;
}
function stall(m,x,z,r,{books=false}={}){
 m.box(x,.05,z,1.6,.80,.9,C.woodLight);m.box(x,.84,z,1.75,.10,1,C.wood);
 for(let j=0;j<4;j++)m.box(x,.13+j*.18,z+.47,1.55,.026,.026,mul(C.wood,.85));
 for(let side of [-1,1])m.box(x+side*.8,.07,z-.43,.055,1.98,.055,C.wood);
 const cloth=hex('69786c');m.quad([x-1.03,2.1,z-.6],[x-1.03,1.88,z+.62],[x+1.03,1.88,z+.62],[x+1.03,2.1,z-.6],cloth,false);
 for(let j=0;j<8;j++)m.box(x-1+j*.27,1.77,z+.6,.25,.12,.048,mul(cloth,j%2?.88:.98));
 if(books){
  bookPile(m,x-.56,.945,z-.10,4);bookPile(m,x-.18,.945,z+.10,2);bookPile(m,x+.24,.945,z-.06,5);bookPile(m,x+.56,.945,z+.12,3);
 }else for(let i=0;i<4;i++){m.cylinder([x-.55+i*.35,.94,z],[x-.55+i*.35,1.12+r()*.13,z],.13,.16,mul(C.paper,.82+r()*.25),7);}
}
function lantern(m,x,z,y=1.8){
 m.cylinder([x,0,z],[x,y+.09,z],.055,.04,C.wood,6);
 m.mat=MAT.glow;m.box(x,y,z,.20,.35,.20,C.glow);m.mat=null;
 m.box(x,y+.32,z,.30,.06,.30,C.wood);
 m.box(x,y-.06,z,.28,.065,.28,C.wood);
 for(let k of [-1,1])m.box(x+k*.1,y,z+.10,.025,.32,.03,C.wood);
}
function jars(m,x,z,s=.6){
 m.mat=MAT.ceramic; for(let i=0;i<3;i++){
  let q=x+i*.55*s;const cc=mul(C.woodLight,.7+i*.07);
  m.ellipsoid(q,.33*s,z,.22*s,.33*s,.23*s,cc,9,5);
  m.cylinder([q,.51*s,z],[q,.65*s,z],.14*s,.12*s,cc,10);
  m.cylinder([q,.65*s,z],[q,.69*s,z],.175*s,.16*s,C.wood,10);
 }m.mat=null;
}
function archWindow(m,x,y,z,w,h,lit=true){
 // Rectangular lower sash with a shallow arched crown. No exact archival claim.
 m.mat=MAT.plain;m.box(x,y-.07,z,w+.16,h+.12,.10,C.mortar);
 m.mat=MAT.glow;m.box(x,y,z+.068,w,h,.05,lit?C.glow:C.paper);
 m.mat=MAT.wood;m.box(x,y,z+.111,.045,h,.04,C.wood);m.box(x,y+h*.48,z+.114,w,.045,.04,C.wood);
 m.mat=MAT.plain;for(let k=0;k<12;k++){
  const a=Math.PI*k/12,b=Math.PI*(k+1)/12,rx=w*.5+.05,ry=.23;
  const pts=(r,t)=>[x+(rx+r)*Math.cos(t),y+h+(ry+r)*Math.sin(t),z+.125];
  m.quad(pts(0,a),pts(.09,a),pts(.09,b),pts(0,b),C.mortar);
 }
 m.mat=MAT.glow;for(let k=0;k<10;k++){
  const a=Math.PI*k/10,b=Math.PI*(k+1)/10;
  m.face([x,y+h,z+.10],[x+w*.5*Math.cos(a),y+h+.22*Math.sin(a),z+.10],[x+w*.5*Math.cos(b),y+h+.22*Math.sin(b),z+.10],C.glow,false);
 }m.mat=null;
}
function federationHall(m,x,z,r){
 const w=10.3,d=4.7,front=z+d*.5,brick=C.brick;
 m.mat=MAT.stone;m.box(x,0,z,w+.22,.4,d+.2,C.rock);
 m.mat=MAT.brick;m.box(x,.4,z,w,7.53,d,brick);
 m.mat=MAT.plain;for(const y of [.38,2.8,5.06,7.77])m.box(x,y,front,w+.16,.14,.16,C.mortar);
 for(let side of [-1,1]){
  for(const y of [1.12,3.25,5.57])for(let j=0;j<2;j++)archWindow(m,x+side*(2.13+j*1.75),y,front+.09,1.04,1.06,true);
  m.mat=MAT.brick;
  for(const q of [1.15,3.03,4.8]){
   m.box(x+side*q,.4,front,q===4.8?.48:.13,7.44,q===4.8?.32:.15,mul(brick,1.06));
   m.mat=MAT.plain;for(const y of [2.8,5.06,7.68])m.box(x+side*q,y,front+.09,q===4.8?.60:.20,.15,.21,C.mortar);m.mat=MAT.brick;
  }m.mat=null;
 }
 archWindow(m,x,3.28,front+.1,1.05,1.06,true);archWindow(m,x,5.57,front+.1,1.05,1.06,true);
 // Entry surround, stained timber double doors, three stone steps.
 m.mat=MAT.plain;m.box(x,.4,front,1.86,2.28,.24,C.mortar);
 m.mat=MAT.wood;m.box(x,.4,front+.14,1.54,2.10,.12,C.wood);
 m.mat=MAT.glow;m.box(x,.4+1.16,front+.213,1.30,.70,.075,C.glow);
 m.mat=MAT.wood;for(let j=-1;j<=1;j++)m.box(x+j*.43,1.56,front+.26,.06,.70,.035,C.wood);
 m.box(x,.4,front+.25,.06,2.08,.042,C.woodLight);
 m.mat=MAT.stone;for(let j=0;j<3;j++)m.box(x,.13*j,front+.40+j*.025,2.32-.12*j,.13,.95-.26*j,C.rock);
 // Small portico under the original roof design.
 for(const q of [-1,1]){m.mat=MAT.plain;m.box(x+q*1.15,.16,front+.85,.22,2.57,.22,C.mortar);}
 m.mat=null;roof(m,x,2.77,front+.52,3.1,1.05,C.roof);
 m.mat=MAT.plain;m.box(x,7.83,z,w+.32,.16,d+.32,C.mortar);m.mat=null;
 roof(m,x,8.03,z,w+.35,d+.20,C.roof);
 m.mat=MAT.brick;for(let k=0;k<2;k++)m.box(x+(k?3.3:-3.8),7.95,z-.8,.48,.92,.48,mul(brick,.87));m.mat=null;
}
function squaredWindow(m,x,y,z,w,h,{lit=false,timber=true}={}){
 const frame=timber?C.wood:hex('6a6b68'),sill=timber?C.woodLight:C.mortar;
 m.mat=MAT.wood;m.box(x,y,z,w+.17,h+.16,.105,frame);
 m.mat=lit?MAT.glow:MAT.plain;m.box(x,y+.08,z+.061,w,h,.085,lit?hex('d6b37f'):hex('7d9ba4'));
 m.mat=MAT.wood;for(let j=-1;j<=1;j++)m.box(x+j*w*.28,y+.08,z+.117,.037,h,.044,frame);
 for(let j=1;j<3;j++)m.box(x,y+.08+h*j/3,z+.119,w,.039,.048,frame);
 m.mat=MAT.stone;m.box(x,y-.02,z+.11,w+.27,.12,.21,sill);m.mat=null;
}
function gabledRoof(m,x,y,z,w,d,h,col){
 const X=w*.5,Z=d*.5;
 m.mat=MAT.tile;for(const s of [-1,1]){
  m.quad([x-X,y,z+s*Z],[x+X,y,z+s*Z],[x+X,y+h,z],[x-X,y+h,z],col,false);
  for(let j=0;j<=Math.ceil(w/.27);j++){let u=x-X+w*j/Math.ceil(w/.27);m.cylinder([u,y+.025,z+s*Z],[u,y+h+.025,z],.027,.027,mul(col,1.15),5);}
  m.cylinder([x-X,y,z+s*Z],[x+X,y,z+s*Z],.075,.075,C.roofEdge,6);
  m.mat=MAT.plaster;m.face([x+s*X,y,z-Z],[x+s*X,y,z+Z],[x+s*X,y+h,z],C.plaster,true);m.mat=MAT.tile;
 }
 m.cylinder([x-X,y+h,z],[x+X,y+h,z],.10,.10,C.roofEdge,8);m.mat=null;
}
function schoolHall(m,x,z){
 const w=10.15,d=4.7,front=z+d/2,h=3.8;
 m.mat=MAT.stone;m.box(x,0,z,w+.30,.36,d+.32,C.rock);
 m.mat=MAT.plaster;m.box(x,.36,z,w,h-.36,d,hex('d3c2a4'));
 m.mat=MAT.wood;m.box(x,.36,front,w,.31,.11,C.woodLight);m.box(x,h-.25,front,w,.20,.12,C.wood);
 for(const s of [-1,1]){
  for(const q of [1.22,2.88,4.53])m.box(x+s*q,.65,front,.11,h-.9,.12,C.wood);
  for(const q of [2.05,3.68])squaredWindow(m,x+s*q,1.20,front+.05,1.17,1.55);
 }
 m.mat=MAT.wood;m.box(x,.36,front,1.62,2.40,.16,C.wood);
 squaredWindow(m,x,1.43,front+.13,1.20,1.07,{lit:true});
 m.mat=MAT.wood;m.box(x,.43,front+.20,.060,.96,.05,C.woodLight);
 m.mat=MAT.stone;for(let j=0;j<3;j++)m.box(x,.12*j,front+.42,2.2-.15*j,.12,.93-j*.25,C.rock);
 m.mat=null;gabledRoof(m,x,h,z,w+.65,d+.58,1.25,hex('536163'));
 // Small porch and rain-shield eaves, kept beyond the navigation boundary.
 m.mat=MAT.wood;for(const q of [-1,1])m.box(x+q*1.08,.23,front+.90,.13,2.84,.14,C.wood);
 m.mat=null;gabledRoof(m,x,3.08,front+.52,2.62,1.35,.52,hex('536163'));
}
function archiveHall(m,x,z){
 const w=9.75,d=4.7,front=z+d/2,brick=hex('947367');
 m.mat=MAT.stone;m.box(x,0,z,w+.22,.43,d+.18,C.rock);
 m.mat=MAT.brick;m.box(x,.43,z,w,5.52,d,brick);
 m.mat=MAT.stone;for(const h of [.43,2.93,5.71])m.box(x,h,front,w+.14,.16,.20,C.mortar);
 for(const s of [-1,1])for(const q of [1.99,3.85]){
  for(const y of [1.10,3.40])squaredWindow(m,x+s*q,y,front+.04,1.06,1.44,{timber:false,lit:y>3});
 }
 squaredWindow(m,x,3.40,front+.04,1.10,1.44,{timber:false,lit:true});
 m.mat=MAT.stone;m.box(x,.43,front,1.86,2.38,.16,C.mortar);
 m.mat=MAT.wood;m.box(x,.45,front+.12,1.58,2.24,.15,hex('6c4939'));m.box(x,1.61,front+.19,.06,1.06,.045,C.woodLight);
 squaredWindow(m,x,1.81,front+.24,1.32,.73,{lit:true});
 m.mat=MAT.stone;for(let j=0;j<3;j++)m.box(x,.145*j,front+.43,2.28-j*.12,.145,.96-j*.25,C.rock);
 m.mat=null;gabledRoof(m,x,5.96,z,w+.65,d+.47,1.30,hex('505566'));
 m.mat=MAT.brick;m.box(x-3.5,5.85,z-.67,.52,1.40,.54,mul(brick,.86));m.mat=null;
}
function crate(m,x,z,y=0){
 m.mat=MAT.wood;m.box(x,y,z,.48,.34,.38,C.woodLight);
 for(const dx of [-.18,.18])m.box(x+dx,y,z+.20,.065,.34,.055,C.wood);
 for(const dz of [-.13,.13])m.box(x,y+.34,z+dz,.48,.045,.055,C.wood);
 // Blank paper inventory tag; no invented archival writing.
 m.mat=MAT.plaster;m.box(x,y+.11,z+.232,.15,.10,.012,C.paper);m.mat=null;
}
// Shared building footprint; route-specific props distinguish fictional 1922 and
// 1927 scenes while keeping the obstruction/wayfinding contract identical.
function bookPile(m,x,y,z,n=3){for(let j=0;j<n;j++){
 const Y=y+j*.042,X=x+.026*(j%3-1),wide=.28-j*.018;
 m.mat=MAT.cloth;m.box(X,Y,z,wide,.009,.23,hex(['65756f','89654f','897b60'][j%3]));
 m.mat=MAT.plaster;m.box(X,Y+.008,z,.94*wide,.027,.208,C.paper);
 m.mat=MAT.cloth;m.box(X,Y+.034,z,wide,.008,.23,hex(['65756f','89654f','897b60'][j%3]));
 }m.mat=null;
}
function readingDesk(m,x,z,archive=false){
 m.mat=MAT.wood;for(const dx of [-.46,.46])for(const dz of [-.27,.27])m.box(x+dx,.29,z+dz,.085,.63,.085,C.wood);
 m.box(x,.9,z,1.18,.10,.72,C.woodLight);m.mat=null;
 bookPile(m,x+.25,1.01,z,archive?2:4);bookPile(m,x-.34,1.01,z+.08,1);
 m.mat=MAT.plaster;m.box(x-.02,1.025,z-.04,.43,.014,.27,C.paper);m.mat=null;
 // An unlettered blank sheet is a stage prop, not a historical document.
}
function makeEnvironment(route){
 const m=new Mesh(),archive=route==='archive',school=route==='school',federation=isHall(route),courtyard=route!=='street',r=seedRandom(archive?27629:school?22192:federation?91413:courtyard?23990:8820),map=ROUTES[route]||ROUTES.street;
 const era=eraFor(route),width=map.width,extent=width/2,ground=hex(era.ground),pathColor=hex(era.path);
 // Distant gradient sky surface behind the skyline. Fixed orientation keeps it stable while walking.
 m.mat=10;m.quad([-120,-1,-74],[120,-1,-74],[120,70,-74],[-120,70,-74],[1,1,1],false);m.mat=null;
 m.mat=MAT.stone;m.box(0,-.07,-6,92,.06,103,ground);m.mat=null;
 // Earthen lane with irregular pale stepping stones, uneven gutters, kerb and tufts.
 const rows=60;
 for(let j=0;j<rows;j++){
  let z=14-j*.71;
  for(let k=0;k<Math.ceil(width/.82);k++){
   let x=-extent+.4+k*.86+(j%2)*.19;
   if(Math.abs(x)>extent-.1)continue;
   let path=Math.abs(x)<2.1;
   if(courtyard)path=Math.abs(x+2.2)<.8||Math.abs(x-3.8)<.8||Math.abs(z+11)<1;
   if(path||r()>(school?.80:archive?.54:.68))pave(m,x,z,.75+r()*.08,.56+r()*.06,mul(path?pathColor:ground,.92+r()*.16),r);
  }
 }
 // Outer skyline in continuous mountains and soft-roof silhouettes through fog.
 for(let k=0;k<9;k++){
  let x=-43+k*10,z=-44-r()*18,h=5+r()*8;
  m.ellipsoid(x,.9,z,13,h,7,mul(hex('7a8771'),.72+r()*.15),8,4);
 }
 for(let k=0;k<8;k++){
  const x=-25+k*7.2,z=-33-r()*8;
  house(m,x,z,5.5,3.5,2.2+r()*.45,r,{front:1});
 }
 if(!courtyard){
  // Receding eaves, stone enclosure, tiled dwellings on both sides of the street.
  for(let s of [-1,1]){
   for(let j=0;j<5;j++){
    let z=11-j*6.3;
    house(m,s*(7.7+r()*.3),z,4.3+.22*(j%3),5.3+.2*(j%2),2.6+r()*.68,r,{front:1,lit:(j+s+4)%3!==1});
    wall(m,s*4.92,z,.34,5.92,j===1?1.02:j%3===0?1.16:1.42,r);
    // lanterns and gates along the outer lane
    if(j%2===0)lantern(m,s*4.47,z-1.4,1.55);
   }
   for(let j=0;j<4;j++)tree(m,s*(8.4+r()*1.9),8-j*8,1.1+r()*.3,j===1&&s===-1||j===2&&s===1);
  }
  stall(m,-3.86,2.5,r);jars(m,3.95,-6.25,1.12);crate(m,-4.60,3.1);crate(m,-4.60,3.55);
  // Main passage, with massive wooden columns and low stone flanks.
  gate(m,0,-17.0,3.8);wall(m,-3.75,-17,3.64,.52,1.4,r);wall(m,3.75,-17,3.64,.52,1.4,r);
  house(m,0,-23.0,7.3,4.2,2.8,r,{lit:true});tree(m,4.2,-21,.95);
 }else{
  for(let s of [-1,1]){
   wall(m,s*6.78,-2,.43,28,1.5,r);
   for(let j=0;j<4;j++)house(m,s*9.6,8-j*7,4.4,5.6,2.9,r,{lit:true});
   for(let j=0;j<3;j++)tree(m,s*7.5,8-j*9,1.15,j===0&&s===-1);
  }
  // Study building, the goal is a distinct open front with rows of lattice panels.
  if(federation){
   if(archive)archiveHall(m,4.1,-18.0);else federationHall(m,4.1,-18.0,r);
   house(m,-5.9,-17.5,3.8,3.9,2.55,r,{lit:true});
   // Low brick pilasters frame the route to the larger association hall.
   m.mat=MAT.brick;m.box(2.55,0,-14.05,.60,2.3,.58,C.brick);m.box(5.65,0,-14.05,.60,2.3,.58,C.brick);m.mat=null;
   m.box(2.55,2.25,-14.05,.78,.14,.76,C.mortar);m.box(5.65,2.25,-14.05,.78,.14,.76,C.mortar);
   wall(m,-.9,-14,5.6,.3,.72,r);lantern(m,2.1,-13.5,1.85);lantern(m,5.9,-13.5,1.85);
  }else if(school){
   schoolHall(m,4.10,-18.05);
   house(m,-5.9,-17.5,3.8,3.9,2.55,r,{lit:false});
   // Open approach to the classroom, framed by a modest fence and timber posts.
   wall(m,-1.7,-14.0,4.7,.30,.74,r);m.mat=MAT.wood;
   for(const q of [2.7,5.5])m.box(q,0,-14.05,.26,1.80,.28,C.woodLight);
   m.mat=null;
  }else{
   house(m,-3.35,-17.8,5.3,4.2,2.7,r,{lit:true});house(m,3.76,-17.4,5.0,4.0,2.9,r,{lit:true});
   gate(m,4.1,-14.0,2.2);wall(m,-.9,-14.0,5.6,.30,1.0,r);
  }
  // The approach is open behind the start so the chase camera cannot clip a gate.
  wall(m,4.35,10.65,4,.33,.82,r);
  m.box(-.05,.025,-3.6,3.65,.24,4.0,C.rock);
  m.box(-.05,.265,-3.6,3.35,.12,3.65,C.earth);
  tree(m,-.1,-3.6,school?1.18:federation?1.13:1.40,!federation&&!school);
  for(let i=0;i<4;i++){m.ellipsoid(-1+.58*i,.38,-2.45,.16,.11,.14,federation?C.leafGold:C.leaf,7,4);}
  if(archive||school){
   readingDesk(m,-.98,-3.72,archive);if(archive)readingDesk(m,1.04,-3.72,true);
   if(school){
    // Slate and bench remain inside the existing tree-island obstacle.
    m.mat=MAT.wood;for(const dx of [-.48,.48])m.box(1.01+dx,.34,-3.52,.07,1.35,.075,C.wood);
    m.box(1.01,1.02,-3.52,1.03,.56,.105,C.woodLight);
    m.mat=MAT.plain;m.box(1.01,1.065,-3.442,.93,.47,.048,hex('53665d'));m.mat=null;
    m.mat=MAT.wood;m.box(1.05,.42,-4.30,1.13,.12,.36,C.woodLight);for(const dx of [-.44,.44])m.box(1.05+dx,.34,-4.30,.10,.08,.30,C.wood);m.mat=null;
   }else{
    crate(m,-5.58,-6.56);crate(m,-5.58,-6.56,.39);crate(m,-5.61,-7.27);
    crate(m,3.14,3.13);crate(m,3.14,3.13,.39);
   }
  }
  else if(federation){
   for(const side of [-1,1]){m.box(side*1.25,.36,-3.67,.26,.16,1.9,C.woodLight);for(const k of [-1,1])m.box(side*1.25,.20,-3.67+k*.67,.14,.16,.14,C.wood);}
  }
  stall(m,-5,-6.8,r,{books:archive});stall(m,3.6,2.95,r,{books:school});

  lantern(m,5.15,-12.6,1.7);lantern(m,-4.85,-11.8,1.7);jars(m,-5.4,5.7,.93);
 }
 // Fallen leaves, grass clumps and dust markings in the margins.
 for(let i=0;i<165;i++){
  let x=(r()-.5)*(width-.7),z=13-r()*31;
  if(Math.abs(x)<2.7)continue;
  const y=.038,w=.04+r()*.12;
  m.face([x-w,y,z],[x+w,y,z-.1],[x+w*.25,y+.01,z+.07],mul(C.leafGold,.76+r()*.4),false);
  if(i%6===0)m.cylinder([x,y,z],[x+.05,.16+r()*.18,z+.02],.027,.003,C.leaf,4);
 }
 // A few quiet, static figures remain at the periphery; three ambient actors
 // are separately animated in the GPU renderer and never baked into this mesh.
 const nearNPCs=courtyard?[
    [5.22,-6.7,-1.9,1.04],[-3.15,-11.2,.65,1.06],[-4.05,-11.0,1.9,1.01]
   ]:[[-3.7,8.8,1.1,.98],[3.65,-7.85,-.7,1.06],[-3.65,-12.9,1.8,.95]];
 const palette=archive?
  [{coat:hex('62646b'),pants:hex('77746c'),longCoat:true,hair:hex('6d6661')},{coat:hex('625349'),pants:hex('8a7d6e'),hat:true,longCoat:true},{coat:hex('54716c'),pants:hex('a79d84')}]:
  school?[{coat:hex('6a7469'),pants:hex('a79c82')},{coat:hex('4b6172'),pants:hex('786f64'),hat:true},{coat:hex('b0a187'),pants:hex('766b5b'),longCoat:true}]:
  federation?[{coat:hex('6a6e73'),pants:hex('b4aa96'),longCoat:true},{coat:hex('4f5d70'),pants:hex('666362'),hat:true,longCoat:true},{coat:hex('b19a78'),pants:hex('716657')}]:
  [{coat:hex('87725e'),pants:hex('b8a996'),longCoat:true},{coat:hex('66626e'),pants:hex('bdb19b'),hat:true,longCoat:true},{coat:hex('83755a'),pants:hex('5a5146')}];
 nearNPCs.forEach((a,i)=>person(m,a[0],a[1],a[2],0,false,palette[i%palette.length],a[3],i===2,{detail:.72}));
 return new Float32Array(m.data);
}
// Two-bone sagittal-plane leg solve. The lengths are fixed; the lifted foot
// bends its knee forwards rather than shortening the calf or swinging in a tube.
function solveKnee(ax,hy,ay,az){
 const upper=.405,lower=.410,dy=ay-hy,dz=az,D=Math.max(1e-5,Math.hypot(dy,dz)),d=Math.min(upper+lower-1e-5,D),uy=dy/D,uz=dz/D,t=(upper*upper-lower*lower+d*d)/(2*d),h=Math.sqrt(Math.max(0,upper*upper-t*t));
 return [ax,hy+t*uy-h*uz,t*uz+h*uy];
}
function person(m,x,z,yaw,phase,walk,colors={},scale=1,parcel=false,{detail=1,gesture=false,shadow=true}={}){
 const coat=colors.coat||C.coat,pants=colors.pants||C.trouser,skin=colors.skin||C.skin,hair=colors.hair||C.hair;
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const world=(a,b,d)=>[x+scale*(a*c-d*s),b*scale,z+scale*(a*s+d*c)];
 const quality=n=>Math.max(5,Math.round(n*detail));
 const ell=(a,b,d,rx,ry,rz,col,segments=12,rings=8)=>{const [X,Y,Z]=world(a,b,d);m.ellipsoid(X,Y,Z,rx*scale,ry*scale,rz*scale,col,quality(segments),quality(rings),yaw);};
 const link=(a,b,r1,r2,col,n=14)=>m.cylinder(world(...a),world(...b),r1*scale,r2*scale,col,quality(n));
 const hipY=walk?.849+.021*(1-Math.cos(phase*TAU*2)):.890,
  bob=hipY-.890+(gesture?.003*Math.sin(phase*TAU):0);
 // Soft concentric ground contact, tucked beneath the shoes.
 if(shadow)m.oval(x,z,.18*scale,.14*scale,mul(C.shadow,.83),.035);
 for(let side of [-1,1]){
  const step=gaitSample(phase,side),fz=walk?step.z:side*.029,fy=walk?step.lift:0;
  const ax=side*.104,ankle=[ax,.122+fy,fz],hip=[side*.105,hipY,0];
  const knee=solveKnee(ax,hipY,ankle[1],fz);
  m.mat=MAT.cloth;link(hip,knee,.097,.082,pants);ell(...knee,.084,.09,.084,pants,12,7);link(knee,ankle,.081,.061,pants);
  ell(ax,.155+fy,fz,.064,.053,.064,mul(pants,.76),10,6);
  // The soles sit at y=.035m, registered to the irregular paving height.
  m.mat=MAT.plain;ell(ax,.077+fy,fz-.055,.077,.046,.143,C.shoe,14,7);
  ell(ax,.058+fy,fz-.055,.079,.022,.145,mul(C.shoe,.75),12,5);
 }
 // An anatomically tapered, layered silhouette rather than a tube torso.
 m.mat=MAT.cloth;
 ell(0,1.043+bob,0,.183,.251,.113,coat,20,12);
 ell(0,1.213+bob,0,.223,.139,.123,coat,20,12);
 ell(0,.877+bob,.01,.195,colors.longCoat?.237:.128,.124,mul(coat,.95),18,10);
 // seam, folded collar and rear lapels, dark hem with narrow cloth trim.
 m.mat=MAT.plain;link([0,.82+bob,.133],[0,1.19+bob,.124],.008,.009,mul(coat,.66),6);
 m.mat=MAT.cloth;ell(0,1.341+bob,.004,.101,.055,.081,C.white,14,7);
 link([-.066,1.336+bob,-.066],[.056,1.17+bob,-.115],.021,.016,C.white,8);
 link([.065,1.336+bob,-.066],[.004,1.244+bob,-.121],.018,.012,C.white,8);
 for(let side of [-1,1]){
  const sw=walk?-gaitSample(phase,side).z*.44:0;
  const g=gesture&&side===1?Math.pow(Math.sin(Math.PI*clamp((phase-.22)/.46,0,1)),2):0;
  const shoulder=[side*.188,1.205+bob,0],elbow=[side*(.244+g*.04),1.01+bob+g*.07,sw-g*.10],hand=[side*(.225+g*.12),.80+bob+g*.34,sw*1.35-.04-g*.16];
  m.mat=MAT.cloth;ell(...shoulder,.080,.09,.081,coat,12,8);
  link(shoulder,elbow,.078,.056,coat);
  ell(...elbow,.056,.061,.056,coat,10,6);
  link(elbow,[hand[0],hand[1]+.078,hand[2]],.057,.049,mul(coat,.97));
  ell(hand[0],hand[1]+.078,hand[2],.053,.035,.054,C.white,12,6);
  m.mat=MAT.plain;ell(...hand,.038,.069,.033,skin,12,8);ell(hand[0]-side*.027,hand[1]+.018,hand[2]-.013,.014,.034,.019,skin,10,6);
 }
 m.mat=MAT.plain;link([0,1.286+bob,0],[0,1.393+bob,0],.057,.065,skin);
 ell(0,1.487+bob,-.013,.103,.137,.101,skin,20,14);
 // Gentle jaw, nose and ears. Original messenger's short, layered brown hair.
 ell(0,1.414+bob,-.035,.077,.064,.081,skin,16,9);
 ell(0,1.473+bob,-.112,.020,.043,.022,mul(skin,.96),12,8);
 ell(0,1.448+bob,-.124,.023,.012,.016,mul(skin,.97),12,6);
 ell(-.104,1.481+bob,-.001,.018,.039,.025,skin,12,7);
 ell(.104,1.481+bob,-.001,.018,.039,.025,skin,12,7);
 ell(0,1.559+bob,.01,.114,.082,.113,hair,20,10);
 ell(0,1.514+bob,.055,.110,.094,.076,hair,18,10);
 for(let i=0;i<9;i++){
  const a=i*TAU/9;
  ell(Math.cos(a)*.067,1.587+bob+Math.sin(i*2.1)*.009,.006+Math.sin(a)*.064,.043,.037,.055,mul(hair,1.10+i%3*.04),12,7);
 }
 for(let side of [-1,1]){
  ell(side*.039,1.505+bob,-.107,.020,.008,.006,mul(skin,.68),12,6);
  ell(side*.039,1.503+bob,-.111,.008,.007,.004,C.hair,10,5);
  ell(side*.039,1.522+bob,-.104,.026,.005,.006,C.hair,10,5);
 }
 ell(0,1.429+bob,-.107,.027,.004,.008,mul(skin,.66),12,5);
 if(colors.hat){
  const A=world(0,1.604+bob,.008),B=world(0,1.754+bob,.008);
  m.cylinder(A,B,.115*scale,.100*scale,C.hair,quality(20));
  m.cylinder(A,world(0,1.620+bob,.008),.224*scale,.224*scale,mul(C.hair,.88),quality(24));
 }
 if(parcel){
  // Wide leather strap and rectangular cross-body satchel match the illustrated messenger.
  m.mat=MAT.wood;
  link([.16,1.30+bob,.092],[-.17,.86+bob,.145],.019,.019,C.bag,8);
  link([.16,1.30+bob,-.095],[-.17,.86+bob,-.138],.019,.019,C.bag,8);
  const bag=world(-.213,.83+bob,.058);
  m.ellipsoid(bag[0],bag[1],bag[2],.079*scale,.158*scale,.113*scale,C.bag,16,10,yaw);
  ell(-.219,.892+bob,.128,.076,.070,.052,mul(C.bag,1.2),14,8);
  m.mat=MAT.plain;ell(-.221,.853+bob,.174,.020,.024,.009,C.gold,8,6);
 }
 m.mat=null;
}
function destination(m,x,z,t,reduced){
 m.mat=MAT.glow;const glow=C.glow,pulse=reduced?1:1+.09*Math.sin(t*2.4);
 // Ground inlaid rings and a three-dimensional diamond above the entrance.
 for(let i=0;i<32;i++){const a=i/32*TAU,b=(i+1)/32*TAU;
  let r=.83*pulse,R=.91*pulse;
  m.quad([x+r*Math.cos(a),.075,z+r*Math.sin(a)],[x+r*Math.cos(b),.075,z+r*Math.sin(b)],[x+R*Math.cos(b),.075,z+R*Math.sin(b)],[x+R*Math.cos(a),.075,z+R*Math.sin(a)],glow,false);
 }
 let h=2.06+(reduced?0:Math.sin(t*2.4)*.1);
 const center=[x,h,z],top=[x,h+.23,z],bottom=[x,h-.23,z];
 for(let i=0;i<4;i++){let a=i/4*TAU+t*.34,b=(i+1)/4*TAU+t*.34,p=[x+.145*Math.cos(a),h,z+.145*Math.sin(a)],q=[x+.145*Math.cos(b),h,z+.145*Math.sin(b)];
  m.face(top,p,q,glow,false);m.face(bottom,q,p,mul(glow,.80),false);
 }m.mat=null;
}
function interactionMarker(m,p,active,t,reduced){
 if(p.completed)return;
 // Quieter and smaller than the golden route objective. The teal talk symbol
 // follows a moving person; amber inspect markers stand beside a physical prop.
 const c=p.kind==='talk'?(active?hex('a7e3c9'):hex('75a99a')):(active?hex('f2cc8d'):hex('bda477'));
 const pulse=active&&!reduced?1+.09*Math.sin(t*3.1):1;
 const [x,z]=[p.x,p.z],h=p.height+(active&&!reduced?.025*Math.sin(t*3.1):0);
 m.mat=MAT.plain;
 const n=16,rad=(active?.39:.26)*pulse,thick=active?.042:.021;
 for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,R=rad+thick;
  m.quad([x+rad*Math.cos(a),.058,z+rad*Math.sin(a)],[x+rad*Math.cos(b),.058,z+rad*Math.sin(b)],[x+R*Math.cos(b),.058,z+R*Math.sin(b)],[x+R*Math.cos(a),.058,z+R*Math.sin(a)],mul(c,active?.97:.77),false);
 }
 // Small world-space faceted diamond, stable in reduced motion (no spinning).
 const top=[x,h+.095*pulse,z],bottom=[x,h-.095*pulse,z],r=.075*pulse;
 for(let i=0;i<4;i++){const a=i*TAU/4,b=(i+1)*TAU/4,A=[x+Math.cos(a)*r,h,z+Math.sin(a)*r],B=[x+Math.cos(b)*r,h,z+Math.sin(b)*r];
  m.face(top,A,B,c,false);m.face(bottom,B,A,mul(c,.72),false);
 }m.mat=null;
}
function matPerspective(fovy,aspect,near,far){
 const f=1/Math.tan(fovy*.5),nf=1/(near-far);
 return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0]);
}
function matView(eye,target){
 const z=norm(vsub(eye,target)),x=norm(cross([0,1,0],z)),y=cross(z,x);
 return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
}
const VERT=`
attribute vec3 aPos;attribute vec3 aNextPos;attribute vec3 aRestPos;attribute vec3 aColor;attribute vec3 aNormal;attribute float aMaterial;
uniform mat4 uProjection;uniform mat4 uView;uniform vec3 uActor;uniform float uPoseMix;uniform float uGaitWeight;uniform float uActorScale;uniform vec3 uClothTone;uniform vec3 uIdleMotion;uniform float uStrideScale;uniform vec3 uLocomotionLean;
varying vec3 vColor;varying vec3 vWorld;varying vec3 vTexturePos;varying vec3 vNormal;varying float vMaterial;varying float vDepth;
void main(){vec3 p=mix(aRestPos,mix(aPos,aNextPos,uPoseMix),uGaitWeight);
 // Continuous torso deformation, with exactly zero displacement below the hips.
 float upper=smoothstep(.84,1.27,p.y);
 // Compress only longitudinal leg displacement at low pace, retaining vertical
 // clearance. Lean is upper-body only; the shoe plane is unaffected.
 p.z=mix(p.z,mix(aRestPos.z,p.z,uStrideScale),1.-smoothstep(.56,.89,aRestPos.y));
 p+=(uIdleMotion+uLocomotionLean)*upper;
 float co=cos(uActor.z),si=sin(uActor.z);
 vec3 q=p*uActorScale;vec3 world=vec3(q.x*co-q.z*si+uActor.x,q.y,q.x*si+q.z*co+uActor.y);
 vec4 v=uView*vec4(world,1.);gl_Position=uProjection*v;vColor=aColor*(abs(aMaterial-4.)<.25?mix(vec3(1.),uClothTone,1.-smoothstep(.38,.58,dot(aColor,vec3(.333)))):vec3(1.));vWorld=world;vTexturePos=p;vNormal=aNormal;vMaterial=aMaterial;vDepth=-v.z;}
`;
const FRAG=`
precision mediump float;
varying vec3 vColor;varying vec3 vWorld;varying vec3 vTexturePos;varying vec3 vNormal;varying float vMaterial;varying float vDepth;
uniform vec3 uFog;uniform vec3 uHorizon;uniform vec3 uZenith;uniform vec3 uCloud;uniform vec3 uGrade;uniform vec3 uPlayer;uniform vec3 uNpc0;uniform vec3 uNpc1;uniform vec3 uNpc2;uniform float uCourtyard;uniform float uTextureReady;uniform sampler2D uAtlas;
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float cloud(vec2 p){return sin(p.x*.73+sin(p.y*.96))*sin(p.y*.51+sin(p.x*.41))*.5+.5;}
float contactAt(vec3 actor){vec2 d=vWorld.xz-actor.xy-vec2(.08,-.08);return (1.-smoothstep(.10,.36,length(d*vec2(1.10,.76))))*actor.z;}
float brickMortar(vec2 uv){vec2 b=uv/vec2(.257,.083);float row=floor(b.y);b.x+=mod(row,2.)*.5;vec2 f=fract(b);float x=1.-smoothstep(.018,.041,min(f.x,1.-f.x)),y=1.-smoothstep(.045,.083,min(f.y,1.-f.y));return max(x,y);}
vec3 paint(vec2 uv,float mat){
 vec2 tile=vec2(mod(mat,4.),floor(mat/4.));
 // Keep a few texels within each tile to avoid sampling the neighbouring material.
 vec2 sampleUV=(tile+vec2(.018)+fract(uv)*.964)/vec2(4.,2.);
 return texture2D(uAtlas,sampleUV).rgb;
}
void main(){
 float mat=floor(vMaterial+.5);
 if(mat>9.5&&mat<10.5){
  float h=clamp(vWorld.y/38.,0.,1.);
  vec3 twilight=mix(uHorizon,uZenith,smoothstep(0.,.85,h));
  float clouds=smoothstep(.44,.83,cloud(vWorld.xz*.22+vWorld.y*.19)+.16*cloud(vWorld.xy*.52));
  gl_FragColor=vec4(mix(twilight,uCloud,clouds*.34*smoothstep(.05,.27,h)),1.);return;
 }
 float grain=hash(floor(vWorld*vec3(42.,57.,43.)));
 float bands=sin(vWorld.x*15.7+vWorld.z*18.3+vWorld.y*12.)*sin(vWorld.z*14.4-vWorld.y*11.2);
 vec3 c=vColor*(.95+.085*grain+.025*bands);
 if(mat<7.5){
  float scale=mat<.5?.78:mat<1.5?.87:mat<2.5?1.1:mat<3.5?.66:mat<4.5?4.5:mat<5.5?2.5:mat<6.5?1.2:1.4;
  vec3 w=abs(normalize(vNormal+vec3(.0001)));w=w*w*w*w;w/=max(.001,w.x+w.y+w.z);
  vec3 tex=paint(vTexturePos.zy*scale,mat)*w.x+paint(vTexturePos.xz*scale,mat)*w.y+paint(vTexturePos.xy*scale,mat)*w.z;
  float value=dot(tex,vec3(.299,.587,.114));
  float detail=clamp(.58+value*.84,.63,1.24);
  c*=mix(1.,detail,uTextureReady);
  // Painterly neutral material grain, preserving the artist-designed scene palette.
  c=mix(c,c+vec3(tex.r-tex.g,0.,tex.b-tex.g)*.052,uTextureReady*.8);
 }
 if(mat>10.5){
  vec2 uv=abs(vNormal.x)>abs(vNormal.z)?vWorld.zy:vWorld.xy;
  float mortar=brickMortar(uv)*mix(1.,.48,smoothstep(16.,42.,vDepth)),brickGrain=hash(vec3(floor(uv/vec2(.257,.083)),.35));
  c=mix(c*(.91+.13*brickGrain),vec3(.56,.48,.39),mortar*.8);
 }
 if(mat>8.5&&mat<9.5)c=mix(c,vec3(1.,.77,.39),.30);
 float lane=mix(4.7,6.45,uCourtyard);
 float nearFloor=1.-smoothstep(.02,.26,vWorld.y);
 float occlusion=smoothstep(lane-3.,lane,abs(vWorld.x));
 float shade=nearFloor*occlusion*(vWorld.x<0.? .34:.16);
 vec2 tree=vWorld.xz-vec2(-.1,-3.6);
 shade+=uCourtyard*nearFloor*.18*(1.-smoothstep(1.,2.9,length(tree)));

 float contact=contactAt(uPlayer)+contactAt(uNpc0)+contactAt(uNpc1)+contactAt(uNpc2);
 shade+=nearFloor*min(1.,contact)*.43;
 c*=1.-shade;
 // Soft warm light spilling from the illuminated windows and lanterns onto the paving.
 float spill=nearFloor*exp(-pow((abs(vWorld.x)-(lane-.8))*.55,2.))*(.5+.5*sin(vWorld.z*.94+1.2));
 c=mix(c,c*vec3(1.25,1.09,.88),spill*.48);
 // Leave goal rings, interactive icons and lamps legible through every grade.
 if(mat<8.5||mat>10.5)c*=uGrade;
 float fog=clamp((vDepth-10.)/52.,0.,.91);fog=fog*fog*(3.-2.*fog);
 c=mix(c,uFog,fog);gl_FragColor=vec4(c,1.);
}
`;
// WCR1: local original skinned mesh + 25 baked joint palettes. Indexed vertices
// keep the standalone small; pose streams are skinned once when first required.
function decodeRig(bytes){
 const d=new DataView(bytes),bad=()=>{throw Error('Invalid WCR1 character asset');};
 if(d.byteLength<20||d.getUint32(0,false)!==0x57435231)bad();
 const vertexCount=d.getUint32(4,true),indexCount=d.getUint32(8,true),frames=d.getUint32(12,true);
 if(vertexCount<3||vertexCount>65535||indexCount<3||indexCount>600000||indexCount%3||frames!==GAIT_POSES)bad();
 const endVertices=16+vertexCount*24,endIndices=endVertices+indexCount*2;
 if(endIndices+4>d.byteLength)bad();
 const jointCount=d.getUint32(endIndices,true),matrixOffset=endIndices+4;
 if(jointCount<1||jointCount>128||d.byteLength!==matrixOffset+(frames+1)*jointCount*48)bad();
 const rest=new Float32Array(vertexCount*VERTEX_SIZE),joints=new Uint8Array(vertexCount*4),weights=new Uint8Array(vertexCount*4),indices=new Uint16Array(indexCount),matrices=new Float32Array((frames+1)*jointCount*12);
 for(let i=0;i<vertexCount;i++){
  const v=16+i*24,r=i*VERTEX_SIZE,k=i*4;
  for(let j=0;j<3;j++){rest[r+j]=d.getInt16(v+j*2,true)*.001;rest[r+3+j]=d.getUint8(v+9+j)/255;rest[r+6+j]=d.getInt8(v+6+j)/127;}
  rest[r+9]=d.getUint8(v+12);if(![1,4,8].includes(rest[r+9]))bad();
  let sum=0;for(let j=0;j<4;j++){joints[k+j]=d.getUint8(v+13+j);weights[k+j]=d.getUint8(v+17+j);sum+=weights[k+j];if(joints[k+j]>=jointCount)bad();}
  if(sum!==255)bad();
 }
 for(let i=0;i<indexCount;i++){indices[i]=d.getUint16(endVertices+i*2,true);if(indices[i]>=vertexCount)bad();}
 for(let i=0;i<matrices.length;i++){matrices[i]=d.getFloat32(matrixOffset+i*4,true);if(!Number.isFinite(matrices[i]))bad();}
 return {vertexCount,indexCount,frames,jointCount,rest,joints,weights,indices,matrices};
}
function skinRig(rig,frame){
 if(!Number.isInteger(frame)||frame<0||frame>rig.frames)throw Error('Invalid WCR1 pose index');
 const {vertexCount,jointCount,rest,joints,weights,matrices}=rig,p=new Float32Array(vertexCount*3),offset=frame*jointCount*12;
 for(let i=0;i<vertexCount;i++){
  const r=i*VERTEX_SIZE,k=i*4,v=i*3,x=rest[r],y=rest[r+1],z=rest[r+2];
  let a=0,b=0,c=0;
  for(let j=0;j<4;j++){const w=weights[k+j]/255;if(w===0)continue;
   const m=offset+joints[k+j]*12;a+=(matrices[m]*x+matrices[m+1]*y+matrices[m+2]*z+matrices[m+3])*w;
   b+=(matrices[m+4]*x+matrices[m+5]*y+matrices[m+6]*z+matrices[m+7])*w;
   c+=(matrices[m+8]*x+matrices[m+9]*y+matrices[m+10]*z+matrices[m+11])*w;
  }p[v]=a;p[v+1]=b;p[v+2]=c;
 }return p;
}
function rigIdle(rig){
 const data=rig.rest.slice(),p=skinRig(rig,0);
 for(let i=0;i<rig.vertexCount;i++){const r=i*VERTEX_SIZE,v=i*3;data[r]=p[v];data[r+1]=p[v+1];data[r+2]=p[v+2];}
 return data;
}
function ageHair(data,rig,age){
 if(age<=0)return data;
 // Recolor only dark hair-region vertices in the authored rig, not the skin,
 // rig geometry or baked joint palettes. Subtle temple streaks for later years.
 for(let i=0;i<rig.vertexCount;i++){
  const q=i*VERTEX_SIZE,x=rig.rest[q],y=rig.rest[q+1],b=rig.rest[q+3],g=rig.rest[q+4],r=rig.rest[q+5];
  if(rig.rest[q+9]!==MAT.plain||y<1.53||Math.max(b,g,r)>.29)continue;
  const t=age*(.35+.65*clamp((Math.abs(x)-.035)/.062,0,1));
  for(let j=0;j<3;j++)data[q+3+j]=lerp(data[q+3+j],[.49,.46,.43][j],t);
 }
 return data;
}
function embeddedRig(){
 const uri=globalThis.WC_ASSETS?.hangeolRig;
 if(typeof uri!=='string')return null;
 const prefix='data:application/octet-stream;base64,';
 if(!uri.startsWith(prefix))throw Error('Invalid local rig encoding');
 const str=globalThis.atob(uri.slice(prefix.length)),bytes=new Uint8Array(str.length);
 for(let i=0;i<str.length;i++)bytes[i]=str.charCodeAt(i);
 return decodeRig(bytes.buffer);
}
function renderer(canvas,route){
 let gl;
 try{gl=canvas.getContext('webgl',{alpha:false,antialias:true,depth:true,powerPreference:'low-power'})||canvas.getContext('experimental-webgl',{alpha:false,depth:true});}catch{return null;}
 if(!gl||typeof gl.createShader!=='function')return null;
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const log=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(log||'Shader compile failed');}return s;};
 let vs,fs,p,worldBuffer,dynamicBuffer,atlas,rigIndex=null,authoredRig=null;const poses=new Map;
 const era=eraFor(route),late=route==='archive',school=route==='school',federationEra=route==='federation';
 try{authoredRig=embeddedRig();}catch(e){console.warn("Local character rig unavailable; procedural fallback used.",e);}
 const models={
  player:{frames:GAIT_POSES,colors:{hair:tint(C.hair,hex('7d756e'),era.age)},parcel:true,detail:1},
  walker:{frames:NPC_POSES,colors:{coat:hex(late?'58606a':school?'5c756e':federationEra?'4c6375':'69727b'),pants:hex(late?'726e66':school?'8e8671':federationEra?'8d8b80':'b7a895'),longCoat:!school,hat:!school},parcel:false,detail:.64},
  merchant:{frames:8,colors:{coat:hex(late?'706b62':school?'aa9576':'927659'),pants:hex(late?'77716b':'7f7363'),longCoat:!school,hair:late?hex('736b66'):C.hair},parcel:false,detail:.68,gesture:true}
 };
 try{
  vs=shader(gl.VERTEX_SHADER,VERT);fs=shader(gl.FRAGMENT_SHADER,FRAG);p=gl.createProgram();gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)||'Program link failed');
  const w=makeEnvironment(route);
  worldBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,worldBuffer);gl.bufferData(gl.ARRAY_BUFFER,w,gl.STATIC_DRAW);
  dynamicBuffer=gl.createBuffer();
  const pos=gl.getAttribLocation(p,'aPos'),color=gl.getAttribLocation(p,'aColor'),nextPos=gl.getAttribLocation(p,'aNextPos'),restPos=gl.getAttribLocation(p,'aRestPos'),normal=gl.getAttribLocation(p,'aNormal'),mat=gl.getAttribLocation(p,'aMaterial'),proj=gl.getUniformLocation(p,'uProjection'),view=gl.getUniformLocation(p,'uView'),fog=gl.getUniformLocation(p,'uFog'),horizon=gl.getUniformLocation(p,'uHorizon'),zenith=gl.getUniformLocation(p,'uZenith'),cloud=gl.getUniformLocation(p,'uCloud'),grade=gl.getUniformLocation(p,'uGrade'),court=gl.getUniformLocation(p,'uCourtyard'),sampler=gl.getUniformLocation(p,'uAtlas'),textureReadyUniform=gl.getUniformLocation(p,'uTextureReady'),actor=gl.getUniformLocation(p,'uActor'),poseMix=gl.getUniformLocation(p,'uPoseMix'),gaitWeightUniform=gl.getUniformLocation(p,'uGaitWeight'),actorScale=gl.getUniformLocation(p,'uActorScale'),idleUniform=gl.getUniformLocation(p,'uIdleMotion'),strideUniform=gl.getUniformLocation(p,'uStrideScale'),leanUniform=gl.getUniformLocation(p,'uLocomotionLean'),cloth=gl.getUniformLocation(p,'uClothTone'),player=gl.getUniformLocation(p,'uPlayer'),npcUniforms=[0,1,2].map(i=>gl.getUniformLocation(p,'uNpc'+i));
  let disposed=false,cam=null,size=[1,1],textureReady=0,img=null;
  const sky=hex(era.fog),skyHorizon=hex(era.horizon),skyZenith=hex(era.zenith),skyCloud=hex(era.cloud);
  atlas=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,atlas);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,128,128,255]));
  if(typeof Image==='function'){
   img=new Image();img.onload=()=>{if(disposed||gl.isContextLost?.())return;try{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,atlas);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);textureReady=1;}catch(err){console.warn('Travel textures unavailable; geometry fallback retained.',err);}};
   img.onerror=()=>console.warn('Travel atlas could not load; geometry fallback retained.');
   img.src=globalThis.WC_ASSETS?.travelMaterials||'assets/travel-materials.webp';
  }
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.clearColor(...sky,1);
  function resize(){
   if(disposed)return;
   const rect=canvas.getBoundingClientRect?.()||{width:canvas.clientWidth||canvas.width,height:canvas.clientHeight||canvas.height};
   if(rect.width<1||rect.height<1)return;
   const ratio=Math.min(1.5,Math.max(1,globalThis.devicePixelRatio||1));
   const W=Math.min(1600,Math.max(1,Math.round(rect.width*ratio))),H=Math.min(1000,Math.max(1,Math.round(rect.height*ratio)));
   if(canvas.width!==W)canvas.width=W;if(canvas.height!==H)canvas.height=H;size=[W,H];gl.viewport(0,0,W,H);
  }
  // Static vertex stream retains texture normals/material/color. Each animating
  // frame stores only positions (12 bytes/vertex vs the old 40), reusing a rest
  // pose for blend-in/out. The two walking actors share the same mesh cache.
  function draw(buffer,count,frameA=null,frameB=frameA,indexed=false){
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   const stride=VERTEX_SIZE*4;
   gl.enableVertexAttribArray(restPos);gl.vertexAttribPointer(restPos,3,gl.FLOAT,false,stride,0);
   gl.enableVertexAttribArray(color);gl.vertexAttribPointer(color,3,gl.FLOAT,false,stride,12);
   gl.enableVertexAttribArray(normal);gl.vertexAttribPointer(normal,3,gl.FLOAT,false,stride,24);
   gl.enableVertexAttribArray(mat);gl.vertexAttribPointer(mat,1,gl.FLOAT,false,stride,36);
   gl.bindBuffer(gl.ARRAY_BUFFER,frameA?.buffer||buffer);gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,frameA?12:stride,0);
   gl.bindBuffer(gl.ARRAY_BUFFER,frameB?.buffer||buffer);gl.enableVertexAttribArray(nextPos);gl.vertexAttribPointer(nextPos,3,gl.FLOAT,false,frameB?12:stride,0);
   if(indexed){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,rigIndex);gl.drawElements(gl.TRIANGLES,authoredRig.indexCount,gl.UNSIGNED_SHORT,0);}
   else gl.drawArrays(gl.TRIANGLES,0,count);
  }
  const poseKey=(name,frame)=>(name==='player'&&authoredRig?'rig-player':name)+'/'+frame;
  function pose(name,frame){
   const key=poseKey(name,frame);if(poses.has(key))return poses.get(key);
   const active=frame>=0,indexed=name==='player'&&!!authoredRig;
   let data;
   if(indexed){
    if(!rigIndex){rigIndex=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,rigIndex);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,authoredRig.indices,gl.STATIC_DRAW);}
    data=active?skinRig(authoredRig,frame+1):ageHair(rigIdle(authoredRig),authoredRig,era.age);
   }else{
    const model=models[name],mesh=new Mesh(active);
    person(mesh,0,0,0,active?frame/model.frames:0,active&&!model.gesture,model.colors,1,model.parcel,{detail:model.detail,gesture:active&&model.gesture,shadow:false});
    data=new Float32Array(mesh.data);
   }
   const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
   const result={buffer,count:data.length/(active?3:VERTEX_SIZE),indexed};poses.set(key,result);return result;
  }
  function drawActor(name,x,z,yaw,phase,weight,scale=1,tone=[1,1,1],idle=[0,0,0],stride=1,lean=[0,0,0]){
   const base=pose(name,-1),count=models[name].frames,f=clamp(phase,0,.99999999)*count,i=Math.floor(f)%count,j=(i+1)%count;
   let a=null,b=null;if(weight>.012){
    a=pose(name,i);b=pose(name,j);
    if(a.count!==base.count||b.count!==base.count){a=null;b=null;weight=0;}
   }
   gl.uniform3fv(actor,[x,z,yaw]);gl.uniform1f(actorScale,scale);gl.uniform1f(poseMix,f-Math.floor(f));gl.uniform1f(gaitWeightUniform,weight);gl.uniform3fv(cloth,tone);gl.uniform3fv(idleUniform,idle);gl.uniform1f(strideUniform,stride);gl.uniform3fv(leanUniform,lean);draw(base.buffer,base.count,a,b,base.indexed);
  }
  function resetActor(){gl.uniform3fv(actor,[0,0,0]);gl.uniform1f(actorScale,1);gl.uniform1f(poseMix,0);gl.uniform1f(gaitWeightUniform,0);gl.uniform3fv(cloth,[1,1,1]);gl.uniform3fv(idleUniform,[0,0,0]);gl.uniform1f(strideUniform,1);gl.uniform3fv(leanUniform,[0,0,0]);}
  let idleHandle=null,preloadFrame=0;
  const preload=[];for(let i=0;i<GAIT_POSES;i++)for(const name of Object.keys(models))if(i<models[name].frames)preload.push([name,i]);
  const schedulePoses=()=>{
   if(disposed||typeof globalThis.requestIdleCallback!=='function'||idleHandle!==null||preloadFrame>=preload.length)return;
   idleHandle=globalThis.requestIdleCallback(deadline=>{
    idleHandle=null;if(disposed||gl.isContextLost?.())return;
    while(preloadFrame<preload.length&&poses.has(poseKey(...preload[preloadFrame])))preloadFrame++;
    if(preloadFrame<preload.length&&(deadline.didTimeout||deadline.timeRemaining()>3)){const [name,i]=preload[preloadFrame++];pose(name,i);}
    schedulePoses();
   },{timeout:200});
  };
  // Source-tree web hosting loads the same local binary; standalone has it
  // already packed and decodes before the first frame. No network dependency.
  if(!authoredRig&&!globalThis.WC_ASSETS&&typeof globalThis.fetch==='function'){
   globalThis.fetch('assets/hangeol.wcr').then(r=>{if(!r.ok)throw Error('Rig load '+r.status);return r.arrayBuffer();}).then(b=>{
    if(disposed||gl.isContextLost?.())return;authoredRig=decodeRig(b);
    for(const [key,value] of poses)if(key.startsWith('player/')){gl.deleteBuffer(value.buffer);poses.delete(key);}
    preloadFrame=0;schedulePoses();
   }).catch(e=>console.warn('Local character rig unavailable; procedural fallback used.',e));
  }
  function render(s,t,dt,reduced){
   if(disposed||gl.isContextLost?.())return;
   // A stable shoulder-level chase camera always faces toward the destination,
   // so screen directions are invariant even when the actor turns or walks backward.
   const arrival=s.arrived&&!reduced;
   const lead=reduced?0:Math.sin(s.yaw)*s.gaitWeight*.24;
   const eye=[s.x*.90+.32-lead,arrival?2.18:2.42,s.z+(arrival?3.45:4.22)],
    target=[s.x*.99+lead,arrival?1.32:1.25,s.z-(arrival?1.4:1.75)];
   if(!cam||reduced)cam={eye,target};else{
    const a=1-Math.exp(-Math.max(0,dt)*(s.arrived?2.2:8));
    cam.eye=cam.eye.map((v,i)=>lerp(v,eye[i],a));cam.target=cam.target.map((v,i)=>lerp(v,target[i],a));
   }
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(p);
   gl.uniformMatrix4fv(proj,false,matPerspective(Math.PI/3.55,Math.max(.65,size[0]/size[1]),.10,155));
   gl.uniformMatrix4fv(view,false,matView(cam.eye,cam.target));gl.uniform3fv(fog,sky);gl.uniform3fv(horizon,skyHorizon);gl.uniform3fv(zenith,skyZenith);gl.uniform3fv(cloud,skyCloud);gl.uniform3fv(grade,era.grade);gl.uniform3fv(player,[s.x,s.z,1]);s.crowd.forEach((n,i)=>gl.uniform3fv(npcUniforms[i],[n.x,n.z,1]));gl.uniform1f(court,route!=='street'?1:0);
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,atlas);gl.uniform1i(sampler,0);gl.uniform1f(textureReadyUniform,textureReady);
   resetActor();draw(worldBuffer,w.length/VERTEX_SIZE);
   drawActor('player',s.x,s.z,s.yaw,s.posePhase,s.arrived?0:s.gaitWeight,1,era.cloth,idleMotion(t,0,s.gaitWeight,reduced),s.strideScale,reduced?[0,0,0]:s.lean);
   for(const n of s.crowd){const tone=n.index===1?[1.19,.90,.79]:n.index===2?[.95,1.05,1.0]:[1,1,1];
    drawActor(n.model,n.x,n.z,n.yaw,n.posePhase,reduced?0:n.weight,n.scale,tone,idleMotion(t,n.index+1,n.model==='merchant'?0:n.weight,reduced),n.strideScale,reduced?[0,0,0]:n.lean);
   }
   resetActor();
   const m=new Mesh();
   destination(m,s.target[0],s.target[1],t,reduced);
   if(!s.arrived)for(const p of s.interactions)interactionMarker(m,p,s.nearby?.id===p.id,t,reduced);
   const dy=new Float32Array(m.data);
   gl.bindBuffer(gl.ARRAY_BUFFER,dynamicBuffer);gl.bufferData(gl.ARRAY_BUFFER,dy,gl.DYNAMIC_DRAW);draw(dynamicBuffer,dy.length/VERTEX_SIZE);schedulePoses();
  }
  function dispose(){if(disposed)return;disposed=true;if(idleHandle!==null)globalThis.cancelIdleCallback?.(idleHandle);for(const a of poses.values())gl.deleteBuffer(a.buffer);poses.clear();if(rigIndex)gl.deleteBuffer(rigIndex);if(img){img.onload=null;img.onerror=null;}gl.deleteTexture(atlas);gl.deleteBuffer(worldBuffer);gl.deleteBuffer(dynamicBuffer);gl.deleteProgram(p);gl.deleteShader(vs);gl.deleteShader(fs);}
  resize();return{resize,render,dispose,staticVertices:w.length/VERTEX_SIZE};
 }catch(err){
  for(const a of poses.values())gl.deleteBuffer(a.buffer);if(rigIndex)gl.deleteBuffer(rigIndex);if(atlas)gl.deleteTexture(atlas);if(worldBuffer)gl.deleteBuffer(worldBuffer);if(dynamicBuffer)gl.deleteBuffer(dynamicBuffer);if(p)gl.deleteProgram(p);if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);
  console.warn('Wolnam 3D rendering unavailable; use accessible route option.',err);return null;
 }
}
function create(canvas,{route='street',onArrive=()=>{},onStatus=()=>{},reducedMotion=false,completedInteractions=[]}={}){
 const sim=makeSimulation(route,{completedInteractions}),r=renderer(canvas,sim.getState().route);
 if(!r)return null;
 let reduce=!!reducedMotion,elapsed=0,lastStatus='',disposed=false,arrivedSent=false;sim.setReducedMotion(reduce);
 function report(force=false){
  const s=sim.getState(),key=Math.ceil(s.distance)+'/'+s.arrived+'/'+(s.nearby?.id||'')+'/'+s.interactions.filter(p=>p.completed).length;
  if(force||key!==lastStatus){lastStatus=key;onStatus(s);}
 }
 function update(dt){
  if(disposed)return;
  const step=Number.isFinite(dt)?clamp(dt,0,.20):0;
  elapsed+=step;const arrived=sim.update(step);r.render(sim.getState(),elapsed,step,reduce);report();
  if(arrived&&!arrivedSent){arrivedSent=true;onArrive(sim.getState());}
 }
 function interact(id){
  if(disposed)return null;
  const result=sim.interact(id);
  if(result){r.render(sim.getState(),elapsed,0,reduce);report(true);}
  return result;
 }
 const contextLost=ev=>{ev.preventDefault();sim.clearInput();onStatus({...sim.getState(),unavailable:true});};
 const contextRestored=()=>onStatus({...sim.getState(),unavailable:true});
 canvas.addEventListener?.('webglcontextlost',contextLost);canvas.addEventListener?.('webglcontextrestored',contextRestored);
 const resize=()=>{if(disposed)return;r.resize();r.render(sim.getState(),elapsed,0,true);};
 function dispose(){if(disposed)return;disposed=true;sim.clearInput();canvas.removeEventListener?.('webglcontextlost',contextLost);canvas.removeEventListener?.('webglcontextrestored',contextRestored);r.dispose();}
 resize();report(true);
 return {update,interact,setInput:sim.setInput,clearInput:sim.clearInput,resize,dispose,getState:sim.getState,setReducedMotion:value=>{reduce=!!value;sim.setReducedMotion(reduce);}};
}
globalThis.WolnamTravel=Object.freeze({create,makeSimulation,listInteractions,gaitSample,decodeRig,skinRig,turnPace,idleMotion,newLocomotion,advanceLocomotion,version:7});
})();
