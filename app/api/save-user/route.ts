import { initializeApp, cert, getApps } from "firebase-admin/app";
import { NextResponse } from "next/server";
import { getFirestore } from "firebase-admin/firestore";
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

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) return unauthorized();
  // Always use the signed-in user's id; googleId/email in the body are ignored.
  const googleId = user.id;

  const body = await req.json();
  // Only these fields may be set by the client. Anything else (e.g. balance)
  // is ignored so users cannot give themselves credits.
  const rest = Object.fromEntries(
    ["technology", "targetCompany", "experienceLevel", "interviewFocus"]
      .filter((k) => body[k] !== undefined)
      .map((k) => [k, body[k]])
  );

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
        ...rest,
        googleId,
        email: user.email ?? null,
        name: user.name ?? body.name ?? null,
        image: user.image ?? body.image ?? null,
        balance: 30, //New user get Rs30
        createdAt: new Date(),
      });
    return NextResponse.json({ success: true, created: true });
  }
}

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user) return unauthorized();
  // Users can only read their own profile; the googleId query param is ignored.
  const googleId = user.id;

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
