"use client";

import Link from "next/link";
import { useState } from "react";
import { alleyById, artistById, trackLabel, won, works, type Work } from "@/entities/bonseon/data";
import { Icon, TextField, useInfinite } from "@/shared/ui";
import { AlleyChips, Thumb } from "./parts";
import { useHash } from "./store";
import { workImage } from "./model/workImage";
import s from "./s.module.css";

const PAGE = 10;

/** 작품 314점을 골목 고르기·검색으로 좁혀 보는 목록. saleOnly면 판매 중인 작품만 */
export function WorkList({ items = works, saleOnly = false }: { items?: readonly Work[]; saleOnly?: boolean }) {
  const hash = useHash();
  const [picked, setPicked] = useState<string | null>(null);
  const alley = picked ?? (alleyById(hash) ? hash : "all");
  const [query, setQuery] = useState("");
  const q = query.trim();

  const list = items.filter((w) => {
    if (alley !== "all" && w.alleyId !== alley) return false;
    if (saleOnly && w.price === 0) return false;
    return !q || w.title.includes(q) || (artistById(w.artistId)?.name.includes(q) ?? false);
  });
  const [shown, more] = useInfinite(list.length, PAGE, `${alley}|${q}`);

  return (
    <>
      <div className={s.filters}>
        <div className={s.searchField}>
          <TextField
            label="작품·작가 찾기"
            placeholder="예: 가로등"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <span className={s.searchIcon}><Icon name="검색" /></span>
        </div>
        <AlleyChips value={alley} all={false} onChange={(id) => setPicked(id === alley ? "all" : id)} />
      </div>
      <p className={s.caption} aria-live="polite">
        {alley === "all" ? "테마길 5곳" : alleyById(alley)?.name} {saleOnly ? "판매 중인 작품" : "작품"} {list.length}점
      </p>
      {list.length === 0 ? (
        <p className={s.empty}>찾는 작품이 없습니다. 다른 낱말로 검색할 수 있습니다.</p>
      ) : (
        <ul className={s.workGrid}>
          {list.slice(0, shown).map((w) => {
            const artist = artistById(w.artistId)!;
            return (
              <li key={w.id}>
                <Link href={`/s/${w.id}?from=app`} className={s.row}>
                  <Thumb src={workImage(w)} size="list" />
                  <span className={s.rowText}>
                    <b>{w.title}</b>
                    <span>
                      {artist.name} · {trackLabel[artist.track!]}
                    </span>
                    {saleOnly && <span className={s.rowPrice}>{won(w.price)}</span>}
                  </span>
                  <Icon name="다음" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {more}
    </>
  );
}
