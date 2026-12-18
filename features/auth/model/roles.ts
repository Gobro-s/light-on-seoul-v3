// 역할과 역할별 첫 화면. 역할은 계정의 app_metadata.role에 있고 사용자가 스스로 바꿀 수 없다.
export const ROLES = ["admin", "shop", "artist", "maker"] as const;
export type Role = (typeof ROLES)[number];

export const HOME: Record<Role, string> = { admin: "/admin", shop: "/shop", artist: "/artist", maker: "/maker" };
export const ROLE_NAME: Record<Role, string> = { admin: "관리자", shop: "가게", artist: "전시 작가", maker: "굿즈 작가" };

/** 스스로 가입할 수 있는 역할. 관리자와 가게 계정은 미리 만든 것만 쓴다. */
export const SIGNUP_ROLES = ["artist", "maker"] as const satisfies readonly Role[];

/** 시연 계정: 심사위원이 로그인 없이 역할 주소로 들어오면 이 계정으로 들어간다(비밀번호는 서버의 DEMO_PASSWORD) */
export const DEMO_ACCOUNT: Record<Role, string> = { admin: "admin", shop: "shop1", artist: "artist1", maker: "maker1" };
export const demoEmail = (role: Role) => `${DEMO_ACCOUNT[role]}@lightonseoul.test`;

export function asRole(v: unknown): Role | null {
  return ROLES.includes(v as Role) ? (v as Role) : null;
}

/** 이 주소에 들어가려면 필요한 역할. 역할이 필요 없는 주소면 null. */
export function requiredRole(pathname: string): Role | null {
  return ROLES.find(r => pathname === HOME[r] || pathname.startsWith(HOME[r] + "/")) ?? null;
}

/** 로그인 뒤 갈 곳. next가 그 역할의 주소일 때만 따르고, 아니면 역할의 첫 화면. */
export function landingFor(role: Role, next: string | null): string {
  return next && next.startsWith("/") && !next.startsWith("//") && requiredRole(next) === role ? next : HOME[role];
}
