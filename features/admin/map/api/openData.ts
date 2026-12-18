// 테마길 고르기 지도에 겹치는 서울 열린데이터광장 OpenAPI. 서버에서만 부른다(키는 SEOUL_OPENAPI_KEY, 주소가 http라 브라우저에서 못 부름).
// 가로등 위치(streetligthPos, 철자는 서울시 그대로), 안심귀갓길(tbSafeReturnRouteLink), 상권 영역(TbgisTrdarRelm), 상권 점포(VwsmTrdarStorQq).
// 귀갓길 선과 상권 모양은 API에 좌표가 없어(속성만 줌) 조사 때 옮긴 entities/bonseon/publicData.ts를 그대로 쓰고, 숫자만 API로 채운다.
import { cacheLife } from "next/cache";
import { meters, pointAlong } from "@/entities/bonseon/data";
import { candidates, publicZones, routeSegs } from "@/entities/bonseon/publicData";

export type OpenData = {
  /** 지도 범위 안 가로등 [위도, 경도] */
  lights: [number, number][];
  /** 귀갓길 이름(예: 도봉안심10) → 보안등·CCTV·안심벨 수 */
  routes: Record<string, { lamps: number; cctv: number; bells: number }>;
  /** 상권 코드 → 점포 수(최신 분기) */
  stores: Record<string, number>;
  /** 점포 수 기준 분기. 예: 20262 */
  quarter: string;
  /** 후보 골목(길 이름) → 귀갓길 선에서 NEAR_M 안의 가로등 수. 적을수록 어두운 골목 */
  lightsNear: Record<string, number>;
  /** 도봉구 상권 수(상권 영역 API) */
  dobongZones: number;
};

const BASE = "http://openapi.seoul.go.kr:8088";
const PAGE = 1000; // API 한 번에 최대 1000건
/** 골목 선에서 이 거리(m) 안의 가로등을 그 골목 가로등으로 센다 */
export const NEAR_M = 25;

type Row = Record<string, string | number>;

async function rows(service: string, start: number, end: number, ...args: string[]): Promise<{ total: number; row: Row[] }> {
  const key = process.env.SEOUL_OPENAPI_KEY?.trim();
  if (!key) throw new Error("SEOUL_OPENAPI_KEY가 없습니다.");
  const path = [key, "json", service, start, end, ...args.map(encodeURIComponent)].join("/");
  const res = await fetch(`${BASE}/${path}/`);
  if (!res.ok) throw new Error(`${service} 응답 ${res.status}`);
  const body = await res.json();
  const data = body[service];
  if (!data) {
    if (body.RESULT?.CODE === "INFO-200") return { total: 0, row: [] }; // 해당 데이터 없음
    throw new Error(`${service}: ${body.RESULT?.MESSAGE ?? "알 수 없는 응답"}`);
  }
  return { total: Number(data.list_total_count), row: data.row ?? [] };
}

/** 지도에 그리는 범위(상권·귀갓길을 모두 담는 상자)에서 사방 약 400m 더 */
function box() {
  const pts = [...publicZones.flatMap((z) => z.ring), ...routeSegs.flatMap((s) => s.path)];
  const lats = pts.map((p) => p[0]);
  const lngs = pts.map((p) => p[1]);
  const m = 0.004;
  return { s: Math.min(...lats) - m, n: Math.max(...lats) + m, w: Math.min(...lngs) - m, e: Math.max(...lngs) + m };
}

async function lights() {
  const first = await rows("streetligthPos", 1, PAGE);
  const rest = await Promise.all(
    Array.from({ length: Math.ceil(first.total / PAGE) - 1 }, (_, i) => rows("streetligthPos", (i + 1) * PAGE + 1, (i + 2) * PAGE)),
  );
  const b = box();
  return [first, ...rest]
    .flatMap((r) => r.row)
    .map((r) => [Number(r.LAT), Number(r.LOT)] as [number, number])
    .filter(([lat, lng]) => lat >= b.s && lat <= b.n && lng >= b.w && lng <= b.e);
}

async function routes() {
  const { row } = await rows("tbSafeReturnRouteLink", 1, PAGE); // 서울 전체 362개라 한 번에
  const n = (v: string | number) => Number(v) || 0;
  return Object.fromEntries(
    row
      .filter((r) => String(r.SGG_NM).includes("도봉구"))
      .map((r) => [String(r.ASG_NM), { lamps: n(r.LAMP_CNT), cctv: n(r.CCTV_CNT), bells: n(r.BELL_CNT) }]),
  );
}

