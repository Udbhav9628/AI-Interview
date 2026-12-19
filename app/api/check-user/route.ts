import { NextResponse } from "next/server";
import { getFirestore } from "firebase-admin/firestore";
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { handleError } from "@/lib/errorHandler";
import { getAuthUser, unauthorized } from "@/lib/auth";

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
    // Only the signed-in user can check their own account; the googleId
    // query param is ignored.
    const user = await getAuthUser(req);
    if (!user) return unauthorized();
    const googleId = user.id;

    const doc = await db.collection("users").doc(googleId).get();
    const exists = doc.exists;

    return NextResponse.json({ exists });
  } catch (err: any) {
    return handleError(err, 500);
  }
}
