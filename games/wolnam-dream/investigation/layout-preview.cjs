/* ImageMagick-only static art calibration, NOT a browser/animation screenshot.
   Run: node layout-preview.cjs /tmp/wolnam-layout */
const {execFileSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),os=require('node:os')
process.chdir(__dirname)
const dir=path.resolve(process.argv[2]||path.join(os.tmpdir(),'wolnam-layout'))
fs.mkdirSync(dir,{recursive:true})
const cases=JSON.parse(fs.readFileSync('cases.ko.json')),story=JSON.parse(fs.readFileSync('story.ko.json')),W=800,H=450
const files={hero:'../web/assets/player-atlas.webp',cast:'assets/historical-cast.webp',npc:'assets/npc-natural.webp',motion:'assets/npc-motion.webp',walk:'assets/hero-walk.webp',prop:'../web/assets/ui-atlas.webp'}
const run=(cmd,args)=>execFileSync(cmd,args,{stdio:['ignore','pipe','inherit']})
const dims=Object.fromEntries(Object.entries(files).map(([k,p])=>[k,run('identify',['-format','%w %h',p]).toString().split(' ').map(Number)]))
const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'wolnam-cal-')),outputs=[]
try{
 for(let i=0;i<cases.length;i++){
  const c=cases[i],s=story[i],rows=[{art:'hero',frame:0,x:c.hero,bottom:c.floor,size:c.heroSize}]
  for(const [j,e] of c.evidence.entries())rows.push({...e,art:e.kind==='object'?'prop':'cast',frame:j===0?i:j===2?s.leeFrame:e.frame})
  for(const [j,a] of c.ambient.entries()){
   const route=s.patrols.find(p=>p.resident===j)
   rows.push({...a,art:route?'motion':'npc',frame:route?route.type==='scholar'?9:8:a.frame})
  }
  rows.sort((a,b)=>b.bottom-a.bottom)
  const out=path.join(dir,c.id+'.png');outputs.push(out)
  run('convert',['../web/assets/bg-0'+(i+1)+'.webp','-resize',W+'x'+H+'!',out])
  for(const a of rows){
   const cols=a.art==='prop'?3:4,grid=a.art==='motion'?3:2,[w,h]=dims[a.art],col=a.frame%cols,row=Math.floor(a.frame/cols)
   const x0=Math.round(col*w/cols),y0=Math.round(row*h/grid),cw=Math.round((col+1)*w/cols)-x0,ch=Math.round((row+1)*h/grid)-y0,sh=Math.round(H*a.size/100),sw=Math.round(sh*cw/ch)
   const left=Math.round(W*a.x/100-sw/2),top=Math.round(H*(1-a.bottom/100)-sh),tile=path.join(scratch,'tile.png')
   run('convert',[files[a.art],'-crop',cw+'x'+ch+'+'+x0+'+'+y0,'+repage','-resize',sw+'x'+sh+'!',tile])
   run('convert',[out,tile,'-geometry',(left>=0?'+':'')+left+(top>=0?'+':'')+top,'-composite',out])
  }
 }
 const contact=path.join(dir,'contact-sheet.png')
 run('montage',[...outputs,'-tile','2x3','-geometry','640x360+1+1','-background','#30261b',contact])
 console.log('Static pose calibration: '+contact)
}finally{fs.rmSync(scratch,{recursive:true,force:true})}
