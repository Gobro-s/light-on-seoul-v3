"use client";

import Link from "next/link";
import { useState } from "react";
import { alleyById, shops, won, works } from "@/entities/bonseon/data";
import { thresholdOf, useLive } from "@/shared/demo/live";
import { Tag, useInfinite } from "@/shared/ui";
import { AlleyChips, CitizenPage, Thumb } from "./parts";
import s from "./s.module.css";

/** 골목별 참여 가게 15곳: 업종, 뽑기 기준 금액, 가게 앞 장비의 작품 */
export function ShopsScreen() {
  const live = useLive();
  const [alley, setAlley] = useState("all");
  const list = shops.filter((sh) => alley === "all" || sh.alleyId === alley);
  const [shown, more] = useInfinite(list.length, 4, alley, "card");

  return (
    <CitizenPage title="참여 가게" tab="가게">
      <AlleyChips value={alley} onChange={setAlley} />
      <p className={s.notice}>가게가 정한 금액을 채우면 뽑기 1회로 굿즈를 받습니다.</p>
      <ul className={s.shopGrid}>
        {list.slice(0, shown).map((sh) => {
          const front = works.filter((w) => w.deviceId === sh.nearDeviceId);
          return (
            <li key={sh.id} id={sh.id} className={s.card}>
              <div className={s.shopHead}>
                <Thumb src={sh.image} size={72} />
                <div className={s.rowText}>
                  <b>{sh.name}</b>
                  <span>
                    {alleyById(sh.alleyId)?.tag} 테마
                  </span>
                  <span>
                    <Tag tone="default">{sh.category}</Tag>
                  </span>
                </div>
              </div>
              <p className={s.gachaLine}>{won(thresholdOf(sh, live))} 이상 사면 뽑기 1회</p>
              <div>
                <p className={s.caption}>가게 앞 작품</p>
                <ul className={s.frontWorks}>
                  {front.map((w) => (
                    <li key={w.id}>
                      <Link href={`/s/${w.id}?from=app`} aria-label={w.title}>
                        <Thumb src={w.image} round />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          );
        })}
      </ul>
      {more}
    </CitizenPage>
  );
}
