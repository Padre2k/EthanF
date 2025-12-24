import { NextResponse } from "next/server";

export const runtime = "nodejs"; // ensure Node runtime (not edge)

type CreateBody = {
  script: string;
  avatarId?: string;
  voiceId?: string;
};

export async function POST(req: Request) {
  try {
    const { script, avatarId, voiceId } = (await req.json()) as CreateBody;

    if (!script?.trim()) {
      return NextResponse.json({ error: "script is required" }, { status: 400 });
    }

    const apiKey = process.env.HEYGEN_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "Missing HEYGEN_API_KEY" }, { status: 500 });

    const payload = {
      video_inputs: [
        {
          character: { type: "avatar", avatar_id: avatarId ?? process.env.HEYGEN_AVATAR_ID ?? "Noah" },
          voice: {
            type: "text",
            voice_id: voiceId ?? process.env.HEYGEN_VOICE_ID ?? "76940a9adcd0490a9ce2cfe9a64a2664",
            input_text: script
          },
          background: { type: "color", value: "#0b1a2b" }
        }
      ],
      // 1080p:
      dimension: { width: 1920, height: 1080 }
    };

    const r = await fetch("https://api.heygen.com/v2/video/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Api-Key": apiKey
      },
      body: JSON.stringify(payload)
    });

    const text = await r.text();
    let json: any;
    try { json = JSON.parse(text); } catch { json = { raw: text }; }

    if (!r.ok) {
      return NextResponse.json({ error: "HeyGen request failed", details: json }, { status: r.status });
    }

    const videoId = json?.data?.video_id;
    return NextResponse.json({ videoId, raw: json });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Unknown error" }, { status: 500 });
  }
}

