// proxy.ts 전용. 요청마다 로그인 세션을 갱신해 응답 쿠키에 싣고, 로그인한 사용자를 돌려준다.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const db = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: list => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  // getUser는 Supabase에 토큰을 확인받는다(쿠키만 믿지 않는다)
  const { data } = await db.auth.getUser();
  return { response: () => response, user: data.user, db };
}
