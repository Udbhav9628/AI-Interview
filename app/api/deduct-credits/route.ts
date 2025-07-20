import { NextResponse } from "next/server";
import { getFirestore } from "firebase-admin/firestore";
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]/route";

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
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const userRef = db.collection("users").doc(session.user.id);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const userData = userDoc.data();
    const currentBalance = userData?.balance || 0;

    // Use toFixed to round to 2 decimals for comparison
    if (Number(currentBalance.toFixed(2)) < 0.2) {
      return NextResponse.json(
        {
          error: "Insufficient balance",
          balance: Number(currentBalance.toFixed(2)),
        },
        { status: 402 }
      );
    }

    const newBalance = Number((currentBalance - 0.2).toFixed(2));

    // Update user balance
    await userRef.update({
      balance: newBalance,
      lastDeductionAt: new Date(),
    });

    return NextResponse.json({
      success: true,
      balance: newBalance,
      deducted: 0.2,
    });
  } catch (error) {
    console.error("Error deducting credits:", error);
    return NextResponse.json(
      { error: "Failed to deduct credits" },
      { status: 500 }
    );
  }
}
