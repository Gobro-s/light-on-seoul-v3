import s from "./admin.module.css";

export type Bar = { key: string; label: string; value: number; sub?: string };

/** 눈금 끝값을 1·2·2.5·5·10 단위로 올린다. 예: 24 → 25, 4,180 → 5,000 */
export function niceMax(max: number) {
  if (max <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(max));
  const m = max / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
}

const num = (n: number) => n.toLocaleString("ko-KR", { maximumFractionDigits: 1 });

/**
 * 보라 막대 + 옅은 바탕 막대. 축 이름·단위·출처를 늘 붙인다.
 * vertical: 시간처럼 순서가 있는 값(세로 막대). 아니면 이름이 긴 항목(가로 막대).
 */
export function BarChart({ title, bars, unit, axis, source, vertical, dense, highlight }: {
  title: string;
  bars: Bar[];
  /** 값 단위. 예: %, 회 */
  unit: string;
  /** 항목 축 이름. 예: 시각, 장비 */
  axis: string;
  source: string;
  vertical?: boolean;
  /** 세로 막대가 많을 때: 좁은 폭에서 값과 짝수 번째 이름을 숨긴다 */
  dense?: boolean;
  /** 진하게 보일 막대 key */
  highlight?: string;
}) {
  const top = niceMax(Math.max(0, ...bars.map((b) => b.value)));
  const ticks = [top, top / 2, 0];
  const pct = (v: number) => `${(v / top) * 100}%`;

  return (
    <figure className={s.chart}>
      <figcaption className={s.chartTitle}>
        <b>{title}</b>
        <span>
          {axis} · 단위 {unit}
        </span>
      </figcaption>
      {vertical ? (
        <div className={s.vChart}>
          <div className={s.vTicks} aria-hidden="true">
            {ticks.map((t) => (
              <span key={t}>{num(t)}</span>
            ))}
          </div>
          <ol className={s.vBars} data-dense={dense || undefined}>
            {bars.map((b) => (
              <li key={b.key} data-on={b.key === highlight || undefined}>
                <span className={s.vValue}>{num(b.value)}</span>
                <span className={s.vTrack}>
                  <span style={{ height: pct(b.value) }} />
                </span>
                <span className={s.vLabel}>{b.label}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <>
          <ol className={s.hBars}>
            {bars.map((b) => (
              <li key={b.key} data-on={b.key === highlight || undefined}>
                <span className={s.hLabel}>
                  {b.label}
                  {b.sub && <small>{b.sub}</small>}
                </span>
                <span className={s.hTrack}>
                  <span style={{ width: pct(b.value) }} />
                </span>
                <span className={s.hValue}>{num(b.value)}</span>
              </li>
            ))}
          </ol>
          <div className={s.hAxis} aria-hidden="true">
            <span className={s.axisRow}>
              {[...ticks].reverse().map((t) => (
                <span key={t}>{num(t)}</span>
              ))}
            </span>
          </div>
        </>
      )}
      <p className={s.source}>출처: {source}</p>
    </figure>
  );
}
