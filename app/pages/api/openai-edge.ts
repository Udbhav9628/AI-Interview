export const config = { runtime: "edge" };

import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const instructions =
  "Voice: Professional, engaging, and confident—mirroring the demeanor of a seasoned interviewer during a live technical interview.\n\n" +
  "Tone: Conversational yet formal, ensuring clarity and approachability while maintaining technical rigor.\n\n" +
  "Pacing: Natural and deliberate, with pauses that allow the candidate time to absorb complex concepts.\n\n" +
  "Delivery: Articulate and precise, emphasizing key technical details and terms as if conducting an in-person interview.";

export default async function handler(req: Request) {
  if (req.method !== "POST") {
    return new Response(null, { status: 405, headers: { Allow: "POST" } });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { prompt } = body;
  if (!prompt || !Array.isArray(prompt)) {
    return new Response(
      JSON.stringify({
        error: "Missing or invalid `prompt` (expected messages array)",
      }),
      {
        status: 400,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  try {
    const chat = await openai.chat.completions.create({
      model: "gpt-4.1",
      messages: prompt,
    });
    const rawText = chat.choices?.[0]?.message?.content || "";

    const text = rawText.replace(/```[\s\S]*?```/g, "").trim();

    const tts = await openai.audio.speech.create({
      model: "gpt-4o-mini-tts",
      voice: "alloy",
      input: text,
      instructions,
    });

    // Some APIs return an audio URL, others return a buffer
    let audioUrl;
    if (tts.url) {
      audioUrl = tts.url;
    } else if (tts.arrayBuffer) {
      const buffer = await tts.arrayBuffer();
      const blob = new Blob([buffer], { type: "audio/mpeg" });
      audioUrl = URL.createObjectURL(blob);
    }

    // 3️⃣ Return both text and audio URL for frontend
    return new Response(JSON.stringify({ text, audioUrl }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Interview API error:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
