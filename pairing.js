// 위스키 안주 페어링 데이터.
// PAIR_RULES: 스타일별 "일반적인 조합"(출처 없는 기본 규칙). 한국에서 구하기 쉬운 음식으로.
// PAIR_SRC: 잡지·브랜드·전문가가 실제로 추천한 조합. 내가 링크를 열어 확인한 것만, 요약은 우리 말로 짧게(원문 문장 복사 안 함).
//   w: 병 이름(카탈로그 이름과 같게). brand: true면 그 이름으로 시작하는 병 모두. style: 스타일 단위 추천(같은 스타일 병 모두).
//   food: 음식, by: 추천한 사람(없으면 매체 에디터), media: 매체, date: 기사 날짜(없으면 ''), url: 확인한 주소, note: 우리 말 요약
// 확인일: 2026-12-13
const PAIR_CHECKED = '2026-12-13';

const PAIR_STYLE_NAME = {peat: '피트·스모키', peatsherry: '피트 + 셰리', sherry: '셰리 캐스크', wine: '포트·와인 캐스크', bourbon: '버번', rye: '라이', japan: '일본 위스키', light: '가볍고 과일·꽃 향'};

// 음식 종류. words는 사용자가 쓴 음식 이름에서 찾는 말, fit은 스타일별 어울림(0~3).
const FOOD_KINDS = [
  {k: 'raw', name: '회·초밥', words: ['회', '초밥', '스시', '사시미', '연어', '광어', '참치', '방어', '과메기', '카르파초'], fit: {light: 3, japan: 3, peat: 2, peatsherry: 1, wine: 1}},
  {k: 'shell', name: '굴·조개·해산물', words: ['굴', '조개', '홍합', '가리비', '전복', '새우', '대게', '꽃게', '게살', '크랩', '랍스터', '해산물', '꼬막'], fit: {peat: 3, light: 2, japan: 2, peatsherry: 1, bourbon: 1}},
  {k: 'smoke', name: '훈제', words: ['훈제', '베이컨', '스모크'], fit: {peat: 3, peatsherry: 3, bourbon: 2, rye: 1}},
  {k: 'grill', name: '고기 구이', words: ['삼겹', '목살', '숯불', '구이', '바비큐', 'bbq', '립', '스테이크', '한우', '소고기', '돼지', '양고기', '고기', '곱창', '대창'], fit: {bourbon: 3, peatsherry: 3, peat: 2, sherry: 2, rye: 2, japan: 1, light: 1, wine: 1}},
  {k: 'sweetsalty', name: '달고 짭짤한 요리', words: ['갈비', '찜', '불고기', '장조림', '데리야끼', '간장', '양념'], fit: {sherry: 3, wine: 2, bourbon: 2, peatsherry: 2, japan: 1}},
  {k: 'spicy', name: '매운 요리', words: ['제육', '떡볶이', '김치', '찌개', '매운', '닭볶음', '마라', '짬뽕', '낙지', '쭈꾸미', '주꾸미'], fit: {sherry: 2, peat: 2, bourbon: 2, light: 1, japan: 1}},
  {k: 'fried', name: '튀김·치킨', words: ['치킨', '튀김', '가라아게', '돈까스', '돈가스', '감자튀김', '감튀', '칩', '피자', '탕수육', '육전', '파전', '김치전', '감자전', '부침'], fit: {bourbon: 3, japan: 2, light: 2, rye: 1, peat: 1}},
  {k: 'soup', name: '국물 요리', words: ['국밥', '탕', '백숙', '삼계탕', '어묵', '전골', '국'], fit: {light: 2, peat: 2, japan: 1}},
  {k: 'softcheese', name: '부드러운 치즈', words: ['브리', '까망베르', '카망베르', '크림치즈', '모짜렐라', '부라타'], fit: {light: 3, wine: 3, japan: 2, sherry: 1}},
  {k: 'hardcheese', name: '숙성·블루 치즈', words: ['블루치즈', '고르곤졸라', '스틸턴', '체다', '고다', '파르미', '만체고', '그뤼에르', '치즈'], fit: {sherry: 3, peat: 2, peatsherry: 3, bourbon: 2, rye: 2, wine: 2}},
  {k: 'choco', name: '초콜릿·디저트', words: ['초콜릿', '초코', '브라우니', '가토', '티라미수', '케이크', '크렘브륄레'], fit: {sherry: 3, peatsherry: 3, wine: 3, bourbon: 2, rye: 2, peat: 1}},
  {k: 'sweet', name: '달콤한 간식', words: ['약과', '곶감', '꿀', '아이스크림', '마시멜로', '파이', '타르트', '카스텔라', '쿠키', '군밤', '밤'], fit: {bourbon: 3, wine: 3, sherry: 2, light: 2, japan: 1}},
  {k: 'fruit', name: '과일', words: ['사과', '망고', '파인애플', '베리', '딸기', '복숭아', '과일', '포도', '오렌지'], fit: {light: 3, wine: 3, japan: 2, sherry: 1}},
  {k: 'nuts', name: '견과·말린 과일', words: ['견과', '호두', '아몬드', '피칸', '땅콩', '캐슈', '건포도', '대추', '무화과', '말린'], fit: {sherry: 3, bourbon: 2, rye: 2, wine: 2, light: 1}},
  {k: 'cured', name: '육포·햄·소시지', words: ['육포', '하몽', '살라미', '프로슈토', '소시지', '햄', '파스트라미', '족발', '편육'], fit: {rye: 3, peat: 2, sherry: 2, wine: 2, bourbon: 2, peatsherry: 2}},
  {k: 'poultry', name: '닭·오리', words: ['오리', '닭', '백숙', '삼계탕', '꼬치', '야키토리'], fit: {light: 2, sherry: 2, japan: 2, peat: 2, wine: 1}},
];

