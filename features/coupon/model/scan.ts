// 작품 QR을 찍은 시각. 쿠폰에 찍어 "오늘 다녀감"을 보여 준다.
// 같은 날 같은 자리를 다시 열면 처음 찍은 시각을 그대로 쓴다(새로 고쳐도 시각이 바뀌지 않게).
// ponytail: 기기 시계 기준이라 사용자가 바꿀 수 있다. 정식은 record_visit가 DB 시각을 돌려주게 한다.
const day = (d: Date) => d.toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" });

export function scanTime(surfaceId: number, now = new Date()): Date {
  const key = `los-scan-${surfaceId}`;
  const prev = localStorage.getItem(key);
  if (prev && day(new Date(prev)) === day(now)) return new Date(prev);
  localStorage.setItem(key, now.toISOString());
  return now;
}

export function isToday(d: Date, now = new Date()) {
  return day(d) === day(now);
}

/** 예: 12월 19일(토) 오전 12:52 */
export function scanLabel(d: Date) {
  const date = d.toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric", weekday: "short" });
  const time = d.toLocaleTimeString("ko-KR", { timeZone: "Asia/Seoul", hour: "numeric", minute: "2-digit" });
  return `${date.replace(" (", "(")} ${time}`;
}
