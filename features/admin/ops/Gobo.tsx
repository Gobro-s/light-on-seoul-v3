"use client";

import Image from "next/image";
import { useState } from "react";
import {
  alleys, applications, artistById, deviceRule, devicesOf, ROTATE_MIN, SLOTS_PER_DEVICE, themeSlides, works, worksOf,
} from "@/entities/bonseon/data";
import { hungAt, slideText, themeOf, type LiveApplication } from "@/shared/demo/live";
import { Button, Chip, Dropdown, Icon, Stepper, Tag } from "@/shared/ui";
import { useOpsLive } from "./model";
import s from "./ops.module.css";

const steps = ["시안 확인", "발주", "입고", "설치"] as const;

function stepText(step: number, plates: number, devices: number) {
  return [
    "작가가 낸 작품 시안과 안내 시안이 고보판 크기에 맞는지 확인합니다.",
    `서울시가 마련하는 고보판 ${plates}장을 제작처에 발주합니다.`,
    `들어온 고보판 ${plates}장을 장비 번호와 자리별로 나눕니다.`,
    `장비 ${devices}대에 ${SLOTS_PER_DEVICE}장씩 넣고 ${ROTATE_MIN}분마다 바뀌는지 확인합니다.`,
    "설치를 마쳤습니다. 전시가 끝나면 고보판을 작가에게 줍니다.",
  ][step];
}

/** 장비를 맡은 작가 이름(장비 1대 = 작가 1명) */
const crewOf = (deviceId: string) => artistById(works.find((w) => w.deviceId === deviceId)!.artistId)?.name;

