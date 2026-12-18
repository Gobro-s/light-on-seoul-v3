// 서버에서 QR 면 하나의 화면 데이터를 읽는다. 방문객 권한(공개 키)으로 읽으므로 걸린 작품과 공개 표만 보인다.
import { createClient } from "@/shared/supabase/server";
import { pickNearbyShops } from "../model/nearby";
import type { Shop, Surface } from "../model/types";

export async function getSurfaceView(id: number): Promise<{ surface: Surface; shops: Shop[] } | null> {
  if (!Number.isInteger(id) || id < 1) return null;
  const db = await createClient();
  const [surfaceRes, shopsRes] = await Promise.all([
    db.from("surfaces")
      .select("id, alley, seq, stopped, artwork:artworks(id, title, artist_name, medium, image_url, video_url, portfolio_url, description)")
      .eq("id", id)
      .maybeSingle(),
    db.from("shops").select("id, name, alley, discount, minutes, voucher, open").eq("open", true),
  ]);
  if (surfaceRes.error) throw surfaceRes.error;
  if (shopsRes.error) throw shopsRes.error;
  if (!surfaceRes.data) return null;
  const surface = surfaceRes.data as unknown as Surface;
  return { surface, shops: pickNearbyShops(shopsRes.data as Shop[], surface.alley) };
}
