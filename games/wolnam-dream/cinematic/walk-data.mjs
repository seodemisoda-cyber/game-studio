import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const text=name=>readFileSync(new URL(name,import.meta.url),'utf8')
// Old 3D observations retain their original canonical IDs and words. The 3D
// implementation is only read at build time; browser never loads it.
const old=vm.createContext({})
vm.runInContext(text('./travel.js'),old)
const sd=JSON.parse(text('./sd-gait-v19.json'))
const v16=JSON.parse(text('./v16-layouts.json'))
const assets={
 'walk-march':'assets/walk-march.webp','walk-liberation':'assets/walk-liberation.webp',
 'walk-street':'../web/assets/bg-01.webp','walk-room':'../web/assets/bg-02.webp',
 'walk-court':'../web/assets/bg-03.webp','walk-hall':'../web/assets/bg-05.webp',
 'walk-sd-hero':'assets/sd-hero-v19.webp','walk-sd-cast':'assets/sd-cast-v19.webp','walk-sd-idle':'assets/sd-idle-v19.webp'
}
const layouts={
 opening:{hold:['narae-calls'],bg:'walk-street',goal:'나래를 만나기',exit:'나래',cast:6,floor:16,ambient:[{x:32,frame:2},{x:61,frame:4}]},
 errand:{hold:['v13-bridge-1-1','v13-bridge-1-2','v13-bridge-1-3','ask','trustchoice'],bg:'walk-street',goal:'골목 끝의 나래에게 가기',exit:'나래',cast:6,floor:16,ambient:[{x:52,frame:5}]},
 'ym-travel-street':{bg:'walk-street',goal:'청년회 앞 민우 만나기',exit:'민우',cast:3,floor:16},
 'ym-travel-courtyard':{hold:['ym-reading-ready'],bg:'walk-court',goal:'모임방 앞 나래 만나기',exit:'나래',cast:6,floor:13},
 'y3-travel':{hold:['y3-lee-welcome'],bg:'walk-court',goal:'회관에서 이상재 선생님 만나기',exit:'이상재',cast:6,exitAtlas:'walk-cast',floor:13},
 'y4-start':{hold:['y4-march-narae'],bg:'walk-street',goal:'거리의 나래에게 가기',exit:'나래',cast:6,floor:16,ambient:[{x:28,frame:5},{x:48,frame:2},{x:70,frame:7}]},
 'v6-class-1':{hold:['v6-class-2','v6-class-3'],bg:'walk-court',goal:'배움터의 이상재 선생님 만나기',exit:'이상재',cast:6,exitAtlas:'walk-cast',floor:13},
 'v6-visit-1':{hold:['v6-visit-2','v6-visit-3'],bg:'walk-room',goal:'선생님이 계신 곳으로 가기',exit:'이상재',cast:7,exitAtlas:'walk-cast',floor:15,ambient:[{x:47,frame:1}]},
 'v6-archive-1':{hold:['v6-archive-2','v6-archive-3'],bg:'walk-hall',goal:'나래와 기록방에 들어가기',exit:'나래',cast:6,floor:14}
}
function sdIndex(person=''){
 if(person.includes('나래'))return 0
 if(person.includes('민우'))return 1
 if(person.includes('수연'))return 2
 if(person.includes('이상재')||person.includes('선생'))return 3
 if(/아이|어린이|소년|소녀/.test(person))return 4
 if(/노인|어르신|할머니|할아버지/.test(person))return 5
 if(/상인|장사|가게|행상/.test(person))return 6
 return 7
}
function actor(person){return person==='아이'?{frame:3,height:.32}:person==='노인'?{frame:0,height:.47}:person==='학생'?{frame:7,height:.45}:{frame:1,height:.46}}
export const walkAssets=Object.fromEntries(Object.entries(assets).map(([id,path])=>[id,{path,mime:'image/webp'}]))
export function walkData(ep){
 const routes={}
 for(const [id,l] of Object.entries({...layouts,...Object.fromEntries(Object.entries(v16).filter(([id])=>!layouts[id]))})){
  const n=ep.nodes[id];if(!n?.next||n.choice||n.action)throw Error('Walk route invalid '+id)
  let holdNext=n.next;for(const h of l.hold||[]){if(h!==holdNext||!ep.nodes[h]||ep.nodes[h].action||ep.nodes[h].end)throw Error('Walk dialogue not contiguous '+h);holdNext=ep.nodes[h].next}
  const quests=(ep.sidequests||[]).filter(q=>q.anchor===id);
  const observations=n.travel?old.WolnamTravel.listInteractions(n.travel.route):[];
  // Fixed, alternating waypoints spaced along the actual ground. No list of places.
  const events=[...quests.map(q=>({id:q.id,type:'quest',kind:'talk',label:q.person,quest:q.id,...actor(q.person)})),
   ...observations.map(p=>({...p,type:'observation',frame:p.kind==='talk'?(p.speaker.includes('상인')?5:7):null,height:.44}))]
  const positions=events.length===5?[20,36,49,65,78]:events.length===4?[23,40,58,75]:events.length===2?[31,67]:events.map((_,i)=>20+i*15)
  const points=events.map((v,i)=>({...v,x:positions[i]}))
  const patrols=[{from:10,to:50,speed:3.5,height:.31,offset:9,row:n.chapter>=3?1:0},{from:52,to:86,speed:2.8,height:.34,offset:17,row:n.chapter>=2?1:0}];
  routes[id]={...l,patrols,points,field:(ep.fieldEvents||[]).find(f=>f.anchor===id)||null,chapter:n.chapter,world:2.62,start:7,end:88,exitX:94,heroHeight:n.chapter>=3?.49:.445}
  Object.assign(routes[id],v16[id]);delete routes[id].hold;
  for(const q of quests.filter(q=>q.crisis)){
   const actor={민우:{frame:3,atlas:'walk-cast',height:.48},수연:{frame:4,height:.47},나래:{frame:6,height:.47}}[q.person]||{frame:1,height:.46};
   routes[id].points=routes[id].points.filter(p=>p.id!==q.id);
   routes[id].points.push({id:q.id,type:'quest',kind:'talk',label:q.person,quest:q.id,crisis:true,x:q.worldX,...actor});
  }
  // Exploration has a cohesive miniature cast, while full illustrated story
  // scenes retain the existing period-specific portraits and performances.
  const route=routes[id],hero=n.chapter>=3?sd.mature:sd.young;
  Object.assign(route,{heroHeight:n.chapter>=3?.355:.335,frames:hero.frames,idle:hero.idle,idleBlink:hero.idleBlink,gaitAsset:hero.atlas,cycleRatio:hero.cycleRatio,sd:true,exitSDIndex:sdIndex(route.exit),exitHeight:.355});
  route.points=route.points.map(p=>p.kind==='talk'?{...p,sdIndex:sdIndex(p.speaker||p.label),height:sdIndex(p.speaker||p.label)===4?.245:sdIndex(p.speaker||p.label)===1?.30:.345}:p);
  route.ambient=(route.ambient||[]).map((p,i)=>({...p,sdIndex:[6,5,7][i%3],height:.245}));
  route.patrols=(route.patrols||[]).map(p=>({...p,height:p.row===1?.24:.26}));
 }
 if(Object.values(ep.nodes).filter(n=>n.travel).length!==Object.keys(routes).filter(k=>ep.nodes[k].travel).length)throw Error('Missing travel conversion')
 return {routes,frames:sd.young.frames,cycleRatio:sd.young.cycleRatio,sdCast:sd.cast,assets}
}
