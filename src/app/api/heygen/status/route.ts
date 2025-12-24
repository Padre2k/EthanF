import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    const apiKey = process.env.HEYGEN_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "Missing HEYGEN_API_KEY" }, { status: 500 });

    const { searchParams } = new URL(req.url);
    const videoId = searchParams.get("videoId")?.trim();
    if (!videoId) return NextResponse.json({ error: "videoId is required" }, { status: 400 });

    const url = new URL("https://api.heygen.com/v1/video_status.get");
    url.searchParams.set("video_id", videoId);

    const r = await fetch(url.toString(), {
      method: "GET",
      headers: { "X-Api-Key": apiKey }
    });

    const text = await r.text();
    let json: any;
    try { json = JSON.parse(text); } catch { json = { raw: text }; }

    if (!r.ok) {
      return NextResponse.json({ error: "HeyGen status failed", details: json }, { status: r.status });
    }

    const status = json?.data?.status;
    const videoUrl = json?.data?.video_url;

    // Normalize response for iOS
    let state: "processing" | "ready" | "failed" = "processing";
    if (status === "completed" && videoUrl) state = "ready";
    else if (status === "failed") state = "failed";

    return NextResponse.json({ state, status, videoUrl, raw: json });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Unknown error" }, { status: 500 });
  }
}

