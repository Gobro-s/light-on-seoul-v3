"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Header, Page } from "@/shared/ui";
import { alleyById, trackLabel } from "@/entities/bonseon/data";
import { ACCOUNT_KEY, demoAccounts, store, useStored } from "../model";
import { Choice } from "./parts";
import s from "../artist.module.css";

export function Login() {
  const router = useRouter();
  const saved = useStored(ACCOUNT_KEY);
  const [picked, setPicked] = useState<string | null>(null);
  const id = picked ?? saved ?? "";

  function enter() {
    store(ACCOUNT_KEY, id);
    router.push("/artist");
  }

  return (
    <div className={s.root}>
      <Page wide header={<Header title="작가 입장" />}>
        <div className={`${s.cols} ${s.colsEven} ${s.guest}`}>
          <div className={s.col}>
            <div className={s.intro}>
              <h2>Light On Seoul 신생작가</h2>
              <p>시연 계정을 고르면 이 기기에 기억합니다. 진짜 로그인은 없습니다.</p>
            </div>
            <div className={s.choices}>
              {demoAccounts.map((a) => (
                <Choice
                  key={a.id}
                  on={id === a.id}
                  onClick={() => setPicked(a.id)}
                  title={`${a.name} · ${a.kind === "goods" ? "굿즈 작가" : trackLabel[a.track!]}`}
                  lines={[
                    a.kind === "goods" ? `${a.field} · 키링·아이템 창작 상품` : `${alleyById(a.alleyId!)!.name} 전시 · ${a.field}`,
                    `계정 ${a.id}`,
                  ]}
                />
              ))}
            </div>
            <div className={s.actions}>
              <Button size="large" full disabled={!id} onClick={enter}>입장하기</Button>
            </div>
          </div>
          <div className={s.col}>
            <div className={s.card}>
              <h3>처음 신청하는 작가</h3>
              <p className={s.body}>계정 없이 다음 분기 공모에 신청할 수 있습니다. 예비작가는 첫 참여 분기 참가비가 면제입니다.</p>
              <Button mode="outlined" href="/artist/apply" onClick={() => store(ACCOUNT_KEY, null)}>계정 없이 공모 신청</Button>
            </div>
          </div>
        </div>
      </Page>
    </div>
  );
}
