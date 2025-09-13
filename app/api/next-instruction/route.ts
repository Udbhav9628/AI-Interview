import { sanitizeNextPlanUsingContext } from "@/lib/next-instruction";
import { nextInterviewInstructionPrompt } from "@/lib/prompts";
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import OpenAI from "openai";
import { Pinecone } from "@pinecone-database/pinecone";
import GPT3Tokenizer from "gpt3-tokenizer";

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

// --- OpenAI init ---
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const tokenizer = new GPT3Tokenizer({ type: "gpt3" });

// --- Pinecone init ---
const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY! });
const pineconeIndex = pc.index(process.env.PINECONE_INDEX!);

// ---- helpers ----
function countTokens(text: string): number {
  return tokenizer.encode(text).bpe.length;
}

/**
 * Ensures total tokens <= 8k by discarding earliest history items if needed.
 */
function trimTo8kTokens(
  history: Array<{ role: "assistant" | "user"; content: string }>
) {
  let total = countTokens(
    history.map((m) => `${m.role}: ${m.content}`).join("\n")
  );
  if (total <= 8000) return history;

  // Trim oldest until under 8k
  const trimmed: typeof history = [];
  let running = 0;
  for (let i = history.length - 1; i >= 0; i--) {
    const h = history[i];
    const t = countTokens(`${h.role}: ${h.content}`);
    if (running + t > 8000) break;
    trimmed.unshift(h);
    running += t;
  }
  return trimmed;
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
      daysSinceLastInterview = 7,
    } = body;

    if (!googleId) {
      return NextResponse.json({ error: "Missing googleId" }, { status: 400 });
    }

    const userRef = db.collection("users").doc(googleId);
    const userSnap = await userRef.get();
    const previousInstructions = userSnap.exists
      ? userSnap.data()?.nextInterviewInstruction ?? ""
      : "";

    // --- Fetch last 10 sessions from Pinecone ---
    // assuming each Q/A stored with metadata { userId, sessionId, timestamp, role, content }
    const queryResults = await pineconeIndex.namespace(googleId).query({
      topK: 200, // large enough, we'll filter down
      vector: Array(1536).fill(0), // dummy zero vector for metadata search
      includeMetadata: true,
      filter: {}, // fetch all in namespace
    });

    // Sort by session timestamp and group into sessions
    const items = queryResults.matches
      .map((m: any) => m.metadata)
      .sort(
        (a: any, b: any) =>
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
      );

    // Flatten into conversation history
    const conversationHistory = items.map((i: any) => ({
      role: i.role === "assistant" ? "assistant" : "user",
      content: i.content,
    }));

    // --- Enforce 8k token limit ---
    const trimmedHistory = trimTo8kTokens(conversationHistory);

    // --- Build system prompt ---
    const sys = nextInterviewInstructionPrompt({
      userName,
      technology,
      experienceYears,
      targetCompany,
      interviewFocus,
      conversationHistory: trimmedHistory,
      previousInstructions:
        typeof previousInstructions === "string"
          ? previousInstructions
          : JSON.stringify(previousInstructions),
      daysSinceLastInterview,
    });

    // --- Call OpenAI ---
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "system", content: sys }],
      temperature: 0.2,
      max_tokens: 800,
      response_format: { type: "json_object" },
    });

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

    // --- Sanitize ---
    const cleaned = sanitizeNextPlanUsingContext(
      json,
      trimmedHistory,
      technology || [],
      experienceYears,
      targetCompany,
      daysSinceLastInterview
    );

    // --- Save ---
    await userRef.set(
      {
        nextInterviewInstruction: cleaned,
        lastInstructionAt: new Date(),
        instructionVersion: "v5",
      },
      { merge: true }
    );

    return NextResponse.json(
      { ok: true, instruction: cleaned },
      { status: 200 }
    );
  } catch (e: any) {
    console.error(e);
    return NextResponse.json(
      { error: "Failed to generate instruction" },
      { status: 500 }
    );
  }
}
