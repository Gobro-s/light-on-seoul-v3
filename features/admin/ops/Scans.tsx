"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { alleyById, alleys, artistById, quarter, rankArtists, trackLabel, workById } from "@/entities/bonseon/data";
import { Button, Chip, Icon, Tag, TextField } from "@/shared/ui";
import { useOpsLive } from "./model";
import s from "./ops.module.css";

const PAGE = 20;
const MAX_PICKS = 10;

export function Scans() {
  const { live, send } = useOpsLive();
  const [alleyId, setAlleyId] = useState(alleys[0].id);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  /** null이면 확정된 우수작가를 그대로 보여 줌 */
  const [picked, setPicked] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const all = useMemo(() => rankArtists(live.scans), [live.scans]);
  const inAlley = all.filter((r) => r.artist.alleyId === alleyId);
  const q = query.trim();
  const shown = inAlley
    .map((r, i) => ({ ...r, rank: i + 1 }))
    .filter((r) => !q || r.artist.name.includes(q) || r.works.some((w) => w.title.includes(q)));
  const alleyScans = inAlley.reduce((sum, r) => sum + r.scans, 0);
  const newScans = live.scannedToday.filter((key) => workById(key.split(":")[0])?.alleyId === alleyId).length;

  const selection = picked ?? live.soloPicks;
  const same = selection.length === live.soloPicks.length && selection.every((id) => live.soloPicks.includes(id));
  const toggle = (id: string) =>
    setPicked(selection.includes(id) ? selection.filter((x) => x !== id) : [...selection, id].slice(0, MAX_PICKS));

  async function confirm() {
    setBusy(true);
    setMessage("");
    try {
      const state = await send({ type: "solo", artistIds: selection });
      setPicked(null);
      setMessage(`우수작가 ${state.soloPicks.length}명을 확정했습니다.`);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "처리하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={s.page}>
      <div className={s.chips}>
        {alleys.map((a) => (
          <Chip key={a.id} selected={a.id === alleyId} onClick={() => { setAlleyId(a.id); setLimit(PAGE); }}>{a.name}</Chip>
        ))}
      </div>

      <div className={s.kpis}>
        <div className={s.kpi}>
          <span>이 골목 QR 스캔</span>
          <b>{alleyScans.toLocaleString("ko-KR")}회</b>
          <small>작가 {inAlley.length}명 합계</small>
        </div>
        <div className={s.kpi}>
          <span>시연 중 새로 센 스캔</span>
          <b>{newScans}회</b>
          <small>시민 화면에서 QR 페이지를 열면 늘어납니다</small>
        </div>
        <div className={s.kpi}>
          <span>우수작가 확정</span>
          <b>{live.soloPicks.length}명</b>
          <small>골목 개인전 {quarter.soloWeeks}</small>
        </div>
      </div>

      <div className={s.two}>
        <section className={s.card}>
          <div className={s.cardHead}>
            <h2>작가별 순위</h2>
            <p>스캔 많은 순</p>
          </div>
          <TextField label="작품·작가 검색" hint="예: 방학천" value={query} onChange={(e) => { setQuery(e.target.value); setLimit(PAGE); }} />
          <div className={`${s.tableWrap} ${s.gap}`}>
            <table className={s.table}>
              <thead>
                <tr><th>고르기</th><th className={s.num}>순위</th><th>작가와 갈래</th><th>자리</th><th className={s.num}>스캔</th></tr>
              </thead>
              <tbody>
                {shown.slice(0, limit).map(({ artist, works: mine, device, scans, rank }) => {
                  const checked = selection.includes(artist.id);
                  return (
                    <tr key={artist.id}>
                      <td>
                        <label className={s.checkCell}>
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={!checked && selection.length >= MAX_PICKS}
                            onChange={() => toggle(artist.id)}
                            aria-label={`${artist.name} 고르기`}
                          />
                        </label>
                      </td>
                      <td className={s.num}>{rank}</td>
                      <td>
                        <span className={s.tags}>
                          <b className={s.strong}>{artist.name}</b>
                          {artist.track && <Tag tone="muted">{trackLabel[artist.track]}</Tag>}
                          {live.soloPicks.includes(artist.id) && <Tag tone="accent">확정</Tag>}
                        </span>
                        <Link href={`/s/artists/${artist.id}`} target="_blank" className={s.sub}>작품 {mine.length}점</Link>
                      </td>
                      <td className={s.nowrap}>장비 {String(device.no).padStart(2, "0")}</td>
                      <td className={s.num}>{scans}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {shown.length === 0 && <p className={`${s.note} ${s.gap}`}>맞는 작가가 없습니다.</p>}
          {shown.length > limit && (
            <div className={s.more}>
              <Button mode="neutral" onClick={() => setLimit(limit + PAGE)}>더 보기 · 남은 {shown.length - limit}명</Button>
            </div>
          )}
        </section>

        <div className={`${s.page} ${s.side}`}>
          <section className={s.card}>
            <div className={s.cardHead}>
              <h2>우수작가 확정</h2>
              <p>{selection.length}/{MAX_PICKS}명</p>
            </div>
            {selection.length === 0 ? (
              <p className={s.note}>순위 표에서 작가를 고르면 여기에 모입니다.</p>
            ) : (
              <ul className={s.rows}>
                {selection.map((id) => {
                  const artist = artistById(id);
                  return (
                    <li key={id} className={s.row}>
                      <span className={s.grow}>
                        <b className={s.strong}>{artist?.name}</b>
                        <span className={s.sub}>{alleyById(artist?.alleyId ?? "")?.name}</span>
                      </span>
                      <button type="button" className={s.iconButton} aria-label={`${artist?.name} 빼기`} onClick={() => toggle(id)}>
                        <Icon name="닫기" size={20} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className={`${s.note} ${s.gap}`}>확정한 작가는 {quarter.soloWeeks}에 골목 개인전을 엽니다.</p>
            <div className={`${s.actions} ${s.gap}`}>
              <Button onClick={confirm} disabled={busy || same || selection.length === 0}>우수작가 확정</Button>
              {picked && !same && <Button mode="text" onClick={() => setPicked(null)}>되돌리기</Button>}
            </div>
            {message && <p role="status" className={`${s.note} ${s.gap}`}>{message}</p>}
          </section>

          <section className={s.card}>
            <div className={s.cardHead}><h2>집계 규칙</h2></div>
            <ul className={s.check}>
              <li>같은 폰은 작품당 하루 1회만 셉니다.</li>
              <li>짧은 시간에 몰린 스캔은 이상 값으로 보고 거릅니다.</li>
              <li>순위는 스캔 횟수로 매깁니다.</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
