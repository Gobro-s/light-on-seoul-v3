// 방문 기록. QR을 열 때 장비(면) 번호와 기기 번호를 DB visits에 쌓는다. 관리자가 alley_flows()로 골목 사이 동선을 본다.
import { createClient } from "@/shared/supabase/client";

export async function recordVisit(surfaceId: number, deviceId: string) {
  const { error } = await createClient().rpc("record_visit", { p_surface: surfaceId, p_device: deviceId });
  if (error) throw error;
}
