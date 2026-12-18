import { Tag } from "@/shared/ui";
import type { Surface } from "../model/types";
import s from "./coupon.module.css";

/** QR을 찍은 면에 걸린 작품. 빈 면이나 관리자가 끈 면은 안내만 보인다. (요구사항 V-1) */
export function ArtworkCard({ surface }: { surface: Surface }) {
  const art = surface.artwork;
  if (surface.stopped || !art) {
    return (
      <section className={s.card}>
        <p className={s.muted}>{surface.stopped ? "지금은 이 자리의 전시를 쉬고 있습니다." : "아직 작품이 걸리지 않은 자리입니다."}</p>
      </section>
    );
  }
  return (
    <section className={s.card} aria-labelledby="artwork-title">
      {/* eslint-disable-next-line @next/next/no-img-element -- 작가가 올린 그림 주소가 여러 곳이라 next/image 설정 대신 그대로 쓴다 */}
      <img className={s.artImage} src={art.image_url} alt={art.title} />
      <div className={s.artMeta}>
        <Tag tone="accent">{surface.alley} · {surface.kind}</Tag>
        <h2 id="artwork-title" className={s.artTitle}>{art.title}</h2>
        <p className={s.muted}>{art.artist_name}</p>
      </div>
      {art.description.ko && <p>{art.description.ko}</p>}
    </section>
  );
}
