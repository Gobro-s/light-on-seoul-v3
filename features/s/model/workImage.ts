// 자연 테마(r1)의 첫 여섯 작품. 목록과 DB에서 읽은 상세 화면 모두 작품 번호로 연결합니다.
// 다른 테마도 /s/art/01.jpg 등을 공유하므로 기존 그림 파일은 덮어쓰지 않습니다.
const originals: Partial<Record<string, string>> = {
  w001: "01-fern",
  w002: "02-stream",
  w003: "03-bamboo",
  w004: "04-cosmos",
  w005: "05-ginkgo",
  w006: "06-deer",
};

export function isNatureOriginal({ id }: { id: string }) {
  return originals[id] !== undefined;
}

export function workImage({ id, image }: { id: string; image: string }) {
  const original = originals[id];
  return original ? `/s/art/nature/${original}.webp` : image;
}
