import { Button } from "@/shared/ui";
import { signOut } from "../api/actions";

export function LogoutButton() {
  return (
    <form action={signOut}>
      <Button type="submit" mode="neutral" size="small">로그아웃</Button>
    </form>
  );
}
