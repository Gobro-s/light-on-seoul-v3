import s from "./skeleton.module.css";

/** 불러오는 동안 자리를 잡아 두는 회색 상자. 예: <Skeleton w="60%" h={20} /> */
export function Skeleton({ w = "100%", h = 16, round = false }: { w?: number | string; h?: number | string; round?: boolean }) {
  return <span className={s.bone} style={{ width: w, height: h, borderRadius: round ? "50%" : undefined }} aria-hidden />;
}

const cards = (n: number, h: number) => Array.from({ length: n }, (_, i) => <Skeleton key={i} h={h} />);

/** 작품·굿즈 카드 자리: 그림, 제목, 설명 두 줄, 날짜. 목록 끝에서 더 불러올 때도 쓴다 */
export function SkeletonCard() {
  return (
    <div className={s.card} aria-hidden>
      <Skeleton h={120} />
      <Skeleton w="75%" h={20} />
      <Skeleton w="90%" h={36} />
      <Skeleton w="30%" h={14} />
    </div>
  );
}

const cardList = (n: number) => Array.from({ length: n }, (_, i) => <SkeletonCard key={i} />);

/** 화면 전체 자리. web = 서울시·운영사(왼쪽 메뉴), app = 방문객·가게·작가(휴대폰 앱 모양). loading.tsx에서 쓴다 */
export function SkeletonScreen({ kind }: { kind: "web" | "app" }) {
  if (kind === "web")
    return (
      <div className={s.web} role="status" aria-label="불러오는 중">
        <div className={s.webSide}>
          <Skeleton w={150} h={28} />
          <Skeleton w={32} h={32} />
          {cards(8, 40)}
        </div>
        <div className={s.webMain}>
          <div className={s.webHead}>
            <Skeleton w={180} h={32} />
          </div>
          <div className={s.row}>{cards(4, 96)}</div>
          <div className={s.row}>{cardList(3)}</div>
          <Skeleton h={320} />
          <Skeleton h={160} />
        </div>
      </div>
    );
  return (
    <div className={s.app} role="status" aria-label="불러오는 중">
      <div className={s.appHead}>
        <Skeleton w={140} h={24} />
        <Skeleton w={32} h={32} round />
      </div>
      <Skeleton h={220} />
      <Skeleton w="50%" h={22} />
      <div className={s.row}>{cardList(4)}</div>
    </div>
  );
}
