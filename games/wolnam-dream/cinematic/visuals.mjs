// v0.13: presentation-only layer. No state, graph, facts, options or ending
// predicates are changed. Close shots are not assigned to travel or hotspots.
// These are authored to the actual scene and speaker, not a global good/bad
// score. Do not reuse youthful portraits in a different room or later era.
const reactions={
 tell:{shot:'reaction-narae-relieved',person:'나래',chapter:1},
 hide:{shot:'reaction-narae-concern',person:'나래',chapter:1},
 askfriend:{shot:'reaction-narae-relieved',person:'나래',chapter:1},
 'v7-duty-stay':{shot:'reaction-narae-relieved',person:'나래',chapter:1},
 'v7-duty-wait':{shot:'reaction-narae-concern',person:'나래',chapter:1},
 'ym-minu-warm':{shot:'reaction-minu-relieved',person:'민우',chapter:2},
 'ym-minu-wary':{shot:'reaction-minu-hurt',person:'민우',chapter:2},
 'v9-letter-close':{shot:'reaction-suyeon-trust',person:'수연',chapter:3},
 'v9-letter-wary':{shot:'reaction-suyeon-guarded',person:'수연',chapter:3},
 'v9-reunion-share-beat':{shot:'reaction-reunion-narae',person:'나래',chapter:5},
 'v9-reunion-keeper-beat':{shot:'reaction-reunion-suyeon',person:'수연',chapter:5}
};
export const visuals={
 shots:['crisis-letter-v18','encounter-child','encounter-elder','encounter-youth','encounter-merchant','cut-narae','cut-lee','cut-rain','cut-minu','cut-minu-animated','cut-letter','cut-march','cut-farewell','cut-liberation',...new Set(Object.values(reactions).map(r=>r.shot))],
 reactions,
 cuts:{
  'narae-calls':'cut-narae',ask:'cut-narae',tell:'cut-narae',hide:'cut-narae',askfriend:'cut-narae','v7-duty-1':'cut-narae',
  lee:'cut-lee','lee-explain':'cut-lee','v7-hear-context':'cut-lee',
  savepages:'cut-rain',
  'ym-meet-minu':'cut-minu-animated','ym-minu-asks':'cut-minu','ym-minu-warm':'cut-minu','ym-minu-neutral':'cut-minu','ym-minu-wary':'cut-minu',
  'v9-letter-arrives':'cut-letter',
  'y4-march-narae':'cut-march','y4-march-trust':'cut-march','y4-march-neutral':'cut-march','y4-march-worry':'cut-march',
  'v6-visit-3':'cut-farewell','v6-visit-5':'cut-farewell','y5-lee':'cut-farewell',
  'y5-remember':'cut-liberation',
  ...Object.fromEntries(Object.entries(reactions).map(([id,r])=>[id,r.shot]))
 },
 framing:{
  'cut-narae':{'나래':[37,32,1.07]},
  'cut-lee':{'이상재':[54,31,1.08]},
  'cut-minu':{'민우':[72,34,1.08],'나래':[18,31,1.08]},
  'cut-march':{'나래':[47,34,1.08],'한결':[25,31,1.08]},
  'cut-farewell':{'이상재':[38,30,1.08]},
  'cut-liberation':{'나래':[65,31,1.08],'한결':[35,30,1.08]},
  'reaction-narae-relieved':{'나래':[36,33,1.045]},
  'reaction-narae-concern':{'나래':[39,34,1.045]},
  'reaction-minu-relieved':{'민우':[43,33,1.045]},
  'reaction-minu-hurt':{'민우':[43,33,1.045]},
  'reaction-suyeon-trust':{'수연':[66,31,1.09]},
  'reaction-suyeon-guarded':{'수연':[66,31,1.09]},
  'reaction-reunion-narae':{'나래':[20,32,1.07]},
  'reaction-reunion-suyeon':{'수연':[78,32,1.07]}
 },
 clips:{
  'motion-storm':{shots:['storm','cut-rain'],duration:6.5,particle:'rain',closeCrop:true},
  'motion-liberation':{shots:['y5-liberation','cut-liberation'],duration:6.5,particle:'light'},
  'motion-gesture':{duration:2.6,source:'gesture',sourceFrames:12},
  'motion-minu':{duration:2.6,source:'minu',sourceFrames:16},
  'motion-minu-relieved':{duration:2.6,source:'minu-relieved',sourceFrames:16},
  'motion-minu-hurt':{duration:2.6,source:'minu-hurt',sourceFrames:16}
 },
 dialogueMotion:{
  'ym-meet-minu':'motion-minu',
  'ym-minu-warm':'motion-minu-relieved',
  'ym-minu-wary':'motion-minu-hurt'
 },
 moments:{
  rain:[['storm','1898 · 종로','서로에게 손을 내밀어야 할 순간.',6.5,'motion-storm']],
  'v6-visit-3':[['cut-farewell','1927 · 이상재 선생님','오래 이어 온 약속.',2.6,'motion-gesture']],
  'y5-liberation':[['cut-liberation','1945 · 8월 15일','마침내 찾아온 새로운 아침.',6.5,'motion-liberation']]
 }
};
export function validateVisuals(ep){
 const ids=new Set(visuals.shots);
 // Ensure all assignments target only existing non-interactive beats.
 for(const [id,shot] of Object.entries(visuals.cuts)){
  const n=ep.nodes[id];
  if(!n||!n.next||n.choice||n.action||n.travel||n.end||n.chapterEnd||!ids.has(shot))throw Error('Invalid visual cut '+id);
 }
 for(const [id,frames] of Object.entries(visuals.moments)){
  const n=ep.nodes[id];if(!n?.next||n.choice||n.action||n.travel)throw Error('Cinematic moment must be a dialogue beat '+id);
  for(const [shot,heading,subtitle,duration,clip] of frames){
   if((!ids.has(shot)&&!Object.values(ep.nodes).some(n=>n.shot===shot))||!heading||!subtitle||!visuals.clips[clip]||duration!==visuals.clips[clip].duration)throw Error('Invalid cinematic clip '+clip);
  }
 }
 for(const [id,clip] of Object.entries(visuals.dialogueMotion)){
  const n=ep.nodes[id];if(!n?.next||!n.speaker||n.choice||n.action||n.travel||n.end||n.chapterEnd||!visuals.clips[clip]||visuals.moments[id]||!ids.has(visuals.cuts[id]))throw Error('Invalid in-dialogue motion ' + id);
 }
 for(const [id,r] of Object.entries(visuals.reactions)){
  const n=ep.nodes[id];if(!n||n.speaker!==r.person||(n.chapter||1)!==r.chapter||visuals.cuts[id]!==r.shot||!ids.has(r.shot))throw Error('Reaction speaker/era mismatch '+id);
 }
 return true;
}
