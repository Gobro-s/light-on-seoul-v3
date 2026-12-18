/**
 * 본선(2026-12-18) 공용 시연 데이터. 다섯 화면(서울시·운영사·시민·상인·작가)이 같은 ID로 잇는다.
 * 다섯 화면 공용(고치기 전에 단톡에 알림). 규칙과 숫자 출처는 docs/본선_화면5개.md.
 * 사람 이름·작품명·가게 이름은 모두 시연용으로 지은 것이다.
 */

/** 참가비: 작품(전시 작가)·상품(굿즈 작가) 1점, 분기마다 */
export const FEE = 50_000;
/** 운영사 판매 수수료(작품·굿즈 온라인 판매) */
export const COMMISSION = 0.1;
/** 풀컬러 유리 고보판 1장: 해외 공개가 $439 × 1,400원(가정) */
export const GOBO_COLOR = 614_600;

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

export const alley = {
  id: "a1",
  name: "창동 먹자골목",
  tag: "1호 골목(시연)",
  theme: "창동의 밤, 골목의 이야기",
  themeNote: "한국적 소재와 골목의 기억을 담은 작품과 상품",
  lengthM: 100,
  hours: "일몰~24:00",
  devices: 8,
  slides: 4,
  intervalSec: 10,
  /** 대수 = 골목 길이 ÷ 15m 올림 + 1 */
  deviceRule: "골목 길이 ÷ 15m를 올림한 값 + 1",
};

export type Device = { id: string; name: string; positionM: number };
export const devices: Device[] = [0, 14, 29, 43, 57, 71, 86, 100].map((positionM, i) => ({
  id: `d${i + 1}`,
  name: `${i + 1}번 장비`,
  positionM,
}));

export type Track = "prep" | "youth";
export const trackLabel: Record<Track, string> = { prep: "예비작가", youth: "청년작가" };

export type Artist = {
  id: string;
  name: string;
  /** exhibit = 전시 작가(바닥 투사), goods = 굿즈 작가(키링·아이템) */
  kind: "exhibit" | "goods";
  /** 전시 작가만: 예비작가(데뷔 전) · 청년작가(만 39세 이하, 첫 발표 1회 이상, 개인전 2회 미만) */
  track?: Track;
  age: number;
  /** 우리 사업 참여 분기 수(이번 분기 포함). 시범 분기라 모두 1 */
  quarters: number;
  field: string;
  school?: string;
};

const exhibitNames = [
  "김하린", "이서준", "박도윤", "최유나", "정민서", "강지호", "조은별", "윤태오", "장서아",
  "임도현", "한소율", "오지안", "서예린", "신우진", "권하늘", "황시온", "안나래", "송다온",
  "류재윤", "홍채원", "문해솔", "배주아", "노승현", "전가을", "남궁별", "고은채", "유태린",
  "백지우", "허민재", "탁수빈",
];
const exhibitFields = ["회화", "판화", "디지털 드로잉", "일러스트", "사진", "섬유 미술"];

export const artists: Artist[] = [
  ...exhibitNames.map((name, i): Artist => ({
    id: `a${String(i + 1).padStart(2, "0")}`,
    name,
    kind: "exhibit",
    track: i < 18 ? "prep" : "youth",
    age: i < 18 ? 22 + (i % 6) : 27 + (i % 9),
    quarters: 1,
    field: exhibitFields[i % exhibitFields.length],
    school: i < 18 ? (i % 3 === 0 ? "졸업예정" : i % 3 === 1 ? "재학" : "비전공") : undefined,
  })),
  ...["진아름", "모하람", "변소이", "엄태경", "피유진", "제하람", "추나은", "방도아", "길서현", "용하은", "옥지수", "편세아"].map(
    (name, i): Artist => ({
      id: `b${String(i + 1).padStart(2, "0")}`,
      name,
      kind: "goods",
      age: 24 + (i % 10),
      quarters: 1,
      field: ["아크릴 굿즈", "자수", "도자", "문구", "가죽 공예", "레진 공예"][i % 6],
    }),
  ),
];

export function artistById(id: string) {
  return artists.find((a) => a.id === id);
}

