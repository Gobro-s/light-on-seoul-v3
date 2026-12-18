// 브라우저(클라이언트 컴포넌트)용. 공개 키만 쓰고, 막을 것은 DB 권한(RLS)이 막는다.
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
