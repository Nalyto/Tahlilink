import { NextRequest, NextResponse } from "next/server";

const CANONICAL_HOST = "temu-digital.my.id";
const LEGACY_HOSTS = new Set(["tahlillink.vercel.app", "www.temu-digital.my.id"]);

export function middleware(request: NextRequest) {
  const host = request.headers.get("host")?.split(":")[0]?.toLowerCase();
  if (host && LEGACY_HOSTS.has(host)) {
    const destination = new URL(request.nextUrl.pathname + request.nextUrl.search, `https://${CANONICAL_HOST}`);
    return NextResponse.redirect(destination, 308);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
