// 역할과, 역할이 들어갈 수 있는 주소. 역할은 계정의 app_metadata.role에 있고 사용자가 스스로 바꿀 수 없다.
export const ROLES = ["admin", "shop", "artist", "maker"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_NAME: Record<Role, string> = { admin: "관리자", shop: "가게", artist: "전시 작가", maker: "굿즈 작가" };

/** 로그인이 필요한 주소와 들어갈 수 있는 역할. 관리자는 서울시(/city)와 운영사(/ops), 굿즈 작가는 작가 화면을 함께 쓴다. */
const AREAS: { prefix: string; roles: readonly Role[] }[] = [
  { prefix: "/city", roles: ["admin"] },
  { prefix: "/ops", roles: ["admin"] },
  { prefix: "/shop", roles: ["shop"] },
  { prefix: "/artist", roles: ["artist", "maker"] },
];

/** 로그인 뒤 처음 가는 곳 */
export const HOME: Record<Role, string> = { admin: "/city", shop: "/shop", artist: "/artist", maker: "/artist" };

/** 스스로 가입할 수 있는 역할. 관리자와 가게 계정은 미리 만든 것만 쓴다. */
export const SIGNUP_ROLES = ["artist", "maker"] as const satisfies readonly Role[];

export function asRole(v: unknown): Role | null {
  return ROLES.includes(v as Role) ? (v as Role) : null;
}

const under = (path: string, prefix: string) => path === prefix || path.startsWith(prefix + "/");

/** 이 주소에 들어갈 수 있는 역할들. 로그인이 필요 없는 주소면 null. 각 화면의 입장(…/login)은 열어 둔다. */
export function allowedRoles(pathname: string): readonly Role[] | null {
  const area = AREAS.find(a => under(pathname, a.prefix));
  if (!area || pathname === area.prefix + "/login") return null;
  return area.roles;
}

/** 로그인 뒤 갈 곳. next가 그 역할이 들어갈 수 있는 주소일 때만 따르고, 아니면 역할의 첫 화면. */
export function landingFor(role: Role, next: string | null): string {
  return next && next.startsWith("/") && !next.startsWith("//") && allowedRoles(next)?.includes(role) ? next : HOME[role];
}
