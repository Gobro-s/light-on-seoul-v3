/** 두 점 사이 거리(m). 골목 몇백 m라 평면 근사로 충분하다 */
function meters([lat1, lng1]: [number, number], [lat2, lng2]: [number, number]) {
  const y = (lat2 - lat1) * 111_320;
  const x = (lng2 - lng1) * 111_320 * Math.cos(((lat1 + lat2) / 2) * (Math.PI / 180));
  return Math.hypot(x, y);
}

/** 골목 선(path)의 처음부터 비율 t(0~1) 지점의 [위도, 경도]. 장비 자리를 선 위에 찍을 때 쓴다 */
export function pointAlong(path: [number, number][], t: number): [number, number] {
  const seg = path.slice(1).map((p, i) => meters(path[i], p));
  let left = Math.min(Math.max(t, 0), 1) * seg.reduce((a, b) => a + b, 0);
  for (let i = 0; i < seg.length; i++) {
    if (left <= seg[i] || i === seg.length - 1) {
      const k = seg[i] ? Math.min(left / seg[i], 1) : 0;
      const [a, b] = [path[i], path[i + 1]];
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    }
    left -= seg[i];
  }
  return path[0];
}
