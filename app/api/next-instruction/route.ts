import { nextInterviewInstructionPrompt } from "@/lib/prompts";
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import OpenAI from "openai";
import GPT3Tokenizer from "gpt3-tokenizer";
import chalk from "chalk";

const MODEL = process.env.OPENAI_MODEL_NEXT_INSTRUCTION || "gpt-4o";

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

    if (docsSnap.docs?.length === 0) {
      return NextResponse.json(
        { error: "no history in firebase" },
        { status: 500 }
      );
    }

    const docsChron = docsSnap.docs.slice();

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

    console.log(
      chalk.red("conversationHistory length  +++"),
      conversationHistory.length
    );

    const trimmedHistory5k = trimMessagesToTokenLimitKeepEnd(
      conversationHistory,
      19000
    );

    const fc = normalizeFullConversation(fullConversation);
    const mergedTranscript = [...trimmedHistory5k, ...fc];

    console.log(chalk.red("trimmedHistory  +++"), mergedTranscript);
    console.log(
      chalk.red("mergedTranscript length  +++"),
      mergedTranscript.length
    );

    const sys = nextInterviewInstructionPrompt({
      userName,
      technology,
      experienceYears,
      targetCompany,
      interviewFocus,
      conversationHistory: trimmedHistory5k,
      previousInstruction,
    });

    console.log(chalk.red("NextInstruction Prompt =====", sys));

    const messages: Array<{
      role: "system" | "assistant" | "user";
      content: string;
    }> = [{ role: "system", content: sys }, ...mergedTranscript];

    const completion = await openai.chat.completions.create({
      model: MODEL,
      messages,
      max_completion_tokens: 800,
    });

    console.log("IN here yoooo ===", completion);

    const raw = completion.choices[0]?.message?.content?.trim() || "{}";
    let json: any;
    try {
      json = JSON.parse(raw);
    } catch {
      return NextResponse.json(
        { error: "Model did not return valid JSON", raw },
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
