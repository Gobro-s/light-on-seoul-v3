"use server";

import { alleyById } from "@/entities/bonseon/data";
import { getMe } from "@/features/auth/api/me";
import { createAdminClient } from "@/shared/supabase/admin";

export type VisitStats = {
  total: number;
  devices: number;
  /** 골목별 QR 방문 수(많은 순) */
  byAlley: { name: string; count: number }[];
  /** 골목 사이 동선: 같은 기기가 시각 순서로 다른 골목을 찍은 횟수(많은 순). 기기 식별값은 내보내지 않는다 */
  flows: { from: string; to: string; moves: number }[];
};

const PAGE = 1000; // Supabase 한 번 최대 줄 수

/** 실제 DB visits로 골목별 방문과 동선을 센다(schema.sql alley_flows와 같은 규칙). 관리자만 */
export async function getVisitStats(): Promise<VisitStats> {
  if ((await getMe())?.role !== "admin") throw new Error("관리자만 볼 수 있습니다.");
  const db = createAdminClient();
  const [{ data: alleys }, rows] = await Promise.all([db.from("alleys").select("name, code"), readVisits(db)]);
  // DB 골목 이름 → 화면 이름(본선 골목은 code로 시연 데이터 이름을 쓴다)
  const label = new Map((alleys ?? []).map((a) => [a.name, (a.code && alleyById(a.code)?.name) || a.name]));
  const nameOf = (alley: string) => label.get(alley) ?? alley;

  const byAlley = new Map<string, number>();
  const flows = new Map<string, number>();
  const last = new Map<string, string>(); // 기기별 바로 전 골목
  for (const r of rows) {
    const alley = nameOf(r.alley);
    byAlley.set(alley, (byAlley.get(alley) ?? 0) + 1);
    const prev = last.get(r.device);
    if (prev && prev !== alley) flows.set(`${prev}\u0000${alley}`, (flows.get(`${prev}\u0000${alley}`) ?? 0) + 1);
    last.set(r.device, alley);
  }
  return {
    total: rows.length,
    devices: last.size,
    byAlley: [...byAlley].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
    flows: [...flows]
      .map(([k, moves]) => {
        const [from, to] = k.split("\u0000");
        return { from, to, moves };
      })
      .sort((a, b) => b.moves - a.moves),
  };
}

/** 기기·시각 순서로 모든 방문을 읽는다(1000줄씩) */
async function readVisits(db: ReturnType<typeof createAdminClient>) {
  const out: { device: string; alley: string }[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from("visits")
      .select("device_id, surfaces(alley)")
      .order("device_id")
      .order("created_at")
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw new Error("방문 기록을 읽지 못했습니다.");
    for (const v of data) {
      const s = v.surfaces as unknown as { alley: string } | null;
      if (s) out.push({ device: v.device_id, alley: s.alley });
    }
    if (data.length < PAGE) return out;
  }
}
