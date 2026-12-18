// 요청마다 로그인 세션을 갱신하고, 역할 주소(/city, /ops, /shop, /artist)는 그 역할만 들어가게 막는다. 규칙은 features/auth/model/roles.ts.
import { NextResponse, type NextRequest } from "next/server";
import { allowedRoles, asRole, HOME } from "@/features/auth/model/roles";
import { updateSession } from "@/shared/supabase/proxy";

export async function proxy(request: NextRequest) {
  const { response, user } = await updateSession(request);
  // shortcut: 디자인 단계에는 목업 화면이 비밀번호 없이 열려야 해서 기본은 막지 않는다.
  // 기능을 연결해 진짜 로그인으로 시연할 때 .env.local에 AUTH_GUARD=on. 실제 데이터는 이 스위치와 상관없이 DB 권한(RLS)이 지킨다.
  if (process.env.AUTH_GUARD !== "on") return response();
  const allowed = allowedRoles(request.nextUrl.pathname);
  if (!allowed) return response();

  const role = asRole(user?.app_metadata?.role);
  if (role && allowed.includes(role)) return response();

  const url = request.nextUrl.clone();
  url.search = "";
  if (!user) {
    url.pathname = "/login";
    url.searchParams.set("next", request.nextUrl.pathname);
  } else {
    url.pathname = role ? HOME[role] : "/login";   // 로그인했지만 다른 역할이면 자기 첫 화면으로
  }
  const redirect = NextResponse.redirect(url);
  response().cookies.getAll().forEach(c => redirect.cookies.set(c));   // 갱신된 세션 쿠키를 잃지 않게
  return redirect;
}

export const config = {
  // 정적 파일과 그림은 건너뛴다
  matcher: ["/((?!_next/static|_next/image|favicon.ico|art/|demo/|.*\\.(?:svg|png|jpg|jpeg|mp4|pdf)$).*)"],
};
