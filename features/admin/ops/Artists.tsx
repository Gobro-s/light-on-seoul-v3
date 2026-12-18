"use client";

import { useId, useState } from "react";
import { alleyById, alleys, artistDevice, artists, FEE, feeDue, quarter, trackLabel, won, type Artist } from "@/entities/bonseon/data";
import { Button, Chip, Dropdown, TextField } from "@/shared/ui";
import { feePayers, feeTotal } from "./model";
import s from "./ops.module.css";

const kinds = ["전체", "예비작가", "청년작가", "굿즈 작가"] as const;
const kindOf = (a: Artist) => (a.kind === "goods" ? "굿즈 작가" : trackLabel[a.track!]);
const PAGE = 50;

const exhibit = artists.filter((a) => a.kind === "exhibit");
const prepCount = exhibit.filter((a) => a.track === "prep").length;

export function Artists() {
  const [query, setQuery] = useState("");
  const [alleyId, setAlleyId] = useState("all");
  const [kind, setKind] = useState<(typeof kinds)[number]>("전체");
  const kindLabel = useId();
  const [limit, setLimit] = useState(PAGE);

  const byFilter = (a: Artist, k: (typeof kinds)[number]) =>
    (k === "전체" || kindOf(a) === k) && (alleyId === "all" || a.alleyId === alleyId) && a.name.includes(query.trim());
  const shown = artists.filter((a) => byFilter(a, kind));

  return (
    <div className={s.page}>
      <div className={s.kpis}>
        <div className={s.kpi}>
          <span>전시 작가</span>
          <b>{exhibit.length}명</b>
          <small>예비작가 {prepCount} · 청년작가 {exhibit.length - prepCount}</small>
        </div>
        <div className={s.kpi}>
          <span>굿즈 작가</span>
          <b>{artists.length - exhibit.length}명</b>
          <small>상품 1점씩, 뽑기와 온라인 판매</small>
        </div>
        <div className={s.kpi}>
          <span>이번 분기 참가비</span>
          <b>{won(feeTotal)}</b>
          <small>{feePayers}명 × {won(FEE)}, 면제 {artists.length - feePayers}명</small>
        </div>
      </div>

      <section className={s.card}>
        <div className={s.filters}>
          <div className={s.grow}>
            <TextField label="이름 검색" placeholder="예: 김하린" value={query} onChange={(e) => { setQuery(e.target.value); setLimit(PAGE); }} />
          </div>
          <div className={s.grow}>
            <Dropdown
              label="골목"
              value={alleyId}
              onChange={(e) => { setAlleyId(e.target.value); setLimit(PAGE); }}
              options={[{ value: "all", label: "골목 전체" }, ...alleys.map((a) => ({ value: a.id, label: a.name }))]}
            />
          </div>
        </div>
        <div className={`${s.chipField} ${s.gap}`} role="group" aria-labelledby={kindLabel}>
          <span id={kindLabel} className={s.chipLabel}>작가 구분</span>
          <div className={s.chips}>
            {kinds.map((k) => (
              <Chip key={k} selected={kind === k} onClick={() => { setKind(k); setLimit(PAGE); }}>
                {k === "전체" ? k : k.replace(/\s?작가$/, "")}
              </Chip>
            ))}
          </div>
        </div>
      </section>

      <section className={s.card}>
        <div className={s.cardHead}>
          <h2>{shown.length}명</h2>
          <p>{quarter.label} · 예비작가는 작가별 첫 참여 분기만 면제합니다</p>
        </div>
        {shown.length === 0 ? (
          <p className={s.note}>맞는 작가가 없습니다. 검색어나 골목을 바꿔 보십시오.</p>
        ) : (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr><th>이름</th><th>갈래</th><th>골목·장비</th><th>분야</th><th className={s.num}>나이</th><th className={s.num}>참여 분기</th><th className={s.num}>참가비</th></tr>
              </thead>
              <tbody>
                {shown.slice(0, limit).map((a) => {
                  const fee = feeDue(a);
                  return (
                    <tr key={a.id}>
                      <td className={`${s.nowrap} ${s.strong}`}>{a.name}</td>
                      <td className={s.nowrap}>{kindOf(a)}</td>
                      <td className={s.nowrap}>{a.alleyId ? `${alleyById(a.alleyId)?.name} · 장비 ${artistDevice(a.id)?.no}번` : "모든 골목"}</td>
                      <td>{a.field}{a.school ? ` · ${a.school}` : ""}</td>
                      <td className={s.num}>{a.age}세</td>
                      <td className={s.num}>{a.quarters}분기</td>
                      <td className={s.num}>{fee ? won(fee) : "면제"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {shown.length > limit && (
          <div className={s.more}>
            <Button mode="neutral" onClick={() => setLimit(limit + PAGE)}>더 보기 · 남은 {shown.length - limit}명</Button>
          </div>
        )}
      </section>
    </div>
  );
}
