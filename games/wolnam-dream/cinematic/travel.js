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
 ground:hex('827164'),stone:hex('a49585'),rim:hex('59564a'),rock:hex('77716b'),earth:hex('8e725a'),
 plaster:hex('c7ad8c'),plasterDark:hex('a28b7b'),wood:hex('523b30'),woodLight:hex('866647'),roof:hex('424855'),roofTile:hex('646572'),
 roofEdge:hex('3b3732'),green:hex('485949'),leaf:hex('62715b'),leafGold:hex('9a9361'),
 gold:hex('d9b96b'),paper:hex('d7c5a0'),shadow:hex('5b5849'),skin:hex('c7a07d'),
 blue:hex('536c70'),coat:hex('454955'),trouser:hex('504137'),shoe:hex('443831'),hair:hex('332a28'),white:hex('e7d8b9'),
 glow:hex('ffe0a0'),bag:hex('795337'),blossom:hex('c59791')
};
const vadd=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],vsub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],vmul=(a,t)=>a.map(n=>n*t);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{let l=Math.hypot(...a)||1;return a.map(n=>n/l);};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const tint=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
const sun=norm([-.66,.75,.23]);
// The texture atlas is a separate original painted asset; ids map to the 4x2 grid.
// Surface categories are carried per vertex; triplanar UVs keep metres consistent.
const MAT={stone:0,wood:1,tile:2,plaster:3,cloth:4,ceramic:5,bark:6,leaf:7,plain:8,glow:9};
const VERTEX_SIZE=10,GAIT_POSES=24;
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
 constructor(){this.data=[];this.mat=null}
 face(a,b,c,col,shade=true,normals=null,material=this.mat??materialFor(col)){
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
   return {p:[x+xx*co-zz*si,y+ry*ny,z+xx*si+zz*co],n:norm([nnx*co-nnz*si,ny/ry,nnx*si+nnz*co])};};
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
function makeEnvironment(route){
 const m=new Mesh(),r=seedRandom(route==='courtyard'?23990:8820),courtyard=route==='courtyard',map=ROUTES[route]||ROUTES.street;
 const width=map.width,extent=width/2;
 // Distant gradient sky surface behind the skyline. Fixed orientation keeps it stable while walking.
 m.mat=10;m.quad([-120,-1,-74],[120,-1,-74],[120,70,-74],[-120,70,-74],[1,1,1],false);m.mat=null;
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
   if(path||r()>.68)pave(m,x,z,.75+r()*.08,.56+r()*.06,mul(path?C.stone:C.earth,.92+r()*.16),r);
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
   for(let j=0;j<4;j++)tree(m,s*(8.4+r()*1.9),8-j*8,1.1+r()*.3,j===1&&s===-1||j===2&&s===1);
  }
  stall(m,-3.86,2.5,r);jars(m,3.95,-6.25,1.12);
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
  house(m,-3.35,-17.8,5.3,4.2,2.7,r,{lit:true});
  house(m,3.76,-17.4,5.0,4.0,2.9,r,{lit:true});
  gate(m,4.1,-14.0,2.2);
  wall(m,-.9,-14.0,5.6,.30,1.0,r);
  // The approach is open behind the start so the chase camera cannot clip a gate.
  wall(m,4.35,10.65,4,.33,.82,r);
  m.box(-.05,.025,-3.6,3.65,.24,4.0,C.rock);
  m.box(-.05,.265,-3.6,3.35,.12,3.65,C.earth);
  tree(m,-.1,-3.6,1.40,true);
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
    [-5.36,4.8,1.4,.96],[5.22,-6.7,-1.9,1.04],[-3.9,-10.2,.80,1.06],[4.9,6.6,-1.2,1.02],[-4.1,-9.7,1.9,1.01],[5.25,-.8,-1.1,.98]
   ]:[[-3.7,8.8,1.1,.98],[3.72,2.25,-1.65,1.04],[-3.5,-8.1,1.1,1.02],[3.85,7.8,-1.4,1.02],[3.85,-12,-.7,1.06],[-3.65,-12.9,1.8,.95]];
 const palette=[{coat:hex('87725e'),pants:hex('b8a996'),longCoat:true},{coat:hex('66626e'),pants:hex('bdb19b'),hat:true,longCoat:true},{coat:hex('83755a'),pants:hex('5a5146')},{coat:hex('6b687b'),pants:hex('a6927c'),longCoat:true},{coat:hex('a19a8e'),pants:hex('554b42'),hat:true},{coat:hex('755c63'),pants:hex('a59682'),longCoat:true}];
 nearNPCs.forEach((a,i)=>person(m,a[0],a[1],a[2],0,false,palette[i%palette.length],a[3],i===2||i===5));
 return new Float32Array(m.data);
}
function person(m,x,z,yaw,phase,walk,colors={},scale=1,parcel=false){
 const coat=colors.coat||C.coat,pants=colors.pants||C.trouser,skin=colors.skin||C.skin;
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const world=(a,b,d)=>[x+scale*(a*c-d*s),b*scale,z+scale*(a*s+d*c)];
 const ell=(a,b,d,rx,ry,rz,col,segments=12,rings=8)=>{const [X,Y,Z]=world(a,b,d);m.ellipsoid(X,Y,Z,rx*scale,ry*scale,rz*scale,col,segments,rings,yaw);};
 const link=(a,b,r1,r2,col,n=14)=>m.cylinder(world(...a),world(...b),r1*scale,r2*scale,col,n);
 const bob=walk?.014*(1-Math.cos(phase*TAU*2)):0,hipY=.795+bob;
 // Soft concentric ground contact, tucked beneath the shoes.
 if(!parcel||x!==0||z!==0)m.oval(x,z,.18*scale,.14*scale,mul(C.shadow,.83),.035);
 for(let side of [-1,1]){
  const p=(phase+(side===1?.5:0))%1,stance=p<.59;
  const fz=walk?(stance?lerp(-.36,.36,p/.59):lerp(.36,-.36,(p-.59)/.41)):-.025;
  const fy=walk&&!stance?.115*Math.sin(Math.PI*(p-.59)/.41):0;
  const ax=side*.104,ankle=[ax,.092+fy,fz],hip=[side*.105,hipY,0];
  const knee=[ax,.427+fy*.32,(fz*.50)-.075-(fy*.42)];
  m.mat=MAT.cloth;link(hip,knee,.097,.082,pants);ell(...knee,.084,.09,.084,pants,12,7);link(knee,ankle,.081,.061,pants);
  ell(ax,.125+fy,fz,.064,.053,.064,mul(pants,.76),10,6);
  m.mat=MAT.plain;ell(ax,.047+fy,fz-.055,.077,.046,.143,C.shoe,14,7);
  ell(ax,.028+fy,fz-.055,.079,.022,.145,mul(C.shoe,.75),12,5);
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
  const sw=walk?Math.sin((phase+(side===1?.5:0))*TAU):0;
  const zArm=sw*.15,shoulder=[side*.188,1.205+bob,0],elbow=[side*.244,1.01+bob,zArm],hand=[side*.225,.80+bob,zArm*1.35-.04];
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
 ell(0,1.559+bob,.01,.114,.082,.113,C.hair,20,10);
 ell(0,1.514+bob,.055,.110,.094,.076,C.hair,18,10);
 for(let i=0;i<9;i++){
  const a=i*TAU/9;
  ell(Math.cos(a)*.067,1.587+bob+Math.sin(i*2.1)*.009,.006+Math.sin(a)*.064,.043,.037,.055,mul(C.hair,1.10+i%3*.04),12,7);
 }
 for(let side of [-1,1]){
  ell(side*.039,1.505+bob,-.107,.020,.008,.006,mul(skin,.68),12,6);
  ell(side*.039,1.503+bob,-.111,.008,.007,.004,C.hair,10,5);
  ell(side*.039,1.522+bob,-.104,.026,.005,.006,C.hair,10,5);
 }
 ell(0,1.429+bob,-.107,.027,.004,.008,mul(skin,.66),12,5);
 if(colors.hat){
  const A=world(0,1.604+bob,.008),B=world(0,1.754+bob,.008);
  m.cylinder(A,B,.115*scale,.100*scale,C.hair,20);
  m.cylinder(A,world(0,1.620+bob,.008),.224*scale,.224*scale,mul(C.hair,.88),24);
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
function matPerspective(fovy,aspect,near,far){
 const f=1/Math.tan(fovy*.5),nf=1/(near-far);
 return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0]);
}
function matView(eye,target){
 const z=norm(vsub(eye,target)),x=norm(cross([0,1,0],z)),y=cross(z,x);
 return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
}
const VERT=`
attribute vec3 aPos;attribute vec3 aNextPos;attribute vec3 aColor;attribute vec3 aNormal;attribute float aMaterial;
uniform mat4 uProjection;uniform mat4 uView;uniform vec3 uActor;uniform float uPoseMix;
varying vec3 vColor;varying vec3 vWorld;varying vec3 vTexturePos;varying vec3 vNormal;varying float vMaterial;varying float vDepth;
void main(){vec3 p=mix(aPos,aNextPos,uPoseMix);float co=cos(uActor.z),si=sin(uActor.z);
 vec3 world=vec3(p.x*co-p.z*si+uActor.x,p.y,p.x*si+p.z*co+uActor.y);
 vec4 v=uView*vec4(world,1.);gl_Position=uProjection*v;vColor=aColor;vWorld=world;vTexturePos=p;vNormal=aNormal;vMaterial=aMaterial;vDepth=-v.z;}
`;
const FRAG=`
precision mediump float;
varying vec3 vColor;varying vec3 vWorld;varying vec3 vTexturePos;varying vec3 vNormal;varying float vMaterial;varying float vDepth;
uniform vec3 uFog;uniform vec3 uPlayer;uniform float uCourtyard;uniform float uTextureReady;uniform sampler2D uAtlas;
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float cloud(vec2 p){return sin(p.x*.73+sin(p.y*.96))*sin(p.y*.51+sin(p.x*.41))*.5+.5;}
vec3 paint(vec2 uv,float mat){
 vec2 tile=vec2(mod(mat,4.),floor(mat/4.));
 // Keep a few texels within each tile to avoid sampling the neighbouring material.
 vec2 sampleUV=(tile+vec2(.018)+fract(uv)*.964)/vec2(4.,2.);
 return texture2D(uAtlas,sampleUV).rgb;
}
void main(){
 float mat=floor(vMaterial+.5);
 if(mat>9.5){
  float h=clamp(vWorld.y/38.,0.,1.);
  vec3 twilight=mix(vec3(.78,.58,.45),vec3(.31,.36,.49),smoothstep(0.,.85,h));
  float clouds=smoothstep(.44,.83,cloud(vWorld.xz*.22+vWorld.y*.19)+.16*cloud(vWorld.xy*.52));
  gl_FragColor=vec4(mix(twilight,vec3(.61,.56,.59),clouds*.34*smoothstep(.05,.27,h)),1.);return;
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
 if(mat>8.5){c=mix(c,vec3(1.,.77,.39),.30);}
 float lane=mix(4.7,6.45,uCourtyard);
 float nearFloor=1.-smoothstep(.02,.26,vWorld.y);
 float occlusion=smoothstep(lane-3.,lane,abs(vWorld.x));
 float shade=nearFloor*occlusion*(vWorld.x<0.? .34:.16);
 vec2 tree=vWorld.xz-vec2(-.1,-3.6);
 shade+=uCourtyard*nearFloor*.18*(1.-smoothstep(1.,2.9,length(tree)));

 vec2 actorDelta=vWorld.xz-uPlayer.xy-vec2(.10,-.10);
 float contact=1.-smoothstep(.10,.37,length(actorDelta*vec2(1.10,.70)));
 shade+=nearFloor*contact*.42;
 c*=1.-shade;
 // Soft warm light spilling from the illuminated windows and lanterns onto the paving.
 float spill=nearFloor*exp(-pow((abs(vWorld.x)-(lane-.8))*.55,2.))*(.5+.5*sin(vWorld.z*.94+1.2));
 c=mix(c,c*vec3(1.25,1.09,.88),spill*.48);
 c*=vec3(1.07,1.00,.94);
 float fog=clamp((vDepth-10.)/52.,0.,.91);fog=fog*fog*(3.-2.*fog);
 c=mix(c,uFog,fog);gl_FragColor=vec4(c,1.);
}
`;
function renderer(canvas,route){
 let gl;
 try{gl=canvas.getContext('webgl',{alpha:false,antialias:true,depth:true,powerPreference:'low-power'})||canvas.getContext('experimental-webgl',{alpha:false,depth:true});}catch{return null;}
 if(!gl||typeof gl.createShader!=='function')return null;
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const log=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(log||'Shader compile failed');}return s;};
 let vs,fs,p,worldBuffer,dynamicBuffer,atlas;const poses=new Map;
 try{
  vs=shader(gl.VERTEX_SHADER,VERT);fs=shader(gl.FRAGMENT_SHADER,FRAG);p=gl.createProgram();gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)||'Program link failed');
  const w=makeEnvironment(route);
  worldBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,worldBuffer);gl.bufferData(gl.ARRAY_BUFFER,w,gl.STATIC_DRAW);
  dynamicBuffer=gl.createBuffer();
  const pos=gl.getAttribLocation(p,'aPos'),color=gl.getAttribLocation(p,'aColor'),nextPos=gl.getAttribLocation(p,'aNextPos'),normal=gl.getAttribLocation(p,'aNormal'),mat=gl.getAttribLocation(p,'aMaterial'),proj=gl.getUniformLocation(p,'uProjection'),view=gl.getUniformLocation(p,'uView'),fog=gl.getUniformLocation(p,'uFog'),court=gl.getUniformLocation(p,'uCourtyard'),sampler=gl.getUniformLocation(p,'uAtlas'),textureReadyUniform=gl.getUniformLocation(p,'uTextureReady'),actor=gl.getUniformLocation(p,'uActor'),poseMix=gl.getUniformLocation(p,'uPoseMix'),player=gl.getUniformLocation(p,'uPlayer');
  let disposed=false,cam=null,size=[1,1],textureReady=0,img=null;
  const sky=hex(route==='courtyard'?'b39a87':'a8968e');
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
  function draw(buffer,count,nextBuffer=buffer){
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   const stride=VERTEX_SIZE*4;
   gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,stride,0);
   gl.enableVertexAttribArray(color);gl.vertexAttribPointer(color,3,gl.FLOAT,false,stride,12);
   gl.enableVertexAttribArray(normal);gl.vertexAttribPointer(normal,3,gl.FLOAT,false,stride,24);
   gl.enableVertexAttribArray(mat);gl.vertexAttribPointer(mat,1,gl.FLOAT,false,stride,36);
   gl.bindBuffer(gl.ARRAY_BUFFER,nextBuffer);gl.enableVertexAttribArray(nextPos);gl.vertexAttribPointer(nextPos,3,gl.FLOAT,false,stride,0);
   gl.drawArrays(gl.TRIANGLES,0,count);
  }
  // Store GPU-ready gait keyframes once, interpolate positions continuously on GPU.
  // World translation and yaw are shader uniforms rather than per-frame geometry rebuilds.
  function pose(frame){
   if(poses.has(frame))return poses.get(frame);
   const mesh=new Mesh();person(mesh,0,0,0,frame<0?0:frame/GAIT_POSES,frame>=0,{},1,true);
   const data=new Float32Array(mesh.data),buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
   const result={buffer,count:data.length/VERTEX_SIZE};poses.set(frame,result);return result;
  }
  let idleHandle=null,preloadFrame=0;
  const schedulePoses=()=>{
   if(disposed||typeof globalThis.requestIdleCallback!=='function'||idleHandle!==null||preloadFrame>=GAIT_POSES)return;
   idleHandle=globalThis.requestIdleCallback(()=>{
    idleHandle=null;if(disposed||gl.isContextLost?.())return;
    while(preloadFrame<GAIT_POSES&&poses.has(preloadFrame))preloadFrame++;
    if(preloadFrame<GAIT_POSES)pose(preloadFrame++);
    schedulePoses();
   },{timeout:170});
  };
  function render(s,t,dt,reduced){
   if(disposed||gl.isContextLost?.())return;
   // A stable shoulder-level chase camera always faces toward the destination,
   // so screen directions are invariant even when the actor turns or walks backward.
   const arrival=s.arrived&&!reduced;
   const eye=[s.x*.90+.28,arrival?2.24:2.48,s.z+(arrival?3.5:4.25)],
    target=[s.x*.99,arrival?1.32:1.24,s.z-(arrival?1.4:1.85)];
   if(!cam||reduced)cam={eye,target};else{
    const a=1-Math.exp(-Math.max(0,dt)*(s.arrived?2.2:8));
    cam.eye=cam.eye.map((v,i)=>lerp(v,eye[i],a));cam.target=cam.target.map((v,i)=>lerp(v,target[i],a));
   }
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(p);
   gl.uniformMatrix4fv(proj,false,matPerspective(Math.PI/3.55,Math.max(.65,size[0]/size[1]),.10,155));
   gl.uniformMatrix4fv(view,false,matView(cam.eye,cam.target));gl.uniform3fv(fog,sky);gl.uniform3fv(player,[s.x,s.z,0]);gl.uniform1f(court,route==='courtyard'?1:0);
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,atlas);gl.uniform1i(sampler,0);gl.uniform1f(textureReadyUniform,textureReady);
   gl.uniform3fv(actor,[0,0,0]);gl.uniform1f(poseMix,0);draw(worldBuffer,w.length/VERTEX_SIZE);
   const walking=s.moving&&s.velocity>.13&&s.distance>1.02,step=s.phase*GAIT_POSES;
   const i=walking?Math.floor(step)%GAIT_POSES:-1,j=walking?(i+1)%GAIT_POSES:-1,a=pose(i),b=pose(j);
   gl.uniform3fv(actor,[s.x,s.z,s.yaw]);gl.uniform1f(poseMix,walking?step-Math.floor(step):0);draw(a.buffer,a.count,b.buffer);
   gl.uniform3fv(actor,[0,0,0]);gl.uniform1f(poseMix,0);
   const m=new Mesh();
   destination(m,s.target[0],s.target[1],t,reduced);
   const dy=new Float32Array(m.data);
   gl.bindBuffer(gl.ARRAY_BUFFER,dynamicBuffer);gl.bufferData(gl.ARRAY_BUFFER,dy,gl.DYNAMIC_DRAW);draw(dynamicBuffer,dy.length/VERTEX_SIZE);schedulePoses();
  }
  function dispose(){if(disposed)return;disposed=true;if(idleHandle!==null)globalThis.cancelIdleCallback?.(idleHandle);for(const a of poses.values())gl.deleteBuffer(a.buffer);poses.clear();if(img){img.onload=null;img.onerror=null;}gl.deleteTexture(atlas);gl.deleteBuffer(worldBuffer);gl.deleteBuffer(dynamicBuffer);gl.deleteProgram(p);gl.deleteShader(vs);gl.deleteShader(fs);}
  resize();return{resize,render,dispose,staticVertices:w.length/VERTEX_SIZE};
 }catch(err){
  for(const a of poses.values())gl.deleteBuffer(a.buffer);if(atlas)gl.deleteTexture(atlas);if(worldBuffer)gl.deleteBuffer(worldBuffer);if(dynamicBuffer)gl.deleteBuffer(dynamicBuffer);if(p)gl.deleteProgram(p);if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);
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
globalThis.WolnamTravel=Object.freeze({create,makeSimulation,version:2});
})();
