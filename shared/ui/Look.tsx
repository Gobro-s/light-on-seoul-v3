import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./icons";
import look from "./look.module.css";

/** 방문객 화면과 같은 모양 묶음(카드·글자·사실 줄·목록 줄 등). 예: <section className={look.card}> */
export { look };

/** 정사각 그림. size "list" = 목록 썸네일(72), round = 원형 */
export function Thumb({ src, alt = "", size, round = false, priority = false }: { src: string; alt?: string; size?: number | "list"; round?: boolean; priority?: boolean }) {
  const fixedSize = size === "list" ? "var(--list-thumb-size)" : size;
  return (
    <span className={`${look.thumb} ${round ? look.thumbRound : ""}`} style={fixedSize ? { width: fixedSize, height: fixedSize } : undefined}>
      <Image src={src} alt={alt} fill priority={priority} sizes={size === "list" ? "72px" : size ? `${size}px` : "(min-width: 900px) 25vw, 50vw"} />
    </span>
  );
}

/** 사람 줄: 아바타 + 이름, 아래 한 줄. 예: <Person name="김하린"><p className={look.caption}>예비작가</p></Person> */
export function Person({ name, children }: { name: string; children?: ReactNode }) {
  return (
    <div className={look.artist}>
      <span className={look.avatar}>
        <Icon name="마이" />
      </span>
      <div>
        <b>{name}</b>
        {children}
      </div>
    </div>
  );
}

/** 고보 무대: 어두운 바닥에 둥근 작품. children 을 주면 그림 대신 넣는다(바뀌는 그림 등) */
export function GoboStage({ src, alt = "", caption, children }: { src?: string; alt?: string; caption?: ReactNode; children?: ReactNode }) {
  return (
    <figure className={look.gobo}>
      <span className={look.goboStage}>
        <span className={look.goboLight}>{children ?? (src && <Thumb src={src} alt={alt} round />)}</span>
      </span>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

/** 목록 한 줄(<ul className={look.rows}> 안). href 가 있으면 링크와 오른쪽 화살표, end 는 오른쪽 값 */
export function ListRow({ href, image, round, title, sub, end }: { href?: string; image?: string; round?: boolean; title: ReactNode; sub?: ReactNode; end?: ReactNode }) {
  const inner = (
    <>
      {image && <Thumb src={image} size="list" round={round} />}
      <span className={look.rowText}>
        <b>{title}</b>
        {sub && <span>{sub}</span>}
      </span>
      {end && <span className={look.rowEnd}>{end}</span>}
      {href && <Icon name="다음" size={18} />}
    </>
  );
  return (
    <li>
      {href ? (
        <Link href={href} className={look.row}>
          {inner}
        </Link>
      ) : (
        <div className={look.row}>{inner}</div>
      )}
    </li>
  );
}
