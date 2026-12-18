"use client";

import { alleyById, artistById, artistWorks, devices, district, quarter, trackLabel } from "@/entities/bonseon/data";
import { themeOf, useLive } from "@/shared/demo/live";
import { Button } from "@/shared/ui";
import s from "@/features/admin/common/admin.module.css";

/** 1-5 인쇄용 전시 확인서. 발급 서울특별시 */
export function Certificate({ artistId }: { artistId: string }) {
  const live = useLive();
  const artist = artistById(artistId)!;
  const mine = artistWorks(artistId);
  const alley = alleyById(artist.alleyId!)!;
  const device = devices.find((d) => d.id === mine[0].deviceId)!;
  const solo = live?.soloPicks.includes(artistId);
  const prep = artist.track === "prep";

  return (
    <div className={s.screen}>
    <article className={s.cert} aria-labelledby="cert-title">
      <p className={s.certNo}>
        확인서 번호 LOS-{quarter.id}-{artist.id}
      </p>
      <h2 id="cert-title">전시 확인서</h2>
      <dl className={s.certRows}>
        <div>
          <dt>성명</dt>
          <dd>{artist.name}</dd>
        </div>
        <div>
          <dt>갈래</dt>
          <dd>
            전시 작가 · {trackLabel[artist.track!]} · {artist.field}
          </dd>
        </div>
        <div>
          <dt>작품</dt>
          <dd>
            {mine.map((w) => `"${w.title}"`).join(" ")}
            <small>
              {mine[0].medium} · {mine.length}점
            </small>
          </dd>
        </div>
        <div>
          <dt>골목</dt>
          <dd>
            {district} {alley.name}
            <small>
              {alley.route} 구간 바닥 · 장비 {device.no}번 · 테마 &quot;{themeOf(alley, live)}&quot;
            </small>
          </dd>
        </div>
        <div>
          <dt>기간</dt>
          <dd>
            {quarter.label} {quarter.period}
          </dd>
        </div>
        {solo && (
          <div>
            <dt>골목 개인전</dt>
            <dd>
              {alley.name} 골목 개인전 {quarter.soloWeeks}
              <small>QR 스캔 상위 우수작가</small>
            </dd>
          </div>
        )}
      </dl>
      <p className={s.certText}>위 작가의 작품을 Light On Seoul 골목 바닥 전시에서 위와 같이 전시함을 확인합니다.</p>
      {prep && (
        <p className={s.certFirst}>
          이 전시가 첫 발표 이력이 됩니다.
          {artist.age <= 39 && " 다음 분기부터 청년작가로 지원할 수 있습니다."}
        </p>
      )}
      <p className={s.certIssuer}>발급 서울특별시</p>
      <p className={s.certDemo}>시연 데이터로 만든 확인서입니다.</p>
    </article>
    </div>
  );
}

export function PrintButton() {
  return (
    <Button size="small" onClick={() => window.print()}>
      인쇄
    </Button>
  );
}
