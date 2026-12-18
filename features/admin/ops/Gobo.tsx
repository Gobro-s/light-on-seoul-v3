"use client";

import Image from "next/image";
import { useState } from "react";
import {
  alleys, artistById, deviceRule, devicesOf, ROTATE_MIN, SLOTS_PER_DEVICE, themeSlides, works, worksOf,
} from "@/entities/bonseon/data";
import { slideText, themeOf } from "@/shared/demo/live";
import { Button, Chip, Icon, Stepper } from "@/shared/ui";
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
          <h2>장비별 배치표</h2>
          <p>장비 {list.length}대 × {SLOTS_PER_DEVICE}칸, 장비마다 작가 1명</p>
        </div>
        <ol className={s.devices}>
          {list.map((d) => (
            <li key={d.id} className={s.device}>
              <div className={s.deviceHead}>
                <b>장비 {String(d.no).padStart(2, "0")}</b>
                <span className={s.sub}>{crewOf(d.id)} · {d.positionM}m 지점</span>
              </div>
              <ol className={s.slots}>
                {Array.from({ length: SLOTS_PER_DEVICE }, (_, i) => i + 1).map((slot) => {
                  const work = works.find((w) => w.deviceId === d.id && w.slot === slot);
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
