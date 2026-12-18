"use client";

import Image from "next/image";
import { useMemo } from "react";
import {
  alleyById, artistById, DEVICE_SPACING_M, devicesOf, ROTATE_MIN, shopsOf, SLOTS_PER_DEVICE,
  themeSlides, trackLabel, won, worksOf, worksPerAlley,
} from "@/entities/bonseon/data";
import { slideText, themeOf, thresholdOf, useLive } from "@/shared/demo/live";
import { Icon } from "@/shared/ui";
import { AlleyMap, type MapPoint } from "@/features/admin/common/AlleyMap";
import { pointAlong } from "@/features/admin/common/geo";
import s from "@/features/admin/common/admin.module.css";

/** 1-2 골목 상세: 장비 자리, 장비별 작품 4칸, 참여 가게 */
export function AlleyDetail({ id }: { id: string }) {
  const alley = alleyById(id)!;
  const list = devicesOf(id);
  const works = worksOf(id);
  const shops = shopsOf(id);
  const live = useLive();

  const lines = useMemo(() => [{ id: alley.id, name: alley.name, path: alley.path }], [alley]);
  const points = useMemo<MapPoint[]>(() => {
    const at = (deviceId: string) => {
      const d = devicesOf(alley.id).find((x) => x.id === deviceId)!;
      return pointAlong(alley.path, d.positionM / alley.lengthM);
    };
    return [
      ...devicesOf(alley.id).map((d) => ({ id: d.id, kind: "device" as const, label: `장비 ${d.no}`, at: at(d.id) })),
      ...shopsOf(alley.id).map((sh) => ({ id: sh.id, kind: "shop" as const, label: sh.name, at: at(sh.nearDeviceId) })),
    ];
  }, [alley]);

  const raw = alley.lengthM / DEVICE_SPACING_M;
  const gap = alley.lengthM / (list.length - 1);

  return (
    <div className={s.screen}>
      <dl className={s.stats}>
        <div className={s.stat}>
          <dt>귀갓길</dt>
          <dd>{alley.route}</dd>
          <small>{alley.dong}</small>
        </div>
        <div className={s.stat}>
          <dt>길이</dt>
          <dd>{alley.lengthM}m</dd>
          <small>장비 사이 {gap.toFixed(1)}m</small>
        </div>
        <div className={s.stat}>
          <dt>장비</dt>
          <dd>{list.length}대</dd>
          <small>고보판 {list.length * SLOTS_PER_DEVICE}장</small>
        </div>
        <div className={s.stat}>
          <dt>전시 작품</dt>
          <dd>{worksPerAlley(id)}점</dd>
          <small>테마·QR 안내 2칸 제외</small>
        </div>
        <div className={`${s.stat} ${s.statWide}`}>
          <dt>상권</dt>
          <dd className={s.statText}>{alley.zones.map((z) => z.name).join(" · ")}</dd>
          <small>
            {alley.zones.map((z) => `${z.kind} 점포 ${z.stores}곳(야간 관련 ${z.nightStores}곳)`).join(" · ")}
          </small>
        </div>
      </dl>

      <p className={s.ruleLine}>
        장비 대수 = {alley.lengthM}m ÷ {DEVICE_SPACING_M}m = {raw.toFixed(1)} → 올림 {Math.ceil(raw)} + 1 = <b>{list.length}대</b>. 장비 1대에
        고보판 {SLOTS_PER_DEVICE}장이 {ROTATE_MIN}분마다 바뀝니다.
      </p>

      <div className={s.split}>
        <div className={s.mapCard}>
          <AlleyMap lines={lines} points={points} names={false} label={`${alley.name} 장비 ${list.length}대와 참여 가게 자리`} />
        </div>
        <section className={s.section} aria-labelledby="shop-head">
          <div className={s.sectionHead}>
            <h2 id="shop-head">참여 가게 {shops.length}곳</h2>
            <p>테마 「{themeOf(alley, live)}」</p>
          </div>
          <ul className={s.shopList}>
            {shops.map((sh) => {
              const d = list.find((x) => x.id === sh.nearDeviceId)!;
              return (
                <li key={sh.id} className={s.shop}>
                  <Image src={sh.image} alt="" width={64} height={64} className={s.thumb} />
                  <span className={s.shopBody}>
                    <b>{sh.name}</b>
                    <small>
                      {sh.category} · 가게 앞 장비 {d.no}번({d.positionM}m)
                    </small>
                    <small>{won(thresholdOf(sh, live))} 이상 사면 뽑기 1회</small>
                  </span>
                  <span className={s.shopCount}>
                    <small>뽑기 지급</small>
                    <b>{live ? `${live.gachaGiven[sh.id]}회` : "-"}</b>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <section className={s.section} aria-labelledby="dev-head">
        <div className={s.sectionHead}>
          <h2 id="dev-head">장비별 작품</h2>
          <p>
            장비 {list.length}대 × {SLOTS_PER_DEVICE}칸. 마지막 장비의 3·4번 칸은 테마 안내와 QR 안내입니다
          </p>
        </div>
        <ol className={s.devices}>
          {list.map((d) => (
            <li key={d.id} className={s.device}>
              <div className={s.deviceHead}>
                <b>장비 {String(d.no).padStart(2, "0")}</b>
                <small>{d.positionM}m</small>
              </div>
              <ol className={s.slots}>
                {Array.from({ length: SLOTS_PER_DEVICE }, (_, k) => k + 1).map((slot) => {
                  const w = works.find((x) => x.deviceId === d.id && x.slot === slot);
                  const guide = themeSlides.find((t) => t.deviceId === d.id && t.slot === slot);
                  if (w) {
                    const artist = artistById(w.artistId)!;
                    return (
                      <li key={slot} className={s.slot}>
                        <Image src={w.image} alt="" width={40} height={40} className={s.slotImg} />
                        <span>
                          <b>{w.title}</b>
                          <small>
                            {artist.name} · {trackLabel[artist.track!]}
                          </small>
                        </span>
                      </li>
                    );
                  }
                  return (
                    <li key={slot} className={`${s.slot} ${s.slotGuide}`}>
                      <span className={s.slotImg} aria-hidden="true">
                        <Icon name={slot === 3 ? "조명" : "QR"} size={20} />
                      </span>
                      <span>
                        <b>{guide?.title ?? "빈 칸"}</b>
                        <small>{guide && slideText(guide, live)}</small>
                      </span>
                    </li>
                  );
                })}
              </ol>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
