"use client";

import { Fragment, useState } from "react";
import { alleyById, shops, won } from "@/entities/bonseon/data";
import { thresholdOf, useLive } from "@/shared/demo/live";
import { useInfinite } from "@/shared/ui";
import { AlleyChips, CitizenPage, Thumb } from "./parts";
import { distanceText, orderNote, useShopOrder } from "./store";
import s from "./s.module.css";

/** 골목별 참여 가게: 영업 중인 가게 먼저, 가까운 순. 사진, 이름, 테마·거리, 영업시간, 뽑기 기준 금액 */
export function ShopsScreen() {
  const live = useLive();
  const [alley, setAlley] = useState("all");
  const { rows: list, located } = useShopOrder(shops.filter((sh) => alley === "all" || sh.alleyId === alley));
  const [shown, more] = useInfinite(list.length, 4, alley, "card");

  return (
    <CitizenPage title="참여 가게" tab="가게">
      <AlleyChips value={alley} onChange={setAlley} />
      <p className={`${s.notice} ${s.lines}`}>{"가게가 정한 금액을 채우면\n뽑기 1회로 굿즈를 받습니다."}</p>
      <p className={s.caption}>{orderNote(located)}</p>
      <ul className={s.shopGrid}>
        {list.slice(0, shown).map(({ shop: sh, m }) => {
          return (
            <li key={sh.id} id={sh.id} className={s.card}>
              <div className={s.shopHead}>
                {/* 사진은 이름·테마·영업시간 세 줄 높이(75px)와 같게, 위는 이름 줄에 맞춘다 */}
                <Thumb src={sh.image} size={75} />
                <div className={s.rowText}>
                  <b>{sh.name}</b>
                  <span>
                    {alleyById(sh.alleyId)?.tag} 테마
                    {m !== null && ` · ${distanceText(m)}`}
                  </span>
                  <span>
                    {sh.hours.split(", ").map((part, i) => (
                      <Fragment key={i}>
                        {i > 0 && ", "}
                        <span className={s.keep}>{part}</span>
                      </Fragment>
                    ))}
                  </span>
                </div>
              </div>
              <p className={s.gachaLine}>{won(thresholdOf(sh, live))} 이상 사면 뽑기 1회</p>
            </li>
          );
        })}
      </ul>
      {more}
    </CitizenPage>
  );
}
