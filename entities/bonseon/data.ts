/**
 * 본선(2026-12-18) 공용 시연 데이터. 다섯 화면(서울시·운영사·시민·상인·작가)이 같은 ID로 잇는다.
 * 다섯 화면 공용(고치기 전에 단톡에 알림). 규칙은 docs/본선_화면/0_공통.md.
 * 골목 5곳은 실제 자료(도봉구 골목상권 안 여성안심귀갓길 구간). 작가·작품·가게 이름과 스캔·주문 숫자는 시연용으로 지은 것이다.
 */

/** 참가비, 분기마다: 전시 작가는 조명 1대(작품 4점), 굿즈 작가는 상품 1점 */
export const FEE = 50_000;
/** 운영사 판매 수수료(작품·굿즈 온라인 판매) */
export const COMMISSION = 0.1;
/** 장비 1대에 들어가는 고보판 수, 바뀌는 간격 */
export const SLOTS_PER_DEVICE = 4;
/** 장비가 작품 하나를 비추는 시간(초). 5분씩 돌아가며 비춘다(12-19 시안) */
export const ROTATE_SEC = 300;
export const ROTATE_MIN = ROTATE_SEC / 60;
/** 참가비 단위 글. 예: `${feeUnit.exhibit}에 분기마다 5만 원` */
export const feeUnit = { exhibit: `조명 1대(작품 ${SLOTS_PER_DEVICE}점)`, goods: "상품 1점" } as const;

/** 남은 초를 화면 글로. 예: 272 → "4분 32초", 32 → "32초" */
export function leftLabel(sec: number) {
  const m = Math.floor(sec / 60);
  return m ? `${m}분 ${sec % 60}초` : `${sec}초`;
}

// ponytail: 작품을 보며 걷는 속도를 분당 40m로 어림(시안 383.6m → 10분). 실측 동선이 생기면 그 값으로
/** 골목을 작품 보며 걷는 예상 시간(분) */
export function walkMinutes(lengthM: number) {
  return Math.ceil(lengthM / 40);
}
/** 장비 대수 = 골목 길이 ÷ 15m 올림 + 1 */
export const DEVICE_SPACING_M = 15;
export const deviceRule = "골목 길이 ÷ 15m를 올림한 값 + 1";

export function won(n: number) {
  return `${n.toLocaleString("ko-KR")}원`;
}

/** 판매 금액을 작가 몫 90%와 운영사 수수료 10%로 나눈다 */
export function split(amount: number) {
  const ops = Math.round(amount * COMMISSION);
  return { artist: amount - ops, ops };
}

/** 지금 진행 중인 분기(시범 첫 분기)와 다음 분기 공모 */
export const quarter = {
  id: "2026-4",
  label: "2026년 4분기(시범)",
  period: "10월 1일~12월 31일",
  soloWeeks: "12월 18일~31일",
};
export const nextQuarter = {
  id: "2027-1",
  label: "2027년 1분기",
  applyPeriod: "11월 20일~12월 10일",
  review: "12월 11일~24일",
  start: "2027년 1월 1일",
};

// ───────── 골목(MVP 테마길 5곳)
/** 상권 정보: 서울 열린데이터광장 상권 영역, 점포 수(s)와 야간 관련 점포 수(ns) */
export type Zone = { code: string; name: string; kind: "골목상권" | "전통시장"; stores: number; nightStores: number };

export type Alley = {
  id: string;
  /** 화면에 쓰는 이름(도로명) */
  name: string;
  dong: string;
  /** 지나는 상권(둘이면 두 상권 경계를 지남) */
  zones: Zone[];
  /** 여성안심귀갓길 번호 */
  route: string;
  lengthM: number;
  /** 서울시가 정한 골목 테마(시연용) */
  theme: string;
  /** 테마 갈래. 방문객 화면 칩·제목에 「○○ 테마」로 쓴다. 예: 자연 */
  tag: string;
  /** 구간 좌표 [위도, 경도]. 지도에 선으로 그린다 */
  path: [number, number][];
};

