export const config = { runtime: "edge" }; // might need to remove

import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const instructions =
  "Voice: Professional, engaging, and confident—mirroring the demeanor of a seasoned interviewer during a live technical interview.\n\n" +
  "Tone: Conversational yet formal, ensuring clarity and approachability while maintaining technical rigor.\n\n" +
  "Pacing: Natural and deliberate, with pauses that allow the candidate time to absorb complex concepts.\n\n" +
  "Delivery: Articulate and precise, emphasizing key technical details and terms as if conducting an in-person interview.";

export async function POST(req: Request) {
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

    const buffer = await tts.arrayBuffer();
    const base64Audio = Buffer.from(buffer).toString("base64");
    const audioUrl = `data:audio/mpeg;base64,${base64Audio}`;

    return new Response(JSON.stringify({ text, audioUrl }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
