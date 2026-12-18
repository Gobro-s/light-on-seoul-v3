"use client";

import { useEffect, useState } from "react";
import { BarChart } from "@/features/admin/common/BarChart";
import s from "@/features/admin/common/admin.module.css";
import { getVisitStats, type VisitStats } from "./api/visits";

const SOURCE = "Light On Seoul QR 방문 기록(DB visits), 같은 기기가 시각 순서로 다른 골목을 찍은 것을 동선 1회로 셈";
const REFRESH_MS = 15_000; // 시연 중 QR을 찍으면 15초 안에 반영

/** 실제 DB 방문 기록: 골목별 방문 수와 골목 사이 동선 */
export function VisitFlows() {
  const [stats, setStats] = useState<VisitStats | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const load = () =>
      document.hidden ||
      getVisitStats()
        .then((v) => (setStats(v), setError("")))
        .catch((e: Error) => setError(e.message));
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => clearInterval(id);
  }, []);

  return (
    <section className={s.section} aria-labelledby="visit-head">
      <div className={s.sectionHead}>
        <h2 id="visit-head">QR 방문과 골목 동선</h2>
        <p>{stats ? `방문 ${stats.total.toLocaleString("ko-KR")}회 · 기기 ${stats.devices.toLocaleString("ko-KR")}대` : "실제 방문 기록"}</p>
      </div>
      {error ? (
        <p className={s.note}>{error}</p>
      ) : !stats ? (
        <p className={s.note}>방문 기록을 불러오고 있습니다.</p>
      ) : stats.total === 0 ? (
        <p className={s.note}>아직 QR 방문 기록이 없습니다. 방문객이 작품 QR을 찍으면 여기에 쌓입니다.</p>
      ) : (
        <div className={s.splitEven}>
          <section className={s.card} aria-label="골목별 QR 방문">
            <BarChart
              title="골목별 QR 방문"
              unit="회"
              axis="골목"
              bars={stats.byAlley.map((a) => ({ key: a.name, label: a.name, value: a.count }))}
              source={SOURCE}
            />
          </section>
          <div className={`${s.card} ${s.tableWrap}`}>
            <table className={s.table}>
              <caption className={s.cardTitle}>골목 사이 동선</caption>
              <thead>
                <tr>
                  <th scope="col">동선</th>
                  <th scope="col" className={s.right}>이동</th>
                </tr>
              </thead>
              <tbody>
                {stats.flows.length === 0 ? (
                  <tr>
                    <td colSpan={2}>두 골목 이상을 찍은 기기가 아직 없습니다.</td>
                  </tr>
                ) : (
                  stats.flows.slice(0, 10).map((f) => (
                    <tr key={`${f.from}>${f.to}`}>
                      <th scope="row">
                        {f.from} → {f.to}
                      </th>
                      <td className={s.right}>{f.moves.toLocaleString("ko-KR")}회</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <p className={s.source}>출처: {SOURCE}</p>
          </div>
        </div>
      )}
    </section>
  );
}
