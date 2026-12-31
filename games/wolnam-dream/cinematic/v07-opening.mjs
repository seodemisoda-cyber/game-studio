// Episode 1 expansion. Keep all original option IDs and facts so earlier
// campaigns can be verified and replayed. These fictional scenes do not
// imply that any invented dialogue or participant was present in 1898.
export function expandOpening(ep){
 const n=ep.nodes;
 const m=(person,tone,text)=>({person,tone,text});
 const say=(id,line,speaker=n[id].speaker)=>Object.assign(n[id],{line,speaker,dramatized:true});
 const add=(id,shot,speaker,line,extra={})=>{if(n[id])throw Error('Duplicate '+id);n[id]={shot,speaker,line,chapter:1,dramatized:true,...extra};return id};
 const option=(id,label,next,effects,flag,memory,ripples=[])=>({id,label,next,effects,flag,memory,ripples,feedback:memory.text});
 const rewrite=(id,prompt,rows)=>{
  const c=n[id].choice||n[id].action;c.prompt=prompt;
  rows.forEach(([oid,label,effects,memory,ripples,hotspotLabel])=>{
   const o=c.options.find(x=>x.id===oid);if(!o)throw Error('Missing '+oid);
   Object.assign(o,{label,effects,memory,ripples,feedback:memory.text,...(hotspotLabel?{hotspotLabel}:{})});
  });
 };
 const decide=(id,shot,prompt,after,defaultId,options)=>add(id,shot,'','',{
  choice:{prompt,options},migrationDefault:defaultId,migrationAfter:after
 });
 const connect=(from,to)=>{if(!n[from].next)throw Error('Expected deterministic beat '+from);n[from].next=to};
 // Early friendship: vulnerability, keeping the appointment, or setting a
 // shared plan. Nobody is a villain for being afraid.
 say('narae-calls','한결아! 여기야. 종로가 벌써 붐벼. 기록방에 맡겨 둔 집회 자료도 챙겨야 해.');
 say('errand','사람들이 무슨 말을 하는지 적어 오기로 했어. 어머니께도 해가 지기 전에 돌아오겠다고 약속했지.');
 say('ask','나도 긴장돼. 그래도 늦으면 모임의 첫 이야기를 놓칠 거야. 우리 어떻게 할까?');
 rewrite('trustchoice','처음 집회에 가는 우리, 어떤 약속을 할까?',[
  ['honest','나도 겁이 나. 조금 늦더라도 같이 마음을 가라앉히자.',{trust:2,light:2},m('나래','warm','나래는 겁을 숨기지 않아도 되는 친구가 생겼다고 느낍니다.'),[]],
  ['hide','먼저 자료를 챙기고 안전한 곳에서 이야기하자.',{trust:-1,record:1,light:5},m('나래','neutral','나래는 한결이 일을 먼저 생각한다는 것을 기억합니다.'),[]],
  ['promise','서두르되 헤어지면 기록방에서 다시 만나기로 하자.',{trust:1,light:8},m('나래','warm','나래는 다시 만날 장소를 정한 약속을 기억합니다.'),[]]
 ]);
 say('tell','그래. 숨 한번 크게 쉬고 가자. 조금 늦어도 괜찮아.');
 say('hide','알았어. 기록방에 닿으면 꼭 말해 줘. 무슨 생각을 하는지 알고 싶어.');
 say('askfriend','좋아! 잘 모르겠거나 떨어지면 그곳에서 다시 만나는 거야.');
 // New decision #1. Different ways of keeping an appointment and sharing work.
 add('v7-duty-1','alley','나래','기록방은 저쪽이야. 내가 그곳을 아는 상인에게 인사하고 올까? 네가 먼저 자료를 확인해도 좋고.',{next:'v7-duty-2'});
 add('v7-duty-2','alley','한결','모임이 시작되기 전에 둘 다 끝내야 해. 손을 나누면 빠르겠지만 서로 들은 말을 놓칠 수도 있겠지.',{next:'v7-duty-choice'});
 for(const id of ['tell','hide','askfriend'])connect(id,'v7-duty-1');
 decide('v7-duty-choice','alley','자료 준비와 서로의 약속, 무엇을 먼저 지킬까?','press','v7-stay',[
  option('v7-stay','함께 기록방에 가서 두 사람이 같은 내용을 확인한다.','v7-duty-stay',{trust:1,light:-2},'v7-duty-stay',m('나래','warm','나래는 함께 내용을 확인한 든든함을 기억합니다.'),[m('상인','neutral','상인은 자료를 받을 때까지 잠시 기다렸습니다.')]),
  option('v7-divide','자료 확인은 내가, 상인에게 이야기를 듣는 일은 나래가 맡는다.','v7-duty-divide',{record:2,trust:-1,light:2},'v7-duty-divide',m('나래','neutral','나래는 자신의 역할을 맡았지만 서로 다른 이야기가 생길까 걱정합니다.'),[m('상인','warm','상인은 두 청년이 시간을 아껴 준 일을 기억합니다.')]),
  option('v7-wait','기록방에서 상인도 기다렸다가 함께 집회에 간다.','v7-duty-wait',{trust:0,light:4,record:0},'v7-duty-wait',m('상인','warm','상인은 혼자 가지 않아도 되어 안도합니다.'),[m('나래','wary','나래는 첫 발언에 늦을까 마음을 졸입니다.')])
 ]);
 add('v7-duty-stay','alley','나래','같이 가자. 나도 종이에 무슨 말이 적혔는지 알고 싶었어.',{next:'press'});
 add('v7-duty-divide','alley','나래','그럼 내가 들은 말을 나중에 꼭 알려 줄게. 네가 들은 말도 빼놓지 말고!',{next:'press'});
 add('v7-duty-wait','alley','나래','조금 기다려 보자. 대신 먼저 들은 사람에게 모임의 이야기를 물어야겠어.',{next:'press'});
 say('press','어서 오너라. 사람들 이야기와 정식 요구가 적힌 종이는 구별해야 해. 가져갈 물건 하나를 정해 보렴.');
 rewrite('inspect','가방에 하나만 더 넣을 수 있다. 어떤 준비가 필요할까?',[
  ['paper','정식 요구가 적힌 종이 — 모임의 내용을 확인한다.',{record:2},m('상인','warm','상인은 정확한 내용을 간직하려는 마음을 기억합니다.'),[m('나래','neutral','나래는 현장에서 따로 들은 이야기도 적을 방법을 찾습니다.')],'요구가 적힌 종이'],
  ['ink','먹과 붓 — 현장에서 새로운 말을 받아 적는다.',{record:1,light:6},m('나래','warm','나래는 서로 다른 사람들의 말을 적을 준비를 반깁니다.'),[],'먹과 붓'],
  ['lamp','등잔 — 해가 저물어도 다시 만나 기록을 살핀다.',{trust:1,light:7},m('나래','warm','나래는 함께 돌아올 준비를 한 것을 기억합니다.'),[m('상인','neutral','상인은 기록이 필요하면 나중에 종이를 내주겠다고 합니다.')],'등잔 불빛']
 ]);
 say('found','이 종이에 적혀 있네. 러시아의 군사 교관과 재정 고문을 물러나게 해 달라는 요구야.');
 say('merchant','가게 문을 닫고 왔습니다. 나라의 일도 중요하지만 오늘 못 번 돈이 걱정되지요. 그래도 제 이야기에도 자리가 있겠습니까?');
 say('lee-explain','군사와 재정은 나라 살림의 중요한 부분이지요. 그 일을 우리 스스로 결정할 수 있어야 하지 않겠습니까?');
 say('narae-thought','듣고 보니 같은 자리에 와도 각자의 사정은 다르네. 모임에서는 어떤 말을 먼저 남겨야 할까?');
 // New decision #2. Historiographical empathy, not a quiz with one moral answer.
 add('v7-hear-1','lee','학생','정식 요구를 정확히 적어 주셨으면 해요. 나중에 읽는 사람이 우리가 왜 모였는지 알아야 하잖아요.',{next:'v7-hear-2'});
 add('v7-hear-2','lee','상인','그것도 좋지요. 하지만 생업을 두고 이곳에 나온 보통 사람의 사정도 다음 사람에게 전해 주면 어떻겠소?',{next:'v7-hear-choice'});
 connect('narae-thought','v7-hear-1');
 decide('v7-hear-choice','lee','한 장 남은 자리에는 어떤 이야기를 기록할까?','crowd','v7-context',[
  option('v7-official','집회에서 확인한 공통 요구를 가장 정확히 적는다.','v7-hear-official',{record:2,trust:0,light:2},'v7-hear-official',m('학생','warm','학생은 모임의 뜻이 분명하게 남는 것을 반깁니다.'),[m('상인','wary','상인은 자신이 이곳에 온 이유도 전해지길 바랍니다.'),m('이상재','neutral','이상재는 요구와 개인의 이야기를 구분한 기록을 살펴봅니다.')]),
  option('v7-witness','상인에게 동의를 얻어 장사를 쉬면서 온 이유를 기록한다.','v7-hear-witness',{record:0,trust:2,light:3},'v7-hear-witness',m('상인','warm','상인은 자신의 사정도 중요한 이야기였음을 기억합니다.'),[m('학생','neutral','학생은 정식 요구는 따로 확인해 두기로 합니다.'),m('이상재','warm','이상재는 보통 사람에게 직접 말을 건넨 점을 반깁니다.')]),
  option('v7-context','공통 요구와 시민의 말을 짧게 구분해서 나란히 적는다.','v7-hear-context',{record:1,trust:0,light:-2},'v7-hear-context',m('이상재','warm','이상재는 서로 다른 기록을 한데 섞지 않고 남긴 일을 기억합니다.'),[m('나래','neutral','나래는 자세한 말을 모두 적을 시간이 없어 아쉽습니다.')])
 ]);
 add('v7-hear-official','lee','학생','고맙습니다. 그 종이를 읽으면 집회의 뜻을 알 수 있겠어요. 상인 어른의 이야기에는 다음 장을 남겨요.',{next:'crowd'});
 add('v7-hear-witness','lee','상인','내 이름보다 가게를 닫고도 여기 왔다는 이야기만 남겨 주시오. 나 같은 사람도 나라 걱정을 한다는 걸요.',{next:'crowd'});
 add('v7-hear-context','lee','이상재','같은 기록이라도 정해진 요구와 사람의 사정은 구별해야 하네. 자세히 못 들은 이야기는 다음에 묻도록 하지.',{next:'crowd'});
 // Timed decision: everyone is already at or near adult help; no unsafe action
 // is presented as the optimal route. The fictional storm is not a historic claim.
 say('rain','빗줄기가 쏟아진다. 상인이 아이에게 처마 밑으로 오라고 손짓한다. 나래는 아이 옆에 있고 기록 일부는 기록방 문턱에서 젖어 간다.');
 rewrite('urgency','어른들이 아이를 돕고 있다. 지금 한결은 무엇을 맡을까?',[
  ['help','나래 곁에서 아이가 진정될 때까지 함께 머문다.',{trust:2,light:3,record:-1},m('나래','warm','나래는 혼자 불안해하지 않도록 곁을 지켜 준 일을 기억합니다.'),[m('상인','neutral','상인은 젖은 기록은 나중에 다시 살피기로 합니다.')]],
  ['pages','상인에게 아이를 부탁하고 처마 안의 기록을 먼저 챙긴다.',{record:2,trust:-1,light:-4},m('나래','wary','나래는 필요한 일을 맡은 건 이해하지만 마음이 급해진 순간을 기억합니다.'),[m('상인','warm','상인은 역할을 나눈 덕분에 기록도 남길 수 있었다고 느낍니다.')]],
  ['call','주변 어른들에게 아이와 기록의 일을 나누어 달라고 부탁한다.',{trust:0,record:1,light:6},m('상인','warm','상인은 여럿이 힘을 나눌 자리를 만들어 준 일을 기억합니다.'),[m('나래','neutral','나래는 어른들이 도착할 때까지 한결이 옆에 있기를 기다렸습니다.')]]
 ]);
 say('helpchild','나래야, 상인 어른께서 계셔. 아이가 진정될 때까지 우리도 여기 있자. 종이는 나중에 살펴보자.');
 say('savepages','어른께서 아이를 맡으셨으니 나는 처마 안의 종이를 챙길게. 나래야, 여기서 다시 만나자.');
 say('shouthelp','어르신, 아이는 상인 어른과 함께 쉬게 해 주세요. 기록방 안의 종이를 함께 살펴 주실 수 있을까요?');
 say('remembers','이제 비가 조금 잦아들었어. 아까 나도 무섭다고 말할 수 있었던 게 다행이야.');
 say('remembers-promise','우리가 정한 곳에서 다시 만났네. 약속한 장소가 있으니까 덜 불안했어.');
 say('guarded','아까 기록방에서 얘기하자고 했지. 이제는 네가 어떤 마음이었는지 들어 볼 수 있을까?');
 say('help-consequence','아이는 상인 어른과 함께 있어. 몇 장이 젖었지만 네가 곁에 와 준 덕분에 마음이 놓였어.');
 say('pages-consequence','아이는 안전해. 네가 왜 기록을 지키려고 했는지도 알아. 다만 그때 서로 어떤 일을 맡았는지 더 분명하게 말해 줬으면 좋았겠어.');
 say('crowd-help','어른들이 함께 도와 주셨네. 우리는 젖은 종이를 다시 확인해야겠어.');
 // New decision #3: recovery is not a simple apology button. Dilemmas in
 // listening, preserving records, and honoring the promise to return home.
 for(const id of ['help-consequence','pages-consequence','crowd-help'])connect(id,'v7-repair-1');
 add('v7-repair-1','choice','나래','한결아. 지금 잠깐 이야기를 하고 싶어. 그런데 젖은 종이도 있고, 어머니께 돌아가기로 한 시간도 얼마 안 남았네.',{next:'v7-repair-2'});
 add('v7-repair-2','press','상인','원본을 말려 두면 내일도 펼칠 수 있겠지만 지금 기억나는 말을 대조하면 더 많은 이야기가 남을 거요.',{next:'v7-repair-choice'});
 decide('v7-repair-choice','choice','남은 시간에 관계, 기록, 집과의 약속 중 무엇을 돌볼까?','shareprompt','v7-compare',[
  option('v7-talk','나래와 오늘 마음을 나누고 기억나는 말을 서로 확인한다.','v7-repair-talk',{trust:2,record:0,light:0},'v7-repair-talk',m('나래','warm','나래는 서로 마음을 나누며 다시 신뢰할 기회를 얻었습니다.'),[m('상인','neutral','상인은 원본을 먼저 말려 두기로 합니다.')]),
  option('v7-compare','상인과 원본을 대조하고 서로 다른 부분은 표시해 둔다.','v7-repair-compare',{trust:0,record:2,light:1},'v7-repair-compare',m('상인','warm','상인은 젖은 기록을 정직하게 대조한 일을 기억합니다.'),[m('나래','neutral','나래는 아직 마음에 남은 이야기를 다음에 듣기로 합니다.')]),
  option('v7-home','오늘은 원본을 안전하게 맡기고 귀가 약속 시간을 지킨다.','v7-repair-home',{trust:0,record:0,light:4},'v7-repair-home',m('나래','neutral','나래는 가족과의 약속도 중요하다는 말을 받아들입니다.'),[m('상인','warm','상인은 종이를 조심스럽게 맡긴 일을 기억합니다.')])
 ]);
 add('v7-repair-talk','choice','나래','네가 어떤 마음이었는지 알겠어. 우리 이야기도 서로 다르게 적어도 괜찮겠지?',{next:'shareprompt'});
 add('v7-repair-compare','press','상인','여기 번진 부분은 억지로 채우지 맙시다. 확인한 말과 아직 기억으로만 남은 말을 나누면 되겠소.',{next:'shareprompt'});
 add('v7-repair-home','choice','나래','좋아. 우리 집에서도 걱정하실 테니까. 다음에 여기서 다시 만나서 끝까지 이야기하자.',{next:'shareprompt'});
 say('shareprompt','사람의 뜻을 남기는 데도 여러 방법이 있네. 오늘 확인한 이야기와 아직 확인하지 못한 말을 어떻게 다룰 생각인가?');
 rewrite('sharechoice','오늘 만든 기록은 어떻게 다음 사람에게 전할까?',[
  ['public','동의한 시민의 말과 공통 요구를 함께 읽어 주고 수정할 말을 듣는다.',{trust:2,record:1,light:11},m('이상재','warm','이상재는 사람들이 자신의 기록을 다시 확인할 자리를 만든 것을 기억합니다.'),[m('나래','warm','나래는 함께 듣고 말할 수 있는 기회를 반깁니다.')]],
  ['reserve','정식 요구와 확인된 말을 따로 베껴서 보관한 뒤 훗날 나눈다.',{record:3,light:3},m('이상재','warm','이상재는 확인된 이야기와 아직 모르는 부분을 나눈 기록을 기억합니다.'),[m('나래','neutral','나래는 다른 사람들도 기록을 펼쳐 볼 다음 기회를 기다립니다.')]],
  ['hurry','상인에게 원본을 맡기고 어머니와의 약속을 지키러 돌아간다.',{trust:-1,record:1,light:-4},m('나래','neutral','나래는 모두의 삶에는 지켜야 할 약속이 있다는 말을 기억합니다.'),[m('상인','warm','상인은 맡겨진 원본을 간직하기로 합니다.')]]
 ]);
 say('share','함께 쓴 이야기 중 공개해도 좋다고 한 부분부터 읽을래요. 틀린 곳이 있다면 고쳐 쓰겠습니다.');
 say('archive','확실히 아는 것과 아직 모르는 부분을 나눠 베껴 둘래요. 다음에 함께 확인하고 싶어요.');
 say('hurry','오늘은 집에도 돌아가야 해요. 원본을 맡겨 두고 내일 다시 펼치겠습니다.');
 // No single option automatically produces the weakest chapter recap.
 n.endingsgate.branch=[
  {if:{flag:'public',trustGte:3,recordGte:1},next:'together'},
  {if:{recordGte:3},next:'preserved'},
  {if:{flag:'reserve',recordGte:2},next:'preserved'}
 ];
 // Callbacks in later episodes: memory changes the actual dialogue as well as
 // accumulated scores and bonds. Every branch continues into the old story.
 const cb=(id,chapter,shot,speaker,line,next)=>{n[id]={chapter,shot,speaker,line,next,dramatized:true}};
 const gate=(id,chapter,shot,branches,fallback)=>{n[id]={chapter,shot,speaker:'',line:'',branch:branches,fallback,dramatized:true}};
 n['ym-old-wound'].line='그날 비가 쏟아졌을 때 네가 종이를 챙기던 모습도, 다시 만나 이야기하던 모습도 기억나. 이번에는 서로 맡은 일을 먼저 말해 주자.';
 for(const id of ['ym-old-wound','ym-old-honest','ym-old-promise','ym-old-guard'])connect(id,'v7-callback-plan');
 gate('v7-callback-plan',2,'ymca-street',[
  {if:{flag:'v7-duty-divide'},next:'v7-cb-divide'},
  {if:{flag:'v7-duty-wait'},next:'v7-cb-wait'}
 ],'v7-cb-stay');
 cb('v7-cb-divide',2,'ymca-street','나래','그때 각자 맡은 일 기억해? 이번에도 나눠 일하게 되면 서로 들은 말을 먼저 맞춰 보자.','ym-invitation');
 cb('v7-cb-wait',2,'ymca-street','나래','그때 상인 어른을 기다렸잖아. 오늘도 늦게 온 사람이 있으면 자리를 한번 살펴보자.','ym-invitation');
 cb('v7-cb-stay',2,'ymca-street','나래','그날 같은 종이를 함께 읽었던 마음으로 이번에도 서로 모르는 부분을 확인하자.','ym-invitation');
 // After the first 1904 reunion, Lee recalls how the fictional youths chose
 // what to write, before the existing prison-reading scene.
 const oldRelease=n['ym-lee-reunion'].next;
 connect('ym-lee-reunion','v7-callback-hear');
 gate('v7-callback-hear',2,'ymca-lee',[
  {if:{flag:'v7-hear-official'},next:'v7-cb-official'},
  {if:{flag:'v7-hear-witness'},next:'v7-cb-witness'}
 ],'v7-cb-context');
 cb('v7-cb-official',2,'ymca-lee','이상재','그때 자네가 집회의 요구를 꼼꼼하게 확인했지. 이곳에서도 사실을 정확히 알리는 일이 소중하네.',oldRelease);
 cb('v7-cb-witness',2,'ymca-lee','이상재','장사를 쉬고 집회에 왔던 분의 이야기를 들었지. 여기에서도 자기 사정을 전할 수 있는 자리를 만들어 보세.',oldRelease);
 cb('v7-cb-context',2,'ymca-lee','이상재','공통된 뜻과 다른 사람의 사정을 구별해 적던 모습이 생각나는구먼. 오늘도 목소리를 하나씩 들어 보세.',oldRelease);
 // Additional callback at the start of the record-room dilemma in 1927+.
 const archiveNext=n['v6-archive-3'].next;
 connect('v6-archive-3','v7-callback-repair');
 gate('v7-callback-repair',5,'mentor-archive',[
  {if:{flag:'v7-repair-talk'},next:'v7-cb-talk'},
  {if:{flag:'v7-repair-home'},next:'v7-cb-home'}
 ],'v7-cb-compare');
 cb('v7-cb-talk',5,'mentor-archive','나래','그날 비가 그치고 우리 마음을 서로 나눴지. 오늘도 기록 속 사람들의 마음을 먼저 생각해 보자.',archiveNext);
 cb('v7-cb-home',5,'mentor-archive','나래','그때 집에 돌아갈 시간을 지키려고 원본을 맡겼었지. 기록을 다음 사람에게 안전하게 맡기는 것도 한 가지 방법이야.',archiveNext);
 cb('v7-cb-compare',5,'mentor-archive','나래','그날 젖은 종이에서 모르는 부분을 비워 두었지. 오늘도 기억을 억지로 채우지 말자.',archiveNext);
 return ep;
}