// 스타일별 일반적인 조합(출처 없음). kind는 위 FOOD_KINDS의 k.
const PAIR_RULES = {
  peat: [
    {food: '생굴·굴요리', kind: 'shell', why: '바다 내음과 짠맛이 피트의 바닷가 느낌과 겹쳐요'},
    {food: '훈제 연어·훈제 오리', kind: 'smoke', why: '훈연 향끼리 이어지고 기름기가 연기를 부드럽게 해요'},
    {food: '숯불 삼겹살·바비큐', kind: 'grill', why: '불향이 피트 연기와 잘 맞아요'},
    {food: '블루치즈', kind: 'hardcheese', why: '진한 짠맛이 강한 피트에 밀리지 않아요'},
    {food: '육포', kind: 'cured', why: '짭짤한 감칠맛이 스모키함과 어울려요'},
  ],
  peatsherry: [
    {food: '다크 초콜릿', kind: 'choco', why: '쌉쌀함이 셰리 단맛과 피트 연기를 함께 받쳐요'},
    {food: '훈제 오리', kind: 'smoke', why: '훈연 향과 고기의 단맛이 둘 다 맞아요'},
    {food: '바비큐 립·갈비', kind: 'grill', why: '달짝지근한 양념과 불향이 셰리·피트 양쪽과 이어져요'},
    {food: '블루치즈', kind: 'hardcheese', why: '짠맛과 쿰쿰함이 묵직한 맛과 균형을 이뤄요'},
  ],
  sherry: [
    {food: '다크 초콜릿 (카카오 70% 안팎)', kind: 'choco', why: '쌉쌀함이 건포도 같은 셰리 단맛을 받쳐요'},
    {food: '말린 무화과·대추·건포도', kind: 'nuts', why: '셰리 캐스크의 말린 과일 향과 같은 결이에요'},
    {food: '호두·피칸 같은 견과', kind: 'nuts', why: '고소함이 셰리의 견과 향과 맞아요'},
    {food: '숙성 치즈 (파르미지아노·고다)', kind: 'hardcheese', why: '짠맛과 감칠맛이 단맛을 정리해 줘요'},
    {food: '갈비찜·스테이크', kind: 'sweetsalty', why: '진한 고기와 달짭짤한 양념이 묵직한 셰리를 받아요'},
  ],
  wine: [
    {food: '베리·딸기', kind: 'fruit', why: '와인 캐스크의 붉은 과일 향과 이어져요'},
    {food: '브리·까망베르', kind: 'softcheese', why: '크리미한 치즈가 과일 단맛과 잘 섞여요'},
    {food: '다크 초콜릿', kind: 'choco', why: '포트 와인과 초콜릿처럼 단맛과 쌉쌀함이 맞아요'},
    {food: '하몽·프로슈토', kind: 'cured', why: '짭짤한 햄이 과일 단맛을 살려 줘요'},
  ],
  bourbon: [
    {food: '바비큐 립·풀드포크', kind: 'grill', why: '캐러멜·바닐라 단맛이 달콤한 바비큐 소스와 맞아요'},
    {food: '치킨·튀김', kind: 'fried', why: '높은 도수와 단맛이 기름기를 정리해 줘요'},
    {food: '피칸·호두', kind: 'nuts', why: '구운 오크의 견과 향과 같은 결이에요'},
    {food: '바닐라 아이스크림', kind: 'sweet', why: '바닐라·캐러멜 향이 그대로 겹쳐요'},
    {food: '체다 치즈', kind: 'hardcheese', why: '짠맛과 고소함이 단맛과 균형을 이뤄요'},
  ],
  rye: [
    {food: '살라미·소시지', kind: 'cured', why: '후추 같은 라이의 매콤함이 짭짤한 육가공품과 맞아요'},
    {food: '파스트라미·육포', kind: 'cured', why: '향신료 입힌 고기와 스파이시함이 이어져요'},
    {food: '다크 초콜릿', kind: 'choco', why: '쌉쌀함이 매콤한 끝맛을 부드럽게 해요'},
    {food: '체다·고다 치즈', kind: 'hardcheese', why: '고소한 치즈가 날카로운 맛을 둥글게 해요'},
  ],
  japan: [
    {food: '회·초밥', kind: 'raw', why: '섬세하고 깔끔한 맛을 덮지 않아요'},
    {food: '가라아게·튀김', kind: 'fried', why: '하이볼로 마시면 탄산이 기름기를 씻어 줘요'},
    {food: '야키토리(소금)', kind: 'poultry', why: '담백한 닭과 은은한 향이 잘 어울려요'},
    {food: '연어·흰살 생선', kind: 'raw', why: '부드러운 과일·꽃 향이 생선 맛을 살려요'},
  ],
  light: [
    {food: '흰살 생선회·초밥', kind: 'raw', why: '가벼운 맛이라 섬세한 음식을 덮지 않아요'},
    {food: '사과·배 같은 과일', kind: 'fruit', why: '과일 향끼리 자연스럽게 이어져요'},
    {food: '브리·까망베르', kind: 'softcheese', why: '부드러운 치즈와 꿀·바닐라 향이 맞아요'},
    {food: '닭 요리 (백숙·닭꼬치)', kind: 'poultry', why: '담백한 맛과 산뜻한 향이 잘 어울려요'},
    {food: '카스텔라·레몬 케이크', kind: 'sweet', why: '꿀·바닐라 향과 은은한 단맛이 겹쳐요'},
  ],
};

