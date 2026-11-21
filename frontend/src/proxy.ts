// Next.js 16 "proxy" (renamed from "middleware" in earlier versions): runs on
// the server before a route renders.
//
// This is a fast *UX* gate, not the security boundary: it only checks whether
// the auth cookie exists, so logged-out users go straight to /login instead of
// seeing a flash of the app. The real check happens in FastAPI on every API
// call, where the token's signature and expiry are verified.

import { NextResponse, type NextRequest } from "next/server";

const AUTH_COOKIE = "access_token";
const PUBLIC_PATHS = ["/login", "/register"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = request.cookies.has(AUTH_COOKIE);
  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

  if (!hasSession && !isPublic) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (hasSession && isPublic) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Skip API calls, Next internals and static files.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|ico)$).*)"],
};