/** 분기 참가비. 예비작가는 작가별 첫 참여 분기만 면제 */
export function feeDue(artist: Artist) {
  if (artist.kind === "exhibit" && artist.track === "prep" && artist.quarters === 1) return 0;
  return FEE;
}

const workTitles = [
  "골목의 첫 불빛", "국숫집 김 오르는 밤", "셔터 너머", "시장 끝 등", "까치와 호랑이의 산책", "비 갠 창동",
  "만두 빚는 손", "어머니의 간판", "자개 골목", "늦은 퇴근길", "단청 아래", "반찬가게 저녁",
  "골목 고양이", "달항아리 달빛", "빨래줄 그림자", "창동 1984", "모퉁이 꽃집", "오래된 전봇대",
  "물든 보도블록", "막차를 기다리며", "밤의 지도", "한지 등불", "버스 정류장 불빛", "보자기 하늘",
  "포장마차 연기", "새벽 세 시의 시장", "문 닫은 이발소", "나무 대문", "골목 끝 노래", "다시 켜지는 불",
];
const workImages = [
  "/demo/art-1.jpg", "/demo/art-2.jpg", "/demo/scene.jpg", "/demo/flowers.jpg", "/demo/tiger.jpg",
  "/demo/path.jpg", "/demo/market.jpg", "/demo/wall.jpg", "/demo/thumb-1.jpg",
  "/demo/thumb-2.jpg", "/demo/thumb-3.jpg", "/demo/thumb-4.jpg", "/demo/thumb-5.jpg",
  "/demo/thumb-6.jpg", "/demo/thumb-7.jpg",
];
/** 이번 분기 누적 QR 스캔(같은 폰은 작품당 하루 1회만 센 값) */
const seedScans = [
  312, 268, 241, 199, 220, 251, 187, 174, 166, 203, 158, 149, 141, 176, 132, 160, 128, 117, 139, 121,
  205, 96, 101, 88, 112, 131, 94, 99, 141, 77,
];

export type Work = {
  id: string;
  title: string;
  artistId: string;
  deviceId: string;
  /** 장비 안 고보판 자리(1~4) */
  slot: number;
  image: string;
  medium: string;
  description: string;
  /** 판매가(원). 0이면 판매하지 않음 */
  price: number;
  edition: string;
  scans: number;
};

export const works: Work[] = workTitles.map((title, i) => {
  const artist = artists[i];
  return {
    id: `w${String(i + 1).padStart(2, "0")}`,
    title,
    artistId: artist.id,
    deviceId: `d${Math.floor(i / 4) + 1}`,
    slot: (i % 4) + 1,
    image: workImages[i % workImages.length],
    medium: `${artist.field}, 유리 고보 바닥 투사`,
    description: `「${alley.theme}」 테마 작품. 창동 골목에서 본 장면을 ${artist.field}로 옮겼어요.`,
    price: i % 5 === 4 ? 0 : 90_000 + (i % 7) * 55_000,
    edition: i % 2 === 0 ? "원화 1점" : "판화 에디션 20점",
    scans: seedScans[i],
  };
});

/** 8번 장비의 남는 두 칸은 골목 테마 안내 */
export const themeSlides = [
  { deviceId: "d8", slot: 3, title: "골목 테마 안내", text: alley.theme },
  { deviceId: "d8", slot: 4, title: "QR 안내", text: "작품 속 QR을 찍으면 작가와 작품을 볼 수 있어요" },
];

export function workById(id: string) {
  return works.find((w) => w.id === id);
}

/**
 * 장비별 공정 비교: 그 작품 스캔 ÷ (장비 전체 스캔 ÷ 그 장비 작품 수).
 * 1.0 = 그 장비 평균. 자리마다 지나는 사람이 달라 원래 스캔 수 대신 이 값으로 순위를 매긴다.
 */
export function shareIndex(scansByWork: Record<string, number>) {
  const result: Record<string, number> = {};
  for (const device of devices) {
    const onDevice = works.filter((w) => w.deviceId === device.id);
    const total = onDevice.reduce((sum, w) => sum + (scansByWork[w.id] ?? 0), 0);
    for (const w of onDevice) {
      result[w.id] = total ? (scansByWork[w.id] ?? 0) / (total / onDevice.length) : 0;
    }
  }
  return result;
}

