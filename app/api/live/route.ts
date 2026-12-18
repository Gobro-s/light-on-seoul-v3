import { applyLive, liveState } from "@/shared/demo/live-server";

const headers = { "Cache-Control": "no-store" };

export async function GET() {
  return Response.json(await liveState(), { headers });
}

export async function POST(request: Request) {
  try {
    const text = await request.text();
    if (text.length > 20_000) return Response.json({ error: "입력이 너무 큽니다." }, { status: 413 });
    const event = JSON.parse(text);
    // 참가비 납부는 결제 승인(features/artist/api/fee.ts)만 적는다
    if (event?.type === "feePaid") return Response.json({ error: "참가비는 결제로만 냅니다." }, { status: 403 });
    return Response.json(await applyLive(event), { headers });
  } catch (error) {
    const message = error instanceof Error && /[가-힣]/.test(error.message) ? error.message : "입력 형식을 확인해 주세요.";
    return Response.json({ error: message }, { status: 400 });
  }
}
