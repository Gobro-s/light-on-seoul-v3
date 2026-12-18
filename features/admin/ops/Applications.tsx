"use client";

import { useRef, useState } from "react";
import { alleyById, applications, nextQuarter, trackLabel, won, type Application } from "@/entities/bonseon/data";
import { themeOf, type LiveApplication } from "@/shared/demo/live";
import { Button, Chip, Dialog, Tag } from "@/shared/ui";
import { decisionLabel, suggestTrack, useOpsLive } from "./model";
import s from "./ops.module.css";

type Result = keyof typeof decisionLabel;
const filters = ["전체", "대기", "통과", "보완", "탈락"] as const;

/** 갈래별로 증빙에서 볼 것 */
const checklist: Record<string, string[]> = {
  예비작가: ['재학·졸업예정증명서 또는 "발표 이력 없음" 확약서', "학내 졸업전·학위청구전은 발표로 세지 않습니다"],
  청년작가: ["신분증: 공고 마감일 기준 만 39세 이하", "약력: 개인전 2회 미만", "첫 발표 자료 1건: 도록·리플릿·안내·보도 링크"],
  "굿즈 작가": ["상품 사진: 모양과 마감", "골목 테마에 맞는지"],
  "대상 아님": ["신분증과 약력으로 나이·개인전 횟수를 다시 확인합니다"],
};

