"use client";

import type { ReactNode } from "react";
import { look, BottomNav, Header, Page, type IconName } from "@/shared/ui";
import { useLive, type LiveState } from "@/shared/demo/live";
import { useLogin } from "@/shared/demo/login";
import type { Artist } from "@/entities/bonseon/data";
import { accountOf, artistTabs } from "../model";
import s from "../artist.module.css";


/** 작가 화면 틀. 로그인한 계정으로 시연 작가를 정한다(model accountOf).
 *  guest면 계정 없이도 그린다(공모 신청). */
export function ArtistShell<G extends boolean = false>({ title, active, guest, children }: {
  title: string;
  active: IconName;
  guest?: G;
  children: (ctx: { artist: G extends true ? Artist | null : Artist; live: LiveState | null }) => ReactNode;
}) {
  const login = useLogin();
  const artist = login === undefined ? undefined : accountOf(login);
  const live = useLive();
  const ready = artist !== undefined && (artist || guest);
  return (
    <div className={s.root}>
      <Page
        wide
        header={<Header title={title} back={!artist && guest} />}
        nav={artist ? <BottomNav tabs={artistTabs(artist)} active={active} /> : undefined}
      >
        <div className={look.stack}>
          {ready ? children({ artist: artist as Artist, live }) : <p className={look.caption}>{login === null ? "로그인이 필요합니다." : "불러오는 중입니다."}</p>}
        </div>
      </Page>
    </div>
  );
}
