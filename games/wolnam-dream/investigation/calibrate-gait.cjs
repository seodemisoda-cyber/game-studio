// Reproducible atlas inspection / UV metadata. Does not modify image pixels.
// Node + ImageMagick. Hand-reviewed contact/sequence indices; alpha geometry
// is measured after WebP compression so runtime crop rectangles match exactly.
const {execFileSync}=require('node:child_process'),fs=require('node:fs')
const {join}=require('node:path')
const runs=(vals,t)=>{const out=[];let s=-1;for(let i=0;i<=vals.length;i++){const ok=i<vals.length&&vals[i]>t;if(ok&&s<0)s=i;else if(!ok&&s>=0){out.push([s,i]);s=-1}}return out}
function scan(name,expectedRows,expectedCols){
 const path=join(__dirname,'assets',name+'.webp')
 const [w,h]=execFileSync('identify',['-format','%w %h',path],{encoding:'utf8'}).split(' ').map(Number)
 const alpha=execFileSync('convert',[path,'-depth','8','RGBA:-'],{maxBuffer:32e6})
 const v=(x,y)=>alpha[(y*w+x)*4+3]>145
 const rows=runs(Array.from({length:h},(_,y)=>{let n=0;for(let x=0;x<w;x++)if(v(x,y))n++;return n}),12).filter(([s,e])=>e-s>40)
 if(rows.length!==expectedRows)throw Error('Unexpected atlas rows: '+name)
 const bounds=[]
 for(const [y0,y1] of rows){
  const cols=runs(Array.from({length:w},(_,x)=>{let n=0;for(let y=y0;y<y1;y++)if(v(x,y))n++;return n}),4).filter(([s,e])=>e-s>25)
  if(cols.length!==expectedCols)throw Error('Unexpected atlas columns: '+name)
  for(const [x0,x1] of cols){
   let top=y1,bottom=y0,left=x1,right=x0
   for(let y=y0;y<y1;y++){let ct=0;for(let x=x0;x<x1;x++)if(v(x,y)){ct++;left=Math.min(left,x);right=Math.max(right,x)}if(ct>=5){top=Math.min(top,y);bottom=Math.max(bottom,y)}}
   const body=bottom-top+1,mid=top+body*.54,hips=[]
   for(let y=Math.round(mid-8);y<=Math.round(mid+8);y++){let xx=[];for(let x=x0;x<x1;x++)if(v(x,y))xx.push(x);if(xx.length>4)hips.push((xx[0]+xx.at(-1))/2)}
   hips.sort((a,b)=>a-b);const hip=hips[Math.floor(hips.length/2)]
   const scanHeight=Math.round(body*.05),vals=[]
   for(let x=x0;x<x1;x++){let n=0;for(let y=bottom-scanHeight;y<=bottom;y++)if(v(x,y))n++;vals.push(n)}
   const feet=[]
   for(const [s,e] of runs(vals,0)){if(e-s>=5){let ct=0,sum=0,by=0;for(let yy=bottom-scanHeight;yy<=bottom;yy++)for(let xx=x0+s;xx<x0+e;xx++)if(v(xx,yy)){ct++;sum+=xx;by=Math.max(by,yy)}feet.push({x:sum/ct,y:by})}}
   if(!feet.length||!Number.isFinite(hip))throw Error('Unregistered silhouette')
   // Each silhouette has an independently bounded rectangle; depth rows have different heights.
   const half=Math.ceil(Math.max(Math.max(right-hip,hip-left)+5,body*(expectedCols===6?.84:.72)/2)),rw=2*half,rx=Math.round(hip)-half,ry=top-3,rh=body+6
   if(rx<0||ry<0||rx+rw>w||ry+rh>h)throw Error('UV outside atlas: '+name)
   const factor=.916/(body/rh),width=rw/rh*9/16*factor
   bounds.push({frame:bounds.length,rect:[rx,ry,rw,rh],atlasW:w,atlasH:h,width,factor,body,hip,ground:bottom,feet})
  }
 }
 return bounds
}
const rnd=x=>+x.toFixed(6)
function makeFrame(b,{foot='right',rear=null,mirror=false}={}){
 const [x,y,w,h]=b.rect
 // In the depth art, the low visible boot can be a raised sole. For selected
 // poses the other boot is the contact; manual offsets are estimated from the art.
 const f=foot==='left'?b.feet[0]:b.feet.at(-1)
 let fx=f.x,fy=f.y
 if(rear){fx=b.hip+rear[0]*b.body;fy=b.ground+rear[1]*b.body}
 const raw=(fx-x)/w,contactX=mirror?1-raw:raw,contactY=(fy-y)/h
 const ground=(b.ground-y)/h,hip=(b.hip-x)/w
 return {frame:b.frame,rect:b.rect,atlasW:b.atlasW,atlasH:b.atlasH,width:rnd(b.width),factor:rnd(b.factor),
  dx:rnd((.5-hip)*100),dy:rnd((1-.034/b.factor-ground)*100),ground:rnd(ground),hip:rnd(hip),
  contactX:rnd(contactX),contactY:rnd(contactY),mirrorLegs:mirror}
}
const side=scan('hero-step-v12',4,6),depth=scan('hero-step-depth-v12',6,4)
// Pose order is curated from the visible stance progression rather than blindly
// replaying the AI sheet row-major (some rows contain extra contact poses).
const sideOrder=[[0,7,8,9,1,10,2,3,4,6,5,16],[18,23,22,12,13,19,11,14,20,15,21,17]]
const leftSupport=new Set([16,17])
const sideFrames=sideOrder.flatMap(a=>a.map(n=>makeFrame(side[n],{foot:leftSupport.has(n)?'left':'right'})))
// The image model did not alternate legs consistently. Mirror ONLY the lower
// pants/boots on selected poses to get a genuine left-right visual alternation;
// torso and satchel remain oriented as drawn. Rear-foot points are annotated.
const frontOrder=[1,2,3,6,4,0,8,7,11,5,10,9],backOrder=[12,13,14,15,16,17,21,18,19,20,22,23]
const frontRear={4:[-.045,-.035],0:[-.046,-.032],5:[-.046,-.035],10:[-.065,-.044],9:[-.035,-.05]}
const backRear={12:[-.045,-.065],13:[-.045,-.045],14:[-.038,-.04],21:[.044,-.035],18:[-.035,-.046],19:[-.038,-.035]}
const frontFrames=frontOrder.map((n,i)=>makeFrame(depth[n],{mirror:i>=6&&n!==8,rear:frontRear[n]}))
const backFrames=backOrder.map((n,i)=>makeFrame(depth[n],{mirror:i>=6&&n!==21,rear:backRear[n]}))
const localX=f=>f.width*(f.contactX-.5+f.dx/100)
const halves=[sideFrames.slice(0,12),sideFrames.slice(12)]
let span=0
for(const frames of halves){
 const first=localX(frames[0]),last=localX(frames.at(-1)),sweep=first-last
 if(sweep<.12||sweep>.28)throw Error('Implausible step sweep '+sweep)
 span+=sweep
 let prev=-.018
 for(const [i,f] of frames.entries()){
  const measured=Math.max(0,Math.min(1,(first-localX(f))/sweep))
  // Blend sample positions and a small uniform term so all intentional frames
  // remain visible, even if generated foot points repeat or reverse slightly.
  const t=i===0?0:Math.min(.97-(frames.length-i-1)*.018,Math.max(prev+.018,.94*(.72*measured+.28*i/11)))
  f.t=rnd(t);prev=t
 }
}
for(const frames of [frontFrames,backFrames])frames.forEach((f,i)=>f.t=rnd((i%6)/6))
const clip=(atlas,frames)=>({atlas,frames})
const gait={cycleRatio:rnd(span*1.045),side:clip('hero-step-v12',sideFrames),toward:clip('hero-step-depth-v12',frontFrames),away:clip('hero-step-depth-v12',backFrames)}
fs.writeFileSync(join(__dirname,'gait.json'),JSON.stringify(gait,null,2)+'\n')
console.log('Registered '+[sideFrames.length,frontFrames.length,backFrames.length].join('/')+' poses; full side cycle: '+gait.cycleRatio+' × body height in scene units.')