export function Applications() {
  const { live, send } = useOpsLive();
  const [filter, setFilter] = useState<(typeof filters)[number]>("전체");
  const [selectedId, setSelectedId] = useState(applications[0].id);
  const [proofOpen, setProofOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const detailRef = useRef<HTMLElement>(null);

  // 작가 화면에서 새로 낸 접수(최근 것 먼저)를 data.ts 접수 위에
  const all: (Application & Partial<LiveApplication>)[] = [...[...live.applications].reverse(), ...applications];
  const status = (a: Application) => (live.decisions[a.id] ? decisionLabel[live.decisions[a.id]] : "대기");
  const shown = all.filter((a) => filter === "전체" || status(a) === filter);
  const app = all.find((a) => a.id === selectedId) ?? all[0];
  const verdict = suggestTrack(app);
  const alley = alleyById(app.alleyId);
  const decided = live.decisions[app.id];

  function pick(id: string) {
    setSelectedId(id);
    setError("");
    if (window.innerWidth < 1200) detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function decide(result: Result) {
    setBusy(true);
    setError("");
    try {
      await send({ type: "decide", applicationId: app.id, result });
    } catch (e) {
      setError(e instanceof Error ? e.message : "처리하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={s.page}>
      <section className={s.card}>
        <div className={s.cardHead}>
          <h2>{nextQuarter.label} 공모</h2>
          <p>접수 {nextQuarter.applyPeriod} · 심사 {nextQuarter.review} · 시작 {nextQuarter.start}</p>
        </div>
        <div className={s.chips}>
          {filters.map((f) => (
            <Chip key={f} selected={filter === f} onClick={() => setFilter(f)}>
              {f} <span className={s.count}>{all.filter((a) => f === "전체" || status(a) === f).length}</span>
            </Chip>
          ))}
        </div>
      </section>

      <div className={s.two}>
        <section className={s.card}>
          <div className={s.cardHead}>
            <h2>접수 목록</h2>
            <p>판정 제안은 나이·첫 발표·개인전 횟수로 계산합니다</p>
          </div>
          {shown.length === 0 ? (
            <p className={s.note}>{filter} 건이 없습니다.</p>
          ) : (
            <ul className={`${s.rows} ${s.lined}`}>
              {shown.map((a) => {
                const v = suggestTrack(a);
                return (
                  <li key={a.id}>
                    <button type="button" className={`${s.row} ${s.rowButton}`} aria-pressed={a.id === selectedId} onClick={() => pick(a.id)}>
                      <span className={s.grow}>
                        <span className={s.tags}>
                          <b className={s.strong}>{a.name}</b>
                          <Tag tone="muted">{a.kind === "goods" ? "굿즈" : "전시"}</Tag>
                          {a.at && <Tag tone="accent">새 접수</Tag>}
                        </span>
                        <span className={s.sub}>
                          {a.alleyId && `${alleyById(a.alleyId)?.name} · `}{a.claimedTrack ? `${trackLabel[a.claimedTrack]} 신청` : "굿즈 신청"} · {`제안 ${v.label}`.replaceAll(" ", "\u00a0")}
                        </span>
                      </span>
                      <Tag tone={live.decisions[a.id] ? "inverse" : "default"}>{status(a)}</Tag>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section ref={detailRef} className={`${s.card} ${s.side}`} aria-label="접수 상세">
          <div className={s.cardHead}>
            <h2>{app.name}</h2>
            <Tag tone={decided ? "inverse" : "default"}>{status(app)}</Tag>
          </div>
          <dl className={s.facts}>
            <dt>지원</dt><dd>{app.kind === "goods" ? "굿즈 작가" : "전시 작가"}</dd>
            {alley && (<><dt>골목</dt><dd>{alley.name} · &quot;{themeOf(alley, live)}&quot;</dd></>)}
            {app.claimedTrack && (<><dt>신청 갈래</dt><dd>{trackLabel[app.claimedTrack]}</dd></>)}
            <dt>나이</dt><dd>만 {app.age}세</dd>
            {app.kind === "exhibit" && (
              <>
                <dt>첫 발표</dt><dd>{app.firstShow ?? "없음"}</dd>
                <dt>개인전</dt><dd>{app.soloShows}회</dd>
              </>
            )}
            {app.title !== undefined && (
              <>
                <dt>{app.kind === "goods" ? "상품" : `작품${app.works?.length ? ` ${app.works.length}점` : ""}`}</dt>
                <dd>{app.works?.length ? app.works.map((w) => `"${w.title}"`).join(" · ") : app.title}{app.description && <span className={s.sub}>{app.description}</span>}</dd>
                <dt>판매가</dt><dd>{app.price ? won(app.price) : "판매하지 않음"}</dd>
                {app.kind === "goods" && (<><dt>수량</dt><dd>{app.qty}개</dd></>)}
                <dt>선정되면 낼 참가비</dt><dd>{won(app.fee ?? 0)}</dd>
                {app.phone && (<><dt>연락처</dt><dd>{app.phone}</dd></>)}
                <dt>접수</dt><dd>{app.at}</dd>
              </>
            )}
            <dt>증빙</dt><dd>{app.proof}</dd>
            {app.note && (<><dt>메모</dt><dd>{app.note}</dd></>)}
          </dl>

          <div className={`${s.box} ${s.gap}`}>
            <b>갈래 판정 제안: {verdict.label}</b>
            <p>
              {verdict.reason}
              {app.claimedTrack && verdict.track && verdict.track !== app.claimedTrack && ` 신청한 ${trackLabel[app.claimedTrack]}와 다릅니다.`}
            </p>
          </div>

          <div className={`${s.actions} ${s.gap}`}>
            <Button mode="outlined" onClick={() => setProofOpen(true)}>{app.kind === "goods" ? "상품 사진 확인" : "증빙 보기"}</Button>
          </div>
          <div className={`${s.actions} ${s.gap}`}>
            <Button onClick={() => decide("pass")} disabled={busy}>통과</Button>
            <Button mode="neutral" onClick={() => decide("fix")} disabled={busy}>보완 요청</Button>
            <Button mode="neutral" onClick={() => decide("reject")} disabled={busy}>탈락</Button>
          </div>
          {error && <p role="alert" className={`${s.note} ${s.gap}`}>{error}</p>}
          {decided && <p className={`${s.note} ${s.gap}`}>{decisionLabel[decided]} 판정을 저장했습니다. 다른 단추를 누르면 바뀝니다.</p>}
        </section>
      </div>

      <Dialog open={proofOpen} title={`${app.name} 증빙`} onClose={() => setProofOpen(false)}>
        <dl className={s.facts}>
          <dt>제출</dt><dd>{app.proof}</dd>
          {app.note && (<><dt>메모</dt><dd>{app.note}</dd></>)}
        </dl>
        <div className={s.grayBox}>
          <b className={s.strong}>{verdict.label} 확인할 것</b>
          <ul className={s.check}>
            {checklist[verdict.label].map((line) => <li key={line}>{line}</li>)}
          </ul>
        </div>
        <p className={s.note}>시연에서는 제출 파일을 열지 않습니다.</p>
      </Dialog>
    </div>
  );
}
