import getAccessToken from "@/lib/accessToken";
import cleanForTTS from "@/lib/cleanMarkdown";
import {
  closingPrompt,
  detailedFeedbackPrompt,
  openingPrompt,
} from "@/lib/prompts";
import OpenAI from "openai";

export const runtime = "edge";

// const openai = new OpenAI({
//   apiKey: process.env.OPENROUTER_API_KEY,
//   baseURL: process.env.OPENROUTER_API_BASE,
// });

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

  const {
    prompt: userResponses,
    feedback,
    startingInterview,
    userData,
    isLastInteraction,
  } = body;
  let prompt: any[] = [];

  console.log(
    "userdata.instruction ===============================================",
    userData.instruction
  );

  const systemPrompt = openingPrompt(userData);
  if (startingInterview) {
    prompt = systemPrompt;
  } else if (isLastInteraction) {
    const LastInteractionSystemPrompt = closingPrompt(
      userData.userName,
      userResponses
    );
    prompt = [...LastInteractionSystemPrompt];
  } else if (feedback) {
    const feedbackSystemPrompt = detailedFeedbackPrompt(
      userData.userName,
      userResponses
    );
    prompt = [...feedbackSystemPrompt];
  } else {
    prompt = [...systemPrompt, ...userResponses];
  }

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

          console.log(
            "prompt =========================== ++++++++++++++ ++++++++++++++++++++++++++",
            prompt
          );
          const chatStream = await openai.chat.completions.create({
            model: "gpt-4o",
            messages: prompt,
            stream: true,
          });

          let pendingBuffer = "";

          if (feedback) {
            let userName = "there";
            for (const msg of prompt) {
              if (msg.role === "user" && msg.name) {
                userName = msg.name;
                break;
              }
            }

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

          for await (const chunk of chatStream) {
            const content = chunk.choices[0]?.delta?.content || "";
            if (!content) continue;

            sendSSE({
              type: "text_chunk",
              content,
            });

            const cleanDelta = content.replace(/```[\s\S]*?```/g, "");
            pendingBuffer += cleanDelta;

            const sentenceEndRegex = /[\.!\?]['")\]\s]*$/;
            if (sentenceEndRegex.test(pendingBuffer)) {
              const sentenceToSpeak = cleanForTTS(pendingBuffer.trim());
              pendingBuffer = "";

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