const GQ_HANSIK = 'https://gqkorea.co.kr/2026/12/07/%ea%b0%88%eb%b9%84%ec%b0%9c%ec%97%90-%eb%a7%a5%ec%ba%98%eb%9e%80-%ec%9d%98%ec%99%b8%eb%a1%9c-%ec%9e%98-%ec%96%b4%ec%9a%b8%eb%a6%ac%eb%8a%94-%ed%95%9c%ec%8b%9d%ea%b3%bc-%ec%9c%84%ec%8a%a4%ed%82%a4/';
const GQ_MASTER = 'https://www.gqkorea.co.kr/?p=336641';
const GQ_SOUP = 'https://www.gqkorea.co.kr/2026/01/20/%EB%94%B0%EB%81%88%ED%95%9C-%EA%B5%AD%EB%AC%BC-%EC%9A%94%EB%A6%AC%EC%99%80-%EC%9D%98%EC%99%B8%EB%A1%9C-%EC%9E%98-%EC%96%B4%EC%9A%B8%EB%A6%AC%EB%8A%94-%EC%9C%84%EC%8A%A4%ED%82%A4-6/';
const GQ_MEAT = 'https://www.gqkorea.co.kr/2023/01/04/%EA%B3%A0%EA%B9%83%EC%A7%91-%EC%82%AC%EC%9E%A5%EB%93%A4%EC%9D%B4-%EC%B6%94%EC%B2%9C%ED%95%98%EB%8A%94-%EA%B3%A0%EA%B8%B0-%ED%8E%98%EC%96%B4%EB%A7%81-%EC%9C%84%EC%8A%A4%ED%82%A4-7/';
const GQ_GWAMEGI = 'https://www.gqkorea.co.kr/?p=412435';
const GQ_PARTY = 'https://www.gqkorea.co.kr/?p=344114';
const GQ_PAIR3 = 'https://www.gqkorea.co.kr/?p=284988';
const GQ_JEYUK = 'https://www.gqkorea.co.kr/2024/02/19/%ec%a0%9c%ec%9c%a1%eb%b3%b6%ec%9d%8c%ec%97%90-%ec%b0%b0%eb%96%a1%ec%9d%b8-%ec%9c%84%ec%8a%a4%ed%82%a4-3/';
const GQ_CVS = 'https://www.gqkorea.co.kr/?p=412737';
const GQ_JWBLUE = 'https://www.gqkorea.co.kr/?p=298026';
const GQ_HIGHBALL = 'https://gqkorea.co.kr/2026/11/21/5%eb%a7%8c-%ec%9b%90%eb%8c%80-%ea%b7%b9%ea%b0%80%ec%84%b1%eb%b9%84-%ec%9c%84%ec%8a%a4%ed%82%a4-8-%ed%95%98%ec%9d%b4%eb%b3%bc%eb%a1%9c-%eb%a7%8c%eb%93%a4%ec%96%b4-%eb%a8%b9%ea%b8%b0-%ec%a2%8b%eb%8b%a4/';
const GQ_MAKERS = 'https://www.gqkorea.co.kr/?p=241837';
const MALTS = 'https://www.malts.com/en-gb/articles/warm-up-with-perfect-seasonal-whisky-and-food-pairings';
const MOM_TALISKER = 'https://www.masterofmalt.com/talisker-food-pairings/';
const GJ_DRONACH = 'https://thegentlemansjournal.com/article/single-malt-whisky-pairings-haggis-steak-salmon';
const GLENLIVET = 'https://www.theglenlivet.com/en/article/whisky-and-food-pairings/';
const WINECOM_MAC = 'https://www.wine.com/content/landing/macallancheese';
const DANS_BALVENIE = 'https://danmurphys.com.au/dans-daily/learn/spn/pairing-whisky-with-food-the-balvenie';
const WA_OYSTER = 'https://whiskyadvocate.com/pair-whiskey-and-oysters';
const SUNTORY_HIBIKI = 'https://www.suntory.co.jp/whisky/hibiki/member/22062101/';

