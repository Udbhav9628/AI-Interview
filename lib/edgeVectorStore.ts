import { OpenAIEmbeddings } from "@langchain/openai";
import { PineconeStore } from "@langchain/pinecone";
import { Pinecone } from "@pinecone-database/pinecone";

if (
  !process.env.PINECONE_API_KEY ||
  !process.env.PINECONE_INDEX ||
  !process.env.OPENAI_API_KEY
) {
  throw new Error(
    "Missing one of: PINECONE_API_KEY, PINECONE_ENVIRONMENT, PINECONE_INDEX, or OPENAI_API_KEY"
  );
}

const pineconeClient = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY,
  maxRetries: 2,
});

const pineconeIndex = pineconeClient.Index(process.env.PINECONE_INDEX);

const embeddings = new OpenAIEmbeddings({
  openAIApiKey: process.env.OPENAI_API_KEY,
  modelName: "text-embedding-3-small",
});

export async function getEdgeVectorStore(userId: string) {
  return await PineconeStore.fromExistingIndex(embeddings, {
    pineconeIndex,
    namespace: userId,
  });
}
