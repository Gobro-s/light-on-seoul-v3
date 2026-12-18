"use client";

import Link from "next/link";
import { alleyById, artistById, trackLabel, works } from "@/entities/bonseon/data";
import { Tag } from "@/shared/ui";
import { CitizenPage, Thumb } from "./parts";
import s from "./citizen.module.css";

/** 작가 포트폴리오: QR 작품 화면에서 작가를 눌러 한 단계 들어오는 곳. 이번 분기 작품을 모아 보여 준다 */
export function ArtistScreen({ artistId }: { artistId: string }) {
  const artist = artistById(artistId)!;
  const mine = works.filter((w) => w.artistId === artist.id);
  return (
    <CitizenPage title="작가 포트폴리오" tab="작품" back>
      <section className={s.card} aria-labelledby="who">
        <div className={s.cardHead}>
          <h2 id="who" className={s.h3}>
            {artist.name}
          </h2>
          <Tag tone="accent">{artist.kind === "goods" ? "굿즈 작가" : trackLabel[artist.track!]}</Tag>
        </div>
        <p className={s.caption}>
          {artist.field}
          {artist.school ? ` · ${artist.school}` : ""} · {artist.quarters === 1 ? "이번 분기 첫 참여" : `${artist.quarters}분기째 참여`}
        </p>
        {artist.alleyId && <p className={s.body}>{alleyById(artist.alleyId)?.name} 전시</p>}
      </section>

      <section aria-labelledby="works">
        <h2 id="works" className={s.h3}>
          작품 {mine.length}점
        </h2>
        <div className={s.strip}>
          {mine.map((w) => (
            <Link key={w.id} href={`/s/${w.id}?from=app`} className={s.tile}>
              <Thumb src={w.image} />
              <b>{w.title}</b>
              <span>{w.medium}</span>
            </Link>
          ))}
        </div>
      </section>
    </CitizenPage>
  );
}
