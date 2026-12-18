import { notFound } from "next/navigation";
import { workById, works } from "@/entities/bonseon/data";
import { WorkScreen } from "@/features/citizen-app/WorkScreen";

/** 바닥 QR로 처음 여는 주소라 앱 안 이동을 기다려도 됨 */
export const instant = false;

export function generateStaticParams() {
  return works.map((w) => ({ workId: w.id }));
}

export default async function Page({ params }: PageProps<"/citizen/q/[workId]">) {
  const { workId } = await params;
  if (!workById(workId)) notFound();
  return <WorkScreen workId={workId} />;
}