export const district = "서울 도봉구";
export const alleySource = "서울 열린데이터광장 상권 영역·여성안심귀갓길(도봉구), 본선 조사";

export const alleys: Alley[] = [
  {
    id: "r1",
    name: "도봉로150다길",
    dong: "방학1동",
    zones: [{ code: "3110410", name: "방학역 2번", kind: "골목상권", stores: 252, nightStores: 90 }],
    route: "도봉안심04",
    lengthM: 383.6,
    theme: "역에서 집까지, 밤의 산책",
    tag: "자연",
    path: [[37.66951, 127.04433], [37.66607, 127.04462]],
  },
  {
    id: "r2",
    name: "도봉로149길",
    dong: "방학1동",
    zones: [{ code: "3110403", name: "방학1동주민센터", kind: "골목상권", stores: 304, nightStores: 111 }],
    route: "도봉안심03",
    lengthM: 103.5,
    theme: "골목에 켜진 창문",
    tag: "연인",
    path: [[37.66634, 127.04195], [37.6666, 127.04166], [37.66665, 127.04093]],
  },
  {
    id: "r3",
    name: "도당로13나길",
    dong: "방학2동",
    zones: [
      { code: "3110394", name: "방학중학교", kind: "골목상권", stores: 233, nightStores: 53 },
      { code: "3130148", name: "방학동도깨비시장", kind: "전통시장", stores: 174, nightStores: 50 },
    ],
    route: "도봉안심06",
    lengthM: 263.5,
    theme: "공원 옆 밤 정원",
    tag: "꿈",
    path: [[37.66737, 127.03745], [37.66663, 127.03639], [37.66651, 127.03621], [37.66632, 127.03595], [37.66615, 127.0357], [37.6658, 127.0352]],
  },
  {
    id: "r4",
    name: "방학로10길",
    dong: "방학2동",
    zones: [
      { code: "3130148", name: "방학동도깨비시장", kind: "전통시장", stores: 174, nightStores: 50 },
      { code: "3110390", name: "방학초등학교", kind: "골목상권", stores: 167, nightStores: 43 },
    ],
    route: "도봉안심05",
    lengthM: 193.1,
    theme: "도깨비시장의 밤 이야기",
    tag: "민속",
    path: [[37.66402, 127.03362], [37.66372, 127.03335], [37.66368, 127.03329], [37.66328, 127.03289], [37.66249, 127.03304]],
  },
  {
    id: "r5",
    name: "도봉로135길",
    dong: "쌍문2동",
    zones: [{ code: "3110400", name: "도봉구보건소", kind: "골목상권", stores: 232, nightStores: 84 }],
    route: "도봉안심10",
    lengthM: 172.1,
    theme: "쌍문동 골목의 기억",
    tag: "청춘",
    path: [[37.65849, 127.04039], [37.65882, 127.03951], [37.65891, 127.03937], [37.65927, 127.03898], [37.65943, 127.03895]],
  },
];

export function alleyById(id: string) {
  return alleys.find((a) => a.id === id);
}

/** 골목 길이로 장비 대수를 정한다 */
export function deviceCount(lengthM: number) {
  return Math.ceil(lengthM / DEVICE_SPACING_M) + 1;
}

// ───────── 장비
export type Device = { id: string; alleyId: string; no: number; positionM: number };

export const devices: Device[] = alleys.flatMap((a) => {
  const n = deviceCount(a.lengthM);
  return Array.from({ length: n }, (_, i) => ({
    id: `${a.id}-d${String(i + 1).padStart(2, "0")}`,
    alleyId: a.id,
    no: i + 1,
    positionM: Math.round((a.lengthM * i) / (n - 1) * 10) / 10,
  }));
});

export function devicesOf(alleyId: string) {
  return devices.filter((d) => d.alleyId === alleyId);
}

