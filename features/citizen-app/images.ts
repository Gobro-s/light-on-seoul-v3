/**
 * 시민 앱 시연 그림(public/citizen, Gemini로 만듦). 작품은 제목 앞말 18종(방학천·귀갓길…)에, 굿즈는 12종에 하나씩 맞춤.
 * ponytail: 공용 data.ts의 image가 /demo 그림이라 시민 화면에서만 바꿔 씀. data.ts가 이 경로를 쓰게 되면(공용 요청) 이 파일은 지움
 */
export const workImage = (workId: string) => `/citizen/art/${String(((Number(workId.slice(1)) - 1) % 18) + 1).padStart(2, "0")}.jpg`;
export const goodsImage = (goodsId: string) => `/citizen/goods/${goodsId}.jpg`;
export const itemImage = (id: string) => (id.startsWith("w") ? workImage(id) : goodsImage(id));
