"use client";

import Link from "next/link";
import { useState } from "react";
import { alleyById, artistById, devices, trackLabel, won, works } from "@/entities/bonseon/data";
import { Button, TextField } from "@/shared/ui";
import { AlleyChips, Thumb } from "./parts";
import { useHash } from "./store";
import { workImage } from "./images";
import s from "./citizen.module.css";

const PAGE = 30;

/** 작품 314점을 골목 고르기·검색으로 좁혀 보는 목록. saleOnly면 판매 중인 작품만 */
export function WorkList({ saleOnly = false }: { saleOnly?: boolean }) {
  const hash = useHash();
  const [picked, setPicked] = useState<string | null>(null);
  const alley = picked ?? (alleyById(hash) ? hash : "all");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);
  const q = query.trim();

  const list = works.filter((w) => {
    if (alley !== "all" && w.alleyId !== alley) return false;
    if (saleOnly && w.price === 0) return false;
    return !q || w.title.includes(q) || (artistById(w.artistId)?.name.includes(q) ?? false);
  });

  return (
    <>
      <div className={s.filters}>
        <TextField
          label="작품·작가 찾기"
          hint="예: 가로등"
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShown(PAGE);
          }}
        />
        <AlleyChips
          value={alley}
          onChange={(id) => {
            setPicked(id);
            setShown(PAGE);
          }}
        />
      </div>
      <p className={s.caption} aria-live="polite">
        {alley === "all" ? "테마길 5곳" : alleyById(alley)?.name} {saleOnly ? "판매 중인 작품" : "작품"} {list.length}점
      </p>
      {list.length === 0 ? (
        <p className={s.empty}>찾는 작품이 없습니다. 다른 낱말로 찾아 보십시오.</p>
      ) : (
        <ul className={s.workGrid}>
          {list.slice(0, shown).map((w) => {
            const artist = artistById(w.artistId)!;
            const no = devices.find((d) => d.id === w.deviceId)?.no;
            return (
              <li key={w.id}>
                <Link href={`/citizen/q/${w.id}?from=app`} className={s.row}>
                  <Thumb src={workImage(w.id)} size={72} />
                  <span className={s.rowText}>
                    <b>{w.title}</b>
                    <span>
                      {artist.name} · {trackLabel[artist.track!]}
                    </span>
                    <span>
                      {alleyById(w.alleyId)?.name} {no}번 장비
                    </span>
                  </span>
                  <span className={w.price ? s.rowEnd : s.rowEndMuted}>{w.price ? won(w.price) : "전시만"}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {list.length > shown && (
        <Button mode="neutral" full onClick={() => setShown(shown + PAGE)}>
          더 보기({list.length - shown}점 남음)
        </Button>
      )}
    </>
  );
}
