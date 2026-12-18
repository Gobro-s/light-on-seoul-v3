import { Suspense } from "react";
import { AuthLoading, LoginScreen } from "@/features/auth";

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <Suspense fallback={<AuthLoading />}>
      <LoginScreen searchParams={searchParams} />
    </Suspense>
  );
}
