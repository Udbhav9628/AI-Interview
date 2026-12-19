import { NextResponse } from "next/server";
import { getFirestore } from "firebase-admin/firestore";
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]/route";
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
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const COST = 10;

  try {
    const userRef = db.collection("users").doc(session.user.id);

    // Read and update in one transaction so two parallel requests can't both
    // spend the same credits, and the balance can never go below zero.
    const result = await db.runTransaction(async (tx) => {
      const userDoc = await tx.get(userRef);
      if (!userDoc.exists) return { status: 404 as const };

      const currentBalance = Number(userDoc.data()?.balance || 0);
      if (Number(currentBalance.toFixed(2)) < COST) {
        return {
          status: 402 as const,
          balance: Number(currentBalance.toFixed(2)),
        };
      }

      const newBalance = Number((currentBalance - COST).toFixed(2));
      tx.update(userRef, { balance: newBalance, lastDeductionAt: new Date() });
      return { status: 200 as const, balance: newBalance };
    });

    if (result.status === 404) {
      return handleError("User not found", 404);
    }
    if (result.status === 402) {
      return NextResponse.json(
        { error: "Insufficient balance", balance: result.balance },
        { status: 402 }
      );
    }

    return NextResponse.json({
      success: true,
      balance: result.balance,
      deducted: COST,
    });
  } catch (err: any) {
    return handleError(err, 500);
  }
}
