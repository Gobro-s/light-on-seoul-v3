// 요청마다 로그인 세션을 갱신하고, 역할 주소(/admin, /shop, /artist, /maker)는 그 역할만 들어가게 막는다.
import { NextResponse, type NextRequest } from "next/server";
import { asRole, demoEmail, HOME, requiredRole } from "@/features/auth/model/roles";
import { updateSession } from "@/shared/supabase/proxy";

export async function proxy(request: NextRequest) {
  const need = requiredRole(request.nextUrl.pathname);
  // 로그인 없이 보는 화면(방문객 등)에 로그인 흔적(sb- 쿠키)도 없으면 Supabase에 확인하러 가지 않는다
  if (!need && !request.cookies.getAll().some(c => c.name.startsWith("sb-"))) return NextResponse.next();
  const { response, user, db } = await updateSession(request);
  if (!need) return response();

  const role = asRole(user?.app_metadata?.role);
  if (role === need) return response();

  // 시연: 심사위원은 로그인 없이 어느 역할 주소로든 바로 들어간다. 그 역할의 시연 계정으로 서버에서 로그인시킨다.
  // shortcut: 주소를 아는 누구나 시연 계정으로 들어온다(시연 DB 전용). 실제 운영이면 이 블록을 빼고 로그인 화면으로 보낸다.
  const password = process.env.DEMO_PASSWORD;
  if (password) {
    const { error } = await db.auth.signInWithPassword({ email: demoEmail(need), password });
    if (!error) return response();
  }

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
