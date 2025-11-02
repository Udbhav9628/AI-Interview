import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  const res = NextResponse.next();

  // Get country from Vercel header
  const country = req.headers.get("x-vercel-ip-country") || "";

  // Decide currency
  const currency = country === "IN" ? "INR" : "USD";

  // Set cookie (overwrite every time since user can't change)
  res.cookies.set("currency", currency, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365, // 1 year
    sameSite: "lax",
  });

  return res;
}

export const config = {
  matcher: ["/((?!_next|api|static|.*\\..*).*)"],
};
