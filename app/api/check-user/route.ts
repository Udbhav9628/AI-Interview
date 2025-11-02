import { NextResponse } from "next/server";
import { getFirestore } from "firebase-admin/firestore";
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { handleError } from "@/lib/errorHandler";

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

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const googleId = searchParams.get("googleId");
    if (!googleId) return NextResponse.json({ exists: false });

    const user = await db.collection("users").doc(googleId).get();
    const exists = user.exists;

    return NextResponse.json({ exists });
  } catch (err: any) {
    return handleError(err, 500);
  }
}
