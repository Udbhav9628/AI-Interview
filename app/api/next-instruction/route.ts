import { nextInterviewInstructionPrompt } from "@/lib/prompts";
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import OpenAI from "openai";
import GPT3Tokenizer from "gpt3-tokenizer";
import chalk from "chalk";

const MODEL = process.env.OPENAI_MODEL_NEXT_INSTRUCTION || "gpt-4o";

const TPM_LIMIT = Number(process.env.OPENAI_TPM_LIMIT) || 30000;
const ESTIMATED_OUTPUT_TOKENS =
  Number(process.env.ESTIMATED_OUTPUT_TOKENS) || 3000;
const SAFETY_MARGIN_TOKENS = 500;

function parsePrivateKey(key: string) {
  return key.replace(/\\n/g, "\n");
}

if (!getApps().length) {
  initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID!,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL!,
      privateKey: parsePrivateKey(process.env.FIREBASE_PRIVATE_KEY || ""),
    }),
  });
}

const db = getFirestore();
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const tokenizer = new GPT3Tokenizer({ type: "gpt3" });

function countTokens(text: string): number {
  return tokenizer.encode(text).bpe.length;
}

function countTokensForMessages(
  messages: Array<{ role: string; content: string }>
) {
  return messages.reduce(
    (acc, m) => acc + countTokens(`${m.role}: ${m.content}`),
    0
  );
}

function trimMessagesToTokenLimitKeepEnd(
  messages: Array<{ role: "assistant" | "user"; content: string }>,
  maxTokens: number
) {
  let running = 0;
  const kept: typeof messages = [];
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    const t = countTokens(`${m.role}: ${m.content}`);
    if (running + t > maxTokens) break;
    kept.unshift(m);
    running += t;
  }
  return kept;
}

function normalizeFullConversation(
  input: any
): Array<{ role: "assistant" | "user"; content: string }> {
  if (!Array.isArray(input)) return [];
  return input
    .map((m) => ({
      role:
        m?.role === "assistant"
          ? "assistant"
          : m?.role === "user"
          ? "user"
          : undefined,
      content: typeof m?.content === "string" ? m.content : "",
    }))
    .filter((m) => m.role && m.content) as Array<{
    role: "assistant" | "user";
    content: string;
  }>;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      googleId,
      userName,
      technology,
      experienceYears,
      targetCompany,
      interviewFocus,
      fullConversation,
      previousInstruction,
    } = body;

    if (!googleId) {
      return NextResponse.json({ error: "Missing googleId" }, { status: 400 });
    }

    const userRef = db.collection("users").doc(googleId);

    const docsSnap = await db
      .collection("user_qna")
      .where("userId", "==", googleId)
      .orderBy("createdAt", "desc")
      .limit(200)
      .get();

    if (!docsSnap || docsSnap.docs.length === 0) {
      return NextResponse.json(
        { error: "no history in firebase" },
        { status: 500 }
      );
    }

    const docsChron = docsSnap.docs.slice().reverse();
    const conversationHistory = docsChron.flatMap((doc) => {
      const data = doc.data() as Record<string, any>;
      const items: Array<{ role: "assistant" | "user"; content: string }> = [];
      if (data.question && typeof data.question === "string") {
        items.push({ role: "assistant", content: data.question });
      }
      if (data.answer && typeof data.answer === "string") {
        items.push({ role: "user", content: data.answer });
      }
      return items;
    });

    const fc = normalizeFullConversation(fullConversation);

    const sysBase = nextInterviewInstructionPrompt({
      userName,
      technology,
      experienceYears,
      targetCompany,
      interviewFocus,
      conversationHistory: [],
      previousInstruction,
    });

    const sysBaseTokens = countTokens(sysBase);
    const fcTokens = countTokensForMessages(fc);

    let allowedForConversationHistory =
      TPM_LIMIT -
      sysBaseTokens -
      fcTokens -
      ESTIMATED_OUTPUT_TOKENS -
      SAFETY_MARGIN_TOKENS;

    if (allowedForConversationHistory < 0) {
      allowedForConversationHistory = 0;
    }

    if (allowedForConversationHistory === 0) {
      console.warn(
        "No token budget available for stored conversationHistory; it will be excluded."
      );
    }

    const trimmedConversationHistory = trimMessagesToTokenLimitKeepEnd(
      conversationHistory,
      allowedForConversationHistory
    );

    const sys = nextInterviewInstructionPrompt({
      userName,
      technology,
      experienceYears,
      targetCompany,
      interviewFocus,
      conversationHistory: [...trimmedConversationHistory, ...fc],
      previousInstruction,
    });

    const sysTokens = countTokens(sys);

    const trimmedConvTokens = countTokensForMessages(
      trimmedConversationHistory.map((m) => ({
        role: m.role,
        content: m.content,
      }))
    );

    const remainingForOutput = TPM_LIMIT - sysTokens - SAFETY_MARGIN_TOKENS;

    const maxTokensForResponse = Math.max(
      32,
      Math.min(ESTIMATED_OUTPUT_TOKENS, Math.max(0, remainingForOutput))
    );

    const messages: Array<{
      role: "system" | "assistant" | "user";
      content: string;
    }> = [{ role: "system", content: sys }];

    console.log("Token debug:", {
      TPM_LIMIT,
      sysBaseTokens,
      sysTokens,
      fcTokens,
      trimmedConvTokens,
      allowedForConversationHistory,
      trimmedConversationLength: trimmedConversationHistory.length,
      maxTokensForResponse,
    });

    const completion = await openai.chat.completions.create({
      model: MODEL,
      messages,
      temperature: 0.0,
      max_tokens: maxTokensForResponse,
      response_format: { type: "json_object" },
    });

    const raw = completion.choices[0]?.message?.content?.trim() || "";

    let json: any = null;
    function tryParse(s: string) {
      try {
        return JSON.parse(s);
      } catch {
        return null;
      }
    }

    json = tryParse(raw);

    if (!json) {
      const cleaned = raw
        .replace(/^[\s\S]*?```(?:json)?\s*/, "")
        .replace(/\s*```[\s\S]*$/m, "")
        .replace(/^[\s\S]*?:\s*/m, "")
        .trim();
      json = tryParse(cleaned);
    }

    if (!json) {
      const firstBrace = raw.indexOf("{");
      if (firstBrace !== -1) {
        let depth = 0;
        let endIdx = -1;
        for (let i = firstBrace; i < raw.length; i++) {
          const ch = raw[i];
          if (ch === "{") depth++;
          else if (ch === "}") {
            depth--;
            if (depth === 0) {
              endIdx = i;
              break;
            }
          }
        }
        if (endIdx !== -1) {
          const candidate = raw.slice(firstBrace, endIdx + 1);
          json = tryParse(candidate);
        }
      }
    }

    if (!json) {
      console.error("JSON parse failed. Raw model output:", raw);
      return NextResponse.json(
        {
          error: "Model did not return valid JSON",
          raw,
        },
        { status: 422 }
      );
    }

    await userRef.set(
      {
        nextInterviewInstruction: json,
        lastInstructionAt: new Date(),
        instructionVersion: "v1",
      },
      { merge: true }
    );

    return NextResponse.json({ ok: true, instruction: json }, { status: 200 });
  } catch (err: unknown) {
    console.error(err);
    if (err instanceof Error) {
      return NextResponse.json(
        {
          error: err.message,
          name: err.name,
          stack: process.env.NODE_ENV === "development" ? err.stack : undefined,
        },
        { status: 500 }
      );
    }
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
