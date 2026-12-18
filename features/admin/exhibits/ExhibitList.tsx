"use client";

import Link from "next/link";
import { useState } from "react";
import { alleys, artists, artistWorks, devices, quarter, trackLabel, type Track } from "@/entities/bonseon/data";
import { useLive } from "@/shared/demo/live";
import { Button, Chip, Icon, Tag, TextField } from "@/shared/ui";
import s from "@/features/admin/common/admin.module.css";

const PAGE = 48;
const rows = artists
  .filter((a) => a.kind === "exhibit")
  .map((a) => {
    const mine = artistWorks(a.id);
    return { artist: a, mine, alley: alleys.find((x) => x.id === a.alleyId)!, device: devices.find((d) => d.id === mine[0].deviceId)! };
  });

/** 1-5 전시 확인서: 이번 분기 전시 작가 목록(골목·갈래 거르기, 이름 검색) */
export function ExhibitList() {
  const live = useLive();
  const [alley, setAlley] = useState("all");
  const [track, setTrack] = useState<"all" | Track>("all");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);

  const q = query.trim();
  const list = rows.filter(
    (r) => (alley === "all" || r.alley.id === alley) && (track === "all" || r.artist.track === track) && (!q || r.artist.name.includes(q)),
  );
  const solo = new Set(live?.soloPicks ?? []);
  const reset = (fn: () => void) => () => {
    fn();
    setShown(PAGE);
  };

  return (
    <div className={s.screen}>
      <div className={`${s.card} ${s.filters}`}>
        <div className={s.filterRow}>
          <span className={s.filterLabel}>골목</span>
          <div className={s.chips} role="group" aria-label="골목">
            <Chip selected={alley === "all"} onClick={reset(() => setAlley("all"))}>
              전체
            </Chip>
            {alleys.map((a) => (
              <Chip key={a.id} selected={alley === a.id} onClick={reset(() => setAlley(a.id))}>
                {a.name}
              </Chip>
            ))}
          </div>
        </div>
        <div className={s.filterRow}>
          <span className={s.filterLabel}>작가 구분</span>
          <div className={s.chips} role="group" aria-label="작가 구분">
            {(["all", "prep", "youth"] as const).map((t) => (
              <Chip key={t} selected={track === t} onClick={reset(() => setTrack(t))}>
                {t === "all" ? "전체" : trackLabel[t].replace("작가", "")}
              </Chip>
            ))}
          </div>
        </div>
        <div className={s.search}>
          <TextField label="이름 검색" placeholder="예: 김하린" value={query} onChange={(e) => {
              setQuery(e.target.value);
              setShown(PAGE);
            }} />
        </div>
      </div>

      <section className={s.section} aria-labelledby="list-head">
        <div className={s.sectionHead}>
          <h2 id="list-head">전시 작가 {list.length}명</h2>
          <p>
            {quarter.period} · 누르면 인쇄용 확인서가 열립니다
          </p>
        </div>
        {list.length === 0 ? (
          <p className={`${s.card} ${s.note}`}>조건에 맞는 작가가 없습니다.</p>
        ) : (
          <ul className={s.people}>
            {list.slice(0, shown).map(({ artist, mine, alley: al, device }) => (
              <li key={artist.id}>
                <Link href={`/admin/exhibits/${artist.id}`} className={s.person}>
                  <span className={s.personHead}>
                    <b>{artist.name}</b>
                    <Tag tone={artist.track === "prep" ? "accent" : "muted"}>{trackLabel[artist.track!]}</Tag>
                    {solo.has(artist.id) && <Tag tone="inverse">골목 개인전</Tag>}
                  </span>
                  <span className={s.personWork}>작품 {mine.length}점 · {artist.field}</span>
                  <small>
                    {al.name} · 장비 {device.no}번
                  </small>
                  <span className={s.personGo} aria-hidden="true">
                    <Icon name="다음" size={20} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {list.length > shown && (
          <Button mode="neutral" onClick={() => setShown(shown + PAGE)} className={s.more}>
            더 보기 ({list.length - shown}명 남음)
          </Button>
        )}
      </section>
    </div>
  );
}
