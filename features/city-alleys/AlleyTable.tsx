import Link from "next/link";
import {
  alleys, alleySource, deviceRule, devicesOf, PREP_SHARE, ROTATE_SEC, SLOTS_PER_DEVICE, worksPerAlley,
} from "@/entities/bonseon/data";
import { BarChart } from "@/features/city-common/BarChart";
import s from "@/features/city-common/city.module.css";

const pct = (a: number, b: number) => `${Math.round((a / b) * 100)}%`;

/** 1-2 테마길 목록: 상권 점포·야간 관련 점포·귀갓길 길이 비교 */
export function AlleyTable() {
  return (
    <div className={s.screen}>
      <section className={s.section} aria-labelledby="t-head">
        <div className={s.sectionHead}>
          <h2 id="t-head">골목 5곳</h2>
          <p>골목 이름을 누르면 장비 자리와 작품 배치가 나옵니다</p>
        </div>
        <div className={`${s.card} ${s.tableWrap}`}>
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">골목</th>
                <th scope="col">상권</th>
                <th scope="col" className={s.right}>점포</th>
                <th scope="col" className={s.right}>야간 관련 점포</th>
                <th scope="col">귀갓길</th>
                <th scope="col" className={s.right}>길이</th>
                <th scope="col" className={s.right}>장비</th>
                <th scope="col" className={s.right}>전시 작품</th>
              </tr>
            </thead>
            <tbody>
              {alleys.map((a, i) => (
                <tr key={a.id}>
                  <th scope="row">
                    <Link href={`/city/alleys/${a.id}`} className={s.rowLink}>
                      <span className={s.alleyNo}>{i + 1}</span>
                      <span>
                        <b>{a.name}</b>
                        <small>{a.dong}</small>
                      </span>
                    </Link>
                  </th>
                  <td>
                    {a.zones.map((z) => (
                      <span key={z.code} className={s.cellLine}>
                        {z.name} <small>{z.kind}</small>
                      </span>
                    ))}
                  </td>
                  <td className={s.right}>
                    {a.zones.map((z) => (
                      <span key={z.code} className={s.cellLine}>{z.stores}곳</span>
                    ))}
                  </td>
                  <td className={s.right}>
                    {a.zones.map((z) => (
                      <span key={z.code} className={s.cellLine}>
                        {z.nightStores}곳 <small>{pct(z.nightStores, z.stores)}</small>
                      </span>
                    ))}
                  </td>
                  <td>{a.route}</td>
                  <td className={s.right}>{a.lengthM}m</td>
                  <td className={s.right}>{devicesOf(a.id).length}대</td>
                  <td className={s.right}>{worksPerAlley(a.id)}점</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className={s.source}>출처: {alleySource}. 두 상권 경계를 지나는 골목은 상권마다 한 줄씩 적었습니다.</p>
        </div>
      </section>

      <div className={s.splitEven}>
        <section className={s.card} aria-labelledby="rule-head">
          <div className={s.cardHead}>
            <h3 id="rule-head">장비와 작품 수 정하는 법</h3>
            <p>골목 길이 하나로 장비 대수, 전시 작품 수, 갈래별 작가 수가 정해집니다</p>
          </div>
          <ol className={s.rules}>
            <li>
              <b>장비 대수</b>
              <span>{deviceRule}</span>
            </li>
            <li>
              <b>고보판</b>
              <span>
                장비 1대에 {SLOTS_PER_DEVICE}장, {ROTATE_SEC}초마다 바뀝니다
              </span>
            </li>
            <li>
              <b>전시 작품</b>
              <span>장비 칸 수에서 마지막 장비의 두 칸(테마 안내, QR 안내)을 뺀 수</span>
            </li>
            <li>
              <b>작가 갈래</b>
              <span>
                예비작가 {PREP_SHARE * 100}% · 청년작가 {100 - PREP_SHARE * 100}%
              </span>
            </li>
          </ol>
        </section>
        <section className={s.card} aria-label="골목별 장비 대수">
          <BarChart
            title="골목별 장비 대수"
            unit="대"
            axis="골목"
            bars={alleys.map((a) => ({ key: a.id, label: a.name, sub: `${a.lengthM}m`, value: devicesOf(a.id).length }))}
            source={`장비 대수 규칙(${deviceRule})으로 계산`}
          />
        </section>
      </div>
    </div>
  );
}
