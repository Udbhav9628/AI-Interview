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

  // Only act on successful payments
  if (eventName === "payment.captured") {
    const payment = payload.payment.entity;
    const userId = payment.notes?.userId;

    // Convert payment amount to dollars
    let amountInDollars = 0;
    if (payment.currency === "INR") {
      // Convert INR to USD (amount is in paise, so divide by 100 first)
      const amountInRupees = payment.amount / 100;
      amountInDollars = amountInRupees / 80; // Assuming 1 USD = 80 INR
    } else if (payment.currency === "USD") {
      // Amount is in cents, so divide by 100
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

    // Write to Firestore payments collection
    await db.collection("payments").doc(payment.id).set(record);

    // Update user balance if userId exists
    if (userId) {
      try {
        const userRef = db.collection("users").doc(userId);
        const userDoc = await userRef.get();

        if (userDoc.exists) {
          const userData = userDoc.data();
          const currentBalance = userData?.balance || 0;
          const newBalance = currentBalance + amountInDollars;

          console.log("newBalance", newBalance);
          // Update user balance
          await userRef.update({
            balance: newBalance,
            lastPaymentAt: admin.firestore.Timestamp.fromMillis(
              payment.created_at * 1000
            ),
          });

          console.log(
            `✅ Updated balance for user ${userId}: $${currentBalance} → $${newBalance}`
          );
        } else {
          console.warn(`⚠️ User ${userId} not found in users collection`);
        }
      } catch (error) {
        console.error(`❌ Error updating user balance for ${userId}:`, error);
      }
    }
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
