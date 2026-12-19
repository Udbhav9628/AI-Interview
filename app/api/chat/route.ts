import {
  openingPrompt,
  closingPrompt,
  detailedFeedbackPrompt,
} from "@/lib/prompts";
import OpenAI from "openai";
import cleanForTTS from "@/lib/cleanMarkdown";
import getAccessToken from "@/lib/accessToken";
import { handleError } from "@/lib/errorHandler";
import { getAuthUser, unauthorized } from "@/lib/auth";

export const runtime = "edge";
const MODEL = process.env.OPENAI_MODEL_CHAT || "gpt-4o";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const MAX_MESSAGES = 200;
const MAX_MESSAGE_CHARS = 20_000;
const MAX_TOTAL_CHARS = 200_000;

function sanitizeConversation(
  input: unknown
): Array<{ role: "assistant" | "user"; content: string }> {
  if (!Array.isArray(input)) return [];
  const cleaned = input
    .filter(
      (m: any) =>
        (m?.role === "user" || m?.role === "assistant") &&
        typeof m?.content === "string"
    )
    .map((m: any) => ({
      role: m.role as "assistant" | "user",
      content: m.content.slice(0, MAX_MESSAGE_CHARS),
    }))
    .slice(-MAX_MESSAGES);

  // Keep the most recent messages within the total size budget.
  let total = 0;
  let start = cleaned.length;
  while (start > 0 && total + cleaned[start - 1].content.length <= MAX_TOTAL_CHARS) {
    total += cleaned[start - 1].content.length;
    start--;
  }
  return cleaned.slice(start);
}

export async function POST(req: Request) {
  if (!(await getAuthUser(req))) return unauthorized();

  let body;
  try {
    body = await req.json();
  } catch (err: any) {
    return handleError(err, 400);
  }

  const {
    prompt: rawUserResponses,
    feedback,
    startingInterview,
    userData,
    isLastInteraction,
  } = body;
  // The browser sends the interview conversation. Only accept plain
  // user/assistant messages (never "system", which would let a caller replace
  // the interviewer instructions and use the API as a free general chatbot),
  // and cap their number and size to bound cost.
  const userResponses = sanitizeConversation(rawUserResponses);
  let prompt: any[] = [];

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
    return handleError(
      "Missing or invalid `prompt` (expected messages array)",
      400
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

          const chatStream = await openai.chat.completions.create({
            model: MODEL,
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
                audioConfig: { audioEncoding: "MP3", speakingRate: 2 },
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
    return handleError(err, 500);
  }
}
