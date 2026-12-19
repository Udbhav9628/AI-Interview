import { handleError } from "@/lib/errorHandler";
import crypto from "crypto";
import admin from "firebase-admin";

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    }),
  });
}

const db = admin.firestore();
const WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET!;

export const config = {
  api: {
    bodyParser: false,
  },
};

export async function POST(req: Request) {
  const buf = Buffer.from(await req.arrayBuffer());

  const signature = req.headers.get("x-razorpay-signature") as string;
  const expected = crypto
    .createHmac("sha256", WEBHOOK_SECRET)
    .update(buf)
    .digest("hex");

  if (expected !== signature) {
    console.warn("⚠️ Invalid webhook signature");
    return new Response("Invalid signature", { status: 400 });
  }

  const event = JSON.parse(buf.toString("utf8"));
  const { payload, event: eventName } = event;

  if (eventName === "payment.captured") {
    const payment = payload.payment.entity;
    const userId = payment.notes?.userId;

    let amountInDollars = 0;
    if (payment.currency === "INR") {
      const amountInRupees = payment.amount / 100;
      amountInDollars = amountInRupees / 80;
    } else if (payment.currency === "USD") {
      amountInDollars = payment.amount / 100;
    }

    const record = {
      id: payment.id,
      orderId: payment.order_id,
      amount: payment.amount,
      currency: payment.currency,
      email: payment.email,
      status: payment.status,
      userId: userId ?? null,
      createdAt: admin.firestore.Timestamp.fromMillis(
        payment.created_at * 1000
      ),
    };

    // Razorpay can deliver the same webhook more than once (retries). Record
    // the payment and credit the wallet in one transaction, and only if this
    // payment id has not been processed before, so a payment is credited once.
    try {
      const paymentRef = db.collection("payments").doc(payment.id);
      const outcome = await db.runTransaction(async (tx) => {
        const existing = await tx.get(paymentRef);
        if (existing.exists) return "duplicate";

        const userRef = userId ? db.collection("users").doc(userId) : null;
        const userDoc = userRef ? await tx.get(userRef) : null;

        tx.set(paymentRef, record);

        if (!userRef || !userDoc) return "no-user-id";
        if (!userDoc.exists) return "user-not-found";

        const currentBalance = userDoc.data()?.balance || 0;
        tx.update(userRef, {
          balance: currentBalance + amountInDollars,
          lastPaymentAt: admin.firestore.Timestamp.fromMillis(
            payment.created_at * 1000
          ),
        });
        return "credited";
      });

      if (outcome === "duplicate") {
        console.info(`Webhook for payment ${payment.id} already processed; skipped.`);
      } else if (outcome === "user-not-found") {
        console.warn(`⚠️ User ${userId} not found in users collection`);
      }
    } catch (err: any) {
      return handleError(err, 500);
    }
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
