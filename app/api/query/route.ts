import { NextRequest, NextResponse } from "next/server";
import { getEdgeVectorStore } from "@/lib/edgeVectorStore";

export const runtime = "nodejs";

// Expected body: { queryText: "question", userId: "123", topic: "React", topK?: 5 }
export async function POST(req: NextRequest) {
  try {
    const {
      queryText,
      topK = 5,
      userId,
      topic,
    } = (await req.json()) as {
      queryText: string;
      topK?: number;
      userId: string;
      topic?: string;
    };

    if (!queryText || !userId) {
      return NextResponse.json(
        { error: "Missing queryText or userId in request body" },
        { status: 400 }
      );
    }

    const vectorStore = await getEdgeVectorStore(userId);

    // Build filter object
    const filter: Record<string, any> = { userId };
    if (topic) {
      filter.topic = topic;
    }

    const results = await vectorStore.similaritySearch(queryText, topK, filter);

    return NextResponse.json({ results }, { status: 200 });
  } catch (err: any) {
    console.error("Query error:", err);
    return NextResponse.json({ error: err.message || err }, { status: 500 });
  }
}
