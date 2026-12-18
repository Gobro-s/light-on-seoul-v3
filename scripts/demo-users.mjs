// 시연 계정을 만들고 역할과 가게 주인을 붙인다. 이미 있으면 역할만 맞춘다. 여러 번 돌려도 된다.
// 실행: DEMO_PASSWORD=... npm run db:users   (.env.local의 SUPABASE_SECRET_KEY 필요)
import { createClient } from "@supabase/supabase-js";

const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SECRET_KEY: key, DEMO_PASSWORD: password } = process.env;
if (!url || !key) throw new Error(".env.local에 NEXT_PUBLIC_SUPABASE_URL과 SUPABASE_SECRET_KEY가 있어야 합니다.");
if (!password || password.length < 8) throw new Error("DEMO_PASSWORD(8자 이상)를 함께 넘겨 주세요.");

const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const accounts = [
  ["admin", "admin"],
  ...[1, 2, 3, 4, 5, 6].map(n => [`shop${n}`, "shop"]),
  ["artist1", "artist"], ["artist2", "artist"],
  ["maker1", "maker"],
];

const { data: { users }, error: listError } = await db.auth.admin.listUsers({ perPage: 1000 });
if (listError) throw listError;

for (const [name, role] of accounts) {
  const email = `${name}@lightonseoul.test`;
  let user = users.find(u => u.email === email);
  if (user) {
    const { error } = await db.auth.admin.updateUserById(user.id, { app_metadata: { role } });
    if (error) throw error;
  } else {
    const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { role } });
    if (error) throw error;
    user = data.user;
  }
  if (role === "shop") {
    const { error } = await db.from("shops").update({ owner_id: user.id }).eq("id", Number(name.slice(4)));
    if (error) throw error;
  }
  console.log(`${email}  ${role}`);
}
console.log(`${accounts.length}개 계정 준비 완료`);
