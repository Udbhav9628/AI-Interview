import { NextResponse } from "next/server";
import Razorpay from "razorpay";

const razor = new Razorpay({
  key_id: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

export async function POST(req: Request) {
  const { amount } = await req.json();
  try {
    const order = await razor.orders.create({
      amount: amount * 100,
      currency: "INR",
      receipt: "receipt_" + Date.now(),
    });
    return NextResponse.json(order);
  } catch {
    return NextResponse.error();
  }
}
