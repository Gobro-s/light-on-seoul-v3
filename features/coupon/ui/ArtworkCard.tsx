import { Button, Tag } from "@/shared/ui";
import type { Surface } from "../model/types";
import s from "./coupon.module.css";

const MEDIUM_LABEL = { 이미지: "그림", 영상: "영상" } as const;

/** QR을 찍은 가로등형 장비가 지금 송출 중인 작품. 영상 작품은 소리 없이 반복 재생한다. 빈 자리나 관리자가 끈 자리는 안내만 보인다. (요구사항 V-1) */
export function ArtworkCard({ surface }: { surface: Surface }) {
  const art = surface.artwork;
  if (surface.stopped || !art) {
    return (
      <section className={s.card}>
        <p className={s.muted}>{surface.stopped ? "지금은 이 자리의 전시를 쉬고 있습니다." : "아직 송출 중인 작품이 없습니다."}</p>
      </section>
    );
  }
  return (
    <section className={s.card} aria-labelledby="artwork-title">
      {art.medium === "영상" && art.video_url ? (
        // 파일을 못 불러와도 poster(대표 그림)는 보인다
        <video className={s.artImage} src={art.video_url} poster={art.image_url} autoPlay muted loop playsInline aria-label={art.title} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- 작가가 올린 그림 주소가 여러 곳이라 next/image 설정 대신 그대로 쓴다
        <img className={s.artImage} src={art.image_url} alt={art.title} />
      )}
      <div className={s.artMeta}>
        <p className={s.tags}>
          <Tag tone="accent">빛의 길 {surface.seq}번째</Tag>
          <Tag tone="muted">{MEDIUM_LABEL[art.medium]}</Tag>
        </p>
        <h2 id="artwork-title" className={s.artTitle}>{art.title}</h2>
        <p className={s.muted}>{art.artist_name}</p>
      </div>
      {art.description.ko && <p>{art.description.ko}</p>}
      {art.portfolio_url && (
        <Button href={art.portfolio_url} mode="outlined" full target="_blank" rel="noopener">
          {art.artist_name} 포트폴리오 보기
        </Button>
      )}
    </section>
  );
}
