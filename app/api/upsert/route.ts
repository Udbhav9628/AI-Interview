import { NextRequest, NextResponse } from "next/server";
import { upsertQnAToPinecone } from "@/lib/upsertPinecone";
import { getFirestore } from "firebase-admin/firestore";
import { initializeApp, getApps, cert } from "firebase-admin/app";

export const runtime = "nodejs";

// ✅ Initialize Firebase Admin SDK once
if (!getApps().length) {
  initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    }),
  });
}
const db = getFirestore();

export async function POST(req: NextRequest) {
  try {
    const { qna, metadata, userId } = (await req.json()) as {
      qna: { question: string; answer: string }[];
      metadata?: Record<string, any>;
      userId: string;
    };

    if (!qna?.length || !userId) {
      return NextResponse.json(
        { error: "qna array and userId are required" },
        { status: 400 }
      );
    }

    // Store QnA in Firebase and prepare Pinecone docs
    const batch = db.batch();
    const docs: any = [];

    for (const { question, answer } of qna) {
      const ref = db.collection("user_qna").doc(); // auto-ID

      // ✅ Save full QnA in Firebase
      batch.set(ref, {
        userId,
        question,
        answer,
        metadata: metadata || {},
        createdAt: new Date().toISOString(),
      });

      // ✅ Only store question semantics in Pinecone
      docs.push({
        id: ref.id, // vector ID = Firestore doc ID
        question, // used for embedding only
        metadata: { userId }, // safe metadata
      });
    }

    await batch.commit();

    // ✅ Store embeddings in Pinecone
    await upsertQnAToPinecone(userId, docs);

    return NextResponse.json({ status: "upsert_success" }, { status: 200 });
  } catch (err: any) {
    console.error("Upsert error:", err);
    return NextResponse.json({ error: err.message || err }, { status: 500 });
  }
}
