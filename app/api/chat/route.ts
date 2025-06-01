import getAccessToken from "@/lib/accessToken";
import OpenAI from "openai";

export const runtime = "edge";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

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
      model: "gpt-4o",
      messages: prompt,
    });
    const rawText = chat.choices?.[0]?.message?.content || "";

    const text = rawText.replace(/```[\s\S]*?```/g, "").trim();

    const projectId = process.env.GCP_PROJECT_ID;
    const accessToken = await getAccessToken();

    if (!projectId || !accessToken) {
      return new Response(
        JSON.stringify({
          error:
            "Missing GCP_PROJECT_ID or GCP_ACCESS_TOKEN in environment variables",
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    const ssml = "<speak>Hello, How are you</speak>";

    // 6. Build the payload for Google TTS
    const ttsRequestBody = {
      input: {
        text: text,
      },
      voice: {
        languageCode: "en-US",
        name: "en-US-Chirp3-HD-Callirrhoe",
      },
      audioConfig: {
        audioEncoding: "MP3",
      },
    };

    // 7. Call Google TTS endpoint
    const ttsResponse = await fetch(
      "https://texttospeech.googleapis.com/v1/text:synthesize",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-User-Project": projectId,
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(ttsRequestBody),
      }
    );

    if (!ttsResponse.ok) {
      // If Google TTS returned a non-2xx response, forward the error text
      const errorText = await ttsResponse.text();
      return new Response(
        JSON.stringify({
          error: `Google TTS call failed: ${errorText}`,
        }),
        {
          status: ttsResponse.status,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    // 8. Parse TTS JSON, which has: { audioContent: "<base64‐encoded string>" }
    const ttsJson = (await ttsResponse.json()) as {
      audioContent?: string;
    };
    const base64Audio = ttsJson.audioContent;
    if (!base64Audio) {
      return new Response(
        JSON.stringify({ error: "Empty `audioContent` from TTS." }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    // 9. Build a data URL so the client can immediately play it
    const audioUrl = `data:audio/mpeg;base64,${base64Audio}`;

    // 10. Return both the text and the synthesized audio URL
    return new Response(JSON.stringify({ text: rawText, audioUrl }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("Unexpected error in POST handler:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
