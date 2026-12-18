"use client";

import Link from "next/link";
import { useState } from "react";
import {
  alleys, applications, COMMISSION, devicesOf, FEE, feeUnit, nextQuarter, PREP_SHARE, SLOTS_PER_DEVICE, won,
} from "@/entities/bonseon/data";
import { sendLive, themeOf, useLive } from "@/shared/demo/live";
import { Button, Tag, TextField } from "@/shared/ui";
import s from "@/features/admin/common/admin.module.css";

const quota = alleys.map((a) => {
  const total = devicesOf(a.id).length;
  const prep = Math.round(total * PREP_SHARE);
  return { alley: a, total, prep, youth: total - prep };
});
const sum = (key: "total" | "prep" | "youth") => quota.reduce((n, q) => n + q[key], 0);

const failed = (e: unknown) => (e instanceof Error ? e.message : "저장하지 못했습니다.");

/** 1-3 테마와 공모: 골목 테마·공모 열기(공유 상태, 다른 화면에 바로 보임), 자격·참가비 규칙 */
export function Calls() {
  const live = useLive();
  /** 고치는 중인 테마(칸을 나가면 저장) */
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [error, setError] = useState<{ alleyId: string; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const open = !!live?.callOpen;

  const received = [...applications, ...(live?.applications ?? [])];
  const decided = live ? Object.values(live.decisions) : [];
  const exhibitApps = received.filter((a) => a.kind === "exhibit").length;

  async function saveTheme(alleyId: string) {
    const theme = drafts[alleyId]?.trim();
    if (theme === undefined) return;
    if (theme && theme !== live?.themes[alleyId]) {
      try {
        await sendLive({ type: "theme", alleyId, theme });
      } catch (e) {
        setError({ alleyId, text: failed(e) });
        return;
      }
    }
    setError(null);
    setDrafts((d) => {
      const next = { ...d };
      delete next[alleyId];
      return next;
    });
  }

  async function openCall() {
    setBusy(true);
    setError(null);
    try {
      await sendLive({ type: "openCall" });
    } catch (e) {
      setError({ alleyId: "", text: failed(e) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={s.screen}>
      <section className={s.card} aria-labelledby="call-head">
        <div className={s.callTop}>
          <div className={s.cardHead}>
            <h2 id="call-head" className={s.cardTitle}>
              {nextQuarter.label} 전시·굿즈 공모 <Tag tone={open ? "inverse" : "muted"}>{open ? "공모 중" : "준비"}</Tag>
            </h2>
            <p>골목 테마와 뽑는 인원을 정한 뒤 공모를 엽니다. 접수와 심사는 운영사가 맡습니다.</p>
          </div>
          <Button size="medium" onClick={openCall} disabled={!live || open || busy}>
            {open ? "공모를 열었습니다" : "공모 열기"}
          </Button>
        </div>
        <ol className={s.timeline}>
          <li>
            <small>접수</small>
            <b>{nextQuarter.applyPeriod}</b>
          </li>
          <li>
            <small>심사</small>
            <b>{nextQuarter.review}</b>
          </li>
          <li>
            <small>전시 시작</small>
            <b>{nextQuarter.start}</b>
          </li>
        </ol>
        {error && !error.alleyId && <p className={s.note} role="alert">{error.text}</p>}
        {open && (
          <p className={s.ruleLine} role="status">
            접수 {received.length}건(전시 {exhibitApps} · 굿즈 {received.length - exhibitApps}). 운영사 판정 통과{" "}
            {decided.filter((d) => d === "pass").length} · 보완 {decided.filter((d) => d === "fix").length} · 탈락{" "}
            {decided.filter((d) => d === "reject").length} · 남음 {received.length - decided.length}건.{" "}
            <Link href="/admin/ops">운영사 화면</Link>
          </p>
        )}
      </section>

      <section className={s.section} aria-labelledby="theme-head">
        <div className={s.sectionHead}>
          <h2 id="theme-head">골목 테마와 뽑는 작가</h2>
          <p>
            전시 작가 수는 장비 대수와 같습니다. 작가 1명이 조명 1대에 작품 {SLOTS_PER_DEVICE}점을 냅니다.
          </p>
        </div>
        <ol className={s.themeGrid}>
          {quota.map(({ alley: a, total, prep, youth }) => (
            <li key={a.id} className={s.themeCard}>
              <div className={s.alleyName}>
                <b>{a.name}</b>
                <span>
                  {a.route} · {a.lengthM}m · 장비 {devicesOf(a.id).length}대
                </span>
              </div>
              <TextField
                label="테마"
                hint="30자 이내, 칸을 나가면 저장합니다"
                value={drafts[a.id] ?? themeOf(a, live)}
                onChange={(e) => setDrafts({ ...drafts, [a.id]: e.target.value })}
                onBlur={() => saveTheme(a.id)}
                onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                error={error?.alleyId === a.id ? error.text : undefined}
                maxLength={30}
              />
              <dl className={s.quota}>
                <div>
                  <dt>전시 작가</dt>
                  <dd>{total}명</dd>
                </div>
                <div>
                  <dt>예비</dt>
                  <dd>{prep}명</dd>
                </div>
                <div>
                  <dt>청년</dt>
                  <dd>{youth}명</dd>
                </div>
              </dl>
            </li>
          ))}
          <li className={`${s.themeCard} ${s.themeTotal}`}>
            <b>5곳 합계</b>
            <dl className={s.quota}>
              <div>
                <dt>전시 작가</dt>
                <dd>{sum("total")}명</dd>
              </div>
              <div>
                <dt>예비</dt>
                <dd>{sum("prep")}명</dd>
              </div>
              <div>
                <dt>청년</dt>
                <dd>{sum("youth")}명</dd>
              </div>
            </dl>
            <p className={s.note}>굿즈 작가는 골목을 나누지 않고 따로 뽑습니다.</p>
          </li>
        </ol>
      </section>

      <section className={s.section} aria-labelledby="who-head">
        <div className={s.sectionHead}>
          <h2 id="who-head">자격 기준</h2>
          <p>전시 작가는 두 갈래, 상품은 굿즈 작가</p>
        </div>
        <div className={s.three}>
          <div className={s.card}>
            <div className={s.cardHead}>
              <h3>예비작가</h3>
              <p>전시 작가 · 골목마다 {PREP_SHARE * 100}%</p>
            </div>
            <ul className={s.bullets}>
              <li>공개 발표 이력이 없는 작가</li>
              <li>전공생·졸업예정자 포함, 학내 졸업전은 발표로 세지 않음</li>
              <li>증빙: 재학·졸업예정증명서 또는 &quot;발표 이력 없음&quot; 확약서</li>
              <li>골목 전시가 첫 발표가 되어 다음 분기부터 청년작가로 지원</li>
            </ul>
          </div>
          <div className={s.card}>
            <div className={s.cardHead}>
              <h3>청년작가</h3>
              <p>전시 작가 · 골목마다 {100 - PREP_SHARE * 100}%</p>
            </div>
            <ul className={s.bullets}>
              <li>공고 마감일 기준 만 39세 이하</li>
              <li>학교 밖 공개 발표 1회 이상</li>
              <li>개인전 2회 미만</li>
              <li>증빙: 첫 발표 도록·안내·보도 링크 중 1건</li>
            </ul>
          </div>
          <div className={s.card}>
            <div className={s.cardHead}>
              <h3>굿즈 작가</h3>
              <p>키링·아이템 같은 창작 상품</p>
            </div>
            <ul className={s.bullets}>
              <li>골목 테마에 맞춘 상품</li>
              <li>서울시가 사서 가게 뽑기 기계에 넣음</li>
              <li>일반 판매는 온라인(웹)</li>
            </ul>
          </div>
        </div>
      </section>

      <section className={s.section} aria-labelledby="fee-head">
        <div className={s.sectionHead}>
          <h2 id="fee-head">참가비와 고보판</h2>
          <p>공고문에 그대로 싣는 규칙</p>
        </div>
        <div className={s.card}>
          <ol className={s.rules}>
            <li>
              <b>참가비</b>
              <span>전시 작가는 {feeUnit.exhibit}, 굿즈 작가는 {feeUnit.goods}에 분기마다 {won(FEE)}. 노쇼를 막는 참여 약속입니다.</span>
            </li>
            <li>
              <b>면제</b>
              <span>예비작가는 작가별 첫 참여 분기만 면제합니다(전시 작가만).</span>
            </li>
            <li>
              <b>받는 곳</b>
              <span>운영사</span>
            </li>
            <li>
              <b>고보판</b>
              <span>서울시가 마련하고, 전시가 끝나면 작가에게 줍니다.</span>
            </li>
            <li>
              <b>판매</b>
              <span>
                작품·굿즈 온라인 판매는 운영사가 결제를 중개합니다. 수수료 {COMMISSION * 100}%, 작가 몫 {100 - COMMISSION * 100}%.
              </span>
            </li>
          </ol>
        </div>
      </section>
    </div>
  );
}
