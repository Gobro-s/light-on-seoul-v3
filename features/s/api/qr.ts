// 작품 QR 화면(/s/w…)의 데이터. 팀 DB를 먼저 읽고, DB에 그 작품이 없으면(본선 데이터를 아직 안 넣었거나 표가 없으면)
// 시연 데이터 파일(entities/bonseon/data.ts)로 같은 모양을 만든다. 화면은 어느 쪽인지 몰라도 된다.
import { alleyById, artistById, devices, shopsOf, workById, worksOf, type Alley, type Artist, type Device, type Shop, type Work } from "@/entities/bonseon/data";
import { createAdminClient } from "@/shared/supabase/admin";

export type SameAlleyWork = Pick<Work, "id" | "title" | "image" | "deviceId"> & { artistName: string };

export type QrView = {
  source: "db" | "demo";
  /** DB 장비(면) 번호. 방문 기록(record_visit)에 쓴다. 시연 데이터면 null */
  surfaceId: number | null;
  work: Work;
  artist: Pick<Artist, "id" | "name" | "field" | "school" | "quarters" | "track">;
  alley: Alley;
  device: Device;
  shops: Pick<Shop, "id" | "name" | "category" | "discount">[];
  sameAlley: SameAlleyWork[];
};

export async function getQrView(code: string): Promise<QrView | null> {
  if (!/^w\d+$/.test(code)) return null;
  try {
    const fromDb = await loadFromDb(code);
    if (fromDb) return fromDb;
  } catch (e) {
    console.warn("QR: DB를 읽지 못해 시연 데이터로 보여 줍니다.", e instanceof Error ? e.message : e);
  }
  return loadFromDemo(code);
}

function loadFromDemo(code: string): QrView | null {
  const work = workById(code);
  if (!work) return null;
  const artist = artistById(work.artistId)!;
  return {
    source: "demo",
    surfaceId: null,
    work,
    artist,
    alley: alleyById(work.alleyId)!,
    device: devices.find(d => d.id === work.deviceId)!,
    shops: shopsOf(work.alleyId),
    sameAlley: worksOf(work.alleyId).map(w => ({ id: w.id, title: w.title, image: w.image, deviceId: w.deviceId, artistName: artistById(w.artistId)?.name ?? "" })),
  };
}

// 방문객에게 보이는 칸만 고른다. 서버 키로 읽지만(본선 작품은 장비 칸에 걸려 있어 방문객 권한으로 안 보인다) 화면에 나가는 것은 공개 정보뿐이다.
// shortcut: 서버 키로 읽는다. 방문객 권한으로 본선 작품·작가를 읽게 RLS를 열면 공개 키로 바꾼다.
async function loadFromDb(code: string): Promise<QrView | null> {
  const db = createAdminClient();
  const { data: art, error } = await db
    .from("artworks")
    .select("id, code, title, artist_code, image_url, description, technique, price, edition, scans, surface_slots(slot, surfaces(id, code, seq, position_m, alley))")
    .eq("code", code)
    .maybeSingle();
  if (error) throw error;
  type Slot = { slot: number; surfaces: { id: number; code: string; seq: number; position_m: number; alley: string } | null };
  const slot = (art?.surface_slots as unknown as Slot[] | undefined)?.find(x => x.surfaces);
  if (!art || !slot?.surfaces) return null;
  const surface = slot.surfaces;

  const [alleyRes, artistRes, shopsRes, sameRes] = await Promise.all([
    db.from("alleys").select("code, name, dong, zones, route, length_m, theme, path").eq("name", surface.alley).single(),
    db.from("artists").select("code, name, field, school, quarters, track").eq("code", art.artist_code).single(),
    db.from("shops").select("code, name, category, discount").eq("alley", surface.alley).not("code", "is", null).order("code"),
    db.from("surfaces").select("code, surface_slots(slot, artworks(code, title, image_url, artist_name))").eq("alley", surface.alley).not("code", "is", null).order("seq"),
  ]);
  for (const r of [alleyRes, artistRes, shopsRes, sameRes]) if (r.error) throw r.error;
  const a = alleyRes.data!, who = artistRes.data!;

  const alley: Alley = {
    id: a.code, name: a.name, dong: a.dong, zones: a.zones, route: a.route, lengthM: a.length_m, theme: a.theme,
    tag: alleyById(a.code)?.tag ?? "",   // 테마 갈래는 DB에 없어 시연 데이터에서
    path: (a.path as [number, number][]).map(([lng, lat]) => [lat, lng]),   // DB는 [경도, 위도], 화면은 [위도, 경도]
  };
  type SameRow = { code: string; surface_slots: { slot: number; artworks: { code: string; title: string; image_url: string; artist_name: string } | null }[] };
  const sameAlley = (sameRes.data as unknown as SameRow[]).flatMap(sf =>
    [...sf.surface_slots].sort((x, y) => x.slot - y.slot).flatMap(s => s.artworks
      ? [{ id: s.artworks.code, title: s.artworks.title, image: s.artworks.image_url, deviceId: sf.code, artistName: s.artworks.artist_name }]
      : []));

  return {
    source: "db",
    surfaceId: surface.id,
    work: {
      id: art.code, title: art.title, artistId: art.artist_code, alleyId: a.code, deviceId: surface.code, slot: slot.slot,
      image: art.image_url, medium: art.technique ?? "", description: (art.description as { ko?: string })?.ko ?? "",
      price: art.price, edition: art.edition ?? "", scans: art.scans,
    },
    artist: { id: who.code, name: who.name, field: who.field ?? "", school: who.school ?? undefined, quarters: who.quarters, track: who.track === "예비" ? "prep" : who.track === "청년" ? "youth" : undefined },
    alley,
    device: { id: surface.code, alleyId: a.code, no: surface.seq, positionM: surface.position_m },
    shops: (shopsRes.data ?? []).map(s => ({ id: s.code, name: s.name, category: s.category ?? "", discount: s.discount ?? "" })),
    sameAlley,
  };
}
