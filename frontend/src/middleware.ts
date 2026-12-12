import { NextRequest, NextResponse } from "next/server";

// Keep users on the dashboard that matches their role. Mirrors ROLE_COOKIE /
// REFRESH_COOKIE in lib/session.ts (middleware runs on the edge, so it stays standalone).
const ROUTE_ROLES: Record<string, string[]> = {
  "/caregiver": ["caregiver", "admin"],
  "/family": ["family"],
};

function home(role?: string) {
  if (role === "family") return "/family";
  if (role === "caregiver" || role === "admin") return "/caregiver";
  return "/login";
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const loggedIn = !!request.cookies.get("refresh_token")?.value;
  const role = loggedIn ? request.cookies.get("role")?.value : undefined;

  if (pathname === "/" || pathname === "/login") {
    if (role) return NextResponse.redirect(new URL(home(role), request.url));
    return pathname === "/" ? NextResponse.redirect(new URL("/login", request.url)) : NextResponse.next();
  }

  const allowed = Object.entries(ROUTE_ROLES).find(([prefix]) => pathname.startsWith(prefix))?.[1];
  if (allowed && (!role || !allowed.includes(role))) {
    return NextResponse.redirect(new URL(home(role), request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/caregiver/:path*", "/family/:path*"],
};
