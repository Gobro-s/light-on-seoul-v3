"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { workById } from "@/entities/bonseon/data";
import { Button, Header, Page } from "@/shared/ui";
import { setSession, type Session } from "./store";
import s from "./citizen.module.css";

/** 입장: 가입 없이 비회원으로 바로, 또는 회원 로그인(시연이라 단추만). 고른 방식은 이 기기에 기억 */
export function LoginScreen() {
  const router = useRouter();
  function enter(mode: Session["mode"]) {
    setSession({ mode });
    router.replace("/citizen");
  }
  return (
    <Page wide header={<Header title="Light On Seoul" />}>
      <div className={`${s.root} ${s.login}`}>
        <span className={s.loginArt}>
          <Image src="/demo/floor.jpg" alt="밤 골목 바닥에 비춘 작품" fill sizes="(min-width: 900px) 50vw, 100vw" priority />
          <span className={s.loginGobo}>
            <Image src={workById("w005")!.image} alt="" fill sizes="(min-width: 900px) 35vw, 70vw" />
          </span>
        </span>
        <div className={s.loginBox}>
          <div className={s.titleBlock}>
            <h2 className={s.h2}>밤 골목 바닥의 작품을 만납니다</h2>
            <p className={`${s.sub} ${s.lines}`}>{"도봉구 테마길 5곳에서 신생작가 작품을 비춥니다.\n가입하지 않아도 작품과 굿즈를 살 수 있습니다."}</p>
          </div>
          <div className={s.actions}>
            <Button size="large" full onClick={() => enter("guest")}>
              비회원으로 시작
            </Button>
            <Button mode="outlined" size="large" full onClick={() => enter("member")}>
              회원 로그인
            </Button>
          </div>
          <p className={`${s.caption} ${s.lines}`}>{"시연 화면이라 회원 로그인은 단추만 누르면 됩니다.\n고른 방식은 이 기기에 기억합니다."}</p>
        </div>
      </div>
    </Page>
  );
}