/** 골목마다 마지막 장비의 마지막 두 칸은 테마 안내와 QR 안내 */
export const themeSlides = alleys.flatMap((a) => {
  const last = devicesOf(a.id).at(-1)!;
  return [
    { alleyId: a.id, deviceId: last.id, slot: 3, title: "골목 테마 안내", text: a.theme },
    { alleyId: a.id, deviceId: last.id, slot: 4, title: "QR 안내", text: "작품 속 QR을 찍으면 작가와 작품을 볼 수 있습니다" },
  ];
});

// ───────── 작가
export type Track = "prep" | "youth";
export const trackLabel: Record<Track, string> = { prep: "예비작가", youth: "청년작가" };
/** 전시 작가 갈래 비율: 예비 60% · 청년 40% (골목 작가 8명이면 5·3) */
export const PREP_SHARE = 0.6;

export type Artist = {
  id: string;
  name: string;
  /** exhibit = 전시 작가(바닥 투사), goods = 굿즈 작가(키링·아이템) */
  kind: "exhibit" | "goods";
  /** 전시 작가만: 예비작가(발표 이력 없음) · 청년작가(만 39세 이하, 첫 발표 1회 이상, 개인전 2회 미만) */
  track?: Track;
  /** 전시 작가가 전시하는 골목 */
  alleyId?: string;
  age: number;
  /** 우리 사업 참여 분기 수(이번 분기 포함). 시범 분기라 모두 1 */
  quarters: number;
  field: string;
  school?: string;
};

const surnames = ["김", "이", "박", "최", "정", "강", "조", "윤", "장", "임", "한", "오", "서", "신", "권", "황", "안", "송", "류", "홍"];
const givenNames = [
  "하린", "서준", "도윤", "유나", "민서", "지호", "은별", "태오", "서아", "도현", "소율", "지안", "예린", "우진", "하늘", "시온",
  "나래", "다온", "재윤", "채원", "해솔", "주아", "승현", "가을", "별하", "은채", "태린", "지우", "민재", "수빈",
];
/** 순서마다 다른 이름(600개까지 겹치지 않음) */
function nameAt(i: number) {
  return surnames[i % surnames.length] + givenNames[Math.floor(i / surnames.length) % givenNames.length];
}
const exhibitFields = ["회화", "판화", "디지털 드로잉", "일러스트", "사진", "섬유 미술"];
const schoolOf = ["졸업예정", "재학", "비전공"];

/** 골목마다 전시 작품 수 = 장비 칸 수 - 테마 안내 2칸 (103.5m 골목은 장비 8대, 30점) */
export function worksPerAlley(alleyId: string) {
  return devicesOf(alleyId).length * SLOTS_PER_DEVICE - 2;
}

/** 전시 작가는 조명(장비) 1대를 맡는다. 골목 작가 수 = 장비 대수 */
const exhibitArtists: Artist[] = [];
for (const a of alleys) {
  const n = devicesOf(a.id).length;
  const prep = Math.round(n * PREP_SHARE);
  for (let k = 0; k < n; k++) {
    const i = exhibitArtists.length;
    const isPrep = k < prep;
    exhibitArtists.push({
      id: `a${String(i + 1).padStart(3, "0")}`,
      name: nameAt(i),
      kind: "exhibit",
      track: isPrep ? "prep" : "youth",
      alleyId: a.id,
      age: isPrep ? 22 + (i % 6) : 27 + (i % 9),
      quarters: 1,
      field: exhibitFields[i % exhibitFields.length],
      school: isPrep ? schoolOf[i % 3] : undefined,
    });
  }
}

const goodsArtists: Artist[] = ["진아름", "모하람", "변소이", "엄태경", "피유진", "제하람", "추나은", "방도아", "길서현", "용하은", "옥지수", "편세아"].map(
  (name, i) => ({
    id: `b${String(i + 1).padStart(2, "0")}`,
    name,
    kind: "goods",
    age: 24 + (i % 10),
    quarters: 1,
    field: ["아크릴 굿즈", "자수", "도자", "문구", "가죽 공예", "레진 공예"][i % 6],
  }),
);

export const artists: Artist[] = [...exhibitArtists, ...goodsArtists];

export function artistById(id: string) {
  return artists.find((a) => a.id === id);
}

