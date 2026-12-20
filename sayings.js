'use strict';
// 한마디: a click on the hero, a speaking NPC or one of four 장수 gives one line that fits the moment.
// The lines come from the 3D 대사표 (ArtSource/Audio_D46/_기획/대사표.csv) and the click tables of its 대본,
// kept only where they fit this game: no 암행 · 용포 · 밤 · 퀘스트있음 lines, nothing that makes the hero a king, and only
// what fits the speaker's 2D 신분 and 직무. A line reworded on the way carries its 원문 in a comment beside it.
// Situations, first match first: 비 (the month's sky) and 장날 (the 고을's own 5일장 day), both in the nine 고을 only,
// 인심 낮음 · 높음 (the last 장's 만족 in this 고을, else the realm's 인심), the season, then 기본. An NPC standing where no
// 5일장 is held and no weather shows (경복궁, 한양, 한강 나루) has no 장날 or 비 lines. Clicking the same speaker again
// walks on through the situations that hold and then through the lines within each.
// The pick is a pure function of the speaker and the context: the same state gives the same line. Nothing here
// draws a random number (other checks rely on the game's random sequence) or writes the save; the click count per
// speaker lives in memory only and is forgotten when a game begins, loads or returns to the title.
const sayings=(()=>{
 const book={
  // 주인공 (대사표 ihyeon … yeonhwi and 대본 01_주인공 클릭 독백).
  ihyeon:{ // 왕세손
   기본:['글공부보다 무거운 게 오늘 쌀값이로군.','먼저 듣고 나서 정해도 늦지 않다.','내가 입을 열면 저 말이 끊기겠지.','한 집 더 들르자. 해는 아직 길다.'], // 원문: 옥새보다 무거운 게 오늘 쌀값이로군.
   장날:['장에선 궐 체면이 한 푼도 안 통하는군.','오늘 쌀 한 되에 며칠 품이 드는가.'], // 원문: 장에선 어명이 한 푼도 안 통하는군.
   비:['비 새는 집부터 세자. 내 소매야 마르겠지.','내 우산을 들 사람이 더 젖는구나.'],
   낮음:['밥 짓는 연기가 가늘다. 마음에 걸리는구나.','사람이 줄었는데 줄은 더 길어졌다.'],
   높음:['저 웃음이면 오늘 글공부는 짧아도 되겠다.','들판에서 일손 놓고 웃을 틈이 생겼군.'], // 원문: 저 웃음이면 오늘 조회는 짧아도 되겠다.
   봄:['싹이 트면 빈터부터 다시 둘러보자.','모판 곁에 작은 신발도 한 켤레 있군.'],
   여름:['부채질을 멈추니 매미가 들리는구나.','우물 곁 그늘이 한 사람 몫 모자라네.'],
   가을:['벼 이삭이 나보다 먼저 고개를 숙이는군.','이삭 주울 사람들 몫도 남겨 뒀구나.'],
   겨울:['내 화로 한 점에 몇 집이 따뜻할까.','아침에 본 저 발이 아직도 맨발이다.']
  },
  seowol:{ // 관상감 서생
   기본:['말 끝에 삼킨 한마디가 더 궁금하구나.','가까이 가야 비로소 또렷해지는구나.','저 둘, 눈이 마주치니 값을 바꾸네.','저렇게 고운 말로도 거절을 하는구나.'],
   장날:['값을 세 번 물으니 속내가 한 번 들리네.','값을 깎아 준 건 내 뒤의 아이였네.'],
   비:['기와 끝 빗방울이 내 셈보다 빠르구나.','비가 오니 둘이 한 처마로 드는군.'],
   낮음:['문 닫는 소리가 어찌 이리 이른가.','다들 괜찮다는 대답만 너무 빨라.'],
   높음:['웃느라 값도 깎지 않다니 좋은 날이네.','저 웃음은 내가 와도 끊기질 않네.'],
   봄:['버들잎만큼 가벼운 세상이면 좋으련만.','꽃구경 핑계로 누굴 기다릴까.'],
   여름:['그늘 한 자락도 나눠 앉으니 넓구나.','부채 뒤에서는 입이 참 바쁘네.'],
   가을:['기러기가 줄을 잘 서니 관리들이 배울 만해.','저 감 한 알은 누구 주려고 남겼을까.'],
   겨울:['얼음 아래 물소리는 여전히 바쁘구나.','눈길엔 뒷문 손님이 더 많았구나.']
  },
  yugyeom:{ // 보부상
   기본:['길이 둘이로군. 냄새 좋은 쪽부터 가세!','한 걸음 더 가면 또 무슨 일이 반길까?','어허, 이 코가 또 주막길을 골랐네!','내기라면 구경만 하기가 더 어렵지!'],
   장날:['내 목청도 엿장수 앞에선 새 소리로군.','흥정은 졌고 덤으로 노래를 배웠지!'],
   비:['물웅덩이가 먼저 나를 알아보는구나!','장화 한 짝이 논에 눌러앉았구먼!'],
   낮음:['아이들 뛰는 소리가 뜸하니 흥이 안 나는군.','내 발소리만 이렇게 컸던가.'],
   높음:['저 어깨춤 좀 보게. 발이 절로 나가네!','한 곡 더 하라면 못 이길 척 해 볼까!'],
   봄:['꽃길은 좋은데 코가 먼저 봄을 아는구나!','고개 하나면 봄이라더니 셋이구먼!'],
   여름:['땀 닦을 새도 없이 냉국이 동났구먼.','등에 진 수박을 여기서 갈라 볼까!'],
   가을:['햇밤 한 톨이면 산길도 거뜬하지.','저 볏단 좀 보게, 나보다 어깨가 넓어!'],
   겨울:['입김이 앞장서니 길동무는 생겼구나.','언덕을 내려오니 엉덩이가 먼저 왔네!']
  },
  dahong:{ // 소리꾼
   기본:['한 푼 두 푼 모았더니 떡 한 접시로구나!','웃음 한 번에 마음 한 칸이 비었네!','처음 본 사이에 벌써 언니가 생겼네!','둘이 먹으면 반쪽도 한입이 커지지.'],
   장날:['덤을 더 얹다간 내가 장사를 해야겠어!','깎은 두 푼을 덤 사느라 다 썼네!'],
   비:['치맛자락에 물방울이 수를 놓았네.','저 처마 밑에 한 명쯤 더 끼겠는데!'],
   낮음:['웃길 말은 많은데 다들 배가 고픈가 봐.','웃기려던 말이 입 안에서 다 식었어.'],
   높음:['웃음도 장에 내놓으면 오늘은 풍년이야!','어느 집 잔치길래 내 떡까지 있대!'],
   봄:['꽃잎 한 장에 봄떡 한 점, 셈이 맞네!','꽃 한 송이에 머리 땋을 핑계가 셋!'],
   여름:['수박 한 쪽으로 더위를 둘로 가르자!','부채 하나로 셋이 붙어 더 덥잖아!'],
   가을:['감이 익으니 담 너머 인사도 달아졌네.','손 벌린 김에 홍시도 하나 받을까!'],
   겨울:['군밤이 뜨거워서 절로 춤이 나는구나!','호호 불어 주다가 한입 다 먹겠네!']
  },
  jiun:{ // 선비
   기본:['책에 없는 한 줄을 들으러 나왔지.','모르는 걸 하나 더 알았으니 보람은 있네.','이 동네에선 저 다릴 뭐라 부를까?','먹을 갈다 보니 물을 시간도 갔구나.'],
   장날:['흥정 소릴 받아 적으니 운율이 딱 맞는군.','장꾼들 셈법은 적는 손이 못 따르네.'],
   비:['빗줄기가 책에 먼저 금을 그어 버렸어.','번진 먹 덕에 못 쓴 시가 살았구나.'],
   낮음:['빈 밥상은 어느 글자로도 채울 수 없구나.','흉년 두 글자에 이 많은 얼굴이 들었나.'],
   높음:['아이들이 지은 노래가 내 시보다 낫구나.','오늘은 저 아이 노래를 베껴 가야지.'],
   봄:['꽃잎을 끼워 두니 책에도 봄이 드는군.','책갈피마다 작년 봄이 남았구나.'],
   여름:['매미 한 마리가 서당을 다 이기는구나.','매미한테 글 읽는 소리로 졌네.'],
   가을:['낙엽에 시를 썼더니 바람이 가져가네.','알밤 떨어질 때마다 한 구절씩 잊네.'],
   겨울:['손이 곱으니 오늘 글씨는 유독 둥글군.','손이 곱으니 긴 말도 짧아지는군.']
  },
  yeonhwi:{ // 의녀. The 3D lines spoke of loads and carts; those now speak of herbs and medicine.
   기본:['매듭 하나도 당길 곳을 알아야 풀리지.','서두를수록 매듭이 더 꽉 조여지는 법이지.','약은 다 달였는데 약사발이 왜 그대로 있지?','또 내가 앞질렀군. 좀 기다리자.'], // 원문: 짐은 다 내렸는데 수레가 왜 서 있지?
   장날:['긴 줄 끝에 서 보니 장사의 맥이 보인다.','약값 흥정에도 품이 드는 법이지.'], // 원문: 빈 지게가 돌아갈 때도 품이 들지.
   비:['우산을 기울여야 옆 사람 얼굴이 보이지.','젖은 약초부터 안으로 들여야겠어.'], // 원문: 젖은 짐부터 안으로 들여야겠어.
   낮음:['저울보다 사람들 어깨가 더 기울었구나.','가장 늦게 약을 받는 집부터 가 보자.'], // 원문: 가장 늦게 배급받는 집부터 가 보자.
   높음:['이 고을엔 웃음 빚을 좀 져도 좋겠어.','내 손이 비어도 일이 돌아가는군.'],
   봄:['새순이 돌 틈도 가르니 끈기가 대단해.','눈 녹은 자리에 냉이가 먼저 올라왔군.'], // 원문: 눈 녹은 자리에 수레바퀴가 빠졌군.
   여름:['시원한 마루를 한 뼘씩 나눠 앉으면 되겠네.','그늘이 옮겨 갔으니 자리도 옮기자.'],
   가을:['곳간 문턱에 낟알이 반짝이는구나.','약초를 미리 말려 두면 겨우내 덜 바쁘지.'], // 원문: 빈 섬을 접어 두면 내일 덜 바쁘지.
   겨울:['눈 위엔 작은 발자국도 또렷이 남지.','눈 치울 길은 우물까지가 먼저다.']
  },
  // 장수 (대사표 npc_yi_sun_sin · npc_kwon_yul · npc_jang_bogo · P093). 실존 인물: plain and earnest only.
  yi:{
   기본:['물길을 살피고 사람들의 안부를 묻습니다.','함께한 이들의 이름을 오래 기억합니다.'],
   장날:['장을 다녀온 이에게 민가의 소식을 묻습니다.'],
   비:['빗소리 속에서도 오늘 일을 일기장에 적습니다.'], // 원문: 빗줄기 너머로 일기장이 희미하게 보입니다.
   낮음:['고향을 걱정하는 이들이 많아졌습니다.'],
   높음:['저마다 서로의 안부를 챙기니 든든합니다.'],
   봄:['꽃 핀 날을 일기장에 적어 둡니다.'], // 원문: 일기장은 그대로인데 벌써 꽃이 피었군요.
   여름:['일기장 곁으로 시원한 바람이 한 줄기 듭니다.'], // 원문: 일기장 곁으로 시원한 바람이 한 줄기 드네요.
   가을:['들판이 금빛으로 물든 날도 일기장에 남깁니다.'], // 원문: 일기장은 그대로인데 들판은 벌써 금빛이군요.
   겨울:['한겨울엔 일기장 곁에 화로 하나가 아쉽지요.']
  },
  kwon:{
   기본:['어려울수록 서로 기대는 마음이 귀합니다.','먼 길을 지탱한 손길부터 기억합시다.'],
   장날:['장에 나선 이웃의 안부도 챙겨야지요.'],
   비:['빗소리에 서찰 이야기가 자꾸 끊기네요.'],
   낮음:['서로를 돌볼 여력조차 부족해 보입니다.'],
   높음:['힘을 모으는 마음이 참으로 귀합니다.'],
   봄:['꽃잎 한 장이 서찰 곁에 내려앉았네요.'],
   여름:['더위에 서찰을 보다가도 부채를 찾게 됩니다.'], // 원문: 더위에 서찰을 보다가도 부채를 찾게 돼요.
   가을:['서찰 곁에 단풍 한 잎 날아들었군요.'],
   겨울:['서찰 곁에서 입김을 몇 번이나 불었지요.']
  },
  jang:{
   기본:['뱃길이 열리면 사람 사이도 가까워집니다.','파도를 건넌 물건엔 이야기가 담겨 있습니다.'],
   장날:['장터에 내놓을 물건이 바다를 건넜습니다.'],
   비:['항로도 위로 빗방울이 춤을 춥니다.'],
   낮음:['항구의 적막이 뱃사람의 근심을 말합니다.'],
   높음:['항구에 모인 이들의 인사가 반갑습니다.'],
   봄:['봄바람에 항로도 위 물길이 한결 또렷하네요.'], // 원문: 봄바람에 항로도를 살피던 눈도 풀리네요.
   여름:['소나기 한 줄기면 항로도 근처도 시원하겠지요.'],
   가을:['가을볕에 항로도가 제 빛을 찾았네요.'],
   겨울:['항로도를 살피다 보니 손끝이 다 시리네요.']
  },
  jong:{
   기본:['먼 항해일수록 돌아올 길을 헤아립니다.','바람이 바뀌면 물길도 다시 살펴야지요.','소식 기다리는 가족들 마음을 헤아립니다.'],
   비:['비구름 너머의 배들도 무탈하기 바랍니다.']
  },
  // NPC. Names from the 3D cast where the figure fits the 2D post, each in one place: 조만복 (npc_peddler_manbok) and
  // 강무영 (npc_officer_kang) at 경복궁, 장칠복 (npc_fisherman_jang) at the 한강 나루. The 승정원 도승지 and the 사또 keep
  // their titles and only those lines of the 3D 서경민 (seo_gyeong) and 강이준 (kang_ijun) that fit the post. 소담 · 연화 ·
  // 만석 keep their 2D names and speak the lines of the 3D figure their sprite was cast from (cast.py): 궁녀 견습 P068,
  // 의녀 P059, 이천 쌀 농부 P021.
  manbok:{
   기본:['보따리 펼치면 팔도가 다 나온다오!','내 봇짐엔 없는 게 없소. 여윳돈만 빼고!','내 한 걸음에 한 푼이면 벌써 부자요.'],
   낮음:['외상 장부가 봇짐보다 두꺼워졌소.'],
   높음:['장터 한 바퀴에 봇짐이 홀쭉해졌구려.'],
   봄:['봄볕 아래서 보니 봇짐이 한결 곱군요.'],
   여름:['매미가 봇짐 얘기보다 목청이 큽니다.'],
   가을:['봇짐을 보다가도 기러기 떼에 눈이 갑니다.'],
   겨울:['봇짐 이야기로 긴 겨울밤을 보내곤 합니다.']
  },
  chilbok:{
   기본:['그물을 펴 보니 강바람이 한가득이오.','잡은 고기 얘기엔 늘 한 치씩 더 붙지요.'],
   낮음:['물고기 한 마리 값에도 한숨이 깊네요.'],
   높음:['생선 한 꾸러미씩 들고 웃으며 가네요.'],
   봄:['봄바람에 그물을 살피던 눈도 풀리네요.'],
   여름:['그물 생각도 잊을 만큼 푹푹 찌는군요.'],
   가을:['그물 곁에 단풍 한 잎 날아들었군요.'],
   겨울:['그물 곁에서 입김을 몇 번이나 불었지요.']
  },
  muyeong:{ // 3D 포도청 종사관, here the 수문장: his 수사 lines are gone and the rest keep to the gate.
   기본:['드나드는 발자국이 어지러워도 저마다 갈 곳은 있지요.'], // 원문: 발자국이 어지러워도 갈 곳은 있지요.
   낮음:['작은 다툼도 쉽게 번지는 때입니다.'],
   높음:['잃은 물건이 제 발로 성문까지 돌아오더군요.'], // 원문: 잃은 물건이 제 발로 돌아오더군요.
   봄:['꽃잎 한 장이 성문 빗장 곁에 내려앉았네요.'], // 원문: 꽃잎 한 장이 포도청 패 곁에 내려앉았네요.
   여름:['한여름 볕에 성문 빗장이 달아올랐습니다.'], // 원문: 한여름 볕에 포도청 패가 달아올랐습니다.
   가을:['성문 빗장은 그대로인데 들판은 벌써 금빛이군요.'], // 원문: 포도청 패는 그대로인데 들판은 벌써 금빛이군요.
   겨울:['한겨울엔 성문 곁에 화로 하나가 아쉽지요.'] // 원문: 한겨울엔 포도청 패 곁에 화로 하나가 아쉽지요.
  },
  clerk:{ // 승정원 도승지: petitions, thanks and the brush; the 3D 교정가's lines on cutting characters are not his.
   낮음:['탄원 글씨에 눈물 자국이 번졌습니다.'],
   높음:['감사 인사를 옮겨 적느라 붓이 바쁩니다.'],
   봄:['붓집 곁에도 새봄 향기가 스며듭니다.'],
   여름:['한여름 볕에 붓집이 달아올랐습니다.'],
   가을:['가을볕에 붓집이 제 빛을 찾았네요.'],
   겨울:['붓집을 살피다 보니 손끝이 다 시리네요.']
  },
  governor:{ // 사또: hearing people and keeping their names; the 3D 셈 관원's 산가지 lines are not his.
   기본:['셈은 짧게, 까닭은 길게 듣겠습니다.','숫자 옆에 사람 이름을 함께 적어 둡니다.'],
   높음:['여유 한 푼이 여럿을 웃게 하네요.']
  },
  sodam:{
   기본:['매듭은 익혔는데 푸는 법을 잊었어요.','언니 발소린 멀리서도 안다니까요!','눈 감고도 꿸 수 있어요, 한쪽만요!'], // 원문: 선배님 발소린 멀리서도 안다니까요!
   낮음:['집에서 온 소식이 자꾸 마음에 걸려요.'],
   높음:['동무들이 먼저 제 몫까지 챙겼어요.'],
   봄:['바늘쌈 이야기 사이로 제비 소리가 납니다.'],
   여름:['매미가 바늘쌈 얘기보다 목청이 큽니다.'],
   가을:['바늘쌈 곁에 단풍 한 잎 날아들었군요.'],
   겨울:['바늘쌈은 낮에 보고 저녁엔 불을 쬐렵니다.']
  },
  medic:{
   기본:['급히 오셨지요? 숨부터 고르고 앉으셔요.','차가운 손이라도 잠시 이리 내어 보세요.','본인이 하실 말씀을 먼저 들을게요.'],
   낮음:['진료 차례를 기다리며 품삯을 걱정하시네요.'],
   높음:['다 나은 이가 안부를 물으러 왔어요.'],
   여름:['약상자 곁으로 시원한 바람이 한 줄기 드네요.'],
   가을:['가을볕에 약상자가 제 빛을 찾았네요.']
  },
  manseok:{ // in every one of the nine 고을, so the 5일장 and the rain reach him
   기본:['쌀알 좀 보시오. 햇살을 알알이 품었소.','들판에 허리 굽힌 건 벼만이 아니지요.','이쪽 두 알은 깨졌으니 빼고 보시오.'], // 원문: 이쪽 두 알은 깨졌으니 빼고 보셔.
   장날:['장에 나온 햅쌀이 하얀 산을 이뤘소.'],
   비:['비 오는 날엔 쌀가마 걱정까지 늘지요.'],
   낮음:['쌀 한 되를 얼마나 아껴야 할지 모르겠소.'],
   높음:['쌀 씻는 소리가 집집마다 나는구려.'],
   봄:['쌀가마는 그대로인데 벌써 꽃이 피었군요.'],
   여름:['쌀가마 생각도 잊을 만큼 푹푹 찌는군요.']
  }
 };
 // Field label → speaker. The label is what the name plate shows; the 어부 and 수문장 of other places say nothing.
 const who={'보부상 조만복':'manbok','어부 장칠복':'chilbok','수문장 강무영':'muyeong','승정원 도승지':'clerk',
  '사또':'governor','길잡이 소담':'sodam','의녀 연화':'medic','농부 만석':'manseok'};
 const mix=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0};
 // The situations that hold, in order; only those this speaker has lines for.
 function keys(id,c={}){
  const lines=book[id];if(!lines)return [];
  return [c.rain&&'비',c.market&&'장날',c.mood,c.season,'기본'].filter((k,i,a)=>k&&lines[k]?.length&&a.indexOf(k)===i)
 }
 // c = {day, season, rain, market, mood, n}: n is the how-manyth click on this speaker (0 first).
 function choose(id,c={}){
  const ks=keys(id,c);if(!ks.length)return null;
  const n=Math.max(0,Math.floor(+c.n||0)),key=ks[n%ks.length],list=book[id][key];
  return {key,line:list[(mix(id+'|'+key+'|'+Math.floor(+c.day||0))+Math.floor(n/ks.length))%list.length]}
 }
 const pick=(id,c)=>choose(id,c)?.line||'';
 // 만족 of this 고을's last 장 (4 guests or more) decides alone, a middling one giving no mood; with no such 장 the
 // realm's 인심 of 30 or more reads as 높음. Reads only.
 function mood(){
  const h=state?.villages?.[zone]?.trade?.history?.[0];
  if(h&&h.arrivals>=4){const r=(h.likes||0)/h.arrivals;return r>=.5?'높음':r<.2?'낮음':''}
  return state?.realm?.insim>=30?'높음':''
 }
 // The moment, read without touching the save: a game with no calendar yet stands in 2월 under a clear sky. 비 and
 // 장날 belong to the nine 고을, where the weather shows and each holds its 5일장 on the days its town clock names
 // (almanac.days), counted on the field date.
 function context(){
  const c=state?.calendar,d=state?day():1,n=almanac.at(Number.isFinite(c?.t)?c.t:2*almanac.wave);
  const i=dominion.towns.indexOf(zone),town=i>=0;
  return {day:d,season:n.season,rain:town&&c?.sky?.k===1,market:town&&(d-1)%5===i%5,mood:mood()}
 }
 let heard={},bubbles=[];
 function line(id){const c=context();c.n=heard[id]=(heard[id]??-1)+1;return pick(id,c)}
 // One bubble at a time: the newest line replaces the last, so the hero's and an NPC's never overlap.
 function speak(o,text,self=false){bubbles=[{o,text,self,at:t}]}
 // A speaking NPC's line: a bubble over the head and a line in the chat log. Returns what was said, or null.
 function hear(o){
  const id=who[o?.label];if(!id||!state)return null;
  const s=line(id);speak(o,s);log(o.label+'　“'+s+'”','일반');
  return {name:o.label,line:s}
 }
 // The window the same click opened shows the line too, as the bubble may sit behind it.
 function pin(said,before){
  if(!said)return;
  if(tycoon.editing){tycoon.say(said.name+'　“'+said.line+'”');return}
  const box=document.querySelector('#overlay .panel');
  if(!box||box===before)return;
  box.querySelector('.pad')?.insertAdjacentHTML('afterbegin','<p class="saying">'+(panel==='talk'?'':'<b>'+esc(said.name)+'</b>')+'“'+esc(said.line)+'”</p>')
 }
 // The hero mutters when clicked: the box around the standing sprite, from the head down to the feet, outside the
 // fortress. The caller asks only for a left click that hit nothing while the hero has no target.
 function tapHero(x,y){
  if(!state||!hero||tycoon.editing||zone==='fort')return false;
  const hx=sx(hero.x,hero.y),hy=sy(hero.x,hero.y);
  if(Math.abs(x-hx)>28||y<hy-112||y>hy+10)return false;
  const s=line(heroIds[state.id]);speak(hero,s,true);log(state.name+'　“'+s+'”','일반');
  return true
 }
 // A 장수 picked on the 비변사 desk: '' for those without lines.
 function general(k){
  if(!book[k]||!armory.heroes[k])return '';
  return armory.heroes[k][0]+'　“'+line(k)+'”'
 }
 function wrap(s,max){
  const rows=[];let row='';
  for(const w of s.split(' ')){const next=row?row+' '+w:w;if(row&&ctx.measureText(next).width>max){rows.push(row);row=w}else row=next}
  rows.push(row);return rows
 }
 // Bubbles last 4 s and fade over the last 0.4 s; one belongs to the field it was said in, as travel makes a new hero
 // and new objects. Drawn after the scene: over the hero's head, over an NPC's name plate (a plate's top is 117 px
 // over the feet) or over the ?·! above it, and always wholly on screen.
 function draw(){
  bubbles=bubbles.filter(b=>t-b.at<4&&t>=b.at&&(b.self?b.o===hero:objects.includes(b.o)));
  if(tycoon.editing)return;
  ctx.save();ctx.font='bold 15px "Malgun Gothic",Gulim';ctx.textAlign='center';ctx.lineJoin='round';
  for(const b of bubbles){
   const o=b.o,rows=wrap(b.text,232),w=Math.ceil(Math.max(...rows.map(r=>ctx.measureText(r).width)))+20,h=rows.length*20+12;
   const ax=sx(o.x,o.y),y=clamp(sy(o.x,o.y)-(b.self?118:markShown(o)?170:130),h+6,H-15),x=clamp(ax,w/2+6,W-w/2-6),tip=clamp(ax,x-w/2+14,x+w/2-14);
   ctx.globalAlpha=Math.min(1,(4-(t-b.at))/.4);
   ctx.beginPath();ctx.roundRect(x-w/2,y-h,w,h,9);ctx.moveTo(tip-7,y);ctx.lineTo(tip,y+9);ctx.lineTo(tip+7,y);
   ctx.fillStyle='#fffaf0';ctx.strokeStyle='#6b4520';ctx.lineWidth=2;ctx.stroke();ctx.fill();
   ctx.fillStyle='#2c1a0c';rows.forEach((r,i)=>ctx.fillText(r,x,y-h+21+i*20))
  }
  ctx.restore()
 }
 return {book,who,keys,choose,pick,context,mood,hear,pin,tapHero,general,draw,forget(){heard={};bubbles=[]},get bubbles(){return bubbles}}
})();
