// 서버에서 지금 로그인한 사람과 역할을 읽는다.
import { createClient } from "@/shared/supabase/server";
import { asRole } from "../model/roles";

export async function getMe() {
  const db = await createClient();
  const { data } = await db.auth.getUser();
  if (!data.user) return null;
  return { email: data.user.email ?? "", role: asRole(data.user.app_metadata?.role) };
}