/** 시간대별 스캔 비중(%) 18시~24시, 이번 분기 */
export const scanHours = [
  { hour: "18시", pct: 6 },
  { hour: "19시", pct: 14 },
  { hour: "20시", pct: 21 },
  { hour: "21시", pct: 24 },
  { hour: "22시", pct: 19 },
  { hour: "23시", pct: 12 },
  { hour: "24시", pct: 4 },
];

export type Goods = {
  id: string;
  name: string;
  artistId: string;
  type: string;
  image: string;
  price: number;
  /** 서울시가 가챠용으로 산 수량 */
  cityBought: number;
  onlineStock: number;
  onlineSold: number;
  description: string;
};

const goodsSeed: [string, string, number][] = [
  ["골목 불빛 아크릴 키링", "아크릴 키링", 9_000],
  ["까치호랑이 자수 키링", "자수 키링", 14_000],
  ["달항아리 미니 오브제", "도자 소품", 15_000],
  ["창동 밤길 엽서 세트", "엽서 4장", 6_000],
  ["자개 무늬 가죽 키링", "가죽 키링", 13_000],
  ["단청 문양 스마트톡", "레진 소품", 11_000],
  ["국숫집 간판 아크릴 키링", "아크릴 키링", 9_000],
  ["보자기 매듭 키링", "자수 키링", 12_000],
  ["한지 등불 마그넷", "도자 소품", 10_000],
  ["골목 지도 스티커 팩", "스티커 6장", 6_000],
  ["시장 만두 가죽 태그", "가죽 키링", 12_000],
  ["밤하늘 레진 책갈피", "레진 소품", 8_000],
];

