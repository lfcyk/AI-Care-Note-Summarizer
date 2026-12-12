import type { NextResponse } from "next/server";

// Server-only helpers for talking to Django and storing JWTs in httpOnly cookies.
export const DJANGO_URL = (process.env.DJANGO_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

export const ACCESS_COOKIE = "access_token";
export const REFRESH_COOKIE = "refresh_token";
export const ROLE_COOKIE = "role";

const ACCESS_MAX_AGE = 60 * 30; // matches SIMPLE_JWT ACCESS_TOKEN_LIFETIME
const REFRESH_MAX_AGE = 60 * 60 * 24; // matches SIMPLE_JWT REFRESH_TOKEN_LIFETIME

const baseCookie = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

export function setSessionCookies(
  res: NextResponse,
  { access, refresh, role }: { access?: string; refresh?: string; role?: string },
) {
  if (access) res.cookies.set(ACCESS_COOKIE, access, { ...baseCookie, maxAge: ACCESS_MAX_AGE });
  if (refresh) res.cookies.set(REFRESH_COOKIE, refresh, { ...baseCookie, maxAge: REFRESH_MAX_AGE });
  if (role) res.cookies.set(ROLE_COOKIE, role, { ...baseCookie, maxAge: REFRESH_MAX_AGE });
}

export function clearSessionCookies(res: NextResponse) {
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE, ROLE_COOKIE]) {
    res.cookies.set(name, "", { ...baseCookie, maxAge: 0 });
  }
}

export async function refreshAccessToken(refresh: string): Promise<string | null> {
  const res = await fetch(`${DJANGO_URL}/auth/jwt/refresh/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh }),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.access ?? null;
}

export function homeForRole(role?: string) {
  if (role === "family") return "/family";
  if (role === "caregiver" || role === "admin") return "/caregiver";
  return "/login";
}
