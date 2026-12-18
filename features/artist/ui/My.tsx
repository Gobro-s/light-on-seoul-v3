"use client";

import { look, Button, Person, Tag } from "@/shared/ui";
import { alleyById, district, quarter, trackLabel, type Artist } from "@/entities/bonseon/data";
import { logout } from "@/shared/demo/login";
import { myGoods, myWorks } from "../model";
import { ArtistShell } from "./Shell";
import { Row } from "./parts";
import s from "../artist.module.css";

/** 5-6 마이: 포트폴리오 프로필, 전시 확인서, 로그아웃 */
export function My() {
  return (
    <ArtistShell title="마이" active="마이">
      {({ artist }) => (
        <>
          <div className={`${s.cols} ${s.colsEven} ${s.noPrint}`}>
            <div className={look.stack}>
              <section className={`${look.card} ${s.noPrint}`} aria-label="프로필">
                <div className={look.cardHead}>
                  <h3 className={look.h3}>프로필</h3>
                  <Tag tone="inverse">{artist.kind === "goods" ? "굿즈 작가" : trackLabel[artist.track!]}</Tag>
                </div>
                <Person name={artist.name}>
                  <p className={look.caption}>{artist.kind === "goods" ? "굿즈 작가" : "전시 작가"} · {artist.field}</p>
                </Person>
                <dl className={look.facts}>
                  {artist.school && <Row k="학교" v={artist.school} />}
                  <Row k="나이" v={`만 ${artist.age}세`} />
                  <Row k="참여" v={`${artist.quarters}개 분기`} />
                  <Row k="계정" v={artist.id} />
                </dl>
              </section>
            </div>
            <div className={`${look.stack} ${s.noPrint}`}>
              <section className={look.card} aria-label="시민에게 보이는 페이지">
                <p className={look.caption}>시민이 작품 QR을 찍으면 이 프로필과 작품이 작가 포트폴리오로 보입니다.</p>
                <Button mode="outlined" href={artist.kind === "goods" ? `/s/market/${myGoods(artist)[0].id}` : `/s/artists/${artist.id}`}>
                  시민에게 보이는 페이지
                </Button>
              </section>
              <Button className={s.noPrint} mode="tonal" size="large" full onClick={logout}>로그아웃</Button>
            </div>
          </div>
          {artist.kind === "exhibit" && <Certificate artist={artist} />}
        </>
      )}
    </ArtistShell>
  );
}

function Certificate({ artist }: { artist: Artist }) {
  const mine = myWorks(artist);
  const alley = alleyById(artist.alleyId!)!;
  return (
    <section className={look.card} aria-label="전시 확인서">
      <div className={s.cert}>
        <h3 className={look.h3}>전시 확인서</h3>
        <dl className={look.facts}>
          <Row k="작가" v={artist.name} />
          <Row k="전시" v={`Light On Seoul ${quarter.label}`} />
          <Row k="기간" v={quarter.period} />
          <Row k="장소" v={`${district} ${alley.name}(${alley.route})`} />
          <Row k="작품" v={`${mine.map((w) => `"${w.title}"`).join(", ")} 바닥 투사`} />
          <Row k="형식" v="골목 단체 전시" />
        </dl>
        <p>발급 서울특별시</p>
      </div>
      {artist.track === "prep" && (
        <p className={look.body}>예비작가는 이 확인서가 첫 발표 이력이 됩니다. 만 39세 이하라면 다음 분기부터 청년작가 갈래로 신청할 수 있습니다.</p>
      )}
      <Button className={s.noPrint} mode="outlined" onClick={() => window.print()}>확인서 인쇄</Button>
    </section>
  );
}