async function stores() {
  // 첫 줄이 최신 분기(내림차순으로 준다)
  const latest = await rows("VwsmTrdarStorQq", 1, 1);
  const quarter = String(latest.row[0]?.STDR_YYQU_CD ?? "");
  const counts = await Promise.all(
    publicZones.map(async (z) => {
      const { row } = await rows("VwsmTrdarStorQq", 1, 100, quarter, z.code); // 업종이 100개 아래
      return [z.code, row.reduce((sum, r) => sum + Number(r.STOR_CO), 0)] as const;
    }),
  );
  return { quarter, stores: Object.fromEntries(counts) };
}

async function dobongZones() {
  const { total } = await rows("TbgisTrdarRelm", 1, 1);
  const all = await Promise.all(
    Array.from({ length: Math.ceil(total / PAGE) }, (_, i) => rows("TbgisTrdarRelm", i * PAGE + 1, (i + 1) * PAGE)),
  );
  return all.flatMap((r) => r.row).filter((r) => r.SIGNGU_CD_NM === "도봉구").length;
}

/** 골목 선을 5m마다 찍어 그 점들에서 NEAR_M 안에 있는 가로등을 센다 */
function countNear(lights: [number, number][]) {
  return Object.fromEntries(
    candidates.map((c) => {
      const marks = c.segs.flatMap((sg) => {
        const steps = Math.max(1, Math.ceil(sg.lengthM / 5));
        return Array.from({ length: steps + 1 }, (_, i) => pointAlong(sg.path, i / steps));
      });
      return [c.street, lights.filter((l) => marks.some((m) => meters(l, m) <= NEAR_M)).length];
    }),
  );
}

/** 네 API를 한꺼번에 읽는다. 하루 동안 다시 부르지 않는다(가로등 1.9만 건을 20번 나눠 받음) */
async function load(): Promise<OpenData> {
  "use cache";
  cacheLife("days");
  const [l, r, st, dz] = await Promise.all([lights(), routes(), stores(), dobongZones()]);
  return { lights: l, routes: r, ...st, lightsNear: countNear(l), dobongZones: dz };
}

/** 실패하면 null: 지도는 조사 자료만으로 그린다. 실패는 캐시하지 않아 다음에 다시 부른다 */
export async function getOpenData(): Promise<OpenData | null> {
  try {
    return await load();
  } catch (e) {
    console.warn("서울 열린데이터 API를 읽지 못해 조사 자료만 보여 줍니다.", e instanceof Error ? e.message : e);
    return null;
  }
}

// ───────── 실시간 혼잡도(서울시 실시간 도시데이터 citydata_ppltn). 서울시가 정한 핫스팟만 준다: 도봉구 근처는 아래 두 곳
export type Crowd = {
  code: string;
  name: string;
  /** 표시 자리 [위도, 경도]: API에 좌표가 없어 역 자리로 둔다 */
  at: [number, number];
  /** 여유 · 보통 · 약간 붐빔 · 붐빔 */
  level: string;
  min: number;
  max: number;
  /** 기준 시각. 예: 2026-12-19 05:20 */
  time: string;
};

const HOTSPOTS: Pick<Crowd, "code" | "name" | "at">[] = [
  { code: "POI070", name: "쌍문역", at: [37.648514, 127.034706] },
  { code: "POI079", name: "창동 신경제 중심지", at: [37.653166, 127.047731] },
];

/** 5분마다 바뀌는 값이라 몇 분만 캐시한다 */
async function loadCrowd(): Promise<Crowd[]> {
  "use cache";
  cacheLife("minutes");
  const key = (process.env.SEOUL_CITYDATA_KEY ?? process.env.SEOUL_OPENAPI_KEY)?.trim();
  if (!key) throw new Error("SEOUL_CITYDATA_KEY가 없습니다.");
  return Promise.all(
    HOTSPOTS.map(async (h) => {
      const res = await fetch(`${BASE}/${key}/json/citydata_ppltn/1/5/${h.code}`);
      const row = (await res.json())["SeoulRtd.citydata_ppltn"]?.[0];
      if (!row) throw new Error(`${h.name} 혼잡도 응답 없음`);
      return { ...h, level: row.AREA_CONGEST_LVL, min: Number(row.AREA_PPLTN_MIN), max: Number(row.AREA_PPLTN_MAX), time: row.PPLTN_TIME };
    }),
  );
}

export async function getCrowd(): Promise<Crowd[] | null> {
  try {
    return await loadCrowd();
  } catch (e) {
    console.warn("실시간 혼잡도를 읽지 못했습니다.", e instanceof Error ? e.message : e);
    return null;
  }
}