/** 분기 참가비. 예비작가는 작가별 첫 참여 분기만 면제 */
export function feeDue(artist: Artist) {
  if (artist.kind === "exhibit" && artist.track === "prep" && artist.quarters === 1) return 0;
  return FEE;
}

// ───────── 작품
const titleHead = ["방학천", "귀갓길", "골목 끝", "정류장", "가로등", "창문", "담벼락", "계단", "편의점", "세탁소", "놀이터", "막차", "우체통", "빵집", "꽃집", "시장 골목", "학교 담장", "옥상"];
const titleTail = ["불빛", "그림자", "산책", "저녁", "달", "고양이", "노래", "기억", "온기", "별", "바람", "약속", "인사", "발자국", "등불", "꿈", "숨", "오후"];

export type Work = {
  id: string;
  title: string;
  artistId: string;
  alleyId: string;
  deviceId: string;
  /** 장비 안 고보판 자리(1~4) */
  slot: number;
  image: string;
  medium: string;
  description: string;
  /** 판매가(원). 0이면 판매하지 않음 */
  price: number;
  edition: string;
  /** 이번 분기 누적 QR 스캔(같은 폰은 작품당 하루 1회만 센 값) */
  scans: number;
};

/** 장비 1~4번 칸은 모두 그 장비 작가의 작품(마지막 장비는 2점 + 테마·QR 안내). k = 골목 안 작품 순서 */
export const works: Work[] = alleys.flatMap((alley) => {
  const crew = exhibitArtists.filter((x) => x.alleyId === alley.id);
  return Array.from({ length: worksPerAlley(alley.id) }, (_, k) => ({ alley, k, artist: crew[Math.floor(k / SLOTS_PER_DEVICE)] }));
}).map(({ alley, k, artist }, i) => {
  const device = devicesOf(alley.id)[Math.floor(k / SLOTS_PER_DEVICE)];
  return {
    id: `w${String(i + 1).padStart(3, "0")}`,
    title: `${titleHead[i % titleHead.length]}의 ${titleTail[Math.floor(i / titleHead.length) % titleTail.length]}`,
    artistId: artist.id,
    alleyId: alley.id,
    deviceId: device.id,
    slot: (k % SLOTS_PER_DEVICE) + 1,
    // 작품 그림은 제목 앞말 18종에 하나씩(public/s/art)
    image: `/s/art/${String((i % titleHead.length) + 1).padStart(2, "0")}.jpg`,
    medium: `${artist.field}, 유리 고보 바닥 투사`,
    description: `「${alley.theme}」 테마 작품. ${alley.name}에서 본 밤 장면을 ${artist.field}로 옮겼습니다.`,
    price: i % 5 === 4 ? 0 : 90_000 + (i % 7) * 55_000,
    edition: i % 2 === 0 ? "원화 1점" : "판화 에디션 20점",
    // 시연용: 장비 자리와 작품마다 다르게 흩어 놓은 값
    scans: 70 + ((i * 37) % 180) + (k < 8 ? 60 : 0),
  };
});

export function workById(id: string) {
  return works.find((w) => w.id === id);
}

export function worksOf(alleyId: string) {
  return works.filter((w) => w.alleyId === alleyId);
}

/** 전시 작가의 작품(조명 1대 몫). 마지막 장비 작가는 2점, 나머지는 4점 */
export function artistWorks(artistId: string) {
  return works.filter((w) => w.artistId === artistId);
}

/** 전시 작가가 맡은 장비 */
export function artistDevice(artistId: string) {
  return devices.find((d) => d.id === artistWorks(artistId)[0]?.deviceId);
}

/** 우수작가 순위: 작가마다 작품 스캔을 더해 많은 순(같으면 작가 번호 순). 작가 1명 = 조명 1대 */
export function rankArtists(scans: Record<string, number>) {
  return exhibitArtists
    .map((artist) => {
      const mine = artistWorks(artist.id);
      return {
        artist,
        works: mine,
        device: devices.find((d) => d.id === mine[0].deviceId)!,
        scans: mine.reduce((sum, w) => sum + (scans[w.id] ?? 0), 0),
      };
    })
    .sort((a, b) => b.scans - a.scans);
}

