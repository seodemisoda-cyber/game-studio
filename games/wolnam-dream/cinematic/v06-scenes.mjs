// New authored dramatizations for v0.6. Keep the v0.5 exact campaign and
// earlier test fixtures reproducible; inserted beats contain no state deltas.
export function expandScenes(ep){
 const n=ep.nodes;
 const insert=(after,prefix,shot,lines)=>{
  const next=n[after].next,chapter=n[after].chapter;
  n[after].next=prefix+'-1';
  lines.forEach(([speaker,line,fact],i)=>{
   const id=prefix+'-'+(i+1);
   if(n[id])throw Error('Duplicate inserted scene '+id);
   n[id]={shot,speaker,line,chapter,next:i+1===lines.length?next:prefix+'-'+(i+2),v06Added:true,...(fact?{fact}:{}),dramatized:true};
  });
 };
 ep.facts['prison-reading']={title:'옥중에서 접한 배움',text:'이상재는 1902년 구금되어 감옥에서 기독교를 접하고 1904년 석방되었다. 출옥 뒤 청년회 교육 활동에 참여했다. 책을 나누는 구체적 장면과 한결의 방문은 창작이다.',source:'https://e-gonghun.mpva.go.kr/user/IndepCrusaderDetail.do?goTocode=20003&mngNo=4623',v06Added:true};
 ep.facts['lee-young-spirit']={title:'청년들과 함께한 월남',text:'나이가 들어서도 스스로를 청년이라 부르고 젊은이들과 허물없이 어울렸다는 이상재의 일화가 전해진다. 이 게임은 그 취지를 바탕으로 1922년 배움터에서의 만남을 상상했다. 대사는 실제 인용이 아니다.',source:'https://www.i815.or.kr/upload/kr/magazine/magazine/14/post-137.html',v06Added:true};
 ep.facts['lee-singan-illness']={title:'병석에서도 받아들인 책임',text:'1927년 신간회가 창립되었을 때 이상재는 고령으로 병석에 있었으나 초대 회장 직임을 받아들였다. 3월 29일 세상을 떠났다. 한결과의 개인적인 만남은 창작이다.',source:'https://e-gonghun.mpva.go.kr/user/IndepCrusaderDetail.do?goTocode=20003&mngNo=4623',v06Added:true};
 insert('ym-release','v6-book','mentor-book',[
  ['한결','선생님, 그곳에 계실 때도 책을 읽으실 수 있었나요?'],
  ['이상재','옥에서도 책은 읽을 수 있었네. 그곳에서 기독교를 접했고, 사람을 대하는 마음도 다시 생각하게 되었지.','prison-reading'],
  ['한결','그렇게 힘든 시간을 보내셨는데, 다시 사람들을 만나러 오신 거군요.'],
  ['이상재','그렇지. 자네는 요즘 누구에게 배울 자리를 열어 주었나?'],
  ['한결','저도 아직 잘 모릅니다. 하지만 글을 모르는 분의 이름부터 받아 적을 수 있어요.'],
  ['나래','그럼 선생님과 함께 첫 모임의 장부를 펴 보자.'],
  ['이상재','좋네. 하나씩 천천히, 이름부터 함께 써 보세.'],
 ]);
 insert('y3-lee-welcome','v6-hall','mentor-hall',[
  ['한결','선생님, 회관에 빈 의자가 많아졌어요. 전에 함께하던 분들은 어디로 가셨나요?'],
  ['이상재','일제의 압력 때문에 여러 일꾼이 이곳을 떠나야 했네. 청년회도 쉬운 형편은 아니지.'],
  ['나래','이대로 모임의 문이 닫히는 건 아니겠지요?'],
  ['이상재','그럴수록 서로의 자리를 지켜야 하지 않겠나. 이곳은 한 사람만의 것이 아니야.'],
  ['한결','제가 도울게요. 오기로 한 분들의 이름을 살피고 그분들의 사정을 들을게요.'],
  ['이상재','좋아. 서둘러 결론 내리기보다 먼저 이야기를 들어 보게.'],
 ]);
 // Source correction: concurrent demonstrations around the country; avoid
 // forecasting liberation in a character's 1919 dialogue.
 ep.facts.march1919.text='1919년 3월 1일 한국인들은 일제의 식민 지배에 맞서 독립을 선언했다. 서울 등 여러 지역에서 일어난 만세운동은 전국으로 확산했다.';
 ep.facts.march1919.source='https://contents.history.go.kr/mobile/ta/view.do?levelId=ta_h31_0070_0020_0020';
 const local=n['y4-quiz'].choice.options.find(o=>o.id==='local');
 local.legacyFeedback=local.feedback;local.legacyMemoryText=local.memory.text;
 local.feedback=local.memory.text='여러 지역에서 시작한 만세운동은 전국으로 확산했습니다.';
 n['y4-quiz-wrong'].line='우리 함께 확인해요. 3·1운동은 독립을 요구한 전국적인 운동이었고, 그날 바로 독립을 이루지는 못했어요.';
 n['y4-school'].line='3년 뒤, 1922년 말 무렵. 청년들의 배움은 이제 더 많은 사람을 향해 나아가고 있었다.';
 ep.facts.education1922.title='1922~1923년, 민립대학 설립 운동';
 ep.facts.education1922.text='1922년 11월 이상재를 대표로 조선민립대학기성준비회가 결성되었다. 1923년 3월 기성회가 발족했고 4월 이상재가 중앙집행위원장에 선출되었다. 우리 힘으로 대학을 세우려는 운동이었다.';
 ep.facts.education1922.source='https://contents.history.go.kr/mobile/nh/view.do?levelId=nh_051_0020_0030_0020';
 n['y4-education-news'].line='이상재 선생님께서 우리 힘으로 대학을 세울 준비 모임을 이끄신대요.';
 n['y4-class-call'].line='선생님이 베이징에서 열린 세계학생기독교청년연맹대회에도 다녀오셨다고 들었어요. 배움에는 국경도 없구나 싶어요.';
 insert('y4-class-call','v6-class','mentor-class',[
  ['', '한결은 배움터 마당을 걸어 작은 교실로 향했다. 선생님과 아이들이 기다리고 있다.'],
  ['한결','선생님, 오늘 청년 모임인데 선생님께서도 앞자리에 앉으셨네요!'],
  ['이상재','허허, 오늘은 청년이 한 명 더 온 셈이구먼.','lee-young-spirit'],
  ['민우','선생님도 저희와 같이 책을 읽으시겠어요?'],
  ['이상재','자네들이 무엇을 생각하는지 듣는 일도 내게는 배움이라네.'],
  ['한결','그럼 제가 이 책을 한 권씩 돌아가며 읽겠습니다. 처음 배운 친구도 함께요.'],
  ['이상재','그래, 자네가 바로 가르치는 사람이 되었군. 나도 먼저 잘 듣겠네.'],
  ['나래','그런데 한결아, 오늘은 책의 수가 모자라. 우리가 어떻게 나누면 좋을까?']
 ]);
 n['v6-class-1'].shot='y4-class';
 n['v6-class-1'].travel={route:'school',objective:'배움터 마당을 지나 선생님과 아이들이 기다리는 교실로 가세요.'};
 // The historic chairman accepted the role while ailing; do not stage him
 // as physically attending the founding assembly. A private visit is fiction.
 n['y5-lee'].shot='mentor-last';
 n['y5-lee'].line='생각이 같아야만 함께할 수 있는 것은 아니네. 서로의 말을 듣고 독립이라는 공통의 뜻부터 생각해 보세.';
 n['y5-lee'].dramatized=true;
 insert('y5-press','v6-visit','mentor-last',[
  ['', '신간회 창립을 앞둔 그해, 한결은 노환으로 쉬고 계신 선생님을 찾아뵈었다. 이 개인적 만남은 역사에 바탕을 둔 창작이다.'],
  ['한결','선생님, 서로 다른 생각을 가진 사람들이 독립이라는 뜻으로 힘을 모으려 합니다. 회장으로 모시고 싶다고 합니다.'],
  ['이상재','몸은 예전 같지 않지만, 그 책임을 외면할 수는 없겠군.','lee-singan-illness'],
  ['한결','제가 하는 기록과 작은 모임이 도움이 될 수 있을까요?'],
  ['이상재','자네가 바로 그 일을 오래 해 오지 않았나. 서로 다른 말을 들을 자리를 마련하게.'],
 ]);
 insert('y5-letter','v6-archive','mentor-archive',[
  ['', '한결은 나래와 함께 오래된 기록을 정리할 작은 기록방으로 향했다.'],
  ['한결','이 수첩에는 선생님과 처음 책을 펼친 날부터, 서로의 이름을 적어 온 순간들이 남아 있어.'],
  ['나래','한 사람의 이야기만 남지 않도록 모두의 기록을 찾아 보자.'],
 ]);
 for(const id of ['y5-legacy','y5-letter','y5-archive','y5-inherit','y5-repair','y5-closed','y5-years'])n[id].shot='mentor-archive';
 n['v6-archive-1'].travel={route:'archive',objective:'기록방으로 이동해 오래된 수첩과 주변 이야기를 살펴보세요.'};
 // Maintain curriculum framing on the revised source, without pretending
 // that any private fictional meeting is a documented quotation.
 return ep;
}
