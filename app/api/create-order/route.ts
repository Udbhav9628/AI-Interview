import Razorpay from "razorpay";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]/route";
import { handleError } from "@/lib/errorHandler";

const razor = new Razorpay({
  key_id: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { amount } = await req.json();

  try {
    const order = await razor.orders.create({
      amount: amount * 100,
      currency: "INR",
      receipt: "receipt_" + Date.now(),
      payment_capture: true,
      notes: {
        userId: session.user.id,
        countryCode: "IN",
      },
    });
    return NextResponse.json({ ...order, currency: "INR" });
  } catch (err: any) {
    return handleError(err, 500);
  }
}
