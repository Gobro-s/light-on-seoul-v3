"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/shared/ui";
import { alleyById, district, quarter, trackLabel, type Artist } from "@/entities/bonseon/data";
import { ACCOUNT_KEY, myGoods, myWorks, store } from "../model";
import { ArtistShell } from "./Shell";
import { Row } from "./parts";
import s from "../artist.module.css";

/** 5-6 마이: 포트폴리오 프로필, 전시 확인서, 로그아웃 */
export function My() {
  const router = useRouter();
  function logout() {
    store(ACCOUNT_KEY, null);
    router.replace("/artist/login");
  }
  return (
    <ArtistShell title="마이" active="마이">
      {({ artist }) => (
        <div className={s.cols}>
          <div className={s.col}>
            <section className={`${s.card} ${s.noPrint}`} aria-label="프로필">
              <h3>{artist.name}</h3>
              <dl className={s.rows}>
                <Row k="구분" v={artist.kind === "goods" ? "굿즈 작가" : `전시 작가 · ${trackLabel[artist.track!]}`} />
                <Row k="분야" v={artist.field} />
                {artist.school && <Row k="학교" v={artist.school} />}
                <Row k="나이" v={`만 ${artist.age}세`} />
                <Row k="참여" v={`${artist.quarters}개 분기`} />
                <Row k="계정" v={artist.id} />
              </dl>
              <p className={s.muted}>시민이 작품 QR을 찍으면 이 프로필과 작품이 작가 포트폴리오로 보입니다.</p>
              <Button mode="outlined" href={artist.kind === "goods" ? `/citizen/market/${myGoods(artist)[0].id}` : `/citizen/q/${myWorks(artist)[0].id}`}>
                시민에게 보이는 페이지
              </Button>
            </section>
          </div>
          <div className={s.col}>
            {artist.kind === "exhibit" && <Certificate artist={artist} />}
            <Button className={s.noPrint} mode="tonal" size="large" full onClick={logout}>로그아웃</Button>
          </div>
        </div>
      )}
    </ArtistShell>
  );
}

function Certificate({ artist }: { artist: Artist }) {
  const work = myWorks(artist)[0];
  const alley = alleyById(work.alleyId)!;
  return (
    <section className={s.card} aria-label="전시 확인서">
      <div className={s.cert}>
        <h3>전시 확인서</h3>
        <dl className={s.rows}>
          <Row k="작가" v={artist.name} />
          <Row k="전시" v={`Light On Seoul ${quarter.label}`} />
          <Row k="기간" v={quarter.period} />
          <Row k="장소" v={`${district} ${alley.name}(${alley.route})`} />
          <Row k="작품" v={`「${work.title}」 바닥 투사`} />
          <Row k="형식" v="골목 단체 전시" />
        </dl>
        <p>발급 서울특별시</p>
      </div>
      {artist.track === "prep" && (
        <p className={s.body}>예비작가는 이 확인서가 첫 발표 이력이 됩니다. 만 39세 이하라면 다음 분기부터 청년작가 갈래로 신청할 수 있습니다.</p>
      )}
      <Button className={s.noPrint} mode="outlined" onClick={() => window.print()}>확인서 인쇄</Button>
    </section>
  );
}
