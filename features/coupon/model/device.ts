// 방문객 기기 번호. 로그인이 없으므로 브라우저가 처음 한 번 만들어 localStorage에 둔다.
// 창을 닫아도 남고, 브라우저 기록을 지우거나 다른 브라우저로 열면 새로 생긴다.
const KEY = "los-device-id";

export function getDeviceId(): string {
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(KEY, id);
  }
  return id;
}
