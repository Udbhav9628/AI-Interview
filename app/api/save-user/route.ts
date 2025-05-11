import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

function parsePrivateKey(key: string) {
  return key.replace(/\\n/g, "\n");
}

if (!getApps().length) {
  initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: parsePrivateKey(process.env.FIREBASE_PRIVATE_KEY || ""),
    }),
  });
}

const db = getFirestore();

export async function POST(req: Request) {
  let body;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { googleId, email, name, image, technology, experienceLevel } = body;

  if (
    !googleId ||
    !email ||
    !name ||
    !image ||
    !technology ||
    !experienceLevel
  ) {
    return new Response(JSON.stringify({ error: "Missing required fields" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    await db.collection("users").doc(googleId).set(
      {
        email,
        name,
        image,
        technology,
        experienceLevel,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: "Failed to save user" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const googleId = searchParams.get("googleId");

  if (!googleId) {
    return new Response(JSON.stringify({ error: "Missing googleId" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const doc = await db.collection("users").doc(googleId).get();
    if (!doc.exists) {
      return new Response(JSON.stringify({ error: "User not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }
    const data = doc.data();
    return new Response(
      JSON.stringify({
        technology: data?.technology ?? null,
        experienceLevel: data?.experienceLevel ?? null,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    return new Response(JSON.stringify({ error: "Failed to fetch user" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
