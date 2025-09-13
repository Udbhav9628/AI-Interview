import { Pinecone } from "@pinecone-database/pinecone";
import { OpenAIEmbeddings } from "@langchain/openai";

const pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY || "" });
const index = pinecone.Index(process.env.PINECONE_INDEX!);

const embeddings = new OpenAIEmbeddings({
  openAIApiKey: process.env.OPENAI_API_KEY,
  modelName: "text-embedding-3-small",
});

export async function upsertQnAToPinecone(
  userId: string,
  items: { id: string; question: string; metadata?: Record<string, any> }[]
) {
  if (!userId) throw new Error("userId required");
  if (!items?.length) return { upserted: 0 };

  const vectors: {
    id: string;
    values: number[];
    metadata?: Record<string, any>;
  }[] = [];

  for (const it of items) {
    if (!it.id || !it.question) continue;

    const values = await embeddings.embedQuery(it.question);
    if (!Array.isArray(values) || values.length === 0) {
      console.warn(`empty embedding for id ${it.id}`);
      continue;
    }

    vectors.push({
      id: it.id,
      values,
      metadata: {
        firebaseId: it.id,
        userId,
        ...(it.metadata || {}),
      },
    });
  }

  if (vectors.length === 0) return { upserted: 0 };

  try {
    const namespacedIndex = index.namespace(userId);
    await namespacedIndex.upsert(vectors);
  } catch (err) {
    console.error("pinecone upsert error:", err);
    throw err;
  }

  return { upserted: vectors.length };
}