/** 시간대별 스캔 비중(%) 18시~24시, 이번 분기(시연용) */
export const scanHours = [
  { hour: "18시", pct: 6 },
  { hour: "19시", pct: 14 },
  { hour: "20시", pct: 21 },
  { hour: "21시", pct: 24 },
  { hour: "22시", pct: 19 },
  { hour: "23시", pct: 12 },
  { hour: "24시", pct: 4 },
];

// ───────── 굿즈
export type Goods = {
  id: string;
  name: string;
  artistId: string;
  type: string;
  image: string;
  price: number;
  /** 서울시가 뽑기용으로 산 수량 */
  cityBought: number;
  onlineStock: number;
  onlineSold: number;
  description: string;
};

/** [이름, 종류, 값, 설명]. 설명은 작가가 골목에서 본 밤 장면 하나로 쓴 이야기(시연용) */
const goodsSeed: [string, string, number, string][] = [
  ["골목 불빛 아크릴 키링", "아크릴 키링", 9_000,
    "막차에서 내린 사람들이 방학역 2번 출구 계단을 하나씩 오릅니다. 진아름 작가는 사람들 뒤를 따라 걷다 골목 첫 가로등 아래에서 걸음을 멈췄습니다. 노란 불빛이 젖은 바닥에 번지던 순간을 두 겹 아크릴 사이에 넣었습니다. 가방에 달고 걸으면 집 앞까지 작은 가로등 하나가 따라옵니다."],
  ["까치호랑이 자수 키링", "자수 키링", 14_000,
    "도깨비시장 이불 가게 안쪽에는 오래된 수틀이 하나 걸려 있습니다. 모하람 작가는 가게 불이 꺼질 무렵 수틀 속 호랑이가 까치에게 길을 묻는 모습을 떠올렸습니다. 민화 까치호랑이를 손바늘로 한 땀씩 놓아 작은 키링에 담았습니다. 겁 많은 호랑이와 수다쟁이 까치가 가방 끝에서 함께 흔들립니다."],
  ["달항아리 미니 오브제", "도자 소품", 15_000,
    "보름이면 공원 옆 골목 위로 달이 낮게 뜹니다. 변소이 작가는 달을 손바닥에 올려 두고 싶어 흙을 빚었습니다. 가마에서 꺼낸 날 유약이 한쪽에 살짝 고여 달무리가 생겼습니다. 하나씩 손으로 빚어 모양이 조금씩 다릅니다."],
  ["방학동 밤길 엽서 세트", "엽서 4장", 6_000,
    "엄태경 작가는 한 달 동안 밤 열한 시마다 방학동 골목을 걸었습니다. 계단 끝 창문, 문 닫은 시장 셔터, 비 갠 뒤의 골목, 별이 많던 언덕길을 한 장씩 그렸습니다. 엽서 뒷면에는 그날 들은 골목 소리를 한 줄씩 적어 두었습니다. 멀리 사는 사람에게 우리 동네 밤을 부치기 좋습니다."],
  ["자개 무늬 가죽 키링", "가죽 키링", 13_000,
    "쌍문동 골목 끝 자개장 가게는 해가 지면 셔터를 반쯤만 내립니다. 피유진 작가는 셔터 틈으로 비친 자개 빛을 오래 기억했습니다. 가죽에 자개 무늬를 찍고, 빛을 받으면 무늬가 은은하게 살아나도록 펄을 얹었습니다. 쓸수록 가죽이 길들어 손에 맞는 색이 됩니다."],
  ["단청 문양 스마트톡", "레진 소품", 11_000,
    "제하람 작가는 어릴 적 할머니 손을 잡고 오르던 절집 처마의 단청을 기억합니다. 밤 골목에서 휴대폰 화면을 켤 때마다 초록과 주홍 무늬가 떠올랐다고 합니다. 단청 무늬를 레진에 굳혀 손가락이 닿는 자리에 두었습니다. 휴대폰을 쥘 때마다 처마 끝 단청이 손안에 들어옵니다."],
  ["도깨비 아크릴 키링", "아크릴 키링", 9_000,
    "추나은 작가는 문 닫은 도깨비시장을 밤새 지키는 도깨비를 상상했습니다. 도깨비는 불 꺼진 가게 셔터를 하나씩 두드려 보고 귀갓길 가로등을 켠 뒤에야 돌아갑니다. 장난기 많은 얼굴을 양면 아크릴에 그려 넣었습니다. 늦은 퇴근길에 달아 두면 든든한 길동무가 됩니다."],
  ["보자기 매듭 키링", "자수 키링", 12_000,
    "방도아 작가의 외할머니는 시장에 갈 때마다 보자기 한 장을 접어 주머니에 넣었습니다. 사 온 반찬도, 이웃에게 건넬 떡도 보자기에 싸서 매듭을 지었습니다. 작가는 외할머니의 매듭을 실로 엮고 끝에 작은 수를 놓았습니다. 열쇠를 꺼낼 때마다 매듭이 손끝에 먼저 닿습니다."],
  ["한지 등불 마그넷", "도자 소품", 10_000,
    "길서현 작가는 밤늦게 도봉로149길을 걸으며 불 켜진 창문을 세었습니다. 창마다 한지처럼 부드러운 빛이 새어 나와 골목이 작은 등불 거리처럼 보였습니다. 창문 빛을 등불 모양 도자기에 담아 구웠습니다. 냉장고 문에 붙여 두면 집 안에도 골목 창문 하나가 켜집니다."],
  ["골목 지도 스티커 팩", "스티커 6장", 6_000,
    "용하은 작가는 다섯 골목을 걸으며 간판과 골목 표지판을 수첩에 옮겨 그렸습니다. 방학역 출구, 도깨비시장 입구, 쌍문동 오르막마다 작은 그림을 붙여 손그림 지도를 만들었습니다. 지도를 여섯 장 스티커로 나눴습니다. 다이어리에 붙이면 지난밤 걸은 길이 그대로 남습니다."],
  ["시장 만두 가죽 태그", "가죽 키링", 12_000,
    "옥지수 작가는 퇴근길마다 시장 만둣집 앞에서 걸음을 늦췄습니다. 찜기 뚜껑이 열릴 때 피어오르는 김과 주인이 건네는 「조심히 가요」 한마디가 하루의 끝이었습니다. 통통한 만두를 가죽 태그로 만들고 주름 하나까지 바느질로 잡았습니다. 가방에 달면 따뜻한 만두 한 판을 들고 가는 기분이 듭니다."],
  ["밤하늘 레진 책갈피", "레진 소품", 8_000,
    "편세아 작가는 공원 옆 벤치에서 별을 세다 잠든 밤이 있었다고 합니다. 눈을 떴을 때 하늘에는 별이 몇 개 더 늘어 있었습니다. 밤하늘을 남색 레진에 굳히고 금빛 가루로 별을 뿌렸습니다. 읽다 만 쪽에 끼워 두면 다음 장을 펼 때까지 별이 자리를 지킵니다."],
];

