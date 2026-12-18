"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { alleys, shopById, shopsOf } from "@/entities/bonseon/data";
import { themeOf, useLive } from "@/shared/demo/live";
import { Button, Header, Icon, Page } from "@/shared/ui";
import { keys, setStored, useStored } from "./store";
import s from "./shop.module.css";

/** 시연용 입장: 참여 가게 15곳 중 하나를 고르고 이 기기에 기억한다 */
export function Login() {
  const router = useRouter();
  const stored = useStored(keys.shop);
  const live = useLive();
  const [picked, setPicked] = useState<string | null>(null);
  const current = picked ?? stored;
  const shop = current ? shopById(current) : undefined;

  return (
    <Page header={<Header title="상인 입장" />}>
      <div className={s.screen}>
        <section className={s.section}>
          <h2>참여 가게 고르기</h2>
          <p className={s.muted}>시연용 입장이라 비밀번호가 없습니다. 고른 가게는 이 기기에 기억합니다.</p>
        </section>

        {alleys.map((a) => (
          <section key={a.id} className={s.section}>
            <div>
              <h2>{a.name}</h2>
              <p className={s.muted}>
                {a.dong} · {a.route} · 「{themeOf(a, live)}」
              </p>
            </div>
            <div className={s.picks}>
              {shopsOf(a.id).map((x) => (
                <button key={x.id} type="button" className={s.pick} aria-pressed={current === x.id} onClick={() => setPicked(x.id)}>
                  <span className={s.thumb}>
                    <Image src={x.image} alt="" fill sizes="56px" />
                  </span>
                  <span className={s.pickText}>
                    <strong>{x.name}</strong>
                    <span>{x.category}</span>
                  </span>
                  {current === x.id && <Icon name="완료" />}
                </button>
              ))}
            </div>
          </section>
        ))}

        <div className={s.sticky}>
          <Button
            size="large"
            full
            disabled={!shop}
            onClick={() => {
              if (!shop) return;
              setStored(keys.shop, shop.id);
              router.push("/shop");
            }}
          >
            이 가게로 시작
          </Button>
        </div>
      </div>
    </Page>
  );
}
