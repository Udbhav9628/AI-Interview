import { NextRequest, NextResponse } from "next/server";
import { Document } from "langchain/document";
import { getEdgeVectorStore } from "@/lib/edgeVectorStore";

export const runtime = "nodejs";

// Expected request body shape:
// {
//   "qna": [{ question: "What is React?", answer: "React is a JS library..." }, ...],
//   "metadata": [{ userId: "user123", topic: "React" }, ...]
// }
export async function POST(req: NextRequest) {
  try {
    const { qna, metadata, userId } = (await req.json()) as {
      qna: { question: string; answer: string }[];
      metadata: { userId: string; topic: string }[];
      userId: string;
    };

    if (!qna || !metadata) {
      return NextResponse.json(
        { error: "qna and metadata must be same-length arrays" },
        { status: 400 }
      );
    }

    const vectorStore = await getEdgeVectorStore(userId);

    const docs: Document[] = qna.map(({ question, answer }, i) => {
      const meta = metadata[i] || {};

      return new Document({
        pageContent: `Q: ${question}\nA: ${answer}`, // for semantic embedding
        metadata: {
          ...meta,
          question,
          answer,
        },
      });
    });

    await vectorStore.addDocuments(docs);

    return NextResponse.json({ status: "upsert_success" }, { status: 200 });
  } catch (err: any) {
    console.error("Upsert error:", err);
    return NextResponse.json({ error: err.message || err }, { status: 500 });
  }
}
