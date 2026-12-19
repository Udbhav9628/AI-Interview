import { NextRequest, NextResponse } from "next/server";
import { getEdgeVectorStore } from "@/lib/edgeVectorStore";
import { getFirestore } from "firebase-admin/firestore";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { handleError } from "@/lib/errorHandler";
import { getAuthUser, unauthorized } from "@/lib/auth";

export const runtime = "nodejs";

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
    const {
      queryText,
      topK = 5,
      topic,
    } = (await req.json()) as {
      queryText: string;
      topK?: number;
      topic?: string;
    };

    if (!queryText || !userId) {
      return NextResponse.json(
        { error: "Missing queryText or userId in request body" },
        { status: 400 }
      );
    }

    const vectorStore = await getEdgeVectorStore(userId);

    const filter: Record<string, any> = { userId };
    if (topic) filter.topic = topic;

    const pineconeResults = await vectorStore.similaritySearch(
      queryText,
      topK,
      filter
    );

    // console.log("hello from retrive ====", pineconeResults);

    const firebaseIds = pineconeResults
      .map((doc: any) => doc.metadata?.firebaseId)
      .filter(
        (id: string | undefined) => typeof id === "string" && id.length > 0
      );

    let firebaseDocs: any[] = [];
    if (firebaseIds.length > 0) {
      const snapshots = await db.getAll(
        ...firebaseIds.map((id) => db.collection("user_qna").doc(id))
      );

      firebaseDocs = snapshots
        .filter((snap) => snap.exists)
        .map((snap) => ({
          id: snap.id,
          ...snap.data(),
        }));
    }
    // ...existing code...

    // ✅ Step 4: Return combined results
    const results = pineconeResults.map((doc: any) => {
      const firebaseDoc = firebaseDocs.find(
        (f) => f.id === doc.metadata?.firebaseId
      );
      return {
        score: doc.score, // similarity score from Pinecone
        firebaseId: doc.metadata?.firebaseId,
        ...firebaseDoc, // question, answer, metadata, etc.
      };
    });

    return NextResponse.json({ results }, { status: 200 });
  } catch (err: any) {
    return handleError(err, 500);
  }
}