const GQ = 'GQ 코리아';
const PAIR_SRC = [
  // GQ 코리아 2026-12-07, 주현욱 에디터: 한식과 위스키
  {w: ['맥캘란 12 더블 캐스크'], food: '갈비찜', by: '주현욱 에디터', media: GQ, date: '2026-12-07', url: GQ_HANSIK, note: '셰리 캐스크의 단맛이 달고 짠 양념과 맞는다고 해요'},
  {w: ['탈리스커 10'], food: '삼겹살', by: '주현욱 에디터', media: GQ, date: '2026-12-07', url: GQ_HANSIK, note: '스모키하고 후추 같은 맛이 기름진 고기·불향과 어울린대요'},
  {w: ['글렌모렌지 오리지널'], food: '육전', by: '주현욱 에디터', media: GQ, date: '2026-12-07', url: GQ_HANSIK, note: '가볍고 과일 향이라 섬세한 전 맛을 덮지 않는대요'},
  {w: ['라프로익 10'], food: '훈제 오리', by: '주현욱 에디터', media: GQ, date: '2026-12-07', url: GQ_HANSIK, note: '강한 피트 연기가 훈제 향과 겹친다고 해요'},
  {w: ['산토리 가쿠빈'], food: '제육볶음 (하이볼로)', by: '주현욱 에디터', media: GQ, date: '2026-12-07', url: GQ_HANSIK, note: '하이볼 탄산이 기름기를 씻어 준대요'},
  // GQ 코리아 2025-08-29, 이재영 에디터: 위스키 마스터가 추천하는 안주
  {style: 'peat', also: ['탈리스커 10'], food: '생굴 (레몬 곁들여)', by: '마흐티느 누에 (위스키 푸드 페어링 전문가)', media: GQ, date: '2025-08-29', url: GQ_MASTER, note: '피트 위스키가 굴의 짠맛·미네랄을 살리고 레몬이 균형을 잡는대요. 탈리스커를 예로 들었어요'},
  {style: 'sherry', food: '두부 (간장 곁들여)', by: '레이첼 베리 (마스터 블렌더)', media: GQ, date: '2025-08-29', url: GQ_MASTER, note: '두부의 식감과 간장 감칠맛이 셰리 위스키와 서로를 살린대요. 글렌드로낙을 예로 들었어요'},
  {style: 'bourbon', food: '풀드포크 (온더록과 함께)', by: '이재영 에디터', media: GQ, date: '2025-08-29', url: GQ_MASTER, note: '달고 진한 버번이 양념 맛을 잡고 오크 향이 불향과 맞는대요'},
  {style: 'bourbon', food: '바닐라 아이스크림 (위에 버번을 부어)', by: '유튜브 주락이 월드 (GQ 기사 소개)', media: GQ, date: '2025-08-29', url: GQ_MASTER, note: '버번 향이 바닐라와 만나고 소금 한 꼬집이면 더 좋대요'},
  {style: 'rye', food: '파스트라미 샌드위치', by: '이재영 에디터', media: GQ, date: '2025-08-29', url: GQ_MASTER, note: '라이의 후추·허브 느낌이 향신료 입힌 기름진 고기와 맞는대요'},
  // GQ 코리아 2026-01-20, 이재영 에디터: 국물 요리와 위스키
  {w: ['아드벡 10'], food: '굴국밥', by: '이재영 에디터', media: GQ, date: '2026-01-20', url: GQ_SOUP, note: '짭짤한 피트가 시원한 굴 국물과 맞고 국물이 거친 맛을 눌러 준대요'},
  {w: ['라프로익 10'], food: '어묵탕', by: '이재영 에디터', media: GQ, date: '2026-01-20', url: GQ_SOUP, note: '스모키함이 멸치·다시마 국물에 깊이를 더한대요'},
  {w: ['탈리스커 10'], food: '홍합탕', by: '이재영 에디터', media: GQ, date: '2026-01-20', url: GQ_SOUP, note: '후추 같은 짠 끝맛이 국물을 산뜻하게 해 준대요'},
  {w: ['글렌피딕 12'], food: '닭백숙·삼계탕', by: '이재영 에디터', media: GQ, date: '2026-01-20', url: GQ_SOUP, note: '가볍고 과일 향이라 진한 닭 국물의 기름기를 정리한대요'},
  {w: ['글렌모렌지 오리지널'], food: '갈비탕', by: '이재영 에디터', media: GQ, date: '2026-01-20', url: GQ_SOUP, note: '꽃·바닐라 단맛이 소고기 기름을 부드럽게 한대요'},
  {w: ['라가불린 16'], food: '돼지고기 김치찌개', by: '이재영 에디터', media: GQ, date: '2026-01-20', url: GQ_SOUP, note: '묵직한 연기가 기름진 돼지고기와 신 김치에 밀리지 않는대요'},
  // GQ 코리아 2023-01-04, 전희란 에디터: 고깃집 사장들의 추천
  {w: ['베이커스 7'], food: '불향 강한 구운 고기', by: '박세영 (금돼지식당)', media: GQ, date: '2023-01-04', url: GQ_MEAT, note: '묵직하고 스모키한 버번이 센 불맛과 맞는대요'},
  {w: ['탐나불린 레드 와인 캐스크'], food: '삼겹살', by: '박세영 (금돼지식당)', media: GQ, date: '2023-01-04', url: GQ_MEAT, note: '깔끔하고 누구나 좋아할 맛이라 돼지고기와 무난하대요'},
  {w: ['노아스 밀'], food: '숯불 바비큐', by: '홍희용 (은화계)', media: GQ, date: '2023-01-04', url: GQ_MEAT, note: '도수가 높아도 부드럽고 진해서 숯불 향과 맞는대요'},
  {w: ['발베니 15 싱글 배럴'], food: '숯불 향 강한 고기', by: '유용욱 (유용욱바베큐연구소)', media: GQ, date: '2023-01-04', url: GQ_MEAT, note: '우아한 오크·스파이스가 고기 맛을 가리지 않는대요'},
  {w: ['카발란 솔리스트 포트 CS'], food: '갈비', by: '양지삼 (청기와타운)', media: GQ, date: '2023-01-04', url: GQ_MEAT, note: '과일·초콜릿 느낌이 달고 짠 갈비 양념과 맞는대요'},
  {w: ['부커스'], brand: true, food: '구운 고기', by: '정동우 (고도식)', media: GQ, date: '2023-01-04', url: GQ_MEAT, note: '바닐라와 곡물 단맛이 고기와 잘 맞는대요'},
  {w: ['야마자키'], brand: true, food: '한우', by: '정상원 (본앤브레드)', media: GQ, date: '2023-01-04', url: GQ_MEAT, note: '한우 어느 부위와도 두루 어울린대요 (제품명 없이 브랜드로 추천)'},
  {w: ['글렌모렌지 시그넷'], food: '한우 (스테이크부터 내장까지)', by: '정상원 (본앤브레드)', media: GQ, date: '2023-01-04', url: GQ_MEAT, note: '초콜릿 느낌과 옅은 피트가 고기 맛을 덮지 않는대요'},
  // GQ 코리아 2026-11-28, 이재영 에디터: 과메기와 위스키
  {w: ['올드 풀트니 12'], food: '과메기', by: '이재영 에디터', media: GQ, date: '2026-11-28', url: GQ_GWAMEGI, note: '과일 향과 은은한 짠맛이 과메기 기름기를 줄여 준대요'},
  {w: ['쥬라 10'], food: '과메기', by: '이재영 에디터', media: GQ, date: '2026-11-28', url: GQ_GWAMEGI, note: '옅은 셰리 단맛이 비린 맛을 가려 주고 하이볼로도 좋대요'},
  {w: ['아벨라워 12'], food: '과메기 (김 싸서)', by: '이재영 에디터', media: GQ, date: '2026-11-28', url: GQ_GWAMEGI, note: '사과·꽃 향이 짭짤한 김과 잘 맞는대요'},
  {w: ['아드벡 10'], food: '과메기', by: '이재영 에디터', media: GQ, date: '2026-11-28', url: GQ_GWAMEGI, note: '강한 피트가 진하고 기름진 생선 맛과 맞선대요'},
  {w: ['하쿠슈 12'], food: '과메기', by: '이재영 에디터', media: GQ, date: '2026-11-28', url: GQ_GWAMEGI, note: '산뜻한 맛과 녹차 같은 끝맛이 입을 개운하게 해 준대요'},
  {w: ['라이터스 티어스 더블 오크'], food: '과메기 (채소와 함께)', by: '이재영 에디터', media: GQ, date: '2026-11-28', url: GQ_GWAMEGI, note: '스파이시한 끝맛이 비린 맛을 끊어 준대요'},
  // GQ 코리아 2025-10-31, 박민정 에디터: 연말 모임 위스키
  {w: ['닛카 프롬 더 배럴'], food: '치즈 플래터 (브리·블루치즈)', by: '박민정 에디터', media: GQ, date: '2025-10-31', url: GQ_PARTY, note: '크리미한 치즈와 잘 어울린대요'},
  {w: ['카발란 클래식'], food: '망고 타르트·크렘브륄레, 살라미', by: '박민정 에디터', media: GQ, date: '2025-10-31', url: GQ_PARTY, note: '열대 과일 향이 디저트와 햄류 모두와 맞는대요'},
  {w: ['레드브레스트 12'], food: '브라우니·피칸파이, 견과', by: '박민정 에디터', media: GQ, date: '2025-10-31', url: GQ_PARTY, note: '진하고 고소한 맛이 단 디저트·견과와 맞는대요'},
  {w: ['몽키 숄더'], food: '감자칩·감자튀김', by: '박민정 에디터', media: GQ, date: '2025-10-31', url: GQ_PARTY, note: '짠 과자가 꿀·몰트 단맛과 대비를 이룬대요'},
  {w: ['글렌모렌지 오리지널'], food: '연어 카르파초·크림 파스타', by: '박민정 에디터', media: GQ, date: '2025-10-31', url: GQ_PARTY, note: '과일 향이 해산물 비린 맛을 잡고 크림 소스와도 맞는대요'},
  // GQ 코리아 2024-04-23, 김창규 칼럼니스트
  {w: ['카발란 콘서트마스터'], food: '곶감', by: '김창규 칼럼니스트', media: GQ, date: '2024-04-23', url: GQ_PAIR3, note: '포트 캐스크의 진한 과일 맛이 쫀득한 곶감 단맛과 맞는대요'},
  {w: ['믹터스 US*1 스몰배치 버번 위스키'], food: '약과', by: '김창규 칼럼니스트', media: GQ, date: '2024-04-23', url: GQ_PAIR3, note: '캐러멜 느낌이 약과 단맛을 살린대요. 니트로 추천'},
  {w: ['라프로익 10'], food: '연어장덮밥', by: '김창규 칼럼니스트', media: GQ, date: '2024-04-23', url: GQ_PAIR3, note: '피트 연기가 훈제 연어처럼 이어지고 간장 짠맛과 바다 향이 맞는대요'},
  // GQ 코리아 2024-02-19, 박민정 에디터: 제육볶음
  {w: ['기원 배치 1'], food: '제육볶음', by: '김도한 (쓰리소사이어티 대표, 만든 곳)', media: GQ, date: '2024-02-19', url: GQ_JEYUK, note: '만든 곳에서 제육볶음에 맞춰 만들었다고 소개한 술이래요'},
  {w: ['글렌모렌지 19'], food: '제육볶음', by: '박민정 에디터', media: GQ, date: '2024-02-19', url: GQ_JEYUK, note: '민트·시트러스 향이 양념 뒤 입을 개운하게 해 준대요'},
  {w: ['카발란 솔리스트 셰리', '카발란 솔리스트 올로로쏘 셰리 캐스크 CS'], food: '제육볶음', by: '규현 (방송에서 곁들임, GQ 소개)', media: GQ, date: '2024-02-19', url: GQ_JEYUK, note: '과일 단맛과 고소한 깊이가 기름진 돼지고기와 맞는대요'},
  // GQ 코리아 2026-11-25, 이재영 에디터: 편의점 안주
  {w: ['맥캘란 12 셰리 오크', '부나하벤 12'], food: '초코파이류 가토 쇼콜라', by: '이재영 에디터', media: GQ, date: '2026-11-25', url: GQ_CVS, note: '셰리의 말린 과일 느낌이 초콜릿과 맞는대요 (기사엔 "맥캘란 12년"으로만 나와요)'},
  {w: ['와일드 터키 101', '이글 레어 10'], food: '피자맛 절편', by: '이재영 에디터', media: GQ, date: '2026-11-25', url: GQ_CVS, note: '진한 버번이 피자 맛과 어울리고 버번 콜라로도 좋대요'},
  {w: ['보모어 12', '라프로익 10'], food: '훈제 치킨', by: '이재영 에디터', media: GQ, date: '2026-11-25', url: GQ_CVS, note: '피트 연기가 기름기를 끊어 준대요'},
  {w: ['글렌피딕', '발베니'], brand: true, food: '치즈 육포', by: '이재영 에디터', media: GQ, date: '2026-11-25', url: GQ_CVS, note: '스페이사이드의 과일 향이 짠맛과 균형을 잡는대요 (브랜드로 추천)'},
  {w: ['레드브레스트', '부쉬밀'], brand: true, food: '치즈 플래터', by: '이재영 에디터', media: GQ, date: '2026-11-25', url: GQ_CVS, note: '가벼운 아이리시라 치즈 맛을 가리지 않는대요 (브랜드로 추천)'},
  // GQ 코리아 2024-08-27: 조니워커 블루
  {w: ['조니워커 블루 라벨'], food: '전자레인지에 바삭하게 데운 멸치, 맛살', by: '조인성 (배우, 조니워커 앰배서더)', media: GQ, date: '2024-08-27', url: GQ_JWBLUE, note: '바삭한 멸치를 과자처럼 곁들이고, 회·고기·중식 등 어디에나 어울린다고 했대요'},
  // GQ 코리아 2026-11-21: 하이볼 위스키
  {w: ['짐 빔 화이트'], food: '치킨 (하이볼로)', by: '이재영 에디터', media: GQ, date: '2026-11-21', url: GQ_HIGHBALL, note: '바닐라·캐러멜 버번 하이볼이 기름진 치킨과 맞는대요'},
  {w: ['화이트 호스'], food: '치킨·피자·족발 (하이볼로)', by: '이재영 에디터', media: GQ, date: '2026-11-21', url: GQ_HIGHBALL, note: '스모키하고 짭짤해서 기름진 파티 음식과 잘 맞는대요'},
  // GQ 코리아 2023-07-13: 메이커스 마크 하이볼
  {w: ['메이커스 마크'], food: '바비큐 (체리 큐 하이볼)', by: '전희란 에디터', media: GQ, date: '2023-07-13', url: GQ_MAKERS, note: '시트러스 껍질 향을 더한 하이볼이 구운 고기와 맞는대요'},
  // Malts.com (디아지오) 2024-10-22
  {w: ['탈리스커 10'], food: '스튜·로스트 고기', by: 'Sembo Amirpour', media: 'Malts.com (디아지오)', date: '2024-10-22', url: MALTS, note: '스모키함이 진한 고기 요리의 무게를 끊어 준대요'},
  {w: ['라가불린'], brand: true, food: '오래 끓인 스튜', by: 'Sembo Amirpour', media: 'Malts.com (디아지오)', date: '2024-10-22', url: MALTS, note: '연기 향이 진한 스튜를 감싸 따뜻함을 더한대요'},
  {w: ['라가불린'], brand: true, food: '블루치즈', by: 'Ewan Gunn', media: 'Malts.com (디아지오)', date: '2024-10-22', url: MALTS, note: '흙내 나는 연기가 날카롭고 크리미한 치즈에 밀리지 않는대요'},
  {w: ['달위니'], brand: true, food: '초콜릿', by: 'Ewan Gunn', media: 'Malts.com (디아지오)', date: '2024-10-22', url: MALTS, note: '진하고 부드러운 질감이 초콜릿과 맞는대요'},
  {w: ['오반'], brand: true, food: '군밤·구운 단호박', by: '편집부', media: 'Malts.com (디아지오)', date: '2024-10-22', url: MALTS, note: '과일·꿀 향과 가벼운 연기가 따뜻한 간식과 어울린대요'},
  {w: ['조니워커 블랙 라벨'], food: '다크·밀크 초콜릿', by: '편집부', media: 'Malts.com (디아지오)', date: '2024-10-22', url: MALTS, note: '바닐라·캐러멜이 다크 초콜릿과 만나 말린 과일 느낌이 난대요'},
  // Master of Malt: 탈리스커
  {w: ['탈리스커 스카이'], food: '훈제 연어 (호밀빵·레몬·딜)', by: '편집부', media: 'Master of Malt', date: '', url: MOM_TALISKER, note: '단맛이 연어 기름기를 받치고 연기가 은은해 생선을 덮지 않는대요'},
  {w: ['탈리스커 10'], food: '굴 (후추 살짝)', by: '편집부', media: 'Master of Malt', date: '', url: MOM_TALISKER, note: '짠맛끼리, 연기와 바다 향끼리 맞고 후추가 둘을 이어 준대요'},
  {w: ['탈리스커 디스틸러스 에디션'], food: '70% 다크 초콜릿 + 굵은 소금', by: '편집부', media: 'Master of Malt', date: '', url: MOM_TALISKER, note: '소금이 셰리 캐스크의 말린 과일 단맛과 연기를 끌어낸대요'},
  // The Gentleman's Journal × 글렌드로낙, Jonathan Wells
  {w: ['글렌드로낙 12', '더 글렌드로낙 12 논 칠 필터'], food: '훈제 생선 크림 수프', by: 'Jonathan Wells (글렌드로낙과 협업)', media: "The Gentleman's Journal", date: '', url: GJ_DRONACH, note: '은은한 연기와 크리미함이 겹치고 단맛이 유제품 무게를 덜어 준대요'},
  {w: ['글렌드로낙 15 리바이벌'], food: '훈제 연어', by: 'Jonathan Wells (글렌드로낙과 협업)', media: "The Gentleman's Journal", date: '', url: GJ_DRONACH, note: '흑설탕 같은 단맛이 연어의 쓴맛을 누그러뜨린대요'},
  {w: ['글렌드로낙 21 팔리아먼트'], food: '소고기 스테이크', by: 'Jonathan Wells (글렌드로낙과 협업)', media: "The Gentleman's Journal", date: '', url: GJ_DRONACH, note: '오크·연기 향이 구운 겉면과 닮고 단맛이 고기 맛을 키운대요'},
  {w: ['더 글렌드로낙 피티드'], food: '블루치즈', by: 'Jonathan Wells (글렌드로낙과 협업)', media: "The Gentleman's Journal", date: '', url: GJ_DRONACH, note: '크리미한 단맛이 배 향과 스모키함을 살린대요'},
  // 글렌리벳 공식
  {w: ['글렌리벳 15 프렌치 오크', '더 글렌리벳 15'], food: '밀크 초콜릿', by: '글렌리벳', media: '글렌리벳 공식 사이트', date: '', url: GLENLIVET, note: '고소하고 과일 같은 맛이 초콜릿과 맞는대요'},
  {w: ['더 글렌리벳 21'], food: '브리 치즈', by: '글렌리벳', media: '글렌리벳 공식 사이트', date: '', url: GLENLIVET, note: '과일 향과 스파이스가 크리미한 치즈와 대비를 이룬대요'},
  {w: ['글렌리벳 캐리비안 리저브'], food: '파파야·파인애플·망고', by: '글렌리벳', media: '글렌리벳 공식 사이트', date: '', url: GLENLIVET, note: '열대 과일끼리 맞춘 조합이에요'},
  // Wine.com: 맥캘란 × 치즈
  {w: ['맥캘란 12 더블 캐스크'], food: '만체고·페코리노 치즈', by: 'Wine.com 가이드', media: 'Wine.com', date: '', url: WINECOM_MAC, note: '진한 치즈가 시트러스·스파이스를 눌러 바닐라 느낌을 살린대요'},
  {w: ['맥캘란 12 트리플 캐스크'], food: '숙성 고다·그뤼에르 치즈', by: 'Wine.com 가이드', media: 'Wine.com', date: '', url: WINECOM_MAC, note: '꿀 같은 단맛이 치즈의 캐러멜 느낌과 맞는대요'},
  {w: ['맥캘란 레어 캐스크'], food: '까망베르', by: 'Wine.com 가이드', media: 'Wine.com', date: '', url: WINECOM_MAC, note: '부드러운 치즈가 메이플·견과 단맛을 끌어낸대요'},
  // 발베니 앰배서더 (Dan Murphy's)
  {w: ['발베니 12 더블우드'], food: '굴', by: 'Joey Chisholm (발베니 브랜드 앰배서더)', media: "Dan Murphy's", date: '', url: DANS_BALVENIE, note: '짠맛과 단맛이 균형을 이루고 알코올이 바다 향을 끌어올린대요'},
  {w: ['발베니 12 더블우드'], food: '베이징덕', by: 'Joey Chisholm (발베니 브랜드 앰배서더)', media: "Dan Murphy's", date: '', url: DANS_BALVENIE, note: '바닐라·셰리 스파이스가 해선장 양념과 어울린대요'},
  {w: ['발베니 14 캐리비안 캐스크'], food: '훈제 송어·훈제 생선', by: 'Lennox Hastie (셰프, 앰배서더 소개)', media: "Dan Murphy's", date: '', url: DANS_BALVENIE, note: '열대 과일·스파이스가 기름진 생선에 밝게 남는대요'},
  {w: ['발베니 21 포트우드'], food: '브리·까망베르', by: 'Joey Chisholm (발베니 브랜드 앰배서더)', media: "Dan Murphy's", date: '', url: DANS_BALVENIE, note: '포트 캐스크의 진한 맛이 크리미한 치즈와 균형을 이룬대요'},
  // Whisky Advocate 2018-03-05: 굴과 위스키
  {w: ['버팔로 트레이스'], food: '구운 굴 (굴 록펠러)', by: 'Stephen Beaumont (작가)', media: 'Whisky Advocate', date: '2018-03-05', url: WA_OYSTER, note: '달고 스파이시한 버번이 양념한 구운 굴과 대비를 이룬대요'},
  {w: ['오반'], brand: true, food: '굴', by: 'Michael Jackson (위스키 작가, 굴 전문가 회고)', media: 'Whisky Advocate', date: '2018-03-05', url: WA_OYSTER, note: '굴에는 오반이라고 권했던 일화가 소개돼요'},
  {style: 'japan', food: '크리미한 굴', by: 'Patrick McMurray (굴 전문가)', media: 'Whisky Advocate', date: '2018-03-05', url: WA_OYSTER, note: '가볍고 과일 향 나는 일본 위스키가 크리미한 굴과 맞는대요'},
  {style: 'sherry', food: '굵고 진한 굴', by: 'Patrick McMurray (굴 전문가)', media: 'Whisky Advocate', date: '2018-03-05', url: WA_OYSTER, note: '셰리 스페이사이드가 살집 있고 해초 향 나는 굴과 맞는대요'},
  // 산토리 공식: 히비키
  {w: ['히비키 재패니즈 하모니'], food: '고등어 초밥 김말이 (하이볼로)', by: '산토리', media: '산토리 공식 사이트', date: '', url: SUNTORY_HIBIKI, note: '식초 맛과 짭짤한 감칠맛이 숙성에서 온 쌉쌀함과 맞는대요'},
  // GQ 2025-08-29: 블렌디드 일반
  {style: 'blend', food: '말린 과일·견과', by: '이재영 에디터', media: GQ, date: '2025-08-29', url: GQ_MASTER, note: '향이 서로 보완되고 배가 덜 불러 술에 집중하기 좋대요'},
];
