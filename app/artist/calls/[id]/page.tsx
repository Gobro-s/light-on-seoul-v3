import { notFound } from "next/navigation";
import { nextQuarter } from "@/entities/bonseon/data";
import { Apply } from "@/features/artist-app/ui/Apply";

// 공모 상세·신청. 지금 열린 공모는 다음 분기 하나(id = nextQuarter.id, 예: 2027-1)
export function generateStaticParams() {
  return [{ id: nextQuarter.id }];
}

export default async function Page({ params }: PageProps<"/artist/calls/[id]">) {
  if ((await params).id !== nextQuarter.id) notFound();
  return <Apply />;
}
