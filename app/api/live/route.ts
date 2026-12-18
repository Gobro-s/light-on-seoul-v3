import { applyLive, liveState } from "@/shared/demo/live-server";

const headers = { "Cache-Control": "no-store" };

export async function GET() {
  return Response.json(await liveState(), { headers });
}

export async function POST(request: Request) {
  try {
    const text = await request.text();
    if (text.length > 20_000) return Response.json({ error: "입력이 너무 큽니다." }, { status: 413 });
    return Response.json(await applyLive(JSON.parse(text)), { headers });
  } catch (error) {
    const message = error instanceof Error && /[가-힣]/.test(error.message) ? error.message : "입력 형식을 확인해 주세요.";
    return Response.json({ error: message }, { status: 400 });
  }
}
