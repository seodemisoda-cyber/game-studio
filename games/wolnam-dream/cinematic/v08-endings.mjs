// Four additional epilogues, all fictional personal outcomes after the same
// documented liberation. Prior decisions, historical facts and four original
// endpoints remain compatible. Distinct values, rather than moral ranks,
// distinguish the alternative futures.
export function expandEndings(ep){
 const n=ep.nodes;
 const finale=(key,shot,meta,beats,finalLine)=>{
  const root='v8-end-'+key,ids=beats.map((_,i)=>root+'-'+(i+1));
  beats.forEach(([speaker,line],i)=>{n[ids[i]]={chapter:5,shot,speaker,line,dramatized:true,...(i===0?{location:'1945년 광복 이후 · 창작 후일담'}:{}),next:ids[i+1]||root}});
  n[root]={chapter:5,shot,speaker:'한결',line:finalLine,dramatized:true,end:{...meta}};
  return ids[0];
 };
 const classroom=finale('classroom','ending-classroom',{
  tier:'특별 엔딩',title:'배움의 등불',hint:'배움을 누군가와 나누었던 시간은 새로운 세대에 이어집니다.',
  summary:'광복을 맞은 한결은 배움터에서 다시 아이들을 만납니다. 글을 배우고 싶었던 민우의 첫 방문, 청년회를 열었던 이상재의 꿈, 서로에게 책을 읽어 주던 사람들의 기억이 한결의 작은 교실로 이어집니다.',
  epilogue:'이 교실과 구체적 대화는 창작입니다. 이상재의 청년 교육 활동은 실제 역사이며 광복은 플레이 결과와 무관합니다.'
 },[
  ['','광복 이후, 한결은 오래 쓰지 못했던 수첩을 아이들이 모이는 작은 배움터에 가져왔다.'],
  ['학생','선생님, 여기 적힌 글자들은 누구 이야기예요?'],
  ['한결','아주 오래전, 글을 배우고 싶어 찾아왔던 청년과 서로 다른 이야기를 듣던 사람들의 기록이란다. 이상재 선생님이 우리에게 열어 주신 배움의 자리였지.'],
  ['학생','저도 읽어 볼래요. 읽을 줄 모르는 친구에게도 알려 줄게요.'],
  ['한결','그래. 오늘 네가 생각한 말을 먼저 들려주렴. 정답부터 찾지 않아도 된단다.']
 ],'수첩을 처음 펼쳤던 날부터 이어진 배움은 이제 다른 손으로 넘어갔다.');
 const archive=finale('archive','ending-archives',{
  tier:'특별 엔딩',title:'잊히지 않는 기록',hint:'정확하게 남긴 말과 보호하고 싶었던 이름을 생각해 보세요.',
  summary:'한결과 나래는 확인된 이야기와 이름을 공개하지 않기로 했던 기록을 분리해 보존합니다. 이제 다음 세대는 사라질 뻔한 사람들의 목소리를 안전하게 다시 만날 수 있습니다. 한결이 모든 사람과 가까워지지는 못했지만 지킨 기록은 남습니다.',
  epilogue:'기록 보관 장면은 창작입니다. 실제 사료의 존재, 발간·기증 또는 역사적 사건을 새로 주장하지 않습니다.'
 },[
  ['','오랜 시간이 흐른 뒤, 기록방 문틈으로 새 시대의 빛이 들어왔다. 두 사람은 낡은 종이와 수첩을 펼쳤다.'],
  ['나래','어떤 분들은 이름을 드러내지 말아 달라고 했지. 약속을 어기지 않으면서도 그분들의 이야기를 전할 수 있을까?'],
  ['한결','이름 없이 나누기로 한 기록은 따로 정리하자. 원본을 살펴야 할 때를 위해 무엇을 확인했고 무엇이 불확실한지도 표시해 두고.'],
  ['나래','그래. 우리가 다 알 수 없는 사람들의 삶도 있었을 거야. 빈칸도 함부로 채우지 말자.'],
  ['한결','선생님이 우리에게 들려주셨던 뜻을 기억하며, 다음 사람에게 읽고 확인할 자리를 남겨 두자.']
 ],'남겨진 종이마다 누군가의 삶이 있었음을 기억한다.');
 const repair=finale('reconcile','ending-reconcile',{
  tier:'특별 엔딩',title:'돌아온 약속',hint:'멀어진 마음을 다시 살피고, 약속을 이어 오는 일도 하나의 길입니다.',
  summary:'첫날의 어긋남은 사라지지 않았지만 한결과 나래는 이후 서로의 마음을 다시 듣고 기록을 지켜 왔습니다. 광복 이후 한결은 나래와 나란히 앉아 예전과 다른 방식으로 수첩의 마지막 장을 함께 씁니다.',
  epilogue:'한결과 나래의 화해, 기록방에서의 후일담은 창작입니다. 결과는 두 인물의 관계를 보여 주며 광복의 역사적 결과는 바뀌지 않습니다.'
 },[
  ['','새날을 맞은 거리에서 돌아온 한결과 나래는 처음 함께 열었던 수첩을 다시 펼쳤다.'],
  ['나래','그날 우리가 각자 다른 마음으로 걱정했던 것도 기억나. 처음부터 모든 말을 잘 알아들었던 건 아니었지.'],
  ['한결','그래. 미안하다는 한마디만으로 모든 게 달라지지는 않았어. 하지만 이후에 네 이야기를 다시 들을 때마다 조금씩 알게 됐지.'],
  ['나래','우리가 다르게 생각했던 순간도 이 수첩 안에 남겨 두자. 다시 함께 쓰기로 한 약속도.'],
  ['한결','좋아. 이번에는 어느 한 사람의 말도 지우지 않고 끝까지 적자.']
 ],'서로의 마음을 알아가는 이야기는 이 마지막 장에서 끝나지 않았다.');
 const paths=finale('different','ending-paths',{
  tier:'특별 엔딩',title:'각자의 길, 같은 뜻',hint:'모두가 같은 의견을 갖지 않아도 함께 지킬 뜻이 있을 수 있습니다.',
  summary:'같은 방법에 동의하지 않았던 모임 사람들은 각자의 배움터와 기록 활동을 이어 갑니다. 광복 이후 한결은 책과 수첩을 여러 사람과 나누며, 하나의 모임을 유지하는 것만이 연대의 방법은 아님을 깨닫습니다.',
  epilogue:'광복 이후 인물들의 책 나눔과 작별은 창작입니다. 실제 독립운동의 단체나 역사 결과가 선택에 따라 달라진다는 뜻이 아닙니다.'
 },[
  ['','광복의 소식이 찾아온 뒤, 오랫동안 다른 곳에서 활동하던 사람들이 다시 만났다. 손마다 책과 수첩이 들려 있었다.'],
  ['민우','우리 모두 같은 길을 걸은 건 아니지만 여태 다른 곳에서 배울 자리를 지켰어요.'],
  ['수연','처음에는 같이 움직이지 못해 아쉬웠지요. 그래도 서로 소식을 끊지 않은 덕에 오늘 이렇게 만났네요.'],
  ['한결','같은 방식으로만 생각해야 하는 건 아니었어. 서로 지켜 온 것을 이제 나누면 되겠지.'],
  ['나래','그러면 각자의 이야기를 다음 세대에게 전하고, 다시 만날 날도 정하자.']
 ],'각기 다른 골목으로 향하는 걸음은 다른 길에서 만날 약속이 되었다.');
 // Specialized paths are authored from several earlier decisions plus
 // accumulated bonds / stats. They do not invalidate any old ending.
 n['y5-ending-gate'].branch=[
  {if:{flagsAll:['v7-repair-talk','y5-inherited'],flagsAny:['pages','concealed'],trustGte:5,bondGte:{person:'나래',value:2}},next:repair},
  {if:{flagsAll:['y4-verified','y5-repaired'],flagsAny:['reserve','v7-repair-compare','y4-excluded'],trustGte:2,recordGte:26,bondGte:{person:'나래',value:-1}},next:archive},
  {if:{flagsAll:['ym-welcome','ym-reconnect','y4-shared','y5-inherited'],trustGte:6,recordGte:14,bondGte:{person:'민우',value:2}},next:classroom},
  {if:{flag:'y5-divided',flagsAny:['y3-consulted','y4-shared','y4-lesson'],trustGte:5,recordGte:15,bondGte:{person:'수연',value:0}},next:paths},
  ...n['y5-ending-gate'].branch
 ];
 // Gallery metadata deliberately does not expose locked titles or art.
 n['y5-end-hope'].end.hint='오랜 시간 사람들의 마음과 기록을 함께 이어 온 여정.';
 n['y5-end-middle'].end.hint='남겨진 역사와 선생님의 뜻을 기억하는 여정.';
 n['y5-end-dark'].end.hint='기록은 남아 있지만 그 사이 관계를 돌아보게 되는 여정.';
 n['y5-end-very-dark'].end.hint='서로의 목소리를 잇지 못한 빈자리를 마주하는 여정.';
 ep.endings=['y5-end-hope','v8-end-classroom','v8-end-archive','v8-end-reconcile','v8-end-different','y5-end-middle','y5-end-dark','y5-end-very-dark'];
 return ep;
}