export const goods: Goods[] = goodsSeed.map(([name, type, price, description], i) => ({
  id: `g${String(i + 1).padStart(2, "0")}`,
  name,
  artistId: `b${String(i + 1).padStart(2, "0")}`,
  type,
  image: `/s/goods/g${String(i + 1).padStart(2, "0")}.jpg`,
  price,
  cityBought: 25,
  onlineStock: 40 - (i % 4) * 6,
  onlineSold: 6 + ((i * 7) % 15),
  description,
}));

export function goodsById(id: string) {
  return goods.find((g) => g.id === id);
}

/** 작품(w..)·굿즈(g..) 어느 쪽이든 이름·가격·작가 */
export function catalogItem(id: string) {
  const work = workById(id);
  if (work) return { id, kind: "work" as const, name: work.title, price: work.price, artistId: work.artistId, image: work.image };
  const item = goodsById(id);
  if (item) return { id, kind: "goods" as const, name: item.name, price: item.price, artistId: item.artistId, image: item.image };
  return undefined;
}

// ───────── 가게(골목마다 3곳 참여, 이름은 시연용)
export type Shop = {
  id: string;
  name: string;
  category: string;
  alleyId: string;
  image: string;
  /** 이 금액 이상 사면 뽑기 1회 */
  gachaThreshold: number;
  /** 시연 시작 때 남은 뽑기 재고. 가게마다 서울시 구매분 300개 ÷ 15곳 = 20개를 받는다 */
  gachaStock: number;
  /** 이번 분기 이미 지급한 수. gachaStock + givenThisQuarter = 20 */
  givenThisQuarter: number;
  /** 가게 앞 장비 */
  nearDeviceId: string;
  /** 방문 확인 쿠폰으로 받는 할인. 예: 전 메뉴 10% 할인 */
  discount: string;
};

