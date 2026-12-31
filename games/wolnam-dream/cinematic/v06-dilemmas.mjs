// v0.6 relationship dilemmas. No historical fact, option id, destination, or
// flag is changed: the choices instead weigh plausible competing priorities.
// Dialogue is a fictional encounter, not a quotation from the historical figure.
export function expandDilemmas(ep){
 const n=ep.nodes;
 const reaction=(person,tone,text)=>({person,tone,text});
 const speak=(id,speaker,line)=>{Object.assign(n[id],{speaker,line});};
 const addBeats=(before,prefix,beats)=>{
  const next=n[before].next,chapter=n[before].chapter,shot=n[before].shot;
  if(!next)throw new Error('Dilemma beats require a deterministic predecessor: '+before);
  n[before].next=prefix+'-1';
  beats.forEach(([speaker,line],i)=>{
   const id=prefix+'-'+(i+1);
   if(n[id])throw new Error('Duplicate dilemma beat '+id);
   n[id]={chapter,shot,speaker,line,next:i+1===beats.length?next:prefix+'-'+(i+2),v06Added:true,dramatized:true};
  });
 };
 const rewrite=(nodeId,prompt,rows)=>{
  const c=n[nodeId].choice??n[nodeId].action;
  c.prompt=prompt;
  for(const [id,label,effects,memory,ripples,hotspotLabel] of rows){
   const o=c.options.find(x=>x.id===id);
   if(!o)throw new Error('Dilemma option missing '+id);
   // Exact pre-v0.6 descriptors are retained for auditing and save migration.
   o.legacyOption=JSON.parse(JSON.stringify({label:o.label,effects:o.effects,feedback:o.feedback,memory:o.memory}));
   Object.assign(o,{label,effects,memory,ripples,feedback:memory.text});
   if(hotspotLabel)o.hotspotLabel=hotspotLabel;
  }
 };
 const r=reaction;
 // 1904: public voice, anonymity, or a smaller meeting that costs a chance to
 // speak to the larger group. Each action safeguards a different thing.
 speak('ym-author-prompt','나래','민우의 이야기를 사람들에게 어떻게 전할까? 이름을 밝히면 더 생생하겠지만, 민우가 모임에 처음 온 만큼 부담도 될 거야.');
 addBeats('ym-author-prompt','v6-d-author',[
  ['이상재','직접 전하고 싶은 마음이 있다면, 그 말을 대신 빼앗지는 말게. 다만 당사자가 부담을 느낀다면 작은 자리부터 열어 주어도 좋겠지.'],
  ['김정식','오늘 큰 모임의 시간은 빠듯합니다. 이름을 빼고 모두의 의견을 읽거나, 따로 시간을 마련해 자세히 이야기할 수도 있겠소.']
 ]);
 rewrite('ym-author-choice','민우의 이야기를 전하면서 무엇을 지킬까?',[
  ['own','민우가 원하면 직접 발표하도록 돕는다.',{trust:2,light:3,record:1},r('민우','warm','민우는 자신의 말이 존중받았지만 많은 사람 앞에서 떨렸습니다.'),[r('김정식','wary','김정식은 발표 시간이 길어질까 마음을 졸였습니다.')]],
  ['relay','민우의 뜻을 묻고 이름 없이 모임에서 읽는다.',{trust:0,light:6,record:2},r('김정식','warm','김정식은 한 사람의 부담을 덜고 모임을 이어갈 수 있어 안도했습니다.'),[r('민우','neutral','민우는 편해졌지만 자신의 목소리가 직접 닿지 않아 아쉬웠습니다.')]],
  ['omit','오늘은 작은 모임을 잡아 민우의 이야기를 충분히 듣는다.',{trust:1,light:-2,record:4},r('민우','neutral','민우는 제대로 들을 자리를 약속받았지만 오늘 모임에는 함께하지 못합니다.'),[r('나래','wary','나래는 지금 필요한 이야기들이 큰 모임에서 빠지는 것이 걱정됩니다.')]]
 ]);
 speak('ym-author-warm','민우','제가 직접 말해 볼게요. 다만 조금만 기다려 주세요. 처음이라 오래 걸릴지도 몰라요.');
 speak('ym-author-neutral','민우','이름은 말하지 않아도 괜찮아요. 다만 저도 언젠가 직접 이야기해 보고 싶어요.');
 speak('ym-author-wary','민우','따로 들어 주신다니 고마워요. 그런데 오늘 시장 사람들 이야기를 전할 기회도 놓치는 건 아닐까요?');
 speak('ym-voice-lost','민우','작은 모임에서 제 이야기를 들으시겠다고 했죠. 오늘 큰 모임에 온 분들에게는 언제 제 이야기가 닿을까요?');
 speak('ym-voice-relay','민우','제 이름을 밝히지 않겠다는 약속 덕분에 마음이 놓였어요. 제가 들은 말은 빠뜨리지 말아 주세요.');

 // 1913 association correspondence: consent and inclusion versus the only
 // workable date for people who need to travel and prepare.
 speak('y3-narae-plan','나래','지역마다 사정이 다르대. 멀리서 오는 사람은 미리 날짜를 알아야 하고, 장사하는 사람은 당장 시간을 내기 어려워.');
 addBeats('y3-narae-plan','v6-d-plan',[
  ['이상재','한 사람의 사정이라도 무시하고 정하지는 말게. 오래 이어질 모임이라면 답을 기다리는 것도 일이네.'],
  ['민우','그렇지만 날짜를 오래 비워 두면 먼 고을에서 올 분들이 준비를 못 해요. 일단 정해 놓는 것만으로도 도움이 될 수 있지 않을까요?']
 ]);
 rewrite('y3-plan-choice','모임 날짜와 편지의 약속을 어떻게 정할까?',[
  ['consult','모두의 답을 기다린 뒤 날짜를 정한다.',{trust:3,light:-2,record:1},r('수연','warm','수연은 늦더라도 각자의 사정을 들어 주겠다는 약속을 기억합니다.'),[r('민우','wary','민우는 먼 곳에서 올 사람들이 일정을 늦게 알게 될까 걱정합니다.'),r('이상재','warm','이상재는 오래 함께할 사람의 사정을 살핀 결정을 반깁니다.')]],
  ['propose','가능한 날짜를 먼저 알리고 답에 따라 바꾼다.',{trust:0,light:7,record:2},r('민우','warm','민우는 준비를 바로 시작할 수 있어 안도했습니다.'),[r('수연','neutral','수연은 제안이 사실상의 결정이 되지 않기를 바랍니다.'),r('이상재','neutral','이상재는 제안을 바꿀 수 있다는 약속을 지켜보려 합니다.')]],
  ['impose','가능한 사람부터 첫 모임을 열고 남은 사람은 다음에 초대한다.',{trust:-1,light:2,record:4},r('수연','wary','수연은 첫 날짜에 오지 못할 사람을 대신해 아쉬움을 드러냅니다.'),[r('민우','warm','민우는 작은 모임이라도 시작할 수 있어 기대합니다.'),r('이상재','wary','이상재는 첫 모임에 오지 못한 사람의 마음도 살펴 달라고 당부합니다.')]]
 ]);
 speak('y3-plan-consult','수연','그럼 다른 곳의 답부터 모아 볼게요. 그런데 먼 곳에서 올 분들에게는 날짜가 늦게 전해질 수 있다는 걸 미리 알릴게요.');
 speak('y3-plan-propose','민우','우선 가능한 날을 적어 보내죠. 제안일 뿐이라는 말은 꼭 덧붙여야 해요.');
 speak('y3-plan-impose','수연','먼저 만날 수 있는 분부터 준비할게요. 다만 다음 모임 날짜도 꼭 정해 주세요. 이번에 일을 쉬지 못하는 분도 기회가 필요해요.');
 speak('y3-reply-tense','수연','첫 모임은 열 수 있겠어요. 하지만 그날 일을 쉬지 못하는 분들은 다음 소식만 기다리기로 했어요. 그분들께도 꼭 연락 주세요.');

 // Urgency: keeping a letter from circulating with an illegible address,
 // preserving the last delivery, or notifying confirmed contacts.
 speak('y3-minu-crisis','민우','이름이 반쯤 지워졌어요. 아까 본 것 같기는 한데 확신이 없어요. 받으러 온 분이 곧 떠난대요!');
 addBeats('y3-minu-crisis','v6-d-urgent',[
  ['수연','제 수첩에 이름이 있었어요. 찾아서 확인해 보면 되겠지만, 그사이 받으러 온 분이 떠날 수도 있어요.'],
  ['나래','그분이 이 고을 사람이라면 가는 길에 물어볼 수 있을지도 몰라. 아니면 이미 확실한 연락처에만 소식을 보내고 새로 편지를 쓰자.']
 ]);
 rewrite('y3-urgent-choice','한정된 시간, 편지의 정확성과 전달 기회 중 무엇을 지킬까?',[
  ['confirm','주소를 확인하고 편지를 다시 쓴다.',{trust:3,light:-3,record:3},r('수연','warm','수연은 자신의 수첩으로 확인할 시간을 내 준 일을 기억합니다.'),[r('민우','wary','민우는 마지막 전달자를 놓칠까 걱정합니다.')],'수첩으로 재확인'],
  ['acknowledge','확실한 곳에만 지연 소식을 전한다.',{trust:1,light:5,record:1},r('민우','warm','민우는 연락 가능한 분들이 기다릴 수 있게 소식을 전해 안도합니다.'),[r('수연','neutral','수연은 연락이 닿지 않는 고을에는 아직 소식이 없다는 사실을 기억합니다.')],'민우와 지연 알림'],
  ['guess','전달자에게 주소 확인을 부탁해 편지를 맡긴다.',{trust:-1,light:8,record:2},r('나래','wary','나래는 마지막 전달 기회를 택했지만 편지가 제때 닿을지 걱정합니다.'),[r('민우','warm','민우는 마지막 전달 기회를 놓치지 않으려 한 선택을 기억합니다.')],'확인 부탁·전달']
 ]);
 speak('y3-confirm-address','수연','여기요, 수첩에서 이름을 찾았어요. 편지는 정확해졌지만 받으러 온 분이 이미 떠났네요. 다음 전달 기회를 찾아 봐요.');
 speak('y3-ack-address','민우','연락이 닿는 분께는 늦어진 이유를 알려 드렸어요. 아직 소식을 못 받은 분도 계시니 다음 편지를 잊으면 안 돼요.');
 speak('y3-guess-address','나래','편지를 맡은 분이 주소를 다시 물어보겠다고 했어. 마지막 전달 기회는 지켰지만 이제 우리는 답을 기다릴 수밖에 없어.');
 speak('y3-end-lost','나래','길에서 주소를 거듭 확인하느라 편지가 모임 전에 닿지 못했대. 이제 사람들에게 다음 만남을 약속해야겠어.');
 Object.assign(n['y3-end-lost'].chapterEnd,{title:'늦게 도착한 편지',summary:'마지막 전달 기회를 택했지만 편지는 약속보다 늦었습니다. 서로의 소식을 다시 잇기로 했고, 전국연합회 결성이라는 역사적 사건은 그대로 이어집니다.'});
 speak('y4-march-worry','한결','그때 마지막 기회라고 믿고 전달을 맡겼는데 답장이 늦었지. 오늘도 빨리 알려야 하는 일과 오래 지켜야 하는 약속이 모두 있겠어.');

 // 1919 memories: a factual account versus people's lives and what can
 // responsibly be shared. No choice endorses misinformation as fact.
 speak('y4-rumor','수연','사람들의 말 가운데 직접 본 것과 전해 들은 소식이 섞여 있어요. 다 기록하면 목소리는 살아 남지만, 이름까지 남겨도 안전할까요?');
 addBeats('y4-rumor','v6-d-evidence',[
  ['나래','우리가 본 일만 적으면 정확하겠지만 다른 지역 사람들의 목소리는 빠져 버릴 수 있어.'],
  ['수연','그럼 이름은 빼고 증언으로만 남겨 둘까요? 아직 확인되지 않은 이야기임을 분명히 적어야 해요.']
 ]);
 rewrite('y4-evidence','오늘의 증언을 어떻게 보존할까?',[
  ['verify','직접 본 사실과 전언을 구분해 개인 수첩에 남긴다.',{trust:1,light:1,record:4},r('수연','warm','수연은 여러 목소리를 구분해 남긴 선택을 기억합니다.'),[r('나래','wary','나래는 오늘 바로 읽을 수 있는 기록은 적을까 걱정합니다.')]],
  ['wait','당사자 안전을 먼저 살피고 본 것만 짧게 적는다.',{trust:3,light:-2,record:1},r('나래','warm','나래는 사람들의 이름과 안전을 먼저 살핀 일에 안도합니다.'),[r('수연','wary','수연은 다른 지역 증언이 빠지는 것을 아쉬워합니다.')]],
  ['rumor','이름 없는 증언을 모아 확인 전이라는 표시로 남긴다.',{trust:-1,light:6,record:3},r('수연','neutral','수연은 놓치기 쉬운 목소리를 남겼지만 확인할 책임도 커졌다고 느낍니다.'),[r('나래','wary','나래는 미확인 증언이 그대로 믿어지지 않도록 걱정합니다.')]]
 ]);
 speak('y4-verify','수연','내가 본 일은 따로, 전해 들은 말은 전언이라고 적을게요. 확인되기 전에는 이 수첩 밖으로 내보내지 않겠어요.');
 speak('y4-wait','나래','오늘 직접 나눈 이야기만 남겼어. 다른 사람들의 증언은 당사자가 안전할 때 다시 들어 보자.');
 speak('y4-rumored','수연','이름 없이 증언을 묶었어요. 오늘 일의 마음이 생생하지만, 사실로 확인되기 전에는 반드시 확인 전이라고 밝혀야 해요.');

 // 1922 education. A group reading, a focused lesson or copying for tomorrow:
 // each makes a sacrifice, despite agreeing on making education more open.
 speak('v6-class-6','한결','책이 많다면 모두 자기 속도로 배울 수 있을 텐데요. 저도 함께 방법을 찾아 볼게요.');
 speak('v6-class-7','이상재','자네가 바로 가르치는 사람이라네. 먼저 이 자리에 온 사람들의 사정도 들어 보게.');
 speak('v6-class-8','나래','책이 모자라. 오늘은 어떤 사람은 곧 일터로 돌아가야 하고, 다른 사람은 글자를 처음 배워. 다섯 사람이 다 같은 시간을 쓸 수는 없겠어.');
 speak('y4-books','나래','우리 교실에는 오늘 읽을 책이 두 권뿐이야. 다섯 사람의 시간을 어떻게 나눌까?');
 addBeats('y4-books','v6-d-class',[
  ['이상재','두 권을 가운데 놓고 함께 배우면 아무도 글을 모른다는 이유로 멀어지지는 않을 게야.'],
  ['수연','하지만 잠깐 들른 분들은 큰 소리로 읽어 드리면 짧은 시간에도 한 장을 배울 수 있어요. 민우 씨 생각처럼 오늘 사본을 만들면 다음에는 책도 늘 수 있겠지요.']
 ]);
 rewrite('y4-class-choice','오늘의 기회와 다음 만남 중, 책을 어떻게 나눌까?',[
  ['circle','짝을 지어 돌아가며 읽고 서로 알려 준다.',{trust:3,light:3,record:1},r('민우','warm','민우는 처음 배우는 사람과 함께 읽을 수 있어 기쁩니다.'),[r('수연','wary','수연은 일터로 바로 돌아가야 하는 분들이 끝까지 듣지 못할까 걱정합니다.'),r('이상재','warm','이상재는 학생들이 서로 가르치며 배울 길을 찾은 것을 반깁니다.')]],
  ['lesson','큰 소리로 한 장을 읽고 원하는 사람에게 따로 설명한다.',{trust:1,light:7,record:2},r('수연','warm','수연은 머물 시간이 짧은 사람도 오늘 배울 수 있어 기쁩니다.'),[r('민우','neutral','민우는 직접 읽어 볼 차례가 더 있으면 좋겠다고 느낍니다.'),r('이상재','warm','이상재는 머물 시간이 짧은 사람에게도 배울 자리가 열린 것을 반깁니다.')]],
  ['only','한 권은 나누고 한 권은 다음 모임을 위한 사본을 만든다.',{trust:-1,light:-2,record:5},r('민우','wary','민우는 지금 기다리는 사람에게 책이 충분히 돌아가지 못해 아쉽습니다.'),[r('수연','warm','수연은 다음 모임에서 더 많은 사람이 읽을 수 있게 준비하는 결정을 반깁니다.'),r('이상재','neutral','이상재는 오늘 돌아간 학생들이 다음 모임에서 책을 펼칠 수 있기를 바랍니다.')]]
 ]);
 speak('y4-class-circle','민우','저도 혼자 읽기 어려웠던 때가 있었어요. 천천히 같이 읽어 봐요. 다만 곧 일터에 갈 분은 먼저 배우고 싶은 글자를 알려 주세요.');
 speak('y4-class-lesson','수연','큰 소리로 읽어 드리면 다 같이 한 장은 배울 수 있어요. 다음 만남에는 책을 직접 펼칠 시간도 더 마련해요.');
 speak('y4-class-only','민우','다음 모임의 책이 늘겠네요. 오늘 여기까지 온 분들 중에 책을 못 펼치고 가는 분은 없었으면 해요.');
 speak('y4-recap-warm','','두 권의 책을 돌아가며 읽었다. 서로의 속도를 맞추는 데 시간이 걸렸지만 배울 자리는 열려 있었다.');
 speak('y4-recap-neutral','','어떤 사람은 오늘 함께 배운 일을 기억했고, 어떤 사람은 다음 만남에 더 많은 이야기를 나누기를 기다렸다.');
 speak('y4-recap-wary','','긴 하루 동안 사본이 늘어났다. 다음 모임의 책은 준비됐지만 오늘 책을 펼치지 못한 사람의 자리도 남았다.');
 Object.assign(n['y4-recap-warm'].chapterEnd,{title:'함께 읽는 저녁',summary:'서로의 속도를 맞추며 배웠습니다. 시간이 부족한 이들에게는 다음 만남을 약속했습니다.'});
 Object.assign(n['y4-recap-neutral'].chapterEnd,{title:'다시 펼칠 한 장',summary:'오늘 함께 배운 것과 아직 나누지 못한 이야기가 남았습니다. 다음 모임을 위한 약속이 생겼습니다.'});
 Object.assign(n['y4-recap-wary'].chapterEnd,{title:'내일을 위한 사본',summary:'새 사본이 다음 모임의 기회를 넓혔지만 오늘 기다린 이들은 각자의 마음을 안고 돌아갔습니다.'});

 // 1927 unity. A common platform, slower agreement, or independent action
 // under one broad principle. Political actors never become caricatures.
 speak('y5-disagree','수연','우리 동네 모임도 의견이 갈려요. 저는 다 함께 할 수 있는 일부터 시작하고 싶지만, 서로의 입장을 충분히 이야기하자는 분도 있어요.');
 addBeats('y5-disagree','v6-d-unity',[
  ['한결','선생님은 앞서 내게 말씀하셨지. 생각이 다른 사람도 뜻을 함께할 수 있다고. 그 말을 지키려면 우리는 무엇부터 해야 할까?'],
  ['나래','다른 의견을 억지로 하나로 묶으면 나중에 더 갈라질 수도 있어. 공통 약속만 지키고 각 모임이 자기 일을 먼저 하는 방법도 있지 않을까?']
 ]);
 rewrite('y5-unity','서로 다른 의견으로 독립이라는 뜻을 어떻게 이어갈까?',[
  ['unite','공통 목표를 적고 당장 함께 할 작은 일을 정한다.',{trust:2,light:6,record:2},r('수연','warm','수연은 함께 움직일 수 있는 일을 찾은 데 기뻐합니다.'),[r('민우','wary','민우는 아직 충분히 말하지 못한 사람도 있을까 걱정합니다.')]],
  ['turns','각자의 의견을 더 충분히 듣고 다음 모임을 정한다.',{trust:4,light:-4,record:1},r('민우','warm','민우는 작은 의견까지 들을 시간이 생긴 일을 기억합니다.'),[r('수연','wary','수연은 지금 필요한 공동 활동까지 늦어질까 걱정합니다.')]],
  ['silence','공통 약속을 남기고 각 모임에 실천을 맡긴다.',{trust:-2,light:3,record:5},r('나래','warm','나래는 서로의 뜻을 억지로 하나로 만들지 않아 안도합니다.'),[r('수연','wary','수연은 같은 약속이 서로를 잇기에는 약할 수 있다는 점을 마음에 남깁니다.')]]
 ]);
 speak('y5-unite','수연','함께 할 일을 하나 정했어요. 그런데 아직 동의하지 못한 분도 있으니 다음에는 그 말을 더 들어요.');
 speak('y5-turns','민우','오늘 모두의 말은 들었어요. 바로 결론을 내리지는 못했지만 다음 만남에서 이어갈 이야기를 적어 둘게요.');
 speak('y5-silence','나래','각자 활동을 맡기로 했어. 다만 앞으로 서로 소식을 주고받지 않으면 같은 약속도 흐려질 수 있겠지. 우리라도 잊지 말자.');

 // Legacy: public memory versus anonymity and protecting identities under
 // colonial rule. The discoveries remain historical; the notebook is fiction.
 speak('v6-archive-3','나래','모두의 이야기를 남기고 싶어. 그런데 살아 있는 사람의 이름을 함부로 드러낼 수는 없겠지.');
 speak('y5-archive','','1898년부터 이어 온 수첩 앞에 섰다. 세상에 나누는 일도, 그 안의 사람들을 지켜 주는 일도 가볍지 않았다.');
 addBeats('v6-archive-3','v6-d-archive',[
  ['민우','확인된 이야기만 골라 이름을 빼고 나누면 당장 읽을 사람이 늘 겁니다. 대신 누구의 목소리였는지 잊힐지도 몰라요.'],
  ['나래','기록을 한곳에 간직하고 안전한 때가 오면 열어도 돼. 이름은 지킬 수 있지만 우리가 그때까지 기다릴 수 있을까?']
 ]);
 rewrite('y5-archive','다음 세대의 기억과 오늘 사람들의 안전을 어떻게 함께 지킬까?',[
  ['inherit','동의를 받은 이야기부터 함께 읽고 계속 기록한다.',{trust:3,light:5,record:2},r('나래','warm','나래는 사람들의 동의를 구하며 기록의 문을 연 선택을 기억합니다.'),[r('민우','neutral','민우는 아직 동의를 얻지 못한 목소리는 기다려야 함을 받아들입니다.')]],
  ['repair','확인한 기록을 이름 없이 정리해 여러 곳에 나눈다.',{trust:0,light:7,record:5},r('민우','warm','민우는 기록이 여러 사람에게 남고 오래 이어질 기회를 반깁니다.'),[r('나래','wary','나래는 이름 없는 기억 속에서 한 사람의 얼굴이 사라질까 걱정합니다.')]],
  ['closed','원본을 안전하게 보관하고 공개는 훗날에 맡긴다.',{trust:1,light:-5,record:3},r('나래','neutral','나래는 지금의 안전을 지키는 약속을 받아들였지만 기다림이 길어질까 걱정합니다.'),[r('민우','wary','민우는 수첩을 직접 읽어 보지 못한 사람들이 많아질까 마음에 걸립니다.')]]
 ]);
 speak('y5-inherit','한결','나누어도 된다고 말한 분들의 이야기부터 이어 가자. 아직 기다려야 할 기억은 지워 버리지 말고 간직할게.');
 speak('y5-repair','한결','확인한 이야기만 이름 없이 정리해 여러 사람에게 맡기자. 먼 훗날 누구의 이야기가 빠졌는지도 잊지 않도록.');
 speak('y5-closed','한결','원본은 안전한 곳에 간직하고, 마음 편히 펼칠 수 있는 때가 오면 그때 사람들과 나누자.');

 // Four completed outcomes: shared legacy, remembrance, fragmentation,
 // and isolation. Historical liberation is invariant; decisions change only
 // fictional lives. Two different routes can reach the most hopeful future.
 n['y5-ending-gate'].branch=[
  {if:{trustGte:13,lightGte:68,recordGte:18,bondGte:{person:'이상재',value:2}},next:'v6-d-end-true-1'},
  {if:{trustGte:16,lightGte:61,recordGte:22,bondGte:{person:'나래',value:2}},next:'v6-d-end-true-1'},
  {if:{trustGte:6,lightGte:56,recordGte:11},next:'v6-d-end-normal-1'},
  {if:{flag:'y5-repaired',trustGte:1,lightGte:60,recordGte:20},next:'v6-d-end-normal-1'},
  {if:{flag:'y5-closed',trustGte:8,lightGte:35,recordGte:20},next:'v6-d-end-normal-1'},
  {if:{trustGte:1,recordGte:10},next:'v6-d-end-bad-1'},
  {if:{recordGte:18,lightGte:35},next:'v6-d-end-bad-1'},
  {if:{bondGte:{person:'나래',value:0},recordGte:9},next:'v6-d-end-bad-1'}
 ];
 n['y5-ending-gate'].fallback='v6-d-end-verybad-1';
 const finale=(id,shot,beats)=>{
  const prefix='v6-d-end-'+id;
  const target=({true:'y5-end-hope',normal:'y5-end-middle',bad:'y5-end-dark',verybad:'y5-end-very-dark'})[id];
  beats.forEach(([speaker,line],i)=>{n[prefix+'-'+(i+1)]={chapter:5,shot,speaker,line,next:i+1===beats.length?target:prefix+'-'+(i+2),v06Added:true,dramatized:true};});
 };
 finale('true','ending-true',[
  ['나래','우리 함께 기록한 분들이 오늘 또 모였어. 수첩은 세월이 지나며 바뀌었지만 우리 사이의 약속은 살아 있었네.'],
  ['','한결은 광복의 기쁨으로 지새운 밤, 오래전 책을 나누던 교실의 꿈을 꾸었다. 꿈속에는 1927년에 세상을 떠난 선생님이 계셨다.'],
  ['이상재','자네가 이렇게 오래 사람들의 목소리를 기억해 주었구나. 이제 새로운 시대에는 또 다른 목소리를 만나겠지.'],
  ['한결','네, 선생님. 이제 어린 사람들도 저마다 자신의 이야기를 시작할 수 있게 돕겠습니다.']
 ]);
 finale('normal','ending-normal',[
  ['수연','광복이 찾아온 오늘, 이상재 선생님이 하시던 일도 다시 떠올리게 돼요. YMCA에서 배우던 사람들, 서로 돕던 모임들 말이에요.'],
  ['','오랜 세월 교육과 언론, 독립운동에 힘쓴 이상재. 그는 광복을 직접 보지 못했으나 그의 생애를 기억하는 사람들은 남아 있었다.'],
  ['민우','우리 다음 아이들에게 선생님의 이름과 함께, 그분이 사람들과 나누고 싶었던 꿈도 전해요.']
 ]);
 finale('bad','ending-bad',[
  ['나래','기쁜 날인데, 오늘 모인 사람은 얼마 없네. 오랫동안 돌아보지 못한 분들이 있었지.'],
  ['수연','어떤 기록은 찾아냈지만 제가 기억하는 목소리가 없어요. 각자 지켰던 것들이 서로 이어지지 못한 게 아쉽네요.'],
  ['한결','그동안 우리도 각자의 사정이 있었지. 이제 남은 수첩을 한 사람씩 나누어 맡기로 하고, 오늘은 서로 작별 인사를 하자.']
 ]);
 finale('verybad','ending-verybad',[
  ['','광복의 거리는 기쁨에 가득했지만 한결이 찾은 옛 모임의 방은 텅 비어 있었다. 몇 장의 수첩과 오래된 책만 남았다.'],
  ['한결','우리는 함께 다른 시대를 맞자고 약속했는데. 서로의 이야기를 잇지 못한 시간이 너무 길었구나.'],
  ['','한결은 그날의 소식을 수첩 마지막 장에 기록했다. 사람들의 삶을 되찾아 적을 수 없다는 사실도 함께 남겼다.']
 ]);
 Object.assign(n['y5-end-hope'],{shot:'ending-true',speaker:'한결',line:'꿈에서 깨어나 수첩을 펼쳤다. 선생님의 꿈은 우리가 함께 살아가며 다시 쓰는 이야기였구나.'});
 Object.assign(n['y5-end-hope'].end,{tier:'진엔딩',title:'함께 이어진 월남의 꿈',summary:'광복을 맞은 한결은 나래와 오래 지켜 온 공동체를 다시 만납니다. 꿈에서 이상재 선생님을 만나 함께 나눈 약속을 떠올립니다. 이야기를 이어 갈 다음 세대에게 기록을 전하며 한결의 여정은 마무리됩니다.',epilogue:'꿈속 재회는 실제 사건이 아닌 창작입니다. 이상재는 1927년 별세하였습니다.'});
 Object.assign(n['y5-end-middle'],{shot:'ending-normal',speaker:'민우',line:'선생님이 남긴 꿈을 이제 우리의 아이들한테 들려줍시다. 그 이야기는 여기서 끝나지 않을 테니까요.'});
 Object.assign(n['y5-end-middle'].end,{tier:'무난한 엔딩',title:'월남의 이름으로',summary:'광복의 날, 모임의 사람들은 이상재가 교육과 언론, 독립운동을 통해 남긴 역사적 발자취를 기립니다. 한결의 오래된 수첩도 시대를 기억하는 여러 기록 가운데 하나가 되고, 선생님의 삶이 다음 세대에 전해집니다.',epilogue:'역사 속 이상재의 생애는 변하지 않습니다. 선생님을 기억하는 모임의 이야기는 창작입니다.'});
 Object.assign(n['y5-end-dark'],{shot:'ending-bad',speaker:'나래',line:'우리가 잃어버린 시간은 되돌릴 수 없지만, 함께했었던 때도 우리 삶이었어. 오늘은 그 기억을 간직하고 각자의 길을 가자.'});
 Object.assign(n['y5-end-dark'].end,{tier:'배드 엔딩',title:'서로 다른 길의 수첩',summary:'광복의 기쁨 속에서도 한결과 동료들은 오랫동안 멀어진 관계를 이전처럼 회복하지 못합니다. 모임은 남은 기록을 나누어 보관하고 각자의 길로 향합니다. 함께한 시간과 잊힌 목소리를 모두 안고 한결의 여정은 끝납니다.',epilogue:'광복은 실제 역사대로 찾아왔습니다. 관계와 기록의 흩어짐은 선택에 따라 달라지는 창작 속 결말입니다.'});
 n['y5-end-very-dark']={chapter:5,shot:'ending-verybad',speaker:'한결',line:'이제 이 수첩을 닫는다. 나라가 새날을 맞았듯 나도 내 기억과 함께 살아가야 하겠지.',dramatized:true,end:{tier:'베리 배드 엔딩',title:'혼자 남은 마지막 장',summary:'광복은 찾아왔지만 한결의 모임은 이미 흩어졌고, 다시 만날 약속도 이어지지 못했습니다. 한결은 오래된 기록이 남긴 빈자리와 되돌리지 못한 관계를 기억한 채 새로운 시대를 홀로 맞습니다. 이것으로 한결의 여정은 끝납니다.',epilogue:'역사적 광복은 변하지 않으며, 한결의 고립은 창작 속 인물 관계의 결말입니다.'}};
 return ep;
}
