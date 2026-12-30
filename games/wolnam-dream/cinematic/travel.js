/* Wolnam's independent procedural 3D travel scenes. No external engine, models or requests.
 * World units are metres, right-handed Y-up, forward -Z. The visual design is a
 * stylised historic approximation, not a reconstruction of a particular 1904 building.
 * All locomotion and collision rules are independent from WebGL and the story controller.
 */
(() => {
'use strict'
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
const ROUTES={
 street:{start:[-.7,11],target:[0,-15.25],name:'청년회 입구',bounds:[-4.35,4.35,-16,13],obstacles:[[-4.5,-3.25,1.6,3.4],[3.4,4.5,-7.5,-5.5]],width:10},
 courtyard:{start:[-3.35,8.3],target:[4.1,-12.3],name:'배움터',bounds:[-6.1,6.1,-15,10],obstacles:[[-1.8,1.65,-5.5,-1.75],[-5.9,-4.2,-8.1,-5.4],[2.6,4.7,2.1,3.75]],width:14}
};
const DIR=['up','down','left','right'];
function makeSimulation(route='street'){
 const map=ROUTES[route]||ROUTES.street;
 let x=map.start[0],z=map.start[1],yaw=0,phase=0,travelled=0,velocity=0,arrived=false,moving=false;
 const totalDistance=Math.hypot(map.start[0]-map.target[0],map.start[1]-map.target[1]);
 let pressed=new Set;
 const radius=.29,baseSpeed=2.45;
 function free(a,b){
  const [minX,maxX,minZ,maxZ]=map.bounds;
  if(a<minX+radius||a>maxX-radius||b<minZ+radius||b>maxZ-radius)return false;
  return !map.obstacles.some(([l,r,t,d])=>a>l-radius&&a<r+radius&&b>t-radius&&b<d+radius);
 }
 const distance=()=>Math.hypot(x-map.target[0],z-map.target[1]);
 function update(seconds){
  if(!Number.isFinite(seconds)||seconds<=0||arrived)return false;
  let left=Math.min(seconds,.2),moved=0;
  const dx=Number(pressed.has('right'))-Number(pressed.has('left')),
   dz=Number(pressed.has('down'))-Number(pressed.has('up')),mag=Math.hypot(dx,dz);
  while(left>1e-8){
   const dt=Math.min(1/60,left);left-=dt;const ox=x,oz=z;
   velocity=lerp(velocity,mag?baseSpeed:0,1-Math.exp(-dt*(mag?10:24)));
   if(mag){
    const vx=dx/mag*velocity*dt,vz=dz/mag*velocity*dt;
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
    if(d>1e-7){const turn=Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw));yaw+=turn*(1-Math.exp(-dt*13));}
   }
   if(distance()<1.02){arrived=true;pressed.clear();velocity=0;break;}
  }
  // One gait cycle per 1.22m; phase does not advance if collision blocked the body.
  moving=moved>1e-6&&!arrived;travelled+=moved;phase=(travelled/1.22)%1;
  return arrived;
 }
 return {update,setInput:(direction,on)=>{if(!DIR.includes(direction))return;if(on)pressed.add(direction);else pressed.delete(direction);},
  clearInput:()=>{pressed.clear();velocity=0;moving=false;},getState:()=>({route:ROUTES[route]?route:'street',x,z,yaw,phase,velocity:pressed.size?velocity:0,moving,distance:distance(),totalDistance,arrived,target:[...map.target],destination:map.name,travelled,progress:arrived?1:clamp(1-distance()/totalDistance,0,1),text:arrived?map.name+'에 도착했습니다':map.name+'까지 약 '+Math.ceil(distance())+'m'}),map};
}
const hex=s=>[parseInt(s.slice(0,2),16)/255,parseInt(s.slice(2,4),16)/255,parseInt(s.slice(4,6),16)/255];
const mul=(c,v)=>c.map(n=>clamp(n*v,0,1));
const C={
 ground:hex('8d8062'),stone:hex('968b6f'),rim:hex('59564a'),rock:hex('706b5a'),earth:hex('927758'),
 plaster:hex('c5ad83'),plasterDark:hex('a68f70'),wood:hex('49392e'),woodLight:hex('796049'),roof:hex('3e4a44'),roofTile:hex('515950'),
 roofEdge:hex('3b3732'),green:hex('485949'),leaf:hex('62715b'),leafGold:hex('9a9361'),
 gold:hex('d9b96b'),paper:hex('d7c5a0'),shadow:hex('5b5849'),skin:hex('c7a07d'),
 blue:hex('536c70'),coat:hex('748f85'),trouser:hex('c6bda7'),shoe:hex('3b3930'),hair:hex('44392f'),white:hex('e7d8b9')
};
const vadd=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],vsub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],vmul=(a,t)=>a.map(n=>n*t);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{let l=Math.hypot(...a)||1;return a.map(n=>n/l);};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const tint=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
const sun=norm([-.52,.87,.34]);
class Mesh {
 constructor(){this.data=[]}
 face(a,b,c,col,shade=true){
  const n=norm(cross(vsub(b,a),vsub(c,a)));
  const k=shade?.68+.32*Math.max(0,dot(n,sun)):1;
  const color=mul(col,k);
  for(const p of [a,b,c])this.data.push(...p,...color);
 }
 quad(a,b,c,d,col,shade=true){this.face(a,b,c,col,shade);this.face(a,c,d,col,shade);}
 box(x,y,z,w,h,d,col){
  const a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c=[x+w/2,y,z+d/2],e=[x-w/2,y,z+d/2],
   A=[a[0],y+h,a[2]],B=[b[0],y+h,b[2]],C1=[c[0],y+h,c[2]],E=[e[0],y+h,e[2]];
  this.quad(a,A,B,b,col);this.quad(b,B,C1,c,col);this.quad(c,C1,E,e,col);this.quad(e,E,A,a,col);this.quad(A,E,C1,B,col);this.quad(a,b,c,e,col);
 }
 cylinder(a,b,r1,r2,col,segments=8){
  const axis=norm(vsub(b,a)),p=norm(cross(axis,Math.abs(axis[1])>.94?[1,0,0]:[0,1,0])),q=cross(axis,p);
  const point=(v,r,t)=>vadd(v,vadd(vmul(p,r*Math.cos(t)),vmul(q,r*Math.sin(t))));
  for(let i=0;i<segments;i++){let t=i/segments*TAU,s=(i+1)/segments*TAU;
   const A=point(a,r1,t),B=point(a,r1,s),D=point(b,r2,t),E=point(b,r2,s);
   this.quad(A,B,E,D,col);this.face(a,B,A,col);this.face(b,D,E,col);
  }
 }
 ellipsoid(x,y,z,rx,ry,rz,col,segments=9,rings=6,yaw=0){
  const co=Math.cos(yaw),si=Math.sin(yaw),pt=(t,p)=>{let xx=rx*Math.sin(p)*Math.cos(t),zz=rz*Math.sin(p)*Math.sin(t);return [x+xx*co-zz*si,y+ry*Math.cos(p),z+xx*si+zz*co];};
  for(let i=0;i<segments;i++)for(let j=0;j<rings;j++){const t=i/segments*TAU,T=(i+1)/segments*TAU,p=j/rings*Math.PI,P=(j+1)/rings*Math.PI;
   this.quad(pt(t,p),pt(T,p),pt(T,P),pt(t,P),col);}
 }
 oval(x,z,rx,rz,color,y=.012){
  const center=[x,y,z];for(let i=0;i<24;i++){const a=i/24*TAU,b=(i+1)/24*TAU;
   this.face(center,[x+rx*Math.cos(b),y,z+rz*Math.sin(b)],[x+rx*Math.cos(a),y,z+rz*Math.sin(a)],color,false);}
 }
}
function seedRandom(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function pave(m,x,z,w,d,c,r){
 const p=[x-w/2,z-d/2],q=[x+w/2,z+d/2],h=.022+r()*.025;
 const a=[p[0]+r()*.08,h,p[1]+r()*.09],b=[q[0]-r()*.08,h,p[1]+r()*.09],cc=[q[0]-r()*.08,h,q[1]-r()*.09],e=[p[0]+r()*.08,h,q[1]-r()*.09];
 m.quad(a,e,cc,b,c);m.quad(a,b,[b[0],.008,b[2]],[a[0],.008,a[2]],mul(c,.78));
}
function roof(m,x,y,z,w,d,col){
 // A shallow Korean-style curved tile roof: ridge along X, upward lift on eave ends.
 const depth=d/2+.47,width=w/2+.5;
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
 // Under-eave shadow and end gables.
 for(let side of [-1,1]){const a=point(side,-1),b=point(side,0),c=point(side,1);
  m.face(a,b,c,C.wood,false);}
}
function house(m,x,z,w,d,height,r,{front=1,lit=false,screen=true}={}){
 const base=.22;
 m.box(x,0,z,w+.18,base,d+.18,C.rock);
 m.box(x,base,z,w,height-base,d,mul(C.plaster,.9+r()*.13));
 const facez=z+front*d/2;
 // Dark timber grid, entry doors, paper lattice, kick plinth.
 m.box(x,.22,facez,w,.20,.085,C.woodLight);
 m.box(x,height-.20,facez,w,.18,.13,C.wood);
 const n=Math.max(2,Math.round(w/1.15));
 for(let i=0;i<=n;i++){m.box(x-w/2+w*i/n,.2,facez,.13,height-.16,.16,C.wood);}
 for(let i=0;i<n;i++){
  const u=x-w/2+w*(i+.5)/n;
  m.box(u,.44,facez+front*.035,w/n-.23,1.4,.10,lit?C.paper:mul(C.paper,.83));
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
   m.box(fx,.58,Z,.075,1.12,d/N-.25,mul(C.paper,lit?.86:.72));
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
function tree(m,x,z,s=1){
 const bark=mul(C.woodLight,.76);
 m.cylinder([x,0,z],[x+.06*s,2.7*s,z],.19*s,.065*s,bark,8);
 for(let k=0;k<7;k++){let a=k*2.399,rad=(.65+k%3*.2)*s,j=1.85*s+k%2*.64*s;
  const b=[x+Math.cos(a)*rad,j+.85*s,z+Math.sin(a)*rad];m.cylinder([x,j,z],b,.075*s,.024*s,bark,6);}
 for(let k=0;k<10;k++){let a=k*2.399,h=2.62*s+(k%3)*.36*s,r=(.68+k%4*.16)*s;
  m.ellipsoid(x+Math.cos(a)*r,h,z+Math.sin(a)*r,.93*s,.57*s,.74*s,k%3===0?C.leafGold:k%3===1?C.green:C.leaf,7,4);}
}
function stall(m,x,z,r){
 m.box(x,.05,z,1.6,.80,.9,C.woodLight);m.box(x,.84,z,1.75,.10,1,C.wood);
 for(let j=0;j<4;j++)m.box(x,.13+j*.18,z+.47,1.55,.026,.026,mul(C.wood,.85));
 for(let side of [-1,1])m.box(x+side*.8,.07,z-.43,.055,1.98,.055,C.wood);
 const cloth=hex('69786c');m.quad([x-1.03,2.1,z-.6],[x-1.03,1.88,z+.62],[x+1.03,1.88,z+.62],[x+1.03,2.1,z-.6],cloth,false);
 for(let j=0;j<8;j++)m.box(x-1+j*.27,1.77,z+.6,.25,.12,.048,mul(cloth,j%2?.88:.98));
 for(let i=0;i<4;i++){m.cylinder([x-.55+i*.35,.94,z],[x-.55+i*.35,1.12+r()*.13,z],.13,.16,mul(C.paper,.82+r()*.25),7);}
}
function lantern(m,x,z,y=1.8){
 m.cylinder([x,0,z],[x,y+.09,z],.055,.04,C.wood,6);
 m.box(x,y,z,.20,.35,.20,C.paper);
 m.box(x,y+.32,z,.30,.06,.30,C.wood);
 m.box(x,y-.06,z,.28,.065,.28,C.wood);
 for(let k of [-1,1])m.box(x+k*.1,y,z+.10,.025,.32,.03,C.wood);
}
function jars(m,x,z,s=.6){
 for(let i=0;i<3;i++){
  let q=x+i*.55*s;const cc=mul(C.woodLight,.7+i*.07);
  m.ellipsoid(q,.33*s,z,.22*s,.33*s,.23*s,cc,9,5);
  m.cylinder([q,.51*s,z],[q,.65*s,z],.14*s,.12*s,cc,10);
  m.cylinder([q,.65*s,z],[q,.69*s,z],.175*s,.16*s,C.wood,10);
 }
}
function makeEnvironment(route){
 const m=new Mesh(),r=seedRandom(route==='courtyard'?23990:8820),courtyard=route==='courtyard',map=ROUTES[route]||ROUTES.street;
 const width=map.width,extent=width/2;
 m.box(0,-.07,-6,92,.06,103,C.ground);
 // Earthen lane with irregular pale stepping stones, uneven gutters, kerb and tufts.
 const rows=60;
 for(let j=0;j<rows;j++){
  let z=14-j*.71;
  for(let k=0;k<Math.ceil(width/.82);k++){
   let x=-extent+.4+k*.86+(j%2)*.19;
   if(Math.abs(x)>extent-.1)continue;
   let path=Math.abs(x)<2.1;
   if(courtyard)path=Math.abs(x+2.2)<.8||Math.abs(x-3.8)<.8||Math.abs(z+11)<1;
   if(path||r()>.58)pave(m,x,z,.75+r()*.08,.56+r()*.06,mul(path?C.stone:C.earth,.83+r()*.31),r);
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
    house(m,s*(7.7+r()*.3),z,4.4,5.6,2.8+r()*.5,r,{front:1,lit:j%2===0});
    wall(m,s*4.92,z, .34,5.92, j===1?1.02:1.32,r);
    // lanterns and gates along the outer lane
    if(j%2===0)lantern(m,s*4.47,z-1.4,1.55);
   }
   for(let j=0;j<4;j++)tree(m,s*(8.4+r()*1.9),8-j*8,1.1+r()*.3);
  }
  stall(m,-3.86,2.5,r);jars(m,3.95,-6.25,1.12);
  // Main passage, with massive wooden columns and low stone flanks.
  gate(m,0,-17.0,3.8);wall(m,-3.75,-17,3.64,.52,1.4,r);wall(m,3.75,-17,3.64,.52,1.4,r);
  house(m,0,-23.0,7.3,4.2,2.8,r,{lit:true});tree(m,4.2,-21,.95);
 }else{
  for(let s of [-1,1]){
   wall(m,s*6.78,-2,.43,28,1.5,r);
   for(let j=0;j<4;j++)house(m,s*9.6,8-j*7,4.4,5.6,2.9,r,{lit:true});
   for(let j=0;j<3;j++)tree(m,s*7.5,8-j*9,1.15);
  }
  // Study building, the goal is a distinct open front with rows of lattice panels.
  house(m,-3.35,-17.8,5.3,4.2,2.7,r,{lit:true});
  house(m,3.76,-17.4,5.0,4.0,2.9,r,{lit:true});
  gate(m,4.1,-14.0,2.2);
  wall(m,-.9,-14.0,5.6,.30,1.0,r);
  // The approach is open behind the start so the chase camera cannot clip a gate.
  wall(m,4.35,10.65,4,.33,.82,r);
  m.box(-.05,.025,-3.6,3.65,.24,4.0,C.rock);
  m.box(-.05,.265,-3.6,3.35,.12,3.65,C.earth);
  tree(m,-.1,-3.6,1.40);
  for(let i=0;i<4;i++){m.ellipsoid(-1+.58*i,.38,-2.45,.16,.11,.14,C.leaf,7,4);}
  stall(m,-5,-6.8,r);stall(m,3.6,2.95,r);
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
 // Courtyard/street bystanders are static meshes: this keeps per-frame dynamic geometry small.
 const nearNPCs=route==='courtyard'?[
    [-5.36,4.8,1.4,0.93],[5.22,-6.7,-1.9,1.07],[-3.9,-10.2,.80,1.12]
   ]:[[-3.25,8.8,1.1,.98],[3.72,2.25,-1.65,1.07],[-3.5,-8.1,1.1,1.04]];
 const palette=[{coat:hex('8d795a'),pants:hex('c0b397'),longCoat:true},{coat:hex('77736b'),pants:hex('d3c6a7'),hat:true,longCoat:true},{coat:hex('6d6856'),pants:hex('b0a38e')}];
 nearNPCs.forEach((a,i)=>person(m,a[0],a[1],a[2],0,false,palette[i],a[3],i===2));
 return new Float32Array(m.data);
}
function person(m,x,z,yaw,phase,walk,colors={},scale=1,parcel=false){
 const coat=colors.coat||C.coat,pants=colors.pants||C.trouser,skin=colors.skin||C.skin;
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const world=(a,b,d)=>[x+scale*(a*c-d*s),b*scale,z+scale*(a*s+d*c)];
 const ell=(a,b,d,rx,ry,rz,col,segments=9,rings=6)=>{const [X,Y,Z]=world(a,b,d);m.ellipsoid(X,Y,Z,rx*scale,ry*scale,rz*scale,col,segments,rings,yaw);};
 const link=(a,b,r1,r2,col,n=8)=>m.cylinder(world(...a),world(...b),r1*scale,r2*scale,col,n);
 const bob=walk?.018*(1-Math.cos(phase*TAU*2)) :0;
 const hipY=.755+bob;
 m.oval(x,z,.27*scale,.16*scale,C.shadow,.034);
 // Heel-to-toe contact gait: each foot stays at floor height through stance, sweeps
 // from front to rear, then lifts through a shorter recovery arc. Stride is distance-driven.
 for(let side of [-1,1]){
  const p=(phase+(side===1?.5:0))%1;
  const stance=p<.59;
  const fz=walk?(stance?lerp(-.36,.36,p/.59):lerp(.36,-.36,(p-.59)/.41)):-.025;
  const fy=walk&&!stance?.15*Math.sin(Math.PI*(p-.59)/.41):0;
  const ax=side*.116,ankle=[ax,.078+fy,fz],hip=[side*.112,hipY,0];
  const knee=[ax,.40+fy*.21,(fz*.52)-.055-(fy*.43)];
  link(hip,knee,.106,.094,pants);
  link(knee,ankle,.094,.069,pants);
  ell(ax,.041+fy,fz-.052,.083,.045,.145,C.shoe,8,4);
 }
 // Traditional jacket, shoulders and overlapping collar; mostly read from behind.
 const waist=[0,hipY-.02,0],chest=[0,1.25+bob,0];
 link(waist,chest,.215,.20,coat,8);
 ell(0,1.19+bob,0,.205,.20,.116,coat);
 ell(0,.85+bob,.012,.24,colors.longCoat?.28:.15,.137,mul(coat,.94));
 if(parcel)link([.15,1.27+bob,.114],[-.19,.87+bob,.135],.024,.023,C.woodLight,5);
 link([0,1.26+bob,0],[0,1.38+bob,0],.063,.067,skin,8);
 // Collar/back strip boundary
 ell(0,1.36+bob,.018,.102,.056,.085,C.white,8,4);
 for(let side of [-1,1]){
  const sw=walk?Math.sin((phase+(side===1?.5:0))*TAU):0;
  const zArm=parcel&&side===-1?-.12:sw*.17;
  const shoulder=[side*.18,1.23+bob,0],elbow=[side*.254,1.03+bob,zArm],hand=[side*.238,.82+bob,zArm*1.47-.04];
  link(shoulder,elbow,.082,.062,coat);
  link(elbow,hand,.062,.049,mul(coat,.97));
  ell(...hand,.054,.073,.048,skin,8,4);
 }
 ell(0,1.51+bob,0,.126,.159,.123,skin,12,7);
 // Hair cap and low topknot, ears. The main actor is a young fictional messenger.
 ell(0,1.58+bob,.024,.127,.106,.115,C.hair,12,6);
 ell(0,1.652+bob,.045,.045,.047,.047,C.hair,8,5);
 ell(-.124,1.50+bob,-.002,.019,.044,.029,skin);
 ell(.124,1.50+bob,-.002,.019,.044,.029,skin);
 if(colors.hat){
  const A=world(0,1.638+bob,.015),B=world(0,1.75+bob,.015);
  m.cylinder(A,B,.119*scale,.106*scale,C.hair,10);
  const L=world(0,1.638+bob,.015),U=world(0,1.656+bob,.015);
  m.cylinder(L,U,.245*scale,.245*scale,mul(C.hair,.86),14);
 }
 // Small eyes remain readable when turning around; no copied facial assets.
 ell(-.047,1.535+bob,-.111,.009,.011,.008,C.hair,6,3);
 ell(.047,1.535+bob,-.111,.009,.011,.008,C.hair,6,3);
 if(parcel){
  const p=world(-.25,.85+bob,-.16);
  m.ellipsoid(p[0],p[1],p[2],.115*scale,.15*scale,.045*scale,C.paper,7,4,yaw);
 }
}
function destination(m,x,z,t,reduced){
 const glow=C.gold,pulse=reduced?1:1+.09*Math.sin(t*2.4);
 // Ground inlaid rings and a three-dimensional diamond above the entrance.
 for(let i=0;i<32;i++){const a=i/32*TAU,b=(i+1)/32*TAU;
  let r=.83*pulse,R=.91*pulse;
  m.quad([x+r*Math.cos(a),.075,z+r*Math.sin(a)],[x+r*Math.cos(b),.075,z+r*Math.sin(b)],[x+R*Math.cos(b),.075,z+R*Math.sin(b)],[x+R*Math.cos(a),.075,z+R*Math.sin(a)],glow,false);
 }
 let h=2.06+(reduced?0:Math.sin(t*2.4)*.1);
 const center=[x,h,z],top=[x,h+.23,z],bottom=[x,h-.23,z];
 for(let i=0;i<4;i++){let a=i/4*TAU+t*.34,b=(i+1)/4*TAU+t*.34,p=[x+.145*Math.cos(a),h,z+.145*Math.sin(a)],q=[x+.145*Math.cos(b),h,z+.145*Math.sin(b)];
  m.face(top,p,q,glow,false);m.face(bottom,q,p,mul(glow,.80),false);
 }
}
function matPerspective(fovy,aspect,near,far){
 const f=1/Math.tan(fovy*.5),nf=1/(near-far);
 return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0]);
}
function matView(eye,target){
 const z=norm(vsub(eye,target)),x=norm(cross([0,1,0],z)),y=cross(z,x);
 return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
}
const VERT='attribute vec3 aPos; attribute vec3 aColor; uniform mat4 uProjection; uniform mat4 uView; varying vec3 vColor; varying vec3 vWorld; varying float vDepth; void main(){ vec4 v=uView*vec4(aPos,1.0); gl_Position=uProjection*v; vColor=aColor; vWorld=aPos; vDepth=-v.z; }';
const FRAG='precision mediump float; varying vec3 vColor; varying vec3 vWorld; varying float vDepth; uniform vec3 uFog; uniform float uCourtyard; float hash(vec3 p){p=fract(p*0.1031); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); } void main(){float grain=hash(floor(vWorld*vec3(46.0,59.0,43.0))); float bands=sin(vWorld.x*5.7+vWorld.z*8.3+vWorld.y*12.0)*sin(vWorld.z*6.4-vWorld.y*4.2); vec3 c=vColor*(0.967+0.047*grain+0.014*bands); float lane=mix(4.7,6.45,uCourtyard); float nearFloor=1.0-smoothstep(0.02,0.26,vWorld.y); float occlusion=smoothstep(lane-2.8,lane,abs(vWorld.x)); float shade=nearFloor*occlusion*(vWorld.x<0.0?0.32:0.14); vec2 tree=vWorld.xz-vec2(-0.1,-3.6); shade+=uCourtyard*nearFloor*0.13*(1.0-smoothstep(1.0,2.9,length(tree))); c*=1.0-shade; c*=vec3(1.055,1.005,0.945); float fog=clamp((vDepth-7.0)/54.0,0.0,0.86); fog=fog*fog*(3.0-2.0*fog); c=mix(c,uFog,fog); gl_FragColor=vec4(c,1.0); }';
function renderer(canvas,route){
 let gl;
 try{gl=canvas.getContext('webgl',{alpha:false,antialias:true,depth:true,powerPreference:'low-power'})||canvas.getContext('experimental-webgl',{alpha:false,depth:true});}catch{return null;}
 if(!gl||typeof gl.createShader!=='function')return null;
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const log=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(log||'Shader compile failed');}return s;};
 let vs,fs,p,worldBuffer,dynamicBuffer;
 try{
  vs=shader(gl.VERTEX_SHADER,VERT);fs=shader(gl.FRAGMENT_SHADER,FRAG);p=gl.createProgram();gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)||'Program link failed');
  const w=makeEnvironment(route);
  worldBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,worldBuffer);gl.bufferData(gl.ARRAY_BUFFER,w,gl.STATIC_DRAW);
  dynamicBuffer=gl.createBuffer();
  const pos=gl.getAttribLocation(p,'aPos'),color=gl.getAttribLocation(p,'aColor'),proj=gl.getUniformLocation(p,'uProjection'),view=gl.getUniformLocation(p,'uView'),fog=gl.getUniformLocation(p,'uFog'),court=gl.getUniformLocation(p,'uCourtyard');
  let disposed=false,cam=null,size=[1,1];
  const sky=hex(route==='courtyard'?'bdb49b':'b1b7a4');
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.clearColor(...sky,1);
  function resize(){
   if(disposed)return;
   const rect=canvas.getBoundingClientRect?.()||{width:canvas.clientWidth||canvas.width,height:canvas.clientHeight||canvas.height};
   if(rect.width<1||rect.height<1)return;
   const ratio=Math.min(1.5,Math.max(1,globalThis.devicePixelRatio||1));
   const W=Math.min(1600,Math.max(1,Math.round(rect.width*ratio))),H=Math.min(1000,Math.max(1,Math.round(rect.height*ratio)));
   if(canvas.width!==W)canvas.width=W;if(canvas.height!==H)canvas.height=H;size=[W,H];gl.viewport(0,0,W,H);
  }
  function draw(buffer,count){
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,24,0);
   gl.enableVertexAttribArray(color);gl.vertexAttribPointer(color,3,gl.FLOAT,false,24,12);gl.drawArrays(gl.TRIANGLES,0,count);
  }
  function render(s,t,dt,reduced){
   if(disposed||gl.isContextLost?.())return;
   // A stable shoulder-level chase camera always faces toward the destination,
   // so screen directions are invariant even when the actor turns or walks backward.
   const eye=[s.x*.72,3.75,s.z+6.1],target=[s.x*.96,1.14,s.z-2.8];
   if(!cam||reduced)cam={eye,target};else{
    const a=1-Math.exp(-Math.max(0,dt)*8);
    cam.eye=cam.eye.map((v,i)=>lerp(v,eye[i],a));cam.target=cam.target.map((v,i)=>lerp(v,target[i],a));
   }
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(p);
   gl.uniformMatrix4fv(proj,false,matPerspective(Math.PI/3.1,Math.max(.65,size[0]/size[1]),.10,96));
   gl.uniformMatrix4fv(view,false,matView(cam.eye,cam.target));gl.uniform3fv(fog,sky);gl.uniform1f(court,route==='courtyard'?1:0);
   draw(worldBuffer,w.length/6);
   const m=new Mesh();
   person(m,s.x,s.z,s.yaw,s.phase,s.moving&&s.velocity>.13&&s.distance>1.02,{},1,true);
   destination(m,s.target[0],s.target[1],t,reduced);
   const dy=new Float32Array(m.data);
   gl.bindBuffer(gl.ARRAY_BUFFER,dynamicBuffer);gl.bufferData(gl.ARRAY_BUFFER,dy,gl.DYNAMIC_DRAW);draw(dynamicBuffer,dy.length/6);
  }
  function dispose(){if(disposed)return;disposed=true;gl.deleteBuffer(worldBuffer);gl.deleteBuffer(dynamicBuffer);gl.deleteProgram(p);gl.deleteShader(vs);gl.deleteShader(fs);}
  resize();return{resize,render,dispose,staticVertices:w.length/6};
 }catch(err){
  if(worldBuffer)gl.deleteBuffer(worldBuffer);if(dynamicBuffer)gl.deleteBuffer(dynamicBuffer);if(p)gl.deleteProgram(p);if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);
  console.warn('Wolnam 3D rendering unavailable; use accessible route option.',err);return null;
 }
}
function create(canvas,{route='street',onArrive=()=>{},onStatus=()=>{},reducedMotion=false}={}){
 const sim=makeSimulation(route),r=renderer(canvas,sim.getState().route);
 if(!r)return null;
 let reduce=!!reducedMotion,elapsed=0,lastStatus='',disposed=false,arrivedSent=false;
 function report(force=false){
  const s=sim.getState(),key=Math.ceil(s.distance)+'/'+s.arrived;
  if(force||key!==lastStatus){lastStatus=key;onStatus(s);}
 }
 function update(dt){
  if(disposed)return;
  const step=Number.isFinite(dt)?clamp(dt,0,.20):0;
  elapsed+=step;const arrived=sim.update(step);r.render(sim.getState(),elapsed,step,reduce);report();
  if(arrived&&!arrivedSent){arrivedSent=true;onArrive(sim.getState());}
 }
 const contextLost=ev=>{ev.preventDefault();sim.clearInput();onStatus({...sim.getState(),unavailable:true});};
 const contextRestored=()=>onStatus({...sim.getState(),unavailable:true});
 canvas.addEventListener?.('webglcontextlost',contextLost);canvas.addEventListener?.('webglcontextrestored',contextRestored);
 const resize=()=>{if(disposed)return;r.resize();r.render(sim.getState(),elapsed,0,true);};
 function dispose(){if(disposed)return;disposed=true;sim.clearInput();canvas.removeEventListener?.('webglcontextlost',contextLost);canvas.removeEventListener?.('webglcontextrestored',contextRestored);r.dispose();}
 resize();report(true);
 return {update,setInput:sim.setInput,clearInput:sim.clearInput,resize,dispose,getState:sim.getState,setReducedMotion:value=>{reduce=!!value;}};
}
globalThis.WolnamTravel=Object.freeze({create,makeSimulation,version:1});
})();
