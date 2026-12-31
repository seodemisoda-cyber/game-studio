// Reproducible motion-comic rendering of original illustrated cuts.
// The MP4s are silent: the game plays its existing score when sound is enabled.
// No frame generation or music model dependency. Camera + dissolve + procedural
// moving rain / drifting dust; NOT rigged character performance.
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {visuals} from './visuals.mjs';
const root=dirname(fileURLToPath(import.meta.url)),asset=join(root,'assets'),W=832,H=468,FPS=60;
function particles(kind){
 let seed=kind==='rain'?34519:9027;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
 return Array.from({length:kind==='rain'?76:36},()=>({x:random()*W,y:random()*H,speed:kind==='rain'?250+random()*270:6+random()*18,length:kind==='rain'?9+random()*18:1+random()*1.7,alpha:kind==='rain'?21+random()*44:20+random()*45,phase:random()*Math.PI*2}));
}
function rgba(frame,kind,items){
 const out=Buffer.alloc(W*H*4),t=frame/FPS,mod=(a,b)=>((a%b)+b)%b;
 const pixel=(x,y,r,g,b,a)=>{x=Math.round(x);y=Math.round(y);if(x<0||x>=W||y<0||y>=H)return;const k=(y*W+x)*4;if(a>out[k+3]){out[k]=r;out[k+1]=g;out[k+2]=b;out[k+3]=Math.min(255,Math.round(a))}};
 for(const p of items){
  if(kind==='rain'){
   const x=mod(p.x-t*p.speed*.19,W+36)-18,y=mod(p.y+t*p.speed,H+30)-15;
   for(let d=0;d<p.length;d++){const a=p.alpha*(1-d/p.length*.65);pixel(x-d*.19,y+d,206,225,240,a);pixel(x-d*.19+1,y+d,199,224,237,a*.28)}
  }else{
   const x=mod(p.x+t*p.speed*.65+Math.sin(t+p.phase)*5,W),y=mod(p.y-t*p.speed*.3,H),a=p.alpha*(.55+.45*Math.sin(t*1.25+p.phase)**2);
   for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const d=Math.hypot(dx,dy);if(d<p.length)pixel(x+dx,y+dy,255,222,159,a*(1-d/p.length))}
  }
 }
 return out;
}
export async function render(id,meta){
 const frames=Math.round(meta.duration*FPS);
 const files=meta.shots.map(s=>join(asset,s+'.webp'));
 const cam=(i,z,x,y)=>'['+i+':v]'+(meta.closeCrop&&i===1?'crop=iw*0.55:ih*0.55:0:ih*0.22,':'')+'scale=3328:1872:flags=lanczos,zoompan=z='+z+':x=(iw-iw/zoom)*'+x+':y=(ih-ih/zoom)*'+y+':d='+Math.round(3.5*FPS)+':s='+W+'x'+H+':fps='+FPS+',setsar=1,format=yuv444p[v'+i+']';
 // Each source gets 3.5 seconds, with a 0.5-second dissolve.
 const filter=[cam(0,'1.025+0.075*(on/209)*(on/209)*(3-2*on/209)','.40','.45'),cam(1,'1.10-0.065*(on/209)*(on/209)*(3-2*on/209)','.56','.43'),'[v0][v1]xfade=transition=fade:duration=0.5:offset=3.0[m]','[m][2:v]overlay=shortest=1:format=auto,format=yuv420p[out]'].join(';');
 const args=['-hide_banner','-loglevel','error','-y','-i',files[0],'-i',files[1],'-f','rawvideo','-pixel_format','rgba','-video_size',W+'x'+H,'-framerate',String(FPS),'-i','pipe:0','-filter_complex_threads','1','-filter_complex',filter,'-map','[out]','-t',String(meta.duration),'-an','-c:v','libx264','-preset','medium','-crf','25','-maxrate','850k','-bufsize','1700k','-threads','2','-movflags','+faststart',join(asset,id+'.mp4')];
 const p=spawn('ffmpeg',args,{stdio:['pipe','ignore','inherit']});p.stdin.on('error',()=>{});
 const done=once(p,'exit');
 const items=particles(meta.particle);
 try{for(let frame=0;frame<frames;frame++){if(p.stdin.destroyed)break;if(!p.stdin.write(rgba(frame,meta.particle,items)))await Promise.race([once(p.stdin,'drain'),done])}}finally{p.stdin.end()}
 const [code]=await done;if(code!==0)throw Error('Motion rendering failed: '+id);
 const check=spawnSync('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height,nb_frames:format=duration,size','-of','json',join(asset,id+'.mp4')],{encoding:'utf8'});
 if(check.status!==0)throw Error('FFprobe failed '+id);
 const info=JSON.parse(check.stdout),v=info.streams[0];
 if(info.streams.length!==1||v.codec_name!=='h264'||v.width!==W||v.height!==H||Math.abs(Number(info.format.duration)-meta.duration)>.1||Number(v.nb_frames)!==frames)throw Error('Unexpected motion clip '+id+': '+check.stdout);
 console.log(id,info.format.duration+'s',v.nb_frames+' frames',info.format.size+' bytes');
}
// The character cut uses the separately generated 12-frame source GIF.
export function renderGesture(input){
 const filter='[0:v]format=yuv420p,tpad=stop_mode=clone:stop_duration=0.8,minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,split=2[fg][bg];[bg]scale=832:832:flags=lanczos,crop=832:468,gblur=sigma=28,eq=brightness=-0.18:saturation=0.8[b];[fg]scale=468:468:flags=lanczos[f];[b][f]overlay=(W-w)/2:0,setsar=1,format=yuv420p[out]';
 const result=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-ignore_loop','1','-i',input,'-filter_complex_threads','1','-filter_complex',filter,'-map','[out]','-t','2.6','-an','-c:v','libx264','-preset','medium','-crf','22','-threads','2','-movflags','+faststart',join(asset,'motion-gesture.mp4')],{stdio:'inherit'});
 if(result.status!==0)throw Error('Gesture render failed');
}
export function renderMinu(input){
 const filter='format=yuv420p,tpad=stop_mode=clone:stop_duration=0.65,minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,crop=312:176:0:49,scale=832:468:flags=lanczos,setsar=1,format=yuv420p';
 const movie=join(asset,'motion-minu.mp4');
 const args=['-hide_banner','-loglevel','error','-y','-ignore_loop','1','-i',input,'-filter_complex_threads','1','-vf',filter,'-t','2.6','-an','-c:v','libx264','-preset','medium','-crf','22','-threads','2','-movflags','+faststart',movie];
 if(spawnSync('ffmpeg',args,{stdio:'inherit'}).status!==0)throw Error('Minu render failed');
 if(spawnSync('ffmpeg',['-v','error','-y','-i',movie,'-frames:v','1','-c:v','libwebp','-quality','88',join(asset,'cut-minu-animated.webp')],{stdio:'inherit'}).status!==0)throw Error('Minu poster failed');
}
// Two genuine, independently illustrated emotional performances. The wide
// crop is fixed throughout each clip; preserve hair and chin through the turn.
// The high-resolution v0.12 resolved-expression art remains the static fallback.
export function renderReaction(input,kind){
 if(!['relieved','hurt'].includes(kind))throw Error('Unknown reaction');
 const top=kind==='relieved'?12:24;
 const filter='format=yuv420p,tpad=stop_mode=clone:stop_duration=0.7,minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,crop=312:176:0:'+top+',scale=832:468:flags=lanczos,setsar=1,format=yuv420p';
 const movie=join(asset,'motion-minu-'+kind+'.mp4');
 const args=['-hide_banner','-loglevel','error','-y','-ignore_loop','1','-i',input,'-filter_complex_threads','1','-vf',filter,'-t','2.6','-an','-c:v','libx264','-preset','medium','-crf','24','-threads','2','-movflags','+faststart',movie];
 if(spawnSync('ffmpeg',args,{stdio:'inherit'}).status!==0)throw Error('Reaction render failed '+kind);
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 for(const [id,meta] of Object.entries(visuals.clips))if(meta.shots)await render(id,meta);
 const gesture=process.argv.find(a=>a.startsWith('--gesture='))?.slice(10);
 if(gesture)renderGesture(gesture);else console.log('Kept motion-gesture.mp4. To regenerate, pass --gesture=/path/to/source.gif.');
 const minu=process.argv.find(a=>a.startsWith('--minu='))?.slice(7);
 if(minu)renderMinu(minu);else console.log('Kept motion-minu.mp4. To regenerate, pass --minu=/path/to/source.gif.');
 for(const kind of ['relieved','hurt']){const path=process.argv.find(a=>a.startsWith('--'+kind+'='))?.split('=').slice(1).join('=');if(path)renderReaction(path,kind);}
}
