import { handleError } from "@/lib/errorHandler";
import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { getAuthUser, unauthorized } from "@/lib/auth";

export const runtime = "edge";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req: NextRequest) {
  if (!(await getAuthUser(req))) return unauthorized();

  try {
    const formData = await req.formData();
    const audio = formData.get("audio") as File | null;
    if (!audio) {
      return NextResponse.json(
        { error: "No audio file uploaded" },
        { status: 400 }
      );
    }
    const transcription = await openai.audio.transcriptions.create({
      file: audio,
      model: "whisper-1",
      temperature: 0,
      language: "en",
    });

    return NextResponse.json({ text: transcription?.text });
  } catch (err: any) {
    return handleError(err, 500);
  }
}