const shopSeed: [string, string, string, number][] = [
  ["국숫집 가", "국수", "/demo/noodles.jpg", 15_000],
  ["카페 나", "카페", "/demo/cafe.jpg", 15_000],
  ["호프 다", "주점", "/demo/shop-1.jpg", 25_000],
  ["만둣집 라", "분식", "/demo/mandu.jpg", 12_000],
  ["꽃집 마", "꽃", "/demo/flowers.jpg", 20_000],
  ["반찬가게 바", "반찬", "/demo/market.jpg", 15_000],
  ["분식집 사", "분식", "/demo/snacks.jpg", 12_000],
  ["비빔밥집 아", "한식", "/demo/bibimbap.jpg", 20_000],
  ["빵집 자", "빵", "/demo/shop-2.jpg", 15_000],
  ["떡집 차", "떡", "/demo/market.jpg", 15_000],
  ["칼국숫집 카", "국수", "/demo/noodles.jpg", 15_000],
  ["카페 타", "카페", "/demo/cafe.jpg", 15_000],
  ["순댓국집 파", "한식", "/demo/bibimbap.jpg", 20_000],
  ["치킨집 하", "주점", "/demo/shop-1.jpg", 25_000],
  ["과일가게 거", "과일", "/demo/market.jpg", 15_000],
];

/** 가게 한 곳이 받는 뽑기 굿즈 수: 굿즈 12종 × 25개 ÷ 가게 15곳 */
export const GACHA_PER_SHOP = 20;

export const shops: Shop[] = shopSeed.map(([name, category, image, gachaThreshold], i) => {
  const alley = alleys[Math.floor(i / 3)];
  const list = devicesOf(alley.id);
  return {
    id: `s${String(i + 1).padStart(2, "0")}`,
    name,
    category,
    alleyId: alley.id,
    image,
    gachaThreshold,
    gachaStock: GACHA_PER_SHOP - (6 + ((i * 7) % 9)),
    givenThisQuarter: 6 + ((i * 7) % 9),
    nearDeviceId: list[Math.floor(((i % 3) * 2 + 1) * list.length / 6)].id,
    discount: `전 메뉴 ${[10, 15, 20][i % 3]}% 할인`,
  };
});

export function shopById(id: string) {
  return shops.find((s) => s.id === id);
}

export function shopsOf(alleyId: string) {
  return shops.filter((s) => s.alleyId === alleyId);
}

// ───────── 주문(온라인 구매)
export type OrderItem = { id: string; qty: number; price: number };
export type Order = {
  id: string;
  at: string;
  buyer: { mode: "member" | "guest"; name: string; phone?: string };
  items: OrderItem[];
  total: number;
};

