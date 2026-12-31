// Inspect alpha geometry; conversion of the original image to WebP is separate.
// Each cell receives independent crop, hip, floor and support-foot metadata.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const source=fileURLToPath(new URL('./assets/hero-adult-v15.webp',import.meta.url))
const [W,H]=execFileSync('identify',['-format','%w %h',source],{encoding:'utf8'}).split(' ').map(Number)
const a=execFileSync('convert',[source,'-depth','8','RGBA:-'],{maxBuffer:32e6})
const on=(x,y)=>a[(y*W+x)*4+3]>145,round=v=>+v.toFixed(6)
let frames=[];
for(let i=0;i<12;i++){
 const c=i%4,r=Math.floor(i/4),x0=Math.floor(c*W/4),x1=Math.floor((c+1)*W/4),y0=Math.floor(r*H/3),y1=Math.floor((r+1)*H/3)
 let lo=x1,hi=x0,top=y1,bot=y0
 for(let y=y0;y<y1;y++){let count=0;for(let x=x0;x<x1;x++)if(on(x,y)){lo=Math.min(lo,x);hi=Math.max(hi,x);count++}if(count>=5){top=Math.min(top,y);bot=Math.max(bot,y)}}
 const body=bot-top+1,hips=[]
 for(let y=Math.round(top+body*.55)-6;y<=Math.round(top+body*.55)+6;y++){let xx=[];for(let x=x0;x<x1;x++)if(on(x,y))xx.push(x);if(xx.length>4)hips.push((xx[0]+xx.at(-1))/2)}
 hips.sort((a,b)=>a-b);const hip=hips[Math.floor(hips.length/2)]
 if(body<200||!Number.isFinite(hip))throw Error('Invalid frame '+i)
 const half=Math.ceil(Math.max(hip-lo,hi-hip,body*.31)+4),x=Math.round(hip)-half,y=top-2,w=half*2,h=body+4
 if(x<x0||y<y0||x+w>x1||y+h>y1)throw Error('Frame outside cell '+i)
 const near=[];for(let xx=lo;xx<=hi;xx++){let n=0;for(let yy=bot-Math.round(body*.05);yy<=bot;yy++)if(on(xx,yy))n++;if(n>1)near.push(xx)}
 const feet=[];for(const xx of near){if(!feet.length||xx>feet.at(-1).at(-1)+3)feet.push([xx]);else feet.at(-1).push(xx)}
 const support=feet.filter(z=>z.length>=4).map(z=>z.reduce((k,v)=>k+v,0)/z.length)
 if(!support.length)throw Error('No contact '+i)
 const factor=.94/(body/h),width=w/h*9/16*factor,ground=(bot-y)/h
 const base={frame:i,rect:[x,y,w,h],atlasW:W,atlasH:H,factor:round(factor),width:round(width),dx:round((.5-(hip-x)/w)*100),dy:round((1-ground)*100),contactY:round(ground)}
 frames.push({base,feet:support.map(f=>round((f-x)/w))})
}
console.log(frames.map(({base,feet})=>[base.frame,feet]));
// Contact-passing-toe-off order curated from the observed artwork rather than
// assuming row-major images form a correctly alternating walk.
const halves=[[2,1,6,7,3,4],[11,5,9,10,8,4]]
const order=halves.flatMap(ids=>ids.map((i,k)=>{const {base,feet}=frames[i];return {...base,contactX:feet.at(-1),t:k/6}}))
const idle={...frames[0].base,contactX:frames[0].feet[0],height:frames[0].base.factor}
const result={atlas:'walk-adult',cycleRatio:.36,frames:order,idle}
writeFileSync(new URL('./adult-gait.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
