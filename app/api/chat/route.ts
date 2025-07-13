import getAccessToken from "@/lib/accessToken";
import cleanForTTS from "@/lib/cleanMarkdown";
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

  const { prompt, feedback } = body;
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
    const accessToken = await getAccessToken();
    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        const sendSSE = (data: any, event?: string) => {
          const message = `${
            event ? `event: ${event}\n` : ""
          }data: ${JSON.stringify(data)}\n\n`;
          controller.enqueue(encoder.encode(message));
        };

        try {
          sendSSE({ type: "status", message: "Starting chat completion..." });

          // 1. OpenAI chat streaming
          const chatStream = await openai.chat.completions.create({
            model: "gpt-4o",
            messages: prompt,
            stream: true,
          });

          let pendingBuffer = "";

          // If feedback is true, only send a short TTS message and skip normal TTS streaming
          if (feedback) {
            // Try to extract user name from prompt, fallback to "there"
            let userName = "there";
            for (const msg of prompt) {
              if (msg.role === "user" && msg.name) {
                userName = msg.name;
                break;
              }
            }
            // Or, if you pass userName as a separate field, use that instead

            const ttsSentence = `Thanks ${userName}, here is the detailed feedback. Looking forward to your next session! All the best with your preparation.`;

            sendSSE({ type: "tts_progress", text: ttsSentence });

            const projectId = process.env.GCP_PROJECT_ID;
            if (!projectId || !accessToken) {
              sendSSE({
                type: "error",
                message: "Missing GCP_PROJECT_ID or GCP_ACCESS_TOKEN",
              });
            } else {
              const ttsRequestBody = {
                input: { text: ttsSentence },
                voice: {
                  languageCode: "en-US",
                  name: "en-US-Chirp3-HD-Callirrhoe",
                },
                audioConfig: { audioEncoding: "MP3" },
              };

              try {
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
                  const errorText = await ttsResponse.text();
                  sendSSE({
                    type: "error",
                    message: `Google TTS failed: ${errorText}`,
                  });
                } else {
                  const ttsJson = (await ttsResponse.json()) as {
                    audioContent?: string;
                  };
                  if (ttsJson.audioContent) {
                    const audioUrl = `data:audio/mpeg;base64,${ttsJson.audioContent}`;
                    sendSSE({
                      type: "audio_chunk",
                      audioUrl,
                      text: ttsSentence,
                    });
                  }
                }
              } catch (ttsErr: any) {
                sendSSE({
                  type: "error",
                  message: `TTS request threw: ${ttsErr.message}`,
                });
              }
            }

            // Still stream the full feedback as text for the chat UI
            for await (const chunk of chatStream) {
              const content = chunk.choices[0]?.delta?.content || "";
              if (!content) continue;
              sendSSE({
                type: "text_chunk",
                content,
              });
            }

            sendSSE({ type: "complete", message: "All processing complete." });
            controller.close();
            return;
          }

          // 2. Buffer incoming deltas until punctuation, then send that sentence to TTS.
          for await (const chunk of chatStream) {
            const content = chunk.choices[0]?.delta?.content || "";
            if (!content) continue;

            // (a) Immediately send the raw text chunk for display
            sendSSE({
              type: "text_chunk",
              content,
            });

            // (b) Append to our buffer (strip out any code fences inside this chunk)
            const cleanDelta = content.replace(/```[\s\S]*?```/g, "");
            pendingBuffer += cleanDelta;

            // (c) Check if the buffer now ends with sentence-ending punctuation.
            //      The regex looks for '.', '!', or '?' possibly followed by closing quotes/brackets/spaces.
            const sentenceEndRegex = /[\.!\?]['")\]\s]*$/;
            if (sentenceEndRegex.test(pendingBuffer)) {
              // We have at least one complete sentence in pendingBuffer
              const sentenceToSpeak = cleanForTTS(pendingBuffer.trim());
              pendingBuffer = ""; // reset for next sentence

              // Inform client that TTS is about to start for this sentence
              sendSSE({
                type: "tts_progress",
                text: sentenceToSpeak,
              });

              const projectId = process.env.GCP_PROJECT_ID;
              if (!projectId || !accessToken) {
                sendSSE({
                  type: "error",
                  message: "Missing GCP_PROJECT_ID or GCP_ACCESS_TOKEN",
                });
              } else {
                const ttsRequestBody = {
                  input: { text: sentenceToSpeak },
                  voice: {
                    languageCode: "en-US",
                    name: "en-US-Chirp3-HD-Callirrhoe",
                  },
                  audioConfig: { audioEncoding: "MP3" },
                };

                try {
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
                    const errorText = await ttsResponse.text();
                    sendSSE({
                      type: "error",
                      message: `Google TTS failed: ${errorText}`,
                    });
                  } else {
                    const ttsJson = (await ttsResponse.json()) as {
                      audioContent?: string;
                    };
                    if (ttsJson.audioContent) {
                      const audioUrl = `data:audio/mpeg;base64,${ttsJson.audioContent}`;
                      sendSSE({
                        type: "audio_chunk",
                        audioUrl,
                        text: sentenceToSpeak,
                      });
                    }
                  }
                } catch (ttsErr: any) {
                  sendSSE({
                    type: "error",
                    message: `TTS request threw: ${ttsErr.message}`,
                  });
                }
              }
            }
          }

          // 3. After the loop, if anything remains in pendingBuffer (no trailing punctuation), send it too.
          if (pendingBuffer.trim().length > 0) {
            const leftover = cleanForTTS(pendingBuffer.trim());
            sendSSE({ type: "tts_progress", text: leftover });

            const projectId = process.env.GCP_PROJECT_ID;
            if (!projectId || !accessToken) {
              sendSSE({
                type: "error",
                message: "Missing GCP_PROJECT_ID or GCP_ACCESS_TOKEN",
              });
            } else {
              const ttsRequestBody = {
                input: { text: leftover },
                voice: {
                  languageCode: "en-US",
                  name: "en-US-Chirp3-HD-Callirrhoe",
                },
                audioConfig: { audioEncoding: "MP3" },
              };

              try {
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
                  const errorText = await ttsResponse.text();
                  sendSSE({
                    type: "error",
                    message: `Google TTS failed: ${errorText}`,
                  });
                } else {
                  const ttsJson = (await ttsResponse.json()) as {
                    audioContent?: string;
                  };
                  if (ttsJson.audioContent) {
                    const audioUrl = `data:audio/mpeg;base64,${ttsJson.audioContent}`;
                    sendSSE({
                      type: "audio_chunk",
                      audioUrl,
                      text: leftover,
                    });
                  }
                }
              } catch (ttsErr: any) {
                sendSSE({
                  type: "error",
                  message: `TTS request threw: ${ttsErr.message}`,
                });
              }
            }
          }

          // 4. Send a final “complete” event so client knows everything’s done
          sendSSE({ type: "complete", message: "All processing complete." });
        } catch (err: any) {
          console.error("Streaming error:", err);
          sendSSE({ type: "error", message: err.message || "Internal error" });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type",
      },
    });
  } catch (err: any) {
    console.error("Unexpected error in POST:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
