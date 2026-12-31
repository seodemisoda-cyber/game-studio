// Read the original alpha channel for sprite crop and foot-contact metadata.
// No art is synthesized or cut up by this script. The runtime displays atlas cells.
import {execFileSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const round=n=>+n.toFixed(6)
function measure(name,cols=4,rows=4){
 const source=fileURLToPath(new URL('./assets/'+name+'.webp',import.meta.url))
 const [W,H]=execFileSync('identify',['-format','%w %h',source],{encoding:'utf8'}).split(' ').map(Number)
 const a=execFileSync('convert',[source,'-alpha','extract','-depth','8','gray:-'],{maxBuffer:32e6})
 if(a.length!==W*H)throw Error('Unexpected alpha data')
 const on=(x,y)=>a[y*W+x]>120
 const result=[]
 for(let i=0;i<cols*rows;i++){
  const c=i%cols,r=Math.floor(i/cols),x0=Math.floor(c*W/cols),x1=Math.floor((c+1)*W/cols),y0=Math.floor(r*H/rows),y1=Math.floor((r+1)*H/rows)
  const cw=x1-x0,ch=y1-y0,seen=new Uint8Array(cw*ch);let biggest=[];
  for(let j=0;j<cw*ch;j++){
   if(seen[j]||!on(x0+j%cw,y0+Math.floor(j/cw)))continue;
   const queue=[j];seen[j]=1;
   for(let k=0;k<queue.length;k++){
    const p=queue[k],x=p%cw,y=Math.floor(p/cw);
    for(const q of [x>0?p-1:-1,x<cw-1?p+1:-1,y>0?p-cw:-1,y<ch-1?p+cw:-1]){
     if(q<0||seen[q]||!on(x0+q%cw,y0+Math.floor(q/cw)))continue;
     seen[q]=1;queue.push(q)
    }
   }
   if(queue.length>biggest.length)biggest=queue
  }
  let lo=x1,hi=x0,top=y1,bot=y0;
  for(const j of biggest){const x=x0+j%cw,y=y0+Math.floor(j/cw);lo=Math.min(lo,x);hi=Math.max(hi,x);top=Math.min(top,y);bot=Math.max(bot,y)}
  const body=bot-top+1
  if(body<(y1-y0)*.42||hi-lo<(x1-x0)*.15)throw Error(name+' invalid sprite '+i)
  const centers=[]
  for(let y=Math.round(top+body*.59)-4;y<=Math.round(top+body*.59)+4;y++){let xs=[];for(let x=lo;x<=hi;x++)if(on(x,y))xs.push(x);if(xs.length>4)centers.push((xs[0]+xs.at(-1))/2)}
  centers.sort((a,b)=>a-b);const hip=centers[Math.floor(centers.length/2)]??(lo+hi)/2
  // Clamp within the authored cell, but preserve the independently measured hip.
  const half=Math.ceil(Math.max(hip-lo,hi-hip)+3)
  const x=Math.max(x0,Math.round(hip)-half),y=Math.max(y0,top-2),w=Math.min(x1,Math.round(hip)+half+1)-x,h=Math.min(y1,bot+3)-y
  const near=[]
  for(let xx=lo;xx<=hi;xx++){let n=0;for(let yy=Math.max(top,bot-Math.round(body*.055));yy<=bot;yy++)if(on(xx,yy))n++;if(n>1)near.push(xx)}
  const feet=[];for(const xx of near){if(!feet.length||xx>feet.at(-1).at(-1)+3)feet.push([xx]);else feet.at(-1).push(xx)}
  const support=feet.filter(z=>z.length>=3).map(z=>z.reduce((s,v)=>s+v,0)/z.length)
  if(!support.length)throw Error(name+' missing foot '+i)
  const factor=.96/(body/h),ground=(bot-y)/h
  result.push({frame:i,rect:[x,y,w,h],atlasW:W,atlasH:H,factor:round(factor),width:round(w/h*9/16*factor),dx:round((.5-(hip-x)/w)*100),dy:round((1-ground)*100),contactY:round(ground),contactX:round((support.at(-1)-x)/w),feet:support.map(k=>round((k-x)/w))})
 }
 return result
}
const heroes=measure('sd-hero-v19'),cast=measure('sd-cast-v19'),idleArt=measure('sd-idle-v19',2,2)
// The eight authored walk poses form two alternating four-phase steps.
// The separate eyes-open / blink sheet keeps both feet grounded when stopped.
function profile(order,idleIndex){
 const poses=order.map((i,k)=>({...heroes[i],t:(k%4)/4}))
 const idle={...idleArt[idleIndex],atlas:'walk-sd-idle'},idleBlink={...idleArt[idleIndex+1],atlas:'walk-sd-idle'}
 return {atlas:'walk-sd-hero',cycleRatio:.49,frames:poses,idle:{...idle,height:idle.factor},idleBlink:{...idleBlink,height:idleBlink.factor}}
}
const result={young:profile([0,1,2,3,4,5,6,7],0),mature:profile([8,9,10,11,12,13,14,15],2),cast}
writeFileSync(new URL('./sd-gait-v19.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
console.log('SD atlas metadata:',heroes.map(f=>[f.frame,f.rect,f.feet]),cast.map(f=>[f.frame,f.rect]))