/** 시연용 지난 주문. 시민 화면에서 새로 산 것은 shared/demo/live-server.ts 가 더한다 */
export const seedOrders: Order[] = [
  ["2026-12-02 21:14", "member", "정*원", [["g01", 2]]],
  ["2026-12-04 20:41", "guest", "김*나", [["w002", 1]]],
  ["2026-12-06 22:03", "member", "이*호", [["g04", 1], ["g10", 1]]],
  ["2026-12-09 19:52", "guest", "박*솔", [["g02", 1]]],
  ["2026-12-11 21:37", "member", "최*린", [["w121", 1]]],
  ["2026-12-13 20:18", "member", "한*결", [["g07", 3]]],
  ["2026-12-15 23:05", "guest", "오*은", [["w206", 1], ["g05", 1]]],
  ["2026-12-17 21:49", "member", "윤*아", [["g03", 1]]],
].map(([at, mode, name, items], i) => {
  const lines = (items as [string, number][]).map(([id, qty]) => ({ id, qty, price: catalogItem(id)?.price ?? 0 }));
  return {
    id: `LOS-12${String(i + 1).padStart(2, "0")}`,
    at: at as string,
    buyer: { mode: mode as "member" | "guest", name: name as string },
    items: lines,
    total: lines.reduce((sum, l) => sum + l.price * l.qty, 0),
  };
});

// ───────── 다음 분기(2027년 1분기) 공모 접수
export type Application = {
  id: string;
  name: string;
  kind: "exhibit" | "goods";
  /** 지원한 골목 */
  alleyId: string;
  claimedTrack?: Track;
  age: number;
  firstShow?: string;
  soloShows: number;
  proof: string;
  note?: string;
};
export const applications: Application[] = [
  { id: "p01", name: "하윤슬", kind: "exhibit", alleyId: "r1", claimedTrack: "prep", age: 23, soloShows: 0, proof: "졸업예정증명서", note: "학내 졸업전만 있음(발표로 안 셈)" },
  { id: "p02", name: "구도겸", kind: "exhibit", alleyId: "r2", claimedTrack: "youth", age: 31, firstShow: "2025-05 단체전 「작은 방」", soloShows: 1, proof: "도록 PDF" },
  { id: "p03", name: "마서윤", kind: "exhibit", alleyId: "r3", claimedTrack: "youth", age: 41, firstShow: "2024-09 단체전", soloShows: 0, proof: "전시 안내 링크", note: "만 39세 초과" },
  { id: "p04", name: "육지환", kind: "exhibit", alleyId: "r4", claimedTrack: "youth", age: 29, firstShow: "2023-03 개인전", soloShows: 2, proof: "보도 링크", note: "개인전 2회(청년작가 아님)" },
  { id: "p05", name: "석다인", kind: "exhibit", alleyId: "r5", claimedTrack: "prep", age: 34, soloShows: 0, proof: "「발표 이력 없음」 확약서", note: "비전공" },
  { id: "p06", name: exhibitArtists[0].name, kind: "exhibit", alleyId: "r1", claimedTrack: "youth", age: 22, firstShow: "2026-10 Light On Seoul 시범 분기", soloShows: 0, proof: "전시 확인서(서울시)", note: "예비작가에서 청년작가로 넘어옴" },
  { id: "p07", name: "도하빈", kind: "goods", alleyId: "r3", age: 27, soloShows: 0, proof: "상품 사진 3장", note: "자개 키링" },
  { id: "p08", name: "선우림", kind: "goods", alleyId: "r4", age: 25, soloShows: 0, proof: "상품 사진 4장", note: "보자기 파우치" },
];

/** 서울 열린데이터광장 상권분석서비스, 2026년 2분기, 상권당·점포당 중앙값(본선 조사) */
export const openData = {
  source: "서울 열린데이터광장 상권분석서비스(추정매출 OA-15572 · 길단위인구 OA-15568 · 점포 OA-15577), 2026년 2분기",
  rows: [
    { label: "상권당 유동인구", alley: "57만 명", developed: "99만 명", ratio: "0.58배" },
    { label: "점포당 월 추정매출", alley: "1,242만 원", developed: "2,311만 원", ratio: "0.54배" },
    { label: "21~24시 유동 비중", alley: "13.0%", developed: "11.1%", ratio: "골목이 높음" },
    { label: "21~24시 매출 비중", alley: "9.4%", developed: "7.7%", ratio: "골목이 높음" },
  ],
  takeaway: "밤에 지나가는 사람은 있는데 돈을 덜 씀",
};