export function Gobo() {
  const { live, send } = useOpsLive();
  const [alleyId, setAlleyId] = useState(alleys[0].id);
  const alley = alleys.find((a) => a.id === alleyId)!;
  const list = devicesOf(alleyId);
  const plates = list.length * SLOTS_PER_DEVICE;
  // 골목별 발주 단계(0~4, 4 = 설치 끝)는 공유 상태에 둔다: 새로고침·다른 기기에서도 이어진다
  const step = live.gobo?.[alleyId] ?? 0;
  const [busy, setBusy] = useState(false);
  const setStep = async (n: number) => {
    setBusy(true);
    try {
      await send({ type: "gobo", alleyId, step: n });
    } finally {
      setBusy(false);
    }
  };

  // 송출: 이 골목에 지원해 심사를 통과한 전시 작가. 장비 하나를 골라 작품 4점을 건다
  const passed = [...live.applications, ...applications].filter((a) => a.kind === "exhibit" && a.alleyId === alleyId && live.decisions[a.id] === "pass");
  const hungOn = (appId: string) => Object.entries(live.hung ?? {}).find(([, v]) => v === appId)?.[0];
  const [pick, setPick] = useState<Record<string, string>>({});
  const [hangError, setHangError] = useState("");
  const hang = async (deviceId: string, applicationId: string | null) => {
    setBusy(true);
    setHangError("");
    try {
      await send({ type: "hang", deviceId, applicationId });
    } catch (e) {
      setHangError(e instanceof Error ? e.message : "걸지 못했습니다.");
    } finally {
      setBusy(false);
    }
  };
  const noOf = (deviceId: string) => String(list.find((d) => d.id === deviceId)?.no ?? "").padStart(2, "0");

  return (
    <div className={s.page}>
      <div className={s.chips}>
        {alleys.map((a) => (
          <Chip key={a.id} selected={a.id === alleyId} onClick={() => setAlleyId(a.id)}>
            {a.name} <span className={s.count}>{devicesOf(a.id).length}대</span>
          </Chip>
        ))}
      </div>

      <div className={s.two}>
        <section className={s.card}>
          <div className={s.cardHead}>
            <h2>{alley.name}</h2>
            <p>{alley.route} · {alley.dong}</p>
          </div>
          <dl className={s.facts}>
            <dt>테마</dt><dd>{themeOf(alley, live)}</dd>
            <dt>길이</dt><dd>{alley.lengthM}m</dd>
            <dt>장비</dt><dd>{list.length}대<span className={s.sub}>{deviceRule.replace(" + ", "\u00a0+\u00a0")}</span></dd>
            <dt>고보판</dt><dd>{plates}장<span className={s.sub}>작품 {worksOf(alleyId).length}점, 테마·QR 안내 2장</span></dd>
            <dt>바뀌는 간격</dt><dd>장비 1대에 {SLOTS_PER_DEVICE}장, {ROTATE_MIN}분마다</dd>
          </dl>
        </section>

        <section className={s.card}>
          <div className={s.cardHead}>
            <h2>고보판 발주</h2>
            <p>{step < steps.length ? `지금 ${steps[step]}` : "설치 끝"}</p>
          </div>
          <Stepper steps={steps} current={step} />
          <p className={`${s.plain} ${s.gap}`}>{stepText(step, plates, list.length)}</p>
          <div className={`${s.actions} ${s.gap}`}>
            {step < steps.length ? (
              <Button onClick={() => setStep(step + 1)} disabled={busy}>{steps[step]} 마침</Button>
            ) : (
              <Button disabled>설치 끝</Button>
            )}
            {step > 0 && <Button mode="text" onClick={() => setStep(step - 1)} disabled={busy}>이전 단계</Button>}
          </div>
        </section>
      </div>

      <section className={s.card}>
        <div className={s.cardHead}>
          <h2>선정 작품 걸기</h2>
          <p>심사를 통과한 작가의 작품 {SLOTS_PER_DEVICE}점을 장비 1대에 겁니다. 걸면 방문객 지도의 지금 비추는 작품에 바로 나옵니다.</p>
        </div>
        {passed.length ? (
          <ul className={`${s.rows} ${s.lined}`}>
            {passed.map((a) => {
              const on = hungOn(a.id);
              const target = pick[a.id] ?? list[0].id;
              const titles = (a as Partial<LiveApplication>).works?.map((w) => `"${w.title}"`).join(" · ") ?? "시연 접수라 예시 작품 4점으로 겁니다";
              return (
                <li key={a.id} className={s.row}>
                  <span className={s.grow}>
                    <b>{a.name}</b>
                    <span className={s.sub}>{titles}</span>
                  </span>
                  {on ? (
                    <>
                      <Tag tone="inverse">장비 {noOf(on)}에 송출 중</Tag>
                      <Button mode="text" disabled={busy} onClick={() => hang(on, null)}>내리기</Button>
                    </>
                  ) : (
                    <>
                      <Dropdown aria-label={`${a.name} 작품을 걸 장비`} options={list.map((d) => ({ value: d.id, label: `장비 ${String(d.no).padStart(2, "0")}` }))} value={target} onChange={(e) => setPick({ ...pick, [a.id]: e.target.value })} />
                      <Button disabled={busy} onClick={() => hang(target, a.id)}>걸기</Button>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className={s.plain}>아직 통과한 작가가 없습니다. 공모 심사에서 통과를 누르면 여기에 나옵니다.</p>
        )}
        {hangError && <p className={`${s.plain} ${s.gap}`} role="alert">{hangError}</p>}
      </section>

      <section className={s.card}>
        <div className={s.cardHead}>
          <h2>장비별 배치표</h2>
          <p>장비 {list.length}대 × {SLOTS_PER_DEVICE}칸, 장비마다 작가 1명</p>
        </div>
        <ol className={s.devices}>
          {list.map((d) => (
            <li key={d.id} className={s.device}>
              <div className={s.deviceHead}>
                <b>장비 {String(d.no).padStart(2, "0")}</b>
                <span className={s.sub}>{hungAt(d.id, 1, live)?.name ?? crewOf(d.id)} · {d.positionM}m 지점</span>
              </div>
              <ol className={s.slots}>
                {Array.from({ length: SLOTS_PER_DEVICE }, (_, i) => i + 1).map((slot) => {
                  const fresh = hungAt(d.id, slot, live);
                  const base = works.find((w) => w.deviceId === d.id && w.slot === slot);
                  const work = fresh && base ? { image: fresh.image, title: fresh.title } : base;
                  const guide = themeSlides.find((t) => t.deviceId === d.id && t.slot === slot);
                  return (
                    <li key={slot} className={s.slot}>
                      <span className={s.slotNo}>{slot}</span>
                      {work ? (
                        <Image src={work.image} alt="" width={40} height={40} sizes="40px" className={s.thumb} />
                      ) : (
                        <span className={s.thumbGuide}><Icon name={slot === 4 ? "QR" : "조명"} size={20} /></span>
                      )}
                      <span className={s.grow}>
                        <span className={s.ellipsis}>{work?.title ?? guide?.title ?? "빈 칸"}</span>
                        {!work && guide && <span className={`${s.sub} ${s.ellipsis}`}>{slideText(guide, live)}</span>}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