export const goods: Goods[] = goodsSeed.map(([name, type, price], i) => ({
  id: `g${String(i + 1).padStart(2, "0")}`,
  name,
  artistId: `b${String(i + 1).padStart(2, "0")}`,
  type,
  image: workImages[(i * 2 + 3) % workImages.length],
  price,
  cityBought: 25,
  onlineStock: 40 - (i % 4) * 6,
  onlineSold: 6 + ((i * 7) % 15),
  description: `「${alley.theme}」 테마 상품. 가챠로도 받을 수 있고 여기서 바로 살 수도 있어요.`,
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

export type Shop = {
  id: string;
  name: string;
  category: string;
  image: string;
  /** 이 금액 이상 사면 가챠 1회 */
  gachaThreshold: number;
  gachaStock: number;
  givenThisQuarter: number;
  nearDeviceId: string;
};

export const shops: Shop[] = [
  { id: "s1", name: "창동 국수집", category: "국수", image: "/demo/noodles.jpg", gachaThreshold: 15_000, gachaStock: 12, givenThisQuarter: 48, nearDeviceId: "d1" },
  { id: "s2", name: "시장만두", category: "분식", image: "/demo/mandu.jpg", gachaThreshold: 12_000, gachaStock: 9, givenThisQuarter: 41, nearDeviceId: "d2" },
  { id: "s3", name: "골목 비빔밥", category: "한식", image: "/demo/bibimbap.jpg", gachaThreshold: 20_000, gachaStock: 15, givenThisQuarter: 37, nearDeviceId: "d3" },
  { id: "s4", name: "창동 분식", category: "분식", image: "/demo/snacks.jpg", gachaThreshold: 12_000, gachaStock: 6, givenThisQuarter: 44, nearDeviceId: "d4" },
  { id: "s5", name: "모퉁이 카페", category: "카페", image: "/demo/cafe.jpg", gachaThreshold: 15_000, gachaStock: 18, givenThisQuarter: 29, nearDeviceId: "d5" },
  { id: "s6", name: "골목 꽃집", category: "꽃", image: "/demo/flowers.jpg", gachaThreshold: 20_000, gachaStock: 17, givenThisQuarter: 18, nearDeviceId: "d6" },
  { id: "s7", name: "시장 반찬가게", category: "반찬", image: "/demo/market.jpg", gachaThreshold: 15_000, gachaStock: 11, givenThisQuarter: 33, nearDeviceId: "d7" },
  { id: "s8", name: "창동 호프", category: "주점", image: "/demo/shop-1.jpg", gachaThreshold: 25_000, gachaStock: 14, givenThisQuarter: 50, nearDeviceId: "d8" },
];

export function shopById(id: string) {
  return shops.find((s) => s.id === id);
}

export type OrderItem = { id: string; qty: number; price: number };
export type Order = {
  id: string;
  at: string;
  buyer: { mode: "member" | "guest"; name: string; phone?: string };
  items: OrderItem[];
  total: number;
};

/** 시연용 지난 주문(온라인 구매). 시민 화면에서 새로 산 것은 store.ts 가 더한다 */
export const seedOrders: Order[] = [
  ["2026-12-02 21:14", "member", "정*원", [["g01", 2]]],
  ["2026-12-04 20:41", "guest", "김*나", [["w02", 1]]],
  ["2026-12-06 22:03", "member", "이*호", [["g04", 1], ["g10", 1]]],
  ["2026-12-09 19:52", "guest", "박*솔", [["g02", 1]]],
  ["2026-12-11 21:37", "member", "최*린", [["w21", 1]]],
  ["2026-12-13 20:18", "member", "한*결", [["g07", 3]]],
  ["2026-12-15 23:05", "guest", "오*은", [["w06", 1], ["g05", 1]]],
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

/** 다음 분기(2027년 1분기) 공모 접수 중 심사 대기·판정 예시 */
export type Application = {
  id: string;
  name: string;
  kind: "exhibit" | "goods";
  claimedTrack?: Track;
  age: number;
  firstShow?: string;
  soloShows: number;
  proof: string;
  note?: string;
};
export const applications: Application[] = [
  { id: "p01", name: "하윤슬", kind: "exhibit", claimedTrack: "prep", age: 23, soloShows: 0, proof: "졸업예정증명서", note: "학내 졸업전만 있음(발표로 안 셈)" },
  { id: "p02", name: "구도겸", kind: "exhibit", claimedTrack: "youth", age: 31, firstShow: "2025-05 단체전 「작은 방」", soloShows: 1, proof: "도록 PDF" },
  { id: "p03", name: "마서윤", kind: "exhibit", claimedTrack: "youth", age: 41, firstShow: "2024-09 단체전", soloShows: 0, proof: "전시 안내 링크", note: "만 39세 초과" },
  { id: "p04", name: "육지환", kind: "exhibit", claimedTrack: "youth", age: 29, firstShow: "2023-03 개인전", soloShows: 2, proof: "보도 링크", note: "개인전 2회(청년작가 아님)" },
  { id: "p05", name: "석다인", kind: "exhibit", claimedTrack: "prep", age: 34, soloShows: 0, proof: "「발표 이력 없음」 확약서", note: "비전공" },
  { id: "p06", name: "김하린", kind: "exhibit", claimedTrack: "youth", age: 22, firstShow: "2026-10 Light On Seoul 시범 분기", soloShows: 0, proof: "전시 확인서(서울시)", note: "예비작가에서 청년작가로 넘어옴" },
  { id: "p07", name: "도하빈", kind: "goods", age: 27, soloShows: 0, proof: "상품 사진 3장", note: "자개 키링" },
  { id: "p08", name: "선우림", kind: "goods", age: 25, soloShows: 0, proof: "상품 사진 4장", note: "보자기 파우치" },
];

/** 예산(골목 1곳·분기). 출처는 SPEC.md */
export const budget = {
  goboCount: 30,
  goboEach: GOBO_COLOR,
  goboTotal: 30 * GOBO_COLOR,
  goboBw: 30 * 152_600,
  /** 굿즈 키링 300개 + 굿즈 작가 30명(가정) 디자인료. 굿즈 작가 인원은 미정이고 시연 데이터는 12명 */
  goodsRange: [3_410_000, 6_710_000] as const,
  goodsArtistsAssumed: 30,
  /** 한 번만: 장비 본체(1대 95만~350만 × 대수 범위) */
  deviceOnce: [7_600_000, 52_500_000] as const,
  /** 한 번만: 가챠 기계 1대(× 가게 수) */
  gachaMachine: [500_000, 1_000_000] as const,
};

/** 서울 열린데이터광장 상권분석서비스, 2026년 2분기, 상권당·점포당 중앙값(본선 조사 R8) */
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
