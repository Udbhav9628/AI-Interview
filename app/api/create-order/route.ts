import { NextResponse } from "next/server";
import Razorpay from "razorpay";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]/route";

const razor = new Razorpay({
  key_id: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

async function getCountryCode(ip: string) {
  try {
    if (ip === "::1" || ip === "127.0.0.1") {
      return "IN";
    }
    const res = await fetch(`https://ipapi.co/${ip}/country/`);
    if (!res.ok) return null;
    return (await res.text()).trim();
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { amount } = await req.json();

  const forwardedFor = req.headers.get("x-forwarded-for");
  const ip = forwardedFor ? forwardedFor.split(",")[0].trim() : undefined;

  let countryCode = null;
  if (ip) {
    countryCode = await getCountryCode(ip);
  }

  let currency = "USD";
  if (countryCode === "IN") {
    currency = "INR";
  }

  try {
    const order = await razor.orders.create({
      amount: amount * 100 * (currency === "INR" ? 80 : 1),
      currency,
      receipt: "receipt_" + Date.now(),
      payment_capture: true,
      notes: {
        userId: session.user.id,
        countryCode,
      },
    });
    return NextResponse.json({ ...order, currency });
  } catch {
    return NextResponse.error();
  }
}
