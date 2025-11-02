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
      userId: userId,
      createdAt: admin.firestore.Timestamp.fromMillis(
        payment.created_at * 1000
      ),
    };

    await db.collection("payments").doc(payment.id).set(record);

    if (userId) {
      try {
        const userRef = db.collection("users").doc(userId);
        const userDoc = await userRef.get();

        if (userDoc.exists) {
          const userData = userDoc.data();
          const currentBalance = userData?.balance || 0;
          const newBalance = currentBalance + amountInDollars;

          await userRef.update({
            balance: newBalance,
            lastPaymentAt: admin.firestore.Timestamp.fromMillis(
              payment.created_at * 1000
            ),
          });
        } else {
          console.warn(`⚠️ User ${userId} not found in users collection`);
        }
      } catch (err: any) {
        return handleError(err, 500);
      }
    }
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
