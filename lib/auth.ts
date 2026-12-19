import { getToken } from "next-auth/jwt";
import { NextResponse } from "next/server";

export type AuthUser = {
  id: string;
  email?: string | null;
  name?: string | null;
  image?: string | null;
};

/**
 * Returns the signed-in user from the NextAuth session cookie, or null.
 * Decrypts the JWT locally (no network or database call), so it adds no
 * noticeable latency. Works in both the Node.js and Edge runtimes.
 */
export async function getAuthUser(req: Request): Promise<AuthUser | null> {
  // next-auth reads cookies from a Map; build one from the Cookie header so
  // this works for any Request (and never touches the request body).
  const cookies = new Map<string, string>();
  for (const part of (req.headers.get("cookie") ?? "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0) cookies.set(part.slice(0, i).trim(), part.slice(i + 1).trim());
  }

  // next-auth uses the "__Secure-" cookie on https and the plain one on
  // http (e.g. localhost), so accept whichever is present.
  const hasCookie = (name: string) =>
    [...cookies.keys()].some((k) => k === name || k.startsWith(`${name}.`));
  const secureCookie = hasCookie("__Secure-next-auth.session-token")
    ? true
    : hasCookie("next-auth.session-token")
    ? false
    : undefined;

  const token = await getToken({
    req: { cookies, headers: req.headers } as any,
    secret: process.env.NEXTAUTH_SECRET,
    ...(secureCookie !== undefined && { secureCookie }),
  });

  if (!token?.sub) return null;
  return {
    id: token.sub,
    email: (token.email as string | undefined) ?? null,
    name: (token.name as string | undefined) ?? null,
    image: (token.picture as string | undefined) ?? null,
  };
}

export function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
