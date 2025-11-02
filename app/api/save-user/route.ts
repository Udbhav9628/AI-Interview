import { initializeApp, cert, getApps } from "firebase-admin/app";
import { NextResponse } from "next/server";
import { getFirestore } from "firebase-admin/firestore";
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

export async function POST(req: Request) {
  const body = await req.json();
  const { googleId, email, ...rest } = body;

  if (!googleId) {
    return handleError("Google ID is required.", 400);
  }

  const userDoc = await db.collection("users").doc(googleId).get();
  if (userDoc.exists) {
    await db.collection("users").doc(googleId).update({
      technology: rest.technology,
      targetCompany: rest.targetCompany,
      experienceLevel: rest.experienceLevel,
      interviewFocus: rest.interviewFocus,
    });
    return NextResponse.json({ success: true, updated: true });
  } else {
    await db
      .collection("users")
      .doc(googleId)
      .set({
        googleId,
        email,
        balance: 30, //New user get Rs30
        createdAt: new Date(),
        ...rest,
      });
    return NextResponse.json({ success: true, created: true });
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const googleId = searchParams.get("googleId");

  if (!googleId) {
    return handleError("Google ID is required.", 400);
  }

  try {
    const doc = await db.collection("users").doc(googleId).get();
    if (!doc.exists) {
      return handleError("User not found", 400);
    }
    const data = doc.data();
    return new Response(
      JSON.stringify({
        email: data?.email,
        name: data?.name,
        image: data?.image,
        technology: data?.technology ?? null,
        experienceLevel: data?.experienceLevel ?? null,
        targetCompany: data?.targetCompany ?? null,
        interviewFocus: data?.interviewFocus ?? null,
        balance: data?.balance ?? 0,
        nextInterviewInstruction: data?.nextInterviewInstruction ?? null,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (err: any) {
    return handleError(err, 500);
  }
}
