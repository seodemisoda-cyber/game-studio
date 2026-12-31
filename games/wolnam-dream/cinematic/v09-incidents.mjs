// New fictional personal incidents and long-term callbacks, layered over the
// historically sourced v0.8 graph. Old option IDs, facts and endings stay intact.
// A neutral default is used ONLY for already-passed inserted decisions when
// restoring a verified legacy save; it leaves its prior stats/bonds untouched.
export function expandIncidents(ep){
 const n=ep.nodes;
 const m=(person,tone,text)=>({person,tone,text});
 const put=(id,chapter,shot,speaker,line,extra={})=>{
  if(n[id])throw Error('Duplicate '+id);
  n[id]={chapter,shot,speaker,line,dramatized:true,...extra};
  return id;
 };
 const join=(from,to)=>{for(const id of from){if(!n[id]?.next)throw Error('Missing continuation '+id);n[id].next=to}};
 const decision=(id,ch,shot,after,prompt,options,config={})=>{
  const {action=false,seconds,...rest}=config;
  const choice={prompt,options,...(seconds?{seconds,default:options[0].id}:{})};
  return put(id,ch,shot,'','',{[action?'action':'choice']:choice,migrationDefault:options[0].id,migrationAfter:after,...rest});
 };
 const opt=(id,label,next,effects,memory,ripples=[],extra={})=>({id,label,next,effects,flag:id,memory,ripples,feedback:memory.text,...extra});
 const gate=(id,ch,shot,cases,fallback)=>put(id,ch,shot,'','',{branch:cases.map(([p,next])=>({if:p,next})),fallback});
 // 1904: an ordinary worker arrives after the storm. A previously dismissed
 // young man can regain agency, rather than a one-click "apology" ending.
 join(['ym-lee-listens'],'v9-door');
 put('v9-door',2,'incident-minu','','문이 다시 열린다. 저녁 일을 마친 상인이 숨을 고르며 들어왔다. 사람들 사이에 남은 자리는 민우 곁의 의자 하나뿐이었다.',{event:'늦게 도착한 손님',next:'v9-minu-gate'});
 gate('v9-minu-gate',2,'incident-minu',[[{bondLte:{person:'민우',value:-1}},'v9-minu-wary'],[{bondGte:{person:'민우',value:2}},'v9-minu-close']],'v9-minu-neutral');
 put('v9-minu-wary',2,'incident-minu','민우','저분도 글자를 모르는데 오셨대요. 저한테 처음 말씀하셨던 것처럼, 저분도 다른 곳으로 가야 하는 걸까요?',{next:'v9-minu-worker'});
 put('v9-minu-close',2,'incident-minu','민우','저도 그때 길을 같이 걸어 주셔서 여기까지 왔잖아요. 저분에게 제 옆자리를 내어 드리고 싶어요.',{next:'v9-minu-worker'});
 put('v9-minu-neutral',2,'incident-minu','민우','저분이 제게 어디 앉으면 되냐고 물으셨어요. 오늘은 저도 아직 무슨 말을 해야 할지 모르겠어요.',{next:'v9-minu-worker'});
 put('v9-minu-worker',2,'incident-minu','상인','잠깐 들렀습니다. 가게를 다시 열어야 해서 오래는 못 앉겠소. 장부의 숫자도 배우고 싶지만 오늘 이야기도 듣고 싶구려.',{next:'v9-minu-narae'});
 put('v9-minu-narae',2,'incident-minu','나래','모임을 기다려 온 사람도 많아. 민우에게 맡겨 볼까, 잠깐 따로 도와 드릴까? 시간이 넉넉하지는 않아.',{next:'v9-minu-choice'});
 decision('v9-minu-choice',2,'incident-minu','ym-final-prompt','늦게 온 손님과 오래 기다린 사람들, 어떻게 자리를 마련할까?',[
  opt('v9-minu-seat','빈자리에 함께 앉아 모임을 시작하고, 장부 이야기는 끝에 다시 묻는다.','v9-minu-seat-beat',{},m('민우','neutral','민우는 손님과 자리를 나누었고, 이야기를 다시 물을 약속을 기억합니다.')),
  opt('v9-minu-lead','민우에게 먼저 손님을 소개하고 이야기를 이끌어 볼 기회를 맡긴다.','v9-minu-lead-beat',{trust:2,record:-1,light:-2},m('민우','warm','민우는 자신이 누군가를 맞이할 수 있다는 믿음을 얻었습니다.'),[m('나래','wary','나래는 다른 사람들의 발표 시간도 지켜 주어야 한다고 생각합니다.')]),
  opt('v9-minu-ledger','나래에게 모임을 부탁하고 상인과 민우가 가져온 장부의 글을 먼저 확인한다.','v9-minu-ledger-beat',{record:2,trust:-1,light:2},m('나래','warm','나래는 기다린 사람들의 시간을 지킨 일을 기억합니다.'),[m('민우','wary','민우는 자신의 말이 다시 별도의 자리로 미뤄진 것을 기억합니다.')])
 ]);
 put('v9-minu-seat-beat',2,'incident-minu','상인','고맙소. 잠깐이라도 함께 듣겠소. 장부는 다음에 가져올게요.',{next:'ym-final-prompt'});
 put('v9-minu-lead-beat',2,'incident-minu','민우','제가 소개할게요. 장부 때문에 배우고 싶으시답니다. 다른 분들 이야기에도 시간을 꼭 남겨 드릴게요.',{next:'ym-final-prompt'});
 put('v9-minu-ledger-beat',2,'incident-minu','나래','먼저 모임을 시작할게. 너희가 확인한 이야기는 다음 순서에 꼭 연결하자.',{next:'ym-final-prompt'});
 // 1913 reunion: precise callback to the way Minu was trusted years earlier.
 join(['y3-old-hurt','y3-old-trust','y3-old-wait'],'v9-minu-return-gate');
 gate('v9-minu-return-gate',3,'y3-meeting',[[{flag:'v9-minu-lead'},'v9-minu-return-lead'],[{flag:'v9-minu-ledger'},'v9-minu-return-ledger']],'v9-minu-return-seat');
 put('v9-minu-return-lead',3,'y3-meeting','민우','그날 저에게 손님을 소개하라고 하셨죠. 지금은 처음 온 사람에게 제가 먼저 말을 건네는 일이 익숙해졌어요.',{echo:'1904년 · 민우에게 손님을 소개하도록 맡긴 일',next:'y3-suyeon-intro'});
 put('v9-minu-return-ledger',3,'y3-meeting','민우','그때 장부를 같이 살핀 덕에 숫자는 읽을 수 있게 됐어요. 하지만 오늘은 제 의견도 직접 말하고 싶습니다.',{echo:'1904년 · 손님과 민우의 장부를 먼저 확인한 일',next:'y3-suyeon-intro'});
 put('v9-minu-return-seat',3,'y3-meeting','민우','그날 제 옆에 앉았던 상인 어른도 다시 찾아오셨죠. 이제 제가 다른 사람을 맞이하고 있어요.',{echo:'1904년 · 늦게 온 손님과 자리를 나눈 일',next:'y3-suyeon-intro'});
 // 1914: delivery uncertainty turns into a new, visible timed decision.
 // It is a fictional personal scheduling problem, not the organization of
 // a historic event. Safe timeout merely records the uncertainty.
 join(['y3-reply-open','y3-reply-careful','y3-reply-tense'],'v9-letter-arrives');
 put('v9-letter-arrives',3,'incident-letter','','탁, 젖은 봉투가 책상 위에 놓였다. 돌아온 편지였다. 답을 기다리는 이들은 여전히 다음 모임 날짜를 모르고 있었다.',{event:'돌아온 편지',next:'v9-letter-gate'});
 gate('v9-letter-gate',3,'incident-letter',[[{bondLte:{person:'수연',value:-1}},'v9-letter-wary'],[{bondGte:{person:'수연',value:1}},'v9-letter-close']],'v9-letter-neutral');
 put('v9-letter-wary',3,'incident-letter','수연','전에 제 말을 기다리지 않고 날짜를 정하셨죠. 이번에는 받지 못한 분들 사정부터 들어 주실래요?',{next:'v9-letter-minu'});
 put('v9-letter-close',3,'incident-letter','수연','전처럼 답을 기다려 주실 거라고 믿어요. 다만 이번에는 먼저 알려 달라는 분도 계셨지요.',{next:'v9-letter-minu'});
 put('v9-letter-neutral',3,'incident-letter','수연','이쪽 편지는 돌아오고, 저쪽에서는 빨리 날짜를 알려 달라고 해요. 두 이야기를 함께 해결해야겠어요.',{next:'v9-letter-minu'});
 put('v9-letter-minu',3,'incident-letter','민우','곧 전달할 분이 떠나요. 확인한 안내문만 먼저 건네도 되고, 돌아온 분에게 다시 물을 방법을 남길 수도 있어요.',{next:'v9-letter-choice'});
 decision('v9-letter-choice',3,'incident-letter','y3-historical-news','전달할 분이 기다리고 있다. 무엇을 먼저 남길까?',[
  opt('v9-letter-note','돌아온 봉투와 날짜 미정 표시를 함께 남겨 다음 모임에서 다시 정한다.','v9-letter-note-beat',{},m('수연','neutral','수연은 확실하지 않은 약속을 확정하지 않은 일을 기억합니다.'),[],{x:52,y:80,hotspotLabel:'돌아온 편지'}),
  opt('v9-letter-visit','민우와 함께 답을 못 받은 사람의 사정을 먼저 듣기로 약속한다.','v9-letter-visit-beat',{trust:2,record:-1,light:-2},m('민우','warm','민우는 다시 만나 이야기를 듣기로 한 일을 기억합니다.'),[m('수연','neutral','수연은 다른 분에게도 늦어지는 이유를 전하기로 합니다.')],{x:34,y:45,hotspotLabel:'함께 확인'}),
  opt('v9-letter-copy','확인된 안내문만 사본으로 전달하고, 미확인 부분은 따로 적어 둔다.','v9-letter-copy-beat',{record:2,trust:-1,light:3},m('수연','neutral','수연은 확인된 정보와 기다리는 답장을 구별한 일을 기억합니다.'),[m('민우','wary','민우는 여전히 직접 만나지 못한 사람들을 걱정합니다.')],{x:69,y:60,hotspotLabel:'안내문 사본'})
 ],{action:true,seconds:18});
 put('v9-letter-note-beat',3,'incident-letter','한결','아직 정하지 않은 날은 빈칸으로 남겨 놓자. 이 편지를 다시 살필 약속도 적어 두고.',{next:'y3-historical-news'});
 put('v9-letter-visit-beat',3,'incident-letter','민우','좋아요. 제가 같이 가 볼게요. 이번 모임에는 늦더라도 다음에는 그분에게도 자리가 있어야 하죠.',{next:'y3-historical-news'});
 put('v9-letter-copy-beat',3,'incident-letter','수연','이 내용은 확인된 것뿐이에요. 다른 소식은 답을 얻는 대로 같이 알리겠어요.',{next:'y3-historical-news'});
 // 1922: an arriving adult learner and a child need different things.
 // The real educator is portrayed in a clearly marked imagined conversation.
 join(['y4-class-circle','y4-class-lesson','y4-class-only'],'v9-class-door');
 put('v9-class-door',4,'incident-class','','해가 기울자 일터에서 온 어른이 문을 두드렸다. 한 아이는 아직 책의 첫 장을 읽는 중이었다. 오늘 모임에 남은 시간은 얼마 없었다.',{event:'마지막 배움의 자리',next:'v9-class-worker'});
 put('v9-class-worker',4,'incident-class','상인','내 이름 석 자를 쓰는 법이라도 배우면 좋겠소. 하지만 아이들이 배우는 데 방해가 되면 다음에 다시 오겠소.',{next:'v9-class-gate'});
 gate('v9-class-gate',4,'incident-class',[[{flag:'v9-letter-visit'},'v9-class-visit'],[{flag:'v9-letter-copy'},'v9-class-copy']],'v9-class-note');
 put('v9-class-visit',4,'incident-class','민우','예전에 연락을 못 받은 분들을 다시 만나기로 했었죠. 이분도 오늘 못 배우면 또 오시기 어려울 수 있어요.',{echo:'1914년 · 답을 받지 못한 사람을 다시 만나기로 한 약속',next:'v9-class-lee'});
 put('v9-class-copy',4,'incident-class','민우','그때 안내문을 먼저 나눴듯, 오늘 배울 글자를 종이에 써 드리면 돌아가서도 살펴볼 수 있겠어요.',{echo:'1914년 · 확인된 안내문부터 나눈 결정',next:'v9-class-lee'});
 put('v9-class-note',4,'incident-class','민우','약속을 미뤄 둔 분들이 생각나요. 다음에 오시라고 할 때는 정말 오실 수 있는지도 물어봐야겠어요.',{echo:'1914년 · 돌아온 편지의 날짜를 비워 둔 결정',next:'v9-class-lee'});
 put('v9-class-lee',4,'incident-class','이상재','아이는 오늘 읽는 재미를 얻고, 어른은 이름을 쓸 용기를 얻을 수 있겠구먼. 둘의 배움이 다르다고 어느 한쪽이 가벼운 것은 아니지.',{next:'v9-class-child'});
 put('v9-class-child',4,'incident-class','학생','저도 끝까지 읽고 싶어요. 그런데 제가 아는 글자는 아저씨한테 알려 드릴 수도 있어요!',{next:'v9-class-choice'});
 decision('v9-class-choice',4,'incident-class','y4-close','한 권의 책과 얼마 남지 않은 시간, 배움의 자리를 어떻게 나눌까?',[
  opt('v9-class-turn','아이의 읽기가 끝날 때까지 기다린 뒤 어른의 이름을 쓰도록 돕기로 한다.','v9-class-turn-beat',{},m('학생','neutral','학생은 읽던 이야기를 마칠 시간을 얻고, 다음 순서를 기다립니다.')),
  opt('v9-class-pair','아이와 어른이 짝을 이뤄 한 글자씩 서로 가르치도록 제안한다.','v9-class-pair-beat',{trust:2,record:-1,light:1},m('민우','warm','민우는 배운 사람도 다시 가르칠 수 있다는 경험을 기억합니다.'),[m('학생','neutral','학생은 오늘 책을 끝까지 읽지는 못하지만 알게 된 글자를 나눕니다.')]),
  opt('v9-class-sheet','가르칠 글자를 종이에 따로 써 드리고 아이들이 읽던 페이지를 유지한다.','v9-class-sheet-beat',{record:2,light:2,trust:-1},m('학생','warm','학생은 자신의 읽던 이야기를 계속할 수 있어 기뻐합니다.'),[m('민우','wary','민우는 어른이 혼자서는 글자를 제대로 익히기 어려울까 걱정합니다.')])
 ]);
 put('v9-class-turn-beat',4,'incident-class','상인','급하게 가려던 참인데, 첫 장을 마치는 것까지는 기다려 보겠소. 다음에는 조금 일찍 올 수 있도록 해 보지요.',{next:'y4-close'});
 put('v9-class-pair-beat',4,'incident-class','학생','이 글자 제가 알아요! 여기에 따라 써 보세요. 저도 아저씨 이름을 배우고 싶어요.',{next:'y4-close'});
 put('v9-class-sheet-beat',4,'incident-class','민우','이 종이에 글자를 적었어요. 다음에 오시면 제가 같이 읽어 드릴게요. 오늘 혼자 다 알아야 하는 것은 아니에요.',{next:'y4-close'});
 // 1927 archive: three previous incidents return in a compact conversation.
 // One final decision sets a concrete stewardship agreement before the
 // existing archive consent/privacy choice, not a generic morality score.
 join(['v7-cb-talk','v7-cb-home','v7-cb-compare'],'v9-reunion');
 put('v9-reunion',5,'incident-reunion','','기록방 탁자에 빈 의자가 하나 남아 있었다. 민우와 수연이 오래된 봉투, 종이와 장부를 들고 찾아왔다.',{event:'오래된 약속의 무게',next:'v9-reunion-gate'});
 gate('v9-reunion-gate',5,'incident-reunion',[[{flagsAll:['v9-minu-lead','v9-class-pair']},'v9-reunion-mentor'],[{flag:'v9-class-sheet'},'v9-reunion-sheet'],[{flag:'v9-minu-ledger'},'v9-reunion-ledger']],'v9-reunion-chair');
 put('v9-reunion-mentor',5,'incident-reunion','민우','제가 처음 손님을 소개했던 날, 그리고 아이와 어른이 서로 글을 가르쳤던 날이 기억나요. 이제 저도 누군가의 선생이 되려고 합니다.',{echo:'1904년과 1922년 · 배울 사람에게 가르칠 기회를 맡긴 일',next:'v9-reunion-letter-gate'});
 put('v9-reunion-sheet',5,'incident-reunion','민우','그 어른께 써 드린 종이가 아직 있어요. 혼자 읽지 못했던 글자를 다시 같이 읽던 날까지 남기고 싶네요.',{echo:'1922년 · 글자를 적은 종이를 건넨 결정',next:'v9-reunion-letter-gate'});
 put('v9-reunion-ledger',5,'incident-reunion','민우','장부를 처음 확인했던 날에는 제 말이 늦게 전해졌지요. 이번 기록에는 제가 직접 기억하는 말을 적을 수 있으면 좋겠어요.',{echo:'1904년 · 장부의 글을 확인한 결정',next:'v9-reunion-letter-gate'});
 put('v9-reunion-chair',5,'incident-reunion','민우','기록방에서 이제 그 의자에 앉을 분은 없겠지요. 그래도 그분에게 배운 이야기를 다음 사람에게 전할 수 있겠지요?',{echo:'교육과 기록을 이어 온 지난 시절',next:'v9-reunion-letter-gate'});
 gate('v9-reunion-letter-gate',5,'incident-reunion',[[{flag:'v9-letter-copy'},'v9-reunion-copy'],[{flag:'v9-letter-visit'},'v9-reunion-visit']],'v9-reunion-wait');
 put('v9-reunion-copy',5,'incident-reunion','수연','그때 확인한 안내문만 나눴던 기억이 나요. 이번에도 정확한 내용을 남기되, 각자의 기억이 다를 수 있다는 걸 잊지 말아요.',{echo:'1914년 · 확인된 안내문을 나눈 일',next:'v9-reunion-narae'});
 put('v9-reunion-visit',5,'incident-reunion','수연','그때 다시 만나 사정을 듣기로 했잖아요. 이번에는 기록 속 사람에게서 직접 동의를 구할 시간을 더 마련해요.',{echo:'1914년 · 답을 받지 못한 사람을 다시 만나기로 한 약속',next:'v9-reunion-narae'});
 put('v9-reunion-wait',5,'incident-reunion','수연','돌아온 편지의 날짜에 빈칸을 남겼던 일이 생각나요. 오래된 기억도 모르는 부분을 억지로 채우지 않았으면 해요.',{echo:'1914년 · 확인되지 않은 날짜를 비워 둔 일',next:'v9-reunion-narae'});
 put('v9-reunion-narae',5,'incident-reunion','나래','그동안 우리가 맡은 일이 참 많았지. 오늘부터는 한 사람에게 모든 책임이 쏠리지 않았으면 좋겠어. 하지만 원본을 자꾸 옮기는 것도 걱정돼.',{next:'v9-reunion-choice'});
 decision('v9-reunion-choice',5,'incident-reunion','v6-d-archive-1','기록을 돌보는 약속, 앞으로 누구에게 어떤 책임을 맡길까?',[
  opt('v9-reunion-agree','오늘은 정리 방식만 합의하고, 책임은 모두가 다음 모임까지 생각해 본다.','v9-reunion-agree-beat',{},m('나래','neutral','나래는 책임을 가볍게 결정하지 않고 다음에 함께 정하기로 약속합니다.')),
  opt('v9-reunion-share','각자 자신의 기록을 맡고, 서로의 이야기는 동의를 얻어 함께 대조한다.','v9-reunion-share-beat',{trust:2,record:-1,light:2},m('나래','warm','나래는 부담을 나누고 각자의 기억을 존중한 약속을 기억합니다.'),[m('수연','neutral','수연은 서로의 기록을 대조할 시간을 따로 정하기로 합니다.')]),
  opt('v9-reunion-keeper','원본을 한곳에 맡기고, 나머지 사람들에게 확인한 목록을 나눠 서로 점검한다.','v9-reunion-keeper-beat',{record:2,trust:-1,light:1},m('수연','warm','수연은 기록의 위치와 확인 책임을 명확하게 정한 것을 기억합니다.'),[m('나래','wary','나래는 기록을 맡은 사람에게 부담이 돌아갈까 걱정합니다.')])
 ]);
 put('v9-reunion-agree-beat',5,'incident-reunion','한결','그러자. 오늘 다 정하지 못하더라도, 다음에 다시 만나서 각자의 사정을 듣고 결정하자.',{next:'v6-d-archive-1'});
 put('v9-reunion-share-beat',5,'incident-reunion','나래','그래. 네 몫을 우리에게 맡겨도 된다는 말이 고맙다. 이제 각자의 기억을 함부로 하나로 합치지는 말자.',{next:'v6-d-archive-1'});
 put('v9-reunion-keeper-beat',5,'incident-reunion','수연','누가 무엇을 맡았는지 분명하게 적겠어요. 그리고 책임을 맡은 분도 혼자가 되지 않게 정기적으로 찾아뵈어요.',{next:'v6-d-archive-1'});
 return ep;
}
