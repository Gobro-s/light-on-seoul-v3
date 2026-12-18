"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { BottomNav, Header, Page, type IconName } from "@/shared/ui";
import { useLive, type LiveState } from "@/shared/demo/live";
import { artistById, type Artist } from "@/entities/bonseon/data";
import { ACCOUNT_KEY, artistTabs, useStored } from "../model";
import s from "../artist.module.css";


/** 작가 화면 틀. 이 기기에 기억한 계정이 없으면 입장 화면으로 보낸다.
 *  guest면 계정 없이도 그린다(공모 신청). */
export function ArtistShell<G extends boolean = false>({ title, active, guest, children }: {
  title: string;
  active: IconName;
  guest?: G;
  children: (ctx: { artist: G extends true ? Artist | null : Artist; live: LiveState | null }) => ReactNode;
}) {
  const id = useStored(ACCOUNT_KEY);
  const artist = id ? (artistById(id) ?? null) : null;
  const live = useLive();
  const router = useRouter();
  const lost = id !== undefined && !artist && !guest;

  useEffect(() => {
    if (lost) router.replace("/artist/login");
  }, [lost, router]);

  const ready = id !== undefined && (artist || guest);
  return (
    <div className={s.root}>
      <Page
        wide
        header={<Header title={title} back={!artist && guest} />}
        nav={artist ? <BottomNav tabs={artistTabs(artist)} active={active} /> : undefined}
      >
        {ready ? children({ artist: artist as Artist, live }) : <p className={s.muted}>불러오는 중입니다.</p>}
      </Page>
    </div>
  );
}
