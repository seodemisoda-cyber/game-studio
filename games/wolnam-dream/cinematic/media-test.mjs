// FFprobe + full decoding: validate actual videos, not only controller stubs.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
import {visuals} from './visuals.mjs';
const root=dirname(fileURLToPath(import.meta.url));
function run(bin,args){const r=spawnSync(bin,args,{encoding:'utf8',maxBuffer:8*1024*1024});assert.equal(r.status,0,r.stderr);return r.stdout}
for(const [id,meta] of Object.entries(visuals.clips)){
 const file=join(root,'assets',id+'.mp4');
 const data=JSON.parse(run('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height,nb_frames,r_frame_rate:format=duration','-of','json',file]));
 assert.equal(data.streams.length,1);const v=data.streams[0];
 assert.equal(v.codec_name,'h264');assert.equal(v.width,832);assert.equal(v.height,468);assert.equal(v.r_frame_rate,'60/1');assert.equal(Number(v.nb_frames),Math.round(meta.duration*60));assert.ok(Math.abs(Number(data.format.duration)-meta.duration)<.05);
 const frames=run('ffmpeg',['-v','error','-i',file,'-map','0:v:0','-f','framemd5','-']).split('\n').filter(l=>/^0,/.test(l)).map(l=>l.split(',').at(-1).trim());
 assert.equal(frames.length,Number(v.nb_frames));assert.ok(new Set(frames).size>=Math.floor(frames.length*.5),'Too many repeated frames: '+id);
 console.log(id,frames.length+' decoded 60fps frames, '+new Set(frames).size+' distinct');
}
