// 서버 전용. 비밀 키로 권한(RLS)을 건너뛴다. 클라이언트 컴포넌트에서 불러오면 안 된다.
// 쓰는 곳: 작가 지원 저장(submit_application)처럼 사용자가 꾸며 보내면 안 되는 일.
import { createClient } from "@supabase/supabase-js";

export function createAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("SUPABASE_SECRET_KEY가 .env.local에 없습니다.");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
