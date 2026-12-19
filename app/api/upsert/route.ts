import { NextRequest, NextResponse } from "next/server";
import { upsertQnAToPinecone } from "@/lib/upsertPinecone";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { handleError } from "@/lib/errorHandler";
import { getAuthUser, unauthorized } from "@/lib/auth";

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
  const user = await getAuthUser(req);
  if (!user) return unauthorized();
  // Always use the signed-in user's id, never one from the request body.
  const userId = user.id;

  try {
    const { qna, metadata } = (await req.json()) as {
      qna: { question: string; answer: string }[];
      metadata?: Record<string, any>;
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
        createdAt: FieldValue.serverTimestamp(),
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
    return handleError(err, 500);
  }
}
